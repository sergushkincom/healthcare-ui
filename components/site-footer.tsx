const REPO = "https://github.com/sergushkincom/healthcare-ui"

const linkClass =
  "inline-flex min-h-8 items-center gap-1 rounded-sm underline-offset-2 hover:text-ink hover:underline"

/** Who made this and where the code is. One thin row under the preview, never over it. */
export function SiteFooter() {
  return (
    <footer className="site-footer flex shrink-0 items-center justify-between gap-3 border-t border-rule bg-wall px-3 text-[12px] text-muted">
      <p className="hidden min-w-0 truncate sm:block">MIT licensed · Design prototype</p>
      <nav
        aria-label="About this project"
        className="flex min-w-0 items-center gap-3 max-sm:w-full max-sm:justify-between sm:ml-auto sm:gap-4"
      >
        <a href={REPO} target="_blank" rel="noreferrer" className={linkClass}>
          <GitHubMark />
          GitHub
        </a>
        <a href={`${REPO}#readme`} target="_blank" rel="noreferrer" className={linkClass}>
          <ReadmeMark />
          README
        </a>
        <a
          href="https://sergushkin.dev"
          target="_blank"
          rel="noreferrer"
          className={`${linkClass} min-w-0 gap-0.5`}
        >
          <span className="truncate">
            Built by <span className="text-ink">Denys Sergushkin</span>
          </span>
          <ArrowUpRightMark />
        </a>
      </nav>
    </footer>
  )
}

/** GitHub's mark (Octicons, MIT). */
function GitHubMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-3.5 shrink-0">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

function ReadmeMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="size-3.5 shrink-0"
    >
      <path d="M2.5 3.25h4.25A1.75 1.75 0 0 1 8.5 5v8.25H4.25A1.75 1.75 0 0 0 2.5 15V3.25Z" />
      <path d="M13.5 3.25H9.25A1.75 1.75 0 0 0 7.5 5v8.25h4.25A1.75 1.75 0 0 1 13.5 15V3.25Z" />
    </svg>
  )
}

function ArrowUpRightMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className="size-3 shrink-0"
    >
      <path d="M5 11 11 5M6.5 5H11v4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
