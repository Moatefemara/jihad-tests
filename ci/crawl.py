#!/usr/bin/env python3
"""Opens every screen, scrolls it to the end and tries what can be tapped. usage: crawl.py <shard> <of> [theme]"""
import html, os, re, subprocess, sys, time
PKG = "com.jihad.app"; OUT = "results"; os.makedirs(OUT + "/s", exist_ok=True); SH, OF = int(sys.argv[1]), int(sys.argv[2]); n = [0]; T0 = time.time(); LIMIT = 62 * 60
def adb(*a, t=60):
    try: return subprocess.run(["adb", *a], capture_output=True, timeout=t).stdout
    except subprocess.TimeoutExpired: return b""
def sh(c, t=60): return adb("shell", c, t=t).decode("utf-8", "replace")
def log(*x):
    s = " ".join(map(str, x)); print(s, flush=True); open(OUT + "/crawl.txt", "a", encoding="utf-8").write(s + "\n")
def shot(name):
    n[0] += 1; f = "%s/s/%d%03d_%s.png" % (OUT, SH, n[0], re.sub(r"\W+", "_", name)[:40]); open(f, "wb").write(adb("exec-out", "screencap", "-p"))
    subprocess.run(["convert", f, "-resize", "360x", "-quality", "60", f[:-3] + "jpg"]); os.path.exists(f[:-3] + "jpg") and os.remove(f)
def nodes():
    for _ in range(2):
        sh("rm -f /sdcard/p.xml; uiautomator dump /sdcard/p.xml", 25); x = adb("exec-out", "cat", "/sdcard/p.xml").decode("utf-8", "replace")
        if "<node" in x: break
    out = []
    for m in re.finditer(r"<node ([^>]*?)/?>", x):
        g = lambda k: html.unescape((re.search(r'(?:^| )' + k + r'="([^"]*)"', m[1]) or [0, ""])[1]); b = list(map(int, re.findall(r"\d+", g("bounds"))))
        if len(b) == 4: out.append(dict(t=g("text"), d=g("content-desc"), c=g("clickable") == "true", b=b, p=g("package"), k=g("class")))
    return out
def pid(): return sh(f"pidof {PKG}").strip()
def crashes():
    x = sh("logcat -d -b crash -v brief | tail -40"); e = sh("logcat -d -s JQA:E AndroidRuntime:E -v brief | tail -30"); adb("logcat", "-c"); return [l for l in (x + e).splitlines() if re.search(r"FATAL|Exception|Error|at com\.jihad", l)][:8]
BADTXT = re.compile(r"\bnull\b|NaN|undefined|Infinity|%[ds]|\{\w+\}|[٠-٩0-9]+[.٫][٠-٩0-9]{4,}|�")
def look(tag, N):
    tx = [x["t"] for x in N if x["t"] and x["p"] == PKG]
    for t in tx:
        if BADTXT.search(t): log("  TEXT", tag, "|", t[:120])
    for x in N:
        b = x["b"]
        if x["t"] and x["p"] == PKG and (b[2] - b[0] < 14 or b[3] - b[1] < 10) and 200 < b[1] < 2200 and b[3] > b[1]: log("  TINY", tag, "|", x["t"][:40], b)
        if x["c"] and x["p"] == PKG and not x["t"] and not x["d"] and x["k"].endswith("ImageView"): pass
    if len(tx) < 3: log("  EMPTY", tag, tx)
    return tx
def home(): adb("shell", "am", "force-stop", PKG); adb("shell", "am", "start", "-W", "-n", PKG + "/.MainActivity"); time.sleep(6)
def opens(q): adb("shell", "am", "start", "-n", PKG + "/.MainActivity", "--es", "qa", "screen:" + q); time.sleep(3.2)
SKIP = re.compile("شارك|مشاركة|إرسال|ابعت|انشر|راسل|بريد|تقييم|قيّم|GitHub|واتساب|يوتيوب|حذف|امسح|مسح|تنزيل|نزّل|استيراد|نسخة احتياطية|استرجاع|إعدادات الجهاز|إلغاء|رجوع|تحديث")
def top(): return re.search(r"mCurrentFocus=.*? (\S+)}", sh("dumpsys window | grep mCurrentFocus") or "")
S = [x.strip() for x in open("ci/screens_all.txt") if x.strip()][SH::OF]
adb("install", "-r", "-g", "apk/jihad.apk", t=400); adb("root"); time.sleep(4)
sh("settings put system screen_off_timeout 1800000; settings put global hide_error_dialogs 1; settings put secure immersive_mode_confirmations confirmed; settings put global auto_time_zone 0; cmd alarm set-timezone Africa/Cairo"); adb("emu", "geo", "fix", "31.2357", "30.0444"); home(); crashes()
if len(sys.argv) > 3 and sys.argv[3]:
    for kv in sys.argv[3].split(","): adb("shell", "am", "start", "-n", PKG + "/.MainActivity", "--es", "qa", "pref:" + kv); time.sleep(1)
    home()
for q in S:
    if time.time() - T0 > LIMIT: log("STOPPED at", q); break
    home(); p0 = pid(); opens(q); N = nodes(); look(q, N); shot(q); sig = None; seen = []
    for k in range(5):
        for x in N:
            lab = x["t"] or x["d"]
            if x["c"] and x["p"] == PKG and 260 < x["b"][1] < 2150: seen.append((k, lab, x["b"]))
        s2 = tuple(x["t"] for x in N if x["t"])
        if s2 == sig: break
        sig = s2; sh("input swipe 540 1800 540 700 500"); time.sleep(.9); N = nodes()
        if tuple(x["t"] for x in N if x["t"]) != sig: look(q, N); shot(q + "_%d" % (k + 1))
    c = crashes(); alive = pid() == p0
    log(("ok " if alive and not c else "CRASH "), q, "" if alive and not c else " || ".join(c))
    if not alive: home(); continue
    # try up to seven different things on its first part
    L = []; have = set()
    F = nodes_first = [y for y in seen if y[0] == 0]
    for y in F:
        key = (y[1], y[2][1] // 60)
        if key in have or SKIP.search(y[1] or ""): continue
        have.add(key); L.append(y)
    L = L[:: max(1, len(L) // 7)][:7]
    for _, lab, b in L:
        if time.time() - T0 > LIMIT: break
        opens(q); sh("input tap %d %d" % ((b[0] + b[2]) // 2, (b[1] + b[3]) // 2)); time.sleep(2.5); N = nodes(); tag = q + " > " + (lab or "؟")[:30]; own = any(x["p"] == PKG for x in N)
        if own: look(tag, N)
        shot(q + "-" + (lab or "tap")); c = crashes(); a2 = pid() == p0
        if not a2 or c: log("CRASH ", tag, " || ".join(c))
        if not a2: home(); p0 = pid()
        elif own: sh("input keyevent KEYCODE_BACK"); time.sleep(.6)
        else: sh("input keyevent KEYCODE_BACK"); time.sleep(1); adb("shell", "am", "start", "-n", PKG + "/.MainActivity"); time.sleep(1)
        if n[0] % 15 == 0: home(); p0 = pid()
log("DONE", len(S), "screens", n[0], "pictures", int(time.time() - T0), "s")
