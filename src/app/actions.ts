"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { NoteInput } from "@/lib/types";

export async function createNote(input: NoteInput) {
  if (!input.title?.trim() && !input.content?.trim()) return;
  await prisma.note.create({ data: input });
  revalidatePath("/");
}

export async function updateNote(id: string, input: NoteInput) {
  await prisma.note.update({ where: { id }, data: input });
  revalidatePath("/");
}

export async function deleteNote(id: string) {
  await prisma.note.delete({ where: { id } });
  revalidatePath("/");
}
