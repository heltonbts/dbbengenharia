"use client";

import { useCallback, useEffect, useState } from "react";
import type { SessionUser, TaskInput, TaskWithUsers, UserLite } from "@/lib/types";
import AssigneeSelect, { ItemAssigneeSelect } from "./AssigneeSelect";
import ColorButton from "./ColorButton";
import IconButton from "./IconButton";
import { CheckCircle } from "./TaskCard";
import { ArchiveIcon, CloseIcon, PinFilledIcon, PinIcon, TrashIcon, UnarchiveIcon } from "./icons";

export default function TaskModal({
  task,
  me,
  users,
  onSave,
  onDelete,
  onClose,
  onToggleItem,
  onEditItem,
  onDeleteItem,
  onAddItem,
  onAssignItem,
}: {
  task: TaskWithUsers;
  me: SessionUser;
  users: UserLite[];
  onSave: (input: TaskInput) => void;
  onDelete: () => void;
  onClose: () => void;
  onToggleItem: (itemId: string, done: boolean) => void;
  onEditItem: (itemId: string, text: string) => void;
  onDeleteItem: (itemId: string) => void;
  onAddItem: (text: string) => void;
  onAssignItem: (itemId: string, assigneeId: string | null) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [content, setContent] = useState(task.content);
  const [color, setColor] = useState(task.color);
  const [pinned, setPinned] = useState(task.pinned);
  const [archived, setArchived] = useState(task.archived);
  const [assigneeId, setAssigneeId] = useState(task.assigneeId);
  const [itemDraft, setItemDraft] = useState("");

  const canDelete = me.role === "ADMIN" || task.creatorId === me.id || task.assigneeId === me.id;

  const save = useCallback(() => {
    const changed =
      title !== task.title ||
      content !== task.content ||
      color !== task.color ||
      pinned !== task.pinned ||
      archived !== task.archived ||
      assigneeId !== task.assigneeId;
    if (changed) onSave({ title, content, color, pinned, archived, assigneeId });
    if (itemDraft.trim()) onAddItem(itemDraft.trim());
    onClose();
  }, [
    title,
    content,
    color,
    pinned,
    archived,
    assigneeId,
    itemDraft,
    task,
    onSave,
    onAddItem,
    onClose,
  ]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") save();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [save]);

  const addItem = () => {
    const text = itemDraft.trim();
    if (!text) return;
    onAddItem(text);
    setItemDraft("");
  };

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
          <div className="mt-4">
            <CheckCircle done={task.done} onToggle={() => onSave({ done: !task.done })} />
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título"
            className={`w-full bg-transparent px-2 pt-3 pb-1 font-medium outline-none placeholder:opacity-50 ${task.done ? "line-through opacity-60" : ""}`}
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
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Descrição (opcional)"
          rows={3}
          className="max-h-[40vh] w-full resize-none bg-transparent px-4 py-2 text-sm outline-none placeholder:opacity-50"
        />
        <ul className="max-h-[35vh] space-y-1 overflow-y-auto px-4 pb-2">
          {task.items.map((item) => (
            <li key={item.id} className="group/item flex items-center gap-2 text-sm">
              <CheckCircle
                small
                done={item.done}
                onToggle={() => onToggleItem(item.id, !item.done)}
              />
              <input
                key={item.id + item.text}
                defaultValue={item.text}
                onBlur={(e) => {
                  const text = e.target.value.trim();
                  if (text && text !== item.text) onEditItem(item.id, text);
                }}
                className={`w-full bg-transparent py-0.5 outline-none ${item.done ? "line-through opacity-60" : ""}`}
              />
              <ItemAssigneeSelect
                users={users}
                value={item.assigneeId}
                onChange={(assigneeId) => onAssignItem(item.id, assigneeId)}
              />
              <IconButton
                title="Remover item"
                onClick={() => onDeleteItem(item.id)}
                className="!p-1 opacity-0 group-hover/item:opacity-60"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </IconButton>
            </li>
          ))}
          <li className="flex items-center gap-2 text-sm">
            <span className="h-4 w-4 shrink-0 rounded-full border-2 border-dashed border-black/30 dark:border-white/40" />
            <input
              value={itemDraft}
              onChange={(e) => setItemDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addItem();
                }
              }}
              placeholder="Adicionar afazer (Enter)"
              className="w-full bg-transparent py-1 outline-none placeholder:opacity-50"
            />
          </li>
        </ul>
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
