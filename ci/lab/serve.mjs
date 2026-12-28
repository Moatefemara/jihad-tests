// Static server for the site, with byte ranges and a stand-in for /api/hear.
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css", json: "application/json", txt: "text/plain; charset=utf-8", png: "image/png", jpg: "image/jpeg", ttf: "font/ttf", webmanifest: "application/manifest+json", svg: "image/svg+xml", mp3: "audio/mpeg", wasm: "application/wasm", wav: "audio/wav" };
export const hear = { queue: [], calls: 0 };
export function serve(web, port, extra) {
  return http.createServer((q, r) => {
    let u = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (u === "/api/hear" && q.method === "POST") { let n = 0; q.on("data", d => n += d.length); q.on("end", () => { hear.calls++; r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify({ text: hear.queue.shift() || "" })); }); return; }
    if (u.endsWith("/")) u += "index.html"; const root = u.startsWith("/lab/") ? extra : typeof web === "function" ? web(u) : web, f = path.join(root, path.normalize(u.replace(/^\/lab\//, "/")));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const size = fs.statSync(f).size, g = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ""), hd = { "content-type": MIME[f.split(".").pop()] || "application/octet-stream", "accept-ranges": "bytes" };
    if (g) { const s = +g[1], e = Math.min(size - 1, g[2] ? +g[2] : size - 1); r.writeHead(206, { ...hd, "content-range": `bytes ${s}-${e}/${size}`, "content-length": e - s + 1 }); return fs.createReadStream(f, { start: s, end: e }).pipe(r); }
    r.writeHead(200, { ...hd, "content-length": size }); fs.createReadStream(f).pipe(r);
  }).listen(port, "0.0.0.0");
}
