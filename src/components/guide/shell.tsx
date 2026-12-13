"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { useLanguage } from "@/components/language-context";
import { Link, usePathname } from "@/i18n/navigation";
import { GREG_SAYS } from "@/data/guide-meta";
import { bestFriend } from "@/lib/guide/game";
import { LANGUAGES, type Language } from "@/lib/i18n/types";
import { GOLD_LEMON_IMAGE, LEMON_IMAGE } from "./golden-lemon";
import { useGuide } from "./guide-context";
import { Icon, type IconName } from "./icons";
import { setRootTheme, withThemeTransition } from "./theme";

const noop = () => () => {};
/** False on the server and during hydration, true afterwards. */
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export function TopBar() {
    const { t } = useGuide();
    const locale = useLocale();
    const { setLanguage } = useLanguage();
    const { resolvedTheme, setTheme } = useTheme();
    const [open, setOpen] = useState(false);
    const menu = useRef<HTMLDivElement>(null);
    // The theme is only known in the browser; until then the label must match the server's.
    const dark = useHydrated() && resolvedTheme === "dark";

    useEffect(() => {
        if (!open) return;
        const onPointer = (event: PointerEvent) => {
            if (!menu.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <header className="g-top g-wrap">
            <Link className="g-brand" href="/">
                <Image src="/images/icon.png" alt="" width={32} height={32} />
                <span>Amalfi.Day</span>
            </Link>
            <div ref={menu}>
                <button type="button" className="g-pill-btn" aria-haspopup="true" aria-expanded={open} aria-label={t("navbar.language")} onClick={() => setOpen((v) => !v)}>
                    <Icon name="globe" />
                    {locale.toUpperCase()}
                </button>
                {open ? (
                    <div className="g-langs">
                        {(Object.keys(LANGUAGES) as Language[]).map((code) => (
                            <button
                                key={code}
                                type="button"
                                lang={code}
                                aria-current={code === locale}
                                onClick={() => {
                                    setOpen(false);
                                    setLanguage(code);
                                }}
                            >
                                {LANGUAGES[code].nativeName}
                            </button>
                        ))}
                    </div>
                ) : null}
            </div>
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
                            setTheme(next);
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
    const pathname = usePathname();
    const pending = [...state.saved].filter((id) => !state.done.has(id)).length;
    return (
        <nav className="g-tabs" aria-label="Amalfi.Day">
            {TABS.map((tab) => (
                <Link key={tab.key} href={tab.href} aria-current={pathname === tab.href ? "page" : undefined}>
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
                </Link>
            ))}
        </nav>
    );
}

/**
 * The lemon that floats above the tab bar and leads to the lemons, with a mark
 * of how many of Grisha's instructions are done. With all of them it is the same lemon in gold.
 */
export function LemonButton() {
    const { state, t } = useGuide();
    const pathname = usePathname();
    if (pathname === "/lemons") return null;
    const earned = GREG_SAYS.filter((id) => state.says.has(id)).length;
    const gold = bestFriend(state.says);
    return (
        <Link
            className="g-lemon"
            href="/lemons"
            data-gold={gold}
            aria-label={`${t("guide.says.title")}: ${t("guide.days.progress", { n: earned, m: GREG_SAYS.length })}`}
        >
            <Image key={gold ? "gold" : "plain"} src={gold ? GOLD_LEMON_IMAGE : LEMON_IMAGE} alt="" width={76} height={76} />
            <span className="g-lemon-mark">
                <Icon name="check" />
                {earned}/{GREG_SAYS.length}
            </span>
        </Link>
    );
}
