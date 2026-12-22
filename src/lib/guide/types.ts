export type PlaceType = "see" | "swim" | "hike" | "eat" | "shop";

export type Area = "atrani" | "amalfi" | "ravello" | "minori" | "tramonti" | "praiano" | "agerola";

/** A place as the guide screens use it. Safe to send to the client: no long text. */
export type GuidePlace = {
    /** Short stable id. Stored in the guest's browser, so never rename one. */
    id: string;
    /** Canonical slug of the place page, /place/{slug}. */
    slug: string;
    name: string;
    type: PlaceType;
    area: Area;
    /** Index of the guide section the place belongs to. */
    section: number;
    /** Card image. For a trail without a painting this is the route preview. */
    image: string;
    blur?: string;
    /** True when the card image is an AI-modified painting and needs the label. */
    ai: boolean;
    /** Slug of the trail in src/lib/place-routes.ts, trails only. */
    route?: string;
    /** Static route preview, trails only. */
    routeImage?: string;
    /** Draft hint for the day plan: a swim that is best early. */
    slot?: "morning";
    category: string;
    /** Hand-written card text, 100 characters at most. */
    blurb: string;
    /** Greg's tip, shown on the place page: what the place is to him, then the practical advice. */
    tip: string;
    hours?: string;
    price?: string;
    duration?: string;
    difficulty?: string;
    distance?: string;
    /** "morning" | "sunset" | "evening", lower case. */
    best?: string;
    /** Directions link, when the guide has one. */
    maps: string | null;
    /** The long text mentions sunset. Used by the day plan and the sunset answer. */
    sunsetHint: boolean;
};

export type GuideSection = {
    title: string;
    descriptionHtml: string;
    items: GuidePlace[];
};

export type ServiceKey = "walk" | "guide" | "taxi" | "ferry" | "tickets" | "porter" | "exp";
