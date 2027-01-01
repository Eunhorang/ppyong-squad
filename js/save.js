/*
 * 뿅뿅 수호대 — 저장
 * 골드, 모은 수호대원, 훈련, 기록을 이 기기의 브라우저(localStorage)에 남긴다.
 */
'use strict';
const Save = (() => {
  const KEY = 'ppyong-squad-v1';
  const fresh = () => ({
    v: 1, gold: 0, heroes: ['mong'], hero: 'mong', map: 'park', endless: false,
    up: {}, cleared: {}, best: {}, endlessBest: {},
    stats: { kills: 0, bosses: 0, runs: 0, goldTotal: 0, maxLv: 0, maxEvoRun: 0, endlessBest: 0 },
    evoSeen: {}, seen: {}, ach: {},
    opt: { sfx: true, bgm: true, dmg: true, shake: true },
  });
  let d = fresh();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw), f = fresh();
        d = Object.assign(f, p);
        d.stats = Object.assign(fresh().stats, p.stats || {});
        d.opt = Object.assign(fresh().opt, p.opt || {});
      }
    } catch (e) { d = fresh(); }
    return d;
  }
  function write() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* 저장 공간이 막혀 있어도 게임은 계속된다 */ } }
  function reset() { d = fresh(); write(); return d; }

  // 도전 과제가 보는 숫자
  function stat(name) {
    if (name === 'evoCount') return Object.keys(d.evoSeen).length;
    if (name === 'heroes') return d.heroes.length;
    if (name.startsWith('c_')) return d.cleared[name.slice(2)] ? 1 : 0;
    return d.stats[name] || 0;
  }
  const achDone = (a) => stat(a.stat) >= a.goal;
  const achReady = () => DATA.ACHS.filter((a) => achDone(a) && !d.ach[a.id]).length;

  function mapOpen(i) { return i === 0 || !!d.cleared[DATA.MAPS[i - 1].id]; }

  return { load, write, reset, stat, achDone, achReady, mapOpen, get data() { return d; } };
})();
