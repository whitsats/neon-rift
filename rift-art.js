// Shared drawing primitives for the fifth act. Coordinates are relative to
// each joint. No animation advances here, including in portraits and replays.
const { drawRiftBoss, mazeDrawBossParts } = (() => {
  const tau = Math.PI * 2, ink = '#180e38', gold = '#ffce4e', light = '#fff5bf';
  function painter(c) {
    // A pair is a vertex, six values are a cubic segment.
    function path(fill, edge, width, x, y, ...points) {
      c.beginPath();
      c.moveTo(x, y);
      for (let i = 0; i < points.length;) {
        if (Array.isArray(points[i])) c.bezierCurveTo(...points[i++]);
        else c.lineTo(points[i++], points[i++]);
      }
      if (fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      }
      if (width) {
        c.strokeStyle = edge;
        c.lineWidth = width;
        c.stroke();
      }
    }
    function disc(x, y, w, h, color, width = 0, edge = ink, tilt = 0) {
      c.beginPath();
      c.ellipse(x, y, w, h, tilt, 0, tau);
      c.fillStyle = color;
      c.fill();
      if (width) {
        c.lineWidth = width;
        c.strokeStyle = edge;
        c.stroke();
      }
    }
    const shape = (color, ...p) => path(color, ink, 3.6, ...p);
    const fill = (color, ...p) => path(color, '', 0, ...p);
    const line = (color, width, ...p) => path(null, color, width, ...p);
    const glint = (x, y, s, color = '#fff') =>
      fill(color, x, y-s, x+s*0.2, y-s*0.2, x+s, y, x+s*0.2, y+s*0.2,
        x, y+s, x-s*0.2, y+s*0.2, x-s, y, x-s*0.2, y-s*0.2);
    return { c, disc, shape, fill, line, glint };
  }

  function ray({c, shape, fill, line, disc, glint}, e, a, wave) {
    const glow = a.hot ? '#ff89cd' : '#64fff7';
    const steel = a.hot ? '#7435ae' : '#3267c6';
    const tail = Math.sin(wave*0.81)*19;
    const push = 9*a.load - 11*a.release - 14*a.rush;
    const broken = e.parts && !e.parts[0].hp;
    if (!broken) {
      const spine = [-37,52,tail+46,49,tail+14,68];
      line(ink, 9, 0, 20, spine);
      line(glow, 4, 0, 20, spine);
      shape(steel, tail+16,60, tail+21,70, tail+4,74);
      glint(tail+13,68,7,glow);
    }
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side,1);
      // The fin root rolls before the wingtip follows through.
      const end = -43 + 15*Math.sin(wave-0.7+side*0.2) - push;
      const bend = 13*Math.sin(wave+0.54) + push*0.4;
      shape(steel, 9,-24, [43,-11+bend,60,end+11,75,end],
        [67,end+47,46,17+bend,41,38], 28,28, 20,42, 5,17);
      fill('#191c65', 12,2, [42,14+bend,56,end+30,68,end+17],
        [50,11+bend,43,14+bend,40,33], 28,23, 21,35);
      fill(glow, 21,-17, [40,-12+bend,61,end+11,71,end+6],
        60,end+20, 45,-3+bend, 27,-8+bend);
      fill('#ffffff', 29,-15+bend*0.5, 46,-14+bend, 39,-10+bend);
      line(glow, 2.5, 16,9, 30,13+bend*0.5, 45,6+bend, 48,-1+bend);
      disc(46,5+bend,3.5,3.5,glow);
      disc(39,19+bend*0.4,2,2,glow);
      // Forward horns bend back while charging.
      c.translate(15,-18);
      c.rotate(a.load*0.23 - a.release*0.17);
      shape(steel,-6,0, 0,-12, [12,-15,14,-30,9,-43],
        [33,-33,23,-3,11,7]);
      fill(glow,10,-8, [20,-16,21,-23,14,-36], [25,-24,22,-15,17,-10]);
      c.restore();
    }
    shape('#151949', 0,-39, 23,-23, 29,0, 20,15, 13,29, 0,39,
      -13,29, -20,15, -29,0, -23,-23);
    fill(steel,-26,-4, -20,-21, 0,-36, 20,-21, 26,-4, 14,-10, 0,2, -14,-10);
    fill('#7fbeff',-15,-23, 0,-36, 18,-21, 0,-28);
    fill(glow,0,-30, 8,-19, 0,-11, -8,-19);
    glint(0,-19,7);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side,1);
      fill(glow,5,6, 24,-4, [23,11,13,17,5,6]);
      disc(13,6,2.2,5,ink);
      disc(11,3,1.8,1.8,'#fff');
      line(steel,3.7,3,19,13,16);
      line(glow,2,3,25,10,22);
      c.restore();
    }
    if (a.rush || a.release > 0.5) glint(0,-21,18,glow);
  }

  function puppeteer({c, shape, fill, line, disc, glint}, e, a, wave) {
    const red = a.hot ? '#ff3f49' : '#e72a72';
    const pink = a.hot ? '#ffac55' : '#ff94c9';
    const wink = Math.sin(wave);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side,1);
      const broken = e.parts && !e.parts[side < 0 ? 0 : 1].hp;
      const lift = 5*Math.sin(wave+side) - 14*a.load + 10*a.release + 6*a.impact;
      const x = 54 - 7*a.load + 5*a.release;
      const y = -6 + lift + (broken ? 9 : 0);
      // Jointed porcelain arms carry actual marionettes until a spool breaks.
      line(ink, 14, 16,11, 32,24, x,y);
      line('#913456', 8, 16,11, 32,24, x,y);
      disc(32,24,7,7,gold,3);
      line(ink, 8, x-14,y+3, x+14,y-3);
      line(gold, 3, x-14,y+3, x+14,y-3);
      if (!broken) {
        const d = 6*Math.sin(wave-0.5+side);
        const h = 42 + 0.55*lift;
        line(light,1.8, x-12,y+3, x+d-8,h+8);
        line(light,1.8, x+11,y-3, x+d+8,h+6);
        disc(x+d,h+7,9,11,'#81388f',3);
        disc(x+d,h,10,10,light,3);
        disc(x+d-3,h,2,4,ink);
        disc(x+d+3,h,2,4,ink);
      } else line('#ffe5c3',1.9, x+9,y-2, x+11,y+11, x+5,y+17);
      disc(x,y-3,9,8,'#ffebc9',3);
      for (let i=-1; i<=1; i++) disc(x+i*5,y+1,3.1,5,'#fff1d6',1.3);
      c.restore();
    }
    shape('#7530a4',-19,6, 19,6, 20,34, 32,56, 17,52, 10,62, 0,55, -18,63, -29,54, -18,32);
    fill(red,-14,14, 10,13, -9,53, -24,54, -15,37);
    shape(red,-26,11, -15,32, 0,23, 14,32, 26,11);
    disc(0,28,6,6,gold,2.8);
    disc(0,27,3,3,light);
    c.save();
    c.rotate(wink*0.08 - 0.15*a.load + 0.23*a.release);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      const y = -34+5*Math.sin(wave+side)+4*a.release;
      shape(side < 0 ? red : '#8033b3', -8,-28,
        [14,-87,56,-64,62,y], [41,y-14,35,-28,28,-16]);
      fill(side < 0 ? pink : '#ca82fb', 6,-38, [21,-68,50,-59,55,y-11],
        [43,y-19,29,-55,25,-39], 20,-46);
      disc(61,y,8,8,gold,3);
      glint(60,y-2,6);
      c.restore();
    }
    disc(0,-12,35,33,'#661547',4);
    shape('#ffe8cc', -31,-22, 0,-27, 31,-22, 27,0,
      [18,23,-18,22,-27,0]);
    fill('#321530',0,-25, 29,-21, 24,-1, [19,11,12,14,0,15]);
    fill(red,-21,-13, -12,-22, -5,-11, -13,2);
    disc(-13,-10,4.8,7,ink);
    disc(-14,-13,2,2,'#fff');
    glint(13,-10,11,light);
    line(ink,3,-10,3, [-7,8,-2,9,2,8]);
    line(light,2.5,0,8, [5,8,9,5,11,0]);
    shape(gold,-8,-25, 0,-38, 8,-25, 0,-16);
    glint(0,-26,6);
    c.restore();
  }

  function judge({c, shape, fill, line, disc, glint}, e, a, wave) {
    const final = e.finalAt != null, amber = final ? '#ff4c36' : a.hot ? '#ff8025' : gold;
    const paper = final ? '#ffba72' : '#fff2cf', fire = a.hot ? '#ffece4' : '#ff513c';
    const beat = Math.sin(wave);
    disc(0,-12,47,47,'#371438',4,ink);
    disc(0,-12,44,44,'#38173f',3.5,amber);
    for (let i=0; i<20; i++) {
      const t = i*tau/20 + e.age*(final ? -1.5 : 0.42);
      const d = i%5 ? 41 : 51;
      line(amber,i%5 ? 2.4 : 4,36*Math.cos(t),36*Math.sin(t)-12,d*Math.cos(t),d*Math.sin(t)-12);
    }
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      c.translate(22,13);
      // Splayed quills fold down on the actual strike beats.
      const impact = Math.max(a.release, a.impact);
      c.rotate(0.12*beat - 0.19*a.load + 0.31*impact);
      for (let j=0; j<3; j++) {
        c.save();
        c.rotate(0.42*j);
        const h = -49+6*j+4*Math.sin(wave+j*0.74);
        shape(j===0 ? amber : paper, -3,1, [8,-26,39,h+16,48,h],
          45,h+22, 35,h+32, 40,h+31, [29,12,14,12,0,15]);
        fill(j ? '#cf8239' : '#dd4d1e', 1,9, 42,h+13, 34,h+26, 18,7);
        c.restore();
      }
      c.restore();
    }
    shape('#491b43',-29,-11,-19,29,0,50,19,29,29,-11);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      shape(amber,-3,-27, 23,-29, 38,-41, 32,-13, 35,-10, 25,9, 9,16, -3,3);
      fill(paper,0,-20, 25,-21, 31,-30, 27,-9, 23,3, 10,10, 0,2);
      fill(ink,1,-5, 29,-19, 23,-2, 14,5);
      disc(15,-6,5.4,5.4,fire);
      glint(15,-6,4,light);
      c.restore();
    }
    shape(amber, -20,-26, -26,-54, -10,-43,0,-68,10,-43,26,-54,20,-26,0,-14);
    fill(light,-17,-31,-20,-43,-9,-35, 0,-58, 9,-35,20,-43,17,-31,0,-21);
    shape('#e54338',-7,-32, 0,-44,7,-32,0,-22);
    glint(0,-34,6);
    shape(amber,-7,1, 0,-8,7,1,0,19);
    c.save();
    c.translate(0, 35 - a.load*7 + a.release*5);
    // Open illuminated manuscript.
    shape('#8c243c',-43,-10,0,-4,43,-10,40,24,0,31,-40,24);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,1);
      shape(paper,0,-1, [10,-13,22,-10,38,-13],35,19, [16,19,10,19,0,27]);
      for (let j=0; j<3; j++) line('#b76e33',2.5,9,3+j*6,30,-1+j*6);
      c.restore();
    }
    if (!e.parts || e.parts[0].hp) {
      disc(0,16,10,10,'#c32142',3,amber);
      glint(0,16,7,light);
    }
    c.restore();
  }

  function drawRiftBoss(c, id, x, y, size, e={age:0}, actions={}, left=true) {
    const a = { load:0, release:0, flash:0, rush:0, heat:0, impact:0, exit:0, ...actions };
    const wave = e.age * (a.hot ? 6.5 : 4.6);
    const art = painter(c);
    c.save();
    c.lineJoin = c.lineCap = 'round';
    c.translate(x,y);
    c.scale((left ? 1 : -1)*size/160,size/160);
    if (a.exit) {
      c.rotate(a.exit);
      c.scale(1-a.exit*0.7,1-a.exit*0.84);
    }
    c.translate(4*a.flash, Math.sin(wave)*3 + 6*a.load - 8*a.release);
    c.rotate(0.032*Math.sin(wave*0.5) + 0.08*a.flash);
    if (id===37) ray(art,e,a,wave);
    if (id===38) puppeteer(art,e,a,wave);
    if (id===39) judge(art,e,a,wave);
    if (a.flash) {
      c.globalAlpha *= a.flash;
      art.glint(-16,-4,33);
      art.glint(27,8,18);
    }
    c.restore();
  }

  function mazeDrawBossParts(c, e) {
    const {disc, line, shape, glint} = painter(c);
    c.save();
    c.lineJoin = c.lineCap = 'round';
    let prev;
    for (const p of e.memory || []) {
      if (prev) line('#73fff960',1.5,prev.x,prev.y,p.x,p.y);
      disc(p.x,p.y,6,6,'#7df4ff39',1.2,'#73fff9');
      disc(p.x,p.y,2,2,'#effffc');
      prev = p;
    }
    for (const p of e.parts) {
      if (!p.hp) continue;
      const dx = p.x-e.x, dy = p.y-e.y;
      const drift = 9*Math.sin(e.age*4);
      line(e.c+'83', 1.7, e.x,e.y,
        [e.x+dx*0.3,e.y+dy*0.3-drift,p.x-dx*0.3,p.y-dy*0.3+drift,p.x,p.y]);
      c.save();
      c.translate(p.x,p.y);
      const flash = e.age-(p.hitAt ?? -1) < 0.16;
      const edge = flash ? '#fff' : gold;
      disc(0,0,17,17,flash ? '#875552' : '#1c1643',1.7,edge);
      for (let j=0; j<4; j++) {
        line(edge,2.2,-17,-11,-17,-17,-11,-17);
        c.rotate(tau/4);
      }
      if (e.id===19) {
        disc(0,0,12,12,'#7b2537',1.8,'#ffedaf');
        c.save();
        c.rotate(Math.floor(e.age*5)*tau/12);
        line('#fff',2,0,-10,0,3);
        disc(0,0,3,3,gold);
        c.restore();
      } else if (e.id===37) {
        shape(e.c,0,-13,10,0,0,13,-10,0);
        glint(-2,-2,8);
      } else if (e.id===38) {
        disc(0,0,7,10,e.c);
        for (let j=-1; j<=1; j++) line(light,1.2,-6,j*4+1,6,j*4-1);
        for (const s of [-1,1]) line(gold,3.6,-9,9*s,9,9*s);
      } else {
        disc(0,0,10,10,'#c32142',2,gold);
        glint(0,0,8,light);
      }
      for (let i=0; i<p.max; i++) {
        const x = (i-(p.max-1)/2)*11;
        line(ink,6,x-3,22,x+3,22);
        line(i < p.hp ? light : '#69516a',3.4,x-3,22,x+3,22);
      }
      c.font = 'bold 11px sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 3;
      c.strokeStyle = ink;
      c.fillStyle = light;
      c.strokeText(p.name,0,-23);
      c.fillText(p.name,0,-23);
      c.restore();
    }
    c.restore();
  }
  return { drawRiftBoss, mazeDrawBossParts };
})();
