/* Maquete feita com a foto da fachada: a foto endireitada vira a frente do prédio.
   saved[k].fach = {foto:id do arquivo, q:[4 cantos na foto, 0 a 1], andares, prop, telhado, lateral, pecas:[{t,x,y,w,h}]} */
let fotoMem = {}, frenteMem = {}, fotoMsg = {}, assets3d;
const getAssets = async () => assets3d !== undefined ? assets3d : (assets3d = window.claude?.use ? await claude.use("assets").catch(()=>null) : null);
const lim01 = n => Math.max(0,Math.min(1,Number(n)||0));
const QUAD = [[.08,.08],[.92,.08],[.92,.92],[.08,.92]];
const corHex = c => /^#[0-9a-f]{6}$/i.test(String(c||"")) ? String(c) : "";
function novoCanvas(w,h){ const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(w)); c.height=Math.max(1,Math.round(h)); return c; }
// cantos em ordem (cima-esq., cima-dir., baixo-dir., baixo-esq.) e formando uma área de verdade
function cleanQuad(q){
  if(!Array.isArray(q) || q.length!==4 || !q.every(p=>Array.isArray(p) && p.length===2 && p.every(n=>Number.isFinite(Number(n))))) return null;
  q = q.map(p=>p.map(lim01)); let s=0, vira=true;
  q.forEach((a,i)=>{ const b=q[(i+1)%4], c=q[(i+2)%4]; s+=a[0]*b[1]-b[0]*a[1]; if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<=0) vira=false; });
  return vira && s/2>.01 ? q : null;
}
// transformação que leva o quadrado (0..1) aos quatro cantos, e a inversa
function homografia([a,b,c,d]){
  const dx1=b[0]-c[0], dx2=d[0]-c[0], sx=a[0]-b[0]+c[0]-d[0], dy1=b[1]-c[1], dy2=d[1]-c[1], sy=a[1]-b[1]+c[1]-d[1], den=dx1*dy2-dx2*dy1, g=(sx*dy2-dx2*sy)/den, h=(dx1*sy-sx*dy1)/den;
  return [b[0]-a[0]+g*b[0], d[0]-a[0]+h*d[0], a[0], b[1]-a[1]+g*b[1], d[1]-a[1]+h*d[1], a[1], g, h, 1];
}
const aplica = (m,x,y) => { const w=m[6]*x+m[7]*y+m[8]; return [(m[0]*x+m[1]*y+m[2])/w, (m[3]*x+m[4]*y+m[5])/w]; };
const inversa = ([a,b,c,d,e,f,g,h,i]) => [e*i-f*h, c*h-b*i, b*f-c*e, f*g-d*i, a*i-c*g, c*d-a*f, d*h-e*g, b*g-a*h, a*e-b*d];
const propDoQuad = (q,w,h) => { const l=(p,r)=>Math.hypot((p[0]-r[0])*w,(p[1]-r[1])*h); return (l(q[0],q[1])+l(q[3],q[2]))/(l(q[0],q[3])+l(q[1],q[2])); };
function endireita(src, q, prop){
  const W = prop>=1?960:Math.round(960*prop), H = prop>=1?Math.round(960/prop):960, out=novoCanvas(W,H), c=out.getContext("2d"), dst=c.createImageData(W,H), sw=src.width, sh=src.height, s=src.getContext("2d").getImageData(0,0,sw,sh).data, m=homografia(q), D=dst.data;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const [u,v]=aplica(m,(x+.5)/W,(y+.5)/H), fx=Math.max(0,Math.min(sw-1.001,u*sw-.5)), fy=Math.max(0,Math.min(sh-1.001,v*sh-.5)), x0=fx|0, y0=fy|0, ax=fx-x0, ay=fy-y0, i=(y0*sw+x0)*4, j=i+sw*4, o=(y*W+x)*4;
    for(let k=0;k<3;k++) D[o+k]=(s[i+k]*(1-ax)+s[i+4+k]*ax)*(1-ay)+(s[j+k]*(1-ax)+s[j+4+k]*ax)*ay; D[o+3]=255;
  }
  c.putImageData(dst,0,0); return out;
}
function corMedia(cv,x,y,w,h){ const c=novoCanvas(1,1), g=c.getContext("2d"); g.imageSmoothingQuality="high"; g.drawImage(cv,x*cv.width,y*cv.height,Math.max(1,w*cv.width),Math.max(1,h*cv.height),0,0,1,1); return "#"+[...g.getImageData(0,0,1,1).data].slice(0,3).map(n=>n.toString(16).padStart(2,"0")).join(""); }
async function abreFoto(id){
  if(fotoMem[id]) return fotoMem[id];
  const im = new Image(); im.src = "/_blob/"+encodeURIComponent(id); await im.decode();
  const c = novoCanvas(im.naturalWidth,im.naturalHeight); c.getContext("2d",{willReadFrequently:true}).drawImage(im,0,0); return fotoMem[id] = c;
}
const chaveFoto = f => f ? f.foto+JSON.stringify([f.q,f.prop,f.andares,f.telhado,f.lateral,f.pecas]) : "";
async function preparaFrente(f){
  if(!f) return null; const ch = chaveFoto(f); if(frenteMem.ch===ch) return frenteMem;
  const src = await abreFoto(f.foto), q = cleanQuad(f.q)||QUAD, prop = Math.max(.35,Math.min(3.6, f.prop || propDoQuad(q,src.width,src.height)));
  const inv = inversa(homografia(q));
  const pecas = (f.pecas||[]).map(p=>{ const c=[[p.x,p.y],[p.x+p.w,p.y],[p.x+p.w,p.y+p.h],[p.x,p.y+p.h]].map(([x,y])=>aplica(inv,x,y)), xs=c.map(a=>lim01(a[0])), ys=c.map(a=>lim01(a[1])), x=Math.min(...xs), y=Math.min(...ys); return {t:p.t,x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}; }).filter(p=>p.w>.04 && p.h>.02 && p.h<.6);
  return frenteMem = {ch, cv:endireita(src,q,prop), prop, pecas, f};
}
// prédio com a foto na frente; devolve a altura para enquadrar a câmera
function montaFoto(T, g, fr, box, add, z0, D){
  const {cv,prop,pecas,f} = fr, zf=z0+D/2; let H=3.1*Math.max(1,Math.min(4,f.andares||1)), W=H*prop; const k=Math.min(8.2/W,7/H,Math.max(1,5/W)); W*=k; H*=k;
  const tx=new T.CanvasTexture(cv); tx.anisotropy=8; tx.minFilter=T.LinearFilter; const foto=new T.MeshBasicMaterial({map:tx,side:T.DoubleSide});
  const y0=.13, lat=f.lateral||corMedia(cv,0,.1,.06,.7), topo=corMedia(cv,.1,0,.8,.04), ex=p=>-W/2+p*W, ey=p=>y0+H-p*H;
  box(W,H,D,lat,0,y0+H/2,z0);
  const face=(p,z)=>{ const geo=new T.PlaneGeometry(p.w*W,p.h*H), uv=geo.attributes.uv; for(let i=0;i<uv.count;i++) uv.setXY(i,p.x+uv.getX(i)*p.w,1-(p.y+(1-uv.getY(i))*p.h)); const m=add(geo,foto,ex(p.x+p.w/2),ey(p.y+p.h/2),z); m.castShadow=false; return m; };
  face({x:0,y:0,w:1,h:1},zf+.012);
  if(f.telhado==="duas_aguas"||f.telhado==="telha"){ const s=new T.Shape(), h=Math.min(1.5,W*.22); s.moveTo(-D/2-.25,0); s.lineTo(0,h); s.lineTo(D/2+.25,0); s.lineTo(-D/2-.25,0); const t=add(new T.ExtrudeGeometry(s,{depth:W+.3,bevelEnabled:false}),"#8a4a34",-W/2-.15,y0+H,z0); t.rotation.y=Math.PI/2; }
  else { box(W+.06,.14,D+.06,topo,0,y0+H+.06,z0); box(W-.3,.05,D-.3,"#a9aca6",0,y0+H+.14,z0); if((f.andares||1)<3) add(new T.CylinderGeometry(.38,.38,.6,18),"#4d7fa3",W*.22,y0+H+.45,z0-.9); }
  // relevo: letreiro, marquise e varanda saltam; o toldo desce inclinado
  pecas.forEach(p=>{
    const out={letreiro:.16,marquise:.6,varanda:.5,toldo:.8}[p.t]; if(!out) return; const cor=corMedia(cv,p.x,p.y,p.w,p.h), w=p.w*W, h=p.h*H, cx=ex(p.x+p.w/2), cy=ey(p.y+p.h/2);
    if(p.t==="toldo"){
      const m=face(p,zf+.03), a=m.geometry.attributes.position; for(let i=0;i<a.count;i++) if(a.getY(i)<0) a.setZ(i,out); a.needsUpdate=true; m.geometry.computeBoundingSphere(); m.castShadow=true;
      [-1,1].forEach(s=>{ const t=new T.BufferGeometry(); t.setAttribute("position",new T.Float32BufferAttribute([0,h/2,0, 0,-h/2,out, 0,-h/2,0],3)); t.computeVertexNormals(); add(t,new T.MeshStandardMaterial({color:cor,side:T.DoubleSide}),cx+s*w/2,cy,zf+.03); });
    } else { box(w,h,out,cor,cx,cy,zf+out/2); face(p,zf+out+.012); }
  });
  return y0+H+(f.telhado==="duas_aguas"||f.telhado==="telha"?1.2:.4);
}

/* ---------- escolher, ler e ajustar a foto ---------- */
const TIPOS_PECA = ["letreiro","toldo","marquise","varanda"];
function cleanFach(o, cv){
  const q = cleanQuad(o?.cantos), px = q && propDoQuad(q,cv.width,cv.height), n = Number(o?.largura_altura);
  return {q:q||QUAD, andares:Math.max(1,Math.min(6,Math.round(Number(o?.andares))||1)), prop: q && n>.3 && n<4 && n/px>.5 && n/px<2.5 ? Math.round(n*100)/100 : 0,
    telhado:["plano","telha","duas_aguas"].includes(o?.telhado)?o.telhado:"plano", lateral:corHex(o?.cor_parede),
    pecas:(Array.isArray(o?.pecas)?o.pecas:[]).filter(p=>TIPOS_PECA.includes(p?.tipo) && Array.isArray(p.caixa) && p.caixa.length===4).slice(0,8).map(p=>{ const [x,y,x2,y2]=p.caixa.map(lim01); return {t:p.tipo,x,y,w:x2-x,h:y2-y}; }).filter(p=>p.w>0&&p.h>0)};
}
function msgFoto(k, t){ if(t) fotoMsg[k]=t; else delete fotoMsg[k]; const e=$("#fotoMsg"); if(e && openK===k) e.textContent=t||""; }
async function usaFoto(k, file){
  const v = saved[k]; if(!v || !file) return; let cv, blob;
  try{
    const bm = await createImageBitmap(file,{imageOrientation:"from-image"}), e = Math.min(1,1400/Math.max(bm.width,bm.height)); cv = novoCanvas(bm.width*e,bm.height*e);
    cv.getContext("2d",{willReadFrequently:true}).drawImage(bm,0,0,cv.width,cv.height); blob = await new Promise(r=>cv.toBlob(r,"image/jpeg",.86)); if(!blob) throw 0;
  }catch(e){ return msgFoto(k,"Não consegui abrir essa imagem. Use uma foto JPG ou PNG, ou um print da tela."); }
  msgFoto(k,"Olhando a foto para montar a maquete. Leva até um minuto…"); $("#sheet").classList.add("lendo");
  let f = null, aviso = "";
  try{
    const s = await getSample(), l = await s.limits(); if(!l?.images) throw {semImagem:1};
    const o = await s.json(`A imagem mostra a rua em frente a um estabelecimento chamado "${v.biz.nome}" (ramo: ${ramoOf(v)}). Meça a fachada DELE para uma maquete 3D. Ignore pessoas, carros e a barra de aplicativo, se for um print de tela.
Todas as coordenadas são frações da imagem inteira: x de 0 (esquerda) a 1 (direita), y de 0 (topo) a 1 (base).
Responda SOMENTE com JSON: {"achou":true,"cantos":[[x,y],[x,y],[x,y],[x,y]],"andares":1,"largura_altura":1.6,"telhado":"plano","cor_parede":"#rrggbb","pecas":[{"tipo":"letreiro","caixa":[x1,y1,x2,y2]}]}
- cantos: a parede da frente só deste estabelecimento, na ordem cima-esquerda, cima-direita, baixo-direita, baixo-esquerda, seguindo a perspectiva. Do topo do prédio (ou do que aparece dele) até o encontro com a calçada. Não inclua vizinhos, céu nem calçada.
- largura_altura: largura dividida pela altura dessa frente na vida real, já descontando a perspectiva.
- telhado: "plano", "telha" ou "duas_aguas". cor_parede: a cor principal da parede.
- pecas: só o que realmente aparece saltando da parede: "letreiro", "toldo", "marquise" ou "varanda", com a caixa bem justa.
Se a imagem não mostrar a frente de um estabelecimento, responda {"achou":false}.`, {images:[blob], modelTier:"complex"});
    if(o?.achou===false) aviso = "Não reconheci uma fachada nessa foto. Marque os cantos da loja abaixo ou escolha outra foto.";
    else { f = cleanFach(o,cv); if(!cleanQuad(o?.cantos)) aviso = "Não consegui achar os cantos da loja. Marque abaixo."; }
  }catch(e){ console.error("foto", e?.code, e?.message); aviso = (e?.semImagem ? "Aqui o Claude não consegue ler fotos." : e?.code==="rate_limited" ? "Muitas pesquisas seguidas para ler a foto agora." : "Não consegui ler a foto sozinho.")+" Marque os cantos da loja abaixo."; }
  $("#sheet").classList.remove("lendo");
  if(!saved[k]) return;
  f = f || cleanFach(null,cv);
  let id = "", semSalvar = false;
  try{ const a = await getAssets(); if(!a) throw new Error("assets"); id = (await a.upload(blob)).id; }catch(e){ console.error("foto upload", e?.code, e?.message); semSalvar = true; id = "local-"+Date.now(); }
  if(!saved[k]) return;
  fotoMem[id] = cv; const velho = saved[k].fach?.foto; f.foto = id;
  if(semSalvar){ fotoSessao[k] = f; } else { delete fotoSessao[k]; saved[k].fach = f; persist(); if(velho) apagaFoto(velho); }
  msgFoto(k, aviso || (semSalvar ? "A foto vale só até você fechar o app: não consegui guardar." : ""));
  if(openK===k && tresD===k){ openSheet(k); if(aviso) ajustaFoto(k); }
}
// foto que não pôde ser guardada fica só enquanto o app está aberto
let fotoSessao = {};
const fachDe = k => fotoSessao[k] || saved[k]?.fach || null;
async function apagaFoto(id){ if(!id || id.startsWith("local-")) return; delete fotoMem[id]; try{ const a = await getAssets(); await a?.delete(id); }catch(e){ console.error("foto delete", e?.code); } }
function tiraFoto(k){ const id = saved[k]?.fach?.foto; delete fotoSessao[k]; delete saved[k].fach; persist(); msgFoto(k,""); apagaFoto(id); openSheet(k); }
async function ajustaFoto(k){
  const f = fachDe(k), box = $("#box3d"); if(!f || !box) return; let src; try{ src = await abreFoto(f.foto); }catch(e){ return msgFoto(k,"Não consegui abrir a foto guardada. Escolha de novo."); }
  if(!box.isConnected) return; let q = (cleanQuad(f.q)||QUAD).map(p=>[...p]);
  box.innerHTML = '<div class="recorte"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon/></svg></div>'; box.classList.add("editando");
  const area = box.firstChild, e = Math.min((box.clientWidth-44)/src.width,(box.clientHeight-44)/src.height), cv = novoCanvas(src.width,src.height); cv.getContext("2d").drawImage(src,0,0); area.style.width = src.width*e+"px"; area.style.height = src.height*e+"px"; area.prepend(cv);
  const pos = () => { area.querySelector("polygon").setAttribute("points",q.map(p=>p.map(n=>n*100).join()).join(" ")); area.querySelectorAll("button").forEach((b,i)=>{ b.style.left=q[i][0]*100+"%"; b.style.top=q[i][1]*100+"%"; }); };
  ["de cima à esquerda","de cima à direita","de baixo à direita","de baixo à esquerda"].forEach((t,i)=>{ const b=document.createElement("button"); b.type="button"; b.className="canto"; b.setAttribute("aria-label","Canto "+t+". Use as setas para mover."); area.append(b);
    b.onpointerdown = ev=>{ ev.preventDefault(); b.focus(); b.setPointerCapture(ev.pointerId); b.onpointermove = m=>{ const r=area.getBoundingClientRect(); q[i]=[lim01((m.clientX-r.left)/r.width),lim01((m.clientY-r.top)/r.height)]; pos(); }; };
    b.onpointerup = b.onpointercancel = ()=>{ b.onpointermove=null; };
    b.onkeydown = ev=>{ const m={ArrowLeft:[-.01,0],ArrowRight:[.01,0],ArrowUp:[0,-.01],ArrowDown:[0,.01]}[ev.key]; if(m){ ev.preventDefault(); q[i]=[lim01(q[i][0]+m[0]),lim01(q[i][1]+m[1])]; pos(); } }; });
  pos();
  const bar = $("#fotoBar"); bar.innerHTML = '<button class="btn main sm" id="recOk">Montar maquete</button><button class="btn sm" id="recNo">Cancelar</button>'; if(!fotoMsg[k]) msgFoto(k,"Arraste os quatro pontos até os cantos da frente da loja.");
  $("#recNo").onclick = ()=>{ msgFoto(k,""); openSheet(k); };
  $("#recOk").onclick = ()=>{ if(!cleanQuad(q)) return msgFoto(k,"Os pontos se cruzaram. Deixe um em cada canto da loja."); f.q = q.map(p=>p.map(n=>Math.round(n*1e4)/1e4)); f.prop = 0; persist(); msgFoto(k,""); openSheet(k); };
}
function foto3dHtml(k){
  const v = saved[k], f = fachDe(k), esc_ = '<input type="file" id="fotoIn" accept="image/*" class="oculto">';
  return `<div class="box3d" id="box3d"><p class="note">Montando a maquete…</p></div>
    <p class="note" id="fotoMsg" role="status">${esc(fotoMsg[k]||"")}</p>
    ${f?`<p class="note">A frente é a foto que você escolheu. Laterais, fundo e vizinhos são inventados. Arraste para girar.</p>
      <div class="row" id="fotoBar"><button class="btn sm" id="fotoAj">Ajustar cantos</button><label class="btn sm" for="fotoIn">Trocar foto</label><button class="btn sm" id="fotoDel">Tirar foto</button></div>`
    :`<p class="note">Esta maquete é ilustrativa, montada pelo ramo. Para ficar igual à loja, <a href="${esc(mapsUrl(v.biz))}" target="_blank" rel="noopener">abra as fotos no Google Maps</a>, tire um print da frente e escolha aqui.</p>
      <div class="row" id="fotoBar"><label class="btn main sm" for="fotoIn">Usar foto da fachada</label></div>`}${esc_}`;
}
function liga3dFoto(k){
  $("#fotoIn").onchange = e=>{ const a=e.target.files[0]; e.target.value=""; usaFoto(k,a); };
  if($("#fotoAj")) $("#fotoAj").onclick = ()=>ajustaFoto(k);
  if($("#fotoDel")) $("#fotoDel").onclick = e=>{ if(e.target.dataset.ok) tiraFoto(k); else { e.target.dataset.ok=1; e.target.textContent="Toque de novo"; } };
}
