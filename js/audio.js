/*
 * 뿅뿅 수호대 — 소리
 * 소리 파일 없이 Web Audio로 효과음과 배경 음악을 만들어 낸다.
 * 첫 터치 뒤에야 소리가 나므로(브라우저 규칙) ensure()는 터치 때 불린다.
 */
'use strict';
const Sfx = (() => {
  let ac = null, master, sfxG, bgmG;
  let sfxOn = true, bgmOn = true;
  const last = {};

  function ensure() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
      sfxG = ac.createGain(); sfxG.gain.value = sfxOn ? 0.5 : 0; sfxG.connect(master);
      bgmG = ac.createGain(); bgmG.gain.value = bgmOn ? 0.16 : 0; bgmG.connect(master);
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function tone(f, t, o = {}) {
    const t0 = ac.currentTime + (o.delay || 0), v = o.v == null ? 0.2 : o.v;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + t);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(v, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
    osc.connect(g); g.connect(o.dest || sfxG);
    osc.start(t0); osc.stop(t0 + t + 0.02);
  }
  let noiseBuf = null;
  function noise(t, o = {}) {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = ac.currentTime + (o.delay || 0);
    const src = ac.createBufferSource(), g = ac.createGain(), fl = ac.createBiquadFilter();
    src.buffer = noiseBuf;
    fl.type = o.type || 'lowpass'; fl.frequency.setValueAtTime(o.f || 1200, t0);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t0 + t);
    g.gain.setValueAtTime(o.v == null ? 0.25 : o.v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
    src.connect(fl); fl.connect(g); g.connect(o.dest || sfxG);
    src.start(t0); src.stop(t0 + t + 0.02);
  }

  const DEF = {
    shoot() { tone(900, 0.07, { type: 'triangle', f2: 420, v: 0.1 }); },
    hit() { tone(300, 0.05, { type: 'square', f2: 160, v: 0.07 }); },
    pop() { tone(520, 0.09, { type: 'sine', f2: 1300, v: 0.16 }); },
    gem() { tone(1200, 0.06, { type: 'sine', f2: 1800, v: 0.1 }); },
    coin() { tone(1320, 0.07, { type: 'square', v: 0.09 }); tone(1760, 0.14, { type: 'square', v: 0.09, delay: 0.06 }); },
    hurt() { tone(220, 0.22, { type: 'sawtooth', f2: 80, v: 0.2 }); noise(0.15, { f: 900, v: 0.15 }); },
    boom() { noise(0.4, { f: 1400, f2: 120, v: 0.4 }); tone(140, 0.3, { type: 'sine', f2: 40, v: 0.3 }); },
    zap() { noise(0.12, { type: 'highpass', f: 2500, v: 0.16 }); tone(1600, 0.1, { type: 'sawtooth', f2: 300, v: 0.08 }); },
    ice() { tone(2000, 0.12, { type: 'sine', f2: 2600, v: 0.08 }); tone(2600, 0.16, { type: 'sine', v: 0.06, delay: 0.05 }); },
    splash() { noise(0.25, { f: 2200, f2: 400, v: 0.2 }); },
    level() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { type: 'square', v: 0.14, delay: i * 0.08 })); },
    pick() { tone(660, 0.08, { type: 'triangle', v: 0.16 }); tone(990, 0.14, { type: 'triangle', v: 0.16, delay: 0.07 }); },
    evo() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, { type: 'triangle', v: 0.16, delay: i * 0.07 })); noise(0.6, { type: 'highpass', f: 4000, v: 0.08, delay: 0.3 }); },
    chest() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.16, { type: 'square', v: 0.12, delay: i * 0.1 })); },
    tick() { tone(1000, 0.03, { type: 'square', v: 0.07 }); },
    warn() { tone(330, 0.3, { type: 'sawtooth', v: 0.16 }); tone(330, 0.3, { type: 'sawtooth', v: 0.16, delay: 0.4 }); tone(330, 0.5, { type: 'sawtooth', v: 0.16, delay: 0.8 }); },
    win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, { type: 'square', v: 0.14, delay: i * 0.13 })); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, { type: 'triangle', v: 0.18, delay: i * 0.2 })); },
    click() { tone(700, 0.05, { type: 'triangle', f2: 1000, v: 0.14 }); },
    buy() { tone(880, 0.08, { type: 'square', v: 0.1 }); tone(1175, 0.08, { type: 'square', v: 0.1, delay: 0.08 }); tone(1568, 0.18, { type: 'square', v: 0.1, delay: 0.16 }); },
    no() { tone(200, 0.12, { type: 'square', v: 0.1 }); },
    heal() { tone(523, 0.1, { type: 'sine', v: 0.16 }); tone(784, 0.2, { type: 'sine', v: 0.16, delay: 0.09 }); },
    revive() { [262, 392, 523, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', v: 0.18, delay: i * 0.09 })); },
  };
  const GAP = { shoot: 0.09, hit: 0.06, pop: 0.05, gem: 0.05, zap: 0.1, boom: 0.1, ice: 0.12, splash: 0.12, coin: 0.06 };
  function play(name) {
    if (!sfxOn || !ensure()) return;
    const now = ac.currentTime, gap = GAP[name] || 0.03;
    if (last[name] && now - last[name] < gap) return;
    last[name] = now;
    DEF[name]();
  }

  /* ── 배경 음악: 8분음표 32칸짜리 짧은 가락을 되풀이한다 ── */
  const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const _ = null;
  const SONGS = {
    lobby: { bpm: 104, root: 60, scale: MAJ, wave: 'triangle',
      lead: [4, _, 2, _, 0, _, 2, 4, 5, _, 4, _, 2, _, _, _, 4, _, 2, _, 0, _, 2, 4, 1, _, 2, _, 0, _, _, _],
      bass: [0, _, 4, _, 0, _, 4, _, 3, _, 7, _, 3, _, 7, _, 0, _, 4, _, 0, _, 4, _, 4, _, 8, _, 0, _, 4, _] },
    battle: { bpm: 138, root: 60, scale: MAJ, wave: 'square',
      lead: [0, 2, 4, 2, 5, 4, 2, 0, 0, 2, 4, 7, 5, 4, 2, _, 4, 5, 7, 5, 9, 7, 5, 4, 2, 4, 5, 2, 0, _, 0, _],
      bass: [0, _, 0, 7, 0, _, 0, 7, 3, _, 3, 7, 3, _, 3, 7, 4, _, 4, 8, 4, _, 4, 8, 0, _, 0, 7, 0, 7, 0, _] },
    boss: { bpm: 152, root: 57, scale: MIN, wave: 'sawtooth',
      lead: [0, _, 0, 2, 3, _, 2, 0, 4, _, 4, 3, 2, _, 0, _, 0, _, 0, 2, 3, _, 5, 7, 6, 5, 4, 3, 2, _, 1, _],
      bass: [0, 0, 7, 0, 0, 0, 7, 0, 5, 5, 7, 5, 5, 5, 7, 5, 0, 0, 7, 0, 0, 0, 7, 0, 4, 4, 8, 4, 4, 8, 4, 4] },
  };
  let song = null, step = 0, nextT = 0, timer = 0, shift = 0;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const deg = (s, d) => s.root + shift + s.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  function tickBgm() {
    if (!song || !ac) return;
    const spb = 60 / song.bpm / 2;
    while (nextT < ac.currentTime + 0.2) {
      const i = step % 32, d = nextT - ac.currentTime;
      const l = song.lead[i], b = song.bass[i];
      if (l != null) tone(hz(deg(song, l) + 12), spb * 0.9, { type: song.wave, v: 0.22, delay: d, dest: bgmG });
      if (b != null) tone(hz(deg(song, b) - 24), spb * 0.8, { type: 'triangle', v: 0.5, delay: d, dest: bgmG });
      if (i % 2 === 1) noise(0.04, { type: 'highpass', f: 6000, v: 0.12, delay: d, dest: bgmG });
      if (i % 8 === 4) noise(0.1, { f: 1800, v: 0.22, delay: d, dest: bgmG });
      nextT += spb; step++;
    }
  }
  function music(name, transpose = 0) {
    const s = SONGS[name] || null;
    if (song === s && shift === transpose) return;
    song = s; shift = transpose; step = 0;
    clearInterval(timer);
    if (!s || !ensure()) return;
    nextT = ac.currentTime + 0.1;
    timer = setInterval(tickBgm, 70);
  }

  function setSfx(on) { sfxOn = on; if (sfxG) sfxG.gain.value = on ? 0.5 : 0; }
  function setBgm(on) { bgmOn = on; if (bgmG) bgmG.gain.value = on ? 0.16 : 0; }
  function suspend(b) { if (ac) (b ? ac.suspend() : ac.resume()); }

  return { ensure, play, music, setSfx, setBgm, suspend };
})();
