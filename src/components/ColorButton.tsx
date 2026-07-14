"use client";

import { useEffect, useRef, useState } from "react";
import { NOTE_COLORS } from "@/lib/colors";
import IconButton from "./IconButton";
import { CheckIcon, PaletteIcon } from "./icons";

export default function ColorButton({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (color: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
      <IconButton title="Cor de fundo" onClick={() => setOpen(!open)}>
        <PaletteIcon />
      </IconButton>
      {open && (
        <div className="absolute top-full left-0 z-20 mt-1 flex w-46 flex-wrap gap-1 rounded-lg border border-black/10 bg-white p-2 shadow-lg dark:border-white/15 dark:bg-neutral-800">
          {NOTE_COLORS.map((c) => (
            <button
              key={c.key}
              type="button"
              title={c.label}
              aria-label={c.label}
              onClick={() => {
                onSelect(c.key);
                setOpen(false);
              }}
              className={`note-${c.key} flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                value === c.key
                  ? "border-violet-500"
                  : "border-black/15 hover:border-black/40 dark:border-white/20 dark:hover:border-white/50"
              }`}
            >
              {value === c.key && <CheckIcon className="h-4 w-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
