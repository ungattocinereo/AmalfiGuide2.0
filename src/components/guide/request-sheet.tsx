"use client";

import { useEffect, useRef, useState } from "react";
import { GO_LINKS, GREG_WHATSAPP, SERVICES, type RequestGroup } from "@/data/guide-meta";
import type { ServiceKey } from "@/lib/guide/types";
import { useGuide, type GuideRequest, type Translate } from "./guide-context";
import { Icon, type IconName } from "./icons";
import { GoList } from "./place-bits";

const optionLabel = (t: Translate, option: string) => (/^(opt|req|plan)\./.test(option) ? t(`guide.${option}`) : option);

function initialValues(service: ServiceKey, plan?: string): Record<string, string> {
    const values: Record<string, string> = { when: "req.today" };
    if (SERVICES[service].groups.some((g) => g.key === "people")) values.people = "2";
    if (service === "walk") values.route = plan ?? "req.gregPicks";
    return values;
}

function RequestForm({ request, onClose }: { request: GuideRequest; onClose: () => void }) {
    const { t, toast } = useGuide();
    const service = SERVICES[request.service];
    const [values, setValues] = useState(() => initialValues(request.service, request.plan));
    const [note, setNote] = useState("");
    const close = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        close.current?.focus();
    }, []);

    const message = [
        t("guide.req.hello"),
        t("guide.req.need", { x: t(`guide.svc.${request.service}`) }),
        ...service.groups.filter((g) => values[g.key]).map((g) => `${t(`guide.${g.label}`)}: ${optionLabel(t, values[g.key])}`),
        ...(note.trim() ? [note.trim()] : []),
    ].join("\n");

    const copy = () => {
        const done = () => toast(t("guide.act.copied"));
        navigator.clipboard?.writeText(message).then(done, done);
    };
    const group = (g: RequestGroup) => (
        <fieldset key={g.key} className="g-grp">
            <legend>{t(`guide.${g.label}`)}</legend>
            <div className="g-opts">
                {g.options.map((option) => (
                    <button
                        key={option}
                        type="button"
                        className="g-chip"
                        aria-pressed={values[g.key] === option}
                        onClick={() => setValues((v) => ({ ...v, [g.key]: v[g.key] === option ? "" : option }))}
                    >
                        {optionLabel(t, option)}
                    </button>
                ))}
            </div>
        </fieldset>
    );

    return (
        <div className="g-wrap g-req">
            <div className="g-req-head">
                <Icon name={service.icon as IconName} />
                <h2>{t(`guide.svc.${request.service}`)}</h2>
                <button ref={close} type="button" className="g-round" aria-label={t("placeDetails.close")} onClick={onClose}>
                    <Icon name="close" />
                </button>
            </div>
            <p className="g-muted">{t(`guide.svcDesc.${request.service}`)}</p>
            {service.links ? <GoList links={GO_LINKS.slice(0, 2)} /> : null}
            {service.groups.map(group)}
            <label className="g-grp">
                <span className="g-grp-label">{t("guide.req.note")}</span>
                <textarea className="g-note" value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
            <div className="g-grp">
                <p className="g-grp-label">{t("guide.req.preview")}</p>
                <p className="g-bubble">{message}</p>
            </div>
            {GREG_WHATSAPP ? null : <p className="g-proto">{t("guide.req.proto")}</p>}
            <div className="g-d-bar">
                {/* Without a number WhatsApp opens its own contact picker. */}
                <a className="g-btn g-btn-main" href={`https://wa.me/${GREG_WHATSAPP}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                    {t("guide.req.send")}
                </a>
                <button type="button" className="g-bar-tick" aria-label={t("guide.act.copy")} onClick={copy}>
                    <Icon name="copy" />
                </button>
            </div>
        </div>
    );
}

/** The request to Greg: the guest picks options, the guide writes the message in their language. */
export function RequestSheet() {
    const { request, closeRequest, t } = useGuide();

    useEffect(() => {
        if (!request) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") closeRequest();
        };
        document.documentElement.classList.add("g-locked");
        document.addEventListener("keydown", onKey);
        return () => {
            document.documentElement.classList.remove("g-locked");
            document.removeEventListener("keydown", onKey);
        };
    }, [request, closeRequest]);

    return (
        <div className={request ? "g-sheet g-open" : "g-sheet"} role="dialog" aria-modal="true" aria-hidden={!request} aria-label={request ? t(`guide.svc.${request.service}`) : undefined}>
            {request ? <RequestForm key={`${request.service}:${request.plan ?? ""}`} request={request} onClose={closeRequest} /> : null}
        </div>
    );
}
