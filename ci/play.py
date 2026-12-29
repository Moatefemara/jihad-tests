#!/usr/bin/env python3
"""Continuous playback: does one item follow the next by itself? usage: play.py <scenario,...>"""
import html, os, re, subprocess, sys, time
OUT = "results/" + os.path.basename(sys.argv[1])[:-4]; PKG = "com.jihad.app"; os.makedirs(OUT + "/play", exist_ok=True); n = [0]
def adb(*a, t=60):
    try: return subprocess.run(["adb", *a], capture_output=True, timeout=t).stdout.decode("utf-8", "replace")
    except subprocess.TimeoutExpired: return ""
def sh(c, t=60): return adb("shell", c, t=t)
def log(*x):
    s = time.strftime("%H:%M:%S ") + " ".join(map(str, x)); print(s, flush=True); open(OUT + "/play.txt", "a", encoding="utf-8").write(s + "\n")
def shot(name):
    n[0] += 1; b = subprocess.run(["adb", "exec-out", "screencap", "-p"], capture_output=True).stdout; open(f"{OUT}/play/{n[0]:03d}_{name}.png", "wb").write(b)
def nodes():
    for _ in range(3):
        sh("uiautomator dump /sdcard/p.xml", 25); x = adb("exec-out", "cat", "/sdcard/p.xml")
        if "<node" in x: break
    out = []
    for m in re.finditer(r"<node ([^>]*)>", x):
        g = lambda k: html.unescape((re.search(r'(?:^| )' + k + r'="([^"]*)"', m[1]) or [0, ""])[1])
        b = list(map(int, re.findall(r"\d+", g("bounds"))))
        if len(b) == 4: out.append((g("text"), g("content-desc"), b))
    return out
def tap(q, i=0, miss=True):
    L = [b for t, d, b in nodes() if q in t or q in d]
    if len(L) <= i:
        if miss: log("  MISS", q)
        return False
    b = L[i]; pt((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); return True
def pt(x, y): sh(f"input tap {x} {y}"); time.sleep(1.5)
def find(q, up=7):
    for _ in range(up):
        L = [b for t, d, b in nodes() if q in t or q in d]
        if L and L[0][1] < 2100: b = L[0]; pt((b[0] + b[2]) // 2, (b[1] + b[3]) // 2); return True
        sh("input swipe 540 1700 540 800 350"); time.sleep(1)
    log("  MISS", q); return False
def qa(q, w=3): adb("shell", "am", "start", "-n", f"{PKG}/.MainActivity", "--es", "qa", q); time.sleep(w)
def op(q, w=4): adb("shell", "am", "start", "-n", f"{PKG}/.MainActivity", "--es", "open", q); time.sleep(w)
def back(): sh("input keyevent KEYCODE_BACK"); time.sleep(1.2)
def fresh(): adb("shell", "am", "force-stop", PKG); time.sleep(1); adb("shell", "am", "start", "-W", "-n", f"{PKG}/.MainActivity"); time.sleep(9)
uid = [""]
def snap():
    ms = sh("dumpsys media_session"); s = ""
    i = ms.find("JihadQuran")
    if i >= 0:
        k = ms[i:i + 3000]; st = re.search(r"state=(?:PlaybackState \{state=)?(\w+(?:\(\d\))?)", k); d = re.search(r"description=([^\n]*)", k); p = re.search(r"position=(-?\d+)", k); e = re.search(r"error=([^},]*)", k)
        s = f"{st and st[1]} {p and int(p[1]) // 1000}s {d and d[1][:60]} {e and e[1] != 'null' and e[1] or ''}"
    au = sh("dumpsys audio"); P = set(re.findall(r"piid:(\d+)[^\n]*u/pid:" + uid[0] + r"/\d+[^\n]*state:started", au)); A = set(re.findall(r"piid:(\d+)[^\n]*u/pid:" + uid[0] + "/", au))
    return s, tuple(sorted(P)), A
def watch(name, sec, every=3):
    """follows what plays; prints each change; returns the number of different things that played"""
    t0 = time.time(); last = None; seen = []; pl = set(); quiet = 0; mq = 0
    while time.time() - t0 < sec:
        s, P, A = snap(); title = re.sub(r"^\S+ \S+ ", "", s); pl |= set(P); quiet = 0 if P else quiet + every; mq = max(mq, quiet)
        key = (s.split(" ")[0], title, P)
        if key != last: log("  ", f"+{int(time.time() - t0)}s", s, "| playing", ",".join(P) or "-"); last = key
        if title and title not in seen: seen.append(title)
        time.sleep(every)
    log(f"RESULT {name}: titles {len(seen)}, sounds {len(pl)}, longest silence ~{mq}s, playing at end: {'yes' if P else 'NO'}"); shot(name); return seen, pl
def screen(on):
    sh("input keyevent " + ("KEYCODE_WAKEUP" if on else "KEYCODE_SLEEP")); time.sleep(1)
    if on: sh("wm dismiss-keyguard"); time.sleep(1)
def home(): sh("input keyevent KEYCODE_HOME"); time.sleep(1)
def stop(): sh(f"am force-stop {PKG}"); time.sleep(1); sh("dumpsys deviceidle unforce; dumpsys battery reset"); fresh()

def surah_fg(): qa("play:111", 5); op("player"); watch("surah_fg", 100)
def surah_off(): qa("play:108", 5); screen(False); watch("surah_off", 170); screen(True)
def surah_home(): qa("play:110", 5); home(); watch("surah_home", 100)
def surah_doze():
    qa("play:105", 6); home(); screen(False); sh("dumpsys battery unplug; am set-standby-bucket %s rare; cmd appops set %s RUN_ANY_IN_BACKGROUND ignore; dumpsys deviceidle force-idle" % (PKG, PKG)); watch("surah_doze", 200); sh("dumpsys deviceidle unforce; dumpsys battery reset; cmd appops set %s RUN_ANY_IN_BACKGROUND allow" % PKG); screen(True)
def ui_reciter(name, surah):
    qa("screen:RecitersHome", 9); shot("reciters"); find(name, 3) or find("مشاري", 6); time.sleep(3); shot("reciter")
    for _ in range(14): sh("input swipe 540 1900 540 300 90")
    time.sleep(2)
    for _ in range(12):
        L = [b for t, d, b in nodes() if t.endswith(surah)]
        if L and 300 < L[0][1] < 2050: break
        sh("input swipe 540 700 540 1300 300"); time.sleep(.8)
    if not L: log("  MISS", surah); return
    y = (L[0][1] + L[0][3]) // 2; shot("reciter_surah"); pt(130, y); time.sleep(3); shot("reciter_tapped")
def reciter_fg(): ui_reciter("أحمد نعينع", "الكافرون"); watch("reciter_fg", 150)
def reciter_off(): ui_reciter("عبدالباسط", "الكوثر"); home(); screen(False); watch("reciter_off", 170); screen(True); op("player"); shot("reciter_player")
def mushaf_start(page):
    qa("pref:q_page=%d" % page, 1); op("ayah:%s" % AY, 6); tap("GOT IT", miss=False); shot("mushaf_open")
    for _ in range(3):
        L = [b for t, d, b in nodes() if "تشغيل من أول الصفحة" in t]
        if L: y = (L[0][1] + L[0][3]) // 2; pt(205, y - 20); shot("mushaf_play"); return
        pt(540, 1200)
    log("  MISS play bar"); shot("mushaf_nobar")
AY = 6204 - 1
def mushaf_fg(): mushaf_start(601); watch("mushaf_fg", 150)
def mushaf_off(): mushaf_start(601); screen(False); watch("mushaf_off", 90); screen(True); time.sleep(2); shot("mushaf_after_on")
def mushaf_home(): mushaf_start(601); home(); watch("mushaf_home", 90)
def list_ruqyah(): qa("screen:RuqyahScreen"); shot("ruqyah"); (find("استمع", 4) or find("تشغيل", 4)); watch("list_ruqyah", 90)
def podcast(): qa("screen:PodcastsHome", 8); shot("podcasts")
ALL = {k: v for k, v in globals().items() if callable(v) and k in ("reciter_fg", "reciter_off", "surah_fg", "surah_off", "surah_home", "surah_doze", "mushaf_fg", "mushaf_off", "mushaf_home", "list_ruqyah", "podcast")}
if __name__ == "__main__":
    adb("install", "-r", "-g", sys.argv[1], t=400); adb("root"); time.sleep(4)
    for s in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"): sh(f"settings put global {s} 0")
    sh("settings put system screen_off_timeout 1800000; settings put global hide_error_dialogs 1")
    u = re.search(r"userId=(\d+)", sh(f"dumpsys package {PKG}")); uid[0] = u[1] if u else "x"; log("version", re.search(r"versionName=\S+", sh(f"dumpsys package {PKG}"))[0], "android", sh("getprop ro.build.version.release").strip())
    adb("logcat", "-c"); lc = subprocess.Popen(["adb", "logcat", "-v", "time"], stdout=open(OUT + "/logcat_play.txt", "wb")); fresh(); shot("start")
    for k in sys.argv[2].split(","):
        log("==", k)
        try: ALL[k]()
        except Exception as e: log("  ERROR", repr(e))
        stop()
    lc.terminate()
