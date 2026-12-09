import { useMemo, type ReactNode } from 'react';
import type { SectionId } from '@/content/schema';
import { useResolvedSiteContent } from '@/store/previewContext';
import { About } from './About/About';
import { Camps } from './Camps/Camps';
import { Contact } from './Contact/Contact';
import { Footer } from './Footer/Footer';
import { Founders } from './Founders/Founders';
import { Gallery } from './Gallery/Gallery';
import { GetInvolved } from './GetInvolved/GetInvolved';
import { Hero } from './Hero/Hero';
import { ImpactStrip } from './ImpactStrip/ImpactStrip';
import { Navbar } from './Navbar/Navbar';
import { Outreach } from './Outreach/Outreach';
import { Services } from './Services/Services';
import { Testimonials } from './Testimonials/Testimonials';
import styles from './SitePage.module.css';

export function SitePage({ previewMode = false }: { previewMode?: boolean }) {
  const content = useResolvedSiteContent();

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
        return <Camps key={id} sectionContent={content.campsSection} camps={content.camps} />;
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
      case 'contact':
        return <Contact key={id} contact={content.contact} settings={content.settings} />;
    }
  };

  const MainTag = previewMode ? 'div' : 'main';

  return (
    <div className={styles.page}>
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
    </div>
  );
}
