"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import SunCalc from "suncalc";
import { OPEN_COOKIE_BANNER_EVENT } from "@/components/cookie-banner";
import { LEGAL_LINKS, STAY_LINKS } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import { dailyQuest } from "@/lib/guide/game";
import { planDay } from "@/lib/guide/plan";
import { moonPath, skyVars } from "@/lib/guide/sky";
import { ATRANI, GUIDE_TIME_ZONE, hhmm, skyPhase, type SunTimes } from "@/lib/guide/time";
import { useGuide } from "./guide-context";
import { BrandIcon, Icon, isBrand } from "./icons";
import { Meter, Photo, PlaceName, PlaceTile, ServiceChips, placeHref } from "./place-bits";
import { setRootTheme, type ThemeName } from "./theme";

const SCRUB_MIN = 300;
const SCRUB_MAX = 1410;
const DAY_END = 1380; // after 23:00 the plan is for tomorrow

/** Stars as x, y, radius in the sky card's units. */
const STARS: [number, number, number][] = [
    [22, 48, 1.1], [44, 92, 0.8], [58, 34, 1.5], [83, 66, 0.9], [96, 118, 0.7], [104, 38, 0.8], [127, 58, 1.2], [148, 32, 0.8], [168, 52, 0.7],
    [240, 34, 0.9], [252, 62, 1.4], [274, 40, 0.7], [283, 96, 0.8], [297, 58, 1], [318, 36, 1.5], [331, 84, 0.9], [342, 54, 0.7], [312, 128, 1.1], [30, 148, 0.8], [68, 158, 0.7], [338, 162, 0.8],
];
/** Before the clock is known the card shows this sunrise, and the day plays on from it. */
const FIRST_LIGHT = skyVars(0, { rise: 0, set: 720 }) as React.CSSProperties;
const INTRO_MS = 2600;
/** Clock minutes in which a near cloud crosses the card once when the guest moves time. */
const CLOUD_LAP = 1800;
/** The day plays through once per visit, not on every return to this tab. */
let introPlayed = false;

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

/**
 * Paints the sky for a minute straight onto the element, outside React: the first
 * time it plays the day from sunrise up to now, later it glides to each new minute.
 * It runs only while something moves.
 */
function useSkyPainter(minute: number | null, sun: SunTimes | null) {
    const ref = useRef<HTMLDivElement>(null);
    const shown = useRef<number | null>(null);
    const intro = useRef<{ start: number; to: number } | null>(null);
    useEffect(() => {
        const node = ref.current;
        if (!node || minute === null || !sun) return;
        // The wind blows by itself; when time runs, the near clouds run with it.
        const wind = (minutes: number) => {
            for (const animation of node.getAnimations?.({ subtree: true }) ?? []) {
                if (!(animation instanceof CSSAnimation) || animation.animationName !== "g-drift") continue;
                const lap = Number(animation.effect?.getTiming().duration);
                const at = Number(animation.currentTime ?? 0) + (minutes / CLOUD_LAP) * lap;
                animation.currentTime = ((at % lap) + lap) % lap;
            }
        };
        const paint = (value: number) => {
            if (shown.current !== null && shown.current !== value) wind(value - shown.current);
            shown.current = value;
            for (const [name, text] of Object.entries(skyVars(value, sun))) node.style.setProperty(name, text);
        };
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (shown.current === null && introPlayed)) {
            introPlayed = true;
            paint(minute);
            return;
        }
        if (shown.current === null) {
            introPlayed = true;
            intro.current = { start: performance.now(), to: minute };
            // Wound back by as much as the opening adds, so it ends on the composition set in guide.css.
            wind(sun.rise - minute);
            paint(sun.rise);
        } else if (intro.current && Math.abs(intro.current.to - minute) > 2) {
            // The guest took hold of the sun before the opening was over.
            intro.current = null;
        }
        let last = performance.now();
        let frame = requestAnimationFrame(function step(time) {
            const from = shown.current ?? minute;
            let next: number;
            if (intro.current) {
                const k = Math.min(1, Math.max(0, (time - intro.current.start) / INTRO_MS));
                next = sun.rise + (minute - sun.rise) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
                if (k === 1) intro.current = null;
            } else {
                next = from + (minute - from) * (1 - Math.exp(-Math.max(0, time - last) / 90));
                if (Math.abs(minute - next) < 0.2) next = minute;
            }
            last = time;
            paint(next);
            if (next !== minute || intro.current) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [minute, sun]);
    return ref;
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
    /** Called with a new minute while the guest drags across the sky. */
    onScrub: (minute: number) => void;
};

function Sky({ minute, sun, onScrub }: SkyProps) {
    const { t } = useGuide();
    const drag = useRef<{ x: number; from: number; active: boolean } | null>(null);
    const ready = minute !== null && sun !== null;
    const card = useSkyPainter(minute, sun);
    const moon = useMemo(() => (ready ? moonPath(SunCalc.getMoonIllumination(new Date()).phase, 9) : ""), [ready]);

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
            ref={card}
            className="g-sky"
            style={FIRST_LIGHT}
            role="img"
            aria-label={sun ? `${t("contextWidget.sunset")} ${hhmm(sun.set)}` : t("contextWidget.sunset")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
        >
            <div className="g-sky-card">
                <div className="g-sky-air">
                    <i className="g-wash g-wash-dawn" />
                    <i className="g-wash g-wash-golden" />
                    <i className="g-wash g-wash-dusk" />
                    <i className="g-wash g-wash-night" />
                    <svg className="g-stars" viewBox="0 0 360 278" aria-hidden="true">
                        {STARS.map(([cx, cy, r]) => (
                            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
                        ))}
                    </svg>
                    <div className="g-orbit g-orbit-moon">
                        <svg viewBox="-30 -30 60 60" aria-hidden="true"><path d={moon} /></svg>
                    </div>
                    <div className="g-orbit g-orbit-sun"><i className="g-glow" /><i className="g-glow g-glow-warm" /><i className="g-disc" /></div>
                    <i className="g-clouds" />
                </div>
                <div className="g-sea">
                    <i className="g-wash g-wash-dawn" />
                    <i className="g-wash g-wash-golden" />
                    <i className="g-wash g-wash-dusk" />
                    <i className="g-wash g-wash-night" />
                    <i className="g-sea-tide" />
                    <div className="g-sea-shine g-sea-sun"><i /></div>
                    <div className="g-sea-shine g-sea-moon"><i /></div>
                </div>
                <div className="g-mist">
                    <div className="g-puff"><i /></div>
                    <div className="g-puff g-puff-b"><i /></div>
                </div>
            </div>
            {/* The town stands in front of the sky and its bell tower rises above the card; the sun passes behind it. */}
            <div className="g-sky-art">
                <Image ref={markLoaded} onLoad={(event) => markLoaded(event.currentTarget)} className="g-day" src="/guide-v2/atrani.webp" alt="Atrani" fill sizes="(min-width: 900px) 400px, 70vw" priority draggable={false} />
                <i className="g-shade g-shade-l" />
                <i className="g-shade g-shade-r" />
                <i className="g-shade g-shade-warm" />
                <i className="g-shade g-shade-dusk" />
                <Image ref={markLoaded} onLoad={(event) => markLoaded(event.currentTarget)} className="g-night" src="/guide-v2/atrani-night-2.webp" alt="" fill sizes="(min-width: 900px) 400px, 70vw" draggable={false} />
                {/* The same windows and lamps in three groups, so the town lights up bit by bit. */}
                <i className="g-lit g-lit-1" />
                <i className="g-lit g-lit-2" />
                <i className="g-lit g-lit-3" />
            </div>
            {/* A breath of haze at the foot of the town, where the picture melts into the page. */}
            <div className="g-haze" aria-hidden="true">
                <div className="g-puff"><i /></div>
                <div className="g-puff g-puff-b"><i /></div>
            </div>
            {/* Near clouds, in front of the town and past the edges of the card. Each is two washes that shift against each other, so its shape keeps changing. */}
            <div className="g-front" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                    <div key={n} className={`g-cloud g-cloud-${n}`}>
                        <div className="g-puff"><i /></div>
                        <div className="g-puff g-puff-b"><i /></div>
                    </div>
                ))}
            </div>
        </div>
    );
}

const barShare = (minute: number) => (Math.min(SCRUB_MAX, Math.max(SCRUB_MIN, minute)) - SCRUB_MIN) / (SCRUB_MAX - SCRUB_MIN);

/** The day as one bar in the colours of its sky, with the hour on the handle. Sunrise and sunset are named where they fall. */
function DayBar({ minute, picked, sun, onScrub }: SkyProps & { picked: boolean }) {
    const { t } = useGuide();
    const at = minute ?? 720;
    const up = sun === null || (at >= sun.rise && at <= sun.set);
    const places = {
        "--at": barShare(at),
        ...(sun ? { "--rise": barShare(sun.rise), "--set": barShare(sun.set) } : {}),
    } as React.CSSProperties;
    return (
        <div className="g-daybar" style={places} data-picked={picked || undefined}>
            <div className="g-daybar-track">
                <input
                    type="range"
                    min={SCRUB_MIN}
                    max={SCRUB_MAX}
                    step={5}
                    value={Math.min(SCRUB_MAX, Math.max(SCRUB_MIN, at))}
                    aria-label={t("guide.today.scrub")}
                    aria-valuetext={hhmm(at)}
                    onChange={(event) => onScrub(Number(event.target.value))}
                />
                {minute !== null ? (
                    <span className="g-daybar-knob" aria-hidden="true"><i data-moon={!up || undefined} />{hhmm(minute)}</span>
                ) : null}
            </div>
            <div className="g-daybar-times">
                {sun ? (
                    <>
                        <span><Icon name="sunrise" label={t("guide.today.sunrise")} /> <b>{hhmm(sun.rise)}</b></span>
                        <span><Icon name="sunset" label={t("guide.today.sunsetShort")} /> <b>{hhmm(sun.set)}</b></span>
                    </>
                ) : null}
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
                    <div className="g-sky-box">
                        <Sky minute={minute} sun={sun} onScrub={setPicked} />
                        {picked !== null ? (
                            <button type="button" className="g-sky-now" onClick={() => setPicked(null)}>{t("guide.today.now")}</button>
                        ) : null}
                    </div>
                    <DayBar minute={minute} picked={picked !== null} sun={sun} onScrub={setPicked} />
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
