"""Export the validation-selected model and score it once on unseen writers."""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import torch

from train import ALPHABET, BATCH, build, load, predict


def export(model, path):
    example = torch.zeros(1, 1, 20, 20)
    torch.onnx.export(model, example, str(path), opset_version=17,
                      input_names=["ink"], output_names=["logits"],
                      dynamic_axes={"ink": {0: "batch"}, "logits": {0: "batch"}})
    graph = onnx.load(path)
    onnx.helper.set_model_props(graph, {
        "labels": ALPHABET, "input": "single centered glyph, white ink on black, float32 0..1",
        "training": "NIST Special Database 19 by_field, hsf_0,1,2,4,6",
    })
    onnx.checker.check_model(graph)
    onnx.save(graph, path)
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    return ort.InferenceSession(str(path), options, providers=["CPUExecutionProvider"])


def metrics(logits, labels):
    ranks = torch.topk(logits, 3).indices
    first = ranks[:, 0]
    digits = labels < 10
    counts = torch.bincount(36 * labels + first, minlength=36**2).view(36, 36)
    return {
        "samples": len(labels),
        "correct": int((first == labels).sum()),
        "top3": int((ranks == labels[:, None]).any(dim=1).sum()),
        "digits": int(digits.sum()),
        "digits_correct": int((first[digits] == labels[digits]).sum()),
        "letters_correct": int((first[~digits] == labels[~digits]).sum()),
        "macro_recall": (counts.diag() / counts.sum(1)).mean().item(),
        "labels": ALPHABET,
        "confusion_true_by_predicted": counts.tolist(),
    }


def evaluate(data, output):
    torch.set_num_threads(3)
    model = build()
    model.load_state_dict(torch.load(output / "best.pt", map_location="cpu", weights_only=True))
    model.eval()
    path = output / "Inkall-Glyph.onnx"
    session = export(model, path)
    x, y = load(data, "test")
    check = x[:BATCH]
    native = predict(model, check).numpy()
    actual = session.run(None, {"ink": check.float().numpy() / 255})[0]
    np.testing.assert_allclose(native, actual, atol=0.0001, rtol=0.0001)
    scores = np.concatenate([session.run(None, {"ink": b.float().numpy() / 255})[0]
                             for b in x.split(BATCH)])
    result = metrics(torch.from_numpy(scores), y)
    result["bytes"] = path.stat().st_size
    result["parameters"] = sum(p.numel() for p in model.parameters())
    result["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()
    (output / "evaluation.json").write_text(json.dumps(result, indent=2))
    print({k: v for k, v in result.items() if not isinstance(v, list)})


if __name__ == "__main__":
    evaluate(Path(sys.argv[1]), Path(sys.argv[2]))
