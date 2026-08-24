import type { Prisma } from "@/generated/prisma/client";

export type { Label, Note, Notification } from "@/generated/prisma/client";

export type UserLite = { id: string; name: string; username: string };

export type SessionUser = UserLite & { role: "ADMIN" | "MEMBER" };

export type TaskWithUsers = Prisma.TaskGetPayload<{
  include: {
    creator: { select: { id: true; name: true } };
    assignee: { select: { id: true; name: true } };
    labels: true;
    items: { include: { assignee: { select: { id: true; name: true } } } };
  };
}>;

export type TaskItemWithUser = TaskWithUsers["items"][number];

export type TaskInput = {
  title?: string;
  content?: string;
  color?: string;
  pinned?: boolean;
  archived?: boolean;
  done?: boolean;
  assigneeId?: string | null;
  // Prazo no formato "AAAA-MM-DD" (string vazia ou null limpa).
  dueDate?: string | null;
};

export type NewItem = { text: string; assigneeId?: string | null };

export type CreateTaskInput = TaskInput & { items?: NewItem[]; labelIds?: string[] };

export type TaskItemInput = {
  text?: string;
  done?: boolean;
  failed?: boolean;
  failureReason?: string;
  inProgress?: boolean;
  progressReason?: string;
  assigneeId?: string | null;
};

export type NoteInput = {
  title?: string;
  content?: string;
  color?: string;
  pinned?: boolean;
  archived?: boolean;
};

export type LabelInput = { name?: string; color?: string };
