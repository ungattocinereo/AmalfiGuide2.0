import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SITE_URL, getLocaleUrl } from "@/lib/site-config";

/** Paths of the guide's tab pages besides the home page. */
export const TAB_PATHS = ["/places", "/info", "/list", "/greg", "/days", "/lemons"] as const;

/** Title, canonical URL and language alternates for a tab page. */
export async function tabMetadata(locale: string, path: (typeof TAB_PATHS)[number], titleKey: string): Promise<Metadata> {
    const t = await getTranslations({ locale });
    const title = `${t(titleKey)} | Amalfi.Day`;
    const languages: Record<string, string> = {};
    for (const loc of routing.locales) languages[loc] = getLocaleUrl(loc, path);
    languages["x-default"] = `${SITE_URL}${path}`;
    return {
        title,
        description: t("metadata.description"),
        alternates: { canonical: getLocaleUrl(locale, path), languages },
        openGraph: { title, url: getLocaleUrl(locale, path) },
    };
}
