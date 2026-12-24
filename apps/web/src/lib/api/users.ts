import { apiClient, type RequestOptions } from '../api-client';
import type { UserProfile } from './types';

export const usersApi = {
  getById: (id: string, options?: RequestOptions) =>
    apiClient<UserProfile>(`/users/${encodeURIComponent(id)}`, options),
};
