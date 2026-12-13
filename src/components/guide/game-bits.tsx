"use client";

import Image from "next/image";
import { FOLLOW, FOLLOW_LEMONS, GREG_SAYS, GREG_SAYS_LEMONS, GREG_SAYS_PLACES, REWARDS, WALLPAPERS_URL } from "@/data/guide-meta";
import { Link } from "@/i18n/navigation";
import type { GuidePlace } from "@/lib/guide/types";
import { bestFriend, lemonCount } from "@/lib/guide/game";
import { GOLD_LEMON_IMAGE, LEMON_IMAGE } from "./golden-lemon";
import { useGuide } from "./guide-context";
import { BrandIcon, Icon } from "./icons";
import { Tick, placeHref } from "./place-bits";

/**
 * "Grisha says": small things to do in Atrani. Each hides on a place page; until the
 * guest finds it there, the list only names the places to look in.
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
                            <li key={id} className="g-ck g-say g-say-hidden">
                                <span className="g-say-q" aria-hidden="true">?</span>
                                <span>
                                    <strong>{t("guide.says.hidden")}</strong>
                                    <span className="g-small g-muted">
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

/** The folded notes from Grisha hidden on a place page. Opening one finds it. */
export function GregNotes({ place }: { place: GuidePlace }) {
    const { state, t, toggleSays, found } = useGuide();
    const ids = GREG_SAYS.filter((id) => GREG_SAYS_PLACES[id].includes(place.id));
    if (!ids.length) return null;
    return (
        <div className="g-notes">
            {ids.map((id) => {
                const on = state.says.has(id);
                return (
                    <details key={id} className="g-note" open={on || undefined} onToggle={(event) => event.currentTarget.open && found(id)}>
                        <summary>
                            <Image src={LEMON_IMAGE} alt="" width={28} height={28} />
                            {t("guide.says.note")}
                        </summary>
                        <div className="g-say" data-done={on}>
                            <Tick on={on} label={t(`guide.says.${id}`)} onToggle={() => toggleSays(id)} />
                            <span>
                                <strong>{t(`guide.says.${id}`)}</strong>
                                <span className="g-small g-muted">{t(`guide.says.${id}Hint`)}</span>
                                <span className="g-small g-muted">{t("guide.says.noteLemons", { n: GREG_SAYS_LEMONS })}</span>
                            </span>
                        </div>
                    </details>
                );
            })}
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
