'use client';

import React, { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { attributesApi, roastersApi, searchApi } from '@/lib/api';
import type { AttributeCategory, CoffeeFormat, CoffeeSearchSort } from '@/lib/api/types';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { DiscoverFilters } from './discover-filters';
import { DiscoverHero } from './discover-hero';
import { DiscoverResults } from './discover-results';
import {
  buildDiscoverSearchString,
  type DiscoverQueryState,
  getDefaultSort,
  parseDiscoverSearchParams,
  toSearchCoffeesQuery,
} from '../lib/discover-params';

export function CoffeeDiscoverView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const state = useMemo(() => parseDiscoverSearchParams(searchParams), [searchParams]);
  const apiQuery = useMemo(() => toSearchCoffeesQuery(state), [state]);

  const navigateWithState = useCallback(
    (nextState: DiscoverQueryState) => {
      const qs = buildDiscoverSearchString(nextState);
      const nextUrl = qs ? `${pathname}?${qs}` : pathname;
      router.replace(nextUrl, { scroll: false });
    },
    [pathname, router],
  );

  const searchResult = useApiQuery(
    ['coffees', 'search', apiQuery],
    (signal) => searchApi.coffees(apiQuery, { signal }),
    { keepPreviousData: true },
  );

  const roastersResult = useApiQuery(
    ['roasters', 'list'],
    (signal) => roastersApi.list({ signal }),
  );

  const attributesResult = useApiQuery(
    ['attributes', 'list'],
    (signal) => attributesApi.list(undefined, { signal }),
  );

  const handleQuerySubmit = useCallback(
    (rawQuery: string) => {
      const nextQ = rawQuery.trim();
      const prevDefault = getDefaultSort(state.q);
      const nextSort =
        state.sort === prevDefault || (state.sort === 'relevance' && !nextQ)
          ? getDefaultSort(nextQ)
          : nextQ && !state.q && state.sort === 'name'
            ? 'relevance'
            : state.sort;

      navigateWithState({
        ...state,
        q: nextQ,
        sort: nextSort,
        page: 1,
      });
    },
    [navigateWithState, state],
  );

  const handleQuickChipToggle = useCallback(
    (chip: string) => {
      const isCurrentlyActive = state.q.trim().toLowerCase() === chip.toLowerCase();
      handleQuerySubmit(isCurrentlyActive ? '' : chip);
    },
    [handleQuerySubmit, state.q],
  );

  const handleToggleFormat = useCallback(
    (format: CoffeeFormat) => {
      const exists = state.format.includes(format);
      const nextFormats = exists
        ? state.format.filter((item) => item !== format)
        : [...state.format, format];

      navigateWithState({
        ...state,
        format: nextFormats,
        page: 1,
      });
    },
    [navigateWithState, state],
  );

  const handleRoasterChange = useCallback(
    (roasterId: string) => {
      navigateWithState({
        ...state,
        roasterId,
        page: 1,
      });
    },
    [navigateWithState, state],
  );

  const handleSortChange = useCallback(
    (sort: CoffeeSearchSort) => {
      navigateWithState({
        ...state,
        sort,
        page: 1,
      });
    },
    [navigateWithState, state],
  );

  const handleCategoryChange = useCallback(
    (category: AttributeCategory | '') => {
      navigateWithState({
        ...state,
        category,
        page: 1,
      });
    },
    [navigateWithState, state],
  );

  const handleToggleAttribute = useCallback(
    (attributeId: string) => {
      const exists = state.attributeId.includes(attributeId);
      const nextAttributes = exists
        ? state.attributeId.filter((id) => id !== attributeId)
        : [...state.attributeId, attributeId];

      navigateWithState({
        ...state,
        attributeId: nextAttributes,
        page: 1,
      });
    },
    [navigateWithState, state],
  );

  const handleClearAll = useCallback(() => {
    navigateWithState({
      q: '',
      format: [],
      roasterId: '',
      attributeId: [],
      category: '',
      sort: 'name',
      page: 1,
    });
  }, [navigateWithState]);

  const handlePageChange = useCallback(
    (page: number) => {
      navigateWithState({
        ...state,
        page,
      });
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [navigateWithState, state],
  );

  const hasActiveFilters =
    Boolean(state.q) ||
    state.format.length > 0 ||
    Boolean(state.roasterId) ||
    Boolean(state.category) ||
    state.attributeId.length > 0;

  return (
    <div className="space-y-8">
      <DiscoverHero
        query={state.q}
        onQuerySubmit={handleQuerySubmit}
        onQuickChipToggle={handleQuickChipToggle}
      />

      <DiscoverFilters
        state={state}
        roasters={roastersResult.data ?? []}
        attributes={attributesResult.data ?? []}
        filtersLoading={roastersResult.loading || attributesResult.loading}
        totalResults={searchResult.data?.total}
        onToggleFormat={handleToggleFormat}
        onRoasterChange={handleRoasterChange}
        onSortChange={handleSortChange}
        onCategoryChange={handleCategoryChange}
        onToggleAttribute={handleToggleAttribute}
        onClearQuery={() => handleQuerySubmit('')}
        onClearAll={handleClearAll}
      />

      <DiscoverResults
        data={searchResult.data}
        loading={searchResult.loading}
        error={searchResult.error}
        hasActiveFilters={hasActiveFilters}
        onRetry={searchResult.refetch}
        onClearFilters={handleClearAll}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
