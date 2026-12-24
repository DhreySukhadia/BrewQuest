'use client';

import React from 'react';
import { Card, CardDescription, CardHeader, CardTitle, PageHeader } from '@/components';
import { CheckIcon } from '@/components/ui/icons';
import type { ExperienceTier } from '@/lib/api/types';
import { EXPERIENCE_TIER_LABELS } from '@/lib/brewquest-labels';
import { cn } from '@/lib/utils';
import { ONBOARDING_PERSONAS } from '../lib/onboarding-constants';

export interface PersonaStepProps {
  value: ExperienceTier;
  onChange: (tier: ExperienceTier) => void;
}

export function PersonaStep({ value, onChange }: PersonaStepProps) {
  return (
    <section aria-labelledby="onboarding-persona-heading" className="space-y-8">
      <PageHeader
        id="onboarding-persona-heading"
        as="h1"
        size="page"
        eyebrow="Step 1 · Getting started"
        title="There are no"
        accent="right answers"
        subtitle="Pick the description that fits how you drink coffee today. Instant cups, café lattes, and single-origin pour-overs are all welcome here."
      />

      <div
        role="radiogroup"
        aria-labelledby="onboarding-persona-heading"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {ONBOARDING_PERSONAS.map((tier) => {
          const copy = EXPERIENCE_TIER_LABELS[tier];
          const selected = value === tier;

          return (
            <button
              key={tier}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(tier)}
              className="focus-visible:ring-ring focus-visible:ring-offset-background group flex text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            >
              <Card
                variant={selected ? 'featured' : 'default'}
                className={cn(
                  'flex w-full flex-col transition-colors duration-150',
                  selected
                    ? 'border-primary-container ring-primary-container/25 ring-2'
                    : 'hover:border-outline',
                )}
              >
                <CardHeader className="flex-1 gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <CardTitle className="text-primary">{copy.label}</CardTitle>
                    <span
                      aria-hidden
                      className={cn(
                        'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors',
                        selected
                          ? 'border-primary-container bg-primary-container text-primary-foreground'
                          : 'border-border bg-background text-transparent',
                      )}
                    >
                      <CheckIcon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <CardDescription className="text-muted-foreground opacity-100">
                    {copy.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            </button>
          );
        })}
      </div>
    </section>
  );
}
