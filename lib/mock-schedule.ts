import type { AppointmentDay, TimeSlot } from "@/components/appointment-picker/types"

/**
 * Fictional clinic book. Names, dates, and openings are invented.
 * There is no real clinic, clinician, or patient behind this data.
 */

type DayDraft = {
  date: string
  rows: Array<[minutes: number, available: boolean]>
}

function at(hour: number, minute: number): number {
  return hour * 60 + minute
}

function toSlots(date: string, rows: DayDraft["rows"]): TimeSlot[] {
  return rows.map(([minutes, available]) => ({
    id: `${date}-${minutes}`,
    minutes,
    available,
  }))
}

const drafts: DayDraft[] = [
  {
    date: "2026-12-09",
    rows: [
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
  },
  {
    date: "2026-12-10",
    rows: [
      [at(9, 0), true],
      [at(9, 30), false],
      [at(10, 0), true],
      [at(10, 30), true],
      [at(11, 0), false],
      [at(14, 0), true],
      [at(14, 30), false],
      [at(15, 0), true],
    ],
  },
  {
    date: "2026-12-11",
    rows: [],
  },
  {
    date: "2026-12-12",
    rows: [
      [at(9, 0), true],
      [at(9, 30), true],
      [at(10, 0), false],
      [at(10, 30), true],
    ],
  },
  {
    date: "2026-12-14",
    rows: [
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
  },
  {
    date: "2026-12-15",
    rows: [
      [at(10, 0), true],
      [at(10, 30), true],
      [at(11, 0), false],
      [at(15, 0), true],
      [at(15, 30), true],
    ],
  },
]

export const schedule: Array<{ date: string; slots: TimeSlot[] }> = drafts.map((day) => ({
  date: day.date,
  slots: toSlots(day.date, day.rows),
}))

export const bookableDays: AppointmentDay[] = schedule.map((day) => ({
  date: day.date,
  openings: day.slots.filter((slot) => slot.available).length,
}))

export function slotsFor(date: string): TimeSlot[] {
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
