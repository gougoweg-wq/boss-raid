/* Boss Raid: бой на ринге. Математика = удар: верный ответ на мишени на теле босса. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var Q = new URLSearchParams(location.search);
  var LANG = Q.get('lang'); if (LANG !== 'en' && LANG !== 'ru') { try { LANG = localStorage.getItem('boss-raid:lang'); } catch (e) { } } if (LANG !== 'en') LANG = 'ru';
  document.documentElement.lang = LANG;
  document.title = LANG === 'en' ? 'Boss Raid: a math boxing match' : 'Босс-рейд: бой с математикой';

  var STR = {
    ru: { loading: 'Готовим ринг', main: 'Главный бой вечера', rounds: '5 соперников', t1: 'Босс', t2: 'рейд',
      lead: 'Реши пример, найди ответ на мишени и бей. Ошибся: босс ставит блок и бьёт в ответ.',
      cat: 'Весовая категория', lg: 'Лига', go: 'На ринг', you: 'Ты', round: 'Раунд', super: 'Суперудар', hit: 'Удар',
      hint: 'Клик или тап по мишени с ответом. Клавиши 1-4 или впиши ответ справа.', pause: 'Пауза', pausedT: 'Пауза',
      pausedP: 'Бой остановлен. Соперник ждёт.', resume: 'Продолжить', menu: 'Меню', again: 'Ещё бой',
      soundOn: 'Звук: вкл', soundOff: 'Звук: выкл', levels: ['Юниоры', 'Любители', 'Профи'],
      topics: { add: 'Сложение', sub: 'Вычитание', mul: 'Умножение', div: 'Деление', mixed: 'Смешанные', fractions: 'Дроби', percent: 'Проценты', equations: 'Уравнения' },
      best: 'Рекорд', noBest: 'Рекорда пока нет', gloves: ['Красные', 'Золотые', 'Огненные', 'Легенда'], glovesL: 'Перчатки',
      toNext: 'до новых: ', allG: 'все открыты', ladder: 'Соперники', ko: 'Нокаут', knock: 'Нокдаун', getUp: 'Вставай!',
      block: 'Блок', answer: 'Ответ', armed: 'Супер заряжен: пример сложнее, удар ×4', win: 'Победа', winTop: 'Пояс чемпиона',
      quit: 'Бой окончен', rC: 'Верных ударов', rM: 'Промахов', rX: 'Очки', rT: 'Время', newBest: 'Новый рекорд!',
      unlock: 'Открыты перчатки: ', nogl: '3D-графика на этом компьютере недоступна, бой идёт в упрощённом виде.',
      noWebglHelp: '', hits: function (n) { var m = n % 10, h = n % 100; return (m === 1 && h !== 11) ? 'удар подряд' : (m >= 2 && m <= 4 && (h < 12 || h > 14)) ? 'удара подряд' : 'ударов подряд'; },
      bosses: ['Король Слизь', 'Каменный Голем', 'Медный Дракон', 'Титан-Сбой', 'Повелитель Икс'] },
    en: { loading: 'Setting up the ring', main: 'Main event tonight', rounds: '5 opponents', t1: 'Boss', t2: 'raid',
      lead: 'Solve it, find the answer on a target and punch. Miss: the boss blocks and hits back.',
      cat: 'Weight class', lg: 'League', go: 'Fight', you: 'You', round: 'Round', super: 'Super punch', hit: 'Punch',
      hint: 'Click or tap the target with the answer. Keys 1-4 or type the answer on the right.', pause: 'Pause', pausedT: 'Pause',
      pausedP: 'Fight paused. Your opponent waits.', resume: 'Resume', menu: 'Menu', again: 'Fight again',
      soundOn: 'Sound: on', soundOff: 'Sound: off', levels: ['Juniors', 'Amateurs', 'Pros'],
      topics: { add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division', mixed: 'Mixed', fractions: 'Fractions', percent: 'Percent', equations: 'Equations' },
      best: 'Best', noBest: 'No record yet', gloves: ['Red', 'Gold', 'Fire', 'Legend'], glovesL: 'Gloves',
      toNext: 'next pair in ', allG: 'all unlocked', ladder: 'Opponents', ko: 'Knockout', knock: 'Knockdown', getUp: 'Get up!',
      block: 'Block', answer: 'Answer', armed: 'Super armed: harder problem, ×4 damage', win: 'Victory', winTop: 'Champion belt',
      quit: 'Fight over', rC: 'Clean hits', rM: 'Misses', rX: 'Score', rT: 'Time', newBest: 'New record!',
      unlock: 'Gloves unlocked: ', nogl: '3D graphics are not available on this computer, playing in simple mode.',
      hits: function (n) { return n === 1 ? 'hit combo' : 'hit combo'; },
      bosses: ['Slime King', 'Stone Golem', 'Copper Dragon', 'Glitch Titan', 'Lord X'] }
  };
  var S = STR[LANG];
  document.querySelectorAll('[data-t]').forEach(function (el) { var v = S[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  $('ans').setAttribute('aria-label', S.answer);

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('boss-raid:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('boss-raid:' + k, JSON.stringify(v)); } catch (e) { } }
  };
  var TOPICS = BRMath.TOPICS, LV = ['easy', 'medium', 'hard'];
  var ST = { topic: store.get('topic', 'equations'), level: store.get('level', 1) };
  if (TOPICS.indexOf(ST.topic) < 0) ST.topic = 'equations';
  var urlTopic = Q.get('topic'), urlLevel = LV.indexOf(Q.get('level'));
  if (urlTopic === 'eq') urlTopic = 'equations';
  var AUTO = TOPICS.indexOf(urlTopic) >= 0;
  if (AUTO) ST.topic = urlTopic;
  if (urlLevel >= 0) ST.level = urlLevel;
  if (!(ST.level >= 0 && ST.level <= 2)) ST.level = 1;

  var BOSS = [ { hp: 4, orbit: 0, col: '#4caf50' }, { hp: 5, orbit: 0, col: '#7b8a78' }, { hp: 6, orbit: .12, col: '#b5562b' }, { hp: 6, orbit: .18, col: '#5b6270' }, { hp: 7, orbit: .25, col: '#23202b' } ];
  var GLOVE_AT = [0, 15, 40, 80], GLOVE_COL = [[0xc62a22, 0xf2ede0], [0xe8b21c, 0x121417], [0xff6a14, 0x121417], [0xf2ede0, 0xe8b21c]];

  // ---------------- звук (по умолчанию выключен) ----------------
  var AC = null, muted = true; try { muted = localStorage.getItem('mg-sound') !== 'on'; } catch (e) { }
  function setMuteLabel() { $('mute').textContent = muted ? S.soundOff : S.soundOn; }
  setMuteLabel();
  function ac() { if (muted) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } }
  function tone(f, d, type, v, slide, delay) { var a = ac(); if (!a) return; try { var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(v || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .02); } catch (e) { } }
  var noiseBuf = null;
  function noise(d, freq, v, delay) { var a = ac(); if (!a) return; try { if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 1.5, a.sampleRate); var c = noiseBuf.getChannelData(0); for (var i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
    var t = a.currentTime + (delay || 0), s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + d + .05); } catch (e) { } }
  var SFX = {
    punch: function (big) { noise(big ? .35 : .16, big ? 500 : 900, big ? .9 : .6); tone(big ? 90 : 140, .14, 'sine', .25, -60); },
    whoosh: function () { noise(.12, 2500, .12); },
    block: function () { tone(180, .12, 'square', .05); noise(.1, 3000, .2); },
    hurt: function () { noise(.3, 300, .8); tone(70, .3, 'sine', .3, -30); },
    bell: function () { [0, .28].forEach(function (d) { tone(1180, .9, 'sine', .12, 0, d); tone(2360, .5, 'sine', .04, 0, d); }); },
    cheer: function () { noise(1.4, 1400, .25); noise(1.1, 700, .2, .15); },
    ready: function () { tone(660, .1, 'square', .04); tone(990, .16, 'square', .04, 0, .1); }
  };
  $('lang').textContent = LANG === 'en' ? 'RU' : 'EN'; $('lang').title = LANG === 'en' ? 'Switch language' : 'Сменить язык';
  $('lang').onclick = function () { var nl = LANG === 'en' ? 'ru' : 'en'; try { localStorage.setItem('boss-raid:lang', nl); } catch (e) { } var u = new URL(location.href); u.searchParams.set('lang', nl); if (state === 'fight') { u.searchParams.delete('topic'); } location.replace(u.toString()); };
  $('mute').onclick = function () { muted = !muted; try { localStorage.setItem('mg-sound', muted ? 'off' : 'on'); } catch (e) { } setMuteLabel(); if (!muted) SFX.ready(); };

  // ---------------- 3D ----------------
  var canvas = $('gl'), GL = false, renderer, scene, camera, clockStart = performance.now();
  var V1, V2, V3; // переиспользуемые векторы
  var bossObj = null, bossShadow, gloves = [], parts = [], pows = [], flashes = [], crowd = [], cones = [];
  var DPR = Math.min(window.devicePixelRatio || 1, 1.5), lowQ = 0;
  try {
    var test = document.createElement('canvas');
    var tg = window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl') || test.getContext('experimental-webgl')), ok = !!tg;
    var soft = false;
    if (ok) { try { var rn = /firefox/i.test(navigator.userAgent) ? tg.getParameter(tg.RENDERER) : (function () { var di = tg.getExtension('WEBGL_debug_renderer_info'); return di ? tg.getParameter(di.UNMASKED_RENDERER_WEBGL) : ''; })(); soft = /swiftshader|llvmpipe|software|basic render/i.test(rn || ''); } catch (e) { } }
    if (ok) { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !soft && DPR < 1.3, powerPreference: 'high-performance' }); GL = true; if (soft) DPR = .75; } window.__soft = soft;
    tg = null; test = null;
  } catch (e) { GL = false; }

  var gm, OUT, toon;
  if (GL) {
    renderer.setPixelRatio(DPR); renderer.setSize(innerWidth, innerHeight, false);
        scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d1014);
    camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 80); camera.position.set(0, 2.35, 6.6); scene.add(camera);
    V1 = new THREE.Vector3(); V2 = new THREE.Vector3(); V3 = new THREE.Vector3();
    gm = new THREE.DataTexture(new Uint8Array([60, 140, 255]), 3, 1, THREE.LuminanceFormat); gm.minFilter = gm.magFilter = THREE.NearestFilter; gm.needsUpdate = true;
    OUT = new THREE.MeshBasicMaterial({ color: 0x0b0b0d, side: THREE.BackSide });
    toon = function (c, o) { return new THREE.MeshToonMaterial(Object.assign({ color: c, gradientMap: gm }, o || {})); };
    scene.add(new THREE.HemisphereLight(0xbfc8d8, 0x221a14, .55));
    var key = new THREE.DirectionalLight(0xfff1dc, 1.05); key.position.set(2, 9, 6); scene.add(key);
    var rim = new THREE.DirectionalLight(0x7fa6ff, .55); rim.position.set(-4, 5, -8); scene.add(rim);
  }

  function mesh(parent, geo, mat, x, y, z, ow) {
    var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m);
    if (ow !== 0) { geo.computeBoundingSphere(); var o = new THREE.Mesh(geo, OUT); o.scale.setScalar(1 + (ow || .045) / Math.max(.05, geo.boundingSphere.radius)); m.add(o); }
    return m;
  }

  function matTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 1024; var x = c.getContext('2d');
    x.fillStyle = '#e6dcc5'; x.fillRect(0, 0, 1024, 1024);
    for (var i = 0; i < 900; i++) { x.fillStyle = 'rgba(80,60,40,' + (Math.random() * .05) + ')'; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 1024, 4 + Math.random() * 40, 2 + Math.random() * 14, Math.random() * 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(18,20,23,.18)'; x.lineWidth = 3; for (i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 1024); x.stroke(); }
    x.lineWidth = 26; x.strokeStyle = '#d22f27'; x.beginPath(); x.arc(512, 512, 250, 0, 7); x.stroke();
    x.fillStyle = '#d22f27'; x.font = '700 150px Oswald, Arial Narrow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(LANG === 'en' ? 'BOSS' : 'БОСС', 512, 440); x.fillStyle = '#121417'; x.font = '700 110px Oswald, Arial Narrow, sans-serif'; x.fillText(LANG === 'en' ? 'RAID' : 'РЕЙД', 512, 590);
    var t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  function powTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d'); x.translate(128, 128);
    x.beginPath(); for (var i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2, r = i % 2 ? 62 : 118 - (i % 4) * 8; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath();
    x.fillStyle = '#f3c623'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#121417'; x.stroke();
    x.beginPath(); for (i = 0; i < 16; i++) { a = i / 16 * Math.PI * 2; r = i % 2 ? 26 : 56; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fillStyle = '#fff8e6'; x.fill();
    return new THREE.CanvasTexture(c);
  }
  function dotTexture() { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

  function buildRing() {
    var apron = toon(0x1b2433), top = new THREE.MeshToonMaterial({ map: matTexture(), gradientMap: gm });
    var plat = new THREE.Mesh(new THREE.BoxGeometry(11, 1, 11), [apron, apron, top, apron, apron, apron]); plat.position.y = -.5; scene.add(plat);
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(11.04, .14, 11.04), toon(0xd22f27)); stripe.position.y = -.25; scene.add(stripe);
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0x15181d })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1; scene.add(floor);
    var postG = new THREE.CylinderGeometry(.13, .13, 2.3, 10), padG = new THREE.BoxGeometry(.34, .34, .34);
    var corners = [[-5.2, -5.2, 0xd22f27], [5.2, -5.2, 0xe9e2d0], [-5.2, 5.2, 0xe9e2d0], [5.2, 5.2, 0x1f56b3]];
    corners.forEach(function (c) { var p = mesh(scene, postG, toon(0x9aa0a8), c[0], .65, c[1], .03); for (var h = 0; h < 3; h++) mesh(scene, padG, toon(c[2]), c[0] * .985, .55 + h * .5, c[1] * .985, .03); });
    var ropeCol = [0x1f56b3, 0xe9e2d0, 0xd22f27];
    for (var h = 0; h < 3; h++) {
      var g = new THREE.CylinderGeometry(.045, .045, 10.4, 8), m = toon(ropeCol[h]), y = .55 + h * .5;
      [[0, -5.2, 0], [0, 5.2, 0], [-5.2, 0, 1], [5.2, 0, 1]].forEach(function (s) { var r = new THREE.Mesh(g, m); r.rotation.z = Math.PI / 2; if (s[2]) r.rotation.y = Math.PI / 2; r.position.set(s[0], y, s[1]); scene.add(r); });
    }
    // публика: три яруса, инстансы
    var bodyG = new THREE.BoxGeometry(.55, .8, .4), headG = new THREE.SphereGeometry(.2, 8, 6), cm = new THREE.MeshLambertMaterial({ color: 0xffffff });
    var N = 260, bodies = new THREE.InstancedMesh(bodyG, cm, N), heads = new THREE.InstancedMesh(headG, cm, N), dm = new THREE.Object3D(), col = new THREE.Color(), k = 0;
    var shirt = [0x3a3f4a, 0x4a2b2b, 0x2b3a4a, 0x55503f, 0x2e2e33, 0x6b2420, 0x1f3a6b];
    for (var row = 0; row < 4; row++) for (var i = 0; i < 65 && k < N; i++, k++) {
      var side = i % 3, u = (i / 65) * 2 - 1, d = 8.2 + row * 1.25, x, z;
      if (side === 0) { x = u * 13; z = -d; } else if (side === 1) { x = -d; z = u * 8 - 2; } else { x = d; z = u * 8 - 2; }
      var yy = -.6 + row * .55 + Math.random() * .1;
      dm.position.set(x + (Math.random() - .5) * .3, yy, z); dm.rotation.set(0, Math.atan2(-x, -z + 2), 0); dm.scale.set(1, .9 + Math.random() * .25, 1); dm.updateMatrix(); bodies.setMatrixAt(k, dm.matrix);
      col.setHex(shirt[(Math.random() * shirt.length) | 0]).multiplyScalar(.42); bodies.setColorAt(k, col);
      dm.position.y = yy + .62 * dm.scale.y; dm.scale.set(1, 1, 1); dm.updateMatrix(); heads.setMatrixAt(k, dm.matrix); col.setHex(0x8a6a55).multiplyScalar(.3 + Math.random() * .2); heads.setColorAt(k, col);
    }
    scene.add(bodies, heads); crowd.push(bodies, heads);
    // вспышки фотоаппаратов
    var fm = new THREE.SpriteMaterial({ map: dotTexture(), color: 0xffffff, transparent: true, depthWrite: false });
    for (i = 0; i < 10; i++) { var s = new THREE.Sprite(fm.clone()); s.visible = false; s.scale.setScalar(.7); scene.add(s); flashes.push({ s: s, t: 0 }); crowd.push(s); }
    // конусы света прожекторов
    var coneM = new THREE.MeshBasicMaterial({ color: 0xfff2d0, transparent: true, opacity: .028, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    [-2.2, 2.2].forEach(function (x) { var c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 12, 24, 1, true), coneM); c.position.set(x, 5.8, -1); scene.add(c); cones.push(c); });
    // тень-клякса под боссом
    bossShadow = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .35, depthWrite: false }));
    bossShadow.rotation.x = -Math.PI / 2; bossShadow.position.y = .01; scene.add(bossShadow);
    // частицы и вспышки удара
    var pg = new THREE.PlaneGeometry(1, 1);
    for (i = 0; i < 90; i++) { var pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide })); pm.visible = false; scene.add(pm); parts.push({ m: pm, v: new THREE.Vector3(), life: 0, max: 1 }); }
    var pt = powTexture();
    for (i = 0; i < 3; i++) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pt, transparent: true, depthWrite: false, depthTest: false })); sp.visible = false; sp.renderOrder = 5; scene.add(sp); pows.push({ s: sp, t: 0, size: 1 }); }
  }

  function buildGloves() {
    var idx = gloveIndex(store.get('lifeStars', 0)), c = GLOVE_COL[idx];
    gloves.forEach(function (g) { camera.remove(g.g); }); gloves = [];
    [-1, 1].forEach(function (s) {
      var g = new THREE.Group(), main = toon(c[0]), cuff = toon(c[1]);
      var fist = mesh(g, new THREE.SphereGeometry(.26, 20, 14), main, 0, 0, 0, .025); fist.scale.set(1, .92, 1.18);
      mesh(g, new THREE.SphereGeometry(.1, 12, 10), main, -s * .23, -.02, -.06, .02);
      var cf = mesh(g, new THREE.CylinderGeometry(.17, .19, .3, 16), cuff, 0, -.07, .32, .02); cf.rotation.x = Math.PI / 2;
      var rest = new THREE.Vector3(s * .78, -.74, -1.7); g.position.copy(rest); g.rotation.set(.35, -s * .25, s * .2); camera.add(g);
      gloves.push({ g: g, rest: rest, to: new THREE.Vector3(), t: 0, dur: 0, hold: 0, s: s, rot: g.rotation.clone() });
    });
  }

  // ---- боссы (тун-шейдинг + обводка) ----
  var BUILD = [
    function (g) { var body = mesh(g, new THREE.SphereGeometry(1.6, 28, 20), toon(0x4caf50), 0, 1.35, 0, .06); body.scale.set(1, .82, 1);
      mesh(g, new THREE.SphereGeometry(.62, 16, 12), toon(0x8fe08f), .35, 1.05, .95, 0);
      eyes(g, 1.85, 1.3, .5, .24); mouth(g, 1.25, 1.48, .9);
      var crown = new THREE.Group(); crown.position.y = 2.78; g.add(crown);
      mesh(crown, new THREE.CylinderGeometry(.6, .72, .4, 8, 1, true), toon(0xe8b21c, { side: THREE.DoubleSide }), 0, 0, 0, .03);
      for (var i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2; mesh(crown, new THREE.ConeGeometry(.13, .38, 6), toon(0xe8b21c), Math.sin(a) * .64, .36, Math.cos(a) * .64, .02); }
      g.userData = { cy: 1.5, h: 3.2, anim: function (t, k) { var s = Math.sin(t * 3 * k) * .06; body.scale.set(1 + s, .82 - s, 1 + s); crown.rotation.y = t * .6; crown.position.y = 2.78 - s * 2; } }; },
    function (g) { var m = toon(0x7b8a78); var torso = mesh(g, new THREE.BoxGeometry(1.9, 2, 1.15), m, 0, 2.25, 0);
      var head = mesh(g, new THREE.BoxGeometry(1.2, 1.1, 1.15), toon(0x8d9c88), 0, 3.85, 0);
      eyes(g, 3.95, .6, .3, .13, 0xf3c623);
      var armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-1.35, 3, 0); armR.position.set(1.35, 3, 0); g.add(armL, armR);
      mesh(armL, new THREE.BoxGeometry(.6, 1.9, .6), m, 0, -.9, 0); mesh(armR, new THREE.BoxGeometry(.6, 1.9, .6), m, 0, -.9, 0);
      mesh(armL, new THREE.BoxGeometry(.8, .7, .8), toon(0x5f6d5c), 0, -2, 0); mesh(armR, new THREE.BoxGeometry(.8, .7, .8), toon(0x5f6d5c), 0, -2, 0);
      mesh(g, new THREE.BoxGeometry(.65, 1.25, .65), m, -.5, .62, 0); mesh(g, new THREE.BoxGeometry(.65, 1.25, .65), m, .5, .62, 0);
      for (var i = 0; i < 4; i++) mesh(g, new THREE.BoxGeometry(.22, .22, .05), toon(0x4b5648), -.5 + i * .33, 2.5 - (i % 2) * .5, .6, 0);
      g.userData = { cy: 2.4, h: 4.5, guard: [armL, armR], anim: function (t, k) { armL.rotation.x = Math.sin(t * 2 * k) * .35; armR.rotation.x = -Math.sin(t * 2 * k) * .35; head.rotation.y = Math.sin(t * .8) * .3; } }; },
    function (g) { var m = toon(0xb5562b); var body = mesh(g, new THREE.SphereGeometry(1.1, 22, 16), m, 0, 2.3, 0); body.scale.set(1, .9, 1.5);
      mesh(g, new THREE.SphereGeometry(.75, 16, 12), toon(0xe7b36a), 0, 2.15, .75, 0).scale.set(1, 1.1, .6);
      var neck = mesh(g, new THREE.CylinderGeometry(.35, .5, 1.5, 12), m, 0, 3.3, .7); neck.rotation.x = .55;
      var head = mesh(g, new THREE.BoxGeometry(.95, .75, 1.3), m, 0, 4.05, 1.25); eyes(g, 4.2, 1.92, .28, .12);
      for (var s = -1; s <= 1; s += 2) mesh(g, new THREE.ConeGeometry(.12, .6, 6), toon(0xf2ede0), s * .3, 4.55, 1.05, .02).rotation.x = -.5;
      var wings = []; for (s = -1; s <= 1; s += 2) { var w = new THREE.Group(); w.position.set(s * .8, 2.8, -.2); g.add(w);
        var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * 3, 1.3); sh.lineTo(s * 2.6, -.4); sh.lineTo(s * 1.7, -.2); sh.lineTo(s * 1.2, -.95); sh.lineTo(0, -.3);
        mesh(w, new THREE.ShapeGeometry(sh), toon(0xe09a3c, { side: THREE.DoubleSide }), 0, 0, 0, 0); wings.push([w, s]); }
      var tail = mesh(g, new THREE.ConeGeometry(.4, 2.2, 10), m, 0, 1.6, -1.9); tail.rotation.x = -1.9;
      g.userData = { cy: 2.6, h: 4.7, anim: function (t, k) { wings.forEach(function (ws) { ws[0].rotation.z = ws[1] * Math.sin(t * 5 * k) * .45; }); head.rotation.x = Math.sin(t * 1.5) * .15; g.position.y = .35 + Math.sin(t * 2) * .25; } }; },
    function (g) { var m = toon(0x5b6270); mesh(g, new THREE.BoxGeometry(2.2, 2.2, 1.3), m, 0, 2.5, 0);
      mesh(g, new THREE.BoxGeometry(1.5, .28, 1.36), toon(0xd22f27), 0, 2.95, 0, 0);
      var head = mesh(g, new THREE.BoxGeometry(1.1, .9, 1), m, 0, 4.15, 0);
      var visor = mesh(head, new THREE.BoxGeometry(.9, .26, .06), new THREE.MeshBasicMaterial({ color: 0xff6a14 }), 0, .05, .52, 0);
      mesh(g, new THREE.CylinderGeometry(.04, .04, .8), m, 0, 4.95, 0, 0); var tip = mesh(g, new THREE.SphereGeometry(.13, 10, 8), toon(0xf3c623), 0, 5.4, 0, .02);
      mesh(g, new THREE.SphereGeometry(.55, 16, 12), m, -1.45, 3.3, 0); mesh(g, new THREE.SphereGeometry(.55, 16, 12), m, 1.45, 3.3, 0);
      var armL = new THREE.Group(), armR = new THREE.Group(); armL.position.set(-1.45, 3.2, 0); armR.position.set(1.45, 3.2, 0); g.add(armL, armR);
      mesh(armL, new THREE.BoxGeometry(.5, 1.8, .5), m, 0, -1, 0); mesh(armR, new THREE.BoxGeometry(.5, 1.8, .5), m, 0, -1, 0);
      mesh(armR, new THREE.CylinderGeometry(.27, .27, .6, 12), toon(0xf3c623), 0, -2, 0); mesh(armL, new THREE.BoxGeometry(.6, .5, .6), toon(0x3d424d), 0, -2, 0);
      mesh(g, new THREE.BoxGeometry(.7, 1.3, .7), m, -.6, .7, 0); mesh(g, new THREE.BoxGeometry(.7, 1.3, .7), m, .6, .7, 0);
      g.userData = { cy: 2.7, h: 5.4, anim: function (t, k) { armL.rotation.x = Math.sin(t * 1.6 * k) * .3; armR.rotation.x = -.6 + Math.sin(t * 1.6 * k + 1) * .3; visor.scale.x = (Math.sin(t * 23) > .93) ? 1.3 : 1; head.rotation.y = Math.sin(t) * .25; tip.position.y = 5.4 + Math.sin(t * 4) * .05; } }; },
    function (g) { var m = toon(0x2c2734); var body = mesh(g, new THREE.ConeGeometry(1.5, 3.4, 8), m, 0, 2, 0); body.rotation.x = Math.PI;
      var chest = mesh(g, new THREE.OctahedronGeometry(.42), toon(0xd22f27), 0, 3, .95, .03);
      mesh(g, new THREE.SphereGeometry(.8, 22, 16), toon(0x3a3444), 0, 4.3, 0); eyes(g, 4.42, .7, .3, .13, 0xf3c623);
      for (var s = -1; s <= 1; s += 2) { var hn = mesh(g, new THREE.ConeGeometry(.2, 1.2, 10), toon(0xf2ede0), s * .55, 5, 0, .02); hn.rotation.z = -s * .6; }
      var crown = mesh(g, new THREE.TorusGeometry(1.05, .07, 8, 40), toon(0xe8b21c), 0, 5.35, 0, 0); crown.rotation.x = Math.PI / 2;
      var orbs = []; for (var i = 0; i < 5; i++) orbs.push(mesh(g, new THREE.IcosahedronGeometry(.28), toon(0xe8b21c), 0, 0, 0, .03));
      g.userData = { cy: 2.9, h: 5.6, anim: function (t, k) { orbs.forEach(function (o, i) { var a = t * 1.1 * k + i / 5 * Math.PI * 2; o.position.set(Math.cos(a) * 2.3, 2.6 + Math.sin(t * 2 + i) * .4, Math.sin(a) * 2.3); o.rotation.x = t * 2; }); chest.rotation.y = t * 2; g.position.y = .45 + Math.sin(t * 1.5) * .22; crown.rotation.z = t; } }; }
  ];
  function eyes(g, y, z, sep, size, col) { var w = toon(0xf7f3e8), p = new THREE.MeshBasicMaterial({ color: col || 0x121417 });
    [-1, 1].forEach(function (s) { var e = mesh(g, new THREE.SphereGeometry(size, 12, 10), w, s * sep, y, z, .02); mesh(e, new THREE.SphereGeometry(size * .5, 10, 8), p, 0, 0, size * .65, 0); }); }
  function mouth(g, y, z, w) { var m = mesh(g, new THREE.TorusGeometry(w * .35, .06, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: 0x121417 }), 0, y, z, 0); m.rotation.z = Math.PI; }

  function spawnBossModel(i) {
    if (!GL) return;
    if (bossObj) scene.remove(bossObj);
    var g = new THREE.Group(); BUILD[i](g); g.position.set(0, 0, -.4); scene.add(g); bossObj = g;
    g.userData.base = g.position.y; g.userData.spawn = 0; g.userData.hit = 0; g.userData.lunge = 0; g.userData.block = 0; g.userData.ko = 0;
  }

  // ---------------- HUD ----------------
  function frHTML(s) { return String(s).replace(/\{(\d+)\/(\d+)\}/g, '<span class="fr"><i>$1</i><i>$2</i></span>'); }
  function ansHTML(s) { var m = String(s).match(/^(-?\d+)\/(\d+)$/); return m ? '<span class="fr"><i>' + m[1].replace('-', '−') + '</i><i>' + m[2] + '</i></span>' : String(s).replace('-', '−'); }
  function segs(el, n, on) { if (el.children.length !== n) { el.innerHTML = ''; for (var i = 0; i < n; i++) el.appendChild(document.createElement('i')); } for (i = 0; i < n; i++) el.children[i].className = i < on ? 'on' : ''; }
  function flashSeg(el, from, to) { for (var i = to; i < from; i++) if (el.children[i]) el.children[i].className = 'hit'; }

  function buildMenu() {
    var tl = $('topics'); tl.innerHTML = '';
    TOPICS.forEach(function (t) { var b = document.createElement('button'); b.textContent = S.topics[t]; b.className = ST.topic === t ? 'on' : ''; b.onclick = function () { ST.topic = t; store.set('topic', t); buildMenu(); }; tl.appendChild(b); });
    var lv = $('levels'); lv.innerHTML = '';
    S.levels.forEach(function (n, i) { var b = document.createElement('button'); b.textContent = n; b.className = ST.level === i ? 'on' : ''; b.onclick = function () { ST.level = i; store.set('level', i); buildMenu(); }; lv.appendChild(b); });
    var best = store.get('best:' + ST.topic + ':' + ST.level, 0);
    $('best').innerHTML = best ? S.best + ': <b>' + best + '</b>' : S.noBest;
    var life = store.get('lifeStars', 0), gi = gloveIndex(life);
    $('gloves').innerHTML = S.glovesL + ': <b>' + S.gloves[gi] + '</b>' + (gi < 3 ? ', ' + S.toNext + (GLOVE_AT[gi + 1] - life) + '★' : ', ' + S.allG);
    var ld = $('ladder'), st = store.get('stars:' + ST.topic + ':' + ST.level, []); ld.innerHTML = '<div class="lbl">' + S.ladder + '</div>';
    S.bosses.forEach(function (n, i) { var d = document.createElement('div'); d.style.borderTopColor = BOSS[i].col; var s = st[i] || 0; d.innerHTML = '<b>' + (i + 1) + '</b>' + n + '<br><i>' + '★'.repeat(s) + '<span style="opacity:.3">' + '★'.repeat(3 - s) + '</span></i>'; ld.appendChild(d); });
  }
  function gloveIndex(life) { var i = 0; while (i < 3 && life >= GLOVE_AT[i + 1]) i++; return i; }

  // ---------------- планировщик в игровом времени (пауза его останавливает) ----------------
  var jobs = [], gameT = 0;
  function later(sec, fn) { jobs.push({ at: gameT + sec, fn: fn }); }
  function runJobs() { for (var i = 0; i < jobs.length; i++) { if (jobs[i].at <= gameT) { var f = jobs[i].fn; jobs.splice(i, 1); i--; f(); } } }

  // ---------------- состояние боя ----------------
  var state = 'load', paused = false, run = null, prob = null, locked = true, freeze = 0, shake = 0, padEls = [], padAng = 0, fpsAcc = 0, fpsN = 0, fpsT = 0;
  var bossFlat = null;

  function show(id, on) { $(id).classList.toggle('hidden', !on); }
  function toTitle() {
    state = 'title'; paused = false; jobs.length = 0; show('hud', false); show('pause', false); show('end', false); show('title', true); clearFx(); clearPads();
    buildMenu(); spawnBossModel(0); if (bossObj) bossObj.userData.spawn = 1; $('pausebtn').classList.add('hidden'); $('lang').classList.remove('hidden');
  }
  function startRun() {
    if (AC === null && !muted) ac();
    run = { bi: 0, me: 5, combo: 0, meter: 0, armed: false, correct: 0, total: 0, miss: 0, stars: [], xp: 0, t0: gameT };
    show('title', false); show('end', false); show('hud', true); $('pausebtn').classList.remove('hidden'); $('lang').classList.add('hidden');
    state = 'fight'; nextBoss(true);
  }
  function nextBoss(first) {
    var i = run.bi; run.hp = BOSS[i].hp; run.miss = 0; locked = true; clearPads();
    $('bname').textContent = S.bosses[i]; $('rnd').innerHTML = '<small>' + S.round + '</small>' + (i + 1);
    segs($('bosshp'), BOSS[i].hp, run.hp); segs($('mehp'), 5, run.me); updMeter();
    $('q').textContent = ''; $('prompt').textContent = ''; $('ex').classList.add('hidden');
    spawnBossModel(i); if (!GL) flatBoss(S.bosses[i]);
    vsSplash(i); SFX.bell();
    later(1.75, function () { clearFx(); newProblem(); });
  }
  function vsSplash(i) {
    var fx = $('fx'); fx.innerHTML = '<div class="vs"><div class="l"><small>' + S.round + ' ' + (i + 1) + '</small><b>' + S.you + '</b></div><div class="r"><small>' + S.topics[ST.topic] + '</small><b>' + S.bosses[i] + '</b></div><div class="mid">VS</div></div>';
  }
  function clearFx() { $('fx').innerHTML = ''; }
  function bigWord(w, small) { $('fx').innerHTML = '<div class="big-word">' + w + (small ? '<small>' + small + '</small>' : '') + '</div>'; }

  function newProblem() {
    if (state !== 'fight') return;
    // сложность растёт внутри боя: первый соперник иногда даёт разминку уровнем ниже, последние двое иногда уровнем выше
    var L = ST.level, r = Math.random(), lvl = L;
    if (run.bi === 0 && L > 0 && r < .4) lvl = L - 1;
    else if (run.bi >= 3 && L < 2 && r < (run.bi === 4 ? .35 : .2)) lvl = L + 1;
    if (run.armed) lvl = Math.min(2, L + 1);
    prob = BRMath.make(ST.topic, lvl, { lang: LANG });
    $('prompt').textContent = prob.prompt + (run.armed ? ' · ' + S.super : '');
    var qEl = $('q'); qEl.innerHTML = frHTML(prob.q); qEl.className = 'q' + (prob.q.length > 26 ? ' long' : '');
    $('ex').classList.add('hidden'); $('ans').value = '';
    clearPads();
    prob.choices.forEach(function (c, i) {
      var b = document.createElement('button'); b.className = 'pad' + (String(c).length > 4 ? ' small' : ''); b.innerHTML = ansHTML(c) + '<span class="k">' + (i + 1) + '</span>';
      b.setAttribute('aria-label', String(c)); b.onpointerdown = function (e) { e.preventDefault(); answer(i); }; $('pads').appendChild(b); padEls.push(b);
    });
    placePads(0);
    locked = false;
  }
  function clearPads() { padEls.forEach(function (p) { p.remove(); }); padEls = []; }

  var bossScr = { x: 0, y: 0 };
  function bossScreen() {
    if (GL && bossObj) { V1.set(0, bossObj.userData.cy, 0); bossObj.localToWorld(V1); V1.project(camera); bossScr.x = (V1.x * .5 + .5) * innerWidth; bossScr.y = (-V1.y * .5 + .5) * innerHeight; }
    else { bossScr.x = innerWidth / 2; bossScr.y = innerHeight * .56; }
  }
  var ANG = [-Math.PI / 2, Math.PI, 0, Math.PI / 2];
  function placePads(t) {
    if (!padEls.length) return;
    bossScreen();
    var bd = $('board').getBoundingClientRect(), top = bd.bottom + 8, bot = innerHeight - Math.max(110, innerHeight * .16);
    var pr = padEls[0].offsetWidth / 2 || 40, ry = Math.max(pr * 1.15, Math.min((bot - top) / 2 - pr, innerHeight * .2)), rx = Math.max(pr * 2.3, Math.min(innerWidth * .2, ry * 1.6));
    var cy = Math.max(top + pr + ry, Math.min(bot - pr - ry, bossScr.y)), cx = Math.max(rx + pr + 8, Math.min(innerWidth - rx - pr - 8, bossScr.x));
    for (var i = 0; i < padEls.length; i++) {
      var a = ANG[i] + padAng, bob = Math.sin(t * 2.2 + i * 1.7) * 4;
      var x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry + bob;
      padEls[i].style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + (padEls[i]._pop ? ' scale(' + padEls[i]._pop.toFixed(3) + ')' : '');
      padEls[i]._x = x; padEls[i]._y = y;
    }
  }

  function answer(i, typed) {
    if (locked || paused || state !== 'fight' || !prob) return;
    var val = typed != null ? typed : prob.choices[i];
    if (typed != null) { i = -1; for (var k = 0; k < prob.choices.length; k++) if (BRMath.same(prob.choices[k], typed)) i = k; }
    locked = true; run.total++;
    var ok = BRMath.same(val, prob.ans);
    var pad = i >= 0 ? padEls[i] : null;
    var px = pad ? pad._x : innerWidth / 2, py = pad ? pad._y : innerHeight / 2;
    if (ok) {
      run.correct++; run.combo++;
      var sup = run.armed, dmg = sup ? 4 : run.combo >= 3 ? 2 : 1;
      if (sup) { run.armed = false; run.meter = 0; } else if (run.meter < 3) { run.meter++; if (run.meter === 3) SFX.ready(); }
      if (pad) { pad.classList.add('good'); pad._pop = 1.25; }
      punch(px, py, sup, function () { landHit(dmg, sup, px, py); });
    } else {
      run.combo = 0; run.miss++; if (run.armed) { run.armed = false; run.meter = 0; } else run.meter = Math.max(0, run.meter - 1);
      if (pad) pad.classList.add('bad');
      padEls.forEach(function (p, j) { if (BRMath.same(prob.choices[j], prob.ans)) p.classList.add('reveal'); });
      punch(px, py, false, function () { blocked(px, py); });
    }
    updMeter(); comboUI();
  }

  function landHit(dmg, sup, px, py) {
    var before = run.hp; run.hp = Math.max(0, run.hp - dmg);
    run.xp += 10 * dmg * (run.combo >= 8 ? 3 : run.combo >= 5 ? 2 : 1);
    flashSeg($('bosshp'), before, run.hp); later(.12, function () { segs($('bosshp'), BOSS[run.bi].hp, run.hp); });
    freeze = sup ? .22 : .09; shake = sup ? .55 : .22; SFX.punch(sup);
    dmgText(px, py - 30, '−' + dmg, sup || dmg > 1);
    if (GL && bossObj) { bossObj.userData.hit = sup ? .55 : .35; hitFx(px, py, sup); }
    else if (bossFlat) { bossFlat.classList.remove('flat-hit'); void bossFlat.offsetWidth; bossFlat.classList.add('flat-hit'); }
    padEls.forEach(function (p) { if (!p.classList.contains('good')) p.classList.add('out'); });
    if (run.hp <= 0) return knockout();
    later(sup ? .85 : .6, newProblem);
  }
  function blocked(px, py) {
    SFX.block(); if (GL && bossObj) bossObj.userData.block = .9;
    var b = $('board'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    var ex = $('ex'); ex.innerHTML = S.block + '. ' + S.answer + ': ' + ansHTML(prob.ans) + '. ' + frHTML(prob.explain).replace(/(^|[\s(])(\d+)\/(\d+)(?=$|[\s,.)])/g, '$1<span class="fr"><i>$2</i><i>$3</i></span>'); ex.classList.remove('hidden');
    dmgText(px, py - 30, S.block, false);
    later(1.5, function () {
      if (GL && bossObj) bossObj.userData.lunge = .5;
      later(.22, function () {
        SFX.hurt(); shake = .45; var v = $('vign'); v.style.opacity = 1; later(.3, function () { v.style.opacity = 0; });
        gloves.forEach(function (g) { g.t = 0; g.dur = .5; g.to.set(g.rest.x * 1.3, g.rest.y - .45, g.rest.z + .1); g.hold = 0; });
        var before = run.me; run.me--; flashSeg($('mehp'), before, run.me); later(.15, function () { segs($('mehp'), 5, run.me); });
        if (run.me <= 0) return knockdown();
        later(1.6, newProblem);
      });
    });
  }
  function knockdown() {
    bigWord(S.knock, '1');
    later(.7, function () { bigWord(S.knock, '1 . 2'); });
    later(1.4, function () { bigWord(S.knock, '1 . 2 . 3'); });
    later(2.1, function () { bigWord(S.getUp); run.me = 3; segs($('mehp'), 5, run.me); SFX.bell(); });
    later(3.1, function () { clearFx(); newProblem(); });
  }
  function knockout() {
    var i = run.bi, s = run.miss === 0 ? 3 : run.miss <= 2 ? 2 : 1; run.stars[i] = s; run.xp += s * 20;
    freeze = .3; shake = .7; SFX.cheer(); SFX.bell();
    if (GL && bossObj) bossObj.userData.ko = .001;
    later(.45, function () { bigWord(S.ko + '!', '★'.repeat(s) + '<span style="opacity:.35">' + '★'.repeat(3 - s) + '</span>'); });
    later(2.5, function () {
      clearFx(); run.me = Math.min(5, run.me + 1);
      if (run.bi === BOSS.length - 1) return finish(true);
      run.bi++; nextBoss(false);
    });
  }
  function finish(won) {
    state = 'end'; clearPads(); show('hud', false); $('pausebtn').classList.add('hidden'); $('lang').classList.remove('hidden');
    var stars = run.stars.reduce(function (a, b) { return a + (b || 0); }, 0), maxS = BOSS.length * 3;
    var key = ST.topic + ':' + ST.level, best = store.get('best:' + key, 0), nb = run.xp > best; if (nb) store.set('best:' + key, run.xp);
    var bs = store.get('stars:' + key, []); run.stars.forEach(function (s, i) { if ((s || 0) > (bs[i] || 0)) bs[i] = s; }); store.set('stars:' + key, bs);
    var life0 = store.get('lifeStars', 0), life = life0 + stars; store.set('lifeStars', life);
    var g0 = gloveIndex(life0), g1 = gloveIndex(life);
    var sec = Math.round(gameT - run.t0);
    $('etop').textContent = S.winTop; $('etopic').textContent = S.topics[ST.topic] + ' · ' + S.levels[ST.level];
    $('etitle').textContent = S.win;
    $('estars').innerHTML = stars + '<i> / ' + maxS + '</i> ★';
    $('erows').innerHTML = '<span>' + S.rC + '</span><b>' + run.correct + ' / ' + run.total + '</b><span>' + S.rX + '</span><b>' + run.xp + (nb ? ' · ' + S.newBest : '') + '</b><span>' + S.rT + '</span><b>' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + '</b>' +
      S.bosses.map(function (n, i) { var k = run.stars[i] || 0; return '<span>' + n + '</span><b class="bst">' + '★'.repeat(k) + '<i>' + '★'.repeat(3 - k) + '</i></b>'; }).join('');
    $('eunlock').innerHTML = g1 > g0 ? '<div class="unlock">' + S.unlock + S.gloves[g1] + '</div>' : '';
    if (g1 > g0 && GL) buildGloves();
    show('end', true);
    var starsOut = Math.max(1, Math.round(stars / maxS * 3));
    try { window.parent && window.parent.postMessage({ type: 'rts-game-result', game: 'boss-raid', topic: ST.topic, level: LV[ST.level], correct: run.correct, total: run.total, stars: starsOut }, '*'); } catch (e) { }
    try { window.__rtsComplete && window.__rtsComplete({ score: run.xp }); } catch (e) { }
  }

  function updMeter() {
    var m = $('meter').children; for (var i = 0; i < 3; i++) m[i].className = i < run.meter ? 'on' : '';
    var b = $('superbtn'); b.className = run.armed ? 'armed' : run.meter >= 3 ? 'ready' : '';
  }
  function comboUI() {
    var c = $('combo'); if (run.combo >= 2) { $('cnum').textContent = run.combo; c.querySelector('span').textContent = S.hits(run.combo); c.className = 'combo on'; void c.offsetWidth; c.className = 'combo on pop'; } else c.className = 'combo';
  }
  $('superbtn').onclick = function () {
    if (state !== 'fight' || paused || run.meter < 3 || run.armed) return;
    run.armed = true; updMeter(); SFX.ready();
    if (!locked && prob) { locked = true; newProblem(); }
    $('prompt').textContent = S.armed;
  };

  function dmgText(x, y, t, big) { var d = document.createElement('div'); d.className = 'dmg' + (big ? ' big' : ''); d.textContent = t; d.style.left = x + 'px'; d.style.top = y + 'px'; $('hud').appendChild(d); setTimeout(function () { d.remove(); }, 950); }

  // ---------------- удары и эффекты ----------------
  var punchSide = 0;
  function punch(px, py, sup, onContact) {
    if (!GL) { SFX.whoosh(); later(.08, onContact); return; }
    SFX.whoosh();
    var nx = px / innerWidth * 2 - 1, ny = -(py / innerHeight * 2 - 1), d = 3.4, th = Math.tan(camera.fov * Math.PI / 360);
    var list = sup ? gloves : [gloves[punchSide = 1 - punchSide]];
    list.forEach(function (g) { g.to.set(nx * th * camera.aspect * d + (sup ? g.s * .25 : 0), ny * th * d, -d); g.t = 0; g.dur = sup ? .32 : .26; g.hold = sup ? .1 : .05; });
    later(sup ? .12 : .085, onContact);
  }
  function hitFx(px, py, sup) {
    var nx = px / innerWidth * 2 - 1, ny = -(py / innerHeight * 2 - 1);
    V2.set(nx, ny, .5).unproject(camera).sub(camera.position).normalize();
    var dist = camera.position.distanceTo(bossObj.position) - .6; V3.copy(camera.position).addScaledVector(V2, dist);
    var p = pows[0]; for (var i = 0; i < pows.length; i++) if (pows[i].t <= 0) { p = pows[i]; break; }
    p.s.position.copy(V3); p.t = .32; p.size = sup ? 2.4 : 1.4; p.s.visible = true; p.s.material.rotation = Math.random() * .6 - .3;
    burst(V3, sup ? 26 : 14, sup);
  }
  function burst(at, n, sup) {
    var cols = [0xf3c623, 0xfff8e6, 0xffffff, 0xd22f27];
    for (var i = 0, k = 0; i < parts.length && k < n; i++) { var p = parts[i]; if (p.life > 0) continue; k++;
      p.m.position.copy(at); p.v.set((Math.random() - .5) * 7, Math.random() * 5 + 1, (Math.random() - .2) * 4); if (sup) p.v.multiplyScalar(1.5);
      p.life = p.max = .5 + Math.random() * .4; p.m.material.color.setHex(cols[k % cols.length]); p.m.scale.setScalar(.06 + Math.random() * .1); p.m.visible = true; }
  }
  function flatBoss(name) {
    if (!bossFlat) { bossFlat = document.createElement('div'); bossFlat.className = 'big-word'; bossFlat.style.cssText = 'position:fixed;left:50%;top:56%;transform:translate(-50%,-50%);z-index:5;color:#d22f27;pointer-events:none;font-size:clamp(40px,9vh,90px)'; document.body.appendChild(bossFlat);
      var st = document.createElement('style'); st.textContent = '.flat-hit{animation:bshake .3s!important}'; document.head.appendChild(st); }
    bossFlat.textContent = name;
  }

  // ---------------- ввод ----------------
  $('hitbtn').onclick = function () { var v = $('ans').value.trim(); if (v) answer(-1, v); };
  $('ans').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('hitbtn').onclick(); } e.stopPropagation(); if (/^(Escape|p|P|з|З)$/.test(e.key)) { e.preventDefault(); setPause(!paused); } });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') { if (state === 'fight') setPause(!paused); return; }
    if (state === 'fight' && !paused && /^[1-4]$/.test(e.key)) answer(+e.key - 1);
    if (state === 'fight' && !paused && (e.key === 's' || e.key === 'S' || e.key === 'ы')) $('superbtn').onclick();
    if (state === 'title' && e.key === 'Enter' && document.activeElement === document.body) startRun();
  });
  function setPause(on) { if (state !== 'fight') return; paused = on; show('pause', on); if (on && document.activeElement === $('ans')) $('ans').blur(); }
  $('pausebtn').onclick = function () { setPause(!paused); };
  $('resume').onclick = function () { setPause(false); };
  $('tomenu').onclick = toTitle; $('endmenu').onclick = toTitle;
  $('go').onclick = startRun; $('again').onclick = startRun;
  document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'fight' && !paused) setPause(true); });
  addEventListener('resize', function () { if (!GL) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });

  // ---------------- цикл ----------------
  var last = performance.now(), camX = 0;
  function setLowQ(level) {
    if (!GL || lowQ >= level || level > 3) return; lowQ = level;
    if (level === 1) { cones.forEach(function (c) { c.visible = false; }); flashes.forEach(function (f) { f.s.visible = false; }); renderer.setPixelRatio(Math.min(1, DPR)); }
    if (level === 2) { crowd.forEach(function (c) { c.visible = false; }); renderer.setPixelRatio(Math.min(.75, DPR)); }
    if (level === 3) { OUT.visible = false; renderer.setPixelRatio(.6); }
    renderer.setSize(innerWidth, innerHeight, false);
  }
  function loop(now) {
    requestAnimationFrame(loop);
    var real = Math.min(.25, Math.max(0, (now - last) / 1000)), rdt = Math.min(.05, real); last = now;
    if (paused) { if (GL) renderer.render(scene, camera); return; }
    gameT += real; runJobs();
    var dt = rdt; if (freeze > 0) { freeze -= rdt; dt = 0; }
    var t = (now - clockStart) / 1000;
    // авто-качество: средний FPS за 3 с
    fpsAcc += real; fpsN++; if (fpsAcc >= 3) { var fps = fpsN / fpsAcc; if (state === 'fight' || state === 'title') { if (fps < 40) setLowQ(lowQ + 1); } fpsAcc = 0; fpsN = 0; }
    if (state === 'fight' && run) { var o = BOSS[run.bi].orbit * (run.hp <= BOSS[run.bi].hp / 2 ? 1.5 : 1); padAng += o * dt; }
    else padAng = 0;
    padEls.forEach(function (p) { if (p._pop) { p._pop += (1 - p._pop) * Math.min(1, rdt * 10); if (Math.abs(p._pop - 1) < .01) p._pop = 0; } });
    if (GL) {
      if (bossObj) {
        var u = bossObj.userData, rage = state === 'fight' && run && run.hp <= BOSS[run.bi].hp / 2 ? 1.6 : 1;
        if (u.spawn < 1) u.spawn = Math.min(1, u.spawn + dt * 1.6);
        var sc = u.spawn < 1 ? u.spawn * (1 + Math.sin(u.spawn * Math.PI) * .35) : 1;
        if (u.anim && dt > 0) u.anim(t, rage);
        var sx = 1, sy = 1, z = -.4, ry = Math.sin(t * .7) * .2, rx = 0;
        if (u.hit > 0) { u.hit -= dt; var h = u.hit / .4; sx = 1 + Math.sin(h * Math.PI) * .18; sy = 1 - Math.sin(h * Math.PI) * .14; z = -.4 - Math.sin(h * Math.PI) * .7; rx = -Math.sin(h * Math.PI) * .15; }
        if (u.block > 0) { u.block -= dt; ry = Math.sin(t * 30) * .05; z = -.4 - .25; }
        if (u.lunge > 0) { u.lunge -= dt; var l = Math.sin((1 - u.lunge / .5) * Math.PI); z = -.4 + l * 2.2; sx = 1 + l * .08; }
        if (u.ko > 0) { u.ko = Math.min(1.4, u.ko + dt); rx = -Math.min(1.45, u.ko * u.ko * 1.4); z = -.4 - u.ko * 1.2; }
        bossObj.scale.set(sc * sx, sc * sy, sc * sx); bossObj.position.z = z; bossObj.rotation.set(rx, ry, 0);
        bossShadow.position.set(bossObj.position.x, .01, z); bossShadow.scale.setScalar(sc * (1 + (bossObj.position.y > 0 ? -bossObj.position.y * .15 : 0)));
      }
      for (var i = 0; i < gloves.length; i++) { var g = gloves[i];
        if (g.dur > 0) { g.t += rdt; var k = g.t / g.dur, out = .35;
          var f = k < out ? 1 - Math.pow(1 - k / out, 3) : k < out + g.hold / g.dur ? 1 : Math.max(0, 1 - (k - out - g.hold / g.dur) / (1 - out - g.hold / g.dur));
          g.g.position.lerpVectors(g.rest, g.to, f); if (k >= 1) { g.dur = 0; g.g.position.copy(g.rest); } }
        else { g.g.position.set(g.rest.x, g.rest.y + Math.sin(t * 2.4 + g.s) * .025, g.rest.z); } }
      for (i = 0; i < parts.length; i++) { var p = parts[i]; if (p.life <= 0) continue; p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; }
        p.v.y -= 12 * dt; p.m.position.addScaledVector(p.v, dt); p.m.quaternion.copy(camera.quaternion); p.m.material.opacity = Math.min(1, p.life / p.max * 2); }
      for (i = 0; i < pows.length; i++) { var w = pows[i]; if (w.t <= 0) continue; w.t -= rdt; var e = 1 - w.t / .32; w.s.scale.setScalar(w.size * (.5 + e * .7)); w.s.material.opacity = Math.min(1, w.t / .12); if (w.t <= 0) w.s.visible = false; }
      if (!lowQ) for (i = 0; i < flashes.length; i++) { var fl = flashes[i]; if (fl.t > 0) { fl.t -= rdt; fl.s.material.opacity = Math.max(0, fl.t / .12); if (fl.t <= 0) fl.s.visible = false; }
        else if (Math.random() < (state === 'end' ? .02 : .004)) { var side = Math.random() * 3 | 0, uu = Math.random() * 2 - 1, dd = 9 + Math.random() * 4; fl.s.position.set(side === 0 ? uu * 13 : side === 1 ? -dd : dd, Math.random() * 1.8, side === 0 ? -dd : uu * 8 - 2); fl.s.visible = true; fl.t = .12; } }
      var tx = state === 'title' && innerWidth > 760 ? -2.3 : 0; camX += (tx - camX) * Math.min(1, rdt * 3);
      camera.position.set(camX + Math.sin(t * .3) * .25, 2.35 + Math.sin(t * .5) * .06, 6.6);
      if (shake > 0) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake * .7; shake = Math.max(0, shake - rdt * 1.8); }
      camera.lookAt(camX, 2.15, -.4);
      for (i = 0; i < gloves.length; i++) gloves[i].g.visible = state === 'fight';
      renderer.render(scene, camera);
    }
    placePads(t);
  }

  // ---------------- старт ----------------
  function setLoad(p, msg) { $('loadbar').style.width = Math.round(p * 100) + '%'; if (msg) $('loadmsg').textContent = msg; }
  setLoad(.2);
  var fontsReady = (document.fonts && document.fonts.load) ? Promise.all([document.fonts.load('700 40px Oswald'), document.fonts.load('700 20px "PT Sans"')]).catch(function () { }) : Promise.resolve();
  var timeout = new Promise(function (r) { setTimeout(r, 2500); });
  Promise.race([fontsReady, timeout]).then(function () {
    setLoad(.6);
    if (GL) { try { buildRing(); buildGloves(); renderer.compile(scene, camera); } catch (e) { GL = false; } }
    if (!GL) { canvas.style.display = 'none'; document.body.style.background = 'radial-gradient(ellipse at 50% 60%,#2a2f38,#0d1014 70%)'; }
    setLoad(1);
    setTimeout(function () {
      $('load').classList.add('hidden');
      if (!GL) { var n = document.createElement('div'); n.className = 'hint'; n.style.cssText = 'position:fixed;left:12px;top:12px;z-index:60;max-width:60ch;background:#121417;padding:6px 10px'; n.textContent = S.nogl; document.body.appendChild(n); }
      requestAnimationFrame(loop); if (window.__soft) setLowQ(1);
      if (AUTO) { toTitle(); startRun(); } else toTitle();
    }, 150);
  });

  window.__br = { get gl() { return { renderer: renderer, scene: scene, camera: camera }; }, get state() { return { state: state, paused: paused, run: run, prob: prob, locked: locked, lowQ: lowQ, GL: GL }; }, answer: answer, start: startRun };
})();
