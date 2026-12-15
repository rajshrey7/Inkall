"""Convert the original SD19 by_field archive to local, writer-grouped glyph arrays."""
import hashlib
import io
import random
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz"
GROUPS = {"train": "01246", "validation": "7", "test": "3"}
SHA256 = "e59a6a535bef357219844bc5655e7c00d5c5d2ec45f6c2ecd9098df1f3f765c6"


def normalize(image):
    ink = ImageOps.invert(image.convert("L"))
    box = ink.getbbox()
    if not box:
        return None
    crop = ink.crop(box)
    scale = 16 / max(crop.size)
    size = tuple(max(1, round(edge * scale)) for edge in crop.size)
    canvas = Image.new("L", (20, 20))
    canvas.paste(crop.resize(size, Image.Resampling.BILINEAR),
                 tuple((20 - edge) // 2 for edge in size))
    return canvas.tobytes()


def examples(archive, groups, balance):
    rng = random.Random(11)
    for item in archive.infolist():
        if not item.filename.endswith(".png"):
            continue
        _, group, field, code, _ = item.filename.split("/")
        if group[-1] not in groups or field not in ("digit", "upper", "lower"):
            continue
        if balance and field == "digit" and rng.random() >= 0.20:
            continue
        label = ALPHABET.index(chr(int(code, 16)).lower())
        with Image.open(io.BytesIO(archive.read(item))) as image:
            glyph = normalize(image)
        if glyph:
            yield glyph, label


def prepare(path, output):
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != SHA256:
            raise ValueError("Expected the original NIST SD19 by_field.zip")
    output.mkdir(exist_ok=True, parents=True)
    seen = set()
    with zipfile.ZipFile(path) as archive:
        for split, groups in GROUPS.items():
            pixels = bytearray()
            labels = bytearray()
            duplicates = 0
            for glyph, label in examples(archive, groups, split == "train"):
                key = hashlib.sha256(glyph).digest()
                if key in seen:
                    duplicates += 1
                    continue
                seen.add(key)
                pixels.extend(glyph)
                labels.append(label)
            x = np.frombuffer(pixels, dtype=np.uint8).reshape(-1, 1, 20, 20)
            y = np.frombuffer(labels, dtype=np.uint8)
            assert len(set(y)) == len(ALPHABET)
            np.savez(output / split, x=x, y=y)
            print(split, len(y), "deduplicated", duplicates, "digits", (y < 10).sum(), flush=True)


if __name__ == "__main__":
    prepare(Path(sys.argv[1]), Path(sys.argv[2]))
