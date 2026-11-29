"use client";

import { AREA_NAME, PLANS } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import { guideStore } from "@/lib/guide/store";
import { planProgress } from "@/lib/guide/game";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";
import { Photo, PlaceName, Stamp, VisitTick, placeHref } from "./place-bits";

/** Ready-made days. Their content is a draft for Greg to review. */
export function DaysScreen() {
    const { byId, state, t, toast, openRequest } = useGuide();
    return (
        <div className="g-wrap">
            <div className="g-screen-head">
                <h1 className="g-h-screen">{t("guide.days.title")}</h1>
                <p className="g-muted">{t("guide.days.sub")}</p>
            </div>
            <div className="g-plans">
            {PLANS.map((plan) => (
                <section key={plan.key} className="g-plan">
                    <div className="g-plan-head">
                        <div>
                            <h2 className="g-h-sec">{t(`guide.plan.${plan.key}`)}</h2>
                            <p className="g-small g-muted">{t("guide.days.progress", { n: planProgress(plan, state.done), m: plan.stops.length })}</p>
                        </div>
                        <Stamp plan={plan} />
                    </div>
                    <ol>
                        {plan.stops.map(([slot, id]) => {
                            const place = byId[id];
                            if (!place) return null;
                            return (
                                <li key={id} className="g-stop">
                                    <Link href={placeHref(place)}>
                                        <Photo place={place} plain sizes="68px" />
                                        <span>
                                            <strong className="g-name"><PlaceName place={place} /></strong>
                                            <small>{t(`guide.slot.${slot}`)}, {AREA_NAME[place.area]}</small>
                                        </span>
                                    </Link>
                                    <VisitTick place={place} />
                                </li>
                            );
                        })}
                    </ol>
                    <div className="g-plan-acts">
                        <button type="button" className="g-btn g-btn-line g-btn-sm" onClick={() => openRequest("walk", `plan.${plan.key}`)}>
                            <Icon name="walk" />
                            {t("guide.days.withGreg")}
                        </button>
                        <button
                            type="button"
                            className="g-link-btn"
                            onClick={() => {
                                guideStore.addSaved(plan.stops.map(([, id]) => id));
                                toast(t("guide.days.added"));
                            }}
                        >
                            {t("guide.days.addAll")}
                        </button>
                    </div>
                </section>
            ))}
            </div>
        </div>
    );
}
