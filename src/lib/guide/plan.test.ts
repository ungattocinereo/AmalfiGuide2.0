import { describe, expect, it } from "vitest";
import { RANKS, REWARDS } from "@/data/guide-meta";
import { bestFriend, dailyQuest, lemonCount, rankOf, rankReward } from "./game";
import { hoursInfo } from "./hours";
import { planDay } from "./plan";
import { dayParts, hhmm, isColdSea, skyPhase } from "./time";
import type { GuidePlace } from "./types";

const place = (over: Partial<GuidePlace> & Pick<GuidePlace, "id" | "type">): GuidePlace => ({
    slug: over.id,
    name: over.id,
    area: "atrani",
    section: 0,
    image: "/x.webp",
    ai: true,
    category: "",
    tagline: "",
    blurb: "",
    tip: "",
    maps: null,
    sunsetHint: false,
    ...over,
});

const summer = { rise: 335, set: 1230 }; // 05:35 and 20:30
const winter = { rise: 425, set: 997 }; // 07:05 and 16:37

describe("hoursInfo", () => {
    it("reports an open interval and its end", () => {
        expect(hoursInfo("Mon-Sun 12:00-15:00, 19:00-22:30", 0, 13 * 60)).toEqual({ open: true, from: 720, until: 900 });
    });
    it("gives the next opening time between two intervals", () => {
        expect(hoursInfo("Mon-Sun 12:00-15:00, 19:00-22:30", 0, 16 * 60)).toEqual({ open: false, next: 1140 });
    });
    it("respects a closed weekday", () => {
        expect(hoursInfo("Mon-Sun 12:00-23:00, Closed Thu", 3, 13 * 60)).toEqual({ open: false, next: null });
    });
    it("returns null without hours", () => {
        expect(hoursInfo(undefined, 0, 600)).toBeNull();
    });
});

describe("day parts", () => {
    it("keeps five parts in summer", () => {
        expect(dayParts(summer).map((p) => p.key)).toEqual(["morning", "midday", "afternoon", "golden", "evening"]);
    });
    it("ties the golden hour to sunset", () => {
        const golden = dayParts(winter).find((p) => p.key === "golden");
        expect(golden).toMatchObject({ from: 922, to: 1022 });
    });
    it("drops a too-short afternoon", () => {
        expect(dayParts({ rise: 440, set: 960 }).map((p) => p.key)).not.toContain("afternoon");
    });
    it("names the sky phase", () => {
        expect(skyPhase(600, winter)).toBe("day");
        expect(skyPhase(950, winter)).toBe("golden");
        expect(skyPhase(1200, winter)).toBe("night");
    });
    it("formats minutes", () => {
        expect(hhmm(425)).toBe("07:05");
    });
});

describe("planDay", () => {
    const places = [
        place({ id: "beach", type: "swim", slot: "morning" }),
        place({ id: "view", type: "see", best: "sunset" }),
        place({ id: "lunch", type: "eat", hours: "Mon-Sun 12:00-15:00" }),
        place({ id: "dinner", type: "eat", hours: "Mon-Sun 19:00-23:00, Closed Mon" }),
        place({ id: "trail", type: "hike", duration: "2h" }),
    ];
    const ctx = { sun: summer, coldSea: false, done: new Set<string>() };

    it("never suggests a place twice", () => {
        const ids = planDay(places, 1, ctx).flatMap((p) => p.picks.map((x) => x.place.id));
        expect(new Set(ids).size).toBe(ids.length);
    });
    it("puts the sunset view in the golden hour", () => {
        const golden = planDay(places, 1, ctx).find((p) => p.key === "golden");
        expect(golden?.picks[0].place.id).toBe("view");
    });
    it("leaves out places closed at that time or on that day", () => {
        const ids = (day: number) => planDay(places, day, ctx).flatMap((p) => p.picks.map((x) => x.place.id));
        expect(ids(0)).not.toContain("dinner"); // closed on Monday
        expect(ids(1)).toContain("dinner");
        const midday = planDay(places, 1, ctx).find((p) => p.key === "midday");
        expect(midday?.picks.map((x) => x.place.id)).not.toContain("dinner"); // opens at 19:00
    });
    it("hides swimming while the sea is cold", () => {
        const ids = planDay(places, 1, { ...ctx, coldSea: true }).flatMap((p) => p.picks.map((x) => x.place.id));
        expect(ids).not.toContain("beach");
        expect(isColdSea(11)).toBe(true);
        expect(isColdSea(7)).toBe(false);
    });
});

describe("game", () => {
    const none = { says: new Set<string>(), booked: {}, follow: new Set<string>() };
    it("counts a bonus lemon only while the place stays visited", () => {
        expect(lemonCount({ ...none, done: new Set(["a", "b"]), bonus: { "2026-11-29": "a" } })).toBe(3);
        expect(lemonCount({ ...none, done: new Set(["b"]), bonus: { "2026-11-29": "a" } })).toBe(1);
    });
    it("counts what Grisha said and bookings with him", () => {
        const base = { done: new Set<string>(), bonus: {}, follow: new Set<string>() };
        expect(lemonCount({ ...base, says: new Set(["cat", "steps", "unknown"]), booked: {} })).toBe(4);
        expect(lemonCount({ ...base, says: new Set(), booked: { photo: "2026-12-13", walk: "2026-12-13" } })).toBe(15);
    });
    it("counts each followed page once", () => {
        expect(lemonCount({ ...none, done: new Set(), bonus: {}, follow: new Set(["instagram", "facebook", "myspace"]) })).toBe(4);
    });
    it("makes a best friend only of one who did everything Grisha said", () => {
        expect(bestFriend(new Set(["cat"]))).toBe(false);
        expect(bestFriend(new Set(["espresso", "buongiorno", "steps", "cat", "lemon", "swim", "lane"]))).toBe(true);
    });
    it("ranks by lemons", () => {
        expect([0, 2, 3, 6, 10, 15, 21, 22, 40].map(rankOf)).toEqual([0, 0, 1, 2, 3, 4, 4, 5, 5]);
    });
    it("opens every reward with a rank, so the meter has one goal", () => {
        for (const { at } of REWARDS) if (at !== "gold") expect(RANKS).toContain(at);
        expect(rankReward(2)).toBe("limoncello");
        expect(rankReward(1)).toBeUndefined();
    });
    it("picks the place of the day only within walking distance", () => {
        const places = [place({ id: "far", type: "see", area: "ravello" }), place({ id: "near", type: "see", area: "amalfi" })];
        for (const day of ["2026-11-29", "2026-11-30"]) expect(dailyQuest(places, new Set(), {}, day, false)?.place.id).toBe("near");
    });
    it("keeps the same challenge all day and marks it done", () => {
        const places = [place({ id: "a", type: "see" }), place({ id: "b", type: "eat" }), place({ id: "c", type: "shop" })];
        const first = dailyQuest(places, new Set(), {}, "2026-11-29", false);
        expect(first?.done).toBe(false);
        expect(first?.place.type).not.toBe("shop");
        const id = first!.place.id;
        expect(dailyQuest(places, new Set([id]), { "2026-11-29": id }, "2026-11-29", false)).toMatchObject({ done: true, place: { id } });
    });
});
