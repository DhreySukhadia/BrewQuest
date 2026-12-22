import type { Metadata } from 'next';
import React from 'react';
import Image from 'next/image';
import { AuthSteps } from '@/features/auth/components/auth-steps';
import styles from '@/features/auth/components/auth-motion.module.css';
import { RegisterForm } from '@/features/auth/components/register-form';
import { SectionIntro } from '@/features/landing/components/section-intro';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Create your account | BrewQuest',
};

const delay = (ms: number) => ({ '--rise-delay': `${ms}ms` }) as React.CSSProperties;

export default function RegisterPage() {
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 px-5 md:px-12 lg:grid-cols-12 lg:gap-x-8">
      {/*
        Editorial photograph. Phones: a band under the navbar with a soft curved base.
        Desktop: a tall plate that bleeds to the left edge of the window, with one large curve.
      */}
      <figure
        className={cn(
          styles.rise,
          'relative -mx-5 h-52 overflow-hidden rounded-b-[2.5rem] sm:h-64 md:-mx-12 md:h-72',
          'lg:col-span-5 lg:mx-0 lg:ml-[calc(-1*max(3rem,(100vw_-_80rem)/2_+_3rem))] lg:h-auto lg:min-h-[44rem] lg:rounded-b-none lg:rounded-r-[2.5rem] lg:rounded-tr-[10rem]',
        )}
      >
        <Image
          src="/landing/passport-travel-journal.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover object-[42%_50%]"
        />
        <div
          aria-hidden
          className="from-primary-container/90 via-primary-container/30 lg:via-primary-container/20 absolute inset-0 bg-gradient-to-t to-transparent"
        />
        <figcaption className="absolute inset-x-0 bottom-0 hidden p-10 lg:block xl:p-12">
          <blockquote className="font-display text-headline-sm text-primary-foreground max-w-sm font-normal italic">
            &ldquo;Extraction is the subtle translation of soil, rainfall and thermal energy into
            sensory memory.&rdquo;
          </blockquote>
          <p className="text-body-sm text-primary-foreground/70 mt-4">
            From the BrewQuest field notes
          </p>
        </figcaption>
      </figure>

      {/* Introduction and form, open on the page. */}
      <div className="pb-20 pt-10 sm:pt-12 lg:col-span-6 lg:col-start-7 lg:py-20">
        <div className={styles.rise} style={delay(80)}>
          <AuthSteps current={1} />
        </div>
        <div className={styles.rise} style={delay(160)}>
          <SectionIntro
            as="h1"
            id="register-title"
            overline="Atelier registry"
            title={
              <>
                Start your coffee <em className="italic">journey.</em>
              </>
            }
            lede="BrewQuest learns your taste one cup at a time. Record your brews, notice what you enjoy, and build a coffee profile shaped around your palate."
            className="mt-12"
          />
        </div>
        <div className={cn(styles.rise, 'mt-10 max-w-md')} style={delay(260)}>
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
