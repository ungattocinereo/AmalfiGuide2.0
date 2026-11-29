"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { useGuide } from "./guide-context";

export const LEMON_IMAGE = "/guide-v2/lemon-3.webp";
export const GOLD_LEMON_IMAGE = "/guide-v2/lemon-gold-3.webp";

const SPARKS = [
    [12, 22, 0], [84, 16, 0.5], [22, 70, 0.9], [78, 76, 0.3], [50, 6, 1.2], [6, 46, 0.7], [94, 50, 1.5], [36, 90, 1.1], [66, 92, 0.2],
];

/**
 * The moment the last day stamp is earned: the lemon comes forward and turns to gold.
 * A tap anywhere, the button or Escape closes it; the lemon in the corner stays gold.
 */
export function GoldenLemon({ onClose }: { onClose: () => void }) {
    const { t } = useGuide();
    const button = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        button.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    return (
        <div className="g-gold" role="dialog" aria-modal="true" aria-label={t("guide.game.goldTitle")} onClick={onClose}>
            <div className="g-gold-stage" aria-hidden="true">
                <span className="g-gold-rays" />
                {SPARKS.map(([x, y, delay], i) => (
                    <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${delay}s` }} />
                ))}
                <Image className="g-gold-from" src={LEMON_IMAGE} alt="" width={240} height={240} priority />
                <Image className="g-gold-to" src={GOLD_LEMON_IMAGE} alt="" width={240} height={240} priority />
                <span className="g-gold-flash" />
            </div>
            <h2>{t("guide.game.goldTitle")}</h2>
            <p>{t("guide.game.goldSub")}</p>
            <button ref={button} type="button" className="g-btn g-btn-main" onClick={onClose}>{t("guide.game.goldClose")}</button>
        </div>
    );
}
