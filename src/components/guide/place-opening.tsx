"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import type { GuidePlace } from "@/lib/guide/types";
import { useGuide } from "./guide-context";
import { PlaceScreen } from "./place-screen";

/**
 * Opening a place without waiting for the network. The guide already holds the name,
 * photo and facts of every place, so a tap puts them on screen at once, as the
 * place page itself. The real page loads underneath and takes over unnoticed.
 */
type Opening = {
    place: GuidePlace;
    href: string;
    /** Set when the guest leafs from place to place: 1 for the next one, -1 for the previous. */
    step?: 1 | -1;
};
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

/** Ids of the places in the list the guest opened a place from, in its order. */
let trail: string[] = [];

/**
 * Whether going back stays in the guide. A guest who came by a link from a chat or a
 * search has another site behind them. Browsers without the Navigation API can only
 * tell that there is something to go back to.
 */
function canGoBack(): boolean {
    const { navigation } = window as Window & { navigation?: { canGoBack: boolean } };
    return navigation ? navigation.canGoBack : window.history.length > 1;
}

/** Closes a place: back to where the guest was, or to the list when that was not the guide. */
export function useLeavePlace() {
    const router = useRouter();
    return () => {
        if (canGoBack()) router.back();
        else router.push("/places");
    };
}

/**
 * Leafs to the next or previous place of the list the guest came from, or of the whole
 * guide. It takes the place of the open one, so closing still leads to the list.
 */
export function useStepPlace() {
    const { all, byId } = useGuide();
    const router = useRouter();
    return (from: GuidePlace, step: 1 | -1) => {
        const ids = trail.length > 1 && trail.includes(from.id) ? trail : all.map((place) => place.id);
        const place = byId[ids[(ids.indexOf(from.id) + step + ids.length) % ids.length]];
        const href = `/place/${place.slug}`;
        set({ opening: { place, href, step }, thumb: null });
        router.replace(href);
    };
}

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
            data-place={place.id}
            // The photo leans towards the pointer: see "Photos under the pointer" in guide.css.
            onPointerMove={(event) => {
                if (event.pointerType !== "mouse") return;
                const { currentTarget: card, clientX, clientY } = event;
                const box = card.getBoundingClientRect();
                card.style.setProperty("--mx", ((clientX - box.left) / box.width - 0.5).toFixed(2));
                card.style.setProperty("--my", ((clientY - box.top) / box.height - 0.5).toFixed(2));
            }}
            onClick={(event) => {
                const image = event.currentTarget.querySelector("img");
                thumb.current = image?.complete && image.naturalWidth ? { id: place.id, src: image.currentSrc } : null;
            }}
            // Runs only when this tab goes to the page, not for "open in a new tab".
            onNavigate={() => {
                // On a place page the links are only a few suggestions: keep the list the guest came from.
                if (!document.querySelector(".g-place")) {
                    const links = document.querySelectorAll<HTMLElement>("#guide-content [data-place]");
                    trail = [...new Set([...links].map((link) => link.dataset.place!))];
                }
                set({ opening: { place, href }, thumb: thumb.current });
            }}
        />
    );
}

function OpeningScreen({ opening }: { opening: Opening }) {
    const pathname = usePathname();
    const router = useRouter();
    const leave = useLeavePlace();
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
        // Leafing replaces the open place, so there too one step back is the list.
        if (arrived || opening.step) leave();
        // Going to the page we are on drops the one still loading.
        else router.replace(pathname, { scroll: false });
    };

    return (
        <div className={opening.step === -1 ? "g-app g-opening g-opening-prev" : "g-app g-opening"}>
            <PlaceScreen place={opening.place} preview onBack={cancel} />
        </div>
    );
}

export function PlaceOpening() {
    const { opening } = useStore();
    return opening ? <OpeningScreen key={opening.href} opening={opening} /> : null;
}
