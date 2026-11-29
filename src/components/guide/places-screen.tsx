"use client";

import { useState } from "react";
import { hoursInfo } from "@/lib/guide/hours";
import type { GuidePlace, PlaceType } from "@/lib/guide/types";
import { useGuide } from "./guide-context";
import { Icon } from "./icons";
import { PlaceRow } from "./place-bits";

type Filters = { type: PlaceType | "all"; area: "" | "atrani" | "amalfi" | "beyond"; open: boolean; query: string };
const NO_FILTERS: Filters = { type: "all", area: "", open: false, query: "" };
const TYPES: PlaceType[] = ["eat", "see", "hike", "swim", "shop"];

export function PlacesScreen({ search }: { search: Record<string, string> }) {
    const { sections, now, t } = useGuide();
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);
    const words = filters.query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);

    const matches = (place: GuidePlace): boolean => {
        if (filters.type !== "all" && place.type !== filters.type) return false;
        if (filters.area === "beyond" ? place.area === "atrani" || place.area === "amalfi" : filters.area && place.area !== filters.area) return false;
        if (filters.open && now && !hoursInfo(place.hours, now.day, now.min)?.open) return false;
        return words.every((word) => search[place.id]?.includes(word));
    };
    const visible = sections.map((section) => section.items.filter(matches));
    const total = visible.reduce((n, items) => n + items.length, 0);
    const areaChip = (area: Filters["area"], text: string) => (
        <button type="button" className="g-chip" aria-pressed={filters.area === area} onClick={() => setFilters((f) => ({ ...f, area: f.area === area ? "" : area }))}>{text}</button>
    );

    return (
        <div className="g-wrap">
            <div className="g-screen-head"><h1 className="g-h-screen">{t("guide.tab.places")}</h1></div>
            <div className="g-filters">
                <label className="g-search">
                    <Icon name="search" />
                    <input
                        type="search"
                        enterKeyHint="search"
                        autoComplete="off"
                        placeholder={t("guide.ask.placeholder")}
                        aria-label={t("guide.ask.placeholder")}
                        value={filters.query}
                        onChange={(event) => setFilters((f) => ({ ...f, query: event.target.value }))}
                    />
                </label>
                <div className="g-chips">
                    <button type="button" className="g-chip" aria-pressed={filters.type === "all" && !filters.open && !filters.area} onClick={() => setFilters((f) => ({ ...NO_FILTERS, query: f.query }))}>{t("guide.f.all")}</button>
                    <button type="button" className="g-chip" aria-pressed={filters.open} onClick={() => setFilters((f) => ({ ...f, open: !f.open }))}>{t("meta.openNow")}</button>
                    {TYPES.map((type) => (
                        <button key={type} type="button" className="g-chip" aria-pressed={filters.type === type} onClick={() => setFilters((f) => ({ ...f, type }))}>
                            <Icon name={type} className={`g-t-${type}`} />
                            {t(`guide.f.${type}`)}
                        </button>
                    ))}
                    <span className="g-chip-sep" />
                    {areaChip("atrani", "Atrani")}
                    {areaChip("amalfi", "Amalfi")}
                    {areaChip("beyond", t("guide.f.beyond"))}
                </div>
            </div>
            {total ? (
                sections.map((section, i) =>
                    visible[i].length ? (
                        <section key={section.title}>
                            <div className="g-sec-head" id={`sec-${i}`}>
                                <span className="g-count" aria-hidden="true">{visible[i].length}</span>
                                <div>
                                    <h2 className="g-h-sec">{section.title}</h2>
                                    <p dangerouslySetInnerHTML={{ __html: section.descriptionHtml }} />
                                </div>
                            </div>
                            <div className="g-rows">
                                {visible[i].map((place) => (
                                    <PlaceRow key={place.id} place={place} />
                                ))}
                            </div>
                        </section>
                    ) : null,
                )
            ) : (
                <div className="g-empty g-empty-tall">
                    <p>{t("guide.places.empty")}</p>
                    <button type="button" className="g-btn g-btn-line" onClick={() => setFilters(NO_FILTERS)}>{t("guide.places.clear")}</button>
                </div>
            )}
        </div>
    );
}
