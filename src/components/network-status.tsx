"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLanguage } from "@/components/language-context";

type Toast = "offline" | "online" | null;

// The pill is a short notice, not a banner: it slides in, stays a moment and leaves.
const OFFLINE_VISIBLE_MS = 2000;
const ONLINE_VISIBLE_MS = 1500;
// Phones report a brief "offline" when the tab wakes up or the network switches.
// Only tell the guest when the connection is still gone after this pause.
const OFFLINE_CONFIRM_MS = 1200;

export function NetworkStatus() {
  const { t } = useLanguage();
  const [toast, setToast] = useState<Toast>(null);
  const wasOffline = useRef(false);
  const confirmTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const show = (kind: Exclude<Toast, null>, ms: number) => {
      window.clearTimeout(hideTimer.current);
      setToast(kind);
      hideTimer.current = window.setTimeout(() => setToast(null), ms);
    };

    const handleOffline = () => {
      window.clearTimeout(confirmTimer.current);
      confirmTimer.current = window.setTimeout(() => {
        if (navigator.onLine) return;
        wasOffline.current = true;
        show("offline", OFFLINE_VISIBLE_MS);
      }, OFFLINE_CONFIRM_MS);
    };

    const handleOnline = () => {
      window.clearTimeout(confirmTimer.current);
      if (!wasOffline.current) return;
      wasOffline.current = false;
      show("online", ONLINE_VISIBLE_MS);
    };

    if (!navigator.onLine) handleOffline();
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.clearTimeout(confirmTimer.current);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  const online = toast === "online";

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(5rem,calc(env(safe-area-inset-top)+4rem))] z-[10000] flex justify-center px-4 sm:bottom-[max(1rem,env(safe-area-inset-bottom))] sm:top-auto">
      <AnimatePresence>
        {toast && (
          <motion.button
            key={toast}
            type="button"
            role="status"
            aria-live="polite"
            onClick={() => setToast(null)}
            initial={{ opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className={`pointer-events-auto max-w-sm text-balance rounded-full px-4 py-2 text-center leading-snug font-sans text-xs font-semibold shadow-xl backdrop-blur-xl ${
              online
                ? "bg-emerald-700/90 text-white"
                : "border border-orange-400/25 bg-[#1A0A00]/90 text-[#FDF6F0]"
            }`}
          >
            <span className="mr-2" aria-hidden="true">{online ? "●" : "○"}</span>
            {online ? t("network.online") : t("network.offline")}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
