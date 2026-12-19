import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"

// Fails a pull request if the preview would need a server:
// middleware or proxy, force-dynamic SSR, an Edge OG route, or
// Next.js image optimization without images.unoptimized.
const root = process.cwd()
const built = process.argv.includes("--built")
const errors = []

const skipDirs = new Set([
  ".git",
  ".next",
  "out",
  "node_modules",
  "coverage",
  "test-results",
  "playwright-report",
  "blob-report",
])

const sourceExts = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"])
const ogBases = new Set(["opengraph-image", "twitter-image"])

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    if (skipDirs.has(name)) continue
    const full = path.join(dir, name)
    const info = statSync(full)
    if (info.isDirectory()) walk(full, files)
    else files.push(full)
  }
  return files
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1")
}

function readJson(relative) {
  const file = path.join(root, relative)
  if (!existsSync(file)) return null
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch {
    return null
  }
}

const middlewareNames = ["middleware", "proxy"]
const middlewareExts = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]
for (const dir of ["", "src"]) {
  for (const name of middlewareNames) {
    for (const ext of middlewareExts) {
      const file = path.join(root, dir, `${name}${ext}`)
      if (existsSync(file)) {
        errors.push(`${path.relative(root, file)} runs on every visit. Remove it.`)
      }
    }
  }
}

const files = walk(root)

for (const file of files) {
  const ext = path.extname(file)
  if (!sourceExts.has(ext)) continue
  const rel = path.relative(root, file)
  if (rel === "scripts/cost-guard.mjs") continue
  const text = stripComments(readFileSync(file, "utf8"))

  if (/\bdynamic\s*=\s*["']force-dynamic["']/.test(text)) {
    errors.push(`${rel} sets force-dynamic. Routes in this preview must stay static.`)
  }

  const base = path.basename(file, ext)
  if (ogBases.has(base) && /runtime\s*=\s*["'](?:edge|experimental-edge)["']/.test(text)) {
    errors.push(`${rel} is an Edge OG route. Generate the image at build time.`)
  }
}

const configCandidates = ["next.config.ts", "next.config.mts", "next.config.mjs", "next.config.js"]
const configFile = configCandidates.find((name) => existsSync(path.join(root, name)))
if (!configFile) {
  errors.push('Missing next.config. Static export needs output: "export" and images.unoptimized.')
} else {
  const config = stripComments(readFileSync(path.join(root, configFile), "utf8"))
  if (!/output\s*:\s*["']export["']/.test(config)) {
    errors.push(`${configFile} must set output: "export".`)
  }
  if (!/unoptimized\s*:\s*true/.test(config)) {
    errors.push(
      `${configFile} must set images.unoptimized to true. Default image optimization needs a server.`,
    )
  }
}

if (built) {
  if (!existsSync(path.join(root, "out", "index.html"))) {
    errors.push("npm run build did not write out/index.html.")
  }

  for (const entry of ["functions", "_worker.js", "out/functions", "out/_worker.js"]) {
    if (existsSync(path.join(root, entry))) {
      errors.push(`${entry} would run as a Cloudflare Pages Function or Worker.`)
    }
  }

  const middlewareManifest = readJson(".next/server/middleware-manifest.json")
  const middlewareEntry = middlewareManifest?.middleware?.["/"]
  if (middlewareEntry && (middlewareEntry.files?.length || middlewareEntry.name)) {
    errors.push("The build includes middleware. Remove it.")
  }

  const functionsManifest = readJson(".next/server/functions-config-manifest.json")
  if (functionsManifest?.functions?.["/_middleware"]) {
    errors.push("The build includes a proxy. Remove it.")
  }
}

if (errors.length > 0) {
  console.error("Cost guard failed:")
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}

console.log(
  built
    ? "Cost guard passed. The build is a static export with no server routes."
    : "Cost guard passed. No middleware, proxy, force-dynamic SSR, Edge OG route, or unguarded image optimization.",
)
