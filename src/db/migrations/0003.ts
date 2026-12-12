// Historical reviews only have an epoch. Backfill using the phone's current timezone.
export const studyDaysMigration = `
CREATE TABLE IF NOT EXISTS study_days (
 day TEXT PRIMARY KEY NOT NULL,
 total INTEGER NOT NULL CHECK(total > 0)
);
INSERT OR IGNORE INTO study_days(day,total)
SELECT date(reviewed_at / 1000, 'unixepoch', 'localtime'), count(*)
FROM reviews GROUP BY date(reviewed_at / 1000, 'unixepoch', 'localtime');
`;
