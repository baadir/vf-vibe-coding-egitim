import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDemoUser } from "@/lib/seed";
import { serializeTask } from "@/lib/serializers";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getDemoUser();
  const { id } = await params;
  const patch = await request.json();

  const task = await prisma.task.update({
    where: {
      id,
      userId: user.id,
    },
    data: patch,
  });

  return NextResponse.json(serializeTask(task));
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getDemoUser();
  const { id } = await params;

  await prisma.task.delete({
    where: {
      id,
      userId: user.id,
    },
  });

  return new NextResponse(null, { status: 204 });
}
