/**
 * Lấy ngày dạng YYYY-MM-DD theo IANA timezone.
 */
export function getDateStringInTimeZone(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "01";

  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Trả về ngày đầu tuần (YYYY-MM-DD) dựa trên weekStart (0 = CN, 1 = T2).
 */
export function getWeekStartDateString(
  dateStr: string,
  weekStart: number
): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0 = Sun ... 6 = Sat
  const diff = (day - weekStart + 7) % 7;
  return addDaysToDateString(dateStr, -diff);
}

export function getWeekDays(weekStartDateStr: string): string[] {
  return Array.from({ length: 7 }, (_, i) =>
    addDaysToDateString(weekStartDateStr, i)
  );
}

/**
 * Chuyển đổi một thời điểm giờ địa phương (dateStr + timeStr) trong timezone
 * thành Date UTC. Dùng 2 pass để xử lý an toàn cả DST.
 *
 * Quan trọng: mỗi pass luôn tính `candidate = inputAsUtc - offsetMs` từ
 * giá trị input gốc (không phải từ candidate tích lũy), nếu không sẽ bị
 * trừ offset hai lần — lệch -7h với Asia/Ho_Chi_Minh.
 */
export function zonedDateTimeToUtc(
  dateStr: string,
  timeStr: string,
  timeZone: string
): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);

  const inputAsUtc = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
  let candidate = inputAsUtc;

  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(candidate));

    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value);

    const asIfUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      get("hour"),
      get("minute"),
      get("second")
    );

    const offsetMs = asIfUtc - candidate;
    candidate = inputAsUtc - offsetMs;
  }

  return new Date(candidate);
}

export function formatTimeInTimeZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function getDayRangeUtc(
  dateStr: string,
  timeZone: string
): { start: Date; end: Date } {
  const start = zonedDateTimeToUtc(dateStr, "00:00", timeZone);
  const nextDate = addDaysToDateString(dateStr, 1);
  const end = zonedDateTimeToUtc(nextDate, "00:00", timeZone);
  return { start, end };
}

export function getWeekRangeUtc(
  weekStartDateStr: string,
  timeZone: string
): { start: Date; end: Date } {
  const start = zonedDateTimeToUtc(weekStartDateStr, "00:00", timeZone);
  const nextWeek = addDaysToDateString(weekStartDateStr, 7);
  const end = zonedDateTimeToUtc(nextWeek, "00:00", timeZone);
  return { start, end };
}

export function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function getWeekdayLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .toUpperCase();
}

/**
 * Lấy giờ (0–23) theo IANA timezone.
 */
export function getHourInTimeZone(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === "hour")?.value;
  return hour ? Number(hour) : 0;
}

/**
 * Trả về lời chào theo giờ trong timezone của user:
 *  - 05:00–11:59 → Good morning
 *  - 12:00–17:59 → Good afternoon
 *  - 18:00–21:59 → Good evening
 *  - 22:00–04:59 → Good night
 */
export function getGreeting(date: Date, timeZone: string): string {
  const hour = getHourInTimeZone(date, timeZone);

  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  if (hour >= 18 && hour < 22) return "Good evening";
  return "Good night";
}