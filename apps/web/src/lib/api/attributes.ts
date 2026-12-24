import { apiClient, type RequestOptions } from '../api-client';
import { buildQueryString } from './query';
import type { Attribute, AttributeCategory } from './types';

export const attributesApi = {
  list: (category?: AttributeCategory, options?: RequestOptions) =>
    apiClient<Attribute[]>(
      `/attributes${buildQueryString(category !== undefined ? { category } : undefined)}`,
      options,
    ),
  getById: (id: string, options?: RequestOptions) =>
    apiClient<Attribute>(`/attributes/${encodeURIComponent(id)}`, options),
  listByCategory: (category: AttributeCategory, options?: RequestOptions) =>
    apiClient<Attribute[]>(`/attributes/category/${encodeURIComponent(category)}`, options),
};
