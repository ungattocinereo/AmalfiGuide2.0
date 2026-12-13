"use client";

import Image from "next/image";
import { GREG_SAYS, GREG_SAYS_LEMONS, REWARDS } from "@/data/guide-meta";
import { bestFriend, lemonCount } from "@/lib/guide/game";
import { GOLD_LEMON_IMAGE, LEMON_IMAGE } from "./golden-lemon";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";
import { Tick } from "./place-bits";

/** "Grisha says": small things to do in Atrani, ticked off on the guest's word. */
export function GregSays() {
    const { state, t, toggleSays } = useGuide();
    const done = GREG_SAYS.filter((id) => state.says.has(id)).length;
    return (
        <section className="g-block">
            <div>
                <h2 className="g-h-sec">{t("guide.says.title")}</h2>
                <p className="g-small g-muted g-gap-top">
                    {t("guide.says.sub", { n: GREG_SAYS_LEMONS })} {t("guide.days.progress", { n: done, m: GREG_SAYS.length })}
                </p>
            </div>
            <ul className="g-cks">
                {GREG_SAYS.map((id) => {
                    const on = state.says.has(id);
                    return (
                        <li key={id} className="g-ck g-say" data-done={on}>
                            <Tick on={on} label={t(`guide.says.${id}`)} onToggle={() => toggleSays(id)} />
                            <span>
                                <strong>{t(`guide.says.${id}`)}</strong>
                                <span className="g-small g-muted">{t(`guide.says.${id}Hint`)}</span>
                            </span>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

/** What lemons are for: rewards from Greg in person, and the two big bonuses. */
export function Rewards() {
    const { state, t, openRequest } = useGuide();
    const lemons = lemonCount(state);
    const friend = bestFriend(state.says);
    return (
        <section className="g-block">
            <h2 className="g-h-sec">{t("guide.reward.title")}</h2>
            <ul className="g-rewards">
                {REWARDS.map(({ key, at }) => {
                    const got = at === "gold" ? friend : lemons >= at;
                    return (
                        <li key={key} data-got={got}>
                            <Image src={at === "gold" ? GOLD_LEMON_IMAGE : LEMON_IMAGE} alt="" width={40} height={40} />
                            <span>
                                <strong>{t(`guide.reward.${key}`)}</strong>
                                <span className="g-small g-muted">
                                    {got ? t("guide.reward.got") : at === "gold" ? t("guide.reward.atGold") : t("guide.reward.at", { n: at })}
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ul>
            <p className="g-small g-muted">{t("guide.reward.how")}</p>
            <div className="g-bonus">
                {(["photo", "walk"] as const).map((service) => (
                    <button key={service} type="button" className="g-btn g-btn-line g-btn-sm" disabled={Boolean(state.booked[service])} onClick={() => openRequest(service)}>
                        <Icon name={service === "photo" ? "camera" : "walk"} />
                        {state.booked[service] ? t("guide.reward.booked") : t(`guide.reward.${service}`)}
                    </button>
                ))}
            </div>
        </section>
    );
}
