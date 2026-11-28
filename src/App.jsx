import { useState, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Intro from './components/Intro.jsx';
import PageTransition from './components/PageTransition.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import FanArt from './pages/FanArt.jsx';
import FanArtDetail from './pages/FanArtDetail.jsx';
import FanArtSubmit from './pages/FanArtSubmit.jsx';
import NotFound from './pages/NotFound.jsx';

// Halaman admin jarang dipakai publik → di-lazy-load (chunk terpisah).
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin.jsx'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'));
const AdminFanArt = lazy(() => import('./pages/admin/AdminFanArt.jsx'));
const AdminLinks = lazy(() => import('./pages/admin/AdminLinks.jsx'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile.jsx'));

export default function App() {
  const [introDone, setIntroDone] = useState(false);
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <>
      {!introDone && !isAdmin && <Intro onDone={() => setIntroDone(true)} />}
      <video
        className="bg-video"
        src="/bg-loop.webm"
        autoPlay
        loop
        muted
        playsInline
        aria-hidden="true"
        tabIndex={-1}
      />
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={
              <PageTransition>
                <Home />
              </PageTransition>
            }
          />
          <Route
            path="/fanart"
            element={
              <PageTransition>
                <FanArt />
              </PageTransition>
            }
          />
          <Route
            path="/fanart/kirim"
            element={
              <PageTransition>
                <FanArtSubmit />
              </PageTransition>
            }
          />
          <Route
            path="/fanart/:id"
            element={
              <PageTransition>
                <FanArtDetail />
              </PageTransition>
            }
          />

          <Route
            path="/admin/login"
            element={
              <PageTransition>
                <Suspense fallback={null}>
                  <AdminLogin />
                </Suspense>
              </PageTransition>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Suspense fallback={null}>
                  <AdminLayout />
                </Suspense>
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="fanart" replace />} />
            <Route path="fanart" element={<AdminFanArt />} />
            <Route path="links" element={<AdminLinks />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route path="*" element={<Navigate to="fanart" replace />} />
          </Route>

          {/* URL yang tidak dikenal (mis. /miaw) → halaman 404 */}
          <Route
            path="*"
            element={
              <PageTransition>
                <NotFound />
              </PageTransition>
            }
          />
        </Routes>
      </AnimatePresence>
    </>
  );
}
