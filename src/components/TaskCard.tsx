"use client";

import { canEditTask, canEditTaskItem } from "@/lib/permissions";
import type { SessionUser, TaskInput, TaskWithUsers } from "@/lib/types";
import ColorButton from "./ColorButton";
import IconButton from "./IconButton";
import {
  ArchiveIcon,
  CheckIcon,
  CloseIcon,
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
  onOpen,
  onChange,
  onDelete,
  onToggleItem,
  onFailItem,
}: {
  task: TaskWithUsers;
  me: SessionUser;
  onOpen: () => void;
  onChange: (input: TaskInput) => void;
  onDelete: () => void;
  onToggleItem: (itemId: string, done: boolean) => void;
  onFailItem: (itemId: string, failed: boolean) => void;
}) {
  const canEdit = canEditTask(me, task);
  const doneItems = task.items.filter((i) => i.done).length;
  const failedItems = task.items.filter((i) => i.failed).length;
  const totalItems = task.items.length;

  return (
    <div
      className={`note-${task.color} group relative mb-3 break-inside-avoid rounded-lg border border-black/15 p-3 transition-shadow hover:shadow-md dark:border-white/15`}
    >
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
            <h3 className={`mb-1 pr-6 font-medium break-words ${task.done ? "line-through" : ""}`}>
              {task.title}
            </h3>
          )}
          {task.content && (
            <p className="line-clamp-6 text-sm break-words whitespace-pre-wrap">{task.content}</p>
          )}
          {!task.title && !task.content && totalItems === 0 && (
            <p className="text-sm opacity-50">Tarefa vazia</p>
          )}
        </div>
      </div>
      {totalItems > 0 && (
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
          className={`absolute top-1 right-1 transition ${task.pinned ? "" : "opacity-0 group-hover:opacity-100"}`}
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
    </div>
  );
}
