import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureSeedData, getDemoUser } from "@/lib/seed";
import { serializeCategory, serializePreferences, serializeTask, serializeUser } from "@/lib/serializers";

export const runtime = "nodejs";

export async function GET() {
  await ensureSeedData();
  const demoUser = await getDemoUser();

  const [tasks, categories, preferences, users] = await Promise.all([
    prisma.task.findMany({
      where: { userId: demoUser.id },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
    }),
    prisma.category.findMany({
      where: { userId: demoUser.id },
      orderBy: { name: "asc" },
    }),
    prisma.preferences.findUniqueOrThrow({
      where: { userId: demoUser.id },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return NextResponse.json({
    tasks: tasks.map(serializeTask),
    categories: categories.map(serializeCategory),
    preferences: serializePreferences(preferences),
    users: users.map(serializeUser),
  });
}
