/* Acha o ponto de um endereço (rua e número) na base de endereços do Censo 2022 (IBGE), sem sair da página.
   Os arquivos de enderecos/ são gerados por ferramentas/enderecos.py. */
const Enderecos = (()=>{
  const cid = {}; let indice = null;
  const limpa = s => String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
  const chave = s => limpa(s).toLowerCase().replace(/[^a-z0-9]/g,"");
  const TIPO = {R:"RUA",RUA:"RUA",AV:"AVENIDA",AVE:"AVENIDA",AVN:"AVENIDA",AVENIDA:"AVENIDA",TV:"TRAVESSA",TRAV:"TRAVESSA",TRV:"TRAVESSA",TRAVESSA:"TRAVESSA",PCA:"PRACA",PC:"PRACA",PRC:"PRACA",PRACA:"PRACA",EST:"ESTRADA",ESTR:"ESTRADA",ETR:"ESTRADA",ESTRADA:"ESTRADA",ROD:"RODOVIA",RODOVIA:"RODOVIA",AL:"ALAMEDA",ALAMEDA:"ALAMEDA",LG:"LARGO",LGO:"LARGO",LARGO:"LARGO",LAD:"LADEIRA",LADEIRA:"LADEIRA",BC:"BECO",BECO:"BECO",VL:"VILA",VILA:"VILA",VIA:"VIA",VIELA:"VIELA",CAMINHO:"CAMINHO",PRAIA:"PRAIA",QUADRA:"QUADRA",SERVIDAO:"SERVIDAO",PASSAGEM:"PASSAGEM",PASSARELA:"PASSARELA",BOULEVARD:"BOULEVARD",PARQUE:"PARQUE",CALCADAO:"CALCADAO"};
  const ABREV = {DR:"DOUTOR",DRA:"DOUTORA",PROF:"PROFESSOR",PROFA:"PROFESSORA",ALM:"ALMIRANTE",CEL:"CORONEL",GAL:"GENERAL",GEN:"GENERAL",CAP:"CAPITAO",MAL:"MARECHAL",MAJ:"MAJOR",TEN:"TENENTE",SGT:"SARGENTO",SEN:"SENADOR",DEP:"DEPUTADO",PRES:"PRESIDENTE",PE:"PADRE",FR:"FREI",STO:"SANTO",STA:"SANTA",S:"SAO",JORN:"JORNALISTA",ENG:"ENGENHEIRO",MIN:"MINISTRO",VER:"VEREADOR",GOV:"GOVERNADOR",DES:"DESEMBARGADOR",BRIG:"BRIGADEIRO",COM:"COMENDADOR",CMTE:"COMANDANTE",VISC:"VISCONDE",MARQ:"MARQUES",NSA:"NOSSA",SRA:"SENHORA",N:"NOSSA",HAB:"HABITACIONAL"};
  const TITULO = new Set("DOUTOR DOUTORA PROFESSOR PROFESSORA ALMIRANTE CORONEL GENERAL CAPITAO MARECHAL MAJOR TENENTE SARGENTO SENADOR DEPUTADO PRESIDENTE PADRE FREI JORNALISTA ENGENHEIRO MINISTRO VEREADOR GOVERNADOR DESEMBARGADOR BRIGADEIRO COMENDADOR COMANDANTE PREFEITO MAESTRO ATOR DOM DONA CONSELHEIRO EMBAIXADOR".split(" "));
  const LIGA = new Set(["DE","DA","DO","DAS","DOS","E","D"]);
  // ruas que mudaram de nome e ainda aparecem com o antigo
  const MUDOU = {"RJ|niteroi":{"MOREIRA CESAR":"RUA ATOR PAULO GUSTAVO"}};
  const partes = nome => { const w = limpa(nome).replace(/[^A-Z0-9 ]/g," ").trim().split(/\s+/).filter(Boolean); let tipo = "";
    if(w.length>1 && TIPO[w[0]]) tipo = TIPO[w.shift()];
    const t = w.map(x=>ABREV[x]||x).filter(x=>!LIGA.has(x)), n = t.filter(x=>!TITULO.has(x)); return {tipo, cheio:t.join(" "), nucleo:(n.length?n:t)}; };
  // o Z e o S, o I e o Y e as letras dobradas variam muito em nome de rua
  const som = s => s.replace(/PH/g,"F").replace(/Y/g,"I").replace(/Z/g,"S").replace(/W/g,"V").replace(/TH/g,"T").replace(/K/g,"C").replace(/(.)\1/g,"$1");

  async function indiceDe(){ return indice || (indice = fetch("enderecos/indice.json").then(r=>{ if(!r.ok) throw new Error("índice "+r.status); return r.json(); }).catch(e=>{ indice = null; throw e; })); }
  function abre(buf, q){
    const v = new DataView(buf.buffer,buf.byteOffset,buf.byteLength), nr = v.getUint32(0,true), np = v.getUint32(4,true), nt = v.getUint32(8,true);
    const nomes = new TextDecoder().decode(buf.subarray(12,12+nt)).split("\n"); let i = 12+nt;
    const ler = () => { let r=0, s=0, b; do{ b = buf[i++]; r += (b&127)*2**s; s += 7; }while(b&128); return r; }, sinal = x => x%2 ? -(x+1)/2 : x/2;
    const cont = Array.from({length:nr}, ler), num = new Int32Array(np), la = new Float64Array(np), lo = new Float64Array(np);
    let p = 0; cont.forEach(c=>{ let n = 0; for(let k=0;k<c;k++) num[p++] = n += ler(); });
    let a = 0; for(let k=0;k<np;k++) la[k] = (a += sinal(ler()))*q/1e5;
    a = 0; for(let k=0;k<np;k++) lo[k] = (a += sinal(ler()))*q/1e5;
    const porPalavra = new Map(), ruas = []; let ini = 0;
    nomes.forEach((s,j)=>{ const [r,l] = s.split("|"), x = {...partes(r), nome:r, bairro:chave(l), a:ini, z:ini += cont[j]}; if(x.a===x.z) return; ruas.push(x);
      x.sons = x.nucleo.map(som); x.sons.forEach(w=>{ if(!porPalavra.has(w)) porPalavra.set(w,[]); porPalavra.get(w).push(x); }); });
    return {num, la, lo, porPalavra, ruas};
  }
  // carrega só a cidade pedida; devolve true quando acabou de chegar
  async function carrega(uf, cidade){
    const k = uf+"|"+chave(cidade); if(k in cid) return false; cid[k] = null;
    try{
      const f = (await indiceDe())[uf]?.[chave(cidade)]; if(!f) return false;
      const r = await fetch("enderecos/"+uf+f[0]+".bin"); if(!r.ok) throw new Error("endereços "+r.status);
      const bloco = (await r.arrayBuffer()).slice(f[1],f[1]+f[2]);
      cid[k] = abre(new Uint8Array(await new Response(new Blob([bloco]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), f[3]);
      return true;
    }catch(e){ delete cid[k]; throw e; }
  }
  // "R. Dr. Nilo Peçanha, 76, Ingá" -> {rua, num}
  function le(txt){
    const p = limpa(txt).replace(/\([^)]*\)/g," ").replace(/\bCEP\b.*$|\b\d{5}-?\d{3}\b/g," ").replace(/N[Oº°]\.?\s*(?=\d)/g," ").split(/[,;\u2013\u2014]|\s-\s|\s-|-\s/).map(s=>s.trim()).filter(Boolean);
    const i = p.findIndex(s=>{ const w = s.replace(/\./g," ").split(/\s+/); return w.length>1 && TIPO[w[0]]; }); if(i<0) return null;
    let rua = p[i].replace(/\./g," "), num = null, m;
    if((m = /^(\d{1,5})\s*[A-Z]?(?=$|\s|\/)/.exec(p[i+1]||""))) num = +m[1];
    else if((m = /^(.*[A-Z]{3,}.*?)\s+(\d{1,5})\s*[A-Z]?$/.exec(rua)) && !/^\S+$/.test(m[1])){ rua = m[1]; num = +m[2]; }
    return {rua, num};
  }
  const metros = (a,b) => Math.hypot(a.lat-b.lat,(a.lon-b.lon)*Math.cos(a.lat*Math.PI/180))*111195;
  // devolve {lat, lon, nivel:"numero"|"rua", rua} ou null
  function acha(uf, cidade, endereco, bairro){
    const c = cid[uf+"|"+chave(cidade)], e = c && le(endereco); if(!e) return null;
    let q = partes(e.rua); const troca = Object.entries(MUDOU[uf+"|"+chave(cidade)]||{}).find(([v])=>q.nucleo.join(" ").includes(v)); if(troca) q = partes(troca[1]);
    const sons = q.nucleo.map(som), cand = new Map();
    sons.forEach(w=>(c.porPalavra.get(w)||[]).forEach(x=>cand.set(x,(cand.get(x)||0)+1)));
    const txt = chave(endereco)+chave(bairro); let melhor = 0, l = [];
    cand.forEach((n,x)=>{ const uni = new Set([...sons,...x.sons]).size, j = n/uni; if(j<.6) return;
      const s = j*10+(q.tipo===x.tipo?2:0)+(q.cheio===x.cheio?1:0); if(s>melhor+1e-9){ melhor = s; l = [x]; } else if(Math.abs(s-melhor)<1e-9) l.push(x); });
    if(!l.length) return null;
    const noB = l.filter(x=>x.bairro && txt.includes(x.bairro)), pt = i => ({lat:c.la[i], lon:c.lo[i]}), rua = l[0].nome;
    const tenta = l => { let r = null; l.forEach(x=>{ for(let i=x.a;i<x.z && (!r||r.d>0);i++){
        if(c.num[i]===e.num) r = {...pt(i), d:0};
        else if(i+1<x.z && c.num[i]<e.num && c.num[i+1]>e.num){ const A = pt(i), B = pt(i+1), t = (e.num-c.num[i])/(c.num[i+1]-c.num[i]), d = metros(A,B);
          if(d<=250 && (!r||d<r.d)) r = {lat:A.lat+(B.lat-A.lat)*t, lon:A.lon+(B.lon-A.lon)*t, d:d||.01}; } } }); return r; };
    if(e.num){ const r = (noB.length && tenta(noB)) || tenta(l); if(r) return {lat:r.lat, lon:r.lon, nivel:"numero", rua}; }
    // sem o número na base: o ponto da rua com número mais perto, ou o meio da rua
    const base = noB.length?noB:l; let b = null, x0 = base.reduce((a,x)=>x.z-x.a>a.z-a.a?x:a);
    if(e.num) base.forEach(x=>{ for(let i=x.a;i<x.z;i++){ const d = Math.abs(c.num[i]-e.num); if(!b||d<b.d) b = {...pt(i), d}; } }); else b = pt((x0.a+x0.z)>>1);
    return {lat:b.lat, lon:b.lon, nivel:"rua", rua};
  }
  // caixa da cidade, sem os pontos extremos
  function limites(uf, cidade){ const c = cid[uf+"|"+chave(cidade)]; if(!c) return null; if(c.cx) return c.cx;
    const f = a => { const o = a.slice().sort(), n = o.length; return [o[Math.floor(n*.003)]-.02, o[Math.min(n-1,Math.ceil(n*.997))]+.02]; }; return c.cx = {lat:f(c.la), lon:f(c.lo)}; }
  // ruas que passam pelo retângulo, como linhas de casa em casa: [{nome, l:[[lat,lon],...]}]
  function ruasEm(uf, cidade, s, o, n, l){ const c = cid[uf+"|"+chave(cidade)]; if(!c) return []; const sai = [];
    c.ruas.forEach(x=>{ if(!x.cx){ const b = x.cx = [90,180,-90,-180]; for(let i=x.a;i<x.z;i++){ b[0]=Math.min(b[0],c.la[i]); b[1]=Math.min(b[1],c.lo[i]); b[2]=Math.max(b[2],c.la[i]); b[3]=Math.max(b[3],c.lo[i]); } }
      if(x.cx[0]>n || x.cx[2]<s || x.cx[1]>l || x.cx[3]<o) return;
      let t = []; const fecha = () => { if(t.length>1) sai.push({nome:x.nome, l:t}); t = []; };
      let pulou = 0;
      for(let i=x.a;i<x.z;i++){ const p = [c.la[i],c.lo[i]], u = t[t.length-1], v = t[t.length-2]; if(u && metros({lat:u[0],lon:u[1]},{lat:p[0],lon:p[1]})>180) fecha();
        else if(v){ const a = [u[0]-v[0],u[1]-v[1]], b = [p[0]-u[0],p[1]-u[1]], cos = (a[0]*b[0]+a[1]*b[1])/((Math.hypot(...a)*Math.hypot(...b))||1); if(cos<.3){ if(++pulou<4) continue; fecha(); } }   // volta para trás: casa fora de ordem
        pulou = 0; t.push(p); } fecha(); });
    return sai; }
  return {carrega, acha, le, metros, limites, ruasEm};
})();
