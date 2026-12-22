import { Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './app/context/ThemeContext';
import { FreshChainErrorProvider } from './app/context/FreshChainErrorContext';
import { FreshChainErrorModal } from './app/components/FreshChainErrorModal';
import { LandingPage } from './app/components/LandingPage';
import { FarmerDashboard } from './app/components/FarmerDashboard';
import { ConsumerMarketplace } from './app/components/ConsumerMarketplace';
import { CheckoutPage } from './app/components/CheckoutPage';
import { RiderDashboard } from './app/components/RiderDashboard';
import { LoginPage, SignUpPage } from './app/components/AuthPages';
import { FarmerProfile, ConsumerProfile, RiderProfile } from './app/components/ProfilePages';
import LocationSelector from './components/LocationSelector';
import { InfoPages } from './app/components/InfoPages';
import FreshChainOnboarding from './app/components/FreshChainOnboarding';
import { NotFoundPage, ServerErrorPage, OfflineErrorPage, GlobalErrorBoundary } from './app/components/ErrorPages';
import { useFirebaseAuthBridge } from './hooks/useFirebaseAuthBridge';

export default function App() {
  useFirebaseAuthBridge();

  return (
    <GlobalErrorBoundary>
      <ThemeProvider>
        <FreshChainErrorProvider>
          <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-background text-foreground">
            <FreshChainErrorModal />
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login/*" element={<LoginPage />} />
              <Route path="/signup/*" element={<SignUpPage />} />
              <Route path="/onboarding" element={<FreshChainOnboarding />} />
              <Route path="/farmer" element={<FarmerDashboard />} />
              <Route path="/farmer/profile" element={<FarmerProfile />} />
              <Route path="/consumer" element={<ConsumerMarketplace />} />
              <Route path="/consumer/*" element={<ConsumerMarketplace />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/consumer/profile" element={<ConsumerProfile />} />
              <Route path="/rider" element={<RiderDashboard />} />
              <Route path="/rider/profile" element={<RiderProfile />} />
              <Route path="/location-setup" element={<LocationSelector />} />
              <Route path="/about" element={<InfoPages activeTab="about" />} />
              <Route path="/privacy" element={<InfoPages activeTab="privacy" />} />
              <Route path="/terms" element={<InfoPages activeTab="terms" />} />
              <Route path="/delivery" element={<InfoPages activeTab="delivery" />} />
              <Route path="/refund" element={<InfoPages activeTab="refund" />} />
              <Route path="/cookie" element={<InfoPages activeTab="cookie" />} />
              
              {/* Animated FreshChain Error Pages */}
              <Route path="/500" element={<ServerErrorPage />} />
              <Route path="/offline" element={<OfflineErrorPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </div>
        </FreshChainErrorProvider>
      </ThemeProvider>
    </GlobalErrorBoundary>
  );
}
