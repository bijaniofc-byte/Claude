/* Vídeo vertical 1080x1920. desenha(t) é determinística: o mesmo tempo gera sempre o mesmo quadro. */
const T=THREE,W=1080,H=1920,DUR=26,cv=document.getElementById("c"),c=cv.getContext("2d");
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,k)=>a+(b-a)*k,sv=x=>{x=cl(x);return x*x*(3-2*x)},out=x=>1-Math.pow(1-cl(x),3),
 back=x=>{x=cl(x);const s=1.9;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2)},seg=(t,a,d)=>cl((t-a)/d);
const mix=(a,b,k)=>"#"+new T.Color(a).lerp(new T.Color(b),k).getHexString();
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(W,H);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
const s=new T.Scene(),cam=new T.PerspectiveCamera(35,W/H,.1,200);s.add(cam);
const ceu=new T.HemisphereLight("#cfe4ee","#26352c",.7);s.add(ceu);
const sol=new T.DirectionalLight("#ffe6c4",.9);sol.position.set(-6,10,9);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.bias=-.0008;sol.shadow.normalBias=.03;Object.assign(sol.shadow.camera,{left:-9,right:9,top:9,bottom:-7,far:30});s.add(sol);
const frenteLuz=new T.DirectionalLight("#fff3dc",.25);frenteLuz.position.set(0,2,1);cam.add(frenteLuz);cam.add(frenteLuz.target);frenteLuz.target.position.set(0,0,-20);

/* lojas */
function loja(nome,seed){SEED=seed;const g=montaLoja(T,{biz:{nome},grupo:""},null);g.traverse(m=>{if(m.material&&!m.material.userData.b){m.material.userData.b=m.material.color.clone();m.material.userData.basic=!!m.material.isMeshBasicMaterial}if(m.isPointLight)m.userData.i=m.intensity});s.add(g);return g}
const cinza=new T.Color();
function vida(g,k){g.traverse(m=>{if(m.isPointLight)m.intensity=m.userData.i*k;const a=m.material;if(a&&a.userData.b){const b=a.userData.b,l=(b.r*.3+b.g*.59+b.b*.11)*(a.userData.basic?.28:.5);cinza.setRGB(l*.9,l,l*1.05);a.color.copy(cinza).lerp(b,k)}})}
const minha=loja("Sua Loja","00000001"),varias=[loja("Pizzaria","00000002"),loja("Salão","00000001"),loja("Academia","00000010"),loja("Pet Shop","00000007")];
varias.forEach(g=>vida(g,1));
/* pedestres */
const gente=["#d8a03c","#c8503f","#4f86a8","#e9dfca","#8a5a78"].map((cor,i)=>{const g=new T.Group(),M=x=>new T.MeshStandardMaterial({color:x,roughness:.8}),a=(geo,mat,y,x=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,0);m.castShadow=true;g.add(m);return m};
 a(new T.CylinderGeometry(.17,.25,.8,14),M(cor),.95);a(new T.SphereGeometry(.2,18,14),M(["#7a4b30","#d9a577","#a86d45","#f0c8a0","#5b3823"][i]),1.55);const p=[-1,1].map(q=>{const m=a(new T.CylinderGeometry(.07,.07,.6,8),M("#22302b"),.33,q*.1);return m});g.userData.p=p;s.add(g);return g});
function anda(g,x,z,t,dir){g.position.set(x,.1+Math.abs(Math.sin(t*9))*.05,z);g.rotation.y=dir;g.userData.p.forEach((m,i)=>m.rotation.x=Math.sin(t*9+i*Math.PI)*.6)}

/* formas */
function rr(w,h,q){const f=new T.Shape(),x=-w/2,y=-h/2;f.moveTo(x+q,y);f.lineTo(x+w-q,y);f.quadraticCurveTo(x+w,y,x+w,y+q);f.lineTo(x+w,y+h-q);f.quadraticCurveTo(x+w,y+h,x+w-q,y+h);f.lineTo(x+q,y+h);f.quadraticCurveTo(x,y+h,x,y+h-q);f.lineTo(x,y+q);f.quadraticCurveTo(x,y,x+q,y);return f}
function placa(w,h,q,tex){const g=new T.ShapeGeometry(rr(w,h,q),10),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return new T.Mesh(g,new T.MeshBasicMaterial({map:tex}))}
const corpo=(w,h,d,q,cor,o)=>{const m=new T.Mesh(new T.ExtrudeGeometry(rr(w,h,q),{depth:d,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:4,curveSegments:10}),new T.MeshStandardMaterial(Object.assign({color:cor,roughness:.35,metalness:.5},o)));m.position.z=-d;return m};
const tela=(w,h)=>{const k=document.createElement("canvas");k.width=w;k.height=h;const x=new T.CanvasTexture(k);x.anisotropy=8;return{k,c:k.getContext("2d"),x}};
const tel=tela(620,1351),fone=new T.Group();{fone.add(corpo(4.2,8.8,.34,.6,"#1b2320"));const p=placa(3.92,8.54,.48,tel.x);p.position.z=.075;fone.add(p);const n=new T.Mesh(new T.CircleGeometry(.11,20),new T.MeshBasicMaterial({color:"#0b0f0d"}));n.position.set(0,3.98,.085);fone.add(n);const v=corpo(3.6,8.2,.02,.4,"#17543e");v.position.z=-.44;fone.add(v);cam.add(fone)}
const nt=tela(1200,750),note=new T.Group();{const l=corpo(7,4.5,.12,.22,"#c9cfcb");note.add(l);const p=placa(6.7,4.19,.12,nt.x);p.position.z=.075;note.add(p);const b=corpo(7.6,4.6,.16,.25,"#b4bbb6");b.rotation.x=-Math.PI/2+.0;b.position.set(0,-2.5,2.2);note.add(b);const te=new T.Mesh(new T.PlaneGeometry(6.4,2.1),new T.MeshStandardMaterial({color:"#2a332f",roughness:.8}));te.rotation.x=-Math.PI/2;te.position.set(0,-2.27,1.4);note.add(te);cam.add(note)}

/* telas */
const F=(k,p,n=800)=>k.font=`${n} ${p}px Bri`,cx=(k,x,y,w,h,q,cor)=>{k.fillStyle=cor;k.beginPath();k.roundRect(x,y,w,h,q);k.fill()},tx=(k,t,x,y,p,cor,al="left",n=800)=>{F(k,p,n);k.fillStyle=cor;k.textAlign=al;k.textBaseline="middle";k.fillText(t,x,y)};
const VD="#17543e",OU="#e2a93f",CR="#fbf6ea",TI="#13201b",TE="#c8573c",ZAP="#25b562";
function balao(k,x,y,q,cor){k.fillStyle=cor;k.beginPath();k.arc(x,y,q,0,7);k.fill();k.beginPath();k.moveTo(x-q*.95,y+q*1.05);k.lineTo(x-q*.86,y+q*.2);k.lineTo(x-q*.15,y+q*.85);k.fill();k.fillStyle="#fff";[-1,0,1].forEach(i=>{k.beginPath();k.arc(x+i*q*.4,y,q*.13,0,7);k.fill()})}
function busca(k,t){const w=620,h=1351;k.fillStyle="#f3f5f2";k.fillRect(0,0,w,h);tx(k,"Buscar",310,170,54,TI,"center");
 cx(k,40,240,540,104,52,"#fff");k.strokeStyle="#c9d1cc";k.lineWidth=3;k.stroke();k.strokeStyle="#65736c";k.lineWidth=7;k.beginPath();k.arc(94,288,17,0,7);k.moveTo(107,301);k.lineTo(121,315);k.stroke();
 const q="sua loja",n=Math.floor(cl((t-4.5)/.95)*q.length);F(k,46,600);const txt=q.slice(0,n),lw=k.measureText(txt).width;tx(k,txt,148,293,46,TI,"left",600);if(Math.floor(t*3)%2===0&&t<6)cx(k,152+lw,266,4,52,2,VD);
 const a=seg(t,5.55,.2);if(t>=5.55&&t<6){for(let i=0;i<3;i++){k.globalAlpha=a*(.5+.5*Math.sin(t*14-i));k.fillStyle=VD;k.beginPath();k.arc(250+i*60,520,14,0,7);k.fill()}k.globalAlpha=1}
 if(t>=6){const e=back(seg(t,6,.35));k.save();k.translate(310,720);k.scale(e,e);k.fillStyle="#f4d9d2";k.beginPath();k.arc(0,-120,130,0,7);k.fill();k.strokeStyle=TE;k.lineWidth=20;k.lineCap="round";k.beginPath();k.moveTo(-46,-166);k.lineTo(46,-74);k.moveTo(46,-166);k.lineTo(-46,-74);k.stroke();tx(k,"Nenhum site",0,85,72,TI,"center");tx(k,"encontrado",0,160,72,TI,"center");k.restore()}}
const PR=[["Corte","R$ 45",TE],["Combo","R$ 70",OU],["Pacote","R$ 120","#4f86a8"],["Entrega","Grátis",VD]];
function site(k,t,t0,rol){const w=620,h=1351;k.fillStyle=CR;k.fillRect(0,0,w,h);k.save();k.translate(0,-rol);
 const bl=(i,x,y,ww,hh,fn)=>{const e=seg(t,t0+i*.17,.32);if(e<=0)return;const q=back(e);k.save();k.globalAlpha*=cl(e*3);k.translate(x+ww/2,y+hh/2);k.scale(q,q);k.translate(-ww/2,-hh/2);fn(ww,hh);k.restore()};
 bl(0,0,0,620,130,()=>{cx(k,0,0,620,130,0,VD);tx(k,"Sua Loja",40,82,46,CR);[0,1,2].forEach(i=>cx(k,528,64+i*16,52,7,4,CR))});
 bl(1,30,160,560,440,(a,b)=>{cx(k,0,0,a,b,36,OU);k.save();k.beginPath();k.roundRect(0,0,a,b,36);k.clip();k.fillStyle="#f0c46a";k.beginPath();k.arc(440,80,170,0,7);k.fill();for(let i=0;i<7;i++)cx(k,i*80,300,80,46,0,i%2?CR:TE);for(let i=0;i<7;i++){k.fillStyle=i%2?CR:TE;k.beginPath();k.arc(i*80+40,346,40,0,Math.PI);k.fill()}k.restore();tx(k,"Tudo o que",40,100,64,TI);tx(k,"você procura",40,170,64,TI)});
 bl(2,30,630,560,110,(a,b)=>{cx(k,0,0,a,b,55,ZAP);balao(k,72,52,25,"#0f7a3d");tx(k,"Pedir no WhatsApp",118,57,42,"#fff")});
 bl(3,30,775,560,60,()=>tx(k,"Serviços e preços",4,32,46,TI));
 PR.forEach((p,i)=>bl(4+i,30+(i%2)*290,850+Math.floor(i/2)*250,270,230,(a,b)=>{cx(k,0,0,a,b,30,"#fff");cx(k,18,18,a-36,96,20,p[2]);tx(k,p[0],22,148,34,TI);tx(k,p[1],22,192,38,VD)}));
 bl(8,30,1370,560,200,(a,b)=>{cx(k,0,0,a,b,30,VD);tx(k,"Aberto hoje",34,62,46,OU);tx(k,"das 9h às 19h",34,132,48,CR)});
 bl(9,30,1600,560,300,(a,b)=>{cx(k,0,0,a,b,30,"#cfe0d2");k.save();k.beginPath();k.roundRect(0,0,a,b,30);k.clip();k.strokeStyle="#fff";k.lineWidth=26;[[0,90,560,140],[0,230,560,200],[150,0,110,300],[400,0,440,300]].forEach(q=>{k.beginPath();k.moveTo(q[0],q[1]);k.lineTo(q[2],q[3]);k.stroke()});k.restore();k.fillStyle=TE;k.beginPath();k.arc(285,125,46,Math.PI*.85,Math.PI*2.15);k.lineTo(285,225);k.fill();k.fillStyle="#fff";k.beginPath();k.arc(285,125,18,0,7);k.fill()});
 k.restore()}
function desktop(k){k.fillStyle=CR;k.fillRect(0,0,1200,750);cx(k,0,0,1200,90,0,VD);tx(k,"Sua Loja",40,48,42,CR);["Início","Serviços","Contato"].forEach((q,i)=>tx(k,q,760+i*145,48,28,CR,"left",600));cx(k,40,120,1120,310,30,OU);k.fillStyle="#f0c46a";k.beginPath();k.arc(950,270,140,0,7);k.fill();tx(k,"Tudo o que",90,205,72,TI);tx(k,"você procura",90,285,72,TI);cx(k,90,340,330,64,32,ZAP);tx(k,"Pedir no WhatsApp",255,374,32,"#fff","center");PR.forEach((p,i)=>{cx(k,40+i*287,460,260,250,24,"#fff");cx(k,54+i*287,474,232,110,16,p[2]);tx(k,p[0],60+i*287,622,34,TI);tx(k,p[1],60+i*287,668,36,VD)})}

/* cartões que saem do celular */
function cartao(txt,cor,ico){const q=tela(900,250),k=q.c;k.fillStyle=cor;k.fillRect(0,0,900,250);const claro=cor===CR||cor===OU,f=claro?TI:"#fff";k.save();k.translate(125,125);ico(k,f,cor);k.restore();tx(k,txt[0],240,txt[1]?86:128,76,f);if(txt[1])tx(k,txt[1],240,168,76,f);const g=new T.Group(),b=corpo(5.4,1.5,.22,.3,mix(cor,"#000000",.25),{metalness:.05,roughness:.7});g.add(b);const p=placa(5.42,1.52,.3,q.x);p.position.z=.07;g.add(p);cam.add(g);return g}
const cards=[cartao(["Serviços","e preços"],OU,(k,f,b)=>{k.fillStyle=f;k.save();k.rotate(-.5);k.beginPath();k.roundRect(-62,-40,124,80,16);k.fill();k.fillStyle=b;k.beginPath();k.arc(-38,0,12,0,7);k.fill();k.restore()}),
 cartao(["Horário","e endereço"],CR,(k,f,b)=>{k.fillStyle=TE;k.beginPath();k.arc(0,-16,52,Math.PI*.85,Math.PI*2.15);k.lineTo(0,76);k.fill();k.fillStyle=b;k.beginPath();k.arc(0,-16,20,0,7);k.fill()}),
 cartao(["Botão de","WhatsApp"],ZAP,(k,f)=>balao2(k))];
function balao2(k){k.fillStyle="#fff";k.beginPath();k.arc(0,-4,60,0,7);k.fill();k.beginPath();k.moveTo(-60,64);k.lineTo(-52,8);k.lineTo(-10,50);k.fill();k.fillStyle=ZAP;[-1,0,1].forEach(i=>{k.beginPath();k.arc(i*26,-4,9,0,7);k.fill()})}

/* balão 3D do final */
const bal=new T.Group();{const m=new T.MeshStandardMaterial({color:ZAP,roughness:.4}),e=new T.Mesh(new T.SphereGeometry(1,40,28),m);e.scale.set(1.15,1,.5);bal.add(e);const p=new T.Mesh(new T.ConeGeometry(.34,.8,20),m);p.position.set(-.72,-.85,0);p.rotation.z=2.55;p.scale.z=.6;bal.add(p);[-1,0,1].forEach(i=>{const d=new T.Mesh(new T.SphereGeometry(.15,20,14),new T.MeshStandardMaterial({color:"#ffffff",emissive:"#999999"}));d.position.set(i*.46,0,.46);bal.add(d)});cam.add(bal)}
/* confete */
const conf=[...Array(90)].map((_,i)=>{const h=n=>{const x=Math.sin(i*12.9898+n*78.233)*43758.5453;return x-Math.floor(x)},m=new T.Mesh(new T.PlaneGeometry(.17,.28),new T.MeshBasicMaterial({color:[OU,CR,TE,ZAP,"#6fb7c9"][i%5],side:T.DoubleSide}));cam.add(m);return{m,vx:(h(1)-.5)*11,vy:3+h(2)*9,vz:(h(3)-.2)*5,g:h(4)*9+3,f:h(5)*7}});

/* legendas: [início, fim, linhas, palavras em destaque] */
const LEG=[[-.12,2,["Sua loja","é boa."],["boa."]],[2.1,3.95,["Mas ninguém","acha na internet."],["ninguém"]],[4.2,5.95,["O cliente","procura…"],["procura…"]],[6.05,7.7,["…e vai para","outra loja."],["outra"]],[8.05,10.3,["A gente cria","o seu site."],["seu","site."]],[10.45,11.9,["E a sua loja","aparece."],["aparece."]],[12.1,15.85,["O cliente vê","tudo na hora."],["tudo"]],[16.05,17.9,["No celular","e no computador."],["celular","computador."]],[18.02,19.95,["Para todo","tipo de loja."],["todo"]],[20.2,26,["Quer um site","para a sua loja?"],["site"]]];
function legenda(t){const l=LEG.find(q=>t>=q[0]&&t<q[1]);if(!l)return;const p=100,sai=1-seg(t,l[1]-.14,.14);let n=0;c.save();c.globalAlpha=l[1]===26?1:sai;
 l[2].forEach((lin,i)=>{F(c,p);const pal=lin.split(" "),es=c.measureText(" ").width,ls=pal.map(q=>c.measureText(q).width),tot=ls.reduce((a,b)=>a+b,0)+es*(pal.length-1);let x=W/2-tot/2;const y=345+i*112;pal.forEach((q,j)=>{const e=seg(t,l[0]+n++*.085,.26);if(e>0){const z=back(e);c.save();c.translate(x+ls[j]/2,y+(1-out(e))*46);c.scale(z,z);c.shadowColor="rgba(5,14,10,.65)";c.shadowBlur=26;c.shadowOffsetY=6;c.textAlign="center";c.textBaseline="middle";c.fillStyle=l[3].includes(q)?"#ffc85a":"#fffaf0";c.fillText(q,0,0);c.restore()}x+=ls[j]+es})});c.restore()}

function fundo(t){const k=sv(seg(t,8,.5)),g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,mix("#0b1210","#0f3a2b",k));g.addColorStop(.55,mix("#14231d","#23805d",k));g.addColorStop(1,mix("#0a100e","#0e2c21",k));c.fillStyle=g;c.fillRect(0,0,W,H);
 const b=t>8?Math.pow(1-((t%.5)/.5),2)*.10:0,q=c.createRadialGradient(540,1050,60,540,1050,900);q.addColorStop(0,`rgba(255,214,130,${.05+k*.17+b})`);q.addColorStop(1,"rgba(255,214,130,0)");c.fillStyle=q;c.fillRect(0,0,W,H)}
const olha=(yaw,pit,d,ay,ax=0)=>{cam.position.set(ax+Math.sin(yaw)*Math.cos(pit)*d,ay+Math.sin(pit)*d,Math.cos(yaw)*Math.cos(pit)*d);cam.lookAt(ax,ay,0)};

function desenha(t){
 const ve=(o,b)=>o.visible=b;[fone,note,bal,...cards,...varias,...gente,minha].forEach(o=>ve(o,false));conf.forEach(q=>q.m.visible=false);
 let tremeX=0;
 if(t<8){ // loja apagada, depois o celular na frente
  ve(minha,true);vida(minha,.0);minha.scale.setScalar(back(seg(t,.05,.7))*.999+.001);const z=sv(seg(t,3.7,.7));ceu.intensity=.6;sol.intensity=.6;
  olha(lerp(-.62,.2,sv(t/5)),.2+z*.06,lerp(37,31,sv(t/3.7))+z*12,lerp(3.6,5.2,z));
  [0,1,2].forEach(i=>{ve(gente[i],t>.6);const d=i===1?-1:1,x=d*(-9+((t*1.7+i*5)%18));if(Math.abs(x)>5.8)ve(gente[i],false);anda(gente[i],x,3.2-i*.35,t+i,d*Math.PI/2)});
  if(t>3.75){ve(fone,true);const e=back(seg(t,3.8,.65)),sa=sv(seg(t,7.55,.45));if(t>6&&t<6.45)tremeX=Math.sin(t*70)*.16*(1-seg(t,6,.45));fone.position.set(tremeX,lerp(-13,-1.75,e)+Math.sin(t*2)*.08,-20);fone.rotation.set(-.05,lerp(.9,-.18,out(seg(t,3.8,.9)))+Math.sin(t*1.3)*.08+sa*2.6,0);fone.scale.setScalar(.86+sa*.08);busca(tel.c,t);tel.x.needsUpdate=true}
 }else if(t<12){ // o site nasce e a loja acende
  ve(minha,true);const ab=sv(seg(t,10.1,.7)),k=sv(seg(t,10.15,.6));vida(minha,k);minha.scale.setScalar(1);ceu.intensity=lerp(.6,.78,k);sol.intensity=lerp(.6,.95,k);
  olha(lerp(.2,-.38,sv((t-8)/4)),.24,lerp(43,34,ab),lerp(5.2,4.0,ab));
  ve(fone,true);const g=out(seg(t,8,.9));fone.position.set(lerp(0,-1.75,ab)*1,-1.75+Math.sin(t*2)*.08-ab*1.75,-20+ab*1);fone.rotation.set(-.05,lerp(-.18+2.6-Math.PI*2,-.12,g)+Math.sin(t*1.3)*.1+ab*.4,ab*.06);fone.scale.setScalar(lerp(lerp(.94,.9,g),.47,ab));site(tel.c,t,8.35,sv(seg(t,9.55,.5))*300);tel.x.needsUpdate=true;
  gente.forEach((p,i)=>{const e=seg(t,10.35+i*.22,1.5);ve(p,t>10.35+i*.22&&e<1);const px=-2.65,x0=i%2?7:-7;const a=cl(e/.62),b=cl((e-.62)/.38);anda(p,lerp(x0*.8,px,a),lerp(3.1,.3,b),t+i,b>0?Math.PI:(i%2?-1:1)*Math.PI/2)});
 }else if(t<16){ // cartões
  ve(minha,true);vida(minha,1);ceu.intensity=.72;sol.intensity=.85;olha(-.38+(t-12)*.06,.3,46,6.5);
  ve(fone,true);const e=out(seg(t,12,.6)),sa=sv(seg(t,15.6,.4));fone.position.set(lerp(-1.75,-.95,e)-sa*9,lerp(-3.5,-1.9,e)+Math.sin(t*2)*.07,-20);fone.rotation.set(-.04,lerp(.28,.42,e)+Math.sin(t*1.2)*.06,.02);fone.scale.setScalar(lerp(.47,.86,e));const p1=sv(seg(t,12.9,.6)),p2=sv(seg(t,13.9,.6)),p3=sv(seg(t,14.7,.5));site(tel.c,20,0,lerp(lerp(lerp(300,560,p1),640,p2),0,p3));tel.x.needsUpdate=true;
  cards.forEach((q,i)=>{const a=12.5+i,e=seg(t,a,.5);ve(q,e>0);const z=back(e),fim=sv(seg(t,15.55+i*.06,.38));q.position.set(lerp(-1,.92,out(e))+fim*9,1.15-i*1.95+Math.sin(t*2.2+i)*.06,lerp(-19.4,-17.2,out(e)));q.rotation.set(0,lerp(-1.6,-.16,out(e))+Math.sin(t*1.7+i)*.05,(1-out(e))*.4);q.scale.setScalar(Math.max(.001,z*.7))});
 }else if(t<18){ // celular e computador
  ceu.intensity=.85;sol.intensity=.9;olha(0,.1,40,3);const a=back(seg(t,16,.55)),b=back(seg(t,16.4,.5)),sa=sv(seg(t,17.65,.35));
  ve(note,true);note.position.set(-.35,lerp(11,.35,a)+Math.sin(t*2)*.06,-21-sa*0);note.rotation.set(.16,.26+Math.sin(t*1.4)*.07,0);note.scale.setScalar(.86*(1-sa)+.001);desktop(nt.c);nt.x.needsUpdate=true;
  ve(fone,true);fone.position.set(lerp(8,1.12,b),-2.3+Math.sin(t*2+1)*.06,-15);fone.rotation.set(-.04,-.32+Math.sin(t*1.3)*.07,-.03);fone.scale.setScalar(.43*(1-sa)+.001);site(tel.c,20,0,sv(seg(t,16.9,.8))*500);tel.x.needsUpdate=true;
 }else if(t<20){ // lojas no ritmo
  const i=Math.min(3,Math.floor((t-18)/.5)),u=(t-18-i*.5)/.5,g=varias[i];ve(g,true);g.scale.setScalar(lerp(.72,1,back(u*2.2)));ceu.intensity=.78;sol.intensity=.95;olha((i%2?-1:1)*(.5-u*.14),.24,lerp(35,33,u),4);
 }else{ // final
  ve(minha,true);vida(minha,1);const e=back(seg(t,20,.6));minha.scale.setScalar(Math.max(.01,e));ceu.intensity=.78;sol.intensity=.95;olha(-.42+(t-20)*.12,.2,45,9.9);
  gente.forEach((p,i)=>{const x=(i%2?-1:1)*(-6+((t*1.1+i*2.7)%12));ve(p,t>20.5&&Math.abs(x)<5.6);anda(p,x,3.3-(i%3)*.4,t+i,(i%2?-1:1)*Math.PI/2)});
  const b=back(seg(t,20.75,.5));ve(bal,t>20.75);bal.position.set(0,2.12+Math.sin(t*2.4)*.07,-20);bal.rotation.set(0,Math.sin(t*1.8)*.35,Math.sin(t*2.4)*.05);bal.scale.setScalar(Math.max(.001,b*.6*(1+.05*Math.pow(1-((t%.5)/.5),3))));
 }
 [[8,0],[21.0,2.6]].forEach(([a,y0])=>{const u=t-a;if(u>0&&u<2.4)conf.forEach((q,i)=>{if((a===8)!==(t<12))return;q.m.visible=true;q.m.position.set(q.vx*u*.75,y0-1+q.vy*u-q.g*u*u*.62,-18+q.vz*u*.8);q.m.rotation.set(u*q.f,u*q.f*.7,i);q.m.scale.setScalar(1-sv(seg(u,1.7,.7)))})});
 fundo(t);r.render(s,cam);c.drawImage(r.domElement,0,0);
 // clarão da virada
 const fl=t>=8&&t<8.35?1-(t-8)/.35:0;if(fl){c.fillStyle=`rgba(255,240,205,${fl*.85})`;c.fillRect(0,0,W,H)}
 legenda(t);
 if(t>=20){ // número
  const e=back(seg(t,21,.45));if(t>21){c.save();c.translate(540,945);c.scale(e,e);c.shadowColor="rgba(5,14,10,.5)";c.shadowBlur=40;c.shadowOffsetY=12;cx(c,-455,-105,910,210,60,"#fffaf0");c.shadowColor="transparent";tx(c,"Me chama no WhatsApp",0,-52,44,"#12793f","center");tx(c,"(21) 97571-9823",0,30,112,TI,"center");c.restore()}
  const f=out(seg(t,21.6,.5));if(f>0){c.save();c.globalAlpha=f;c.shadowColor="rgba(5,14,10,.6)";c.shadowBlur=20;tx(c,"Felipe Bijani",540,1122+(1-f)*30,60,"#ffc85a","center");tx(c,"Sites para pequenas empresas",540,1184+(1-f)*30,42,"#fffaf0","center",600);c.restore()}
 }
 const fim=seg(t,25.6,.4);if(fim>0){c.fillStyle=`rgba(8,16,13,${fim*.0})`;c.fillRect(0,0,W,H)}
}
window.pronto=Promise.all([document.fonts.load("800 40px Bri"),document.fonts.load("600 40px Bri"),document.fonts.load("700 40px Manrope")]).then(()=>{[minha,...varias].forEach(()=>{});return refaz()});
/* o letreiro usa a fonte: monta de novo depois que ela carregou */
function refaz(){const novo=(g,n,sd)=>{s.remove(g);return loja(n,sd)};const m=novo(minha,"Sua Loja","00000001");minha.children.length=0;minha.add(...[...m.children]);s.remove(m);s.add(minha);
 [["Pizzaria","00000002"],["Salão","00000001"],["Academia","00000010"],["Pet Shop","00000007"]].forEach(([n,sd],i)=>{varias[i]=novo(varias[i],n,sd);vida(varias[i],1)});
 cartoesTexto();desenha(0)}
function cartoesTexto(){[[["Serviços","e preços"],OU],[["Horário","e endereço"],CR],[["Botão de","WhatsApp"],ZAP]].forEach(([txt,cor],i)=>{const m=cards[i].children[1].material.map,k=m.image.getContext("2d");k.fillStyle=cor;k.fillRect(232,0,668,250);const f=i===2?"#fff":TI;tx(k,txt[0],240,86,76,f);tx(k,txt[1],240,168,76,f);m.needsUpdate=true})}
