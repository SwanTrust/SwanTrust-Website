import type { CampRecord } from '@/content/schema';

export const DEFAULT_HOME_CAMP_LIMIT = 3;
export const MIN_HOME_CAMP_LIMIT = 1;
export const MAX_HOME_CAMP_LIMIT = 6;
export const TBA_FILTER_VALUE = '__tba__';

/** Clamps home page camp limit to the allowed 1..6 range. */
export function normalizeHomeCampLimit(limit?: number): number {
  if (typeof limit !== 'number' || !Number.isFinite(limit)) {
    return DEFAULT_HOME_CAMP_LIMIT;
  }
  return Math.min(MAX_HOME_CAMP_LIMIT, Math.max(MIN_HOME_CAMP_LIMIT, Math.round(limit)));
}

/** Extracts a 4-digit calendar year from a camp's isoDate or dateDisplay when valid. */
export function getCampYear(camp: Pick<CampRecord, 'isoDate' | 'dateDisplay'>): string | null {
  const iso = camp.isoDate?.trim() ?? '';
  const isoMatch = /^(\d{4})-\d{2}-\d{2}$/.exec(iso);
  if (isoMatch?.[1]) {
    return isoMatch[1];
  }
  const displayMatch = /\b(20\d{2}|19\d{2})\b/.exec(camp.dateDisplay);
  return displayMatch?.[1] ?? null;
}

export function isUndatedCamp(camp: Pick<CampRecord, 'isoDate'>): boolean {
  return !(camp.isoDate && camp.isoDate.trim().length > 0);
}

/** Filters to published camps and sorts newest first with undated camps last. */
export function getPublishedCampsNewestFirst(camps: readonly CampRecord[]): CampRecord[] {
  return camps
    .filter((camp) => camp.published)
    .map((camp, originalIndex) => ({ camp, originalIndex }))
    .sort((a, b) => {
      const aDate = a.camp.isoDate?.trim() ?? '';
      const bDate = b.camp.isoDate?.trim() ?? '';
      if (aDate && bDate) {
        const cmp = bDate.localeCompare(aDate);
        return cmp !== 0 ? cmp : a.originalIndex - b.originalIndex;
      }
      if (aDate) return -1;
      if (bDate) return 1;
      return a.originalIndex - b.originalIndex;
    })
    .map((entry) => entry.camp);
}

export interface CampYearChip {
  value: string;
  label: string;
  count: number;
}

/** Builds year filter chips plus a TBA chip when any undated published camps exist. */
export function buildCampFilterChips(
  sortedPublishedCamps: readonly CampRecord[],
  tbaLabel: string,
): CampYearChip[] {
  const yearCounts = new Map<string, number>();
  let tbaCount = 0;

  for (const camp of sortedPublishedCamps) {
    if (isUndatedCamp(camp)) {
      tbaCount += 1;
      continue;
    }
    const year = getCampYear(camp);
    if (year) {
      yearCounts.set(year, (yearCounts.get(year) ?? 0) + 1);
    }
  }

  const years = Array.from(yearCounts.entries())
    .sort(([yA], [yB]) => yB.localeCompare(yA))
    .map(([year, count]) => ({
      value: year,
      label: year,
      count,
    }));

  const chips: CampYearChip[] = [
    { value: 'all', label: 'All camps', count: sortedPublishedCamps.length },
    ...years,
  ];

  if (tbaCount > 0) {
    chips.push({ value: TBA_FILTER_VALUE, label: tbaLabel, count: tbaCount });
  }

  return chips;
}

/** Filters sorted camps by selected year/TBA chip and village or venue search query. */
export function filterPublishedCamps(
  sortedPublishedCamps: readonly CampRecord[],
  selectedFilter: string,
  searchQuery: string,
): CampRecord[] {
  const query = searchQuery.trim().toLowerCase();

  return sortedPublishedCamps.filter((camp) => {
    if (selectedFilter === TBA_FILTER_VALUE) {
      if (!isUndatedCamp(camp)) return false;
    } else if (selectedFilter !== 'all') {
      const year = getCampYear(camp);
      if (year !== selectedFilter) return false;
    }

    if (!query) return true;

    const haystack = `${camp.venue} ${camp.location} ${camp.title}`.toLowerCase();
    return haystack.includes(query);
  });
}
