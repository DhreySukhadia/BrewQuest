import React from 'react';
import Link from 'next/link';
import { authLinks } from '@/components/layout/site-links';
import { ArrowRight } from '../beanii-glyph';
import styles from './cinematic-hero.module.css';
import { SmoothScrollLink } from './smooth-scroll-link';

export const HERO_TITLE_ID = 'intro-title';
/** Anchor placed straight after the intro, where "Scroll to explore" lands. */
export const EXPLORE_ANCHOR_ID = 'explore';

/** Headline, supporting copy and calls to action for the cinematic intro. */
export function HeroContent() {
  return (
    <div className={styles.contentScroll}>
      <div className={styles.content}>
        <p className={styles.overline} data-enter>
          BrewQuest · The coffee studio
        </p>

        <h1 id={HERO_TITLE_ID} className={styles.title}>
          <span className={styles.line}>
            <span className={styles.lineInner} data-enter>
              Every cup has a story.
            </span>
          </span>
          <span className={styles.line}>
            <span className={`${styles.lineInner} ${styles.accent}`} data-enter>
              Discover yours.
            </span>
          </span>
        </h1>

        <p className={styles.copy} data-enter>
          Explore coffee, understand your taste, and build your own Coffee DNA.
        </p>

        <div className={styles.actions} data-enter>
          <Link href={authLinks.register.href} className={styles.cta}>
            Start your journey
            <ArrowRight className={styles.ctaArrow} />
          </Link>
          <SmoothScrollLink targetId={EXPLORE_ANCHOR_ID} className={styles.cue}>
            <span aria-hidden className={styles.cueRail} />
            Scroll to explore
          </SmoothScrollLink>
        </div>
      </div>
    </div>
  );
}
