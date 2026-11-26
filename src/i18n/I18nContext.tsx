import React, {createContext, useContext} from 'react';
import type {LanguageMode} from '../types/prompt';
import {TRANSLATIONS, type Translations} from './translations';

interface I18nContextValue {
  lang: LanguageMode;
  isRTL: boolean;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'ar',
  isRTL: true,
  t: TRANSLATIONS.ar,
});

export const I18nProvider: React.FC<{lang: LanguageMode; children: React.ReactNode}> = ({
  lang,
  children,
}) => {
  const value: I18nContextValue = {
    lang,
    isRTL: lang === 'ar',
    t: TRANSLATIONS[lang],
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
