"use client";

import Image from "next/image";
import { useEffect } from "react";
import { BOOKING_LEMONS, DAILY_EXTRA, FOLLOW, FOLLOW_LEMONS, GREG_SAYS, GREG_SAYS_LEMONS, GREG_SAYS_PLACES, REWARDS, type GregSays, WALLPAPERS_URL } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import type { GuidePlace } from "@/lib/guide/types";
import { bestFriend, lemonCount } from "@/lib/guide/game";
import { GOLD_LEMON_IMAGE, LEMON_IMAGE } from "./golden-lemon";
import { useGuide } from "./guide-context";
import { BrandIcon, Icon } from "./icons";
import { Tick, placeHref } from "./place-bits";

/** A picture for each of GREG_SAYS, shown on its sealed note and once it is found. */
const SAYS_ART: Record<GregSays, string> = { espresso: "☕", buongiorno: "👵", steps: "🔢", cat: "🐈", lemon: "🍋", swim: "🌊", lane: "🧭" };

/**
 * "Grisha says": small things to do in Atrani. Each hides on a place page; until the
 * guest finds it there, it shows as a sealed note that says what kind of thing it is
 * (a secret drink, a secret animal…) and where to look.
 */
export function GregSays() {
    const { state, t, byId, toggleSays } = useGuide();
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
                    if (!state.found.has(id) && !on) {
                        const places = GREG_SAYS_PLACES[id].map((pid) => byId[pid]).filter(Boolean);
                        return (
                            <li key={id} className="g-secret">
                                <span className="g-secret-art" aria-hidden="true">{SAYS_ART[id]}</span>
                                <span className="g-secret-body">
                                    <span className="g-secret-stamp">{t("guide.says.stamp")}</span>
                                    <strong>{t(`guide.says.${id}Secret`)}</strong>
                                    <span className="g-small">
                                        {t("guide.says.lookIn")}{" "}
                                        {places.map((place, i) => (
                                            <span key={place.id}>
                                                {i ? ", " : null}
                                                <Link href={placeHref(place)}>{place.name}</Link>
                                            </span>
                                        ))}
                                    </span>
                                </span>
                            </li>
                        );
                    }
                    return (
                        <li key={id} className="g-ck g-say" data-done={on}>
                            <Tick on={on} label={t(`guide.says.${id}`)} onToggle={() => toggleSays(id)} />
                            <span className="g-say-art" aria-hidden="true">{SAYS_ART[id]}</span>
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

/**
 * Grisha's instructions hidden on a place page, shown open under his tip.
 * Seeing one finds it; the tick earns its lemons.
 */
export function GregNotes({ place }: { place: GuidePlace }) {
    const { state, t, toggleSays, found } = useGuide();
    const ids = GREG_SAYS.filter((id) => GREG_SAYS_PLACES[id].includes(place.id));
    const key = ids.join(",");
    useEffect(() => {
        for (const id of key ? key.split(",") : []) found(id);
    }, [key, found]);
    if (!ids.length) return null;
    return (
        <div className="g-notes">
            {ids.map((id) => {
                const on = state.says.has(id);
                return (
                    <aside key={id} className="g-note" data-done={on}>
                        <Image src={on ? GOLD_LEMON_IMAGE : LEMON_IMAGE} alt="" width={40} height={40} />
                        <div>
                            <h2>{t("guide.says.noteFor", { n: GREG_SAYS_LEMONS })}</h2>
                            <p>{t(`guide.says.${id}`)}</p>
                            <small>{t(`guide.says.${id}Hint`)}</small>
                        </div>
                        <Tick on={on} label={t(`guide.says.${id}`)} onToggle={() => toggleSays(id)} />
                    </aside>
                );
            })}
        </div>
    );
}

/** How to get lemons: the whole price list in one place. */
export function HowLemons() {
    const { t } = useGuide();
    const rows: [string, number | string][] = [
        ["place", 1],
        ["daily", 1 + DAILY_EXTRA],
        ["says", GREG_SAYS_LEMONS],
        ["follow", FOLLOW_LEMONS],
        ["walk", BOOKING_LEMONS.walk ?? 0],
        ["photo", BOOKING_LEMONS.photo ?? 0],
    ];
    return (
        <div>
            <h2 className="g-h-sec">{t("guide.how.title")}</h2>
            <ul className="g-how g-gap-top">
                {rows.map(([key, n]) => (
                    <li key={key}>
                        <span>{t(`guide.how.${key}`)}</span>
                        <b>+{n}</b>
                    </li>
                ))}
            </ul>
            <p className="g-small g-muted g-gap-top">{t("guide.how.gold", { n: GREG_SAYS.length })}</p>
            <p className="g-small g-muted">{t("guide.how.honour")}</p>
        </div>
    );
}

/** Greg's social pages: a tap opens one and earns its lemons the first time. */
export function Follow() {
    const { state, t, followed } = useGuide();
    return (
        <section className="g-block">
            <div>
                <h2 className="g-h-sec">{t("guide.follow.title")}</h2>
                <p className="g-small g-muted g-gap-top">{t("guide.follow.sub", { n: FOLLOW_LEMONS })}</p>
            </div>
            <div className="g-bonus">
                {FOLLOW.map(({ id, url }) => (
                    <a key={id} className="g-btn g-btn-line g-btn-sm" data-done={state.follow.has(id)} href={url} target="_blank" rel="noopener noreferrer" onClick={() => followed(id)}>
                        <BrandIcon name={id} />
                        {t(`guide.follow.${id}`)}
                        {state.follow.has(id) ? <Icon name="check" /> : null}
                    </a>
                ))}
            </div>
        </section>
    );
}

/** A recipe: its ingredients, then the steps. Lines in the message are split by "|". */
function Recipe({ id }: { id: string }) {
    const { t } = useGuide();
    const lines = (key: string) => t(`guide.recipe.${id}.${key}`).split("|");
    return (
        <div className="g-recipe">
            <p className="g-small g-muted">{t(`guide.recipe.${id}.serves`)}</p>
            <ul>
                {lines("ingredients").map((line) => (
                    <li key={line}>{line}</li>
                ))}
            </ul>
            <ol>
                {lines("steps").map((line) => (
                    <li key={line}>{line}</li>
                ))}
            </ol>
        </div>
    );
}

/** What lemons are for: Greg's recipes, his wallpapers, the golden lemon, and the two big bonuses. */
export function Rewards() {
    const { state, t, openRequest } = useGuide();
    const lemons = lemonCount(state);
    const friend = bestFriend(state.says);
    return (
        <section className="g-block">
            <h2 className="g-h-sec">{t("guide.reward.title")}</h2>
            <ul className="g-rewards">
                {REWARDS.map(({ key, at, kind }) => {
                    const got = at === "gold" ? friend : lemons >= at;
                    const head = (
                        <>
                            <Image src={at === "gold" ? GOLD_LEMON_IMAGE : LEMON_IMAGE} alt="" width={40} height={40} />
                            <span>
                                <strong>{t(`guide.reward.${key}`)}</strong>
                                <span className="g-small g-muted">
                                    {!got
                                        ? at === "gold" ? t("guide.reward.atGold") : t("guide.reward.at", { n: at })
                                        : t(`guide.reward.got${kind === "recipe" ? "Recipe" : kind === "link" ? (WALLPAPERS_URL ? "Link" : "Soon") : ""}`)}
                                </span>
                            </span>
                        </>
                    );
                    return (
                        <li key={key} data-got={got}>
                            {got && kind === "recipe" ? (
                                <details>
                                    <summary>{head}</summary>
                                    <Recipe id={key} />
                                </details>
                            ) : got && kind === "link" && WALLPAPERS_URL ? (
                                <a href={WALLPAPERS_URL} target="_blank" rel="noopener noreferrer">
                                    {head}
                                    <Icon name="out" />
                                </a>
                            ) : (
                                <div>{head}</div>
                            )}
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
