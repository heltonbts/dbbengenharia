import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { Role } from "../src/generated/prisma/enums";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const users = [
  { username: "daniel", name: "Daniel", role: Role.ADMIN },
  { username: "leonardo", name: "Leonardo", role: Role.MEMBER },
  { username: "guilherme", name: "Guilherme", role: Role.MEMBER },
  { username: "david", name: "David", role: Role.MEMBER },
];

async function main() {
  const passwordHash = await bcrypt.hash("1234", 10);
  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: { name: u.name, role: u.role },
      create: { ...u, passwordHash },
    });
  }
  console.log(`Seed ok: ${users.map((u) => u.username).join(", ")} (senha inicial: 1234)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
