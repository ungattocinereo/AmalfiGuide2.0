"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { BOOKING_LEMONS, DAILY_EXTRA, FOLLOW_LEMONS, GREG_SAYS_LEMONS, PLANS } from "@/data/guide-meta";
import { bestFriend, dailyQuest, planComplete } from "@/lib/guide/game";
import { guideStore, useGuideState, useRomeNow, type GuideState } from "@/lib/guide/store";
import { isColdSea, sunTimes, type RomeNow, type SunTimes } from "@/lib/guide/time";
import type { GuidePlace, GuideSection, ServiceKey } from "@/lib/guide/types";
import { GoldenLemon } from "./golden-lemon";

export type Translate = (key: string, values?: Record<string, string | number>) => string;

export type GuideRequest = { service: ServiceKey; plan?: string };

type GuideContextValue = {
    sections: GuideSection[];
    all: GuidePlace[];
    byId: Record<string, GuidePlace>;
    state: GuideState;
    /** null until the page runs in the browser. */
    now: RomeNow | null;
    sun: SunTimes | null;
    coldSea: boolean;
    t: Translate;
    toast: (message: string) => void;
    /** Marks a place visited or not, and hands out lemons and day stamps. */
    visit: (id: string) => void;
    toggleSave: (id: string) => void;
    /** Ticks one of GREG_SAYS on or off. The last one earns the golden lemon. */
    toggleSays: (id: string) => void;
    /** A note from Grisha was opened on a place page. */
    found: (id: string) => void;
    /** A request reached Greg: the first one for a service may earn its lemons. */
    booked: (service: ServiceKey) => void;
    /** The guest opened one of Greg's social pages to follow it: lemons the first time. */
    followed: (id: string) => void;
    request: GuideRequest | null;
    openRequest: (service: ServiceKey, plan?: string) => void;
    closeRequest: () => void;
};

const GuideContext = createContext<GuideContextValue | null>(null);

export function useT(): Translate {
    const translate = useTranslations();
    return useCallback(
        (key, values) => {
            try {
                return translate(key as never, values as never) as string;
            } catch {
                return key;
            }
        },
        [translate],
    );
}

export function GuideProvider({ sections, children }: { sections: GuideSection[]; children: ReactNode }) {
    const t = useT();
    const state = useGuideState();
    const now = useRomeNow();
    const [message, setMessage] = useState<string | null>(null);
    const [request, setRequest] = useState<GuideRequest | null>(null);
    /** True while the "you earned the golden lemon" moment is on screen. */
    const [golden, setGolden] = useState(false);
    const timer = useRef<number | null>(null);

    const all = useMemo(() => sections.flatMap((s) => s.items), [sections]);
    const byId = useMemo(() => Object.fromEntries(all.map((p) => [p.id, p])), [all]);
    const date = now?.date;
    const sun = useMemo(() => (date ? sunTimes() : null), [date]);
    const coldSea = now ? isColdSea(now.month) : false;

    const toast = useCallback((text: string) => {
        setMessage(text);
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setMessage(null), 2200);
    }, []);
    useEffect(() => () => {
        if (timer.current !== null) window.clearTimeout(timer.current);
    }, []);

    const visit = useCallback(
        (id: string) => {
            const before = guideStore.get();
            const on = !before.done.has(id);
            if (!on || !now) {
                guideStore.setDone(id, on);
                return;
            }
            const quest = dailyQuest(all, before.done, before.bonus, now.date, isColdSea(now.month));
            const wasComplete = PLANS.map((plan) => planComplete(plan, before.done));
            guideStore.setDone(id, true);
            guideStore.addDay(now.date);
            let lemons = 1;
            if (quest && !quest.done && quest.place.id === id) {
                guideStore.setBonus(now.date, id);
                lemons += DAILY_EXTRA;
            }
            const done = guideStore.get().done;
            const stamp = PLANS.find((plan, i) => !wasComplete[i] && planComplete(plan, done));
            toast(stamp ? t("guide.game.plusStamp", { n: lemons, x: t(`guide.plan.${stamp.key}`) }) : t("guide.game.plus", { n: lemons }));
        },
        [all, now, t, toast],
    );

    const toggleSave = useCallback(
        (id: string) => {
            if (guideStore.toggleSaved(id)) toast(t("guide.act.saved"));
        },
        [t, toast],
    );

    const toggleSays = useCallback(
        (id: string) => {
            guideStore.setFound(id);
            if (!guideStore.toggleSays(id)) return;
            // Everything Grisha said is done: the golden lemon gets its own moment instead of a toast.
            if (bestFriend(guideStore.get().says)) setGolden(true);
            else toast(t("guide.game.plus", { n: GREG_SAYS_LEMONS }));
        },
        [t, toast],
    );

    const found = useCallback((id: string) => {
        guideStore.setFound(id);
    }, []);

    const booked = useCallback(
        (service: ServiceKey) => {
            const lemons = BOOKING_LEMONS[service];
            if (lemons && now && guideStore.setBooked(service, now.date)) toast(t("guide.game.plus", { n: lemons }));
        },
        [now, t, toast],
    );

    const followed = useCallback(
        (id: string) => {
            if (guideStore.setFollow(id)) toast(t("guide.game.plus", { n: FOLLOW_LEMONS }));
        },
        [t, toast],
    );

    const openRequest = useCallback((service: ServiceKey, plan?: string) => setRequest({ service, plan }), []);
    const closeRequest = useCallback(() => setRequest(null), []);

    const value = useMemo<GuideContextValue>(
        () => ({ sections, all, byId, state, now, sun, coldSea, t, toast, visit, toggleSave, toggleSays, found, booked, followed, request, openRequest, closeRequest }),
        [sections, all, byId, state, now, sun, coldSea, t, toast, visit, toggleSave, toggleSays, found, booked, followed, request, openRequest, closeRequest],
    );

    return (
        <GuideContext.Provider value={value}>
            {children}
            {message ? <div className="g-toast" role="status">{message}</div> : null}
            {golden ? <GoldenLemon onClose={() => setGolden(false)} /> : null}
        </GuideContext.Provider>
    );
}

export function useGuide(): GuideContextValue {
    const value = useContext(GuideContext);
    if (!value) throw new Error("useGuide must be used within GuideProvider");
    return value;
}
