"use strict";
/* جهاد — نسخة الويب: الإعدادات، الأذان والتنبيهات، النسخ الاحتياطي، عن التطبيق، التسميع، والاختبارات المخفية */

// ---------- الأذان والتنبيهات (طول ما الموقع مفتوح) ----------
const Adhan = {
  timers: [],
  muezzin() { return P.get("muezzin", "refaat"); },
  name(k) { const m = (AD.muezzins || []).find(x => x[0] === k); return m ? m[1] : k; },
  url(k) { return DATA + "adhan/" + k + ".mp3"; },
  notify(title, body) {
    try {
      if ("Notification" in window && Notification.permission === "granted") {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(title, { body, icon: "../icons/icon-192.png", badge: "../icons/icon-192.png", lang: "ar", dir: "rtl", tag: "jihad-prayer" }));
        else new Notification(title, { body, icon: "../icons/icon-192.png", lang: "ar", dir: "rtl" });
      }
    } catch (e) {}
    toast(title + (body ? " — " + body : ""));
  },
  async askPermission() {
    if (!("Notification" in window)) { toast("المتصفح ده مش بيدعم التنبيهات"); return false; }
    if (Notification.permission === "granted") return true;
    const r = await Notification.requestPermission();
    if (r !== "granted") toast("التنبيهات مقفولة للموقع من إعدادات المتصفح");
    return r === "granted";
  },
  sound() { const v = P.get("adhan_sound", 2); return v === true ? 2 : v === false ? 0 : v; },
  /** نغمة تنبيه بسيطة (من غير موسيقى) */
  beep(n) { try { const c = new (window.AudioContext || window.webkitAudioContext)(); for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .45; o.frequency.value = i % 2 ? 988 : 880; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t + .02); g.gain.linearRampToValueAtTime(0, t + .3); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .32); } setTimeout(() => c.close(), n * 450 + 600); } catch (e) {} },
  play(i) {
    const m = this.sound(); if (m < 2) { this.beep(m ? 14 : 2); return; }
    const own = i === 0 && P.get("adhan_file_fajr", "") ? "fajr" : P.get("adhan_file", "") && !(i === 0 && P.get("muezzin_fajr", "")) ? "all" : null, k = i === 0 && P.get("muezzin_fajr", "") ? P.get("muezzin_fajr") : this.muezzin();
    Player.playFile(own ? "/offline/adhan/" + own : this.url(k), "أذان " + PNAMES[i], own ? "ملف من اختيارك" : this.name(k));
  },
  schedule() {
    this.timers.forEach(clearTimeout); this.timers = [];
    const now = Date.now(), t = Prayer.today(), pre = P.get("pre_alert", 10);
    const push = Alerts.on(), say = (a, b) => push ? toast(a + " — " + b) : this.notify(a, b); // لو تنبيهات الصلاة شغّالة، الإشعار بيوصل منها ومش بيتكرر
    const at = (ms, fn) => { if (ms > now && ms - now < 26 * 3600000) this.timers.push(setTimeout(fn, ms - now)); };
    FIVE.forEach(i => {
      if (P.get("adhan_" + i, true)) at(t[i], () => {
        say(...Alerts.words(i));
        this.play(i);
      });
      if (pre > 0 && P.get("adhan_" + i, true)) at(t[i] - pre * 60000, () => say(...Alerts.words(10 + i, pre)));
    });
    if (P.get("sunrise_alert", false)) at(t[1], () => say(...Alerts.words(1)));
    const mid = new Date(); mid.setHours(0, 0, 0, 0); const clock = (k, auto) => { const v = P.get(k, -1); return v < 0 ? auto : mid.getTime() + v * 60000; };
    if (P.get("rem_morning", true)) at(clock("rem_m_time", t[1] + 10 * 60000), () => this.notify("أذكار الصباح", "«أصبحنا وأصبح الملك لله»"));
    if (P.get("rem_evening", true)) at(clock("rem_e_time", t[3] + 30 * 60000), () => this.notify("أذكار المساء", "«أمسينا وأمسى الملك لله»"));
    const day = new Date().getDay();
    if (day === 5) {
      if (P.get("rem_friday", true)) at(mid.getTime() + 10 * 36e5, () => this.notify("جمعة مباركة", (() => { const w = Q.words, tot = w ? Q.firstPageOfSurah(18) - Q.firstPageOfSurah(17) : 0, r = P.get("kahf_" + P.today(), []).length; return tot && r >= tot ? "ما شاء الله، كمّلت سورة الكهف. أكثِر من الصلاة على النبي ﷺ." : "لا تنس قراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ."; })()));
      if (P.get("rem_friday_early", true)) at(t[2] - 90 * 60000, () => this.notify("التبكير لصلاة الجمعة", "الغسل والطيب والتبكير من سنن الجمعة"));
      if (P.get("rem_friday_asr", true)) at(t[4] - 36e5, () => this.notify("آخر ساعة بعد العصر", "وقت للدعاء بما تحب، باقي ساعة على المغرب"));
    }
    if (P.get("rem_hisab", false)) at(t[5] + 90 * 6e4, () => this.notify("محاسبة النفس", "دقيقة مع نفسك قبل النوم: عملت إيه النهارده؟"));
    { const l = Occ.lines(Prayer.addDays(...Prayer.ymd(now), 1)); if (l.length) at(mid.getTime() + Occ.time() * 60000, () => this.notify("تذكير", l.join("\n"))); }
    for (const [m, f] of Khatma.reminders()) at(mid.getTime() + m * 60000, () => { const n = f(); if (n) this.notify(...n); });
    try { Ram.alarms(at, t, (a, b) => this.notify(a, b)); } catch (e) {}
    if (P.get("hz_rem", true) && Hifz.plan() && !Hifz.newDone()) { const [H, M] = P.get("hz_rem_time", "19:30").split(":").map(Number); at(mid.getTime() + (H * 60 + M) * 60000, () => this.notify("ورد الحفظ", "وقت وردك من القرآن. افتح الحفظ والتسميع وكمّل طريقك")); }
    if (P.get("fajr_wake", false)) { const f = FajrWake.next(); if (f > 0) at(f, () => { this.notify("منبّه الفجر", "الصلاة خير من النوم. اقرا الآية علشان تقفل المنبّه"); FajrWake.ring(); }); }
    // إعادة الجدولة بعد منتصف الليل
    const [y, m, d] = Prayer.ymd(now), tm = Prayer.forDay(...Prayer.addDays(y, m, d, 1));
    this.timers.push(setTimeout(() => this.schedule(), Math.max(60000, tm[0] - 3 * 3600000 - now)));
    Alerts.sync();
  },
};

// ---------- النسخ الاحتياطي ----------
const Backup = {
  dump() {
    const o = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith("j_") && !k.startsWith("j_rss_") && k !== "j_stats_key") o[k] = localStorage.getItem(k); }
    return { app: "jihad", v: APP_VERSION, t: new Date().toISOString(), data: o };
  },
  save() {
    const b = new Blob([JSON.stringify(this.dump())], { type: "application/json" });
    const a = h("a", { href: URL.createObjectURL(b), download: "jihad-backup-" + P.today() + ".json" });
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    P.put("last_backup", Date.now());
    toast("اتحفظت النسخة الاحتياطية");
  },
  restore() {
    const inp = h("input", { type: "file", accept: "application/json,.json" });
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      f.text().then(t => {
        const o = JSON.parse(t);
        if (o.app !== "jihad" || !o.data) throw 0;
        confirmBox("استرجاع النسخة", "هتسترجع بياناتك من " + arDigits(String(o.t).slice(0, 10)) + "، والبيانات الحالية هتتبدّل.", "استرجاع", () => {
          for (const k of Object.keys(o.data)) if (k.startsWith("j_")) localStorage.setItem(k, o.data[k]);
          toast("اترجعت بياناتك"); applyTheme(); App.showTab(0);
        });
      }).catch(() => toast("الملف ده مش نسخة احتياطية من جهاد"));
    };
    inp.click();
  },
};

const FS_NAMES = ["عادي", "كبير", "أكبر", "كبير جدًا"], FS_VAL = [1, 1.1, 1.2, 1.32];

const AdhanFile = {
  C: "jihad-pods", key(f) { return "/offline/adhan/" + (f ? "fajr" : "all"); },
  pick(f) { const i = h("input", { type: "file", accept: "audio/*" }); i.onchange = async () => { const x = i.files[0]; if (!x) return; await (await caches.open(this.C)).put(this.key(f), new Response(x, { headers: { "content-type": x.type || "audio/mpeg", "content-length": String(x.size) } })); P.put(f ? "adhan_file_fajr" : "adhan_file", x.name); P.del(f ? "adhan_wm_fajr" : "adhan_wm_all"); P.put("adhan_sound", 2); toast(f ? "تم اختيار ملف أذان الفجر" : "تم اختيار ملف الأذان"); App.refresh(); }; i.click(); },
  clear(f) { P.del(f ? "adhan_file_fajr" : "adhan_file"); App.refresh(); },
};
const timeInput = (title, min, cb) => { const i = h("input", { type: "time", class: "input", value: String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0") }); let q; q = sheet(title, [i, h("div", { class: "row gap pad-s" }, btn("تمام", true, () => { const v = i.value.split(":").map(Number); q.close(); if (v.length === 2) cb(v[0] * 60 + v[1]); }), btn("تلقائي", false, () => { q.close(); cb(-1); }))]); };

function SettingsScreen() {
  return screen("الإعدادات", () => {
    const fsI = Math.max(0, FS_VAL.indexOf(P.get("fs", 1))), re = () => { Adhan.schedule(); App.refresh(); }, ask = v => { if (v) Adhan.askPermission(); re(); }, SND = ["تنبيه بسيط (من غير موسيقى)", "تنبيه منبّه (من غير موسيقى)", "أذان بصوت مؤذن"], snd = Adhan.sound();
    const size = (k, d) => { const s = Array.from({ length: 13 }, (_, i) => 14 + i * 2); pick("حجم الخط", s.map(num), s.indexOf(P.get(k, d) - (P.get(k, d) % 2)), i => { P.put(k, s[i]); App.refresh(); }); }, PRE = [0, 5, 10, 15, 20, 30], PN = ["بدون", "٥ دقائق", "١٠ دقائق", "١٥ دقيقة", "٢٠ دقيقة", "٣٠ دقيقة"], pre = Math.max(0, PRE.indexOf(P.get("pre_alert", 10)));
    const rt = (k, def) => { const v = P.get(k, -1); return v < 0 ? def : Occ.fmt(v); };
    return h("div", null,
      section("المظهر والثيمات"),
      card(h("b", null, "لون التطبيق"), h("div", { class: "hscroll", style: { padding: "10px 0 4px" } }, PAL.map((c, i) => h("button", { class: "palb", onclick: () => { P.put("color", i); applyTheme(); App.refresh(); } }, h("span", { class: P.get("color", 0) === i ? "on" : "", style: { background: `linear-gradient(135deg,${hex(c[0])},${hex(c[1])})` } }, P.get("color", 0) === i ? icon("done", 18) : null), PAL_NAMES[i])))),
      item("moon", "الوضع الليلي", NIGHT[P.get("night", 0)], () => pick("الوضع الليلي", NIGHT, P.get("night", 0), i => { P.put("night", i); applyTheme(); App.refresh(); })),
      section("سهولة الاستخدام"),
      card(h("b", null, "حجم خط التطبيق"), h("div", { class: "chips", style: { padding: "8px 0" } }, FS_NAMES.map((n, i) => chip(n, fsI === i, () => { P.put("fs", FS_VAL[i]); applyTheme(); App.refresh(); }))), h("div", { class: "t3 small" }, "بيكبّر نصوص الواجهة والأذكار والأحاديث. خط المصحف ليه إعداد منفصل تحت.")),
      switchItem("eye", "تباين عالي", "نصوص أغمق/أفتح وحدود أوضح لضعاف النظر", "contrast", false, v => document.documentElement.classList.toggle("hc", v)),
      section("الحركة"),
      switchItem("star8", "حركات وانتقالات ناعمة", null, "anim", true, v => document.documentElement.classList.toggle("noanim", !v)),
      item("grid", "تخصيص الرئيسية", "اختار الكروت والاختصارات اللي تظهر ورتّبها", go(HomeEdit)),
      switchItem("sun", "السماء الحيّة في الرئيسية", "لون رأس الشاشة الرئيسية بيتغير مع الفجر والضحى والعصر والمغرب والليل", "live_sky", true),
      switchItem("next", "التنقل بالسحب بين الأقسام", "اسحب يمين/شمال في الشاشات الرئيسية", "swipe_tabs", true),
      h("div", { class: "t2 small", style: { padding: "4px 20px 0" } }, "شكل التقليب (التلقائي: كتاب في المصحف وانزلاق في الباقي)"), h("div", { class: "chips" }, ["تلقائي", "كتاب", "انزلاق"].map((n, i) => chip(n, P.get("turn_style", 0) === i, () => { P.put("turn_style", i); App.refresh(); }))),
      switchItem("text", "الأرقام العربية (١٢٣)", null, "ar_digits", true, () => App.refresh()), switchItem("clock", "نظام ٢٤ ساعة", null, "h24", false, () => App.refresh()), switchItem("vibrate", "الاهتزاز", "في السبحة والأذكار", "vibrate", true),
      item("book", "حجم خط المصحف", num(P.get("q_font", 23)), () => size("q_font", 23)), item("hands", "حجم خط الأذكار", num(P.get("adhkar_font", 19)), () => size("adhkar_font", 19)),
      section("مواقيت الصلاة"),
      item("pin", "الموقع", Loc.name(), go(LocationScreen)),
      item("gear", "طريقة الحساب", METHODS[P.get("method", 0)], () => pick("طريقة الحساب", METHODS, P.get("method", 0), i => { P.put("method", i); P.put("method_set", 1); re(); })),
      item("sun", "حساب العصر", P.get("asr", 0) ? "الحنفي" : "الجمهور (الشافعي والمالكي والحنبلي)", () => pick("حساب العصر", ["الجمهور (الشافعي والمالكي والحنبلي)", "الحنفي"], P.get("asr", 0), i => { P.put("asr", i); re(); })),
      item("clock", "تعديل الأوقات يدويًا بالدقيقة", "لو مسجدك متأخر أو متقدم دقائق", go(OffsetsScreen)), item("calendar", "تعديل التاريخ الهجري", hijriAdjName(), () => pickHijriAdj()),
      section("الأذان والتنبيهات"),
      item("bell", "تنبيهات الصلاة وجهاد مقفول", Alerts.on() ? "شغّالة" : IOS && !STANDALONE ? "بتشتغل من أيقونة الشاشة الرئيسية" : "مش شغّالة، دوس عشان تشغّلها", go(AlertsScreen)),
      card(h("div", { class: "row gap" }, icon("info", 20), h("div", { class: "flex t2" }, "صوت الأذان وباقي التذكيرات بيشتغلوا طول ما جهاد مفتوح. وعشان الأذان كامل والموبايل مقفول، استخدم نسخة أندرويد."))),
      FIVE.map(i => switchItem("bell", "أذان " + PNAMES[i], null, "adhan_" + i, true, ask)),
      item("headphones", "صوت الأذان", SND[snd], () => pick("صوت الأذان", SND, snd, i => { P.put("adhan_sound", i); re(); })),
      item("mic", "قائمة المؤذنين", snd === 2 ? "المختار: " + (P.get("adhan_file", "") ? "ملف من اختيارك" : Adhan.name(Adhan.muezzin())) : "اسمع واختار تسجيل أذان", go(MuezzinScreen)),
      snd === 2 ? [item("download", "ملف الأذان", P.get("adhan_file", "") ? "تم الاختيار: " + P.get("adhan_file") : "تسجيل من جهازك (اختياري)", () => P.get("adhan_file", "") ? pick("ملف الأذان", ["اختار ملف تاني", "ارجع لصوت المؤذن"], -1, i => i ? AdhanFile.clear() : AdhanFile.pick()) : AdhanFile.pick()),
        item("moon", "أذان مختلف للفجر (اختياري)", P.get("adhan_file_fajr", "") ? "تم الاختيار: " + P.get("adhan_file_fajr") : P.get("muezzin_fajr", "") ? Adhan.name(P.get("muezzin_fajr")) : "نفس الأذان العادي", () => pick("أذان الفجر", ["نفس الأذان العادي", "ملف من جهازك", ...(AD.muezzins || []).map(m => m[1])], -1, i => { if (i === 1) { AdhanFile.pick(true); return; } P.del("adhan_file_fajr"); P.put("muezzin_fajr", i ? AD.muezzins[i - 2][0] : ""); re(); }))] : null,
      item("play", "تجربة الأذان", "وتقدر توقفه من شريط التشغيل تحت", () => Adhan.play(2)),
      item("clock", "تنبيه قبل الصلاة", PN[pre], () => pick("تنبيه قبل الصلاة", PN, pre, i => { P.put("pre_alert", PRE[i]); ask(i > 0); })),
      item("bell", "منبّه الفجر", P.get("fajr_wake", false) ? FajrWake.NAMES[P.get("fajr_wake_off", 3)] + "، ومبيسكتش غير لما تقرا آية" : "مبيسكتش غير لما تقرا آية أو ذكر بصوتك", go(FajrWakeScreen)),
      switchItem("sun", "تنبيه وقت الشروق", null, "sunrise_alert", false, ask),
      section("التسميع وتصحيح التلاوة"), item("mic", "فحص الميكروفون", "اتأكد إن المتصفح سامعك قبل التسميع", () => MicCheck()),
      section("التذكيرات"),
      switchItem("sun", "أذكار الصباح", rt("rem_m_time", "بعد الشروق تلقائيًا"), "rem_morning", true, ask), item("clock", "وقت أذكار الصباح", null, () => timeInput("وقت أذكار الصباح", Math.max(0, P.get("rem_m_time", 420)) || 420, m => { P.put("rem_m_time", m); re(); })),
      switchItem("moon", "أذكار المساء", rt("rem_e_time", "بعد العصر تلقائيًا"), "rem_evening", true, ask), item("clock", "وقت أذكار المساء", null, () => timeInput("وقت أذكار المساء", Math.max(0, P.get("rem_e_time", 1020)) || 1020, m => { P.put("rem_e_time", m); re(); })),
      switchItem("book", "تذكير يوم الجمعة", "سورة الكهف والصلاة على النبي ﷺ", "rem_friday", true, ask), item("calendar", "تذكيرات المناسبات والصيام", "المناسبات الدينية وأيام الصيام المستحبة", go(OccasionsScreen)), switchItem("podcasts", "حلقات البودكاست الجديدة", "للبرامج اللي بتتابعها", "pod_alerts", true),
      section("النسخ الاحتياطي"),
      item("download", "حفظ نسخة احتياطية", (P.get("last_backup", 0) ? "آخر نسخة: " + num(new Date(P.get("last_backup")).toLocaleDateString("en-GB")) + " • " : "") + "الختمة والحفظ والتسميع والعلامات والملاحظات والسبحة والصيام والإعدادات", () => { Backup.save(); App.refresh(); }), item("refresh", "استرجاع نسخة احتياطية", null, () => Backup.restore()),
      item("info", "عن التطبيق", COPYRIGHT, go(AboutScreen)), installCard(), h("div", { class: "copy" }, COPYRIGHT));
  });
}

function OffsetsScreen() {
  return screen("تعديل الأوقات", () => h("div", null,
    card(body("زوّد أو قلّل دقايق على كل وقت عشان يطابق أذان مسجدك.")),
    card(...PNAMES.map((n, i) => h("div", { class: "row center-y pad-s" }, h("span", { class: "flex t1" }, n),
      h("button", { class: "hbtn", onclick: () => { P.put("off_" + i, P.get("off_" + i, 0) - 1); Adhan.schedule(); App.refresh(); } }, icon("minus", 20)),
      h("b", { style: { minWidth: "56px", textAlign: "center" } }, (P.get("off_" + i, 0) > 0 ? "+" : "") + num(P.get("off_" + i, 0))),
      h("button", { class: "hbtn", onclick: () => { P.put("off_" + i, P.get("off_" + i, 0) + 1); Adhan.schedule(); App.refresh(); } }, icon("plus", 20))))),
    h("div", { class: "pad" }, btn("رجّع الكل صفر", false, () => { PNAMES.forEach((n, i) => P.del("off_" + i)); Adhan.schedule(); App.refresh(); }))), { keepScroll: true });
}

/** تسجيلات أذان برخص حرة من ويكيميديا كومنز */
const Commons = {
  list: null, Q: ["adhan", "azan", "athan", "ezan", "أذان", "call to prayer"], K: ["adhan", "adhaan", "azan", "azaan", "athan", "ezan", "أذان", "اذان", "call to prayer", "call-to-prayer", "muezzin", "مؤذن"],
  async load() {
    if (this.list) return this.list; const c = P.get("adhan_wm", null); if (c && Date.now() - c.t < 7 * 864e5 && c.l.length) return (this.list = c.l);
    const clean = x => { const d = new DOMParser().parseFromString(String(x || ""), "text/html"); return (d.body.textContent || "").replace(/\s+/g, " ").trim(); }, seen = new Set(), out = []; let bad = null;
    const rs = []; for (const q of this.Q) { try { const r = await fetch("https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6&gsrlimit=50&gsrsearch=" + encodeURIComponent(q + " filetype:audio") + "&prop=imageinfo&iiprop=url%7Cextmetadata%7Cmediatype%7Csize&iiextmetadatafilter=LicenseShortName%7CArtist%7CImageDescription%7CObjectName%7CCredit&origin=*"); if (!r.ok) throw new Error("commons " + r.status); rs.push(await r.json()); } catch (e) { bad = e; } }
    for (const r of rs) for (const p of (r && r.query && r.query.pages) || []) {
      const f = p.imageinfo && p.imageinfo[0]; if (!f || seen.has(p.title) || f.mediatype && f.mediatype !== "AUDIO") continue; const em = f.extmetadata || {}, g = k => clean(em[k] && em[k].value), name = g("ObjectName") || p.title.replace(/^File:/, "").replace(/\.[A-Za-z0-9]+$/, "").replace(/_/g, " "), desc = g("ImageDescription"), lic = g("LicenseShortName"), d = f.duration || 0, ext = (f.url.split(".").pop() || "ogg").toLowerCase();
      if (!this.K.some(k => (p.title + " " + name + " " + desc).toLowerCase().includes(k)) || !lic || d > 0 && (d < 25 || d > 900) || !/^(ogg|oga|mp3|wav|flac|opus)$/.test(ext)) continue; seen.add(p.title);
      out.push({ t: name, u: f.url, x: ext, d, a: g("Artist") || g("Credit"), l: lic, s: desc.slice(0, 180) });
    }
    if (!out.length && bad) throw bad; this.list = out; P.put("adhan_wm", { t: Date.now(), l: out }); return out;
  },
  /** سفاري القديم مش بيشغّل ogg، فبناخد نسخة mp3 اللي كومنز نفسه بيجهّزها */
  src(m) { return m.x === "mp3" || document.createElement("audio").canPlayType(m.x === "wav" ? "audio/wav" : m.x === "flac" ? "audio/flac" : 'audio/ogg; codecs="vorbis"') ? m.u : m.u.replace("/wikipedia/commons/", "/wikipedia/commons/transcoded/") + "/" + m.u.split("/").pop() + ".mp3"; },
};
function MuezzinScreen() {
  let L = Commons.list, err = false, busy = false, au = null, play = ""; const stop = () => { play = ""; if (au) { au.pause(); au.removeAttribute("src"); au = null; } }, dur = d => d ? num(Math.floor(d / 60)) + ":" + num(String(Math.round(d % 60)).padStart(2, "0")) : "";
  const test = (k, url) => { if (play === k) { stop(); return App.refresh(); } stop(); if (Player.audio && !Player.audio.paused) Player.audio.pause(); play = k; au = new Audio(url); au.onended = () => { stop(); App.top() === s && App.refresh(); }; au.onerror = () => { if (!au) return; stop(); toast("التسجيل ده مش راضي يشتغل على الجهاز ده"); App.refresh(); }; au.play().catch(() => {}); if (k[0] === "w") toast("بيحمّل التسجيل…"); App.refresh(); };
  const set = async (m, own, f) => {
    stop(); if (own) { P.put(f ? "muezzin_fajr" : "muezzin", m[0]); P.del(f ? "adhan_file_fajr" : "adhan_file"); P.del(f ? "adhan_wm_fajr" : "adhan_wm_all"); }
    else { toast("بنزّل الأذان…"); try { const r = await fetch(Commons.src(m)); if (!r.ok) throw 0; const b = await r.blob(); await (await caches.open(AdhanFile.C)).put(AdhanFile.key(f), new Response(b, { headers: { "content-type": b.type || "audio/mpeg", "content-length": String(b.size) } })); } catch (e) { return toast("تعذّر التنزيل، اتأكد من الإنترنت"); } P.put(f ? "adhan_file_fajr" : "adhan_file", m.t); P.put(f ? "adhan_wm_fajr" : "adhan_wm_all", m.u); }
    P.put("adhan_sound", 2); Adhan.schedule(); toast(f ? "تمام، ده أذان الفجر دلوقتي" : "تمام، ده صوت الأذان دلوقتي"); if (App.top() === s) App.refresh();
  };
  const s = screen("قائمة المؤذنين", () => {
    const snd = Adhan.sound(), ff = P.get("adhan_file_fajr", ""), mf = P.get("muezzin_fajr", ""), fa = P.get("adhan_file", ""), cur = snd === 2 ? fa || Adhan.name(Adhan.muezzin()) : snd ? "تنبيه منبّه (من غير موسيقى)" : "تنبيه بسيط (من غير موسيقى)", fj = ff || (mf ? Adhan.name(mf) : "");
    const row = (k, url, t, sub, desc, all, faj, pickIt) => h("div", { class: "card" }, h("div", { class: "row center-y gap" }, h("button", { class: "badge-ic big" + (play === k ? " ok" : ""), "aria-label": play === k ? "إيقاف" : "اسمع", onclick: () => test(k, url) }, icon(play === k ? "stop" : "play", 24)), h("div", { class: "flex" }, h("b", { class: "blk" }, t), sub ? h("div", { class: "t2 small" }, sub) : null, all || faj ? h("b", { class: "acc small" }, "✓ مختار" + (faj && !all ? " للفجر" : "")) : null)), desc ? h("div", { class: "t3 small" }, desc) : null, h("div", { class: "chips", style: { padding: "8px 0 0" } }, chip("اختاره للصلوات كلها", true, () => pickIt(false)), chip("للفجر بس", false, () => pickIt(true))));
    if (!L && !busy && !err) { busy = true; Commons.load().then(l => { L = l; }).catch(e => { console.error(String(e)); err = true; }).then(() => { busy = false; if (App.top() === s) App.refresh(); }); }
    const wa = P.get("adhan_wm_all", ""), wf = P.get("adhan_wm_fajr", ""), set2 = v => () => { P.put("adhan_sound", v); Adhan.schedule(); toast("تمام"); App.refresh(); };
    return h("div", null, h("div", { class: "pat" }, h("b", { class: "pat-t blk" }, "اختار صوت الأذان"), h("div", { class: "pat-s" }, "الأذان الحالي: " + cur), fj ? h("div", { class: "pat-s small" }, "أذان الفجر: " + fj) : null, h("div", { class: "pat-f" }, "تسمع أي تسجيل الأول، وبعدين تختاره للصلوات كلها أو للفجر بس. الملف بيتحمّل مرة واحدة ويشتغل بعد كده من غير إنترنت.")),
      section("مؤذنين مشهورين"), (AD.muezzins || []).map(m => row("b" + m[0], Adhan.url(m[0]), m[1], dur(+m[3]), m[2], snd === 2 && !fa && Adhan.muezzin() === m[0], !ff && mf === m[0], f => set(m, true, f))),
      section("تسجيلات أكتر"), busy ? h("div", { class: "loading" }, h("span", { class: "spin" }), "بجيب تسجيلات الأذان المتاحة…") : !L || !L.length ? card(h("div", null, err ? "تعذّر تحميل القائمة. اتأكد من الإنترنت وجرّب تاني." : "ملقيتش تسجيلات متاحة دلوقتي."), chip("حاول تاني", true, () => { L = null; err = false; App.refresh(); })) : [h("div", { class: "t2 small padx" }, num(L.length) + " تسجيل"), L.map(m => row("w" + m.u, Commons.src(m), m.t, (m.a ? "بصوت: " + m.a.slice(0, 60) + " • " : "") + dur(m.d) + " • " + m.l, m.s, snd === 2 && fa && wa === m.u, ff && wf === m.u, f => set(m, false, f)))],
      titled("headphones", "اختيارات تانية", null, item("download", "ملف أذان من جهازك", "أي تسجيل أذان عندك، للصلوات كلها", () => { stop(); AdhanFile.pick(); }), item("moon", "ملف أذان للفجر من جهازك", "اختياري: أذان مختلف للفجر بس", () => { stop(); AdhanFile.pick(true); }), item("bell", "تنبيه بسيط", "نبضتين قصيرتين بنغمة واحدة، من غير موسيقى", set2(0)), item("clock", "تنبيه منبّه", "نبضات متكررة أعلى، من غير موسيقى", set2(1)), item("play", "تجربة الأذان المختار", "زي ما هيشتغل وقت الصلاة", () => { stop(); Adhan.play(2); })));
  }, { keepScroll: true, onHide: stop }); return s;
}

// ---------- عن التطبيق ----------
function AboutScreen() {
  let taps = 0, last = 0; const lic = (t, f) => { const b = h("pre", { class: "lic", dir: "ltr" }, "…"); sheet(t, b, { tall: true }); fetch("../data/muaalem/" + f).then(r => { if (!r.ok) throw 0; return r.text(); }).then(x => { b.textContent = x; }).catch(() => { b.textContent = "تعذّر فتح نص الرخصة."; }); };
  const list = (t, sub, rows) => h("div", { class: "card" }, h("b", { class: "acc blk" }, t), h("div", { class: "t3 small" }, sub), rows.map(x => h("div", { class: "asrc" }, h("b", { class: "blk" }, x[0]), h("div", { class: "t2 small" }, x[1]))));
  return screen("عن التطبيق", () => h("div", null,
    h("div", { class: "pat center abh2" }, h("img", { src: "../icons/logo_mark.png", alt: "جهاد", width: 130, height: 130 }), h("div", { class: "small", style: { opacity: .87, padding: "8px 24px" }, onclick: () => { const n = Date.now(); taps = n - last < 2000 ? taps + 1 : 1; last = n; if (taps >= 7) { taps = 0; openTests(); } } }, "الإصدار " + num(APP_VERSION))),
    card(h("b", { class: "blk" }, "حقوق الملكية"), h("b", { class: "acc blk" }, "تصميم وتطوير وفكرة: ", h("bdi", null, OWNER)), h("div", { class: "t2 small" }, COPYRIGHT), body("يُمنع نسخ التطبيق أو إعادة نشره أو بيعه أو نسبته لغير صاحبه دون إذن كتابي من المالك.")),
    card(h("b", { class: "blk" }, "خصوصيتك والأذونات"), body("من غير حسابات ولا إعلانات ولا تتبّع، وبياناتك (الختمة والحفظ والعلامات والملاحظات والسبحة والإعدادات) محفوظة على جهازك، وتقدر تعمل منها نسخة احتياطية بنفسك. الاستثناء الوحيد تنبيهات الصلاة لو شغّلتها بنفسك: بنحفظ عنوان التنبيهات بتاع جهازك ومكان تقريبي وإعدادات المواقيت، وبيتمسحوا لما تقفلها."),
      body("• الموقع: لحساب مواقيت الصلاة واتجاه القبلة واسم مكانك. كله بيتحسب على جهازك.\n• الميكروفون: للتسميع وقياس التجويد وفحص الصوت، ومبيشتغلش غير لما تبدأ أنت. تصحيح التجويد بيتم على جهازك. أما كتابة الكلام اللي بتقوله فبتتم بخدمة المتصفح، ولو متصفحك مفيهوش الخدمة دي بيتبعت مقطع التلاوة لخدمة تفريغ الصوت من غير اسمك ولا أي بيانات عنك.\n• الإشعارات: لتنبيهات الصلاة والتذكيرات.\n• الإنترنت: لتشغيل وتنزيل التلاوات والتفاسير والكتب من مصادرها المذكورة تحت.")),
    card(h("b", { class: "acc blk" }, "«المعلّم القرآني» في التسميع"), h("p", { class: "b", style: { lineHeight: 1.9 } }, Muaalem.NOTICE), body("تصحيح النطق والمدود والغنن في التسميع مبني على نموذج «المعلّم القرآني» (quran-muaalem) من obadx وفريقه برخصة QML 1.0، والنطق المرجعي لكل آية من مكتبة quran_transcript (رخصة MIT، ونصّها من مشروع تنزيل)."), h("div", { class: "chips" }, chip("رخصة النموذج", false, () => lic("رخصة «المعلّم القرآني» QML 1.0", "LICENSE.txt")), chip("رخصة النطق المرجعي", false, () => lic("رخصة quran_transcript", "TRANSCRIPT_LICENSE.txt")), chip("رخصة TensorFlow Lite", false, () => lic("رخصة TensorFlow Lite (Apache 2.0)", "TFLITE_LICENSE.txt")))),
    list("مصادر المعلومات", "كل مصدر مستخدم حسب شروطه، والحقوق محفوظة لأصحابها", AD.srcInfo || []), list("مشاريع مفتوحة المصدر", "مكتبات وبيانات مفتوحة استخدمناها بتراخيصها", [["GeoNames", "أسماء المدن والأحياء وأماكنها (geonames.org) • رخصة CC BY 4.0، مع تصحيحات وإضافات في الأسماء العربية، وأحياء مصر من مشروع egypt-geo-navigator (رخصة MIT)."], ["World Magnetic Model 2025", "تصحيح انحراف البوصلة لاتجاه القبلة، من NOAA وBGS • ملكية عامة."]].concat(AD.srcOpen || []).filter(x => !/Android SDK/.test(x[0])))));
}

/** فحص الميكروفون قبل التسميع: بيقيس الدوشة حواليك ومستوى صوتك ويقولك المكان مناسب ولا لأ */
function MicCheck() { App.push(MicScreen()); }
function MicScreen() {
  let st = null, ctx, raf, t0 = 0, noise = null, voice = null, peak = -90, quiet = [], loud = [], res = null; const RED = "#D9534F", OR = "#E09A3A", x = d => 100 * Math.max(0, Math.min(1, (d + 70) / 70));
  const fill = h("i", { class: "mlf" }), nl = h("s", { style: { background: OR } }), vl = h("s", { style: { background: "var(--accent)" } }), meter = h("div", { class: "mlv" }, fill, nl, vl), nums = h("div", { class: "t3 small" }), verdict = h("b", { class: "blk", style: { margin: "8px 0" } }), b = h("button", { class: "btn pri wide", onclick: () => st ? finish() : begin() });
  const say = (t, c) => { verdict.textContent = t; verdict.style.color = c || ""; }, draw = db => { fill.style.width = x(db) + "%"; nl.style.display = noise === null ? "none" : ""; vl.style.display = voice === null ? "none" : ""; if (noise !== null) nl.style.insetInlineStart = x(noise) + "%"; if (voice !== null) vl.style.insetInlineStart = x(voice) + "%"; b.textContent = st ? "■ إيقاف" : "▶ ابدأ الفحص"; }, at = (l, p) => l.length ? l.slice().sort((a, z) => a - z)[Math.min(l.length - 1, Math.floor(l.length * p))] : -60;
  const off = () => { cancelAnimationFrame(raf); if (st) st.getTracks().forEach(t => t.stop()); st = null; if (ctx) ctx.close(); ctx = null; };
  const finish = () => { const had = noise !== null; off(); if (!had) { say("اضغط «ابدأ الفحص»"); return draw(-90); } if (voice === null) voice = loud.length ? at(loud, .7) : noise; const d = voice - noise;
    const v = peak < -85 ? ["الميكروفون مش موصّل أي صوت. اتأكد إن إذن الميكروفون مفعّل لجهاد، وإن مفيش حاجة مغطياه.", RED] : noise > -32 ? ["الدوشة حواليك عالية. جرّب مكان أهدى عشان التسميع يبقى دقيق.", RED] : voice < -36 && d < 14 || d < 10 ? ["صوتك واصل واطي. قرّب الموبايل أو ارفع صوتك شوية.", OR] : peak > -1 ? ["صوتك عالي لدرجة التشويش. بعّد الموبايل شوية.", OR] : ["ممتاز! المكان هادي وصوتك واضح، التسميع هيبقى في أحسن حالاته.", "var(--primary)"];
    P.put("mic_check_ok", v[1] === "var(--primary)"); say(...v); nums.textContent = "الدوشة: " + num(Math.round(noise)) + " • صوتك: " + num(Math.round(voice)) + " • الفرق: " + num(Math.round(d)) + " ديسيبل"; draw(voice); };
  async function begin() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return say("المتصفح ده مش بيسمح بالميكروفون. افتح جهاد من سفاري أو كروم.", RED);
    if (Player.audio && !Player.audio.paused) Player.audio.pause(); try { ctx = new (window.AudioContext || window.webkitAudioContext)(); st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (ctx.state === "suspended") await ctx.resume(); } catch (e) { off(); return say(e && e.name === "NotAllowedError" ? "الفحص محتاج إذن الميكروفون. اسمح لجهاد بيه من إعدادات المتصفح أو الجهاز وجرّب تاني." : "مقدرتش أفتح الميكروفون. اقفل أي تطبيق تاني بيستخدمه (مكالمة أو تسجيل) وجرّب تاني.", RED); }
    noise = voice = null; peak = -90; quiet = []; loud = []; const an = ctx.createAnalyser(), buf = new Float32Array(an.fftSize = 2048); ctx.createMediaStreamSource(st).connect(an); t0 = performance.now(); let n = 0;
    const loop = () => { if (!st) return; raf = requestAnimationFrame(loop); if (n++ % 3) return; an.getFloatTimeDomainData(buf); let q = 0; for (const v of buf) q += v * v; const db = Math.max(-90, 10 * Math.log10(q / buf.length + 1e-9)), t = performance.now() - t0; peak = Math.max(peak, db);
      if (t < 4000) { quiet.push(db); say("اسكت شوية… بنقيس الدوشة (" + num(4 - Math.floor(t / 1000)) + ")"); } else if (t < 10000) { if (noise === null) noise = at(quiet, .5); if (db > noise + 6) loud.push(db); say("اقرأ دلوقتي أي آية بصوتك العادي… (" + num(10 - Math.floor(t / 1000)) + ")"); } else return finish(); nums.textContent = "المستوى الآن: " + num(Math.round(db)) + " ديسيبل"; draw(db); }; loop();
  }
  say("اضغط «ابدأ الفحص»"); draw(-90);
  return screen("فحص الميكروفون", () => h("div", null, titled("mic", "جهّز مكان التسميع", null, h("div", { class: "t2 small" }, "الفحص بياخد ١٠ ثواني: أول ٤ ثواني اسكت عشان نقيس الدوشة حواليك، وبعدها اقرأ أي آية بصوتك العادي."), meter, nums, verdict, b), titled("info", "نصايح لتسميع أدق", null, body("• اقرأ في مكان هادي، وبعّد عن المروحة والتكييف والتلفزيون.\n• خلّي الموبايل على بُعد شبر من بُقّك، ومتغطيش الميكروفون بإيدك.\n• اقرأ بترتيل واضح؛ المدّ الطويل جدًا ممكن يلخبط التعرّف."))), { onHide: off });
}

// ---------- الاختبارات المخفية (ليك أنت بس) ----------
const Stats = {
  api: "/api/",
  hit(ev, extra) {
    if (location.protocol !== "https:" || /^(localhost|127\.)/.test(location.hostname)) return;
    try { navigator.sendBeacon(this.api + "hit", JSON.stringify(Object.assign({ e: ev, src: "web" }, extra || {}))); } catch (e) {}
  },
};

// القسم المخفي مقفول بكود: البصمة بس (SHA-256) هنا، والكود نفسه مش مكتوب في أي حتة
const TESTS_HASH = "8a3e230391deb96f5bf58af261544afae2edc51caccda7691f39418ed656c3be";
let testsOpen = false, testsKey = ""; // الكود بيفضل في الذاكرة بس لحد ما الصفحة تتقفل
async function sha256hex(t) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, "0")).join("");
}
function openTests() {
  if (testsOpen) { App.push(TestsScreen()); return; }
  const inp = h("input", { class: "input", type: "password", autocomplete: "off", style: { textAlign: "center" } });
  let s;
  const go = async () => {
    const v = toEn(inp.value).trim(); s.close();
    let ok = false;
    try { ok = (await sha256hex(v)) === TESTS_HASH; } catch (e) {}
    if (ok) { testsOpen = true; testsKey = v; try { localStorage.removeItem("j_stats_key"); } catch (e) {} App.push(TestsScreen()); } else toast("الكود غلط");
  };
  inp.onkeydown = e => { if (e.key === "Enter") go(); };
  s = sheet("الكود", [inp, h("div", { class: "row gap", style: { marginTop: "12px" } }, btn("دخول", true, go), btn("إلغاء", false, () => s.close()))]);
  setTimeout(() => inp.focus(), 250);
}

function TestsScreen() {
  const s = screen("الاختبارات", function () {
    const key = testsKey;
    const box = h("div");
    const loadStats = days => {
      box.replaceChildren(loading());
      fetch(Stats.api + "stats?days=" + days, { headers: { "x-key": key } }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => box.replaceChildren(statsView(d, days)))
        .catch(c => box.replaceChildren(empty(c === 401 ? "المفتاح مش صح" : "الإحصائيات هتشتغل بعد ما الموقع يتنشر على Cloudflare")));
    };
    const rbox = h("div");
    const loadRev = () => {
      rbox.replaceChildren(loading());
      fetch(Stats.api + "reviews?all=1", { headers: { "x-key": key }, cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
        const it = d.items || [];
        if (!it.length) { rbox.replaceChildren(empty("لسه مفيش تقييمات من الزوار")); return; }
        rbox.replaceChildren(card(...it.map(x => h("div", { class: "pad-s", style: { opacity: x.h ? 0.55 : 1, borderBottom: "1px solid var(--line)" } },
          h("div", { class: "row gap center-y" }, h("b", { class: "flex" }, x.n), h("span", { style: { color: "#E8A93B" } }, "★".repeat(x.s) + "☆".repeat(5 - x.s))),
          h("div", { style: { whiteSpace: "pre-line" } }, x.b),
          h("div", { class: "row gap center-y" }, h("span", { class: "t2 flex" }, num(x.d.split("-").reverse().join("/")) + (x.h ? " • مخفي" : "")),
            btn(x.h ? "إظهار" : "إخفاء", false, () => fetch(Stats.api + "reviews", { method: "POST", headers: { "x-key": key, "content-type": "application/json" }, body: JSON.stringify({ act: x.h ? "show" : "hide", id: x.id }) })
              .then(r => r.ok ? (toast(x.h ? "التقييم ظهر تاني" : "التقييم اتخفى"), loadRev()) : toast("ماعرفتش أغيّره")).catch(() => toast("اتأكد من النت"))))))));
      }).catch(c => rbox.replaceChildren(empty(c === 401 ? "المفتاح مش صح" : "التقييمات هتشتغل بعد ما الموقع يتنشر على Cloudflare")));
    };
    setTimeout(() => key && loadStats(this.days || 30), 0);
    setTimeout(() => key && loadRev(), 0);
    return h("div", null,
      section("إحصائيات الاستخدام"),
      card(h("div", { class: "row gap" }, ...[1, 7, 30, 90].map(d => chip(num(d) + (d === 1 ? " يوم" : " يوم"), (this.days || 30) === d, () => { this.days = d; loadStats(d); })))),
      box,
      section("تقييمات الزوار"),
      h("div", { class: "t2 pad" }, "أي تقييم مش مناسب اضغط «إخفاء» يختفي من الموقع على طول، وتقدر ترجّعه بعدين."),
      rbox,
      section("تشخيص"),
      card(...diag().map(x => h("div", { class: "row pad-s" }, h("span", { class: "flex" }, x[0]), h("b", { style: { color: x[2] === false ? "#d9534f" : "inherit" } }, x[1])))),
      h("div", { class: "row gap pad" }, btn("فحص الميكروفون", false, () => MicCheck(), "mic"), btn("تجربة تنبيه", false, () => Adhan.askPermission().then(ok => ok && Adhan.notify("تجربة تنبيه", "التنبيهات شغالة")), "bell"),
        btn("تجربة الأذان", false, () => Player.playFile(Adhan.url(Adhan.muezzin()), "تجربة الأذان", Adhan.name(Adhan.muezzin())), "play")),
      h("div", { class: "row gap pad" }, btn("مسح الكاش", false, () => caches.keys().then(ks => Promise.all(ks.filter(k => k !== "jihad-pods").map(k => caches.delete(k)))).then(() => toast("اتمسح، اعمل تحديث للصفحة")), "trash")));
  });
  return s;
}

function diag() {
  const st = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  let used = 0; for (let i = 0; i < localStorage.length; i++) used += (localStorage.getItem(localStorage.key(i)) || "").length;
  return [
    ["الإصدار", num(APP_VERSION)],
    ["متثبّت على الشاشة", st ? "أيوه" : "لأ", !!st],
    ["Service Worker", navigator.serviceWorker && navigator.serviceWorker.controller ? "شغال" : "مش شغال", !!(navigator.serviceWorker && navigator.serviceWorker.controller)],
    ["التنبيهات", "Notification" in window ? Notification.permission : "غير مدعومة", "Notification" in window && Notification.permission === "granted"],
    ["التعرف على الصوت", Hear.kind() === "speech" ? "المتصفح" : "تسجيل", true],
    ["صوت عربي للقصص", window.speechSynthesis && speechSynthesis.getVoices().some(v => /^ar/i.test(v.lang)) ? "موجود" : "مش موجود"],
    ["التخزين المحلي", num(Math.round(used / 1024)) + " ك.ب"],
    ["المتصفح", navigator.userAgent.replace(/^.*?\) /, "").slice(0, 40)],
  ];
}

function statsView(d, days) {
  // d = {rows:[[day, event, country, n]], totals:{event:n}}
  const T = d.totals || {}, rows = d.rows || [];
  const EV = [["visit", "زيارات الموقع"], ["view", "فتح نسخة الويب"], ["download", "تحميل أندرويد"], ["app_open", "فتح تطبيق أندرويد"], ["app_screen", "شاشات اتفتحت"]];
  const byDay = {};
  rows.forEach(r => { if (r[1] === "visit" || r[1] === "app_open" || r[1] === "view") byDay[r[0]] = (byDay[r[0]] || 0) + r[3]; });
  const ds = Object.keys(byDay).sort(), mx = Math.max(1, ...Object.values(byDay));
  const byC = {};
  rows.forEach(r => { if (r[1] !== "app_screen") byC[r[2] || "؟"] = (byC[r[2] || "؟"] || 0) + r[3]; });
  const cs = Object.entries(byC).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const scr = {};
  rows.forEach(r => { if (r[1] === "app_screen" && r[4]) scr[r[4]] = (scr[r[4]] || 0) + r[3]; });
  return h("div", null,
    h("div", { class: "stat-grid" }, ...EV.map(e => card(h("div", { class: "stat-n" }, num(T[e[0]] || 0)), h("div", { class: "t2" }, e[1])))),
    card(h("div", { class: "t1" }, "الاستخدام آخر " + num(days) + " يوم"), h("div", { class: "spark" }, ...ds.map(k => h("i", { title: k + ": " + byDay[k], style: { height: (byDay[k] / mx * 100) + "%" } })))),
    card(h("div", { class: "t1" }, "الدول"), ...cs.map(c => h("div", { class: "row pad-s" }, h("span", { class: "flex" }, c[0]), h("b", null, num(c[1]))))),
    Object.keys(scr).length ? card(h("div", { class: "t1" }, "أكتر الأقسام استخدامًا"), ...Object.entries(scr).sort((a, b) => b[1] - a[1]).slice(0, 12).map(c => h("div", { class: "row pad-s" }, h("span", { class: "flex" }, c[0]), h("b", null, num(c[1]))))) : null);
}
