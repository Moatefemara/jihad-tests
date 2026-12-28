"use strict";
/* الورد والختمات: بالصفحات أو الأجزاء أو الأحزاب أو الأرباع أو السور. الحسابات نفس KCore.java في التطبيق بالظبط */
const KCore = (() => {
  const PAGE = 0, JUZ = 1, HIZB = 2, RUB = 3, SURAH = 4, END = 6236;
  const SURAHS = "الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبإ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبإ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس".split(",");
  const dec = s => { let v = 0; return s.split(",").map(x => v += +x); }, every = (a, k) => a.filter((_, i) => i % k === 0);
  const B = []; B[PAGE] = dec("0,7,5,11,8,5,8,11,9,4,8,7,7,5,5,8,4,7,7,7,8,7,4,8,10,6,7,5,5,4,6,6,8,5,4,5,6,3,4,8,3,4,4,3,5,5,5,7,1,4,9,6,7,7,8,8,7,9,9,7,6,8,9,8,7,6,11,8,8,5,4,8,8,7,6,8,6,6,5,3,5,4,3,7,4,7,7,8,6,9,5,7,5,3,7,4,8,8,6,7,6,7,7,8,8,5,3,3,4,4,4,6,8,5,5,4,5,7,7,6,7,6,7,5,8,5,5,7,8,10,9,8,9,8,7,9,5,8,9,4,7,9,8,6,6,7,5,4,5,6,8,11,11,8,7,6,8,6,10,6,8,6,8,9,16,10,7,6,6,6,4,4,7,8,9,8,11,8,8,9,8,7,5,7,9,8,6,6,7,7,6,5,5,4,7,7,7,7,4,7,7,7,6,7,5,6,5,7,6,8,6,5,8,9,11,8,9,8,10,9,9,8,7,7,9,9,8,8,9,9,10,7,9,11,9,10,10,8,8,7,6,9,11,6,9,8,9,8,8,5,8,5,10,6,8,6,5,8,6,9,9,10,15,16,20,19,20,15,8,12,8,8,12,10,8,7,8,6,9,8,8,10,7,10,10,11,11,9,8,9,11,10,8,11,11,5,7,7,11,8,8,13,9,14,13,11,14,13,13,13,12,19,15,25,14,13,12,11,11,15,12,10,10,14,11,9,13,15,9,9,11,11,5,10,8,7,8,8,9,9,8,6,17,10,15,17,15,15,15,14,10,10,7,4,5,7,10,5,3,5,9,9,12,11,12,12,10,19,20,21,23,28,25,23,24,23,21,13,9,13,9,11,8,13,12,10,8,8,7,7,8,7,9,11,7,7,10,8,9,7,8,7,7,11,11,10,9,8,9,9,10,11,8,9,6,11,9,10,6,9,7,8,5,8,7,4,8,11,7,7,8,9,8,9,9,8,7,12,8,6,13,15,13,14,16,13,24,27,25,26,24,27,29,16,10,16,19,22,10,5,11,10,9,7,9,11,7,8,9,9,8,7,9,9,8,11,8,11,9,9,9,8,8,10,5,7,9,13,7,12,12,11,14,13,13,16,18,21,20,13,9,10,10,9,6,8,7,11,8,10,9,9,6,8,5,5,7,7,15,20,16,24,21,23,17,18,26,18,24,21,22,24,23,28,25,34,26,23,8,7,6,5,6,5,10,4,6,7,8,5,6,7,9,8,7,7,9,9,5,7,7,5,12,14,20,26,18,27,27,30,14,18,13,15,19,19,29,28,26,20,25,31,30,26,30,40,31,23,29,27,23,27,31,26,26,26,25,26,17,16,25,17,14,14");
  B[RUB] = dec("0,32,18,16,15,17,14,18,18,16,19,12,14,16,14,10,10,10,9,11,18,18,19,23,18,20,20,20,18,15,15,11,12,12,22,16,14,12,14,21,13,15,14,11,15,14,10,16,15,15,12,24,23,23,15,21,16,16,14,10,15,30,16,18,23,29,25,14,15,18,18,21,19,20,15,18,15,12,14,15,18,18,11,18,15,27,18,19,25,18,17,20,23,24,22,23,23,24,24,15,14,16,18,18,25,48,51,29,21,24,15,21,18,22,27,20,29,29,15,19,24,24,33,37,40,54,28,28,25,28,22,32,30,18,19,22,19,35,39,44,20,14,18,12,20,32,25,51,59,70,47,26,29,26,23,17,22,25,13,25,20,24,30,23,28,23,20,17,13,20,9,23,14,22,23,26,32,32,45,61,62,58,31,44,24,21,23,20,20,25,28,16,22,20,14,24,26,33,49,54,26,20,24,23,23,12,13,31,49,53,51,45,47,78,74,37,14,13,19,20,21,14,26,12,12,30,52,70,54,47,57,58,63,86,71,55,64,75,67,64");
  B[SURAH] = dec("0,7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5");
  B[HIZB] = every(B[RUB], 4); B[JUZ] = every(B[RUB], 8);
  const up = (b, v) => { let lo = 0, hi = b.length; while (lo < hi) { const m = (lo + hi) >>> 1; if (b[m] > v) hi = m; else lo = m + 1; } return lo; };
  const inU = (u, a) => Math.max(0, up(B[u], Math.min(a, END - 1)) - 1), at = (u, a) => { const i = up(B[u], a) - 1; return a === END || (i >= 0 && B[u][i] === a); };
  const startOf = (u, i) => i >= B[u].length ? END : B[u][Math.max(0, i)], steps = (u, p, e) => p >= e ? 0 : up(B[u], e - 1) - up(B[u], p) + 1;
  const adv = (u, p, e, k) => { const i = up(B[u], p) + Math.max(1, k) - 1; return i >= B[u].length ? e : Math.min(e, B[u][i]); };
  const w = a => { if (a >= END) return 604; const p = up(B[PAGE], a) - 1, s = B[PAGE][p], n = p + 1 < 604 ? B[PAGE][p + 1] : END; return p + (a - s) / (n - s); };
  const epoch = day => { const x = String(day).split("-").map(Number); return Math.round(Date.UTC(x[0], x[1] - 1, x[2]) / 864e5); }, date = z => new Date(z * 864e5).toISOString().slice(0, 10), dow = d => (d + 4) % 7;
  const on = (p, d) => d >= p.start && ((p.week & 127) === 0 || (p.week >> dow(d) & 1) === 1), count = (p, a, b) => { let n = 0; for (let d = Math.max(a, p.start); d <= b; d++) if (on(p, d)) n++; return n; }, last = p => p.start + Math.max(1, p.days) - 1;
  const CHAIN = [[PAGE], [JUZ, HIZB, RUB, PAGE], [HIZB, RUB, PAGE], [RUB, PAGE]], up1 = (s, n) => Math.floor((s + n - 1) / n);
  const pick = (u, p, e, n) => { for (const c of CHAIN[u]) { const s = steps(c, p, e); if (c === PAGE) return [c, up1(s, n)]; if (s < n) continue; const r = s % n; if (c === RUB || (at(c, p) && (r === 0 || Math.floor(s / n) >= 3 || r * 10 <= n))) return [c, up1(s, n)]; } return [PAGE, 1]; };
  const nearSurah = (p, e, goal) => { let best = e, bd = Math.abs(w(e) - goal); for (let i = up(B[SURAH], p); i < 114 && B[SURAH][i] < e; i++) { const d = Math.abs(w(B[SURAH][i]) - goal); if (d < bd) { bd = d; best = B[SURAH][i]; } } return best; };
  const base = (p, ds) => { const n = Math.max(1, count(p, p.start, last(p))); if (p.u === SURAH) { const to = nearSurah(ds, p.e, w(ds) + (w(p.e) - w(p.f)) / n); return [to, SURAH, steps(SURAH, ds, to)]; } const k = pick(p.u, p.f, p.e, n), to = adv(k[0], ds, p.e, k[1]); return [to, k[0], steps(k[0], ds, to)]; };
  const portion = (p, ds, day) => {
    if (ds >= p.e || !on(p, day)) return [ds, p.u, 0];
    if (p.by === "c" && p.cut) { const c = p.cut.find(x => x > ds), to = c ? Math.min(c, p.e) : p.e; return [to, SURAH, steps(SURAH, ds, to)]; }
    if (p.by === "a") { const to = adv(p.u, ds, p.e, p.amt); return [to, p.u, steps(p.u, ds, to)]; }
    const L = last(p); if (day > L) return base(p, ds); const n = Math.max(1, count(p, day, L));
    if (p.u === SURAH) { const to = n === 1 ? p.e : nearSurah(ds, p.e, w(ds) + (w(p.e) - w(ds)) / n); return [to, SURAH, steps(SURAH, ds, to)]; }
    const k = pick(p.u, ds, p.e, n), to = adv(k[0], ds, p.e, k[1]); return [to, k[0], steps(k[0], ds, to)];
  };
  const plan = (p, day, ds, max) => { const l = []; for (let d = Math.max(day, p.start), g = 0; ds < p.e && l.length < max && g < 9000; d++, g++) { if (!on(p, d)) continue; const t = portion(p, ds, d); l.push([d, ds, t[0], t[1], t[2]]); ds = t[0]; } return l; };
  const extend = (p, day, ds) => { let d = Math.max(day, p.start), lastOn = d; for (let g = 0; ds < p.e && g < 9000; d++, g++) if (on(p, d)) { ds = base(p, ds)[0]; lastOn = d; } return lastOn - p.start + 1; };
  const split = (from, to, n) => { const r = [from], a = w(from), t = w(to) - a; for (let i = 1; i < n; i++) { const g = a + t * i / n; let best = r[i - 1]; const p = Math.min(603, Math.floor(g)); if (t >= n) { const b1 = Math.max(r[i - 1], B[PAGE][p]), b2 = Math.min(to, p + 1 < 604 ? B[PAGE][p + 1] : END); best = Math.abs(w(b1) - g) <= Math.abs(w(b2) - g) ? b1 : b2; } else for (let x = r[i - 1]; x <= to; x++) if (Math.abs(w(x) - g) < Math.abs(w(best) - g)) best = x; r.push(Math.max(r[i - 1], Math.min(to, best))); } r.push(to); return r; };
  return { split, PAGE, JUZ, HIZB, RUB, SURAH, END, SURAHS, B, up, in: inU, at, startOf, steps, adv, w, epoch, date, dow, on, count, last, pick, base, portion, plan, extend };
})();
if (typeof module !== "undefined") module.exports = KCore;

/* الختمات: kh_plans (القايمة)، kh_cur (المعروضة)، kh_hist (اللي خلصت) — نفس شكل التخزين في التطبيق */
const Khatma = {
  COLORS: ["#2FA887", "#D9A42B", "#3B6FB0", "#C95454", "#7E62B8", "#1FA2A8"], MAX: 6, TAHZIB: [4, 9, 16, 25, 36, 49],
  U1: ["صفحة", "جزء", "حزب", "ربع", "سورة"], U2: ["صفحتين", "جزئين", "حزبين", "ربعين", "سورتين"], UN: ["صفحات", "أجزاء", "أحزاب", "أرباع", "سور"], BY: ["بالصفحات", "بالأجزاء", "بالأحزاب", "بالأرباع", "بالسور"],
  plans() { this.migrate(); return P.get("kh_plans", []); },
  /** ورد النسخ القديمة (بالصفحات) بيتحوّل ختمة بنفس الموضع والمدة والسجل */
  migrate() {
    if (P.get("kh_plans", null)) return; const days = P.get("khatma_days", 0); if (!days) return;
    const pg = Math.max(0, Math.min(604, P.get("khatma_page", 0))), p = this.fresh(), td = P.get("wird_log", {})[P.today()] || 0;
    Object.assign(p, { name: "ختمتي", days, start: P.get("khatma_start", P.today()), pos: KCore.startOf(0, pg), rem: P.get("rem_wird", true), remt: P.get("rem_wird_time", 21 * 60) });
    if (td > 0) p.log[P.today()] = [KCore.startOf(0, Math.max(0, pg - td)), p.pos, 0]; if (pg >= 604) p.done = P.today(); P.put("kh_plans", [p]);
  },
  fresh() { return { id: Date.now(), name: "ختمتي", c: 0, u: 0, f: 0, e: KCore.END, by: "d", days: 30, amt: 1, week: 127, start: P.today(), pos: 0, rem: true, remt: 21 * 60, rep: false, log: {} }; },
  cur() { const a = this.plans(), id = P.get("kh_cur", 0); return a.find(x => x.id === id) || a.find(x => !x.done) || a[a.length - 1] || null; },
  col(p) { return this.COLORS[p.c % this.COLORS.length]; },
  save(p) { const a = this.plans(), i = a.findIndex(x => x.id === p.id); if (i < 0) a.push(p); else a[i] = p; P.put("kh_plans", a); },
  del(id) { P.put("kh_plans", this.plans().filter(x => x.id !== id)); },
  core(p) { return { u: p.u, f: p.f, e: p.e, by: p.by, days: p.days, amt: p.amt, week: p.week, start: KCore.epoch(p.start), cut: p.cut }; },
  today() { return KCore.epoch(P.today()); },
  /** حالة ورد اليوم */
  day(p) {
    if (p === undefined) p = this.cur(); if (!p) return null;
    const k = this.core(p), t = this.today(), l = (p.log || {})[P.today()], d = { p, pos: p.pos, from: l ? Math.min(l[0], p.pos) : p.pos, finished: p.pos >= k.e, before: t < k.start };
    d.rest = !d.finished && !d.before && !KCore.on(k, t); [d.to, d.u, d.k] = KCore.portion(k, d.from, t); d.done = d.k > 0 && d.pos >= d.to; d.late = k.by === "d" && !d.finished && t > KCore.last(k); d.lateDays = d.late ? t - KCore.last(k) : 0;
    const pg = (a, b) => KCore.w(b) - KCore.w(a), T = pg(d.from, d.to); d.frac = d.done ? 1 : T <= 0 ? 0 : Math.max(0, Math.min(1, pg(d.from, d.pos) / T));
    d.progress = () => {
      if (!d.k) return d.rest ? "راحة" : d.finished ? "تمت" : "—";
      if (d.k >= 2 && d.u !== KCore.JUZ && d.u !== KCore.HIZB) return num(Math.max(0, d.k - KCore.steps(d.u, d.pos, d.to))) + " من " + (d.k === 2 ? num(2) + " " + this.U1[d.u] : num(d.k) + " " + (d.k <= 10 ? this.UN : this.U1)[d.u]);
      const n = Math.max(1, Math.round(T)), x = d.done ? n : Math.min(n - 1, Math.floor(pg(d.from, d.pos) + 1e-6)); if (n === 1) return d.done ? "تم" : this.amount(d.u, d.k); return num(x) + " من " + num(n) + " " + (n <= 10 ? this.UN : this.U1)[0];
    };
    d.short = d.k ? num(Math.round(d.frac * 100)) + "٪" : d.rest ? "راحة" : "—";
    d.left = () => d.done ? "" : d.pos <= d.from ? this.amount(d.u, d.k) : d.u !== KCore.JUZ && d.u !== KCore.HIZB ? this.amount(d.u, KCore.steps(d.u, d.pos, d.to)) : this.amount(0, KCore.steps(0, d.pos, d.to));
    return d;
  },
  frac(p) { const t = KCore.w(p.e) - KCore.w(p.f); return t <= 0 ? 0 : Math.max(0, Math.min(1, (KCore.w(Math.max(p.f, Math.min(p.e, p.pos))) - KCore.w(p.f)) / t)); },
  usual(l) { const m = {}; let b = null; for (const x of l) { const t = this.amount(x[3], x[4]); m[t] = (m[t] || 0) + 1; if (b == null || m[t] > m[b]) b = t; } return Object.keys(m).length > 1 ? "حوالي " + b : b; }, // ورد أغلب الأيام
  amount(u, k) {
    if (u === 3 && k % 8 === 0) { u = 1; k /= 8; } else if (u === 3 && k % 4 === 0) { u = 2; k /= 4; } if (u === 2 && k % 2 === 0) { u = 1; k /= 2; }
    if (u === 2 && k === 3) return "جزء ونص"; if (k === 1) return u === 3 ? "ربع حزب" : u === 0 ? "صفحة واحدة" : u === 4 ? "سورة واحدة" : this.U1[u]; if (k === 2) return this.U2[u]; return num(k) + " " + (k <= 10 ? this.UN : this.U1)[u];
  },
  count(n, one, two, few, many) { return n === 1 ? one + " واحد" : n === 2 ? two : num(n) + " " + (n <= 10 ? few : many); },
  at(a) { const s = KCore.in(4, a); return KCore.SURAHS[s] + " " + num(a - KCore.B[4][s] + 1); },
  span(from, to) {
    if (to <= from) return ""; const S = KCore.SURAHS, b = to - 1, s1 = KCore.in(4, from), s2 = KCore.in(4, b), f1 = KCore.B[4][s1], e2 = KCore.startOf(4, s2 + 1);
    if (s1 === s2) return from === f1 && to === e2 ? "سورة " + S[s1] + " كاملة" : b === from ? "سورة " + S[s1] + "، الآية " + num(from - f1 + 1) : "سورة " + S[s1] + "، من الآية " + num(from - f1 + 1) + " إلى " + num(b - f1 + 1);
    return "من " + (from === f1 ? "أول " + S[s1] : this.at(from)) + " إلى " + (to === e2 ? "آخر " + S[s2] : this.at(b));
  },
  pagesSpan(from, to) { const a = KCore.in(0, from) + 1, b = KCore.in(0, to - 1) + 1; return a === b ? "صفحة " + num(a) : "الصفحات " + num(a) + " إلى " + num(b); },
  whole(p) { return p.f === 0 && p.e === KCore.END; },
  ymd(d) { return KCore.date(d).split("-").map(Number); },
  dateText(d) { const [y, m, x] = this.ymd(d); return DAYS[KCore.dow(d)] + "، " + num(x) + " " + GMONTHS[m - 1] + " " + num(y); },
  endDay(p) { const d = this.day(p), k = this.core(p), t = this.today(), l = d.k > 0 && !d.done ? KCore.plan(k, t, d.from, 9000) : KCore.plan(k, t + (d.done ? 1 : 0), d.pos, 9000); return l.length ? l[l.length - 1][0] : t; },
  pageCount(a) { return a >= KCore.END ? 604 : KCore.up(KCore.B[0], a) - 1; },
  /** تسجيل الوصول لموضع: عدد الصفحات، أو -1 الختمة خلصت، أو -2 مفيش تغيير */
  record(p, to) {
    to = Math.max(p.f, Math.min(p.e, to)); if (to === p.pos || p.done) return -2; const t = P.today(), d = this.day(p), pg = this.pageCount(to) - this.pageCount(p.pos);
    p.log = p.log || {}; p.log[t] = [Math.min(d.from, to), to, d.k > 0 && to >= d.to ? 1 : 0]; p.prev = [p.pos, t]; p.pos = to;
    const w = P.get("wird_log", {}); w[t] = Math.max(0, (w[t] || 0) + pg); P.put("wird_log", w);
    if (to >= p.e) {
      p.done = t; const H = P.get("kh_hist", []); H.push({ n: p.name, f: p.f, e: p.e, s: p.start, d: t, x: Object.keys(p.log).length, w: this.whole(p), id: p.id }); P.put("kh_hist", H);
      if (this.whole(p)) P.put("khatmat", P.get("khatmat", 0) + 1); if (p.rep) this.again(p, this.today() + 1); this.save(p); return -1;
    }
    this.save(p); return pg;
  },
  again(p, start) { delete p.done; delete p.prev; p.pos = p.f; p.start = KCore.date(start); p.log = {}; },
  canUndo(p) { return !!p.prev && p.prev[1] === P.today() && !p.done; },
  undo(p) { if (!p.prev) return; this.record(p, p.prev[0]); delete p.prev; this.save(p); },
  streak(p) { const k = this.core(p); let n = 0; for (let d = this.today(), i = 0; d >= k.start && i < 3000; d--, i++) { const l = (p.log || {})[KCore.date(d)]; if (l && l[2] === 1) n++; else if (i === 0 || !KCore.on(k, d)) continue; else break; } return n; },
  doneDays(p) { return Object.values(p.log || {}).filter(x => x[2] === 1).length; },
  defName() { const t = Hijri.today(); return "ختمتي - " + num(t[2]) + " " + HMONTHS[t[1] - 1]; },
  quick(days, name) { const p = this.fresh(), c = this.cur(); Object.assign(p, { name, u: 1, days, rep: days < 30, c: this.plans().length % this.COLORS.length }); if (c) { p.rem = c.rem !== false; p.remt = c.remt; } this.save(p); P.put("kh_cur", p.id); return p; },
  /** التذكيرات النهارده: [الدقيقة، العنوان، النص] */
  reminders() { return this.plans().filter(p => p.rem !== false && !p.done && KCore.on(this.core(p), this.today())).map(p => [p.remt, () => { const d = this.day(this.plans().find(x => x.id === p.id)); return d && d.k && !d.done ? ["وردك اليومي: " + p.name, (d.pos > d.from ? "باقي لك " : "") + d.left() + ": " + this.span(d.pos, d.to)] : null; }]); },
  toast(p, r) {
    if (r === -2) return toast("انت مسجّل لحد هنا بالفعل"); if (r === -1) return toast(this.whole(p) ? "ما شاء الله، تمّت الختمة! تقبّل الله منك" : "ما شاء الله، خلّصت الورد كله! تقبّل الله منك");
    const d = this.day(p); toast(d.done ? "خلّصت ورد النهارده، تقبّل الله" : d.k > 0 ? "اتسجّل. باقي النهارده " + d.left() : "اتسجّل، وهيتخصم من الأيام الجاية");
  },
  late(p, d, k) { if (!d.k || k.by !== "d" || d.done || this.today() <= k.start) return false; const w = (a, b) => KCore.w(b) - KCore.w(a), was = w(k.f, k.e) / Math.max(1, KCore.count(k, k.start, KCore.last(k))), need = w(d.from, k.e) / Math.max(1, KCore.count(k, this.today(), KCore.last(k))); return need > was * 1.2 && w(d.from, d.to) - was > 1; },
  read(pos) { const x = Math.min(KCore.END - 1, pos); App.push(QuranReader(KCore.in(0, x), x)); },
};
const kbtn = (text, pri, col, fn) => h("button", { class: "btn" + (pri ? " pri" : ""), style: pri ? { background: col, borderColor: col } : { color: col, borderColor: col }, onclick: fn }, text);

function WirdScreen() {
  const rec = (p, to) => { vib(18); Khatma.toast(p, Khatma.record(p, to)); Adhan.schedule(); App.refresh(); };
  const set = (p, k, to) => { if (to <= k.f || (to > k.e && to - k.e > 300)) return toast("الموضع ده بره نطاق الختمة"); if (to < p.pos) return confirmBox("ترجع لورا؟", "ده قبل المكان اللي مسجّله (" + Khatma.at(Math.min(KCore.END - 1, p.pos)) + "). نرجّع مكانك لهنا؟", "رجّعه", () => rec(p, to)); rec(p, to); };
  const until = (p, k) => pick("قريت لحد فين؟", ["آخر صفحة…", "آخر سورة…", "آية في سورة…", "آخر جزء…"], -1, t => {
    if (t === 0) return promptBox("قريت لحد صفحة كام؟ (١-٦٠٤)", "", true, v => { const n = parseInt(v, 10); if (!(n >= 1 && n <= 604)) return toast("اكتب رقم من ١ لـ ٦٠٤"); set(p, k, KCore.startOf(0, n)); });
    if (t === 3) return pick("خلّصت لحد آخر", KCore.B[1].map((_, i) => "الجزء " + num(i + 1)), KCore.in(1, p.pos), v => set(p, k, KCore.startOf(1, v + 1)));
    pick(t === 1 ? "خلّصت لحد آخر" : "وقفت في", KCore.SURAHS.map((s, i) => num(i + 1) + ". " + s), KCore.in(4, p.pos), v => { const e = KCore.startOf(4, v + 1), b = KCore.B[4][v]; if (t === 1) return set(p, k, e); promptBox("لحد آية كام في " + KCore.SURAHS[v] + "؟ (١-" + num(e - b) + ")", "", true, x => { const n = parseInt(x, 10); if (!n) return toast("اكتب رقم صحيح"); set(p, k, b + Math.max(1, Math.min(e - b, n))); }); });
  });
  const start = () => {
    const pre = [["ختمة في شهر", "جزء كل يوم. «اقرأ القرآن في شهر» (صحيح البخاري ٥٠٥٤)", { u: 1, days: 30 }], ["ختمة في شهرين", "حزب كل يوم", { u: 2, days: 60 }], ["ختمة في أسبوع بتحزيب الصحابة", "سور كاملة: ٣ ثم ٥ ثم ٧ ثم ٩ ثم ١١ ثم ١٣ ثم المفصّل من ق. رواه أبو داود (١٣٩٣) وابن ماجه، وقال ابن كثير: إسناده حسن", { u: 4, days: 7, by: "c", cut: Khatma.TAHZIB.map(i => KCore.startOf(4, i)) }], ["ورد خفيف", "صفحتين كل يوم", { u: 0, by: "a", amt: 2, name: "وردي اليومي" }], ["جزء عمّ في أسبوع", "سور كاملة من النبإ للناس", { u: 4, days: 7, f: KCore.startOf(4, 77), pos: KCore.startOf(4, 77), name: "جزء عمّ" }]];
    return [h("div", { class: "khero" }, icon("book", 40), h("b", null, "ابدأ ختمتك"), h("p", null, "بالأجزاء أو السور أو الصفحات، على قد وقتك، وكل يوم نقول لك وردك من فين لفين ونفكّرك.")), h("div", { class: "pad" }, h("button", { class: "btn pri wide", onclick: go(() => KhatmaForm(null)) }, "اعمل ختمة على مزاجك")), section("أو ابدأ بخطة جاهزة"), card(pre.map(x => item("bookmark", x[0], x[1], () => App.push(KhatmaForm(Object.assign(Khatma.fresh(), { name: Khatma.defName() }, x[2]), false)))))];
  };
  const s = screen("ورد القرآن", () => {
    const all = Khatma.plans(), p = Khatma.cur(); if (!p) return h("div", null, start());
    const out = [], d = Khatma.day(p), k = Khatma.core(p), col = Khatma.col(p), fr = Khatma.frac(p), at = Math.min(KCore.END - 1, d.pos);
    if (all.length > 1) out.push(h("div", { class: "chips hs" }, all.map(x => h("button", { class: "chip" + (x.id === p.id ? " on" : ""), style: x.id === p.id ? { background: Khatma.col(x), borderColor: Khatma.col(x) } : null, onclick: () => { P.put("kh_cur", x.id); App.refresh(); } }, x.name))));
    out.push(card(h("div", { class: "row center-y gap kc", style: { "--primary": col } }, ringEl(fr, num(Math.floor(fr * 100)) + "٪", null, 92), h("div", { class: "flex" }, h("b", { class: "blk", style: { fontSize: "1.1em" } }, p.name), d.finished ? h("div", { class: "t2 small" }, "خلصت " + (p.done ? Khatma.dateText(KCore.epoch(p.done)) : "")) : [h("div", { class: "t2 small" }, d.pos <= k.f ? "البداية: " + Khatma.at(at) : "وقفت عند " + Khatma.at(at)), h("div", { class: "t3 small" }, "الجزء " + num(KCore.in(1, at) + 1) + " • صفحة " + num(KCore.in(0, at) + 1)), h("div", { class: "t3 small" }, "الختم إن شاء الله " + Khatma.dateText(Khatma.endDay(p)))]))));
    if (d.finished) out.push(h("div", { class: "khero", style: { background: `linear-gradient(135deg, ${col}, color-mix(in srgb, ${col} 65%, #000))` } }, icon("trophy", 40), h("b", null, Khatma.whole(p) ? "ما شاء الله، ختمت القرآن" : "ما شاء الله، خلّصت " + Khatma.span(p.f, p.e)), h("p", null, "تقبّل الله منك، وجعله حجة لك.")), h("div", { class: "row gap center pad" }, kbtn("ابدأها من جديد", true, col, () => { Khatma.again(p, Khatma.today()); Khatma.save(p); Adhan.schedule(); App.refresh(); }), kbtn("ختمة جديدة", false, col, go(() => KhatmaForm(null)))));
    else {
      if (d.late || Khatma.late(p, d, k)) out.push(titled("clock", d.late ? "الموعد عدّى" : "وردك زاد شوية", null, body(d.late ? "كان المفروض تختم من " + Khatma.count(d.lateDays, "يوم", "يومين", "أيام", "يوم") + ". مكمّلين بنفس ورد كل يوم لحد ما تخلص، أو مدّ الموعد بالقدر ده." : "فاتتك أيام، فوزّعناها على الباقي علشان تلحق موعدك. لو تقيل عليك مدّ الموعد وارجع لوردك الأصلي."), chip("مدّ الموعد", true, () => { p.days = KCore.extend(k, Khatma.today(), d.from); Khatma.save(p); toast("الموعد الجديد " + Khatma.dateText(Khatma.endDay(p))); App.refresh(); })));
      const split = P.get("kh_split", false), run = d.k > 0 && !d.done, nx = d.done ? KCore.plan(k, Khatma.today() + 1, d.pos, 1)[0] : null;
      out.push(h("div", { class: "card", style: { "--primary": col, borderColor: col } }, h("div", { class: "row center-y" }, h("b", { class: "acc flex" }, "ورد النهارده"), d.k ? h("b", { class: "t2 small" }, Khatma.amount(d.u, d.k)) : null),
        d.before ? body("الختمة هتبدأ " + Khatma.dateText(k.start) + ". لو قريت من دلوقتي هيتحسب لك.") : d.rest ? [h("b", { class: "blk kbig" }, "النهارده راحة"), body("مش من أيام القراءة اللي اخترتها. لو قريت هيتخصم من الأيام الجاية.")] : d.done ? [h("b", { class: "blk kbig" }, "خلّصت ورد النهارده، تقبّل الله"), nx ? h("div", { class: "t2 small" }, "الورد الجاي (" + DAYS[KCore.dow(nx[0])] + "): " + Khatma.span(nx[1], nx[2])) : null] : [h("b", { class: "blk kbig" }, Khatma.span(d.pos, d.to)), h("div", { class: "t2 small" }, Khatma.pagesSpan(d.pos, d.to) + (d.pos > d.from ? " • خلّصت " + d.progress() : ""))],
        d.k ? h("div", { style: { margin: "10px 0 4px" } }, bar(d.frac)) : null,
        h("div", { class: "row gap wrap", style: { marginTop: "10px" } }, kbtn(d.done ? "كمّل قراءة" : "اقرأ", true, col, () => Khatma.read(d.pos)), run ? kbtn("خلّصته ✓", false, col, () => rec(p, d.to)) : null, run ? kbtn("اسمعه", false, col, () => { const x = d.pos, r = QuranReader(KCore.in(0, x), x); r.wirdTo = d.to - 1; App.push(r); }) : null),
        h("div", { class: "chips", style: { padding: "8px 0 0" } }, chip("قريت لحد…", false, () => until(p, k)), run ? chip("قسّمه على الصلوات", split, () => { P.put("kh_split", !split); App.refresh(); }) : null, Khatma.canUndo(p) ? chip("تراجع", false, () => { Khatma.undo(p); App.refresh(); }) : null),
        split && run ? h("div", { class: "kpr" }, (b => ["الفجر", "الظهر", "العصر", "المغرب", "العشاء"].map((n, i) => { const to = b[i + 1]; if (to <= b[i]) return null; const ok = d.pos >= to; return h("button", { class: ok ? "ok" : "", disabled: ok, onclick: () => rec(p, to) }, h("b", null, "بعد " + n), h("span", { class: "flex" }, Khatma.span(b[i], to)), icon(ok ? "done" : "plus", 20)); }))(KCore.split(d.from, d.to, 5))) : null));
      const last = P.get("last_page", -1), le = last < 0 ? 0 : KCore.startOf(0, last + 1);
      if (last >= 0 && le > d.pos && le <= k.e && KCore.w(le) - KCore.w(d.pos) <= Math.max(20, (KCore.w(d.to) - KCore.w(d.from)) * 2)) out.push(card(item("book", "آخر صفحة وقفت عندها في المصحف: " + num(last + 1), "لو قريت لحد آخرها اضغط هنا وسجّلها", () => rec(p, le))));
    }
    const stat = (b, t) => h("div", { class: "flex center" }, h("b", { class: "acc blk", style: { fontSize: "1.25em" } }, b), h("small", { class: "t2" }, t));
    out.push(card(h("div", { class: "row" }, stat(num(Khatma.streak(p)), "يوم ورا بعض"), stat(num(Khatma.doneDays(p)), "يوم ورده كامل"), stat(num(P.get("khatmat", 0)), "ختمة تمت"))));
    const log = Track.wirdLog(), v = []; for (let i = 13; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); v.push(log[P.today(x)] || 0); } const mx = Math.max(1, ...v);
    out.push(h("div", { style: { "--primary": col } }, titled("chart", "آخر أسبوعين", "صفحات", h("div", { class: "bars14" }, v.map(n => h("div", null, n ? h("small", null, num(n)) : null, h("i", { class: n ? "on" : "", style: { height: 4 + 64 * n / mx + "px" } })))))));
    const rem = p.rem !== false, askT = () => pickTime(p.remt, m => { p.remt = m; p.rem = true; Khatma.save(p); Adhan.askPermission(); Adhan.schedule(); App.refresh(); });
    const hist = P.get("kh_hist", []);
    out.push(card(d.finished ? null : item("calendar", "جدول الختمة", "ورد كل يوم من هنا للآخر، واللي قريته", go(() => KhatmaPlan(p.id))),
      item("bell", "التذكير", rem ? "الساعة " + Occ.fmt(p.remt) + " في أيام القراءة، وجهاد مفتوح" : "مقفول", () => pick("التذكير", [rem ? "غيّر الوقت" : "شغّله واختار الوقت", rem ? "اقفل التذكير" : "سيبه مقفول"], -1, i => { if (i === 0) return askT(); p.rem = false; Khatma.save(p); Adhan.schedule(); App.refresh(); })),
      item("note", "تعديل الختمة", "المدة والتقسيم وأيام القراءة والمدى، ومكانك محفوظ", go(() => KhatmaForm(p, true))),
      hist.length ? item("trophy", "ختماتي السابقة", null, () => sheet("ختماتي السابقة", hist.slice().reverse().map(x => h("div", { class: "pad-s" }, h("b", { class: "blk" }, x.n), h("div", { class: "t2 small" }, (x.w ? "ختمة كاملة" : Khatma.span(x.f, x.e)) + "، في " + Khatma.count(Math.max(1, KCore.epoch(x.d) - KCore.epoch(x.s) + 1), "يوم", "يومين", "أيام", "يوم") + "، خلصت " + Khatma.dateText(KCore.epoch(x.d))))), { tall: true })) : null,
      item("trash", "امسح الختمة دي", null, () => confirmBox("مسح «" + p.name + "»", "هتتمسح الختمة ومكانك فيها. الصفحات اللي قريتها هتفضل في تقرير الأسبوع.", "امسح", () => { Khatma.del(p.id); Adhan.schedule(); App.refresh(); }))));
    return h("div", null, out);
  }, { keepScroll: true, actions: () => [h("button", { class: "hbtn", "aria-label": "ختمة جديدة", onclick: go(() => KhatmaForm(null)) }, icon("plus", 24))] });
  return s;
}

/** عمل ختمة جديدة أو تعديلها */
function KhatmaForm(src, edit) {
  if (edit === undefined) edit = !!src;
  const p = src ? JSON.parse(JSON.stringify(src)) : Object.assign(Khatma.fresh(), { name: Khatma.defName(), u: 1, remt: (Khatma.cur() || { remt: 21 * 60 }).remt }); if (!edit) p.c = Khatma.plans().length % Khatma.COLORS.length;
  const ru = () => p.u === 4 || p.u === 0 ? p.u : 1, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), label = (r, i, end) => { if (r === 4) return "سورة " + KCore.SURAHS[i]; const a = end ? KCore.startOf(r, i + 1) - 1 : KCore.startOf(r, i); return (r === 1 ? "الجزء " : "صفحة ") + num(i + 1) + " (" + Khatma.at(a) + ")"; };
  const setRange = (lo, hi) => { p.f = KCore.startOf(ru(), lo); p.e = KCore.startOf(ru(), hi + 1); delete p.cut; if (p.by === "c") p.by = "d"; }, lo = () => KCore.in(ru(), p.f), hi = () => KCore.in(ru(), p.e - 1);
  const sched = () => { const k = Khatma.core(p); return KCore.plan(k, k.start, k.f, 9000); }, days = () => { if (p.by !== "a") return p.days; const l = sched(); return l.length ? l[l.length - 1][0] - KCore.epoch(p.start) + 1 : 1; };
  const setUnit = u => { if (u === p.u && p.by !== "c") return; const a = p.f, b = p.e; p.u = u; setRange(KCore.in(ru(), a), KCore.in(ru(), b - 1)); if (p.by === "a") p.amt = u === 0 ? 10 : u === 3 || u === 4 ? 4 : 1; App.refresh(); };
  return screen(edit ? "تعديل الختمة" : "ختمة جديدة", () => {
    const col = Khatma.col(p), fromT = h("button", { class: "kpick" }), toT = h("button", { class: "kpick" }), daysT = h("button", { class: "kval" }), amtT = h("b", { class: "kval" }), sum = h("div");
    const live = () => {
      const k = Khatma.core(p), l = sched(), end = l.length ? l[l.length - 1][0] : k.start, A = p.by === "a", pg = x => Math.round(KCore.w(x[2]) - KCore.w(x[1])), qs = l.map(pg);
      fromT.textContent = arDigits(label(ru(), lo(), false)); toT.textContent = arDigits(label(ru(), hi(), true)); daysT.textContent = num(A ? end - k.start + 1 : p.days) + " يوم"; daysT.style.opacity = A ? .55 : 1; amtT.style.opacity = A ? 1 : .55;
      amtT.textContent = A ? Khatma.amount(p.u, p.amt) : p.by === "c" ? "تقسيم ثابت" : !l.length ? "—" : p.u === 4 && Math.min(...qs) !== Math.max(...qs) ? "سور كاملة" : Khatma.usual(l);
      const [y, m, x] = Khatma.ymd(end), tot = KCore.w(k.e) - KCore.w(k.f), avg = l.length ? tot / l.length : 0, max = Math.max(0, ...l.map(q => KCore.w(q[2]) - KCore.w(q[1])));
      sum.replaceChildren(h("b", { class: "blk" }, "هتخلص " + Khatma.dateText(end)), h("div", { class: "t2 small" }, Hijri.format(Hijri.of(y, m, x)) + " • " + Khatma.count(l.length, "يوم قراءة", "يومين قراءة", "أيام قراءة", "يوم قراءة")), h("div", { class: "t2 small" }, "حوالي " + Khatma.amount(0, Math.max(1, Math.round(avg))) + " في اليوم" + (max > avg * 1.6 && max - avg > 5 ? "، وأطول يوم " + Khatma.amount(0, Math.round(max)) : "")),
        ...l.slice(0, 3).map((q, i) => h("div", { class: "krow small" }, h("b", { style: { color: col } }, i === 0 && q[0] === Khatma.today() ? "النهارده" : DAYS[KCore.dow(q[0])]), h("span", { class: "flex" }, Khatma.span(q[1], q[2])))),
        tot >= 603 && end - k.start + 1 < 3 ? h("div", { class: "small", style: { color: "#D07A1E", marginTop: "8px" } }, "«لم يفقه من قرأ القرآن في أقل من ثلاث» (سنن الترمذي ٢٩٤٩، وقال: حسن صحيح). الأفضل ٣ أيام أو أكتر.") : "");
    };
    const N = KCore.B[ru()].length, ra = h("input", { type: "range", min: 0, max: N - 1, value: lo(), "aria-label": "من" }), rb = h("input", { type: "range", min: 0, max: N - 1, value: hi(), "aria-label": "إلى" }), fill = h("i"), dual = h("div", { class: "kdual" }, h("span"), fill, ra, rb);
    const paint = () => { const a = +ra.value, b = +rb.value, w = Math.max(1, N - 1); fill.style.insetInlineStart = a / w * 100 + "%"; fill.style.width = (b - a) / w * 100 + "%"; ra.style.zIndex = a > w / 2 ? 3 : 2; };
    ra.addEventListener("input", () => { if (+ra.value > +rb.value) ra.value = rb.value; setRange(+ra.value, +rb.value); paint(); live(); }); rb.addEventListener("input", () => { if (+rb.value < +ra.value) rb.value = ra.value; setRange(+ra.value, +rb.value); paint(); live(); }); paint();
    const edge = st => { const r = ru(), a = lo(), b = hi(), ok = v => { if (st) setRange(v, Math.max(v, b)); else setRange(Math.min(a, v), v); App.refresh(); }; if (r === 0) return promptBox(st ? "من صفحة كام؟ (١-٦٠٤)" : "إلى صفحة كام؟ (١-٦٠٤)", String((st ? a : b) + 1), true, v => ok(clamp(parseInt(v, 10) || 1, 1, 604) - 1)); pick(st ? "من" : "إلى", KCore.B[r].map((_, i) => r === 4 ? num(i + 1) + ". " + KCore.SURAHS[i] : label(r, i, !st)), st ? a : b, ok); };
    fromT.onclick = () => edge(true); toT.onclick = () => edge(false);
    const setDays = v => { p.by = "d"; delete p.cut; p.days = clamp(v, 1, 730); live(); }, st = (val, f) => h("div", { class: "kst" }, h("button", { "aria-label": "أقل", onclick: () => f(-1) }, icon("minus", 20)), val, h("button", { "aria-label": "أكتر", onclick: () => f(1) }, icon("plus", 20)));
    daysT.onclick = () => promptBox("المدة كام يوم؟ (لحد ٧٣٠)", String(days()), true, v => setDays(parseInt(v, 10) || 30));
    const amtStep = d => { let c = p.amt; if (p.by !== "a") { const l = sched()[0]; c = l ? Math.max(1, KCore.steps(p.u, l[1], l[2])) : 1; } delete p.cut; p.by = "a"; p.amt = clamp(c + d, 1, KCore.steps(p.u, p.f, p.e)); live(); };
    const line = (t, ...e) => h("div", { class: "row center-y kline" }, h("b", { class: "flex" }, t), ...e), sw = (key, def, nm) => h("input", { type: "checkbox", class: "switch", "aria-label": nm, checked: p[key] === undefined ? def : p[key], onchange: e => { p[key] = e.target.checked; } });
    const wk = [["سبت", 6], ["حد", 0], ["اتنين", 1], ["تلات", 2], ["أربع", 3], ["خميس", 4], ["جمعة", 5]], cnt = wk.filter(x => p.week >> x[1] & 1).length;
    const nameEl = h("b", { class: "blk" }, p.name), sd = h("input", { class: "input kdate", type: "date", value: p.start, min: edit ? null : P.today(), "aria-label": "بداية الختمة", onchange: e => { if (e.target.value) { p.start = e.target.value; live(); } } });
    live();
    return h("div", { style: { "--primary": col } },
      card(h("div", { class: "row center-y gap tap", onclick: () => promptBox("اسم الختمة", p.name, false, v => { if (v) { p.name = v.slice(0, 40); App.refresh(); } }) }, h("span", { style: { color: col, display: "flex" } }, icon("bookmark", 26)), h("div", { class: "flex" }, h("small", { class: "t3" }, "اسم الختمة"), nameEl), icon("note", 18)), h("div", { class: "row kcol" }, Khatma.COLORS.map((c, i) => h("button", { style: { background: c }, "aria-label": "لون " + num(i + 1), onclick: () => { p.c = i; App.refresh(); } }, p.c === i ? icon("done", 18) : null)))),
      section("تقسيم الورد"), h("div", { class: "chips center" }, [1, 4, 0].map(u => chip(Khatma.BY[u], ru() === u, () => { if (ru() !== u) setUnit(u); }))), ru() === 1 ? h("div", { class: "chips center" }, [1, 2, 3].map(u => chip(u === 3 ? "ربع حزب" : Khatma.U1[u], p.u === u, () => setUnit(u)))) : null,
      card(h("b", { class: "blk" }, "نطاق الختمة"), dual, h("div", { class: "row center-y gap" }, fromT, h("small", { class: "t2" }, "إلى"), toT)),
      card(line("المدة", st(daysT, d => setDays(days() + d))), line("كمية الورد في اليوم", st(amtT, amtStep)), h("div", { class: "t3 small" }, "غيّر المدة نحسب لك الورد، أو غيّر الورد نحسب لك المدة.")),
      card(h("div", { class: "row" }, h("b", { class: "flex" }, "أيام القراءة"), h("small", { class: "t2" }, p.week === 127 ? "كل يوم" : Khatma.count(cnt, "يوم", "يومين", "أيام", "يوم") + " في الأسبوع")), h("div", { class: "kweek" }, wk.map(([n, d]) => h("button", { class: p.week >> d & 1 ? "on" : "", "aria-pressed": !!(p.week >> d & 1) + "", "aria-label": DAYS[d], onclick: () => { const w = p.week ^ (1 << d); if (!w) return toast("لازم يوم واحد على الأقل"); p.week = w; App.refresh(); } }, n))), line("بداية الختمة", sd)),
      card(line("وقت التذكير", h("button", { class: "kpick", onclick: () => pickTime(p.remt, m => { p.remt = m; p.rem = true; App.refresh(); }) }, Occ.fmt(p.remt)), sw("rem", true, "التذكير")), line("أول ما أخلص ابدأ من جديد", sw("rep", false, "ابدأ من جديد بعد الختم"))),
      titled("calendar", "شكل الختمة", null, sum),
      h("div", { class: "pad" }, h("button", { class: "btn pri wide", onclick: () => {
        if (!edit) { if (Khatma.plans().length >= Khatma.MAX) return toast("عندك " + num(Khatma.MAX) + " ختمات، امسح واحدة خلصت الأول"); p.pos = p.f; } else { if (p.pos < p.f || p.pos > p.e) p.pos = p.f; if (p.pos < p.e) delete p.done; }
        Khatma.save(p); P.put("kh_cur", p.id); if (p.rem !== false) Adhan.askPermission(); Adhan.schedule(); toast(edit ? "اتحفظ" : "ربنا يعينك ويتقبل منك"); App.pop();
      } }, edit ? "احفظ التعديل" : "ابدأ الختمة")));
  }, { keepScroll: true });
}

function KhatmaPlan(id) {
  return screen("جدول الختمة", () => {
    const p = Khatma.plans().find(x => x.id === id); if (!p) return empty("الختمة اتمسحت");
    const col = Khatma.col(p), t = Khatma.today(), d = Khatma.day(p), row = (day, f, to, tag, am, done) => { const [, m, x] = Khatma.ymd(day); return h("div", { class: "krow" }, h("div", { class: "kd" }, h("b", { style: tag ? { color: col } : null }, tag || DAYS[KCore.dow(day)]), h("small", { class: "t3" }, num(x) + " " + GMONTHS[m - 1])), h("div", { class: "flex" }, h("div", null, Khatma.span(f, to)), h("small", { class: "t3" }, am + " • " + Khatma.pagesSpan(f, to))), done ? h("span", { style: { color: col } }, icon("done", 18)) : null); };
    const next = KCore.plan(Khatma.core(p), t, d.from, 400), past = Object.keys(p.log || {}).filter(x => KCore.epoch(x) < t && p.log[x][1] > p.log[x][0]).sort().reverse();
    return h("div", null, section("الأيام الجاية"), card(next.length ? next.map(x => row(x[0], x[1], x[2], x[0] === t ? "النهارده" : null, Khatma.amount(x[3], x[4]), x[0] === t && d.done)) : body("الختمة خلصت، تقبّل الله.")), past.length ? [section("اللي قريته"), card(past.map(x => row(KCore.epoch(x), p.log[x][0], p.log[x][1], null, p.log[x][2] ? "الورد كامل" : "جزء من الورد", p.log[x][2] === 1)))] : null);
  });
}
