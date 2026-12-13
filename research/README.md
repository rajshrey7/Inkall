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
