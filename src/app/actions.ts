"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, destroySession, requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { CreateTaskInput, NoteInput, TaskInput } from "@/lib/types";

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

// ---------- Tarefas ----------

export async function createTask(input: CreateTaskInput) {
  const user = await requireSessionUser();
  const items = (input.items ?? []).map((t) => t.trim()).filter(Boolean);
  if (!input.title?.trim() && !input.content?.trim() && items.length === 0) return;
  await prisma.task.create({
    data: {
      title: input.title?.trim() ?? "",
      content: input.content?.trim() ?? "",
      color: input.color ?? "default",
      pinned: input.pinned ?? false,
      creatorId: user.id,
      assigneeId: input.assigneeId ?? user.id,
      items: { create: items.map((text, order) => ({ text, order })) },
    },
  });
  revalidatePath("/");
}

export async function updateTask(id: string, input: TaskInput) {
  await requireSessionUser();
  await prisma.task.update({ where: { id }, data: input });
  // Concluir/reabrir a tarefa reflete em todos os itens da checklist.
  if (input.done !== undefined) {
    await prisma.taskItem.updateMany({ where: { taskId: id }, data: { done: input.done } });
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

export async function updateTaskItem(id: string, input: { text?: string; done?: boolean }) {
  await requireSessionUser();
  const item = await prisma.taskItem.update({ where: { id }, data: input });
  // Tarefa acompanha a checklist: concluída quando todos os itens estão marcados.
  if (input.done !== undefined) {
    const pending = await prisma.taskItem.count({ where: { taskId: item.taskId, done: false } });
    await prisma.task.update({ where: { id: item.taskId }, data: { done: pending === 0 } });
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
