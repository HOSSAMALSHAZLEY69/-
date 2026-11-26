import {useEffect} from 'react';
import type {LanguageMode, ThemeMode} from '../types/prompt';

export function resolveIsDark(theme: ThemeMode): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return true;
}

export function useThemeSync(theme: ThemeMode) {
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && mediaQuery.matches);
      root.classList.toggle('dark', isDark);
      root.style.colorScheme = isDark ? 'dark' : 'light';
      const themeColor = isDark ? '#1A1410' : '#F7F0E1';
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
        meta.setAttribute('content', themeColor);
      });
      const appleStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
      if (appleStatus) {
        appleStatus.setAttribute('content', isDark ? 'black-translucent' : 'default');
      }
    };

    apply();

    if (theme === 'system') {
      mediaQuery.addEventListener('change', apply);
      return () => mediaQuery.removeEventListener('change', apply);
    }
  }, [theme]);
}

export function useLanguageSync(language: LanguageMode) {
  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.title =
      language === 'ar'
        ? 'خزنة البرومتات — Prompt Vault'
        : 'Prompt Vault — خزنة البرومتات';
  }, [language]);
}
