import type { AccountStatus, ExperienceTier, Role } from '@/lib/api/types';

export type { AccountStatus, ExperienceTier, Role };

/** Session user shape returned by Better Auth + BrewQuest additionalFields. */
export interface AuthUser {
  id: string;
  name: string;
  firstName: string;
  lastName?: string | null;
  username?: string | null;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: Role;
  status: AccountStatus;
  experienceTier: ExperienceTier;
  createdAt: Date | string;
  updatedAt: Date | string;
}
