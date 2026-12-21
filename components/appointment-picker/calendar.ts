export type CalendarVisit = {
  date: string
  minutes: number
  durationMinutes: number
  clinicName: string
  clinicianName: string
  visitLabel: string
  patientName: string
  timeZone: string
}

function pad(value: number, size = 2): string {
  return value.toString().padStart(size, "0")
}

function icsUtc(instant: Date): string {
  return `${instant.getUTCFullYear()}${pad(instant.getUTCMonth() + 1)}${pad(instant.getUTCDate())}T${pad(instant.getUTCHours())}${pad(instant.getUTCMinutes())}${pad(instant.getUTCSeconds())}Z`
}

function icsEscape(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll(";", "\\;").replaceAll(",", "\\,").replaceAll("\n", "\\n")
}

function addDays(iso: string, count: number): string {
  const [year, month, day] = iso.split("-").map(Number)
  const next = new Date(Date.UTC(year, (month ?? 1) - 1, (day ?? 1) + count))
  return next.toISOString().slice(0, 10)
}

function zoneOffsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant))
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value)
  const hour = read("hour") === 24 ? 0 : read("hour")
  const asUtc = Date.UTC(read("year"), read("month") - 1, read("day"), hour, read("minute"), read("second"))
  return asUtc - instant
}

/** Instant for a clinic-local date and minutes-from-midnight. */
export function zonedLocalToUtc(iso: string, minutes: number, timeZone: string): Date {
  const dayOffset = Math.floor(minutes / (24 * 60))
  const clock = ((minutes % (24 * 60)) + 24 * 60) % (24 * 60)
  const date = dayOffset === 0 ? iso : addDays(iso, dayOffset)
  const [year, month, day] = date.split("-").map(Number)
  const hour = Math.floor(clock / 60)
  const minute = clock % 60
  const utcGuess = Date.UTC(year, (month ?? 1) - 1, day ?? 1, hour, minute, 0)
  const first = utcGuess - zoneOffsetMs(utcGuess, timeZone)
  return new Date(utcGuess - zoneOffsetMs(first, timeZone))
}

export function calendarFileName(visit: Pick<CalendarVisit, "date" | "minutes">): string {
  const hour = pad(Math.floor(visit.minutes / 60))
  const minute = pad(visit.minutes % 60)
  return `visit-${visit.date}-${hour}${minute}.ics`
}

/** A calendar file for one confirmed visit. Times are stored in UTC. */
export function visitCalendar(visit: CalendarVisit, now = new Date()): string {
  const start = zonedLocalToUtc(visit.date, visit.minutes, visit.timeZone)
  const end = zonedLocalToUtc(visit.date, visit.minutes + visit.durationMinutes, visit.timeZone)
  const summary = `${visit.visitLabel} · ${visit.clinicName}`
  const description = `With ${visit.clinicianName}. For ${visit.patientName}. Fictional preview visit.`
  const uid = `${visit.date}-${visit.minutes}@healthcare-ui.pages.dev`

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//healthcare-ui//AppointmentPicker//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${icsUtc(now)}`,
    `DTSTART:${icsUtc(start)}`,
    `DTEND:${icsUtc(end)}`,
    `SUMMARY:${icsEscape(summary)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    `LOCATION:${icsEscape(visit.clinicName)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n")
}

export function downloadCalendar(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/calendar;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.rel = "noopener"
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
