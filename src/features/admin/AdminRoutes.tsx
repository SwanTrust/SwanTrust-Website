import { AnimatePresence, motion } from 'framer-motion';
import { Route, Routes, useLocation } from 'react-router-dom';
import { adminRouteVariants, reducedFadeOverlayVariants, useEditorialMotion } from '@/lib/motion';
import { AdminAboutPage } from './pages/AdminAboutPage';
import { AdminCampsPage } from './pages/AdminCampsPage';
import { AdminContactSeoPage } from './pages/AdminContactSeoPage';
import { AdminDataToolsPage } from './pages/AdminDataToolsPage';
import { AdminFoundersPage } from './pages/AdminFoundersPage';
import { AdminGalleryPage } from './pages/AdminGalleryPage';
import { AdminGetInvolvedPage } from './pages/AdminGetInvolvedPage';
import { AdminHeroPage } from './pages/AdminHeroPage';
import { AdminHistoryPage } from './pages/AdminHistoryPage';
import { AdminMediaPage } from './pages/AdminMediaPage';
import { AdminMomentsPage } from './pages/AdminMomentsPage';
import { AdminNavigationPage } from './pages/AdminNavigationPage';
import { AdminOutreachPage } from './pages/AdminOutreachPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminPublishingAccessPage } from './pages/AdminPublishingAccessPage';
import { AdminServicesPage } from './pages/AdminServicesPage';
import { AdminSiteSettingsPage } from './pages/AdminSiteSettingsPage';
import { AdminStatsPage } from './pages/AdminStatsPage';
import { AdminSwanUpiPage } from './pages/AdminSwanUpiPage';
import { AdminTestimonialsPage } from './pages/AdminTestimonialsPage';
import { AdminThemePage } from './pages/AdminThemePage';

export function AdminRoutes() {
  const location = useLocation();
  const { prefersReducedMotion } = useEditorialMotion();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        variants={prefersReducedMotion ? reducedFadeOverlayVariants : adminRouteVariants}
        initial={prefersReducedMotion ? 'hidden' : 'initial'}
        animate={prefersReducedMotion ? 'visible' : 'animate'}
        exit="exit"
      >
        <Routes location={location}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="settings" element={<AdminSiteSettingsPage />} />
          <Route path="theme" element={<AdminThemePage />} />
          <Route path="navigation" element={<AdminNavigationPage />} />
          <Route path="hero" element={<AdminHeroPage />} />
          <Route path="moments" element={<AdminMomentsPage />} />
          <Route path="stats" element={<AdminStatsPage />} />
          <Route path="about" element={<AdminAboutPage />} />
          <Route path="founders" element={<AdminFoundersPage />} />
          <Route path="services" element={<AdminServicesPage />} />
          <Route path="camps" element={<AdminCampsPage />} />
          <Route path="outreach" element={<AdminOutreachPage />} />
          <Route path="testimonials" element={<AdminTestimonialsPage />} />
          <Route path="get-involved" element={<AdminGetInvolvedPage />} />
          <Route path="swan-upi" element={<AdminSwanUpiPage />} />
          <Route path="contact-seo" element={<AdminContactSeoPage />} />
          <Route path="gallery" element={<AdminGalleryPage />} />
          <Route path="media" element={<AdminMediaPage />} />
          <Route path="history" element={<AdminHistoryPage />} />
          <Route path="publishing" element={<AdminPublishingAccessPage />} />
          <Route path="data" element={<AdminDataToolsPage />} />
          <Route path="*" element={<AdminOverviewPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}
