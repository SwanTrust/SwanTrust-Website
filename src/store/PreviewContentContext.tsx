import type { ReactNode } from 'react';
import type { SiteContent } from '@/content/schema';
import { PreviewContentContext } from './previewContext';

export function PreviewContentProvider({
  content,
  children,
}: {
  content: SiteContent;
  children: ReactNode;
}) {
  return (
    <PreviewContentContext.Provider value={content}>{children}</PreviewContentContext.Provider>
  );
}
