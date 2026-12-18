"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

// ---- Projects ----

const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  description: z.string().trim().max(500).optional(),
  goalId: z.string().optional(),
});

export async function createProject(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = createProjectSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    goalId: formData.get("goalId") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  let goalId: string | null = null;
  if (parsed.data.goalId) {
    const g = await prisma.goal.findFirst({
      where: { id: parsed.data.goalId, userId: user.id },
      select: { id: true },
    });
    if (g) goalId = g.id;
  }

  await prisma.project.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      goalId,
    },
  });

  revalidatePath("/tasks");
  revalidatePath("/");
  return { success: true };
}

export async function deleteProject(projectId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const result = await prisma.project.deleteMany({
    where: { id: projectId, userId: user.id },
  });
  if (result.count === 0) return { error: "Project not found" };

  revalidatePath("/tasks");
  revalidatePath("/");
  return { success: true };
}

// ---- Tasks ----

const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  projectId: z.string().optional(),
});

export async function createTask(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = createTaskSchema.safeParse({
    title: formData.get("title"),
    projectId: formData.get("projectId") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  let projectId: string | null = null;
  if (parsed.data.projectId) {
    const p = await prisma.project.findFirst({
      where: { id: parsed.data.projectId, userId: user.id },
      select: { id: true },
    });
    if (p) projectId = p.id;
  }

  await prisma.task.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      projectId,
    },
  });

  revalidatePath("/tasks");
  revalidatePath("/");
  return { success: true };
}

export async function toggleTaskStatus(taskId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const task = await prisma.task.findFirst({
    where: { id: taskId, userId: user.id },
    select: { id: true, status: true },
  });
  if (!task) return { error: "Task not found" };

  const nextStatus = task.status === "DONE" ? "TODO" : "DONE";
  await prisma.task.update({
    where: { id: taskId },
    data: { status: nextStatus },
  });

  revalidatePath("/tasks");
  revalidatePath("/");
  return { success: true };
}

export async function deleteTask(taskId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const result = await prisma.task.deleteMany({
    where: { id: taskId, userId: user.id },
  });
  if (result.count === 0) return { error: "Task not found" };

  revalidatePath("/tasks");
  revalidatePath("/");
  return { success: true };
}