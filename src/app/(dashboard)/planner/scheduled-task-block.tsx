"use client";

import { useTransition } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScheduleTaskDialog } from "./schedule-task-dialog";
import { unscheduleTask } from "./actions";

export function ScheduledTaskBlock({
  taskId,
  title,
  projectName,
  timeLabel,
  dateStr,
  startTimeStr,
  endTimeStr,
  isDone,
}: {
  taskId: string;
  title: string;
  projectName?: string;
  timeLabel: string;
  dateStr: string;
  startTimeStr: string;
  endTimeStr: string;
  isDone: boolean;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div
      className={`rounded-lg border px-2.5 py-2 text-xs transition-colors ${
        isDone
          ? "bg-muted/40 border-border/60"
          : "bg-primary/5 border-primary/20"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono text-[10px] text-muted-foreground whitespace-nowrap">
          {timeLabel}
        </span>
        <div className="flex items-center gap-0">
          <ScheduleTaskDialog
            taskId={taskId}
            taskTitle={title}
            mode="edit"
            initialDate={dateStr}
            initialStartTime={startTimeStr}
            initialEndTime={endTimeStr}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await unscheduleTask(taskId);
              })
            }
            aria-label="Unschedule task"
          >
            <X className="h-3 w-3 text-muted-foreground" />
          </Button>
        </div>
      </div>
      <p
        className={`font-medium leading-tight mt-0.5 ${
          isDone
            ? "text-muted-foreground line-through decoration-muted-foreground/50"
            : "text-foreground"
        }`}
      >
        {title}
      </p>
      {projectName && (
        <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
          {projectName}
        </p>
      )}
    </div>
  );
}