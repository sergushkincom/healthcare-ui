import { describe, expect, it } from "vitest"
import { formatLongDate, formatNextAvailable, formatRange, formatTime, formatTimeZone, nextOpenDay } from "./format"

describe("format", () => {
  it("formats a clinic date without shifting the day", () => {
    expect(formatLongDate("2026-12-09")).toBe("Wednesday 9 December")
    expect(formatLongDate("2026-12-11")).toBe("Friday 11 December")
  })

  it("formats times and ranges", () => {
    expect(formatTime(8 * 60 + 30)).toBe("8:30 am")
    expect(formatTime(14 * 60)).toBe("2:00 pm")
    expect(formatTime(12 * 60)).toBe("12:00 pm")
    expect(formatNextAvailable("2026-12-10", 10 * 60 + 30)).toBe("Thu\u00a010:30\u00a0am")
    expect(formatRange(8 * 60 + 30, 30)).toBe("8:30–9:00 am")
    expect(formatRange(11 * 60 + 30, 30)).toBe("11:30 am–12:00 pm")
  })

  it("finds the next day that still has an opening", () => {
    const days = [
      { date: "2026-12-09", openings: 2 },
      { date: "2026-12-11", openings: 0 },
      { date: "2026-12-12", openings: 1 },
    ]
    expect(nextOpenDay(days, "2026-12-11")?.date).toBe("2026-12-12")
    expect(nextOpenDay(days, "2026-12-12")).toBeNull()
  })

  it("names the clinic time zone with its city", () => {
    expect(formatTimeZone("Europe/Berlin", "2026-12-09")).toBe("Central European Time (Berlin)")
    expect(formatTimeZone("America/New_York", "2026-07-01")).toBe("Eastern Time (New York)")
  })
})
