export type ScheduleRowLike = {
  period: string;
  days: number;
  category: string;
  endDate?: string;
};

/** Календарная дата YYYY-MM-DD в часовом поясе Москвы (Europe/Moscow). */
export function getMoscowDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  return `${year}-${month}-${day}`;
}

/** Возвращает только незавершённые заезды (endDate >= moscowDateKey). */
export function getActiveScheduleRows<T extends ScheduleRowLike>(
  rows: readonly T[],
  moscowDateKey: string,
): T[] {
  return rows.filter((row) => Boolean(row.endDate) && row.endDate! >= moscowDateKey);
}

/** Миллисекунды до следующей полуночи по Москве (Europe/Moscow, UTC+3). */
export function getMsUntilNextMoscowMidnight(date: Date = new Date()): number {
  const mskOffsetMs = 3 * 60 * 60 * 1000;
  const mskMs = date.getTime() + mskOffsetMs;
  const msInDay = 24 * 60 * 60 * 1000;
  const elapsedToday = ((mskMs % msInDay) + msInDay) % msInDay;
  return Math.max(1000, msInDay - elapsedToday + 1000);
}
