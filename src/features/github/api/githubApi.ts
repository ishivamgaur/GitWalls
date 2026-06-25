import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

import { getAccessToken } from '../../../services/persistence/authStorage';
import { getSavedUsername } from '../../../services/persistence/usernameStorage';
import { ContributionData, GithubRepository, GithubUser } from '../types';
import { fetchContributions } from './contributionsScraper';
import { fetchGraphQLContributions } from './graphqlContributions';

export const githubApi = createApi({
  reducerPath: 'githubApi',
  baseQuery: fetchBaseQuery({
    baseUrl: 'https://api.github.com/',
    prepareHeaders: headers => {
      headers.set('Accept', 'application/vnd.github+json');
      headers.set('X-GitHub-Api-Version', '2022-11-28');
      
      const token = getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      
      return headers;
    },
  }),
  endpoints: builder => ({
    getUser: builder.query<GithubUser, string>({
      queryFn: async (username, _queryApi, _extraOptions, fetchWithBQ) => {
        const token = getAccessToken();
        const savedUsername = getSavedUsername();
        
        const endpoint = (token && savedUsername && username.toLowerCase() === savedUsername.toLowerCase())
          ? `user`
          : `users/${encodeURIComponent(username)}`;
          
        const result = await fetchWithBQ(endpoint);
        
        return result.data 
          ? { data: result.data as GithubUser } 
          : { error: result.error as any };
      },
    }),
    getUserRepositories: builder.query<GithubRepository[], string>({
      queryFn: async (username, _queryApi, _extraOptions, fetchWithBQ) => {
        const token = getAccessToken();
        const savedUsername = getSavedUsername();
        
        // If logged in and fetching own repos, use the authenticated endpoint to get private repos too
        const endpoint = (token && savedUsername && username.toLowerCase() === savedUsername.toLowerCase())
          ? `user/repos?per_page=100&sort=updated&affiliation=owner,collaborator`
          : `users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`;
          
        const result = await fetchWithBQ(endpoint);
        
        return result.data 
          ? { data: result.data as GithubRepository[] } 
          : { error: result.error as any };
      },
    }),
    getContributions: builder.query<ContributionData, string>({
      queryFn: async username => {
        try {
          const token = getAccessToken();
          const data = token 
            ? await fetchGraphQLContributions(username, token)
            : await fetchContributions(username);
            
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
