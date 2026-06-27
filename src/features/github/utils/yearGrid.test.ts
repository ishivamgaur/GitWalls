import {
  buildYearGrid,
  getContributionTotalForYear,
  getYearProgress,
} from './yearGrid';

describe('yearGrid', () => {
  it('renders every day in regular and leap years', () => {
    expect(buildYearGrid([], 2025)).toHaveLength(365);
    expect(buildYearGrid([], 2024)).toHaveLength(366);
  });

  it('keeps contributions mapped while filling missing dates', () => {
    const grid = buildYearGrid(
      [{ date: '2026-02-10', count: 4, level: 2 }],
      2026,
    );

    expect(grid.find(day => day.date === '2026-02-10')?.contribution?.count).toBe(
      4,
    );
    expect(grid.find(day => day.date === '2026-02-11')?.contribution).toBeNull();
  });

  it('reports completed past years with no remaining days', () => {
    expect(getYearProgress(2020)).toEqual({
      currentDay: 366,
      daysLeft: 0,
      totalDays: 366,
    });
  });

  it('uses the authenticated GitHub total for the current year', () => {
    const contributions = {
      days: [
        { date: '2025-12-31', count: 4, level: 2 as const },
        { date: '2026-01-01', count: 3, level: 2 as const },
      ],
      totalContributions: 7,
      currentStreak: 1,
      longestStreak: 1,
      todayCount: 0,
    };

    expect(getContributionTotalForYear(contributions, 2026, 2026)).toBe(7);
    expect(getContributionTotalForYear(contributions, 2025, 2026)).toBe(4);
  });
});
