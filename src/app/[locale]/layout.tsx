import type { Metadata, Viewport } from "next";
import { Golos_Text, Merriweather } from "next/font/google";
import "../globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { DROP_STALE_LIGHT } from "@/components/guide/theme";
import { LanguageProvider } from "@/components/language-context";
import { EnvironmentBadge } from "@/components/environment-badge";
import { CookieBanner } from "@/components/cookie-banner";
import { Analytics } from "@vercel/analytics/react";
import { ConsentAnalytics } from "@/components/consent-analytics";
import { NetworkStatus } from "@/components/network-status";
import { GuideProvider } from "@/components/guide/guide-context";
import { IconSprite } from "@/components/guide/icons";
import { PlaceOpening } from "@/components/guide/place-opening";
import { RequestSheet } from "@/components/guide/request-sheet";
import { getGuideSections } from "@/lib/guide/data";
import type { Language } from "@/lib/i18n/types";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { SITE_URL, getLocaleUrl } from "@/lib/site-config";

const merriweather = Merriweather({
  subsets: ["latin", "cyrillic"],
  weight: ["300", "400", "700", "900"],
  style: ["normal", "italic"],
  variable: "--font-merriweather",
  display: "swap",
});

const golos = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-golos",
  display: "swap",
});

export const viewport: Viewport = {
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFAF4" },
    { media: "(prefers-color-scheme: dark)", color: "#1A0A00" },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const t = await getTranslations({ locale, namespace: "metadata" });

  const alternateLanguages: Record<string, string> = {};
  for (const loc of routing.locales) {
    alternateLanguages[loc] = getLocaleUrl(loc);
  }
  alternateLanguages["x-default"] = SITE_URL;

  return {
    metadataBase: new URL(SITE_URL),
    title: t("title"),
    description: t("description"),
    manifest: "/manifest.json",
    openGraph: {
      title: t("ogTitle"),
      description: t("ogDescription"),
      url: getLocaleUrl(locale),
      siteName: "AMALFI.DAY Guide",
      images: [
        {
          url: "/images/social/amalfi-social-og-v2.png",
          width: 1200,
          height: 630,
          alt: t("title"),
        },
      ],
      locale: locale === "en" ? "en_US" : `${locale}_${locale.toUpperCase()}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: t("title"),
      description: t("description"),
      images: ["/images/social/amalfi-social-og-v2.png"],
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
        { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      ],
      apple: [
        { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      ],
    },
    alternates: {
      canonical: getLocaleUrl(locale),
      languages: alternateLanguages,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const accessibilityT = await getTranslations({ locale, namespace: "accessibility" });

  return (
    <html lang={locale} className={`${merriweather.variable} ${golos.variable}`} suppressHydrationWarning>
      <head>
        {/* Schema.org structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "name": "Amalfi Coast Guide",
                  "url": SITE_URL,
                  "description": "Your pocket guide to the Amalfi Coast. Curated walks, secret beaches, restaurants, and hiking trails.",
                  "inLanguage": locale,
                  "publisher": {
                    "@type": "Organization",
                    "name": "CristallPont S.R.L.",
                    "url": "https://amalfi.day",
                    "address": {
                      "@type": "PostalAddress",
                      "streetAddress": "Traversa Dragone 2",
                      "addressLocality": "Atrani",
                      "postalCode": "84010",
                      "addressRegion": "SA",
                      "addressCountry": "IT"
                    },
                    "email": "hello@amalfi.day",
                    "taxID": "06863730650"
                  }
                },
                {
                  "@type": "TravelGuide",
                  "name": "Amalfi Coast Guide",
                  "url": getLocaleUrl(locale),
                  "description": "Curated walks, hidden beaches, authentic restaurants, and scenic hiking trails along the Amalfi Coast.",
                  "about": {
                    "@type": "TouristDestination",
                    "name": "Amalfi Coast",
                    "description": "The Amalfi Coast is a stretch of coastline on the southern edge of Italy's Sorrentine Peninsula, in the Campania region.",
                    "geo": {
                      "@type": "GeoCoordinates",
                      "latitude": 40.6340,
                      "longitude": 14.6027
                    },
                    "address": {
                      "@type": "PostalAddress",
                      "addressRegion": "Campania",
                      "addressCountry": "IT"
                    }
                  },
                  "author": {
                    "@type": "Person",
                    "name": "Gregory Day",
                    "url": "https://cinereo.it"
                  },
                  "publisher": {
                    "@type": "Organization",
                    "name": "CristallPont S.R.L.",
                    "url": "https://amalfi.day"
                  },
                  "datePublished": "2024-01-01",
                  "dateModified": "2026-02-26",
                  "inLanguage": locale,
                  "isAccessibleForFree": true,
                  "audience": {
                    "@type": "TouristAudience",
                    "touristType": ["Cultural tourist", "Beach holiday", "Hiking enthusiast", "Food traveler"]
                  }
                },
                {
                  "@type": "Organization",
                  "@id": "https://amalfi.day/#organization",
                  "name": "CristallPont S.R.L.",
                  "url": "https://amalfi.day",
                  "logo": `${SITE_URL}/brand/logo-color-black.svg`,
                  "address": {
                    "@type": "PostalAddress",
                    "streetAddress": "Traversa Dragone 2",
                    "addressLocality": "Atrani",
                    "postalCode": "84010",
                    "addressRegion": "SA",
                    "addressCountry": "IT"
                  },
                  "email": "hello@amalfi.day",
                  "taxID": "06863730650",
                  "sameAs": [
                    "https://instagram.com/amalfi.day",
                    "https://facebook.com/amalfi.day",
                    "https://twitter.com/amalfiday"
                  ]
                }
              ]
            })
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: DROP_STALE_LIGHT }} />
      </head>
      <body className="antialiased">
        <a
          href="#guide-content"
          className="fixed left-4 top-4 z-[10001] -translate-y-24 rounded-full bg-[#F43600] px-4 py-2 font-sans text-sm font-bold text-white transition-transform focus:translate-y-0"
        >
          {accessibilityT("skipToGuide")}
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          enableColorScheme={false}
          disableTransitionOnChange
        >
          <NextIntlClientProvider messages={messages}>
            <LanguageProvider>
              <GuideProvider sections={getGuideSections(locale as Language)}>
                <IconSprite />
                {children}
                <PlaceOpening />
                <RequestSheet />
              </GuideProvider>
              <CookieBanner />
              <NetworkStatus />
            </LanguageProvider>
          </NextIntlClientProvider>
        </ThemeProvider>
        <EnvironmentBadge />
        <ConsentAnalytics />
        {process.env.VERCEL ? <Analytics /> : null}
      </body>
    </html>
  );
}
