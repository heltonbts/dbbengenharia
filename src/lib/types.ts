export type { Note } from "@/generated/prisma/client";

export type NoteInput = {
  title?: string;
  content?: string;
  color?: string;
  pinned?: boolean;
  archived?: boolean;
};
