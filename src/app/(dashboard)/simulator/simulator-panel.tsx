"use client";

import { useMemo, useState, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Sparkles,
  Save,
  RotateCcw,
  Trash2,
  ArrowRight,
} from "lucide-react";
import {
  simulateWhatIf,
  hoursToMinutes,
  minutesToHours,
  type SimulatorAllocation,
  type CapacityStatus,
} from "@/lib/capacity";
import { applyScenario, saveScenario, deleteScenario } from "./actions";

type Baseline = {
  availableMinutes: number;
  allocations: SimulatorAllocation[];
};

type Goal = { id: string; title: string };

type SavedScenario = {
  id: string;
  name: string;
  availableMinutes: number;
  allocations: SimulatorAllocation[];
  createdAt: string;
};

const STATUS_LABEL: Record<CapacityStatus, string> = {
  BALANCED: "Balanced",
  OVERLOADED: "Overloaded",
  UNDERUTILIZED: "Underutilized",
};

function statusBadge(status: CapacityStatus): string {
  if (status === "OVERLOADED")
    return "bg-destructive/10 text-destructive border-destructive/30";
  if (status === "UNDERUTILIZED")
    return "bg-warning/10 text-warning border-warning/30";
  return "bg-success/15 text-success border-success/30";
}

function statusCardBg(status: CapacityStatus): string {
  if (status === "OVERLOADED")
    return "border-destructive/30 bg-destructive/5";
  if (status === "UNDERUTILIZED")
    return "border-warning/30 bg-warning/5";
  return "border-success/30 bg-success/5";
}

function fmtH(minutes: number): string {
  const h = minutesToHours(minutes);
  return Number.isInteger(h) ? `${h}h` : `${h.toFixed(1)}h`;
}

function fmtDelta(minutes: number): string {
  if (minutes === 0) return "0h";
  const h = minutesToHours(Math.abs(minutes));
  const sign = minutes > 0 ? "+" : "-";
  return `${sign}${Number.isInteger(h) ? h : h.toFixed(1)}h`;
}

export function SimulatorPanel({
  weekStartDate,
  baseline,
  goals,
  scheduledMinutes,
  savedScenarios,
}: {
  weekStartDate: string;
  baseline: Baseline;
  goals: Goal[];
  scheduledMinutes: number;
  savedScenarios: SavedScenario[];
}) {
  const initialAvailH = minutesToHours(baseline.availableMinutes);
  const initialAllocH: Record<string, number> = {};
  for (const g of goals) {
    const found = baseline.allocations.find((a) => a.goalId === g.id);
    initialAllocH[g.id] = found ? minutesToHours(found.allocatedMinutes) : 0;
  }

  const [availH, setAvailH] = useState(initialAvailH);
  const [allocH, setAllocH] = useState<Record<string, number>>(initialAllocH);
  const [saveOpen, setSaveOpen] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [scenarioName, setScenarioName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const hypotheticalAllocations: SimulatorAllocation[] = goals.map((g) => ({
    goalId: g.id,
    goalTitle: g.title,
    allocatedMinutes: hoursToMinutes(allocH[g.id] || 0),
  }));

  const result = useMemo(
    () =>
      simulateWhatIf(
        {
          availableMinutes: baseline.availableMinutes,
          allocations: baseline.allocations,
        },
        {
          availableMinutes: hoursToMinutes(availH),
          allocations: hypotheticalAllocations,
        }
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [availH, allocH, baseline, goals]
  );

  const hasChanges =
    Math.abs(availH - initialAvailH) > 0.01 ||
    goals.some(
      (g) => Math.abs((allocH[g.id] || 0) - (initialAllocH[g.id] || 0)) > 0.01
    );

  function resetToBaseline() {
    setAvailH(initialAvailH);
    setAllocH({ ...initialAllocH });
    setError(null);
  }

  function loadScenario(s: SavedScenario) {
    setAvailH(minutesToHours(s.availableMinutes));
    const m: Record<string, number> = {};
    for (const g of goals) {
      const found = s.allocations.find((a) => a.goalId === g.id);
      m[g.id] = found ? minutesToHours(found.allocatedMinutes) : 0;
    }
    setAllocH(m);
    setError(null);
  }

  function handleApply() {
    setError(null);
    startTransition(async () => {
      const res = await applyScenario({
        weekStartDate,
        availableHours: availH,
        allocations: goals.map((g) => ({
          goalId: g.id,
          allocatedHours: allocH[g.id] || 0,
        })),
      });
      if (res && "error" in res && res.error) {
        setError(res.error);
      } else {
        setApplyOpen(false);
      }
    });
  }

  function handleSave() {
    setError(null);
    if (!scenarioName.trim()) {
      setError("Please enter a name");
      return;
    }
    startTransition(async () => {
      const res = await saveScenario({
        name: scenarioName.trim(),
        weekStartDate,
        availableHours: availH,
        allocations: goals.map((g) => ({
          goalId: g.id,
          allocatedHours: allocH[g.id] || 0,
        })),
      });
      if (res && "error" in res && res.error) {
        setError(res.error);
      } else {
        setScenarioName("");
        setSaveOpen(false);
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteScenario(id);
    });
  }

  const b = result.baseline;
  const h = result.hypothetical;
  const d = result.delta;

  return (
    <div className="flex flex-col gap-6">
      {/* Comparison cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Baseline */}
        <Card className={`shadow-sm ${statusCardBg(b.status)}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Baseline (current plan)
              </CardTitle>
              <Badge variant="outline" className={statusBadge(b.status)}>
                {STATUS_LABEL[b.status]}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-mono font-bold">
                {b.utilizationPct}%
              </span>
              <span className="text-xs text-muted-foreground">utilized</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Planned</p>
                <p className="font-mono font-semibold">{fmtH(b.plannedMinutes)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Available</p>
                <p className="font-mono font-semibold">
                  {fmtH(b.availableMinutes)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Remaining</p>
                <p
                  className={`font-mono font-semibold ${
                    b.remainingMinutes < 0 ? "text-destructive" : ""
                  }`}
                >
                  {fmtH(b.remainingMinutes)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hypothetical */}
        <Card className={`shadow-sm ${statusCardBg(h.status)}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Hypothetical (preview)
              </CardTitle>
              <Badge variant="outline" className={statusBadge(h.status)}>
                {STATUS_LABEL[h.status]}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-mono font-bold">
                {h.utilizationPct}%
              </span>
              <span className="text-xs text-muted-foreground">utilized</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Planned</p>
                <p className="font-mono font-semibold">
                  {fmtH(h.plannedMinutes)}
                  {d.plannedMinutes !== 0 && (
                    <span
                      className={`ml-1 text-[10px] ${
                        d.plannedMinutes > 0 ? "text-primary" : "text-success"
                      }`}
                    >
                      {fmtDelta(d.plannedMinutes)}
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Available</p>
                <p className="font-mono font-semibold">
                  {fmtH(h.availableMinutes)}
                  {d.availableMinutes !== 0 && (
                    <span
                      className={`ml-1 text-[10px] ${
                        d.availableMinutes > 0
                          ? "text-success"
                          : "text-destructive"
                      }`}
                    >
                      {fmtDelta(d.availableMinutes)}
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Remaining</p>
                <p
                  className={`font-mono font-semibold ${
                    h.remainingMinutes < 0 ? "text-destructive" : ""
                  }`}
                >
                  {fmtH(h.remainingMinutes)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Adjustments panel */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Adjust the scenario
          </CardTitle>
          <CardDescription>
            Change available hours or per-goal allocations — nothing is applied
            until you confirm.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label htmlFor="sim-avail">Available hours</Label>
              <Input
                id="sim-avail"
                type="number"
                step="0.5"
                min="0"
                max="168"
                value={availH}
                onChange={(e) => setAvailH(Number(e.target.value))}
                className="w-32"
              />
            </div>
            <div className="ml-auto text-right text-xs text-muted-foreground">
              Actual scheduled this week:{" "}
              <span className="font-mono font-semibold">
                {fmtH(scheduledMinutes)}
              </span>
            </div>
          </div>

          {goals.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Per-goal allocation
              </p>
              <div className="space-y-2">
                {goals.map((g) => {
                  const cur = allocH[g.id] || 0;
                  const base = initialAllocH[g.id] || 0;
                  const delta = cur - base;
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{g.title}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          baseline: {base}h
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {delta !== 0 && (
                          <span
                            className={`text-[11px] font-mono ${
                              delta > 0 ? "text-primary" : "text-success"
                            }`}
                          >
                            {delta > 0 ? "+" : ""}
                            {delta}h
                          </span>
                        )}
                        <Input
                          type="number"
                          step="0.5"
                          min="0"
                          max="168"
                          value={cur}
                          onChange={(e) =>
                            setAllocH((prev) => ({
                              ...prev,
                              [g.id]: Number(e.target.value),
                            }))
                          }
                          className="w-24"
                          aria-label={`Hours for ${g.title}`}
                        />
                        <span className="text-xs text-muted-foreground">h</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {hasChanges && (
            <div className="rounded-lg bg-muted/40 border border-border/60 p-3 text-sm space-y-1">
              <div className="flex items-center gap-2 font-medium">
                <Sparkles className="h-4 w-4 text-primary" />
                Scenario impact
              </div>
              <div className="grid gap-1 text-xs text-muted-foreground">
                <span>
                  Planned: {fmtDelta(d.plannedMinutes)} (
                  {fmtH(b.plannedMinutes)} → {fmtH(h.plannedMinutes)})
                </span>
                <span>
                  Utilization: {b.utilizationPct}% → {h.utilizationPct}% (
                  {d.utilizationPct > 0 ? "+" : ""}
                  {d.utilizationPct}%)
                </span>
                {d.statusChanged && (
                  <span className="text-foreground font-medium">
                    Status changes: {STATUS_LABEL[b.status]} →{" "}
                    {STATUS_LABEL[h.status]}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
            <Button
              onClick={() => setApplyOpen(true)}
              disabled={pending || !hasChanges}
              className="group"
            >
              Apply to plan
              <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
            <Button
              variant="outline"
              onClick={() => setSaveOpen(true)}
              disabled={pending || !hasChanges}
            >
              <Save className="h-4 w-4 mr-2" />
              Save scenario
            </Button>
            <Button
              variant="ghost"
              onClick={resetToBaseline}
              disabled={pending || !hasChanges}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>

      {savedScenarios.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="font-heading text-xl">
              Saved scenarios
            </CardTitle>
            <CardDescription>
              Load a saved scenario to preview again, or delete it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {savedScenarios.map((s) => {
                const total = s.allocations.reduce(
                  (a, b) => a + b.allocatedMinutes,
                  0
                );
                const util =
                  s.availableMinutes > 0
                    ? Math.round((total / s.availableMinutes) * 100)
                    : 0;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {fmtH(s.availableMinutes)} available · {fmtH(total)}{" "}
                        planned · {util}%
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadScenario(s)}
                        disabled={pending}
                      >
                        Load
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => handleDelete(s.id)}
                        disabled={pending}
                        aria-label="Delete scenario"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-heading">Save scenario</DialogTitle>
            <DialogDescription>
              Give this scenario a name. You can load it later to compare again.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="scenario-name">Name</Label>
            <Input
              id="scenario-name"
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder="e.g. +5h to AI Portfolio"
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSaveOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={pending}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={applyOpen} onOpenChange={setApplyOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apply this scenario?</AlertDialogTitle>
            <AlertDialogDescription>
              This will replace your current plan for this week with the
              hypothetical values shown. You can always change them back in the
              Planner.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleApply} disabled={pending}>
              Apply
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}