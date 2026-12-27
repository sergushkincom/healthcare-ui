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
    // The demo week rolls forward daily; the third day is always fully booked.
    await page.getByRole("radio", { name: /, booked$/ }).click()
    await expect(page.getByText("This day is booked.")).toBeVisible()
    await expectNoBlockingViolations(page, "booked day")
  })

  test("has no serious or critical axe violations once confirmed", async ({ page }) => {
    await openDemo(page)
    await page.getByRole("radio", { name: /8:30 am, morning, open/ }).click()
    await page.getByRole("button", { name: "Confirm 8:30 am" }).click()
    await expect(page.getByRole("heading", { name: "Time confirmed" })).toBeFocused()
    await expect(page.getByRole("button", { name: "Add to calendar (.ics)" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Reschedule" })).toBeVisible()
    await expectNoBlockingViolations(page, "confirmed")
  })

  test("downloads a calendar file and can reschedule", async ({ page }) => {
    await openDemo(page)
    await page.getByRole("radio", { name: /8:30 am, morning, open/ }).click()
    await page.getByRole("button", { name: "Confirm 8:30 am" }).click()
    await expect(page.getByRole("heading", { name: "Time confirmed" })).toBeVisible()

    const downloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Add to calendar (.ics)" }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/^visit-\d{4}-\d{2}-\d{2}-0830\.ics$/)

    await page.getByRole("button", { name: "Reschedule" }).click()
    await expect(page.getByRole("heading", { name: "Choose a time" })).toBeVisible()
    await expect(page.getByRole("radio", { name: /8:30 am, morning, open/ })).toBeVisible()
  })

  test("can be booked with the keyboard alone and names the time zone", async ({ page, isMobile }) => {
    test.skip(isMobile, "Keyboard path is checked on desktop.")
    await openDemo(page)
    await expect(page.getByText("Times in Central European Time (Berlin)")).toBeVisible()

    const dayRadios = page.getByRole("radiogroup", { name: "Choose a day" }).getByRole("radio")
    await dayRadios.nth(0).focus()
    await page.keyboard.press("ArrowRight")
    await expect(dayRadios.nth(1)).toHaveAttribute("aria-checked", "true")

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

  test("drops all motion when the system asks for reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/", { waitUntil: "domcontentloaded" })
    const skeleton = page.locator(".skeleton-bar").first()
    if (await skeleton.count()) {
      await expect(skeleton).toHaveCSS("animation-name", "none")
    }
    const slot = page.getByRole("radio", { name: /8:30 am, morning, open/ })
    await expect(slot).toBeVisible()
    await expect(slot).toHaveCSS("animation-name", "none")
    await slot.click()
    await page.getByRole("button", { name: "Confirm 8:30 am" }).click()
    await expect(page.locator(".slip-enter")).toHaveCSS("animation-name", "none")
    await page.getByRole("button", { name: "Reschedule" }).click()
    await expect(page.locator(".picker-return")).toHaveCSS("animation-name", "none")
  })

  test("fits a 390px phone without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openDemo(page)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test("pages to the following week and back", async ({ page }) => {
    await openDemo(page)
    const firstDay = page.getByRole("radiogroup", { name: "Choose a day" }).getByRole("radio").nth(0)
    const firstDayName = await firstDay.getAttribute("aria-label")
    expect(firstDayName).toBeTruthy()

    await expect(page.getByRole("button", { name: "Previous week" })).toBeDisabled()
    await page.getByRole("button", { name: "Next week" }).click()
    await expect(page.getByRole("radio", { name: firstDayName! })).toHaveCount(0)
    await expect(page.getByRole("radio", { name: /8:30 am, morning, open/ })).toBeVisible()
    await expect(page.getByRole("button", { name: "Previous week" })).toBeEnabled()

    await page.getByRole("button", { name: "Previous week" }).click()
    await expect(page.getByRole("radio", { name: firstDayName! })).toBeVisible()
    await expect(page.getByRole("radio", { name: /8:30 am, morning, open/ })).toBeVisible()
  })

  test("has no serious or critical axe violations on the following week", async ({ page }) => {
    await openDemo(page)
    await page.getByRole("button", { name: "Next week" }).click()
    await expect(page.getByRole("radio", { name: /8:30 am, morning, open/ })).toBeVisible()
    await expectNoBlockingViolations(page, "following week")
  })

  test("fits a 390px phone on the following week without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openDemo(page)
    await page.getByRole("button", { name: "Next week" }).click()
    await expect(page.getByRole("radio", { name: /8:30 am, morning, open/ })).toBeVisible()
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test("keeps the project footer on screen and linked to the repo", async ({ page }) => {
    await openDemo(page)
    const footer = page.getByRole("contentinfo")
    await expect(footer).toBeVisible()
    await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/sergushkincom/healthcare-ui",
    )
    await expect(footer.getByRole("link", { name: "README" })).toHaveAttribute(
      "href",
      "https://github.com/sergushkincom/healthcare-ui#readme",
    )
    await expect(footer.getByRole("link", { name: /Built by Denys Sergushkin/ })).toHaveAttribute(
      "href",
      "https://sergushkin.dev",
    )
    await expect(page.getByText("Fictional clinic. This preview does not book a real visit.")).toHaveCount(1)

    const footerBox = await footer.boundingBox()
    const viewport = page.viewportSize()
    expect(footerBox).not.toBeNull()
    expect(viewport).not.toBeNull()
    expect(footerBox!.y + footerBox!.height).toBeGreaterThan(viewport!.height - 2)
    expect(footerBox!.y).toBeGreaterThan(viewport!.height / 2)
  })

  test("stacks the footer under the phone confirm bar", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The confirm bar sticks to the bottom only on a phone.")
    await openDemo(page)
    const confirm = page.getByRole("button", { name: "Confirm time" })
    const bar = page.locator(".choice-bar")
    const footer = page.getByRole("contentinfo")
    await expect(confirm).toBeVisible()
    await expect(footer).toBeVisible()

    const confirmBox = await confirm.boundingBox()
    const barBox = await bar.boundingBox()
    const footerBox = await footer.boundingBox()
    expect(confirmBox).not.toBeNull()
    expect(barBox).not.toBeNull()
    expect(footerBox).not.toBeNull()
    expect(confirmBox!.y + confirmBox!.height).toBeLessThanOrEqual(footerBox!.y + 1)
    expect(footerBox!.y - (barBox!.y + barBox!.height)).toBeLessThanOrEqual(2)
    expect(footerBox!.y + footerBox!.height).toBeGreaterThan((page.viewportSize()?.height ?? 0) - 2)
  })

  test("shows the confirmed receipt after scrolling the times", async ({ page }) => {
    await openDemo(page)
    await page.getByRole("radio", { name: /4:00 pm, afternoon, open/ }).scrollIntoViewIfNeeded()
    await page.getByRole("radio", { name: /8:30 am, morning, open/ }).click()
    await page.getByRole("button", { name: "Confirm 8:30 am" }).click()
    const heading = page.getByRole("heading", { name: "Time confirmed" })
    await expect(heading).toBeVisible()
    const headingBox = await heading.boundingBox()
    const slipBox = await page.locator(".slip").boundingBox()
    expect(headingBox).not.toBeNull()
    expect(slipBox).not.toBeNull()
    expect(headingBox!.y).toBeGreaterThanOrEqual(0)
    expect(slipBox!.y).toBeGreaterThanOrEqual(0)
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
