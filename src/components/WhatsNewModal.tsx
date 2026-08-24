"use client";

import { useEffect } from "react";
import { WHATS_NEW, WHATS_NEW_TITLE } from "@/lib/whatsNew";
import IconButton from "./IconButton";
import { CloseIcon } from "./icons";

export default function WhatsNewModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 py-12"
      role="dialog"
      aria-modal
      aria-label="Novidades"
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-black/15 bg-(--background) shadow-2xl dark:border-white/15"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-2 border-b border-black/10 px-5 py-4 dark:border-white/10">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium tracking-wider text-amber-700 uppercase dark:text-amber-300">
              Novidades
            </p>
            <h2 className="text-lg font-semibold">{WHATS_NEW_TITLE}</h2>
          </div>
          <IconButton title="Fechar" onClick={onClose} className="-mt-1 -mr-2">
            <CloseIcon />
          </IconButton>
        </div>

        <ul className="space-y-4 px-5 py-4">
          {WHATS_NEW.map((item) => (
            <li key={item.title} className="flex gap-3">
              <span aria-hidden className="mt-0.5 text-2xl leading-none">
                {item.emoji}
              </span>
              <div className="min-w-0">
                <h3 className="font-medium">{item.title}</h3>
                <p className="text-sm opacity-75">{item.text}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-black/10 px-5 py-3 dark:border-white/10">
          <p className="text-xs opacity-50">Dá para rever isso depois no ✨ lá em cima.</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-amber-400"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
