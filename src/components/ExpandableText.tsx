"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Descrição do card: fica cortada para o quadro não virar uma parede de texto,
 * mas com "ver mais" quando sobra conteúdo — nada fica escondido.
 */
export default function ExpandableText({
  text,
  clampClass,
  className = "",
}: {
  text: string;
  clampClass: string;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [clipped, setClipped] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    const check = () => setClipped(el.scrollHeight > el.clientHeight + 2);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <>
      <p
        ref={ref}
        className={`text-sm break-words whitespace-pre-wrap ${expanded ? "" : clampClass} ${className}`}
      >
        {text}
      </p>
      {(clipped || expanded) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(!expanded);
          }}
          className="mt-0.5 text-xs font-medium opacity-60 transition hover:underline hover:opacity-100"
        >
          {expanded ? "ver menos" : "ver mais"}
        </button>
      )}
    </>
  );
}
