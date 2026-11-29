/* «مراجعة نوفمبر»: the 52 questions of data/surprise.js, one at a time, with instant correction and the guide's explanation.
   Multiple-choice choices, matching answers and ordering items are shown in a new random order each session. */
(function(){
'use strict';
const {esc,ar,icon,state,$}=App;
const U=window.SURPRISE,LET=['أ','ب','ج','د'];
const all=U.flatMap(u=>u.q.map(q=>Object.assign({u:u.n},q))),byId={};all.forEach(q=>byId[q.id]=q);
const R=()=>state.review||(state.review={cur:null,sessions:[]});
const TF=[[true,'صواب ✓'],[false,'خطأ ✗']];
/* the right answer as text, for the feedback and the end review */
const answer=q=>q.k==='m'?esc(q.o[q.a]):q.k==='tf'?(q.a?'صواب':'خطأ'):q.k==='match'?q.pairs.map(p=>`${esc(p[0])}: ${esc(p[1])}`).join('<br>'):q.items.map((x,i)=>`${ar(i+1)}- ${esc(x)}`).join('<br>');

function start(label,ids){const C={label,ids:App.shuffle(ids),i:0,picks:{},ord:{},started:Date.now()};
  C.ids.forEach(id=>{const q=byId[id];const n=q.k==='m'?q.o.length:q.k==='match'?q.pairs.length:q.k==='order'?q.items.length:0;if(n)C.ord[id]=App.order(n);});
  R().cur=C;App.save();App.go('review-q');}

function hub(v){const S=R(),c=S.cur;
  v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <span>مراجعة نوفمبر</span></nav>
  <div class="hub-head" style="--c:var(--gold)"><div class="badge">${icon('bolt')}</div><div><h1>مراجعة نوفمبر</h1><p>${ar(all.length)} سؤالًا من دليل المراجعة: اختيار من متعدد، وصواب وخطأ، وتوصيل، وترتيب، مع الإجابة النموذجية والشرح بعد كل سؤال.</p></div></div>
  ${c&&c.i<c.ids.length?`<div class="resume-quiz"><span class="ic">${icon('play')}</span><div><b>لديك مراجعة لم تكتمل</b><small>${esc(c.label)} — وصلت إلى السؤال ${ar(c.i+1)} من ${ar(c.ids.length)}</small></div><button class="btn sm gold" data-cont>${icon('play')} متابعة</button></div>`:''}
  <div class="setup"><h3>ابدأ المراجعة</h3><button class="btn sm orange" data-all>${icon('play')} كل الأسئلة (${ar(all.length)})</button>
   ${U.map(u=>`<button class="btn sm" data-u="${u.n}">${esc(u.title)} (${ar(u.q.length)})</button>`).join('')}</div>
  ${S.sessions.length?`<section class="unit"><h2>آخر محاولاتي</h2><div class="grid">${S.sessions.slice(-6).reverse().map(s=>`<div class="tile" style="min-height:0;--c:var(--gold)"><h3>${esc(s.label)}</h3><small>${esc(s.date)}</small><span class="row"><span class="pill y">${ar(s.score)} / ${ar(s.total)}</span><span class="pill">${ar(App.pct(s.score,s.total))}٪</span></span></div>`).join('')}</div></section>`:''}`;
  v.onclick=e=>{const t=e.target,b=t.closest('[data-u]');
    if(t.closest('[data-cont]'))App.go('review-q');
    else if(t.closest('[data-all]'))start('كل الأسئلة',all.map(q=>q.id));
    else if(b){const u=U.find(x=>x.n==b.dataset.u);start(u.title,u.q.map(q=>q.id));}};
}

function quiz(v){const C=R().cur;if(!C)return App.go('review');
  const tmp={}; // ordering question: items tapped so far (not saved until checked)
  const score=()=>C.ids.filter(id=>(C.picks[id]||{}).ok).length;
  function draw(){const q=byId[C.ids[C.i]],P=C.picks[q.id],done=!!P,ord=C.ord[q.id];
    App.markResume('review-q','مراجعة نوفمبر — السؤال '+ar(C.i+1)+' من '+ar(C.ids.length),'review');
    let body='';
    if(q.k==='m')body=`<div class="opts${done?' done':''}">${ord.map((k,pos)=>`<button class="opt${done&&k===q.a?' right':''}${done&&k===P.v&&k!==q.a?' wrong':''}" data-k="${k}"><span class="k">${LET[pos]}</span><span>${esc(q.o[k])}</span></button>`).join('')}</div>`;
    else if(q.k==='tf')body=`<div class="opts${done?' done':''}">${TF.map(([val,lab],pos)=>`<button class="opt${done&&val===q.a?' right':''}${done&&val===P.v&&val!==q.a?' wrong':''}" data-tf="${val}"><span class="k">${LET[pos]}</span><span>${lab}</span></button>`).join('')}</div>`;
    else if(q.k==='match')body=`<div class="rvm">${q.pairs.map((p,i)=>`<label class="rvr${done?(P.v[i]===i?' ok':' bad'):''}"><b>${esc(p[0])}</b><select data-row="${i}" ${done?'disabled':''} aria-label="اختر ما يناسب ${esc(p[0])}"><option value="">اختر…</option>${ord.map(k=>`<option value="${k}" ${done&&P.v[i]===k?'selected':''}>${esc(q.pairs[k][1])}</option>`).join('')}</select></label>`).join('')}</div>
      ${done?'':'<button class="btn sm orange" data-check style="margin-top:12px">تحقق من الإجابة</button>'}`;
    else{const seq=done?P.v:(tmp[q.id]||[]);
      body=`<p style="margin:0 0 8px;color:var(--muted)">اضغط على الأحداث بالترتيب من الأقدم إلى الأحدث.</p><div class="rvo">${ord.map(k=>{const p=seq.indexOf(k);return `<button class="opt${done?(p===k?' right':' wrong'):''}" data-oi="${k}" ${done||p>=0?'disabled':''}><span class="k">${p>=0?ar(p+1):'•'}</span><span>${esc(q.items[k])}</span></button>`;}).join('')}</div>
      ${done?'':`<div style="display:flex;gap:8px;margin-top:12px"><button class="btn sm orange" data-check ${seq.length<q.items.length?'disabled':''}>تحقق من الإجابة</button><button class="btn sm ghost" data-clear style="color:var(--navy)">مسح الترتيب</button></div>`}`;}
    v.innerHTML=`<div class="quiz"><nav class="crumbs"><a href="#review">مراجعة نوفمبر</a> ‹ <span>${esc(C.label)}</span></nav>
    <div class="qtop"><b>السؤال ${ar(C.i+1)} من ${ar(C.ids.length)}</b><span class="bar"><i style="width:${App.pct(C.i+(done?1:0),C.ids.length)}%"></i></span><b>${ar(score())} ✓</b></div>
    <div class="qcard" id="qc"><h2>${esc(q.t)}</h2>${body}
     ${done?`<div class="fb ${P.ok?'ok':'no'}" role="status"><span>${P.ok?'إجابة صحيحة 👏':`إجابة غير صحيحة — الإجابة الصحيحة:<br><b>${answer(q)}</b>`}</span><button class="btn sm orange" data-next>${C.i<C.ids.length-1?'السؤال التالي':'عرض النتيجة'} ${icon('prev')}</button></div>
      <p class="rvx"><b>الشرح:</b> ${esc(q.ex)}</p>`:''}</div></div>`;
    if(done){const n=v.querySelector('[data-next]');n&&n.focus();}}
  function save(q,val,ok){C.picks[q.id]={v:val,ok};App.save();App.sfx.play(ok?'correct':'wrong');draw();}
  function finish(){const s=score(),n=C.ids.length,p=App.pct(s,n);
    if(!C.saved){C.saved=true;const d=new Date();R().sessions.push({label:C.label,score:s,total:n,date:d.toLocaleDateString('ar-EG')});if(R().sessions.length>20)R().sessions.shift();App.save();}
    const wrong=C.ids.filter(id=>!C.picks[id].ok);
    v.innerHTML=`<div class="result"><img src="assets/logo-192.png" alt="International Education Egypt"><div class="ring" style="--p:${p};--c:var(--gold)"><b>${ar(p)}٪</b></div>
     <h2>${p>=85?'ممتاز! أنت جاهز':p>=65?'جيد جدًّا، راجع أخطاءك':'تحتاج إلى مراجعة أكثر'}</h2><p style="color:var(--muted)">أجبت إجابة صحيحة عن ${ar(s)} من ${ar(n)} سؤالًا.</p>
     <div class="acts"><button class="btn orange" data-again>${icon('redo')} إعادة المراجعة</button>${wrong.length?`<button class="btn gold" data-rw>تدرّب على أخطائي (${ar(wrong.length)})</button>`:''}<a class="btn" href="#review" style="box-shadow:0 7px 0 var(--line)">العودة</a></div>
     ${wrong.length?`<div class="review">${wrong.map(id=>{const q=byId[id];return `<div class="it"><p><b>${esc(q.t)}</b></p><p class="a">${answer(q)}</p></div>`;}).join('')}</div>`:''}</div>`;}
  v.onclick=e=>{const t=e.target,q=byId[C.ids[C.i]];let b;
    if(t.closest('[data-next]')){C.i++;App.save();if(C.i<C.ids.length){draw();scrollTo(0,0);}else{finish();scrollTo(0,0);}return;}
    if(t.closest('[data-again]'))return start(C.label,C.ids);
    if(t.closest('[data-rw]'))return start('أخطائي في مراجعة نوفمبر',C.ids.filter(id=>!C.picks[id].ok));
    if(C.picks[q.id])return;
    if((b=t.closest('[data-k]')))save(q,+b.dataset.k,+b.dataset.k===q.a);
    else if((b=t.closest('[data-tf]'))){const val=b.dataset.tf==='true';save(q,val,val===q.a);}
    else if((b=t.closest('[data-oi]'))){(tmp[q.id]=tmp[q.id]||[]).push(+b.dataset.oi);draw();}
    else if(t.closest('[data-clear]')){tmp[q.id]=[];draw();}
    else if(t.closest('[data-check]')){
      if(q.k==='match'){const val=App.$$('select[data-row]',v).map(s=>s.value===''?-1:+s.value);if(val.includes(-1))return App.toast('اختر إجابة لكل سطر أولًا.');save(q,val,val.every((k,i)=>k===i));}
      else{const val=tmp[q.id]||[];save(q,val,val.every((k,i)=>k===i));}}};
  if(C.i>=C.ids.length)finish();else draw();
}
App.route(/^review$/,hub);
App.route(/^review-q$/,quiz);
})();
