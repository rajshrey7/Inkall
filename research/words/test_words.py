import unittest
import torch

from features import split
from guard import guarded
from reader import Adapter, decode, expand


class Words(unittest.TestCase):
    def test_guard(self):
        def path(n):
            return torch.nn.functional.one_hot(torch.tensor([[0, n, 0]]), 438).float()
        a, b = path(11), path(62)
        self.assertTrue(torch.equal(guarded(a, b), b))
        for index in (0, 1, 10, 63, 437):
            other = path(index)
            self.assertTrue(torch.equal(guarded(a, other), a))
            self.assertTrue(torch.equal(guarded(other, a), other))

    def test_transcriptions(self):
        images = [f'd/train/{j}_{i}.png' for i in range(500) for j in range(1, 7)]
        parts = {}
        for _, key, group, part in split(images):
            self.assertEqual(parts.setdefault(key, part), part)
            if group == 6:
                self.assertEqual(part, 'test')
        self.assertEqual(list(parts.values()).count('test'), 100)

    def test_blank_and_identity(self):
        self.assertEqual(decode([1, 1, 0, 1], ['', 'L']), 'll')
        delta = expand(Adapter().eval()(torch.randn(2, 80, 120)))
        self.assertEqual(tuple(delta.shape), (2, 80, 438))
        self.assertFalse(delta.any())


if __name__ == '__main__':
    unittest.main()
