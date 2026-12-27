"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"
import { AppointmentPicker } from "@/components/appointment-picker/appointment-picker"
import { buildSchedule, PREVIEW_WEEKS, previewVisit, slotsFor, todayIn, toBookableDays } from "@/lib/mock-schedule"

const PREVIEW_DELAY_MS = 450

function subscribe(): () => void {
  return () => {}
}

/** Today's date in the clinic's zone. Read in the browser so a static build does not freeze the week. */
function clinicToday(): string {
  return todayIn(previewVisit.timeZone, Date.now())
}

function clinicTodayOnServer(): null {
  return null
}

export function AppointmentPreview() {
  const today = useSyncExternalStore(subscribe, clinicToday, clinicTodayOnServer)
  const schedule = useMemo(() => (today ? buildSchedule(today, PREVIEW_WEEKS) : null), [today])
  const days = useMemo(() => (schedule ? toBookableDays(schedule) : []), [schedule])
  const loadDay = useCallback(
    (date: string) => {
      const slots = schedule ? slotsFor(schedule, date) : []
      return new Promise<typeof slots>((resolve) => {
        window.setTimeout(() => resolve(slots), PREVIEW_DELAY_MS)
      })
    },
    [schedule],
  )

  if (!schedule) {
    return (
      <section className="min-w-0" aria-busy="true" aria-labelledby="appointment-preview-loading">
        <p className="sr-only" aria-live="polite">
          Checking openings.
        </p>
        <div className="min-w-0 bg-sheet px-4 pt-6 pb-36 sm:px-6 lg:pb-6">
          <p className="font-serif text-2xl leading-none text-ink">{previewVisit.clinicName}</p>
          <h1 id="appointment-preview-loading" className="mt-4 text-3xl leading-tight font-bold">
            Choose a time
          </h1>
          <p className="mt-3 text-base">{previewVisit.clinicianName}</p>
          <p className="text-base text-muted">{previewVisit.visitLabel}</p>
          <p className="text-base text-muted">{previewVisit.durationMinutes} minutes</p>
          <p className="mt-3 text-base text-muted">Checking openings</p>
        </div>
      </section>
    )
  }

  return <AppointmentPicker {...previewVisit} days={days} loadDay={loadDay} />
}
