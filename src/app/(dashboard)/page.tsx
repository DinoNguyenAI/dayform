import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getCurrentUser } from "@/lib/user";
import { prisma } from "@/lib/prisma";
import { TaskRow } from "./tasks/task-row";
import { CreateTaskDialog } from "./tasks/create-task-dialog";
import {
  getDateStringInTimeZone,
  getWeekStartDateString,
  getWeekDays,
  getWeekRangeUtc,
  getDayRangeUtc,
  getGreeting,
  getWeekdayLabel,
} from "@/lib/week";
import {
  calculateAllocatedMinutes,
  calculateCapacitySummary,
  clipIntervalToRange,
  minutesToHours,
  type TimeInterval,
} from "@/lib/capacity";
import {
  Target,
  CalendarCheck,
  Activity,
  Zap,
  Plus,
  TrendingUp,
  Sparkles,
  ArrowRight,
  CalendarDays,
} from "lucide-react";

const PROGRESS_COLORS = [
  { bar: "bg-primary", text: "text-primary" },
  { bar: "bg-success", text: "text-success" },
  { bar: "bg-warning", text: "text-warning" },
];

async function CurrentDate({ timeZone }: { timeZone: string }) {
  await connection();
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone,
  });
  return (
    <div className="flex items-center gap-2 text-muted-foreground text-sm">
      <CalendarDays className="h-4 w-4" />
      <span>{today}</span>
    </div>
  );
}

async function PageHeader() {
  await connection();
  const user = await getCurrentUser();
  const userName = user?.profile?.fullName || "User";
  const initial = userName.charAt(0).toUpperCase();
  const timeZone = user?.profile?.timezone || "Asia/Ho_Chi_Minh";
  const greeting = getGreeting(new Date(), timeZone);

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-heading tracking-tight text-foreground mb-1">
          {greeting}, {userName}
        </h1>
        <Suspense
          fallback={
            <div className="h-5 w-40 bg-muted animate-pulse rounded-md mt-1" />
          }
        >
          <CurrentDate timeZone={timeZone} />
        </Suspense>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href="/goals"
          className={`hidden sm:inline-flex ${buttonVariants({
            variant: "outline",
            size: "sm",
          })}`}
        >
          <Plus className="h-4 w-4 mr-2" />
          New Goal
        </Link>
        <Avatar className="h-9 w-9 border border-border">
          <AvatarFallback className="bg-primary/10 text-primary font-medium">
            {initial}
          </AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
}

async function TotalCapacityCard() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const timeZone = user.profile?.timezone || "Asia/Ho_Chi_Minh";
  const weekStart = user.profile?.weekStart ?? 1;
  const todayStr = getDateStringInTimeZone(new Date(), timeZone);
  const weekStartStr = getWeekStartDateString(todayStr, weekStart);
  const { start, end } = getWeekRangeUtc(weekStartStr, timeZone);

  const [tasks, plan] = await Promise.all([
    prisma.task.findMany({
      where: {
        userId: user.id,
        startAt: { not: null, lt: end },
        endAt: { not: null, gt: start },
      },
      select: { startAt: true, endAt: true },
    }),
    prisma.weeklyPlan.findUnique({
      where: {
        userId_weekStartDate: { userId: user.id, weekStartDate: weekStartStr },
      },
    }),
  ]);

  const intervals: TimeInterval[] = tasks
    .filter((t) => t.startAt && t.endAt)
    .map((t) => ({ start: t.startAt!, end: t.endAt! }));
  const scheduledMinutes = calculateAllocatedMinutes(intervals);
  const availableMinutes = plan?.availableMinutes ?? 2400;
  const summary = calculateCapacitySummary(
    scheduledMinutes,
    availableMinutes
  );

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Total Capacity
        </CardTitle>
        <Zap className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-3xl font-mono tracking-tighter text-foreground">
              {minutesToHours(summary.allocatedMinutes)}h
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              <span
                className={
                  summary.utilizationPct > 100
                    ? "text-destructive font-medium"
                    : "text-primary font-medium"
                }
              >
                {summary.utilizationPct}%
              </span>{" "}
              utilized
            </p>
          </div>
          <div className="text-right">
            <span
              className={`text-sm font-medium ${
                summary.remainingMinutes < 0
                  ? "text-destructive"
                  : "text-success"
              }`}
            >
              {summary.remainingMinutes >= 0 ? "+" : ""}
              {minutesToHours(summary.remainingMinutes)}h
            </span>
            <p className="text-[10px] text-muted-foreground uppercase">
              Available
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

async function ActiveGoalsCard() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const goals = await prisma.goal.findMany({
    where: { userId: user.id },
    select: { progress: true, status: true },
  });

  const activeCount = goals.filter((g) => g.status === "ACTIVE").length;
  const avg = goals.length
    ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length)
    : 0;

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Active Goals
        </CardTitle>
        <Target className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between">
          <div>
            <div className="text-3xl font-mono tracking-tighter text-foreground">
              {activeCount}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Avg. progress {avg}%
            </p>
          </div>
          <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground bg-secondary/60 px-2 py-1 rounded-md mb-1">
            <span>{goals.length} total</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

async function TasksCompletedCard() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const tasks = await prisma.task.findMany({
    where: { userId: user.id },
    select: { status: true },
  });

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "DONE").length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Tasks Completed
        </CardTitle>
        <CalendarCheck className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-3xl font-mono tracking-tighter text-foreground">
              {done}
              <span className="text-muted-foreground text-xl">/{total}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {pct}% completed
            </p>
          </div>
          <div className="relative h-12 w-12 flex items-center justify-center mb-1">
            <svg className="transform -rotate-90 w-full h-full">
              <circle
                cx="24"
                cy="24"
                r={radius}
                stroke="currentColor"
                strokeWidth="4"
                fill="transparent"
                className="text-muted/50"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                stroke="currentColor"
                strokeWidth="4"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                className="text-primary stroke-linecap-round transition-all duration-500"
              />
            </svg>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

async function SystemHealthCard() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const timeZone = user.profile?.timezone || "Asia/Ho_Chi_Minh";
  const weekStart = user.profile?.weekStart ?? 1;
  const todayStr = getDateStringInTimeZone(new Date(), timeZone);
  const weekStartStr = getWeekStartDateString(todayStr, weekStart);
  const { start, end } = getWeekRangeUtc(weekStartStr, timeZone);

  const [tasks, plan] = await Promise.all([
    prisma.task.findMany({
      where: {
        userId: user.id,
        startAt: { not: null, lt: end },
        endAt: { not: null, gt: start },
      },
      select: { startAt: true, endAt: true },
    }),
    prisma.weeklyPlan.findUnique({
      where: {
        userId_weekStartDate: { userId: user.id, weekStartDate: weekStartStr },
      },
    }),
  ]);

  const intervals: TimeInterval[] = tasks
    .filter((t) => t.startAt && t.endAt)
    .map((t) => ({ start: t.startAt!, end: t.endAt! }));
  const scheduledMinutes = calculateAllocatedMinutes(intervals);
  const availableMinutes = plan?.availableMinutes ?? 2400;
  const summary = calculateCapacitySummary(
    scheduledMinutes,
    availableMinutes
  );

  const statusLabel =
    summary.status === "OVERLOADED"
      ? "Overloaded"
      : summary.status === "UNDERUTILIZED"
      ? "Underutilized"
      : "Balanced";

  const statusMessage =
    summary.status === "OVERLOADED"
      ? "You are over capacity. Rebalance your plan."
      : summary.status === "UNDERUTILIZED"
      ? "You have room to add more focused work."
      : "Workload is sustainable";

  const statusClasses =
    summary.status === "OVERLOADED"
      ? "border-destructive/30 bg-destructive/5 text-destructive"
      : summary.status === "UNDERUTILIZED"
      ? "border-warning/30 bg-warning/5 text-warning"
      : "border-success/30 bg-success/5 text-success";

  return (
    <Card className={`shadow-sm ${statusClasses}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider">
          System Health
        </CardTitle>
        <Activity className="h-4 w-4" />
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-2 mt-1">
          <Badge
            variant="outline"
            className="w-fit bg-current/10 border-current/30 px-2 py-0.5 flex items-center gap-1.5 font-medium"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse"></span>
            {statusLabel}
          </Badge>
          <p className="text-xs font-medium opacity-90">{statusMessage}</p>
        </div>
      </CardContent>
    </Card>
  );
}

async function GoalProgressCard() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const goals = await prisma.goal.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 3,
  });

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="font-heading text-xl">Goal Progress</CardTitle>
        <CardDescription>
          Track your long-term objectives and current allocations.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {goals.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground mb-4">
              You haven&apos;t created any goals yet.
            </p>
            <Link href="/goals" className={buttonVariants({ size: "sm" })}>
              <Plus className="h-4 w-4 mr-2" />
              Create your first goal
            </Link>
          </div>
        ) : (
          <>
            {goals.map((g, i) => {
              const color = PROGRESS_COLORS[i % PROGRESS_COLORS.length];
              return (
                <div key={g.id} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {g.title}
                      </span>
                      {g.status === "COMPLETED" && (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-success/15 text-success border-success/30 px-1.5 py-0"
                        >
                          Done
                        </Badge>
                      )}
                    </div>
                    <span className={`font-mono font-bold ${color.text}`}>
                      {g.progress}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full ${color.bar} rounded-full transition-all duration-500`}
                      style={{ width: `${g.progress}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <Link
              href="/goals"
              className="inline-flex items-center text-xs font-medium text-primary hover:underline pt-2"
            >
              View all goals
              <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </>
        )}
      </CardContent>
    </Card>
  );
}

async function WeeklyOverviewCard() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const timeZone = user.profile?.timezone || "Asia/Ho_Chi_Minh";
  const weekStart = user.profile?.weekStart ?? 1;
  const todayStr = getDateStringInTimeZone(new Date(), timeZone);
  const weekStartStr = getWeekStartDateString(todayStr, weekStart);
  const weekDays = getWeekDays(weekStartStr);
  const { start, end } = getWeekRangeUtc(weekStartStr, timeZone);

  const [tasks, plan] = await Promise.all([
    prisma.task.findMany({
      where: {
        userId: user.id,
        startAt: { not: null, lt: end },
        endAt: { not: null, gt: start },
      },
      select: { startAt: true, endAt: true },
    }),
    prisma.weeklyPlan.findUnique({
      where: {
        userId_weekStartDate: { userId: user.id, weekStartDate: weekStartStr },
      },
    }),
  ]);

  const availableMinutes = plan?.availableMinutes ?? 2400;
  const availablePerDay = availableMinutes / 7;

  const dayData = weekDays.map((dateStr) => {
    const { start: dayStart, end: dayEnd } = getDayRangeUtc(dateStr, timeZone);
    const dayIntervals: TimeInterval[] = tasks
      .filter(
        (t) =>
          t.startAt &&
          t.endAt &&
          t.endAt.getTime() > dayStart.getTime() &&
          t.startAt.getTime() < dayEnd.getTime()
      )
      .map((t) =>
        clipIntervalToRange(
          { start: t.startAt!, end: t.endAt! },
          dayStart,
          dayEnd
        )
      )
      .filter((i): i is TimeInterval => i !== null);

    return {
      dateStr,
      allocated: calculateAllocatedMinutes(dayIntervals),
    };
  });

  const maxAllocated = Math.max(...dayData.map((d) => d.allocated), 0);
  const scaleMax = Math.max(availablePerDay, maxAllocated, 1);

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="font-heading text-xl">Weekly Overview</CardTitle>
        <CardDescription>Planned vs Available capacity</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between h-32 pt-4">
          {dayData.map((d) => {
            const availPct = (availablePerDay / scaleMax) * 100;
            const allocPct = (d.allocated / scaleMax) * 100;
            return (
              <div
                key={d.dateStr}
                className="flex flex-col items-center gap-2 flex-1"
              >
                <div className="relative w-full flex justify-center h-24 gap-1 items-end pb-1">
                  <div
                    className="w-3 bg-secondary rounded-t-sm"
                    style={{ height: `${availPct}%` }}
                  />
                  <div
                    className="w-3 bg-primary rounded-t-sm"
                    style={{ height: `${allocPct}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">
                  {getWeekdayLabel(d.dateStr)}
                </span>
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border/50">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="w-3 h-3 bg-secondary rounded-sm" /> Available
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="w-3 h-3 bg-primary rounded-sm" /> Allocated
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

async function TodayFocusCard() {
  await connection();
  const user = await getCurrentUser();
  if (!user) return null;

  const [allTasks, projects] = await Promise.all([
    prisma.task.findMany({
      where: { userId: user.id },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.project.findMany({
      where: { userId: user.id },
      select: { id: true, name: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const sorted = [...allTasks].sort((a, b) => {
    const aDone = a.status === "DONE" ? 1 : 0;
    const bDone = b.status === "DONE" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
  const focusTasks = sorted.slice(0, 4);
  const timeZone = user.profile?.timezone || "Asia/Ho_Chi_Minh";

  return (
    <Card className="shadow-sm flex-1">
      <CardHeader>
        <CardTitle className="font-heading text-xl">Today&apos;s Focus</CardTitle>
        <CardDescription>Your top priorities for the day.</CardDescription>
      </CardHeader>
      <CardContent>
        {focusTasks.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm text-muted-foreground mb-4">
              No tasks yet. Add one to start focusing.
            </p>
            <CreateTaskDialog
              projects={projects}
              variant="dashed"
              label="Add Task"
            />
          </div>
        ) : (
          <div className="space-y-1 -mx-2">
            {focusTasks.map((t) => {
              let subtitle = t.project?.name || "Inbox";
              if (t.startAt && t.endAt) {
                const fmt = (d: Date) =>
                  d.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                    timeZone,
                  });
                subtitle = `${fmt(t.startAt)} - ${fmt(t.endAt)}`;
              }
              return (
                <div
                  key={t.id}
                  className="border-b border-border/50 last:border-0 pb-1"
                >
                  <TaskRow
                    task={{ id: t.id, title: t.title, status: t.status }}
                    subtitle={subtitle}
                  />
                </div>
              );
            })}

            <div className="pt-2">
              <CreateTaskDialog
                projects={projects}
                variant="dashed"
                label="Add Task"
              />
            </div>

            <Link
              href="/tasks"
              className="inline-flex items-center text-xs font-medium text-primary hover:underline pt-2"
            >
              View all tasks
              <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function DashboardOverview() {
  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto w-full pb-10">
      <Suspense
        fallback={
          <div className="h-20 w-full bg-muted animate-pulse rounded-md" />
        }
      >
        <PageHeader />
      </Suspense>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Suspense
          fallback={
            <Card className="shadow-sm h-[118px] animate-pulse bg-muted/50" />
          }
        >
          <TotalCapacityCard />
        </Suspense>

        <Suspense
          fallback={
            <Card className="shadow-sm h-[118px] animate-pulse bg-muted/50" />
          }
        >
          <ActiveGoalsCard />
        </Suspense>

        <Suspense
          fallback={
            <Card className="shadow-sm h-[118px] animate-pulse bg-muted/50" />
          }
        >
          <TasksCompletedCard />
        </Suspense>

        <Suspense
          fallback={
            <Card className="shadow-sm h-[118px] animate-pulse bg-muted/50" />
          }
        >
          <SystemHealthCard />
        </Suspense>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-7 flex flex-col gap-6">
          <Suspense
            fallback={
              <Card className="shadow-sm h-72 animate-pulse bg-muted/50" />
            }
          >
            <GoalProgressCard />
          </Suspense>

          <Suspense
            fallback={
              <Card className="shadow-sm h-72 animate-pulse bg-muted/50" />
            }
          >
            <WeeklyOverviewCard />
          </Suspense>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <Suspense
            fallback={
              <Card className="shadow-sm h-72 animate-pulse bg-muted/50" />
            }
          >
            <TodayFocusCard />
          </Suspense>

          {/* What-if Simulator Entry Point */}
          <Card className="shadow-sm border-primary/20 bg-primary/5 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 text-primary/10">
              <Sparkles className="w-24 h-24" />
            </div>
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  What-if Simulator
                </span>
              </div>
              <h3 className="font-heading text-lg text-foreground mb-2 leading-tight">
                What if you allocate 5 more hours to AI Portfolio this week?
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                See how it impacts your capacity and other goals before
                committing.
              </p>
              <Link
                href="/simulator"
                className={`w-full ${buttonVariants({
                  size: "default",
                })} bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm group`}
              >
                Run Simulation
                <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}