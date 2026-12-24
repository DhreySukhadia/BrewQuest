import { apiClient } from '../api-client';
import { buildQueryString } from './query';
import type { Attribute, AttributeCategory } from './types';

export const attributesApi = {
  list: (category?: AttributeCategory) =>
    apiClient<Attribute[]>(
      `/attributes${buildQueryString(category !== undefined ? { category } : undefined)}`,
    ),
  getById: (id: string) => apiClient<Attribute>(`/attributes/${encodeURIComponent(id)}`),
  listByCategory: (category: AttributeCategory) =>
    apiClient<Attribute[]>(`/attributes/category/${encodeURIComponent(category)}`),
};
