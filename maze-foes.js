// 深层回廊的遭遇、寻路与敌方弹幕。所有倒计时以秒为单位，坐标均为房间坐标。
const mazeGrowth = () => {
  const tier = mazeIndex() - 1;
  return 1.3 ** tier * (1 + 0.033 * Math.min(10, tier)) * (1 + 0.04 * mazeRank()) * [1, 1.18, 1.41][r.diff];
};
const { mazeBosses, mazeSpawn, mazeFoes, mazeFoeDown, mazeWaypoint, mazeRingSpawn, mazeHitBossPart } = (() => {
  // 基准单体秒伤、每区预期成长。房间生命预算还会按敌人类型分配。
  const baseDps = 42;
  const W = 640,
    H = 400,
    tau = 2 * Math.PI;
  const mazeBosses = [
    [6, null, '#ff665e', '远离脚下的热点，从火球缝隙穿过。'],
    [7, null, '#bb87ff', '暗星从外圈向内汇聚，别留在圆心。'],
    [21, null, '#ff4374', '斜走避开十字红章，优先清掉限流怪。'],
    [22, null, '#62bcff', '横移躲开冲锅，饭团会给锅回血。'],
    [23, null, '#ff8e68', '别顺着爆破线跑，绕到侧面。'],
    [24, null, '#ffcf55', '先躲冲锋，半血后提防注入者的射线。'],
    [19, '归零闹钟', '#ff435f', '按住金框内的秒针连射，打断扫射。也可以跟着指针走。'],
    [26, '五十米车神', '#ff713e', '避开车道，冲刺留下的火迹也会爆炸。'],
    [35, '永久试用宝箱', '#ffc555', '金币弹会反弹，先击败宝箱叫来的帮手。'],
    [32, '恒星幻觉', '#ff9856', '环绕恒星移动，跟上旋转的日冕。'],
    [8, '注入之眼', '#ca5efa', '先穿过网格，别让暗星把你逼到墙角。'],
    [27, '第六指 · 改写者', '#fff38e', '五指封路，第六指总会落在你脚下。'],
    [37, null, '#61fff1', '脚印会依次爆炸。按住金框内的晶片连射，可抹去回放。'],
    [38, null, '#ff689c', '两侧的线会穿过你。按住两枚线轴分别连射，可逐根剪断。'],
    [39, null, '#ffd66b', '留在没有被划掉的行间。按住金色封印连射，打断追加删改。'],
  ].map(([id, name, c, hint]) => ({ id, name: name || mobs[id][0], c, hint }));

  // 每区有自己的常驻组合。后半程混入上一区的敌人，保留学习过的招式。
  const rosters = [
    [9, 11, 5, 10, 2, 12],
    [1, 4, 15, 30, 3, 18],
    [16, 8, 13, 0, 14, 17],
    [20, 29, 34, 19, 28, 26],
    [25, 27, 33, 36, 31, 10],
    [32, 35, 8, 30, 11, 3],
    [19, 18, 5, 16, 0, 12],
    [26, 9, 31, 4, 14, 2],
    [35, 17, 34, 13, 20, 25],
    [32, 30, 29, 36, 28, 3],
    [8, 33, 1, 16, 15, 10],
    [27, 25, 26, 11, 19, 13],
    [15, 30, 2, 9, 1, 12, 16],
    [18, 11, 33, 4, 20, 36, 3],
    [8, 34, 5, 17, 27, 19, 32],
  ];
  // 生命权重、移动速度、期望射程、攻击间隔。
  const roles = {
    冲刺: [1.05, 53, 148, 2.9],
    偷币: [0.85, 74, 127, 2.35],
    重击: [1.22, 41, 172, 2.75],
    三连: [1, 54, 185, 2.6],
    自爆: [0.68, 89, 0, 2.6],
    护盾: [1.45, 48, 64, 2.9],
    再生: [0.89, 44, 205, 3.25],
    限流: [0.87, 58, 154, 2.75],
    降智: [0.94, 58, 160, 2.37],
    封技: [0.92, 48, 180, 2.95],
    反弹: [0.95, 56, 156, 2.7],
    分裂: [0.77, 68, 86, 2.5],
    收租: [1, 57, 159, 3.2],
    分饼: [1, 63, 183, 3.05],
    调平: [1, 52, 172, 3.4],
  };
  const index = () => (r.sector - 1) % mazeBosses.length;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const bearing = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  function budget() {
    return baseDps * mazeGrowth();
  }
  const pace = () => 1 + index() * 0.022 + r.diff * 0.074 + Math.min(0.19, (r.cycle || 0) * 0.065);
  const damage = (e) =>
    Math.round((10 + 0.52 * index() + 1.5 * (e.boss || e.elite)) * [1, 1.16, 1.38][r.diff]);
  const choose = (list) => list[Math.floor(mazeRand() * list.length)];

  // 按玩家距离和与现有怪群的间距为候选点打分，避免在入口贴脸生成。
  function spawnPoint(rad, anchor) {
    let best,
      score = -Infinity;
    function test(x, y) {
      if (!mazeFits(x, y, rad)) return;
      const p = { x, y };
      let room = Math.min(182, dist(p, r) - 40);
      for (const e of r.en) if (!e.dead) room = Math.min(room, dist(p, e) * 1.85);
      const fit = room - (anchor ? dist(p, anchor) * 0.5 : 0);
      if (fit > score) {
        score = fit;
        best = p;
      }
    }
    for (let i = 0; i < 46; i++) test(38 + mazeRand() * (W - 76), 38 + mazeRand() * (H - 76));
    if (score < 60) {
      for (let y = rad + 2; y < H - rad; y += 27) for (let x = rad + 2; x < W - rad; x += 27) test(x, y);
    }
    return best;
  }

  function spawnOne(id, hp, mode = '', anchor = null) {
    const boss = mode === 'boss',
      elite = mode === 'elite',
      shard = mode === 'shard';
    const kind = mobs[id][1],
      def = mazeBosses[index()];
    const rad = boss ? 25 : elite ? 19 : shard ? 8 : kind === '护盾' ? 15 : 12;
    const point = spawnPoint(rad, anchor);
    if (!point) return;
    const name = boss ? def.name : elite && id < 43 ? captains[index() % 6][1] : mobs[id][0];
    const e = {
      ...point,
      id,
      name,
      rad,
      hp,
      max: hp,
      kind,
      boss,
      elite,
      shard,
      c: boss ? def.c : elite ? '#ffc457' : '#ff5778',
      age: 0,
      turn: 0,
      phase: 1,
      dead: false,
      flash: 0,
      slow: 0,
      cd: boss ? 1.15 : 0.72 + mazeRand() * 0.88,
      side: mazeRand() < 0.5 ? -1 : 1,
      wind: 0,
      rush: 0,
      warn: 0,
    };
    if (boss) prepareParts(e);
    r.en.push(e);
    mazePulse(e.x, e.y, e.c, rad * 1.65);
    return e;
  }

  function mazeSpawn(kind = r.room.kind, wave = 0) {
    const i = index(),
      dps = budget();
    if (kind === 'boss') {
      spawnOne(mazeBosses[i].id, dps * (30 + i * 0.95) * (1 + 0.16 * mazeAct()), 'boss', { x: 320, y: 172 });
      return;
    }
    const elite = kind === 'elite',
      swarm = kind === 'swarm',
      trial = kind === 'trial';
    const n = elite
      ? 2 + Math.floor(i / 5)
      : swarm
        ? 7 + Math.floor(i / 4) + wave
        : trial
          ? 4 + wave + Math.floor(i / 6)
          : 3 + Math.floor(i / 4) + Number(mazeRand() < 0.46);
    const depth = clamp(r.room.depth || 0, 0, 9);
    const seconds = elite ? 6 : swarm ? 5.4 + wave : trial ? 9 + wave * 1.7 : 10 + depth * 0.58;
    let pool = [...rosters[i]];
    if (i > 0 && depth > 2) pool.push(choose(rosters[i - 1]));
    if (elite) {
      // In the archive the author of each optional patch guards the seal,
      // even if the player declined the offer at camp.
      const id = i >= 12 ? 42 + mazePatchOffers[r.sector] : captains[i % 6][0];
      spawnOne(id, dps * (12 + i * 0.35), 'elite');
    }
    for (let j = 0; j < n; j++) {
      const id = swarm
        ? choose([2, 4, 9, 10, 18, 28, 30])
        : pool.length ? pool.splice(Math.floor(mazeRand() * pool.length), 1)[0] : choose(rosters[i]);
      const e = spawnOne(id, (dps * seconds * roles[mobs[id][1]][0]) / n);
      if (e) e.cd += j * 0.1;
    }
  }

  function mazeRingSpawn() {
    const i = index(), round = r.room.ring.wins;
    const pool = mazeMix(rosters[i]), dps = budget();
    if (!round) {
      const main = spawnOne(pool[0], dps * 8.5, 'elite');
      main.name = '挑战者 · ' + mobs[main.id][0];
      for (const id of pool.slice(1, 4)) spawnOne(id, dps * 1.55);
    } else if (round === 1) {
      for (const id of pool.slice(0, 2)) {
        const twin = spawnOne(id, dps * (9.3 + i * 0.23), 'elite');
        twin.name = '双打 · ' + mobs[id][0];
      }
    } else {
      const final = spawnOne(mazeBosses[i].id, dps * (26 + i * 1.15), 'boss', { x: 320, y: 172 });
      final.name = '投影 · ' + final.name;
    }
  }

  function mark(e, x, y, rad, time, end = null) {
    const h = { x, y, rad, time, max: time, c: '#ff4562', dmg: damage(e) };
    // Keep only the current pattern's distinct beats. Telegraph delays and the
    // actor clock both pause in a freeze. No hazard holds a reference to its owner.
    if (e.boss && [8,19,21,23,27,37,38,39].includes(e.id) && e.strikeAt === e.age) {
      const at = e.age + time;
      if (!e.beats) e.beats = [];
      if (!e.beats.includes(at)) e.beats.push(at);
    }
    if (end) Object.assign(h, { x2: end.x, y2: end.y });
    r.haz.push(h);
    return h;
  }

  function line(e, x, y, angle, length, rad, time) {
    const dx = Math.cos(angle) * length,
      dy = Math.sin(angle) * length;
    return mark(e, x - dx, y - dy, rad, time, { x: x + dx, y: y + dy });
  }

  function bullets(e, angle, n, gap, speed, rad = 5, bounce = 0, curve = 0, origin = e) {
    if (r.pact === 1) bounce++;
    const v = speed * pace();
    for (let i = 0; i < n && r.missiles.length < 145; i++) {
      const a = angle + (i - (n - 1) / 2) * gap;
      r.missiles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        rad,
        c: bounce ? '#ff9c32' : curve ? '#fe55cf' : '#ff375d',
        bounce,
        curve,
        age: 0,
        dmg: damage(e),
      });
    }
  }

  function ring(e, n, speed, offset = 0, curve = 0) {
    bullets(e, offset, n, tau / n, speed, 5, 0, curve);
  }

  function converge(e, n) {
    // 收缩前固定圆心，留出约两秒走出包围圈。
    const x = r.x,
      y = r.y;
    mark(e, x, y, 35, 1.45);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + e.turn * 0.39;
      const p = { x: x + Math.cos(a) * 193, y: y + Math.sin(a) * 193 };
      if (mazeFits(p.x, p.y, 6)) bullets(e, a + Math.PI, 1, 0, 89, 6, 0, 0, p);
    }
  }

  function dash(e, speed = 360, delay = 0.68) {
    const a = bearing(e, r),
      dx = Math.cos(a),
      dy = Math.sin(a);
    let length = 0;
    // 冲锋预告在掩体前截止，实际运动与它使用同一路径。
    while (length < 376 && mazeFits(e.x + dx * (length + 4), e.y + dy * (length + 4), e.rad)) length += 4;
    if (length < 30) {
      mark(e, r.x, r.y, 31, 0.83);
      return;
    }
    e.vx = dx * speed;
    e.vy = dy * speed;
    e.duration = length / speed;
    e.wind = delay;
    e.windLength = delay;
    const guide = mark(e, e.x, e.y, e.rad, delay, { x: e.x + dx * length, y: e.y + dy * length });
    guide.dash = true;
    guide.c = '#ff8448';
    r.windSerial = (r.windSerial || 0) + 1;
    e.guide = guide.guide = r.windSerial;
  }

  // Anchored weak points are not actors. They never attract the pilot, drop
  // loot, count as kills or hold the room open. Keep only values in saves.
  function prepareParts(e) {
    const part = (x, y, name, hp) => ({ x, y, name, hp, max: hp });
    if (e.id === 38) {
      e.parts = [part(77, 118, '线轴', 2), part(563, 282, '线轴', 2)];
    } else if ([19, 37, 39].includes(e.id)) {
      const x = e.x + (e.x < 320 ? 116 : -116);
      const y = clamp(e.y + (r.y < e.y ? -62 : 62), 60, H - 60);
      e.parts = [part(x, y, e.id === 19 ? '秒针' : e.id === 37 ? '晶片' : '封印', e.id === 19 ? 2 : 3)];
    }
  }

  function mazeHitBossPart(o) {
    // Both boss rooms and the arena spawn the boss before any reinforcements.
    const e = r.en[0];
    if (!e?.parts || e.dead) return;
    for (const [i, p] of e.parts.entries()) {
      // Twin, ricochet and returning rounds can only score one notch per volley.
      if (!p.hp || p.round >= o.round || dist(p, o) > 17 + o.rad) continue;
      p.round = o.round;
      p.hitAt = e.age;
      p.hp--;
      mazePulse(p.x, p.y, '#ffdf6b', p.hp ? 23 : 58);
      if (p.hp) {
        SFX.wood(false);
        return;
      }
      SFX.crit();
      // Holding through a break redirects subsequent automatic volleys to the boss.
      if (held.aim?.part === p && r.autoFire !== false) {
        held.aim.enemy = e;
        held.aim.part = null;
      }
      mazePop(p.name + '破坏！', p.x, p.y - 27, '#fff09a');
      // Cancel only signals sent through this part, never the arena's attacks.
      r.haz = r.haz.filter(h => h.part !== i);
      if (e.id === 19) e.beats = [];
      if (e.id === 37) e.memory = [];
      mazeHit(e, e.max * 0.1 / e.parts.length, '#ffe074');
      return;
    }
  }

  function mazeFoeDown(e) {
    if (e.guide) r.haz = r.haz.filter((h) => h.guide !== e.guide);
    if (e.parts) r.haz = r.haz.filter(h => h.part == null);
    if (e.shard || e.boss) return;
    if (e.kind === '分裂') {
      for (let i = 0; i < 2; i++) spawnOne(e.id, e.max * 0.25, 'shard', e);
    }
    if (e.kind === '自爆') mark(e, e.x, e.y, 43, 0.83);
  }

  function regularAttack(e) {
    const a = bearing(e, r);
    e.cd = (roles[e.kind][3] * (e.elite ? 0.78 : 1)) / pace();
    if (e.elite && e.id >= 43) {
      if (e.turn === 1) mazePop(mobs[e.id][2], 320, 65, '#ffc457');
      if (e.id === 43) {
        // Invoices can be dodged. Only actual health damage costs coins.
        for (let j = -1; j <= 1; j++)
          mark(e, clamp(r.x + j * 105, 20, 620), r.y, 39, 1.05 + 0.14*j).invoice = true;
      } else if (e.id === 44) {
        const bias = e.turn % 2 ? 0.45 : -0.45;
        bullets(e, a - bias, 6, 0.22, 127, 6, 0, bias);
      } else {
        const heavy = r.x < 320 ? 160 : 480;
        for (let j = -1; j <= 1; j++)
          line(e, heavy + j*92, 200, Math.PI/2, 220, 39, 1.32 + 0.09*j);
      }
      return;
    }
    if (e.elite && e.turn % 3 === 0) {
      ring(e, 10, 109, a);
      mark(e, r.x, r.y, 38, 0.83);
      return;
    }
    switch (e.kind) {
      case '冲刺':
        dash(e);
        break;
      case '偷币':
        bullets(e, a, 2, 0.29, 148);
        e.side *= -1;
        break;
      case '重击':
        mark(e, r.x, r.y, 49, 0.86);
        break;
      case '三连':
        bullets(e, a, e.elite ? 5 : 3, 0.28, 131);
        break;
      case '自爆':
        mark(e, e.x, e.y, 54, 0.85);
        break;
      case '护盾':
        ring(e, 6, 94, a);
        break;
      case '再生': {
        const ally = r.en.find((o) => !o.dead && o !== e && o.hp < o.max);
        if (ally && e.turn <= 4) {
          const gain = Math.ceil(Math.min(ally.max - ally.hp, e.max * 0.22));
          ally.hp = Math.min(ally.max, ally.hp + gain);
          mazePop('+' + gain, ally.x, ally.y - 20, '#75ffc3');
          mazePulse(ally.x, ally.y, '#75ffc3', 32);
        } else bullets(e, a, 1, 0, 124, 7);
        break;
      }
      case '限流':
        ring(e, 7, 83, 0.25 * e.turn, 0.38);
        break;
      case '降智':
        bullets(e, a, 1, 0, 149);
        bullets(e, a, 1, 0, 86, 8);
        break;
      case '封技':
        mark(e, e.x, e.y, 10, 0.86, { x: e.x + 760 * Math.cos(a), y: e.y + 760 * Math.sin(a) });
        break;
      case '反弹':
        bullets(e, a, 2, 0.35, 125, 6, 1);
        break;
      case '分裂':
        bullets(e, a, 1, 0, 143);
        break;
    }
  }

  function bossAttack(e) {
    const a = bearing(e, r),
      t = e.turn,
      en = e.phase === 2,
      odd = t % 2;
    const fan = (n, v = 142) => bullets(e, a, n + (en ? 2 : 0), 0.23, v);
    let cd = en ? 1.62 : 2.06;
    switch (index()) {
      case 0: // 热点交替扇射
        if (odd) {
          mark(e, r.x, r.y, 51, 0.97);
          if (en) {
            ring(e, 10, 111, t * 0.21);
            for (let s of [-1, 1]) mark(e, r.x + 95 * s, r.y, 40, 1.23);
          }
        } else fan(5, 132);
        break;
      case 1: // 先收缩，再向外喷出
        if (odd) converge(e, en ? 10 : 8);
        else ring(e, en ? 13 : 9, 109, t * 0.2, 0.32);
        break;
      case 2: // 印章
        if (odd) {
          line(e, r.x, r.y, 0, W, 15, 0.92);
          line(e, r.x, r.y, tau / 4, H, 15, 0.92);
        } else {
          mark(e, r.x, r.y, 53, 0.87);
          if (en) fan(3);
        }
        break;
      case 3: // 电饭锅冲撞
        if (odd) dash(e, 389);
        else bullets(e, a, en ? 7 : 5, 0.42, 123, 6, 1);
        break;
      case 4: // 连锁落点
        if (t % 3 === 1) {
          for (let j = -2; j <= 2; j++)
            mark(e, r.x + 67 * j * Math.cos(a), r.y + 67 * j * Math.sin(a), 37, 0.97 + j * 0.12);
        } else {
          fan(5, 148);
          if (en) mark(e, r.x, r.y, 33, 0.85);
          cd = odd ? 1.73 : 0.58;
        }
        break;
      case 5: // 汇总前五区的招式
        if (t % 4 === 1) dash(e, 400);
        else if (t % 4 === 2) ring(e, en ? 16 : 11, 111, t * 0.4);
        else if (t % 4 === 3) converge(e, 12);
        else {
          line(e, r.x, r.y, a, W, 14, 0.9);
          fan(3);
        }
        break;
      case 6: // 秒针逐格扫过
        if (odd && e.parts[0].hp) {
          for (let j = 0; j < (en ? 6 : 4); j++) {
            const q = a + ((j - 1) * tau) / 12;
            mark(e, e.x, e.y, 11, 0.84 + j * 0.26, {
              x: e.x + 730 * Math.cos(q),
              y: e.y + 730 * Math.sin(q),
            }).part = 0;
          }
          cd = 2.42;
        } else if (odd) mark(e, r.x, r.y, 34, 1.2);
        else ring(e, 12, 119, (t * tau) / 12, en ? -0.39 : 0);
        break;
      case 7: // 甩尾留下延迟爆破
        if (t % 3) {
          dash(e, 438, en ? 0.52 : 0.67);
          e.trail = 0;
          cd = 0.29;
        } else fan(7, 154);
        break;
      case 8: // 抛硬币
        if (t % 4 === 1 && r.en.filter((o) => !o.dead).length < 3) spawnOne(17, budget() * 1.9);
        if (odd) bullets(e, a, en ? 9 : 7, 0.47, 142, 5, 1);
        else {
          mark(e, r.x, r.y, 43, 0.86);
          dash(e, 328);
        }
        break;
      case 9: // 螺旋日冕
        if (t % 7) {
          ring(e, en ? 6 : 4, 118, t * 0.25, en ? -0.36 : 0.32);
          cd = 0.44;
        } else {
          fan(5);
          mark(e, r.x, r.y, 49, 0.87);
        }
        break;
      case 10: // 棋盘牢笼
        if (odd) {
          for (let j = -2; j <= 2; j++) {
            line(e, r.x + j * 136, r.y, tau / 4, H, 12, 0.91);
            line(e, r.x, r.y + j * 111, 0, W, 12, 1.41);
          }
          cd = 2.2;
        } else {
          converge(e, 14);
          if (en) fan(3);
        }
        break;
      case 11: // 五列掌印与追踪的第六指
        if (t % 4 === 1) {
          for (let j = 0; j < 5; j++) {
            const x = 64 + 128 * (e.side > 0 ? j : 4 - j);
            line(e, x, 200, tau / 4, H / 2, 29, 0.85 + j * 0.19);
          }
          e.side *= -1;
          mark(e, r.x, r.y, 67, 1.62);
          cd = 2.15;
        } else if (t % 4 === 2 && en) dash(e, 408, 0.57);
        else {
          ring(e, en ? 15 : 12, 125, t * 0.24, e.side * 0.3);
          if (en) mark(e, r.x, r.y, 37, 0.83);
          cd = t % 4 === 3 ? 0.72 : 1.66;
        }
        break;
      case 12: // 回放上一次游动时留下的轨迹，然后穿过水面
        if (odd) {
          let beat = 0;
          for (const p of e.memory) {
            mark(e, p.x, p.y, en ? 41 : 34, 0.83 + beat++ * 0.17).part = 0;
          }
          e.memory = [];
          mark(e, r.x, r.y, 45, 0.93 + beat * 0.17);
          cd = 2.5;
        } else {
          dash(e, en ? 425 : 360, 0.73);
          for (const side of [-1, 1])
            bullets(e, a + side * 1.15, en ? 5 : 3, 0.29, 110, 5, 0, -side * 0.52);
          cd = 1.28;
        }
        break;
      case 13: // 两枚线轴交错牵丝；每剪断一根，后续射击便少一个方向
        if (odd) {
          for (const [i, p] of e.parts.entries()) {
            if (!p.hp) continue;
            const q = bearing(p, r);
            const h = mark(e, p.x, p.y, en ? 15 : 12, 0.94 + 0.39 * i,
              { x: p.x + 760 * Math.cos(q), y: p.y + 760 * Math.sin(q) });
            h.part = i;
            h.c = '#ff5895';
          }
          mark(e, r.x, r.y, 39, 1.05);
          cd = 2.18;
        } else {
          ring(e, en ? 11 : 8, 116, t * 0.42, t % 4 ? -0.13 : 0.13);
          for (const p of e.parts) {
            if (p.hp) bullets(e, bearing(p, r), en ? 3 : 2, 0.28, 96, 5, 0, 0, p);
          }
        }
        break;
      case 14: { // 逐行删改，半血换列，封印在时会补划一道斜线
        if (odd) {
          const columns = en && t % 4 === 3;
          const count = columns ? 7 : 5, step = (columns ? W : H) / count;
          const here = Math.floor((columns ? r.x : r.y) / step);
          const safe = here + (here === 0 ? 1 : here === count - 1 ? -1 : e.side);
          for (let j = 0; j < count; j++) {
            if (j === safe) continue;
            const lane = (j + 0.5) * step;
            const time = 1.08 + (e.side > 0 ? j : count - 1 - j) * 0.095;
            const h = columns
              ? line(e, lane, H / 2, tau / 4, H / 2, 26, time)
              : line(e, W / 2, lane, 0, W / 2, 21, time);
            h.c = '#ff804d';
          }
          if (e.parts[0].hp) line(e, r.x, r.y, e.side * 0.47, W, 13, 1.76).part = 0;
          e.side *= -1;
          cd = 2.72;
        } else {
          for (const side of [-1, 1])
            bullets(e, a + side * 0.89, en ? 7 : 5, 0.24, 123, 5, 0, -side * 0.44);
          if (e.finalAt != null) converge(e, 9);
          cd = en ? 1.77 : 2.04;
        }
        break;
      }
    }
    if (r.pact === 3) bullets(e, a, 5, 0.38, 116, 5, 0, odd ? 0.45 : -0.45);
    e.cd = cd / pace();
  }

  // 用扩大后的碰撞箱测试沿线是否可通行。绕路只在直行被挡时求解。
  function clearPath(a, b, radius) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    for (const box of r.blocks) {
      const x0 = box.x - radius,
        y0 = box.y - radius;
      const x1 = box.x + box.w + radius,
        y1 = box.y + box.h + radius;
      const vx = dx || 1e-8,
        vy = dy || 1e-8;
      const near = Math.max(0, ((vx > 0 ? x0 : x1) - a.x) / vx, ((vy > 0 ? y0 : y1) - a.y) / vy);
      const far = Math.min(1, ((vx > 0 ? x1 : x0) - a.x) / vx, ((vy > 0 ? y1 : y0) - a.y) / vy);
      if (near < far) return false;
    }
    return true;
  }

  function route(e, goal = r) {
    if (clearPath(e, goal, e.rad - 1)) return null;
    const corners = [];
    const margin = e.rad + 4;
    for (const b of r.blocks) {
      for (const x of [b.x - margin, b.x + b.w + margin]) {
        for (const y of [b.y - margin, b.y + b.h + margin]) {
          if (mazeFits(x, y, e.rad)) corners.push({ x, y, cost: Infinity });
        }
      }
    }
    // 求最短折线的第一个拐点，终点贴墙时保留最靠近玩家的可达点。
    let here = { x: e.x, y: e.y, cost: 0 },
      closest = Infinity,
      fallback;
    while (here) {
      const d = dist(here, goal);
      if (d < closest) {
        closest = d;
        fallback = here.first;
      }
      if (here.first && clearPath(here, goal, Math.min(9, e.rad - 1))) return here.first;
      let next;
      for (const p of corners) {
        if (p.done) continue;
        const length = here.cost + dist(here, p);
        if (length < p.cost && clearPath(here, p, e.rad - 1)) {
          p.cost = length;
          p.first = here.first || { x: p.x, y: p.y };
        }
        if (p.cost < (next?.cost ?? Infinity)) next = p;
      }
      here = next;
      if (here) here.done = true;
    }
    return fallback;
  }

  function drift(e, dt) {
    const [, speed, range] = e.boss ? [1, 51, 164] : e.shard ? [1, 113, 0] : roles[e.kind];
    const d = dist(e, r);
    if (e.age >= (e.navigate || 0)) {
      e.navigate = e.age + 0.34;
      e.waypoint = route(e);
    }
    if (e.waypoint && dist(e, e.waypoint) < 5) {
      e.waypoint = null;
      e.navigate = 0;
    }
    const goal = e.waypoint || r;
    const a = bearing(e, goal);
    const follow = e.waypoint || !range ? 1 : clamp((d - range) / 63, -0.72, 1);
    const strafe = e.waypoint || !range ? 0 : e.side * (0.64 - 0.23 * Math.abs(follow));
    let dx = follow * Math.cos(a) - strafe * Math.sin(a);
    let dy = follow * Math.sin(a) + strafe * Math.cos(a);
    for (const o of r.en) {
      if (o === e || o.dead) continue;
      const gap = Math.max(0.1, dist(o, e)),
        safe = e.rad + o.rad + 11;
      if (gap < safe) {
        const s = ((safe - gap) / (safe * gap)) * 1.6;
        dx += (e.x - o.x) * s;
        dy += (e.y - o.y) * s;
      }
    }
    const step = (speed * dt * (e.slow > 0 ? 0.5 : 1) * pace()) / Math.max(1, Math.hypot(dx, dy));
    mazeMove(e, dx * step, dy * step);
  }

  function phaseTwo(e) {
    e.phase = 2;
    e.phaseAt = e.age;
    mazePop('二阶段 · 超频', e.x, e.y - 38, '#ffbf6e');
    mazePulse(e.x, e.y, e.c, 69);
    const add = { 2: 1, 3: 20, 5: 8 }[index()];
    if (add !== undefined) spawnOne(add, budget() * 1.95);
    if (e.help) {
      for (const id of rosters[index()].slice(0, 2)) spawnOne(id, budget() * 1.8);
      mazePop('援军入场', 320, 96, '#ffaf90');
    }
  }

  function advance(e, dt) {
    const oldX = e.x, oldY = e.y;
    e.age += dt;
    if (Math.abs(e.x - r.x) > 5 || e.lookLeft == null) e.lookLeft = r.x < e.x;
    if (e.boss) {
      if (e.id === 19 && !e.parts) prepareParts(e); // Previous 12-sector save.
      if (e.phase === 1 && e.hp <= e.max * 0.5) phaseTwo(e);
      if (e.id === 37) {
        const memory = e.memory ??= [];
        if (e.parts[0].hp && e.age >= (e.sampleAt || 0)) {
          e.sampleAt = e.age + 0.29;
          if (!memory.length || dist(memory.at(-1), r) >= 25) memory.push({ x: r.x, y: r.y });
          if (memory.length > (e.phase === 2 ? 6 : 4)) memory.shift();
        }
      }
      if (e.id === 39 && e.finalAt == null && e.hp <= e.max * 0.24) {
        e.finalAt = e.age;
        mazePop('最后一稿 · 墨迹收拢', 320, 72, '#ffda74');
        mazePulse(e.x, e.y, e.c, 96);
      }
    }
    if (e.wind > 0) {
      e.wind -= dt;
      if (e.wind <= 0) {
        e.guide = 0;
        e.rush = e.duration;
      }
    } else if (e.rush > 0) {
      const move = Math.min(e.rush, dt);
      mazeMove(e, e.vx * move, e.vy * move);
      e.rush -= move;
      if (e.rush <= 0) e.brakeAt = e.age;
      if (e.boss && index() === 7 && (e.trail -= dt) <= 0) {
        e.trail = 0.17;
        mark(e, e.x, e.y, 29, 0.75);
      }
    } else {
      drift(e, dt);
      if (!e.shard) {
        e.cd -= dt;
        e.warn = e.cd > 0 && e.cd < 0.33 ? e.cd : 0;
        if (e.cd <= 0) {
          e.turn++;
          if (e.beats) e.beats.length = 0;
          trackAttack(e);
          if (e.boss) bossAttack(e);
          else regularAttack(e);
        }
      }
    }
    e.distance = (e.distance || 0) + Math.hypot(e.x - oldX, e.y - oldY);
    if (e.age > 0.55 && dist(e, r) < e.rad + 10) mazeHurt(damage(e));
  }

  function moveBullet(o, dt) {
    o.age += dt;
    if (o.age > 6) return false;
    if (o.curve) {
      const a = o.curve * dt;
      const vx = o.vx * Math.cos(a) - o.vy * Math.sin(a);
      o.vy = o.vx * Math.sin(a) + o.vy * Math.cos(a);
      o.vx = vx;
    }
    const x = o.x + o.vx * dt,
      y = o.y + o.vy * dt;
    if (mazeFits(x, y, o.rad)) {
      o.x = x;
      o.y = y;
    } else {
      if (o.bounce < 1) return false;
      o.bounce--;
      const onX = !mazeFits(x, o.y, o.rad),
        onY = !mazeFits(o.x, y, o.rad);
      if (onX || !onY) o.vx *= -1;
      if (onY || !onX) o.vy *= -1;
    }
    if (dist(o, r) >= o.rad + 10) return true;
    mazeHurt(o.dmg);
    return false;
  }

  function detonate(h, dt) {
    if ((h.time -= dt) > 0) return true;
    if (h.dash) return false;
    const dx = (h.x2 ?? h.x) - h.x,
      dy = (h.y2 ?? h.y) - h.y;
    const t = clamp(((r.x - h.x) * dx + (r.y - h.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const x = h.x + dx * t,
      y = h.y + dy * t;
    if (Math.hypot(r.x - x, r.y - y) < h.rad + 10 && mazeHurt(h.dmg) && h.invoice && r.coins) {
      const fee = Math.min(3, r.coins);
      r.coins -= fee;
      mazePop('收租 −' + fee, r.x, r.y - 44, '#ffd15a');
    }
    mazePulse(x, y, h.c, h.rad);
    return false;
  }

  function mazeFoes(dt) {
    if (r.freeze > 0) return;
    for (const e of [...r.en]) if (!e.dead) advance(e, dt);
    r.missiles = r.missiles.filter((o) => moveBullet(o, dt));
    // 引爆可能触发反击并留下新的自爆圈。遍历快照，保留这一帧新增的预警。
    for (const h of [...r.haz]) {
      if (detonate(h, dt)) continue;
      const i = r.haz.indexOf(h);
      if (i >= 0) r.haz.splice(i, 1);
    }
  }

  return { mazeBosses, mazeSpawn, mazeFoes, mazeFoeDown, mazeWaypoint: route, mazeRingSpawn, mazeHitBossPart };
})();
