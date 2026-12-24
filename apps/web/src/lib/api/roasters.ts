import { apiClient } from '../api-client';
import type { Roaster } from './types';

export const roastersApi = {
  list: () => apiClient<Roaster[]>('/roasters'),
  getById: (id: string) => apiClient<Roaster>(`/roasters/${encodeURIComponent(id)}`),
};
