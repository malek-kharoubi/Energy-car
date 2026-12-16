// Local preview: a plain static server that behaves like GitHub Pages / any static host
// (folders with index.html, /flotte → /flotte/, 404.html). No login server: the admin page is encrypted.
// Run from the energy-rentacar folder:
//   node tools/dev-server.mjs                                  → http://localhost:8765/
//   BASE_PATH=/energy-rentacar node tools/dev-server.mjs       → http://localhost:8765/energy-rentacar/  (like a GitHub Pages project site)
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "docs");
const PORT = +(process.env.PORT || 8765);
const BASE = ("/" + (process.env.BASE_PATH || "").replace(/^\/+|\/+$/g, "") + "/").replace(/\/+/g, "/");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".md": "text/plain; charset=utf-8", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8" };

const isFile = async (f) => { try { return (await stat(f)).isFile(); } catch { return false; } };
const isDir = async (f) => { try { return (await stat(f)).isDirectory(); } catch { return false; } };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const send = async (code, file, extra = {}) => { res.writeHead(code, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store", ...extra }); res.end(await readFile(file)); };
  const notFound = async () => (await isFile(path.join(ROOT, "404.html"))) ? send(404, path.join(ROOT, "404.html")) : (res.writeHead(404), res.end("Not found"));
  let p; try { p = decodeURIComponent(url.pathname); } catch { return notFound(); }
  if (!p.startsWith(BASE)) { if (p + "/" === BASE) { res.writeHead(301, { Location: BASE }); return res.end(); } return notFound(); }
  const rel = p.slice(BASE.length);
  const f = path.join(ROOT, path.normalize("/" + rel));
  if (!f.startsWith(ROOT)) return notFound();
  if (await isDir(f)) {
    if (!p.endsWith("/")) { res.writeHead(301, { Location: p + "/" + url.search }); return res.end(); }
    return (await isFile(path.join(f, "index.html"))) ? send(200, path.join(f, "index.html")) : notFound();
  }
  return (await isFile(f)) ? send(200, f) : notFound();
}).listen(PORT, () => console.log(`Energy Car preview on http://localhost:${PORT}${BASE}   (admin: ${BASE}admin/)`));
