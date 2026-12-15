// Three encounters from the main corridor reroute resources before the boss.
// They are still ordinary combat nodes for movement, saves, and free fast travel.
const mazeMissions = [
  ['截击', '↯', '#ffc368', '锁定信使', '在倒计时结束前击败金色信使', '装甲', '首领生命增加 20%'],
  ['占点', '◎', '#70f3dc', '前往据点', '在绿色圆内累计停留 1.6 秒，或提前清完所有波次', '炮台', '每隔 5 秒轰炸你的落脚点'],
  ['双生', '∞', '#e1a4ff', '均衡集火', '第一只倒下后，限时击败另一只连线怪', '援军', '首领半血时呼叫两名帮手'],
];
const mazeRoomInfo = (room) => mazeMissions[room.op] || mazeKinds[room.kind];
function mazeAssignMissions() {
  // Use one slot in each third. Append no enemies to old, already visited maps.
  const height = r.rooms.find((o) => o.kind === 'boss').depth;
  const pool = r.rooms.filter((o) => o.kind === 'fight' && o.depth);
  const order = (r.seed ^ (r.sector * 1621 + 17 * r.cycle)) >>> 0;
  const types = [[0,1,2],[1,0,2],[2,0,1],[2,1,0],[0,2,1],[1,2,0]][order % 6];
  for (let i = 0; i < 3; i++) {
    const depth = Math.round(1 + i * (height - 2) / 2);
    const cost = (o) => Math.abs(o.depth - depth) * 20 + (i ? (o.id + order) % 5 : o.id);
    pool.sort((a,b) => cost(a) - cost(b));
    const room = pool.shift();
    room.op = types[i];
    room.seen = true;
  }
}
function mazeDefenses() {
  return mazeMissions.map((_, i) => r.rooms.find((o) => o.op === i));
}
function mazeStartMission() {
  const o = r.room;
  if (o.kind === 'boss') {
    const [armor, cannon, help] = mazeDefenses().map((node) => !!node && !node.won);
    const b = r.en.find((e) => e.boss);
    if (armor) b.hp = b.max = b.max * 1.2;
    b.help = help;
    r.cannon = cannon ? 3.6 : 0;
    return;
  }
  if (o.op == null) return;
  const op = r.mission = { kind: o.op, order: false, left: 10 - mazeAct() * 0.65, hold: 0 };
  const units = [...r.en].sort((a,b) => mazeDistance(b, r) - mazeDistance(a, r));
  if (o.op === 0) {
    const runner = units[0];
    runner.marked = true;
    runner.hp = runner.max = runner.max * 1.18;
    op.left = 7.4 - mazeAct() * 0.93;
  } else if (o.op === 1) {
    op.startKills = r.kills;
    const spots = [];
    for (const x of [128, 230, 320, 410, 512]) for (const y of [84, 153, 224, 310]) {
      const d = mazeDist(r, {x,y});
      if (mazeFits(x, y, 32) && d > 145 && d < 390) spots.push({ x, y });
    }
    const p = spots[(o.id + r.sector) % spots.length] || units[0];
    op.x = p.x;
    op.y = p.y;
    op.left = 8 - mazeAct() * 0.65;
    op.next = 1.05;
  } else {
    op.left = null;
    units[0].marked = units[1].marked = true;
  }
}
function mazeMissionOrder() {
  const op = r.mission;
  if (!op || op.done || r.stage !== 'fight') return;
  if (op.kind === 1 && !r.auto) return toast('手动走位中，请进入绿圈或按 C 开启自动走位');
  op.order = !op.order;
  if (op.order) {
    r.target = null;
    r.manual = 0;
  }
  r.pilot = {};
  SFX.coin();
  mazeHUD();
}
function mazeMissionAim() {
  const op = r.mission;
  if (!op || op.done || op.kind === 1 || !op.order) return;
  let chosen;
  for (const e of r.en) if (e.marked && !e.dead && (!chosen || e.hp > chosen.hp)) chosen = e;
  return chosen;
}
function mazeMissionPoint() {
  const op = r.mission;
  // Normal tactics clear the nearest threat before approaching. The command
  // sends the pilot straight to the pad, even if the room is still crowded.
  if (!op || op.kind !== 1 || op.done || !r.auto) return null;
  return op.order || r.kills > op.startKills || mazeDist(op, r) < 56 ? op : null;
}
function mazeMissionResult(win) {
  const op = r.mission;
  op.done = true;
  op.order = false;
  r.room.won = win;
  r.pilot = {};
  const info = mazeMissions[op.kind];
  mazePop(info[5] + (win ? '已解除' : '仍在运转'), 320, 92, win ? '#95ffdc' : '#ff9582');
  if (win) {
    SFX.cardOpen();
    const point = op.kind === 1 ? op : r;
    mazePulse(point.x, point.y, info[2], 140);
    r.cd = Math.max(0, r.cd - 2);
  } else SFX.comboBreak();
}
function mazeMissionStep(dt) {
  const op = r.mission;
  if (!op || op.done) return;
  const marked = r.en.filter((e) => e.marked && !e.dead);
  if (op.kind === 1) {
    if (mazeAct() && !r.freeze && (op.next -= dt) <= 0) {
      const a = (op.left * 3) % (Math.PI * 2);
      const pad = 26 - 4 * mazeAct();
      op.next = 2.7;
      r.haz.push({ x: op.x + pad * Math.cos(a), y: op.y + pad * Math.sin(a),
        time: 0.95, max: 0.95, rad: 33, dmg: 10 + r.diff * 3, c: '#ff7247' });
    }
    if (mazeDist(op, r) < 56) op.hold += dt;
    if (op.hold >= 1.6 || (r.wave + 1 >= r.waves && !r.en.some((e) => !e.dead))) return mazeMissionResult(true);
  } else {
    if (!marked.length) return mazeMissionResult(true);
    if (op.kind === 2 && op.left == null) {
      if (marked.length === 2) return;
      op.left = 4 - mazeAct() * 0.68;
    }
  }
  op.left = Math.max(0, op.left - dt);
  if (!op.left) mazeMissionResult(false);
}
function mazeCannonStep(dt) {
  if (!r.cannon || r.freeze || !r.en.some((e) => e.boss && !e.dead)) return;
  r.cannon -= dt;
  if (r.cannon > 0) return;
  r.cannon = 5;
  for (let j = 0; j <= mazeAct(); j++) {
    const a = 2 * Math.PI * j / Math.max(3, mazeAct()) + r.elapsed;
    const d = j ? 90 : 0;
    const time = 1 + j * 0.13;
    r.haz.push({ x: clamp(r.x + Math.cos(a)*d, 15, 625), y: clamp(r.y + Math.sin(a)*d, 15, 385),
      rad: 43, c: '#ff8a49', time, max: time, dmg: 12 + mazeAct() * 2 + r.diff * 3 });
  }
}
function mazeMissionBoard(full = false) {
  const nodes = mazeDefenses();
  if (!nodes.some(Boolean)) return '';
  return '<section class="mThreat">' + nodes.map((node, i) => {
    if (!node) return '';
    const [name, icon, color, , , effect, desc] = mazeMissions[i];
    const state = node.won ? '已解除' : node.clear ? '未解除' : full ? '仍生效' : '待挑战';
    return '<div class="' + (node.won ? 'disarmed' : node.clear || full ? 'armed' : '') +
      '"><b style="color:' + color + '">' + icon + ' ' + name + '</b>　' +
      effect + ' · ' + state + '<small>' + desc + '</small></div>';
  }).join('') + '</section>';
}
function mazeMissionMessage() {
  const op = r.mission, d = mazeMissions[op.kind];
  if (op.done) return '<b class="' + (r.room.won ? 'cy' : 'pink') + '">' + d[5] +
    (r.room.won ? '已解除 · 清除剩余敌人' : '仍在运转 · 继续清场') + '</b>';
  const task = op.kind === 1 ? '留在绿圈 ' + Math.min(1.6, op.hold).toFixed(1) + ' / 1.6 秒'
    : op.kind === 0 ? '击败金色信使' : op.left == null ? '两只需在 ' +
      (4 - mazeAct() * 0.68).toFixed(1) + ' 秒内先后倒下' : '打倒另一只';
  return '<span class="opGoal"><b style="color:' + d[2] + '">' + d[0] + ' · 拆除' + d[5] +
    '</b>　' + task + (op.left == null ? '' : '　<b class="' + (op.left < 3 ? 'pink' : 'gold') +
    '">' + op.left.toFixed(1) + 's</b>') + '</span>';
}
