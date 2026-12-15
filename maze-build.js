// The maze's chips are unique per run. Everything in r.gun is room-local and
// serializable. Projectiles use numeric victim IDs to avoid cyclic save data.
const mazeItems = {};
function mazeChipSet(tag, c, chips) {
  for (const [id, icon, name, desc] of chips) mazeItems[id] = { id, icon, name, desc, c, tag };
}
mazeChipSet('弹道', '#77e6ff', [
  ['fan', '⋀', '分光棱镜', '普攻向两侧各加射一颗 28% 伤害的散弹。'],
  ['twin', 'Ⅱ', '双缝实验', '主弹变成两颗平行弹，各造成 57% 伤害。'],
  ['fork', 'Ψ', '递归碎片', '主弹命中后，向另外两个目标各射出一枚 45% 碎片。'],
  ['pierce', '➤', '穿页针', '普攻贯穿所有敌人，对掩体伤害翻倍。'],
  ['mirror', '◇', '回音壁', '普攻可反弹两次，每次反弹增伤 25%。'],
  ['seek', '◎', '导航星', '普攻在飞行中持续转向附近的敌人。'],
  ['recall', '↶', '回车键', '普攻飞行半秒或撞墙后折返，返程造成 65% 伤害。'],
  ['giant', '●', '红巨星', '普攻半径加倍，威力提高 24%，弹速降低 18%。'],
]);
mazeChipSet('反应', '#ffb379', [
  ['ember', '♨', '燎原码', '主弹点燃敌人 2 秒，每秒灼烧 45% 攻击伤害。'],
  ['ice', '❄', '液氮罐', '每第 3 轮主弹命中后，目标减速 1.2 秒。'],
  ['volt', 'ϟ', '串联电容', '主弹每 3 轮释放连锁闪电，跳向另外两名敌人，各造成 90% 攻击伤害。'],
  ['blast', '✹', '延时爆破', '主弹每 5 轮引爆一次，造成 90% 攻击伤害并破坏掩体。'],
  ['shatter', '✧', '星屑残骸', '击杀后向六个方向迸射 70% 伤害的星屑。'],
  ['nova', '✸', '坏扇区', '击杀时爆炸，造成 170% 攻击伤害并破坏附近掩体。'],
  ['ring', '⊙', '光盘机', '每 6 次普攻，向四周齐射十枚 65% 伤害的星屑。'],
  ['lance', '↗', '虹膜扫描', '每 7 次普攻，追加一道贯穿全场的 125% 伤害光束。'],
]);
mazeChipSet('精准', '#ff95c9', [
  ['streak', '≡', '长上下文', '连续命中同一目标，每轮主弹增伤 2%，上限 18%。'],
  ['finish', '∅', '删除线', '对生命不足 35% 的敌人，全部伤害提高 36%。'],
  ['crit', '✦', '幸运像素', '暴击率增加 12 个百分点。'],
  ['keen', '✷', '一针见血', '暴击伤害从 200% 提高至 270%。'],
  ['near', '⊕', '近场通信', '对 115 距离内的敌人，全部伤害提高 30%。'],
  ['far', '⟐', '长焦镜头', '对 255 距离外的敌人，全部伤害提高 25%。'],
  ['hunt', '♛', '专打榜一', '对精英和首领的全部伤害提高 17%。'],
  ['rage', '♥', '红温显卡', '自身生命不足 40% 时，全部伤害提高 35%。'],
]);
mazeChipSet('机动', '#85f4bf', [
  ['drone', '◈', '小小代理', '跟随的无人机每 1.4 秒额外发射一颗 65% 伤害的追踪弹。'],
  ['orbit', '✥', '巡天卫星', '环绕星刃触碰敌人时每 0.45 秒造成 110% 攻击伤害。'],
  ['guard', '⬡', '防火墙', '环绕盾牌拦截敌方飞弹，每次抵挡后冷却 1.5 秒。'],
  ['mine', '※', '原地打包', '闪避时留下一枚炸弹，0.8 秒后爆炸，造成 220% 攻击伤害。'],
  ['decoy', '◫', '影子进程', '闪避时留下分身，在原地射出 3 颗 50% 伤害的追踪弹。'],
  ['trail', '≋', '擦除工具', '闪避途中抹去贴身飞弹，对穿过的敌人造成 140% 攻击伤害。'],
  ['revenge', '⚡', '异常处理', '失去生命时震退附近弹幕，反击全场，造成 160% 攻击伤害。'],
  ['cold', '❖', '冷启动', '每个房间的前 3 秒，普攻速度提高 36%。'],
]);
mazeChipSet('演算', '#c0a8ff', [
  ['power', '▲', '多算一步', '攻击力提高 12%。'],
  ['haste', '»', '并行计算', '普攻速度提高 16%。'],
  ['cool', '◷', '缓存命中', '技能冷却缩短 18%。'],
  ['skill', '✪', '深度研究', '角色技能伤害提高 36%。'],
  ['surge', '⌁', '超线程', '施放技能后 2 秒，普攻速度提高 48%。'],
  ['clean', '☼', '清空缓存', '施放技能时消除全场敌方飞弹。'],
  ['heal', '✚', '热更新', '施放技能时恢复 3 点生命。'],
  ['harvest', '♻', '算力回收', '每次击杀使技能剩余冷却缩短 0.65 秒。'],
]);
const mazeSynergies = [
  ['fan', 'seek', '众星归位', '两侧散弹迅速回转，向主目标合拢。'],
  ['twin', 'fork', '并行递归', '场上只有一个目标时，每颗主弹补一次 25% 伤害。'],
  ['pierce', 'recall', '错题回放', '折返弹可再次命中去程贯穿的敌人。'],
  ['mirror', 'giant', '陨石弹珠', '巨弹每次反弹引爆落点，造成 90% 攻击伤害。'],
  ['ember', 'ice', '冷热交替', '主弹使燃烧中的敌人减速时，额外造成一次 60% 范围伤害。'],
  ['volt', 'lance', '雷达阵列', '光束命中时再跳跃两道闪电。'],
  ['blast', 'nova', '连锁坍缩', '延时爆破和坏扇区的爆炸半径增加 60%。'],
  ['shatter', 'ring', '星群迁徙', '所有星屑自动追踪敌人。'],
  ['streak', 'hunt', '首领特写', '对精英和首领，长上下文直接满层。'],
  ['crit', 'keen', '碎屏暴击', '暴击的主弹溅射至周围目标，造成 70% 攻击伤害。'],
  ['near', 'far', '全景镜头', '两种镜头未覆盖的中间距离也能增伤 25%。'],
  ['rage', 'finish', '绝处逢生', '自身生命不足 40% 时，每次击杀回复 3 点生命。'],
  ['drone', 'orbit', '双星系统', '额外召出一枚反向位置的环绕星刃。'],
  ['guard', 'clean', '回收站', '一次施法清除至少 4 枚敌弹时，获得只在本房生效的一次护盾。每战最多触发一次。'],
  ['mine', 'decoy', '延迟提交', '分身消失时原地再引爆一枚炸弹。'],
  ['trail', 'revenge', '借力反击', '擦除工具每次抹去飞弹，向最近的敌人弹射一颗追踪弹。'],
  ['power', 'haste', '超频脉冲', '每 10 轮普攻，主弹伤害翻倍。'],
  ['cool', 'harvest', '不停机', '主弹命中精英或首领时，每轮缩短技能冷却 0.1 秒。'],
  ['skill', 'surge', '热机', '技能触发的攻速增益延长至 3 秒。'],
  ['cold', 'heal', '开机自检', '战斗首个 3 秒内施法，额外恢复 3 点生命。'],
].map(([a, b, name, desc]) => ({ name, desc, needs: [a, b] }));

const mazeChip = (id) => !!r?.maze && r.items.includes(id);
// Choose a branch at the first act boundary. Later acts upgrade the same
// branch. The fourth upgrade remains active in subsequent cycles.
const mazeSpecials = [
  [
    ['冰晶风暴', (t) => '霜语回响额外追击 ' + (1 + t) + ' 枚冰晶。'],
    ['永冻层', (t) => '冻结时间延长 ' + (0.25 + 0.15 * t).toFixed(2) + ' 秒，冻结期间的主弹额外增伤 15%。'],
  ],
  [
    ['鲸群迁徙', (t) => '连击从 7 次增至 ' + (7 + t) + ' 次，后续伤害继续递增。'],
    ['落鲸', (t) => '连击结束时引爆目标附近的区域，造成 ' + (180 + 60 * t) + '% 攻击伤害。'],
  ],
  [
    [
      '九命残像',
      (t) => '闪避时额外召唤 ' + (0.8 + 0.3 * t).toFixed(1) + ' 秒镜像，已有镜像时延长持续时间。',
    ],
    ['双星合奏', (t) => '镜像每射击 3 次，额外向全场敌人发射 ' + (36 + 12 * t) + '% 伤害的追踪弹。'],
  ],
  [
    ['延时审阅', (t) => '临时护盾延长至 ' + (2.7 + 0.4 * t).toFixed(1) + ' 秒。'],
    ['驳回申请', (t) => '临时护盾破碎时，向所有敌人反击 ' + (120 + 40 * t) + '% 攻击伤害。'],
  ],
  [
    ['蝶群', (t) => '召唤第三只灵蝶，单发造成 ' + (25 + 10 * t) + '% 攻击伤害。'],
    [
      '风墙',
      (t) => '召出灵蝶时清除附近飞弹。灵蝶每轮射击时，在身边 ' + (48 + 12 * t) + ' 范围内再抵消一枚飞弹。',
    ],
  ],
  [
    ['月食', (t) => '月光横扫斩杀生命不足 ' + (30 + 8 * t) + '% 的普通敌人。'],
    ['单页精读', (t) => '月光横扫对精英和首领追加 ' + (180 + 80 * t) + '% 攻击伤害。'],
  ],
  [
    ['事件视界', (t) => '连击半径增加 ' + 12 * t + '，第四击额外造成 ' + 65 * t + '% 攻击伤害。'],
    ['全员静音', (t) => '施法重置闪避，每击消除周身 ' + (40 + 12 * t) + ' 范围内的敌弹。'],
  ],
  [
    ['长明灯芯', (t) => '追问小灯延长至 ' + (4 + 0.7 * t).toFixed(1) + ' 秒。'],
    ['折射棱镜', (t) => '每次追击还会照亮最近的另一名敌人，造成 ' + (35 + 15 * t) + '% 攻击伤害。'],
  ],
];
const mazeRank = () => (r.cycle ? 4 : mazeAct());
const mazeTalent = (heroId, which) => hero.i === heroId && r.special === which;
const mazeSpecialText = () => {
  const skill = mazeSpecials[hero.i][r.special];
  return skill
    ? '<b class="gold">' +
        skill[0] +
        ' ' +
        ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][mazeRank()] +
        '</b>　' +
        skill[1](mazeRank())
    : '';
};
const mazeDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function mazeStats() {
  const run = r?.maze ? r : null;
  const surge = run?.gun?.surge > 0 ? 0.48 : 0;
  const start = mazeChip('cold') && r.elapsed < 3 ? 0.36 : 0;
  return {
    atk: battleAttack(hero.atk * (run?.power ?? 1) * (mazeChip('power') ? 1.12 : 1)),
    spd: hero.spd * 1.42 * (1 + (run?.haste || 0) + 0.16 * mazeChip('haste') + start + surge),
    crit: Math.min(1, hero.crit / 100 + (run?.crit || 0) + 0.12 * mazeChip('crit')),
    cd: hero.cd * Math.max(0.45, 1 - (run?.cool || 0) - 0.18 * mazeChip('cool')),
  };
}

function mazeAim(from = r, skip = [], visibleFirst = false) {
  let best,
    score = Infinity;
  const forced = mazeMissionAim();
  if (forced && !skip.includes(forced.uidShot)) return forced;
  for (const e of r.en) {
    if (e.dead || e.hp <= 0 || skip.includes(e.uidShot)) continue;
    // The player's marked enemy wins ties within the visible group. If all
    // targets are behind cover, shots tunnel through a breakable wall.
    const weight =
      mazeDist(from, e) - (e === r.target ? 800 : 0) + (visibleFirst && !mazeSight(from, e) ? 1600 : 0);
    if (weight < score) {
      score = weight;
      best = e;
    }
  }
  return best;
}

function mazeImpact(e, mult, c, main = false, skill = false) {
  if (e.dead || e.hp <= 0) return 0;
  const s = mazeStats();
  const d = mazeDist(e, r);
  const critical = Math.random() < s.crit;
  if (main && r.freeze && mazeTalent(0, 1)) mult *= 1.15;
  if (skill && mazeChip('skill')) mult *= 1.36;
  if (critical) mult *= mazeChip('keen') ? 2.7 : 2;
  if (mazeChip('finish') && e.hp < 0.35 * e.max) mult *= 1.36;
  if (mazeChip('rage') && r.hp < r.max * 0.4) mult *= 1.35;
  if (mazeChip('hunt') && (e.boss || e.elite)) mult *= 1.17;
  if (mazeChip('near') && d < 115) mult *= 1.3;
  else if (mazeChip('far') && (d > 255 || mazeChip('near'))) mult *= 1.25;
  const dealt = mazeHit(e, s.atk * mult, critical ? '#ffeb7e' : c);
  if (dealt && main && !e.dead) SFX.impact(critical);
  if (dealt && critical && main && mazeChip('crit') && mazeChip('keen')) {
    mazeBurst(e, 58, 0.7, '#ffdd83', e);
  }
  return dealt;
}

function mazeBurst(pos, radius, mult, c, skip) {
  mazePulse(pos.x, pos.y, c, radius);
  for (const e of [...r.en]) {
    if (e !== skip && mazeDist(e, pos) <= radius + e.rad) mazeImpact(e, mult, c);
  }
  for (const b of [...r.blocks]) {
    const x = clamp(pos.x, b.x, b.x + b.w),
      y = clamp(pos.y, b.y, b.y + b.h);
    if (Math.hypot(pos.x - x, pos.y - y) <= radius) mazeBreak(b, 1, pos);
  }
}

function mazeArc(e) {
  const seen = [e];
  for (let i = 0; i < 2; i++) {
    let next,
      distance = 210;
    for (const t of r.en) {
      if (t.dead || seen.includes(t)) continue;
      const dist = mazeDist(t, e);
      if (dist < distance) {
        next = t;
        distance = dist;
      }
    }
    if (!next) break;
    mazeLine(e.x, e.y, next.x, next.y, '#87edff', 3);
    mazeImpact(next, 0.9, '#87edff');
    seen.push(next);
    e = next;
  }
}

function mazeSnipe(angle) {
  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  const len = Math.min(
    dx > 0 ? (640 - r.x) / dx : dx < 0 ? -r.x / dx : Infinity,
    dy > 0 ? (400 - r.y) / dy : dy < 0 ? -r.y / dy : Infinity,
  );
  mazeLine(r.x, r.y, r.x + dx * len, r.y + dy * len, '#71faff', 7);
  for (const e of [...r.en]) {
    const x = e.x - r.x,
      y = e.y - r.y;
    if (e.dead || x * dx + y * dy < 0 || Math.abs(x * dy - y * dx) > e.rad + 5) continue;
    mazeImpact(e, 1.25, '#71faff');
    if (mazeChip('volt')) mazeArc(e);
  }
}

const mazeAngle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
function mazeShoot(from, angle, mult, type, c, opts = {}) {
  if (r.shots.length >= 110) return;
  const normal = type === 'main' || type === 'fan';
  const giant = normal && mazeChip('giant');
  const base = type === 'star' ? 320 : type === 'skill' ? 535 : 480;
  const speed = base * (giant ? 0.82 : 1);
  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  const offset = opts.offset || 0;
  r.shots.push({
    x: from.x - offset * dy,
    y: from.y + offset * dx,
    vx: speed * dx,
    vy: speed * dy,
    age: 0,
    speed,
    mult: mult * (giant ? 1.24 : 1),
    type,
    c,
    rad: giant ? 7 : normal ? 3.5 : type === 'skill' ? 5 : 3,
    normal,
    skill: type === 'skill',
    victims: [],
    round: r.gun.round,
    bounces: normal && mazeChip('mirror') ? 2 : 0,
    ...opts,
  });
}
function mazeHoming(from, target, mult, c, skill = false) {
  if (target) mazeShoot(from, mazeAngle(from, target), mult, skill ? 'skill' : 'drone', c, { guide: 11 });
}
function mazeStars(pos, n, mult) {
  const start = rand(0, 2 * Math.PI);
  const guide = mazeChip('shatter') && mazeChip('ring') ? 3.8 : 0;
  for (let i = 0; i < n; i++)
    mazeShoot(pos, start + (i * 2 * Math.PI) / n, mult, 'star', '#ffd87e', { guide });
}

// Once-per-volley effects belong to just one of the twin bullets. Piercing
// through a pack can still ignite every enemy along the trajectory.
function mazeMainHit(o, e) {
  let mult = o.mult;
  if (mazeChip('streak')) {
    const g = r.gun;
    if (g.lastRound !== o.round) {
      g.streak = g.lastId === e.uidShot ? Math.min(9, g.streak + 1) : 0;
      g.lastRound = o.round;
      g.lastId = e.uidShot;
    }
    mult *= 1 + 0.02 * (mazeChip('hunt') && (e.boss || e.elite) ? 9 : g.streak);
  }
  if (!mazeImpact(e, mult, o.c, true)) return;
  // Both halves of a split bullet and all pierced enemies share one pursuit.
  const lamp = r.gun.lamp;
  if (lamp && o.round > lamp.last) {
    lamp.last = o.round;
    mazePursue(e);
  }
  mazeFrameHit(o, e);
  if (mazeChip('fork')) {
    const other = r.en.filter((v) => v !== e && !v.dead).sort((a, b) => mazeDist(a, e) - mazeDist(b, e));
    for (const v of other.slice(0, 2))
      mazeShoot(e, mazeAngle(e, v), 0.45 * o.mult, 'shard', '#95f0ff', { guide: 6, victims: [e.uidShot] });
    if (mazeChip('twin') && !other.length) mazeImpact(e, 0.25 * o.mult, '#95f0ff');
  }
  if (o.second) return;
  const burning = e.scorch > 0;
  if (mazeChip('ember')) e.scorch = Math.max(2, e.scorch || 0);
  if (mazeChip('ice') && o.round % 3 === 0) {
    e.slow = Math.max(1.2, e.slow || 0);
    if (burning) mazeBurst(e, 56, 0.6, '#a2d9ff');
  }
  if (o.triggered) return;
  o.triggered = true;
  if (mazeChip('cool') && mazeChip('harvest') && (e.elite || e.boss)) r.cd = Math.max(0, r.cd - 0.1);
  if (mazeChip('volt') && o.round % 3 === 0) mazeArc(e);
  if (mazeChip('blast') && o.round % 5 === 0) mazeBurst(e, mazeChip('nova') ? 104 : 65, 0.9, '#ffab62');
}

function mazeReturn(o) {
  o.back = true;
  o.mult *= 0.65;
  o.bounces = 0;
  o.c = '#9dfaca';
  if (mazeChip('pierce')) o.victims.length = 0;
}
function mazeAdvanceShot(o, dt) {
  // A direct shot must reach the chosen point before homing/return can take over.
  const direct = o.aimRange > o.age * o.speed;
  o.age += dt;
  if (o.age > 2.2) return false;
  if (!direct && o.normal && mazeChip('recall') && !o.back && o.age >= 0.5) mazeReturn(o);
  const guide = o.guide || (!direct && o.normal && mazeChip('seek') ? (o.type === 'fan' ? 9 : 3) : 0);
  if (o.back) {
    const a = mazeAngle(o, r);
    if (mazeDist(o, r) < dt * o.speed + 5) return false;
    o.vx = o.speed * Math.cos(a);
    o.vy = o.speed * Math.sin(a);
  } else if (guide) {
    const t = mazeAim(o, o.victims);
    if (t) {
      const a = Math.atan2(o.vy, o.vx),
        d = mazeAngle(o, t) - a;
      const turn = clamp(Math.atan2(Math.sin(d), Math.cos(d)), -dt * guide, dt * guide);
      o.vx = Math.cos(a + turn) * o.speed;
      o.vy = Math.sin(a + turn) * o.speed;
    }
  }
  const nx = o.x + dt * o.vx,
    ny = o.y + dt * o.vy;
  const b = mazeWall(nx, ny, o.rad);
  if (b || nx < o.rad || nx > 640 - o.rad || ny < o.rad || ny > 400 - o.rad) {
    // Check the contact face before the last hit removes this box from the room.
    const hitX = o.bounces > 0 && (nx < o.rad || nx > 640 - o.rad || mazeWall(nx, o.y, o.rad));
    if (b) mazeBreak(b, o.normal && mazeChip('pierce') ? 2 : 1, o, Math.atan2(o.vy, o.vx));
    if (o.bounces > 0) {
      o.aimRange = 0;
      if (hitX) o.vx *= -1;
      else o.vy *= -1;
      o.bounces--;
      o.mult *= 1.25;
      if (mazeChip('giant')) mazeBurst(o, 60, 0.9, '#ffd06d');
      return true;
    }
    if (o.normal && !o.back && mazeChip('recall')) {
      mazeReturn(o);
      return true;
    }
    return false;
  }
  o.x = nx;
  o.y = ny;
  if (o.type === 'main') mazeHitBossPart(o);
  for (const e of r.en) {
    if (e.dead || e.hp <= 0 || o.victims.includes(e.uidShot) || mazeDist(o, e) > e.rad + o.rad) continue;
    if (e.uidShot == null) e.uidShot = r.gun.uid = (r.gun.uid || 0) + 1;
    o.victims.push(e.uidShot);
    if (o.type === 'main') mazeMainHit(o, e);
    else mazeImpact(e, o.mult, o.c, false, o.skill);
    if (!o.pierce && (!o.normal || !mazeChip('pierce'))) return false;
  }
  return true;
}

function mazeOrbitPoint(angle, dist) {
  return {
    x: clamp(r.x + Math.cos(angle) * dist, 6, 634),
    y: clamp(r.y + Math.sin(angle) * dist, 6, 394),
  };
}
function mazeCompanions(dt) {
  const g = r.gun;
  if (mazeChip('orbit')) {
    for (let j = 0; j < (mazeChip('drone') ? 2 : 1); j++) {
      const p = mazeOrbitPoint(r.time * 3.7 + Math.PI * j, 53);
      for (const e of r.en) {
        if (e.dead || e.nextBlade > r.time || mazeDist(p, e) > 10 + e.rad) continue;
        mazeImpact(e, 1.1, '#a6ffcf');
        e.nextBlade = r.time + 0.45;
        mazePulse(p.x, p.y, '#7bffde', 15);
      }
    }
  }
  if (mazeChip('guard') && !(g.guard > 0)) {
    const p = mazeOrbitPoint(-r.time * 3.1, 35);
    const index = r.missiles.findIndex((v) => mazeDist(v, p) < v.rad + 15);
    if (index !== -1) {
      r.missiles.splice(index, 1);
      g.guard = 1.5;
      mazePulse(p.x, p.y, '#a6fffa', 30);
    }
  }
  if (mazeChip('drone') && !(g.drone > 0)) {
    const p = mazeOrbitPoint(-r.time * 1.9, 28);
    mazeHoming(p, mazeAim(p, [], true), 0.65, '#8fffc8');
    g.drone = 1.4;
  }
  if (g.bees > 0 && !(g.beeTimer > 0)) {
    const count = mazeTalent(4, 0) ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const p = mazeOrbitPoint(r.time * 4 + (2 * Math.PI * i) / count, 33);
      mazeHoming(p, mazeAim(p, [], true), i === 2 ? 0.25 + 0.1 * mazeRank() : 0.8, hero.c, true);
    }
    if (mazeTalent(4, 1)) {
      const index = r.missiles.findIndex((o) => mazeDist(o, r) < 48 + 12 * mazeRank());
      if (index >= 0) {
        const [v] = r.missiles.splice(index, 1);
        mazePulse(v.x, v.y, hero.c, 22);
      }
    }
    g.beeTimer = 0.73;
  }
  if (g.mines) {
    g.mines = g.mines.filter((m) => {
      if ((m.delay -= dt) > 0) return true;
      mazeBurst(m, 85, 2.2, '#fcbb72');
      return false;
    });
  }
  if (g.decoy) {
    const p = g.decoy;
    if (p.left && (p.delay -= dt) <= 0) {
      mazeHoming(p, mazeAim(p, [], true), 0.5, '#95e7ff');
      p.left--;
      p.delay = 0.24;
    }
    if ((p.life -= dt) <= 0) {
      if (mazeChip('mine')) mazeBurst(p, 85, 2.2, '#fcbb72');
      g.decoy = null;
    }
  }
  if (r.rollTime > 0 && mazeChip('trail')) {
    for (let i = r.missiles.length - 1; i >= 0; i--) {
      const b = r.missiles[i];
      if (mazeDist(r, b) > b.rad + 25) continue;
      r.missiles.splice(i, 1);
      mazePulse(b.x, b.y, '#a1ffcd', 13);
      if (mazeChip('revenge')) mazeHoming(b, mazeAim(b), 1, '#b0ffe0');
    }
    for (const e of r.en) {
      if (e.dead || e.dashed === g.dashes || mazeDist(r, e) > 23 + e.rad) continue;
      e.dashed = g.dashes;
      mazeImpact(e, 1.4, '#a6ffcf');
    }
  }
}

function mazeOnDash() {
  const g = r.gun;
  if (r.forge.type === 3 && r.stage === 'fight')
    (g.rails ??= []).push({ x: r.x, y: r.y, x2:r.x, y2:r.y, moving:true, left:2, hits:0, next:0 });
  if (mazeTalent(2, 0)) g.clone = Math.max(0, g.clone || 0) + 0.8 + 0.3 * mazeRank();
  g.dashes = (g.dashes || 0) + 1;
  if (mazeChip('mine')) (g.mines ??= []).push({ x: r.x, y: r.y, delay: 0.8 });
  if (mazeChip('decoy')) g.decoy = { x: r.x, y: r.y, delay: 0, left: 3, life: 1.4 };
}
function mazeOnKill(e) {
  if (e.beacon) {
    const next = lightBeacon();
    if (next) mazeLine(e.x, e.y, next.x, next.y, '#ffdb7d', 3);
  }
  if (mazeChip('harvest')) r.cd = Math.max(0, r.cd - 0.65);
  if (mazeChip('rage') && mazeChip('finish') && r.hp > 0 && r.hp < r.max * 0.4) mazeHeal(3);
  if (mazeChip('shatter')) mazeStars(e, 6, 0.7);
  if (mazeChip('nova')) mazeBurst(e, mazeChip('blast') ? 128 : 80, 1.7, '#ffc26e', e);
}
function mazeOnHurt() {
  if (!mazeChip('revenge')) return;
  mazePulse(r.x, r.y, '#c6ffd1', 110);
  for (const b of r.missiles) {
    if (mazeDist(r, b) > 110) continue;
    const ang = mazeAngle(r, b),
      v = Math.hypot(b.vx, b.vy);
    b.vx = Math.cos(ang) * v;
    b.vy = Math.sin(ang) * v;
  }
  for (const e of [...r.en]) mazeImpact(e, 1.6, '#bcffd7');
}

function mazeCast() {
  if (r.cd > 0) return false;
  const focus = mazeAim();
  if (!focus) return false;
  trackCast(focus, true);
  const g = r.gun;
  r.cd = mazeStats().cd;
  r.pose = 0.32;
  g.aura = 0.44;
  if (r.forge.type === 4) {
    g.image = { x:r.x, y:r.y, shots:4 + r.forge.rank, next:0.25 };
    if (mazeLinked()) r.cd = Math.max(0, r.cd - 0.8);
  }
  SFX.skill();
  mazePop(hero.skill, r.x, Math.max(25, r.y - 31), hero.c);
  if (mazeChip('heal')) mazeHeal(mazeChip('cold') && r.elapsed < 3 ? 6 : 3);
  if (mazeChip('surge')) g.surge = mazeChip('skill') ? 3 : 2;
  if (mazeChip('clean')) {
    if (mazeChip('guard') && r.missiles.length >= 4 && !g.recycled) {
      g.recycled = true;
      g.repairShield = true;
      mazePop('临时盾 +1', r.x, r.y + 32, '#8beeff');
    }
    r.missiles.length = 0;
    mazePulse(r.x, r.y, '#d4fbff', 270);
  }
  switch (hero.i) {
    case 0:
      r.freeze = 1.8 + (mazeTalent(0, 1) ? 0.25 + 0.15 * mazeRank() : 0);
      g.volley = { index: 0, count: 6 + (mazeTalent(0, 0) ? 1 + mazeRank() : 0), delay: 0 };
      mazePulse(r.x, r.y, hero.c, 230);
      break;
    case 1:
      g.volley = { index: 0, count: 7 + (mazeTalent(1, 0) ? mazeRank() : 0), delay: 0 };
      break;
    case 2:
      g.clone = Math.max(g.clone || 0, 5);
      break;
    case 3:
      r.barrier = mazeTalent(3, 0) ? 2.7 + 0.4 * mazeRank() : 2.4;
      g.charge = 0.6;
      break;
    case 4:
      g.bees = 6;
      g.beeTimer = 0;
      if (mazeTalent(4, 1)) {
        r.missiles = r.missiles.filter((o) => mazeDist(o, r) > 148);
        mazePulse(r.x, r.y, hero.c, 148);
      }
      break;
    case 5:
      g.sweep = 0.36;
      SFX.beam();
      for (const e of [...r.en]) {
        if (e.dead) continue;
        mazeLine(r.x, r.y, e.x, e.y, hero.c, 5);
        const extra = mazeTalent(5, 1) && (e.boss || e.elite) ? 1.8 + 0.8 * mazeRank() : 0;
        mazeImpact(e, 6 + extra, hero.c, false, true);
        const threshold = mazeTalent(5, 0) ? 0.3 + 0.08 * mazeRank() : 0.25;
        if (!e.dead && !e.boss && !e.elite && e.hp < e.max * threshold) mazeHit(e, e.max, hero.c);
      }
      break;
    case 6:
      g.refrain = { index: 0, delay: 0, dashes: g.dashes || 0 };
      if (mazeTalent(6, 1)) r.roll = 0;
      break;
    case 7: {
      const lit = lightBeacon();
      g.lamp = { left: 4 + (mazeTalent(7, 0) ? 0.7 * mazeRank() : 0), last: -1 };
      if (lit) {
        mazeLine(r.x, r.y, lit.x, lit.y, '#ffe08d', 4);
        mazeImpact(lit, 1.6, hero.c, false, true);
      }
      break;
    }
  }
  return true;
}

function mazePartnerHit(e) {
  const c = heroes[r.pet].c;
  if (r.pet === 6) mazeBurst(e, 86, 0.65, c, e);
  if (r.pet === 7) {
    r.gun.lamp = { left: 1.4, last: -1, ally: true };
    lightBeacon();
  }
  mazeHit(e, mazeStats().atk * 1.6, c);
}

function mazePursue(from) {
  const lit = r.en.find(e => e.beacon && !e.dead);
  if (!lit) return;
  const c = '#ffd477';
  mazeLine(from.x, from.y - (from === lit ? 54 : 0), lit.x, lit.y, c, 3);
  mazePulse(lit.x, lit.y, c, 25);
  mazeImpact(lit, r.gun.lamp.ally ? 0.25 : 0.62, c, false, true);
  if (mazeTalent(7, 1)) {
    const other = r.en.filter(e => e !== lit && !e.dead).sort((a, b) => mazeDist(a, lit) - mazeDist(b, lit))[0];
    if (other) {
      mazeLine(lit.x, lit.y, other.x, other.y, c, 2);
      mazeImpact(other, 0.35 + 0.15 * mazeRank(), c, false, true);
    }
  }
}

function mazeRefrain(beat) {
  const end = ++beat.index === 4;
  const accented = end && r.gun.dashes > beat.dashes;
  const rank = mazeTalent(6, 0) ? mazeRank() : 0;
  const c = end ? '#fff5aa' : hero.c;
  SFX.eclipse(beat.index, accented);
  const center = mazeAim();
  if (center) {
    const radius = (end ? 142 : 94) + 12 * rank;
    const m = end ? 3 + 0.65 * rank + (accented ? 1.5 : 0) : 0.95;
    mazeLine(r.x, r.y, center.x, center.y, c, 2);
    mazePulse(center.x, center.y, c, radius);
    for (const e of [...r.en]) {
      if (!e.dead && mazeDist(e, center) <= radius + e.rad) mazeImpact(e, m, c, false, true);
    }
  }
  if (accented || mazeTalent(6, 1)) {
    const range = accented ? 142 : 40 + 12 * mazeRank();
    r.missiles = r.missiles.filter(o => mazeDist(o, r) > range);
    mazePulse(r.x, r.y, c, range);
    if (accented) mazePop('反驳成功！', r.x, r.y - 24, c);
  }
  if (end) r.gun.refrain = null;
  else beat.delay += 0.28;
}

function mazeVolley(e, aimRange = 0) {
  const g = r.gun,
    stats = mazeStats();
  g.round = (g.round || 0) + 1;
  g.attack = (g.attack || 0) + 1 / stats.spd;
  r.pose = Math.max(r.pose || 0, 0.11);
  trackCast(e);
  r.dir = e.x > r.x ? 1 : -1;
  const a = mazeAngle(r, e);
  mazeFrameVolley(a);
  const over = g.round % 10 === 0 && mazeChip('power') && mazeChip('haste');
  const twin = mazeChip('twin');
  const mult = (over ? 2 : 1) * (twin ? 0.57 : 1);
  const c = over ? '#ffdd80' : hero.c;
  mazeShoot(r, a, mult, 'main', c, { offset: twin ? -5 : 0, aimRange });
  if (twin) mazeShoot(r, a, mult, 'main', c, { offset: 5, second: true, aimRange });
  if (mazeChip('fan')) {
    for (const sign of [-1, 1]) mazeShoot(r, a + 0.36 * sign, 0.28, 'fan', '#94edff', { aimRange });
  }
  if (mazeChip('ring') && g.round % 6 === 0) mazeStars(r, 10, 0.65);
  if (mazeChip('lance') && g.round % 7 === 0) mazeSnipe(a);
  if (g.clone > 0) {
    const p = mazeOrbitPoint(r.time * 2.5, 31);
    mazeHoming(p, e, 0.77, hero.c, true);
    g.mirrorCount = (g.mirrorCount || 0) + 1;
    if (mazeTalent(2, 1) && g.mirrorCount % 3 === 0)
      for (const enemy of r.en)
        if (!enemy.dead) mazeHoming(p, enemy, 0.36 + 0.12 * mazeRank(), hero.c, true);
  }
  SFX.shoot();
}

function mazeFire(dt) {
  const g = r.gun;
  mazeFrameStep(dt);
  if (g.refrain && (g.refrain.delay -= dt) <= 0) mazeRefrain(g.refrain);
  if (g.lamp && (g.lamp.left -= dt) <= 0) {
    for (const e of r.en) e.beacon = false;
    g.lamp = null;
  }
  for (const k of ['aura', 'clone', 'bees', 'beeTimer', 'sweep', 'drone', 'guard', 'surge'])
    if (g[k] > 0) g[k] -= dt;
  if (g.charge > 0 && (g.charge -= dt) <= 0) {
    mazePulse(r.x, r.y, hero.c, 285);
    for (const e of [...r.en]) {
      if (!e.dead) {
        mazePulse(e.x, e.y, hero.c, 31);
        mazeImpact(e, 5, hero.c, false, true);
      }
    }
  }
  if (g.volley && (g.volley.delay -= dt) <= 0) {
    const v = g.volley;
    mazeHoming(r, mazeAim(r, [], true), hero.i === 1 ? 0.84 + v.index * 0.15 : 1, hero.c, true);
    v.delay += 0.105;
    if (++v.index >= v.count) {
      const target = mazeAim();
      if (target && mazeTalent(1, 1)) mazeBurst(target, 105, 1.8 + 0.6 * mazeRank(), hero.c);
      g.volley = null;
    }
  }
  mazeCompanions(dt);
  mazeMainFire(dt, true);
  for (const e of r.en) {
    if (e.dead || !(e.scorch > 0)) continue;
    e.scorch -= dt;
    e.heat = (e.heat || 0) + dt;
    if (e.heat >= 0.5) {
      e.heat -= 0.5;
      mazeImpact(e, 0.225, '#ff904c');
    }
  }
}

function mazeMainFire(dt, fighting) {
  const g = r.gun;
  if (g.attack > 0) g.attack -= dt;
  const aim = held.aim, requested = aim || held.KeyL || held.fireQueued;
  // One pending tap survives the current cooldown. It never stacks into a burst.
  if (!(g.attack > 0) && (requested || (fighting && r.autoFire !== false))) {
    let target = aim && (aim.enemy && !aim.enemy.dead ? aim.enemy : aim);
    if (!target && fighting) target = mazeAim(r, [], true);
    let direct = !!aim && target === aim;
    if (!target && requested) {
      target = r.blocks.filter(b => b.breakable && b.hp > 0)
        .map(b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 }))
        .sort((a, b) => mazeDist(r, a) - mazeDist(r, b))[0] || { x: r.x + r.dir * 640, y: r.y };
      direct = true;
    }
    if (target) {
      mazeVolley(target, direct ? mazeDist(r, target) : 0);
      delete held.fireQueued;
      if (aim) {
        aim.pending = false;
        if (!aim.down && !(aim.box && r.autoFire !== false)) delete held.aim;
      }
    }
  }
  // Iterate backwards so that shards added on hit stay in the queue for
  // next tick. Array.filter would silently discard those new projectiles.
  for (let i = r.shots.length - 1; i >= 0; i--) if (!mazeAdvanceShot(r.shots[i], dt)) r.shots.splice(i, 1);
}

// Called in world space, before red enemy projectiles so that effects
// never obscure the player's escape route.
function mazeDrawBuild() {
  const g = r.gun;
  ctx.save();
  if (g.repairShield) circle(r.x, r.y, 27, '#8bfaff');
  function splitImage(p, alpha) {
    ctx.globalAlpha = alpha;
    actors.companion(hero.i, p.x, p.y + 15, 37, (r.pose || 0)/0.32, r.dir < 0, 1);
    ctx.globalAlpha = 1;
  }
  if (g.clone > 0) splitImage(mazeOrbitPoint(r.time * 2.5, 31), 0.65);
  if (g.decoy) splitImage(g.decoy, Math.min(0.6, g.decoy.life));
  for (const e of r.en) {
    if (e.beacon && !e.dead && g.lamp) {
      const y = Math.max(13, e.y - e.rad - 21) + 2 * Math.sin(r.time * 7);
      joints.star(e.x, y, 10, '#a43d50');
      joints.star(e.x, y, 8, '#ffdf81');
      joints.star(e.x, y, 4, '#fff');
    }
    if (!(e.scorch > 0) || e.dead) continue;
    for (let j = 0; j < 5; j++) {
      const t = (r.time * 2 + j * 0.63) % 1;
      const x = e.x + (j - 2) * e.rad * 0.46;
      const y = e.y + e.rad - 12 * t;
      rect(x - 1, y - 2, 3, 5, t < 0.5 ? '#ff953d' : '#ed6229');
      rect(x, y + 1, 2, 2, '#fff185');
    }
  }
  if (g.aura > 0) {
    const t = 1 - g.aura / 0.44;
    ctx.globalAlpha = 1 - t;
    for (let i = 0; i < 8; i++) {
      const a = r.time * 2 + (i * Math.PI) / 4;
      rect(r.x + Math.cos(a) * (20 + t * 57) - 2, r.y + Math.sin(a) * (20 + t * 57) - 2, 4, 4, hero.c);
    }
    ctx.globalAlpha = 1;
  }
  if (g.charge > 0) circle(r.x, r.y, 18 + g.charge * 26, '#ffd06e');
  if (g.sweep > 0) {
    ctx.globalAlpha = g.sweep;
    rect(0, 400 * (1 - g.sweep / 0.36), 640, 18, '#fff6af');
    ctx.globalAlpha = 1;
  }
  for (const m of g.mines || []) {
    circle(m.x, m.y, 85, '#ffca7140');
    circle(m.x, m.y, 7, '#49274e', true);
    circle(m.x, m.y, 6, '#ffca71');
    circle(m.x, m.y, 2 + Math.cos(r.time * 24), '#fff7be', true);
  }
  if (g.bees > 0) {
    const count = mazeTalent(4, 0) ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const p = mazeOrbitPoint(r.time * 4 + (2 * i * Math.PI) / count, 33);
      for (const k of [-1, 1]) {
        const x = p.x + k * (4 + Math.sin(r.time * 24));
        rect(x - 2, p.y - 5, 5, 6, '#c480ff');
        rect(x - 1, p.y + 1, 3, 3, '#ffc4fa');
      }
      rect(p.x - 1, p.y - 3, 2, 6, '#fff');
    }
  }
  if (mazeChip('drone')) {
    const p = mazeOrbitPoint(-r.time * 1.9, 28);
    rect(p.x - 9, p.y - 4, 18, 10, '#111835');
    rect(p.x - 6, p.y - 6, 12, 14, '#111835');
    rect(p.x - 6, p.y - 4, 12, 10, '#73d2ba');
    rect(p.x - 5, p.y - 1, 10, 5, '#182650');
    for (const k of [-1, 1]) {
      rect(p.x + k * 2 - 1, p.y, 2, 3, '#abfaff');
      rect(p.x + k * 8 - 1, p.y - 1, 2, 5, '#b6f8ee');
      rect(p.x + k * 8 - 3, p.y - 5 + Math.sin(r.time * 35), 6, 2, '#6ef1d3');
    }
    rect(p.x - 4, p.y - 4, 7, 2, '#dffff8');
  }
  if (mazeChip('orbit')) {
    for (let i = 0; i < (mazeChip('drone') ? 2 : 1); i++) {
      const a = r.time * 3.7 + i * Math.PI;
      const p = mazeOrbitPoint(a, 53);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(a + Math.PI / 4);
      rect(-7, -7, 14, 14, '#172647');
      rect(-5, -5, 10, 10, '#80ffd3');
      rect(-2, -2, 4, 4, '#e2fff8');
      ctx.restore();
    }
  }
  if (mazeChip('guard') && !(g.guard > 0)) {
    const a = -r.time * 3.1;
    const p = mazeOrbitPoint(a, 35);
    ctx.translate(p.x, p.y);
    ctx.rotate(a);
    rect(-3, -13, 5, 26, '#46b8ed');
    rect(-2, -11, 3, 22, '#c9fcff');
  }
  ctx.restore();
}
