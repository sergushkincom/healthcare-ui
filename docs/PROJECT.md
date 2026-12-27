# healthcare-ui

## Goals

A small set of interface components for healthtech and wellness products. The first one is an appointment time picker: choose a day, see which times are open and which are taken, pick one, and confirm it.

The home page is the live demo: https://healthcare-ui.sergushkin.dev (Cloudflare Pages, static export of `main`).

## Audience

People building patient-facing booking flows, and anyone reviewing the component in the preview. The person using the picker is a patient choosing a visit, not a clinic administrator editing a schedule.

## What is done

- Next.js app with the preview on `/`, deployed on Cloudflare Pages and linked from the README.
- Demo dates that roll forward: the week starts tomorrow in the clinic's time zone, skips Sunday, and the third day is always fully booked. The schedule is computed in the browser from today's date, so a static export does not freeze the week on the day the site was built.
- Previous week and Next week on the picker. The preview offers four weeks of fictional openings. The first week still starts tomorrow; later weeks use the same day patterns.
- `AppointmentPicker`, with loading, a booked day, a selected time, a confirmed receipt, and a failed load. Switching days reveals the times in a short stagger. The receipt can download a calendar file or return to the picker.
- Keyboard use: arrows move through days and times, Enter or Space picks a time, then Confirm.
- Screen reader names for days and times, a live region for results, and visible text for open, unavailable, full, and selected. State is not carried by color alone.
- Fictional clinic, clinician, and patient. No contact details.
- A thin footer stays at the bottom of the screen, with the MIT line, GitHub, README, and a link to sergushkin.dev. On a phone it sits under the confirm bar.
- The clinic's time zone, named next to the times, in the summary, and on the confirmed receipt.
- Light and dark themes from the same tokens.
- Tests for the picker and the date formatting, plus Playwright + axe checks of every demo state in light, dark, and mobile, a reduced-motion check, and a 390px layout check.

## What is next

- An intake form and a care-plan summary, in the same visual system.
- A way for the picker to start from a chosen date, and to show a visit that was already confirmed.
- Publishable package entry, if this should be installed rather than copied.
- Open: which component comes second, and whether this stays a preview app or becomes a package.

## Hosting

Cloudflare Pages at https://healthcare-ui.sergushkin.dev. Static export only. Build command `npm run build`, output directory `out`. No server code.

## Constraints

- Mock data only. No real people, clinics, companies, emails, or phone numbers.
- The preview must not claim a visit was sent anywhere. Confirmation is local.
- Keep the dependency list small. Add a shadcn primitive through the CLI when a later component needs a dialog, field, or toast. This picker is custom because a day book is not a stock calendar.
- Respect `prefers-reduced-motion`. Motion is limited to the slot stagger, the confirmed receipt, and the return to the picker, and it is skipped when reduced motion is requested.
- MIT license. Fonts stay under their own SIL Open Font Licenses.
- Do not commit secrets. There are no environment variables for this preview.

## Design

The preview is a clinic day book on a cool plaster wall: a paper sheet for the days and times, and the chosen time set large in serif beside it. Atkinson Hyperlegible is the interface type because it was drawn for readability. Source Serif 4 is only the clinic name and the time.

Shader backgrounds, 3D cards, and shimmer buttons do not belong on a control someone uses to pick a visit. Those libraries stay unused until a screen actually needs them.

The light wall is the default. A night wall follows the system's dark mode (`prefers-color-scheme`): the same token names in `app/globals.css` get darker values, so component code does not change. Both themes are checked by axe in CI.
