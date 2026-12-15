// Append the arena without changing the indices or consuming the random
// sequence of an existing map. Never make it a prerequisite for normal travel.
function mazePlaceRing() {
  if (r.rooms.some((o) => o.kind === 'ring')) return;
  const height = r.rooms.find((o) => o.kind === 'boss').depth;
  const goal = r.sector === 1 ? 0 : 1 + (r.sector * 3 + r.cycle) % (height - 2);
  const cells = [];
  for (const room of r.rooms) {
    if (!['fight', 'swarm', 'elite', 'entry'].includes(room.kind)) continue;
    for (const [, dx, dy] of mazeDirs) {
      const col = room.col + dx, depth = room.depth + dy;
      if (Math.abs(col) > 2 || depth < 0 || depth >= height || mazeAt(col, depth)) continue;
      cells.push({ col, depth, score: Math.abs(goal - room.depth) + Math.abs(goal - depth) });
    }
  }
  const cell = cells.sort((a, b) => a.score - b.score)[0];
  if (cell) r.rooms.push({
    col: cell.col, depth: cell.depth, id: r.rooms.length, kind: 'ring',
    clear: false, visited: false, seen: true,
  });
}
const mazeRingRounds = [
  ['开场战', '一名精英带着三名助阵怪。先清周围的小怪，躲开脚下的烟花。'],
  ['双打战', '两名精英之间会亮起连线。先集火一只，拆散它们。'],
  ['冠军战', '本区首领的投影登场。地板也会轮流通电，找空隙穿过去。'],
];
const mazeRingPrizes = [0, 18, 38, 58];
function mazeRingPrize(n) {
  return mazeRingPrizes[n] + ' 金币' + (n >= 2 ? ' · 重抽 +1' : '') + (n === 3 ? ' · 收编首领' : '');
}
function mazeRingUI() {
  const o = r.room;
  if (o.kind !== 'ring' || o.used || r.stage !== 'clear') return;
  const a = o.ring ??= { lives: 4, wins: 0, charge: 100, bombs: 1 };
  const b = mazeGuest(mazeCrownBase + r.sector - 1);
  const [name, hint] = mazeRingRounds[a.wins];
  const canPlay = r.crew.team.length > 0;
  show(
    'mRing',
    '霓虹擂台 · ' + name,
    '<div class="rHead">' + monsterHTML(b.sprite) +
      '<div><small>三连胜收编</small><h3>' + b.name + '</h3><b style="color:' +
      b.color + '">' + b.move + '</b>　' + b.desc + '</div></div>' +
      '<div class="rSteps">' + mazeRingRounds.map(([label], i) =>
        '<div class="' + (i < a.wins ? 'won' : i === a.wins ? 'lit' : '') + '"><b>' +
        (i < a.wins ? '✓ ' : '') + label + '</b><small>' + mazeRingPrize(i + 1) + '</small></div>',
      ).join('') + '</div>' +
      '<p class="rLine"><b class="pink">' + '♥'.repeat(a.lives) + '♡'.repeat(4 - a.lives) +
      '</b>　模拟脉冲 ×' + a.bombs + '　合击 ' + Math.floor(a.charge) + '%</p>' +
      '<p>' + hint + '</p><p class="rRules">三战共用 4 颗心和 1 枚脉冲。心耗尽会失去本场全部奖金，远征生命和物资不受影响。奖金按最高一档结算。</p>' +
      (!canPlay ? '<p class="gold">先在外面打赢一场战斗，带怪物来参赛。</p>' : '') +
      row(
        a.wins ? btn('mCash', '收手 · ' + mazeRingPrize(a.wins), 0, 'gold') : btn('back', '稍后再来'),
        btn('mCrew', '调整小队'),
        btn('mFightRing', a.wins ? '继续挑战' : '开始挑战', 0, 'primary', !canPlay),
      ),
  );
}
function mazeRingStart() {
  const o = r.room, a = o.ring;
  if (modal !== 'mRing' || !a || o.used || !r.crew.team.length || a.live || !a.lives || a.wins >= 3) return;
  closeAll();
  a.live = true;
  // Only these resources may differ inside a simulation. Persist the snapshot
  // with the room, including when the player saves mid-fight or quits Chrome.
  a.before = {
    bombs: r.bombs, shield: r.shield, cd: r.cd, roll: r.roll, perfect: r.perfect,
    charge: r.crew.charge,
  };
  r.crew.charge = a.charge;
  r.bombs = a.bombs;
  r.shield = r.cd = r.roll = 0;
  r.route = [];
  o.clear = false;
  mazeEnter(o.id);
  mazePop(mazeRingRounds[a.wins][0], 320, 202, '#ffe78d');
}
function mazeRingStep(dt) {
  const a = r.room.ring;
  if (r.freeze || !r.en.some((e) => !e.dead)) return;
  const g = r.gun;
  g.beat = (g.beat ?? 2.5) - dt;
  if (g.beat > 0) return;
  g.beat = [3.5, 2.6, 3.8][a.wins] - 0.15 * r.diff;
  g.turn = (g.turn || 0) + 1;
  const light = (x, y, rad, time, x2, y2) =>
    r.haz.push({ x, y, x2, y2, time, max: time, rad, dmg: 1, c: '#ff7b58' });
  if (!a.wins) {
    for (let i = -1; i <= 1; i++)
      light(r.x + (g.turn % 2 ? 86 * i : 0), r.y + (g.turn % 2 ? 0 : 86 * i), 36, 1 + i * 0.12);
  } else if (a.wins === 1) {
    const [left, right] = r.en.filter((e) => e.elite && !e.dead);
    if (right) light(left.x, left.y, 21, 0.82, right.x, right.y);
  } else {
    const vertical = g.turn % 2;
    for (let i = 0; i < (vertical ? 5 : 3); i++) {
      const lane = (i + 0.5) * (vertical ? 128 : 400 / 3);
      const delay = 0.85 + 0.17 * ((g.turn & 2) ? i : 4 - i);
      if (vertical) light(lane, 0, 23, delay, lane, 400);
      else light(0, lane, 23, delay, 640, lane);
    }
  }
}
function mazeRingFinish(win) {
  const o = r.room, a = o.ring;
  a.live = false;
  a.charge = r.crew.charge;
  a.bombs = r.bombs;
  const { charge, ...before } = a.before;
  delete a.before;
  o.clear = true;
  if (win) a.wins++;
  mazeEnter(o.id);
  Object.assign(r, before);
  r.crew.charge = charge;
  if (!win || a.wins === 3) return mazeRingCash(win);
  SFX.coin();
  r.report = '擂台 ' + a.wins + ' 连胜 · 可稍后再来';
  mazeRefresh();
  mazeSave();
  mazeRingUI();
}
function mazeRingCash(win = true) {
  const o = r.room, a = o.ring;
  if (!a || o.used || a.live || (win && !a.wins)) return;
  const n = win ? a.wins : 0;
  const b = mazeGuest(mazeCrownBase + r.sector - 1);
  if (n === 3) {
    r.crew.wins++;
    r.crew.crowns++;
    mazeAddGuest(b.id);
    const crowns = meta.riftCrowns ??= {};
    crowns[r.sector] = Math.max(crowns[r.sector] ?? -1, r.diff);
  }
  r.coins += mazeRingPrizes[n];
  if (n >= 2) r.rerolls++;
  r.report = win ? mazeRingPrize(n) : '擂台惜败 · 物资已归还';
  mazeUse();
  save();
  if (win) SFX.upgrade();
  else SFX.comboBreak();
  show(
    'mPodium', n === 3 ? '三连胜 · 首领归队' : win ? '奖金到手' : '擂台惜败',
    (n === 3 ? '<div class="rHead">' + monsterHTML(b.sprite) + '<div><b>' + b.name +
      ' · ' + b.move + '</b><p>' + b.desc +
      '</p></div></div><p>本轮夺冠 ' + r.crew.crowns + ' / ' + mazeZones.length + '。下次远征可以邀请一位曾经夺冠的首领归队。</p>' : '') +
      '<p class="gold">' + (win ? mazeRingPrize(n) : '已失去未领取的奖金。挑战结束，继续远征。') +
      '</p><p>已恢复赛前生命、护盾、脉冲和合击能量。</p>' +
      row(n === 3 ? btn('mCrew', '调整小队', 0, 'primary') : '', btn('back', '离开擂台')),
  );
}
