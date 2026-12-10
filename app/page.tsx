import { cacheLife } from "next/cache"
import { buildSchedule, previewVisit, todayIn } from "@/lib/mock-schedule"
import { AppointmentPreview } from "./preview"

const SOURCE_URL = "https://github.com/sergushkincom/healthcare-ui"

/**
 * The demo week starts tomorrow in the clinic's time zone. The result is cached
 * for an hour, so the page stays prerendered and still rolls over each day.
 */
async function getDemoSchedule() {
  "use cache"
  cacheLife("hours")
  return buildSchedule(todayIn(previewVisit.timeZone, Date.now()))
}

export default async function Page() {
  const schedule = await getDemoSchedule()

  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl items-baseline justify-between gap-4 px-4 pt-6 sm:px-8">
        <p className="text-sm text-muted">healthcare-ui</p>
        <a
          href={SOURCE_URL}
          className="text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          Source on GitHub
        </a>
      </header>
      <main className="mx-auto w-full min-w-0 max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
        <AppointmentPreview schedule={schedule} />
      </main>
      <footer className="mx-auto w-full max-w-5xl px-4 pb-10 sm:px-8">
        <p className="max-w-sm text-sm text-muted">
          Fictional clinic. This preview does not book a real visit.
        </p>
      </footer>
    </>
  )
}
