const DEFAULT_HEADER_OFFSET_PX = 116;
const EXTRA_BREATHING_PX = 8;

export function scrollToSection(sectionId: string, reducedMotion = false): void {
  const target = document.getElementById(sectionId);
  if (!target) {
    return;
  }

  const previewContainer = target.closest<HTMLElement>('[data-preview-scroll="true"]');
  if (previewContainer) {
    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    return;
  }

  const header = document.querySelector<HTMLElement>('[data-site-navbar="true"]');
  const offset =
    (header ? header.getBoundingClientRect().height : DEFAULT_HEADER_OFFSET_PX) +
    EXTRA_BREATHING_PX;
  const targetTop = target.getBoundingClientRect().top + window.scrollY - offset;

  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
}
