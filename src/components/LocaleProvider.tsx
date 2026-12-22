'use client';

import React, { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { COPY, type CopyDict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: CopyDict;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'bn',
  setLocale: () => {},
  t: COPY.bn,
});

const LOCALE_EVENT = 'gd-locale-change';

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(LOCALE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(LOCALE_EVENT, callback);
  };
}

function getSnapshot(): Locale {
  const saved = window.localStorage.getItem('gd_locale');
  return saved === 'en' ? 'en' : 'bn';
}

function getServerSnapshot(): Locale {
  return 'bn';
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: Locale) => {
    window.localStorage.setItem('gd_locale', next);
    document.documentElement.lang = next;
    window.dispatchEvent(new Event(LOCALE_EVENT));
  };

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: COPY[locale] }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
