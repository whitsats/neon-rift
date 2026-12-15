// Ordinary recruits use the original monster index. Arena champions get a separate
// index, even when their sprite is also used by an ordinary monster.
// Saved teams use 37..48 for the original champions. New art IDs share no roster slots.
const mazeCrownBase = 37;
const mazeFamilies = [
  ['强攻', '#ffb06d'],
  ['控制', '#89e7ff'],
  ['奇袭', '#daa4ff'],
  ['守护', '#8af7bc'],
];
const mazeRecruitMoves = {
  冲刺: [0, '破阵', '冲过目标，沿途造成 220% 伤害。'],
  三连: [0, '三重奏', '打出三枚追踪弹，每枚造成 80% 伤害。'],
  重击: [0, '陨落', '重击目标周围，造成 190% 范围伤害。'],
  限流: [1, '大堵车', '所有敌人减速 3 秒，并受到 60% 伤害。'],
  降智: [1, '卡顿', '目标受到 150% 伤害，下一招推迟 1.5 秒。'],
  封技: [1, '断网', '穿透射线造成 135% 伤害，沿线敌人推迟出招 1 秒。'],
  自爆: [2, '烟花秀', '在目标身边炸出八颗 65% 伤害的星屑。'],
  反弹: [2, '退回原件', '反射至多 5 枚敌弹，另补一发 125% 追踪弹。'],
  分裂: [2, '复制粘贴', '召唤一只镜像协助普攻 2.4 秒。'],
  护盾: [3, '安全区', '消除身边敌弹，获得 0.8 秒无敌。'],
  再生: [3, '加餐', '回复 3 点生命，技能冷却减少 1 秒。'],
  偷币: [3, '小费', '本房首次合击偷 3 金币，另造成 160% 伤害。'],
};
const mazeCrownMoves = [
  [0, '沸腾', '燃起全场热点，所有敌人受到 110% 伤害并燃烧 4 秒。'],
  [1, '暗星坍缩', '从目标四周召来 8 枚向心弹，每枚造成 55% 伤害。'],
  [1, '盖章', '十字封锁目标，双线各造成 150% 伤害并延迟出招。'],
  [3, '开饭', '清除附近飞弹，每命中一名敌人回复 2 点，最多 6 点。'],
  [0, '五连抢答', '连续引爆五个相邻落点，每处造成 125% 范围伤害。'],
  [2, '归一', '所有敌弹消失，至多 9 枚改为己方追踪弹。'],
  [1, '停表', '冻结战场 1.5 秒，目标受到 180% 伤害。'],
  [0, '漂移', '两道斜向车辙穿过目标，各造成 180% 伤害。'],
  [3, '返现', '本房首次合击获得 5 金币，星屑向四周迸射。'],
  [2, '小太阳', '朝目标打出七枚追踪弹，每枚造成 65% 伤害。'],
  [1, '天罗地网', '铺设六道光栅，每道造成 135% 伤害。'],
  [2, '第六指', '斩杀低于 30% 生命的普通敌人，其余敌人受到 260% 伤害。'],
  [1, '潮汐回放', '在目标周围引爆三道回浪，每道造成 110% 范围伤害，并减速 2 秒。'],
  [2, '提线返场', '留下射击残像，反射最近的 4 枚敌弹。'],
  [0, '终审红线', '横扫三行，命中造成 210% 伤害，延迟目标出招 1 秒。'],
];
// Sorted family pairs. The two individual skills always fire in addition to the pair effect.
const mazeDuets = {
  '00': ['交叉火力', '向集火目标追加两枚追踪弹。'],
  '01': ['破冰', '集火目标被减速 2 秒，并引发一次爆炸。'],
  '02': ['流星雨', '目标周围落下六颗向心星弹。'],
  '03': ['热血', '接下来 2 秒普攻速度提高 48%。'],
  '11': ['静音', '全场敌人推迟出招 0.9 秒。'],
  '12': ['逆流', '将最多 4 枚敌弹改为追踪弹。'],
  '13': ['加急修复', '技能与闪避冷却各减少 1 秒。'],
  '22': ['万花筒', '在角色身边发射一圈 10 枚星屑。'],
  '23': ['替身', '身边留下一道会射击的残像。'],
  '33': ['避风港', '消除身边敌弹，获得 0.6 秒无敌。'],
};
// These bonus pairs sit on top of the family rules. The archive shows a clue
// until the duo actually performs its move in combat.
const mazeSecrets = [
  [[9, 12], '本地驾校', '闪避立即就绪，脚下留下一枚延时炸弹。', '谁能在自己电脑上教鹈鹕学车？'],
  [[3, 15], '对对对', '把附近最多 3 枚敌弹也变成追踪弹，消除身边其余敌弹。', '让最爱附和的家伙和复读高手聊两句。'],
  [[11, 27], '三三得七', '追射七枚星弹，每枚造成 30% 伤害。', '一只数不清字母，一只数不清手指。'],
  [[16, 19], '读档成功', '每房首次合击立刻刷新角色技能。', '存档找不着了，等倒计时归零再试一次。'],
  [[17, 33], '双虾代理', '两只灵蝶为你助战 3 秒。', '一只负责接活，一只负责写代码。它们都有钳子。'],
  [[20, mazeCrownBase + 3], '食堂包月', '每房首次合击获得一层护盾。', '让小饭团找到它的冠军大饭锅。'],
];
const mazeSecretIndex = (team) => team.length === 2 ?
  mazeSecrets.findIndex(([pair]) => pair.every((id) => team.includes(id))) : -1;
function mazeFindSecret(n) {
  const discovered = meta.riftSecrets ??= [];
  if (discovered.includes(n)) return;
  discovered.push(n);
  save();
  mazePop('彩蛋 · ' + mazeSecrets[n][1], 320, 82, '#ffde73');
}
function mazeNewCrew() {
  return { owned: [], team: [], charge: 100, auto: true, crowns: 0, wins: 0, casts: 0, fresh: 0 };
}
function mazeGuest(id) {
  const i = id - mazeCrownBase;
  const boss = mazeBosses[i];
  const sprite = boss ? boss.id : id;
  const type = boss ? i : mobs[id][1];
  const [family, move, desc] = boss ? mazeCrownMoves[i] : mazeRecruitMoves[type];
  const [tag, color] = mazeFamilies[family];
  return { id, sprite, boss, type, family, tag, color, move, desc, name: boss ? boss.name : mobs[id][0] };
}
function mazeDuetKey(team = r.crew.team) {
  return team.length === 2 ? team.map((id) => mazeGuest(id).family).sort().join('') : '';
}
function mazeAddGuest(id) {
  const c = r.crew;
  if (c.owned.includes(id)) return false;
  c.owned.unshift(id);
  if (c.team.length < 2) c.team.push(id);
  c.fresh++;
  return true;
}
function mazeRecruit() {
  let n = 0;
  for (const id of r.gun.caught || []) if (mazeRecruitMoves[mobs[id][1]] && mazeAddGuest(id)) n++;
  return n;
}
function mazeCrewCharge(n) {
  if (r.crew.team.length) r.crew.charge = Math.min(100, r.crew.charge + n);
}
function mazeCrewPos(slot) {
  const a = r.time * 2.6 + slot * Math.PI;
  return {
    x: clamp(r.x + (slot ? 1 : -1) * (35 + 5 * Math.sin(a)), 14, 626),
    y: clamp(r.y + 20 + 4 * Math.cos(a), 15, 386),
  };
}
function mazeCrewCast(manual = false) {
  const c = r.crew;
  const target = mazeAim(r, [], true);
  if (r.stage !== 'fight' || !target || !c.team.length || c.charge < 100) {
    if (manual) toast(!c.team.length ? '先击败一群怪物，收编队员' : '战斗中蓄满 100% 即可合击');
    return;
  }
  c.charge = 0;
  c.casts++;
  const key = mazeDuetKey();
  const g = r.gun;
  g.cheer = 0.85;
  g.combo = mazeDuets[key]?.[0] || mazeGuest(c.team[0]).move;
  // A volley uses one shared aim point. If the first attack kills it, the
  // second monster retargets. Healing and defences still fire on a killing blow.
  const enemies = () => r.en.filter((e) => !e.dead);
  const focus = () => !target.dead ? target : mazeAim() || target;
  const laser = (p, angle, width, mult, color, stall = 0) => {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    mazeLine(p.x - dx * 760, p.y - dy * 760, p.x + dx * 760, p.y + dy * 760, color, width);
    for (const e of enemies()) {
      if (Math.abs((e.x - p.x) * dy - (e.y - p.y) * dx) > e.rad + width / 2) continue;
      e.cd += stall;
      mazeImpact(e, mult, color);
    }
  };
  const bolt = (p, n, mult, color) => {
    for (let j = 0; j < n; j++)
      mazeShoot(p, mazeAngle(p, focus()) + (j - (n - 1) / 2) * 0.2, mult, 'crew', color, { guide: 13 });
  };
  const orbit = (n, mult, color) => {
    const t = focus();
    for (let j = 0; j < n; j++) {
      const a = j * 2 * Math.PI / n;
      const p = { x: clamp(t.x + 84 * Math.cos(a), 6, 634), y: clamp(t.y + 84 * Math.sin(a), 6, 394) };
      mazeHoming(p, t, mult, color);
    }
  };
  const reflect = (n, all = false) => {
    r.missiles.sort((a, b) => mazeDist(r, a) - mazeDist(r, b));
    const taken = r.missiles.splice(0, all ? r.missiles.length : n);
    for (const p of taken.slice(0, n)) mazeHoming(p, focus(), 0.6, '#a6fff0');
  };
  const shelter = (time) => {
    r.inv = Math.max(r.inv, time);
    r.missiles = r.missiles.filter((o) => mazeDist(o, r) > 112);
    mazePulse(r.x, r.y, '#84ffe1', 112);
  };
  const steal = (amount) => {
    if (g.stolen || r.room.ring?.live) return;
    g.stolen = true;
    r.coins += amount;
    mazePop('+' + amount + ' 金币', r.x, r.y - 40, '#ffdc6e');
  };
  for (const [slot, id] of c.team.entries()) {
    const { type, color } = mazeGuest(id);
    const t = focus(), p = mazeCrewPos(slot);
    mazePulse(p.x, p.y, color, 34);
    switch (type) {
      case '冲刺': laser(t, mazeAngle(p, t), 9, 2.2, color); break;
      case '三连': bolt(p, 3, 0.8, color); break;
      case '重击': mazeBurst(t, 90, 1.9, color); break;
      case '限流':
        for (const e of enemies()) {
          e.slow = Math.max(e.slow, 3);
          mazePulse(e.x, e.y, color, 24);
          mazeImpact(e, 0.6, color);
        }
        break;
      case '降智':
        t.cd += 1.5;
        mazeLine(p.x, p.y, t.x, t.y, color, 5);
        mazeImpact(t, 1.5, color);
        break;
      case '封技': laser(t, mazeAngle(p, t), 6, 1.35, color, 1); break;
      case '自爆': mazeStars(t, 8, 0.65); break;
      case '反弹': reflect(5); bolt(p, 1, 1.25, color); break;
      case '分裂': g.clone = Math.max(0, g.clone || 0) + 2.4; break;
      case '护盾': shelter(0.8); break;
      case '再生': mazeHeal(3); r.cd = Math.max(0, r.cd - 1); break;
      case '偷币': steal(3); mazeImpact(t, 1.6, color); break;
      case 0:
        for (const e of enemies()) {
          e.scorch = 4;
          mazePulse(e.x, e.y, color, 40);
          mazeImpact(e, 1.1, color);
        }
        break;
      case 1: orbit(8, 0.55, color); break;
      case 2:
      case 7:
        for (let j = 0; j < 2; j++)
          laser(t, j * Math.PI / 2 + (type === 7 ? Math.PI / 4 : 0), 12,
            type === 7 ? 1.8 : 1.5, color, type === 7 ? 0 : 0.6);
        break;
      case 3:
        shelter(0);
        mazeHeal(2 * Math.min(3, enemies().length));
        for (const e of enemies()) mazeImpact(e, 0.75, color);
        break;
      case 4:
        for (let i = -2; i <= 2; i++) mazeBurst({ x: t.x + i * 56, y: t.y }, 52, 1.25, color);
        break;
      case 5: reflect(9, true); mazePulse(r.x, r.y, color, 340); break;
      case 6:
        r.freeze = Math.max(r.freeze, 1.5);
        mazePulse(r.x, r.y, color, 260);
        mazeImpact(t, 1.8, color);
        break;
      case 8: steal(5); mazeStars(t, 10, 0.6); break;
      case 9: bolt(p, 7, 0.65, color); break;
      case 10:
        for (let i = -1; i <= 1; i++) {
          laser({ x: t.x + i * 106, y: t.y }, Math.PI / 2, 7, 1.35, color);
          laser({ x: t.x, y: t.y + i * 95 }, 0, 7, 1.35, color);
        }
        break;
      case 12:
        for (const e of enemies()) if (mazeDist(t, e) < 112) e.slow = Math.max(e.slow, 2);
        for (let j = -1; j <= 1; j++) mazeBurst({ x: t.x + j * 48, y: t.y }, 70, 1.1, color);
        break;
      case 13:
        reflect(4);
        g.decoy = { x: p.x, y: p.y, delay: 0, left: 4, life: 2.1 };
        break;
      case 14:
        for (let j = -1; j <= 1; j++) laser({x: t.x, y: t.y + j * 72}, 0, 12, 2.1, color, 1);
        break;
      case 11:
        for (const e of enemies()) {
          mazePulse(e.x, e.y, color, 42);
          if (!e.boss && !e.elite && e.hp < e.max * 0.3) mazeHit(e, 2 * e.max, color);
          else mazeImpact(e, 2.6, color);
        }
        break;
    }
  }
  const t = focus();
  switch (key) {
    case '00': bolt(r, 2, 0.72, '#ffe8a8'); break;
    case '01': t.slow = Math.max(t.slow, 2); mazeBurst(t, 74, 1, '#9cefff'); break;
    case '02': orbit(6, 0.32, '#ffc4fd'); break;
    case '03': g.surge = Math.max(2, g.surge || 0); break;
    case '11': for (const e of enemies()) e.cd += 0.9; break;
    case '12': reflect(4); break;
    case '13': r.cd = Math.max(0, r.cd - 1); r.roll = Math.max(0, r.roll - 1); break;
    case '22': mazeStars(r, 10, 0.48); break;
    case '23': g.decoy = { x: r.x, y: r.y, delay: 0, left: 3, life: 1.4 }; break;
    case '33': shelter(0.6); break;
  }
  const bonus = mazeSecretIndex(c.team);
  if (bonus >= 0) {
    g.combo = mazeSecrets[bonus][1];
    mazeFindSecret(bonus);
    switch (bonus) {
      case 0:
        r.roll = 0;
        (g.mines ??= []).push({ x: r.x, y: r.y, delay: 0.8 });
        break;
      case 1: reflect(3); shelter(0); break;
      case 2: bolt(r, 7, 0.3, '#ffb3df'); break;
      case 3: if (!g.secretUsed) r.cd = 0; break;
      case 4:
        g.bees = Math.max(g.bees || 0, 3);
        g.beeTimer = 0;
        break;
      case 5: if (!g.secretUsed) r.shield = Math.min(2, r.shield + 1); break;
    }
    g.secretUsed = true;
  }
  SFX.cardOpen();
}
function mazeCrewStep(dt) {
  if (!r.crew.team.length || !r.en.length) return;
  if (r.gun.cheer > 0) r.gun.cheer -= dt;
  mazeCrewCharge(dt * 7);
  if (r.crew.auto && r.crew.charge >= 100 && r.elapsed >= 0.78) mazeCrewCast();
}
