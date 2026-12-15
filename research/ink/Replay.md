# Visual reader desktop replay

This experiment compares the Android reader algorithms from c797fde and preview 0.0.10 using the same English recognition model and dictionary. It runs the Kotlin segmentation and ONNX inference on the JVM, then calls the app’s TypeScript page correction. No typed vocabulary, language model or user edits. Model weights were unchanged.

## Public PDF sample

Development used [MIT 6.046J lecture 1](https://ocw.mit.edu/courses/6-046j-design-and-analysis-of-algorithms-spring-2015/resources/lecture-1-notes-handwritten/) pages 1–3 and [AP English Language 2023 set 2 Q1](https://apcentral.collegeboard.org/media/pdf/ap23-apc-english-language-q1-set-2.pdf) pages 6, 8 and 10. Only the development pages informed spacing parameters. An experimental change to candidate ranking was discarded after regressions. The separate evaluation below used three other documents.

Render pages with PyMuPDF at 1440 pixels on the longest side, save as RGB JPEG at quality 82 and crop the essay area after decoding. Coordinates are left, top, exclusive right, exclusive bottom in pixels. Use one-based PDF page numbers. Keep the full lecture page. Score each page against a manual reading in visual order, omitting crossed-out text. Ambiguous handwriting, diagrams and writer spelling make these references approximate.

| Evaluation page | Crop | Reference characters | Earlier errors | Updated errors |
| --- | --- | ---: | ---: | ---: |
| [Q2](https://apcentral.collegeboard.org/media/pdf/ap23-apc-english-language-q2-set-2.pdf) page 9 | 133,202,1005,1205 | 1131 | 241 | 207 |
| Q2 page 11 | 106,202,976,1205 | 668 | 276 | 45 |
| [Q3](https://apcentral.collegeboard.org/media/pdf/ap23-apc-english-language-q3-set-2.pdf) page 9 | 138,202,1007,1205 | 1127 | 239 | 151 |
| [MIT lecture 16](https://ocw.mit.edu/courses/6-046j-design-and-analysis-of-algorithms-spring-2015/resources/lecture-16-notes-handwritten/) page 1 | full | 406 | 25 | 25 |
| Total | | 3332 | 781 | 428 |

The character error rate fell from 23.44% to 12.85%. The largest gain came from one page where 16 strips became 20. The lecture page still produced 24 strips for about 22 lines. Divide the sum of page-level Levenshtein distances by total reference length after lowercasing and retaining ASCII letters and digits only. This excludes spaces, punctuation and decimal points. It cannot establish numerical fidelity or question quality. These pages are now regression examples. Use new documents for future independent comparisons.

## Running locally

Use Node 24 after npm ci, JDK 21, Kotlin 2.2.21 and the desktop ONNX Runtime 1.22.0 jar. Set ORT to its path, MODEL and CONFIG to the verified model and alphabet files from the app’s vision download manifest, and WORK to a private directory outside the checkout. Store the selection as an opaque image and the reference as UTF-8 text there.

Run from the candidate checkout in Bash. Set SRC to the corresponding Kotlin reader directory for each version. Compile with that version’s source list and use separate output files. The earlier version needs only InkLines, VisualModel and Detail. The example below runs the candidate.

```bash
SRC=modules/inkall-reader/android/src/main/java/app/inkall/reader
kotlinc -cp "$ORT" "$SRC"/{InkLines,VisualModel,Detail,RowSpacing}.kt research/ink/Replay.kt -include-runtime -d "$WORK/replay.jar"
java -cp "$ORT:$WORK/replay.jar" app.inkall.reader.ReplayKt "$MODEL" "$CONFIG" "$WORK/page.png" > "$WORK/after.tsv"
node research/ink/compare.cjs "$WORK/reference.txt" "$WORK/before.tsv" "$WORK/after.tsv"
```

Append more triples to aggregate pages. Each TSV holds four Base64 strings per strip, including blanks. The current harness prepends a column of word scores. The comparison script also accepts older four-column files. Remove the first column with cut -f2- to isolate the effect of word recovery. Treat it as sensitive text. An empty output counts as a full deletion if the process succeeded. Discard output from failed processes. Do not commit pages, transcripts or model files. Desktop rendering and execution differ from Android. This study does not measure the PDF picker, Android rendering, speed or memory.

## Word recovery in 0.0.11

Compared the 0.0.10 and 0.0.11 dictionary passes on identical raw visual readings. Use each version’s own TypeScript files when scoring this change. The comparison script above applies one shared dictionary pass to both inputs, so it only compares native changes directly. For a spelling-only change, run that script once per checkout with identical TSVs in both slots, and compare the two runs.

The four regression pages above went from 428 to 410 character edits out of 3332. Four additional pages from the same documents went from 351 to 345 edits out of 2856. These are new pages from familiar sources. They do not establish accuracy across new writers. The additional MIT pages include diagrams and equations, which are only approximately represented in the manual references.

| Additional page | Crop | Reference characters | Earlier errors | Updated errors |
| --- | --- | ---: | ---: | ---: |
| MIT lecture 1 page 4 | full | 382 | 19 | 19 |
| MIT lecture 1 page 5 | full | 398 | 27 | 27 |
| Q1 page 7 | 100,205,969,1200 | 1071 | 105 | 103 |
| Q2 page 7 | 107,205,978,1200 | 1005 | 200 | 196 |

Keep checking ambiguous substitutions manually. A correctly spelled dictionary match can still be the wrong term. Evaluate numeric accuracy separately.

## Offline line ranking experiment

Run from the repository root with Node 24 after npm ci. Supply private JSON arrays of pages. Each page has rows (objects with text, alternative, close and detail strings from the native reader) and reference (one manual transcription per row in order). Verify alignment visually and keep separate files for training and evaluation. Use unique output paths outside Git.

```sh
RANK_OUTPUT=/tmp/ranker.json node research/ink/rank.cjs train.json evaluation.json
```

The 12 weights multiply lineFeatures in order, highest dot product wins and ties retain the first scan. Pairwise logistic training favors the view with fewer character edits. The model sees text statistics and disagreement between scans, never pixels. The replay promotes the winner, retains other unique readings in order and reruns the app context pass. No weights ship in the app.

Fit on 109 lines from lecture 1 pages 1–3 and Q1 pages 6 and 8. Evaluate on Q2 pages 9 and 11, Q3 page 9 and the additional Q1 and Q2 page 7 crops. Exclude pages with unmatched line counts. These cached pages have been used in earlier development. No independent writer or segmentation claim.

| Lines | Reference characters | Raw | Ranked raw | App draft | Ranked draft |
| --- | ---: | ---: | ---: | ---: | ---: |
| 72 | 2926 | 461 | 440 | 385 | 380 |
| 47 | 2076 | 359 | 331 | 300 | 295 |

Counts sum line-level edits on lowercase ASCII letters and digits. Raw ranking helped 32 lines and hurt 10. Draft errors fell from 685 to 675 across 5002 characters. This excludes punctuation and cannot validate decimals. Keep experimental until testing new writers and numeric fidelity.
