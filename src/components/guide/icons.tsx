import { faAirbnb, faFacebook, faGoogle, faInstagram } from "@fortawesome/free-brands-svg-icons";
import type { ReactNode } from "react";

/** The guide's own line icons, drawn on a 24px grid. */
const SYMBOLS = {
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></>,
    sunrise: <path d="M3 17.5h3.5M17.5 17.5H21M7.5 17.5a4.5 4.5 0 0 1 9 0zM5.2 10.7l1.5 1.5M18.8 10.7l-1.5 1.5M7 21h10M12 9.5V3M9.2 5.6 12 2.8l2.8 2.8" />,
    sunset: <path d="M3 17.5h3.5M17.5 17.5H21M7.5 17.5a4.5 4.5 0 0 1 9 0zM5.2 10.7l1.5 1.5M18.8 10.7l-1.5 1.5M7 21h10M12 2.8v6.5M9.2 6.7 12 9.5l2.8-2.8" />,
    pin: <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
    route: <><circle cx="6" cy="18" r="2.2" /><circle cx="18" cy="6" r="2.2" /><path d="M8.2 18H14a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h5.8" /></>,
    mark: <path d="M6.5 4h11v16.5l-5.5-4-5.5 4z" />,
    search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    out: <path d="M8 16 16 8M9 8h7v7" />,
    next: <path d="m9 5 7 7-7 7" />,
    back: <path d="m15 5-7 7 7 7" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    share: <path d="M12 15V4M8 7.5 12 4l4 3.5M5 12.5V19h14v-6.5" />,
    globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.7 2.4 2.7 14.6 0 17M12 3.5c-2.7 2.4-2.7 14.6 0 17" /></>,
    moon: <path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7z" />,
    ferry: <path d="m4 14.5 1.6 4h12.8l1.6-4-8-3-8 3zM7 13.4V8h10v5.4M12 5v3M3 21.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1" />,
    bus: <><rect x="5" y="4" width="14" height="13" rx="2.5" /><path d="M5 11h14M8 20v-3M16 20v-3M8.5 14h.01M15.5 14h.01" /></>,
    plane: <path d="M3.5 13.5 21 5l-4.5 15-3.8-6.2-9.2-.3zM12.7 13.8 21 5" />,
    go: <path d="M20 4 4 10.5l6.5 2.5L13 19.5 20 4z" />,
    eat: <path d="M6 3v6a2.5 2.5 0 0 0 5 0V3M8.5 3v18M17 21V3c-2 1.5-3 4.5-3 8v2h3" />,
    see: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>,
    hike: <path d="M2.5 19.5 9.5 6.5l4 7 2.2-3.2 5.800 9.2z" />,
    swim: <path d="M3 8.5c2 0 2-1.5 4.5-1.5S10 8.5 12 8.5s2-1.5 4.5-1.5S19 8.5 21 8.5M3 13.5c2 0 2-1.5 4.5-1.5s2.5 1.5 4.5 1.5 2-1.5 4.5-1.5 2.5 1.5 4.5 1.5M3 18.5c2 0 2-1.5 4.5-1.5s2.5 1.5 4.5 1.5 2-1.5 4.5-1.5 2.5 1.5 4.5 1.5" />,
    shop: <path d="M5 8h14l-1 12.5H6L5 8zM9 8V6.5a3 3 0 0 1 6 0V8" />,
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    list: <path d="m3.5 6.5 1.5 1.5L7.5 5.5M3.5 12.5 5 14l2.5-2.5M3.5 18.5 5 20l2.5-2.5M11 7h9.5M11 13h9.5M11 19h9.5" />,
    lemon: <><ellipse cx="12" cy="12" rx="7.6" ry="5.6" transform="rotate(-35 12 12)" /><path d="m18.2 7.6 1.7-1.5M5.8 16.4l-1.7 1.5" fill="none" /></>,
    taxi: <path d="M5 17v2M19 17v2M3.5 17h17v-4.5l-2-5.5h-13l-2 5.5zM3.5 12.5h17M7.5 14.8h.01M16.5 14.8h.01" />,
    guide: <><circle cx="12" cy="7" r="3.2" /><path d="M5.5 20.5c.6-4 3.2-6 6.5-6s5.900 2 6.5 6" /></>,
    ticket: <path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h14a1.5 1.5 0 0 1 1.5 1.5v2a1.8 1.8 0 0 0 0 3.6v2A1.5 1.5 0 0 1 19 17.6H5a1.5 1.5 0 0 1-1.5-1.5v-2a1.8 1.8 0 0 0 0-3.6zM14.5 7.5v2M14.5 11.5v2M14.5 15.5v2" />,
    luggage: <><rect x="6" y="8" width="12" height="11.5" rx="2" /><path d="M9.5 8V5h5v3M9.5 11.5V16M14.5 11.5V16M8.5 21.5v-2M15.5 21.5v-2" /></>,
    spark: <path d="m11 3.5 1.9 5.1 5.100 1.9-5.100 1.9L11 17.5l-1.900-5.100L4 10.5l5.100-1.900zM18.5 15.500l.8 2.2 2.2.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z" />,
    walk: <><circle cx="13" cy="4.5" r="1.8" /><path d="m9 21 2.5-6-2-3 1.5-4.5 3 1.500 1.500 3 3 1M11 7.500 7.500 9l-1 3.500M13.500 15l2 2.500.5 3.500" /></>,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
    copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M5.5 15.5h-1v-11h11v1" /></>,
    send: <path d="M12 19V6M6.5 11.5 12 6l5.500 5.500" />,
    home: <path d="M4 11.5 12 4.5l8 7M6 10v9.5h12V10M10 19.5v-5h4v5" />,
    bed: <><path d="M3.5 6.5v12M3.5 15h17M20.5 18.5V13a3 3 0 0 0-3-3H11v5" /><circle cx="7.2" cy="11.6" r="1.6" /></>,
    parking: <><rect x="4.5" y="4.5" width="15" height="15" rx="3.5" /><path d="M10 16.5v-9h3a2.6 2.6 0 0 1 0 5.2h-3" /></>,
    moto: <><circle cx="6" cy="16.5" r="2.5" /><circle cx="18" cy="16.5" r="2.5" /><path d="M8.5 16.5h7L14 9.5h-2.5M14 9.5l2.5-2M6 14l4-1 2 3.5" /></>,
    umbrella: <path d="M3.5 12a8.5 8.5 0 0 1 17 0zM12 12v7a2 2 0 0 1-4 0M12 3.5v-1" />,
    book: <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof SYMBOLS;

/** Rendered once per page; icons reference its symbols. */
export function IconSprite() {
    return (
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
            {Object.entries(SYMBOLS).map(([name, shape]) => (
                <symbol key={name} id={`g-${name}`} viewBox="0 0 24 24">{shape}</symbol>
            ))}
        </svg>
    );
}

/** Decorative unless `label` is given, in which case it is announced as an image. */
export function Icon({ name, className, label }: { name: IconName; className?: string; label?: string }) {
    return (
        <svg
            className={className ? `g-i ${className}` : "g-i"}
            role={label ? "img" : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        >
            <use href={`#g-${name}`} />
        </svg>
    );
}

const BRANDS = { google: faGoogle, instagram: faInstagram, facebook: faFacebook, airbnb: faAirbnb };

export type BrandName = keyof typeof BRANDS;

export const isBrand = (name: string): name is BrandName => name in BRANDS;

/** A brand's own mark, drawn in the current text colour. Always decorative: the link text names the brand. */
export function BrandIcon({ name }: { name: BrandName }) {
    const [width, height, , , path] = BRANDS[name].icon;
    return (
        <svg className="g-bi" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
            <path d={path as string} fill="currentColor" />
        </svg>
    );
}
