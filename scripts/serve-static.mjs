import { closeSync, createReadStream, existsSync, openSync, readSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, sep } from "node:path"

const root = join(process.cwd(), "out")
const port = Number(process.env.PORT || 3000)
const host = process.env.HOST || "127.0.0.1"

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".map": "application/json",
}

function contentType(file) {
  const known = types[extname(file)]
  if (known) return known
  // Next writes /opengraph-image with no extension. Sniff so local serving
  // matches the Content-Type in public/_headers.
  const fd = openSync(file, "r")
  const header = Buffer.alloc(8)
  try {
    readSync(fd, header, 0, 8, 0)
  } finally {
    closeSync(fd)
  }
  if (header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47) {
    return "image/png"
  }
  return "application/octet-stream"
}

function resolveFile(urlPath) {
  let pathname = "/"
  try {
    pathname = decodeURIComponent(new URL(urlPath || "/", "http://localhost").pathname)
  } catch {
    return null
  }

  const rel = pathname.replace(/^\/+/, "")
  if (rel.split("/").includes("..")) return null

  const base = join(root, rel)
  const prefix = root.endsWith(sep) ? root : root + sep
  if (base !== root && !base.startsWith(prefix)) return null

  if (rel && existsSync(base) && statSync(base).isFile()) return base

  const candidates = []
  if (rel && !extname(base)) candidates.push(`${base}.html`)
  candidates.push(join(rel ? base : root, "index.html"))
  for (const file of candidates) {
    if (existsSync(file) && statSync(file).isFile()) return file
  }
  return null
}

if (!existsSync(join(root, "index.html"))) {
  console.error("Missing out/index.html. Run npm run build first.")
  process.exit(1)
}

const server = createServer((request, response) => {
  const file = resolveFile(request.url || "/")
  if (!file) {
    const missing = join(root, "404.html")
    if (existsSync(missing)) {
      response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" })
      createReadStream(missing).pipe(response)
      return
    }
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" })
    response.end("Not found")
    return
  }

  const type = contentType(file)
  response.writeHead(200, { "Content-Type": type })
  if (request.method === "HEAD") {
    response.end()
    return
  }
  createReadStream(file).pipe(response)
})

server.listen(port, host, () => {
  console.log(`Serving out/ at http://${host}:${port}`)
})
