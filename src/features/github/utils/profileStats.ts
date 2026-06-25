import { GithubProfileSnapshot, GithubRepository } from '../types';

export function buildProfileSnapshot(
  repositories: GithubRepository[] = [],
  username: string = '',
): GithubProfileSnapshot {
  const ownRepositories = repositories.filter(repository => !repository.fork);
  const totalCollaboratedProjects = repositories.filter(
    r => r.owner && r.owner.login.toLowerCase() !== username.toLowerCase()
  ).length;
  
  const source = ownRepositories.length > 0 ? ownRepositories : repositories;
  const totalStars = source.reduce(
    (total, repository) => total + repository.stargazers_count,
    0,
  );

  const languageCounts = source.reduce<Record<string, number>>((acc, repository) => {
    if (!repository.language) {
      return acc;
    }

    acc[repository.language] = (acc[repository.language] ?? 0) + 1;
    return acc;
  }, {});

  const languageTotal = Object.values(languageCounts).reduce(
    (sum, count) => sum + count,
    0,
  );

  const languageUsage = Object.entries(languageCounts)
    .map(([language, count]) => ({
      language,
      count,
      percentage: languageTotal === 0 ? 0 : Math.round((count / languageTotal) * 100),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  return {
    totalStars,
    totalCollaboratedProjects,
    primaryLanguage: languageUsage[0]?.language ?? 'Unknown',
    mostStarredRepository: [...source].sort(
      (a, b) => b.stargazers_count - a.stargazers_count,
    )[0],
    recentlyUpdatedRepository: [...source].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    )[0],
    languageUsage,
  };
}

export function buildSyntheticHeatmap(repositories: GithubRepository[]) {
  const activeTimestamps = repositories
    .map(repository => repository.pushed_at ?? repository.updated_at)
    .filter(Boolean)
    .map(date => new Date(date).getTime());

  const today = new Date();
  const days = Array.from({ length: 84 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (83 - index));
    const dateStart = new Date(date.toDateString()).getTime();
    const activity = activeTimestamps.filter(timestamp => {
      const activeDate = new Date(timestamp);
      return new Date(activeDate.toDateString()).getTime() === dateStart;
    }).length;

    return {
      date: date.toISOString(),
      count: activity,
    };
  });

  return days;
}
