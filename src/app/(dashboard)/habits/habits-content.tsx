import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Repeat, Flame } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { buttonVariants } from "@/components/ui/button";
import {
  getDateStringInTimeZone,
  getWeekStartDateString,
  addDaysToDateString,
  getWeekDays,
  formatDateLabel,
  getWeekdayLabel,
} from "@/lib/week";
import { HabitGrid } from "./habit-grid";
import { CreateHabitDialog } from "./create-habit-dialog";

function computeStreak(dates: Set<string>, todayStr: string): number {
  // Streak: số ngày liên tiếp tính lùi từ hôm nay (hoặc hôm qua nếu hôm nay chưa check)
  let streak = 0;
  let cursor = todayStr;

  // Nếu hôm nay chưa check, bắt đầu đếm từ hôm qua
  if (!dates.has(cursor)) {
    cursor = addDaysToDateString(cursor, -1);
  }

  while (dates.has(cursor)) {
    streak++;
    cursor = addDaysToDateString(cursor, -1);
  }
  return streak;
}

export async function HabitsContent({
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

  const habits = await prisma.habit.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: {
      logs: {
        select: { date: true },
      },
    },
  });

  const habitsWithData = habits.map((h) => {
    const dates = new Set(h.logs.map((l) => l.date));
    return {
      id: h.id,
      name: h.name,
      description: h.description,
      completedDates: Array.from(dates),
      streak: computeStreak(dates, todayStr),
      weekCount: weekDays.filter((d) => dates.has(d)).length,
    };
  });

  const isCurrentWeek =
    weekStartStr === getWeekStartDateString(todayStr, weekStart);

  const prevWeekStr = addDaysToDateString(weekStartStr, -7);
  const nextWeekStr = addDaysToDateString(weekStartStr, 7);

  if (habits.length === 0) {
    return (
      <div className="rounded-xl border-2 border-dashed border-border bg-card/50 p-10 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
          <Repeat className="h-6 w-6" />
        </div>
        <h3 className="font-heading text-xl mb-1">No habits yet</h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
          Add a habit to start tracking small daily wins. Consistency compounds.
        </p>
        <CreateHabitDialog />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Week navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <Link
              href={`/habits?week=${prevWeekStr}`}
              className={buttonVariants({ variant: "outline", size: "icon-sm" })}
              aria-label="Previous week"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link
              href={`/habits?week=${nextWeekStr}`}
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
              {habits.length} habit{habits.length === 1 ? "" : "s"} tracked
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isCurrentWeek && (
            <Link
              href="/habits"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              This week
            </Link>
          )}
          <CreateHabitDialog />
        </div>
      </div>

      {/* Habits grid */}
      <HabitGrid
        habits={habitsWithData}
        weekDays={weekDays}
        todayStr={todayStr}
      />

      {/* Stats */}
      <div className="text-xs text-muted-foreground text-center">
        <Flame className="inline h-3 w-3 mr-1" />
        Streaks count consecutive days ending today (or yesterday if today is not
        yet logged).
      </div>
    </div>
  );
}