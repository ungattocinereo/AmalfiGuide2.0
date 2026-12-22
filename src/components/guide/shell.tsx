"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { useLanguage } from "@/components/language-context";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { PLANS } from "@/data/guide-meta";
import { planComplete } from "@/lib/guide/game";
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
    const router = useRouter();
    const pending = [...state.saved].filter((id) => !state.done.has(id)).length;
    /** The tab the guest chose, marked at once, before its page is on screen. */
    const [chosen, setChosen] = useState<{ from: string; href: string } | null>(null);
    if (chosen && chosen.from !== pathname) setChosen(null);
    const active = chosen?.href ?? pathname;
    const pressed = useRef<string | null>(null);
    const handledAt = useRef(-Infinity);

    // The tabs are a few small static files: get them once the page is quiet, so a tab opens at once.
    useEffect(() => {
        const timer = window.setTimeout(() => {
            for (const tab of TABS) router.prefetch(tab.href);
        }, 1500);
        return () => window.clearTimeout(timer);
    }, [router]);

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
        if (href === active) {
            // Tapped again: to the top, unless its page is still on the way.
            if (!chosen) window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        setChosen(href === pathname ? null : { from: pathname, href });
        router.push(href);
    };

    return (
        <nav className="g-tabs" aria-label="Amalfi.Day">
            {TABS.map((tab) => (
                <Link
                    key={tab.key}
                    href={tab.href}
                    aria-current={active === tab.href ? "page" : undefined}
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
                    onNavigate={() => setChosen(tab.href === pathname ? null : { from: pathname, href: tab.href })}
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
                </Link>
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
    const pathname = usePathname();
    if (pathname === "/days") return null;
    const earned = PLANS.filter((plan) => planComplete(plan, state.done)).length;
    const gold = earned === PLANS.length;
    return (
        <Link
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
        </Link>
    );
}
