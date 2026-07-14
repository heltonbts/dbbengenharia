"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { NoteInput } from "@/lib/types";
import ColorButton from "./ColorButton";
import IconButton from "./IconButton";
import { PinFilledIcon, PinIcon } from "./icons";

export default function NoteComposer({ onCreate }: { onCreate: (input: NoteInput) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState("default");
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (title.trim() || content.trim()) {
      onCreate({ title: title.trim(), content: content.trim(), color, pinned });
    }
    setTitle("");
    setContent("");
    setColor("default");
    setPinned(false);
    setExpanded(false);
  }, [title, content, color, pinned, onCreate]);

  useEffect(() => {
    if (!expanded) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [expanded, close]);

  if (!expanded) {
    return (
      <div className="mx-auto mb-8 w-full max-w-xl">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="note-default w-full rounded-lg border border-black/15 px-4 py-3 text-left text-sm opacity-70 shadow-sm transition hover:shadow-md dark:border-white/15"
        >
          Criar uma nota…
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
            title={pinned ? "Desafixar nota" : "Fixar nota"}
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
          placeholder="Criar uma nota…"
          rows={3}
          className="w-full resize-none bg-transparent px-4 py-2 text-sm outline-none placeholder:opacity-50"
        />
        <div className="flex items-center justify-between p-2">
          <ColorButton value={color} onSelect={setColor} />
          <button
            type="button"
            onClick={close}
            className="rounded px-4 py-1.5 text-sm font-medium transition hover:bg-black/10 dark:hover:bg-white/10"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
