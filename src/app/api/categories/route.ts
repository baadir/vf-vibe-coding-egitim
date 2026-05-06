import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDemoUser } from "@/lib/seed";
import { serializeCategory } from "@/lib/serializers";

export const runtime = "nodejs";

export async function GET() {
  const user = await getDemoUser();
  const categories = await prisma.category.findMany({
    where: { userId: user.id },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(categories.map(serializeCategory));
}

export async function POST(request: NextRequest) {
  const user = await getDemoUser();
  const body = await request.json();
  const name = String(body.name ?? "").trim();

  if (!name) {
    return NextResponse.json({ error: "Category name is required." }, { status: 400 });
  }

  const category = await prisma.category.create({
    data: {
      name,
      color: String(body.color ?? "amber"),
      context: body.context ?? "work",
      userId: user.id,
    },
  });

  return NextResponse.json(serializeCategory(category), { status: 201 });
}
