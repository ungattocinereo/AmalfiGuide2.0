import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ChecklistScreen } from "@/components/guide/checklist-screen";
import { routing } from "@/i18n/routing";
import { tabMetadata } from "@/lib/guide/metadata";

export const dynamic = "force-static";

export function generateStaticParams() {
    return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) notFound();
    return tabMetadata(locale, "/list", "guide.tab.list");
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) notFound();
    setRequestLocale(locale);
    return <ChecklistScreen />;
}
