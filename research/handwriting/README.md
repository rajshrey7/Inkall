# Inkall Glyph · experimental character recognition

This CPU experiment trains a compact convolutional network from scratch to recognize one centered handprinted letter or digit. The current Android page reader is unchanged. Never apply a prediction to a note or measurement automatically. The network always has to choose between 36 labels even on a blank, symbol or word. The demo screens out some empty selections.

## Data and scope

Use NIST Special Database 19, 2nd edition, [NIST Handprinted Forms and Characters Database](https://www.nist.gov/srd/nist-special-database-19), and its [documentation](https://www.nist.gov/system/files/documents/srd/nistsd19.pdf). Download the official by_field.zip into a private folder. The preparation script checks the archive against the SHA-256 of the release used here. The dataset is not included.

Only the digit, upper and lower fields are used. Labels come from the hexadecimal class directories. Letters are case-insensitive. Each sample is cropped to its ink bounds and resized proportionally to fit a centered 16 × 16 box in 20 × 20. White ink has value 1 and black background 0. We retain about one in five training digits to reduce the original class imbalance. Validation and test keep all classes at their original frequencies. Identical normalized images are discarded after their first occurrence across splits.

| Partition | NIST writer groups | Characters | Digits |
| --- | --- | ---: | ---: |
| Training | 0, 1, 2, 4, 6 | 169,478 | 55,911 |
| Validation | 7 | 83,759 | 60,089 |
| Test | 3 | 89,210 | 63,896 |

The split uses NIST writer partitions. Avoid moving individual samples between splits. No notebook photos or AP essays were used in training. This is a character dataset from handwriting forms. No line, word, decimal point or page layout training has taken place.

## First run

A three-convolution model with 95,652 trainable parameters ran for 10 epochs with AdamW, a one-cycle learning rate schedule and random translations of up to one pixel. Epoch 8 had the highest validation accuracy at 91.54%. Validation fluctuated substantially during training. This is a single seeded experiment. Exact scores can change with the CPU and runtime.

The 384,039-byte ONNX export produced 83,131 correct first guesses and 88,963 top-three matches on 89,210 held-out characters. Top-one accuracy was 93.19%, with mean recall across classes of 91.15%. Among digits, 60,475 of 63,896 were correct. Among letters, 22,656 of 25,314 were correct. All 36 classes were available in both comparisons. These figures do not measure page transcription, numeric fidelity or phone speed. Digits are overrepresented in the test set.

The export accepts float32 NCHW tensors with shape [batch, 1, 20, 20]. The output is unnormalized logits in order 0123456789abcdefghijklmnopqrstuvwxyz. Export validation compares ONNX and PyTorch on 512 samples. The offline browser demo fuses batch normalization and uses a standalone JavaScript implementation. Its photo preprocessing assumes dark ink on light paper. Always check the small normalized input preview. Scores on the filtered digit or letter mode are relative to the chosen subset.

## Reproduce locally

Run from this directory with Python 3.12 in an isolated environment. The first run used torch 2.6.0+cpu, numpy 2.3.5, Pillow 13.0.0, onnx 1.17.0 and onnxruntime 1.22.0. Install a compatible CPU build of PyTorch and the other packages. Place the dataset, arrays, model and generated HTML outside Git. Use only locally trained or trusted checkpoints.

```bash
python test_model.py
python prepare.py /private/by_field.zip /private/arrays
python train.py /private/arrays /private/model
python export.py /private/arrays /private/model
python demo.py /private/model
```

Open the generated Inkall-Glyph.html in a browser and draw one character, or choose a close-up and mark the character by dragging. Clear returns to drawing. No download or network connection is needed after the file is saved.

Before any mobile integration, test on whole unseen notebook pages with independently labeled character positions, including blanks and symbols. Compare complete measurement strings against the existing OCR reader, and measure false corrections and abstentions. Verify memory, speed and battery use on a 6 GB phone.
