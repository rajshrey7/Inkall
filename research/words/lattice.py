"""Write private first-pass letter scores for the JS candidate benchmark."""
import json
import sys
from pathlib import Path

import torch

from guard import guarded
from reader import Adapter, alphabet, decode, expand, load


def evidence(logits, labels):
    y = logits.softmax(-1)
    vec = torch.cat((y[:, :1], y[:, 11:37]+y[:, 37:63]), 1)
    return [decode(logits.argmax(1).tolist(), labels), vec.flatten().tolist()]


@torch.no_grad()
def dump(cache, config, folder, destination):
    torch.set_num_threads(3)
    labels = alphabet(config)
    x, w, b, words, _ = load(cache, "test")
    ck = torch.load(folder / "adapter.pt", weights_only=True)
    model = Adapter()
    model.load_state_dict(ck["model"])
    model.eval()
    with destination.open("w") as output:
        for i, row in enumerate(x[:, :1]):
            base = row @ w+b
            adjusted = guarded(base, base+expand(model(row))*ck["strength"])
            data = [words[i], evidence(base[0], labels), evidence(adjusted[0], labels)]
            print(json.dumps(data), file=output)


if __name__ == "__main__":
    dump(*map(Path, sys.argv[1:]))
