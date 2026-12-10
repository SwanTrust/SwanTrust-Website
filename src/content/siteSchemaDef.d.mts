import type { z } from 'zod';
import type { SectionId, SiteContent } from './schema';

export const sectionIdSchema: z.ZodType<SectionId>;
export const siteContentSchema: z.ZodType<SiteContent>;
