export type GithubUser = {
  avatar_url: string;
  bio: string | null;
  blog: string | null;
  followers: number;
  following: number;
  html_url: string;
  id: number;
  location: string | null;
  login: string;
  name: string | null;
  public_repos: number;
  total_private_repos?: number;
};

export type GithubRepository = {
  description: string | null;
  fork: boolean;
  full_name: string;
  html_url: string;
  id: number;
  language: string | null;
  name: string;
  pushed_at: string | null;
  stargazers_count: number;
  updated_at: string;
  owner: {
    login: string;
  };
};

export type GithubProfileSnapshot = {
  totalStars: number;
  totalCollaboratedProjects: number;
  primaryLanguage: string;
  mostStarredRepository?: GithubRepository;
  recentlyUpdatedRepository?: GithubRepository;
  languageUsage: Array<{
    language: string;
    count: number;
    percentage: number;
  }>;
};

export type ContributionDay = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

export type ContributionData = {
  days: ContributionDay[];
  totalContributions: number;
  currentStreak: number;
  longestStreak: number;
  todayCount: number;
};
