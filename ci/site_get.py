#!/usr/bin/env python3
"""list <web folder> <live copy folder> : writes site/files.txt and site/changes/   |   get <out folder> : rebuilds the site"""
import concurrent.futures as cf, hashlib, os, shutil, sys, time, urllib.parse, urllib.request
BASE = "https://jihad-app-dbi.pages.dev/"; HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")
sha = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()
def files(r): return sorted(os.path.relpath(os.path.join(d, f), r) for d, _, fs in os.walk(r) for f in fs)
def make(web, live):
    shutil.rmtree(HERE + "/changes", True); n = 0; out = []
    for f in files(web):
        a, b = os.path.join(web, f), os.path.join(live, f); s = sha(a)
        if f == "shots/shots.json": continue  # build input, not served
        same = f != "_headers" and os.path.exists(b) and sha(b) == s
        if not same: t = os.path.join(HERE, "changes", f); os.makedirs(os.path.dirname(t), exist_ok=True); shutil.copyfile(a, t); n += 1
        out.append(s + "  " + f)
    open(HERE + "/files.txt", "w", encoding="utf-8").write("\n".join(out) + "\n"); print(len(out), "files,", n, "changed")
def get(out):
    L = [l.rstrip("\n").split("  ", 1) for l in open(HERE + "/files.txt", encoding="utf-8")]; bad = []
    def one(x):
        s, f = x; t = os.path.join(out, f); os.makedirs(os.path.dirname(t), exist_ok=True); c = os.path.join(HERE, "changes", f)
        if os.path.exists(c): shutil.copyfile(c, t)
        else:
            u = BASE + ("" if f == "index.html" else urllib.parse.quote(f))
            for k in range(5):
                try:
                    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 site-test", "Accept-Encoding": "identity"}), timeout=60) as r, open(t, "wb") as w: shutil.copyfileobj(r, w)
                    if sha(t) == s: break
                except Exception: pass
                time.sleep(1 + 2 * k)
        if not os.path.exists(t) or sha(t) != s: bad.append(f)
    with cf.ThreadPoolExecutor(16) as ex: list(ex.map(one, L))
    print(len(L), "files,", len(bad), "bad", bad[:10]); sys.exit(1 if bad else 0)
{"list": make, "get": get}[sys.argv[1]](*sys.argv[2:])
