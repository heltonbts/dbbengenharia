"use client";

import { useState, useTransition } from "react";
import { createNote, deleteNote, updateNote } from "@/app/actions";
import type { Note, NoteInput } from "@/lib/types";
import NoteCard from "./NoteCard";
import NoteComposer from "./NoteComposer";
import NoteModal from "./NoteModal";
import { SearchIcon } from "./icons";

type View = "notes" | "archived";

export default function NotesApp({ notes }: { notes: Note[] }) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("notes");
  const [editing, setEditing] = useState<Note | null>(null);
  const [isPending, startTransition] = useTransition();

  const q = query.trim().toLowerCase();
  const visible = notes.filter(
    (n) =>
      (view === "archived" ? n.archived : !n.archived) &&
      (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
  );
  const pinned = view === "notes" ? visible.filter((n) => n.pinned) : [];
  const others = view === "notes" ? visible.filter((n) => !n.pinned) : visible;

  const run = (fn: () => Promise<void>) => startTransition(async () => fn());

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-(--background)/90 backdrop-blur dark:border-white/10">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <h1 className="text-xl font-semibold whitespace-nowrap">💡 Notas</h1>
          <div className="relative mx-auto w-full max-w-md">
            <SearchIcon className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 opacity-50" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar"
              className="w-full rounded-lg border border-black/10 bg-black/5 py-2 pr-4 pl-10 text-sm outline-none focus:border-black/30 dark:border-white/10 dark:bg-white/10 dark:focus:border-white/30"
            />
          </div>
          <span
            className={`text-xs whitespace-nowrap opacity-50 transition ${isPending ? "" : "invisible"}`}
          >
            Salvando…
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <nav className="flex gap-2 py-4">
          {(
            [
              ["notes", "Notas"],
              ["archived", "Arquivadas"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                view === key
                  ? "bg-amber-200 text-neutral-900 dark:bg-amber-300"
                  : "hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {view === "notes" && <NoteComposer onCreate={(input) => run(() => createNote(input))} />}

        {visible.length === 0 && (
          <p className="mt-16 text-center text-sm opacity-50">
            {q
              ? "Nenhuma nota encontrada."
              : view === "archived"
                ? "Suas notas arquivadas aparecem aqui."
                : "Suas notas aparecem aqui. Crie a primeira!"}
          </p>
        )}

        {pinned.length > 0 && (
          <section>
            <h2 className="mb-2 text-xs font-medium tracking-wider uppercase opacity-60">
              Fixadas
            </h2>
            <NotesGrid
              notes={pinned}
              onOpen={setEditing}
              onChange={(id, input) => run(() => updateNote(id, input))}
              onDelete={(id) => run(() => deleteNote(id))}
            />
          </section>
        )}

        {others.length > 0 && (
          <section className={pinned.length > 0 ? "mt-6" : ""}>
            {pinned.length > 0 && (
              <h2 className="mb-2 text-xs font-medium tracking-wider uppercase opacity-60">
                Outras
              </h2>
            )}
            <NotesGrid
              notes={others}
              onOpen={setEditing}
              onChange={(id, input) => run(() => updateNote(id, input))}
              onDelete={(id) => run(() => deleteNote(id))}
            />
          </section>
        )}
      </main>

      {editing && (
        <NoteModal
          note={editing}
          onSave={(input) => run(() => updateNote(editing.id, input))}
          onDelete={() => run(() => deleteNote(editing.id))}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function NotesGrid({
  notes,
  onOpen,
  onChange,
  onDelete,
}: {
  notes: Note[];
  onOpen: (note: Note) => void;
  onChange: (id: string, input: NoteInput) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="columns-1 gap-3 sm:columns-2 lg:columns-3 xl:columns-4">
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          onOpen={() => onOpen(note)}
          onChange={(input) => onChange(note.id, input)}
          onDelete={() => onDelete(note.id)}
        />
      ))}
    </div>
  );
}
