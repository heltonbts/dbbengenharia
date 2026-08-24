"use client";

import { useCallback, useEffect, useState } from "react";
import { toDateInput } from "@/lib/dates";
import { canEditTask, canEditTaskItem } from "@/lib/permissions";
import type { Label, SessionUser, TaskInput, TaskWithUsers, UserLite } from "@/lib/types";
import AssigneeSelect, { ItemAssigneeSelect } from "./AssigneeSelect";
import ColorButton from "./ColorButton";
import DueDateInput from "./DueDateInput";
import IconButton from "./IconButton";
import LabelPicker, { LabelChips } from "./LabelPicker";
import { CheckCircle, FailCircle, ProgressCircle } from "./TaskCard";
import { ArchiveIcon, CloseIcon, PinFilledIcon, PinIcon, TrashIcon, UnarchiveIcon } from "./icons";

export default function TaskModal({
  task,
  me,
  users,
  labels,
  onSave,
  onDelete,
  onClose,
  onToggleItem,
  onFailItem,
  onCommentItem,
  onProgressItem,
  onProgressCommentItem,
  onEditItem,
  onDeleteItem,
  onAddItem,
  onAssignItem,
  onToggleLabel,
  onManageLabels,
}: {
  task: TaskWithUsers;
  me: SessionUser;
  users: UserLite[];
  labels: Label[];
  onSave: (input: TaskInput) => void;
  onDelete: () => void;
  onClose: () => void;
  onToggleItem: (itemId: string, done: boolean) => void;
  onFailItem: (itemId: string, failed: boolean) => void;
  onCommentItem: (itemId: string, failureReason: string) => void;
  onProgressItem: (itemId: string, inProgress: boolean, progressReason?: string) => void;
  onProgressCommentItem: (itemId: string, progressReason: string) => void;
  onEditItem: (itemId: string, text: string) => void;
  onDeleteItem: (itemId: string) => void;
  onAddItem: (text: string) => void;
  onAssignItem: (itemId: string, assigneeId: string | null) => void;
  onToggleLabel: (labelId: string, on: boolean) => void;
  onManageLabels?: () => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [content, setContent] = useState(task.content);
  const [color, setColor] = useState(task.color);
  const [pinned, setPinned] = useState(task.pinned);
  const [archived, setArchived] = useState(task.archived);
  const [assigneeId, setAssigneeId] = useState<string | null>(task.assigneeId);
  const [dueDate, setDueDate] = useState(toDateInput(task.dueDate));
  const [itemDraft, setItemDraft] = useState("");

  const isAdmin = me.role === "ADMIN";
  const canEdit = canEditTask(me, task);

  const save = useCallback(() => {
    if (!canEdit) {
      onClose();
      return;
    }
    const changed =
      title !== task.title ||
      content !== task.content ||
      color !== task.color ||
      pinned !== task.pinned ||
      archived !== task.archived ||
      dueDate !== toDateInput(task.dueDate) ||
      (isAdmin && assigneeId !== task.assigneeId);
    if (changed) {
      // Funcionário não pode reatribuir: só o admin manda assigneeId ao servidor.
      const input: TaskInput = { title, content, color, pinned, archived, dueDate };
      if (isAdmin) input.assigneeId = assigneeId;
      onSave(input);
    }
    if (itemDraft.trim()) onAddItem(itemDraft.trim());
    onClose();
  }, [
    canEdit,
    isAdmin,
    title,
    content,
    color,
    pinned,
    archived,
    assigneeId,
    dueDate,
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
            <CheckCircle
              done={task.done}
              disabled={!canEdit}
              onToggle={() => onSave({ done: !task.done })}
            />
          </div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            readOnly={!canEdit}
            placeholder="Título"
            className={`w-full bg-transparent px-2 pt-3 pb-1 font-medium outline-none placeholder:opacity-50 ${task.done ? "line-through opacity-60" : ""}`}
          />
          {canEdit && (
            <IconButton
              title={pinned ? "Desafixar" : "Fixar"}
              onClick={() => setPinned(!pinned)}
              className="m-1"
            >
              {pinned ? <PinFilledIcon /> : <PinIcon />}
            </IconButton>
          )}
        </div>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          readOnly={!canEdit}
          placeholder="Descrição (opcional)"
          rows={3}
          className="max-h-[40vh] w-full resize-none bg-transparent px-4 py-2 text-sm outline-none placeholder:opacity-50"
        />
        <LabelChips
          labels={task.labels}
          onRemove={canEdit ? (labelId) => onToggleLabel(labelId, false) : undefined}
          className="px-4 pb-1"
        />
        <ul className="max-h-[35vh] space-y-1 overflow-y-auto px-4 pb-2">
          {task.items.map((item) => {
            const canEditItem = canEditTaskItem(me, item, task);
            return (
              <li key={item.id} className="group/item flex items-start gap-2 text-sm">
                <div className="mt-1 flex items-center gap-1">
                  <CheckCircle
                    small
                    done={item.done}
                    disabled={!canEditItem}
                    onToggle={() => onToggleItem(item.id, !item.done)}
                  />
                  <ProgressCircle
                    small
                    inProgress={item.inProgress}
                    disabled={!canEditItem}
                    onToggle={() => onProgressItem(item.id, !item.inProgress)}
                  />
                  <FailCircle
                    small
                    failed={item.failed}
                    disabled={!canEditItem}
                    onToggle={() => onFailItem(item.id, !item.failed)}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <input
                    key={item.id + item.text}
                    defaultValue={item.text}
                    readOnly={!canEditItem}
                    onBlur={(e) => {
                      const text = e.target.value.trim();
                      if (text && text !== item.text) onEditItem(item.id, text);
                    }}
                    className={`w-full bg-transparent py-0.5 outline-none ${
                      item.done
                        ? "line-through opacity-60"
                        : item.failed
                          ? "text-red-700 dark:text-red-300"
                          : item.inProgress
                            ? "text-blue-700 dark:text-blue-300"
                            : ""
                    }`}
                  />
                  {item.failed && (
                    <textarea
                      key={`${item.id}-${item.failureReason}`}
                      defaultValue={item.failureReason}
                      readOnly={!canEditItem}
                      onBlur={(e) => {
                        const failureReason = e.target.value.trim();
                        if (failureReason !== item.failureReason) {
                          onCommentItem(item.id, failureReason);
                        }
                      }}
                      rows={2}
                      placeholder="Por que não conseguiu?"
                      className="mt-1 w-full resize-none rounded border border-red-600/20 bg-red-600/10 px-2 py-1 text-xs text-red-800 outline-none placeholder:text-red-800/50 focus:border-red-600/50 dark:text-red-200 dark:placeholder:text-red-200/50"
                    />
                  )}
                  {item.inProgress && (
                    <textarea
                      key={`${item.id}-${item.progressReason}`}
                      defaultValue={item.progressReason}
                      readOnly={!canEditItem}
                      onBlur={(e) => {
                        const progressReason = e.target.value.trim();
                        if (progressReason !== item.progressReason) {
                          onProgressCommentItem(item.id, progressReason);
                        }
                      }}
                      rows={2}
                      placeholder="Por que está em andamento?"
                      className="mt-1 w-full resize-none rounded border border-blue-600/20 bg-blue-600/10 px-2 py-1 text-xs text-blue-800 outline-none placeholder:text-blue-800/50 focus:border-blue-600/50 dark:text-blue-200 dark:placeholder:text-blue-200/50"
                    />
                  )}
                </div>
                {(isAdmin || item.assigneeId) && (
                  <ItemAssigneeSelect
                    users={users}
                    value={item.assigneeId}
                    disabled={!isAdmin}
                    onChange={(assigneeId) => onAssignItem(item.id, assigneeId)}
                  />
                )}
                {canEditItem && (
                  <IconButton
                    title="Remover item"
                    onClick={() => onDeleteItem(item.id)}
                    className="!p-1 opacity-0 group-hover/item:opacity-60"
                  >
                    <CloseIcon className="h-3.5 w-3.5" />
                  </IconButton>
                )}
              </li>
            );
          })}
          {canEdit && (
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
          )}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2 p-2">
          <div className="flex flex-wrap items-center gap-2">
            {canEdit && <ColorButton value={color} onSelect={setColor} />}
            {canEdit && (
              <LabelPicker
                labels={labels}
                selected={task.labels.map((l) => l.id)}
                isAdmin={isAdmin}
                onToggle={onToggleLabel}
                onManage={onManageLabels}
              />
            )}
            <DueDateInput value={dueDate} onChange={setDueDate} disabled={!canEdit} />
            <AssigneeSelect
              users={users}
              value={assigneeId}
              disabled={!isAdmin}
              onChange={setAssigneeId}
            />
            {canEdit && (
              <>
                <IconButton
                  title={archived ? "Desarquivar" : "Arquivar"}
                  onClick={() => setArchived(!archived)}
                >
                  {archived ? <UnarchiveIcon /> : <ArchiveIcon />}
                </IconButton>
                <IconButton
                  title="Excluir tarefa"
                  onClick={() => {
                    onDelete();
                    onClose();
                  }}
                >
                  <TrashIcon />
                </IconButton>
              </>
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
          {task.assignee && task.creatorId !== task.assigneeId ? ` para ${task.assignee.name}` : ""}
        </p>
      </div>
    </div>
  );
}
