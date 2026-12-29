"use strict";
/* جهاد — نسخة الويب: الفقه والقصص والتاريخ والشرح المصوّر وحلقات الكارتون، زي التطبيق */

// ---------- الفقه: بلوغ المرام مع سبل السلام ----------
const FQ_IC = ["drop", "mosque", "heart", "coins", "moon", "kaaba", "scale", "heart", "scale", "shield", "shield", "shield", "list", "check", "scale", "heart", "star8"], FQ_B = "بلوغ المرام من أدلة الأحكام، للحافظ ابن حجر العسقلاني (ت ٨٥٢ هـ)، تحقيق سمير الزهيري، دار الفلق", FQ_S = "سبل السلام شرح بلوغ المرام، لمحمد بن إسماعيل الأمير الصنعاني (ت ١١٨٢ هـ)، تحقيق محمد عبد العزيز الخولي، دار إحياء التراث العربي، بيروت";
const fqCh = x => Fiqh.books[x.b].ch[x.c].name, fqToday = () => { const A = Fiqh.all, s = Number(BigInt(Math.floor(Date.now() / 864e5)) * 2654435761n % BigInt(A.length)); for (let i = 0; i < A.length; i++) { const x = A[(s + i) % A.length]; if (x.len > 0 && x.t.length > 90 && x.t.includes("«")) return x; } return A[s]; };
function fiqhCard(x, ch) {
  const sub = ch ? fqCh(x) : x.extra ? "زيادة في بعض النسخ" : "";
  return h("div", { class: "card tap", onclick: go(() => FiqhHadith(x.i)) }, h("div", { class: "row center-y gap" }, h("span", { class: "nbadge" }, arDigits(x.n)), h("small", { class: "t3 flex ell" }, sub), x.off >= 0 && x.len ? h("span", { class: "gold" }, icon("book", 16)) : null), h("div", { class: "naskh clamp7" }, x.t));
}
function FiqhHome() {
  return screen("مقتطفات فقهية", () => lazy(() => Fiqh.load(), F => h("div", null,
    h("div", { class: "pat" }, h("b", { class: "pat-t" }, "بلوغ المرام مع شرحه سبل السلام"), h("div", { class: "pat-s small" }, "أحاديث الأحكام الفقهية كاملة (" + num(F.all.length) + " حديث في " + num(F.books.length) + " كتابًا)، ومع كل حديث شرحه للصنعاني: معناه، وما يُستنبط منه، وأقوال العلماء فيه.")),
    section("حديث أحكام اليوم"), fiqhCard(fqToday(), true), section("كتب الفقه"),
    h("div", { class: "grid g3" }, F.books.map((b, i) => tile(FQ_IC[i % FQ_IC.length], b.name.replace("كتاب ", "") + "\n" + num(b.count) + " حديث", go(() => FiqhBook(i))))),
    card(item("search", "ابحث في الأحاديث والشرح", "كلمة أو مسألة، مثلًا: المسح على الخفين", go(() => FiqhSearch())), item("radio", "إذاعات الفتاوى والفقه", null, go(() => RadioScreen(6)))),
    titled("book", "عن الكتابين", null, h("div", { class: "t2 small" }, "المتن: " + FQ_B + "."), h("div", { class: "t2 small", style: { marginTop: "8px" } }, "الشرح: " + FQ_S + ".")),
    h("div", { class: "t3 small pad" }, "هذه نصوص الأدلة وشرح أحد العلماء لها، وليست فتوى. الشارح يذكر خلاف العلماء ويرجّح باجتهاده، وفي المسائل الخلافية أقوال أخرى معتبرة. تنزيل الحكم على حالتك يرجع لأهل العلم أو جهة الفتوى في بلدك."))), { actions: () => [h("button", { class: "hbtn", "aria-label": "بحث", onclick: go(() => FiqhSearch()) }, icon("search", 22))] });
}
function FiqhBook(bi) { const b = Fiqh.books[bi]; return screen(b.name, () => h("div", null, h("div", { class: "t2 pad" }, num(b.ch.length) + " بابًا • " + num(b.count) + " حديث"), card(b.ch.map((c, ci) => item("list", c.name, num(c.h.length) + " حديث", go(() => FiqhChapter(bi, ci))))))); }
function FiqhChapter(bi, ci) {
  const b = Fiqh.books[bi], s = screen(b.ch[ci].name, () => h("div", null, h("div", { class: "t3 small pad" }, b.name + " • اضغط على الحديث لقراءة شرحه"), b.ch[ci].h.map(x => fiqhCard(x))), { turn(d) { if (!b.ch[ci + d]) return toast(d > 0 ? "دا آخر باب" : "دا أول باب"); ci += d; setTitle(s, b.ch[ci].name); s._scroll = 0; App.render(d); document.getElementById("main").scrollTop = 0; } }); return s;
}
/** الكلام بين القوسين في الشرح هو لفظ المتن */
function sharhLine(p) { const o = []; let d = 0, st = 0; for (let i = 0; i < p.length; i++) { if (p[i] === "(") { if (d++ === 0) { o.push(p.slice(st, i)); st = i; } } else if (p[i] === ")" && d > 0 && --d === 0) { o.push(h("b", { class: "acc" }, p.slice(st, i + 1))); st = i + 1; } } o.push(p.slice(st)); return h("p", { class: "naskh bk-p" }, o); }
function FiqhHadith(i) {
  let full = false; const s = screen("حديث الأحكام", () => lazy(() => Fiqh.load(), F => {
    const x = F.all[i], src = "بلوغ المرام لابن حجر (" + arDigits(x.n) + ")";
    return h("div", null, h("div", { class: "t2 b small pad" }, F.books[x.b].name + (fqCh(x) === F.books[x.b].name ? "" : " • " + fqCh(x))), h("div", { class: "card" }, h("div", { class: "row center-y" }, h("small", { class: "acc b flex" }, "الحديث رقم " + arDigits(x.n)), h("button", { class: "hbtn", "aria-label": "نسخ", onclick: () => copy(x.t + "\n— " + src) }, icon("copy", 20)), h("button", { class: "hbtn", "aria-label": "مشاركة", onclick: () => share(x.t + "\n— " + src) }, icon("share", 20))),
      h("div", { class: "naskh sel", style: { fontSize: "1.2em" } }, x.t), x.extra ? h("div", { class: "t3 small" }, "هذا الحديث زيادة أثبتها المحقق من بعض النسخ الخطية للكتاب.") : null), section("الشرح: سبل السلام للصنعاني"),
      h("div", { class: "card sel" }, lazy(() => F.sharh(x), t => { if (!t) return h("div", null, h("div", { class: "t2" }, "لم يُعثر لهذا الحديث على موضع مستقل في نسخة سبل السلام المعتمدة هنا؛ غالبًا يكون شرحه ضمن شرح الحديث الذي قبله، أو لا يوجد في نسخة الشارح."), i > 0 ? btn("افتح الحديث السابق وشرحه", false, () => s.turn(-1)) : null); const ps = t.split("\n").filter(z => z.trim()), n = full ? ps.length : Math.min(8, ps.length); return h("div", null, ps.slice(0, n).map(sharhLine), n < ps.length ? btn("اقرأ الشرح كاملًا (" + num(ps.length - n) + " فقرة أخرى)", true, () => { full = true; App.refresh(); }) : null); })),
      swipeHint("حديث " + num(i + 1) + " من " + num(F.all.length)), h("div", { class: "t3 small pad" }, "المتن: " + FQ_B + ". الشرح: " + FQ_S + ". ليست فتوى."));
  }), { keepScroll: true, turn(d) { if (!Fiqh.all[i + d]) return toast(d > 0 ? "دا آخر حديث" : "دا أول حديث"); i += d; full = false; s._scroll = 0; App.render(d); document.getElementById("main").scrollTop = 0; } }); return s;
}
function FiqhSearch(q0) {
  let q = q0 || "", sh = false, res = null, busy = false, gen = 0;
  const run = async () => {
    const g = ++gen, w = Q.norm(q).split(" ").filter(Boolean); if (q.length < 2) { res = null; return App.refresh(); } busy = true; App.refresh(); await Fiqh.load(); await new Promise(r => setTimeout(r, 30)); if (sh) await Fiqh.sharh(Fiqh.all.find(x => x.len)); const o = [], ok = t => w.every(k => t.includes(k)); let k = 0;
    for (const x of Fiqh.all) { if (g !== gen) return; if (x.nt === undefined) x.nt = Q.norm(x.t + " " + fqCh(x)); let y = ok(x.nt); if (!y && sh) { if (x.ns === undefined) { x.ns = Q.norm(await Fiqh.sharh(x)); if (++k % 60 === 0) await new Promise(r => setTimeout(r)); } y = ok(x.ns); } if (y && o.push(x) >= 200) break; }
    if (g === gen) { busy = false; res = o; App.refresh(); }
  };
  if (q) setTimeout(run);
  return screen("البحث في الفقه", () => { const inp = h("input", { class: "input", type: "search", enterkeyhint: "search", placeholder: "مثلًا: المسح على الخفين، زكاة الفطر", value: q, onkeydown: e => { if (e.key === "Enter") { q = inp.value.trim(); inp.blur(); run(); } } }), md = (t, v) => chip(t, sh === v, () => { sh = v; q = inp.value.trim(); run(); });
    return h("div", null, h("div", { class: "row gap pad" }, inp, btn("بحث", true, () => { q = inp.value.trim(); run(); }, "search")), h("div", { class: "chips" }, md("في الأحاديث", false), md("في الأحاديث والشرح", true)), busy ? loading() : res ? [h("div", { class: "t2 small pad" }, res.length ? num(res.length) + (res.length >= 200 ? "+" : "") + " نتيجة" : "مفيش نتايج. جرّب كلمة تانية أو ابحث في الشرح كمان."), res.map(x => fiqhCard(x, true))] : null); });
}

// ---------- القصص ----------
let STORIES = null; const storiesLoad = async () => STORIES || (STORIES = await load("stories.json")), storyL = (d, k) => d[k === 0 ? "prophets" : "righteous"];
function StoriesHome(kind) {
  return screen(kind === 0 ? "قصص الأنبياء" : "قصص الصالحين", () => lazy(storiesLoad, d => { const rd = P.get("story_read", {});
    return h("div", null, h("div", { class: "t2 pad" }, kind === 0 ? "الأنبياء الخمسة والعشرون المذكورون في القرآن: قصة كل نبي كاملة من كتاب ابن كثير، ومعها آياتها من المصحف." : "قصص الأمم والصالحين كما وردت في القرآن الكريم."), storyL(d, kind).map((o, i) => card(item(kind === 0 ? "user" : "star", (rd[kind + "_" + i] ? "✓ " : "") + o.n, o.i, go(() => StoryScreen(kind, i)))))); }));
}
const ayRange = p => { const x = p.split(":"), r = x[1].split("-"); return [Q.idx(+x[0], +r[0]), Q.idx(+x[0], +(r[1] || r[0]))]; }, rangeRef = r => "سورة " + Q.plain(Q.surahOfAyah(r[0])) + " • " + (r[0] === r[1] ? "الآية " + num(Q.ayahNo(r[0])) : "الآيات " + num(Q.ayahNo(r[0])) + "–" + num(Q.ayahNo(r[1])));
function taleItem(it, fs) {
  if (it.startsWith("q:")) { const x = it.slice(2).split(":"), r = Q.range(x[0] + ":" + x[1]); if (!r) return null; let t = Q.rangeText(r[0], r[1]);
    if (x.length > 2) { const s0 = Q.ayahStarts[r[0]], e0 = Q.wordEnd(r[0]), g = x[2].split("-"), to = Math.min(e0, s0 + +g[g.length - 1]); t = "﴿" + Q.words.slice(s0 + +g[0] - 1, to).join(" ") + (to >= e0 ? " " + Q.endMark(Q.ayahNo(r[0])) : "") + "﴾"; }
    return h("div", { class: "tale-q" }, qtext(t), h("small", { class: "acc tap", onclick: () => App.push(QuranReader(Q.pageOfAyah(r[0]), r[0])) }, rangeRef(r) + "  ‹ المصحف")); }
  if (it.startsWith("h|")) { const p = it.split("|"); return h("div", { class: "tale-hd" }, h("div", { class: "naskh", style: { fontSize: fs + "px" } }, p[1]), h("small", { class: "t2" }, p[2] || "")); }
  return h("p", { class: "naskh tale-p sel", style: { fontSize: fs + "px" } }, it);
}
/** نص الكتاب: الاقتباس بين الأقواس بلون مميز */
function quoted(s) { const o = []; let q = false, st = 0; const oi = s.indexOf("«"), ci = s.indexOf("»"); if (ci >= 0 && (oi < 0 || ci < oi)) q = true; for (let i = 0; i < s.length; i++) { const c = s[i]; if (!q && (c === "«" || c === '"')) { o.push(s.slice(st, i)); st = i; q = true; } else if (q && (c === "»" || c === '"')) { o.push(h("span", { class: "deep" }, s.slice(st, i + 1))); st = i + 1; q = false; } } o.push(q ? h("span", { class: "deep" }, s.slice(st)) : s.slice(st)); return o; }
function StoryScreen(kind, idx) {
  let play = -1; const fsz = () => P.get("st_font", 17), size = n => () => { P.put("st_font", Math.max(13, Math.min(26, fsz() + n))); App.refresh(); }, fonts = () => [chip("أ+", false, size(1)), chip("أ−", false, size(-1))];
  const toggle = async (k, r) => { if (play === k) { play = -1; Player.stop(); return App.refresh(); } play = k; App.refresh(); toast("تلاوة " + AyahRec.name()); const go1 = a => { if (play !== k) return; if (a > r[1]) { play = -1; return App.refresh(); } Player.playAyahThen(a, () => go1(a + 1)); }; go1(r[0]); };
  const s = screen("", () => lazy(() => Promise.all([storiesLoad(), Q.load()]), ([d]) => {
    const L = storyL(d, kind), o = L[idx], rd = P.get("story_read", {}); rd[kind + "_" + idx] = 1; P.put("story_read", rd); setTitle(s, o.n); s._n = L.length;
    const names = kind === 0 ? ["الحكاية", "من كتاب ابن كثير", "آيات القصة"] : ["الحكاية", "آيات القصة"], hasT = !!(o.s && o.s.length); let tab = P.get("st_tab", 0); if (tab >= names.length) tab = 0; if (!hasT && tab === 0) tab = 1; const last = names.length - 1, fs = fsz();
    let b;
    if (tab === 0) b = [h("div", { class: "row center-y gap padx" }, h("small", { class: "t3 flex" }, num(o.s.length) + " أجزاء"), fonts()), o.s.map((sec, i) => { const e = i === o.s.length - 1 && sec.h === "العبرة"; return h("div", { class: "card" + (e ? " moral" : "") }, h("div", { class: "row center-y gap" }, h("span", { class: "tnum" + (e ? " g" : "") }, e ? "۞" : num(i + 1)), h("b", { class: "naskhb flex " + (e ? "deep" : "acc"), style: { fontSize: fs + 2 + "px" } }, sec.h)), sec.b.map(t => taleItem(t, fs))); }), h("div", { class: "t3 small pad" }, "الآيات من مصحف المدينة، والأحاديث بأرقامها في مكتبة الحديث داخل جهاد.")];
    else if (kind === 0 && tab === 1) b = [h("div", { class: "card moral" }, h("b", null, idx === 24 ? "من كتاب «الفصول في سيرة الرسول ﷺ» للحافظ ابن كثير" : "من كتاب «قصص الأنبياء» للحافظ ابن كثير (ت ٧٧٤هـ)"), h("div", { class: "t2 small" }, idx === 24 ? "النص كاملًا كما في الكتاب، مقسّمًا على فصوله." : idx === 14 ? "لا يفرد ابن كثير لهارون عليه السلام بابًا مستقلًا، وقصته ضمن قصة موسى عليه السلام." : "النص كاملًا كما في الكتاب، مقسّمًا على فصوله.")), lazy(() => load("qisas/" + String(idx).padStart(2, "0") + ".txt", "text"), t => storyBook(t.split("\n").filter(x => x.trim()), idx, fs, fonts))];
    else b = [o.p.map((p, k) => { const r = ayRange(p), n = r[1] - r[0] + 1, tf = h("div"), box = h("div", null, qtext(Q.rangeText(r[0], Math.min(r[1], r[0] + 11)))); let cur = Math.min(r[1], r[0] + 11); const more = n > 12 ? btn("عرض باقي الآيات (" + num(n - 12) + ")", false, () => { const to = Math.min(r[1], cur + 20); box.append(qtext(Q.rangeText(cur + 1, to))); cur = to; if (cur >= r[1]) more.remove(); else more.replaceChildren("عرض باقي الآيات (" + num(r[1] - cur) + ")"); }) : null;
      return h("div", { class: "card" }, h("div", { class: "row center-y gap wrap" }, h("small", { class: "acc b flex" }, rangeRef(r)), chip(play === k ? "■ إيقاف" : "▶ استماع", play === k, () => toggle(k, r)), chip("المصحف", false, () => App.push(QuranReader(Q.pageOfAyah(r[0]), r[0])))), box, more, btn("التفسير الميسر لهذه الآيات", false, async () => { if (tf.childNodes.length) return tf.replaceChildren(); tf.replaceChildren(loading()); const T = await Q.loadTafsir(), out = []; for (let a = r[0]; a <= r[1]; a++) out.push(h("p", { class: "naskh bk-p" }, "(" + num(Q.ayahNo(a)) + ") " + T[a])); tf.replaceChildren(...out); }), tf); }), h("div", { class: "t3 small pad" }, "النص من مصحف المدينة (رواية حفص)، والتفسير: التفسير الميسر (مجمع الملك فهد).")];
    return h("div", null, h("div", { class: "pat" }, h("b", { class: "pat-t" }, o.n), h("div", { class: "pat-s" }, o.i)), h("div", { class: "chips" }, names.map((t, i) => i === 0 && !hasT ? null : chip(t, tab === i, () => { P.put("st_tab", i); s._scroll = 0; App.refresh(); }))), b, swipeHint("قصة " + num(idx + 1) + " من " + num(L.length)));
  }), { keepScroll: true, turn(d) { if (idx + d < 0 || idx + d >= (s._n || 1)) return toast(d > 0 ? "دي آخر قصة" : "دي أول قصة"); if (play >= 0) { play = -1; Player.stop(); } idx += d; s._scroll = 0; App.render(d); document.getElementById("main").scrollTop = 0; }, onHide() { if (play >= 0 && App.stack.indexOf(s) < 0) Player.stop(); } });
  return s;
}
function storyBook(r, idx, fs, fonts) {
  const heads = r.map((l, i) => l.startsWith("## ") && l !== "## * * *" ? i : -1).filter(i => i >= 0), ps = h("div", { class: "sel" }), box = h("div"); let n = 0;
  const para = l => l === "## * * *" ? h("div", { class: "gold center" }, "۞") : l.startsWith("## ") ? h("h3", { class: "bk-h" }, l.slice(3)) : h("p", { class: "naskh bk-p", style: { fontSize: fs + "px" } }, quoted(l)), more = btn("", true, () => add());
  const add = () => { const to = Math.min(r.length, n + 30); ps.append(...r.slice(n, to).map(para)); n = to; P.put("stb_" + idx, Math.max(P.get("stb_" + idx, 0), n)); if (n >= r.length) more.remove(); else more.replaceChildren("تابع القراءة • " + num(Math.round(100 * n / r.length)) + "٪"); };
  const sv = Math.min(r.length, P.get("stb_" + idx, 0)); do add(); while (n < sv);
  box.append(h("div", { class: "row center-y gap padx" }, h("small", { class: "t3 flex" }, num(r.length) + " فقرة" + (heads.length > 1 ? " • " + num(heads.length) + " فصلًا" : "")), heads.length > 1 ? chip("الفصول", false, () => pick("فصول الباب", heads.map(i => r[i].slice(3)), -1, v => { while (n <= heads[v] + 2 && n < r.length) add(); ps.children[heads[v]].scrollIntoView({ behavior: "smooth", block: "start" }); })) : null, fonts()), card(ps, more)); return box;
}

// ---------- التاريخ ----------
const eraBook = e => /^السيرة/.test(e) ? "sira_hisham" : /^(الأندلس|الدولة العثمانية|العصر الحديث|أعلام)/.test(e) ? null : "tarikh_khulafa";
function HistoryScreen() {
  let era = "", q = "";
  return screen("التاريخ الإسلامي", () => lazy(() => Books.load(), () => {
    const list = h("div"), best = P.get("hq_best", 0), open = k => () => App.push(BookReader(k, Math.max(0, P.get("bk_" + k, 0))));
    const fill = () => {
      const nq = Q.norm(q), out = []; let cur = "", head = null, c = null, k = 0;
      for (const e of AD.histEv) {
        if (e[0]) { cur = e[0]; head = e; c = null; continue; } if (era && era !== cur || nq && !Q.norm(e[1] + " " + e[2] + " " + e[3]).includes(nq)) continue;
        if (!c) { out.push(section(cur)); if (!nq && head[3]) out.push(h("div", { class: "t2 small padx" }, head[1] ? h("div", { class: "acc b" }, head[1]) : null, head[3])); const bk = eraBook(cur), m = bk && !nq && Books.idx.find(b => b.k === bk); if (m) out.push(card(item("book", "اقرأ المزيد في «" + m.t + "»", m.a, open(bk)))); c = h("div", { class: "card" }); out.push(c); }
        const w = e[2].replace(/[«»()]/g, "").replace(/رضي الله عن(ه|ها|هما|هم)/g, "").replace(/ﷺ/g, "").trim().split(/\s+/).slice(0, 3).join(" ");
        c.append(h("div", { class: "tline tap", style: { animationDelay: Math.min(900, 30 * k++) + "ms" }, onclick: go(() => BookSearch(null, w)) }, h("div", { class: "trail" }, h("i"), h("u")), h("div", { class: "flex" }, h("small", { class: "deep b" }, e[1]), h("b", { class: "blk" }, e[2]), h("div", { class: "t2 small" }, e[3]), e[4] ? h("span", { class: "acc b small", onclick: x => { x.stopPropagation(); open(e[4])(); } }, "افتح الكتاب") : null)));
      }
      list.replaceChildren(...(k ? out : [empty("مفيش حدث بالكلمة دي.")]));
    }; fill();
    return h("div", null, h("div", { class: "t2 small pad" }, "خط زمني لأهم أحداث السيرة والتاريخ الإسلامي. التواريخ الميلادية تقريبية، وما فيه خلاف مشهور أشرنا إليه. اضغط على أي حدث عشان تدوّر عليه في كتب التراث."), h("div", { class: "row center-y gap padx wrap" }, chip("اختبر نفسك: رتّب الأحداث", true, go(HistoryOrder)), best ? h("small", { class: "t3 b" }, "أعلى نتيجة: " + num(best)) : null),
      h("div", { class: "pad" }, h("input", { class: "input", type: "search", placeholder: "دوّر على حدث أو اسم أو سنة…", value: q, oninput: e => { q = e.target.value.trim(); fill(); } })), h("div", { class: "chips" }, chip("الكل", !era, () => { era = ""; App.refresh(); }), AD.histEv.filter(e => e[0]).map(e => chip(e[2] || e[0], era === e[0], () => { era = e[0]; App.refresh(); }))), list);
  }), { keepScroll: true });
}
function HistoryOrder() {
  const N = 5; let pk = [], pool = [], round = 0, score = 0, wrong = 0, next = 0; const EV = AD.histEv, yr = i => { const d = toEn(EV[i][1]), m = d.match(/(\d+)(?:–\d+)?م/); if (m) return +m[1]; const x = d.match(/(\d+)/); return /هـ/.test(d) && x ? Math.round(+x[1] * .97) + 622 : -1; }, mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fresh = () => { pk = []; for (const x of mix(EV.map((e, i) => i).filter(i => !EV[i][0] && !EV[i][4] && !/^(قبل|القرن)/.test(EV[i][1])))) { if (yr(x) > 0 && pk.every(y => Math.abs(yr(x) - yr(y)) >= 4)) pk.push(x); if (pk.length === 4) break; } pk.sort((a, b) => yr(a) - yr(b)); pool = mix(pk.slice()); next = 0; }; fresh();
  return screen("رتّب الأحداث", () => {
    const hd = card(h("b", null, "اختار الأحداث من الأقدم للأحدث"), h("div", { class: "acc b small" }, "الجولة " + num(Math.min(round + 1, N)) + " من " + num(N) + " • النقاط: " + num(score) + " • أخطاء: " + num(wrong)), h("div", { class: "pbar" }, h("i", { style: { width: round / N * 100 + "%" } })));
    if (round >= N) { const b = P.get("hq_best", 0); if (score > b) P.put("hq_best", score); return h("div", null, hd, h("div", { class: "card center" }, h("b", { class: "gold", style: { fontSize: "2em" } }, num(score) + " نقطة"), h("div", { class: "b" }, score > b ? "رقم قياسي جديد!" : "أعلى نتيجة ليك: " + num(Math.max(b, score))), h("div", { class: "chips center" }, chip("العب تاني", true, () => { round = score = wrong = 0; fresh(); App.refresh(); }), chip("الخط الزمني", false, () => App.pop())))); }
    return h("div", null, hd, next ? titled("done", "رتّبت", null, pk.slice(0, next).map((i, n) => h("div", { class: "small" }, num(n + 1) + ". " + EV[i][2] + " — " + EV[i][1]))) : null, titled("clock", next ? "اللي بعده…" : "أقدم حدث فيهم…", null, h("div", { class: "opts" }, pool.map(k => h("button", { onclick: e => { if (k === pk[next]) { pool = pool.filter(x => x !== k); next++; score += 10; vib(15); if (next >= pk.length) { round++; toast("تمام ✓"); if (round < N) fresh(); } App.refresh(); } else { wrong++; score = Math.max(0, score - 3); vib(60); const b = e.currentTarget; b.classList.add("no"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); } } }, EV[k][2])))));
  });
}

// ---------- الشرح المصوّر ----------
const gArt = (gi, st) => DATA + "guide/g" + gi + "_" + st + ".webp", gOne = t => t.replace(/^[٠-٩0-9]+\.\s*/, "");
function GuidesHome() {
  return screen("الشرح المصوّر", () => h("div", null, h("div", { class: "t2 pad" }, "شرح خطوة بخطوة بالرسوم، مع الدليل الشرعي في كل خطوة. وكل شرح تقدر تشوفه حلقة كارتون متصلة بصوت الراوي."),
    AD.guides.map((g, gi) => { const last = P.get("gd_" + gi, 0); return h("div", { class: "card tap", onclick: go(() => GuideScreen(gi)) }, h("div", { class: "row center-y gap" }, h("span", { class: "gth" }, Sketch.thumb(Sketch.G[gi][0], 84)), h("div", { class: "flex" }, h("b", { style: { fontSize: "1.1em" } }, g.n), h("div", { class: "t2 small" }, g.s), h("small", { class: "acc b" }, num(g.st.length) + " خطوات" + (last > 0 ? " • وصلت للخطوة " + num(last + 1) : ""))), icon("next", 18)),
      h("div", { class: "chips", onclick: e => e.stopPropagation() }, chip("شاهدها كحلقة كارتون" + (P.get("cart_done_" + gi, false) ? " ✓" : ""), true, go(() => CartoonScreen(gi))), chip("رتّب الخطوات" + (P.get("og_star_" + gi, 0) > 0 ? " ✓" : ""), false, go(() => OrderGame(gi))))); })));
}
function GuideScreen(gi) {
  const g = AD.guides[gi], SC = Sketch.G[gi]; let step = Math.min(P.get("gd_" + gi, 0), g.st.length - 1), auto = false, cnt = 0, listen = false, V = null, R = {};
  const src = () => g.st[step], show = an => {
    const st = src(), anim = P.get("gd_anim", false); if (!R.t) return; R.im.style.display = anim ? "none" : ""; if (V) V.el.style.display = anim ? "" : "none";
    if (anim) { if (!V) { V = Sketch.view({ back: Sketch.theme(SC[step + 1][0], SC[0][0]), cls: "gscene" }); R.box.append(V.el); } V.set(SC[step + 1], Sketch.theme(SC[step + 1][0], SC[0][0])); V.resume(); } else { if (V) V.pause(); R.im.src = gArt(gi, step); R.im.alt = st[0]; if (an) { R.im.classList.remove("gin"); void R.im.offsetWidth; R.im.classList.add("gin"); } }
    R.cap.textContent = anim ? "رسوم توضيحية متحركة" : "رسم توضيحي"; R.c.textContent = "الخطوة " + num(step + 1) + " من " + num(g.st.length); R.t.textContent = st[0]; R.x.textContent = st[1]; R.s.textContent = "المصدر: " + st[2]; [...R.d.children].forEach((d, i) => d.classList.toggle("on", i === step)); if (an) { R.tb.classList.remove("tin"); void R.tb.offsetWidth; R.tb.classList.add("tin"); }
  };
  const say = () => { const st = src(); Narr.say(st[0] + ". " + st[1], () => { if (!listen) return; if (step + 1 < g.st.length) to(step + 1); else hush(); }).then(ok => { if (ok === false && listen) hush(); }); }, hush = () => { listen = false; Narr.stop(); if (R.lb) R.lb.textContent = "اسمع الخطوة"; };
  const to = i => { if (i >= g.st.length) { if (auto) { auto = false; lab(); } toast("أتممت " + g.n + " ✓"); return; } if (i < 0) return toast("دي أول خطوة"); step = i; cnt = 0; P.put("gd_" + gi, step); show(true); if (listen) say(); }, lab = () => { if (R.a) R.a.textContent = auto ? "إيقاف العرض" : "عرض تلقائي"; };
  const s = {
    title: g.n, actions: () => [h("button", { class: "hbtn", "aria-label": "شاهدها كحلقة كارتون", onclick: go(() => CartoonScreen(gi)) }, icon("film", 22))],
    build() {
      const an = P.get("gd_anim", false), md = (t, v) => chip(t, an === v, () => { if (an !== v) { P.put("gd_anim", v); App.refresh(); } }); if (V) { V.stop(); V = null; } R = {}; R.im = h("img", { class: "gimg" }); R.cap = h("small", { class: "gcap" }); R.box = h("div", { class: "gbox", onclick: () => to(step + 1) }, R.im, R.cap); R.d = h("div", { class: "dots center" }, g.st.map((_, i) => h("span", { class: "dot", onclick: () => to(i) }))); R.c = h("small", { class: "acc b" }); R.t = h("b", { class: "blk", style: { fontSize: "1.25em" } }); R.x = h("div", { class: "naskh sel", style: { fontSize: "1.15em" } }); R.s = h("div", { class: "t3 small" });
      R.lb = h("span", null, listen ? "إيقاف الصوت" : "اسمع الخطوة"); R.tb = h("div", { class: "card" }, R.c, R.t, R.x, R.s, h("div", { class: "chips" }, chip("نسخ", false, () => { const x = src(); copy(x[0] + "\n" + x[1] + "\n[" + x[2] + "]"); }), chip("مشاركة", false, () => { const x = src(); share(x[0] + "\n" + x[1] + "\n[" + x[2] + "]"); }), chip(R.lb, false, () => { if (listen) hush(); else { listen = true; R.lb.textContent = "إيقاف الصوت"; say(); } }), chip("صوت الراوي", false, () => { hush(); Narr.settings(); }), chip("رتّب الخطوات", false, () => { hush(); App.push(OrderGame(gi)); })));
      R.a = h("span"); lab(); const w = h("div", { class: "guide" }, R.box, h("div", { class: "chips center" }, md("صور توضيحية", false), md("رسم متحرك", true)), R.d, R.tb, h("div", { class: "row gap pad" }, btn("السابقة", false, () => to(step - 1), "prev"), btn(R.a, false, () => { auto = !auto; cnt = 0; lab(); }), btn("التالية", true, () => to(step + 1), "next")), swipeHint()); show(false); return w;
    },
    turn(d) { if (d > 0 && step + 1 >= g.st.length) return toast("دي آخر خطوة"); to(step + d); }, tick() { if (auto && ++cnt >= 10) to(step + 1); }, onShow() { if (V && P.get("gd_anim", false)) V.resume(); }, onHide() { hush(); auto = false; lab(); if (V) V.pause(); },
  }; return s;
}
/** لعبة «رتّب الخطوات» */
function OrderGame(gi) {
  const g = AD.guides[gi], mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; let pool, next, wrong, t0; const reset = () => { pool = mix(g.st.map((_, i) => i)); next = 0; wrong = 0; t0 = Date.now(); }; reset();
  return screen("رتّب خطوات " + g.n, () => {
    const N = g.st.length, hd = card(h("b", null, "اختار الخطوات بالترتيب الصحيح من الأول للآخر"), h("div", { class: "t2 small" }, "كل اختيار صح بيتحط في مكانه، والغلط بيتحسب عليك. بعد ما تخلص تقدر تقرأ أي خطوة بمصدرها."), h("div", { class: "pbar" }, h("i", { style: { width: next / N * 100 + "%" } })), h("small", { class: "acc b" }, num(next) + " من " + num(N) + " • أخطاء: " + num(wrong)));
    const done = next ? titled("done", "اللي رتّبته", null, g.st.slice(0, next).map((x, i) => h("div", { class: "row center-y gap", style: { padding: "5px 0" } }, h("span", { class: "nbadge" }, num(i + 1)), h("span", { class: "flex" }, gOne(x[0]))))) : null;
    if (next >= N) { const sec = Math.max(1, Math.round((Date.now() - t0) / 1000)), st = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1; if (st > P.get("og_star_" + gi, 0)) P.put("og_star_" + gi, st); return h("div", null, hd, done, h("div", { class: "card center" }, h("div", { class: "gold", style: { fontSize: "2em" } }, "★★★☆☆".slice(3 - st, 6 - st)), h("b", null, (wrong ? "خلصت الترتيب بـ " + num(wrong) + " غلطة" : "ممتاز! رتّبتها كلها صح") + " في " + num(sec) + " ثانية"), h("div", { class: "chips center" }, chip("العب تاني", true, () => { reset(); App.refresh(); }), chip("اقرأ الشرح", false, () => { P.put("gd_" + gi, 0); App.pop(); App.push(GuideScreen(gi)); })))); }
    return h("div", null, hd, done, titled("grid", "الخطوة رقم " + num(next + 1) + " هي…", null, h("div", { class: "opts" }, pool.map(k => h("button", { onclick: e => { if (k === next) { pool = pool.filter(x => x !== k); next++; vib(15); App.refresh(); } else { wrong++; vib(60); const b = e.currentTarget; b.classList.add("no"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); toast("مش دي، فكّر تاني"); } } }, gOne(g.st[k][0]))))), h("div", { class: "t3 small pad" }, "الخطوات من «الشرح المصوّر» بنفس ترتيبها ومصادرها."));
  });
}

// ---------- حلقة كارتون ----------
function cartLines(x) { const o = []; let c = ""; for (const w of x.split(" ")) { c += (c ? " " : "") + w; if (/[،.؛:»؟]$/.test(w) && c.length > 34 || c.length > 88) { o.push(c); c = ""; } } if (c) { if (c.length < 18 && o.length) o[o.length - 1] += " " + c; else o.push(c); } return o; }
function CartoonScreen(gi) {
  const g = AD.guides[gi], SC = Sketch.G[gi], IN = 3500, th = { 0: 0, 1: 0, 2: 1, 3: 3 }[SC[0][0]], N = g.st.length; let dur = [], start = [], total = 0, lines = [], pos = 0, on = false, ended = false, sp = 1, seg = -2, chunk = -1, last = 0, raf = 0, talk = false, bk = null, sc = null, R = {}, drag = false, lock = null;
  const mm = ms => { const x = Math.max(0, Math.floor(ms / 1000)); return num(Math.floor(x / 60)) + ":" + (x % 60 < 10 ? num(0) : "") + num(x % 60); }, voice = () => P.get("cart_tts", true) && Narr.has();
  const timing = () => { const v = voice(); let t = IN; dur = []; start = []; lines = []; g.st.forEach((s, i) => { const l = s[0].length + s[1].length; dur[i] = Math.max(6500, Math.min(v ? 32000 : 24000, 3000 + l * (v ? 80 : 58))); start[i] = t; t += dur[i]; lines[i] = cartLines(s[1]); }); total = t; }; timing();
  const cur = () => { if (pos < IN) return -1; for (let i = N - 1; i >= 0; i--) if (pos >= start[i]) return i; return 0; }, hush = () => { talk = false; Narr.stop(); };
  const tcard = (a, b, ms) => { R.tc.replaceChildren(h("small", null, a), h("b", null, b)); R.tc.className = "ctc in"; clearTimeout(R.tm); R.tm = setTimeout(() => R.tc.classList.remove("in"), ms); };
  const speak = async () => { if (!on || !voice()) return; const s = cur(); if (s < 0) return; const f = Math.max(0, chunk); talk = true; const ok = await Narr.say((f === 0 ? gOne(g.st[s][0]) + ". " : "") + lines[s].slice(f).join(" "), () => { talk = false; }); if (ok === false) { talk = false; if (on && Narr.has() && !Narr.voices().length) { P.put("cart_tts", false); const w = seg >= 0 ? (pos - start[seg]) / dur[seg] : 0; timing(); if (seg >= 0) pos = start[seg] + w * dur[seg]; App.refresh(); } } };
  const paint = force => {
    const s = cur(); if (!ended) R.ec.classList.remove("in");
    if (s !== seg || force) {
      const ch = s !== seg; seg = s; chunk = -1; if (s < 0) { sc.el.style.visibility = "hidden"; R.bd.textContent = "جهاد • حلقة تعليمية"; if (ch || force) tcard("حلقة كارتون تعليمية من جهاد", g.n, Math.max(400, (IN - pos - 700) / sp)); R.sr.textContent = g.s; R.sb.style.display = "none"; }
      else { const st = g.st[s]; sc.el.style.visibility = ""; if (ch || force) sc.set(SC[s + 1]); if (ch) { sc.el.classList.remove("gin"); void sc.el.offsetWidth; sc.el.classList.add("gin"); tcard("المشهد " + num(s + 1) + " من " + num(N), gOne(st[0]), 1300 / sp + 300); if (on && voice()) setTimeout(speak); } R.bd.textContent = num(s + 1) + "/" + num(N) + " • " + gOne(st[0]); R.sr.textContent = "المصدر: " + st[2]; R.sb.style.display = ""; [...R.ch.children].forEach((e, i) => e.classList.toggle("dim", i !== s)); }
    }
    if (s >= 0) { const L = lines[s], tl = L.reduce((a, x) => a + x.length, 0), w = (pos - start[s]) / dur[s]; let a = 0, k = L.length - 1; for (let i = 0; i < L.length; i++) { a += L[i].length / tl; if (w * 1.04 < a) { k = i; break; } } if (k !== chunk) { chunk = k; R.sb.textContent = L[k]; R.sb.classList.remove("tin"); void R.sb.offsetWidth; R.sb.classList.add("tin"); } }
    if (!drag) R.sk.value = Math.round(pos); R.tl.textContent = mm(pos); R.pg.style.width = pos / total * 100 + "%";
  };
  const loop = () => { if (!on) return; const n = performance.now(), dt = (n - last) * sp; last = n; const s = cur(); let p = pos + Math.min(dt, 400); if (talk && s >= 0 && p >= start[s] + dur[s] - 60) p = start[s] + dur[s] - 60; pos = p; if (pos >= total) return fin(); if (!drag) paint(false); raf = requestAnimationFrame(loop); };
  const lab = () => { R.pl.replaceChildren(icon(ended ? "replay" : on ? "pause" : "play", 20), ended ? "إعادة" : on ? "إيقاف" : "تشغيل"); R.bp.classList.toggle("off", on || ended); };
  const play = async v => { on = v; if (on) { ended = false; bk.resume(); sc.resume(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); speak(); try { lock = navigator.wakeLock && await navigator.wakeLock.request("screen"); if (!on && lock) { lock.release(); lock = null; } } catch (e) {} } else { bk.pause(); sc.pause(); cancelAnimationFrame(raf); hush(); if (lock) { lock.release().catch(() => {}); lock = null; } } lab(); };
  const seek = p => { ended = false; pos = Math.max(0, Math.min(total - 1, p)); hush(); seg = -2; paint(true); if (on) speak(); }, fin = () => { pos = total; ended = true; play(false); P.put("cart_done_" + gi, true); R.ec.classList.add("in"); R.sb.style.display = "none"; R.pg.style.width = "100%"; R.tl.textContent = mm(total); };
  const s = {
    title: "حلقة: " + g.n,
    build() {
      if (bk) { bk.stop(); sc.stop(); } cancelAnimationFrame(raf); R = {}; bk = Sketch.view({ back: th, noArt: true, cls: "cbk" }); sc = Sketch.view({ cls: "csc" }); const T = () => ended ? (seek(0), play(true)) : play(!on);
      R.bd = h("span", { class: "cbd" }); R.sb = h("div", { class: "csb" }); R.tc = h("div", { class: "ctc" }); R.bp = h("span", { class: "cbp" }, icon("play", 34)); R.pg = h("i", { class: "cpg" });
      R.ec = h("div", { class: "cec", onclick: e => e.stopPropagation() }, h("b", null, "أتممت الحلقة ✓"), h("small", null, g.n + " في " + num(N) + " مشاهد"), h("div", { class: "row gap" }, btn("إعادة الحلقة", true, () => { seek(0); play(true); }), btn("خطوة بخطوة", false, go(() => GuideScreen(gi)))));
      R.st = h("div", { class: "cstage", onclick: () => { if (!ended) play(!on); } }, bk.el, sc.el, R.bd, R.sb, R.tc, R.bp, R.ec, R.pg);
      R.sk = h("input", { type: "range", min: 0, max: total, value: pos, class: "range", "aria-label": "موضع الحلقة", oninput: e => { drag = true; pos = +e.target.value; hush(); paint(true); }, onchange: e => { drag = false; seek(+e.target.value); } }); R.tl = h("small", { class: "t3" }); R.pl = h("button", { class: "btn pri", onclick: T }); R.sr = h("div", { class: "t3 small pad" });
      R.ch = h("div", null, g.st.map((x, i) => item("play", num(i + 1) + ". " + gOne(x[0]), mm(start[i] - IN) + " • " + x[2], () => { seek(start[i]); play(true); document.getElementById("main").scrollTop = 0; })));
      const v = voice(), w = h("div", null, R.st, h("div", { class: "padx" }, R.sk), h("div", { class: "row padx" }, R.tl, h("span", { class: "flex" }), h("small", { class: "t3" }, mm(total))), h("div", { class: "center" }, R.pl), swipeHint(),
        h("div", { class: "chips center" }, Narr.has() ? chip(v ? "الراوي مُفعّل" : "راوي صوتي", v, () => { const i = cur(), f = i >= 0 ? (pos - start[i]) / dur[i] : 0, wp = on; P.put("cart_tts", !v); hush(); timing(); if (i >= 0) pos = start[i] + f * dur[i]; on = false; App.refresh(); if (wp) play(true); }) : null, chip(sp === 1 ? "السرعة ×١" : "السرعة ×١٫٥", sp !== 1, () => { sp = sp === 1 ? 1.5 : 1; const wp = on; App.refresh(); if (wp) play(true); }), Narr.has() ? chip("صوت الراوي", false, () => { if (on) play(false); Narr.settings(); }) : null), R.sr, titled("film", "مشاهد الحلقة", mm(total), R.ch));
      seg = -2; lab(); setTimeout(() => { if (App.top() !== s) return; paint(true); if (!s._st) { s._st = 1; play(true); } else if (!on) { bk.pause(); sc.pause(); } }, 60); return w;
    },
    turn(d) { const i = cur(); if (d > 0 && i + 1 >= N) return toast("دا آخر مشهد"); if (d < 0 && i < 0) return toast("دي بداية الحلقة"); seek(d > 0 ? start[i + 1] : i > 0 ? start[i - 1] : 0); }, onHide() { if (on) play(false); hush(); },
  }; return s;
}
