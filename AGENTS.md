# healthcare-ui

This repo is a small React component library for healthtech products, plus a Next.js preview. Read `docs/PROJECT.md` before adding a component.

## Commands

- `npm run dev` — preview at http://localhost:3000
- `npm test`
- `npm run lint`
- `npm run typecheck`
- `npm run build`

## Product rules

- Fictional data only. Do not add real patient data, real clinic names, emails, or phone numbers.
- The preview must not pretend a visit was booked with a real clinic.
- Keep dependencies few. Prefer semantic HTML over a new library.
- When a later screen needs a button, dialog, field, or toast primitive, add it with the shadcn CLI and follow that project's composition rules. Do not hand-roll those primitives, and do not add motion or shader kits for decoration.
- New interface work should stay calm and specific to care, readable, and keyboard accessible.

## Accessibility

- Name controls by what a patient would say. Open, unavailable, full, selected, and confirmed must be text, not color alone.
- Days and times are radio groups. Arrow keys move, Enter or Space picks a time, then a separate confirm action.
- Keep a visible focus style. Do not remove outlines without a replacement.
- Honor `prefers-reduced-motion`. Do not add looping or entrance motion on every region.
- Loading, empty, error, selected, and confirmed each need a clear state.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS. The appointment picker is a client component. Pass serializable props from server components; do not pass functions across the server boundary except inside a client preview.

Read `node_modules/next/dist/docs/` before changing framework code. This Next.js version differs from older training data.

## Hosting

Cloudflare Pages at https://healthcare-ui.pages.dev. Static export only (`output: 'export'`). Build command `npm run build`, output directory `out`. The old Vercel URL (https://healthcare-ui-sage.vercel.app) stays up for now. Do not add server code: no API routes, middleware, server actions, ISR, Pages Functions (`functions/`), or `_worker.js`. The `cost-guard` workflow fails a pull request that adds `middleware.ts` or `proxy.ts`, `force-dynamic` rendering, an Edge OG route, or image optimization without `images.unoptimized`.

## Git

Commit as Denys Sergushkin when he is the author of the change. Do not commit secrets, `.next`, or `node_modules`.

[DENYS: add anything else you want agents to follow in this repo.]

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
