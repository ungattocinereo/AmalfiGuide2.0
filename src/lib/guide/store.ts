import { useMemo, useSyncExternalStore } from "react";
import { romeNow, type RomeNow } from "./time";

/**
 * What the guest has saved and visited. Kept in this browser only
 * (localStorage), never sent anywhere.
 */
export type GuideState = {
    saved: ReadonlySet<string>;
    done: ReadonlySet<string>;
    /** date (YYYY-MM-DD) -> place id of a finished daily challenge */
    bonus: Record<string, string>;
    /** dates with at least one visit, oldest first */
    days: string[];
    /** today's packing ticks; another date means the list has reset */
    pack: { date: string; items: string[] };
    /** "Grisha says" ids the guest has done */
    says: ReadonlySet<string>;
    /** "Grisha says" ids the guest has found on a place page */
    found: ReadonlySet<string>;
    /** service -> date (YYYY-MM-DD) of the first request sent for it */
    booked: Record<string, string>;
    /** social pages of Greg the guest followed */
    follow: ReadonlySet<string>;
};

const KEY = {
    saved: "amalfi.saved",
    done: "amalfi.done",
    bonus: "amalfi.bonus",
    days: "amalfi.days",
    pack: "amalfi.pack",
    says: "amalfi.says",
    found: "amalfi.found",
    booked: "amalfi.booked",
    follow: "amalfi.follow",
} as const;

const EMPTY: GuideState = { saved: new Set(), done: new Set(), bonus: {}, days: [], pack: { date: "", items: [] }, says: new Set(), found: new Set(), booked: {}, follow: new Set() };

function load<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
        return fallback;
    }
}

function save(key: string, value: unknown) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Private mode or a full disk: the guide still works for this visit.
    }
}

let state: GuideState | null = null;
const listeners = new Set<() => void>();

function current(): GuideState {
    if (!state) {
        state = {
            saved: new Set(load<string[]>(KEY.saved, [])),
            done: new Set(load<string[]>(KEY.done, [])),
            bonus: load<Record<string, string>>(KEY.bonus, {}),
            days: load<string[]>(KEY.days, []),
            pack: load(KEY.pack, EMPTY.pack),
            says: new Set(load<string[]>(KEY.says, [])),
            found: new Set(load<string[]>(KEY.found, [])),
            booked: load<Record<string, string>>(KEY.booked, {}),
            follow: new Set(load<string[]>(KEY.follow, [])),
        };
    }
    return state;
}

function update(patch: Partial<GuideState>) {
    state = { ...current(), ...patch };
    if (patch.saved) save(KEY.saved, [...patch.saved]);
    if (patch.done) save(KEY.done, [...patch.done]);
    if (patch.bonus) save(KEY.bonus, patch.bonus);
    if (patch.days) save(KEY.days, patch.days);
    if (patch.pack) save(KEY.pack, patch.pack);
    if (patch.says) save(KEY.says, [...patch.says]);
    if (patch.found) save(KEY.found, [...patch.found]);
    if (patch.booked) save(KEY.booked, patch.booked);
    if (patch.follow) save(KEY.follow, [...patch.follow]);
    for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
    const onStorage = (event: StorageEvent) => {
        if (event.key && !Object.values(KEY).includes(event.key as (typeof KEY)[keyof typeof KEY])) return;
        state = null; // another tab changed it: read again
        listener();
    };
    listeners.add(listener);
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
}

/** Empty on the server and during hydration, then the guest's own state. */
export function useGuideState(): GuideState {
    return useSyncExternalStore(subscribe, current, () => EMPTY);
}

const toggled = (set: ReadonlySet<string>, id: string): Set<string> => {
    const next = new Set(set);
    if (!next.delete(id)) next.add(id);
    return next;
};

export const guideStore = {
    get: current,
    toggleSaved(id: string): boolean {
        const saved = toggled(current().saved, id);
        update({ saved });
        return saved.has(id);
    },
    addSaved(ids: string[]) {
        update({ saved: new Set([...current().saved, ...ids]) });
    },
    setDone(id: string, on: boolean) {
        const done = new Set(current().done);
        if (on) done.add(id);
        else done.delete(id);
        update({ done });
    },
    setBonus(date: string, id: string) {
        update({ bonus: { ...current().bonus, [date]: id } });
    },
    addDay(date: string) {
        if (!current().days.includes(date)) update({ days: [...current().days, date] });
    },
    /** Returns true when the id is now done. */
    toggleSays(id: string): boolean {
        const says = toggled(current().says, id);
        update({ says });
        return says.has(id);
    },
    /** Returns true the first time a note is found. */
    setFound(id: string): boolean {
        if (current().found.has(id)) return false;
        update({ found: new Set([...current().found, id]) });
        return true;
    },
    /** Returns true the first time a service is booked. */
    setBooked(service: string, date: string): boolean {
        if (current().booked[service]) return false;
        update({ booked: { ...current().booked, [service]: date } });
        return true;
    },
    /** Returns true the first time a page is followed. */
    setFollow(id: string): boolean {
        if (current().follow.has(id)) return false;
        update({ follow: new Set([...current().follow, id]) });
        return true;
    },
    togglePack(date: string, item: string) {
        const pack = current().pack;
        const items = pack.date === date ? pack.items : [];
        update({ pack: { date, items: items.includes(item) ? items.filter((x) => x !== item) : [...items, item] } });
    },
};

const tick = (listener: () => void) => {
    const id = window.setInterval(listener, 20_000);
    return () => window.clearInterval(id);
};
const nowKey = () => {
    const now = romeNow();
    return `${now.date}|${now.day}|${now.min}`;
};

/**
 * The current time in Atrani, refreshed each minute. null on the server and
 * during hydration, so time-dependent parts render only in the browser.
 */
export function useRomeNow(): RomeNow | null {
    const key = useSyncExternalStore(tick, nowKey, () => null);
    return useMemo(() => {
        if (!key) return null;
        const [date, day, min] = key.split("|");
        return { date, day: Number(day), min: Number(min), month: Number(date.slice(5, 7)) };
    }, [key]);
}
