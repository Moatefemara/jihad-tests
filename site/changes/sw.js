/* جهاد — Service Worker: يشتغل أوفلاين بعد أول فتح */
const VER = "2.8.0-7f3ee6b750";
const SHELL = "jihad-shell-" + VER, DATA_C = "jihad-data", PODS = "jihad-pods";
// الملفات الأساسية وبصمة كل ملف. السطر ده وسطر النسخة بيتكتبوا لوحدهم وقت النشر (stamp.mjs)
const SUMS = {"app/adhkar.js":"ed109a306caae200","app/alerts.js":"39d8290070910976","app/assistant.js":"e5ba86ac8907a6a4","app/books.js":"814b00d33c613dcf","app/boot.js":"6ee8a57bdfff8e31","app/coach.js":"1adf386eaded59f2","app/core.js":"72aa27ac84f92e1b","app/device.js":"546db82f24329165","app/geo.js":"3c8fb610a50de46f","app/hadith.js":"121eb7578450a7c3","app/hifz.js":"178ef3a629876a4c","app/home.js":"f1f12d48f865c7a4","app/index.html":"59b4e2abee7f55b7","app/judge.js":"32df8cbbaa3090d8","app/khatma.js":"16acfa32cce5db00","app/kids.js":"8f8d1e43b3bafd4c","app/lectures.js":"19cc87b25858da40","app/library.js":"89c978c5a928189d","app/mawarith.js":"6a1deeed0ed4331e","app/more.js":"ee5ffa3b30242109","app/ms.json":"9a9dea6bdb711db6","app/muaalem.js":"3834dc1a3cd2bc6b","app/mushaf.js":"7cbbea53be86be6f","app/player.js":"27aba63fbcb08e02","app/podcasts.js":"e48018437dddf2d0","app/prayer.js":"37abfd9f4ef9d216","app/quiz.js":"5403791f6db2385e","app/quran.js":"6fdd9b71d496c308","app/ramadan.js":"eae333d0f464bc31","app/recite.js":"7e52b8fa4da568da","app/reciters.js":"8a1165c08d6d1a91","app/reels.js":"510f19e9fa07c691","app/ruqyah.js":"f8d6dd3bc120e053","app/scene.js":"dcc84511e6188b28","app/settings.js":"d1041c203c8f08d3","app/style.css":"e668d02f15a03ce0","app/tajweed.js":"01be81a6eb677d15","app/tales.js":"360f159e69532929","app/times.js":"4c48eb4ae0c55780","app/track.js":"ab0ca15ab1bb899c","manifest.webmanifest":"4f46cc5ecd5445aa","icons/icon-192.png":"f010e45f0dd2922f","icons/icon-512.png":"7b29eb2f595125a6","icons/logo_mark.png":"ff806bf6ecccf243","data/app_data.json":"60550249c8c8ca55","data/q_meta.json":"0b50127148dfed07","data/q_words.txt":"d39a0dcaa71ae0a7","data/adhkar.json":"d1443c893b4aaec8","data/fonts/cairo_regular.ttf":"20e963f3f5822b09","data/fonts/cairo_bold.ttf":"d418d9454aedf41f"};

// النسخة بتتركّب لما كل ملف فيها يبقى مطابق لبصمته. لو الشبكة لسه بتبعت ملف قديم بنستنى ونجرّب تاني، ولو فضل قديم الزائر بيكمّل على نسخته لحد الفتحة الجاية
const hex = async b => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 8).map(x => x.toString(16).padStart(2, "0")).join("");
async function grab(f) {
  for (let i = 0; ; i++) {
    const r = await fetch(new Request(f, { cache: "reload" })).catch(() => null), b = r && r.ok ? await r.arrayBuffer() : null;
    if (b && await hex(b) === SUMS[f]) return new Response(b, { headers: { "content-type": r.headers.get("content-type") || "" } });
    if (i > 5) throw new Error("old or missing file: " + f);
    await new Promise(w => setTimeout(w, 1500 * (i + 1)));
  }
}
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const list = Object.keys(SUMS), got = await Promise.all(list.map(grab)), c = await caches.open(SHELL);
    await Promise.all(list.map((f, i) => f === "app/index.html" ? Promise.all([c.put("app/", got[i].clone()), c.put(f, got[i])]) : c.put(f, got[i])));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  // نسخة جديدة: نمسح الكاش القديم للواجهة، ونمسح ملفات البيانات النصية علشان أي تصحيح فيها يوصل (الخطوط والصور بتفضل)
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith("jihad-shell-") && k !== SHELL);
    await Promise.all(old.map(k => caches.delete(k)));
    const c = await caches.open(DATA_C);
    await Promise.all((await c.keys()).filter(q => /\.(json|txt)$/.test(new URL(q.url).pathname)).map(q => c.delete(q)));
    await self.clients.claim();
    if (old.length) renew(); // من غير انتظار: الصفحة مش بتفتح غير لما التفعيل يخلص
  })());
});
// الصفحة المفتوحة من النسخة القديمة: بنسألها، ولو مردّتش (لسه بتفتح أو نسخة قديمة) بنفتحها من جديد علشان ملفات النسختين ماتتلخبطش
const seen = new Set();
self.addEventListener("message", e => { if (e.data === "jihad-ok" && e.source) seen.add(e.source.id); });
async function renew() {
  const cs = (await self.clients.matchAll({ type: "window" })).filter(c => new URL(c.url).pathname.startsWith("/app/"));
  cs.forEach(c => c.postMessage({ jihadNew: VER }));
  await new Promise(r => setTimeout(r, 1200));
  await Promise.all(cs.filter(c => !seen.has(c.id)).map(c => c.navigate ? c.navigate(c.url).catch(() => {}) : 0));
}
// سفاري بيطلب الصوت أجزاء (Range)، فبنرد عليه بالجزء المطلوب من الملف المحفوظ
async function part(r, m) {
  const g = /bytes=(\d+)-(\d*)/.exec(r.headers.get("range") || ""), b = await m.blob(), type = m.headers.get("content-type") || "audio/mpeg";
  if (!g) return new Response(b, { headers: { "content-type": type, "content-length": b.size, "accept-ranges": "bytes" } });
  const s = +g[1], e = Math.min(b.size - 1, g[2] ? +g[2] : b.size - 1);
  if (s >= b.size) return new Response("", { status: 416, headers: { "content-range": "bytes */" + b.size } });
  return new Response(b.slice(s, e + 1), { status: 206, headers: { "content-type": type, "content-length": e - s + 1, "content-range": "bytes " + s + "-" + e + "/" + b.size, "accept-ranges": "bytes" } });
}
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/api/") || u.pathname.endsWith("version.json") || u.pathname.endsWith(".apk")) return;
  // الحلقات المحمّلة أوفلاين
  if (u.pathname.startsWith("/offline/")) { e.respondWith(caches.open(PODS).then(c => c.match(u.pathname)).then(m => m ? part(r, m) : new Response("", { status: 404 }))); return; }
  // ملفات التطبيق: من الكاش، وبتتغيّر كلها مرة واحدة مع كل نسخة
  if (u.pathname.startsWith("/app/") || u.pathname === "/" || u.pathname.endsWith(".webmanifest") || u.pathname.startsWith("/icons/")) {
    e.respondWith(caches.open(SHELL).then(c => c.match(r, { ignoreSearch: true }).then(m => {
      // المحفوظ مع النسخة بيفضل زي ما هو لحد النسخة اللي بعدها، علشان الملفات كلها تبقى من نسخة واحدة
      return m || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; });
    })));
    return;
  }
  // البيانات (المصحف والكتب والأحاديث): أول مرة من النت وبعد كده من الكاش
  if (u.pathname.startsWith("/data/") || u.pathname.startsWith("/litert/")) {
    // المحاضرات والبودكاست والمسابقات بتتحدّث من غير نسخة جديدة: من الكاش على طول، وبنجيب الجديد في الخلفية
    const live = /^\/data\/(lectures|podcasts|quiz|reels|radios|xbooks|shorts)\.json$/.test(u.pathname);
    if (SUMS[u.pathname.slice(1)]) { e.respondWith(caches.open(SHELL).then(c => c.match(r, { ignoreSearch: true })).then(m => m ? (r.headers.has("range") ? part(r, m) : m) : fetch(r))); return; }
    e.respondWith(caches.open(DATA_C).then(c => c.match(r).then(m => {
      // no-cache: السيرفر بيقول لو الملف اتغيّر. وصفحة مكان ملف معناها إن الملف مش موجود، فمابتتحفظش
      const net = () => fetch(r.headers.has("range") || r.mode === "navigate" ? r : new Request(r, { cache: "no-cache" })).then(res => { if (res.ok && res.status === 200 && !res.headers.get("content-range") && !/text\/html/.test(res.headers.get("content-type") || "")) c.put(r, res.clone()); return res; });
      if (m && live) { e.waitUntil(net().catch(() => {})); return m; }
      return m || net();
    })));
  }
});
// تنبيهات الصلاة وجهاد مقفول: النص بيوصل متشفّر وبيتفتح هنا على الجهاز
self.addEventListener("push", e => {
  let n = null; try { n = e.data.json().notification; } catch (x) {}
  n = n && n.title ? n : { title: "جهاد", body: "تنبيه الصلاة" };
  e.waitUntil(self.registration.showNotification(n.title, { body: n.body, lang: "ar", dir: "rtl", icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: n.tag || "jihad-prayer", renotify: true }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(cs => { const c = cs.find(x => new URL(x.url).pathname.startsWith("/app")); return c ? c.focus() : self.clients.openWindow("/app/"); }));
});
