import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureSeedData } from "@/lib/seed";
import { serializeUser } from "@/lib/serializers";

export const runtime = "nodejs";

export async function GET() {
  await ensureSeedData();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(users.map(serializeUser));
}
