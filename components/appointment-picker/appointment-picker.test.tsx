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

    expect(screen.getByText("Checking openings…")).toBeInTheDocument()
    expect(document.querySelectorAll(".skeleton-slot")).toHaveLength(6)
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

  it("explains a booked day and jumps to the next open slot", async () => {
    const user = userEvent.setup()
    renderPicker()
    await screen.findByRole("radio", { name: "8:30 am, morning, open" })
    await user.click(screen.getByRole("radio", { name: "Friday 11 December, booked" }))
    expect(await screen.findByText(/No slots, next available:/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /Go to Sat/ }))
    const nextSlot = await screen.findByRole("radio", { name: "10:00 am, morning, selected" })
    expect(nextSlot).toHaveAttribute("aria-checked", "true")
    expect(nextSlot).toHaveFocus()
    expect(screen.getByRole("radio", { name: "Saturday 12 December, 1 opening" })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("button", { name: "Confirm 10:00 am" })).not.toHaveAttribute("aria-disabled", "true")
  })

  it("shows slot-shaped placeholders while a newly chosen day loads", async () => {
    const user = userEvent.setup()
    let resolveFriday: (slots: TimeSlot[]) => void = () => {}
    renderPicker((date) => {
      if (date === "2026-12-11") {
        return new Promise((resolve) => {
          resolveFriday = resolve
        })
      }
      return Promise.resolve(byDate[date] ?? [])
    })
    await screen.findByRole("radio", { name: "8:30 am, morning, open" })
    await user.click(screen.getByRole("radio", { name: "Friday 11 December, booked" }))
    expect(screen.getByText("Checking openings…")).toBeInTheDocument()
    expect(document.querySelectorAll(".skeleton-slot")).toHaveLength(6)
    resolveFriday(byDate["2026-12-11"])
    expect(await screen.findByText(/No slots, next available:/)).toBeInTheDocument()
  })

  it("moves between days and times with the keyboard", async () => {
    const user = userEvent.setup()
    renderPicker()
    const wednesday = await screen.findByRole("radio", { name: "Wednesday 9 December, 2 openings" })
    wednesday.focus()
    await user.keyboard("{ArrowRight}")
    expect(await screen.findByText(/No slots, next available:/)).toBeInTheDocument()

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
