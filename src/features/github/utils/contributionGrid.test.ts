import { buildContributionWeeks } from './contributionGrid';

describe('buildContributionWeeks', () => {
  it('ignores malformed dates without throwing', () => {
    const weeks = buildContributionWeeks(
      [
        { date: 'not-a-date', count: 1, level: 1 },
        { date: '2026-06-25', count: 4, level: 2 },
      ],
      20,
    );

    expect(weeks).toHaveLength(20);
    expect(weeks.flat().find(day => day?.date === '2026-06-25')).toBeDefined();
  });

  it('uses a safe default when column density is not finite', () => {
    expect(buildContributionWeeks([], Number.NaN)).toHaveLength(20);
  });
});
