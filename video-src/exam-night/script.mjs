import fs from 'node:fs';const S=JSON.parse(fs.readFileSync('scenes.json')),L=JSON.parse(fs.readFileSync('lines.json')).map(x=>x.text);
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);const NAME={intro:'المقدمة',outro:'الختام',title:'افتتاح الدرس'};
const M=JSON.parse(fs.readFileSync('meta.json'));let md='# نص الـ voice-over: '+M.title+'\n\nكل مشهد هيبقى ملف صوت لوحده. عدّلي أي جملة هنا قبل التسجيل.\n',last=-1,tot=0;const out=[];
S.forEach((s,i)=>{const t=[s.lead,...(s.items||[]).flatMap(x=>[x.l,x.l2])].filter(x=>x!=null).map(n=>L[n]);tot+=t.join(' ').length;out.push(t.join('\n'));
 if(s.li!=null&&s.li!==last){md+=`\n## الدرس ${ar(s.li+1)}: ${s.lt}\n`;last=s.li}if(s.k==='outro')md+='\n## الختام\n';
 md+=`\n**مشهد ${ar(i+1)} – ${NAME[s.k]||s.h}**\n\n${t.join('  \n')}\n`;});
fs.writeFileSync(process.argv[2]+'/voice-over.md',md);fs.writeFileSync('scene-texts.json',JSON.stringify(out));console.log(S.length,'scenes',tot,'chars; longest',Math.max(...out.map(t=>t.length)));
