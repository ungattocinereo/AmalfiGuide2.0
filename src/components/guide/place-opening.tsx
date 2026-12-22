"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { GuidePlace } from "@/lib/guide/types";
import { PlaceScreen } from "./place-screen";

/**
 * Opening a place without waiting for the network. The guide already holds the name,
 * photo and facts of every place, so a tap puts them on screen at once, as the
 * place page itself. The real page loads underneath and takes over unnoticed.
 */
type Opening = { place: GuidePlace; href: string };
type Store = {
    opening: Opening | null;
    /** The small photo the guest tapped, already in the browser: shown until the large one arrives. */
    thumb: { id: string; src: string } | null;
};

/** As long as g-opening in guide.css. */
const OPENING_MS = 200;
const EMPTY: Store = { opening: null, thumb: null };
let store = EMPTY;
const listeners = new Set<() => void>();

function set(next: Partial<Store>) {
    store = { ...store, ...next };
    listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
const useStore = () => useSyncExternalStore(subscribe, () => store, () => EMPTY);
const close = () => {
    if (store.opening) set({ opening: null });
};

/** True while a tapped place is on screen ahead of its page. */
export const isPlaceOpening = () => store.opening !== null;

export function useThumb(place: GuidePlace): string | null {
    const { thumb } = useStore();
    return thumb?.id === place.id ? thumb.src : null;
}

/** A link to a place page. Use it for every card, so they all open the same way. */
export function PlaceLink({ place, ...props }: { place: GuidePlace } & Omit<ComponentProps<typeof Link>, "href" | "onClick" | "onNavigate">) {
    const href = `/place/${place.slug}`;
    const thumb = useRef<Store["thumb"]>(null);
    return (
        <Link
            {...props}
            href={href}
            onClick={(event) => {
                const image = event.currentTarget.querySelector("img");
                thumb.current = image?.complete && image.naturalWidth ? { id: place.id, src: image.currentSrc } : null;
            }}
            // Runs only when this tab goes to the page, not for "open in a new tab".
            onNavigate={() => set({ opening: { place, href }, thumb: thumb.current })}
        />
    );
}

function OpeningScreen({ opening }: { opening: Opening }) {
    const pathname = usePathname();
    const router = useRouter();
    const [settled, setSettled] = useState(false);
    const arrived = pathname === opening.href;

    useEffect(() => {
        const timer = window.setTimeout(() => setSettled(true), OPENING_MS);
        // Back in the browser, or a return to a page the browser kept in memory.
        window.addEventListener("popstate", close);
        window.addEventListener("pagehide", close);
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener("popstate", close);
            window.removeEventListener("pagehide", close);
        };
    }, []);
    useEffect(() => {
        if (arrived && settled) close();
    }, [arrived, settled]);

    const cancel = () => {
        close();
        if (arrived) router.back();
        // Going to the page we are on drops the one still loading.
        else router.replace(pathname, { scroll: false });
    };

    return (
        <div className="g-app g-opening">
            <PlaceScreen place={opening.place} preview onBack={cancel} />
        </div>
    );
}

export function PlaceOpening() {
    const { opening } = useStore();
    return opening ? <OpeningScreen key={opening.href} opening={opening} /> : null;
}
