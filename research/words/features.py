"""Cache frozen Inkall reader features. Keep all images and arrays outside Git."""
import hashlib
import io
import sys
import zipfile
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from PIL import Image

BASE = "b5f833dfc5d0eb71da397b4efa06ebeee9b431b690a47d6af40d77d8eabc557f"
FEATURES = "p2o.pd_op.transpose.8.0"
LOGITS = "p2o.pd_op.add.100.0"


def session(path):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != BASE:
        raise ValueError("Expected Inkall English PP-OCRv5 mobile ONNX model")
    graph = onnx.load_model_from_string(data)
    for name, width in [(FEATURES, 120), (LOGITS, 438)]:
        graph.graph.output.append(onnx.helper.make_tensor_value_info(
            name, onnx.TensorProto.FLOAT, [None, None, width]))
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    options.log_severity_level = 3
    return ort.InferenceSession(graph.SerializeToString(), options, providers=["CPUExecutionProvider"])


def tensor(gray, scale):
    # Match the mobile reader's endpoint-aligned bilinear sampling and right padding.
    h, w = gray.shape
    width = max(8, min(320, scale*w//h))
    y, x = np.linspace(0, h-1, 48)[:, None], np.linspace(0, w-1, width)
    i, j = y.astype(int), x.astype(int)
    dy, dx = y-i, x-j
    data = np.pad(gray, ((0, 1), (0, 1)), mode="edge")
    a = (1-dx)*data[i, j] + dx*data[i, j+1]
    b = (1-dx)*data[i+1, j] + dx*data[i+1, j+1]
    out = np.zeros((3, 48, 320), dtype=np.float32)
    out[:, :, :width] = ((1-dy)*a+dy*b)/127.5-1
    return out


def split(names):
    # The release's two directories share words. Hold back entire transcriptions.
    words = sorted({Path(p).stem[2:].lower() for p in names},
                   key=lambda s: hashlib.sha256(s.encode()).digest())
    if len(words) != 500 or len(names) != 3000:
        raise ValueError("Unexpected ClozeFormHandwriting release")
    for name in names:
        stem = Path(name).stem
        word, group = stem[2:].lower(), int(stem[0])
        index = words.index(word)
        if index < 350:
            if "/train/" not in name or group == 6:
                continue
            part = "train"
        elif index < 400:
            if "/train/" not in name or group == 6:
                continue
            part = "validation"
        else:
            part = "test"
        yield name, word, group, part


def cache(archive, model, output):
    engine = session(model)
    with zipfile.ZipFile(archive) as source:
        items = list(split(sorted(n for n in source.namelist() if n.endswith(".png"))))
        seen, arrays = set(), []
        for i in range(0, len(items), 16):
            batch = []
            for path, *_ in items[i:i+16]:
                with Image.open(io.BytesIO(source.read(path))) as image:
                    gray = np.asarray(image.convert("L"))
                key = hashlib.sha256(gray.tobytes()).digest()
                if key in seen:
                    raise ValueError("Duplicate pixels")
                seen.add(key)
                batch.extend(tensor(gray, scale) for scale in (48, 60))
            values = engine.run([FEATURES], {"x": np.stack(batch)})[0]
            arrays.append(values.reshape(len(batch)//2, 2, -1, 120))
            if i % 160 == 0:
                print(i, len(items), values.shape, flush=True)
    graph = onnx.load(model)
    params = {n.output[0]: onnx.numpy_helper.to_array(n.attribute[0].t)
              for n in graph.graph.node if n.output[0] in ("linear_8.w_0", "linear_8.b_0")}
    _, words, groups, parts = zip(*items)
    np.savez(output, x=np.concatenate(arrays), words=words, groups=groups, parts=parts,
             w=params["linear_8.w_0"], b=params["linear_8.b_0"])


if __name__ == "__main__":
    cache(*map(Path, sys.argv[1:]))
