/*
 * 뿅뿅 수호대 — 무기 동작
 * 무기는 종류(type)마다 움직이는 방식이 다르다. 숫자는 data.js에 있고 여기서는 동작만 다룬다.
 *   shot 쏘기 · boomerang 돌아오기 · bounce 튕기기 · rocket 따라가서 터지기 · orbit 둘레 돌기
 *   aura 내 둘레 · strike 번개 · fall 하늘에서 떨어지기 · lob 던져서 웅덩이 · beam 빛줄기 · minion 곁을 나는 친구
 */
'use strict';
const Weapons = (() => {
  let A; // Game.api
  const TAU = Math.PI * 2;

  function stats(def, lv) {
    const s = Object.assign({}, def.base);
    for (let i = 0; i < lv - 1 && def.ups && i < def.ups.length; i++) {
      const u = def.ups[i];
      for (const k in u) {
        if (k.endsWith('P')) { const b = k.slice(0, -1); s[b] += def.base[b] * u[k] / 100; }
        else s[k] = (s[k] || 0) + u[k];
      }
    }
    return s;
  }
  function restat(w) { w.st = stats(w.def, w.lv); }
  function create(id) {
    const w = { id, def: DATA.WEAPONS[id], lv: 1, st: null, key: 'w' + id, cdT: 0.4, t: 0, tk: 0, ang: 0, on: false, q: 0, qT: 0, n: 0, lastA: 0, parts: [], stormT: 3, sT: 0, R: 0 };
    restat(w);
    return w;
  }

  /* ── 쏘기 ── */
  function aim(st, p) {
    if (st.target === 'facing') return Math.atan2(p.fy, p.fx);
    const e = st.target === 'strong' ? A.strongest(p.x, p.y) : A.nearest(p.x, p.y, 560);
    return e ? Math.atan2(e.y - p.y, e.x - p.x) : null;
  }
  function fireOne(w, a) {
    const S = A.S, p = S.p, st = w.st, P = p.st;
    if (a == null) a = w.lastA;
    w.lastA = a;
    if (st.jitter) a += A.rnd(-st.jitter, st.jitter);
    const size = st.size * Math.sqrt(P.area), sp = st.speed * P.pspeed;
    A.addShot({
      kind: st.kind === 'rdrop' ? 'rdrop' + (w.n++ % 6) : st.kind, x: p.x, y: p.y - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: size, size, dmg: st.dmg * P.might, pierce: st.pierce, life: 1.6, spin: st.spin || 0, knock: st.knock,
      freeze: st.freeze ? st.freeze * P.dur : 0, explode: st.explode ? st.explode * P.area : 0, boomCol: '#FF9F1C',
    });
  }
  function storm(w) {
    const S = A.S, st = w.st, P = S.p.st;
    for (const e of S.enemies) if (!e.dead && A.onScreen(e.x, e.y, 30)) A.hurt(e, st.stormDmg * P.might, { freeze: st.stormFreeze * P.dur });
    S.white = Math.max(S.white, 0.3);
    for (let i = 0; i < 40; i++) S.fx.push({ k: 'snow', x: S.cam.x + A.rnd(-A.vw / 2, A.vw / 2), y: S.cam.y + A.rnd(-A.vh / 2, A.vh / 2), vx: A.rnd(-60, 60), vy: A.rnd(40, 160), life: A.rnd(0.5, 1.1), max: 1.1, size: A.rnd(5, 10) });
    Sfx.play('ice');
  }
  const T = {};
  T.shot = (w, dt, S, p, st, P) => {
    if (st.storm) { w.stormT -= dt; if (w.stormT <= 0) { w.stormT = st.storm * P.cd; storm(w); } }
    if (w.q > 0) { w.qT -= dt; if (w.qT <= 0) { w.qT = st.burst; w.q--; fireOne(w, aim(st, p)); } }
    w.cdT -= dt;
    if (w.cdT > 0) return;
    const n = st.amount + P.amount;
    if (st.target === 'all') { const a0 = A.rand() * TAU; for (let i = 0; i < n; i++) fireOne(w, a0 + i * TAU / n); }
    else {
      const a = aim(st, p);
      if (a == null) { w.cdT = 0.15; return; }
      if (st.burst > 0) { w.q = n; w.qT = 0; }
      else { const sp = st.spread || 0.14; for (let i = 0; i < n; i++) fireOne(w, a + (i - (n - 1) / 2) * sp); }
    }
    w.cdT = st.cd * P.cd;
    Sfx.play('shoot');
  };

  T.boomerang = (w, dt, S, p, st, P) => {
    w.cdT -= dt;
    if (w.cdT > 0) return;
    const n = st.amount + P.amount, e = A.nearest(p.x, p.y, 600), a0 = e ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(p.fy, p.fx);
    const size = st.size * st.area * P.area, sp = st.speed * P.pspeed, range = st.range * st.area * P.area;
    for (let i = 0; i < n; i++) {
      const a = a0 + i * TAU / n;
      A.addShot({ kind: st.kind, x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, speed: sp, r: size, size, dmg: st.dmg * P.might, boom: true, bt: 0, bT: range / sp, back: false, hitCd: st.hitCd, spin: 14, life: 6 });
    }
    w.cdT = st.cd * P.cd;
    Sfx.play('shoot');
  };

  T.bounce = (w, dt, S, p, st, P) => {
    w.cdT -= dt;
    if (w.cdT > 0) return;
    const n = st.amount + P.amount, size = st.size * Math.sqrt(P.area), sp = st.speed * P.pspeed;
    for (let i = 0; i < n; i++) {
      const e = i === 0 ? A.nearest(p.x, p.y, 600) : A.randomOnScreen(), a = e ? Math.atan2(e.y - p.y, e.x - p.x) : A.rand() * TAU;
      A.addShot({ kind: st.kind, x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: size, size, dmg: st.dmg * P.might, bounces: st.bounces, lastId: 0, life: 5 * P.dur, spin: 9, knock: 90,
        explode: st.explode ? st.explode * P.area : 0, explodeEach: true, boomCol: '#FF7A3D', trail: st.explode ? '#FF9F1C' : null });
    }
    w.cdT = st.cd * P.cd;
    Sfx.play('shoot');
  };

  T.rocket = (w, dt, S, p, st, P) => {
    w.cdT -= dt;
    if (w.cdT > 0) return;
    const n = st.amount + P.amount, size = st.size, sp = st.speed * P.pspeed;
    for (let i = 0; i < n; i++) {
      const e = A.randomOnScreen(), a = (e ? Math.atan2(e.y - p.y, e.x - p.x) : A.rand() * TAU) + A.rnd(-0.7, 0.7);
      A.addShot({ kind: st.kind, x: p.x, y: p.y - 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: size, size, dmg: st.dmg * P.might, rocket: true, radius: st.radius * st.area * P.area,
        homing: 5, target: e, sparks: st.sparks || 0, life: 3, trail: '#FFD23F', boomCol: st.sparks ? '#B06CFF' : '#FF9F1C' });
    }
    w.cdT = st.cd * P.cd;
    Sfx.play('shoot');
  };

  // 켜졌다 꺼졌다 하는 무기(팽이, 레이저)의 공통 시계
  function phase(w, dt, st, P) {
    if (st.perm) { w.on = true; return; }
    w.t -= dt;
    if (w.t > 0) return;
    if (w.on) { w.on = false; w.t = st.cd * P.cd; } else { w.on = true; w.t = st.dur * P.dur; }
  }
  T.orbit = (w, dt, S, p, st, P) => {
    phase(w, dt, st, P);
    w.ang += st.rot * P.pspeed * dt;
    if (!w.on) return;
    const n = st.amount + P.amount, R = st.radius * st.area * P.area, size = st.size * Math.sqrt(P.area), dmg = st.dmg * P.might;
    for (let i = 0; i < n; i++) {
      const a = w.ang + i * TAU / n, cx = Math.cos(a), cy = Math.sin(a);
      A.forNear(p.x + cx * R, p.y + cy * R, size, (e) => { if (A.canHit(e, w.key, st.hitCd)) A.hurt(e, dmg, { knock: st.knock || 70, dx: cx, dy: cy }); });
    }
  };
  T.beam = (w, dt, S, p, st, P) => {
    phase(w, dt, st, P);
    w.ang += st.rot * dt;
    if (!w.on) return;
    w.tk -= dt;
    if (w.tk > 0) return;
    w.tk = st.tick;
    const n = st.amount + P.amount, len = st.len * st.area * P.area, dmg = st.dmg * P.might;
    for (let i = 0; i < n; i++) {
      const a = w.ang + i * TAU / n, cx = Math.cos(a), cy = Math.sin(a);
      for (let d = 24; d <= len; d += 26) A.forNear(p.x + cx * d, p.y + cy * d, st.width, (e) => { if (A.canHit(e, w.key, st.tick * 0.9)) A.hurt(e, dmg); });
    }
    Sfx.play('zap');
  };

  T.aura = (w, dt, S, p, st, P) => {
    w.R = st.radius * st.area * P.area;
    if (st.shield && !p.shield) { w.sT -= dt; if (w.sT <= 0) { p.shield = true; w.sT = st.shield; } }
    w.t -= dt;
    if (w.t > 0) return;
    w.t = st.tick;
    const dmg = st.dmg * P.might;
    A.forNear(p.x, p.y, w.R, (e) => {
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 1;
      A.hurt(e, dmg, { slow: st.slow, slowT: 0.8, knock: st.knock || 0, dx: dx / d, dy: dy / d });
    });
  };

  function bolt(x1, y1, x2, y2, col) {
    const pts = [x1, y1], n = 5, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    for (let i = 1; i < n; i++) { const o = A.rnd(-22, 22); pts.push(x1 + dx * i / n - dy / len * o, y1 + dy * i / n + dx / len * o); }
    pts.push(x2, y2);
    A.S.fx.push({ k: 'bolt', pts, col, life: 0.2, max: 0.2, x: 0, y: 0 });
  }
  T.strike = (w, dt, S, p, st, P) => {
    w.cdT -= dt;
    if (w.cdT > 0) return;
    const n = st.amount + P.amount, R = st.radius * st.area * P.area, dmg = st.dmg * P.might, col = st.gold ? '#FFC107' : '#FFE066';
    let fired = false;
    for (let i = 0; i < n; i++) {
      const e = A.randomOnScreen();
      if (!e) break;
      fired = true;
      bolt(e.x + A.rnd(-40, 40), e.y - 430, e.x, e.y, col);
      A.ring(e.x, e.y, R, col, 0.25);
      A.forNear(e.x, e.y, R, (o) => { A.hurt(o, dmg); });
      if (st.coin && A.rand() < st.coin) A.addPick('coin', e.x, e.y, 2);
      // 옆 젤리로 번지기
      let cur = e;
      const seen = new Set([e.id]);
      for (let c = 0; c < (st.chain || 0); c++) {
        let nx = null, bd = 230 * 230;
        for (const o of S.enemies) { if (o.dead || seen.has(o.id)) continue; const d = (o.x - cur.x) ** 2 + (o.y - cur.y) ** 2; if (d < bd) { bd = d; nx = o; } }
        if (!nx) break;
        bolt(cur.x, cur.y, nx.x, nx.y, col);
        seen.add(nx.id); A.hurt(nx, dmg * 0.7); cur = nx;
      }
    }
    w.cdT = fired ? st.cd * P.cd : 0.2;
    if (fired) Sfx.play('zap');
  };

  T.fall = (w, dt, S, p, st, P) => {
    w.cdT -= dt;
    if (w.cdT > 0) return;
    const n = st.amount + P.amount;
    for (let i = 0; i < n; i++) {
      const e = A.randomOnScreen(), d = st.delay + i * 0.12;
      S.zones.push({ k: 'star', x: e ? e.x + A.rnd(-30, 30) : p.x + A.rnd(-300, 300), y: e ? e.y + A.rnd(-30, 30) : p.y + A.rnd(-220, 220),
        r: st.radius * st.area * P.area, delay: d, max: d, dmg: st.dmg * P.might, dur: st.burn ? st.burn * P.dur : 0, col: '#FFD23F', big: !!w.def.evolved });
    }
    w.cdT = st.cd * P.cd;
  };
  T.lob = (w, dt, S, p, st, P) => {
    w.cdT -= dt;
    if (w.cdT > 0) return;
    const n = st.amount + P.amount;
    for (let i = 0; i < n; i++) {
      const e = A.randomOnScreen(), d = 0.55 + i * 0.1;
      S.zones.push({ k: 'puddle', x: e ? e.x : p.x + A.rnd(-250, 250), y: e ? e.y : p.y + A.rnd(-200, 200), sx: p.x, sy: p.y - 10,
        r: st.radius * st.area * P.area, delay: d, max: d, dmg: st.dmg * P.might, dur: st.dur * P.dur, slow: st.slow, col: '#5BC0EB', big: !!st.big });
    }
    w.cdT = st.cd * P.cd;
    Sfx.play('shoot');
  };

  T.minion = (w, dt, S, p, st, P) => {
    const n = st.amount + P.amount;
    while (w.parts.length < n) w.parts.push({ cd: A.rand() * st.cd, x: p.x, y: p.y, rot: 0 });
    w.ang += 1.8 * dt;
    for (let i = 0; i < n; i++) {
      const m = w.parts[i], a = w.ang + i * TAU / n;
      m.x = p.x + Math.cos(a) * 64; m.y = p.y - 12 + Math.sin(a) * 42;
      m.cd -= dt;
      if (m.cd > 0) continue;
      const e = A.nearest(m.x, m.y, 480);
      if (!e) { m.cd = 0.2; m.rot = a + Math.PI / 2; continue; }
      m.cd = st.cd * P.cd;
      m.rot = Math.atan2(e.y - m.y, e.x - m.x);
      const sp = st.speed * P.pspeed;
      A.addShot({ kind: st.shot, x: m.x, y: m.y, vx: Math.cos(m.rot) * sp, vy: Math.sin(m.rot) * sp, r: st.size, size: st.size, dmg: st.dmg * P.might, pierce: 1, life: 1.5,
        homing: st.homing ? 6 : 0, target: e, rocket: !!st.explode, radius: (st.explode || 0) * P.area, boomCol: '#4FC3F7', trail: st.explode ? '#BFE9FF' : null });
      Sfx.play('shoot');
    }
  };

  function update(w, dt) {
    if (!A) A = Game.api;
    const S = A.S, p = S.p;
    T[w.def.type](w, dt, S, p, w.st, p.st);
  }

  /* ── 무기가 화면에 남기는 모습 ── */
  function draw(c, w, layer) {
    if (!A) A = Game.api;
    const S = A.S, p = S.p, st = w.st, P = p.st, type = w.def.type;
    if (layer === 'under') {
      if (type !== 'aura' || !w.R) return;
      const R = w.R, pul = 1 + Math.sin(S.t * 4) * 0.02;
      c.globalAlpha = 0.16; Art.circ(c, p.x, p.y, R * pul, st.rainbow ? '#FFD6EC' : '#CFF3FF', 0);
      c.globalAlpha = 0.75;
      if (st.rainbow) {
        for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(p.x, p.y, R * pul, S.t + i * TAU / 6, S.t + (i + 1) * TAU / 6); c.lineWidth = 6; c.strokeStyle = Art.RAINBOW[i]; c.stroke(); }
      } else { c.beginPath(); c.arc(p.x, p.y, R * pul, 0, TAU); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); }
      c.globalAlpha = 0.6; Art.ell(c, p.x - R * 0.45, p.y - R * 0.55, R * 0.16, R * 0.07, '#fff', 0, -0.6);
      c.globalAlpha = 1;
      return;
    }
    if (type === 'orbit' && w.on) {
      const n = st.amount + P.amount, R = st.radius * st.area * P.area, spr = Art.shot(st.kind, st.size * Math.sqrt(P.area));
      for (let i = 0; i < n; i++) { const a = w.ang + i * TAU / n; Art.put(c, spr, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R, 1, S.t * 14); }
    } else if (type === 'beam' && w.on) {
      const n = st.amount + P.amount, len = st.len * st.area * P.area;
      for (let i = 0; i < n; i++) {
        const a = w.ang + i * TAU / n, x1 = p.x + Math.cos(a) * 18, y1 = p.y + Math.sin(a) * 18, x2 = p.x + Math.cos(a) * len, y2 = p.y + Math.sin(a) * len;
        const col = st.rainbow ? Art.RAINBOW[(i * 2 + Math.floor(S.t * 8)) % 6] : '#FF4D6D';
        c.globalAlpha = 0.3; Art.line(c, [x1, y1, x2, y2], col, st.width + 12);
        c.globalAlpha = 1; Art.line(c, [x1, y1, x2, y2], col, st.width * 0.7); Art.line(c, [x1, y1, x2, y2], '#fff', st.width * 0.25);
        Art.star(c, x2, y2, st.width * 0.9, '#fff', 0, 4, 0.4, S.t * 6);
      }
    } else if (type === 'minion') {
      const spr = Art.shot(st.kind, st.kind === 'jet' ? 9 : 10);
      for (const m of w.parts) Art.put(c, spr, m.x, m.y + Math.sin(S.t * 5 + m.x * 0.1) * 2, 1, m.rot);
    }
  }

  return { create, restat, update, draw, stats };
})();
