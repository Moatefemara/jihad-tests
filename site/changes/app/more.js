"use strict";
/* المزيد: كل الأقسام، الجمعة، شاشة المسجد، رمضان، الزكاة، عمل الخير، صلة الرحم، محاسبة النفس، آية لحالك،
   الإنجازات، المسابقة، تحدي اليوم، ابنِ السورة، بطاقات المشاركة، الشرح المصوّر */

function MoreHome() {
  return screen("المزيد", () => h("div", null, tabHeader("المزيد", null),
    section("الصلاة"), grid3(tile("clock", "مواقيت الصلاة", go(TimesScreen)), tile("compass", "القبلة", go(QiblaScreen)), tile("mosque", "المساجد القريبة", openMosques),
      tile("pin", "الموقع", go(LocationScreen)), tile("mosque", "وضع الجمعة", go(FridayScreen)), tile("clock", "شاشة المسجد", go(MosqueScreen))),
    section("القرآن"), grid3(tile("book", "الحفظ والتسميع", go(HifzHome)), tile("headphones", "القرّاء والروايات", go(RecitersScreen)), tile("radio", "الإذاعات", go(RadioScreen)), tile("mic", "تعليم التجويد", go(TajweedHome)),
      tile("chart", "ملفي في التجويد", go(TajweedProfile)), tile("mic", "سمّع من أي مكان", go(TasmeeScreen)), tile("flag", "تحدي اليوم", go(DailyChallenge)), tile("grid", "ابنِ السورة", pickBuildSurah)),
    section("العلم والمعرفة"), grid3(tile("lecture", "المحاضرات", go(LecturesHome)), tile("podcasts", "البودكاست", go(PodcastsHome)), tile("layers", "المكتبة الإسلامية", go(LibraryHome)), tile("search", "المساعد الذكي", go(AssistantScreen)), tile("gift", "ركن الأطفال", go(KidsHome)), tile("mosque", "الشرح المصوّر", go(GuidesHome))),
    section("المواسم والمعاملات"), grid3(tile("calendar", "التقويم الهجري", go(CalendarScreen)), tile("moon", "وضع رمضان", go(RamadanHome)), tile("coins", "حاسبة الزكاة", go(ZakatScreen)), tile("chart", "حاسبة المواريث", go(MawarithScreen))),
    section("مع نفسك ومع الناس"), todayCard(),
    grid3(tile("hands", "عمل خير كل يوم", go(GoodDeedScreen)), tile("user", "صلة الرحم", go(KinScreen)), tile("check", "محاسبة النفس", go(HisabScreen)),
      tile("lamp", "آية لحالك", go(MoodScreen)), tile("trophy", "إنجازاتي", go(AchievementsScreen)), tile("flag", "المسابقات", go(QuizHub)), tile("film", "ريلز", go(ReelsScreen)), tile("palette", "بطاقات المشاركة", go(CardStudio))),
    section("التطبيق"), item("gear", "الإعدادات", "الألوان والوضع الليلي والأذان والتنبيهات", go(SettingsScreen)), item("info", "عن التطبيق", COPYRIGHT, go(AboutScreen)),
    IOS ? installCard() : null, item("globe", "صفحة جهاد على GitHub", "صور التطبيق والجديد في كل إصدار", () => openLink(GH)),
    item("download", "حمّل جهاد لأندرويد", IOS ? "لموبايلات أندرويد بس، مش بيتسطّب على الآيفون" : "أحدث نسخة من GitHub، ملف APK", () => openLink(GH + "/releases/latest/download/Jihad.apk")),
    IOS ? null : installCard()), { noHeader: true });
}

/** صفحة التطبيق على GitHub، ورابط التحميل بيمشي مع آخر إصدار لوحده */
const GH = "https://github.com/Moatefemara/jihad-app";
const openLink = u => h("a", { href: u, target: "_blank", rel: "noopener" }).click();

function openMosques() {
  const lat = P.get("lat", 30.0444), lng = P.get("lng", 31.2357);
  window.open("https://www.google.com/maps/search/" + encodeURIComponent("مسجد") + "/@" + lat + "," + lng + ",15z", "_blank");
}

/** كارت «معاك النهارده»: عمل الخير، صلة الرحم، ومحاسبة النفس في نظرة واحدة */
function todayCard() {
  const k = Social.todayDeed(), gd = Social.doneOn(P.today()), due = Social.kinDue().length, hs = Hisab.of(P.today());
  return card(h("div", { class: "small acc b" }, "معاك النهارده"), h("div", { class: "naskh", style: { padding: "2px 0 6px" } }, AD.deeds[k][1]),
    h("div", { class: "chips nowrap", style: { padding: 0 } }, chip(gd ? "✓ عملته" : "عملته", gd, () => { P.put("gd_done_" + P.today(), !gd); App.refresh(); }),
      chip(!Social.kin().length ? "صلة الرحم" : due ? "صلة الرحم: " + num(due) + " عليهم الدور" : "صلة الرحم ✓", due > 0, go(KinScreen)), chip(hs ? "المحاسبة: " + num(Hisab.count(P.today())) + " من " + num(AD.hisabQ.length) : "حاسب نفسك", false, go(HisabScreen))));
}

// ---------- الجمعة ----------
const FRI_SUNAN = [["ghusl", "الاغتسال"], ["tib", "التطيّب والسواك وأحسن الثياب"], ["early", "التبكير للمسجد"], ["kahf", "قراءة سورة الكهف"],
  ["salawat", "الإكثار من الصلاة على النبي ﷺ (١٠٠ على الأقل)"], ["khutba", "الإنصات للخطبة"], ["dua", "الدعاء في آخر ساعة بعد العصر"]];
function kahfStreak() {
  const d = new Date(), back = (d.getDay() - 5 + 7) % 7;
  d.setDate(d.getDate() - back);
  if (back === 0 && !P.get("kahf_done_" + P.today(d), false)) d.setDate(d.getDate() - 7);
  let n = 0;
  while (n < 520 && P.get("kahf_done_" + P.today(d), false)) { n++; d.setDate(d.getDate() - 7); }
  return n;
}
function inTime(ms) { let m = Math.max(1, Math.floor(ms / 60000)); const hh = Math.floor(m / 60); m %= 60; return (hh ? num(hh) + (hh === 1 ? " ساعة" : hh === 2 ? " ساعتين" : " ساعات") + (m ? " و" : "") : "") + (m ? num(m) + " دقيقة" : ""); }
function FridayScreen() {
  return screen("وضع الجمعة", () => lazy(() => Q.load(), () => {
    const d = new Date(), fri = d.getDay() === 5, left = (5 - d.getDay() + 7) % 7, k0 = Q.firstPageOfSurah(17), k1 = Q.firstPageOfSurah(18) - 1, tot = k1 - k0 + 1, day = P.today(), pg = P.get("kahf_" + day, []), read = pg.length, t = Prayer.today(), now = Date.now();
    if (fri && read >= tot) P.put("kahf_done_" + day, true); let rp = k0; for (let p = k0; p <= k1; p++) if (!pg.includes(p)) { rp = p; break; }
    const stk = kahfStreak(), goal = P.get("slw_goal", 300), sal = () => P.get("salawat_" + day, 0), dn = k => k === "kahf" ? read >= tot : k === "salawat" ? sal() >= 100 : !!P.get("fri_sn_" + day, {})[k], nD = FRI_SUNAN.filter(x => dn(x[0])).length, hs = !fri ? -2 : now < t[4] - 36e5 ? -1 : now < t[4] ? 0 : 1, re = v => { if (v) Adhan.askPermission(); Adhan.schedule(); };
    const cnt = h("div", { class: "acc center", style: { fontSize: "2.6em", fontWeight: 800, lineHeight: 1.3 } }, num(sal())), gb = h("div", null, bar(Math.min(1, sal() / goal))), top = h("small", { class: "muted" }, "اليوم " + num(sal()) + " من " + num(goal)), all = h("div", { class: "t3 small" }, "إجمالي ما سجّلته: " + num(P.get("salawat_total", 0)));
    return h("div", null, h("div", { class: "pat" }, h("b", { class: "pat-t blk" }, fri ? "جمعة مباركة" : "استعد ليوم الجمعة"), h("div", { class: "pat-s small" }, fri ? "خير يوم طلعت عليه الشمس" : "باقي " + num(left) + (left === 1 ? " يوم" : " أيام") + " على الجمعة")),
      titled("book", "سورة الكهف", fri ? num(read) + " من " + num(tot) + " صفحة" : null, h("div", { class: "row center-y gap" }, ringEl(fri ? read / tot : 0, fri ? num(Math.round(100 * read / tot)) + "٪" : "—", null, 82), h("div", { class: "flex body" }, fri ? "كل صفحة بتفتحها من الكهف في المصحف النهارده بتتسجّل لوحدها." : "يوم الجمعة الصفحات اللي بتقراها من الكهف بتتسجّل تلقائيًا.")), h("div", { class: "row gap" }, btn(rp === k0 ? "اقرأ الكهف" : "كمّل من صفحة " + num(rp + 1), true, () => App.push(QuranReader(rp)), "book"), btn("استمع", false, () => Player.playSurah(null, 18), "play")),
        stk > 0 ? h("div", { class: "small acc b", style: { marginTop: "8px" } }, "قريت الكهف كاملة " + num(stk) + (stk === 1 ? " جمعة" : stk === 2 ? " جمعتين ورا بعض" : " جمعات ورا بعض") + "، ربنا يتقبّل") : null),
      fri ? titled("check", "سنن الجمعة النهارده", num(nD) + " من " + num(FRI_SUNAN.length), bar(nD / FRI_SUNAN.length), FRI_SUNAN.map(([k, n]) => { const au = k === "kahf" || k === "salawat", on = dn(k); return h("div", { class: "srow" + (au ? "" : " tap"), onclick: au ? null : () => { const o = P.get("fri_sn_" + day, {}); o[k] = !on; P.put("fri_sn_" + day, o); vib(15); App.refresh(); } }, h("span", { class: on ? "acc" : "t3" }, icon(on ? "done" : "check", 22)), h("span", { class: "flex" + (on ? " t2" : "") }, n), au ? h("small", { class: "t3" }, "بيتعلّم لوحده") : null); })) : null,
      h("div", { class: "card" }, h("div", { class: "card-h" }, h("span", { class: "card-ic" }, icon("heart", 18)), h("b", null, "الصلاة على النبي ﷺ"), h("span", { class: "flex" }), top), cnt, h("button", { class: "salawat", "aria-label": "اضغط للصلاة على النبي ﷺ", onclick: () => { const v = sal() + 1; P.put("salawat_" + day, v); P.put("salawat_total", P.get("salawat_total", 0) + 1); vib(18); cnt.textContent = num(v); cnt.classList.remove("pop"); void cnt.offsetWidth; cnt.classList.add("pop"); top.textContent = "اليوم " + num(v) + " من " + num(goal); all.textContent = "إجمالي ما سجّلته: " + num(P.get("salawat_total", 0)); gb.replaceChildren(bar(Math.min(1, v / goal))); if (v % 100 === 0) toast("ما شاء الله، " + num(v)); } }, h("span", { class: "naskh" }, "اللهم صلِّ وسلِّم على نبينا محمد")), gb, h("div", { class: "chips" }, [100, 300, 500, 1000].map(g => chip("هدف " + num(g), goal === g, () => { P.put("slw_goal", g); App.refresh(); }))), all),
      titled("hands", "آخر ساعة بعد العصر", null, hs === 0 ? h("b", { class: "acc" }, "دلوقتي آخر ساعة من يوم الجمعة، باقي " + num(Math.floor((t[4] - now) / 6e4)) + " دقيقة على المغرب") : hs === -1 ? h("b", { class: "acc small" }, "بتبدأ بعد " + inTime(t[4] - 36e5 - now)) : null, body("الوقت التقريبي النهارده: من " + Prayer.fmt(t[4] - 36e5) + " لحد المغرب " + Prayer.fmt(t[4]) + ". وقت للدعاء بما تحب."), btn("أدعية من القرآن", false, () => App.push(DuasScreen()))),
      section("التذكيرات"), card(switchItem("bell", "تذكير صباح الجمعة", "الساعة ١٠ صباحًا: الكهف والصلاة على النبي ﷺ", "rem_friday", true, re), switchItem("bell", "تذكير بآخر ساعة بعد العصر", "قبل المغرب بساعة", "rem_friday_asr", true, re), switchItem("bell", "تذكير بالتبكير لصلاة الجمعة", "قبل الظهر بساعة ونص: الغسل والطيب والتبكير", "rem_friday_early", true, re)),
      titled("quote", "من سنن الجمعة", null, AD.friday.map(x => [h("div", { class: "acc b small", style: { marginTop: "8px" } }, x[0]), h("div", { class: "naskh" }, x[1])])));
  }), { keepScroll: true });
}

// ---------- شاشة المسجد ----------
const IQ_DEF = [20, 15, 15, 10, 15];
function MosqueScreen() {
  let el = null; const screen_ = window.screen;
  const s = {
    title: "شاشة المسجد", full: true, noHeader: true,
    build() {
      el = h("div", { class: "mosque" });
      draw();
      return h("div", { class: "mosque-wrap" }, el, h("div", { class: "mosque-bar" }, btn("خروج", false, () => App.pop()), btn("أوقات الإقامة", false, iqama), btn("تدوير الشاشة", false, turn)));
    },
    tick() { draw(); },
    onHide() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); },
  };
  async function turn() {
    const land = innerWidth > innerHeight; try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); await screen_.orientation.lock(land ? "portrait" : "landscape"); s._rot = false; }
    catch (e) { s._rot = !s._rot; el.classList.toggle("rot", s._rot); }
  }
  function iqama() {
    pick("أوقات الإقامة", FIVE.map((pi, i) => PNAMES[pi] + ": إقامة " + num(P.get("iq_" + i, IQ_DEF[i])) + " دقيقة بعد الأذان"), -1, i => promptBox("إقامة " + PNAMES[FIVE[i]] + " (بالدقائق)", P.get("iq_" + i, IQ_DEF[i]), true, v => { const n = parseInt(v, 10); if (n >= 0 && n < 90) P.put("iq_" + i, n); }));
  }
  function draw() {
    if (!el) return;
    const now = Date.now(), t = Prayer.today();
    let next = -1, nt = 0;
    for (let i = 0; i < 5; i++) if (t[FIVE[i]] > now) { next = i; nt = t[FIVE[i]]; break; }
    if (next < 0) { const [y, m, d] = Prayer.ymd(now); next = 0; nt = Prayer.forDay(...Prayer.addDays(y, m, d, 1))[0]; }
    let iq = -1, iqAt = 0;
    for (let i = 0; i < 5; i++) { const at = t[FIVE[i]], end = at + P.get("iq_" + i, IQ_DEF[i]) * 60000; if (now >= at && now < end) { iq = i; iqAt = end; } if (now >= end && now < end + 600000) iq = 10 + i; }
    const d = new Date();
    let l1, l2;
    if (iq >= 0 && iq < 10) { l1 = "الإقامة لصلاة " + PNAMES[FIVE[iq]] + " بعد"; l2 = Prayer.countdown(iqAt - now); }
    else if (iq >= 10) { l1 = "الصلاة قائمة"; l2 = "أغلق هاتفك واستوِ في الصف"; }
    else { l1 = "متبقٍ على أذان " + PNAMES[FIVE[next]]; l2 = Prayer.countdown(nt - now); }
    el.replaceChildren(h("div", { class: "m-clock" }, Prayer.fmt(now, true)), h("div", { class: "m-sec" }, num(String(d.getSeconds()).padStart(2, "0"))),
      h("div", { class: "m-hijri" }, Hijri.format(Hijri.today())), h("div", { class: "m-greg" }, Hijri.greg(...Prayer.ymd(now))),
      h("div", { class: "m-box" + (iq >= 0 && iq < 10 ? " gold" : "") }, h("div", null, l1), h("b", null, l2)),
      h("div", { class: "m-five" }, FIVE.map((pi, i) => h("div", { class: "m-p" + (i === next && iq < 0 ? " on" : "") }, h("small", null, PNAMES[pi]), h("b", null, Prayer.fmt(t[pi], true)), h("small", { class: "o6" }, "إقامة +" + num(P.get("iq_" + i, IQ_DEF[i])))))));
  }
  return s;
}

// ---------- عمل الخير وصلة الرحم ----------
const Social = {
  todayDeed() { const o = P.get("gd_pick_" + P.today(), -1); if (o >= 0) return o; return Math.floor(Date.now() / 86400000) * 7 % AD.deeds.length; },
  doneOn(d) { return !!P.get("gd_done_" + d, false); },
  streak() { let n = 0; const d = new Date(); if (!this.doneOn(P.today(d))) d.setDate(d.getDate() - 1); while (this.doneOn(P.today(d)) && n < 3650) { n++; d.setDate(d.getDate() - 1); } return n; },
  kin() { return P.get("kin", []); },
  kinDue() { const now = Date.now(); return this.kin().filter(k => now - (k.last || 0) >= k.every * 86400000); },
};

function GoodDeedScreen() {
  const s = screen("عمل خير كل يوم", () => {
    const k = Social.todayDeed(), done = Social.doneOn(P.today()), D = AD.deeds, dots = []; let m30 = 0; for (let i = 0; i < 30; i++) { const d = new Date(); d.setDate(d.getDate() - i); const on = Social.doneOn(P.today(d)); if (on) m30++; if (i < 7) dots.unshift(h("i", { class: on ? "on" : "" })); }
    const st = (v, l) => h("div", { class: "flex center" }, h("b", { class: "acc blk", style: { fontSize: "1.45em" } }, num(v)), h("small", { class: "t2" }, l));
    return h("div", null, card(h("small", { class: "acc b" }, "عمل النهارده • " + AD.deedCats[D[k][0]]), h("div", { class: "naskh", style: { fontSize: "1.4em", margin: "8px 0" } }, D[k][1]), h("div", { class: "row gap" }, btn(done ? "✓ عملته الحمد لله" : "عملته", !done, () => { P.put("gd_done_" + P.today(), !done); if (!done) vib(25); App.refresh(); }), done ? null : btn("اقترح غيره", false, () => { P.put("gd_pick_" + P.today(), (k + 5) % D.length); App.refresh(); }))),
      card(h("div", { class: "row" }, st(Social.streak(), "يوم متواصل"), st(m30, "في آخر ٣٠ يوم")), h("div", { class: "hdots big" }, dots)),
      AD.deedCats.map((c, ci) => [section(c), card(D.map((x, i) => x[0] !== ci ? null : h("div", { class: "srow" + (done || i === k ? "" : " tap"), onclick: done || i === k ? null : () => { P.put("gd_pick_" + P.today(), i); s._scroll = 0; App.refresh(); document.getElementById("main").scrollTop = 0; } }, h("i", { class: "ddot" + (i === k ? " on" : "") }), h("span", { class: "flex" + (i === k ? " acc b" : "") }, x[1]))))]), h("div", { class: "t3 small pad" }, "اضغط على أي عمل في القايمة لو حابب تختاره بدل عمل النهارده."));
  }, { keepScroll: true }); return s;
}
function KinScreen() {
  const EV = [[3, "كل ٣ أيام"], [7, "كل أسبوع"], [14, "كل أسبوعين"], [30, "كل شهر"], [60, "كل شهرين"]], save = l => { P.put("kin", l); App.refresh(); }, since = k => k.last ? Math.floor((new Date(P.today()) - new Date(P.today(new Date(k.last)))) / 864e5) : 9999, din = k => k.every - since(k), sT = d => d >= 9999 ? "لسه متسجلش تواصل" : d === 0 ? "تواصلت النهارده" : d === 1 ? "آخر تواصل امبارح" : "آخر تواصل من " + num(d) + " يوم", next = f => setTimeout(f, 80);
  const add = () => promptBox("اسم الشخص (مثلًا: خالتي سعاد)", "", false, n => { if (!n || !n.trim()) return; next(() => pick("صلة القرابة", AD.kinRels, 0, r => next(() => pick("تحب تتواصل معاه كل قد إيه؟", EV.map(e => e[1]), 1, e => save(Social.kin().concat({ n: n.trim(), r, every: EV[e][0], last: 0 })))))); });
  return screen("صلة الرحم", () => {
    const l = Social.kin(), due = l.filter(k => din(k) <= 0).length, L = l.map((k, i) => [k, i]).sort((a, b) => din(a[0]) - din(b[0])), ok = k => { k.last = Date.now(); vib(25); toast("جزاك الله خيرًا"); save(l); };
    const menu = (k, i) => pick(k.n, ["تواصلت النهارده", "غيّر المدة", "احذف"], -1, a => { if (a === 0) ok(k); else if (a === 1) next(() => pick("كل قد إيه؟", EV.map(e => e[1]), EV.findIndex(e => e[0] === k.every), e => { k.every = EV[e][0]; save(l); })); else next(() => confirmBox("حذف", "تحذف " + k.n + " من القايمة؟", "احذف", () => save(l.filter((_, j) => j !== i)))); });
    return h("div", null, card(h("div", { class: "naskhb deep", style: { fontSize: "1.15em", lineHeight: 2 } }, qtext("﴿وَٱتَّقُواْ ٱللَّهَ ٱلَّذِي تَسَآءَلُونَ بِهِۦ وَٱلۡأَرۡحَامَ﴾ [النساء: ١]")), h("div", { class: due ? "acc b small" : "t2 small", style: { margin: "8px 0" } }, !l.length ? "ضيف أهلك وقرايبك وحدد كل قد إيه تحب تتواصل معاهم، وأنا أفكرك مين عليه الدور." : due ? num(due) + " محتاج تتواصل معاهم" : "كله تمام، مفيش حد عليه الدور النهارده."), btn("ضيف شخص", true, add)),
      l.length ? [card(L.map(([k, i]) => { const d = din(k), on = d <= 0; return h("div", { class: "srow tap", onclick: () => menu(k, i) }, h("span", { class: "kav" + (on ? " on" : "") }, k.n[0]), h("div", { class: "flex" }, h("b", null, k.n), h("div", { class: "t2 small" }, AD.kinRels[k.r] + " • " + (EV.find(e => e[0] === k.every) || EV[1])[1]), h("div", { class: "small " + (on ? "acc b" : "t3") }, sT(since(k)) + (on ? " • عليه الدور" : " • بعد " + num(d) + " يوم"))), h("button", { class: "chip", onclick: e => { e.stopPropagation(); ok(k); } }, "تواصلت")); })), h("div", { class: "t3 small pad" }, "اضغط على الاسم لتعديل المدة أو الحذف. البيانات دي محفوظة على موبايلك بس.")] : null);
  }, { keepScroll: true });
}

// ---------- محاسبة النفس ----------
const Hisab = {
  of(d) { return P.get("hs_" + d, ""); },
  count(d) { const s = this.of(d); let n = 0; for (const c of s) if (c === "1") n++; return n; },
  streak() { let n = 0; const d = new Date(); if (!this.of(P.today(d))) d.setDate(d.getDate() - 1); while (this.of(P.today(d)) && n < 3650) { n++; d.setDate(d.getDate() - 1); } return n; },
};
/** أذكار الصباح والمساء لما تخلص بتتعلّم في محاسبة النفس */
function hisabAdhkar(ci) { if (!adhkarDone(0) && !adhkarDone(1)) return; const d = P.today(), i = AD.hisabQ.findIndex(q => /أذكار الصباح/.test(q)), s = (Hisab.of(d) || "0".repeat(AD.hisabQ.length)).split(""); if (i >= 0) { s[i] = "1"; P.put("hs_" + d, s.join("")); } }
function HisabScreen() {
  let day = P.today();
  return screen("محاسبة النفس", () => lazy(() => Q.load(), () => {
    const N = AD.hisabQ.length, st = (Hisab.of(day) || "0".repeat(N)).split(""), a = Q.idx(59, 18), y = new Date(); y.setDate(y.getDate() - 1); const yd = P.today(y), dt = new Date(day + "T12:00"), pc = Track.count(day), wp = Track.wirdLog()[day] || 0, az = [P.get("adone_" + day + "_0", false) ? "أذكار الصباح" : "", P.get("adone_" + day + "_1", false) ? "أذكار المساء" : ""].filter(Boolean).join("، "), hint = ["سجلت " + num(pc) + " من ٥ في متابعة الصلاة", wp ? "قرأت " + num(wp) + " صفحة" : "", az ? "خلّصت: " + az : ""], rate = P.get("hs_rate_" + day, -1), note = P.get("hs_note_" + day, ""), touch = () => { if (!Hisab.of(day)) P.put("hs_" + day, st.join("")); };
    const cells = []; for (let i = 29; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = P.today(d), v = Hisab.of(k) ? .25 + .75 * Hisab.count(k) / N : 0; cells.push(h("i", { style: { background: v ? "color-mix(in srgb,var(--primary) " + Math.round(v * 100) + "%,transparent)" : "color-mix(in srgb,var(--text3) 14%,transparent)" } })); }
    return h("div", null, h("div", { class: "pat center" }, qtext("﴿" + Q.ayahText(a) + "﴾"), h("small", { style: { opacity: .8 } }, Q.ref(a)), h("div", { class: "small", style: { opacity: .87, marginTop: "8px" } }, "«حاسِبوا أنفسكم قبل أن تُحاسَبوا»: يُروى عن عمر بن الخطاب رضي الله عنه، ذكره الترمذي عقب الحديث (2459).")),
      h("div", { class: "chips" }, chip("النهارده", day === P.today(), () => { day = P.today(); App.refresh(); }), chip("امبارح", day === yd, () => { day = yd; App.refresh(); })),
      titled("check", "أسئلة الليلة", num(st.filter(x => x === "1").length) + " من " + num(N), AD.hisabQ.map((q, i) => { const on = st[i] === "1"; return h("div", { class: "srow tap", "aria-label": q + (on ? "، تم" : "، لم يتم"), onclick: () => { st[i] = on ? "0" : "1"; P.put("hs_" + day, st.join("")); vib(10); App.refresh(); } }, h("span", { class: "cbox rd" + (on ? " on" : "") }, icon(on ? "done" : "plus", 16)), h("div", { class: "flex" }, h("div", { class: on ? "b" : "" }, q), hint[i] ? h("small", { class: "t3" }, hint[i]) : null)); })),
      titled("heart", "يومك مع الله كان", null, h("div", { class: "chips" }, AD.hisabRate.map((r, i) => chip(r, rate === i, () => { P.put("hs_rate_" + day, i); touch(); App.refresh(); }))), item("note", note ? "ملاحظتي" : "اكتب ملاحظة أو نية لبكرة", note || "خاصة بيك وبتتحفظ على جهازك بس", () => promptBox("ملاحظة الليلة (مثلًا: هصلي الضحى بكرة إن شاء الله)", note, false, v => { P.put("hs_note_" + day, (v || "").trim()); touch(); App.refresh(); }))),
      titled("chart", "آخر ٣٠ يوم", "متتالية: " + num(Hisab.streak()) + " يوم", h("div", { class: "hs30" }, cells), h("div", { class: "t3 small" }, "كل مربع يوم، ولونه أغمق كل ما أنجزت أكتر. الأحدث تحت على الشمال.")),
      card(switchItem("bell", "تذكير بالمحاسبة", "بعد العشاء بساعة ونص، وجهاد مفتوح", "rem_hisab", false, v => { if (v) Adhan.askPermission(); Adhan.schedule(); })));
  }), { keepScroll: true });
}

// ---------- آية لحالك ----------
function MoodScreen() {
  let mood = -1, k = 0;
  return screen("آية لحالك", () => lazy(() => Promise.all([Q.load(), Q.loadTafsir()]), () => {
    const out = [h("div", { class: "body pad" }, "حالك إيه دلوقتي؟ اختار وهنفتحلك آية من كتاب الله تناسبه، بنصها من المصحف وتفسيرها."),
      h("div", { class: "chips pad" }, AD.moods.map((m, i) => chip(m, i === mood, () => { mood = i; k = Math.floor(Math.random() * AD.moodAyat[i].length); App.refresh(); })))];
    if (mood >= 0) {
      const r = AD.moodAyat[mood][k], a = Q.idx(r[0], r[1]);
      out.push(h("div", { class: "card pop" }, h("div", { class: "t2 acc" }, "لما تكون " + AD.moods[mood]), qtext("﴿" + Q.ayahText(a) + "﴾", "big"), h("div", { class: "t2" }, Q.ref(a)),
        h("div", { class: "naskh small" }, "التفسير الميسر: " + Q.tafsir[a]),
        h("div", { class: "row gap wrap" }, btn("آية تانية", true, () => { k = (k + 1) % AD.moodAyat[mood].length; App.refresh(); }, "refresh"), btn("في المصحف", false, () => App.push(QuranReader(Q.pageOfAyah(a), a)), "book"), btn("مشاركة", false, () => share("﴿" + Q.ayahText(a) + "﴾\n" + Q.ref(a)), "share"))));
    }
    out.push(h("div", { class: "muted small pad" }, "الآيات للتذكير والطمأنينة، والنص من مصحف المدينة (رواية حفص) والتفسير الميسر. لو حالك صعب فعلًا، كلّم حد بتثق فيه أو مختص."));
    return h("div", null, out);
  }));
}

// ---------- الإنجازات ----------
function achList() {
  const ls = Object.keys(localStorage), sum = (re, f) => { let n = 0; for (const k of ls) if (re.test(k)) try { n += f(JSON.parse(localStorage.getItem(k)), k) || 0; } catch (e) {} return n; }; let fs = 0; for (let t = 1; t <= 4; t++) fs += fastCount(t, 365);
  const g = AD.guides.filter((x, i) => P.get("cart_done_" + i, false) || P.get("gd_" + i, 0) >= x.st.length - 1).length;
  return [["book", "ختم القرآن", "أتمّ ختمة كاملة بمتابعة الورد", P.get("khatmat", 0), [1, 3, 10]], ["calendar", "صاحب الورد", "أيام قرأت فيها وردك", Object.keys(Track.wirdLog()).length, [7, 30, 100]], ["mosque", "المحافظ على الصلاة", "أطول سلسلة أيام بالصلوات الخمس", Track.streak(), [7, 30, 100]], ["beads", "الذاكر", "إجمالي التسبيح في السبحة", P.get("tsb_total", 0), [1000, 10000, 100000]], ["mic", "الحافظ", "آيات حفظتها في خطة الحفظ", Hifz.memAyahs(), [50, 500, 2000]],
    ["repeat", "المُجوِّد", "آيات أتقنت ترديدها خلف القارئ (٨٠٪ فأكثر)", Object.values(P.get("tjc_best", {})).filter(v => v >= 80).length, [10, 100, 500]], ["moon", "الصائم", "أيام صيام مسجلة خلال سنة", fs, [10, 40, 80]], ["check", "المحاسِب لنفسه", "أيام متتالية في محاسبة النفس", Hisab.streak(), [3, 7, 30]], ["film", "طالب العلم", "شروحات مصورة أتممتها", g, [1, 3, AD.guides.length]], ["user", "قارئ القصص", "قصص الأنبياء والصالحين اللي قرأتها", Object.keys(P.get("story_read", {})).length, [5, 15, 30]], ["trophy", "المتسابق", "أعلى نتيجة في مسابقة جهاد (من ١٠)", P.get("quiz_best", 0), [6, 8, 10]],
    ["flag", "صاحب التحدي", "أطول سلسلة أيام في تحدي اليوم", P.get("dc_best_streak", 0), [3, 7, 30]], ["star", "نجوم المراحل", "نجوم جمعتها في مراحل المسابقات", QuizBank.starSum(), [10, 50, 120]], ["calendar", "صاحب العزم", "تحديات كمّلت أيامها للآخر", Goals.medals().length, [1, 5, 15]], ["grid", "باني السور", "سور بنيتها كاملة كلمة كلمة", Object.keys(P.get("bs_done", {})).length, [1, 10, 37]], ["layers", "قارئ التراث", "أبواب قرأتها في كتب التراث", sum(/bk_seen_/, v => +v + 1), [10, 100, 500]], ["clock", "المؤرّخ", "أعلى نتيجة في ترتيب أحداث التاريخ", P.get("hq_best", 0), [100, 160, 200]], ["drop", "الصلاة على النبي ﷺ", "إجمالي الصلاة على النبي في وضع الجمعة", P.get("salawat_total", 0), [100, 1000, 10000]]];
}
function AchievementsScreen() {
  const MC = ["#B08D57", "#A9B4BF", "#E3B341"], MN = ["برونزي", "فضي", "ذهبي"]; let seen = null;
  return screen("إنجازاتي", () => {
    const L = achList(), lv = x => x[4].filter(v => x[3] >= v).length, got = L.reduce((a, x) => a + lv(x), 0), tot = L.length * 3; if (seen === null) seen = P.get("ach_seen", ""); P.put("ach_seen", L.map((x, i) => i + ":" + lv(x)).join(",") + ",");
    return h("div", null, h("div", { class: "pat center" }, h("span", { style: { color: "#E3B341" } }, icon("trophy", 42)), h("b", { class: "pat-t blk" }, num(got) + " من " + num(tot) + " وسام"), h("div", { class: "pat-s small" }, "الإنجازات بتتحسب من استخدامك لجهاد على جهازك. الهدف الاستمرار مش المنافسة، و«أحب الأعمال إلى الله أدومها وإن قلّ» (البخاري 6464، مسلم 783).")),
      L.map((x, i) => { const l = lv(x), tg = x[4][Math.min(l, 2)], pv = l ? x[4][l - 1] : 0, c = l ? MC[l - 1] : "var(--text3)", r = ringEl(l >= 3 ? 1 : Math.max(0, (x[3] - pv) / Math.max(1, tg - pv)), "", null, 58); r.style.setProperty("--primary", c); r.classList.add("achr"); r.append(h("span", { class: "achi", style: { color: c } }, icon(x[0], 22))); return h("div", { class: "card row center-y gap" }, r, h("div", { class: "flex" }, h("b", null, x[1] + (l ? " • " + MN[l - 1] : "") + (l && !(seen || "").includes(i + ":" + l + ",") ? "  ✦ جديد" : "")), h("div", { class: "t2 small" }, x[2]), h("small", { class: "acc b" }, l >= 3 ? "وصلت لأعلى مستوى: " + num(x[3]) : num(x[3]) + " من " + num(tg) + " للمستوى " + MN[l]))); }));
  });
}

// ---------- مسابقة جهاد ----------
function shuffleQ(q, opts, cor) { for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; } q.opts = opts; q.ans = opts.indexOf(cor); return q; }
const QuizGen = {
  rnd(n) { return Math.floor(Math.random() * n); },
  ayah(min, max) { for (let k = 0; k < 40; k++) { const a = this.rnd(Q.AYAHS), l = Q.ayahText(a).length; if (l >= min && l <= max) return a; } return this.rnd(Q.AYAHS); },
  whichSurah() { const a = this.ayah(40, 170), s = Q.surahOfAyah(a), cor = Q.plain(s), o = [cor]; while (o.length < 4) { const n = Q.plain(Math.max(0, Math.min(113, s + this.rnd(21) - 10))); if (!o.includes(n)) o.push(n); } return shuffleQ({ q: "من أي سورة هذه الآية؟", body: "﴿" + Q.ayahText(a) + "﴾", qb: true, ex: Q.ref(a) + "، من نص المصحف." }, o, cor); },
  complete() {
    let a = -1, w; for (let k = 0; k < 30; k++) { const c = this.ayah(35, 160); const ww = Q.ayahText(c).split(" "); if (ww.length >= 7) { a = c; w = ww; break; } } if (a < 0) return null;
    const cor = w.slice(-3).join(" "), o = [cor]; let g = 0; while (o.length < 4 && g++ < 50) { const x = Q.ayahText(this.ayah(35, 200)).split(" "); if (x.length < 5) continue; const e = x.slice(-3).join(" "); if (!o.includes(e)) o.push(e); }
    return o.length < 4 ? null : shuffleQ({ q: "أكمل الآية الكريمة", body: "﴿" + w.slice(0, -3).join(" ") + " ...﴾", qb: true, ex: Q.ref(a) + "." }, o, cor);
  },
  count() { const s = this.rnd(114), n = Q.surahs[s][2], cor = num(n), o = [cor]; while (o.length < 4) { const d = n + (Math.random() < .5 ? 1 : -1) * (1 + this.rnd(Math.max(3, Math.floor(n / 6)))); if (d > 2 && !o.includes(num(d))) o.push(num(d)); } return shuffleQ({ q: "كم عدد آيات سورة " + Q.plain(s) + "؟", ex: "سورة " + Q.plain(s) + " " + num(n) + " آية بعدّ المصحف (رواية حفص، العدّ الكوفي)." }, o, cor); },
  makki() { const s = this.rnd(114); return { q: "سورة " + Q.plain(s) + ": مكية ولا مدنية؟", opts: ["مكية", "مدنية"], ans: Q.surahs[s][1] === "makki" ? 0 : 1, ex: "حسب بيانات مصحف المدينة، وفي بعض السور خلاف بين العلماء." }; },
  order() { const s = this.rnd(114), cor = num(s + 1), o = [cor]; while (o.length < 4) { const d = s + 1 + (Math.random() < .5 ? 1 : -1) * (1 + this.rnd(8)); if (d >= 1 && d <= 114 && !o.includes(num(d))) o.push(num(d)); } return shuffleQ({ q: "ما ترتيب سورة " + Q.plain(s) + " في المصحف؟", ex: "سورة " + Q.plain(s) + " هي السورة رقم " + cor + " في ترتيب المصحف." }, o, cor); },
  nextStep() {
    const g = AD.guides[[2, 3, 4, 5][this.rnd(4)]], clean = t => t.replace(/^[٠-٩0-9]+\.\s*/, ""); if (!g || g.st.length < 5) return null;
    const i = 1 + this.rnd(g.st.length - 2), cor = clean(g.st[i + 1][0]), o = [cor]; let gd = 0; while (o.length < 4 && gd++ < 40) { const j = this.rnd(g.st.length), x = clean(g.st[j][0]); if (j !== i && !o.includes(x)) o.push(x); }
    return o.length < 4 ? null : shuffleQ({ q: "في «" + g.n + "»: إيه اللي بييجي بعد «" + clean(g.st[i][0]) + "»؟", ex: "من «الشرح المصوّر»، والمصدر: " + g.st[i + 1][2] }, o, cor);
  },
};
function QuizScreen() {
  let round = null, idx = 0, score = 0, chosen = -1, cat = 0, cn = false; const CATS = ["منوّع", "القرآن", "العبادات"];
  const fresh = () => { round = []; idx = score = 0; chosen = -1; cn = false; let g = 0; const f = ["whichSurah", "complete", "count", "makki", "order", "nextStep"]; while (round.length < 10 && g++ < 80) { const t = cat === 1 ? QuizGen.rnd(5) : cat === 2 ? 5 : QuizGen.rnd(6); try { const q = QuizGen[f[t]](); if (q && !round.some(x => x.q === q.q && x.body === q.body)) round.push(q); } catch (e) {} } };
  return screen("مسابقة جهاد", () => lazy(() => Q.load(), () => {
    if (!round) return h("div", null, h("div", { class: "pat center" }, h("span", { style: { color: "#E3B341" } }, icon("trophy", 46)), h("b", { class: "pat-t blk" }, "١٠ أسئلة من محتوى جهاد"), h("div", { class: "pat-s small" }, "الأسئلة بتتولّد من نص المصحف وبيانات السور وخطوات الشرح المصوّر، فكل إجابة ليها مصدر جوّه جهاد.")), h("div", { class: "chips" }, CATS.map((c, i) => chip(c, i === cat, () => { cat = i; App.refresh(); }))), h("div", { class: "pad" }, btn("ابدأ المسابقة", true, () => { fresh(); App.refresh(); }, "play")), h("div", { class: "t2 small pad" }, "أعلى نتيجة: " + num(P.get("quiz_best", 0)) + " من ١٠ • إجمالي الإجابات الصحيحة: " + num(P.get("quiz_total", 0))));
    if (idx >= round.length) { const best = !cn ? score > P.get("quiz_best", 0) : round.best; if (!cn) { cn = true; round.best = best; if (best) P.put("quiz_best", score); P.put("quiz_total", P.get("quiz_total", 0) + score); }
      return h("div", null, h("div", { class: "card center" }, h("div", { style: { display: "flex", justifyContent: "center" } }, ringEl(score / round.length, num(score) + "/" + num(round.length), null, 130)), h("b", { class: "acc blk", style: { fontSize: "1.1em", marginTop: "10px" } }, (score >= 9 ? "ما شاء الله! أداء ممتاز" : score >= 6 ? "أحسنت، كمّل" : "ولا يهمك، كل جولة بتتعلم فيها") + (best ? " • رقم قياسي جديد" : ""))), h("div", { class: "row gap pad" }, btn("جولة جديدة", true, () => { fresh(); App.refresh(); }), btn("رجوع", false, () => { round = null; App.refresh(); }))); }
    const q = round[idx], qc = q.qb && q.q.startsWith("أكمل") ? " quran" : "";
    return h("div", null, h("div", { class: "row pad" }, h("span", { class: "flex t2" }, "سؤال " + num(idx + 1) + " من " + num(round.length)), h("b", { class: "acc" }, "النتيجة " + num(score))), h("div", { class: "padx" }, bar(idx / round.length)), card(h("b", null, q.q), q.body ? qtext(q.body, "big") : null),
      h("div", { class: "opts pad" }, q.opts.map((x, i) => h("button", { class: "qopt" + qc + (chosen >= 0 ? (i === q.ans ? " ok" : i === chosen ? " no" : "") : ""), onclick: () => { if (chosen >= 0) return; chosen = i; if (i === q.ans) { score++; vib(12); } else vib(40); App.refresh(); } }, x))), chosen >= 0 ? [card(h("b", { class: "acc" }, chosen === q.ans ? "إجابة صحيحة ✓" : "الإجابة الصحيحة: " + q.opts[q.ans]), h("div", { class: "t2 small" }, q.ex)), h("div", { class: "pad" }, btn(idx + 1 < round.length ? "السؤال التالي" : "شوف النتيجة", true, () => { idx++; chosen = -1; App.refresh(); document.getElementById("main").scrollTop = 0; }))] : null);
  }));
}

// ---------- تحدي اليوم وابنِ السورة ----------
const seedRnd = s => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; x = x % 2147483646 + 1; return n => { x = x * 16807 % 2147483647; return Math.floor((x - 1) / 2147483646 * n); }; }, mixBy = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, ayW = a => Q.ayahText(a).split(" ");
const Challenge = {
  doneToday() { return P.get("dc_last", "") === P.today(); }, streak() { const l = P.get("dc_last", ""), y = new Date(); y.setDate(y.getDate() - 1); return l === P.today() || l === P.today(y) ? P.get("dc_streak", 0) : 0; }, own() { return Object.keys(Hifz.mem()).length >= 25; },
  ayat(r) {
    let pool = []; if (this.own()) pool = Object.keys(Hifz.mem()).map(Number); else { for (let i = Q.surahFirst[66]; i < Q.AYAHS; i++) pool.push(i); pool.push(Q.idx(2, 255)); for (let i = 0; i < 7; i++) pool.push(i); } const nx = c => c + 1 < Q.AYAHS && Q.surahOfAyah(c + 1) === Q.surahOfAyah(c), out = [];
    for (let s = 0; s < 5; s++) { let b = pool[r(pool.length)]; for (let t = 0; t < 40; t++) { const c = pool[r(pool.length)], n = Q.wordEnd(c) - Q.ayahStarts[c]; if ((s !== 4 || nx(c) && Q.surahs[Q.surahOfAyah(c)][2] >= 4) && (s !== 0 && s !== 3 || n >= 4 && n <= 11) && (s !== 1 || n >= 6 && n <= 20)) { b = c; break; } } if (s === 4 && !nx(b)) b = Q.surahFirst[66]; out.push(b); } return out;
  },
};
const KIND = ["رتّب كلمات الآية", "أكمل الآية", "من أي سورة؟", "رتّب كلمات الآية", "إيه الآية اللي بعدها؟"];
/** لعبة ترتيب الكلمات: الكلمة المكررة تتقبل أي واحدة منها */
function wordOrder(w, from, to, seed, done) {
  const r = seedRnd(seed), L = []; for (let i = from; i < to; i++) L.push(w[i]); const sh = mixBy(L.map((x, i) => i), r); let pos = 0, bad = 0; const got = h("div", { class: "wflow got qtext" }, from > 0 ? "… " : ""), pool = h("div", { class: "wflow c" });
  sh.forEach(i => { const b = h("button", { class: "wchip quran", onclick: () => { if (L[i] === L[pos]) { got.append(h("span", { class: "wgot" }, L[i] + " ")); b.remove(); pos++; vib(10); if (pos === L.length) setTimeout(() => done(bad), 350); } else { bad++; vib([30, 40, 30]); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake", "no"); setTimeout(() => b.classList.remove("no"), 500); } } }, L[i]); pool.append(b); }); return h("div", null, got, pool);
}
/** اختيارات: الغلط بيتعلّم وبتكمّل لحد الصح */
function wordChoices(op, right, quran, done) { let bad = 0, fin = false; return h("div", { class: "opts" }, op.map(o => h("button", { class: "qopt" + (quran ? " quran" : ""), onclick: e => { if (fin) return; const b = e.currentTarget; if (o === right) { fin = true; b.classList.add("ok"); vib(15); setTimeout(() => done(bad), 650); } else if (!b.classList.contains("no")) { bad++; b.classList.add("no", "shake"); vib([30, 40, 30]); } } }, o))); }
function DailyChallenge() {
  let ay = null, step = 0, pts = 0, bad = 0, just = false; const r = seedRnd(P.today() + "j7");
  const fin = () => { if (Challenge.doneToday()) return; const y = new Date(); y.setDate(y.getDate() - 1); const st = P.get("dc_last", "") === P.today(y) ? P.get("dc_streak", 0) + 1 : 1; P.put("dc_streak", st); P.put("dc_best_streak", Math.max(st, P.get("dc_best_streak", 0))); P.put("dc_last", P.today()); P.put("dc_days", P.get("dc_days", 0) + 1); P.put("dc_total", P.get("dc_total", 0) + pts); P.put("dc_pts_" + P.today(), pts); just = true; };
  const next = m => { pts += Math.max(2, 10 - 3 * m); bad += m; step++; if (step >= 5) fin(); App.refresh(); };
  return screen("تحدي اليوم", () => lazy(() => Q.load(), () => {
    if (step >= 5 || Challenge.doneToday() && step === 0) {
      const st = Challenge.streak(), p = just ? pts : P.get("dc_pts_" + P.today(), 0), c = []; for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const v = P.get("dc_pts_" + P.today(d), -1); c.push(h("i", { style: { background: v < 0 ? "color-mix(in srgb,var(--text3) 25%,transparent)" : "color-mix(in srgb,var(--primary) " + Math.round(35 + 65 * Math.min(1, v / 50)) + "%,transparent)" } })); }
      return h("div", null, h("div", { class: "pat center" + (just ? " pop" : "") }, h("b", { class: "blk", style: { fontSize: "2.4em" } }, num(st)), h("b", null, st === 1 ? "أول يوم في السلسلة، كمّل بكرة" : "يوم ورا بعض في تحدي اليوم"), h("div", { class: "small", style: { opacity: .87 } }, "نتيجة النهارده: " + num(p) + " من " + num(50) + (just && !bad ? " • من غير ولا غلطة" : ""))),
        titled("calendar", "آخر أسبوعين", null, h("div", { class: "dc14" }, c), h("div", { class: "t2 small" }, "أطول سلسلة: " + num(P.get("dc_best_streak", 0)) + " يوم • إجمالي النقاط: " + num(P.get("dc_total", 0)))), titled("star8", "عاوز تتمرّن أكتر؟", null, item("grid", "ابنِ السورة كلمة كلمة", "رتّب كلمات آيات سورة تختارها بالترتيب، تساعدك تثبّت الحفظ", pickBuildSurah), item("flag", "مسابقة جهاد", "أسئلة منوعة في القرآن والعبادات", go(QuizScreen)), item("clock", "رتّب أحداث التاريخ", "من الأقدم للأحدث", go(HistoryOrder))), h("div", { class: "t3 small pad center" }, "التحدي الجاي بيفتح بكرة إن شاء الله."));
    }
    if (!ay) ay = Challenge.ayat(r); const a = ay[step], w = ayW(a), s = Q.surahOfAyah(a), n = Q.surahs[s][2], full = () => qtext(Q.ayahText(a) + " " + Q.endMark(Q.ayahNo(a)), "big"), sub = t => h("div", { class: "t2 small", style: { margin: "8px 0" } }, t); let c;
    if (step === 0 || step === 3) c = [sub("اضغط الكلمات بالترتيب الصحيح"), wordOrder(w, 0, w.length, P.today() + step, next)];
    else if (step === 1) { const hf = Math.floor(w.length / 2), rt = w.slice(hf).join(" "), op = [rt]; for (let t = 0; t < 60 && op.length < 3; t++) { const o = n < 4 ? Math.max(0, Math.min(Q.AYAHS - 1, a + r(40) - 20)) : Q.surahFirst[s] + r(n); if (o === a) continue; const ow = ayW(o); if (ow.length < 4) continue; const x = ow.slice(Math.floor(ow.length / 2)).join(" "); if (!op.includes(x)) op.push(x); } c = [qtext(w.slice(0, hf).join(" ") + " …", "big"), sub("اختار التكملة الصحيحة"), wordChoices(mixBy(op, r), rt, true, next)]; }
    else if (step === 2) { const rt = "سورة " + Q.plain(s), op = [rt]; while (op.length < 4) { const x = "سورة " + Q.plain(Math.max(0, Math.min(113, s + r(15) - 7))); if (!op.includes(x)) op.push(x); } c = [full(), wordChoices(mixBy(op, r), rt, false, next)]; }
    else { const sh = x => { const z = ayW(x); return z.slice(0, 8).join(" ") + (z.length > 8 ? " …" : ""); }, rt = sh(a + 1), op = [rt]; for (let t = 0; t < 60 && op.length < 3; t++) { const o = Q.surahFirst[s] + r(n); if (o === a || o === a + 1) continue; const x = sh(o); if (!op.includes(x)) op.push(x); } c = [full(), sub("اختار الآية اللي بعدها في سورة " + Q.plain(s)), wordChoices(mixBy(op, r), rt, true, next)]; }
    return h("div", null, card(h("div", { class: "row center-y" }, h("b", { class: "flex small" }, "سؤال " + num(step + 1) + " من ٥ • " + KIND[step]), h("b", { class: "acc small" }, num(pts) + " نقطة")), bar(step / 5)), h("div", { class: "card" }, c), h("div", { class: "t3 small pad" }, "الأسئلة من " + (Challenge.own() ? "الآيات اللي حفظتها في خطة الحفظ" : "جزء تبارك وجزء عمّ والفاتحة وآية الكرسي") + "، وبتتغير كل يوم."));
  }));
}
function pickBuildSurah() { Q.load().then(() => pick("اختار السورة", Q.surahs.map((x, i) => num(i + 1) + ". سورة " + Q.plain(i)), P.get("bs_last", 0), s => { P.put("bs_last", s); App.push(BuildSurah(s)); })); }
function BuildSurah(s) {
  const f = Q.surahFirst[s], N = Q.surahs[s][2], SZ = 9; let ay = P.get("bs_pos_" + s, f), ch = 0, bad = 0, k = 0; if (ay < f || ay > f + N) ay = f;
  return screen("ابنِ سورة " + Q.plain(s), () => {
    const dn = ay - f, hd = card(h("b", { class: "small" }, "الآية " + num(Math.min(dn + 1, N)) + " من " + num(N) + " • أخطاء: " + num(bad)), bar(dn / N));
    if (dn >= N) { const d = P.get("bs_done", {}); d[s] = 1; P.put("bs_done", d); P.put("bs_pos_" + s, f); return h("div", null, hd, h("div", { class: "card center" }, h("b", { class: "acc blk", style: { fontSize: "1.15em" } }, "ما شاء الله، بنيت السورة كلها"), h("div", { class: "t2" }, "بـ " + num(bad) + " غلطة"), h("div", { class: "chips center" }, chip("من الأول", true, () => { ay = f; ch = 0; bad = 0; App.refresh(); }), chip("سورة تانية", false, () => { App.pop(); pickBuildSurah(); })))); }
    const w = ayW(ay), to = Math.min(w.length, (ch + 1) * SZ);
    return h("div", null, hd, dn ? h("div", { class: "card dimq" }, qtext(Q.rangeText(Math.max(f, ay - 2), ay - 1))) : null, card(h("small", { class: "acc b" }, "الآية " + num(Q.ayahNo(ay)) + (w.length > SZ ? " • جزء " + num(ch + 1) + " من " + num(Math.ceil(w.length / SZ)) : "")), wordOrder(w, ch * SZ, to, ay * 7 + ch + k, m => { bad += m; if (to < w.length) ch++; else { ch = 0; ay++; P.put("bs_pos_" + s, ay); } App.refresh(); })),
      h("div", { class: "chips" }, chip("اسمع الآية", false, () => Player.playAyah(ay)), chip("تخطّى الآية", false, () => { ch = 0; ay++; P.put("bs_pos_" + s, ay); App.refresh(); })), h("div", { class: "t3 small pad" }, "الكلمات بنفس رسم المصحف. الكلمات المكررة في الآية تتقبل أي واحدة منها."));
  });
}
// ---------- الزكاة ----------
function ZakatScreen() {
  return screen("حاسبة الزكاة", () => {
    const karat = P.get("zakat_karat", 21), bySilver = P.get("zakat_nisab", 0) === 1, v = AD.zakatF.map((_, i) => +P.get("zk_" + i, 0) || 0);
    const fmt = x => num(x.toLocaleString("en-US", { maximumFractionDigits: 2 }));
    const res = h("div", { class: "body pre" });
    const calc = () => {
      const gp = v[7], sp = v[8], pure24 = karat === 24 ? gp : gp * 24 / karat, nisab = bySilver ? 595 * sp : 85 * pure24, total = v[0] + v[1] * gp + v[2] * sp + v[3] + v[4] + v[5] - v[6];
      let b = "";
      if (!bySilver && gp <= 0) b = "اكتب سعر جرام الذهب (عيار " + num(karat) + ") عشان نحسب النصاب.";
      else if (bySilver && sp <= 0) b = "اكتب سعر جرام الفضة عشان نحسب النصاب بالفضة.";
      else {
        if (v[1] > 0 && gp <= 0) b += "تنبيه: عندك ذهب ومحتاجين سعر جرامه عشان يدخل في الحساب.\n";
        if (v[2] > 0 && sp <= 0) b += "تنبيه: عندك فضة ومحتاجين سعر جرامها عشان يدخل في الحساب.\n";
        b += "إجمالي الأموال الزكوية: " + fmt(total) + "\n" + (bySilver ? "النصاب (٥٩٥ جرام فضة): " : "النصاب (٨٥ جرام ذهب عيار ٢٤): ") + fmt(nisab) + "\n\n";
        b += total >= nisab && total > 0 ? "✓ بلغت النصاب. الزكاة الواجبة (٢.٥٪): " + fmt(total * 0.025) : "لم تبلغ النصاب، فلا زكاة عليك في هذا المال حاليًا.";
        b += "\n\nبشرط أن يحول عليه الحول (سنة هجرية كاملة) وهو فوق النصاب.";
      }
      res.textContent = arDigits(b);
    };
    calc();
    return h("div", null, card(body("الزكاة ٢.٥٪ من المال اللي بلغ النصاب وحال عليه الحول (سنة هجرية). النصاب بالذهب = ٨٥ جرام عيار ٢٤ (وعيار ٢١ ما يعادلها)، وبالفضة ٥٩٥ جرام. اكتب سعر جرام الذهب اليوم من مصدر موثوق.")),
      h("div", { class: "chips pad" }, h("span", { class: "t2" }, "عيار ذهبك: "), [24, 21, 18].map(k => chip(num(k), karat === k, () => { P.put("zakat_karat", k); App.refresh(); }))),
      h("div", { class: "chips pad" }, h("span", { class: "t2" }, "النصاب بـ: "), ["الذهب (٨٥ جرام)", "الفضة (٥٩٥ جرام)"].map((n, k) => chip(n, (bySilver ? 1 : 0) === k, () => { P.put("zakat_nisab", k); App.refresh(); }))),
      card(AD.zakatF.map((f, i) => h("div", { class: "srow" }, h("span", { class: "flex" + (i >= 7 ? " acc b" : "") }, f),
        h("input", { class: "input num", inputmode: "decimal", placeholder: "—", value: v[i] ? arDigits(String(v[i])) : "", oninput: e => { v[i] = parseFloat(toEn(e.target.value).replace(/,/g, "")) || 0; P.put("zk_" + i, v[i]); calc(); } })))),
      h("div", { class: "card soft" }, res),
      titled("book", "الأدلة والمصادر", null, ["«ليس فيما دون خمس أواقٍ صدقة» — صحيح البخاري (١٤٤٧) وصحيح مسلم (٩٧٩). والخمس أواق = ٢٠٠ درهم ≈ ٥٩٥ جرام فضة.",
        "«ليس عليك شيء — يعني في الذهب — حتى يكون لك عشرون دينارًا، فإذا كان لك عشرون دينارًا وحال عليها الحول ففيها نصف دينار» — سنن أبي داود (١٥٧٣)، وصححه الألباني. والعشرون دينارًا ≈ ٨٥ جرام ذهب.",
        "«وفي الرِّقَة ربع العشر» — صحيح البخاري (١٤٥٤)، يعني ٢٫٥٪."].map(t => h("div", { class: "naskh small" }, t)),
        h("div", { class: "t2" }, "تقدير الجرامات بالمقاييس المعاصرة هو المعتمد عند المجامع الفقهية ولجان الفتوى. وفي ذهب الزينة المستعمل خلاف معروف بين العلماء، وكذلك في اختيار نصاب الذهب أو الفضة للنقود.")),
      h("div", { class: "muted small pad" }, "الحاسبة للتقدير. في الحالات الخاصة (زكاة الزروع، الأنعام، الشركات) يُرجع لأهل العلم."));
  });
}

// ---------- بطاقات المشاركة ----------
function CardStudio() {
  const TPL = [["نعناعي", "#3DBE9B", "#1E8C6E", "#fff", "#E9FFF7"], ["ليلي ذهبي", "#0F1A2E", "#1D3F6E", "#E9C46A", "#fff"], ["ورقي", "#F6EFDF", "#E8DCC0", "#3A2E1A", "#6B5A3A"], ["غروب", "#E07A5F", "#8C4058", "#fff", "#FFE8DC"], ["بسيط", "#ffffff", "#F2F5F4", "#15302A", "#5B716B"]];
  let kind = 0, tpl = 0, tall = false, fs = 1, ref = "2:255", text = "", dh = 0;
  return screen("بطاقات المشاركة", () => lazy(() => Q.load(), () => {
    const cv = h("canvas", { class: "card-canvas" });
    const content = () => {
      if (kind === 0) { const a = Q.ayahOfDay(); return ["﴿" + Q.ayahText(a) + "﴾", Q.ref(a), true]; }
      if (kind === 1) { const r = Q.range(ref); if (!r) return ["", "", true]; return ["﴿" + Q.rangeText(r[0], Math.min(r[1], r[0] + 2)) + "﴾", Q.ref(r[0]), true]; }
      if (kind === 2) return [AD.shortDhikr[dh % AD.shortDhikr.length], "", true];
      return [text || "اكتب نص البطاقة", "", false];
    };
    const draw = () => {
      const W = 1080, H = tall ? 1920 : 1080, [t0, t1, ink, sub] = TPL[tpl].slice(1); cv.width = W; cv.height = H;
      const c = cv.getContext("2d"), g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, t0); g.addColorStop(1, t1); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = ink; c.globalAlpha = .25; c.lineWidth = 4; c.strokeRect(40, 40, W - 80, H - 80); c.globalAlpha = 1;
      const [body, src, quran] = content(); c.fillStyle = ink; c.textAlign = "center"; c.direction = "rtl";
      let size = Math.round((quran ? 64 : 56) * fs); const font = s => (quran ? s + "px quran" : "bold " + s + "px cairo");
      const wrap = sz => { c.font = font(sz); const lines = []; let cur = ""; for (const w of body.split(" ")) { const t = cur ? cur + " " + w : w; if (c.measureText(t).width > W - 200 && cur) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines; };
      let lines = wrap(size); while (lines.length * size * 1.75 > H - 420 && size > 24) { size -= 4; lines = wrap(size); }
      const lh = size * 1.75, y0 = H / 2 - lines.length * lh / 2 + size * .6; lines.forEach((l, i) => c.fillText(arDigits(l), W / 2, y0 + i * lh));
      c.fillStyle = sub; c.font = "34px cairo"; if (src) c.fillText(arDigits(src), W / 2, y0 + lines.length * lh + 30);
      c.globalAlpha = .7; c.font = "bold 30px cairo"; c.fillText("تطبيق جهاد", W / 2, H - 90); c.globalAlpha = 1;
    };
    document.fonts && document.fonts.ready.then(draw); draw();
    const shareImg = () => cv.toBlob(b => { const f = new File([b], "jihad-card.png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: "جهاد" }).catch(() => {}); else { const a = h("a", { href: URL.createObjectURL(b), download: "jihad-card.png" }); a.click(); } });
    return h("div", null, h("div", { class: "pad center" }, cv),
      section("المحتوى"), h("div", { class: "chips pad" }, ["آية اليوم", "آية تختارها", "ذكر", "نص تكتبه"].map((n, i) => chip(n, kind === i, () => {
        kind = i; if (i === 1) promptBox("رقم السورة والآية (مثلًا ٢:٢٥٥)", ref, false, v => { if (Q.range(toEn(v).replace(/[/ ،,.]+/, ":"))) ref = toEn(v).replace(/[/ ،,.]+/, ":"); else toast("اكتبها كده: رقم السورة:رقم الآية"); App.refresh(); });
        else if (i === 2) { dh++; App.refresh(); } else if (i === 3) promptBox("اكتب نص البطاقة", text, false, v => { text = v; App.refresh(); }); else App.refresh(); }))),
      section("القالب"), h("div", { class: "chips pad" }, TPL.map((t, i) => chip(t[0], tpl === i, () => { tpl = i; App.refresh(); }))),
      section("المقاس والخط"), h("div", { class: "chips pad" }, chip("مربع (منشور)", !tall, () => { tall = false; App.refresh(); }), chip("طولي (ستوري)", tall, () => { tall = true; App.refresh(); }), chip("خط أصغر", false, () => { fs = Math.max(.6, fs - .1); App.refresh(); }), chip("خط أكبر", false, () => { fs = Math.min(1.6, fs + .1); App.refresh(); })),
      h("div", { class: "pad" }, btn("مشاركة البطاقة", true, shareImg, "share")));
  }));
}

// ---------- الشرح المصوّر ----------
