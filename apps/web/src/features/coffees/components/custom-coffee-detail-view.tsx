'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  buttonVariants,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  useToast,
} from '@/components';
import { brewLogsApi, customCoffeesApi } from '@/lib/api';
import { ApiError } from '@/lib/api-client';
import { describeError } from '@/lib/describe-error';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { CoffeeDetailLayout } from './coffee-detail-view';

export interface CustomCoffeeDetailViewProps {
  coffeeId: string;
}

export function CustomCoffeeDetailView({ coffeeId }: CustomCoffeeDetailViewProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const coffeeResult = useApiQuery(
    ['custom-coffees', 'detail', coffeeId],
    (signal) => customCoffeesApi.getById(coffeeId, { signal }),
  );

  const logsResult = useApiQuery(
    ['brew-logs', 'by-custom-coffee', coffeeId, { limit: 10 }],
    (signal) => brewLogsApi.list({ coffeeId, limit: 10 }, { signal }),
  );

  async function handleConfirmDelete() {
    if (!coffeeResult.data || deleting) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      await customCoffeesApi.remove(coffeeId);
      setConfirmOpen(false);
      toast({
        variant: 'success',
        title: 'Custom coffee removed',
        description: `${coffeeResult.data.name} was deleted from your private shelf.`,
      });
      router.push('/brew-log');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setDeleteError(
          'This custom coffee still has brew logs attached. Delete those brew logs first before removing it.',
        );
      } else {
        setDeleteError(describeError(error).description);
      }
      setDeleting(false);
    }
  }

  function handleOpenDeleteDialog() {
    setDeleteError(null);
    setConfirmOpen(true);
  }

  function handleCloseDeleteDialog() {
    if (deleting) return;
    setConfirmOpen(false);
    setDeleteError(null);
  }

  if (coffeeResult.loading && !coffeeResult.data) {
    return <LoadingState variant="detail" label="Loading custom coffee" />;
  }

  if (coffeeResult.error instanceof ApiError && coffeeResult.error.status === 404) {
    return (
      <EmptyState
        as="h1"
        title="Custom coffee not found"
        description="This private coffee does not exist or is only visible to another account."
        action={
          <>
            <Link
              href="/brew-log"
              className={buttonVariants({ variant: 'primary', size: 'md' })}
            >
              Back to Brew Log
            </Link>
            <Link
              href="/coffees"
              className={buttonVariants({ variant: 'outline', size: 'md' })}
            >
              Explore Discover
            </Link>
          </>
        }
      />
    );
  }

  if (coffeeResult.error || !coffeeResult.data) {
    return (
      <ErrorState
        as="h1"
        error={coffeeResult.error}
        onRetry={coffeeResult.refetch}
        retrying={coffeeResult.loading}
        title="Could not load custom coffee"
      />
    );
  }

  const coffee = coffeeResult.data;

  return (
    <>
      <CoffeeDetailLayout
        coffee={coffee}
        backHref="/brew-log"
        backLabel="Back to Brew Log"
        eyebrow="Private coffee"
        secondaryActions={
          <Button
            type="button"
            variant="destructive"
            size="md"
            onClick={handleOpenDeleteDialog}
          >
            Delete custom coffee
          </Button>
        }
        attributes={coffee.attributes}
        logsData={logsResult.data}
        logsLoading={logsResult.loading}
        logsError={logsResult.error}
        onRetryLogs={logsResult.refetch}
      />

      <ConfirmDialog
        open={confirmOpen}
        onCancel={handleCloseDeleteDialog}
        onConfirm={handleConfirmDelete}
        title={`Delete "${coffee.name}"?`}
        description="This private coffee will be permanently removed from your shelf. Only you can see it."
        confirmLabel="Delete custom coffee"
        cancelLabel="Keep coffee"
        destructive
        pending={deleting}
        error={deleteError}
      />
    </>
  );
}
