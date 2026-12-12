# Inkall

Inkall turns typed notes into flashcards and saves decks on your device. The roadmap in docs/TASKS.md covers handwritten notes and exam planning.

## Build an Android APK in the cloud

From the project folder with dependencies installed, sign in to your Expo account and start a preview build.

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

On the first build, link Inkall to your Expo account and let EAS generate an Android signing key. Open the finished build link on your Android phone and install the APK. The preview includes the JavaScript bundle so you can test saved decks in airplane mode.

## Run locally on Windows or macOS

Install Node.js 24 LTS, Git, and the Android Studio SDK and JDK required by Expo SDK 58. Start an Android emulator or connect an Android phone with USB debugging enabled. Android 8.0 (API 26) is the minimum target.

From the project folder containing package-lock.json, run the following commands.

```sh
npm ci
npm run android
```

The Android command builds and installs a native development client and starts Metro. After that initial build, use `npm start` for JavaScript-only changes. The initial dependency install and Android build require internet access.

## Check the scaffold

```sh
npm run typecheck
npm run lint
npm test
```

For the device acceptance check, launch the development client, confirm that **Inkall**, **Today**, and **Your review plan** appear, and confirm there is no error overlay. See AGENTS.md for the branch and commit workflow.

## Save and reopen a deck

Run `npm run android` once when updating from the preview-only version to include native SQLite support.

1. On **Today**, enter two lines of notes. Try `Stack: Last in, first out` and `Queue: First in, first out`.
2. Tap **Preview flashcards**, name the deck **DSA**, then tap **Save to deck**.
3. Tap **DSA** under **Your review plan** to read both cards.
4. Close the app completely, reopen it and check that **DSA** still has both cards. For a development build, keep Metro running.
5. Preview another note and select **DSA** to add it, or choose **+ New deck**. Saving an identical card to the same deck skips that card and preserves its review progress.

Only saved flashcards persist. Editing the input clears the preview.

## Review saved cards

Tap **Start review** on Today. Each session includes the cards due when you start, across all decks. Recall the answer, tap **Show answer**, then choose **Again**, **Hard**, **Good**, or **Easy**. Each rating saves immediately. You can end a session early and return to any outstanding cards. When the queue is empty, Today shows your next scheduled review.
