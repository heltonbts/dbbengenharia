"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CreateTaskInput, Label, NewItem, SessionUser, UserLite } from "@/lib/types";
import AssigneeSelect, { ItemAssigneeSelect } from "./AssigneeSelect";
import ColorButton from "./ColorButton";
import DueDateInput from "./DueDateInput";
import IconButton from "./IconButton";
import LabelPicker, { LabelChips } from "./LabelPicker";
import { CloseIcon, PinFilledIcon, PinIcon } from "./icons";

export default function TaskComposer({
  me,
  users,
  labels,
  defaultAssigneeId,
  onCreate,
}: {
  me: SessionUser;
  users: UserLite[];
  labels: Label[];
  defaultAssigneeId: string | null;
  onCreate: (input: CreateTaskInput) => void;
}) {
  const isAdmin = me.role === "ADMIN";
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [items, setItems] = useState<NewItem[]>([]);
  const [itemDraft, setItemDraft] = useState("");
  const [color, setColor] = useState("default");
  const [pinned, setPinned] = useState(false);
  const [assigneeId, setAssigneeId] = useState<string | null>(defaultAssigneeId);
  const [dueDate, setDueDate] = useState("");
  const [labelIds, setLabelIds] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    const pendingItems = [...items, { text: itemDraft, assigneeId: null }]
      .map((i) => ({ ...i, text: i.text.trim() }))
      .filter((i) => i.text);
    if (title.trim() || content.trim() || pendingItems.length > 0) {
      onCreate({
        title: title.trim(),
        content: content.trim(),
        items: pendingItems,
        color,
        pinned,
        assigneeId,
        dueDate,
        labelIds,
      });
    }
    setTitle("");
    setContent("");
    setItems([]);
    setItemDraft("");
    setColor("default");
    setPinned(false);
    setAssigneeId(defaultAssigneeId);
    setDueDate("");
    setLabelIds([]);
    setExpanded(false);
  }, [
    title,
    content,
    items,
    itemDraft,
    color,
    pinned,
    assigneeId,
    dueDate,
    labelIds,
    defaultAssigneeId,
    onCreate,
  ]);

  useEffect(() => {
    if (!expanded) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [expanded, close]);

  const addItem = () => {
    const text = itemDraft.trim();
    if (!text) return;
    setItems([...items, { text, assigneeId: null }]);
    setItemDraft("");
  };

  if (!expanded) {
    return (
      <div className="mx-auto mb-8 w-full max-w-xl">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="note-default w-full rounded-lg border border-black/15 px-4 py-3 text-left text-sm opacity-70 shadow-sm transition hover:shadow-md dark:border-white/15"
        >
          Criar uma tarefa…
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto mb-8 w-full max-w-xl">
      <div
        ref={ref}
        className={`note-${color} rounded-lg border border-black/15 shadow-md dark:border-white/15`}
      >
        <div className="flex items-start">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título"
            className="w-full bg-transparent px-4 pt-3 pb-1 font-medium outline-none placeholder:opacity-50"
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
          rows={2}
          className="w-full resize-none bg-transparent px-4 py-1 text-sm outline-none placeholder:opacity-50"
        />
        <LabelChips
          labels={labels.filter((l) => labelIds.includes(l.id))}
          onRemove={(id) => setLabelIds(labelIds.filter((x) => x !== id))}
          className="px-4 pb-1"
        />
        <ul className="space-y-1 px-4">
          {items.map((item, i) => (
            <li key={i} className="flex items-center gap-2 text-sm">
              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-black/30 dark:border-white/40" />
              <span className="min-w-0 flex-1 break-words">{item.text}</span>
              {isAdmin && (
                <ItemAssigneeSelect
                  users={users}
                  value={item.assigneeId ?? null}
                  onChange={(assigneeId) =>
                    setItems(items.map((it, j) => (j === i ? { ...it, assigneeId } : it)))
                  }
                />
              )}
              <IconButton
                title="Remover item"
                onClick={() => setItems(items.filter((_, j) => j !== i))}
                className="!p-1"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </IconButton>
            </li>
          ))}
          <li className="flex items-center gap-2 text-sm">
            <span className="h-4 w-4 shrink-0 rounded-full border-2 border-dashed border-black/30 dark:border-white/40" />
            <input
              autoFocus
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
            <LabelPicker
              labels={labels}
              selected={labelIds}
              isAdmin={isAdmin}
              onToggle={(id, on) =>
                setLabelIds(on ? [...labelIds, id] : labelIds.filter((x) => x !== id))
              }
            />
            <DueDateInput value={dueDate} onChange={setDueDate} />
            {isAdmin ? (
              <AssigneeSelect users={users} value={assigneeId} onChange={setAssigneeId} />
            ) : (
              <span className="text-sm opacity-60">Para: mim</span>
            )}
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded px-4 py-1.5 text-sm font-medium transition hover:bg-black/10 dark:hover:bg-white/10"
          >
            Criar
          </button>
        </div>
      </div>
    </div>
  );
}
