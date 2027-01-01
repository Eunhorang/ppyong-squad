/*
 * 뿅뿅 수호대 — 그림
 * 그림 파일 없이 캔버스에 직접 그린다. 굵은 남색 테두리와 밝은 사탕 색이 공통 규칙.
 * 자주 쓰는 그림은 한 번 그려 둔 뒤(sprite) 다시 찍어 쓴다.
 */
'use strict';
const Art = (() => {
  const OUT = '#2b2350';
  const SS = 2; // 그려 두는 그림의 해상도 배수
  const cache = new Map();
  const TAU = Math.PI * 2;

  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2);
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
    };
  }

  /* ── 색 도우미 ── */
  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(a, b, t) {
    const A = rgb(a), B = rgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  const light = (c, t = 0.35) => mix(c, '#ffffff', t);
  const dark = (c, t = 0.22) => mix(c, '#1a1035', t);
  const RAINBOW = ['#FF5C7A', '#FF9F1C', '#FFD23F', '#5BD68A', '#4FC3F7', '#8E6CFF'];

  /* ── 기본 도형 ── */
  function fs(c, fill, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); }
  }
  function circ(c, x, y, r, fill, lw = 3) { c.beginPath(); c.arc(x, y, r, 0, TAU); fs(c, fill, lw); }
  function ell(c, x, y, rx, ry, fill, lw = 3, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); fs(c, fill, lw); }
  function rr(c, x, y, w, h, r, fill, lw = 3) { c.beginPath(); c.roundRect(x, y, w, h, r); fs(c, fill, lw); }
  function poly(c, pts, fill, lw = 3) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); fs(c, fill, lw);
  }
  function line(c, pts, col = OUT, lw = 3) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.strokeStyle = col; c.lineWidth = lw; c.stroke();
  }
  function star(c, x, y, r, fill, lw = 3, n = 5, inner = 0.5, rot = -Math.PI / 2) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + i * Math.PI / n, rad = i % 2 ? r * inner : r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath(); fs(c, fill, lw);
  }
  function gloss(c, x, y, rx, ry, rot = -0.5, a = 0.55) {
    c.save(); c.globalAlpha = a; ell(c, x, y, rx, ry, '#fff', 0, rot); c.restore();
  }

  /* ── 그려 두기 ── */
  function mk(w, h) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * SS); cv.height = Math.ceil(h * SS);
    const c = cv.getContext('2d');
    c.scale(SS, SS); c.lineJoin = 'round'; c.lineCap = 'round';
    return [cv, c];
  }
  function sprite(key, w, h, draw) {
    let s = cache.get(key);
    if (s) return s;
    const [cv, c] = mk(w, h);
    c.translate(w / 2, h / 2);
    draw(c);
    s = { c: cv, w, h };
    cache.set(key, s);
    return s;
  }
  function tinted(key, src, color, alpha) {
    let s = cache.get(key);
    if (s) return s;
    const cv = document.createElement('canvas');
    cv.width = src.c.width; cv.height = src.c.height;
    const c = cv.getContext('2d');
    c.drawImage(src.c, 0, 0);
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = alpha; c.fillStyle = color;
    c.fillRect(0, 0, cv.width, cv.height);
    s = { c: cv, w: src.w, h: src.h };
    cache.set(key, s);
    return s;
  }
  // 가운데 맞춰 찍기
  function put(c, s, x, y, sc = 1, rot = 0, sx = 1, sy = 1) {
    if (rot) {
      c.save(); c.translate(x, y); c.rotate(rot);
      c.drawImage(s.c, -s.w / 2 * sc * sx, -s.h / 2 * sc * sy, s.w * sc * sx, s.h * sc * sy);
      c.restore();
    } else c.drawImage(s.c, x - s.w / 2 * sc * sx, y - s.h / 2 * sc * sy, s.w * sc * sx, s.h * sc * sy);
  }

  /* ───────── 젤리 몬스터 ───────── */
  function blobPath(c, r, wide = 1) {
    const w = r * wide;
    c.beginPath(); c.moveTo(-w, r * 0.6);
    c.bezierCurveTo(-w * 1.08, -r * 0.55, -w * 0.6, -r, 0, -r);
    c.bezierCurveTo(w * 0.6, -r, w * 1.08, -r * 0.55, w, r * 0.6);
    c.quadraticCurveTo(w * 0.83, r * 0.98, w * 0.5, r * 0.7);
    c.quadraticCurveTo(w * 0.25, r * 1.0, 0, r * 0.7);
    c.quadraticCurveTo(-w * 0.25, r * 1.0, -w * 0.5, r * 0.7);
    c.quadraticCurveTo(-w * 0.83, r * 0.98, -w, r * 0.6);
    c.closePath();
  }
  function face(c, r, o = {}) {
    const ex = r * (o.ex || 0.36), ey = r * (o.ey || -0.1), er = r * (o.er || 0.23);
    for (const s of [-1, 1]) {
      circ(c, s * ex, ey, er, '#fff', 2);
      circ(c, s * ex, ey + er * 0.12, er * 0.55, OUT, 0);
      circ(c, s * ex + er * 0.18, ey - er * 0.12, er * 0.2, '#fff', 0);
      if (o.angry) line(c, [s * (ex + er * 1.1), ey - er * 1.55, s * (ex - er * 0.9), ey - er * 0.8], OUT, Math.max(2.5, r * 0.12));
    }
    const my = ey + er * 1.9;
    if (o.mouth === 'o') circ(c, 0, my + r * 0.05, r * 0.16, dark('#7a2848', 0), 2);
    else if (o.mouth === 'fang') {
      c.beginPath(); c.arc(0, my - r * 0.05, r * 0.24, 0.1, Math.PI - 0.1); c.closePath(); fs(c, '#7a2848', 2);
      poly(c, [-r * 0.14, my - r * 0.03, -r * 0.05, my - r * 0.03, -r * 0.095, my + r * 0.1], '#fff', 0);
      poly(c, [r * 0.14, my - r * 0.03, r * 0.05, my - r * 0.03, r * 0.095, my + r * 0.1], '#fff', 0);
    } else { c.beginPath(); c.arc(0, my - r * 0.12, r * 0.16, 0.25, Math.PI - 0.25); c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke(); }
    if (o.cheek) { c.globalAlpha = 0.45; circ(c, -ex - er * 1.1, ey + er * 1.3, er * 0.5, '#ff7aa8', 0); circ(c, ex + er * 1.1, ey + er * 1.3, er * 0.5, '#ff7aa8', 0); c.globalAlpha = 1; }
  }
  function deco(c, r, theme, col) {
    if (theme === 'park') { // 머리 위 새싹
      line(c, [0, -r, 0, -r - 6], '#3f9b4b', 2.5);
      ell(c, -4, -r - 8, 5, 3, '#6fd86f', 2, -0.5); ell(c, 4, -r - 8, 5, 3, '#6fd86f', 2, 0.5);
    } else if (theme === 'candy') { // 알록달록 가루
      const cs = ['#fff', '#FFD23F', '#4FC3F7', '#fff'];
      for (let i = 0; i < 4; i++) { const a = -2.4 + i * 0.55; line(c, [Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62 + 3, Math.sin(a) * r * 0.62 + 2], cs[i], 2.6); }
    } else if (theme === 'ice') { // 서리
      c.save(); blobPath(c, r); c.clip(); ell(c, 0, -r * 0.95, r * 0.9, r * 0.32, '#ffffff', 0); c.restore();
      poly(c, [-r * 0.5, -r * 0.7, -r * 0.35, -r * 0.35, -r * 0.2, -r * 0.7], '#fff', 0);
      poly(c, [r * 0.1, -r * 0.72, r * 0.25, -r * 0.4, r * 0.4, -r * 0.72], '#fff', 0);
    } else if (theme === 'volcano') { // 머리 위 불꽃
      c.beginPath(); c.moveTo(-5, -r + 1); c.quadraticCurveTo(-7, -r - 8, 0, -r - 14); c.quadraticCurveTo(7, -r - 8, 5, -r + 1); c.closePath(); fs(c, '#FFB020', 2);
      circ(c, 0, -r - 3, 2.5, '#FFF3A3', 0);
    } else if (theme === 'space') { // 더듬이
      line(c, [0, -r, 0, -r - 8], OUT, 2.5); circ(c, 0, -r - 10, 3.5, light(col, 0.6), 2);
    }
  }
  const ENEMY_DRAW = {
    blob(c, r, col) { blobPath(c, r); fs(c, col, 3); gloss(c, -r * 0.4, -r * 0.55, r * 0.26, r * 0.14); face(c, r, { cheek: 1 }); },
    tiny(c, r, col) { blobPath(c, r); fs(c, col, 2.5); gloss(c, -r * 0.4, -r * 0.55, r * 0.26, r * 0.14); face(c, r, { er: 0.27, ex: 0.4 }); },
    spiky(c, r, col) {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.55, bx = Math.cos(a) * r * 0.82, by = Math.sin(a) * r * 0.82;
        poly(c, [bx - Math.sin(a) * -5, by + Math.cos(a) * -5, Math.cos(a) * r * 1.32, Math.sin(a) * r * 1.32, bx - Math.sin(a) * 5, by + Math.cos(a) * 5], light(col, 0.5), 2.5);
      }
      blobPath(c, r); fs(c, col, 3); gloss(c, -r * 0.4, -r * 0.5, r * 0.24, r * 0.13); face(c, r, { angry: 1, mouth: 'fang' });
    },
    bat(c, r, col) {
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * r * 0.6, -r * 0.1); c.quadraticCurveTo(s * r * 1.5, -r * 1.1, s * r * 1.95, -r * 0.25);
        c.quadraticCurveTo(s * r * 1.6, r * 0.05, s * r * 1.45, r * 0.45); c.quadraticCurveTo(s * r * 1.1, r * 0.1, s * r * 0.6, r * 0.45);
        c.closePath(); fs(c, dark(col, 0.12), 2.5);
      }
      circ(c, 0, 0, r, col, 3); gloss(c, -r * 0.4, -r * 0.5, r * 0.24, r * 0.13); face(c, r, { angry: 1, mouth: 'fang', ey: -0.05 });
    },
    fat(c, r, col) {
      blobPath(c, r * 0.86, 1.18); fs(c, col, 3.5);
      ell(c, 0, r * 0.28, r * 0.6, r * 0.34, light(col, 0.4), 0);
      gloss(c, -r * 0.5, -r * 0.5, r * 0.26, r * 0.13); face(c, r * 0.86, { er: 0.17, ex: 0.3, ey: -0.3, angry: 1 });
    },
    spit(c, r, col) {
      blobPath(c, r); fs(c, col, 3); gloss(c, -r * 0.4, -r * 0.55, r * 0.26, r * 0.14);
      face(c, r, { ey: -0.25, mouth: 'none' });
      circ(c, 0, r * 0.3, r * 0.3, light(col, 0.25), 2.5); circ(c, 0, r * 0.3, r * 0.16, '#5a1f3d', 0);
    },
    bomb(c, r, col) {
      line(c, [0, -r, 3, -r - 6, -2, -r - 10], '#8a6a4a', 3);
      star(c, -2, -r - 12, 5, '#FFD23F', 1.5, 4, 0.45);
      circ(c, 0, 0, r, col, 3); gloss(c, -r * 0.4, -r * 0.5, r * 0.24, r * 0.13); face(c, r, { angry: 1, mouth: 'o' });
    },
    ghost(c, r, col) {
      c.beginPath(); c.moveTo(-r, r * 0.2); c.bezierCurveTo(-r, -r * 1.3, r, -r * 1.3, r, r * 0.2);
      c.lineTo(r, r * 0.95); c.quadraticCurveTo(r * 0.66, r * 0.55, r * 0.33, r * 0.95); c.quadraticCurveTo(0, r * 0.55, -r * 0.33, r * 0.95);
      c.quadraticCurveTo(-r * 0.66, r * 0.55, -r, r * 0.95); c.closePath(); fs(c, col, 3);
      gloss(c, -r * 0.4, -r * 0.55, r * 0.24, r * 0.13); face(c, r, { mouth: 'o', ey: -0.2 });
    },
    cube(c, r, col) {
      rr(c, -r * 0.92, -r * 0.92, r * 1.84, r * 1.84, r * 0.4, col, 3);
      gloss(c, -r * 0.42, -r * 0.55, r * 0.26, r * 0.12, -0.3); face(c, r, { angry: 1 });
    },
  };
  function enemy(shape, col, theme, r, variant) {
    const key = `e|${shape}|${col}|${theme}|${r}`;
    const pad = shape === 'bat' ? r * 2.2 : 12;
    const base = sprite(key, r * 2 + pad * 2, r * 2 + 40, (c) => { ENEMY_DRAW[shape](c, r, col); if (shape !== 'bomb') deco(c, r, theme, col); });
    if (variant === 'w') return tinted(key + '|w', base, '#ffffff', 0.85);
    if (variant === 'f') return tinted(key + '|f', base, '#9fdcff', 0.6);
    return base;
  }
  function boss(col, hat, r, variant) {
    const key = `b|${col}|${hat}|${r}`;
    const base = sprite(key, r * 2.6 + 30, r * 2.6 + 50, (c) => {
      c.translate(0, r * 0.25);
      const lw = Math.max(3.5, r * 0.07);
      if (hat === 'horns') for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.45, -r * 0.8); c.quadraticCurveTo(s * r * 1.05, -r * 1.15, s * r * 0.85, -r * 1.55); c.quadraticCurveTo(s * r * 0.75, -r * 1.0, s * r * 0.2, -r * 0.9); c.closePath(); fs(c, '#FFE066', lw); }
      if (hat === 'alien') for (const s of [-1, 1]) { line(c, [s * r * 0.35, -r * 0.9, s * r * 0.6, -r * 1.35], OUT, lw); circ(c, s * r * 0.62, -r * 1.42, r * 0.13, '#7CF5C4', lw); }
      if (hat === 'swirl') for (let i = 0; i < 5; i++) circ(c, (i - 2) * r * 0.36, -r * 0.92 - (i % 2) * r * 0.16, r * 0.3, i % 2 ? '#BDEBFF' : '#FFD1E8', lw);
      blobPath(c, r); fs(c, col, lw);
      ell(c, 0, r * 0.35, r * 0.62, r * 0.36, light(col, 0.4), 0);
      if (hat === 'witch') for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.3, -r * 0.9); c.quadraticCurveTo(s * r * 0.75, 0, s * r * 0.4, r * 0.7); c.strokeStyle = dark(col, 0.25); c.lineWidth = 3; c.stroke(); }
      gloss(c, -r * 0.42, -r * 0.58, r * 0.26, r * 0.13);
      face(c, r, { angry: 1, mouth: 'fang', er: 0.2, ex: 0.34, cheek: 1 });
      if (hat === 'alien') { circ(c, 0, -r * 0.55, r * 0.14, '#fff', 2.5); circ(c, 0, -r * 0.53, r * 0.07, OUT, 0); }
      if (hat === 'crown' || hat === 'mini') {
        const g = hat === 'mini' ? '#DCE3EC' : '#FFD23F', w = r * (hat === 'mini' ? 0.5 : 0.62), y = -r * 0.9;
        poly(c, [-w, y, -w, y - r * 0.42, -w * 0.5, y - r * 0.2, 0, y - r * 0.55, w * 0.5, y - r * 0.2, w, y - r * 0.42, w, y], g, lw);
        circ(c, 0, y - r * 0.12, r * 0.07, '#FF5C7A', 2);
      } else if (hat === 'ice') {
        for (let i = -2; i <= 2; i++) poly(c, [i * r * 0.26 - r * 0.12, -r * 0.88, i * r * 0.26, -r * (1.3 - Math.abs(i) * 0.12), i * r * 0.26 + r * 0.12, -r * 0.88], '#E3F7FF', lw * 0.8);
      } else if (hat === 'witch') {
        poly(c, [-r * 0.75, -r * 0.82, r * 0.75, -r * 0.82, r * 0.28, -r * 0.98, r * 0.12, -r * 1.6, -r * 0.3, -r * 0.98], '#6B4BB8', lw);
        rr(c, -r * 0.32, -r * 1.06, r * 0.62, r * 0.12, 3, '#FFD23F', 2);
      } else if (hat === 'horns') {
        c.beginPath(); c.moveTo(-r * 0.2, -r * 0.92); c.quadraticCurveTo(-r * 0.3, -r * 1.3, 0, -r * 1.55); c.quadraticCurveTo(r * 0.3, -r * 1.3, r * 0.2, -r * 0.92); c.closePath(); fs(c, '#FF9F1C', lw);
      }
    });
    if (variant === 'w') return tinted(key + '|w', base, '#ffffff', 0.8);
    return base;
  }

  /* ───────── 수호대원 ─────────
   * 발바닥이 (0,0)에 오게 그린다. t는 흐른 시간, moving이면 걷는 모습.
   */
  function hero(c, h, t = 0, moving = false, flip = false, sc = 1) {
    c.save(); c.scale(flip ? -sc : sc, sc);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const walk = moving ? Math.sin(t * 14) : 0, bob = moving ? Math.abs(Math.sin(t * 14)) * 2 : Math.sin(t * 3) * 1.2;
    const B = h.body, D = dark(h.body, 0.2), L = h.belly;
    const hy = -37 - bob; // 머리 가운데
    // 꼬리
    if (h.ear === 'squirrel') { c.beginPath(); c.moveTo(-9, -10); c.bezierCurveTo(-34, -6, -34, -44, -14, -40); c.bezierCurveTo(-24, -30, -16, -20, -8, -18); c.closePath(); fs(c, D, 3); }
    if (h.ear === 'fox') { c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(-30, -14, -26, -30); c.quadraticCurveTo(-14, -22, -8, -18); c.closePath(); fs(c, B, 3); circ(c, -25, -28, 3.5, '#fff', 0); }
    if (h.ear === 'dino') poly(c, [-9, -8, -26, -4, -10, -18], B, 3);
    if (h.ear === 'unicorn') { c.beginPath(); c.moveTo(-10, -14); c.quadraticCurveTo(-28, -16, -24, 0); c.quadraticCurveTo(-18, -8, -9, -8); c.closePath(); fs(c, '#FF8AD8', 3); }
    // 발
    ell(c, -7 + walk * 3, -3 - Math.max(0, walk) * 3, 6, 4.5, D, 3);
    ell(c, 7 - walk * 3, -3 - Math.max(0, -walk) * 3, 6, 4.5, D, 3);
    // 몸
    rr(c, -13, -25 - bob, 26, 23, 10, B, 3);
    ell(c, 0, -12 - bob, 7.5, 7, L, 0);
    // 팔
    circ(c, -14, -15 - bob + walk * 2, 4.5, B, 3); circ(c, 14, -15 - bob - walk * 2, 4.5, B, 3);
    // 목도리
    c.beginPath(); c.moveTo(-11, -22 - bob); c.quadraticCurveTo(-24, -20 - bob + Math.sin(t * 9) * 3, -22, -11 - bob + Math.sin(t * 7) * 2); c.lineTo(-15, -13 - bob); c.quadraticCurveTo(-15, -19 - bob, -9, -19 - bob); c.closePath(); fs(c, h.scarf, 2.5);
    rr(c, -13, -27 - bob, 26, 7, 3.5, h.scarf, 2.5);
    // 귀 (머리 뒤)
    const e = h.ear;
    if (e === 'dog') { ell(c, -16, hy + 2, 6, 11, D, 3, 0.25); ell(c, 16, hy + 2, 6, 11, D, 3, -0.25); }
    if (e === 'cat' || e === 'fox') for (const s of [-1, 1]) {
      const k = e === 'fox' ? 1.25 : 1;
      poly(c, [s * 5, hy - 12, s * 14, hy - 16 - 12 * k, s * 18, hy - 5], B, 3);
      poly(c, [s * 9, hy - 12, s * 13.5, hy - 15 - 7 * k, s * 15.5, hy - 8], e === 'fox' ? '#5a3a2e' : '#FF9EC4', 0);
    }
    if (e === 'rabbit') for (const s of [-1, 1]) { ell(c, s * 8, hy - 24, 5.5, 14, B, 3, s * 0.15); ell(c, s * 8, hy - 23, 2.5, 9, '#FF9EC4', 0, s * 0.15); }
    if (e === 'bear' || e === 'squirrel') for (const s of [-1, 1]) { circ(c, s * 13, hy - 13, 6.5, B, 3); circ(c, s * 13, hy - 13, 3, L, 0); }
    if (e === 'unicorn') { for (const s of [-1, 1]) poly(c, [s * 7, hy - 13, s * 13, hy - 24, s * 16, hy - 10], B, 3); }
    if (e === 'dino') for (let i = -1; i <= 1; i++) poly(c, [i * 9 - 5, hy - 14, i * 9, hy - 24 + Math.abs(i) * 3, i * 9 + 5, hy - 14], '#FF9F1C', 2.5);
    if (e === 'robot') { line(c, [0, hy - 15, 0, hy - 24], OUT, 3); circ(c, 0, hy - 26, 4, '#FF5C7A', 2.5); }
    // 머리
    if (e === 'robot') rr(c, -18, hy - 16, 36, 31, 9, B, 3); else circ(c, 0, hy, 18, B, 3);
    if (e === 'unicorn') { // 갈기와 뿔
      for (let i = 0; i < 4; i++) circ(c, -12 - i * 1.5, hy - 12 + i * 7, 5.5, RAINBOW[(i + 3) % 6], 2);
      poly(c, [2, hy - 15, 6, hy - 34, 11, hy - 14], '#FFD23F', 2.5); line(c, [4, hy - 21, 9, hy - 22], OUT, 1.5); line(c, [5, hy - 27, 8, hy - 28], OUT, 1.5);
    }
    if (e === 'penguin') { circ(c, -6, hy + 2, 9, L, 0); circ(c, 8, hy + 2, 9, L, 0); ell(c, 1, hy + 8, 12, 8, L, 0); }
    if (e === 'fox') { ell(c, 1, hy + 9, 13, 7, L, 0); }
    gloss(c, -8, hy - 10, 5, 2.6, -0.5, 0.5);
    // 얼굴
    const fx = 3; // 바라보는 쪽으로 살짝
    if (e === 'robot') {
      rr(c, -13, hy - 9, 26, 15, 5, '#2b2350', 0);
      circ(c, -6 + fx * 0.3, hy - 2, 4, '#6FF2FF', 0); circ(c, 7 + fx * 0.3, hy - 2, 4, '#6FF2FF', 0);
      line(c, [-4, hy + 10, 6, hy + 10], OUT, 2.5);
    } else {
      for (const s of [-1, 1]) { ell(c, s * 7 + fx, hy - 1, 3, 4.2, OUT, 0); circ(c, s * 7 + fx + 1, hy - 2.5, 1.2, '#fff', 0); }
      c.globalAlpha = 0.5; circ(c, -11 + fx, hy + 6, 3, '#ff7aa8', 0); circ(c, 13 + fx * 0.3, hy + 6, 3, '#ff7aa8', 0); c.globalAlpha = 1;
      if (e === 'penguin') poly(c, [fx - 4, hy + 4, fx + 6, hy + 4, fx + 1, hy + 10], '#FF9F1C', 2);
      else if (e === 'dog' || e === 'bear') { ell(c, fx, hy + 7, 6.5, 5, L, 0); ell(c, fx, hy + 5, 2.8, 2, OUT, 0); }
      else if (e === 'dino') { circ(c, fx - 2, hy + 8, 1, OUT, 0); circ(c, fx + 3, hy + 8, 1, OUT, 0); }
      else { ell(c, fx, hy + 5.5, 2, 1.5, e === 'rabbit' || e === 'cat' ? '#FF7AA8' : OUT, 0); }
      if (e === 'cat') { line(c, [fx + 9, hy + 6, fx + 17, hy + 5], OUT, 1.2); line(c, [fx + 9, hy + 8, fx + 17, hy + 10], OUT, 1.2); line(c, [fx - 9, hy + 6, fx - 17, hy + 5], OUT, 1.2); line(c, [fx - 9, hy + 8, fx - 17, hy + 10], OUT, 1.2); }
      c.beginPath(); c.arc(fx, hy + 8.5, 3, 0.2, Math.PI - 0.2); c.strokeStyle = OUT; c.lineWidth = 1.8; c.stroke();
    }
    c.restore();
  }

  /* ───────── 날아가는 것들 (오른쪽을 보게 그린다) ───────── */
  function dropShape(c, s, col) {
    c.beginPath(); c.moveTo(s * 1.25, 0); c.quadraticCurveTo(s * 0.2, -s * 0.95, -s * 0.75, -s * 0.5);
    c.quadraticCurveTo(-s * 1.25, 0, -s * 0.75, s * 0.5); c.quadraticCurveTo(s * 0.2, s * 0.95, s * 1.25, 0); c.closePath();
    fs(c, col, 2.5); gloss(c, -s * 0.2, -s * 0.25, s * 0.35, s * 0.16, 0, 0.7);
  }
  function rocketShape(c, s, body, tip) {
    poly(c, [-s * 0.9, -s * 0.2, -s * 1.4, -s * 0.8, -s * 0.4, -s * 0.45], tip, 2.5);
    poly(c, [-s * 0.9, s * 0.2, -s * 1.4, s * 0.8, -s * 0.4, s * 0.45], tip, 2.5);
    c.beginPath(); c.moveTo(-s, -s * 0.45); c.lineTo(s * 0.4, -s * 0.45); c.quadraticCurveTo(s * 1.35, 0, s * 0.4, s * 0.45); c.lineTo(-s, s * 0.45); c.closePath(); fs(c, body, 2.5);
    c.save(); c.beginPath(); c.moveTo(s * 0.4, -s * 0.45); c.quadraticCurveTo(s * 1.35, 0, s * 0.4, s * 0.45); c.closePath(); fs(c, tip, 2.5); c.restore();
    circ(c, -s * 0.2, 0, s * 0.2, '#fff', 2);
  }
  const SHOT = {
    drop: (c, s) => dropShape(c, s, '#4FC3F7'),
    ddakji(c, s, gold) {
      const a = gold ? '#FFD23F' : '#FF6B6B', b = gold ? '#FFF3A3' : '#4FC3F7';
      rr(c, -s, -s, s * 2, s * 2, 3, a, 2.5);
      poly(c, [-s, -s, 0, 0, s, -s], b, 0); poly(c, [-s, s, 0, 0, s, s], b, 0);
      rr(c, -s, -s, s * 2, s * 2, 3, null, 2.5); line(c, [-s, -s, s, s], OUT, 1.5); line(c, [s, -s, -s, s], OUT, 1.5);
      if (gold) star(c, 0, 0, s * 0.45, '#fff', 1.5);
    },
    gddakji: (c, s) => SHOT.ddakji(c, s, true),
    boomerang(c, s, teal) {
      c.beginPath(); c.moveTo(-s, -s * 0.9); c.quadraticCurveTo(s * 1.5, -s * 0.2, -s, s * 0.9);
      c.quadraticCurveTo(-s * 0.1, s * 0.25, -s * 0.1, 0); c.quadraticCurveTo(-s * 0.1, -s * 0.25, -s, -s * 0.9); c.closePath();
      fs(c, teal ? '#3DDBB4' : '#FFB347', 2.5);
      circ(c, -s * 0.78, -s * 0.72, s * 0.17, teal ? '#fff' : '#FF5C7A', 0); circ(c, -s * 0.78, s * 0.72, s * 0.17, teal ? '#fff' : '#FF5C7A', 0);
      if (teal) { c.beginPath(); c.arc(s * 0.1, 0, s * 0.3, -1, 1); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    },
    tboomerang: (c, s) => SHOT.boomerang(c, s, true),
    ball(c, s, fire) {
      if (fire) for (let i = 0; i < 3; i++) poly(c, [-s * 0.5, (i - 1) * s * 0.55 - s * 0.25, -s * (1.7 - Math.abs(i - 1) * 0.35), (i - 1) * s * 0.6, -s * 0.5, (i - 1) * s * 0.55 + s * 0.25], i === 1 ? '#FFD23F' : '#FF7A3D', 2);
      circ(c, 0, 0, s, fire ? '#FFB020' : '#fff', 2.5);
      star(c, 0, 0, s * 0.42, fire ? '#D7263D' : OUT, 0, 5, 0.8);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; line(c, [Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.42, Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95], fire ? '#D7263D' : OUT, 1.6); }
    },
    fball: (c, s) => SHOT.ball(c, s, true),
    rocket: (c, s) => rocketShape(c, s, '#fff', '#FF5C7A'),
    srocket: (c, s) => { rocketShape(c, s, '#FFE066', '#B06CFF'); star(c, -s * 0.2, 0, s * 0.3, '#FF5C7A', 0); },
    missile: (c, s) => rocketShape(c, s, '#E8F1FA', '#4FC3F7'),
    stone(c, s) { ell(c, 0, 0, s, s * 0.85, '#A9B2BD', 2.5, 0.3); gloss(c, -s * 0.3, -s * 0.3, s * 0.3, s * 0.15, -0.3, 0.6); },
    cannon(c, s) { circ(c, 0, 0, s, '#4A4E69', 3); gloss(c, -s * 0.35, -s * 0.35, s * 0.3, s * 0.15, -0.5, 0.6); },
    icicle(c, s) { poly(c, [s * 1.5, 0, 0, -s * 0.6, -s * 1.1, 0, 0, s * 0.6], '#BFE9FF', 2.5); poly(c, [s * 1.1, 0, 0, -s * 0.25, -s * 0.6, 0], '#fff', 0); },
    top(c, s, bolt) {
      circ(c, 0, 0, s, bolt ? '#FFD23F' : '#8E6CFF', 2.5);
      const cs = bolt ? ['#FFF3A3', '#FF9F1C'] : ['#FF5C7A', '#FFD23F'];
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s * 0.72, i * TAU / 4, i * TAU / 4 + TAU / 8); c.closePath(); fs(c, cs[i % 2], 0); }
      circ(c, 0, 0, s * 0.72, null, 1.5); circ(c, 0, 0, s * 0.22, '#fff', 2);
    },
    ltop: (c, s) => SHOT.top(c, s, true),
    plane(c, s) { poly(c, [s * 1.6, 0, -s * 1.2, -s * 1.1, -s * 0.6, 0, -s * 1.2, s * 1.1], '#fff', 2.2); line(c, [s * 1.6, 0, -s * 0.6, 0], OUT, 1.5); poly(c, [-s * 0.6, 0, -s * 1.2, s * 1.1, -s * 0.2, s * 0.35], '#DCE6F2', 0); },
    jet(c, s) {
      poly(c, [-s * 0.5, 0, -s * 1.2, -s * 1.5, s * 0.3, -s * 0.2], '#4FC3F7', 2.2); poly(c, [-s * 0.5, 0, -s * 1.2, s * 1.5, s * 0.3, s * 0.2], '#4FC3F7', 2.2);
      c.beginPath(); c.moveTo(s * 1.8, 0); c.quadraticCurveTo(s * 0.8, -s * 0.55, -s * 1.3, -s * 0.35); c.lineTo(-s * 1.3, s * 0.35); c.quadraticCurveTo(s * 0.8, s * 0.55, s * 1.8, 0); c.closePath(); fs(c, '#E8F1FA', 2.2);
      ell(c, s * 0.6, 0, s * 0.4, s * 0.2, '#2b2350', 0);
    },
    dart(c, s) { poly(c, [s * 1.5, 0, -s, -s * 0.7, -s * 0.5, 0, -s, s * 0.7], '#fff', 2); },
    star: (c, s) => { star(c, 0, 0, s, '#FFD23F', 2.5); gloss(c, -s * 0.2, -s * 0.25, s * 0.22, s * 0.1, -0.5, 0.7); },
    spark: (c, s) => star(c, 0, 0, s, '#FFF3A3', 1.5, 4, 0.4),
    balloon(c, s, big) {
      c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 1.35, s * 0.3, -s * 0.9, -s * 1.1, 0, -s * 1.1); c.bezierCurveTo(s * 0.9, -s * 1.1, s * 1.35, s * 0.3, 0, s); c.closePath();
      fs(c, big ? '#3D8BFF' : '#5BC0EB', 2.5); poly(c, [-s * 0.18, s * 1.2, 0, s * 0.95, s * 0.18, s * 1.2], big ? '#3D8BFF' : '#5BC0EB', 2);
      gloss(c, -s * 0.35, -s * 0.5, s * 0.25, s * 0.13, -0.6, 0.7);
    },
    kballoon: (c, s) => SHOT.balloon(c, s, true),
  };
  RAINBOW.forEach((col, i) => { SHOT['rdrop' + i] = (c, s) => dropShape(c, s, col); });
  function shot(kind, size) {
    const s = Math.round(size);
    return sprite(`s|${kind}|${s}`, s * 4 + 8, s * 4 + 8, (c) => SHOT[kind](c, s));
  }

  /* ───────── 줍는 것들 ───────── */
  const GEM_COL = ['#7CF5B8', '#6FD3FF', '#FF8FC7', '#FFD23F'];
  const PICK = {
    gem(c, i) { const s = [8.5, 10, 12, 15][i]; star(c, 0, 0, s, GEM_COL[i], 2, 5, 0.66); circ(c, -s * 0.18, -s * 0.2, s * 0.2, '#fff', 0); },
    coin(c) { circ(c, 0, 0, 8, '#FFD23F', 2.5); circ(c, 0, 0, 5, '#FFE98A', 0); star(c, 0, 0, 3.6, '#FF9F1C', 0); },
    food(c) { // 사과
      line(c, [0, -8, 1, -12], '#8a6a4a', 2.5); ell(c, 5, -11, 4, 2.2, '#5BD68A', 1.5, -0.5);
      c.beginPath(); c.moveTo(0, -7); c.bezierCurveTo(-13, -12, -13, 10, 0, 9); c.bezierCurveTo(13, 10, 13, -12, 0, -7); c.closePath(); fs(c, '#FF5C5C', 2.5);
      gloss(c, -4, -3, 2.6, 1.6, -0.6, 0.7);
    },
    magnet(c) {
      c.beginPath(); c.arc(0, 2, 9, 0, Math.PI); c.lineTo(-9, -8); c.lineTo(-4, -8); c.lineTo(-4, 2); c.arc(0, 2, 4, Math.PI, 0, true); c.lineTo(4, -8); c.lineTo(9, -8); c.closePath(); fs(c, '#FF5C7A', 2.5);
      rr(c, -9.5, -9, 6, 5, 1, '#E8F1FA', 2); rr(c, 3.5, -9, 6, 5, 1, '#E8F1FA', 2);
    },
    hammer(c) { // 뿅망치
      c.save(); c.rotate(-0.5); rr(c, -2, -2, 4, 15, 2, '#FFD23F', 2); rr(c, -11, -12, 22, 12, 4, '#FF5C7A', 2.5); rr(c, -11, -12, 5, 12, 2, '#FFD23F', 2); rr(c, 6, -12, 5, 12, 2, '#FFD23F', 2); c.restore();
    },
    chest(c) {
      rr(c, -15, -4, 30, 16, 3, '#C98B5A', 3); c.beginPath(); c.moveTo(-15, -4); c.quadraticCurveTo(-15, -16, 0, -16); c.quadraticCurveTo(15, -16, 15, -4); c.closePath(); fs(c, '#E2A76B', 3);
      rr(c, -15, -6, 30, 4, 1, '#FFD23F', 2); rr(c, -4, -8, 8, 9, 2, '#FFD23F', 2); circ(c, 0, -3, 1.5, OUT, 0);
    },
    crate(c) { // 선물 상자
      rr(c, -13, -8, 26, 20, 3, '#8E6CFF', 3); rr(c, -15, -13, 30, 8, 3, '#A98BFF', 3);
      rr(c, -3, -13, 6, 25, 0, '#FFD23F', 0); line(c, [-3, -13, -3, 12], OUT, 1.5); line(c, [3, -13, 3, 12], OUT, 1.5);
      ell(c, -5, -16, 5, 3.5, '#FFD23F', 2, -0.4); ell(c, 5, -16, 5, 3.5, '#FFD23F', 2, 0.4);
    },
  };
  function pickup(type, tier = 0) {
    return sprite(`p|${type}|${tier}`, 40, 40, (c) => PICK[type](c, tier));
  }

  /* ───────── 아이콘 ───────── */
  const ICON = {
    watergun(c) { c.rotate(-0.25); rr(c, -22, -10, 34, 14, 5, '#4FC3F7', 3); rr(c, -16, 2, 10, 18, 4, '#FF9F1C', 3); rr(c, 10, -7, 14, 8, 3, '#FF5C7A', 3); rr(c, -14, -21, 18, 12, 5, '#BFE9FF', 3); c.translate(32, -4); dropShape(c, 6, '#4FC3F7'); },
    rainbowcannon(c) { c.rotate(-0.25); rr(c, -26, -12, 40, 18, 6, '#FF7EB6', 3); rr(c, -18, 4, 11, 18, 4, '#8E6CFF', 3); rr(c, 12, -9, 16, 12, 3, '#FFD23F', 3); for (let i = 0; i < 3; i++) { c.save(); c.translate(34 - i * 2, -14 + i * 11); dropShape(c, 5, RAINBOW[i * 2]); c.restore(); } },
    ddakji: (c) => { c.rotate(0.3); SHOT.ddakji(c, 22); },
    goldddakji: (c) => { c.rotate(0.3); SHOT.gddakji(c, 24); },
    boomerang: (c) => { c.rotate(0.5); SHOT.boomerang(c, 24); },
    tornado: (c) => { c.rotate(0.5); SHOT.tboomerang(c, 26); },
    ball: (c) => SHOT.ball(c, 23),
    fireball: (c) => { c.translate(8, 0); c.rotate(-0.5); SHOT.fball(c, 20); },
    rocket: (c) => { c.rotate(-0.8); SHOT.rocket(c, 20); },
    starrocket: (c) => { c.rotate(-0.8); SHOT.srocket(c, 22); },
    slingshot(c) { line(c, [0, 26, 0, 4, -16, -18], '#A47148', 9); line(c, [0, 4, 16, -18], '#A47148', 9); line(c, [0, 26, 0, 4, -16, -18], '#C98B5A', 4); line(c, [0, 4, 16, -18], '#C98B5A', 4); line(c, [-16, -18, 0, -6, 16, -18], '#FF5C7A', 3); SHOT.stone(c, 7); },
    cannon(c) { line(c, [0, 26, 0, 4, -16, -18], '#4A4E69', 9); line(c, [0, 4, 16, -18], '#4A4E69', 9); line(c, [-16, -18, 0, -6, 16, -18], '#FFD23F', 3); c.translate(0, -4); SHOT.cannon(c, 12); },
    icewand(c) { c.rotate(0.6); rr(c, -3, -6, 6, 34, 3, '#8E6CFF', 3); c.translate(0, -16); star(c, 0, 0, 15, '#BFE9FF', 3, 6, 0.45); circ(c, 0, 0, 4, '#fff', 0); },
    blizzard(c) { c.rotate(0.6); rr(c, -3, -4, 6, 32, 3, '#4FC3F7', 3); c.translate(0, -14); star(c, 0, 0, 20, '#fff', 3, 8, 0.4); circ(c, 0, 0, 6, '#BFE9FF', 2); },
    tops: (c) => { SHOT.top(c, 22); },
    thundertops: (c) => { SHOT.ltop(c, 24); poly(c, [2, -14, -7, 2, -1, 2, -4, 14, 8, -3, 1, -3], '#fff', 2); },
    bubble(c) { for (const [x, y, r] of [[-6, 4, 19], [16, -12, 10], [12, 16, 7]]) { c.globalAlpha = 0.85; circ(c, x, y, r, '#CFF3FF', 3); c.globalAlpha = 1; gloss(c, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.15, -0.6, 0.9); } },
    rainbowshield(c) { for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 26 - i * 6, 0, TAU); c.strokeStyle = RAINBOW[i * 2]; c.lineWidth = 6; c.stroke(); } circ(c, 0, 0, 29, null, 3); circ(c, 0, 0, 9, '#fff', 2.5); gloss(c, -10, -14, 7, 3, -0.6, 0.9); },
    cloud(c, gold) {
      poly(c, [2, 2, -10, 18, -2, 18, -8, 30, 10, 12, 2, 12, 8, 2], gold ? '#FFC107' : '#FFE066', 3);
      c.beginPath(); c.arc(-14, -4, 11, Math.PI * 0.5, Math.PI * 1.5); c.arc(-3, -14, 12, Math.PI, Math.PI * 1.9); c.arc(13, -8, 11, Math.PI * 1.3, Math.PI * 0.5); c.closePath(); fs(c, gold ? '#FFF3A3' : '#fff', 3);
    },
    goldthunder: (c) => ICON.cloud(c, true),
    starfall(c) { line(c, [-24, -22, 4, 4], '#FFF3A3', 8); line(c, [-16, -26, 6, -2], '#FFE066', 4); c.translate(8, 8); star(c, 0, 0, 17, '#FFD23F', 3); },
    starshower(c) { for (const [x, y, s] of [[-14, -12, 11], [12, -4, 14], [-6, 16, 10]]) { line(c, [x - 12, y - 14, x, y], '#FFE066', 4); star(c, x, y, s, '#FF9F1C', 2.5); } },
    balloon: (c) => SHOT.balloon(c, 22),
    kingballoon: (c) => { SHOT.kballoon(c, 24); star(c, 4, -2, 7, '#fff', 0); },
    laser(c) { c.rotate(-0.6); rr(c, -26, -5, 30, 10, 5, '#4A4E69', 3); rr(c, -16, -8, 7, 5, 2, '#FF5C7A', 2); line(c, [6, 0, 30, 0], '#FF4D6D', 6); line(c, [6, 0, 30, 0], '#fff', 2); star(c, 30, 0, 7, '#FF4D6D', 0, 4, 0.4); },
    rainbowlaser(c) { for (let i = 0; i < 3; i++) { c.save(); c.rotate(-0.6 + i * TAU / 3); line(c, [4, 0, 30, 0], RAINBOW[i * 2], 7); line(c, [4, 0, 30, 0], '#fff', 2); c.restore(); } circ(c, 0, 0, 8, '#fff', 3); },
    planes: (c) => { c.rotate(-0.5); SHOT.plane(c, 16); },
    jets: (c) => { c.rotate(-0.5); SHOT.jet(c, 14); },
    // 도우미 물건
    glove(c) { rr(c, -14, -12, 28, 26, 10, '#FF6B6B', 3); rr(c, -22, -2, 12, 14, 6, '#FF6B6B', 3); rr(c, -12, 12, 24, 10, 3, '#fff', 3); for (let i = 0; i < 3; i++) line(c, [-6 + i * 7, -12, -6 + i * 7, -4], OUT, 2); },
    clock(c) { circ(c, -14, -18, 7, '#FF5C7A', 3); circ(c, 14, -18, 7, '#FF5C7A', 3); circ(c, 0, 2, 22, '#FFD23F', 3); circ(c, 0, 2, 15, '#fff', 2); line(c, [0, 2, 0, -8], OUT, 3); line(c, [0, 2, 7, 6], OUT, 3); },
    lens(c) { line(c, [10, 10, 24, 24], '#A47148', 9); line(c, [10, 10, 24, 24], '#C98B5A', 4); circ(c, -4, -4, 19, '#CFF3FF', 4); gloss(c, -10, -12, 6, 3, -0.6, 0.9); },
    shoes(c) { c.beginPath(); c.moveTo(-22, -14); c.lineTo(-6, -14); c.quadraticCurveTo(-2, -2, 18, 0); c.quadraticCurveTo(26, 2, 24, 12); c.lineTo(-22, 12); c.closePath(); fs(c, '#3DDBB4', 3); rr(c, -24, 10, 50, 7, 3, '#fff', 3); line(c, [-4, -4, 4, -8], '#fff', 2.5); line(c, [2, 0, 10, -4], '#fff', 2.5); },
    magnet(c) { c.scale(2.4, 2.4); PICK.magnet(c); },
    lunch(c) { rr(c, -24, -10, 48, 26, 6, '#FF9F1C', 3); rr(c, -24, -16, 48, 10, 5, '#FFD23F', 3); circ(c, -10, 4, 7, '#fff', 2); rr(c, 2, -2, 14, 12, 3, '#5BD68A', 2); circ(c, -10, 4, 2, '#FF5C5C', 0); },
    pinwheel(c) { line(c, [0, 0, 0, 28], '#A47148', 5); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4); poly(c, [0, 0, 0, -22, 14, -10], RAINBOW[i + 1], 2.5); c.restore(); } circ(c, 0, 0, 4, '#fff', 2); },
    hourglass(c) { rr(c, -16, -24, 32, 6, 2, '#C98B5A', 3); rr(c, -16, 18, 32, 6, 2, '#C98B5A', 3); poly(c, [-13, -18, 13, -18, 2, 0, 13, 18, -13, 18, -2, 0], '#E8F7FF', 3); poly(c, [-8, 18, 8, 18, 0, 8], '#FFD23F', 0); poly(c, [-7, -12, 7, -12, 0, -2], '#FFD23F', 0); },
    clover(c) { line(c, [0, 4, 6, 26], '#3f9b4b', 4); for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4 + 0.78); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-16, -8, -10, -24, 0, -14); c.bezierCurveTo(10, -24, 16, -8, 0, 0); c.closePath(); fs(c, '#5BD68A', 2.5); c.restore(); } },
    helmet(c) { c.beginPath(); c.arc(0, 4, 22, Math.PI, 0); c.closePath(); fs(c, '#5E8BFF', 3); rr(c, -26, 2, 52, 8, 4, '#FFD23F', 3); rr(c, -4, -20, 8, 22, 2, '#fff', 0); gloss(c, -10, -9, 5, 3, -0.6, 0.7); },
    glasses(c) { circ(c, -13, 0, 11, '#E8F7FF', 4); circ(c, 13, 0, 11, '#E8F7FF', 4); line(c, [-2, 0, 2, 0], OUT, 4); line(c, [-24, -2, -28, -8], OUT, 4); line(c, [24, -2, 28, -8], OUT, 4); gloss(c, -16, -4, 3, 1.6, -0.6, 0.9); gloss(c, 10, -4, 3, 1.6, -0.6, 0.9); },
    piggy(c) { ell(c, 0, 2, 24, 18, '#FF9EC4', 3); rr(c, -16, 14, 8, 10, 3, '#FF9EC4', 3); rr(c, 8, 14, 8, 10, 3, '#FF9EC4', 3); poly(c, [-14, -12, -10, -22, -4, -14], '#FF7EB6', 2.5); ell(c, 18, 2, 7, 6, '#FF7EB6', 2.5); circ(c, 16, 2, 1.2, OUT, 0); circ(c, 20, 2, 1.2, OUT, 0); circ(c, 6, -6, 2, OUT, 0); rr(c, -8, -16, 12, 3, 1, OUT, 0); },
    heart(c) { c.beginPath(); c.moveTo(0, 22); c.bezierCurveTo(-34, -2, -18, -28, 0, -10); c.bezierCurveTo(18, -28, 34, -2, 0, 22); c.closePath(); fs(c, '#FF5C7A', 3); gloss(c, -10, -8, 5, 3, -0.6, 0.8); },
    dice(c) { c.rotate(0.2); rr(c, -20, -20, 40, 40, 8, '#fff', 3); for (const [x, y] of [[-9, -9], [9, 9], [0, 0], [-9, 9], [9, -9]]) circ(c, x, y, 3.5, '#FF5C7A', 0); },
    star: (c) => { star(c, 0, 2, 26, '#FFD23F', 3); gloss(c, -6, -6, 5, 2.5, -0.5, 0.8); },
    coin: (c) => { c.scale(3, 3); PICK.coin(c); },
    gear(c) { for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); rr(c, -6, -29, 12, 14, 3, '#AFC4DA', 3); c.restore(); } circ(c, 0, 0, 20, '#AFC4DA', 3); circ(c, 0, 0, 8, '#fff', 3); },
    kill: (c) => { c.translate(0, 2); ENEMY_DRAW.blob(c, 26, '#7BE495'); },
    heal: (c) => { c.scale(2.4, 2.4); c.translate(0, 1); PICK.food(c); },
    chest: (c) => { c.scale(1.7, 1.7); c.translate(0, 2); PICK.chest(c); },
  };
  const urlCache = new Map();
  // 배경 없는 아이콘 그림 주소. 테두리와 바탕은 CSS가 그린다.
  function iconURL(id) {
    let u = urlCache.get(id);
    if (u) return u;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 160;
    const c = cv.getContext('2d');
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.translate(80, 80); c.scale(2.05, 2.05);
    (ICON[id] || ICON.star)(c);
    u = cv.toDataURL();
    urlCache.set(id, u);
    return u;
  }

  /* ───────── 바닥과 꾸밈 ───────── */
  function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const GROUND = {
    park(c, R) {
      c.fillStyle = '#8FD86F'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9; i++) ell(c, 20 + R() * 216, 20 + R() * 216, 14 + R() * 12, 8 + R() * 6, '#9BE07B', 0);
      for (let i = 0; i < 22; i++) { const x = 10 + R() * 236, y = 12 + R() * 236; line(c, [x - 4, y - 6, x, y, x + 4, y - 6], '#73C459', 2.2); }
    },
    candy(c, R) {
      c.fillStyle = '#FFE6F0'; c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#FFD6E7'; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128);
      const cs = ['#FF8FC7', '#FFD23F', '#7AD7FF', '#B79BFF', '#7BE3B5'];
      for (let i = 0; i < 26; i++) { const x = 10 + R() * 236, y = 10 + R() * 236, a = R() * 3; line(c, [x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7], cs[i % 5], 3.2); }
    },
    ice(c, R) {
      c.fillStyle = '#DDF2FF'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++) ell(c, 24 + R() * 208, 24 + R() * 208, 18 + R() * 14, 9 + R() * 6, '#EEF9FF', 0, -0.4);
      for (let i = 0; i < 10; i++) { const x = 16 + R() * 210, y = 16 + R() * 210; line(c, [x, y, x + 12, y - 6, x + 18, y + 2], '#BFE2F7', 2); }
    },
    forest(c, R) {
      c.fillStyle = '#4A6E55'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9; i++) ell(c, 24 + R() * 208, 24 + R() * 208, 16 + R() * 14, 9 + R() * 7, '#41634C', 0);
      const cs = ['#FF9F45', '#FFD23F', '#D96C3A'];
      for (let i = 0; i < 16; i++) ell(c, 10 + R() * 236, 10 + R() * 236, 4, 2.4, cs[i % 3], 0, R() * 3);
    },
    volcano(c, R) {
      c.fillStyle = '#7A4A40'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9; i++) ell(c, 24 + R() * 208, 24 + R() * 208, 16 + R() * 14, 9 + R() * 7, '#6B3E36', 0);
      for (let i = 0; i < 7; i++) { const x = 20 + R() * 200, y = 20 + R() * 200; line(c, [x, y, x + 10, y + 8, x + 6, y + 18, x + 16, y + 24], '#FF8A3D', 2.5); line(c, [x, y, x + 10, y + 8, x + 6, y + 18, x + 16, y + 24], '#FFD98A', 1); }
    },
    space(c, R) {
      c.fillStyle = '#2B2E66'; c.fillRect(0, 0, 256, 256);
      c.strokeStyle = '#383C7D'; c.lineWidth = 3; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128); c.strokeRect(128, 0, 128, 128); c.strokeRect(0, 128, 128, 128);
      for (const [x, y] of [[10, 10], [118, 10], [10, 118], [118, 118]]) for (const [ox, oy] of [[0, 0], [128, 0], [0, 128], [128, 128]]) circ(c, x + ox, y + oy, 2.5, '#4A4F96', 0);
      for (let i = 0; i < 12; i++) star(c, 14 + R() * 228, 14 + R() * 228, 2 + R() * 2.5, i % 3 ? '#6F74C9' : '#FFE98A', 0, 4, 0.4);
    },
  };
  function ground(theme) {
    const key = 'g|' + theme;
    let s = cache.get(key);
    if (s) return s;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 512; // 두 배로 그려 두고 게임에서 절반으로 줄여 깐다
    const c = cv.getContext('2d');
    c.scale(2, 2);
    c.lineJoin = 'round'; c.lineCap = 'round';
    GROUND[theme](c, rng(theme.length * 7919 + 13));
    cache.set(key, cv);
    return cv;
  }
  const PROPS = {
    park: [
      (c) => { line(c, [0, 14, 0, 0], '#3f9b4b', 3); for (let i = 0; i < 5; i++) circ(c, Math.cos(i * TAU / 5) * 7, -4 + Math.sin(i * TAU / 5) * 7, 5, '#FF9EC4', 2); circ(c, 0, -4, 4, '#FFD23F', 2); },
      (c) => { circ(c, -10, 4, 11, '#5FBF5A', 3); circ(c, 10, 4, 11, '#5FBF5A', 3); circ(c, 0, -4, 13, '#6FD06A', 3); circ(c, -4, -6, 2, '#FF5C7A', 0); circ(c, 7, 2, 2, '#FF5C7A', 0); },
      (c) => { ell(c, 0, 4, 16, 11, '#B9C2CC', 3); gloss(c, -5, -1, 5, 2.5, -0.3, 0.6); },
    ],
    candy: [
      (c) => { line(c, [0, 18, 0, -2], '#fff', 4); circ(c, 0, -10, 12, '#FF8FC7', 3); c.beginPath(); c.arc(0, -10, 7, 0, 4.5); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); },
      (c) => { poly(c, [-12, 0, -22, -8, -22, 8], '#FFD23F', 2.5); poly(c, [12, 0, 22, -8, 22, 8], '#FFD23F', 2.5); ell(c, 0, 0, 13, 10, '#7AD7FF', 3); line(c, [-4, -8, -4, 8], '#fff', 2.5); line(c, [4, -8, 4, 8], '#fff', 2.5); },
      (c) => { ell(c, 0, 2, 17, 12, '#E2A76B', 3); ell(c, 0, 0, 17, 10, '#FF8FC7', 3); ell(c, 0, 0, 5, 3, '#FFE6F0', 2); line(c, [-9, -3, -6, -1], '#fff', 2); line(c, [8, 2, 11, 0], '#FFD23F', 2); },
    ],
    ice: [
      (c) => { circ(c, 0, 8, 12, '#fff', 3); circ(c, 0, -8, 9, '#fff', 3); circ(c, -3, -10, 1.3, OUT, 0); circ(c, 3, -10, 1.3, OUT, 0); poly(c, [0, -8, 8, -6, 0, -5], '#FF9F1C', 1.5); rr(c, -9, -3, 18, 4, 2, '#FF5C7A', 2); },
      (c) => { poly(c, [-10, 14, -6, -12, 0, 14], '#BFE9FF', 3); poly(c, [0, 14, 6, -18, 13, 14], '#D9F3FF', 3); },
      (c) => { ell(c, 0, 6, 18, 9, '#fff', 3); ell(c, -4, 3, 6, 2.5, '#EAF7FF', 0); },
    ],
    forest: [
      (c) => { rr(c, -4, 0, 8, 14, 3, '#FFF1DC', 3); c.beginPath(); c.arc(0, 0, 14, Math.PI, 0); c.closePath(); fs(c, '#FF6B6B', 3); circ(c, -6, -6, 2.5, '#fff', 0); circ(c, 5, -8, 2, '#fff', 0); },
      (c) => { rr(c, -12, -4, 24, 18, 4, '#9A6B4A', 3); ell(c, 0, -4, 12, 5, '#C99A6E', 3); ell(c, 0, -4, 6, 2.5, null, 1.5); },
      (c) => { line(c, [0, -10, 2, -16], '#3f9b4b', 3.5); ell(c, 0, 2, 16, 12, '#FF9F45', 3); ell(c, 0, 2, 7, 12, null, 1.5); poly(c, [-8, -2, -3, -2, -5.5, -6], '#FFE066', 0); poly(c, [8, -2, 3, -2, 5.5, -6], '#FFE066', 0); c.beginPath(); c.arc(0, 3, 6, 0.2, Math.PI - 0.2); c.strokeStyle = '#FFE066'; c.lineWidth = 2.5; c.stroke(); },
    ],
    volcano: [
      (c) => { ell(c, 0, 4, 17, 12, '#5A342D', 3); gloss(c, -6, -1, 5, 2.5, -0.3, 0.3); },
      (c) => { ell(c, 0, 4, 20, 10, '#FF8A3D', 3); ell(c, -2, 3, 12, 5, '#FFD98A', 0); circ(c, 8, 1, 2.5, '#FFF3A3', 0); },
      (c) => { poly(c, [-18, 14, -6, -10, 6, -10, 18, 14], '#8C5A4A', 3); ell(c, 0, -10, 6, 3, '#FF8A3D', 2.5); },
    ],
    space: [
      (c) => { ell(c, 0, 4, 19, 10, '#23265A', 3); ell(c, 0, 6, 12, 5, '#1B1D4A', 0); },
      (c) => { star(c, 0, 0, 13, '#FFE98A', 2.5, 4, 0.4); },
      (c) => { line(c, [0, 14, 0, 2], '#AFC4DA', 4); c.beginPath(); c.arc(0, -2, 13, 0.3, Math.PI - 0.3, true); c.closePath(); fs(c, '#E8F1FA', 3); circ(c, 0, -8, 3, '#FF5C7A', 2); },
    ],
  };
  function prop(theme, i) { return sprite(`d|${theme}|${i}`, 56, 56, PROPS[theme][i]); }

  return { OUT, RAINBOW, TAU, mix, light, dark, circ, ell, rr, poly, line, star, gloss, sprite, put,
    enemy, boss, hero, shot, pickup, iconURL, ground, prop, GEM_COL };
})();
