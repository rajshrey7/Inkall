# Inkall Words

The app uses the existing English reader and offers optional dictionary completions on a single selection. The trained adapter is a separate desktop experiment. It changes the scores of a frozen PaddlePaddle en_PP-OCRv5_mobile_rec_onnx encoder with a temporal convolution trained by CTC. The 236 KiB patch accepts internal features. It cannot read images by itself.

## Data and evaluation

[Chandola, Shrey, Manikandan Ravikiran and Rohit Saluja, ClozeFormHandwriting v1.0](https://doi.org/10.5281/zenodo.18851954), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See their paper “How far are we from Automatic Grading of Handwritten Cloze Form Questions?” AIED 2025, pp. 336–343. Images were converted to grayscale, rescaled and repartitioned locally. Keep the archive, features, scores and weights outside Git.

The source folders share transcriptions. Sort 500 complete lowercased answers by SHA-256. Use 350 for fitting (1,397 images) and 50 for validation (203), both restricted to source training files and groups 1–5. Reserve 100 answers across all six groups (600 images) for evaluation. Reject duplicate pixels. Group 6 is a style holdout. Writer independence and the original encoder's training overlap are unknown. The test set informed development of the suggestions, so use fresh writers for confirmation.

Training uses two horizontal scales. Validation selected epoch 3 at strength 1 from 20 epochs. Score the first scale with greedy CTC, trim and lowercase, using total character edits divided by total reference characters. Include short phrases. Results are for cropped responses on CPU, before Android's additional scans and draft checks.

| Reader | Exact | Character error | Exact including up to three suggested options |
| --- | ---: | ---: | ---: |
| Existing | 112/600 | 27.36% | 334/600 |
| Guarded adapter | 142/600 | 24.93% | 374/600 |

The dictionary contains 528 references. A 24-path prefix search offered choices on 417 existing-reader samples and 384 guarded samples. The last column counts a hit anywhere in the choices or raw output. A person still has to choose. The app can further suppress suggestions when the combined draft contains spaces, punctuation or numbers.

The unguarded model reached 148/600 but reduced correct decimals from 12/16 to 1/16 on a private 35-line development page in desktop replay. The guard requires nonempty ASCII letters and CTC blanks on both greedy paths. It restored all 35 prior outputs, including their errors (12.7% normalized character error). Even guarded, 19 previously correct crops regressed and group 6 stayed at 33/100 exact. Do not automatically substitute the model. Evaluate longer lines, unseen writers and measurements before promotion.

## Reproduce from the repository root

Use Node 24 with npm ci and a CPU Python environment with torch 2.6, numpy, Pillow, onnx 1.17 and onnxruntime 1.22. Download the [dataset zip](https://codeload.github.com/Shrey0900/ClozeFormHandwriting/zip/refs/heads/main) as words.zip (SHA-256 1465ee20e553d01d917e435e8a0b7618a7fdcdce7d17bbda950ad94e8d8abeb9). Save inference.onnx and inference.yml from the [pinned encoder](https://huggingface.co/PaddlePaddle/en_PP-OCRv5_mobile_rec_onnx/tree/3fafbc3b5dcf93dd72add9f48368be8a3a2cd33b) as en.onnx and en.yml in the same external directory. The scripts check both model files. To evaluate supplied weights, unzip them into model and skip fit.py.

```sh
d=/absolute/path/to/external/directory
r=research/words
python "$r/test_words.py"
python "$r/features.py" "$d/words.zip" "$d/en.onnx" "$d/features.npz"
python "$r/fit.py" "$d/features.npz" "$d/en.yml" "$d/model"
python "$r/compose.py" "$d/model"
python "$r/evaluate.py" "$d/features.npz" "$d/en.yml" "$d/model"
python "$r/lattice.py" "$d/features.npz" "$d/en.yml" "$d/model" "$d/scores.jsonl"
node "$r/suggestions.cjs" "$d/scores.jsonl"
python "$r/compose.py" "$d/en.onnx" "$d/model/Inkall-Words.onnx" "$d/replay.onnx"
```

The final command builds a separate guarded graph for local replay only. Preserve the original model and the app's download checks.
