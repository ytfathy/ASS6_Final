/* Section 4 — «أنشئ امتحان»: the student picks lessons, number of questions, time and mode (practice = instant correction,
   test = corrected after submitting). Questions come from every source in the app: the MCQ bank, the Assessment Book, the
   Student Book (drills, unit assessments, general review), the map revision sheets and the November review. Grading and answer controls are shared with
   js/assess.js. Exams can be printed (blank paper or answer key) and are kept in the student's account (/api/exams) plus on
   this device. */
(function(){
'use strict';
const {esc,ar,icon,state,$}=App;
const B=window.BOOK;
const key=s=>String(s).replace(/[^ء-ي]/g,'');
/* topics = the 12 lessons of the Student Book + one comprehensive review per unit */
const TOPICS=[];B.units.forEach(u=>{B.lessons.filter(l=>l.unit===u.n).forEach(l=>TOPICS.push({id:l.id,unit:u.n,lesson:l.n,title:l.title}));TOPICS.push({id:'u'+u.n+'r',unit:u.n,lesson:0,title:'مراجعة شاملة على الوحدة'});});
const TYPES=[['m','اختر الإجابة الصحيحة'],['tf','ضع علامة (✓) أمام العبارة الصحيحة وعلامة (✗) أمام العبارة الخطأ مع تصويب الخطأ'],['c','أكمل العبارات التالية'],['w','أجب عن الأسئلة التالية'],['o','رتّب ما يلي'],['t','أكمل الجداول التالية'],['map','أجب عن أسئلة الخرائط التالية']];
const TNAME={m:'اختيار من متعدد',tf:'صواب أم خطأ',c:'أكمل',w:'أسئلة مقالية',o:'ترتيب',t:'جداول ومقارنات',map:'خرائط'};
const kind=q=>q.k==='pin'?'map':q.k;

/* ---------- question pool: every item is shaped like an Assessment-Book item ({k,text,opts,a}); items without a model answer are left out ---------- */
const POOL={},BYID={};TOPICS.forEach(t=>POOL[t.id]=[]);
const add=(tid,q,src)=>{if(!tid||BYID[q.id]||!TNAME[kind(q)]||q.a===undefined)return;q.src=src;BYID[q.id]=q;POOL[tid].push(q);};
window.MCQ.forEach(u=>u.groups.forEach(g=>{const t=TOPICS.find(t=>t.unit===u.n&&t.lesson===g.lesson);g.q.forEach(q=>add(t&&t.id,{id:q.id,k:'m',text:q.t,opts:q.o,a:q.a},'بنك الأسئلة'));}));
const LOOK=/صور|الشكل|خريط|أمامك|المقابلة/; // the question refers to a picture: attach the last one shown before it
window.ASSESS.forEach(u=>u.lessons.forEach(l=>{
  const tid=/تدريب شامل/.test(l.title)?'u'+u.n+'r':(TOPICS.find(t=>t.unit===u.n&&t.lesson&&key(t.title)===key(l.title))||{}).id;
  l.periods.forEach(p=>p.sections.forEach(s=>{let head=null,img=null,tbl=null,note=null,sect='';s.items.forEach(it=>{
    if(it.k==='g'){img=tbl=note=null;sect=it.text.replace(/^[^:]*:\s*/,'');return;}if(it.k==='img'){img=it.img;return;}if(it.k==='tbl'){tbl=it;return;}if(it.k==='i'){note=it.text;return;}
    if(it.k==='h'){head=it.text;return;}
    let pre=head&&/^(-|[أبجده]|\(.\))$/.test(it.n)?head:null;if(!pre)head=null;
    const q=Object.assign({},it,{text:it.text||sect}),look=LOOK.test(it.text)||LOOK.test(pre||'');
    if(look&&!q.img){if(img)q.img=img;else if(note&&!pre)pre=note;}
    if(tbl&&/الجدول/.test((pre||'')+it.text)&&it.k!=='t')q.tbl=tbl;
    q.pre=pre;add(tid,q,'كتاب التقييمات');});}));}));
Object.keys(window.BOOK_QUESTIONS).forEach(t=>window.BOOK_QUESTIONS[t].forEach(q=>add(t,q,'كتاب الطالب')));
window.UNIT_TESTS.forEach(T=>{let head='';T.items.forEach(it=>{if(it.k==='g')head=it.text.replace(/^[^:]*:\s*/,'');else if(it.id)add('u'+T.unit+'r',Object.assign({},it,{pre:it.k==='w'?head:null}),'كتاب الطالب – '+T.title);});});
/* November review (the old «surprise» file): matching questions become one multiple-choice question per pair */
window.SURPRISE.forEach(u=>{const tid={1:'u2l1',2:'u1l4',3:'u2l2'}[u.n],src='مراجعة نوفمبر';u.q.forEach(q=>{
  if(q.k==='m')add(tid,{id:q.id,k:'m',text:q.t,opts:q.o,a:q.a,ex:q.ex},src);
  else if(q.k==='tf')add(tid,{id:q.id,k:'tf',nofix:1,text:q.t,a:{v:q.a?'t':'f',fix:[]},ex:q.ex},src);
  else if(q.k==='match')q.pairs.forEach((p,i)=>add(tid,{id:q.id+'-'+i,k:'m',pre:q.t,text:p[0],opts:q.pairs.map(x=>x[1]),a:i},src));
  else{const show=q.items.map((_,i)=>i).sort((a,b)=>(b%2-a%2)||a-b);add(tid,{id:q.id,k:'o',text:q.t,opts:show.map(i=>q.items[i]),a:q.items.map((_,i)=>show.indexOf(i)),ex:q.ex},src);}});});
/* map revision sheets: every blank is a question of its own, shown with its map; the number refers to the map */
window.MAP_REVIEW.forEach(m=>m.items.forEach(it=>{if(it.id)add(m.topic,it.k==='tf'?Object.assign({},it):Object.assign({},it,{img:m.img,text:`رقم (${it.n}) على الخريطة: ${it.text}`}),'مراجعة خرائط');}));
/* the same question often appears in several books: an exam gets it once */
const same=q=>kind(q)+key(q.pre||'')+'|'+key(q.text)+'|'+(q.img||'')+(q.text.match(/\d|[٠-٩]/g)||'');
const lists=(tids,k)=>{const seen=new Set();return tids.map(t=>POOL[t].filter(q=>kind(q)===k&&!seen.has(same(q))&&seen.add(same(q))));};
const avail=(tids,k)=>lists(tids,k).reduce((s,l)=>s+l.length,0);
App.examPool=POOL;

/* ---------- account sync: /api/exams (Supabase, per student); the device copy keeps working offline ---------- */
let online=null;
const api=(method,body,q)=>fetch('/api/exams'+(q||''),{method,credentials:'same-origin',headers:body?{'content-type':'application/json'}:{},body:body&&JSON.stringify(body)})
  .then(r=>r.ok?r.json():r.json().catch(()=>({})).then(e=>Promise.reject(e.error||r.status)));
const pushT={};
function push(e,now){e.upd=Date.now();App.save();clearTimeout(pushT[e.id]);pushT[e.id]=setTimeout(()=>api('POST',{id:e.id,data:e}).then(()=>{e.synced=e.upd;online=true;App.save();paintSync();},()=>{online=false;paintSync();}),now?0:1500);}
function pull(){return api('GET').then(list=>{online=true;list.forEach(d=>{const i=state.exams.findIndex(x=>x.id===d.id);if(i<0)state.exams.push(d);else if((d.upd||0)>(state.exams[i].upd||0))state.exams[i]=d;});
  state.exams.forEach(e=>{if((e.synced||0)<(e.upd||0))push(e,1);});App.save();},()=>{online=false;});}
function paintSync(){const el=$('#exsync');if(el)el.innerHTML=online?`<span class="pill g">✓ محفوظة في حسابك</span>`:online===false?`<span class="pill y">محفوظة على هذا الجهاز فقط (تعذّر الاتصال بالحساب)</span>`:'';}

/* ---------- building an exam ---------- */
const MAX=100;
/* share a total over the question types, mostly short-answer types, never more than what is available */
const MIX=['m','tf','c','m','w','m','tf','c','t','m','w','o','map'];
function spread(total,av){const c={};TYPES.forEach(([k])=>c[k]=0);let n=0,took=true;
  while(n<total&&took){took=false;for(const k of MIX)if(n<total&&c[k]<av[k]){c[k]++;n++;took=true;}}return c;}
/* questions are drawn evenly from the chosen lessons */
function make(title,tids,counts,mode,mins){const items=[];
  TYPES.forEach(([k])=>{const n=counts[k]||0;if(!n)return;const L=lists(tids,k).map(l=>App.shuffle(l)),got=[];
    for(let r=0;got.length<n&&L.some(l=>l.length);r++)L.forEach(l=>{if(got.length<n&&l.length)got.push(l.shift().id);});items.push(...got);});
  return{id:'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),title,at:Date.now(),topics:tids,items,mode,mins,ans:{},chk:{},started:null,submitted:null,ord:{}};}
const ordOf=(e,q)=>{e.ord=e.ord||{};return e.ord[q.id]||(e.ord[q.id]=App.order(q.opts.length));};
/* in practice mode a true/false answer is judged at the first tap, so no written correction is asked for */
const qOf=(e,id)=>{const q=BYID[id];return q&&e.mode==='practice'&&q.k==='tf'?Object.assign({},q,{nofix:1}):q;};
const PTS={ok:1,part:.5,no:0};
const judge=(e,id)=>{const marks={},g=App.assessGrade(qOf(e,id),e.ans[id],marks)||'no';return{auto:g,marks};};
function result(e){let pts=0,n=0;const per={};e.items.forEach(id=>{if(!BYID[id])return;const r=per[id]=judge(e,id);pts+=PTS[r.auto];n++;});return{pts,n,per};}
/* time is counted from the moment the exam was started, even while the page is closed */
const endOf=e=>e.started+e.mins*60000;
const expire=e=>{if(!e.mins||!e.started||e.submitted||Date.now()<endOf(e))return false;e.submitted=endOf(e);return true;};
const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),p=x=>String(x).padStart(2,'0'),h=Math.floor(s/3600);return ar((h?h+':':'')+p(Math.floor(s%3600/60))+':'+p(s%60));};
const modeName=e=>e.mode==='practice'?'تدريبي':'تقييم';

function hub(v){
  state.exams.forEach(e=>expire(e)&&push(e,1));
  const chips=(name,vals,label)=>`<div class="chips">${vals.map(x=>`<button type="button" data-set="${name}" data-v="${x}">${x?ar(x)+(label?' '+label:''):'بدون وقت'}</button>`).join('')}`;
  v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <span>أنشئ امتحان</span></nav>
  <div class="hub-head" style="--c:var(--teal)"><div class="badge">${icon('scroll')}</div><div><h1>أنشئ امتحان</h1><p>اختر الدروس وعدد الأسئلة والوقت وطريقة التصحيح. الأسئلة من كتاب الطالب وكتاب التقييمات وبنك الأسئلة ومراجعة نوفمبر.</p></div></div>
  <form class="paper exb" id="exf"><header><h1>امتحان جديد</h1></header>
   <label class="exl">عنوان الامتحان<input type="text" name="title" value="امتحان الدراسات الاجتماعية" maxlength="80" required></label>
   <h3>١- اختر الدروس</h3>
   <label class="exc"><input type="checkbox" data-all> <b>كل الدروس والمراجعات</b></label>
   ${B.units.map(u=>`<fieldset class="exu"><legend><label><input type="checkbox" data-unit="${u.n}"> الوحدة ${ar(u.n)}: ${esc(u.title)}</label></legend>
     ${TOPICS.filter(t=>t.unit===u.n).map(t=>`<label class="exc"><input type="checkbox" name="t" value="${t.id}" data-u="${u.n}"> ${t.lesson?'الدرس '+ar(t.lesson)+': ':''}${esc(t.title)}</label>`).join('')}</fieldset>`).join('')}
   <h3>٢- اختر عدد الأسئلة</h3>
   ${chips('count',[10,20,30,40,50])}<label>عدد آخر <input type="number" name="count" min="1" max="${MAX}" value="20" inputmode="numeric"></label><small id="exav"></small></div>
   <details><summary>اختيار أنواع الأسئلة (اختياري)</summary><div class="ext">${TYPES.map(([k])=>`<label class="exn"><span>${TNAME[k]}</span><input type="number" name="n-${k}" min="0" value="0" inputmode="numeric"><small data-av="${k}"></small></label>`).join('')}</div></details>
   <h3>٣- اختر وقت الامتحان</h3>
   ${chips('mins',[0,10,15,30,45,60],'دقيقة')}<label>وقت آخر بالدقائق <input type="number" name="mins" min="0" max="180" value="30" inputmode="numeric"></label></div>
   <h3>٤- اختر طريقة التصحيح</h3>
   <div class="exm"><label><input type="radio" name="mode" value="practice" checked><span><b>تدريبي</b>بعد كل سؤال تعرف فورًا: صح ولا غلط، مع الإجابة النموذجية.</span></label>
    <label><input type="radio" name="mode" value="test"><span><b>تقييم</b>تجيب عن الامتحان كله، وبعد التسليم يظهر التصحيح والدرجة.</span></label></div>
   <div class="paper-foot"><span class="cnt" id="extot"></span><button class="btn sm purple" type="submit">${icon('check')} أنشئ الامتحان</button></div></form>
  <section class="unit" style="margin-top:28px"><h2>امتحاناتي <span id="exsync"></span></h2><div id="exlist"></div></section>`;
  const f=$('#exf',v),E=f.elements,tids=()=>App.$$('input[name=t]:checked',f).map(x=>x.value);
  let manual=false,av={}; // manual: the student typed the number of each question type
  const int=(x,lo,hi)=>Math.max(lo,Math.min(hi,Math.floor(+x)||0));
  const counts=()=>{const c={};TYPES.forEach(([k])=>c[k]=int(E['n-'+k].value,0,av[k]));return c;};
  const sum=c=>Object.values(c).reduce((a,b)=>a+b,0);
  /* active: the field being typed in is never rewritten under the student's fingers */
  function upd(active){const t=tids();TYPES.forEach(([k])=>{av[k]=avail(t,k);E['n-'+k].max=av[k];$(`[data-av="${k}"]`,f).textContent=t.length?`المتاح: ${ar(av[k])}`:'';});
    if(!manual){const c=spread(int(E.count.value,0,MAX),av);TYPES.forEach(([k])=>E['n-'+k].value=c[k]);}
    const c=counts(),n=sum(c),all=sum(av);if(manual&&active!==E.count)E.count.value=n;
    $('#exav',f).textContent=t.length?`المتاح: ${ar(all)} سؤالًا`:'';
    App.$$('[data-set]',f).forEach(b=>b.classList.toggle('on',+b.dataset.v===+E[b.dataset.set].value));
    App.$$('[data-unit]',f).forEach(x=>{const L=App.$$(`input[data-u="${x.dataset.unit}"]`,f);x.checked=L.every(y=>y.checked);});$('[data-all]',f).checked=t.length===TOPICS.length;
    const mins=int(E.mins.value,0,180);
    $('#extot',f).textContent=t.length?`${ar(n)} سؤالًا • ${mins?ar(mins)+' دقيقة':'بدون وقت'} • ${E.mode.value==='practice'?'تدريبي':'تقييم'}`:'اختر درسًا واحدًا على الأقل';}
  f.onchange=e=>{const t=e.target;if(t.dataset.unit)App.$$(`input[data-u="${t.dataset.unit}"]`,f).forEach(x=>x.checked=t.checked);if('all'in t.dataset)App.$$('input[name=t]',f).forEach(x=>x.checked=t.checked);upd();};
  f.oninput=e=>{const t=e.target;if(t.type!=='number')return;if(t.name.startsWith('n-'))manual=true;if(t.name==='count')manual=false;upd(t);};
  f.onclick=e=>{const b=e.target.closest('[data-set]');if(!b)return;E[b.dataset.set].value=b.dataset.v;if(b.dataset.set==='count')manual=false;upd();};
  f.onsubmit=e=>{e.preventDefault();const t=tids(),c=counts(),n=sum(c);
    if(!t.length)return App.toast('اختر درسًا واحدًا على الأقل.');if(!n)return App.toast('حدّد عدد الأسئلة.');if(n>MAX)return App.toast(`أقصى عدد للأسئلة ${ar(MAX)}.`);
    const ex=make(E.title.value.trim()||'امتحان',t,c,E.mode.value,int(E.mins.value,0,180));state.exams.unshift(ex);push(ex,1);App.go('exam-'+ex.id);};
  const list=()=>{const L=$('#exlist',v);if(!L)return;L.innerHTML=state.exams.length?`<div class="exs">${state.exams.map(e=>{const R=e.submitted&&result(e);
      return `<div class="exi"><a href="#exam-${e.id}"><b>${esc(e.title)}</b><small>${new Date(e.at).toLocaleDateString('ar-EG')} • ${ar(e.items.length)} سؤالًا • ${modeName(e)}${e.mins?' • '+ar(e.mins)+' دقيقة':''}</small></a>
       <span class="pill ${R?(App.pct(R.pts,R.n)>=50?'g':'r'):'y'}">${R?ar(App.pct(R.pts,R.n))+'٪':Object.keys(e.ans||{}).length?'لم يكتمل':'لم يُحل بعد'}</span><button class="icon-btn" data-del="${e.id}" aria-label="حذف ${esc(e.title)}">${icon('trash')}</button></div>`;}).join('')}</div>`
     :'<p style="color:#c9d6f5;margin:0">لا توجد امتحانات بعد. أنشئ أول امتحان من النموذج أعلاه.</p>';paintSync();};
  v.onclick=e=>{const b=e.target.closest('[data-del]');if(!b)return;const id=b.dataset.del;
    App.confirm('حذف الامتحان؟','سيُحذف الامتحان وإجاباته من حسابك ومن هذا الجهاز.','حذف',()=>{state.exams=state.exams.filter(x=>x.id!==id);App.save();api('DELETE',null,'?id='+encodeURIComponent(id)).catch(()=>{});list();});};
  upd();list();pull().then(list);
}

const groups=e=>TYPES.map(([k,t])=>({k,t,qs:e.items.map(id=>qOf(e,id)).filter(q=>q&&kind(q)===k)})).filter(g=>g.qs.length);
const ORD=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع'];
const given=t=>`<div class="tblwrap"><table class="given"><thead><tr>${t.cols.map(c=>'<th>'+esc(c)+'</th>').join('')}</tr></thead><tbody>${t.rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;

/* ---------- printing: blank exam paper or answer key, built into #print and shown only by @media print ---------- */
function print(e,withKey){let p=$('#print');if(!p){p=document.createElement('div');p.id='print';document.body.appendChild(p);}
  const line='<span class="pl"></span>';
  const space=q=>{switch(q.k){
    case'm':return `<div class="po">${ordOf(e,q).map((k,i)=>`<span>${'أبجدهو'[i]}) ${esc(q.opts[k])}</span>`).join('')}</div>`;
    case'w':return line+line+line;case'tf':return q.nofix?'':'<div>التصويب: '+line+'</div>';
    case'o':return q.opts.map(o=>`<div>( &nbsp;&nbsp; ) ${esc(o)}</div>`).join('');
    case't':return `<table><tr>${q.rows.length?'<th></th>':''}${q.cols.map(c=>'<th>'+esc(c)+'</th>').join('')}</tr>${Array.from({length:q.rows.length||q.nrows},(_,i)=>`<tr>${q.rows.length?'<th>'+esc(q.rows[i])+'</th>':''}${q.cols.map(()=>'<td></td>').join('')}</tr>`).join('')}</table>`;
    case'map':case'pin':return q.opts.map((o,i)=>`<div>${ar(i+1)}- ${esc(o)}${q.k==='map'?' ……………………':''}</div>`).join('');}return'';};
  p.innerHTML=`<div class="ph"><h1>${esc(e.title)}${withKey?' — نموذج الإجابة':''}</h1><p>الدراسات الاجتماعية • الصف السادس الابتدائي • International Education Egypt${e.mins?' • الزمن: '+ar(e.mins)+' دقيقة':''}</p>
   ${withKey?'':`<div class="pn"><span>الاسم: ${line}</span><span>الفصل: ${line}</span><span>التاريخ: ${line}</span><span>الدرجة: …… / ${ar(e.items.length)}</span></div>`}</div>
   ${groups(e).map((g,gi)=>`<section><h2>السؤال ${ORD[gi]}: ${esc(g.t)}</h2><ol>${g.qs.map(q=>`<li>${q.pre?`<div class="pre">${esc(q.pre)}</div>`:''}${q.img?`<img class="pi" src="${esc(q.img)}" alt="">`:''}${q.tbl?given(q.tbl):''}<div>${q.k==='tf'?'( &nbsp;&nbsp; ) ':''}${q.k==='c'?esc(q.text).replace(/___/g,' ………………………… '):esc(q.text)}</div>
      ${withKey?`<div class="pk">${App.assessModel(q)}</div>`:space(q)}</li>`).join('')}</ol></section>`).join('')}`;
  Promise.all(App.$$('img',p).map(i=>i.decode().catch(()=>{}))).then(()=>window.print());}

function take(v,m){
  const e=state.exams.find(x=>x.id===m[1]);if(!e)return App.go('exam');e.ans=e.ans||{};e.chk=e.chk||{};
  App.markResume('exam-'+e.id,e.title,'exam');
  const practice=e.mode==='practice',ids=e.items.filter(id=>BYID[id]),itemOf=id=>qOf(e,id);
  const filled=id=>App.assessFilled(itemOf(id),e.ans[id]),checked=id=>!!e.submitted||!!e.chk[id];
  const nAns=()=>ids.filter(filled).length;
  const ui=App.answerUI({v,itemOf,ordOf:q=>ordOf(e,q),ans:()=>e.ans,locked:checked,changed:id=>{const k=BYID[id].k;if(practice&&(k==='m'||k==='tf')&&filled(id))check(id);else tick();}});
  const num={};let n=0;groups(e).forEach(g=>g.qs.forEach(q=>num[q.id]=++n));
  const LAB={ok:'✓ إجابة صحيحة',part:'◐ صحيحة جزئيًّا',no:'✗ إجابة غير صحيحة'};
  function card(id){const q=itemOf(id),r=checked(id)?judge(e,id):null;
    return `<div class="q${r?' locked':''}" id="q-${id}">${q.pre?`<div class="it-i">${esc(q.pre)}</div>`:''}${q.img&&q.k!=='map'&&q.k!=='pin'?`<figure class="it-img" data-zoom="${esc(q.img)}" tabindex="0" role="button"><img loading="lazy" src="${esc(q.img)}" alt="صورة السؤال"></figure>`:''}${q.tbl?given(q.tbl):''}
      <div class="qt"><span class="n">${ar(num[id])}</span><span class="tx">${q.k==='c'?ui.cText(q,r):esc(q.text)}</span></div>${ui.field(q,r)}
      ${r?`<div class="res ${r.auto}" role="status"><span class="pill ${r.auto==='ok'?'g':r.auto==='part'?'y':'r'}">${filled(id)?LAB[r.auto]:'لم تُجب عن هذا السؤال'}</span><small>المصدر: ${esc(q.src)}</small></div><div class="model"><h5>${icon('check')} الإجابة النموذجية</h5><div>${App.assessModel(q)}${q.ex?`<p>${esc(q.ex)}</p>`:''}</div></div>`
       :practice&&q.k!=='m'&&q.k!=='tf'?`<button type="button" class="btn sm teal exchk" data-chk="${id}">${icon('check')} تحقّق من إجابتي</button>`:''}</div>`;}
  const off=root=>App.$$('.locked [data-id]',root).forEach(x=>x.disabled=true); // keyboard users can't edit a corrected answer
  const count=()=>{const done=ids.filter(id=>e.chk[id]);return practice&&!e.submitted?`${ar(done.length)} / ${ar(ids.length)} تم تصحيحها • ${ar(done.filter(id=>judge(e,id).auto==='ok').length)} صحيحة`:`${ar(nAns())} / ${ar(ids.length)} سؤالًا مُجابًا`;};
  const tick=()=>{const c=$('#cnt',v);if(c)c.textContent=count();push(e);};
  /* practice mode: correct one question now and lock it */
  function check(id){if(!filled(id))return App.toast('اكتب إجابتك أولًا.');e.chk[id]=1;const box=$('#q-'+id,v);box.outerHTML=card(id);off(v);
    App.sfx.play(judge(e,id).auto==='ok'?'correct':'wrong');tick();}
  function draw(){const R=e.submitted?result(e):null,wait=!e.submitted&&e.mins&&!e.started,running=e.mins&&e.started&&!e.submitted;
    if(R)e.sc={p:R.pts,n:R.n};
    v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <a href="#exam">أنشئ امتحان</a> ‹ <span>${esc(e.title)}</span></nav>
    <div class="paper${R?' locked':''}"><header><h1>${esc(e.title)}</h1>${running?'':`<button class="btn sm ghost exp" data-a="print">${icon('print')} طباعة الامتحان</button><button class="btn sm ghost exp" data-a="key">${icon('print')} طباعة نموذج الإجابة</button>`}
      <small>${modeName(e)}${e.mins?' • '+ar(e.mins)+' دقيقة':''} • ${e.topics.map(t=>(TOPICS.find(x=>x.id===t)||{}).title).filter(Boolean).map(esc).join(' • ')}</small></header>
     ${wait?`<div class="exstart"><p><b>${ar(ids.length)} سؤالًا في ${ar(e.mins)} دقيقة</b></p><p>${practice?'ستعرف نتيجة كل سؤال فور الإجابة عنه.':'سيُصحَّح الامتحان بعد التسليم.'} يبدأ الوقت عند الضغط على الزر، ولا يتوقف إذا أغلقت الصفحة، ويُسلَّم الامتحان تلقائيًّا عند انتهائه.</p><button class="btn big purple" data-a="start">${icon('play')} ابدأ الامتحان</button></div></div>`
     :`${R?`<div class="summary"><div class="ring" style="--p:${App.pct(R.pts,R.n)};--c:var(--teal)"><b>${ar(App.pct(R.pts,R.n))}٪</b></div><div><p><b>الدرجة:</b> ${ar(R.pts)} من ${ar(R.n)}</p><p>أجبت عن ${ar(nAns())} من ${ar(ids.length)} سؤالًا${e.mins&&e.started?` • الوقت المستغرق <span dir="ltr">${clock(e.submitted-e.started)}</span>`:''}</p><p><small>تصحيح آلي؛ تصحيح الأسئلة المقالية تقريبي بالكلمات المفتاحية.</small></p></div></div>`:''}
     <div class="items">${groups(e).map((g,gi)=>`<div class="it-g">السؤال ${ORD[gi]}: ${esc(g.k==='tf'&&practice?'اختر صواب أو خطأ لكل عبارة':g.t)}</div>${g.qs.map(q=>card(q.id)).join('')}`).join('')}</div>
     <div class="paper-foot"><span class="cnt" id="cnt">${count()}</span>${running?`<span class="extime" id="extime" role="timer" aria-label="الوقت المتبقي">${clock(endOf(e)-Date.now())}</span>`:''}
      ${R?`<button class="btn sm orange" data-a="retry">${icon('redo')} إعادة الامتحان</button>`:`<button class="btn sm purple" data-a="submit">${icon('check')} ${practice?'إنهاء وعرض النتيجة':'تسليم وتصحيح'}</button>`}</div></div>`}`;
    off(v);}
  function finish(msg){App.closeModal();if(!e.submitted)e.submitted=Date.now();draw();push(e,1);window.scrollTo(0,0);App.toast(msg);}
  function run(){if(!e.mins||!e.started||e.submitted)return;
    const iv=setInterval(()=>{if(!v.isConnected||e.submitted||!e.started)return clearInterval(iv);
      if(expire(e)){clearInterval(iv);return finish('انتهى الوقت! تم تسليم الامتحان وتصحيحه.');}
      const el=$('#extime',v),left=endOf(e)-Date.now();if(el){el.textContent=clock(left);el.classList.toggle('low',left<60000);}},500);}
  v.oninput=ui.input;
  v.onkeydown=ev=>{if(ui.key(ev))return;if(ev.key==='Enter'){const f=ev.target.closest('figure[role=button]');if(f)f.click();}};
  v.onclick=ev=>{if(ui.click(ev))return;const t=ev.target;let b;
    if((b=t.closest('[data-zoom]')))return App.lightbox([{src:b.dataset.zoom,cap:'صورة السؤال'}],0);
    if((b=t.closest('[data-chk]')))return check(b.dataset.chk);
    if(!(b=t.closest('[data-a]')))return;const a=b.dataset.a;
    if(a==='print'||a==='key')return print(e,a==='key');
    if(a==='start'){e.started=Date.now();push(e,1);draw();run();window.scrollTo(0,0);}
    else if(a==='submit'){const n=nAns();if(!n)return App.toast('أجب عن سؤال واحد على الأقل قبل التسليم.');
      App.confirm(practice?'إنهاء التدريب؟':'تسليم الامتحان؟',n<ids.length?`أجبت عن ${ar(n)} من ${ar(ids.length)} سؤالًا. الأسئلة المتروكة تُحسب بدون درجة.`:'ستظهر الدرجة والإجابات النموذجية.',practice?'إنهاء':'تسليم',()=>finish(practice?'أحسنت! انتهى التدريب.':'تم تصحيح الامتحان.'));}
    else if(a==='retry')App.confirm('إعادة الامتحان؟','سيتم مسح إجاباتك في هذا الامتحان لتبدأ من جديد بنفس الأسئلة.','مسح والبدء من جديد',()=>{e.ans={};e.chk={};e.ord={};e.started=e.submitted=null;delete e.sc;push(e,1);draw();window.scrollTo(0,0);});};
  if(expire(e)){draw();push(e,1);App.toast('انتهى وقت الامتحان، وتم تسليمه وتصحيحه.');}else{draw();run();}
}
App.examMake=make;App.examSpread=spread;App.examResult=result;App.examExpire=expire;
App.route(/^exam$/,hub);
App.route(/^exam-([\w]+)$/,take);
})();
