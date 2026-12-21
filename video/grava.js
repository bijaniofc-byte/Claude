// node grava.js foto 1,5,9   |   node grava.js video <parte> <de>
const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process'),path=require('path');
(async()=>{const [,,modo,a,b,saida]=process.argv,FPS=30,TOT=26*FPS;
const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']}),p=await br.newPage({viewport:{width:540,height:960}});
p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+path.join(__dirname,'cena.html'));await p.evaluate(()=>window.pronto);
const q=(t,k)=>p.evaluate(([t,k])=>{desenha(t);return cv.toDataURL('image/jpeg',k).split(',')[1]},[t,k]);
if(modo==='foto'){for(const t of a.split(','))fs.writeFileSync(path.join(b,`q${t}.jpg`),Buffer.from(await q(+t,.85),'base64'))}
else{const i0=Math.round(TOT*a/b),i1=Math.round(TOT*(+a+1)/b),ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',FPS,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-threads','1',saida],{stdio:['pipe','inherit','inherit']});
for(let i=i0;i<i1;i++){const d=Buffer.from(await q(i/FPS,.95),'base64');if(!ff.stdin.write(d))await new Promise(k=>ff.stdin.once('drain',k))}ff.stdin.end();await new Promise(k=>ff.on('close',k));console.log('parte',a,i1-i0)}
await br.close()})()
