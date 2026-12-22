import type { SunTimes } from "./time";

/** The sky card in its own units: its width, its full height, and the level of the sea, as painted under the far tower. */
export const SKY = { width: 360, height: 278, horizon: 227 };

const DAY = 1440;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 at `a`, 1 at `b`, eased at both ends. */
const smooth = (a: number, b: number, v: number) => {
    const k = clamp((v - a) / (b - a));
    return k * k * (3 - 2 * k);
};
/** Rises from `a` to `b`, falls from `c` to `d`. */
const swell = (a: number, b: number, c: number, d: number, v: number) => smooth(a, b, v) * (1 - smooth(c, d, v));

/**
 * The way across the sky, for the sun by day and the moon by night. One swing
 * with no level stretch: out of the sea on the left, up along the outline of the
 * town, over the crest just before the bell tower, and down behind the houses.
 * x runs evenly with time, so a finger dragged across the sky keeps pace with it.
 */
export function skyPath(u: number): [number, number] {
    const swing = Math.sin(Math.PI * Math.pow(clamp(u), 1.12));
    return [24 + 312 * u, SKY.horizon + 17 - 201 * Math.pow(Math.max(0, swing), 1.25)];
}

export type SkyLook = {
    /** Places across and down the card, as shares of its size. */
    sun: [number, number];
    moon: [number, number];
    sunUp: number;
    moonUp: number;
    /** How low the sun is: 1 at the water, 0 when it stands high. */
    low: number;
    /** Strength of each painted sky. */
    dawn: number;
    golden: number;
    dusk: number;
    night: number;
    /** Strength of the town's night picture. */
    town: number;
    /** Three groups of lights that come on one after another, from the bell tower down to the street lamps. */
    lights: [number, number, number];
    /** Shade on the side of the town that is turned away from the sun. */
    shadeLeft: number;
    shadeRight: number;
    /** The clouds move with the clock, 0 to 1 over a day. */
    drift: number;
};

export function skyLook(minute: number, { rise, set }: SunTimes): SkyLook {
    const share = (minute - rise) / (set - rise);
    // The night runs over midnight: before sunrise it is still yesterday's.
    const sinceSet = minute >= rise ? minute - set : minute + DAY - set;
    const nightShare = sinceSet / (rise + DAY - set);
    const [sx, sy] = skyPath(clamp(share));
    const [mx, my] = skyPath(clamp(nightShare));
    const night = Math.max(1 - smooth(rise - 60, rise - 20, minute), smooth(set + 15, set + 55, minute));
    // The town turns to its night picture before the sky does, while the sunset is still pink.
    const town = Math.max(1 - smooth(rise - 60, rise - 20, minute), smooth(set - 62, set - 22, minute));
    const lightAt = (order: number) =>
        Math.max(1 - smooth(rise - 50 + order * 8, rise - 40 + order * 8, minute), smooth(set - 75 + order * 14, set - 63 + order * 14, minute));
    const sunUp = share >= 0 && share <= 1 ? 1 : 0;
    const low = 1 - clamp((SKY.horizon - sy) / 150);
    return {
        sun: [sx / SKY.width, sy / SKY.height],
        moon: [mx / SKY.width, my / SKY.height],
        sunUp,
        moonUp: sunUp ? 0 : night,
        low,
        dawn: swell(rise - 45, rise - 5, rise + 25, rise + 100, minute),
        golden: swell(set - 110, set - 35, set + 10, set + 40, minute),
        dusk: Math.max(swell(rise - 70, rise - 40, rise - 30, rise, minute), swell(set - 5, set + 22, set + 40, set + 70, minute)),
        night,
        town,
        lights: [lightAt(0), lightAt(1), lightAt(2)],
        shadeLeft: sunUp * smooth(0.55, 0.95, share),
        shadeRight: sunUp * (1 - smooth(0.05, 0.45, share)),
        drift: minute / DAY,
    };
}

/** The look as CSS custom properties, read by the .g-sky rules in guide.css. */
export function skyVars(minute: number, sun: SunTimes): Record<`--${string}`, string> {
    const look = skyLook(minute, sun);
    const n = (v: number) => v.toFixed(4);
    const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
    return {
        "--sun-x": pct(look.sun[0]),
        "--sun-y": pct(look.sun[1]),
        "--sun-up": n(look.sunUp),
        "--sun-low": n(look.low),
        "--moon-x": pct(look.moon[0]),
        "--moon-y": pct(look.moon[1]),
        "--moon-up": n(look.moonUp),
        "--dawn": n(look.dawn),
        "--golden": n(look.golden),
        "--dusk": n(look.dusk),
        "--night": n(look.night),
        "--town": n(look.town),
        "--light-1": n(look.lights[0]),
        "--light-2": n(look.lights[1]),
        "--light-3": n(look.lights[2]),
        "--shade-l": n(look.shadeLeft),
        "--shade-r": n(look.shadeRight),
        "--drift": pct(-look.drift),
    };
}

/** The lit part of the moon as an SVG path around 0,0. `phase` is SunCalc's: 0 new, 0.5 full. */
export function moonPath(phase: number, r: number): string {
    // A hair of light is kept near the new moon, so the sky never loses it.
    const p = Math.min(0.94, Math.max(0.06, phase));
    const waxing = p < 0.5;
    const bulge = Math.cos(2 * Math.PI * p) * r;
    const outer = waxing ? 1 : 0;
    const inner = bulge > 0 === waxing ? 0 : 1;
    return `M0 ${-r}A${r} ${r} 0 0 ${outer} 0 ${r}A${Math.abs(bulge).toFixed(2)} ${r} 0 0 ${inner} 0 ${-r}Z`;
}
