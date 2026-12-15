// Expedition has its own save slot and combat state. The classic tower is unchanged.
const mazeKey = 'neonRift1';
const mazeZones = [
  '霓虹街区',
  '深海机房',
  '余晖钟城',
  '花灯上元',
  '云端王城',
  '月背星湖',
  '断电下城',
  '冰封海沟',
  '逆时回廊',
  '百鬼灯会',
  '失落天庭',
  '黑日之核',
  '缓存潮海',
  '悬丝剧场',
  '终稿档案馆',
];
const mazeActs = [
  ['潜入', '击败精英取得通行印，进入首领房。'],
  ['追缉', '战斗中会定期锁定你的位置，延迟引爆。'],
  ['围城', '落雷加快。深处的遭遇战会有第二波援军。'],
  ['崩坏', '交叉雷网与援军同时出现，场地会越来越危险。'],
  ['终稿', '普通房预演本区首领的攻击。手动射击首领身上的金框部件，可以打断相应招式。'],
];
const mazeKinds = {
  entry: ['营地', '⌂', '#9daee1'],
  fight: ['遭遇', '✦', '#83ddff'],
  swarm: ['虫潮', '≋', '#fa98bd'],
  elite: ['精英', '♜', '#ffbf61'],
  boss: ['首领', '♛', '#ff5e81'],
  shop: ['商店', '$', '#ffe881'],
  heal: ['修复', '✚', '#85ffba'],
  event: ['异闻', '?', '#cca5ff'],
  trial: ['试炼', '⚡', '#ff9974'],
  vault: ['宝库', '◆', '#8bffef'],
  secret: ['密室', '◈', '#d9acff'],
  ring: ['擂台', '★', '#ffd66e'],
};
const mazeDirs = [
  ['N', 0, 1, 320, 0, '↑'],
  ['E', 1, 0, 640, 200, '→'],
  ['S', 0, -1, 320, 400, '↓'],
  ['W', -1, 0, 0, 200, '←'],
];
const mazeFights = ['fight', 'swarm', 'elite', 'boss', 'trial', 'secret'];
const mazeAct = () => Math.floor((r.sector - 1) / 3);
// Previous versions completed a cycle in 12 sectors. Count actual wins so
// old endless saves keep the same enemy budget until they reach the archive.
const mazeIndex = () => r.cycle * mazeZones.length - (r.legacyOffset || 0) + r.sector;
const mazeDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function mazeRand() {
  let x = r.rng | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  r.rng = x >>> 0;
  return r.rng / 4294967296;
}
const mazePick = (a) => a[Math.floor(mazeRand() * a.length)];
function mazeMix(list) {
  const a = [...list];
  for (let j = a.length - 1; j > 0; j--) {
    const k = Math.floor(mazeRand() * (j + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
}
const mazeAt = (x, y) => r.rooms.find((o) => o.col === x && o.depth === y);
const mazeNext = (room, d) => mazeAt(room.col + d[1], room.depth + d[2]);
function mazeMapGen() {
  // Preserve a guaranteed, key-free route via the elite, then grow side branches.
  const height = 8 + mazeAct(),
    rooms = (r.rooms = []);
  const add = (col, depth, kind = 'fight') => {
    let node = { id: rooms.length, col, depth, kind, clear: kind === 'entry', visited: false, seen: false };
    rooms.push(node);
    return node;
  };
  let x = 0;
  add(x, 0, 'entry');
  for (let y = 1; y < height; y++) {
    const elite = y === Math.floor(height / 2);
    add(x, y, elite ? 'elite' : y % 3 === 0 ? 'swarm' : 'fight');
    if (!elite && mazeRand() < 0.54) {
      x += x === 2 ? -1 : x === -2 ? 1 : mazePick([-1, 1]);
      add(x, y);
    }
  }
  add(x, height, 'boss').seen = true;
  rooms.find((o) => o.kind === 'elite').seen = true;
  const branches = ['shop', 'heal', 'vault', 'event', 'trial', 'secret', 'swarm', 'fight'];
  for (let j = 0; j < mazeAct(); j++) branches.push(j === 0 ? 'fight' : j === 1 ? 'event' : 'swarm');
  for (const kind of mazeMix(branches)) {
    const slots = [];
    for (const a of rooms) {
      if (['boss', 'secret', 'vault'].includes(a.kind)) continue;
      for (const [, dx, dy] of mazeDirs) {
        const col = a.col + dx,
          depth = a.depth + dy;
        if (depth >= 0 && depth < height && Math.abs(col) <= 2 && !mazeAt(col, depth))
          slots.push({ col, depth });
      }
    }
    const preferred = slots.filter((p) =>
      kind === 'heal'
        ? p.depth >= height - 3
        : kind === 'vault'
          ? p.depth < height / 2
          : kind !== 'trial' || p.depth > 1,
    );
    const p = mazePick(preferred.length ? preferred : slots);
    add(p.col, p.depth, kind);
  }
  mazePlaceRing();
  mazeAssignMissions();
  r.seal = false;
  r.route = [];
  r.nextRift = 0;
  r.zoneClears = 0;
  if (r.bombs < 5) r.bombs++;
  mazeEnter(0);
}
function mazeLock(o) {
  if (o.visited) return '';
  if (o.kind === 'boss' && !r.seal) return '先击败精英';
  if (o.kind === 'vault' && !r.keys) return '需要密钥';
  if (o.kind === 'secret' && !r.bombs) return '需要脉冲';
  return '';
}
function mazeReach(o) {
  return !!o && (o.visited || mazeDirs.some((d) => mazeNext(o, d)?.clear));
}
// Fast travel already connects all cleared rooms. Start the breadth-first
// search at that frontier. No route spends a key, a pulse, or any coins.
function mazePlan(supply = false) {
  const goal = r.seal ? 'boss' : 'elite';
  const open = r.rooms.filter((o) => o.clear);
  const seen = new Set(open);
  const paths = new Map(open.map((o) => [o, []]));
  const choices = [];
  // All costs are measured in fights. On equally short paths, take the
  // one with more chances to take down a defence before the boss.
  const defences = new Map(open.map(o => [o, 0]));
  let shortest, score = -1;
  const preferred = r.hp < r.max * .65 ? ['heal','shop','event'] :
    r.coins >= 44 ? ['shop','event','heal'] : ['event','heal','shop'];
  for (const start of open) {
    for (const dir of mazeDirs) {
      const next = mazeNext(start, dir);
      if (!next || next.clear) continue;
      const path = paths.get(start).concat(next.id);
      const hits = defences.get(start) + Number(next.op != null);
      if (seen.has(next)) {
        if (!supply && paths.get(next)?.length === path.length && hits > defences.get(next)) {
          paths.set(next, path);
          defences.set(next, hits);
        }
        continue;
      }
      if (supply && preferred.includes(next.kind)) {
        seen.add(next);
        if (r.hp > r.max * .35 || path.length === 1)
          choices.push({path, cost: path.length + 1.6 * preferred.indexOf(next.kind)});
        continue;
      }
      if (!supply && next.kind === goal) {
        if (!shortest || (shortest.length === path.length && hits > score)) {
          shortest = path;
          score = hits;
        }
        continue;
      }
      if (!['fight', 'swarm'].includes(next.kind)) continue;
      paths.set(next, path);
      defences.set(next, hits);
      open.push(next);
      seen.add(next);
    }
  }
  return shortest || choices.sort((a,b) => a.cost-b.cost)[0]?.path || [];
}
function mazeSupply() {
  if (r.stage !== 'clear' || r.choices || r.queue.length) return;
  const path = mazePlan(true);
  if (!path.length) return toast(r.hp <= r.max * .35 ?
    '低血量不自动开战。可在地图回到商店或修复站。' : '这条路没有新的补给点，按 M 查看已探索的房间');
  if (path.length === 1) return mazeTravel(path[0]);
  if (!r.auto) return toast('自动赶路需要开启自动走位');
  r.route = path;
  r.travelTime = 1.6;
  if (modal === 'mMap') closeAll();
  mazeRefresh();
  mazeSave();
}
function mazeCanPlan() {
  return (
    r.auto &&
    r.stage === 'clear' &&
    !r.queue.length &&
    !r.choices &&
    r.hp > r.max * 0.35 &&
    !r.rooms.some((o) => o.kind === 'boss' && o.clear)
  );
}
function mazeRouteToggle() {
  if (r.route.length) r.route = [];
  else if (mazeCanPlan()) {
    r.route = mazePlan();
    r.travelTime = 1.6;
  } else {
    if (!r.auto) return toast('先开启自动走位');
    if (r.hp <= r.max * 0.35) return toast('生命不足，按 H 找补给，或按 M 手动选路');
    return;
  }
  if (modal === 'mMap') closeAll();
  mazeRefresh();
  mazeSave();
}
function mazeDoors() {
  r.doors = [];
  for (const d of mazeDirs) {
    const next = mazeNext(r.room, d);
    if (!next) continue;
    next.seen = true;
    const [label, , c] = mazeRoomInfo(next);
    r.doors.push({
      id: next.id,
      x: d[3],
      y: d[4],
      dir: d[0],
      arrow: d[5],
      label,
      c,
      open: r.stage === 'clear',
      visited: next.visited,
      locked: !!mazeLock(next),
    });
  }
}
function mazeBlocks() {
  const blocks = [];
  if (!mazeFights.includes(r.room.kind) || r.room.kind === 'boss' || r.room.kind === 'swarm') return blocks;
  const layouts = [
    [
      [184, 108, 52, 60],
      [456, 292, 52, 60],
    ],
    [
      [210, 200, 48, 132],
      [430, 200, 48, 132],
    ],
    [
      [320, 110, 132, 40],
      [320, 290, 132, 40],
    ],
    [
      [140, 110, 52, 46],
      [500, 110, 52, 46],
      [140, 290, 52, 46],
      [500, 290, 52, 46],
    ],
    [
      [170, 180, 62, 66],
      [388, 124, 52, 48],
      [436, 280, 52, 48],
    ],
    [
      [220, 110, 98, 46],
      [420, 110, 98, 46],
      [320, 277, 98, 46],
    ],
    [
      [166, 116, 46, 66],
      [474, 116, 46, 66],
      [320, 245, 58, 80],
    ],
    [
      [185, 220, 92, 46],
      [454, 178, 92, 46],
    ],
    [[320, 200, 64, 72]],
  ];
  const flip = mazeRand() < 0.5;
  for (const [x, y, w, h] of mazePick(layouts))
    blocks.push({ x: (flip ? 640 - x : x) - w / 2, y: y - h / 2, w, h, breakable: true, hp: 3, max: 3 });
  return blocks;
}
function mazeWall(x, y, rad = 0) {
  return r.blocks.find(
    (b) => x >= b.x - rad && x <= b.x + b.w + rad && y >= b.y - rad && y <= b.y + b.h + rad,
  );
}
function mazeFits(x, y, rad = 10) {
  return x >= rad && x <= 640 - rad && y >= rad && y <= 400 - rad && !mazeWall(x, y, rad);
}
function mazeSight(a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  for (const box of r.blocks) {
    let t0 = 0,
      t1 = 1;
    for (const [pos, dir, lo, hi] of [
      [a.x, dx, box.x, box.x + box.w],
      [a.y, dy, box.y, box.y + box.h],
    ]) {
      if (Math.abs(dir) < 0.0001) {
        if (pos < lo || pos > hi) t0 = 2;
      } else {
        const p = (lo - pos) / dir,
          q = (hi - pos) / dir;
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
    }
    if (t0 <= t1) return false;
  }
  return true;
}
function mazeMove(e, dx, dy) {
  const rad = e.rad || 10;
  const x = clamp(e.x + dx, rad, 640 - rad),
    y = clamp(e.y + dy, rad, 400 - rad);
  if (!mazeWall(x, e.y, rad)) e.x = x;
  if (!mazeWall(e.x, y, rad)) e.y = y;
}
function mazeBreak(b, amount = 1, from = r, angle) {
  if (!b?.breakable || b.hp <= 0) return;
  b.hp -= amount;
  b.hitAt = r.time;
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  const broken = b.hp <= 0, life = broken ? 0.44 : 0.21;
  r.fx.push({
    wood: true, broken, life, max: life,
    x: broken ? x : clamp(from.x, b.x, b.x + b.w),
    y: broken ? y : clamp(from.y, b.y, b.y + b.h),
    w: b.w, h: b.h, angle: angle ?? Math.atan2(y - from.y, x - from.x),
  });
  SFX.wood(broken);
  if (broken) {
    r.blocks.splice(r.blocks.indexOf(b), 1);
    if (held.aim?.box === b) {
      if (held.aim.down) held.aim.box = null;
      else delete held.aim;
    }
    if (held.hoverBox === b) delete held.hoverBox;
    mazePulse(x, y, '#ffce86', 38);
    if (mazeRand() < 0.16) {
      const drop = { x, y, kind: mazePick(['coin', 'coin', 'heart']) };
      if (r.stage === 'clear') {
        mazePickup(drop);
        if (drop.kind === 'coin') mazePop('金币 +2', x, y, '#ffdf8c');
      } else r.drops.push(drop);
    }
  }
}
function mazeStart(seed) {
  closeAll();
  seed = seed || Math.floor(Math.random() * 4294967295) + 1;
  const max = hero.hp + meta.up.hp * 2;
  r = {
    maze: true,
    seed,
    rng: seed,
    cycle: 0,
    legacyOffset: 0,
    patch: 0,
    sector: 1,
    level: 1,
    diff: meta.diff,
    time: 0,
    kills: 0,
    bosses: 0,
    clears: 0,
    clean: 0,
    hp: max,
    max,
    shield: 0,
    keys: 1,
    coins: 10,
    bombs: 1,
    rad: 10,
    dir: 1,
    moveSpeed: 162,
    items: [],
    reserve: [],
    slots: 8,
    haste: meta.up.atk * 0.008,
    crit: 0,
    cool: 0,
    power: 1,
    cd: 0,
    roll: 0,
    stance: 0,
    auto: true,
    autoFire: true,
    autoCast: true,
    revive: 0,
    rerolls: 2,
    medals: 0,
    roundMedals: 0,
    pet: -1,
    crew: mazeNewCrew(),
    forge: mazeNewForge(),
    special: -1,
    xp: 0,
    need: 4,
    queue: [],
    choices: null,
    trials: 0,
    damaged: 0,
    perfect: 0,
    loot: 0,
  };
  meta.char = hero.id;
  meta.mode = 'rift';
  save();
  mazeScreen();
  mazeMapGen();
  mazeOffer('起始芯片');
  mazeSave();
}
function mazeScreen() {
  speed = 1;
  $('home').hidden = true;
  $('arena').hidden = false;
  $('hud').hidden = true;
  $('rift').hidden = false;
  $('arena').classList.add('inRift');
  resize();
}
function mazeEnter(id) {
  const last = r.room,
    room = r.rooms[id];
  const from = last && mazeDirs.find((d) => mazeNext(room, d) === last);
  const first = !room.visited;
  if (first && room.kind === 'vault') r.keys--;
  if (first && room.kind === 'secret') r.bombs--;
  r.room = room;
  room.visited = true;
  r.report = '';
  r.newChip = false;
  Object.assign(r, {
    x: from ? clamp(from[3], 44, 596) : 320,
    y: from ? clamp(from[4], 44, 356) : 356,
    n: (r.sector - 1) * 10 + 1,
    elapsed: 0,
    wave: 0,
    nextWave: 0,
    rollTime: 0,
    motion: null,
    inv: 0.85,
    freeze: 0,
    pose: 0,
    hit: 0,
    pact: 0,
    mission: null,
    cannon: 0,
    echo: 0,
    assist: 1.5,
    walk: false,
    manual: 0,
    doorWait: 0.55,
    barrier: 0,
    en: [],
    shots: [],
    missiles: [],
    haz: [],
    drops: [],
    fx: [],
    target: null,
    gun: {},
    pilot: {},
    startDamage: r.damaged,
    stage: room.ring?.live || (!room.clear && mazeFights.includes(room.kind)) ? 'fight' : 'clear',
  });
  r.blocks = first ? mazeBlocks() : room.blocks || [];
  room.blocks = r.blocks;
  held = {};
  mazeResetStick();
  $('scenery').style.backgroundPosition = pos(order[(r.sector - 1) % 6]);
  if (room.ring?.live) {
    r.waves = 1;
    r.nextRift = 5;
    mazeRingSpawn();
  } else if (r.stage === 'fight') {
    r.waves =
      room.kind === 'trial' ||
      room.kind === 'swarm' ||
      (room.kind === 'fight' && mazeAct() >= 2 && room.depth >= 6)
        ? 2
        : 1;
    r.nextRift = 5;
    mazeSpawn();
    mazeStartMission();
    mazePatchStart();
  } else room.clear = true;
  mazeDoors();
  mazeObjects();
  mazeRefresh();
  draw();
  if (first) {
    if (room.kind === 'boss') {
      const boss = mazeBosses[r.sector - 1];
      if (!meta.skipScenes && r.sector <= 6) cinema('boss', () => mazeBossIntro(), boss.id);
      else mazeBossIntro();
    } else if (!mazeFights.includes(room.kind) && room.kind !== 'entry') mazeInteract();
  }
  mazeSave();
}
function mazeObjects() {
  r.drops = r.drops.filter((d) => !d.label);
  if (r.stage !== 'clear') return;
  const o = r.room;
  if (o.kind === 'boss')
    r.drops.push({ x: 320, y: 200, kind: 'portal', label: r.sector === mazeZones.length ? '结束本轮' : '前往下一区' });
  else if (o.kind === 'ring' && !o.used)
    r.drops.push({ x: 320, y: 200, kind: 'cup', label: o.ring?.wins ? '领取奖金或再战' : '挑战擂台' });
  else if (['shop', 'event', 'heal'].includes(o.kind) && !o.used)
    r.drops.push({ x: 320, y: 200, kind: 'altar', label: mazeKinds[o.kind][0] });
  else if (o.kind === 'vault' && !o.used)
    r.drops.push({ x: 320, y: 200, kind: 'chest', label: '取出芯片' });
}
function mazeTravel(id, planned = false) {
  const o = r.rooms[id];
  if (r.queue.length || r.choices || r.stage !== 'clear' || !mazeReach(o) || o === r.room || mazeLock(o))
    return;
  if (!planned) r.route = [];
  closeAll();
  SFX.jump();
  mazeEnter(id);
}
function mazeAdvance() {
  if (r.room.kind !== 'boss' || !r.room.clear || r.queue.length) return;
  if (r.sector === mazeZones.length) {
    mazeVictory();
    return;
  }
  mazeProceed();
}
function mazeProceed() {
  closeAll();
  r.patch = 0;
  r.patchPending = false;
  if (++r.sector > mazeZones.length) {
    r.sector = 1;
    r.cycle++;
    r.roundMedals = 0;
    r.crew.crowns = 0;
  }
  r.power *= r.cycle ? 1.23 : 1.13;
  const slots = Math.max(r.slots, 8 + mazeAct() * 2);
  r.expanded = slots - r.slots;
  r.slots = slots;
  while (r.reserve.length && r.items.length < slots) r.items.push(r.reserve.shift());
  r.cd = r.roll = 0;
  r.rerolls++;
  r.patchPending = !!mazePatchOffers[r.sector];
  mazeMapGen();
  mazeBrief();
}

function mazePulse(x, y, c, rad) {
  r.fx.push({ x, y, c, rad, max: 0.34, life: 0.34 });
}
function mazeLine(x, y, x2, y2, c, width) {
  r.fx.push({ x, y, x2, y2, c, width, max: 0.19, life: 0.19 });
}
function mazePop(text, x, y, c) {
  r.fx.push({ text, x, y, c, max: 0.83, life: 0.83 });
}
function mazeHeal(amount) {
  if (r.room?.ring?.live) return;
  const add = Math.min(r.max - r.hp, Math.round(amount));
  if (add <= 0 || r.hp <= 0) return;
  r.hp += add;
  mazePop('+' + add, r.x, r.y - 25, '#8bffbd');
}
function mazeHit(e, amount, col) {
  if (e.dead) return 0;
  const dmg = Math.min(e.hp, amount * mazePatchMultiplier() * [1, 1.22, 0.85][r.stance] * (r.risk > 0 ? 1.16 : 1));
  e.hp -= dmg;
  e.flash = 0.09;
  if (!(e.quiet > r.time)) {
    mazePop(Math.ceil(dmg), e.x + rand(-9, 9), e.y - e.rad - 8, col || '#f4feff');
    e.quiet = r.time + 0.094;
  }
  if (e.hp <= 0) {
    e.dead = true;
    trackDefeat(e);
    if (!r.room.ring?.live) {
      r.kills++;
      meta.seen[e.id] = (meta.seen[e.id] || 0) + 1;
      if (!e.boss && !e.shard && e.id < mazeCrownBase) (r.gun.caught ??= []).push(e.id);
    }
    mazeCrewCharge(4);
    mazePulse(e.x, e.y, e.c || col, 34);
    if (!r.room.ring?.live && !e.shard && mazeRand() < 0.34)
      r.drops.push({ x: e.x, y: e.y, kind: mazeRand() < 0.12 ? 'heart' : 'coin' });
    SFX.kill(r.kills % 12);
    mazeFoeDown(e);
    mazeOnKill(e);
  }
  return dmg;
}
function mazeHurt(amount) {
  if (r.rollTime > 0) {
    if (!r.perfectNow) {
      r.perfectNow = true;
      mazeCrewCharge(13);
      r.perfect++;
      if (r.manual > 0 || !r.auto) {
        r.cd = Math.max(0, r.cd - 1.6);
        mazePop('精准闪避', r.x, r.y - 23, '#81ffff');
      }
    }
    return false;
  }
  if (r.inv > 0 || r.hp <= 0) return false;
  r.inv = 0.72;
  if (r.barrier > 0) {
    r.barrier = 0;
    mazePop('护盾吸收', r.x, r.y - 24, '#ffd693');
    SFX.shield();
    if (mazeTalent(3, 1)) {
      mazePulse(r.x, r.y, hero.c, 250);
      for (const e of [...r.en]) mazeImpact(e, 1.2 + 0.4 * mazeRank(), hero.c, false, true);
    }
    return false;
  }
  if (r.gun.repairShield || r.shield > 0) {
    if (r.gun.repairShield) r.gun.repairShield = false;
    else r.shield--;
    mazePop('格挡', r.x, r.y - 24, '#7aefff');
    SFX.shield();
    return false;
  }
  if (r.room.ring?.live) {
    const ring = r.room.ring;
    ring.lives = Math.max(0, ring.lives - 1);
    r.hit = 0.22;
    mazePop('擂台 ♥ ' + ring.lives, r.x, r.y - 22, '#ff858e');
    SFX.hurt();
    if (ring.lives) mazeOnHurt();
    return true;
  }
  const n = Math.max(
    1,
    Math.round(
      amount * [1, 1.2, 0.82][r.stance] * (1 + Math.min(1.8, r.cycle * 0.24)) * (r.risk > 0 ? 1.3 : 1),
    ),
  );
  r.hp -= n;
  r.hit = 0.22;
  r.damaged += n;
  mazePop('−' + n, r.x, r.y - 18, '#ff7198');
  SFX.hurt();
  if (r.hp <= 0 && r.revive) {
    r.revive--;
    r.hp = Math.ceil(r.max * 0.4);
    r.inv = 2;
    mazePop('重连成功', r.x, r.y - 32, '#8bffbd');
  }
  if (r.hp > 0) mazeOnHurt();
  return true;
}
function mazeDash(x, y) {
  if (r.roll > 0 || r.rollTime > 0 || !Number.isFinite(x + y)) return;
  const len = Math.hypot(x, y) || 1;
  r.dashX = x / len;
  r.dashY = y / len;
  r.roll = r.forge.type === 3 ? 1.25 : 1.65;
  r.rollTime = 0.24;
  r.perfectNow = false;
  mazePulse(r.x, r.y, hero.c, 40);
  mazeOnDash();
  if (r.patch === 3 && !r.room.ring?.live && r.stage === 'fight') {
    r.roll *= 0.5;
    r.gun.decoy = {x: r.x, y: r.y, delay: 0, left: 3, life: 1.4};
  }
  SFX.jump();
}
function mazeDischarge() {
  if (!r.bombs) return toast('脉冲已用完');
  if (r.stage !== 'fight') return toast('脉冲能在战斗中清弹，也能开启密室');
  r.bombs--;
  r.missiles = [];
  r.inv = Math.max(r.inv, 0.9);
  for (const b of [...r.blocks]) mazeBreak(b, 3);
  mazePulse(r.x, r.y, '#93fffe', 370);
  for (const e of [...r.en]) mazeHit(e, mazeStats().atk * 5, '#96fffd');
  SFX.beam();
  mazeSave();
}
function mazePickup(d) {
  if (d.kind === 'heart') mazeHeal(9);
  else if (d.kind === 'coin') r.coins += 2;
  else if (d.kind === 'shield') r.shield = Math.min(2, r.shield + 1);
  else if (d.kind === 'key') r.keys++;
  else if (d.kind === 'bomb') r.bombs++;
  SFX.coin();
}
function mazeResolve() {
  const o = r.room,
    k = o.kind;
  if (o.ring?.live) return mazeRingFinish(true);
  const recruits = mazeRecruit();
  r.stage = 'clear';
  o.clear = true;
  r.clears++;
  r.zoneClears++;
  r.freeze = 0;
  r.doorWait = 0.62;
  r.rollTime = 0;
  r.roll = 0;
  r.manual = 0;
  r.barrier = 0;
  r.gun = {};
  r.shots = [];
  r.haz = [];
  r.missiles = [];
  r.target = null;
  for (const d of r.drops) mazePickup(d);
  r.drops = [];
  const perfect = r.damaged === r.startDamage;
  if (perfect) r.clean++;
  if (r.risk) r.risk--;
  const coins =
    (k === 'boss' ? 16 : k === 'trial' || k === 'elite' ? 12 : 5) +
    (perfect ? 3 : 0) +
    Math.floor(meta.up.drop / 3);
  r.coins += coins;
  r.report = (perfect ? '无伤 · ' : '') + '金币 +' + coins;
  if (o.op != null) r.report = mazeMissions[o.op][5] + (o.won ? '已解除' : '仍在运转') + ' · 金币 +' + coins;
  if (o.won && r.hp < r.max) {
    const before = r.hp;
    mazeHeal(5);
    r.report += ' · 修复 ' + (r.hp - before);
  }
  if (k === 'elite') {
    r.seal = true;
    r.report = '通行印到手 · H 找补给';
    if (r.bombs < 5) r.bombs++;
    mazeHeal(14);
  }
  if (k === 'boss') {
    const recovery = r.pact ? 0.32 : 0.32 - 0.04 * mazeAct();
    if (r.pact) {
      r.medals++;
      r.roundMedals++;
      r.coins += 28;
      r.rerolls++;
      r.report = '悬赏完成 · 徽章 +1 · 重抽 +1';
      r.pact = 0;
    }
    r.bosses++;
    mazeHeal(r.max * recovery);
    r.shield = Math.max(1, r.shield);
    meta.riftBest = Math.max(meta.riftBest || 0, r.bosses);
    const records = (meta.riftBosses ??= {});
    records[r.sector] = Math.max(records[r.sector] ?? -1, r.diff);
    r.queue.push('首领芯片');
  }
  if (k === 'trial' || k === 'secret') {
    if (k === 'trial') r.trials++;
    if (r.items.length === r.slots) {
      r.forge.crates++;
      r.report = '芯片箱 +1 · 按 I 开箱';
    } else r.queue.push(k === 'trial' ? '试炼奖励' : '密室芯片');
  }
  r.xp += k === 'elite' || k === 'trial' || k === 'boss' ? 2 : 1;
  if (r.xp >= r.need) {
    r.xp -= r.need;
    r.level++;
    r.need = Math.min(8, 4 + Math.floor(r.level / 7));
    if (r.level % 2 === 0 || r.hp < 0.4 * r.max) r.queue.push('升级');
    else {
      r.power *= 1.02;
      r.max += 3;
      mazeHeal(3);
      mazePop('Lv.' + r.level + ' · 攻击 +2%　生命 +3', 320, 162, '#a3f9ce');
    }
  }
  if (mazeRand() < 0.11 && r.bombs < 5) r.bombs++;
  if (mazeRand() < 0.06 && r.keys < 5) r.keys++;
  if (recruits && !r.crew.intro) {
    r.crew.intro = true;
    r.queue.push('怪物入队');
  }
  if (k === 'elite' && !r.forge.intro) {
    r.forge.intro = true;
    r.queue.push('核心改造');
  }
  r.loot = 0.48;
  if (r.route.length) {
    if (!r.auto || (r.hp <= r.max * 0.35 && mazeFights.includes(r.rooms[r.route[0]].kind))) {
      r.route = [];
      r.report = '赶路已停 · 请先补给';
    } else r.travelTime = 2;
  }
  mazeDoors();
  mazeObjects();
  mazeRefresh();
  mazeSave();
  save();
}
function mazeStep(dt) {
  r.time += dt;
  r.elapsed += dt;
  for (const k of [
    'pose',
    'hit',
    'inv',
    'rollTime',
    'freeze',
    'manual',
    'roll',
    'doorWait',
    'assist',
    'barrier',
  ])
    r[k] = Math.max(0, r[k] - dt);
  r.fx = r.fx.filter((o) => (o.life -= dt) > 0);
  if (r.stage === 'clear' && r.queue.length) {
    trackFooting(dt, 0, 0);
    if ((r.loot -= dt) <= 0) mazeQueue();
    return;
  }
  const v = mazeVector();
  const active = !!(v.x || v.y);
  if (active) r.manual = 1.35;
  let { x, y } = v;
  const fighting = r.stage === 'fight';
  if (fighting && r.auto && !r.manual && (r.en.length || r.haz.length || r.missiles.length))
    ({ x, y } = mazePilot(dt));
  if (r.rollTime > 0) {
    x = r.dashX;
    y = r.dashY;
  }
  const amount = (r.rollTime > 0 ? 400 : r.moveSpeed) * dt;
  r.walk = !!(x || y);
  if (x) r.dir = Math.sign(x);
  const oldX = r.x, oldY = r.y;
  if (r.walk) mazeMove(r, x * amount, y * amount);
  trackFooting(dt, r.x - oldX, r.y - oldY);
  if (!fighting) {
    // Keep the player's volleys alive after combat, without restarting pets,
    // combat timers, waves, or room rewards.
    if (held.aim || held.KeyL || held.fireQueued || r.shots.length || r.gun.attack > 0)
      mazeMainFire(dt, false);
    if (r.route.length) {
      if (active) {
        r.route = [];
        mazeRefresh();
        mazeSave();
      } else if ((r.travelTime -= dt / speed) <= 0) {
        const id = r.route.shift();
        return mazeTravel(id, true);
      }
    }
    if (active && !r.doorWait) {
      const door = r.doors.find((d) => mazeDistance(r, d) < 25 && (d.x - r.x) * x + (d.y - r.y) * y > 0);
      if (door) {
        if (!door.locked) return mazeTravel(door.id);
        toast(mazeLock(r.rooms[door.id]));
        r.doorWait = 1;
      }
    }
    return;
  }
  r.cd = Math.max(0, r.cd - dt);
  for (const e of r.en) {
    e.flash = Math.max(0, e.flash - dt);
    e.slow = Math.max(0, e.slow - dt);
  }
  if (r.autoCast && r.cd <= 0 && r.elapsed > 0.25) mazeCast();
  if (r.pet >= 0 && !r.assist && r.en.length) {
    const e = mazeAim();
    if (e) {
      mazeLine(r.x, r.y - 15, e.x, e.y, heroes[r.pet].c, 4);
      mazePartnerHit(e);
      r.assist = 4.2;
    }
  }
  mazeCrewStep(dt);
  mazeDeliverPie(dt);
  mazeFire(dt);
  if (mazeAct() === 4) mazeArchiveField(dt);
  else if (mazeAct() > 0 && r.en.length && !r.freeze && (r.nextRift -= dt) <= 0) {
    r.nextRift = [0, 8, 6, 5][mazeAct()];
    const field = { x: r.x, y: r.y, rad: 34, c: '#ff5f94', dmg: 12 + 3 * r.diff, time: 0.95, max: 0.95 };
    if (mazeAct() === 3) {
      r.haz.push(
        { ...field, x: 0, x2: 640, y2: r.y, rad: 13 },
        { ...field, y: 0, y2: 400, x2: r.x, rad: 13 },
      );
    } else r.haz.push(field);
  }
  if (
    (r.pact === 2 || r.pact === 4) &&
    r.en.some((e) => e.boss && !e.dead) &&
    !r.freeze &&
    (r.markDelay -= dt) <= 0
  ) {
    r.markDelay = 4;
    const m = { x: r.x, y: r.y, rad: 42, c: '#ff9656', time: 0.87, max: 0.87, dmg: 14 + 3 * r.diff };
    if (r.pact === 2) {
      r.haz.push(m);
      r.echo = 2;
      r.echoTime = 0.35;
    } else
      for (const sign of [-1, 1])
        r.haz.push({
          ...m,
          x: r.x - 640,
          y: r.y - 400 * sign,
          x2: r.x + 640,
          y2: r.y + 400 * sign,
          rad: 15,
          max: 1.1,
          time: 1.1,
        });
  }
  if (r.pact === 2 && r.echo > 0 && (r.echoTime -= dt) <= 0) {
    r.echo--;
    r.echoTime = 0.35;
    r.haz.push({ x: r.x, y: r.y, rad: 42, c: '#ff9656', time: 0.87, max: 0.87, dmg: 14 + 3 * r.diff });
  }
  if (r.room.ring?.live) mazeRingStep(dt);
  if (r.cannon) mazeCannonStep(dt);
  mazeFoes(dt);
  if (r.mission) mazeMissionStep(dt);
  if (r.room.ring?.live && !r.room.ring.lives) return mazeRingFinish(false);
  if (r.hp <= 0) return mazeEnd(false);
  r.en = r.en.filter((e) => !e.dead);
  if (r.target?.dead) r.target = null;
  if (held.aim?.enemy?.dead && !held.aim.down) delete held.aim;
  r.drops = r.drops.filter((d) => {
    if (mazeDistance(r, d) > 31) return true;
    mazePickup(d);
    return false;
  });
  if (!r.en.length && !r.haz.length) {
    if (r.wave + 1 < r.waves) {
      if (!r.nextWave) {
        r.nextWave = 1.05;
        mazePop('下一波！', 320, 140, '#ffba66');
      }
      if ((r.nextWave -= dt) <= 0) {
        r.wave++;
        r.nextWave = 0;
        mazeSpawn(r.room.kind, r.wave);
      }
    } else mazeResolve();
  }
}
function mazeSave() {
  if (!r?.maze || r.ended) return false;
  try {
    const data = { ...r, fx: [], target: r.en.indexOf(r.target), room: r.room.id, blocks: undefined };
    localStorage.setItem(mazeKey, JSON.stringify({ run: data, h: hero.i }));
    return true;
  } catch {
    return false;
  }
}
function mazeRestore() {
  const s = read(mazeKey, null);
  if (!s) return;
  closeAll();
  hero = heroes[s.h];
  r = s.run;
  r.legacyOffset ??= r.cycle * (mazeZones.length - 12);
  r.patch ??= 0;
  r.autoFire ??= true;
  r.route ??= [];
  r.target = r.en[r.target] || null;
  r.room = r.rooms[r.room];
  r.crew ??= mazeNewCrew();
  r.forge ??= mazeNewForge();
  mazePlaceRing();
  r.blocks = r.room.blocks;
  if (r.room.kind === 'boss' && r.stage === 'clear') mazeObjects();
  mazeScreen();
  mazeResetStick();
  $('scenery').style.backgroundPosition = pos(order[(r.sector - 1) % 6]);
  mazeDoors();
  mazeRefresh();
  draw();
  if (r.choices) mazeOfferUI();
  else if (r.queue.length) mazeQueue();
  else if (r.room.kind === 'entry' && (r.patchPending || (r.special < 0 && r.sector === 4))) mazeBrief();
  else if (r.room.kind === 'boss' && r.stage === 'fight' && !r.pact && !r.elapsed) mazeBossIntro();
  else mazePause();
}
window.addEventListener('pagehide', () => {
  if (r?.maze) mazeSave();
});
