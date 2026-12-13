function day(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}
export function daysLeft(exam: number, now: Date) {
  return day(new Date(exam)) - day(now);
}
export function countdown(exam: number, now = new Date()) {
  const left = daysLeft(exam, now);
  if (left < 0) return 'Exam passed';
  return left === 0 ? 'Exam today' : left === 1 ? 'Exam tomorrow' : 'Exam in ' + left + ' days';
}
export function examTime(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 9).getTime();
}
