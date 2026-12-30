// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers';
import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import { SwanUpi } from './SwanUpi';

function setUserAgent(userAgent: string, maxTouchPoints = 0) {
  Object.defineProperty(window.navigator, 'userAgent', {
    configurable: true,
    value: userAgent,
  });
  Object.defineProperty(window.navigator, 'maxTouchPoints', {
    configurable: true,
    value: maxTouchPoints,
  });
}

function renderSwanUpi() {
  return render(
    <AppProviders>
      <SwanUpi swanUpi={DEFAULT_SITE_CONTENT.swanUpi} />
    </AppProviders>,
  );
}

beforeAll(() => {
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
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('SwanUpi public section', () => {
  it('renders heading, description, QR image, and read-only UPI ID pill with copy feedback', async () => {
    setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    vi.useFakeTimers();
    renderSwanUpi();

    expect(screen.getByRole('heading', { level: 2, name: 'Swan UPI' })).toBeDefined();
    expect(
      screen.getByText(/Your contribution helps us run free medical camps and health awareness/i),
    ).toBeDefined();

    const qrImg = screen.getByAltText('UPI QR code to donate to SWAN Trust');
    expect(qrImg.getAttribute('src')).toBe('/images/upi/swan-upi-qr.png');

    const upiTextEl = screen.getByText('swan1@indianbk');
    expect(upiTextEl.tagName).not.toBe('INPUT');
    expect(upiTextEl.tagName).not.toBe('TEXTAREA');

    const copyButton = screen.getByRole('button', { name: /Copy UPI ID swan1@indianbk/i });
    await act(async () => {
      fireEvent.click(copyButton);
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith('swan1@indianbk');
    expect(screen.getByText('UPI ID copied')).toBeDefined();
    expect(copyButton.textContent).toContain('Copied \u2713');

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(copyButton.textContent).toContain('Copy');
  });

  it('shows the open-app button without an icon on desktop and shows a toast without navigating when clicked', () => {
    setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36', 0);
    const originalLocation = window.location;
    let assignedHref = '';
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        get href() {
          return assignedHref;
        },
        set href(val: string) {
          assignedHref = val;
        },
      },
    });

    try {
      renderSwanUpi();

      const openButton = screen.getByRole('button', { name: /Open UPI App on This Device/i });
      expect(openButton.querySelector('svg')).toBeNull();
      expect(openButton.textContent).toBe('Open UPI App on This Device');
      expect(screen.getByText('If nothing opens, scan the QR or copy the UPI ID.')).toBeDefined();
      expect(screen.queryByText('Scan this QR with any UPI app on your phone.')).toBeNull();

      fireEvent.click(openButton);
      expect(assignedHref).toBe('');
      expect(
        screen.getByText(
          "UPI apps open only on phones. Please scan the QR code with your phone's UPI app.",
        ),
      ).toBeDefined();
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('opens the upi:// link directly on Android devices', () => {
    setUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/120.0.0.0 Mobile', 5);
    const originalLocation = window.location;
    let assignedHref = '';
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        get href() {
          return assignedHref;
        },
        set href(val: string) {
          assignedHref = val;
        },
      },
    });

    try {
      renderSwanUpi();
      const openButton = screen.getByRole('button', { name: /Open UPI App on This Device/i });
      expect(screen.getByText('If nothing opens, scan the QR or copy the UPI ID.')).toBeDefined();
      fireEvent.click(openButton);
      expect(assignedHref).toBe(DEFAULT_SITE_CONTENT.swanUpi.upiPaymentLink);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });

  it('opens the Choose your UPI app sheet with 4 preserved-query links on iPhone/iPad', () => {
    setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Mobile', 5);
    renderSwanUpi();

    const openButton = screen.getByRole('button', { name: /Open UPI App on This Device/i });
    fireEvent.click(openButton);

    expect(screen.getByRole('heading', { name: 'Choose your UPI app' })).toBeDefined();
    expect(screen.getByText('App not installed? Scan the QR or copy the UPI ID.')).toBeDefined();

    const baseQuery = DEFAULT_SITE_CONTENT.swanUpi.upiPaymentLink.slice(
      DEFAULT_SITE_CONTENT.swanUpi.upiPaymentLink.indexOf('?'),
    );

    expect(screen.getByRole('link', { name: 'Google Pay' }).getAttribute('href')).toBe(
      `gpay://upi/pay${baseQuery}`,
    );
    expect(screen.getByRole('link', { name: 'PhonePe' }).getAttribute('href')).toBe(
      `phonepe://pay${baseQuery}`,
    );
    expect(screen.getByRole('link', { name: 'Paytm' }).getAttribute('href')).toBe(
      `paytmmp://pay${baseQuery}`,
    );
    expect(screen.getByRole('link', { name: 'BHIM' }).getAttribute('href')).toBe(
      `bhim://upi/pay${baseQuery}`,
    );
  });
});
