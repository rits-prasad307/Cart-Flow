import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { miscApi } from '../services/endpoints';

const StoreSettingsContext = createContext(null);

const DEFAULT_SETTINGS = {
  storeName: 'Cart Flow',
  tagline: 'Everyday Style, Thoughtfully Priced',
  currency: 'INR',
  currencySymbol: '₹',
  freeShippingThreshold: 499,
  standardShippingFee: 49,
  expressShippingFee: 99,
  taxRatePercent: 12,
  announcementText:
    'Free standard delivery across India on orders over ₹499 · Code WELCOME10 for 10% off',
  supportEmail: 'concierge@cartflow.example',
  supportPhone: '+91 22 4890 1234',
  storeAddress: '14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001, India',
  returnWindowDays: 14,
};

export function StoreSettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await miscApi.settings();
      if (res.data?.data?.settings) {
        setSettings(res.data.data.settings);
      }
    } catch {
      // Keep graceful defaults when backend is briefly starting
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  return (
    <StoreSettingsContext.Provider value={{ settings, refreshSettings }}>
      {children}
    </StoreSettingsContext.Provider>
  );
}

export function useStoreSettings() {
  return useContext(StoreSettingsContext);
}
