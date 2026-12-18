import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { buttonVariants } from "@/components/ui/button";
import {
  getDateStringInTimeZone,
  getWeekStartDateString,
  addDaysToDateString,
  getWeekRangeUtc,
  formatDateLabel,
} from "@/lib/week";
import {
  calculateAllocatedMinutes,
  type SimulatorAllocation,
  type TimeInterval,
} from "@/lib/capacity";
import { SimulatorPanel } from "./simulator-panel";

export async function SimulatorContent({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  await connection();

  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const timeZone = user.profile?.timezone || "Asia/Ho_Chi_Minh";
  const weekStart = user.profile?.weekStart ?? 1;

  const todayStr = getDateStringInTimeZone(new Date(), timeZone);
  const requestedWeek =
    sp.week && /^\d{4}-\d{2}-\d{2}$/.test(sp.week) ? sp.week : todayStr;

  const weekStartStr = getWeekStartDateString(requestedWeek, weekStart);
  const { start: weekStartUtc, end: weekEndUtc } = getWeekRangeUtc(
    weekStartStr,
    timeZone
  );

  const [plan, allocations, goals, scheduledTasks, scenarios] =
    await Promise.all([
      prisma.weeklyPlan.findUnique({
        where: {
          userId_weekStartDate: {
            userId: user.id,
            weekStartDate: weekStartStr,
          },
        },
      }),
      prisma.weeklyGoalAllocation.findMany({
        where: { userId: user.id, weekStartDate: weekStartStr },
        include: { goal: { select: { id: true, title: true } } },
      }),
      prisma.goal.findMany({
        where: { userId: user.id, status: "ACTIVE" },
        select: { id: true, title: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.task.findMany({
        where: {
          userId: user.id,
          startAt: { not: null, lt: weekEndUtc },
          endAt: { not: null, gt: weekStartUtc },
        },
        select: { startAt: true, endAt: true },
      }),
      prisma.simulationScenario.findMany({
        where: { userId: user.id, weekStartDate: weekStartStr },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

  const intervals: TimeInterval[] = scheduledTasks
    .filter((t) => t.startAt && t.endAt)
    .map((t) => ({ start: t.startAt!, end: t.endAt! }));
  const scheduledMinutes = calculateAllocatedMinutes(intervals);

  const baseline = {
    availableMinutes: plan?.availableMinutes ?? 2400,
    allocations: allocations.map((a) => ({
      goalId: a.goalId,
      goalTitle: a.goal.title,
      allocatedMinutes: a.allocatedMinutes,
    })),
  };

  const savedScenarios = scenarios.map((s) => ({
    id: s.id,
    name: s.name,
    availableMinutes: s.availableMinutes,
    allocations: s.allocations as SimulatorAllocation[],
    createdAt: s.createdAt.toISOString(),
  }));

  const prevWeekStr = addDaysToDateString(weekStartStr, -7);
  const nextWeekStr = addDaysToDateString(weekStartStr, 7);

  return (
    <div className="flex flex-col gap-6">
      {/* Week navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={`/simulator?week=${prevWeekStr}`}
            className={buttonVariants({ variant: "outline", size: "icon-sm" })}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Link>
          <Link
            href={`/simulator?week=${nextWeekStr}`}
            className={buttonVariants({ variant: "outline", size: "icon-sm" })}
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Link>
          <p className="font-heading text-lg leading-tight">
            {formatDateLabel(weekStartStr)} –{" "}
            {formatDateLabel(addDaysToDateString(weekStartStr, 6))},{" "}
            {weekStartStr.slice(0, 4)}
          </p>
        </div>
      </div>

      <SimulatorPanel
        weekStartDate={weekStartStr}
        baseline={baseline}
        goals={goals}
        scheduledMinutes={scheduledMinutes}
        savedScenarios={savedScenarios}
      />
    </div>
  );
}