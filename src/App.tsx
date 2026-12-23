import React from 'react';
import { OutfitActionModals } from './components/OutfitActionModals';
import { SvgDefs } from './components/SvgDefs';
import { AppProvider, useApp } from './context/AppContext';
import { CheckoutScreen } from './screens/CheckoutScreen';
import { DiscoverScreen } from './screens/DiscoverScreen';
import { FitCheckScreen } from './screens/FitCheckScreen';
import { FitProfileScreen } from './screens/FitProfileScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { OrderFeedbackScreen } from './screens/OrderFeedbackScreen';
import { OutfitPlannerScreen } from './screens/OutfitPlannerScreen';
import { OutfitsScreen } from './screens/OutfitsScreen';
import { ProductScreen } from './screens/ProductScreen';
import { ShopNearbyScreen } from './screens/ShopNearbyScreen';
import { SplashScreen } from './screens/SplashScreen';
import { TodayScreen } from './screens/TodayScreen';
import { WardrobeScreen } from './screens/WardrobeScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

const VishoraShell: React.FC = () => {
  const { state, toastMessage } = useApp();

  const renderScreen = () => {
    switch (state.screen) {
      case 'splash':
        return <SplashScreen />;
      case 'welcome':
        return <WelcomeScreen />;
      case 'onboarding':
        return <OnboardingScreen />;
      case 'today':
        return state.onboarded ? <TodayScreen /> : <OnboardingScreen />;
      case 'wardrobe':
        return <WardrobeScreen />;
      case 'fit-check':
        return <FitCheckScreen />;
      case 'planner':
        return <OutfitPlannerScreen />;
      case 'outfits':
        return <OutfitsScreen />;
      case 'discover':
        return <DiscoverScreen />;
      case 'shop':
        return <ShopNearbyScreen />;
      case 'product':
        return <ProductScreen />;
      case 'checkout':
        return <CheckoutScreen />;
      case 'order':
        return <OrderFeedbackScreen />;
      case 'profile':
        return <FitProfileScreen />;
      default:
        return <TodayScreen />;
    }
  };

  return (
    <div className="app-stage">
      <div className="phone-frame" role="application" aria-label="Vishora App">
        <SvgDefs />
        {renderScreen()}
        <OutfitActionModals />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            style={{
              position: 'absolute',
              left: 20,
              right: 20,
              top: 18,
              zIndex: 60,
              padding: '11px 16px',
              borderRadius: 16,
              background: 'rgba(38, 29, 25, 0.94)',
              border: '1px solid rgba(234, 199, 166, 0.45)',
              color: '#FAF5F0',
              fontSize: 13,
              fontWeight: 600,
              textAlign: 'center',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
            }}
          >
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <VishoraShell />
    </AppProvider>
  );
}

export default App;
