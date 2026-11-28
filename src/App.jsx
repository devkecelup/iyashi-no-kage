import { useState } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Intro from './components/Intro.jsx';
import PageTransition from './components/PageTransition.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import FanArt from './pages/FanArt.jsx';
import FanArtDetail from './pages/FanArtDetail.jsx';
import FanArtSubmit from './pages/FanArtSubmit.jsx';
import AdminLogin from './pages/admin/AdminLogin.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminFanArt from './pages/admin/AdminFanArt.jsx';
import AdminLinks from './pages/admin/AdminLinks.jsx';
import AdminProfile from './pages/admin/AdminProfile.jsx';

export default function App() {
  const [introDone, setIntroDone] = useState(false);
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <>
      {!introDone && !isAdmin && <Intro onDone={() => setIntroDone(true)} />}
      <video
        className="bg-video"
        src="/yasage_finall - Copy.webm"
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
                <AdminLogin />
              </PageTransition>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="fanart" replace />} />
            <Route path="fanart" element={<AdminFanArt />} />
            <Route path="links" element={<AdminLinks />} />
            <Route path="profile" element={<AdminProfile />} />
          </Route>
        </Routes>
      </AnimatePresence>
    </>
  );
}
