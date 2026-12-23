/* Section 8 — «مراجعة ليلة الامتحان»: one video that explains all the lessons, with buttons that jump to any part.
   The video is built in video-src/exam-night; its chapter times are in data/night-review.js. */
(function(){
'use strict';
const {esc,ar,icon,$}=App;
const V=window.NIGHT_REVIEW;
const clock=t=>ar(Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'));
App.route(/^night$/,v=>{
  App.markResume('night','مراجعة ليلة الامتحان','night');
  v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <span>مراجعة ليلة الامتحان</span></nav>
  <div class="hub-head" style="--c:#4a68b8"><div class="badge">${icon('play')}</div><div><h1>مراجعة ليلة الامتحان</h1><p>${ar(V.chapters.length)} درسًا في فيديو واحد مدته ${ar(Math.round(V.total/60))} دقيقة. حاول تقول الإجابة قبل ما تظهر.</p></div></div>
  <div class="lvid nvid"><video controls controlslist="nodownload" preload="metadata" playsinline poster="${V.video.replace('.mp4','.jpg')}" src="${V.video}" aria-label="فيديو مراجعة ليلة الامتحان">متصفحك لا يدعم تشغيل الفيديو.</video></div>
  ${window.BOOK.units.map(u=>`<section class="unit"><h2><span class="n">الوحدة ${ar(u.n)}</span>${esc(u.title)}</h2>${V.chapters.filter(c=>c.id[1]===String(u.n)).map(c=>`<div class="nch"><button class="sec" data-t="${c.t}">${icon('play')}<span>الدرس ${ar(+c.id[3])}: ${esc(c.title)}</span><small>${clock(c.t)}</small></button><div class="secs">${c.parts.map(([n,t])=>`<button class="sec" data-t="${t}">${esc(n)}</button>`).join('')}</div></div>`).join('')}</section>`).join('')}`;
  v.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;const m=$('video',v);m.currentTime=+b.dataset.t;m.play().catch(()=>{});m.scrollIntoView({behavior:'smooth',block:'center'});};
});
})();
