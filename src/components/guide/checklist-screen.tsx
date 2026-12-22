"use client";

import { useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { AREA_NAME, ESSENTIALS, PACK, PLANS } from "@/data/guide-meta";
import { getPathname } from "@/i18n/navigation";
import { guideStore } from "@/lib/guide/store";
import type { GuidePlace } from "@/lib/guide/types";
import { PlaceLink } from "./place-opening";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";
import { Meter, Photo, PlaceName, Stamp, Tick, VisitTick } from "./place-bits";
import { useShare } from "./share";
import { TabLink } from "./tab-view";

function PlaceCheck({ place }: { place: GuidePlace }) {
    const { state } = useGuide();
    return (
        <li className="g-ck" data-done={state.done.has(place.id)}>
            <VisitTick place={place} />
            <PlaceLink place={place}>
                <Photo place={place} plain sizes="52px" />
                <span>
                    <strong className="g-name"><PlaceName place={place} /></strong>
                    <span className="g-small g-muted">{AREA_NAME[place.area]}</span>
                </span>
            </PlaceLink>
        </li>
    );
}

const SHARED = "places";
const onPopState = (listener: () => void) => {
    window.addEventListener("popstate", listener);
    return () => window.removeEventListener("popstate", listener);
};

/** Places that came with the link of someone's list and are not in this guest's list yet. */
function useSharedPlaces(): GuidePlace[] {
    const { byId, state } = useGuide();
    const search = useSyncExternalStore(onPopState, () => window.location.search, () => "");
    const ids = new Set((new URLSearchParams(search).get(SHARED) ?? "").split(","));
    return [...ids].filter((id) => Object.hasOwn(byId, id) && !state.saved.has(id)).map((id) => byId[id]);
}

/** My list, the ten things not to miss, and what to take before heading out. */
export function ChecklistScreen() {
    const { all, byId, state, now, t, toast } = useGuide();
    const locale = useLocale();
    const share = useShare();
    const shared = useSharedPlaces();
    const mine = all.filter((place) => state.saved.has(place.id));
    const packed = now && state.pack.date === now.date ? state.pack.items : [];
    return (
        <div className="g-wrap">
            <div className="g-screen-head">
                <h1 className="g-h-screen">{t("guide.tab.list")}</h1>
                {state.days.length ? <p className="g-muted">{t("guide.game.day", { n: state.days.length })}</p> : null}
            </div>
            <div className="g-list-grid">
            <div className="g-card">
                <Meter />
                <div className="g-stamps" aria-label={t("guide.game.stamps")}>
                    {PLANS.map((plan) => (
                        <Stamp key={plan.key} plan={plan} />
                    ))}
                </div>
                <p className="g-small g-muted">
                    {t("guide.game.how")} {t("guide.tab.places")}: {t("guide.days.progress", { n: state.done.size, m: all.length })}.
                </p>
                <TabLink className="g-link-btn" href="/days">
                    {t("guide.days.title")}
                    <Icon name="next" />
                </TabLink>
            </div>

            <div>
            {shared.length ? (
                <section className="g-block">
                    <h2 className="g-h-sec">{t("guide.list.shared")}</h2>
                    <ul className="g-cks">
                        {shared.map((place) => (
                            <PlaceCheck key={place.id} place={place} />
                        ))}
                    </ul>
                    <button
                        type="button"
                        className="g-btn g-btn-main g-start"
                        onClick={() => {
                            guideStore.addSaved(shared.map((place) => place.id));
                            window.history.replaceState(null, "", window.location.pathname);
                            toast(t("guide.list.sharedAdded"));
                        }}
                    >
                        {t("guide.list.sharedAdd")}
                    </button>
                </section>
            ) : null}
            <section className="g-block">
                <div className="g-sec-row">
                    <h2 className="g-h-sec">{t("guide.list.mine")}</h2>
                    {mine.length ? (
                        <button
                            type="button"
                            className="g-link-btn"
                            onClick={() => share(t("guide.list.mine"), `${window.location.origin}${getPathname({ href: "/list", locale })}?${SHARED}=${mine.map((place) => place.id).join(",")}`)}
                        >
                            <Icon name="share" />
                            {t("guide.list.share")}
                        </button>
                    ) : null}
                </div>
                {mine.length ? (
                    <ul className="g-cks">
                        {mine.map((place) => (
                            <PlaceCheck key={place.id} place={place} />
                        ))}
                    </ul>
                ) : (
                    <div className="g-empty">
                        <p>{t("guide.list.mineEmpty")}</p>
                        <TabLink className="g-btn g-btn-main" href="/places">{t("guide.list.browse")}</TabLink>
                    </div>
                )}
            </section>

            <section className="g-block">
                <h2 className="g-h-sec">{t("guide.list.essentials")}</h2>
                <ul className="g-cks">
                    {ESSENTIALS.map((id) => (byId[id] ? <PlaceCheck key={id} place={byId[id]} /> : null))}
                </ul>
            </section>

            <section className="g-block">
                <div>
                    <h2 className="g-h-sec">{t("guide.list.pack")}</h2>
                    <p className="g-small g-muted g-gap-top">{t("guide.list.packSub")}</p>
                </div>
                <ul className="g-cks">
                    {PACK.map((item) => {
                        const on = packed.includes(item);
                        return (
                            <li key={item} className="g-ck" data-done={on}>
                                <Tick on={on} label={t(`guide.pack.${item}`)} onToggle={() => now && guideStore.togglePack(now.date, item)} />
                                <span>{t(`guide.pack.${item}`)}</span>
                            </li>
                        );
                    })}
                </ul>
            </section>
            <p className="g-small g-muted g-note-top">{t("guide.list.note")}</p>
            </div>
            </div>
        </div>
    );
}
