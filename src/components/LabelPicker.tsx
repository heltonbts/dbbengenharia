"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createLabel } from "@/app/actions";
import { LABEL_COLORS, labelStyle } from "@/lib/labels";
import type { Label } from "@/lib/types";
import IconButton from "./IconButton";
import { CheckIcon, TagIcon } from "./icons";

export function LabelChips({
  labels,
  onRemove,
  className = "",
}: {
  labels: Label[];
  onRemove?: (labelId: string) => void;
  className?: string;
}) {
  if (labels.length === 0) return null;
  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`}>
      {labels.map((label) => {
        const style = labelStyle(label.color);
        return (
          <span
            key={label.id}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${style.chip}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
            {label.name}
            {onRemove && (
              <button
                type="button"
                title={`Tirar "${label.name}"`}
                aria-label={`Tirar marcador ${label.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(label.id);
                }}
                className="opacity-50 transition hover:opacity-100"
              >
                ×
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}

export default function LabelPicker({
  labels,
  selected,
  isAdmin,
  onToggle,
  onManage,
}: {
  labels: Label[];
  selected: string[];
  isAdmin: boolean;
  onToggle: (labelId: string, on: boolean) => void;
  onManage?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const create = () => {
    const name = draft.trim();
    if (!name) return;
    setDraft("");
    // Cor nova entra rodando a paleta, para os marcadores não saírem todos iguais.
    const color = LABEL_COLORS[labels.length % LABEL_COLORS.length].key;
    startTransition(async () => {
      const id = await createLabel(name, color);
      if (id) onToggle(id, true);
    });
  };

  return (
    <div ref={ref} className="relative">
      <IconButton title="Marcadores" onClick={() => setOpen(!open)}>
        <TagIcon />
      </IconButton>
      {open && (
        <div
          className="absolute top-full left-0 z-30 mt-1 w-60 rounded-lg border border-black/10 bg-white p-1.5 shadow-lg dark:border-white/15 dark:bg-neutral-800"
          onClick={(e) => e.stopPropagation()}
        >
          <p className="px-2 py-1 text-xs font-medium tracking-wider uppercase opacity-50">
            Marcadores
          </p>
          <div className="max-h-56 overflow-y-auto">
            {labels.length === 0 && (
              <p className="px-2 py-1.5 text-xs opacity-60">
                {isAdmin ? "Crie o primeiro abaixo." : "Nenhum marcador ainda."}
              </p>
            )}
            {labels.map((label) => {
              const on = selected.includes(label.id);
              const style = labelStyle(label.color);
              return (
                <button
                  key={label.id}
                  type="button"
                  onClick={() => onToggle(label.id, !on)}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} />
                  <span className="min-w-0 flex-1 truncate">{label.name}</span>
                  {on && <CheckIcon className="h-4 w-4 shrink-0 opacity-70" />}
                </button>
              );
            })}
          </div>
          {isAdmin && (
            <div className="mt-1 border-t border-black/10 pt-1 dark:border-white/10">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    create();
                  }
                }}
                placeholder="Novo marcador (Enter)"
                className="w-full rounded bg-black/5 px-2 py-1.5 text-sm outline-none placeholder:opacity-50 dark:bg-white/10"
              />
              {onManage && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onManage();
                  }}
                  className="mt-1 w-full rounded px-2 py-1.5 text-left text-xs opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
                >
                  Gerenciar marcadores…
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
