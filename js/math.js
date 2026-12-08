/* Boss Raid: генератор задач. Работает в браузере (window.BRMath) и в node (module.exports).
   make(topic, level, {lang, rng}) -> {topic, level, prompt, q, ans, choices[4], explain, expr}
   q и choices могут содержать дроби в виде токенов {a/b}; expr — проверочное выражение для теста. */
(function (root) {
  'use strict';
  var TOPICS = ['add', 'sub', 'mul', 'div', 'mixed', 'fractions', 'percent', 'equations'];
  var MINUS = '−';

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function frac(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fstr(f) { return f.d === 1 ? String(f.n) : f.n + '/' + f.d; }
  function ftok(n, d) { return '{' + n + '/' + d + '}'; }
  function sgn(n) { return n < 0 ? MINUS + ' ' + (-n) : '+ ' + n; }
  function neg(n) { return n < 0 ? MINUS + (-n) : String(n); }

  function mk(rng) {
    var R = function (a, b) { return a + Math.floor(rng() * (b - a + 1)); };
    var pick = function (arr) { return arr[Math.floor(rng() * arr.length)]; };
    var NZ = function (a, b) { var v; do { v = R(a, b); } while (v === 0); return v; };
    return { R: R, pick: pick, NZ: NZ };
  }

  // 4 варианта: ответ + правдоподобные ошибки (по значению отличаются от ответа)
  // Отбор отвлекающих вариантов: сначала типичные ошибки, затем близкие числа.
  // Место верного ответа среди вариантов по величине (1-е..4-е) выбирается случайно и равновероятно,
  // чтобы ответ нельзя было угадать как "средний" или "самый большой".
  function pick3(ansV, cands, h) {
    var below = [], above = [], seen = {}; seen[ansV.toFixed(9)] = 1;
    cands.forEach(function (c) { var k = c.v.toFixed(9); if (seen[k]) return; seen[k] = 1; (c.v < ansV ? below : above).push(c); });
    var r = h.R(0, 3); if (r > below.length) r = below.length; if (3 - r > above.length) r = Math.min(below.length, 3 - above.length);
    function take(arr, n) { var out = []; var pool = arr.slice(); while (out.length < n && pool.length) { var j = h.R(0, Math.min(pool.length - 1, n)); out.push(pool.splice(j, 1)[0]); } return out; }
    return take(below, r).concat(take(above, 3 - r));
  }
  function numChoices(ans, traps, h, allowNeg) {
    var c = [];
    function put(v) { if (typeof v !== 'number' || !isFinite(v) || v !== Math.round(v) || v === ans) return; if (!allowNeg && v < 0) return; c.push({ v: v, s: String(v) }); }
    traps.forEach(put);
    var spread = Math.max(2, Math.round(Math.abs(ans) * 0.15));
    [1, 2, 10, spread, 3, 5].forEach(function (d) { if (h.R(0, 1)) { put(ans - d); put(ans + d); } else { put(ans + d); put(ans - d); } });
    for (var g = 0; g < 40; g++) { put(ans - h.R(1, spread + 6)); put(ans + h.R(1, spread + 6)); }
    return shuffle([String(ans)].concat(pick3(ans, c, h).map(function (x) { return x.s; })), h);
  }
  function fracChoices(ans, traps, h) {
    var c = [], av = ans.n / ans.d;
    function put(f) { if (!f || f.d <= 0 || f.n <= 0) return; f = frac(f.n, f.d); var v = f.n / f.d; if (Math.abs(v - av) < 1e-9) return; c.push({ v: v, s: fstr(f) }); }
    traps.forEach(put);
    for (var g = 0; g < 60; g++) put({ n: Math.max(1, ans.n + h.NZ(-3, 3)), d: Math.max(2, ans.d + h.R(-2, 3)) });
    return shuffle([fstr(ans)].concat(pick3(av, c, h).map(function (x) { return x.s; })), h);
  }
  function shuffle(a, h) { for (var i = a.length - 1; i > 0; i--) { var j = h.R(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var T = {
    ru: { calc: 'Посчитай', findx: 'Найди x', of: 'от', word: 'Составь уравнение и реши', price: 'Цена', disc: 'скидка', newp: 'Новая цена?', num: 'Найди число', is: 'это', inc: 'увеличили на', res: 'Что получилось?', div: ':',
      w1: function (s, d) { return 'Одно число на ' + d + ' больше другого, вместе ' + s + '. Найди меньшее.'; },
      w2: function (k, s) { return 'У Ани в ' + k + ' раза больше наклеек, чем у Бори, вместе ' + s + '. Сколько у Бори?'; } },
    en: { calc: 'Calculate', findx: 'Find x', of: 'of', word: 'Write an equation and solve', price: 'Price', disc: 'discount', newp: 'New price?', num: 'Find the number', is: 'is', inc: 'increased by', res: 'What is the result?', div: '÷',
      w1: function (s, d) { return 'One number is ' + d + ' more than the other, together ' + s + '. Find the smaller one.'; },
      w2: function (k, s) { return 'Ann has ' + k + ' times as many stickers as Bob, together ' + s + '. How many does Bob have?'; } }
  };

  function arith(op, L, h, t) {
    var a, b, ans, traps;
    if (op === 'add') {
      if (L === 0) { a = h.R(2, 15); b = h.R(2, 15); } else if (L === 1) { a = h.R(12, 89); b = h.R(11, 79); } else { a = h.R(120, 899); b = h.R(105, 699); }
      ans = a + b; traps = [ans + 10, ans - 10, ans + 1, ans - 1];
      return { q: a + ' + ' + b, ans: ans, traps: traps, expr: a + '+' + b, explain: a + ' + ' + b + ' = ' + ans };
    }
    if (op === 'sub') {
      if (L === 0) { a = h.R(8, 20); b = h.R(2, a - 2); } else if (L === 1) { a = h.R(31, 99); b = h.R(12, a - 6); } else { a = h.R(300, 999); b = h.R(105, a - 50); }
      ans = a - b; traps = [ans + 10, ans - 10, a + b, ans + 2];
      return { q: a + ' ' + MINUS + ' ' + b, ans: ans, traps: traps, expr: a + '-' + b, explain: a + ' ' + MINUS + ' ' + b + ' = ' + ans + ', ' + (t === T.en ? 'check' : 'проверка') + ': ' + ans + ' + ' + b + ' = ' + a };
    }
    if (op === 'mul') {
      if (L === 0) { a = h.R(2, 5); b = h.R(2, 10); } else if (L === 1) { a = h.R(3, 9); b = h.R(3, 10); } else { a = h.R(12, 29); b = h.R(3, 9); }
      ans = a * b; traps = [a * (b + 1), a * (b - 1), a + b, ans + 10];
      return { q: a + ' × ' + b, ans: ans, traps: traps, expr: a + '*' + b, explain: a + ' × ' + b + ' = ' + ans };
    }
    // div
    if (L === 0) { b = h.R(2, 5); ans = h.R(2, 10); } else if (L === 1) { b = h.R(3, 9); ans = h.R(3, 10); } else { b = h.R(3, 9); ans = h.R(12, 29); }
    a = ans * b; traps = [ans + 1, ans - 1, ans + b, a - b];
    return { q: a + ' ' + t.div + ' ' + b, ans: ans, traps: traps, expr: a + '/' + b, explain: a + ' ' + t.div + ' ' + b + ' = ' + ans + ', ' + (t === T.en ? 'because' : 'ведь') + ' ' + ans + ' × ' + b + ' = ' + a };
  }

  function mixed(L, h, t) {
    if (L === 0) return arith(h.pick(['add', 'sub', 'mul', 'div']), 0, h, t);
    var a, b, c, d, ans, f = h.R(0, 2);
    if (L === 1) {
      if (f === 0) { a = h.R(2, 9); b = h.R(2, 9); c = h.R(2, 20); ans = a * b + c; return { q: a + ' × ' + b + ' + ' + c, ans: ans, traps: [a * (b + c), ans + 1, ans - c], expr: a + '*' + b + '+' + c, explain: a + ' × ' + b + ' = ' + a * b + ', ' + a * b + ' + ' + c + ' = ' + ans }; }
      if (f === 1) { b = h.R(2, 9); d = h.R(2, 9); a = b * d; c = h.R(2, 15); ans = d + c; return { q: a + ' ' + t.div + ' ' + b + ' + ' + c, ans: ans, traps: [ans + 1, a / (b + c) | 0, ans - 1], expr: a + '/' + b + '+' + c, explain: a + ' ' + t.div + ' ' + b + ' = ' + d + ', ' + d + ' + ' + c + ' = ' + ans }; }
      return arith(h.pick(['add', 'sub', 'mul', 'div']), 1, h, t);
    }
    if (f === 0) { a = h.R(5, 40); b = h.R(2, 9); c = h.R(2, 9); ans = a + b * c; return { q: a + ' + ' + b + ' × ' + c, ans: ans, traps: [(a + b) * c, ans + 1, ans - 1], expr: a + '+' + b + '*' + c, explain: b + ' × ' + c + ' = ' + b * c + (t === T.en ? ' first, then ' : ' сначала, потом ') + a + ' + ' + b * c + ' = ' + ans }; }
    if (f === 1) { a = h.R(2, 12); b = h.R(2, 12); c = h.R(2, 6); ans = (a + b) * c; return { q: '(' + a + ' + ' + b + ') × ' + c, ans: ans, traps: [a + b * c, ans + c, ans - c], expr: '(' + a + '+' + b + ')*' + c, explain: a + ' + ' + b + ' = ' + (a + b) + ', ' + (a + b) + ' × ' + c + ' = ' + ans }; }
    a = h.R(3, 9); b = h.R(3, 9); c = h.R(2, 6); d = h.R(2, Math.min(9, Math.floor(a * b / c))); ans = a * b - c * d;
    return { q: a + ' × ' + b + ' ' + MINUS + ' ' + c + ' × ' + d, ans: ans, traps: [(a * b - c) * d, ans + c, ans + 10], expr: a + '*' + b + '-' + c + '*' + d, explain: a + ' × ' + b + ' = ' + a * b + ', ' + c + ' × ' + d + ' = ' + c * d + ', ' + a * b + ' ' + MINUS + ' ' + c * d + ' = ' + ans };
  }

  function fractions(L, h, t) {
    var a, b, c, d, r, op, q, expr, ex, traps;
    if (L === 0) {
      d = h.R(3, 10); op = h.R(0, 1);
      if (op === 0) { a = h.R(1, d - 2); b = h.R(1, d - 1 - a); r = frac(a + b, d); traps = [{ n: a + b, d: d + d }, { n: a + b + 1, d: d }, { n: Math.max(1, a + b - 1), d: d }]; }
      else { a = h.R(2, d - 1); b = h.R(1, a - 1); r = frac(a - b, d); traps = [{ n: a + b, d: d }, { n: a - b + 1, d: d }, { n: a - b, d: 2 * d }]; }
      q = ftok(a, d) + (op ? ' ' + MINUS + ' ' : ' + ') + ftok(b, d); expr = '(' + a + '/' + d + ')' + (op ? '-' : '+') + '(' + b + '/' + d + ')';
      ex = (t === T.en ? 'same denominator: ' : 'знаменатель общий: ') + a + (op ? ' ' + MINUS + ' ' : ' + ') + b + ' = ' + (op ? a - b : a + b) + (r.d !== d ? ', ' + (t === T.en ? 'simplify' : 'сократи') + ' ' + fstr(r) : '');
    } else if (L === 1) {
      var pairs = [[2, 4], [2, 6], [3, 6], [2, 8], [4, 8], [3, 9], [2, 10], [5, 10], [3, 12], [4, 12], [6, 12]];
      var p = h.pick(pairs); b = p[0]; d = p[1]; var k = d / b; op = h.R(0, 1);
      if (op === 0) { do { a = h.R(1, b - 1); } while (gcd(a, b) > 1); if (d - a * k - 1 < 1) a = 1; c = h.R(1, d - a * k - 1); r = frac(a * k + c, d); traps = [{ n: a + c, d: b + d }, { n: a + c, d: d }, { n: a * k + c + 1, d: d }]; }
      else { do { a = h.R(1, b - 1); } while (gcd(a, b) > 1); var A = a * k; c = h.R(1, A - 1); r = frac(A - c, d); traps = [{ n: Math.max(1, Math.abs(a - c)), d: d }, { n: A - c + 1, d: d }, { n: A + c, d: d }]; }
      q = ftok(a, b) + (op ? ' ' + MINUS + ' ' : ' + ') + ftok(c, d); expr = '(' + a + '/' + b + ')' + (op ? '-' : '+') + '(' + c + '/' + d + ')';
      ex = ftok(a, b) + ' = ' + ftok(a * k, d) + ', ' + (a * k) + (op ? ' ' + MINUS + ' ' : ' + ') + c + ' = ' + (op ? a * k - c : a * k + c) + (r.d !== d ? ', ' + (t === T.en ? 'simplify' : 'сократи') : '') + ' → ' + fstr(r);
    } else {
      op = h.R(0, 2);
      if (op === 0) { // дробь от числа
        b = h.pick([3, 4, 5, 6, 8]); a = h.R(1, b - 1); var n = b * h.R(2, 9); r = frac(a * n / b, 1);
        q = ftok(a, b) + ' ' + t.of + ' ' + n; expr = '(' + a + '/' + b + ')*' + n;
        ex = n + ' ' + t.div + ' ' + b + ' = ' + n / b + ', ' + n / b + ' × ' + a + ' = ' + r.n;
        return { q: q, ans: r.n, traps: [n / b, r.n + a, n - r.n], expr: expr, explain: ex };
      }
      do { a = h.R(1, 5); b = h.R(a + 1, 9); } while (gcd(a, b) > 1); do { c = h.R(1, 5); d = h.R(c + 1, 9); } while (gcd(c, d) > 1);
      if (op === 1) { r = frac(a * c, b * d); traps = [{ n: a + c, d: b + d }, { n: a * d, d: b * c }, { n: a * c, d: b + d }]; q = ftok(a, b) + ' × ' + ftok(c, d); expr = '(' + a + '/' + b + ')*(' + c + '/' + d + ')'; ex = (t === T.en ? 'top × top, bottom × bottom: ' : 'числитель на числитель, знаменатель на знаменатель: ') + ftok(a * c, b * d) + ' = ' + fstr(r); }
      else { r = frac(a * d, b * c); traps = [{ n: a * c, d: b * d }, { n: b * c, d: a * d }, { n: a + d, d: b + c }]; q = ftok(a, b) + ' ' + t.div + ' ' + ftok(c, d); expr = '(' + a + '/' + b + ')/(' + c + '/' + d + ')'; ex = (t === T.en ? 'flip the second: ' : 'переверни вторую: ') + ftok(a, b) + ' × ' + ftok(d, c) + ' = ' + fstr(r); }
    }
    return { q: q, fr: r, traps: traps, expr: expr, explain: ex };
  }

  function percent(L, h, t) {
    var p, n, ans, f;
    if (L === 0) {
      p = h.pick([10, 50, 25, 100]); n = p === 25 ? 4 * h.R(2, 25) : 10 * h.R(1, 20); ans = n * p / 100;
      var hint = { 10: (t === T.en ? '10% = one tenth, ' : '10% это десятая часть, ') + n + ' ' + t.div + ' 10', 50: (t === T.en ? '50% = half, ' : '50% это половина, ') + n + ' ' + t.div + ' 2', 25: (t === T.en ? '25% = a quarter, ' : '25% это четверть, ') + n + ' ' + t.div + ' 4', 100: (t === T.en ? '100% = the whole number' : '100% это всё число') }[p];
      return { q: p + '% ' + t.of + ' ' + n, ans: ans, traps: [n / p | 0, ans * 2, ans + 10, n - ans], expr: p + '/100*' + n, explain: hint + ' = ' + ans };
    }
    if (L === 1) {
      p = h.pick([20, 30, 40, 75, 5, 15, 60]); n = 20 * h.R(1, 15); ans = n * p / 100;
      return { q: p + '% ' + t.of + ' ' + n, ans: ans, traps: [ans + 10, ans * 2, n - ans, Math.round(n / p)], expr: p + '/100*' + n, explain: n + ' ' + t.div + ' 100 × ' + p + ' = ' + ans };
    }
    f = h.R(0, 2);
    if (f === 0) { p = h.pick([10, 20, 25, 50]); n = h.R(2, 30) * (100 / p); var v = n * p / 100;
      return { q: t.num + ': ' + p + '% ' + (t === T.en ? 'of it ' : 'его ') + t.is + ' ' + v, ans: n, traps: [v * p / 100, v + p, n / 2], expr: 'x*' + p + '/100=' + v, isEq: true, explain: p + '% = ' + v + ', 100% = ' + v + ' × ' + (100 / p) + ' = ' + n }; }
    if (f === 1) { p = h.pick([10, 20, 25, 50, 30]); n = h.R(2, 20) * 20; ans = n - n * p / 100;
      return { q: t.price + ' ' + n + ', ' + t.disc + ' ' + p + '%. ' + t.newp, ans: ans, traps: [n * p / 100, n - p, ans + 10], expr: n + '-' + n + '*' + p + '/100', explain: p + '% ' + t.of + ' ' + n + ' = ' + n * p / 100 + ', ' + n + ' ' + MINUS + ' ' + n * p / 100 + ' = ' + ans }; }
    p = h.pick([10, 20, 25, 50]); n = h.R(2, 20) * 20; ans = n + n * p / 100;
    return { q: n + ' ' + t.inc + ' ' + p + '%. ' + t.res, ans: ans, traps: [n + p, n * p / 100, ans - 10], expr: n + '+' + n + '*' + p + '/100', explain: p + '% ' + t.of + ' ' + n + ' = ' + n * p / 100 + ', ' + n + ' + ' + n * p / 100 + ' = ' + ans };
  }

  function equations(L, h, t) {
    var x, a, b, c, d, k, m, e, f, q, expr, ex, f0;
    if (L === 0) {
      f0 = h.R(0, 2);
      if (f0 === 0) { x = h.R(2, 15); b = h.R(2, 20); q = 'x + ' + b + ' = ' + (x + b); expr = 'x+' + b + '=' + (x + b); ex = 'x = ' + (x + b) + ' ' + MINUS + ' ' + b + ' = ' + x; return { q: q, ans: x, traps: [x + 2 * b, x + 1, x - 1], expr: expr, explain: ex, isEq: true }; }
      if (f0 === 1) { x = h.R(2, 10); a = h.R(2, 5); b = h.R(1, 12); q = a + 'x + ' + b + ' = ' + (a * x + b); expr = a + '*x+' + b + '=' + (a * x + b); ex = a + 'x = ' + (a * x) + ', x = ' + (a * x) + ' ' + t.div + ' ' + a + ' = ' + x; return { q: q, ans: x, traps: [a * x, (a * x + b + b) / a | 0, x + 1], expr: expr, explain: ex, isEq: true }; }
      d = h.R(2, 5); x = d * h.R(1, 8); b = h.R(1, 9); q = 'x/' + d + ' + ' + b + ' = ' + (x / d + b); expr = 'x/' + d + '+' + b + '=' + (x / d + b); ex = 'x/' + d + ' = ' + x / d + ', x = ' + x / d + ' × ' + d + ' = ' + x; return { q: q, ans: x, traps: [x / d, x + d, (x / d + b) * d], expr: expr, explain: ex, isEq: true };
    }
    if (L === 1) {
      f0 = h.R(0, 2);
      if (f0 === 0) { x = h.R(2, 12); a = h.R(4, 9); c = h.R(1, a - 2); b = h.NZ(-10, 10); d = a * x + b - c * x;
        q = a + 'x ' + sgn(b) + ' = ' + (c === 1 ? '' : c) + 'x' + (d ? ' ' + sgn(d) : ''); expr = a + '*x+(' + b + ')=' + c + '*x+(' + d + ')';
        ex = (a - c) + 'x = ' + (d - b) + ', x = ' + x; return { q: q, ans: x, traps: [x + 1, (d - b) / (a + c) | 0, -x], expr: expr, explain: ex, isEq: true }; }
      if (f0 === 1) { x = h.R(1, 10); k = h.R(2, 5); m = h.NZ(-6, 6); var rhs = k * (x + m);
        q = k + '(x ' + sgn(m) + ') = ' + neg(rhs); expr = k + '*(x+(' + m + '))=' + rhs; ex = 'x ' + sgn(m) + ' = ' + neg(rhs / k) + ', x = ' + x; return { q: q, ans: x, traps: [rhs / k, x + m + m, x + 1], expr: expr, explain: ex, isEq: true, neg: true }; }
      d = h.R(3, 20); x = h.R(3, 25);
      return { q: t.w1(2 * x + d, d), ans: x, traps: [x + d, (2 * x + d) / 2 | 0, x - 1], expr: 'x+(x+' + d + ')=' + (2 * x + d), explain: 'x + (x + ' + d + ') = ' + (2 * x + d) + ', 2x = ' + (2 * x) + ', x = ' + x, isEq: true, word: true };
    }
    f0 = h.R(0, 2);
    if (f0 === 0) { x = h.NZ(-9, 9); a = h.R(2, 5); b = h.NZ(-5, 5); do { c = h.R(2, 5); } while (c === a); e = h.NZ(-5, 5); f = a * (x + b) - c * (x + e);
      q = a + '(x ' + sgn(b) + ') = ' + c + '(x ' + sgn(e) + ')' + (f ? ' ' + sgn(f) : ''); expr = a + '*(x+(' + b + '))=' + c + '*(x+(' + e + '))+(' + f + ')';
      ex = (a - c) + 'x = ' + ((a - c) * x) + ', x = ' + x; return { q: q, ans: x, traps: [-x, x + 1, x - 1], expr: expr, explain: ex, isEq: true, neg: true }; }
    if (f0 === 1) { k = h.R(2, 5); x = h.R(3, 20); var s = (k + 1) * x;
      return { q: t.w2(k, s), ans: x, traps: [k * x, s / k | 0, x + k], expr: 'x+' + k + '*x=' + s, explain: 'x + ' + k + 'x = ' + s + ', ' + (k + 1) + 'x = ' + s + ', x = ' + x, isEq: true, word: true }; }
    x = h.NZ(-8, 12); a = h.R(2, 6); b = h.NZ(-15, 15); c = a * x + b; d = h.R(2, 4);
    q = (a * d) + 'x ' + sgn(b * d) + ' = ' + neg(c * d); expr = (a * d) + '*x+(' + (b * d) + ')=' + (c * d);
    return { q: q, ans: x, traps: [-x, x + d, c - b], expr: expr, explain: (t === T.en ? 'divide by ' : 'раздели на ') + d + ': ' + a + 'x ' + sgn(b) + ' = ' + neg(c) + ', x = ' + x, isEq: true, neg: true };
  }

  function make(topic, level, opts) {
    opts = opts || {};
    var h = mk(opts.rng || Math.random), t = T[opts.lang === 'en' ? 'en' : 'ru'], L = Math.max(0, Math.min(2, level | 0));
    if (TOPICS.indexOf(topic) < 0) topic = 'equations';
    var p;
    if (topic === 'mixed') p = mixed(L, h, t);
    else if (topic === 'fractions') p = fractions(L, h, t);
    else if (topic === 'percent') p = percent(L, h, t);
    else if (topic === 'equations') p = equations(L, h, t);
    else p = arith(topic, L, h, t);
    var ans, choices;
    if (p.fr) { ans = fstr(p.fr); choices = fracChoices(p.fr, p.traps, h); }
    else { ans = String(p.ans); choices = numChoices(p.ans, p.traps, h, !!p.neg); }
    return { topic: topic, level: L, prompt: p.word ? t.word : p.isEq && topic === 'equations' ? t.findx : p.isEq ? t.num : t.calc,
      q: p.q, ans: ans, choices: choices, explain: p.explain, expr: p.expr, isEq: !!p.isEq };
  }

  // сравнение введённого ответа: "3/4", "0.75", "0,75", "−5"
  function parse(s) {
    s = String(s).trim().replace(',', '.').replace(/−/g, '-').replace(/\s+/g, '');
    var m = s.match(/^(-?\d+)\/(\d+)$/); if (m) return +m[2] ? +m[1] / +m[2] : NaN;
    return s === '' ? NaN : Number(s);
  }
  function same(a, b) { var x = parse(a), y = parse(b); return isFinite(x) && isFinite(y) && Math.abs(x - y) < 1e-9; }

  var API = { TOPICS: TOPICS, make: make, parse: parse, same: same, frac: frac, fstr: fstr };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BRMath = API;
})(this);
