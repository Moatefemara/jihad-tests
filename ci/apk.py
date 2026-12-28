#!/usr/bin/env python3
"""make <base.apk> <new.apk> <patch>  |  apply <base.apk> <patch> <out.apk>
The new APK as ranges copied from the published one plus the bytes that differ. Checks both sums."""
import hashlib, json, sys, zipfile, zlib
def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()
def span(f, i):  # local header + data of an entry
    f.seek(i.header_offset); h = f.read(30); n = 30 + int.from_bytes(h[26:28], "little") + int.from_bytes(h[28:30], "little")
    return i.header_offset, n, i.compress_size
def make(base, new, out):
    zb, zn = zipfile.ZipFile(base), zipfile.ZipFile(new); fb, fn = open(base, "rb"), open(new, "rb"); old = {i.filename: i for i in zb.infolist()}
    ops, lit, pos = [], bytearray(), 0
    def literal(n):
        fn.seek(sum(o[-1] for o in ops)); d = fn.read(n); assert len(d) == n; lit.extend(d)
        if ops and ops[-1][0] == "L": ops[-1][1] += n
        else: ops.append(["L", n])
    for i in sorted(zn.infolist(), key=lambda i: i.header_offset):
        o, h, c = span(fn, i); literal(o + h - pos) if o + h > pos else None; pos = o + h
        j = old.get(i.filename)
        if j and c > 256 and j.CRC == i.CRC and j.compress_size == c and j.compress_type == i.compress_type:
            a, k, _ = span(fb, j); fb.seek(a + k); fn.seek(pos)
            if fb.read(c) == fn.read(c): ops.append(["C", a + k, c]); pos += c; continue
        literal(c); pos += c
    import os; literal(os.path.getsize(new) - pos)
    head = json.dumps({"base": sha(base), "new": sha(new), "ops": ops}).encode(); body = zlib.compress(bytes(lit), 6)
    with open(out, "wb") as f: f.write(len(head).to_bytes(4, "little") + head + body)
    print(len(ops), "ops,", len(lit), "new bytes")
def apply(base, patch, out):
    d = open(patch, "rb").read(); n = int.from_bytes(d[:4], "little"); m = json.loads(d[4:4 + n]); lit = zlib.decompress(d[4 + n:]); p = 0
    assert sha(base) == m["base"], "base differs"
    with open(base, "rb") as f, open(out, "wb") as w:
        for o in m["ops"]:
            if o[0] == "L": w.write(lit[p:p + o[1]]); p += o[1]
            else: f.seek(o[1]); w.write(f.read(o[2]))
    assert sha(out) == m["new"], "result differs"; print("APK", m["new"])
{"make": make, "apply": apply}[sys.argv[1]](*sys.argv[2:])
