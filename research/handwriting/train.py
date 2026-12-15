"""CPU training and model selection. Never read the test partition here."""
import json
import sys
import time
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

from prepare import ALPHABET

BATCH = 512


def build():
    return nn.Sequential(
        nn.Conv2d(1, 16, 5, 2, 2, bias=False), nn.BatchNorm2d(16), nn.ReLU(),
        nn.Conv2d(16, 24, 3, padding=1, bias=False), nn.BatchNorm2d(24), nn.ReLU(),
        nn.MaxPool2d(2),
        nn.Conv2d(24, 40, 3, padding=1, bias=False), nn.BatchNorm2d(40), nn.ReLU(),
        nn.Flatten(), nn.Linear(1000, 80), nn.ReLU(), nn.Dropout(0.2),
        nn.Linear(80, len(ALPHABET)),
    ).to(memory_format=torch.channels_last)


def load(folder, split):
    with np.load(folder / (split + ".npz")) as data:
        return torch.from_numpy(data["x"]), torch.from_numpy(data["y"]).long()


@torch.inference_mode()
def predict(model, images):
    model.eval()
    return torch.cat([model(batch.float() / 255) for batch in images.split(BATCH)])


def epoch(model, train, optimizer, schedule):
    model.train()
    images, labels = train
    for ids in torch.randperm(len(labels)).split(BATCH):
        x = images[ids].float() / 255
        if torch.rand(()) < 0.5:
            # All glyphs have two pixels of padding, so no ink wraps around.
            x = torch.roll(x, torch.randint(-1, 2, (2,)).tolist(), (2, 3))
        optimizer.zero_grad(set_to_none=True)
        loss = F.cross_entropy(model(x), labels[ids])
        loss.backward()
        optimizer.step()
        schedule.step()


def fit(data, output, epochs=10):
    torch.set_num_threads(3)
    torch.manual_seed(2026)
    train = load(data, "train")
    images, labels = load(data, "validation")
    model = build()
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.003)
    steps = (len(train[1]) + BATCH - 1) // BATCH
    schedule = torch.optim.lr_scheduler.OneCycleLR(
        optimizer, max_lr=0.004, epochs=epochs, steps_per_epoch=steps, pct_start=0.2)
    output.mkdir(parents=True, exist_ok=True)
    history = []
    best = -1
    for number in range(1, epochs + 1):
        start = time.monotonic()
        epoch(model, train, optimizer, schedule)
        scores = predict(model, images)
        accuracy = (scores.argmax(1) == labels).float().mean().item()
        history.append({"epoch": number, "validation_accuracy": accuracy})
        if accuracy > best:
            best = accuracy
            torch.save(model.state_dict(), output / "best.pt")
        (output / "history.json").write_text(json.dumps(history, indent=2))
        print(number, round(accuracy, 5), round(time.monotonic()-start, 2), flush=True)


if __name__ == "__main__":
    fit(Path(sys.argv[1]), Path(sys.argv[2]))
