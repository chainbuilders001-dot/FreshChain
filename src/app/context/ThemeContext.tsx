import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { getTranslation, Language } from '../utils/i18n';

interface ThemeContextType {
  isDark: boolean;
  toggleDark: () => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  toggleDark: () => {},
  language: 'English',
  setLanguage: () => {},
  t: (key: string) => key,
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [language, setLanguageState] = useState<Language>(() => {
    const stored = localStorage.getItem('freshchain_language');
    return (stored as Language) || 'English';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('freshchain_language', lang);
  };

  const t = (key: string) => {
    return getTranslation(key, language);
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleDark: () => setIsDark(d => !d), language, setLanguage, t }}>
      <div className={isDark ? 'dark' : ''} style={{ minHeight: '100vh' }}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
