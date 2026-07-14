"use client";

import { useActionState, useState } from "react";
import { login } from "@/app/actions";
import type { UserLite } from "@/lib/types";

const AVATAR_COLORS = ["note-coral", "note-mint", "note-fog", "note-dusk"];

export default function LoginForm({ users }: { users: UserLite[] }) {
  const [state, formAction, pending] = useActionState(login, null);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <form action={formAction} className="w-full max-w-sm">
      <div className="mb-6 grid grid-cols-2 gap-3">
        {users.map((u, i) => (
          <button
            key={u.id}
            type="button"
            onClick={() => setSelected(u.username)}
            className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition ${
              selected === u.username
                ? "border-violet-500 shadow-md"
                : "border-black/10 hover:border-black/30 dark:border-white/15 dark:hover:border-white/40"
            }`}
          >
            <span
              className={`${AVATAR_COLORS[i % AVATAR_COLORS.length]} flex h-12 w-12 items-center justify-center rounded-full text-lg font-semibold`}
            >
              {u.name.charAt(0).toUpperCase()}
            </span>
            <span className="text-sm font-medium">{u.name}</span>
          </button>
        ))}
      </div>
      <input type="hidden" name="username" value={selected ?? ""} />
      <input
        type="password"
        name="password"
        placeholder="Senha"
        required
        className="mb-3 w-full rounded-lg border border-black/15 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-black/40 dark:border-white/15 dark:focus:border-white/40"
      />
      {state?.error && <p className="mb-3 text-sm text-red-600 dark:text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={!selected || pending}
        className="w-full rounded-lg bg-amber-300 py-2.5 text-sm font-semibold text-neutral-900 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
