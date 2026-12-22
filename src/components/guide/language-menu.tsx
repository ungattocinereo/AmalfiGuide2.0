"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useLanguage } from "@/components/language-context";
import { LANGUAGES, type Language } from "@/lib/i18n/types";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";

/** The language button with its list. It stays on the same page, in the other language. */
export function LanguageMenu({ className }: { className: string }) {
    const { t } = useGuide();
    const locale = useLocale();
    const { setLanguage } = useLanguage();
    const [open, setOpen] = useState(false);
    const menu = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointer = (event: PointerEvent) => {
            if (!menu.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <div ref={menu} className="g-lang">
            <button type="button" className={className} aria-haspopup="true" aria-expanded={open} aria-label={t("navbar.language")} onClick={() => setOpen((v) => !v)}>
                <Icon name="globe" />
                {locale.toUpperCase()}
            </button>
            {open ? (
                <div className="g-langs">
                    {(Object.keys(LANGUAGES) as Language[]).map((code) => (
                        <button
                            key={code}
                            type="button"
                            lang={code}
                            aria-current={code === locale}
                            onClick={() => {
                                setOpen(false);
                                setLanguage(code);
                            }}
                        >
                            {LANGUAGES[code].nativeName}
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );
}
