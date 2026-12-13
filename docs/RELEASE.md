# Inkall Android 0.0.6 preview

This preview targets the existing Android application with version code 6. The candidate lives on dev. The stable v0.2.0 tag remains pending phone verification. Use the same Expo project and signing key as earlier previews. Install as an update. The database migrates in place to version 4. Keep the upgraded database on this version or newer because earlier previews cannot open it.

## Automated checks

Run the commands in the README with Node 24. The suite uses on-disk SQLite behind the Expo test adapter. It covers migration, rollback, countdowns, grading, quiz scores, reminder reconciliation and backup validation. A 1,000-card regression exercises planning, quiz generation, JSON export and restore, then reopens both decks. Android prebuild and Metro export check the native configuration and JS bundle. Device timings require a signed build.

## Device checks before release

- [ ] Preview “The assembly was held in 1949. An array can store multiple values.” Check for a time question and a question about an array. Switch the date question to a blank and back. Edit it, save and verify the wording in a quiz. Repeat with on-device AI and check the source excerpts.

- [ ] Install over the previous APK. Verify old decks, schedules, goals and streaks. Restart while offline and check the data again.
- [ ] In airplane mode, import a camera photo, JPEG, selectable PDF and scanned PDF. Check spaces, edit the notes, save cards and review one. Try an empty scan and a locked PDF.
- [ ] Compare Original and Enhanced on handwritten pages. Check each line against the source, including names and units. Cancel once and confirm the notes stay unchanged. Accept one edit and check it appears once. Verify question wording and source excerpts.
- [ ] Generate a mixed quiz from eight distinct cards. Miss one and rate it Again once. Check progress. Repeat without the optional model and with a verified installed model.
- [ ] Set an exam more than two days away. Compare Plan and Today. Change the daily cap, then move the exam to tomorrow. Check that new cards wait. Clear the date to resume ordinary study.
- [ ] Enable reminders for a few minutes ahead, background the app and confirm delivery in airplane mode. Verify the additional alert at the 48-hour boundary. Reschedule and disable reminders. Check denied permissions and reboot behavior.
- [ ] Export a deck to a local folder. Restore it twice, verify card counts and schedules, and check that a malformed file leaves existing decks unchanged.
- [ ] Measure cold launch, answer reveal and single-page OCR on a mid-range Android phone. Targets are under 2 seconds, 100 milliseconds and 3 seconds respectively. Check memory during scans, model use and large restores.

Record device model, Android version, preview build and failures without private notes. After the checks pass, complete tasks 2.12 and 2.15 and follow the release workflow in AGENTS.md.
