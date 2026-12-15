# Inkall roadmap

## Phase 1

- [x] `feat/save-to-deck` Save typed-note previews to local decks and test SQLite close, reopen and rollback.
- [x] 1.1 `feat/project-scaffold`
- [x] 1.2 `feat/core-types`
- [x] 1.3 `feat/db-schema`
- [x] 1.4 `feat/repositories`
- [x] 1.5 `feat/srs-core`
- [x] 1.6 `feat/capture-flow`
- [x] 1.7 `feat/ocr-mlkit`
- [x] 1.8 `feat/ocr-edit-screen`
- [x] 1.9 `feat/rule-card-generator`
- [x] 1.10 `feat/card-preview-save`
- [x] 1.11 `feat/decks-screen`
- [x] 1.12 `feat/review-screen`
- [x] 1.13 `feat/home-today`
- [x] 1.14 `docs/mvp-readme`

## Phase 2

- [x] 2.1 `feat/db-phase2-migration`
- [x] 2.2 `feat/model-registry`
- [x] 2.3 `feat/download-manager`
- [x] 2.4 `feat/model-setup-ui`
- [x] 2.5 `feat/llm-runtime`
- [x] 2.6 `feat/llm-card-generator`
- [x] 2.7 `feat/quiz-generator`
- [x] 2.8 `feat/quiz-screen`
- [x] 2.9 `feat/exam-date-ui`
- [x] 2.10 `feat/exam-weighted-srs`
- [x] 2.11 `feat/plan-screen`
- [ ] 2.12 `feat/local-notifications` Implemented. Airplane-mode delivery awaits a phone test.
- [x] 2.13 `feat/ui-polish`
- [x] 2.14 `feat/backup-export`
- [ ] 2.15 `docs/v0.2-release` Preview notes and regression tests ready. Device exit checks and release tag pending.

Task 1.1 requires a successful device launch showing Today, plus passing typecheck, lint and tests.

## Maintenance

- [x] `fix/android-imports` Add offline OCR recovery for images and PDFs, direct PDF text extraction on API 35+, and specific import errors.
- [x] `fix/study-quality` Keep complete facts in cards, filter ambiguous prompts and match quiz options by topic and answer type.
- [x] `fix/handwriting` Add separate offline scan passes and editable comparison for photos and scanned PDFs. Accuracy on the user's handwriting still needs device testing.
- [x] `fix/question-wording` Build focused English prompts from source sentences, check AI suggestions for conflicts, offer reversible blanks before saving and preserve measurements in quiz blanks.

## Inkall Intelligence experiments

- [x] `feat/offline-evaluation` Establish Quick cards reference results and paired OCR scoring with synthetic tests.
- [ ] Measure both native passes on real handwritten pages and the 6 GB phone.
- [x] `feat/learn-question-types` Train and evaluate a small question selector independently of the app.
- [x] `feat/ink-enhancement` Prototype pale blue rule suppression and adaptive stroke contrast. Compare against original images and the existing Kotlin filter using desktop OCR.
- [ ] Check the candidate on real handwritten pages, especially numbers and thin annotations, before Android integration.
- [x] `feat/visual-handwriting` Add an optional offline line reader, region selection, dual readings, checked-line spelling suggestions and explicit approval before import.
- [ ] Verify visual reading on unseen handwriting, measure the 1 GB storage target on a 6 GB phone and check the signed update.
- [x] `fix/page-reading` Show visual reading first, compare a third crop, use page vocabulary and optional offline language hints, preserve raw alternatives and flag conflicting digits. Verify with a private transcription and automated tests.
- [x] `fix/handwriting-detail` Rescale groups of strokes, align alternate readings, keep source text and flag possible unit substitutions for explicit review. Cover blank strips, negations and conflicting values.
- [x] `fix/ruled-handwriting` Separate connected lines on regularly spaced pages, preserve free-form fallback and compare public handwritten PDFs with a local desktop replay.
- [x] `fix/word-recovery` Recover long terms from page vocabulary and aligned alternate scans. Check ambiguous readings, numbers, review state and four additional handwritten pages.
- [x] `feat/handwriting-model` Train a small isolated character classifier on separate NIST writer groups, evaluate its ONNX export and provide an offline research demo.
- [ ] Evaluate full measurement strings on unfamiliar notebook pages before enabling any automatic correction.
- [x] `feat/handwritten-words` Train and evaluate a sequence adapter on held-back words, check full-line regressions and offer optional offline single-word alternatives from the existing reader.
- [x] `fix/measurement-review` Flag a possible handwritten unit even on unanimous readings and offer a source-backed leading digit for matching labelled decimals.
- [x] `feat/line-ranking` Fit a desktop ranker for handwritten line scans and compare raw and corrected readings on separate pages.
- [x] `feat/line-words` Recover words from full-line visual scores, preserve raw readings and test page support, duplicate words, numbers and user terms.

## Optional cloud preview

- [x] `feat/cloud-reader` Add consent, transcription review, quoted cards and server tests.
- [ ] Deploy private gateway, measure live quality and verify on Android.

- [x] `feat/gemini` Switch the private preview to Gemini and provide a local key check.
- [x] `fix/gateway-config` Identify missing or malformed Render credentials without logging values.
- [x] `feat/render-preview` Set the public Render URL in Android preview builds.

## Study upgrade

- [x] `feat/study-upgrade` Integrate the seven requested priorities into the private preview.
  - [x] Retire model download and visual experiment controls from the study flow.
  - [x] Offer selectable flashcard targets.
  - [x] Batch note sections, check quotes, remove repeats and report partial coverage.
  - [x] Read PDF ranges in order and resume after a failed page.
  - [x] Generate MCQ alternatives and explanations with Gemini and grade locally.
  - [x] Offer secure access code reuse and removal.
  - [x] Show the daily goal, seven-day activity and study shortcuts on Today.
- [ ] Verify signed update, authentication, live quiz and PDF range on Android.

## Pastel preview

- [x] `feat/pastel-preview` Add quota scheduling, cache and usage display. Update themes, navigation, cards, quizzes, dashboard, library, planner, analytics and loading states. Retire native llama and ONNX dependencies.
- [ ] Test signed upgrade on a physical device and compare install size. Confirm Render persistence configuration.
