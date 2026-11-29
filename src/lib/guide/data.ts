import fs from "fs";
import path from "path";
import { marked } from "marked";
import blurbs from "@/data/blurbs.json";
import { PLACE_META } from "@/data/guide-meta";
import { blurDataMap } from "@/lib/blur-data.generated";
import type { Language } from "@/lib/i18n/types";
import { parseMarkdownContentForLanguage, type PlaceItem } from "@/lib/markdown-parser";
import { routePreviewPaths } from "@/lib/route-previews.generated";
import type { GuidePlace, GuideSection } from "./types";

/** A card text is hand-written and fits three lines on a phone. */
export const BLURB_MAX = 100;

type Blurb = { blurb: Record<string, string>; tip: Record<string, string> | null };
const BLURBS = blurbs as Record<string, Blurb>;

const SUNSET_WORD: Record<Language, string> = {
    en: "sunset",
    it: "tramonto",
    es: "atardecer",
    fr: "coucher du soleil",
    de: "sonnenuntergang",
    ru: "закат",
};

const MAPS_URL = /maps\.|goo\.gl\/maps|google\.[a-z.]+\/maps/;
const MAPS_KIND = /google maps|hike/i;

export type PlaceLink = { label: string; url: string };

export type PlaceDetail = {
    place: GuidePlace;
    item: PlaceItem;
    /** The long text as short paragraphs. */
    paragraphs: string[];
    /** Links other than the directions link. */
    links: PlaceLink[];
    sectionTitle: string;
    /** Up to three other places from the same section. */
    more: GuidePlace[];
};

type Guide = {
    introTitle: string;
    sections: GuideSection[];
    all: GuidePlace[];
    items: Map<string, { item: PlaceItem; place: GuidePlace; section: number }>;
    search: Record<string, string>;
};

const cache = new Map<Language, Guide>();

function imageFor(slug: string): Pick<GuidePlace, "image" | "blur" | "ai" | "route" | "routeImage"> {
    const meta = PLACE_META[slug];
    const routeImage = meta.route ? routePreviewPaths[meta.route as keyof typeof routePreviewPaths]?.wide : undefined;
    if (meta.route && !routeImage) throw new Error(`Guide: no route preview for ${meta.route}`);
    if (!meta.img) {
        if (!routeImage) throw new Error(`Guide: ${slug} has neither an image nor a route`);
        return { image: routeImage, ai: false, route: meta.route, routeImage };
    }
    const image = `/guide-webp/${meta.img}.webp`;
    if (!fs.existsSync(path.join(process.cwd(), "public", image))) throw new Error(`Guide: missing image ${image}`);
    return { image, blur: blurDataMap[image], ai: true, route: meta.route, routeImage };
}

function build(language: Language): Guide {
    const parsed = parseMarkdownContentForLanguage(language);
    const [intro, ...body] = parsed;
    const items: Guide["items"] = new Map();
    const search: Record<string, string> = {};
    const problems: string[] = [];

    const sections = body.map((section, si) => ({
        title: section.title,
        descriptionHtml: section.descriptionHtml,
        items: section.items.map((item): GuidePlace => {
            const meta = PLACE_META[item.slug];
            if (!meta) throw new Error(`Guide: add ${item.slug} to PLACE_META in src/data/guide-meta.ts`);
            const text = BLURBS[meta.id];
            const blurb = text?.blurb[language] ?? "";
            if (!blurb) problems.push(`${language}/${meta.id}: no card text in src/data/blurbs.json`);
            else if (blurb.length > BLURB_MAX) problems.push(`${language}/${meta.id}: card text is ${blurb.length} characters, the limit is ${BLURB_MAX}`);
            const maps = item.links.find((l) => MAPS_KIND.test(l.kind ?? "") || MAPS_URL.test(l.url));
            const full = `${item.name} ${item.category} ${item.tagline} ${item.shortInfo} ${item.details}`.toLowerCase();
            const place: GuidePlace = {
                id: meta.id,
                slug: item.slug,
                name: item.name,
                type: meta.type,
                area: meta.area,
                section: si,
                ...imageFor(item.slug),
                slot: meta.slot,
                category: item.category,
                tagline: item.tagline,
                blurb,
                tip: text?.tip?.[language] ?? "",
                hours: item.hours,
                price: item.price,
                duration: item.duration,
                difficulty: item.difficulty,
                distance: item.distance,
                best: item.bestTime?.toLowerCase(),
                maps: maps?.url ?? null,
                sunsetHint: full.includes(SUNSET_WORD[language]),
            };
            items.set(item.slug, { item, place, section: si });
            search[meta.id] = full;
            return place;
        }),
    }));

    if (problems.length) throw new Error(`Guide: card text rule broken\n${problems.join("\n")}`);
    return { introTitle: intro?.title ?? "", sections, all: sections.flatMap((s) => s.items), items, search };
}

function guide(language: Language): Guide {
    let g = cache.get(language);
    if (!g) {
        g = build(language);
        cache.set(language, g);
    }
    return g;
}

/** Sections with their places, as the screens need them. */
export function getGuideSections(language: Language): GuideSection[] {
    return guide(language).sections;
}

/** Lower-cased full text per place id, for the guide search. */
export function getSearchIndex(language: Language): Record<string, string> {
    return guide(language).search;
}

// Long source paragraphs are split at sentence ends so the page reads in short blocks.
function splitLong(paragraph: string): string[] {
    if (paragraph.length < 380) return [paragraph];
    const out: string[] = [];
    let current = "";
    for (const sentence of paragraph.split(/(?<=[.!?…])\s+(?=[\p{Lu}«"“(])/u)) {
        const boldOpen = (current.match(/\*\*/g) ?? []).length % 2 === 1;
        const abbreviation = /(^|\s)[\p{L}]{1,3}\.$/u.test(current);
        if (current && current.length + sentence.length > 300 && !boldOpen && !abbreviation) {
            out.push(current);
            current = sentence;
        } else current = current ? `${current} ${sentence}` : sentence;
    }
    if (current) out.push(current);
    return out;
}

const inlineHtml = (text: string): string =>
    (marked.parseInline(text) as string).replace(/<a /g, '<a target="_blank" rel="noopener noreferrer" ');

export function getPlaceDetail(language: Language, slug: string): PlaceDetail | null {
    const g = guide(language);
    const found = g.items.get(slug);
    if (!found) return null;
    const { item, place, section } = found;
    const paragraphs = item.details
        .split(/\n\s*\n/)
        .map((p) => p.trim().replace(/\n/g, " "))
        .filter(Boolean)
        .flatMap(splitLong)
        .map(inlineHtml);
    return {
        place,
        item,
        paragraphs,
        links: item.links.filter((l) => l.url !== place.maps).map((l) => ({ label: l.kind ?? l.label, url: l.url })),
        sectionTitle: g.sections[section].title,
        more: g.sections[section].items.filter((p) => p.id !== place.id).slice(0, 3),
    };
}
