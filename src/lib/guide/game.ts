import { RANKS, type DayPlan } from "@/data/guide-meta";
import type { GuidePlace } from "./types";

/** One lemon per visited place, one more for each finished daily challenge. */
export const lemonCount = (done: ReadonlySet<string>, bonus: Record<string, string>): number =>
    done.size + Object.values(bonus).filter((id) => done.has(id)).length;

/** Index into RANKS for a number of lemons. */
export const rankOf = (lemons: number): number => RANKS.reduce((rank, min, i) => (lemons >= min ? i : rank), 0);

export const planProgress = (plan: DayPlan, done: ReadonlySet<string>): number =>
    plan.stops.filter(([, id]) => done.has(id)).length;

export const planComplete = (plan: DayPlan, done: ReadonlySet<string>): boolean =>
    planProgress(plan, done) === plan.stops.length;

export type Quest = { place: GuidePlace; done: boolean };

/**
 * Today's challenge: one not-yet-visited place, the same all day.
 * `today` is YYYY-MM-DD. Shops are skipped, and so are swims while the sea is cold.
 */
export function dailyQuest(
    places: GuidePlace[],
    done: ReadonlySet<string>,
    bonus: Record<string, string>,
    today: string,
    coldSea: boolean,
): Quest | null {
    const finished = bonus[today];
    if (finished && done.has(finished)) {
        const place = places.find((p) => p.id === finished);
        if (place) return { place, done: true };
    }
    const pool = places.filter((p) => !done.has(p.id) && p.type !== "shop" && !(p.type === "swim" && coldSea));
    if (!pool.length) return null;
    const dayNumber = Math.floor(Date.parse(today) / 864e5);
    return { place: pool[dayNumber % pool.length], done: false };
}
