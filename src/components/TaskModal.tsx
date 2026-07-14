"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionUser, TaskInput, TaskWithUsers, UserLite } from "@/lib/types";
import AssigneeSelect from "./AssigneeSelect";
import ColorButton from "./ColorButton";
import IconButton from "./IconButton";
import { ArchiveIcon, CheckIcon, PinFilledIcon, PinIcon, TrashIcon, UnarchiveIcon } from "./icons";

export default function TaskModal({
  task,
  me,
  users,
  onSave,
  onDelete,
  onClose,
}: {
  task: TaskWithUsers;
  me: SessionUser;
  users: UserLite[];
  onSave: (input: TaskInput) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [content, setContent] = useState(task.content);
  const [color, setColor] = useState(task.color);
  const [pinned, setPinned] = useState(task.pinned);
  const [archived, setArchived] = useState(task.archived);
  const [done, setDone] = useState(task.done);
  const [assigneeId, setAssigneeId] = useState(task.assigneeId);

  const canDelete = me.role === "ADMIN" || task.creatorId === me.id || task.assigneeId === me.id;

  const save = useCallback(() => {
    const changed =
      title !== task.title ||
      content !== task.content ||
      color !== task.color ||
      pinned !== task.pinned ||
      archived !== task.archived ||
      done !== task.done ||
      assigneeId !== task.assigneeId;
    if (changed) onSave({ title, content, color, pinned, archived, done, assigneeId });
    onClose();
  }, [title, content, color, pinned, archived, done, assigneeId, task, onSave, onClose]);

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
        <div className="flex items-start gap-1 pl-4">
          <button
            type="button"
            title={done ? "Marcar como pendente" : "Marcar como concluída"}
            onClick={() => setDone(!done)}
            className={`mt-4 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
              done
                ? "border-green-600 bg-green-600 text-white"
                : "border-black/30 hover:border-black/60 dark:border-white/40 dark:hover:border-white/70"
            }`}
          >
            {done && <CheckIcon className="h-3 w-3" />}
          </button>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título"
            className={`w-full bg-transparent px-2 pt-3 pb-1 font-medium outline-none placeholder:opacity-50 ${done ? "line-through opacity-60" : ""}`}
          />
          <IconButton
            title={pinned ? "Desafixar" : "Fixar"}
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
          placeholder="Descreva a tarefa…"
          rows={8}
          className="max-h-[60vh] w-full resize-none bg-transparent px-4 py-2 text-sm outline-none placeholder:opacity-50"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 p-2">
          <div className="flex flex-wrap items-center gap-2">
            <ColorButton value={color} onSelect={setColor} />
            <AssigneeSelect users={users} value={assigneeId} onChange={setAssigneeId} />
            <IconButton
              title={archived ? "Desarquivar" : "Arquivar"}
              onClick={() => setArchived(!archived)}
            >
              {archived ? <UnarchiveIcon /> : <ArchiveIcon />}
            </IconButton>
            {canDelete && (
              <IconButton
                title="Excluir tarefa"
                onClick={() => {
                  onDelete();
                  onClose();
                }}
              >
                <TrashIcon />
              </IconButton>
            )}
          </div>
          <button
            type="button"
            onClick={save}
            className="rounded px-4 py-1.5 text-sm font-medium transition hover:bg-black/10 dark:hover:bg-white/10"
          >
            Fechar
          </button>
        </div>
        <p className="px-4 pb-3 text-xs opacity-50">
          Criada por {task.creator.name}
          {task.creatorId !== task.assigneeId ? ` para ${task.assignee.name}` : ""}
        </p>
      </div>
    </div>
  );
}
