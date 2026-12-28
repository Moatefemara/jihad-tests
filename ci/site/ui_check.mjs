// Opens the site and every screen of the web app at phone and desktop width.
// Fails on: sideways scroll, script errors, a screen that says it could not be shown or loaded.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import puppeteer from "puppeteer-core";
const [web, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const MIME = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css", json: "application/json", txt: "text/plain; charset=utf-8", png: "image/png", jpg: "image/jpeg", ttf: "font/ttf", webmanifest: "application/manifest+json", svg: "image/svg+xml", mp3: "audio/mpeg" };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(new URL(q.url, "http://x").pathname); if (u.endsWith("/")) u += "index.html"; const f = path.join(web, path.normalize(u));
  if (!f.startsWith(web) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[f.split(".").pop()] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(8123);
const S = JSON.parse(fs.readFileSync(new URL("./screens.json", import.meta.url), "utf8"));
const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
const br = await puppeteer.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--lang=ar"] });
const bad = [], rows = []; let done = 0;
async function worker(list, size) {
  const [w, hh, tag] = size;
  const ctx = await br.createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width: w, height: hh, deviceScaleFactor: tag === "phone" ? 1.5 : 1, isMobile: tag === "phone", hasTouch: tag === "phone" }); await p.emulateTimezone("Africa/Cairo");
  let errs = []; p.on("pageerror", e => errs.push("error: " + e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_|net::|CORS|Access-Control/.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  const wide = () => p.evaluate(() => { const vw = document.documentElement.clientWidth, o = []; const d = document.scrollingElement; if (d.scrollWidth > vw + 1) o.push("page " + d.scrollWidth + ">" + vw);
    const m = document.getElementById("main"); if (m && m.scrollWidth > m.clientWidth + 1) o.push("main " + m.scrollWidth + ">" + m.clientWidth);
    if (o.length) { const inScroll = e => { for (let q = e.parentElement; q && q !== m && q !== document.body; q = q.parentElement) { const s = getComputedStyle(q).overflowX; if (s !== "visible") return true; } return false; };
      for (const e of document.querySelectorAll("body *")) { const r = e.getBoundingClientRect(); if ((r.left < -2 || r.right > vw + 2) && r.width && !inScroll(e)) { o.push(e.tagName + "." + e.className + " " + Math.round(r.left) + ".." + Math.round(r.right)); if (o.length > 5) break; } } } return o; });
  await p.goto("http://localhost:8123/", { waitUntil: "load" }); await new Promise(r => setTimeout(r, 800)); let o = await wide(); if (o.length) bad.push(tag + " front page: " + o.join(" | ")); if (tag !== "x") await p.screenshot({ path: `${out}/${tag}-000-front.jpg`, type: "jpeg", quality: 60, fullPage: list[0] && list[0].i === 1 });
  const open = async () => { await p.goto("http://localhost:8123/app/", { waitUntil: "load" }); await p.waitForFunction(() => typeof App !== "undefined" && App.stack.length > 0, { timeout: 30000 }); };
  await open();
  for (const s of list) {
    if (only && !only.test(s.n)) continue; errs = [];
    try {
      await p.evaluate(async c => { document.querySelectorAll(".sheet,.sheet-bg,.fjw,.splash").forEach(e => e.remove()); try { FajrWake.on = false; if (Player.mode) Player.stop(); } catch (e) {} await (0, eval)("(async()=>{" + c + "})()"); }, s.c);
      await p.waitForFunction(() => !document.querySelector("#main .loading"), { timeout: 20000 }).catch(() => errs.push("still loading"));
      await new Promise(r => setTimeout(r, s.w || 450));
      const o = await wide(), t = await p.evaluate(() => document.getElementById("main").innerText + [...document.querySelectorAll(".sheet")].map(e => e.innerText).join("\n"));
      if (o.length) errs.push("sideways: " + o.join(" | "));
      if (/حصلت مشكلة في عرض|تعذّر التحميل|تعذّر تحميل/.test(t)) errs.push("screen says it failed");
      if (/undefined|\bNaN\b|\[object |\bnull\b|PARATEXT|\bAUTO\b/.test(t)) errs.push("text: " + t.match(/.{0,30}(undefined|NaN|\[object |null|PARATEXT|AUTO).{0,20}/)[0]);
      if (t.trim().length < 5 && !s.canvas && !/Search/.test(s.n)) errs.push("empty screen");
      await p.screenshot({ path: `${out}/${tag}-${String(s.i).padStart(3, "0")}-${s.n}.jpg`, type: "jpeg", quality: 60 });
      rows.push({ tag, n: s.n, len: t.length, h: await p.evaluate(() => document.getElementById("main").scrollHeight), text: t.slice(0, 6000) });
    } catch (e) { errs.push("failed: " + e.message.slice(0, 200)); await open().catch(() => {}); }
    done++; for (const x of errs) bad.push(`${tag} ${s.n}: ${x}`);
  }
  await ctx.close();
}
S.forEach((s, i) => s.i = i + 1);
const jobs = []; for (const size of [[390, 844, "phone"], [1366, 800, "desktop"]]) for (let k = 0; k < 2; k++) jobs.push(worker(S.filter((_, i) => i % 2 === k), size));
jobs.push(worker([], [320, 640, "small"]));
await Promise.all(jobs); await br.close(); srv.close();
fs.writeFileSync(out + "/report.json", JSON.stringify({ bad, rows }, null, 1));
console.log(done, "screens opened;", bad.length, "problems"); for (const b of bad) console.log((process.env.STRICT ? "::error::" : " - ") + b);
process.exit(bad.some(b => /front page|screen says it failed|error:|PARATEXT/.test(b)) ? 1 : 0);
