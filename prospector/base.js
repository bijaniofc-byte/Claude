/* Base de lojas do Brasil (Overture Maps) e a camada de alfinetes do mapa.
   Os arquivos de lojas/ são gerados por ferramentas/lojas.py. */
const Base = (()=>{
  const idx = {}, mem = new Map();
  const nk = s => String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
  const indice = uf => idx[uf] || (idx[uf] = fetch("lojas/"+uf+".json").then(r=>{ if(!r.ok) throw new Error("lojas "+r.status); return r.json(); }).catch(e=>{ delete idx[uf]; throw e; }));
  // todas as lojas do ramo (número em CATS) na cidade
  async function carrega(uf, cidade, ramo, grupo){
    const k = [uf,nk(cidade),ramo].join("|"); if(mem.has(k)) return mem.get(k);
    const c = (await indice(uf))[nk(cidade)], f = c && (c["r"+ramo] || c["g"+grupo]); if(!f) return [];
    const r = await fetch("lojas/"+uf+f[0]+".bin"); if(!r.ok) throw new Error("lojas "+r.status);
    const parte = (await r.arrayBuffer()).slice(f[1],f[1]+f[2]);
    const col = (await new Response(new Blob([parte]).stream().pipeThrough(new DecompressionStream("gzip"))).text()).split("\x01").map(x=>x.split("\n"));
    const [nome,ende,tel,wa,ig,fb,site,ramos,la,lo,niv] = col, l = []; let a = 0, o = 0; const alvo = String(ramo);
    // academia de luta que não diz a modalidade no nome entra em todas, com aviso
    const LUTA = CATS.indexOf("Escolas de lutas (várias modalidades)"), lutas = GROUPS.find(g=>g[1].includes(CATS[LUTA]))[1].map(c=>CATS.indexOf(c)), geral = lutas.includes(ramo) ? r => r.includes(String(LUTA)) && !r.some(x=>+x!==LUTA && lutas.includes(+x)) : ()=>false;
    for(let i=0;i<nome.length;i++){ a += +la[i]; o += +lo[i]; const rs = ramos[i].split(","), talvez = !rs.includes(alvo); if(talvez && !geral(rs)) continue;
      const w = wa[i]==="=" ? tel[i] : wa[i], b = {nome:nome[i], endereco:ende[i], cidade:cidade+", "+uf, bairro:"", site:site[i]?"https://"+site[i]:"", instagram:ig[i]?"https://www.instagram.com/"+ig[i]+"/":"", facebook:fb[i]?"https://www.facebook.com/"+fb[i]:"", nota:null, avaliacoes:null, lat:+niv[i]===9?null:a/1e5, lon:+niv[i]===9?null:o/1e5, nivel:+niv[i], base:true, ...(talvez?{talvez:CATS[ramo]}:{})};
      l.push(Object.assign(b, cleanContact({telefone:tel[i], whatsapp:w, fonteContato:w?"https://wa.me/55"+w:"https://overturemaps.org/"}), cleanSocials(b), {site:cleanSite(b.site)})); }
    if(mem.size>5) mem.delete(mem.keys().next().value);
    mem.set(k,l); return l;
  }
  return {carrega};
})();

/* Desenha milhares de alfinetes, e as ruas quando o mapa está perto, em uma só tela */
const COR_PINO = {sem:"#d9b96e", ver:"#a9b8af", duv:"#9a8fd0", sc:"#5d6b63", pag:"#e88f6a", tem:"#5fa8e0"};
function camadaLojas(L){
  return L.Layer.extend({
    pontos:[], ruas:null,
    onAdd(m){ this._m = m; if(!m.getPane("lojas")) m.createPane("lojas").style.cssText = "z-index:450;pointer-events:none"; this._c = L.DomUtil.create("canvas","",m.getPane("lojas")); m.on("moveend resize viewreset",this.pinta,this); m.on("zoomstart",this._some,this); },
    onRemove(m){ this._c.remove(); m.off("moveend resize viewreset",this.pinta,this); m.off("zoomstart",this._some,this); },
    _some(){ this._c.style.opacity = 0; },
    raio(){ const z = this._m.getZoom(); return z<11?3.6:z<12?4.4:z<13?5.4:z<14?7:z<15?9:12; },
    pinta(){
      const m = this._m; if(!m || !m._loaded) return; const s = m.getSize(), F = 60, d = Math.min(devicePixelRatio||1,2), c = this._c, W = s.x+2*F, H = s.y+2*F;
      L.DomUtil.setPosition(c, m.containerPointToLayerPoint([-F,-F])); c.width = W*d; c.height = H*d; c.style.width = W+"px"; c.style.height = H+"px"; c.style.opacity = 1;
      const g = c.getContext("2d"), z = m.getZoom(), R = this.raio(), ocup = []; g.setTransform(d,0,0,d,F*d,F*d);
      const cabe = (x,y,w,h) => { if(ocup.some(o=>x<o[2]&&x+w>o[0]&&y<o[3]&&y+h>o[1])) return false; ocup.push([x,y,x+w,y+h]); return true; };
      if(this.ruas && z>=14){ const b = m.getBounds(), rs = this.ruas(b.getSouth(),b.getWest(),b.getNorth(),b.getEast()); g.lineCap = g.lineJoin = "round";
        const larg = z>=17?12:z>=16?8:z>=15?5:2.5, linhas = rs.map(r=>({nome:r.nome, l:r.l.map(p=>m.latLngToContainerPoint(p))}));
        g.strokeStyle = "#31473d"; g.lineWidth = larg; linhas.forEach(r=>{ g.beginPath(); r.l.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)); g.stroke(); });
        if(z>=16){ g.font = "600 11px Manrope,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const ja = new Map();
          linhas.sort((a,b)=>b.l.length-a.l.length).forEach(r=>{ const dentro = r.l.filter(p=>p.x>30&&p.y>30&&p.x<s.x-30&&p.y<s.y-30); if(dentro.length<2) return; const p = dentro[dentro.length>>1], t = r.nome.toLowerCase().replace(/(^|\s)(?!d[aeo]s?\s)\S/g,x=>x.toUpperCase()), w = g.measureText(t).width;
            if((ja.get(t)||[]).some(q=>Math.hypot(q.x-p.x,q.y-p.y)<260) || !cabe(p.x-w/2-4,p.y-8,w+8,16)) return; ja.set(t,[...(ja.get(t)||[]),p]);
            g.lineWidth = 3; g.strokeStyle = "#101714"; g.strokeText(t,p.x,p.y); g.fillStyle = "#b9c9bf"; g.fillText(t,p.x,p.y); }); } }
      this._vis = []; const nomes = [];
      this.pontos.forEach(o=>{ const p = m.latLngToContainerPoint([o.p.lat,o.p.lon]); if(p.x<-F||p.y<-F||p.x>s.x+F||p.y>s.y+F) return; this._vis.push({o,x:p.x,y:p.y}); });
      this._vis.sort((a,b)=>a.y-b.y).forEach(({o,x,y})=>{ const cy = y-R*1.75, cor = COR_PINO[o.c]; g.beginPath(); g.moveTo(x,y); g.arc(x,cy,R,Math.PI*.8,Math.PI*.2); g.closePath();
        g.fillStyle = o.p.aprox?"#101714":cor; g.fill(); g.lineWidth = R>6?1.6:1; g.strokeStyle = o.p.aprox?cor:"#0b100e"; g.stroke();
        if(R>6){ g.beginPath(); g.arc(x,cy,R*.36,0,7); g.fillStyle = o.p.aprox?cor:"#0b100e"; g.fill(); } if(z>=16) nomes.push([o.b.nome,x,cy]); });
      if(nomes.length){ g.font = "600 12px Manrope,sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; this._vis.forEach(v=>ocup.push([v.x-R,v.y-R*2.7,v.x+R,v.y]));
        nomes.forEach(([n,x,y])=>{ const t = n.length>26?n.slice(0,25).trim()+"…":n, w = g.measureText(t).width; if(!cabe(x+R+3,y-8,w+4,16)) return; g.lineWidth = 3.5; g.strokeStyle = "#0b100e"; g.strokeText(t,x+R+5,y); g.fillStyle = "#eef4ef"; g.fillText(t,x+R+5,y); }); }
    },
    // lojas perto do toque, da mais próxima à mais distante
    perto(pt, folga){ const R = this.raio(); return (this._vis||[]).map(v=>({b:v.o.b, d:Math.hypot(v.x-pt.x,v.y-R*1.5-pt.y)})).filter(v=>v.d<=Math.max(R*1.5,folga)).sort((a,b)=>a.d-b.d); }
  });
}
