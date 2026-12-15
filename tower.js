// Classic tower. Route, airborne actions and springboard runs share one serializable state.
const towerSeals = [
  { name: '雷印', color: '#ffad66', icon: 'bolt', hint: '追击', perks: [
    '星坠追加一道 220% 雷击', '每 6 次普攻追击一次，造成 140% 伤害', '星坠对每个敌人再落两道雷',
  ] },
  { name: '风印', color: '#8bdfff', icon: 'go', hint: '提速', perks: [
    '星坠使技能冷却缩短 1.5 秒', '下一颗星提前 1 秒出现', '星坠后 1.8 秒内攻速提高 60%',
  ] },
  { name: '泉印', color: '#72ffbb', icon: 'heart', hint: '续航', perks: [
    '增加 25 最大生命并恢复 25 点', '每场战斗首次星坠恢复 5% 生命', '每次流星雨补充一层护盾',
  ] },
];
const sealLevels = [3, 8, 16];
const summitRegions = [
  { name: '熔码铸厂', field: '熔潮', color: '#ff955a', escape: '跳过火浪或星坠灭火' },
  { name: '镜像海关', field: '镜锁', color: '#82dafa', escape: '避开两道镜像红区' },
  { name: '天外信标', field: '引星', color: '#ffd587', escape: '在光柱内起跳接星' },
];
const summitRegion = n => summitRegions[towerChapter(n) - 6];
const towerRegion = n => summitRegion(n)?.name || zones[area(n)];
const resonance = [
  ['连雷', '每 6 次普攻，向全场追加 240% 落雷。'],
  ['追风', '星坠立即刷新技能，下一颗星只需 0.8 秒。'],
  ['净泉', '每场战斗开始获得一层护盾，星坠清除全部飞弹。'],
];
const towerAttunes = (n, id) => n > 60 && r.tower.seals[id] >= 16;
function newTower() {
  return {
    seals: [0, 0, 0], routes: [], side: 0, chosen: null, trial: '', star: null, charged: false,
    slams: 0, stars: 0, relays: 0, perfect: 0, trials: 0, breaks: 0, relay: null,
  };
}
function towerTier(n = r.n) {
  return Math.floor((n - 1) / 10);
}
function towerHealth(n, boss) {
  const tier = towerTier(n);
  const climb = Math.min(tier, 5);
  const base = boss ? 1.18 + climb * 0.33 : 1.66 + climb * 0.82;
  const danger = r.tower.chosen?.risk ? 1.18 : 1;
  const summit = Math.min(3, Math.max(0, tier - 5));
  return base * danger * (1 + summit * (boss ? 0.36 : 0.22)) * (1 + Math.max(0, tier - 5) * 0.24);
}
function towerPlan() {
  const t = r.tower, n = r.n + 1;
  t.side = 0;
  t.routes = [];
  if (n % 5 === 0) return;
  const relay = n % 5 === 3;
  const tests = n <= 2 ? ['震地'] : n % 5 === 4 ? ['震地', '落雷'] : ['震地', '落雷', '伏兵'];
  const risk = pick([-1, 1]);
  const kinds = shuffle([0, 1, 2]);
  const region = summitRegion(n);
  // Learn the new hazard before it joins a multi-wave defence or a boss fight.
  const training = region && n % 5 === 1;
  // Guarantee progress toward a still locked perk in the final sectors.
  if (kinds.slice(0,2).every(i => t.seals[i] >= 16)) kinds.reverse();
  t.routes = [-1, 1].map((side, i) => ({
    side, kind: kinds[i], risk: side === risk,
    test: relay ? (side === risk ? '险跳' : '摘星') :
      training || region && n % 5 === 4 && side === risk ? region.field :
        side === risk ? pick(tests) : '平路',
  }));
}
function towerPreferred() {
  const t = r.tower;
  if (!t.routes.length) return 0;
  if (t.side) return t.side;
  const safe = t.routes.find(o => !o.risk);
  const bold = t.routes.find(o => o.risk);
  return r.hp > r.s.max * 0.72 && r.n > 0 && t.seals[bold.kind] < 16 &&
    (t.seals[safe.kind] >= 16 || (r.n + 1) % 3 === 0) ? bold.side : safe.side;
}
function towerPick(side) {
  if (!r || r.maze || modal || r.ended || r.air?.up) return;
  const t = r.tower;
  if (r.stage === 'relay') return relayJump(side);
  if (!t.routes.length) return;
  t.side = side;
  r.playedManual = true;
  if (r.stage === 'clear' && !r.air && !r.queue.length) jump(side);
  else SFX.select();
}
function towerLaunch(dir) {
  const t = r.tower;
  const side = dir || towerPreferred();
  t.chosen = t.routes.find(o => o.side === side) || null;
  if (t.chosen && towerAttunes(r.n + 1, t.chosen.kind)) t.tune = t.chosen.kind;
  t.routes = [];
  return side;
}
function towerEnter() {
  const t = r.tower;
  towerPlan();
  t.charged = false;
  t.healed = false;
  t.impact = null;
  t.waves = 0;
  t.field = null;
  t.star = null;
  t.summon = 0;
  t.intro = null;
  t.trial = t.chosen?.test || '';
  if (r.n % 5 === 3) {
    relayStart();
    return true;
  }
  if (r.n % 5 === 0) t.trial = r.n % 10 === 0 ? '首领' : '精英';
  if (t.tune === 2) shield();
  t.waves = towerWaves(r.n, t.trial);
  t.total = t.waves + 1;
  t.arrival = null;
  t.hazardAt = t.trial === '首领' ? 1.62 : t.trial === '精英' ? 1.55 : 0.42;
  t.pattern = 0;
  towerStar();
  return false;
}
function towerClear() {
  const t = r.tower, route = t.chosen;
  t.star = t.field = null;
  t.charged = false;
  t.trial = '';
  if (route) {
    const id = route.kind, perk = towerSeals[id], prev = t.seals[id], gain = route.risk ? 2 : 1;
    if (route.risk) t.trials++;
    t.seals[id] += gain;
    const rank = sealLevels.findIndex(v => prev < v && t.seals[id] >= v);
    if (rank >= 0) {
      if (id === 2 && rank === 0) { recalc(); heal(25); }
      SFX.upgrade();
      toast(perk.name + ' ' + sealLevels[rank] + ' · ' + perk.perks[rank]);
    } else if (prev >= 16) {
      money(3 * gain);
    }
    pop(perk.name + ' +' + gain, r.x, r.y + 40, perk.color, true);
    t.chosen = null;
  }
  // A selection made in battle skips the extra planning window.
  t.wait = !meta.farm && !t.side && t.routes.length ? 0.95 * speed : 0;
}
function towerArmor() {
  const e = r.en.find(o => !o.dead && (o.boss || o.cap));
  if (e) e.plates = (e.boss ? 10 : 6) + Math.min(6, towerTier()) + meta.diff;
}
function towerShatter(e) {
  e.plates = 0;
  r.tower.breaks++;
  pulse(e.x, e.y + 23, '#ffcf76', 56);
  pop('破甲', e.x, e.y + 61, '#ffe29b', true);
  SFX.wood(true);
}
function towerStar() {
  const t = r.tower, f = floor();
  // The first star is directly overhead. Subsequent stars ask for lateral movement.
  const offset = t.summon++ ? (r.x > f.x ? -1 : 1) * rand(39, 78) : 0;
  t.star = { dx: clamp(r.x - f.x + offset, 19 - f.w/2, f.w/2 - 19), born: r.time };
}
function towerStarX() {
  const s = r.tower.star;
  return floor().x + s.dx + Math.sin((r.time - s.born) * 2.1) * 8;
}
function towerCatch() {
  const t = r.tower;
  if (!t.star || r.stage !== 'fight' || r.y - floor().y < 32 || Math.abs(r.x - towerStarX()) > 23) return;
  t.star = null;
  t.charged = true;
  t.stars++;
  pulse(r.x, r.y + 17, '#fff58d', 24);
  beep(736, 0.1, 'sine', 0.065, 1472);
  beep(1104, 0.17, 'triangle', 0.075, 1660, 0.065);
}
function towerDive() {
  const a = r.air, f = floor(), e = target();
  if (!a || a.up || a.dive || r.stage !== 'fight' || !e) return;
  // Buffer a fast double tap so that the star is still collected on the way up.
  if (r.y - f.y < 33 && a.t < a.duration / 2) { a.buffer = true; return; }
  if (r.y - f.y < 10) return;
  const reach = r.tower.charged ? 320 : 56;
  const edge = e.x + (r.x > e.x ? 1 : -1) * (e.boss ? 36 : 27);
  const to = clamp(clamp(edge, r.x - reach, r.x + reach), f.x-f.w/2+10, f.x+f.w/2-10);
  r.air = { dive: true, t: 0, duration: 0.16 + Math.abs(to-r.x)/1600, from: r.x, to, start: r.y, end: f.y };
  r.dir = Math.sign(to - r.x) || r.dir;
  r.rollTime = 0;
  if (r.tower.charged) r.inv = Math.max(r.inv, r.air.duration + 0.18);
  noiseSfx(0.18, 0.062, 3500, 180, 0.95);
}
function towerLand(a) {
  const t = r.tower, charged = t.charged;
  if (r.stage !== 'fight' || (!charged && !a.dive)) return;
  t.charged = false;
  if (charged) t.starAt = r.fightTime + (t.seals[1] >= 8 ? 2.5 : 3.5);
  const slam = charged && a.dive;
  const radius = slam ? 102 : charged ? 67 : 42;
  if (slam) t.slams++;
  if (slam && t.tune === 1) {
    r.cd = 0;
    t.starAt = r.fightTime + 0.8;
  }
  const rain = slam && (t.slams % 3 === 0 || t.rainReady);
  if (rain) t.rainReady = false;
  t.impact = { x: r.x, time: r.time, rad: radius, rain, charged, bolts: [] };
  beep(slam ? 175 : 120, 0.23, 'triangle', 0.14, 45);
  noiseSfx(0.17, 0.045, 1300, 140, 0.7);
  if (slam) {
    r.missiles = r.missiles.filter(o => !rain && t.tune !== 2 && Math.abs(o.x - r.x) > radius);
    if (t.field?.kind === '禁空' || t.field?.kind === '熔潮') {
      t.field = null;
      t.hazardAt = r.fightTime + 2;
      r.cd = 0;
      pop('破阵 · 技能就绪', r.x, r.y + 42, '#caafff', true);
    }
    if (t.seals[1] >= 3) r.cd = Math.max(0, r.cd - 1.5);
    if (t.seals[1] >= 16) r.rapid = Math.max(r.rapid, 1.8);
    if (t.seals[2] >= 8 && !t.healed) { t.healed = true; heal(r.s.max * 0.05); }
    if (rain && t.seals[2] >= 16) shield();
    if (rain) {
      pop('流星雨', 0, floor().y + 62, '#ffdc74', true);
      SFX.shield();
    }
  }
  for (const e of [...r.en]) {
    if (e.dead) continue;
    const hit = Math.abs(e.x - r.x) <= radius;
    if (hit && slam && e.plates && !(e.guard > 0)) towerShatter(e);
    if (hit) strike(e, slam ? 3.25 : charged ? 1.5 : 0.78, true);
    if (slam && t.seals[0] >= 16) {
      t.impact.bolts.push(e.x);
      for (let i = 0; i < 2; i++) shot(e, 1.3, true, 0.12 * i, false, '#ffae56');
    }
    if (rain) for (let i = 0; i < 4; i++) {
      shot(e, 1.35, true, 0.09 * i, false, '#fff086');
      const drop = r.shots.at(-1);
      drop.x = e.x + (i%2 ? 1 : -1) * (16 + 10*i);
      drop.y = e.y + 91;
    }
  }
  if (slam && t.seals[0] >= 3 && target()) {
    if (t.seals[0] < 16) t.impact.bolts.push(target().x);
    shot(target(), 2.2, true, 0.04, false, '#ffae56');
  }
}
function towerSteer() {
  const t = r.tower;
  if (r.stage !== 'fight' || r.rollTime > 0) return 0;
  const w = t.field;
  if (w?.kind === '镜锁' && Math.abs(r.x - w.safe) > 4) return Math.sign(w.safe - r.x);
  if (w?.kind === '引星' && Math.abs(r.x - w.x) > 6) return Math.sign(w.x - r.x);
  if (t.field?.kind === '电网' && t.field.max - t.field.left > 0.48 && Math.abs(t.field.x - r.x) > t.field.rad*0.36)
    return Math.sign(t.field.x-r.x);
  if (t.field?.kind === '落雷' && t.field.left < 0.75 && Math.abs(t.field.x - r.x) < t.field.rad + 7)
    return t.field.x > floor().x ? -1 : 1;
  return 0;
}
// Later sectors mix floor, overhead and horizontal threats. Give the longest
// crossing on the widest platform enough warning even with dash on cooldown.
const towerPatterns = [
  ['震地','落雷'],
  ['电网','落雷','震地'],
  ['禁空','震地','落雷'],
  ['电网','震地','禁空'],
  ['落雷','禁空','电网','震地'],
  ['电网','禁空','震地','落雷'],
  ['熔潮','落雷','熔潮','震地'],
  ['镜锁','震地','镜锁','禁空'],
  ['引星','熔潮','引星','镜锁'],
];
function towerTelegraph() {
  const t = r.tower, f = floor(), tier = towerTier();
  const cycle = towerPatterns[towerChapter(r.n)];
  const kind = ['首领','精英'].includes(t.trial) ? cycle[t.pattern++ % cycle.length] : t.trial;
  if (summitRegions.some(o => o.field === kind)) return summitTelegraph(kind, f, t);
  const gap = kind === '电网';
  const x = gap ? f.x + (r.x > f.x ? -1 : 1)*f.w*0.18 : r.x;
  const rad = gap ? Math.max(26, 42-tier*3) : 36 + Math.min(15,tier*3);
  const max = 1.24 - Math.min(0.33,tier*0.055 + meta.diff*0.04) +
    (gap ? Math.max(0.34, Math.abs(r.x-x)/174 - 0.32) : 0);
  t.field = { kind, x, rad, left:max, max };
  beep(340, 0.08, 'square', 0.025, 230);
}
function towerField(dt, pilot, e) {
  const t = r.tower, f = floor();
  if (r.question || r.freeze > 0 || !['震地','落雷','精英','首领','熔潮','镜锁','引星'].includes(t.trial)) return;
  if (!t.field && r.fightTime >= t.hazardAt) towerTelegraph();
  const w = t.field;
  if (!w) return;
  w.left -= dt;
  if (w.summit) return summitField(w, pilot, e, f);
  if (pilot && w.kind === '震地' && w.left < 0.34 && w.left > 0.23 && !r.air && r.rollTime <= 0) jump();
  if (w.left > 0) return;
  const quake = w.kind === '震地';
  const missed = quake ? r.y - f.y < 19 :
    w.kind === '禁空' ? r.y - f.y >= 19 :
    w.kind === '电网' ? Math.abs(r.x - w.x) > w.rad : Math.abs(r.x - w.x) < w.rad;
  if (missed) hurt(null, damage(e) * 1.08);
  else if (quake && r.air) { r.roll = 0; pop('越震 · 闪避就绪', r.x, r.y + 33, '#7affff'); }
  pulse(quake ? f.x : w.x, f.y + 5, '#ff6895', 54);
  t.field = null;
  t.hazardAt = r.fightTime + (e.phase === 2 ? 1.25 : 2.1);
}
function towerWaves(n, trial) {
  return n % 5 === 4 ? (n >= 24 ? 2 : 1) : trial === '伏兵' ? 1 : 0;
}
function towerFight(dt, pilot, e) {
  const t = r.tower;
  if (e?.pursuit) {
    if (r.question || r.air || r.haz.length || r.hp <= 0) return false;
    pursuitStart(e);
    return true;
  }
  if (!e) {
    if (!t.waves || r.haz.length || r.air?.dive) return false;
    const f = floor(), dir = r.x > f.x ? -1 : 1;
    if (!t.arrival) {
      t.arrival = { x: f.x + dir * f.w * 0.29, left: 0.65, id: pick(allMobs) };
      t.field = null;
      r.missiles = [];
      SFX.select();
    }
    if ((t.arrival.left -= dt) > 0) return true;
    const ar = t.arrival;
    t.arrival = null;
    t.waves--;
    const lead = monster(ar.id, ar.x);
    lead.max *= 0.88;
    lead.hp = lead.max;
    lead.reinforcement = true;
    if (r.n > 10) monster(pick(allMobs), 2 * f.x - ar.x, [], true);
    t.hazardAt = r.fightTime + 0.15;
    pop('第 ' + (t.total - t.waves) + ' 波', 0, f.y + 52, '#ffa98a', true);
    SFX.jump();
    return true;
  }
  if (!t.star && !t.charged && r.fightTime >= t.starAt) towerStar();
  towerField(dt, pilot, e);
  if (r.air?.buffer && r.y - floor().y >= 33) towerDive();
  return false;
}

function summitIntro(e) {
  r.tower.intro = e.id;
  e.cd = 1.1;
  SFX.select();
}
function summitAttack(e, fan) {
  const hot = e.phase === 2, f = floor(), odd = e.turn % 2;
  const cross = (x, v, pie) => {
    r.missiles.push({ x, y: f.y + 16, vx: v, vy: 0, e, age: 0, pie });
    pulse(x, f.y + 16, '#acf8ff', 15);
  };
  switch (e.id) {
    case 40:
      if (odd) fan(hot ? 5 : 3, hot ? 162 : 120);
      else {
        warn(r.x, '喷焰', 0.89, 31, e);
        if (hot) warn(r.x + (r.x < f.x ? 74 : -74), '余火', 1.32, 29, e);
      }
      break;
    case 41:
      cross(2 * f.x - e.x, e.x > f.x ? 122 : -122, false);
      if (hot || odd) fan(hot && odd ? 3 : 1, 122);
      break;
    case 42:
      // Envelopes fly to the platform edge, turn once, then cross at the hero's height.
      if (odd) warn(r.x, '退信', 0.93, 29, e);
      for (const sign of [-1, 1]) {
        if (!hot && sign === (odd ? 1 : -1)) continue;
        r.missiles.push({ x: e.x, y: e.y + 33, vx: 172 * sign, vy: 0, e, age: 0, letter: true, bounce: true });
      }
      break;
    case 43:
      warn(r.x, '收租', 0.86, 34, e);
      if (!odd) warn(f.x, '滞纳金', 1.2, 37, e);
      break;
    case 44:
      cross(f.x + (odd ? -1 : 1) * f.w * 0.5, odd ? 147 : -147, true);
      break;
    case 45:
      warn(f.x + (odd ? -1 : 1) * f.w / 4, '调平', 1.05, f.w / 4, e);
      break;
  }
  return '';
}
function summitTelegraph(kind, f, t) {
  const center = f.x, dir = r.x > center ? -1 : 1;
  const w = { kind, summit: true, x: r.x, rad: 25, max: 1.16 - 0.07 * meta.diff };
  if (kind === '熔潮') {
    w.dir = -dir;
    w.scroll = 1.18 - 0.06 * meta.diff;
    w.max = 0.68 + w.scroll;
    w.x = center - w.dir * f.w / 2;
  } else if (kind === '镜锁') {
    w.other = center * 2 - w.x;
    // Keep a reachable exit even on the narrowest moving platform.
    const dx = Math.abs(w.x - center);
    w.safe = dx > 38 ? center : center - dir * (dx + 39);
  } else {
    w.x = clamp(r.x + dir * 71, center - f.w / 2 + 26, center + f.w / 2 - 26);
    w.max += 0.48;
  }
  w.left = w.max;
  t.field = w;
  beep(365, 0.11, 'triangle', 0.06, 730);
}
function summitField(w, pilot, e, f) {
  const jumpable = pilot && !r.air && r.rollTime <= 0;
  let missed = false;
  if (w.kind === '熔潮') {
    const progress = clamp(1 - w.left / w.scroll, 0, 1);
    w.x = f.x + w.dir * f.w * (progress - 0.5);
    const ahead = (r.x - w.x) * w.dir;
    if (jumpable && progress && ahead > 0 && ahead < f.w / w.scroll * 0.3) jump();
    if (!w.struck && Math.abs(ahead) < 12 && r.y - f.y < 18 && progress) {
      w.struck = true;
      hurt(e, damage(e));
    }
  } else if (w.kind === '镜锁') {
    missed = Math.min(Math.abs(w.x - r.x), Math.abs(w.other - r.x)) < w.rad;
  } else {
    const near = Math.abs(r.x - w.x) <= w.rad;
    if (jumpable && near && w.left < 0.6) jump();
    if (near && r.y - f.y > 29) {
      pulse(w.x, f.y + 45, '#fff39c', 43);
      r.cd = Math.max(0, r.cd - 1.5);
      pop('信号接收 · 冷却 −1.5', r.x, r.y + 28, '#ffdc7c', true);
      SFX.coin();
      w.left = 0;
    } else missed = true;
  }
  if (w.left > 0) return;
  if (missed) hurt(e, damage(e) * 1.04);
  pulse(w.x, f.y + 6, missed ? '#ff6588' : '#76ffee', w.rad);
  if (w.other != null) pulse(w.other, f.y + 6, '#ff8ddf', w.rad);
  r.tower.field = null;
  r.tower.hazardAt = r.fightTime + (e.phase === 2 ? 0.92 : 1.65);
}

// The boss stays in r.en during a pursuit, so focus, damage and armour survive a save.
function pursuitStart(e) {
  const t = r.tower, tutorial = e.id === 7;
  const rows = Array.from({ length: tutorial ? 2 : 3 }, (_, i) => ({
    side: pick([-1, 1]), x: rand(74, 101), moon: i === 1 || e.id === 42 && i === 2,
  }));
  const gap = (tutorial ? 1.86 : 1.42 - 0.08 * (e.id - 40) - 0.09 * meta.diff) *
    (meta.farm ? 0.48 : speed);
  const max = gap + (meta.farm ? 0 : 0.9 * speed);
  t.relay = { rows, chase: e.id, gap, max, left: max, at: 0, got: 0, fast: 0, queued: 0 };
  r.stage = 'relay';
  r.cam = floor().y;
  r.missiles = [];
  r.shots = [];
  r.charge = null;
  r.freeze = 0;
  r.rollTime = 0;
  t.field = t.star = null;
  t.charged = false;
  SFX.jump();
}
function pursuitLand(b) {
  const t = r.tower, e = r.en.find(o => o.id === b.chase && o.pursuit);
  r.stage = 'fight';
  if (!e) return;
  e.pursuit = false;
  e.x = e.home = r.x > 0 ? -82 : 82;
  e.guard = 0;
  e.cd = 0.92;
  e.phaseAt = e.age;
  const perfect = b.got === b.rows.length;
  const bonus = b.got * (b.chase === 7 ? 2 : 4) + b.fast;
  e.hp = Math.max(1, e.hp - e.max * bonus / 100);
  if (perfect) {
    t.pursuits = (t.pursuits || 0) + 1;
    towerShatter(e);
    r.cd = 0;
    shield();
  } else e.plates = Math.max(1, e.plates - 4 * b.got);
  t.hazardAt = r.fightTime + 1.1;
  t.summon = 0;
  towerStar();
  r.inv = Math.max(r.inv, 0.5);
  pop((perfect ? '追击破甲' : '追击') + ' · −' + bonus + '%', 0, r.y + 43, '#ffda77', true);
  SFX.upgrade();
}

// Each springboard course belongs to a single numbered floor. The additional
// platforms exist only during this run, including in a mid-jump checkpoint.
function relayStart() {
  const t = r.tower, f = floor(), risk = !!t.chosen?.risk;
  r.stage = 'relay';
  r.cam = f.y;
  r.spark = null;
  r.rollTime = 0;
  f.type = 'plain';
  const tier = Math.min(5, towerTier());
  const count = 3 + Math.floor((tier + 1) / 2) + Number(risk);
  const rows = [];
  for (let i = 0; i < count; i++) {
    let side = pick([-1, 1]);
    if (i > 1 && rows[i-1].side === side && rows[i-2].side === side) side *= -1;
    rows.push({
      side, x: rand(70, 103), moon: tier >= 2 && (i + (r.n % 10 === 8 ? 0 : 1)) % 3 === 0,
    });
  }
  const gap = (1.96 - 0.14 * tier - 0.10 * meta.diff - (risk ? 0.27 : 0)) * (meta.farm ? 0.48 : speed);
  const max = gap + (meta.farm ? 0 : 0.88 * speed);
  t.relay = { rows, risk, gap, max, left: max, at: 0, got: 0, fast: 0, queued: 0 };
}
function relayJump(side, auto = false) {
  const b = r.tower.relay;
  if (!b || !side) return;
  if (r.air) {
    if (r.air.t > r.air.duration*0.62 && b.at+1 < b.rows.length) b.queued = side;
    return;
  }
  const row = b.rows[b.at];
  const fast = !auto && b.left > b.max*0.48;
  if (!auto) r.playedManual = true;
  r.dir = side;
  r.air = {
    relay: true, t: 0, up: false, duration: 0.56, fast, side,
    from: r.x, to: side * row.x, start: r.y, end: r.y + 80,
  };
  SFX.jump();
}
function relayStep(dt, pilot) {
  const t = r.tower, b = t.relay, row = b.rows[b.at];
  if (!r.air) {
    b.left -= dt;
    if (b.queued) { relayJump(b.queued); b.queued = 0; }
    else if (pilot && b.left <= b.max * 0.24) relayJump(row.side, true);
    else if (b.left <= 0) relayJump(Math.sign(r.x) || r.dir, true);
    return;
  }
  const a = r.air, u = Math.min(1, (a.t += dt) / a.duration);
  const ease = u*u*(3-2*u);
  r.x = a.from + (a.to - a.from) * ease;
  r.cam = a.start + 80 * ease;
  r.y = a.start + 80 * u + 143 * u * (1-u);
  if (u < 1) return;
  r.air = null;
  r.land = 0.1;
  SFX.land();
  row.hit = a.side === row.side;
  row.landed = a.side;
  if (row.hit) {
    b.got++;
    if (r.combo) r.comboTime = Math.max(r.comboTime, 5);
    b.streak = a.fast ? (b.streak || 0) + 1 : 0;
    if (b.streak === 3 && !t.rainReady) {
      t.rainReady = true;
      pop('三连抢拍 · 下次星坠引爆流星雨', 0, r.y + 66, '#ffea87', true);
    }
    if (a.fast) b.fast++;
    money(a.fast ? 4 : 2);
    gainXp(3);
    pop(a.fast ? '抢拍 +4' : '+2', r.x, r.y + 37, '#ffdf70');
    pulse(r.x, r.y + 7, '#ffdd76', 28);
    beep(440 * 2**(b.got/6), 0.15, 'triangle', 0.12, 880 * 2**(b.got/6));
  } else {
    b.streak = 0;
    pop(b.risk || b.chase >= 40 ? '踩空' : '错过', r.x, r.y + 39, '#ff9eaa');
    if (b.risk || b.chase >= 40) hurt(null, damage(null) * 0.65);
    else SFX.comboBreak();
  }
  b.at++;
  b.left = b.max = b.gap;
  if (b.at < b.rows.length && r.hp > 0) return;
  const shift = b.at * 80;
  for (const o of r.fx) o.y -= shift;
  r.y = r.cam = floor().y;
  t.relay = null;
  if (r.hp <= 0) { r.stage = 'clear'; return; }
  if (b.chase) return pursuitLand(b);
  floor().x = clamp(r.x, -166 + floor().w/2, 166 - floor().w/2);
  t.relays++;
  if (b.got === b.rows.length) {
    t.perfect++;
    shield();
    if (b.fast === b.got) r.reroll++;
    pop(b.fast === b.got ? '全抢拍 · 重抽 +1' : '全收集 · 护盾 +1', 0, r.y + 55, '#fff194', true);
    SFX.upgrade();
  } else if (b.risk && b.got < Math.ceil(b.rows.length/2) && t.chosen) {
    t.chosen.risk = false;
    toast('险跳收集不足一半，保留一枚印记');
  }
  resolveFloor();
}
