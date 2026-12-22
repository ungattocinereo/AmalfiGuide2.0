type ViewTransitionDocument = Document & {
    startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

export type ThemeName = "light" | "dark";

/**
 * Runs once per browser, before next-themes reads the saved theme. The button used to
 * save "light" even when the phone was light too, which kept the guide light after the
 * phone went dark. Those old values are dropped, so the guide follows the phone again.
 */
export const DROP_STALE_LIGHT = `try{if(!localStorage.getItem("theme-follows")){localStorage.setItem("theme-follows","1");if(localStorage.getItem("theme")==="light")localStorage.removeItem("theme")}}catch(e){}`;

/** Puts the theme class on <html>, the same way next-themes does. The class also sets color-scheme, in globals.css. */
export function setRootTheme(theme: ThemeName) {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
}

/**
 * Runs a theme change as a circle that opens from `origin` (viewport pixels).
 * Without View Transitions, or with reduced motion, the change is instant.
 */
export function withThemeTransition(update: () => void, origin?: { x: number; y: number }) {
    const doc = document as ViewTransitionDocument;
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        update();
        return;
    }
    const root = document.documentElement;
    root.style.setProperty("--g-reveal-x", `${origin?.x ?? window.innerWidth / 2}px`);
    root.style.setProperty("--g-reveal-y", `${origin?.y ?? window.innerHeight / 2}px`);
    root.classList.add("g-theme-anim");
    const done = () => root.classList.remove("g-theme-anim");
    doc.startViewTransition(update).finished.then(done, done);
}
