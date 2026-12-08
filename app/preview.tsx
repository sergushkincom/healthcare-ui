"use client"

import { useCallback } from "react"
import { AppointmentPicker } from "@/components/appointment-picker/appointment-picker"
import { bookableDays, previewVisit, slotsFor } from "@/lib/mock-schedule"

const PREVIEW_DELAY_MS = 450

export function AppointmentPreview() {
  const loadDay = useCallback((date: string) => {
    const slots = slotsFor(date)
    return new Promise<typeof slots>((resolve) => {
      window.setTimeout(() => resolve(slots), PREVIEW_DELAY_MS)
    })
  }, [])

  return <AppointmentPicker {...previewVisit} days={bookableDays} loadDay={loadDay} />
}
