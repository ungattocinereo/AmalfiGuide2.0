"use client";

import { AREA_NAME, ESSENTIALS, PACK, PLANS } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import { guideStore } from "@/lib/guide/store";
import type { GuidePlace } from "@/lib/guide/types";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";
import { Meter, Photo, PlaceName, Stamp, Tick, VisitTick, placeHref } from "./place-bits";

function PlaceCheck({ place }: { place: GuidePlace }) {
    const { state } = useGuide();
    return (
        <li className="g-ck" data-done={state.done.has(place.id)}>
            <VisitTick place={place} />
            <Link href={placeHref(place)}>
                <Photo place={place} plain sizes="52px" />
                <span>
                    <strong className="g-name"><PlaceName place={place} /></strong>
                    <span className="g-small g-muted">{AREA_NAME[place.area]}</span>
                </span>
            </Link>
        </li>
    );
}

/** My list, the ten things not to miss, and what to take before heading out. */
export function ChecklistScreen() {
    const { all, byId, state, now, t } = useGuide();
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
                <Link className="g-btn g-btn-main g-btn-sm" href="/lemons">
                    <Icon name="lemon" />
                    {t("guide.lemons.open")}
                </Link>
                <Link className="g-link-btn" href="/days">
                    {t("guide.days.title")}
                    <Icon name="next" />
                </Link>
            </div>

            <div>

            <section className="g-block">
                <h2 className="g-h-sec">{t("guide.list.mine")}</h2>
                {mine.length ? (
                    <ul className="g-cks">
                        {mine.map((place) => (
                            <PlaceCheck key={place.id} place={place} />
                        ))}
                    </ul>
                ) : (
                    <div className="g-empty">
                        <p>{t("guide.list.mineEmpty")}</p>
                        <Link className="g-btn g-btn-main" href="/places">{t("guide.list.browse")}</Link>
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
