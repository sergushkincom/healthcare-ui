import type { AppointmentDay } from "./types"

const longDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
})

const weekdayLong = new Intl.DateTimeFormat("en-GB", { weekday: "long" })
const weekdayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short" })
const dayOfMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric" })
const dayAndMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" })

export function dateFromISO(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(year, (month ?? 1) - 1, day ?? 1)
}

export function formatLongDate(iso: string): string {
  return longDate.format(dateFromISO(iso))
}

export function formatWeekdayLong(iso: string): string {
  return weekdayLong.format(dateFromISO(iso))
}

export function formatWeekdayShort(iso: string): string {
  return weekdayShort.format(dateFromISO(iso))
}

export function formatDayOfMonth(iso: string): string {
  return dayOfMonth.format(dateFromISO(iso))
}

/** Compact range for the days on screen, e.g. "9–15 December" or "30 December – 5 January". */
export function formatWeekRange(dates: string[]): string {
  if (dates.length === 0) return ""
  const first = dates[0]
  const last = dates[dates.length - 1]
  if (!first || !last) return ""
  if (first === last) return dayAndMonth.format(dateFromISO(first))
  const start = dateFromISO(first)
  const end = dateFromISO(last)
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()}–${dayAndMonth.format(end)}`
  }
  return `${dayAndMonth.format(start)} – ${dayAndMonth.format(end)}`
}

export function formatClock(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  const hour = hours % 12 === 0 ? 12 : hours % 12
  return `${hour}:${mins.toString().padStart(2, "0")}`
}

export function formatPeriod(minutes: number): "am" | "pm" {
  return minutes >= 12 * 60 ? "pm" : "am"
}

export function formatTime(minutes: number): string {
  return `${formatClock(minutes)} ${formatPeriod(minutes)}`
}

export function formatRange(startMinutes: number, durationMinutes: number): string {
  const end = startMinutes + durationMinutes
  const startPeriod = formatPeriod(startMinutes)
  const endPeriod = formatPeriod(end)
  if (startPeriod === endPeriod) {
    return `${formatClock(startMinutes)}–${formatClock(end)} ${startPeriod}`
  }
  return `${formatTime(startMinutes)}–${formatTime(end)}`
}

export function dayPart(minutes: number): "Morning" | "Afternoon" {
  return minutes < 12 * 60 ? "Morning" : "Afternoon"
}

export function nextOpenDay(days: AppointmentDay[], date: string): AppointmentDay | null {
  const index = days.findIndex((day) => day.date === date)
  const rest = index === -1 ? days : days.slice(index + 1)
  return rest.find((day) => day.openings > 0) ?? null
}

export function openingsLabel(count: number): string {
  if (count === 1) return "1 opening"
  return `${count} openings`
}

/**
 * Names the clinic's time zone for a given day, e.g. "Central European Time (Berlin)".
 * The day matters: the generic name stays the same across daylight saving,
 * but the GMT offset fallback (for zones without a name) does not.
 */
export function formatTimeZone(timeZone: string, iso: string): string {
  const [year, month, day] = iso.split("-").map(Number)
  const noon = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1, 12))
  const name =
    new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "longGeneric" })
      .formatToParts(noon)
      .find((part) => part.type === "timeZoneName")?.value ?? timeZone
  const city = timeZone.split("/").pop()?.replaceAll("_", " ")
  return city && city !== timeZone && !name.includes(city) ? `${name} (${city})` : name
}
