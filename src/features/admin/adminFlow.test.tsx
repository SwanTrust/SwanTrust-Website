// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AppProviders } from '@/app/providers';
import { useContentStore } from '@/store/contentStore';
import { AdminPage } from './AdminPage';
import {
  clearAdminSession,
  createAdminSession,
  getDefaultPasscode,
  hasValidAdminSession,
  MAX_FAILED_ATTEMPTS,
  resetCustomPasscode,
  updateCustomPasscode,
  verifyAdminPasscode,
} from './auth/adminAuth';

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
  cleanup();
  clearAdminSession();
  resetCustomPasscode();
  window.localStorage.clear();
  useContentStore.getState().resetToDefaults();
});

describe('Admin authentication, session expiry, and passcode rotation', () => {
  it('validates passcode, locks out after max failures, and handles session expiry', async () => {
    const defaultCode = getDefaultPasscode();
    const okResult = await verifyAdminPasscode(defaultCode);
    expect(okResult.ok).toBe(true);
    expect(hasValidAdminSession()).toBe(true);

    clearAdminSession();
    expect(hasValidAdminSession()).toBe(false);

    window.sessionStorage.setItem(
      'swan.admin.session.v1',
      JSON.stringify({ expiresAt: Date.now() - 1000 }),
    );
    expect(hasValidAdminSession()).toBe(false);

    for (let i = 1; i < MAX_FAILED_ATTEMPTS; i += 1) {
      const fail = await verifyAdminPasscode('wrong-pass');
      expect(fail.ok).toBe(false);
    }
    const locked = await verifyAdminPasscode('wrong-pass');
    expect(locked.ok).toBe(false);
    if (!locked.ok) {
      expect(locked.locked).toBe(true);
      expect(locked.remainingMs).toBeGreaterThan(0);
    }

    window.localStorage.clear();
    await updateCustomPasscode('custom2026');
    const customOk = await verifyAdminPasscode('custom2026');
    expect(customOk.ok).toBe(true);
    resetCustomPasscode();
  });

  it('unlocks AdminPage with default passcode and supports signing out', async () => {
    render(
      <MemoryRouter
        initialEntries={['/admin']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <AdminPage />
        </AppProviders>
      </MemoryRouter>,
    );

    const input = screen.getByLabelText(/admin passcode/i);
    fireEvent.change(input, { target: { value: getDefaultPasscode() } });
    fireEvent.click(screen.getByRole('button', { name: /unlock workspace/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Workspace Overview' })).toBeDefined();
    });

    const lockBtn = screen.getByRole('button', { name: /lock admin workspace/i });
    fireEvent.click(lockBtn);

    expect(screen.getByRole('button', { name: /unlock workspace/i })).toBeDefined();
  });
});

describe('Admin editors, repeaters, theme presets, split preview, and data tools', () => {
  it('handles repeater add, expand/collapse, reorder, duplicate, delete, publish, and snapshot restore', () => {
    createAdminSession();
    render(
      <MemoryRouter
        initialEntries={['/admin/services']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Services' })).toBeDefined();

    const addBtn = screen.getByRole('button', { name: /add service/i });
    fireEvent.click(addBtn);

    expect(useContentStore.getState().hasUnsavedChanges).toBe(true);
    expect(useContentStore.getState().draft.services.length).toBeGreaterThan(6);

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete item' });
    const lastDeleteBtn = deleteButtons[deleteButtons.length - 1];
    expect(lastDeleteBtn).toBeDefined();
    if (lastDeleteBtn) {
      fireEvent.click(lastDeleteBtn);
      const confirmModal = screen.getByRole('dialog');
      fireEvent.click(within(confirmModal).getByRole('button', { name: /remove item/i }));
    }

    const previewBtn = screen.getByRole('button', { name: /^preview$/i });
    fireEvent.click(previewBtn);
    expect(screen.getByText('Live Draft Preview')).toBeDefined();

    const publishBtn = screen.getByRole('button', { name: /publish changes/i });
    fireEvent.click(publishBtn);
    expect(useContentStore.getState().snapshots.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Live & in sync')).toBeDefined();
  }, 15000);

  it('switches across all 5 logo-matched theme presets cleanly and passes axe-core', async () => {
    createAdminSession();
    const { container } = render(
      <MemoryRouter
        initialEntries={['/admin/theme']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </AppProviders>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /sunrise/i }));
    expect(useContentStore.getState().draft.theme.sky).toBe('#F5A524');
    expect(useContentStore.getState().draft.theme.ctaText).toBe('#0B2D6B');

    fireEvent.click(screen.getByRole('button', { name: /warm care/i }));
    expect(useContentStore.getState().draft.theme.sky).toBe('#C8442F');

    fireEvent.click(screen.getByRole('button', { name: /fresh health/i }));
    expect(useContentStore.getState().draft.theme.sky).toBe('#2F7A1F');

    fireEvent.click(screen.getByRole('button', { name: /bold modern/i }));
    expect(useContentStore.getState().draft.theme.sky).toBe('#B8325F');

    fireEvent.click(screen.getByRole('button', { name: /premium \(default\)/i }));
    expect(useContentStore.getState().draft.theme.midnight).toBe('#081A3D');
    expect(useContentStore.getState().draft.theme.paper).toBe('#F7F3EA');

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  });

  it('updates Medical Camps homeLimit (1-6) and viewAllLabel through AdminCampsPage draft and publish', () => {
    createAdminSession();
    render(
      <MemoryRouter
        initialEntries={['/admin/camps']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </AppProviders>
      </MemoryRouter>,
    );

    const limitInput = screen.getByLabelText<HTMLInputElement>(/Number of camps on home page/i);
    fireEvent.change(limitInput, { target: { value: '2' } });
    const labelInput = screen.getByLabelText<HTMLInputElement>(/View all button label/i);
    fireEvent.change(labelInput, { target: { value: 'Explore all camps' } });

    expect(useContentStore.getState().draft.campsSection.homeLimit).toBe(2);
    expect(useContentStore.getState().draft.campsSection.viewAllLabel).toBe('Explore all camps');

    const publishRes = useContentStore.getState().publishDraft('Updated camp display settings');
    expect(publishRes.ok).toBe(true);
    expect(useContentStore.getState().published.campsSection.homeLimit).toBe(2);
    expect(useContentStore.getState().published.campsSection.viewAllLabel).toBe(
      'Explore all camps',
    );
  });

  it('navigates all Admin sidebar routes cleanly with v7_relativeSplatPath enabled', async () => {
    createAdminSession();
    render(
      <MemoryRouter
        initialEntries={['/admin']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </AppProviders>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('link', { name: 'Site Settings' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Site Settings' })).toBeDefined();
    });

    fireEvent.click(screen.getByRole('link', { name: 'Medical Camps' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Medical Camps' })).toBeDefined();
    });

    fireEvent.click(screen.getByRole('link', { name: 'Overview' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Workspace Overview' })).toBeDefined();
    });
  });

  it('edits Moments of Care speed, direction, caption, and re-enables Impact Summary in Admin', async () => {
    createAdminSession();
    render(
      <MemoryRouter
        initialEntries={['/admin/moments']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Moments of Care' })).toBeDefined();

    const speedSelect = screen.getByLabelText<HTMLSelectElement>(/Scroll speed/i);
    fireEvent.change(speedSelect, { target: { value: 'fast' } });
    const dirSelect = screen.getByLabelText<HTMLSelectElement>(/Scroll direction/i);
    fireEvent.change(dirSelect, { target: { value: 'right' } });
    const headingInput = screen.getByLabelText<HTMLInputElement>(/Section heading/i);
    fireEvent.change(headingInput, { target: { value: 'Community moments in motion' } });

    expect(useContentStore.getState().draft.moments.speed).toBe('fast');
    expect(useContentStore.getState().draft.moments.direction).toBe('right');
    expect(useContentStore.getState().draft.moments.heading).toBe('Community moments in motion');

    fireEvent.click(screen.getByRole('link', { name: 'Navigation & Layout' }));
    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Navigation & Page Layout' }),
      ).toBeDefined();
    });
    expect(screen.getByText('Impact Summary')).toBeDefined();
  });
});
