"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ComponentProps } from "react";
import { useLocale } from "next-intl";
import { Link, getPathname, usePathname } from "@/i18n/navigation";
import { ChecklistScreen } from "./checklist-screen";
import { DaysScreen } from "./days-screen";
import { GregScreen } from "./greg-screen";
import { useGuide } from "./guide-context";
import { InfoScreen } from "./info-screen";
import { PlacesScreen } from "./places-screen";
import { TodayScreen } from "./today-screen";

/**
 * The tab screens. The browser holds everything they show from the first page on, so
 * changing tabs asks the network for nothing: only the address changes, and the shell
 * shows the screen that belongs to it. It works the same offline.
 */
const SCREENS: Record<string, { Screen: React.ComponentType; title: string }> = {
    "/": { Screen: TodayScreen, title: "metadata.title" },
    "/places": { Screen: PlacesScreen, title: "guide.tab.places" },
    "/info": { Screen: InfoScreen, title: "guide.info.title" },
    "/list": { Screen: ChecklistScreen, title: "guide.tab.list" },
    "/greg": { Screen: GregScreen, title: "guide.greg.title" },
    "/days": { Screen: DaysScreen, title: "guide.days.title" },
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** True from a tap on a tab until its screen is up. Back and forward keep the browser's own scroll position. */
let arriving = false;

/**
 * The tab the guest has just chosen. The router reports a new address as background work,
 * which waits while the sky on the home screen plays; this puts the screen up at once.
 */
let chosen: { from: string; path: string } | null = null;
const listeners = new Set<() => void>();
function choose(next: typeof chosen) {
    if (next === chosen) return;
    chosen = next;
    listeners.forEach((listener) => listener());
}
const unchoose = () => choose(null);
function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/** The path of the tab on screen. It may be a moment ahead of the router. */
export function useTab(): string {
    const pathname = usePathname();
    const next = useSyncExternalStore(subscribe, () => chosen, () => null);
    return next?.from === pathname ? next.path : pathname;
}

/** Goes to a tab, e.g. "/places" or "/places#sec-2". */
export function useOpenTab() {
    const locale = useLocale();
    const pathname = usePathname();
    const tab = useTab();
    return (href: string) => {
        if (href === tab) {
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        arriving = true;
        // Next.js follows this call, so usePathname and Back stay right.
        window.history.pushState(null, "", getPathname({ href, locale }));
        choose({ from: pathname, path: href.split("#")[0] });
    };
}

/** A link to a tab from inside the guide. A new browser tab still gets a normal page. */
export function TabLink({ href, ...props }: { href: string } & Omit<ComponentProps<typeof Link>, "href" | "prefetch" | "onNavigate">) {
    const openTab = useOpenTab();
    return (
        <Link
            {...props}
            href={href}
            prefetch={false}
            onNavigate={(event) => {
                event.preventDefault();
                openTab(href);
            }}
        />
    );
}

export function TabView() {
    const { t } = useGuide();
    const pathname = usePathname();
    const path = useTab();
    const view = useRef<HTMLDivElement>(null);
    const tab = SCREENS[path];
    const title = tab ? t(tab.title) : null;

    useIsoLayoutEffect(() => {
        if (!arriving) return;
        arriving = false;
        const target = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
        if (target) target.scrollIntoView();
        else window.scrollTo(0, 0);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        view.current?.animate?.([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 180, easing: "cubic-bezier(.2, .8, .2, 1)" });
    }, [path]);
    // The router has caught up, or the guest went back before it did.
    useEffect(() => {
        window.addEventListener("popstate", unchoose);
        return () => {
            window.removeEventListener("popstate", unchoose);
            unchoose();
        };
    }, [pathname]);
    useEffect(() => {
        if (title) document.title = path === "/" ? title : `${title} | Amalfi.Day`;
    }, [path, title]);

    return <div ref={view}>{tab ? <tab.Screen /> : null}</div>;
}
