"use strict";
/* المصحف الذكي: كل الطبعات والروايات مرسومة بنفس مقاسات التطبيق، وملء الشاشة، والتقليب، وخيارات الآية، والتلاوة مع الإبراز */

// ---------- مصدر الصفحات (حفص أو إحدى الروايات) ----------
const ED_NAMES = { warsh: "رواية ورش عن نافع", qalun: "رواية قالون عن نافع", shubah: "رواية شعبة عن عاصم", duri: "رواية الدوري عن أبي عمرو", susi: "رواية السوسي عن أبي عمرو", bazzi: "رواية البزي عن ابن كثير" };
const ED_PRINTED = ["warsh", "qalun", "shubah", "duri"];
class MSrc {
  static cache = {};
  static async get(key) {
    if (this.cache[key]) return this.cache[key];
    const m = new MSrc(); m.key = key; m.isHafs = key === "hafs";
    await Q.load();
    if (m.isHafs) {
      const ls = (await load("q_layout.txt", "text")).split("\n").map(x => x.trim() ? x.trim().split(",").map(Number) : []);
      Object.assign(m, { name: "مصحف المدينة • رواية حفص عن عاصم", count: "الكوفي", words: Q.words, ayahStarts: Q.ayahStarts, pageStarts: Q.pageStarts, surahFirst: Q.surahFirst, surahAyahs: Q.surahs.map(s => s[2]), surahNames: Q.surahs.map(s => s[0]),
        basm: Q.surahs.map((s, i) => i !== 0 && i !== 8), juzStarts: Q.juzStarts, lineStarts: ls[0] || [], subStarts: ls[1] || [], hizbStarts: ls[2] || [], sajdat: ls[3] || [], subPer: 4, font: "quran" });
    } else {
      const all = await load("ed_" + key + ".txt", "text"), nl = all.indexOf("\n"), j = JSON.parse(all.slice(0, nl));
      const w = all.slice(nl + 1).split("\n"); while (w.length && !w[w.length - 1]) w.pop();
      let f = 0; const first = j.surahs.map(s => { const x = f; f += s[1]; return x; });
      Object.assign(m, { name: j.name, count: j.count, words: w, ayahStarts: j.ayah_starts, pageStarts: j.page_starts, lineStarts: j.line_starts || [], juzStarts: j.juz_starts || [], hizbStarts: j.hizb_starts || [], subStarts: j.sub_starts || [], subPer: j.sub === "thumn" ? 8 : 4,
        sajdat: j.sajdat || [], hafs: j.hafs || [], surahNames: j.surahs.map(s => s[0]), surahAyahs: j.surahs.map(s => s[1]), basm: j.surahs.map(s => s[2] === 1), surahFirst: first, font: "ed_" + key });
      await MFont.file(m.font, "fonts/ed_" + key + ".ttf");
    }
    return (this.cache[key] = m);
  }
  wordEnd(a) { return a + 1 < this.ayahStarts.length ? this.ayahStarts[a + 1] : this.words.length; }
  pageEnd(p) { return p + 1 < this.pageStarts.length ? this.pageStarts[p + 1] : this.words.length; }
  ayahOfWord(w) { return w < this.ayahStarts[0] ? -1 : Q.floor(this.ayahStarts, w); }
  surahOfAyah(a) { return Q.floor(this.surahFirst, Math.max(0, a)); }
  ayahNo(a) { return a - this.surahFirst[this.surahOfAyah(a)] + 1; }
  pageOfWord(w) { return Q.floor(this.pageStarts, w); }
  pageOfAyah(a) { return this.pageOfWord(this.ayahStarts[a]); }
  surahStartWord(s) { return s === 0 ? 0 : this.ayahStarts[this.surahFirst[s]]; }
  plainName(s) { return this.surahNames[s].replace(/[\u064B-\u0652\u0670]/g, ""); }
  ref(a) { return "سورة " + this.plainName(this.surahOfAyah(a)) + "، الآية " + num(this.ayahNo(a)); }
  toHafs(a) { return this.isHafs ? a : this.hafs[a] || 0; }
  fromHafs(x) { if (this.isHafs) return x; const i = this.hafs.findIndex(v => v >= x); return i < 0 ? this.hafs.length - 1 : i; }
  ayahText(a) { return this.words.slice(this.ayahStarts[a], this.wordEnd(a)).join(" "); }
  endMark(n) { const t = "\u06DD" + toAr(n); return this.key === "duri" ? t.slice(1) : t; }
  basmalah() { const s = this.ayahStarts[0]; return this.words.slice(s > 0 ? 0 : s, s > 0 ? s : this.wordEnd(0)).join(" "); }
  juz(p) { return this.juzStarts.length ? "الجزء " + num(Q.floor(this.juzStarts, this.pageStarts[p]) + 1) : ""; }
  hizb(p) {
    if (!this.subStarts.length) return this.hizbStarts.length ? "الحزب " + num(Q.floor(this.hizbStarts, this.pageStarts[p]) + 1) : "";
    const k = Q.floor(this.subStarts, this.pageStarts[p]), q = k % this.subPer;
    return "الحزب " + num(Math.floor(k / this.subPer) + 1) + (this.subPer === 4 ? ["", " • ربع", " • نصف", " • ثلاثة أرباع"][q] : q ? " • الثُّمن " + num(q + 1) : "");
  }
  sajdahIn(p) { const f = this.pageStarts[p], t = this.pageEnd(p); return this.sajdat.some(s => s >= f && s < t); }
  sajdahAyah(a) { const f = this.ayahStarts[a], t = this.wordEnd(a); return this.sajdat.some(s => s >= f && s < t); }
  /** تنبيه التقليب: بداية جزء أو حزب أو جزء منه، وموضع سجدة التلاوة */
  notice(p) {
    const f = this.pageStarts[p], t = this.pageEnd(p), inP = s => s >= f && s < t; let mark = null;
    const j = this.juzStarts.findIndex((s, i) => i > 0 && inP(s)); if (j > 0) mark = "بداية الجزء " + num(j + 1);
    if (!mark && this.subStarts.length) {
      const k = this.subStarts.findIndex((s, i) => i > 0 && inP(s));
      if (k > 0) { const hz = "الحزب " + num(Math.floor(k / this.subPer) + 1), q = k % this.subPer; mark = q === 0 ? "بداية " + hz : this.subPer === 4 ? ["", "ربع ", "نصف ", "ثلاثة أرباع "][q] + hz : "الثُّمن " + num(q + 1) + " من " + hz; }
    } else if (!mark) { const k = this.hizbStarts.findIndex((s, i) => i > 0 && inP(s)); if (k > 0) mark = "بداية الحزب " + num(k + 1); }
    const sj = this.sajdahIn(p) ? "۩ موضع سجدة تلاوة" : null;
    return mark ? "۞ " + mark + (sj ? "  •  " + sj : "") : sj;
  }
}

// ---------- الخطوط ----------
const MFont = {
  map: {},
  file(fam, path) { return this.map[fam] || (this.map[fam] = this.add(fam, "url(" + DATA + path + ")").catch(e => { delete this.map[fam]; throw e; })); },
  async add(fam, src) { let f; for (let i = 0; ; i++) { f = new FontFace(fam, src); try { await f.load(); break; } catch (e) { if (i > 2 || !navigator.onLine) throw e; await new Promise(r => setTimeout(r, 300 * (i + 1))); } } document.fonts.add(f); return fam; },
  /** المصحف المجوّد بالليل: لوحة الألوان التانية اللي جوه الخط نفسه تبقى هي الأولى */
  dark(fam, path) {
    const k = fam + "d";
    return this.map[k] || (this.map[k] = fetch(DATA + path).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); }).then(buf => {
      const d = new DataView(buf), n = d.getUint16(4);
      for (let i = 0; i < n; i++) { const r = 12 + 16 * i; if (d.getUint32(r) === 0x4350414C) { const o = d.getUint32(r + 8); if (d.getUint16(o + 4) > 1) d.setUint16(o + 12, d.getUint16(o + 14)); } }
      return this.add(k, buf);
    }).catch(e => { delete this.map[k]; throw e; }));
  },
};

// ---------- طبعات خطوط المجمع: ٤ = ١٤٠٥، ٥ = ١٤٢١، ٦ = المجوّد الملوّن ----------
const Qcf = {
  E: { 4: { bin: "qcf1405.bin", bs: ["qcfbs1", "qcf1405/QCF_BSML.TTF"], f: p => "qcf1405/QCF_P" + p + ".TTF" }, 5: { bin: "qcf1421.bin", bs: ["qcfbs2", "qcf1421/QCF2BSML.ttf"], f: p => "qcf1421/QCF2" + p + ".ttf" }, 6: { bin: "qcf4.bin", bs: ["qcfbs2", "qcf1421/QCF2BSML.ttf"], f: p => "qcf4/QCF4P" + p + ".ttf" } },
  D: {},
  async load(v) {
    if (this.D[v]) return this.D[v];
    const b = new Uint8Array(await load(this.E[v].bin, "buf")); let o = 4; const P = [], first = [];
    for (let p = 0; p < 604; p++) {
      const n = b[o++], L = []; let fa = 1e9;
      for (let i = 0; i < n; i++) { const type = b[o], g = b[o + 1]; o += 2; const G = []; for (let k = 0; k < g; k++) { const a = (b[o + 2] << 8) | b[o + 3]; G.push({ c: String.fromCharCode((b[o] << 8) | b[o + 1]), a: a === 0xFFFF ? -1 : a, t: b[o + 4] }); if (a !== 0xFFFF && a < fa) fa = a; o += 5; } L.push({ type, G }); }
      P.push(L); first.push(fa === 1e9 ? (p ? first[p - 1] : 0) : fa);
    }
    return (this.D[v] = { P, first });
  },
  pageOf(v, a) { const f = this.D[v].first; let p = 0; for (let i = 0; i < 604; i++) if (f[i] <= a) p = i; else break; return p; },
  onPage(v, p, a) { return this.D[v].P[p].some(l => l.G.some(g => g.a === a)); },
  async fonts(v, p, dk) {
    const e = this.E[v], n = String(p + 1).padStart(3, "0"), fam = "qp" + v + "_" + n;
    const [pf, bf] = await Promise.all([v === 6 && dk ? MFont.dark(fam, e.f(n)) : MFont.file(fam, e.f(n)), MFont.file(e.bs[0], e.bs[1])]);
    return { pf, bf };
  },
  LEGEND: [["#b50000", "#e30000", "مد لازم ٦ حركات"], ["#f40000", "#ff5e8e", "مد واجب متصل ٤ أو ٥ حركات"], ["#ff7b00", "#ff8e3b", "مد جائز: منفصل، أو عارض للسكون عند الوقف ٢ أو ٤ أو ٦"], ["#ce9e00", "#ffc1e0", "مد طبيعي حركتان"], ["#09b000", "#26b55d", "غنة حركتان (نون وميم): إخفاء، إقلاب، إدغام بغنة، مشدد"], ["#3f48e6", "#3c84d5", "تفخيم: الراء المفخمة وحروف الاستعلاء (خص ضغط قظ)"], ["#2fadff", "#00deff", "قلقلة: ق ط ب ج د الساكنة"], ["#a5a5a5", "#9d9999", "حروف تُكتب ولا تُنطق"]],
  legend(dk) { return this.LEGEND.map(x => h("div", { class: "row gap center-y pad-s" }, h("span", { style: { width: "16px", height: "16px", borderRadius: "8px", background: dk ? x[1] : x[0], flex: "none" } }), h("span", { class: "flex" }, x[2]))); },
};

// ---------- ألوان الورق ----------
const Paper = {
  cur() { const p = P.get("q_paper", 0); return P.get("q_night", false) ? (P.get("q_night_style", 3) === 2 ? 2 : 3) : Math.min(1, p); },
  dark: p => p >= 2, bg: p => ["#FFFFFF", "#FBF5E6", "#14191E", "#000000"][p], ink: p => ["#111111", "#2A2215", "#DCD6C8", "#ECECEC"][p],
  frame: p => p >= 2 ? "79,184,146" : "46,139,103", fill: p => p >= 2 ? "#1B5E47" : "#1E7A57", ring: p => p >= 2 ? "#7AD3AC" : "#9ADBBF",
  sel: p => p >= 2 ? "rgba(43,179,163,.30)" : "rgba(31,163,148,.18)", play: p => p >= 2 ? "rgba(79,199,180,.40)" : "rgba(43,179,163,.30)",
};

// ---------- رسم صفحة ----------
const HH = 26, FH = 24;
function rr(c, x, y, w, hh, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, hh, r) : c.rect(x, y, w, hh); }
function star8(c, x, y, r) { for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i < 4; i++) { const a = (k * 45 + i * 90 + 45) * Math.PI / 180; c[i ? "lineTo" : "moveTo"](x + r * Math.cos(a), y + r * Math.sin(a)); } c.closePath(); c.fill(); } }

class PageView {
  /** spec: {key, view, tj}؛ view: ٠ مطبوعة، ١ أسطر بالخط، ٤/٥/٦ خطوط المجمع */
  constructor(spec, page, paper, compact) { Object.assign(this, spec); this.page = page; this.paper = paper; this.compact = !!compact; this.sel = -1; this.play = -1; this.hits = []; this.cv = h("canvas", { class: "mpg" }); this.cv._pv = this; }
  async prepare() {
    this.src = await MSrc.get(this.key);
    if (this.view === 0) this.d = this.lines0(await Mushaf.page(this.key, this.page));
    else if (this.view >= 4) { this.L = (await Qcf.load(this.view)).P[this.page]; Object.assign(this, await Qcf.fonts(this.view, this.page, Paper.dark(this.paper))); }
    else { if (this.key === "hafs") await document.fonts.load("20px quran"); if (this.tj) await TJ.loadSpans(); this.rows = this.buildRows(); }
    await Promise.all([document.fonts.load("bold 20px amiri"), document.fonts.load("20px amiri")]);
    this.ready = true; return this;
  }
  natural(W) { const sd = this.compact ? 4 : 7; if (this.view === 0) return (W - 2 * sd) * 548 / 337 + (this.compact ? 8 : HH + FH); if (this.view >= 4) return (W - 2 * sd) * 1.58 + (this.compact ? 8 : HH + FH); return (W - 20) * 36.6 / 337 * 15 + (this.compact ? 12 : HH + FH + 4); }
  /** W عرض المكان، vh ارتفاعه: الصفحة تملا الشاشة من غير تمرير (أو بمقاسها الطبيعي لو الإعداد مقفول) */
  draw(W, vh) {
    this.W = W; const nat = this.natural(W), H = this.compact ? nat : P.get("q_fit", true) || nat < vh ? vh : nat; this.H = H;
    const dpr = Math.min(3, window.devicePixelRatio || 1), cv = this.cv;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + "px"; cv.style.height = H + "px";
    const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); this.c = c; c.direction = "rtl"; c.textBaseline = "alphabetic";
    c.fillStyle = Paper.bg(this.paper); c.fillRect(0, 0, W, H); this.hits = [];
    if (!this.compact) this.headFoot();
    if (!this.ready) return;
    if (this.view === 0) this.drawPrinted(); else if (this.view >= 4) this.drawQcf(); else this.drawLines();
  }
  again() { if (this.W) this.draw(this.W, this.vh || this.H); }
  headFoot() {
    const c = this.c, W = this.W, H = this.H, s = this.src; if (!s) return;
    const a0 = Math.max(0, s.ayahOfWord(s.pageStarts[this.page])), col = Paper.ink(this.paper);
    c.save(); c.globalAlpha = Paper.dark(this.paper) ? .55 : .5; c.fillStyle = col; c.font = "13px amiri"; c.textBaseline = "middle";
    const jz = s.juz(this.page), hz = s.hizb(this.page);
    c.textAlign = "left"; c.fillText(arDigits(s.plainName(s.surahOfAyah(a0))), 14, HH / 2 + 1);
    c.textAlign = "right"; c.fillText(arDigits([jz, hz].filter(Boolean).join("، ")), W - 14, HH / 2 + 1);
    const odd = (this.page + 1) % 2 === 1; c.textAlign = odd ? "right" : "left"; c.fillText(num(this.page + 1), odd ? W - 14 : 14, H - FH / 2 - 1); c.restore();
  }
  hl(a) { return a < 0 ? null : a === this.play ? Paper.play(this.paper) : a === this.sel ? Paper.sel(this.paper) : null; }
  frameBox(x, y, w, hh) {
    const c = this.c, fr = Paper.frame(this.paper); c.fillStyle = `rgba(${fr},${Paper.dark(this.paper) ? .07 : .04})`; rr(c, x, y, w, hh, 20); c.fill();
    c.strokeStyle = `rgba(${fr},.9)`; c.lineWidth = 1.6; rr(c, x, y, w, hh, 20); c.stroke(); c.lineWidth = .6; rr(c, x - 5, y - 5, w + 10, hh + 10, 25); c.stroke();
    c.fillStyle = `rgba(${fr},.9)`; star8(c, x + w / 2, y - 5, 6); star8(c, x + w / 2, y + hh + 5, 6);
  }
  // --- الطبعة المطبوعة ---
  lines0(d) { return d; }
  drawPrinted() {
    const c = this.c, d = this.d, W = this.W, H = this.H, top = this.compact ? 4 : HH, bot = this.compact ? 4 : FH, sd = this.compact ? 4 : 7, open = this.page < 2;
    const xa = open ? 36 : 4, xb = open ? Mushaf.VW - 36 : 341, y0 = open ? d.c0 - 26 : 0, y1 = open ? d.c1 + 26 : 548;
    let s = (W - 2 * sd) / (xb - xa); const av = H - top - bot; if ((y1 - y0) * s > av) s = av / (y1 - y0);
    const ox = (W - (xb - xa) * s) / 2 - xa * s, oy = top + Math.max(0, (av - (y1 - y0) * s) / 2) - y0 * s, fr = Paper.frame(this.paper), dk = Paper.dark(this.paper);
    this.g = { s, ox, oy };
    for (const [a, b] of d.heads) {
      const cy = oy + (a + b) / 2 * s, hh = Math.max(13, (b - a) / 2 + 5) * s, m = open ? 96 : 14, x0 = ox + m * s, x1 = ox + (Mushaf.VW - m) * s;
      c.fillStyle = `rgba(${fr},${dk ? .14 : .07})`; rr(c, x0, cy - hh, x1 - x0, 2 * hh, hh); c.fill(); c.strokeStyle = `rgba(${fr},.85)`; c.lineWidth = 1.1; rr(c, x0, cy - hh, x1 - x0, 2 * hh, hh); c.stroke();
      c.fillStyle = `rgba(${fr},.85)`; star8(c, x0 + hh + 2, cy, 5.5 * s); star8(c, x1 - hh - 2, cy, 5.5 * s);
    }
    if (open && d.polys.length) {
      const u = d.polys.reduce((q, p) => [Math.min(q[0], p.x0), Math.min(q[1], p.y0), Math.max(q[2], p.x1), Math.max(q[3], p.y1)], [1e9, 1e9, -1e9, -1e9]); for (const hd of d.heads) u[1] = Math.min(u[1], hd[0]);
      this.frameBox(ox + (u[0] - 16) * s, oy + (u[1] - 14) * s, (u[2] - u[0] + 32) * s, (u[3] - u[1] + 28) * s);
    }
    c.save(); c.translate(ox, oy); c.scale(s, s);
    for (const p of d.polys) { const x = this.hl(this.polyA(p)); if (x) { c.fillStyle = x; c.fill(p.path, "evenodd"); } }
    c.fillStyle = Paper.fill(this.paper); for (const m of d.marks) { c.beginPath(); c.arc((m[0] + m[2]) / 2, (m[1] + m[3]) / 2, Math.max(m[2] - m[0], m[3] - m[1]) * .47, 0, 7); c.fill(); }
    c.fillStyle = Paper.ring(this.paper); c.fill(d.orn, "evenodd"); c.fillStyle = "#fff"; c.fill(d.nm, "evenodd"); c.fillStyle = Paper.ink(this.paper); c.fill(d.ink, "evenodd");
    c.restore();
  }
  polyA(p) { const s = this.src; return p.s >= 1 && p.s <= 114 && p.a >= 1 && p.a <= s.surahAyahs[p.s - 1] ? s.surahFirst[p.s - 1] + p.a - 1 : -1; }
  // --- أسطر الطبعة بالخط الرقمي ---
  buildRows() {
    const s = this.src, from = s.pageStarts[this.page], to = s.pageEnd(this.page), rows = []; let li = Q.floor(s.lineStarts, from), cur = -2, wo = 0, sp = null;
    const st = new Map(s.surahFirst.map((f, i) => [s.surahStartWord(i), i]));
    for (; li < s.lineStarts.length && s.lineStarts[li] < to; li++) {
      const ls = s.lineStarts[li], le = li + 1 < s.lineStarts.length ? s.lineStarts[li + 1] : s.words.length;
      if (st.has(ls) && ls >= from) { const i = st.get(ls); rows.push({ type: 1, s: i }); if (s.basm[i] && i !== 0) rows.push({ type: 2, s: i }); }
      const T = [];
      for (let w = ls; w < le; w++) {
        const ay = s.ayahOfWord(w);
        if (ay !== cur) { cur = ay; wo = 0; if (ay >= 0) for (let k = s.ayahStarts[ay]; k < w; k++) wo += s.words[k].length + 1; sp = this.tj && s.isHafs && ay >= 0 ? (TJ.spans[ay] || "").split(" ").map(x => x.split(",").map(Number)).filter(x => x.length === 3 && !x.some(isNaN)) : null; }
        const t = { s: s.words[w], a: ay }; if (sp) { const g = sp.map(([a, b, k]) => [Math.max(a, wo) - wo, Math.min(b, wo + t.s.length) - wo, k]).filter(x => x[1] > x[0]); if (g.length) t.g = g; }
        wo += t.s.length + 1; T.push(t); if (ay >= 0 && w === s.wordEnd(ay) - 1) T.push({ s: s.endMark(s.ayahNo(ay)), a: ay, m: 1 });
      }
      rows.push({ type: 0, T });
    }
    return rows;
  }
  drawLines() {
    const c = this.c, W = this.W, H = this.H, s = this.src, R = this.rows, open = this.page < 2, pad = this.compact ? 6 : 10, hh = this.compact ? 6 : HH, av = this.compact ? 1e9 : H - HH - FH - 4, dk = Paper.dark(this.paper), ink = Paper.ink(this.paper), fr = Paper.frame(this.paper);
    let aw = W - 2 * pad, size, y = 0; const F = z => z + "px " + s.font, wOf = t => c.measureText(t).width; c.textAlign = "right";
    if (!open) { let pitch = aw * 36.6 / 337; const n = Math.max(15, R.length); if (P.get("q_fit", true) && n * pitch > av && av > 200) { const k = av / (n * pitch); pitch *= k; aw *= k; } size = .46 * pitch; for (const r of R) { r.y0 = y; r.h = pitch; y += pitch; } }
    else {
      const uh = r => r.type === 1 ? 2.25 : r.type === 2 ? 1.95 : 2.02; c.font = F(100); let need = 0; for (const r of R) if (!r.type) need = Math.max(need, r.T.reduce((a, t) => a + wOf(t.s), 0) + 22 * (r.T.length - 1));
      size = Math.max(11, Math.min(need ? 100 * aw * .62 / need : 22, 40)); const tot = R.reduce((a, r) => a + uh(r), 0) * size; if (tot > av && av > 200) size = Math.max(11, size * av / tot); for (const r of R) { r.y0 = y; r.h = uh(r) * size; y += r.h; }
    }
    const ax0 = (W - aw) / 2, yo = hh + (this.compact ? 0 : Math.max(0, (H - HH - FH - y) / 2)); for (const r of R) r.y = r.y0 + yo;
    c.font = F(size); const fm = c.measureText("بِسۡمِ"), asc = fm.fontBoundingBoxAscent || size, dsc = fm.fontBoundingBoxDescent || size * .4, base = r => r.y + r.h / 2 + (asc - dsc) / 2;
    if (open && R.length) { const a = R[0], z = R[R.length - 1]; this.frameBox(W * .13, a.y - 14, W * .74, z.y + z.h - a.y + 28); }
    for (const r of R) {
      if (r.type === 1) {
        const bh = Math.min(r.h, size * 2.25), top = r.y + (r.h - bh) / 2 + bh * .12, bt = r.y + (r.h - bh) / 2 + bh * .9, hx = open ? W * .2 : ax0;
        c.fillStyle = `rgba(${fr},${dk ? .14 : .07})`; rr(c, hx, top, W - 2 * hx, bt - top, size * .5); c.fill(); c.strokeStyle = `rgba(${fr},.85)`; c.lineWidth = Math.max(1, size / 22); rr(c, hx, top, W - 2 * hx, bt - top, size * .5); c.stroke();
        c.fillStyle = `rgba(${fr},.85)`; const cy = (top + bt) / 2; star8(c, hx + size * 1.1, cy, (bt - top) * .28); star8(c, W - hx - size * 1.1, cy, (bt - top) * .28);
        c.save(); c.font = "bold " + size * .92 + "px amiri"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = dk ? Paper.ring(this.paper) : Paper.fill(this.paper); c.fillText("سُورَةُ " + s.surahNames[r.s], W / 2, cy); c.restore(); continue;
      }
      c.font = F(size);
      if (r.type === 2) { c.fillStyle = ink; c.save(); c.textAlign = "center"; c.fillText(s.basmalah(), W / 2, base(r)); c.restore(); continue; }
      const ws = r.T.map(t => wOf(t.s)), n = ws.length; let sum = ws.reduce((a, b) => a + b, 0), gap = size * .22, k = 1; const nat = sum + gap * (n - 1), just = !open && n > 1 && nat >= aw * .6;
      if (just) { k = Math.max(.7, Math.min(1.12, (aw - gap * (n - 1)) / Math.max(1, sum))); sum *= k; gap = Math.max(size * .08, (aw - sum) / (n - 1)); } else if (!open && nat > aw) { k = Math.max(.7, aw / nat); sum *= k; gap *= k; }
      let x = ax0 + aw - (just ? 0 : (aw - sum - gap * (n - 1)) / 2); const b = base(r), lh = Math.min(r.h, size * 2.3), ly = r.y + (r.h - lh) / 2;
      r.T.forEach((t, i) => {
        const w = ws[i] * k, hl = this.hl(t.a); if (hl) { c.fillStyle = hl; c.fillRect(x - w - gap / 2, ly + lh * .06, w + gap, lh * .9); }
        this.hits.push([x - w - gap / 2, r.y, x + gap / 2, r.y + r.h, t.a]);
        c.save(); c.translate(x, b); c.scale(k, 1); c.fillStyle = t.m ? (dk ? Paper.ring(this.paper) : Paper.fill(this.paper)) : ink; c.fillText(t.s, 0, 0);
        // تلوين التجويد: نفس الكلمة كاملة مقصوصة على حدود الحرف، عشان الحروف تفضل متوصلة
        if (t.g) for (const [p, q, cat] of t.g) { const l = p ? wOf(t.s.slice(0, p) + "\u200D") : 0, e = q >= t.s.length ? ws[i] + size * .1 : wOf(t.s.slice(0, q) + "\u200D"); c.save(); c.beginPath(); c.rect(-e, -asc * 1.5, e - l, (asc + dsc) * 2.4); c.clip(); c.fillStyle = Paper.bg(this.paper); c.globalCompositeOperation = "source-atop"; c.fillStyle = MTJ(cat, dk); c.globalCompositeOperation = "source-over"; c.fillText(t.s, 0, 0); c.restore(); }
        c.restore(); x -= w + gap;
      });
    }
  }
  // --- خطوط المجمع لكل صفحة ---
  drawQcf() {
    const c = this.c, W = this.W, H = this.H, L = this.L, page = this.page, top = (this.compact ? 4 : HH + 4), bot = H - (this.compact ? 4 : FH + 4), cw = W - 2 * (this.compact ? 4 : 7) - (this.compact ? 0 : 6), dk = Paper.dark(this.paper), ink = Paper.ink(this.paper), fr = `rgb(${Paper.frame(this.paper)})`;
    let lh = (bot - top) / (page < 2 ? 15 : Math.max(15, L.length)), mx = 1; c.direction = "ltr"; c.textAlign = "left"; const w1 = (g, f, z) => { c.font = z + "px " + f; return c.measureText(g).width; };
    for (const l of L) if (l.type === 0) mx = Math.max(mx, l.G.reduce((a, g) => a + w1(g.c, this.pf, 100), 0)); if (page < 2) mx *= 1.35;
    const S = Math.min(100 * cw * .985 / mx, lh * .56), col = Math.min(cw, mx * S / 100 / .985), x0 = (W - col) / 2, used = L.length * lh * (page < 2 ? 1.25 : 1), t0 = top + Math.max(0, (bot - top - used) / 2); if (page < 2) lh *= 1.25;
    if (page < 2 && L.length) this.frameBox(x0 - 10, t0 - lh * .15, col + 20, lh * (L.length - 1) + lh * 1.25);
    L.forEach((l, i) => {
      const y = t0 + lh * i, cy = y + lh / 2, ay = l.type === 0, f = ay ? this.pf : this.bf, z = l.type === 1 ? S * .92 : S; const ws = l.G.map(g => w1(g.c, f, z)), tw = ws.reduce((a, b) => a + b, 0), gb = k => l.G[k].t !== 3 && l.G[k].t !== 5; let gaps = 0; for (let k = 1; k < l.G.length; k++) if (gb(k)) gaps++;
      const just = ay && page >= 2 && tw > col * .72 && gaps > 0, gap = just ? Math.max(0, (col - tw) / gaps) : 0; let x = just ? x0 + col : W / 2 + tw / 2;
      if (ay) {
        const pos = l.G.map((g, k) => { if (k && gb(k)) x -= gap; const r = x; x -= ws[k]; return [x, r]; });
        for (let k = 0; k < l.G.length;) { let e = k; while (e + 1 < l.G.length && l.G[e + 1].a === l.G[k].a) e++; const a = l.G[k].a, hl = this.hl(a); if (hl) { c.fillStyle = hl; rr(c, pos[e][0] - 2, y + lh * .04, pos[k][1] - pos[e][0] + 4, lh * .94, 6); c.fill(); } this.hits.push([pos[e][0] - gap / 2, y, pos[k][1] + gap / 2, y + lh, a]); k = e + 1; }
        c.font = z + "px " + f; l.G.forEach((g, k) => { c.fillStyle = g.t === 2 ? (dk ? Paper.ring(this.paper) : Paper.fill(this.paper)) : g.t === 4 || g.t === 5 ? fr : ink; c.fillText(g.c, pos[k][0], cy + S * .35); });
      } else {
        const mid = (t, zz, xx) => { c.font = zz + "px " + this.bf; const m = c.measureText(t); c.fillText(t, xx, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
        if (l.type === 1) { const box = String.fromCharCode(64544), bw = w1(box, this.bf, 100), hs = Math.min(S * 1.75, 100 * (col + 8) / bw, lh * 1.05 / .99); c.fillStyle = fr; mid(box, hs, (W - bw * hs / 100) / 2); }
        c.font = z + "px " + f; const m = c.measureText(l.G.map(g => g.c).join("")), b = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; c.fillStyle = ink; l.G.forEach((g, k) => { x -= ws[k]; c.fillText(g.c, x, b); });
      }
    });
    c.direction = "rtl";
  }
  hit(x, y) {
    if (this.view === 0 && this.g) {
      const px = (x - this.g.ox) / this.g.s, py = (y - this.g.oy) / this.g.s; let best = 12, a = -1;
      for (const p of this.d.polys) if (px >= p.x0 && px <= p.x1 && py >= p.y0 && py <= p.y1 && hitCtx.isPointInPath(p.path, px, py, "evenodd")) return this.polyA(p);
      for (const p of this.d.polys) { const d = Math.max(px < p.x0 ? p.x0 - px : px > p.x1 ? px - p.x1 : 0, py < p.y0 ? p.y0 - py : py > p.y1 ? py - p.y1 : 0); if (d < best) { best = d; a = this.polyA(p); } } return a;
    }
    let best = 1e9, a = -1; for (const r of this.hits) { if (y < r[1] || y > r[3] || r[4] < 0) continue; const d = x < r[0] ? r[0] - x : x > r[2] ? x - r[2] : 0; if (d < best) { best = d; a = r[4]; } } return best < 60 ? a : -1;
  }
  ayahY(a) { if (this.view === 0 && this.g) { const t = Math.min(...this.d.polys.filter(p => this.polyA(p) === a).map(p => p.y0)); return isFinite(t) ? this.g.oy + t * this.g.s : -1; } const r = this.hits.find(r => r[4] === a); return r ? r[1] : -1; }
}
function MTJ(c, d) {
  if (c === 1 || c === 2 || c === 3 || c === 5) return d ? "#5BD46E" : "#169200"; if (c === 4 || c === 12) return d ? "#8A9096" : "#A3A3A3"; if (c === 6) return d ? "#5CB8FF" : "#1A73E8"; if (c === 7) return d ? "#FF6B6B" : "#8B0000"; if (c === 8) return d ? "#FF8A8A" : "#E0201B"; if (c === 9 || c === 11) return d ? "#FFA45C" : "#F26B0F"; return d ? "#E6C15A" : "#C08A1E";
}

// ---------- الإعداد الحالي للطبعة ----------
const Ed = {
  key() { return P.get("q_ed", "hafs"); },
  view() {
    const k = this.key(); if (k !== "hafs") return ED_PRINTED.includes(k) && P.get("q_view_ed", 0) === 0 ? 0 : 1;
    let v = P.get("q_view", null);
    if (v === null) { const m = P.get("q_mode", "print"); v = m === "tajweed" ? 6 : m === "text" ? 2 : 0; P.put("q_view", v); }
    return v;
  },
  spec() { return { key: this.key(), view: this.view(), tj: this.key() === "hafs" && P.get("tj_mushaf", false) }; },
  LIST: [["hafs", 0, false, "مصحف المدينة النبوية ١٤٤١ هـ", "صفحات مجمع الملك فهد كما في المصحف المطبوع سنة ١٤٤١ (رواية حفص)، مع الضغط على الآيات والتلاوة والتحديد."],
    ["hafs", 5, false, "مصحف المدينة النبوية ١٤٢١ هـ", "طبعة ١٤٢١ لمجمع الملك فهد بخط كل صفحة كما طُبعت وأسطرها وزخرفة أسماء سورها، كاملة ٦٠٤ صفحة."],
    ["hafs", 4, false, "مصحف المدينة النبوية ١٤٠٥ هـ", "الطبعة الأولى لمجمع الملك فهد بخط كل صفحة كما طُبعت، كاملة ٦٠٤ صفحة، مع الضغط على الآيات والتلاوة والتحديد."],
    ["hafs", 6, false, "المصحف المجوّد الملوّن", "صفحات مصحف المدينة بخطوط مجمع الملك فهد الملوّنة بأحكام التجويد (المدود والغنة والقلقلة والتفخيم وما لا يُنطق)، كاملة ٦٠٤ صفحة."],
    ["hafs", 1, false, "مصحف المدينة بخط المجمع الرقمي", "نفس أسطر الطبعة وصفحاتها الـ ٦٠٤ بخط حفص الرقمي من المجمع، واضح جدًا على كل الشاشات ويدعم الوضع الليلي الكامل."],
    ["hafs", 1, true, "أسطر الخط مع تلوين التجويد", "نفس صفحات مصحف المدينة وأسطره الـ ١٥ مع تلوين أحكام التجويد (الغنّة والمدود والقلقلة والإخفاء والإدغام…) لتسهيل التلاوة الصحيحة."],
    ["hafs", 2, false, "نص متصل بخط كبير", "النص من غير التزام بأسطر الصفحة، وتقدر تكبّر الخط براحتك. مناسب لضعاف النظر."],
    ...Object.keys(ED_NAMES).flatMap(k => ED_PRINTED.includes(k) ? [[k, 0, false, ED_NAMES[k] + " (المصحف المطبوع)", "صفحات مصحف مجمع الملك فهد المطبوع لهذه الرواية بخطّه وزخرفته وأسطره كما هي، مع الضغط على الآيات والتحديد والوضع الليلي."], [k, 1, false, ED_NAMES[k] + " (بخط المجمع الرقمي)", "نفس صفحات الرواية وأسطرها بخط المجمع الرقمي، أوضح على الشاشات الصغيرة."]]
      : [[k, 1, false, ED_NAMES[k], "بخط مجمع الملك فهد الرقمي لهذه الرواية وصفحاتها وأسطرها من إصدار المجمع (١٥ سطر)."]])],
  same(e) { const s = this.spec(); return e[0] === s.key && e[1] === s.view && (e[1] !== 1 || e[0] !== "hafs" || e[2] === s.tj); },
  set(e) { P.put("q_ed", e[0]); if (e[0] === "hafs") { P.put("q_view", e[1]); if (e[1] === 1) P.put("tj_mushaf", e[2]); } else P.put("q_view_ed", e[1]); },
};

function EditionPicker(reader) {
  return screen("طبعات المصحف", () => {
    const pc = Paper.cur(), cur = Math.max(0, Ed.LIST.findIndex(e => Ed.same(e))); let shown = cur;
    const hafsA = reader ? reader.hafsAyah() : 0, strip = h("div", { class: "edp" }), dots = h("div", { class: "dots" }), nm = h("b", { class: "big center" }), ds = h("div", { class: "body center pad-s" }), go2 = h("button", { class: "btn pri wide" });
    const cards = Ed.LIST.map((e, i) => { const c = h("div", { class: "edc" + (i === cur ? " cur" : ""), style: { background: Paper.bg(pc), color: Paper.ink(pc) }, onclick: () => i === shown ? apply() : cards[i].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }) }, h("div", { class: "edf", style: { background: `linear-gradient(transparent,${Paper.bg(pc)})` } }), h("span", { class: "edn" }, e[3]), i === cur ? h("span", { class: "edk" }, "✓") : null); return c; });
    strip.append(...cards); Ed.LIST.forEach(() => dots.append(h("i")));
    const loadAt = async i => {
      const e = Ed.LIST[i], c = cards[i]; if (!e || c._l) return; c._l = 1;
      try {
        const src = await MSrc.get(e[0]); let p = src.pageOfAyah(src.fromHafs(hafsA));
        if (e[1] === 2) { c.prepend(h("div", { class: "qtext", style: { padding: "10px", fontSize: "20px" } }, Q.rangeText(Q.ayahOfWord(Q.pageStarts[p]), Q.ayahOfWord(src.pageEnd(p) - 1)))); return; }
        if (e[1] >= 4) { await Qcf.load(e[1]); p = Qcf.pageOf(e[1], hafsA); }
        const v = await new PageView({ key: e[0], view: e[1], tj: e[2] }, p, pc, true).prepare(); v.draw(c.clientWidth - 8, 900); c.prepend(v.cv);
      } catch (x) { c._l = 0; }
    };
    const upd = () => { const e = Ed.LIST[shown]; nm.textContent = arDigits(e[3]); ds.textContent = arDigits(e[4]); go2.textContent = shown === cur ? "✓ دي الطبعة الحالية، ارجع للقراءة" : "اقرأ بالطبعة دي"; [...dots.children].forEach((d, i) => d.classList.toggle("on", i === shown)); cards.forEach((c, i) => c.classList.toggle("off", i !== shown)); [shown - 1, shown, shown + 1].forEach(loadAt); };
    const apply = () => { const e = Ed.LIST[shown], a = hafsA; if (shown !== cur) { Ed.set(e); if (reader) reader.reopen(a); } App.pop(); };
    go2.onclick = apply;
    strip.addEventListener("scroll", () => { clearTimeout(strip._t); strip._t = setTimeout(() => { const m = strip.getBoundingClientRect(), x = m.left + m.width / 2; let b = 0, d = 1e9; cards.forEach((c, i) => { const r = c.getBoundingClientRect(), k = Math.abs(r.left + r.width / 2 - x); if (k < d) { d = k; b = i; } }); if (b !== shown) { shown = b; upd(); } }, 60); }, { passive: true });
    setTimeout(() => { const c = cards[cur]; strip.scrollLeft += c.getBoundingClientRect().left + c.offsetWidth / 2 - strip.getBoundingClientRect().left - strip.clientWidth / 2; upd(); }, 60); upd();
    return h("div", null, strip, dots, h("div", { class: "center pad-s" }, nm), ds, h("div", { class: "pad" }, go2));
  });
}

// ---------- القارئ ----------
function QuranReader(page, focusAyah) {
  const s = {
    title: "المصحف الشريف", noHeader: true, full: true, isReader: true, page: Math.max(0, Math.min(603, page || 0)), focus: focusAyah == null ? -1 : focusAyah, sel: -1, bars: !P.get("q_fs", true), playing: -1,
    hafs() { return Ed.key() === "hafs"; },
    build() {
      const pc = Paper.cur(); this.spec = Ed.spec(); this.pc = pc;
      this.root = h("div", { class: "mrd", tabindex: 0, style: { background: Paper.bg(pc), color: Paper.ink(pc) } });
      this.view = h("div", { class: "mvw" }); this.under = h("div", { class: "mun" }); this.scr = h("div", { class: "mscr" }, this.view, this.under);
      this.top = h("div", { class: "mtop" }); this.bot = h("div", { class: "mbot" });
      this.root.append(this.scr, this.top, this.bot);
      this.src = null;
      MSrc.get(this.spec.key).then(async src => {
        this.src = src;
        if (this.spec.view >= 4) { await Qcf.load(this.spec.view); if (this.focus >= 0 && !Qcf.onPage(this.spec.view, this.page, this.focus)) this.page = Qcf.pageOf(this.spec.view, this.focus); }
        if (this.focus >= 0) this.sel = this.focus;
        this.show(0); this.mkBars(); if (this.wirdTo >= 0 && !this.wOn) { this.wOn = 1; this.startRange(this.focus, this.wirdTo, 1); }
      }).catch(() => this.view.replaceChildren(empty("تعذّر تحميل المصحف. اتأكد من الاتصال بالإنترنت وجرّب تاني.")));
      this.gestures();
      return this.root;
    },
    size() { return [this.scr.clientWidth, this.scr.clientHeight]; },
    wide() { return this.scr.clientWidth > 700 ? Math.min(this.scr.clientWidth, Math.max(420, this.scr.clientHeight * .66)) : this.scr.clientWidth; },
    async mk(p) { const v = new PageView(this.spec, p, this.pc); v.vh = this.scr.clientHeight; v.sel = this.sel; v.play = this.playing; await v.prepare(); v.draw(this.wide(), v.vh); return v; },
    show(dir) {
      const p = this.page, src = this.src; if (!src) return;
      if (this.hafs()) { P.put("last_page", p); if (typeof Friday !== "undefined" && Friday.markPage) Friday.markPage(p); markKahf(p); } else P.put("last_page_" + this.spec.key, p);
      this.fillUnder(); this.updBars();
      if (this.spec.view === 2) { this.pv = null; this.view.replaceChildren(this.flow(p)); this.anim(dir); this.scr.scrollTop = 0; return; }
      const tk = this.tk = {}; const wait = setTimeout(() => { if (this.tk === tk && !this.view.firstChild) this.view.replaceChildren(h("div", { class: "loading", style: { height: "70vh" } }, h("span", { class: "spin" }), "جاري تجهيز الصفحة…")); }, 150);
      const pre = this.next && this.next.page === p && this.next.paper === this.pc ? Promise.resolve(this.next) : this.mk(p);
      pre.then(v => { clearTimeout(wait); if (this.tk !== tk) return; v.sel = this.sel; v.play = this.playing; v.draw(this.wide(), this.scr.clientHeight); this.pv = v; this.view.replaceChildren(v.cv); this.anim(dir); this.scr.scrollTop = 0; if (this.focus >= 0) { this.scrollTo(this.focus); this.focus = -1; }
        [p + 1, p - 1].forEach(q => { if (q >= 0 && q < 604) this.mk(q).then(n => { if (this.page === p) this[q > p ? "next" : "prev"] = n; }).catch(() => {}); }); })
        .catch(e => { console.error(e); clearTimeout(wait); if (this.tk === tk) this.view.replaceChildren(h("div", { class: "mfail" }, empty("تعذّر تحميل الصفحة. اتأكد من الاتصال بالإنترنت."), btn("جرّب تاني", false, () => this.show(0)))); });
    },
    anim(dir) { if (!dir || !P.get("anim", true)) return; const e = this.view; e.classList.remove("mvl", "mvr"); void e.offsetWidth; e.classList.add(dir > 0 ? "mvl" : "mvr"); },
    turn(d) {
      const np = this.page + d; if (np < 0 || np > 603) { toast(d > 0 ? "دي آخر صفحة في المصحف" : "دي أول صفحة في المصحف"); return; }
      this.page = np; this.unsel(); if (d < 0 && this.prev && this.prev.page === np) this.next = this.prev; this.show(d);
      const k = "q_pv_" + P.today(); P.put(k, P.get(k, 0) + 1); this.notice(this.src.notice(np)); if (this.foc) this.foc.pages++;
    },
    goPage(p) { if (p === this.page || p < 0 || p > 603) return; const d = p > this.page ? 1 : -1; this.page = p; this.sel = this.focus; this.show(d); this.notice(this.src.notice(p)); },
    goAyah(a) { this.focus = a; this.sel = a; const p = this.spec.view >= 4 ? Qcf.pageOf(this.spec.view, a) : this.src.pageOfAyah(a); if (p === this.page) { this.show(0); } else this.goPage(p); },
    notice(t) { if (!t || !P.get("q_notice", true)) return; const e = h("div", { class: "mnote" + (this.bars ? " lo" : "") }, t); this.root.append(e); requestAnimationFrame(() => e.classList.add("on")); setTimeout(() => { e.classList.remove("on"); setTimeout(() => e.remove(), 300); }, 1900); },
    hafsAyah() { const s = this.src; if (!s) return 0; return s.toHafs(this.sel >= 0 ? this.sel : Math.max(0, s.ayahOfWord(s.pageStarts[this.page]))); },
    async reopen(a) { const sp = Ed.spec(), src = await MSrc.get(sp.key), x = src.fromHafs(a); if (sp.view >= 4) { await Qcf.load(sp.view); this.page = Qcf.pageOf(sp.view, a); } else this.page = src.pageOfAyah(x); this.focus = -1; this.sel = -1; this.next = this.prev = null; App.refresh(); },
    redraw() { this.pc = Paper.cur(); this.spec = Ed.spec(); this.next = this.prev = null; Object.assign(this.root.style, { background: Paper.bg(this.pc), color: Paper.ink(this.pc) }); this.show(0); this.mkBars(); this.fillPlay(); },
    flow(p) {
      const box = h("div", { class: "mflow", style: { fontSize: P.get("q_font", 23) + "px" } }), dk = Paper.dark(this.pc), tj = this.spec.tj, end = Q.pageStarts[p + 1] || Q.words.length; let line = h("div", { class: "qtext" });
      if (tj && !TJ.spans) TJ.loadSpans().then(() => { if (this.spec.view === 2 && this.page === p) this.view.replaceChildren(this.flow(p)); });
      for (let a = Q.ayahOfWord(Q.pageStarts[p]); a < Q.AYAHS && Q.ayahStarts[a] < end; a++) {
        const w0 = Math.max(Q.ayahStarts[a], Q.pageStarts[p]), w1 = Math.min(Q.wordEnd(a), end);
        if (w0 === Q.ayahStarts[a] && Q.ayahNo(a) === 1) { const su = Q.surahOfAyah(a); if (line.childNodes.length) box.append(line); box.append(h("div", { class: "shead" }, "سورة " + Q.name(su))); if (su !== 0 && su !== 8) box.append(h("div", { class: "basm" }, Q.ayahText(0))); line = h("div", { class: "qtext" }); }
        const sp = h("span", { "data-a": a, class: "fa" + (a === this.playing ? " pl" : a === this.sel ? " sl" : "") }), t = Q.words.slice(w0, w1).join(" ");
        if (tj && TJ.spans && w0 === Q.ayahStarts[a] && w1 === Q.wordEnd(a)) { let at = 0; for (const [x, y, c] of (TJ.spans[a] || "").split(" ").map(q => q.split(",").map(Number)).filter(q => q.length === 3 && !q.some(isNaN)).sort((m, n) => m[0] - n[0])) { if (x < at || y <= x) continue; sp.append(t.slice(at, x), h("span", { style: { color: MTJ(c, dk) } }, t.slice(x, y))); at = y; } sp.append(t.slice(at)); } else sp.append(t);
        if (w1 === Q.wordEnd(a)) sp.append(h("span", { class: "amark" }, " " + Q.endMark(Q.ayahNo(a)))); line.append(sp, " ");
      }
      box.append(line); return box;
    },
    // --- اللمس: لمسة للأدوات، ضغطة طويلة للآية، وسحب للتقليب يتبع الإصبع ---
    gestures() {
      const el = this.scr; let sx, sy, st, id = null, lock = 0, held = false, tm, nb = null; const at = e => { const r = this.pv && this.pv.cv.getBoundingClientRect(); if (this.pv) return this.pv.hit(e.clientX - r.left, e.clientY - r.top); const t = document.elementFromPoint(e.clientX, e.clientY), q = t && t.closest("[data-a]"); return q ? +q.dataset.a : -1; };
      const hold = e => { const a = at(e); if (a >= 0) { held = true; this.pickAyah(a); if (navigator.vibrate && P.get("vibrate", true)) navigator.vibrate(12); } };
      el.addEventListener("contextmenu", e => { e.preventDefault(); if (e.pointerType === "mouse" || !e.pointerType) { clearTimeout(tm); if (!held) hold(e); } });
      el.addEventListener("pointerdown", e => { if (e.button) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; st = Date.now(); lock = 0; held = false; clearTimeout(tm); tm = setTimeout(() => hold(e), 450); });
      const wrap = () => this.view.firstChild;
      el.addEventListener("pointermove", e => {
        if (e.pointerId !== id || held) return; const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!lock) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; clearTimeout(tm); lock = Math.abs(dx) > 1.2 * Math.abs(dy) ? 1 : 2; if (lock === 1) { try { el.setPointerCapture(id); } catch (x) {} } }
        if (lock === 1 && wrap()) {
          const d = dx > 0 ? 1 : -1, ok = this.page + d >= 0 && this.page + d < 604, w = el.clientWidth, x = ok ? dx : Math.sign(dx) * w * .14 * (1 - 1 / (1 + Math.abs(dx) * .4 / (w * .14))), n = d > 0 ? this.next : this.prev, book = P.get("turn_style", 0) !== 2;
          if (nb && nb._d !== d) { nb.remove(); nb = null; } if (!nb && ok && n && n.page === this.page + d && this.pv) { nb = n.cv; nb._d = d; nb.classList.add("under"); this.view.prepend(nb); }
          const f = this.pv ? this.pv.cv : wrap(); f.style.transition = "none"; if (book && this.pv) { f.style.transformOrigin = d > 0 ? "100% 50%" : "0% 50%"; f.style.transform = `perspective(1800px) translateX(${x * .55}px) rotateY(${Math.max(-70, Math.min(70, x / w * 70))}deg)`; f.style.boxShadow = "0 0 30px rgba(0,0,0,.35)"; } else { f.style.transform = `translateX(${x}px)`; f.style.boxShadow = "0 0 24px rgba(0,0,0,.25)"; }
        }
      });
      const up = e => {
        if (e.pointerId !== id) return; id = null; clearTimeout(tm); const dx = e.clientX - sx, dt = Date.now() - st, f = this.pv ? this.pv.cv : wrap();
        if (lock === 1 && f) {
          const d = dx > 0 ? 1 : -1, ok = this.page + d >= 0 && this.page + d < 604, go = ok && e.type === "pointerup" && (Math.abs(dx) > el.clientWidth * .22 || (Math.abs(dx) > 14 && Math.abs(dx) / dt > .35)); const b = nb; nb = null;
          f.style.transition = "transform .2s ease-out"; if (go) { f.style.transform = P.get("turn_style", 0) !== 2 && this.pv ? `perspective(1800px) translateX(${d * el.clientWidth}px) rotateY(${d * 80}deg)` : `translateX(${d * el.clientWidth}px)`; setTimeout(() => { f.style.cssText = f.style.cssText.replace(/transform[^;]*;?/g, ""); if (b) b.classList.remove("under"); this.live = true; this.turn(d); }, P.get("anim", true) ? 190 : 0); }
          else { f.style.transform = "none"; if (!ok && Math.abs(dx) > 60) toast(d > 0 ? "دي آخر صفحة في المصحف" : "دي أول صفحة في المصحف"); setTimeout(() => { f.style.boxShadow = ""; if (b && this.pv && this.pv.cv !== b) { b.classList.remove("under"); b.remove(); } }, 210); }
          return;
        }
        if (!lock && !held && e.type === "pointerup" && dt < 450) { if (e.target.closest("button,.btn,.chip,.item")) return; if (this.ayb || this.sel >= 0) this.unsel(); else this.setBars(!this.bars); }
      };
      el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
      this.key_ = e => { if (App.top() !== this || document.querySelector(".sheet") || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === "ArrowLeft" || e.key === "PageDown") this.turn(1); else if (e.key === "ArrowRight" || e.key === "PageUp") this.turn(-1); else if (e.key === " ") { e.preventDefault(); this.setBars(!this.bars); } else if (e.key === "Escape") { if (this.ayb) this.unsel(); else App.pop(); } };
    },
    // --- الأشرطة ---
    ib(ic, name, fn) { return h("button", { class: "hbtn", "aria-label": name, title: name, onclick: fn }, icon(ic, 22)); },
    mkBars() {
      const dk = Paper.dark(this.pc); this.top.className = "mtop" + (dk ? " dk" : "") + (this.bars ? " on" : "");
      this.top.replaceChildren(this.ib("back", "رجوع", () => App.pop()), this.tt = h("div", { class: "mtt" }), h("div", { class: "mta" }, this.ib("eye", "وضع التركيز", () => this.focusMenu()), this.ib("moon", "الوضع الليلي", () => { const on = !P.get("q_night", false); P.put("q_night", on); toast(on ? "الوضع الليلي للمصحف" : "رجعنا للصفحة البيضا"); this.redraw(); }), this.ib("search", "بحث", () => this.search()), this.ib("layers", "الطبعات", () => App.push(EditionPicker(this))), Full.can() && !TOUCH ? this.ib("fullscreen", "ملء الشاشة", () => Full.toggle()) : null, this.ib("text", "إعدادات المصحف", () => this.options())));
      this.updBars();
    },
    updBars() { if (!this.tt || !this.src) return; const s = this.src, a = Math.max(0, s.ayahOfWord(s.pageStarts[this.page])), j = s.juz(this.page); this.tt.replaceChildren(h("b", null, "سورة " + s.plainName(s.surahOfAyah(a))), h("small", null, "صفحة " + num(this.page + 1) + (j ? "، " + j : "") + (this.hafs() ? "" : " • " + s.name))); },
    setBars(on) { this.bars = on; this.top.classList.toggle("on", on); this.root.classList.toggle("bars", on); this.fillPlay(); this.under.hidden = !on; if (!P.get("q_use_tip", false)) P.put("q_use_tip", true); },
    fillUnder() {
      const u = this.under, s = this.src, p = this.page; u.hidden = !this.bars; const k = [], tag = t => h("span", { class: "mtag" }, t);
      const sub = s.subStarts.some(x => x > s.pageStarts[p] && x < s.pageEnd(p)); if (sub || s.sajdahIn(p)) k.push(h("div", { class: "row center gap pad-s" }, sub ? tag("۞ " + (s.subPer === 8 ? "بداية ثُمن" : "بداية ربع حزب")) : null, s.sajdahIn(p) ? tag("۩ في الصفحة سجدة تلاوة") : null));
      k.push(h("div", { class: "center pad-s" }, chip("صفحة " + num(p + 1) + " ▾", false, () => this.jump())));
      if (this.hafs()) k.push(...this.wirdTools(p));
      const rt = Math.floor(P.get("q_rt_" + P.today(), 0) / 60); if (rt) k.push(h("div", { class: "t3 small center" }, "قرأت اليوم " + num(rt) + " دقيقة"));
      u.replaceChildren(...k);
      if (this.hafs() && P.get("q_tafsir_inline", false)) { const t = h("div", { class: "card tafsir", style: { color: "var(--text)" } }, h("b", { class: "tf-h" }, "التفسير الميسر"), loading()); u.append(t); u.hidden = false; Q.loadTafsir().then(T => { t.lastChild.remove(); for (let a = Q.ayahOfWord(Q.pageStarts[p]); a <= Q.ayahOfWord(s.pageEnd(p) - 1); a++) t.append(h("p", null, "(" + num(Q.ayahNo(a)) + ") " + T[a])); }); }
    },
    /** ورد الختمة تحت الصفحة: فين وقفت، وفين بيخلص ورد النهارده، والتسجيل بضغطة */
    wirdTools(pg) {
      const kp = Khatma.cur(); if (!kp || kp.done) return []; const d = Khatma.day(kp), st = KCore.startOf(0, pg), end = KCore.startOf(0, pg + 1), col = Khatma.col(kp), run = d.k > 0 && !d.done, out = [];
      const note = run && d.to > st && d.to <= end ? "ورد النهارده بيخلص في الصفحة دي: " + Khatma.at(d.to - 1) : d.pos > st && d.pos < end ? "وقفت هنا في «" + kp.name + "»: " + Khatma.at(d.pos) : null;
      if (note) out.push(h("div", { class: "row center-y gap center pad-s small b t2" }, h("span", { style: { color: col, display: "flex" } }, icon("bookmark", 16)), note));
      if (end <= d.pos || st >= kp.e) return out; const to = run && d.to > st && d.to < end ? d.to : end;
      out.push(h("div", { class: "pad center" }, h("button", { class: "btn", style: { color: col, borderColor: col }, onclick: () => { Khatma.toast(kp, Khatma.record(kp, to)); this.fillUnder(); } }, run && to === d.to ? "✓ خلّصت ورد النهارده" : "✓ قريت لحد آخر الصفحة دي"))); return out;
    },
    fillPlay() {
      const b = this.bot, on = this.pl && Player.mode === "ayah"; b.className = "mbot"; if (!on && (!this.bars || !this.hafs())) { b.replaceChildren(); return; }
      b.classList.add("on"); const rec = () => pick("القارئ", AyahRec.names(), AyahRec.cur(), i => { P.put("ayah_reciter", i); if (on) this.startRange(this.playing, this.pl.to, 1); else this.fillPlay(); }), playing = Player.audio && !Player.audio.paused;
      if (!on) b.replaceChildren(h("div", { class: "flex tap", onclick: rec }, h("b", null, AyahRec.name()), h("small", null, "تشغيل من أول الصفحة")), this.ib("play", "تشغيل", () => this.startPlay(Math.max(0, this.src.ayahOfWord(this.src.pageStarts[this.page])))), this.ib("close", "إخفاء", () => this.setBars(false)));
      else b.replaceChildren(icon("headphones", 20), h("div", { class: "flex", style: { marginInlineStart: "8px" } }, h("b", null, AyahRec.name() + " • " + Q.ref(this.playing) + (this.pl.rep > 1 ? " • " + num(this.pl.r) + "/" + num(this.pl.rep) : ""))), this.ib("user", "القارئ", rec), this.ib(playing ? "pause" : "play", "تشغيل", () => { Player.toggle(); setTimeout(() => this.fillPlay(), 120); }), this.ib("stop", "إيقاف", () => this.stopPlay()));
    },
    // --- الآية ---
    paint() { if (this.pv) { this.pv.sel = this.sel; this.pv.play = this.playing; this.pv.draw(this.wide(), this.scr.clientHeight); } else this.view.querySelectorAll(".fa").forEach(e => { const a = +e.dataset.a; e.classList.toggle("sl", a === this.sel); e.classList.toggle("pl", a === this.playing); }); },
    unsel() { if (this.ayb) { this.ayb.remove(); this.ayb = null; } if (this.sel >= 0) { this.sel = -1; this.paint(); } },
    pickAyah(a) {
      if (this.ayb) this.ayb.remove(); this.sel = a; this.paint(); const s = this.src, hf = this.hafs(); if (hf) P.put("last_ayah", a); const m = hf && Marks.has(a);
      const it = hf ? [["bookmark", m ? "إزالة العلامة" : "علامة", () => { Marks.toggle(a); toast(m ? "تم حذف العلامة" : "تم حفظ العلامة"); }], ["tag", "ملاحظة", () => AyahX.note(a)], ["share", "مشاركة", () => AyahX.share(a)], ["globe", "تفسير أو ترجمة", () => pick("تفسير أو ترجمة", ["التفسير", "الترجمة", "معاني الكلمات"], -1, i => [AyahX.tafsir, AyahX.trans, AyahX.words][i].call(AyahX, a))], ["play", "تشغيل", () => this.startPlay(a)], ["grid", "المزيد", () => AyahSheet(a, null, this)], ["close", "إغلاق", () => {}]]
        : [["copy", "نسخ", () => copy("﴿" + s.ayahText(a) + "﴾\n[" + s.ref(a) + " — " + s.name + "]")], ["share", "مشاركة", () => share("﴿" + s.ayahText(a) + "﴾\n[" + s.ref(a) + " — " + s.name + "]")], ["grid", "المزيد", () => this.edSheet(a)], ["close", "إغلاق", () => {}]];
      const b = this.ayb = h("div", { class: "mayb" }, h("small", null, s.ref(a)), ...it.map(x => h("button", { class: "hbtn" + (x[0] === "bookmark" && m ? " gold" : ""), "aria-label": x[1], title: x[1], onclick: e => { e.stopPropagation(); this.unsel(); x[2](); } }, icon(x[0], 21))));
      this.root.append(b); let y = -1; if (this.pv) y = this.pv.ayahY(a) + this.pv.cv.getBoundingClientRect().top - this.root.getBoundingClientRect().top; else { const e = this.view.querySelector(`[data-a="${a}"]`); if (e) y = e.getBoundingClientRect().top - this.root.getBoundingClientRect().top; }
      const mn = this.bars ? 62 : 6; let t = y - 56; if (t < mn) t = y + 44; b.style.top = Math.max(mn, Math.min(t, this.root.clientHeight - 60)) + "px";
    },
    edSheet(a) {
      const s = this.src, x = s.toHafs(a), tf = h("p", null, "…"); Q.loadTafsir().then(T => tf.textContent = T[x] || ""); let sh;
      sh = sheet(s.ref(a), [h("div", { class: "qtext big center", style: { fontFamily: s.font } }, s.ayahText(a) + " " + s.endMark(s.ayahNo(a))), h("div", { class: "t2 center" }, s.name + " • العدّ " + s.count), h("div", { class: "t2 center" }, "يقابلها في رواية حفص: " + Q.ref(x)),
        h("div", { class: "row gap pad-s" }, btn("نسخ", false, () => copy("﴿" + s.ayahText(a) + "﴾\n[" + s.ref(a) + " — " + s.name + "]")), btn("مشاركة", false, () => share("﴿" + s.ayahText(a) + "﴾\n[" + s.ref(a) + " — " + s.name + "]")), btn("فتح في حفص", true, () => { sh.close(); P.put("q_ed", "hafs"); this.reopen(x); })), btn("استمع لقرّاء هذه الرواية (مكتبة القرّاء)", false, () => { sh.close(); App.push(RecitersScreen()); }), h("div", { class: "tafsir" }, h("b", { class: "tf-h" }, "التفسير الميسر (للآية المقابلة في حفص)"), tf)], { tall: true });
    },
    scrollTo(a) { const y = this.pv ? this.pv.ayahY(a) : -1; if (this.pv && this.pv.H > this.scr.clientHeight + 2 && y >= 0) this.scr.scrollTo({ top: Math.max(0, y - 80), behavior: "smooth" }); else if (!this.pv) { const e = this.view.querySelector(`[data-a="${a}"]`); if (e) e.scrollIntoView({ block: "center", behavior: "smooth" }); } },
    // --- التلاوة مع الإبراز ---
    startPlay(a) { const s = Q.surahOfAyah(a); this.startRange(a, Q.surahFirst[s] + Q.surahs[s][2] - 1, 1); },
    startRange(from, to, rep) {
      this.pl = { to, rep, r: 1, single: from === to }; const step = a => {
        this.playing = a; Player.playAyahThen(a, () => { if (!this.pl) return; if (this.pl.r < rep) { this.pl.r++; step(a); return; } this.pl.r = 1; if (a < to) step(a + 1); else { const su = Q.surahOfAyah(a), nx = !this.pl.single && to !== this.wirdTo && P.get("q_play_next", true) && su < 113; if (nx) this.startPlay(Q.surahFirst[su + 1]); else this.stopPlay(); } }, AyahRec.folder(), AyahRec.name());
        if (App.top() === this) { const v = this.spec.view, on = v >= 4 ? Qcf.onPage(v, this.page, a) : Q.pageOfAyah(a) === this.page; if (!on) { this.goPage(v >= 4 ? Qcf.pageOf(v, a) : Q.pageOfAyah(a)); } else this.paint(); this.scrollTo(a); this.fillPlay(); }
      }; step(from); this.fillPlay();
    },
    stopPlay() { this.pl = null; this.playing = -1; Player.stop(); this.paint(); this.fillPlay(); },
    // --- القوائم ---
    jump() {
      const s = this.src; pick("الانتقال إلى", ["رقم صفحة", "سورة", "جزء", "آخر موضع قراءة", "العلامات المحفوظة"], -1, i => {
        if (i === 0) promptBox("رقم الصفحة (١ - ٦٠٤)", "", true, v => { const n = parseInt(v, 10); if (n >= 1 && n <= 604) this.goPage(n - 1); else toast("اكتب رقم من ١ لـ ٦٠٤"); });
        else if (i === 1) pick("السورة", s.surahNames.map((x, k) => num(k + 1) + ". " + s.plainName(k)), -1, k => this.spec.view >= 4 ? this.goAyahTop(s.surahFirst[k]) : this.goPage(s.pageOfWord(s.surahStartWord(k))));
        else if (i === 2) s.juzStarts.length ? pick("الجزء", s.juzStarts.map((x, k) => "الجزء " + num(k + 1)), -1, k => this.goPage(s.pageOfWord(s.juzStarts[k]))) : toast("لا تتوفر أجزاء لهذه الرواية");
        else if (i === 3) this.goPage(P.get(this.hafs() ? "last_page" : "last_page_" + this.spec.key, 0)); else { const b = Marks.all(); if (!b.length) { toast("لسه مفيش علامات"); return; } pick("العلامات", b.map(a => Q.ref(a)), -1, k => this.goAyah(s.fromHafs(b[k]))); }
      });
    },
    goAyahTop(a) { this.goPage(Qcf.pageOf(this.spec.view, a)); },
    search() { promptBox("البحث في القرآن", "", false, async v => { if (Q.norm(v).length < 2) return; const S = await Q.loadSearch(), n = Q.norm(v), r = []; for (let i = 0; i < S.length && r.length < 60; i++) if (S[i].includes(n)) r.push(i); if (!r.length) { toast("مفيش نتائج"); return; } let sh; sh = sheet(num(r.length) + " نتيجة", r.map(a => h("div", { class: "hit tap", onclick: () => { sh.close(); this.goAyah(this.src.fromHafs(a)); } }, h("div", { class: "t2 acc" }, Q.ref(a)), h("div", { class: "qtext clamp3" }, Q.ayahText(a)))), { tall: true }); }); },
    options() {
      let sh; const box = h("div"), re = () => { this.redraw(); draw(); }, sw = (t, sub, k, d, f) => switchItem(null, t, sub, k, d, f || (() => this.redraw())); const draw = () => {
        const v = Ed.view(), hf = this.hafs(); box.replaceChildren(...[
          hf ? section("طريقة العرض") : null, hf ? h("div", { class: "chips" }, [["طبعة ١٤٤١", 0], ["أسطر بالخط", 1], ["نص متصل", 2], ["طبعة ١٤٠٥", 4], ["طبعة ١٤٢١", 5], ["المجوّد الملوّن", 6]].map(x => chip(x[0], v === x[1], () => { const a = this.hafsAyah(); P.put("q_view", x[1]); this.sel = -1; this.reopen(a).then(draw); }))) : null,
          v === 6 ? item("palette", "دليل ألوان التجويد", "معنى كل لون في المصحف المجوّد", () => sheet("ألوان التجويد", Qcf.legend(document.documentElement.classList.contains("dark")))) : null,
          hf ? h("div", { class: "t3 small pad-s" }, "طبعات ١٤٤١ و١٤٢١ و١٤٠٥ هي صفحات مصحف المدينة كما طبعها مجمع الملك فهد في كل سنة، بأسطرها وزخرفة أسماء السور فيها. تلوين التجويد والتكبير الحر متاحان في «أسطر بالخط» و«نص متصل».") : null,
          sw("الصفحة كاملة على الشاشة", "تصغير الصفحة لتظهر كلها بلا تمرير", "q_fit", true),
          hf ? h("div", { class: "row center-y pad-s" }, h("span", { class: "flex t2" }, "حجم الخط في النص المتصل"), btn("+", false, () => { P.put("q_font", Math.min(42, P.get("q_font", 23) + 1)); re(); }), h("b", { style: { minWidth: "44px", textAlign: "center" } }, num(P.get("q_font", 23))), btn("−", false, () => { P.put("q_font", Math.max(16, P.get("q_font", 23) - 1)); re(); })) : null,
          section("لون الصفحة"), h("div", { class: "chips" }, ["أبيض", "كريمي دافئ"].map((t, i) => chip(t, !P.get("q_night", false) && P.get("q_paper", 0) === i, () => { P.put("q_paper", i); P.put("q_night", false); re(); }))),
          section("الوضع الليلي للمصحف (منفصل عن ثيم التطبيق)"), h("div", { class: "chips" }, ["مقفول", "ليلي أسود", "ليلي مريح"].map((t, i) => chip(t, (!P.get("q_night", false) ? 0 : P.get("q_night_style", 3) === 2 ? 2 : 1) === i, () => { P.put("q_night", i > 0); if (i) P.put("q_night_style", i === 1 ? 3 : 2); re(); }))),
          hf ? sw("تلوين أحكام التجويد", "يفتح عرض «أسطر بالخط» لأن الطبعة الأصلية صورة ثابتة", "tj_mushaf", false, on => { if (on && [0, 4, 5, 6].includes(Ed.view())) P.put("q_view", 1); const a = this.hafsAyah(); this.reopen(a).then(draw); }) : null,
          hf ? sw("إظهار التفسير الميسر تحت الصفحة", null, "q_tafsir_inline", false) : null, hf ? sw("متابعة التلاوة للسورة التالية", null, "q_play_next", true, () => {}) : null, sw("الشاشة ما تطفيش وانا بقرا", null, "q_awake", true, () => this.awake()), sw("افتح السورة بملء الشاشة على طول", "المس الصفحة لإظهار الأدوات", "q_fs", true, on => on ? Full.on(true) : Full.off()), sw("تنبيه ببداية الجزء والحزب أثناء التقليب", null, "q_notice", true, () => {}),
          h("div", { class: "t3 small pad-s" }, "وقت القراءة اليوم: " + num(Math.floor(P.get("q_rt_" + P.today(), 0) / 60)) + " دقيقة • الإجمالي: " + num(Math.floor(P.get("q_rt_total", 0) / 60)) + " دقيقة • صفحات قلّبتها اليوم: " + num(P.get("q_pv_" + P.today(), 0)))].filter(Boolean)); };
      draw(); sh = sheet("إعدادات المصحف", box, { tall: true });
    },
    // --- وضع التركيز ---
    focusMenu() { pick("وضع التركيز", ["بدون مؤقت", "١٠ دقائق", "٢٠ دقيقة", "٣٠ دقيقة"], -1, i => { const m = [0, 10, 20, 30][i]; this.setBars(false); this.foc = { t0: Date.now(), end: m ? Date.now() + m * 60000 : 0, pages: 0, el: h("button", { class: "mfoc", onclick: () => this.focusEnd() }) }; this.root.append(this.foc.el); Full.on(); toast("وضع التركيز: اضغط الشريط فوق للخروج"); this.tick(); }); },
    focusEnd() { const f = this.foc; if (!f) return; this.foc = null; f.el.remove(); if (!P.get("q_fs", true)) Full.off(); sheet("جلسة تركيز", body("قعدت مع القرآن " + num(Math.max(1, Math.floor((Date.now() - f.t0) / 60000))) + " دقيقة، وقرأت " + num(f.pages) + " صفحة. تقبّل الله منك.")); },
    tick() { const f = this.foc; if (f) { const n = Date.now(); if (f.end && n >= f.end) { if (navigator.vibrate) navigator.vibrate(300); this.focusEnd(); return; } f.el.textContent = arDigits("◉ تركيز • " + (f.end ? "متبقي " + Prayer.countdown(f.end - n) : Prayer.countdown(n - f.t0)) + " • " + num(f.pages) + " صفحة"); } },
    async awake() { try { if (this.wl) { this.wl.release(); this.wl = null; } if (P.get("q_awake", true) && navigator.wakeLock && App.top() === this) this.wl = await navigator.wakeLock.request("screen"); } catch (e) {} },
    onShow() { if (P.get("q_fs", true)) Full.on(true); if (this.on_) return; this.on_ = true; this.t0 = Date.now(); this.awake(); this.rs = () => { clearTimeout(this.rt); this.rt = setTimeout(() => { this.next = this.prev = null; this.show(0); }, 120); }; window.addEventListener("resize", this.rs); window.addEventListener("keydown", this.key_); if (!P.get("q_fs_tip2", false)) { P.put("q_fs_tip2", true); toast("اسحب يمين أو شمال للتقليب، والمس الصفحة للأدوات، واضغط مطولًا على الآية لخياراتها"); } if (this.pl) this.fillPlay(); },
    onHide() { this.on_ = false; window.removeEventListener("resize", this.rs); window.removeEventListener("keydown", this.key_); if (this.wl) { try { this.wl.release(); } catch (e) {} this.wl = null; } if (this.foc) { this.foc.el.remove(); this.foc = null; } setTimeout(() => { const t = App.top(); if (!(t && t.isReader)) Full.off(); }, 0); const t = Math.round((Date.now() - (this.t0 || Date.now())) / 1000); if (t > 3 && t < 21600) { const k = "q_rt_" + P.today(); P.put(k, P.get(k, 0) + t); P.put("q_rt_total", P.get("q_rt_total", 0) + t); } if (this.pl) { this.pl = null; this.playing = -1; Player.stop(); } },
  };
  return s;
}
function markKahf(p) { if (new Date().getDay() !== 5) return; const a = Q.firstPageOfSurah(17), b = Q.firstPageOfSurah(18) - 1; if (p < a || p > b) return; const k = "kahf_" + P.today(), l = P.get(k, []); if (!l.includes(p)) { l.push(p); P.put(k, l); if (l.length >= b - a + 1) P.put("kahf_done_" + P.today(), true); } }

// ---------- قارئ الآيات ----------
const AyahRec = {
  L: [["محمود خليل الحصري (المصحف المعلّم)", "Husary_Muallim_128kbps"], ["محمود خليل الحصري", "Husary_128kbps"], ["مشاري راشد العفاسي", "Alafasy_128kbps"], ["محمد صديق المنشاوي", "Minshawy_Murattal_128kbps"], ["عبد الباسط عبد الصمد", "Abdul_Basit_Murattal_192kbps"], ["عبد الرحمن السديس", "Abdurrahmaan_As-Sudais_192kbps"], ["سعود الشريم", "Saood_ash-Shuraym_128kbps"], ["ماهر المعيقلي", "MaherAlMuaiqly128kbps"], ["سعد الغامدي", "Ghamadi_40kbps"], ["علي الحذيفي", "Hudhaify_128kbps"], ["محمد أيوب", "Muhammad_Ayyoub_128kbps"], ["أبو بكر الشاطري", "Abu_Bakr_Ash-Shaatree_128kbps"], ["ياسر الدوسري", "Yasser_Ad-Dussary_128kbps"], ["هاني الرفاعي", "Hani_Rifai_192kbps"], ["ناصر القطامي", "Nasser_Alqatami_128kbps"], ["محمد جبريل", "Muhammad_Jibreel_128kbps"]],
  cur() { return Math.max(0, Math.min(this.L.length - 1, P.get("ayah_reciter", 0))); }, name() { return this.L[this.cur()][0]; }, folder() { return this.L[this.cur()][1]; }, names() { return this.L.map(x => x[0]); },
  url(a, f) { return "https://everyayah.com/data/" + (f || this.folder()) + "/" + String(Q.surahOfAyah(a) + 1).padStart(3, "0") + String(Q.ayahNo(a)).padStart(3, "0") + ".mp3"; },
};

// ---------- علامات الآيات وملاحظاتها ----------
const Marks = {
  all() { return P.get("q_bookmarks", []); }, has(a) { return this.all().includes(a); },
  toggle(a) { const b = this.all(), i = b.indexOf(a); if (i >= 0) b.splice(i, 1); else b.push(a); P.put("q_bookmarks", b); },
};

// ---------- تفاسير وترجمات ومعاني كلمات ----------
const AyahX = {
  TAF: [["", "الميسر"], ["ar.jalalayn", "الجلالين"], ["ar.qurtubi", "القرطبي"], ["ar.baghawi", "البغوي"], ["ar.waseet", "الوسيط لطنطاوي"], ["saadi", "السعدي"]],
  TR: [["en.sahih", "English — Saheeh International"], ["fr.hamidullah", "Français — Hamidullah"], ["ur.jalandhry", "اردو — جالندھری"], ["id.indonesian", "Bahasa Indonesia — Kemenag"], ["tr.diyanet", "Türkçe — Diyanet"], ["es.cortes", "Español — Cortés"], ["de.aburida", "Deutsch — Abu Rida"]],
  key(a) { return (Q.surahOfAyah(a) + 1) + ":" + Q.ayahNo(a); },
  async net(url, days) { const k = "net_" + url; try { const c = await caches.open("jihad-net"), m = await c.match(url); if (m && Date.now() - +(m.headers.get("x-at") || 0) < days * 864e5) return m.json(); const r = await fetch(url); if (!r.ok) throw 0; const t = await r.text(); c.put(url, new Response(t, { headers: { "x-at": String(Date.now()) } })); return JSON.parse(t); } catch (e) { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); } },
  show(title, p, ltr) { const b = h("div", { class: "tafsir", dir: ltr ? "ltr" : "auto" }, loading()); sheet(title, b, { tall: true }); Promise.resolve(p).then(t => b.replaceChildren(...String(t).split("\n").filter(x => x.trim()).map(x => h("p", { dir: "auto" }, x)))).catch(() => b.replaceChildren(empty("تعذّر التحميل. اتأكد من الإنترنت وجرّب تاني."))); },
  tafsir(a) { pick("التفسير", this.TAF.map(x => x[1]), P.get("q_tafsir_ed", 0), i => { P.put("q_tafsir_ed", i); const [k, n] = this.TAF[i]; if (!i) this.show("التفسير الميسر • " + Q.ref(a), Q.loadTafsir().then(t => t[a])); else if (k === "saadi") openSaadi(a); else this.show("تفسير " + n + " • " + Q.ref(a), this.net("https://api.alquran.cloud/v1/ayah/" + this.key(a) + "/" + k, 365).then(j => j.data.text)); }); },
  trans(a) {
    const qk = P.get("q_qe_key", ""), L = ["موسوعة القرآن الكريم (QuranEnc) • أكتر من ٧٠ لغة", ...(qk ? ["↩ " + P.get("q_qe_title", qk)] : []), ...this.TR.map(x => x[1])], ex = qk ? 2 : 1;
    pick("الترجمة", L, P.get("q_trans_src", 0) && qk ? 1 : P.get("q_trans_ed", 0) + ex, i => { if (!i) this.encList(a); else if (i === 1 && ex === 2) { P.put("q_trans_src", 1); this.enc(a, qk); } else { P.put("q_trans_src", 0); P.put("q_trans_ed", i - ex); const t = this.TR[i - ex]; this.show(t[1] + " • " + Q.ref(a), this.net("https://api.alquran.cloud/v1/ayah/" + this.key(a) + "/" + t[0], 365).then(j => j.data.text)); } });
  },
  encList(a) { toast("جاري تحميل قائمة الترجمات…"); this.net("https://quranenc.com/api/v1/translations/list?localization=ar", 7).then(j => { const r = j.translations.slice().sort((x, y) => (y.language_iso_code === "ar") - (x.language_iso_code === "ar") || x.title.localeCompare(y.title, "ar")); pick("موسوعة القرآن الكريم", r.map(x => x.title), r.findIndex(x => x.key === P.get("q_qe_key", "")), i => { P.put("q_qe_key", r[i].key); P.put("q_qe_title", r[i].title); P.put("q_qe_ver_" + r[i].key, r[i].version); P.put("q_trans_src", 1); this.enc(a, r[i].key); }); }).catch(() => toast("تعذّر تحميل قائمة الترجمات. اتأكد من الإنترنت وجرّب تاني.")); },
  enc(a, k) { const t = P.get("q_qe_title", k), v = P.get("q_qe_ver_" + k, ""); this.show("الترجمة • " + Q.ref(a), this.net("https://quranenc.com/api/v1/translation/aya/" + k + "/" + this.key(a).replace(":", "/"), 30).then(j => j.result.translation + (j.result.footnotes && j.result.footnotes !== "null" ? "\n" + j.result.footnotes : "") + "\nالمصدر: موسوعة القرآن الكريم QuranEnc.com • " + t + (v ? " • الإصدار " + v : ""))); },
  words(a) { const b = h("div", null, loading()); sheet("معاني الكلمات • " + Q.ref(a), b, { tall: true }); this.net("https://api.quran.com/api/v4/verses/by_key/" + this.key(a) + "?words=true&language=en&word_fields=text_uthmani", 365).then(j => b.replaceChildren(h("div", { class: "wbw" }, j.verse.words.filter(w => w.char_type_name === "word").map(w => h("div", null, h("div", { class: "qtext" }, w.text_uthmani), h("small", { dir: "ltr" }, w.translation && w.translation.text || "")))), h("div", { class: "t3 small pad-s" }, "المعاني بالإنجليزية من Quran.com (كلمة بكلمة)"))).catch(() => b.replaceChildren(empty("تعذّر التحميل. اتأكد من الإنترنت وجرّب تاني."))); },
  note(a, cb) { const n = P.get("q_notes", {}); promptBox("ملاحظة على الآية", n[a] || "", false, v => { const o = P.get("q_notes", {}); if (v) o[a] = v; else delete o[a]; P.put("q_notes", o); toast("تم حفظ الملاحظة"); cb && cb(); }); },
  text(a) { return "﴿" + Q.ayahText(a) + "﴾\n[" + Q.ref(a) + "]"; },
  share(a) { pick("مشاركة الآية", ["نص", "صورة (بطاقة)", "نسخ"], -1, i => { if (i === 0) share(this.text(a)); else if (i === 1) CardArt.share("﴿" + Q.ayahText(a) + "﴾", Q.ref(a), true); else copy(this.text(a) + "\n— من تطبيق جهاد"); }); },
};

/** ورقة الآية: كل خياراتها */
function AyahSheet(a, onClose, reader) {
  let sh; const s1 = Q.surahOfAyah(a) + 1, n = Q.ayahNo(a), tf = h("div", { class: "tafsir" }, loading()), ab = h("div"), m = Marks.has(a), note = (P.get("q_notes", {}) || {})[a];
  Q.loadTafsir().then(t => tf.replaceChildren(h("b", { class: "tf-h" }, "التفسير الميسر"), h("p", null, t[a] || ""))).catch(() => tf.replaceChildren(empty("تعذّر تحميل التفسير")));
  const play = (x, r) => reader ? reader.startRange(x, x, r) : (() => { let c = 0; const f = () => { if (c++ < r) Player.playAyahThen(x, f, AyahRec.folder(), AyahRec.name()); }; f(); })();
  const acts = [["play", "تشغيل من هنا", () => reader ? reader.startPlay(a) : Player.playAyah(a, [a, Q.surahFirst[s1 - 1] + Q.surahs[s1 - 1][2] - 1])], ["repeat", "تكرار الآية", () => pick("تكرار الآية", ["٣ مرات", "٥ مرات", "١٠ مرات", "٢٠ مرة"], -1, i => play(a, [3, 5, 10, 20][i]))], ["book", "التفسير", () => AyahX.tafsir(a)], ["quote", "الترجمة", () => AyahX.trans(a)], ["text", "معاني الكلمات", () => AyahX.words(a)], ["bookmark", m ? "إزالة العلامة" : "علامة", () => { Marks.toggle(a); toast(m ? "تم حذف العلامة" : "تم حفظ العلامة"); }], ["tag", "ملاحظة", () => AyahX.note(a)],
    ["copy", "نسخ", () => copy(AyahX.text(a) + "\n— من تطبيق جهاد")], ["share", "مشاركة نص", () => share(AyahX.text(a))], ["palette", "مشاركة صورة", () => CardArt.share("﴿" + Q.ayahText(a) + "﴾", Q.ref(a), true)], ["star", "أضف للحفظ", () => App.push(HifzSession(a, a, 2, null, 0))], ["mic", "سمّع الآية", () => App.push(HifzSession(a, a, 2, null, 3))], ...(reader ? [] : [["book", "افتح في المصحف", () => App.push(QuranReader(Q.pageOfAyah(a), a))]])];
  Asbab.forAyah(s1, n).then(list => { if (!list.length) return; ab.replaceChildren(item("info", "سبب النزول", "من كتاب " + Asbab.BOOK, () => sheet("سبب النزول • " + Q.ref(a), [h("p", { class: "muted small" }, Asbab.NOTE), ...list.map(e => { const [hd, ...rest] = e.split("\n"); return h("div", { class: "tafsir" }, h("b", { class: "tf-h" }, hd), ...rest.map(p => h("p", null, p))); }), h("p", { class: "muted small" }, "المصدر: " + Asbab.BOOK)], { tall: true }))); }).catch(() => {});
  const txt = h("div", null, qtext(Q.ayahText(a) + " " + Q.endMark(n), "big center")); if (P.get("tj_mushaf", false)) TJ.loadSpans().then(() => txt.replaceChildren(TJ.coloredAyah(a)));
  sh = sheet(Q.ref(a), [txt, note ? h("div", { class: "sub-card" }, "ملاحظتك: " + note) : null, h("div", { class: "acts" }, acts.map(x => h("button", { onclick: () => { sh.close(); setTimeout(x[2], 60); } }, h("span", { class: "tile-ic" }, icon(x[0], 21)), x[1]))), ab, tf], { tall: true, onClose });
  return sh;
}

/** تفسير السعدي على آية بعينها: القسم اللي بيغطيها من الكتاب نفسه */
function openSaadi(a) {
  const su = Q.surahOfAyah(a) + 1, n = Q.ayahNo(a);
  AyahX.show("تفسير السعدي • " + Q.ref(a), load("books/tafsir_saadi.txt", "text").then(t => {
    const L = t.split("\n"); let best = -1, end = L.length;
    for (let i = 0; i < L.length; i++) { const m = L[i].match(/^#+ \[(\d+)\.(\d+)(?:-(\d+))?\]/); if (!m || +m[1] !== su) continue; if (+m[2] <= n) best = i; else break; }
    if (best < 0) return "السعدي مذكرش تفسير مستقل للآية دي.";
    for (let i = best + 1; i < L.length; i++) if (L[i].startsWith("#")) { end = i; break; }
    return L.slice(best + 1, end).join("\n") + "\nالمصدر: تيسير الكريم الرحمن للشيخ السعدي";
  }));
}

/** صورة بطاقة لآية أو نص */
const CardArt = {
  async share(text, src, quran) {
    await Promise.all([document.fonts.load("40px quran"), document.fonts.load("bold 40px cairo")]);
    const W = 1080, H = 1080, cv = h("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d"), g = c.createLinearGradient(0, 0, W, H), cs = getComputedStyle(document.documentElement); g.addColorStop(0, cs.getPropertyValue("--primary").trim()); g.addColorStop(1, cs.getPropertyValue("--deep").trim());
    c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.3)"; c.lineWidth = 4; c.strokeRect(40, 40, W - 80, H - 80); c.fillStyle = "#fff"; c.textAlign = "center"; c.direction = "rtl";
    let z = 66, L; const wrap = () => { c.font = quran ? z + "px quran" : "bold " + z + "px cairo"; const o = []; let l = ""; for (const w of text.split(" ")) { const t = l ? l + " " + w : w; if (l && c.measureText(t).width > W - 180) { o.push(l); l = w; } else l = t; } o.push(l); return o; };
    while ((L = wrap()).length * z * 1.8 > H - 330 && z > 20) z -= 3; const lh = z * 1.8, y = H / 2 - L.length * lh / 2 + z * .75; L.forEach((l, i) => c.fillText(l, W / 2, y + i * lh));
    c.font = "34px cairo"; c.globalAlpha = .9; if (src) c.fillText(arDigits(src), W / 2, H - 150); c.font = "bold 28px cairo"; c.globalAlpha = .7; c.fillText("تطبيق جهاد", W / 2, H - 80);
    const b = await new Promise(r => cv.toBlob(r)), f = new File([b], "jihad-ayah.png", { type: "image/png" });
    let sh; sh = sheet("بطاقة الآية", [h("img", { src: URL.createObjectURL(b), alt: src || "", style: { borderRadius: "16px", width: "100%" } }), h("div", { class: "row gap pad-s" }, btn("مشاركة", true, () => { if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else h("a", { href: URL.createObjectURL(b), download: f.name }).click(); }, "share"), btn("حفظ الصورة", false, () => { h("a", { href: URL.createObjectURL(b), download: f.name }).click(); }, "download"))], { tall: true });
  },
};

// ---------- فهرس المصحف ----------
const JUZ_ORD = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر", "الخامس عشر", "السادس عشر", "السابع عشر", "الثامن عشر", "التاسع عشر", "العشرون", "الحادي والعشرون", "الثاني والعشرون", "الثالث والعشرون", "الرابع والعشرون", "الخامس والعشرون", "السادس والعشرون", "السابع والعشرون", "الثامن والعشرون", "التاسع والعشرون", "الثلاثون"];
function ayahHit(a, extra) { return h("div", { class: "hit tap", onclick: () => App.push(QuranReader(Q.pageOfAyah(a), a)) }, h("div", { class: "row center-y" }, h("b", { class: "acc small flex" }, Q.ref(a)), extra || null), h("div", { class: "qtext clamp3" }, Q.ayahText(a))); }
/** بحث في آيات القرآن وأسماء السور أثناء الكتابة */
function quranSearchBox(q0, onQ) {
  let tm; const res = h("div"), inp = h("input", { class: "input search", type: "search", value: q0 || "", placeholder: "اكتب كلمة أو جزء من آية…" });
  const run = () => {
    const q = inp.value.trim(); onQ && onQ(q); const n = Q.norm(q); if (n.length < 2) { res.replaceChildren(h("div", { class: "t3 small pad-s" }, "البحث بالحروف بدون تشكيل، مثال: الصبر، رب اشرح لي")); return; }
    Promise.all([Q.load(), Q.loadSearch()]).then(() => {
      if (inp.value.trim() !== q) return; const hits = []; let c = 0; for (let i = 0; i < Q.search.length; i++) if (Q.search[i].includes(n)) { c++; if (hits.length < 150) hits.push(i); }
      const su = Q.surahs.map((x, i) => i).filter(i => Q.norm("سورة " + Q.plain(i)).includes(n));
      res.replaceChildren(h("div", { class: "t2 b pad-s" }, c ? "النتائج: " + num(c) + (c > 150 ? " (أول ١٥٠)" : "") : su.length ? "" : "مفيش نتائج"), ...su.map(i => item("book", "سورة " + Q.plain(i), "افتح السورة", () => App.push(QuranReader(Q.firstPageOfSurah(i))))), ...hits.map(a => ayahHit(a)));
    }).catch(() => res.replaceChildren(empty("تعذّر التحميل")));
  };
  inp.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(run, 350); }); inp.addEventListener("keydown", e => { if (e.key === "Enter") { clearTimeout(tm); run(); inp.blur(); } }); run();
  return card(inp, res);
}
function QuranIndex() {
  let mode = 0, query = "";
  return screen("القرآن الكريم", () => lazy(() => Q.load(), () => {
    const last = P.get("last_page", -1), row = (n, t, sub, pg, fn) => h("div", { class: "srow tap", onclick: fn }, starNum(n), h("div", { class: "flex" }, h("b", null, t), h("div", { class: "t2" }, sub)), h("span", { class: "t3 small" }, "ص " + num(pg + 1)));
    const out = h("div", null, tabHeader("القرآن الكريم", "برواية حفص عن عاصم • مصحف مجمع الملك فهد", last >= 0 ? h("div", { class: "thc tap", onclick: () => App.push(QuranReader(last)) }, icon("bookmark", 20), h("div", { class: "flex" }, h("small", { class: "o8" }, "تابع القراءة"), h("b", null, "سورة " + Q.plain(Q.surahOfAyah(Q.ayahOfWord(Q.pageStarts[last]))) + " • صفحة " + num(last + 1))), icon("next", 20)) : null),
      h("div", { class: "chips nowrap" }, ["السور", "الأجزاء", "العلامات", "بحث"].map((n, i) => chip(n, mode === i, () => { mode = i; App.refresh(); })), h("span", { class: "flex" }), chip("الاستماع", false, go(AudioScreen))));
    if (mode === 0) out.append(card(Q.surahs.map((x, i) => row(i + 1, "سورة " + Q.plain(i), (x[1] === "makki" ? "مكية" : "مدنية") + " • " + num(x[2]) + " آية", Q.firstPageOfSurah(i), () => App.push(QuranReader(Q.firstPageOfSurah(i)))))));
    else if (mode === 1) out.append(card(JUZ_ORD.map((o, j) => { const p = Q.firstPageOfJuz(j); return row(j + 1, "الجزء " + o, "يبدأ من " + Q.ref(Q.ayahOfWord(Q.juzStarts[j])), p, () => App.push(QuranReader(p))); })));
    else if (mode === 2) {
      const b = Marks.all().slice().reverse(), pg = Bookmarks.all(), fv = Favs.all(), nt = Object.keys(P.get("q_notes", {}));
      const del = f => h("button", { class: "hbtn", "aria-label": "حذف", onclick: e => { e.stopPropagation(); f(); App.refresh(); } }, icon("trash", 18));
      if (!b.length && !pg.length && !fv.length && !nt.length) out.append(titled("bookmark", "مفيش علامات لسه", null, body("اضغط مطولًا على أي آية في المصحف واختار «علامة» عشان ترجعلها بسهولة.")));
      if (b.length) out.append(card(b.map(a => ayahHit(a, del(() => Marks.toggle(a))))));
      if (pg.length) out.append(section("صفحات معلّمة"), card(pg.map(x => h("div", { class: "srow tap", onclick: () => App.push(QuranReader(x.p)) }, icon("bookmark", 20), h("div", { class: "flex" }, h("b", null, "صفحة " + num(x.p + 1)), h("div", { class: "t2" }, "سورة " + Q.plain(Q.surahOfAyah(Q.ayahOfWord(Q.pageStarts[x.p]))))), del(() => Bookmarks.del(x.p))))));
      if (fv.length) out.append(section("المفضلة"), card(fv.map(a => ayahHit(a, del(() => Favs.toggle(a))))));
      if (nt.length) out.append(section("ملاحظاتك"), card(nt.map(a => h("div", null, ayahHit(+a), h("div", { class: "sub-card" }, P.get("q_notes", {})[a])))));
    } else out.append(quranSearchBox(query, v => query = v));
    return out;
  }), { noHeader: true });
}

/** الاستماع للتلاوات: القارئ، والمشغّل، وكل سورة مع التنزيل للاستماع بدون إنترنت */
const SurahDl = {
  C: "jihad-pods", busy: {},
  key(r, s) { return "/offline/quran/" + encodeURIComponent(r.key) + "/" + s + ".mp3"; }, list() { return P.get("q_dl", {}); }, id(r, s) { return r.key + "|" + s; }, has(r, s) { return !!this.list()[this.id(r, s)]; },
  async get(r, s, quiet) {
    const id = this.id(r, s); if (this.busy[id]) return; this.busy[id] = 1; if (!quiet) { toast("بدأ تنزيل سورة " + Q.plain(s - 1)); App.refresh(); }
    try { const x = await fetch(Reciters.url(r, s)); if (!x.ok) throw 0; const b = await x.blob(); await (await caches.open(this.C)).put(this.key(r, s), new Response(b, { headers: { "content-type": "audio/mpeg", "content-length": String(b.size) } })); const l = this.list(); l[id] = b.size; P.put("q_dl", l); if (!quiet) toast("سورة " + Q.plain(s - 1) + " متاحة بدون إنترنت"); }
    catch (e) { if (!quiet) toast("تعذّر التنزيل من خادم القارئ ده. جرّب قارئ تاني."); }
    delete this.busy[id]; const t = App.top(); if (t && t.isAudio) App.refresh();
  },
  async del(r, s) { await (await caches.open(this.C)).delete(this.key(r, s)); const l = this.list(); delete l[this.id(r, s)]; P.put("q_dl", l); },
};
function AudioScreen(r0) {
  return screen("الاستماع للقرآن", () => lazy(() => Promise.all([Q.load(), Reciters.load()]), ([, all]) => {
    const k = P.get("reciter", ""), cur = r0 || all.find(x => x.key === k && !(x.yt && !x.server)) || all.find(x => /العفاسي/.test(x.name)) || all[0], on = Player.mode === "surah", play = Player.audio && !Player.audio.paused;
    const list = []; for (let s = 1; s <= 114; s++) if (Reciters.has(cur, s)) { const dl = SurahDl.has(cur, s), me = on && Player.s === s && Player.r === cur; list.push(h("div", { class: "srow" }, starNum(s), h("div", { class: "flex" }, h("b", { class: me ? "acc" : "" }, "سورة " + Q.plain(s - 1)), h("div", { class: "small " + (dl ? "acc" : "t3") }, dl ? "متاحة بدون إنترنت" : SurahDl.busy[SurahDl.id(cur, s)] ? "جاري التنزيل…" : "بث مباشر")),
      h("button", { class: "hbtn", "aria-label": dl ? "حذف التنزيل" : "تنزيل", onclick: () => dl ? confirmBox("حذف التنزيل", "حذف ملف سورة " + Q.plain(s - 1) + " من الجهاز؟", "حذف", () => SurahDl.del(cur, s).then(() => App.refresh())) : SurahDl.get(cur, s) }, icon(dl ? "trash" : "download", 19)),
      h("button", { class: "hbtn softb", "aria-label": "تشغيل", onclick: () => { if (me) Player.toggle(); else Player.playSurah(cur, s); setTimeout(() => App.top() && App.top().isAudio && App.refresh(), 200); } }, icon(me && play ? "pause" : "play", 19)))); }
    return h("div", null, titled("headphones", "القارئ", null, h("div", { class: "row center-y gap" }, h("div", { class: "flex" }, h("b", null, cur.name), cur.rewaya ? h("div", { class: "t2" }, cur.rewaya) : null), h("button", { class: "btn", style: { flex: "none" }, onclick: go(RecitersScreen) }, "مكتبة القرّاء"))),
      on ? h("div", { class: "card tap", onclick: go(PlayerScreen) }, h("div", { class: "row center-y gap" }, icon("play", 20), h("b", { class: "flex" }, "يتم الآن: " + Player.title), icon("next", 16)), h("div", { class: "row gap pad-s" }, btn("السابقة", false, e => { e.stopPropagation(); Player.step(-1); }), btn(play ? "إيقاف مؤقت" : "تشغيل", true, e => { e.stopPropagation(); Player.toggle(); setTimeout(() => App.refresh(), 150); }), btn("التالية", false, e => { e.stopPropagation(); Player.step(1); }))) : null,
      card(switchItem("refresh", "تشغيل السورة التالية تلقائيًا", null, "autonext", true), item("radio", "إذاعات القرآن", "بث مباشر", go(RadioScreen))), section("السور"), card(list), h("div", { class: "t3 small center pad" }, "التلاوات من خدمة mp3quran.net وتحتاج إنترنت للبث أو التنزيل."));
  }), { isAudio: true });
}
