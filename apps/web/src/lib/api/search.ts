import { apiClient } from '../api-client';
import { buildQueryString } from './query';
import type { CoffeePickerItem, CoffeeWithAttributes, Paginated, SearchCoffeesQuery } from './types';

export const searchApi = {
  coffees: (query?: SearchCoffeesQuery) =>
    apiClient<Paginated<CoffeeWithAttributes>>(
      `/search/coffees${buildQueryString(query ? { ...query } : undefined)}`,
    ),
  coffeePicker: (query?: SearchCoffeesQuery) =>
    apiClient<Paginated<CoffeePickerItem>>(
      `/search/coffee-picker${buildQueryString(query ? { ...query } : undefined)}`,
    ),
};
