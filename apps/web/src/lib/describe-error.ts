import { ApiError, NetworkError } from './api-client';

export interface ErrorCopy {
  title: string;
  description: string;
  /** False when asking again would only give the same answer. */
  canRetry: boolean;
}

/** Turns anything a request can throw into words for the user, for `ErrorState` and toasts. */
export function describeError(error: unknown): ErrorCopy {
  if (error instanceof NetworkError) {
    return {
      title: 'We can’t reach BrewQuest',
      description: 'Check your internet connection, then try again.',
      canRetry: true,
    };
  }
  if (!(error instanceof ApiError) || error.status >= 500) {
    return {
      title: 'Something went wrong',
      description: 'That’s on us, not you. Please try again in a moment.',
      canRetry: true,
    };
  }
  switch (error.status) {
    case 401:
      return {
        title: 'Your session has ended',
        description: 'We couldn’t take you to the login page. Try again to sign back in.',
        canRetry: true,
      };
    case 403:
      return {
        title: 'You don’t have access to this',
        description: 'Your account can’t open this page.',
        canRetry: false,
      };
    case 404:
      return {
        title: 'We couldn’t find that',
        description: 'It may have been removed, or the link may be out of date.',
        canRetry: false,
      };
    default:
      return { title: 'That didn’t work', description: error.message, canRetry: true };
  }
}
