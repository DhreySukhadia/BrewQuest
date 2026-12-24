'use client';

import React, { useMemo, useState } from 'react';
import { AttributeChip, Badge, Button, Dialog, Select, type SelectOption } from '@/components';
import { ChevronDownIcon } from '@/components/ui/icons';
import type { Attribute, AttributeCategory, CoffeeFormat, CoffeeSearchSort, Roaster } from '@/lib/api/types';
import { ATTRIBUTE_CATEGORY_LABELS, COFFEE_FORMAT_LABELS } from '@/lib/brewquest-labels';
import {
  ATTRIBUTE_CATEGORIES,
  COFFEE_FORMATS,
  type DiscoverQueryState,
} from '../lib/discover-params';

export interface DiscoverFiltersProps {
  state: DiscoverQueryState;
  roasters: Roaster[];
  attributes: Attribute[];
  filtersLoading: boolean;
  totalResults?: number;
  onToggleFormat: (format: CoffeeFormat) => void;
  onRoasterChange: (roasterId: string) => void;
  onSortChange: (sort: CoffeeSearchSort) => void;
  onCategoryChange: (category: AttributeCategory | '') => void;
  onToggleAttribute: (attributeId: string) => void;
  onClearQuery: () => void;
  onClearAll: () => void;
}

export function DiscoverFilters({
  state,
  roasters,
  attributes,
  filtersLoading,
  totalResults,
  onToggleFormat,
  onRoasterChange,
  onSortChange,
  onCategoryChange,
  onToggleAttribute,
  onClearQuery,
  onClearAll,
}: DiscoverFiltersProps) {
  const [mobileDialogOpen, setMobileDialogOpen] = useState(false);
  const [desktopNotesOpen, setDesktopNotesOpen] = useState(true);
  const [showAllAttributeNotes, setShowAllAttributeNotes] = useState(false);

  const selectedFormats = useMemo(() => new Set(state.format), [state.format]);
  const selectedAttributes = useMemo(() => new Set(state.attributeId), [state.attributeId]);

  const roasterById = useMemo(() => {
    const map = new Map<string, Roaster>();
    for (const roaster of roasters) {
      map.set(roaster.id, roaster);
    }
    return map;
  }, [roasters]);

  const attributeById = useMemo(() => {
    const map = new Map<string, Attribute>();
    for (const attr of attributes) {
      map.set(attr.id, attr);
    }
    return map;
  }, [attributes]);

  const roasterOptions: SelectOption[] = useMemo(() => {
    return [...roasters]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((roaster) => ({
        value: roaster.id,
        label: roaster.name,
      }));
  }, [roasters]);

  const hasQuery = state.q.trim().length > 0;
  const sortOptions: SelectOption[] = useMemo(
    () => [
      {
        value: 'relevance',
        label: hasQuery ? 'Relevance' : 'Relevance (with search)',
        disabled: !hasQuery,
      },
      { value: 'name', label: 'Name A–Z' },
      { value: 'newest', label: 'Newest' },
    ],
    [hasQuery],
  );

  const availableCategories = useMemo(() => {
    if (attributes.length === 0) {
      return ATTRIBUTE_CATEGORIES;
    }
    const present = new Set(attributes.map((attr) => attr.category));
    return ATTRIBUTE_CATEGORIES.filter((cat) => present.has(cat));
  }, [attributes]);

  const visibleAttributes = useMemo(() => {
    if (state.category) {
      return attributes.filter((attr) => attr.category === state.category);
    }
    if (showAllAttributeNotes) {
      return attributes;
    }
    const flavorNotes = attributes.filter((attr) => attr.category === 'FLAVOR');
    return flavorNotes.length > 0 ? flavorNotes : attributes;
  }, [attributes, state.category, showAllAttributeNotes]);

  const hiddenNotesCount = useMemo(() => {
    if (state.category || showAllAttributeNotes) return 0;
    return Math.max(0, attributes.length - visibleAttributes.length);
  }, [attributes.length, state.category, showAllAttributeNotes, visibleAttributes.length]);

  const secondaryFilterCount =
    (state.roasterId ? 1 : 0) + (state.category ? 1 : 0) + state.attributeId.length;

  const hasAnyActiveFilter =
    Boolean(state.q) ||
    state.format.length > 0 ||
    Boolean(state.roasterId) ||
    Boolean(state.category) ||
    state.attributeId.length > 0;

  function renderNoteBrowser(idPrefix: string) {
    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-label-sm text-muted-foreground uppercase">
              Browse by category
            </span>
            {!state.category && hiddenNotesCount > 0 ? (
              <button
                type="button"
                onClick={() => setShowAllAttributeNotes(true)}
                className="text-label-sm text-primary hover:text-accent underline-offset-4 hover:underline"
              >
                Show all {attributes.length} notes
              </button>
            ) : !state.category && showAllAttributeNotes ? (
              <button
                type="button"
                onClick={() => setShowAllAttributeNotes(false)}
                className="text-label-sm text-primary hover:text-accent underline-offset-4 hover:underline"
              >
                Show flavour notes only
              </button>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Attribute categories"
            className="flex flex-wrap items-center gap-2"
          >
            <AttributeChip
              variant="selectable"
              label="All dimensions"
              state={state.category === '' ? 'selected' : 'idle'}
              onToggle={() => onCategoryChange('')}
            />
            {availableCategories.map((category) => (
              <AttributeChip
                key={`${idPrefix}-cat-${category}`}
                variant="selectable"
                label={ATTRIBUTE_CATEGORY_LABELS[category].label}
                state={state.category === category ? 'selected' : 'idle'}
                onToggle={() => onCategoryChange(state.category === category ? '' : category)}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-label-sm text-muted-foreground block uppercase">
            {state.category
              ? `${ATTRIBUTE_CATEGORY_LABELS[state.category].label} notes`
              : showAllAttributeNotes
                ? 'All tasting notes'
                : 'Flavour notes'}
          </span>

          {filtersLoading && attributes.length === 0 ? (
            <div className="flex flex-wrap gap-2" aria-busy="true">
              {Array.from({ length: 8 }).map((_, index) => (
                <span
                  key={`${idPrefix}-skel-${index}`}
                  className="bg-muted h-8 w-20 animate-pulse rounded-sm"
                />
              ))}
            </div>
          ) : visibleAttributes.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">No notes available yet.</p>
          ) : (
            <div
              role="group"
              aria-label="Tasting notes"
              className="flex flex-wrap items-center gap-2"
            >
              {visibleAttributes.map((attr) => (
                <AttributeChip
                  key={`${idPrefix}-attr-${attr.id}`}
                  variant="selectable"
                  label={attr.name}
                  state={selectedAttributes.has(attr.id) ? 'selected' : 'idle'}
                  onToggle={() => onToggleAttribute(attr.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <section aria-label="Filter coffees" className="space-y-4">
      {/* Primary bar: Format toggle chips (always reachable) + Mobile Filters Dialog trigger + Desktop controls */}
      <div className="border-border flex flex-col gap-4 border-y py-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <span className="text-label-sm text-muted-foreground block uppercase">
            Coffee format
          </span>
          <div role="group" aria-label="Coffee format" className="flex flex-wrap items-center gap-2">
            {COFFEE_FORMATS.map((format) => (
              <AttributeChip
                key={format}
                variant="selectable"
                label={COFFEE_FORMAT_LABELS[format].label}
                state={selectedFormats.has(format) ? 'selected' : 'idle'}
                onToggle={() => onToggleFormat(format)}
              />
            ))}
          </div>
        </div>

        {/* Mobile / Tablet filter trigger (< 1024px) */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setMobileDialogOpen(true)}
          >
            <span>Filters</span>
            {secondaryFilterCount > 0 ? (
              <Badge variant="soft" className="ml-1 px-1.5 py-0.5 text-[10px]">
                {secondaryFilterCount}
              </Badge>
            ) : null}
          </Button>
          {hasAnyActiveFilter ? (
            <Button type="button" variant="ghost" size="sm" onClick={onClearAll}>
              Clear all
            </Button>
          ) : null}
        </div>

        {/* Desktop secondary bar (>= 1024px) */}
        <div className="hidden lg:flex lg:items-end lg:gap-3">
          <div className="w-52">
            <Select
              label="Roaster"
              placeholder="All roasters"
              value={state.roasterId}
              onChange={(event) => onRoasterChange(event.target.value)}
              options={roasterOptions}
              disabled={filtersLoading && roasters.length === 0}
            />
          </div>
          <div className="w-48">
            <Select
              label="Sort by"
              value={state.sort}
              onChange={(event) => onSortChange(event.target.value as CoffeeSearchSort)}
              options={sortOptions}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="md"
            aria-expanded={desktopNotesOpen}
            onClick={() => setDesktopNotesOpen((prev) => !prev)}
            rightIcon={
              <ChevronDownIcon
                className={`h-4 w-4 transition-transform duration-200 ${desktopNotesOpen ? 'rotate-180' : ''}`}
              />
            }
          >
            <span>Flavour &amp; notes</span>
            {state.attributeId.length + (state.category ? 1 : 0) > 0 ? (
              <Badge variant="soft" className="px-1.5 py-0.5 text-[10px]">
                {state.attributeId.length + (state.category ? 1 : 0)}
              </Badge>
            ) : null}
          </Button>
        </div>
      </div>

      {/* Desktop expandable Flavour / Note browser */}
      {desktopNotesOpen ? (
        <div className="border-border bg-muted/40 hidden rounded-md border px-5 py-4 lg:block">
          {renderNoteBrowser('desktop')}
        </div>
      ) : null}

      {/* Mobile / Tablet Secondary Filters Dialog */}
      <Dialog
        open={mobileDialogOpen}
        onClose={() => setMobileDialogOpen(false)}
        title="Refine your search"
        description="Narrow down by roaster, tasting dimension, flavour note, or sort order."
        className="max-w-lg"
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={onClearAll}
              disabled={!hasAnyActiveFilter}
            >
              Clear all
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setMobileDialogOpen(false)}
            >
              {typeof totalResults === 'number'
                ? `Show ${totalResults} ${totalResults === 1 ? 'coffee' : 'coffees'}`
                : 'Done'}
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Roaster"
              placeholder="All roasters"
              value={state.roasterId}
              onChange={(event) => onRoasterChange(event.target.value)}
              options={roasterOptions}
              disabled={filtersLoading && roasters.length === 0}
            />
            <Select
              label="Sort by"
              value={state.sort}
              onChange={(event) => onSortChange(event.target.value as CoffeeSearchSort)}
              options={sortOptions}
            />
          </div>

          <div className="border-border border-t pt-4">{renderNoteBrowser('mobile')}</div>
        </div>
      </Dialog>

      {/* Active filter summary & removable chips */}
      {hasAnyActiveFilter ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-sm text-muted-foreground mr-1 uppercase">Active:</span>

          {state.q ? (
            <AttributeChip
              variant="removable"
              label={`Search: "${state.q}"`}
              onRemove={onClearQuery}
            />
          ) : null}

          {state.format.map((format) => (
            <AttributeChip
              key={`active-fmt-${format}`}
              variant="removable"
              label={COFFEE_FORMAT_LABELS[format].label}
              onRemove={() => onToggleFormat(format)}
            />
          ))}

          {state.roasterId ? (
            <AttributeChip
              variant="removable"
              label={`Roaster: ${roasterById.get(state.roasterId)?.name ?? 'Selected'}`}
              onRemove={() => onRoasterChange('')}
            />
          ) : null}

          {state.category ? (
            <AttributeChip
              variant="removable"
              label={`Category: ${ATTRIBUTE_CATEGORY_LABELS[state.category].label}`}
              onRemove={() => onCategoryChange('')}
            />
          ) : null}

          {state.attributeId.map((attrId) => (
            <AttributeChip
              key={`active-attr-${attrId}`}
              variant="removable"
              label={attributeById.get(attrId)?.name ?? 'Note'}
              onRemove={() => onToggleAttribute(attrId)}
            />
          ))}

          <Button type="button" variant="ghost" size="sm" onClick={onClearAll} className="ml-1">
            Clear all
          </Button>
        </div>
      ) : null}
    </section>
  );
}
