// Enviador do Prospector: manda a fila da campanha pelo seu WhatsApp, no ritmo de uma pessoa.
import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as R from "./regras.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const DIAS_VALIDA = 7;

export function acharFila(pastas){
  let melhor = null;
  for(const p of pastas){ let nomes = []; try{ nomes = fs.readdirSync(p); }catch{ continue; }
    for(const n of nomes.filter(n=>/^fila-envio.*\.json$/i.test(n))){ try{
      const f = JSON.parse(fs.readFileSync(path.join(p,n),"utf8"));
      if(f.tipo==="prospector-fila" && Array.isArray(f.itens) && (!melhor || f.feita>melhor.feita)) melhor = f;
    }catch{} } }
  return melhor;
}
const grava = (arq, dado) => { fs.writeFileSync(arq+".tmp", JSON.stringify(dado,null,1)); fs.renameSync(arq+".tmp", arq); };

export function criaEnviador({pasta, pastas, agora=Date.now, espera=ms=>new Promise(r=>setTimeout(r,ms)), sorteio=Math.random, diz=console.log}){
  const arqE = path.join(pasta,"estado.json");
  // se o estado existir e não der para ler, é melhor parar do que mandar tudo de novo
  const e = fs.existsSync(arqE) ? JSON.parse(fs.readFileSync(arqE,"utf8")) : {ini:"", usado:0, lojas:{}, ids:[]};
  const salva = () => { grava(arqE, e); grava(path.join(pasta,"resultado.json"), {tipo:"prospector-resultado", feito:new Date(agora()).toISOString(),
    lojas:Object.values(e.lojas).filter(f=>f.envios.length||f.parou).map(({k,n,em,envios,parou,quando,texto})=>({k,n,em,envios,parou,quando,texto}))}); };
  for(const f of Object.values(e.lojas)) if(f.enviando){ delete f.enviando; f.parou ||= "incerto"; diz(`Não sei se a última mensagem para ${f.nome} saiu. Confira no WhatsApp. Não vou mandar de novo.`); }
  salva();

  let falhas = 0, proximoEm = 0;
  // devolve false quando é melhor desligar
  async function passo(zap){
    const fila = acharFila(pastas);
    if(!fila) return diz("Não achei a fila. No app, toque em “Baixar a fila”."), true;
    if(agora()-Date.parse(fila.feita) > DIAS_VALIDA*864e5) return diz("A fila tem mais de "+DIAS_VALIDA+" dias. Baixe uma nova no app."), true;
    if(fila.ritmo){ e.ini = e.ini && fila.ritmo.ini ? [e.ini,fila.ritmo.ini].sort()[0] : e.ini||fila.ritmo.ini||""; e.usado = fila.ritmo.usado?1:0; }
    if(agora()<proximoEm) return true;
    const p = R.proximo(fila, e, agora());
    if(!p) return true;
    const {f,item,n,texto} = p;
    try{
      const achado = await zap.procura(item.tel);
      if(f.parou) return true;                                        // respondeu enquanto procurava
      if(!achado){ f.parou = "semWhats"; salva(); diz(`${f.nome}: esse número não tem WhatsApp.`); return true; }
      f.jid = achado.jid; f.lid = achado.lid || f.lid;
      const id = zap.novoId(); e.ids = [...e.ids, id].slice(-2000);
      f.enviando = 1; salva();
      await zap.envia(f.jid, texto, id);
      delete f.enviando;
      const at = new Date(agora()).toISOString();
      f.n = n; f.em = at; f.envios.push({n, at}); if(!e.ini) e.ini = R.diaBR(agora());
      falhas = 0; salva();
      const pausa = 120+Math.floor(sorteio()*241); proximoEm = agora()+pausa*1000;
      diz(`Enviada ${n}ª mensagem para ${f.nome}. ${R.novasHoje(e,agora())} de ${R.teto(e,agora())} lojas novas hoje. Próximo envio em ${Math.ceil(pausa/60)} min ou mais.`);
    }catch(err){
      delete f.enviando; f.parou ||= "incerto"; salva(); falhas++; proximoEm = agora()+600000;
      diz(`Falhou para ${f.nome}: ${err.message}`);
      if(falhas>=3) return diz("Três falhas seguidas. Parei para proteger o seu número."), false;
    }
    return true;
  }
  // mensagem que chegou, ou que você mesmo digitou no celular
  function chegou({minha, id, jid, tel, texto}){
    if(minha && e.ids.includes(id)) return;
    const c = tel && R.chave(tel);
    const f = Object.entries(e.lojas).find(([k,f])=>k===c || jid && (f.jid===jid || f.lid===jid))?.[1];
    const item = !f && c && acharFila(pastas)?.itens.find(i=>R.chave(i.tel)===c);
    const alvo = f || (item && R.ficha(e,item));
    if(!alvo || !R.conversa(alvo, {minha, texto}, agora())) return;
    salva();
    if(!minha) diz(`>>> ${alvo.nome} respondeu${alvo.parou==="saiu"?" pedindo para parar":""}: “${alvo.texto}” — responda você no WhatsApp.`);
  }
  return {passo, chegou, estado:e, salva, espera};
}

async function main(){
  const { default: liga, useMultiFileAuthState, DisconnectReason, generateMessageIDV2, Browsers } = await import("baileys");
  const qr = (await import("qrcode-terminal")).default, pino = (await import("pino")).default;
  const trava = path.join(AQUI,"ligado.pid");
  if(fs.existsSync(trava)){ try{ process.kill(+fs.readFileSync(trava,"utf8"),0); console.log("O enviador já está aberto em outra janela."); return; }catch{} }
  fs.writeFileSync(trava, String(process.pid));
  process.on("exit", ()=>{ try{ fs.unlinkSync(trava); }catch{} }); process.on("SIGINT", ()=>process.exit(0));

  const env = criaEnviador({pasta:AQUI, pastas:[AQUI, path.join(os.homedir(),"Downloads")]});
  const fila = acharFila([AQUI, path.join(os.homedir(),"Downloads")]);
  console.log(fila ? `Fila com ${fila.itens.length} lojas. Primeira mensagem:\n\n${fila.itens[0]?.textos[0]||""}\n` : "Ainda sem fila: baixe no app.");
  console.log("Envios só em dias úteis, das 9h às 18h (Brasília). Para desligar, feche esta janela.\n");

  let sock, pronto = 0, tentativas = 0;
  const zap = {
    procura: async tel => { const [r] = await sock.onWhatsApp(tel) || []; if(!r?.exists) return null;
      let lid = ""; try{ lid = await sock.signalRepository.lidMapping.getLIDForPN(r.jid) || ""; }catch{}
      return {jid:r.jid, lid}; },
    novoId: () => generateMessageIDV2(sock.user?.id),
    envia: (jid, text, messageId) => sock.sendMessage(jid, {text}, {messageId})
  };
  async function conecta(){
    pronto = 0;
    const {state, saveCreds} = await useMultiFileAuthState(path.join(AQUI,"sessao"));
    sock = liga({auth:state, logger:pino({level:"silent"}), browser:Browsers.appropriate("Prospector"), markOnlineOnConnect:false});
    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("connection.update", u=>{
      if(u.qr){ console.log("No celular: WhatsApp > Aparelhos conectados > Conectar aparelho. Aponte para o código:\n"); qr.generate(u.qr,{small:true}); }
      if(u.connection==="open"){ tentativas = 0; pronto = Date.now()+60000; console.log("Conectado. Espero um minuto para ver se chegaram respostas."); }
      if(u.connection==="close"){
        pronto = 0; const cod = u.lastDisconnect?.error?.output?.statusCode;
        if(cod===DisconnectReason.loggedOut || cod===403){ console.log("O WhatsApp desconectou este aparelho. Se o número foi bloqueado, não insista. Senão, apague a pasta “sessao” e abra de novo."); process.exit(1); }
        if(cod===DisconnectReason.connectionReplaced){ console.log("Outra janela assumiu a conexão. Fechando."); process.exit(1); }
        if(cod!==DisconnectReason.restartRequired && ++tentativas>8){ console.log("Não consegui conectar. Confira a internet e abra de novo."); process.exit(1); }
        setTimeout(conecta, cod===DisconnectReason.restartRequired ? 500 : Math.min(60000, 3000*tentativas));
      }
    });
    sock.ev.on("messages.upsert", async ({messages})=>{
      for(const m of messages){
        const k = m.key, msg = m.message; let jid = k.remoteJid||"";
        if(!msg || msg.protocolMessage || /@(g\.us|broadcast|newsletter)$/.test(jid)) continue;
        let pn = [jid, k.remoteJidAlt].find(j=>j?.endsWith("@s.whatsapp.net"));
        if(!pn && jid.endsWith("@lid")) try{ pn = await sock.signalRepository.lidMapping.getPNForLID(jid); }catch{}
        env.chegou({minha:!!k.fromMe, id:k.id, jid, tel:pn?.split(/[:@]/)[0], texto:msg.conversation||msg.extendedTextMessage?.text||""});
      }
    });
  }
  await conecta();
  for(;;){
    await env.espera(15000);
    if(pronto && Date.now()>pronto && !await env.passo(zap)) process.exit(1);
  }
}
if(import.meta.url===pathToFileURL(process.argv[1]||"").href) main().catch(e=>{ console.error("Erro:", e.message); process.exit(1); });
