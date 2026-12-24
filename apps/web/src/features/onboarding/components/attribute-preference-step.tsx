'use client';

import React, { useMemo } from 'react';
import { AttributeChip, Button, ErrorState, PageHeader } from '@/components';
import type { Attribute } from '@/lib/api/types';
import {
  groupAttributesForOnboarding,
  MAX_TASTE_SELECTION,
} from '../lib/onboarding-constants';

export interface AttributePreferenceStepProps {
  mode: 'likes' | 'dislikes';
  attributes: readonly Attribute[];
  selectedIds: readonly string[];
  lockedIds?: readonly string[];
  onToggle: (attributeId: string) => void;
  onClear: () => void;
  error?: Error | null;
  onRetrySubmit?: () => void;
  submitting?: boolean;
}

export function AttributePreferenceStep({
  mode,
  attributes,
  selectedIds,
  lockedIds = [],
  onToggle,
  onClear,
  error = null,
  onRetrySubmit,
  submitting = false,
}: AttributePreferenceStepProps) {
  const isLikes = mode === 'likes';
  const groups = useMemo(() => groupAttributesForOnboarding(attributes), [attributes]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const lockedSet = useMemo(() => new Set(lockedIds), [lockedIds]);
  const atLimit = selectedIds.length >= MAX_TASTE_SELECTION;

  return (
    <section
      aria-labelledby={`onboarding-${mode}-heading`}
      className="space-y-7"
    >
      <PageHeader
        id={`onboarding-${mode}-heading`}
        as="h1"
        size="page"
        eyebrow={isLikes ? 'Step 2 · What draws you in' : 'Step 3 · Fine-tuning'}
        title={isLikes ? 'Flavours & notes' : 'Notes not'}
        accent={isLikes ? 'you enjoy' : 'for you'}
        subtitle={
          isLikes
            ? 'Choose up to 10 tasting notes you usually like, or continue with none if you are still exploring.'
            : 'Optionally mark up to 10 notes you tend to avoid so early suggestions stay comfortable.'
        }
      />

      <div className="border-border flex flex-wrap items-center justify-between gap-3 border-y py-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            aria-live="polite"
            className="text-body-md text-foreground font-medium"
          >
            {selectedIds.length} of {MAX_TASTE_SELECTION} selected
          </span>
          <span className="text-body-sm text-muted-foreground">
            {isLikes
              ? 'Optional — skip or adjust anytime.'
              : lockedIds.length > 0
                ? 'Notes you liked are kept out so choices never conflict.'
                : 'Optional — skip or adjust anytime.'}
          </span>
        </div>

        {selectedIds.length > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClear} disabled={submitting}>
            Clear selections
          </Button>
        ) : null}
      </div>

      {error ? (
        <ErrorState
          error={error}
          onRetry={onRetrySubmit}
          retrying={submitting}
          as="h2"
          title="Could not save your preferences"
        />
      ) : null}

      <div className="space-y-7">
        {groups.map((group) => (
          <div key={group.category} className="space-y-3">
            <div className="space-y-0.5">
              <h2 className="text-label-sm text-muted-foreground uppercase">{group.label}</h2>
              <p className="text-body-sm text-muted-foreground">{group.description}</p>
            </div>

            <div
              role="group"
              aria-label={group.label}
              className="flex flex-wrap items-center gap-2.5"
            >
              {group.items.map((attr) => {
                const isSelected = selectedSet.has(attr.id);
                const isLocked = !isLikes && lockedSet.has(attr.id);
                const isDisabled = isLocked || (!isSelected && atLimit) || submitting;

                return (
                  <AttributeChip
                    key={attr.id}
                    variant="selectable"
                    state={isSelected ? (isLikes ? 'liked' : 'disliked') : 'idle'}
                    label={isLocked ? `${attr.name} (in your likes)` : attr.name}
                    disabled={isDisabled}
                    onToggle={() => onToggle(attr.id)}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
