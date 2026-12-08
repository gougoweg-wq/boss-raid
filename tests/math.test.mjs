// node tests/math.test.mjs — независимая перепроверка генератора: ответ пересчитывается
// из показанного текста задачи (а где в тексте слова — из проверочного выражения).
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const M = require('../js/math.js');

let fails = 0, n = 0;
const bad = (msg, p) => { if (fails++ < 25) console.log('FAIL', msg, JSON.stringify(p)); };

function toJs(s) {
  return s.replace(/\{(\d+)\/(\d+)\}/g, '($1/$2)').replace(/−/g, '-').replace(/×/g, '*').replace(/[:÷]/g, '/')
    .replace(/(\d+)% (от|of) /g, '$1/100*').replace(/\) (от|of) /g, ')*').replace(/(\d)\s*x/g, '$1*x').replace(/(\d)\s*\(/g, '$1*(');
}
const ev = (js, x) => Function('x', '"use strict";return (' + js + ')')(x);
const val = s => M.parse(s);

function check(p, lang) {
  n++;
  const a = val(p.ans);
  if (!isFinite(a)) return bad('answer not a number', p);
  if (p.choices.length !== 4) return bad('need 4 choices', p);
  if (new Set(p.choices.map(c => val(c).toFixed(9))).size !== 4) return bad('choices not distinct by value', p);
  if (p.choices.filter(c => M.same(c, p.ans)).length !== 1) return bad('answer must appear exactly once', p);
  if (p.choices.some(c => !isFinite(val(c)))) return bad('bad choice', p);
  // дроби в ответе и вариантах — несократимые
  for (const c of p.choices.concat([p.ans])) { const m = c.match(/^(-?\d+)\/(\d+)$/); if (m) { const g = M.frac(+m[1], +m[2]); if (g.n !== +m[1] || g.d !== +m[2] || g.d === 1) return bad('fraction not simplified ' + c, p); } }
  // 1) пересчёт по тексту задачи, если в нём нет слов
  const words = /[A-Za-zА-Яа-яЁё]{2,}/.test(p.q.replace(/\b(от|of)\b/g, ''));
  const exprs = [p.expr];
  if (!words) exprs.push(toJs(p.q));
  for (const e of exprs) {
    if (e.includes('=')) {
      const [L, R] = e.split('=');
      if (Math.abs(ev(L, a) - ev(R, a)) > 1e-9) return bad('equation not satisfied by answer (' + e + ')', p);
      // единственность: линейное уравнение, проверим что другой x не подходит
      if (Math.abs(ev(L, a + 1) - ev(R, a + 1)) < 1e-9) return bad('equation not unique', p);
    } else if (Math.abs(ev(e) - a) > 1e-9) return bad('value mismatch (' + e + ' = ' + ev(e) + ')', p);
  }
  // 2) ограничения по темам
  if (['add', 'sub', 'mul', 'div'].includes(p.topic) && (a < 0 || a !== Math.round(a))) return bad('basic answers must be natural', p);
  if (p.topic === 'percent' && a !== Math.round(a)) return bad('percent answer must be integer', p);
  if (p.topic === 'equations' && a !== Math.round(a)) return bad('x must be integer', p);
  if (/—|–/.test(p.q + p.explain)) return bad('dash in text', p);
  if (!p.explain || p.explain.length < 3) return bad('no explanation', p);
}

const rank = {};
for (const lang of ['ru', 'en']) for (const t of M.TOPICS) for (let L = 0; L < 3; L++) for (let i = 0; i < 1500; i++) {
  const p = M.make(t, L, { lang }); check(p, lang);
  const k = t + ':' + L; rank[k] = rank[k] || [0, 0, 0, 0];
  const sorted = p.choices.map(val).sort((x, y) => x - y); rank[k][sorted.findIndex(v => Math.abs(v - val(p.ans)) < 1e-9)]++;
  // позиция на экране (порядок вариантов) тоже должна быть случайной
  const pk = 'pos:' + t; rank[pk] = rank[pk] || [0, 0, 0, 0]; rank[pk][p.choices.indexOf(p.ans)]++;
}
// верный ответ не должен угадываться по месту: каждое место (по величине и по порядку) встречается 15-35% раз
for (const [k, r] of Object.entries(rank)) { const tot = r.reduce((a, b) => a + b, 0); const sh = r.map(x => x / tot);
  if (sh.some(x => x < 0.15 || x > 0.35)) { fails++; console.log('FAIL answer place is guessable', k, sh.map(x => x.toFixed(2)).join(' ')); } }
// EN-тексты без кириллицы
for (const t of M.TOPICS) for (let L = 0; L < 3; L++) for (let i = 0; i < 300; i++) { const p = M.make(t, L, { lang: 'en' }); if (/[А-Яа-яЁё]/.test(p.q + p.prompt + p.explain)) { fails++; console.log('FAIL cyrillic in EN', JSON.stringify(p)); break; } }
// задачи разных уровней должны отличаться по размеру чисел (лёгкий < сложный)
for (const t of ['add', 'mul']) {
  const avg = L => { let s = 0; for (let i = 0; i < 500; i++) s += Math.abs(val(M.make(t, L).ans)); return s / 500; };
  if (!(avg(0) < avg(1) && avg(1) < avg(2))) { fails++; console.log('FAIL difficulty not increasing for', t); }
}
console.log(fails ? `FAILED ${fails} of ${n}` : `OK ${n} problems checked`);
process.exit(fails ? 1 : 0);
