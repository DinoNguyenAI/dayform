"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";

const createHabitSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  description: z.string().trim().max(300).optional(),
});

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export async function createHabit(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = createHabitSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await prisma.habit.create({
    data: {
      userId: user.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
    },
  });

  revalidatePath("/habits");
  return { success: true };
}

export async function toggleHabitLog(habitId: string, date: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  if (!dateRegex.test(date)) return { error: "Invalid date" };

  // Kiểm tra quyền sở hữu habit
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId: user.id },
    select: { id: true },
  });
  if (!habit) return { error: "Habit not found" };

  // Toggle: nếu đã có log → xóa, nếu chưa → tạo
  const existing = await prisma.habitLog.findUnique({
    where: { habitId_date: { habitId, date } },
    select: { id: true },
  });

  if (existing) {
    await prisma.habitLog.delete({ where: { id: existing.id } });
  } else {
    await prisma.habitLog.create({
      data: { habitId, userId: user.id, date },
    });
  }

  revalidatePath("/habits");
  return { success: true };
}

export async function deleteHabit(habitId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const result = await prisma.habit.deleteMany({
    where: { id: habitId, userId: user.id },
  });
  if (result.count === 0) return { error: "Habit not found" };

  revalidatePath("/habits");
  return { success: true };
}