"use client";

import { useTransition } from "react";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleTaskStatus, deleteTask } from "./actions";

export function TaskRow({
  task,
  subtitle,
}: {
  task: { id: string; title: string; status: string };
  subtitle?: string;
}) {
  const [pending, startTransition] = useTransition();
  const done = task.status === "DONE";

  return (
    <div className="flex items-center justify-between gap-2 group hover:bg-muted/30 px-2 py-2 rounded-lg transition-colors">
      <button
        type="button"
        onClick={() =>
          startTransition(async () => {
            await toggleTaskStatus(task.id);
          })
        }
        disabled={pending}
        className="flex items-start gap-3 flex-1 text-left disabled:opacity-50"
      >
        {done ? (
          <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        ) : (
          <Circle className="h-5 w-5 text-muted-foreground/40 shrink-0 mt-0.5 group-hover:text-primary transition-colors" />
        )}
        <div className="space-y-1">
          <p
            className={`text-sm font-medium leading-tight ${
              done
                ? "text-muted-foreground line-through decoration-muted-foreground/50"
                : "text-foreground"
            }`}
          >
            {task.title}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      </button>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={() =>
          startTransition(async () => {
            await deleteTask(task.id);
          })
        }
        disabled={pending}
        aria-label="Delete task"
        className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
      >
        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
      </Button>
    </div>
  );
}