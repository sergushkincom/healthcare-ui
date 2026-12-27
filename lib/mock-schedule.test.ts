import { describe, expect, it } from "vitest"
import { buildSchedule, slotsFor, toBookableDays, todayIn } from "./mock-schedule"

describe("buildSchedule", () => {
  it("starts tomorrow and skips Sunday", () => {
    // Tuesday 8 December 2026: the week runs Wed 9 to Tue 15, without Sun 13.
    expect(buildSchedule("2026-12-08").map((day) => day.date)).toEqual([
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-14",
      "2026-12-15",
    ])
  })

  it("rolls across a month and a year", () => {
    const dates = buildSchedule("2026-12-30").map((day) => day.date)
    expect(dates[0]).toBe("2026-12-31")
    expect(dates.at(-1)).toBe("2027-01-06")
    expect(dates).not.toContain("2027-01-03") // Sunday
  })

  it("always has one fully booked day, third in the list", () => {
    const days = toBookableDays(buildSchedule("2027-03-01"))
    expect(days).toHaveLength(6)
    expect(days[2].openings).toBe(0)
    expect(days.filter((day) => day.openings === 0)).toHaveLength(1)
  })

  it("gives slot ids that match their date", () => {
    const schedule = buildSchedule("2026-12-08")
    const slots = slotsFor(schedule, "2026-12-10")
    expect(slots[0]).toEqual({ id: "2026-12-10-540", minutes: 540, available: true })
    expect(slotsFor(schedule, "2026-12-13")).toEqual([])
  })

  it("adds later weeks after the first six clinic days", () => {
    const dates = buildSchedule("2026-12-08", 2).map((day) => day.date)
    expect(dates).toHaveLength(12)
    expect(dates.slice(0, 6)).toEqual([
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-14",
      "2026-12-15",
    ])
    expect(dates.slice(6)).toEqual([
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-21",
      "2026-12-22",
    ])
    expect(dates).not.toContain("2026-12-13")
    expect(dates).not.toContain("2026-12-20")
  })

  it("repeats the booked third day in each later week", () => {
    const days = toBookableDays(buildSchedule("2027-03-01", 3))
    expect(days).toHaveLength(18)
    expect(days[2].openings).toBe(0)
    expect(days[8].openings).toBe(0)
    expect(days[14].openings).toBe(0)
  })
})

describe("todayIn", () => {
  it("reads the date in the clinic's zone, not UTC", () => {
    // 23:30 UTC on 9 December is already 10 December in Berlin.
    const lateEvening = Date.UTC(2026, 11, 9, 23, 30)
    expect(todayIn("Europe/Berlin", lateEvening)).toBe("2026-12-10")
    expect(todayIn("America/New_York", lateEvening)).toBe("2026-12-09")
  })
})
