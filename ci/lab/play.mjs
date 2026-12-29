// Does one surah, clip, ayah or episode follow the next by itself? Short sounds stand in for the recitations; Chrome and Safari's engine.
import fs from "node:fs"; import { execFileSync } from "node:child_process"; import { chromium, webkit, devices } from "playwright"; import { serve } from "./serve.mjs";
const [web, out] = process.argv.slice(2); fs.mkdirSync(out + "/s", { recursive: true }); serve(web, 8123, out); let bad = 0; const zz = ms => new Promise(r => setTimeout(r, ms));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=frequency=330:duration=3", "-ar", "44100", "-b:a", "64k", out + "/t.mp3"]); const mp3 = fs.readFileSync(out + "/t.mp3");
for (const [en, eng, dev] of [["chrome", chromium, "Pixel 7"], ["webkit", webkit, "iPhone 15"]]) {
  const b = await eng.launch(en === "chrome" ? { args: ["--autoplay-policy=no-user-gesture-required"] } : {}), say = (c, m) => { if (!c) bad++; console.log((c ? "ok   " : "BAD  ") + en + " " + m); };
  const c = await b.newContext({ ...devices[dev], locale: "ar-EG", timezoneId: "Africa/Cairo", serviceWorkers: "block" }), p = await c.newPage(); p.on("pageerror", e => say(false, "error " + e.message));
  let rule = () => "ok"; const asked = [];
  await p.route(/\.mp3(\?|$)/, async r => { const u = r.request().url(), k = rule(u); asked.push(u.split("/").pop() + ":" + k); if (k === "404") return r.fulfill({ status: 404, body: "" }); if (k === "cut") return r.abort(); const g = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || ""); if (g) { const s = +g[1], e = Math.min(mp3.length - 1, g[2] ? +g[2] : mp3.length - 1); return r.fulfill({ status: 206, headers: { "content-type": "audio/mpeg", "accept-ranges": "bytes", "content-range": `bytes ${s}-${e}/${mp3.length}`, "access-control-allow-origin": "*" }, body: mp3.subarray(s, e + 1) }); } return r.fulfill({ status: 200, headers: { "content-type": "audio/mpeg", "accept-ranges": "bytes", "access-control-allow-origin": "*" }, body: mp3 }); });
  await p.goto("http://localhost:8123/app/"); await p.waitForFunction(() => typeof Player !== "undefined" && typeof App !== "undefined" && App.stack.length > 0); await zz(1500);
  await p.evaluate(async () => { document.querySelectorAll(".sheet,.scrim").forEach(x => x.remove()); await Q.load(); window.__T = []; const st = Player.start.bind(Player); Player.start = u => { __T.push(Player.title); st(u); }; });
  const run = async (name, f, arg, ms, want, r) => { asked.length = 0; rule = r || (() => "ok"); await p.evaluate(() => { Player.stop(); __T.length = 0; }); await p.mouse.click(5, 5).catch(() => {}); await p.evaluate(f, arg); const t0 = Date.now(); let x; do { await zz(500); x = await p.evaluate(() => ({ T: [...__T], on: !!(Player.audio && !Player.audio.paused), note: Player.note, err: Player.err })); } while (Date.now() - t0 < ms && !want(x, true)); say(want(x), name + " " + JSON.stringify(x) + " " + (want(x) ? "" : asked.join(" "))); };
  const R = "Reciters.load().then(l => l.find(x => /العفاسي/.test(x.name)) || l[0])", play = s => new Function("return (async()=>{const r=await " + R + ";await Player.playSurah(r," + s + ")})()");
  const last = (x, n, t) => x.T.length >= n && x.T.at(-1).includes(t);
  await run("three surahs in a row", play(112), null, 25000, x => last(x, 3, "الناس"));
  await p.evaluate(() => { P.put("audio_seq_fix", false); P.put("audio_repeat", 0); P.put("autonext", false); }); await run("old switch off while the player says sequential", play(112), null, 20000, x => last(x, 3, "الناس"));
  await run("a missing surah is passed over", play(112), null, 30000, x => last(x, 3, "الناس"), u => u.includes("113.mp3") ? "404" : "ok");
  let n = 0; await run("a surah that fails twice is tried again", play(112), null, 30000, x => last(x, 3, "الناس") && x.T.some(t => t.includes("الفلق")), u => u.includes("113.mp3") && ++n < 4 ? "cut" : "ok");
  await run("no net: waits, then goes on", play(112), null, 9000, (x, live) => !live && x.T.length === 2 && x.note && !x.err, u => u.includes("113.mp3") ? "cut" : "ok"); 
  await run("first surah missing: says so", play(113), null, 15000, x => x.err && x.T.length === 1, () => "404");
  await p.evaluate(() => Player.setRep(3)); await run("stop after the surah", play(112), null, 7000, (x, live) => !live && x.T.length === 1 && !x.on); say(await p.evaluate(() => P.get("autonext", true) === false), "switch follows the player");
  await run("clips go on even then", () => Player.playList("الرقية", "x", ["/a1.mp3", "/a2.mp3", "/a3.mp3"], ["1", "2", "3"], 0), null, 20000, x => x.T.length === 3);
  await p.evaluate(() => Player.setRep(0)); await run("ayah after ayah", () => Player.playAyah(6230, [6230, 6233]), null, 25000, x => x.T.length === 4);
  await run("clips: one missing", () => Player.playList("الرقية", "x", ["/a1.mp3", "/a2.mp3", "/a3.mp3"], ["1", "2", "3"], 0), null, 30000, x => x.T.length === 3 && x.on, u => u.includes("a2") ? "404" : "ok");
  await p.evaluate(() => { Player.stop(); App.showTab(1); App.push(RecitersScreen()); }); await zz(3000); await p.screenshot({ path: `${out}/s/${en}-reciters.jpg`, type: "jpeg", quality: 70 });
  await p.evaluate(async () => { const g = await RcG.load(); App.push(ReciterScreen(g.find(x => /العفاسي/.test(x.name)) || g[0])); }); await zz(2500); await p.screenshot({ path: `${out}/s/${en}-reciter.jpg`, type: "jpeg", quality: 70 }); say(await p.evaluate(() => /تشغيل السورة التالية/.test(document.getElementById("main").innerText)), "switch on the reciter page");
  await c.close(); await b.close();
}
console.log(bad ? bad + " problems" : "ALL GOOD"); process.exit(bad ? 1 : 0);
