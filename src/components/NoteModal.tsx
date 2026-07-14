"use client";

import { useCallback, useEffect, useState } from "react";
import type { Note, NoteInput } from "@/lib/types";
import ColorButton from "./ColorButton";
import IconButton from "./IconButton";
import { ArchiveIcon, PinFilledIcon, PinIcon, TrashIcon, UnarchiveIcon } from "./icons";

export default function NoteModal({
  note,
  onSave,
  onDelete,
  onClose,
}: {
  note: Note;
  onSave: (input: NoteInput) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [color, setColor] = useState(note.color);
  const [pinned, setPinned] = useState(note.pinned);
  const [archived, setArchived] = useState(note.archived);

  const save = useCallback(() => {
    const changed =
      title !== note.title ||
      content !== note.content ||
      color !== note.color ||
      pinned !== note.pinned ||
      archived !== note.archived;
    if (changed) onSave({ title, content, color, pinned, archived });
    onClose();
  }, [title, content, color, pinned, archived, note, onSave, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") save();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [save]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-24"
      onMouseDown={save}
      role="dialog"
      aria-modal
    >
      <div
        className={`note-${color} w-full max-w-xl rounded-lg border border-black/15 shadow-xl dark:border-white/15`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título"
            className="w-full bg-transparent px-4 pt-3 pb-1 font-medium outline-none placeholder:opacity-50"
          />
          <IconButton
            title={pinned ? "Desafixar nota" : "Fixar nota"}
            onClick={() => setPinned(!pinned)}
            className="m-1"
          >
            {pinned ? <PinFilledIcon /> : <PinIcon />}
          </IconButton>
        </div>
        <textarea
          autoFocus
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Criar uma nota…"
          rows={8}
          className="max-h-[60vh] w-full resize-none bg-transparent px-4 py-2 text-sm outline-none placeholder:opacity-50"
        />
        <div className="flex items-center justify-between p-2">
          <div className="flex items-center gap-1">
            <ColorButton value={color} onSelect={setColor} />
            <IconButton
              title={archived ? "Desarquivar" : "Arquivar"}
              onClick={() => setArchived(!archived)}
            >
              {archived ? <UnarchiveIcon /> : <ArchiveIcon />}
            </IconButton>
            <IconButton
              title="Excluir nota"
              onClick={() => {
                onDelete();
                onClose();
              }}
            >
              <TrashIcon />
            </IconButton>
          </div>
          <button
            type="button"
            onClick={save}
            className="rounded px-4 py-1.5 text-sm font-medium transition hover:bg-black/10 dark:hover:bg-white/10"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
