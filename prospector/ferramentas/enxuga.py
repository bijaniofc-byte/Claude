#!/usr/bin/env python3
"""Tira o Facebook das lojas que já têm telefone, Instagram ou site, para caber no limite de 256 MB: python3 enxuga.py ../lojas [UF ...]"""
import gzip, json, os, sys
from concurrent.futures import ProcessPoolExecutor
D = sys.argv[1]; PACOTE = 1_600_000
def uf(u):
    J = json.load(open(f"{D}/{u}.json")); cache = {}; bl = []; antes = 0
    for k, c in J.items():
        for ch, (a, i, t, q) in c.items():
            if a not in cache: cache[a] = open(f"{D}/{u}{a}.bin", "rb").read()
            col = [x.split("\n") for x in gzip.decompress(cache[a][i:i+t]).decode().split("\x01")]; antes += t
            col[5] = ["" if col[2][n] or col[4][n] or col[6][n] else f for n, f in enumerate(col[5])]
            bl.append((k, ch, q, gzip.compress("\x01".join("\n".join(x) for x in col).encode(), 9, mtime=0)))
    bl.sort(key=lambda b: (len(b[3]) > 150_000, b[0], b[1])); idx = {}; arq = n = 0; buf = []; sai = []
    for k, ch, q, b in bl:
        if n and n + len(b) > PACOTE: sai.append(b"".join(buf)); arq += 1; buf = []; n = 0
        idx.setdefault(k, {})[ch] = [arq, n, len(b), q]; buf.append(b); n += len(b)
    sai.append(b"".join(buf))
    for a in cache: os.remove(f"{D}/{u}{a}.bin")
    for a, b in enumerate(sai): open(f"{D}/{u}{a}.bin", "wb").write(b)
    json.dump(idx, open(f"{D}/{u}.json", "w"), separators=(",", ":")); return u, antes, sum(map(len, sai)), len(sai)
if __name__ == "__main__":
    U = sys.argv[2:] or sorted({f[:2] for f in os.listdir(D) if f.endswith(".json") and f != "indice.json"})
    with ProcessPoolExecutor(3) as ex: R = list(ex.map(uf, U))
    print(R); print(sum(r[1] for r in R)/2**20, "->", sum(r[2] for r in R)/2**20, "MiB")
