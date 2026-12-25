/* Section 5 — «ملخصات الدروس»: one simple infographic per lesson (key numbers, six icon tiles
   with short points, one takeaway; content in data/infog.js) that the student can listen to or save as a PNG image. */
(function(){
'use strict';
const {esc,ar,icon,$}=App;
const B=window.BOOK;
const unitOf=L=>B.units.find(u=>u.n===L.unit);
/* NotebookLM-style poster: big title, key numbers, six icon tiles with short points, one takeaway */
function poster(L){const D=window.INFOG[L.id];
  return `<article class="ig" id="ig"><header class="ig-head"><img src="assets/logo-192.png" alt="" width="56" height="56"><div><small>الوحدة ${ar(L.unit)}: ${esc(unitOf(L).title)} • الدرس ${ar(L.n)}</small><h1>${esc(L.title)}</h1><p>${esc(D.tag)}</p></div></header>
   <div class="ig-nums">${D.nums.map(([v,l])=>`<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
   <div class="ig-grid">${D.pts.map(([ic,h,b],i)=>`<section class="ig-tile c${i%6}"><div class="ig-ic">${icon(ic)}</div>${App.sayBtn()}<h2>${esc(h)}</h2><ul>${b.map(x=>'<li>'+esc(x)+'</li>').join('')}</ul></section>`).join('')}</div>
   <div class="ig-key">${icon('bulb')}<p><b>الخلاصة:</b> ${esc(D.key)}</p></div>
   <footer class="ig-foot">International Education Egypt • الدراسات الاجتماعية • الصف السادس الابتدائي • كتاب الطالب ص ${ar(L.bookPages[0])}–${ar(L.bookPages[1])}</footer></article>`;}

function hub(v){
  v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <span>ملخصات الدروس</span></nav>
  <div class="hub-head" style="--c:var(--royal)"><div class="badge">${icon('scroll')}</div><div><h1>ملخصات الدروس (إنفوجرافيك)</h1><p>لوحة واحدة لكل درس فيها أهم المعلومات، يمكنك الاستماع إليها أو حفظها صورةً.</p></div></div>
  ${B.units.map(u=>`<section class="unit"><h2><span class="n">الوحدة ${ar(u.n)}</span>${esc(u.title)}</h2><div class="secs">${B.lessons.filter(l=>l.unit===u.n).map(l=>`<a class="sec" href="#info-${l.id}"><i></i>الدرس ${ar(l.n)}: ${esc(l.title)}${window.INFOG[l.id].img?' <small>🖼️</small>':''}</a>`).join('')}</div></section>`).join('')}`;
}

/* PNG export: html-to-image renders the poster through the browser itself, so Arabic text keeps its shaping. Loaded only when needed. */
let lib=null;
const loadLib=()=>lib||(lib=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js';s.onload=()=>res(window.htmlToImage);s.onerror=()=>{lib=null;rej(new Error('تعذّر تحميل أداة الحفظ (تحقق من الاتصال بالإنترنت)'));};document.head.appendChild(s);}));
App.savePng=(el,name,ratio)=>{App.toast('جارٍ تجهيز الصورة…');
  return loadLib().then(h=>h.toPng(el,{pixelRatio:ratio,backgroundColor:'#fbf8f1',filter:n=>!(n.classList&&n.classList.contains('say-sec')),style:{margin:'0'}})).then(url=>{const a=document.createElement('a');a.href=url;a.download=name+'.png';a.click();App.toast('تم حفظ الصورة.');})
    .catch(e=>App.toast((e&&e.message)||'تعذّر حفظ الصورة، حاول مرة أخرى.'));};
function savePng(L,btn){btn.disabled=true;App.savePng($('#ig'),'ملخص-'+L.title,2).finally(()=>{btn.disabled=false;});}

function view(v,m){
  const i=B.lessons.findIndex(l=>l.id===m[1]);if(i<0)return App.go('info');const L=B.lessons[i],prev=B.lessons[i-1],next=B.lessons[i+1];
  App.markResume('info-'+L.id,'ملخص: '+L.title,'info');const D=window.INFOG[L.id],pics=(D.img?[[D.img,L.title]]:[]).concat(D.more||[]);
  v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <a href="#info">ملخصات الدروس</a> ‹ <span>${esc(L.title)}</span></nav>
   <div class="ig-acts">${pics.map(([src,cap],k)=>`<a class="btn sm gold" href="${src}" download="إنفوجرافيك-${esc(cap)}.webp" style="text-decoration:none">${icon('full')} تحميل الإنفوجرافيك${k?': '+esc(cap):''}</a>`).join('')}<button class="btn sm${D.img?'':' gold'}" data-a="png">${icon('full')} حفظ الملخص كصورة</button><button class="btn sm teal" data-rd="#ig">${icon('speaker')} استمع للملخص</button><a class="btn sm ghost" href="#lesson-${L.id}" style="text-decoration:none">${icon('book')} شرح الدرس كاملًا</a></div>
   ${pics.map(([src,cap],k)=>`<figure class="ig-pic" data-zoom="${k}" tabindex="0" role="button" aria-label="تكبير إنفوجرافيك: ${esc(cap)}"><img loading="lazy" src="${src}" alt="إنفوجرافيك: ${esc(cap)}"></figure><button class="btn sm teal ig-say" data-rd="${src}" data-cap="${esc(cap)}">${icon('speaker')} استمع للإنفوجرافيك</button>`).join('')}
   ${poster(L)}
   <div class="lesson-foot" style="max-width:900px;margin:20px auto 0">${prev?`<a class="btn ghost sm" href="#info-${prev.id}">${icon('next')} ${esc(prev.title)}</a>`:'<span></span>'}${next?`<a class="btn ghost sm" href="#info-${next.id}">${esc(next.title)} ${icon('prev')}</a>`:'<span></span>'}</div>`;
  v.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('[data-zoom]'))e.target.click();};
  v.onclick=e=>{const z=e.target.closest('[data-zoom]');if(z)return App.lightbox(pics.map(([src,cap])=>({src,cap})),+z.dataset.zoom);const b=e.target.closest('[data-a]');if(b)savePng(L,b);};
}
App.route(/^info$/,hub);
App.route(/^info-(u\dl\d)$/,view);
})();
