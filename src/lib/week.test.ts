import { describe, it, expect } from "vitest";
import {
  getDateStringInTimeZone,
  addDaysToDateString,
  getWeekStartDateString,
  getWeekDays,
  zonedDateTimeToUtc,
  formatTimeInTimeZone,
  getDayRangeUtc,
  getWeekRangeUtc,
  formatDateLabel,
  getWeekdayLabel,
} from "./week";

describe("addDaysToDateString", () => {
  it("adds positive days", () => {
    expect(addDaysToDateString("2026-12-15", 1)).toBe("2026-12-16");
    expect(addDaysToDateString("2026-12-15", 7)).toBe("2026-12-22");
  });
  it("adds negative days", () => {
    expect(addDaysToDateString("2026-12-15", -1)).toBe("2026-12-14");
    expect(addDaysToDateString("2026-12-15", -15)).toBe("2026-11-30");
  });
  it("crosses month and year boundary", () => {
    expect(addDaysToDateString("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDaysToDateString("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("handles leap year", () => {
    expect(addDaysToDateString("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDaysToDateString("2028-02-28", 2)).toBe("2028-03-01");
  });
});

describe("getWeekStartDateString", () => {
  // 2026-12-15 = Tuesday; 2026-12-14 = Monday; 2026-12-20 = Sunday
  it("weekStart=1, Tue → previous Monday", () => {
    expect(getWeekStartDateString("2026-12-15", 1)).toBe("2026-12-14");
  });
  it("weekStart=1, Mon → same day", () => {
    expect(getWeekStartDateString("2026-12-14", 1)).toBe("2026-12-14");
  });
  it("weekStart=1, Sun → previous Monday", () => {
    expect(getWeekStartDateString("2026-12-20", 1)).toBe("2026-12-14");
  });
  it("weekStart=0, Tue → previous Sunday", () => {
    expect(getWeekStartDateString("2026-12-15", 0)).toBe("2026-12-13");
  });
  it("weekStart=0, Sun → same day", () => {
    expect(getWeekStartDateString("2026-12-20", 0)).toBe("2026-12-20");
  });
});

describe("getWeekDays", () => {
  it("returns 7 consecutive days", () => {
    expect(getWeekDays("2026-12-14")).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ]);
  });
});

describe("getDateStringInTimeZone", () => {
  it("crosses midnight for HCM (UTC+7)", () => {
    expect(
      getDateStringInTimeZone(new Date("2026-12-15T17:00:00Z"), "Asia/Ho_Chi_Minh")
    ).toBe("2026-12-16");
  });
  it("stays same day", () => {
    expect(
      getDateStringInTimeZone(new Date("2026-12-15T03:00:00Z"), "Asia/Ho_Chi_Minh")
    ).toBe("2026-12-15");
  });
  it("works for UTC", () => {
    expect(
      getDateStringInTimeZone(new Date("2026-12-15T23:59:00Z"), "UTC")
    ).toBe("2026-12-15");
  });
  it("works for Los Angeles (UTC-8 in December)", () => {
    expect(
      getDateStringInTimeZone(
        new Date("2026-12-15T03:00:00Z"),
        "America/Los_Angeles"
      )
    ).toBe("2026-12-14");
  });
});

describe("zonedDateTimeToUtc", () => {
  it("HCM 09:00 → UTC 02:00", () => {
    const utc = zonedDateTimeToUtc("2026-12-15", "09:00", "Asia/Ho_Chi_Minh");
    expect(utc.toISOString()).toBe("2026-12-15T02:00:00.000Z");
  });
  it("HCM 00:00 → previous day UTC 17:00", () => {
    const utc = zonedDateTimeToUtc("2026-12-15", "00:00", "Asia/Ho_Chi_Minh");
    expect(utc.toISOString()).toBe("2026-12-14T17:00:00.000Z");
  });
  it("round-trips with formatTimeInTimeZone", () => {
    const utc = zonedDateTimeToUtc("2026-12-15", "14:30", "Asia/Ho_Chi_Minh");
    expect(formatTimeInTimeZone(utc, "Asia/Ho_Chi_Minh")).toBe("14:30");
  });
  it("UTC timezone is a no-op", () => {
    const utc = zonedDateTimeToUtc("2026-12-15", "09:00", "UTC");
    expect(utc.toISOString()).toBe("2026-12-15T09:00:00.000Z");
  });
  it("Los Angeles 09:00 → UTC 17:00", () => {
    const utc = zonedDateTimeToUtc(
      "2026-12-15",
      "09:00",
      "America/Los_Angeles"
    );
    expect(utc.toISOString()).toBe("2026-12-15T17:00:00.000Z");
  });
});

describe("getDayRangeUtc", () => {
  it("returns correct [start, end) for a day in HCM", () => {
    const { start, end } = getDayRangeUtc("2026-12-15", "Asia/Ho_Chi_Minh");
    expect(start.toISOString()).toBe("2026-12-14T17:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-15T17:00:00.000Z");
  });
});

describe("getWeekRangeUtc", () => {
  it("returns 7-day range starting Monday in HCM", () => {
    const { start, end } = getWeekRangeUtc("2026-12-14", "Asia/Ho_Chi_Minh");
    expect(start.toISOString()).toBe("2026-12-13T17:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-20T17:00:00.000Z");
  });
});

describe("formatDateLabel / getWeekdayLabel", () => {
  it("formats date as 'Dec 15'", () => {
    expect(formatDateLabel("2026-12-15")).toBe("Dec 15");
  });
  it("returns uppercase weekday", () => {
    expect(getWeekdayLabel("2026-12-14")).toBe("MON");
    expect(getWeekdayLabel("2026-12-15")).toBe("TUE");
    expect(getWeekdayLabel("2026-12-20")).toBe("SUN");
  });
});