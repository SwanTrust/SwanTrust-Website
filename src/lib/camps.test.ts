import { describe, expect, it } from 'vitest';
import type { CampRecord } from '@/content/schema';
import {
  TBA_FILTER_VALUE,
  buildCampFilterChips,
  filterPublishedCamps,
  getPublishedCampsNewestFirst,
  normalizeHomeCampLimit,
} from './camps';

function makeCamp(overrides: Partial<CampRecord> & { id: string }): CampRecord {
  return {
    title: `Camp ${overrides.id}`,
    venue: `Venue ${overrides.id}`,
    location: 'Vijayawada',
    dateDisplay: 'To be announced',
    isoDate: null,
    timeWindow: '9:00 AM to 3:00 PM',
    beneficiariesCount: 50,
    beneficiariesDisplay: '50 beneficiaries',
    status: 'completed',
    servicesProvided: ['General medicine'],
    clinicalNotes: 'Community health screening camp.',
    published: true,
    photos: [],
    ...overrides,
  };
}

describe('camps sorting, limits, filtering, and year chips', () => {
  it('clamps homeLimit cleanly between 1 and 6', () => {
    expect(normalizeHomeCampLimit(undefined)).toBe(3);
    expect(normalizeHomeCampLimit(0)).toBe(1);
    expect(normalizeHomeCampLimit(-2)).toBe(1);
    expect(normalizeHomeCampLimit(4)).toBe(4);
    expect(normalizeHomeCampLimit(9)).toBe(6);
  });

  it('sorts published camps newest first with undated camps last across 0, 2, 3, 4, and 10 camps', () => {
    expect(getPublishedCampsNewestFirst([])).toEqual([]);

    const two = [
      makeCamp({ id: 'old', isoDate: '2025-04-10', dateDisplay: '10 April 2025' }),
      makeCamp({ id: 'new', isoDate: '2026-07-05', dateDisplay: '5 July 2026' }),
    ];
    expect(getPublishedCampsNewestFirst(two).map((c) => c.id)).toEqual(['new', 'old']);

    const ten: CampRecord[] = [
      makeCamp({ id: 'tba-1', isoDate: null, status: 'tba' }),
      makeCamp({ id: 'hidden', isoDate: '2026-12-01', published: false }),
      ...Array.from({ length: 9 }, (_, i) =>
        makeCamp({
          id: `c-${String(i + 1)}`,
          isoDate: `202${i < 3 ? '5' : '6'}-0${String((i % 9) + 1)}-15`,
          dateDisplay: `15 Month 202${i < 3 ? '5' : '6'}`,
        }),
      ),
    ];

    const sortedTen = getPublishedCampsNewestFirst(ten);
    expect(sortedTen).toHaveLength(10);
    expect(sortedTen.some((c) => c.id === 'hidden')).toBe(false);
    expect(sortedTen[sortedTen.length - 1]?.id).toBe('tba-1');
    expect(sortedTen[0]?.isoDate?.startsWith('2026')).toBe(true);
  });

  it('builds automatic year filter chips and TBA chip only when undated camps exist', () => {
    const datedOnly = getPublishedCampsNewestFirst([
      makeCamp({ id: 'a', isoDate: '2026-07-05', dateDisplay: '5 July 2026' }),
      makeCamp({ id: 'b', isoDate: '2025-11-12', dateDisplay: '12 November 2025' }),
    ]);

    expect(buildCampFilterChips(datedOnly, 'To be announced').map((c) => c.value)).toEqual([
      'all',
      '2026',
      '2025',
    ]);

    const withTba = getPublishedCampsNewestFirst([
      ...datedOnly,
      makeCamp({ id: 'c', isoDate: null, status: 'tba' }),
    ]);

    expect(buildCampFilterChips(withTba, 'To be announced')).toEqual([
      { value: 'all', label: 'All camps', count: 3 },
      { value: '2026', label: '2026', count: 1 },
      { value: '2025', label: '2025', count: 1 },
      { value: TBA_FILTER_VALUE, label: 'To be announced', count: 1 },
    ]);
  });

  it('filters camps by year, TBA, and village or venue name', () => {
    const list = getPublishedCampsNewestFirst([
      makeCamp({
        id: 'thadigadapa',
        venue: 'Kodhanda Ramalayam',
        location: 'Thadigadapa',
        isoDate: '2026-06-21',
        dateDisplay: '21 June 2026',
      }),
      makeCamp({
        id: 'poranki',
        venue: 'Government School',
        location: 'Poranki',
        isoDate: '2025-09-14',
        dateDisplay: '14 September 2025',
      }),
      makeCamp({
        id: 'penamaluru',
        venue: 'ZPHS Penamaluru',
        location: 'Penamaluru',
        isoDate: null,
        status: 'tba',
      }),
    ]);

    expect(filterPublishedCamps(list, '2026', '').map((c) => c.id)).toEqual(['thadigadapa']);
    expect(filterPublishedCamps(list, TBA_FILTER_VALUE, '').map((c) => c.id)).toEqual([
      'penamaluru',
    ]);
    expect(filterPublishedCamps(list, 'all', 'poranki').map((c) => c.id)).toEqual(['poranki']);
    expect(filterPublishedCamps(list, 'all', 'kodhanda').map((c) => c.id)).toEqual(['thadigadapa']);
    expect(filterPublishedCamps(list, '2026', 'nonexistent')).toEqual([]);
  });
});
