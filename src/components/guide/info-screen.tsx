"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { ART_DIR, INFO_MORE, INFO_TRANSPORT, SHUTTLE, type InfoCard } from "@/data/guide-meta";
import { useGuide } from "./guide-context";
import { Icon, type IconName } from "./icons";

type ShuttleStatus = { checkedAt: string; book: boolean };

const STATUS_TEXT = { running: "guide.info.shuttleRunning", winter: "guide.info.shuttleWinter", paused: "guide.info.shuttlePaused" } as const;
const STATUS_LOOK = { running: "ok", winter: "note", paused: "down" } as const;

/** Asks our own API whether the shuttle's booking site responds. null while unknown. */
function useShuttleStatus(): ShuttleStatus | null {
    const [status, setStatus] = useState<ShuttleStatus | null>(null);
    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/shuttle-status", { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : null))
            .then((data: ShuttleStatus | null) => {
                if (data?.checkedAt) setStatus(data);
            })
            .catch(() => {
                // No status line is better than a wrong one.
            });
        return () => controller.abort();
    }, []);
    return status;
}

function Card({ card }: { card: InfoCard }) {
    const { t } = useGuide();
    return (
        <a className="g-svc" href={card.url} target="_blank" rel="noopener noreferrer">
            <span className="g-ph">
                <Image src={`${ART_DIR}/${card.image}.webp`} alt="" fill sizes="(min-width: 900px) 240px, 50vw" />
                <i className="g-ai">AI</i>
            </span>
            <span className="g-svc-t">
                <strong>
                    {t(`guide.info.${card.key}`)}
                    <Icon name={card.icon as IconName} />
                </strong>
                <span>{t(`guide.info.${card.key}Desc`)}</span>
            </span>
        </a>
    );
}

/** What Greg keeps on amalfi.day besides places: tickets, buses, the airport shuttle, parking, moto roads, the blog. */
export function InfoScreen() {
    const { t } = useGuide();
    const locale = useLocale();
    const site = useShuttleStatus();
    const siteDown = site !== null && !site.book;
    const { state, checked } = SHUTTLE.status;
    const checkedOn = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${checked}T12:00:00Z`));
    return (
        <div className="g-wrap">
            <div className="g-screen-head">
                <h1 className="g-h-screen">{t("guide.info.title")}</h1>
                <p className="g-muted">{t("guide.info.sub")}</p>
            </div>

            <section className="g-block g-block-tight">
                <h2 className="g-h-sec">{t("guide.info.transport")}</h2>
                <div className="g-svcs">
                    <div className="g-svc g-svc-lead">
                        <span className="g-ph">
                            <Image src={`${ART_DIR}/${SHUTTLE.image}.webp`} alt="" fill sizes="(min-width: 900px) 480px, 100vw" priority />
                            <i className="g-ai">AI</i>
                        </span>
                        <div className="g-svc-t">
                            <strong>
                                {t("guide.info.shuttle")}
                                <Icon name="plane" />
                            </strong>
                            <span>{t("guide.info.shuttleDesc")}</span>
                            <p className="g-svc-status" data-state={siteDown ? "down" : STATUS_LOOK[state]} role="status">
                                {siteDown ? t("guide.info.statusDown") : t(STATUS_TEXT[state], { d: checkedOn })}
                            </p>
                            <p className="g-links">
                                <a href={SHUTTLE.book} target="_blank" rel="noopener noreferrer">{t("guide.info.shuttleBook")}<Icon name="out" /></a>
                            </p>
                        </div>
                    </div>
                    {INFO_TRANSPORT.map((card) => (
                        <Card key={card.key} card={card} />
                    ))}
                </div>
            </section>

            <section className="g-block">
                <h2 className="g-h-sec">{t("guide.info.more")}</h2>
                <div className="g-svcs">
                    {INFO_MORE.map((card) => (
                        <Card key={card.key} card={card} />
                    ))}
                </div>
            </section>
        </div>
    );
}
