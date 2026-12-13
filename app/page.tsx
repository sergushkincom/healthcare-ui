import { AppointmentPreview } from "./preview"

const SOURCE_URL = "https://github.com/sergushkincom/healthcare-ui"

export default function Page() {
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
        <AppointmentPreview />
      </main>
      <footer className="mx-auto w-full max-w-5xl px-4 pb-10 sm:px-8">
        <p className="max-w-sm text-sm text-muted">
          Fictional clinic. This preview does not book a real visit.
        </p>
      </footer>
    </>
  )
}
