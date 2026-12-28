#!/usr/bin/env bash
# Runs inside the emulator: installs Jihad, opens screens, adds every widget, checks the notification widget,
# collects screenshots, UI dumps and logcat into results/.
set -u
OUT="$PWD/results"; mkdir -p "$OUT/shots" "$OUT/ui"
PKG=com.jihad.app
ADB_BIN=$(command -v adb); adb() { timeout 90 "$ADB_BIN" "$@"; }
n=0
shot() { tap_text "@@none@@" >/dev/null 2>&1; n=$((n+1)); f=$(printf "%03d_%s" $n "$1"); adb exec-out screencap -p > "$OUT/shots/$f.png"; timeout 25 adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 && adb pull /sdcard/ui.xml "$OUT/ui/$f.xml" >/dev/null 2>&1; }

tap_text() { # tap the first UI node whose text contains $1
  timeout 25 adb shell uiautomator dump /sdcard/t.xml >/dev/null 2>&1; adb pull /sdcard/t.xml /tmp/t.xml >/dev/null 2>&1
  python3 - "$1" <<'PY'
import re,subprocess,sys
x=open('/tmp/t.xml',encoding='utf-8').read(); q=sys.argv[1]
if "t responding" in x:  # system ANR dialog (launcher) covers the screen: press Wait first
    m=re.search(r'<node [^>]*?text="Wait"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
    if m:
        a,b,c,d=map(int,m.groups()); subprocess.run(['timeout','60','adb','shell','input','tap',str((a+c)//2),str((b+d)//2)]); subprocess.run(['sleep','1'])
        subprocess.run(['timeout','25','adb','shell','uiautomator','dump','/sdcard/t.xml'],capture_output=True); subprocess.run(['timeout','60','adb','pull','/sdcard/t.xml','/tmp/t.xml'],capture_output=True)
        x=open('/tmp/t.xml',encoding='utf-8').read()
for m in re.finditer(r'<node [^>]*?text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x):
    if q in m.group(1):
        a,b,c,d=map(int,m.groups()[1:]); subprocess.run(['timeout','60','adb','shell','input','tap',str((a+c)//2),str((b+d)//2)]); print('tapped',q); sys.exit(0)
print('not found',q); sys.exit(1)
PY
}
alive() { adb shell pidof $PKG >/dev/null 2>&1 || echo "PROCESS_DEAD after $1" | tee -a "$OUT/summary.txt"; }

adb shell settings put global window_animation_scale 0
adb shell settings put global hide_error_dialogs 1 || true
adb shell settings put global transition_animation_scale 0
adb shell settings put global animator_duration_scale 0
adb shell settings put system screen_off_timeout 1800000
adb shell svc power stayon true
adb shell settings put global auto_time_zone 0; adb shell cmd alarm set-timezone Africa/Cairo || adb shell setprop persist.sys.timezone Africa/Cairo || true
adb emu geo fix 31.2357 30.0444 || true
adb logcat -c
adb logcat -G 16M || true

echo "== install" | tee "$OUT/summary.txt"
python3 ci/new.py upgrade
adb install -r -g apk/jihad.apk 2>&1 | tail -2 | tee -a "$OUT/summary.txt"
adb install -r host/out/host.apk 2>&1 | tail -1 | tee -a "$OUT/summary.txt"
adb root >/dev/null 2>&1; sleep 3
( "$ADB_BIN" logcat -v threadtime > "$OUT/logcat_live.txt" 2>&1 & )
echo "grantbind: $(adb shell cmd appwidget grantbind --package com.jihadtest.host --user 0 2>&1)" | tee -a "$OUT/summary.txt"
adb shell appops set $PKG SCHEDULE_EXACT_ALARM allow || true

adb shell am start -W -n $PKG/.MainActivity | tee -a "$OUT/summary.txt"
sleep 15; shot first_launch
adb shell input keyevent KEYCODE_BACK; sleep 2; shot after_back
adb shell am start -W -n $PKG/.MainActivity >/dev/null; sleep 5; shot home
[ -f ci/skip_new ] || timeout 2400 python3 ci/new.py main
if [ -f ci/only_new ]; then sleep 2; cp "$OUT/logcat_live.txt" "$OUT/logcat.txt"; grep -nE "FATAL EXCEPTION|ANR in|Process: $PKG" "$OUT/logcat.txt" | head -20 >> "$OUT/summary.txt"; echo DONE >> "$OUT/summary.txt"; exit 0; fi
if [ -f ci/only_shots ]; then
  mkdir -p "$OUT/clean"
  adb shell settings put global auto_time_zone 0; adb shell cmd alarm set-timezone Africa/Cairo || adb shell service call alarm 3 s16 Africa/Cairo
  echo "tz: $(adb shell date)" | tee -a "$OUT/summary.txt"
  adb shell am force-stop $PKG; sleep 2
  adb shell settings put global sysui_demo_allowed 1
  dm() { adb shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null 2>&1; }
  dm enter; dm clock -e hhmm 1000; dm battery -e level 100 -e plugged false; dm network -e wifi show -e level 4 -e fully true; dm network -e mobile show -e level 4 -e datatype none; dm notifications -e visible false
  cs() { sleep "${2:-6}"; tap_text "@@none@@" >/dev/null 2>&1; adb exec-out screencap -p > "$OUT/clean/$1.png"; echo "shot $1 $(stat -c %s "$OUT/clean/$1.png")" | tee -a "$OUT/summary.txt"; }
  op() { adb shell am start -n $PKG/.MainActivity --es open "$1" >/dev/null 2>&1; }
  qa() { adb shell am start -n $PKG/.MainActivity --es qa "$1" >/dev/null 2>&1; }
  home() { adb shell am start -n $PKG/.MainActivity --es open home >/dev/null 2>&1; }
  home; cs home 8
  adb shell input swipe 540 1700 540 700 400; cs home_more 3
  qa "pref:q_view=6"; sleep 2; op "ayah:8"; sleep 6; tap_text "GOT IT" >/dev/null; cs mushaf_tajweed 5
  adb shell input keyevent KEYCODE_BACK; sleep 2
  qa "pref:q_view=0"; sleep 2; op "ayah:8"; sleep 6; tap_text "GOT IT" >/dev/null; cs mushaf 5
  adb shell input keyevent KEYCODE_BACK; sleep 2
  qa "screen:RecitersHome"; cs reciters 8
  qa "screen:RadioScreen"; cs radio 8
  qa "screen:ReelsScreen"; sleep 6; tap_text "قرآن" >/dev/null; cs reels 8
  adb shell input swipe 540 1700 540 500 250; cs reels_2 8
  adb shell input keyevent KEYCODE_BACK; sleep 2
  op hifz; cs hifz 6
  qa "screen:TajweedHome"; cs tajweed 6
  op times; cs times 6
  op "adhkar:0"; cs adhkar 6
  op tasbih; cs tasbih 6
  qa "screen:LibraryHome"; cs library 6
  qa "screen:XBooksScreen"; cs xbooks 6
  qa "screen:LecturesHome"; cs lectures 10
  qa "screen:RuqyahScreen"; cs ruqyah 6
  qa "screen:GuidesHome"; cs guides 8
  tap_text "الوضوء" >/dev/null; cs guide_wudu 6
  qa "screen:AssistantScreen"; cs assistant 6
  qa "screen:KidsHome"; cs kids 6
  qa "screen:WidgetStyles"; cs widget_styles 6
  op friday; cs friday 6
  qa "screen:MoreHome"; cs more 6
  adb shell am start -W -n com.jihadtest.host/.MainActivity >/dev/null
  for k in $(seq 1 12); do
    sleep 3
    adb shell uiautomator dump /sdcard/d.xml >/dev/null 2>&1; adb pull /sdcard/d.xml /tmp/d.xml >/dev/null 2>&1
    grep -q 'com.jihadtest.host' /tmp/d.xml && ! grep -qiE 'android:id/button1|Create|Allow' /tmp/d.xml && break
    python3 - <<'PY' || break
import re,subprocess,sys
x=open('/tmp/d.xml',encoding='utf-8').read()
def tap(pat):
    m=re.search(r'<node[^>]*(?:'+pat+r')[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
    if not m: return False
    a,b,c,d=map(int,m.groups()); subprocess.run(['adb','shell','input','tap',str((a+c)//2),str((b+d)//2)]); return True
if 'checkbox' in x and 'checked="false"' in x: tap(r'class="android.widget.CheckBox"[^>]*checked="false"')
ok=tap(r'resource-id="android:id/button1"') or tap(r'text="(?:Create|CREATE|Allow|ALLOW)"')
sys.exit(0 if ok else 1)
PY
  done
  sleep 12; cs widgets_1 2
  for k in 2 3 4 5 6 7 8; do adb shell input swipe 540 1800 540 500 400; cs "widgets_$k" 3; done
  sleep 2; cp "$OUT/logcat_live.txt" "$OUT/logcat.txt"; echo DONE >> "$OUT/summary.txt"; exit 0
fi
if [ -f ci/only_cartoon ]; then
  adb shell am start -n $PKG/.MainActivity --es qa "pref:cart_tts=false" >/dev/null; sleep 4
  adb shell am start -n $PKG/.MainActivity --es qa "screen:GuidesHome" >/dev/null; sleep 8; shot "c_home"
  tap_text "شاهدها" >/dev/null; sleep 15; shot "c_cartoon_silent"; alive c_silent
  echo "adb after silent cartoon: $(adb shell echo alive)" | tee -a "$OUT/summary.txt"
  sleep 15; shot "c_cartoon_silent_2"; alive c_silent2
  adb shell input keyevent KEYCODE_BACK; sleep 3
  adb shell am start -n $PKG/.MainActivity --es qa "pref:cart_tts=true" >/dev/null; sleep 4
  adb shell am start -n $PKG/.MainActivity --es qa "screen:GuidesHome" >/dev/null; sleep 8
  tap_text "شاهدها" >/dev/null; sleep 15; shot "c_cartoon_voice"; alive c_voice
  echo "adb after voice cartoon: $(adb shell echo alive)" | tee -a "$OUT/summary.txt"
  sleep 5; cp "$OUT/logcat_live.txt" "$OUT/logcat.txt"; echo DONE >> "$OUT/summary.txt"; exit 0
fi
if [ -f ci/only_guides ]; then
  adb shell am start -n $PKG/.MainActivity --es qa "screen:GuidesHome" >/dev/null; sleep 8; shot "g_home"; alive g_home
  echo "adb after guides: $(adb shell echo alive)" | tee -a "$OUT/summary.txt"
  adb shell input swipe 540 1700 540 500 300; sleep 3; shot "g_home_scrolled"; alive g_scroll
  tap_text "التيمم" >/dev/null; sleep 6; shot "g_tayammum"; alive g_open
  adb shell input keyevent KEYCODE_BACK; sleep 2
  tap_text "شاهدها" >/dev/null; sleep 10; shot "g_cartoon"; alive g_cartoon
  adb shell top -b -n 1 | head -15 >> "$OUT/summary.txt"
  sleep 5; cp "$OUT/logcat_live.txt" "$OUT/logcat.txt"; echo DONE >> "$OUT/summary.txt"; exit 0
fi

# Screens reachable by route (and qa:<Screen> where the build supports it)
ROUTES=$(cat ci/routes.txt)
for r in $ROUTES; do
  if [ "${r#qa:}" != "$r" ]; then adb shell am start -n $PKG/.MainActivity --es qa "${r#qa:}" >/dev/null 2>&1
  else adb shell am start -n $PKG/.MainActivity --es open "$r" >/dev/null 2>&1; fi
  sleep 6; shot "route_${r//[:\/]/_}"; alive "$r"
  case "$r" in
    *Reels*) for k in 1 2 3 4 5 6; do adb shell input swipe 540 1700 540 500 250; sleep 3; shot "reel_swipe_$k"; done ;;
    *RadioScreen*) tap_text "إذاعة القرآن الكريم من القاهرة" | tee -a "$OUT/summary.txt"; sleep 15; shot "radio_cairo_playing"; alive radio
      echo "radio state: $(adb shell dumpsys media_session | grep -m3 -E 'state=PlaybackState' )" | tee -a "$OUT/summary.txt"
      adb shell input keyevent KEYCODE_BACK; sleep 2 ;;
    *RuqyahScreen*) tap_text "السحر" >/dev/null; sleep 3; shot "ruqyah_need"; tap_text "ابدأ" >/dev/null; sleep 3; shot "ruqyah_guided"; adb shell input keyevent KEYCODE_BACK; sleep 1; adb shell input keyevent KEYCODE_BACK; sleep 1 ;;
    *TajweedHome*) adb shell input swipe 540 1500 540 700 300; sleep 2; shot "tajweed_videos" ;;
    *GuidesHome*) tap_text "التيمم" >/dev/null; sleep 5; shot "guide_tayammum"; adb shell input keyevent KEYCODE_BACK; sleep 1 ;;
    *AssistantScreen*) adb shell input text "fadl"; sleep 1; shot "assistant" ;;
    *XBooksScreen*) tap_text "صحيح البخاري" >/dev/null; sleep 2; shot "xbooks_open" ;;
    *LiveVideo*) sleep 15; shot "live_video_later" ;;
  esac
done

# Radio by qa hook (first official station), then auto-advance from surah 113 to 114
adb shell am start -n $PKG/.MainActivity --es qa "radio:0" >/dev/null; sleep 25
echo "radio qa state: $(adb shell dumpsys media_session | grep -m2 -E 'state=PlaybackState')" | tee -a "$OUT/summary.txt"
shot "radio_qa_playing"
adb shell am start -n $PKG/.MainActivity --es qa "play:113" >/dev/null; sleep 20
echo "advance start: $(adb shell dumpsys media_session | grep -m2 -E 'description=|state=PlaybackState' | tr '\n' ' ')" | tee -a "$OUT/summary.txt"
adb shell input keyevent KEYCODE_SLEEP; sleep 75
adb shell input keyevent KEYCODE_WAKEUP; sleep 2; adb shell wm dismiss-keyguard; sleep 2
echo "advance after: $(adb shell dumpsys media_session | grep -m2 -E 'description=|state=PlaybackState' | tr '\n' ' ')" | tee -a "$OUT/summary.txt"
adb shell cmd statusbar expand-notifications; sleep 3; shot "advance_notification"; adb shell cmd statusbar collapse
adb shell am start -n $PKG/.MainActivity >/dev/null; sleep 3

# Home-screen widgets via the test host
adb shell am start -W -n com.jihadtest.host/.MainActivity | tee -a "$OUT/summary.txt"
# if the system shows its bind dialog, tick "always allow" and press create
for k in $(seq 1 12); do
  sleep 3
  adb shell uiautomator dump /sdcard/d.xml >/dev/null 2>&1; adb pull /sdcard/d.xml /tmp/d.xml >/dev/null 2>&1
  grep -q 'com.jihadtest.host' /tmp/d.xml && ! grep -qiE 'android:id/button1|Create|Allow' /tmp/d.xml && break
  python3 - <<'PY' || break
import re,subprocess,sys
x=open('/tmp/d.xml',encoding='utf-8').read()
def tap(pat):
    m=re.search(r'<node[^>]*(?:'+pat+r')[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',x)
    if not m: return False
    a,b,c,d=map(int,m.groups()); subprocess.run(['timeout','60','adb','shell','input','tap',str((a+c)//2),str((b+d)//2)]); return True
if 'checkbox' in x and 'checked="false"' in x: tap(r'class="android.widget.CheckBox"[^>]*checked="false"')
ok=tap(r'resource-id="android:id/button1"') or tap(r'text="(?:Create|CREATE|Allow|ALLOW)"')
sys.exit(0 if ok else 1)
PY
done
sleep 15; shot widgets_1
for k in 2 3 4 5 6 7 8; do adb shell input swipe 540 1800 540 500 400; sleep 3; shot "widgets_$k"; done

# tap the first widget: Jihad should open
adb shell input swipe 540 600 540 1900 300; sleep 2
tap_text "PrayerWidget" >/dev/null
adb shell input tap 400 330; sleep 6; shot "widget_tap_opens_app"
echo "after widget tap: $(adb shell dumpsys activity activities | grep -m1 -E 'topResumedActivity|mResumedActivity')" | tee -a "$OUT/summary.txt"

# Notification widget (qa hook turns it on in builds that support it), one shot per style
adb shell am start -n $PKG/.MainActivity --es qa "pref:pbar_on=true" >/dev/null; sleep 6
for st in 0 1 2 3 4; do
  adb shell am start -n $PKG/.MainActivity --es qa "pref:pbar_style=$st" >/dev/null; sleep 5
  adb shell cmd statusbar expand-notifications; sleep 4; shot "notif_style_$st"; adb shell cmd statusbar collapse; sleep 1
done
adb shell am start -n $PKG/.MainActivity >/dev/null; sleep 4
adb shell cmd statusbar expand-notifications; sleep 4; shot notif_shade
adb shell cmd statusbar collapse
adb shell dumpsys notification --noredact > "$OUT/notification_dump.txt" 2>&1

# Illustrated guides last (heavy animation)
adb shell am start -n $PKG/.MainActivity --es qa "screen:GuidesHome" >/dev/null; sleep 6; shot "route_guides"; alive guides
tap_text "الوضوء" >/dev/null; sleep 6; shot "guide_wudu"; alive guide_open
tap_text "رسم متحرك" >/dev/null; sleep 6; shot "guide_wudu_anim"; alive guide_anim
adb shell input keyevent KEYCODE_BACK; sleep 2
tap_text "شاهدها" >/dev/null; sleep 12; shot "guide_cartoon"; alive guide_cartoon
adb shell input keyevent KEYCODE_BACK; sleep 2
adb logcat -d -v threadtime > "$OUT/logcat.txt"
{
  echo "== crashes / ANR"; grep -nE "FATAL EXCEPTION|ANR in|Process: $PKG|Can't load|Error inflating RemoteViews|exceeds maximum bitmap|RemoteViews.*Exception" "$OUT/logcat.txt" | head -80
  echo "== widget host"; grep -E "WHOST" "$OUT/logcat.txt"
  echo "== app warnings"; grep -E " [EW] " "$OUT/logcat.txt" | grep -iE "jihad|appwidget|RemoteViews" | head -120
} >> "$OUT/summary.txt"
echo DONE >> "$OUT/summary.txt"
