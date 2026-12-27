import type { AppointmentDay, TimeSlot } from "@/components/appointment-picker/types"

/**
 * Fictional clinic book. Names and openings are invented; dates roll forward
 * from today so the live demo never shows a past week.
 * There is no real clinic, clinician, or patient behind this data.
 */

type Rows = Array<[minutes: number, available: boolean]>

function at(hour: number, minute: number): number {
  return hour * 60 + minute
}

function toSlots(date: string, rows: Rows): TimeSlot[] {
  return rows.map(([minutes, available]) => ({
    id: `${date}-${minutes}`,
    minutes,
    available,
  }))
}

/**
 * One pattern per clinic day, in order. The third day is fully booked so the
 * demo always shows that state. Dates are filled in by `buildSchedule`.
 */
const dayPatterns: Rows[] = [
  [
    [at(8, 30), true],
    [at(9, 0), false],
    [at(9, 30), true],
    [at(10, 0), true],
    [at(10, 30), false],
    [at(11, 0), true],
    [at(11, 30), false],
    [at(13, 30), true],
    [at(14, 0), false],
    [at(14, 30), true],
    [at(15, 0), false],
    [at(15, 30), false],
    [at(16, 0), true],
  ],
  [
    [at(9, 0), true],
    [at(9, 30), false],
    [at(10, 0), true],
    [at(10, 30), true],
    [at(11, 0), false],
    [at(14, 0), true],
    [at(14, 30), false],
    [at(15, 0), true],
  ],
  [],
  [
    [at(9, 0), true],
    [at(9, 30), true],
    [at(10, 0), false],
    [at(10, 30), true],
  ],
  [
    [at(8, 30), false],
    [at(9, 0), true],
    [at(9, 30), true],
    [at(10, 0), true],
    [at(11, 0), false],
    [at(11, 30), true],
    [at(13, 0), true],
    [at(13, 30), false],
    [at(14, 0), true],
  ],
  [
    [at(10, 0), true],
    [at(10, 30), true],
    [at(11, 0), false],
    [at(15, 0), true],
    [at(15, 30), true],
  ],
]

export type DemoSchedule = Array<{ date: string; slots: TimeSlot[] }>

/** Today's calendar date (YYYY-MM-DD) in the given IANA time zone. */
export function todayIn(timeZone: string, now: number): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(now))
}

function addDays(iso: string, count: number): Date {
  const [year, month, day] = iso.split("-").map(Number)
  return new Date(Date.UTC(year, (month ?? 1) - 1, (day ?? 1) + count))
}

/** Open clinic days in one demo week. The clinic is closed on Sunday. */
export const CLINIC_DAYS_PER_WEEK = dayPatterns.length

/** How many weeks the preview offers, starting with the week after today. */
export const PREVIEW_WEEKS = 4

/**
 * The clinic's next open days after `today`, Monday to Saturday (the clinic is
 * closed on Sunday), each filled with the next pattern. The live demo always
 * starts tomorrow, so it never shows a week that has already passed.
 *
 * `weeks` repeats that six-day book. Each later week uses the same patterns,
 * so the third day of every week stays fully booked.
 */
export function buildSchedule(today: string, weeks = 1): DemoSchedule {
  const schedule: DemoSchedule = []
  const total = Math.max(0, weeks) * CLINIC_DAYS_PER_WEEK
  for (let offset = 1; schedule.length < total; offset += 1) {
    const day = addDays(today, offset)
    if (day.getUTCDay() === 0) continue
    const date = day.toISOString().slice(0, 10)
    schedule.push({
      date,
      slots: toSlots(date, dayPatterns[schedule.length % CLINIC_DAYS_PER_WEEK]),
    })
  }
  return schedule
}

export function toBookableDays(schedule: DemoSchedule): AppointmentDay[] {
  return schedule.map((day) => ({
    date: day.date,
    openings: day.slots.filter((slot) => slot.available).length,
  }))
}

export function slotsFor(schedule: DemoSchedule, date: string): TimeSlot[] {
  return schedule.find((day) => day.date === date)?.slots ?? []
}

export const previewVisit = {
  clinicName: "Linden & Howe",
  clinicianName: "Dr. Maren Cho",
  visitLabel: "New patient visit",
  durationMinutes: 30,
  patientName: "Avery Quinn",
  timeZone: "Europe/Berlin",
}
