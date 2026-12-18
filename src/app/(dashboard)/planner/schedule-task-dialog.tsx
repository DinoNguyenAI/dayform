"use client";

import { useState } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { scheduleTask } from "./actions";

export function ScheduleTaskDialog({
  taskId,
  taskTitle,
  mode = "schedule",
  initialDate,
  initialStartTime = "09:00",
  initialEndTime = "10:00",
}: {
  taskId: string;
  taskTitle: string;
  mode?: "schedule" | "edit";
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const fd = new FormData(e.currentTarget);
    const date = fd.get("date") as string;
    const startTime = fd.get("startTime") as string;
    const endTime = fd.get("endTime") as string;

    const res = await scheduleTask(taskId, date, startTime, endTime);
    setPending(false);

    if (res && "error" in res && res.error) {
      setError(res.error);
    } else {
      setOpen(false);
    }
  }

  return (
    <>
      {mode === "edit" ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
          aria-label="Edit schedule"
        >
          <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
        >
          <CalendarClock className="h-3.5 w-3.5 mr-1.5" />
          Schedule
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">
              {mode === "edit" ? "Edit schedule" : "Schedule task"}
            </DialogTitle>
            <DialogDescription className="truncate">
              {taskTitle}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="space-y-2">
              <Label htmlFor="schedule-date">Date</Label>
              <Input
                id="schedule-date"
                name="date"
                type="date"
                defaultValue={initialDate}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="schedule-start">Start time</Label>
                <Input
                  id="schedule-start"
                  name="startTime"
                  type="time"
                  defaultValue={initialStartTime}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="schedule-end">End time</Label>
                <Input
                  id="schedule-end"
                  name="endTime"
                  type="time"
                  defaultValue={initialEndTime}
                  required
                />
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={pending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : mode === "edit" ? (
                  "Save"
                ) : (
                  "Schedule"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}