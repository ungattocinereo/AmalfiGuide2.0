import type { SunTimes } from "./time";

/** The sky card in its own units: its width, its full height, and the waterline the sun rises from. */
export const SKY = { width: 360, height: 278, horizon: 243 };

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
 * The way across the sky, for the sun by day and the moon by night. It lifts slowly
 * out of the sea, climbs in the open sky beside the town, glides over the roofs,
 * passes behind the bell tower and settles back into the water.
 * x runs evenly with time, so a finger dragged across the sky keeps pace with it.
 */
export function skyPath(u: number): [number, number] {
    const k = clamp(Math.min(u, 1 - u) / 0.34);
    const climb = 0.6 * k * k * (3 - 2 * k) + 0.4 * k * (2 - k);
    const height = -0.08 + climb + 0.08 * Math.sin(Math.PI * clamp(u));
    return [24 + 312 * u, SKY.horizon - 198 * height];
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
    const lightAt = (order: number) =>
        Math.max(1 - smooth(rise - 50 + order * 8, rise - 40 + order * 8, minute), smooth(set + 2 + order * 12, set + 12 + order * 12, minute));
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
