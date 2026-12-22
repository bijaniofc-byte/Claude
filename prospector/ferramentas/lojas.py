#!/usr/bin/env python3
"""Gera ../lojas/ a partir da Overture Maps (places, só Brasil): python3 lojas.py p.parquet ../lojas [UF ...]
p.parquet tem nome, cat, ende, loc, reg, cep, tel, websites, socials, conf, st, lon, lat. Rode enderecos.py antes.
lojas/UF.json: {cidade: {g<grupo> ou r<ramo>: [arquivo, início, tamanho, lojas]}}. Bloco gzip: colunas separadas por \\x01, linhas por \\n:
nome, endereço, telefone, whatsapp ("=" igual ao telefone), instagram, facebook, site, ramos, lat e lon (diferenças x1e5), nível."""
import difflib, gzip, json, os, re, subprocess, sys, unicodedata
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
import duckdb
from ramos import R
SRC, OUT = sys.argv[1], sys.argv[2]; AQUI = os.path.dirname(os.path.abspath(__file__))
UFS = sys.argv[3:] or "SP RJ MG RS PR SC BA CE GO PE PA ES MT MS DF RN PB MA AM PI AL RO SE TO AP AC RR".split()
CONF, PACOTE, GRANDE = .35, 1_600_000, 900
app = open(AQUI+"/../app.js").read(); GRUPOS = json.loads(re.search(r"const GROUPS = (\[.*?\n\]);", app, re.S)[1]); CATS = [c for g in GRUPOS for c in g[1]]
GDE = {CATS.index(c): i for i, g in enumerate(GRUPOS) for c in g[1]}
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", (s or "").lower()).encode("ascii", "ignore").decode())
NOT_OWN = re.compile(re.search(r"const NOT_OWN = /(.*)/i;", app)[1].replace("\\/", "/") + r"|(^|\.)(bit\.ly|bio\.site|beacons\.ai|whats\.link|wa\.link|linktree\.com|tinyurl\.com|abre\.ai|encurtador\.com\.br|cutt\.ly|l\.instagram\.com|fb\.me|taplink\.(cc|at)|contate\.me|google\.[a-z.]+|g\.page|goo\.gl|yahoo\.com|hotmail\.com|gmail\.com|issuu\.com|flickr\.com|vakinha\.com\.br)$", re.I)
sq = lambda s: s.replace("'", "''")
def sem_olhar(n):
    """O DuckDB não aceita (?!...): devolve o padrão sem ele e o padrão do que excluir."""
    sai, i = "", 0
    while (j := n.find("(?!", i)) >= 0:
        f, z = 1, j + 3
        while f: f += {"(": 1, ")": -1}.get(n[z], 0); z += 1
        sai += n[i:j]; i = z
    alt, f, at = [], 0, ""       # exclui só a alternativa que tinha o (?!
    for ch in n:
        f += {"(": 1, ")": -1}.get(ch, 0)
        if ch == "|" and not f: alt.append(at); at = ""
        else: at += ch
    return sai + n[i:], "|".join(a.replace("(?!", "(") for a in alt + [at] if "(?!" in a)
def regra(i, c):
    a, n, e = R[c]; L = lambda t: "cat in (" + ",".join(f"'{x}'" for x in t.split()) + ")"; q = []
    if a: q.append(L(a))
    if n:
        sim, nao = sem_olhar(n); m = f"regexp_matches(nn,'{sq(sim)}')" + (f" and not regexp_matches(nn,'{sq(nao)}')" if nao else "")
        q.append(f"({m}" + (f" and ({L(e)} or cat is null)" if e else "") + ")")
    return f"case when {' or '.join(q)} then {i} end"
def limpa(s, m): return re.sub(r"\s+", " ", (s or "").replace("\x01", " ")).strip()[:m]
def contato(web, soc, tel):
    ig = fb = site = wa = ""
    for u in (web or []) + (soc or []):
        m = re.match(r"\s*(?:https?:)?/*(?:www\.|m\.)?([^/?#\s:]+)([^?#\s]*)([^#\s]*)", u or "", re.I)
        if not m: continue
        h, p, q = m[1].lower(), m[2], m[3]
        if h.endswith("instagram.com") and h != "l.instagram.com":
            x = p.strip("/").split("/")[0].lower().lstrip("@")
            if not ig and re.fullmatch(r"[a-z0-9._]{2,30}", x) and x not in ("p", "reel", "reels", "explore", "stories", "accounts", "tv"): ig = x
        elif h in ("wa.me", "api.whatsapp.com", "web.whatsapp.com"):
            d = re.search(r"(?:^/|phone=)\+?(55\d{10,11})(?!\d)", p + q); wa = wa or (d[1][2:] if d else "")
        elif h.endswith("facebook.com"): fb = fb or p.strip("/")[:60]
        elif not site and re.fullmatch(r"[a-z0-9.-]+\.[a-z]{2,}", h) and not NOT_OWN.search(h): site = (h + p.rstrip("/"))[:90]
    d = re.sub(r"\D", "", tel or ""); d = d[2:] if d.startswith("55") and len(d) >= 12 else d
    if not re.fullmatch(r"[1-9][1-9](9\d{8}|[2-5]\d{7})", d): d = ""
    if not re.fullmatch(r"[1-9][1-9]\d{8,9}", wa): wa = ""
    if wa and not d: d = wa
    return d, ("=" if wa and wa == d else wa), ig, fb, site

def estado(uf):
    topo = json.load(open(f"{AQUI}/../mapa/{uf}.json")); cid = {}
    for o in topo["objects"].values():
        for g in o["geometries"]: cid[norm(g["properties"]["name"])] = g["properties"]["name"]
    c = duckdb.connect(); c.sql("set threads=1"); c.sql("set memory_limit='3GB'")
    linhas = c.sql(f"""with a as (select *, regexp_replace(lower(strip_accents(nome)),'\\s+',' ','g') nn from '{SRC}' where reg in ('{uf}','BR-{uf}') and conf>={CONF} and coalesce(st,'open')='open' and nome is not null),
      b as (select *, list_filter([{','.join(regra(i,c) for i,c in enumerate(CATS))}], lambda x: x is not null) rs from a) select nome,ende,loc,tel,websites,socials,lat,lon,conf,rs from b where len(rs)>0""").fetchall()
    # nome antigo, com a sigla do estado ou escrito um pouco diferente
    outro = {"balneariorincao": "icara", "pescariabrava": "laguna", "mojuidoscampos": "santarem", "pintobandeira": "bentogoncalves", "paraisodasaguas": "costarica", "nazaria": "teresina",   # municípios novos, que o mapa ainda mostra dentro do antigo
             "buzios": "armacaodosbuzios", "saoluisdomaranhao": "saoluis"}; memo = {}
    def acha_cidade(loc):
        if loc in memo: return memo[loc]
        k = norm(re.sub(rf"[\s,/-]+{uf}$", "", loc or "", flags=re.I)); k = outro.get(k, k)
        if k not in cid: k = next(iter(cid)) if uf == "DF" else next(iter(difflib.get_close_matches(k, cid, 1, .88) if len(k) > 6 else []), None)
        memo[loc] = k; return k
    porc = {}; onde = {}; sem = Counter(); novos = {'balneariorincao','pescariabrava','mojuidoscampos','pintobandeira','paraisodasaguas','nazaria'}
    for nome, ende, loc, tel, web, soc, lat, lon, conf, rs in linhas:
        k = acha_cidade(loc)
        if k not in cid: sem[loc] += 1; continue
        onde.setdefault(k, []).append(loc if norm(loc) in novos else cid[k])
        porc.setdefault(k, []).append([limpa(nome, 90), limpa(ende, 110), *contato(web, soc, tel), rs, lat, lon, conf])
    ent = []; ordem = sorted(porc)
    for k in ordem:
        for x, nome in zip(porc[k], onde[k]): ent.append(f"{nome}\t{x[1]}\t\t{x[8]:.5f}\t{x[9]:.5f}")
    r = subprocess.run(["node", AQUI+"/pontos.js", uf], input="\n".join(ent), capture_output=True, text=True, check=True).stdout.split("\n"); i = 0
    blocos = []; tot = niv = com = 0
    for k in ordem:
        L = porc[k]
        for x in L: a, b, n = r[i].split("\t"); i += 1; x[8], x[9] = round(float(a)*1e5), round(float(b)*1e5); x.append(int(n))
        # muitas lojas num ponto só, sem número no endereço: é o centro da cidade, não a loja
        cont = Counter((x[8], x[9]) for x in L)
        vis = {}; fica = []
        for x in sorted(L, key=lambda x: (-bool(x[2]), -x[10])):
            if x[11] == 0 and cont[(x[8], x[9])] > 15: x[8] = x[9] = 0; x[11] = 9
            n = norm(x[0]); d = False
            for y in vis.get(n, []):
                if (x[2] and x[2] == y[2]) or x[11] == 9 or (abs(x[8]-y[8]) < 250 and abs(x[9]-y[9]) < 250): d = True; y[4] = y[4] or x[4]; y[6] = y[6] or x[6]; y[7] = sorted(set(y[7]) | set(x[7])); break
            if not d: vis.setdefault(n, []).append(x); fica.append(x)
        fica.sort(key=lambda x: norm(re.sub(r"\d.*", "", x[1])) + x[1]); tot += len(fica); niv += sum(x[11] == 1 for x in fica); com += sum(bool(x[4]) for x in fica)
        def bloco(ch, V):
            pa = po = 0; la = []; lo = []
            for x in V: la.append(str(x[8]-pa)); lo.append(str(x[9]-po)); pa, po = x[8], x[9]
            cols = [[x[j] for x in V] for j in range(7)] + [[",".join(map(str, x[7])) for x in V], la, lo, [str(x[11]) for x in V]]
            blocos.append((k, ch, len(V), gzip.compress("\x01".join("\n".join(q) for q in cols).encode(), 9, mtime=0)))
        for g in range(len(GRUPOS)):
            V = [x for x in fica if any(GDE[y] == g for y in x[7])]
            if not V: continue
            if len(V) <= GRANDE*4: bloco(f"g{g}", V)
            else:
                for y in [y for y in GDE if GDE[y] == g]:
                    W = [x for x in V if y in x[7]]
                    if W: bloco(f"r{y}", W)
    idx, arq, buf = {}, 0, []; n = 0
    def grava():
        nonlocal arq, buf, n
        if buf: open(f"{OUT}/{uf}{arq}.bin", "wb").write(b"".join(buf)); arq += 1; buf, n = [], 0
    blocos.sort(key=lambda b: (len(b[3]) > 150_000, b[0], b[1]))
    for k, ch, q, b in blocos:
        if n and n + len(b) > PACOTE: grava()
        idx.setdefault(k, {})[ch] = [arq, n, len(b), q]; buf.append(b); n += len(b)
    grava(); json.dump(idx, open(f"{OUT}/{uf}.json", "w"), separators=(",", ":"))
    return uf, tot, niv, com, sum(len(b[3]) for b in blocos), sum(sem.values()), sem.most_common(4)
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); json.dump({"ramos": CATS, "grupo": [GDE[i] for i in range(len(CATS))]}, open(f"{OUT}/indice.json", "w"), ensure_ascii=False)
    with ProcessPoolExecutor(3) as ex:
        for uf, t, n, g, b, s, m in ex.map(estado, UFS): print(uf, t, "lojas", round(n/t*100), "% no número", g, "com Instagram", round(b/1e6, 1), "MB; sem cidade", s, m, flush=True)
