import rawSiteJson from '../../content/site.json';
import { DEFAULT_SITE_CONTENT } from './defaults';
import type { SiteContent } from './schema';
import { parseAndMigrateContent } from './zodSchema';

const parsed = parseAndMigrateContent(rawSiteJson);

export const PUBLISHED_SITE_CONTENT: SiteContent = parsed.usedFallback
  ? DEFAULT_SITE_CONTENT
  : parsed.content;
