"use strict";
/* الرئيسية: الصلاة القادمة، إنجاز اليوم، آية وحديث اليوم، التحدي، المناسبة القادمة */
const Daily = {
  nawawi: null, riyad: null, riyadBook: null, riyadBooks: null,
  async hadith() {
    if (!this.nawawi) {
      const [n, r, b] = await Promise.all([load("h_nawawi.txt", "text"), load("h_riyad.txt", "text"), load("h_riyad_books.txt", "text")]);
      this.nawawi = n.split("\n").filter(Boolean).map(x => x.replace(/\\n/g, "\n"));
      this.riyad = []; this.riyadBook = [];
      for (const l of r.split("\n")) { if (!l) continue; const i = l.indexOf("\t"); this.riyadBook.push(+l.slice(0, i)); this.riyad.push(l.slice(i + 1).replace(/\\n/g, "\n")); }
      this.riyadBooks = {}; for (const l of b.split("\n")) { const i = l.indexOf("\t"); if (i > 0) this.riyadBooks[+l.slice(0, i)] = l.slice(i + 1).replace(/\s*ـ+\s*/g, "").replace(/(\S)ـ+/g, "$1"); }
    }
    return this;
  },
  hadithOfDay() {
    const day = Math.floor(Date.now() / 86400000), total = this.nawawi.length + this.riyad.length;
    let k = (day * 37) % Math.max(1, total);
    if (k < this.nawawi.length) return [this.nawawi[k], "الأربعون النووية، الحديث " + num(k + 1)];
    k -= this.nawawi.length;
    const bn = this.riyadBooks[this.riyadBook[k]];
    return [this.riyad[k], "رياض الصالحين" + (bn ? "، " + bn : "")];
  },
};

function HomeScreen() {
  let cdEl = null, nxEl = null, ramEl = null;
  const s = {
    title: "الرئيسية", noHeader: true, refreshOnShow: true,
    build() {
      const [y, m, d] = Prayer.ymd(Date.now()), hd = Hijri.of(y, m, d), t = Prayer.forDay(y, m, d), nx = Prayer.next(false), cur = Prayer.current();
      const today = P.today();
      const sky = P.get("live_sky", true), head = h("div", { class: "home-hd" + (sky ? " sky" : "") }, sky ? LiveSky.make(t) : null,
        h("div", { class: "row center-y" }, h("img", { src: "../icons/logo_word.png", class: "home-logo", alt: "جهاد" }), h("span", { class: "flex" }),
          h("button", { class: "loc-chip", onclick: go(LocationScreen) }, icon("pin", 16), Loc.name()),
          h("button", { class: "hbtn light", onclick: go(SettingsScreen), "aria-label": "الإعدادات" }, icon("gear", 22))),
        h("div", { class: "home-date" }, Hijri.format(hd) + " • " + Hijri.greg(y, m, d)),
        nxEl = h("div", { class: "home-next" }, "الصلاة القادمة: " + PNAMES[nx[0]] + "  " + Prayer.fmt(nx[1])),
        cdEl = h("div", { class: "home-cd" }, Prayer.countdown(nx[1] - Date.now())),
        h("div", { class: "home-five" }, FIVE.map((pi, k) => {
          const st = Track.pray(today, k);
          return h("button", { class: "pfive" + (pi === nx[0] ? " cur" : "") + (st ? " done" : ""), onclick: () => {
            if (Date.now() < t[pi]) { toast("لسه وقت " + PNAMES[pi] + " ما دخلش"); return; }
            pickPrayer(today, k, () => App.refresh());
          } }, h("small", null, PNAMES[pi]), h("b", null, Prayer.fmt(t[pi], true)), h("span", { class: "pmark" }, st ? icon("done", 14) : null));
        })));
      const out = [head, installHint(), alertsHint()];
      if (P.get("loc_mode", -1) < 0) out.push(titled("pin", "حدد موقعك لمواقيت دقيقة", null, body("المواقيت دلوقتي على القاهرة. تقدر تحدد موقعك تلقائيًا أو تختار مدينتك."),
        h("div", { class: "row gap" }, btn("تحديد تلقائي", true, () => Loc.detect(false, () => App.refresh())), btn("اختيار مدينة", false, go(LocationScreen)))));
      if (hd[1] === 9) out.push(ramadanCard(t));
      // الكروت بالترتيب اللي المستخدم اختاره، واللي مخفي مايظهرش
      const make = {
        progress: progressCard, quick: () => HomeCfg.tiles().length ? quickTiles() : null, ayah: ayahCard, challenge: challengeCard, question: questionCard, hadith: hadithCard,
        event: () => { const ev = Hijri.upcoming(30)[0]; return ev ? tapCard(CalendarScreen, titled("calendar", "مناسبة قادمة", ev.i === 0 ? "اليوم" : ev.i === 1 ? "غدًا" : "بعد " + num(ev.i) + " يوم", h("div", { class: "t1" }, ev.t), h("div", { class: "t2" }, Hijri.format(ev.hd) + " • " + Hijri.greg(...ev.g)))) : null; },
      };
      HomeCfg.order().forEach(id => { if (HomeCfg.shown(id)) { const v = make[id](); if (v) out.push(v); } });
      out.push(h("div", { class: "center pad" }, chip("تخصيص الرئيسية", false, go(HomeEdit))));
      out.push(h("div", { class: "copy" }, COPYRIGHT));
      return h("div", { class: "home" }, out);
      function ramadanCard(t) {
        const now = Date.now(), imsak = t[0] - 600000; let label, at;
        if (now < imsak) { label = "باقي على الإمساك"; at = imsak; } else if (now < t[4]) { label = "باقي على الإفطار"; at = t[4]; }
        else { label = "باقي على إمساك الغد"; at = Prayer.forDay(...Prayer.addDays(y, m, d, 1))[0] - 600000; }
        const fasted = Track.fast(today) > 0;
        s._ramAt = at;
        return titled("moon", "رمضان كريم", "يوم " + num(hd[2]), h("div", { class: "row center-y" }, h("div", { class: "flex" }, body(label), ramEl = h("b", { class: "big" }, Prayer.countdown(at - now))),
          h("div", null, body("الإمساك " + Prayer.fmt(imsak)), body("الإفطار " + Prayer.fmt(t[4])))),
          h("div", { class: "row gap" }, btn(fasted ? "✓ صائم اليوم" : "سجّل صيام اليوم", !fasted, () => { P.put("fast_" + today, fasted ? 0 : 1); App.refresh(); }), btn("وضع رمضان", false, go(RamadanHome))));
      }
    },
    tick() {
      const nx = Prayer.next(false);
      if (cdEl) cdEl.textContent = Prayer.countdown(nx[1] - Date.now());
      if (nxEl) nxEl.textContent = arDigits("الصلاة القادمة: " + PNAMES[nx[0]] + "  " + Prayer.fmt(nx[1]));
      if (ramEl && s._ramAt) ramEl.textContent = Prayer.countdown(s._ramAt - Date.now());
    },
  };
  return s;
}

/** كارت كله بيتضغط (الأزرار اللي جواه بتشتغل لوحدها) */
function tapCard(to, el, isFn) { el.classList.add("tap"); el.addEventListener("click", e => { if (!e.target.closest("button,a,input")) isFn ? to() : App.push(to()); }); return el; }
/** سماء رأس الرئيسية بتتبع مواقيت الصلاة: ليل بنجوم وهلال، وشمس بتتحرك بالنهار */
const LiveSky = {
  PAL: [[0x0E1B33, 0x1B2A4A], [0x2B2F5E, 0x9C6378], [0x3F8DB8, 0x3A9479], [0x2F8FAE, 0x2A8466], [0xB98039, 0x6E5233], [0xB65A3C, 0x4A2D5E]],
  stars: Array.from({ length: 30 }, (_, i) => { const r = k => { const x = Math.sin((i + 1) * k) * 43758.5453; return x - Math.floor(x); }; return [r(12.9898), r(78.233) * .8, r(37.719) * 6.28]; }),
  colors(t, now) {
    const m = 60000, kt = [t[0] - 40 * m, t[0] + 10 * m, t[1] + 25 * m, t[2], t[3] + (t[4] - t[3]) / 2, t[4], t[5] + 25 * m], kp = [0, 1, 2, 3, 4, 5, 0]; let a = 0, b = 0, x = 0;
    for (let i = 0; i + 1 < kt.length; i++) if (now >= kt[i] && now < kt[i + 1]) { a = kp[i]; b = kp[i + 1]; x = (now - kt[i]) / (kt[i + 1] - kt[i]); }
    const k = Math.max(0, (x - .65) / .35), n = c => parseInt(c.replace("#", ""), 16), cs = getComputedStyle(document.documentElement), pr = n(cs.getPropertyValue("--primary").trim()), dp = n(cs.getPropertyValue("--deep").trim());
    return [mix(n(mix(this.PAL[a][0], this.PAL[b][0], k)), pr, .18), mix(n(mix(this.PAL[a][1], this.PAL[b][1], k)), dp, .3)];
  },
  make(t) {
    const cv = h("canvas", { class: "sky-cv", "aria-hidden": "true" }); let last = 0;
    const draw = ts => {
      if (!cv.isConnected) { if (last) return; requestAnimationFrame(draw); return; }
      requestAnimationFrame(draw); if (document.hidden || ts - last < 80 && last) return; const still = !P.get("anim", true); if (still && last && ts - last < 30000) return; last = ts || 1;
      const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const c = cv.getContext("2d"), now = Date.now(), sec = ts / 1000, [c0, c1] = this.colors(t, now); c.setTransform(d, 0, 0, d, 0, 0); let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c0); g.addColorStop(1, c1); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (now < t[1] || now > t[4]) {
        for (const s of this.stars) { const tw = .5 + .5 * Math.sin(sec * 1.4 + s[2]); c.fillStyle = "rgba(255,255,255," + (.25 + .45 * tw) + ")"; c.beginPath(); c.arc(s[0] * W, s[1] * H, .8 + tw, 0, 7); c.fill(); }
        const x = W * .16, y = H * .3; c.fillStyle = "rgba(255,241,194,.9)"; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); c.fillStyle = c0; c.beginPath(); c.arc(x + 5.9, y - 2.6, 11.2, 0, 7); c.fill();
      } else {
        const f = Math.max(0, Math.min(1, (now - t[1]) / (t[4] - t[1]))), x = W - W * (.08 + .84 * f), y = H - Math.sin(Math.PI * f) * H * .72 - 10, r = 38 * (1 + .06 * Math.sin(sec * 1.5));
        g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,231,163,.4)"); g.addColorStop(1, "rgba(255,231,163,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = "rgba(255,224,138,.95)"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill();
      }
      c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 1.1; for (let y = -23; y < H + 46; y += 46) for (let x = -23; x < W + 46; x += 46) for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i < 4; i++) { const a = (k * 45 + i * 90 + 45) * Math.PI / 180; c[i ? "lineTo" : "moveTo"](x + 16.5 * Math.cos(a), y + 16.5 * Math.sin(a)); } c.closePath(); c.stroke(); }
    };
    requestAnimationFrame(draw); return cv;
  },
};

function progressRow(name, val, p) { return h("div", { class: "prog" }, h("div", { class: "row" }, h("span", { class: "flex" }, name), h("span", { class: "t2" }, val)), bar(p)); }

function progressCard() {
  const today = P.today(), pr = Track.count(today);
  const ad = (adhkarDone(0) ? 1 : 0) + (adhkarDone(1) ? 1 : 0), tsb = tasbihToday(), goal = P.get("tsb_goal", 100);
  const kd = Khatma.day();
  return tapCard(() => App.showTab(3), titled("chart", "إنجاز اليوم", null,
    progressRow("الصلوات", num(pr) + " من " + num(5), pr / 5),
    progressRow("أذكار الصباح والمساء", num(ad) + " من " + num(2), ad / 2),
    kd && kd.k ? progressRow("ورد القرآن", kd.done ? "تم" : kd.progress(), kd.frac) : null,
    progressRow("التسبيح", num(tsb) + " من " + num(goal), tsb / goal)), true);
}

function quickTiles() {
  return h("div", null, grid4(...HomeCfg.tiles().map(id => { const x = HomeCfg.sc(id); return tile(x[1], x[2], () => HomeCfg.open(id)); })));
}

// ---------- تخصيص الرئيسية: الكروت وترتيبها، والاختصارات ----------
const HomeCfg = {
  CARDS: [["progress", "إنجاز اليوم", "chart"], ["quick", "الاختصارات", "grid"], ["ayah", "آية اليوم", "book"], ["challenge", "تحدي اليوم", "flag"], ["question", "سؤال اليوم", "lamp"], ["hadith", "حديث اليوم", "quote"], ["event", "مناسبة قادمة", "calendar"]],
  SC: [["qibla", "kaaba", "القبلة", () => QiblaScreen()], ["tasbih", "beads", "السبحة", () => TasbihScreen()], ["wird", "book", "ورد القرآن", () => WirdScreen()], ["times", "clock", "مواقيت الصلاة", () => TimesScreen()],
    ["library", "layers", "المكتبة الإسلامية", () => LibraryHome()], ["assistant", "search", "المساعد الذكي", () => AssistantScreen()], ["guides", "mosque", "الشرح المصوّر", () => GuidesHome()], ["ruqyah", "shield", "الرقية الشرعية", () => RuqyahScreen()],
    ["reciters", "headphones", "القرّاء", () => RecitersScreen()], ["mushaf", "book", "المصحف", 1], ["adhkar", "beads", "الأذكار", 2], ["radio", "radio", "الإذاعات", () => RadioScreen()],
    ["lectures", "lecture", "المحاضرات", () => LecturesHome()], ["podcasts", "podcasts", "البودكاست", () => PodcastsHome()], ["kids", "gift", "ركن الأطفال", () => KidsHome()], ["tajweed", "mic", "تعليم التجويد", () => TajweedHome()],
    ["tasmee", "mic", "التسميع", () => TasmeeScreen()], ["calendar", "calendar", "التقويم الهجري", () => CalendarScreen()], ["zakat", "coins", "حاسبة الزكاة", () => ZakatScreen()], ["names", "star", "أسماء الله الحسنى", () => NamesScreen()],
    ["prophets", "user", "قصص الأنبياء", () => StoriesHome(0)], ["history", "layers", "التاريخ الإسلامي", () => HistoryScreen()], ["duas", "hands", "الأدعية", () => DuasScreen(0)], ["challenge", "flag", "تحدي اليوم", () => DailyChallenge()],
    ["quiz", "flag", "المسابقات", () => QuizHub()], ["hifz", "star", "الحفظ والتسميع", () => HifzHome()],
    ["report", "chart", "تقرير الأسبوع", () => WeeklyReport()], ["mawarith", "chart", "حاسبة المواريث", () => MawarithScreen()], ["reels", "film", "ريلز", () => ReelsScreen()]],
  DEF: ["qibla", "tasbih", "wird", "times", "library", "assistant", "guides", "ruqyah"],
  order() { const ids = this.CARDS.map(c => c[0]); const o = (P.get("home_order", []) || []).filter(x => ids.includes(x)); ids.forEach(x => { if (!o.includes(x)) o.push(x); }); return o; },
  shown(id) { return P.get("home_show_" + id, true); },
  sc(id) { return this.SC.find(x => x[0] === id); },
  tiles() { return (P.get("home_tiles", null) || this.DEF).filter((x, i, a) => this.sc(x) && a.indexOf(x) === i); },
  open(id) { const x = this.sc(id); if (!x) return; if (typeof x[3] === "number") App.showTab(x[3]); else App.push(x[3]()); },
  reset() { P.put("home_order", []); P.put("home_tiles", this.DEF.slice()); this.CARDS.forEach(c => P.put("home_show_" + c[0], true)); },
};

function HomeEdit() {
  return screen("تخصيص الرئيسية", () => {
    const ord = HomeCfg.order(), ts = HomeCfg.tiles();
    const mv = (arr, i, d, key) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; P.put(key, arr); App.refresh(); };
    const arrow = (ic, on, fn) => h("button", { class: "hbtn", disabled: !on, style: { opacity: on ? 1 : 0.3 }, onclick: on ? fn : null, "aria-label": ic === "close" ? "شيل" : ic === "up" ? "لفوق" : "لتحت" }, icon(ic === "close" ? "close" : ic === "up" ? "arrow_up" : "arrow_down", 22));
    return h("div", null,
      section("الكروت"), h("div", { class: "t2 pad-s" }, "شغّل أو اقفل أي كارت، ورتّبهم بالأسهم"),
      card(...ord.map((id, i) => { const c = HomeCfg.CARDS.find(x => x[0] === id); return h("div", { class: "row center-y pad-s" }, h("span", { class: "item-ic" }, icon(c[2], 20)), h("b", { class: "flex", style: { opacity: HomeCfg.shown(id) ? 1 : 0.45 } }, c[1]),
        arrow("up", i > 0, () => mv(ord, i, -1, "home_order")), arrow("down", i < ord.length - 1, () => mv(ord, i, 1, "home_order")),
        h("input", { type: "checkbox", class: "switch", "aria-label": c[1], checked: HomeCfg.shown(id), onchange: e => { P.put("home_show_" + id, e.target.checked); App.refresh(); } })); })),
      section("الاختصارات"), h("div", { class: "t2 pad-s" }, "اللي ظاهرين في الرئيسية، ورتّبهم أو شيل اللي مش محتاجه"),
      card(...(ts.length ? ts.map((id, i) => { const x = HomeCfg.sc(id); return h("div", { class: "row center-y pad-s" }, h("span", { class: "item-ic" }, icon(x[1], 20)), h("b", { class: "flex" }, x[2]),
        arrow("up", i > 0, () => mv(ts, i, -1, "home_tiles")), arrow("down", i < ts.length - 1, () => mv(ts, i, 1, "home_tiles")),
        arrow("close", true, () => { ts.splice(i, 1); P.put("home_tiles", ts); App.refresh(); })); }) : [h("div", { class: "t2 pad" }, "مفيش اختصارات ظاهرة. ضيف من تحت.")])),
      section("ضيف اختصار"),
      card(...(HomeCfg.SC.filter(x => !ts.includes(x[0])).map(x => item(x[1], x[2], null, () => { ts.push(x[0]); P.put("home_tiles", ts); toast("اتضاف «" + x[2] + "»"); App.refresh(); })))),
      h("div", { class: "center pad" }, btn("رجّع الترتيب الأصلي", false, () => confirmBox("الترتيب الأصلي", "هترجع كروت الرئيسية واختصاراتها زي ما كانت في الأول.", "رجّعها", () => { HomeCfg.reset(); App.refresh(); toast("رجعت للترتيب الأصلي"); }))));
  });
}

function ayahCard() {
  return lazy(() => Q.load(), () => {
    const a = Q.ayahOfDay();
    return titled("book", "آية اليوم", null, qtext(Q.ayahText(a) + " " + Q.endMark(Q.ayahNo(a)), "big center"), h("div", { class: "small acc b center" }, Q.ref(a)),
      h("div", { class: "row gap pad-s" }, btn("التفسير", false, () => AyahSheet(a)), btn("افتح في المصحف", false, () => App.push(QuranReader(Q.pageOfAyah(a), a)))));
  });
}

// سؤال اليوم: سؤال واحد من بنك المسابقات بيتغيّر كل يوم
function questionCard() {
  const box = h("div");
  QuizBank.load().then(d => {
    const day = P.today(); let seed = 0; for (const ch of day) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const q = d.q[seed % d.q.length], cor = q.o[0];
    const opts = q.o.slice(); let r = seed; for (let i = opts.length - 1; i > 0; i--) { r = (r * 1103515245 + 12345) >>> 0; const j = r % (i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const chosen = P.get("qd_" + day, -1);
    box.replaceChildren(titled("flag", "سؤال اليوم", null, h("b", null, q.q),
      opts.map((o, i) => h("button", { class: "qzopt" + (chosen >= 0 && o === cor ? " ok" : chosen === i ? " no" : ""), style: { margin: "6px 0", width: "100%" }, disabled: chosen >= 0,
        onclick: () => { P.put("qd_" + day, i); QuizBank.note(q, o === cor); if (o === cor) QuizBank.add(q.d || 1); App.refresh(); } }, o)),
      chosen >= 0 ? body((opts[chosen] === cor ? "إجابة صح. " : "الإجابة الصح: " + cor + ". ") + q.e) : null,
      chosen >= 0 ? h("div", { class: "muted small" }, "المصدر: " + q.s) : null,
      chosen >= 0 ? chip("مسابقات أكتر", false, go(QuizHub)) : null));
  }).catch(() => {});
  return box;
}

function challengeCard() {
  const done = Challenge.doneToday(), st = Challenge.streak();
  return h("div", { class: "card tap row center-y", onclick: go(DailyChallenge) }, h("span", { class: "badge-ic" + (done ? " ok" : "") }, icon(done ? "done" : "flag", 22)),
    h("div", { class: "flex" }, h("b", null, done ? "خلّصت تحدي النهارده ✓" : "تحدي اليوم: ٥ أسئلة على القرآن"),
      h("div", { class: "t2" }, st > 0 ? "🔥 سلسلة " + num(st) + " يوم" + (done ? "، والتحدي الجاي بكرة" : "، متقطعهاش") : "رتّب كلمات، كمّل آية، واعرف السورة في دقيقتين")), icon("next", 16));
}

function hadithCard() {
  return lazy(() => Daily.hadith(), () => {
    const hd = Daily.hadithOfDay();
    return h("div", { class: "card tap", onclick: () => sheet(hd[1], [h("div", { class: "naskh" }, hd[0]), h("div", { class: "row gap" }, btn("نسخ", false, () => copy(hd[0] + "\n" + hd[1]), "copy"), btn("مشاركة", false, () => share(hd[0] + "\n" + hd[1]), "share"))], { tall: true }) },
      h("div", { class: "card-h" }, h("span", { class: "card-ic" }, icon("quote", 18)), h("b", null, "حديث اليوم")), h("div", { class: "naskh clamp6" }, hd[0]), h("div", { class: "t2 acc" }, hd[1]));
  });
}
