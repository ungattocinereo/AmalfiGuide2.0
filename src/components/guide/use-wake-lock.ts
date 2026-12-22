"use client";

import { useEffect, type RefObject } from "react";

/** Keeps the phone's screen on while the element is in view, e.g. the map of a trail being walked. */
export function useWakeLock(ref: RefObject<Element | null>) {
    useEffect(() => {
        const node = ref.current;
        if (!node || !("wakeLock" in navigator)) return;
        let wanted = false;
        let asking = false;
        let lock: WakeLockSentinel | null = null;
        const sync = async () => {
            const on = wanted && document.visibilityState === "visible";
            if (!on) {
                void lock?.release();
                lock = null;
                return;
            }
            if (asking || (lock && !lock.released)) return;
            asking = true;
            try {
                lock = await navigator.wakeLock.request("screen");
            } catch {
                // Low battery or not allowed: the screen dims as usual.
            }
            asking = false;
            // The map may have gone out of view in the meantime.
            if (!wanted) void sync();
        };
        const observer = new IntersectionObserver(([entry]) => {
            wanted = entry.isIntersecting;
            void sync();
        }, { threshold: 0.3 });
        observer.observe(node);
        // The browser drops the lock whenever the guest looks at another app.
        document.addEventListener("visibilitychange", sync);
        return () => {
            wanted = false;
            observer.disconnect();
            document.removeEventListener("visibilitychange", sync);
            void sync();
        };
    }, [ref]);
}
