// turns content into flat scenes with narration lines -> scenes.json, lines.json
// node plan.mjs <content.mjs>   (run in the work folder, next to art/)
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';const {LESSONS,META,INTRO,OUTRO}=await import(pathToFileURL(path.resolve(process.argv[2])));
const scenes=[],lines=[];const line=(text,voice='s')=>{lines.push({text:text.replace(/\s*\/\s*/g,'، أو ').replace(/[«»()[\]]/g,''),voice});return lines.length-1;};
const HEAD={mean:'الكلمة ومعناها',ant:'الكلمة ومضادها',plu:'الكلمة وجمعها'},LINK={mean:'يعني',ant:'عكسها',plu:'جمعها'},START={mean:'نحفظ معاني الكلمات.',ant:'والكلمة ومضادها.',plu:'والكلمة وجمعها.'};
const chunk=(a,n)=>{const parts=Math.ceil(a.length/n),out=[];let i=0;for(let p=0;p<parts;p++){const c=Math.ceil((a.length-i)/(parts-p));out.push(a.slice(i,i+c));i+=c;}return out;};
const mark=t=>t.replace(/\[([^\]]*)\]/g,'<u>$1</u>');  // [word] on screen = highlighted
scenes.push({k:'intro',lead:line(INTRO)});
LESSONS.forEach((L,li)=>{const base={li,lid:L.id,lt:L.title};
 scenes.push({...base,k:'title',unit:L.unit,no:L.no,title:L.title,arts:L.arts.map(a=>/-|^e:/.test(a)?a:L.id+'-'+a),lead:line(L.open)});
 for(const s of L.scenes){const pic=p=>p&&(/-|^e:/.test(p)?p:L.id+'-'+p);
  if(s.k==='tab'){chunk(s.rows,5).forEach((rows,ci,all)=>scenes.push({...base,k:'vocab',v:'tab',lab:s.lab,part:ci?undefined:s.part,h:s.h+(all.length>1?` (${'١٢٣'[ci]})`:''),lead:ci?null:line(s.lead),items:rows.map(r=>({t:mark(r[0]),a:mark(r[1]),l:line(`${r[2]||r[0]}... ${s.link?s.link+' ':''}${r[3]||r[1]}.`)}))}));continue;}
  if(s.k==='table'){scenes.push({...base,k:'table',part:s.part,h:s.h,cols:s.cols,lead:line(s.lead),items:s.rows.map(([c,say])=>({t:c.map(mark),l:line(say)}))});continue;}
  if(s.k==='poem'){scenes.push({...base,k:'poem',h:s.h,lead:s.lead?line(s.lead):null,items:s.items.map(([a,b])=>({t:a,b,l:line(a+'، '+b+'.')}))});continue;}
  if(s.k==='beauty'){chunk(s.items,3).forEach((q,ci,all)=>scenes.push({...base,k:'qa',mode:'beauty',h:'جماليات النص'+(all.length>1?` (${'١٢٣'[ci]})`:''),lead:ci?null:line('جماليات النص. إيه الجمال في كل تعبير؟'),items:q.map(([t,a,say])=>({t,a,l:line(say||t),l2:line(a+'.')}))}));continue;}
  if(HEAD[s.k]){chunk(s.rows,5).forEach((rows,ci,all)=>scenes.push({...base,k:'vocab',v:s.k,h:HEAD[s.k]+(all.length>1?` (${'١٢٣'[ci]})`:''),lead:ci?null:line(START[s.k]),items:rows.map(r=>({t:r[0],a:r[1],l:line(`${r[2]||r[0]}... ${LINK[s.k]}: ${r[3]||r[1]}.`)}))}));continue;}
  if(s.k==='qa'){chunk(s.items,3).forEach((q,ci)=>scenes.push({...base,k:'qa',h:'أسئلة سريعة',lead:ci?null:line(s.start||'أسئلة سريعة. جاوب قبل ما تسمع الإجابة!'),items:q.map(it=>{const n=s.items.indexOf(it);return{t:mark(it[0]),a:mark(it[1]),l:line(s.say?.[n]||it[0],'m'),l2:line((s.ans?.[n]||it[1])+'.')}})}));continue;}
  if(s.k==='gold'){scenes.push({...base,k:'gold',h:s.h||'القاعدة الذهبية',art:pic(s.art),t:s.t,lead:line(s.s)});continue;}
  if(s.k==='vs'){scenes.push({...base,k:'vs',part:s.part,same:s.same,h:s.h,items:s.items.map(i=>({t:i[0],a:mark(i[1]),p:pic(i[2]),l:line(i[3])}))});continue;}
  scenes.push({...base,k:s.k,part:s.part,h:s.h,tone:s.tone,foot:s.foot,art:pic(s.art),items:s.items.map(i=>({t:mark(i[0]),p:pic(i[2]),l:line(i[1]||i[0])}))});
 }});
scenes.push({k:'outro',lead:line(OUTRO[0]),items:OUTRO.slice(1).map((o,i)=>({t:o[0],l:line(o[1])}))});
for(const s of scenes)for(const p of [s.art,...(s.arts||[]),...(s.items||[]).map(i=>i.p)])if(p&&!p.startsWith('e:')&&!fs.existsSync(`art/${p}.png`))throw Error('missing art '+p);
fs.writeFileSync('meta.json',JSON.stringify(META));fs.writeFileSync('scenes.json',JSON.stringify(scenes));fs.writeFileSync('lines.json',JSON.stringify(lines));
console.log('scenes',scenes.length,'lines',lines.length,'chars',lines.reduce((n,l)=>n+l.text.length,0));
