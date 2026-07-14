import { prisma } from "@/lib/prisma";
import NotesApp from "@/components/NotesApp";

export const dynamic = "force-dynamic";

export default async function Home() {
  const notes = await prisma.note.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return <NotesApp notes={notes} />;
}
