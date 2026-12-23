import { MotionConfig, motion } from 'framer-motion';
import { t } from './lib/i18n';
import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Footer, Navbar } from './components/Layout';
import { Spinner, useSEO } from './components/ui';
import { useAuth } from './context';
import Home from './pages/Home';

const page = (load: () => Promise<{ default: React.ComponentType }>) => lazy(load);
const About = page(() => import('./pages/About'));
const MenuPage = page(() => import('./pages/Menu'));
const DishPage = page(() => import('./pages/DishPage'));
const Reservations = page(() => import('./pages/Reservations'));
const Confirmation = page(() => import('./pages/Confirmation'));
const Manage = page(() => import('./pages/Manage'));
const Plan = lazy(() => import('./pages/Plan'));
const Chef = page(() => import('./pages/Chef'));
const Gallery = page(() => import('./pages/Gallery'));
const Contact = page(() => import('./pages/Contact'));
const Account = page(() => import('./pages/Account'));
const ResetPassword = lazy(() => import('./pages/Account').then((m) => ({ default: m.ResetPassword })));
const Profile = page(() => import('./pages/Profile'));
const Admin = page(() => import('./pages/admin'));

/** Client-side gate for the interface. The data itself is protected by the backend. */
function Private({ children, admin }: { children: ReactNode; admin?: boolean }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <div className="min-h-svh pt-32"><Spinner /></div>;
  if (!user) return <Navigate to="/account" replace state={{ from: pathname }} />;
  if (admin && !user.isAdmin) return <Message title={t("Administrators only")} body={t("This area is for restaurant staff.")} />;
  return children;
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <div className="wrap min-h-[75svh] pt-40 text-center">
      <h1 className="h-section">{title}</h1><p className="lede mx-auto mt-4">{body}</p>
      <Link to="/" className="btn btn-gold mt-8">{t("Return home")}</Link>
    </div>
  );
}
function NotFound() { useSEO(t('Page not found'), t('This page does not exist.'), true); return <Message title={t("This table is not set")} body={t("The page you were looking for does not exist.")} />; }

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? (
      <div role="alert" className="wrap min-h-[75svh] pt-40 text-center"><p className="mb-6">{t("This page could not be loaded.")}</p><button className="btn btn-gold" onClick={() => location.reload()}>{t("Reload")}</button></div>
    ) : this.props.children;
  }
}

export default function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname, hash]);
  const section = pathname.startsWith('/admin') ? 'admin' : pathname;

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:bg-gold focus:px-4 focus:py-2 focus:text-ink">{t("Skip to content")}</a>
      <Navbar />
      <motion.main id="main" key={section} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
        <Boundary key={section}>
          <Suspense fallback={<div className="min-h-svh pt-32"><Spinner /></div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/menu/:slug" element={<DishPage />} />
              <Route path="/reservations" element={<Reservations />} />
              <Route path="/reservations/confirmation/:code" element={<Confirmation />} />
              <Route path="/reservations/manage" element={<Manage />} />
              <Route path="/chef" element={<Chef />} />
              <Route path="/plan" element={<Plan />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/account" element={<Account />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/profile" element={<Private><Profile /></Private>} />
              <Route path="/admin" element={<Private admin><Admin /></Private>} />
              <Route path="/admin/:section" element={<Private admin><Admin /></Private>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </Boundary>
      </motion.main>
      <Footer />
    </MotionConfig>
  );
}
