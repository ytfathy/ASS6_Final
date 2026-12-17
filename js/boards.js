/* Section 6 — «السبورة الذكية»: animated whiteboard lessons (self-contained pages in boards/). Add a lesson = add one entry below. */
(function(){
'use strict';
const {esc,icon}=App;
const BOARDS=[
 {href:'boards/umayyad.html',where:'الوحدة الثانية • الدرس الرابع',title:'الدولة الأموية',desc:'معاوية، عبد الملك، الوليد، عمر بن عبد العزيز، وضعف وسقوط الدولة • ١٣ سبورة و٧ أسئلة'},
 {href:'boards/abbasid.html',where:'الوحدة الثانية • الدرس الرابع',title:'الدولة العباسية',desc:'أبو العباس، المنصور، هارون الرشيد، المأمون، المعتصم، وأسباب السقوط • ١٠ سبورات و٥ أسئلة'}
];
App.BOARDS=BOARDS;
function hub(v){
  v.innerHTML=`<nav class="crumbs"><a href="#home">الرئيسية</a> ‹ <span>السبورة الذكية</span></nav>
  <div class="hub-head" style="--c:#17a568"><div class="badge">${icon('bulb')}</div><div><h1>السبورة الذكية</h1><p>المعلم يشرح الدرس على السبورة خطوة بخطوة: يكتب ويرسم قدامك، وبعدين يختبر فهمك بأسئلة.</p></div></div>
  <section class="unit"><h2><span class="n">السبورات</span>اختر الدرس</h2><div class="secs">${BOARDS.map(b=>`<a class="sec" href="${b.href}"><i></i>${esc(b.where)}: ${esc(b.title)} <small>${esc(b.desc)}</small></a>`).join('')}</div></section>`;
}
App.route(/^boards$/,hub);
})();
