"use strict";
/* جهاد — نسخة الويب: مشغّل القرآن (زي مشغّل التطبيق)، ويكمّل والشاشة مقفولة */

const Player = {
  audio: null, r: null, s: 0, list: null, title: "", sub: "", mode: "", queue: null, L: null, gen: 0, err: "", sleepAt: 0,
  SPEEDS: [.75, .9, 1, 1.15, 1.25, 1.5], REP: ["متتابع", "تكرار السورة", "تكرار القائمة", "إيقاف بعد السورة"],
  // وضع واحد للتشغيل المتتابع: مفتاح «تشغيل السورة التالية تلقائيًا» و«متتابع» في المشغّل نفس الحاجة
  rep() { if (!P.get("audio_seq_fix", false)) { P.put("audio_seq_fix", true); if (P.get("audio_repeat", 0) === 3 || !P.get("autonext", true)) this.setRep(P.get("audio_repeat", 0) % 3); } return P.get("audio_repeat", 0); },
  seqItem() { this.rep(); return switchItem("refresh", "تشغيل السورة التالية تلقائيًا", null, "autonext", true, v => this.setRep(v ? this.rep() % 3 : 3)); },
  setRep(v) { P.put("audio_repeat", v); P.put("autonext", v !== 3); },
  speed() { return P.get("audio_speed", 1); },
  el() {
    if (this.audio) return this.audio;
    const a = this.audio = new Audio(); a.preload = "auto"; this.last = 0;
    a.addEventListener("ended", () => this.onEnd());
    a.addEventListener("play", () => {
      // الآيفون بيشغّل المقطع من الأول لوحده بعد ما نوقفه في آخره: نوقفه، ولو المستخدم شغّله نرجّع التكرار زي ما كان
      if (this.halt && !this.want && Date.now() - this.halt < 700) { a.pause(); return; }
      if (this.halt) { this.halt = 0; a.loop = IOS && this.mode !== "stream"; } this.want = false; this.ui();
    }); a.addEventListener("pause", () => { this.keep(); this.ui(); });
    a.addEventListener("waiting", () => this.ui()); a.addEventListener("loadedmetadata", () => { if (this.at) { if (this.at < a.duration - 3) this.to(this.at); this.at = 0; } this.pos(); });
    a.addEventListener("error", () => { if (!a.getAttribute("src")) return; if (this.mode === "stream" ? this.reconnect() : this.retry()) return; this.note = ""; if (this.mode === "stream") Radio.failed(this.url); this.err = this.mode === "stream" ? "تعذّر تشغيل الإذاعة، جرّب تاني أو اختار إذاعة تانية" : "تعذّر تشغيل الصوت، اتأكد من الإنترنت"; toast(this.err); a.pause(); this.ui(); });
    a.addEventListener("playing", () => { this.err = ""; if (this.mode === "stream") { this.tries = 0; Radio.ok(this.url); } this.note = ""; this.skips = 0; this.media(); this.pos(); this.ui(); });
    // على الآيفون والشاشة مقفولة، الانتقال للمقطع اللي بعده لازم يحصل والصوت لسه شغّال: فالمقطع بيتعمله تكرار، وأول ما يرجع للأول بننقل
    a.addEventListener("timeupdate", () => {
      const t = a.currentTime, last = this.last; this.last = t; if (a.loop && last > 1 && a.duration - last < 2.5 && t < 1 && last - t > 1) return this.wrap(); if (t > 1) this.lp = t; if (this.rt && t - (this.rat || 0) > 8) this.rt = 0;
      if (Math.abs(t - (this.kept || 0)) > 5) this.keep();
      if (this.sleepAt > 0 && Date.now() >= this.sleepAt) this.fade();
      if (a.duration - t < 25 && !this.pre_) this.preload();
    });
    // التحميل ممكن يعلّق من غير خطأ لو النت اتبدّل: لو مفيش أي تقدّم ٤٠ ثانية نحاول تاني
    let k = "", n = 0; setInterval(() => {
      if (!this.mode || this.mode === "stream" || a.paused || a.readyState > 2 || !a.getAttribute("src") || this.note) { n = 0; return; }
      const b = a.buffered, z = a.src + "|" + a.currentTime + "|" + a.readyState + "|" + (b.length ? b.end(b.length - 1) : 0);
      if (z !== k) { k = z; n = 0; } else if (++n >= 8) { n = 0; this.retry(); }
    }, 5000);
    return a;
  },
  // المقطع ماشتغلش: بيحاول تاني من نفس المكان، ولو النت مقطوع بيستناه، ولو السورة نفسها مش موجودة عند القارئ بيعدّي على اللي بعدها
  retry() {
    if (!["surah", "list", "ayah", "pod"].includes(this.mode) || !this.cur) return false;
    const g = this.gen, a = this.audio, at = this.lp || this.at || 0, again = () => { if (g !== this.gen) return; this.at = at; this.rat = at; a.src = this.cur; a.play().catch(() => {}); };
    if (navigator.onLine === false && !/^blob:/.test(this.cur)) { this.note = "مستني النت يرجع…"; this.ui(); addEventListener("online", () => setTimeout(again, 1500), { once: true }); return true; }
    if ((this.rt = (this.rt || 0) + 1) <= 3) { if (this.rt === 2 && this.mode === "surah") this.cur = Reciters.url(this.r, this.s); this.note = "بيحاول تاني…"; this.ui(); setTimeout(again, 1500 * this.rt); return true; }
    // الموقع بيرد يبقى الملف نفسه مش موجود، ومش بيرد خالص يبقى النت: نستنى ونكمّل لوحدنا
    if (at < 1 && !this.chain && this.mode === "surah") return false;
    const skip = () => {
      if (this.mode === "surah" && this.chain && at < 1 && (this.skips = (this.skips || 0) + 1) <= 8) { const n = this.nextSurah(); if (n) return this.playSurah(this.r, n, 0, this.queue, true), true; }
      if (this.mode === "list" && at < 1 && (this.skips = (this.skips || 0) + 1) < 3 && this.L.i + 1 < this.L.urls.length) return this.step(1), true;
    };
    fetch(this.cur, { mode: "no-cors", method: "HEAD", cache: "no-store" }).then(() => true, () => false).then(up => {
      if (g !== this.gen) return; if (!up && this.rt < 44) { this.note = "مستني النت يرجع…"; this.ui(); setTimeout(again, 15000); return; }
      if (skip()) return; this.note = ""; this.err = "تعذّر تشغيل الصوت، اتأكد من الإنترنت"; toast(this.err); a.pause(); this.ui();
    });
    return true;
  },
  wrap() { const a = this.audio, g = this.gen, pi = typeof PodPlay !== "undefined" ? PodPlay.i : 0; a.muted = true; this.onEnd(); if (g === this.gen && !this.again) { if (this.mode === "pod" && PodPlay.i !== pi) return; a.loop = false; this.halt = Date.now(); a.pause(); } this.again = false; a.muted = false; },
  preload() { this.pre_ = true; const u = this.peek(); if (u) { const p = this.pre || (this.pre = new Audio()); p.preload = "auto"; p.muted = true; p.src = u; } },
  peek() { const n = this.mode === "surah" ? this.nextSurah() : 0; return n ? this.src(this.r, n) : this.mode === "ayah" && this.list && this.a < this.list[1] ? this.ayUrl(this.a + 1) : this.mode === "list" && this.L.i + 1 < this.L.urls.length ? this.L.urls[this.L.i + 1] : null; },
  /** أي نقلة من المستخدم بتعدّي من هنا، فالرجوع لأول المقطع مايتحسبش إنه خلص */
  to(t) { this.last = t; this.audio.currentTime = t; },
  keep() { const a = this.audio; if (this.mode === "surah" && a && a.currentTime > 1) { this.kept = a.currentTime; P.put("last_play_pos", Math.floor(a.currentTime)); } },
  fade() { this.sleepAt = 0; const a = this.audio; let v = 1; const t = setInterval(() => { v -= .1; if (v <= .05) { clearInterval(t); a.pause(); a.volume = 1; this.ui(); } else a.volume = v; }, 250); },
  setSleep(m) { clearTimeout(this._sleep); this.sleepAt = m > 0 ? Date.now() + m * 60000 : m; if (m > 0) this._sleep = setTimeout(() => { if (this.sleepAt > 0 && Date.now() >= this.sleepAt - 500) this.fade(); }, m * 60000); },
  // شاشة القفل والسماعة
  media() {
    const ms = navigator.mediaSession; if (!ms) return; const on = (k, f) => { try { ms.setActionHandler(k, f); } catch (e) {} }, a = this.audio, live = this.mode === "stream";
    on("play", () => a.play()); on("pause", () => a.pause()); on("nexttrack", live && !this.stations ? null : () => this.step(1)); on("previoustrack", live && !this.stations ? null : () => this.step(-1));
    on("seekto", live ? null : e => { if (e.seekTime != null) this.to(e.seekTime); }); if (!IOS) { on("seekforward", live ? null : () => this.seek(10)); on("seekbackward", live ? null : () => this.seek(-10)); }
  },
  pos() { const a = this.audio, ms = navigator.mediaSession; try { if (ms && ms.setPositionState && isFinite(a.duration) && a.duration > 0) ms.setPositionState({ duration: a.duration, playbackRate: a.playbackRate || 1, position: Math.min(a.currentTime, a.duration) }); } catch (e) {} },
  src(r, s) { return SurahDl.has(r, s) ? SurahDl.key(r, s) : Reciters.url(r, s); },
  async playSurah(r, s, at, q, chain) {
    const go = () => {
      if (!Reciters.has(r, s)) { toast("السورة دي مش متاحة بصوت " + r.name); return; }
      P.put("reciter", r.key); P.put("last_play_surah", s); if (!at) P.put("last_play_pos", 0); this.r = r; this.s = s; this.mode = "surah"; this.queue = q || null; this.chain = !!chain; this.at = at || 0; this.title = "سورة " + Q.plain(s - 1); this.sub = r.name; this.start(this.src(r, s));
    };
    if (r && Q.words) return go(); await Q.load();
    if (!r) { const list = await Reciters.load(); r = Reciters.cur(list); }
    go();
  },
  playQueue(q, i) { const ok = q.filter(s => !this.r || Reciters.has(this.r, s)); if (!ok.length) return toast("السور دي مش متاحة بصوت القارئ ده"); this.playSurah(this.r, ok[Math.min(i || 0, ok.length - 1)], 0, ok); toast("بدأت قائمة: " + num(ok.length) + " سورة"); },
  resume() { const s = P.get("last_play_surah", 0); if (s) this.playSurah(null, s, P.get("last_play_pos", 0)); },
  ayUrl(a) { return "https://everyayah.com/data/" + (this.folder || AyahRec.folder()) + "/" + String(Q.surahOfAyah(a) + 1).padStart(3, "0") + String(Q.ayahNo(a)).padStart(3, "0") + ".mp3"; },
  playAyah(a, list, folder, name) { this.mode = "ayah"; this.list = list || null; this.a = a; this.folder = folder || null; this.aname = name; this.title = Q.ref(a); this.sub = name || AyahRec.name(); this.start(this.ayUrl(a)); },
  /** آية واحدة وبعد ما تخلص ينفّذ cb (للتسميع بالتناوب) */
  playAyahThen(a, cb, folder, name) { this._then = cb; this.playAyah(a, null, folder, name); },
  /** قائمة مقاطع: الرقية وغيرها */
  playList(name, artist, urls, titles, i) { this.mode = "list"; this.L = { name, artist, urls, titles, i: i || 0 }; this.title = titles[this.L.i]; this.sub = name + " • " + artist; this.start(urls[this.L.i]); },
  playStream(url, title, sub) { this.mode = "stream"; this.url = url; this.tries = 0; this.note = ""; this.title = title; this.sub = sub || ""; this.start(url); },
  // البث لو وقع (النت فصل أو السيرفر قطع) بيرجع لوحده كام مرة
  reconnect() {
    if (this.mode !== "stream" || (this.tries || 0) >= 6) return false;
    this.tries = (this.tries || 0) + 1; this.note = "بيعيد الاتصال…"; this.ui(); const u = this.url; clearTimeout(this._rc);
    this._rc = setTimeout(() => { if (this.mode === "stream" && this.url === u) this.start(u + (u.includes("?") ? "&" : "?") + "r=" + this.tries); }, Math.min(15000, 1500 * 2 ** Math.min(this.tries, 4))); return true;
  },
  playFile(url, title, sub) { this.mode = "file"; this.title = title; this.sub = sub || ""; this.start(url); },
  start(url) {
    const a = this.el(); this.gen++; this.halt = 0; this.err = ""; this.pre_ = false; this.cur = url; this.lp = 0; this.last = 0; this.rt = 0; this.rat = 0; if (this.mode !== "stream") this.note = ""; audioType("playback"); a.muted = false; a.src = url; a.loop = IOS && this.mode !== "stream"; const sp = this.mode === "surah" || this.mode === "list" ? this.speed() : 1; a.defaultPlaybackRate = sp; a.playbackRate = sp; a.play().catch(() => {});
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: arDigits(this.title), artist: arDigits(this.sub), album: "جهاد", artwork: [{ src: "../icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
    this.media(); this.ui();
  },
  seek(d) { const a = this.audio; if (a && isFinite(a.duration)) this.to(Math.max(0, Math.min(a.duration - 1.5, a.currentTime + d))); },
  order() { const r = this.r; return this.queue || Q.surahs.map((_, i) => i + 1).filter(s => !r || Reciters.has(r, s)); },
  nextSurah() { const rp = this.rep(); if (rp === 1 || rp === 3) return 0; const q = this.order(), i = q.indexOf(this.s); return i + 1 < q.length ? q[i + 1] : rp === 2 ? q[0] : 0; },
  upcoming(n) { const rp = this.rep(), q = this.order(), i = q.indexOf(this.s), o = []; if (rp === 1 || rp === 3) return o; for (let k = 1; k <= n && k < q.length; k++) { const j = i + k; if (j < q.length) o.push(q[j]); else if (rp === 2) o.push(q[j - q.length]); } return o; },
  step(d) {
    if (this.mode === "stream" && this.stations && this.stations.length > 1) { let i = this.stations.findIndex(x => x[1] === this.url); i = (Math.max(0, i) + d + this.stations.length) % this.stations.length; this.playStream(this.stations[i][1], this.stations[i][0], "بث مباشر"); return; }
    if (this.mode === "surah") { const q = this.order(), i = q.indexOf(this.s) + d; if (i >= 0 && i < q.length) this.playSurah(this.r, q[i], 0, this.queue); }
    else if (this.mode === "list") { const i = this.L.i + d; if (i >= 0 && i < this.L.urls.length) this.playList(this.L.name, this.L.artist, this.L.urls, this.L.titles, i); }
    else if (this.mode === "ayah" && this.a + d >= 0 && this.a + d < Q.AYAHS) this.playAyah(this.a + d, this.list, this.folder, this.aname);
  },
  replay() { const a = this.audio; this.again = true; this.to(0); a.play().catch(() => {}); },
  onEnd() {
    if (this._then) { const f = this._then; this._then = null; this.mode = ""; this.ui(); f(); return; }
    if (this.mode === "stream" && this.reconnect()) return;
    const rp = this.rep(); if (this.sleepAt === -1) { this.sleepAt = 0; this.audio.pause(); this.ui(); return; }
    if (this.mode === "surah") { P.put("last_play_pos", 0); if (rp === 1) return this.replay(); const n = this.nextSurah(); if (n) this.playSurah(this.r, n, 0, this.queue, true); else { this.audio.pause(); this.ui(); } }
    else if (this.mode === "list") { if (rp === 1) return this.replay(); const n = this.L.urls.length; if (this.L.i + 1 < n || rp === 2) this.playList(this.L.name, this.L.artist, this.L.urls, this.L.titles, (this.L.i + 1) % n); else { this.audio.pause(); this.ui(); } }
    else if (this.mode === "ayah" && this.list && this.a < this.list[1]) this.playAyah(this.a + 1, this.list, this.folder, this.aname);
    else { this.audio.pause(); this.ui(); }
  },
  stop() { this._then = null; this.gen++; clearTimeout(this._rc); if (this.audio) { this.keep(); this.audio.loop = false; this.audio.pause(); this.audio.removeAttribute("src"); this.audio.load(); } this.mode = ""; this.sleepAt = 0; this.ui(); },
  toggle() { const a = this.el(); if (!this.mode) { if (P.get("last_play_surah", 0)) this.resume(); else App.push(AudioScreen()); return; } if (a.paused) { this.want = !!this.halt; a.play().catch(() => {}); } else a.pause(); },
  busy() { const a = this.audio; return !!(a && this.mode && !a.paused && a.readyState < 3); },
  ui() {
    const m = document.getElementById("mini"), ps = App.top();
    if (!this.mode) { m.hidden = true; document.body.classList.remove("has-mini"); if (ps && ps.isPlayer && ps.sync) ps.sync(); return; }
    m.hidden = !!(ps && ps.isPlayer); document.body.classList.toggle("has-mini", !m.hidden); const playing = this.audio && !this.audio.paused;
    m.replaceChildren(h("span", { class: "mini-ic" }, icon("headphones", 22)), h("div", { class: "flex mini-t", onclick: () => App.push(PlayerScreen()) }, h("b", null, this.title), h("small", null, this.note || this.sub)),
      h("button", { class: "hbtn", onclick: () => this.toggle(), "aria-label": playing ? "إيقاف مؤقت" : "تشغيل" }, this.busy() ? h("span", { class: "spin sm" }) : icon(playing ? "pause" : "play", 24)), h("button", { class: "hbtn", onclick: () => this.stop(), "aria-label": "إيقاف" }, icon("close", 22)));
    if (ps && ps.isPlayer && ps.sync) ps.sync();
  },
};

/** المشغّل: الغلاف والتقدّم والتكرار ومؤقّت النوم والسرعة والتنزيل وقوائم التشغيل واللي جاي */
function PlayerScreen() {
  const clock = t => { t = Math.max(0, Math.floor(t)); return "\u200E" + num(Math.floor(t / 60)) + "\u2009:\u2009" + num(String(t % 60).padStart(2, "0")); };
  const opt = (ic, t, on, f) => h("button", { class: "popt" + (on ? " on" : ""), disabled: !f, onclick: f }, icon(ic, 18), h("span", null, t));
  const s = {
    title: "مشغّل القرآن", isPlayer: true, key: "",
    build() {
      const a = Player.el(), md = Player.mode, L = md === "list" ? Player.L : null; this.key = this.k();
      return lazy(() => Promise.all([Q.load(), md === "surah" || !md ? Reciters.load() : null, Reciters.photoMap()]), ([, all, photos]) => {
        const qr = md === "surah" || !md, cur = qr ? Player.r || Reciters.cur(all) : null, sn = md === "surah" ? Player.s : P.get("last_play_surah", 0), rp = Player.rep(), live = md === "stream";
        if (qr && !Player.r) Player.r = cur;
        this.cv = h("div", { class: "pcover" }, coverStars(), qr ? avatar(cur.name, photos) : icon(L ? "shield" : live ? "radio" : "headphones", 68));
        this.pb = h("input", { type: "range", min: 0, max: 1000, value: 0, class: "range ltr", "aria-label": "موضع التلاوة" }); this.pb.oninput = () => { this.drag = true; }; this.pb.onchange = () => { this.drag = false; if (isFinite(a.duration)) Player.to(Math.min(a.duration - 1.5, this.pb.value / 1000 * a.duration)); };
        this.t1 = h("b"); this.t2 = h("b"); this.pp = h("button", { class: "bigbtn", "aria-label": "تشغيل أو إيقاف", onclick: () => Player.toggle() }); this.er = h("div", { class: "center small", style: { color: "var(--danger)" } });
        const cb = (ic, sz, t, f) => h("button", { class: "hbtn", "aria-label": t, onclick: f }, icon(ic, sz)), rps = L ? ["متتابع", "تكرار المقطع", "تكرار الكل"] : Player.REP;
        const mins = [0, 15, 30, 45, 60, -1], slT = ["إيقاف المؤقّت", "١٥ دقيقة", "٣٠ دقيقة", "٤٥ دقيقة", "ساعة", "بنهاية السورة الحالية"], sl = Player.sleepAt, sp = Player.speed(), dl = qr && sn && SurahDl.has(cur, sn), pend = qr && sn && SurahDl.busy[SurahDl.id(cur, sn)];
        const names = x => "×" + num(String(x)) + (x === 1 ? " (عادية)" : ""), q = (t, l) => chip(t, false, () => { if (l === null) { if (!sn) return toast("اختر سورة أولًا"); l = Q.surahs.map((_, i) => i + 1).slice(sn - 1); } if (!l.length) return toast("مفيش سور منزّلة للقارئ ده لسه"); Player.playQueue(l, 0); }), down = qr ? Q.surahs.map((_, i) => i + 1).filter(x => SurahDl.has(cur, x)) : [];
        const up = md === "surah" ? Player.upcoming(6) : []; setTimeout(() => this.sync(), 0);
        return h("div", { class: "player" }, h("div", { class: "grab" }), this.cv,
          h("div", { class: "pl-title naskh" }, L ? L.name : qr ? (sn ? "سورة " + Q.plain(sn - 1) : "اختر سورة للاستماع") : Player.title), h("div", { class: "t2 center" }, L ? L.titles[L.i] + " • " + L.artist + " • " + num(L.i + 1) + " من " + num(L.urls.length) : qr ? cur.name + (cur.rewaya ? " • " + cur.rewaya : "") + (sn ? " • " + num(Q.surahs[sn - 1][2]) + " آية" : "") : Player.sub), this.er,
          live ? null : this.pb, live ? null : h("div", { class: "row ptimes" }, this.t1, h("span", { class: "flex" }), this.t2),
          h("div", { class: "row pl-ctl ltr" }, live ? null : cb("replay10", 28, "رجوع ١٠ ثواني", () => Player.seek(-10)), cb("skip_prev", 34, "السابق", () => Player.step(-1)), this.pp, cb("skip_next", 34, "التالي", () => Player.step(1)), live ? null : cb("fwd10", 28, "تقديم ١٠ ثواني", () => Player.seek(10))),
          !md && sn ? btn("استكمال سورة " + Q.plain(sn - 1) + " من " + clock(P.get("last_play_pos", 0)), true, () => Player.resume()) : null,
          h("div", { class: "popts" }, live ? null : opt("repeat", rps[L ? rp % 3 : rp], (L ? rp % 3 : rp) !== 0, () => pick(L ? "التكرار" : "عند انتهاء السورة", rps, L ? rp % 3 : rp, i => { Player.setRep(i); App.refresh(); })),
            opt("moon", sl > 0 ? num(Math.max(1, Math.ceil((sl - Date.now()) / 60000))) + " د" : sl === -1 ? "نهاية السورة" : "مؤقّت النوم", sl !== 0, () => pick("مؤقّت النوم", live ? slT.slice(0, 5) : slT, -1, i => { Player.setSleep(mins[i]); if (mins[i]) toast(mins[i] > 0 ? "التلاوة هتقف بهدوء بعد " + slT[i] : "التلاوة هتقف بنهاية السورة"); App.refresh(); })),
            qr || L ? opt("clock", sp === 1 ? "السرعة" : "×" + num(String(sp)), sp !== 1, () => pick("سرعة التلاوة", Player.SPEEDS.map(names), Player.SPEEDS.indexOf(sp), i => { P.put("audio_speed", Player.SPEEDS[i]); a.playbackRate = a.defaultPlaybackRate = Player.SPEEDS[i]; Player.pos(); App.refresh(); })) : null,
            qr && sn ? opt("download", dl ? "منزّلة ✓" : pend ? "جاري التنزيل…" : "تنزيل السورة", dl, dl || pend ? null : () => SurahDl.get(cur, sn)) : null, qr ? opt("user", "تغيير القارئ", false, go(RecitersScreen)) : null),
          qr ? h("div", { class: "full" }, section("قوائم تشغيل"), h("div", { class: "chips scroll" }, q("من السورة الحالية للآخر", null), q("جزء عمّ", Q.surahs.map((_, i) => i + 1).slice(77)), q("الكهف ويس والملك والواقعة", [18, 36, 67, 56]), q("الرقية: الفاتحة والبقرة والمعوّذات", [1, 2, 112, 113, 114]), q("المنزّلة فقط (بدون نت)", down)),
            md === "surah" ? section("التالي") : null, md === "surah" ? card(up.length ? up.map(x => h("div", { class: "srow tap", onclick: () => Player.playSurah(Player.r, x, 0, Player.queue) }, starNum(x), h("b", { class: "flex" }, "سورة " + Q.plain(x - 1)), h("small", { class: "t3" }, SurahDl.has(cur, x) ? "منزّلة" : "بث"))) : h("div", { class: "t2" }, "لا شيء بعد هذه السورة حسب وضع التكرار.")) : null, btn("كل السور لهذا القارئ", false, () => App.push(AudioScreen(cur))),
            h("div", { class: "t3 small center pad" }, "التلاوة تكمل والشاشة مقفولة، وتتحكم فيها من شاشة القفل وأزرار السماعة.")) : null,
          L ? h("div", { class: "full" }, section("المقاطع"), L.titles.map((t, i) => item(i === L.i ? "play" : "headphones", t, i === L.i ? "يُشغَّل الآن" : null, () => Player.playList(L.name, L.artist, L.urls, L.titles, i)))) : null);
      });
    },
    k() { return [Player.mode, Player.s, Player.L && Player.L.i, Player.title].join("|"); },
    sync() {
      const a = Player.audio; if (!a || !this.pp || !this.pp.isConnected) return; if (this.k() !== this.key) { App.refresh(); return; }
      const d = a.duration, t = a.currentTime, on = !a.paused, busy = Player.busy(), st = busy ? "b" : on ? "1" : "0"; if (this.er) this.er.textContent = Player.err || Player.note || "";
      if (isFinite(d) && d > 0) { if (!this.drag) { this.pb.value = Math.round(t / d * 1000); this.pb.style.setProperty("--v", t / d * 100 + "%"); } this.t1.textContent = clock(t); this.t2.textContent = "\u200E-" + clock(d - t); } else { this.t1.textContent = busy ? "جاري التحميل…" : ""; this.t2.textContent = ""; }
      if (this.st !== st || !this.pp.firstChild) { this.st = st; this.pp.replaceChildren(busy ? h("span", { class: "spin wh" }) : icon(on ? "pause" : "play", 36)); this.cv.classList.toggle("on", on); }
    },
    tick() { this.sync(); }, onShow() { Player.ui(); this.iv = setInterval(() => this.sync(), 500); this.pull(); }, onHide() { clearInterval(this.iv); setTimeout(() => Player.ui(), 0); },
    // سحب المشغّل لتحت بيقفله
    pull() { const m = document.getElementById("main"), e = this.el; let y0 = 0, x0 = 0, d = 0; e.addEventListener("touchstart", t => { y0 = t.touches[0].clientY; x0 = t.touches[0].clientX; d = m.scrollTop > 0 || t.target.closest("input,.chips") ? -1 : 0; }, { passive: true }); e.addEventListener("touchmove", t => { if (d < 0) return; const y = t.touches[0].clientY - y0, x = Math.abs(t.touches[0].clientX - x0); if (!d) { if (y < 0 || x > y) { if (Math.abs(y) + x > 10) d = -1; return; } if (y > 12) d = 1; } if (d > 0) { e.style.transform = `translateY(${Math.max(0, y - 12)}px)`; if (t.cancelable) t.preventDefault(); } }, { passive: false }); e.addEventListener("touchend", t => { if (d > 0) { const y = t.changedTouches[0].clientY - y0; if (y > innerHeight * .22) App.pop(); else { e.style.transition = "transform .24s"; e.style.transform = ""; setTimeout(() => e.style.transition = "", 250); } } }); },
  };
  return s;
}
/** نجوم ثمانية خفيفة ورا الغلاف */
function coverStars() { const st = r => { let p = ""; for (let i = 0; i < 16; i++) { const a = Math.PI * i / 8 - Math.PI / 2, q = i % 2 ? r * .82 : r; p += (i ? "L" : "M") + (150 + q * Math.cos(a)).toFixed(1) + " " + (115 + q * Math.sin(a)).toFixed(1); } return p + "Z"; }; const e = h("div", { class: "pstars" }); e.innerHTML = `<svg viewBox="0 0 300 230" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" stroke-opacity=".16">${[96, 122, 148].map(r => `<path d="${st(r)}"/>`).join("")}</svg>`; return e; }
