"use strict";
/* المكتبة الإسلامية: الحديث، كتب التراث، الفقه (بلوغ المرام وسبل السلام)، القصص، التاريخ، المساعد */
function LibraryHome() {
  return screen("المكتبة الإسلامية", () => h("div", null, tabHeader("المكتبة الإسلامية", "الحديث والفقه والقصص والتاريخ وكتب التراث"),
    h("div", { class: "search-box ask", onclick: go(AssistantScreen) }, icon("search", 20), h("span", null, "اسأل المساعد: ابحث في كل المكتبة…")),
    h("div", { class: "pat tap row center-y gap", onclick: go(BooksHome) }, icon("book", 30), h("div", { class: "flex" }, h("b", { style: { fontSize: "1.15em" } }, "كتب التراث"), h("div", { class: "pat-s small" }, num(28) + " كتاب كامل: تفسير السعدي، سيرة ابن هشام، الأدب المفرد، فتاوى ابن باز، صيد الخاطر…")), icon("next", 18)),
    item("layers", "المكتبة الموسوعية", "أمهات الكتب والموسوعات بمجلداتها، بتتفتح وقت ما تحب", go(XBooksHome)), UserBooks.card(),
    section("العلم الشرعي"), grid3(tile("quote", "الحديث الشريف", go(HadithHome)), tile("scale", "مقتطفات فقهية", go(FiqhHome)), tile("star8", "أسماء الله الحسنى", go(NamesScreen)), tile("mosque", "الشرح المصوّر", go(GuidesHome))),
    section("القصص والتاريخ"), grid3(tile("user", "قصص الأنبياء", go(() => StoriesHome(0))), tile("star", "قصص الصالحين", go(() => StoriesHome(1))), tile("clock", "التاريخ الإسلامي", go(HistoryScreen)))));
}

// ---------- الحديث ----------
const HadithLib = {
  meta: null, cols: {}, chs: {},
  async loadMeta() { if (!this.meta) this.meta = await load("hadith/meta.json"); return this.meta; },
  col(id) { return this.meta.collections.find(c => c.id === id); },
  async load(id) {
    if (this.cols[id]) return this.cols[id];
    const [t, ch] = await Promise.all([load("hadith/c" + id + ".txt", "text"), load("hadith/ch" + id + ".txt", "text").catch(() => "")]);
    const rows = []; for (const l of t.split("\n")) { if (!l) continue; const f = l.split("\t"); rows.push({ b: +f[0], c: f[1] === "" ? -1 : +f[1], n: f[2], g: +f[3] || 0, k: +f[4] || 0, t: f.slice(5).join("\t").replace(/\\n/g, "\n") }); }
    this.chs[id] = ch.split("\n");
    return (this.cols[id] = rows);
  },
  grade(h) { return this.meta.grades[h.g] || ""; },
  favs() { return P.get("h_favs", []); },
  isFav(id, n) { return this.favs().some(f => f[0] === id && f[1] === n); },
  toggleFav(id, n, t) { let f = this.favs(); if (this.isFav(id, n)) f = f.filter(x => !(x[0] === id && x[1] === n)); else f.unshift([id, n, t.slice(0, 400)]); P.put("h_favs", f); },
};
// ---------- كتب التراث ----------
// نصوص الكتب مرقّمة آليًا وفيها علامات فهرسة مالهاش معنى للقارئ: بتتشال وقت العرض بس، والملفات نفسها زي ما هي
const BookFix = {
  lvl: /^(subul|hidaya|kafi|umdat_fiqh|itqan|burhan|majmu_fatawa)/,
  head(s, k) {
    const bk = String(k || "").replace(/^x_/, "");
    let t = String(s || "").replace(/^\s*(?:CHECK|AUTO)(?=\s|$)[\s*]*/, " ").replace(/(?:PARATEXT|EDITOR)\s*\|?[\s=]*/g, " ").replace(/Page\w*\d\w*/g, " ").replace(/<\/?[a-z][^>]*>?/gi, " ").replace(/@[A-Z]+@\d*/g, " ");
    t = t.replace(/!?\s*8\s*</g, " ").replace(/\{[^{}]*(?:\}|$)/g, q => q.replace(/\s*\*\s*/g, " \u06DD ")).replace(/%\s*%/g, " … ").replace(/\\\s*\d*\s*\\?/g, " ").replace(/[\^@~|%#_=<>+&]+/g, " ").replace(/^\s*l(?=\d)|(^|\s)[a-z]{1,2}(?=[ء-ي])/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/^(?:[*\-–]\s*)+/, "").replace(/[\s*]+$/, "").trim();
    let m = t.match(/^\[(\d+)\.(\d+)(?:\s*-\s*(\d+))?\]$/);
    if (m && +m[1] >= 1 && +m[1] <= 114 && Q.surahs) return Q.plain(+m[1] - 1) + ": " + m[2] + (m[3] ? "–" + m[3] : "");
    m = t.match(/^\[\s*ص\s*:\s*(\d+)\s*\]$/); if (m) return "صفحة " + m[1];
    if (/^tahrir/.test(bk)) {
      m = t.match(/^\d?\s*\(?\s*(\d+(?:\s*[،,\-\s]\s*\d+)*)\s*\)\s*(.*)$/);
      if (m && /[ء-ي]/.test(m[2])) {
        const n = m[1].split(/[^\d]+/).filter(Boolean), x = m[2].replace(/\)\s*\d$/, "").replace(/^[\s{]+/, "").replace(/[\s}.]+$/, "").replace(/\s*\*\s*/g, " \u06DD ");
        return (n.length > 1 ? "الآيات " : "الآية ") + n.join(n.length === 2 && +n[1] > +n[0] + 1 ? "–" : "، ") + ": " + x;
      }
    }
    for (let p; p !== t;) { p = t;
      t = t.replace(/^\d\s*\(\s*(.*?)\s*\)\s*\d$/, "$1").replace(/^\d\s*(?=\()/, "").replace(/^\d\s+(?=[{\[])/, "");
      m = t.match(/^\(\s*(.*?)\s*\)$/) || t.match(/^\[\s*(.*?)\s*\]$/) || t.match(/^\{\s*(.*?)\s*\}$/); if (m && !/[(){}\[\]]/.test(m[1])) t = m[1];
      if (/^\(\s*\(/.test(t) && /\)\s*\)$/.test(t)) t = t.replace(/^\(\s*/, "").replace(/\s*\)$/, "");
      const o = (t.match(/[({\[]/g) || []).length, c = (t.match(/[)}\]]/g) || []).length;
      if (o === c + 1 && /^[({\[]/.test(t)) t = t.slice(1); else if (c === o + 1 && /[)}\]]$/.test(t)) t = t.slice(0, -1);
      if (this.lvl.test(bk)) { m = t.match(/^(\d)\s+(?=[ء-ي(])/); if (m) t = t.slice(m[0].length).replace(new RegExp("\\s" + m[1] + "$"), ""); }
      t = t.trim(); }
    if (/^sahih_adab/.test(bk)) t = t.replace(/^(\d+)\/\d+\s*-?\s*/, "$1 - ");
    t = t.replace(/^\(\s*(\d+)\s*\)\s*/, "$1 - ").replace(/^(\d+)\s*\)\s*/, "$1 - ").replace(/^\(\s*(\d+)\s*[-–]?\s+(?=[ء-ي])/, "$1 ").replace(/\s\*\s/g, " ").replace(/^[\s\-–:.،]+(?=[ء-ي])/, "").trim();
    if ((t.match(/\{/g) || []).length !== (t.match(/\}/g) || []).length && !/^\{?[^{}]*$/.test(t) && !/\{[^{}]*$/.test(t)) t = t.replace(/\s*[{}]\s*/g, " ").trim();
    if ((t.match(/\)/g) || []).length > (t.match(/\(/g) || []).length) t = t.replace(/\s*\)$/, "");
    return /[ء-ي\d]/.test(t) ? t : "";
  },
  line(s) {
    if (!/[A-Za-z&%~|^@#\\<>+!_]/.test(s)) return s;
    return s.replace(/Page\w*\d\w*/g, " ").replace(/@[A-Z]+@\d*/g, " ").replace(/\bRWY\$/g, " ").replace(/&nbsp[;؛]?/g, " ").replace(/&(?:gt|lt)[;؛]?/g, " ")
      .replace(/\/\*.*?(?:\*\/|$)/g, " ").replace(/(?:body|h\d|a:\w+|div[#.]?\w*|p|td|span)\s*\{[^}]*(?:\}|$)/g, " ").replace(/<\/?[a-z][^>]*>/gi, " ")
      .replace(/(?:\+\s*){2,}/g, " ").replace(/!\s*8\s*</g, " ").replace(/~~/g, "").replace(/&\s*\d+(?=\s)/g, " ").replace(/%~%|%\s*%/g, " … ").replace(/^\s*[sS]\d+(?=\s*<)/, " ")
      .replace(/!\[\]\([^)]*\)|\[!\[.*?\)\]\([^)]*\)/g, " ").replace(/(^|\s)\\\s*(\d+)\s*\\(?=\s|$)/g, "$1($2) ").replace(/(^|\s)\\\s*[ء-ي]\s*\\/g, "$1").replace(/\\/g, "/").replace(/[#|\^@%&~<>]+/g, " ").replace(/^\s*[+*]\s+/, "").replace(/[ \t]+/g, " ").replace(/^\s*…\s*/, "").trim();
  },
  short(t, n) { if (t.length <= n) return t; const c = t.slice(0, n), i = c.lastIndexOf(" "); return (i > n * 0.6 ? c.slice(0, i) : c).replace(/[\s،:؛.({\[\-]+$/, "") + "…"; },
  /** عناوين الفهرس: لو العنوان علامة فاضية بناخد أول كلام بعده */
  heads(hs, lines, k) {
    return hs.map(([at, raw]) => {
      let t = this.head(raw, k);
      if (!t && lines) for (let i = at + 1; i < Math.min(lines.length, at + 6) && !t; i++) t = this.head(lines[i].replace(/^#+ /, ""), k);
      return [at, this.short(t || "فصل", 140), t || "فصل"];
    });
  },
};
const Books = {
  idx: null, heads: null, text: {},
  async load() { if (!this.idx) { const [i, hd, xb] = await Promise.all([load("books/index.json"), load("books/heads.tsv", "text"), load("xbooks.json").catch(() => ({ books: [] })), Q.load().catch(() => null)]); this.idx = i.slice(); this.xb = xb.books || [];
    for (const w of this.xb) w.vols.forEach((v, n) => this.idx.push({ k: "x_" + v[0].replace(".txt.gz", ""), t: w.vols.length > 1 ? w.t + " — المجلد " + num(n + 1) : w.t, a: w.a, d: w.d, c: w.c, e: w.e, src: w.src, x: v[0], s: "من المكتبة الموسوعية" })); this.heads = {}; for (const l of hd.split("\n")) { const f = l.split("\t"); if (f.length < 3) continue; (this.heads[f[0]] = this.heads[f[0]] || []).push([+f[1], f[2]]); } for (const k in this.heads) this.heads[k] = BookFix.heads(this.heads[k], null, k); } return this; },
  async lines(k) {
    if (this.text[k]) return this.text[k];
    if (k.startsWith("u_")) return UserBooks.lines(k);
    if (k.startsWith("x_")) {
      // مجلدات المكتبة الموسوعية: ملف مضغوط بيتفك في المتصفح، والفهرس من عناوينه
      const b = this.idx.find(x => x.k === k), r = await fetch(DATA + "xbooks/" + b.x);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const txt = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).text();
      const ls = txt.split("\n"), hs = [];
      ls.forEach((l, i) => { if (l.startsWith("## ") || l.startsWith("### ")) hs.push([i, l.replace(/^#+ /, "")]); });
      if (!hs.length || hs[0][0] > 0) hs.unshift([0, b.t]);
      this.heads[k] = BookFix.heads(hs, ls, k);
      return (this.text[k] = ls.map(l => l.startsWith("### ") ? "## " + l.slice(4) : l));
    }
    this.text[k] = (await load("books/" + k + ".txt", "text")).split("\n"); return this.text[k];
  },
};
/** تنزيل مجلدات المكتبة الموسوعية على الجهاز */
const XDl = {
  C: "jihad-data", q: [], cur: null, pct: 0, err: "", have: new Set(), on: null, url: v => new URL(DATA + "xbooks/" + v[0], location.href).href,
  async scan() { try { this.have = new Set((await (await caches.open(this.C)).keys()).map(r => new URL(r.url).pathname).filter(x => x.includes("/xbooks/")).map(x => x.split("/").pop())); } catch (e) {} return this.have; },
  add(vs) { if (!navigator.onLine) return toast("التنزيل محتاج إنترنت"); this.err = ""; for (const v of vs) if (!this.have.has(v[0]) && v !== this.cur && !this.q.includes(v)) this.q.push(v); this.run(); }, tick() { this.on && this.on(); },
  async run() { if (this.cur) return; while (this.q.length) { const v = this.cur = this.q.shift(); this.pct = 0; this.tick(); try { const r = await fetch(this.url(v)); if (!r.ok) throw 0; const rd = r.body && r.body.getReader ? r.body.getReader() : null, ps = []; let n = 0, last = 0; if (rd) for (;;) { const { done, value } = await rd.read(); if (done) break; ps.push(value); n += value.length; const k = Math.min(99, Math.round(100 * n / v[3])); if (k - last > 7) { last = this.pct = k; this.tick(); } } else ps.push(await r.arrayBuffer()); await (await caches.open(this.C)).put(this.url(v), new Response(new Blob(ps), { headers: { "content-type": "application/gzip" } })); this.have.add(v[0]); } catch (e) { this.err = "التنزيل وقف. اتأكد من النت والمساحة وجرّب تاني."; this.q = []; } this.cur = null; } this.tick(); },
  async del(w) { const c = await caches.open(this.C); for (const v of w.vols) { await c.delete(this.url(v)); this.have.delete(v[0]); } this.tick(); },
};
function XBooksHome() {
  let cat = "", open = ""; const mb = n => arDigits(n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " ك.ب" : (n / 1048576).toFixed(1) + " م.ب"), sum = l => l.reduce((a, v) => a + v[3], 0);
  const s = screen("المكتبة الموسوعية", () => lazy(() => Promise.all([Books.load(), XDl.scan()]), () => {
    const ws = Books.xb, cats = [...new Set(ws.map(w => w.c))], all = ws.flatMap(w => w.vols), got = all.filter(v => XDl.have.has(v[0])), hv = w => w.vols.filter(v => XDl.have.has(v[0])).length, set = c => () => { cat = c; App.refresh(); }, L = ws.filter(w => !cat || (cat === "*" ? hv(w) : w.c === cat));
    return h("div", null, h("div", { class: "pat" }, h("b", { class: "pat-t blk" }, "المكتبة الموسوعية"), h("div", { class: "pat-s small" }, num(ws.length) + " كتاب من أمهات الكتب في " + num(all.length) + " مجلد. نزّل اللي تحبه، وبعد كده يتقري ويتدور فيه من غير إنترنت مع باقي كتب المكتبة"), h("b", { class: "pat-n blk" }, "متنزّل عندك " + num(got.length) + " مجلد • " + mb(got.length ? sum(got) : 0).replace("١ ك.ب", got.length ? "١ ك.ب" : "٠ ك.ب"))),
      XDl.cur ? card(h("b", { class: "acc small" }, "بينزّل: " + ((ws.find(w => w.vols.includes(XDl.cur)) || {}).t || "") + " • " + num(XDl.pct) + "٪" + (XDl.q.length ? " • وفاضل " + num(XDl.q.length) + " مجلد" : "")), bar(XDl.pct / 100)) : XDl.err ? card(h("b", { class: "small", style: { color: "#D0453A" } }, XDl.err)) : null,
      h("div", { class: "chips scroll padx" }, chip("الكل", !cat, set("")), chip("اللي نزّلته", cat === "*", set("*")), cats.map(c => chip(c, cat === c, set(c)))),
      L.map(w => { const n = hv(w), many = w.vols.length > 1, op = open === w.k; return h("div", { class: "card" }, h("div", { class: "row center-y tap", onclick: () => { open = op ? "" : w.k; App.refresh(); } }, h("span", { class: "badge-ic" + (n === w.vols.length ? " ok" : "") }, icon("book", 22)), h("div", { class: "flex" }, h("b", { class: "blk" }, w.t), h("div", { class: "t2 small" }, w.a + (w.d ? " • ت " + num(w.d) + " هـ" : "")), h("div", { class: "small " + (n ? "acc b" : "t3") }, (many ? num(w.vols.length) + " مجلد • " : "") + mb(sum(w.vols)) + (!n ? "" : n === w.vols.length ? " • متنزّل كله" : " • متنزّل " + num(n) + " من " + num(w.vols.length)))), h("span", { class: "t3" }, icon(op ? "minus" : "plus", 18))),
        op ? [h("div", { class: "row gap", style: { margin: "10px 0 4px" } }, n < w.vols.length ? btn(n ? "نزّل الباقي" : "نزّل الكتاب كله", true, () => XDl.add(w.vols)) : null, n ? btn("امسحه من الجهاز", false, () => confirmBox("مسح الكتاب", "هيتمسح «" + w.t + "» من الجهاز، وتقدر تنزّله تاني بعدين.", "امسح", () => XDl.del(w))) : null),
          w.vols.map((v, k) => { const g = XDl.have.has(v[0]), busy = v === XDl.cur || XDl.q.includes(v); return h("div", { class: "row center-y tap xvol" }, h("div", { class: "flex", onclick: go(() => BookIndex("x_" + v[0].replace(".txt.gz", ""))) }, h("b", { class: "blk small" }, (many ? "المجلد " + num(k + 1) : "الكتاب كامل") + " • " + mb(v[3])), h("div", { class: "t3 small one" }, v[1])), g ? h("b", { class: "acc small", onclick: go(() => BookIndex("x_" + v[0].replace(".txt.gz", ""))) }, "اقرأ") : h("button", { class: "lnk small", onclick: () => busy || XDl.add([v]) }, busy ? (v === XDl.cur ? num(XDl.pct) + "٪" : "مستني") : "نزّل")); })] : null); }),
      L.length ? null : empty(cat === "*" ? "لسه منزّلتش أي كتاب من المكتبة الموسوعية" : "مفيش كتب هنا"));
  }), { keepScroll: true, onShow() { XDl.on = () => App.top() === s && App.refresh(); }, onHide() { XDl.on = null; } }); return s;
}
// ---------- الفقه: بلوغ المرام مع سبل السلام ----------
const Fiqh = {
  books: null, all: null, subul: null,
  async load() {
    if (this.books) return this;
    const t = await load("fiqh/bulugh.txt", "text"); const bs = [], hs = []; let cb = null, cc = null;
    for (const l of t.split("\n")) { if (l.length < 2) continue; const f = l.split("\t");
      if (l[0] === "B") { cb = { name: f[1], ch: [], count: 0 }; bs.push(cb); cc = null; }
      else if (l[0] === "C" && cb) { cc = { name: f[1].trim() || cb.name, h: [] }; cb.ch.push(cc); }
      else if (l[0] === "H" && cc && f.length >= 6) { const x = { n: f[1], extra: f[2] === "1", off: +f[3], len: +f[4], t: f.slice(5).join("\t").replace(/\\n/g, "\n"), b: bs.length - 1, c: cb.ch.length - 1, i: hs.length }; cc.h.push(x); cb.count++; hs.push(x); } }
    this.books = bs; this.all = hs; return this;
  },
  async sharh(x) { if (!x.len) return ""; if (!this.subul) this.subul = new Uint8Array(await load("fiqh/subul.txt", "buf")); return new TextDecoder().decode(this.subul.subarray(x.off, x.off + x.len)); },
};
// ---------- المساعد (بحث محلي في كل المحتوى) ----------
const Assist = {
  STOP: new Set("ما ماذا ماهو ماهي هل كيف متي اين من هو هي هم على علي في عن الي ان انه اني ايه ايش ازاي ليه امتي فين مين عايز عاوز اعرف اريد قولي قوللي قل لي ممكن يعني اللي الذي التي ذلك هذا هذه دي ده دا كل كان يكون لو اذا ثم او ام لا لم لن قد يا انا انت احنا نحن بتاع عند عندي مع بعد قبل غير بين كم هناك فيه منه له لها به بها وما وهل لماذا لما سؤال سوال اسال هات هاتلي وريني اشرح اشرحلي احكيلي كلمني حدثني ورد وردت جاء قال تعالي سيدنا سيدي ربنا الله اقول نقول اقوله بيقول اعمل اعمله نعمل بيحصل قولوا".split(" ")),
  WEAK: new Set("حكم فضل فضايل معني كيفيه طريقه صفه شروط انواع اركان ثواب اجر اهميه سبب اسباب دعاء ادعيه اذكار ذكر حديث احاديث ايه ايات اسلام اسلامي اسلاميه انسان مسلم ناس يوم اعمل افضل احسن قصه سيره تفسير سوره".split(" ")),
  SYN: { "بلاء": ["ابتلاء", "مصيبه", "ابتلي"], "بلا": ["ابتلا", "مصيبه", "ابتلي"], "ابتلا": ["بلا", "مصيبه"], "والدين": ["والدي", "ابوي", "امك"], "زعل": ["غضب"], "زعلان": ["حزن", "كرب"], "مهموم": ["هم", "كرب", "حزن"], "حزين": ["حزن", "كرب"], "متضايق": ["ضيق", "كرب"], "مخنوق": ["ضيق", "كرب"], "خايف": ["خوف", "خاف"], "اتوضا": ["وضو", "توضا"], "اصلي": ["صلا", "صلاه"], "عصبيه": ["غضب"], "حزن": ["هم", "كرب"], "قلق": ["هم", "كرب"], "هموم": ["هم", "كرب"], "رزق": ["رزق", "يرزق"], "نميمه": ["نمام", "غيبه"], "كذب": ["كذب", "صدق"], "جيران": ["جار"], "جار": ["جار"], "صدقه": ["صدق", "انفق", "ينفق"], "توبه": ["تاب", "توب"], "نوم": ["نوم", "ينام", "مضجع"], "سفر": ["سفر", "مسافر"], "صيام": ["صوم", "صام"], "زواج": ["نكاح", "تزوج"], "جواز": ["نكاح", "تزوج"], "طلاق": ["طلق"], "فلوس": ["مال"], "شكر": ["شكر", "شاكر"], "صبر": ["صابر"], "استخاره": ["استخار"], "وضوء": ["توضا"], "وضو": ["توضا"], "كبر": ["متكبر"], "حسد": ["حاسد", "تحاسد"], "موت": ["موت", "ميت"], "مريض": ["مرض", "عياده"], "شفاء": ["شفا", "اشف"], "شفا": ["اشف"] },
  terms(q) {
    const w = Q.norm(q).replace(/[^\u0621-\u064Aa-z0-9 ]+/gi, " ").split(" ").filter(x => x.length > 1), out = [], seen = new Set();
    for (const x of w) {
      if (this.STOP.has(x)) continue;
      let s = x;
      if (s.length > 4 && /^(وال|فال|بال|كال|ولل)/.test(s)) s = s.slice(3); else if (s.length > 3 && /^(ال|لل)/.test(s)) s = s.slice(2);
      if (this.STOP.has(s) || seen.has(s)) continue; seen.add(s);
      if (s === "بلا") { out.push({ w: x, s: "البلا", g: 1, re: this.re(["البلا", "ابتلا", "مصيبه", "ابتلي"]) }); continue; }
      out.push({ w: x, s, g: this.WEAK.has(s) || this.WEAK.has(x) ? 0.25 : 1, re: this.re([s].concat(this.SYN[s] || [])) });
    }
    return { words: w, terms: out };
  },
  /** الكلمة بكل زوايدها الشائعة: «الصبر، بصبره، والصبر» */
  re(list) { return new RegExp("(?:^|[^\\u0621-\\u064A])(?:[وفبكلس]{0,2}(?:ال)?|لل)(" + list.join("|") + ")(?:ه|ها|هم|هن|ك|كم|نا|ي|ا|ان|ين|ون|وا|ات|تم|ت|ته|تها|تك|يه|كما|هما)?(?![\\u0621-\\u064A])"); },
  docs: null,
  async index() {
    if (this.docs) return this.docs;
    const d = [], add = (k, t, s, x, go) => d.push({ k, t, s, n: Q.norm(x), go });
    await Q.load(); const qs = await Q.loadSearch();
    for (let a = 0; a < qs.length; a++) if (qs[a]) d.push({ k: "آية", a, n: qs[a] });
    (await load("adhkar.json")).forEach((cat, ci) => { add("أذكار", cat.n, num(cat.i.length) + " ذكر", cat.n, () => App.push(AdhkarReader(ci))); cat.i.forEach(x => add("ذكر", x.t, cat.n + (x.r ? " • " + x.r : ""), cat.n + " " + x.t, () => App.push(AdhkarReader(ci)))); });
    await Daily.hadith();
    Daily.nawawi.forEach((t, i) => add("حديث", t, "الأربعون النووية، الحديث " + num(i + 1), t));
    Daily.riyad.forEach((t, i) => { const b = Daily.riyadBooks[Daily.riyadBook[i]]; add("حديث", t, "رياض الصالحين", (b || "") + " " + t); });
    await Fiqh.load(); for (const x of Fiqh.all) add("أحكام", x.t, "بلوغ المرام (" + num(x.n) + ")", Fiqh.books[x.b].ch[x.c].name + " " + x.t);
    const st = await storiesLoad(); ["prophets", "righteous"].forEach((k, ki) => st[k].forEach((o, i) => add("قصة", o.n, o.i, o.n + " " + o.i, () => App.push(StoryScreen(ki, i)))));
    AD.histEv.forEach(e => add("تاريخ", e[2] || e[0], e[1] + " • " + e[3], (e[2] || e[0]) + " " + e[3], () => App.push(HistoryScreen())));
    AD.names.forEach(x => add("اسم", x[0], x[1], x[0], () => App.push(NamesScreen())));
    AD.guides.forEach((g, gi) => g.st.forEach((s, si) => add("شرح", g.n + ": " + s[0], s[2], g.n + " " + s[0] + " " + s[1], () => { P.put("gd_" + gi, si); App.push(GuideScreen(gi)); })));
    await Books.load(); for (const b of Books.idx) for (const [i, hd] of (Books.heads[b.k] || []).entries()) add("كتاب", hd[1], b.t, hd[1], () => App.push(BookReader(b.k, i)));
    return (this.docs = d);
  },
  item(d) { return d.k === "آية" ? { k: "آية", t: Q.ayahText(d.a), s: Q.ref(d.a), go: () => App.push(QuranReader(Q.pageOfAyah(d.a), d.a)) } : { k: d.k, t: d.t, s: d.s, go: d.go }; },
  /** الأقرب للسؤال: الكلمة النادرة أهم، وكلمات زي «فضل» و«حكم» وزنها قليل */
  async near(terms, cap) {
    if (!terms.length) return [];
    const docs = await this.index(), hit = terms.map(t => { const r = new Uint8Array(docs.length); let df = 0; for (let i = 0; i < docs.length; i++) { const m = t.re.exec(docs[i].n); if (m) { r[i] = m[1] === t.s ? 2 : 1; df++; } } t.v = df ? Math.log(1 + docs.length / df) * t.g : 0; return r; });
    const sum = terms.reduce((a, t) => a + t.v, 0), top = Math.max(...terms.map(t => t.v)); if (!sum) return [];
    const res = [];
    for (let i = 0; i < docs.length; i++) {
      let v = 0, main = false, n = 0;
      for (let j = 0; j < terms.length; j++) if (hit[j][i]) { v += terms[j].v * (hit[j][i] === 2 ? 1 : 0.7); n++; if (terms[j].v === top) main = true; }
      if (!n || v < sum * (main ? 0.4 : 0.55)) continue;
      if (n === terms.length) v *= 1.35;
      if (docs[i].k === "آية") v *= 0.85;
      const len = docs[i].n.length; v *= 1 / (1 + Math.max(0, len - 250) / 2500);
      if (len < 25 && docs[i].k !== "آية") v *= 0.8;
      res.push([v, i]);
    }
    res.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    const per = {}, out = [];
    for (const [v, i] of res) { const k = docs[i].k; per[k] = (per[k] || 0) + 1; if (per[k] > (k === "كتاب" ? 6 : 8)) continue; const it = this.item(docs[i]); it.v = v; it.a = docs[i].a; out.push(it); if (out.length >= cap) break; }
    return out;
  },
  async search(q) {
    const { words, terms } = this.terms(q), n = words.join(" "); if (n.length < 2) return [];
    const has = s => { const x = Q.norm(s); return words.every(w => x.includes(w)); };
    const out = [];
    await Q.load(); const qs = await Q.loadSearch();
    let c = 0; for (let a = 0; a < qs.length && c < 12; a++) if (words.every(w => qs[a].includes(w))) { out.push({ k: "آية", a, t: Q.ayahText(a), s: Q.ref(a), go: () => App.push(QuranReader(Q.pageOfAyah(a), a)) }); c++; }
    for (const [i, s] of Q.surahs.entries()) if (Q.norm(s[0]).includes(n)) out.unshift({ k: "سورة", t: "سورة " + Q.plain(i), s: num(s[2]) + " آية", go: () => App.push(QuranReader(Q.firstPageOfSurah(i))) });
    const ad = await load("adhkar.json"); c = 0;
    ad.forEach((cat, ci) => { if (has(cat.n)) out.push({ k: "أذكار", t: cat.n, s: num(cat.i.length) + " ذكر", go: () => App.push(AdhkarReader(ci)) }); cat.i.forEach(x => { if (c < 10 && has(x.t)) { out.push({ k: "ذكر", t: x.t, s: cat.n + (x.r ? " • " + x.r : ""), go: () => App.push(AdhkarReader(ci)) }); c++; } }); });
    await Daily.hadith(); c = 0;
    Daily.nawawi.forEach((t, i) => { if (c < 8 && has(t)) { out.push({ k: "حديث", t, s: "الأربعون النووية، الحديث " + num(i + 1) }); c++; } });
    Daily.riyad.forEach(t => { if (c < 16 && has(t)) { out.push({ k: "حديث", t, s: "رياض الصالحين" }); c++; } });
    await Fiqh.load(); c = 0; for (const x of Fiqh.all) if (c < 8 && has(x.t)) { out.push({ k: "أحكام", t: x.t, s: "بلوغ المرام (" + num(x.n) + ")" }); c++; }
    const st = await storiesLoad(); ["prophets", "righteous"].forEach((k, ki) => st[k].forEach((o, i) => { if (has(o.n) || has(o.i)) out.push({ k: "قصة", t: o.n, s: o.i, go: () => App.push(StoryScreen(ki, i)) }); }));
    AD.histEv.forEach(e => { if (has(e[2] + " " + e[3])) out.push({ k: "تاريخ", t: e[2] || e[0], s: e[1] + " • " + e[3], go: () => App.push(HistoryScreen()) }); });
    AD.names.forEach((x, i) => { if (has(x[0])) out.push({ k: "اسم", t: x[0], s: x[1], go: () => App.push(NamesScreen()) }); });
    AD.guides.forEach((g, gi) => g.st.forEach((s, si) => { if (has(s[0] + " " + s[1])) out.push({ k: "شرح", t: g.n + ": " + s[0], s: s[2], go: () => { P.put("gd_" + gi, si); App.push(GuideScreen(gi)); } }); }));
    await Books.load(); for (const b of Books.idx) for (const [i, hd] of (Books.heads[b.k] || []).entries()) if (has(hd[1])) out.push({ k: "كتاب", t: hd[1], s: b.t, go: () => App.push(BookReader(b.k, i)) });
    // السؤال الكامل نادرًا ما كلماته كلها تيجي في نص واحد: بنكمّل بأقرب النصوص لمعناه
    const strict = out.slice(0, 120), texts = strict.filter(r => /^(آية|ذكر|حديث|أحكام)$/.test(r.k)).length;
    const near = texts < 12 || terms.length !== words.length ? await this.near(terms, 24) : [];
    const seen = new Set(strict.map(r => r.k + r.t + r.s)), extra = near.filter(r => !seen.has(r.k + r.t + r.s));
    const all = strict.concat(extra);
    all.best = near.length ? near.filter(r => r.k !== "أذكار" && r.k !== "كتاب").concat(strict) : strict;
    return all;
  },
};
