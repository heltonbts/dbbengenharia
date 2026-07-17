"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, destroySession, requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import { canEditTask, canEditTaskItem } from "@/lib/permissions";
import type { CreateTaskInput, NoteInput, TaskInput, TaskItemInput } from "@/lib/types";

// ---------- Autenticação ----------

export async function login(_prev: { error: string } | null, formData: FormData) {
  const username = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Usuário ou senha inválidos." };
  }
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

// ---------- Notificações ----------

async function notify(userId: string, message: string) {
  await prisma.notification.create({ data: { userId, message } });
}

async function notifyMany(
  userIds: Array<string | null | undefined>,
  message: string,
  exceptUserId?: string
) {
  const ids = [...new Set(userIds)].filter(
    (id): id is string => Boolean(id) && id !== exceptUserId
  );
  await Promise.all(ids.map((id) => notify(id, message)));
}

async function getDanielId() {
  const daniel = await prisma.user.findUnique({
    where: { username: "daniel" },
    select: { id: true },
  });
  return daniel?.id ?? null;
}

function assertAllowed(allowed: boolean) {
  if (!allowed) throw new Error("Você só pode editar tarefas e afazeres atribuídos a você.");
}

export async function markNotificationsRead() {
  const user = await requireSessionUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  revalidatePath("/");
}

// ---------- Tarefas ----------

export async function createTask(input: CreateTaskInput) {
  const user = await requireSessionUser();
  const taskAssigneeId = user.role === "ADMIN" ? (input.assigneeId ?? null) : user.id;
  const items = (input.items ?? [])
    .map((i) => ({
      text: i.text.trim(),
      assigneeId:
        user.role === "ADMIN" ? (i.assigneeId ?? null) : i.assigneeId === user.id ? user.id : null,
    }))
    .filter((i) => i.text);
  if (!input.title?.trim() && !input.content?.trim() && items.length === 0) return;
  const task = await prisma.task.create({
    data: {
      title: input.title?.trim() ?? "",
      content: input.content?.trim() ?? "",
      color: input.color ?? "default",
      pinned: input.pinned ?? false,
      creator: { connect: { id: user.id } },
      assignee: taskAssigneeId ? { connect: { id: taskAssigneeId } } : undefined,
      items: {
        create: items.map((i, order) => ({
          text: i.text,
          order,
          assignee: i.assigneeId ? { connect: { id: i.assigneeId } } : undefined,
        })),
      },
    },
  });
  const label = task.title || "sem título";
  if (task.assigneeId && task.assigneeId !== user.id) {
    await notify(task.assigneeId, `${user.name} te atribuiu a tarefa "${label}"`);
  }
  for (const i of items) {
    if (i.assigneeId && i.assigneeId !== user.id && i.assigneeId !== task.assigneeId) {
      await notify(i.assigneeId, `${user.name} te designou o afazer "${i.text}" em "${label}"`);
    }
  }
  revalidatePath("/");
}

export async function updateTask(id: string, input: TaskInput) {
  const user = await requireSessionUser();
  const before = await prisma.task.findUnique({ where: { id } });
  if (!before) return;
  assertAllowed(canEditTask(user, before));
  if (user.role !== "ADMIN" && input.assigneeId !== undefined) {
    throw new Error("Só Daniel pode reatribuir tarefas.");
  }
  const { assigneeId, ...taskInput } = input;
  const data: Prisma.TaskUpdateInput = { ...taskInput };
  if (assigneeId !== undefined) {
    data.assignee = assigneeId ? { connect: { id: assigneeId } } : { disconnect: true };
  }
  const task = await prisma.task.update({ where: { id }, data });
  // Concluir/reabrir a tarefa reflete em todos os itens da checklist.
  if (input.done !== undefined) {
    await prisma.taskItem.updateMany({
      where: { taskId: id },
      data: input.done ? { done: true, failed: false, failureReason: "" } : { done: false },
    });
  }
  const label = task.title || "sem título";
  if (input.assigneeId && input.assigneeId !== before.assigneeId && input.assigneeId !== user.id) {
    await notify(input.assigneeId, `${user.name} te atribuiu a tarefa "${label}"`);
  }
  if (input.done === true && !before.done) {
    await notifyMany(
      [task.creatorId, await getDanielId()],
      `${user.name} concluiu a tarefa "${label}"`,
      user.id
    );
  }
  revalidatePath("/");
}

export async function deleteTask(id: string) {
  const user = await requireSessionUser();
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return;
  assertAllowed(canEditTask(user, task));
  await prisma.task.delete({ where: { id } });
  revalidatePath("/");
}

// ---------- Itens de checklist ----------

export async function addTaskItem(taskId: string, text: string) {
  const user = await requireSessionUser();
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return;
  assertAllowed(canEditTask(user, task));
  const trimmed = text.trim();
  if (!trimmed) return;
  const order = await prisma.taskItem.count({ where: { taskId } });
  await prisma.taskItem.create({ data: { taskId, text: trimmed, order } });
  await prisma.task.update({ where: { id: taskId }, data: { done: false } });
  revalidatePath("/");
}

export async function updateTaskItem(id: string, input: TaskItemInput) {
  const user = await requireSessionUser();
  const before = await prisma.taskItem.findUnique({ where: { id }, include: { task: true } });
  if (!before) return;
  assertAllowed(canEditTaskItem(user, before, before.task));
  if (user.role !== "ADMIN" && input.assigneeId !== undefined) {
    throw new Error("Só Daniel pode reatribuir afazeres.");
  }
  const data: Prisma.TaskItemUpdateInput = {};
  if (input.text !== undefined) {
    const text = input.text.trim();
    if (!text) return;
    data.text = text;
  }
  if (input.done !== undefined) {
    data.done = input.done;
    if (input.done) {
      data.failed = false;
      data.failureReason = "";
      data.inProgress = false;
      data.progressReason = "";
    }
  }
  if (input.failed !== undefined) {
    data.failed = input.failed;
    if (input.failed) {
      data.done = false;
      data.inProgress = false;
      data.progressReason = "";
    } else {
      data.failureReason = "";
    }
  }
  if (input.failureReason !== undefined) {
    data.failureReason = input.failureReason.trim();
  }
  if (input.inProgress !== undefined) {
    data.inProgress = input.inProgress;
    if (input.inProgress) {
      data.done = false;
      data.failed = false;
      data.failureReason = "";
    } else {
      data.progressReason = "";
    }
  }
  if (input.progressReason !== undefined && input.inProgress !== false) {
    data.progressReason = input.progressReason.trim();
  }
  if (input.assigneeId !== undefined) {
    data.assignee = input.assigneeId ? { connect: { id: input.assigneeId } } : { disconnect: true };
  }
  const item = await prisma.taskItem.update({ where: { id }, data });
  const label = before.task.title || "sem título";
  if (input.assigneeId && input.assigneeId !== before.assigneeId && input.assigneeId !== user.id) {
    await notify(
      input.assigneeId,
      `${user.name} te designou o afazer "${item.text}" em "${label}"`
    );
  }
  if (input.done === true && !before.done) {
    await notifyMany(
      [await getDanielId()],
      `${user.name} concluiu o afazer "${item.text}" em "${label}"`,
      user.id
    );
  }
  if (input.failed === true && !before.failed) {
    const reason = item.failureReason ? ` Motivo: ${item.failureReason}` : "";
    await notifyMany(
      [await getDanielId()],
      `${user.name} marcou que não conseguiu fazer "${item.text}" em "${label}".${reason}`,
      user.id
    );
  }
  if (
    input.failureReason !== undefined &&
    item.failed &&
    item.failureReason &&
    item.failureReason !== before.failureReason
  ) {
    await notifyMany(
      [await getDanielId()],
      `${user.name} comentou por que não conseguiu fazer "${item.text}" em "${label}": ${item.failureReason}`,
      user.id
    );
  }
  if (input.inProgress === true && !before.inProgress) {
    const reason = item.progressReason ? ` Motivo: ${item.progressReason}` : "";
    await notifyMany(
      [await getDanielId()],
      `${user.name} marcou "${item.text}" em "${label}" como em andamento.${reason}`,
      user.id
    );
  }
  if (
    input.progressReason !== undefined &&
    before.inProgress &&
    item.inProgress &&
    item.progressReason &&
    item.progressReason !== before.progressReason
  ) {
    await notifyMany(
      [await getDanielId()],
      `${user.name} comentou por que "${item.text}" em "${label}" está em andamento: ${item.progressReason}`,
      user.id
    );
  }
  if (input.failed === true || input.inProgress === true) {
    await prisma.task.update({ where: { id: item.taskId }, data: { done: false } });
  }
  // Tarefa acompanha a checklist: concluída quando todos os itens estão marcados.
  if (input.done !== undefined) {
    const pending = await prisma.taskItem.count({ where: { taskId: item.taskId, done: false } });
    const nowDone = pending === 0;
    await prisma.task.update({ where: { id: item.taskId }, data: { done: nowDone } });
    if (nowDone && !before.task.done) {
      await notifyMany(
        [before.task.creatorId, await getDanielId()],
        `${user.name} concluiu a tarefa "${label}"`,
        user.id
      );
    }
  }
  revalidatePath("/");
}

export async function deleteTaskItem(id: string) {
  const user = await requireSessionUser();
  const item = await prisma.taskItem.findUnique({ where: { id }, include: { task: true } });
  if (!item) return;
  assertAllowed(canEditTaskItem(user, item, item.task));
  await prisma.taskItem.delete({ where: { id } });
  revalidatePath("/");
}

// ---------- Anotações pessoais ----------

export async function createNote(input: NoteInput) {
  const user = await requireSessionUser();
  if (!input.title?.trim() && !input.content?.trim()) return;
  await prisma.note.create({ data: { ...input, ownerId: user.id } });
  revalidatePath("/");
}

export async function updateNote(id: string, input: NoteInput) {
  const user = await requireSessionUser();
  await prisma.note.updateMany({ where: { id, ownerId: user.id }, data: input });
  revalidatePath("/");
}

export async function deleteNote(id: string) {
  const user = await requireSessionUser();
  await prisma.note.deleteMany({ where: { id, ownerId: user.id } });
  revalidatePath("/");
}
