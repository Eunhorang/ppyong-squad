/*
 * 뿅뿅 수호대 — 메뉴와 창
 * 로비, 수호대·훈련·도감·도전 과제·설정 창, 게임 중 정보와 레벨 업·보물 상자·결과 창을 그린다.
 */
'use strict';
const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const { HEROES, WEAPONS, PASSIVES, MAPS, META, ACHS } = DATA;
  const sv = () => Save.data;
  const fmt = (n) => Math.floor(n).toLocaleString('ko-KR');
  const mmss = (t) => { t = Math.max(0, Math.floor(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  // 받침에 따라 조사 고르기: josa('물총', '과', '와') → '물총과'
  function josa(word, withFinal, without) {
    const c = word.charCodeAt(word.length - 1);
    const fin = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
    return word + (fin ? withFinal : without);
  }
  function badge(id, o = {}) {
    const def = WEAPONS[id] || PASSIVES[id], col = o.col || (def && def.color) || '#9ad8ff';
    const evo = def && def.evolved ? ' evo' : '';
    const lv = o.lv != null ? `<span class="lv${o.max ? ' max' : ''}">${o.lv}</span>` : '';
    return `<span class="badge${evo} ${o.cls || ''}" style="--c:${Art.light(col, 0.6)}"><img src="${Art.iconURL(id)}" alt="">${lv}</span>`;
  }
  function fillIcons(root = document) {
    root.querySelectorAll('.ic[data-icon]').forEach((el) => { el.style.backgroundImage = `url(${Art.iconURL(el.dataset.icon)})`; });
  }
  let toastT = 0;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, 1800);
  }
  const hero = () => HEROES.find((h) => h.id === sv().hero) || HEROES[0];

  /* ───────── 로비 ───────── */
  let mapI = 0, lobbyRaf = 0;
  function showLobby() {
    $('lobby').hidden = false; $('hud').hidden = true; $('joy').hidden = true;
    ['levelup', 'chest', 'pause', 'result', 'panel'].forEach((id) => { $(id).hidden = true; });
    mapI = Math.max(0, MAPS.findIndex((m) => m.id === sv().map));
    refreshLobby();
    Sfx.music('lobby');
    cancelAnimationFrame(lobbyRaf);
    lobbyRaf = requestAnimationFrame(lobbyTick);
  }
  function refreshLobby() {
    const h = hero(), m = MAPS[mapI], open = Save.mapOpen(mapI), cleared = !!sv().cleared[m.id];
    $('lobbyGold').textContent = fmt(sv().gold); $('panelGold').textContent = fmt(sv().gold);
    $('heroName').textContent = h.name; $('heroKind').textContent = h.kind;
    $('mapName').textContent = m.name; $('mapTag').textContent = m.tag;
    $('mapThumb').classList.toggle('locked', !open);
    const bd = $('mapBadge');
    bd.textContent = !open ? '잠김' : cleared ? '지켜 냄' : ''; bd.classList.toggle('lock', !open);
    const best = sv().endlessBest[m.id];
    $('mapInfo').textContent = !open ? `${MAPS[mapI - 1].name}에서 이기면 열려요`
      : sv().endless && cleared ? (best ? `가장 오래 버틴 기록 ${mmss(best)}` : '얼마나 오래 버틸 수 있을까요?')
        : `${m.dur / 60}분 버티기 · 보상 ${fmt(cleared ? m.reward * 0.4 : m.reward)}골드`;
    $('endlessWrap').hidden = !cleared;
    $('endlessChk').checked = !!sv().endless;
    $('mapPrev').disabled = mapI === 0; $('mapNext').disabled = mapI === MAPS.length - 1;
    $('goBtn').disabled = !open;
    const n = Save.achReady();
    $('achDot').hidden = !n; $('achDot').textContent = n;
    drawMapThumb(m);
  }
  function drawMapThumb(m) {
    const cv = $('mapCv');
    cv.width = 640; cv.height = 320;
    const c = cv.getContext('2d');
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.save(); c.scale(0.5, 0.5); c.fillStyle = c.createPattern(Art.ground(m.theme), 'repeat'); c.fillRect(0, 0, 1280, 640); c.restore();
    c.scale(2, 2);
    [[26, 30], [150, 22], [290, 40], [70, 130], [205, 140], [300, 120]].forEach(([x, y], i) => Art.put(c, Art.prop(m.theme, i % 3), x, y));
    m.enemies.slice(0, 5).forEach((en, i) => {
      const d = DATA.ENEMIES[en.a];
      Art.put(c, Art.enemy(d.shape, en.c, m.theme, d.r), 40 + i * 38, 88 + (i % 2) * 24);
    });
    Art.put(c, Art.boss(m.boss.color, m.boss.hat, 40), 262, 78);
  }
  function lobbyTick(ts) {
    if ($('lobby').hidden) return;
    lobbyRaf = requestAnimationFrame(lobbyTick);
    const cv = $('heroCv');
    if (cv.width !== 520) { cv.width = 520; cv.height = 520; }
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 520, 520);
    c.globalAlpha = 0.2; Art.ell(c, 260, 452, 120, 30, '#1a1035', 0); c.globalAlpha = 1;
    c.translate(260, 448);
    Art.hero(c, hero(), ts / 1000, false, false, 5.2);
  }
  function drawHeroStill(cv, h, size = 240, sc = 2.6) {
    cv.width = cv.height = size;
    const c = cv.getContext('2d');
    c.translate(size / 2, size * 0.9);
    Art.hero(c, h, 0.4, false, false, sc);
  }
  function stepMap(d) {
    mapI = Math.max(0, Math.min(MAPS.length - 1, mapI + d));
    if (Save.mapOpen(mapI)) { sv().map = MAPS[mapI].id; Save.write(); }
    Sfx.play('click'); refreshLobby();
  }
  function go() {
    const m = MAPS[mapI];
    if (!Save.mapOpen(mapI)) { Sfx.play('no'); return; }
    Sfx.ensure(); Sfx.play('pick');
    $('lobby').hidden = true; $('hud').hidden = false; $('result').hidden = true;
    lastSlots = '';
    Game.start(m.id, hero().id, sv().endless && sv().cleared[m.id]);
  }

  /* ───────── 로비에서 여는 창 ───────── */
  let panelName = '';
  const PANELS = {
    heroes: { title: '수호대', render: renderHeroes },
    train: { title: '훈련', render: renderTrain },
    book: { title: '무기 도감', render: renderBook },
    ach: { title: '도전 과제', render: renderAch },
    set: { title: '설정', render: renderSet },
  };
  function openPanel(name) {
    panelName = name;
    $('panelTitle').textContent = PANELS[name].title;
    $('panel').hidden = false;
    PANELS[name].render();
    $('panelBody').scrollTop = 0;
    Sfx.play('click');
  }
  function rerender() { const y = $('panelBody').scrollTop; PANELS[panelName].render(); $('panelBody').scrollTop = y; refreshLobby(); }
  function spend(cost) {
    if (sv().gold < cost) { Sfx.play('no'); toast(`골드가 ${fmt(cost - sv().gold)} 모자라요`); return false; }
    sv().gold -= cost; Save.write(); Sfx.play('buy');
    return true;
  }

  function renderHeroes() {
    const body = $('panelBody');
    body.innerHTML = `<div class="grid">${HEROES.map((h) => {
      const own = sv().heroes.includes(h.id), on = sv().hero === h.id, w = WEAPONS[h.weapon];
      return `<div class="card hero-card${on ? ' on' : ''}${own ? '' : ' locked'}">
        <canvas data-hero="${h.id}"></canvas>
        <h3>${h.name}<small>${h.kind}</small></h3>
        <p>${h.line}</p>
        <p class="trait">${h.trait}</p>
        <p class="with-icon">${badge(h.weapon, { cls: 'sm' })} 처음 무기: ${w.name}</p>
        ${on ? '<button class="btn mint" disabled>함께 출동 중</button>'
    : own ? `<button class="btn" data-pick="${h.id}">이 친구로 출동</button>`
      : `<button class="btn ${sv().gold >= h.cost ? 'pink' : 'ghost'}" data-buy="${h.id}"><i class="ic" data-icon="coin"></i>${fmt(h.cost)}</button>`}
      </div>`;
    }).join('')}</div>`;
    body.querySelectorAll('canvas[data-hero]').forEach((cv) => drawHeroStill(cv, HEROES.find((h) => h.id === cv.dataset.hero)));
    fillIcons(body);
  }
  function renderTrain() {
    $('panelBody').innerHTML = `<p class="sheet-note">골드로 수호대를 튼튼하게 만들어요. 한 번 올린 훈련은 사라지지 않아요.</p>${META.map((m) => {
      const lv = sv().up[m.id] || 0, max = lv >= m.max, cost = DATA.metaCost(m, lv);
      return `<div class="row${max ? ' done' : ''}">
        ${badge(m.icon, { col: '#ffd23f' })}
        <div class="grow"><h3>${m.name}</h3><p>${m.text}</p>
          <div class="pips">${Array.from({ length: m.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div></div>
        ${max ? '<button class="btn mint" disabled>다 올렸어요</button>'
    : `<button class="btn ${sv().gold >= cost ? '' : 'ghost'}" data-up="${m.id}"><i class="ic" data-icon="coin"></i>${fmt(cost)}</button>`}
      </div>`;
    }).join('')}`;
    fillIcons($('panelBody'));
  }
  function renderBook() {
    const rows = DATA.WEAPON_IDS.map((id) => {
      const w = WEAPONS[id], ps = PASSIVES[w.needs], ev = WEAPONS[w.evo], seen = !!sv().evoSeen[w.evo];
      return `<div class="row">
        <div class="grow">
          <div class="recipe">${badge(id)} + ${badge(w.needs)} = ${badge(w.evo, { cls: seen ? '' : 'unknown' })}</div>
          <p class="recipe-names">${w.name} + ${ps.name} → ${seen ? ev.name : '???'}</p>
          <p>${w.desc}</p>
        </div></div>`;
    }).join('');
    const ps = DATA.PASSIVE_IDS.map((id) => `<div class="row">${badge(id)}<div class="grow"><h3>${PASSIVES[id].name}</h3><p>${PASSIVES[id].text}</p></div></div>`).join('');
    $('panelBody').innerHTML = `<p class="sheet-note">무기를 5레벨까지 올리고 짝꿍 물건을 가지고 있으면 초진화할 수 있어요. 지금까지 만난 초진화 무기는 ${Object.keys(sv().evoSeen).length}가지예요.</p>
      <h3 class="sec-title">무기와 초진화</h3>${rows}<h3 class="sec-title">도우미 물건</h3>${ps}`;
  }
  function renderAch() {
    const list = ACHS.slice().sort((a, b) => rank(a) - rank(b));
    function rank(a) { return sv().ach[a.id] ? 2 : Save.achDone(a) ? 0 : 1; }
    $('panelBody').innerHTML = list.map((a) => {
      const cur = Math.min(a.goal, Save.stat(a.stat)), done = cur >= a.goal, got = !!sv().ach[a.id];
      const prog = a.stat === 'endlessBest' ? `${mmss(cur)} / ${mmss(a.goal)}` : a.goal > 1 ? `${fmt(cur)} / ${fmt(a.goal)}` : '';
      return `<div class="row${got ? ' done' : ''}">
        <div class="grow"><h3>${a.name}</h3><p>${a.desc}${prog ? ` (${prog})` : ''}</p><div class="bar"><i style="width:${cur / a.goal * 100}%"></i></div></div>
        ${got ? '<button class="btn mint" disabled>받았어요</button>'
    : done ? `<button class="btn pink" data-ach="${a.id}"><i class="ic" data-icon="coin"></i>${fmt(a.reward)} 받기</button>`
      : `<button class="btn ghost" disabled><i class="ic" data-icon="coin"></i>${fmt(a.reward)}</button>`}
      </div>`;
    }).join('');
    fillIcons($('panelBody'));
  }
  let resetArmed = false;
  function renderSet() {
    const o = sv().opt, row = (k, t) => `<label><input type="checkbox" data-opt="${k}"${o[k] ? ' checked' : ''}><span class="switch"></span>${t}</label>`;
    resetArmed = false;
    $('panelBody').innerHTML = `<div class="set-list">${row('sfx', '효과음')}${row('bgm', '배경 음악')}${row('dmg', '피해 숫자 보기')}${row('shake', '화면 흔들림')}</div>
      <h3 class="sec-title">이렇게 해요</h3>
      <ul class="help">
        <li>화면 아무 곳이나 누른 채 끌면 그쪽으로 움직여요. 키보드 방향키로도 돼요.</li>
        <li>무기는 알아서 나가요. 젤리를 피하면서 별사탕을 주우면 레벨이 올라요.</li>
        <li>무기와 도우미 물건은 여섯 개씩 가질 수 있어요.</li>
        <li>홈 화면에 추가해 두면 화면 가득 크게 볼 수 있어요.</li>
      </ul>
      <h3 class="sec-title">그 밖에</h3>
      <div class="pop-btns" style="justify-content:flex-start">
        ${document.documentElement.requestFullscreen ? '<button class="btn ghost" id="fsBtn">화면 가득 채우기</button>' : ''}
        <button class="btn ghost" id="resetBtn">처음부터 다시 하기</button>
      </div>
      <p class="credit">글꼴: 배달의민족 주아체 (SIL 오픈 폰트 라이선스)</p>`;
  }
  function applyOpt() { Sfx.setSfx(sv().opt.sfx); Sfx.setBgm(sv().opt.bgm); }

  /* ───────── 게임 중 정보 ───────── */
  let lastSlots = '', bannerT = 0;
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function hud(S) {
    const p = S.p;
    $('xpFill').style.width = Math.min(100, p.xp / p.need * 100) + '%';
    setText('lvText', '레벨 ' + p.lv);
    setText('killText', fmt(S.kills));
    setText('goldText', fmt(S.gold));
    const left = S.map.dur - S.t;
    setText('timeText', S.endless || left < 0 ? mmss(S.t) : mmss(Math.ceil(left)));
    $('timeText').classList.toggle('last', !S.endless && left < 30);
    const b = S.boss;
    $('bossBar').hidden = !b;
    if (b) { setText('bossName', b.boss.name); $('bossFill').style.width = Math.max(0, b.hp / b.maxHp * 100) + '%'; }
    const key = S.weapons.map((w) => w.id + w.lv).join() + '|' + S.passives.map((x) => x.id + x.lv).join();
    if (key !== lastSlots) { lastSlots = key; $('slotsW').innerHTML = buildHTML(S.weapons, []); $('slotsP').innerHTML = buildHTML([], S.passives); }
  }
  function buildHTML(weapons, passives) {
    return weapons.map((w) => badge(w.id, w.def.evolved ? { lv: '★', max: 1 } : { lv: w.lv, max: w.lv >= DATA.WEAPON_MAX })).join('')
      + passives.map((x) => badge(x.id, { lv: x.lv, max: x.lv >= DATA.PASSIVE_MAX })).join('');
  }
  function joy(on, x, y, dx, dy) {
    const j = $('joy');
    j.hidden = !on;
    if (!on) return;
    j.style.left = x + 'px'; j.style.top = y + 'px';
    $('joyKnob').style.transform = `translate(${dx}px, ${dy}px)`;
  }
  function banner(title, sub, kind) {
    const b = $('banner');
    b.className = 'banner ' + (kind || '');
    b.firstElementChild.textContent = title; b.lastElementChild.textContent = sub || '';
    b.hidden = true; void b.offsetWidth; b.hidden = false; // 움직임을 처음부터 다시
    clearTimeout(bannerT);
    bannerT = setTimeout(() => { b.hidden = true; }, 2600);
  }

  /* ───────── 레벨 업 ───────── */
  let luReadyAt = 0, curChoices = [];
  function describe(c, S) {
    if (c.kind === 'heal') return { icon: 'heal', col: '#ff9ec4', name: '사과 한 입', tag: '보너스', text: '체력을 30% 채워요' };
    if (c.kind === 'gold') return { icon: 'coin', col: '#ffd23f', name: '용돈', tag: '보너스', text: '골드 30을 받아요' };
    if (c.kind === 'evo') { const d = WEAPONS[c.id]; return { icon: c.id, name: d.name, tag: '초진화', text: d.desc, evo: true }; }
    if (c.kind === 'weapon') {
      const d = WEAPONS[c.id], pal = S.passives.some((x) => x.id === d.needs);
      return { icon: c.id, name: d.name, tag: c.lv === 1 ? '새 무기' : '레벨 ' + c.lv, isNew: c.lv === 1,
        text: c.lv === 1 ? d.desc : DATA.upText(d.ups[c.lv - 2]), hint: `${josa(PASSIVES[d.needs].name, '과', '와')} 만나면 초진화`, pal };
    }
    const d = PASSIVES[c.id], mates = DATA.WEAPON_IDS.filter((id) => WEAPONS[id].needs === c.id);
    return { icon: c.id, name: d.name, tag: c.lv === 1 ? '새 물건' : '레벨 ' + c.lv, isNew: c.lv === 1, text: d.text,
      hint: '짝꿍 무기: ' + mates.map((id) => WEAPONS[id].name).join(', '), pal: S.weapons.some((w) => mates.includes(w.id)) };
  }
  function levelup(choices, rerolls, lv) {
    const S = Game.state;
    curChoices = choices;
    $('luTitle').textContent = `레벨 ${lv}!`;
    $('choices').innerHTML = choices.map((c, i) => {
      const d = describe(c, S);
      const def = WEAPONS[d.icon] || PASSIVES[d.icon];
      return `<button class="choice${d.evo ? ' evo' : ''}" data-i="${i}">
        ${d.pal ? '<span class="pal">초진화 짝꿍</span>' : ''}
        ${badge(d.icon, { col: d.col || (def && def.color) })}
        <span class="txt"><h3>${d.name}</h3><span class="tag${d.isNew ? ' new' : ''}">${d.tag}</span><p>${d.text}</p>${d.hint ? `<span class="hint">${d.hint}</span>` : ''}</span>
      </button>`;
    }).join('');
    $('rerollBtn').hidden = rerolls <= 0;
    $('rerollN').textContent = `(${rerolls}번 남음)`;
    $('levelup').hidden = false;
    luReadyAt = performance.now() + 350; // 움직이던 손가락에 잘못 눌리지 않게
    if (Game.debug.bot) setTimeout(() => { // 시험용: 초진화, 무기, 물건 순으로 고른다
      if ($('levelup').hidden) return;
      const rank = (c) => ({ evo: 0, weapon: 1, passive: 2 }[c.kind] ?? 3);
      $('levelup').hidden = true; Game.choose(curChoices.slice().sort((a, b) => rank(a) - rank(b))[0]);
    }, 30);
  }

  /* ───────── 보물 상자 ───────── */
  function chest(got, gold) {
    const S = Game.state;
    const items = got.map((c, i) => {
      const d = describe(c, S);
      return `<div class="chest-item" style="animation-delay:${0.9 + i * 0.25}s">${badge(d.icon, { cls: 'sm' })}<span>${d.name}<small>${d.evo ? '초진화!' : d.tag}</small></span></div>`;
    });
    items.push(`<div class="chest-item" style="animation-delay:${0.9 + got.length * 0.25}s">${badge('coin', { cls: 'sm', col: '#ffd23f' })}<span>골드<small>+${fmt(gold)}</small></span></div>`);
    if (!got.length) items.push(`<div class="chest-item" style="animation-delay:1.15s">${badge('heal', { cls: 'sm', col: '#ff9ec4' })}<span>사과<small>체력 회복</small></span></div>`);
    $('chestItems').innerHTML = items.join('');
    $('chest').hidden = false;
    luReadyAt = performance.now() + 900;
    got.forEach((_, i) => setTimeout(() => Sfx.play('tick'), 900 + i * 250));
    if (Game.debug.bot) setTimeout(closeChest, 30);
  }
  function closeChest() {
    if ($('chest').hidden) return;
    $('chest').hidden = true; Sfx.play('pick');
    Game.closeModal();
  }

  /* ───────── 멈춤 ───────── */
  let quitArmed = false;
  function pause() {
    if (!Game.pause()) return;
    const S = Game.state;
    $('pauseBuild').innerHTML = buildHTML(S.weapons, S.passives);
    $('pause').querySelectorAll('[data-opt]').forEach((el) => { el.checked = sv().opt[el.dataset.opt]; });
    quitArmed = false; $('quitBtn').textContent = '그만하기';
    $('pause').hidden = false;
    Sfx.suspend(true);
  }
  function resume() { $('pause').hidden = true; Sfx.suspend(false); Game.resume(); }

  /* ───────── 결과 ───────── */
  function over(r) {
    $('hud').hidden = true; $('joy').hidden = true; $('pause').hidden = true; $('levelup').hidden = true; $('chest').hidden = true;
    Sfx.suspend(false);
    $('resTitle').textContent = r.win ? '지켜 냈어요!' : r.quit ? '출동 끝!' : '아쉬워요!';
    $('resSub').textContent = r.win ? (r.first ? `${r.map.name}에 평화가 찾아왔어요` : `${josa(r.map.name, '을', '를')} 또 한 번 지켜 냈어요`)
      : r.endless ? `끝없는 도전에서 ${mmss(r.time)} 버텼어요` : r.quit ? '모은 골드는 그대로 가져가요' : '훈련하고 다시 도전해 봐요';
    drawHeroStill($('resCv'), hero());
    $('resStats').innerHTML = `<dt>버틴 시간</dt><dd>${mmss(r.time)}${r.record ? ' <span class="stamp">새 기록</span>' : ''}</dd>
      <dt>물리친 젤리</dt><dd>${fmt(r.kills)}마리</dd><dt>레벨</dt><dd>${r.lv}</dd><dt>초진화</dt><dd>${r.evo}번</dd>`;
    $('resGold').innerHTML = `<span>주운 골드 ${fmt(r.found)}</span><span>젤리 퇴치 ${fmt(r.killGold)}</span>${r.bonus ? `<span>지켜 낸 보상 ${fmt(r.bonus)}</span>` : ''}
      <span class="sum"><i class="ic" data-icon="coin"></i>+${fmt(r.gold)}</span>`;
    fillIcons($('resGold'));
    $('resBuild').innerHTML = buildHTML(r.weapons, r.passives);
    const n = Save.achReady(), next = MAPS[MAPS.indexOf(r.map) + 1];
    const note = r.first && next ? `새 맵이 열렸어요: ${next.name}` : n ? `받을 수 있는 도전 과제 보상이 ${n}개 있어요` : '';
    $('resNote').hidden = !note; $('resNote').textContent = note;
    $('result').hidden = false;
    luReadyAt = performance.now() + 700;
    if (Game.debug.bot) console.log('[bot] result', JSON.stringify({ win: r.win, time: Math.round(r.time), kills: r.kills, lv: r.lv, gold: r.gold, evo: r.evo }));
  }

  /* ───────── 누르기 ───────── */
  function bind() {
    const ready = () => performance.now() >= luReadyAt;
    $('goBtn').onclick = go;
    $('mapPrev').onclick = () => stepMap(-1);
    $('mapNext').onclick = () => stepMap(1);
    $('heroStage').onclick = () => openPanel('heroes');
    $('setBtn').onclick = () => openPanel('set');
    $('endlessChk').onchange = (e) => { sv().endless = e.target.checked; Save.write(); Sfx.play('click'); refreshLobby(); };
    document.querySelectorAll('.nav-btn').forEach((b) => { b.onclick = () => openPanel(b.dataset.panel); });
    $('panelClose').onclick = () => { $('panel').hidden = true; Sfx.play('click'); refreshLobby(); };
    $('panel').addEventListener('click', (e) => { if (e.target === $('panel')) $('panelClose').onclick(); });

    $('panelBody').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.pick) { sv().hero = d.pick; Save.write(); Sfx.play('pick'); rerender(); }
      else if (d.buy) {
        const h = HEROES.find((x) => x.id === d.buy);
        if (spend(h.cost)) { sv().heroes.push(h.id); sv().hero = h.id; Save.write(); toast(`${josa(h.name, '이', '가')} 수호대에 들어왔어요`); rerender(); }
      } else if (d.up) {
        const m = META.find((x) => x.id === d.up), lv = sv().up[m.id] || 0;
        if (lv < m.max && spend(DATA.metaCost(m, lv))) { sv().up[m.id] = lv + 1; Save.write(); rerender(); }
      } else if (d.ach) {
        const a = ACHS.find((x) => x.id === d.ach);
        if (Save.achDone(a) && !sv().ach[a.id]) { sv().ach[a.id] = 1; sv().gold += a.reward; sv().stats.goldTotal += a.reward; Save.write(); Sfx.play('buy'); toast(`골드 ${fmt(a.reward)}을 받았어요`); rerender(); }
      } else if (b.id === 'fsBtn') {
        if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
      } else if (b.id === 'resetBtn') {
        if (!resetArmed) { resetArmed = true; b.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; b.classList.add('pink'); Sfx.play('no'); }
        else { Save.reset(); applyOpt(); mapI = 0; toast('처음으로 돌아갔어요'); rerender(); }
      }
    });
    document.addEventListener('change', (e) => {
      const k = e.target.dataset && e.target.dataset.opt;
      if (!k) return;
      sv().opt[k] = e.target.checked; Save.write(); applyOpt(); Sfx.play('click');
    });

    $('choices').addEventListener('click', (e) => {
      const b = e.target.closest('.choice');
      if (!b || !ready()) return;
      $('levelup').hidden = true;
      Game.choose(curChoices[+b.dataset.i]);
    });
    $('rerollBtn').onclick = () => { if (ready()) Game.reroll(); };
    $('chestOk').onclick = () => { if (ready()) closeChest(); };
    $('pauseBtn').onclick = pause;
    $('resumeBtn').onclick = resume;
    $('quitBtn').onclick = () => {
      if (!quitArmed) { quitArmed = true; $('quitBtn').textContent = '정말 그만할까요?'; Sfx.play('no'); return; }
      Game.quit();
    };
    $('againBtn').onclick = () => { if (ready()) { Game.stop(); go(); } };
    $('toLobbyBtn').onclick = () => { if (ready()) { Game.stop(); Sfx.play('click'); showLobby(); } };

    document.addEventListener('visibilitychange', () => { if (document.hidden && Game.state && !Game.state.modal) pause(); });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('pointerdown', () => { Sfx.ensure(); if (!Game.state) Sfx.music('lobby'); }, { once: true });
  }

  function boot() {
    Save.load(); applyOpt();
    const q = new URLSearchParams(location.search);
    if (q.has('bot')) { Game.debug.bot = true; Game.debug.speed = +q.get('speed') || 1; }
    Game.init($('cv'), { hud, joy, banner, levelup, chest, over, pause });
    fillIcons();
    bind();
    showLobby();
    if (q.has('bot') && q.get('map')) { sv().map = q.get('map'); mapI = MAPS.findIndex((m) => m.id === q.get('map')); if (q.get('hero')) sv().hero = q.get('hero'); go(); }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  if (document.fonts && document.fonts.load) document.fonts.load('20px Jua').then(boot, boot); else boot();

  return { toast };
})();
