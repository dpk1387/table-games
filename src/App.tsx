import { Toaster } from "@/components/ui/toaster";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import ScrollToTop from './components/ScrollToTop';
import StartScreen from '@/components/poker/StartScreen';
import CasinoGames from '@/pages/CasinoGames';
import { useEffect } from 'react';
import { useAppSettings } from '@/lib/appSettings';

export default function App() {
  const a11y = useAppSettings();
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('a11y-large-text', !!a11y.largeText);
    el.classList.toggle('a11y-high-contrast', !!a11y.highContrast);
    el.classList.toggle('a11y-reduce-motion', !!a11y.reduceMotion);
    return () => { el.classList.remove('a11y-large-text', 'a11y-high-contrast', 'a11y-reduce-motion'); };
  }, [a11y.largeText, a11y.highContrast, a11y.reduceMotion]);
  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<StartScreen />} />
          <Route path="/casino" element={<CasinoGames />} />
          <Route path="/heist" element={<CasinoGames />} />
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}
