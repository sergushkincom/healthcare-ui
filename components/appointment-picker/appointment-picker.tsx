"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react"
import { calendarFileName, downloadCalendar, visitCalendar } from "./calendar"
import {
  dayPart,
  formatDayOfMonth,
  formatLongDate,
  formatNextAvailable,
  formatRange,
  formatTime,
  formatTimeZone,
  formatWeekdayShort,
  openingsLabel,
} from "./format"
import { nextAvailableSlot, type NextOpening } from "./next-slot"
import type { AppointmentPickerProps, ConfirmedVisit, TimeSlot } from "./types"

type LoadResult = { date: string; slots: TimeSlot[] } | { date: string; error: true }
type NextOpeningState =
  | { forDate: string; status: "loading" }
  | { forDate: string; status: "found"; opening: NextOpening }
  | { forDate: string; status: "none" }
  | { forDate: string; status: "error" }

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
}

function scrollIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({
    block: "nearest",
    inline: "nearest",
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  })
}

/** The preview now scrolls inside the page, so a carried-over offset would hide the receipt top. */
function scrollOverflowParentToStart(element: HTMLElement | null) {
  let node = element?.parentElement ?? null
  while (node) {
    const overflowY = getComputedStyle(node).overflowY
    if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight) {
      node.scrollTop = 0
      return
    }
    node = node.parentElement
  }
}

export function AppointmentPicker({
  clinicName,
  clinicianName,
  visitLabel,
  durationMinutes,
  patientName,
  timeZone,
  days,
  loadDay,
  onConfirm,
}: AppointmentPickerProps) {
  const [selectedDate, setSelectedDate] = useState(days[0]?.date ?? "")
  const [result, setResult] = useState<LoadResult | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [picked, setPicked] = useState<{ date: string; id: string } | null>(null)
  const [cursor, setCursor] = useState({ date: selectedDate, index: 0 })
  const [confirmed, setConfirmed] = useState<ConfirmedVisit | null>(null)
  const [returning, setReturning] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [focusTick, setFocusTick] = useState(0)
  const [nextOpening, setNextOpening] = useState<NextOpeningState | null>(null)
  const [nextAttempt, setNextAttempt] = useState(0)
  const [slotFocusTick, setSlotFocusTick] = useState(0)
  const [focusSlotId, setFocusSlotId] = useState<string | null>(null)
  const focusTarget = useRef<"slip" | "day" | null>(null)
  const pendingJump = useRef<{ date: string; id: string } | null>(null)
  const slipRef = useRef<HTMLHeadingElement>(null)
  const slipRootRef = useRef<HTMLDivElement>(null)
  const dayRefs = useRef<Array<HTMLButtonElement | null>>([])
  const emptyCardRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  if (picked && picked.date !== selectedDate) {
    setPicked(null)
  }
  if (cursor.date !== selectedDate) {
    setCursor({ date: selectedDate, index: 0 })
  }

  const phase: "empty" | "loading" | "error" | "ready" =
    days.length === 0
      ? "empty"
      : !result || result.date !== selectedDate
        ? "loading"
        : "error" in result
          ? "error"
          : "ready"

  const slots = result && result.date === selectedDate && !("error" in result) ? result.slots : null
  const openSlots = slots ?? []
  const openCount = openSlots.filter((slot) => slot.available).length
  const selectedSlot = openSlots.find((slot) => slot.id === picked?.id) ?? null
  const cursorIndex = openSlots.length === 0 ? 0 : Math.min(cursor.index, openSlots.length - 1)
  const zoneLabel = formatTimeZone(timeZone, selectedDate || days[0]?.date || "1970-01-01")
  const nextForDay =
    phase === "ready" && openCount === 0 && nextOpening && nextOpening.forDate === selectedDate ? nextOpening : null

  useEffect(() => {
    if (!selectedDate) return
    let cancelled = false
    loadDay(selectedDate).then(
      (loaded) => {
        if (!cancelled) setResult({ date: selectedDate, slots: loaded })
      },
      () => {
        if (!cancelled) setResult({ date: selectedDate, error: true })
      },
    )
    return () => {
      cancelled = true
    }
  }, [selectedDate, loadDay, attempt])

  useEffect(() => {
    const target = focusTarget.current
    if (!target) return
    focusTarget.current = null
    if (target === "slip") {
      scrollOverflowParentToStart(slipRootRef.current)
      slipRef.current?.focus({ preventScroll: true })
      return
    }
    const index = days.findIndex((day) => day.date === selectedDate)
    const button = dayRefs.current[index]
    button?.focus()
    scrollIntoView(button)
  }, [focusTick, days, selectedDate])

  useEffect(() => {
    if (phase !== "ready" || openCount !== 0 || !selectedDate) return
    let cancelled = false
    nextAvailableSlot(days, selectedDate, loadDay).then(
      (opening) => {
        if (cancelled) return
        if (opening) setNextOpening({ forDate: selectedDate, status: "found", opening })
        else setNextOpening({ forDate: selectedDate, status: "none" })
      },
      () => {
        if (!cancelled) setNextOpening({ forDate: selectedDate, status: "error" })
      },
    )
    return () => {
      cancelled = true
    }
  }, [phase, openCount, selectedDate, days, loadDay, nextAttempt])

  useEffect(() => {
    if (phase !== "ready" || openCount !== 0) return
    scrollIntoView(emptyCardRef.current)
  }, [phase, openCount, selectedDate, nextForDay?.status])

  useEffect(() => {
    const pending = pendingJump.current
    if (!pending || phase !== "ready" || pending.date !== selectedDate || !slots) return
    pendingJump.current = null
    const index = slots.findIndex((slot) => slot.id === pending.id && slot.available)
    if (index === -1) return
    const slot = slots[index]
    setPicked({ date: selectedDate, id: slot.id })
    setCursor({ date: selectedDate, index })
    setNotice(`${formatTime(slot.minutes)} selected.`)
    setFocusSlotId(slot.id)
    setSlotFocusTick((value) => value + 1)
  }, [phase, selectedDate, slots])

  function selectDate(date: string, focusDay = false) {
    setNotice(null)
    setReturning(false)
    setSelectedDate(date)
    if (focusDay) {
      focusTarget.current = "day"
      setFocusTick((value) => value + 1)
    }
  }

  function moveCursor(index: number) {
    setCursor({ date: selectedDate, index })
  }

  function selectSlot(slot: TimeSlot, index: number) {
    setCursor({ date: selectedDate, index })
    if (!slot.available) return
    setPicked({ date: selectedDate, id: slot.id })
    setNotice(`${formatTime(slot.minutes)} selected.`)
  }

  function confirmVisit() {
    if (!selectedSlot || phase !== "ready") return
    const visit: ConfirmedVisit = { date: selectedDate, slot: selectedSlot }
    setConfirmed(visit)
    setNotice(
      `Time confirmed for ${formatLongDate(selectedDate)} at ${formatTime(selectedSlot.minutes)}.`,
    )
    onConfirm?.(visit)
    focusTarget.current = "slip"
    setFocusTick((value) => value + 1)
  }

  function chooseAnother() {
    setConfirmed(null)
    setPicked(null)
    setReturning(true)
    setNotice("Choose another time.")
    focusTarget.current = "day"
    setFocusTick((value) => value + 1)
  }

  function jumpToOpening(opening: NextOpening) {
    pendingJump.current = { date: opening.date, id: opening.slot.id }
    selectDate(opening.date)
  }

  const nextOpeningLabel =
    nextForDay?.status === "found"
      ? formatNextAvailable(nextForDay.opening.date, nextForDay.opening.slot.minutes)
      : null

  const liveText =
    notice ??
    (phase === "loading"
      ? `Checking ${formatLongDate(selectedDate)}…`
      : phase === "error"
        ? "Openings did not load."
        : phase === "ready"
          ? openCount === 0
            ? nextOpeningLabel
              ? `No slots. Next available: ${nextOpeningLabel}.`
              : nextForDay?.status === "none"
                ? "No slots. No other openings in this list."
                : "No slots."
            : `${formatLongDate(selectedDate)}, ${openingsLabel(openCount)}.`
          : "")

  return (
    <section className="min-w-0" aria-labelledby={titleId}>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveText}
      </p>

      {confirmed ? (
        <ConfirmedSlip
          visit={confirmed}
          clinicName={clinicName}
          clinicianName={clinicianName}
          visitLabel={visitLabel}
          durationMinutes={durationMinutes}
          patientName={patientName}
          timeZone={timeZone}
          zoneLabel={zoneLabel}
          headingRef={slipRef}
          rootRef={slipRootRef}
          titleId={titleId}
          onChooseAnother={chooseAnother}
        />
      ) : (
        <div
          className={`grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,28rem)_20rem] lg:gap-x-14 ${
            returning ? "picker-return" : ""
          }`}
        >
          <div className="min-w-0 bg-sheet px-4 pt-6 pb-36 sm:px-6 lg:pb-6">
            <p className="font-serif text-2xl leading-none text-ink">{clinicName}</p>
            <h1 id={titleId} className="mt-4 text-3xl leading-tight font-bold">
              Choose a time
            </h1>
            <p className="mt-3 text-base">{clinicianName}</p>
            <p className="text-base text-muted">{visitLabel}</p>
            <p className="text-base text-muted">{durationMinutes} minutes</p>
            <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted">
              <ClockIcon />
              <span>Times in {zoneLabel}</span>
            </p>

            {days.length > 0 ? (
              <DayStrip
                days={days}
                selectedDate={selectedDate}
                onSelect={selectDate}
                buttonRefs={dayRefs}
              />
            ) : (
              <p className="mt-8 text-base">No days to show.</p>
            )}

            {selectedDate ? (
              <div className="mt-6" aria-busy={phase === "loading" ? true : undefined}>
                <h2 className="text-xl leading-snug font-bold">{formatLongDate(selectedDate)}</h2>
                <p className="mt-1 text-base text-muted">
                  {phase === "loading"
                    ? "Checking openings…"
                    : phase === "error"
                      ? "Openings did not load"
                      : openCount === 0
                        ? "No slots"
                        : openingsLabel(openCount)}
                </p>

                {phase === "loading" ? <SlotSkeleton /> : null}

                {phase === "error" ? (
                  <button
                    type="button"
                    className="btn btn-quiet mt-5"
                    onClick={() => {
                      setResult(null)
                      setAttempt((value) => value + 1)
                    }}
                  >
                    Try again
                  </button>
                ) : null}

                {phase === "ready" && openCount === 0 ? (
                  <EmptyDayCard
                    cardRef={emptyCardRef}
                    nextOpening={nextForDay}
                    onJump={jumpToOpening}
                    onRetry={() => {
                      setNextOpening({ forDate: selectedDate, status: "loading" })
                      setNextAttempt((value) => value + 1)
                    }}
                  />
                ) : null}

                {phase === "ready" && openSlots.length > 0 ? (
                  <SlotList
                    key={selectedDate}
                    date={selectedDate}
                    zoneLabel={zoneLabel}
                    slots={openSlots}
                    selectedId={selectedSlot?.id ?? null}
                    cursorIndex={cursorIndex}
                    focusSlotId={focusSlotId}
                    focusTick={slotFocusTick}
                    onMove={moveCursor}
                    onSelect={selectSlot}
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="choice-bar sticky bottom-0 z-10 -mx-4 border-t border-rule bg-sheet px-4 py-3 sm:-mx-8 sm:px-8 lg:top-8 lg:bottom-auto lg:mx-0 lg:border-t-0 lg:border-l lg:bg-transparent lg:px-0 lg:py-1 lg:pl-10">
            <ChoiceSummary
              selectedSlot={selectedSlot}
              date={selectedDate}
              zoneLabel={zoneLabel}
              onConfirm={confirmVisit}
            />
          </div>
        </div>
      )}
    </section>
  )
}

function DayStrip({
  days,
  selectedDate,
  onSelect,
  buttonRefs,
}: {
  days: AppointmentPickerProps["days"]
  selectedDate: string
  onSelect: (date: string) => void
  buttonRefs: RefObject<Array<HTMLButtonElement | null>>
}) {
  function move(index: number) {
    const next = days[index]
    if (!next) return
    onSelect(next.date)
    const button = buttonRefs.current[index]
    button?.focus()
    scrollIntoView(button)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % days.length
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + days.length) % days.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = days.length - 1
    else return
    event.preventDefault()
    move(next)
  }

  return (
    <div role="radiogroup" aria-label="Choose a day" className="day-strip mt-6 flex min-w-0 gap-1 overflow-x-auto pb-1">
      {days.map((day, index) => {
        const selected = day.date === selectedDate
        return (
          <button
            key={day.date}
            ref={(node) => {
              buttonRefs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(day.date)}
            onKeyDown={(event) => onKeyDown(event, index)}
            aria-label={`${formatLongDate(day.date)}, ${day.openings === 0 ? "booked" : openingsLabel(day.openings)}`}
            className={`flex min-h-14 min-w-16 shrink-0 flex-col items-start justify-center gap-1 border-b-2 px-1 py-2 text-left ${
              selected ? "border-ink" : "border-transparent"
            }`}
          >
            <span className="text-sm text-muted" aria-hidden="true">
              {formatWeekdayShort(day.date)}
            </span>
            <span className="time-figure text-lg leading-none" aria-hidden="true">
              {formatDayOfMonth(day.date)}
            </span>
            <span className={`text-xs ${day.openings === 0 ? "text-full" : "text-muted"}`} aria-hidden="true">
              {day.openings === 0 ? "Full" : `${day.openings} open`}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function EmptyDayCard({
  cardRef,
  nextOpening,
  onJump,
  onRetry,
}: {
  cardRef: RefObject<HTMLDivElement | null>
  nextOpening: NextOpeningState | null
  onJump: (opening: NextOpening) => void
  onRetry: () => void
}) {
  const found = nextOpening?.status === "found" ? nextOpening.opening : null
  const label = found ? formatNextAvailable(found.date, found.slot.minutes) : null

  return (
    <div
      ref={cardRef}
      className="empty-day-card mt-5 flex max-w-sm scroll-mb-48 flex-col items-start gap-3 border border-rule bg-sheet px-4 py-4"
    >
      {found && label ? (
        <>
          <p className="text-base font-bold">
            No slots, next available: <span className="whitespace-nowrap">{label}</span>
          </p>
          <button type="button" className="btn btn-quiet" onClick={() => onJump(found)}>
            Go to {label}
          </button>
        </>
      ) : (
        <p className="text-base font-bold">No slots</p>
      )}
      {nextOpening?.status === "loading" || !nextOpening ? (
        <p className="text-base text-muted">Looking for the next opening…</p>
      ) : null}
      {nextOpening?.status === "none" ? <p>No other openings in this list.</p> : null}
      {nextOpening?.status === "error" ? (
        <>
          <p>The next opening did not load.</p>
          <button type="button" className="btn btn-quiet" onClick={onRetry}>
            Try again
          </button>
        </>
      ) : null}
    </div>
  )
}

function SlotList({
  date,
  zoneLabel,
  slots,
  selectedId,
  cursorIndex,
  focusSlotId,
  focusTick,
  onMove,
  onSelect,
}: {
  date: string
  zoneLabel: string
  slots: TimeSlot[]
  selectedId: string | null
  cursorIndex: number
  focusSlotId: string | null
  focusTick: number
  onMove: (index: number) => void
  onSelect: (slot: TimeSlot, index: number) => void
}) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    if (!focusSlotId) return
    const index = slots.findIndex((slot) => slot.id === focusSlotId)
    const button = buttonRefs.current[index]
    button?.focus()
    scrollIntoView(button)
  }, [focusSlotId, focusTick, slots])
  const indexed = slots.map((slot, index) => ({ slot, index }))
  const groups: Array<{ period: string; items: typeof indexed }> = []
  for (const item of indexed) {
    const period = dayPart(item.slot.minutes)
    const last = groups[groups.length - 1]
    if (!last || last.period !== period) groups.push({ period, items: [item] })
    else last.items.push(item)
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = Math.min(slots.length - 1, index + 1)
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = Math.max(0, index - 1)
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = slots.length - 1
    else if (event.key === " " || event.key === "Enter") {
      event.preventDefault()
      const slot = slots[index]
      if (slot) onSelect(slot, index)
      return
    } else return
    event.preventDefault()
    const button = buttonRefs.current[next]
    button?.focus()
    scrollIntoView(button)
    onMove(next)
  }

  return (
    <div role="radiogroup" aria-label={`Times on ${formatLongDate(date)}, ${zoneLabel}`} className="slot-list mt-4">
      {groups.map((group) => (
        <div key={group.period}>
          <p className="pt-4 pb-1 text-sm text-muted" aria-hidden="true">
            {group.period}
          </p>
          {group.items.map(({ slot, index }) => {
            const selected = slot.id === selectedId
            const status = selected ? "Selected" : slot.available ? "Open" : "Unavailable"
            return (
              <button
                key={slot.id}
                ref={(node) => {
                  buttonRefs.current[index] = node
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-disabled={slot.available ? undefined : true}
                tabIndex={index === cursorIndex ? 0 : -1}
                onClick={() => onSelect(slot, index)}
                onKeyDown={(event) => onKeyDown(event, index)}
                aria-label={`${formatTime(slot.minutes)}, ${dayPart(slot.minutes).toLowerCase()}, ${status.toLowerCase()}`}
                className={`slot-reveal flex min-h-11 w-full items-center gap-3 border-b border-rule px-1 text-left ${
                  slot.available ? "hover:bg-open-soft" : "bg-held-bg text-held"
                } ${selected ? "bg-open-soft text-ink shadow-[inset_3px_0_0_var(--open)]" : ""}`}
                style={{ "--slot-index": index } as CSSProperties}
              >
                <span className="time-figure w-28 shrink-0 text-base" aria-hidden="true">
                  {formatTime(slot.minutes)}
                </span>
                <span className="text-sm" aria-hidden="true">
                  {status}
                </span>
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function ChoiceSummary({
  selectedSlot,
  date,
  zoneLabel,
  onConfirm,
}: {
  selectedSlot: TimeSlot | null
  date: string
  zoneLabel: string
  onConfirm: () => void
}) {
  const hintId = useId()
  return (
    <div className="flex flex-col gap-4">
      {selectedSlot ? (
        <p className="font-serif text-4xl leading-none tracking-tight text-ink lg:text-6xl">{formatTime(selectedSlot.minutes)}</p>
      ) : (
        <p className="font-serif text-2xl leading-tight text-ink lg:text-5xl">Choose an open time</p>
      )}
      {date ? (
        <p className="text-sm text-muted lg:text-base">
          {formatLongDate(date)}
          <span className="block">{zoneLabel}</span>
        </p>
      ) : null}
      {selectedSlot ? null : (
        <p id={hintId} className="sr-only">
          Choose an open time first.
        </p>
      )}
      <button
        type="button"
        className="btn btn-primary"
        aria-disabled={selectedSlot ? undefined : true}
        aria-describedby={selectedSlot ? undefined : hintId}
        onClick={onConfirm}
      >
        {selectedSlot ? `Confirm ${formatTime(selectedSlot.minutes)}` : "Confirm time"}
      </button>
    </div>
  )
}

function ConfirmedSlip({
  visit,
  clinicName,
  clinicianName,
  visitLabel,
  durationMinutes,
  patientName,
  timeZone,
  zoneLabel,
  headingRef,
  rootRef,
  titleId,
  onChooseAnother,
}: {
  visit: ConfirmedVisit
  clinicName: string
  clinicianName: string
  visitLabel: string
  durationMinutes: number
  patientName: string
  timeZone: string
  zoneLabel: string
  headingRef: RefObject<HTMLHeadingElement | null>
  rootRef: RefObject<HTMLDivElement | null>
  titleId: string
  onChooseAnother: () => void
}) {
  function addToCalendar() {
    const details = {
      date: visit.date,
      minutes: visit.slot.minutes,
      durationMinutes,
      clinicName,
      clinicianName,
      visitLabel,
      patientName,
      timeZone,
    }
    downloadCalendar(calendarFileName(details), visitCalendar(details))
  }

  return (
    <div ref={rootRef} className="slip slip-enter col-span-full max-w-md px-6 pt-8 pb-6">
      <p className="receipt-mark" aria-hidden="true">
        <CheckIcon />
      </p>
      <h1 id={titleId} ref={headingRef} tabIndex={-1} className="text-3xl leading-tight font-bold">
        Time confirmed
      </h1>
      <p className="mt-4 font-serif text-2xl leading-none">{clinicName}</p>
      <p className="mt-6 font-serif text-4xl leading-none sm:text-6xl">{formatRange(visit.slot.minutes, durationMinutes)}</p>
      <dl className="mt-6 flex flex-col gap-3 text-base">
        <div>
          <dt className="text-sm text-muted">Day</dt>
          <dd>{formatLongDate(visit.date)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Time zone</dt>
          <dd>{zoneLabel}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">With</dt>
          <dd>{clinicianName}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">For</dt>
          <dd>{patientName}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Visit</dt>
          <dd>
            {visitLabel}, {durationMinutes} minutes
          </dd>
        </div>
      </dl>
      <div className="mt-8 flex flex-col gap-3">
        <button type="button" className="btn btn-primary" onClick={addToCalendar}>
          Add to calendar (.ics)
        </button>
        <button type="button" className="btn btn-quiet" onClick={onChooseAnother}>
          Reschedule
        </button>
      </div>
    </div>
  )
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.5V8l2.25 1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SlotSkeleton() {
  return (
    <div className="slot-list mt-4" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="skeleton-slot flex min-h-11 w-full items-center gap-3 border-b border-rule px-1">
          <div className="skeleton-bar h-3 w-28 shrink-0 bg-rule" />
          <div className="skeleton-bar h-3 w-16 bg-rule" />
        </div>
      ))}
    </div>
  )
}

export type { AppointmentDay, AppointmentPickerProps, ConfirmedVisit, TimeSlot } from "./types"
