import { Toaster } from "@/components/ui/toaster";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import ScrollToTop from './components/ScrollToTop';
import StartScreen from '@/components/poker/StartScreen';
import CasinoGames from '@/pages/CasinoGames';
import HouseDeckHeist from '@/pages/HouseDeckHeist';

export default function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<StartScreen />} />
          <Route path="/casino" element={<CasinoGames />} />
          <Route path="/heist" element={<HouseDeckHeist />} />
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}
