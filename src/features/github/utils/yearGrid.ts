import { ContributionData, ContributionDay } from '../types';

export type YearGridDay = {
  contribution: ContributionDay | null;
  date: string;
  isFuture: boolean;
  isToday: boolean;
};

export type YearProgress = {
  currentDay: number;
  daysLeft: number;
  totalDays: number;
};

export function buildYearGrid(
  days: ContributionDay[],
  year: number,
): YearGridDay[] {
  const totalDays = getDaysInYear(year);
  const contributionMap = new Map(
    days
      .filter(day => day.date.startsWith(`${year}-`))
      .map(day => [day.date, day]),
  );
  const todayKey = getLocalDateKey(new Date());

  return Array.from({ length: totalDays }, (_value, index) => {
    const date = new Date(Date.UTC(year, 0, index + 1));
    const dateKey = getUtcDateKey(date);

    return {
      contribution: contributionMap.get(dateKey) ?? null,
      date: dateKey,
      isFuture: dateKey > todayKey,
      isToday: dateKey === todayKey,
    };
  });
}

export function getYearProgress(year: number): YearProgress {
  const totalDays = getDaysInYear(year);
  const today = new Date();
  const currentYear = today.getFullYear();

  if (year < currentYear) {
    return { currentDay: totalDays, daysLeft: 0, totalDays };
  }

  if (year > currentYear) {
    return { currentDay: 0, daysLeft: totalDays, totalDays };
  }

  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, today.getMonth(), today.getDate());
  const currentDay = Math.floor((current - start) / millisecondsPerDay) + 1;

  return {
    currentDay,
    daysLeft: totalDays - currentDay,
    totalDays,
  };
}

/**
 * Keeps the current-year wallpaper total aligned with GitHub's authenticated
 * contribution total. Historical years still use the days available for that
 * specific calendar year.
 */
export function getContributionTotalForYear(
  contributions: ContributionData,
  year: number,
  currentYear: number = new Date().getFullYear(),
): number {
  if (year === currentYear) {
    return contributions.totalContributions;
  }

  return contributions.days
    .filter(day => day.date.startsWith(`${year}-`))
    .reduce((total, day) => total + day.count, 0);
}

function getDaysInYear(year: number): number {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;
}

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getUtcDateKey(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const millisecondsPerDay = 24 * 60 * 60 * 1000;
