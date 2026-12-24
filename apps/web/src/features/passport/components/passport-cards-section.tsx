'use client';

import React from 'react';
import Link from 'next/link';
import {
  Badge,
  buttonVariants,
  Card,
  CardContent,
  CardHeader,
  CoffeeInitial,
  EmptyState,
  FormatBadge,
  PageHeader,
} from '@/components';
import type { PassportCard, PassportCardLevel } from '@/lib/api/types';
import { PASSPORT_CARD_LEVEL_LABELS } from '@/lib/brewquest-labels';
import { cn } from '@/lib/utils';
import { formatPassportDate, getNextLevelHint } from '../lib/passport-helpers';

export interface PassportCardsSectionProps {
  cards: readonly PassportCard[];
}

const LEVEL_STYLES: Record<PassportCardLevel, string> = {
  DISCOVERED: 'border-border text-muted-foreground',
  FAMILIAR: 'border-primary/40 bg-secondary text-primary',
  SIGNATURE: 'border-caramel bg-accent-container/35 text-primary',
};

export function PassportCardsSection({ cards }: PassportCardsSectionProps) {
  return (
    <section aria-labelledby="passport-cards-heading" className="space-y-6">
      <PageHeader
        id="passport-cards-heading"
        as="h2"
        size="section"
        title="Collected coffee cards"
        subtitle="Each verified coffee builds from Discovered (1 brew) to Familiar (5) and Signature (20)."
      />

      {cards.length === 0 ? (
        <EmptyState
          as="h3"
          title="No coffee cards collected yet"
          description="Log a cup of any verified catalog coffee to stamp its card into your Passport."
          action={
            <>
              <Link
                href="/coffees"
                className={buttonVariants({ variant: 'primary', size: 'md' })}
              >
                Discover Coffees
              </Link>
              <Link
                href="/brew-log"
                className={buttonVariants({ variant: 'outline', size: 'md' })}
              >
                Log a Brew
              </Link>
            </>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const levelCopy = PASSPORT_CARD_LEVEL_LABELS[card.level];
            const roasterName = card.coffee.roaster?.name ?? 'Roaster not listed';

            return (
              <Card
                key={card.coffee.id}
                variant="default"
                className="hover:border-outline group relative flex h-full flex-col transition-colors duration-150"
              >
                <CardHeader className="space-y-4 pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <CoffeeInitial name={card.coffee.name} size="sm" />
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <FormatBadge format={card.coffee.format} />
                      <Badge className={cn(LEVEL_STYLES[card.level])}>{levelCopy.label}</Badge>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <h3 className="font-display text-headline-sm text-primary break-words font-normal">
                      <Link
                        href={`/coffees/${card.coffee.id}`}
                        className="focus-visible:after:ring-ring outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset"
                      >
                        {card.coffee.name}
                      </Link>
                    </h3>
                    <p className="text-body-sm text-muted-foreground">{roasterName}</p>
                  </div>
                </CardHeader>

                <CardContent className="border-border mt-auto space-y-2 border-t pt-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-body-md text-foreground font-medium">
                      {card.brewCount} {card.brewCount === 1 ? 'brew' : 'brews'}
                    </span>
                    <span className="text-body-sm text-accent">
                      {getNextLevelHint(card.level, card.brewCount)}
                    </span>
                  </div>
                  <p className="text-body-sm text-muted-foreground">
                    First {formatPassportDate(card.firstBrewedAt)} · Last{' '}
                    {formatPassportDate(card.lastBrewedAt)}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
