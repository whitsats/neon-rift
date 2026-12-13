// 半自动走位。短时间保持同一方向，决策时比较可走路线与闪避路线。
// 只预判已出现的弹幕、冲锋与地面预警，不读取敌人下一招。
const mazePilot = (() => {
  // 预判 0.24 秒，闪避还要多看一帧落点。两次决策之间需要玩家接管突发危险。
  const steps = 3,
    tick = 0.08;
  const dirs = Array.from({ length: 16 }, (_, i) => ({
    x: Math.cos((i * Math.PI) / 8),
    y: Math.sin((i * Math.PI) / 8),
  }));
  const stop = { x: 0, y: 0 };

  function focus() {
    const ordered = mazeMissionAim();
    if (ordered) return ordered;
    if (r.target && !r.target.dead && r.en.includes(r.target)) return r.target;
    let best,
      score = Infinity;
    for (const e of r.en) {
      if (e.dead) continue;
      const cost = Math.hypot(e.x - r.x, e.y - r.y) + (mazeSight(r, e) ? 0 : 170);
      if (cost < score) {
        best = e;
        score = cost;
      }
    }
    return best;
  }

  // 每个时间切片上的危险区。冷冻期间敌人和计时器都停止。
  function forecast() {
    const frames = [];
    for (let i = 1; i <= steps + 1; i++) {
      const t = Math.max(0, i * tick - (r.freeze || 0));
      const f = [];
      for (const e of r.en) {
        if (e.dead || e.age + t < 0.55) continue;
        const run = e.rush > 0 ? Math.min(t, e.rush) : e.wind > 0 ? clamp(t - e.wind, 0, e.duration) : 0;
        const x = e.x + (e.vx || 0) * run,
          y = e.y + (e.vy || 0) * run;
        if (Math.abs(x - r.x) < 230 && Math.abs(y - r.y) < 230)
          f.push({ x, y, rad: e.rad + 10, margin: e.wind > 0 || run ? 28 : 40 });
      }
      for (const o of r.missiles) {
        const x = o.x + o.vx * t,
          y = o.y + o.vy * t;
        if (Math.abs(x - r.x) < 190 && Math.abs(y - r.y) < 190)
          f.push({ x, y, rad: o.rad + 10, margin: 14 });
      }
      for (const h of r.haz) {
        if (h.dash || h.time > t || h.time <= t - tick) continue;
        f.push({
          x: h.x,
          y: h.y,
          dx: (h.x2 ?? h.x) - h.x,
          dy: (h.y2 ?? h.y) - h.y,
          rad: h.rad + 10,
          margin: 21,
        });
      }
      frames.push(f);
    }
    return frames;
  }

  function evaluate(u, dash, p, aim, via, frames, range, orbit) {
    let x = r.x,
      y = r.y,
      risk = 0,
      urgent = false;
    const inv = Math.max(r.inv || 0, dash ? 0.24 : 0);
    for (let i = 0; i < steps + Number(dash); i++) {
      const stride = (dash && i < 3 ? 400 : r.moveSpeed || 162) * tick;
      if (mazeFits(x + u.x * stride, y, 10)) x += u.x * stride;
      if (mazeFits(x, y + u.y * stride, 10)) y += u.y * stride;
      if ((i + 1) * tick <= inv) continue;
      const importance = 1 - i * 0.1;
      for (const h of frames[i]) {
        let dx = x - h.x,
          dy = y - h.y;
        if (h.dx || h.dy) {
          const alpha = clamp((dx * h.dx + dy * h.dy) / (h.dx * h.dx + h.dy * h.dy), 0, 1);
          dx -= alpha * h.dx;
          dy -= alpha * h.dy;
        }
        const gap = Math.hypot(dx, dy) - h.rad;
        if (gap < 0) {
          risk += 24 * importance;
          if (i < 3) urgent = true;
        } else if (gap < h.margin) risk += 3.5 * (1 - gap / h.margin) * importance;
      }
    }
    const travel = Math.hypot(x - r.x, y - r.y);
    const edge = Math.min(x, y, 640 - x, 400 - y);
    let score = -risk + Math.min(55, edge) * 0.036 + Math.min(68, travel) * 0.026;
    score += (p.x * u.x + p.y * u.y) * 1.45;
    if (via) {
      score -= Math.hypot(x - via.x, y - via.y) * 0.119;
    } else if (aim) {
      const dx = aim.x - x,
        dy = aim.y - y;
      score -= Math.abs(Math.hypot(dx, dy) - range) * 0.065;
      score += (u.y * dx - u.x * dy) * orbit * 0.004;
      if (!mazeSight({ x, y }, aim)) score -= 4.2;
    }
    return { u, score, urgent };
  }

  return function mazePilot(dt) {
    const p = (r.pilot ||= {});
    p.x ??= 0;
    p.y ??= 0;
    p.next = (p.next || 0) - dt;
    if (r.rollTime > 0 || p.next > 0) return { x: p.x, y: p.y };
    const point = mazeMissionPoint();
    const aim = point || focus();
    if (!aim && !r.haz.length && !r.missiles.length) return stop;
    p.next = 0.455;
    p.orbit ??= 1;
    if (p.prevX != null && Math.hypot(r.x - p.prevX, r.y - p.prevY) < 3) {
      p.orbit *= -1;
      p.x = p.y = 0;
    }
    p.prevX = r.x;
    p.prevY = r.y;
    let range = [140, 75, 216][r.stance] || 140;
    if (r.items?.includes('near')) range = Math.min(range, 96);
    else if (r.items?.includes('far') && r.stance !== 1) range = 272;
    if (point) range = point.order ? 3 : 34;
    const via = aim && !mazeSight(r, aim) ? mazeWaypoint({ x: r.x, y: r.y, rad: 10 }, aim) : null;
    const frames = forecast();
    const select = (dash) => {
      let best = point && !dash && mazeDist(r, point) < 40
        ? evaluate(stop, false, p, aim, via, frames, range, 0) : null;
      if (point?.order && best) best.score -= mazeDist(point, r) * 0.13;
      for (const u of dirs) {
        const path = evaluate(u, dash, p, aim, via, frames, range, point ? 0 : p.orbit);
        if (point?.order) path.score -= mazeDist(point, {
          x: r.x + u.x * 37, y: r.y + u.y * 37,
        }) * 0.13;
        if (!best || path.score > best.score) best = path;
      }
      return best;
    };
    let walk = select(false);
    if (walk.urgent && r.roll <= 0 && !(r.inv > 0)) {
      const dodge = select(true);
      if (dodge.score > walk.score) {
        walk = dodge;
        mazeDash(walk.u.x, walk.u.y);
      }
    }
    p.x = walk.u.x;
    p.y = walk.u.y;
    return walk.u;
  };
})();
