import { ContributionData, ContributionDay } from '../types';

const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

const CONTRIBUTIONS_QUERY = `
  query($username: String!) {
    user(login: $username) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

export async function fetchGraphQLContributions(
  username: string,
  token: string,
): Promise<ContributionData> {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: CONTRIBUTIONS_QUERY,
      variables: { username },
    }),
  });

  if (!response.ok) {
    throw new Error(`GraphQL Error: ${response.status}`);
  }

  const json = await response.json();
  if (json.errors) {
    throw new Error(json.errors[0].message);
  }

  const calendar = json.data.user.contributionsCollection.contributionCalendar;
  
  const days: ContributionDay[] = [];
  
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      days.push({
        date: day.date,
        count: day.contributionCount,
        level: mapGraphQLLevel(day.contributionLevel),
      });
    }
  }

  // Sort by date just to be absolutely sure
  days.sort((a, b) => a.date.localeCompare(b.date));

  return buildContributionData(days, calendar.totalContributions);
}

function mapGraphQLLevel(levelStr: string): ContributionDay['level'] {
  switch (levelStr) {
    case 'NONE': return 0;
    case 'FIRST_QUARTILE': return 1;
    case 'SECOND_QUARTILE': return 2;
    case 'THIRD_QUARTILE': return 3;
    case 'FOURTH_QUARTILE': return 4;
    default: return 0;
  }
}

function buildContributionData(days: ContributionDay[], totalContributions: number): ContributionData {
  const todayString = toLocalDateKey(new Date());
  const todayEntry = days.find(day => day.date === todayString);
  const todayCount = todayEntry?.count ?? 0;

  const currentStreak = calculateCurrentStreak(days);
  const longestStreak = calculateLongestStreak(days);

  return {
    days,
    totalContributions,
    currentStreak,
    longestStreak,
    todayCount,
  };
}

function calculateCurrentStreak(days: ContributionDay[]): number {
  if (days.length === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let checkDate = new Date(today);

  const todayString = toLocalDateKey(checkDate);
  const todayEntry = days.find(day => day.date === todayString);
  if (!todayEntry || todayEntry.count === 0) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const dateString = toLocalDateKey(checkDate);
    const entry = days.find(day => day.date === dateString);

    if (!entry || entry.count === 0) break;

    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
}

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

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
