import React, { createContext, useContext, useState } from 'react';
import type { SupportedLanguage } from '../types';

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  languageLabel: string;
}

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  te: 'తెలుగు',
  hi: 'हिन्दी',
};

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        languageLabel: LANGUAGE_LABELS[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
