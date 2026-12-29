"use strict";
/* جهاد — نسخة الويب: البودكاست (متابعة، حلقات جديدة، استكمال، تحميل للاستماع من غير نت) */

const Pods = {
  data: null,
  async load() { if (!this.data) this.data = await load("podcasts.json"); return this.data; },
  all() { return (this.data && this.data.podcasts) || []; },
  get(id) { return this.all().find(p => p.id === id) || null; },
  followed(id) { return P.get("podf_" + id, false); },
  follow(id, on) { P.put("podf_" + id, on); },
  /** نفس مفتاح الأندرويد (String.hashCode بالهيكس) عشان التقدّم يبقى بنفس الشكل */
  key(pid, e) { const s = e.guid || e.url; let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; return "pod_" + pid + "_" + (h >>> 0).toString(16); },
  parse(xml) {
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    const out = [];
    doc.querySelectorAll("item").forEach(it => {
      const g = n => { const e = it.getElementsByTagName(n)[0]; return e ? e.textContent.trim() : ""; };
      const enc = it.getElementsByTagName("enclosure")[0];
      const url = enc ? enc.getAttribute("url") : "";
      const t = Date.parse(g("pubDate")) || 0;
      const ep = { title: g("title"), url, guid: g("guid"), time: t, dur: g("itunes:duration"), type: g("itunes:episodeType") };
      if (url && url.startsWith("https://") && ep.title && this.real(ep)) out.push(ep);
    });
    return out;
  },
  /** من خادم الموقع (اللي بيجيب الـRSS الرسمي)، أو آخر نسخة محفوظة لو مفيش نت. الأحدث أولًا */
  async episodes(pod, network) {
    let xml = null;
    if (network !== false && navigator.onLine) {
      try { const r = await fetch("/api/rss?id=" + encodeURIComponent(pod.id)); if (r.ok) { xml = await r.text(); try { localStorage.setItem("j_rss_" + pod.id, xml.length < 1500000 ? xml : ""); } catch (e) {} } } catch (e) {}
    }
    if (!xml) xml = localStorage.getItem("j_rss_" + pod.id);
    if (!xml) throw new Error("offline");
    return this.parse(xml);
  },
  cached(pod) { const x = localStorage.getItem("j_rss_" + pod.id); try { return x ? this.parse(x) : []; } catch (e) { return []; } },
  /** إعلانات البرامج والبرومو والمقاطع التشويقية مش حلقات: بتتشال من القائمة */
  secs(d) { let s = 0; String(d || "").trim().split(":").forEach(y => s = s * 60 + (parseInt(y, 10) || 0)); return s; },
  real(e) {
    if (/^(trailer|bonus)$/i.test(e.type || "")) return false;
    const s = this.secs(e.dur);
    if (s > 0 && s < 150) return false;
    return !/إعلان|اعلان|برومو|تريلر|promo|trailer|teaser/i.test(e.title);
  },
  dur(d) {
    if (!d) return "";
    let s = 0;
    if (d.includes(":")) d.split(":").forEach(y => s = s * 60 + (parseInt(y, 10) || 0)); else s = parseInt(d, 10) || 0;
    return s ? Lec.mmss(s) : "";
  },
  when(t) {
    if (!t) return "";
    const days = Math.floor((Date.now() - t) / 86400000);
    if (days < 1) return "النهارده";
    if (days < 2) return "امبارح";
    if (days < 3) return "من يومين";
    if (days < 30) return "من " + num(days) + (days <= 10 ? " أيام" : " يوم");
    const d = new Date(t); return num(d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear());
  },
  prog(k) { if (P.get(k + "_done", false)) return 1; const d = P.get(k + "_dur", 0), p = P.get(k + "_pos", 0); return d > 0 ? Math.min(1, p / d) : 0; },
  markSeen(pid, eps) { if (eps.length) P.put("pod_seen_" + pid, this.key(pid, eps[0])); },
  fresh(pid, eps) {
    const seen = P.get("pod_seen_" + pid, "");
    if (!seen || !eps.length) return 0;
    let n = 0; for (const e of eps) { if (this.key(pid, e) === seen) break; n++; }
    return n >= eps.length ? 0 : n;
  },
  // ---------- التحميل (بيتخزن في المتصفح نفسه) ----------
  CACHE: "jihad-pods",
  async isDown(k) { try { const c = await caches.open(this.CACHE); return !!(await c.match("/offline/" + k)); } catch (e) { return false; } },
  async download(pod, e, onProg) {
    const k = this.key(pod.id, e);
    const r = await fetch("/api/media?id=" + encodeURIComponent(pod.id) + "&u=" + encodeURIComponent(e.url));
    if (!r.ok || !r.body) throw new Error("HTTP " + r.status);
    const total = +r.headers.get("content-length") || 0, reader = r.body.getReader(), parts = [];
    let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; onProg && onProg(total ? got / total : 0); }
    const blob = new Blob(parts, { type: r.headers.get("content-type") || "audio/mpeg" });
    const c = await caches.open(this.CACHE);
    await c.put("/offline/" + k, new Response(blob, { headers: { "content-type": blob.type, "x-title": encodeURIComponent(e.title) } }));
  },
  async remove(k) { const c = await caches.open(this.CACHE); await c.delete("/offline/" + k); },
  async src(pod, e) {
    try {
      const c = await caches.open(this.CACHE), m = await c.match("/offline/" + this.key(pod.id, e));
      if (m) return URL.createObjectURL(await m.blob());
    } catch (x) {}
    return e.url;
  },
  /** التشغيل بالمشغّل العام للتطبيق، بالترتيب من الأقدم للأحدث زي الأندرويد */
  async play(pod, newestFirst, i) {
    const list = newestFirst.slice().reverse(), pos = newestFirst.length - 1 - i;
    PodPlay.start(pod, list, pos);
  },
  /** فحص الحلقات الجديدة للبرامج المتابعة (لما الموقع يتفتح، كل ٦ ساعات بالكتير) */
  async maybeCheck() {
    if (!P.get("pod_alerts", true) || !navigator.onLine) return;
    await this.load();
    const fol = this.all().filter(p => this.followed(p.id));
    if (!fol.length || Date.now() - P.get("pod_check_t", 0) < 6 * 3600000) return;
    P.put("pod_check_t", Date.now());
    for (const pod of fol) {
      try {
        const eps = await this.episodes(pod, true);
        const n = this.fresh(pod.id, eps);
        if (!P.get("pod_seen_" + pod.id, "")) { this.markSeen(pod.id, eps); continue; }
        if (n > 0) {
          const msg = (n > 1 ? (n === 2 ? "حلقتين جديدتين من «" : num(n) + (Lec.plural(n) ? " حلقات جديدة من «" : " حلقة جديدة من «")) : "حلقة جديدة من «") + pod.n + "»";
          toast(msg);
          try { if (window.Notification && Notification.permission === "granted") new Notification(arDigits(msg), { body: eps[0].title, icon: "../icons/icon-192.png", lang: "ar", dir: "rtl" }); } catch (e) {}
        }
      } catch (e) {}
    }
  },
};

/** ربط حلقات البودكاست بالمشغّل العام: التالي/السابق والاستكمال من نفس المكان */
const PodPlay = {
  pod: null, list: null, i: 0, k: "", _hooked: false,
  async start(pod, list, i) {
    this.pod = pod; this.list = list; this.i = i;
    const e = list[i]; this.k = Pods.key(pod.id, e);
    P.put("pod_last", pod.id);
    const src = await Pods.src(pod, e);
    this.hook();
    Player.mode = "pod"; Player.title = e.title; Player.sub = pod.n;
    Player.start(src);
    const a = Player.el(), k = this.k;
    const pos = P.get(k + "_done", false) ? 0 : P.get(k + "_pos", 0);
    if (pos > 5) a.addEventListener("loadedmetadata", () => { if (this.k === k) a.currentTime = Math.max(0, pos - 3); }, { once: true });
    a.playbackRate = P.get("pod_speed", 1);
  },
  hook() {
    if (this._hooked) return; this._hooked = true;
    const a = Player.el();
    let last = 0;
    a.addEventListener("timeupdate", () => {
      if (Player.mode !== "pod" || !this.k) return;
      const now = Date.now(); if (now - last < 4000) return; last = now;
      if (a.duration > 0 && isFinite(a.duration)) P.put(this.k + "_dur", Math.round(a.duration));
      P.put(this.k + "_pos", Math.round(a.currentTime));
      if (a.duration > 0 && a.currentTime >= a.duration * 0.95) P.put(this.k + "_done", true);
    });
    const step = Player.step.bind(Player), end = Player.onEnd.bind(Player);
    Player.step = d => { if (Player.mode === "pod") { const j = this.i + d; if (j >= 0 && j < this.list.length) this.start(this.pod, this.list, j); } else step(d); };
    Player.onEnd = () => { if (Player.mode === "pod") { P.put(this.k + "_done", true); if (Player.sleepAt === -1) { Player.sleepAt = 0; a.pause(); Player.ui(); } else if (this.i + 1 < this.list.length) this.start(this.pod, this.list, this.i + 1); else Player.ui(); } else end(); };
  },
};

function PodcastsHome() {
  return screen("البودكاست", () => lazy(() => Pods.load(), () => {
    const all = Pods.all(), fol = all.filter(p => Pods.followed(p.id)), rest = all.filter(p => !Pods.followed(p.id));
    const out = [];
    const nw = newEpisodes(fol); if (nw) out.push(nw);
    if (fol.length) out.push(section("بتتابعها"), ...fol.map(podRow));
    if (rest.length) out.push(section(fol.length ? "برامج تانية" : "البرامج"), ...rest.map(podRow));
    out.push(card(h("div", { class: "row gap", style: { alignItems: "center" } }, icon("bell", 20), h("div", { class: "flex" }, h("b", null, "تنبيه بالحلقات الجديدة"), h("div", { class: "t2" }, "للبرامج اللي بتتابعها، وانت فاتح جهاد")),
      h("input", { type: "checkbox", class: "switch", checked: P.get("pod_alerts", true), onchange: e => { P.put("pod_alerts", e.target.checked); if (e.target.checked && window.Notification && Notification.permission === "default") Notification.requestPermission(); } }))));
    return h("div", null, out);
  }), { refreshOnShow: true });
}

function newEpisodes(fol) {
  const rows = [];
  for (const pod of fol) {
    const eps = Pods.cached(pod);
    eps.slice(0, 2).forEach((e, i) => rows.push([pod, eps, i]));
  }
  if (!rows.length) return null;
  rows.sort((a, b) => (b[1][b[2]].time || 0) - (a[1][a[2]].time || 0));
  return h("div", null, section("أحدث الحلقات"), rows.slice(0, 5).map(([pod, eps, i]) => epRow(pod, eps, i, true)));
}

function podRow(p) {
  const eps = Pods.cached(p), n = Pods.fresh(p.id, eps);
  return h("div", { class: "item tap", onclick: go(() => PodcastScreen(p.id)) },
    netimg(p.img, p.n, "podcasts", "pod-art"),
    h("div", { class: "item-t" }, h("div", { class: "t1" }, p.n, n > 0 ? h("span", { class: "ep-new" }, "  • " + num(n) + " جديد") : null), h("div", { class: "t2" }, p.h), h("div", { class: "t3 small" }, p.d)),
    icon("next", 16));
}

function epRow(pod, eps, i, showPod) {
  const e = eps[i], k = Pods.key(pod.id, e), pr = Pods.prog(k), done = P.get(k + "_done", false);
  const st = h("span", { class: "t3 small" });
  Pods.isDown(k).then(d => { if (d) st.textContent = "  • متحمّلة"; });
  return h("div", { class: "item tap", onclick: () => Pods.play(pod, eps, i) },
    h("span", { class: "lnum" + (done ? " done" : "") }, done ? icon("check", 18) : icon("play", 18)),
    h("div", { class: "item-t" }, h("div", { class: "t1" }, e.title),
      h("div", { class: "t2" }, (showPod ? pod.n + " • " : "") + [Pods.when(e.time), Pods.dur(e.dur)].filter(Boolean).join(" • "), st),
      pr > 0 && !done ? h("div", { style: { marginTop: "4px" } }, bar(pr)) : null),
    h("button", { class: "hbtn", "aria-label": "خيارات", onclick: ev => { ev.stopPropagation(); epMenu(pod, eps, i); } }, icon("download", 20)));
}

function epMenu(pod, eps, i) {
  const e = eps[i], k = Pods.key(pod.id, e);
  Pods.isDown(k).then(d => {
    const opts = d ? ["تشغيل", "مسح التحميل", "علّمها إنها اتسمعت"] : ["تشغيل", "تحميل للاستماع من غير نت", "علّمها إنها اتسمعت"];
    pick(e.title, opts, -1, j => {
      if (j === 0) Pods.play(pod, eps, i);
      else if (j === 2) { P.put(k + "_done", true); App.refresh(); }
      else if (d) Pods.remove(k).then(() => { toast("اتمسحت"); App.refresh(); });
      else {
        const pr = h("div", { class: "small t2" }, "جاري التحميل…"), b = bar(0);
        const s = sheet("تحميل الحلقة", [h("b", null, e.title), pr, b]);
        Pods.download(pod, e, f => { b.firstChild.style.width = Math.round(f * 100) + "%"; pr.textContent = arDigits("جاري التحميل… " + Math.round(f * 100) + "٪"); })
          .then(() => { s.close(); toast("اتحمّلت، تقدر تسمعها من غير نت"); App.refresh(); })
          .catch(() => { s.close(); toast("تعذّر التحميل، جرّب تاني"); });
      }
    });
  });
}

function PodcastScreen(pid) {
  let eps = null, err = false, loadingNow = false;
  const s = screen("البودكاست", () => {
    const pod = Pods.get(pid);
    if (!pod) return lazy(() => Pods.load(), () => { App.refresh(); return h("div"); });
    s.title = pod.n;
    if (!eps) eps = Pods.cached(pod);
    if (!loadingNow && !s._fetched) {
      loadingNow = true;
      Pods.episodes(pod, true).then(x => { eps = x; s._fetched = true; loadingNow = false; Pods.markSeen(pid, x); if (App.top() === s) App.refresh(); })
        .catch(() => { err = true; s._fetched = true; loadingNow = false; if (App.top() === s) App.refresh(); });
    }
    const fol = Pods.followed(pid);
    const head = card(h("div", { class: "row gap", style: { alignItems: "center" } }, netimg(pod.img, pod.n, "podcasts", "pod-art big"),
      h("div", { class: "flex" }, h("b", { class: "big" }, pod.n), h("div", { class: "t2" }, pod.h))),
      h("p", { class: "body" }, pod.d),
      h("div", { class: "row gap" }, btn(fol ? "بتتابعه ✓" : "تابِع", !fol, () => { Pods.follow(pid, !fol); if (!fol) Pods.markSeen(pid, eps || []); App.refresh(); }, "bell"),
        eps && eps.length ? btn(resumeLabel(pod, eps), false, () => { const i = resumeIdx(pod, eps); Pods.play(pod, eps, i); }, "play") : null));
    const out = [head, section("الحلقات" + (eps && eps.length ? " (" + num(eps.length) + ")" : ""))];
    if (!eps || !eps.length) out.push(loadingNow ? loading() : empty(err ? "تعذّر تحميل الحلقات، اتأكد من الإنترنت" : "مفيش حلقات لسه"));
    else eps.slice(0, s._more ? eps.length : 40).forEach((e, i) => out.push(epRow(pod, eps, i)));
    if (eps && eps.length > 40 && !s._more) out.push(h("div", { style: { padding: "8px 12px" } }, btn("اعرض كل الحلقات", false, () => { s._more = true; App.refresh(); })));
    return h("div", null, out);
  });
  return s;
}
function resumeIdx(pod, eps) {
  // أقدم حلقة بدأتها ومخلصتهاش، وإلا الأحدث
  for (let i = eps.length - 1; i >= 0; i--) { const k = Pods.key(pod.id, eps[i]); if (P.get(k + "_pos", 0) > 0 && !P.get(k + "_done", false)) return i; }
  return 0;
}
function resumeLabel(pod, eps) { const i = resumeIdx(pod, eps), k = Pods.key(pod.id, eps[i]); return P.get(k + "_pos", 0) > 0 ? "كمّل الاستماع" : "اسمع الأحدث"; }
