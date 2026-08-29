import { useState, useEffect } from 'react';

export type Theme = 'dark' | 'light';

export function useTheme(defaultTheme: Theme = 'light') {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('hostel_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {
      // Fallback
    }
    return defaultTheme;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('hostel_theme', theme);
    } catch (e) {
      // Fallback
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return { theme, setTheme, toggleTheme };
}
