import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Inbox,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getDateStringInTimeZone,
  getWeekStartDateString,
  addDaysToDateString,
  getWeekDays,
  getWeekRangeUtc,
  getDayRangeUtc,
  formatTimeInTimeZone,
  formatDateLabel,
  getWeekdayLabel,
} from "@/lib/week";
import {
  calculateAllocatedMinutes,
  clipIntervalToRange,
  type TimeInterval,
} from "@/lib/capacity";
import { ScheduledTaskBlock } from "./scheduled-task-block";
import { ScheduleTaskDialog } from "./schedule-task-dialog";
import { CapacityPanel } from "./capacity-panel";

function formatHours(minutes: number): string {
  const h = minutes / 60;
  return Number.isInteger(h) ? `${h}h` : `${h.toFixed(1)}h`;
}

export async function PlannerContent({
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
  const weekDays = getWeekDays(weekStartStr);

  const { start: weekStartUtc, end: weekEndUtc } = getWeekRangeUtc(
    weekStartStr,
    timeZone
  );

  const [scheduledTasks, unscheduledTasks, weeklyPlan, weeklyAllocations, goals] =
    await Promise.all([
      prisma.task.findMany({
        where: {
          userId: user.id,
          startAt: { not: null, lt: weekEndUtc },
          endAt: { not: null, gt: weekStartUtc },
        },
        include: { project: { select: { name: true } } },
        orderBy: { startAt: "asc" },
      }),
      prisma.task.findMany({
        where: {
          userId: user.id,
          OR: [{ startAt: null }, { endAt: null }],
          status: { not: "DONE" },
        },
        include: { project: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.weeklyPlan.findUnique({
        where: {
          userId_weekStartDate: { userId: user.id, weekStartDate: weekStartStr },
        },
      }),
      prisma.weeklyGoalAllocation.findMany({
        where: { userId: user.id, weekStartDate: weekStartStr },
        include: { goal: { select: { id: true, title: true } } },
      }),
      prisma.goal.findMany({
        where: { userId: user.id },
        select: { id: true, title: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  const weekIntervals: TimeInterval[] = scheduledTasks
    .filter((t) => t.startAt && t.endAt)
    .map((t) => ({ start: t.startAt!, end: t.endAt! }));
  const weekAllocatedMinutes = calculateAllocatedMinutes(weekIntervals);

  const availableMinutes = weeklyPlan?.availableMinutes ?? 2400;
  const allocations = weeklyAllocations.map((a) => ({
    goalId: a.goalId,
    goalTitle: a.goal.title,
    allocatedMinutes: a.allocatedMinutes,
  }));

  const isCurrentWeek =
    weekStartStr === getWeekStartDateString(todayStr, weekStart);

  const prevWeekStr = addDaysToDateString(weekStartStr, -7);
  const nextWeekStr = addDaysToDateString(weekStartStr, 7);

  return (
    <div className="flex flex-col gap-6">
      {/* Week navigation bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Link
              href={`/planner?week=${prevWeekStr}`}
              className={buttonVariants({ variant: "outline", size: "icon-sm" })}
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link
              href={`/planner?week=${nextWeekStr}`}
              className={buttonVariants({ variant: "outline", size: "icon-sm" })}
              aria-label="Next week"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div>
            <p className="font-heading text-lg leading-tight">
              {formatDateLabel(weekStartStr)} –{" "}
              {formatDateLabel(addDaysToDateString(weekStartStr, 6))},{" "}
              {weekStartStr.slice(0, 4)}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatHours(weekAllocatedMinutes)} scheduled this week
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isCurrentWeek && (
            <Link
              href="/planner"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              This week
            </Link>
          )}
          <Badge variant="outline" className="font-mono text-xs">
            <Clock className="h-3 w-3 mr-1" />
            TZ: {timeZone}
          </Badge>
        </div>
      </div>

      {/* Capacity panel */}
      <CapacityPanel
        weekStartDate={weekStartStr}
        availableMinutes={availableMinutes}
        allocations={allocations}
        goals={goals}
        scheduledMinutes={weekAllocatedMinutes}
      />

      {/* 7-day grid */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-7">
        {weekDays.map((dateStr) => {
          const { start: dayStart, end: dayEnd } = getDayRangeUtc(
            dateStr,
            timeZone
          );
          const dayTasks = scheduledTasks.filter(
            (t) =>
              t.startAt &&
              t.endAt &&
              t.endAt.getTime() > dayStart.getTime() &&
              t.startAt.getTime() < dayEnd.getTime()
          );

          const dayIntervals: TimeInterval[] = dayTasks
            .map((t) =>
              clipIntervalToRange(
                { start: t.startAt!, end: t.endAt! },
                dayStart,
                dayEnd
              )
            )
            .filter((i): i is TimeInterval => i !== null);

          const dayMinutes = calculateAllocatedMinutes(dayIntervals);
          const isToday = dateStr === todayStr;

          return (
            <Card
              key={dateStr}
              className={`shadow-sm ${isToday ? "border-primary/40 ring-1 ring-primary/20" : ""}`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {getWeekdayLabel(dateStr)}
                    </p>
                    <p className="font-heading text-xl leading-none mt-0.5">
                      {dateStr.slice(8, 10)}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {dayMinutes > 0 ? formatHours(dayMinutes) : "Free"}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="pt-1 space-y-2">
                {dayTasks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border/70 py-3 text-center">
                    <p className="text-[10px] text-muted-foreground">No tasks</p>
                  </div>
                ) : (
                  dayTasks.map((t) => {
                    const startTimeStr = formatTimeInTimeZone(t.startAt!, timeZone);
                    const endTimeStr = formatTimeInTimeZone(t.endAt!, timeZone);
                    return (
                      <ScheduledTaskBlock
                        key={t.id}
                        taskId={t.id}
                        title={t.title}
                        projectName={t.project?.name}
                        timeLabel={`${startTimeStr} - ${endTimeStr}`}
                        dateStr={dateStr}
                        startTimeStr={startTimeStr}
                        endTimeStr={endTimeStr}
                        isDone={t.status === "DONE"}
                      />
                    );
                  })
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Unscheduled tasks */}
      <Card className="shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="font-heading text-lg">Unscheduled Tasks</CardTitle>
            </div>
            <span className="text-xs text-muted-foreground">
              {unscheduledTasks.length} task{unscheduledTasks.length === 1 ? "" : "s"}
            </span>
          </div>
          <CardDescription>
            Pick a task and assign a time slot to plan your week.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {unscheduledTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              No unscheduled tasks.{" "}
              <Link href="/tasks" className="text-primary hover:underline">
                Add more tasks
              </Link>
            </p>
          ) : (
            <div className="space-y-2">
              {unscheduledTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {t.project?.name || "Inbox"}
                    </p>
                  </div>
                  <ScheduleTaskDialog
                    taskId={t.id}
                    taskTitle={t.title}
                    mode="schedule"
                    initialDate={isCurrentWeek ? todayStr : weekStartStr}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}