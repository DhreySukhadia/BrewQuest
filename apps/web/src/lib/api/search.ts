import { apiClient, type RequestOptions } from '../api-client';
import { buildQueryString } from './query';
import type {
  CoffeePickerItem,
  CoffeeWithAttributes,
  Paginated,
  SearchCoffeesQuery,
} from './types';

export const searchApi = {
  coffees: (query?: SearchCoffeesQuery, options?: RequestOptions) =>
    apiClient<Paginated<CoffeeWithAttributes>>(
      `/search/coffees${buildQueryString(query ? { ...query } : undefined)}`,
      options,
    ),
  coffeePicker: (query?: SearchCoffeesQuery, options?: RequestOptions) =>
    apiClient<Paginated<CoffeePickerItem>>(
      `/search/coffee-picker${buildQueryString(query ? { ...query } : undefined)}`,
      options,
    ),
};
