import { parseOpeningHours, type WeeklyHours } from "@/lib/opening-hours";
import { DAY_KEYS } from "./time";

export type HoursInfo =
    | { open: true; from: number; until: number }
    | { open: false; next: number | null };

const parsed = new Map<string, WeeklyHours>();

const toMinutes = (hhmm: string): number => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
};

/**
 * Is a place open on a given weekday (0 = Monday) and minute of the day?
 * Returns null when the guide lists no hours. When closed, `next` is the
 * next opening time today, or null when it does not open again today.
 */
export function hoursInfo(hours: string | undefined, day: number, min: number): HoursInfo | null {
    if (!hours) return null;
    let week = parsed.get(hours);
    if (!week) {
        week = parseOpeningHours(hours);
        parsed.set(hours, week);
    }
    const today = week[DAY_KEYS[day]];
    if (today === "closed") return { open: false, next: null };
    let next: number | null = null;
    for (const interval of today) {
        const from = toMinutes(interval.open);
        let until = toMinutes(interval.close);
        if (until <= from) until += 24 * 60;
        if (min >= from && min < until) return { open: true, from, until };
        if (from > min && (next === null || from < next)) next = from;
    }
    return { open: false, next };
}
