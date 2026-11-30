import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { LanguageProvider } from './context/LanguageContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { SkeletonLoader } from './components/ui/SkeletonLoader';
import { HomePage } from './pages/HomePage';

const AssistantPage = lazy(() =>
  import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);
const FinancialAidPage = lazy(() =>
  import('./pages/FinancialAidPage').then((m) => ({ default: m.FinancialAidPage }))
);
const BillShieldPage = lazy(() =>
  import('./pages/BillShieldPage').then((m) => ({ default: m.BillShieldPage }))
);
const DemosPage = lazy(() =>
  import('./pages/DemosPage').then((m) => ({ default: m.DemosPage }))
);

function ScrollHandler() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, hash]);

  return null;
}

function PageFallback() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-24">
      <div className="rounded-3xl bg-white p-8 shadow-editorial">
        <SkeletonLoader lines={4} />
      </div>
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Suspense fallback={<PageFallback />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<HomePage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/demos" element={<DemosPage />} />
          <Route path="/financial-aid" element={<FinancialAidPage />} />
          <Route path="/bill-shield" element={<BillShieldPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <BrowserRouter>
          <ScrollHandler />
          <div className="min-h-screen flex flex-col bg-warmIvory text-charcoal overflow-x-clip">
            <Navbar />
            <AnimatedRoutes />
            <Footer />
          </div>
        </BrowserRouter>
      </LanguageProvider>
    </MotionConfig>
  );
}

export default App;
