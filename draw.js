const img = {};
for (const [k, v] of Object.entries(assets)) {
  const src = v;
  img[k] = new Image();
  img[k].src = src;
  document.documentElement.style.setProperty('--' + k, 'url(' + src + ')');
}
const cvs = $('game');
let ctx = cvs.getContext('2d');
let W, H, scale, base, px;
function resize() {
  W = innerWidth;
  H = innerHeight;
  px = Math.min(2, devicePixelRatio || 1);
  cvs.width = W * px;
  cvs.height = H * px;
  scale = Math.min(W / 378, H / 335, 3.2);
  base = H * 0.66;
}
window.addEventListener('resize', resize);
const pos = (i) => (i % 2) * 100 + '% ' + Math.floor(i / 2) * 50 + '%';
function setBackground() {
  $('scenery').style.backgroundPosition = pos(area(r.n));
}

function rect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
}
function txt(t, x, y, c = '#fff', sz = 8, align = 'center') {
  ctx.textAlign = align;
  ctx.font = 'bold ' + Math.max(sz, (sz < 6.8 ? 8 : 10.5) / scale) + 'px "Microsoft YaHei",sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.7;
  ctx.strokeStyle = '#0a0b23';
  ctx.strokeText(t, x, y);
  ctx.fillStyle = c;
  ctx.fillText(t, x, y);
}
function circle(x, y, r, c, fill = false) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = ctx.fillStyle = c;
  if (fill) ctx.fill();
  else {
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}
function blit(k, col, row, cols, rows, x, y, s, flip = false, w = s) {
  let im = img[k];
  if (!im.naturalWidth) return;
  let sw = im.naturalWidth / cols,
    sh = im.naturalHeight / rows;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, sw * col + 1, sh * row + 1, sw - 2, sh - 2, -w / 2, -s, w, s);
  ctx.restore();
}
function mobPic(id, x, y, s, flip = false) {
  if (id >= 40) return drawSummitFoe(ctx, id, x, y, s, r.time, null, flip);
  let j = id < 21 ? id : id - 21,
    c = id < 21 ? 7 : 4;
  blit(id < 21 ? 'monsters' : 'more', j % c, Math.floor(j / c), c, id < 21 ? 3 : 4, x, y, s, flip);
}
function platform(f, y, active) {
  let x = f.x - f.w / 2,
    w = f.w,
    h =
      f.n % 10 === 0
        ? '#ff73bc'
        : f.type === 'elite'
          ? '#ffbd55'
          : f.type === 'move'
            ? '#b09bff'
            : '#57eeff';
  if (!active) ctx.globalAlpha = f.n < r.n ? 0.48 : 0.7;
  ctx.shadowBlur = active ? 14 : 6;
  ctx.shadowColor = h;
  rect(x, y, w, 2, h);
  ctx.shadowBlur = 0;
  rect(x, y + 2, w, 8, '#0d0d2c');
  rect(x + 4, y + 10, w - 8, 2, '#16132c');
  rect(x + 2, y + 2, w - 4, 2, '#485494');
  rect(x + 2, y + 5, w - 4, 1, '#272454');
  for (let j = 12; j < w - 12; j += 20) {
    rect(x + j, y + 4, 2, 4, '#0f0f2d');
    rect(x + j + 3, y + 6, 9, 1, '#3e4072');
  }
  for (let a of [x + 1, x + w - 12]) {
    rect(a, y + 2, 11, 7, '#5b619a');
    rect(a + 2, y + 3, 7, 5, '#191a3e');
    rect(a + 3, y + 4, 5, 2, h);
  }
  rect(f.x - 12, y + 3, 24, 9, '#10142d');
  txt(f.n + 'F', f.x, y + 10, h, 6.5);
  ctx.globalAlpha = 1;
}
function draw() {
  if (r?.maze) return mazeDraw();
  if (!r) return;
  ctx.setTransform(px, 0, 0, px, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.translate(W / 2, base);
  ctx.scale(scale, scale);
  const Y = (v) => r.cam - v;
  const region = summitRegion(r.n);
  if (region) drawSummitSky(region);
  if (r.hit > 0) {
    ctx.globalAlpha = r.hit * 0.6;
    rect(-W / scale, -H / scale, (W * 2) / scale, (H * 2) / scale, '#ff265c');
    ctx.globalAlpha = 1;
  }
  if (r.stage === 'relay') drawRelay();
  else for (const f of r.floors) {
    let y = Y(f.y);
    if (y < -base / scale - 20 || y > (H * 0.35) / scale) continue;
    platform(f, y, f.n === r.n);
    if (f.n > r.n && f.n <= r.n + 3) {
      if (f.n === r.n + 1 && r.tower.routes.length) continue;
      if (f.type === 'boss') mobPic(bossAt(f.n), f.x, y - 2, 38);
      else if (f.type === 'elite') txt('◆ 变异试炼 ◆', f.x, y - 9, '#ffdf73', 9);
      else if (f.n % 5 === 3) towerGem(f.x, y - 15, 9, false);
      else if (f.n % 5 === 4) txt('守台 · ' + (1+towerWaves(f.n)) + ' 波', f.x, y - 9, '#ffb994', 9);
      else {
        for (let i of [-1, 0, 1]) {
          let a = y - 11 - Math.sin(r.time * 3 + i) * 2;
          circle(f.x + i * 17, a, 3.5, '#e49036', true);
          circle(f.x + i * 17, a - 1, 3, '#ffe688', true);
          rect(f.x + i * 17 - 1, a - 3, 2, 4, '#f5a035');
        }
      }
    }
  }
  const fy = Y(r.n * 80),
    y = Y(r.y),
    x = r.x;
  if (r.stage !== 'relay') drawTowerField(fy);
  if (r.spark) {
    let z = r.spark,
      xx = z.x,
      yy = fy - 13 + 2 * Math.sin(4 * r.time);
    txt('◆', xx, yy, z.kind === '金币' ? '#ffe272' : z.kind === '经验' ? '#68f5ff' : '#75ffad', 13);
    txt(z.kind, xx, yy + 9, '#fff', 6);
  }
  for (const o of r.haz) {
    let frac = 1 - o.time / o.max;
    rect(o.x - o.rad, fy - 62, o.rad * 2, 62, '#ff2f6c42');
    rect(o.x - o.rad, fy - 4, o.rad * 2, 4, '#fb4081');
    rect(o.x - o.rad, fy - 4, o.rad * 2 * frac, 3, '#fff3ab');
    txt('! ' + o.type, o.x, fy - 49, '#ffb1b1', 8);
  }
  for (const o of r.fx) if (o.fallen) creatures.defeat(o,Y(o.y));
  for (const e of r.en) {
    if (e.dead || r.stage === 'relay') continue;
    let size = bodySize(e), ey = fy - 1;
    if (e.wind > 0) {
      rect(floor().x - floor().w / 2, fy - 7, floor().w, 7, '#f3436799');
      txt('⚠ 起跳', 0, fy - 12, '#fff094', 10);
    }
    if (e.beacon && r.lamp) {
      towerGem(e.x,ey-size-13,6);
      towerLine([r.x,y-20,e.x,ey-size/2],'#ffda7866',1.2);
    }
    if (e.fake) ctx.globalAlpha = 0.58;
    if (e.plates) drawTowerArmor(e, ey, size);
    creatures.enemy(e,e.x,ey,size);
    ctx.globalAlpha = 1;
    if (e.guard > 0) {
      circle(e.x, ey - size / 2, size * 0.57, '#ffbe51');
      txt('转阶段', e.x, ey - 22, '#ffde70', 10);
    }
    if (r.freeze > 0) circle(e.x, ey - size / 2, size * 0.56, '#afffff');
    if (r.target === e) txt('▼', e.x, ey - size - 19, '#fff16b');
    rect(e.x - 18, ey - size - 4, 36, 3, '#101333');
    rect(e.x - 18, ey - size - 4, 36 * clamp(e.hp / e.max, 0, 1), 3, e.mods.length ? '#ffcc5a' : '#fe5481');
    if (!e.boss && !e.cap)
      txt(
        (e.fake ? '小' : '') + mobs[e.id][0],
        clamp(e.x, -133, 133),
        ey - size - 7,
        e.mods.length ? '#ffde70' : '#ffe1ed',
        7.4,
      );
    if (e.mods.length) txt(e.mods.join(' · '), clamp(e.x, -115, 115), ey - size - 19, '#ffc760', 7);
    if (e.age < 1.05 && !e.fake && !e.cap && !e.boss && r.en.length === 1)
      txt(mobs[e.id][2], clamp(e.x, -108, 108), ey - size - 30, '#fff', 7);
  }
  const a = r.air, actorSize = scale < 1.35 ? 48 : 40;
  const gate = r.stage !== 'relay' && r.tower.routes.length ? floor(r.n+1) : null;
  if (gate && a) drawTowerGates(gate, Y(gate.y));
  drawTowerAir(x,y,fy);
  actors.trail(x,y,actorSize);
  if (r.clone > 0) {
    ctx.globalAlpha = 0.5;
    actors.companion(hero.i,x-22*r.dir,y-5,36,(r.pose||0)/0.38,r.dir<0,1);
    ctx.globalAlpha = 1;
  }
  if (r.pet >= 0)
    actors.companion(
      r.pet,
      x + (x > 0 ? -31 : 31),
      y - 13 + Math.sin(r.time * 3) * 3,
      27,
      (r.petPose||0)/0.45,
      r.dir < 0,
    );
  actors.player(x,y,actorSize);
  if (r.shield) circle(x, y - 18, 23, '#70fafaad');
  if (r.hit > 0) {
    for (let i = 0; i < 9; i++) {
      let a = i * 2.4,
        dist = 16 + (0.23 - r.hit) * 90;
      rect(x + Math.cos(a) * dist, y - 17 + Math.sin(a) * dist, 2, 2, '#ff769c');
    }
  }
  if (r.burst > 0) {
    let u = 1 - r.burst / 0.62,
      flair = ['❄', '≈', '✦', '▤', '✧', '☾', '♫', '☼'][hero.i];
    ctx.globalAlpha = 1 - u;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + u * 1.6;
      txt(flair, x + Math.cos(a) * (19 + 40 * u), y - 18 + Math.sin(a) * (19 + 30 * u), hero.c, 8);
    }
    ctx.globalAlpha = 1;
  }
  if (r.rollTime > 0) {
    for (let i = 1; i <= 5; i++) {
      ctx.globalAlpha = 1 - i * 0.16;
      rect(x - 10 * i * r.rd, y - 5 - i * 3, 12, 1.8, hero.c);
    }
    ctx.globalAlpha = 1;
  }
  if (r.charge) circle(x, y - 20, 26 - r.charge.t * 12, '#ffcf7e');
  if (r.beam > 0) {
    ctx.globalAlpha = r.beam / 0.37;
    rect(-184, fy - 25, 368, 16, '#ffbe6599');
    rect(-184, fy - 21, 368, 7, '#fff9c4');
    ctx.globalAlpha = 1;
  }
  if (r.bee > 0)
    for (let i = 0; i < 2 + count('u40'); i++)
      txt(
        '✦',
        x + Math.cos(r.time * 4 + i * 3) * 28,
        y - 27 + 10 * Math.sin(r.time * 4 + i * 3),
        '#dfadff',
        14,
      );
  for (let o of r.missiles) {
    if (o.letter || o.pie) {
      drawSummitMissile(o, Y(o.y));
      continue;
    }
    circle(o.x, Y(o.y), 6, '#ff3762', true);
    circle(o.x, Y(o.y), 3.6, '#fff4b5', true);
  }
  for (let o of r.shots)
    if (o.delay <= 0) {
      if (o.skill) {
        let a = Math.atan2(o.e.y + 14 - o.y, o.e.x - o.x);
        for (let i = 1; i <= 4; i++) {
          ctx.globalAlpha = 0.7 - i * 0.14;
          circle(o.x - Math.cos(a) * i * 4, Y(o.y - Math.sin(a) * i * 4), 5 - i, o.col, true);
        }
        ctx.globalAlpha = 1;
      }
      circle(o.x, Y(o.y), o.skill ? 5 : 3, o.col, true);
      circle(o.x, Y(o.y), 1.7, '#fff', true);
    }
  for (let o of r.fx) {
    if (o.fallen) continue;
    ctx.globalAlpha = Math.min(1, o.life * 2);
    if (o.text)
      txt(
        o.text,
        clamp(o.x, -132, 132),
        Y(o.y) - (0.94 - o.life) * 29,
        o.c,
        (o.big ? 10 : 8) * clamp(1.5 / scale, 1, 1.22),
      );
    else circle(o.x, Y(o.y), Math.max(0.1, o.rad * (1 - o.life / 0.4)), o.c);
    ctx.globalAlpha = 1;
  }
  if (gate && !a) drawTowerGates(gate, Y(gate.y));
}
let prev = 0,
  uiTime = 0;
function loop(now) {
  if (pending && now > pending.at) {
    let fn = pending.fn;
    pending = null;
    fn();
  }
  const dt = clamp((now - prev) / 1000, 0, 0.09);
  prev = now;
  if (r && !modal && !r.ended) {
    let t = dt * speed;
    while (t > 0 && !modal && !r.ended) {
      let d = Math.min(t, 1 / 75);
      if (r.maze) mazeStep(d); else step(d);
      t -= d;
    }
    draw();
    if (now > uiTime) {
      updateHUD();
      uiTime = now + 75;
    }
  }
  if (scene) tickScene(now);
  music();
  if (modal === 'codex') gallery.tick(dt);
  requestAnimationFrame(loop);
}
