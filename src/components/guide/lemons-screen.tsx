"use client";

import { Follow, GregSays, Rewards } from "./game-bits";
import { useGuide } from "./guide-context";
import { Meter } from "./place-bits";

/** The lemons game on its own: the meter, what Grisha said, following him and the rewards. */
export function LemonsScreen() {
    const { t } = useGuide();
    return (
        <div className="g-wrap">
            <div className="g-screen-head">
                <h1 className="g-h-screen">{t("guide.lemons.title")}</h1>
                <p className="g-muted">{t("guide.lemons.sub")}</p>
            </div>
            <div className="g-list-grid">
                <div className="g-card">
                    <Meter />
                    <p className="g-small g-muted">{t("guide.game.how")}</p>
                </div>
                <div>
                    <GregSays />
                    <Follow />
                    <Rewards />
                </div>
            </div>
        </div>
    );
}
