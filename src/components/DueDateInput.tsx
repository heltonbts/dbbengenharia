"use client";

import { CalendarIcon, CloseIcon } from "./icons";

/** Campo de prazo da tarefa (dia de calendário, sem hora). */
export default function DueDateInput({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm transition ${
        value ? "bg-black/10 dark:bg-white/15" : "opacity-70 hover:opacity-100"
      }`}
    >
      <CalendarIcon className="h-4 w-4 shrink-0 opacity-60" />
      <input
        type="date"
        aria-label="Prazo"
        title="Prazo da tarefa"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-[7.5rem] bg-transparent text-sm outline-none disabled:opacity-70"
      />
      {value && !disabled && (
        <button
          type="button"
          title="Tirar o prazo"
          aria-label="Tirar o prazo"
          onClick={() => onChange("")}
          className="shrink-0 opacity-50 transition hover:opacity-100"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      )}
    </span>
  );
}
