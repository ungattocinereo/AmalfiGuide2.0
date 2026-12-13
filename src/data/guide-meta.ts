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
    "valle-delle-ferriere": { id: "ferriere", type: "hike", area: "amalfi", img: "Valle-delle-Ferriere", route: "valle-delle-ferriere" },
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

/**
 * Lemons needed for each rank: Tourist with a wheelie suitcase, Guest, Neighbour,
 * One of us, Local, Lemon baron. Ranks from Neighbour up each open one of REWARDS,
 * so the meter has a single goal. Grisha's best friend is not a rank: it takes
 * every one of GREG_SAYS, not a number of lemons, and shows next to the rank.
 */
export const RANKS = [0, 3, 6, 10, 15, 22];

/**
 * The price list the guest sees, kept to 1, 2, 5 and 10:
 * a place 1, the place of the day 2 (1 more), each of GREG_SAYS 2, each followed page 2,
 * a walk with Greg 5, a photo shoot 10.
 */
export const DAILY_EXTRA = 1;

/** The place of the day is picked only within walking distance. */
export const DAILY_AREAS: Area[] = ["atrani", "amalfi"];

/**
 * "Grisha says": small things to do in Atrani, ticked off on the guest's word.
 * Doing all of them earns the golden lemon. Ids are stored in the browser, never rename one.
 */
export const GREG_SAYS = ["espresso", "buongiorno", "steps", "cat", "lemon", "swim", "lane"] as const;
export type GregSays = (typeof GREG_SAYS)[number];

/**
 * Where each of GREG_SAYS hides: a folded note on these place pages. The guest finds
 * it there first; until then the lemons screen only says where to look.
 */
export const GREG_SAYS_PLACES: Record<GregSays, string[]> = {
    espresso: ["palme", "arcate", "birecto", "paranza"],
    buongiorno: ["magdalene"],
    steps: ["castiglione"],
    cat: ["bando"],
    lemon: ["mimi"],
    swim: ["castiglione"],
    lane: ["atrani-waterfall"],
};
/** Lemons for each of GREG_SAYS. */
export const GREG_SAYS_LEMONS = 2;

/** Lemons for booking with Greg through the guide, once each. */
export const BOOKING_LEMONS: Partial<Record<ServiceKey, number>> = { photo: 10, walk: 5 };

/**
 * Greg's social pages. Following one earns FOLLOW_LEMONS once, on the guest's word:
 * the tap that opens the page counts. Ids are stored in the browser, never rename one.
 */
export const FOLLOW = [
    { id: "instagram", url: "https://www.instagram.com/amalfi.day" },
    { id: "facebook", url: "https://www.facebook.com/amalfi.day/" },
] as const;
export const FOLLOW_LEMONS = 2;

/** Greg's series of phone and desktop wallpapers. Empty until he sends the link. */
export const WALLPAPERS_URL = "";

/**
 * What lemons are for. `at` is a number of lemons, always one of RANKS, or "gold" for the golden lemon.
 * A recipe opens in the guide; its text is under guide.recipe.{key} (Greg to review).
 * The golden lemon is collected from Greg in person: the guest shows him the screen.
 * It brings a discount on a future stay, free luggage storage and a souvenir from Greg.
 */
export const REWARDS: { key: string; at: number | "gold"; kind: "recipe" | "link" | "gold" }[] = [
    { key: "limoncello", at: 6, kind: "recipe" },
    { key: "masaniello", at: 10, kind: "recipe" },
    { key: "acquapazza", at: 15, kind: "recipe" },
    { key: "wallpapers", at: 22, kind: "link" },
    { key: "gold", at: "gold", kind: "gold" },
];

export const GO_LINKS = [
    { key: "footer.ferryTimetables", icon: "ferry", url: "https://amalfi.day/ferry-timetables" },
    { key: "footer.busTimetables", icon: "bus", url: "https://cnr.pw/bus" },
    { key: "footer.bookAirportShuttle", icon: "plane", url: "https://shuttlebus.pintourbus.com" },
] as const;

/** `icon` is one of the guide's line icons, or a brand mark (google, instagram, facebook, airbnb). */
export const STAY_LINKS = [
    { key: "footer.apartmentOverview", icon: "home", url: "https://amalfi.day/apartments" },
    { key: "guide.stay.review", icon: "google", url: "https://g.page/r/CUJycpoULzh4EAE/review" },
    { key: "footer.instagram", icon: "instagram", url: "https://www.instagram.com/amalfi.day" },
    { key: "footer.facebook", icon: "facebook", url: "https://www.facebook.com/amalfi.day/" },
    { key: "footer.booking", icon: "bed", url: "https://www.booking.com/hotel/it/cristallpont-amalfi-day.html" },
    { key: "footer.airbnb", icon: "airbnb", url: "https://airbnb.com/p/atrani" },
] as const;

export const LEGAL_LINKS = [
    { key: "footer.privacyPolicy", url: "https://amalfi.day/privacy" },
    { key: "footer.cookiePolicy", url: "https://amalfi.day/cookie-policy" },
    { key: "footer.terms", url: "https://amalfi.day/terms" },
] as const;

/**
 * Requests to Greg go to the contact API of amalfi.day, which forwards them
 * to his Telegram. Same contract as the forms on the main site:
 * name, contact, dates, service, message (+ the honeypot company_website).
 */
export const CONTACT_ENDPOINT = "https://amalfi.day/api/contact";
/** Server limits of that API. */
export const CONTACT_LIMITS = { name: 80, contact: 120, dates: 160, service: 80, message: 2000 } as const;
/** The API silently drops a form sent sooner than this after it was opened. */
export const CONTACT_MIN_FILL_MS = 4000;

/** An option that starts with "req." or "opt." is a message key under "guide"; anything else is shown as is. */
export type RequestGroup = { key: string; label: string; options: string[] };

const WHEN: RequestGroup = { key: "when", label: "req.when", options: ["req.today", "req.tomorrow", "req.later"] };
const PEOPLE: RequestGroup = { key: "people", label: "req.people", options: ["1", "2", "3", "4", "5+"] };
const RIDE = ["Atrani", "Amalfi", "Ravello", "Positano", "opt.airport", "opt.station", "opt.other"];
const PORTS = ["Amalfi", "Positano", "Capri", "Salerno", "Sorrento", "opt.other"];
const GUIDE_LANGS = ["English", "Italiano", "Español", "Français", "Deutsch", "Русский"];

/** Concierge requests. Option lists are placeholders until Greg confirms what he offers. */
/** `art` replaces the card painting `svc-{key}` until one is drawn. */
export const SERVICES: Record<ServiceKey, { icon: string; art?: string; links?: boolean; groups: RequestGroup[] }> = {
    walk: { icon: "walk", groups: [{ key: "route", label: "req.route", options: ["req.gregPicks", ...PLANS.map((p) => `plan.${p.key}`)] }, WHEN, PEOPLE] },
    photo: { icon: "camera", art: "/guide-v2/atrani.webp", groups: [{ key: "where", label: "req.where", options: ["opt.beach", "opt.lanes", "opt.terrace", "req.gregPicks"] }, WHEN, PEOPLE] },
    guide: { icon: "guide", groups: [{ key: "lang", label: "req.lang", options: GUIDE_LANGS }, { key: "what", label: "req.what", options: ["opt.history", "opt.hike", "opt.food"] }, WHEN, PEOPLE] },
    taxi: { icon: "taxi", groups: [{ key: "from", label: "req.from", options: RIDE }, { key: "to", label: "req.to", options: RIDE }, WHEN, PEOPLE] },
    ferry: { icon: "ferry", links: true, groups: [{ key: "from", label: "req.from", options: PORTS }, { key: "to", label: "req.to", options: PORTS }, WHEN, PEOPLE] },
    tickets: { icon: "ticket", groups: [{ key: "what", label: "req.what", options: ["opt.table", "opt.concert", "opt.villa", "opt.other"] }, WHEN, PEOPLE] },
    porter: { icon: "luggage", groups: [{ key: "from", label: "req.from", options: ["opt.pier", "opt.busstop", "opt.parking"] }, { key: "to", label: "req.to", options: ["opt.apartment", "opt.pier", "opt.busstop", "opt.parking"] }, { key: "bags", label: "req.bags", options: ["1", "2", "3", "4+"] }, WHEN] },
    exp: { icon: "spark", groups: [{ key: "what", label: "req.what", options: ["opt.boat", "opt.cooking", "opt.lemon", "opt.wine", "opt.other"] }, WHEN, PEOPLE] },
};

export const SERVICE_KEYS = Object.keys(SERVICES) as ServiceKey[];

/**
 * English labels for the request Greg receives, so it reads the same
 * whatever language the guest uses.
 */
export const REQUEST_EN: Record<string, string> = {
    "svc.walk": "A walk with Greg",
    "svc.guide": "Find a guide",
    "svc.taxi": "Taxi and transfer",
    "svc.ferry": "Ferry and bus",
    "svc.tickets": "Tickets and bookings",
    "svc.porter": "Luggage porters",
    "svc.exp": "An experience",
    "svc.photo": "A photo shoot with Greg",
    "req.where": "Where",
    "opt.beach": "Atrani beach",
    "opt.lanes": "Atrani lanes",
    "opt.terrace": "On a terrace",
    "req.when": "When",
    "req.people": "People",
    "req.route": "Day",
    "req.from": "From",
    "req.to": "To",
    "req.what": "What",
    "req.lang": "Guide language",
    "req.bags": "Bags",
    "req.today": "Today",
    "req.tomorrow": "Tomorrow",
    "req.later": "Another day",
    "req.gregPicks": "Greg decides",
    "plan.atrani": "A slow day in Atrani",
    "plan.amalfi": "Amalfi in one day",
    "plan.valley": "Valley walk and lemons",
    "plan.above": "Above the coast",
    "opt.other": "Other",
    "opt.airport": "Naples airport",
    "opt.station": "Salerno station",
    "opt.pier": "Ferry pier",
    "opt.busstop": "Bus stop",
    "opt.parking": "Car park",
    "opt.apartment": "My apartment",
    "opt.boat": "Boat trip",
    "opt.cooking": "Cooking class",
    "opt.lemon": "Lemon grove visit",
    "opt.wine": "Wine tasting",
    "opt.table": "A restaurant table",
    "opt.concert": "A concert",
    "opt.villa": "A villa or museum",
    "opt.history": "History and towns",
    "opt.hike": "A hike",
    "opt.food": "Food and wine",
};

const MAIN_SITE = "https://amalfi.day";

/**
 * Folder of the card paintings. Images are cached for a month by file name,
 * so a redrawn set goes into a new folder instead of replacing files in place.
 */
export const ART_DIR = "/guide-v2/r2";

/** Cards of the Practical tab. Each one leads to a page Greg keeps on amalfi.day. */
export type InfoCard = { key: string; icon: string; image: string; url: string };

export const INFO_TRANSPORT: InfoCard[] = [
    { key: "tickets", icon: "ticket", image: "info-tickets", url: `${MAIN_SITE}/timetables/#tickets` },
    { key: "buses", icon: "bus", image: "info-bus", url: `${MAIN_SITE}/timetables/` },
    { key: "ferries", icon: "ferry", image: "svc-ferry", url: `${MAIN_SITE}/ferry-timetables/` },
    { key: "parking", icon: "parking", image: "info-parking", url: `${MAIN_SITE}/parking/` },
];

export const INFO_MORE: InfoCard[] = [
    { key: "moto", icon: "moto", image: "info-moto", url: `${MAIN_SITE}/moto/` },
    { key: "beaches", icon: "umbrella", image: "info-beaches", url: `${MAIN_SITE}/beaches/` },
    { key: "blog", icon: "book", image: "info-blog", url: `${MAIN_SITE}/blog/` },
];

/**
 * The Naples Airport shuttle (Pintour).
 * `status` is what the operator's booking site showed when someone last looked:
 * "running" (daily), "winter" (reduced winter timetable) or "paused" (no rides sold).
 * The site only shows this in the browser, so it is updated here by hand, with the date.
 * 2026-11-29: the booking page says "Rides will be back soon" and sells no rides.
 * /api/shuttle-status separately checks that the booking site responds at all.
 */
export const SHUTTLE = {
    image: "info-shuttle",
    book: "https://shuttlebus.pintourbus.com",
    status: { state: "paused" as "running" | "winter" | "paused", checked: "2026-11-29" },
};
