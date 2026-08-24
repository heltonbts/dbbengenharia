// Prazo é dia de calendário, não instante: guardamos meia-noite UTC e lemos
// sempre pelos getters UTC, senão o fuso do Brasil (-3) joga a data um dia pra trás.

export function toDateInput(date: Date | string | null | undefined) {
  if (!date) return "";
  return new Date(date).toISOString().slice(0, 10);
}

export function parseDateInput(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Hoje no calendário de quem está olhando, normalizado para meia-noite UTC. */
export function today() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function dayKey(date: Date | string) {
  return new Date(date).toISOString().slice(0, 10);
}

export const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export function formatShort(date: Date | string) {
  const d = new Date(date);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatLong(date: Date | string) {
  const d = new Date(date);
  return `${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

/** Quantos dias faltam (negativo = atrasado) entre hoje e o prazo. */
export function daysUntil(date: Date | string) {
  return Math.round((new Date(dayKey(date)).getTime() - today().getTime()) / 86_400_000);
}

/** Rótulo curto do prazo: "hoje", "amanhã", "atrasada 3d" ou a data. */
export function dueLabel(date: Date | string) {
  const diff = daysUntil(date);
  if (diff === 0) return "hoje";
  if (diff === 1) return "amanhã";
  if (diff === -1) return "ontem";
  if (diff < 0) return `${formatShort(date)} (${-diff}d atrás)`;
  return formatShort(date);
}

/** Grade do mês: 6 semanas de 7 dias (UTC) começando no domingo. */
export function monthGrid(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const start = new Date(first);
  start.setUTCDate(1 - first.getUTCDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    return d;
  });
}
