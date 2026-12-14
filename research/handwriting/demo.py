"""Build one standalone HTML file from the validation-selected checkpoint."""
import base64
import sys
from pathlib import Path

import torch
from torch.nn.utils.fusion import fuse_conv_bn_eval

from train import build


def bundle(output):
    model = build()
    model.load_state_dict(torch.load(output / "best.pt", map_location="cpu", weights_only=True))
    model.eval()
    layers = [fuse_conv_bn_eval(model[i], model[i+1]) for i in (0, 3, 7)]
    layers.extend([model[11], model[14]])
    flat = b"".join(t.detach().numpy().astype("<f4").tobytes()
                    for layer in layers for t in (layer.weight, layer.bias))
    template = Path(__file__).with_name("demo.html").read_text()
    assert template.count("__MODEL__") == 1
    html = template.replace("__MODEL__", base64.b64encode(flat).decode("ascii"))
    (output / "Inkall-Glyph.html").write_text(html)


if __name__ == "__main__":
    bundle(Path(sys.argv[1]))
