import { createContext, useContext } from 'react';
import type { SiteContent } from '@/content/schema';
import { useContentStore } from './contentStore';

export const PreviewContentContext = createContext<SiteContent | null>(null);

export function useResolvedSiteContent(): SiteContent {
  const override = useContext(PreviewContentContext);
  const published = useContentStore((state) => state.published);
  return override ?? published;
}
