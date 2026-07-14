"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, destroySession, requireSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { NoteInput, TaskInput } from "@/lib/types";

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

export async function createTask(input: TaskInput) {
  const user = await requireSessionUser();
  if (!input.title?.trim() && !input.content?.trim()) return;
  await prisma.task.create({
    data: {
      title: input.title?.trim() ?? "",
      content: input.content?.trim() ?? "",
      color: input.color ?? "default",
      pinned: input.pinned ?? false,
      creatorId: user.id,
      assigneeId: input.assigneeId ?? user.id,
    },
  });
  revalidatePath("/");
}

export async function updateTask(id: string, input: TaskInput) {
  await requireSessionUser();
  await prisma.task.update({ where: { id }, data: input });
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
