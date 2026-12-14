"""Paired case-insensitive recognition before and after the frozen-encoder adapter."""
import json
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch

from guard import guarded
from reader import Adapter, alphabet, decode, expand, load, score


@torch.inference_mode()
def compare(data, folder, labels):
    x, w, bias, truth, groups = data
    checkpoint = torch.load(folder / "adapter.pt", map_location="cpu", weights_only=True)
    model = Adapter()
    model.load_state_dict(checkpoint["model"])
    model.eval()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(folder / "Inkall-Words.onnx"), options,
                                   providers=["CPUExecutionProvider"])
    results = {"base": [], "word_only": [], "guarded": []}
    for features in x[:, 0].split(48):
        base = features @ w + bias
        delta = expand(model(features)) * checkpoint["strength"]
        export = session.run(None, {session.get_inputs()[0].name: features.numpy()})[0]
        np.testing.assert_allclose(export, delta.numpy(), rtol=1e-4, atol=1e-4)
        candidate = base + torch.from_numpy(export)
        for key, logits in zip(results, (base, candidate, guarded(base, candidate))):
            results[key].extend(decode(ids, labels) for ids in logits.argmax(-1).tolist())
    return summarize(results, truth, groups)


def summarize(results, truth, groups):
    report = {}
    for key, values in results.items():
        record = score(truth, values)
        ids = np.flatnonzero(groups == 6)
        if len(ids):
            record["group6"] = score([truth[i] for i in ids], [values[i] for i in ids])
        record["changed"] = sum(a != b for a, b in zip(results["base"], values))
        record["lost_exact"] = sum(a == t and b != t for a, b, t in zip(results["base"], values, truth))
        report[key] = record
    return report


if __name__ == "__main__":
    torch.set_num_threads(3)
    cache, config, folder = map(Path, sys.argv[1:])
    report = {p: compare(load(cache, p), folder, alphabet(config)) for p in ("validation", "test")}
    (folder / "evaluation.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))
