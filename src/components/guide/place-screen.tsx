"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useEffectEvent, useState } from "react";
import { AREA_NAME } from "@/data/guide-meta";
import { useRouter } from "@/i18n/navigation";
import type { PlaceLink } from "@/lib/guide/data";
import { hoursInfo } from "@/lib/guide/hours";
import { hhmm } from "@/lib/guide/time";
import type { GuidePlace } from "@/lib/guide/types";
import { routeAssets } from "@/lib/place-routes";
import { useGuide } from "./guide-context";
import { Icon, type IconName } from "./icons";
import { isPlaceOpening, useThumb } from "./place-opening";
import { PlaceName, PlaceRow, SaveButton } from "./place-bits";

const MapboxRouteMap = dynamic(() => import("@/components/mapbox-route-map").then((mod) => mod.MapboxRouteMap), { ssr: false });

type Props = {
    place: GuidePlace;
    paragraphs?: string[];
    links?: PlaceLink[];
    sectionTitle?: string;
    more?: GuidePlace[];
    /** The first screen only, shown while the page itself is loading. */
    preview?: boolean;
    onBack?: () => void;
};

/**
 * Whether going back stays in the guide. A guest who came by a link from a chat or a
 * search has another site behind them. Browsers without the Navigation API can only
 * tell that there is something to go back to.
 */
function canGoBack(): boolean {
    const { navigation } = window as Window & { navigation?: { canGoBack: boolean } };
    return navigation ? navigation.canGoBack : window.history.length > 1;
}

function Fact({ icon, label, children }: { icon?: IconName; label: string; children: React.ReactNode }) {
    return (
        <span className="g-fact" title={label}>
            {icon ? <Icon name={icon} /> : null}
            <span>{children}</span>
        </span>
    );
}

/**
 * A place page. Format: name with type icon, where, tagline, the card text as lead,
 * fact chips, Greg's tip, then the story in short paragraphs.
 */
export function PlaceScreen({ place, paragraphs = [], links = [], sectionTitle = "", more = [], preview, onBack }: Props) {
    const { state, now, t, toast, visit } = useGuide();
    const router = useRouter();
    const [expanded, setExpanded] = useState(false);
    const live = now ? hoursInfo(place.hours, now.day, now.min) : null;
    const visited = state.done.has(place.id);
    const long = paragraphs.length > 3;
    const route = place.route ? routeAssets.find((r) => r.slug === place.route) : undefined;

    const thumb = useThumb(place);

    const back = () => {
        if (onBack) onBack();
        else if (canGoBack()) router.back();
        else router.push("/places");
    };
    const onEscape = useEffectEvent((event: KeyboardEvent) => {
        if (event.key !== "Escape" || event.repeat || event.isComposing) return;
        // The place opening on top of this page is the one to close.
        if (!preview && isPlaceOpening()) return;
        // A dialog over the place closes first, by its own handler.
        if (document.querySelector('[aria-modal="true"]:not([aria-hidden="true"])')) return;
        back();
    });
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => onEscape(event);
        // Capture: asks about dialogs before they have closed themselves.
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, []);
    const share = () => {
        const done = () => toast(t("placeDetails.linkCopied"));
        if (navigator.share) navigator.share({ title: place.name, url: window.location.href }).catch(() => {});
        else navigator.clipboard?.writeText(window.location.href).then(done, done);
    };

    return (
        <article className={route ? "g-place g-place-hike" : "g-place"}>
            <div className="g-d-media g-ph">
                {/* eslint-disable-next-line @next/next/no-img-element -- the exact file the card has already loaded */}
                {thumb ? <img src={thumb} alt="" className="g-d-thumb" /> : null}
                <Image src={place.image} alt={place.name} fill sizes="(min-width: 900px) 720px, 100vw" priority placeholder={place.blur && !thumb ? "blur" : "empty"} blurDataURL={place.blur} />
                {place.ai ? <i className="g-ai" title={t("aiDisclosure.modified")}>AI</i> : null}
                <div className="g-d-top">
                    <button type="button" className="g-round" aria-label={t("placeDetails.backToGuide")} onClick={back}><Icon name="back" /></button>
                    <button type="button" className="g-round" aria-label={t("placeDetails.share")} onClick={share}><Icon name="share" /></button>
                    <SaveButton place={place} className="g-round" />
                </div>
            </div>
            <div className="g-wrap g-d-body">
                <h1><PlaceName place={place} full /></h1>
                <p className="g-d-where">{place.category}, {AREA_NAME[place.area]}</p>
                {place.tagline ? <p className="g-tagline">{place.tagline}</p> : null}
                <p className="g-lead">{place.blurb}</p>
                <div className="g-facts">
                    {place.hours ? (
                        <Fact icon="clock" label={t("meta.hoursLabel")}>
                            {live ? (
                                <span className={live.open ? "g-on" : undefined}>
                                    {live.open ? t("guide.why.openUntil", { t: hhmm(live.until) }) : live.next !== null ? t("guide.why.opensAt", { t: hhmm(live.next) }) : t("meta.closed")}
                                </span>
                            ) : null}
                            <small>{place.hours.replace(/^Mon-Sun\s*/, "")}</small>
                        </Fact>
                    ) : null}
                    {place.price ? <Fact label={t("meta.priceLabel")}>{place.price}</Fact> : null}
                    {place.duration ? <Fact icon="clock" label={t("meta.durationLabel")}>{place.duration}</Fact> : null}
                    {place.difficulty ? <Fact icon="hike" label={t("meta.difficultyLabel")}>{t(`meta.difficulty.${place.difficulty.toLowerCase()}`)}</Fact> : null}
                    {place.distance ? <Fact icon="route" label={t("meta.distanceLabel")}>{place.distance}</Fact> : null}
                    {place.best ? <Fact icon="sun" label={t("meta.bestTimeLabel")}>{t(`meta.bestTime.${place.best}`)}</Fact> : null}
                </div>
                {route && !preview ? (
                    <>
                        <h2 className="g-h-sec">{t("guide.detail.route")}</h2>
                        <div className="g-route-map"><MapboxRouteMap route={route} /></div>
                        <p className="g-links" aria-label={t("routeMap.downloadTitle")}>
                            {([["GPX", route.gpxUrl], ["KML", route.kmlUrl], ["KMZ", route.kmzUrl]] as const).map(([label, url]) => (
                                <a key={label} href={url} download>{label}</a>
                            ))}
                        </p>
                    </>
                ) : null}
                {place.tip && !preview ? (
                    <aside className="g-tip">
                        <Image src="/guide-v2/greg.webp" alt="" width={40} height={40} />
                        <div>
                            <h2>{t("guide.detail.tip")}</h2>
                            <p>{place.tip}</p>
                        </div>
                    </aside>
                ) : null}
                <div className="g-prose">
                    {(long && !expanded ? paragraphs.slice(0, 2) : paragraphs).map((html, i) => (
                        <p key={i} dangerouslySetInnerHTML={{ __html: html }} />
                    ))}
                </div>
                {long && !expanded ? (
                    <button type="button" className="g-link-btn g-more" onClick={() => setExpanded(true)}>
                        {t("guide.act.more")}
                        <Icon name="next" />
                    </button>
                ) : null}
                {links.length ? (
                    <p className="g-links">
                        {links.map((link) => (
                            <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">
                                {link.label}
                                <Icon name="out" />
                            </a>
                        ))}
                    </p>
                ) : null}
                {more.length ? (
                    <>
                        <h2 className="g-h-sec">{t("guide.detail.more", { x: sectionTitle })}</h2>
                        <div className="g-more-rows">
                            {more.map((other) => (
                                <PlaceRow key={other.id} place={other} />
                            ))}
                        </div>
                    </>
                ) : null}
            </div>
            <div className="g-d-bar">
                {place.maps ? (
                    <a className="g-btn g-btn-main" href={place.maps} target="_blank" rel="noopener noreferrer">
                        <Icon name="go" />
                        {t("guide.act.directions")}
                    </a>
                ) : null}
                <button
                    type="button"
                    className="g-bar-tick"
                    aria-pressed={visited}
                    aria-label={t(visited ? "guide.act.visited" : "guide.act.visit")}
                    title={t(visited ? "guide.act.visited" : "guide.act.visit")}
                    onClick={() => visit(place.id)}
                >
                    <Icon name="check" />
                </button>
            </div>
        </article>
    );
}
