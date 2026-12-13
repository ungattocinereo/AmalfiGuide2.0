import { BOOKING_LEMONS, DAILY_AREAS, DAILY_EXTRA, FOLLOW, FOLLOW_LEMONS, GREG_SAYS, GREG_SAYS_LEMONS, RANKS, REWARDS, type DayPlan } from "@/data/guide-meta";
import type { GuidePlace, ServiceKey } from "./types";

export type LemonState = {
    done: ReadonlySet<string>;
    bonus: Record<string, string>;
    says: ReadonlySet<string>;
    booked: Record<string, string>;
    follow: ReadonlySet<string>;
};

/**
 * One lemon per visited place, DAILY_EXTRA more for each finished place of the day,
 * GREG_SAYS_LEMONS for each thing Grisha said, the bonus for each booking with him
 * and FOLLOW_LEMONS for each of his pages followed.
 */
export const lemonCount = ({ done, bonus, says, booked, follow }: LemonState): number =>
    done.size +
    Object.values(bonus).filter((id) => done.has(id)).length * DAILY_EXTRA +
    GREG_SAYS.filter((id) => says.has(id)).length * GREG_SAYS_LEMONS +
    Object.keys(booked).reduce((sum, service) => sum + (BOOKING_LEMONS[service as ServiceKey] ?? 0), 0) +
    FOLLOW.filter(({ id }) => follow.has(id)).length * FOLLOW_LEMONS;

/** Grisha's best friend: did everything he said. Earns the golden lemon. */
export const bestFriend = (says: ReadonlySet<string>): boolean => GREG_SAYS.every((id) => says.has(id));

/** Index into RANKS for a number of lemons. */
export const rankOf = (lemons: number): number => RANKS.reduce((rank, min, i) => (lemons >= min ? i : rank), 0);

/** The reward a rank opens, if any. */
export const rankReward = (rank: number): string | undefined => REWARDS.find(({ at }) => at === RANKS[rank])?.key;

export const planProgress = (plan: DayPlan, done: ReadonlySet<string>): number =>
    plan.stops.filter(([, id]) => done.has(id)).length;

export const planComplete = (plan: DayPlan, done: ReadonlySet<string>): boolean =>
    planProgress(plan, done) === plan.stops.length;

export type Quest = { place: GuidePlace; done: boolean };

/**
 * Today's challenge: one not-yet-visited place, the same all day.
 * `today` is YYYY-MM-DD. Only places in DAILY_AREAS; shops are skipped, and so are swims while the sea is cold.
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
    const pool = places.filter((p) => !done.has(p.id) && DAILY_AREAS.includes(p.area) && p.type !== "shop" && !(p.type === "swim" && coldSea));
    if (!pool.length) return null;
    const dayNumber = Math.floor(Date.parse(today) / 864e5);
    return { place: pool[dayNumber % pool.length], done: false };
}
