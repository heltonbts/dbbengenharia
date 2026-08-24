"use client";

import { useState, useTransition } from "react";
import { createLabel, deleteLabel, updateLabel } from "@/app/actions";
import { LABEL_COLORS, labelStyle } from "@/lib/labels";
import type { Label } from "@/lib/types";
import IconButton from "./IconButton";
import { CloseIcon, TrashIcon } from "./icons";

function ColorDots({ value, onPick }: { value: string; onPick: (color: string) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      {LABEL_COLORS.map((c) => (
        <button
          key={c.key}
          type="button"
          title={c.label}
          aria-label={`Cor ${c.label}`}
          onClick={() => onPick(c.key)}
          className={`h-4 w-4 rounded-full transition ${c.dot} ${
            value === c.key
              ? "ring-2 ring-neutral-900 ring-offset-1 dark:ring-white dark:ring-offset-neutral-800"
              : "opacity-60 hover:opacity-100"
          }`}
        />
      ))}
    </div>
  );
}

/** Tela do Daniel para criar, renomear, recolorir e apagar marcadores. */
export default function LabelsManager({
  labels,
  onClose,
}: {
  labels: Label[];
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLORS[0].key);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const run = (fn: () => Promise<unknown>) => startTransition(async () => void (await fn()));

  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setName("");
    run(() => createLabel(trimmed, color));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24"
      role="dialog"
      aria-modal
      onMouseDown={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border border-black/15 bg-(--background) shadow-xl dark:border-white/15"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/10 px-4 py-3 dark:border-white/10">
          <h2 className="font-medium">Marcadores</h2>
          <IconButton title="Fechar" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>

        <ul className="max-h-[50vh] space-y-1 overflow-y-auto p-3">
          {labels.length === 0 && (
            <li className="px-1 py-2 text-sm opacity-60">
              Nenhum marcador ainda. Crie um abaixo — por exemplo “Aguardando IQUAMA”.
            </li>
          )}
          {labels.map((label) => (
            <li key={label.id} className="flex items-center gap-2">
              <span className={`h-3 w-3 shrink-0 rounded-full ${labelStyle(label.color).dot}`} />
              <input
                key={label.id + label.name}
                defaultValue={label.name}
                onBlur={(e) => {
                  const next = e.target.value.trim();
                  if (next && next !== label.name) run(() => updateLabel(label.id, { name: next }));
                }}
                className="min-w-0 flex-1 rounded bg-black/5 px-2 py-1 text-sm outline-none dark:bg-white/10"
              />
              <ColorDots
                value={label.color}
                onPick={(c) => c !== label.color && run(() => updateLabel(label.id, { color: c }))}
              />
              <button
                type="button"
                title={
                  confirmDelete === label.id
                    ? "Clique de novo para excluir"
                    : `Excluir "${label.name}"`
                }
                onClick={() => {
                  if (confirmDelete === label.id) {
                    setConfirmDelete(null);
                    run(() => deleteLabel(label.id));
                  } else {
                    setConfirmDelete(label.id);
                  }
                }}
                className={`shrink-0 rounded-full p-1.5 transition ${
                  confirmDelete === label.id
                    ? "bg-red-600 text-white"
                    : "opacity-50 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
                }`}
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2 border-t border-black/10 p-3 dark:border-white/10">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                create();
              }
            }}
            placeholder="Novo marcador"
            className="min-w-0 flex-1 rounded bg-black/5 px-2 py-1.5 text-sm outline-none placeholder:opacity-50 dark:bg-white/10"
          />
          <ColorDots value={color} onPick={setColor} />
          <button
            type="button"
            onClick={create}
            className="shrink-0 rounded bg-neutral-800 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-neutral-700 dark:bg-neutral-200 dark:text-neutral-900 dark:hover:bg-white"
          >
            Criar
          </button>
        </div>
        <p className="px-4 pb-3 text-xs opacity-50">
          Excluir um marcador só tira ele das tarefas — nenhuma tarefa é apagada.
        </p>
      </div>
    </div>
  );
}
