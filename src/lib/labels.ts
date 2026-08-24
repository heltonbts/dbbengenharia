// Cores dos marcadores. As classes ficam escritas por extenso porque o Tailwind
// lê o código-fonte — nada de montar nome de classe com template string.
export const LABEL_COLORS = [
  {
    key: "slate",
    label: "Cinza",
    chip: "bg-neutral-500/15 text-neutral-800 ring-neutral-500/40 dark:text-neutral-200",
    dot: "bg-neutral-500",
  },
  {
    key: "amber",
    label: "Âmbar",
    chip: "bg-amber-500/20 text-amber-900 ring-amber-500/40 dark:text-amber-200",
    dot: "bg-amber-500",
  },
  {
    key: "orange",
    label: "Laranja",
    chip: "bg-orange-500/20 text-orange-900 ring-orange-500/40 dark:text-orange-200",
    dot: "bg-orange-500",
  },
  {
    key: "red",
    label: "Vermelho",
    chip: "bg-red-500/20 text-red-900 ring-red-500/40 dark:text-red-200",
    dot: "bg-red-500",
  },
  {
    key: "green",
    label: "Verde",
    chip: "bg-green-600/20 text-green-900 ring-green-600/40 dark:text-green-200",
    dot: "bg-green-600",
  },
  {
    key: "blue",
    label: "Azul",
    chip: "bg-blue-600/20 text-blue-900 ring-blue-600/40 dark:text-blue-200",
    dot: "bg-blue-600",
  },
  {
    key: "violet",
    label: "Roxo",
    chip: "bg-violet-600/20 text-violet-900 ring-violet-600/40 dark:text-violet-200",
    dot: "bg-violet-600",
  },
  {
    key: "pink",
    label: "Rosa",
    chip: "bg-pink-500/20 text-pink-900 ring-pink-500/40 dark:text-pink-200",
    dot: "bg-pink-500",
  },
] as const;

export type LabelColor = (typeof LABEL_COLORS)[number]["key"];

const FALLBACK = LABEL_COLORS[0];

export function labelStyle(color: string) {
  return LABEL_COLORS.find((c) => c.key === color) ?? FALLBACK;
}
