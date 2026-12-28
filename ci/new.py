#!/usr/bin/env python3
"""Walks the new daily-reading and quiz screens on the emulator: old version first, then the update over it."""
import html, os, re, subprocess, sys, time
OUT = "results"; PKG = "com.jihad.app"; n = [0]
for d in ("new", "ui"): os.makedirs(f"{OUT}/{d}", exist_ok=True)
def adb(*a, t=60):
    try: return subprocess.run(["adb", *a], capture_output=True, timeout=t).stdout
    except subprocess.TimeoutExpired: return b""
def sh(c, t=60): return adb("shell", c, t=t).decode("utf-8", "replace")
def log(*x):
    s = " ".join(map(str, x)); print(s, flush=True); open(f"{OUT}/summary.txt", "a", encoding="utf-8").write(s + "\n")
def dump():
    for _ in range(3):
        sh("uiautomator dump /sdcard/n.xml", 25); x = adb("exec-out", "cat", "/sdcard/n.xml").decode("utf-8", "replace")
        if "t responding" in x and 'text="Wait"' in x: tap("Wait", x=x); time.sleep(1); continue
        if "<node" in x: return x
        time.sleep(1)
    return ""
def nodes(x):
    out = []
    for m in re.finditer(r"<node ([^>]*)>", x):
        g = lambda k: html.unescape((re.search(k + r'="([^"]*)"', m[1]) or [0, ""])[1])
        b = list(map(int, re.findall(r"\d+", g("bounds"))))
        if len(b) == 4 and b[2] > b[0] and b[3] > b[1]: out.append((g(" text") or g("^text") or g("text"), g("content-desc"), b))
    return out
def tap(q, i=0, x=None, exact=False, miss=True):
    L = [b for t, d, b in nodes(x or dump()) if (q in (t, d) if exact else q in t or q in d)]
    if len(L) <= i:
        if miss: log("MISS", q)
        return False
    b = L[i]; adb("shell", "input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2)); time.sleep(1.6); return True
def find(q, up=6):  # scroll down till the text shows, then tap
    for _ in range(up):
        x = dump(); L = [b for t, d, b in nodes(x) if q in t or q in d]
        if L and L[0][1] < 2150: return tap(q, x=x)
        swipe()
    log("MISS", q); return False
def swipe(a=1700, b=800): adb("shell", "input", "swipe", "540", str(a), "540", str(b), "350"); time.sleep(1)
def back(): adb("shell", "input", "keyevent", "KEYCODE_BACK"); time.sleep(1.2)
def shot(name):
    n[0] += 1; f = f"{n[0]:03d}_{name}"; x = dump(); open(f"{OUT}/new/{f}.png", "wb").write(adb("exec-out", "screencap", "-p")); open(f"{OUT}/ui/{f}.xml", "w", encoding="utf-8").write(x)
    if not sh(f"pidof {PKG}").strip(): log("PROCESS_DEAD at", f)
    W = 1080
    for t, d, b in nodes(x):
        if t and (b[0] < 0 or b[2] > W): log("OFF-SCREEN", f, t[:40], b)
def qa(q, w=3): adb("shell", "am", "start", "-n", f"{PKG}/.MainActivity", "--es", "qa", q); time.sleep(w)
def op(q, w=4): adb("shell", "am", "start", "-n", f"{PKG}/.MainActivity", "--es", "open", q); time.sleep(w)
def text(s): adb("shell", "input", "text", s); time.sleep(.6)

def upgrade():
    if not os.path.exists("apk/base.apk"): return
    log("== upgrade", adb("install", "-g", "apk/base.apk", t=400).decode()[-60:].strip())
    adb("shell", "am", "start", "-W", "-n", f"{PKG}/.MainActivity"); time.sleep(12); tap("ALLOW", miss=False)
    for p in ("khatma_days=30", "khatma_page=120", "quiz_pts=40", "quiz_race=7"): qa("pref:" + p, 1.5)
    op("wird"); shot("old_wird"); qa("screen:QuizHub"); shot("old_quiz")

def main():
    op("wird"); shot("wird_after_update")
    swipe(); shot("wird_more"); swipe(1000, 1900); swipe(1000, 1900)
    tap("ختمة جديدة"); shot("form_juz")
    for u in ("بالصفحات", "بالسور", "بالأجزاء", "ربع حزب", "حزب", "جزء"): tap(u, exact=True); shot("form_" + u)
    tap("أقل"); shot("form_minus"); swipe(); shot("form_mid"); swipe(); swipe(); shot("form_end")
    tap("ابدأ الختمة"); time.sleep(1); shot("wird_two_plans")
    find("قسّمه على الصلوات"); shot("wird_split"); find("خلّصته"); shot("wird_done"); find("تراجع"); shot("wird_undo")
    find("قريت لحد…"); shot("wird_upto"); tap("آية في سورة"); shot("wird_upto_surah"); back()
    find("جدول الختمة"); shot("plan"); swipe(); shot("plan_more"); back()
    find("التذكير"); shot("reminder"); back(); find("تعديل الختمة"); shot("edit"); back()
    op("wird", 3); find("اقرأ"); time.sleep(3); shot("read"); tap("GOT IT", miss=False); time.sleep(1); shot("read2"); back(); time.sleep(1); shot("after_read")
    qa("screen:QuizHub"); shot("quiz"); swipe(); shot("quiz_more"); swipe(); shot("quiz_more2")
    for m in ("فردي", "صح ولا غلط", "البقاء", "سباق الدقيقة", "المراحل"):
        qa("screen:QuizHub"); swipe(1500, 1000); find(m); shot("mode_" + m.replace(" ", "_")); find("كل الأقسام"); shot("play_" + m.replace(" ", "_"))
        if m != "المراحل":
            for k in range(3):
                x = dump(); L = [b for t, d, b in nodes(x) if t and 700 < b[1] < 1900 and b[2] - b[0] > 350]
                if L: b = L[k % len(L)]; adb("shell", "input", "tap", "540", str((b[1] + b[3]) // 2)); time.sleep(1.2)
                if k == 0: shot("answer_" + m.replace(" ", "_"))
                find("السؤال اللي بعده", 2) if m != "سباق الدقيقة" else time.sleep(.5)
            shot("after3_" + m.replace(" ", "_")); back(); back()
        else:
            tap("القرآن", miss=False); shot("stage_map"); tap("المرحلة ١", miss=False); shot("stage_play"); back(); back(); back()
    qa("screen:QuizStats"); shot("quiz_stats"); back()
    qa("screen:QuizHub"); tap("التحديات", 1) or tap("التحديات"); shot("goals"); swipe(); shot("goals_more"); swipe(); shot("goals_more2")
    swipe(700, 1800); swipe(700, 1800); find("صلاة الضحى"); shot("goal"); find("ابدأ التحدي النهارده"); shot("goal_on"); swipe(); shot("goal_days"); back(); swipe(700, 1800); swipe(700, 1800); shot("goals_after"); find("النهارده"); shot("goals_marked")
    op("home"); shot("home"); swipe(); shot("home2"); swipe(); shot("home3"); op("wird")
    for k, v, l in DARK:
        qa(f"pref:{k}={v}", 1); adb("shell", "am", "force-stop", PKG); time.sleep(1); adb("shell", "am", "start", "-W", "-n", f"{PKG}/.MainActivity"); time.sleep(8)
        op("wird"); shot(l + "_wird"); find("جدول الختمة"); shot(l + "_plan"); back(); qa("screen:QuizHub"); shot(l + "_quiz"); tap("التحديات", 1) or tap("التحديات"); shot(l + "_goals"); find("صلاة الضحى"); shot(l + "_goal"); back()
        op("wird"); tap("ختمة جديدة"); shot(l + "_form"); swipe(); swipe(); shot(l + "_form_end")
def clean():
    sh("settings put global sysui_demo_allowed 1"); dm = lambda c: sh("am broadcast -a com.android.systemui.demo -e command " + c)
    for c in ("enter", "clock -e hhmm 1000", "battery -e level 100 -e plugged false", "network -e wifi show -e level 4 -e fully true", "network -e mobile show -e level 4 -e datatype none", "notifications -e visible false"): dm(c)
    os.makedirs(f"{OUT}/clean", exist_ok=True)
    def c(name): time.sleep(2); open(f"{OUT}/clean/{name}.png", "wb").write(adb("exec-out", "screencap", "-p"))
    qa("pref:night=1", 1); qa("pref:a11y_font=0", 1); adb("shell", "am", "force-stop", PKG); time.sleep(1); adb("shell", "am", "start", "-W", "-n", f"{PKG}/.MainActivity"); time.sleep(9)
    op("wird"); tap("ختمتي", exact=True); find("قسّمه على الصلوات"); c("wird"); op("wird"); tap("ختمة جديدة"); c("wird-new"); back()
    qa("screen:QuizHub"); c("quiz"); swipe(1500, 1000); find("فردي"); swipe(700, 1900); c("quiz_solo"); tap("التحديات", exact=True); c("challenges"); tap("التحديات", exact=True); find("صلاة الضحى"); c("challenge")
    dm("exit")
DARK = [("night", 2, "dark"), ("a11y_font", 3, "big")]
{"upgrade": upgrade, "main": lambda: (main(), clean())}[sys.argv[1]]()
