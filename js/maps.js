/* «مراجعة خرائط»: a map on top and its fill-in questions below it. Each answer is corrected as soon as the student
   presses Enter or leaves the box, then locked; «إعادة» clears the map. Questions: data/map-review.js, grading: js/assess.js. */
(function(){
'use strict';
const {esc,ar,icon,state,$}=App;
const M=window.MAP_REVIEW,qs=m=>m.items.filter(it=>it.id);
const S=()=>state.maps||(state.maps={}); // answers by question id: ['text'] or {v:'t'|'f'}
const ok=it=>App.assessGrade(it,S()[it.id])==='ok';
const stat=m=>{const d=qs(m).filter(it=>S()[it.id]);return{total:qs(m).length,done:d.length,ok:d.filter(ok).length};};
const right=it=>it.k==='tf'?(it.a.v==='t'?'صواب':'خطأ'):it.a.b[0][0];

function hub(v){const total=M.reduce((s,m)=>s+qs(m).length,0);
  v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <span>مراجعة خرائط</span></nav>
  <div class="hub-head" style="--c:var(--teal)"><div class="badge">${icon('globe')}</div><div><h1>مراجعة خرائط</h1><p>${ar(M.length)} خرائط و${ar(total)} سؤالًا: انظر إلى الرقم على الخريطة، واكتب الإجابة في الفراغ، وستُصحَّح فورًا.</p></div></div>
  <div class="grid">${M.map(m=>{const s=stat(m);return `<a class="tile mrt" href="#maps-${m.id}"><img loading="lazy" src="${m.img}" alt=""><h3>${ar(m.id)}- ${esc(m.title)}</h3><span class="row"><span class="pill ${s.done===s.total?'g':s.done?'y':''}">${ar(s.done)} / ${ar(s.total)} مُجابًا</span>${s.done?`<span class="pill g">${ar(s.ok)} ✓</span>`:''}</span></a>`;}).join('')}</div>`;}

function page(v,r){const i=M.findIndex(m=>m.id===+r[1]),m=M[i];if(!m)return App.go('maps');
  const prev=M[i-1],next=M[i+1],find=id=>qs(m).find(it=>it.id===id);
  App.markResume('maps-'+m.id,'مراجعة خرائط — '+m.title,'maps');
  const count=()=>{const s=stat(m);return `${ar(s.done)} / ${ar(s.total)} مُجابًا • ${ar(s.ok)} صحيحة`+(s.done===s.total?` • ${ar(App.pct(s.ok,s.total))}٪`:'');};
  function row(it){const a=S()[it.id],good=a&&ok(it),c=a?(good?' ok':' bad'):'';
    return `<div class="q" id="q-${it.id}"><div class="qt"><span class="n">${it.n}</span><span class="tx">${it.k==='tf'?esc(it.text)
      :esc(it.text).replace('___',`<input type="text" class="inl${c}" data-id="${it.id}" value="${esc(a?a[0]:'')}" ${a?'disabled':''} autocomplete="off" enterkeyhint="next" aria-label="إجابة رقم ${it.n}">`)}</span></div>
     ${it.k==='tf'?`<div class="tf">${[['t','صواب ✓'],['f','خطأ ✗']].map(([k,l])=>`<button class="${a&&a.v===k?'on':''}" data-id="${it.id}" data-tf="${k}" ${a?'disabled':''}>${l}</button>`).join('')}</div>`:''}
     ${(it.more||[]).map(t=>`<div class="it-i">${esc(t)}</div>`).join('')}
     <div role="status">${a?`<div class="res ${good?'ok':'no'}"><span class="pill ${good?'g':'r'}">${good?'✓ إجابة صحيحة':'✗ الإجابة الصحيحة: '+esc(right(it))}</span>${it.ex?`<small>${esc(it.ex)}</small>`:''}</div>`:''}</div></div>`;}
  function draw(){v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <a href="#maps">مراجعة خرائط</a> ‹ <span>${esc(m.title)}</span></nav>
   <div class="paper mr"><header><h1>${esc(m.title)}</h1></header>
    <figure class="it-img mrmap" data-zoom tabindex="0" role="button" aria-label="تكبير الخريطة"><img src="${m.img}" alt="خريطة الوطن العربي وعليها أرقام: ${esc(m.title)}"></figure>
    <div class="items">${m.items.map(it=>it.k==='g'?`<div class="it-g">${esc(it.text)}</div>`:row(it)).join('')}</div>
    <div class="paper-foot"><span class="cnt" id="cnt">${count()}</span><button class="btn sm orange" data-again>${icon('redo')} إعادة</button></div></div>
   <div class="lesson-foot" style="max-width:880px;margin:20px auto 0">${prev?`<a class="btn ghost sm" href="#maps-${prev.id}">${icon('next')} السابق: ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a class="btn ghost sm" href="#maps-${next.id}">التالي: ${esc(next.title)} ${icon('prev')}</a>`:'<span></span>'}</div>`;}
  function answer(it,val){if(S()[it.id])return;S()[it.id]=val;App.save();
    const tmp=document.createElement('div');tmp.innerHTML=row(it);$('#q-'+it.id,v).replaceWith(tmp.firstElementChild);
    $('#cnt',v).textContent=count();App.sfx.play(ok(it)?'correct':'wrong');}
  v.onchange=e=>{const id=e.target.dataset.id;if(id&&e.target.value.trim())answer(find(id),[e.target.value.trim()]);};
  v.onkeydown=e=>{if(e.key!=='Enter')return;const t=e.target;
    if(t.matches('[data-zoom]'))return t.click();
    if(!t.matches('input')||!t.value.trim())return;
    const L=App.$$('input:enabled',v),n=L[L.indexOf(t)+1];if(n){n.focus({preventScroll:true});n.scrollIntoView({block:'center'});}else t.blur();}; // leaving the box fires «change», which corrects it
  v.onclick=e=>{const t=e.target,b=t.closest('[data-tf]');
    if(b)answer(find(b.dataset.id),{v:b.dataset.tf});
    else if(t.closest('[data-zoom]'))App.lightbox([{src:m.img,cap:m.title}],0);
    else if(t.closest('[data-again]'))App.confirm('إعادة الخريطة؟','سيتم مسح إجاباتك في هذه الخريطة لتبدأ من جديد.','مسح والبدء من جديد',()=>{qs(m).forEach(it=>delete S()[it.id]);App.save();draw();scrollTo(0,0);});};
  draw();
}
App.route(/^maps$/,hub);
App.route(/^maps-(\d+)$/,page);
})();
