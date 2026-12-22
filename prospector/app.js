"use strict";
const GROUPS = [
  ["Artes marciais e luta",["Academias de boxe","Muay thai","Jiu-jitsu","Judô","Karatê","Taekwondo","Capoeira","MMA","Krav maga","Kung fu","Escolas de lutas (várias modalidades)","Boxe e kickboxing","Aikido","Wrestling e luta olímpica"]],
  ["Esporte e fitness",["Academias de musculação","Crossfit e funcional","Pilates","Yoga","Natação","Escolinhas de futebol","Quadras e arenas","Beach tennis e tênis","Escolas de dança","Ginástica e treinamento personalizado","Skate e patinação","Escalada","Ciclismo e lojas de bike","Pesca e esportes ao ar livre"]],
  ["Alimentação",["Restaurantes","Lanchonetes","Pizzarias","Hamburguerias","Padarias","Confeitarias e doces","Cafeterias","Açaí e sorveterias","Churrascarias","Restaurantes japoneses","Marmitarias","Bares e botecos","Açougues","Hortifrutis","Mercados e mercearias","Adegas e distribuidoras de bebidas","Docerias e bolos por encomenda"]],
  ["Beleza e bem-estar",["Salões de beleza","Barbearias","Esmalterias e manicure","Estética e depilação","Design de sobrancelhas","Clínicas de estética","Massagem e spa","Estúdios de tatuagem e piercing","Perfumarias e cosméticos","Studios de maquiagem","Salões afro e cacheados"]],
  ["Saúde",["Dentistas","Clínicas médicas","Psicólogos e terapeutas","Fisioterapia","Nutricionistas","Farmácias","Laboratórios de exames","Óticas","Clínicas veterinárias","Pet shops","Banho e tosa","Fonoaudiologia","Acupuntura e quiropraxia","Clínicas de reabilitação"]],
  ["Casa e serviços",["Eletricistas","Encanadores","Chaveiros","Marcenarias e móveis planejados","Marmorarias","Vidraçarias","Serralherias","Pintores","Dedetização","Lavanderias","Limpeza e diaristas","Jardinagem e paisagismo","Piscinas","Ar-condicionado","Mudanças e fretes","Construtoras e reformas","Materiais de construção","Gesso e forro","Energia solar","Decoração e interiores"]],
  ["Automotivo",["Oficinas mecânicas","Auto elétrica","Funilaria e pintura","Lava-rápido e estética automotiva","Borracharias","Auto peças","Revendas de carros","Oficinas de motos","Autoescolas","Guinchos","Som e acessórios automotivos"]],
  ["Comércio",["Lojas de roupa","Calçados","Moda infantil","Moda fitness","Joalherias e semijoias","Floriculturas","Papelarias","Livrarias","Brinquedos","Celulares e eletrônicos","Assistência técnica","Informática","Lojas de móveis","Colchões","Presentes e utilidades","Artigos esportivos","Agropecuárias","Artigos para festas","Lojas de tintas","Óticas e relojoarias"]],
  ["Profissionais e empresas",["Advogados","Contadores","Imobiliárias","Corretores de seguros","Despachantes","Arquitetos","Engenheiros","Fotógrafos e filmagem","Gráficas","Agências de marketing","Consultorias","Escritórios de cobrança e crédito"]],
  ["Educação e crianças",["Escolas de idiomas","Escolas particulares","Creches e berçários","Reforço escolar","Cursos profissionalizantes","Escolas de música","Buffets infantis","Escolas de informática","Escolas de culinária"]],
  ["Eventos e turismo",["Buffets e eventos","Salões de festa","DJs e som","Decoração de festas","Cerimonial e casamentos","Pousadas","Hotéis","Agências de viagem","Chácaras e espaços para eventos","Aluguel de brinquedos e equipamentos"]],
  ["Comunidade",["Igrejas","Associações e ONGs","Cooperativas","Sindicatos","Clubes e sociedades"]]
];
const CATS = GROUPS.flatMap(g=>g[1]);
const POP = ["Academias de boxe","Muay thai","Jiu-jitsu","Restaurantes","Barbearias","Salões de beleza","Clínicas veterinárias","Oficinas mecânicas","Dentistas"];
const STATUS = {novo:"Novo",contatado:"Contato feito",followup:"Retomar",respondeu:"Respondeu",proposta:"Proposta",fechado:"Fechado",descartado:"Perdido",bloqueado:"Não contatar"};
const L_ = window.L;   // Leaflet
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const httpsOnly = u => /^https?:\/\//i.test(u||"") ? u : "";

const store = {
  get(k,d){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(e){ return d; } },
  set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } }
};
let saved = store.get("pf_saved", {});
let ui = Object.assign({cat:CATS[0], uf:"RJ", city:"", bairro:"", q:"", grupo:"", fSt:"", camp:"", aba:"sem"}, store.get("pf_ui", {}));
{ const m = /^(.*?)[\s,\-\/]+([A-Z]{2})$/.exec(ui.city); if(m){ ui.city = m[1]; ui.uf = m[2]; } }   // formato antigo: "Campinas, SP"
if(!ui.so){ ui.so = 1; ui.fora = ["sc","duv","pag","tem"]; }   // o mapa começa só com quem interessa; as cores ligam o resto
let camps = store.get("pf_camps", []);
const CLIENT_URL = "https://claude.ai/artifact/887jdCgo8r3nm3MxUY154z";
let me = store.get("pf_me", "(21) 97571-9823");
let checking = null, runId = 0, job = null, results = [], view = "painel", errMsg = "", sample = null, webOK = true;

const digits = s => String(s||"").replace(/\D/g,"").replace(/^0+/,"");
const full55 = d => d ? (d.startsWith("55") && d.length>=12 ? d : "55"+d) : "";
const isMobile = d => { d = d.replace(/^55/,""); return d.length===11 && d[2]==="9"; };
// Só vale número com formato brasileiro válido (DDD + 8 ou 9 dígitos)
function validBR(raw){
  let d = digits(raw); if(d.startsWith("55") && d.length>=12) d = d.slice(2);
  if(!/^[1-9][1-9]/.test(d)) return "";
  if(d.length===11 && d[2]==="9") return d;          // celular
  if(d.length===10 && /[2-5]/.test(d[2])) return d;  // fixo
  return "";
}
// Só mostra contato que veio com fonte; WhatsApp apenas se a fonte trouxe o número como WhatsApp
function cleanContact(b){
  const src = httpsOnly(String(b.fonteContato||""));
  const tel = src ? validBR(b.telefone) : "", wa = src ? validBR(b.whatsapp) : "";
  return {telefone: tel?fmtBR("55"+tel):"", whatsapp: wa?"55"+wa:"", fonteContato: (tel||wa)?src:""};
}
function waOf(b){ const w=validBR(b.whatsapp); return w ? {n:"55"+w, sure:true} : null; }
const waUrl = (b,msg) => { const w=waOf(b); return w ? "https://wa.me/"+w.n+(msg?"?text="+encodeURIComponent(msg):"") : ""; };
const telUrl = b => { const d=digits(b.telefone||b.whatsapp); return d ? "tel:+"+full55(d) : ""; };
const fmtBR = n => { const l=n.replace(/^55/,""); return l.length===11 ? `(${l.slice(0,2)}) ${l.slice(2,7)}-${l.slice(7)}` : l.length===10 ? `(${l.slice(0,2)}) ${l.slice(2,6)}-${l.slice(6)}` : "+"+n; };
// Redes sociais: aceita @usuario ou link e só mantém endereço do domínio certo
const NETS = [
  {k:"instagram", n:"Instagram", host:/(^|\.)instagram\.com$/, base:"https://www.instagram.com/", handle:/^[A-Za-z0-9._]{2,30}$/},
  {k:"facebook",  n:"Facebook",  host:/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, base:"https://www.facebook.com/", handle:/^[A-Za-z0-9.\-]{3,60}$/},
  {k:"tiktok",    n:"TikTok",    host:/(^|\.)tiktok\.com$/, base:"https://www.tiktok.com/@", handle:/^[A-Za-z0-9._]{2,30}$/},
  {k:"youtube",   n:"YouTube",   host:/(^|\.)(youtube\.com|youtu\.be)$/, base:"https://www.youtube.com/@", handle:/^[A-Za-z0-9._\-]{2,40}$/},
  {k:"linkedin",  n:"LinkedIn",  host:/(^|\.)linkedin\.com$/, base:"https://www.linkedin.com/company/", handle:/^[A-Za-z0-9\-]{2,60}$/}
];
function cleanNet(net, v){
  v = String(v||"").trim(); if(!v) return "";
  if(/^https?:\/\//i.test(v)){ try{ const u=new URL(v); return net.host.test(u.hostname) ? u.href : ""; }catch(e){ return ""; } }
  v = v.replace(/^@/,"").replace(/\/$/,"");
  return net.handle.test(v) ? net.base+v : "";
}
function cleanSocials(b, extra){ const o={}; NETS.forEach(n=>{ o[n.k] = cleanNet(n, b[n.k]) || cleanNet(n, extra?.[n.k]); }); return o; }
const socialsOf = b => NETS.map(n=>({n:n.n,u:cleanNet(n,b[n.k])})).filter(x=>x.u);
const socialsHtml = (b,cls) => { const s=socialsOf(b); return s.length ? `<div class="soc">${s.map(x=>`<a href="${esc(x.u)}" target="_blank" rel="noopener">${x.n}</a>`).join("")}</div>` : ""; };
const keyOf = b => (b.nome+"|"+(b.endereco||"")).toLowerCase();
// Site próprio: aceita "www.loja.com.br" sem https e recusa rede social, mapa, guia e app de entrega
const NOT_OWN = /(^|\.)(facebook\.com|fb\.com|instagram\.com|tiktok\.com|youtube\.com|linkedin\.com|x\.com|twitter\.com|linktr\.ee|wa\.me|whatsapp\.com|google\.com|google\.com\.br|goo\.gl|ifood\.com\.br|rappi\.com\.br|ubereats\.com|tripadvisor\.com|tripadvisor\.com\.br|booking\.com|airbnb\.com|airbnb\.com\.br|doctoralia\.com\.br|guiamais\.com\.br|telelistas\.net|apontador\.com\.br|solutudo\.com\.br|yelp\.com|yelp\.com\.br|foursquare\.com|waze\.com|cnpj\.biz|econodata\.com\.br|gympass\.com|wellhub\.com|totalpass\.com|reclameaqui\.com\.br|mercadolivre\.com\.br|shopee\.com\.br|olx\.com\.br|99app\.com|acharacademia\.com\.br|restaurantguru\.com|cardapio\.menu|cnpj\.ws|casadosdados\.com\.br|paginaamarela\.com\.br|benditoguia\.com\.br)$/i;
function cleanSite(v){
  v = String(v||"").trim(); if(!v || /\s/.test(v)) return "";
  if(!/^https?:\/\//i.test(v)) v = "https://"+v;
  try{ const u = new URL(v); return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) && !NOT_OWN.test(u.hostname) ? u.href : ""; }catch(e){ return ""; }
}
const hasSite = b => !!cleanSite(b.site);
// Páginas feitas dentro de um serviço de pedidos ou de agendamento: a loja tem link, mas não tem site próprio
const PEDIDOS = /(^|\.)(ola\.click|anota\.ai|whatsmenu\.com\.br|saipos\.com|cardapioweb\.com|menudino\.com|goomer\.app|goomer\.com\.br|pedircomida\.com\.br|deliverydireto\.com\.br|brendi\.com\.br|meucardapio\.ai|instadelivery\.com\.br|pedidosite\.com\.br|neemo\.com\.br|cardapio\.ai|consumer\.com\.br)$/i;
const AGENDA = /(^|\.)(trinks\.com|booksy\.com|fresha\.com|avec\.app|avec\.beauty|salao99\.com\.br|agendor\.com\.br|appbarber\.com\.br)$/i;
const pagTipo = b => { const u = cleanSite(b.site); if(!u) return ""; const h = new URL(u).hostname; return PEDIDOS.test(h) ? "pedidos" : AGENDA.test(h) ? "agendamento" : ""; };
// "sem" só depois de uma busca dedicada não achar nada; antes disso é "ver" (a verificar)
// REGRA 2: duas pesquisas independentes, com 6 e 5 buscas no mínimo. Quem foi conferida pela regra antiga volta a "ver".
const REGRA = 2;
const siteState = b => pagTipo(b) ? "pag" : hasSite(b) ? "tem" : b.semSiteEm && b.semSiteV>=REGRA ? "sem" : "ver";
const SITE_ORDER = {sem:0, pag:1, ver:2, tem:3};
const siteTag = b => ({tem:'<span class="tag">Tem site</span>', pag:`<span class="tag">Só página de ${pagTipo(b)}</span>`, sem:'<span class="tag hot">Sem site</span>', ver:'<span class="tag">Site a verificar</span>'})[siteState(b)];
// O app só mostra quem não tem site (conferido) e tem telefone e WhatsApp ou Instagram. As outras ficam guardadas, para a busca não trazer de novo.
const igOf = b => cleanNet(NETS[0], b.instagram);
const temContato = b => !!(igOf(b) || waOf(b));
// telefone é obrigatório; número de WhatsApp vale como telefone
const temTel = b => !!(validBR(b.telefone) || waOf(b)), naLista = b => temTel(b) && temContato(b);
const alvo = b => !b.fechada && siteState(b)==="sem" && naLista(b);
const soPagina = b => !b.fechada && siteState(b)==="pag";
// aba aberta em Empresas: "sem" (sem site) ou "pag" (só página de pedidos ou agendamento)
const naAba = b => ui.aba==="pag" ? soPagina(b) && temTel(b) : alvo(b);
// ainda pode virar alvo: falta conferir o site ou procurar o Instagram
const pendente = b => !b.fechada && !alvo(b) && !hasSite(b) && !b.confEm && !(b.semIgEm && !temContato(b));
const shown = () => results.filter(alvo);
// no mapa: todas as da busca atual e todas as salvas nesta cidade, com ou sem site; a cor diz a situação
const COR = {sem:"Sem site", ver:"A conferir", sc:"Falta telefone ou rede", duv:"Conferida, fora da lista", pag:"Só página de pedidos", tem:"Tem site"};
const corDe = b => { const e = siteState(b); return alvo(b) ? "sem" : e==="sem" || e==="ver" && (b.confEm || b.semIgEm && !temContato(b)) ? "duv" : e==="ver" && !naLista(b) ? "sc" : e; };
const falta = c => c==="ver" || c==="sc";
function naCidade(){
  const cid = norm(ui.city+", "+ui.uf), l = results.slice(), tem = new Set(l.map(keyOf));
  return l.concat(all().map(([,v])=>v.biz).filter(b=>norm(b.cidade)===cid && !tem.has(keyOf(b)) && (!baseLigada() || doRamo(b)))).filter(b=>!b.fechada);
}
// com uma busca aberta, das salvas só entram as do mesmo ramo
const doRamo = b => String(saved[keyOf(b)]?.grupo||"").startsWith(ui.cat+" em ") || !!parBase(b, exata(b));
/* base pública: todas as lojas do ramo na cidade, direto no mapa. Só entra em "saved" a loja aberta ou conferida */
let baseL = {k:"", l:[], tel:new Map(), ig:new Map(), nome:new Map()}, baseErro = "", fechadas = new Set(store.get("pf_fechadas", []));
const baseKey = () => [ui.uf,norm(ui.city),ui.cat].join("|");
const baseLigada = () => ui.base===baseKey() && baseL.k===ui.base;
async function ligaBase(){
  const k = baseKey(), i = CATS.indexOf(ui.cat); ui.base = k; if(baseL.k===k) return;
  const l = await Base.carrega(ui.uf, findCity(ui.uf,ui.city)?.properties.name||ui.city.trim(), i, GROUPS.findIndex(g=>g[1].includes(ui.cat)));
  if(ui.base!==k) return;
  leConf(k); l.forEach(aplicaConf);
  const n = {k, l:l.filter(b=>!b.fechada && !fechadas.has(keyOf(b))), tel:new Map(), ig:new Map(), nome:new Map()}, poe = (m,c,b) => { if(c) m.has(c) ? m.get(c).push(b) : m.set(c,[b]); };
  n.l.forEach(b=>{ b._c = corDe(b); poe(n.tel,validBR(b.telefone),b); poe(n.ig,igOf(b),b); poe(n.nome,norm(nomeCurto(b)),b); });
  baseL = n; posVer++;
}
// a mesma loja na base: telefone, Instagram ou nome; com nome repetido, só a que está perto
function parBase(b, p){
  if(b.base){ const x = (baseL.nome.get(norm(nomeCurto(b)))||[]).find(x=>keyOf(x)===keyOf(b)); if(x) return x; }
  const um = l => l && (l.length===1 ? l[0] : p && l.map(x=>({x,d:x.lat==null?1e9:Enderecos.metros(p,x)})).filter(o=>o.d<300).sort((a,b)=>a.d-b.d)[0]?.x);
  return um(baseL.tel.get(validBR(b.telefone))) || um(baseL.tel.get(validBR(b.whatsapp))) || um(baseL.ig.get(igOf(b))) || um(baseL.nome.get(norm(nomeCurto(b))));
}
// lojas da base que ainda não estão entre as salvas ou encontradas; com bairro escolhido, só as de lá
function daBase(){
  if(!baseLigada()) return []; const usa = new Set(naCidade().map(b=>parBase(b, exata(b))).filter(Boolean)), f = findBairro(ui.uf,ui.city,ui.bairro);
  return baseL.l.filter(b=>!usa.has(b) && !b.fechada && !saved[keyOf(b)] && (!f || (b.lat!=null ? dentro(b.lon,b.lat,f) : bairroNoTexto(ui.uf,ui.city,b.endereco)===f)));
}
// quem conferir primeiro: com Instagram, WhatsApp e telefone
const pesoBase = b => (igOf(b)?8:0)+(waOf(b)?4:0)+(b.telefone?2:0)+(b.nivel===1?1:0);
const melhoresBase = (l,n) => l.filter(b=>falta(b._c)).sort((a,b)=>pesoBase(b)-pesoBase(a)).slice(0,n);
/* resultado da conferência das lojas que não viram contato: guardado em miúdo, para caber milhares.
   Por busca (estado|cidade|ramo), 16 fatias; cada loja é código: "site", "!d|insta" sem certeza, "!i" sem Instagram, "!f" fechada */
let conf = {k:"", m:{}}, confMuda = new Set(), confTimer = 0, confNuvem = "";
const confCol = () => claude.use("db").then(db=>db.collection("data/users/"+syncUid+"/lists/conferidas"));
function leConf(k){ if(conf.k!==k){ soltaConf(); conf = {k, m:store.get("pf_conf|"+k, {})}; confMuda = new Set(); confNuvem = ""; } }
function aplicaConf(b){
  const c = conf.m[hash(keyOf(b))]; if(!c || saved[keyOf(b)] || c==="!i" && waOf(b)) return; const [t,ig] = c.split("|");
  b.confEm = "1"; if(ig) b.instagram = cleanNet(NETS[0], ig); if(t==="!f") b.fechada = "sim"; else if(t==="!i") b.semIgEm = "sim"; else if(t[0]!=="!") b.site = cleanSite("https://"+t);
}
// junta o que outro aparelho já conferiu
async function puxaConf(){
  const k = conf.k; if(!k || !cloud || confNuvem===k) return;
  const col = await confCol(), l = await Promise.all([..."0123456789abcdef"].map(x=>col.doc(hash(k)+x).get())); if(conf.k!==k) return;
  confNuvem = k; const antes = Object.keys(conf.m).length, nuvem = {}; l.forEach(d=>{ if(d.exists) Object.assign(nuvem, d.data().m); });
  Object.keys(conf.m).forEach(h=>{ if(!(h in nuvem)) confMuda.add(h[0]); }); conf.m = {...nuvem, ...conf.m}; store.set("pf_conf|"+k, conf.m); if(confMuda.size) agendaConf();
  if(Object.keys(conf.m).length!==antes && baseL.k===k){ baseL.l.forEach(b=>{ if(!b.confEm){ aplicaConf(b); b._c = corDe(b); } }); baseL.l = baseL.l.filter(b=>!b.fechada); }
}
function agendaConf(){ if(!confTimer) confTimer = setTimeout(soltaConf, 20000); }
async function soltaConf(){
  clearTimeout(confTimer); confTimer = 0; if(!cloud || !confMuda.size || confNuvem!==conf.k) return; const {k,m} = conf, f = [...confMuda]; confMuda = new Set();
  try{ const col = await confCol(); for(const x of f) await col.doc(hash(k)+x).set({k, m:Object.fromEntries(Object.entries(m).filter(([h])=>h[0]===x))}); }
  catch(e){ console.error("conferidas", e.code||e); if(conf.k===k){ f.forEach(x=>confMuda.add(x)); } }
}
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) soltaConf(); });
// resultado de uma busca que não é a que está aberta
async function outraConf(k, h, cod){
  const m = store.get("pf_conf|"+k, {}); m[h] = cod; store.set("pf_conf|"+k, m); if(!cloud) return;
  const d = (await confCol()).doc(hash(k)+h[0]), a = await d.get(); await d.set({k, m:{...(a.exists?a.data().m:{}), [h]:cod}});
}
/* Fila para conferir com o app fechado. Uma tarefa agendada do Claude lê "lists/fila":
   "app" diz se está ligada e se o app está aberto; cada lote tem 5 lojas (l). Ela marca "pego", confere e grava "r"; aqui o resultado entra e o lote sai. */
const LOTE = 5, NA_FILA = 150, PEGO = 90*6e4; let filaVez = null, filaAss = "";
const filaCol = () => claude.use("db").then(db=>db.collection("data/users/"+syncUid+"/lists/fila"));
const avisaApp = async () => { if(cloud) await (await filaCol()).doc("app").set({ligado:ui.auto!==false, vivo:!document.hidden && checking ? new Date().toISOString() : ""}); };
function fila(so){ return filaVez = (filaVez||Promise.resolve()).then(()=>rodaFila(so)).catch(e=>console.error("fila", e.code||e)); }
async function rodaFila(so){
  if(!cloud || firstSync) return; await avisaApp();
  const col = await filaCol(), docs = (await col.get()).docs.filter(d=>d.id!=="app").map(d=>({id:d.id, ...d.data()})); let n = 0;
  for(const d of docs.filter(d=>d.r)){
    for(const it of d.l||[]){ const o = d.r[it.h]; if(!o?.a) continue; const k = keyOf(it.b); if(saved[k]?.biz && !pendente(saved[k].biz)) continue;
      const b = saved[k]?.biz || (conf.k===d.k && baseL.l.find(x=>keyOf(x)===k)) || JSON.parse(JSON.stringify(it.b)); if(b.confEm) continue;
      try{ if(leitura1(b, o.a) && o.c) leitura2(b, o.c); registra(b, {k:d.k, grupo:d.grupo}); n++; }catch(e){ console.error("fila", e); } }
    persist(); await col.doc(d.id).delete();
  }
  if(n){ sortBySite(); persist(); draw(); toast(`${n} ${n===1?"loja conferida":"lojas conferidas"} com o app fechado`); }
  if(so || ui.auto===false) return;
  const agora = Date.now(), resto = docs.filter(d=>!d.r), pegos = resto.filter(d=>d.pego && agora-Date.parse(d.pego)<PEGO), ja = new Set(pegos.flatMap(d=>(d.l||[]).map(x=>x.h)));
  const l = faltam().map(b=>({b, h:hash(keyOf(b))})).filter(x=>!ja.has(x.h)).slice(0,NA_FILA), ass = l.map(x=>x.h).join(); if(!l.length && !baseLigada() || ass===filaAss) return;
  const k = ui.base||"", grupo = ui.cat+" em "+(ui.bairro.trim()?ui.bairro.trim()+", ":"")+ui.city+", "+ui.uf, t = agora.toString(36);
  for(let i=0;i*LOTE<l.length;i++) await col.doc("q"+t+String(i).padStart(2,"0")).set({o:i, k, grupo, l:l.slice(i*LOTE,(i+1)*LOTE).map(({b,h})=>{ const c = JSON.parse(JSON.stringify(b)); delete c._c; return {h, b:c}; })});
  // lê de novo antes de apagar: a tarefa pode ter pegado o lote enquanto os novos eram gravados
  for(const d of resto) if(!pegos.includes(d) && (l.length || d.k===k)){ const a = await col.doc(d.id).get(), v = a.exists && a.data(); if(v && !v.r && !(v.pego && Date.now()-Date.parse(v.pego)<PEGO)) await col.doc(d.id).delete(); }
  filaAss = ass;
}
setInterval(()=>{ if(!document.hidden && (checking || filaAss)) fila(); }, 5*6e4);
document.addEventListener("visibilitychange", ()=>{ if(cloud) (document.hidden ? avisaApp() : fila()).catch(()=>{}); });
// loja conferida: a que interessa vai para a base de contatos; as outras só trocam de cor
function registra(b, onde){
  const k = keyOf(b), t = saved[k]?.biz; if(!b.confEm) b.confEm = new Date().toLocaleDateString("pt-BR"); if(t && t!==b) t.confEm = b.confEm;
  if(!b.base) return;
  if(saved[k] || !b.fechada && (alvo(b) || soPagina(b))) return guardaBase(b, onde.grupo, onde.k!==(ui.base||""));
  b._c = corDe(b);
  const h = hash(k), ig = igOf(b).replace(/^https:\/\/(www\.)?instagram\.com\/|\/$/g,"");
  const cod = b.fechada ? "!f" : hasSite(b) ? cleanSite(b.site).replace(/^https?:\/\//,"").slice(0,90) : b.semIgEm && !temContato(b) ? "!i" : "!d"+(ig?"|"+ig:"");
  if(conf.k!==onde.k) return outraConf(onde.k, h, cod); conf.m[h] = cod;
  if(b.fechada) baseL.l = baseL.l.filter(x=>x!==b); store.set("pf_conf|"+conf.k, conf.m); confMuda.add(h[0]); agendaConf();
}
function guardaBase(b, grupo, outra){ const k = keyOf(b); if(!b.base) return; if(b.fechada){ fechadas.add(k); store.set("pf_fechadas",[...fechadas].slice(-3000)); if(!saved[k]?.hist?.length) delete saved[k]; results = results.filter(x=>keyOf(x)!==k); return; }
  delete b._c; if(!saved[k]) saved[k] = {biz:b, status:"novo", note:"", grupo:grupo||ui.cat+" em "+(ui.bairro.trim()?ui.bairro.trim()+", ":"")+b.cidade, em:new Date().toISOString()}; if(!outra && !results.some(x=>keyOf(x)===k)) results.push(saved[k].biz); }
const noMapa = () => naCidade().filter(b=>!(ui.fora||[]).includes(corDe(b)));
const aConferir = () => { const cid = norm(ui.city+", "+ui.uf); return all().map(([,v])=>v.biz).filter(b=>pendente(b) && norm(b.cidade)===cid); };
const sortBySite = () => results.sort((a,b)=>SITE_ORDER[siteState(a)]-SITE_ORDER[siteState(b)]);
function setWhats(b, numero, fonte){
  const c = cleanContact({whatsapp:numero, fonteContato:fonte}), v = saved[keyOf(b)];
  new Set([b, v?.biz]).forEach(x=>{ if(!x) return;
    if(c.whatsapp){ x.whatsapp = c.whatsapp; x.fonteContato = c.fonteContato; delete x.semWaEm; } else x.semWaEm = new Date().toLocaleDateString("pt-BR"); });
}
function setInsta(b, link){
  const u = cleanNet(NETS[0], link), v = saved[keyOf(b)];
  new Set([b, v?.biz]).forEach(x=>{ if(!x) return; if(u){ x.instagram = u; delete x.semIgEm; } else x.semIgEm = new Date().toLocaleDateString("pt-BR"); });
}
// Grava o resultado em todas as cópias da empresa (resultados e salvas)
function setSite(b, site, verified){
  const k = keyOf(b), v = saved[k], had = hasSite(b);
  new Set([b, v?.biz, ...results.filter(x=>keyOf(x)===k)]).forEach(x=>{
    if(!x) return;
    if(site){ x.site = site; delete x.semSiteEm; delete x.semSiteV; }
    else if(verified){ x.site = ""; x.semSiteEm = new Date().toLocaleDateString("pt-BR"); x.semSiteV = REGRA; }
  });
  if(site && !had && v?.msg) v.msgVelha = true;   // a mensagem foi escrita sem saber do site
}
const mapsUrl = b => "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(b.nome+" "+(b.base?ondeDe(b)+", "+placeOf(b):ondeDe(b)||placeOf(b)));
const googleUrl = (b,extra="") => "https://www.google.com/search?q="+encodeURIComponent(b.nome+" "+placeOf(b)+" "+extra);

function toast(t){ const d=document.createElement("div"); d.className="toast"; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),2000); }
async function copy(t,m){ try{ await navigator.clipboard.writeText(t); toast(m||"Mensagem copiada"); }catch(e){ toast("Selecione o texto e copie"); } }
function persist(){ saveLocal(); scheduleFlush(); }   // ver sync.js

/* ---------- mensagem curta pronta ---------- */
// o que um site mostraria, por tipo de loja
const SITE_COM = {comida:"cardápio, preços e pedidos",beleza:"serviços, preços e agendamento",barbearia:"cortes, preços e agendamento",fitness:"planos, horários e aulas",luta:"aulas, horários e planos",estudio:"aulas, horários e planos",pet:"serviços, preços e contato",saude:"serviços, horários e agendamento",auto:"serviços, orçamento e contato",servico:"serviços, orçamento e contato",loja:"produtos, preços e contato",escritorio:"serviços e contato",escola:"cursos, horários e matrícula",evento:"fotos, pacotes e orçamento",igreja:"horários, endereço e eventos"};
const nomeCurto = b => b.nome.split(/\s+[–—|-]\s+|\s*\(/)[0].trim();
const CONVITE = "Sou o Felipe e crio sites. Quer ver um exemplo?";
const msgCurta = v => `${nomeCurto(v.biz)}, não achei o site de vocês.\n${CONVITE}`;
const msgPagina = v => `${nomeCurto(v.biz)}, só achei a página de ${pagTipo(v.biz)} de vocês.\n${CONVITE}`;
const MSG_VELHA = /^.*, (não encontrei um site|só achei a página de \S+) de vocês\.\nSou o Felipe Bijani e crio sites .*\nPosso te mostrar um exemplo\?$/;
// toda loja aprovada tem mensagem; textos longos antigos que ninguém editou são trocados pela versão curta
function garanteMsg(){
  let n = 0;
  Object.values(saved).forEach(v=>{ if(!v?.biz || v.loading || v.status==="bloqueado") return;
    if(soPagina(v.biz)){ // troca o texto automático que dizia "não encontrei um site"; o que a pessoa editou fica
      if(v.msg==null || v.msg===msgCurta(v) || MSG_VELHA.test(v.msg) || (v.r && !v.r.pag && v.msg===v.r.mensagem)){ const m = msgPagina(v); if(v.msg!==m){ v.msg = m; n++; } if(v.msgVelha){ delete v.msgVelha; n++; } }
      return; }
    if(!alvo(v.biz)) return;
    const longa = v.msg && v.r && v.msg===v.r.mensagem && v.status==="novo" && v.msg.split(/\s+/).length>25;
    if(v.msg==null || longa || MSG_VELHA.test(v.msg)){ v.msg = msgCurta(v); n++; } });
  return n;
}
/* ---------- Claude (pesquisa + texto) ---------- */
async function getSample(){
  if(sample) return sample;
  const s = await (window.claude?.use ? claude.use("sample") : null);
  if(!s) throw new Error("A pesquisa só funciona dentro do Claude. Abra este artefato pelo app ou site do Claude.");
  try{ const l = await s.limits?.(); webOK = !!(l && l.webSearch); }catch(e){}
  sample = s; return s;
}
function explain(e){
  if(e && e.code==="rate_limited") return "Muitas pesquisas seguidas. Espere um minuto e tente de novo.";
  if(e && e.code==="not_granted") return "Você não liberou o uso do Claude neste artefato. Toque em buscar de novo e aceite.";
  return (e && e.message) || "Não consegui concluir a pesquisa. Tente de novo.";
}

const norm = s => String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
// "Niterói Rio de Janeiro" e "Niterói - RJ" viram "Niterói"
const ESTADOS = {AC:"acre",AL:"alagoas",AP:"amapa",AM:"amazonas",BA:"bahia",CE:"ceara",DF:"distrito federal",ES:"espirito santo",GO:"goias",MA:"maranhao",MT:"mato grosso",MS:"mato grosso do sul",MG:"minas gerais",PA:"para",PB:"paraiba",PR:"parana",PE:"pernambuco",PI:"piaui",RJ:"rio de janeiro",RN:"rio grande do norte",RS:"rio grande do sul",RO:"rondonia",RR:"roraima",SC:"santa catarina",SP:"sao paulo",SE:"sergipe",TO:"tocantins"};
function limpaCidade(c, uf){
  c = String(c||"").trim().replace(/[\s,\-\/]+$/,"").replace(new RegExp("[\\s,\\-\\/]+"+uf+"$","i"),"");
  const e = ESTADOS[uf], n = norm2(c);
  if(e && n.length>e.length && n.endsWith(" "+e)) c = c.slice(0,c.length-e.length).replace(/[\s,\-\/]+$/,"");
  return c;
}
// conserta a cidade das empresas já salvas; sem cidade, usa a que está escrita no endereço
function arrumaCidade(v){
  const b = v?.biz; if(!b) return v; const m = /^(.*), ([A-Z]{2})$/.exec(b.cidade||"");
  if(m){ const c = limpaCidade(m[1],m[2])+", "+m[2]; if(c!==b.cidade){ if(v.grupo) v.grupo = v.grupo.replace(b.cidade,c); b.cidade = c; } }
  else if(!b.cidade){ const e = /([A-Za-zÀ-ÿ'’ ]{3,}?)\s*[-\/,]\s*([A-Z]{2})\b(?!.*[-\/,]\s*[A-Z]{2}\b)/.exec(b.endereco||""); if(e && ESTADOS[e[2]]) b.cidade = e[1].trim()+", "+e[2]; }
  return v;
}
async function search(){
  if(job && job.step<3) return;
  if(!ui.city.trim()){ errMsg="Digite a cidade."; return draw(); }
  ui.city = limpaCidade(ui.city,ui.uf); ui.city = findCity(ui.uf,ui.city)?.properties.name || ui.city.trim();
  const cidade = ui.city+", "+ui.uf;
  const j = job = {cat:ui.cat, uf:ui.uf, city:ui.city, cidade, bairro:ui.bairro.trim(), place:(ui.bairro.trim()?ui.bairro.trim()+", ":"")+cidade, target:200, novas:0, rep:0, step:0};
  j.grupo = j.cat+" em "+j.place; const run = ++runId;
  checking = null; results = []; errMsg = ""; ui.last = j.grupo; persist(); draw();
  // todas as da base aparecem na hora; a pesquisa na web completa com as que faltam
  baseErro = ""; try{ await ligaBase(); }catch(e){ console.error("base", e); baseErro = "A base de lojas não carregou. Vou só com a pesquisa na web."; } if(run!==runId) return; persist();
  const temBase = daBase().length>=30;
  for(let vazias=0, n=0; results.length<j.target && vazias<2 && n<(temBase?2:40); n++){
    j.step = 0; draw();
    const add = await round(j, run); if(run!==runId) return;
    if(errMsg) break;
    vazias = add.length ? 0 : vazias+1;
  }
  j.step = 4; const parou = errMsg; if(!results.length && !errMsg && !j.rep && !daBase().length) errMsg = "Não encontrei empresas confirmadas como funcionando. Tente outro bairro, cidade ou ramo.";
  draw(); if(!parou || daBase().length){ ui.auto = true; persist(); retoma(); }   // depois confere todas, uma a uma; os alfinetes mudam de cor
}
function stopSearch(){ runId++; checking = null; if(job){ job.step = 4; job.stopped = true; } sortBySite(); persist(); draw(); }
async function round(j, run){
  const add = [];
  try{
    const s = await getSample();
    if(!webOK) throw new Error("A pesquisa na web não está disponível agora. Tente mais tarde.");
    const base = Object.values(saved).filter(v=>v.biz.cidade===j.cidade || !v.biz.cidade), have = new Set(base.map(v=>norm(v.biz.nome)));
    const found = [...results, ...base.filter(v=>v.grupo && v.grupo.startsWith(j.cat)).map(v=>v.biz)].map(b=>b.nome).filter((x,i,a)=>a.indexOf(x)===i).concat(melhoresBase(daBase(),9e9).map(b=>b.nome)).slice(0,150).join("; ");
    const prompt = `Use a busca na web para listar estabelecimentos do ramo "${j.cat}" em ${j.place}, Brasil, que existem e ESTÃO FUNCIONANDO hoje (${new Date().toLocaleDateString("pt-BR")}). Traga até 10 por resposta, ${ui.bairro?"todos nesse bairro ou bem perto":"cobrindo bairros diferentes da cidade"}. O endereço precisa ter a RUA e o NÚMERO: se a primeira fonte não trouxer, procure em outra. Quero TODOS os que existem, pequenos ou grandes, com ou sem site: não deixe nenhum de fora por já ter site. Quando os mais conhecidos acabarem, busque por bairro e por rua, em guias e mapas, para achar os menores. Procure o Instagram de cada um com atenção. O WhatsApp ajuda, mas não é obrigatório: se aparecer, informe. Inclua também negócios que oferecem esse serviço ou modalidade, mesmo que o nome da empresa não cite o ramo.${found?`\nJá listados, NÃO repita: ${found}.`:""}
Responda SOMENTE com um array JSON, sem texto fora dele. Cada item: {"nome":"","endereco":"rua, número, bairro e cidade","bairro":"","telefone":"telefone com DDD exatamente como aparece na fonte, ou vazio","whatsapp":"número de WhatsApp com DDD SOMENTE se a fonte o apresentar como WhatsApp (botão, link wa.me ou texto 'WhatsApp'), senão vazio","fonteContato":"https:// da página onde você viu esse telefone ou WhatsApp, ou vazio","nota":número ou null,"avaliacoes":número ou null,"site":"site oficial começando com https:// ou vazio","instagram":"link do perfil ou vazio","facebook":"link da página ou vazio","tiktok":"link ou vazio","youtube":"link ou vazio","linkedin":"link ou vazio","lat":latitude decimal ou null,"lon":longitude decimal ou null,"situacao":"funcionando","evidencia":"o que mostra que está aberto, como avaliações recentes, horário de funcionamento publicado ou perfil ativo","fonte":"https:// de onde veio a confirmação"}.
Regras rígidas: inclua SOMENTE empresas que você confirmou em uma fonte da busca e que estão funcionando agora. Exclua as fechadas definitivamente, as temporariamente fechadas, as que mudaram de endereço sem confirmação e qualquer uma em que você tenha dúvida. Procure o telefone e o WhatsApp de cada empresa (Google Maps, site oficial, Instagram, Facebook). Só informe um número se você o viu escrito em uma fonte atual e ativa da empresa, e só marque como WhatsApp se a fonte disser que é WhatsApp. Não deduza WhatsApp só porque o número é celular. Para as redes sociais, informe o link do perfil oficial da própria empresa, visto no site dela, no Google Maps ou nos resultados da busca, e nunca de homônimos de outra cidade. Se não tiver certeza de que o perfil é desta empresa, deixe vazio. Se duas fontes mostram números diferentes ou o número parece antigo, deixe vazio. Nunca invente empresa, telefone, WhatsApp, nota ou site: se não achou o dado, deixe vazio ou null. Para lat e lon, use a posição que aparecer nas fontes (link do Google Maps, por exemplo); se nenhuma mostrar, deixe null. Se não houver mais empresas confirmadas, responda [].`;
    const out = await s.json(prompt, {webSearch:true, modelTier:"default"});
    if(run!==runId) return add;
    const arr = Array.isArray(out) ? out : (out && Array.isArray(out.empresas) ? out.empresas : []);
    j.step = 1;
    arr.filter(b=>b && b.nome && String(b.situacao||"").toLowerCase()==="funcionando" && httpsOnly(String(b.fonte||""))).forEach(b=>{
      const n = norm(b.nome), pos = goodPos(b, j.uf, j.city);
      const x = {nome:String(b.nome), endereco:String(b.endereco||""), ...cleanContact(b), ...cleanSocials(b), nota:typeof b.nota==="number"?b.nota:null, avaliacoes:typeof b.avaliacoes==="number"?b.avaliacoes:null, site:cleanSite(b.site), cidade:j.cidade, bairro:String(b.bairro||"").trim(), regiao:j.bairro, lat:pos?b.lat:null, lon:pos?b.lon:null, evidencia:String(b.evidencia||""), fonte:String(b.fonte)};
      if(have.has(n) || saved[keyOf(x)]){ j.rep++; return; }
      const par = parBase(x, exata(x)); if(par && saved[keyOf(par)]){ j.rep++; return; }
      if(par) ["telefone","whatsapp","fonteContato","instagram","facebook","site"].forEach(c=>{ if(!x[c] && par[c] && !(c==="whatsapp" && !x.fonteContato)) x[c] = par[c]; });
      have.add(n); j.novas++; add.push(x); results.push(x);
      saved[keyOf(x)] = {biz:x, status:"novo", note:"", grupo:j.grupo, em:new Date().toISOString()};
    });
    sortBySite(); persist(); draw();
  }catch(e){ if(run===runId) errMsg = explain(e); }
  return add;
}

// O que conta como site, igual nas duas pesquisas
const CONTA_SITE = `CONTA como site: endereço próprio (.com.br, .com, .net e outros), site feito em Wix, WordPress, Google Sites, Canva, Carrd ou parecido, página da unidade no site da rede ou franquia, e também página própria de pedidos, cardápio digital ou agendamento com o nome da empresa (ola.click, anota.ai, whatsmenu, saipos, cardapioweb, menudino, goomer, pedircomida, deliverydireto, trinks, booksy e parecidos).
NÃO conta: Instagram, Facebook, TikTok, Linktree sem site dentro, Google Maps, iFood, Rappi, 99Food, Uber Eats, Wellhub, TotalPass, guias, listas de empresas e páginas de CNPJ.
Se achar os dois, informe o endereço próprio, e não a página de pedidos ou agendamento. Confirme pela cidade, endereço, telefone ou nome do perfil que o site é desta empresa e não de outra com nome parecido.`;
const fichaDe = b => `Empresa: ${b.nome}\nEndereço: ${b.endereco||"não informado"}\nCidade: ${placeOf(b)}\nTelefone: ${b.telefone||"não informado"}${waOf(b)?"\nWhatsApp: "+fmtBR(waOf(b).n):""}\nRedes: ${socialsOf(b).map(x=>x.u).join(" ")||"nenhuma conhecida"}`;
async function checkOne(s, b, run){
  const p1 = `Descubra se esta empresa tem SITE, qual é o INSTAGRAM dela e, se aparecer, o WHATSAPP e o TELEFONE. O erro mais grave é dizer que não tem site quando tem. Use todo o tempo que precisar e não pare na primeira busca vazia.
${fichaDe(b)}
Faça pelo menos 6 buscas na web DIFERENTES, uma de cada tipo:
1. nome, bairro, cidade e "cardápio online pedir", "agendar horário online" ou "site planos preços", conforme o ramo, escrito como uma pessoa escreveria, sem aspas; 2. nome, cidade e "instagram site telefone"; 3. nome com "site oficial"; 4. o telefone ou WhatsApp; 5. o @ do Instagram ou a página do Facebook, vendo o link que aparece na bio; 6. nome com a rua ou o bairro em guias, no Google Maps e em notícias, que costumam citar o site.
Tente também o nome sem acento, abreviado, sem palavras como "academia" ou "pizzaria", o nome antigo e a razão social. Se for rede ou franquia, procure o site da rede. Leia o TEXTO dos resultados, não só os links: a bio do Instagram ("pedidos no link", "peça pelo site") e o campo "site" de guias e listas de empresas costumam citar o endereço. Endereço citado num guia com o mesmo telefone, rua ou bairro vale como prova. Se algum resultado citar um endereço de site, faça outra busca por ele.
${CONTA_SITE}
Instagram: informe só o perfil oficial desta empresa; se puder ser de outra, deixe vazio. WhatsApp: só se a página disser que o número é WhatsApp desta empresa; ser celular não basta.
Endereço: se não foi informado com rua e número, informe o completo que você viu em uma fonte. Situação: "aberta" se há sinal recente de funcionamento, "fechada" só se uma fonte disser que fechou de vez, senão "nao_sei".
Responda SOMENTE com um objeto JSON: {"situacao":"aberta", "fechada" ou "nao_sei","endereco":"rua, número, bairro, ou vazio","resultado":"tem" ou "nao_tem" ou "duvida","site":"https://... ou vazio","linkDaBio":"o que a bio do Instagram ou do Facebook indica: endereço, só WhatsApp, nenhum, ou não consegui ver","instagram":"link do perfil oficial ou vazio","whatsapp":"número com DDD ou vazio","fonteWhatsapp":"https:// da página onde aparece como WhatsApp, ou vazio","telefone":"telefone com DDD desta loja, ou vazio","fonteTelefone":"https:// da página onde viu, ou vazio","buscas":["cada busca que você fez"]}.
Use "nao_tem" só se fez as 6 buscas e nada indicou um site. Use "duvida", nunca "nao_tem", se a bio fala em site ou link de pedidos que você não conseguiu identificar, se achou um site e não sabe se é dela, ou se buscou menos. Nunca invente endereço.`;
  const a = await s.json(p1, {webSearch:true, modelTier:"default"}); if(run!==runId) return; if(!a) throw new SyntaxError("resposta vazia");
  if(!leitura1(b, a)) return; const n1 = L(a.buscas,20);
  const p2 = `Outra pessoa pesquisou esta empresa e disse que ela NÃO tem site. Seu trabalho é provar que essa pessoa errou: ache o site.
${fichaDe(b)}
Buscas já feitas, NÃO repita: ${n1.join("; ")}.
Faça pelo menos 5 buscas novas. Imagine como o endereço do site se chamaria (nome junto, com a cidade, com o bairro, com o ramo, com "delivery" ou "oficial") e procure cada um. Procure também o nome e a cidade com CADA plataforma, uma busca por plataforma, sem aspas: whatsmenu, anota.ai, ola.click, saipos, cardapioweb, menudino, goomer, pedircomida (comida) ou trinks, booksy, avec (beleza), e o usuário do Instagram com "cardápio" ou "agendar". Procure ainda reportagens e vídeos que digam "pelo site", e o site da rede ou franquia, ou da marca antiga do mesmo dono no mesmo endereço.
${CONTA_SITE}
Responda SOMENTE com um objeto JSON: {"resultado":"tem" ou "nao_tem" ou "duvida","site":"https://... ou vazio","buscas":["cada busca nova que você fez"]}. Use "duvida" se achou uma pista de site que não conseguiu confirmar. Nunca invente endereço.`;
  const c = await s.json(p2, {webSearch:true, modelTier:"default"}); if(run!==runId) return; if(!c) throw new SyntaxError("resposta vazia");
  leitura2(b, c);
}
// primeira pesquisa: devolve true se ainda vale a segunda
function leitura1(b, a){
  if(a.situacao==="fechada"){ [b, saved[keyOf(b)]?.biz].forEach(x=>{ if(x) x.fechada = new Date().toLocaleDateString("pt-BR"); }); return; }
  if(a.situacao==="aberta") b.abertaEm = new Date().toLocaleDateString("pt-BR");
  if(!Enderecos.le(b.endereco)?.num && Enderecos.le(a.endereco)?.num) b.ondeFica = String(a.endereco).slice(0,140);   // o endereço original é parte da chave
  const n1 = L(a.buscas,20); let site = cleanSite(a.site);
  if(!igOf(b) && (a.instagram || n1.length>=6)) setInsta(b, a.instagram);
  if(!waOf(b) && (a.whatsapp || n1.length>=6)) setWhats(b, a.whatsapp, a.fonteWhatsapp);
  if(!temTel(b) && a.telefone){ const c = cleanContact({telefone:a.telefone, fonteContato:a.fonteTelefone}); if(c.telefone) [b, saved[keyOf(b)]?.biz].forEach(x=>{ if(x){ x.telefone = c.telefone; x.fonteContato = c.fonteContato; } }); }
  if(a.resultado==="tem" && site) return setSite(b, site);
  // sem WhatsApp nem Instagram a empresa não entra na lista, então não vale a segunda pesquisa
  if(a.resultado!=="nao_tem" || site || n1.length<6 || !naLista(b)) return;
  return true;
}
function leitura2(b, c){
  const site = cleanSite(c.site);
  if(c.resultado==="tem" && site) setSite(b, site);
  else if(c.resultado==="nao_tem" && !site && L(c.buscas,20).length>=5) setSite(b, "", true);
}
/* Conferência: a fila anda sozinha, 3 lojas por vez, enquanto o app está aberto.
   Se o Claude pedir pausa, espera e volta; ao reabrir o app, continua de onde parou. */
let filaC = [], tela = null; const ESPERAS = [1,2,5,10,20,30];
async function checkSites(list, auto){
  list = list.filter(b=>!hasSite(b)); if(!list.length) return;
  if(checking){ list.forEach(b=>{ if(!filaC.includes(b)){ filaC.unshift(b); checking.total++; } }); return; }   // passa na frente
  const run = runId, onde = {k:ui.base||"", grupo:ui.cat+" em "+(ui.bairro.trim()?ui.bairro.trim()+", ":"")+ui.city+", "+ui.uf};
  filaC = list.slice(); checking = {done:0, total:list.length, auto:!!auto, vistos:new Set(), ini:Date.now(), parado:0, volta:0}; draw();
  let fail = "", seguidos = 0, espera = null; const c = checking;
  const dorme = () => espera || (espera = (async()=>{ const min = ESPERAS[Math.min(seguidos++,ESPERAS.length-1)], t = Date.now(); c.volta = t+min*6e4; leve();
    while(run===runId && Date.now()<c.volta) await new Promise(r=>setTimeout(r,1000)); c.parado += Date.now()-t; c.volta = 0; espera = null; if(run===runId) leve(); })());
  try{
    const s = await getSample();
    if(!webOK) throw new Error("A pesquisa na web não está disponível agora, então não dá para confirmar quem tem site.");
    try{ tela = await navigator.wakeLock?.request("screen"); }catch(e){}
    const fila = async () => { while(filaC.length && !fail && run===runId){
      if(espera){ await espera; continue; }
      const b = filaC.shift(); let ok = true; c.vistos.add(b);
      try{ await checkOne(s, b, run); seguidos = 0; }
      catch(e){ if(run!==runId) return; ok = false;
        if(e?.code==="invalid_json" || e instanceof SyntaxError) console.error("conferir", e);   // fica para a próxima vez
        else if(auto && e?.code!=="not_granted" && (e?.code==="rate_limited" || seguidos<4)){ filaC.unshift(b); await dorme(); continue; }
        else { fail = explain(e); return; } }
      if(run!==runId) return; if(ok) registra(b, onde); c.done++; persist(); leve(); if(openK && openK===keyOf(b) && saved[openK]) openSheet(openK); } };
    await Promise.all([fila(), fila(), fila()]);
  }catch(e){ fail = explain(e); }
  if(run!==runId) return;
  checking = null; try{ tela?.release(); }catch(e){} soltaConf(); sortBySite(); persist(); if(fail && auto) c.fail = fail; ultima = fail ? "A conferência parou: "+fail : ""; draw();
  if(fail) toast(fail);
  return fail;
}
let ultima = "";
// redesenha sem atrapalhar quem está digitando ou escolhendo
let leveT = 0, tocando = 0;
addEventListener("pointerdown", ()=>{ tocando = Date.now(); }, true);
function leve(){ const e = $("#confTxt"); if(e) e.textContent = confTxt(); if(!leveT) leveT = setTimeout(redesenha, 1500); }
function redesenha(){ leveT = 0; const a = document.activeElement;
  if(dragK || Date.now()-tocando<800 || a && /^(SELECT|INPUT|TEXTAREA)$/.test(a.tagName) && $("#screen").contains(a)) leveT = setTimeout(redesenha, 1500); else draw(); }
// o que falta: primeiro as salvas, depois as da busca aberta, das mais promissoras para as outras
const faltam = () => { const s = all().map(([,v])=>v.biz).filter(pendente), t = new Set(s.map(keyOf)); return [...s, ...results.filter(b=>pendente(b)&&!t.has(keyOf(b))), ...melhoresBase(daBase(), 1e9)]; };
async function retoma(){
  if(ui.auto===false && !filaAss && sync==="load") return void setTimeout(retoma, 1500);
  if(ui.auto===false && !filaAss){ filaAss = "-"; fila(true); }
  if(ui.auto===false || job && job.step<3) return;
  if(sync==="load") return void setTimeout(retoma, 1500);   // espera a lista dos outros aparelhos
  try{ await puxaConf(); }catch(e){ console.error("conferidas", e.code||e); }
  await fila(true);
  if(ui.auto===false || job && job.step<3) return;
  setTimeout(fila, 3000); const l = faltam(); if(checking){ if(checking.auto){ const t = new Set(filaC), n = l.filter(b=>!t.has(b) && !checking.vistos.has(b)); filaC.push(...n); checking.total += n.length; leve(); } return; }
  if(l.length) checkSites(l, true); else if(view==="buscar") draw();
}
function pausa(){ ui.auto = false; runId++; checking = null; filaC = []; try{ tela?.release(); }catch(e){} soltaConf(); persist(); draw(); fila(true); }
const hora = t => new Date(t).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
function confTxt(){ const c = checking; if(!c) return ""; const n = x => x.toLocaleString("pt-BR"), t = Date.now()-c.ini-c.parado, falta = c.done>=5 ? t/c.done*(c.total-c.done)/6e4 : 0;
  return `Conferindo site e Instagram: ${n(c.done)} de ${n(c.total)}. `+(c.volta?`O Claude pediu uma pausa. Volto sozinho às ${hora(c.volta)}.`:falta>90?`Neste ritmo, faltam cerca de ${n(Math.round(falta/60))} horas.`:falta?`Neste ritmo, faltam cerca de ${Math.max(1,Math.round(falta))} min.`:"Com o app fechado, sigo mais devagar."); }
const checkingHtml = () => checking ? `<div class="busy" role="status"><div class="spin"></div><span id="confTxt">${esc(confTxt())}</span><button class="btn sm" id="pausa" style="margin-left:auto">Pausar</button></div>` : "";

const L = (a,n) => Array.isArray(a) ? a.map(String).filter(Boolean).slice(0,n) : [];
async function research(b, quiet){
  const k = keyOf(b);
  saved[k] = Object.assign({biz:b, status:"novo", note:""}, saved[k]||{});
  saved[k].loading = true; draw(); if(!quiet) openSheet(k);
  try{
    const s = await getSample();
    const prompt = `Pesquise na web sobre este negócio local e prepare uma abordagem comercial.
Negócio: ${b.nome}
Endereço: ${b.endereco||"não informado"}
Cidade: ${placeOf(b)}
Site informado: ${cleanSite(b.site)||"nenhum encontrado até agora"}
Redes já conhecidas: ${socialsOf(b).map(x=>x.u).join(", ")||"nenhuma"}

ANTES DE TUDO, ${soPagina(b)?`esta empresa só tem uma página de ${pagTipo(b)} num serviço de terceiros, sem site próprio. Procure o site próprio e, se não achar, use esse fato na mensagem. Nunca diga que ela não tem nenhuma página. `:""}se nenhum site foi informado, procure o site próprio da empresa com pelo menos 3 buscas diferentes (nome e cidade; nome e "site oficial" ou ".com.br"; nome com telefone, bairro ou rede social). Site em Wix, WordPress ou Google Sites conta; rede social, Linktree, iFood e guias não contam. Se achar, preencha "site" e baseie a mensagem no site que existe. Só escreva que a empresa não tem site se fez essas buscas e nada apareceu; na dúvida, não toque nesse assunto.

Quem vai escrever: Felipe Bijani, criador de sites para pequenas empresas, que trabalha para clientes em vários lugares, para computador e celular.

Responda SOMENTE com um objeto JSON: {"telefone":"telefone com DDD visto em fonte atual, ou vazio","whatsapp":"WhatsApp com DDD, só se a fonte o apresentar como WhatsApp, ou vazio","fonteContato":"https:// onde viu o número, ou vazio","resumo":"2 a 3 frases sobre o que a empresa faz e como é vista","horario":"horário de funcionamento ou vazio","faixaPreco":"faixa de preço ou vazio","servicos":["até 6 serviços ou produtos principais"],"contatos":["WhatsApp, Instagram, Facebook, e-mail que você achou"],"elogios":["até 3 pontos que clientes elogiam, vindos de avaliações reais"],"reclamacoes":["até 3 queixas ou falhas que aparecem nas avaliações ou na presença online, se houver"],"problemas":["até 3 problemas reais da presença digital, cada um com no máximo 8 palavras, como não ter site, site lento ou desatualizado, informação diferente entre fontes, difícil achar preço ou horário, sem forma de agendar ou pedir online"],"diferencial":"o que a empresa tem de melhor, em uma frase","temSite":true, false ou null se tiver dúvida,"site":"https://... ou vazio","buscasSite":["buscas que você fez para achar o site"],"instagram":"link do perfil oficial ou vazio","facebook":"link ou vazio","tiktok":"link ou vazio","youtube":"link ou vazio","linkedin":"link ou vazio","atividadeRedes":"1 frase sobre se as redes estão ativas (posts recentes, seguidores) ou abandonadas, se você viu","oportunidade":"1 a 2 frases dizendo como um site ajudaria esta empresa, com base no que você achou","mensagem":"texto para WhatsApp","fontes":["https://..."]}
Regras da mensagem: português do Brasil, simpática e direta. São EXATAMENTE 2 linhas e no máximo 22 palavras no total. (1) O PROBLEMA: no máximo 9 palavras, com o nome da empresa e UM só problema real desta loja, visto pelo cliente, como 'K Fitness, não achei os preços de vocês.' ou 'LD Hair, não achei onde agendar online.' (2) Sempre esta linha: '${CONVITE}' Sem saudação, elogio, explicação, promessa ou crítica ofensiva. Use só fatos que você encontrou; nunca invente.`;
    const o = await s.json(prompt, {webSearch:true, modelTier:"default"});
    saved[k].r = {
      resumo:String(o.resumo||""), destaques:Array.isArray(o.destaques)?o.destaques.map(String).slice(0,5):[], temSite:!!o.temSite,
      horario:String(o.horario||""), faixaPreco:String(o.faixaPreco||""), diferencial:String(o.diferencial||""),
      servicos:L(o.servicos,6), contatos:L(o.contatos,6), elogios:L(o.elogios,3), reclamacoes:L(o.reclamacoes,3), problemas:L(o.problemas,3),
      site:cleanSite(o.site), instagram:String(o.instagram||""), atividadeRedes:String(o.atividadeRedes||""), oportunidade:String(o.oportunidade||""), mensagem:String(o.mensagem||""),
      fontes:Array.isArray(o.fontes)?o.fontes.map(String).filter(httpsOnly).slice(0,5):[]
    };
    saved[k].msg = saved[k].r.mensagem;
    if(saved[k].r.site) setSite(b, saved[k].r.site);
    if(soPagina(b)) saved[k].r.pag = true;
    delete saved[k].msgVelha;
    Object.assign(b, cleanSocials(b, o));
    if(!b.telefone || !b.whatsapp){ const c = cleanContact({telefone:b.telefone||o.telefone, whatsapp:b.whatsapp||o.whatsapp, fonteContato:b.fonteContato||o.fonteContato}); b.telefone=c.telefone; b.whatsapp=c.whatsapp; b.fonteContato=c.fonteContato; }
    delete saved[k].err;
  }catch(e){ if(saved[k]) saved[k].err = explain(e); }
  if(!saved[k]) return;   // foi excluída durante a pesquisa
  delete saved[k].loading; persist(); draw(); if(openK===k) openSheet(k);
}

/* ---------- base de empresas, nota e etapas ---------- */
const hoje = () => new Date().toISOString();
const dia = s => s ? new Date(s).toLocaleDateString("pt-BR") : "";
const all = () => Object.entries(saved);
const placeOf = b => b.cidade || ui.city;
// Nota de oportunidade de 0 a 100 para quem vende site. Regra fixa, sem adivinhação.
function scoreOf(b){
  const st = siteState(b), why = []; let s = 0;
  if(st==="sem"){ s+=45; why.push("não tem site"); } else if(st==="pag"){ s+=30; why.push("só tem página de "+pagTipo(b)); } else if(st==="ver"){ s+=20; why.push("site ainda não conferido"); } else { s+=5; why.push("já tem site"); }
  if(b.nota>=4.5){ s+=15; why.push("nota "+b.nota); } else if(b.nota>=4){ s+=10; why.push("nota "+b.nota); }
  if(b.avaliacoes>=100) s+=15; else if(b.avaliacoes>=30) s+=10; else if(b.avaliacoes>=5) s+=5;
  if(b.avaliacoes>=5) why.push(b.avaliacoes+" avaliações");
  if(waOf(b)){ s+=15; why.push("tem WhatsApp"); } else if(b.telefone){ s+=8; why.push("tem telefone"); } else why.push("sem contato confirmado");
  if(socialsOf(b).length){ s+=10; why.push("tem rede social"); }
  return {s:Math.min(100,s), why:why.join(", ")};
}
const scoreHtml = b => { const s=scoreOf(b).s; return `<div class="score ${s>=70?"hi":s>=45?"md":""}" title="Nota de oportunidade">${s}</div>`; };
const FOLLOW_DAYS = 3;
const due = v => v.status==="contatado" && v.contEm && Date.now()-new Date(v.contEm) > FOLLOW_DAYS*864e5;
function setStatus(k, st){
  const v = saved[k]; if(!v || v.status===st) return;
  v.status = st; if((st==="contatado"||st==="followup")) v.contEm = hoje();
  (v.hist = v.hist||[]).push({t:STATUS[st], at:hoje()}); persist();
}
function logWhats(k, onde="WhatsApp"){
  const v = saved[k]; if(!v) return;
  (v.hist = v.hist||[]).push({t:onde+" aberto", at:hoje(), w:1});
  if(v.status==="novo"){ setStatus(k,"contatado"); toast("Movida para Contato feito"); }
  else { if(v.status==="contatado") v.contEm = hoje(); persist(); }
  // espera o link abrir antes de redesenhar a tela
  setTimeout(()=>{ draw(); if(openK===k) openSheet(k); }, 400);
}
const whatsToday = () => all().reduce((n,[,v])=>n+(v.hist||[]).filter(h=>h.w && dia(h.at)===dia(hoje())).length,0);

/* ---------- telas ---------- */
let openK = null, sel = new Set(), bulk = null, bulkStop = false, mapEl = null;
const VIEWS = {painel:"Painel", buscar:"Buscar", empresas:"Empresas", campanhas:"Campanhas"};
const LANES = [["novo","Ainda sem contato","#74867b"],["contatado","Mensagem enviada","#3d8bd4"],["followup","Precisa de novo toque","#d9b96e"],["respondeu","A conversa começou","#8fd0b0"],["proposta","Valor na mesa","#b69ae0"],["fechado","Virou cliente","#2b9470"],["descartado","Não quis agora","#8a5a50"]];

function contactsHtml(b, k){
  if(saved[k]?.status==="bloqueado") return `<div class="contacts"><span class="ct">Pediu para não receber contato</span></div>`;
  const fc = httpsOnly(b.fonteContato) ? ` <a href="${esc(b.fonteContato)}" target="_blank" rel="noopener">fonte</a>` : "";
  const w = waOf(b), tel = b.telefone, parts = [];
  if(tel) parts.push(`<span class="ct"><b>Telefone</b> ${esc(tel)} <button class="cp" data-copy="${esc(tel)}">Copiar</button>${!w?fc:""}</span>`);
  if(w) parts.push(`<span class="ct"><b>WhatsApp</b> ${esc(fmtBR(w.n))} <a href="${esc(waUrl(b,saved[k]?.msg))}" data-wa="${esc(k)}" target="_blank" rel="noopener">Chamar</a>${fc}</span>`);
  if(!parts.length) parts.push(`<span class="ct">Sem telefone confirmado <a href="${esc(googleUrl(b,"telefone whatsapp"))}" target="_blank" rel="noopener">Procurar</a></span>`);
  return `<div class="contacts">${parts.join("")}</div>`;
}
function cardHtml(b, k, pick){
  const v = saved[k], st = v?.status;
  return `<div class="card ${siteState(b)==="sem"?"lead":""}" role="button" tabindex="0" data-k="${esc(k)}">
    <div class="m3" data-m3="${esc(k)}" title="Ver em 3D"></div>
    ${pick?`<label class="pick"><input type="checkbox" data-sel="${esc(k)}" aria-label="Selecionar ${esc(b.nome)}" ${sel.has(k)?"checked":""}></label>`:""}
    <div class="cb">
      <div><h3>${esc(b.nome)}</h3>
      <div class="meta">${b.nota?("Nota "+esc(b.nota)+(b.avaliacoes?" · "+esc(b.avaliacoes)+" avaliações":"")+" · "):""}${esc(b.endereco)||"Endereço não encontrado"}</div></div>
      ${contactsHtml(b,k)}
      ${socialsHtml(b)}
      <div class="tags">${siteTag(b)}${st&&st!=="novo"?'<span class="tag st">'+esc(STATUS[st])+'</span>':''}${v?.r?'<span class="tag st">Pesquisada</span>':''}${v?.loading?'<span class="tag">Pesquisando…</span>':''}</div>
    </div>
    ${scoreHtml(b)}
  </div>`;
}
const miniHtml = (k,v,txt) => `<button class="mini" data-k="${esc(k)}">${scoreHtml(v.biz)}<div><b>${esc(v.biz.nome)}</b><div class="meta">${esc(txt)}</div></div></button>`;
const stat = (n,l,hot) => `<div class="stat ${hot?"hot":""}"><b>${n}</b><span>${l}</span></div>`;

function painelHtml(){
  const a = all().filter(([,v])=>alvo(v.biz)||v.status!=="novo"), h = new Date().getHours(), n = f => a.filter(([,v])=>f(v)).length;
  if(!all().length) return `<div class="ph"><h2>${h<12?"Bom dia":h<18?"Boa tarde":"Boa noite"}, Felipe</h2><p>${sync==="load"?"Carregando sua lista…":"Sua base ainda está vazia. Escolha um ramo e uma cidade para trazer as primeiras empresas."}</p></div>
    <button class="btn main" data-go="buscar">Buscar empresas</button><button class="btn" id="help">Como usar</button>`;
  const ret = a.filter(([,v])=>v.status==="followup"||due(v)), top = a.filter(([,v])=>v.status==="novo").sort((x,y)=>scoreOf(y[1].biz).s-scoreOf(x[1].biz).s).slice(0,5), max = Math.max(1,...LANES.map(([s])=>n(v=>v.status===s)));
  return `<div class="ph"><h2>${h<12?"Bom dia":h<18?"Boa tarde":"Boa noite"}, Felipe</h2><p>${ret.length?ret.length+(ret.length===1?" empresa espera":" empresas esperam")+" um retorno seu.":"Nenhum retorno pendente hoje."}</p></div>
    <div class="kpis">${stat(n(v=>alvo(v.biz)),"Sem site e com telefone",1)}${stat(n(v=>v.status==="novo"),"Esperando contato")}${stat(n(v=>v.status!=="novo"),"Abordadas")}${stat(whatsToday(),"Abertas hoje")}${stat(n(v=>v.status==="fechado"),"Fechadas")}</div>
    <div class="two">
      <section class="panel"><h3>Funil</h3><div class="funnel">${LANES.map(([s,,c])=>{const q=n(v=>v.status===s);return `<div class="fr"><span>${esc(STATUS[s])}</span><div class="prog"><i style="width:${q/max*100}%;background:${c}"></i></div><b>${q}</b></div>`;}).join("")}</div></section>
      <div class="col">
        ${ret.length?`<section class="panel"><h3>Retornos para fazer</h3><div>${ret.slice(0,8).map(([k,v])=>miniHtml(k,v,"Último contato em "+(dia(v.contEm)||"data não registrada"))).join("")}</div></section>`:""}
        <section class="panel"><h3>Melhores para abordar</h3><div>${top.map(([k,v])=>miniHtml(k,v,scoreOf(v.biz).why)).join("")||'<p class="note">Nenhuma empresa esperando contato. Faça uma busca nova.</p>'}</div></section>
      </div>
    </div><button class="btn" id="help">Como usar</button>`;
}

function buscarHtml(){
  const j = job, run = j && j.step<3, step = (i,t) => `<span class="${j.step>i?"ok":j.step===i?"now":""}"><i></i>${t}</span>`;
  const list = shown(), pend = aConferir().length, cid4 = naCidade(), bs = daBase(), pinos = [...noMapa(), ...bs.filter(b=>!(ui.fora||[]).includes(b._c))], pos = pinos.map(posOf), semPos = pos.filter(p=>!p).length, aprox = pos.filter(p=>p?.aprox).length, comSite = results.filter(hasSite).length, soPag = results.filter(soPagina).length, total = bs.length+results.length, bSite = bs.filter(b=>b._c==="tem"||b._c==="pag").length, resto = results.filter(b=>falta(corDe(b))).length+bs.filter(b=>falta(b._c)).length,  cid = ui.city.trim()+", "+ui.uf, reg = (ui.bairro.trim()?ui.bairro.trim()+", ":"")+cid;
  return `<div class="ph"><h2>Buscar empresas</h2><p>Escolha o ramo e a cidade: o mapa mostra quem não tem site e tem telefone, com WhatsApp ou Instagram. Toque nas cores para ver as outras.</p></div>
  <div class="two mapfirst"><div class="col">
    <section class="panel">
      <div class="field"><label>Ramo</label><button class="btn pickbtn" id="allCats"><span>${esc(ui.cat)}</span><span class="note">Trocar (${CATS.length})</span></button></div>
      <div class="f2">
        <div class="field"><label for="uf">Estado</label><select id="uf">${UFS.map(s=>`<option ${s===ui.uf?"selected":""}>${s}</option>`).join("")}</select></div>
        <div class="field"><label for="city">Cidade</label><input class="plain" type="text" id="city" list="cities" placeholder="Ex.: Niterói" value="${esc(ui.city)}" autocomplete="off"><datalist id="cities">${cityNames(ui.uf).map(n=>`<option value="${esc(n)}">`).join("")}</datalist></div>
      </div>
      <div class="field"><label for="bairro">Bairro (opcional)</label><input class="plain" type="text" id="bairro" list="bairros" placeholder="Ex.: Icaraí" value="${esc(ui.bairro)}" autocomplete="off"><datalist id="bairros"></datalist></div>
      ${run?`<button class="btn" id="stop">Parar busca</button>`:`<button class="btn main" id="go">Buscar ${esc(ui.cat.toLowerCase())}</button>`}
      ${errMsg?`<div class="err" role="alert">${esc(errMsg)}</div>`:""}
    </section>
    ${j?`<section class="panel" role="status">
      <div class="sect">${run?"Buscando":j.stopped?"Busca parada":"Busca concluída"}<span>${esc(j.cat)} · ${esc(j.place)}</span></div>
      <div class="prog"><i style="width:${run?Math.min(90,Math.max(10,j.novas*3+(bs.length?40:0))):100}%"></i></div>
      <div class="steps">${step(0,"Pôr no mapa e procurar na web")}${step(1,"Salvar as novas")}${step(3,"Pronto")}</div>
      <div class="stats">${stat(total.toLocaleString("pt-BR"),"No mapa",1)}${stat(list.length,"Sem site")}${stat((comSite+bSite).toLocaleString("pt-BR"),"Têm site ou página")}${stat(resto.toLocaleString("pt-BR"),"A conferir")}</div>
      ${!run&&!results.length&&j.rep?`<p class="note">As empresas encontradas já estavam na sua base.</p>`:""}
      ${!run&&results.length&&!bs.length&&!list.length&&!j.stopped&&!errMsg?`<p class="note">Nenhuma empresa sem site e com contato confirmada aqui. Tente outro bairro ou um ramo parecido.</p>`:""}
      ${baseErro?`<p class="note">${esc(baseErro)}</p>`:""}${run?`<p class="note">O mapa já pode ser usado. Quando terminar de procurar, confiro o site de todas sozinho.</p>`:`<button class="btn" id="verGrupo">Ver na minha base</button>`}
    </section>`:""}
  </div>
  <div class="col">
    <div class="mapbox" id="mapbox"></div>
    ${cid4.length||bs.length?`<div class="leg" role="group" aria-label="Mostrar no mapa">${Object.entries(COR).map(([c,l])=>{ const n=cid4.filter(b=>corDe(b)===c).length+bs.filter(b=>b._c===c).length; return n?`<button data-cor="${c}" aria-pressed="${!(ui.fora||[]).includes(c)}"><i class="${c}"></i>${l} ${n.toLocaleString("pt-BR")}</button>`:""; }).join("")}</div>`:""}
    ${!run&&!checking&&(resto||pend)?`${ultima?`<div class="err" role="alert">${esc(ultima)}</div>`:""}<div class="row"><button class="btn main sm" id="segue">${ui.auto===false?"Continuar":"Começar"} a conferir ${(resto||pend).toLocaleString("pt-BR")} lojas</button></div>`:""}${!run?checkingHtml():""}
    ${pinos.length?`<p class="note">Aproxime o mapa para ver as ruas e os nomes. Toque no alfinete para abrir a loja, e nas cores para mostrar ou esconder. ${aprox?`Alfinete vazado: o endereço não tem número, então o ponto é aproximado (${aprox.toLocaleString("pt-BR")}). `:""}${semPos?`${semPos} sem local conhecido, só na lista.`:""}</p>`:""}
    <div class="row">${ui.city.trim()?`<a class="btn sm" id="gmReg" target="_blank" rel="noopener" href="${esc("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(ui.cat+" em "+reg))}">Abrir a região no Google Maps</a>`:""}
    ${list.length?`<a class="btn sm" target="_blank" rel="noopener" href="${esc(allMapsUrl())}">Ver ${list.length>10?"10 primeiras":"todas"} no Google Maps</a>`:""}</div>
  </div></div>
  ${list.length?`<div class="sect">Com Instagram e sem site<span>${list.length}</span></div><div class="list">${list.map(b=>cardHtml(b,keyOf(b))).join("")}</div>`:""}`;
}

function filtered(){
  const q = norm2(ui.q), s = ui.fSt;
  return all().filter(([k,v])=>{ const b=v.biz;
    return naAba(b) && (!ui.grupo||v.grupo===ui.grupo) && (!q||norm2(b.nome+" "+b.endereco).includes(q)) && (!s||v.status===s);
  }).sort((x,y)=>scoreOf(y[1].biz).s-scoreOf(x[1].biz).s);
}
const opt = (v,l,cur) => `<option value="${esc(v)}" ${v===(cur||"")?"selected":""}>${esc(l)}</option>`;
function empresasHtml(){
  const t = all(), nSem = t.filter(([,v])=>alvo(v.biz)).length, nPag = t.filter(([,v])=>soPagina(v.biz)&&temTel(v.biz)).length, pag = ui.aba==="pag", a = t.filter(([,v])=>naAba(v.biz)), f = filtered(), groups = {}; [...sel].forEach(k=>{ if(!saved[k]||!naAba(saved[k].biz)) sel.delete(k); }); a.forEach(([,v])=>{ if(v.grupo) groups[v.grupo]=(groups[v.grupo]||0)+1; });
  const pend = t.filter(([,v])=>pendente(v.biz)).length, fora = t.length-nSem-nPag;
  if(ui.grupo && !groups[ui.grupo]){ ui.grupo = ""; return empresasHtml(); }
  if(!t.length) return `<div class="ph"><h2>Empresas</h2></div><div class="empty">${sync==="load"?"Carregando sua lista…":"Sua base está vazia. Tudo o que você buscar fica guardado aqui."}</div><button class="btn main" data-go="buscar">Buscar empresas</button>`;
  return `<div class="ph"><h2>Empresas</h2><p>${pag?"Têm página de pedidos ou de agendamento, mas não um site próprio.":"Sem site e com telefone, da maior para a menor oportunidade."}${fora?` ${fora} ${fora===1?"ficou escondida":"ficaram escondidas"}.`:""}</p></div>
    <div class="seg" role="group" aria-label="Grupo de lojas"><button data-aba="sem" aria-pressed="${!pag}">Sem site (${nSem})</button><button data-aba="pag" aria-pressed="${pag}">Página de pedidos (${nPag})</button></div>
    <div class="chips"><button class="chip" data-grupo="" aria-pressed="${!ui.grupo}">Todas ${a.length}</button>${Object.entries(groups).map(([g,n])=>`<button class="chip" data-grupo="${esc(g)}" aria-pressed="${g===ui.grupo}">${esc(g)} ${n}</button>`).join("")}</div>
    <div class="tools"><input class="plain" type="text" id="q" placeholder="Nome ou endereço" aria-label="Procurar por nome ou endereço" value="${esc(ui.q)}">
      <div class="f3"><select id="fSt" aria-label="Etapa">${opt("","Etapa",ui.fSt)+Object.entries(STATUS).map(([s,l])=>opt(s,l,ui.fSt)).join("")}</select></div></div>
    ${checkingHtml()}${bulk?`<div class="busy" role="status"><div class="spin"></div><span>Pesquisando ${bulk.done+1} de ${bulk.total}</span><button class="btn sm" id="bulkStop" style="margin-left:auto">Parar</button></div>`:""}
    <div class="row"><button class="btn sm" id="selAll">${f.length&&f.every(([k])=>sel.has(k))?"Limpar seleção":"Selecionar "+f.length}</button><button class="btn sm" id="csv">Exportar planilha</button>${pend&&!checking&&!(job&&job.step<3)?`<button class="btn sm" id="recheck">Conferir ${pend} sem certeza</button>`:""}</div>
    ${f.length?`<div class="list">${f.map(([k,v])=>cardHtml(v.biz,k,true)).join("")}</div>`:`<div class="empty">${a.length?"Nenhuma empresa com esses filtros.":pag?"Nenhuma loja só com página de pedidos ainda.":"Nenhuma empresa sem site e com contato confirmada ainda."}</div>`}
    ${sel.size?`<div class="actbar"><b>${sel.size} ${sel.size===1?"selecionada":"selecionadas"}</b><button class="btn main sm" id="toCamp">Pôr em campanha</button><button class="btn sm" id="bulk" ${bulk?"disabled":""}>Pesquisar e escrever</button></div>`:""}`;
}

function campanhasHtml(){
  const c = camps.find(x=>x.id===ui.camp);
  if(!c) return `<div class="ph"><h2>Campanhas</h2><p>Um quadro para cada grupo de empresas que você está abordando.</p></div>
    ${camps.length?`<div class="list">${camps.map(x=>{ const m=all().filter(([,v])=>v.camp===x.id); return `<button class="card" data-camp="${esc(x.id)}"><div class="cb"><h3>${esc(x.nome)}</h3><div class="meta">${m.length} ${m.length===1?"empresa":"empresas"} · ${m.filter(([,v])=>["respondeu","proposta","fechado"].includes(v.status)).length} responderam · ${m.filter(([,v])=>v.status==="fechado").length} fechadas</div></div></button>`; }).join("")}</div>`
    :`<div class="empty">Nenhuma campanha ainda. Em Empresas, selecione algumas e toque em “Pôr em campanha”.</div>`}
    <button class="btn main" data-go="empresas">Escolher empresas</button>`;
  const m = all().filter(([,v])=>v.camp===c.id), h = whatsToday();
  return `<div class="ph"><h2>${esc(c.nome)}</h2><p>${m.length} ${m.length===1?"empresa":"empresas"}. Arraste os cartões ou troque a etapa em cada um.</p></div>
    <div class="row"><button class="btn sm" data-camp="">Todas as campanhas</button><button class="btn sm" id="campDel">Excluir campanha</button></div>
    <p class="note">${h} ${h===1?"conversa aberta":"conversas abertas"} hoje.${h>=20?" Pare por hoje: muitas mensagens para números novos podem bloquear o seu WhatsApp.":" Mande aos poucos, até umas 20 por dia, para não arriscar o seu número."}</p>
    <div class="board" tabindex="0" aria-label="Etapas da campanha">${LANES.map(([s,d,col])=>{ const it=m.filter(([,v])=>v.status===s); return `<section class="lane" data-lane="${s}" style="--lc:${col}"><h3>${esc(STATUS[s])}<span>${it.length}</span></h3><small>${d}</small>
      ${it.map(([k,v])=>`<article class="kc" draggable="true" data-drag="${esc(k)}"><button class="nm" data-k="${esc(k)}">${esc(v.biz.nome)}</button><div class="meta">Oportunidade ${scoreOf(v.biz).s} · ${esc(placeOf(v.biz))}${v.contEm?" · contato em "+dia(v.contEm):""}</div>${due(v)?'<span class="tag hot">Hora de retomar</span>':""}
        ${waOf(v.biz)?`<a class="btn sm" data-wa="${esc(k)}" target="_blank" rel="noopener" href="${esc(waUrl(v.biz,v.msg))}">${v.msg?"Enviar mensagem":"Abrir WhatsApp"}</a>`:igBtn(k,v)}
        <select data-stage="${esc(k)}" aria-label="Etapa de ${esc(v.biz.nome)}">${stageOpts(v.status)}</select></article>`).join("")}</section>`; }).join("")}</div>`;
}
const stageOpts = cur => Object.entries(STATUS).map(([s,l])=>`<option value="${s}" ${s===cur?"selected":""}>${esc(l)}</option>`).join("");

function draw(){
  const el = $("#screen"), f = document.activeElement, id = f && el.contains(f) ? f.id : "", s = id && f.selectionStart, sx = $(".board")?.scrollLeft, cx = $(".chips")?.scrollLeft;
  if(mapEl) mapEl.remove();
  if(sync!=="load" && garanteMsg()) persist();
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-current", b.dataset.go===view?"page":"false"));
  el.innerHTML = `<div class="page">${{painel:painelHtml,buscar:buscarHtml,empresas:empresasHtml,campanhas:campanhasHtml}[view]()}</div>`;
  if(sx && $(".board")) $(".board").scrollLeft = sx;
  if(cx && $(".chips")) $(".chips").scrollLeft = cx;
  if(id && document.getElementById(id)){ const n=document.getElementById(id); n.focus({preventScroll:true}); if(n.type==="text") try{ n.setSelectionRange(s,s); }catch(e){} }
  if(view==="buscar") drawMap();
  miniaturas();
}
function go(v, keep){ view = VIEWS[v]?v:"painel"; if(!keep) history.replaceState(null,"","#"+view); draw(); $("#screen").scrollTop = 0; }

/* ---------- mapa: divisas dos municípios (IBGE) e pinos ---------- */
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
let geo = {}, map = null, ufLayer = null, ufShown = "", bairroLayer = null, bairroShown = "", pinLayer = null, labelLayer = null, lojasLayer = null, fitKey = "";
// um arquivo de divisas por estado, baixado só quando o estado é escolhido
async function loadGeo(uf){
  if(geo[uf]) return; geo[uf] = [];
  try{
    const t = await (await fetch("mapa/"+uf+".json")).json();
    geo[uf] = topojson.feature(t, Object.values(t.objects)[0]).features.map(f=>Object.assign(f,{b:L_.geoJSON(f).getBounds()})).filter(f=>f.b.isValid());
    if(view==="buscar" && uf===ui.uf) draw();
  }catch(e){ console.error("mapa", e); }
}
// bairros do Censo 2022 (IBGE); em São Paulo e Campinas são os distritos, em Brasília e Goiânia as regiões
let geoB = {};
async function loadBairros(uf){
  if(geoB[uf]) return; geoB[uf] = {};
  try{
    const t = await (await fetch("bairros/"+uf+".json")).json(), porCidade = {};
    topojson.feature(t, Object.values(t.objects)[0]).features.forEach(f=>{ f.b = L_.geoJSON(f).getBounds(); if(f.b.isValid()) (porCidade[f.properties.m] = porCidade[f.properties.m]||[]).push(f); });
    geoB[uf] = porCidade; if(view==="buscar" && uf===ui.uf) draw();
  }catch(e){ console.error("bairros", e); }
}
const bairrosDe = (uf,city) => { const c = findCity(uf,city); return c && geoB[uf]?.[c.properties.id] || []; };
const findBairro = (uf,city,name) => norm(name) ? bairrosDe(uf,city).find(f=>norm(f.properties.n)===norm(name)) : null;
// bairro citado no endereço; fica com o nome mais longo ("Jardim Icaraí" ganha de "Icaraí")
function bairroNoTexto(uf, city, txt){
  const partes = String(txt||"").split(/[,;()\u2013\u2014]|\s-\s|-(?=\s)/).map(norm);
  return bairrosDe(uf,city).filter(f=>partes.includes(norm(f.properties.n))).sort((a,b)=>b.properties.n.length-a.properties.n.length)[0];
}
const polys = f => f.geometry.type==="Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
function dentro(lon, lat, f){
  return polys(f).some(rs=>rs.reduce((c,r)=>{ for(let i=0,j=r.length-1;i<r.length;j=i++) if((r[i][1]>lat)!==(r[j][1]>lat) && lon<(r[j][0]-r[i][0])*(lat-r[i][1])/(r[j][1]-r[i][1])+r[i][0]) c=!c; return c; }, false));
}
// ponto fixo dentro da área, escolhido pelo nome: a mesma empresa cai sempre no mesmo lugar
function pontoEm(f, semente){
  const s=f.b.getSouthWest(), n=f.b.getNorthEast(), c=f.b.getCenter();
  if(!semente && dentro(c.lng,c.lat,f)) return {lat:c.lat, lon:c.lng};
  for(let i=0;i<200;i++){ const h=hash(semente+"#"+i), x=parseInt(h.slice(0,8),16)/2**32, y=parseInt(h.slice(8),16)/2**32, lon=s.lng+(n.lng-s.lng)*(.1+.8*x), lat=s.lat+(n.lat-s.lat)*(.1+.8*y); if(dentro(lon,lat,f)) return {lat,lon}; }
  return {lat:c.lat, lon:c.lng};
}
// posição no mapa: o número da rua, depois a rua, depois o bairro. "aprox" diz o que falta
let posVer = 0; const posMem = new Map(), ondeDe = b => b.ondeFica || b.endereco;
const cidadeDe = b => /^(.*), ([A-Z]{2})$/.exec(b.cidade||"");
function noCenso(b){ const m = cidadeDe(b); return m && !b.base || b.ondeFica ? Enderecos.acha(m[2],m[1],ondeDe(b),b.bairro) : null; }
function exata(b){ if(b.base && b.nivel===1) return {lat:b.lat, lon:b.lon}; const e = noCenso(b); return e?.nivel==="numero" ? {lat:e.lat, lon:e.lon} : null; }
function posOf(b){ const k = keyOf(b)+"|"+(b.ondeFica||""), t = posMem.get(k); if(t && t.v===posVer) return t.p; const p = calcPos(b); posMem.set(k,{v:posVer,p}); return p; }
function calcPos(b){
  const x = exata(b); if(x) return x;
  const e = noCenso(b), par = baseLigada() && !b.base ? parBase(b, e) : null;
  if(par?.nivel===1) return {lat:par.lat, lon:par.lon};
  if(e) return {lat:e.lat, lon:e.lon, aprox:e.rua};
  const q = par?.lat!=null ? par : b.lat!=null && b.lon!=null ? b : null; if(q) return {lat:q.lat, lon:q.lon, aprox:"região"};
  const m = cidadeDe(b); if(!m) return null;
  const f = findBairro(m[2],m[1],b.bairro) || bairroNoTexto(m[2],m[1],ondeDe(b)) || findBairro(m[2],m[1],b.regiao);
  if(f) return {...pontoEm(f, keyOf(b)), aprox:f.properties.n};
  const c = findCity(m[2],m[1]); return c ? {...pontoEm(c, keyOf(b)), aprox:c.properties.name} : null;
}
// endereços do Censo e base da cidade escolhida: chegam uma vez e redesenham o mapa
let censoK = "", baseK = "";
function carregaCidade(){
  const c = findCity(ui.uf,ui.city)?.properties.name; if(!c) return; const k = ui.uf+"|"+c, muda = () => { posVer++; if(view==="buscar") draw(); };
  if(censoK!==k){ censoK = k; Enderecos.carrega(ui.uf,c).then(n=>{ if(n) muda(); }).catch(e=>{ console.error("endereços", e); if(censoK===k) censoK = ""; }); }
  if(ui.base && ui.base===baseKey() && baseL.k!==ui.base && baseK!==ui.base && !(job && job.step<3)){ baseK = ui.base; ligaBase().then(()=>{ muda(); retoma(); }).catch(e=>console.error("base", e)); }
}
const ufFeatures = uf => geo[uf] || [];
const cityNames = uf => ufFeatures(uf).map(f=>f.properties.name).sort((a,b)=>a.localeCompare(b,"pt-BR"));
// municípios criados depois do mapa ficam com o de onde saíram
const DENTRO_DE = {SCbalneariorincao:"icara",SCpescariabrava:"laguna",PAmojuidoscampos:"santarem",RSpintobandeira:"bentogoncalves",MSparaisodasaguas:"costarica",PInazaria:"teresina",RJbuzios:"armacaodosbuzios",RJparati:"paraty",SPembu:"embudasartes",SPmojimirim:"mogimirim"};
const findCity = (uf,name) => { const n = norm(name), k = DENTRO_DE[uf+n]||n; return ufFeatures(uf).find(f=>norm(f.properties.name)===k); };
// Descarta posição que cai fora da cidade buscada
function goodPos(b, uf, city){
  if(typeof b.lat!=="number" || typeof b.lon!=="number") return false;
  const f = findCity(uf,city); if(!f) return b.lat>-35&&b.lat<6&&b.lon>-75&&b.lon<-30;
  const m=.06, s=f.b.getSouthWest(), n=f.b.getNorthEast();   // folga de uns 6 km
  return b.lat>s.lat-m && b.lat<n.lat+m && b.lon>s.lng-m && b.lon<n.lng+m;
}
function drawMap(){
  loadGeo(ui.uf); loadBairros(ui.uf); carregaCidade();
  const box = $("#mapbox"); if(!box) return;
  if(typeof L_==="undefined"){ box.innerHTML='<div class="empty" style="border:0">O mapa não carregou. Feche e abra o app de novo.</div>'; return; }
  if(!mapEl){ mapEl = document.createElement("div"); }
  box.appendChild(mapEl);
  if(!map){
    map = L_.map(mapEl,{preferCanvas:true,zoomSnap:.5,minZoom:4,maxZoom:18}).setView([-15,-52],4);
    map.attributionControl.setPrefix("Leaflet").addAttribution("Divisas e endereços: IBGE, Ipea").addAttribution("Lojas: © Overture Maps Foundation");
    lojasLayer = new (camadaLojas(L_))().addTo(map); lojasLayer.ruas = (...x)=>Enderecos.ruasEm(ui.uf,ui.city,...x); map.on("click", e=>tocaMapa(e.containerPoint, 14));
    pinLayer = L_.layerGroup().addTo(map); labelLayer = L_.layerGroup().addTo(map);
    map.on("moveend", drawLabels); const longe = () => map.getContainer().classList.toggle("longe", map.getZoom()<13); map.on("zoomend", longe); longe();
  }
  map.invalidateSize();
  if(ufFeatures(ui.uf).length && ufShown!==ui.uf+norm(ui.city)){
    ufShown = ui.uf+norm(ui.city); if(ufLayer) ufLayer.remove();
    ufLayer = L_.geoJSON(ufFeatures(ui.uf),{interactive:false,style:f=>norm(f.properties.name)===norm(ui.city)?{color:"#2b9470",weight:2.5,fillColor:"#17543e",fillOpacity:.45}:{color:"#33443c",weight:1,fillColor:"#141d19",fillOpacity:1}}).addTo(map);
  }
  const lista = bairrosDe(ui.uf,ui.city), alvoB = findBairro(ui.uf,ui.city,ui.bairro), c = findCity(ui.uf,ui.city), bk = ufShown+"|"+lista.length+"|"+norm(ui.bairro);
  if(bk!==bairroShown){ bairroShown = bk; if(bairroLayer) bairroLayer.remove();
    bairroLayer = L_.geoJSON(lista,{interactive:false,style:f=>f===alvoB?{color:"#8fd0b0",weight:3,fillColor:"#1f7a58",fillOpacity:.45}:{color:"#2f6a53",weight:1,fillOpacity:0}}).addTo(map);
    if(alvoB) L_.geoJSON(alvoB,{interactive:false,style:{color:"#8fd0b0",weight:3,fill:false}}).addTo(bairroLayer);
    const dl = $("#bairros"); if(dl) dl.innerHTML = lista.map(f=>f.properties.n).sort((a,b)=>a.localeCompare(b,"pt-BR")).map(n=>`<option value="${esc(n)}">`).join("");
  } else { const dl = $("#bairros"); if(dl && !dl.children.length) dl.innerHTML = lista.map(f=>f.properties.n).sort((a,b)=>a.localeCompare(b,"pt-BR")).map(n=>`<option value="${esc(n)}">`).join(""); }
  pinLayer.clearLayers();
  const pts = noMapa().map(b=>({b,p:posOf(b)})).filter(x=>x.p), fora = ui.fora||[], db = daBase().filter(b=>!fora.includes(b._c)).map(b=>({b,p:posOf(b),c:b._c})).filter(x=>x.p);
  lojasLayer.pontos = db; pinos = pts;
  pts.forEach(({b,p})=>L_.marker([p.lat,p.lon],{title:b.nome+", "+COR[corDe(b)].toLowerCase()+(p.aprox?" (posição aproximada, "+p.aprox+")":""),alt:b.nome,zIndexOffset:scoreOf(b).s,icon:L_.divIcon({className:"",iconSize:[34,34],iconAnchor:[17,41],html:`<span class="pin ${corDe(b)} ${p.aprox?"aprox":""}"><b>${scoreOf(b).s}</b></span>`})}).on("click",e=>tocaMapa(map.latLngToContainerPoint(e.latlng), 8, b)).addTo(pinLayer));
  // antes dos resultados, um alfinete marca o lugar escolhido
  const area = alvoB || c;
  if(!pts.length && !db.length && area){ const p = pontoEm(area,""); L_.marker([p.lat,p.lon],{interactive:false,keyboard:false,icon:L_.divIcon({className:"",iconSize:[34,34],iconAnchor:[17,41],html:'<span class="pin lugar"><b></b></span>'})}).addTo(pinLayer); }
  const key = bk+"|"+(db.length?baseL.k:pts.length);
  if(key!==fitKey){ fitKey = key;
    if(db.length && !alvoB){ const q = (c,f) => { const o = db.map(x=>x.p[c]).sort((a,b)=>a-b); return o[Math.min(o.length-1,Math.floor(o.length*f))]; }; map.fitBounds(L_.latLngBounds([q("lat",.02),q("lon",.02)],[q("lat",.98),q("lon",.98)]).pad(.06),{maxZoom:15,animate:false}); }
    else if(db.length) map.fitBounds(alvoB.b.pad(.05),{animate:false});
    else if(pts.length){ const at = new Set(results.map(keyOf)), da = pts.filter(x=>at.has(keyOf(x.b))), lim = L_.latLngBounds((da.length?da:pts).map(x=>[x.p.lat,x.p.lon])); map.fitBounds(alvoB?lim.extend(alvoB.b).pad(.08):lim.pad(.3),{maxZoom:15,animate:false}); }
    else if(area) map.fitBounds(alvoB?area.b.pad(.25):area.b,{animate:false}); else if(ufLayer) map.fitBounds(ufLayer.getBounds(),{animate:false}); }
  drawLabels(); lojasLayer.pinta();
}
// toque no mapa: abre a loja; com várias no mesmo ponto, mostra a lista ou aproxima
let pinos = [];
function tocaMapa(pt, folga, b){
  const l = [...pinos.map(x=>{ const p = map.latLngToContainerPoint([x.p.lat,x.p.lon]); return {b:x.b, d:b?Math.hypot(p.x-pt.x,p.y-pt.y):Math.hypot(p.x-pt.x,p.y-24-pt.y)}; }).filter(x=>x.d<=folga), ...lojasLayer.perto(b?{x:pt.x,y:pt.y-lojasLayer.raio()*1.5}:pt, folga)];
  if(b){ const i = l.findIndex(x=>x.b===b); if(i>=0) l.unshift(...l.splice(i,1)); else l.unshift({b,d:0}); }
  if(!l.length) return map.closePopup();
  const abre = x => { map.closePopup(); tresD = keyOf(x); openCard(tresD); }, ll = map.containerPointToLatLng(pt);
  if(l.length===1 || (!b && l[0].d<4 && l[1].d>10)) return abre(l[0].b);
  if(l.length>8 && map.getZoom()<17) return map.setView(ll, Math.min(18,map.getZoom()+(l.length>40?3:2)));
  const el = document.createElement("div"); el.className = "varias"; el.innerHTML = `<b>${l.length} lojas neste ponto</b>`+l.slice(0,60).map((x,i)=>`<button data-i="${i}"><i class="${corDe(x.b)}"></i><span>${esc(x.b.nome)}<small>${esc(ondeDe(x.b)||"")}</small></span></button>`).join("");
  el.onclick = e=>{ const q = e.target.closest("button"); if(q) abre(l[+q.dataset.i].b); };
  L_.popup({maxWidth:270,minWidth:220,autoPanPadding:[12,12]}).setLatLng(ll).setContent(el).openOn(map);
}
function drawLabels(){
  if(!labelLayer) return; labelLayer.clearLayers(); const vw = map.getBounds(), z = map.getZoom();
  ufFeatures(ui.uf).filter(f=>vw.intersects(f.b)).forEach(f=>{
    const on = norm(f.properties.name)===norm(ui.city), a = map.latLngToLayerPoint(f.b.getNorthWest()), b = map.latLngToLayerPoint(f.b.getSouthEast());
    if(on && bairrosDe(ui.uf,ui.city).length && z>=12) return;
    if(!on && (z<8 || b.x-a.x < f.properties.name.length*8)) return;
    L_.marker(f.b.getCenter(),{interactive:false,keyboard:false,icon:L_.divIcon({className:"",iconSize:[0,0],html:`<div class="mlabel ${on?"on":""}">${esc(f.properties.name)}</div>`})}).addTo(labelLayer);
  });
  if(z<16) bairrosDe(ui.uf,ui.city).filter(f=>vw.intersects(f.b)).forEach(f=>{
    const n = f.properties.n, on = norm(n)===norm(ui.bairro), a = map.latLngToLayerPoint(f.b.getNorthWest()), b = map.latLngToLayerPoint(f.b.getSouthEast());
    if(!on && b.x-a.x < n.length*6.5) return;
    const p = pontoEm(f,""); L_.marker([p.lat,p.lon],{interactive:false,keyboard:false,icon:L_.divIcon({className:"",iconSize:[0,0],iconAnchor:[0,-8],html:`<div class="mlabel ${on?"on":""}">${esc(n)}</div>`})}).addTo(labelLayer);
  });
}
function allMapsUrl(){
  const q = r => encodeURIComponent(r.nome+" "+(r.endereco||placeOf(r))), l = shown().slice(0,10);
  if(l.length===1) return mapsUrl(l[0]);
  const mid = l.slice(1,-1).map(q).join("%7C");
  return "https://www.google.com/maps/dir/?api=1&travelmode=driving&origin="+q(l[0])+"&destination="+q(l[l.length-1])+(mid?"&waypoints="+mid:"");
}

/* ---------- campanhas, pesquisa em lote e planilha ---------- */
function openCamp(keys){
  openK = null;
  $("#sheet").innerHTML = `<div class="grab"></div><h2>Pôr em campanha</h2><p class="note">${keys.length} ${keys.length===1?"empresa":"empresas"}. Quem já está em outra campanha muda para esta.</p>
    ${camps.length?`<div class="field"><label for="cSel">Campanha</label><select id="cSel"><option value="">Criar uma nova</option>${camps.map(c=>`<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join("")}</select></div>`:""}
    <div class="field" id="cNew"><label for="cNome">Nome da nova campanha</label><input class="plain" type="text" id="cNome" value="${esc(ui.grupo||"")}" placeholder="Ex.: Muay thai Niterói"></div>
    <div class="row"><button class="btn main sm" id="cOk">Adicionar</button><button class="btn sm" id="cNo">Cancelar</button></div>`;
  $("#scrim").classList.remove("hidden");
  $("#cSel")?.addEventListener("change", e=>$("#cNew").classList.toggle("hidden",!!e.target.value));
  $("#cNo").onclick = closeSheet;
  $("#cOk").onclick = ()=>{
    let id = $("#cSel")?.value; const nome = $("#cNome").value.trim();
    if(!id){ if(!nome){ toast("Dê um nome para a campanha"); return; } id = "c"+Date.now(); camps.push({id,nome}); }
    keys.forEach(k=>{ if(saved[k]) saved[k].camp = id; });
    sel.clear(); ui.camp = id; persist(); closeSheet(); go("campanhas");
  };
}
async function runBulk(keys){
  if(bulk) return; bulk = {done:0,total:keys.length}; bulkStop = false;
  for(const k of keys){
    if(bulkStop) break;
    if(saved[k] && !saved[k].r && !saved[k].loading){ await research(saved[k].biz, true); if(saved[k]?.err){ toast(saved[k].err); break; } }
    bulk.done++; if(bulk.done<bulk.total) draw();
  }
  bulk = null; draw();
}
async function exportCsv(){
  const list = sel.size ? all().filter(([k])=>sel.has(k)) : filtered();
  if(!list.length){ toast("Nenhuma empresa para exportar"); return; }
  const c = v => { let s=String(v??""); if(/^[=+\-@\t]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; };
  const rows = [["Empresa","Oportunidade","Etapa","Site","Telefone","WhatsApp","Nota","Avaliações","Endereço","Cidade","Grupo","Redes","Anotações","Mensagem"]].concat(list.map(([,v])=>{ const b=v.biz; return [b.nome,scoreOf(b).s,STATUS[v.status],hasSite(b)?cleanSite(b.site):{sem:"Sem site",ver:"A conferir"}[siteState(b)],b.telefone,waOf(b)?fmtBR(waOf(b).n):"",b.nota,b.avaliacoes,b.endereco,placeOf(b),v.grupo,socialsOf(b).map(x=>x.u).join(" "),v.note,v.msg]; }));
  try{ const d = await claude.use("downloads"); if(!d) throw 0; await d.save({filename:"empresas.csv", data:"\ufeff"+rows.map(r=>r.map(c).join(";")).join("\r\n")}); }
  catch(e){ toast("A planilha não foi salva. Tente de novo e aceite o aviso."); }
}

/* ---------- ficha, ajustes e ramos ---------- */
function openSheet(k){
  const v = saved[k]; if(!v) return; openK = k; const bl = v.status==="bloqueado", sc = scoreOf(v.biz), keep = $("#sheet").dataset.k===k ? $("#sheet").scrollTop : 0;
  const b = v.biz, r = v.r;
  const wa = waUrl(b, v.msg||"");
  const msgBox = `<div class="box"><h4>Mensagem pronta (você pode editar)</h4>${v.msgVelha?`<p class="err" role="alert">Achei um site desta empresa depois de escrever a mensagem. Toque em “Gerar outra” antes de enviar.</p>`:""}<textarea id="msg">${esc(v.msg)}</textarea>
        <div class="row"><button class="btn main sm" id="mCopy">Copiar mensagem</button>${wa&&!bl?`<a class="btn sm" id="mWa" data-wa="${esc(k)}" target="_blank" rel="noopener" href="${esc(wa)}">Abrir no WhatsApp</a>`:bl?"":igBtn(k,v)}<button class="btn sm" id="mAgain">Gerar outra</button></div>
      </div>`;
  $("#sheet").innerHTML = `
    <div class="grab"></div>
    ${tresD===k?foto3dHtml(k):""}
    <div class="brand">${scoreHtml(b)}<h2>${esc(b.nome)}</h2></div><p class="why">Oportunidade ${sc.s} de 100: ${esc(sc.why)}.</p>
    <dl>
      <dt>Endereço</dt><dd>${esc(ondeDe(b))||"—"}</dd>
      <dt>Telefone</dt><dd>${esc(b.telefone)||"não encontrado"}</dd>
      <dt>WhatsApp</dt><dd>${waOf(b)?esc(fmtBR(waOf(b).n)):"não encontrado"}</dd>
      <dt>${soPagina(b)?"Página de "+pagTipo(b):"Site"}</dt><dd>${hasSite(b)?`<a href="${esc(cleanSite(b.site))}" target="_blank" rel="noopener">${esc(cleanSite(b.site))}</a>`:siteState(b)==="sem"?"Procurei e não achei site ("+esc(b.semSiteEm)+")":"Ainda não confirmado"}</dd>
      <dt>Situação</dt><dd>${b.fechada?"Parece fechada ("+esc(b.fechada)+")":b.base&&!b.abertaEm?"Ainda não confirmei se está aberta":"Funcionando"}${b.talvez?`. Academia de luta: o nome não diz se tem ${esc(b.talvez.toLowerCase())}`:""}${b.evidencia?": "+esc(b.evidencia):""}${httpsOnly(b.fonte)?` <a href="${esc(b.fonte)}" target="_blank" rel="noopener">ver fonte</a>`:""}</dd>
      <dt>Nota</dt><dd>${b.nota?esc(b.nota)+(b.avaliacoes?" ("+esc(b.avaliacoes)+" avaliações)":""):"—"}</dd>
      <dt>Redes</dt><dd>${socialsOf(b).length?socialsHtml(b):"nenhuma encontrada"}${r?.atividadeRedes?`<div class="note" style="margin-top:6px">${esc(r.atividadeRedes)}</div>`:""}</dd>
    </dl>
    <div class="row">${!bl&&digits(b.telefone||b.whatsapp)?`<button class="btn main sm" data-copy="${esc(fmtBR(full55(digits(b.telefone||b.whatsapp))))}">Copiar número</button>`:""}${!bl&&waOf(b)?`<a class="btn main sm" data-wa="${esc(k)}" target="_blank" rel="noopener" href="${esc(waUrl(b))}">WhatsApp</a>`:""}${bl?"":igBtn(k,v,"btn main sm")}</div>
    <div class="row"><a class="btn sm" target="_blank" rel="noopener" href="${esc(mapsUrl(b))}">Google Maps</a><a class="btn sm" target="_blank" rel="noopener" href="${esc(googleUrl(b))}">Pesquisar</a>${tresD===k?"":`<button class="btn sm" id="ver3d">Ver em 3D</button>`}${hasSite(b)&&!soPagina(b)?"":`<button class="btn sm" id="achei">Achei um site</button>`}${siteState(b)==="ver"?`<button class="btn sm" id="confere1">Conferir agora se tem site</button>`:""}</div>
    <div class="hidden" id="acheiBox"><div class="field"><label for="acheiUrl">Endereço do site</label><input class="plain" type="text" id="acheiUrl" inputmode="url" placeholder="Ex.: www.loja.com.br"></div><button class="btn main sm" id="acheiOk">Salvar e tirar da lista</button></div>
    ${v.loading?`<div class="busy"><div class="spin"></div>Pesquisando sobre a empresa e escrevendo a mensagem…</div>`:""}
    ${v.err?`<div class="err" role="alert">${esc(v.err)}</div>`:""}
    ${!v.loading&&!r?`<button class="btn main" id="doResearch">Pesquisar mais e personalizar a mensagem</button>${v.msg!=null&&!bl?msgBox:""}`:""}
    ${r?`
      <div class="box"><h4>Sobre a empresa</h4><p>${esc(r.resumo)}</p>${r.diferencial?`<p class="note">Diferencial: ${esc(r.diferencial)}</p>`:""}
        <dl>${r.horario?`<dt>Horário</dt><dd>${esc(r.horario)}</dd>`:""}${r.faixaPreco?`<dt>Preço</dt><dd>${esc(r.faixaPreco)}</dd>`:""}${r.servicos.length?`<dt>Serviços</dt><dd>${r.servicos.map(esc).join(", ")}</dd>`:""}${r.contatos.length?`<dt>Contatos</dt><dd>${r.contatos.map(esc).join(" · ")}</dd>`:""}</dl></div>
      ${r.problemas.length?`<div class="box opp"><h4>Problemas que achei</h4><ul>${r.problemas.map(d=>`<li>${esc(d)}</li>`).join("")}</ul></div>`:""}
      ${(r.elogios.length||r.reclamacoes.length)?`<div class="box"><h4>O que os clientes dizem</h4>${r.elogios.length?`<ul>${r.elogios.map(d=>`<li>${esc(d)}</li>`).join("")}</ul>`:""}${r.reclamacoes.length?`<p class="note">Queixas:</p><ul>${r.reclamacoes.map(d=>`<li>${esc(d)}</li>`).join("")}</ul>`:""}</div>`:""}
      ${r.oportunidade?`<div class="box"><h4>Como um site ajuda</h4><p>${esc(r.oportunidade)}</p></div>`:""}
      ${msgBox}
      <div class="box"><h4>Link para o cliente</h4>
        <p class="note">Uma página de apresentação com o nome da empresa e botões que abrem o WhatsApp com você. Envie por mensagem ou e-mail. Se o cliente não abrir o link, converse direto pelo WhatsApp dele.</p>
        <div class="lk" id="lkUrl">${esc(clientLink(b))}</div>
        ${validBR(me)?"":`<p class="note" style="color:var(--brass)">Você ainda não salvou seu WhatsApp. Toque na engrenagem no topo para adicionar, senão o botão do cliente não abre a conversa.</p>`}
        <div class="row"><button class="btn sm" id="lkCopy">Copiar link</button><button class="btn sm" id="lkAdd">Colocar na mensagem</button></div>
      </div>
      ${r.fontes.length?`<p class="note">Fontes: ${r.fontes.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener" style="color:var(--mint)">${esc(new URL(u).hostname)}</a>`).join(" · ")}</p>`:""}
    `:""}
    <div class="box"><h4>Acompanhamento</h4>
      <div class="field"><label for="stat">Etapa</label><select id="stat">${stageOpts(v.status)}</select></div>
      <div class="field"><label for="camp">Campanha</label><select id="camp"><option value="">Nenhuma</option>${camps.map(c=>`<option value="${esc(c.id)}" ${c.id===v.camp?"selected":""}>${esc(c.nome)}</option>`).join("")}</select></div>
      <textarea id="note" style="min-height:80px" placeholder="Anotações (ex.: falei com o dono, retornar quarta)" aria-label="Anotações">${esc(v.note)}</textarea>
      ${(v.hist||[]).length?`<ul class="note">${v.hist.slice(-6).reverse().map(h=>`<li>${esc(h.t)} em ${esc(dia(h.at))}</li>`).join("")}</ul>`:""}
    </div>
    <div class="row"><button class="btn sm" id="close">Fechar</button><button class="btn sm" id="del">Excluir da base</button></div>`;
  $("#scrim").classList.remove("hidden"); $("#sheet").dataset.k = k; $("#sheet").scrollTop = keep;
  $("#achei")?.addEventListener("click", ()=>{ $("#acheiBox").classList.toggle("hidden"); $("#acheiUrl").focus(); });
  $("#confere1")?.addEventListener("click", e=>{ delete b.confEm; delete b.semIgEm; checkSites([b]); e.target.disabled = true; e.target.textContent = "Conferindo…"; });
  $("#acheiOk")?.addEventListener("click", ()=>{ const u = cleanSite($("#acheiUrl").value); if(!u) return toast("Cole o endereço do site da loja"); setSite(b, u); persist(); closeSheet(); draw(); toast("Saiu da lista: tem site"); });
  if(tresD===k){ liga3dFoto(k); mostra3d(k); } else $("#ver3d").onclick = ()=>{ tresD = k; openSheet(k); $("#sheet").scrollTop = 0; };
  const q = id => $("#sheet").querySelector(id);
  q("#close").onclick = closeSheet;
  q("#del").onclick = e=>{ if(e.target.dataset.ok){ apagaFoto(saved[k]?.fach?.foto); delete saved[k]; sel.delete(k); results = results.filter(x=>keyOf(x)!==k); persist(); closeSheet(); draw(); } else { e.target.dataset.ok = 1; e.target.textContent = "Toque de novo para excluir"; } };
  q("#stat").onchange = e=>{ setStatus(k,e.target.value); draw(); openSheet(k); };
  q("#camp").onchange = e=>{ v.camp=e.target.value; persist(); draw(); };
  q("#note").onchange = e=>{ v.note=e.target.value; persist(); };
  q("#doResearch")?.addEventListener("click", ()=>research(b));
  q("#mAgain")?.addEventListener("click", ()=>{ v.r=null; research(b); });
  q("#mCopy")?.addEventListener("click", ()=>copy(q("#msg").value));
  q("#lkCopy")?.addEventListener("click", ()=>copy(clientLink(b),"Link copiado"));
  q("#lkAdd")?.addEventListener("click", ()=>{ const ta=q("#msg"); if(!ta.value.includes(CLIENT_URL)){ ta.value = ta.value.trimEnd()+"\n\nPreparei uma página para vocês: "+clientLink(b); v.msg=ta.value; persist(); q("#msg").dispatchEvent(new Event("input")); toast("Link colocado na mensagem"); } });
  q("#msg")?.addEventListener("input", e=>{ v.msg=e.target.value; persist(); const a=q("#mWa"); if(a) a.href=waUrl(b,v.msg); });
}
function slugOf(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48).replace(/-+$/,""); }
function clientLink(b){ const n = validBR(me); return CLIENT_URL+"#l-"+slugOf(b.nome)+(n?"-w55"+n:""); }
function openSettings(){
  openK = null; $("#sheet").dataset.k = ""; $("#sheet").innerHTML = `<div class="grab"></div><h2>Ajustes</h2>
    <div class="field"><label for="meNum">Seu WhatsApp (com DDD)</label><input type="text" id="meNum" inputmode="tel" placeholder="(19) 99999-0000" value="${esc(me)}" style="padding-left:14px"></div>
    <p class="note">Esse número vai dentro do link que você manda para o cliente, para o botão "Conversar no WhatsApp" abrir a conversa com você.</p>
    <button class="btn" id="helpBtn">Como usar o Prospector</button>
    <div class="row"><button class="btn main sm" id="meSave">Salvar</button><button class="btn sm" id="meClose">Fechar</button></div>`;
  $("#scrim").classList.remove("hidden");
  $("#meClose").onclick = closeSheet; $("#helpBtn").onclick = openHelp;
  $("#meSave").onclick = ()=>{ const v=$("#meNum").value.trim(); if(v && !validBR(v)){ toast("Número inválido. Use DDD + número."); return; } me = v; persist(); closeSheet(); toast("Salvo"); };
}
function openHelp(){
  const p = [["Busque","Em Buscar, escolha ramo, estado e cidade. Todas as empresas encontradas entram no mapa, e o mapa mostra quem não tem site e tem contato. Depois o app confere uma por uma, e as sem site com WhatsApp ou Instagram vão para a lista. Deixe a tela aberta até terminar."],
    ["Escolha as melhores","Em Empresas, as notas mais altas ficam em cima. Nota alta quer dizer: bem avaliada e com contato. Um botão mostra as sem site e o outro as que só têm página de pedidos."],
    ["Peça a mensagem","Abra a empresa e a mensagem curta já está lá. Para uma mais pessoal, toque em “Pesquisar mais e personalizar a mensagem”. Leia e ajuste antes de mandar."],
    ["Monte uma campanha","Marque as empresas e toque em “Pôr em campanha”. Elas viram cartões em um quadro."],
    ["Envie","No cartão, toque em “Enviar mensagem”. O WhatsApp abre com o texto pronto e você aperta enviar. Se a empresa não tem WhatsApp, o botão “Mandar no Instagram” copia o texto e abre o perfil: toque em Mensagem e cole. Mande até umas 20 por dia."],
    ["Acompanhe","Mude a etapa quando a pessoa responder. Depois de 3 dias sem resposta, a empresa aparece no Painel para você retomar."]];
  openK = null; $("#sheet").dataset.k = "";
  $("#sheet").innerHTML = `<div class="grab"></div><h2>Como usar</h2><ol class="help">${p.map(([t,d])=>`<li><b>${t}</b><p>${d}</p></li>`).join("")}</ol>
    <p class="note">Sua lista aparece igual no celular e no computador quando você entra com a mesma conta do Claude. O texto embaixo do nome Prospector avisa se está tudo salvo.</p>
    <button class="btn main" id="helpOk">Entendi</button>`;
  $("#scrim").classList.remove("hidden"); $("#sheet").scrollTop = 0; $("#helpOk").onclick = closeSheet;
}
function openCard(k){ if(!saved[k]){ const b=results.find(x=>keyOf(x)===k)||baseL.l.find(x=>keyOf(x)===k); if(b){ if(b.base) guardaBase(b); else saved[k]={biz:b,status:"novo",note:""}; persist(); draw(); } } openSheet(k); }
const norm2 = s => String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function pickerList(q){
  const nq = norm2(q.trim()); let html = "", any = false;
  GROUPS.forEach(([g,items])=>{
    const f = items.filter(c=>!nq || norm2(c).includes(nq) || norm2(g).includes(nq));
    if(!f.length) return; any = true;
    html += `<div class="grp"><h4>${esc(g)}</h4><div class="wrapchips">${f.map(c=>`<button class="chip" aria-pressed="${c===ui.cat}" data-pick="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>`;
  });
  if(q.trim() && !CATS.some(c=>norm2(c)===nq)) html += `<div class="grp"><h4>Outro ramo</h4><div class="wrapchips"><button class="chip" data-pick="${esc(q.trim())}">Usar “${esc(q.trim())}”</button></div></div>`;
  return html || '<div class="empty">Nada encontrado.</div>';
}
function openPicker(){
  openK = null; $("#sheet").dataset.k = ""; $("#sheet").innerHTML = `<div class="grab"></div><h2>Escolha o ramo</h2>
    <p class="note">${CATS.length} ramos. Se o seu não estiver na lista, digite e use “Outro ramo”.</p>
    <div class="inwrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg><input type="text" id="catq" placeholder="Buscar: jiu-jitsu, pizzaria, dentista…" autocomplete="off"></div>
    <div id="pkList">${pickerList("")}</div>
    <button class="btn sm" id="pkClose">Fechar</button>`;
  $("#scrim").classList.remove("hidden");
  $("#catq").addEventListener("input", e=>{ $("#pkList").innerHTML = pickerList(e.target.value); });
  $("#pkClose").onclick = closeSheet;
}
function closeSheet(){ openK = null; tresD = ""; $("#sheet").dataset.k = ""; $("#scrim").classList.add("hidden"); }

/* ---------- eventos ---------- */
const copyTo = e => { const c=e.target.closest("[data-copy]"); if(c) copy(c.dataset.copy,"Número copiado. Cole no discador."); return !!c; };
const waClick = e => {
  const a=e.target.closest("[data-wa],[data-ig]"); if(!a) return false;
  if(a.dataset.ig){ const m = saved[a.dataset.ig]?.msg; if(m) copy(m,"Mensagem copiada. Cole no Instagram"); logWhats(a.dataset.ig,"Instagram"); } else logWhats(a.dataset.wa);
  return true;
};
// sem WhatsApp, a conversa vai pelo Instagram: copia a mensagem e abre o perfil
const igBtn = (k,v,cls="btn sm") => !waOf(v.biz) && igOf(v.biz) ? `<a class="${cls}" data-ig="${esc(k)}" target="_blank" rel="noopener" href="${esc(igOf(v.biz))}">${v.msg?"Mandar no Instagram":"Abrir Instagram"}</a>` : "";
$("#sheet").addEventListener("click", e=>{ const pk=e.target.closest("[data-pick]"); if(pk){ ui.cat=pk.dataset.pick; persist(); closeSheet(); draw(); return; } if(!copyTo(e)) waClick(e); });
$("#scrim").addEventListener("click", e=>{ if(e.target.id==="scrim") closeSheet(); });
document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeSheet(); });
$("#gear").onclick = openSettings;
document.querySelector("nav").addEventListener("click", e=>{ const b=e.target.closest("[data-go]"); if(b) go(b.dataset.go); });
addEventListener("hashchange", ()=>go(location.hash.slice(1), true));
const ACT = {
  help:()=>openHelp(),
  allCats:openPicker, go:()=>search(), stop:stopSearch, csv:exportCsv,
  verGrupo:()=>{ Object.assign(ui,{aba:"sem",grupo:job.novas?job.grupo:"",q:"",fSt:""}); go("empresas"); },
  selAll:()=>{ const f=filtered(), on=f.every(([k])=>sel.has(k)); f.forEach(([k])=>on?sel.delete(k):sel.add(k)); draw(); },
  segue:()=>{ ui.auto = true; filaAss = ""; ultima = ""; persist(); retoma(); }, pausa,
  recheck:()=>checkSites(all().map(([,v])=>v.biz).filter(pendente)),
  toCamp:()=>openCamp([...sel]), bulk:()=>runBulk([...sel]), bulkStop:()=>{ bulkStop=true; toast("Paro depois desta empresa"); },
  campDel:()=>{ const b=$("#campDel"); if(!b.dataset.ok){ b.dataset.ok=1; b.textContent="Toque de novo para excluir"; return; } all().forEach(([,v])=>{ if(v.camp===ui.camp) v.camp=""; }); camps=camps.filter(c=>c.id!==ui.camp); ui.camp=""; persist(); draw(); }
};
$("#screen").addEventListener("click", e=>{
  if(copyTo(e) || waClick(e) || e.target.closest("a,select,input,label.pick,.leaflet-container")) return;
  const b = e.target.closest("button,.card"); if(!b || b.disabled) return;
  if(ACT[b.id]) return ACT[b.id]();
  const d = b.dataset;
  if(d.go) go(d.go); else if(d.cor){ const f=ui.fora||[]; ui.fora = f.includes(d.cor) ? f.filter(x=>x!==d.cor) : [...f,d.cor]; persist(); draw(); } else if(d.aba){ ui.aba=d.aba; ui.grupo=""; sel.clear(); persist(); draw(); } else if("grupo" in d){ ui.grupo=d.grupo; persist(); draw(); } else if("camp" in d){ ui.camp=d.camp; persist(); draw(); } else if(d.k){ if(e.target.closest("[data-m3]")) tresD = d.k; openCard(d.k); }
});
$("#screen").addEventListener("input", e=>{
  const id = e.target.id;
  if(["city","bairro","q"].includes(id)){ ui[id]=e.target.value; persist(); if(id==="q") draw(); else if(id==="bairro" ? findBairro(ui.uf,ui.city,ui.bairro) : id==="city" && findCity(ui.uf,ui.city)) moveMap(id); }
});
$("#screen").addEventListener("change", e=>{
  const t = e.target, id = t.id;
  if(t.dataset.sel){ t.checked?sel.add(t.dataset.sel):sel.delete(t.dataset.sel); draw(); }
  else if(t.dataset.stage){ setStatus(t.dataset.stage,t.value); draw(); }
  else if(id==="uf"){ ui.uf=t.value; ui.city=""; ui.bairro=""; persist(); draw(); }
  else if(id==="city"||id==="bairro") moveMap(id);
  else if(id==="fSt"){ ui[id]=t.value; persist(); draw(); }
});
$("#screen").addEventListener("keydown", e=>{ if(e.key!=="Enter") return; if(e.target.classList.contains("card")&&e.target.dataset.k) openCard(e.target.dataset.k); else if(e.target.id==="city"||e.target.id==="bairro") search(); });
// leva o mapa ao lugar digitado sem redesenhar o formulário
let lastCity = norm(ui.city);
function moveMap(id){
  if(id==="city"){ const c = limpaCidade(ui.city,ui.uf); if(c!==ui.city.trim()){ ui.city = c; $("#city").value = c; persist(); } }
  posVer++; if(id==="city" && norm(ui.city)!==lastCity){ lastCity = norm(ui.city); if(ui.bairro){ ui.bairro=""; $("#bairro").value=""; persist(); } }
  const a = $("#gmReg"); if(a) a.href = "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(ui.cat+" em "+(ui.bairro.trim()?ui.bairro.trim()+", ":"")+ui.city.trim()+", "+ui.uf);
  if(!(job && job.step<3) && (results.length || baseLigada() || job)){ results = []; job = null; draw(); } else drawMap();
}
let dragK = null;
$("#screen").addEventListener("dragstart", e=>{ const c=e.target.closest?.("[data-drag]"); if(c){ dragK=c.dataset.drag; e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData("text/plain",""); } });
$("#screen").addEventListener("dragover", e=>{ const l=e.target.closest("[data-lane]"); document.querySelectorAll(".lane.over").forEach(x=>x!==l&&x.classList.remove("over")); if(dragK&&l){ e.preventDefault(); l.classList.add("over"); } });
$("#screen").addEventListener("drop", e=>{ const l=e.target.closest("[data-lane]"); if(dragK&&l){ e.preventDefault(); setStatus(dragK,l.dataset.lane); } dragK=null; draw(); });
$("#screen").addEventListener("dragend", ()=>{ dragK=null; document.querySelectorAll(".lane.over").forEach(x=>x.classList.remove("over")); });
addEventListener("claude:export", e=>e.detail.setRows("#screen .list", all().filter(([,v])=>naAba(v.biz)).map(([,v])=>({Empresa:v.biz.nome,Oportunidade:scoreOf(v.biz).s,Etapa:STATUS[v.status],Site:hasSite(v.biz)?cleanSite(v.biz.site):siteState(v.biz)==="sem"?"Sem site":"A conferir",Telefone:v.biz.telefone,WhatsApp:waOf(v.biz)?fmtBR(waOf(v.biz).n):"",Cidade:placeOf(v.biz)}))));

// limpa números e redes antigos sem fonte (roda depois de todas as definições)
{ const c = limpaCidade(ui.city,ui.uf), a = ui.city+", "+ui.uf; if(c!==ui.city){ ui.last = (ui.last||"").replace(a,c+", "+ui.uf); ui.grupo = (ui.grupo||"").replace(a,c+", "+ui.uf); ui.city = c; } }
try{ Object.values(saved).forEach(arrumaCidade); }catch(e){ console.error(e); }
try{ Object.values(saved).forEach(v=>{ if(v&&v.biz) Object.assign(v.biz, cleanContact(v.biz), cleanSocials(v.biz)); if(v){ delete v.loading; if(!STATUS[v.status]) v.status="novo"; if(["contatado","followup"].includes(v.status)&&!v.contEm) v.contEm=hoje(); } if(v?.biz){ v.biz.site = cleanSite(v.biz.site); if(!v.biz.site && cleanSite(v.r?.site)) setSite(v.biz, cleanSite(v.r.site)); } }); }catch(e){ console.error(e); }
results = ui.last ? all().filter(([,v])=>v.grupo===ui.last).map(([,v])=>v.biz) : []; sortBySite();
startSync(); persist(); go(location.hash.slice(1) || (all().length?"painel":"buscar"), true);
// continua a conferência de onde parou
if(ui.base && ui.base===baseKey()) loadGeo(ui.uf).then(carregaCidade); retoma();
