import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

/**
 * axe runs on every state a patient can reach in the demo, in light and dark.
 * Serious and critical violations fail CI.
 */

async function expectNoBlockingViolations(page: Page, state: string) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const blocking = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  )
  expect(blocking, `Blocking accessibility violations (${state}):\n${formatViolations(blocking)}`).toEqual([])
}

async function openDemo(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" })
  await expect(page.locator("main")).toBeVisible()
  // Wait for the first day's slots so axe sees the real list, not the skeleton.
  await expect(page.getByRole("radio", { name: /8:30 am, morning, open/ })).toBeVisible()
}

test.describe("appointment picker demo", () => {
  test("has no serious or critical axe violations with times loaded", async ({ page }) => {
    await openDemo(page)
    await expectNoBlockingViolations(page, "times loaded")
  })

  test("has no serious or critical axe violations with a time selected", async ({ page }) => {
    await openDemo(page)
    await page.getByRole("radio", { name: /8:30 am, morning, open/ }).click()
    await expect(page.getByRole("button", { name: "Confirm 8:30 am" })).toBeVisible()
    await expectNoBlockingViolations(page, "time selected")
  })

  test("has no serious or critical axe violations on a booked day", async ({ page }) => {
    await openDemo(page)
    await page.getByRole("radio", { name: /Friday 11 December, booked/ }).click()
    await expect(page.getByText("This day is booked.")).toBeVisible()
    await expectNoBlockingViolations(page, "booked day")
  })

  test("has no serious or critical axe violations once confirmed", async ({ page }) => {
    await openDemo(page)
    await page.getByRole("radio", { name: /8:30 am, morning, open/ }).click()
    await page.getByRole("button", { name: "Confirm 8:30 am" }).click()
    await expect(page.getByRole("heading", { name: "Time confirmed" })).toBeFocused()
    await expectNoBlockingViolations(page, "confirmed")
  })

  test("can be booked with the keyboard alone and names the time zone", async ({ page, isMobile }) => {
    test.skip(isMobile, "Keyboard path is checked on desktop.")
    await openDemo(page)
    await expect(page.getByText("Times in Central European Time (Berlin)")).toBeVisible()

    const wednesday = page.getByRole("radio", { name: /Wednesday 9 December/ })
    await wednesday.focus()
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("radio", { name: /Thursday 10 December/ })).toHaveAttribute("aria-checked", "true")

    // Tab leaves the day group and lands on the first time.
    await expect(page.getByRole("radio", { name: /9:00 am, morning, open/ })).toBeVisible()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("radio", { name: /9:00 am, morning, open/ })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(page.getByRole("radio", { name: /9:30 am, morning, unavailable/ })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Space")
    await expect(page.getByRole("radio", { name: /10:00 am, morning, selected/ })).toHaveAttribute("aria-checked", "true")

    await page.keyboard.press("Tab")
    await expect(page.getByRole("button", { name: "Confirm 10:00 am" })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("heading", { name: "Time confirmed" })).toBeFocused()
    await expect(page.getByText("Central European Time (Berlin)", { exact: true })).toBeVisible()
  })
})

function formatViolations(
  violations: ReadonlyArray<{
    id: string
    impact?: string | null
    description: string
    nodes: ReadonlyArray<{ target: unknown }>
  }>,
) {
  if (violations.length === 0) return "none"
  return violations
    .map((violation) => {
      const targets = violation.nodes.map((node) => JSON.stringify(node.target)).join(", ")
      return `- ${violation.id} (${violation.impact ?? "unknown"}): ${violation.description} [${targets}]`
    })
    .join("\n")
}
