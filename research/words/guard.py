"""Only permit the residual when both greedy paths contain letters and CTC blanks."""
import numpy as np
import torch


def letters(path):
    return ((path == 0) | ((path >= 11) & (path <= 62))).all(dim=-1) & (path != 0).any(dim=-1)


def guarded(base, candidate):
    a, b = base.argmax(-1), candidate.argmax(-1)
    use = letters(a) & letters(b)
    return torch.where(use[:, None, None], candidate, base)


def graph_nodes(node, constant, logits):
    mask = np.zeros(438, dtype=np.float32)
    mask[0] = 1
    mask[11:63] = 1
    present = np.ones_like(mask)
    present[0] = 0
    nodes = [constant("wordAllowed", mask), constant("wordNonblank", present),
             node("Add", [logits, "wordResidual"], "wordProposed")]
    for name, source in [("before", logits), ("after", "wordProposed")]:
        nodes.extend([
            node("ArgMax", [source], name+"Ids", axis=2, keepdims=1),
            node("Gather", ["wordAllowed", name+"Ids"], name+"Allowed", axis=0),
            node("Gather", ["wordNonblank", name+"Ids"], name+"Written", axis=0),
            node("ReduceMin", [name+"Allowed"], name+"Clean", axes=[1], keepdims=1),
            node("ReduceMax", [name+"Written"], name+"Ink", axes=[1], keepdims=1),
            node("Mul", [name+"Clean", name+"Ink"], name+"Safe"),
        ])
    nodes.extend([
        node("Mul", ["beforeSafe", "afterSafe"], "wordGate"),
        node("Mul", ["wordGate", "wordResidual"], "wordGatedResidual"),
        node("Add", [logits, "wordGatedResidual"], "wordScores"),
    ])
    return nodes
