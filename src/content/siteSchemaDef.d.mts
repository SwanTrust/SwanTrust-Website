import type { z } from 'zod';
import type { SectionId, SiteContent, SwanUpiContent } from './schema';

export const sectionIdSchema: z.ZodType<SectionId>;
export const siteContentSchema: z.ZodType<SiteContent>;
export const DEFAULT_SWAN_UPI: SwanUpiContent;
export function applySwanUpiV10Defaults(raw: unknown): unknown;
