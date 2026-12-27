import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { AppointmentPicker } from "./appointment-picker"
import type { AppointmentDay, TimeSlot } from "./types"

const days: AppointmentDay[] = [
  { date: "2026-12-09", openings: 2 },
  { date: "2026-12-11", openings: 0 },
  { date: "2026-12-12", openings: 1 },
]

function slot(date: string, minutes: number, available: boolean): TimeSlot {
  return { id: `${date}-${minutes}`, minutes, available }
}

const byDate: Record<string, TimeSlot[]> = {
  "2026-12-09": [
    slot("2026-12-09", 8 * 60 + 30, true),
    slot("2026-12-09", 9 * 60, false),
    slot("2026-12-09", 14 * 60, true),
  ],
  "2026-12-11": [],
  "2026-12-12": [slot("2026-12-12", 10 * 60, true)],
}

const visit = {
  clinicName: "Linden & Howe",
  clinicianName: "Dr. Maren Cho",
  visitLabel: "New patient visit",
  durationMinutes: 30,
  patientName: "Avery Quinn",
  timeZone: "Europe/Berlin",
}

function renderPicker(loadDay: (date: string) => Promise<TimeSlot[]> = async (date) => byDate[date] ?? []) {
  const onConfirm = vi.fn()
  render(<AppointmentPicker {...visit} days={days} loadDay={loadDay} onConfirm={onConfirm} />)
  return { onConfirm }
}

describe("AppointmentPicker", () => {
  it("shows a loading state, then open and unavailable times", async () => {
    let resolveDay: (slots: TimeSlot[]) => void = () => {}
    renderPicker(
      () =>
        new Promise((resolve) => {
          resolveDay = resolve
        }),
    )

    expect(screen.getByText("Checking openings")).toBeInTheDocument()
    resolveDay(byDate["2026-12-09"])

    expect(await screen.findByRole("radio", { name: "8:30 am, morning, open" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "9:00 am, morning, unavailable" })).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByRole("radio", { name: "2:00 pm, afternoon, open" })).toBeInTheDocument()
  })

  it("does not select an unavailable time", async () => {
    const user = userEvent.setup()
    const { onConfirm } = renderPicker()
    const held = await screen.findByRole("radio", { name: "9:00 am, morning, unavailable" })
    await user.click(held)
    expect(held).toHaveAttribute("aria-checked", "false")
    await user.click(screen.getByRole("button", { name: "Confirm time" }))
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("confirms a selected time and can choose another", async () => {
    const user = userEvent.setup()
    const { onConfirm } = renderPicker()
    await user.click(await screen.findByRole("radio", { name: "8:30 am, morning, open" }))
    expect(screen.getByRole("radio", { name: "8:30 am, morning, selected" })).toHaveAttribute("aria-checked", "true")
    await user.click(screen.getByRole("button", { name: "Confirm 8:30 am" }))

    expect(screen.getByRole("heading", { name: "Time confirmed" })).toHaveFocus()
    expect(screen.getByText("8:30–9:00 am")).toBeInTheDocument()
    expect(screen.getByText("Avery Quinn")).toBeInTheDocument()
    expect(onConfirm).toHaveBeenCalledOnce()

    expect(screen.getByRole("button", { name: "Add to calendar (.ics)" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Reschedule" }))
    expect(screen.getByRole("heading", { name: "Choose a time" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Confirm time" })).toHaveAttribute("aria-disabled", "true")
  })

  it("downloads a calendar file for the confirmed visit", async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.fn(() => "blob:visit")
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, "createObjectURL", { configurable: true, writable: true, value: createObjectURL })
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, writable: true, value: revokeObjectURL })
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})

    try {
      renderPicker()
      await user.click(await screen.findByRole("radio", { name: "8:30 am, morning, open" }))
      await user.click(screen.getByRole("button", { name: "Confirm 8:30 am" }))
      await user.click(screen.getByRole("button", { name: "Add to calendar (.ics)" }))

      expect(createObjectURL).toHaveBeenCalledOnce()
      expect(click).toHaveBeenCalledOnce()
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:visit")
    } finally {
      click.mockRestore()
    }
  })

  it("explains a booked day and moves to the next opening", async () => {
    const user = userEvent.setup()
    renderPicker()
    await screen.findByRole("radio", { name: "8:30 am, morning, open" })
    await user.click(screen.getByRole("radio", { name: "Friday 11 December, booked" }))
    expect(await screen.findByText("This day is booked.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Show Saturday" }))
    expect(await screen.findByRole("radio", { name: "10:00 am, morning, open" })).toHaveClass("slot-reveal")
    expect(screen.getByRole("radio", { name: "Saturday 12 December, 1 opening" })).toHaveAttribute("aria-checked", "true")
  })

  it("moves between days and times with the keyboard", async () => {
    const user = userEvent.setup()
    renderPicker()
    const wednesday = await screen.findByRole("radio", { name: "Wednesday 9 December, 2 openings" })
    wednesday.focus()
    await user.keyboard("{ArrowRight}")
    expect(await screen.findByText("This day is booked.")).toBeInTheDocument()

    await user.keyboard("{ArrowLeft}")
    const first = await screen.findByRole("radio", { name: "8:30 am, morning, open" })
    first.focus()
    await user.keyboard("{ArrowDown}")
    const held = screen.getByRole("radio", { name: "9:00 am, morning, unavailable" })
    expect(held).toHaveFocus()
    expect(held).toHaveAttribute("aria-checked", "false")
    await user.keyboard("{ArrowDown}")
    const afternoon = screen.getByRole("radio", { name: "2:00 pm, afternoon, open" })
    expect(afternoon).toHaveFocus()
    expect(afternoon).toHaveAttribute("aria-checked", "false")
    await user.keyboard(" ")
    expect(screen.getByRole("radio", { name: "2:00 pm, afternoon, selected" })).toHaveAttribute("aria-checked", "true")
    await user.tab()
    await user.keyboard("{Enter}")
    expect(screen.getByRole("heading", { name: "Time confirmed" })).toBeInTheDocument()
  })

  it("can try again when a day does not load", async () => {
    const user = userEvent.setup()
    let calls = 0
    renderPicker(() => {
      calls += 1
      if (calls === 1) return Promise.reject(new Error("offline"))
      return Promise.resolve(byDate["2026-12-09"])
    })

    expect(await screen.findByText("Openings did not load")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Try again" }))
    expect(await screen.findByRole("radio", { name: "8:30 am, morning, open" })).toBeInTheDocument()
  })

  it("names the clinic time zone next to the times", async () => {
    const user = userEvent.setup()
    renderPicker()
    expect(screen.getByText("Times in Central European Time (Berlin)")).toBeInTheDocument()
    expect(
      await screen.findByRole("radiogroup", { name: "Times on Wednesday 9 December, Central European Time (Berlin)" }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole("radio", { name: "8:30 am, morning, open" }))
    await user.click(screen.getByRole("button", { name: "Confirm 8:30 am" }))
    expect(screen.getByText("Time zone")).toBeInTheDocument()
    expect(screen.getByText("Central European Time (Berlin)")).toBeInTheDocument()
  })

  it("says when there are no days", () => {
    render(<AppointmentPicker {...visit} days={[]} loadDay={async () => []} />)
    expect(screen.getByText("No days to show.")).toBeInTheDocument()
  })
})

const twoWeeks: AppointmentDay[] = [
  { date: "2026-12-09", openings: 2 },
  { date: "2026-12-10", openings: 1 },
  { date: "2026-12-11", openings: 0 },
  { date: "2026-12-12", openings: 1 },
  { date: "2026-12-14", openings: 1 },
  { date: "2026-12-15", openings: 1 },
  { date: "2026-12-16", openings: 1 },
  { date: "2026-12-17", openings: 1 },
  { date: "2026-12-18", openings: 0 },
  { date: "2026-12-19", openings: 1 },
  { date: "2026-12-21", openings: 1 },
  { date: "2026-12-22", openings: 1 },
]

const twoWeekSlots: Record<string, TimeSlot[]> = {
  "2026-12-09": [slot("2026-12-09", 8 * 60 + 30, true), slot("2026-12-09", 14 * 60, true)],
  "2026-12-10": [slot("2026-12-10", 9 * 60, true)],
  "2026-12-11": [],
  "2026-12-12": [slot("2026-12-12", 10 * 60, true)],
  "2026-12-14": [slot("2026-12-14", 11 * 60, true)],
  "2026-12-15": [slot("2026-12-15", 15 * 60, true)],
  "2026-12-16": [slot("2026-12-16", 9 * 60 + 30, true)],
  "2026-12-17": [slot("2026-12-17", 10 * 60, true)],
  "2026-12-18": [],
  "2026-12-19": [slot("2026-12-19", 14 * 60, true)],
  "2026-12-21": [slot("2026-12-21", 8 * 60 + 30, true)],
  "2026-12-22": [slot("2026-12-22", 16 * 60, true)],
}

describe("AppointmentPicker week paging", () => {
  function renderWeeks() {
    render(
      <AppointmentPicker
        {...visit}
        days={twoWeeks}
        loadDay={async (date) => twoWeekSlots[date] ?? []}
      />,
    )
  }

  it("shows the first week and can open the following week", async () => {
    const user = userEvent.setup()
    renderWeeks()

    expect(screen.getByRole("button", { name: "Previous week" })).toBeDisabled()
    expect(screen.getByText("9–15 December")).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Wednesday 9 December, 2 openings" })).toBeInTheDocument()
    expect(screen.queryByRole("radio", { name: "Wednesday 16 December, 1 opening" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Next week" }))

    expect(screen.getByText("16–22 December")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Next week" })).toBeDisabled()
    expect(screen.getByRole("radio", { name: "Wednesday 16 December, 1 opening" })).toHaveAttribute(
      "aria-checked",
      "true",
    )
    expect(await screen.findByRole("radio", { name: "9:30 am, morning, open" })).toBeInTheDocument()
    expect(screen.queryByRole("radio", { name: "Wednesday 9 December, 2 openings" })).not.toBeInTheDocument()
  })

  it("returns to the earlier week", async () => {
    const user = userEvent.setup()
    renderWeeks()
    await user.click(screen.getByRole("button", { name: "Next week" }))
    await screen.findByRole("radio", { name: "9:30 am, morning, open" })
    await user.click(screen.getByRole("button", { name: "Previous week" }))

    expect(screen.getByText("9–15 December")).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Wednesday 9 December, 2 openings" })).toHaveAttribute(
      "aria-checked",
      "true",
    )
    expect(await screen.findByRole("radio", { name: "8:30 am, morning, open" })).toBeInTheDocument()
  })

  it("opens a later week when the next opening is there", async () => {
    const user = userEvent.setup()
    renderWeeks()
    await user.click(screen.getByRole("button", { name: "Next week" }))
    await screen.findByRole("radio", { name: "9:30 am, morning, open" })
    await user.click(screen.getByRole("radio", { name: "Friday 18 December, booked" }))
    expect(await screen.findByText("This day is booked.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Show Saturday" }))
    expect(screen.getByText("16–22 December")).toBeInTheDocument()
    expect(await screen.findByRole("radio", { name: "2:00 pm, afternoon, open" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Saturday 19 December, 1 opening" })).toHaveAttribute(
      "aria-checked",
      "true",
    )
  })
})
