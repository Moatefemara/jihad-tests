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
def restrict(on): sh("dumpsys battery unplug; am set-standby-bucket %s %s; cmd appops set %s RUN_ANY_IN_BACKGROUND %s" % (PKG, "rare" if on else "active", PKG, "ignore" if on else "allow"))
def surah_doze():
    restrict(True); qa("play:105", 5); op("player", 3); shot("restricted"); home(); screen(False); sh("dumpsys deviceidle force-idle"); watch("surah_doze", 260); sh("dumpsys deviceidle unforce; dumpsys battery reset"); restrict(False); screen(True)
def surah_restricted():
    "battery set to «restricted», the app left for the home screen"
    restrict(True); qa("play:108", 5); home(); watch("surah_restricted", 240); restrict(False)
def doze_normal():
    "ordinary battery setting, screen off, the phone forced into deep sleep"
    sh("dumpsys battery unplug"); qa("play:105", 5); home(); screen(False); sh("dumpsys deviceidle force-idle"); watch("doze_normal", 260); sh("dumpsys deviceidle unforce; dumpsys battery reset"); screen(True)
def cut_notice():
    "restricted battery: the phone ends the recitation; the app says why on the next opening"
    restrict(True); qa("play:105", 25); home(); watch("cut_notice", 95); adb("shell", "am", "start", "-W", "-n", f"{PKG}/.MainActivity"); time.sleep(5); shot("cut_notice")
    log("  notice shown:", any("وقفت لوحدها" in t for t, d, b in nodes())); tap("افتح الإعدادات", 1, miss=False) or tap("اسمح له", 1); time.sleep(3); shot("cut_settings"); back(); qa("screen:AudioScreen", 5); shot("cut_card"); restrict(False)
def message_sound():
    "another app takes the sound for three seconds, twice, with the app in the background"
    qa("play:105", 6); home()
    for _ in range(2): time.sleep(8); sh("cmd media_session dispatch pause"); time.sleep(3); log("  ", snap()[0]); sh("cmd media_session dispatch play"); time.sleep(3); log("  ", snap()[0])
    watch("message_sound", 170)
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
    qa("pref:q_page=%d" % page, 1); op("ayah:%s" % AY, 6); clear(); tap("GOT IT", miss=False) or tap("Got it", miss=False); shot("mushaf_open")
    for _ in range(3):
        L = [b for t, d, b in nodes() if "تشغيل من أول الصفحة" in t]
        if L: y = (L[0][1] + L[0][3]) // 2; pt(205, y - 20); shot("mushaf_play"); return
        pt(540, 1200)
    log("  MISS play bar"); shot("mushaf_nobar")
AY = 6204 - 1
def mushaf_fg(): mushaf_start(601); watch("mushaf_fg", 150)
def mushaf_off(): mushaf_start(601); screen(False); watch("mushaf_off", 90); screen(True); time.sleep(2); shot("mushaf_after_on")
def mushaf_home(): mushaf_start(601); home(); watch("mushaf_home", 90)
def list_ruqyah(): qa("screen:RuqyahScreen"); shot("ruqyah"); (clear() or find("تشغيل الرقية", 2)); watch("list_ruqyah", 90)
def podcast(): qa("screen:PodcastsHome", 8); shot("podcasts")
def net(on): sh("svc wifi %s; svc data %s" % (("enable",) * 2 if on else ("disable",) * 2)); time.sleep(2)
def clear():
    "a system box about the launcher can cover the app"
    if any("t responding" in t for t, d, b in nodes()): tap("Wait", miss=False)
def fresh_play(): sh(f"rm -rf /data/data/{PKG}/cache/next_audio")
def ui_play(surah, prefs=()):
    """same list the reciter page uses, then reads the player's own words"""
    fresh_play(); clear()
    for k in ("audio_repeat=0", "audio_continue=true") + tuple(prefs): qa("pref:" + k, 1)
    qa("play:%d" % surah, 5); op("player", 3); shot("player")
def stop_off():
    "the old switch says «don't go on» while the player says «متتابع»"
    ui_play(112, ["audio_continue=false", "audio_repeat=0"]); watch("switch_off_but_sequential", 70)
def list_mode3():
    "«stop after the last» picked in a clips list"
    ui_play(112, ["audio_repeat=3", "audio_continue=true"]); watch("stop_after_picked", 70)
def migrate():
    "the same two settings left by an older version, then the app opens again"
    qa("pref:audio_seq_fix=false", 1); qa("pref:audio_continue=false", 1); qa("pref:audio_repeat=3", 1); stop(); clear(); qa("play:112", 5); op("player", 3); shot("player"); watch("after_update", 70)
def broken_next():
    "the next surah was cached damaged"
    ui_play(108); d = f"/data/data/{PKG}/cache/next_audio"; time.sleep(8); log("  ", sh(f"ls -l {d}").replace("\n", " ; "))
    f = [x for x in sh(f"ls {d}").split() if x.endswith(".mp3")]
    for x in f: sh(f"dd if=/dev/zero of={d}/{x} bs=1000 count=60")
    watch("broken_next", 110)
def net_cut():
    "net goes while a surah plays and nothing is cached, comes back a minute later"
    ui_play(105); screen(False); time.sleep(6); net(False); sh(f"rm -rf /data/data/{PKG}/cache/next_audio"); watch("net_gone", 75); net(True); watch("net_back", 90); screen(True)
def net_flap():
    "the net drops for a few seconds right as the surah changes, five times over"
    for k in range(5):
        ui_play(108 + k % 3); screen(False); time.sleep(5); sh(f"rm -rf /data/data/{PKG}/cache/next_audio")
        for _ in range(40):
            p = snap()[0]
            if "BUFFERING" in p or time.sleep(.4): break
        net(False); time.sleep(4 + 6 * (k % 3)); net(True); watch(f"net_flap{k}", 70); screen(True); stop()
def net_hole():
    "the network goes silent without any error (packets dropped) as the surah changes, for a minute"
    ui_play(108); screen(False); time.sleep(5); sh(f"rm -rf /data/data/{PKG}/cache/next_audio")
    R = "for t in iptables ip6tables; do $t -%s OUTPUT -p tcp -m multiport --dports 80,443 -j DROP; $t -%s INPUT -p tcp -m multiport --sports 80,443 -j DROP; done"
    log("  drop", sh(R % ("I", "I"))[-200:].strip()); watch("hole", 75); sh(R % ("D", "D")); watch("hole_gone", 130); screen(True)
def reels():
    qa("screen:ReelsScreen", 7)
    for k in range(6): shot("reel"); sh("input swipe 540 1700 540 600 250"); time.sleep(3)
def looks():
    for q in "KinScreen NarrationStudio HistoryScreen WirdScreen HomeEdit PlayerScreen ImsakiyaScreen TasbihScreen AchievementsScreen HisabScreen LecturesHome SeerahScreen LibraryHome".split():
        qa("screen:" + q, 5); shot(q)
        if q == "HistoryScreen": sh("input swipe 540 1700 540 800 350"); time.sleep(2); shot(q)
    log("  alive", sh(f"pidof {PKG}").strip())
def repeat_one(): ui_play(108, ["audio_repeat=1"]); watch("repeat_one", 60); qa("pref:audio_repeat=0", 1)
def stop_after():
    ui_play(108, ["audio_repeat=3", "audio_continue=false"]); watch("stop_after", 60); qa("pref:audio_repeat=0", 1); qa("pref:audio_continue=true", 1)
def rapid():
    "next, next, previous, pause and play from the headset while loading"
    ui_play(100)
    for k in ("MEDIA_NEXT", "MEDIA_NEXT", "MEDIA_PREVIOUS", "MEDIA_PLAY_PAUSE", "MEDIA_PLAY_PAUSE", "MEDIA_NEXT"): sh("input keyevent KEYCODE_" + k); time.sleep(.7)
    watch("rapid", 100)
def interrupted():
    "another app takes the sound for a moment while the next surah starts"
    ui_play(108); time.sleep(4); sh("cmd media_session volume --stream 3 --set 5"); watch("volume", 40)
def mushaf_keys():
    mushaf_start(601); screen(False)
    for k in ("next", "next", "pause", "play", "previous"): sh("cmd media_session dispatch " + k); time.sleep(1.5); log("  ", k, snap()[0])
    watch("mushaf_keys", 60); screen(True); shot("mushaf_keys")
def mushaf_then_surah(): mushaf_start(601); time.sleep(5); qa("play:112", 5); watch("mushaf_then_surah", 50); back(); mushaf_start(601); watch("surah_then_mushaf", 30)
def hifz_listen(): qa("screen:HifzHome", 5); shot("hifz")
def wird_listen():
    op("wird", 6); clear(); find("جزء عمّ في أسبوع", 3); time.sleep(3); shot("wird"); (tap("ابدأ", miss=False)); time.sleep(2); op("wird", 4); shot("wird2"); (find("استمع", 4) or find("استماع", 2)); time.sleep(5); shot("wird_listen"); screen(False); watch("wird_listen", 90); screen(True); time.sleep(2); shot("wird_after")
def default_reciter():
    "nobody chosen yet: the full list arrives while a surah plays, the voice must stay the same"
    ui_play(110); log("  before", snap()[0]); qa("screen:RecitersHome", 14); watch("default_reciter", 70)
def reciters_health():
    import json, random, urllib.request, concurrent.futures as cf
    H = {"User-Agent": "Jihad-Android"}
    R = json.load(urllib.request.urlopen(urllib.request.Request("https://www.mp3quran.net/api/v3/reciters?language=ar", headers=H), timeout=60))["reciters"]; J = []; random.seed(7)
    for r in R:
        for m in r["moshaf"]:
            L = [int(x) for x in m["surah_list"].split(",") if x.strip()]
            for k in sorted(set(random.sample(L, min(5, len(L))) + L[-2:])): J.append((r["name"], m["name"], m["server"], k))
    def one(j):
        for _ in range(3):
            try: return j, urllib.request.urlopen(urllib.request.Request(j[2] + "%03d.mp3" % j[3], headers=H, method="HEAD"), timeout=25).status
            except urllib.error.HTTPError as e: return j, e.code
            except Exception as e: c = type(e).__name__
        return j, c
    bad = {}
    with cf.ThreadPoolExecutor(12) as ex:
        for j, c in ex.map(one, J):
            if c != 200: bad.setdefault((j[0], j[1], j[2]), []).append((j[3], c))
    log("  checked", len(J), "files of", len(R), "reciters; not found:", sum(map(len, bad.values())))
    for k, v in bad.items(): log("  BAD", *k, v)
ALL = {k: v for k, v in globals().items() if callable(v)}
if __name__ == "__main__":
    adb("install", "-r", "-g", sys.argv[1], t=400); adb("root"); time.sleep(4)
    for s in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"): sh(f"settings put global {s} 0")
    sh("settings put system screen_off_timeout 1800000; settings put global hide_error_dialogs 1; settings put secure immersive_mode_confirmations confirmed")
    u = re.search(r"(?:userId|appId)=(\d+)", sh(f"dumpsys package {PKG}")); uid[0] = u[1] if u else "x"; log("version", re.search(r"versionName=\S+", sh(f"dumpsys package {PKG}"))[0], "android", sh("getprop ro.build.version.release").strip())
    adb("logcat", "-c"); lc = subprocess.Popen(["adb", "logcat", "-v", "time"], stdout=open(OUT + "/logcat_play.txt", "wb")); fresh(); shot("start")
    for k in sys.argv[2].split(","):
        log("==", k)
        try: ALL[k]()
        except Exception as e: log("  ERROR", repr(e))
        stop()
    lc.terminate()
