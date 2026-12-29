"use strict";
/* جهاد — نسخة الويب: الأساسيات (التخزين، الأرقام، العناصر، الأيقونات، التنقل) */
const COPYRIGHT = "© 2026 Eng. Mohamed Atef Emara — جميع الحقوق محفوظة";
const OWNER = "Eng. Mohamed Atef Emara";
const APP_VERSION = "2.8.1";

// ---------- التخزين ----------
const P = {
  get(k, d) { try { const v = localStorage.getItem("j_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  put(k, v) { try { localStorage.setItem("j_" + k, JSON.stringify(v)); } catch (e) {} },
  del(k) { localStorage.removeItem("j_" + k); },
  today(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); },
};

// ---------- الأرقام العربية ----------
const AR = "٠١٢٣٤٥٦٧٨٩";
function toAr(s) { return String(s).replace(/[0-9]/g, d => AR[d]); }
function toEn(s) { return String(s).replace(/[٠-٩]/g, d => AR.indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)); }
function num(n) { return P.get("ar_digits", true) ? toAr(n) : String(n); }
/** نفس قاعدة الأندرويد: النص اللي أغلبه لاتيني يفضل زي ما هو، والكلمة اللي فيها حرف لاتيني تفضل زي ما هي */
function arDigits(s) {
  if (s == null) return s;
  s = String(s);
  if (!P.get("ar_digits", true) || !/[0-9]/.test(s)) return s;
  const lat = (s.match(/[A-Za-z]/g) || []).length, ara = (s.match(/[\u0600-\u06FF]/g) || []).length;
  if (lat > ara) return s;
  return s.split(/(\s+)/).map(w => /[A-Za-z]/.test(w) ? w : w.replace(/(\d)\.(?=\d)/g, "$1٫").replace(/[0-9]/g, d => AR[d])).join("");
}

// ---------- بناء العناصر ----------
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style" && typeof v === "object") { for (const q in v) if (q[0] === "-") e.style.setProperty(q, v[q]); else e.style[q] = v[q]; }
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(3)) {
    if (c == null || c === false) continue;
    e.append(c instanceof Node ? c : document.createTextNode(arDigits(String(c))));
  }
  return e;
}
const T = (s) => document.createTextNode(arDigits(s));

// ---------- الأيقونات ----------
let MS = {};
const CUSTOM = {
  beads: '<g fill="currentColor">' + Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 32) * Math.PI / 180; return `<circle cx="${(12 + 7 * Math.cos(a)).toFixed(2)}" cy="${(10.5 + 7 * Math.sin(a)).toFixed(2)}" r="1.4"/>`; }).join("") + '<circle cx="12" cy="21.5" r="1.2"/></g><path d="M12 17.5V22" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  kaaba: '<path d="M4 8l8-3.5L20 8v10l-8 3-8-3zM4 10.5l8 3.5 8-3.5M12 14v7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  hands: '<path d="M11 20V10c0-3-1.5-5-3-5.5L5 13v4l3 3M13 20V10c0-3 1.5-5 3-5.5l3 8.5v4l-3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  back: '<path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  next: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  prev: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  globe: '<g fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3.2 3 13.8 0 17M12 3.5c-3 3.2-3 13.8 0 17"/></g>',
  star8: '<path d="M12 3l2.2 3.6L18.4 5.6 17.4 9.8 21 12l-3.6 2.2 1 4.2-4.2-1L12 21l-2.2-3.6-4.2 1 1-4.2L3 12l3.6-2.2-1-4.2 4.2 1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  arrow_up: '<path d="M12 19V6M6 11.5L12 5.5l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  arrow_down: '<path d="M12 5v13M6 12.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  tag: '<path d="M4 4h7l9 9-7 7-9-9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/>',
  film: '<g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 5v14M16.5 5v14M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4"/></g>',
  gift: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-1-3-5-5-6-2.5S9 9 12 9zM12 9c1-3 5-5 6-2.5S15 9 12 9z"/></g>',
  flag: '<path d="M6 21V4M6 4h11l-2.5 4L17 12H6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  lamp: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.8c.6.5 1 1.2 1 2V16h5v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  more: '<g fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></g>',
  sound: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
};
function icon(name, size) {
  const s = size || 22;
  const e = document.createElement("span");
  e.className = "ic";
  e.style.width = e.style.height = s + "px";
  if (CUSTOM[name]) e.innerHTML = `<svg viewBox="0 0 24 24" width="${s}" height="${s}">${CUSTOM[name]}</svg>`;
  else if (MS[name]) e.innerHTML = `<svg viewBox="0 -960 960 960" width="${s}" height="${s}"><path fill="currentColor" d="${MS[name]}"/></svg>`;
  return e;
}

// ---------- تحميل البيانات ----------
const DATA = "../data/";
const _cache = {};
function load(path, kind) {
  const k = path + ":" + (kind || "json");
  if (!_cache[k]) _cache[k] = fetch(DATA + path).catch(e => { if (!navigator.onLine) throw e; return new Promise(r => setTimeout(r, 500)).then(() => fetch(DATA + path)); }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return kind === "text" ? r.text() : kind === "buf" ? r.arrayBuffer() : r.json(); })
    .catch(e => { delete _cache[k]; throw e; });
  return _cache[k];
}
let AD = null; // app_data.json

// ---------- الواجهة ----------
function toast(msg, ms) {
  const t = h("div", { class: "toast" }, msg);
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add("on"));
  setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 300); }, ms || 2400);
}
function sheet(title, body, opts) {
  opts = opts || {};
  const bg = h("div", { class: "sheet-bg" });
  const box = h("div", { class: "sheet" + (opts.tall ? " tall" : "") },
    h("div", { class: "sheet-grip" }),
    title ? h("div", { class: "sheet-title" }, title) : null,
    h("div", { class: "sheet-body" }, body));
  const close = () => { bg.classList.remove("on"); box.classList.remove("on"); setTimeout(() => { bg.remove(); box.remove(); }, 250); if (opts.onClose) opts.onClose(); };
  bg.onclick = close;
  document.body.append(bg, box);
  requestAnimationFrame(() => { bg.classList.add("on"); box.classList.add("on"); });
  box.close = close;
  return box;
}
function confirmBox(title, msg, yes, onYes, no) {
  let s;
  s = sheet(title, [h("p", { class: "body mbx" }, msg), h("div", { class: "row gap" },
    btn(yes || "تمام", true, () => { s.close(); onYes && onYes(); }),
    btn(no || "إلغاء", false, () => s.close()))]);
}
function promptBox(title, def, isNum, onOk) {
  const inp = h("input", { class: "input", value: def == null ? "" : (isNum ? arDigits(String(def)) : def), inputmode: isNum ? "decimal" : "text" });
  let s;
  s = sheet(title, [inp, h("div", { class: "row gap", style: { marginTop: "12px" } },
    btn("حفظ", true, () => { s.close(); onOk(isNum ? toEn(inp.value).trim() : inp.value.trim()); }),
    btn("إلغاء", false, () => s.close()))]);
  setTimeout(() => inp.focus(), 250);
}
function pick(title, options, cur, onPick) {
  let s;
  s = sheet(title, options.map((o, i) => h("div", { class: "opt" + (i === cur ? " on" : ""), onclick: () => { s.close(); onPick(i); } },
    h("span", { class: "radio" }), h("span", null, o))));
}
function btn(text, primary, fn, ic) {
  return h("button", { class: "btn" + (primary ? " pri" : ""), onclick: fn }, ic ? icon(ic, 18) : null, text);
}
function chip(text, on, fn) { return h("button", { class: "chip" + (on ? " on" : ""), onclick: fn }, text); }
function card(...kids) { return h("div", { class: "card" }, ...kids); }
function titled(ic, title, extra, ...kids) {
  return h("div", { class: "card" }, h("div", { class: "card-h" }, h("span", { class: "card-ic" }, icon(ic, 20)), h("b", null, title), h("span", { class: "flex" }), extra ? h("span", { class: "muted small" }, extra) : null), ...kids);
}
function item(ic, title, sub, fn, end) {
  return h("div", { class: "item" + (fn ? " tap" : ""), onclick: fn || null },
    ic ? h("span", { class: "item-ic" }, icon(ic, 20)) : null,
    h("div", { class: "item-t" }, h("div", { class: "t1" }, title), sub ? h("div", { class: "t2" }, sub) : null),
    end || (fn ? icon("next", 16) : null));
}
function tile(ic, title, fn) { return h("div", { class: "tile", onclick: fn }, h("span", { class: "tile-ic" }, icon(ic, 26)), h("span", null, title)); }
function grid(...tiles) { return h("div", { class: "grid" }, ...tiles); }
/** رأس الشاشات الرئيسية: تدرّج وزخرفة نجوم وشعار اسم «جهاد» */
function tabHeader(head, sub, ...kids) { return h("div", { class: "th" }, h("img", { class: "th-logo", src: "../icons/logo_word.png", alt: "جهاد" }), head ? h("div", { class: "th-t" }, head) : null, sub ? h("div", { class: "th-s" }, sub) : null, ...kids); }
function grid4(...tiles) { return h("div", { class: "grid g4" }, ...tiles); }
function grid3(...tiles) { return h("div", { class: "grid g3" }, ...tiles); }
function grid2(...tiles) { return h("div", { class: "grid g2" }, ...tiles); }
function ringEl(v, big, label, size) { const R = 42, C = 2 * Math.PI * R, e = h("div", { class: "ring", style: size ? { "--rs": size + "px" } : null }); e.innerHTML = `<div class="ring-c"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" class="r0"/><circle cx="50" cy="50" r="${R}" class="r1" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.max(0, Math.min(1, v)))}" style="--c:${C}"/></svg></div>`; e.firstChild.append(h("b", null, big)); if (label) e.append(h("small", null, label)); return e; }
function starNum(n) { const e = h("span", { class: "star" }); e.innerHTML = '<svg viewBox="0 0 40 40" fill="none" stroke="var(--primary)" stroke-width="1.3"><rect x="8.7" y="8.7" width="22.6" height="22.6"/><rect x="8.7" y="8.7" width="22.6" height="22.6" transform="rotate(45 20 20)"/></svg>'; e.append(h("i", null, num(n))); return e; }
function section(t) { return h("div", { class: "sec" }, t); }
function bar(v) { return h("div", { class: "bar" }, h("i", { style: { width: Math.max(0, Math.min(100, v * 100)) + "%" } })); }
function body(t) { return h("p", { class: "body" }, t); }
function swipeHint(p) { return TOUCH ? h("div", { class: "t3 small center pad" }, "‹  اسحب يمين أو شمال للتقليب  ›" + (p ? "   ·   " + p : "")) : p ? h("div", { class: "t3 small center pad" }, p) : null; }
function empty(t) { return h("div", { class: "empty" }, t); }
function loading() { return h("div", { class: "loading" }, h("span", { class: "spin" }), "جاري التحميل…"); }
function tabsRow(names, cur, onSel) { return h("div", { class: "tabs-row" }, names.map((n, i) => chip(n, i === cur, () => onSel(i)))); }
/** نص فيه {آيات} بخط المصحف: يرجّع عنصر */
function qtext(t, cls) { return h("div", { class: "qtext " + (cls || "") }, t); }
function share(text, title) {
  if (navigator.share) navigator.share({ title: title || "جهاد", text }).catch(() => {});
  else copy(text);
}
function copy(text) {
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast("اتنسخ")).catch(() => {
    const t = h("textarea", null, text); document.body.append(t); t.select(); try { document.execCommand("copy"); toast("اتنسخ"); } catch (e) {} t.remove();
  });
}
function lazy(promiseFn, render) {
  const box = h("div", null, loading());
  Promise.resolve().then(promiseFn).then(v => { box.replaceChildren(render(v)); })
    .catch(e => { console.error(e); box.replaceChildren(empty("تعذّر التحميل. اتأكد من الاتصال بالإنترنت وجرّب تاني.")); });
  return box;
}

// ---------- الثيم ----------
function mix(a, b, t) {
  const pa = [a >> 16 & 255, a >> 8 & 255, a & 255], pb = [b >> 16 & 255, b >> 8 & 255, b & 255];
  return "#" + pa.map((x, i) => Math.round(x + (pb[i] - x) * t).toString(16).padStart(2, "0")).join("");
}
function hex(c) { return "#" + ((c >>> 0) & 0xFFFFFF).toString(16).padStart(6, "0"); }
const PAL = [[0x3DBE9B, 0x1E8C6E], [0x16A06A, 0x0B6B47], [0xC9A227, 0x8A6D12], [0x3B6FB0, 0x1D3F6E], [0xB08D63, 0x77593A], [0x7E62B8, 0x4E3A80], [0x1FA2A8, 0x0F6E73], [0xC9728A, 0x8C4058]];
const PAL_NAMES = ["منت جرين", "زمردي", "ذهبي", "أزرق ليلي", "رملي", "بنفسجي", "تركوازي", "وردي"];
const NIGHT = ["مع الموبايل", "فاتح", "ليلي", "أسود كامل"];
function applyTheme() {
  const idx = Math.max(0, Math.min(PAL.length - 1, P.get("color", 0)));
  const night = P.get("night", 0);
  const dark = night === 0 ? matchMedia("(prefers-color-scheme: dark)").matches : night >= 2;
  let pr = PAL[idx][0], dp = PAL[idx][1], ram = false; try { ram = P.get("ram_theme", true) && Hijri.of(...Prayer.ymd(Date.now()))[1] === 9; } catch (e) {} if (ram) { pr = 0x5B54C4; dp = 0x2E2878; }
  const r = document.documentElement.style;
  if (dark) {
    const p2 = parseInt(mix(pr, 0xFFFFFF, 0.12).slice(1), 16);
    r.setProperty("--primary", hex(p2)); r.setProperty("--deep", hex(dp));
    r.setProperty("--bg", night === 3 ? "#000000" : mix(0x0D1311, p2, 0.04));
    r.setProperty("--surface", night === 3 ? mix(0x0B0B0B, p2, 0.04) : mix(0x161E1B, p2, 0.05));
    r.setProperty("--surface2", night === 3 ? mix(0x141414, p2, 0.05) : mix(0x1F2925, p2, 0.06));
    r.setProperty("--text", "#E9F1EE"); r.setProperty("--text2", "#A3B4AE"); r.setProperty("--text3", "#6E807A");
    r.setProperty("--line", night === 3 ? "#1E1E1E" : "#27322E"); r.setProperty("--soft", mix(0x161E1B, p2, 0.22));
  } else {
    r.setProperty("--primary", hex(pr)); r.setProperty("--deep", hex(dp));
    r.setProperty("--bg", mix(0xF6FAF8, pr, 0.06)); r.setProperty("--surface", "#FFFFFF"); r.setProperty("--surface2", mix(0xF2F5F4, pr, 0.06));
    r.setProperty("--text", "#15302A"); r.setProperty("--text2", "#5B716B"); r.setProperty("--text3", "#94A6A0");
    r.setProperty("--line", mix(0xE4EAE8, pr, 0.08)); r.setProperty("--soft", mix(0xFFFFFF, pr, 0.16));
  }
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.setProperty("--fs", String(P.get("fs", 1)));
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", dark ? "#0D1311" : hex(pr));
}

// ---------- التنقل ----------
const TABS = ["الرئيسية", "القرآن", "الأذكار", "المتابعة", "المزيد"];
const TAB_IC = ["home", "book", "hands", "check", "grid"];
const App = {
  tab: 0, stack: [], roots: [],
  init(roots) {
    this.roots = roots;
    const bar = document.getElementById("tabbar");
    TABS.forEach((n, i) => bar.append(h("button", { class: "tabbtn", "data-i": i, onclick: () => this.showTab(i) }, icon(TAB_IC[i], 24), h("span", null, n))));
    window.addEventListener("popstate", () => { if (this._skip) { this._skip--; return; } if (this.stack.length > 1) this.pop(true); else history.pushState({ j: 1 }, ""); });
    history.replaceState({ j: 0 }, "");
    history.pushState({ j: 1 }, "");
    // السحب يمين وشمال: تقليب جوه الشاشة لو بتدعمه، أو التنقل بين الأقسام الأساسية
    let sx = 0, sy = 0, ok = false; const mn = document.getElementById("main");
    mn.addEventListener("touchstart", e => { ok = e.touches.length === 1; sx = e.touches[0].clientX; sy = e.touches[0].clientY; for (let q = e.target; q && q !== mn; q = q.parentElement) if (q.matches("input,textarea,.mrd,.reels,.noswipe,.vbox") || q.scrollWidth > q.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(q).overflowX)) { ok = false; break; } }, { passive: true });
    mn.addEventListener("touchend", e => { if (!ok) return; ok = false; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, s = this.top(); if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.8 || !s) return; const d = dx > 0 ? 1 : -1; if (s.turn && !s.isReader) s.turn(d); else if (s.root && P.get("swipe_tabs", true) && this.tab + d >= 0 && this.tab + d < TABS.length) this.showTab(this.tab + d); }, { passive: true });
    setInterval(() => { const s = this.top(); if (s && s.tick) try { s.tick(); } catch (e) {} }, 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { const s = this.top(); if (s && s.refreshOnShow) this.render(0); } });
  },
  top() { return this.stack[this.stack.length - 1]; },
  showTab(i) {
    if (this.top() && this.top().onHide) this.top().onHide();
    const dir = i === this.tab ? 0 : 2;
    this.tab = i;
    const s = this.roots[i]();
    s.root = true;
    this.stack = [s];
    document.querySelectorAll(".tabbtn").forEach(b => b.classList.toggle("on", +b.dataset.i === i));
    this.render(dir);
  },
  push(s) {
    const t = this.top();
    if (t) { t._scroll = document.getElementById("main").scrollTop; if (t.onHide) t.onHide(); }
    this.stack.push(s);
    history.pushState({ j: this.stack.length }, "");
    this.render(1);
  },
  pop(fromHistory) {
    if (this.stack.length <= 1) return;
    const s = this.stack.pop();
    if (s.onHide) s.onHide();
    if (!fromHistory) { this._skip = (this._skip || 0) + 1; clearTimeout(this._skT); this._skT = setTimeout(() => { this._skip = 0; }, 700); history.back(); } // الرجوع من زر الشاشة مايرجعش خطوتين
    this.render(-1);
  },
  refresh() { this.render(0); },
  render(dir) {
    const s = this.top();
    const main = document.getElementById("main");
    if (dir === 0) s._scroll = main.scrollTop;
    const hd = document.getElementById("hdr");
    hd.replaceChildren();
    if (!s.noHeader) {
      hd.hidden = false;
      if (this.stack.length > 1) hd.append(h("button", { class: "hbtn", onclick: () => this.pop(), "aria-label": "رجوع" }, icon("back", 24)));
      hd.append(h("div", { class: "htitle" }, s.title || TABS[this.tab]));
      if (s.actions) for (const a of s.actions()) hd.append(a);
    } else hd.hidden = true;
    let v;
    try { v = s.build(); } catch (e) { console.error(e); v = empty("حصلت مشكلة في عرض الصفحة دي."); }
    const page = h("div", { class: "page" + (dir === 1 ? " in-f" : dir === -1 ? " in-b" : dir === 2 ? " in-t" : "") }, v);
    main.replaceChildren(page);
    if (!s.keepScroll) main.scrollTop = s._scroll || 0;
    s.el = page;
    if (s.onShow) s.onShow();
    document.body.classList.toggle("fullscreen", !!s.full);
  },
};
function go(make) { return () => App.push(make()); }
/** شاشة بسيطة: عنوان + دالة بناء */
function screen(title, build, extra) { return Object.assign({ title, build }, extra || {}); }
/** صف فيه مفتاح تشغيل/إيقاف مربوط بإعداد */
function switchItem(ic, title, sub, key, def, onChange) {
  const sw = h("input", { type: "checkbox", class: "switch", checked: P.get(key, def), onchange: e => { P.put(key, e.target.checked); onChange && onChange(e.target.checked); } });
  return h("label", { class: "item tap" }, ic ? h("span", { class: "item-ic" }, icon(ic, 20)) : null, h("div", { class: "item-t" }, h("div", { class: "t1" }, title), sub ? h("div", { class: "t2" }, sub) : null), sw);
}
/** تغيير عنوان الشاشة بعد ما بياناتها تتحمّل */
function setTitle(s, t) { s.title = t; if (App.top() === s) { const e = document.querySelector("#hdr .htitle"); if (e) e.textContent = arDigits(t); } }
