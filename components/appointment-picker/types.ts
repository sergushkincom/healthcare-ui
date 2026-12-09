export type TimeSlot = {
  id: string
  /** Minutes from midnight. */
  minutes: number
  available: boolean
}

export type AppointmentDay = {
  /** Calendar date, YYYY-MM-DD. */
  date: string
  /** Open slots that day, so the day control can say "Full" before slots load. */
  openings: number
}

export type ConfirmedVisit = {
  date: string
  slot: TimeSlot
}

export type AppointmentPickerProps = {
  clinicName: string
  clinicianName: string
  visitLabel: string
  durationMinutes: number
  patientName: string
  /**
   * IANA time zone of the clinic, e.g. "Europe/Berlin". Slot minutes are read
   * in this zone, and the picker names it next to every time.
   */
  timeZone: string
  days: AppointmentDay[]
  /**
   * Loads the slots for one day. Reject the promise if the day cannot be read.
   * Keep the function identity stable so a day is not fetched again on every render.
   */
  loadDay: (date: string) => Promise<TimeSlot[]>
  onConfirm?: (visit: ConfirmedVisit) => void
}
