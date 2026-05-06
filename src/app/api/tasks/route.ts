import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDemoUser } from "@/lib/seed";
import { serializeTask } from "@/lib/serializers";

export const runtime = "nodejs";

export async function GET() {
  const user = await getDemoUser();
  const tasks = await prisma.task.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(tasks.map(serializeTask));
}

export async function POST(request: NextRequest) {
  const user = await getDemoUser();
  const body = await request.json();
  const incomingTasks = Array.isArray(body) ? body : [body];

  const tasks = await prisma.$transaction(
    incomingTasks.map((task) =>
      prisma.task.create({
        data: {
          title: String(task.title ?? "").trim(),
          description: String(task.description ?? "").trim(),
          priority: task.priority ?? "medium",
          status: task.status ?? "todo",
          context: task.context ?? "work",
          label: String(task.label ?? "Work"),
          color: String(task.color ?? "amber"),
          reminder: String(task.reminder ?? "None").trim() || "None",
          userId: user.id,
        },
      })
    )
  );

  return NextResponse.json(Array.isArray(body) ? tasks.map(serializeTask) : serializeTask(tasks[0]), { status: 201 });
}
