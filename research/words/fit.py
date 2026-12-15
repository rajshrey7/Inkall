"""CTC training and validation-only strength selection."""
import json
import sys
from pathlib import Path

import torch
from torch.nn import functional as F

from reader import CHARS, Adapter, alphabet, compressed, load, predictions, score


def batches(dataset):
    x, w, bias, words, _ = dataset
    inputs = x.flatten(0, 1)
    base = torch.cat([compressed(t @ w + bias) for t in inputs.split(64)])
    targets = [torch.tensor([CHARS.index(c) for c in word]) for word in words]
    lengths = torch.tensor(list(map(len, targets))).repeat_interleave(2)
    padded = torch.nn.utils.rnn.pad_sequence(targets, batch_first=True).repeat_interleave(2, 0)
    return inputs, base, padded, lengths


def epoch(model, data, optimizer):
    x, base, targets, lengths = data
    model.train()
    for ids in torch.randperm(len(x)).split(64):
        change = model(x[ids])
        logits = base[ids] + F.pad(change, (0, 1))
        steps = torch.full((len(ids),), x.shape[1], dtype=torch.long)
        loss = F.ctc_loss(logits.log_softmax(-1).transpose(0, 1), targets[ids], steps, lengths[ids])
        if not torch.isfinite(loss):
            raise ValueError("Invalid alignment or training loss")
        optimizer.zero_grad(set_to_none=True)
        (loss + 0.001 * change.square().mean()).backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 3)
        optimizer.step()


def fit(cache, config, output):
    torch.set_num_threads(3)
    torch.manual_seed(73)
    output.mkdir(exist_ok=True, parents=True)
    labels = alphabet(config)
    train = batches(load(cache, "train"))
    validation = load(cache, "validation")
    model = Adapter()
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.003)
    history = []
    best = (float("inf"), 0)
    for n in range(21):
        if n:
            epoch(model, train, optimizer)
        for strength in ((0.5, 1.0) if n else (0.0,)):
            pred = predictions(model, validation, labels, strength)
            stats = score(validation[3], pred)
            record = dict(epoch=n, strength=strength, **stats)
            history.append(record)
            key = (stats["edits"], -stats["exact"])
            if key < best:
                best = key
                print(record, flush=True)
                torch.save({"model": model.state_dict(), "strength": strength, "epoch": n},
                           output / "adapter.pt")
    (output / "validation.json").write_text(json.dumps(history, indent=2))


if __name__ == "__main__":
    fit(*map(Path, sys.argv[1:]))
