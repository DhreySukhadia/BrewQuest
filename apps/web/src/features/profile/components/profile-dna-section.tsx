'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { AttributeChip, Card, ErrorState, LoadingState, PageHeader, SpecList } from '@/components';
import type {
  Attribute,
  CoffeeDnaDimension,
  CoffeeDnaResponse,
} from '@/lib/api/types';
import { ATTRIBUTE_CATEGORY_LABELS, BREW_METHOD_LABELS } from '@/lib/brewquest-labels';
import {
  clampScore,
  describeInstantShare,
  DIMENSION_SCALE_ANCHORS,
  PROFILE_DIMENSION_ORDER,
  SCALED_DIMENSION_CATEGORIES,
} from '../lib/profile-dna';

export interface ProfileDnaSectionProps {
  dna?: CoffeeDnaResponse;
  dnaLoading: boolean;
  dnaError: Error | null;
  onRetryDna: () => void;
  attributes: readonly Attribute[];
}

export function ProfileDnaSection({
  dna,
  dnaLoading,
  dnaError,
  onRetryDna,
  attributes,
}: ProfileDnaSectionProps) {
  const attributeMap = useMemo(() => {
    const map = new Map<string, Attribute>();
    for (const attr of attributes) {
      map.set(attr.id, attr);
    }
    return map;
  }, [attributes]);

  const orderedDimensions = useMemo(() => {
    const byCategory = new Map<string, CoffeeDnaDimension>();
    for (const dim of dna?.dimensions ?? []) {
      byCategory.set(dim.category, dim);
    }
    return PROFILE_DIMENSION_ORDER.map(
      (category) =>
        byCategory.get(category) ?? {
          category,
          liking: null,
          level: null,
          topAttributes: [],
        },
    );
  }, [dna?.dimensions]);

  const likedAttributes = useMemo(
    () =>
      (dna?.likedAttributeIds ?? [])
        .map((id) => attributeMap.get(id))
        .filter((attr): attr is Attribute => Boolean(attr)),
    [attributeMap, dna?.likedAttributeIds],
  );

  const dislikedAttributes = useMemo(
    () =>
      (dna?.dislikedAttributeIds ?? [])
        .map((id) => attributeMap.get(id))
        .filter((attr): attr is Attribute => Boolean(attr)),
    [attributeMap, dna?.dislikedAttributeIds],
  );

  if (dnaLoading && !dna) {
    return (
      <section aria-labelledby="profile-dna-heading" className="space-y-4">
        <PageHeader
          id="profile-dna-heading"
          as="h2"
          size="section"
          title="Coffee DNA dimensions"
          subtitle="All eight sensory dimensions shaped by your answers and logged cups."
        />
        <LoadingState variant="cards" count={4} label="Loading your Coffee DNA" />
      </section>
    );
  }

  if (dnaError || !dna) {
    return (
      <section aria-labelledby="profile-dna-heading" className="space-y-4">
        <PageHeader
          id="profile-dna-heading"
          as="h2"
          size="section"
          title="Coffee DNA dimensions"
        />
        <ErrorState
          as="h3"
          error={dnaError}
          onRetry={onRetryDna}
          retrying={dnaLoading}
          title="Could not load your Coffee DNA"
        />
      </section>
    );
  }

  const habitItems = [
    { label: 'Brews logged', value: String(dna.logCount) },
    {
      label: 'Favourite method',
      value: dna.habits.favoriteMethod
        ? BREW_METHOD_LABELS[dna.habits.favoriteMethod].label
        : 'Not enough logs yet',
    },
    {
      label: 'Instant cups',
      value:
        dna.habits.instantShare !== null
          ? describeInstantShare(dna.habits.instantShare)
          : 'Not enough logs yet',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Full 8-Dimension Editorial Breakdown */}
      <section aria-labelledby="profile-dna-heading" className="space-y-6">
        <PageHeader
          id="profile-dna-heading"
          as="h2"
          size="section"
          title="Coffee DNA dimensions"
          subtitle="Horizontal sensory bars across all eight dimensions — shaped gently as you log."
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {orderedDimensions.map((dim) => {
            const copy = ATTRIBUTE_CATEGORY_LABELS[dim.category];
            const hasScale = SCALED_DIMENSION_CATEGORIES.has(dim.category);
            const anchors = DIMENSION_SCALE_ANCHORS[dim.category];
            const likingValue = dim.liking !== null ? clampScore(dim.liking) : null;
            const levelValue = hasScale && dim.level !== null ? clampScore(dim.level) : null;

            return (
              <Card key={dim.category} variant="default" className="flex flex-col gap-4 p-5">
                <div className="space-y-1">
                  <h3 className="font-display text-headline-sm text-primary font-normal">
                    {copy.label}
                  </h3>
                  <p className="text-body-sm text-muted-foreground">{copy.description}</p>
                </div>

                {/* Affinity / liking bar */}
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-label-sm text-muted-foreground uppercase">Affinity</span>
                    <span className="text-body-sm text-foreground font-medium">
                      {likingValue !== null ? `${likingValue} / 100` : 'Not known yet'}
                    </span>
                  </div>

                  {likingValue !== null ? (
                    <div
                      role="progressbar"
                      aria-valuenow={likingValue}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${copy.label} affinity`}
                      className="bg-secondary h-2 w-full overflow-hidden rounded-full"
                    >
                      <div
                        className="bg-primary-container h-full rounded-full transition-all duration-300"
                        style={{ width: `${likingValue}%` }}
                      />
                    </div>
                  ) : (
                    <div className="bg-secondary/60 h-2 w-full rounded-full" />
                  )}
                </div>

                {/* Scaled intensity bar for BODY, ACIDITY, SWEETNESS, BITTERNESS */}
                {hasScale ? (
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-label-sm text-muted-foreground uppercase">
                        Preferred level
                      </span>
                      <span className="text-body-sm text-foreground font-medium">
                        {levelValue !== null ? `${levelValue} / 100` : 'Not known yet'}
                      </span>
                    </div>

                    {levelValue !== null ? (
                      <div
                        role="progressbar"
                        aria-valuenow={levelValue}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${copy.label} preferred level`}
                        className="bg-secondary relative h-2 w-full overflow-hidden rounded-full"
                      >
                        <div
                          className="bg-accent h-full rounded-full transition-all duration-300"
                          style={{ width: `${levelValue}%` }}
                        />
                      </div>
                    ) : (
                      <div className="bg-secondary/60 h-2 w-full rounded-full" />
                    )}

                    {anchors ? (
                      <div className="text-label-sm text-muted-foreground flex justify-between uppercase">
                        <span>{anchors.low}</span>
                        <span>{anchors.high}</span>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Top attributes in this category */}
                {dim.topAttributes.length > 0 ? (
                  <div className="border-border flex flex-wrap gap-2 border-t pt-3">
                    {dim.topAttributes.map((attr) => (
                      <AttributeChip key={attr.id} variant="display" label={attr.name} />
                    ))}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Brewing Habits & Saved Taste Preferences */}
      <section aria-labelledby="profile-habits-heading" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <h2
            id="profile-habits-heading"
            className="font-display text-headline-sm text-primary font-normal"
          >
            Brewing habits
          </h2>
          <SpecList items={habitItems} />
        </div>

        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-headline-sm text-primary font-normal">
              Saved taste preferences
            </h2>
            <Link
              href="/settings#taste-preferences"
              className="text-body-sm text-accent hover:text-primary underline-offset-4 hover:underline"
            >
              Edit in Settings
            </Link>
          </div>

          <Card variant="default" className="space-y-5 p-5">
            <div className="space-y-2.5">
              <p className="text-label-sm text-muted-foreground uppercase">Notes you enjoy</p>
              {likedAttributes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {likedAttributes.map((attr) => (
                    <AttributeChip key={attr.id} variant="display" label={attr.name} />
                  ))}
                </div>
              ) : (
                <p className="text-body-sm text-muted-foreground">No liked notes saved yet.</p>
              )}
            </div>

            <div className="border-border space-y-2.5 border-t pt-4">
              <p className="text-label-sm text-muted-foreground uppercase">Notes not for you</p>
              {dislikedAttributes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {dislikedAttributes.map((attr) => (
                    <AttributeChip key={attr.id} variant="display" label={attr.name} />
                  ))}
                </div>
              ) : (
                <p className="text-body-sm text-muted-foreground">No disliked notes saved yet.</p>
              )}
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
}
