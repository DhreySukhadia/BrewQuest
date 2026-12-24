'use client';

import React, { useEffect, useState } from 'react';
import {
  Button,
  CoffeeRow,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Pagination,
  useToast,
} from '@/components';
import { customCoffeesApi } from '@/lib/api';
import { ApiError } from '@/lib/api-client';
import type { CoffeeWithAttributes } from '@/lib/api/types';
import { describeError } from '@/lib/describe-error';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { coffeeHref } from '../lib/format';

const LIMIT = 10;

export interface PrivateCoffeesProps {
  version: number;
  onAdd: () => void;
  onLog: (coffee: CoffeeWithAttributes) => void;
  onDeleted: (coffeeId: string) => void;
}

export function PrivateCoffees({ version, onAdd, onLog, onDeleted }: PrivateCoffeesProps) {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const { data, loading, error, refetch } = useApiQuery(
    ['custom-coffees', page, version],
    (signal) => customCoffeesApi.list({ page, limit: LIMIT }, { signal }),
    { keepPreviousData: true },
  );

  const [target, setTarget] = useState<CoffeeWithAttributes | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Deleting the only coffee on the last page leaves that page empty.
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.limit)) : page;
  useEffect(() => {
    if (page > lastPage) setPage(lastPage);
  }, [page, lastPage]);

  const confirmDelete = async () => {
    if (!target || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await customCoffeesApi.remove(target.id);
    } catch (cause) {
      // A 404 means it is already gone, e.g. deleted in another tab.
      if (!(cause instanceof ApiError && cause.status === 404)) {
        setDeleteError(
          cause instanceof ApiError && cause.status === 409
            ? 'You have brew logs for this coffee. Delete those first, then you can delete the coffee.'
            : describeError(cause).description,
        );
        setDeleting(false);
        return;
      }
    }
    setDeleting(false);
    setConfirming(false);
    toast({ variant: 'success', title: 'Private coffee deleted', description: target.name });
    onDeleted(target.id);
  };

  return (
    <section aria-labelledby="private-heading">
      <PageHeader
        id="private-heading"
        size="section"
        title="My private coffees"
        subtitle="Coffees you added yourself. Only you can see them."
        actions={
          <Button type="button" variant="outline" onClick={onAdd}>
            Add a private coffee
          </Button>
        }
      />
      <div className="mt-8">
        {error && !data ? (
          <ErrorState as="h3" error={error} onRetry={refetch} retrying={loading} />
        ) : !data ? (
          <LoadingState variant="rows" label="Loading your private coffees" />
        ) : data.total === 0 ? (
          <EmptyState
            as="h3"
            title="No private coffees yet"
            description="Drinking something that isn’t in our catalog? Add it here and log it like any other."
          />
        ) : (
          <div className="space-y-8">
            <ul aria-busy={loading} className="divide-border border-border divide-y border-y">
              {data.items.map((coffee) => (
                <li
                  key={coffee.id}
                  className="flex flex-col gap-1 py-1 sm:flex-row sm:items-center"
                >
                  <CoffeeRow coffee={coffee} href={coffeeHref(coffee)} className="min-w-0 flex-1" />
                  <div className="flex gap-2 px-3 pb-3 sm:pb-0">
                    <Button
                      type="button"
                      variant="secondary"
                      aria-label={`Log ${coffee.name}`}
                      onClick={() => onLog(coffee)}
                    >
                      Log
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={`Delete ${coffee.name}`}
                      onClick={() => {
                        setTarget(coffee);
                        setDeleteError(null);
                        setConfirming(true);
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
            <Pagination {...data} onPageChange={setPage} label="Private coffee pages" />
          </div>
        )}
      </div>
      <ConfirmDialog
        open={confirming}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void confirmDelete()}
        destructive
        pending={deleting}
        error={deleteError}
        title={`Delete “${target?.name ?? ''}”?`}
        description="This can’t be undone."
        confirmLabel="Delete"
        cancelLabel="Keep it"
      />
    </section>
  );
}
