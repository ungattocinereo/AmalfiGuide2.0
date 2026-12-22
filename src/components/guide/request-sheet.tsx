"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { CONTACT_ENDPOINT, CONTACT_LIMITS, CONTACT_MIN_FILL_MS, GO_LINKS, REQUEST_EN, SERVICES, type RequestGroup } from "@/data/guide-meta";
import type { ServiceKey } from "@/lib/guide/types";
import { useGuide, type GuideRequest, type Translate } from "./guide-context";
import { Icon, type IconName } from "./icons";
import { GoList } from "./place-bits";

const isKey = (option: string) => /^(opt|req|plan)\./.test(option);
const optionLabel = (t: Translate, option: string) => (isKey(option) ? t(`guide.${option}`) : option);
const english = (key: string) => REQUEST_EN[key] ?? key;
const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);

/** An email, or a phone number with at least seven digits. Same rule as the contact API. */
const validContact = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || (value.replace(/\D/g, "").length >= 7 && !/https?:|www\./i.test(value));

function initialValues(service: ServiceKey, plan?: string): Record<string, string> {
    const values: Record<string, string> = { when: "req.today" };
    if (SERVICES[service].groups.some((g) => g.key === "people")) values.people = "2";
    if (service === "walk") values.route = plan ?? "req.gregPicks";
    return values;
}

/**
 * What the guest has typed, so closing the form or leaving the page does not lose it.
 * Kept until this browser tab is closed. The name and contact fill every request.
 */
const DRAFT_KEY = "amalfi.request";
type Draft = { name: string; contact: string; forms: Record<string, { values: Record<string, string>; note: string }> };

function loadDraft(): Draft {
    const empty: Draft = { name: "", contact: "", forms: {} };
    try {
        return { ...empty, ...(JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}") as Partial<Draft>) };
    } catch {
        return empty;
    }
}

function saveDraft(draft: Draft) {
    try {
        sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
        // Storage is off or full: the form still works, it is just not remembered.
    }
}

type Status = "idle" | "sending" | "sent" | "error";

function RequestForm({ request, onClose }: { request: GuideRequest; onClose: () => void }) {
    const { t, toast } = useGuide();
    const locale = useLocale();
    const service = SERVICES[request.service];
    const formKey = `${request.service}:${request.plan ?? ""}`;
    const [draft] = useState(loadDraft);
    const [values, setValues] = useState(() => draft.forms[formKey]?.values ?? initialValues(request.service, request.plan));
    const [note, setNote] = useState(draft.forms[formKey]?.note ?? "");
    const [name, setName] = useState(draft.name);
    const [contact, setContact] = useState(draft.contact);
    const [trap, setTrap] = useState("");
    const [contactError, setContactError] = useState(false);
    const [status, setStatus] = useState<Status>("idle");
    const close = useRef<HTMLButtonElement>(null);
    const contactField = useRef<HTMLInputElement>(null);
    const openedAt = useRef(0);

    useEffect(() => {
        openedAt.current = Date.now();
        close.current?.focus();
    }, []);

    useEffect(() => {
        const forms = { ...loadDraft().forms };
        if (status === "sent") delete forms[formKey];
        else forms[formKey] = { values, note };
        saveDraft({ name, contact, forms });
    }, [formKey, values, note, name, contact, status]);

    const chosen = service.groups.filter((g) => values[g.key]);
    /** What the guest reads and could send themselves, in their language. */
    const message = [
        t("guide.req.hello"),
        t("guide.req.need", { x: t(`guide.svc.${request.service}`) }),
        ...chosen.map((g) => `${t(`guide.${g.label}`)}: ${optionLabel(t, values[g.key])}`),
        ...(note.trim() ? [note.trim()] : []),
    ].join("\n");

    const copy = () => {
        const done = () => toast(t("guide.act.copied"));
        navigator.clipboard?.writeText(message).then(done, done);
    };

    const send = async () => {
        const reply = contact.trim();
        if (!validContact(reply) || reply.length > CONTACT_LIMITS.contact) {
            setContactError(true);
            contactField.current?.focus();
            return;
        }
        setContactError(false);
        setStatus("sending");
        // What Greg reads in Telegram, each fact once: the service, one line of choices
        // in English, then only what the guest typed.
        const value = (key: string) => (values[key] ? (isKey(values[key]) ? english(values[key]) : values[key]) : "");
        const count = (key: string, one: string, many: string) => (values[key] ? `${values[key]} ${values[key] === "1" ? one : many}` : "");
        const summary = [
            value("when"),
            value("from") || value("to") ? `${value("from") || "?"} → ${value("to") || "?"}` : "",
            value("route"),
            value("what"),
            value("lang") ? `guide in ${value("lang")}` : "",
            count("people", "person", "people"),
            count("bags", "bag", "bags"),
        ].filter(Boolean);
        const source = `(${window.location.host}${window.location.pathname}, ${locale})`;
        const body = {
            name: clip(name.trim(), CONTACT_LIMITS.name),
            contact: reply,
            service: clip(`Guide · ${english(`svc.${request.service}`)}`, CONTACT_LIMITS.service),
            dates: clip(summary.join(" · ") || "Not specified", CONTACT_LIMITS.dates),
            message: clip([note.trim(), source].filter(Boolean).join("\n\n"), CONTACT_LIMITS.message),
            // Tells the contact API to head the Telegram message as a guide inquiry.
            source: "guide",
            company_website: trap,
            _form_started_at: openedAt.current,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            language: navigator.language,
            page: window.location.href,
        };
        try {
            // The API drops a form sent too soon after opening, without saying so: wait it out.
            const wait = CONTACT_MIN_FILL_MS - (Date.now() - openedAt.current);
            if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait));
            const response = await fetch(CONTACT_ENDPOINT, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            setStatus(response.ok ? "sent" : "error");
        } catch {
            setStatus("error");
        }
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

    if (status === "sent") {
        return (
            <div className="g-wrap g-req g-sent" role="status">
                <Icon name="check" />
                <h2>{t("guide.req.sent")}</h2>
                <p className="g-lead">{t("guide.req.sentSub", { x: contact.trim() })}</p>
                <button ref={close} type="button" className="g-btn g-btn-main" onClick={onClose}>{t("guide.req.done")}</button>
            </div>
        );
    }

    return (
        <form
            className="g-wrap g-req"
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                if (status !== "sending") void send();
            }}
        >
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
                <textarea className="g-note" value={note} maxLength={600} onChange={(event) => setNote(event.target.value)} />
            </label>
            <label className="g-grp">
                <span className="g-grp-label">{t("guide.req.name")}</span>
                <input className="g-field" type="text" autoComplete="name" maxLength={CONTACT_LIMITS.name} value={name} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="g-grp">
                <span className="g-grp-label">{t("guide.req.contact")}</span>
                <input
                    ref={contactField}
                    className="g-field"
                    type="text"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={CONTACT_LIMITS.contact}
                    aria-invalid={contactError}
                    aria-describedby="g-contact-hint"
                    value={contact}
                    onChange={(event) => {
                        setContact(event.target.value);
                        if (contactError) setContactError(false);
                    }}
                />
                <span id="g-contact-hint" className={contactError ? "g-field-error" : "g-small g-muted"}>
                    {contactError ? t("guide.req.contactError") : t("guide.req.contactHint")}
                </span>
            </label>
            {/* Not for people: bots fill it in, and the API then ignores the form. */}
            <input className="g-hp" type="text" name="company_website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(event) => setTrap(event.target.value)} />
            <div className="g-grp">
                <p className="g-grp-label">{t("guide.req.preview")}</p>
                <p className="g-bubble">{message}</p>
            </div>
            <p className="g-small g-muted">{t("guide.req.privacy")}</p>
            {status === "error" ? <p className="g-field-error" role="alert">{t("guide.req.error")}</p> : null}
            <div className="g-d-bar">
                <button type="submit" className="g-btn g-btn-main" disabled={status === "sending"}>
                    {t(status === "sending" ? "guide.req.sending" : "guide.req.send")}
                </button>
                <button type="button" className="g-bar-tick" aria-label={t("guide.act.copy")} onClick={copy}>
                    <Icon name="copy" />
                </button>
            </div>
        </form>
    );
}

/** The request to Greg: the guest picks options, the guide writes the message and sends it to him. */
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
