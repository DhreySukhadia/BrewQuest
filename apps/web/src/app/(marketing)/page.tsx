import type { Metadata } from 'next';
import {
  BeaniiSection,
  BrewJournalSection,
  CinematicHero,
  CoffeeDiscoverySection,
  CoffeeDnaSection,
  CoffeePassportTeaser,
  CoffeePersonasSection,
  LandingCta,
  LandingHero,
  PhilosophySection,
} from '@/features/landing/components';

export const metadata: Metadata = {
  title: 'BrewQuest — Your next great coffee starts with curiosity',
  description:
    'BrewQuest learns your taste, remembers your brews, and helps you discover coffee in a more personal way.',
};

export default function LandingPage() {
  return (
    <>
      <CinematicHero />
      <LandingHero />
      <PhilosophySection />
      <CoffeeDnaSection />
      <CoffeeDiscoverySection />
      <BrewJournalSection />
      <BeaniiSection />
      <CoffeePersonasSection />
      <CoffeePassportTeaser />
      <LandingCta />
    </>
  );
}
