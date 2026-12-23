// writes the recording texts: text/01-12.txt (one per lesson, the intro is in 01) and text/13.txt (closing)
import fs from 'node:fs';import{LESSONS,INTRO,OUTRO}from'./content.mjs';
const N=['الأول','التاني','التالت','الرابع','الخامس'],out=(n,t)=>fs.writeFileSync(new URL(`text/${String(n).padStart(2,'0')}.txt`,import.meta.url),t+'\n');
let c=0;LESSONS.forEach((L,i)=>{if(L.qs.length!==5)throw Error(L.id);
 const t=[...(i?[]:[INTRO]),L.open,...L.qs.map(([,q,,a],k)=>`السؤال ${N[k]}. ${q}\n\n${a.map(x=>x[1]).join('\n')}`)].join('\n\n');c+=t.length;console.log(L.id,t.length);out(i+1,t)});
out(13,OUTRO);console.log('lessons',LESSONS.length,'chars',c+OUTRO.length);
