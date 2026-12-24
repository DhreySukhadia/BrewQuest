'use client';

import React, { useId, useRef, useState } from 'react';
import {
  AttributeChip,
  Button,
  Dialog,
  PrivateBadge,
  Select,
  TextField,
  useToast,
} from '@/components';
import { attributesApi, customCoffeesApi, roastersApi } from '@/lib/api';
import { ApiError } from '@/lib/api-client';
import type {
  AttributeCategory,
  CoffeeFormat,
  CoffeeWithAttributes,
  CreateCustomCoffeeInput,
} from '@/lib/api/types';
import {
  ATTRIBUTE_CATEGORY_LABELS,
  COFFEE_FORMAT_LABELS,
  labelOptions,
} from '@/lib/brewquest-labels';
import { describeError } from '@/lib/describe-error';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import { Disclosure } from './brew-fields';

const MAX_ATTRIBUTES = 8;

/** Optional text fields and their longest value in the API's `CreateCustomCoffeeDto`. */
const DETAILS = [
  { name: 'origin', label: 'Origin', max: 100, placeholder: 'e.g. India' },
  { name: 'region', label: 'Region', max: 100, placeholder: 'e.g. Chikmagalur' },
  { name: 'roast', label: 'Roast', max: 50, placeholder: 'e.g. Medium' },
  { name: 'processing', label: 'Processing', max: 100, placeholder: 'e.g. Washed' },
  { name: 'variety', label: 'Variety', max: 100, placeholder: 'e.g. SLN 795' },
  { name: 'farm', label: 'Farm', max: 100, placeholder: 'e.g. Attikan Estate' },
  { name: 'altitude', label: 'Altitude', max: 50, placeholder: 'e.g. 1200 m' },
] as const;

type DetailName = (typeof DETAILS)[number]['name'];

export interface CustomCoffeeDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: (coffee: CoffeeWithAttributes) => void;
}

export function CustomCoffeeDialog({ open, onClose, onCreated }: CustomCoffeeDialogProps) {
  const formId = useId();
  const [pending, setPending] = useState(false);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissible={!pending}
      className="max-w-xl"
      title="Add a private coffee"
      description={
        <span className="flex flex-wrap items-center gap-3">
          <PrivateBadge />
          Only you can see this.
        </span>
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isLoading={pending}>
            Add coffee
          </Button>
        </>
      }
    >
      {/* Mounted only while open, so it starts empty every time. */}
      {open ? (
        <CustomCoffeeForm
          id={formId}
          pending={pending}
          onPendingChange={setPending}
          onCreated={onCreated}
        />
      ) : null}
    </Dialog>
  );
}

function CustomCoffeeForm({
  id,
  pending,
  onPendingChange,
  onCreated,
}: {
  id: string;
  pending: boolean;
  onPendingChange: (pending: boolean) => void;
  onCreated: (coffee: CoffeeWithAttributes) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [format, setFormat] = useState<CoffeeFormat | null>(null);
  const [roasterId, setRoasterId] = useState('');
  const [details, setDetails] = useState<Partial<Record<DetailName, string>>>({});
  const [attributeIds, setAttributeIds] = useState<string[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [tasteOpen, setTasteOpen] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; format?: string }>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const formatRef = useRef<HTMLDivElement>(null);

  const roasters = useApiQuery(['roasters'], (signal) => roastersApi.list({ signal }));
  const attributes = useApiQuery(tasteOpen ? ['attributes'] : null, (signal) =>
    attributesApi.list(undefined, { signal }),
  );

  const submit = async () => {
    if (pending) return;
    const found = {
      ...(name.trim() ? {} : { name: 'Give this coffee a name.' }),
      ...(format ? {} : { format: 'Choose what kind of coffee it is.' }),
    };
    setErrors(found);
    setSaveError(null);
    if (found.name) return nameRef.current?.focus();
    if (!format) return formatRef.current?.querySelector('button')?.focus();

    const input: CreateCustomCoffeeInput = { name: name.trim(), format };
    if (roasterId) input.roasterId = roasterId;
    for (const { name: field } of DETAILS) {
      const value = details[field]?.trim();
      if (value) input[field] = value;
    }
    if (attributeIds.length > 0) {
      input.attributes = attributeIds.map((attributeId) => ({ attributeId }));
    }

    onPendingChange(true);
    try {
      const coffee = await customCoffeesApi.create(input);
      toast({
        variant: 'success',
        title: 'Private coffee added',
        description: `${coffee.name} is ready to log.`,
      });
      onCreated(coffee);
    } catch (error) {
      setSaveError(
        error instanceof ApiError && error.status < 500
          ? error.message
          : describeError(error).description,
      );
    } finally {
      onPendingChange(false);
    }
  };

  const toggleAttribute = (attributeId: string) =>
    setAttributeIds((current) =>
      current.includes(attributeId)
        ? current.filter((other) => other !== attributeId)
        : [...current, attributeId],
    );
  const full = attributeIds.length >= MAX_ATTRIBUTES;
  const sectionTitle = 'text-body-md text-foreground font-medium';

  return (
    <form
      id={id}
      noValidate
      className="mt-6 space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <TextField
        ref={nameRef}
        label="Name"
        required
        maxLength={150}
        autoComplete="off"
        placeholder="What do you call it?"
        value={name}
        error={errors.name}
        onChange={(event) => {
          setName(event.target.value);
          setErrors(({ format: other }) => ({ format: other }));
        }}
      />

      <div
        ref={formatRef}
        role="group"
        aria-labelledby={`${id}-format`}
        aria-describedby={errors.format ? `${id}-format-error` : undefined}
      >
        <p id={`${id}-format`} className={`${sectionTitle} mb-3`}>
          What kind of coffee is it?
        </p>
        <div className="flex flex-wrap gap-2">
          {labelOptions(COFFEE_FORMAT_LABELS).map(({ value, label }) => (
            <AttributeChip
              key={value}
              variant="selectable"
              label={label}
              state={format === value ? 'selected' : 'idle'}
              onToggle={() => {
                setFormat(value);
                setErrors(({ name: other }) => ({ name: other }));
              }}
            />
          ))}
        </div>
        {errors.format ? (
          <p id={`${id}-format-error`} className="text-body-sm text-destructive mt-2">
            {errors.format}
          </p>
        ) : null}
      </div>

      <Select
        label="Roaster"
        hint="Optional"
        placeholder={roasters.loading ? 'Loading roasters…' : 'Not listed, or not sure'}
        description={
          roasters.error
            ? 'We couldn’t load the roasters. You can add this coffee without one.'
            : null
        }
        options={roasters.data?.map((roaster) => ({ value: roaster.id, label: roaster.name }))}
        value={roasterId}
        onChange={(event) => setRoasterId(event.target.value)}
      />

      <Disclosure
        className="border-border border-t pt-4"
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        title={<span className={sectionTitle}>Origin and roast</span>}
        description="Optional: whatever is on the pack."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          {DETAILS.map(({ name: field, label, max, placeholder }) => (
            <TextField
              key={field}
              label={label}
              maxLength={max}
              autoComplete="off"
              placeholder={placeholder}
              value={details[field] ?? ''}
              onChange={(event) =>
                setDetails((current) => ({ ...current, [field]: event.target.value }))
              }
            />
          ))}
        </div>
      </Disclosure>

      <Disclosure
        className="border-border border-y py-4"
        open={tasteOpen}
        onOpenChange={setTasteOpen}
        title={<span className={sectionTitle}>Taste</span>}
        description={
          attributeIds.length > 0
            ? `${attributeIds.length} of ${MAX_ATTRIBUTES} chosen`
            : `Optional: up to ${MAX_ATTRIBUTES}. They help shape your Coffee DNA.`
        }
      >
        {attributes.error && !attributes.data ? (
          <p className="text-body-md text-muted-foreground">
            We couldn’t load the taste list.{' '}
            <Button type="button" variant="ghost" onClick={attributes.refetch}>
              Try again
            </Button>
          </p>
        ) : !attributes.data ? (
          <p role="status" className="text-body-md text-muted-foreground">
            Loading the taste list…
          </p>
        ) : (
          <div className="space-y-5">
            {(Object.keys(ATTRIBUTE_CATEGORY_LABELS) as AttributeCategory[]).map((category) => {
              const items = attributes.data?.filter((item) => item.category === category) ?? [];
              if (items.length === 0) return null;
              return (
                <div key={category} role="group" aria-labelledby={`${id}-${category}`}>
                  <p
                    id={`${id}-${category}`}
                    className="text-label-sm text-outline mb-2.5 uppercase"
                  >
                    {ATTRIBUTE_CATEGORY_LABELS[category].label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {items.map((item) => {
                      const selected = attributeIds.includes(item.id);
                      return (
                        <AttributeChip
                          key={item.id}
                          variant="selectable"
                          label={item.name}
                          state={selected ? 'selected' : 'idle'}
                          disabled={full && !selected}
                          onToggle={() => toggleAttribute(item.id)}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Disclosure>

      {saveError ? (
        <p
          role="alert"
          className="text-body-md text-destructive border-destructive border-l-2 pl-4"
        >
          {saveError}
        </p>
      ) : null}
    </form>
  );
}
