import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LoginForm from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/");
  const users = await prisma.user.findMany({
    select: { id: true, username: true, name: true },
    orderBy: { name: "asc" },
  });
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <h1 className="mb-1 text-3xl font-semibold">🏗️ DBB Engenharia</h1>
      <p className="mb-2 text-sm tracking-widest uppercase opacity-60">Workspace</p>
      <p className="mb-8 text-sm opacity-60">Quem é você?</p>
      <LoginForm users={users} />
    </div>
  );
}
