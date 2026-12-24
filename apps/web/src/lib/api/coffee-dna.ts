import { apiClient } from '../api-client';
import type { CoffeeDnaResponse, UpdateCoffeePreferencesInput } from './types';

export const coffeeDnaApi = {
  get: () => apiClient<CoffeeDnaResponse>('/coffee-dna'),
  updatePreferences: (input: UpdateCoffeePreferencesInput) =>
    apiClient<CoffeeDnaResponse>('/coffee-dna/preferences', {
      method: 'PUT',
      body: input,
    }),
};
