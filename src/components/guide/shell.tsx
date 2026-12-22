"use client";

import Image from "next/image";
import { useRef, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { PLANS } from "@/data/guide-meta";
import { planComplete } from "@/lib/guide/game";
import { GOLD_LEMON_IMAGE, LEMON_IMAGE } from "./golden-lemon";
import { useGuide } from "./guide-context";
import { Icon, type IconName } from "./icons";
import { LanguageMenu } from "./language-menu";
import { TabLink, useOpenTab, useTab } from "./tab-view";
import { setRootTheme, withThemeTransition } from "./theme";

const noop = () => () => {};
/** False on the server and during hydration, true afterwards. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export function TopBar() {
    const { t } = useGuide();
    const { resolvedTheme, systemTheme, setTheme } = useTheme();
    // The theme is only known in the browser; until then the label must match the server's.
    const dark = useHydrated() && resolvedTheme === "dark";

    return (
        <header className="g-top g-wrap">
            <TabLink className="g-brand" href="/">
                <Image src="/images/icon.png" alt="" width={32} height={32} />
                <span>Amalfi.Day</span>
            </TabLink>
            <LanguageMenu className="g-pill-btn" />
            <button
                type="button"
                className="g-pill-btn"
                aria-label={t(dark ? "navbar.lightMode" : "navbar.darkMode")}
                onClick={(event) => {
                    const next = dark ? "light" : "dark";
                    const box = event.currentTarget.getBoundingClientRect();
                    withThemeTransition(
                        () => {
                            setRootTheme(next); // so the change is on screen inside the transition
                            // A choice that matches the phone means "follow the phone", so light chosen by day does not stay on at night.
                            setTheme(next === systemTheme ? "system" : next);
                        },
                        { x: box.left + box.width / 2, y: box.top + box.height / 2 },
                    );
                }}
            >
                <Icon name="moon" />
            </button>
        </header>
    );
}

const TABS: { href: string; key: string; icon?: IconName }[] = [
    { href: "/", key: "today", icon: "sun" },
    { href: "/places", key: "places", icon: "pin" },
    { href: "/info", key: "info", icon: "ticket" },
    { href: "/list", key: "list", icon: "list" },
    { href: "/greg", key: "greg" },
];

/** Bottom bar on a phone, left rail on a wide screen. The first tab is the brand's own word. */
export function TabBar() {
    const { t, state } = useGuide();
    const path = useTab();
    const openTab = useOpenTab();
    const pending = [...state.saved].filter((id) => !state.done.has(id)).length;
    const pressed = useRef<string | null>(null);
    const handledAt = useRef(-Infinity);

    /**
     * A touch counts when the finger lifts over the tab it came down on. The browser's
     * own click is stricter: it is dropped when the finger slides a little on the way.
     */
    const onPointerUp = (event: React.PointerEvent<HTMLAnchorElement>, href: string) => {
        if (event.pointerType !== "touch" || pressed.current !== href) return;
        pressed.current = null;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top - 8) return;
        handledAt.current = event.timeStamp;
        openTab(href);
    };

    return (
        <nav className="g-tabs" aria-label="Amalfi.Day">
            {TABS.map((tab) => (
                <TabLink
                    key={tab.key}
                    href={tab.href}
                    aria-current={path === tab.href ? "page" : undefined}
                    draggable={false}
                    onPointerDown={() => {
                        pressed.current = tab.href;
                    }}
                    onPointerCancel={() => {
                        pressed.current = null;
                    }}
                    onPointerUp={(event) => onPointerUp(event, tab.href)}
                    onClick={(event) => {
                        // The click that follows a touch we have already acted on.
                        if (event.timeStamp - handledAt.current < 700) event.preventDefault();
                    }}
                >
                    {tab.key === "greg" ? (
                        <Image src="/guide-v2/greg.webp" alt="" width={24} height={24} />
                    ) : (
                        <Icon name={tab.icon!} />
                    )}
                    {tab.key === "today" ? (
                        <span aria-label="today">to<b>DAY</b></span>
                    ) : (
                        <span>{t(`guide.tab.${tab.key}`)}</span>
                    )}
                    {tab.key === "list" && pending ? <i className="g-badge">{pending}</i> : null}
                </TabLink>
            ))}
        </nav>
    );
}

/**
 * The lemon that floats above the tab bar and leads to the ready days, with a
 * mark of how many day stamps are earned. With all of them it is the same lemon in gold.
 */
export function LemonButton() {
    const { state, t } = useGuide();
    const path = useTab();
    if (path === "/days") return null;
    const earned = PLANS.filter((plan) => planComplete(plan, state.done)).length;
    const gold = earned === PLANS.length;
    return (
        <TabLink
            className="g-lemon"
            href="/days"
            data-gold={gold}
            aria-label={`${t("guide.days.title")}: ${t("guide.days.progress", { n: earned, m: PLANS.length })}`}
        >
            <Image key={gold ? "gold" : "plain"} src={gold ? GOLD_LEMON_IMAGE : LEMON_IMAGE} alt="" width={76} height={76} />
            <span className="g-lemon-mark">
                <Icon name="check" />
                {earned}/{PLANS.length}
            </span>
        </TabLink>
    );
}
