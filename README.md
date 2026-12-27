# healthcare-ui

**Live demo: [healthcare-ui.sergushkin.dev](https://healthcare-ui.sergushkin.dev)**

[![CI](https://github.com/sergushkincom/healthcare-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/sergushkincom/healthcare-ui/actions/workflows/ci.yml)

React component library for healthtech and wellness products — booking flows, intake forms, care plans, appointment pickers, and more.

**Status:** In progress. The first component is an appointment time picker. Any data is mock-only — no real patient data.

Book a fictional visit with the mouse, the keyboard, or on a phone. The demo week always starts tomorrow (Berlin time), so it never shows dates that have passed. Previous week and Next week move through the following weeks.

## Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The page is a fictional visit at Linden & Howe. Nothing is booked, and the names are invented.

## Appointment picker

```tsx
import { AppointmentPicker } from "@/components/appointment-picker/appointment-picker"

<AppointmentPicker
  clinicName="Linden & Howe"
  clinicianName="Dr. Maren Cho"
  visitLabel="New patient visit"
  durationMinutes={30}
  patientName="Avery Quinn"
  timeZone="Europe/Berlin"
  days={days}
  loadDay={loadDay}
  onConfirm={(visit) => {
    // visit.date is YYYY-MM-DD, visit.slot is the chosen time
  }}
/>
```

`days` lists the dates a person can look at, with how many openings each one has. The picker shows six days at a time. When `days` has more than six dates, Previous week and Next week move through the rest. `loadDay` returns the slots for one date. A slot is `{ id, minutes, available }`, with `minutes` counted from midnight. `timeZone` is the clinic's IANA zone; the picker names it ("Times in Central European Time (Berlin)") next to the times, in the summary, and on the confirmed receipt. The picker shows loading, a booked day, a selected time, and a confirmed time, in light and dark (it follows the system setting). After a day change, the times appear one after another. Confirming a time opens a receipt with the visit details, a calendar download, and Reschedule.

## Accessibility

- Days and times are radio groups: arrow keys move, Enter or Space picks, then a separate Confirm.
- Open, unavailable, full, and selected are written as text, not shown by color alone.
- A live region announces loading, booked days, and the chosen time.
- With reduced motion turned on in the system, the times, the confirmed receipt, the return to the picker, and the loading bars do not animate.
- The demo fits a 390px phone screen without sideways scrolling.
- The project footer stays at the bottom of the screen, with GitHub, the README, and a link to the author. On a phone it sits under the confirm bar.
- Every pull request runs [axe](https://github.com/dequelabs/axe-core) through Playwright on each demo state (times loaded, time selected, booked day, confirmed) in light, dark, and a phone viewport. A serious or critical violation fails CI. The same run checks reduced motion and the 390px layout.

## Scripts

- `npm run dev` — preview
- `npm test` — unit tests
- `npm run lint` — lint
- `npm run typecheck` — TypeScript
- `npm run build` — static export into `out`
- `npm start` — serve that export (after the build)
- `npm run test:e2e` — Playwright + axe on the demo (run `npx playwright install chromium` once)

## Credits

The interface type is [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) (Braille Institute, SIL Open Font License). The clinic name and the chosen time use [Source Serif 4](https://github.com/adobe-fonts/source-serif) (Adobe, SIL Open Font License). Both are self-hosted by `next/font`. The component code in this repo is original.

## License

MIT, see [LICENSE](LICENSE).
