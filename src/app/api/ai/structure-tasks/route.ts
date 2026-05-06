import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ensureSeedData, getDemoUser } from "@/lib/seed";

export const runtime = "nodejs";

type AiTask = {
  title: string;
  description: string;
  priority: "high" | "medium" | "low";
  status: "todo" | "doing" | "done";
  context: "work" | "personal";
  label: string;
  color: string;
  reminder: string;
};

const allowedColors = ["amber", "teal", "rose", "indigo", "emerald", "sky", "violet", "slate", "lime", "orange"];

const taskSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    tasks: {
      type: "array",
      minItems: 1,
      maxItems: 12,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          priority: { type: "string", enum: ["high", "medium", "low"] },
          status: { type: "string", enum: ["todo", "doing", "done"] },
          context: { type: "string", enum: ["work", "personal"] },
          label: { type: "string" },
          color: { type: "string", enum: allowedColors },
          reminder: { type: "string" },
        },
        required: ["title", "description", "priority", "status", "context", "label", "color", "reminder"],
      },
    },
  },
  required: ["tasks"],
};

function extractOutputText(response: { output_text?: string; output?: Array<{ content?: Array<{ text?: string }> }> }) {
  if (response.output_text) return response.output_text;
  return response.output?.flatMap((item) => item.content ?? []).map((content) => content.text).filter(Boolean).join("") ?? "";
}

function normalizeTask(task: AiTask, fallbackColor: string): AiTask {
  return {
    title: task.title.trim().slice(0, 120),
    description: task.description.trim(),
    priority: task.priority,
    status: task.status,
    context: task.context,
    label: task.label.trim().slice(0, 40) || (task.context === "work" ? "Work" : "Personal"),
    color: allowedColors.includes(task.color) ? task.color : fallbackColor,
    reminder: task.reminder.trim() || "None",
  };
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === "your_openai_api_key_here") {
    return NextResponse.json({ error: "OPENAI_API_KEY is not configured." }, { status: 500 });
  }

  const { input } = (await request.json()) as { input?: string };
  if (!input?.trim()) {
    return NextResponse.json({ error: "Input is required." }, { status: 400 });
  }

  await ensureSeedData();
  const demoUser = await getDemoUser();
  const [categories, preferences] = await Promise.all([
    prisma.category.findMany({ where: { userId: demoUser.id }, orderBy: { name: "asc" } }),
    prisma.preferences.findUniqueOrThrow({ where: { userId: demoUser.id } }),
  ]);

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const categoryContext = categories.map((category) => ({
    name: category.name,
    color: category.color,
    context: category.context,
  }));

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      input: [
        {
          role: "system",
          content:
            "You convert messy user notes into actionable to-do tasks. Return only JSON that matches the schema. Prefer existing category labels and colors when they fit. Keep users in control by creating reviewable task candidates, not final decisions.",
        },
        {
          role: "user",
          content: JSON.stringify({
            note: input,
            userPreferences: {
              workStart: preferences.workStart,
              workEnd: preferences.workEnd,
              usageWindow: preferences.usageWindow,
              reminderTone: preferences.reminderTone,
            },
            existingCategories: categoryContext,
            rules: [
              "Split the note into separate tasks only when there are distinct actions.",
              "Use context=personal for health, home, family, finance, errands, appointments, or life admin.",
              "Use context=work for meetings, stakeholders, delivery, reporting, product, customers, or business follow-up.",
              "Use high priority for urgent, today, deadline, blocking, or critical work.",
              "Use reminder=None if no useful reminder can be inferred.",
              "Use one of the allowed colors only.",
            ],
          }),
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "structured_tasks",
          strict: true,
          schema: taskSchema,
        },
      },
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    return NextResponse.json({ error: "OpenAI task structuring failed.", details }, { status: 502 });
  }

  const data = await response.json();
  const outputText = extractOutputText(data);
  const parsed = JSON.parse(outputText) as { tasks: AiTask[] };
  const fallbackColor = categories[0]?.color ?? "amber";
  const now = new Date().toISOString();
  const tasks = parsed.tasks.map((task) => ({
    id: `candidate-${crypto.randomUUID()}`,
    ...normalizeTask(task, fallbackColor),
    createdAt: now,
  }));

  return NextResponse.json(tasks);
}
