"""Build a portable residual ONNX graph and attach it locally to the pinned reader."""
import hashlib
import sys
from pathlib import Path

import numpy as np
import onnx
import torch
from onnx import helper as h
from torch.nn.utils.fusion import fuse_conv_bn_eval

from guard import graph_nodes
from features import BASE, FEATURES, LOGITS
from reader import Adapter, CHARS, expand


def node(op, inputs, output, **attrs):
    return h.make_node(op, inputs, [output], name=output, **attrs)


def constant(name, array):
    return node("Constant", [], name, value=onnx.numpy_helper.from_array(array.astype(np.float32)))


def block(nodes, layer, source, prefix, activate):
    for tag, value in (("W", layer.weight), ("B", layer.bias)):
        nodes.append(constant(prefix + tag, value.detach().numpy()))
    pad = layer.padding[0]
    nodes.append(node("Conv", [source, prefix+"W", prefix+"B"], prefix, pads=[pad, pad],
                      kernel_shape=[layer.kernel_size[0]]))
    if not activate:
        return prefix
    nodes.append(node("Sigmoid", [prefix], prefix+"S"))
    nodes.append(node("Mul", [prefix, prefix+"S"], prefix+"A"))
    return prefix+"A"


def export_patch(path):
    checkpoint = torch.load(path / "adapter.pt", map_location="cpu", weights_only=True)
    model = Adapter()
    model.load_state_dict(checkpoint["model"])
    layers = model.eval().sequence
    nodes = [node("Transpose", [FEATURES], "wordInput", perm=[0, 2, 1])]
    x = block(nodes, fuse_conv_bn_eval(layers[0], layers[1]), "wordInput", "word1", True)
    x = block(nodes, fuse_conv_bn_eval(layers[4], layers[5]), x, "word2", True)
    block(nodes, layers[8], x, "word3", False)
    nodes.append(node("Transpose", ["word3"], "wordDelta", perm=[0, 2, 1]))
    matrix = expand(torch.eye(len(CHARS))).numpy() * checkpoint["strength"]
    nodes.append(constant("wordMap", matrix))
    nodes.append(node("MatMul", ["wordDelta", "wordMap"], "wordResidual"))
    inp = h.make_tensor_value_info(FEATURES, onnx.TensorProto.FLOAT, ["n", "t", 120])
    out = h.make_tensor_value_info("wordResidual", onnx.TensorProto.FLOAT, ["n", "t", 438])
    graph = h.make_graph(nodes, "InkallWords", [inp], [out])
    patch = h.make_model(graph, opset_imports=[h.make_opsetid("", 7)], ir_version=3)
    onnx.checker.check_model(patch)
    onnx.save(patch, path / "Inkall-Words.onnx")


def compose(base, patch, destination):
    if hashlib.sha256(base.read_bytes()).hexdigest() != BASE:
        raise ValueError("Incompatible base model")
    if destination.resolve() in (base.resolve(), patch.resolve()):
        raise ValueError("Use a separate output path")
    graph = onnx.load(base)
    final = graph.graph.node.pop()
    if final.op_type != "Softmax" or final.input[0] != LOGITS:
        raise ValueError("Incompatible logits")
    graph.graph.node.extend(onnx.load(patch).graph.node)
    graph.graph.node.extend(graph_nodes(node, constant, LOGITS))
    final.input[0] = "wordScores"
    graph.graph.node.append(final)
    onnx.checker.check_model(graph)
    onnx.save(graph, destination)


if __name__ == "__main__":
    if len(sys.argv) == 2:
        export_patch(Path(sys.argv[1]))
    else:
        compose(*map(Path, sys.argv[1:]))
