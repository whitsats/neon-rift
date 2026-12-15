// Simulation uses world coordinates. One floor is 80 units tall.
function derive() {
  const h = hero,
    v = {
      hp: h.hp + meta.up.hp * 14,
      dmg: 0,
      spd: meta.up.atk * 4,
      crit: h.crit,
      critD: 0,
      shield: 0,
      coin: 0,
      life: 0,
      boom: 0,
      anti: 0,
    };
  for (const it of Object.values(meta.eq)) for (const a of it?.affixes || []) v[a.k] += a.v;
  const t = pools.map((_, i) => cards.reduce((s, c) => s + (c.t === i ? count(c.id) : 0), 0));
  const s = {
    t,
    max: v.hp + 32 * count('hp') + 45 * count('u13') + 40 * link(4),
    cap: Math.min(9, 1 + (h.i === 3 ? 1 : 0) + v.shield + count('shield') + 2 * link(2)),
    atk:
      (h.atk * (1 + v.dmg / 100) + count('gold') * Math.floor(Math.min(300, r?.coins || 0) / 15)) *
      (1 +
        0.22 * count('power') +
        0.35 * count('trade') +
        0.2 * link(3) +
        0.1 * has(1) * t.filter((n) => n >= 2).length),
    spd: h.spd * (1 + v.spd / 100 + 0.2 * count('spd') + 0.15 * (t[1] >= 2) + 0.25 * link(9)),
    crit: v.crit + 10 * count('crit') + 8 * (t[0] >= 2) + 12 * link(1),
    cd: h.cd * 0.86 ** count('cd') * (link(0) ? 0.85 : 1),
    critD: 2 + v.critD / 100 + 0.45 * count('fatal') + 0.65 * link(10),
    coin: 1 + v.coin / 100 + 0.45 * count('gold') + 0.35 * (t[4] >= 2) + 0.5 * link(8),
    life: v.life + count('vamp') * 3 + 5 * link(5),
    boom: v.boom,
    anti: v.anti,
    sm: 1 + 0.35 * count('skill') + 0.25 * (t[3] >= 2),
    dash: 2.6 * 0.75 ** count('dash') * (link(11) ? 0.65 : 1),
  };
  if (r?.tower && r.tower.seals[2] >= 3) s.max += 25;
  if (count('u13')) s.atk *= 1 + s.max / 1000;
  s.power = Math.round(s.atk * s.spd * 5 + s.crit * 2 + s.max * 0.55 + s.cap * 14);
  return s;
}
function recalc() {
  r.s = derive();
  r.hp = Math.min(r.s.max, r.hp);
  r.shield = Math.min(r.s.cap, r.shield);
}
const towerGoal = towerBosses.length * 10;
const towerChapter = (n) => Math.max(0, Math.floor((n - 1) / 10)) % towerBosses.length,
  bossAt = (n) => towerBosses[towerChapter(n)],
  area = (n) => order[(order.indexOf(meta.zone) + Math.max(0, Math.floor((n - 1) / 10))) % 6];
function createFloor(n) {
  const big = n % 10 === 0,
    mid = n % 10 === 5,
    w = big ? 314 : mid ? 284 : rand(210, 260);
  return {
    n,
    w,
    x: big ? 0 : rand(-1, 1) * (166 - w / 2),
    y: n * 80,
    type: big ? 'boss' : mid ? 'elite' : n > 3 && Math.random() < 0.24 ? 'move' : 'plain',
    wave: rand(0, 6),
    dx: 0,
  };
}
// Later IDs are unique encounters. Never draft them into a normal monster wave.
const allMobs = mobs.slice(0, 37).map((_, i) => i).filter((i) => !bosses.includes(i));
function start() {
  clearCheckpoint();
  closeAll();
  meta.char = hero.id;
  save();
  r = {
    n: 0,
    time: 0,
    cam: 0,
    x: 0,
    y: 0,
    dir: 1,
    v: 0,
    hp: 1,
    shield: 0,
    air: null,
    stage: 'clear',
    delay: meta.farm ? 0.7 : 4 * speed,
    tower: newTower(),
    en: [],
    missiles: [],
    fx: [],
    haz: [],
    shots: [],
    floors: Array.from({ length: 7 }, (_, n) => createFloor(n)),
    bag: [],
    xp: 0,
    need: 24,
    coins: 0,
    level: 1,
    lv: {},
    relics: [],
    queue: [],
    kills: 0,
    combo: 0,
    comboTime: 0,
    maxCombo: 0,
    hits: 0,
    cd: 1,
    atk: 0,
    autoFire: true,
    inv: 0,
    roll: 0,
    rollTime: 0,
    freeze: 0,
    pose: 0,
    hit: 0,
    clone: 0,
    bee: 0,
    beeTimer: 0,
    bees: 0,
    rapid: 0,
    poison: 0,
    silence: 0,
    stupid: 0,
    dodges: 0,
    perfect: 0,
    casts: 0,
    reroll: 2,
    shTime: 0,
    manual: 0,
    quests: 0,
    contract: null,
    pet: -1,
    pair: -1,
    assist: 0,
    focus: null,
    focusN: 0,
    attacks: 0,
    revived: 0,
    cats: 0,
    legends: 0,
    earned: 0,
    won: false,
    events: 0,
    curse: 0,
    risks: 0,
    pace: 0,
    lastEvent: 0,
    deck: [],
    bonus: 0,
    clearTimer: 0,
    bosses: 0,
    playedManual: false,
    paid: 0,
  };
  towerPlan();
  recalc();
  r.hp = r.s.max;
  r.shield = hero.i === 3 ? 1 : 0;
  mission();
  $('home').hidden = true;
  $('arena').hidden = false;
  setBackground();
  resize();
  updateHUD();
  if (!meta.introVideo && !meta.farm) cinema('intro', () => {});
}
function mission() {
  let q = pick([
    ['kills', Math.floor(rand(6, 10)), '击败敌人'],
    ['casts', 4, '释放技能'],
    ['perfect', 2, '精准闪避'],
    ['clean', 4, '无伤清敌'],
    ['mutants', 2, '击败变异怪'],
  ]);
  if (r.contract?.k === q[0]) q = ['kills', 8, '击败敌人'];
  r[q[0]] ??= 0;
  r.contract = { k: q[0], goal: q[1], name: q[2], from: r[q[0]] };
}
function monster(id, x, mods = [], fake = false) {
  const boss = towerBosses.includes(id),
    n = r.n,
    t = mobs[id][1],
    tier = meta.diff;
  let hp =
    (24 + 3.5 * n + 0.105 * n * n + 0.00088 * n * n * n) *
    [1, 1.5, 2.05][tier] *
    (n === 1 ? 1.6 : n === 2 ? 1.3 : 1);
  hp *= boss ? 6.2 + n * 0.055 : fake ? 0.32 : mods.length ? 1.62 : 1;
  hp *= towerHealth(n, boss);
  if (t === '护盾') hp *= 1.4;
  const e = {
    id,
    x,
    home: x,
    y: n * 80,
    mods,
    boss,
    t,
    hp,
    max: hp,
    fake,
    cd: boss ? 0.73 : rand(0.46, 0.85),
    flash: 0,
    age: 0,
    turn: 0,
    phase: 1,
    burn: 0,
  };
  r.en.push(e);
  return e;
}
function spawn() {
  const n = r.n,
    f = floor(),
    mid = n % 10 === 5;
  r.startHits = r.hits;
  r.stage = 'fight';
  r.fightTime = 0;
  r.spark = null;
  if (n > 2 && n % 10 !== 0 && Math.random() < 0.48)
    r.spark = { x: f.x + (r.x > f.x ? -1 : 1) * f.w * 0.12, kind: pick(['经验', '金币', '治疗']) };
  r.target = null;
  r.focusN = 0;
  if (has(3)) heal(6);
  if (towerEnter()) return;
  const side = r.x > f.x ? -1 : 1;
  if (n % 10 === 0) {
    const e = monster(bossAt(n), f.x + side * 72);
    r.cd = Math.min(r.cd, 1.5);
    r.puzzle = quizzes[e.id] ? pick(quizzes[e.id]) : null;
    r.answerTime = 0;
    r.question = false;
    if (e.id >= 40) summitIntro(e);
    else if (!meta.farm && !meta.skipScenes) cinema('boss', () => {}, e.id);
  } else {
    if (!r.deck.length) r.deck = shuffle(allMobs.filter((i) => n > 2 || (i !== 9 && i !== 10)));
    const cap = towerCaptains[towerChapter(n)];
    let id = mid ? cap[0] : n === 1 ? 9 : n === 2 ? 10 : n === 3 ? 11 : r.deck.pop();
    const num =
      mid || r.bonus || Math.random() < Math.min(0.38, 0.075 + n * 0.005 + meta.diff * 0.06)
        ? r.bonus || (n > 26 && Math.random() < 0.35)
          ? 2
          : 1
        : 0;
    const mods = shuffle(Object.keys(mutations)).slice(0, num);
    const e = monster(id, f.x + side * f.w * 0.28, mods);
    if (mid) {
      e.cap = cap;
      e.max *= 1.86;
      e.hp = e.max;
      e.cd = 0.4;
      if (id >= 40) summitIntro(e);
      else if (!meta.farm && !meta.skipScenes) cinema('captain', () => {}, id);
    }
    if (mods.includes('镜像')) monster(id, f.x, [], true);
    if (n > 4 && !mid && Math.random() < 0.18 + n * 0.003 + meta.diff * 0.06)
      monster(pick(allMobs), f.x - side * 4);
    if (mid) pop('精英试炼 · ' + mods.join(' / '), e.x, e.y + 55, '#ffde83');
    if (r.bonus) r.bonus = 2;
  }
  towerArmor();
  if (count('storm')) blast(1.5 * count('storm'));
}
function floor(n = r.n) {
  return r.floors.find((f) => f.n === n);
}
function pop(text, x = r.x, y = r.y + 42, c = '#fff', big = false) {
  for (
    let i = 0;
    i < 4 &&
    r.fx.some((o) => o.text && Math.abs(o.x - x) < 30 && Math.abs(o.y + (0.94 - o.life) * 29 - y) < 11);
    i++
  ) {
    x += i % 2 ? 13 : -9;
    y += 11;
  }
  r.fx.push({ text, x, y, c, big, life: 0.94 });
}
function pulse(x, y, c, rad = 32) {
  r.fx.push({ x, y, c, rad, life: 0.38 });
}
function heal(n) {
  const gain = Math.min(Math.ceil(n), r.s.max - r.hp);
  if (gain > 0) {
    r.hp += gain;
    pop('+' + gain, r.x, r.y + 51, '#8affae');
  }
}
function shield(n = 1) {
  r.shield = Math.min(r.s.cap, r.shield + n);
}
function gainXp(n) {
  r.xp += Math.round(n * (1 + 0.3 * count('xp') + 0.35 * link(7)));
  while (r.xp >= r.need) {
    r.xp -= r.need;
    r.level++;
    r.need = Math.round(24 + 9 * (r.level - 1) + 0.3 * r.level ** 2);
    r.queue.push('经验突破');
  }
}
function money(n) {
  r.coins += Math.round(n * r.s.coin);
  if (count('gold')) recalc();
}
function loot(force) {
  const item = makeItem(Math.min(90, r.n), force);
  if (item.rarity === 'legend') {
    meta.legends++;
    r.legends++;
  }
  if (meta.bag.length < 12) meta.bag.push(item);
  else {
    const worst = meta.bag.reduce((a, b) => (a.power < b.power ? a : b));
    if (item.power > worst.power) meta.bag[meta.bag.indexOf(worst)] = item;
    meta.coins += 4;
  }
  if (meta.farm) bestEquip();
  save();
  SFX.drop(item.rarity);
  pop(item.name, 0, r.n * 80 + 78, RARITY[item.rarity].color, true);
}
function kill(e) {
  if (e.dead) return;
  if (e.mods.includes('复活') && !e.rev) {
    e.rev = true;
    e.hp = e.max * 0.35;
    pop('重启成功', e.x, e.y + 36);
    return;
  }
  e.dead = true;
  if (e.beacon) {
    lightBeacon();
    if (!e.fake && count('u72')) heal(9);
  }
  trackDefeat(e);
  pulse(e.x, e.y + 13, '#ffa0d4');
  if (e.fake) return;
  r.kills++;
  r.combo++;
  r.maxCombo = Math.max(r.maxCombo, r.combo);
  r.comboTime = 5 + 3 * count('combo');
  SFX.kill(r.combo);
  meta.seen[e.id] = (meta.seen[e.id] || 0) + 1;
  if (e.mods.length) r.mutants = (r.mutants || 0) + 1;
  const xp = e.boss ? 32 : e.reinforcement ? 4 : e.mods.length ? 20 : 10;
  gainXp(xp + Math.min(6, r.combo - 1) + (r.s.t[4] >= 4 ? 3 : 0));
  money(e.boss ? 20 : e.mods.length ? 9 : 4);
  heal(r.s.life);
  if (count('reset')) r.cd = Math.max(0, r.cd - 1);
  if (count('u12') && r.kills % 3 === 0) {
    money(8);
    r.cd = 0;
  }
  if (e.boss) {
    r.question = false;
    r.bosses++;
    loot(Math.random() < 0.2 ? 'legend' : 'epic');
    heal(r.s.max * 0.22);
    shield(2);
    r.queue.push('遗物');
  } else if (
    Math.random() <
    (0.09 + 0.12 * !!e.mods.length) * (1 + meta.up.drop * 0.1) * (1 + count('fortune'))
  )
    loot();
  if (!e.boss && (e.t === '分裂' || e.mods.includes('分裂'))) {
    for (const k of [-1, 1]) monster(e.id, e.x + 16 * k, [], true);
  }
  if (!e.boss && e.t === '自爆') warn(e.x, '自爆', 0.7, 45, e);
  if (count('shock') || r.s.boom) blast(1.2 * count('shock') + r.s.boom);
}
function strike(e, m, skill = false, raw = false) {
  if (!e || e.dead) return;
  let crit =
    !raw &&
    r.stupid <= 0 &&
    (Math.random() * 100 < r.s.crit + (r.clone > 0 ? 35 * count('u23') : 0) ||
      (r.freeze > 0 && count('u01')));
  const atk = battleAttack(r.s.atk);
  let d = atk * m * (skill ? r.s.sm : 1) * (crit ? r.s.critD : 1);
  if (crit && r.s.t[0] >= 4) d += atk * 0.65;
  if (e.boss || e.mods.length) d *= 1 + count('elite') * 0.32 + link(12) * 0.4;
  if (e.hp / e.max < 0.35) d *= 1 + count('execute') * 0.5;
  if (e.boss && e.hp / e.max < 0.3) d *= 1 + count('u51') * 0.7;
  if (has(6) && r.hp < r.s.max * 0.5) d *= 1.7;
  if (e.id === 0) d *= 1 + r.s.anti / 100;
  if (e.mods.includes('铁甲')) d *= 0.7;
  if (count('focus')) {
    r.focusN = r.focus === e ? Math.min(10, r.focusN + 1) : 0;
    r.focus = e;
    d *= 1 + r.focusN * 0.06;
  }
  d *= 1 + Math.min(15, r.combo) * 0.018 * (1 + count('combo'));
  if (!raw && !skill) {
    if (count('burn')) e.burn = 3;
    if (count('u32') && !e.boss && !e.mods.length && Math.random() < 0.1) d = e.hp;
  }
  if (e.guard > 0 || e.pursuit) return;
  if (e.boss && e.phase === 2 && r.question) d *= 0.36;
  if (e.boss || e.cap) {
    d = Math.min(e.max * (e.boss ? 0.055 : 0.15) / (1 + Math.min(5, towerTier()) * 0.15), d);
    if (e.plates > 0) {
      d *= 0.35;
      if (!raw && --e.plates === 0) towerShatter(e);
    }
    if (e.boss && e.phase === 1 && e.hp - d <= e.max * 0.5) {
      e.hp = e.max * 0.5;
      e.guard = 1.05;
      e.cd = 0.1;
      r.freeze = 0;
      attack(e);
      towerArmor();
      if (!meta.farm && r.puzzle) {
        r.question = true;
        r.answerTime = 5;
      }
      return;
    }
  }
  e.hp -= d;
  e.flash = 0.105;
  if (!raw) {
    pop(
      Math.ceil(d) + (crit ? '!' : ''),
      e.x + rand(-9, 9),
      e.y + (e.boss ? 68 : 36) + rand(0, 9),
      crit ? '#ffe16d' : '#ecffff',
      crit,
    );
    if (crit) SFX.crit();
    else SFX.hit();
  }
  if (e.hp <= 0) kill(e);
  else if ((e.t === '反弹' || e.mods.includes('荆棘')) && !raw && !skill) hurt(e, 2, true);
}
function blast(m, skill = false) {
  for (const e of [...r.en]) strike(e, m, skill);
  pulse(r.x, r.y + 18, hero.c, 125);
}
function target() {
  return r.target && !r.target.dead
    ? r.target
    : r.en.filter((e) => !e.dead).sort((a, b) => Math.abs(a.x - r.x) - Math.abs(b.x - r.x))[0];
}
function shot(e, m = 1, skill = false, delay = 0, ally = false, col = hero.c, main = false) {
  if (!e) return;
  r.shots.push({ x: r.x + (ally ? -30 : 0), y: r.y + 20 + (ally ? 17 : 0), e, m, skill, delay, col, ally, main });
}
function cast(ally = false) {
  const e = target();
  if (!e || (!ally && (r.cd > 0 || r.silence > 0))) return;
  const h = heroes[ally ? r.pet : hero.i],
    u = (j) => !ally && count('u' + h.i + j),
    mult = ally ? (link(14) ? 1.04 : 0.52) : 1;
  if (ally) {
    r.assist = h.cd * 1.4 * (has(5) ? 0.6 : 1);
    r.petPose = 0.45;
  } else {
    r.cd = r.s.cd;
    r.casts++;
    trackCast(e, true);
    r.burst = 0.62;
    r.pose = 0.38;
    heal(count('echo') * 8);
    if (count('cash')) money(2);
    if (link(6)) shield();
    if (has(7)) r.missiles = [];
    if (r.s.t[3] >= 4) for (let i = 0; i < 3; i++) shot(e, 1, true, i * 0.15);
  }
  SFX.skill();
  pop((ally ? '援护 · ' : '') + h.skill, ally ? r.x - 32 : r.x, r.y + (ally ? 68 : 53), h.c, true);
  const volley = (n, m, inc = 0, gap = 0.105) => {
    for (let i = 0; i < n; i++) shot(e, mult * (m + i * inc), true, i * gap, ally, h.c);
  };
  switch (h.i) {
    case 0:
      r.freeze = 1.8 + u(0);
      volley(6 + 3 * u(0), 1);
      if (u(3)) {
        r.stupid = r.silence = r.poison = 0;
        shield();
      }
      break;
    case 1:
      volley(7 + 3 * u(1), 0.72, 0.15);
      if (u(0)) {
        heal(12);
        pop('米饭 +1', r.x, r.y + 77, '#ffdc85');
      }
      if (u(1)) r.inv = 1.1;
      break;
    case 2:
      if (ally) volley(6, 1, 0, 0.38);
      else r.clone = 5 + 2 * u(0);
      break;
    case 3:
      shield();
      r.charge = { t: u(1) ? 0.02 : 0.6, m: (u(1) ? 8 : 5) * mult };
      break;
    case 4:
      if (ally) volley(10, 0.72, 0, 0.35);
      else {
        r.bee = 6 + u(0);
        r.beeTimer = 0;
        if (u(3)) heal(0.15 * r.s.max);
      }
      break;
    case 5:
      r.beam = 0.37;
      SFX.beam();
      blast((u(0) ? 9 : 6) * mult, true);
      for (const o of r.en) if (!o.boss && !o.dead && o.hp / o.max < (u(0) ? 0.5 : 0.25)) kill(o);
      if (u(2)) r.inv = 2;
      if (u(3)) r.rapid = 4;
      break;
    case 6:
      r.refrain = { index: 0, delay: 0, dodges: r.dodges, mult };
      if (u(1)) r.roll = 0;
      break;
    case 7: {
      r.lamp = { left: 4 + 2 * u(0), hits: 0, mult };
      const lit = lightBeacon();
      if (lit) {
        pulse(lit.x, lit.y + 16, h.c, 35);
        strike(lit, 1.6 * mult, true);
      }
      break;
    }
  }
}
function towerRefrain(dt) {
  const beat = r.refrain;
  if (beat && (beat.delay -= dt) <= 0) {
    const end = ++beat.index === 4;
    const accented = end && r.dodges > beat.dodges;
    SFX.eclipse(beat.index, accented);
    const strength = end ? 3 + 1.8 * count('u60') + (accented ? 1.5 : 0) : 0.95;
    let hits = 0;
    for (const e of [...r.en]) {
      if (e.dead || e.guard > 0) continue;
      hits++;
      strike(e, strength * beat.mult, true);
    }
    if (count('u63') && hits >= 2) heal(4);
    pulse(r.x, r.y + 18, end ? '#fff5aa' : heroes[6].c, end ? 121 : 52 + beat.index * 13);
    if (accented) {
      r.missiles = r.missiles.filter(o => Math.hypot(o.x - r.x, o.y - r.y - 18) > 121);
      pop('反驳成功！', r.x, r.y + 45, '#fff5aa');
      if (count('u61')) shield();
    }
    if (end) {
      if (count('u62')) r.rapid = Math.max(r.rapid, 3);
      r.refrain = null;
    } else beat.delay += 0.28;
  }
  if (r.lamp && (r.lamp.left -= dt) <= 0) {
    for (const e of r.en) e.beacon = false;
    r.lamp = null;
  }
}
function towerPursue() {
  const lit = r.en.find(e => e.beacon && !e.dead);
  if (!lit) return;
  const m = 0.74 + (lit.boss || lit.cap ? 0.45 * count('u71') : 0);
  pulse(lit.x, lit.y + 20, '#ffda78', 21);
  strike(lit, m * r.lamp.mult, true);
  if (count('u73') && ++r.lamp.hits % 4 === 0) blast(1.6, true);
}
function hurt(e, d, reflected = false) {
  if (r.rollTime > 0) {
    if (!r.perfectNow) {
      r.perfectNow = true;
      r.perfect++;
      gainXp(7);
      pop('精准闪避 +7', r.x, r.y + 51, '#70ffea', true);
      if (has(0)) r.cd = 0;
      if (r.manual > 0 || !meta.pilot) {
        r.cd = Math.max(0, r.cd - 2);
        blast(2.5, true);
      }
      if (count('dodge')) {
        heal(8);
        shield();
      }
    }
    return;
  }
  if (r.inv > 0 || r.hp <= 0) return;
  r.inv = 0.53;
  if (r.shield) {
    r.shield--;
    SFX.shield();
    pop('格挡', r.x, r.y + 43, '#83efff');
    if (count('u30')) blast(2, true);
    return;
  }
  d = Math.max(1, Math.round(d * (1 - 0.12 * count('armor')) * (link(13) ? 0.8 : 1)));
  r.hp -= d;
  r.hits++;
  r.hit = 0.23;
  r.combo = 0;
  pop('−' + d, r.x, r.y + 36, '#ff6799', true);
  SFX.hurt();
  if (e) {
    if (e.t === '降智') r.stupid = 3;
    if (e.t === '封技' || e.t === '红章') r.silence = 2;
    if (e.t === '偷币' || e.id === 17 || e.id === 43) {
      r.coins = Math.max(0, r.coins - 3);
      recalc();
    }
    // Reflected chip damage cannot heal thousands per hit or stall a low-damage run.
    if (!reflected && e.mods.includes('吸血') && (e.drains || 0) < 3) {
      e.drains = (e.drains || 0) + 1;
      e.hp = Math.min(e.max, e.hp + 0.1 * e.max);
    }
    if (e.mods.includes('剧毒')) r.poison = 2.2;
  }
  if (r.hp <= 0) {
    if (count('save') && !r.revived) {
      r.revived = 1;
      r.hp = Math.ceil(0.45 * r.s.max);
    } else if (count('u22') && r.cats < 2) {
      r.cats++;
      r.hp = Math.ceil(0.2 * r.s.max);
    }
    if (r.hp > 0) {
      r.inv = 2;
      pop('重新上线！', r.x, r.y + 70, '#aaffdf', true);
    }
  }
  if (r.s.t[2] >= 4) blast(3, true);
}
function warn(x, type, time, rad, e) {
  r.haz.push({ x, type, time, max: time, rad, e });
}
function attack(e) {
  trackAttack(e);
  const d = e.boss ? 1.25 : 1,
    f = floor();
  e.turn++;
  const fan = (n, v = 116) => {
    let a = Math.atan2(r.y + 14 - e.y - 18, r.x - e.x);
    for (let i = 0; i < n; i++) {
      let q = a + (i - (n - 1) / 2) * 0.27;
      r.missiles.push({
        x: e.x,
        y: e.y + (e.boss ? 23 : 15),
        vx: Math.cos(q) * v,
        vy: Math.sin(q) * v,
        e,
        age: 0,
      });
    }
  };
  let t = e.t;
  if (e.cap) {
    if (e.id === 10) t = '三连';
    if (e.id === 11) t = e.turn % 2 ? '重击' : '三连';
    if (e.id === 26) fan(1);
    if (e.id === 27) {
      fan(5);
      t = '';
    }
    if (e.id === 17) {
      warn(-r.x, '偷币', 0.85, 37, e);
      t = '重击';
    }
    if (e.id >= 43) t = summitAttack(e, fan);
  }
  if (e.boss) {
    if (e.phase === 1 && e.hp <= e.max * 0.5) {
      e.phase = 2;
      e.phaseAt = e.age;
      if (e.id === 7 || e.id >= 40) {
        // Finish the current movement, hit resolution and quiz before chasing the boss.
        e.pursuit = true;
        r.tower.field = null;
        return;
      }
      pop('二阶段 · 超频', e.x, e.y + 79, '#ff8fa7', true);
      if ([21, 22, 24].includes(e.id)) monster({ 21: 1, 22: 20, 24: 8 }[e.id], -e.x * 0.7);
    }
    let en = e.phase === 2;
    switch (e.id) {
      case 6:
        t = en && e.turn % 2 === 0 ? '三连' : '重击';
        break;
      case 7:
        r.cd = Math.min(r.s.cd, r.cd + 0.75);
        if (en) {
          warn(f.x - 76, '压缩', 0.86, 45, e);
          warn(f.x + 76, '压缩', 0.86, 45, e);
        }
        t = '三连';
        break;
      case 21:
        t = '重击';
        if (en) fan(1);
        break;
      case 22:
        t = e.turn % 2 ? '冲刺' : '三连';
        break;
      case 23:
        fan(en ? 5 : 3, 139);
        if (en) warn(r.x, '抢答', 0.83, 36, e);
        t = '';
        break;
      case 24:
        t = ['冲刺', '重击', '三连'][e.turn % 3];
        if (en) {
          warn(r.x, '归一', 0.75, 35, e);
          fan(3);
        }
        break;
      case 40:
      case 41:
      case 42:
        t = summitAttack(e, fan);
        break;
    }
  }
  if (t === '冲刺') {
    e.wind = 0.62;
    e.sign = r.x > e.x ? 1 : -1;
  } else if (t === '重击') warn(r.x, e.t, 0.78, e.boss ? 42 : 33, e);
  else if (t) fan(t === '三连' ? 3 : 1);
  if ((e.boss || e.cap) && meta.diff > 0 && e.turn % 2 === 0)
    warn(r.x, '过载', meta.diff === 2 ? 0.56 : 0.83, 33, e);
  if (e.boss && meta.diff === 2 && e.phase === 2 && e.turn % 2) fan(3, 175);
  if (e.mods.includes('雷暴')) warn(r.x, '雷暴', 0.88, 27, e);
  e.cd =
    (e.boss ? (e.id >= 40 ? (e.phase === 2 ? 1.14 : 1.7) : (e.phase === 2 ? 1.55 : 2.02)) : 2.1) *
    (e.mods.includes('暴走') ? 0.65 : 1) *
    [1, 0.94, 0.84][meta.diff];
}
function damage(e) {
  return (9 + r.n * 0.36) * (e?.boss ? 1.25 : 1) * [1, 1.26, 1.6][meta.diff] * (r.curse ? 1.25 : 1);
}
function dodge(dir) {
  if (r.roll > 0 || r.air?.up) return;
  const f = floor();
  r.roll = r.s.dash;
  r.rollTime = 0.34;
  r.perfectNow = false;
  r.dodges++;
  r.rd = dir || (r.x > f.x ? -1 : 1);
  pulse(r.x, r.y + 12, '#61fff1');
  if (count('u21')) blast(1.8, true);
  SFX.jump();
}
function jump(dir = 0) {
  if (r.stage === 'relay') return relayJump(dir);
  if (r.air) {
    if (r.air.up || r.air.dive || r.stage !== 'fight') return;
    if (!count('sky') || r.air.second || r.tower.charged) return towerDive();
    r.air = { start: r.y, t: 0, end: r.n * 80, second: true, duration: 0.59, up: false };
    return;
  }
  const up = r.stage === 'clear';
  if (up && r.queue.length) return;
  if (!up && r.stage !== 'fight') return;
  const f = floor(r.n + 1);
  if (up) dir = towerLaunch(dir);
  r.air = {
    start: r.y,
    t: 0,
    end: (r.n + Number(up)) * 80,
    from: r.x,
    to: f.x + (dir || (r.n % 2) * 2 - 1) * f.w * 0.25,
    up,
    duration: up ? 0.72 : 0.66,
  };
  r.rollTime = 0;
  SFX.jump();
}
function resolveFloor() {
  r.stage = 'clear';
  r.delay = 0.65;
  r.shots = [];
  r.missiles = [];
  r.charge = null;
  r.refrain = r.lamp = null;
  r.en = [];
  r.freeze = 0;
  towerClear();
  if (r.hits === r.startHits) {
    r.clean = (r.clean || 0) + 1;
    gainXp(3);
    pop('无伤 +3', r.x, r.y + 65, '#79fff3');
  }
  if (r.extraLoot && r.bonus === 2) {
    loot('rare');
    r.extraLoot = false;
  }
  if (r.bonus === 2) {
    r.bonus = 0;
    r.queue.push('双重变异试炼');
  }
  if (r.curse) r.curse--;
  if (r[r.contract.k] - r.contract.from >= r.contract.goal) {
    r.quests++;
    r.queue.push('悬赏完成');
    mission();
  }
  if (r.n === towerGoal && !r.won) {
    r.won = true;
    r.queue.unshift('结局');
  }
  if (r.n % 10 === 5 && r.hits === r.startHits) r.queue.push('无伤精英奖励');
  if ([4, 24, 44, 64, 84].includes(r.n)) r.queue.push('邂逅');
  else if (r.n - r.lastEvent >= 4 && r.n % 10 !== 0 && (Math.random() < 0.28 || r.n - r.lastEvent >= 8)) {
    r.lastEvent = r.n;
    r.queue.push('岔路');
  }
  if (r.n % 10 === 0) {
    r.paid += 10;
    meta.coins += 10;
  }
  meta.best = Math.max(meta.best, r.n);
  save();
  checkpoint();
}
function combat(dt, pilot) {
  r.fightTime += dt;
  if (r.question && (r.answerTime -= dt) <= 0) r.question = false;
  let e = target(),
    f = floor();
  if (towerFight(dt, pilot, e)) return;
  if (!e && !r.haz.length) {
    if (r.air?.dive) return;
    resolveFloor();
    return;
  }
  if (e && meta.pilot && r.cd <= 0) cast();
  if (e && pilot && !r.air) {
    const danger =
      r.haz.some((o) => o.time < 0.25 && Math.abs(r.x - o.x) < o.rad + 12) ||
      r.missiles.some(
        (o) => Math.abs(o.x - r.x) < 25 && Math.abs(o.y - r.y - 15) < 18 && o.vx * (r.x - o.x) > 0,
      ) ||
      r.en.some((o) => o.run > 0 && Math.abs(o.x - r.x) < 55);
    if (danger && r.roll <= 0 && r.time % 2.6 > [0.96, 1.42, 1.76][meta.diff]) dodge();
    else if (danger && !r.air && r.rollTime <= 0 && r.time % 3.3 > 2.94) jump();
  }
  if (r.pet >= 0 && r.assist <= 0) cast(true);
  if (r.refrain || r.lamp) towerRefrain(dt);
  if (r.charge && (r.charge.t -= dt) <= 0) {
    blast(r.charge.m, true);
    r.charge = null;
  }
  if (e && r.atk <= 0 && (r.autoFire !== false || held.KeyL || held.fireQueued || held.aim)) {
    delete held.fireQueued;
    if (held.aim) {
      held.aim.pending = false;
      if (!held.aim.down) delete held.aim;
    }
    let sp =
      r.s.spd *
      (r.en.some((o) => !o.dead && o.t === '限流') ? 0.7 : 1) *
      (r.rapid > 0 ? 1.6 : 1) *
      (has(4) && r.fightTime < 3 ? 2 : 1) *
      (r.air && count('sky') ? 1.65 : 1);
    r.atk = 1 / sp;
    r.attacks++;
    trackCast(e);
    r.pose = 0.135;
    r.dir = e.x > r.x ? 1 : -1;
    shot(e, 1, false, 0, false, hero.c, true);
    if (r.tower.seals[0] >= 8 && r.attacks % 6 === 0)
      shot(e, 1.4, true, 0.09, false, towerSeals[0].color);
    if (r.tower.tune === 0 && r.attacks % 6 === 0)
      for (const enemy of r.en) {
        if (enemy.dead) continue;
        shot(enemy, 2.4, true, 0, false, '#ffb95b');
        const bolt = r.shots.at(-1);
        bolt.x = enemy.x;
        bolt.y = enemy.y + 78;
      }
    SFX.shoot();
    if (r.clone > 0) shot(e, 1 + 0.4 * count('u20'), true, 0.09, true);
    if (r.s.t[1] >= 4) shot(e, 0.55, false, 0.11);
    if (count('chain') && r.attacks % 4 === 0) shot(e, 1.6, false, 0.18);
    if (count('u02') && r.attacks % 3 === 0) shot(e, 1, true, 0.16);
  }
  if (e && r.bee > 0 && r.beeTimer <= 0) {
    r.beeTimer = 0.62;
    for (let i = 0; i < 2 + count('u40'); i++) {
      r.bees++;
      shot(e, 0.55, true, i * 0.14, true);
      if (count('u41') && r.bees % 5 === 0) shot(e, 3, true);
      if (count('u42') && r.bees % 4 === 0) money(1);
    }
  }
  r.shots = r.shots.filter((o) => {
    if ((o.delay -= dt) > 0) return true;
    if (o.e.dead) o.e = target();
    if (!o.e) return false;
    let x = o.e.x - o.x,
      y = o.e.y + 16 - o.y,
      d = Math.hypot(x, y);
    if (d < dt * 458 + 5) {
      strike(o.e, o.m, o.skill);
      if (r.lamp && o.main) towerPursue();
      return false;
    }
    o.x += (x * dt * 458) / d;
    o.y += (y * dt * 458) / d;
    return true;
  });
  for (const o of [...r.en]) {
    if (o.dead) continue;
    o.flash -= dt;
    if (o.guard > 0) o.guard -= dt;
    if (o.burn > 0) {
      o.burn -= dt;
      strike(o, 0.45 * dt * count('burn'), false, true);
    }
    if (o.dead || (r.freeze > 0 && !o.boss && !o.cap)) continue;
    o.age += dt;
    if (o.pursuit) continue;
    if (Math.abs(o.x - r.x) > 5 || o.lookLeft == null) o.lookLeft = r.x < o.x;
    o.cd -= dt * (r.freeze > 0 ? 0.4 : 1);
    if (o.t === '再生' && o.age <= 10) {
      let a = r.en.find((x) => x.boss) || o;
      a.hp = Math.min(a.max, a.hp + dt * o.max * 0.04);
    }
    const oldX = o.x;
    if (o.wind > 0) {
      o.wind -= dt;
      if (o.wind <= 0) o.run = 0.81;
    } else if (o.run > 0) {
      o.run -= dt;
      if (o.run <= 0) o.brakeAt = o.age;
      o.x += o.sign * 325 * dt;
      if (Math.abs(o.x - r.x) < 20 && r.y - o.y < 22) hurt(o, damage(o));
    } else {
      o.x += (o.home + Math.sin(o.age * 2) * 11 - o.x) * dt * 3;
      if (o.cd <= 0) attack(o);
    }
    o.x = clamp(o.x, f.x - f.w / 2 + 14, f.x + f.w / 2 - 14);
    o.distance = (o.distance || 0) + Math.abs(o.x - oldX);
  }
  r.en = r.en.filter((o) => !o.dead);
  r.missiles = r.missiles.filter((o) => {
    if (r.freeze > 0) return true;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    o.age += dt;
    if (o.letter && o.bounce && Math.abs(o.x - f.x) > f.w / 2) {
      o.bounce = false;
      o.vx *= -1.22;
      o.vy = (r.y + 14 - o.y) / Math.max(0.3, Math.abs((r.x - o.x) / o.vx));
      pulse(o.x, o.y, '#fff3ba', 19);
    }
    if (Math.hypot(r.x - o.x, r.y + 14 - o.y) < 15) {
      hurt(o.e, damage(o.e));
      return false;
    }
    return Math.abs(o.x) < 204 && o.age < 3;
  });
  r.haz = r.haz.filter((o) => {
    if ((o.time -= dt) > 0) return true;
    if (Math.abs(o.x - r.x) < o.rad) hurt(o.e, damage(o.e) * 1.22);
    pulse(o.x, f.y + 10, '#ff557a', o.rad);
    return false;
  });
}
function step(dt) {
  if (!r || modal || r.ended) return;
  r.time += dt;
  const pilot = meta.pilot && r.manual <= 0 && !held.left && !held.right,
    dir = Number(!!held.right) - Number(!!held.left);
  for (const k of [
    'burst',
    'pose',
    'inv',
    'cd',
    'atk',
    'roll',
    'rollTime',
    'clone',
    'rapid',
    'bee',
    'beeTimer',
    'hit',
    'manual',
    'freeze',
    'silence',
    'stupid',
    'delay',
    'assist',
    'petPose',
    'beam',
  ])
    r[k] = Math.max(0, (r[k] || 0) - dt);
  if (r.poison > 0) {
    let t = r.poison;
    r.poison -= dt;
    if ((t > 1.5 && r.poison <= 1.5) || (t > 0.55 && r.poison <= 0.55)) hurt(null, 3);
  }
  if (r.stage !== 'relay') r.comboTime = Math.max(0, (r.comboTime || 0) - dt);
  if (!r.comboTime) r.combo = 0;
  r.shTime += dt;
  if (r.shTime > (has(8) ? 5 : r.s.t[2] >= 2 ? 8 : 18)) {
    r.shTime = 0;
    shield();
  }
  for (const f of r.floors)
    if (f.type === 'move') {
      let d = Math.cos(f.wave + 2 * r.time) * dt * 24;
      f.x += d;
      if (f.n === r.n) r.x += d;
    }
  const f = floor();
  if (r.spark && Math.abs(r.spark.x - r.x) < 17 && Math.abs(r.y - f.y) < 26) {
    const kind = r.spark.kind;
    r.spark = null;
    if (kind === '经验') gainXp(8);
    else if (kind === '金币') money(10);
    else heal(15);
    SFX.coin();
    pop(kind + '！');
  }
  const footX = r.x;
  if (!r.air?.up && !r.air?.dive && r.stage !== 'relay') {
    let d = r.rollTime > 0 ? r.rd : dir || (pilot && !r.air ? towerSteer() : 0);
    if (d) {
      r.x += d * dt * (r.rollTime > 0 ? 267 : 174);
      r.dir = d;
    }
    r.x = clamp(r.x, f.x - f.w / 2 + 10, f.x + f.w / 2 - 10);
  }
  trackFooting(dt, r.x - footX, 0);
  if (r.stage === 'relay') {
    relayStep(dt, pilot);
  } else if (r.air) {
    let a = r.air,
      t = Math.min(1, (a.t += dt) / a.duration);
    if (a.dive) {
      r.y = a.start + (a.end - a.start) * t * t;
      r.x = a.from + (a.to - a.from) * t;
    } else {
      r.y = a.start + (a.end - a.start) * t + 4 * t * (1 - t) * (a.up ? 64 : 49);
      if (a.up) {
        const next = floor(r.n+1);
        if (r.tower.chosen) a.to = next.x + r.tower.chosen.side * next.w * 0.25;
        r.x = a.from + (a.to - a.from) * t;
      } else towerCatch();
    }
    if (t >= 1) {
      r.air = null;
      SFX.land();
      r.land = 0.1;
      if (a.up) {
        r.spark = null;
        r.n++;
        money(3);
        r.floors.push(createFloor(r.n + 6));
        if (r.floors.length > 11) r.floors.shift();
        setBackground();
        spawn();
        checkpoint();
      } else towerLand(a);
    }
  } else if (r.stage === 'clear') {
    if (r.queue.length && r.delay < 0.46) {
      reward();
      return;
    }
    if (r.delay <= 0 && r.tower.wait > 0) r.tower.wait = Math.max(0, r.tower.wait - dt);
    if (pilot && r.delay <= 0 && !r.tower.wait) jump();
  }
  if (r.stage === 'fight' && !modal) combat(dt, pilot);
  if (r.stage !== 'relay') r.cam +=
    ((r.air?.up ? r.air.end - 80 * (1 - r.air.t / r.air.duration) : r.n * 80) - r.cam) *
    Math.min(1, dt * 8);
  r.land = Math.max(0, (r.land || 0) - dt);
  r.fx = r.fx.filter((o) => (o.life -= dt) > 0);
  if (r.hp <= 0) finish(false);
}
