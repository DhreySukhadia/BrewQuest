'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, type CoffeeRowCoffee, PageHeader } from '@/components';
import { coffeesApi, customCoffeesApi } from '@/lib/api';
import { ApiError } from '@/lib/api-client';
import { describeError } from '@/lib/describe-error';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { cn } from '@/lib/utils';
import { type BrewLogParams, brewLogHref, parseBrewLogParams } from '../lib/brew-log-params';
import { BrewComposer } from './brew-composer';
import { BrewJournal } from './brew-journal';
import { CustomCoffeeDialog } from './custom-coffee-dialog';
import { PrivateCoffees } from './private-coffees';

const isMissing = (error: unknown) => error instanceof ApiError && error.status === 404;

/** An id alone doesn't say whether the coffee is in the catalog or private. */
async function loadCoffee(id: string, signal: AbortSignal): Promise<CoffeeRowCoffee> {
  try {
    return await coffeesApi.getById(id, { signal });
  } catch (error) {
    if (!isMissing(error)) throw error;
    return customCoffeesApi.getById(id, { signal });
  }
}

export function BrewLogView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useMemo(() => parseBrewLogParams(searchParams), [searchParams]);
  const { composing, coffeeId, view, method, page } = params;

  const go = useCallback(
    (changes: Partial<BrewLogParams>, how: 'push' | 'replace' = 'replace') =>
      router[how](brewLogHref({ ...params, ...changes }), { scroll: false }),
    [router, params],
  );

  /** Goes up after every change, so the lists below load again. */
  const [version, setVersion] = useState(0);
  const [addingCoffee, setAddingCoffee] = useState(false);

  /** Undefined until the user chooses: the coffee in the address, if any, then counts. */
  const [picked, setPicked] = useState<CoffeeRowCoffee | null | undefined>(undefined);
  useEffect(() => {
    if (coffeeId) setPicked(undefined);
  }, [coffeeId]);
  const linked = useApiQuery(
    coffeeId && picked === undefined ? ['coffee', coffeeId] : null,
    (signal) => loadCoffee(coffeeId as string, signal),
  );
  const coffee = picked === undefined ? (linked.data ?? null) : picked;

  const startWith = (next: CoffeeRowCoffee) => {
    setPicked(next);
    if (!composing) go({ composing: true, coffeeId: null }, 'push');
    else document.getElementById('composer-heading')?.focus();
  };

  const handleSaved = ({ addAnother }: { addAnother: boolean }) => {
    setPicked(null);
    setVersion((current) => current + 1);
    // Back to the first page without a filter, where the new entry is.
    go({ composing: addAnother, coffeeId: null, view: 'journal', method: null, page: 1 });
    if (!addAnother) setJournalFocus((count) => count + 1);
  };

  const [journalFocus, setJournalFocus] = useState(0);
  useEffect(() => {
    if (journalFocus > 0 && !composing) document.getElementById('journal-top')?.focus();
  }, [journalFocus, composing]);

  const handlePageChange = useCallback((next: number) => go({ page: next }), [go]);

  return (
    <div className="space-y-12">
      <PageHeader
        eyebrow="Brew log"
        title="Every cup is"
        accent="worth remembering."
        subtitle="Note what you drank and how you liked it. The rest is there when you want it."
        actions={
          composing ? null : (
            <Button
              type="button"
              size="lg"
              onClick={() => {
                setPicked(null);
                go({ composing: true, coffeeId: null }, 'push');
              }}
            >
              Log a brew
            </Button>
          )
        }
      />

      {composing ? (
        <BrewComposer
          coffee={coffee}
          onCoffeeChange={setPicked}
          coffeeLoading={linked.loading}
          coffeeNotice={
            isMissing(linked.error)
              ? 'The coffee in that link is no longer available. Choose another one.'
              : linked.error
                ? `We couldn’t load the coffee in that link. ${describeError(linked.error).description}`
                : null
          }
          onAddPrivateCoffee={() => setAddingCoffee(true)}
          onSaved={handleSaved}
          onClose={() => {
            setPicked(null);
            go({ composing: false, coffeeId: null });
          }}
          version={version}
        />
      ) : null}

      <div>
        <nav aria-label="Brew log sections" className="border-border mb-10 flex gap-8 border-b">
          {(
            [
              ['journal', 'Journal'],
              ['private', 'My private coffees'],
            ] as const
          ).map(([value, label]) => (
            <Link
              key={value}
              href={brewLogHref({ ...params, view: value, page: 1 })}
              scroll={false}
              aria-current={view === value ? 'page' : undefined}
              className={cn(
                'text-body-md focus-visible:ring-ring -mb-px inline-flex min-h-11 items-center border-b-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
                view === value
                  ? 'border-caramel text-primary'
                  : 'text-muted-foreground hover:text-primary border-transparent',
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        {view === 'journal' ? (
          <BrewJournal
            method={method}
            page={page}
            version={version}
            onMethodChange={(next) => go({ method: next, page: 1 })}
            onPageChange={handlePageChange}
            onLogBrew={
              composing ? undefined : () => go({ composing: true, coffeeId: null }, 'push')
            }
          />
        ) : (
          <PrivateCoffees
            version={version}
            onAdd={() => setAddingCoffee(true)}
            onLog={startWith}
            onDeleted={(id) => {
              if (coffee?.id === id) setPicked(null);
              setVersion((current) => current + 1);
            }}
          />
        )}
      </div>

      {/* Outside the composer: a form can't contain another form. */}
      <CustomCoffeeDialog
        open={addingCoffee}
        onClose={() => setAddingCoffee(false)}
        onCreated={(created) => {
          setAddingCoffee(false);
          setVersion((current) => current + 1);
          startWith(created);
        }}
      />
    </div>
  );
}
