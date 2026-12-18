export type TimeInterval = {
  start: Date;
  end: Date;
};

export type CapacityStatus = "UNDERUTILIZED" | "BALANCED" | "OVERLOADED";

/**
 * Gộp các khoảng thời gian trùng nhau/chồng nhau.
 * Bỏ qua interval không hợp lệ (end <= start).
 */
export function mergeIntervals(intervals: TimeInterval[]): TimeInterval[] {
  const valid = intervals
    .filter((i) => i.end.getTime() > i.start.getTime())
    .map((i) => ({ start: i.start.getTime(), end: i.end.getTime() }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  if (valid.length === 0) return [];

  const merged: { start: number; end: number }[] = [valid[0]];

  for (let i = 1; i < valid.length; i++) {
    const current = merged[merged.length - 1];
    const next = valid[i];

    if (next.start <= current.end) {
      current.end = Math.max(current.end, next.end);
    } else {
      merged.push(next);
    }
  }

  return merged.map((m) => ({
    start: new Date(m.start),
    end: new Date(m.end),
  }));
}

/**
 * Tính tổng thời gian đã phân bổ (phút), không double-count khoảng trùng.
 */
export function calculateAllocatedMinutes(intervals: TimeInterval[]): number {
  return mergeIntervals(intervals).reduce(
    (sum, i) => sum + Math.round((i.end.getTime() - i.start.getTime()) / 60000),
    0
  );
}

/**
 * Tỷ lệ sử dụng (%). Có thể > 100 nếu over-capacity.
 */
export function calculateUtilization(
  allocatedMinutes: number,
  availableMinutes: number
): number {
  if (availableMinutes <= 0) {
    return allocatedMinutes > 0 ? 100 : 0;
  }
  return Math.round((allocatedMinutes / availableMinutes) * 100);
}

/**
 * Thời gian còn lại (phút). Có thể âm nếu over-capacity.
 */
export function calculateRemainingMinutes(
  allocatedMinutes: number,
  availableMinutes: number
): number {
  return availableMinutes - allocatedMinutes;
}

export function getCapacityStatus(utilizationPct: number): CapacityStatus {
  if (utilizationPct > 100) return "OVERLOADED";
  if (utilizationPct < 50) return "UNDERUTILIZED";
  return "BALANCED";
}

/**
 * Cắt một interval theo phạm vi ngày (dùng để tính allocated time từng ngày).
 */
export function clipIntervalToRange(
  interval: TimeInterval,
  rangeStart: Date,
  rangeEnd: Date
): TimeInterval | null {
  const startMs = Math.max(interval.start.getTime(), rangeStart.getTime());
  const endMs = Math.min(interval.end.getTime(), rangeEnd.getTime());
  if (endMs <= startMs) return null;
  return { start: new Date(startMs), end: new Date(endMs) };
}

export type CapacitySummary = {
  allocatedMinutes: number;
  availableMinutes: number;
  remainingMinutes: number;
  utilizationPct: number;
  status: CapacityStatus;
};

/**
 * Tổng hợp Capacity Engine.
 * - allocatedMinutes: thời gian đã phân bổ (đã merge overlap)
 * - availableMinutes: thời gian khả dụng trong tuần (từ WeeklyPlan)
 */
export function calculateCapacitySummary(
  allocatedMinutes: number,
  availableMinutes: number
): CapacitySummary {
  const utilizationPct = calculateUtilization(allocatedMinutes, availableMinutes);
  return {
    allocatedMinutes,
    availableMinutes,
    remainingMinutes: calculateRemainingMinutes(allocatedMinutes, availableMinutes),
    utilizationPct,
    status: getCapacityStatus(utilizationPct),
  };
}

export function minutesToHours(minutes: number): number {
  return Math.round((minutes / 60) * 10) / 10;
}

export function hoursToMinutes(hours: number): number {
  return Math.round(hours * 60);
}

export type SimulatorAllocation = {
  goalId: string;
  goalTitle: string;
  allocatedMinutes: number;
};

export type SimulatorInput = {
  availableMinutes: number;
  allocations: SimulatorAllocation[];
};

export type SimulatorSummary = {
  availableMinutes: number;
  plannedMinutes: number;
  utilizationPct: number;
  remainingMinutes: number;
  status: CapacityStatus;
};

export type SimulatorResult = {
  baseline: SimulatorSummary;
  hypothetical: SimulatorSummary;
  delta: {
    availableMinutes: number;
    plannedMinutes: number;
    utilizationPct: number;
    remainingMinutes: number;
    statusChanged: boolean;
    perGoal: Array<{
      goalId: string;
      goalTitle: string;
      baselineMinutes: number;
      hypotheticalMinutes: number;
      deltaMinutes: number;
    }>;
  };
};

function toSimulatorSummary(input: SimulatorInput): SimulatorSummary {
  const planned = input.allocations.reduce(
    (s, a) => s + a.allocatedMinutes,
    0
  );
  const summary = calculateCapacitySummary(planned, input.availableMinutes);
  return {
    availableMinutes: input.availableMinutes,
    plannedMinutes: planned,
    utilizationPct: summary.utilizationPct,
    remainingMinutes: summary.remainingMinutes,
    status: summary.status,
  };
}

export function simulateWhatIf(
  baseline: SimulatorInput,
  hypothetical: SimulatorInput
): SimulatorResult {
  const b = toSimulatorSummary(baseline);
  const h = toSimulatorSummary(hypothetical);

  const map = new Map<
    string,
    { goalTitle: string; baselineMinutes: number; hypotheticalMinutes: number }
  >();

  for (const a of baseline.allocations) {
    map.set(a.goalId, {
      goalTitle: a.goalTitle,
      baselineMinutes: a.allocatedMinutes,
      hypotheticalMinutes: 0,
    });
  }
  for (const a of hypothetical.allocations) {
    const cur = map.get(a.goalId);
    if (cur) {
      cur.hypotheticalMinutes = a.allocatedMinutes;
    } else {
      map.set(a.goalId, {
        goalTitle: a.goalTitle,
        baselineMinutes: 0,
        hypotheticalMinutes: a.allocatedMinutes,
      });
    }
  }

  const perGoal = Array.from(map.entries()).map(([goalId, d]) => ({
    goalId,
    goalTitle: d.goalTitle,
    baselineMinutes: d.baselineMinutes,
    hypotheticalMinutes: d.hypotheticalMinutes,
    deltaMinutes: d.hypotheticalMinutes - d.baselineMinutes,
  }));

  return {
    baseline: b,
    hypothetical: h,
    delta: {
      availableMinutes: h.availableMinutes - b.availableMinutes,
      plannedMinutes: h.plannedMinutes - b.plannedMinutes,
      utilizationPct: h.utilizationPct - b.utilizationPct,
      remainingMinutes: h.remainingMinutes - b.remainingMinutes,
      statusChanged: b.status !== h.status,
      perGoal,
    },
  };
}