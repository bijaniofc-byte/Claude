/* Maquete 3D ilustrativa do estabelecimento, montada pelo ramo e pelo nome. Não é a fachada real. */
let tresD = "", cena3d = null, three3d = null;
function carregaThree(){
  return three3d = three3d || new Promise((ok,no)=>{ const s=document.createElement("script"); s.src="three.min.js"; s.onload=()=>ok(window.THREE); s.onerror=()=>{ three3d=null; no(new Error("three")); }; document.head.appendChild(s); });
}
const ramoOf = v => { const g=v.grupo||""; return CATS.filter(c=>g.startsWith(c+" em ")).sort((a,b)=>b.length-a.length)[0] || g.split(" em ")[0]; };
function tipoLoja(v){
  const r = ramoOf(v), t = norm2(r+" "+v.biz.nome), g = GROUPS.findIndex(x=>x[1].includes(r));
  const has = re => re.test(norm2(r)) || (g<0 && re.test(t));
  if(has(/buffets infantis/)) return "evento";
  if(has(/igreja/)) return "igreja";
  if(has(/barbearia/)) return "barbearia";
  if(has(/pet|veterin|banho e tosa|agropec/)) return "pet";
  if(has(/adega|mercad|hortifruti|farmacia|acougue/)) return "loja";
  if(has(/danca|yoga|pilates/)) return "estudio";
  if(g>=0) return ["luta","fitness","comida","beleza","saude","servico","auto","loja","escritorio","escola","evento","escritorio"][g];
  return /muay|boxe|jiu|luta|judo|karate/.test(t)?"luta":/academia|cross|fit/.test(t)?"fitness":/restaur|pizza|burg|bar |lanch|cafe|padaria/.test(t)?"comida":/salao|beleza|estetica|unha/.test(t)?"beleza":/clinica|dent|saude/.test(t)?"saude":/oficina|auto|moto/.test(t)?"auto":/escola|curso/.test(t)?"escola":"loja";
}
const VISUAL = {   // parede, destaque, piso
  luta:["#8c2f2b","#e0b04a","#24282b"], fitness:["#39424a","#e2733d","#2b3034"], estudio:["#c9a58c","#8a5a78","#b98a5e"], comida:["#b4573a","#f0d9a8","#9a6b45"],
  beleza:["#c98f96","#f3dcd4","#d8c4b4"], barbearia:["#2f4858","#c8503f","#8b6a4d"], saude:["#dfe8e6","#2f9c8c","#c9d4d2"], pet:["#6fa8b8","#f2b84b","#d9cfbf"],
  servico:["#c08a3e","#2d4f73","#77736c"], auto:["#5b6770","#d8472f","#54585b"], loja:["#4f7d8c","#f0c65a","#cdb797"], escritorio:["#a9a294","#2f5d50","#8f6f52"],
  escola:["#e0a63c","#3a6ea5","#c4a37a"], evento:["#6d5a86","#f2cf83","#a37b58"], igreja:["#e6dcc8","#7a4d34","#8a6547"]
};
function montaLoja(T, v, frente){
  const g = new T.Group(), tipo = tipoLoja(v), [cp,cd,cf] = VISUAL[tipo], seed = parseInt(hash(v.biz.nome).slice(0,8),16), rnd = n => (seed>>>(n%24))%7/6;
  const mats = {}, M = (c,o) => mats[c+JSON.stringify(o||"")] = mats[c+JSON.stringify(o||"")] || new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:.02},o));
  const add = (geo,mat,x,y,z,p) => { const m=new T.Mesh(geo,typeof mat==="string"?M(mat):mat); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; (p||g).add(m); return m; };
  const box = (w,h,d,c,x,y,z,p) => add(new T.BoxGeometry(w,h,d),c,x,y,z,p);
  const cyl = (r,h,c,x,y,z,p,r2,s) => add(new T.CylinderGeometry(r2==null?r:r2,r,h,s||18),c,x,y,z,p);
  const bola = (r,c,x,y,z,p) => add(new T.SphereGeometry(r,16,12),c,x,y,z,p);
  const luz = c => new T.MeshBasicMaterial({color:c});
  const parede = "#"+new T.Color(cp).offsetHSL((rnd(3)-.5)*.05,0,(rnd(5)-.5)*.08).getHexString();
  // chão: base, calçada e rua
  box(12,.5,11,"#1b2a24",0,-.3,.4); box(12,.12,3.1,"#2b3134",0,.0,4.35); box(12,.2,6.9,"#8d948f",0,.02,-.65); box(12,.24,.18,"#b9beb8",0,.02,2.75);
  for(let i=-2;i<3;i++) box(1.1,.02,.12,"#d8c77a",i*2.4,.07,4.4);
  // vizinhos discretos
  box(1.7,3+rnd(1)*1.4,4.4,"#33443d",-5.05,1.6+rnd(1)*.7,-1.8); box(1.7,2.6+rnd(2)*1.8,4.4,"#3b4a44",5.05,1.4+rnd(2)*.9,-1.8);
  [-1,1].forEach(s=>{ for(let i=0;i<2;i++) box(.5,.6,.05,i^(s>0)?luz("#e9bd72"):M("#1a2420"),s*5.05,1.1+i*1.2,.42); });
  let alto = 0;
  if(frente) alto = montaFoto(T, g, frente, box, add, -1.8, 4.6);
  else {   // casca do prédio, com a frente aberta em vidro
  const W=7.6, H=3.3, D=4.6, z0=-1.8, zf=z0+D/2, andar = tipo!=="igreja" && tipo!=="auto" && rnd(4)>.45;
  box(W,.12,D,cf,0,.16,z0); box(W,H,.16,"#efe6d4",0,H/2+.2,z0-D/2+.08); box(.18,H,D,parede,-W/2+.09,H/2+.2,z0); box(.18,H,D,parede,W/2-.09,H/2+.2,z0);
  box(W+.1,.16,D+.1,"#d9d2c4",0,H+.28,z0); box(.5,H,.24,parede,-W/2+.25,H/2+.2,zf); box(.5,H,.24,parede,W/2-.25,H/2+.2,zf); box(W,.95,.26,parede,0,H-.2,zf);
  if(andar){ const h2=2.3, y=H+.36; box(W,h2,D-.3,parede,0,y+h2/2,z0-.05); box(W+.25,.18,D,"#d9d2c4",0,y+h2+.09,z0-.05);
    [-2.4,0,2.4].forEach((x,i)=>{ box(1.25,1.3,.1,"#e8e0d0",x,y+1.15,zf-.2); box(1.05,1.1,.12,i===seed%3?M("#22312c"):luz("#f3c987"),x,y+1.15,zf-.17); box(1.4,.1,.3,"#e8e0d0",x,y+.45,zf-.1); }); }
  else if(tipo==="igreja"){
    const f=new T.Shape(); f.moveTo(-W/2-.2,0); f.lineTo(0,2.5); f.lineTo(W/2+.2,0); f.lineTo(-W/2-.2,0);
    const t=add(new T.ExtrudeGeometry(f,{depth:D-.2,bevelEnabled:false}),parede,0,H+.36,z0-D/2+.1);
    [-1,1].forEach(s=>{ const l=Math.hypot(W/2+.2,2.5)+.2, p=box(l,.16,D+.3,cd,s*(W/4+.1),H+1.7,z0); p.rotation.z=-s*Math.atan2(2.5,W/2+.2); });
    cyl(.5,.1,luz("#ffd98a"),0,H+1.25,zf-.08).rotation.x=Math.PI/2; box(.12,1.2,.12,"#f3ead6",0,H+3.5,zf-.4); box(.7,.12,.12,"#f3ead6",0,H+3.65,zf-.4);
  } else { box(W,.4,.16,parede,0,H+.5,zf-.05); box(W,.4,.16,parede,0,H+.5,z0-D/2+.08); [-1,1].forEach(s=>box(.16,.4,D,parede,s*(W/2-.08),H+.5,z0)); cyl(.42,.7,"#4d7fa3",2.2,H+.75,z0-.9); box(1,.6,.8,"#c4cac7",-2,H+.7,z0-.6); }
  const glass = new T.MeshStandardMaterial({color:"#a9d8d0",transparent:true,opacity:.16,roughness:.1,metalness:.3});
  if(tipo!=="auto"){
    const dx = seed%2?2.2:-2.2, larg = W-1-1.3, cx = -Math.sign(dx)*.65;   // porta de um lado, vitrine do outro
    const vd=box(larg,2.1,.05,glass,cx,1.25,zf); vd.castShadow=false; box(larg,.22,.16,cd,cx,.3,zf);
    [-1,0,1].forEach(i=>box(.08,2.1,.12,"#26302c",cx+i*larg/2,1.3,zf));
    const px=Math.sign(dx)*(W/2-.5-.65); box(.08,2.2,.12,"#26302c",px-.6,1.3,zf); box(.08,2.2,.12,"#26302c",px+.6,1.3,zf);
    const porta=new T.Group(); porta.position.set(px-.55,.25,zf); porta.rotation.y=-.9; g.add(porta); const pf=box(1.05,2.05,.06,glass,.53,1.05,0,porta); pf.castShadow=false; box(.05,.5,.1,cd,.92,1,.03,porta);
    box(1.2,.03,.7,cd,px,.14,zf+.5);
  }
  // letreiro com o nome
  const cv=document.createElement("canvas"); cv.width=1024; cv.height=160; const c=cv.getContext("2d"); c.fillStyle=cd; c.fillRect(0,0,1024,160);
  c.fillStyle = new T.Color(cd).getHSL({}).l>.55?"#1c1a14":"#fff8e8"; c.textAlign="center"; c.textBaseline="middle";
  // cabe em uma linha grande ou em duas menores
  const nome=v.biz.nome.trim(), larg=t=>c.measureText(t).width, fonte=n=>c.font="700 "+n+"px Manrope, system-ui, sans-serif"; let px=104, linhas=[nome]; fonte(px);
  while(px>72 && larg(nome)>950) fonte(px-=4);
  if(larg(nome)>950){ px=64; fonte(px); const w=nome.split(/\s+/); let a=""; while(w.length && larg(a+" "+w[0])<=950 && (!a || a.length<nome.length/2)) a=(a+" "+w.shift()).trim(); let b=w.join(" "); if(!a){ a=b; b=""; }
    const corta=t=>{ if(larg(t)<=950) return t; while(t.length>3 && larg(t+"…")>950) t=t.slice(0,-1); return t.trim()+"…"; }; linhas=[corta(a),corta(b)].filter(Boolean); }
  linhas.forEach((t,i)=>c.fillText(t,512,linhas.length>1?48+i*70:86)); const tx=new T.CanvasTexture(cv); tx.anisotropy=4;
  box(W-.8,1.04,.14,"#1d2623",0,H-.12,zf+.2); const pl=add(new T.PlaneGeometry(W-.95,.92),new T.MeshBasicMaterial({map:tx}),0,H-.12,zf+.28); pl.castShadow=false;
  // toldo listrado
  if(["comida","beleza","loja","pet"].includes(tipo)) for(let i=0;i<10;i++){ const t=box(W/10,.06,1.15,i%2?"#f4ecdc":cd,-W/2+W/20+i*W/10,H-.98,zf+.62); t.rotation.x=.42; box(W/10,.2,.05,i%2?"#f4ecdc":cd,-W/2+W/20+i*W/10,H-1.3,zf+1.14); }
  // peças do interior
  const y=.22, plan=(x,z,s=1)=>{ cyl(.2*s,.4*s,"#b0623f",x,y+.2*s-.06,z,null,.26*s); [0,1,2,3,4].forEach(i=>{ const f=add(new T.ConeGeometry(.13*s,.8*s,6),"#3f8a5a",x+Math.cos(i*1.26)*.14*s,y+.7*s,z+Math.sin(i*1.26)*.14*s); f.rotation.set(Math.sin(i*1.26)*.35,0,-Math.cos(i*1.26)*.35); }); };
  const mesa=(x,z,cc)=>{ cyl(.45,.06,cc||"#c89a68",x,y+.72,z); cyl(.05,.7,"#2a2f2d",x,y+.36,z); [[.7,0],[-.7,0]].forEach(([a,b])=>{ box(.36,.06,.36,cd,x+a,y+.42,z+b); box(.05,.45,.36,cd,x+a*1.24,y+.66,z+b); cyl(.03,.42,"#2a2f2d",x+a,y+.21,z+b); }); };
  const balcao=(x,z,w)=>{ box(w,.95,.55,parede,x,y+.47,z); box(w+.12,.08,.68,"#e9dfca",x,y+.98,z); };
  const estante=(x,z,w,cores)=>{ box(w,2,.08,"#6d5138",x,y+1,z-.2); for(let l=0;l<4;l++){ box(w,.06,.42,"#8a6848",x,y+.15+l*.55,z); for(let i=0;i<w/.32-1;i++) box(.2,.2+((seed>>i)%3)*.07,.22,cores[(i+l+seed)%cores.length],x-w/2+.25+i*.32,y+.32+l*.55,z); } };
  const espelho=(x)=>{ box(.95,1.35,.06,"#caa66a",x,y+1.5,z0-D/2+.2); box(.82,1.2,.07,new T.MeshStandardMaterial({color:"#cfe6e8",roughness:.15,metalness:.5}),x,y+1.5,z0-D/2+.21); box(1,.07,.35,"#e9dfca",x,y+.75,z0-D/2+.35); };
  const cadeira=(x,z,cc)=>{ cyl(.28,.06,"#aab0ae",x,y+.05,z); cyl(.07,.45,"#aab0ae",x,y+.27,z); box(.6,.16,.6,cc,x,y+.55,z); box(.6,.75,.14,cc,x,y+.98,z+.28); [-1,1].forEach(s=>box(.09,.1,.5,"#aab0ae",x+s*.36,y+.78,z)); };
  const carro=(x,yy,z,cc,ry)=>{ const k=new T.Group(); k.position.set(x,yy,z); k.rotation.y=ry||0; g.add(k); box(2.5,.5,1.15,cc,0,.5,0,k); box(1.35,.45,1,"#20302f",-.1,.95,0,k); box(1.25,.06,1.02,cc,-.1,1.19,0,k); [[-.8,.58],[.8,.58],[-.8,-.58],[.8,-.58]].forEach(([a,b])=>{ cyl(.26,.16,"#17191a",a,.26,b,k).rotation.x=Math.PI/2; }); [-.35,.35].forEach(b=>box(.05,.14,.22,luz("#ffe9b0"),1.26,.55,b,k)); };
  const cachorro=(x,z)=>{ const k=new T.Group(); k.position.set(x,.13,z); k.rotation.y=-.6; g.add(k); const p="#c98f54"; box(.62,.32,.28,p,0,.42,0,k); [[-.22,.09],[.22,.09],[-.22,-.09],[.22,-.09]].forEach(([a,b])=>box(.09,.3,.09,p,a,.15,b,k)); box(.3,.3,.28,p,.4,.68,0,k); box(.16,.13,.16,"#f0dcc0",.6,.62,0,k); box(.05,.05,.06,"#1b1b1b",.69,.66,0,k); [-1,1].forEach(s=>box(.1,.2,.05,"#7e5228",.36,.76,s*.16,k)); box(.07,.3,.07,p,-.36,.68,0,k).rotation.z=.5; box(.07,.08,.3,"#d8472f",.24,.6,0,k); };
  const zb=z0-D/2+.5;
  ({
    luta(){ for(let i=0;i<7;i++) for(let j=0;j<4;j++) box(.98,.05,.98,(i+j)%2?"#b93a33":"#2f5f9e",-3+i*1,y+.02,z0-1.5+j*1); [-2.2,-.6,1].forEach((x,i)=>{ cyl(.02,.6,"#aab0ae",x,y+2.5,z0+.5); cyl(.25,1.25,i===1?cd:"#1d1f22",x,y+1.45,z0+.5); cyl(.255,.12,"#e9e4d8",x,y+1.75,z0+.5); }); [-1.6,-.9,1.6].forEach((x,i)=>{ bola(.16,["#d8472f","#2f5f9e","#e0b04a"][i],x,y+1.3,zb-.2); }); estante(2.8,zb,1.1,["#d8472f","#2f5f9e","#1d1f22"]); },
    fitness(){ [-2.4,-1.1].forEach(x=>{ box(.75,.16,1.6,"#1f2426",x,y+.12,z0-.2); box(.06,1.1,.06,"#aab0ae",x-.32,y+.7,z0-.9); box(.06,1.1,.06,"#aab0ae",x+.32,y+.7,z0-.9); box(.75,.3,.1,cd,x,y+1.25,z0-.9); }); box(.45,.12,1.4,cd,1.3,y+.5,z0+.1); box(.3,.4,1,"#1f2426",1.3,y+.22,z0+.1); [-.5,.5].forEach(s=>cyl(.04,1.25,"#aab0ae",1.3+s,y+.62,z0-.4)); cyl(.035,2.1,"#d5dad8",1.3,y+1.25,z0-.4).rotation.z=Math.PI/2; [-.85,.85,-.72,.72].forEach((s,i)=>cyl(i<2?.24:.32,.1,"#1d1f22",1.3+s,y+1.25,z0-.4).rotation.z=Math.PI/2); for(let i=0;i<5;i++) cyl(.13,.3,["#d8472f","#2f5f9e","#e0b04a"][i%3],2.3+i*.26,y+.5,zb).rotation.x=Math.PI/2; box(1.6,.1,.4,"#1f2426",2.7,y+.32,zb); },
    estudio(){ [-2.4,-1.2,0,1.2,2.4].forEach((x,i)=>box(.7,.04,1.7,["#8a5a78","#5f8f86","#d39a5b"][i%3],x,y+.03,z0+.2)); [-2,0,2].forEach(espelho); cyl(.035,6,"#8a6848",0,y+1,zb-.05).rotation.z=Math.PI/2; [-1,1.6].forEach((x,i)=>bola(.32,i?"#d39a5b":"#5f8f86",x,y+.33,z0-1)); plan(3,z0+1.4); },
    comida(){ balcao(-.6,z0-.9,3.6); [-1.8,-.9,0,.7].forEach(x=>{ cyl(.18,.07,cd,x,y+.7,z0-.2); cyl(.04,.68,"#2a2f2d",x,y+.34,z0-.2); }); box(3.6,1,.06,"#26302c",-.6,y+2,zb-.35); for(let i=0;i<4;i++) box(.7,.07,.03,"#f4ecdc",-1.9+i*.9,y+2.1-(i%2)*.25,zb-.3); mesa(2.3,z0-.6); mesa(-1.6,z0+1.3); [-1.8,-.5,.8].forEach(x=>{ cyl(.01,.5,"#222",x,y+2.7,z0-.6); bola(.13,luz("#ffd98a"),x,y+2.4,z0-.6); }); [-2.6,2.4].forEach(x=>{ mesa(x,1.85); cyl(.035,2.2,"#e9dfca",x,y+1.1,1.85); add(new T.ConeGeometry(1.05,.5,10),cd,x,y+2.2,1.85); }); },
    beleza(){ [-2.3,-.7,.9].forEach(x=>{ espelho(x); cadeira(x,z0-.75,cd); }); balcao(2.5,z0+.3,1.3); plan(3.1,z0+1.5); },
    barbearia(){ [-2.3,-.7,.9].forEach(x=>{ espelho(x); cadeira(x,z0-.75,"#a5382c"); }); balcao(2.6,z0+.2,1.2); const p=new T.Group(); p.position.set(-W/2-.12,1.9,zf+.3); g.add(p); cyl(.17,.12,"#d5dad8",0,.62,0,p); cyl(.17,.12,"#d5dad8",0,-.62,0,p); for(let i=0;i<10;i++) cyl(.13,.115,["#f4ecdc","#c8332b","#f4ecdc","#2c5aa0"][i%4],0,-.52+i*.115,0,p); p.name="gira"; },
    saude(){ balcao(-.4,z0-.7,2.6); box(.5,.36,.05,"#20302f",-.9,y+1.25,z0-.75); [1.7,2.4,3.1].forEach(x=>{ box(.55,.1,.55,cd,x,y+.45,z0+.3); box(.55,.55,.08,cd,x,y+.75,z0+.02); cyl(.04,.4,"#aab0ae",x,y+.2,z0+.3); }); plan(-3,z0+1.3,1.2); const k=new T.Group(); k.position.set(W/2+.15,2.6,zf+.45); g.add(k); box(.9,.3,.12,luz("#46d3ac"),0,0,0,k); box(.3,.9,.12,luz("#46d3ac"),0,0,0,k); },
    pet(){ balcao(-1,z0-.8,2.2); estante(1.9,zb,2.4,["#d8472f","#f2b84b","#5f8f86","#e9dfca"]); [-2.6].forEach(x=>{ box(1,.7,.7,"#d5dad8",x-.1,y+.36,z0+.7); box(.8,.45,.05,"#2c3835",x-.1,y+.38,z0+1.06); }); cachorro(.7,1.9); cachorro(.6,z0+.7); },
    servico(){ balcao(-1.6,z0-.6,2.4); estante(1.6,zb,2.8,["#d8a03c","#2d4f73","#a9502f","#77736c"]); [-.18,.18].forEach(s=>box(.06,2.3,.06,"#c89a68",2.6+s,y+1.1,z0+.4).rotation.x=-.2); for(let i=0;i<6;i++) box(.36,.05,.08,"#c89a68",2.6,y+.3+i*.33,z0+.62-i*.066); const f=box(2.7,1.5,1.3,"#e9e6dc",-2.4,.95,4.1); box(.75,1,1.25,"#e9e6dc",-.75,.72,4.1); box(.3,.5,1.1,"#20302f",-.5,1.1,4.1); box(2.72,.2,1.32,cd,-2.4,.9,4.1); [-3.2,-1].forEach(x=>[-.62,.62].forEach(s=>cyl(.3,.16,"#17191a",x,.36,4.1+s).rotation.x=Math.PI/2)); },
    auto(){ for(let i=0;i<4;i++) box(W-1.1,.13,.08,i%2?"#b8bfbc":"#a4acaa",0,H-.8+i*.0+.14*i-.2,zf-.1); [-1.2,1.2].forEach(s=>box(.25,2.1,.3,cd,-1+s*1.15,y+1.05,z0-.3)); box(2.6,.1,.9,"#3b4245",-1,y+.85,z0-.3); carro(-1,y+.85,z0-.3,"#c8503f",0); [0,1,2,3].forEach(i=>{ const t=add(new T.TorusGeometry(.27,.12,8,18),"#17191a",2.8,y+.12+i*.23,z0+1.2); t.rotation.x=Math.PI/2; }); box(1,1.1,.5,cd,2.6,y+.55,zb); for(let i=0;i<4;i++) box(.86,.03,.02,"#e9dfca",2.6,y+.2+i*.25,zb+.26); carro(2.6,.06,4.3,"#4f86a8",0); },
    loja(){ estante(-2,zb,2.8,["#d8472f","#f0c65a","#4f86a8","#e9dfca","#5f8f86"]); estante(1.6,zb,2.8,["#5f8f86","#f0c65a","#c98f96","#4f86a8"]); balcao(2.2,z0+.5,1.6); [-2.4,-1.2].forEach((x,i)=>{ cyl(.25,.06,"#e9dfca",x,y+.04,z0+1.4); cyl(.025,.8,"#aab0ae",x,y+.4,z0+1.4); cyl(.17,.75,i?"#c98f96":cd,x,y+1.1,z0+1.4,null,.24); bola(.14,"#e9dfca",x,y+1.65,z0+1.4); }); box(1.1,.5,.8,"#8a6848",.2,y+.25,z0+.9); for(let i=0;i<4;i++) box(.2,.2,.3,["#d8472f","#f0c65a","#4f86a8","#5f8f86"][i],-.2+i*.27,y+.6,z0+.9); },
    escritorio(){ [[-2.2,-.7],[0,-.7],[-1.1,.8]].forEach(([x,z])=>{ box(1.5,.07,.75,"#c89a68",x,y+.74,z0+z); [-.65,.65].forEach(s=>box(.06,.72,.65,"#2a2f2d",x+s,y+.36,z0+z)); box(.62,.4,.05,"#20302f",x,y+1.08,z0+z); box(.56,.34,.06,luz("#8ec7d8"),x,y+1.08,z0+z+.01); box(.45,.08,.45,cd,x,y+.46,z0+z+.62); box(.45,.5,.07,cd,x,y+.76,z0+z+.85); }); estante(2.6,zb,1.6,["#2f5d50","#a5382c","#2d4f73","#c89a68"]); plan(3,z0+1.4,1.2); },
    escola(){ box(3.6,1.4,.08,"#6d5138",-.3,y+1.65,zb-.32); box(3.4,1.2,.1,"#24473a",-.3,y+1.65,zb-.31); [0,1,2].forEach(i=>box(.8-.15*i,.05,.02,"#f4ecdc",-1.2+i*1.1,y+1.9-.2*i,zb-.24)); for(let i=0;i<4;i++) for(let j=0;j<2;j++){ const x=-2.4+i*1.35, z=z0-.3+j*1.25; box(.75,.06,.5,"#d8b27a",x,y+.62,z); cyl(.04,.6,"#2a2f2d",x,y+.3,z); box(.36,.06,.34,["#d8472f","#3a6ea5","#5f8f86"][(i+j)%3],x,y+.38,z+.45); box(.36,.4,.05,["#d8472f","#3a6ea5","#5f8f86"][(i+j)%3],x,y+.62,z+.62); } estante(3,zb,1,["#d8472f","#3a6ea5","#f0c65a"]); },
    evento(){ mesa(-2.3,z0-.4,"#f4ecdc"); mesa(0,z0+.7,"#f4ecdc"); mesa(2.3,z0-.4,"#f4ecdc"); box(3,.25,1,"#5a3b2a",0,y+.12,zb+.1); for(let i=0;i<13;i++) bola(.08,luz(["#ffd98a","#ff9f7a","#9fe0c8"][i%3]),-3.4+i*.57,H-.95-Math.sin(i/12*Math.PI*2)*.12,zf+.42); for(let i=0;i<5;i++) bola(.24,[cd,"#c98f96","#8fd0b0"][i%3],-3.1+(i%2)*.3,y+1.6+i*.24,zb+.1); },
    igreja(){ for(let j=0;j<3;j++) [-1.6,1.6].forEach(x=>{ box(2.1,.08,.4,"#8a5a3a",x,y+.45,z0-.5+j*.85); box(2.1,.5,.08,"#8a5a3a",x,y+.7,z0-.3+j*.85); box(.08,.45,.4,"#6d452b",x-1,y+.22,z0-.5+j*.85); box(.08,.45,.4,"#6d452b",x+1,y+.22,z0-.5+j*.85); }); box(.9,.04,3.9,"#8f2f2f",0,y+.02,z0); box(1.4,.9,.5,"#e9dfca",0,y+.45,zb); box(.12,1.3,.08,"#6d452b",0,y+2,zb-.3); box(.75,.12,.08,"#6d452b",0,y+2.2,zb-.3); }
  })[tipo]();
  alto = tipo==="igreja"?7:andar?6.2:4.4;
  // enfeite no telhado conforme o que a loja vende
  const oque = norm2(ramoOf(v)+" "+v.biz.nome), q = /pizz/.test(oque)?"pizza":/sorvet|gelat|picol|acai/.test(oque)?"sorvete":/lanch|burg|sandu/.test(oque)?"lanche":tipo==="fitness"?"peso":"";
  if(q){ const e=new T.Group(); e.position.set(seed%2?-2.3:2.3,(andar?H+2.85:H+.75),zf-.55); g.add(e); alto+=.8; const roda=(r,h,c,z)=>{ const m=cyl(r,h,c,0,1.05,z,e); m.rotation.x=Math.PI/2; return m; };
    [-.35,.35].forEach(x=>box(.08,.5,.08,"#2a2f2d",x,.15,0,e));
    if(q==="pizza"){ roda(.95,.14,"#c98a45",0); roda(.82,.16,"#f2c25a",.02); [[0,.45],[.45,.1],[-.42,.15],[.22,-.42],[-.3,-.4]].forEach(([x,y])=>{ const m=cyl(.16,.06,"#b9352b",x,1.05+y,.12,e); m.rotation.x=Math.PI/2; }); [[.2,.2],[-.12,-.1],[-.5,-.2],[.5,-.25]].forEach(([x,y])=>box(.12,.12,.05,"#3f8a5a",x,1.05+y,.12,e)); }
    else if(q==="lanche"){ const p="#d99a4e"; cyl(.85,.26,p,0,.5,0,e); cyl(.92,.1,"#5fa04f",0,.68,0,e); cyl(.88,.2,"#6b3a24",0,.83,0,e); box(1.35,.06,1.35,"#f2b83c",0,.96,0,e); const t=bola(.86,p,0,1.0,0,e); t.scale.y=.6; for(let i=0;i<9;i++) bola(.04,"#fbeccb",Math.cos(i*2.4)*.5,1.42-(i%3)*.05,Math.sin(i*2.4)*.45,e); }
    else if(q==="sorvete"){ const k=add(new T.ConeGeometry(.45,1.2,14),"#d8a25e",0,.75,0,e); k.rotation.x=Math.PI; bola(.5,"#f3b8c4",-.18,1.5,0,e); bola(.46,"#7a4a86",.26,1.55,.05,e); bola(.42,"#fff1d6",.02,1.98,0,e); }
    else { cyl(.07,1.9,"#d5dad8",0,.95,0,e).rotation.z=Math.PI/2; [-.72,.72].forEach(x=>{ cyl(.55,.18,cd,x,.95,0,e).rotation.z=Math.PI/2; cyl(.4,.16,"#1d1f22",x*1.25,.95,0,e).rotation.z=Math.PI/2; }); } }
  }
  // árvore e poste na calçada
  const ax = -4.9; cyl(.13,1.5,"#6d5138",ax,.85,2); [[0,2.1,0,.75],[.4,1.75,.2,.5],[-.4,1.85,-.1,.52]].forEach(([a,b,cc,r])=>add(new T.IcosahedronGeometry(r,1),M("#3f7d55",{flatShading:true}),ax+a,b,2+cc));
  cyl(.06,2.9,"#1d2623",5.7,1.55,2.3); box(.7,.07,.12,"#1d2623",5.4,3,2.3); box(.4,.06,.16,luz("#ffe2a0"),5.2,2.95,2.3);
  if(!frente){ const p1=new T.PointLight("#ffd9a0",1.1,9,1.6); p1.position.set(0,2.6,-1.6); g.add(p1); } const p2=new T.PointLight("#ffd28a",.55,6,1.6); p2.position.set(5.1,2.7,2.4); g.add(p2);
  g.userData.alto = alto; return g;
}
function limpa3d(o){ o.traverse(m=>{ if(m.geometry) m.geometry.dispose(); if(m.material){ [].concat(m.material).forEach(x=>{ if(x.map) x.map.dispose(); x.dispose(); }); } }); }
async function mostra3d(k){
  const box = $("#box3d"); if(!box) return; const f = fachDe(k), ch = k+"|"+chaveFoto(f);
  if(cena3d && cena3d.k===ch){ box.replaceChildren(cena3d.el); cena3d.liga(); return; }
  let T, frente = null;
  try{ T = await carregaThree(); await document.fonts?.ready;
    if(f) try{ frente = await preparaFrente(f); }catch(e){ console.error("foto", e); msgFoto(k,"Não consegui abrir a foto guardada. Mostrando a maquete ilustrativa."); }
    if(tresD!==k || !box.isConnected || box.classList.contains("editando")) return;
    if(!cena3d) cena3d = cria3d(T); cena3d.troca(k, frente, ch); box.replaceChildren(cena3d.el); cena3d.liga();
  }catch(e){ console.error("3d", e); if(box.isConnected) box.innerHTML = '<p class="note">Este aparelho não conseguiu mostrar o 3D.</p>'; }
}
function cria3d(T){
  const r = new T.WebGLRenderer({antialias:true,alpha:true}), el = r.domElement, calmo = matchMedia("(prefers-reduced-motion:reduce)").matches;
  r.setPixelRatio(Math.min(devicePixelRatio||1,2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  el.tabIndex = 0; el.setAttribute("role","img");
  const s = new T.Scene(), cam = new T.PerspectiveCamera(27,1,.1,100); s.add(new T.HemisphereLight("#bcd9ea","#26352c",.62));
  const sol = new T.DirectionalLight("#ffe6c4",.85); sol.position.set(-6,10,9); sol.castShadow = true; sol.shadow.mapSize.set(1024,1024); sol.shadow.bias = -.0008; sol.shadow.normalBias = .03; Object.assign(sol.shadow.camera,{left:-8,right:8,top:9,bottom:-7,far:30}); s.add(sol);
  let loja = null, yaw = .5, pitch = .22, tocou = false, t0 = 0, raf = 0, px = null;
  const quadro = t => {
    raf = 0; if(!el.isConnected || $("#scrim").classList.contains("hidden")) return;
    const w = el.parentNode.clientWidth, h = el.parentNode.clientHeight, q = r.getSize(new T.Vector2()); if(q.x!==w || q.y!==h){ r.setSize(w,h); cam.aspect = w/h; cam.updateProjectionMatrix(); }
    if(!t0) t0 = t; const e = calmo?1:Math.min(1,(t-t0)/700), sobe = 1-Math.pow(1-e,3); loja.scale.setScalar(.6+.4*sobe); loja.position.y = (sobe-1)*1.5;
    const y = tocou||calmo ? yaw : yaw+Math.sin((t-t0)/2600)*.38, a = loja.userData.alto, d = Math.max(20+a*.9, (20+a*.4)*1.25/cam.aspect);
    cam.position.set(Math.sin(y)*Math.cos(pitch)*d, a*.32+Math.sin(pitch)*d, Math.cos(y)*Math.cos(pitch)*d); cam.lookAt(0,a*.32,0);
    const gi = loja.getObjectByName("gira"); if(gi && !calmo) gi.rotation.y = t/500;
    r.render(s,cam); if(!calmo || px) raf = requestAnimationFrame(quadro);
  };
  const liga = () => { if(!raf) raf = requestAnimationFrame(quadro); };
  const gira = (dx,dy) => { if(!tocou){ yaw += calmo?0:Math.sin((performance.now()-t0)/2600)*.38; tocou = true; } yaw -= dx; pitch = Math.max(.06,Math.min(1.15,pitch+dy)); liga(); };
  el.addEventListener("pointerdown", e=>{ px = [e.clientX,e.clientY]; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", e=>{ if(px){ gira((e.clientX-px[0])*.009,(e.clientY-px[1])*.006); px = [e.clientX,e.clientY]; } });
  ["pointerup","pointercancel"].forEach(n=>el.addEventListener(n,()=>px=null));
  el.addEventListener("keydown", e=>{ const m={ArrowLeft:[.15,0],ArrowRight:[-.15,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key]; if(m){ e.preventDefault(); gira(...m); } });
  return {el, liga, k:"", troca(k, frente, ch){ if(loja){ s.remove(loja); limpa3d(loja); } loja = montaLoja(T, saved[k], frente); s.add(loja); this.k = ch||k; yaw = .5; pitch = .22; tocou = false; t0 = 0; el.setAttribute("aria-label",(frente?"Maquete 3D com a foto da frente de ":"Maquete 3D ilustrativa de ")+saved[k].biz.nome+". Use as setas para girar."); }};
}

// miniaturas nos cartões: uma imagem parada por loja, feita só quando o cartão aparece na tela
let mini3d = null; const miniPronta = {}, miniFila = []; let miniVai = false;
const miniVe = "IntersectionObserver" in window ? new IntersectionObserver(l=>l.forEach(e=>{ if(e.isIntersecting){ miniVe.unobserve(e.target); miniFila.push(e.target); miniRoda(); } }),{rootMargin:"200px"}) : null;
const miniCh = k => k+"|"+chaveFoto(fachDe(k));
const miniPoe = (el,src) => { const i = new Image(); i.alt = ""; i.src = src; el.replaceChildren(i); };
function miniaturas(){ if(!miniVe) return; miniVe.disconnect(); miniFila.length = 0; document.querySelectorAll("#screen [data-m3]").forEach(el=>{ const p = saved[el.dataset.m3] && miniPronta[miniCh(el.dataset.m3)]; p ? miniPoe(el,p) : miniVe.observe(el); }); }
async function miniRoda(){
  if(miniVai) return; miniVai = true;
  try{
    const T = await carregaThree(); await document.fonts?.ready;
    if(!mini3d){ const r = new T.WebGLRenderer({antialias:true,alpha:true}), s = new T.Scene(), cam = new T.PerspectiveCamera(27,1.9,.1,100); r.setPixelRatio(1); r.setSize(494,260); r.shadowMap.enabled = true; s.add(new T.HemisphereLight("#bcd9ea","#26352c",.62));
      const sol = new T.DirectionalLight("#ffe6c4",.85); sol.position.set(-6,10,9); sol.castShadow = true; sol.shadow.mapSize.set(1024,1024); sol.shadow.bias = -.0008; sol.shadow.normalBias = .03; Object.assign(sol.shadow.camera,{left:-8,right:8,top:9,bottom:-7,far:30}); s.add(sol); mini3d = {r,s,cam}; }
    while(miniFila.length){
      const el = miniFila.shift(), k = el.dataset.m3; if(!el.isConnected || !saved[k]) continue;
      const ch = miniCh(k);
      if(!miniPronta[ch]){ const f = fachDe(k); let frente = null; if(f) try{ frente = await preparaFrente(f); }catch(e){}
        if(!saved[k]) continue; const loja = montaLoja(T, saved[k], frente), a = loja.userData.alto, d = 20+a*.7, {r,s,cam} = mini3d; s.add(loja);
        cam.position.set(Math.sin(.42)*Math.cos(.2)*d, a*.36+Math.sin(.2)*d, Math.cos(.42)*Math.cos(.2)*d); cam.lookAt(0,a*.36,0); r.render(s,cam);
        const png = r.domElement.toDataURL("image/webp",.85); s.remove(loja); limpa3d(loja); if(f && !frente){ miniPoe(el,png); continue; } miniPronta[ch] = png; }
      miniPoe(el, miniPronta[ch]); await new Promise(ok=>setTimeout(ok,16));
    }
  }catch(e){ console.error("mini", e); miniFila.length = 0; document.querySelectorAll("#screen [data-m3]").forEach(x=>x.remove()); }
  miniVai = false;
}
