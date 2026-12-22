// node pontos.js UF < linhas "cidade\tendereço\tcep\tlat\tlon" > "lat\tlon\tnivel"   (linhas em ordem de cidade)
const fs=require("fs"),D=__dirname+"/../";globalThis.fetch=async u=>new Response(fs.readFileSync(D+u));
const E=eval(fs.readFileSync(D+"enderecos.js","utf8")+";Enderecos"),uf=process.argv[2];
(async()=>{const L=fs.readFileSync(0,"utf8").split("\n"),out=[];let at="",cx=null,mem=new Map();
for(const l of L){if(!l)continue;const [c,e,,la,lo]=l.split("\t"),p={lat:+la,lon:+lo};if(c!==at){at=c;mem=new Map();await E.carrega(uf,c).catch(()=>{});cx=E.limites(uf,c)}
const ok=cx?p.lat>=cx.lat[0]&&p.lat<=cx.lat[1]&&p.lon>=cx.lon[0]&&p.lon<=cx.lon[1]:true;let r=mem.get(e);if(r===undefined){r=E.acha(uf,c,e,"");mem.set(e,r)}
// 1 = ponto do número (Censo ou fonte com número), 0 = só a rua ou a região, 9 = sem posição
if(r&&r.nivel==="numero"&&(!ok||E.metros(r,p)<4000))out.push(r.lat.toFixed(5)+"\t"+r.lon.toFixed(5)+"\t1");
else if(ok)out.push(la+"\t"+lo+"\t"+(/\d/.test(e)?1:0));
else if(r)out.push(r.lat.toFixed(5)+"\t"+r.lon.toFixed(5)+"\t0");else out.push("0\t0\t9")}
process.stdout.write(out.join("\n")+"\n")})();
