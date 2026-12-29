"use strict";
/* القرآن: البيانات، الفهرس، المصحف المطبوع (الروايات الخمس)، التفسير، البحث، التلاوات والإذاعات */
const Q = {
  words: null, meta: null, ayahStarts: null, pageStarts: null, juzStarts: null, surahs: null, surahFirst: null, tafsir: null, search: null,
  PAGES: 604, AYAHS: 6236,
  async load() {
    if (this.words) return this;
    const [m, w] = await Promise.all([load("q_meta.json"), load("q_words.txt", "text")]);
    this.meta = m; this.ayahStarts = m.ayah_starts; this.pageStarts = m.page_starts; this.juzStarts = m.juz_starts;
    this.surahs = m.surahs; this.surahFirst = m.surahs.map(s => s[3]);
    this.words = w.split("\n");
    return this;
  },
  async loadTafsir() { if (!this.tafsir) this.tafsir = (await load("tafsir.txt", "text")).split("\n"); return this.tafsir; },
  async loadSearch() { if (!this.search) this.search = (await load("q_search.txt", "text")).split("\n"); return this.search; },
  floor(arr, v) { let lo = 0, hi = arr.length - 1, ans = 0; while (lo <= hi) { const mid = (lo + hi) >> 1; if (arr[mid] <= v) { ans = mid; lo = mid + 1; } else hi = mid - 1; } return ans; },
  ayahOfWord(w) { return this.floor(this.ayahStarts, w); },
  surahOfAyah(a) { return this.floor(this.surahFirst, a); },
  pageOfAyah(a) { return this.floor(this.pageStarts, this.ayahStarts[a]); },
  juzOfPage(p) { return this.floor(this.juzStarts, this.pageStarts[p]); },
  ayahNo(a) { return a - this.surahFirst[this.surahOfAyah(a)] + 1; },
  firstPageOfSurah(s) { return this.pageOfAyah(this.surahFirst[s]); },
  firstPageOfJuz(j) { return this.floor(this.pageStarts, this.juzStarts[j]); },
  wordEnd(a) { return a + 1 < this.AYAHS ? this.ayahStarts[a + 1] : this.words.length; },
  name(s) { return this.surahs[s][0]; },
  plain(s) { return this.surahs[s][0].replace(/[\u064B-\u065F\u0670]/g, ""); },
  ayahText(a) { return this.words.slice(this.ayahStarts[a], this.wordEnd(a)).join(" "); },
  endMark(n) { return "\u06DD" + toAr(n); },
  ref(a) { return "سورة " + this.plain(this.surahOfAyah(a)) + "، الآية " + num(this.ayahNo(a)); },
  idx(s1, a1) { const s = Math.max(1, Math.min(114, s1)) - 1; return this.surahFirst[s] + Math.max(0, Math.min(this.surahs[s][2] - 1, a1 - 1)); },
  norm(s) {
    return s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08F0-\u08FF]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "").replace(/\s+/g, " ").trim();
  },
  ayahOfDay() { const day = Math.floor(Date.now() / 86400000); return (day * 7919 + 13) % this.AYAHS; },
  /** "2:30-39" → [فهرس أول آية، فهرس آخر آية] */
  range(r) { const m = String(r).match(/(\d+):(\d+)(?:-(\d+))?/); if (!m) return null; return [this.idx(+m[1], +m[2]), this.idx(+m[1], +(m[3] || m[2]))]; },
  rangeText(a, b) { const out = []; for (let i = a; i <= b; i++) out.push(this.ayahText(i) + " " + this.endMark(this.ayahNo(i))); return out.join(" "); },
};


// ---------- صفحات المصحف المطبوعة (رسم متجه) ----------
const Mushaf = {
  VW: 345, VH: 550, cache: new Map(),
  async page(key, p) {
    const ck = key + ":" + p;
    if (this.cache.has(ck)) return this.cache.get(ck);
    const buf = await load("mushaf/" + key + "/" + String(p).padStart(3, "0") + ".bin", "buf");
    const raw = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const d = this.parse(raw);
    this.cache.set(ck, d);
    if (this.cache.size > 8) this.cache.delete(this.cache.keys().next().value);
    return d;
  },
  parse(b) {
    if (b[0] !== 74 || b[1] !== 77 || b[2] !== 80) throw new Error("bad page");
    let pos = 4; const q = b[pos++];
    const v = () => { let x = 0, s = 0; for (;;) { const c = b[pos++]; x |= (c & 0x7f) << s; if (!(c & 0x80)) return x >>> 0; s += 7; } };
    const zz = () => { const x = v(); return (x >>> 1) ^ -(x & 1); };
    const ink = new Path2D(), orn = new Path2D(), nm = new Path2D(), polys = [], heads = [], boxes = []; let bx = null;
    let px = 0, py = 0;
    while (pos < b.length) {
      const kind = b[pos++];
      if (kind === 255) break;
      if (kind === 3) { heads.push([v() / q, v() / q]); continue; }
      let poly = null, path;
      if (kind === 9) { const s = b[pos++], a = v(); poly = { s, a, path: new Path2D(), x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; path = poly.path; }
      else path = kind === 1 ? orn : kind === 2 ? nm : ink;
      for (;;) {
        const op = b[pos++];
        if (op === 5) break;
        const cnt = op <= 1 ? 1 : op === 2 ? 3 : op === 3 ? 2 : 0, pt = [];
        for (let i = 0; i < cnt; i++) { px += zz(); py += zz(); pt.push(px / q, py / q); }
        if (poly) for (let i = 0; i < pt.length; i += 2) { poly.x0 = Math.min(poly.x0, pt[i]); poly.x1 = Math.max(poly.x1, pt[i]); poly.y0 = Math.min(poly.y0, pt[i + 1]); poly.y1 = Math.max(poly.y1, pt[i + 1]); }
        if (!poly) { if (op === 0 || !bx) boxes.push(bx = [pt[0], pt[1], pt[0], pt[1], kind === 1]); for (let i = 0; i < pt.length; i += 2) { if (pt[i] < bx[0]) bx[0] = pt[i]; if (pt[i] > bx[2]) bx[2] = pt[i]; if (pt[i + 1] < bx[1]) bx[1] = pt[i + 1]; if (pt[i + 1] > bx[3]) bx[3] = pt[i + 1]; } }
        if (op === 0) path.moveTo(pt[0], pt[1]);
        else if (op === 1) path.lineTo(pt[0], pt[1]);
        else if (op === 2) path.bezierCurveTo(pt[0], pt[1], pt[2], pt[3], pt[4], pt[5]);
        else if (op === 3) path.quadraticCurveTo(pt[0], pt[1], pt[2], pt[3]);
        else path.closePath();
      }
      if (poly) polys.push(poly);
    }
    // حدود المحتوى الرأسية وعلامات الآيات (دايرة ورا كل رقم)
    let c0 = 1e9, c1 = -1; const marks = []; for (const b of boxes) { c0 = Math.min(c0, b[1]); c1 = Math.max(c1, b[3]); if (!b[4]) continue; const m = marks.find(m => m[0] < b[2] + 1 && b[0] - 1 < m[2] && m[1] < b[3] + 1 && b[1] - 1 < m[3]); if (m) { m[0] = Math.min(m[0], b[0]); m[1] = Math.min(m[1], b[1]); m[2] = Math.max(m[2], b[2]); m[3] = Math.max(m[3], b[3]); } else marks.push([b[0], b[1], b[2], b[3]]); } for (const x of heads) { c0 = Math.min(c0, x[0] - 6); c1 = Math.max(c1, x[1] + 6); }
    if (c1 < 0) { c0 = 0; c1 = this.VH; }
    return { ink, orn, nm, polys, heads, marks, c0, c1 };
  },
};
const hitCtx = document.createElement("canvas").getContext("2d");

// أسباب النزول للإمام الواحدي (ت ٤٦٨هـ): [سورة، من آية، إلى آية، النص]
const Asbab = {
  BOOK: "أسباب النزول للإمام الواحدي",
  NOTE: "الإمام الواحدي بيذكر الروايات بأسانيدها، وفيها الصحيح والضعيف، فمش كل رواية هنا ثابتة.",
  async all() { if (!this.d) this.d = await load("asbab.json", "json"); return this.d; },
  async forAyah(s, n) { return (await this.all()).filter(e => e[0] === s && n >= e[1] && n <= e[2]).map(e => e[3]); },
};

const Bookmarks = {
  all() { return P.get("bookmarks", []); },
  add(p) { const b = this.all().filter(x => x.p !== p); b.unshift({ p, t: Date.now() }); P.put("bookmarks", b.slice(0, 50)); },
  del(p) { P.put("bookmarks", this.all().filter(x => x.p !== p)); },
};
const Favs = {
  all() { return P.get("fav_ayahs", []); },
  has(a) { return this.all().includes(a); },
  toggle(a) { const f = this.all(); const i = f.indexOf(a); if (i >= 0) f.splice(i, 1); else f.unshift(a); P.put("fav_ayahs", f); },
};

function SearchScreen(q0) {
  let q = q0 || "";
  return screen("البحث في القرآن", () => {
    const inp = h("input", { class: "input search", value: q, placeholder: "اكتب كلمة أو جزء من آية أو اسم سورة", type: "search" });
    const res = h("div");
    const run = () => {
      q = inp.value.trim();
      if (Q.norm(q).length < 2) { res.replaceChildren(empty("اكتب حرفين على الأقل")); return; }
      res.replaceChildren(loading());
      Promise.all([Q.load(), Q.loadSearch()]).then(() => {
        const n = Q.norm(q), out = [];
        Q.surahs.forEach((x, i) => { if (Q.norm(x[0]).includes(n)) out.push(item("book", "سورة " + x[0], "افتح السورة", () => App.push(QuranReader(Q.firstPageOfSurah(i))))); });
        let c = 0; const hits = [];
        for (let i = 0; i < Q.search.length; i++) if (Q.search[i].includes(n)) { c++; if (hits.length < 200) hits.push(i); }
        res.replaceChildren(h("div", { class: "muted small pad" }, c ? "عدد النتائج: " + num(c) + (c > 200 ? " (أول ٢٠٠)" : "") : "مفيش نتائج"), ...out,
          card(hits.map(a => h("div", { class: "hit tap", onclick: () => App.push(QuranReader(Q.pageOfAyah(a), a)) }, h("div", { class: "qtext" }, Q.ayahText(a)), h("div", { class: "t2" }, Q.ref(a))))));
      }).catch(() => res.replaceChildren(empty("تعذّر التحميل")));
    };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") run(); });
    if (q) setTimeout(run, 0);
    return h("div", null, card(inp, h("div", { class: "row gap", style: { marginTop: "8px" } }, btn("ابحث", true, run, "search"))), res);
  });
}

function FavsScreen() {
  return screen("الآيات المفضلة", () => lazy(() => Q.load(), () => {
    const f = Favs.all();
    if (!f.length) return empty("لسه مضفتش آيات. اضغط على أي آية في المصحف واختار «أضف للمفضلة».");
    return card(f.map(a => h("div", { class: "hit tap", onclick: () => AyahSheet(a) }, h("div", { class: "qtext" }, Q.ayahText(a)), h("div", { class: "t2" }, Q.ref(a)))));
  }));
}

// ---------- التلاوات ----------
const Reciters = {
  list: null,
  FALLBACK: [["afs", "مشاري راشد العفاسي", "https://server8.mp3quran.net/afs/"], ["basit", "عبد الباسط عبد الصمد (مرتل)", "https://server7.mp3quran.net/basit/"], ["husr", "محمود خليل الحصري", "https://server13.mp3quran.net/husr/"], ["minsh", "محمد صديق المنشاوي", "https://server10.mp3quran.net/minsh/"], ["maher", "ماهر المعيقلي", "https://server12.mp3quran.net/maher/"], ["s_gmd", "سعد الغامدي", "https://server7.mp3quran.net/s_gmd/"], ["sds", "عبد الرحمن السديس", "https://server11.mp3quran.net/sds/"], ["shur", "سعود الشريم", "https://server7.mp3quran.net/shur/"], ["yasser", "ياسر الدوسري", "https://server11.mp3quran.net/yasser/"], ["ajm", "أحمد بن علي العجمي", "https://server10.mp3quran.net/ajm/"], ["frs_a", "فارس عباد", "https://server8.mp3quran.net/frs_a/"], ["abkr", "إدريس أبكر", "https://server6.mp3quran.net/abkr/"], ["qtm", "ناصر القطامي", "https://server6.mp3quran.net/qtm/"], ["ayyub", "محمد أيوب", "https://server8.mp3quran.net/ayyub/"]],
  EXTRA: [{ key: "kaseb", name: "أحمد كاسب", server: "https://archive.org/download/Ahmad-Kaseb/", rewaya: "حفص عن عاصم - مرتل", id: 90001 },
    { key: "mutairi", name: "سلمان المطيري", server: "https://media.way2quran.com/salman-obaid-al-mutairi/hafs-an-asim/", rewaya: "حفص عن عاصم - مرتل", id: 90003 },
    // الشيخ جابر القيطان: ١٩ سورة كاملة و٦ مقاطع «ما تيسر» صوت من الطريق إلى القرآن (نفس تسجيلات قناته الرسمية)، ومعاها الفيديوهات للمشاهدة
    { key: "qaitan", name: "جابر القيطان", server: "https://media.way2quran.com/jaber-al-qaitan/hafs-an-asim/", rewaya: "حفص عن عاصم - مرتل", id: 90002, surahs: "2,3,8,12,18,19,28,31,36,40,45,50,55,69,76,78,79,80,81,82,83,84,85,86,96", parts: "3,19,28,45,50,76", yt: "2:hBzGARHV2wo,8:WQOvIrzA1mU,12:vVQlV3eKLig,18:A_Njlr3D_xU,31:Qst15RlaTWA,36:X7_6yxVgZoQ,40:iEHa7COZfnI,69:MWe_cGxdNrI,78:bbDhwKYrS4k,79:geWMbFpPrOo,80:exgVAcEq998,81:ZPwXTG90dlI,82:j5LpZGCOKE0,83:sXtp2VhwAVo,84:bid1UPucSEc,85:eOLht6bbjVs,86:vmlSJNdwGsw,96:F92v2tDA8hA" }],
  photos: null,
  async load() {
    if (this.list) return this.list;
    let out = [];
    try {
      const r = await fetch("https://mp3quran.net/api/v3/reciters?language=ar");
      const js = await r.json();
      for (const x of js.reciters || []) for (const m of x.moshaf || []) {
        if (!m.server || !/^https?:/.test(m.server)) continue;
        out.push({ key: x.id + "_" + m.id, id: x.id, name: x.name, server: m.server.replace(/^http:/, "https:"), rewaya: m.name, surahs: m.surah_list });
      }
    } catch (e) { out = []; }
    if (!out.length) out = this.FALLBACK.map(f => ({ key: f[0], name: f[1], server: f[2], rewaya: "حفص عن عاصم" }));
    for (const e of this.EXTRA) if (!out.some(x => Q.norm(x.name) === Q.norm(e.name))) out.push(Object.assign({}, e));
    out.sort((a, b) => a.name.localeCompare(b.name, "ar"));
    this.list = out;
    return out;
  },
  /** القارئ المختار، ولو متسجّل باسمه في القائمة الاحتياطية بنلاقيه برقمه، وإلا فالعفاسي بمصحفه الكامل */
  cur(list) { const k = P.get("reciter", ""), by = x => list.find(r => r.key === x && !(r.yt && !r.server)); return by(k) || by(this.IDS[k]) || by(this.IDS.afs) || by("afs") || list[0]; },
  IDS: { afs: "123_123", basit: "51_53", husr: "118_118", minsh: "112_112", maher: "102_102", s_gmd: "30_30", sds: "54_54", shur: "31_31", yasser: "92_92", ajm: "5_5", frs_a: "81_81", abkr: "12_12", qtm: "86_86", ayyub: "109_109" },
  async photoMap() {
    if (this.photos) return this.photos;
    this.photos = {};
    try {
      const t = await load("reciter_imgs/index.txt", "text").catch(() => "");
      for (const line of t.split("\n")) { const [n, f] = line.split("|"); if (n && f) this.photos[Q.norm(n)] = f.trim(); }
    } catch (e) {}
    return this.photos;
  },
  has(r, s) { if (!r.surahs) return true; return String(r.surahs).split(",").map(x => x.trim()).includes(String(s)); },
  part(r, s) { return !!r.parts && String(r.parts).split(",").includes(String(s)); },
  ytId(r, s) { if (!r.yt) return null; const m = r.yt.split(",").find(x => x.split(":")[0] === String(s)); return m ? m.split(":")[1] : null; },
  // دورة لمشغّل الفيديو بسور قارئ يوتيوب
  ytCourse(r) {
    const v = [], tt = [];
    for (let s = 1; s <= 114; s++) { const id = this.ytId(r, s); if (id) { v.push([id]); tt.push("سورة " + Q.plain(s - 1)); } }
    return { id: "rec_" + r.key, t: "تلاوات " + r.name, d: "من القناة الرسمية للقارئ على يوتيوب", s: "", v, tt };
  },
  url(r, s) { return r.server + String(s).padStart(3, "0") + (this.part(r, s) ? "-001" : "") + ".mp3"; },
};

// ---------- الإذاعات ----------
// كل الإذاعات بث مباشر جوه الموقع: البث الرسمي (القاهرة والسعودية والحرمين والشارقة) وإذاعات mp3quran.net
const Radio = {
  CATS: ["الكل", "المفضّلة", "تلاوات القرّاء", "التفسير", "الرقية الشرعية", "الأذكار والأدعية", "الفتاوى والفقه", "السيرة والقصص", "روايات وقراءات", "ترجمات المعاني", "أخرى"],
  classify(name) {
    const n = Q.norm(name), has = (...w) => w.some(x => n.includes(Q.norm(x)));
    if (has("رقية")) return 4; if (has("تفسير")) return 3; if (has("فتاو", "فقه", "فتوى")) return 6;
    if (has("أذكار", "أدعية", "دعاء")) return 5; if (has("سيرة", "قصص", "صحابة", "أنبياء")) return 7;
    if (has("ترجم", "english", "francais", "لغة")) return 9;
    if (has("ورش", "قالون", "الدوري", "السوسي", "شعبة", "البزي", "قنبل", "خلف", "هشام", "ابن ذكوان", "قراءات")) return 8;
    if (has("آيات", "سورة", "مختصر", "متنوع", "إذاعة")) return 10;
    return 2;
  },
  async load() {
    if (this.data) return this.data;
    const d = await load("radios.json");
    const off = d.official.map(x => ({ name: x[0], sub: x[1], video: x[2] === "v", alt: x[3], url: x[3][0], official: true }));
    const list = d.list.map(x => ({ name: x[0].trim(), url: x[1], alt: [x[1]], cat: this.classify(x[0]) }));
    this.data = { off, list };
    fetch("https://mp3quran.net/api/v3/radios?language=ar").then(r => r.json()).then(j => {
      const have = new Set(list.map(x => x.url));
      (j.radios || []).forEach(x => { if (x.url && !have.has(x.url)) list.push({ name: x.name.trim(), url: x.url.replace(/^http:/, "https:"), alt: [x.url], cat: this.classify(x.name) }); });
    }).catch(() => {});
    return this.data;
  },
  key: u => "rf_" + u,
  ok(u) { if (!u) return; P.put(this.key(u), 0); const r = [u, ...P.get("radio_recent", []).filter(x => x !== u)].slice(0, 8); P.put("radio_recent", r); },
  failed(u) { if (!u) return; P.put(this.key(u), (P.get(this.key(u), 0) || 0) + 1); P.put(this.key(u) + "_at", Date.now()); },
  deadUrl(u) { return P.get(this.key(u), 0) >= 3 && Date.now() - P.get(this.key(u) + "_at", 0) < 3 * 864e5; },
  dead(s) { return s.alt.every(u => this.deadUrl(u)); },
  pick(s) { return s.alt.find(u => !this.deadUrl(u)) || s.url; },
  fav(s) { return P.get("radio_fav2", []).includes(s.url); },
  toggleFav(s) { const f = P.get("radio_fav2", []); P.put("radio_fav2", f.includes(s.url) ? f.filter(x => x !== s.url) : [...f, s.url]); },
  isOn(s) { return Player.mode === "stream" && s.alt.some(u => Player.url && Player.url.split("?r=")[0] === u.split("?r=")[0] || Player.url === u); },
  play(s, around) {
    Player.stations = (around || []).filter(x => !x.video).map(x => [x.name, this.pick(x)]);
    Player.playStream(this.pick(s), s.name, s.official ? s.sub : "بث مباشر");
  },
};

function RadioScreen(cat0) {
  let q = "", cat = cat0 || 0, showDead = false, sleepAt = 0;
  return screen("الإذاعات", () => lazy(() => Radio.load(), d => {
    const root = h("div");
    const draw = () => {
      const all = d.off.length + d.list.length;
      const playing = Player.mode === "stream" && Player.audio && !Player.audio.paused;
      const nowCard = Player.mode === "stream" ? h("div", { class: "rd-now" },
        h("div", { class: "row center-y" }, h("div", { class: "rd-eq" + (playing ? " on" : "") }, h("i"), h("i"), h("i"), h("i"), h("i")),
          h("div", { class: "flex" }, h("div", { class: "rd-live" }, Player.note || (playing ? "● بث مباشر الآن" : "متوقفة مؤقتًا")), h("b", { class: "rd-name" }, Player.title),
            sleepAt ? h("div", { class: "small" }, arDigits("هتقف بعد " + Math.max(1, Math.ceil((sleepAt - Date.now()) / 60000)) + " دقيقة")) : null)),
        h("div", { class: "row center rd-ctl" },
          Player.stations && Player.stations.length > 1 ? h("button", { class: "rd-b", onclick: () => { Player.step(-1); setTimeout(draw, 300); } }, icon("next", 22)) : null,
          h("button", { class: "rd-b big", onclick: () => { const a = Player.audio; if (a.paused) a.play().catch(() => {}); else a.pause(); setTimeout(draw, 200); } }, icon(playing ? "pause" : "play", 30)),
          Player.stations && Player.stations.length > 1 ? h("button", { class: "rd-b", onclick: () => { Player.step(1); setTimeout(draw, 300); } }, icon("prev", 22)) : null,
          h("button", { class: "rd-b" + (sleepAt ? " gold" : ""), onclick: () => pick("مؤقّت النوم", ["١٥ دقيقة", "٣٠ دقيقة", "٤٥ دقيقة", "ساعة", "ساعة ونص", "ساعتين", "إيقاف المؤقّت"], -1, i => {
            clearTimeout(Player._sleep); sleepAt = 0;
            if (i < 6) { const m = [15, 30, 45, 60, 90, 120][i]; sleepAt = Date.now() + m * 60000; Player._sleep = setTimeout(() => { Player.audio && Player.audio.pause(); sleepAt = 0; }, m * 60000); toast("الإذاعة هتقف بهدوء بعد " + ["١٥ دقيقة", "٣٠ دقيقة", "٤٥ دقيقة", "ساعة", "ساعة ونص", "ساعتين"][i]); }
            draw();
          }) }, icon("clock", 22))))
        : h("div", { class: "pat full" }, h("b", { class: "pat-t blk" }, "الإذاعات الإسلامية"), h("div", { class: "pat-s small" }, arDigits(all + " إذاعة بث مباشر")));
      const offRow = h("div", { class: "rd-off" }, ...d.off.map(s => h("div", { class: "rd-oc tap" + (Radio.isOn(s) ? " on" : ""), onclick: () => {
        if (s.video) App.push(LiveVideo(s)); else if (Radio.isOn(s)) { const a = Player.audio; a.paused ? a.play() : a.pause(); setTimeout(draw, 200); } else { Radio.play(s, d.off); setTimeout(draw, 300); }
      } }, h("div", { class: "rd-oi" }, icon(s.video ? (s.name.includes("النبوي") ? "mosque" : "kaaba") : "radio", 26)), h("b", null, s.name), h("span", { class: "rd-dot" }, s.video ? "● فيديو مباشر" : "● مباشر"))));
      const rec = (P.get("radio_recent", []) || []).map(u => [...d.off, ...d.list].find(s => !s.video && s.alt.includes(u))).filter(Boolean);
      const inp = h("input", { class: "input search", placeholder: "ابحث عن إذاعة أو قارئ…", type: "search", value: q });
      const lst = h("div");
      const fill = () => {
        q = inp.value.trim(); const n = Q.norm(q); let deadN = 0;
        const pool = cat === 1 ? [...d.off.filter(s => !s.video), ...d.list] : d.list;
        const shown = pool.filter(x => (!n || Q.norm(x.name).includes(n)) && (cat !== 1 || Radio.fav(x)) && (cat < 2 || x.cat === cat)).filter(x => { if (Radio.dead(x) && !showDead) { deadN++; return false; } return true; });
        lst.replaceChildren(...[...shown.map(x => h("div", { class: "srow tap" + (Radio.isOn(x) ? " on" : ""), onclick: () => { Radio.play(x, shown); setTimeout(draw, 300); } }, icon("radio", 22),
          h("div", { class: "flex" }, h("b", null, x.name), h("div", { class: "muted small" }, Radio.isOn(x) ? "● شغّالة" : Radio.dead(x) ? "كانت واقفة آخر مرة" : Radio.CATS[Math.max(2, x.cat || 2)])),
          h("button", { class: "hbtn", style: Radio.fav(x) ? { color: "#D0453A" } : null, onclick: e => { e.stopPropagation(); Radio.toggleFav(x); fill(); } }, icon("heart", 20)), icon("play", 20))),
          shown.length ? null : h("div", { class: "muted pad" }, cat === 1 ? "لسه مفيش إذاعات مفضّلة. اضغط القلب جنب أي إذاعة." : "مفيش نتائج."),
          deadN ? h("div", { class: "center tap pad", style: { color: "var(--primary)" }, onclick: () => { showDead = true; fill(); } }, arDigits("فيه " + deadN + " إذاعة واقفة دلوقتي ومستخبية. اعرضها")) : null].filter(Boolean));
      };
      inp.oninput = fill; fill();
      const cats = h("div", { class: "chips scroll padx" }, ...Radio.CATS.map((c, i) => { const n = d.list.filter(x => x.cat === i).length; return i > 1 && !n ? null : chip(c + (i > 1 ? " (" + arDigits(n + "") + ")" : ""), cat === i, () => { cat = i; draw(); }); }));
      root.replaceChildren(...[nowCard, section("البث المباشر الرسمي"), offRow,
        rec.length ? section("سمعتها مؤخرًا") : null, rec.length ? h("div", { class: "chips scroll padx" }, ...rec.map(s => chip(s.name, Radio.isOn(s), () => { Radio.play(s, rec); setTimeout(draw, 300); }))) : null,
        section("كل الإذاعات"), h("div", { class: "search-box" }, icon("search", 20), inp), cats, card(lst)].filter(Boolean));
    };
    draw();
    return root;
  }));
}

// بث الحرمين بالفيديو جوه الموقع
function LiveVideo(s) {
  return screen(s.name, () => {
    const v = h("video", { class: "rd-video", controls: true, autoplay: true, playsinline: true });
    const st = h("div", { class: "muted small center" }, "بيتصل بالبث…");
    const go = async () => {
      if (Player.audio && !Player.audio.paused) Player.audio.pause();
      if (v.canPlayType("application/vnd.apple.mpegurl")) { v.src = s.url; v.play().catch(() => {}); return; }
      try {
        if (!window.Hls) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js"; sc.onload = ok; sc.onerror = no; document.head.append(sc); });
        const hl = new Hls(); hl.loadSource(s.url); hl.attachMedia(v); v.play().catch(() => {});
        hl.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) st.textContent = "البث مش متاح دلوقتي. جرّب تاني بعد شوية"; });
      } catch (e) { st.textContent = "المتصفح ده مش بيشغّل البث بالفيديو. استخدم «اسمع الصوت بس»"; }
    };
    v.addEventListener("playing", () => st.textContent = "● مباشر");
    go();
    return h("div", null, v, st, card(h("b", null, s.name), h("div", { class: "muted small" }, s.sub),
      h("div", { class: "row gap", style: { marginTop: "10px" } }, h("button", { class: "btn", onclick: () => { v.pause(); Player.stations = null; Player.playStream(s.url, s.name, s.sub); App.pop(); } }, "اسمع الصوت بس"), h("button", { class: "btn ghost", onclick: go }, "إعادة الاتصال"))));
  }, { onHide() { document.querySelectorAll(".rd-video").forEach(v => v.pause()); } });
}
