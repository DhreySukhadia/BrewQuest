'use client';

import React from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { AccountDetailsSection } from './account-details-section';
import { ChangePasswordSection } from './change-password-section';
import { TastePreferencesSection } from './taste-preferences-section';

export function SettingsView() {
  return (
    <div className="mx-auto max-w-2xl space-y-10">
      <nav aria-label="Breadcrumb">
        <Link
          href="/profile"
          className="text-body-sm text-muted-foreground hover:text-foreground focus-visible:ring-ring inline-flex items-center gap-1.5 rounded-sm py-1 transition-colors focus-visible:outline-none focus-visible:ring-2"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          <span>Back to Profile</span>
        </Link>
      </nav>

      <header className="border-border border-b pb-6">
        <PageHeader
          id="settings-page-title"
          as="h1"
          size="page"
          eyebrow="Settings"
          title="Account & taste settings"
          subtitle="Keep your profile details, taste preferences, and password up to date."
        />
      </header>

      <AccountDetailsSection />
      <TastePreferencesSection />
      <ChangePasswordSection />
    </div>
  );
}
