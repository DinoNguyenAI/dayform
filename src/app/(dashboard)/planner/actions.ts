"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { zonedDateTimeToUtc } from "@/lib/week";
import { hoursToMinutes } from "@/lib/capacity";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;

export async function scheduleTask(
  taskId: string,
  dateStr: string,
  startTimeStr: string,
  endTimeStr: string
) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  if (
    !dateRegex.test(dateStr) ||
    !timeRegex.test(startTimeStr) ||
    !timeRegex.test(endTimeStr)
  ) {
    return { error: "Invalid date or time format" };
  }

  const timeZone = user.profile?.timezone || "Asia/Ho_Chi_Minh";

  const startAt = zonedDateTimeToUtc(dateStr, startTimeStr, timeZone);
  const endAt = zonedDateTimeToUtc(dateStr, endTimeStr, timeZone);

  if (endAt.getTime() <= startAt.getTime()) {
    return { error: "End time must be after start time" };
  }

  const result = await prisma.task.updateMany({
    where: { id: taskId, userId: user.id },
    data: { startAt, endAt },
  });

  if (result.count === 0) return { error: "Task not found" };

  revalidatePath("/planner");
  revalidatePath("/tasks");
  revalidatePath("/");
  return { success: true };
}

export async function unscheduleTask(taskId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const result = await prisma.task.updateMany({
    where: { id: taskId, userId: user.id },
    data: { startAt: null, endAt: null },
  });

  if (result.count === 0) return { error: "Task not found" };

  revalidatePath("/planner");
  revalidatePath("/tasks");
  revalidatePath("/");
  return { success: true };
}

export async function upsertWeeklyPlan(
  weekStartDate: string,
  availableHours: number
) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  if (!dateRegex.test(weekStartDate)) {
    return { error: "Invalid week start date" };
  }
  if (!Number.isFinite(availableHours) || availableHours < 0 || availableHours > 168) {
    return { error: "Available hours must be between 0 and 168" };
  }

  const availableMinutes = hoursToMinutes(availableHours);

  await prisma.weeklyPlan.upsert({
    where: {
      userId_weekStartDate: { userId: user.id, weekStartDate },
    },
    update: { availableMinutes },
    create: { userId: user.id, weekStartDate, availableMinutes },
  });

  revalidatePath("/planner");
  revalidatePath("/");
  return { success: true };
}

export async function setGoalAllocation(
  goalId: string,
  weekStartDate: string,
  allocatedHours: number
) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };
  if (!dateRegex.test(weekStartDate)) {
    return { error: "Invalid week start date" };
  }
  if (!Number.isFinite(allocatedHours) || allocatedHours < 0 || allocatedHours > 168) {
    return { error: "Allocated hours must be between 0 and 168" };
  }

  // Kiểm tra quyền sở hữu goal
  const goal = await prisma.goal.findFirst({
    where: { id: goalId, userId: user.id },
    select: { id: true },
  });
  if (!goal) return { error: "Goal not found" };

  const allocatedMinutes = hoursToMinutes(allocatedHours);

  await prisma.weeklyGoalAllocation.upsert({
    where: {
      userId_goalId_weekStartDate: {
        userId: user.id,
        goalId,
        weekStartDate,
      },
    },
    update: { allocatedMinutes },
    create: {
      userId: user.id,
      goalId,
      weekStartDate,
      allocatedMinutes,
    },
  });

  revalidatePath("/planner");
  revalidatePath("/");
  return { success: true };
}