# Android 0.0.14

Update from the same signing project. Open Progress to set your display name and appearance. In Create, check the cloud allowance after a request. Compare repeated identical submissions within ten minutes. Confirm day rollover, quiz feedback, swipe reveal, theme persistence, weekly exam selection, activity totals and offline reviews. Check existing decks and settings after restart. Measure installed size separately from JavaScript bundle size. Earlier optional downloads are not erased.

# Inkall Android 0.0.13 preview

Install as an update with the existing signing key. Deploy the matching dev server before testing quizzes. No new secrets or schema migration are required. The optional model controls are retired. Previously downloaded weights are left intact. See [cloud setup](CLOUD.md).

Check that existing decks survive the upgrade. Verify the daily chart against Progress. Exercise a multi-page PDF, a resumed range, a short note and a large deck. Check saving and forgetting the access code across restarts. Review generated questions against their excerpts. Verify Gemini quiz scores and missed cards. Repeat offline review and reminder checks in airplane mode. Do not use personal notes on the free tier.

## Historical 0.0.12 checklist


This preview targets the existing Android application with version code 12. The candidate lives on dev. The stable v0.2.0 tag remains pending phone verification. Use the same Expo project and signing key as earlier previews. Install as an update. The database migrates in place to version 4. Keep the upgraded database on this version or newer because earlier previews cannot open it.

## Automated checks

Run the commands in the README with Node 24. The suite uses on-disk SQLite behind the Expo test adapter. It covers migration, rollback, countdowns, grading, quiz scores, reminder reconciliation and backup validation. A 1,000-card regression exercises planning, quiz generation, JSON export and restore, then reopens both decks. Android prebuild and Metro export check the native configuration and JS bundle. Device timings require a signed build.

## Visual reader verification

The visual reader is experimental. The JVM tests exercise line separation, blank inputs, independent scaling of word groups, aspect ratio, repeated digits, candidate disagreement and invalid alphabets. Unit tests also cover download integrity, aborts, word alignment, conflicting units and approval. These checks cannot establish accuracy on an unfamiliar writer.

The desktop evaluation uses a manually cropped single column and a reference transcription. It compares matching lines after lowercasing and retaining ASCII letters, digits and periods, and counts decimal values on the correct lines separately. Results on a page used during development cannot predict accuracy for other writers or the phone camera. Keep references and private images outside Git.

## Device checks before release

- [ ] Confirm that handwriting opens the visual reader and Basic scans still works. Try a scan with up to four views with no language model, with local AI on and off, and with typed vocabulary. Check raw lines, spelling labels, disagreeing numbers and cancellation during AI processing. Verify that manually approved lines are the only ones imported.

- [ ] On the 6 GB phone, record installed storage before and after both optional downloads. Check the 1 GB target with the same decks, plus peak memory, time per line and total time for a 30-line page.
- [ ] Cancel a reader download. Retry and switch to airplane mode. Restart and read a photo and a PDF region without a connection. Stop one scan, check for late results and remove the reader. Verify the existing scan modes still work.
- [ ] Compare the two built-in passes and visual reading on previously unseen pages. Record missing lines, word errors and exact decimal and unit matches by row. Test corners in reverse order and single-line mode. Verify zoom, swap, spelling suggestions and unchecking after edits. Add checked lines once, then inspect the resulting drafts.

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

## Reader changes in 0.0.10

Repeated line spacing helps separate handwriting where strokes cross between rows. The four OCR views, download size and review requirements are unchanged. See [desktop replay](../research/ink/Replay.md) for evaluation scope. The Android PDF renderer, phone latency and actual memory use still need device verification.

## Reader changes in 0.0.11

The offline spelling pass can recover a word from intact interior letters and aligned alternate views. Corrections stay in the editable draft. Model files and storage formats are unchanged. See the word recovery section in [desktop replay](../research/ink/Replay.md).

## Reader changes in 0.0.12

Select one word in the handwriting preview and enable Single word or line. Check that an unfamiliar spelling can offer other possible words and that a selection requires fresh confirmation. Verify that the original remains available in Compare other readings. Check that digits and multiword drafts have no such controls. A new native build is needed. The experimental sequence model remains outside the app.

### Measurement review

The reader now flags standalone nines after decimals even when every view agrees. For an unsigned leading-dot decimal it can offer a value from another scan with the same fraction, unit and following word. Verify the photo before accepting. This replaces only the selected numeric span and clears confirmation. Conflicting candidates suppress the option.

Desktop replay of 266 cached lines across 11 pages left drafts byte-identical. Five ambiguous units and one supported leading-digit option appeared on the development notebook page. No prompts appeared on the other ten pages, which do not establish measurement accuracy. The recognition weights are unchanged.

### Full-line handwriting

The existing reader now checks individual words within full lines without an additional neural pass. Use a fresh native build. Verify spelling suggestions, raw comparison and confirmation on device. Desktop replay on 35 lines of a development photo recovered four word occurrences and proposed three more. On 46 lines of two previously studied AP English pages the draft stayed unchanged. Some optional suggestions were wrong. These examples cannot establish general accuracy or phone latency.
