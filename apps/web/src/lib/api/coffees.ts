import { apiClient, type RequestOptions } from '../api-client';
import { buildQueryString } from './query';
import type {
  Coffee,
  CoffeeAttributeRelation,
  CoffeeWithAttributes,
  CreateCoffeeInput,
  CreateCustomCoffeeInput,
  Paginated,
  PaginationParams,
  ReviewCoffeeInput,
  UpdateCustomCoffeeInput,
} from './types';

export const coffeesApi = {
  list: (options?: RequestOptions) => apiClient<Coffee[]>('/coffees', options),
  getById: (id: string, options?: RequestOptions) =>
    apiClient<Coffee>(`/coffees/${encodeURIComponent(id)}`, options),
  listByRoaster: (roasterId: string, options?: RequestOptions) =>
    apiClient<Coffee[]>(`/coffees/roaster/${encodeURIComponent(roasterId)}`, options),
  getAttributes: (id: string, options?: RequestOptions) =>
    apiClient<CoffeeAttributeRelation[]>(`/coffees/${encodeURIComponent(id)}/attributes`, options),
  create: (input: CreateCoffeeInput) =>
    apiClient<Coffee>('/coffees', { method: 'POST', body: input }),
  review: (id: string, input: ReviewCoffeeInput) =>
    apiClient<CoffeeWithAttributes>(`/coffees/${encodeURIComponent(id)}/review`, {
      method: 'PATCH',
      body: input,
    }),
};

export const customCoffeesApi = {
  list: (params?: PaginationParams, options?: RequestOptions) =>
    apiClient<Paginated<CoffeeWithAttributes>>(
      `/custom-coffees${buildQueryString(params ? { ...params } : undefined)}`,
      options,
    ),
  getById: (id: string, options?: RequestOptions) =>
    apiClient<CoffeeWithAttributes>(`/custom-coffees/${encodeURIComponent(id)}`, options),
  create: (input: CreateCustomCoffeeInput) =>
    apiClient<CoffeeWithAttributes>('/custom-coffees', { method: 'POST', body: input }),
  update: (id: string, input: UpdateCustomCoffeeInput) =>
    apiClient<CoffeeWithAttributes>(`/custom-coffees/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: input,
    }),
  remove: (id: string) =>
    apiClient<void>(`/custom-coffees/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
