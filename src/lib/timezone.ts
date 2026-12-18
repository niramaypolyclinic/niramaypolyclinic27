export const CLINIC_TZ = "Asia/Kolkata";

/**
 * Returns today's date string in YYYY-MM-DD in Asia/Kolkata regardless of server TZ.
 */
export function getTodayIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Returns current time in minutes from midnight (0-1439) in Asia/Kolkata.
 */
export function getNowMinutesIST(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: CLINIC_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

/**
 * Returns day of week (0 = Sunday .. 6 = Saturday) for a YYYY-MM-DD date in IST.
 */
export function getDayOfWeekIST(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  // Noon UTC is always the same calendar day in UTC and IST (+05:30)
  const dt = new Date(Date.UTC(year, month - 1, day, 6, 30, 0));
  return dt.getUTCDay();
}

export function addDaysIST(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day + days, 6, 30, 0));
  return dt.toISOString().slice(0, 10);
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function formatMinutesToHHmm(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function formatTime12Hour(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  return `${displayHour}:${String(m).padStart(2, "0")} ${period}`;
}

/**
 * Parses an IST date ("YYYY-MM-DD") and time ("HH:mm") into an exact UTC Date object.
 */
export function parseISTDateTime(dateStr: string, hhmm: string): Date {
  return new Date(`${dateStr}T${hhmm}:00+05:30`);
}

export function hoursUntilSlotIST(
  dateStr: string,
  hhmm: string,
  now: Date = new Date()
): number {
  const slotDate = parseISTDateTime(dateStr, hhmm);
  return (slotDate.getTime() - now.getTime()) / (1000 * 60 * 60);
}
