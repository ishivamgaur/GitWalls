import { ContributionDay, ContributionData } from '../types';

/**
 * Scrapes the GitHub contributions calendar for a public user.
 *
 * GitHub exposes a lightweight HTML fragment at
 * `https://github.com/users/{username}/contributions` containing
 * `<td>` elements with `data-date` and `data-level` attributes.
 * We parse those to build a full year of contribution data.
 */
export async function fetchContributions(
  username: string,
): Promise<ContributionData> {
  const url = `https://github.com/users/${encodeURIComponent(
    username,
  )}/contributions`;

  const response = await fetch(url, {
    headers: {
      Accept: 'text/html',
      'User-Agent': 'GitWall-Mobile/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch contributions: ${response.status}`);
  }

  const html = await response.text();
  const days = parseContributionHtml(html);

  return buildContributionData(days);
}

/**
 * Parses the contribution calendar HTML to extract per-day data.
 *
 * Each contribution cell looks like:
 *   <td data-date="2024-06-15" data-level="3" ...>
 *
 * We capture both attributes with a single regex sweep.
 */
function parseContributionHtml(html: string): ContributionDay[] {
  const days: ContributionDay[] = [];

  // Match td elements with data-date and data-level attributes.
  // GitHub may order the attributes either way, so we handle both.
  const cellPattern =
    /data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="([0-4])"/g;

  let match = cellPattern.exec(html);
  while (match !== null) {
    const date = match[1];
    const level = Number(match[2]) as ContributionDay['level'];

    // Approximate commit count from the level when the exact count
    // is not embedded in the HTML attributes.
    const count = levelToApproximateCount(level);

    days.push({ date, count, level });
    match = cellPattern.exec(html);
  }

  // Also try the reverse attribute order pattern.
  const reversePattern =
    /data-level="([0-4])"[^>]*data-date="(\d{4}-\d{2}-\d{2})"/g;

  const existingDates = new Set(days.map(day => day.date));
  let reverseMatch = reversePattern.exec(html);
  while (reverseMatch !== null) {
    const level = Number(reverseMatch[1]) as ContributionDay['level'];
    const date = reverseMatch[2];

    if (!existingDates.has(date)) {
      days.push({ date, count: levelToApproximateCount(level), level });
      existingDates.add(date);
    }
    reverseMatch = reversePattern.exec(html);
  }

  // Sort chronologically.
  days.sort((a, b) => a.date.localeCompare(b.date));

  return days;
}

/**
 * Maps a GitHub contribution level (0-4) to an approximate commit count.
 * This is used when the exact count isn't available from the HTML.
 */
function levelToApproximateCount(level: ContributionDay['level']): number {
  const approximations: Record<number, number> = {
    0: 0,
    1: 1,
    2: 3,
    3: 6,
    4: 10,
  };

  return approximations[level] ?? 0;
}

/**
 * Builds computed contribution stats from the raw day-by-day data.
 */
function buildContributionData(days: ContributionDay[]): ContributionData {
  const totalContributions = days.reduce((sum, day) => sum + day.count, 0);

  const todayString = new Date().toISOString().slice(0, 10);
  const todayEntry = days.find(day => day.date === todayString);
  const todayCount = todayEntry?.count ?? 0;

  // Calculate current streak — consecutive days ending today (or yesterday)
  // with at least 1 contribution.
  const currentStreak = calculateCurrentStreak(days);

  // Calculate longest streak — the longest run of consecutive contributing days.
  const longestStreak = calculateLongestStreak(days);

  return {
    days,
    totalContributions,
    currentStreak,
    longestStreak,
    todayCount,
  };
}

/**
 * Counts consecutive contributing days ending at today or yesterday.
 *
 * We allow "yesterday" as the streak-end so that users who haven't
 * pushed yet today don't see their streak reset to 0 at midnight.
 */
function calculateCurrentStreak(days: ContributionDay[]): number {
  if (days.length === 0) {
    return 0;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let checkDate = new Date(today);

  // If today has no contributions yet, start checking from yesterday.
  const todayString = checkDate.toISOString().slice(0, 10);
  const todayEntry = days.find(day => day.date === todayString);
  if (!todayEntry || todayEntry.count === 0) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Walk backwards day by day.
  while (true) {
    const dateString = checkDate.toISOString().slice(0, 10);
    const entry = days.find(day => day.date === dateString);

    if (!entry || entry.count === 0) {
      break;
    }

    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
}

/**
 * Finds the longest consecutive run of days with ≥ 1 contribution.
 */
function calculateLongestStreak(days: ContributionDay[]): number {
  let longest = 0;
  let current = 0;

  for (const day of days) {
    if (day.count > 0) {
      current++;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }

  return longest;
}
