'use client';

import React, { useEffect, useState } from 'react';
import { AttributeChip, Button, PageHeader, TextField } from '@/components';
import { CloseIcon } from '@/components/ui/icons';
import { QUICK_SEARCH_CHIPS } from '../lib/discover-params';

export interface DiscoverHeroProps {
  query: string;
  onQuerySubmit: (nextQuery: string) => void;
  onQuickChipToggle: (chip: string) => void;
}

export function DiscoverHero({ query, onQuerySubmit, onQuickChipToggle }: DiscoverHeroProps) {
  const [draft, setDraft] = useState(query);

  useEffect(() => {
    setDraft(query);
  }, [query]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onQuerySubmit(draft);
  }

  function handleClear() {
    setDraft('');
    if (query) {
      onQuerySubmit('');
    }
  }

  const normalizedQuery = query.trim().toLowerCase();

  return (
    <section aria-labelledby="discover-page-title" className="space-y-6">
      <PageHeader
        id="discover-page-title"
        as="h1"
        size="page"
        eyebrow="Discover"
        title="What kind of cup"
        accent="are you looking for?"
        subtitle="Explore verified whole-bean releases, ground coffees, and everyday instant jars by tasting note or roaster."
      />

      <div className="space-y-3.5">
        <form
          role="search"
          aria-label="Search coffees"
          onSubmit={handleSubmit}
          className="flex flex-col gap-2.5 sm:flex-row sm:items-stretch"
        >
          <div className="relative flex-1">
            <TextField
              label="Search coffees"
              hideLabel
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Search coffee name, origin, roaster, or tasting note..."
              className={draft ? 'pr-10' : undefined}
            />
            {draft ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search text"
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <Button type="submit" variant="primary" size="md" className="sm:px-6">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-sm text-muted-foreground mr-1 uppercase">Try:</span>
          {QUICK_SEARCH_CHIPS.map((chip) => {
            const isSelected = normalizedQuery === chip.toLowerCase();
            return (
              <AttributeChip
                key={chip}
                variant="selectable"
                label={chip}
                state={isSelected ? 'selected' : 'idle'}
                onToggle={() => onQuickChipToggle(chip)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
