/*
 * 뿅뿅 수호대 — 게임 자료
 * 캐릭터, 무기, 도우미 물건, 훈련, 젤리 몬스터, 맵, 도전 과제를 모아 둔 곳.
 * 숫자를 바꾸면 게임 난이도가 바뀐다.
 */
'use strict';
const DATA = (() => {

  /* ───────── 수호대원 ───────── */
  // mods: hp·speed·might·area·growth·greed·magnet·luck은 더해지는 비율, cd는 줄어드는 비율,
  //       crit·armor는 더해지는 확률/비율, amount·revive는 더해지는 개수
  const HEROES = [
    { id: 'mong', name: '몽이', kind: '강아지', weapon: 'watergun', cost: 0,
      body: '#F6B35E', belly: '#FFE9C4', ear: 'dog', scarf: '#FF5C7A',
      line: '씩씩한 수호대 대장', trait: '레벨이 오를 때마다 체력을 10 회복해요', mods: {}, special: 'healOnLevel' },
    { id: 'nyang', name: '냥냥', kind: '고양이', weapon: 'ddakji', cost: 600,
      body: '#FFD86B', belly: '#FFF6D6', ear: 'cat', scarf: '#4FC3F7',
      line: '딱지치기 골목대장', trait: '이동 속도 +15%, 치명타 확률 +10%', mods: { speed: 0.15, crit: 0.10 } },
    { id: 'toto', name: '토토', kind: '토끼', weapon: 'boomerang', cost: 1000,
      body: '#FFFFFF', belly: '#FFE3EE', ear: 'rabbit', scarf: '#8E6CFF',
      line: '깡충깡충 재빠른 손', trait: '무기를 12% 더 빨리 다시 써요. 대신 체력이 15% 적어요', mods: { cd: 0.12, hp: -0.15 } },
    { id: 'gom', name: '곰곰', kind: '곰', weapon: 'bubble', cost: 1500,
      body: '#B98257', belly: '#F1D3B0', ear: 'bear', scarf: '#3DDBB4',
      line: '듬직한 방패 담당', trait: '체력 +40%, 받는 피해 -10%. 대신 조금 느려요', mods: { hp: 0.40, armor: 0.10, speed: -0.08 } },
    { id: 'peng', name: '펭펭', kind: '펭귄', weapon: 'icewand', cost: 2200,
      body: '#4A5A8C', belly: '#FFFFFF', ear: 'penguin', scarf: '#FFD23F',
      line: '얼음 마법 꿈나무', trait: '모든 무기의 크기와 범위 +20%', mods: { area: 0.20 } },
    { id: 'yeou', name: '여울', kind: '여우', weapon: 'cloud', cost: 3000,
      body: '#FF8A4C', belly: '#FFF3E0', ear: 'fox', scarf: '#3DDBB4',
      line: '똑똑한 작전 참모', trait: '경험치를 20% 더 얻어요', mods: { growth: 0.20 } },
    { id: 'daram', name: '다람', kind: '다람쥐', weapon: 'ball', cost: 3800,
      body: '#C98B5A', belly: '#FFE9C4', ear: 'squirrel', scarf: '#FF9F1C',
      line: '반짝이는 건 다 내 거', trait: '골드 +40%, 줍는 범위 +40%', mods: { greed: 0.40, magnet: 0.40 } },
    { id: 'robo', name: '삐빅', kind: '로봇', weapon: 'laser', cost: 5000,
      body: '#AFC4DA', belly: '#E8F1FA', ear: 'robot', scarf: '#FF5C7A',
      line: '계산은 나에게 맡겨', trait: '모든 무기의 개수 +1. 대신 조금 느려요', mods: { amount: 1, speed: -0.05 } },
    { id: 'yong', name: '용용', kind: '아기 용', weapon: 'rocket', cost: 6500,
      body: '#5BD68A', belly: '#FFF2B3', ear: 'dino', scarf: '#FF5C7A',
      line: '불꽃놀이가 제일 좋아', trait: '공격력 +25%', mods: { might: 0.25 } },
    { id: 'uni', name: '유니', kind: '유니콘', weapon: 'starfall', cost: 8000,
      body: '#FFFFFF', belly: '#F3E8FF', ear: 'unicorn', scarf: '#FF8AD8',
      line: '별을 부르는 행운의 친구', trait: '행운 +30%. 쓰러져도 한 번 다시 일어나요', mods: { luck: 0.30, revive: 1 } },
  ];

  /* ───────── 무기 ─────────
   * base: 1레벨 능력치, ups: 2~5레벨에 더해지는 값
   *   끝이 P인 이름은 1레벨 값의 몇 %를 더한다는 뜻 (dmgP: 30 → 피해량 +30%)
   * needs: 초진화에 필요한 도우미 물건, evo: 초진화한 무기
   */
  const WEAPONS = {
    watergun: { name: '물총', color: '#4FC3F7', type: 'shot', needs: 'clock', evo: 'rainbowcannon',
      desc: '가장 가까운 젤리에게 물방울을 쏴요',
      base: { dmg: 10, cd: 0.75, amount: 1, burst: 0.09, speed: 560, pierce: 1, size: 10, kind: 'drop', target: 'near' },
      ups: [{ amount: 1 }, { dmgP: 30 }, { amount: 1 }, { pierce: 1, cdP: -15 }, { amount: 1, dmgP: 30 }] },
    rainbowcannon: { name: '무지개 물대포', color: '#FF7EB6', type: 'shot', evolved: true, from: 'watergun',
      desc: '무지개 물줄기가 쉬지 않고 쏟아져요',
      base: { dmg: 15, cd: 0.11, amount: 1, burst: 0, speed: 720, pierce: 3, size: 12, kind: 'rdrop', target: 'near', jitter: 0.12 } },

    ddakji: { name: '딱지', color: '#FF6B6B', type: 'shot', needs: 'glove', evo: 'goldddakji',
      desc: '가까운 젤리 쪽으로 딱지를 부채꼴로 날려요',
      base: { dmg: 13, cd: 1.3, amount: 2, burst: 0, spread: 0.28, speed: 430, pierce: 3, size: 13, kind: 'ddakji', target: 'near', spin: 10 },
      ups: [{ amount: 1 }, { dmgP: 25 }, { amount: 1 }, { pierce: 2, cdP: -15 }, { amount: 1, dmgP: 25 }] },
    goldddakji: { name: '황금 왕딱지', color: '#FFD23F', type: 'shot', evolved: true, from: 'ddakji',
      desc: '황금 딱지가 사방으로 퍼져 나가요',
      base: { dmg: 32, cd: 1.1, amount: 12, burst: 0, speed: 460, pierce: 99, size: 19, kind: 'gddakji', target: 'all', spin: 12 } },

    boomerang: { name: '부메랑', color: '#FFB347', type: 'boomerang', needs: 'shoes', evo: 'tornado',
      desc: '멀리 날아갔다가 돌아오면서 두 번 맞혀요',
      base: { dmg: 12, cd: 1.7, amount: 1, speed: 520, range: 280, size: 16, area: 1, kind: 'boomerang', hitCd: 0.35 },
      ups: [{ dmgP: 25 }, { amount: 1 }, { areaP: 25 }, { amount: 1 }, { dmgP: 40, cdP: -15 }] },
    tornado: { name: '회오리 부메랑', color: '#3DDBB4', type: 'boomerang', evolved: true, from: 'boomerang',
      desc: '커다란 회오리가 네 방향을 휩쓸어요',
      base: { dmg: 30, cd: 1.4, amount: 4, speed: 600, range: 380, size: 24, area: 1, kind: 'tboomerang', hitCd: 0.25 } },

    ball: { name: '축구공', color: '#9AA5B1', type: 'bounce', needs: 'helmet', evo: 'fireball',
      desc: '젤리 사이를 통통 튕겨 다녀요',
      base: { dmg: 16, cd: 2.2, amount: 1, speed: 430, bounces: 4, size: 14, kind: 'ball' },
      ups: [{ bounces: 2 }, { amount: 1 }, { dmgP: 30 }, { amount: 1 }, { bounces: 3, dmgP: 30 }] },
    fireball: { name: '불꽃 슛', color: '#FF7A3D', type: 'bounce', evolved: true, from: 'ball',
      desc: '맞을 때마다 펑 터지는 불꽃 공이에요',
      base: { dmg: 38, cd: 1.8, amount: 3, speed: 520, bounces: 12, size: 17, kind: 'fball', explode: 70 } },

    rocket: { name: '폭죽 로켓', color: '#FF5C7A', type: 'rocket', needs: 'pinwheel', evo: 'starrocket',
      desc: '젤리를 따라가서 펑 터져요',
      base: { dmg: 24, cd: 2.3, amount: 1, speed: 340, radius: 70, area: 1, size: 15, kind: 'rocket' },
      ups: [{ dmgP: 25 }, { amount: 1 }, { areaP: 25 }, { amount: 1 }, { cdP: -20, dmgP: 25 }] },
    starrocket: { name: '별빛 대폭죽', color: '#B06CFF', type: 'rocket', evolved: true, from: 'rocket',
      desc: '크게 터지고 별 조각이 사방으로 튀어요',
      base: { dmg: 60, cd: 2.0, amount: 4, speed: 400, radius: 120, area: 1, size: 18, kind: 'srocket', sparks: 6 } },

    slingshot: { name: '새총', color: '#A47148', type: 'shot', needs: 'clover', evo: 'cannon',
      desc: '가장 튼튼한 젤리를 골라 세게 쏴요',
      base: { dmg: 42, cd: 1.8, amount: 1, burst: 0.12, speed: 820, pierce: 1, size: 11, kind: 'stone', target: 'strong', knock: 220 },
      ups: [{ dmgP: 35 }, { cdP: -15 }, { dmgP: 35 }, { amount: 1 }, { dmgP: 50, pierce: 1 }] },
    cannon: { name: '대포알 새총', color: '#4A4E69', type: 'shot', evolved: true, from: 'slingshot',
      desc: '뚫고 지나가며 터지는 대포알을 쏴요',
      base: { dmg: 150, cd: 1.2, amount: 2, burst: 0.15, speed: 860, pierce: 99, size: 17, kind: 'cannon', target: 'strong', explode: 90, knock: 300 } },

    icewand: { name: '얼음 마법봉', color: '#8FD8FF', type: 'shot', needs: 'glasses', evo: 'blizzard',
      desc: '맞은 젤리를 잠깐 꽁꽁 얼려요',
      base: { dmg: 12, cd: 1.2, amount: 1, burst: 0.1, speed: 460, pierce: 2, size: 12, kind: 'icicle', target: 'near', freeze: 1.0 },
      ups: [{ amount: 1 }, { freezeP: 40 }, { dmgP: 50 }, { amount: 1 }, { pierce: 2, cdP: -15 }] },
    blizzard: { name: '눈보라 지팡이', color: '#BFE9FF', type: 'shot', evolved: true, from: 'icewand',
      desc: '가끔 눈보라가 불어 화면의 젤리를 모두 얼려요',
      base: { dmg: 22, cd: 1.0, amount: 4, burst: 0.06, speed: 520, pierce: 4, size: 14, kind: 'icicle', target: 'near', freeze: 1.6, storm: 4.5, stormDmg: 30, stormFreeze: 2.0 } },

    tops: { name: '팽이', color: '#8E6CFF', type: 'orbit', needs: 'magnet', evo: 'thundertops',
      desc: '팽이가 내 둘레를 빙글빙글 돌아요',
      base: { dmg: 9, amount: 2, radius: 95, area: 1, rot: 3.4, dur: 3.5, cd: 2.6, size: 15, hitCd: 0.45, kind: 'top' },
      ups: [{ amount: 1 }, { dmgP: 30 }, { amount: 1, areaP: 15 }, { durP: 35 }, { amount: 1, dmgP: 30 }] },
    thundertops: { name: '번개 팽이', color: '#FFD23F', type: 'orbit', evolved: true, from: 'tops',
      desc: '번개 팽이 여섯 개가 멈추지 않고 돌아요',
      base: { dmg: 24, amount: 6, radius: 135, area: 1, rot: 4.6, dur: 1, cd: 0, perm: 1, size: 19, hitCd: 0.35, kind: 'ltop', knock: 120 } },

    bubble: { name: '비눗방울', color: '#9BE7FF', type: 'aura', needs: 'lunch', evo: 'rainbowshield',
      desc: '가까이 온 젤리를 아프고 느리게 해요',
      base: { dmg: 9, tick: 0.45, radius: 100, area: 1, slow: 0.15 },
      ups: [{ areaP: 20 }, { dmgP: 40 }, { areaP: 20 }, { dmgP: 40, slow: 0.1 }, { areaP: 25, dmgP: 40 }] },
    rainbowshield: { name: '무지개 보호막', color: '#FF9EC4', type: 'aura', evolved: true, from: 'bubble',
      desc: '커다란 보호막이 가끔 한 대를 대신 막아 줘요',
      base: { dmg: 24, tick: 0.35, radius: 180, area: 1, slow: 0.35, knock: 60, shield: 12, rainbow: 1 } },

    cloud: { name: '번개 구름', color: '#FFE066', type: 'strike', needs: 'piggy', evo: 'goldthunder',
      desc: '화면 속 젤리에게 번개가 떨어져요',
      base: { dmg: 18, cd: 1.5, amount: 1, radius: 48, area: 1 },
      ups: [{ amount: 1 }, { dmgP: 30 }, { amount: 1 }, { cdP: -20 }, { amount: 1, dmgP: 30 }] },
    goldthunder: { name: '황금 벼락', color: '#FFC107', type: 'strike', evolved: true, from: 'cloud',
      desc: '옆 젤리로 번지고 가끔 동전도 떨어뜨려요',
      base: { dmg: 52, cd: 1.3, amount: 5, radius: 55, area: 1, chain: 3, coin: 0.08, gold: 1 } },

    starfall: { name: '별똥별', color: '#FFD23F', type: 'fall', needs: 'hourglass', evo: 'starshower',
      desc: '하늘에서 별똥별이 떨어져요',
      base: { dmg: 20, cd: 2.6, amount: 2, radius: 60, area: 1, delay: 0.7, burn: 0 },
      ups: [{ amount: 1 }, { areaP: 20 }, { dmgP: 30 }, { amount: 1 }, { amount: 1, burn: 2 }] },
    starshower: { name: '별똥별 소나기', color: '#FF9F1C', type: 'fall', evolved: true, from: 'starfall',
      desc: '별똥별이 소나기처럼 쏟아져요',
      base: { dmg: 45, cd: 2.2, amount: 8, radius: 80, area: 1, delay: 0.6, burn: 3 } },

    balloon: { name: '물풍선', color: '#5BC0EB', type: 'lob', needs: 'lens', evo: 'kingballoon',
      desc: '터진 자리에 웅덩이가 남아 젤리가 느려져요',
      base: { dmg: 14, cd: 2.8, amount: 1, radius: 65, area: 1, dur: 3, slow: 0.4 },
      ups: [{ areaP: 20 }, { amount: 1 }, { dmgP: 35 }, { durP: 40 }, { amount: 1, dmgP: 20 }] },
    kingballoon: { name: '왕물풍선', color: '#3D8BFF', type: 'lob', evolved: true, from: 'balloon',
      desc: '아주 큰 웅덩이가 오래 남아요',
      base: { dmg: 36, cd: 2.4, amount: 3, radius: 135, area: 1, dur: 5, slow: 0.6, big: 1 } },

    laser: { name: '레이저 포인터', color: '#FF4D6D', type: 'beam', needs: 'clock', evo: 'rainbowlaser',
      desc: '빙글 도는 빛줄기가 젤리를 지져요',
      base: { dmg: 12, tick: 0.15, amount: 1, len: 260, area: 1, width: 18, rot: 2.0, dur: 2.8, cd: 2.8 },
      ups: [{ dmgP: 35 }, { areaP: 25 }, { durP: 40 }, { amount: 1 }, { dmgP: 40, cdP: -20 }] },
    rainbowlaser: { name: '무지개 레이저', color: '#B06CFF', type: 'beam', evolved: true, from: 'laser',
      desc: '무지개 빛줄기 세 개가 꺼지지 않고 돌아요',
      base: { dmg: 24, tick: 0.15, amount: 3, len: 380, area: 1, width: 22, rot: 2.4, dur: 1, cd: 0, perm: 1, rainbow: 1 } },

    planes: { name: '종이비행기', color: '#E8F1FA', type: 'minion', needs: 'pinwheel', evo: 'jets',
      desc: '내 곁을 날며 젤리에게 화살을 쏴요',
      base: { dmg: 9, cd: 1.1, amount: 2, speed: 620, size: 8, kind: 'plane', shot: 'dart' },
      ups: [{ dmgP: 30 }, { amount: 1 }, { cdP: -20 }, { amount: 1 }, { dmgP: 40 }] },
    jets: { name: '제트 편대', color: '#4FC3F7', type: 'minion', evolved: true, from: 'planes',
      desc: '제트기 네 대가 따라가는 미사일을 쏴요',
      base: { dmg: 28, cd: 0.7, amount: 4, speed: 520, size: 11, kind: 'jet', shot: 'missile', explode: 50, homing: 1 } },
  };
  const WEAPON_IDS = Object.keys(WEAPONS).filter((id) => !WEAPONS[id].evolved);
  const EVO_IDS = Object.keys(WEAPONS).filter((id) => WEAPONS[id].evolved);
  const WEAPON_MAX = 5;

  const UP_LABEL = {
    dmg: '피해량', cd: '다시 쓰는 시간', amount: '개수', pierce: '뚫는 횟수', area: '크기',
    dur: '지속 시간', bounces: '튕기는 횟수', freeze: '얼리는 시간',
  };
  function upText(up) {
    const out = [];
    for (const k in up) {
      const v = up[k];
      if (k === 'slow') out.push('더 느리게 만들어요');
      else if (k === 'burn') out.push('떨어진 자리에 별빛 불꽃이 남아요');
      else if (k.endsWith('P')) out.push(`${UP_LABEL[k.slice(0, -1)]} ${v > 0 ? '+' : '-'}${Math.abs(v)}%`);
      else out.push(`${UP_LABEL[k]} +${v}`);
    }
    return out.join(', ');
  }

  /* ───────── 도우미 물건 ───────── */
  const PASSIVES = {
    glove: { name: '힘센 장갑', color: '#FF6B6B', text: '공격력 +10%', eff: { might: 0.10 } },
    clock: { name: '알람 시계', color: '#FFD23F', text: '무기를 7% 더 빨리 다시 써요', eff: { cd: 0.07 } },
    lens: { name: '돋보기', color: '#4FC3F7', text: '무기 크기와 범위 +10%', eff: { area: 0.10 } },
    shoes: { name: '운동화', color: '#3DDBB4', text: '이동 속도 +8%', eff: { speed: 0.08 } },
    magnet: { name: '자석', color: '#FF5C7A', text: '줍는 범위 +30%', eff: { magnet: 0.30 } },
    lunch: { name: '도시락', color: '#FF9F1C', text: '최대 체력 +15%, 체력이 조금씩 차올라요', eff: { hp: 0.15, regen: 0.3 } },
    pinwheel: { name: '바람개비', color: '#8E6CFF', text: '날아가는 속도 +12%', eff: { pspeed: 0.12 } },
    hourglass: { name: '모래시계', color: '#C98B5A', text: '지속 시간 +12%', eff: { dur: 0.12 } },
    clover: { name: '네잎클로버', color: '#5BD68A', text: '치명타 확률 +6%, 행운 +10%', eff: { crit: 0.06, luck: 0.10 } },
    helmet: { name: '튼튼 헬멧', color: '#5E8BFF', text: '받는 피해 -7%', eff: { armor: 0.07 } },
    glasses: { name: '똑똑 안경', color: '#B06CFF', text: '경험치 +10%', eff: { growth: 0.10 } },
    piggy: { name: '돼지 저금통', color: '#FF9EC4', text: '골드 +20%', eff: { greed: 0.20 } },
  };
  const PASSIVE_IDS = Object.keys(PASSIVES);
  const PASSIVE_MAX = 5;
  const SLOTS = 6;

  /* ───────── 훈련(영구 강화) ───────── */
  const META = [
    { id: 'might', name: '힘 훈련', text: '공격력 +5%', max: 10, cost: 100, eff: { might: 0.05 }, icon: 'glove' },
    { id: 'hp', name: '튼튼 훈련', text: '최대 체력 +6%', max: 10, cost: 100, eff: { hp: 0.06 }, icon: 'lunch' },
    { id: 'armor', name: '버티기 훈련', text: '받는 피해 -3%', max: 5, cost: 200, eff: { armor: 0.03 }, icon: 'helmet' },
    { id: 'speed', name: '달리기 훈련', text: '이동 속도 +3%', max: 5, cost: 150, eff: { speed: 0.03 }, icon: 'shoes' },
    { id: 'regen', name: '회복 훈련', text: '체력이 조금씩 차올라요', max: 5, cost: 200, eff: { regen: 0.15 }, icon: 'heart' },
    { id: 'cd', name: '빨리 쏘기 훈련', text: '무기를 2.5% 더 빨리 다시 써요', max: 6, cost: 250, eff: { cd: 0.025 }, icon: 'clock' },
    { id: 'area', name: '크게 쏘기 훈련', text: '무기 크기와 범위 +4%', max: 5, cost: 200, eff: { area: 0.04 }, icon: 'lens' },
    { id: 'magnet', name: '줍기 훈련', text: '줍는 범위 +12%', max: 5, cost: 100, eff: { magnet: 0.12 }, icon: 'magnet' },
    { id: 'growth', name: '공부 훈련', text: '경험치 +4%', max: 8, cost: 150, eff: { growth: 0.04 }, icon: 'glasses' },
    { id: 'greed', name: '저축 훈련', text: '골드 +8%', max: 8, cost: 150, eff: { greed: 0.08 }, icon: 'piggy' },
    { id: 'luck', name: '행운 훈련', text: '행운 +8%', max: 5, cost: 250, eff: { luck: 0.08 }, icon: 'clover' },
    { id: 'reroll', name: '다시 뽑기', text: '레벨 업 선택지를 한 번 더 바꿀 수 있어요', max: 5, cost: 300, eff: { reroll: 1 }, icon: 'dice' },
    { id: 'revive', name: '다시 일어서기', text: '쓰러져도 한 번 더 일어나요', max: 2, cost: 2000, eff: { revive: 1 }, icon: 'star' },
  ];
  const metaCost = (m, lv) => Math.round(m.cost * (1 + lv * 0.6) / 10) * 10;

  /* ───────── 젤리 몬스터 종류 ───────── */
  const ENEMIES = {
    grunt: { shape: 'blob', r: 16, hp: 8, spd: 58, dmg: 6, xp: 1, ai: 'chase' },
    runner: { shape: 'tiny', r: 11, hp: 5, spd: 112, dmg: 4, xp: 1, ai: 'chase' },
    brute: { shape: 'spiky', r: 20, hp: 30, spd: 50, dmg: 10, xp: 2, ai: 'chase' },
    flyer: { shape: 'bat', r: 13, hp: 10, spd: 132, dmg: 6, xp: 2, ai: 'zigzag' },
    tank: { shape: 'fat', r: 28, hp: 100, spd: 38, dmg: 14, xp: 6, ai: 'chase' },
    shooter: { shape: 'spit', r: 17, hp: 20, spd: 56, dmg: 6, xp: 3, ai: 'shoot' },
    bomber: { shape: 'bomb', r: 15, hp: 12, spd: 96, dmg: 16, xp: 2, ai: 'explode' },
    ghost: { shape: 'ghost', r: 16, hp: 15, spd: 84, dmg: 7, xp: 2, ai: 'zigzag' },
    dasher: { shape: 'cube', r: 17, hp: 24, spd: 48, dmg: 11, xp: 3, ai: 'dash' },
  };

  /* ───────── 맵 ─────────
   * enemies: a 종류, at 나오기 시작하는 때(전체 시간의 비율), w 나올 확률 무게, c 색
   */
  const MAPS = [
    { id: 'park', name: '햇살 놀이터', dur: 300, hpMul: 1, dmgMul: 1, density: 1, reward: 200,
      tag: '젤리들이 처음 나타난 곳', theme: 'park', sky: ['#8EE3FF', '#D9F8C4'],
      enemies: [
        { a: 'grunt', at: 0, w: 10, c: '#7BE495' }, { a: 'runner', at: 0.12, w: 5, c: '#FF9EC4' },
        { a: 'brute', at: 0.3, w: 4, c: '#B08CFF' }, { a: 'flyer', at: 0.45, w: 4, c: '#FFD23F' },
        { a: 'tank', at: 0.6, w: 1.5, c: '#5BC0EB' }, { a: 'shooter', at: 0.75, w: 2, c: '#FF8A5B' }],
      boss: { name: '대왕 말랑', color: '#5FD97A', hat: 'crown', patterns: ['slam', 'summon', 'radial'] } },
    { id: 'candy', name: '달콤 과자 마을', dur: 360, hpMul: 1.25, dmgMul: 1.15, density: 1.05, reward: 300,
      tag: '사탕인 줄 알았는데 젤리였어', theme: 'candy', sky: ['#FFC2DD', '#FFF1B8'],
      enemies: [
        { a: 'grunt', at: 0, w: 10, c: '#FF7EB6' }, { a: 'runner', at: 0.08, w: 6, c: '#FFE066' },
        { a: 'bomber', at: 0.25, w: 3, c: '#FF5C5C' }, { a: 'brute', at: 0.35, w: 4, c: '#A46BFF' },
        { a: 'shooter', at: 0.5, w: 2.5, c: '#4DD8C7' }, { a: 'tank', at: 0.6, w: 1.5, c: '#FF9F1C' },
        { a: 'dasher', at: 0.72, w: 3, c: '#7AD7FF' }],
      boss: { name: '솜사탕 마왕', color: '#FF8FC7', hat: 'swirl', patterns: ['radial', 'charge', 'summon'] } },
    { id: 'ice', name: '꽁꽁 얼음 나라', dur: 360, hpMul: 1.5, dmgMul: 1.3, density: 1.1, reward: 400,
      tag: '미끌미끌, 젤리도 꽁꽁', theme: 'ice', sky: ['#BFE9FF', '#F4FBFF'],
      enemies: [
        { a: 'grunt', at: 0, w: 9, c: '#9BDDFF' }, { a: 'runner', at: 0.08, w: 6, c: '#FFFFFF' },
        { a: 'dasher', at: 0.2, w: 4, c: '#6FA8FF' }, { a: 'flyer', at: 0.35, w: 4, c: '#C9B6FF' },
        { a: 'shooter', at: 0.5, w: 3, c: '#7EE0D2' }, { a: 'tank', at: 0.6, w: 2, c: '#5E8BFF' },
        { a: 'ghost', at: 0.72, w: 4, c: '#E6F6FF' }],
      boss: { name: '꽁꽁 대장', color: '#7EC8FF', hat: 'ice', patterns: ['charge', 'spiral', 'slam'] } },
    { id: 'forest', name: '으스스 달빛 숲', dur: 420, hpMul: 1.8, dmgMul: 1.5, density: 1.15, reward: 600,
      tag: '무섭지 않아, 조금 어두울 뿐', theme: 'forest', sky: ['#3B3470', '#6B5CA5'],
      enemies: [
        { a: 'ghost', at: 0, w: 9, c: '#E8E0FF' }, { a: 'runner', at: 0.06, w: 6, c: '#FF9F45' },
        { a: 'flyer', at: 0.18, w: 5, c: '#9D7BFF' }, { a: 'brute', at: 0.3, w: 4, c: '#5FD6A0' },
        { a: 'bomber', at: 0.42, w: 3, c: '#FF6B6B' }, { a: 'shooter', at: 0.55, w: 3, c: '#FFD23F' },
        { a: 'tank', at: 0.65, w: 2, c: '#7C6BD6' }],
      boss: { name: '호박 유령 왕', color: '#FF9F45', hat: 'witch', patterns: ['summon', 'spiral', 'charge'] } },
    { id: 'volcano', name: '부글부글 화산섬', dur: 420, hpMul: 2.1, dmgMul: 1.7, density: 1.2, reward: 800,
      tag: '하늘에서 돌덩이가 떨어져요', theme: 'volcano', hazard: 'meteor', sky: ['#FF9A5A', '#FFD98A'],
      enemies: [
        { a: 'grunt', at: 0, w: 9, c: '#FF6B4A' }, { a: 'runner', at: 0.06, w: 6, c: '#FFC93C' },
        { a: 'dasher', at: 0.18, w: 4, c: '#D7263D' }, { a: 'bomber', at: 0.3, w: 4, c: '#FF9F1C' },
        { a: 'brute', at: 0.4, w: 4, c: '#A65A48' }, { a: 'shooter', at: 0.52, w: 3, c: '#FFE066' },
        { a: 'tank', at: 0.62, w: 2.5, c: '#8C3B2E' }],
      boss: { name: '용암 젤리 왕', color: '#FF5A36', hat: 'horns', patterns: ['slam', 'radial', 'aimed', 'charge'] } },
    { id: 'space', name: '반짝반짝 우주 정거장', dur: 480, hpMul: 2.5, dmgMul: 2, density: 1.25, reward: 1500,
      tag: '젤리들이 온 곳, 마지막 결전', theme: 'space', hazard: 'meteor', sky: ['#2A1F5C', '#5B3FA8'],
      enemies: [
        { a: 'grunt', at: 0, w: 8, c: '#7CF5C4' }, { a: 'runner', at: 0.05, w: 6, c: '#FF7EDB' },
        { a: 'flyer', at: 0.14, w: 5, c: '#7AD7FF' }, { a: 'dasher', at: 0.24, w: 4, c: '#FFD23F' },
        { a: 'ghost', at: 0.34, w: 4, c: '#D9C8FF' }, { a: 'bomber', at: 0.44, w: 3, c: '#FF6B6B' },
        { a: 'shooter', at: 0.52, w: 3, c: '#9DFF6B' }, { a: 'brute', at: 0.6, w: 4, c: '#B06CFF' },
        { a: 'tank', at: 0.68, w: 3, c: '#5E8BFF' }],
      boss: { name: '젤리 우주 황제', color: '#B06CFF', hat: 'alien', patterns: ['spiral', 'slam', 'aimed', 'summon', 'charge'] } },
  ];

  /* ───────── 도전 과제 ───────── */
  const ACHS = [
    { id: 'k500', name: '젤리 퇴치 새내기', desc: '젤리 500마리 물리치기', stat: 'kills', goal: 500, reward: 100 },
    { id: 'k3000', name: '젤리 퇴치 선수', desc: '젤리 3,000마리 물리치기', stat: 'kills', goal: 3000, reward: 300 },
    { id: 'k10000', name: '젤리 퇴치 달인', desc: '젤리 10,000마리 물리치기', stat: 'kills', goal: 10000, reward: 800 },
    { id: 'k30000', name: '젤리 퇴치 전설', desc: '젤리 30,000마리 물리치기', stat: 'kills', goal: 30000, reward: 2000 },
    { id: 'runs10', name: '출동 열 번', desc: '열 번 출동하기', stat: 'runs', goal: 10, reward: 200 },
    { id: 'lv20', name: '쑥쑥 자라기', desc: '한 판에서 20레벨 되기', stat: 'maxLv', goal: 20, reward: 200 },
    { id: 'lv35', name: '무럭무럭 자라기', desc: '한 판에서 35레벨 되기', stat: 'maxLv', goal: 35, reward: 500 },
    { id: 'evo1', name: '첫 초진화', desc: '무기를 처음으로 초진화시키기', stat: 'evoCount', goal: 1, reward: 200 },
    { id: 'evo3', name: '초진화 삼총사', desc: '한 판에서 무기 세 개 초진화시키기', stat: 'maxEvoRun', goal: 3, reward: 500 },
    { id: 'evoAll', name: '초진화 박사', desc: '초진화 무기 14가지 모두 만나기', stat: 'evoCount', goal: 14, reward: 2000 },
    { id: 'boss10', name: '대장 사냥꾼', desc: '대장 젤리 10마리 물리치기', stat: 'bosses', goal: 10, reward: 300 },
    { id: 'boss50', name: '대장 잡는 대장', desc: '대장 젤리 50마리 물리치기', stat: 'bosses', goal: 50, reward: 1000 },
    { id: 'gold5000', name: '부자 수호대', desc: '골드를 모두 합쳐 5,000 모으기', stat: 'goldTotal', goal: 5000, reward: 500 },
    { id: 'hero3', name: '친구 모으기', desc: '수호대원 세 명 모으기', stat: 'heroes', goal: 3, reward: 300 },
    { id: 'heroAll', name: '수호대 완성', desc: '수호대원 열 명 모두 모으기', stat: 'heroes', goal: 10, reward: 2000 },
    { id: 'c_park', name: '놀이터 지킴이', desc: '햇살 놀이터 지켜 내기', stat: 'c_park', goal: 1, reward: 200 },
    { id: 'c_candy', name: '과자 마을 지킴이', desc: '달콤 과자 마을 지켜 내기', stat: 'c_candy', goal: 1, reward: 300 },
    { id: 'c_ice', name: '얼음 나라 지킴이', desc: '꽁꽁 얼음 나라 지켜 내기', stat: 'c_ice', goal: 1, reward: 400 },
    { id: 'c_forest', name: '달빛 숲 지킴이', desc: '으스스 달빛 숲 지켜 내기', stat: 'c_forest', goal: 1, reward: 600 },
    { id: 'c_volcano', name: '화산섬 지킴이', desc: '부글부글 화산섬 지켜 내기', stat: 'c_volcano', goal: 1, reward: 800 },
    { id: 'c_space', name: '우주의 수호자', desc: '반짝반짝 우주 정거장 지켜 내기', stat: 'c_space', goal: 1, reward: 1500 },
    { id: 'endless10', name: '끝없는 도전자', desc: '끝없는 도전에서 10분 버티기', stat: 'endlessBest', goal: 600, reward: 1000 },
  ];

  return { HEROES, WEAPONS, WEAPON_IDS, EVO_IDS, WEAPON_MAX, PASSIVES, PASSIVE_IDS, PASSIVE_MAX, SLOTS,
    META, metaCost, ENEMIES, MAPS, ACHS, upText };
})();
