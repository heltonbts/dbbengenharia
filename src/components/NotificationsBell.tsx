"use client";

import { useEffect, useRef, useState } from "react";
import type { Notification } from "@/lib/types";
import { BellIcon } from "./icons";

function timeAgo(date: Date | string) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "agora";
  const m = Math.floor(s / 60);
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `há ${h} h`;
  return `há ${Math.floor(h / 24)} d`;
}

export default function NotificationsBell({
  notifications,
  onOpen,
}: {
  notifications: Notification[];
  onOpen: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title="Notificações"
        aria-label="Notificações"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next && unread > 0) onOpen();
        }}
        className="relative rounded-full p-2 opacity-70 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
      >
        <BellIcon />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute top-full right-0 z-50 mt-1 w-80 rounded-lg border border-black/10 bg-white shadow-lg dark:border-white/15 dark:bg-neutral-800">
          <p className="border-b border-black/10 px-4 py-2 text-sm font-semibold dark:border-white/10">
            Notificações
          </p>
          {notifications.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm opacity-50">Nenhuma notificação.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={`border-b border-black/5 px-4 py-2.5 text-sm last:border-0 dark:border-white/5 ${
                    n.read ? "opacity-70" : "font-medium"
                  }`}
                >
                  <span className="flex items-start gap-2">
                    {!n.read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                    )}
                    <span className="min-w-0 flex-1 break-words">{n.message}</span>
                  </span>
                  <span className="mt-0.5 block text-xs opacity-50">{timeAgo(n.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
