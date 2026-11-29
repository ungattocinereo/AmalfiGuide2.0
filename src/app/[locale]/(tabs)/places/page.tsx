import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PlacesScreen } from "@/components/guide/places-screen";
import { routing } from "@/i18n/routing";
import { getSearchIndex } from "@/lib/guide/data";
import { tabMetadata } from "@/lib/guide/metadata";
import type { Language } from "@/lib/i18n/types";

export const dynamic = "force-static";

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) notFound();
    return tabMetadata(locale, "/places", "guide.tab.places");
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) notFound();
    setRequestLocale(locale);
    return <PlacesScreen search={getSearchIndex(locale as Language)} />;
}
