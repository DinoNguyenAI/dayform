import { describe, it, expect } from "vitest";
import {
  mergeIntervals,
  calculateAllocatedMinutes,
  calculateUtilization,
  calculateRemainingMinutes,
  getCapacityStatus,
  clipIntervalToRange,
  calculateCapacitySummary,
  minutesToHours,
  hoursToMinutes,
  simulateWhatIf,
  type TimeInterval,
} from "./capacity";

const d = (iso: string) => new Date(iso);
const iv = (s: string, e: string): TimeInterval => ({ start: d(s), end: d(e) });

describe("mergeIntervals", () => {
  it("returns empty for empty input", () => {
    expect(mergeIntervals([])).toEqual([]);
  });

  it("returns single interval unchanged", () => {
    const i = iv("2026-12-15T09:00:00Z", "2026-12-15T11:00:00Z");
    const res = mergeIntervals([i]);
    expect(res).toHaveLength(1);
    expect(res[0].start.getTime()).toBe(i.start.getTime());
    expect(res[0].end.getTime()).toBe(i.end.getTime());
  });

  it("merges overlapping intervals", () => {
    const res = mergeIntervals([
      iv("2026-12-15T09:00:00Z", "2026-12-15T11:00:00Z"),
      iv("2026-12-15T10:00:00Z", "2026-12-15T12:00:00Z"),
    ]);
    expect(res).toHaveLength(1);
    expect(res[0].start.getTime()).toBe(d("2026-12-15T09:00:00Z").getTime());
    expect(res[0].end.getTime()).toBe(d("2026-12-15T12:00:00Z").getTime());
  });

  it("merges touching (adjacent) intervals", () => {
    const res = mergeIntervals([
      iv("2026-12-15T09:00:00Z", "2026-12-15T10:00:00Z"),
      iv("2026-12-15T10:00:00Z", "2026-12-15T11:00:00Z"),
    ]);
    expect(res).toHaveLength(1);
    expect(res[0].end.getTime()).toBe(d("2026-12-15T11:00:00Z").getTime());
  });

  it("merges nested intervals", () => {
    const res = mergeIntervals([
      iv("2026-12-15T09:00:00Z", "2026-12-15T13:00:00Z"),
      iv("2026-12-15T10:00:00Z", "2026-12-15T11:00:00Z"),
    ]);
    expect(res).toHaveLength(1);
    expect(res[0].end.getTime()).toBe(d("2026-12-15T13:00:00Z").getTime());
  });

  it("keeps disjoint intervals separate", () => {
    const res = mergeIntervals([
      iv("2026-12-15T09:00:00Z", "2026-12-15T10:00:00Z"),
      iv("2026-12-15T14:00:00Z", "2026-12-15T15:00:00Z"),
    ]);
    expect(res).toHaveLength(2);
  });

  it("sorts intervals before merging", () => {
    const res = mergeIntervals([
      iv("2026-12-15T14:00:00Z", "2026-12-15T15:00:00Z"),
      iv("2026-12-15T09:00:00Z", "2026-12-15T10:00:00Z"),
    ]);
    expect(res).toHaveLength(2);
    expect(res[0].start.getTime()).toBeLessThan(res[1].start.getTime());
  });

  it("filters out invalid (end <= start) intervals", () => {
    const res = mergeIntervals([
      iv("2026-12-15T09:00:00Z", "2026-12-15T09:00:00Z"),
      iv("2026-12-15T10:00:00Z", "2026-12-15T09:00:00Z"),
      iv("2026-12-15T11:00:00Z", "2026-12-15T12:00:00Z"),
    ]);
    expect(res).toHaveLength(1);
    expect(res[0].start.getTime()).toBe(d("2026-12-15T11:00:00Z").getTime());
  });

  it("handles chain of overlapping intervals", () => {
    const res = mergeIntervals([
      iv("2026-12-15T09:00:00Z", "2026-12-15T10:00:00Z"),
      iv("2026-12-15T09:30:00Z", "2026-12-15T11:00:00Z"),
      iv("2026-12-15T10:30:00Z", "2026-12-15T12:00:00Z"),
    ]);
    expect(res).toHaveLength(1);
    expect(res[0].start.getTime()).toBe(d("2026-12-15T09:00:00Z").getTime());
    expect(res[0].end.getTime()).toBe(d("2026-12-15T12:00:00Z").getTime());
  });
});

describe("calculateAllocatedMinutes", () => {
  it("returns 0 for empty", () => {
    expect(calculateAllocatedMinutes([])).toBe(0);
  });

  it("sums non-overlapping intervals", () => {
    expect(
      calculateAllocatedMinutes([
        iv("2026-12-15T09:00:00Z", "2026-12-15T10:00:00Z"),
        iv("2026-12-15T14:00:00Z", "2026-12-15T15:00:00Z"),
      ])
    ).toBe(120);
  });

  it("does not double-count overlapping intervals", () => {
    expect(
      calculateAllocatedMinutes([
        iv("2026-12-15T09:00:00Z", "2026-12-15T11:00:00Z"),
        iv("2026-12-15T10:00:00Z", "2026-12-15T12:00:00Z"),
      ])
    ).toBe(180);
  });
});

describe("calculateUtilization", () => {
  it("computes percentage normally", () => {
    expect(calculateUtilization(1200, 2400)).toBe(50);
  });

  it("rounds to nearest integer", () => {
    expect(calculateUtilization(1000, 3000)).toBe(33);
  });

  it("handles zero available with zero allocated", () => {
    expect(calculateUtilization(0, 0)).toBe(0);
  });

  it("handles zero available with allocated > 0", () => {
    expect(calculateUtilization(60, 0)).toBe(100);
  });

  it("can exceed 100%", () => {
    expect(calculateUtilization(3000, 2400)).toBe(125);
  });
});

describe("calculateRemainingMinutes", () => {
  it("positive when under capacity", () => {
    expect(calculateRemainingMinutes(1200, 2400)).toBe(1200);
  });
  it("negative when over capacity", () => {
    expect(calculateRemainingMinutes(3000, 2400)).toBe(-600);
  });
  it("zero at exact capacity", () => {
    expect(calculateRemainingMinutes(2400, 2400)).toBe(0);
  });
});

describe("getCapacityStatus", () => {
  it("UNDERUTILIZED below 50%", () => {
    expect(getCapacityStatus(0)).toBe("UNDERUTILIZED");
    expect(getCapacityStatus(49)).toBe("UNDERUTILIZED");
  });
  it("BALANCED between 50% and 100% inclusive", () => {
    expect(getCapacityStatus(50)).toBe("BALANCED");
    expect(getCapacityStatus(75)).toBe("BALANCED");
    expect(getCapacityStatus(100)).toBe("BALANCED");
  });
  it("OVERLOADED above 100%", () => {
    expect(getCapacityStatus(101)).toBe("OVERLOADED");
    expect(getCapacityStatus(150)).toBe("OVERLOADED");
  });
});

describe("clipIntervalToRange", () => {
  it("returns full interval when inside range", () => {
    const res = clipIntervalToRange(
      iv("2026-12-15T09:00:00Z", "2026-12-15T11:00:00Z"),
      d("2026-12-15T00:00:00Z"),
      d("2026-12-16T00:00:00Z")
    );
    expect(res).not.toBeNull();
    expect(res!.start.getTime()).toBe(d("2026-12-15T09:00:00Z").getTime());
    expect(res!.end.getTime()).toBe(d("2026-12-15T11:00:00Z").getTime());
  });

  it("returns null when completely outside", () => {
    const res = clipIntervalToRange(
      iv("2026-12-10T09:00:00Z", "2026-12-10T11:00:00Z"),
      d("2026-12-15T00:00:00Z"),
      d("2026-12-16T00:00:00Z")
    );
    expect(res).toBeNull();
  });

  it("clips at start boundary", () => {
    const res = clipIntervalToRange(
      iv("2026-12-14T22:00:00Z", "2026-12-15T02:00:00Z"),
      d("2026-12-15T00:00:00Z"),
      d("2026-12-16T00:00:00Z")
    );
    expect(res!.start.getTime()).toBe(d("2026-12-15T00:00:00Z").getTime());
    expect(res!.end.getTime()).toBe(d("2026-12-15T02:00:00Z").getTime());
  });

  it("clips at end boundary", () => {
    const res = clipIntervalToRange(
      iv("2026-12-15T22:00:00Z", "2026-12-16T02:00:00Z"),
      d("2026-12-15T00:00:00Z"),
      d("2026-12-16T00:00:00Z")
    );
    expect(res!.start.getTime()).toBe(d("2026-12-15T22:00:00Z").getTime());
    expect(res!.end.getTime()).toBe(d("2026-12-16T00:00:00Z").getTime());
  });
});

describe("calculateCapacitySummary", () => {
  it("returns full summary for balanced case", () => {
    expect(calculateCapacitySummary(1200, 2400)).toEqual({
      allocatedMinutes: 1200,
      availableMinutes: 2400,
      remainingMinutes: 1200,
      utilizationPct: 50,
      status: "BALANCED",
    });
  });

  it("handles overload", () => {
    const s = calculateCapacitySummary(3000, 2400);
    expect(s.status).toBe("OVERLOADED");
    expect(s.remainingMinutes).toBe(-600);
    expect(s.utilizationPct).toBe(125);
  });
});

describe("minutesToHours / hoursToMinutes", () => {
  it("minutes → hours (1 decimal)", () => {
    expect(minutesToHours(90)).toBe(1.5);
    expect(minutesToHours(120)).toBe(2);
    expect(minutesToHours(45)).toBe(0.8);
  });
  it("hours → minutes", () => {
    expect(hoursToMinutes(1.5)).toBe(90);
    expect(hoursToMinutes(2)).toBe(120);
    expect(hoursToMinutes(0.25)).toBe(15);
  });
});

describe("simulateWhatIf", () => {
  const g1 = { goalId: "g1", goalTitle: "SaaS MVP", allocatedMinutes: 1200 };
  const g2 = { goalId: "g2", goalTitle: "Reading", allocatedMinutes: 600 };

  it("zero delta when hypothetical === baseline", () => {
    const r = simulateWhatIf(
      { availableMinutes: 2400, allocations: [g1, g2] },
      { availableMinutes: 2400, allocations: [g1, g2] }
    );
    expect(r.delta.plannedMinutes).toBe(0);
    expect(r.delta.availableMinutes).toBe(0);
    expect(r.delta.utilizationPct).toBe(0);
    expect(r.delta.statusChanged).toBe(false);
  });

  it("per-goal delta when one goal changes", () => {
    const r = simulateWhatIf(
      { availableMinutes: 2400, allocations: [g1, g2] },
      { availableMinutes: 2400, allocations: [g1, { ...g2, allocatedMinutes: 900 }] }
    );
    expect(r.delta.plannedMinutes).toBe(300);
    expect(r.hypothetical.plannedMinutes).toBe(2100);
    expect(r.delta.perGoal.find((g) => g.goalId === "g2")?.deltaMinutes).toBe(300);
    expect(r.delta.perGoal.find((g) => g.goalId === "g1")?.deltaMinutes).toBe(0);
  });

  it("detects status change BALANCED → OVERLOADED", () => {
    const r = simulateWhatIf(
      { availableMinutes: 2400, allocations: [g1, g2] },
      {
        availableMinutes: 2400,
        allocations: [
          { ...g1, allocatedMinutes: 1900 },
          { ...g2, allocatedMinutes: 600 },
        ],
      }
    );
    expect(r.baseline.status).toBe("BALANCED");
    expect(r.hypothetical.status).toBe("OVERLOADED");
    expect(r.delta.statusChanged).toBe(true);
  });

  it("handles new goal added in hypothetical", () => {
    const g3 = { goalId: "g3", goalTitle: "New", allocatedMinutes: 300 };
    const r = simulateWhatIf(
      { availableMinutes: 2400, allocations: [g1] },
      { availableMinutes: 2400, allocations: [g1, g3] }
    );
    expect(r.delta.plannedMinutes).toBe(300);
    const d3 = r.delta.perGoal.find((g) => g.goalId === "g3");
    expect(d3?.baselineMinutes).toBe(0);
    expect(d3?.hypotheticalMinutes).toBe(300);
    expect(d3?.deltaMinutes).toBe(300);
  });

  it("handles goal removed in hypothetical", () => {
    const r = simulateWhatIf(
      { availableMinutes: 2400, allocations: [g1, g2] },
      { availableMinutes: 2400, allocations: [g1] }
    );
    expect(r.delta.plannedMinutes).toBe(-600);
    const d2 = r.delta.perGoal.find((g) => g.goalId === "g2");
    expect(d2?.hypotheticalMinutes).toBe(0);
    expect(d2?.deltaMinutes).toBe(-600);
  });
});