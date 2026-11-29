"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { GO_LINKS, SERVICE_KEYS } from "@/data/guide-meta";
import { hoursInfo } from "@/lib/guide/hours";
import type { GuidePlace } from "@/lib/guide/types";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";
import { GoList, PlaceRow, ServiceName } from "./place-bits";

const QUICK = ["q1", "q2", "q3", "q4"] as const;
type Quick = (typeof QUICK)[number];
type Answer = { question: string; places: GuidePlace[] };

/** Greg as a concierge: what he can arrange, then a search that answers only from the guide. */
export function GregScreen({ search }: { search: Record<string, string> }) {
    const { all, now, t, openRequest } = useGuide();
    const [query, setQuery] = useState("");
    const [answer, setAnswer] = useState<Answer | null>(null);
    const log = useRef<HTMLDivElement>(null);

    const find = (question: string, quick?: Quick): GuidePlace[] => {
        if (quick === "q1") {
            const eat = all.filter((p) => p.type === "eat" && p.hours);
            const open = now ? eat.filter((p) => hoursInfo(p.hours, now.day, now.min)?.open) : [];
            return open.length ? open : eat.slice(0, 4);
        }
        if (quick === "q2") {
            return all
                .filter((p) => p.best === "sunset" || p.sunsetHint)
                .sort((a, b) => Number(b.best === "sunset") - Number(a.best === "sunset"))
                .slice(0, 4);
        }
        if (quick === "q3") {
            return all
                .filter((p) => p.type === "hike")
                .sort((a, b) => parseFloat(a.duration ?? "9") - parseFloat(b.duration ?? "9"))
                .slice(0, 3);
        }
        if (quick === "q4") {
            return all.filter((p) => p.type === "swim").sort((a, b) => Number(b.area === "atrani") - Number(a.area === "atrani"));
        }
        const words = question.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
        return all
            .map((place) => ({
                place,
                score: words.reduce((sum, w) => sum + (place.name.toLowerCase().includes(w) ? 3 : search[place.id]?.includes(w) ? 1 : 0), 0),
            }))
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 4)
            .map((x) => x.place);
    };
    const ask = (question: string, quick?: Quick) => {
        setAnswer({ question, places: find(question, quick) });
        requestAnimationFrame(() => log.current?.scrollIntoView({ block: "start" }));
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
                            <Image src={`/guide-v2/svc-${key}.webp`} alt="" fill sizes={key === "walk" ? "(min-width: 900px) 480px, 100vw" : "(min-width: 900px) 240px, 50vw"} />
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
                <form
                    className="g-ask-form"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (query.trim()) ask(query.trim());
                    }}
                >
                    <label className="g-search">
                        <Icon name="search" />
                        <input
                            type="text"
                            enterKeyHint="search"
                            autoComplete="off"
                            placeholder={t("guide.ask.placeholder")}
                            aria-label={t("guide.ask.placeholder")}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </label>
                    <button type="submit" className="g-round g-round-main" aria-label={t("guide.ask.send")}>
                        <Icon name="send" />
                    </button>
                </form>
                <div className="g-chips">
                    {QUICK.map((quick) => (
                        <button key={quick} type="button" className="g-chip" onClick={() => ask(t(`guide.ask.${quick}`), quick)}>
                            {t(`guide.ask.${quick}`)}
                        </button>
                    ))}
                </div>
                <div className="g-ask-log" ref={log}>
                    {answer ? (
                        <>
                            <p className="g-ask-q">{answer.question}</p>
                            {answer.places.length ? (
                                <div>
                                    <p className="g-ask-found">{t("guide.ask.found", { n: answer.places.length })}</p>
                                    {answer.places.map((place) => (
                                        <PlaceRow key={place.id} place={place} />
                                    ))}
                                </div>
                            ) : (
                                <p className="g-ask-a">{t("guide.ask.none")}</p>
                            )}
                        </>
                    ) : null}
                </div>
            </section>

            <section className="g-block">
                <h2 className="g-h-sec">{t("footer.allPublicTransport")}</h2>
                <GoList links={GO_LINKS} />
            </section>
        </div>
    );
}
