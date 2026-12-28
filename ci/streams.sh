#!/usr/bin/env bash
# Stream health: listed candidates + every mp3quran radio + official YouTube channels. Output in results/.
mkdir -p results
check() {
  name="$1"; url="$2"
  r=$(curl -sL -m 12 -r 0-49151 -A "Mozilla/5.0 (Linux; Android 14)" -o /tmp/s.$$ -w "%{http_code}|%{content_type}|%{size_download}|%{url_effective}" "$url" 2>/dev/null)
  head=$(head -c 7 /tmp/s.$$ 2>/dev/null | tr -dc '[:print:]'); rm -f /tmp/s.$$
  echo "$name|$url|$r|$head"
}
export -f check
: > results/streams.txt
while IFS='|' read -r n u; do [ -n "$u" ] && check "$n" "$u" >> results/streams.txt; done < ci/streams.txt
curl -sL -m 30 "https://mp3quran.net/api/v3/radios?language=ar" -o results/mp3quran_radios.json || true
python3 - <<'PY' > /tmp/mq.txt
import json
try:
    d=json.load(open('results/mp3quran_radios.json'))
    for r in d.get('radios',[]): print((r.get('name','').strip()+'|'+r.get('url','')).replace('\n',' '))
except Exception as e: pass
PY
wc -l /tmp/mq.txt
: > results/mp3quran_health.txt
tr '\n' '\0' < /tmp/mq.txt | xargs -0 -P 16 -I{} bash -c 'l="{}"; check "${l%%|*}" "${l#*|}"' >> results/mp3quran_health.txt
for h in SaudiQuranTv SaudiSunnahTv; do
  id=$(curl -sL -m 20 -A "Mozilla/5.0" "https://www.youtube.com/@$h" | grep -o '"channelId":"UC[^"]*"' | head -1)
  echo "$h $id" >> results/youtube.txt
done
cat results/streams.txt results/youtube.txt; grep -c '|200|audio\||206|audio' results/mp3quran_health.txt || true
for id in 8s5u5tpdtwzuv 0tpy1h0kxtzuv 7csmg90fuqruv; do
  echo "== radiojar $id" >> results/meta.txt
  curl -sL -m 15 "https://www.radiojar.com/api/stations/$id" >> results/meta.txt; echo >> results/meta.txt
  curl -sL -m 15 "https://www.radiojar.com/api/stations/$id/now_playing/" >> results/meta.txt; echo >> results/meta.txt
done
for u in https://win.holol.com/live/quran/playlist.m3u8 https://win.holol.com/live/sunnah/playlist.m3u8; do
  echo "== $u" >> results/meta.txt; curl -sL -m 15 "$u" >> results/meta.txt
  sub=$(curl -sL -m 15 "$u" | grep -v '^#' | head -1); base=${u%/*}
  echo "-- $sub" >> results/meta.txt; curl -sL -m 15 "$base/$sub" | head -12 >> results/meta.txt
done
grep -v '|200|audio' results/mp3quran_health.txt >> results/meta.txt
