"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { hoursToMinutes } from "@/lib/capacity";

const applySchema = z.object({
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  availableHours: z.number().min(0).max(168),
  allocations: z.array(
    z.object({
      goalId: z.string(),
      allocatedHours: z.number().min(0).max(168),
    })
  ),
});

const saveSchema = applySchema.extend({
  name: z.string().trim().min(1, "Name required").max(100),
});

async function validateGoalOwnership(userId: string, goalIds: string[]) {
  if (goalIds.length === 0) return true;
  const found = await prisma.goal.findMany({
    where: { id: { in: goalIds }, userId },
    select: { id: true },
  });
  return found.length === goalIds.length;
}

export async function applyScenario(input: {
  weekStartDate: string;
  availableHours: number;
  allocations: { goalId: string; allocatedHours: number }[];
}) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = applySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { weekStartDate, availableHours, allocations } = parsed.data;
  const ok = await validateGoalOwnership(
    user.id,
    allocations.map((a) => a.goalId)
  );
  if (!ok) return { error: "One or more goals not found" };

  const availableMinutes = hoursToMinutes(availableHours);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.weeklyPlan.upsert({
        where: { userId_weekStartDate: { userId: user.id, weekStartDate } },
        update: { availableMinutes },
        create: { userId: user.id, weekStartDate, availableMinutes },
      });

      for (const a of allocations) {
        const allocatedMinutes = hoursToMinutes(a.allocatedHours);
        await tx.weeklyGoalAllocation.upsert({
          where: {
            userId_goalId_weekStartDate: {
              userId: user.id,
              goalId: a.goalId,
              weekStartDate,
            },
          },
          update: { allocatedMinutes },
          create: {
            userId: user.id,
            goalId: a.goalId,
            weekStartDate,
            allocatedMinutes,
          },
        });
      }
    });
  } catch {
    return { error: "Failed to apply scenario" };
  }

  revalidatePath("/planner");
  revalidatePath("/simulator");
  revalidatePath("/");
  return { success: true };
}

export async function saveScenario(input: {
  name: string;
  weekStartDate: string;
  availableHours: number;
  allocations: { goalId: string; allocatedHours: number }[];
}) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { name, weekStartDate, availableHours, allocations } = parsed.data;
  const ok = await validateGoalOwnership(
    user.id,
    allocations.map((a) => a.goalId)
  );
  if (!ok) return { error: "One or more goals not found" };

  const goals = await prisma.goal.findMany({
    where: { id: { in: allocations.map((a) => a.goalId) }, userId: user.id },
    select: { id: true, title: true },
  });
  const titleMap = new Map(goals.map((g) => [g.id, g.title]));

  const snapshot = allocations.map((a) => ({
    goalId: a.goalId,
    goalTitle: titleMap.get(a.goalId) || "Unknown",
    allocatedMinutes: hoursToMinutes(a.allocatedHours),
  }));

  await prisma.simulationScenario.create({
    data: {
      userId: user.id,
      name,
      weekStartDate,
      availableMinutes: hoursToMinutes(availableHours),
      allocations: snapshot,
    },
  });

  revalidatePath("/simulator");
  return { success: true };
}

export async function deleteScenario(scenarioId: string) {
  const user = await getCurrentUser();
  if (!user) return { error: "Unauthorized" };

  const result = await prisma.simulationScenario.deleteMany({
    where: { id: scenarioId, userId: user.id },
  });
  if (result.count === 0) return { error: "Scenario not found" };

  revalidatePath("/simulator");
  return { success: true };
}