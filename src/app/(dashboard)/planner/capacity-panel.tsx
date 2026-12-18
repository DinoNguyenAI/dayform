"use client";

import { useEffect, useState, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { upsertWeeklyPlan, setGoalAllocation } from "./actions";
import { minutesToHours } from "@/lib/capacity";

export function CapacityPanel({
  weekStartDate,
  availableMinutes,
  allocations,
  goals,
  scheduledMinutes,
}: {
  weekStartDate: string;
  availableMinutes: number;
  allocations: { goalId: string; goalTitle: string; allocatedMinutes: number }[];
  goals: { id: string; title: string }[];
  scheduledMinutes: number;
}) {
  const [avail, setAvail] = useState(minutesToHours(availableMinutes));
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Đồng bộ lại khi props thay đổi sau revalidate
  useEffect(() => {
    setAvail(minutesToHours(availableMinutes));
  }, [availableMinutes]);

  const plannedTotal = allocations.reduce((s, a) => s + a.allocatedMinutes, 0);
  const remaining = availableMinutes - plannedTotal;
  const utilization =
    availableMinutes > 0
      ? Math.round((plannedTotal / availableMinutes) * 100)
      : 0;
  const status =
    utilization > 100
      ? "OVERLOADED"
      : utilization < 50
      ? "UNDERUTILIZED"
      : "BALANCED";

  function saveAvailable() {
    setError(null);
    startTransition(async () => {
      const res = await upsertWeeklyPlan(weekStartDate, avail);
      if (res && "error" in res && res.error) setError(res.error);
    });
  }

  function saveGoal(goalId: string, value: string) {
    const hours = Number(value);
    if (!Number.isFinite(hours)) return;
    setError(null);
    startTransition(async () => {
      const res = await setGoalAllocation(goalId, weekStartDate, hours);
      if (res && "error" in res && res.error) setError(res.error);
    });
  }

  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="font-heading text-xl">
          Capacity &amp; Allocations
        </CardTitle>
        <CardDescription>
          Set available time and planned allocation per goal for this week.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Available hours */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="available-hours">Available hours this week</Label>
            <Input
              id="available-hours"
              type="number"
              step="0.5"
              min="0"
              max="168"
              value={avail}
              onChange={(e) => setAvail(Number(e.target.value))}
              className="w-32"
            />
          </div>
          <Button onClick={saveAvailable} disabled={pending} size="sm">
            Save
          </Button>

          <div className="ml-auto text-right">
            <p className="text-xs text-muted-foreground">Actual scheduled</p>
            <p className="font-mono font-bold text-lg leading-none">
              {minutesToHours(scheduledMinutes)}h
            </p>
          </div>
        </div>

        {/* Planned allocation per goal */}
        {goals.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">
              Planned allocation per goal
            </p>
            <div className="space-y-2">
              {goals.map((g) => {
                const alloc = allocations.find((a) => a.goalId === g.id);
                const hours = alloc ? minutesToHours(alloc.allocatedMinutes) : 0;
                return (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                  >
                    <span className="text-sm font-medium truncate">
                      {g.title}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <Input
                        key={`${g.id}-${hours}`}
                        type="number"
                        step="0.5"
                        min="0"
                        max="168"
                        defaultValue={hours}
                        onBlur={(e) => saveGoal(g.id, e.target.value)}
                        className="w-24"
                        aria-label={`Planned hours for ${g.title}`}
                      />
                      <span className="text-xs text-muted-foreground">h</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border/50">
          <div className="text-sm">
            Planned:{" "}
            <span className="font-mono font-bold">
              {minutesToHours(plannedTotal)}h
            </span>{" "}
            / Available:{" "}
            <span className="font-mono">
              {minutesToHours(availableMinutes)}h
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-mono">
              Remaining {minutesToHours(remaining)}h · {utilization}%
            </span>
            <Badge
              variant="outline"
              className={
                status === "OVERLOADED"
                  ? "bg-destructive/10 text-destructive border-destructive/30"
                  : status === "UNDERUTILIZED"
                  ? "bg-warning/10 text-warning border-warning/30"
                  : "bg-success/15 text-success border-success/30"
              }
            >
              {status}
            </Badge>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}