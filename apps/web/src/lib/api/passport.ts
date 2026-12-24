import { apiClient } from '../api-client';
import type { PassportResponse } from './types';

export const passportApi = {
  get: () => apiClient<PassportResponse>('/passport'),
};
