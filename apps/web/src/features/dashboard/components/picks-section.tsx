import React from 'react';
import Link from 'next/link';
import {
  AttributeChip,
  Badge,
  buttonVariants,
  Card,
  CoffeeCard,
  CoffeeInitial,
  EmptyState,
  ErrorState,
  FormatBadge,
  LoadingState,
  PageHeader,
  ReasonList,
  topAttributes,
} from '@/components';
import { brewLogHref } from '@/features/brew-log/lib/brew-log-params';
import { coffeeHref } from '@/features/brew-log/lib/format';
import type {
  RecommendationPick,
  RecommendationsResponse,
  StretchRecommendation,
} from '@/lib/api/types';
import { EXPERIENCE_TIER_LABELS } from '@/lib/brewquest-labels';
import type { UseApiQueryResult } from '@/lib/hooks/use-api-query';

export interface PicksSectionProps {
  query: UseApiQueryResult<RecommendationsResponse>;
  /** From the Coffee DNA request, so undefined while that is loading or if it failed. */
  logCount: number | undefined;
}

/**
 * The API says PERSONALIZED as soon as there are taste answers or logs, so the journal is only
 * given the credit when there is something in it.
 */
function introOf({ basis, persona }: RecommendationsResponse, logCount: number | undefined) {
  if (basis === 'BASELINE') {
    return `Starting picks for your ${EXPERIENCE_TIER_LABELS[persona].label} palate.`;
  }
  if (logCount === undefined) return 'Shaped by what we know of your taste.';
  return logCount > 0 ? 'Shaped by your brew journal.' : 'Shaped by the tastes you told us about.';
}

export function PicksSection({ query, logCount }: PicksSectionProps) {
  const { data, loading, error, refetch } = query;
  const [featured, ...more] = data?.picks ?? [];

  return (
    <section aria-labelledby="picks-heading" className="space-y-8">
      <PageHeader
        id="picks-heading"
        size="section"
        eyebrow="For you"
        title="Today’s"
        accent="pick"
        subtitle={data && featured ? introOf(data, logCount) : null}
      />

      {error && !data ? (
        <ErrorState
          as="h3"
          error={error}
          onRetry={refetch}
          retrying={loading}
          title="We couldn’t load your picks"
        />
      ) : !data ? (
        <LoadingState variant="detail" count={2} label="Choosing coffees for you" />
      ) : (
        <>
          {featured ? (
            <FeaturedPick pick={featured} />
          ) : (
            <EmptyState
              as="h3"
              title="No picks for you just yet"
              description="Browse the shelf for something that catches your eye. Every cup you log helps us choose."
              action={
                <Link href="/coffees" className={buttonVariants()}>
                  Discover coffees
                </Link>
              }
            />
          )}

          {more.length > 0 ? (
            <div>
              <h3 className="font-display text-headline-sm text-primary font-normal">
                More to try
              </h3>
              <ul className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                {more.map((pick) => (
                  <li key={pick.coffee.id}>
                    <CoffeeCard
                      as="h4"
                      coffee={pick.coffee}
                      href={coffeeHref(pick.coffee)}
                      footer={<PickNote pick={pick} />}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {data.stretch ? <StretchPick stretch={data.stretch} /> : null}
        </>
      )}
    </section>
  );
}

function PickNote({ pick: { isRevisit, reasons } }: { pick: RecommendationPick }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {isRevisit ? <Badge variant="soft">Revisit</Badge> : null}
      {reasons[0] ? (
        <p className="text-body-md text-muted-foreground min-w-0 break-words">{reasons[0].text}</p>
      ) : null}
    </div>
  );
}

function FeaturedPick({ pick: { coffee, isRevisit, reasons } }: { pick: RecommendationPick }) {
  const attributes = topAttributes(coffee.attributes, 3);
  return (
    <Card variant="featured" className="grid lg:grid-cols-12">
      <div className="p-6 sm:p-8 lg:col-span-7">
        <div className="flex items-start justify-between gap-4">
          <CoffeeInitial name={coffee.name} size="lg" />
          <div className="flex flex-wrap justify-end gap-2">
            {isRevisit ? <Badge variant="soft">Revisit</Badge> : null}
            <FormatBadge format={coffee.format} />
          </div>
        </div>
        <p className="text-body-md text-muted-foreground mt-6">
          {coffee.roaster?.name ?? 'Roaster not listed'}
        </p>
        <h3 className="font-display text-headline-md text-primary mt-1 break-words font-normal">
          {coffee.name}
        </h3>
        {attributes.length > 0 ? (
          <ul aria-label="Taste" className="mt-5 flex flex-wrap gap-2">
            {attributes.map(({ id, name }) => (
              <li key={id} className="flex">
                <AttributeChip label={name} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="border-border flex flex-col justify-between gap-8 border-t p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
        <ReasonList reasons={reasons} />
        <div className="flex flex-wrap gap-3">
          <Link href={brewLogHref({ coffeeId: coffee.id })} className={buttonVariants()}>
            Log this coffee
          </Link>
          <Link href={coffeeHref(coffee)} className={buttonVariants({ variant: 'outline' })}>
            View details
          </Link>
        </div>
      </div>
    </Card>
  );
}

/** The one dark card on the page. */
function StretchPick({
  stretch: { coffee, newAttributes, reasons },
}: {
  stretch: StretchRecommendation;
}) {
  return (
    <Card variant="dark" className="p-6 sm:p-8">
      <PageHeader
        size="section"
        as="h3"
        tone="dark"
        eyebrow="The stretch pick"
        title="Ready for something"
        accent="different?"
      />
      <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="flex items-start gap-4">
            <CoffeeInitial name={coffee.name} tone="dark" />
            <div className="min-w-0">
              <h4 className="font-display text-headline-sm break-words font-normal">
                {coffee.name}
              </h4>
              <p className="text-body-md text-primary-foreground/75 mb-3 mt-1">
                {coffee.roaster?.name ?? 'Roaster not listed'}
              </p>
              <FormatBadge format={coffee.format} tone="dark" />
            </div>
          </div>
          {newAttributes.length > 0 ? (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="text-body-md text-primary-foreground/85 mr-1">Introduces</span>
              {newAttributes.map((name) => (
                <AttributeChip key={name} label={name} tone="dark" />
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex flex-col items-start justify-between gap-7">
          <ReasonList reasons={reasons} tone="dark" />
          <Link
            href={coffeeHref(coffee)}
            className={buttonVariants({
              variant: 'secondary',
              className:
                'focus-visible:ring-accent-container focus-visible:ring-offset-primary-container',
            })}
          >
            Meet this coffee
          </Link>
        </div>
      </div>
    </Card>
  );
}
