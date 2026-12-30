import { describe, expect, it, vi } from "vitest"
import { nextAvailableSlot } from "./next-slot"
import type { AppointmentDay, TimeSlot } from "./types"

const days: AppointmentDay[] = [
  { date: "2026-12-09", openings: 2 },
  { date: "2026-12-11", openings: 0 },
  { date: "2026-12-12", openings: 1 },
  { date: "2026-12-14", openings: 1 },
]

function slot(date: string, minutes: number, available: boolean): TimeSlot {
  return { id: `${date}-${minutes}`, minutes, available }
}

describe("nextAvailableSlot", () => {
  it("returns the first open time on a later day", async () => {
    const loadDay = vi.fn(async (date: string) => {
      if (date === "2026-12-12") {
        return [slot(date, 9 * 60, false), slot(date, 10 * 60 + 30, true)]
      }
      return [slot(date, 8 * 60, true)]
    })

    await expect(nextAvailableSlot(days, "2026-12-11", loadDay)).resolves.toEqual({
      date: "2026-12-12",
      slot: slot("2026-12-12", 10 * 60 + 30, true),
    })
    expect(loadDay).toHaveBeenCalledTimes(1)
    expect(loadDay).toHaveBeenCalledWith("2026-12-12")
  })

  it("skips a later day whose loaded times are all taken", async () => {
    const loadDay = vi.fn(async (date: string) => {
      if (date === "2026-12-12") return [slot(date, 10 * 60, false)]
      return [slot(date, 14 * 60, true)]
    })

    await expect(nextAvailableSlot(days, "2026-12-11", loadDay)).resolves.toEqual({
      date: "2026-12-14",
      slot: slot("2026-12-14", 14 * 60, true),
    })
  })

  it("returns null when no later day has a free time", async () => {
    const loadDay = vi.fn(async () => [])
    await expect(nextAvailableSlot(days, "2026-12-14", loadDay)).resolves.toBeNull()
    expect(loadDay).not.toHaveBeenCalled()
  })
})
