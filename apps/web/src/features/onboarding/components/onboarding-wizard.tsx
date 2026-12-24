'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Button, ErrorState, LoadingState, useToast } from '@/components';
import { attributesApi, coffeeDnaApi, recommendationsApi } from '@/lib/api';
import type {
  CoffeeDnaResponse,
  ExperienceTier,
  RecommendationsResponse,
} from '@/lib/api/types';
import { describeError } from '@/lib/describe-error';
import { useApiQuery } from '@/lib/hooks/use-api-query';
import {
  MAX_TASTE_SELECTION,
  ONBOARDING_STEPS,
  type OnboardingStepNumber,
} from '../lib/onboarding-constants';
import { AttributePreferenceStep } from './attribute-preference-step';
import { DnaRevealStep } from './dna-reveal-step';
import { PersonaStep } from './persona-step';

export function OnboardingWizard() {
  const { toast } = useToast();

  const attributesResult = useApiQuery(
    ['attributes', 'list'],
    (signal) => attributesApi.list(undefined, { signal }),
  );

  const dnaResult = useApiQuery(
    ['coffee-dna', 'current'],
    (signal) => coffeeDnaApi.get({ signal }),
  );

  const initializedRef = useRef(false);

  const [step, setStep] = useState<OnboardingStepNumber>(1);
  const [experienceTier, setExperienceTier] = useState<ExperienceTier>('BEGINNER');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [dislikedIds, setDislikedIds] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<Error | null>(null);
  const [revealedDna, setRevealedDna] = useState<CoffeeDnaResponse | null>(null);
  const [revealedRecs, setRevealedRecs] = useState<RecommendationsResponse | null>(null);

  useEffect(() => {
    if (initializedRef.current || !dnaResult.data) return;

    const initialLikes = Array.from(new Set(dnaResult.data.likedAttributeIds)).slice(
      0,
      MAX_TASTE_SELECTION,
    );
    const likedSet = new Set(initialLikes);
    const initialDislikes = Array.from(new Set(dnaResult.data.dislikedAttributeIds))
      .filter((id) => !likedSet.has(id))
      .slice(0, MAX_TASTE_SELECTION);

    setExperienceTier(dnaResult.data.persona);
    setLikedIds(initialLikes);
    setDislikedIds(initialDislikes);
    initializedRef.current = true;
  }, [dnaResult.data]);

  const scrollToTop = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const goToStep = useCallback(
    (nextStep: OnboardingStepNumber) => {
      setSubmitError(null);
      setStep(nextStep);
      scrollToTop();
    },
    [scrollToTop],
  );

  const handleToggleLike = useCallback((attributeId: string) => {
    setLikedIds((prev) => {
      if (prev.includes(attributeId)) {
        return prev.filter((id) => id !== attributeId);
      }
      if (prev.length >= MAX_TASTE_SELECTION) {
        return prev;
      }
      return [...prev, attributeId];
    });
    // Ensure zero overlap if an attribute was previously in dislikes
    setDislikedIds((prev) => prev.filter((id) => id !== attributeId));
  }, []);

  const handleToggleDislike = useCallback(
    (attributeId: string) => {
      if (likedIds.includes(attributeId)) {
        return;
      }
      setDislikedIds((prev) => {
        if (prev.includes(attributeId)) {
          return prev.filter((id) => id !== attributeId);
        }
        if (prev.length >= MAX_TASTE_SELECTION) {
          return prev;
        }
        return [...prev, attributeId];
      });
    },
    [likedIds],
  );

  const handleSubmitPreferences = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    const likedSet = new Set(likedIds);
    const cleanLikes = likedIds.slice(0, MAX_TASTE_SELECTION);
    const cleanDislikes = dislikedIds
      .filter((id) => !likedSet.has(id))
      .slice(0, MAX_TASTE_SELECTION);

    try {
      const updatedDna = await coffeeDnaApi.updatePreferences({
        experienceTier,
        likedAttributeIds: cleanLikes,
        dislikedAttributeIds: cleanDislikes,
      });

      let recs: RecommendationsResponse | null = null;
      try {
        recs = await recommendationsApi.get(3);
      } catch {
        // Preferences were saved even if initial recommendation fetch fails transiently
        recs = null;
      }

      setRevealedDna(updatedDna);
      setRevealedRecs(recs);
      setStep(4);
      scrollToTop();
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Could not save preferences');
      setSubmitError(err);
      toast({
        variant: 'error',
        title: 'Could not save your Coffee DNA',
        description: describeError(error).description,
      });
    } finally {
      setSubmitting(false);
    }
  }, [dislikedIds, experienceTier, likedIds, scrollToTop, submitting, toast]);

  const currentStepMeta = useMemo(
    () => ONBOARDING_STEPS.find((item) => item.step === step) ?? ONBOARDING_STEPS[0],
    [step],
  );

  const initialLoading =
    (attributesResult.loading && !attributesResult.data) ||
    (dnaResult.loading && !dnaResult.data);

  const initialError = attributesResult.error ?? dnaResult.error;

  if (initialLoading) {
    return (
      <div className="mx-auto max-w-3xl">
        <LoadingState variant="detail" label="Preparing your taste onboarding" />
      </div>
    );
  }

  if (initialError && (!attributesResult.data || !dnaResult.data)) {
    return (
      <div className="mx-auto max-w-3xl">
        <ErrorState
          as="h1"
          error={initialError}
          onRetry={() => {
            attributesResult.refetch();
            dnaResult.refetch();
          }}
          retrying={attributesResult.loading || dnaResult.loading}
          title="Could not load taste onboarding"
        />
      </div>
    );
  }

  const attributes = attributesResult.data ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Progress bar & Skip action */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-label-sm text-accent uppercase">
              Step {currentStepMeta.step} of {ONBOARDING_STEPS.length}
            </span>
            <span aria-hidden className="text-border">
              /
            </span>
            <span className="text-body-sm text-muted-foreground">{currentStepMeta.label}</span>
          </div>

          {step < 4 ? (
            <Link
              href="/dashboard"
              className="text-body-sm text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm py-1 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2"
            >
              Skip for now
            </Link>
          ) : null}
        </div>

        <div
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-label={`Onboarding progress: step ${step} of 4`}
          className="grid grid-cols-4 gap-2"
        >
          {ONBOARDING_STEPS.map((item) => (
            <span
              key={item.step}
              className={`h-1 rounded-full transition-colors duration-200 ${
                item.step <= step ? 'bg-primary-container' : 'bg-border'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Step Content */}
      {step === 1 ? (
        <PersonaStep value={experienceTier} onChange={setExperienceTier} />
      ) : null}

      {step === 2 ? (
        <AttributePreferenceStep
          mode="likes"
          attributes={attributes}
          selectedIds={likedIds}
          onToggle={handleToggleLike}
          onClear={() => setLikedIds([])}
        />
      ) : null}

      {step === 3 ? (
        <AttributePreferenceStep
          mode="dislikes"
          attributes={attributes}
          selectedIds={dislikedIds}
          lockedIds={likedIds}
          onToggle={handleToggleDislike}
          onClear={() => setDislikedIds([])}
          error={submitError}
          onRetrySubmit={handleSubmitPreferences}
          submitting={submitting}
        />
      ) : null}

      {step === 4 && revealedDna ? (
        <DnaRevealStep
          dna={revealedDna}
          recommendations={revealedRecs}
          attributes={attributes}
          onEditAnswers={() => goToStep(1)}
        />
      ) : null}

      {/* Mobile-sticky Back / Continue navigation bar for Steps 1–3 */}
      {step < 4 ? (
        <div className="border-border bg-background/95 sticky bottom-0 z-20 flex items-center justify-between gap-3 border-t py-3.5 backdrop-blur-sm md:static md:bg-transparent md:pt-6 md:pb-0 md:backdrop-blur-none">
          <div>
            {step > 1 ? (
              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={submitting}
                onClick={() => goToStep((step - 1) as OnboardingStepNumber)}
              >
                Back
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            {step === 1 || step === 2 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => goToStep((step + 1) as OnboardingStepNumber)}
              >
                Continue
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                isLoading={submitting}
                onClick={handleSubmitPreferences}
              >
                Reveal my Coffee DNA
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
