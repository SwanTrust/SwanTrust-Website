import { useMemo, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { SectionId } from '@/content/schema';
import { getPublishedCampsNewestFirst } from '@/lib/camps';
import {
  EDITORIAL_EASE,
  MOTION_DURATION,
  SHEET_STACK_MOTION,
  useEditorialMotion,
} from '@/lib/motion';
import { useResolvedSiteContent } from '@/store/previewContext';
import { About } from './About/About';
import { AllCampsSheet } from './Camps/AllCampsSheet';
import { Camps } from './Camps/Camps';
import { CampStoryModal } from './Camps/CampStoryModal';
import { useCampsOverlay } from './Camps/useCampsOverlay';
import { Contact } from './Contact/Contact';
import { Footer } from './Footer/Footer';
import { Founders } from './Founders/Founders';
import { Gallery } from './Gallery/Gallery';
import { GetInvolved } from './GetInvolved/GetInvolved';
import { Hero } from './Hero/Hero';
import { ImpactStrip } from './ImpactStrip/ImpactStrip';
import { Moments } from './Moments/Moments';
import { Navbar } from './Navbar/Navbar';
import { Outreach } from './Outreach/Outreach';
import { Services } from './Services/Services';
import { SwanUpi } from './SwanUpi/SwanUpi';
import { Testimonials } from './Testimonials/Testimonials';
import styles from './SitePage.module.css';

export function SitePage({ previewMode = false }: { previewMode?: boolean }) {
  const content = useResolvedSiteContent();
  const { prefersReducedMotion } = useEditorialMotion();

  const publishedCamps = useMemo(
    () => getPublishedCampsNewestFirst(content.camps),
    [content.camps],
  );

  const {
    allCampsOpen,
    sheetActive,
    sheetOriginY,
    selectedCamp,
    returnFocusRef,
    openAllCamps,
    closeAllCamps,
    openCampStory,
    closeCampStory,
    handleSheetExitComplete,
  } = useCampsOverlay({ camps: content.camps, previewMode });

  const orderedVisibleSectionIds = useMemo(() => {
    const visibilityMap = new Map(content.sections.map((sec) => [sec.id, sec.visible]));
    return content.sectionOrder.filter((id) => visibilityMap.get(id) !== false);
  }, [content.sectionOrder, content.sections]);

  const nextAfterHero = useMemo<SectionId>(() => {
    const heroIndex = orderedVisibleSectionIds.indexOf('hero');
    const candidate =
      heroIndex >= 0 ? orderedVisibleSectionIds[heroIndex + 1] : orderedVisibleSectionIds[0];
    return candidate ?? 'about';
  }, [orderedVisibleSectionIds]);

  const shouldAnimatePageScale = sheetActive && !previewMode && !prefersReducedMotion;

  const renderSection = (id: SectionId): ReactNode => {
    switch (id) {
      case 'hero':
        return (
          <Hero
            key={id}
            hero={content.hero}
            settings={content.settings}
            nextSectionId={nextAfterHero}
          />
        );
      case 'moments':
        return <Moments key={id} sectionContent={content.moments} />;
      case 'stats':
        return <ImpactStrip key={id} sectionContent={content.statsSection} stats={content.stats} />;
      case 'about':
        return <About key={id} about={content.about} />;
      case 'founders':
        return (
          <Founders key={id} sectionContent={content.foundersSection} founders={content.founders} />
        );
      case 'services':
        return (
          <Services key={id} sectionContent={content.servicesSection} services={content.services} />
        );
      case 'camps':
        return (
          <Camps
            key={id}
            sectionContent={content.campsSection}
            camps={content.camps}
            viewAllButtonRef={returnFocusRef}
            onSelectCamp={openCampStory}
            onOpenAllCamps={openAllCamps}
          />
        );
      case 'outreach':
        return (
          <Outreach key={id} sectionContent={content.outreachSection} partners={content.outreach} />
        );
      case 'testimonials':
        return (
          <Testimonials
            key={id}
            sectionContent={content.testimonialsSection}
            testimonials={content.testimonials}
          />
        );
      case 'gallery':
        return <Gallery key={id} sectionContent={content.gallerySection} items={content.gallery} />;
      case 'getInvolved':
        return <GetInvolved key={id} getInvolved={content.getInvolved} />;
      case 'swanUpi':
        return <SwanUpi key={id} swanUpi={content.swanUpi} />;
      case 'contact':
        return <Contact key={id} contact={content.contact} settings={content.settings} />;
    }
  };

  const MainTag = previewMode ? 'div' : 'main';

  return (
    <div className={styles.stageRoot}>
      <AnimatePresence>
        {shouldAnimatePageScale ? (
          <motion.div
            key="camps-stage-backdrop"
            aria-hidden="true"
            className={styles.stageBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: allCampsOpen ? 1 : 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: MOTION_DURATION.sheet, ease: EDITORIAL_EASE }}
          />
        ) : null}
      </AnimatePresence>

      <motion.div
        className={styles.page}
        style={
          shouldAnimatePageScale
            ? {
                transformOrigin: `50% ${String(sheetOriginY)}px`,
                clipPath: `inset(${String(sheetOriginY)}px 0px 0px 0px round var(--radius-md) var(--radius-md) 0px 0px)`,
                willChange: 'transform',
              }
            : undefined
        }
        initial={false}
        animate={
          shouldAnimatePageScale
            ? allCampsOpen
              ? { scale: SHEET_STACK_MOTION.pageScale, y: SHEET_STACK_MOTION.pageOffsetY }
              : { scale: 1, y: 0 }
            : undefined
        }
        transition={{ duration: MOTION_DURATION.sheet, ease: EDITORIAL_EASE }}
      >
        {!previewMode ? (
          <a href="#main-content" className="skip-link">
            Skip to main content
          </a>
        ) : null}

        <Navbar
          settings={content.settings}
          navigation={content.navigation}
          sections={content.sections}
          previewMode={previewMode}
          stackedOffsetY={shouldAnimatePageScale ? sheetOriginY : null}
        />

        <MainTag id={previewMode ? undefined : 'main-content'} className={styles.main}>
          {orderedVisibleSectionIds.map((id) => renderSection(id))}
        </MainTag>

        <Footer
          footer={content.footer}
          settings={content.settings}
          navigation={content.navigation}
          sections={content.sections}
          previewMode={previewMode}
        />
      </motion.div>

      <AllCampsSheet
        open={allCampsOpen}
        camps={publishedCamps}
        tbaLabel={content.campsSection.tbaLabel}
        readStoryLabel={content.campsSection.readStoryLabel}
        suspended={Boolean(selectedCamp)}
        returnFocusRef={returnFocusRef}
        onSelectCamp={openCampStory}
        onClose={closeAllCamps}
        onExitComplete={handleSheetExitComplete}
      />

      <CampStoryModal
        camp={selectedCamp}
        tbaLabel={content.campsSection.tbaLabel}
        stacked={allCampsOpen}
        onClose={closeCampStory}
      />
    </div>
  );
}
