"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PLANS } from "@/data/guide-meta";
import { dailyQuest, planComplete } from "@/lib/guide/game";
import { guideStore, useGuideState, useRomeNow, type GuideState } from "@/lib/guide/store";
import { isColdSea, sunTimes, type RomeNow, type SunTimes } from "@/lib/guide/time";
import type { GuidePlace, GuideSection, ServiceKey } from "@/lib/guide/types";
import { GoldenLemon } from "./golden-lemon";

export type Translate = (key: string, values?: Record<string, string | number>) => string;

/** What a toast can offer to do, e.g. undo. */
export type ToastAction = { label: string; run: () => void };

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
    toast: (message: string, action?: ToastAction) => void;
    /** Marks a place visited or not, and hands out lemons and day stamps. */
    visit: (id: string) => void;
    toggleSave: (id: string) => void;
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
    const [message, setMessage] = useState<{ text: string; action?: ToastAction } | null>(null);
    const [request, setRequest] = useState<GuideRequest | null>(null);
    /** True while the "you earned the golden lemon" moment is on screen. */
    const [golden, setGolden] = useState(false);
    const timer = useRef<number | null>(null);

    const all = useMemo(() => sections.flatMap((s) => s.items), [sections]);
    const byId = useMemo(() => Object.fromEntries(all.map((p) => [p.id, p])), [all]);
    const date = now?.date;
    const sun = useMemo(() => (date ? sunTimes() : null), [date]);
    const coldSea = now ? isColdSea(now.month) : false;

    const toast = useCallback((text: string, action?: ToastAction) => {
        setMessage({ text, action });
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setMessage(null), action ? 6000 : 2200);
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
                lemons = 2;
            }
            const done = guideStore.get().done;
            const stamp = PLANS.find((plan, i) => !wasComplete[i] && planComplete(plan, done));
            // The last day stamp earns the golden lemon, which gets its own moment instead of a toast.
            if (stamp && PLANS.every((plan) => planComplete(plan, done))) setGolden(true);
            else toast(stamp ? t("guide.game.stamp", { x: t(`guide.plan.${stamp.key}`) }) : t("guide.game.plus", { n: lemons }));
        },
        [all, now, t, toast],
    );

    const toggleSave = useCallback(
        (id: string) => {
            if (guideStore.toggleSaved(id)) toast(t("guide.act.saved"));
            else toast(t("guide.act.removed"), { label: t("guide.act.undo"), run: () => guideStore.addSaved([id]) });
        },
        [t, toast],
    );

    const openRequest = useCallback((service: ServiceKey, plan?: string) => setRequest({ service, plan }), []);
    const closeRequest = useCallback(() => setRequest(null), []);

    const value = useMemo<GuideContextValue>(
        () => ({ sections, all, byId, state, now, sun, coldSea, t, toast, visit, toggleSave, request, openRequest, closeRequest }),
        [sections, all, byId, state, now, sun, coldSea, t, toast, visit, toggleSave, request, openRequest, closeRequest],
    );

    return (
        <GuideContext.Provider value={value}>
            {children}
            {message ? (
                <div className="g-toast" role="status">
                    {message.text}
                    {message.action ? (
                        <button
                            type="button"
                            onClick={() => {
                                message.action?.run();
                                setMessage(null);
                            }}
                        >
                            {message.action.label}
                        </button>
                    ) : null}
                </div>
            ) : null}
            {golden ? <GoldenLemon onClose={() => setGolden(false)} /> : null}
        </GuideContext.Provider>
    );
}

export function useGuide(): GuideContextValue {
    const value = useContext(GuideContext);
    if (!value) throw new Error("useGuide must be used within GuideProvider");
    return value;
}
