import { prisma } from "./db";

const DEMO_USER_EMAIL = "demo.user@vibecode.local";

export async function getDemoUser() {
  await ensureSeedData();

  const user = await prisma.user.findUnique({
    where: { email: DEMO_USER_EMAIL },
  });

  if (!user) {
    throw new Error("Demo user seed failed.");
  }

  return user;
}

export async function ensureSeedData() {
  const userCount = await prisma.user.count();
  if (userCount > 0) return;

  const demoUser = await prisma.user.create({
    data: {
      email: DEMO_USER_EMAIL,
      name: "Demo User",
      role: "USER",
      status: "ACTIVE",
      permissions: "Task workspace",
      preferences: {
        create: {
          workStart: "09:00",
          workEnd: "18:00",
          usageWindow: "Morning and late afternoon",
          reminderTone: "balanced",
        },
      },
      categories: {
        create: [
          { name: "Work", color: "amber", context: "work" },
          { name: "Personal", color: "teal", context: "personal" },
          { name: "Product", color: "rose", context: "work" },
          { name: "Deep work", color: "indigo", context: "work" },
          { name: "Life admin", color: "emerald", context: "personal" },
        ],
      },
      tasks: {
        create: [
          {
            title: "Prepare weekly stakeholder update",
            description: "Summarize delivery status, risks, and next decisions.",
            priority: "high",
            status: "doing",
            context: "work",
            label: "Reporting",
            color: "amber",
            reminder: "Today 15:30",
            createdAt: new Date("2026-05-06T09:00:00.000Z"),
          },
          {
            title: "Book annual health appointment",
            description: "Find an available morning slot this month.",
            priority: "medium",
            status: "todo",
            context: "personal",
            label: "Life admin",
            color: "teal",
            reminder: "Tomorrow 09:00",
            createdAt: new Date("2026-05-06T09:10:00.000Z"),
          },
          {
            title: "Review reminder personalization rules",
            description: "Check which task types are completed fastest.",
            priority: "low",
            status: "done",
            context: "work",
            label: "Product",
            color: "rose",
            reminder: "None",
            createdAt: new Date("2026-05-06T09:20:00.000Z"),
          },
        ],
      },
    },
  });

  await prisma.user.create({
    data: {
      email: "admin@vibecode.local",
      name: "System Admin",
      role: "ADMIN",
      status: "ACTIVE",
      permissions: "Users, config",
      preferences: {
        create: {},
      },
    },
  });

  return demoUser;
}
