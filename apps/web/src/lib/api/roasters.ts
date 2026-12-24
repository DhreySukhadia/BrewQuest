import { apiClient, type RequestOptions } from '../api-client';
import type { Roaster } from './types';

export const roastersApi = {
  list: (options?: RequestOptions) => apiClient<Roaster[]>('/roasters', options),
  getById: (id: string, options?: RequestOptions) =>
    apiClient<Roaster>(`/roasters/${encodeURIComponent(id)}`, options),
};
