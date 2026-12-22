import React from 'react';
import { brandDisplayFont, brandSansFont } from '@/lib/brand-fonts';
import { cn } from '@/lib/utils';
import { HeroController } from './hero-controller';
import { HeroScene } from './hero-scene';
import { EXPLORE_ANCHOR_ID, HERO_TITLE_ID, HeroContent } from './hero-content';
import styles from './cinematic-hero.module.css';

/**
 * Cinematic landing intro: the espresso machine and BQ latte as a lit studio scene, with a directed
 * entrance that starts once the startup animation has uncovered the page.
 */
export function CinematicHero() {
  return (
    <>
      <HeroController
        labelledBy={HERO_TITLE_ID}
        className={cn(brandDisplayFont.variable, brandSansFont.variable, styles.hero)}
      >
        <div className={styles.inner}>
          <HeroContent />
          <HeroScene />
        </div>
      </HeroController>
      {/* "Scroll to explore" target. Focusable (not tabbable) so keyboard users continue from
          here after the glide; scroll-margin keeps the no-JS jump clear of the sticky navbar. */}
      <span id={EXPLORE_ANCHOR_ID} tabIndex={-1} className="block scroll-mt-20 outline-none" />
    </>
  );
}
