
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/ui/theme-provider';

// Import pages
import Dashboard from '@/pages/Dashboard';
import RawMaterials from '@/pages/RawMaterials';
import Staff from '@/pages/Staff';
import FinishedProducts from '@/pages/FinishedProducts';
import Sales from '@/pages/Sales';
import Customers from '@/pages/Customers';
import GoldBalls from '@/pages/GoldBalls';
import DesignedBalls from '@/pages/DesignedBalls';
import GoldChains from '@/pages/GoldChains';
import NotFound from '@/pages/NotFound';
import Index from '@/pages/Index';

// Create a react-query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="gold-flow-theme">
      <QueryClientProvider client={queryClient}>
        <Router>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/raw-materials" element={<RawMaterials />} />
            <Route path="/staff" element={<Staff />} />
            <Route path="/finished-products" element={<FinishedProducts />} />
            <Route path="/gold-balls" element={<GoldBalls />} />
            <Route path="/designed-balls" element={<DesignedBalls />} />
            <Route path="/gold-chains" element={<GoldChains />} />
            <Route path="/sales" element={<Sales />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Toaster />
        </Router>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
