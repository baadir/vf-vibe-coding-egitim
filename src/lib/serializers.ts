import type { Category, Preferences, Task, User } from "@prisma/client";

export function serializeTask(task: Task) {
  return {
    ...task,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export function serializeCategory(category: Category) {
  return {
    ...category,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

export function serializePreferences(preferences: Preferences) {
  return {
    ...preferences,
    updatedAt: preferences.updatedAt.toISOString(),
  };
}

export function serializeUser(user: User) {
  return {
    ...user,
    role: user.role === "ADMIN" ? "System admin" : "End user",
    status: user.status === "ACTIVE" ? "Active" : "Suspended",
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
