import { ContributionDay } from '../types';

export function buildContributionWeeks(
  days: ContributionDay[],
  requestedWeeks: number,
): Array<Array<ContributionDay | null>> {
  const roundedWeeks = Number.isFinite(requestedWeeks)
    ? Math.round(requestedWeeks)
    : 20;
  const weekCount = Math.max(4, Math.min(52, roundedWeeks));
  const validDays = days.filter(day => isDateKey(day.date));
  const dayMap = new Map(validDays.map(day => [day.date, day]));
  const latestDateKey = [...validDays]
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.date;
  const latestTime = latestDateKey
    ? dateKeyToUtcTime(latestDateKey)
    : currentUtcDay();
  const latestDay = new Date(latestTime).getUTCDay();
  const endSaturdayTime =
    latestTime + ((6 - latestDay + 7) % 7) * millisecondsPerDay;
  const startSundayTime =
    endSaturdayTime - (weekCount * 7 - 1) * millisecondsPerDay;

  return Array.from({ length: weekCount }, (_week, weekIndex) =>
    Array.from({ length: 7 }, (_day, dayIndex) => {
      const dateTime =
        startSundayTime +
        (weekIndex * 7 + dayIndex) * millisecondsPerDay;
      return dayMap.get(utcTimeToDateKey(dateTime)) ?? null;
    }),
  );
}

const millisecondsPerDay = 24 * 60 * 60 * 1000;

function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function dateKeyToUtcTime(value: string): number {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function currentUtcDay(): number {
  const now = new Date();
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

function utcTimeToDateKey(value: number): string {
  const date = new Date(value);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
