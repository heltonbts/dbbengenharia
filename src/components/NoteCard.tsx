"use client";

import type { Note, NoteInput } from "@/lib/types";
import ColorButton from "./ColorButton";
import ExpandableText from "./ExpandableText";
import IconButton from "./IconButton";
import {
  ArchiveIcon,
  DragIcon,
  EditIcon,
  PinFilledIcon,
  PinIcon,
  TrashIcon,
  UnarchiveIcon,
} from "./icons";

export default function NoteCard({
  note,
  dragging = false,
  onOpen,
  onChange,
  onDelete,
  onDragStart,
}: {
  note: Note;
  dragging?: boolean;
  onOpen: () => void;
  onChange: (input: NoteInput) => void;
  onDelete: () => void;
  onDragStart?: (e: React.PointerEvent) => void;
}) {
  return (
    <div
      data-card-id={note.id}
      className={`note-${note.color} group relative mb-3 break-inside-avoid rounded-lg border border-black/15 p-3 transition-shadow hover:shadow-md dark:border-white/15 ${
        dragging ? "opacity-60 shadow-lg ring-2 ring-violet-500" : ""
      }`}
    >
      {onDragStart && (
        <button
          type="button"
          data-drag-handle
          title="Arrastar para mover o card"
          aria-label="Arrastar para mover o card"
          onPointerDown={(e) => {
            e.stopPropagation();
            onDragStart(e);
          }}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-1 right-9 z-10 cursor-grab touch-none rounded-full p-2 opacity-0 transition group-hover:opacity-60 active:cursor-grabbing"
        >
          <DragIcon className="h-4 w-4" />
        </button>
      )}
      <div onClick={onOpen} className="cursor-pointer">
        {note.title && <h3 className="mb-1 pr-16 font-medium break-words">{note.title}</h3>}
        {note.content && <ExpandableText text={note.content} clampClass="line-clamp-[12]" />}
        {!note.title && !note.content && <p className="text-sm opacity-50">Nota vazia</p>}
      </div>
      <div
        className={`absolute top-1 right-1 z-10 transition ${note.pinned ? "" : "opacity-0 group-hover:opacity-100"}`}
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
