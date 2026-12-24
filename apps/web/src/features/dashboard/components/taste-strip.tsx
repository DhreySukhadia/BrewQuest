import React from 'react';
import { AttributeChip, Card, ErrorState, LoadingState, PageHeader } from '@/components';
import { brewLogHref } from '@/features/brew-log/lib/brew-log-params';
import type { CoffeeDnaResponse } from '@/lib/api/types';
import {
  BREW_METHOD_LABELS,
  COFFEE_DNA_STAGE_LABELS,
  EXPERIENCE_TIER_LABELS,
} from '@/lib/brewquest-labels';
import type { UseApiQueryResult } from '@/lib/hooks/use-api-query';
import { TextLink } from './text-link';

const MAX_NOTES = 5;

/** In words: the share gives recent cups more weight, so a number would not match the journal. */
function describeInstant(share: number): string {
  if (share === 0) return 'None so far';
  if (share === 1) return 'Every cup';
  return share > 0.5 ? 'Most cups' : share === 0.5 ? 'Half your cups' : 'Some cups';
}

export function TasteStrip({ query }: { query: UseApiQueryResult<CoffeeDnaResponse> }) {
  const { data, loading, error, refetch } = query;
  return (
    <section aria-labelledby="taste-heading">
      <Card className="p-6 sm:p-8">
        {data ? (
          <TasteSummary dna={data} />
        ) : (
          <>
            <TasteHeading />
            {error ? (
              <ErrorState
                as="h3"
                className="mt-6"
                error={error}
                onRetry={refetch}
                retrying={loading}
                title="We couldn’t load your Coffee DNA"
              />
            ) : (
              <LoadingState
                variant="rows"
                count={2}
                className="mt-6"
                label="Loading your Coffee DNA"
              />
            )}
          </>
        )}
      </Card>
    </section>
  );
}

function TasteHeading({
  subtitle,
  actions,
}: {
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <PageHeader
      id="taste-heading"
      size="section"
      eyebrow="Coffee DNA"
      title="Your taste"
      accent="right now"
      subtitle={subtitle}
      actions={actions}
    />
  );
}

function TasteSummary({ dna }: { dna: CoffeeDnaResponse }) {
  const { stage, persona, logCount, onboardedAt, dimensions, habits } = dna;
  const hasAnswers = dna.likedAttributeIds.length + dna.dislikedAttributeIds.length > 0;
  /** Nothing of their own yet: the notes below are the persona's, not theirs. */
  const isBlank = stage === 'BASELINE' && !hasAnswers;

  const notes = dimensions
    .filter(({ category }) => category === 'FLAVOR' || category === 'AROMA')
    .flatMap(({ topAttributes }) => topAttributes)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_NOTES);

  const facts = [
    { label: 'Persona', value: EXPERIENCE_TIER_LABELS[persona].label },
    { label: 'Stage', value: COFFEE_DNA_STAGE_LABELS[stage].label },
    { label: 'Brews logged', value: String(logCount) },
    habits.favoriteMethod
      ? { label: 'Favourite method', value: BREW_METHOD_LABELS[habits.favoriteMethod].label }
      : null,
    habits.instantShare !== null
      ? { label: 'Instant', value: describeInstant(habits.instantShare) }
      : null,
  ].filter((fact) => fact !== null);

  return (
    <>
      <TasteHeading
        subtitle={
          isBlank
            ? 'A blank page, for now. A few answers or your first cup will begin to fill it.'
            : COFFEE_DNA_STAGE_LABELS[stage].description
        }
        actions={
          !isBlank ? (
            <TextLink href="/profile">View full Coffee DNA</TextLink>
          ) : onboardedAt === null ? (
            <TextLink href="/onboarding">Tell us what you like</TextLink>
          ) : (
            <TextLink href={brewLogHref({ composing: true })}>Log your first cup</TextLink>
          )
        }
      />
      <div className="border-border mt-7 grid gap-x-12 gap-y-6 border-t pt-6 lg:grid-cols-[3fr_2fr]">
        <dl className="flex flex-wrap content-start gap-x-10 gap-y-5">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-body-sm text-muted-foreground">{label}</dt>
              <dd className="font-display text-body-lg text-primary mt-1">{value}</dd>
            </div>
          ))}
        </dl>
        {notes.length > 0 ? (
          <div>
            <h3 className="text-body-sm text-muted-foreground font-sans font-normal">
              {isBlank
                ? `Notes that often suit the ${EXPERIENCE_TIER_LABELS[persona].label} palate`
                : 'Flavours and aromas you lean towards'}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {notes.map(({ id, name }) => (
                <li key={id} className="flex">
                  <AttributeChip label={name} className="bg-popover" />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </>
  );
}
