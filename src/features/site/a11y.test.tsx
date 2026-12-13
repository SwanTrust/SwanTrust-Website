// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AppProviders } from '@/app/providers';
import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import { AdminPage } from '@/features/admin/AdminPage';
import { setUnlockedGitHubKeyForTest } from '@/features/admin/auth/keyVault';
import { useContentStore } from '@/store/contentStore';
import { WhatsAppEnquiryForm } from './Contact/WhatsAppEnquiryForm';
import { SitePage } from './SitePage';

beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }),
    });
  }

  if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class IntersectionObserver {
      observe() {
        return undefined;
      }
      unobserve() {
        return undefined;
      }
      disconnect() {
        return undefined;
      }
      takeRecords() {
        return [];
      }
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds: ReadonlyArray<number> = [];
    };
  }
});

afterEach(() => {
  setUnlockedGitHubKeyForTest(null);
  useContentStore.getState().resetToDefaults();
  cleanup();
});

describe('Accessibility (axe-core) & semantic checks', () => {
  it('passes axe-core on the full public SitePage with zero violations', async () => {
    const { container } = render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProviders>
          <SitePage />
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: /skip to main content/i })).toBeDefined();
    expect(screen.getByRole('heading', { level: 1 })).toBeDefined();
    expect(container.textContent).not.toContain('Sample');

    const results = await axe.run(container, {
      rules: {
        // jsdom does not compute visual CSS cascade contrast; contrast is verified mathematically in ColorField/tokens.
        'color-contrast': { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  }, 15000);

  it('announces inline errors, moves focus to first invalid field, and passes axe-core on enquiry form', async () => {
    const { container } = render(
      <AppProviders>
        <WhatsAppEnquiryForm
          contact={DEFAULT_SITE_CONTENT.contact}
          whatsappNumber={DEFAULT_SITE_CONTENT.settings.whatsappNumber}
          fallbackPhone={DEFAULT_SITE_CONTENT.settings.phone}
        />
      </AppProviders>,
    );

    const submitBtn = screen.getByRole('button', {
      name: DEFAULT_SITE_CONTENT.contact.formSubmitLabel,
    });
    fireEvent.click(submitBtn);

    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(3);
    const nameInput = screen.getByLabelText(/full name/i);
    expect(document.activeElement).toBe(nameInput);

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  }, 15000);

  it('passes axe-core on the authenticated Admin console and surfaces sample consent warning', async () => {
    setUnlockedGitHubKeyForTest('github_pat_test_token');
    useContentStore.getState().updateDraft((cur) => ({
      ...cur,
      testimonials: [
        {
          id: 'sample-consent-test',
          quote: 'Sample community feedback.',
          attribution: 'Villager',
          context: 'Sample test camp',
          isSample: true,
          consentNote: 'Needs consent.',
        },
        ...cur.testimonials,
      ],
    }));
    const { container } = render(
      <MemoryRouter
        initialEntries={['/admin']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <AdminPage />
        </AppProviders>
      </MemoryRouter>,
    );

    expect(container.textContent).toContain('sample testimonial(s) require recorded consent');

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  }, 15000);
});
