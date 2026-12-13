// One shared frame, five mutually exclusive combat styles. A chip remains
// in the spare rack until the player explicitly selects it as upgrade material.
const mazeFrames = [
  ['弹道', '折光阵', '✧', '#77e6ff',
    (n) => '每 7 轮普攻，展开两翼，额外发射 ' + (4 + n) + ' 枚 43% 伤害的追踪弹。',
    '追踪弹贯穿敌群。'],
  ['反应', '引力井', '◎', '#ffb379',
    (n) => '主弹命中时生成引力井。牵引小怪，1.3 秒后爆炸，造成 ' + (195 + n * 65) + '% 范围伤害。冷却 5 秒。',
    '引力井吞掉中心 52 范围内的敌弹。'],
  ['精准', '熔穿', '⌖', '#ff95c9',
    (n) => '主弹连续 5 轮命中同一敌人，射出一道 ' + (105 + n * 30) + '% 伤害的贯穿光束。',
    '触发光束时，目标下一次出招推迟 0.4 秒。'],
  ['机动', '雷轨', 'ϟ', '#85f4bf',
    (n) => '闪避冷却降至 1.25 秒。起点和终点间留下 2 秒电弧，每 0.4 秒造成 ' + (45 + n * 15) + '% 伤害。',
    '电弧每次放电还会拦截沿线敌弹。'],
  ['演算', '回声投影', '◫', '#c0a8ff',
    (n) => '施法后在原地留下投影，连续发射 ' + (4 + n) + ' 枚 64% 伤害的技能弹。',
    '每次施法额外缩短 0.8 秒技能冷却。'],
];
const mazeForgePrices = [0, 220, 480, 860];
const mazeForgeGate = [1, 4, 7, 10];
const mazeNewForge = () => ({ type: -1, rank: 0, crates: 0 });
const mazeCanModify = () => r.stage === 'clear' && !r.ended && !r.queue.length && !r.choices;
function mazeCrate() {
  if (!mazeCanModify() || !r.forge.crates) return;
  r.forge.crates--;
  closeAll();
  mazeOffer('暂存芯片箱');
}
const mazeFrameCount = (i) => r.items.filter((id) => mazeItems[id].tag === mazeFrames[i][0]).length;
const mazeLinked = () => r.forge.type >= 0 && mazeFrameCount(r.forge.type) >= 3;
const mazeForgeOpen = () => r.seal || r.bosses > 0;
const mazeFrameCost = (i, count = 0) => {
  const f = r.forge;
  if (!f.rank) return 0;
  if (i !== f.type) return 90;
  return f.rank === 4 ? Infinity : mazeForgePrices[f.rank] * (1 - count * 0.25);
};
const mazeForgeReady = () => r.forge.rank < 4 && mazeForgeOpen() &&
  mazeIndex() >= mazeForgeGate[r.forge.rank] &&
  mazeFrameCost(r.forge.type, Math.min(2, r.reserve.length)) <= r.coins;
function mazeInstall(i, materials = []) {
  const f = r.forge;
  if (!mazeForgeOpen() || !mazeFrames[i] || !mazeCanModify()) return false;
  const upgrade = i === f.type;
  if (upgrade && (f.rank >= 4 || mazeIndex() < mazeForgeGate[f.rank])) return false;
  if (materials.length > 2 || new Set(materials).size !== materials.length ||
    materials.some(id => !r.reserve.includes(id)) || (!upgrade && materials.length)) return false;
  const cost = mazeFrameCost(i, materials.length);
  if (r.coins < cost) return false;
  r.coins -= cost;
  r.reserve = r.reserve.filter((id) => !materials.includes(id));
  f.rank = upgrade ? f.rank + 1 : Math.max(1, f.rank);
  f.type = i;
  r.report = mazeFrames[i][1] + ' ' + ['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'][f.rank] + (mazeLinked() ? ' · 已共鸣' : ' 已装配');
  SFX.upgrade();
  mazeRefresh();
  mazeSave();
  return true;
}
function mazeFrameHit(o, e) {
  const f = r.forge, g = r.gun;
  if (o.second || g.frameRound === o.round) return;
  g.frameRound = o.round;
  if (f.type === 1 && !(g.nextWell > r.time)) {
    g.well = { x: e.x, y: e.y, left: 1.3 };
    g.nextWell = r.time + 5;
  } else if (f.type === 2) {
    g.lockHits = e.uidShot === g.lockId ? g.lockHits + 1 : 1;
    g.lockId = e.uidShot;
    if (g.lockHits >= 5) {
      g.lockHits = 0;
      if (mazeLinked()) e.cd += 0.4;
      const a = mazeAngle(r, e);
      const dx = Math.cos(a), dy = Math.sin(a);
      mazeLine(r.x, r.y, r.x + dx * 760, r.y + dy * 760, '#ff95c9', 12);
      for (const t of [...r.en]) {
        const x = t.x - r.x, y = t.y - r.y;
        if (!t.dead && x*dx + y*dy > 0 && Math.abs(x*dy - y*dx) < t.rad + 9)
          mazeImpact(t, 1.05 + 0.3 * f.rank, '#ff95c9');
      }
    }
  }
}
function mazeFrameVolley(angle) {
  if (r.forge.type !== 0 || r.gun.round % 7) return;
  const n = 4 + r.forge.rank, linked = mazeLinked();
  for (let j = 0; j < n; j++) {
    const direction = angle + (j % 2 ? 1 : -1) * (0.46 + Math.floor(j / 2) * 0.28);
    mazeShoot(r, direction, 0.43, 'prism', '#7bfbff', { guide: 9, pierce: linked, rad: 4 });
  }
}
function mazeFrameStep(dt) {
  const f = r.forge, g = r.gun;
  if (g.well) {
    const well = g.well;
    for (const e of r.en) {
      if (e.dead || e.elite || e.boss || e.wind > 0 || e.rush > 0) continue;
      const d = mazeDist(well, e);
      if (d < 165 && d > 5) mazeMove(e, (well.x - e.x) / d * 112 * dt, (well.y - e.y) / d * 112 * dt);
    }
    if (mazeLinked()) r.missiles = r.missiles.filter((b) => mazeDist(well,b) > 52);
    if ((well.left -= dt) <= 0) {
      g.well = null;
      mazeBurst(well, 104, 1.95 + 0.65 * f.rank, '#ffbb74');
    }
  }
  if (g.rails) {
    g.rails = g.rails.filter((line) => {
      if (line.moving) {
        line.x2 = r.x;
        line.y2 = r.y;
        line.moving = r.rollTime > 0;
        return true;
      }
      const dx = line.x2 - line.x, dy = line.y2 - line.y;
      const near = (p) => {
        const u = clamp(((p.x-line.x)*dx + (p.y-line.y)*dy) / (dx*dx+dy*dy || 1), 0, 1);
        return Math.hypot(p.x-line.x-u*dx,p.y-line.y-u*dy) < 27 + p.rad;
      };
      if ((line.next -= dt) <= 0 && line.hits < 5) {
        line.next += 0.4;
        line.hits++;
        for (const e of [...r.en]) if (!e.dead && near(e)) mazeImpact(e, 0.45 + f.rank * 0.15, '#91ffce');
        if (mazeLinked()) r.missiles = r.missiles.filter((b) => !near(b));
      }
      return (line.left -= dt) > 0;
    });
  }
  if (g.image) {
    const clone = g.image;
    if ((clone.next -= dt) <= 0) {
      const target = mazeAim(clone, [], true);
      if (!target) return;
      mazeHoming(clone, target, 0.64, '#d1a2ff', true);
      clone.next += 0.24;
      if (--clone.shots <= 0) g.image = null;
    }
  }
}
function mazeDrawFrame() {
  const g = r.gun;
  ctx.save();
  if (g.image) {
    const p = g.image;
    ctx.globalAlpha = 0.62;
    actors.companion(hero.i, p.x, p.y + 15, 38, 0.5+0.48*Math.cos(r.time*15), r.dir < 0, 2);
    ctx.globalAlpha = 1;
    circle(p.x, p.y, 21, '#dbafff');
  }
  if (g.well) {
    const p = g.well;
    circle(p.x, p.y, 104, '#ffb37922', true);
    circle(p.x, p.y, 18, '#1a102ebb', true);
    for(let j=0;j<3;j++){
      ctx.beginPath();
      for(let i=0;i<40;i++){
        const a = -r.time*6 + j*Math.PI*2/3 + i*0.089, d=9+i*2.35;
        ctx.lineTo(p.x+d*Math.cos(a),p.y+d*Math.sin(a));
      }
      ctx.lineWidth=2;
      ctx.strokeStyle='#ffba88bb';
      ctx.stroke();
    }
    circle(p.x,p.y,12+88*p.left/1.3,'#ffe689');
  }
  for (const p of g.rails || []) {
    for (const [w,c] of [[38,'#74ffba22'],[4,'#65ebbe'],[1.5,'#f5ffef']]) {
      ctx.beginPath();
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.moveTo(p.x,p.y);
      for(let j=1;j<=8;j++)
        ctx.lineTo(p.x+(p.x2-p.x)*j/8, p.y+(p.y2-p.y)*j/8 + (j===8 ? 0 : Math.sin(r.time*37 + j*2)*4));
      ctx.stroke();
    }
  }
  ctx.restore();
}
