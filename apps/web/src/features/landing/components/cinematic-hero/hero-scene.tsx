import React from 'react';
import Image from 'next/image';
import styles from './cinematic-hero.module.css';

const machine = { src: '/landing/intro/espresso_machine_no_wand.png', width: 1374, height: 1145 };
const cup = { src: '/landing/intro/coffee_cup.png', width: 1774, height: 887 };

/** Three wisps, each its own layer: staggered start, slight sideways drift. */
const wisps = [
  { d: 'M30 118 C 22 98, 38 82, 30 62 S 24 30, 32 8', delay: '0ms', drift: '6%' },
  { d: 'M22 118 C 15 100, 29 86, 22 68 S 16 42, 24 22', delay: '1400ms', drift: '-8%' },
  { d: 'M38 118 C 45 100, 32 84, 38 66 S 45 44, 36 26', delay: '2700ms', drift: '10%' },
];

/**
 * The studio scene: ambient light, espresso machine, BQ cup on the drip tray and steam — separate
 * layers so each can enter and move independently. Every layer is positioned in percentages of
 * the machine image, so the cup stays on the tray at any size.
 */
export function HeroScene() {
  return (
    <div className={styles.stage}>
      <div aria-hidden className={styles.glowFade}>
        <div className={styles.glow} data-enter />
      </div>

      <div className={styles.parallax}>
        <div className={styles.machineBox}>
          <div className={styles.machineEnter} data-enter>
            <div aria-hidden className={styles.machineShadow} />
            <Image
              src={machine.src}
              width={machine.width}
              height={machine.height}
              alt="An espresso machine with a BrewQuest latte, BQ drawn in the foam, on its drip tray"
              priority
              quality={90}
              sizes="(min-width: 1024px) 56vw, (min-width: 768px) 110vw, 175vw"
              className={styles.machineImage}
            />
          </div>

          <div className={styles.cup} data-enter>
            <div aria-hidden className={styles.cupShadow} />
            <Image
              src={cup.src}
              width={cup.width}
              height={cup.height}
              alt=""
              priority
              quality={90}
              sizes="(min-width: 1024px) 26vw, (min-width: 768px) 51vw, 81vw"
              className={styles.cupImage}
            />
          </div>

          <div aria-hidden className={styles.steam}>
            {wisps.map((wisp) => (
              <div
                key={wisp.d}
                className={styles.wisp}
                style={{ '--d': wisp.delay, '--drift': wisp.drift } as React.CSSProperties}
              >
                <svg viewBox="0 0 60 120" preserveAspectRatio="none">
                  <path d={wisp.d} />
                </svg>
              </div>
            ))}
          </div>

          <div aria-hidden className={styles.surface} data-enter />

          <p aria-hidden className={styles.caption} data-enter>
            <strong>Studio No. 01</strong>
            18 g in · 36 g out · 28 s
          </p>
        </div>
      </div>
    </div>
  );
}
