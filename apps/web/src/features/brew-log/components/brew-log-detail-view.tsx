'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button,
  buttonVariants,
  Card,
  CoffeeRow,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  RatingDisplay,
  SpecList,
  useToast,
} from '@/components';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { brewLogsApi } from '@/lib/api';
import { ApiError } from '@/lib/api-client';
import type { BrewLog } from '@/lib/api/types';
import { BREW_METHOD_LABELS, RATING_LABELS, type RatingValue } from '@/lib/brewquest-labels';
import { describeError } from '@/lib/describe-error';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { brewRatio } from '../lib/brew-form';
import { coffeeHref, formatBrewDateTime, formatDuration } from '../lib/format';
import { BrewLogEditForm } from './brew-log-edit-form';

const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404;

export function BrewLogDetailView({ logId }: { logId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const query = useApiQuery(['brew-log', logId], (signal) =>
    brewLogsApi.getById(logId, { signal }),
  );
  /** The server's answer to an edit, newer than what was loaded. */
  const [saved, setSaved] = useState<BrewLog | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const log = saved ?? query.data;

  if (!log) {
    if (isMissing(query.error)) {
      return (
        <EmptyState
          as="h1"
          title="We couldn’t find that entry"
          description="It may have been deleted, or it belongs to another account."
          action={
            <Link href="/brew-log" className={buttonVariants()}>
              Back to your brew log
            </Link>
          }
        />
      );
    }
    return query.error ? (
      <ErrorState as="h1" error={query.error} onRetry={query.refetch} retrying={query.loading} />
    ) : (
      <LoadingState variant="detail" label="Loading your entry" />
    );
  }

  const confirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await brewLogsApi.remove(log.id);
    } catch (error) {
      // A 404 means it is already gone, e.g. deleted in another tab.
      if (!isMissing(error)) {
        setDeleteError(describeError(error).description);
        setDeleting(false);
        return;
      }
    }
    toast({ variant: 'success', title: 'Brew log deleted', description: log.coffee.name });
    // Replaces this page, so Back doesn't lead to an entry that no longer exists.
    router.replace('/brew-log');
  };

  const { coffee } = log;
  const recipe = [
    { label: 'Coffee', value: log.coffeeDoseGrams !== null && `${log.coffeeDoseGrams} g` },
    { label: 'Water', value: log.waterAmountMl !== null && `${log.waterAmountMl} ml` },
    { label: 'Ratio', value: brewRatio(log.coffeeDoseGrams, log.waterAmountMl) },
    { label: 'Temperature', value: log.waterTempCelsius !== null && `${log.waterTempCelsius} °C` },
    { label: 'Time', value: log.brewTimeSeconds !== null && formatDuration(log.brewTimeSeconds) },
    { label: 'Grind', value: log.grindSize },
  ];
  const hasRecipe = recipe.some(({ value }) => value);

  return (
    <div className="space-y-8">
      <nav aria-label="Breadcrumb">
        <Link
          href="/brew-log"
          className="text-body-sm text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex min-h-11 items-center gap-1.5 rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
        >
          <ChevronLeftIcon />
          Back to your brew log
        </Link>
      </nav>

      <PageHeader
        className="border-border border-b pb-8"
        eyebrow={BREW_METHOD_LABELS[log.brewMethod].label}
        title={coffee.name}
        subtitle={<time dateTime={log.brewedAt}>{formatBrewDateTime(log.brewedAt)}</time>}
        actions={
          editing ? null : (
            <>
              <Button type="button" variant="outline" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setDeleteError(null);
                  setConfirming(true);
                }}
              >
                Delete
              </Button>
            </>
          )
        }
      />

      {editing ? (
        <BrewLogEditForm
          log={log}
          onCancel={() => setEditing(false)}
          onSaved={(next) => {
            setSaved(next);
            setEditing(false);
          }}
        />
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-7">
            <section aria-labelledby="rating-heading">
              <h2 id="rating-heading" className="text-label-sm text-accent font-sans uppercase">
                Your rating
              </h2>
              <p className="mt-3 flex items-center gap-4">
                <RatingDisplay value={log.rating} size="md" />
                <span className="font-display text-headline-sm text-primary font-normal">
                  {RATING_LABELS[log.rating as RatingValue]}
                </span>
              </p>
            </section>

            <section aria-labelledby="notes-heading">
              <h2 id="notes-heading" className="text-label-sm text-accent font-sans uppercase">
                Tasting notes
              </h2>
              {log.tastingNotes ? (
                <blockquote className="font-display text-headline-sm text-muted-foreground mt-3 whitespace-pre-line break-words font-normal italic">
                  “{log.tastingNotes}”
                </blockquote>
              ) : (
                <p className="text-body-md text-muted-foreground mt-3">
                  You didn’t write any notes for this cup.
                </p>
              )}
            </section>

            <section aria-labelledby="coffee-heading">
              <h2
                id="coffee-heading"
                className="text-label-sm text-accent mb-3 font-sans uppercase"
              >
                The coffee
              </h2>
              <div className="border-border border-y py-1">
                <CoffeeRow coffee={coffee} href={coffeeHref(coffee)} />
              </div>
            </section>
          </div>

          {hasRecipe ? (
            <Card className="p-6 lg:col-span-5">
              <h2 className="font-display text-headline-sm text-primary mb-5 font-normal">
                The recipe
              </h2>
              <SpecList items={recipe} />
            </Card>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void confirmDelete()}
        destructive
        pending={deleting}
        error={deleteError}
        title="Delete this brew log?"
        description="Deleting this brew log may reduce your Coffee Passport count or remove badges earned from it."
        confirmLabel="Delete"
        cancelLabel="Keep it"
      />
    </div>
  );
}
