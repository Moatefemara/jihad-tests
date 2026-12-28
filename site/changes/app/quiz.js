"use strict";
/* المسابقات والتحديات: بنك أسئلة بمصادرها ومستوياتها (data/quiz.json)، أنماط لعب ومراحل ومراجعة الأخطاء، وتحديات بالأيام بتتحسب من المتابعة */
const QuizBank = {
  async load() { if (!this.d) this.d = await load("quiz.json", "json"); return this.d; },
  catName(id) { if (!id) return "كل الأقسام"; const c = (this.d.cats || []).find(x => x.id === id); return c ? c.n : id; },
  points() { return P.get("qz_points", 0); },
  add(n) { P.put("qz_points", this.points() + n); },
  level(p) { const n = ["مبتدئ", "متعلّم", "مجتهد", "متمكّن", "متميّز", "عالِم صغير"]; return n[Math.min(n.length - 1, Math.floor(p / 100))]; },
  // سجل كل سؤال: [صح، غلط، آخر يوم، محتاج مراجعة]
  log() { return P.get("qz_q", {}); },
  day() { return Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5); },
  note(q, ok) { const L = this.log(), r = L[q.i] || [0, 0, 0, 0]; r[ok ? 0 : 1]++; r[2] = this.day(); r[3] = ok ? 0 : 1; L[q.i] = r; P.put("qz_q", L); },
  mistakes() { const L = this.log(); return this.d.q.filter(x => L[x.i] && L[x.i][3]); },
  /** الأسئلة اللي ما شفتهاش الأول، وبعدها اللي بقالك أكتر ما شفتهاش */
  pool(cat, lvl) {
    const L = this.log(); let a = this.d.q.filter(x => (!cat || x.c === cat) && (!lvl || x.d === lvl)); if (a.length < 5) a = this.d.q.filter(x => !cat || x.c === cat);
    return a.map(x => [L[x.i] ? L[x.i][2] : 0, Math.random(), x]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(x => x[2]);
  },
  // المراحل: أسئلة القسم من السهل للصعب، مقسومة على مراحل من حوالي ٧ أسئلة
  stages(cat) { const a = this.d.q.filter(x => x.c === cat).sort((p, q) => p.d - q.d || p.i - q.i), n = Math.max(1, Math.round(a.length / 7)), out = []; for (let k = 0; k < n; k++) out.push(a.slice(Math.floor(k * a.length / n), Math.floor((k + 1) * a.length / n))); return out; },
  stars(cat) { return P.get("qz_stage", {})[cat] || ""; },
  setStars(cat, k, s) { const o = P.get("qz_stage", {}), a = (o[cat] || "").padEnd(k + 1, "0").split(""); a[k] = String(Math.max(+a[k], s)); o[cat] = a.join(""); P.put("qz_stage", o); },
  starSum(cat) { const o = P.get("qz_stage", {}); let n = 0; for (const c in o) if (!cat || c === cat) for (const x of o[c]) n += +x; return n; },
  starsFor(ok, n) { const r = ok / n; return r >= 1 ? 3 : r >= .85 ? 2 : r >= .7 ? 1 : 0; },
};
const QZ_MODES = ["فردي", "سباق الدقيقة", "صح ولا غلط", "تحدي العيلة", "البقاء", "المراحل"], QZ_LV = ["كل المستويات", "سهل", "متوسط", "صعب"];
const QZ_HINT = ["١٠ أسئلة، ومعاك مرة تحذف إجابتين ومرة تغيّر السؤال.", "جاوب على أكبر عدد في دقيقة.", "الإجابة قدامك، وانت تقول صح ولا غلط.", "من ٢ لـ ٤ لاعبين على نفس الموبايل، كل واحد بدوره.", "تلات غلطات وتخلص، والأسئلة بتصعب كل ما تكمّل.", "كل قسم مراحل من السهل للصعب. جاوب ٧٠٪ صح تفتح اللي بعدها، وكل ما تقل أخطاءك تزيد نجومك."];
function starRow(n, sz) { return h("span", { class: "qstars" }, [1, 2, 3].map(i => h("span", { class: i <= n ? "on" : "" }, icon("star", sz || 16)))); }

function QuizHub(tab0) {
  let tab = tab0 === 1 ? 1 : 0;
  return screen("المسابقات والتحديات", () => lazy(() => QuizBank.load(), d => h("div", null,
    tabsRow(["المسابقات", "التحديات"], tab, i => { tab = i; App.refresh(); }), tab ? goalsTab() : quizTab(d))));
}
function quizTab(d) {
  const mode = Math.min(5, P.get("qz_mode", 0)), lvl = P.get("qz_lvl", 0), pts = QuizBank.points(), mis = QuizBank.mistakes().length, pn = P.get("qz_fam_n", 5);
  const start = cat => {
    if (mode === 5) return App.push(StageMap(cat));
    if (mode !== 3) return App.push(QuizPlay(mode, cat, null));
    promptBox("أسماء اللاعبين (بينهم فاصلة)", P.get("qz_players", ""), false, v => {
      const ps = String(v || "").split(/[،,\n]+/).map(s => s.trim().slice(0, 20)).filter(Boolean).slice(0, 4);
      if (ps.length < 2) return toast("اكتب اسمين على الأقل");
      P.put("qz_players", v); App.push(QuizPlay(3, cat, ps));
    });
  };
  return h("div", null,
    card(h("div", { class: "row center-y" }, h("b", { class: "flex" }, "نقاطك " + num(pts) + " • مستواك: " + QuizBank.level(pts)), h("span", { class: "acc b row center-y" }, num(QuizBank.starSum()), h("span", { class: "qstars" }, h("span", { class: "on" }, icon("star", 17))))), bar((pts % 100) / 100),
      h("div", { class: "muted small" }, "السؤال السهل بنقطة، والمتوسط باتنين، والصعب بتلاتة. وكل ١٠٠ نقطة مستوى جديد.")),
    mis ? item("repeat", "راجع أخطاءك", num(mis) + " سؤال غلطت فيهم. اللي تجاوبه صح يخرج من القايمة", () => App.push(QuizPlay(6, null, null))) : null,
    item("chart", "أرقامك في المسابقات", "نسبة الصح في كل قسم، والقسم اللي محتاج تدريب", go(QuizStats)),
    section("نوع المسابقة"),
    h("div", { class: "chips" }, QZ_MODES.map((m, i) => chip(m, mode === i, () => { P.put("qz_mode", i); App.refresh(); }))),
    h("div", { class: "t2 small pad" }, QZ_HINT[mode] + (mode === 1 ? " أحسن نتيجة ليك: " + num(P.get("qz_race_best", 0)) + "." : mode === 4 ? " أطول جولة ليك: " + num(P.get("qz_surv_best", 0)) + " سؤال." : "")),
    mode < 4 ? h("div", { class: "chips" }, QZ_LV.map((m, i) => chip(m, lvl === i, () => { P.put("qz_lvl", i); App.refresh(); }))) : null,
    mode === 3 ? h("div", { class: "chips" }, [5, 10].map(n => chip(num(n) + " أسئلة لكل لاعب", pn === n, () => { P.put("qz_fam_n", n); App.refresh(); }))) : null,
    section(mode === 5 ? "اختار القسم وكمّل مراحله" : "اختار القسم"),
    grid(mode === 5 ? null : tile("grid", "كل الأقسام", () => start(null)), ...d.cats.map(c => tile(c.ic === "users" ? "user" : c.ic, c.n + (mode === 5 ? "\n" + num(QuizBank.starSum(c.id)) + " من " + num(QuizBank.stages(c.id).length * 3) + " نجمة" : ""), () => start(c.id)))),
    section("ألعاب تانية"),
    item("book", "أسئلة من المصحف", "من أي سورة، أكمل الآية، عدد الآيات", go(QuizScreen)),
    item("flag", "تحدي اليوم", "٥ أسئلة جديدة كل يوم", go(DailyChallenge)),
    item("layers", "ابنِ السورة كلمة كلمة", "رتّب كلمات الآيات بالترتيب", pickBuildSurah),
    item("clock", "رتّب أحداث التاريخ", "من الأقدم للأحدث", go(HistoryOrder)));
}
function StageMap(cat) {
  return screen("مراحل " + QuizBank.catName(cat), () => {
    const L = QuizBank.stages(cat), st = QuizBank.stars(cat);
    return h("div", null, card(h("b", null, num(QuizBank.starSum(cat)) + " من " + num(L.length * 3) + " نجمة"), bar(QuizBank.starSum(cat) / (L.length * 3)), h("div", { class: "muted small" }, "٧٠٪ صح نجمة، و٨٥٪ نجمتين، ومن غير ولا غلطة ٣ نجوم.")),
      L.map((q, k) => {
        const s = +(st[k] || 0), open = k === 0 || +(st[k - 1] || 0) > 0 || s > 0, hard = q[q.length - 1].d;
        return h("button", { class: "card qstage" + (open ? "" : " off"), onclick: () => open ? App.push(QuizPlay(5, cat, null, k)) : toast("خلّص المرحلة اللي قبلها الأول") }, h("span", { class: "knum", style: { "--kc": open ? "var(--primary)" : "var(--text3)" } }, num(k + 1)),
          h("span", { class: "flex" }, h("b", { class: "blk" }, "المرحلة " + num(k + 1)), h("small", { class: "t2" }, num(q.length) + " أسئلة • " + (q[0].d === hard ? QZ_LV[hard] : QZ_LV[q[0].d] + " و" + QZ_LV[hard]))), open ? starRow(s, 20) : icon("lock", 20));
      }));
  });
}
function QuizStats() {
  return screen("أرقامك في المسابقات", () => lazy(() => QuizBank.load(), d => {
    const L = QuizBank.log(), T = {}; let ok = 0, all = 0, seen = 0;
    for (const x of d.q) { const r = L[x.i]; if (!r) continue; seen++; const t = T[x.c] = T[x.c] || [0, 0]; t[0] += r[0]; t[1] += r[0] + r[1]; ok += r[0]; all += r[0] + r[1]; }
    if (!all) return h("div", null, empty("لسه مجاوبتش على أسئلة. ابدأ أي مسابقة وأرقامك هتظهر هنا."));
    const weak = Object.keys(T).filter(c => T[c][1] >= 5).sort((a, b) => T[a][0] / T[a][1] - T[b][0] / T[b][1])[0], pc = t => Math.round(t[0] / t[1] * 100);
    return h("div", null, h("div", { class: "card center" }, h("div", { style: { display: "flex", justifyContent: "center" } }, ringEl(ok / all, num(Math.round(ok / all * 100)) + "٪", "إجابات صح", 120)), h("div", { class: "t2 small", style: { marginTop: "8px" } }, "جاوبت على " + num(seen) + " سؤال مختلف من " + num(d.q.length))),
      weak && pc(T[weak]) < 90 ? titled("flag", "القسم اللي محتاج تدريب", null, body(QuizBank.catName(weak) + ": جاوبت صح على " + num(pc(T[weak])) + "٪."), btn("اتدرّب عليه", true, () => App.push(QuizPlay(0, weak, null)))) : null,
      titled("chart", "نسبة الصح في كل قسم", null, d.cats.map(c => h("div", { class: "qstat" }, h("div", { class: "row" }, h("span", { class: "flex" }, c.n), h("b", { class: T[c.id] ? "acc" : "t3" }, T[c.id] ? num(pc(T[c.id])) + "٪" : "—")), bar(T[c.id] ? T[c.id][0] / T[c.id][1] : 0)))),
      card(h("div", { class: "row" }, h("span", { class: "flex" }, "سباق الدقيقة"), h("b", { class: "acc" }, num(P.get("qz_race_best", 0)) + " إجابة")), h("div", { class: "row", style: { marginTop: "8px" } }, h("span", { class: "flex" }, "أطول جولة في البقاء"), h("b", { class: "acc" }, num(P.get("qz_surv_best", 0)) + " سؤال"))));
  }));
}

/** mode: 0 فردي، 1 سباق، 2 صح وغلط، 3 عيلة، 4 بقاء، 5 مرحلة، 6 مراجعة الأخطاء */
function QuizPlay(mode, cat, players, stage) {
  const st = { pool: null, idx: 0, score: 0, chosen: -1, opts: [], ans: 0, tf: "", over: false, ps: players ? players.map(() => 0) : null, turn: 0, end: 0, timer: null, lives: 3, half: mode === 0 || mode === 4 || mode === 5 ? 1 : 0, swap: mode === 0 || mode === 4 ? 1 : 0, off: [], got: 0, wrong: [], best: false }, PN = P.get("qz_fam_n", 5);
  const count = () => mode === 3 ? players.length * PN : mode === 1 || mode === 4 ? Infinity : mode === 5 || mode === 6 ? st.pool.length : 10;
  const build = () => {
    if (mode === 5) return mixQ(QuizBank.stages(cat)[stage].slice());
    if (mode === 6) return mixQ(QuizBank.mistakes()).slice(0, 15);
    const a = QuizBank.pool(cat, mode === 4 ? 0 : P.get("qz_lvl", 0));
    if (mode === 4) { const by = v => a.filter(x => x.d === v), e = by(1), m = by(2), z = by(3); return [...e.slice(0, 6), ...m.slice(0, 8), ...z.slice(0, 6), ...mixQ([...e.slice(6), ...m.slice(8), ...z.slice(6)])]; }
    if (mode === 0 || mode === 2) { const n = a.slice(0, 10), rest = a.slice(10); return n.sort((p, q) => p.d - q.d).concat(rest); }
    return a;
  };
  const mixQ = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cur = () => st.pool[st.idx % st.pool.length];
  const prep = () => {
    st.chosen = -1; st.off = [];
    const q = cur(), o = q.o.slice(), cor = o[0];
    if (mode === 2) { const t = Math.random() < .5; st.tf = t ? cor : o[1 + Math.floor(Math.random() * (o.length - 1))]; st.opts = ["صح", "غلط"]; st.ans = t ? 0 : 1; return; }
    mixQ(o); st.opts = o; st.ans = o.indexOf(cor);
  };
  const rec = (k, v) => { if (v > P.get(k, 0)) { P.put(k, v); st.best = true; } };
  const finish = () => { if (st.over) return; st.over = true; clearInterval(st.timer); if (mode === 1) rec("qz_race_best", st.score); if (mode === 4) rec("qz_surv_best", st.score); if (mode === 5) QuizBank.setStars(cat, stage, QuizBank.starsFor(st.score, st.pool.length)); App.refresh(); };
  const next = () => { st.idx++; if (mode === 3) st.turn = (st.turn + 1) % players.length; if (st.idx >= count() || mode === 4 && !st.lives) return finish(); prep(); App.refresh(); document.getElementById("main").scrollTop = 0; };
  const answer = k => {
    if (st.chosen >= 0) return; st.chosen = k; const ok = k === st.ans, q = cur(); vib(ok ? 25 : 60);
    if (mode !== 3) QuizBank.note(q, ok);
    if (ok) { st.score++; if (mode === 3) st.ps[st.turn]++; else { st.got += q.d; QuizBank.add(q.d); } } else { st.wrong.push(q); if (mode === 4) st.lives--; }
    App.refresh();
    if (mode === 1) setTimeout(() => { if (!st.over) next(); }, ok ? 350 : 900);
  };
  const halve = () => { st.half = 0; st.off = mixQ(st.opts.map((_, i) => i).filter(i => i !== st.ans)).slice(0, 2); App.refresh(); };
  const swap = () => { st.swap = 0; const q = st.pool.splice(st.idx % st.pool.length, 1)[0]; st.pool.push(q); prep(); App.refresh(); };
  const again = () => { App.stack[App.stack.length - 1] = QuizPlay(mode, cat, players, stage); App.render(0); };
  const title = mode === 5 ? QuizBank.catName(cat) + ": المرحلة " + num(stage + 1) : mode === 6 ? "راجع أخطاءك" : QZ_MODES[mode];
  const result = () => {
    let msg, sub = null, stars = 0; const n = count();
    if (mode === 3) {
      const best = Math.max(...st.ps), win = players.filter((_, i) => st.ps[i] === best);
      return h("div", null, h("div", { class: "card center" }, h("span", { style: { color: "#E3B341" } }, icon("trophy", 44)), h("b", { class: "big blk", style: { color: "var(--primary)" } }, win.length === 1 ? "الفايز: " + win[0] : "تعادل بين " + win.join(" و")), players.map((p, i) => [p, st.ps[i]]).sort((a, b) => b[1] - a[1]).map(([p, v]) => h("div", { class: "row", style: { marginTop: "8px", fontWeight: v === best ? "700" : "400" } }, h("span", { class: "flex", style: { textAlign: "start" } }, p), num(v) + " من " + num(PN)))),
        h("div", { class: "pad row gap" }, btn("العبوا تاني", true, again), btn("رجوع", false, () => App.pop())));
    }
    if (mode === 1) msg = "جاوبت صح على " + num(st.score) + " سؤال في دقيقة"; else if (mode === 4) msg = "كمّلت لحد " + num(st.score) + " إجابة صح"; else msg = "نتيجتك " + num(st.score) + " من " + num(n);
    if (mode === 5) { stars = QuizBank.starsFor(st.score, n); sub = stars ? stars === 3 ? "من غير ولا غلطة، ما شاء الله" : "المرحلة اللي بعدها اتفتحت" : "محتاج ٧٠٪ صح تفتح اللي بعدها. راجع أخطاءك وجرّب تاني"; if (stars && stars < 3 && stage + 1 >= QuizBank.stages(cat).length) sub = "خلّصت آخر مرحلة في القسم"; }
    else if (mode === 6) sub = QuizBank.mistakes().length ? "باقي " + num(QuizBank.mistakes().length) + " سؤال للمراجعة" : "مفيش أخطاء باقية، ما شاء الله";
    else if (st.best) sub = "رقم جديد ليك"; else if (mode === 1) sub = "أحسن نتيجة ليك: " + num(P.get("qz_race_best", 0)); else if (mode === 4) sub = "أطول جولة ليك: " + num(P.get("qz_surv_best", 0));
    const more = mode === 5 && stars && stage + 1 < QuizBank.stages(cat).length;
    return h("div", null, h("div", { class: "card center" }, mode === 5 ? starRow(stars, 40) : null, h("b", { class: "big blk", style: { color: "var(--primary)" } }, msg), sub ? h("div", { class: "t2" }, sub) : null, h("div", { class: "t2 small", style: { marginTop: "6px" } }, "كسبت " + num(st.got) + " نقطة • نقاطك " + num(QuizBank.points()) + " • " + QuizBank.level(QuizBank.points()))),
      h("div", { class: "pad row gap wrap", style: "align-items:stretch" }, more ? btn("المرحلة اللي بعدها", true, () => { App.stack[App.stack.length - 1] = QuizPlay(5, cat, null, stage + 1); App.render(0); }) : null, mode === 6 && !QuizBank.mistakes().length ? null : btn(mode === 6 ? "كمّل المراجعة" : "العب تاني", !more, again), btn("شارك نتيجتك", false, () => share(arDigits(title + (cat && mode !== 5 ? " (" + QuizBank.catName(cat) + ")" : "") + ": " + msg + ". جرّب انت كمان في تطبيق جهاد."))), btn("رجوع", false, () => App.pop())),
      st.wrong.length ? titled("repeat", "الأسئلة اللي غلطت فيها", num(st.wrong.length), st.wrong.map(q => h("div", { class: "qwrong" }, h("div", null, q.q), h("b", { class: "acc" }, q.o[0]), h("div", { class: "muted small" }, q.e + " (" + q.s + ")")))) : null);
  };
  const s = screen(title, () => lazy(() => QuizBank.load(), () => {
    if (!st.pool) {
      st.pool = build(); if (!st.pool.length) return empty("مفيش أسئلة هنا دلوقتي.");
      prep();
      if (mode === 1) { st.end = Date.now() + 60000; st.timer = setInterval(() => { const left = st.end - Date.now(), t = document.getElementById("qztimer"); if (t) t.textContent = arDigits("باقي " + Math.max(0, Math.ceil(left / 1000)) + " ثانية"); if (left <= 0) finish(); }, 250); }
    }
    if (st.over) return result();
    const q = cur(), n = count(), last = st.idx + 1 >= n || mode === 4 && !st.lives;
    const head = mode === 1 ? "الإجابات الصح: " + num(st.score) : mode === 3 ? "دور " + players[st.turn] : mode === 4 ? "إجابات صح: " + num(st.score) : "سؤال " + num(st.idx + 1) + " من " + num(n);
    const side = mode === 1 ? arDigits("باقي " + Math.max(0, Math.ceil((st.end - Date.now()) / 1000)) + " ثانية") : mode === 3 ? players.map((p, i) => p + " " + num(st.ps[i])).join(" • ") : mode === 4 ? h("span", { class: "qlives", "aria-label": "باقي " + st.lives + " محاولات" }, [1, 2, 3].map(i => h("span", { class: i <= st.lives ? "on" : "" }, icon("heart", 20)))) : "النتيجة " + num(st.score);
    return h("div", null,
      h("div", { class: "row pad center-y" }, h("b", { class: "flex t2" }, head), h("b", { id: "qztimer", style: { color: "var(--primary)" } }, side)),
      n < Infinity ? h("div", { class: "pad" }, bar(st.idx / n)) : null,
      card(h("div", { class: "row muted small" }, h("span", { class: "flex" }, QuizBank.catName(q.c)), h("span", { class: "qlv l" + q.d }, QZ_LV[q.d])), h("b", { style: { fontSize: "1.1em" } }, q.q), mode === 2 ? h("div", { style: { color: "var(--primary)", fontWeight: "700", marginTop: "10px" } }, "الإجابة: " + st.tf) : null),
      st.opts.map((o, i) => h("button", { class: "qzopt" + (st.chosen >= 0 && i === st.ans ? " ok" : st.chosen === i ? " no" : "") + (st.off.includes(i) ? " off" : ""), disabled: st.chosen >= 0 || st.off.includes(i), onclick: () => answer(i) }, o)),
      st.chosen < 0 && (st.half || st.swap) ? h("div", { class: "chips center" }, st.half ? chip("احذف إجابتين", false, halve) : null, st.swap && st.pool.length > 10 ? chip("غيّر السؤال", false, swap) : null) : null,
      st.chosen >= 0 && mode !== 1 ? card(h("b", { style: { color: st.chosen === st.ans ? "#2E9E5B" : "#D64545" } }, st.chosen === st.ans ? "إجابة صح" : "الإجابة الصح: " + q.o[0]), body(q.e), h("div", { class: "muted small" }, "المصدر: " + q.s)) : null,
      st.chosen >= 0 && mode !== 1 ? h("div", { class: "pad" }, btn(last ? "النتيجة" : mode === 3 ? "دور " + players[(st.turn + 1) % players.length] : "السؤال اللي بعده", true, next)) : null);
  }), { onHide() { clearInterval(st.timer); } });
  return s;
}

// ---------- التحديات بالأيام ----------
const Goals = {
  all() { return QuizBank.d.ch; }, get(id) { return this.all().find(x => x.id === id); },
  on() { return P.get("ch_on", {}); }, medals() { return P.get("ch_done", []); },
  dayAt(n, from) { const d = from ? new Date(from + "T12:00") : new Date(); d.setDate(d.getDate() + n); return P.today(d); },
  hab(g) { return Track.habits().indexOf(g.h); },
  marked(g, day) { return !!((P.get("ch_m", {})[g.id] || {})[day]); },
  did(g, day) {
    switch (g.k) {
      case "wird": return Track.wirdLog()[day] > 0;
      case "five": return Track.count(day) === 5;
      case "jama": return [0, 1, 2, 3, 4].every(k => Track.pray(day, k) === 2);
      case "adhkar": return P.get("adone_" + day + "_0", false) && P.get("adone_" + day + "_1", false);
      case "fast": return Track.fast(day) === 3;
      case "quiz": return P.get("dc_pts_" + day, -1) >= 0;
      case "habit": { const i = this.hab(g); return this.marked(g, day) || i >= 0 && Track.habit(day, i); }
    } return this.marked(g, day);
  },
  manual(g) { return g.k === "habit" || g.k === "mark"; },
  mark(g, day, v) { const o = P.get("ch_m", {}), m = o[g.id] = o[g.id] || {}; if (v) m[day] = 1; else delete m[day]; P.put("ch_m", o); if (g.k === "habit") { const i = this.hab(g); if (i >= 0) Track.setHabit(day, i, v); } },
  days(from) { const n = Math.max(0, Track.daysSince(from)), out = []; for (let i = 0; i <= n; i++) out.push(this.dayAt(i, from)); return out; },
  state(g) { const s = this.on()[g.id]; if (!s) return null; const L = this.days(s), ok = L.map(d => this.did(g, d)), n = ok.filter(Boolean).length; let run = 0; for (let i = ok.length - 1; i >= 0; i--) if (ok[i]) run++; else if (i < ok.length - 1) break; return { s, L, ok, n, run, today: ok[ok.length - 1] }; },
  start(g) { const o = this.on(); o[g.id] = P.today(); P.put("ch_on", o); },
  stop(g) { const o = this.on(); delete o[g.id]; P.put("ch_on", o); },
  /** التحديات اللي كملت: وسام وتتشال من الشغّالة */
  check() { const out = []; for (const id of Object.keys(this.on())) { const g = this.get(id); if (!g) { this.stop({ id }); continue; } const s = this.state(g); if (s.n >= g.d) { const m = this.medals(); m.push([id, P.today()]); P.put("ch_done", m); this.stop(g); out.push(g); } } const w = this.week(); if (w.n >= 5 && !P.get("ch_wk", {})[w.w]) { const o = P.get("ch_wk", {}); o[w.w] = P.today(); P.put("ch_wk", o); out.push({ n: "تحدي الأسبوع: " + w.g.n }); } return out; },
  week() { const dow = (new Date().getDay() + 1) % 7, from = this.dayAt(-dow), w = Math.floor((QuizBank.day() - dow + 5) / 7), L = this.all().filter(x => x.w), g = L[w % L.length], ds = []; for (let i = 0; i < 7; i++) ds.push(this.dayAt(i, from)); const ok = ds.map((d, i) => i <= dow && this.did(g, d)); return { g, w, dow, ds, ok, n: ok.filter(Boolean).length }; },
  open(g) { return { wird: () => App.push(WirdScreen()), five: () => App.push(PrayersScreen()), jama: () => App.push(PrayersScreen()), adhkar: () => App.push(AdhkarHome()), fast: () => App.push(FastScreen()), quiz: () => App.push(DailyChallenge()) }[g.k]; },
};
const GOPEN = { wird: "افتح الورد", five: "سجّل الصلوات", jama: "سجّل الصلوات", adhkar: "افتح الأذكار", fast: "سجّل الصيام", quiz: "ابدأ تحدي اليوم" };
function goalAct(g, today) { return Goals.manual(g) ? btn(today ? "علّمته النهارده" : "عملته النهارده", !today, () => { Goals.mark(g, P.today(), !today); vib(25); App.refresh(); }, today ? "check" : null) : today ? h("span", { class: "acc b small" }, "اتحسب النهارده") : btn(GOPEN[g.k], true, Goals.open(g)); }
function dayDots(L, ok, big) { return h("div", { class: "gdots" + (big ? " big" : "") }, L.map((d, i) => h("i", { class: ok[i] ? "on" : d === P.today() ? "now" : d > P.today() ? "nx" : "" }, big ? num(i + 1) : null))); }
function goalsTab() {
  const got = Goals.check(), on = Goals.on(), W = Goals.week(), act = Goals.all().filter(g => on[g.id]), rest = Goals.all().filter(g => !on[g.id]), md = Goals.medals(), wk = Object.keys(P.get("ch_wk", {})).length;
  if (got.length) setTimeout(() => sheet("مبروك، كمّلت التحدي", h("div", { class: "center" }, h("span", { style: { color: "#E3B341" } }, icon("trophy", 56)), got.map(g => h("b", { class: "blk big" }, g.n)), body("الوسام اتضاف عندك. كمّل على اللي بدأته، أو اختار تحدي جديد."))), 300);
  const WD = ["س", "ح", "ن", "ث", "ر", "خ", "ج"];
  return h("div", null,
    h("div", { class: "card" }, h("div", { class: "row center-y gap" }, h("span", { class: "badge-ic" }, icon(W.g.ic, 24)), h("div", { class: "flex" }, h("small", { class: "acc b blk" }, "تحدي الأسبوع"), h("b", null, W.g.n), h("div", { class: "t2 small" }, W.n >= 5 ? "كمّلته الأسبوع ده، ما شاء الله" : "٥ أيام من الأسبوع ده • عملت " + num(W.n)))),
      h("div", { class: "gweek" }, W.ds.map((d, i) => h("span", { class: (W.ok[i] ? "on" : "") + (i === W.dow ? " now" : "") }, WD[i]))), h("div", { class: "row center-y" }, h("span", { class: "flex" }), goalAct(W.g, W.ok[W.dow]))),
    act.length ? section("تحدياتك الشغّالة") : null,
    act.map(g => { const s = Goals.state(g); return h("div", { class: "card" }, h("div", { class: "row center-y gap tap", onclick: () => App.push(GoalView(g.id)) }, ringEl(s.n / g.d, num(s.n) + "/" + num(g.d), null, 62), h("div", { class: "flex" }, h("b", null, g.n), h("div", { class: "t2 small" }, s.run > 1 ? num(s.run) + " أيام ورا بعض" : "باقي " + num(g.d - s.n) + " يوم")), icon("next", 16)), dayDots(s.L.slice(-14), s.ok.slice(-14)), h("div", { class: "row center-y" }, h("span", { class: "flex" }), goalAct(g, s.today))); }),
    section(act.length ? "ابدأ تحدي تاني" : "ابدأ تحدي"),
    rest.map(g => item(g.ic, g.n, num(g.d) + (g.d > 10 ? " يوم" : " أيام") + (Goals.manual(g) ? "" : " • بيتحسب لوحده"), () => App.push(GoalView(g.id)))),
    section("تحديات سريعة"), item("flag", "تحدي اليوم", Challenge.streak() ? "سلسلة " + num(Challenge.streak()) + " يوم" : "٥ أسئلة على القرآن", go(DailyChallenge)),
    md.length || wk ? titled("trophy", "أوسمتك", num(md.length + wk), md.slice().reverse().map(([id, d]) => { const g = Goals.get(id); return g ? h("div", { class: "row qstat" }, h("span", { class: "flex" }, g.n + " (" + num(g.d) + " يوم)"), h("small", { class: "t3" }, Khatma.dateText(KCore.epoch(d)))) : null; }), wk ? h("div", { class: "row qstat" }, h("span", { class: "flex" }, "تحدي الأسبوع"), h("b", { class: "acc" }, num(wk) + (wk > 1 ? " مرات" : " مرة"))) : null) : null,
    h("div", { class: "t3 small pad" }, "المدد هنا تنظيم من التطبيق يساعدك تداوم، مش تحديد شرعي. واليوم اللي يفوتك مبيضيّعش اللي قبله."));
}
function GoalView(id) {
  return screen("التحدي", () => lazy(() => QuizBank.load(), () => {
    const g = Goals.get(id), s = Goals.state(g), md = Goals.medals().filter(x => x[0] === id).length, L = s ? s.L.slice() : [], ok = s ? s.ok.slice() : [];
    if (s) for (let i = 1, k = g.d - s.n - (s.today ? 0 : 1); k > 0 && i <= 60; i++, k--) { L.push(Goals.dayAt(i)); ok.push(false); }
    const yd = Goals.dayAt(-1), canY = s && Goals.manual(g) && s.L.length > 1 && !Goals.did(g, yd);
    return h("div", null, h("div", { class: "pat center" }, icon(g.ic, 40), h("b", { class: "pat-t blk" }, g.n), h("div", { class: "pat-s small" }, s ? "عملت " + num(s.n) + " من " + num(g.d) + " يوم" : num(g.d) + (g.d > 10 ? " يوم" : " أيام") + (md ? " • كمّلته قبل كده " + num(md) + (md > 1 ? " مرات" : " مرة") : ""))),
      card(body(g.t), h("div", { class: "gev" }, h("div", null, g.e), h("small", { class: "acc b" }, g.s))),
      s ? card(h("b", null, "أيامك"), dayDots(L, ok, true), h("div", { class: "row gap wrap", style: { marginTop: "10px" } }, goalAct(g, s.today), canY ? btn("علّم امبارح", false, () => { Goals.mark(g, yd, true); App.refresh(); }) : null)) : h("div", { class: "pad" }, btn("ابدأ التحدي النهارده", true, () => { if (Object.keys(Goals.on()).length >= 4) return toast("معاك ٤ تحديات شغّالة. كمّل واحد منهم الأول"); Goals.start(g); toast("بدأ التحدي، ربنا يعينك"); App.refresh(); })),
      s ? h("div", { class: "pad center" }, chip("وقّف التحدي", false, () => confirmBox("توقف التحدي؟", "أيامك في «" + g.n + "» هتبدأ من الأول لو رجعت له بعدين. المتابعة نفسها مش هتتمسح.", "وقّفه", () => { Goals.stop(g); App.refresh(); }))) : null);
  }));
}
