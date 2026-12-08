import { AppointmentPreview } from "./preview"

export default function Page() {
  return (
    <>
      <header className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-8">
        <p className="text-sm text-muted">healthcare-ui</p>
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
