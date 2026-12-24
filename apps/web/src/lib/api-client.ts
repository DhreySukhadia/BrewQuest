/**
 * Centralized API Client wrapper for HTTP requests to the NestJS Backend API.
 */
import { endExpiredSession } from './session-expiry';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export class ApiError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly details: unknown;

  constructor(status: number, statusText: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.details = details;
  }
}

/** The request never got an answer: offline, the API is down, or the browser blocked it. */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Could not reach the BrewQuest API', { cause });
    this.name = 'NetworkError';
  }
}

export interface ApiClientOptions extends Omit<RequestInit, 'body'> {
  body?: BodyInit | object | null;
}

/** What callers of the read functions in `lib/api` may pass, e.g. to cancel a request. */
export type RequestOptions = Pick<ApiClientOptions, 'signal'>;

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') {
    return fallback;
  }

  const record = payload as Record<string, unknown>;
  if (Array.isArray(record.message)) {
    const messages = record.message.filter((item): item is string => typeof item === 'string');
    if (messages.length > 0) return messages.join(', ');
  }
  if (typeof record.message === 'string' && record.message.trim()) {
    return record.message;
  }
  if (typeof record.error === 'string' && record.error.trim()) {
    return record.error;
  }

  return fallback;
}

function isBodyInitLike(value: unknown): value is BodyInit {
  if (typeof value === 'string') return true;
  if (typeof FormData !== 'undefined' && value instanceof FormData) return true;
  if (typeof URLSearchParams !== 'undefined' && value instanceof URLSearchParams) return true;
  if (typeof Blob !== 'undefined' && value instanceof Blob) return true;
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return true;
  if (typeof ReadableStream !== 'undefined' && value instanceof ReadableStream) return true;
  return false;
}

export async function apiClient<T>(endpoint: string, options?: ApiClientOptions): Promise<T> {
  const { headers: inputHeaders, body: rawBody, ...restOptions } = options ?? {};
  const headers = new Headers(inputHeaders);

  let body: BodyInit | undefined;
  let hasJsonBody = false;

  if (rawBody !== undefined && rawBody !== null) {
    if (isBodyInitLike(rawBody)) {
      body = rawBody;
      hasJsonBody =
        typeof rawBody === 'string' &&
        !headers.has('Content-Type') &&
        (rawBody.trim().startsWith('{') || rawBody.trim().startsWith('['));
    } else {
      body = JSON.stringify(rawBody);
      hasJsonBody = true;
    }
  }

  if (hasJsonBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...restOptions,
    // Always include Better Auth session cookie for AuthGuard-protected API endpoints.
    credentials: 'include',
    headers,
    ...(body !== undefined ? { body } : {}),
  }).catch((error: unknown) => {
    // A cancelled request is not a failure to report, so it keeps its own error.
    throw restOptions.signal?.aborted ? error : new NetworkError(error);
  });

  if (response.status === 401) {
    // Not awaited: the caller gets its ApiError now, while the redirect to /login is under way.
    void endExpiredSession();
  }

  if (!response.ok) {
    const details = await response.json().catch(() => null);
    const fallback = `API Error [${response.status}]: ${response.statusText || 'Request failed'}`;
    const message = extractErrorMessage(details, fallback);
    throw new ApiError(response.status, response.statusText, message, details);
  }

  if (response.status === 204 || response.headers.get('content-length') === '0') {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
