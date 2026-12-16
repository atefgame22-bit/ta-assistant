// ta-pro35-v1 — 🎮 مكتبة ألعاب زيكو (Teva 2026-12-16 02:29/02:31): Ziko the
// MAKER ships playable games inside his app: 3D target shooter (Three.js,
// 2D fallback), horror escape, zombie waves with boss. Levels, saved
// progress + server leaderboard, WebAudio SFX, touch controls at 390px.
(function () {
  'use strict';
  var L = {};

  // ---------- pure game logic (unit-tested) ----------
  L.shooterLevel = function (level) {
    var Lv = Math.max(1, Math.min(20, Math.round(+level) || 1));
    return { level: Lv, targets: 8 + Lv * 2, timeSec: Math.max(25, 60 - Lv * 3), targetSpeed: Math.min(4, 1 + Lv * 0.3), needHits: 5 + Lv };
  };
  L.createShooter = function (level, cfg) {
    var c = L.shooterLevel(level);
    return { level: c.level, score: 0, hits: 0, shots: 0, timeLeft: (cfg && cfg.shooterTime) || c.timeSec, targets: [], needHits: c.needHits, targetSpeed: c.targetSpeed, over: false, won: false };
  };
  L.spawnTarget = function (st, rnd) {
    rnd = rnd || Math.random;
    var t = { id: 't' + Math.floor(rnd() * 1e9), x: -8 + rnd() * 16, y: 0.5 + rnd() * 4, z: -6 - rnd() * 14, r: 0.5 + rnd() * 0.5, vx: (rnd() - 0.5) * st.targetSpeed };
    st.targets.push(t); return t;
  };
  L.shootTarget = function (st, id) {
    st.shots++;
    var i = st.targets.findIndex(function (t) { return t.id === id; });
    if (i < 0) return { hit: false, score: st.score };
    var t = st.targets[i];
    var pts = t.r < 0.7 ? 30 : 10;
    st.score += pts; st.hits++;
    st.targets.splice(i, 1);
    if (st.hits >= st.needHits) { st.won = true; st.over = true; }
    return { hit: true, pts: pts, score: st.score };
  };
  L.stepShooter = function (st, dt) {
    if (st.over) return st;
    st.timeLeft -= dt;
    st.targets.forEach(function (t) { t.x += t.vx * dt; if (t.x > 9 || t.x < -9) t.vx = -t.vx; });
    if (st.timeLeft <= 0) { st.over = true; st.won = st.hits >= st.needHits; }
    return st;
  };

  L.MAZES = [
    ["#########", "#P..#...#", "#.#.#.#K#", "#.#...#.#", "#.#####.#", "#K....#E#", "#########"],
    ["###########", "#P...#....#", "#.##.#.##.#", "#..#...#K.#", "#.####.#.##", "#K.....#..#", "#.######E##", "###########"],
    ["#############", "#P..#.......#", "#.#.#.#####.#", "#.#...#...K.#", "#.#####.#.#.#", "#.....#.#.#.#", "#.###...#...#", "#K..#####.#E#", "#############"]
  ];
  L.createHorror = function (level, cfg) {
    var Lv = Math.max(1, Math.min(3, Math.round(+level) || 1));
    var grid = L.MAZES[Lv - 1].map(function (r) { return r.split(''); });
    var st = { level: Lv, grid: grid, keys: 0, keysNeed: 2, px: 1, py: 1, gx: 1, gy: 1, over: false, won: false, ghostSpeed: (cfg && cfg.ghostSpeed) || 0.9, steps: 0 };
    grid.forEach(function (row, y) { row.forEach(function (c, x) { if (c === 'P') { st.px = x; st.py = y; } if (c === 'K') st.keysNeed++; }); });
    st.keysNeed = 0; grid.forEach(function (row) { row.forEach(function (c) { if (c === 'K') st.keysNeed++; }); });
    st.gx = grid[0].length - 2; st.gy = grid.length - 2;
    if (st.grid[st.gy][st.gx] === '#') { st.gx = 1; st.gy = grid.length - 2; }
    return st;
  };
  L.horrorCell = function (st, x, y) { return (st.grid[y] && st.grid[y][x]) || '#'; };
  L.stepHorror = function (st, dx, dy) {
    if (st.over) return st;
    var nx = st.px + dx, ny = st.py + dy;
    var cell = L.horrorCell(st, nx, ny);
    if (cell !== '#') {
      st.px = nx; st.py = ny; st.steps++;
      if (cell === 'K') { st.keys++; st.grid[ny][nx] = '.'; }
      if (cell === 'E' && st.keys >= st.keysNeed) { st.won = true; st.over = true; return st; }
    }
    // ghost: greedy step toward player every other player step
    if (st.steps % 2 === 0) {
      var moves = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (m) { return L.horrorCell(st, st.gx + m[0], st.gy + m[1]) !== '#'; });
      moves.sort(function (a, b) {
        var da = Math.abs(st.gx + a[0] - st.px) + Math.abs(st.gy + a[1] - st.py);
        var db = Math.abs(st.gx + b[0] - st.px) + Math.abs(st.gy + b[1] - st.py);
        return da - db;
      });
      if (moves.length) { st.gx += moves[0][0]; st.gy += moves[0][1]; }
    }
    if (st.gx === st.px && st.gy === st.py) { st.over = true; st.won = false; }
    return st;
  };

  L.zombieWave = function (level) {
    var Lv = Math.max(1, Math.min(50, Math.round(+level) || 1));
    return { level: Lv, zombies: 4 + Lv * 2, speed: Math.min(3.2, 0.8 + Lv * 0.18), hp: 1 + Math.floor(Lv / 3), boss: Lv % 5 === 0, bossHp: Lv % 5 === 0 ? 10 + Lv * 2 : 0 };
  };
  L.createZombie = function (level, cfg) {
    var w = L.zombieWave(level);
    return { level: w.level, wave: w, zombies: [], spawned: 0, kills: 0, score: 0, hp: 5, px: 180, py: 210, cool: 0, over: false, won: false, speedMul: (cfg && cfg.zombieSpeed) || 1 };
  };
  L.spawnZombie = function (st, rnd) {
    rnd = rnd || Math.random;
    var boss = st.wave.boss && st.spawned === st.wave.zombies - 1;
    var z = { x: rnd() * 360, y: rnd() < 0.5 ? -10 : 430, hp: boss ? st.wave.bossHp : st.wave.hp, boss: boss, r: boss ? 22 : 11 };
    st.zombies.push(z); st.spawned++; return z;
  };
  L.stepZombie = function (st, dt, move) {
    if (st.over) return st;
    if (move) { st.px = Math.max(14, Math.min(346, st.px + move.x * 130 * dt)); st.py = Math.max(14, Math.min(406, st.py + move.y * 130 * dt)); }
    if (st.spawned < st.wave.zombies && st.zombies.length < 6) L.spawnZombie(st);
    st.cool -= dt;
    // auto-fire nearest
    if (st.cool <= 0 && st.zombies.length) {
      var near = null, nd = 1e9;
      st.zombies.forEach(function (z) { var d = Math.hypot(z.x - st.px, z.y - st.py); if (d < nd) { nd = d; near = z; } });
      if (near && nd < 260) {
        near.hp -= 1; st.cool = 0.35;
        if (near.hp <= 0) { st.score += near.boss ? 100 : 10; st.kills++; st.zombies.splice(st.zombies.indexOf(near), 1); }
      }
    }
    var sp = st.wave.speed * st.speedMul * 22 * dt;
    for (var i = st.zombies.length - 1; i >= 0; i--) {
      var z = st.zombies[i];
      var dx = st.px - z.x, dy = st.py - z.y, d = Math.hypot(dx, dy) || 1;
      z.x += dx / d * sp; z.y += dy / d * sp;
      if (d < z.r + 12) { st.hp -= z.boss ? 2 : 1; st.zombies.splice(i, 1); if (st.hp <= 0) { st.over = true; st.won = false; } }
    }
    if (!st.over && st.spawned >= st.wave.zombies && st.zombies.length === 0) { st.won = true; st.over = true; st.score += 50; }
    return st;
  };
  L.mergeScores = function (cur, game, score) {
    cur = cur || {};
    cur[game] = Math.max(+cur[game] || 0, Math.round(+score) || 0);
    return cur;
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = L; return; }
  if (typeof document === 'undefined') return;

  // ---------- UI ----------
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function tok() { try { return localStorage.getItem('zx_token') || ''; } catch (e) { return ''; } }
  async function api(body) {
    var r = await fetch('/api/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok() }, body)) });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 401 && window.__taRelogin) { var ok = await window.__taRelogin(); if (ok) return api(body); }
    return j;
  }
  var cfg = { shooterTime: 60, zombieSpeed: 1.0, ghostSpeed: 0.9, sfxVolume: 0.5 };
  fetch('https://rcclxmgraxdrmuluyckr.supabase.co/storage/v1/object/public/room-files/chat/ta_games_cfg.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) cfg = Object.assign(cfg, j); }).catch(function () {});

  var AC = null;
  function sfx(name) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), g = AC.createGain();
      var f = { shoot: 880, hit: 520, pickup: 990, hurt: 160, win: 1320, lose: 110, zombie: 220 }[name] || 440;
      o.frequency.value = f; o.type = name === 'hurt' || name === 'lose' ? 'sawtooth' : 'square';
      g.gain.value = (cfg.sfxVolume || 0.5) * 0.12;
      o.connect(g); g.connect(AC.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + 0.18); o.stop(AC.currentTime + 0.2);
    } catch (e) {}
  }
  function localBest() { try { return JSON.parse(localStorage.getItem('zx_game_scores') || '{}'); } catch (e) { return {}; } }
  async function submitScore(game, score, level) {
    var best = L.mergeScores(localBest(), game, score);
    try { localStorage.setItem('zx_game_scores', JSON.stringify(best)); } catch (e) {}
    return api({ action: 'game_score_put', game: game, score: score, level: level });
  }

  var wrap = el('div', 'ta22panel'); wrap.id = 'ta35panel';
  var card = el('div', 'ta22card');
  var head = el('div', 'ta22row'); var h = el('h3', null, '🎮 مكتبة ألعاب زيكو'); h.style.flex = '1';
  var x = el('button', 'ta22btn', '✕ إغلاق'); x.onclick = function () { stopAll(); wrap.classList.remove('open'); };
  head.appendChild(h); head.appendChild(x); card.appendChild(head);
  var body = el('div'); card.appendChild(body); wrap.appendChild(card);
  wrap.addEventListener('click', function (e) { if (e.target === wrap) { stopAll(); wrap.classList.remove('open'); } });
  document.body.appendChild(wrap);

  var raf = null, three = null;
  function stopAll() { if (raf) cancelAnimationFrame(raf); raf = null; }
  var stage = el('div'); stage.style.cssText = 'position:relative;margin-top:8px';
  var hud = el('div'); hud.style.cssText = 'font-weight:700;margin:6px 0';
  var board = el('div'); board.style.cssText = 'font-size:13px;line-height:1.8;white-space:pre-wrap;margin-top:8px';

  var GAMES_UI = [
    { id: 'shooter3d', name: '🎯 صياد الأهداف ثلاثي الأبعاد', desc: 'أهداف متحركة في فضاء ثلاثي الأبعاد — المس الهدف لتصيبه قبل ما الوقت يخلص. مستويات متصاعدة.' },
    { id: 'horror-escape', name: '🏚️ الهروب من البيت المرعب', desc: 'اجمع المفاتيح واهرب من الباب قبل ما الشبح يمسكك. 3 مستويات بمتاهات أكبر.' },
    { id: 'zombie-waves', name: '🧟 موجات الزومبي', desc: 'حرّك بطلك باللمس وسيب الإطلاق التلقائي يصطاد الزومبي. زعيم كل 5 مستويات.' }
  ];
  var listBox = el('div');
  body.appendChild(el('p', null, 'ألعاب بنيتها بنفسي جوه التطبيق — العب، اجمع نقاط، واصعد في المستويات. النقاط والتقدم بيتحفظوا على السيرفر.'));
  body.appendChild(listBox); body.appendChild(hud); body.appendChild(stage); body.appendChild(board);

  async function renderList() {
    var best = localBest();
    var prog = {};
    var r = await api({ action: 'game_progress_get' }).catch(function () { return null; });
    if (r && r.ok) prog = r.progress || {};
    listBox.innerHTML = '';
    GAMES_UI.forEach(function (g) {
      var c = el('div', 'ta22item');
      var p = prog[g.id] || {};
      c.appendChild(el('div', null, g.name + ' — مستوى ' + (p.level || 1) + ' — أفضل نقاط: ' + Math.max(best[g.id] || 0, p.best || 0)));
      c.appendChild(el('p', null, g.desc));
      var b = el('button', 'ta22btn primary', '▶️ العب');
      b.onclick = function () { startGame(g.id, p.level || 1); };
      c.appendChild(b); listBox.appendChild(c);
    });
    var s = await api({ action: 'game_scores_get' }).catch(function () { return null; });
    if (s && s.ok) {
      board.textContent = '🏆 لوحة الصدارة:\n' + GAMES_UI.map(function (g) {
        var rows = (Array.isArray((s.boards || {})[g.id]) ? s.boards[g.id] : []).slice(0, 3).map(function (x2, i) { return (i + 1) + '. ' + x2.player + ' — ' + x2.score; }).join(' | ') || 'لسه مفيش نقاط';
        return g.name + ': ' + rows;
      }).join('\n');
    }
  }

  function startGame(id, level) {
    stopAll(); stage.innerHTML = '';
    if (id === 'shooter3d') startShooter(level);
    else if (id === 'horror-escape') startHorror(level);
    else startZombie(level);
  }
  function gameOver(game, score, level, won) {
    stopAll();
    sfx(won ? 'win' : 'lose');
    hud.textContent = (won ? '🏆 كسبت!' : '💀 خلصت الجولة') + ' — النقاط: ' + score + ' — المستوى: ' + level;
    submitScore(game, score, won ? level + 1 : level).then(function () { renderList(); });
    var again = el('button', 'ta22btn primary', won ? '▶️ المستوى اللي بعده' : '🔁 العب تاني');
    again.onclick = function () { startGame(game, won ? level + 1 : level); };
    stage.appendChild(again);
  }

  // --- Shooter: Three.js with 2D fallback ---
  function loadThree(cb) {
    if (window.THREE) return cb(true);
    var sc = document.createElement('script');
    sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    sc.onload = function () { cb(!!window.THREE); };
    sc.onerror = function () { cb(false); };
    document.head.appendChild(sc);
  }
  function startShooter(level) {
    var st = L.createShooter(level, cfg);
    hud.textContent = '🎯 المستوى ' + level + ' — صيّد ' + st.needHits + ' هدف قبل ما الوقت يخلص!';
    loadThree(function (hasThree) {
      if (hasThree) startShooter3D(st); else startShooter2D(st);
    });
  }
  function startShooter3D(st) {
    var THREE = window.THREE;
    var renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(360, 420);
    renderer.domElement.style.cssText = 'width:100%;max-width:360px;border-radius:12px;touch-action:none';
    stage.appendChild(renderer.domElement);
    var scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1026);
    var camera = new THREE.PerspectiveCamera(60, 360 / 420, 0.1, 100); camera.position.set(0, 2, 6);
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    var grid = new THREE.GridHelper(40, 20, 0x7c5cff, 0x23264a); grid.position.y = -1.2; scene.add(grid);
    var meshes = {};
    function ensureMeshes() {
      st.targets.forEach(function (t) {
        if (!meshes[t.id]) {
          var m = new THREE.Mesh(new THREE.SphereGeometry(t.r, 18, 18), new THREE.MeshStandardMaterial({ color: t.r < 0.7 ? 0xffd93d : 0xff5c7a }));
          m.userData.id = t.id; scene.add(m); meshes[t.id] = m;
        }
        meshes[t.id].position.set(t.x, t.y, t.z);
      });
      Object.keys(meshes).forEach(function (id) { if (!st.targets.some(function (t) { return t.id === id; })) { scene.remove(meshes[id]); delete meshes[id]; } });
    }
    var ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
    renderer.domElement.addEventListener('pointerdown', function (ev) {
      var rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ptr, camera);
      var hits = ray.intersectObjects(Object.values(meshes));
      sfx('shoot');
      if (hits.length) { var r = L.shootTarget(st, hits[0].object.userData.id); if (r.hit) sfx('hit'); }
      else L.shootTarget(st, 'miss');
    });
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (st.targets.length < 4 && !st.over) L.spawnTarget(st);
      L.stepShooter(st, dt);
      ensureMeshes();
      hud.textContent = '🎯 نقاط: ' + st.score + ' | إصابات: ' + st.hits + '/' + st.needHits + ' | وقت: ' + Math.max(0, Math.ceil(st.timeLeft)) + 'ث';
      renderer.render(scene, camera);
      if (st.over) { gameOver('shooter3d', st.score, st.level, st.won); return; }
      raf = requestAnimationFrame(loop);
    })(last);
  }
  function startShooter2D(st) {
    var cv = el('canvas'); cv.width = 360; cv.height = 420; cv.style.cssText = 'width:100%;max-width:360px;border-radius:12px;touch-action:none;background:#0b1026';
    stage.appendChild(cv);
    var x = cv.getContext('2d');
    cv.addEventListener('pointerdown', function (ev) {
      var rect = cv.getBoundingClientRect();
      var px = (ev.clientX - rect.left) / rect.width * 360, py = (ev.clientY - rect.top) / rect.height * 420;
      sfx('shoot');
      var hit = st.targets.find(function (t) { return Math.hypot(t.sx - px, t.sy - py) < t.r * 40; });
      if (hit) { var r = L.shootTarget(st, hit.id); if (r.hit) sfx('hit'); } else L.shootTarget(st, 'miss');
    });
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (st.targets.length < 4 && !st.over) { var t = L.spawnTarget(st); t.sx = 40 + Math.random() * 280; t.sy = 40 + Math.random() * 340; }
      L.stepShooter(st, dt);
      x.clearRect(0, 0, 360, 420);
      st.targets.forEach(function (t) { t.sx = (t.sx || 180) + t.vx * dt * 30; if (t.sx > 340 || t.sx < 20) t.vx = -t.vx; x.fillStyle = t.r < 0.7 ? '#ffd93d' : '#ff5c7a'; x.beginPath(); x.arc(t.sx, t.sy, t.r * 40, 0, 7); x.fill(); });
      hud.textContent = '🎯 نقاط: ' + st.score + ' | إصابات: ' + st.hits + '/' + st.needHits + ' | وقت: ' + Math.max(0, Math.ceil(st.timeLeft)) + 'ث';
      if (st.over) { gameOver('shooter3d', st.score, st.level, st.won); return; }
      raf = requestAnimationFrame(loop);
    })(last);
  }

  // --- Horror escape ---
  function startHorror(level) {
    var st = L.createHorror(level, cfg);
    hud.textContent = '🏚️ المستوى ' + level + ' — اجمع ' + st.keysNeed + ' مفاتيح واهرب من الباب الأخضر!';
    var cv = el('canvas'); cv.width = 360; cv.height = 420; cv.style.cssText = 'width:100%;max-width:360px;border-radius:12px;background:#05060f';
    stage.appendChild(cv);
    var x = cv.getContext('2d');
    var pad = el('div'); pad.style.cssText = 'display:grid;grid-template-columns:repeat(3,64px);gap:6px;justify-content:center;margin-top:8px';
    [['', 0, 0], ['⬆️', 0, -1], ['', 0, 0], ['⬅️', -1, 0], ['⬇️', 0, 1], ['➡️', 1, 0]].forEach(function (b) {
      if (!b[0]) { pad.appendChild(el('span')); return; }
      var btn = el('button', 'ta22btn', b[0]); btn.style.cssText = 'min-height:52px;font-size:20px';
      btn.onclick = function () { move(b[1], b[2]); };
      pad.appendChild(btn);
    });
    stage.appendChild(pad);
    function move(dx, dy) {
      var before = st.keys;
      L.stepHorror(st, dx, dy);
      if (st.keys > before) sfx('pickup');
      draw();
      if (st.over) gameOver('horror-escape', st.won ? 100 + st.keys * 25 - st.steps : st.keys * 25, st.level, st.won);
    }
    function draw() {
      var W = st.grid[0].length, H = st.grid.length, cw = 360 / W, ch = 420 / H;
      x.fillStyle = '#05060f'; x.fillRect(0, 0, 360, 420);
      st.grid.forEach(function (row, gy) { row.forEach(function (c, gx) {
        if (c === '#') { x.fillStyle = '#23264a'; x.fillRect(gx * cw, gy * ch, cw - 1, ch - 1); }
        else if (c === 'K') { x.font = Math.floor(cw * 0.7) + 'px system-ui'; x.fillText('🗝️', gx * cw + 2, gy * ch + ch - 4); }
        else if (c === 'E') { x.fillStyle = st.keys >= st.keysNeed ? '#00b894' : '#555'; x.fillRect(gx * cw, gy * ch, cw - 1, ch - 1); }
      }); });
      x.font = Math.floor(cw * 0.8) + 'px system-ui';
      x.fillText('👻', st.gx * cw + 2, st.gy * ch + ch - 4);
      x.fillText('🧍', st.px * cw + 2, st.py * ch + ch - 4);
      var grd = x.createRadialGradient(st.px * cw + cw / 2, st.py * ch + ch / 2, 20, st.px * cw + cw / 2, st.py * ch + ch / 2, 130);
      grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.82)');
      x.fillStyle = grd; x.fillRect(0, 0, 360, 420);
      hud.textContent = '🏚️ مفاتيح: ' + st.keys + '/' + st.keysNeed + ' | خطوات: ' + st.steps + ' | الشبح بيقرب…';
    }
    draw();
  }

  // --- Zombie waves ---
  function startZombie(level) {
    var st = L.createZombie(level, cfg);
    hud.textContent = '🧟 المستوى ' + level + ' — اسحب للحركة، والإطلاق تلقائي!';
    var cv = el('canvas'); cv.width = 360; cv.height = 420; cv.style.cssText = 'width:100%;max-width:360px;border-radius:12px;touch-action:none;background:#0a1410';
    stage.appendChild(cv);
    var x = cv.getContext('2d');
    var move = { x: 0, y: 0 }, drag = null;
    cv.addEventListener('pointerdown', function (ev) { drag = { x: ev.clientX, y: ev.clientY }; });
    cv.addEventListener('pointermove', function (ev) { if (!drag) return; move.x = Math.max(-1, Math.min(1, (ev.clientX - drag.x) / 40)); move.y = Math.max(-1, Math.min(1, (ev.clientY - drag.y) / 40)); });
    cv.addEventListener('pointerup', function () { drag = null; move = { x: 0, y: 0 }; });
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      var beforeHp = st.hp, beforeKills = st.kills;
      L.stepZombie(st, dt, move);
      if (st.hp < beforeHp) sfx('hurt');
      if (st.kills > beforeKills) sfx('zombie');
      x.clearRect(0, 0, 360, 420);
      x.fillStyle = '#12241a'; x.fillRect(0, 0, 360, 420);
      st.zombies.forEach(function (z) { x.font = (z.boss ? 40 : 22) + 'px system-ui'; x.fillText(z.boss ? '🧌' : '🧟', z.x - z.r, z.y + z.r); });
      x.font = '26px system-ui'; x.fillText('🦸', st.px - 13, st.py + 10);
      hud.textContent = '🧟 نقاط: ' + st.score + ' | قتلت: ' + st.kills + '/' + st.wave.zombies + ' | ❤️ ' + st.hp + (st.wave.boss ? ' | زعيم في المستوى ده!' : '');
      if (st.over) { gameOver('zombie-waves', st.score, st.level, st.won); return; }
      raf = requestAnimationFrame(loop);
    })(last);
  }

  function addButtons() {
    var drawer = document.getElementById('taDrawer');
    if (!drawer || document.getElementById('ta35drawerSec')) return;
    var sec = el('div'); sec.id = 'ta35drawerSec';
    sec.appendChild(el('strong', null, '🎮 ألعاب زيكو'));
    var b = el('button', 'ta22btn', '🎮 مكتبة الألعاب');
    b.onclick = function () { wrap.classList.add('open'); renderList(); };
    sec.appendChild(b); drawer.appendChild(sec);
  }
  function init() { addButtons(); setTimeout(addButtons, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__ta35 = L;
})();
