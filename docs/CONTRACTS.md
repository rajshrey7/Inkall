# Module contracts

Services return the discriminated Result type from src/core. A successful result contains a value. A failed result contains a typed error code.

The deck and card repository contracts live in src/db/repositories. The SQLite implementation must save generated cards and initial review states in one transaction. An unknown deck returns DECK_NOT_FOUND. Capture IDs are nullable for notes entered by hand. Timestamps use epoch milliseconds.

The Today screen loads deck names and card counts from the device's inkall.db file. Migration 0002 adds learning_steps to existing version 1 rows. Fresh installs apply all four migrations in one transaction.

Pass either deckId for an existing deck or deckName to create one in the same transaction as the flashcards. A duplicate name returns DECK_NAME_TAKEN. saveGenerated returns only newly inserted cards. Repeating a deck, card type, front and back leaves the original review state intact.

The review queue uses the planner below. Each grade checks the original repetition count and saves the new FSRS state and review log together. REVIEW_STALE means the current card has changed or no longer qualifies for early review. Reload the plan before trying again.

Migration 0003 backfills study_days from earlier reviews in the phone's current timezone. New grades increment the local calendar day in the same transaction as the review and schedule update. Deletion cascades card states and history but leaves anonymous daily totals intact. A streak can end yesterday until today finishes.

Reader in src/features/ocr accepts private cache files and stages Android content URIs in temporary cache files. Native calls return { text }, { pages } as a decimal string, or { error } with an OCR code. Never return raw exceptions or file paths. readPage receives a zero-based index, while the UI is one-based. Read embedded text on API 35+ when available. Otherwise render only the requested page and release it before recognition. Try bundled English OCR if the primary reader fails or returns no text. The picker releases image copies after processing and PDF copies on close. Draft text remains in memory until saved as cards.

LocalModel in src/features/models accepts text and an AbortSignal. The downloader alone contacts the pinned public model URL. Verify byte length and SHA-256 before installing the model and again before inference. Model answers must occur in the input after case and whitespace normalization. Review question accuracy manually. A cancelled request must never open a preview. Rule-based fallback is labeled and saved with source rule.

## Core boundaries

The public TypeScript signatures live in src/core/contracts.ts. OcrEngine reads an image or a selected page and counts pages. CardGenerator accepts notes, an optional local model and an abort signal and returns a Result containing editable drafts. Scheduler exposes scheduleReview and buildDailyPlan with an explicit clock input. DeckRepository, CardRepository and QuizGenerator keep their implementation-specific storage and generation details private. The runtime supplies UUIDs, epoch milliseconds and development-only logging of error codes.

## Phase 2 storage and services

Migration 0004 adds nullable decks.exam_date, quizzes, quiz_questions, quiz_attempts, model_assets and jobs. The DB commits the schema and version together. Attempt scores are fractions. Applying missed answers updates schedules, review logs, progress and the attempt flag in one transaction. The capture repository enforces deck ownership. The current import UI continues to discard temporary copies.

QuizGenerator in src/features/quiz/generator is pure with injectable randomness. Fill answers ignore case and extra whitespace. The optional local runtime supplements choices for sparse decks. A missing model or invalid output keeps the quiz offline using the deck alone.

The plan and review screens use the same readPlans result. Exam dates anchor at 09:00 local time when selected. Active exam decks run first, nearest exam first. Estimated recall is 1 / (1 + elapsedDays / (9 × stability)). Weak cards have greater than 40% risk of forgetting. Recall averages exclude unseen cards. The final 48 hours focus on previously studied cards above 20% risk. The one-day cutoff applies while it is in the future. After the cutoff, preserve forward intervals. Ordinary decks allow ten introductions per local calendar day and follow due order.

LocalAlarms in src/features/reminders/schedule handles permission, listing, scheduling and cancellation. Only IDs beginning with inkall.study. are managed. A null minute disables both kinds of reminders. The daily choice is minutes since midnight. Reminder text contains no study content.

BackupFiles in src/features/backup/files uses the Android pickers. The validated format is defined in src/features/backup/format. Export checks the written text. Imports reject unknown fields and duplicate cards and create new IDs in one transaction. Deck copies retain FSRS states without duplicating the original review log.

Generated cards must keep answers grounded in the supplied notes. The local model output is filtered for same-sentence support, answer leakage and ambiguity. AI suggestions select facts. Questions are rendered from the matching sentence using the same English patterns as quick cards or a single exact blank. Source excerpts are only for preview. Quizzes skip conflicting prompts, prefer compatible options and can use fewer questions when facts are sparse. Existing decks are never rewritten.

The optional readHandwriting call uses index −1 for a photo and zero-based PDF indices. It returns original and enhanced transcriptions plus a bounded JPEG preview in memory. The enhanced pass changes local contrast and splits at low-ink rows. Its reading may be worse on a particular word. No automatic correction is applied. Only the user-approved text enters the note editor.

## Visual handwriting

VisualReader in src/features/vision/service.ts takes the existing in-memory JPEG preview, a normalized region [left, top, right, bottom, singleLineFlag], verified private model URIs and a job ID. The flag is 0 or 1. readVision returns up to 40 rows or an error code. Each row has text, an optional alternative represented by an empty string when absent, a tighter third reading in close, an uncertainty flag and a source strip. stopVision requests cancellation between passes. Drop late replies.

The download manager in src/features/models/visionDownload.ts is the only network path for this reader. Download the pinned ONNX weights and recognition alphabet on request. Verify both byte lengths and SHA-256 digests before publishing and again before each scan. No images, transcripts, edits or vocabulary leave the device.

InkLines estimates local baseline slopes and looks for valleys between ink peaks. The model reads three views of the same strip serially. The optional fourth view (`detail`) repacks at most 36 independently resized groups into a strip up to 3200 pixels wide. Align words in order. A possible final 9 versus g substitution requires a matching decimal prefix and a literal gram reading on the same line. Preserve both readings, identify the source and require user verification. Preserve complete candidates. Disagreement and weak character scores are review hints, never calibrated probabilities. The spelling pass uses an offline English dictionary, repeated page labels, optional vocabulary and optional local AI hints. Suggestions from checked lines remain separate. Checking is opt-in per line and editing clears approval. Only checked, nonempty lines enter the notes in reading order. Close the inference session before returning to the editor.

The visual model releases its session before optional local language inference. topicWords accepts unique alphabetic tokens and returns at most 20 dictionary words. Discard unsuccessful or cancelled completions. Apply hints only through bounded spelling comparisons. Retain each distinct raw reading, keep numeric text out of spelling replacement and flag different numeric readings. Handwriting opens visual review first. The earlier scans remain accessible. The dictionary notice is bundled under English dictionary credits.

For multi-line selections the visual reader estimates repeated vertical spacing from the deskewed ink histogram. A strong repeating pattern with at least seven supported rows can guide strip height. Blank slots stay empty. Weak patterns, sustained off-grid ink and failed trims fall back to free-form segmentation. Single-line selections bypass spacing analysis. No file, model or bridge format changes.

Word recovery uses the current page only. A fourth distinct scan can contribute long dictionary terms to page vocabulary. Alternate spellings are aligned by position and constrained by edit distance. Never add a corrected guess back to the vocabulary. Cache proposals only until the page is processed. Keep raw scans, leave digit-bearing tokens out of spelling repair and require explicit line approval.

## Single-word review

For explicit single selections, Android may return `word` from the plain scan and a transient `letters` array for 4–22 ASCII letters. Each of at most 80 frames contains the blank probability followed by 26 summed upper/lowercase probabilities in alphabet order. Missing or invalid evidence yields no choices. The context pass drops the scores after use. The review shows up to three dictionary suggestions for unedited alphabetic drafts. Choosing one clears confirmation. Full-page scans use the separate word spans below. No new network request, database field or model is required.

### Word evidence in full lines

The winning plain or enhanced scan can include a transient `spans` map keyed by unique ASCII tokens of 5–22 letters. Each value uses the same 27 probabilities per frame. Limit each line to six tokens and 144 frames in total. Discard scores before storing review state. A unique close candidate already present in the first draft of the page can change the unconfirmed draft. Other close matches can appear as optional edits. Preserve original scans and require confirmation.

## Optional cloud requests

The offline reader above remains local. Cloud controls are separate. The typed request service in src/features/cloud/service.ts returns Result with either a draft transcription or quoted study cards and highlights. Each call requires a separate send action. See [cloud setup](CLOUD.md).

## Android preview 0.0.13

Cloud jobs use Result and a cancellable Job. A user action authorizes only the described operation, which may span multiple sequential calls. POST /study accepts optional limit (1–20) and exclude (up to 100 question strings). Omitting them keeps older APK behavior. POST /quiz accepts a value array of 1–10 front and back pairs. Only validated alternatives, source indexes and explanations return. Local IDs and grading stay on device. See CLOUD.md for preview limits.

## Preview 0.0.14

Authenticated GET /usage and X-Inkall-Usage on successful AI responses expose day, used, limit and remaining. The Create screen stores the last snapshot and refreshes with explicit consent using a saved code. These counts measure gateway starts only. Device AI model bridges are retired. The original experiments are archived outside the Android application.
