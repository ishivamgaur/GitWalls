import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { ContributionData, GithubRepository, GithubUser } from '../types';
import { fetchContributions } from './contributionsScraper';

export const githubApi = createApi({
  reducerPath: 'githubApi',
  baseQuery: fetchBaseQuery({
    baseUrl: 'https://api.github.com/',
    prepareHeaders: headers => {
      headers.set('Accept', 'application/vnd.github+json');
      headers.set('X-GitHub-Api-Version', '2022-11-28');
      return headers;
    },
  }),
  endpoints: builder => ({
    getUser: builder.query<GithubUser, string>({
      query: username => `users/${encodeURIComponent(username)}`,
    }),
    getUserRepositories: builder.query<GithubRepository[], string>({
      query: username =>
        `users/${encodeURIComponent(
          username,
        )}/repos?per_page=100&sort=updated&type=owner`,
    }),
    getContributions: builder.query<ContributionData, string>({
      queryFn: async username => {
        try {
          const data = await fetchContributions(username);
          return { data };
        } catch (error) {
          return {
            error: {
              status: 'CUSTOM_ERROR',
              error: String(error),
            },
          };
        }
      },
    }),
  }),
});

export const {
  useGetUserQuery,
  useGetUserRepositoriesQuery,
  useGetContributionsQuery,
} = githubApi;
