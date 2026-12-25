// Student Book questions («تقييم الوحدة» sheets + exam questions) and the Exam Builder, run against the real grader.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';

const App = { esc: String, $$: () => [], ar: String, icon: () => '', state: { assess: {}, exams: [] }, route() {}, shuffle: a => a.slice(), sayBtn: () => '', order: n => [...Array(n).keys()] };
const window = { App };
const ctx = vm.createContext({ window, App });
// same files, in the same order, as the page loads them
const order = [...readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
for (const f of order.filter(x => x.startsWith('data/') || /^js\/(assess|exam)\.js$/.test(x)))
  vm.runInContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
const plain = x => JSON.parse(JSON.stringify(x));
const tests = plain(window.UNIT_TESTS), unitItems = tests.flatMap(t => t.items).filter(i => i.id);
const all = [...unitItems, ...Object.values(plain(window.BOOK_QUESTIONS)).flat()];
const mid = a => [0, 1].map(k => a.reduce((s, p) => s + p[k], 0) / a.length);
const answer = it => {
  const K = it.a;
  switch (it.k) {
    case 'm': return K;
    case 'o': return { order: K, touched: true };
    case 'tf': return { v: K.v };
    case 'w': return K.p.slice(0, K.n).map(p => p[0]).join('، ');
    case 'c': return K.b.map((alts, i) => (K.f ? alts[i] : alts[0]));
    case 'map': return Object.fromEntries(K.map((a, i) => [i, a[0]]));
    case 'pin': return Object.fromEntries(K.map((a, i) => [i, mid(a.area)]));
    case 't': return Object.fromEntries(K.r ? K.r.flatMap((r, ri) => r.map((a, ci) => [ri + '-' + ci, a[0]]))
      : K.c.flatMap((col, ci) => col.slice(0, it.nrows).map((a, ri) => [ri + '-' + ci, a])));
  }
};

test('number of items per question matches the book', () => {
  const per = t => {
    const n = [];
    for (const i of t.items) if (i.k === 'g') n.push(0); else if (i.id) n[n.length - 1] += i.opts ? i.opts.length : 1;
    return n.slice(0, -1); // the last heading is the closing activity
  };
  assert.deepEqual(tests.map(per), [[6, 10, 11, 8, 5, 4, 4, 3, 2], [9, 13, 7, 7, 8, 3, 4, 4], [8, 7, 7, 8, 6, 5, 2, 3]]);
  assert.equal(new Set(all.map(i => i.id)).size, all.length);
});
test('every model answer is graded correct, and only the two ambiguous items have none', () => {
  for (const it of all) if (it.a !== undefined) assert.equal(App.assessGrade(it, answer(it)), 'ok', it.id + ' ' + it.text);
  assert.deepEqual(all.filter(i => i.a === undefined).map(i => !!i.why), [true, true]);
});
test('every accepted alternative is graded correct', () => {
  for (const it of all) {
    if (it.k === 'c' && it.a && !it.a.f) for (const x of it.a.b[0]) assert.equal(App.assessGrade(it, [x]), 'ok', it.text + ' ' + x);
    if (it.k === 'w' && it.a.n === 1) for (const x of it.a.p.flat()) assert.equal(App.assessGrade(it, x), 'ok', it.text + ' ' + x);
  }
});
test('wrong answers are not accepted', () => {
  for (const it of all) if (it.a) {
    if (it.k === 'tf') assert.equal(App.assessGrade(it, { v: it.a.v === 't' ? 'f' : 't' }), 'no');
    if (it.k === 'w') assert.equal(App.assessGrade(it, 'لا أعرف'), 'no', it.text);
    if (it.k === 'c') assert.equal(App.assessGrade(it, it.a.b.map(() => 'قطر')), 'no', it.text);
    if (it.k === 'pin') assert.equal(App.assessGrade(it, Object.fromEntries(it.a.map((_, i) => [i, [300, 400]]))), 'no');
    if (it.a.f) assert.equal(App.assessGrade(it, [it.a.b[0][0], it.a.b[0][0]]), 'part', 'the same answer twice counts once');
  }
});

/* ---------- Exam Builder ---------- */
const POOL = App.examPool, pool = Object.values(POOL).flat(), from = re => pool.filter(q => re.test(q.src));
test('the exam pool holds every question that has a model answer, from every source', () => {
  const mcq = window.MCQ.flatMap(u => u.groups.flatMap(g => g.q)).length;
  const assess = window.ASSESS.flatMap(u => u.lessons.flatMap(l => l.periods.flatMap(p => p.sections.flatMap(x => x.items)))).filter(i => i.a !== undefined).length;
  const book = Object.values(window.BOOK_QUESTIONS).flat().length, unit = unitItems.filter(i => i.a !== undefined).length;
  const review = window.SURPRISE.flatMap(u => u.q).reduce((n, q) => n + (q.pairs ? q.pairs.length : 1), 0);
  assert.deepEqual([/بنك/, /التقييمات/, /^كتاب الطالب$/, /كتاب الطالب –/, /نوفمبر/].map(r => from(r).length), [mcq, assess, book, unit, review]);
  for (const t in POOL) assert.ok(POOL[t].length > 40, t);
  for (const q of pool) if (q.img) assert.ok(existsSync(new URL('../' + q.img, import.meta.url)), q.img);
});
test('multiple-choice and ordering questions are well formed', () => {
  for (const q of pool) {
    if (q.k === 'm') assert.ok(q.opts.length > 1 && q.opts[q.a] !== undefined, q.id);
    if (q.k === 'o') assert.deepEqual(plain(q.a).sort((a, b) => a - b), plain(q).opts.map((_, i) => i), q.id);
  }
});
test('an exam gets exactly the requested number of different questions, only from the chosen lessons', () => {
  const av = { m: 30, tf: 5, c: 10, w: 40, o: 1, t: 2, map: 1 }, sum = c => Object.values(c).reduce((a, b) => a + b, 0);
  for (const n of [1, 10, 37, 89]) assert.equal(sum(App.examSpread(n, av)), n);
  assert.equal(sum(App.examSpread(100, av)), 89, 'never more than what is available');
  const e = App.examMake('x', ['u1l2', 'u3l4'], { m: 10, tf: 4, c: 4, w: 5, o: 0, t: 1, map: 1 }, 'test', 30);
  assert.equal(e.items.length, 25);
  assert.equal(new Set(e.items).size, 25);
  assert.ok(e.items.every(id => [...POOL.u1l2, ...POOL.u3l4].some(q => q.id === id)));
});
test('a full exam answered from the model answers scores 100%, an empty one 0', () => {
  const e = App.examMake('x', Object.keys(POOL), { m: 20, tf: 10, c: 10, w: 20, o: 3, t: 5, map: 4 }, 'test', 0);
  assert.equal(App.examResult(e).pts, 0);
  for (const q of pool) if (e.items.includes(q.id) && !/التقييمات/.test(q.src)) e.ans[q.id] = answer(plain(q));
  const R = App.examResult(e);
  for (const q of pool) if (e.ans[q.id] !== undefined) assert.equal(R.per[q.id].auto, 'ok', q.id + ' ' + q.text);
});
test('practice mode judges true/false without a written correction; test mode asks for it', () => {
  const q = pool.find(x => x.k === 'tf' && !x.nofix && x.a.v === 'f' && x.a.fix.length);
  const run = mode => App.examResult({ mode, items: [q.id], ans: { [q.id]: { v: 'f' } } }).per[q.id].auto;
  assert.equal(run('practice'), 'ok');
  assert.equal(run('test'), 'part');
});
test('a timed exam is submitted at its end time, never before and never when untimed', () => {
  const now = Date.now(), mk = (mins, ago) => ({ mins, started: now - ago * 60000, submitted: null });
  const late = mk(10, 11), early = mk(10, 9), free = mk(0, 999), idle = { mins: 10, started: null, submitted: null };
  assert.deepEqual([late, early, free, idle].map(App.examExpire), [true, false, false, false]);
  assert.equal(late.submitted, late.started + 600000);
  assert.equal(early.submitted, null);
});

/* ---------- «مراجعة خرائط» ---------- */
test('map review: every blank of the sheets is there, accepts its answers and rejects the other answers of its map', () => {
  const maps = plain(window.MAP_REVIEW), last = m => m.items.filter(i => i.id).length;
  assert.deepEqual(maps.map(last), [10, 12, 12, 17, 3, 16, 10, 8]);
  assert.equal(new Set(maps.flatMap(m => m.items).filter(i => i.id).map(i => i.id)).size, 88);
  for (const m of maps) {
    assert.ok(existsSync(new URL('../' + m.img, import.meta.url)), m.img);
    const blanks = m.items.filter(i => i.k === 'c');
    for (const it of blanks) {
      assert.equal(it.text.split('___').length, 2, it.id);
      for (const x of it.a.b[0]) assert.equal(App.assessGrade(it, [x]), 'ok', it.id + ' ' + x);
      for (const o of blanks) if (o.a.b[0][0] !== it.a.b[0][0]) assert.equal(App.assessGrade(it, [o.a.b[0][0]]), 'no', it.id + ' accepts ' + o.a.b[0][0]);
    }
  }
  assert.equal(from(/^مراجعة خرائط$/).length, 88);
});

/* ---------- «إنفوجرافيك الدرس الكامل» ---------- */
test('the one-page infographic of every lesson holds every piece of lesson text and existing maps', () => {
  vm.runInContext(readFileSync(new URL('../js/sheet.js', import.meta.url), 'utf8'), ctx);
  const texts = x => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.entries(x).filter(([k]) => !['t', 'icon', 'img', 'src'].includes(k)).flatMap(([, v]) => texts(v)) : [];
  for (const L of window.BOOK.lessons) {
    const out = App.lessonSheet.html(L).replace(/<br>/g, '\n');
    const blocks = plain(L.panels).flatMap(p => p.blocks).filter(b => b.t !== 'ask' && b.t !== 'pages');
    assert.ok(blocks.length > 5, L.id);
    for (const s of blocks.flatMap(texts)) assert.ok(out.includes(s), L.id + ' misses: ' + s);
    for (const b of blocks.filter(b => b.t === 'map')) assert.ok(existsSync(new URL('../' + b.img, import.meta.url)), b.img);
  }
});

test('every infographic picture has a text for its listen button', () => {
  const pics = Object.values(plain(window.INFOG)).flatMap(d => [d.img, ...(d.more || []).map(m => m[0])]).filter(Boolean);
  assert.deepEqual(pics.sort(), Object.keys(window.INFOG_READ).sort());
});
