/**
 * Client-side checks for the authentication forms. They mirror the server's rules so people get
 * feedback before submitting; the server (Better Auth + apps/api/src/lib/auth-user.ts) stays the
 * authority and its errors are still shown.
 */

/** Better Auth defaults (`emailAndPassword.minPasswordLength` / `maxPasswordLength`). */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/** Matches NAME_MAX_LENGTH in apps/api/src/lib/auth-user.ts (per name part). */
const NAME_PART_MAX_LENGTH = 50;

/** Pragmatic shape check; the server performs the authoritative validation. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address, like name@example.com.';
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Enter a password.';
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `Use ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  return null;
}

export function validatePasswordConfirmation(password: string, confirmation: string) {
  if (!confirmation) return 'Re-enter your password.';
  if (password !== confirmation) return "The passwords don't match.";
  return null;
}

export interface SplitName {
  firstName: string;
  lastName?: string;
}

/** "Ada Lovelace Byron" → { firstName: "Ada", lastName: "Lovelace Byron" }. */
export function splitFullName(value: string): SplitName {
  const [firstName = '', ...rest] = value.trim().split(/\s+/);
  const lastName = rest.join(' ');
  return lastName ? { firstName, lastName } : { firstName };
}

export function validateFullName(value: string): string | null {
  if (!value.trim()) return 'Enter your name.';
  const { firstName, lastName } = splitFullName(value);
  if (firstName.length > NAME_PART_MAX_LENGTH || (lastName?.length ?? 0) > NAME_PART_MAX_LENGTH) {
    return `Each part of your name can be up to ${NAME_PART_MAX_LENGTH} characters.`;
  }
  return null;
}

export type PasswordStrength = 0 | 1 | 2 | 3 | 4;

export const PASSWORD_STRENGTH_LABELS: Record<PasswordStrength, string> = {
  0: 'Too short',
  1: 'Weak',
  2: 'Fair',
  3: 'Good',
  4: 'Strong',
};

/**
 * A simple, explainable estimate: length plus variety (lower and upper case, digits, symbols).
 * Guidance only. The only hard rule is the length limit above.
 */
export function estimatePasswordStrength(password: string): PasswordStrength {
  if (password.length < PASSWORD_MIN_LENGTH) return 0;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  let score = 1;
  if (password.length >= 12) score += 1;
  if (variety >= 3) score += 1;
  if (variety === 4 || password.length >= 16) score += 1;
  return Math.min(score, 4) as PasswordStrength;
}
