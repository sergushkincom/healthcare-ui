import type { AppointmentDay, TimeSlot } from "./types"

export type NextOpening = {
  date: string
  slot: TimeSlot
}

/**
 * First open slot after `date`, using the same day list and loader as the picker.
 * Days marked full are skipped. A day whose openings count is stale is still read,
 * and the search continues if that load has no free time.
 */
export async function nextAvailableSlot(
  days: AppointmentDay[],
  date: string,
  loadDay: (date: string) => Promise<TimeSlot[]>,
): Promise<NextOpening | null> {
  const index = days.findIndex((day) => day.date === date)
  const rest = index === -1 ? days : days.slice(index + 1)
  for (const day of rest) {
    if (day.openings === 0) continue
    const slots = await loadDay(day.date)
    const slot = slots.find((item) => item.available)
    if (slot) return { date: day.date, slot }
  }
  return null
}
