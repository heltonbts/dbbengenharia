import type { Prisma } from "@/generated/prisma/client";

export type { Note } from "@/generated/prisma/client";

export type UserLite = { id: string; name: string; username: string };

export type SessionUser = UserLite & { role: "ADMIN" | "MEMBER" };

export type TaskWithUsers = Prisma.TaskGetPayload<{
  include: {
    creator: { select: { id: true; name: true } };
    assignee: { select: { id: true; name: true } };
    items: true;
  };
}>;

export type TaskItem = Prisma.TaskItemGetPayload<object>;

export type TaskInput = {
  title?: string;
  content?: string;
  color?: string;
  pinned?: boolean;
  archived?: boolean;
  done?: boolean;
  assigneeId?: string;
};

export type CreateTaskInput = TaskInput & { items?: string[] };

export type NoteInput = {
  title?: string;
  content?: string;
  color?: string;
  pinned?: boolean;
  archived?: boolean;
};
