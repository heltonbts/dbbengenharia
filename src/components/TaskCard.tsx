"use client";

import type { SessionUser, TaskInput, TaskWithUsers } from "@/lib/types";
import ColorButton from "./ColorButton";
import IconButton from "./IconButton";
import { ArchiveIcon, CheckIcon, PinFilledIcon, PinIcon, TrashIcon, UnarchiveIcon } from "./icons";

export default function TaskCard({
  task,
  me,
  onOpen,
  onChange,
  onDelete,
}: {
  task: TaskWithUsers;
  me: SessionUser;
  onOpen: () => void;
  onChange: (input: TaskInput) => void;
  onDelete: () => void;
}) {
  const canDelete = me.role === "ADMIN" || task.creatorId === me.id || task.assigneeId === me.id;

  return (
    <div
      className={`note-${task.color} group relative mb-3 break-inside-avoid rounded-lg border border-black/15 p-3 transition-shadow hover:shadow-md dark:border-white/15`}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          title={task.done ? "Marcar como pendente" : "Marcar como concluída"}
          aria-label={task.done ? "Marcar como pendente" : "Marcar como concluída"}
          onClick={() => onChange({ done: !task.done })}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
            task.done
              ? "border-green-600 bg-green-600 text-white"
              : "border-black/30 hover:border-black/60 dark:border-white/40 dark:hover:border-white/70"
          }`}
        >
          {task.done && <CheckIcon className="h-3 w-3" />}
        </button>
        <div
          onClick={onOpen}
          className={`min-w-0 flex-1 cursor-pointer ${task.done ? "opacity-60" : ""}`}
        >
          {task.title && (
            <h3 className={`mb-1 pr-6 font-medium break-words ${task.done ? "line-through" : ""}`}>
              {task.title}
            </h3>
          )}
          {task.content && (
            <p className="line-clamp-[12] text-sm break-words whitespace-pre-wrap">
              {task.content}
            </p>
          )}
          {!task.title && !task.content && <p className="text-sm opacity-50">Tarefa vazia</p>}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-7 text-xs">
        <span className="rounded-full bg-black/10 px-2 py-0.5 font-medium dark:bg-white/15">
          {task.assignee.id === me.id ? "Para mim" : `Para ${task.assignee.name}`}
        </span>
        {task.creatorId !== task.assigneeId && (
          <span className="opacity-60">
            {task.creatorId === me.id ? "atribuída por mim" : `por ${task.creator.name}`}
          </span>
        )}
      </div>
      <div
        className={`absolute top-1 right-1 transition ${task.pinned ? "" : "opacity-0 group-hover:opacity-100"}`}
      >
        <IconButton
          title={task.pinned ? "Desafixar" : "Fixar"}
          onClick={() => onChange({ pinned: !task.pinned })}
        >
          {task.pinned ? <PinFilledIcon /> : <PinIcon />}
        </IconButton>
      </div>
      <div className="mt-1 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
        <ColorButton value={task.color} onSelect={(color) => onChange({ color })} />
        <IconButton
          title={task.archived ? "Desarquivar" : "Arquivar"}
          onClick={() => onChange({ archived: !task.archived })}
        >
          {task.archived ? <UnarchiveIcon /> : <ArchiveIcon />}
        </IconButton>
        {canDelete && (
          <IconButton title="Excluir tarefa" onClick={onDelete}>
            <TrashIcon />
          </IconButton>
        )}
      </div>
    </div>
  );
}
