export function dayKey(d: Date) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

export function summarize(
  days: { day: string; total: number }[],
  goal: number,
  now: Date,
) {
  const counts = new Map(days.map(({ day, total }) => [day, total]));
  const dateAt = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  const totalAt = (offset: number) => counts.get(dayKey(dateAt(offset))) ?? 0;
  const today = totalAt(0);
  // Keep yesterday's streak until the end of today.
  let streak = 0;
  for (let offset = today ? 0 : -1; totalAt(offset) > 0; offset--) streak++;
  const week = Array.from({ length: 7 }, (_, i) => ({
    date: dateAt(i - 6),
    total: totalAt(i - 6),
  }));
  return {
    week,
    streak,
    today,
    goal,
    weekTotal: week.reduce((sum, d) => sum + d.total, 0),
  };
}
