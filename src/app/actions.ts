"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, destroySession, requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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
  const items = (input.items ?? [])
    .map((i) => ({ text: i.text.trim(), assigneeId: i.assigneeId ?? null }))
    .filter((i) => i.text);
  if (!input.title?.trim() && !input.content?.trim() && items.length === 0) return;
  const task = await prisma.task.create({
    data: {
      title: input.title?.trim() ?? "",
      content: input.content?.trim() ?? "",
      color: input.color ?? "default",
      pinned: input.pinned ?? false,
      creatorId: user.id,
      assigneeId: input.assigneeId ?? user.id,
      items: { create: items.map((i, order) => ({ ...i, order })) },
    },
  });
  const label = task.title || "sem título";
  if (task.assigneeId !== user.id) {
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
  const task = await prisma.task.update({ where: { id }, data: input });
  // Concluir/reabrir a tarefa reflete em todos os itens da checklist.
  if (input.done !== undefined) {
    await prisma.taskItem.updateMany({ where: { taskId: id }, data: { done: input.done } });
  }
  const label = task.title || "sem título";
  if (input.assigneeId && input.assigneeId !== before.assigneeId && input.assigneeId !== user.id) {
    await notify(input.assigneeId, `${user.name} te atribuiu a tarefa "${label}"`);
  }
  if (input.done === true && !before.done && task.creatorId !== user.id) {
    await notify(task.creatorId, `${user.name} concluiu a tarefa "${label}"`);
  }
  revalidatePath("/");
}

export async function deleteTask(id: string) {
  const user = await requireSessionUser();
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return;
  const allowed =
    user.role === "ADMIN" || task.creatorId === user.id || task.assigneeId === user.id;
  if (!allowed) throw new Error("Só o criador, o responsável ou o chefe podem excluir a tarefa.");
  await prisma.task.delete({ where: { id } });
  revalidatePath("/");
}

// ---------- Itens de checklist ----------

export async function addTaskItem(taskId: string, text: string) {
  await requireSessionUser();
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
  const item = await prisma.taskItem.update({ where: { id }, data: input });
  const label = before.task.title || "sem título";
  if (input.assigneeId && input.assigneeId !== before.assigneeId && input.assigneeId !== user.id) {
    await notify(
      input.assigneeId,
      `${user.name} te designou o afazer "${item.text}" em "${label}"`
    );
  }
  // Tarefa acompanha a checklist: concluída quando todos os itens estão marcados.
  if (input.done !== undefined) {
    const pending = await prisma.taskItem.count({ where: { taskId: item.taskId, done: false } });
    const nowDone = pending === 0;
    await prisma.task.update({ where: { id: item.taskId }, data: { done: nowDone } });
    if (nowDone && !before.task.done && before.task.creatorId !== user.id) {
      await notify(before.task.creatorId, `${user.name} concluiu a tarefa "${label}"`);
    }
  }
  revalidatePath("/");
}

export async function deleteTaskItem(id: string) {
  await requireSessionUser();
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
