import { parseContributionHtml } from './contributionsScraper';

describe('parseContributionHtml', () => {
  it('reads exact counts and supports changing attribute order', () => {
    const html = `
      <td data-date="2026-06-24" data-level="2"></td>
      <tool-tip>5 contributions on June 24th.</tool-tip>
      <td data-level="4" class="ContributionCalendar-day" data-date="2026-06-25"></td>
      <tool-tip>1,234 contributions on June 25th.</tool-tip>
    `;

    expect(parseContributionHtml(html)).toEqual([
      { date: '2026-06-24', count: 5, level: 2 },
      { date: '2026-06-25', count: 1234, level: 4 },
    ]);
  });
});
