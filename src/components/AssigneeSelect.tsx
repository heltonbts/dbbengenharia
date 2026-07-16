"use client";

import type { UserLite } from "@/lib/types";

export function ItemAssigneeSelect({
  users,
  value,
  onChange,
  disabled = false,
}: {
  users: UserLite[];
  value: string | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
      disabled={disabled}
      title={disabled ? "Só Daniel pode designar afazeres" : "Designar afazer para alguém"}
      className={`max-w-28 shrink-0 rounded-full border bg-transparent px-1.5 py-0.5 text-xs outline-none dark:[&>option]:bg-neutral-800 ${
        disabled ? "appearance-none" : "cursor-pointer"
      } ${
        value
          ? "border-black/25 font-medium dark:border-white/30"
          : disabled
            ? "border-black/15 opacity-50 dark:border-white/20"
            : "border-black/15 opacity-50 hover:opacity-100 dark:border-white/20"
      }`}
    >
      <option value="">— ninguém</option>
      {users.map((u) => (
        <option key={u.id} value={u.id}>
          {u.name}
        </option>
      ))}
    </select>
  );
}

export default function AssigneeSelect({
  users,
  value,
  onChange,
  disabled = false,
}: {
  users: UserLite[];
  value: string | null;
  onChange: (id: string | null) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex items-center gap-1.5 text-sm">
      <span className="opacity-60">Para:</span>
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
        disabled={disabled}
        title={disabled ? "Só Daniel pode reatribuir tarefas" : undefined}
        className={`rounded-full border border-black/15 bg-transparent px-2 py-1 text-sm outline-none dark:border-white/20 dark:[&>option]:bg-neutral-800 ${
          disabled ? "appearance-none opacity-70" : "cursor-pointer"
        }`}
      >
        <option value="">— ninguém</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
    </label>
  );
}
