import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import api from '../api/axios';

interface SiteSettingsContextValue {
  siteLogo: string;
  setSiteLogo: (value: string) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue | undefined>(undefined);

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [siteLogo, setSiteLogo] = useState('/image/logo.png');

  useEffect(() => {
    const fetchSiteSettings = async () => {
      try {
        const response = await api.get('/about');
        const data = response.data?.data || {};
        if (data.site_logo) {
          setSiteLogo(data.site_logo);
        }
      } catch (error) {
        console.error('Failed to load site settings:', error);
      }
    };

    fetchSiteSettings();
  }, []);

  const value = useMemo(() => ({ siteLogo, setSiteLogo }), [siteLogo]);

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) {
    throw new Error('useSiteSettings must be used within SiteSettingsProvider');
  }
  return context;
}
