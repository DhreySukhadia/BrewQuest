'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CoffeeRowCoffee } from '@/components';
import { ApiError } from '@/lib/api-client';
import { describeError } from '@/lib/describe-error';
import {
  type BrewFormErrors,
  type BrewFormValues,
  hasRecipe,
  hasRecipeError,
  readBrewForm,
  withCoffeeFormat,
} from '../lib/brew-form';

/** State shared by the composer and the edit form: values, checks, and moving to what's wrong. */
export function useBrewForm(createInitial: () => BrewFormValues) {
  const [initial, setInitial] = useState(createInitial);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<BrewFormErrors>({});
  const [recipeOpen, setRecipeOpen] = useState(() => hasRecipe(initial));
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const formRef = useRef<HTMLFormElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  useEffect(() => {
    if (focusRequest === 0) return;
    const invalid = formRef.current?.querySelector('[aria-invalid="true"], [data-invalid]');
    const target = invalid?.matches('input') ? invalid : invalid?.querySelector('input, button');
    (target as HTMLElement | null | undefined)?.focus();
  }, [focusRequest]);

  const change = useCallback((changes: Partial<BrewFormValues>) => {
    setForm((current) => ({ ...current, ...changes }));
    // Fixing a field clears its message; the rest wait for the next save.
    setErrors((current) => {
      const next = { ...current };
      for (const name of Object.keys(changes)) {
        delete next[
          name === 'brewMinutes' || name === 'brewSeconds' ? 'brewTime' : (name as never)
        ];
      }
      return next;
    });
  }, []);

  const coffeeChosen = useCallback((coffee: CoffeeRowCoffee) => {
    setForm((current) => withCoffeeFormat(current, coffee.format));
    setErrors(({ coffee: _coffee, brewMethod, ...rest }) =>
      brewMethod && coffee.format !== 'INSTANT' ? { ...rest, brewMethod } : rest,
    );
  }, []);

  /** The values to save, or null after pointing at the first problem. */
  const check = (coffee: CoffeeRowCoffee | null) => {
    const { errors: found, details } = readBrewForm(form, initial);
    const all = coffee ? found : { coffee: 'Choose the coffee you brewed.', ...found };
    setErrors(all);
    setSaveError(null);
    if (Object.keys(all).length === 0) return details;
    if (hasRecipeError(all)) setRecipeOpen(true);
    setFocusRequest((count) => count + 1);
    return null;
  };

  /** Runs a save, keeping everything typed if it fails. Resolves to null on failure. */
  const save = async <T>(run: () => Promise<T>): Promise<T | null> => {
    setPending(true);
    try {
      return await run();
    } catch (error) {
      setSaveError(
        error instanceof ApiError && error.status === 404
          ? 'This coffee or brew log is no longer available. Choose another coffee and save again.'
          : describeError(error).description,
      );
      return null;
    } finally {
      setPending(false);
    }
  };

  const reset = () => {
    const fresh = createInitial();
    setInitial(fresh);
    setForm(fresh);
    setErrors({});
    setSaveError(null);
    setRecipeOpen(false);
  };

  return {
    initial,
    form,
    errors,
    recipeOpen,
    setRecipeOpen,
    pending,
    saveError,
    formRef,
    change,
    coffeeChosen,
    check,
    save,
    reset,
  };
}
