// node check.mjs : opens every scene at its end and lists text that is cut, overlaps or leaves the picture; saves shots/NN.jpg
import {createRequire} from 'node:module';import {execSync} from 'node:child_process';import fs from 'node:fs';import http from 'node:http';import path from 'node:path';
const {chromium}=createRequire(execSync('npm root -g').toString().trim()+'/x.js')('playwright');
const srv=http.createServer((q,r)=>{const f=path.join(process.cwd(),decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':{'.html':'text/html','.json':'application/json','.png':'image/png'}[path.extname(f)]||'x/y'});fs.createReadStream(f).pipe(r)});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));fs.rmSync('shots',{recursive:true,force:true});fs.mkdirSync('shots');
const S=JSON.parse(fs.readFileSync('timeline.json')).scenes;let next=0,bad=0;const b=await chromium.launch();
await Promise.all([1,2,3,4].map(async()=>{const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>{bad++;console.log('PAGE ERROR',e.message)});await p.goto(`http://127.0.0.1:${srv.address().port}/stage.html`);await p.evaluate(()=>window.ready);
 while(next<S.length){const i=next++,s=S[i];await p.evaluate(t=>render(t),s.start+s.dur-.45);
  const o=await p.evaluate(()=>{const out=[],R=e=>e.getBoundingClientRect(),q=x=>[...document.querySelectorAll('#scene '+x)];
   for(const e of q('.li,.card,.w,.a0,.q0,.tc,.art .em'))if(e.scrollHeight>e.clientHeight+(e.matches('.w,.q0,.a0')?40:3)||e.scrollWidth>e.clientWidth+3)out.push('cut: '+e.textContent.slice(0,40));
   for(const e of q('.li,.card,.hd,.lt,.tr')){const r=R(e);if(r.left<10||r.right>1910||r.top<5||r.bottom>1010&&getComputedStyle(document.getElementById('prog')).visibility==='visible')out.push('outside: '+e.textContent.slice(0,40))}
   const h=q('.hd')[0],l=q('.lt')[0];if(h&&l&&R(h).left<R(l).right+10)out.push('heading meets lesson name');
   const B=q('.li,.card');B.forEach((x,i)=>B.slice(i+1).forEach(y=>{const a=R(x),c=R(y);if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>12&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>12)out.push('boxes overlap')}));return out});
  if(o.length){bad++;console.log('scene',i,s.lid,s.k,s.h||'',o.join(' | '))}await p.screenshot({path:`shots/${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:70})}}));
await b.close();srv.close();console.log('scenes',S.length,'with problems',bad);
