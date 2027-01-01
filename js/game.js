/*
 * 뿅뿅 수호대 — 전투 엔진
 * 한 판의 모든 것(수호대원, 젤리, 날아가는 것, 줍는 것, 화면 그리기)을 맡는다.
 * 메뉴와 창은 ui.js가 그리고, 이 파일은 hooks로 알려 주기만 한다.
 */
'use strict';
const Game = (() => {
  const VIEW = 720;            // 화면 짧은 쪽에 보이는 세계 길이
  const TAU = Math.PI * 2;
  const rand = Math.random;
  const rnd = (a, b) => a + rand() * (b - a);
  const pick = (arr) => arr[rand() * arr.length | 0];

  let cv, ctx, W = 0, H = 0, dpr = 1, scale = 1, vw = 0, vh = 0;
  let S = null, raf = 0, lastTs = 0, uid = 1;
  let hooks = {};
  let groundPat = null, groundTheme = '';
  const input = { x: 0, y: 0, id: null, bx: 0, by: 0 };
  const keys = {};
  const debug = { bot: false, speed: 1 };

  /* ───────── 준비 ───────── */
  function init(canvas, h) {
    cv = canvas; ctx = cv.getContext('2d'); hooks = h;
    resize();
    addEventListener('resize', resize);
    addEventListener('orientationchange', () => setTimeout(resize, 200));
    cv.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    addEventListener('keydown', (e) => { keys[e.code] = true; if (e.code === 'Escape' && S && S.running && !S.modal) hooks.pause(); });
    addEventListener('keyup', (e) => { keys[e.code] = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    scale = Math.max(Math.min(W, H) / VIEW, Math.max(W, H) / 1400);
    vw = W / scale; vh = H / scale;
    if (S && !raf) render();
  }

  /* ── 조이스틱: 화면 아무 곳이나 누르면 그 자리가 가운데 ── */
  const JOY = 56;
  function onDown(e) {
    if (!S || S.paused || input.id !== null) return;
    input.id = e.pointerId; input.bx = e.clientX; input.by = e.clientY; input.x = input.y = 0;
    hooks.joy(true, input.bx, input.by, 0, 0);
    Sfx.ensure();
  }
  function onMove(e) {
    if (e.pointerId !== input.id) return;
    let dx = e.clientX - input.bx, dy = e.clientY - input.by;
    const m = Math.hypot(dx, dy);
    if (m > JOY) { // 손가락이 멀리 가면 가운데가 따라온다
      input.bx += dx / m * (m - JOY); input.by += dy / m * (m - JOY);
      dx = dx / m * JOY; dy = dy / m * JOY;
    }
    const dead = 6;
    input.x = Math.abs(dx) < dead && Math.abs(dy) < dead ? 0 : dx / JOY;
    input.y = Math.abs(dx) < dead && Math.abs(dy) < dead ? 0 : dy / JOY;
    hooks.joy(true, input.bx, input.by, dx, dy);
  }
  function onUp(e) {
    if (e.pointerId !== input.id) return;
    releaseJoy();
  }
  function releaseJoy() { input.id = null; input.x = input.y = 0; hooks.joy(false); }

  /* ───────── 한 판 시작 ───────── */
  const xpNeed = (lv) => Math.floor(5 + (lv - 1) * 5 + Math.pow(lv - 1, 1.9) * 0.5);

  function start(mapId, heroId, endless) {
    const map = DATA.MAPS.find((m) => m.id === mapId), hero = DATA.HEROES.find((h) => h.id === heroId);
    uid = 1;
    S = {
      running: true, paused: false, over: false, modal: null, t: 0, map, hero, endless: !!endless,
      p: { x: 0, y: 0, fx: 1, fy: 0, flip: false, moving: false, hp: 100, maxHp: 0, lv: 1, xp: 0, need: xpNeed(1), inv: 1, shield: false, revives: 0, st: {} },
      enemies: [], shots: [], eshots: [], zones: [], picks: [], crates: [], fx: [], texts: [],
      weapons: [], passives: [], cam: { x: 0, y: 0 }, shake: 0, flash: 0, white: 0,
      kills: 0, gold: 0, bossKills: 0, evoRun: 0, dmg: 0, gems: 0,
      spawnT: 0, sortT: 0, hudT: 0, eliteT: 50, crateT: 6, hazardT: 8, winT: 0,
      bossIdx: 0, nextBoss: map.dur / 3, boss: null, arena: null,
      events: [0.15, 0.3, 0.5, 0.62, 0.8, 0.92].map((f, i) => ({ t: f * map.dur, type: i % 2 ? 'rush' : 'ring' })), evI: 0,
      pending: 0, rerolls: 0,
    };
    calcStats();
    S.p.hp = S.p.maxHp; S.p.revives = S.p.st.revive; S.rerolls = S.p.st.reroll;
    S.weapons.push(Weapons.create(hero.weapon));
    Save.data.seen[hero.weapon] = 1;
    Save.data.stats.runs++;
    Save.write();
    const g = Art.ground(map.theme);
    groundPat = ctx.createPattern(g, 'repeat'); groundTheme = map.theme;
    try { groundPat.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0])); } catch (e) { /* 옛 브라우저는 무늬가 조금 크게 보인다 */ }
    releaseJoy();
    Sfx.music('battle', DATA.MAPS.indexOf(map) % 3 * 2);
    hooks.banner(map.name, '젤리 몬스터를 막아 내요!');
    lastTs = 0;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; S = null; }

  function calcStats() {
    const b = { hp: 0, speed: 0, might: 0, cd: 0, area: 0, pspeed: 0, dur: 0, amount: 0, armor: 0, regen: 0, magnet: 0, growth: 0, greed: 0, luck: 0, crit: 0, revive: 0, reroll: 0 };
    const add = (eff, n = 1) => { for (const k in eff) b[k] += eff[k] * n; };
    add(S.hero.mods);
    for (const m of DATA.META) add(m.eff, Save.data.up[m.id] || 0);
    for (const ps of S.passives) add(DATA.PASSIVES[ps.id].eff, ps.lv);
    const p = S.p, st = p.st, old = p.maxHp;
    p.maxHp = Math.round(100 * (1 + b.hp));
    if (old && p.maxHp > old) p.hp += p.maxHp - old;
    st.speed = 190 * (1 + b.speed); st.might = 1 + b.might; st.cd = Math.max(0.45, 1 - b.cd);
    st.area = 1 + b.area; st.pspeed = 1 + b.pspeed; st.dur = 1 + b.dur; st.amount = Math.round(b.amount);
    st.armor = Math.min(0.6, b.armor); st.regen = b.regen; st.magnet = 95 * (1 + b.magnet);
    st.growth = 1 + b.growth; st.greed = 1 + b.greed; st.luck = 1 + b.luck; st.crit = 0.05 + b.crit;
    st.revive = Math.round(b.revive); st.reroll = Math.round(b.reroll);
  }

  /* ───────── 젤리 만들기 ───────── */
  const timeMul = () => 1 + S.t / 60 * 0.4;
  function spawnPos(dist) {
    const a = rand() * TAU, d = dist || Math.hypot(vw, vh) / 2 + rnd(40, 130);
    return [S.p.x + Math.cos(a) * d, S.p.y + Math.sin(a) * d];
  }
  function mkEnemy(a, col, x, y, o = {}) {
    const d = DATA.ENEMIES[a], m = S.map, size = o.size || 1;
    // 맵이 어려울수록 젤리가 튼튼하지만, 시작하고 70초 동안은 천천히 튼튼해진다
    const hp = d.hp * (1 + (m.hpMul - 1) * Math.min(1, 0.3 + S.t / 100)) * timeMul() * (o.hpMul || 1);
    const e = {
      id: uid++, a, d, col, x, y, r: d.r * size, size, hp, maxHp: hp,
      spd: d.spd * (1 + Math.min(0.3, S.t / 900)), dmg: d.dmg * m.dmgMul, xp: d.xp * (o.xp || 1), ai: d.ai,
      flash: 0, freeze: 0, slow: 0, slowT: 0, kx: 0, ky: 0, t: rand() * 10, stT: rnd(1.5, 3.5), st: 0, z: 0,
      hc: null, elite: !!o.elite, boss: null, dead: false, ph: rand() * TAU,
      spr: Art.enemy(d.shape, col, m.theme, d.r),
    };
    S.enemies.push(e);
    return e;
  }
  function pool() {
    const lim = S.t / S.map.dur;
    return S.map.enemies.filter((en) => en.at <= lim);
  }
  function weighted(list) {
    let sum = 0;
    for (const x of list) sum += x.w;
    let r = rand() * sum;
    for (const x of list) { r -= x.w; if (r <= 0) return x; }
    return list[list.length - 1];
  }
  function spawnWave(dt) {
    S.spawnT -= dt;
    if (S.spawnT > 0) return;
    S.spawnT = 0.3;
    let target = Math.min(190, (12 + S.t * 0.42) * S.map.density);
    if (S.boss) target *= 0.35;
    const n = Math.min(8, Math.ceil((target - S.enemies.length) / 3));
    const pl = pool();
    for (let i = 0; i < n; i++) { const en = weighted(pl), [x, y] = spawnPos(); mkEnemy(en.a, en.c, x, y); }
  }
  function spawnEvent(type) {
    const pl = S.map.enemies;
    if (type === 'ring') {
      const en = pl.find((x) => x.a === 'runner') || pl[0], n = Math.min(44, 24 + Math.floor(S.t / 15)), d = Math.hypot(vw, vh) / 2 + 40, a0 = rand() * TAU;
      for (let i = 0; i < n; i++) mkEnemy(en.a, en.c, S.p.x + Math.cos(a0 + i * TAU / n) * d, S.p.y + Math.sin(a0 + i * TAU / n) * d);
      hooks.banner('젤리 떼가 몰려와요!', '빙 둘러싸였어요', 'warn');
    } else {
      const en = pl.find((x) => x.a === 'flyer') || pl.find((x) => x.a === 'runner') || pl[0];
      const a = rand() * TAU, d = Math.hypot(vw, vh) / 2 + 60, nx = -Math.sin(a), ny = Math.cos(a), n = 14 + Math.floor(S.t / 40);
      for (let i = 0; i < n; i++) {
        const off = (i - n / 2) * 42, e = mkEnemy(en.a, en.c, S.p.x - Math.cos(a) * d + nx * off, S.p.y - Math.sin(a) * d + ny * off);
        e.ai = 'rush'; e.vx = Math.cos(a) * 250; e.vy = Math.sin(a) * 250; e.life = d * 2.4 / 250; e.xp = 2;
      }
      hooks.banner('젤리 돌격대!', '한 줄로 달려와요', 'warn');
    }
    Sfx.play('warn');
  }
  function spawnElite() {
    const pl = pool(), en = pl.find((x) => x.a === 'tank') || pl.find((x) => x.a === 'brute') || pl[0], [x, y] = spawnPos();
    mkEnemy(en.a, en.c, x, y, { size: 1.5, hpMul: 9, xp: 8, elite: true });
  }
  function spawnBoss() {
    const m = S.map, bd = m.boss, over = S.t > m.dur + 1;
    const fin = over ? S.bossIdx % 2 === 0 : S.bossIdx === 2;
    const r = fin ? 62 : 42;
    const hp = (fin ? 2000 : 500 * (1 + S.bossIdx * 0.6)) * m.hpMul * (over ? timeMul() / (1 + m.dur / 60 * 0.4) * 1.3 : 1);
    const a = rand() * TAU;
    const e = {
      id: uid++, a: 'boss', d: { r }, col: bd.color, x: S.p.x + Math.cos(a) * 330, y: S.p.y + Math.sin(a) * 330, r, size: 1, hp, maxHp: hp,
      spd: fin ? 74 : 64, dmg: (fin ? 18 : 13) * m.dmgMul, xp: 0, ai: 'boss', flash: 0, freeze: 0, slow: 0, slowT: 0, kx: 0, ky: 0,
      t: 0, z: 0, hc: null, elite: false, dead: false, ph: 0,
      boss: { name: fin ? bd.name : (S.bossIdx % 2 ? '큰 대장 젤리' : '꼬마 대장 젤리'), fin, patterns: fin ? bd.patterns : (S.bossIdx % 2 ? ['radial', 'summon'] : ['charge', 'aimed']), pi: 0, state: 'walk', pt: 2, sub: 0, n: 0 },
      spr: Art.boss(bd.color, fin ? bd.hat : 'mini', r),
    };
    S.enemies.push(e);
    S.boss = e; S.arena = { x: S.p.x, y: S.p.y, r: 520 };
    hooks.banner(e.boss.name + ' 등장!', fin ? '마지막 대장이에요. 힘내요!' : '울타리 안에서 물리쳐요', 'boss');
    Sfx.play('warn'); Sfx.music('boss');
    S.shake = 12;
  }

  /* ───────── 공간 나누기(충돌을 빨리 찾으려고) ───────── */
  const CELL = 90, grid = new Map();
  const gkey = (cx, cy) => (cx + 50000) * 100003 + (cy + 50000);
  function buildGrid() {
    if (grid.size > 3000) grid.clear();
    for (const arr of grid.values()) arr.length = 0;
    for (const e of S.enemies) {
      if (e.dead) continue;
      const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
      let a = grid.get(k);
      if (!a) { a = []; grid.set(k, a); }
      a.push(e);
    }
  }
  // (x,y)에서 r 안에 닿는 젤리마다 cb. cb가 true를 돌려주면 멈춘다.
  function forNear(x, y, r, cb) {
    const R = r + 66, x0 = Math.floor((x - R) / CELL), x1 = Math.floor((x + R) / CELL), y0 = Math.floor((y - R) / CELL), y1 = Math.floor((y + R) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const a = grid.get(gkey(cx, cy));
      if (!a) continue;
      for (let i = 0; i < a.length; i++) {
        const e = a[i];
        if (e.dead) continue;
        const dx = e.x - x, dy = e.y - y, rr = r + e.r;
        if (dx * dx + dy * dy <= rr * rr && cb(e) === true) return;
      }
    }
  }
  function nearest(x, y, maxD = 620, skipId = 0) {
    let best = null, bd = maxD * maxD;
    for (const e of S.enemies) {
      if (e.dead || e.id === skipId) continue;
      const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function strongest(x, y, maxD = 560) {
    let best = null, bh = 0;
    for (const e of S.enemies) {
      if (e.dead) continue;
      const dx = e.x - x, dy = e.y - y;
      if (dx * dx + dy * dy < maxD * maxD && e.hp > bh) { bh = e.hp; best = e; }
    }
    return best;
  }
  function onScreen(x, y, pad = 0) { return Math.abs(x - S.cam.x) < vw / 2 + pad && Math.abs(y - S.cam.y) < vh / 2 + pad; }
  function randomOnScreen() {
    const n = S.enemies.length;
    for (let i = 0; i < 14 && n; i++) { const e = S.enemies[rand() * n | 0]; if (!e.dead && onScreen(e.x, e.y, -20)) return e; }
    return nearest(S.p.x, S.p.y, 500);
  }
  function canHit(e, key, cd) {
    if (!e.hc) e.hc = {};
    if ((e.hc[key] || 0) > S.t) return false;
    e.hc[key] = S.t + cd;
    return true;
  }

  /* ───────── 때리기와 물리치기 ───────── */
  function hurt(e, dmg, o) {
    if (e.dead) return;
    let crit = false;
    if (rand() < S.p.st.crit) { dmg *= 2; crit = true; }
    e.hp -= dmg; e.flash = 0.1; S.dmg += dmg;
    if (o) {
      if (o.knock && !e.boss) { e.kx += (o.dx || 0) * o.knock; e.ky += (o.dy || 0) * o.knock; }
      if (o.freeze) { if (e.boss) { e.slow = Math.max(e.slowT > 0 ? e.slow : 0, 0.3); e.slowT = Math.max(e.slowT, o.freeze); } else e.freeze = Math.max(e.freeze, o.freeze); }
      if (o.slow) { e.slow = Math.max(e.slowT > 0 ? e.slow : 0, o.slow); e.slowT = Math.max(e.slowT, o.slowT || 0.7); }
    }
    if (Save.data.opt.dmg && S.texts.length < 70) S.texts.push({ x: e.x + rnd(-8, 8), y: e.y - e.r - 4, s: String(Math.round(dmg)), life: 0.6, crit });
    Sfx.play('hit');
    if (e.hp <= 0) kill(e);
  }
  function burst(x, y, col, n = 6, sp = 170) {
    if (S.fx.length > 260) return;
    for (let i = 0; i < n; i++) { const a = rand() * TAU, v = rnd(sp * 0.4, sp); S.fx.push({ k: i % 2 ? 'star' : 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.3, 0.55), max: 0.55, size: rnd(3, 6), col }); }
  }
  const ring = (x, y, r, col, life = 0.3, lw = 5) => S.fx.push({ k: 'ring', x, y, r, col, life, max: life, lw });
  function kill(e, silent) {
    if (e.dead) return;
    e.dead = true;
    if (silent) return;
    S.kills++;
    burst(e.x, e.y, e.col, e.boss ? 40 : e.elite ? 14 : 6, e.boss ? 380 : 170);
    ring(e.x, e.y, e.r * 1.6, '#ffffff', 0.25);
    Sfx.play('pop');
    const luck = S.p.st.luck;
    if (e.boss) return bossDown(e);
    addGem(e.x, e.y, e.xp);
    const r = rand();
    if (e.elite) addPick('chest', e.x, e.y);
    else if (r < 0.03 * luck) addPick('coin', e.x + 8, e.y, 1);
    else if (r < 0.03 * luck + 0.005 * luck) addPick('food', e.x, e.y);
    else if (r < 0.03 * luck + 0.0075 * luck) addPick('magnet', e.x, e.y);
    else if (r < 0.03 * luck + 0.009 * luck) addPick('hammer', e.x, e.y);
  }
  function bossDown(e) {
    S.boss = null; S.arena = null; S.bossKills++; S.bossIdx++;
    S.shake = 22; S.white = 0.5;
    Sfx.play('boom'); Sfx.play('win');
    for (let i = 0; i < 14; i++) addGem(e.x + rnd(-70, 70), e.y + rnd(-70, 70), e.boss.fin ? 12 : 6);
    for (let i = 0; i < (e.boss.fin ? 10 : 5); i++) addPick('coin', e.x + rnd(-60, 60), e.y + rnd(-60, 60), 5);
    addPick('chest', e.x, e.y);
    if (e.boss.fin && !S.endless) {
      S.winT = 2.2; S.won = true;
      for (const o of S.enemies) if (!o.dead) { kill(o); }
      S.eshots.length = 0;
    } else {
      S.nextBoss = S.t > S.map.dur - 1 ? S.t + 110 : S.map.dur / 3 * (S.bossIdx + 1);
      Sfx.music('battle', DATA.MAPS.indexOf(S.map) % 3 * 2);
      hooks.banner('대장을 물리쳤어요!', '보물 상자를 챙겨요', 'good');
    }
  }
  function explode(x, y, r, dmg, o = {}) {
    forNear(x, y, r, (e) => {
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      hurt(e, dmg, { knock: o.knock == null ? 160 : o.knock, dx: dx / d, dy: dy / d });
    });
    S.fx.push({ k: 'boom', x, y, r, col: o.col || '#FFD23F', life: 0.32, max: 0.32 });
    burst(x, y, o.col || '#FFD23F', 8, 260);
    if (!o.quiet) { Sfx.play('boom'); S.shake = Math.max(S.shake, 5); }
  }

  /* ───────── 줍는 것 ───────── */
  function addGem(x, y, v) {
    if (S.gems > 320) { // 너무 많으면 하나로 모은다
      const g = S.picks.find((k) => k.type === 'gem');
      if (g) { g.v += v; g.tier = 3; return; }
    }
    S.gems++;
    S.picks.push({ type: 'gem', x: x + rnd(-6, 6), y: y + rnd(-6, 6), v, tier: v >= 12 ? 3 : v >= 5 ? 2 : v >= 2 ? 1 : 0, mag: false, t: rand() * 6 });
  }
  function addPick(type, x, y, v = 1) { S.picks.push({ type, x, y, v, tier: 0, mag: false, t: rand() * 6 }); }
  function gainXp(v) {
    const p = S.p;
    p.xp += v * p.st.growth;
    while (p.xp >= p.need) {
      p.xp -= p.need; p.lv++; p.need = xpNeed(p.lv); S.pending++;
      if (S.hero.special === 'healOnLevel') p.hp = Math.min(p.maxHp, p.hp + 10);
    }
  }
  function collect(k) {
    const p = S.p;
    if (k.type === 'gem') { S.gems--; gainXp(k.v); Sfx.play('gem'); }
    else if (k.type === 'coin') { S.gold += k.v * p.st.greed; Sfx.play('coin'); }
    else if (k.type === 'food') { heal(p.maxHp * 0.25); }
    else if (k.type === 'magnet') { for (const o of S.picks) if (o.type === 'gem' || o.type === 'coin') o.mag = true; Sfx.play('pick'); ring(p.x, p.y, 300, '#FF5C7A', 0.5, 8); }
    else if (k.type === 'hammer') {
      S.white = 0.6; S.shake = 18; Sfx.play('boom');
      hooks.banner('뿅망치!', '화면 속 젤리가 모두 뿅!', 'good');
      for (const e of S.enemies) if (!e.dead && onScreen(e.x, e.y, 40)) { if (e.boss) hurt(e, e.maxHp * 0.06); else { e.hp = 0; kill(e); } }
    } else if (k.type === 'chest') openChest();
  }
  function heal(v) {
    const p = S.p;
    p.hp = Math.min(p.maxHp, p.hp + v);
    Sfx.play('heal');
    S.texts.push({ x: p.x, y: p.y - 50, s: '+' + Math.round(v), life: 0.9, heal: true });
    ring(p.x, p.y, 50, '#5BE3A8', 0.4);
  }
  function breakCrate(c) {
    burst(c.x, c.y, '#A98BFF', 8); Sfx.play('pop');
    const r = rand();
    if (r < 0.4) for (let i = 0; i < 5; i++) addGem(c.x + rnd(-18, 18), c.y + rnd(-18, 18), 2);
    else if (r < 0.68) for (let i = 0; i < 3; i++) addPick('coin', c.x + rnd(-18, 18), c.y + rnd(-18, 18), 2);
    else if (r < 0.85) addPick('food', c.x, c.y);
    else if (r < 0.94) addPick('magnet', c.x, c.y);
    else addPick('hammer', c.x, c.y);
  }

  /* ───────── 레벨 업과 보물 상자 ───────── */
  const ownedW = (id) => S.weapons.find((w) => w.id === id);
  const ownedP = (id) => S.passives.find((x) => x.id === id);
  function evoReady() {
    const out = [];
    for (const w of S.weapons) {
      const def = DATA.WEAPONS[w.id];
      if (!def.evolved && w.lv >= DATA.WEAPON_MAX && ownedP(def.needs)) out.push({ kind: 'evo', id: def.evo, from: w.id });
    }
    return out;
  }
  function upgradePool() {
    const pl = [];
    const wants = new Set(S.weapons.map((w) => DATA.WEAPONS[w.id].needs).filter(Boolean));
    for (const w of S.weapons) if (!DATA.WEAPONS[w.id].evolved && w.lv < DATA.WEAPON_MAX) pl.push({ kind: 'weapon', id: w.id, lv: w.lv + 1, w: 3 });
    if (S.weapons.length < DATA.SLOTS) for (const id of DATA.WEAPON_IDS) {
      if (!ownedW(id) && !ownedW(DATA.WEAPONS[id].evo)) pl.push({ kind: 'weapon', id, lv: 1, w: 2 });
    }
    for (const ps of S.passives) if (ps.lv < DATA.PASSIVE_MAX) pl.push({ kind: 'passive', id: ps.id, lv: ps.lv + 1, w: wants.has(ps.id) ? 3 : 2.5 });
    if (S.passives.length < DATA.SLOTS) for (const id of DATA.PASSIVE_IDS) if (!ownedP(id)) pl.push({ kind: 'passive', id, lv: 1, w: wants.has(id) ? 3.5 : 1.6 });
    return pl;
  }
  function rollChoices(n) {
    const out = evoReady().slice(0, n), pl = upgradePool();
    while (out.length < n && pl.length) { const c = weighted(pl); pl.splice(pl.indexOf(c), 1); out.push(c); }
    if (!out.length) out.push({ kind: 'heal' }, { kind: 'gold' });
    return out;
  }
  function apply(c, quiet) {
    const p = S.p;
    if (c.kind === 'weapon') {
      const w = ownedW(c.id);
      if (w) { w.lv++; Weapons.restat(w); } else { S.weapons.push(Weapons.create(c.id)); Save.data.seen[c.id] = 1; }
    } else if (c.kind === 'passive') {
      const ps = ownedP(c.id);
      if (ps) ps.lv++; else { S.passives.push({ id: c.id, lv: 1 }); Save.data.seen[c.id] = 1; }
      calcStats();
    } else if (c.kind === 'evo') {
      const i = S.weapons.findIndex((w) => w.id === c.from);
      if (i >= 0) S.weapons[i] = Weapons.create(c.id);
      S.evoRun++; Save.data.evoSeen[c.id] = 1;
      S.white = 0.6; Sfx.play('evo');
      for (let k = 0; k < 6; k++) ring(p.x, p.y, 60 + k * 40, Art.RAINBOW[k], 0.5 + k * 0.08, 8);
      if (!quiet) hooks.banner(DATA.WEAPONS[c.id].name, '초진화 성공!', 'evo');
    } else if (c.kind === 'heal') heal(p.maxHp * 0.3);
    else if (c.kind === 'gold') { S.gold += 30; Sfx.play('coin'); }
  }
  function offerLevel() {
    S.paused = true; S.modal = 'level'; releaseJoy();
    Sfx.play('level');
    hooks.levelup(rollChoices(3), S.rerolls, S.p.lv);
  }
  function choose(c) {
    apply(c); Sfx.play('pick');
    S.pending--;
    if (S.pending > 0) offerLevel();
    else { S.modal = null; S.paused = false; S.p.inv = Math.max(S.p.inv, 0.6); hooks.hud(S); }
  }
  function reroll() {
    if (S.rerolls <= 0) return;
    S.rerolls--; Sfx.play('click');
    hooks.levelup(rollChoices(3), S.rerolls, S.p.lv);
  }
  function openChest() {
    S.paused = true; S.modal = 'chest'; releaseJoy();
    const luck = S.p.st.luck, r = rand();
    const n = r < 0.05 * luck ? 5 : r < 0.3 * luck ? 3 : 1, got = [];
    for (let i = 0; i < n; i++) {
      const ev = evoReady(), pl = upgradePool().filter((c) => c.lv > 1);
      const c = ev[0] || (pl.length ? pick(pl) : null);
      if (!c) break;
      apply(c, true); got.push(c);
    }
    const gold = Math.round(rnd(20, 45) * (1 + S.t / 240) * S.p.st.greed);
    S.gold += gold;
    if (!got.length) S.p.hp = Math.min(S.p.maxHp, S.p.hp + S.p.maxHp * 0.3);
    Sfx.play('chest');
    hooks.chest(got, gold);
  }
  function closeModal() { S.modal = null; S.paused = false; S.p.inv = Math.max(S.p.inv, 0.6); hooks.hud(S); }

  /* ───────── 맞았을 때 ───────── */
  function damagePlayer(d) {
    const p = S.p;
    if (p.inv > 0 || S.over || S.won) return;
    if (p.shield) { p.shield = false; p.inv = 0.8; ring(p.x, p.y, 90, '#FF9EC4', 0.4, 8); Sfx.play('ice'); return; }
    d *= 1 - p.st.armor;
    p.hp -= d; p.inv = 0.55;
    S.flash = 0.3; if (Save.data.opt.shake) S.shake = Math.max(S.shake, 9);
    Sfx.play('hurt');
    if (p.hp > 0) return;
    if (p.revives > 0) {
      p.revives--; p.hp = p.maxHp * 0.6; p.inv = 2.5; S.white = 0.5;
      explode(p.x, p.y, 320, 150 * S.map.hpMul, { knock: 500, col: '#FF9EC4' });
      S.eshots.length = 0;
      Sfx.play('revive');
      hooks.banner('다시 일어났어요!', '한 번 더 힘내요', 'good');
    } else finish(false);
  }

  function finish(win, quit) {
    if (!S || S.over) return;
    S.over = true; S.paused = true;
    const sv = Save.data, m = S.map, first = win && !sv.cleared[m.id];
    const killGold = Math.floor(S.kills / 25), found = Math.floor(S.gold);
    const bonus = win ? Math.round(m.reward * (first ? 1 : 0.4)) : 0;
    const gold = found + killGold + bonus;
    sv.gold += gold; sv.stats.goldTotal += gold; sv.stats.kills += S.kills; sv.stats.bosses += S.bossKills;
    sv.stats.maxLv = Math.max(sv.stats.maxLv, S.p.lv); sv.stats.maxEvoRun = Math.max(sv.stats.maxEvoRun, S.evoRun);
    if (win) sv.cleared[m.id] = true;
    let record = false;
    if (S.endless) {
      record = S.t > (sv.endlessBest[m.id] || 0);
      if (record) sv.endlessBest[m.id] = Math.floor(S.t);
      sv.stats.endlessBest = Math.max(sv.stats.endlessBest, Math.floor(S.t));
    } else if (!win && !quit) {
      record = S.t > (sv.best[m.id] || 0) && !sv.cleared[m.id];
      if (record) sv.best[m.id] = Math.floor(S.t);
    }
    Save.write();
    Sfx.music(null);
    Sfx.play(win ? 'win' : 'lose');
    releaseJoy();
    hooks.over({ win, quit, first, record, time: S.t, kills: S.kills, lv: S.p.lv, found, killGold, bonus, gold, map: m, endless: S.endless, evo: S.evoRun, weapons: S.weapons, passives: S.passives });
  }

  /* ───────── 대장 젤리 ───────── */
  function eshot(x, y, a, sp, dmg, col) { S.eshots.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 9, dmg, life: 7, col: col || '#FF4D8D' }); }
  function startPattern(e, name, ang) {
    const b = e.boss, p = S.p;
    if (name === 'charge') { b.state = 'charge_t'; b.pt = 0.9; b.ang = ang; }
    else if (name === 'radial') { b.state = 'radial'; b.n = b.fin ? 3 : 2; b.sub = 0.2; }
    else if (name === 'summon') {
      const en = S.map.enemies[0], n = b.fin ? 10 : 6;
      for (let i = 0; i < n; i++) { const a = i * TAU / n; mkEnemy(en.a, en.c, e.x + Math.cos(a) * (e.r + 40), e.y + Math.sin(a) * (e.r + 40)); }
      ring(e.x, e.y, e.r + 60, e.col, 0.4, 8); Sfx.play('pop');
      b.state = 'walk'; b.pt = 2.6;
    } else if (name === 'aimed') { b.state = 'aimed'; b.n = b.fin ? 7 : 4; b.sub = 0.4; }
    else if (name === 'spiral') { b.state = 'spiral'; b.pt = 2.4; b.sub = 0; b.ang = rand() * TAU; }
    else if (name === 'slam') {
      b.state = 'slam'; b.dur = b.pt = 1.0; b.sx = e.x; b.sy = e.y; b.tx = p.x; b.ty = p.y;
      S.zones.push({ k: 'warn', hostile: true, x: p.x, y: p.y, r: e.r * 2.2, delay: 1.0, max: 1.0, dmg: e.dmg * 1.5 });
    }
  }
  function bossAI(e, dt, dx, dy, dist) {
    const b = e.boss, sp = e.spd * (e.slowT > 0 ? 1 - e.slow : 1);
    b.pt -= dt;
    if (b.state === 'walk') {
      if (dist > e.r) { e.x += dx * sp * dt; e.y += dy * sp * dt; }
      if (b.pt <= 0) startPattern(e, b.patterns[b.pi++ % b.patterns.length], Math.atan2(dy, dx));
    } else if (b.state === 'charge_t') {
      if (b.pt <= 0) { b.state = 'charge'; b.pt = 0.8; Sfx.play('boom'); }
    } else if (b.state === 'charge') {
      e.x += Math.cos(b.ang) * 540 * dt; e.y += Math.sin(b.ang) * 540 * dt;
      if (rand() < 0.5) S.fx.push({ k: 'dot', x: e.x, y: e.y + e.r * 0.5, vx: 0, vy: 0, life: 0.3, max: 0.3, size: 12, col: e.col });
      if (b.pt <= 0) { b.state = 'walk'; b.pt = 2.0; }
    } else if (b.state === 'radial') {
      b.sub -= dt;
      if (b.sub <= 0) {
        const n = b.fin ? 16 : 11, off = rand() * TAU;
        for (let i = 0; i < n; i++) eshot(e.x, e.y, off + i * TAU / n, 165, e.dmg * 0.7);
        Sfx.play('shoot'); b.sub = 0.6;
        if (--b.n <= 0) { b.state = 'walk'; b.pt = 2.2; }
      }
    } else if (b.state === 'aimed') {
      b.sub -= dt;
      if (b.sub <= 0) {
        eshot(e.x, e.y, Math.atan2(dy, dx) + rnd(-0.12, 0.12), 235, e.dmg * 0.7);
        Sfx.play('shoot'); b.sub = 0.2;
        if (--b.n <= 0) { b.state = 'walk'; b.pt = 2.2; }
      }
    } else if (b.state === 'spiral') {
      b.sub -= dt;
      if (b.sub <= 0) { b.sub = 0.1; b.ang += 0.42; eshot(e.x, e.y, b.ang, 175, e.dmg * 0.6); eshot(e.x, e.y, b.ang + Math.PI, 175, e.dmg * 0.6); }
      if (b.pt <= 0) { b.state = 'walk'; b.pt = 2.2; }
    } else if (b.state === 'slam') {
      const k = Math.min(1, 1 - b.pt / b.dur);
      e.x = b.sx + (b.tx - b.sx) * k; e.y = b.sy + (b.ty - b.sy) * k; e.z = Math.sin(k * Math.PI) * 150;
      if (b.pt <= 0) { e.z = 0; b.state = 'walk'; b.pt = 2.0; S.shake = 14; Sfx.play('boom'); }
    }
  }

  /* ───────── 매 순간 ───────── */
  function update(dt) {
    const p = S.p, st = p.st;
    S.t += dt;

    // 움직이기
    let mx = input.x, my = input.y;
    if (keys.ArrowLeft || keys.KeyA) mx -= 1;
    if (keys.ArrowRight || keys.KeyD) mx += 1;
    if (keys.ArrowUp || keys.KeyW) my -= 1;
    if (keys.ArrowDown || keys.KeyS) my += 1;
    if (debug.bot) [mx, my] = botInput();
    const mm = Math.hypot(mx, my);
    if (mm > 1) { mx /= mm; my /= mm; }
    p.moving = mm > 0.05;
    if (p.moving) {
      p.fx = mx / mm; p.fy = my / mm;
      if (Math.abs(mx) > 0.1) p.flip = mx < 0;
      p.x += mx * st.speed * dt; p.y += my * st.speed * dt;
    }
    if (S.arena) {
      const ax = p.x - S.arena.x, ay = p.y - S.arena.y, ad = Math.hypot(ax, ay), lim = S.arena.r - 20;
      if (ad > lim) { p.x = S.arena.x + ax / ad * lim; p.y = S.arena.y + ay / ad * lim; }
    }
    if (p.inv > 0) p.inv -= dt;
    if (st.regen && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + st.regen * dt);
    S.cam.x += (p.x - S.cam.x) * Math.min(1, dt * 12); S.cam.y += (p.y - S.cam.y) * Math.min(1, dt * 12);

    if (S.won) { // 마지막 대장을 물리친 뒤 잠깐의 기쁨: 떨어진 것을 모두 끌어온다
      S.winT -= dt;
      for (const k of S.picks) k.mag = true;
      updatePicks(dt); updateFx(dt);
      if (S.pending > 0 && !S.modal) offerLevel();
      if (S.winT <= 0 && !S.modal && !S.picks.length) finish(true);
      else if (S.winT < -4 && !S.modal) finish(true);
      return;
    }

    // 젤리 나오기
    spawnWave(dt);
    if (S.evI < S.events.length && S.t >= S.events[S.evI].t) { if (!S.boss) spawnEvent(S.events[S.evI].type); S.evI++; }
    else if (S.evI >= S.events.length && S.endless && S.t > S.map.dur) { S.events.push({ t: S.t + 45, type: S.evI % 2 ? 'rush' : 'ring' }); }
    if (!S.boss) {
      S.eliteT -= dt;
      if (S.eliteT <= 0) { S.eliteT = 55; spawnElite(); }
      if (S.t >= S.nextBoss) spawnBoss();
    }
    S.crateT -= dt;
    if (S.crateT <= 0) {
      S.crateT = rnd(11, 17);
      if (S.crates.length < 4) { const a = rand() * TAU, d = rnd(260, 430); S.crates.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, t: 0 }); }
    }
    if (S.map.hazard) {
      S.hazardT -= dt;
      if (S.hazardT <= 0) {
        S.hazardT = rnd(3.5, 6.5);
        S.zones.push({ k: 'warn', hostile: true, meteor: true, x: p.x + rnd(-140, 140) + p.fx * (p.moving ? 90 : 0), y: p.y + rnd(-140, 140) + p.fy * (p.moving ? 90 : 0), r: 72, delay: 1.5, max: 1.5, dmg: 14 * S.map.dmgMul });
      }
    }

    updateEnemies(dt);
    buildGrid();
    separate();
    for (const w of S.weapons) Weapons.update(w, dt);
    updateShots(dt);
    updateZones(dt);

    // 젤리가 쏜 것
    for (let i = S.eshots.length - 1; i >= 0; i--) {
      const b = S.eshots[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      const dx = b.x - p.x, dy = b.y - p.y;
      if (dx * dx + dy * dy < (b.r + 13) * (b.r + 13)) { damagePlayer(b.dmg); b.life = 0; }
      if (b.life <= 0) { S.eshots[i] = S.eshots[S.eshots.length - 1]; S.eshots.pop(); }
    }
    // 선물 상자
    for (let i = S.crates.length - 1; i >= 0; i--) {
      const c = S.crates[i], dx = c.x - p.x, dy = c.y - p.y, d2 = dx * dx + dy * dy;
      c.t += dt;
      if (d2 < 34 * 34) { breakCrate(c); S.crates.splice(i, 1); }
      else if (d2 > 1500 * 1500) S.crates.splice(i, 1);
    }
    updatePicks(dt);
    updateFx(dt);

    if (S.over) return;
    if (S.pending > 0 && !S.modal) offerLevel();
    S.hudT -= dt;
    if (S.hudT <= 0) { S.hudT = 0.1; hooks.hud(S); }
  }

  function updateEnemies(dt) {
    const p = S.p, far = Math.hypot(vw, vh) * 0.75 + 220;
    let j = 0;
    for (let i = 0; i < S.enemies.length; i++) {
      const e = S.enemies[i];
      if (e.dead) continue;
      S.enemies[j++] = e;
      e.t += dt;
      if (e.flash > 0) e.flash -= dt;
      let dx = p.x - e.x, dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      dx /= dist; dy /= dist;
      if (e.kx || e.ky) {
        e.x += e.kx * dt; e.y += e.ky * dt;
        const k = Math.pow(0.002, dt); e.kx *= k; e.ky *= k;
        if (Math.abs(e.kx) + Math.abs(e.ky) < 4) e.kx = e.ky = 0;
      }
      if (e.freeze > 0) { e.freeze -= dt; continue; }
      let sp = e.spd;
      if (e.slowT > 0) { e.slowT -= dt; sp *= 1 - e.slow; }
      if (e.ai === 'boss') bossAI(e, dt, dx, dy, dist);
      else if (e.ai === 'chase') { e.x += dx * sp * dt; e.y += dy * sp * dt; }
      else if (e.ai === 'zigzag') {
        const w = Math.sin(e.t * 4 + e.ph) * 0.9;
        e.x += (dx - dy * w) * sp * dt; e.y += (dy + dx * w) * sp * dt;
      } else if (e.ai === 'shoot') {
        if (dist > 270) { e.x += dx * sp * dt; e.y += dy * sp * dt; } else if (dist < 190) { e.x -= dx * sp * 0.6 * dt; e.y -= dy * sp * 0.6 * dt; }
        e.stT -= dt;
        if (e.stT <= 0 && dist < 420) { e.stT = 2.8; eshot(e.x, e.y, Math.atan2(dy, dx), 190, e.dmg, '#FF7A3D'); }
      } else if (e.ai === 'explode') {
        if (e.st === 0) {
          e.x += dx * sp * dt; e.y += dy * sp * dt;
          if (dist < 62) { e.st = 1; e.stT = 0.75; S.zones.push({ k: 'warn', hostile: true, x: e.x, y: e.y, r: 84, delay: 0.75, max: 0.75, dmg: e.dmg, owner: e }); }
        } else { e.stT -= dt; e.flash = Math.sin(e.stT * 40) > 0 ? 0.05 : 0; if (e.stT <= 0) { addGem(e.x, e.y, e.xp); S.kills++; kill(e, true); } }
      } else if (e.ai === 'dash') {
        e.stT -= dt;
        if (e.st === 0) { e.x += dx * sp * dt; e.y += dy * sp * dt; if (e.stT <= 0 && dist < 380) { e.st = 1; e.stT = 0.5; e.vx = dx; e.vy = dy; } }
        else if (e.st === 1) { e.x += rnd(-1.5, 1.5); if (e.stT <= 0) { e.st = 2; e.stT = 0.5; } }
        else { e.x += e.vx * 400 * dt; e.y += e.vy * 400 * dt; if (e.stT <= 0) { e.st = 0; e.stT = rnd(2.2, 3.6); } }
      } else if (e.ai === 'rush') {
        e.x += e.vx * dt; e.y += e.vy * dt; e.life -= dt;
        if (e.life <= 0) { kill(e, true); continue; }
      }
      if (dist < e.r + 13 && e.z < 30) damagePlayer(e.dmg);
      if (dist > far && !e.boss && e.ai !== 'rush') { const [x, y] = spawnPos(); e.x = x; e.y = y; }
    }
    S.enemies.length = j;
    S.sortT -= dt;
    if (S.sortT <= 0) { S.sortT = 0.3; S.enemies.sort((a, b) => a.y - b.y); }
  }
  // 서로 겹치지 않게 살짝 밀어내기
  function separate() {
    for (const e of S.enemies) {
      if (e.boss || e.ai === 'rush') continue;
      forNear(e.x, e.y, e.r * 0.8, (o) => {
        if (o.id <= e.id || o.boss) return;
        const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy) || 0.01, ov = (e.r + o.r) * 0.82 - d;
        if (ov > 0) { const k = ov * 0.25 / d; e.x -= dx * k; e.y -= dy * k; o.x += dx * k; o.y += dy * k; }
      });
    }
  }

  function addShot(o) {
    const s = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, r: 10, dmg: 1, pierce: 1, life: 2.2, size: 10, rot: 0, spin: 0, hit: null, dead: false, key: 's' + uid++ }, o);
    if (!s.hitCd) s.hit = new Set();
    s.rot = Math.atan2(s.vy, s.vx);
    s.spr = Art.shot(s.kind, s.size);
    S.shots.push(s);
    return s;
  }
  function updateShots(dt) {
    const p = S.p, hx = vw / 2, hy = vh / 2;
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i];
      s.life -= dt;
      if (s.boom) { // 부메랑: 느려졌다가 나에게 돌아온다
        s.bt += dt;
        if (!s.back) {
          const k = Math.max(0, 1 - s.bt / s.bT);
          s.x += s.vx * k * dt * 2; s.y += s.vy * k * dt * 2;
          if (k <= 0) s.back = true;
        } else {
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1, v = Math.min(s.speed * 1.3, (s.bt - s.bT) * s.speed * 3 + 80);
          s.x += dx / d * v * dt; s.y += dy / d * v * dt;
          if (d < 26) s.dead = true;
        }
      } else {
        if (s.homing) {
          if (!s.target || s.target.dead) s.target = nearest(s.x, s.y, 480);
          if (s.target) {
            const want = Math.atan2(s.target.y - s.y, s.target.x - s.x), cur = Math.atan2(s.vy, s.vx);
            let da = want - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
            const na = cur + Math.max(-s.homing * dt, Math.min(s.homing * dt, da)), v = Math.hypot(s.vx, s.vy);
            s.vx = Math.cos(na) * v; s.vy = Math.sin(na) * v;
          }
        }
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.bounces != null) { // 공은 화면 끝에서도 튕긴다
          if (s.x < S.cam.x - hx + s.r && s.vx < 0 || s.x > S.cam.x + hx - s.r && s.vx > 0) s.vx = -s.vx;
          if (s.y < S.cam.y - hy + s.r && s.vy < 0 || s.y > S.cam.y + hy - s.r && s.vy > 0) s.vy = -s.vy;
        }
      }
      if (s.spin) s.rot += s.spin * dt; else if (!s.boom) s.rot = Math.atan2(s.vy, s.vx);
      if (s.trail && rand() < 0.5 && S.fx.length < 240) S.fx.push({ k: 'dot', x: s.x, y: s.y, vx: 0, vy: 0, life: 0.25, max: 0.25, size: s.size * 0.5, col: s.trail });

      forNear(s.x, s.y, s.r, (e) => {
        if (s.hitCd) { if (!canHit(e, s.key, s.hitCd)) return; }
        else if (s.bounces != null) { if (e.id === s.lastId) return; }
        else { if (s.hit.has(e.id)) return; s.hit.add(e.id); }
        const v = Math.hypot(s.vx, s.vy) || 1;
        hurt(e, s.dmg, { knock: s.knock || 40, dx: s.vx / v, dy: s.vy / v, freeze: s.freeze });
        if (s.freeze) Sfx.play('ice');
        if (s.rocket) { s.dead = true; return true; }
        if (s.explode && (s.explodeEach || !s.exploded)) { s.exploded = true; explode(s.x, s.y, s.explode, s.dmg * 0.6, { col: s.boomCol }); }
        if (s.bounces != null) {
          s.lastId = e.id;
          if (--s.bounces < 0) { s.dead = true; return true; }
          const t = nearest(s.x, s.y, 380, e.id), sp = Math.hypot(s.vx, s.vy), a = t ? Math.atan2(t.y - s.y, t.x - s.x) : rand() * TAU;
          s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp;
          return true;
        }
        if (!s.hitCd && --s.pierce <= 0) { s.dead = true; return true; }
      });
      if (s.life <= 0) s.dead = true;
      if (s.dead) {
        if (s.rocket) {
          explode(s.x, s.y, s.radius, s.dmg, { col: s.boomCol });
          if (s.sparks) for (let k = 0; k < s.sparks; k++) { const a = k * TAU / s.sparks + rand(); addShot({ kind: 'spark', x: s.x, y: s.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, r: 9, size: 8, dmg: s.dmg * 0.4, pierce: 3, life: 0.6, spin: 10 }); }
        }
        S.shots[i] = S.shots[S.shots.length - 1]; S.shots.pop();
      }
    }
  }

  function updateZones(dt) {
    const p = S.p;
    for (let i = S.zones.length - 1; i >= 0; i--) {
      const z = S.zones[i];
      if (z.delay > 0) {
        z.delay -= dt;
        if (z.delay > 0) continue;
        if (z.hostile) { // 젤리 쪽 공격: 미리 보여 준 자리에 떨어진다
          if (z.owner && z.owner.freeze > 0) { z.delay = 0.1; continue; }
          const dx = p.x - z.x, dy = p.y - z.y;
          if (dx * dx + dy * dy < (z.r + 8) * (z.r + 8)) damagePlayer(z.dmg);
          S.fx.push({ k: 'boom', x: z.x, y: z.y, r: z.r, col: '#FF6B4A', life: 0.32, max: 0.32 });
          burst(z.x, z.y, '#FF9F1C', 8, 240);
          if (onScreen(z.x, z.y)) { Sfx.play('boom'); if (Save.data.opt.shake) S.shake = Math.max(S.shake, 6); }
          S.zones.splice(i, 1); continue;
        }
        // 내 쪽: 떨어지는 순간
        explode(z.x, z.y, z.r, z.dmg, { col: z.col, knock: 60, quiet: z.k === 'puddle' });
        if (z.k === 'puddle') Sfx.play('splash');
        if (!z.dur) { S.zones.splice(i, 1); continue; }
        z.life = z.dur; z.tickT = 0.5;
        continue;
      }
      z.life -= dt; z.tickT -= dt;
      if (z.tickT <= 0) {
        z.tickT = 0.5;
        forNear(z.x, z.y, z.r, (e) => { hurt(e, z.dmg * 0.3, z.slow ? { slow: z.slow, slowT: 0.7 } : null); });
      }
      if (z.life <= 0) S.zones.splice(i, 1);
    }
  }

  function updatePicks(dt) {
    const p = S.p, mr = p.st.magnet;
    for (let i = S.picks.length - 1; i >= 0; i--) {
      const k = S.picks[i];
      k.t += dt;
      const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1;
      if (!k.mag && d < mr && k.type !== 'chest') k.mag = true;
      if (k.mag) { const v = Math.min(900, 380 + (k.mt = (k.mt || 0) + dt) * 900); k.x += dx / d * v * dt; k.y += dy / d * v * dt; }
      if (d < (k.type === 'chest' ? 34 : 24)) {
        S.picks[i] = S.picks[S.picks.length - 1]; S.picks.pop();
        collect(k);
      }
    }
  }
  function updateFx(dt) {
    for (let i = S.fx.length - 1; i >= 0; i--) {
      const f = S.fx[i];
      f.life -= dt;
      if (f.vx || f.vy) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; }
      if (f.life <= 0) { S.fx[i] = S.fx[S.fx.length - 1]; S.fx.pop(); }
    }
    for (let i = S.texts.length - 1; i >= 0; i--) {
      const t = S.texts[i];
      t.life -= dt; t.y -= 42 * dt;
      if (t.life <= 0) { S.texts[i] = S.texts[S.texts.length - 1]; S.texts.pop(); }
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 40);
    if (S.flash > 0) S.flash -= dt;
    if (S.white > 0) S.white -= dt;
  }

  // 시험용 자동 조종: 젤리를 피하고 가까운 보석을 줍는다
  function botInput() {
    const p = S.p;
    let ax = 0, ay = 0;
    for (const e of S.enemies) {
      const dx = p.x - e.x, dy = p.y - e.y, d2 = dx * dx + dy * dy, R = 170 + e.r;
      if (d2 < R * R) { const d = Math.sqrt(d2) || 1; ax += dx / d * (R - d) * 2; ay += dy / d * (R - d) * 2; }
    }
    for (const b of S.eshots) { const dx = p.x - b.x, dy = p.y - b.y, d2 = dx * dx + dy * dy; if (d2 < 120 * 120) { const d = Math.sqrt(d2) || 1; ax += dx / d * 150; ay += dy / d * 150; } }
    for (const z of S.zones) if (z.hostile) { const dx = p.x - z.x, dy = p.y - z.y, d = Math.hypot(dx, dy) || 1; if (d < z.r + 40) { ax += dx / d * 400; ay += dy / d * 400; } }
    let best = null, bd = 1e9;
    for (const k of S.picks) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; best = k; } }
    if (best) { ax += (best.x - p.x) / bd * 90; ay += (best.y - p.y) / bd * 90; }
    if (S.arena) { const dx = S.arena.x - p.x, dy = S.arena.y - p.y, d = Math.hypot(dx, dy); if (d > S.arena.r - 160) { ax += dx / d * 300; ay += dy / d * 300; } }
    const m = Math.hypot(ax, ay);
    return m > 20 ? [ax / m, ay / m] : [0, 0];
  }

  /* ───────── 그리기 ───────── */
  function hash(x, y) {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }
  function render() {
    if (!S) return;
    const p = S.p, k = scale * dpr, c = ctx;
    const shk = Save.data.opt.shake ? S.shake : 0;
    const ox = (vw / 2 - S.cam.x) * k + (shk ? rnd(-shk, shk) * dpr : 0), oy = (vh / 2 - S.cam.y) * k + (shk ? rnd(-shk, shk) * dpr : 0);
    c.setTransform(k, 0, 0, k, ox, oy);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const L = S.cam.x - vw / 2 - 30, T = S.cam.y - vh / 2 - 30, Rr = L + vw + 60, Bb = T + vh + 60;

    // 바닥
    c.fillStyle = groundPat; c.fillRect(L, T, vw + 60, vh + 60);
    const PC = 170, th = S.map.theme;
    for (let cx = Math.floor(L / PC); cx <= Math.floor(Rr / PC); cx++) for (let cy = Math.floor(T / PC); cy <= Math.floor(Bb / PC); cy++) {
      const h = hash(cx, cy);
      if (h % 100 < 24) Art.put(c, Art.prop(th, (h >>> 8) % 3), cx * PC + 30 + (h >>> 12) % 110, cy * PC + 30 + (h >>> 20) % 110);
    }

    // 울타리
    if (S.arena) {
      const a = S.arena;
      c.beginPath(); c.arc(a.x, a.y, a.r, 0, TAU);
      c.lineWidth = 14; c.strokeStyle = Art.OUT; c.stroke();
      c.lineWidth = 8; c.strokeStyle = '#FFD23F'; c.setLineDash([26, 22]); c.lineDashOffset = -S.t * 30; c.stroke(); c.setLineDash([]);
    }

    // 바닥에 깔리는 것
    for (const z of S.zones) drawZone(c, z);
    for (const w of S.weapons) Weapons.draw(c, w, 'under');

    // 줍는 것
    for (const cr of S.crates) { shadow(c, cr.x, cr.y + 12, 16); Art.put(c, Art.pickup('crate'), cr.x, cr.y + Math.sin(cr.t * 3) * 2, 1.25); }
    for (const q of S.picks) {
      if (q.x < L || q.x > Rr || q.y < T || q.y > Bb) continue;
      const bob = Math.sin(q.t * 4) * 2;
      if (q.type === 'gem') Art.put(c, Art.pickup('gem', q.tier), q.x, q.y + bob);
      else { shadow(c, q.x, q.y + 12, 11); Art.put(c, Art.pickup(q.type), q.x, q.y + bob - 2, q.type === 'chest' ? 1.4 : 1.15); }
    }

    // 젤리와 수호대원 (아래쪽에 있는 것이 앞에 보이게)
    let drewP = false;
    for (const e of S.enemies) {
      if (!drewP && e.y > p.y) { drawPlayer(c); drewP = true; }
      if (e.x < L - 60 || e.x > Rr + 60 || e.y < T - 60 || e.y > Bb + 160) continue;
      drawEnemy(c, e);
    }
    if (!drewP) drawPlayer(c);

    for (const w of S.weapons) Weapons.draw(c, w, 'over');
    for (const s of S.shots) Art.put(c, s.spr, s.x, s.y, 1, s.rot);
    for (const b of S.eshots) { Art.circ(c, b.x, b.y, b.r, b.col, 3); Art.circ(c, b.x, b.y, b.r * 0.45, '#fff', 0); }

    // 반짝이
    for (const f of S.fx) {
      const a = Math.max(0, f.life / f.max);
      if (f.k === 'dot') { c.globalAlpha = a; Art.circ(c, f.x, f.y, f.size * (0.5 + a * 0.5), f.col, 0); }
      else if (f.k === 'star') { c.globalAlpha = a; Art.star(c, f.x, f.y, f.size * 1.3, f.col, 0, 4, 0.45, f.life * 8); }
      else if (f.k === 'ring') { c.globalAlpha = a; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - a * 0.6), 0, TAU); c.lineWidth = f.lw * a + 1; c.strokeStyle = f.col; c.stroke(); }
      else if (f.k === 'boom') { c.globalAlpha = a * 0.75; Art.circ(c, f.x, f.y, f.r * (1 - a * 0.45), f.col, 0); c.globalAlpha = a; Art.circ(c, f.x, f.y, f.r * (1 - a * 0.45) * 0.6, '#fff', 0); }
      else if (f.k === 'bolt') { c.globalAlpha = a; Art.line(c, f.pts, Art.OUT, 9); Art.line(c, f.pts, f.col, 5); Art.line(c, f.pts, '#fff', 2); }
      else if (f.k === 'snow') { c.globalAlpha = a; Art.star(c, f.x, f.y, f.size, '#fff', 0, 6, 0.4, f.life * 3); }
    }
    c.globalAlpha = 1;

    // 피해 숫자
    c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = Art.OUT;
    for (const t of S.texts) {
      c.globalAlpha = Math.min(1, t.life * 3);
      c.font = `${t.crit ? 24 : t.heal ? 22 : 17}px Jua, sans-serif`;
      c.fillStyle = t.heal ? '#7CF5A6' : t.crit ? '#FFD23F' : '#fff';
      c.strokeText(t.s, t.x, t.y); c.fillText(t.s, t.x, t.y);
    }
    c.globalAlpha = 1;

    // 화면에 고정된 것
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (th === 'forest' || th === 'space') {
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      g.addColorStop(0, 'rgba(20,10,50,0)'); g.addColorStop(1, 'rgba(20,10,50,0.55)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    // 화면 밖 보물 상자 알림
    for (const q of S.picks) if (q.type === 'chest' && !onScreen(q.x, q.y, -20)) {
      const a = Math.atan2(q.y - S.cam.y, q.x - S.cam.x), ex = W / 2 - 46, ey = H / 2 - 46;
      const m = Math.min(ex / Math.abs(Math.cos(a) || 0.001), ey / Math.abs(Math.sin(a) || 0.001));
      const x = W / 2 + Math.cos(a) * m, y = H / 2 + Math.sin(a) * m;
      Art.circ(c, x, y, 22, '#FFD23F', 3); Art.put(c, Art.pickup('chest'), x, y + 2, 0.9);
      c.save(); c.translate(x + Math.cos(a) * 28, y + Math.sin(a) * 28); c.rotate(a); Art.poly(c, [8, 0, -4, -7, -4, 7], '#FFD23F', 2.5); c.restore();
    }
    if (S.flash > 0) { c.fillStyle = `rgba(255,60,90,${Math.min(0.35, S.flash)})`; c.fillRect(0, 0, W, H); }
    if (S.white > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(0.8, S.white)})`; c.fillRect(0, 0, W, H); }
  }
  function shadow(c, x, y, r) { c.globalAlpha = 0.18; Art.ell(c, x, y, r, r * 0.38, '#1a1035', 0); c.globalAlpha = 1; }
  function drawEnemy(c, e) {
    const sq = e.freeze > 0 ? 0 : Math.sin(e.t * 8 + e.ph) * 0.07, sc = e.r / e.d.r;
    if (e.boss) {
      const b = e.boss;
      if (b.state === 'charge_t') { c.globalAlpha = 0.3; c.save(); c.translate(e.x, e.y); c.rotate(b.ang); c.fillStyle = '#FF3C5A'; c.fillRect(0, -e.r, 460, e.r * 2); c.restore(); c.globalAlpha = 1; }
      shadow(c, e.x, e.y + e.r * 0.9, e.r * (1 - e.z / 400));
      Art.put(c, e.flash > 0 ? Art.boss(e.col, b.fin ? S.map.boss.hat : 'mini', e.r, 'w') : e.spr, e.x, e.y - e.z - e.r * 0.25, 1, 0, 1 + sq, 1 - sq);
      return;
    }
    if (e.elite) { c.globalAlpha = 0.5; Art.ell(c, e.x, e.y + e.r * 0.8, e.r * 1.25, e.r * 0.5, '#FFD23F', 0); c.globalAlpha = 1; }
    else shadow(c, e.x, e.y + e.r * 0.85, e.r * 0.9);
    const spr = e.flash > 0 ? Art.enemy(e.d.shape, e.col, S.map.theme, e.d.r, 'w') : e.freeze > 0 ? Art.enemy(e.d.shape, e.col, S.map.theme, e.d.r, 'f') : e.spr;
    if (e.a === 'ghost') c.globalAlpha = 0.82;
    Art.put(c, spr, e.x, e.y, sc, 0, 1 + sq, 1 - sq);
    c.globalAlpha = 1;
    if (e.elite) { // 체력 줄
      const w = e.r * 1.6;
      Art.rr(c, e.x - w / 2, e.y - e.r - 16, w, 7, 3.5, '#2b2350', 0); Art.rr(c, e.x - w / 2 + 1.5, e.y - e.r - 14.5, (w - 3) * Math.max(0, e.hp / e.maxHp), 4, 2, '#FFD23F', 0);
    }
  }
  function drawPlayer(c) {
    const p = S.p;
    shadow(c, p.x, p.y + 20, 17);
    if (p.shield) { c.globalAlpha = 0.5; Art.circ(c, p.x, p.y - 4, 34, '#FFD6EC', 3); c.globalAlpha = 1; }
    if (p.inv > 0 && Math.sin(S.t * 40) > 0) c.globalAlpha = 0.45;
    c.save(); c.translate(p.x, p.y + 20);
    Art.hero(c, S.hero, S.t, p.moving, p.flip, 1);
    c.restore();
    c.globalAlpha = 1;
    // 체력 줄
    const w = 46, r = Math.max(0, p.hp / p.maxHp);
    Art.rr(c, p.x - w / 2, p.y + 27, w, 8, 4, '#2b2350', 0);
    if (r > 0) Art.rr(c, p.x - w / 2 + 1.5, p.y + 28.5, (w - 3) * r, 5, 2.5, r > 0.5 ? '#5BE36B' : r > 0.25 ? '#FFD23F' : '#FF5C7A', 0);
  }
  function drawZone(c, z) {
    if (z.hostile) {
      const k = 1 - z.delay / z.max;
      c.globalAlpha = 0.22; Art.circ(c, z.x, z.y, z.r, '#FF3C5A', 0);
      c.globalAlpha = 0.45; Art.circ(c, z.x, z.y, z.r * k, '#FF3C5A', 0);
      c.globalAlpha = 1; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.lineWidth = 4; c.strokeStyle = '#FF3C5A'; c.setLineDash([12, 10]); c.stroke(); c.setLineDash([]);
      if (z.meteor) { const y = z.y - (1 - k) * 620; Art.circ(c, z.x, y, 26, S.map.theme === 'space' ? '#8E6CFF' : '#8C4A3C', 3); Art.circ(c, z.x - 8, y - 6, 6, S.map.theme === 'space' ? '#C9B6FF' : '#FF8A3D', 0); }
      return;
    }
    if (z.delay > 0) { // 날아오는 중
      const k = 1 - z.delay / z.max;
      c.globalAlpha = 0.25; Art.circ(c, z.x, z.y, z.r * (0.4 + k * 0.6), z.col, 0); c.globalAlpha = 1;
      if (z.k === 'star') { const y = z.y - (1 - k) * 520, x = z.x - (1 - k) * 160; Art.line(c, [x - 50, y - 160, x, y], '#FFF3A3', 7); Art.put(c, Art.shot('star', z.big ? 20 : 16), x, y, 1, S.t * 8); }
      else { const x = z.sx + (z.x - z.sx) * k, y = z.sy + (z.y - z.sy) * k - Math.sin(k * Math.PI) * 130; Art.put(c, Art.shot(z.big ? 'kballoon' : 'balloon', z.big ? 18 : 12), x, y, 1, k * 6); }
      return;
    }
    const a = Math.min(1, z.life * 2);
    if (z.k === 'puddle') {
      c.globalAlpha = 0.4 * a; Art.circ(c, z.x, z.y, z.r, '#5BC0EB', 0);
      c.globalAlpha = 0.7 * a; c.beginPath(); c.arc(z.x, z.y, z.r, 0, TAU); c.lineWidth = 4; c.strokeStyle = '#BFE9FF'; c.stroke();
      Art.ell(c, z.x - z.r * 0.3, z.y - z.r * 0.3, z.r * 0.22, z.r * 0.1, '#fff', 0, -0.4);
    } else {
      c.globalAlpha = 0.35 * a; Art.circ(c, z.x, z.y, z.r, '#FFB020', 0);
      c.globalAlpha = 0.9 * a;
      for (let i = 0; i < 5; i++) { const an = i * TAU / 5 + S.t * 1.5; Art.star(c, z.x + Math.cos(an) * z.r * 0.55, z.y + Math.sin(an) * z.r * 0.55, 7 + Math.sin(S.t * 9 + i) * 2, '#FFF3A3', 0, 4, 0.4); }
    }
    c.globalAlpha = 1;
  }

  function loop(ts) {
    if (!S) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    if (!S.paused) for (let i = 0; i < debug.speed && S && !S.paused; i++) update(dt);
    render();
  }

  function pause() { if (S && !S.modal && !S.over) { S.paused = true; S.modal = 'pause'; releaseJoy(); return true; } return false; }
  function resume() { if (S && S.modal === 'pause') { S.modal = null; S.paused = false; lastTs = 0; } }
  function quit() { if (S) { S.modal = null; finish(false, true); } }

  const api = {
    get S() { return S; }, get vw() { return vw; }, get vh() { return vh; },
    rand, rnd, pick, TAU, hurt, forNear, nearest, strongest, randomOnScreen, onScreen, canHit, explode, addShot, burst, ring, addPick,
  };
  return { init, start, stop, pause, resume, quit, choose, reroll, closeModal, api, debug, get state() { return S; } };
})();
