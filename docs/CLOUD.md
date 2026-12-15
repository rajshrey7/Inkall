# Private cloud preview

The app works offline without configuration. The cloud option uses a single personal access code for one tester. Keep this server private. Before wider distribution, add individual authentication, persistent quotas and a privacy review.

## Deploy the gateway

1. Use Node 24. Run `node --test server/check.mjs` from the repository root. This uses a local server with a fake provider.
2. Generate a private code with `node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"`. Save it in a password manager.
3. Deploy the **server directory** as the Docker build context behind HTTPS. Set secret variables INKALL_TOKEN to that code and GEMINI_API_KEY to a separate Gemini project key on the server only. The container listens on PORT, default 8080. For a local reverse proxy use `node server/index.mjs` on loopback. Disable request and authorization logging. Allow 4.2 MB requests and at least 80 seconds. Use a single instance. Set an external spending limit or quota before going live. The in-memory cap of 30 attempts per UTC day resets on restart. Two requests can run concurrently.
4. The preview profile in eas.json sets EXPO_PUBLIC_INKALL_URL to the Inkall Render origin. Forks must replace it with their own HTTPS origin. This URL is visible in the APK. Never add either secret to Expo. Run `npx eas-cli@latest build --platform android --profile preview` and install the APK on the phone.

## Check on Android

Create opens with handwriting review enabled. Pick a photo, tap Read page with Gemini, check the whole page including background details, then confirm. Enter the Inkall access code once and optionally enable Remember on this phone. A successful request stores the code in Expo SecureStore. Forget saved access code removes it from this installation. The API key stays on Render. Every upload still requires confirmation.

Choose PDF and select the first and last page. A blank last page means through the end. Preview one page for side-by-side comparison. The range action imports sequential drafts into editable notes. Cloud mode sends one rendered JPEG per page. Offline mode uses local recognition. A failure after successful pages keeps the partial draft and selects the failed page. Cancel discards the batch. Drafts are in memory. Verify each measurement against the original and resolve [?] marks before generating.

Generate with Gemini processes all entered notes, including earlier imports. Choose Auto, 10, 25, 50 or 100. Targets are upper bounds. Up to 120,000 characters are split into sections. Review the quoted sources. A partial result identifies incomplete coverage. Summary excerpts are temporary. Quick cards offline still works without credentials.

In a deck, Gemini practice samples up to 5, 10, 25 or 50 distinct active cards and sends question and answer pairs only. The app uses the saved answer for grading and Gemini for alternatives and explanations. Check ambiguous options before applying missed cards to review. The offline mixed quiz remains available.

The server calls Google Gemini 3.1 Flash-Lite. The gateway does not persist inputs. Use only non-sensitive public material for adult developer tests. Free-tier inputs and responses may be reviewed and used by Google. No automatic retry. A failed request may incur charges. Never submit private evaluation pages without permission.

## Limits

POST /read accepts a JSON value field containing JPEG base64 up to 4 million characters. POST /study accepts text up to 16,000 characters. POST /quiz accepts up to ten front and back pairs per request. All routes require Authorization with a Bearer access code. Quoted answers and numeric checks reduce errors but cannot establish factual correctness. Verify live accuracy on consented, writer-disjoint pages separately from mock tests.

## Windows local check

From the project root with Node 24 run `node server/setup.mjs`, then `notepad server\\.env`. Fill the blank GEMINI_API_KEY privately. Keep GEMINI_MODEL set to gemini-3.1-flash-lite. Keep the generated INKALL_TOKEN separate. Existing entries are preserved. Run `git check-ignore server/.env` before saving secrets.

Run `node server/verify.mjs` to send one sample astronomy prompt. This uses API quota. The check verifies structured text generation only. Run `node --env-file=server/.env server/index.mjs` for the loopback gateway. A phone still requires HTTPS deployment and a configured build. Rebuild clients with the updated Google consent screen before switching a deployed server.
