"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { OPEN_COOKIE_BANNER_EVENT } from "@/components/cookie-banner";
import { LEGAL_LINKS, STAY_LINKS } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import { dailyQuest } from "@/lib/guide/game";
import { planDay } from "@/lib/guide/plan";
import { ATRANI, GUIDE_TIME_ZONE, hhmm, skyPhase, type SunTimes } from "@/lib/guide/time";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";
import { Meter, Photo, PlaceName, PlaceTile, ServiceChips, placeHref } from "./place-bits";

const SCRUB_MIN = 300;
const SCRUB_MAX = 1410;
const DAY_END = 1380; // after 23:00 the plan is for tomorrow

/* The sun's path: a quadratic curve from the left horizon to the right one. */
const ARC = "M24 130 Q180 -50 336 130";
const arcAt = (u: number): [number, number] => [
    (1 - u) * (1 - u) * 24 + 2 * (1 - u) * u * 180 + u * u * 336,
    (1 - u) * (1 - u) * 130 + 2 * (1 - u) * u * -50 + u * u * 130,
];
const ARC_STEPS = 200;
const ARC_LENGTHS = (() => {
    const lengths = [0];
    let previous = arcAt(0);
    for (let i = 1; i <= ARC_STEPS; i++) {
        const point = arcAt(i / ARC_STEPS);
        lengths.push(lengths[i - 1] + Math.hypot(point[0] - previous[0], point[1] - previous[1]));
        previous = point;
    }
    return lengths;
})();
/** The point a given share of the way along the arc, by length, so it matches the drawn stroke. */
function arcPoint(share: number): [number, number] {
    const target = share * ARC_LENGTHS[ARC_STEPS];
    let i = 1;
    while (i < ARC_STEPS && ARC_LENGTHS[i] < target) i++;
    const span = ARC_LENGTHS[i] - ARC_LENGTHS[i - 1] || 1;
    return arcAt((i - 1 + (target - ARC_LENGTHS[i - 1]) / span) / ARC_STEPS);
}

const STARS: [number, number][] = [[40, 22], [78, 48], [112, 16], [150, 40], [205, 14], [238, 44], [262, 20], [318, 58], [334, 26], [20, 70], [176, 70], [296, 92]];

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

function Sky({ minute, sun, entrance }: { minute: number | null; sun: SunTimes | null; entrance: number }) {
    const { t } = useGuide();
    const ready = minute !== null && sun !== null;
    const share = ready ? Math.min(1, Math.max(0, (minute - sun.rise) / (sun.set - sun.rise))) * entrance : 0;
    const up = ready && minute >= sun.rise && minute <= sun.set;
    const [x, y] = arcPoint(share);
    return (
        <div className="g-sky" data-phase={ready ? skyPhase(minute, sun) : "day"}>
            <svg viewBox="0 0 360 150" role="img" aria-label={sun ? `${t("contextWidget.sunset")} ${hhmm(sun.set)}` : t("contextWidget.sunset")}>
                <g className="g-stars">
                    {STARS.map(([cx, cy], i) => (
                        <circle key={i} cx={cx} cy={cy} r={i % 3 ? 1 : 1.6} />
                    ))}
                </g>
                <path className="g-moon" d="M300 30a13 13 0 1 0 13 16 10.5 10.5 0 0 1-13-16z" />
                <path className="g-arc-base" d={ARC} />
                <path className="g-arc-done" d={ARC} pathLength={100} strokeDasharray={`${share * 100} 100`} style={{ opacity: up ? 1 : 0.3 }} />
                <line className="g-horizon" x1="0" y1="130" x2="360" y2="130" />
                {sun ? (
                    <>
                        <text x="24" y="146" textAnchor="middle" className="g-t-big">{hhmm(sun.rise)}</text>
                        <text x="336" y="146" textAnchor="middle" className="g-t-big">{hhmm(sun.set)}</text>
                        <text x="52" y="146">{t("guide.today.sunrise")}</text>
                        <text x="308" y="146" textAnchor="end">{t("guide.today.sunsetShort")}</text>
                    </>
                ) : null}
                <circle className="g-sun" r="9" cx={x} cy={y} style={{ opacity: up ? 1 : 0 }} />
            </svg>
            <div className="g-sky-art">
                <Image className="g-day" src="/guide-v2/atrani.webp" alt="Atrani" fill sizes="230px" priority />
                <Image className="g-night" src="/guide-v2/atrani-night.webp" alt="" fill sizes="230px" />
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
                    <Sky minute={minute} sun={sun} entrance={entrance} />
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

            <section className="g-block g-block-tight">
                <div className="g-card">
                    <Meter />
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
                            <a key={link.url} className="g-link-btn" href={link.url} target="_blank" rel="noopener noreferrer">
                                {t(link.key)}
                                <Icon name="out" />
                            </a>
                        ))}
                    </div>
                </div>
            </section>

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
