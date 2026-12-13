"use client";

import Image from "next/image";
import { AREA_NAME, PLANS, RANKS, SERVICES, type DayPlan } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import { bestFriend, lemonCount, planComplete, planProgress, rankOf, rankReward } from "@/lib/guide/game";
import { hoursInfo, type HoursInfo } from "@/lib/guide/hours";
import { hhmm } from "@/lib/guide/time";
import type { GuidePlace, PlaceType, ServiceKey } from "@/lib/guide/types";
import { useGuide } from "./guide-context";
import { Icon, type IconName } from "./icons";

export const placeHref = (place: GuidePlace) => `/place/${place.slug}`;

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
        if (live) {
            bits.push(
                live.open ? (
                    <span key="open" className="g-on">{t("guide.why.openUntil", { t: hhmm(live.until) })}</span>
                ) : (
                    <span key="open" className="g-off">{live.next !== null ? t("guide.why.opensAt", { t: hhmm(live.next) }) : t("meta.closed")}</span>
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

/**
 * A place in a list: a tall photo, the name with its icon, three lines, one line of facts.
 * `large` is for lists that turn into big cards on desktop, so the photo is loaded at that size.
 */
export function PlaceRow({ place, large }: { place: GuidePlace; large?: boolean }) {
    return (
        <article className="g-row">
            <Link className="g-row-link" href={placeHref(place)}>
                <Photo place={place} sizes={large ? "(min-width: 1100px) 400px, 108px" : "124px"} />
                <span className="g-row-body">
                    <strong className="g-name"><PlaceName place={place} /></strong>
                    <span className="g-blurb">{place.blurb}</span>
                    <MetaLine place={place} />
                </span>
            </Link>
            <SaveButton place={place} className="g-save" />
        </article>
    );
}

/** A place in a horizontal scroller of the day plan. */
export function PlaceTile({ place, hours }: { place: GuidePlace; hours: HoursInfo | null }) {
    return (
        <Link className="g-tile" href={placeHref(place)}>
            <Photo place={place} sizes="(min-width: 900px) 260px, 72vw" />
            <strong className="g-name"><PlaceName place={place} /></strong>
            <span className="g-blurb">{place.blurb}</span>
            <MetaLine place={place} hours={hours} />
        </Link>
    );
}

/** A place as a small pill: round photo, name with its icon, one fact. For quick-pick rows. */
export function PlacePill({ place }: { place: GuidePlace }) {
    const { t, now } = useGuide();
    const live = now ? hoursInfo(place.hours, now.day, now.min) : null;
    let fact: React.ReactNode = <small>{AREA_NAME[place.area]}</small>;
    if (live?.open) fact = <small className="g-on">{t("guide.why.openUntil", { t: hhmm(live.until) })}</small>;
    else if (live && live.next !== null) fact = <small>{t("guide.why.opensAt", { t: hhmm(live.next) })}</small>;
    else if (place.duration) fact = <small>{AREA_NAME[place.area]}, {place.duration}</small>;
    return (
        <Link className="g-pill-card" href={placeHref(place)}>
            <Photo place={place} plain sizes="52px" />
            <span>
                <strong className="g-name"><PlaceName place={place} /></strong>
                {fact}
            </span>
        </Link>
    );
}

/**
 * Lemons, the current rank and how far the next one is, with the reward that rank opens.
 * Grisha's best friend shows as a badge next to the rank. `how` adds the link to the lemons screen.
 */
export function Meter({ how }: { how?: boolean }) {
    const { state, t } = useGuide();
    const lemons = lemonCount(state);
    const rank = rankOf(lemons);
    const next = RANKS[rank + 1];
    const percent = next ? ((lemons - RANKS[rank]) / (next - RANKS[rank])) * 100 : 100;
    const friend = bestFriend(state.says);
    const reward = next ? rankReward(rank + 1) : undefined;
    return (
        <div className="g-meter">
            <div className="g-meter-top">
                <Icon name="lemon" />
                <strong>{t("guide.game.lemons", { n: lemons })}</strong>
                <span>
                    {t(`guide.game.rank${rank}`)}
                    {friend ? <em className="g-meter-friend">{t("guide.game.rankFriend")}</em> : null}
                </span>
            </div>
            <div className="g-bar" role="img" aria-label={t("guide.game.lemons", { n: lemons })}>
                <i style={{ width: `${percent}%` }} />
            </div>
            <p className="g-small g-muted">
                {next
                    ? reward
                        ? t("guide.game.nextReward", { n: next - lemons, x: t(`guide.game.rank${rank + 1}`), r: t(`guide.reward.${reward}`) })
                        : t("guide.game.next", { n: next - lemons, x: t(`guide.game.rank${rank + 1}`) })
                    : t(friend ? "guide.game.topFriend" : "guide.game.top")}
                {how ? (
                    <>
                        {" "}
                        <Link href="/lemons">{t("guide.game.howLink")}</Link>
                    </>
                ) : null}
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
