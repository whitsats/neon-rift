// Timing is sampled on the simulation clock. Drawing never advances the walk,
// attack or recovery, even if a frame is rendered twice or a save is resumed.
function trackFooting(dt, dx, dy) {
  const m = (r.motion ??= { stride: 0, vx: 0, vy: 0, speed: 0 });
  const d = Math.hypot(dx, dy);
  const dash = r.rollTime > 0;
  const speed = d && !dash && !r.air ? Math.min(1, d / (135 * dt)) : 0;
  if (speed) {
    m.stride += d / [64, 55, 53, 60, 67, 56, 54, 62][hero.i];
    m.vx = dx / d;
    m.vy = dy / d;
  }
  m.speed += (speed - m.speed) * (1 - Math.exp(-dt * (speed ? 23 : 17)));
  if (dash) {
    if (r.time - m.lastDash > 0.2 || !m.trail) m.trail = [];
    m.lastDash = r.time;
    const prev = m.trail[m.trail.length - 1];
    if (!prev || r.time - prev.t >= 0.032) {
      const dx = r.maze ? r.dashX : r.rd;
      m.trail.push({ t: r.time, x: r.x, y: r.y, left: dx ? dx < 0 : r.dir < 0, roll: r.rollTime });
      if (m.trail.length > 6) m.trail.shift();
    }
  }
}
function trackCast(e, skill = false) {
  const m = (r.motion ??= { stride: 0, vx: 0, vy: 0, speed: 0 });
  const pitch = Math.atan2((r.maze ? 1 : -1) * (e.y - r.y), Math.abs(e.x - r.x));
  m[skill ? 'cast' : 'shot'] = { t: r.time, left: e.x < r.x, pitch };
}
function trackAttack(e) {
  e.strikeAt = e.age;
  e.strikeLeft = r.x < e.x;
  e.strikeAngle = Math.atan2((r.maze ? 1 : -1) * (r.y - e.y), r.x - e.x);
}
function trackDefeat(e) {
  const life = e.boss ? 0.45 : e.elite || e.cap ? 0.36 : 0.27;
  r.fx.push({ fallen: { ...e }, x: e.x, y: e.y, left: r.x < e.x, max: life, life });
}
function bodySize(e) {
  if (r.maze) return e.rad * (e.boss || e.elite ? 3.06 : 2.88);
  return e.boss ? 57 : e.cap ? 43 : e.fake ? 20 : e.t === '自爆' ? 30 + Math.min(10, e.age * 3) : 31;
}

function heroFace(i) {
  if (i < 6) return '--y:'+i*20+'%;background-position:0 '+i*20+'%';
  return 'background:var(--persons2) 0 '+(i-6)*100+'% / 600% 200% no-repeat';
}

// Pivots and contours use the original 240 (hero) / normalized 160 (foe) atlas grid.
// Cache cropped transparent parts, never whole rendered animation frames.
const joints = (() => {
  const cache = new Map();
  function surface(w, h) {
    const el = document.createElement('canvas');
    el.width = Math.ceil(w);
    el.height = Math.ceil(h);
    return el;
  }
  function path(c, points) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
  }
  function rig(index, pose, cuts) {
    const person = pose != null;
    // Negative keys keep enemy parts distinct as the hero roster grows.
    const key = person ? index * 6 + pose : -1 - index;
    if (cache.has(key)) return cache.get(key);
    const large = !person && index >= 21;
    const extra = person && index >= 6;
    const tex = person ? (extra ? img.persons2 : img.persons) : large ? img.more : img.monsters;
    if (!tex.naturalWidth) return null;
    const n = person ? 240 : 160, dpi = large ? 1.5 : 1;
    const src = surface(n * dpi, n * dpi);
    const c = src.getContext('2d');
    const cols = person ? 6 : large ? 4 : 7;
    const k = person ? (extra ? index - 6 : index) * 6 + pose : large ? index - 21 : index;
    const w = tex.naturalWidth / cols, h = tex.naturalHeight / (extra ? 2 : person ? 6 : large ? 4 : 3);
    c.scale(dpi, dpi);
    c.drawImage(tex, (k % cols) * w + 1, Math.floor(k / cols) * h + 1, w - 2, h - 2, 0, 0, n, n);
    if (!person && index === 8) c.clearRect(0, 103, 5, 57);
    const parts = Object.create(null);
    for (const [name, x, y, polygon] of cuts) {
      let l = n, t = n, r = 0, b = 0;
      for (let j = 0; j < polygon.length; j += 2) {
        l = Math.min(l, polygon[j]); t = Math.min(t, polygon[j + 1]);
        r = Math.max(r, polygon[j]); b = Math.max(b, polygon[j + 1]);
      }
      const el = surface((r - l + 2) * dpi, (b - t + 2) * dpi);
      const g = el.getContext('2d');
      g.setTransform(dpi, 0, 0, dpi, (1 - l) * dpi, (1 - t) * dpi);
      path(g, polygon);
      g.clip();
      g.drawImage(src, 0, 0, n, n);
      c.globalCompositeOperation = 'destination-out';
      path(c, polygon);
      c.fill();
      parts[name] = { x, y, l: l - 1, t: t - 1, el, dpi };
    }
    parts.body = { x: n / 2, y: n / 2, l: 0, t: 0, el: src, dpi };
    cache.set(key, parts);
    return parts;
  }
  function draw(part, angle = 0, dx = 0, dy = 0, sx = 1, sy = 1, flash = 0) {
    if (!part) return;
    const { x, y, l, t, el, dpi } = part;
    const w = el.width / dpi, h = el.height / dpi;
    ctx.save();
    ctx.translate(x + dx, y + dy);
    if (angle) ctx.rotate(angle);
    ctx.scale(sx, sy);
    ctx.drawImage(el, l - x, t - y, w, h);
    if (flash > 0) {
      if (!part.light) {
        part.light = surface(el.width, el.height);
        const c = part.light.getContext('2d');
        c.drawImage(el, 0, 0);
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = '#fff6e4';
        c.fillRect(0, 0, el.width, el.height);
      }
      ctx.globalAlpha *= Math.min(1, flash);
      ctx.drawImage(part.light, l - x, t - y, w, h);
    }
    ctx.restore();
  }
  function oval(x, y, w, h, col, angle = 0) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x, y, a, b, width, col) {
    ctx.lineWidth = width;
    ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x,y); ctx.lineTo(a,b);
    ctx.stroke();
  }
  function star(x, y, rad, col, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4, d = (j % 2 ? 0.28 : 1) * rad;
      ctx.lineTo(d * Math.cos(a), d * Math.sin(a));
    }
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }
  function ease(x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  }
  return { rig, draw, oval, line, star, ease };
})();
