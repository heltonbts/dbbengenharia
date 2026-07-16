import type { SessionUser } from "./types";

// Regras de edição: Daniel (ADMIN) mexe em tudo; funcionário só no que está
// atribuído a ele. Afazer sem responsável conta como do responsável da tarefa.
export function canEditTask(user: SessionUser, task: { assigneeId: string | null }) {
  return user.role === "ADMIN" || task.assigneeId === user.id;
}

export function canEditTaskItem(
  user: SessionUser,
  item: { assigneeId: string | null },
  task: { assigneeId: string | null }
) {
  return (
    user.role === "ADMIN" ||
    item.assigneeId === user.id ||
    (!item.assigneeId && task.assigneeId === user.id)
  );
}
