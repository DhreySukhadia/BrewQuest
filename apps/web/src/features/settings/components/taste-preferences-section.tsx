'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AttributeChip, Button, ErrorState, LoadingState, useToast } from '@/components';
import { CheckIcon } from '@/components/ui/icons';
import {
  groupAttributesForOnboarding,
  MAX_TASTE_SELECTION,
  ONBOARDING_PERSONAS,
} from '@/features/onboarding/lib/onboarding-constants';
import { attributesApi, coffeeDnaApi } from '@/lib/api';
import type { ExperienceTier } from '@/lib/api/types';
import { EXPERIENCE_TIER_LABELS } from '@/lib/brewquest-labels';
import { describeError } from '@/lib/describe-error';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { cn } from '@/lib/utils';

export function TastePreferencesSection() {
  const { toast } = useToast();

  const dnaResult = useApiQuery(
    ['coffee-dna', 'settings'],
    (signal) => coffeeDnaApi.get({ signal }),
  );

  const attributesResult = useApiQuery(
    ['attributes', 'list'],
    (signal) => attributesApi.list(undefined, { signal }),
  );

  const initializedRef = useRef(false);
  const [experienceTier, setExperienceTier] = useState<ExperienceTier>('BEGINNER');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [dislikedIds, setDislikedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<Error | null>(null);

  useEffect(() => {
    if (initializedRef.current || !dnaResult.data) return;

    const likes = Array.from(new Set(dnaResult.data.likedAttributeIds)).slice(
      0,
      MAX_TASTE_SELECTION,
    );
    const likedSet = new Set(likes);
    const dislikes = Array.from(new Set(dnaResult.data.dislikedAttributeIds))
      .filter((id) => !likedSet.has(id))
      .slice(0, MAX_TASTE_SELECTION);

    setExperienceTier(dnaResult.data.persona);
    setLikedIds(likes);
    setDislikedIds(dislikes);
    initializedRef.current = true;
  }, [dnaResult.data]);

  const groups = useMemo(
    () => groupAttributesForOnboarding(attributesResult.data ?? []),
    [attributesResult.data],
  );

  const likedSet = useMemo(() => new Set(likedIds), [likedIds]);
  const dislikedSet = useMemo(() => new Set(dislikedIds), [dislikedIds]);

  const handleToggleLike = useCallback((attributeId: string) => {
    setLikedIds((prev) => {
      if (prev.includes(attributeId)) {
        return prev.filter((id) => id !== attributeId);
      }
      if (prev.length >= MAX_TASTE_SELECTION) return prev;
      return [...prev, attributeId];
    });
    setDislikedIds((prev) => prev.filter((id) => id !== attributeId));
  }, []);

  const handleToggleDislike = useCallback(
    (attributeId: string) => {
      if (likedSet.has(attributeId)) return;
      setDislikedIds((prev) => {
        if (prev.includes(attributeId)) {
          return prev.filter((id) => id !== attributeId);
        }
        if (prev.length >= MAX_TASTE_SELECTION) return prev;
        return [...prev, attributeId];
      });
    },
    [likedSet],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !dnaResult.data) return;

    setSaving(true);
    setSaveError(null);

    const cleanLikes = likedIds.slice(0, MAX_TASTE_SELECTION);
    const cleanLikedSet = new Set(cleanLikes);
    const cleanDislikes = dislikedIds
      .filter((id) => !cleanLikedSet.has(id))
      .slice(0, MAX_TASTE_SELECTION);

    try {
      const updated = await coffeeDnaApi.updatePreferences({
        experienceTier,
        likedAttributeIds: cleanLikes,
        dislikedAttributeIds: cleanDislikes,
      });

      setExperienceTier(updated.persona);
      setLikedIds(updated.likedAttributeIds);
      setDislikedIds(updated.dislikedAttributeIds);

      toast({
        variant: 'success',
        title: 'Taste preferences saved',
        description: 'Your Coffee DNA and recommendations now reflect these settings.',
      });
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Could not save taste preferences');
      setSaveError(err);
      toast({
        variant: 'error',
        title: 'Could not save preferences',
        description: describeError(error).description,
      });
    } finally {
      setSaving(false);
    }
  }

  const loadingInitial =
    (dnaResult.loading && !dnaResult.data) ||
    (attributesResult.loading && !attributesResult.data);
  const initialError = dnaResult.error ?? attributesResult.error;

  return (
    <section
      id="taste-preferences"
      aria-labelledby="settings-taste-heading"
      className="border-border space-y-6 border-t pt-8"
    >
      <div className="space-y-1">
        <h2
          id="settings-taste-heading"
          className="font-display text-headline-sm text-primary font-normal"
        >
          Taste persona &amp; flavour preferences
        </h2>
        <p className="text-body-sm text-muted-foreground">
          Update how you drink coffee and which notes you gravitate toward or avoid.
        </p>
      </div>

      {loadingInitial ? (
        <LoadingState variant="rows" count={4} label="Loading your taste preferences" />
      ) : initialError && (!dnaResult.data || !attributesResult.data) ? (
        <ErrorState
          as="h3"
          error={initialError}
          onRetry={() => {
            dnaResult.refetch();
            attributesResult.refetch();
          }}
          retrying={dnaResult.loading || attributesResult.loading}
          title="Could not load taste preferences"
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-7">
          {/* 4 ExperienceTier personas */}
          <div className="space-y-3">
            <span className="text-label-sm text-muted-foreground block uppercase">
              Experience tier
            </span>
            <div
              role="radiogroup"
              aria-label="Experience tier"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {ONBOARDING_PERSONAS.map((tier) => {
                const copy = EXPERIENCE_TIER_LABELS[tier];
                const selected = experienceTier === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={saving}
                    onClick={() => setExperienceTier(tier)}
                    className={cn(
                      'focus-visible:ring-ring flex items-start justify-between gap-3 rounded-md border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2',
                      selected
                        ? 'border-primary-container bg-popover ring-primary-container/20 ring-2'
                        : 'border-border bg-card hover:border-outline',
                    )}
                  >
                    <div className="space-y-1">
                      <p className="font-display text-body-lg text-primary font-normal">
                        {copy.label}
                      </p>
                      <p className="text-body-sm text-muted-foreground">{copy.description}</p>
                    </div>
                    <span
                      aria-hidden
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                        selected
                          ? 'border-primary-container bg-primary-container text-primary-foreground'
                          : 'border-border bg-background text-transparent',
                      )}
                    >
                      <CheckIcon className="h-3 w-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Liked notes (max 10) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-label-sm text-muted-foreground uppercase">
                Notes you enjoy
              </span>
              <span aria-live="polite" className="text-body-sm text-foreground font-medium">
                {likedIds.length} of {MAX_TASTE_SELECTION} selected
              </span>
            </div>

            <div className="space-y-4">
              {groups.map((group) => (
                <div key={`like-${group.category}`} className="space-y-2">
                  <p className="text-label-sm text-muted-foreground uppercase">{group.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((attr) => {
                      const selected = likedSet.has(attr.id);
                      const disabled =
                        saving || (!selected && likedIds.length >= MAX_TASTE_SELECTION);
                      return (
                        <AttributeChip
                          key={`like-${attr.id}`}
                          variant="selectable"
                          state={selected ? 'liked' : 'idle'}
                          label={attr.name}
                          disabled={disabled}
                          onToggle={() => handleToggleLike(attr.id)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Disliked notes (max 10, zero overlap) */}
          <div className="border-border space-y-4 border-t pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-label-sm text-muted-foreground uppercase">
                Notes not for you
              </span>
              <span aria-live="polite" className="text-body-sm text-foreground font-medium">
                {dislikedIds.length} of {MAX_TASTE_SELECTION} selected
              </span>
            </div>

            <div className="space-y-4">
              {groups.map((group) => (
                <div key={`dislike-${group.category}`} className="space-y-2">
                  <p className="text-label-sm text-muted-foreground uppercase">{group.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((attr) => {
                      const selected = dislikedSet.has(attr.id);
                      const isLocked = likedSet.has(attr.id);
                      const disabled =
                        saving ||
                        isLocked ||
                        (!selected && dislikedIds.length >= MAX_TASTE_SELECTION);
                      return (
                        <AttributeChip
                          key={`dislike-${attr.id}`}
                          variant="selectable"
                          state={selected ? 'disliked' : 'idle'}
                          label={isLocked ? `${attr.name} (in your likes)` : attr.name}
                          disabled={disabled}
                          onToggle={() => handleToggleDislike(attr.id)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {saveError ? (
            <ErrorState
              as="h3"
              error={saveError}
              title="Could not save taste preferences"
            />
          ) : null}

          <div className="flex items-center justify-end">
            <Button type="submit" variant="primary" size="md" isLoading={saving}>
              Save taste preferences
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
