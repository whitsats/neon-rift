// Board members offer optional rules in the regular briefing. The current
// contract expires on departure. Never charge an arena or a revisited room.
const mazePatchOffers = {
  2: 1, 5: 2, 8: 3, 11: 1, 13: 2, 14: 1, 15: 3,
};
const mazePatches = [
  null,
  ['算力包租公', '按秒包月', '首月免费，首月共计零秒。',
    '每场花 2 金币，前 4 秒伤害提高 45%。金币不足时停机。'],
  ['饼图发布官', '提前交付', '承诺的饼，今天就砸到你脸上。',
    '每 4 秒送出 5 枚追踪星弹，随后在你脚下引爆一个大饼，及时走开。'],
  ['平衡主策·提波', '小幅调整', '只砍了你一点点，连小数点都没动。',
    '伤害降低 10%，闪避冷却减半。闪避时在原地留下能射击的替身。'],
];
function mazePatchLine(id, active) {
  const [name, title, quip, effect] = mazePatches[id];
  return '<div class="entry boardOffer">' + monsterHTML(42 + id) +
    '<div><b class="gold">' + (active ? '生效中' : '可选补丁') + ' · ' + title +
    '</b><p>' + name + (active ? '' : '「' + quip + '」') + '</p><p class="cy">' +
    effect + '</p><small>仅限本区 · 擂台除外</small></div></div>';
}
function mazePatchSummary() {
  return r.patch ? mazePatchLine(r.patch, true) : '';
}
function mazeAcceptPatch() {
  const id = mazePatchOffers[r.sector];
  if (!id || modal !== 'mBrief' || r.room.kind !== 'entry' || r.patch || r.zoneClears) return;
  r.patch = id;
  r.patchPending = false;
  closeAll();
  SFX.upgrade();
  toast(mazePatches[id][1] + ' · 本区生效');
  mazeRefresh();
  mazeSave();
}
function mazePatchStart() {
  if (r.patch !== 1 || r.room.ring?.live) return;
  if (r.coins < 2) return mazePop('算力停机 · 金币不足', 320, 100, '#ff977a');
  r.coins -= 2;
  r.gun.rented = true;
  mazePop('租金 −2 · 超频 4 秒', 320, 100, '#ffdc80');
}
function mazePatchMultiplier() {
  if (r.room.ring?.live) return 1;
  if (r.gun.rented && r.elapsed < 4) return 1.45;
  return r.patch === 3 ? 0.9 : 1;
}
function mazeDeliverPie(dt) {
  if (r.patch !== 2 || r.room.ring?.live || r.freeze || !r.en.length) return;
  const g = r.gun;
  g.pieIn = (g.pieIn ?? 4) - dt;
  if (g.pieIn > 0) return;
  const e = mazeAim();
  if (!e) return;
  g.pieIn += 4;
  for (let j = -2; j <= 2; j++)
    mazeShoot(r, mazeAngle(r, e) + j * 0.46, 0.72, 'crew', '#ffdb72', {guide: 9});
  mazePop('大饼来了！', r.x, r.y - 36, '#ffda67');
  r.haz.push({x: r.x, y: r.y, rad: 53, c: '#ff9f3e', dmg: 10 + r.diff * 3, time: 1.18, max: 1.18});
}

// The fifth act teaches each boss pattern in ordinary rooms. Telegraphed
// tracks use the same collision primitives as foes and can be dodged by AI.
const archiveRules = [
  '缓存潮会记住你走过的路线。看到脚印就离开，别原路返回。',
  '两道悬丝会先后落下，沿着空隙移动，别被逼到墙角。',
  '审稿线会逐行落下。提前移到两行之间，留好闪避。',
];
function mazeArchiveField(dt) {
  if (r.room.ring?.live || r.room.kind === 'boss' || r.freeze || !r.en.length) return;
  const g = r.gun;
  if (r.sector === 13 && (g.sampleIn = (g.sampleIn || 0) - dt) <= 0) {
    g.sampleIn = 0.54;
    const steps = (g.cacheSteps ??= []);
    steps.push({ x: r.x, y: r.y });
    if (steps.length > 4) steps.shift();
  }
  if ((r.nextRift -= dt) > 0) return;
  r.nextRift = 5.4 - r.diff * 0.3;
  const warn = (x, y, rad, time, c, x2, y2) =>
    r.haz.push({ x, y, x2, y2, rad, c, time, max: time, dmg: 14 + r.diff * 3 });
  if (r.sector === 13) {
    g.cacheSteps.forEach((p, j) => warn(p.x, p.y, 36, 0.92 + 0.23 * j, '#57dbed'));
  } else if (r.sector === 14) {
    const x = clamp(r.x, 88, 552);
    warn(x - 80, 0, 15, 1.0, '#ff689c', x + 80, 400);
    warn(x + 80, 0, 15, 1.45, '#ffa0bb', x - 80, 400);
  } else {
    for (let j = 0; j < 4; j++) {
      const y = 50 + (g.reverseEdit ? 3 - j : j) * 100;
      warn(0, y, 19, 0.92 + j * 0.25, '#ffc75f', 640, y);
    }
    g.reverseEdit = !g.reverseEdit;
  }
}
