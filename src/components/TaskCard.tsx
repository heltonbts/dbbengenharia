"use client";

import { useState } from "react";
import { daysUntil, dueLabel } from "@/lib/dates";
import { canEditTask, canEditTaskItem } from "@/lib/permissions";
import type { Label, SessionUser, TaskInput, TaskItemWithUser, TaskWithUsers } from "@/lib/types";
import ColorButton from "./ColorButton";
import ExpandableText from "./ExpandableText";
import IconButton from "./IconButton";
import LabelPicker, { LabelChips } from "./LabelPicker";
import {
  ArchiveIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  DragIcon,
  EditIcon,
  PinFilledIcon,
  PinIcon,
  TrashIcon,
  UnarchiveIcon,
} from "./icons";

export function CheckCircle({
  done,
  onToggle,
  small = false,
  disabled = false,
}: {
  done: boolean;
  onToggle: () => void;
  small?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={
        disabled ? "Só o responsável pode alterar" : done ? "Desmarcar" : "Marcar como concluído"
      }
      aria-label={done ? "Desmarcar" : "Marcar como concluído"}
      onClick={onToggle}
      className={`flex shrink-0 items-center justify-center rounded-full border-2 transition ${
        small ? "h-4 w-4" : "h-5 w-5"
      } ${
        done
          ? "border-green-600 bg-green-600 text-white"
          : disabled
            ? "border-black/20 dark:border-white/25"
            : "border-black/30 hover:border-black/60 dark:border-white/40 dark:hover:border-white/70"
      } ${disabled ? "cursor-default" : ""}`}
    >
      {done && <CheckIcon className={small ? "h-2.5 w-2.5" : "h-3 w-3"} />}
    </button>
  );
}

export function ProgressCircle({
  inProgress,
  onToggle,
  small = false,
  disabled = false,
}: {
  inProgress: boolean;
  onToggle: () => void;
  small?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={
        disabled
          ? "Só o responsável pode alterar"
          : inProgress
            ? "Remover marca de em andamento"
            : "Marcar como em andamento"
      }
      aria-label={inProgress ? "Remover marca de em andamento" : "Marcar como em andamento"}
      onClick={onToggle}
      className={`flex shrink-0 items-center justify-center rounded-full border-2 transition ${
        small ? "h-4 w-4" : "h-5 w-5"
      } ${
        inProgress
          ? "border-blue-600 bg-blue-600 text-white"
          : disabled
            ? "border-black/15 text-transparent dark:border-white/20"
            : "border-black/20 text-transparent hover:border-blue-500 hover:text-blue-600 dark:border-white/30 dark:hover:border-blue-400 dark:hover:text-blue-400"
      } ${disabled ? "cursor-default" : ""}`}
    >
      <span className={`rounded-full bg-current ${small ? "h-1.5 w-1.5" : "h-2 w-2"}`} />
    </button>
  );
}

export function FailCircle({
  failed,
  onToggle,
  small = false,
  disabled = false,
}: {
  failed: boolean;
  onToggle: () => void;
  small?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={
        disabled
          ? "Só o responsável pode alterar"
          : failed
            ? "Remover marca de não consegui"
            : "Marcar como não consegui"
      }
      aria-label={failed ? "Remover marca de não consegui" : "Marcar como não consegui"}
      onClick={onToggle}
      className={`flex shrink-0 items-center justify-center rounded-full border-2 transition ${
        small ? "h-4 w-4" : "h-5 w-5"
      } ${
        failed
          ? "border-red-600 bg-red-600 text-white"
          : disabled
            ? "border-black/15 text-transparent dark:border-white/20"
            : "border-black/20 text-transparent hover:border-red-500 hover:text-red-600 dark:border-white/30 dark:hover:border-red-400 dark:hover:text-red-400"
      } ${disabled ? "cursor-default" : ""}`}
    >
      <CloseIcon className={small ? "h-2.5 w-2.5" : "h-3 w-3"} />
    </button>
  );
}

export default function TaskCard({
  task,
  me,
  labels,
  collapsed = false,
  dragging = false,
  onToggleCollapsed,
  onOpen,
  onChange,
  onDelete,
  onToggleItem,
  onFailItem,
  onProgressItem,
  onToggleLabel,
  onManageLabels,
  onDragStart,
}: {
  task: TaskWithUsers;
  me: SessionUser;
  labels: Label[];
  collapsed?: boolean;
  dragging?: boolean;
  onToggleCollapsed?: () => void;
  onOpen: () => void;
  onChange: (input: TaskInput) => void;
  onDelete: () => void;
  onToggleItem: (itemId: string, done: boolean) => void;
  onFailItem: (itemId: string, failed: boolean) => void;
  onProgressItem: (itemId: string, inProgress: boolean, progressReason?: string) => void;
  onToggleLabel: (labelId: string, on: boolean) => void;
  onManageLabels?: () => void;
  onDragStart?: (e: React.PointerEvent) => void;
}) {
  const canEdit = canEditTask(me, task);
  const doneItems = task.items.filter((i) => i.done).length;
  const failedItems = task.items.filter((i) => i.failed).length;
  const inProgressItems = task.items.filter((i) => i.inProgress).length;
  const totalItems = task.items.length;
  // Pop-up do "em andamento": item sendo marcado/editado e rascunho do motivo.
  const [progressFor, setProgressFor] = useState<TaskItemWithUser | null>(null);
  const [progressDraft, setProgressDraft] = useState("");

  const openProgressPopup = (item: TaskItemWithUser) => {
    setProgressDraft(item.progressReason);
    setProgressFor(item);
  };
  const saveProgress = () => {
    if (!progressFor) return;
    onProgressItem(progressFor.id, true, progressDraft.trim());
    setProgressFor(null);
  };

  return (
    <div
      data-card-id={task.id}
      className={`note-${task.color} group relative mb-3 break-inside-avoid rounded-lg border border-black/15 p-3 transition-shadow hover:shadow-md dark:border-white/15 ${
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
          className={`absolute top-1 z-10 ${canEdit ? "right-9" : "right-1"} cursor-grab touch-none rounded-full p-2 opacity-0 transition group-hover:opacity-60 active:cursor-grabbing`}
        >
          <DragIcon className="h-4 w-4" />
        </button>
      )}
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5">
          <CheckCircle
            done={task.done}
            disabled={!canEdit}
            onToggle={() => onChange({ done: !task.done })}
          />
        </div>
        <div
          onClick={onOpen}
          className={`min-w-0 flex-1 cursor-pointer ${task.done ? "opacity-60" : ""}`}
        >
          {task.title && (
            <h3 className={`mb-1 pr-14 font-medium break-words ${task.done ? "line-through" : ""}`}>
              {task.title}
            </h3>
          )}
          {task.content && <ExpandableText text={task.content} clampClass="line-clamp-6" />}
          {!task.title && !task.content && totalItems === 0 && (
            <p className="text-sm opacity-50">Tarefa vazia</p>
          )}
        </div>
      </div>
      <LabelChips
        labels={task.labels}
        onRemove={canEdit ? (labelId) => onToggleLabel(labelId, false) : undefined}
        className="mt-2 pl-7"
      />
      {totalItems > 0 && !collapsed && (
        <ul className="mt-2 space-y-1.5 pl-7">
          {task.items.map((item) => (
            <li key={item.id} className="flex items-start gap-2 text-sm">
              <div className="mt-0.5 flex items-center gap-1">
                <CheckCircle
                  small
                  done={item.done}
                  disabled={!canEditTaskItem(me, item, task)}
                  onToggle={() => onToggleItem(item.id, !item.done)}
                />
                <ProgressCircle
                  small
                  inProgress={item.inProgress}
                  disabled={!canEditTaskItem(me, item, task)}
                  onToggle={() =>
                    item.inProgress ? onProgressItem(item.id, false) : openProgressPopup(item)
                  }
                />
                <FailCircle
                  small
                  failed={item.failed}
                  disabled={!canEditTaskItem(me, item, task)}
                  onToggle={() => onFailItem(item.id, !item.failed)}
                />
              </div>
              <div className="min-w-0 flex-1">
                <span
                  className={`block break-words ${
                    item.done
                      ? "line-through opacity-60"
                      : item.failed
                        ? "text-red-700 dark:text-red-300"
                        : item.inProgress
                          ? "text-blue-700 dark:text-blue-300"
                          : ""
                  }`}
                >
                  {item.text}
                </span>
                {item.failed && item.failureReason && (
                  <p className="mt-0.5 text-xs break-words text-red-700/80 dark:text-red-300/80">
                    Motivo: {item.failureReason}
                  </p>
                )}
                {item.inProgress && item.progressReason && (
                  <p
                    onClick={() => canEditTaskItem(me, item, task) && openProgressPopup(item)}
                    title={canEditTaskItem(me, item, task) ? "Editar motivo" : undefined}
                    className={`mt-0.5 text-xs break-words text-blue-700/80 dark:text-blue-300/80 ${
                      canEditTaskItem(me, item, task) ? "cursor-pointer hover:underline" : ""
                    }`}
                  >
                    Em andamento: {item.progressReason}
                  </p>
                )}
              </div>
              {item.assignee && (
                <span
                  title={`Designado para ${item.assignee.name}`}
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                    item.assigneeId === me.id
                      ? "bg-amber-300 text-neutral-900"
                      : "bg-black/10 opacity-70 dark:bg-white/15"
                  }`}
                >
                  {item.assigneeId === me.id ? "eu" : item.assignee.name.split(" ")[0]}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-7 text-xs">
        {task.dueDate && (
          <span
            title={`Prazo: ${dueLabel(task.dueDate)}`}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
              task.done
                ? "bg-black/10 opacity-60 dark:bg-white/15"
                : daysUntil(task.dueDate) < 0
                  ? "bg-red-600/20 text-red-800 dark:text-red-300"
                  : daysUntil(task.dueDate) <= 2
                    ? "bg-amber-500/25 text-amber-900 dark:text-amber-200"
                    : "bg-black/10 dark:bg-white/15"
            }`}
          >
            <CalendarIcon className="h-3 w-3" />
            {dueLabel(task.dueDate)}
          </span>
        )}
        {totalItems > 0 && onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            title={collapsed ? "Mostrar afazeres" : "Ocultar afazeres"}
            className="flex items-center gap-0.5 rounded-full bg-black/10 px-2 py-0.5 font-medium transition hover:bg-black/20 dark:bg-white/15 dark:hover:bg-white/25"
          >
            <ChevronDownIcon
              className={`h-3.5 w-3.5 transition ${collapsed ? "-rotate-90" : ""}`}
            />
            {collapsed ? `mostrar ${totalItems}` : "ocultar"}
          </button>
        )}
        {totalItems > 0 && (
          <span
            className={`rounded-full px-2 py-0.5 font-medium ${
              doneItems === totalItems
                ? "bg-green-600/20 text-green-800 dark:text-green-300"
                : "bg-black/10 dark:bg-white/15"
            }`}
          >
            {doneItems}/{totalItems}
          </span>
        )}
        {inProgressItems > 0 && (
          <span className="rounded-full bg-blue-600/15 px-2 py-0.5 font-medium text-blue-700 dark:text-blue-300">
            {inProgressItems} ●
          </span>
        )}
        {failedItems > 0 && (
          <span className="rounded-full bg-red-600/15 px-2 py-0.5 font-medium text-red-700 dark:text-red-300">
            {failedItems} X
          </span>
        )}
        {task.assignee ? (
          <span className="rounded-full bg-black/10 px-2 py-0.5 font-medium dark:bg-white/15">
            {task.assignee.id === me.id ? "Para mim" : `Para ${task.assignee.name}`}
          </span>
        ) : (
          <span className="rounded-full border border-dashed border-black/25 px-2 py-0.5 opacity-60 dark:border-white/30">
            Sem responsável
          </span>
        )}
        {task.creatorId !== task.assigneeId && (
          <span className="opacity-60">
            {task.creatorId === me.id
              ? task.assignee
                ? "atribuída por mim"
                : "criada por mim"
              : `por ${task.creator.name}`}
          </span>
        )}
      </div>
      {canEdit && (
        <div
          className={`absolute top-1 right-1 z-10 transition ${task.pinned ? "" : "opacity-0 group-hover:opacity-100"}`}
        >
          <IconButton
            title={task.pinned ? "Desafixar" : "Fixar"}
            onClick={() => onChange({ pinned: !task.pinned })}
          >
            {task.pinned ? <PinFilledIcon /> : <PinIcon />}
          </IconButton>
        </div>
      )}
      <div className="mt-1 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
        <IconButton title={canEdit ? "Editar tarefa" : "Ver tarefa"} onClick={onOpen}>
          <EditIcon />
        </IconButton>
        {canEdit && (
          <>
            <LabelPicker
              labels={labels}
              selected={task.labels.map((l) => l.id)}
              isAdmin={me.role === "ADMIN"}
              onToggle={onToggleLabel}
              onManage={onManageLabels}
            />
            <ColorButton value={task.color} onSelect={(color) => onChange({ color })} />
            <IconButton
              title={task.archived ? "Desarquivar" : "Arquivar"}
              onClick={() => onChange({ archived: !task.archived })}
            >
              {task.archived ? <UnarchiveIcon /> : <ArchiveIcon />}
            </IconButton>
            <IconButton title="Excluir tarefa" onClick={onDelete}>
              <TrashIcon />
            </IconButton>
          </>
        )}
      </div>

      {progressFor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => {
            e.stopPropagation();
            setProgressFor(null);
          }}
        >
          <div
            className="w-full max-w-sm rounded-lg border border-black/15 bg-(--background) p-4 shadow-xl dark:border-white/15"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center gap-2">
              <span className="h-3 w-3 shrink-0 rounded-full bg-blue-600" />
              <h3 className="font-medium">Em andamento</h3>
            </div>
            <p className="mb-3 text-sm break-words opacity-70">{progressFor.text}</p>
            <textarea
              autoFocus
              value={progressDraft}
              onChange={(e) => setProgressDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setProgressFor(null);
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveProgress();
              }}
              rows={3}
              placeholder="Por que está em andamento?"
              className="w-full resize-none rounded border border-blue-600/25 bg-blue-600/10 px-2 py-1.5 text-sm outline-none placeholder:opacity-50 focus:border-blue-600/60"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProgressFor(null)}
                className="rounded px-3 py-1.5 text-sm transition hover:bg-black/10 dark:hover:bg-white/10"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveProgress}
                className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                {progressFor.inProgress ? "Salvar" : "Marcar em andamento"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
