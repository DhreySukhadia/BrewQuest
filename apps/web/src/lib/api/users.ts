import { apiClient } from '../api-client';
import type { UserProfile } from './types';

export const usersApi = {
  getById: (id: string) => apiClient<UserProfile>(`/users/${encodeURIComponent(id)}`),
};
