export const NOTE_COLORS = [
  { key: "default", label: "Padrão" },
  { key: "coral", label: "Coral" },
  { key: "peach", label: "Pêssego" },
  { key: "sand", label: "Areia" },
  { key: "mint", label: "Menta" },
  { key: "sage", label: "Sálvia" },
  { key: "fog", label: "Névoa" },
  { key: "storm", label: "Tempestade" },
  { key: "dusk", label: "Crepúsculo" },
  { key: "blossom", label: "Flor" },
] as const;

export type NoteColor = (typeof NOTE_COLORS)[number]["key"];
