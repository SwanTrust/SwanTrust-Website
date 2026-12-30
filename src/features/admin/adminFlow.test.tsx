// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppProviders } from '@/app/providers';
import { useContentStore } from '@/store/contentStore';
import { AdminPage } from './AdminPage';
import {
  clearPinLockout,
  setUnlockedGitHubKeyForTest,
  setVaultStorageForTest,
  setupDeviceKey,
  type StoredEncryptedKeyRecord,
} from './auth/keyVault';

let memoryVaultRecord: StoredEncryptedKeyRecord | undefined;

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

beforeEach(() => {
  memoryVaultRecord = undefined;
  setVaultStorageForTest({
    read: () => Promise.resolve(memoryVaultRecord),
    write: (rec) => {
      memoryVaultRecord = rec;
      return Promise.resolve();
    },
    remove: () => {
      memoryVaultRecord = undefined;
      return Promise.resolve();
    },
  });
});

afterEach(() => {
  cleanup();
  setUnlockedGitHubKeyForTest(null);
  clearPinLockout();
  setVaultStorageForTest(null);
  window.localStorage.clear();
  useContentStore.getState().resetToDefaults();
});

describe('Admin device setup, PIN unlock, and locking', () => {
  it('shows device setup when no key exists and unlocks with PIN once set up', async () => {
    const firstRender = render(
      <MemoryRouter
        initialEntries={['/admin']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <AdminPage />
        </AppProviders>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: /Set up this device for publishing/i }),
      ).toBeDefined();
    });
    firstRender.unmount();

    await setupDeviceKey({
      label: 'Test laptop',
      token: 'github_pat_test_secret_1234',
      pin: '123456',
      expiresAt: null,
    });
    setUnlockedGitHubKeyForTest(null);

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

    const pinInput = await screen.findByLabelText(/admin pin/i);
    fireEvent.change(pinInput, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: /unlock workspace/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Workspace Overview' })).toBeDefined();
    });

    const lockBtn = screen.getByRole('button', { name: /lock admin workspace/i });
    fireEvent.click(lockBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /unlock workspace/i })).toBeDefined();
    });
  });
});

describe('Admin editors, repeaters, theme presets, split preview, and publishing pages', () => {
  it('handles repeater add, delete, preview, and publish modal trigger', async () => {
    setUnlockedGitHubKeyForTest('github_pat_test_token');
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
    const noteInput = await screen.findByLabelText(/what changed\?/i);
    noteInput.focus();
    fireEvent.change(noteInput, { target: { value: 'Added July camp details' } });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect((noteInput as HTMLInputElement).value).toBe('Added July camp details');
    expect(document.activeElement).toBe(noteInput);
  }, 15000);

  it('switches across all 5 logo-matched theme presets cleanly and passes axe-core', async () => {
    setUnlockedGitHubKeyForTest('github_pat_test_token');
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

  it('updates Medical Camps homeLimit (1-6) and viewAllLabel in draft', () => {
    setUnlockedGitHubKeyForTest('github_pat_test_token');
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
  });

  it('navigates Admin sidebar routes including Publishing Access and Data Tools', async () => {
    setUnlockedGitHubKeyForTest('github_pat_test_token');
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

    fireEvent.click(screen.getByRole('link', { name: 'Publishing Access' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Publishing Access' })).toBeDefined();
    });

    fireEvent.click(screen.getByRole('link', { name: 'Data Tools' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'Data Tools' })).toBeDefined();
    });
  });

  it('edits Moments of Care speed, direction, caption, and re-enables Impact Summary in Admin', async () => {
    setUnlockedGitHubKeyForTest('github_pat_test_token');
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

  it('edits Swan UPI fields, validates UPI ID and payment link, and rebuilds payment link', () => {
    setUnlockedGitHubKeyForTest('github_pat_test_token');
    render(
      <MemoryRouter
        initialEntries={['/admin/swan-upi']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </AppProviders>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Swan UPI' })).toBeDefined();
    expect(
      screen.getByText(/After changing the UPI ID or QR image, test it with a .*1 payment/i),
    ).toBeDefined();

    // Advanced section starts collapsed
    expect(screen.queryByLabelText(/UPI payment link/i)).toBeNull();

    const upiInput = screen.getByLabelText<HTMLInputElement>(/UPI ID/i);
    fireEvent.change(upiInput, { target: { value: 'bad-upi' } });
    expect(screen.getByText(/Enter a valid UPI ID in the format name@bank/i)).toBeDefined();

    fireEvent.change(upiInput, { target: { value: 'newtrust@sbi' } });
    const payeeInput = screen.getByLabelText<HTMLInputElement>(/Payee name/i);
    fireEvent.change(payeeInput, { target: { value: 'SWAN Trust' } });

    const rebuildBtn = screen.getByRole('button', { name: /Rebuild payment link from UPI ID/i });
    fireEvent.click(rebuildBtn);
    expect(useContentStore.getState().draft.swanUpi.upiPaymentLink).toBe(
      'upi://pay?pa=newtrust%40sbi&pn=SWAN%20Trust&cu=INR',
    );

    const toggleAdvancedBtn = screen.getByRole('button', { name: /Show Advanced/i });
    fireEvent.click(toggleAdvancedBtn);
    expect(
      screen.getByText(
        /The link inside the bank QR code\. Change it only if the bank gives you a new QR\./i,
      ),
    ).toBeDefined();

    const linkArea = screen.getByLabelText<HTMLTextAreaElement>(/UPI payment link/i);
    fireEvent.change(linkArea, { target: { value: 'https://invalid.example.com' } });
    expect(screen.getByText(/Payment link must start with "upi:\/\/pay\?"/i)).toBeDefined();
  });
});
