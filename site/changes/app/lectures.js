"use strict";
/* جهاد — نسخة الويب: المحاضرات (الشيوخ ← الدورات ← الحلقات) بنفس بيانات التطبيق ونفس مفاتيح التقدّم */

const Lec = {
  data: null,
  async load() { if (!this.data) this.data = LecWatch.merge(JSON.parse(JSON.stringify(await load("lectures.json")))); return this.data; },
  scholars() { return (this.data && this.data.scholars) || []; },
  courses() { return (this.data && this.data.courses) || []; },
  course(id) { return this.courses().find(c => c.id === id) || (String(id).startsWith("rec_") && typeof Reciters !== "undefined" ? (() => { const r = (Reciters.list || Reciters.EXTRA).find(x => "rec_" + x.key === id && x.yt); return r ? Reciters.ytCourse(r) : null; })() : null); },
  scholar(id) { return this.scholars().find(s => s.id === id) || null; },
  coursesOf(sid) { return this.courses().filter(c => c.s === sid); },
  audio(co) { return !!(co && co.sc); },
  scVid(co, i) { return "sc_" + co.id + "_" + i; },
  ids(co) {
    if (!co) return [];
    const cached = P.get("lec_ids_" + co.id, null);
    if (cached && cached.length) return cached;
    if (co.sc) { const n = Math.max(P.get("lec_n_" + co.id, 0), co.n || 0); return Array.from({ length: n }, (_, i) => this.scVid(co, i)); }
    return (co.v || []).map(x => x[0]);
  },
  saveIds(co, ids) {
    if (!ids || !ids.length) return;
    const a = co.rev ? ids.slice().reverse() : ids.slice();
    P.put("lec_ids_" + co.id, a);
  },
  count(co) { return Math.max(this.ids(co).length, co.n || 0); },
  title(co, i) {
    if (co.tt && i < co.tt.length) return co.tt[i];
    const vid = this.ids(co)[i];
    if (vid) { const t = P.get("lec_t_" + vid, ""); if (t) return t; }
    if (co.v && co.v[i] && (!vid || vid === co.v[i][0])) return co.v[i][1];
    return "الحلقة " + num(i + 1);
  },
  dur(co, i) {
    const vid = this.ids(co)[i];
    if (vid) { const d = P.get("lec_dur_" + vid, 0); if (d > 0) return this.mmss(d); }
    if (co.v && co.v[i] && co.v[i][2]) return arDigits(co.v[i][2]);
    return "";
  },
  saveTitle(vid, t) { if (vid && t && t.trim()) P.put("lec_t_" + vid, t.trim()); },
  prog(vid) {
    if (!vid) return 0;
    if (P.get("lec_done_" + vid, false)) return 1;
    const d = P.get("lec_dur_" + vid, 0), p = P.get("lec_pos_" + vid, 0);
    return d > 0 ? Math.min(1, p / d) : 0;
  },
  done(vid) { return !!vid && P.get("lec_done_" + vid, false); },
  doneCount(co) { return this.ids(co).filter(v => this.done(v)).length; },
  lastIndex(co) { return P.get("lec_idx_" + co.id, -1); },
  savePos(co, idx, vid, pos, dur) {
    if (!vid) return;
    if (dur > 0) P.put("lec_dur_" + vid, Math.round(dur));
    P.put("lec_pos_" + vid, Math.round(pos));
    if (dur > 0 && pos >= dur * 0.92) P.put("lec_done_" + vid, true);
    P.put("lec_idx_" + co.id, idx); if (!String(co.id).startsWith("rec_")) { P.put("lec_last", co.id); P.put("lec_last_t", Date.now()); }
  },
  mmss(sec) { sec = Math.max(0, Math.round(sec)); const hh = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return arDigits((hh ? hh + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0")); },
  norm(s) { return String(s || "").replace(/[\u064B-\u0652\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase(); },
  /** أرقام الحلقات وعناوينها من قائمة التشغيل الرسمية عن طريق خادم الموقع (لو متاح) */
  complete(co, after) {
    if (this.audio(co) || !co.pl || !navigator.onLine) return;
    const have = (P.get("lec_ids_" + co.id, []) || []).length;
    const needT = this.ids(co).some((v, i) => !(co.tt && co.tt[i]) && !P.get("lec_t_" + v, "") && !(co.v && co.v[i]));
    const due = have === 0 || (have < (co.n || 0) && Date.now() - P.get("lec_pl_t_" + co.id, 0) > 86400000);
    if (!due && !needT) return;
    P.put("lec_pl_t_" + co.id, Date.now());
    this.yt(co.pl).then(j => {
      if (!j || !j.items || !j.items.length) return;
      if (j.items.length >= have) this.saveIds(co, j.items.map(x => x.id));
      j.items.forEach(x => { if (x.t && !P.get("lec_t_" + x.id, "")) this.saveTitle(x.id, x.t); });
      after && after();
    }).catch(() => {});
  },
  _yt: {},
  yt(pl) {
    if (!this._yt[pl]) this._yt[pl] = fetch("/api/yt?pl=" + encodeURIComponent(pl)).then(r => r.ok ? r.json() : null).catch(() => null);
    return this._yt[pl];
  },
  sortKey(n) { return String(n || "").replace(/^(الشيخ|د\.)\s*/, "").replace(/[أإآ]/g, "ا").trim(); },
  sortedScholars() { return this.scholars().slice().sort((a, b) => this.sortKey(a.n).localeCompare(this.sortKey(b.n), "ar")); },
  coursesLabel(n) { return n === 1 ? "دورة واحدة" : n === 2 ? "دورتين" : num(n) + (Lec.plural(n) ? " دورات" : " دورة"); },
  lessonsLabel(n) { return n === 1 ? "حلقة واحدة" : n === 2 ? "حلقتين" : num(n) + (Lec.plural(n) ? " حلقات" : " حلقة"); },
  plural(n) { const m = n % 100; return n > 2 && m >= 3 && m <= 10; },
  /** صورة الشيخ: صورة قناته الرسمية على يوتيوب */
  avatar(sc, label) {
    const el = netimg(P.get("lec_av_" + sc.id, ""), label || sc.n, null, "round");
    const stale = Date.now() - P.get("lec_av_t_" + sc.id, 0) > 30 * 86400000;
    if (stale && sc.av && navigator.onLine) this.yt(sc.av).then(j => {
      if (!j || !j.av) return;
      P.put("lec_av_" + sc.id, j.av); P.put("lec_av_t_" + sc.id, Date.now());
      el.setSrc(j.av);
    });
    return el;
  },
  /** صورة الدورة: صورة أول حلقة من يوتيوب، والصوتي أيقونة سماعة */
  thumb(co, cls) {
    if (this.audio(co)) return netimg("", co.t, "headphones", cls);
    const ids = (P.get("lec_ids_" + co.id, []) || []);
    const id = ids[0] || co.th || (co.v && co.v[0] && co.v[0][0]) || P.get("lec_th_" + co.id, "");
    const el = netimg(id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : "", co.t, "video_library", cls);
    if (!id && co.pl && navigator.onLine) this.yt(co.pl).then(j => {
      if (!j || !j.th) return;
      P.put("lec_th_" + co.id, j.th);
      el.setSrc("https://i.ytimg.com/vi/" + j.th + "/hqdefault.jpg");
    });
    return el;
  },
  search(q) {
    const r = [], nq = this.norm(q).trim();
    if (nq.length < 2) return r;
    for (const co of this.courses()) {
      if (r.length >= 60) break;
      const sc = this.scholar(co.s);
      if (this.norm(co.t + " " + co.d + " " + (sc ? sc.n : "")).includes(nq)) r.push([co, -1]);
      const n = this.count(co);
      for (let k = 0; k < n && r.length < 60; k++) { const t = this.title(co, k); if (!t.startsWith("الحلقة ") && this.norm(t).includes(nq)) r.push([co, k]); }
    }
    return r;
  },
  open(co, idx) { App.push(this.audio(co) ? SoundCloudScreen(co, idx) : LecturePlayer(co, idx)); },
};

function LecturesHome() {
  let q = "";
  const s = {
    title: "المحاضرات",
    build() {
      return lazy(() => Lec.load(), () => {
        const results = h("div"), list = h("div");
        const inp = h("input", { class: "input", placeholder: "دوّر على شيخ أو دورة أو درس", value: q, oninput: e => { q = e.target.value; show(); } });
        const show = () => {
          results.replaceChildren();
          list.hidden = q.trim().length >= 2;
          if (q.trim().length < 2) return;
          const r = Lec.search(q);
          if (!r.length) { results.append(empty("مفيش نتايج للكلمة دي")); return; }
          r.forEach(([co, k]) => {
            const sc = Lec.scholar(co.s), sn = sc ? sc.n : "";
            results.append(k < 0 ? item(Lec.audio(co) ? "headphones" : "video_library", co.t, sn, go(() => CourseScreen(co.id)))
              : item("play", Lec.title(co, k), co.t + " • " + sn, () => Lec.open(co, k)));
          });
        };
        list.append(resumeCard() || "", section("الشيوخ"),
          ...Lec.sortedScholars().map(sc => h("div", { class: "card tap lec-sch", onclick: go(() => ScholarScreen(sc.id)) },
            Lec.avatar(sc), h("div", { class: "flex" }, h("b", null, sc.n), h("div", { class: "t2 clamp2" }, sc.d), h("div", { class: "small acc b" }, Lec.coursesLabel(Lec.coursesOf(sc.id).length))),
            icon("next", 18))));
        show();
        return h("div", null, h("div", { class: "search-box" }, icon("search", 20), inp), results, list);
      });
    },
  };
  s.onShow = () => { if (!s._lw) { s._lw = true; LecWatch.check().then(n => { if (n) { Lec.data = null; if (App.top() === s) App.refresh(); } }).catch(() => {}); } };
  return s;
}

function resumeCard() {
  const co = Lec.course(P.get("lec_last", ""));
  if (!co) return null;
  const idx = Math.max(0, Lec.lastIndex(co)), vid = Lec.ids(co)[idx];
  return h("div", { class: "card tap", onclick: () => Lec.open(co, idx) },
    h("div", { class: "row gap", style: { alignItems: "center" } }, h("span", { class: "acc" }, icon("play_circle", 40)),
      h("div", { class: "flex" }, h("div", { class: "small acc b" }, Lec.audio(co) ? "كمّل الاستماع" : "كمّل المشاهدة"), h("b", null, Lec.title(co, idx)), h("div", { class: "t2" }, co.t))),
    h("div", { style: { marginTop: "8px" } }, bar(Lec.prog(vid))));
}

function ScholarScreen(sid) {
  const sc = Lec.scholar(sid);
  return screen(sc ? sc.n : "المحاضرات", () => {
    const cs = Lec.coursesOf(sid), cats = (Lec.data && Lec.data.cats) || [];
    const out = [sc ? h("div", { class: "card lec-sch" }, Lec.avatar(sc, sc.n), h("div", { class: "flex" }, h("div", { class: "t2" }, sc.d), h("div", { class: "small acc b" }, Lec.coursesLabel(cs.length)))) : ""];
    const order = cats.map((_, i) => i).sort((a, b) => (cats[b] === LecWatch.CAT) - (cats[a] === LecWatch.CAT));
    for (const ci of order.concat([cats.length])) {
      const inCat = cs.filter(co => ci < cats.length ? co.c === ci : !(co.c >= 0 && co.c < cats.length));
      if (!inCat.length) continue;
      out.push(section(ci < cats.length ? cats[ci] : "دروس متفرقة"));
      for (const co of inCat.filter(c => !Lec.audio(c)).concat(inCat.filter(c => Lec.audio(c)))) {
        const n = Lec.count(co), dn = Lec.doneCount(co);
        const sub = (Lec.audio(co) ? "صوتي" : "فيديو") + (n > 0 ? " • " + Lec.lessonsLabel(n) : "") + (dn > 0 ? " • خلصت " + num(dn) : "");
        out.push(h("div", { class: "item tap lec-co", onclick: go(() => CourseScreen(co.id)) }, Lec.thumb(co, "lec-th"),
          h("div", { class: "item-t" }, h("div", { class: "t1 clamp2" }, co.t), h("div", { class: "t2 clamp2" }, co.d), h("div", { class: "small acc" }, sub))));
      }
    }
    return h("div", null, out);
  }, { refreshOnShow: true });
}

function CourseScreen(cid) {
  const co = Lec.course(cid);
  const s = screen(co ? co.t : "الدورة", () => {
    if (!co) return empty("الدورة دي مش موجودة");
    const sc = Lec.scholar(co.s), n = Lec.count(co), dn = Lec.doneCount(co), last = Lec.lastIndex(co), start = Math.max(0, last);
    const out = [h("div", { class: "card" },
      h("div", { class: "lec-sch", style: { padding: 0 } }, Lec.audio(co) && sc ? Lec.avatar(sc) : Lec.thumb(co, "lec-th big"),
        h("div", { class: "flex" }, h("div", { class: "acc b" }, sc ? sc.n : ""), h("div", { class: "t2" }, co.d))),
      h("div", { class: "t3 small", style: { margin: "10px 0 6px" } }, (n > 0 ? Lec.lessonsLabel(n) + " • " : "") + (dn > 0 ? "خلصت " + num(dn) : "لسه مبدأتش")), bar(n ? dn / n : 0),
      h("div", { style: { marginTop: "10px" } }, btn(last >= 0 ? "كمّل من «" + Lec.title(co, start) + "»" : (Lec.audio(co) ? "ابدأ الاستماع" : "ابدأ الدورة"), true, () => Lec.open(co, start), "play"))),
      section("الحلقات")];
    if (n === 0) out.push(empty(Lec.audio(co) ? "الحلقات هتظهر هنا أول ما تبدأ السلسلة" : "الحلقات هتظهر هنا أول ما تبدأ الدورة"));
    const ids = Lec.ids(co);
    for (let k = 0; k < n; k++) {
      const vid = ids[k], done = Lec.done(vid), cur = k === last, pr = Lec.prog(vid), d = Lec.dur(co, k);
      out.push(h("div", { class: "item tap lrow" + (cur ? " cur" : ""), onclick: () => Lec.open(co, k) },
        h("span", { class: "lnum" + (done ? " done" : "") }, done ? icon("check", 18) : num(k + 1)),
        h("div", { class: "item-t" }, h("div", { class: "t1" }, Lec.title(co, k)),
          pr > 0 && !done ? h("div", { style: { marginTop: "4px" } }, bar(pr)) : d ? h("div", { class: "t2" }, d) : null),
        icon("play", 20)));
    }
    return h("div", null, out);
  }, { refreshOnShow: true });
  s.onShow = () => { if (co) Lec.complete(co, () => { if (App.top() === s) App.refresh(); }); };
  return s;
}

// ---------- مشغّل يوتيوب بأزرار جهاد (من مميزات OWLVID) ----------
let _ytReady = null;
function ytApi() {
  if (_ytReady) return _ytReady;
  _ytReady = new Promise((res, rej) => {
    if (window.YT && window.YT.Player) { res(window.YT); return; }
    window.onYouTubeIframeAPIReady = () => res(window.YT);
    const sc = document.createElement("script"); sc.src = "https://www.youtube.com/iframe_api"; sc.onerror = () => { _ytReady = null; rej(new Error("yt")); };
    document.head.append(sc);
    setTimeout(() => rej(new Error("timeout")), 20000);
  });
  return _ytReady;
}

function LecturePlayer(co, idx) {
  let player = null, timer = null, hideT = null, idx0 = idx, locked = false, night = 0, lastTap = 0, ab = null;
  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const box = h("div", { class: "vbox" }, h("div", { id: "yt" }));
  const hud = h("div", { class: "vhud" });
  const nightL = h("div", { class: "vnight" });
  const cur = h("span", { class: "vtime" }, "٠:٠٠"), tot = h("span", { class: "vtime" }, "٠:٠٠");
  const seek = h("input", { type: "range", class: "range", min: 0, max: 1000, value: 0 });
  const playB = h("button", { class: "hbtn", "aria-label": "تشغيل" }, icon("play", 40));
  const speedB = h("button", { class: "hbtn small b", style: { color: "#fff" } }, "١×");
  const lockB = h("button", { class: "hbtn vlock", hidden: true, "aria-label": "فتح القفل" }, icon("lock", 22));
  const titleEl = h("b", { class: "flex", style: { padding: "0 6px" } });
  const ctl = h("div", { class: "vctl" },
    h("div", { class: "row", style: { alignItems: "center", padding: "6px" } }, titleEl,
      h("button", { class: "hbtn", onclick: () => { night = (night + 1) % 4; nightL.style.opacity = [0, .25, .45, .6][night]; flash(night ? "تعتيم " + num(night) : "بدون تعتيم", "moon"); } }, icon("moon", 22)),
      h("button", { class: "hbtn", onclick: () => { locked = true; ctl.classList.add("off"); lockB.hidden = false; flash("الشاشة مقفولة", "lock"); } }, icon("lock", 22)),
      h("button", { class: "hbtn", onclick: fullscreen }, icon("fullscreen", 22))),
    h("div", { class: "vmid" },
      h("button", { class: "hbtn", onclick: () => go_(idx0 + 1) }, icon("skip_next", 30)),
      h("button", { class: "hbtn", onclick: () => jump(10) }, icon("fwd10", 32)),
      playB,
      h("button", { class: "hbtn", onclick: () => jump(-10) }, icon("replay10", 32)),
      h("button", { class: "hbtn", onclick: () => go_(idx0 - 1) }, icon("skip_prev", 30))),
    h("div", { class: "vbot" }, cur, seek, tot, speedB,
      h("button", { class: "hbtn", style: { color: "#fff" }, onclick: abLoop, title: "تكرار مقطع" }, icon("repeat", 20))));
  const layer = h("div", { class: "vlayer" });
  box.append(layer, nightL, ctl, hud, lockB);

  function flash(t, ic) { hud.replaceChildren(ic ? icon(ic, 22) : "", h("span", null, t)); hud.classList.add("on"); clearTimeout(hud._t); hud._t = setTimeout(() => hud.classList.remove("on"), 900); }
  function show() { if (locked) return; ctl.classList.remove("off"); clearTimeout(hideT); hideT = setTimeout(() => { if (player && player.getPlayerState && player.getPlayerState() === 1) ctl.classList.add("off"); }, 3200); }
  function jump(d) { if (!player) return; const t = Math.max(0, player.getCurrentTime() + d); player.seekTo(t, true); flash((d > 0 ? "+" : "−") + num(Math.abs(d)) + " ثانية", d > 0 ? "fwd10" : "replay10"); show(); }
  function fullscreen() {
    const el = box;
    if (document.fullscreenElement || box.classList.contains("full")) { if (document.exitFullscreen && document.fullscreenElement) document.exitFullscreen(); box.classList.remove("full"); return; }
    if (el.requestFullscreen) el.requestFullscreen().then(() => { try { window.screen.orientation.lock("landscape").catch(() => {}); } catch (e) {} }).catch(() => box.classList.add("full"));
    else box.classList.add("full");
  }
  function abLoop() {
    if (!player) return;
    const t = player.getCurrentTime();
    if (!ab) { ab = [t, null]; flash("بداية المقطع اتحددت", "repeat"); }
    else if (ab[1] == null) { if (t > ab[0] + 1) { ab[1] = t; flash("تكرار المقطع شغّال", "repeat"); } }
    else { ab = null; flash("التكرار اتلغى", "repeat"); }
  }
  layer.addEventListener("click", e => {
    if (locked) { lockB.hidden = false; return; }
    const now = Date.now(), r = box.getBoundingClientRect();
    if (now - lastTap < 300) { jump(e.clientX - r.left > r.width / 2 ? 10 : -10); lastTap = 0; return; }
    lastTap = now;
    setTimeout(() => { if (lastTap === now) { if (ctl.classList.contains("off")) show(); else ctl.classList.add("off"); } }, 310);
  });
  ctl.addEventListener("click", e => { if (e.target === ctl) ctl.classList.add("off"); else show(); });
  lockB.onclick = () => { locked = false; lockB.hidden = true; show(); flash("اتفتح القفل", "unlock"); };
  playB.onclick = () => { if (!player) return; const st = player.getPlayerState(); if (st === 1) player.pauseVideo(); else player.playVideo(); show(); };
  speedB.onclick = () => { if (!player) return; const r = player.getPlaybackRate(), i = speeds.indexOf(r); const nr = speeds[(i + 1) % speeds.length]; player.setPlaybackRate(nr); P.put("lec_speed", nr); speedB.textContent = arDigits(String(nr).replace(/^0/, "")) + "×"; flash("السرعة " + arDigits(String(nr)) + "×", "speed"); };
  seek.oninput = () => { if (!player) return; const d = player.getDuration() || 0; cur.textContent = Lec.mmss(seek.value / 1000 * d); };
  seek.onchange = () => { if (!player) return; const d = player.getDuration() || 0; player.seekTo(seek.value / 1000 * d, true); show(); };

  function vidAt(i) { return Lec.ids(co)[i]; }
  function go_(i) {
    if (!player || !player.loadVideoById) return;
    const n = Lec.count(co);
    if (i < 0 || (n && i >= n)) return;
    save();
    idx0 = i; ab = null;
    const vid = vidAt(i);
    if (vid) { const st = Lec.done(vid) ? 0 : P.get("lec_pos_" + vid, 0); player.loadVideoById({ videoId: vid, startSeconds: st > 5 ? st - 3 : 0 }); }
    else if (co.pl) player.playVideoAt(i);
    s.sync();
  }
  function save() {
    if (!player || !player.getCurrentTime) return;
    const vid = (player.getVideoData && player.getVideoData().video_id) || vidAt(idx0);
    const t = player.getCurrentTime(), d = player.getDuration();
    if (vid && t > 0) Lec.savePos(co, idx0, vid, t, d);
  }
  function tick() {
    if (!player || !player.getCurrentTime) return;
    const t = player.getCurrentTime(), d = player.getDuration() || 0;
    if (ab && ab[1] != null && t >= ab[1]) player.seekTo(ab[0], true);
    cur.textContent = Lec.mmss(t); tot.textContent = Lec.mmss(d);
    if (document.activeElement !== seek) seek.value = d ? Math.round(t / d * 1000) : 0;
    if (Math.round(t) % 5 === 0) save();
  }
  const list = h("div");
  const s = {
    title: co.t, isVideo: true,
    build() {
      titleEl.textContent = arDigits(Lec.title(co, idx0));
      return h("div", null, box, list);
    },
    sync() {
      titleEl.textContent = arDigits(Lec.title(co, idx0));
      const n = Lec.count(co), ids = Lec.ids(co);
      list.replaceChildren(h("div", { class: "card" }, h("b", null, Lec.title(co, idx0)), h("div", { class: "t2" }, co.t + (n ? " • الحلقة " + num(idx0 + 1) + " من " + num(n) : ""))), section("الحلقات"));
      for (let k = 0; k < n; k++) {
        const vid = ids[k], done = Lec.done(vid);
        list.append(h("div", { class: "item tap lrow" + (k === idx0 ? " cur" : ""), onclick: () => { go_(k); window.scrollTo(0, 0); } },
          h("span", { class: "lnum" + (done ? " done" : "") }, done ? icon("check", 18) : num(k + 1)), h("div", { class: "item-t" }, h("div", { class: "t1" }, Lec.title(co, k)))));
      }
    },
    onShow() {
      this.sync();
      if (this._init) return;
      this._init = true;
      ytApi().then(YT => {
        const vid = vidAt(idx0), st = vid && !Lec.done(vid) ? P.get("lec_pos_" + vid, 0) : 0;
        const pv = { controls: 0, rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, fs: 0, disablekb: 1, hl: "ar", start: st > 5 ? Math.floor(st - 3) : 0 };
        if (!vid && co.pl) { pv.listType = "playlist"; pv.list = co.pl; pv.index = idx0; }
        player = new YT.Player("yt", {
          videoId: vid || undefined, playerVars: pv,
          events: {
            onReady: () => { const sp = P.get("lec_speed", 1); player.setPlaybackRate(sp); speedB.textContent = arDigits(String(sp).replace(/^0/, "")) + "×"; player.playVideo(); show(); },
            onStateChange: e => {
              playB.replaceChildren(icon(e.data === 1 ? "pause" : "play", 40));
              if (e.data === 1) {
                const pl = player.getPlaylist && player.getPlaylist();
                if (pl && pl.length && !(P.get("lec_ids_" + co.id, []) || []).length) { Lec.saveIds(co, co.rev ? pl.slice().reverse() : pl); }
                const vd = player.getVideoData && player.getVideoData();
                if (vd && vd.video_id) { if (vd.title) Lec.saveTitle(vd.video_id, vd.title); const i = Lec.ids(co).indexOf(vd.video_id); if (i >= 0 && i !== idx0) idx0 = i; }
                s.sync(); show();
              }
              if (e.data === 2) { save(); ctl.classList.remove("off"); }
              if (e.data === 0) { const vd = player.getVideoData(); if (vd && vd.video_id) P.put("lec_done_" + vd.video_id, true); save(); if (!co.pl || vidAt(idx0)) { s._auto = true; go_(idx0 + 1); } }
            },
            onError: () => { toast("الحلقة دي مش متاحة للتشغيل دلوقتي"); const k = idx0; if (s._auto && navigator.onLine !== false) setTimeout(() => { if (player && idx0 === k && player.getPlayerState() !== 1) go_(k + 1); }, 5000); },
          },
        });
        timer = setInterval(tick, 1000);
      }).catch(() => list.prepend(empty("تعذّر تحميل مشغّل الفيديو. اتأكد من الإنترنت.")));
      Lec.complete(co, () => this.sync());
    },
    onHide() { this._init = false; save(); clearInterval(timer); try { player && player.destroy(); } catch (e) {} player = null; if (document.fullscreenElement) document.exitFullscreen(); },
  };
  return s;
}

// ---------- السلاسل الصوتية (مشغّل ساوندكلاود الرسمي) ----------
function SoundCloudScreen(co, idx) {
  let W = null, timer = null, started = false, curI = idx;
  const sc = Lec.scholar(co.s);
  const now = h("div", { class: "t2" }, "بتسمع: " + Lec.title(co, idx));
  const color = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim().replace("#", "") || "3DBE9B";
  const url = "https://w.soundcloud.com/player/?url=" + encodeURIComponent("https://soundcloud.com/amgad_samir_abu_mohannad/sets/" + co.sc) +
    "&visual=false&show_comments=false&hide_related=true&show_reposts=false&show_teaser=false&color=%23" + color + "&start_track=" + idx;
  const frame = h("iframe", { class: "scbox", src: url, allow: "autoplay", title: co.t });
  const clean = t => String(t || "").replace(/\s*[-–]\s*(ال)?شيخ أمجد سمير.*$/, "").trim();
  return {
    title: co.t,
    build() { return h("div", null, h("div", { class: "card" }, h("div", { class: "acc b" }, sc ? sc.n : ""), now), h("div", { style: { padding: "0 12px" } }, frame)); },
    onShow() {
      if (this._init) return;
      this._init = true;
      if (frame.src === "about:blank") frame.src = url;
      const s0 = document.createElement("script"); s0.src = "https://w.soundcloud.com/player/api.js";
      s0.onload = () => {
        W = window.SC.Widget(frame);
        W.bind(window.SC.Widget.Events.READY, () => {
          W.getSounds(list => { if (list && list.length) { P.put("lec_n_" + co.id, list.length); list.forEach((x, i) => x && x.title && Lec.saveTitle(Lec.scVid(co, i), clean(x.title))); } });
          W.play();
          timer = setInterval(() => W.getCurrentSoundIndex(i => W.getPosition(p => W.getDuration(d => {
            if (i == null) return; curI = i;
            const vid = Lec.scVid(co, i);
            Lec.savePos(co, i, vid, p / 1000, d / 1000);
            now.textContent = arDigits("بتسمع: " + Lec.title(co, i));
          }))), 2000);
        });
        W.bind(window.SC.Widget.Events.PLAY, () => {
          if (started) return; started = true;
          const vid = Lec.scVid(co, idx), pos = Lec.done(vid) ? 0 : P.get("lec_pos_" + vid, 0);
          if (pos > 5) W.seekTo((pos - 3) * 1000);
        });
        W.bind(window.SC.Widget.Events.FINISH, () => P.put("lec_done_" + Lec.scVid(co, curI), true));
      };
      document.head.append(s0);
    },
    onHide() { this._init = false; started = false; clearInterval(timer); try { frame.src = "about:blank"; } catch (e) {} },
  };
}

/** صورة من النت ببديل بنفس هوية التطبيق (تدرّج وحروف الاسم أو أيقونة) لحد ما توصل أو لو فشلت */
function netimg(url, label, ic, cls) {
  const ph = ic ? icon(ic, 26) : h("span", { class: "ni-l" }, initialsOf(label));
  const el = h("span", { class: "ni " + (cls || "") }, ph);
  el.setSrc = u => {
    if (!u) return;
    const im = new Image();
    im.alt = ""; im.loading = "lazy"; im.decoding = "async"; im.referrerPolicy = "no-referrer";
    im.onload = () => { el.replaceChildren(im); el.classList.add("on"); };
    im.src = u;
  };
  el.setSrc(url);
  return el;
}

function initialsOf(name) {
  const w = String(name || "").replace(/^(الشيخ|د\.)\s*/, "").trim().split(/\s+/).filter(x => x && x !== "بن" && x !== "ابن");
  return w.slice(0, 2).map(x => (x.startsWith("ال") && x.length > 3 ? x.slice(2) : x).charAt(0)).join("");
}

// ---------- متابعة قنوات المشايخ (نفس محرك التطبيق) ----------
// بيقرا آخر فيديوهات قنوات المشايخ الرسمية عن طريق خادم الموقع، ويفهم كل فيديو:
// حلقة في دورة موجودة، أو سلسلة جديدة، أو درس منفرد، ويستبعد الإعلانات والبث المباشر
const LecWatch = {
  CAT: "أُضيف حديثًا من قناة الشيخ",
  SKIP: /(إعلان|اعلان|برومو|ترويج|قريب[اًا]?\s|انتظرونا|ترقبوا|بث مباشر|البث المباشر|مباشر الآن|\blive\b|trailer|promo|teaser|ستوري|حالات واتس|استوري)/i,
  EP: /(?:الحلقة|حلقة|المجلس|مجلس|الدرس|درس|الجزء|جزء|المحاضرة|محاضرة|اللقاء|لقاء|ح|#|ج)\s*[:.\-]?\s*([0-9٠-٩]{1,3})/,
  st() { return P.get("lw_state", { courses: [], extra: {}, ch: {}, skip: {} }); },
  digits(s) { return String(s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)); },
  key(t) {
    let x = Lec.norm(t).replace(/(الحلقه|حلقه|المجلس|مجلس|الدرس|درس|الجزء|جزء|المحاضره|محاضره|اللقاء|لقاء)\s*[:.\-]?\s*[0-9٠-٩]+/g, " ");
    x = x.replace(/[0-9٠-٩]+/g, " ").replace(/(الاول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الاولي|الثانيه|الثالثه|الرابعه|الخامسه)/g, " ");
    return x.replace(/[|\-–—:،,()\[\]«»"'#!؟?.]+/g, " ").replace(/\s+/g, " ").trim();
  },
  epNo(t) { const m = String(t).match(this.EP) || String(t).match(/([0-9٠-٩]{1,3})/); return m ? +this.digits(m[1]) : 0; },
  own(name, ch) {
    if (!ch) return false;
    const n = Lec.norm(ch), parts = Lec.norm(name).split(/\s+/).filter(w => w.length >= 3 && !["الشيخ", "الدكتور", "الداعيه", "الامام", "محمد"].includes(w));
    if (!parts.length) return false;
    return parts.filter(w => n.includes(w)).length >= Math.min(2, parts.length);
  },
  parse(xml) {
    const d = new DOMParser().parseFromString(xml, "application/xml"), out = [];
    const feedName = (d.querySelector("feed > author > name") || {}).textContent || "";
    d.querySelectorAll("entry").forEach(e => {
      const g = sel => { const x = e.getElementsByTagName(sel)[0]; return x ? x.textContent.trim() : ""; };
      const a = e.querySelector("author > name");
      out.push({ id: g("yt:videoId"), ch: g("yt:channelId"), title: g("title"), chName: a ? a.textContent.trim() : feedName, time: Date.parse(g("published")) || 0 });
    });
    return out.filter(v => v.id && v.title);
  },
  /** بيضيف اللي اتلقى لفهرس المحاضرات */
  merge(data) {
    const st = this.st();
    for (const co of data.courses || []) { const add = st.extra[co.id]; if (add && co.v && !co.pl) { const have = new Set(co.v.map(x => x[0])); add.forEach(x => { if (!have.has(x[0])) co.v.push(x); }); co.n = Math.max(co.n || 0, co.v.length); } }
    if (!st.courses.length) return data;
    data.cats = data.cats || [];
    let ci = data.cats.indexOf(this.CAT);
    if (ci < 0) { data.cats.push(this.CAT); ci = data.cats.length - 1; }
    st.courses.forEach(c => data.courses.push(Object.assign({}, c, { c: ci })));
    return data;
  },
  async check() {
    if (Date.now() - P.get("lw_t", 0) < 6 * 3600000 || !navigator.onLine) return false;
    P.put("lw_t", Date.now());
    const data = await load("lectures.json");
    const st = this.st(), known = new Set();
    data.courses.forEach(co => (co.v || []).forEach(x => known.add(x[0])));
    st.courses.forEach(co => co.v.forEach(x => known.add(x[0])));
    Object.values(st.extra).forEach(a => a.forEach(x => known.add(x[0])));
    let added = 0;
    for (const sc of data.scholars) {
      const mine = data.courses.filter(c => c.s === sc.id);
      const chs = new Set(st.ch[sc.id] || []);
      (sc.ch || []).forEach(x => chs.add(x));
      if (!chs.size || Date.now() - (st.plT || 0) > 86400000) {
        for (const co of mine.filter(c => c.pl)) {
          try { (this.parse(await (await fetch("/api/ytfeed?pl=" + co.pl)).text())).forEach(v => { known.add(v.id); if (/^UC/.test(v.ch) && this.own(sc.n, v.chName)) chs.add(v.ch); }); } catch (e) {}
        }
      }
      st.ch[sc.id] = [...chs];
      const fresh = [];
      for (const ch of chs) {
        try { this.parse(await (await fetch("/api/ytfeed?ch=" + ch)).text()).forEach(v => { if (!known.has(v.id) && !st.skip[v.id]) fresh.push(v); }); } catch (e) {}
      }
      const series = new Map();
      for (const v of fresh) {
        if (this.SKIP.test(v.title) || v.title.length < 6) { st.skip[v.id] = 1; continue; }
        const vk = this.key(v.title);
        const match = mine.find(co => { const ck = this.key(String(co.t).split(/[|:–—]/)[0]); return ck.length >= 6 && vk.includes(ck); });
        known.add(v.id);
        if (match) { if (match.pl) st.skip[v.id] = 1; else (st.extra[match.id] = st.extra[match.id] || []).push([v.id, v.title]); continue; }
        const k = vk.slice(0, 40);
        if (!series.has(k)) series.set(k, []);
        series.get(k).push(v);
      }
      for (const [k, vs] of series) {
        const ex = st.courses.find(c => c.s === sc.id && c.key === k);
        if (ex || vs.length >= 2) vs.forEach(v => { this.add(st, sc.id, k, String(vs[0].title).replace(this.EP, " ").replace(/\s+/g, " ").trim().slice(0, 70), "سلسلة اتضافت لوحدها من قناة الشيخ الرسمية", v, true); added++; });
        else { this.add(st, sc.id, "single", "دروس جديدة", "دروس ومحاضرات منفردة اتضافت لوحدها من قناة الشيخ الرسمية، الأحدث الأول", vs[0], false); added++; }
      }
    }
    if (Date.now() - (st.plT || 0) > 86400000) st.plT = Date.now();
    if (Object.keys(st.skip).length > 1000) st.skip = {};
    P.put("lw_state", st);
    return added > 0;
  },
  add(st, sid, key, title, desc, v, ordered) {
    let co = st.courses.find(c => c.s === sid && c.key === key);
    if (!co) { co = { id: "auto_" + sid + "_" + RL.hash(key), s: sid, key, t: title, d: desc, auto: 1, v: [] }; st.courses.push(co); }
    if (co.v.some(x => x[0] === v.id)) return;
    co.v.push([v.id, v.title, "", this.epNo(v.title), v.time]);
    co.v.sort(ordered ? (a, b) => (a[3] && b[3] && a[3] !== b[3] ? a[3] - b[3] : a[4] - b[4]) : (a, b) => b[4] - a[4]);
    if (!ordered) co.v = co.v.slice(0, 60);
    co.n = co.v.length; co.th = co.v[0][0];
  },
};
