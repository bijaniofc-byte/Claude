#!/usr/bin/env python3
"""Gera ../enderecos/ (coordenada por rua e número) a partir do CNEFE 2022 do IBGE, padronizado pelo Ipea.

  curl -L -o n.parquet https://github.com/ipeaGIT/padronizacao_cnefe/releases/download/v0.5.0/municipio_logradouro_numero_localidade.parquet
  pip install duckdb numpy && gcc -O2 -shared -fPIC -o afina.so afina.c -lm
  python3 enderecos.py n.parquet ../enderecos

Cada cidade é um bloco gzip; indice.json diz [arquivo, início, tamanho, unidade]. Bloco:
u32 ruas, u32 pontos, u32 bytes de nomes | nomes "RUA|BAIRRO" separados por \\n | varints: pontos por rua, números, lat, lon.
"""
import ctypes, gzip, json, os, re, struct, sys, unicodedata
from concurrent.futures import ProcessPoolExecutor
import duckdb, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
AQUI = os.path.dirname(os.path.abspath(__file__))
UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split()
FINO = {"RJ"}                       # estado com mais detalhe
PACOTE = 900_000                    # cidades pequenas dividem um arquivo até este tamanho

def varint(y):
    y = y.astype(np.uint32); b = np.zeros((len(y), 5), np.uint8); usa = np.zeros((len(y), 5), bool); r = y.copy()
    for i in range(5):
        usa[:, i] = True if i == 0 else r > 0
        b[:, i] = r & 127; r = r >> 7
    b[:, :4] |= (usa[:, 1:].astype(np.uint8) << 7)
    return b[usa].tobytes()
zig = lambda x: ((x << 1) ^ (x >> 31)).astype(np.uint32)
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode())

def estado(uf):
    eps, q = (8, 1) if uf in FINO else (20, 4)
    c = duckdb.connect(); c.sql("set threads=1"); c.sql("set memory_limit='3GB'")
    c.sql(f"""create table a as select municipio m, logradouro r, coalesce(localidade,'') l, numero::int n, round(median(lat)*1e5)::int la, round(median(lon)*1e5)::int lo
      from '{SRC}' where estado='{uf}' and numero between 1 and 99999 and desvio_metros<=150 group by all""")
    c.sql("create table g as select row_number() over (order by m,r,l)::int g, m,r,l from (select distinct m,r,l from a)")
    nomes = c.sql("select m,r,l from g order by g").fetchall()
    d = c.sql("select g.g g,a.n n,la,lo from a join g using(m,r,l) order by 1,2").fetchnumpy()
    g, n, la, lo = [np.ascontiguousarray(np.asarray(d[k]), dtype=np.int32) for k in ("g", "n", "la", "lo")]
    # tira o ponto isolado que pula mais de 250 m enquanto os vizinhos estão juntos
    for _ in range(2):
        k = np.cos(np.deg2rad(la[0]/1e5)); D = lambda i, j: np.hypot(la[i]-la[j], (lo[i]-lo[j])*k)*1.11
        i = np.arange(1, len(g)-1); mesmo = (g[i-1] == g[i]) & (g[i+1] == g[i])
        fora = np.zeros(len(g), bool); fora[i] = mesmo & (D(i, i-1) > 250) & (D(i, i+1) > 250) & (D(i-1, i+1) < 150)
        g, n, la, lo = [np.ascontiguousarray(x[~fora]) for x in (g, n, la, lo)]
    lib = ctypes.CDLL(os.path.join(AQUI, "afina.so")); P = ctypes.POINTER(ctypes.c_int); keep = np.zeros(len(g), np.uint8)
    lib.run(*[x.ctypes.data_as(P) for x in (g, n, la, lo)], ctypes.c_long(len(g)), ctypes.c_double(eps/1.11), keep.ctypes.data_as(ctypes.POINTER(ctypes.c_ubyte)))
    kk = keep == 1; g, n, la, lo = g[kk], n[kk], np.rint(la[kk]/q).astype(np.int32), np.rint(lo[kk]/q).astype(np.int32)
    cid = {}
    for i, (m, r, l) in enumerate(nomes): cid.setdefault(m, [i+1, i+1])[1] = i+1
    blocos = []
    for m, (a, z) in cid.items():
        s, e = np.searchsorted(g, a), np.searchsorted(g, z, "right")
        if s == e: continue
        cont = np.bincount(g[s:e]-a, minlength=z-a+1); N = n[s:e]; dn = np.diff(N, prepend=0); novo = np.diff(g[s:e], prepend=-1) != 0; dn[novo] = N[novo]
        txt = "\n".join(f"{r}|{l}" for _, r, l in nomes[a-1:z]).encode()
        corpo = struct.pack("<III", z-a+1, e-s, len(txt)) + txt + varint(cont) + varint(dn) + varint(zig(np.diff(la[s:e], prepend=0))) + varint(zig(np.diff(lo[s:e], prepend=0)))
        blocos.append((norm(m), gzip.compress(corpo, 9, mtime=0)))
    idx, arq, buf = {}, 0, b""
    def grava():
        nonlocal arq, buf
        if buf: open(f"{OUT}/{uf}{arq}.bin", "wb").write(buf); arq += 1; buf = b""
    for nome, b in sorted(blocos, key=lambda x: len(x[1])):
        if buf and len(buf)+len(b) > PACOTE: grava()
        idx[nome] = [arq, len(buf), len(b), q]; buf += b
    grava()
    return uf, idx, len(d["g"]), int(kk.sum())

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); tudo = {}
    with ProcessPoolExecutor(3) as ex:
        for uf, idx, a, b in ex.map(estado, UFS):
            tudo[uf] = idx; print(uf, len(idx), "cidades", a, "->", b, flush=True)
    json.dump(tudo, open(f"{OUT}/indice.json", "w"), separators=(",", ":"))
