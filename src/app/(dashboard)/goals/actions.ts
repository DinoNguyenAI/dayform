"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

const createGoalSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(500).optional(),
});

export async function createGoal(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = createGoalSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await prisma.goal.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/goals");
  revalidatePath("/");
  return { success: true };
}

export async function updateGoalProgress(goalId: string, progress: number) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  // updateMany + điều kiện userId để đảm bảo quyền sở hữu dữ liệu
  const result = await prisma.goal.updateMany({
    where: { id: goalId, userId: user.id },
    data: {
      progress: clamped,
      status: clamped === 100 ? "COMPLETED" : "ACTIVE",
    },
  });

  if (result.count === 0) return { error: "Goal not found" };

  revalidatePath("/goals");
  revalidatePath("/");
  return { success: true };
}

export async function deleteGoal(goalId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  // deleteMany + userId: không xóa được goal của người khác
  const result = await prisma.goal.deleteMany({
    where: { id: goalId, userId: user.id },
  });

  if (result.count === 0) return { error: "Goal not found" };

  revalidatePath("/goals");
  revalidatePath("/");
  return { success: true };
}