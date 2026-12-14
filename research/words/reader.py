"""Small sequence adapter for a frozen PP-OCRv5 English encoder."""
import hashlib
import itertools
from pathlib import Path

import numpy as np
import torch
from torch import nn

CHARS = "_abcdefghijklmnopqrstuvwxyz -()"
# Output indices in Inkall's hash-pinned CTC alphabet. Share corrections across cases.
INDICES = [0, *range(37, 63), 437, 75, 70, 71]
CONFIG = "27e91d0582f40168aa218303c76e184bc78fa7a5d105aad0cfbad8458b441067"


def alphabet(path):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != CONFIG:
        raise ValueError("Expected the Inkall English reader alphabet")
    items = raw.decode().split("  character_dict:\n")[1].strip("\n").splitlines()
    return [""] + [s[4:].removeprefix("'").removesuffix("'").replace("''", "'") for s in items] + [" "]


class Adapter(nn.Module):
    def __init__(self):
        super().__init__()
        self.sequence = nn.Sequential(
            nn.Conv1d(120, 80, 3, padding=1), nn.BatchNorm1d(80), nn.SiLU(), nn.Dropout(0.20),
            nn.Conv1d(80, 64, 3, padding=1), nn.BatchNorm1d(64), nn.SiLU(), nn.Dropout(0.15),
            nn.Conv1d(64, len(CHARS), 1),
        )
        nn.init.zeros_(self.sequence[-1].weight)
        nn.init.zeros_(self.sequence[-1].bias)

    def forward(self, x):
        return self.sequence(x.transpose(1, 2)).transpose(1, 2)


def expand(delta):
    result = delta.new_zeros((*delta.shape[:-1], 438))
    result[..., INDICES] = delta
    result[..., 11:37] = delta[..., 1:27]
    return result


def compressed(logits):
    # Keep all other classes in the denominator, including digits and punctuation.
    active = set(INDICES) | set(range(11, 37))
    other = [i for i in range(438) if i not in active]
    letters = torch.logaddexp(logits[..., 11:37], logits[..., 37:63])
    return torch.cat((logits[..., :1], letters, logits[..., INDICES[-4:]],
                      logits[..., other].logsumexp(-1, keepdim=True)), -1)


def decode(ids, alphabet):
    return "".join(alphabet[k] for k, _ in itertools.groupby(ids) if k).strip().lower()


def distance(a, b):
    row = list(range(len(b)+1))
    for i, x in enumerate(a):
        prev, row = row, [i+1]
        for j, y in enumerate(b):
            row.append(min(row[-1]+1, prev[j+1]+1, prev[j]+(x != y)))
    return row[-1]


def score(truth, predictions):
    if len(truth) != len(predictions) or not len(truth):
        raise ValueError("Unpaired or empty predictions")
    edits = sum(distance(a, b) for a, b in zip(truth, predictions))
    exact = sum(int(a == b) for a, b in zip(truth, predictions))
    length = sum(map(len, truth))
    return dict(samples=len(truth), exact=exact, edits=edits, chars=length, cer=edits/length)


def load(cache, part):
    with np.load(cache) as d:
        ids = d["parts"] == part
        x = torch.from_numpy(d["x"][ids])
        w, bias = torch.from_numpy(d["w"]), torch.from_numpy(d["b"])
        return x, w, bias, d["words"][ids].tolist(), d["groups"][ids]


@torch.no_grad()
def predictions(model, dataset, labels, strength):
    x, w, bias, _, _ = dataset
    model.eval()
    output = []
    for features in x[:, 0].split(64):
        logits = features @ w + bias
        if strength:
            logits += strength * expand(model(features))
        output.extend(decode(ids, labels) for ids in logits.argmax(-1).tolist())
    return output
