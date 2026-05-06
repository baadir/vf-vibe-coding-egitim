import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDemoUser } from "@/lib/seed";
import { serializePreferences } from "@/lib/serializers";

export const runtime = "nodejs";

export async function GET() {
  const user = await getDemoUser();
  const preferences = await prisma.preferences.findUniqueOrThrow({
    where: { userId: user.id },
  });

  return NextResponse.json(serializePreferences(preferences));
}

export async function PATCH(request: NextRequest) {
  const user = await getDemoUser();
  const body = await request.json();

  const preferences = await prisma.preferences.update({
    where: { userId: user.id },
    data: {
      workStart: body.workStart,
      workEnd: body.workEnd,
      usageWindow: body.usageWindow,
      reminderTone: body.reminderTone,
    },
  });

  return NextResponse.json(serializePreferences(preferences));
}
