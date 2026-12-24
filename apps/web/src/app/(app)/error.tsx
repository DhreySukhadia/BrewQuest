'use client';

import React, { useEffect } from 'react';
import { ErrorState } from '@/components';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App Route Error Handler:', error);
  }, [error]);

  return <ErrorState as="h1" error={error} onRetry={reset} />;
}
