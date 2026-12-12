# Inkall

Inkall turns handwritten notes into editable text and locally generated flashcards. A daily review session uses FSRS to schedule each card. Android API 26+ is the first target.

## Phase 1

Use an Expo development build with React Native, strict TypeScript and Expo Router. Keep screens in app/, shared components in src/ui/, and implementation in src/features/. Screens call hooks, hooks call services, and services use SQLite repositories. Keep imported images and PDFs in temporary app cache. Persist the selected cards without retaining the source documents.

The MVP exit test runs in airplane mode. Capture a page, correct its OCR, generate and save cards, review them, then restart the app and verify the state persists.

## Phase 2

Add optional model downloads, on-device LLM generation with a rule-based fallback, quizzes, exam-weighted scheduling, local notifications and deck backups. The model downloader is the only network boundary. Run OCR and model inference separately, one page at a time.
