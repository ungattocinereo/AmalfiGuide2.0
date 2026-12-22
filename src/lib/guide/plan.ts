import { hoursInfo, type HoursInfo } from "./hours";
import { dayParts, type DayPartKey, type SunTimes } from "./time";
import type { GuidePlace } from "./types";

export type PlanContext = {
    sun: SunTimes;
    coldSea: boolean;
    /** Ids of places the guest has already visited: they are ranked lower. */
    done: ReadonlySet<string>;
};

export type PlanPick = { place: GuidePlace; hours: HoursInfo | null };
export type PlannedPart = { key: DayPartKey; from: number; to: number; picks: PlanPick[] };

/** How well a place fits a part of the day. Zero or less: do not suggest it. */
function score(key: DayPartKey, place: GuidePlace, hours: HoursInfo | null, from: number, day: number, ctx: PlanContext): number {
    const duration = parseFloat(place.duration ?? "") * 60 || 0;
    const open = hours !== null; // places closed at this time are filtered out before scoring
    const hikeFits = place.type === "hike" && from + duration < ctx.sun.set - 20;
    const swim = place.type === "swim" && !ctx.coldSea;
    let s = 0;
    if (key === "morning") {
        if (place.best === "morning") s += 4;
        if (hikeFits) s += 3;
        if (swim) s += place.slot === "morning" ? 3.5 : 2.5;
        if (place.type === "eat" && open && hoursInfo(place.hours, day, 510)?.open) s += 2.5;
        if (place.type === "see" && !place.best) s += 1.2;
    } else if (key === "midday") {
        if (place.type === "eat" && open) s += 3;
        if (swim) s += 2.5;
        if (place.type === "see") s += open ? 1.5 : 1;
        if (place.type === "shop" && open) s += 0.8;
        if (hikeFits && duration <= 90) s += 1.2;
    } else if (key === "afternoon") {
        if (hikeFits) s += 2.5;
        if (place.type === "see") s += 2;
        if (place.type === "shop" && open) s += 1;
        if (place.type === "eat" && open) s += 1;
    } else if (key === "golden") {
        if (place.best === "sunset") s += 5;
        if (place.sunsetHint) s += 2;
        if (place.type === "see") s += 1.5;
        if (hikeFits && duration <= 60) s += 1.5;
        if (place.type === "eat" && open) s += 1.2;
    } else if (key === "evening") {
        if (place.type === "eat" && open) s += 3.5;
        if (place.type === "shop" && open) s += 0.5;
    }
    if (s > 0 && ctx.done.has(place.id)) s -= 1.5;
    return s;
}

/**
 * Up to three places for each part of a day (0 = Monday), no place twice.
 * With `after` (a minute of that day) only what is still ahead is planned: finished
 * parts are left out, and so are places that have closed by then.
 * The golden hour picks first so the sunset spots are not spent on the morning.
 */
export function planDay(places: GuidePlace[], day: number, ctx: PlanContext, after = 0): PlannedPart[] {
    const parts = dayParts(ctx.sun).filter((p) => p.to > after);
    const used = new Set<string>();
    const picked = new Map<DayPartKey, PlanPick[]>();
    for (const key of ["golden", "morning", "evening", "midday", "afternoon"] as const) {
        const part = parts.find((p) => p.key === key);
        if (!part) continue;
        const middle = Math.max((part.from + part.to) / 2, after);
        const scored: (PlanPick & { score: number })[] = [];
        for (const place of places) {
            if (used.has(place.id)) continue;
            const hours = hoursInfo(place.hours, day, middle);
            if (hours && !hours.open) continue;
            const value = score(key, place, hours, Math.max(part.from, after), day, ctx);
            if (value > 0) scored.push({ place, hours, score: value });
        }
        scored.sort((a, b) => b.score - a.score);
        const list: PlanPick[] = [];
        const perType: Record<string, number> = {};
        for (const candidate of scored) {
            perType[candidate.place.type] = (perType[candidate.place.type] ?? 0) + 1;
            if (perType[candidate.place.type] <= 2) {
                list.push({ place: candidate.place, hours: candidate.hours });
                used.add(candidate.place.id);
            }
            if (list.length === 3) break;
        }
        picked.set(key, list);
    }
    return parts.map((p) => ({ ...p, picks: picked.get(p.key) ?? [] }));
}
