/* «ورقة الدرس الكاملة»: one A4 infographic per lesson with every fact of the lesson. It is rendered from
   data/lessons.js (all blocks except questions), so it can never miss or contradict the lesson. */
(function(){
'use strict';
const {esc,ar,icon,$$}=App;
const B=window.BOOK;
const h=t=>t?'<h4>'+esc(t)+'</h4>':'';
const ul=a=>'<ul>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const br=t=>esc(t).replace(/\n/g,'<br>');
const duo=(a,b,f)=>'<div class="s-duo"><div>'+f(a)+'</div><div>'+f(b)+'</div></div>';
const S={
 intro:b=>'<p class="s-p">'+esc(b.text)+'</p>',
 note:b=>'<p class="s-note">'+icon('bulb')+'<span>'+esc(b.text)+'</span></p>',
 fact:b=>'<p class="s-fact"><b>'+esc(b.kind)+':</b> '+esc(b.text)+'</p>',
 stats:b=>'<div class="s-stats">'+b.items.map(s=>'<div><b>'+esc(s.v)+(s.u?' <small>'+esc(s.u)+'</small>':'')+'</b><i>'+esc(s.l)+'</i><span>'+esc(s.d||'')+'</span></div>').join('')+'</div>',
 terms:b=>b.items.map(t=>'<p class="s-term"><b>'+esc(t.term)+':</b> '+esc(t.def)+'</p>').join(''),
 map:b=>'<figure class="s-map"><img src="'+esc(b.img)+'" alt="'+esc(b.cap)+'"><figcaption>'+esc(b.cap)+'</figcaption>'+(b.where?ul(b.where):'')+'</figure>',
 duo:b=>duo(b.a,b.b,c=>h(c.h)+ul(c.items)),
 split:b=>duo(b.a,b.b,c=>h(c.h)+(c.big?'<strong class="s-big">'+esc(c.big)+'</strong> ':'')+esc(c.sub||'')+(c.count?' <b>('+esc(c.count)+')</b>':'')+'<div class="s-tags">'+c.items.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'),
 chips:b=>'<div class="s-list">'+h(b.h)+ul(b.items)+'</div>',
 cards:b=>h(b.h)+b.items.map(c=>'<div class="s-card"><i>'+icon(c.icon)+'</i><p><b>'+esc(c.h)+':</b> '+esc(c.body)+(c.more?(c.more[0]==='•'?'<br>':' ')+br(c.more):'')+'</p></div>').join(''),
 /* a four-column table is too narrow for a sheet column, so each compared item becomes a card */
 compare:b=>b.head.length>3?b.head.slice(1).map((t,i)=>'<div class="s-per"><h5>'+esc(t)+'</h5><ul>'+b.rows.map(r=>'<li><b>'+esc(r[0])+':</b> '+esc(r[i+1])+'</li>').join('')+'</ul></div>').join(''):'<table class="s-tab"><thead><tr>'+b.head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+b.rows.map(r=>'<tr>'+r.map((c,i)=>i?'<td>'+esc(c)+'</td>':'<th>'+esc(c)+'</th>').join('')+'</tr>').join('')+'</tbody></table>',
 compass:b=>'<div class="s-comp">'+[['n','شمالًا'],['e','شرقًا'],['c'],['w','غربًا'],['s','جنوبًا']].map(([k,t])=>k==='c'?'<div class="c">'+icon('globe')+'</div>':'<div class="'+k+'"><b>'+t+'</b>'+esc(b[k].join('، '))+'</div>').join('')+'</div>',
 flow:b=>h(b.h)+'<ol class="s-flow">'+b.steps.map((s,i)=>'<li><i>'+ar(i+1)+'</i><p><b>'+esc(s.h)+':</b> '+esc(s.body)+'</p></li>').join('')+'</ol>',
 timeline:b=>h(b.cap)+'<ol class="s-flow line">'+b.items.map(t=>'<li><i>'+esc(t.n)+'</i><p>'+(t.h?'<b>'+esc(t.h)+':</b> ':'')+esc(t.text)+'</p></li>').join('')+'</ol>',
 people:b=>h(b.h)+b.items.map((p,i)=>'<div class="s-per"><h5><i>'+ar(i+1)+'</i>'+esc(p.name)+' <small>'+esc(p.when)+'</small></h5>'+(p.tag?'<p>'+esc(p.tag)+'</p>':'')+ul(p.works)+'</div>').join(''),
 read:b=>'<div class="s-read">'+h(b.h)+'<p>'+br(b.text)+'</p></div>'
};
const skip={ask:1,pages:1};
/* a panel holding only questions gives no section; an unknown block type throws instead of dropping content silently */
const sections=L=>L.panels.map(p=>({t:p.title,b:p.blocks.filter(b=>!skip[b.t])})).filter(p=>p.b.length);
function html(L,cls){const u=B.units.find(x=>x.n===L.unit);
  return '<article class="lf '+(cls||'')+'"><header><img src="assets/logo-192.png" alt=""><div><small>الوحدة '+ar(L.unit)+': '+esc(u.title)+' • الدرس '+ar(L.n)+'</small><h2>'+esc(L.title)+'</h2></div><span>كل معلومات الدرس<br>في ورقة واحدة</span></header><div class="lf-cols">'
   +sections(L).map((p,i)=>'<section class="c'+i%6+'"><h3><i>'+ar(i+1)+'</i>'+esc(/^تدريبات/.test(p.t)?'نصوص للقراءة والتحليل':p.t)+(cls?'':App.sayBtn())+'</h3>'+p.b.map(b=>S[b.t](b)).join('')+'</section>').join('')
   +'</div><footer>International Education Egypt • الدراسات الاجتماعية • الصف السادس الابتدائي • كتاب الطالب ص '+ar(L.bookPages[0])+'–'+ar(L.bookPages[1])+'</footer></article>';}

/* exact A4 copy (794×1122 px = 210×297 mm) with the largest text size that still fits on the one page */
async function a4(L,x=1){
  const host=document.createElement('div');host.className='lf-host';host.innerHTML=html(L,'a4');document.body.appendChild(host);
  const el=host.firstChild;el.style.setProperty('--x',x);
  await Promise.all([document.fonts&&document.fonts.ready,...$$('img',el).map(x=>x.decode().catch(()=>{}))]);
  let best=0;
  for(const n of[2,3])for(let f=15;f>Math.max(best,5);f-=.1){el.style.setProperty('--f',f*x+'px');el.style.setProperty('--n',n);if(el.scrollHeight<=1122*x&&el.scrollWidth<=794*x){best=f;el.dataset.n=n;break;}}
  el.style.setProperty('--f',best*x+'px');el.style.setProperty('--n',el.dataset.n);el.classList.add('fit');
  return host;
}
/* html-to-image rounds every font size down to a whole pixel; drawing at 4x and shrinking makes that invisible */
async function png(L){const host=await a4(L,4);try{await App.savePng(host.firstChild,'إنفوجرافيك كامل-'+L.title,.75);}finally{host.remove();}}
App.lessonSheet={html,sections,a4,png};
})();
