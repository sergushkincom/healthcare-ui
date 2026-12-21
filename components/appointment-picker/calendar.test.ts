import { describe, expect, it } from "vitest"
import { calendarFileName, visitCalendar, zonedLocalToUtc } from "./calendar"

const visit = {
  date: "2026-12-09",
  minutes: 8 * 60 + 30,
  durationMinutes: 30,
  clinicName: "Linden & Howe",
  clinicianName: "Dr. Maren Cho",
  visitLabel: "New patient visit",
  patientName: "Avery Quinn",
  timeZone: "Europe/Berlin",
}

describe("visit calendar", () => {
  it("reads a Berlin morning in winter as UTC+1", () => {
    expect(zonedLocalToUtc("2026-12-09", 8 * 60 + 30, "Europe/Berlin").toISOString()).toBe(
      "2026-12-09T07:30:00.000Z",
    )
  })

  it("reads a Berlin morning in summer as UTC+2", () => {
    expect(zonedLocalToUtc("2026-07-01", 8 * 60 + 30, "Europe/Berlin").toISOString()).toBe(
      "2026-07-01T06:30:00.000Z",
    )
  })

  it("writes a valid event for the booked slot", () => {
    const stamp = new Date("2026-12-08T12:00:00.000Z")
    const file = visitCalendar(visit, stamp)

    expect(file.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true)
    expect(file.endsWith("END:VCALENDAR\r\n")).toBe(true)
    expect(file).toContain("VERSION:2.0")
    expect(file).toContain("BEGIN:VEVENT")
    expect(file).toContain("DTSTAMP:20261208T120000Z")
    expect(file).toContain("DTSTART:20261209T073000Z")
    expect(file).toContain("DTEND:20261209T080000Z")
    expect(file).toContain("SUMMARY:New patient visit · Linden & Howe")
    expect(file).toContain("LOCATION:Linden & Howe")
    expect(file).toContain("UID:2026-12-09-510@healthcare-ui.pages.dev")
    expect(file).toContain("END:VEVENT")
  })

  it("names the download after the date and start time", () => {
    expect(calendarFileName(visit)).toBe("visit-2026-12-09-0830.ics")
  })
})
