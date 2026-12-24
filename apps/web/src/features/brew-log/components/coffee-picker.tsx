'use client';

import React, { useEffect, useId, useState } from 'react';
import {
  AttributeChip,
  Button,
  CoffeeRow,
  type CoffeeRowCoffee,
  ErrorState,
  LoadingState,
  TextField,
} from '@/components';
import { brewLogsApi, searchApi } from '@/lib/api';
import { useApiQuery } from '@/lib/hooks/use-api-query';

const RESULTS = 6;
const RECENT = 5;

export interface CoffeePickerProps {
  coffee: CoffeeRowCoffee | null;
  onChange: (coffee: CoffeeRowCoffee | null) => void;
  /** A coffee named in the address is still on its way. */
  loading?: boolean;
  error?: string;
  /** Changes after every saved log, to load the recent coffees again. */
  version?: number;
}

/** Search over the catalog and the user's own private coffees, with recent ones at hand. */
export function CoffeePicker({
  coffee,
  onChange,
  loading = false,
  error,
  version = 0,
}: CoffeePickerProps) {
  const recentId = useId();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const choosing = !coffee && !loading;

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  // However it was chosen (here, or by adding a private coffee), "Change" starts afresh.
  useEffect(() => {
    if (!coffee) return;
    setText('');
    setQuery('');
  }, [coffee]);

  const results = useApiQuery(
    choosing ? ['coffee-picker', query] : null,
    (signal) => searchApi.coffeePicker({ q: query || undefined, limit: RESULTS }, { signal }),
    { keepPreviousData: true },
  );
  const recentLogs = useApiQuery(choosing ? ['brew-logs', 'recent', version] : null, (signal) =>
    brewLogsApi.list({ limit: 20 }, { signal }),
  );
  const recent = [
    ...new Map(recentLogs.data?.items.map((log) => [log.coffee.id, log.coffee])).values(),
  ].slice(0, RECENT);

  if (loading) return <LoadingState variant="rows" count={1} label="Loading your coffee" />;

  if (coffee) {
    return (
      <div className="border-border bg-popover flex flex-col rounded-sm border sm:flex-row sm:items-center">
        <CoffeeRow coffee={coffee} className="min-w-0 flex-1" />
        <Button
          type="button"
          variant="ghost"
          className="m-2"
          aria-label={`Change coffee, now ${coffee.name}`}
          onClick={() => onChange(null)}
        >
          Change
        </Button>
      </div>
    );
  }

  const items = results.data?.items ?? [];
  const total = results.data?.total ?? 0;

  return (
    <div className="space-y-5">
      {recent.length > 0 ? (
        <div role="group" aria-labelledby={recentId}>
          <p id={recentId} className="text-label-sm text-outline mb-3 uppercase">
            Recent coffees
          </p>
          <div className="flex flex-wrap gap-2">
            {recent.map((item) => (
              <AttributeChip
                key={item.id}
                variant="selectable"
                label={item.name}
                onToggle={() => onChange(item)}
              />
            ))}
          </div>
        </div>
      ) : null}

      <TextField
        label="Search coffees"
        type="search"
        maxLength={100}
        autoComplete="off"
        placeholder="Name, roaster, origin or taste"
        value={text}
        error={error}
        onChange={(event) => setText(event.target.value)}
        // Enter would otherwise save the whole form.
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
      />

      {results.error && !results.data ? (
        <ErrorState
          as="h3"
          error={results.error}
          onRetry={results.refetch}
          retrying={results.loading}
        />
      ) : !results.data ? (
        <LoadingState variant="rows" count={3} label="Loading coffees" />
      ) : (
        <div>
          <p aria-live="polite" className="text-body-sm text-outline">
            {items.length === 0
              ? `Nothing matches “${query}”. You can add it as a private coffee.`
              : total > items.length
                ? `Showing ${items.length} of ${total}. Type to narrow it down.`
                : `${total} ${total === 1 ? 'coffee' : 'coffees'}`}
          </p>
          <ul aria-label="Coffees" className="divide-border divide-y">
            {items.map((item) => (
              <li key={item.id}>
                <CoffeeRow coffee={item} onSelect={() => onChange(item)} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
