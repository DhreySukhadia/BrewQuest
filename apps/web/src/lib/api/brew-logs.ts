import { apiClient } from '../api-client';
import { buildQueryString } from './query';
import type {
  BrewLog,
  BrewLogsQuery,
  BrewLogWriteResult,
  CreateBrewLogInput,
  Paginated,
  UpdateBrewLogInput,
} from './types';

export const brewLogsApi = {
  list: (query?: BrewLogsQuery) =>
    apiClient<Paginated<BrewLog>>(
      `/brew-logs${buildQueryString(query ? { ...query } : undefined)}`,
    ),
  getById: (id: string) => apiClient<BrewLog>(`/brew-logs/${encodeURIComponent(id)}`),
  create: (input: CreateBrewLogInput) =>
    apiClient<BrewLogWriteResult>('/brew-logs', { method: 'POST', body: input }),
  update: (id: string, input: UpdateBrewLogInput) =>
    apiClient<BrewLogWriteResult>(`/brew-logs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
    }),
  remove: (id: string) =>
    apiClient<void>(`/brew-logs/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
