"""Synthetic tests. No dataset or trained weights needed."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import torch
from PIL import Image, ImageDraw

from export import export, metrics
from prepare import ALPHABET, GROUPS, normalize
from train import build, predict


class HandwritingTests(unittest.TestCase):
    def test_disjoint_groups(self):
        groups = "".join(GROUPS.values())
        self.assertEqual(len(groups), len(set(groups)))
        self.assertEqual(ALPHABET, "0123456789abcdefghijklmnopqrstuvwxyz")

    def test_blank_and_translated_strokes(self):
        image = Image.new("L", (100, 100), 255)
        self.assertIsNone(normalize(image))
        draw = ImageDraw.Draw(image)
        draw.rectangle((10, 10, 19, 29), fill=0)
        glyph = np.frombuffer(normalize(image), np.uint8).reshape(20, 20)
        self.assertTrue((glyph[2:18, 6:14] == 255).all())
        self.assertEqual(np.count_nonzero(glyph), 128)
        self.assertEqual(normalize(image), normalize(image.crop((5, 5, 40, 40))))

    def test_scores_are_unrestricted(self):
        truth = torch.arange(36)
        logits = torch.eye(36)
        logits[0, 24] = 2
        result = metrics(logits, truth)
        self.assertEqual(result["top3"], 36)
        self.assertEqual(result["digits_correct"], 9)
        self.assertEqual(result["letters_correct"], 26)
        self.assertEqual(result["confusion_true_by_predicted"][0][24], 1)

    def test_dynamic_onnx_batch(self):
        torch.set_num_threads(2)
        model = build().eval()
        batch = torch.randint(0, 256, (3, 1, 20, 20), dtype=torch.uint8)
        with TemporaryDirectory() as folder:
            session = export(model, Path(folder) / "synthetic.onnx")
            output = session.run(None, {"ink": batch.numpy().astype(np.float32) / 255})[0]
        np.testing.assert_allclose(predict(model, batch).numpy(), output, atol=1e-5)


if __name__ == "__main__":
    unittest.main()
