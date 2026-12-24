import { apiClient } from '../api-client';
import { buildQueryString } from './query';
import type { RecommendationsResponse } from './types';

export const recommendationsApi = {
  get: (limit?: number) =>
    apiClient<RecommendationsResponse>(
      `/recommendations${buildQueryString(limit !== undefined ? { limit } : undefined)}`,
    ),
};
