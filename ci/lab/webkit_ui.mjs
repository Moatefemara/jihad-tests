// Every screen in WebKit (Safari's engine) at iPhone sizes. Not a real iPhone.
import fs from "node:fs"; import { webkit, devices } from "playwright"; import { serve } from "./serve.mjs";
const [web, out] = process.argv.slice(2); fs.mkdirSync(out + "/s", { recursive: true }); serve(web, 8123, out);
const S = JSON.parse(fs.readFileSync(new URL("../site/screens.json", import.meta.url), "utf8")), bad = [], b = await webkit.launch(); let done = 0;
async function worker(list, dev, tag) {
  const c = await b.newContext({ ...devices[dev], locale: "ar-EG", timezoneId: "Africa/Cairo" }), p = await c.newPage(); let errs = []; p.on("pageerror", e => errs.push("error: " + e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load|net::|CORS|access control|Could not connect|WebSocket/i.test(m.text())) errs.push("console: " + m.text().slice(0, 160)); });
  const open = async () => { await p.goto("http://localhost:8123/app/"); await p.waitForFunction(() => typeof App !== "undefined" && App.stack.length > 0); await p.evaluate(() => document.documentElement.classList.add("noanim")); }; await open();
  for (const s of list) { errs = []; try {
    await p.evaluate(c => { document.querySelectorAll(".sheet,.sheet-bg,.fjw,.splash").forEach(e => e.remove()); try { FajrWake.on = false; if (Player.mode) Player.stop(); } catch (e) {} return (0, eval)("(async()=>{" + c + "})()"); }, s.c); await p.waitForFunction(() => !document.querySelector("#main .loading"), null, { timeout: 20000 }).catch(() => errs.push("still loading")); await p.waitForTimeout(s.w || 450);
    const r = await p.evaluate(() => { const m = document.getElementById("main"), v = document.documentElement.clientWidth, o = []; if (document.scrollingElement.scrollWidth > v + 1) o.push("page wide"); if (m.scrollWidth > m.clientWidth + 1) o.push("main " + m.scrollWidth + ">" + m.clientWidth); const f = [...document.querySelectorAll("input,textarea,select")].filter(e => e.offsetParent && !/checkbox|radio|range|file|hidden/.test(e.type) && parseFloat(getComputedStyle(e).fontSize) < 16); if (f.length) o.push("input under 16px (iPhone zooms in)"); return [o, m.innerText]; });
    r[0].forEach(x => errs.push(x)); if (/حصلت مشكلة في عرض|تعذّر التحميل|تعذّر تحميل/.test(r[1])) errs.push("screen says it failed"); await p.screenshot({ path: `${out}/s/${tag}-${String(s.i).padStart(3, "0")}-${s.n}.jpg`, type: "jpeg", quality: 60 });
  } catch (e) { errs.push("failed: " + String(e.message).slice(0, 160)); await open().catch(() => {}); } done++; errs.forEach(x => bad.push(`${tag} ${s.n}: ${x}`)); } await c.close();
}
S.forEach((s, i) => s.i = i + 1); const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null, L = only ? S.filter(s => only.test(s.n)) : S;
await Promise.all([0, 1, 2].map(k => worker(L.filter((_, i) => i % 3 === k), "iPhone 15", "iphone")).concat(worker(L.filter(s => /^tab-|Hifz-home|HifzSession|M-bars|M-1441-p50|TimesScreen|RepeatCoach/.test(s.n)), "iPhone SE (3rd gen)", "small")));
await b.close(); console.log(done, "screens in WebKit;", bad.length, "problems"); bad.forEach(x => console.log(" - " + x)); process.exit(0);
