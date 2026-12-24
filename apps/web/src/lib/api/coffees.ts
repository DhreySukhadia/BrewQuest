import { apiClient } from '../api-client';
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
  list: () => apiClient<Coffee[]>('/coffees'),
  getById: (id: string) => apiClient<Coffee>(`/coffees/${encodeURIComponent(id)}`),
  listByRoaster: (roasterId: string) =>
    apiClient<Coffee[]>(`/coffees/roaster/${encodeURIComponent(roasterId)}`),
  getAttributes: (id: string) =>
    apiClient<CoffeeAttributeRelation[]>(`/coffees/${encodeURIComponent(id)}/attributes`),
  create: (input: CreateCoffeeInput) =>
    apiClient<Coffee>('/coffees', { method: 'POST', body: input }),
  review: (id: string, input: ReviewCoffeeInput) =>
    apiClient<CoffeeWithAttributes>(`/coffees/${encodeURIComponent(id)}/review`, {
      method: 'PATCH',
      body: input,
    }),
};

export const customCoffeesApi = {
  list: (params?: PaginationParams) =>
    apiClient<Paginated<CoffeeWithAttributes>>(
      `/custom-coffees${buildQueryString(params ? { ...params } : undefined)}`,
    ),
  getById: (id: string) =>
    apiClient<CoffeeWithAttributes>(`/custom-coffees/${encodeURIComponent(id)}`),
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
