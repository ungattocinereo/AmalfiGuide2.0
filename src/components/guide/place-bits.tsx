"use client";

import Image from "next/image";
import { AREA_NAME, PLANS, RANKS, SERVICES, type DayPlan } from "@/data/guide-meta";
import { lemonCount, planComplete, planProgress, rankOf } from "@/lib/guide/game";
import { hoursInfo, type HoursInfo } from "@/lib/guide/hours";
import { hhmm } from "@/lib/guide/time";
import type { GuidePlace, PlaceType, ServiceKey } from "@/lib/guide/types";
import { useGuide, type Translate } from "./guide-context";
import { Icon, type IconName } from "./icons";
import { PlaceLink } from "./place-opening";

/** From this many minutes before closing a place says how long is left. */
const CLOSING_SOON = 60;

/** "Open until 22:30", and in the last hour "Closes in 40 min". */
export function openLabel(t: Translate, until: number, min: number): { text: string; className: string } {
    const left = until - min;
    return left <= CLOSING_SOON
        ? { text: t("guide.why.closesIn", { n: left }), className: "g-on g-soon" }
        : { text: t("guide.why.openUntil", { t: hhmm(until) }), className: "g-on" };
}

/** "Castiglione Beach (Lido di Ravello)" reads as "Castiglione Beach" on a card. */
const shortName = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "");

/** Text with an icon glued to its last word, so the icon never wraps alone. */
function WithIcon({ text, children }: { text: string; children: React.ReactNode }) {
    const cut = text.lastIndexOf(" ");
    return (
        <>
            {text.slice(0, cut + 1)}
            <span className="g-nw">
                {text.slice(cut + 1)}
                {children}
            </span>
        </>
    );
}

export function TypeIcon({ type }: { type: PlaceType }) {
    const { t } = useGuide();
    return <Icon name={type} className={`g-ti g-t-${type}`} label={t(`guide.f.${type}`)} />;
}

/** A place name followed by its type icon in the type's colour. No label above the name. */
export function PlaceName({ place, full }: { place: GuidePlace; full?: boolean }) {
    return (
        <WithIcon text={full ? place.name : shortName(place.name)}>
            <TypeIcon type={place.type} />
        </WithIcon>
    );
}

export function ServiceName({ service }: { service: ServiceKey }) {
    const { t } = useGuide();
    return (
        <WithIcon text={t(`guide.svc.${service}`)}>
            <Icon name={SERVICES[service].icon as IconName} />
        </WithIcon>
    );
}

export function Photo({ place, plain, sizes, priority, alt = "" }: { place: GuidePlace; plain?: boolean; sizes: string; priority?: boolean; alt?: string }) {
    const { state, t } = useGuide();
    return (
        <span className="g-ph">
            <Image
                src={place.image}
                alt={alt}
                fill
                sizes={sizes}
                priority={priority}
                placeholder={place.blur ? "blur" : "empty"}
                blurDataURL={place.blur}
            />
            {place.ai && !plain ? <i className="g-ai" title={t("aiDisclosure.modified")}>AI</i> : null}
            {state.done.has(place.id) && !plain ? (
                <i className="g-seen" title={t("guide.act.visited")}><Icon name="check" /></i>
            ) : null}
        </span>
    );
}

/**
 * One line of facts under a card. With `hours` given, shows that time window;
 * without it, shows whether the place is open right now.
 */
export function MetaLine({ place, hours }: { place: GuidePlace; hours?: HoursInfo | null }) {
    const { t, now } = useGuide();
    const bits: React.ReactNode[] = [<span key="area">{AREA_NAME[place.area]}</span>];
    if (hours === undefined) {
        const live = now ? hoursInfo(place.hours, now.day, now.min) : null;
        if (live && now) {
            const label = live.open ? openLabel(t, live.until, now.min) : null;
            bits.push(
                label ? (
                    <span key="open" className={label.className}>{label.text}</span>
                ) : (
                    <span key="open" className="g-off">{!live.open && live.next !== null ? t("guide.why.opensAt", { t: hhmm(live.next) }) : t("meta.closed")}</span>
                ),
            );
        }
    } else if (hours?.open) {
        bits.push(<span key="open">{hhmm(hours.from)}–{hhmm(hours.until)}</span>);
    }
    if (place.price) bits.push(<span key="price">{place.price}</span>);
    if (place.duration) {
        const difficulty = place.difficulty ? t(`meta.difficulty.${place.difficulty.toLowerCase()}`) : "";
        bits.push(<span key="duration">{[place.duration, difficulty].filter(Boolean).join(", ")}</span>);
    }
    if (place.best) bits.push(<span key="best">{t("guide.why.best", { x: t(`meta.bestTime.${place.best}`) })}</span>);
    return <span className="g-meta">{bits}</span>;
}

export function SaveButton({ place, className }: { place: GuidePlace; className: string }) {
    const { state, t, toggleSave } = useGuide();
    const saved = state.saved.has(place.id);
    return (
        <button
            type="button"
            className={className}
            aria-pressed={saved}
            aria-label={`${t(saved ? "guide.act.saved" : "guide.act.save")}: ${place.name}`}
            onClick={() => toggleSave(place.id)}
        >
            <Icon name="mark" />
        </button>
    );
}

export function Tick({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
    return (
        <button type="button" className="g-tick" aria-pressed={on} aria-label={label} onClick={onToggle}>
            <i><Icon name="check" /></i>
        </button>
    );
}

export function VisitTick({ place }: { place: GuidePlace }) {
    const { state, t, visit } = useGuide();
    const on = state.done.has(place.id);
    return <Tick on={on} label={`${t(on ? "guide.act.visited" : "guide.act.visit")}: ${place.name}`} onToggle={() => visit(place.id)} />;
}

/** A place in a list: a tall photo, the name with its icon, three lines, one line of facts. */
export function PlaceRow({ place }: { place: GuidePlace }) {
    return (
        <article className="g-row">
            <PlaceLink className="g-row-link" place={place}>
                <Photo place={place} sizes="108px" />
                <span className="g-row-body">
                    <strong className="g-name"><PlaceName place={place} /></strong>
                    <span className="g-blurb">{place.blurb}</span>
                    <MetaLine place={place} />
                </span>
            </PlaceLink>
            <SaveButton place={place} className="g-save" />
        </article>
    );
}

/** A place in a horizontal scroller of the day plan. */
export function PlaceTile({ place, hours }: { place: GuidePlace; hours: HoursInfo | null }) {
    return (
        <PlaceLink className="g-tile" place={place}>
            <Photo place={place} sizes="(min-width: 900px) 260px, 72vw" />
            <strong className="g-name"><PlaceName place={place} /></strong>
            <span className="g-blurb">{place.blurb}</span>
            <MetaLine place={place} hours={hours} />
        </PlaceLink>
    );
}

/** A place as a small pill: round photo, name with its icon, one fact. For quick-pick rows. */
export function PlacePill({ place }: { place: GuidePlace }) {
    const { t, now } = useGuide();
    const live = now ? hoursInfo(place.hours, now.day, now.min) : null;
    let fact: React.ReactNode = <small>{AREA_NAME[place.area]}</small>;
    if (live?.open && now) {
        const label = openLabel(t, live.until, now.min);
        fact = <small className={label.className}>{label.text}</small>;
    } else if (live && !live.open && live.next !== null) fact = <small>{t("guide.why.opensAt", { t: hhmm(live.next) })}</small>;
    else if (place.duration) fact = <small>{AREA_NAME[place.area]}, {place.duration}</small>;
    return (
        <PlaceLink className="g-pill-card" place={place}>
            <Photo place={place} plain sizes="52px" />
            <span>
                <strong className="g-name"><PlaceName place={place} /></strong>
                {fact}
            </span>
        </PlaceLink>
    );
}

/** A lemon drawn in ink, a little uneven on purpose. */
const LEMON_BODY = "M6.4 13.4C8.9 9.2 13.6 7 18.9 7.6c4.3.5 7.6 2.8 9.4 6 1.9.2 3.6 1.2 4.3 2.7-.4 1.7-2.1 2.9-4.2 3.2-2.2 4-6.6 6.7-11.7 6.4C10.6 25.5 6.1 21.3 6 16.2c0-1 .1-1.9.4-2.8Z";

/** Lemons, the current rank and how far the next one is. */
export function Meter() {
    const { state, t } = useGuide();
    const lemons = lemonCount(state.done, state.bonus);
    const rank = rankOf(lemons);
    const next = RANKS[rank + 1];
    // One lemon to colour in for each step to the next rank. The last rank keeps its full row.
    const from = next ? RANKS[rank] : RANKS[rank - 1];
    const slots = (next ?? RANKS[rank]) - from;
    return (
        <div className="g-meter">
            <div className="g-meter-top">
                <Icon name="lemon" />
                <strong>{t("guide.game.lemons", { n: lemons })}</strong>
                <span>{t(`guide.game.rank${rank}`)}</span>
            </div>
            <div className="g-lemons" aria-hidden="true">
                {Array.from({ length: slots }, (_, i) => (
                    <svg key={i} viewBox="0 0 36 30" data-on={i < lemons - from}>
                        <path className="g-lemons-fill" d={LEMON_BODY} />
                        <path d={LEMON_BODY} />
                        <path d="M6.4 13.4C5 11.6 4.9 9.7 5.6 8M5.6 8C6.4 4.4 10 2.2 14.6 3 13.4 6.6 9.8 8.8 5.6 8ZM11.6 17.6c.7-3.2 3-5.4 6.2-6.1" />
                    </svg>
                ))}
            </div>
            <p className="g-small g-muted">
                {next ? t("guide.game.next", { n: next - lemons, x: t(`guide.game.rank${rank + 1}`) }) : t("guide.game.top")}
            </p>
        </div>
    );
}

/** The stamp a finished day plan earns. */
export function Stamp({ plan }: { plan: DayPlan }) {
    const { state, t } = useGuide();
    const label = `${t(`guide.plan.${plan.key}`)}: ${t("guide.days.progress", { n: planProgress(plan, state.done), m: plan.stops.length })}`;
    return (
        <span className="g-stamp" data-on={planComplete(plan, state.done)} role="img" aria-label={label}>
            DAY<b>{PLANS.indexOf(plan) + 1}</b>
        </span>
    );
}

export function ServiceChips() {
    const { t, openRequest } = useGuide();
    return (
        <div className="g-chips">
            {(Object.keys(SERVICES) as ServiceKey[]).map((key) => (
                <button key={key} type="button" className="g-chip" onClick={() => openRequest(key)}>
                    <Icon name={SERVICES[key].icon as IconName} />
                    {t(`guide.svc.${key}`)}
                </button>
            ))}
        </div>
    );
}

/** Links that leave the guide: timetables and bookings. */
export function GoList({ links }: { links: readonly { key: string; icon: string; url: string }[] }) {
    const { t } = useGuide();
    return (
        <div className="g-golist">
            {links.map((link) => (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
                    <Icon name={link.icon as IconName} />
                    {t(link.key)}
                    <Icon name="out" />
                </a>
            ))}
        </div>
    );
}
