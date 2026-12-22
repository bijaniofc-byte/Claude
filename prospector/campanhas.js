/* Campanhas: escolhe as melhores empresas, monta a fila do dia, segue a sequência (mensagem, retorno, despedida)
   e para quando a loja responde. O último toque é sempre da pessoa: o WhatsApp não deixa uma página enviar sozinha. */
let ritmo = store0("pf_ritmo", null);        // {ini: dia do 1º envio, usado: número já usado no dia a dia}
function store0(k,d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch(e){ return d; } }
const CANAL = {whats:"WhatsApp", liga:"Ligação", email:"E-mail"};
const canalDe = c => CANAL[c?.canal] ? c.canal : "whats";
const campDe = v => camps.find(c=>c.id===v.camp);

/* ---------- calendário: dias úteis, das 9h às 18h, hora de Brasília ---------- */
const FERIADOS = ["01-01","04-21","05-01","09-07","10-12","11-02","11-15","11-20","12-25"];
const emBR = t => new Date(new Date(t).getTime()-3*36e5);      // lido com getUTC*
const deBR = d => new Date(d.getTime()+3*36e5);
const diaUtil = d => d.getUTCDay()%6!==0 && !FERIADOS.includes(d.toISOString().slice(5,10));
const as9 = d => { const x = new Date(d); x.setUTCHours(9,0,0,0); return x; };
const outroDia = d => new Date(d.getTime()+864e5);
function maisUteis(t, n){ let d = as9(emBR(t)); while(n>0){ d = outroDia(d); if(diaUtil(d)) n--; } return deBR(d); }
// agora, se estiver no horário; senão, a próxima abertura
function janela(t=Date.now()){ let d = emBR(t); const h = d.getUTCHours(); if(diaUtil(d) && h>=9 && h<18) return new Date(t); if(!diaUtil(d) || h>=18) do d = outroDia(d); while(!diaUtil(d)); return deBR(as9(d)); }
const diaBR = t => emBR(t).toISOString().slice(0,10);
function quando(t){
  const a = Date.parse(diaBR(Date.now())), b = Date.parse(diaBR(t)), n = Math.round((b-a)/864e5);
  return n<=0 ? "hoje" : n===1 ? "amanhã" : n<7 ? ["no domingo","na segunda","na terça","na quarta","na quinta","na sexta","no sábado"][new Date(b).getUTCDay()] : "em "+new Date(b).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",timeZone:"UTC"});
}

/* ---------- sequência de cada empresa ---------- */
const PASSO = ["1ª mensagem","Retorno","Despedida"], PASSO_LIGA = ["1ª ligação","2ª ligação","3ª ligação"];
const nomePasso = (c,n) => (canalDe(c)==="liga"?PASSO_LIGA:PASSO)[n-1];
const passo = v => v.status==="novo" ? 0 : v.seq?.n ?? (v.contEm ? 1 : 0);
const passoEm = v => v.seq?.em || v.contEm;
const emSequencia = v => v.status==="contatado" || v.status==="followup";
function proxEm(v){
  const p = passo(v); if(!emSequencia(v) || p>=3) return null; if(v.status==="followup" || !p) return new Date(0);
  return maisUteis(passoEm(v), canalDe(campDe(v))==="liga" ? 1 : p===1 ? 2 : 4);
}
const due = v => { const t = proxEm(v); return !!t && t<=Date.now(); };
const semResposta = v => emSequencia(v) && passo(v)>=3 && maisUteis(passoEm(v),4)<=Date.now();
const EM_CONVERSA = ["respondeu","reuniao","proposta","fechado"];
const respondeu = v => EM_CONVERSA.includes(v.status) || (v.hist||[]).some(h=>EM_CONVERSA.some(s=>STATUS[s]===h.t));
const abordada = v => v.status!=="novo" && (passo(v)>0 || respondeu(v));
const emailOf = v => { const m = /[\w.+-]+@[\w-]+(\.[\w-]+)+/; return m.exec(v.email||"")?.[0] || m.exec((v.r?.contatos||[]).join(" "))?.[0] || ""; };
const alcanca = (v,canal) => canal==="liga" ? !!telUrl(v.biz) : canal==="email" ? !!emailOf(v) : !!(waOf(v.biz)||igOf(v.biz));
// loja que fechou ou ganhou site depois de entrar na campanha não recebe mais nada
const vale = v => !v.biz.fechada && ["sem","pag"].includes(siteState(v.biz));

/* ---------- textos ---------- */
const RETORNO = "{empresa}, quem busca {ramo} no Google não acha {falta}.\nPosso te mandar um exemplo?";
const DESPEDIDA = "{empresa}, não vou insistir.\nSe um dia quiserem um site, é só me chamar aqui. Felipe";
function preenche(t, v){
  const m = /^(.*?) em (.*?)(?:, [A-Z]{2})?$/.exec(v.grupo||""), r = m && m[1];
  const ramo = m ? (/^[A-Z]{2,}$/.test(r) ? r : r[0].toLowerCase()+r.slice(1))+" em "+m[2] : "vocês";
  const val = {empresa:nomeCurto(v.biz), ramo, cidade:String(v.biz.cidade||"").replace(/, [A-Z]{2}$/,""), falta:soPagina(v.biz)?"um site próprio de vocês":"o site de vocês"};
  return String(t||"").replace(/\{(\w+)\}/g, (x,k)=>val[k] || x);
}
const textoDe = (c,v,n) => n===1 ? v.msg||"" : preenche(n===2 ? c?.retorno||RETORNO : c?.despedida||DESPEDIDA, v);
const temBuraco = t => !t.trim() || /\{[^}]*\}|\[[^\]]*\]|undefined/.test(t);   // texto com espaço para preencher nunca sai
const RESPOSTAS = [
  ["Quer ver o exemplo","Que bom! Vou montar um exemplo da {empresa} e te mando aqui. O que não pode faltar?"],
  ["Quanto custa?","Depende do que vocês precisam. É só para mostrar {com} ou tem mais alguma coisa? Aí te passo o valor certo."],
  ["Já temos Instagram","O Instagram é ótimo para quem já segue vocês. O site é para quem procura no Google. Posso te mostrar?"],
  ["Agora não","Sem problema! Posso te chamar daqui a uns dois meses?"]];
const resposta = (t,v) => preenche(t.replace("{com}", SITE_COM[tipoLoja(v)]||"o que vocês fazem"), v);
const LIGA = v => [["Abra",`Oi, tudo bem? Aqui é o Felipe. Eu queria falar com quem cuida da ${nomeCurto(v.biz)}. É você?`],
  ["Diga o motivo",soPagina(v.biz)?`Procurei vocês no Google e só achei a página de ${pagTipo(v.biz)}. Eu crio sites para lojas daqui.`:"Procurei vocês no Google e não achei um site. Eu crio sites para lojas daqui."],
  ["Pergunte","Hoje, como os clientes novos encontram vocês?"],
  ["Combine","Posso te mandar um exemplo no WhatsApp e te ligar amanhã? Prefere de manhã ou de tarde?"]];
const OBJ = [["“Estou sem tempo”","Rapidinho: mando um exemplo no WhatsApp e você olha quando der. Pode ser neste número?"],
  ["“Já tenho Instagram”","Ótimo, ele serve para quem já segue vocês. O site é para quem procura no Google e ainda não conhece."],
  ["“Quanto custa?”","Depende do que precisar ter. Me conta o que vocês querem mostrar e eu te passo o valor certo."],
  ["“Não é comigo”","Sem problema. Com quem eu falo, e qual o melhor horário?"]];

/* ---------- ritmo: poucas empresas novas por dia, subindo a cada semana ---------- */
const TETOS = [10,20,30,40];
const teto = () => { const s = ritmo?.ini ? Math.floor((Date.parse(diaBR(Date.now()))-Date.parse(ritmo.ini))/6048e5) : 0; return TETOS[Math.min(3, Math.max(0,s)+(ritmo?.usado?1:0))]; };
const envios = f => Object.values(saved).reduce((n,v)=>n+(v.hist||[]).filter(h=>h.w && diaBR(h.at)===diaBR(Date.now()) && (!f||f(h))).length,0);
const novasHoje = () => envios(h=>h.s===1);
function ultimoEnvio(){ let u = ""; Object.values(saved).forEach(v=>(v.hist||[]).forEach(h=>{ if(h.w && h.at>u) u = h.at; })); return u; }
// de 2 a 6 minutos depois do último envio; o intervalo muda a cada envio, mas não a cada vez que a tela abre
function liberaEm(){ const u = ultimoEnvio(); return u ? new Date(u).getTime()+(120+parseInt(hash(u).slice(0,6),16)%241)*1000 : 0; }

let pulados = new Set(), fura = false, relogio = 0;
function filaCamp(lista){
  const f = [], cheio = {n:0};
  all().forEach(([k,v])=>{ const c = lista.find(c=>c.id===v.camp); if(!c || !c.on || c.auto || !vale(v)) return; const canal = canalDe(c);
    if(canal!=="email" && !alcanca(v,canal)) return;
    if(v.status==="novo") f.push({k,v,c,n:1}); else if(due(v)) f.push({k,v,c,n:passo(v)+1}); });
  f.sort((a,b)=>pulados.has(a.k)-pulados.has(b.k) || (b.n>1)-(a.n>1) || (canalDe(a.c)==="email"&&!emailOf(a.v))-(canalDe(b.c)==="email"&&!emailOf(b.v)) || scoreOf(b.v.biz).s-scoreOf(a.v.biz).s);
  // o limite do dia vale para empresas novas no WhatsApp; os retornos vêm por cima
  let resta = Math.max(0, teto()-novasHoje());
  return Object.assign(f.filter(x=>x.n>1 || canalDe(x.c)!=="whats" || (resta>0 ? resta-- : (cheio.n++, false))), {cheio:cheio.n});
}
const ligadas = () => camps.filter(c=>c.on);

/* ---------- registrar o que aconteceu ---------- */
function marcaEnvio(k, n, txt, whats){
  const v = saved[k]; if(!v) return; const at = hoje();
  if(!ritmo && whats){ ritmo = {ini:diaBR(at), usado:0}; } else if(ritmo && !ritmo.ini && whats) ritmo.ini = diaBR(at);
  v.seq = {n, em:at}; v.status = "contatado"; v.contEm = at;
  (v.hist = v.hist||[]).push({t:txt, at, ...(whats?{w:1,s:n}:{})}); persist();
}
function confirmaEnvio(){
  const e = ui.envio, v = e && saved[e.k], c = v && campDe(v); ui.envio = null; if(!v){ persist(); return draw(); }
  fura = false; marcaEnvio(e.k, e.n, nomePasso(c,e.n)+" enviada", canalDe(c)==="whats"); if(openK===e.k) closeSheet(); draw(); toast(e.n<3 ? "Anotado. Retorno "+quando(proxEm(v)) : "Anotado. Foi a última mensagem");
}

/* ---------- telas ---------- */
const dinheiro = n => (n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:0});
function resumo(m){
  const V = m.map(x=>x[1]), ab = V.filter(abordada).length, re = V.filter(respondeu).length, fe = V.filter(v=>v.status==="fechado");
  return {ab, re, fe:fe.length, rs:fe.reduce((s,v)=>s+(+v.valor||0),0), pct:ab?Math.round(re/ab*100):0};
}
const linhaSeq = v => {
  if(v.status==="reuniao" && v.reuniao) return "Reunião "+quando(v.reuniao)+" às "+new Date(v.reuniao).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"});
  if(["proposta","fechado"].includes(v.status) && v.valor) return dinheiro(+v.valor);
  if(!emSequencia(v)) return ""; if(!vale(v)) return "Saiu da fila: "+(v.biz.fechada?"parece fechada":"tem site ou falta conferir"); const p = passo(v), c = campDe(v), t = proxEm(v);
  return !p ? "" : nomePasso(c,p)+" em "+dia(passoEm(v))+(p>=3 ? semResposta(v)?" · sem resposta":"" : " · "+nomePasso(c,p+1).toLowerCase()+" "+quando(t));
};
const cronometro = ms => { const s = Math.ceil(ms/1000); return Math.floor(s/60)+":"+String(s%60).padStart(2,"0"); };

function filaHtml(lista){
  if(lista.every(c=>c.auto)) return "";
  const f = filaCamp(lista), wa = lista.some(c=>c.on&&canalDe(c)==="whats");
  const env = ui.envio && saved[ui.envio.k] && lista.some(c=>c.id===saved[ui.envio.k].camp) ? ui.envio : null;
  const x = env ? {k:env.k, v:saved[env.k], c:campDe(saved[env.k]), n:env.n} : f[0], abre = janela(), espera = liberaEm()-Date.now();
  const topo = `<div class="sect">Fila de hoje<span>${f.length} para fazer</span></div>${wa?`<div class="ritmo"><div class="prog"><i style="width:${Math.min(100,novasHoje()/teto()*100)}%"></i></div><p class="note">${novasHoje()} de ${teto()} empresas novas hoje no WhatsApp. Retornos não contam no limite.</p></div>`:""}`;
  if(!x) return `<section class="panel fila">${topo}<p class="note">${f.cheio?`Limite de hoje atingido. ${f.cheio} ${f.cheio===1?"empresa fica":"empresas ficam"} para o próximo dia útil, para proteger o seu número.`:"Tudo feito por hoje. Quando chegar a hora de um retorno, ele aparece aqui."}</p></section>`;
  const {k,v,c,n} = x, canal = canalDe(c), b = v.biz, txt = textoDe(c,v,n), ruim = canal!=="liga" && temBuraco(txt), fora = abre>Date.now()+1000, w = waOf(b);
  let acao;
  if(env) acao = `<p class="perg">Você enviou a mensagem?</p><div class="row"><button class="btn main" data-fz="enviei">Enviei</button><button class="btn" data-fz="nao">Não enviei</button></div>${canal==="whats"&&w?`<button class="lnk" data-fz="errado">Este número não tem WhatsApp</button>`:""}`;
  else if(canal==="liga") acao = `<div class="row"><button class="btn main" data-copy="${esc(b.telefone||fmtBR(w.n))}">Copiar ${esc(b.telefone||fmtBR(w.n))}</button><a class="btn" href="${esc(telUrl(b))}">Ligar</a></div>${roteiroHtml(v)}<p class="perg">Como foi a ligação?</p><div class="row res"><button class="btn sm" data-res="naoatende">Não atendeu</button><button class="btn sm" data-res="respondeu">Quer ver o exemplo</button><button class="btn sm" data-res="reuniao">Marcou conversa</button><button class="btn sm" data-res="descartado">Não quis</button><button class="btn sm" data-res="bloqueado">Pediu para não ligar</button></div>`;
  else if(canal==="email" && !emailOf(v)) acao = `<div class="field"><label for="campMail">E-mail da loja</label><input class="plain" type="text" inputmode="email" id="campMail" placeholder="contato@loja.com.br" autocomplete="off"></div><div class="row"><button class="btn main sm" data-fz="mail">Salvar e-mail</button><button class="btn sm" data-fz="pula">Pular</button></div>`;
  else if(ruim) acao = `<div class="err" role="alert">A mensagem está vazia ou tem um espaço para preencher. Ajuste antes de enviar.</div><button class="btn main" data-fz="edita">Ajustar mensagem</button>`;
  else if(canal==="whats" && !fura && (fora || espera>0)) acao = `<div class="espera" role="status">${fora?`<b>Volta ${esc(quando(abre))} às 9h</b><span>Envios de segunda a sexta, das 9h às 18h.</span>`:`<b>Próximo envio em <span id="relogio">${cronometro(espera)}</span></b><span>A pausa entre envios protege o seu número.</span>`}</div><button class="lnk" data-fz="fura">Enviar agora mesmo assim</button>`;
  else acao = `<a class="btn main" data-env="${esc(k)}" data-n="${n}" target="_blank" rel="noopener" href="${esc(linkEnvio(c,v,n))}">${canal==="email"?"Abrir no Gmail":w?"Abrir no WhatsApp":"Copiar e abrir o Instagram"}</a>`;
  return `<section class="panel fila">${topo}
    <div class="vez"><div class="brand">${scoreHtml(b)}<div><button class="nm" data-k="${esc(k)}">${esc(b.nome)}</button><div class="meta">${esc(nomePasso(c,n))} · ${lista.length>1?esc(c.nome):esc(b.endereco||placeOf(b))}</div></div></div>
    ${canal==="liga"?"":`<div class="balao">${esc(txt)}</div>`}
    ${acao}
    ${env||canal==="email"&&!emailOf(v)?"":`<div class="row fim">${canal==="liga"||ruim?"":`<button class="lnk" data-fz="edita">Editar texto</button>`}<button class="lnk" data-fz="pula">Pular por agora</button></div>`}</div></section>`;
}
function linkEnvio(c,v,n){
  const t = textoDe(c,v,n);
  if(canalDe(c)==="email") return "https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(emailOf(v))+"&su="+encodeURIComponent("Site da "+nomeCurto(v.biz))+"&body="+encodeURIComponent(t);
  return waOf(v.biz) ? waUrl(v.biz,t) : igOf(v.biz);
}
const roteiroHtml = v => `<ol class="fala">${LIGA(v).map(([a,t])=>`<li><b>${a}</b><p>${esc(t)}</p></li>`).join("")}</ol><div class="obj">${OBJ.map(([o,t])=>`<details name="obj"><summary>${o}</summary><p>${esc(t)}</p></details>`).join("")}</div>`;

function campanhasHtml(){
  const c = camps.find(x=>x.id===ui.camp), membros = id => all().filter(([,v])=>v.camp===id);
  if(!c){
    const on = ligadas();
    return `<div class="ph"><h2>Campanhas</h2><p>Escolha as melhores empresas e siga a fila do dia. Quando a loja responde, a sequência para.</p></div>
    ${on.length?filaHtml(on):""}
    ${camps.length?`<div class="list">${camps.map(x=>{ const m=membros(x.id), r=resumo(m); return `<button class="card camp" data-camp="${esc(x.id)}"><div class="cb"><h3>${esc(x.nome)}</h3><div class="meta">${CANAL[canalDe(x)]} · ${m.length} ${m.length===1?"empresa":"empresas"} · ${r.ab} abordadas · ${r.re} responderam${r.ab?" ("+r.pct+"%)":""}${r.fe?" · "+r.fe+" fechadas"+(r.rs?", "+dinheiro(r.rs):""):""}</div></div><span class="tag ${x.on?"st":""}">${x.on?"Ligada":"Pausada"}</span></button>`; }).join("")}</div>`
    :`<div class="empty">Nenhuma campanha ainda. Crie a primeira com as 20 melhores empresas da sua base.</div>`}
    <button class="btn main" data-cp="nova">Criar campanha</button>`;
  }
  const m = membros(c.id), r = resumo(m), fim = m.filter(([,v])=>semResposta(v)).length, canal = canalDe(c);
  return `<div class="ph"><button class="lnk" data-camp="">Todas as campanhas</button><h2>${esc(c.nome)}</h2><p>${CANAL[canal]} · ${m.length} ${m.length===1?"empresa":"empresas"} · ${c.on?"ligada":"pausada"}</p></div>
    <div class="row"><button class="btn sm ${c.on?"":"main"}" data-cp="liga">${c.on?"Pausar":"Ligar campanha"}</button><button class="btn sm" data-cp="mais">Adicionar empresas</button><button class="btn sm" data-cp="roteiro">Roteiro e ritmo</button></div>
    ${canal==="whats"?autoHtml(c):""}
    ${c.on?filaHtml([c]):`<p class="note">Ligue a campanha para montar a fila do dia. Nada é enviado sozinho: você aperta enviar em cada mensagem.</p>`}
    <div class="kpis q4">${stat(r.ab,"Abordadas")}${stat(r.re+(r.ab?` <small>${r.pct}%</small>`:""),"Responderam",1)}${stat(r.fe,"Fechadas")}${stat(dinheiro(r.rs),"Em vendas")}</div>
    ${fim?`<div class="row"><button class="btn sm" data-cp="arquiva">Mover ${fim} sem resposta para Perdido</button></div>`:""}
    <div class="board" tabindex="0" aria-label="Etapas da campanha">${LANES.map(([s,d,col])=>{ const it=m.filter(([,v])=>v.status===s); return `<section class="lane" data-lane="${s}" style="--lc:${col}"><h3>${esc(STATUS[s])}<span>${it.length}</span></h3><small>${d}</small>
      ${it.map(([k,v])=>`<article class="kc" draggable="true" data-drag="${esc(k)}"><button class="nm" data-k="${esc(k)}">${esc(v.biz.nome)}</button><div class="meta">${esc(linhaSeq(v))||"Nota "+scoreOf(v.biz).s+" · "+esc(placeOf(v.biz))}</div>${vale(v)&&due(v)?`<span class="tag hot">${esc(nomePasso(c,passo(v)+1))} ${canal==="liga"?"pendente":"para enviar"}</span>`:""}
        ${emSequencia(v)?`<button class="btn sm" data-resp="${esc(k)}">Respondeu</button>`:""}
        <select data-stage="${esc(k)}" aria-label="Etapa de ${esc(v.biz.nome)}">${stageOpts(v.status)}</select></article>`).join("")}</section>`; }).join("")}</div>
    <button class="lnk" data-cp="exclui" id="campDel">Excluir campanha</button>`;
}

/* ---------- criar e completar campanha ---------- */
function openCamp(keys, id){
  openK = null; const s = $("#sheet"), c = camps.find(x=>x.id===id), grupos = {}; s.dataset.k = "";
  const livres = canal => all().filter(([,v])=>v.status==="novo" && vale(v) && naLista(v.biz) && !campDe(v) && (canal==="email" || alcanca(v,canal))).sort((x,y)=>scoreOf(y[1].biz).s-scoreOf(x[1].biz).s);
  livres("email").forEach(([,v])=>{ if(v.grupo) grupos[v.grupo]=(grupos[v.grupo]||0)+1; });
  s.innerHTML = `<div class="grab"></div><h2>${keys?"Pôr em campanha":c?"Adicionar empresas":"Criar campanha"}</h2>${keys?`<p class="note">${keys.length} ${keys.length===1?"empresa":"empresas"}. Quem já está em outra campanha muda para esta.</p>`:""}
    ${keys&&camps.length?`<div class="field"><label for="cSel">Campanha</label><select id="cSel"><option value="">Criar uma nova</option>${camps.map(c=>`<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join("")}</select></div>`:""}
    ${keys?"":`<div class="field"><label for="cGru">Quais empresas</label><select id="cGru"><option value="">Toda a minha base</option>${Object.entries(grupos).map(([g,n])=>`<option value="${esc(g)}" ${g===ui.grupo?"selected":""}>${esc(g)} (${n})</option>`).join("")}</select></div>
    <div class="field"><label for="cQtd">Quantas</label><select id="cQtd"><option value="10">As 10 melhores</option><option value="20" selected>As 20 melhores</option><option value="40">As 40 melhores</option><option value="9999">Todas</option></select></div>`}
    ${c?"":`<div id="cNew"><div class="field"><label for="cCan">Por onde falar</label><select id="cCan">${Object.entries(CANAL).map(([v,l])=>`<option value="${v}">${l}${v==="whats"?" (ou Instagram, se não tiver)":""}</option>`).join("")}</select></div>
    <div class="field"><label for="cNome">Nome da campanha</label><input class="plain" type="text" id="cNome" value="${esc(ui.grupo||"")}" placeholder="Ex.: Pizzarias Niterói"></div></div>`}
    ${keys?"":`<p class="note" id="cPrev" role="status"></p>`}
    <div class="row"><button class="btn main sm" id="cOk">${keys||c?"Adicionar":"Criar campanha"}</button><button class="btn sm" id="cNo">Cancelar</button></div>`;
  $("#scrim").classList.remove("hidden"); s.scrollTop = 0;
  const escolha = () => livres(c?canalDe(c):$("#cCan").value).filter(([,v])=>!$("#cGru").value||v.grupo===$("#cGru").value).slice(0,+$("#cQtd").value).map(([k])=>k);
  const previa = () => { if(keys) return; const e = escolha(), n = e.length; $("#cPrev").textContent = n ? `${n} ${n===1?"empresa entra":"empresas entram"}, com nota de ${scoreOf(saved[e[n-1]].biz).s} a ${scoreOf(saved[e[0]].biz).s}. Só quem não tem site, ainda não foi abordada e não está em outra campanha.` : "Nenhuma empresa livre aqui. Faça uma busca nova ou escolha outro grupo."; $("#cOk").disabled = !n; if(!c && !$("#cNome").dataset.mexeu) $("#cNome").value = $("#cGru").value; };
  $("#cNome")?.addEventListener("input", e=>{ e.target.dataset.mexeu = 1; }); ["cGru","cQtd","cCan"].forEach(i=>$("#"+i)?.addEventListener("change",previa)); previa();
  $("#cSel")?.addEventListener("change", e=>$("#cNew").classList.toggle("hidden",!!e.target.value));
  $("#cNo").onclick = closeSheet;
  $("#cOk").onclick = ()=>{
    let alvoId = c?.id || $("#cSel")?.value; const l = keys || escolha();
    if(!alvoId){ const nome = $("#cNome").value.trim(); if(!nome) return toast("Dê um nome para a campanha"); alvoId = "c"+Date.now(); camps.push({id:alvoId, nome, canal:$("#cCan").value, on:1}); }
    l.forEach(k=>{ if(saved[k]) saved[k].camp = alvoId; });
    sel.clear(); ui.camp = alvoId; persist(); closeSheet(); go("campanhas");
  };
}
function openRoteiro(c){
  openK = null; const s = $("#sheet"), v = all().find(([,v])=>v.camp===c.id)?.[1], canal = canalDe(c); s.dataset.k = "";
  s.innerHTML = `<div class="grab"></div><h2>Roteiro e ritmo</h2>
    <div class="field"><label for="rNome">Nome da campanha</label><input class="plain" type="text" id="rNome" value="${esc(c.nome)}"></div>
    ${canal==="liga"?(v?roteiroHtml(v):""):`<p class="note">A 1ª mensagem é a de cada loja: toque no nome dela para mudar. O retorno sai 2 dias úteis depois, e a despedida, 4 dias úteis depois do retorno. O que está entre chaves, como {empresa} e {ramo}, vira o de cada loja. {falta} vira “o site de vocês”.</p>
    <div class="field"><label for="rRet">Retorno</label><textarea id="rRet">${esc(c.retorno||RETORNO)}</textarea></div>
    <div class="field"><label for="rDes">Despedida</label><textarea id="rDes">${esc(c.despedida||DESPEDIDA)}</textarea></div>
    ${v?`<div class="box"><h4>Como fica para ${esc(nomeCurto(v.biz))}</h4><div class="balao" id="rP2"></div><div class="balao" id="rP3"></div></div>`:""}`}
    ${canal==="whats"?`<div class="field"><label for="rNum">O seu número de WhatsApp</label><select id="rNum"><option value="0">É novo para vender: começa com 10 por dia</option><option value="1" ${ritmo?.usado?"selected":""}>Já é usado todo dia: começa com 20 por dia</option></select></div><p class="note">O limite sobe a cada semana, até 40. Se alguém bloquear ou denunciar, pause por uns dias.</p>`:""}
    <div class="row"><button class="btn main sm" id="rOk">Salvar</button><button class="btn sm" id="rNo">Cancelar</button></div>`;
  $("#scrim").classList.remove("hidden"); s.scrollTop = 0;
  const pre = ()=>{ if(!$("#rP2")) return; $("#rP2").textContent = preenche($("#rRet").value,v); $("#rP3").textContent = preenche($("#rDes").value,v); };
  s.querySelectorAll("textarea").forEach(t=>t.addEventListener("input",pre)); pre();
  $("#rNo").onclick = closeSheet;
  $("#rOk").onclick = ()=>{
    const n = $("#rNome").value.trim(); if(n) c.nome = n;
    if($("#rRet")){ const a=$("#rRet").value.trim(), d=$("#rDes").value.trim(); if(!a||!d) return toast("Escreva os dois textos");
      if(/\{(?!(empresa|ramo|cidade|falta)\})/.test(a+d)) return toast("Só dá para usar {empresa}, {ramo} e {cidade}");
      a===RETORNO?delete c.retorno:c.retorno=a; d===DESPEDIDA?delete c.despedida:c.despedida=d; }
    if($("#rNum")) ritmo = {ini:ritmo?.ini||"", usado:+$("#rNum").value};
    persist(); closeSheet(); draw(); toast("Salvo");
  };
}
/* ---------- envio automático pelo computador: o app entrega a fila e recebe o resultado ---------- */
const autoHtml = c => `<section class="panel"><h3>Envio automático</h3><p class="note">${c.auto?"O programa no seu computador envia esta campanha. Depois traga o resultado para ver quem respondeu.":"Um programa no seu computador envia a fila pelo seu WhatsApp. O WhatsApp não permite isso: o número pode ser bloqueado."}</p>
  <div class="row"><button class="btn sm ${c.auto?"":"main"}" data-cp="baixa">Baixar a fila</button><label class="btn sm" for="campRes">Trazer o resultado</label><input class="hidden" type="file" id="campRes" accept=".json,application/json"></div>
  ${c.auto?`<button class="lnk" data-cp="mao">Voltar a enviar à mão</button>`:""}</section>`;
function montaFila(){
  const itens = [];
  all().forEach(([k,v])=>{ const c = campDe(v), w = waOf(v.biz); if(!c?.on || !c.auto || canalDe(c)!=="whats" || !w || !vale(v)) return;
    if(!(v.status==="novo" || emSequencia(v) && passo(v)<3)) return;
    const textos = [1,2,3].map(n=>textoDe(c,v,n)); if(textos.some(temBuraco)) return;
    itens.push({k, nome:nomeCurto(v.biz), tel:w.n, n:passo(v), em:passoEm(v)||"", textos, s:scoreOf(v.biz).s}); });
  itens.sort((a,b)=>b.s-a.s);
  const parar = all().filter(([,v])=>EM_CONVERSA.includes(v.status)||v.status==="bloqueado"||v.status==="descartado").map(([,v])=>waOf(v.biz)?.n).filter(Boolean);
  return {tipo:"prospector-fila", feita:hoje(), ritmo, itens:itens.map(({s,...i})=>i), parar};
}
async function baixaFila(c){
  c.on = 1; const era = c.auto; c.auto = 1; const f = montaFila();
  if(!f.itens.length){ c.auto = era; return toast("Nenhuma loja com WhatsApp para enviar nesta campanha"); }
  try{ const d = await claude.use("downloads"); if(!d) throw 0; await d.save({filename:"fila-envio.json", data:JSON.stringify(f,null,1)}); }
  catch(e){ c.auto = era; return toast("A fila não foi salva. Tente de novo e aceite o aviso."); }
  persist(); draw(); toast(`Fila salva com ${f.itens.length} ${f.itens.length===1?"loja":"lojas"}`);
}
function trazResultado(txt){
  let r; try{ r = JSON.parse(txt); }catch(e){}
  if(r?.tipo!=="prospector-resultado" || !Array.isArray(r.lojas)) return toast("Esse não é o arquivo resultado.json");
  let env = 0, resp = 0;
  r.lojas.forEach(l=>{ const v = saved[l.k]; if(!v) return; const c = campDe(v), h = v.hist = v.hist||[];
    const aberta = ()=>v.status==="novo"||emSequencia(v);
    (l.envios||[]).forEach(x=>{ if(h.some(y=>y.at===x.at)) return; h.push({t:nomePasso(c,x.n)+" enviada pelo computador", at:x.at, w:1, s:x.n}); env++;
      if(!ritmo?.ini) ritmo = {usado:0, ...ritmo, ini:diaBR(x.at)};
      if(x.n>(v.seq?.n||0)){ v.seq = {n:x.n, em:x.at}; v.contEm = x.at; if(aberta()) v.status = "contatado"; } });
    if(!l.parou || h.some(y=>y.auto===l.parou)) return;
    const nota = {respondeu:"Respondeu: "+(l.texto||""), saiu:"Pediu para parar: "+(l.texto||""), semWhats:"Número sem WhatsApp", incerto:"Envio sem confirmação, confira no WhatsApp", manual:"Você conversou pelo celular"}[l.parou];
    if(!nota) return; h.push({t:nota.slice(0,200), at:l.quando||r.feito, auto:l.parou});
    if(l.parou==="saiu") v.status = "bloqueado";
    else if(l.parou==="respondeu"){ if(aberta()){ v.status = "respondeu"; resp++; } }
    else if(l.parou==="semWhats") v.biz.whatsapp = "";
  });
  persist(); draw(); toast(`${env} ${env===1?"envio anotado":"envios anotados"}, ${resp} ${resp===1?"resposta nova":"respostas novas"}`);
}
document.addEventListener("change", e=>{ if(e.target.id!=="campRes") return; const f = e.target.files[0]; if(f) f.text().then(trazResultado); e.target.value = ""; });

// bloco da ficha: respostas prontas, reunião e valor
function conversaHtml(k,v){
  if(v.status==="bloqueado" || v.status==="novo") return "";
  return `<div class="box"><h4>O que a loja respondeu?</h4><div class="obj">${RESPOSTAS.map(([q,t],i)=>`<details name="resp"><summary>${q}</summary><p>${esc(resposta(t,v))}</p><div class="row"><button class="btn sm" data-rc="${i}">Copiar</button>${waOf(v.biz)?`<a class="btn sm" data-ra="1" target="_blank" rel="noopener" href="${esc(waUrl(v.biz,resposta(t,v)))}">Abrir no WhatsApp</a>`:""}</div></details>`).join("")}</div><button class="btn sm" data-sair="1">Pediu para não receber mais</button></div>
    ${EM_CONVERSA.includes(v.status)?`<div class="f2"><div class="field"><label for="reu">Conversa marcada</label><input class="plain" type="datetime-local" id="reu" value="${esc(v.reuniao||"")}"></div><div class="field"><label for="valor">Valor em reais</label><input class="plain" type="text" inputmode="decimal" id="valor" placeholder="Ex.: 800" value="${v.valor?esc(String(v.valor).replace(".",",")):""}"></div></div>`:""}`;
}
function ligaConversa(k,v){
  const s = $("#sheet");
  s.querySelectorAll("[data-rc]").forEach(b=>b.onclick=()=>copy(resposta(RESPOSTAS[b.dataset.rc][1],v)));
  // responder é sinal de que a loja respondeu: a sequência para
  s.querySelectorAll("[data-ra],[data-rc]").forEach(b=>b.addEventListener("click",()=>{ if(emSequencia(v)){ setStatus(k,"respondeu"); setTimeout(()=>{ draw(); if(openK===k) openSheet(k); },400); } }));
  s.querySelector("[data-sair]")?.addEventListener("click",()=>{ setStatus(k,"bloqueado"); closeSheet(); draw(); toast("Ninguém manda mais nada para esta loja"); });
  $("#reu")?.addEventListener("change",e=>{ v.reuniao=e.target.value; if(v.reuniao && v.status==="respondeu") setStatus(k,"reuniao"); persist(); draw(); openSheet(k); });
  $("#valor")?.addEventListener("change",e=>{ const n = parseFloat(e.target.value.replace(/[^\d,.]/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",",".")); v.valor = n>0?n:""; if(!v.valor) e.target.value=""; persist(); draw(); });
}

/* ---------- toques na tela ---------- */
function campClique(e){
  const a = e.target.closest("[data-env]");
  if(a){ const v = saved[a.dataset.env], c = campDe(v), n = +a.dataset.n; if(canalDe(c)==="whats" && !waOf(v.biz)) copy(textoDe(c,v,n),"Mensagem copiada. Cole no Instagram");
    ui.envio = {k:a.dataset.env, n}; persist(); setTimeout(draw,400); return true; }
  const b = e.target.closest("[data-fz],[data-res],[data-cp],[data-resp]"); if(!b) return false;
  const c = camps.find(x=>x.id===ui.camp), d = b.dataset, x = ()=>{ const f = filaCamp(c?[c]:ligadas())[0]; return ui.envio && saved[ui.envio.k] ? {k:ui.envio.k, v:saved[ui.envio.k], n:ui.envio.n, c:campDe(saved[ui.envio.k])} : f; };
  if(d.resp){ setStatus(d.resp,"respondeu"); draw(); openSheet(d.resp); return true; }
  if(d.cp){
    if(d.cp==="nova") openCamp(null); else if(d.cp==="mais") openCamp(null,c.id); else if(d.cp==="roteiro") openRoteiro(c);
    else if(d.cp==="baixa") baixaFila(c); else if(d.cp==="mao"){ c.auto=0; persist(); draw(); toast("Feche o programa no computador para não enviar em dobro"); }
    else if(d.cp==="liga"){ c.on = c.on?0:1; persist(); draw(); }
    else if(d.cp==="arquiva"){ all().filter(([,v])=>v.camp===c.id&&semResposta(v)).forEach(([k])=>setStatus(k,"descartado")); draw(); }
    else if(d.cp==="exclui"){ if(!b.dataset.ok){ b.dataset.ok=1; b.textContent="Toque de novo para excluir. As empresas continuam na sua base."; return true; } all().forEach(([,v])=>{ if(v.camp===c.id) v.camp=""; }); camps = camps.filter(y=>y.id!==c.id); ui.camp=""; ui.envio=null; persist(); draw(); }
    return true;
  }
  const it = x(); if(!it){ draw(); return true; }
  if(d.res){
    if(d.res==="naoatende") marcaEnvio(it.k, it.n, "Ligação sem resposta"); else { if(it.v.status==="novo") marcaEnvio(it.k,1,"Ligação feita"); setStatus(it.k,d.res); }
    draw(); if(d.res==="respondeu"||d.res==="reuniao") openSheet(it.k); return true;
  }
  if(d.fz==="enviei") confirmaEnvio();
  else if(d.fz==="nao"){ ui.envio=null; persist(); draw(); }
  else if(d.fz==="errado"){ it.v.biz.whatsapp=""; (it.v.hist=it.v.hist||[]).push({t:"Número sem WhatsApp",at:hoje()}); ui.envio=null; persist(); draw(); toast(igOf(it.v.biz)?"Ok. Agora a conversa vai pelo Instagram":"Ok. Tirei o número desta loja"); }
  else if(d.fz==="fura"){ fura=true; draw(); }
  else if(d.fz==="pula"){ pulados.delete(it.k); if(filaCamp(c?[c]:ligadas()).every(y=>pulados.has(y.k)||y.k===it.k)) pulados.clear(); pulados.add(it.k); draw(); }
  else if(d.fz==="edita") it.n===1 ? openSheet(it.k) : openRoteiro(it.c);
  else if(d.fz==="mail"){ const m = $("#campMail").value.trim(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) toast("Confira o e-mail"); else { it.v.email=m; persist(); draw(); } }
  return true;
}
// o relógio só troca o texto; a tela é refeita uma vez, quando libera
setInterval(()=>{ const r = document.getElementById("relogio"); if(!r) return; const f = liberaEm()-Date.now(); if(f>0) r.textContent = cronometro(f); else draw(); }, 1000);
