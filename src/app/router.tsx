import { Suspense, lazy } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { NotFoundPage } from '@/features/site/NotFoundPage';
import { SitePage } from '@/features/site/SitePage';

const AdminPage = lazy(() => import('@/features/admin/AdminPage'));
const StyleguidePage = import.meta.env.DEV
  ? lazy(() => import('@/features/styleguide/StyleguidePage'))
  : null;

export function AppRouter() {
  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={<SitePage />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={null}>
              <AdminPage />
            </Suspense>
          }
        />
        {StyleguidePage ? (
          <Route
            path="/styleguide"
            element={
              <Suspense fallback={null}>
                <StyleguidePage />
              </Suspense>
            }
          />
        ) : null}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </HashRouter>
  );
}
