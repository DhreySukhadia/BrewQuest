import { registerAs } from '@nestjs/config';
import { getAuthSecret } from './auth-secret';

export default registerAs('auth', () => ({
  secret: getAuthSecret(),
  baseUrl: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
}));
