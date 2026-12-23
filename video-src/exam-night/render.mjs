// node render.mjs out.mp4 [workers] | node render.mjs shot t1,t2,...
import {createRequire} from 'node:module';import {execSync,spawn} from 'node:child_process';import fs from 'node:fs';import http from 'node:http';import path from 'node:path';
const req=createRequire(execSync('npm root -g').toString().trim()+'/x.js');const {chromium}=req('playwright');const FPS=25;
const TY={'.html':'text/html','.json':'application/json','.png':'image/png'};
const srv=http.createServer((q,r)=>{const f=path.join(process.cwd(),decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':TY[path.extname(f)]||'x/y'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const URL_=`http://127.0.0.1:${srv.address().port}/stage.html`;
async function page(){const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('PAGE ERROR',e.message));await p.goto(URL_,{timeout:120000});const total=await p.evaluate(()=>window.ready);const c=await p.context().newCDPSession(p);
 const snap=async t=>{await p.evaluate(t=>render(t),t);return Buffer.from((await c.send('Page.captureScreenshot',{format:'jpeg',quality:93,optimizeForSpeed:true})).data,'base64')};return{b,p,total,snap}}
if(process.argv[2]==='shot'){const g=await page();for(const t of process.argv[3].split(','))fs.writeFileSync(`shot-${t}.jpg`,await g.snap(+t));await g.b.close();srv.close();process.exit()}
const outf=process.argv[2],N=+(process.argv[3]||10);const g0=await page(),F=Math.round(g0.total*FPS);await g0.b.close();const S=JSON.parse(fs.readFileSync('timeline.json')).scenes;
// chunks end on scene borders so every worker builds whole scenes
const marks=[0,...S.map(s=>Math.round((s.start+s.dur)*FPS))];const chunks=[];let a=0;const want=F/(N*4);for(const m of marks)if(m-a>=want||m===F){if(m>a)chunks.push([a,m]);a=m}
fs.rmSync('chunks',{recursive:true,force:true});fs.mkdirSync('chunks');let next=0,done=0;const t0=Date.now();
await Promise.all(Array.from({length:Math.min(N,chunks.length)},async()=>{const g=await page();while(next<chunks.length){const i=next++,[x,y]=chunks[i];
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-c:v','libx264','-preset','medium','-crf','30','-vf','scale=1280:720:flags=lanczos','-tune','animation','-pix_fmt','yuv420p','-threads','2','-g','125',`chunks/${String(i).padStart(3,'0')}.mp4`],{stdio:['pipe','inherit','inherit']});const end=new Promise((r,j)=>ff.on('close',c=>c?j(Error('ffmpeg '+c)):r()));
 for(let f=x;f<y;f++){const im=await g.snap(f/FPS+1e-4);if(!ff.stdin.write(im))await new Promise(r=>ff.stdin.once('drain',r));done++}ff.stdin.end();await end}await g.b.close()}));
fs.writeFileSync('chunks/l.txt',chunks.map((_,i)=>`file '${String(i).padStart(3,'0')}.mp4'`).join('\n'));
execSync(`ffmpeg -v error -y -f concat -safe 0 -i chunks/l.txt -i track.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 112k -ar 44100 -movflags +faststart "${outf}"`,{stdio:'inherit'});console.log('frames',done,'in',((Date.now()-t0)/1000).toFixed(0)+'s');srv.close();process.exit();
