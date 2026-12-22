// Regras do envio, sem WhatsApp: horário, limite do dia, quem é o próximo, o que fazer com uma resposta.
export const TETOS = [10,20,30,40];
const FERIADOS = ["01-01","04-21","05-01","09-07","10-12","11-02","11-15","11-20","12-25"];
const emBR = t => new Date(new Date(t).getTime()-3*36e5);
export const diaBR = t => emBR(t).toISOString().slice(0,10);
const diaUtil = d => d.getUTCDay()%6!==0 && !FERIADOS.includes(d.toISOString().slice(5,10));
export const aberto = t => { const d = emBR(t), h = d.getUTCHours(); return diaUtil(d) && h>=9 && h<18; };
export function maisUteis(t, n){
  const d = emBR(t); d.setUTCHours(9,0,0,0);
  while(n>0){ d.setTime(d.getTime()+864e5); if(diaUtil(d)) n--; }
  return d.getTime()+3*36e5;
}
export const teto = (e, agora) => { const s = e.ini ? Math.floor((Date.parse(diaBR(agora))-Date.parse(e.ini))/6048e5) : 0; return TETOS[Math.min(3, Math.max(0,s)+(e.usado?1:0))]; };
export const novasHoje = (e, agora) => Object.values(e.lojas).filter(l=>l.envios.some(x=>x.n===1 && diaBR(x.at)===diaBR(agora))).length;
// o mesmo número com e sem o nono dígito é a mesma pessoa
export const chave = tel => String(tel||"").replace(/\D/g,"").replace(/^(55\d\d)9(\d{8})$/,"$1$2");
const vazio = t => !t || !t.trim() || /\{[^}]*\}|\[[^\]]*\]|undefined/.test(t);
export const ficha = (e, item) => e.lojas[chave(item.tel)] ||= {k:item.k, nome:item.nome, n:item.n||0, em:item.em||"", envios:[], parou:""};

// próxima mensagem a sair agora, ou null
export function proximo(fila, e, agora){
  if(!aberto(agora)) return null;
  const parar = new Set((fila.parar||[]).map(chave)), novas = novasHoje(e, agora) < teto(e, agora), l = [];
  for(const item of fila.itens){
    if(parar.has(chave(item.tel))) continue;
    const f = ficha(e, item);
    if((item.n||0) > f.n){ f.n = item.n; f.em = item.em; }          // a pessoa mandou à mão pelo app
    if(f.parou || f.n>=3) continue;
    const n = f.n+1, texto = item.textos[n-1];
    if(vazio(texto)) continue;
    if(n===1){ if(novas) l.push({item,f,n,texto}); }
    else if(f.em && agora>=maisUteis(f.em, n===2?2:4)) l.push({item,f,n,texto});
  }
  return l.sort((a,b)=>b.n-a.n)[0] || null;                          // retornos primeiro, depois a ordem da fila
}

const SAIR = /\b(sair|pare|parem|parar|remov[ae]|nao (quero|tenho interesse|me mande|mande mais|envie)|descadastr)/;
export const pediuSair = t => SAIR.test(String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""));
// chegou mensagem (deles ou digitada por você): a sequência daquela loja para
export function conversa(f, {minha, texto}, agora){
  const novo = minha ? "manual" : pediuSair(texto) ? "saiu" : "respondeu";
  const peso = {"":0, incerto:1, manual:2, respondeu:3, semWhats:3, saiu:4};
  if(peso[novo] <= peso[f.parou]) return false;
  Object.assign(f, {parou:novo, quando:new Date(agora).toISOString(), texto:String(texto||"").slice(0,300)});
  return true;
}
