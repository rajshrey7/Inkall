# Inkall for Android

Inkall turns notes into editable flashcards and schedules reviews with FSRS. Typed notes, image recognition, PDF page recognition and reviews work offline. Optional AI uses a one-time model download and runs locally on supported 64-bit Android devices.

## Install the 0.0.12 preview

Keep the installed app and its data. Use the same Expo project, Android package and signing key as your first preview. Do not uninstall the old app to resolve a signature error. Uninstalling clears local decks.

From your existing Git checkout on Windows, use the following commands in Command Prompt. The new branch name is for the first checkout only.

```bat
cd /d D:\Inkall-Dev
git fetch origin
git switch -c inkall-v012 origin/dev
npm ci
npx eas-cli@latest project:info
npx eas-cli@latest build --platform android --profile preview
```

Before starting the build, verify that project info shows the same project as the existing APK. The dynamic app configuration preserves the project ID in your local app.json. If it is missing, restore the existing link under expo.extra.eas.projectId in app.json. Avoid creating another project. EAS runs prebuild and Gradle in the cloud. A new APK is required for the native reader and AI runtime. Download the APK on the phone and choose **Update**.

## Study

- **Today** shows scheduled reviews and daily progress. Reveal each answer and grade it. Each grade saves immediately, even when a session ends early.
- **Decks** lets you create, search, rename and delete decks. Open a deck to add cards, search both sides, edit a card without resetting its schedule or delete it. Deletion removes the associated review records after confirmation.
- **Create** accepts ordinary sentences and one definition per line. Try “A stack stores items in last-in, first-out order.” or “Stack: Last in, first out”. Preview quick cards, correct either side, remove unwanted drafts and choose a destination. Duplicate cards are skipped.
- **Progress** shows seven days of ratings and a daily goal. The default is 10 reviews. Tap the pencil to change it. One or more ratings on a local calendar day counts toward the streak, independently of the goal.

## Quizzes and planning

- Open a deck and tap **Take a quiz**. Quizzes use up to ten prompts. Conflicting questions and cards that give away their answers are skipped. Fewer cards may be used when suitable choices are unavailable. Questions mix multiple choice, true or false, and fill in the blank where suitable. The app prefers choices from your deck. When there are fewer than four distinct answers, an installed local model may suggest extra choices. Check generated choices for ambiguity.
- Finish to save your score. **Rate missed cards Again** applies one rating per missed card, including cards due later. Closing without that action leaves schedules unchanged.
- Tap **Set exam date** in a deck. Inkall assumes 9 AM local time on that date. Use the cross to clear it. The nearest upcoming exam appears on Today.
- **Plan** shows the ready queue, weak cards and estimated recall on exam day. Choose a daily limit per exam deck. The default is 50. The goal on Progress counts actual ratings and is independent of this limit.
- Use **Progress → Study reminders** to opt into local daily notifications and an extra alert 48 hours before an exam. Exams at the same time share an alert. Android can delay delivery. You can change the time or turn reminders off.

## Local backups

Choose **Export deck** inside the deck and select a private folder on your phone. These JSON files are unencrypted. They include questions, answers, suspended status, card schedules and exam date. They exclude original documents, quiz attempts, rating history, daily totals, the model and app settings.

Choose **Decks → Restore from backup** to create a separate copy with fresh IDs. A name collision adds a numbered suffix. Restore accepts Inkall format 1 files up to 8 MiB and 10,000 cards. Check the restored copy before deleting anything.

See [preview checks](docs/RELEASE.md) for the status of device testing.

## Reading handwritten notes

In **Create**, switch on **Handwriting** before taking a photo or opening an image or scanned PDF. Photograph a single column straight on. Use the ordinary mode for selectable PDF text. Basic scans runs two offline passes, so it can take longer. It uses the existing Latin text and English OCR engines. Joined letters, symbols and cursive writing can still be misread.

For the earlier OCR workflow, choose **Basic scans**. Tap **Enlarge** to inspect the source. If the two readings differ, compare **Original** and **Enhanced**. Edits stay separate. Tap **Add to notes** to append the selected text. If both readings are blank, type from the preview or retake a closer photo. Check negations, numbers and units. Review the source excerpts alongside your draft questions. Previously saved cards stay untouched.

### Visual reader beta

1. Handwriting opens **Visual reader** first. From **Basic scans**, use **Read visually · Beta** to return. The optional English reader needs a one-time 7.9 MB download. You can remove it on this screen without deleting cards.
2. Tap two opposite corners of the writing to exclude the desk, other pages and the binding. Choose **Find and read lines** for one column of up to 40 lines. To retry a difficult line, select it tightly and switch on single-line mode.
3. Optionally add the subject and hard-to-spell terms in **Page context** before reading. If the on-device Qwen model is installed, you can enable or disable local AI vocabulary suggestions. The model sees keywords extracted from the page. It cannot see the pixels. The visual reader and dictionary also work without Qwen. A fourth pass enlarges short groups of strokes when space permits.
4. Compare the proposed text with the handwriting. Tap **Compare other readings** to select another scan or edit directly. When a final 9 might be a handwritten g, Inkall shows the two readings and their source numbers. A spelling suggestion can still be a different word. Numeric disagreements are flagged, and matching readings can still be wrong. Words from lines you already checked can appear as spelling suggestions for this page. Only checked lines can enter your notes. Watch for a missing line, a digit in place of a unit, a changed decimal or a lost negation.
5. Tap **I checked this line** or **Skip line** and add the checked lines. Check the combined notes before generating cards. This reader can still misread entire words. Reviewed text is the source for flashcard generation.

The visual reader uses [PaddleOCR English mobile recognition](https://huggingface.co/PaddlePaddle/en_PP-OCRv5_mobile_rec_onnx/tree/3fafbc3b5dcf93dd72add9f48368be8a3a2cd33b) with ONNX Runtime on the phone. The two optional model downloads together use 499,252,419 bytes. The installed application, native libraries, cache and user data use additional space. Measure total storage on the target phone before claiming a 1 GB footprint.

## Import and AI

On Android 15 and newer, Inkall first looks for selectable PDF text. For photos and scans, it tries a second offline reader for printed English if the first reader fails or finds no text. Both readers are included in the APK. You can import notes without downloading the AI model.

1. In **Create**, tap **Camera**, **Image** or **PDF**. For a PDF, choose a page and append its text. Repeat for other pages. Use unlocked PDFs and sharp images with clear Latin-script text. Handwriting and complex layouts can be unreliable.
2. Correct the text. Imported text appends to existing notes. Source files are temporary and original documents are left untouched. Save cards before closing the app.
3. **Preview quick cards** uses local rules for up to 40 drafts. For AI, expand **On-device AI** and download the 491 MB Qwen2.5 0.5B Instruct model. Have at least 600 MB free. The model can be removed without deleting decks.
4. **Generate with AI** works on sections up to 1,800 characters and produces up to five drafts. Check answers before saving. If inference fails, the preview identifies the rule-based fallback. Switch AI off for longer passages.
5. Check the source under each draft when available. Inkall uses the sentence to phrase English questions and keeps a blank in the original sentence for some tricky facts. Tap **Use original wording with a blank** when offered, then **Use question** to switch back. Editing the draft keeps your changes and removes this switch.

These changes apply to new drafts. To revisit older questions, edit the existing cards or preview the corrected notes again in a separate deck.

## Development

Use Node 24, npm and Git. Android SDK and JDK are needed only for a local native build. Android API 26 is the minimum. Expo Go does not include the custom native modules.

```sh
npm ci
npm run typecheck
npm run lint
npm test
npx expo-doctor
npx expo export --platform android
```

For a local development build run `npm run android`. The Expo prebuild plugin adapts the pinned llama.rn bridge to React Native's direct call invoker. Do not commit generated Android files or weights.

## Device acceptance

Install over the previous preview. Check an existing deck, edit a card, rename a test deck and confirm the schedule persists. Import a camera image and a scanned PDF page. Correct extracted text, preview and save cards. Download the model, enable airplane mode and generate a draft from a short paragraph. Confirm whether it used AI or the fallback. Set a daily goal of one, grade a card and reopen Inkall. Check that the deck, goal and daily count survived. Delete only the temporary test deck and verify the study count stays the same.

## Offline research

See [Inkall Intelligence experiments](research/README.md) for local card and handwriting evaluation.
