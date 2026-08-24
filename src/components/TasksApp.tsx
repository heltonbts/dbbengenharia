"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  addTaskItem,
  createNote,
  createTask,
  deleteNote,
  deleteTask,
  deleteTaskItem,
  logout,
  markNotificationsRead,
  reorderNotes,
  reorderTasks,
  toggleTaskLabel,
  updateNote,
  updateTask,
  updateTaskItem,
} from "@/app/actions";
import type {
  CreateTaskInput,
  Label,
  Note,
  NoteInput,
  Notification,
  SessionUser,
  TaskInput,
  TaskWithUsers,
  UserLite,
} from "@/lib/types";
import { labelStyle } from "@/lib/labels";
import { WHATS_NEW_VERSION } from "@/lib/whatsNew";
import CalendarView from "./CalendarView";
import LabelsManager from "./LabelsManager";
import NotificationsBell from "./NotificationsBell";
import NoteCard from "./NoteCard";
import NoteComposer from "./NoteComposer";
import NoteModal from "./NoteModal";
import TaskCard from "./TaskCard";
import TaskComposer from "./TaskComposer";
import TaskModal from "./TaskModal";
import WhatsNewModal from "./WhatsNewModal";
import { ArchiveIcon, ChevronDownIcon, SearchIcon, SparkleIcon, TagIcon } from "./icons";

type View = "mine" | "global" | "calendar" | "notes";

const VIEWS: View[] = ["mine", "global", "calendar", "notes"];

const TABS: [View, string][] = [
  ["mine", "Minhas tarefas"],
  ["global", "Tarefas globais"],
  ["calendar", "Calendário"],
  ["notes", "Anotações pessoais"],
];

const PANEL_PCT = 100 / 3;

const SEEN_KEY = "dbb-novidades";

/** Só três painéis existem na pista (anterior, atual, próximo) — a lista de abas circula. */
const step = (index: number, dir: number) => VIEWS[(index + dir + VIEWS.length) % VIEWS.length];

type CardOrder = { key: string; ids: string[] } | null;

export default function TasksApp({
  me,
  users,
  labels,
  tasks,
  notes,
  notifications,
}: {
  me: SessionUser;
  users: UserLite[];
  labels: Label[];
  tasks: TaskWithUsers[];
  notes: Note[];
  notifications: Notification[];
}) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("mine");
  const [showArchived, setShowArchived] = useState(false);
  const [personFilter, setPersonFilter] = useState<string | null>(null);
  const [labelFilter, setLabelFilter] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [managingLabels, setManagingLabels] = useState(false);
  const [whatsNew, setWhatsNew] = useState(false);
  // Ocultar checklists para compactar o quadro: chave global + exceções por tarefa.
  const [hideAllItems, setHideAllItems] = useState(false);
  const [collapseOverride, setCollapseOverride] = useState<Record<string, boolean>>({});
  // Arrastar card: ordem otimista da lista mexida + id do card na mão.
  const [cardOrder, setCardOrder] = useState<CardOrder>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const orderRef = useRef<CardOrder>(null);
  const dragRef = useRef<{
    key: string;
    kind: "task" | "note";
    id: string;
    startIds: string[];
  } | null>(null);
  // Navegação estilo canvas: arrastar entre as abas, circular (a da ponta dá a volta).
  const [dragX, setDragX] = useState(0);
  const [settle, setSettle] = useState<{ dir: -1 | 0 | 1 } | null>(null);
  const pointer = useRef<{ id: number; x: number; y: number; dx: number; active: boolean } | null>(
    null
  );
  const suppressClick = useRef(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Novidades da versão: aparece uma vez por navegador (nada é gravado no banco).
  // Espera o quadro pintar antes de subir o pop-up — e ler o localStorage no
  // primeiro render quebraria a hidratação (no servidor ele não existe).
  useEffect(() => {
    const t = setTimeout(() => {
      if (localStorage.getItem(SEEN_KEY) !== WHATS_NEW_VERSION) setWhatsNew(true);
    }, 400);
    return () => clearTimeout(t);
  }, []);

  const closeWhatsNew = useCallback(() => {
    localStorage.setItem(SEEN_KEY, WHATS_NEW_VERSION);
    setWhatsNew(false);
  }, []);

  // Puxa novidades dos outros usuários (tarefas e notificações) periodicamente.
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(t);
  }, [router]);

  const run = (fn: () => Promise<unknown>) => startTransition(async () => void (await fn()));
  const q = query.trim().toLowerCase();

  const mineItems = (task: TaskWithUsers) =>
    task.items.filter(
      (item) => item.assigneeId === me.id || (!item.assigneeId && task.assigneeId === me.id)
    );

  const taskForView = (task: TaskWithUsers, v: View): TaskWithUsers =>
    v === "mine" ? { ...task, items: mineItems(task) } : task;

  // Sempre a versão mais fresca da tarefa em edição (itens mudam no servidor).
  const rawEditingTask = editingTaskId ? (tasks.find((t) => t.id === editingTaskId) ?? null) : null;
  const editingTask = rawEditingTask ? taskForView(rawEditingTask, view) : null;

  const matchTask = (t: TaskWithUsers) =>
    !q ||
    t.title.toLowerCase().includes(q) ||
    t.content.toLowerCase().includes(q) ||
    (t.assignee?.name.toLowerCase().includes(q) ?? false) ||
    t.labels.some((l) => l.name.toLowerCase().includes(q)) ||
    t.items.some((i) => i.text.toLowerCase().includes(q));

  const visibleTasksFor = (v: View) =>
    tasks
      .filter(
        (t) =>
          t.archived === showArchived &&
          (v === "mine" ? t.assigneeId === me.id || mineItems(t).length > 0 : true) &&
          (v !== "mine" && personFilter
            ? t.assigneeId === personFilter || t.items.some((i) => i.assigneeId === personFilter)
            : true) &&
          (labelFilter ? t.labels.some((l) => l.id === labelFilter) : true)
      )
      .map((t) => taskForView(t, v))
      .filter(matchTask);
  const visibleNotes = notes.filter(
    (n) =>
      n.archived === showArchived &&
      (!q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
  );

  const taskHandlers = {
    onChange: (id: string, input: TaskInput) => run(() => updateTask(id, input)),
    onDelete: (id: string) => run(() => deleteTask(id)),
    onToggleItem: (itemId: string, done: boolean) => run(() => updateTaskItem(itemId, { done })),
    onFailItem: (itemId: string, failed: boolean) => run(() => updateTaskItem(itemId, { failed })),
    onCommentItem: (itemId: string, failureReason: string) =>
      run(() => updateTaskItem(itemId, { failureReason })),
    onEditItem: (itemId: string, text: string) => run(() => updateTaskItem(itemId, { text })),
    onDeleteItem: (itemId: string) => run(() => deleteTaskItem(itemId)),
    onAssignItem: (itemId: string, assigneeId: string | null) =>
      run(() => updateTaskItem(itemId, { assigneeId })),
    onProgressItem: (itemId: string, inProgress: boolean, progressReason?: string) =>
      run(() =>
        updateTaskItem(
          itemId,
          progressReason === undefined ? { inProgress } : { inProgress, progressReason }
        )
      ),
    onProgressCommentItem: (itemId: string, progressReason: string) =>
      run(() => updateTaskItem(itemId, { progressReason })),
    onToggleLabel: (taskId: string, labelId: string, on: boolean) =>
      run(() => toggleTaskLabel(taskId, labelId, on)),
  };

  const isCollapsed = (taskId: string) => collapseOverride[taskId] ?? hideAllItems;
  const toggleCollapsed = (taskId: string) =>
    setCollapseOverride((o) => ({ ...o, [taskId]: !isCollapsed(taskId) }));
  const noteHandlers = {
    onChange: (id: string, input: NoteInput) => run(() => updateNote(id, input)),
    onDelete: (id: string) => run(() => deleteNote(id)),
  };

  // ---------- Arrastar card (alça) ----------

  const setOrder = useCallback((next: CardOrder) => {
    orderRef.current = next;
    setCardOrder(next);
  }, []);

  const beginDrag = (
    key: string,
    kind: "task" | "note",
    id: string,
    ids: string[],
    e: React.PointerEvent
  ) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragRef.current = { key, kind, id, startIds: ids };
    setOrder({ key, ids });
    setDraggingId(id);
  };

  // Listeners montados uma vez só: se o React ainda não processou o pointerdown,
  // um arrasto rápido ainda é captado (dragRef é preenchido de forma síncrona).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      const cur = orderRef.current;
      if (!d || !cur) return;
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const over = el?.closest("[data-card-id]") as HTMLElement | null;
      const overId = over?.getAttribute("data-card-id");
      if (!over || !overId || overId === d.id || !cur.ids.includes(overId)) return;
      const from = cur.ids.indexOf(d.id);
      const to = cur.ids.indexOf(overId);
      // Só troca depois de passar do meio do card vizinho — senão pairar em cima
      // dele fica trocando ida e volta a cada pixel.
      const rect = over.getBoundingClientRect();
      const mine = document.querySelector(`[data-card-id="${d.id}"]`)?.getBoundingClientRect();
      const sameRow =
        !!mine && Math.abs(mine.top - rect.top) < Math.min(mine.height, rect.height) / 2;
      const forward = from < to;
      const pos = sameRow ? e.clientX : e.clientY;
      const middle = sameRow ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
      if (forward ? pos < middle : pos > middle) return;
      const ids = cur.ids.filter((x) => x !== d.id);
      ids.splice(forward ? ids.indexOf(overId) + 1 : ids.indexOf(overId), 0, d.id);
      setOrder({ key: cur.key, ids });
    };
    const onUp = () => {
      const d = dragRef.current;
      const cur = orderRef.current;
      if (!d) return;
      dragRef.current = null;
      setDraggingId(null);
      if (!cur || cur.ids.join() === d.startIds.join()) return setOrder(null);
      // Segura a ordem nova na tela até o servidor devolver a lista já reordenada.
      startTransition(async () => {
        await (d.kind === "task" ? reorderTasks(cur.ids) : reorderNotes(cur.ids));
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [setOrder]);

  useEffect(() => {
    if (!isPending && !draggingId && orderRef.current) setOrder(null);
  }, [isPending, draggingId, setOrder]);

  const sortByDrag = <T extends { id: string }>(key: string, list: T[]): T[] => {
    if (cardOrder?.key !== key) return list;
    const rank = new Map(cardOrder.ids.map((id, i) => [id, i]));
    return [...list].sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));
  };

  // ---------- Navegação entre abas ----------

  const idx = VIEWS.indexOf(view);
  // Ordem circular: [anterior, atual, próxima] — arrastar sempre encontra vizinho dos dois lados.
  const panels: View[] = [step(idx, -1), view, step(idx, 1)];

  const go = useCallback((dir: -1 | 1) => {
    setSettle((s) => s ?? { dir });
  }, []);

  // Setas do teclado também navegam (fora de inputs e modais).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editingTaskId || editingNote || managingLabels || whatsNew) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, editingTaskId, editingNote, managingLabels, whatsNew]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (settle || draggingId || (e.pointerType === "mouse" && e.button !== 0)) return;
    const el = e.target as HTMLElement;
    if (el.closest("input, textarea, select, [contenteditable='true'], [data-drag-handle]")) return;
    pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, active: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.active) {
      // Só vira arrasto quando o gesto é claramente horizontal (vertical continua rolando).
      if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
      p.active = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    p.dx = dx;
    setDragX(dx);
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    pointer.current = null;
    if (!p.active) return;
    suppressClick.current = true;
    setTimeout(() => (suppressClick.current = false), 0);
    const threshold = Math.min(140, e.currentTarget.clientWidth / 4);
    if (p.dx <= -threshold) setSettle({ dir: 1 });
    else if (p.dx >= threshold) setSettle({ dir: -1 });
    else if (p.dx !== 0) setSettle({ dir: 0 });
    else setDragX(0);
  };

  const onTrackTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== "transform" || !settle) return;
    if (settle.dir !== 0) setView(step(idx, settle.dir));
    setDragX(0);
    setSettle(null);
  };

  // transitionend pode não disparar (aba em background, transição pulada) — fallback garante o fim.
  useEffect(() => {
    if (!settle) return;
    const t = setTimeout(() => {
      if (settle.dir !== 0) setView(step(VIEWS.indexOf(view), settle.dir));
      setDragX(0);
      setSettle(null);
    }, 450);
    return () => clearTimeout(t);
  }, [settle, view]);

  const trackStyle: React.CSSProperties = settle
    ? {
        transform: `translateX(${-PANEL_PCT * (1 + settle.dir)}%)`,
        transition: "transform 300ms cubic-bezier(0.22, 0.61, 0.36, 1)",
      }
    : { transform: `translateX(calc(${dragX}px - ${PANEL_PCT}%))`, transition: "none" };

  const chipClass = (on: boolean) =>
    `rounded-full px-3 py-1 text-xs font-medium transition ${
      on
        ? "bg-neutral-700 text-white dark:bg-neutral-200 dark:text-neutral-900"
        : "bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20"
    }`;

  const renderFilters = (v: View) => (
    <div className="mb-4 space-y-1.5">
      {v !== "mine" && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs opacity-60">Pessoa:</span>
          <button
            type="button"
            aria-label="Todas as pessoas"
            onClick={() => setPersonFilter(null)}
            className={chipClass(personFilter === null)}
          >
            Todos
          </button>
          {users.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => setPersonFilter(personFilter === u.id ? null : u.id)}
              className={chipClass(personFilter === u.id)}
            >
              {u.name}
            </button>
          ))}
        </div>
      )}
      {/* Sem marcador nenhum sobra só o atalho do Daniel para criar o primeiro. */}
      <div className="flex flex-wrap items-center gap-1.5">
        {labels.length > 0 && (
          <>
            <span className="mr-1 text-xs opacity-60">Marcador:</span>
            <button
              type="button"
              aria-label="Todos os marcadores"
              onClick={() => setLabelFilter(null)}
              className={chipClass(labelFilter === null)}
            >
              Todos
            </button>
            {labels.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLabelFilter(labelFilter === l.id ? null : l.id)}
                className={`flex items-center gap-1 ${chipClass(labelFilter === l.id)}`}
              >
                <span className={`h-2 w-2 rounded-full ${labelStyle(l.color).dot}`} />
                {l.name}
              </button>
            ))}
          </>
        )}
        {me.role === "ADMIN" && (
          <button
            type="button"
            onClick={() => setManagingLabels(true)}
            title="Criar, renomear e excluir marcadores"
            className="flex items-center gap-1 rounded-full px-2 py-1 text-xs opacity-60 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
          >
            <TagIcon className="h-3.5 w-3.5" />
            gerenciar
          </button>
        )}
      </div>
    </div>
  );

  const renderPanel = (v: View) => {
    if (v === "calendar") {
      return (
        <div key={v} className="w-1/3 min-w-0 shrink-0">
          {renderFilters(v)}
          <CalendarView
            tasks={visibleTasksFor(v)}
            me={me}
            onOpenTask={(taskId) => setEditingTaskId(taskId)}
          />
        </div>
      );
    }

    const isNotesView = v === "notes";
    const list: (Note | TaskWithUsers)[] = isNotesView ? visibleNotes : visibleTasksFor(v);
    const pinnedCount = list.filter((i) => i.pinned).length;
    const emptyMessage = q
      ? "Nada encontrado."
      : showArchived
        ? "Nada arquivado por aqui."
        : isNotesView
          ? "Suas anotações pessoais aparecem aqui. Só você as vê."
          : v === "mine"
            ? "Nenhuma tarefa para você. Aproveite! 🎉"
            : "Nenhuma tarefa no quadro ainda.";

    return (
      <div key={v} className="w-1/3 min-w-0 shrink-0">
        {!isNotesView && renderFilters(v)}

        {!showArchived &&
          (isNotesView ? (
            <NoteComposer onCreate={(input) => run(() => createNote(input))} />
          ) : (
            <TaskComposer
              me={me}
              users={users}
              labels={labels}
              defaultAssigneeId={v === "mine" ? me.id : null}
              onCreate={(input: CreateTaskInput) => run(() => createTask(input))}
            />
          ))}

        {list.length === 0 && (
          <p className="mt-16 text-center text-sm opacity-50">{emptyMessage}</p>
        )}

        {(["pinned", "others"] as const).map((section) => {
          const key = `${v}:${section}`;
          const sectionList = sortByDrag(
            key,
            list.filter((i) => (section === "pinned" ? i.pinned : !i.pinned))
          );
          if (sectionList.length === 0) return null;
          const ids = sectionList.map((i) => i.id);
          return (
            <section key={section} className="mb-6">
              {pinnedCount > 0 && (
                <h2 className="mb-2 text-xs font-medium tracking-wider uppercase opacity-60">
                  {section === "pinned" ? "Fixadas" : "Outras"}
                </h2>
              )}
              <div className="columns-1 gap-3 sm:columns-2 lg:columns-3 xl:columns-4">
                {isNotesView
                  ? (sectionList as Note[]).map((note) => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        dragging={draggingId === note.id}
                        onOpen={() => setEditingNote(note)}
                        onChange={(input) => noteHandlers.onChange(note.id, input)}
                        onDelete={() => noteHandlers.onDelete(note.id)}
                        onDragStart={(e) => beginDrag(key, "note", note.id, ids, e)}
                      />
                    ))
                  : (sectionList as TaskWithUsers[]).map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        me={me}
                        labels={labels}
                        collapsed={isCollapsed(task.id)}
                        dragging={draggingId === task.id}
                        onToggleCollapsed={() => toggleCollapsed(task.id)}
                        onOpen={() => setEditingTaskId(task.id)}
                        onChange={(input) => taskHandlers.onChange(task.id, input)}
                        onDelete={() => taskHandlers.onDelete(task.id)}
                        onToggleItem={taskHandlers.onToggleItem}
                        onFailItem={taskHandlers.onFailItem}
                        onProgressItem={taskHandlers.onProgressItem}
                        onToggleLabel={(labelId, on) =>
                          taskHandlers.onToggleLabel(task.id, labelId, on)
                        }
                        onManageLabels={
                          me.role === "ADMIN" ? () => setManagingLabels(true) : undefined
                        }
                        onDragStart={(e) => beginDrag(key, "task", task.id, ids, e)}
                      />
                    ))}
              </div>
            </section>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-(--background)/90 backdrop-blur dark:border-white/10">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <h1 className="text-xl font-semibold whitespace-nowrap">
            🏗️ DBB Engenharia
            <span className="ml-1.5 hidden text-sm font-normal opacity-60 sm:inline">
              Workspace
            </span>
          </h1>
          <div className="relative mx-auto w-full max-w-md">
            <SearchIcon className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 opacity-50" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquisar"
              className="w-full rounded-lg border border-black/10 bg-black/5 py-2 pr-4 pl-10 text-sm outline-none focus:border-black/30 dark:border-white/10 dark:bg-white/10 dark:focus:border-white/30"
            />
          </div>
          <span className={`text-xs whitespace-nowrap opacity-50 ${isPending ? "" : "invisible"}`}>
            Salvando…
          </span>
          <div className="flex items-center gap-2 whitespace-nowrap">
            <button
              type="button"
              title="Ver as novidades do quadro"
              aria-label="Ver as novidades do quadro"
              onClick={() => setWhatsNew(true)}
              className="rounded-full p-2 opacity-60 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
            >
              <SparkleIcon className="h-5 w-5" />
            </button>
            <NotificationsBell
              notifications={notifications}
              onOpen={() => run(() => markNotificationsRead())}
            />
            <span className="text-sm opacity-70">
              {me.name}
              {me.role === "ADMIN" ? " 👑" : ""}
            </span>
            <button
              type="button"
              onClick={() => run(() => logout())}
              className="rounded px-2 py-1 text-xs font-medium opacity-60 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        <nav className="flex flex-wrap items-center gap-2 py-4">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                // Clique troca direto, sem animação — só o arrasto/setas animam.
                if (settle) return;
                setDragX(0);
                setView(key);
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                view === key
                  ? "bg-amber-200 text-neutral-900 dark:bg-amber-300"
                  : "hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setHideAllItems(!hideAllItems);
              setCollapseOverride({});
            }}
            title={
              hideAllItems
                ? "Mostrar os afazeres de todas as tarefas"
                : "Ocultar os afazeres para compactar o quadro"
            }
            className={`ml-auto flex items-center gap-1 rounded-full px-3 py-1.5 text-sm transition ${
              hideAllItems
                ? "bg-neutral-700 text-white dark:bg-neutral-200 dark:text-neutral-900"
                : "opacity-60 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
            }`}
          >
            <ChevronDownIcon className={`h-4 w-4 transition ${hideAllItems ? "-rotate-90" : ""}`} />
            {hideAllItems ? "Mostrar tudo" : "Ocultar afazeres"}
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            title="Mostrar arquivadas"
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${
              showArchived
                ? "bg-neutral-700 text-white dark:bg-neutral-200 dark:text-neutral-900"
                : "opacity-60 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10"
            }`}
          >
            <ArchiveIcon className="h-4 w-4" />
            Arquivadas
          </button>
        </nav>

        <div
          className="min-h-[60vh] overflow-hidden"
          style={{ touchAction: "pan-y" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={(e) => {
            if (suppressClick.current) {
              suppressClick.current = false;
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          <div
            className={`flex w-[300%] items-start ${dragX !== 0 || settle ? "select-none" : ""}`}
            style={trackStyle}
            onTransitionEnd={onTrackTransitionEnd}
          >
            {/* Vizinhos só montam durante o gesto — em repouso, só a aba atual existe no DOM. */}
            {panels.map((v) =>
              v === view || dragX !== 0 || settle ? (
                renderPanel(v)
              ) : (
                <div key={v} className="w-1/3 min-w-0 shrink-0" />
              )
            )}
          </div>
        </div>
      </main>

      {editingTask && (
        <TaskModal
          task={editingTask}
          me={me}
          users={users}
          labels={labels}
          onSave={(input) => taskHandlers.onChange(editingTask.id, input)}
          onDelete={() => taskHandlers.onDelete(editingTask.id)}
          onClose={() => setEditingTaskId(null)}
          onToggleItem={taskHandlers.onToggleItem}
          onFailItem={taskHandlers.onFailItem}
          onCommentItem={taskHandlers.onCommentItem}
          onProgressItem={taskHandlers.onProgressItem}
          onProgressCommentItem={taskHandlers.onProgressCommentItem}
          onEditItem={taskHandlers.onEditItem}
          onDeleteItem={taskHandlers.onDeleteItem}
          onAddItem={(text) => run(() => addTaskItem(editingTask.id, text))}
          onAssignItem={taskHandlers.onAssignItem}
          onToggleLabel={(labelId, on) => taskHandlers.onToggleLabel(editingTask.id, labelId, on)}
          onManageLabels={me.role === "ADMIN" ? () => setManagingLabels(true) : undefined}
        />
      )}
      {editingNote && (
        <NoteModal
          note={editingNote}
          onSave={(input) => noteHandlers.onChange(editingNote.id, input)}
          onDelete={() => noteHandlers.onDelete(editingNote.id)}
          onClose={() => setEditingNote(null)}
        />
      )}
      {managingLabels && <LabelsManager labels={labels} onClose={() => setManagingLabels(false)} />}
      {whatsNew && <WhatsNewModal onClose={closeWhatsNew} />}
    </div>
  );
}
