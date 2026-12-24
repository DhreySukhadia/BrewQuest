import { apiClient, type RequestOptions } from '../api-client';
import type { CoffeeDnaResponse, UpdateCoffeePreferencesInput } from './types';

export const coffeeDnaApi = {
  get: (options?: RequestOptions) => apiClient<CoffeeDnaResponse>('/coffee-dna', options),
  updatePreferences: (input: UpdateCoffeePreferencesInput) =>
    apiClient<CoffeeDnaResponse>('/coffee-dna/preferences', {
      method: 'PUT',
      body: input,
    }),
};
