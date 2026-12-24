import { apiClient, type RequestOptions } from '../api-client';
import type { PassportResponse } from './types';

export const passportApi = {
  get: (options?: RequestOptions) => apiClient<PassportResponse>('/passport', options),
};
