"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { GuidePlace } from "@/lib/guide/types";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";

/**
 * The place photo over the whole screen. Whoever opens it adds a step to the browser
 * history first, so Back on a phone closes the photo and not the place.
 */
export function PhotoViewer({ place, onClose }: { place: GuidePlace; onClose: () => void }) {
    const { t } = useGuide();
    const button = useRef<HTMLButtonElement>(null);
    const closing = useRef(false);

    const close = () => {
        // Once: a second step back would leave the place.
        if (closing.current) return;
        closing.current = true;
        window.history.back();
    };
    useEffect(() => {
        const before = document.activeElement as HTMLElement | null;
        button.current?.focus();
        document.documentElement.classList.add("g-locked");
        return () => {
            document.documentElement.classList.remove("g-locked");
            before?.focus({ preventScroll: true });
        };
    }, []);
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") close();
            // The close button is the only thing to focus here.
            else if (event.key === "Tab") event.preventDefault();
        };
        document.addEventListener("keydown", onKey);
        window.addEventListener("popstate", onClose);
        return () => {
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("popstate", onClose);
        };
    }, [onClose]);

    return (
        <div className="g-photo" role="dialog" aria-modal="true" aria-label={place.name} onClick={close}>
            <Image src={place.image} alt={place.name} fill sizes="100vw" />
            {place.ai ? <i className="g-ai" title={t("aiDisclosure.modified")}>AI</i> : null}
            <button ref={button} type="button" className="g-round" aria-label={t("placeDetails.close")}><Icon name="close" /></button>
        </div>
    );
}
