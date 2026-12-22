"use client";

import { useGuide } from "./guide-context";

/** The phone's own share menu, or a copied link where there is none. */
export function useShare() {
    const { t, toast } = useGuide();
    return (title: string, url: string) => {
        const done = () => toast(t("placeDetails.linkCopied"));
        if (navigator.share) navigator.share({ title, url }).catch(() => {});
        else navigator.clipboard?.writeText(url).then(done, () => {});
    };
}
