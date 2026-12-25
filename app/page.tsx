import { SiteFooter } from "@/components/site-footer"
import { AppointmentPreview } from "./preview"

const SOURCE_URL = "https://github.com/sergushkincom/healthcare-ui"

export default function Page() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="mx-auto flex w-full max-w-5xl shrink-0 items-baseline justify-between gap-4 px-4 pt-6 sm:px-8">
        <p className="text-sm text-muted">healthcare-ui</p>
        <a
          href={SOURCE_URL}
          className="text-sm text-muted underline underline-offset-4 hover:text-ink"
        >
          Source on GitHub
        </a>
      </header>
      <main className="mx-auto flex min-h-0 w-full min-w-0 max-w-5xl flex-1 flex-col overflow-y-auto px-4 pt-6 sm:px-8 sm:pt-10">
        <AppointmentPreview />
        <p className="mt-8 mb-6 max-w-sm shrink-0 text-sm text-muted lg:mb-10">
          Fictional clinic. This preview does not book a real visit.
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
