# Inkall Intelligence experiments

These tools run locally on Node 24 after `npm ci`. The app never imports the experiments. All committed examples are authored here. Keep real pages and transcripts outside the repository.

## Card evaluation

Run `npm run evaluate` or `npm run evaluate -- --details` to inspect mismatches. The baseline calls the same `fromNotes` used for Quick cards. It does not run Qwen, a scanner or a cloud service.

A note passes when the entire unordered set of question and answer pairs matches its reference, with duplicate counts preserved. Only NFC and whitespace are normalized. Capitalization, units, punctuation and negatives matter. The skip group requires zero cards. The matched column counts pairs and gives no credit for abstention. A different valid paraphrase can fail, so review the actual errors. This small English development set intentionally concentrates on difficult phrasing. It cannot estimate accuracy on unseen user notes.

### Baseline at 11b09e0

| Group | Exact notes | Matched cards | Returned |
| --- | ---: | ---: | ---: |
| Regression controls | 16/16 | 16/16 | 16 |
| Time, place and other context | 6/18 | 6/18 | 17 |
| More difficult phrasing | 5/10 | 5/10 | 9 |
| Should skip | 11/12 | 0/0 | 1 |
| Multiple facts | 2/3 | 5/6 | 6 |
| Total | 40/59 | 32/50 | 49 |

## Handwriting evaluation

See [visual reader replay](ink/Replay.md) for the desktop PDF study and how to compare native reader versions.

Run `npm run evaluate:ocr` for a synthetic calculator check. There is no measured Android handwriting baseline yet. To measure actual scans, copy each of the two raw reader results before deduplication or manual edits, then transcribe the same page independently. Record failed reads as empty strings. If the two passes returned identical text, record the text twice. The UI hides identical second readings. Do not treat the hidden value as a failed read.

For a local run, use `npm run evaluate:ocr -- "D:\private\paired.json"` with a UTF-8 JSON file containing an array like this.

```json
[
  {
    "reference": "A byte has 8 bits.",
    "original": "A byte has B bits.",
    "enhanced": "A byte has 8 bits."
  }
]
```

Keep cases paired, use a nonempty reference and limit each string to 5,000 UTF-16 code units. Score longer pages as aligned sections. The tool prints aggregate counts only. CER and WER divide total edit operations by total reference code points and whitespace-delimited words respectively. Lower is better. Insertions can push rates above 1. Case, symbols and punctuation count, line wrapping does not.

For an independent evaluation, split by writer and source document, keep every crop of a page in the same split, report handwriting and print separately, and include dim or skewed photos. Track errors on formulas, names and negations by hand. Measure latency, peak memory and crashes in airplane mode on the target 6 GB Android phone before enabling changes.

## First prototype

Run `npm run preview:offline` for a side-by-side example. Run `npm run preview:offline -- "D:\private\notes.txt"` for a UTF-8 text file up to 10,000 characters. The preview prints questions and answers in this terminal. Use corrected English text and keep the terminal private. These commands train locally in memory, with no network requests, downloads or saved weights. The preview never trains on your file.

The prototype learns to choose a question type from 96 short predicate endings across six balanced labels. A multiclass logistic regression uses the verb, preposition, capitalization, word endings, tokens, and number patterns. It routes short passive sentences to language, time, duration, temperature or place templates. Other cases and scores below 0.65 use the existing rules. The threshold is a heuristic. A vocabulary derived from language examples stops unfamiliar cities from being treated as languages. The experiment also skips uncertain readings in these sentences. Manual questions stay with the original parser.

The 14,044 bytes measured by `npm run evaluate` describe only the serialized fitted classifier and its vocabulary. The number excludes code, training data, runtime, the existing rules and all handwriting components. No language model or OCR engine was trained.

| English notes | Original exact | Prototype exact | Original matched pairs | Prototype matched pairs |
| --- | ---: | ---: | ---: | ---: |
| Development | 40/59 | 53/59 | 32/50 | 44/50 |
| Fresh checks | 10/20 | 16/20 | 10/20 | 16/20 |

Both columns include the existing generator. The change measures the combination of classifier, templates and guards. Development examples influenced design. The 20 extra cases were authored after fixing the language guard and share vocabulary with training, so these results still need independent verification. Failure examples include French, binary encoding, voltage, and an unsupported verb. The challenge group stayed at 5/10. Before integration, compare with simple rules on independent student paragraphs and check each answer for accuracy, ambiguity, grammar and relevance.

## Notebook images

See [Notebook image enhancement](ink/README.md) for the pixel checks and three-way desktop OCR comparison.

## Handwritten character model

See [Inkall Glyph](handwriting/README.md) for the standalone training, evaluation, ONNX export and offline browser demo. This research code is independent of the shipped Android reader.

[Whole handwritten words](words/README.md) covers the frozen encoder experiment and Android word suggestions.
