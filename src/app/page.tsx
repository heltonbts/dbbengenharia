import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TasksApp from "@/components/TasksApp";

export const dynamic = "force-dynamic";

export default async function Home() {
  const me = await getSessionUser();
  if (!me) redirect("/login");

  const userSelect = { select: { id: true, name: true } };
  const [users, tasks, notes, notifications] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, username: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.task.findMany({
      include: {
        creator: userSelect,
        assignee: userSelect,
        items: { include: { assignee: userSelect }, orderBy: { order: "asc" } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.note.findMany({
      where: { ownerId: me.id },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.notification.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  return (
    <TasksApp me={me} users={users} tasks={tasks} notes={notes} notifications={notifications} />
  );
}
