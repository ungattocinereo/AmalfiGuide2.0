import type { Area, PlaceType, ServiceKey } from "@/lib/guide/types";

type PlaceMeta = {
    id: string;
    type: PlaceType;
    area: Area;
    /** File name in public/guide-webp without extension. null: use the route preview. */
    img: string | null;
    /** Slug of the trail in src/lib/place-routes.ts. */
    route?: string;
    slot?: "morning";
};

/**
 * Facts the markdown content does not carry, keyed by the canonical place slug
 * (derived from the English name, see getCanonicalSlugs).
 * Adding a place to the content files requires a line here and a card text
 * in src/data/blurbs.json; the build fails otherwise.
 */
export const PLACE_META: Record<string, PlaceMeta> = {
    "church-of-saint-mary-magdalene": { id: "magdalene", type: "see", area: "atrani", img: "square_in_atrani" },
    "castiglione-beach-lido-di-ravello": { id: "castiglione", type: "swim", area: "atrani", img: "castiglione", slot: "morning" },
    "waterfall-of-atrani": { id: "atrani-waterfall", type: "see", area: "atrani", img: "waterfall_in_atrani" },
    "church-santa-maria-del-bando": { id: "bando", type: "see", area: "atrani", img: "Church-Santa-Maria-del-Bando" },
    "duomo-di-santandrea-amalfi-cathedral": { id: "duomo", type: "see", area: "amalfi", img: "Duomo-di-Sant-Andrea" },
    "belvedere-of-san-lorenzo": { id: "belvedere", type: "see", area: "amalfi", img: "elevator-amalfi" },
    "secret-waterfall-valle-dei-mulini": { id: "mulini", type: "see", area: "amalfi", img: "waterfall-in-amalfi-new-from-inside" },
    "valle-delle-ferriere": { id: "ferriere", type: "hike", area: "amalfi", img: null, route: "valle-delle-ferriere" },
    "torre-dello-ziro": { id: "ziro", type: "hike", area: "atrani", img: "torre-dello-ziro", route: "torre-dello-ziro" },
    "path-of-the-gods-sentiero-degli-dei": { id: "gods", type: "hike", area: "agerola", img: "Path-of-the-Gods", route: "path-of-the-gods" },
    "the-lemon-path-sentiero-dei-limoni": { id: "lemon", type: "hike", area: "minori", img: "The-Lemon Path", route: "the-lemon-path" },
    "le-palme-atrani": { id: "palme", type: "eat", area: "atrani", img: "le-palme" },
    "le-arcate-atrani": { id: "arcate", type: "eat", area: "atrani", img: "Le-Arcate" },
    "il-birecto-atrani": { id: "birecto", type: "eat", area: "atrani", img: "Il-Birecto" },
    "aparanza-atrani": { id: "paranza", type: "eat", area: "atrani", img: "A-Paranza" },
    "lo-smeraldino-amalfi": { id: "smeraldino", type: "eat", area: "amalfi", img: "Lo-Smeraldino" },
    "da-ciccio-cielo-mare-terra-vettica-amalfi": { id: "ciccio", type: "eat", area: "amalfi", img: "Da-Ciccio-Cielo-Mare-Terra" },
    "apicella-bakery-amalfi": { id: "apicella", type: "eat", area: "amalfi", img: "apicella-bakery" },
    "la-rua-pizze-e-delizie-amalfi": { id: "rua", type: "eat", area: "amalfi", img: "la-rua" },
    "pizza-express-amalfi": { id: "pizza-express", type: "eat", area: "amalfi", img: "pizza-express-amalfi" },
    "mimi-coco-di-tutto-un-po-atrani": { id: "mimi", type: "shop", area: "atrani", img: "Mimi-Coco-di-Tutto-Un-Po" },
    "la-grande-mela-supermarket-deco-amalfi": { id: "deco", type: "shop", area: "amalfi", img: "La-Grande-Mela-Supermarket-Deco" },
    "dogi-market-amalfi": { id: "dogi", type: "shop", area: "amalfi", img: "DOGI-Market" },
    "la-tramontina-amalfi": { id: "tramontina", type: "shop", area: "amalfi", img: "La-Tramontina-Amalfi" },
    "ravello-infinity-terrace-villa-cimbrone": { id: "cimbrone", type: "see", area: "ravello", img: "Ravello-Infinity-Terrace" },
    "minori-and-sal-de-riso": { id: "sal-de-riso", type: "eat", area: "minori", img: "Minori-and-Sal-De-Riso" },
    "al-valico-di-chiunzi-tramonti": { id: "chiunzi", type: "eat", area: "tramonti", img: "Al-Valico-di-Chiunzi" },
    "marina-di-praia-praiano": { id: "praia", type: "swim", area: "praiano", img: "marina-di-praia" },
    "lido-degli-artisti-amalfi": { id: "artisti", type: "swim", area: "amalfi", img: "Lido-degli-Artisti" },
};

export const AREA_NAME: Record<Area, string> = {
    atrani: "Atrani",
    amalfi: "Amalfi",
    ravello: "Ravello",
    minori: "Minori",
    tramonti: "Tramonti",
    praiano: "Praiano",
    agerola: "Agerola",
};

export type PlanSlot = "morning" | "lunch" | "afternoon" | "sunset" | "dinner";
export type DayPlan = { key: string; stops: [PlanSlot, string][] };

/** Draft day plans, built only from places in the guide. Greg to review. */
export const PLANS: DayPlan[] = [
    { key: "atrani", stops: [["morning", "castiglione"], ["lunch", "arcate"], ["afternoon", "magdalene"], ["afternoon", "atrani-waterfall"], ["dinner", "paranza"]] },
    { key: "amalfi", stops: [["morning", "duomo"], ["lunch", "rua"], ["afternoon", "mulini"], ["sunset", "belvedere"], ["dinner", "smeraldino"]] },
    { key: "valley", stops: [["morning", "ferriere"], ["lunch", "pizza-express"], ["afternoon", "lemon"], ["afternoon", "sal-de-riso"]] },
    { key: "above", stops: [["morning", "cimbrone"], ["afternoon", "ziro"], ["dinner", "chiunzi"]] },
];

/** Draft "not to miss" list. Greg to review. */
export const ESSENTIALS = ["castiglione", "magdalene", "ziro", "duomo", "belvedere", "ferriere", "gods", "lemon", "sal-de-riso", "cimbrone"];

/** Draft packing list, reset every morning. */
export const PACK = ["water", "cash", "shoes", "sun", "swim", "times"] as const;

/** Lemons needed for each rank: Guest, Neighbour, Regular, Local. */
export const RANKS = [0, 5, 12, 20];

export const GO_LINKS = [
    { key: "footer.ferryTimetables", icon: "ferry", url: "https://amalfi.day/ferry-timetables" },
    { key: "footer.busTimetables", icon: "bus", url: "https://cnr.pw/bus" },
    { key: "footer.bookAirportShuttle", icon: "plane", url: "https://shuttlebus.pintourbus.com" },
] as const;

export const STAY_LINKS = [
    { key: "footer.apartmentOverview", url: "https://amalfi.day/apartments" },
    { key: "footer.booking", url: "https://www.booking.com/hotel/it/cristallpont-amalfi-day.html" },
    { key: "footer.airbnb", url: "https://airbnb.com/p/atrani" },
] as const;

export const LEGAL_LINKS = [
    { key: "footer.privacyPolicy", url: "https://amalfi.day/privacy" },
    { key: "footer.cookiePolicy", url: "https://amalfi.day/cookie-policy" },
    { key: "footer.terms", url: "https://amalfi.day/terms" },
] as const;

/**
 * Greg's WhatsApp number in international format, digits only.
 * Empty until Greg provides it: WhatsApp then opens its own contact picker.
 */
export const GREG_WHATSAPP = "";

/** An option that starts with "req." or "opt." is a message key under "guide"; anything else is shown as is. */
export type RequestGroup = { key: string; label: string; options: string[] };

const WHEN: RequestGroup = { key: "when", label: "req.when", options: ["req.today", "req.tomorrow", "req.later"] };
const PEOPLE: RequestGroup = { key: "people", label: "req.people", options: ["1", "2", "3", "4", "5+"] };
const RIDE = ["Atrani", "Amalfi", "Ravello", "Positano", "opt.airport", "opt.station", "opt.other"];
const PORTS = ["Amalfi", "Positano", "Capri", "Salerno", "Sorrento", "opt.other"];
const GUIDE_LANGS = ["English", "Italiano", "Español", "Français", "Deutsch", "Русский"];

/** Concierge requests. Option lists are placeholders until Greg confirms what he offers. */
export const SERVICES: Record<ServiceKey, { icon: string; links?: boolean; groups: RequestGroup[] }> = {
    walk: { icon: "walk", groups: [{ key: "route", label: "req.route", options: ["req.gregPicks", ...PLANS.map((p) => `plan.${p.key}`)] }, WHEN, PEOPLE] },
    guide: { icon: "guide", groups: [{ key: "lang", label: "req.lang", options: GUIDE_LANGS }, { key: "what", label: "req.what", options: ["opt.history", "opt.hike", "opt.food"] }, WHEN, PEOPLE] },
    taxi: { icon: "taxi", groups: [{ key: "from", label: "req.from", options: RIDE }, { key: "to", label: "req.to", options: RIDE }, WHEN, PEOPLE] },
    ferry: { icon: "ferry", links: true, groups: [{ key: "from", label: "req.from", options: PORTS }, { key: "to", label: "req.to", options: PORTS }, WHEN, PEOPLE] },
    tickets: { icon: "ticket", groups: [{ key: "what", label: "req.what", options: ["opt.table", "opt.concert", "opt.villa", "opt.other"] }, WHEN, PEOPLE] },
    porter: { icon: "luggage", groups: [{ key: "from", label: "req.from", options: ["opt.pier", "opt.busstop", "opt.parking"] }, { key: "to", label: "req.to", options: ["opt.apartment", "opt.pier", "opt.busstop", "opt.parking"] }, { key: "bags", label: "req.bags", options: ["1", "2", "3", "4+"] }, WHEN] },
    exp: { icon: "spark", groups: [{ key: "what", label: "req.what", options: ["opt.boat", "opt.cooking", "opt.lemon", "opt.wine", "opt.other"] }, WHEN, PEOPLE] },
};

export const SERVICE_KEYS = Object.keys(SERVICES) as ServiceKey[];
