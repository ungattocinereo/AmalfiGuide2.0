"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { OPEN_COOKIE_BANNER_EVENT } from "@/components/cookie-banner";
import { LEGAL_LINKS, STAY_LINKS } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import { dailyQuest } from "@/lib/guide/game";
import { planDay } from "@/lib/guide/plan";
import { ATRANI, GUIDE_TIME_ZONE, hhmm, skyPhase, type SunTimes } from "@/lib/guide/time";
import { useGuide } from "./guide-context";
import { BrandIcon, Icon, isBrand } from "./icons";
import { Meter, Photo, PlaceName, PlaceTile, ServiceChips, placeHref } from "./place-bits";
import { setRootTheme, type ThemeName } from "./theme";

const SCRUB_MIN = 300;
const SCRUB_MAX = 1410;
const DAY_END = 1380; // after 23:00 the plan is for tomorrow

/* The sun's path: half a circle whose ends hang a little above the horizon line.
   The sun goes round it at an even pace, so the share of the day is also the share of the arc. */
const HORIZON = 175;
const ARC_R = 142;
const ARC_Y = 161;
const ARC = `M${180 - ARC_R} ${ARC_Y} A${ARC_R} ${ARC_R} 0 0 1 ${180 + ARC_R} ${ARC_Y}`;
const arcAt = (u: number): [number, number] => [180 - ARC_R * Math.cos(Math.PI * u), ARC_Y - ARC_R * Math.sin(Math.PI * u)];

/** Clouds as groups of soft puffs: [cx, cy, rx, ry]. */
const CLOUDS: [number, number, number, number][][] = [
    [[44, 62, 40, 9], [66, 54, 26, 10], [30, 55, 18, 7]],
    [[306, 88, 46, 9], [286, 80, 24, 9], [324, 79, 22, 8]],
    [[112, 24, 34, 6], [132, 19, 20, 6]],
    [[262, 30, 38, 7], [246, 24, 20, 6]],
    [[22, 128, 34, 6], [346, 138, 32, 6]],
];

const STARS: [number, number][] = [[40, 22], [78, 58], [112, 16], [150, 44], [205, 14], [238, 50], [262, 22], [318, 76], [334, 30], [20, 96], [64, 130], [300, 124]];

function useTemperature(): number | null {
    const [temperature, setTemperature] = useState<number | null>(null);
    useEffect(() => {
        const controller = new AbortController();
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${ATRANI.lat}&longitude=${ATRANI.lng}&current=temperature_2m&timezone=auto`, { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : null))
            .then((data) => {
                if (data?.current) setTemperature(Math.round(data.current.temperature_2m));
            })
            .catch(() => {
                // The day reads fine without the temperature.
            });
        return () => controller.abort();
    }, []);
    return temperature;
}

/** Eases from 0 to 1 once `run` turns true; jumps straight to 1 for reduced motion. */
function useEntrance(run: boolean): number {
    const [progress, setProgress] = useState(0);
    useEffect(() => {
        if (!run) return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const start = performance.now();
        let frame = requestAnimationFrame(function step(time) {
            const k = reduced ? 1 : Math.min(1, (time - start) / 900);
            setProgress(1 - Math.pow(1 - k, 3));
            if (k < 1) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [run]);
    return progress;
}

/**
 * While the guest has turned the sun into the night, the whole guide goes dark,
 * and returns to their own theme when the sun comes back. Nothing is saved.
 * The colours fade by themselves (see the @property rules in guide.css), so a
 * drag in progress is never interrupted.
 */
function useNightTheme(night: boolean) {
    const { resolvedTheme } = useTheme();
    const own: ThemeName = resolvedTheme === "dark" ? "dark" : "light";
    const forced = useRef(false);
    const ownRef = useRef(own);
    useEffect(() => {
        ownRef.current = own;
        const want = night && own !== "dark";
        if (want === forced.current) return;
        forced.current = want;
        setRootTheme(want ? "dark" : own);
    }, [night, own]);
    useEffect(
        () => () => {
            if (forced.current) setRootTheme(ownRef.current);
        },
        [],
    );
}

/** Marks a picture as loaded so CSS can bring it in, also when it came from the cache. */
const markLoaded = (image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth) image.dataset.in = "1";
};

type SkyProps = {
    minute: number | null;
    sun: SunTimes | null;
    entrance: number;
    /** Called with a new minute while the guest drags across the sky. */
    onScrub: (minute: number) => void;
};

function Sky({ minute, sun, entrance, onScrub }: SkyProps) {
    const { t } = useGuide();
    const drag = useRef<{ x: number; from: number; active: boolean } | null>(null);
    const ready = minute !== null && sun !== null;
    const share = ready ? Math.min(1, Math.max(0, (minute - sun.rise) / (sun.set - sun.rise))) * entrance : 0;
    const up = ready && minute >= sun.rise && minute <= sun.set;
    const [x, y] = arcAt(share);

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (minute === null) return;
        drag.current = { x: event.clientX, from: minute, active: false };
    };
    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const state = drag.current;
        if (!state) return;
        const dx = event.clientX - state.x;
        if (!state.active) {
            if (Math.abs(dx) < 6) return;
            state.active = true;
            try {
                event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
                // Capture is a nicety: the drag still works while the pointer stays over the sky.
            }
        }
        // One sweep across the card covers the whole day.
        const perPixel = (SCRUB_MAX - SCRUB_MIN) / event.currentTarget.clientWidth;
        const next = Math.round((state.from + dx * perPixel) / 5) * 5;
        onScrub(Math.min(SCRUB_MAX, Math.max(SCRUB_MIN, next)));
    };
    const endDrag = () => {
        drag.current = null;
    };

    return (
        <div
            className="g-sky"
            data-phase={ready ? skyPhase(minute, sun) : "day"}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
        >
            <svg viewBox="0 0 360 210" role="img" aria-label={sun ? `${t("contextWidget.sunset")} ${hhmm(sun.set)}` : t("contextWidget.sunset")}>
                <defs>
                    <radialGradient id="g-puff">
                        <stop offset="0" stopColor="var(--g-sky-cloud)" />
                        <stop offset="0.45" stopColor="var(--g-sky-cloud)" stopOpacity="0.55" />
                        <stop offset="1" stopColor="var(--g-sky-cloud)" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="g-glow">
                        <stop offset="0" stopColor="var(--g-sun)" stopOpacity="0.5" />
                        <stop offset="1" stopColor="var(--g-sun)" stopOpacity="0" />
                    </radialGradient>
                </defs>
                <circle className="g-halo" r="62" cx={x} cy={y} fill="url(#g-glow)" style={{ opacity: up ? 1 : 0 }} />
                <g className="g-stars">
                    {STARS.map(([cx, cy], i) => (
                        <circle key={i} cx={cx} cy={cy} r={i % 3 ? 1 : 1.6} />
                    ))}
                </g>
                <path className="g-moon" d="M306 34a13 13 0 1 0 13 16 10.5 10.5 0 0 1-13-16z" />
                <g className="g-clouds" fill="url(#g-puff)">
                    {CLOUDS.map((puffs, i) => (
                        <g key={i}>
                            {puffs.map(([cx, cy, rx, ry]) => (
                                <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} />
                            ))}
                        </g>
                    ))}
                </g>
                <path className="g-arc-base" d={ARC} />
                <path className="g-arc-done" d={ARC} pathLength={100} strokeDasharray={`${share * 100} 100`} style={{ opacity: up ? 1 : 0.3 }} />
                <line className="g-horizon" x1="0" y1={HORIZON} x2="360" y2={HORIZON} />
                {sun ? (
                    <>
                        <text x="24" y="196" textAnchor="middle" className="g-t-big">{hhmm(sun.rise)}</text>
                        <text x="336" y="196" textAnchor="middle" className="g-t-big">{hhmm(sun.set)}</text>
                        <text x="52" y="196">{t("guide.today.sunrise")}</text>
                        <text x="308" y="196" textAnchor="end">{t("guide.today.sunsetShort")}</text>
                    </>
                ) : null}
                <circle className="g-sun" r="11" cx={x} cy={y} style={{ opacity: up ? 1 : 0 }} />
            </svg>
            {/* The town stands in front of the sky and rises above the card; the sun passes behind it. */}
            <div className="g-sky-art">
                <Image ref={markLoaded} onLoad={(event) => markLoaded(event.currentTarget)} className="g-day" src="/guide-v2/atrani.webp" alt="Atrani" fill sizes="(min-width: 900px) 400px, 70vw" priority draggable={false} />
                <Image ref={markLoaded} onLoad={(event) => markLoaded(event.currentTarget)} className="g-night" src="/guide-v2/atrani-night.webp" alt="" fill sizes="(min-width: 900px) 400px, 70vw" draggable={false} />
            </div>
        </div>
    );
}

export function TodayScreen() {
    const { sections, all, state, now, sun, coldSea, t, visit } = useGuide();
    const locale = useLocale();
    const temperature = useTemperature();
    /** A minute picked with the slider; null follows the clock. */
    const [picked, setPicked] = useState<number | null>(null);
    const entrance = useEntrance(now !== null);

    const minute = picked ?? now?.min ?? null;
    useNightTheme(picked !== null && sun !== null && skyPhase(picked, sun) === "night");
    const late = minute !== null && minute >= DAY_END;
    const planFor = now ? (late ? (now.day + 1) % 7 : now.day) : null;
    const parts = useMemo(
        () => (planFor !== null && sun ? planDay(all, planFor, { sun, coldSea, done: state.done }) : []),
        [all, planFor, sun, coldSea, state.done],
    );
    const quest = now ? dailyQuest(all, state.done, state.bonus, now.date, coldSea) : null;
    const date = now ? new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: GUIDE_TIME_ZONE }).format(new Date()) : "";

    let headline = "";
    let detail = "";
    if (minute !== null && sun) {
        const up = minute >= sun.rise && minute <= sun.set;
        headline = minute < sun.rise ? t("guide.today.before", { t: hhmm(sun.rise) }) : up ? `${t("guide.today.sunset", { t: hhmm(sun.set) })}.` : t("guide.today.down", { t: hhmm(sun.rise) });
        const left = sun.set - minute;
        const span = `${left >= 60 ? `${Math.floor(left / 60)} ${t("guide.u.h")} ` : ""}${Math.round(left % 60)} ${t("guide.u.min")}`;
        detail = [up ? t("guide.today.left", { d: span }) : "", picked === null && temperature !== null ? `${temperature}°C` : ""].filter(Boolean).join(", ");
    }

    return (
        <div className="g-wrap">
            <div className="g-today-grid">
                <div className="g-today-head">
                    <div className="g-mark-row">
                        <h1 className="g-mark" aria-label="today">to<b>DAY</b></h1>
                        <p className="g-today-date">{date}</p>
                    </div>
                    <p className="g-today-sub"><b>{headline}</b> {detail}</p>
                </div>
                <div>
                    <Sky minute={minute} sun={sun} entrance={entrance} onScrub={setPicked} />
                    <div className="g-scrub">
                        <input
                            type="range"
                            min={SCRUB_MIN}
                            max={SCRUB_MAX}
                            step={10}
                            value={Math.min(SCRUB_MAX, Math.max(SCRUB_MIN, minute ?? 720))}
                            aria-label={t("guide.today.scrub")}
                            onChange={(event) => setPicked(Number(event.target.value))}
                        />
                        <output>{minute !== null ? hhmm(minute) : ""}</output>
                        {picked !== null ? (
                            <button type="button" className="g-link-btn" onClick={() => setPicked(null)}>{t("guide.today.now")}</button>
                        ) : null}
                    </div>
                    <p className="g-small g-muted g-sky-hint">{t("guide.today.drag")}</p>
                </div>
            </div>

            <section className="g-block">
                <h2 className="g-h-sec">{t(late ? "guide.today.planTomorrow" : "guide.today.plan")}</h2>
                <div>
                    {parts.map((part) => {
                        const status = late || minute === null ? "next" : minute >= part.to ? "past" : minute >= part.from ? "now" : "next";
                        const time = `${hhmm(part.from)}–${hhmm(part.to)}`;
                        if (status === "past") {
                            return (
                                <p key={part.key} className="g-part-past">
                                    <span>{t(`guide.part.${part.key}`)}</span>
                                    <span>{time}, {t("guide.part.done")}</span>
                                </p>
                            );
                        }
                        if (!part.picks.length) return null;
                        return (
                            <section key={part.key} className="g-part">
                                <header className="g-part-head">
                                    <h3>{t(`guide.part.${part.key}`)}</h3>
                                    <span className="g-part-time">{time}</span>
                                    {status === "now" ? <span className="g-pill-now">{t("guide.part.now")}</span> : null}
                                </header>
                                <div className="g-scroller">
                                    {part.picks.map((pick) => (
                                        <PlaceTile key={pick.place.id} place={pick.place} hours={pick.hours} />
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </div>
            </section>

            <div className="g-today-lower">
            <section className="g-block g-block-tight">
                <div className="g-card">
                    <Meter how />
                    {quest ? (
                        <div className="g-quest">
                            <Link href={placeHref(quest.place)} aria-label={quest.place.name}>
                                <Photo place={quest.place} plain sizes="96px" />
                            </Link>
                            <div className="g-quest-body">
                                <h2>{t("guide.game.quest")}</h2>
                                <Link href={placeHref(quest.place)}>
                                    <strong className="g-name"><PlaceName place={quest.place} /></strong>
                                </Link>
                                <p className="g-small g-muted">{t(quest.done ? "guide.game.questDone" : "guide.game.questSub")}</p>
                                {quest.done ? null : (
                                    <button type="button" className="g-btn g-btn-main g-btn-sm" onClick={() => visit(quest.place.id)}>
                                        <Icon name="check" />
                                        {t("guide.act.visit")}
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>
            </section>

            <section className="g-block">
                <h2 className="g-h-sec">{t("guide.greg.help")}</h2>
                <ServiceChips />
            </section>

            <section className="g-block">
                <h2 className="g-h-sec">{t("guide.today.guide")}</h2>
                <ul className="g-index">
                    {sections.map((section, i) => (
                        <li key={section.title}>
                            <Link href={`/places#sec-${i}`}>
                                <span className="g-count" aria-hidden="true">{section.items.length}</span>
                                <strong>{section.title}</strong>
                                <Icon name="next" />
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="g-block">
                <h2 className="g-h-sec">{t("guide.about.title")}</h2>
                <div className="g-about">
                    <Image src="/guide-v2/greg.webp" alt="Gregory Day" width={64} height={64} title={t("aiDisclosure.modified")} />
                    <div>
                        <p>{t("section.expertGuideText")}</p>
                        <cite>{t("section.expertGuideSignature")}</cite>
                    </div>
                </div>
            </section>

            <section className="g-block">
                <div className="g-stay">
                    <h2>{t("guide.stay.title")}</h2>
                    <div>
                        {STAY_LINKS.map((link) => (
                            <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
                                {isBrand(link.icon) ? <BrandIcon name={link.icon} /> : <Icon name={link.icon} />}
                                {t(link.key)}
                            </a>
                        ))}
                    </div>
                </div>
            </section>

            </div>

            <footer className="g-foot">
                {LEGAL_LINKS.map((link) => (
                    <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{t(link.key)}</a>
                ))}
                <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_BANNER_EVENT))}>{t("footer.cookieSettings")}</button>
                <p><i className="g-ai g-ai-inline">AI</i>{t("aiDisclosure.modified")}</p>
            </footer>
        </div>
    );
}
