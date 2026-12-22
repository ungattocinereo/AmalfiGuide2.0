"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { Language, LANGUAGES } from "@/lib/i18n/types";

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => void;
  isTransitioning: boolean;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale() as Language;
  const router = useRouter();
  const pathname = usePathname();
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Pages with a language in the address skip the proxy (see src/proxy.ts), so
  // remember the language here: the installed app opens at "/" and reads it.
  useEffect(() => {
    if (locale !== routing.defaultLocale) {
      document.cookie = `NEXT_LOCALE=${locale}; path=/; SameSite=lax`;
    }
  }, [locale]);

  // Use all translations (no namespace) so we can look up any "namespace.key" pattern
  const translations = useTranslations();

  const setLanguage = useCallback((lang: Language) => {
    if (lang === locale) return;
    // A shared list lives in the query, so it has to come along.
    const href = pathname + window.location.search;

    // Use View Transitions API if available
    if (typeof document !== "undefined" && "startViewTransition" in document) {
      setIsTransitioning(true);
      (document as Document & { startViewTransition: (cb: () => void) => void })
        .startViewTransition(() => {
          router.replace(href, { locale: lang });
        });
      // Clear transitioning state after animation
      setTimeout(() => setIsTransitioning(false), 400);
    } else {
      router.replace(href, { locale: lang });
    }
  }, [locale, router, pathname]);

  const t = useCallback((key: string): string => {
    try {
      // next-intl uses dot notation as namespace separators
      // "navbar.collapseAll" -> translations("navbar.collapseAll")
      return translations(key);
    } catch {
      return key;
    }
  }, [translations]);

  return (
    <LanguageContext.Provider value={{ language: locale, setLanguage, isTransitioning, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
};

export { LANGUAGES };
