"use client";

import { useMemo, useState } from "react";
import { MONTHS, WEEKDAYS, dayKey, formatShort, monthGrid, today } from "@/lib/dates";
import { labelStyle } from "@/lib/labels";
import type { SessionUser, TaskWithUsers } from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

function TaskChip({
  task,
  me,
  overdue,
  onOpen,
}: {
  task: TaskWithUsers;
  me: SessionUser;
  overdue: boolean;
  onOpen: () => void;
}) {
  const label = task.labels[0];
  const dot = task.done
    ? "bg-green-600"
    : overdue
      ? "bg-red-600"
      : label
        ? labelStyle(label.color).dot
        : "bg-neutral-400";
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`${task.title || "Sem título"}${task.assignee ? ` — ${task.assignee.name}` : ""}`}
      className={`flex w-full items-center gap-1 rounded px-1 py-0.5 text-left text-[11px] transition hover:bg-black/10 dark:hover:bg-white/15 ${
        task.done ? "line-through opacity-50" : overdue ? "text-red-700 dark:text-red-300" : ""
      } ${task.assigneeId === me.id && !task.done ? "font-medium" : ""}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      <span className="min-w-0 flex-1 truncate">{task.title || "Sem título"}</span>
    </button>
  );
}

export default function CalendarView({
  tasks,
  me,
  onOpenTask,
}: {
  tasks: TaskWithUsers[];
  me: SessionUser;
  onOpenTask: (taskId: string) => void;
}) {
  const now = today();
  const [cursor, setCursor] = useState({ year: now.getUTCFullYear(), month: now.getUTCMonth() });

  const scheduled = useMemo(() => tasks.filter((t) => t.dueDate), [tasks]);
  const byDay = useMemo(() => {
    const map = new Map<string, TaskWithUsers[]>();
    for (const task of scheduled) {
      const key = dayKey(task.dueDate!);
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return map;
  }, [scheduled]);

  const days = monthGrid(cursor.year, cursor.month);
  const todayKey = dayKey(now);
  const overdue = scheduled
    .filter((t) => !t.done && !t.archived && dayKey(t.dueDate!) < todayKey)
    .sort((a, b) => dayKey(a.dueDate!).localeCompare(dayKey(b.dueDate!)));
  const undated = tasks.length - scheduled.length;

  const move = (delta: number) => {
    const d = new Date(Date.UTC(cursor.year, cursor.month + delta, 1));
    setCursor({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          title="Mês anterior"
          aria-label="Mês anterior"
          onClick={() => move(-1)}
          className="rounded-full p-1.5 opacity-60 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <h2 className="min-w-44 text-center text-lg font-medium">
          <span className="capitalize">{MONTHS[cursor.month]}</span> de {cursor.year}
        </h2>
        <button
          type="button"
          title="Próximo mês"
          aria-label="Próximo mês"
          onClick={() => move(1)}
          className="rounded-full p-1.5 opacity-60 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
        >
          <ChevronRightIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setCursor({ year: now.getUTCFullYear(), month: now.getUTCMonth() })}
          className="rounded-full px-3 py-1 text-sm opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
        >
          Hoje
        </button>
        <span className="ml-auto text-xs opacity-60">
          {scheduled.length} com prazo · {undated} sem prazo
        </span>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-black/10 bg-black/10 dark:border-white/15 dark:bg-white/15">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="bg-(--background) px-1 py-1.5 text-center text-[11px] font-medium tracking-wider uppercase opacity-50"
          >
            {w}
          </div>
        ))}
        {days.map((day) => {
          const key = dayKey(day);
          const dayTasks = byDay.get(key) ?? [];
          const isToday = key === todayKey;
          const inMonth = day.getUTCMonth() === cursor.month;
          return (
            <div
              key={key}
              className={`min-h-24 bg-(--background) p-1 ${inMonth ? "" : "opacity-40"}`}
            >
              <div className="mb-0.5 flex items-center justify-between">
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs ${
                    isToday ? "bg-amber-300 font-semibold text-neutral-900" : "opacity-60"
                  }`}
                >
                  {day.getUTCDate()}
                </span>
                {dayTasks.length > 3 && (
                  <span className="text-[10px] opacity-50">{dayTasks.length}</span>
                )}
              </div>
              <div className="space-y-0.5">
                {dayTasks.slice(0, 4).map((task) => (
                  <TaskChip
                    key={task.id}
                    task={task}
                    me={me}
                    overdue={!task.done && key < todayKey}
                    onOpen={() => onOpenTask(task.id)}
                  />
                ))}
                {dayTasks.length > 4 && (
                  <p className="px-1 text-[10px] opacity-60">+{dayTasks.length - 4} mais</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {overdue.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-xs font-medium tracking-wider text-red-700 uppercase dark:text-red-300">
            Atrasadas ({overdue.length})
          </h3>
          <ul className="space-y-1">
            {overdue.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onOpenTask(task.id)}
                  className="flex w-full items-center gap-2 rounded border border-red-600/25 bg-red-600/10 px-2 py-1.5 text-left text-sm transition hover:bg-red-600/20"
                >
                  <span className="shrink-0 font-medium text-red-700 dark:text-red-300">
                    {formatShort(task.dueDate!)}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{task.title || "Sem título"}</span>
                  {task.assignee && (
                    <span className="shrink-0 text-xs opacity-70">{task.assignee.name}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {scheduled.length === 0 && (
        <p className="mt-6 text-center text-sm opacity-50">
          Nenhuma tarefa com prazo ainda. Abra uma tarefa e escolha a data no campo 📅.
        </p>
      )}
    </div>
  );
}
