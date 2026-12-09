import { useEffect, useState } from 'react';
import type { SectionId } from '@/content/schema';

export function useScrollSpy(
  sectionIds: SectionId[],
): [SectionId | null, (id: SectionId | null) => void] {
  const [activeId, setActiveId] = useState<SectionId | null>(null);

  useEffect(() => {
    const targets = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (targets.length === 0) {
      setActiveId(null);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topMatch = visible[0];
        if (topMatch) {
          setActiveId(topMatch.target.id as SectionId);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.05, 0.25] },
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sectionIds]);

  return [activeId, setActiveId];
}
