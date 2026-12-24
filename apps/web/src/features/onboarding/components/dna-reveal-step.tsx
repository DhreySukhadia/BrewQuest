'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AttributeChip,
  Badge,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CoffeeCard,
  EmptyState,
  PageHeader,
  ReasonList,
} from '@/components';
import type { Attribute, CoffeeDnaResponse, RecommendationsResponse } from '@/lib/api/types';
import { COFFEE_DNA_STAGE_LABELS, EXPERIENCE_TIER_LABELS } from '@/lib/brewquest-labels';

export interface DnaRevealStepProps {
  dna: CoffeeDnaResponse;
  recommendations: RecommendationsResponse | null;
  attributes: readonly Attribute[];
  onEditAnswers: () => void;
}

export function DnaRevealStep({
  dna,
  recommendations,
  attributes,
  onEditAnswers,
}: DnaRevealStepProps) {
  const attributeById = useMemo(() => {
    const map = new Map<string, Attribute>();
    for (const attr of attributes) {
      map.set(attr.id, attr);
    }
    return map;
  }, [attributes]);

  const likedAttributes = useMemo(
    () =>
      dna.likedAttributeIds
        .map((id) => attributeById.get(id))
        .filter((attr): attr is Attribute => Boolean(attr)),
    [attributeById, dna.likedAttributeIds],
  );

  const dislikedAttributes = useMemo(
    () =>
      dna.dislikedAttributeIds
        .map((id) => attributeById.get(id))
        .filter((attr): attr is Attribute => Boolean(attr)),
    [attributeById, dna.dislikedAttributeIds],
  );

  const personaCopy = EXPERIENCE_TIER_LABELS[dna.persona];
  const stageCopy = COFFEE_DNA_STAGE_LABELS[dna.stage];
  const firstPick = recommendations?.picks[0] ?? null;

  return (
    <section aria-labelledby="onboarding-reveal-heading" className="space-y-8">
      <PageHeader
        id="onboarding-reveal-heading"
        as="h1"
        size="page"
        eyebrow="Your Coffee DNA"
        title="This is where your"
        accent="journey begins"
        subtitle="Your starting taste baseline is saved. Every brew you log from here refines what we recommend next."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left/top: Saved Coffee DNA baseline */}
        <Card variant="default" className="lg:col-span-5">
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-label-sm text-accent uppercase">Baseline saved</span>
              <Badge variant="soft">{stageCopy.label}</Badge>
            </div>
            <div>
              <CardTitle className="text-primary">{personaCopy.label}</CardTitle>
              <p className="text-body-sm text-muted-foreground mt-1.5">
                {personaCopy.description}
              </p>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <p className="text-body-sm text-muted-foreground border-border border-t pt-4">
              {stageCopy.description}
            </p>

            <div className="space-y-2.5">
              <p className="text-label-sm text-muted-foreground uppercase">Notes you enjoy</p>
              {likedAttributes.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {likedAttributes.map((attr) => (
                    <AttributeChip key={attr.id} variant="display" label={attr.name} />
                  ))}
                </div>
              ) : (
                <p className="text-body-sm text-muted-foreground">
                  Open to discovering — no specific notes locked in yet.
                </p>
              )}
            </div>

            {dislikedAttributes.length > 0 ? (
              <div className="space-y-2">
                <p className="text-label-sm text-muted-foreground uppercase">Keeping gentle on</p>
                <div className="flex flex-wrap gap-2">
                  {dislikedAttributes.map((attr) => (
                    <AttributeChip key={attr.id} variant="display" label={attr.name} />
                  ))}
                </div>
              </div>
            ) : null}

            <div className="border-border border-t pt-4">
              <Button type="button" variant="ghost" size="sm" onClick={onEditAnswers}>
                Adjust answers
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right/featured: First recommended coffee */}
        <div className="space-y-3 lg:col-span-7">
          <p className="text-label-sm text-accent uppercase">Your first pick</p>

          {firstPick ? (
            <CoffeeCard
              coffee={firstPick.coffee}
              href={`/coffees/${firstPick.coffee.id}`}
              className="bg-popover shadow-raised"
              footer={<ReasonList reasons={firstPick.reasons} title="Why this?" />}
            />
          ) : (
            <EmptyState
              as="h2"
              title="Ready whenever you are"
              description="Explore the verified catalog to pick your first cup and start shaping your Coffee DNA."
            />
          )}
        </div>
      </div>

      {/* Clear next-step CTAs */}
      <div className="border-border flex flex-col gap-3 border-t pt-6 sm:flex-row sm:flex-wrap sm:items-center">
        <Link href="/dashboard" className={buttonVariants({ variant: 'primary', size: 'md' })}>
          Go to Dashboard
        </Link>

        {firstPick ? (
          <Link
            href={`/brew-log?coffeeId=${encodeURIComponent(firstPick.coffee.id)}`}
            className={buttonVariants({ variant: 'caramel', size: 'md' })}
          >
            Log this coffee
          </Link>
        ) : null}

        <Link href="/coffees" className={buttonVariants({ variant: 'outline', size: 'md' })}>
          Explore Discover
        </Link>
      </div>
    </section>
  );
}
