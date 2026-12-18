"use client";

import { useEffect, useState, useTransition } from "react";
import { Target, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { updateGoalProgress, deleteGoal } from "./actions";

export type GoalCardData = {
  id: string;
  title: string;
  description: string | null;
  progress: number;
  status: string;
};

export function GoalCard({ goal }: { goal: GoalCardData }) {
  const [value, setValue] = useState(goal.progress);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [, startTransition] = useTransition();

  // Debounced auto-save: 600ms sau khi người dùng ngừng kéo slider
  useEffect(() => {
    if (value === goal.progress) return;

    const timer = setTimeout(() => {
      startTransition(async () => {
        await updateGoalProgress(goal.id, value);
      });
    }, 600);

    return () => clearTimeout(timer);
  }, [value, goal.id, goal.progress]);

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-heading text-lg leading-tight">
                {goal.title}
              </h3>
              {goal.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {goal.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {goal.status === "COMPLETED" && (
              <Badge
                variant="outline"
                className="bg-success/15 text-success border-success/30"
              >
                Completed
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setConfirmOpen(true)}
              aria-label="Delete goal"
            >
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-mono font-bold">{value}%</span>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
          aria-label={`Progress for ${goal.title}`}
        />

        <div className="flex justify-between text-[10px] text-muted-foreground mt-1 font-mono">
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </div>
      </CardContent>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this goal?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{goal.title}&quot; will be permanently removed. This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteGoal(goal.id)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}