"use client";

import type { UserLite } from "@/lib/types";

export default function AssigneeSelect({
  users,
  value,
  onChange,
}: {
  users: UserLite[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="flex items-center gap-1.5 text-sm">
      <span className="opacity-60">Para:</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer rounded-full border border-black/15 bg-transparent px-2 py-1 text-sm outline-none dark:border-white/20 dark:[&>option]:bg-neutral-800"
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
    </label>
  );
}
