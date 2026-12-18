"use client";

import { useTransition, useState } from "react";
import { Check, Flame, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toggleHabitLog, deleteHabit } from "./actions";
import { getWeekdayLabel } from "@/lib/week";

type HabitData = {
  id: string;
  name: string;
  description: string | null;
  completedDates: string[];
  streak: number;
  weekCount: number;
};

export function HabitGrid({
  habits,
  weekDays,
  todayStr,
}: {
  habits: HabitData[];
  weekDays: string[];
  todayStr: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* Header row: day labels */}
      <div className="grid grid-cols-[1fr_repeat(7,minmax(0,1fr))_auto] gap-2 px-3 items-center">
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Habit
        </span>
        {weekDays.map((d) => (
          <span
            key={d}
            className={`text-[10px] font-medium uppercase tracking-wider text-center ${
              d === todayStr ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {getWeekdayLabel(d)}
            <br />
            <span className="font-mono">{d.slice(8, 10)}</span>
          </span>
        ))}
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground w-10 text-right">
          Streak
        </span>
      </div>

      {habits.map((habit) => (
        <HabitRow
          key={habit.id}
          habit={habit}
          weekDays={weekDays}
          todayStr={todayStr}
        />
      ))}
    </div>
  );
}

function HabitRow({
  habit,
  weekDays,
  todayStr,
}: {
  habit: HabitData;
  weekDays: string[];
  todayStr: string;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const completedSet = new Set(habit.completedDates);

  function toggle(date: string) {
    startTransition(async () => {
      await toggleHabitLog(habit.id, date);
    });
  }

  return (
    <Card className="shadow-sm">
      <CardContent className="p-3">
        <div className="grid grid-cols-[1fr_repeat(7,minmax(0,1fr))_auto] gap-2 items-center">
          {/* Habit info */}
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{habit.name}</p>
            {habit.description && (
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {habit.description}
              </p>
            )}
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {habit.weekCount}/7 this week
            </p>
          </div>

          {/* 7 day checkboxes */}
          {weekDays.map((date) => {
            const checked = completedSet.has(date);
            const isToday = date === todayStr;
            return (
              <button
                key={date}
                type="button"
                onClick={() => toggle(date)}
                disabled={pending}
                aria-label={`Toggle ${habit.name} on ${date}`}
                aria-pressed={checked}
                className={`
                  mx-auto flex size-8 items-center justify-center rounded-lg border transition-all
                  ${checked
                    ? "bg-primary text-primary-foreground border-primary shadow-sm"
                    : "bg-background border-border hover:border-primary/50 hover:bg-primary/5"
                  }
                  ${isToday && !checked ? "ring-1 ring-primary/30" : ""}
                  disabled:opacity-50
                `}
              >
                {checked && <Check className="h-4 w-4" />}
              </button>
            );
          })}

          {/* Streak + delete */}
          <div className="flex items-center justify-end gap-1 w-16">
            {habit.streak > 0 && (
              <span className="flex items-center gap-0.5 text-xs font-mono font-semibold text-primary">
                <Flame className="h-3 w-3" />
                {habit.streak}
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setConfirmOpen(true)}
              disabled={pending}
              aria-label="Delete habit"
            >
              <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          </div>
        </div>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this habit?</AlertDialogTitle>
              <AlertDialogDescription>
                &quot;{habit.name}&quot; and all its logs will be permanently removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  startTransition(async () => {
                    await deleteHabit(habit.id);
                    setConfirmOpen(false);
                  })
                }
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}