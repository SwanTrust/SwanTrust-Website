// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/providers';
import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import { useContentStore } from '@/store/contentStore';
import { useEnquiryStore } from '@/store/enquiryStore';
import { NotFoundPage } from './NotFoundPage';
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

  Object.defineProperty(window, 'scrollTo', {
    writable: true,
    value: () => undefined,
  });
});

afterEach(() => {
  cleanup();
  useContentStore.getState().resetToDefaults();
  useEnquiryStore.getState().clearPrefill();
});

describe('Public Site Content Store, Theme, Section Order & Interactions', () => {
  it('reflects published admin edits, theme CSS variables, hidden sections, and sectionOrder on SitePage', () => {
    const store = useContentStore.getState();

    store.updateDraft((cur) => ({
      ...cur,
      hero: {
        ...cur.hero,
        headline: 'SWAN Community Health Initiative Vijayawada',
      },
      theme: {
        ...cur.theme,
        navy: '#123C69',
        leaf: '#3B7D4E',
        headingFont: 'serif',
      },
      sections: cur.sections.map((sec) =>
        sec.id === 'outreach' ? { ...sec, visible: false } : sec,
      ),
      sectionOrder: [
        'hero',
        'camps',
        'stats',
        'about',
        'founders',
        'services',
        'outreach',
        'testimonials',
        'gallery',
        'getInvolved',
        'contact',
      ],
    }));

    useContentStore.getState().applyPublishedContent(useContentStore.getState().draft);

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProviders>
          <SitePage />
        </AppProviders>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'SWAN Community Health Initiative Vijayawada',
      }),
    ).toBeDefined();

    const rootStyle = document.documentElement.style;
    expect(rootStyle.getPropertyValue('--color-navy')).toBe('#123C69');
    expect(rootStyle.getPropertyValue('--color-leaf')).toBe('#3B7D4E');
    expect(rootStyle.getPropertyValue('--font-display')).toContain('Georgia');

    expect(document.getElementById('outreach')).toBeNull();

    const campsEl = document.getElementById('camps');
    const aboutEl = document.getElementById('about');
    expect(campsEl).not.toBeNull();
    expect(aboutEl).not.toBeNull();
    if (campsEl && aboutEl) {
      expect(
        Boolean(campsEl.compareDocumentPosition(aboutEl) & Node.DOCUMENT_POSITION_FOLLOWING),
      ).toBe(true);
    }

    const footerEl = document.querySelector('footer');
    expect(footerEl).not.toBeNull();
    if (footerEl) {
      expect(within(footerEl).getByText(/Phone:\s*79959 79999/i)).toBeDefined();
      expect(within(footerEl).queryByText(/WhatsApp:/i)).toBeNull();
    }
    expect(DEFAULT_SITE_CONTENT.settings.whatsappNumber).toBe('917995979999');
  });

  it('prefills and clears the WhatsApp enquiry query from Get Involved buttons', () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProviders>
          <SitePage />
        </AppProviders>
      </MemoryRouter>,
    );

    const firstWay = DEFAULT_SITE_CONTENT.getInvolved.ways[0];
    expect(firstWay).toBeDefined();
    if (!firstWay) return;

    const getInvolvedSection = document.getElementById('getInvolved');
    expect(getInvolvedSection).not.toBeNull();
    if (!getInvolvedSection) return;

    const actionButton = within(getInvolvedSection).getByRole('button', {
      name: firstWay.actionLabel,
    });
    fireEvent.click(actionButton);

    const queryBox = screen.getByLabelText<HTMLTextAreaElement>(/query/i);
    expect(queryBox.value).toBe(firstWay.whatsappPrefill);
    expect(screen.getByText(/Enquiry pre-filled for/i)).toBeDefined();

    const clearBtn = screen.getByRole('button', { name: 'Clear' });
    fireEvent.click(clearBtn);
    expect(queryBox.value).toBe('');
  });

  it('opens the Camp Story modal with full details and closes cleanly', () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProviders>
          <SitePage />
        </AppProviders>
      </MemoryRouter>,
    );

    const storyButtons = screen.getAllByRole('button', {
      name: DEFAULT_SITE_CONTENT.campsSection.readStoryLabel,
    });
    const firstBtn = storyButtons[0];
    expect(firstBtn).toBeDefined();
    if (!firstBtn) return;

    fireEvent.click(firstBtn);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeDefined();
    expect(within(dialog).getByText('Services provided')).toBeDefined();

    const closeBtn = within(dialog).getByRole('button', { name: 'Close dialog' });
    fireEvent.click(closeBtn);
  });

  it('rotates Community Voices testimonials every 7 seconds and pauses on hover', () => {
    vi.useFakeTimers();
    try {
      render(
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AppProviders>
            <SitePage />
          </AppProviders>
        </MemoryRouter>,
      );

      const section = document.getElementById('testimonials');
      expect(section).not.toBeNull();
      if (!section) return;

      const firstItem = DEFAULT_SITE_CONTENT.testimonials[0];
      const secondItem = DEFAULT_SITE_CONTENT.testimonials[1];
      expect(firstItem).toBeDefined();
      expect(secondItem).toBeDefined();
      if (!firstItem || !secondItem) return;

      expect(within(section).getByText(firstItem.attribution)).toBeDefined();

      act(() => {
        vi.advanceTimersByTime(7000);
      });
      expect(within(section).getByText(secondItem.attribution)).toBeDefined();

      const carousel = within(section).getByRole('region', { name: /slides/i });
      fireEvent.mouseEnter(carousel);
      expect(within(section).getByText('Paused')).toBeDefined();

      act(() => {
        vi.advanceTimersByTime(7000);
      });
      expect(within(section).getByText(secondItem.attribution)).toBeDefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('caps home timeline by published camp count (0, 2, 3, 4, 10) and updates button visibility', () => {
    const baseCamp = DEFAULT_SITE_CONTENT.camps[0];
    if (!baseCamp) return;

    const makeCamps = (count: number) =>
      Array.from({ length: count }, (_, idx) => ({
        ...baseCamp,
        id: `test-camp-${String(idx + 1)}`,
        title: `Camp Title ${String(idx + 1)}`,
        venue: `Village Venue ${String(idx + 1)}`,
        location: `Village ${String(idx + 1)}`,
        isoDate:
          idx === count - 1 && count > 2
            ? null
            : `202${idx < 5 ? '6' : '5'}-0${String((idx % 9) + 1)}-10`,
        dateDisplay:
          idx === count - 1 && count > 2 ? 'To be announced' : `10 Month ${String(idx + 1)}`,
        status: idx === count - 1 && count > 2 ? ('tba' as const) : ('completed' as const),
        published: true,
      }));

    for (const total of [0, 2, 3, 4, 10]) {
      useContentStore.getState().updateDraft((cur) => ({
        ...cur,
        camps: makeCamps(total),
      }));
      useContentStore.getState().applyPublishedContent(useContentStore.getState().draft);

      const { unmount } = render(
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <AppProviders>
            <SitePage />
          </AppProviders>
        </MemoryRouter>,
      );

      const section = document.getElementById('camps');
      expect(section).not.toBeNull();
      if (section) {
        const homeArticles = section.querySelectorAll('article');
        expect(homeArticles).toHaveLength(Math.min(3, total));
        const viewAllBtn = within(section).queryByRole('button', {
          name: /View all camps/i,
        });
        if (total <= 3) {
          expect(viewAllBtn).toBeNull();
        } else {
          expect(viewAllBtn).not.toBeNull();
          expect(viewAllBtn?.textContent).toContain(`(${String(total)})`);
        }
      }
      unmount();
    }
  });

  it('opens AllCampsSheet overlay, filters, nests CampStoryModal, and closes via button, ESC, backdrop, swipe, and back button', async () => {
    const seed = DEFAULT_SITE_CONTENT.camps[0];
    if (!seed) return;

    const camps = [
      {
        ...seed,
        id: 'c-2026-new',
        title: 'Latest Manthena Camp',
        venue: 'Manthena Primary School',
        location: 'Manthena',
        isoDate: '2026-08-15',
        dateDisplay: '15 August 2026',
        status: 'completed' as const,
        photos: [],
      },
      {
        ...seed,
        id: 'c-2026-mid',
        title: 'Thadigadapa Camp',
        venue: 'Kodhanda Ramalayam',
        location: 'Thadigadapa',
        isoDate: '2026-06-21',
        dateDisplay: '21 June 2026',
        status: 'completed' as const,
        photos: [],
      },
      {
        ...seed,
        id: 'c-2025-old',
        title: 'Poranki Camp',
        venue: 'Poranki High School',
        location: 'Poranki',
        isoDate: '2025-11-10',
        dateDisplay: '10 November 2025',
        status: 'completed' as const,
        photos: [],
      },
      {
        ...seed,
        id: 'c-tba',
        title: 'Penamaluru Upcoming Camp',
        venue: 'ZPHS Penamaluru',
        location: 'Penamaluru',
        isoDate: null,
        dateDisplay: 'To be announced',
        status: 'tba' as const,
        photos: [],
      },
    ];

    useContentStore.getState().updateDraft((cur) => ({
      ...cur,
      camps,
    }));
    useContentStore.getState().applyPublishedContent(useContentStore.getState().draft);

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProviders>
          <SitePage />
        </AppProviders>
      </MemoryRouter>,
    );

    const viewAllBtn = screen.getByRole('button', { name: /View all camps \(4\)/i });

    // 1. Open and filter + search + empty state
    fireEvent.click(viewAllBtn);
    const sheet = screen.getByRole('dialog', { name: /All medical camps/i });
    expect(sheet).toBeDefined();

    const filterGroup = within(sheet).getByRole('group', { name: /Filter camps by year/i });
    fireEvent.click(within(filterGroup).getByRole('button', { name: /2025/i }));
    expect(within(sheet).getByRole('heading', { name: 'Poranki High School' })).toBeDefined();
    expect(within(sheet).queryByRole('heading', { name: 'Manthena Primary School' })).toBeNull();

    fireEvent.click(within(filterGroup).getByRole('button', { name: /To be announced/i }));
    expect(within(sheet).getByRole('heading', { name: 'ZPHS Penamaluru' })).toBeDefined();

    fireEvent.click(within(filterGroup).getByRole('button', { name: /All camps/i }));
    const searchInput = within(sheet).getByRole('searchbox', {
      name: /Search camps by village or venue/i,
    });
    fireEvent.change(searchInput, { target: { value: 'NoSuchVillage' } });
    expect(within(sheet).getByText('No camps match your search')).toBeDefined();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Clear filters' }));
    expect(within(sheet).getByRole('heading', { name: 'Manthena Primary School' })).toBeDefined();

    // 2. Open nested CampStoryModal on top; ESC closes ONLY the story modal
    fireEvent.click(within(sheet).getByRole('button', { name: /Poranki High School/i }));
    const dialogs = screen.getAllByRole('dialog');
    expect(dialogs).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Poranki Camp' })).toBeDefined();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('heading', { name: 'Poranki Camp' })).toBeNull();
    expect(screen.getByRole('dialog', { name: /All medical camps/i })).toBeDefined();

    // 3. Close sheet via ESC (focus returns to View all button) -> re-open -> close via Close button -> close via backdrop
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(
      () => expect(screen.queryByRole('dialog', { name: /All medical camps/i })).toBeNull(),
      { timeout: 2000 },
    );
    expect(document.activeElement).toBe(viewAllBtn);

    fireEvent.click(viewAllBtn);
    const sheetCloseTest = screen.getByRole('dialog', { name: /All medical camps/i });
    fireEvent.click(
      within(sheetCloseTest).getByRole('button', { name: /Close all medical camps/i }),
    );
    await waitFor(
      () => expect(screen.queryByRole('dialog', { name: /All medical camps/i })).toBeNull(),
      { timeout: 2000 },
    );

    fireEvent.click(viewAllBtn);
    const sheet2 = screen.getByRole('dialog', { name: /All medical camps/i });
    if (sheet2.parentElement) {
      fireEvent.click(sheet2.parentElement);
    }
    await waitFor(
      () => expect(screen.queryByRole('dialog', { name: /All medical camps/i })).toBeNull(),
      { timeout: 2000 },
    );

    // 4. Re-open -> close via touch swipe down
    fireEvent.click(viewAllBtn);
    const sheet3 = screen.getByRole('dialog', { name: /All medical camps/i });
    fireEvent.touchStart(sheet3, { touches: [{ clientY: 100 }] });
    fireEvent.touchMove(sheet3, { touches: [{ clientY: 260 }] });
    fireEvent.touchEnd(sheet3, { changedTouches: [{ clientY: 260 }] });
    await waitFor(
      () => expect(screen.queryByRole('dialog', { name: /All medical camps/i })).toBeNull(),
      { timeout: 2000 },
    );

    // 5. Re-open -> open nested story -> Browser/phone Back button closes nested modal first, then sheet
    fireEvent.click(viewAllBtn);
    const sheet4 = screen.getByRole('dialog', { name: /All medical camps/i });
    fireEvent.click(within(sheet4).getByRole('button', { name: /Kodhanda Ramalayam/i }));
    expect(screen.getByRole('heading', { name: 'Thadigadapa Camp' })).toBeDefined();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.queryByRole('heading', { name: 'Thadigadapa Camp' })).toBeNull();
    expect(screen.getByRole('dialog', { name: /All medical camps/i })).toBeDefined();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await waitFor(
      () => expect(screen.queryByRole('dialog', { name: /All medical camps/i })).toBeNull(),
      { timeout: 2000 },
    );
  }, 15000);

  it('hides stats by default, shows CountUp final numbers immediately when re-enabled under reduced motion, and resolves unknown routes to NotFoundPage', () => {
    const { unmount } = render(
      <MemoryRouter
        initialEntries={['/']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <MotionConfig reducedMotion="always">
            <Routes>
              <Route path="/" element={<SitePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </MotionConfig>
        </AppProviders>
      </MemoryRouter>,
    );

    expect(document.getElementById('stats')).toBeNull();
    expect(document.getElementById('moments')).not.toBeNull();
    unmount();

    useContentStore.getState().updateDraft((cur) => ({
      ...cur,
      sectionOrder: [...cur.sectionOrder, 'stats'],
      sections: cur.sections.map((sec) => (sec.id === 'stats' ? { ...sec, visible: true } : sec)),
    }));
    useContentStore.getState().applyPublishedContent(useContentStore.getState().draft);

    const secondRender = render(
      <MemoryRouter
        initialEntries={['/']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <MotionConfig reducedMotion="always">
            <Routes>
              <Route path="/" element={<SitePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </MotionConfig>
        </AppProviders>
      </MemoryRouter>,
    );

    expect(document.getElementById('stats')).not.toBeNull();
    expect(screen.getByText('147')).toBeDefined();
    secondRender.unmount();

    render(
      <MemoryRouter
        initialEntries={['/missing-route']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppProviders>
          <Routes>
            <Route path="/" element={<SitePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppProviders>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /We could not find that page/i })).toBeDefined();
    expect(screen.getByRole('link', { name: /Return to home/i }).getAttribute('href')).toBe('/');
  });

  it('renders Moments of care continuous image strip, Pause/Play toggle, Lightbox, and reduced-motion strip', () => {
    const firstRender = render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProviders>
          <SitePage />
        </AppProviders>
      </MemoryRouter>,
    );

    const momentsSection = document.getElementById('moments');
    expect(momentsSection).not.toBeNull();
    if (!momentsSection) return;

    expect(within(momentsSection).getByRole('heading', { name: 'Moments of care' })).toBeDefined();

    // Primary track exposes 6 accessible tile buttons; duplicate track is aria-hidden
    const accessibleTiles = within(momentsSection).getAllByRole('button', {
      name: /Open photo in viewer:/i,
    });
    expect(accessibleTiles).toHaveLength(6);

    const pauseBtn = within(momentsSection).getByRole('button', {
      name: /Pause scrolling photo strip/i,
    });
    expect(pauseBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(pauseBtn);
    const playBtn = within(momentsSection).getByRole('button', {
      name: /Play scrolling photo strip/i,
    });
    expect(playBtn.getAttribute('aria-pressed')).toBe('true');

    // Open Lightbox on click
    const firstTile = accessibleTiles[0];
    expect(firstTile).toBeDefined();
    if (firstTile) {
      fireEvent.click(firstTile);
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText('Free health check-ups in rural villages')).toBeDefined();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Close image viewer' }));
    }

    firstRender.unmount();

    // Even when reduced motion is enabled, automatic loop + Pause/Play remain active
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppProviders>
          <MotionConfig reducedMotion="always">
            <SitePage />
          </MotionConfig>
        </AppProviders>
      </MemoryRouter>,
    );

    const reducedMoments = document.getElementById('moments');
    expect(reducedMoments).not.toBeNull();
    if (reducedMoments) {
      expect(
        within(reducedMoments).getByRole('button', { name: /Pause scrolling photo strip/i }),
      ).toBeDefined();
      expect(
        within(reducedMoments).getAllByRole('button', { name: /Open photo in viewer:/i }),
      ).toHaveLength(6);
      expect(reducedMoments.querySelectorAll('[aria-hidden="true"] button')).toHaveLength(6);
    }
  });
});
