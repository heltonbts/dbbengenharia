"use client";

import type { Note, NoteInput } from "@/lib/types";
import ColorButton from "./ColorButton";
import IconButton from "./IconButton";
import { ArchiveIcon, EditIcon, PinFilledIcon, PinIcon, TrashIcon, UnarchiveIcon } from "./icons";

export default function NoteCard({
  note,
  onOpen,
  onChange,
  onDelete,
}: {
  note: Note;
  onOpen: () => void;
  onChange: (input: NoteInput) => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={`note-${note.color} group relative mb-3 break-inside-avoid rounded-lg border border-black/15 p-3 transition-shadow hover:shadow-md dark:border-white/15`}
    >
      <div onClick={onOpen} className="cursor-pointer">
        {note.title && <h3 className="mb-1 pr-8 font-medium break-words">{note.title}</h3>}
        {note.content && (
          <p className="line-clamp-[12] text-sm break-words whitespace-pre-wrap">{note.content}</p>
        )}
        {!note.title && !note.content && <p className="text-sm opacity-50">Nota vazia</p>}
      </div>
      <div
        className={`absolute top-1 right-1 transition ${note.pinned ? "" : "opacity-0 group-hover:opacity-100"}`}
      >
        <IconButton
          title={note.pinned ? "Desafixar nota" : "Fixar nota"}
          onClick={() => onChange({ pinned: !note.pinned })}
        >
          {note.pinned ? <PinFilledIcon /> : <PinIcon />}
        </IconButton>
      </div>
      <div className="mt-2 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
        <IconButton title="Editar nota" onClick={onOpen}>
          <EditIcon />
        </IconButton>
        <ColorButton value={note.color} onSelect={(color) => onChange({ color })} />
        <IconButton
          title={note.archived ? "Desarquivar" : "Arquivar"}
          onClick={() => onChange({ archived: !note.archived })}
        >
          {note.archived ? <UnarchiveIcon /> : <ArchiveIcon />}
        </IconButton>
        <IconButton title="Excluir nota" onClick={onDelete}>
          <TrashIcon />
        </IconButton>
      </div>
    </div>
  );
}
