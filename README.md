# healthcare-ui

React component library for healthtech and wellness products — booking flows, intake forms, care plans, appointment pickers, and more.

**Status:** In progress. The first component is an appointment time picker, shown on the home page. Any data is mock-only — no real patient data.

## Preview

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
  days={days}
  loadDay={loadDay}
  onConfirm={(visit) => {
    // visit.date is YYYY-MM-DD, visit.slot is the chosen time
  }}
/>
```

`days` lists the dates a person can look at, with how many openings each one has. `loadDay` returns the slots for one date. A slot is `{ id, minutes, available }`, with `minutes` counted from midnight. The picker shows loading, a booked day, a selected time, and a confirmed time.

## Scripts

- `npm run dev` — preview
- `npm test` — unit tests
- `npm run lint` — lint
- `npm run typecheck` — TypeScript
- `npm run build` — production build

## Credits

The interface type is [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) (Braille Institute, SIL Open Font License). The clinic name and the chosen time use [Source Serif 4](https://github.com/adobe-fonts/source-serif) (Adobe, SIL Open Font License). Both are self-hosted by `next/font`. The component code in this repo is original.

[DENYS: add a line here if you want the README to sound more like you.]

## License

MIT, see [LICENSE](LICENSE).
