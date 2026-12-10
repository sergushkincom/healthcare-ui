"use client"

import { useCallback, useMemo } from "react"
import { AppointmentPicker } from "@/components/appointment-picker/appointment-picker"
import { previewVisit, slotsFor, toBookableDays, type DemoSchedule } from "@/lib/mock-schedule"

const PREVIEW_DELAY_MS = 450

export function AppointmentPreview({ schedule }: { schedule: DemoSchedule }) {
  const days = useMemo(() => toBookableDays(schedule), [schedule])
  const loadDay = useCallback(
    (date: string) => {
      const slots = slotsFor(schedule, date)
      return new Promise<typeof slots>((resolve) => {
        window.setTimeout(() => resolve(slots), PREVIEW_DELAY_MS)
      })
    },
    [schedule],
  )

  return <AppointmentPicker {...previewVisit} days={days} loadDay={loadDay} />
}
