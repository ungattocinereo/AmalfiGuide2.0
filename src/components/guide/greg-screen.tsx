"use client";

import Image from "next/image";
import { ART_DIR, GO_LINKS, SERVICES, SERVICE_KEYS } from "@/data/guide-meta";
import { hoursInfo } from "@/lib/guide/hours";
import type { GuidePlace } from "@/lib/guide/types";
import { useGuide } from "./guide-context";
import { GoList, PlacePill, ServiceName } from "./place-bits";

const QUICK = ["q1", "q2", "q3", "q4"] as const;

/** Greg as a concierge: what he can arrange, then quick picks straight from the guide. */
export function GregScreen() {
    const { all, now, t, openRequest } = useGuide();

    const picks: Record<(typeof QUICK)[number], GuidePlace[]> = {
        // Where to eat right now: open places first, otherwise the first few with hours.
        q1: (() => {
            const eat = all.filter((p) => p.type === "eat" && p.hours);
            const open = now ? eat.filter((p) => hoursInfo(p.hours, now.day, now.min)?.open) : [];
            return open.length ? open : eat.slice(0, 4);
        })(),
        // Where to watch the sunset.
        q2: all
            .filter((p) => p.best === "sunset" || p.sunsetHint)
            .sort((a, b) => Number(b.best === "sunset") - Number(a.best === "sunset"))
            .slice(0, 5),
        // An easy walk: the shortest trails first.
        q3: all
            .filter((p) => p.type === "hike")
            .sort((a, b) => parseFloat(a.duration ?? "9") - parseFloat(b.duration ?? "9")),
        // A beach near Atrani.
        q4: all.filter((p) => p.type === "swim").sort((a, b) => Number(b.area === "atrani") - Number(a.area === "atrani")),
    };

    return (
        <div className="g-wrap">
            <div className="g-greg-head">
                <Image src="/guide-v2/greg.webp" alt="Gregory Day" width={68} height={68} priority />
                <h1 className="g-h-sec g-h-greg">{t("guide.greg.title")}</h1>
            </div>
            <p className="g-muted g-greg-sub">{t("guide.greg.sub")}</p>
            <div className="g-svcs">
                {SERVICE_KEYS.map((key) => (
                    <button key={key} type="button" className={key === "walk" ? "g-svc g-svc-lead" : "g-svc"} onClick={() => openRequest(key)}>
                        <span className="g-ph">
                            <Image src={SERVICES[key].art ?? `${ART_DIR}/svc-${key}.webp`} alt="" fill sizes={key === "walk" ? "(min-width: 900px) 480px, 100vw" : "(min-width: 900px) 240px, 50vw"} priority={key === "walk"} />
                            <i className="g-ai">AI</i>
                        </span>
                        <span className="g-svc-t">
                            <strong><ServiceName service={key} /></strong>
                            <span>{t(`guide.svcDesc.${key}`)}</span>
                        </span>
                    </button>
                ))}
            </div>

            <section className="g-block">
                <h2 className="g-h-sec">{t("guide.ask.title")}</h2>
                {QUICK.map((quick) =>
                    picks[quick].length ? (
                        <div key={quick} className="g-pill-row">
                            <h3>{t(`guide.ask.${quick}`)}</h3>
                            <div className="g-scroller">
                                {picks[quick].map((place) => (
                                    <PlacePill key={place.id} place={place} />
                                ))}
                            </div>
                        </div>
                    ) : null,
                )}
            </section>

            <section className="g-block">
                <h2 className="g-h-sec">{t("footer.allPublicTransport")}</h2>
                <GoList links={GO_LINKS} />
            </section>
        </div>
    );
}
