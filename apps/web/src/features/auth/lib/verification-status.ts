/**
 * What the last verification-email request actually returned, kept for this browser tab only so
 * the verify page can tell the truth: "check your inbox" only when the server accepted the send.
 */
export type VerificationSendStatus = 'sent' | 'unavailable' | 'failed';

export interface VerificationSendRecord {
  email: string;
  status: VerificationSendStatus;
  /** Epoch ms of the request, for the resend cooldown. */
  at: number;
}

const STORAGE_KEY = 'brewquest.verification-send';

export function saveVerificationSend(record: VerificationSendRecord) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage can be unavailable (private mode, blocked); the page then shows its neutral state.
  }
}

export function readVerificationSend(): VerificationSendRecord | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VerificationSendRecord>;
    if (typeof parsed.email !== 'string' || typeof parsed.at !== 'number') return null;
    if (parsed.status !== 'sent' && parsed.status !== 'unavailable' && parsed.status !== 'failed') {
      return null;
    }
    return parsed as VerificationSendRecord;
  } catch {
    return null;
  }
}

export function clearVerificationSend() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Webmail inboxes for common providers, so "Open email app" can open the right inbox. */
const WEBMAIL: Array<[RegExp, string]> = [
  [/^(gmail|googlemail)\.com$/, 'https://mail.google.com/mail/u/0/#inbox'],
  [/^(outlook|hotmail|live|msn)\.[a-z.]+$/, 'https://outlook.live.com/mail/0/inbox'],
  [/^(yahoo|ymail)\.[a-z.]+$/, 'https://mail.yahoo.com/'],
  [/^(icloud|me|mac)\.com$/, 'https://www.icloud.com/mail'],
  [/^(proton\.me|protonmail\.com|pm\.me)$/, 'https://mail.proton.me/u/0/inbox'],
];

/** The provider's inbox URL, or null when the domain isn't a known webmail provider. */
export function webmailInboxUrl(email: string): string | null {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return null;
  return WEBMAIL.find(([pattern]) => pattern.test(domain))?.[1] ?? null;
}
