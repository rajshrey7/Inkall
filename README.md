# Inkall

An Android-first app for turning handwritten notes into flashcards. The first scaffold opens a Today screen. The roadmap is in docs/TASKS.md.

## Run on Windows or macOS

Install Node.js 24 LTS, Git, and the Android Studio SDK and JDK required by Expo SDK 58. Start an Android emulator or connect an Android phone with USB debugging enabled. Android 8.0 (API 26) is the minimum target.

From the extracted inkall folder:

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

## Note preview

On Today, enter one term and definition per line, for example `Stack: Last in, first out`, then select **Preview flashcards**. This offline preview stays in memory. Editing the notes clears the previous preview.
