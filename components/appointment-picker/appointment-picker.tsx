"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react"
import { calendarFileName, downloadCalendar, visitCalendar } from "./calendar"
import {
  dayPart,
  formatDayOfMonth,
  formatLongDate,
  formatRange,
  formatTime,
  formatTimeZone,
  formatWeekRange,
  formatWeekdayLong,
  formatWeekdayShort,
  nextOpenDay,
  openingsLabel,
} from "./format"
import type { AppointmentPickerProps, ConfirmedVisit, TimeSlot } from "./types"

type LoadResult = { date: string; slots: TimeSlot[] } | { date: string; error: true }

/** Six clinic days at a time. Extra days page with Previous week and Next week. */
const DAYS_PER_WEEK = 6

function weekCountFor(days: AppointmentPickerProps["days"]): number {
  return Math.max(1, Math.ceil(days.length / DAYS_PER_WEEK))
}

function daysOnWeek(days: AppointmentPickerProps["days"], weekIndex: number): AppointmentPickerProps["days"] {
  const start = weekIndex * DAYS_PER_WEEK
  return days.slice(start, start + DAYS_PER_WEEK)
}

function weekIndexForDate(days: AppointmentPickerProps["days"], date: string): number {
  const index = days.findIndex((day) => day.date === date)
  if (index < 0) return 0
  return Math.floor(index / DAYS_PER_WEEK)
}

function daysKey(days: AppointmentPickerProps["days"]): string {
  return days.map((day) => day.date).join(",")
}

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
  const [weekIndex, setWeekIndex] = useState(0)
  const [seenDays, setSeenDays] = useState(() => daysKey(days))
  const [result, setResult] = useState<LoadResult | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [picked, setPicked] = useState<{ date: string; id: string } | null>(null)
  const [cursor, setCursor] = useState({ date: selectedDate, index: 0 })
  const [confirmed, setConfirmed] = useState<ConfirmedVisit | null>(null)
  const [returning, setReturning] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [focusTick, setFocusTick] = useState(0)
  const focusTarget = useRef<"slip" | "day" | null>(null)
  const slipRef = useRef<HTMLHeadingElement>(null)
  const slipRootRef = useRef<HTMLDivElement>(null)
  const dayRefs = useRef<Array<HTMLButtonElement | null>>([])
  const titleId = useId()

  const currentDaysKey = daysKey(days)
  const daysChanged = currentDaysKey !== seenDays
  if (daysChanged) {
    setSeenDays(currentDaysKey)
    setWeekIndex(0)
    setSelectedDate(days[0]?.date ?? "")
    setPicked(null)
    setNotice(null)
  }

  const weekCount = weekCountFor(days)
  const safeWeek = daysChanged ? 0 : Math.min(weekIndex, weekCount - 1)
  const visibleDays = daysOnWeek(days, safeWeek)

  if (!daysChanged && visibleDays.length > 0 && !visibleDays.some((day) => day.date === selectedDate)) {
    setSelectedDate(visibleDays[0]?.date ?? "")
  }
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

  const slots = result && result.date === selectedDate && !("error" in result) ? result.slots : []
  const openCount = slots.filter((slot) => slot.available).length
  const selectedSlot = slots.find((slot) => slot.id === picked?.id) ?? null
  const following = nextOpenDay(days, selectedDate)
  const cursorIndex = slots.length === 0 ? 0 : Math.min(cursor.index, slots.length - 1)
  const zoneLabel = formatTimeZone(timeZone, selectedDate || days[0]?.date || "1970-01-01")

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
    const index = visibleDays.findIndex((day) => day.date === selectedDate)
    const button = dayRefs.current[index]
    button?.focus()
    scrollIntoView(button)
  }, [focusTick, visibleDays, selectedDate])

  function selectDate(date: string, focusDay = false) {
    setNotice(null)
    setReturning(false)
    setWeekIndex(weekIndexForDate(days, date))
    setSelectedDate(date)
    if (focusDay) {
      focusTarget.current = "day"
      setFocusTick((value) => value + 1)
    }
  }

  function showWeek(nextWeek: number) {
    const clamped = Math.max(0, Math.min(weekCount - 1, nextWeek))
    const nextDays = daysOnWeek(days, clamped)
    const first = nextDays[0]
    if (!first) return
    setWeekIndex(clamped)
    setSelectedDate(first.date)
    setReturning(false)
    setNotice(`Showing ${formatWeekRange(nextDays.map((day) => day.date))}.`)
    focusTarget.current = "day"
    setFocusTick((value) => value + 1)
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

  const liveText =
    notice ??
    (phase === "loading"
      ? `Checking ${formatLongDate(selectedDate)}.`
      : phase === "error"
        ? "Openings did not load."
        : phase === "ready"
          ? openCount === 0
            ? `${formatLongDate(selectedDate)} is booked.`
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
              <>
                {weekCount > 1 ? (
                  <WeekPager
                    weekIndex={safeWeek}
                    weekCount={weekCount}
                    rangeLabel={formatWeekRange(visibleDays.map((day) => day.date))}
                    onPrevious={() => showWeek(safeWeek - 1)}
                    onNext={() => showWeek(safeWeek + 1)}
                  />
                ) : null}
                <DayStrip
                  days={visibleDays}
                  selectedDate={selectedDate}
                  onSelect={selectDate}
                  buttonRefs={dayRefs}
                  spaced={weekCount === 1}
                />
              </>
            ) : (
              <p className="mt-8 text-base">No days to show.</p>
            )}

            {selectedDate ? (
              <div className="mt-6" aria-busy={phase === "loading" ? true : undefined}>
                <h2 className="text-xl leading-snug font-bold">{formatLongDate(selectedDate)}</h2>
                <p className="mt-1 text-base text-muted">
                  {phase === "loading"
                    ? "Checking openings"
                    : phase === "error"
                      ? "Openings did not load"
                      : openCount === 0
                        ? "This day is booked."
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
                  <div className="mt-5 flex max-w-sm flex-col items-start gap-3">
                    {following ? (
                      <>
                        <p>The next opening is {formatLongDate(following.date)}.</p>
                        <button type="button" className="btn btn-quiet" onClick={() => selectDate(following.date, true)}>
                          Show {formatWeekdayLong(following.date)}
                        </button>
                      </>
                    ) : (
                      <p>No other openings in this list.</p>
                    )}
                  </div>
                ) : null}

                {phase === "ready" && slots.length > 0 ? (
                  <SlotList
                    key={selectedDate}
                    date={selectedDate}
                    zoneLabel={zoneLabel}
                    slots={slots}
                    selectedId={selectedSlot?.id ?? null}
                    cursorIndex={cursorIndex}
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

function WeekPager({
  weekIndex,
  weekCount,
  rangeLabel,
  onPrevious,
  onNext,
}: {
  weekIndex: number
  weekCount: number
  rangeLabel: string
  onPrevious: () => void
  onNext: () => void
}) {
  const previousDisabled = weekIndex === 0
  const nextDisabled = weekIndex >= weekCount - 1
  return (
    <div className="mt-6 grid grid-cols-2 items-center gap-x-2 gap-y-2">
      <button
        type="button"
        className="btn btn-quiet justify-self-start px-3 text-sm"
        disabled={previousDisabled}
        onClick={onPrevious}
      >
        Previous week
      </button>
      <button
        type="button"
        className="btn btn-quiet col-start-2 row-start-1 justify-self-end px-3 text-sm"
        disabled={nextDisabled}
        onClick={onNext}
      >
        Next week
      </button>
      <p className="col-span-2 text-center text-sm text-muted">{rangeLabel}</p>
    </div>
  )
}

function DayStrip({
  days,
  selectedDate,
  onSelect,
  buttonRefs,
  spaced = true,
}: {
  days: AppointmentPickerProps["days"]
  selectedDate: string
  onSelect: (date: string) => void
  buttonRefs: RefObject<Array<HTMLButtonElement | null>>
  spaced?: boolean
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
    <div
      role="radiogroup"
      aria-label="Choose a day"
      className={`day-strip flex min-w-0 gap-1 overflow-x-auto pb-1 ${spaced ? "mt-6" : "mt-3"}`}
    >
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

function SlotList({
  date,
  zoneLabel,
  slots,
  selectedId,
  cursorIndex,
  onMove,
  onSelect,
}: {
  date: string
  zoneLabel: string
  slots: TimeSlot[]
  selectedId: string | null
  cursorIndex: number
  onMove: (index: number) => void
  onSelect: (slot: TimeSlot, index: number) => void
}) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])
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
  const widths = ["w-full", "w-10/12", "w-full", "w-8/12", "w-11/12", "w-full"]
  return (
    <div className="mt-4" aria-hidden="true">
      {widths.map((width, index) => (
        <div key={index} className="flex h-11 items-center border-b border-rule">
          <div className={`skeleton-bar h-3 bg-rule ${width}`} />
        </div>
      ))}
    </div>
  )
}

export type { AppointmentDay, AppointmentPickerProps, ConfirmedVisit, TimeSlot } from "./types"
