/* Lista igual em todos os aparelhos.
   Cada empresa é um documento na área privada de quem abriu o app (data/users/<id>).
   O aparelho guarda uma cópia (pf_saved) e o resumo do que já foi combinado com a nuvem (pf_sync),
   para saber quem mudou desde então: este aparelho, o outro, ou os dois. */
let sync = "load", syncBase = {}, syncUid = "", cloud = null, latest = null, firstSync = true;
let flushing = false, flushTimer = 0, recent = {};
const META = "meta";
const SYNC_TXT = {load:"Carregando sua lista…", ok:"Lista igual em todos os aparelhos", save:"Salvando…", late:"Sem conexão. Guardado neste aparelho", off:"Guardado só neste aparelho", full:"Espaço cheio. Exclua empresas antigas"};
function setSync(s){ sync = s; const e = $("#sync"); if(e) e.textContent = SYNC_TXT[s]; }

// texto sempre na mesma ordem, sem os estados passageiros da tela
const canon = o => JSON.stringify(o, (k,v)=> v && typeof v==="object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])) : v);
function hash(s){ let a=0xdeadbeef, b=0x41c6ce57; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,2654435761); b=Math.imul(b^c,1597334677); } a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909); b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909); return (b>>>0).toString(16).padStart(8,"0")+(a>>>0).toString(16).padStart(8,"0"); }
const docId = k => k===META ? META : "e"+hash(k);
const plain = v => { const c = {...v}; delete c.loading; delete c.err; return JSON.parse(JSON.stringify(c)); };
const localKeys = () => [...Object.keys(saved), META];
const localGet = k => k===META ? {camps, me, last:ui.last||"", ...(ritmo?{ritmo}:{})} : saved[k] && plain(saved[k]);
// troca o conteúdo mantendo o mesmo objeto, porque telas e pesquisas em andamento apontam para ele
function into(dst, src){ Object.keys(dst).forEach(k=>{ if(!(k in src)) delete dst[k]; }); return Object.assign(dst, src); }
function localSet(k, v){
  if(k===META){ camps = v.camps||[]; ritmo = v.ritmo||ritmo; me = v.me||""; ui.last = v.last||""; const g = /^(.*), ([A-Z]{2})$/.exec(ui.last); if(g) ui.last = limpaCidade(g[1],g[2])+", "+g[2]; return; }
  arrumaCidade(v); const cur = saved[k]; if(!cur){ saved[k] = v; return; }
  const {loading, err, biz} = cur; into(cur, v); if(biz && v.biz) cur.biz = into(biz, v.biz);
  if(loading) cur.loading = loading; if(err) cur.err = err;
}
// os dois aparelhos mudaram a mesma empresa: aproveita o que há em cada um
function merge(k, a, b){
  if(k===META) return {...(a.ritmo?{ritmo:a.ritmo}:{}), ...b, camps:[...(b.camps||[]), ...a.camps.filter(c=>!(b.camps||[]).some(x=>x.id===c.id))]};
  const vazio = x => x==null || x==="" , out = {...a}, ordem = Object.keys(STATUS);
  Object.keys(b).forEach(f=>{ if(!vazio(b[f])) out[f] = b[f]; });
  out.biz = {...a.biz}; Object.keys(b.biz||{}).forEach(f=>{ if(!vazio(b.biz[f])) out.biz[f] = b.biz[f]; });
  if((a.seq?.n||0)>(b.seq?.n||0)) out.seq = a.seq;
  out.status = ordem.indexOf(a.status)>ordem.indexOf(b.status) ? a.status : b.status;
  if(a.note && b.note && a.note!==b.note) out.note = b.note.includes(a.note) ? b.note : a.note.includes(b.note) ? a.note : b.note+"\n"+a.note;
  const h = [...(a.hist||[]), ...(b.hist||[])].filter((x,i,l)=>l.findIndex(y=>y.at===x.at&&y.t===x.t)===i).sort((x,y)=>x.at<y.at?-1:1); if(h.length) out.hist = h;
  return out;
}
function saveLocal(){
  // lista e resumo andam juntos; se a lista não couber no aparelho, o resumo não pode ficar
  if(store.set("pf_saved",saved)) store.set("pf_sync",{uid:syncUid,h:syncBase}); else store.set("pf_sync",{uid:"",h:{}});
  store.set("pf_ui",ui); store.set("pf_camps",camps); store.set("pf_me",me); store.set("pf_ritmo",ritmo);
}
function scheduleFlush(ms){ if(!cloud || firstSync) return; clearTimeout(flushTimer); flushTimer = setTimeout(flush, ms==null?700:ms); }

function reconcile(){
  if(!latest || flushing || latest.metadata.fromCache || latest.metadata.hasPendingWrites) return;
  const remote = {}; latest.docs.forEach(d=>{ const x=d.data(); if(x && x.k && x.v) remote[x.k] = x.v; });
  // nuvem vazia mas o aparelho tinha lista combinada: não apaga nada, envia de novo
  if(!Object.keys(remote).length) syncBase = {};
  let changed = false; const now = Date.now();
  new Set([...Object.keys(remote), ...Object.keys(syncBase), ...localKeys()]).forEach(k=>{
    const r = remote[k], l = localGet(k), rs = r && canon(r), ls = l && canon(l), rh = r && hash(rs), lh = l && hash(ls), b = syncBase[k];
    if(recent[k] && now-recent[k].at<15000 && rh===recent[k].prev && rh!==lh) return;   // resposta anterior à nossa última gravação
    if(rh===lh){ if(rh) syncBase[k] = rh; else delete syncBase[k]; return; }
    if(!r){ if(b && lh===b && k!==META){ delete saved[k]; sel.delete(k); delete syncBase[k]; changed = true; } else delete syncBase[k]; return; }
    if(!l){ if(b && b===rh) return; localSet(k, JSON.parse(rs)); syncBase[k] = rh; changed = true; return; }
    if(lh===b){ localSet(k, JSON.parse(rs)); syncBase[k] = rh; changed = true; }
    else if(rh!==b){ localSet(k, merge(k, JSON.parse(ls), JSON.parse(rs))); syncBase[k] = rh; changed = true; }
  });
  const first = firstSync; firstSync = false; saveLocal();
  if(!(job && job.step<3)){ const n = ui.last ? all().filter(([,v])=>v.grupo===ui.last).map(([,v])=>v.biz) : []; if(changed){ results = n; sortBySite(); } }
  setSync("ok"); scheduleFlush(0);
  if(first && !location.hash && all().length) go("painel", true); else if((changed||first) && !dragK) draw();
  if(changed && openK){ if(!saved[openK]) closeSheet(); else if(!$("#sheet").contains(document.activeElement) || !/TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName)) openSheet(openK); }
}

async function flush(){
  if(flushing || !cloud || firstSync) return;
  const jobs = [];
  localKeys().forEach(k=>{ const v = localGet(k), h = hash(canon(v)); if(h!==syncBase[k]) jobs.push({k,v,h}); });
  Object.keys(syncBase).forEach(k=>{ if(k!==META && !saved[k]) jobs.push({k}); });
  if(!jobs.length){ if(sync==="save") setSync("ok"); return; }
  flushing = true; setSync("save"); let fail = null;
  const worker = async ()=>{ while(jobs.length && !fail){ const j = jobs.shift(), ref = cloud.doc(docId(j.k));
    try{ const prev = syncBase[j.k]; recent[j.k] = {prev, at:Date.now()};
      if(j.v){ await ref.set({k:j.k, v:j.v}); syncBase[j.k] = j.h; } else { await ref.delete(); delete syncBase[j.k]; }
      recent[j.k].at = Date.now();
    }catch(e){ fail = e || {}; delete recent[j.k]; } } };
  await Promise.all([1,2,3,4].map(worker));
  flushing = false; saveLocal();
  if(fail){ console.error("sync", fail.code, fail.message);
    if(fail.code==="quota_exceeded") setSync("full"); else if(["revoked","not_granted","capability_disabled","capability_removed","invalid_argument"].includes(fail.code)) setSync("off"); else { setSync("late"); scheduleFlush(6000); }
  } else { setSync("ok"); scheduleFlush(300); }   // pega o que mudou durante o envio
  setTimeout(reconcile, 400);
}

async function startSync(){
  const s = store.get("pf_sync", {}); syncUid = s.uid||""; syncBase = s.h||{}; setSync("load");
  const slow = setTimeout(()=>{ if(firstSync){ setSync("late"); draw(); } }, 10000);
  const stop = ()=>{ clearTimeout(slow); cloud = null; setSync("off"); draw(); };
  try{
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]), uid = db && user && await user.id();
    if(!uid) return stop();
    if(syncUid!==uid){ syncUid = uid; syncBase = {}; }
    cloud = db.collection("data/users/"+uid);
    cloud.onSnapshot(q=>{ latest = q; if(!q.metadata.fromCache) clearTimeout(slow); reconcile(); }, e=>{ console.error("sync", e.code, e.message); stop(); });
  }catch(e){ console.error("sync", e); stop(); }
}
document.addEventListener("visibilitychange", ()=>{ if(document.hidden) flush(); });

