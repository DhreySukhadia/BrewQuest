import React from 'react';
import { describeError } from '@/lib/describe-error';
import { Button } from '../ui/button';
import { StateMessage, type StateMessageProps } from './state-message';

export interface ErrorStateProps extends Pick<StateMessageProps, 'as' | 'className'> {
  /** Whatever was thrown: `ApiError`, `NetworkError` or anything else. */
  error: unknown;
  /** Usually `refetch`. Left out for errors that would only repeat, such as a 404. */
  onRetry?: () => void;
  /** Shows a spinner on the retry button. */
  retrying?: boolean;
  /** Override the wording chosen from `error`. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Another way on, e.g. a link back to Discover. */
  action?: React.ReactNode;
}

export function ErrorState({
  error,
  onRetry,
  retrying = false,
  title,
  description,
  action,
  ...props
}: ErrorStateProps) {
  const copy = describeError(error);
  const retry =
    onRetry && copy.canRetry ? (
      <Button type="button" variant="outline" onClick={onRetry} isLoading={retrying}>
        Try again
      </Button>
    ) : null;

  return (
    <StateMessage
      role="alert"
      title={title ?? copy.title}
      description={description ?? copy.description}
      action={
        retry || action ? (
          <>
            {retry}
            {action}
          </>
        ) : null
      }
      {...props}
    />
  );
}
