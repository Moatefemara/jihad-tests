"use strict";
/* المتابعة: الصلوات، الورد والختمة، الصيام، العادات، الحفظ والمراجعة، الإمساكية */
const STATE = ["لم تُسجّل", "صلّيت", "في جماعة", "قضاء"];
const Track = {
  pray(day, k) { return +(P.get("pr_" + day, "00000")[k] || 0); },
  setPray(day, k, v) { const a = P.get("pr_" + day, "00000").split(""); a[k] = String(v); P.put("pr_" + day, a.join("")); },
  count(day) { let n = 0; for (let k = 0; k < 5; k++) if (this.pray(day, k) > 0) n++; return n; },
  streak() { let n = 0, d = new Date(); if (this.count(P.today(d)) < 5) d.setDate(d.getDate() - 1); for (let i = 0; i < 3650; i++) { if (this.count(P.today(d)) < 5) break; n++; d.setDate(d.getDate() - 1); } return n; },
  daysSince(day) { return Math.round((new Date(P.today()) - new Date(day)) / 86400000); },
  wirdLog() { return P.get("wird_log", {}); },
  fast(day) { return P.get("fast_" + day, 0); },
  habits() { return P.get("habits", AD.habits); },
  habit(day, i) { return !!(P.get("hb_" + day, {})[i]); },
  setHabit(day, i, v) { const o = P.get("hb_" + day, {}); o[i] = v; P.put("hb_" + day, o); },
};

function pickPrayer(day, k, done) {
  const pi = FIVE[k];
  pick("صلاة " + PNAMES[pi], STATE, Track.pray(day, k), i => { Track.setPray(day, k, i); if (i > 0) vib(30); done && done(); });
}

function TrackHome() {
  return screen("المتابعة", () => {
    const today = P.today(), n = Track.count(today), kd = Khatma.day(), hb = Track.habits(), hd = hb.filter((_, i) => Track.habit(today, i)).length, ad = (adhkarDone(0) ? 1 : 0) + (adhkarDone(1) ? 1 : 0);
    return h("div", null, tabHeader("متابعتك اليومية", "خطوة صغيرة كل يوم تفرق كتير"),
      card(h("div", { class: "rings" }, ringEl(n / 5, num(n) + "/" + num(5), "الصلوات"), ringEl(kd ? kd.frac : 0, kd ? kd.short : "—", "الورد"), ringEl(ad / 2, num(ad) + "/" + num(2), "الأذكار"), ringEl(hb.length ? hd / hb.length : 0, num(hd) + "/" + num(hb.length), "العادات"))),
      item("chart", "تقرير الأسبوع", "عبادتك في آخر ٧ أيام مقارنة بالأسبوع اللي قبله", go(WeeklyReport)),
      section("الأقسام"),
      item("check", "متابعة الصلوات", "سلسلة الأيام الكاملة: " + num(Track.streak()) + " يوم", go(PrayersScreen)),
      item("book", "ورد القرآن", !kd ? "ختمة بالأجزاء أو السور أو الصفحات، على قد وقتك" : kd.finished ? "«" + kd.p.name + "» خلصت، ابدأ غيرها" : !kd.k ? "«" + kd.p.name + "»: مفيش ورد النهارده" : kd.done ? "خلّصت ورد النهارده في «" + kd.p.name + "»" : "النهارده: " + Khatma.span(kd.pos, kd.to), go(WirdScreen)),
      item("star8", "الحفظ والتسميع", "خطة حفظ ومراجعة وتسميع بالصوت", go(HifzHome)),
      item("moon", "الصيام", "قضاء عليك: " + num(qadaOwed()) + " يوم", go(FastScreen)),
      item("heart", "العادات والسنن", "قيام، ضحى، صدقة، صلة رحم وغيرها", go(HabitsScreen)));
  }, { noHeader: true });
}


function pickTime(m, cb) { const inp = h("input", { class: "input", type: "time", value: String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"), "aria-label": "الوقت" }), sh = sheet("اختار الوقت", h("div", null, h("div", { class: "pad" }, inp), h("div", { class: "pad" }, btn("تمام", true, () => { const x = inp.value.split(":"); if (x.length < 2) return; sh.close(); cb(+x[0] * 60 + +x[1]); })))); }

const FCOL = { 1: "var(--primary)", 2: "#E3B341", 3: "var(--deep)", 4: "#8E6BBF", 5: "#D64545" }, HSH = ["محرم", "صفر", "ربيع ١", "ربيع ٢", "جمادى ١", "جمادى ٢", "رجب", "شعبان", "رمضان", "شوال", "القعدة", "الحجة"], fastCount = (t, n) => { let c = 0; const d = new Date(); for (let i = 0; i < n; i++) { const f = Track.fast(P.today(d)); if (f === t) c++; d.setDate(d.getDate() - 1); } return c; };
const qadaOwed = () => P.get("qada_owed", P.get("fast_qada", 0)), dayCount = n => n === 0 ? "ولا يوم" : n === 1 ? "يوم واحد" : n === 2 ? "يومين" : num(n) + (n <= 10 ? " أيام" : " يوم");
function FastScreen() {
  let off = 0; const FN = (c, r) => c === 0 ? "لم أصم" : c === 1 ? "صمت رمضان" : c === 2 ? "قضاء" : c === 3 ? "تطوع وسنة" : c === 4 ? "كفارة أو نذر" : "أفطرت بعذر";
  const s = screen("الصيام", () => {
    const n0 = new Date(), m = new Date(n0.getFullYear(), n0.getMonth() + off, 1, 12), Y = m.getFullYear(), M = m.getMonth(), len = new Date(Y, M + 1, 0).getDate(), first = m.getDay(), today = P.today(), cells = [], H1 = Hijri.of(Y, M + 1, 1), H2 = Hijri.of(Y, M + 1, len), stat = (b, t) => h("div", { class: "flex center" }, h("b", { class: "acc blk" }, b), h("small", { class: "t2" }, t));
    const hm = H1[0] === H2[0] ? HMONTHS[H1[1] - 1] + (H1[1] !== H2[1] ? " و" + HMONTHS[H2[1] - 1] : "") + " " + num(H2[0]) + " هـ" : HMONTHS[H1[1] - 1] + " " + num(H1[0]) + " و" + HMONTHS[H2[1] - 1] + " " + num(H2[0]) + " هـ";
    for (let i = 0; i < first; i++) cells.push(h("span"));
    for (let d = 1; d <= len; d++) {
      const dt = new Date(Y, M, d, 12), ds = P.today(dt), hj = Hijri.of(Y, M + 1, d), ram = hj[1] === 9; let ft = Track.fast(ds); if (ft === 1 && !ram) ft = 3; const w = dt.getDay(), sun = w === 1 || w === 4 || Hijri.white(hj);
      cells.push(h("button", { class: "fcell" + (ft ? " f" : "") + (ds === today ? " now" : "") + (ram ? " ram" : ""), style: ft ? { background: FCOL[ft] } : null, "aria-label": num(d) + " " + Hijri.format(hj), onclick: () => { const co = ram ? [0, 1, 5] : [0, 3, 2, 4]; pick("صيام " + Hijri.format(hj), co.map(c => FN(c, ram)), Math.max(0, co.indexOf(ft)), k => { P.put("fast_" + ds, co[k]); App.refresh(); }); } }, h("b", null, num(d)), h("small", { class: hj[2] === 1 ? "nm" : "" }, hj[2] === 1 ? HSH[hj[1] - 1] : num(hj[2])), h("i", { class: sun && !ft ? "on" : "" })));
    }
    const adj = P.get("hijri_adj", 0), leg = [["var(--primary)", "يُستحب صيامه", 1], ["var(--primary)", "صيام رمضان"], ["#E3B341", "قضاء"], ["var(--deep)", "تطوع وسنة"], ["#8E6BBF", "كفارة أو نذر"], ["#D64545", "فطر بعذر في رمضان"]], re = v => { if (v) Adhan.askPermission(); Adhan.schedule(); };
    const td = Hijri.today ? Hijri.today() : Hijri.of(n0.getFullYear(), n0.getMonth() + 1, n0.getDate()), vir = [["يوم عرفة", "«صيام يوم عرفة أحتسب على الله أن يكفّر السنة التي قبله والسنة التي بعده» — صحيح مسلم (١١٦٢)"], ["عاشوراء", "«وصيام يوم عاشوراء أحتسب على الله أن يكفّر السنة التي قبله» — صحيح مسلم (١١٦٢)"], ["تاسوعاء", "«لئن بقيت إلى قابل لأصومن التاسع» — صحيح مسلم (١١٣٤)"], ["الست من شوال", "«من صام رمضان ثم أتبعه ستًا من شوال كان كصيام الدهر» — صحيح مسلم (١١٦٤)"], ["الاثنين والخميس", "«تُعرض الأعمال يوم الاثنين والخميس، فأحب أن يُعرض عملي وأنا صائم» — سنن الترمذي (٧٤٧)"], ["الأيام البيض", "«إذا صمت من الشهر ثلاثة أيام فصم ثلاث عشرة وأربع عشرة وخمس عشرة» — سنن الترمذي (٧٦١)"]];
    return h("div", null, card(h("div", { class: "row" }, stat(dayCount(qadaOwed()), "قضاء عليك"), stat(dayCount(fastCount(3, 365)), "تطوع السنة دي"), stat(dayCount(fastCount(2, 365)), "قضيت")), h("div", { class: "center", style: { marginTop: "10px" } }, btn("عدد أيام القضاء", false, () => promptBox("كام يوم قضاء عليك؟", String(qadaOwed()), true, v => { const n = parseInt(v, 10); if (isNaN(n)) return toast("اكتب رقم"); P.put("qada_owed", Math.max(0, n)); App.refresh(); })))),
      card(h("div", { class: "row center-y" }, h("button", { class: "hbtn", "aria-label": "الشهر اللي قبله", onclick: () => s.turn(-1) }, icon("prev", 22)), h("div", { class: "flex center" }, h("b", null, GMONTHS[M] + " " + num(Y)), h("div", { class: "acc small" }, hm)), h("button", { class: "hbtn", "aria-label": "الشهر اللي بعده", onclick: () => s.turn(1) }, icon("next", 22))),
        h("div", { class: "fcal" }, ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"].map(x => h("small", { class: "t3 b center" }, x)), cells), h("div", { class: "fleg" }, leg.map(x => h("span", null, h("i", { class: x[2] ? "s" : "", style: { background: x[0] } }), x[1]))), h("div", { class: "t3 small center" }, "الاثنين والخميس والأيام البيض (١٣ و١٤ و١٥ من الشهر الهجري). اضغط على أي يوم تسجّل صيامه."),
        h("div", { class: "row center-y gap", style: { marginTop: "8px" } }, h("small", { class: "t3 flex" }, "الهجري حسب تقويم أم القرى" + (adj ? " (معدّل " + (adj > 0 ? "+" : "-") + num(Math.abs(adj)) + ")" : "")), chip("تعديل يوم", false, () => pick("تعديل التاريخ الهجري حسب رؤية بلدك", ["-١ يوم", "بدون تعديل", "+١ يوم"], Math.max(-1, Math.min(1, adj)) + 1, i => { P.put("hijri_adj", i - 1); App.refresh(); })))),
      section("التذكير"), card(item("calendar", "كل تذكيرات المناسبات والصيام", "الوقت، وكل نوع لوحده، والتذكيرات الجاية", go(OccasionsScreen)), switchItem("bell", "تذكير بصيام الاثنين والخميس", "ليلة اليوم الساعة " + Occ.fmt(Occ.time()), "rem_mon_thu", false, re), switchItem("bell", "تذكير بالأيام البيض", null, "rem_white", true, re), switchItem("bell", "تذكير بعرفة وتاسوعاء وعاشوراء", "ليلة اليوم، حتى لو قفلت تذكير المناسبات", "rem_sunnah_fasts", true, re), switchItem("bell", "تذكير بصيام الست من شوال", td[1] === 10 ? "صمت " + num(Occ.shawwal()) + " من ٦ في شوال ده" : "يشتغل من ٢ شوال لحد ما تكمّل الستة", "rem_shawwal", true, re)),
      titled("book", "فضل صيام التطوع", null, vir.map(x => [h("div", { class: "acc b small", style: { marginTop: "8px" } }, x[0]), h("div", { class: "naskh" }, x[1])]), h("div", { class: "t3 small" }, "التواريخ الهجرية حسب تقويم أم القرى مع التعديل اليدوي، والعبرة برؤية بلدك.")),
      card(switchItem("bell", "تذكير بالسحور في رمضان", "قبل الفجر بـ ٥٠ دقيقة", "rem_suhoor", true, re), item("calendar", "إمساكية رمضان", null, go(ImsakiyaScreen))));
  }, { keepScroll: true, turn(d) { off += d; App.render(d); } }); return s;
}

const habitStreak = i => { let n = 0; const d = new Date(); if (!Track.habit(P.today(d), i)) d.setDate(d.getDate() - 1); while (n < 3650 && Track.habit(P.today(d), i)) { n++; d.setDate(d.getDate() - 1); } return n; };
function HabitsScreen() {
  const add = () => promptBox("عادة جديدة (مثلًا: قراءة سورة الملك)", "", false, v => { if (!v) return; const hb = Track.habits(); hb.push(v); P.put("habits", hb); App.refresh(); });
  return screen("العادات والسنن", () => { const hb = Track.habits(), td = P.today();
    return h("div", null, hb.map((x, i) => {
      const on = Track.habit(td, i), dots = []; for (let k = 6; k >= 0; k--) { const y = new Date(); y.setDate(y.getDate() - k); dots.push(h("i", { class: Track.habit(P.today(y), i) ? "on" : "" })); } let t = 0, held = false;
      const del = () => { held = true; vib(20); confirmBox("حذف العادة", "تحذف «" + x + "» من القائمة؟", "حذف", () => { hb.splice(i, 1); P.put("habits", hb); const d = new Date(); for (let k = 0; k < 400; k++) { const q = "hb_" + P.today(d), o = P.get(q, null); if (o) { const z = {}; Object.keys(o).forEach(j => { if (+j < i) z[j] = o[j]; else if (+j > i) z[j - 1] = o[j]; }); P.put(q, z); } d.setDate(d.getDate() - 1); } App.refresh(); }); };
      return h("div", { class: "card tap row center-y gap", onpointerdown: () => { held = false; t = setTimeout(del, 550); }, onpointerup: () => clearTimeout(t), onpointercancel: () => clearTimeout(t), onpointermove: e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(t); }, oncontextmenu: e => { e.preventDefault(); if (!held) { clearTimeout(t); del(); } }, onclick: () => { if (held) return; Track.setHabit(td, i, !on); if (!on) vib(20); App.refresh(); } }, h("span", { class: "cbox big" + (on ? " on" : "") }, on ? icon("done", 18) : null), h("div", { class: "flex" }, h("b", null, x), h("div", { class: "t3 small" }, "سلسلة: " + num(habitStreak(i)) + " يوم")), h("span", { class: "hdots" }, dots));
    }), h("div", { class: "t3 small pad" }, "اضغط على العادة لتسجيلها النهارده، واضغط مطوّل للحذف. زرار + فوق لإضافة عادة.")); }, { keepScroll: true, actions: () => [h("button", { class: "hbtn", "aria-label": "إضافة عادة", onclick: add }, icon("plus", 24))] });
}

// ---------- الحفظ والمراجعة ----------
// ---------- تقرير الأسبوع ----------
function WeeklyReport() {
  const DAYN = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
  const dayAt = back => { const d = new Date(); d.setDate(d.getDate() - back); return d; };
  const week = start => {
    const w = { prayers: 0, jamaah: 0, pages: 0, morning: 0, evening: 0, tasbih: 0, fasts: 0, habits: 0, hn: 0, hr: 0, prayDay: [], pageDay: [] };
    const log = Track.wirdLog(), hb = Track.habits(), HL = P.get("hz_log", {});
    for (let i = 6; i >= 0; i--) {
      const d = P.today(dayAt(start + i)), pc = Track.count(d);
      w.prayers += pc; w.prayDay.push(pc);
      for (let k = 0; k < 5; k++) if (Track.pray(d, k) === 2) w.jamaah++;
      const pg = log[d] || 0; w.pages += pg; w.pageDay.push(pg);
      if (P.get("adone_" + d + "_0", false)) w.morning++;
      if (P.get("adone_" + d + "_1", false)) w.evening++;
      w.tasbih += P.get("tsb_day_" + d, 0);
      const f = Track.fast(d); if (f >= 1 && f <= 4) w.fasts++; if (HL[d]) { w.hn += HL[d].n || 0; w.hr += HL[d].r || 0; }
      hb.forEach((_, k) => { if (Track.habit(d, k)) w.habits++; });
    }
    return w;
  };
  const stat = (ic, name, n, p, unit, extra) => card(h("div", { class: "row center-y gap" }, icon(ic, 26), h("div", { class: "flex" }, h("b", null, name), h("div", { class: "t2" }, num(n) + " " + unit + (extra ? " • " + extra : ""))),
    h("b", { style: { color: n > p ? "#2E9E5B" : n < p ? "#E08A1E" : "var(--text3)" } }, n > p ? "▲ " + num(n - p) : n < p ? "▼ " + num(p - n) : "زي اللي قبله")));
  const chart = (v, max) => card(h("div", { class: "wchart" }, v.map((x, i) => h("div", { class: "wcell" }, h("i", { style: { height: Math.min(100, x / Math.max(1, max) * 100) + "%" } }), h("small", null, DAYN[dayAt(6 - i).getDay()].slice(0, 3))))));
  return screen("تقرير الأسبوع", () => {
    const n = week(0), p = week(7);
    const total = n.prayers + n.pages + n.morning + n.evening + n.tasbih + n.fasts + n.habits + n.hn + n.hr;
    if (!total) return h("div", null, card(h("div", { class: "t2 small" }, "من " + DAYN[dayAt(6).getDay()] + " لحد النهارده"), body("لسه مفيش حاجة متسجلة الأسبوع ده. سجّل صلواتك وورد القرآن والأذكار من «المتابعة»، وهتلاقي هنا ملخص أسبوعك ومقارنته باللي قبله.")));
    let up = 0, down = 0;
    [[n.prayers, p.prayers], [n.pages, p.pages], [n.morning + n.evening, p.morning + p.evening], [n.hn + n.hr, p.hn + p.hr]].forEach(([a, b]) => { if (a > b) up++; else if (a < b) down++; });
    const sum = n.prayers === 35 ? "صلّيت الخمس صلوات كل يوم الأسبوع ده، ما شاء الله" : up && !down ? "أسبوعك أحسن من اللي قبله، ربنا يزيدك" : up >= down && up ? "فيه تقدّم في حاجات الأسبوع ده، كمّل" : down > up ? "الأسبوع ده أقل من اللي قبله، ولسه قدامك فرصة تعوّض" : "أسبوعك قريب من اللي قبله، ربنا يتقبّل";
    return h("div", null,
      card(h("div", { class: "t2" }, "من " + DAYN[dayAt(6).getDay()] + " لحد النهارده"), h("b", { style: { fontSize: "1.05em" } }, sum)),
      stat("mosque", "الصلوات", n.prayers, p.prayers, "من ٣٥", n.jamaah ? "منهم " + num(n.jamaah) + " في جماعة" : ""), chart(n.prayDay, 5),
      stat("book", "صفحات القرآن", n.pages, p.pages, "صفحة"), n.pages ? chart(n.pageDay, Math.max(...n.pageDay)) : null,
      stat("sun", "أذكار الصباح", n.morning, p.morning, "من ٧ أيام"), stat("moon", "أذكار المساء", n.evening, p.evening, "من ٧ أيام"),
      n.tasbih + p.tasbih ? stat("beads", "التسبيح", n.tasbih, p.tasbih, "تسبيحة") : null,
      n.fasts + p.fasts ? stat("moon", "الصيام", n.fasts, p.fasts, "يوم") : null,
      n.hn + n.hr + p.hn + p.hr ? [stat("star8", "حفظ جديد", n.hn, p.hn, "آية"), stat("repeat", "مراجعة الحفظ", n.hr, p.hr, "مقطع")] : null,
      n.habits + p.habits ? stat("done", "العادات اليومية", n.habits, p.habits, "مرة") : null,
      h("div", { class: "muted small pad" }, "الأرقام دي من اللي إنت سجّلته بس."));
  });
}
