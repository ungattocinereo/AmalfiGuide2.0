import SunCalc from "suncalc";

/** Atrani, the heart of the guide. All times in the guide are local to it. */
export const ATRANI = { lat: 40.6356, lng: 14.6086 };
export const GUIDE_TIME_ZONE = "Europe/Rome";

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

export type RomeNow = {
    /** YYYY-MM-DD in Atrani. */
    date: string;
    /** 0 = Monday. */
    day: number;
    /** Minutes since local midnight. */
    min: number;
    /** 1-12. */
    month: number;
};

export type SunTimes = { rise: number; set: number };

const partsFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: GUIDE_TIME_ZONE,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});
const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: GUIDE_TIME_ZONE });

export function romeNow(at: Date = new Date()): RomeNow {
    const parts: Record<string, string> = {};
    for (const p of partsFormat.formatToParts(at)) parts[p.type] = p.value;
    const date = dateFormat.format(at);
    return {
        date,
        day: DAY_KEYS.indexOf(parts.weekday.toLowerCase() as (typeof DAY_KEYS)[number]),
        min: Number(parts.hour) * 60 + Number(parts.minute),
        month: Number(date.slice(5, 7)),
    };
}

/** Sunrise and sunset in Atrani, as minutes since local midnight. */
export function sunTimes(at: Date = new Date()): SunTimes {
    const t = SunCalc.getTimes(at, ATRANI.lat, ATRANI.lng);
    return { rise: romeNow(t.sunrise).min, set: romeNow(t.sunset).min };
}

export const hhmm = (min: number): string =>
    `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(Math.round(min) % 60).padStart(2, "0")}`;

export type SkyPhase = "day" | "golden" | "night";

export const skyPhase = (min: number, sun: SunTimes): SkyPhase =>
    min < sun.rise - 30 || min > sun.set + 40 ? "night" : min >= sun.set - 80 ? "golden" : "day";

export type DayPartKey = "morning" | "midday" | "afternoon" | "golden" | "evening";
export type DayPart = { key: DayPartKey; from: number; to: number };

/**
 * The day in parts. Morning starts at sunrise, the golden hour is tied to
 * sunset, and the afternoon is dropped in winter when it would be under half an hour.
 */
export function dayParts(sun: SunTimes): DayPart[] {
    const goldenFrom = Math.max(sun.set - 75, 870);
    const goldenTo = sun.set + 25;
    const parts: DayPart[] = [
        { key: "morning", from: sun.rise, to: 660 },
        { key: "midday", from: 660, to: 870 },
    ];
    if (goldenFrom - 870 >= 30) parts.push({ key: "afternoon", from: 870, to: goldenFrom });
    parts.push({ key: "golden", from: goldenFrom, to: goldenTo }, { key: "evening", from: goldenTo, to: 1380 });
    return parts;
}

/** The sea is too cold for a swim suggestion from November to April. */
export const isColdSea = (month: number): boolean => month >= 11 || month <= 4;
