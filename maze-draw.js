// The plate, engraved tiles, lights and outer wall are cached at one pixel per
// world unit. Characters, warning areas, shots and type stay at display DPI.
const mazeDraw = (() => {
  const tau = Math.PI * 2,
    ink = '#090a20';
  // Tile, deep shadow, steel, running light, secondary light, sector insignia.
  const sectors = [
    ['#272448', '#100f30', '#655a9d', '#58edff', '#ff6fd1', 'bolt'],
    ['#133247', '#091628', '#386889', '#66ffdf', '#3694ff', 'wave'],
    ['#432b3c', '#201426', '#865769', '#ffe08a', '#f68361', 'hour'],
    ['#42203e', '#21102a', '#995377', '#ff9b69', '#fc73a6', 'flower'],
    ['#28365a', '#121937', '#7c89bc', '#aaffff', '#f7c66e', 'crown'],
    ['#262756', '#100e35', '#6660b1', '#a597ff', '#7cffff', 'moon'],
    ['#2c243b', '#130d20', '#604565', '#f45b93', '#8d86fb', 'power'],
    ['#1d344e', '#0b1331', '#43729b', '#bdeaff', '#5497ff', 'flake'],
    ['#382c37', '#181325', '#846357', '#ffc574', '#f75f6c', 'time'],
    ['#362039', '#160d26', '#733f65', '#ff6950', '#ffa850', 'mask'],
    ['#292346', '#100c2d', '#695496', '#de92ff', '#789aff', 'eye'],
    ['#382237', '#130a20', '#8a4763', '#ffce72', '#ff305f', 'sun'],
    ['#103441', '#081a2e', '#33788c', '#61fff1', '#60acff', 'echo'],
    ['#3a1b37', '#190c26', '#9d5078', '#ff689c', '#cfabff', 'strings'],
    ['#352c37', '#21121e', '#97664b', '#ffd66b', '#ff775e', 'letter'],
  ];
  // Center inlays are drawn in the same coarse grid as the metalwork.
  const insignia = {
    echo: [
      '.....##.....','....####....','#..######..#','############',
      '.##########.','...######...','....#.##....','......#.....','.......##...',
    ],
    strings: [
      '######.#####','.#...##...#.','.#...##...#.','.#...##...#.',
      '.#..####..#.','.##########.','....####....','...##..##...','..##....##..',
    ],
    letter: [
      '############','##........##','#.##....##.#','#...####...#',
      '#...####...#','#.##....##.#','##........##','############',
    ],
    bolt: [
      '....####',
      '...####.',
      '..####..',
      '.####...',
      '########',
      '...####.',
      '..####..',
      '..###...',
      '.##.....',
      '#.......',
    ],
    wave: [
      '......####..',
      '....###..##.',
      '...###....##',
      '..####...##.',
      '..####......',
      '.######....#',
      '###.####..##',
      '##...######.',
      '.....####...',
    ],
    hour: [
      '#########',
      '.##...##.',
      '.#######.',
      '..#####..',
      '...###...',
      '....#....',
      '...#.#...',
      '..#.#.#..',
      '.#######.',
      '#########',
    ],
    flower: [
      '....###....',
      '...#####...',
      '...#####...',
      '###.###.###',
      '####.#.####',
      '###.....###',
      '.###.#.###.',
      '..##...##..',
      '.####.####.',
      '.####.####.',
      '..##...##..',
    ],
    crown: [
      '.....#.....',
      '....###....',
      '#....#....#',
      '##..###..##',
      '###.###.###',
      '###########',
      '.####.####.',
      '.#########.',
      '...........',
      '.#########.',
    ],
    moon: [
      '...#####..',
      '..####....',
      '.####.....',
      '####....#.',
      '####...###',
      '####....#.',
      '#####.....',
      '.#####...#',
      '..#######.',
      '....###...',
    ],
    power: [
      '....##....',
      '..#.##.#..',
      '.##.##.##.',
      '##..##..##',
      '##..##..##',
      '##......##',
      '##......##',
      '.##....##.',
      '..######..',
      '....##....',
    ],
    flake: [
      '.....#.....',
      '..#..#..#..',
      '...#.#.#...',
      '.#..###..#.',
      '..#..#..#..',
      '###########',
      '..#..#..#..',
      '.#..###..#.',
      '...#.#.#...',
      '..#..#..#..',
      '.....#.....',
    ],
    time: [
      '...#####...',
      '..##...##..',
      '###..#..##.',
      '###..#...##',
      '###..#...##',
      '.....###.##',
      '.........##',
      '.##.....##.',
      '..##...##..',
      '...#####...',
    ],
    mask: [
      '##.......##',
      '.##.....##.',
      '.#########.',
      '#####.#####',
      '.##.###.##.',
      '..##.#.##..',
      '.#..###..#.',
      '..##...##..',
      '...#.#.#...',
      '....###....',
    ],
    eye: [
      '.....#.....',
      '..#.....#..',
      '...#####...',
      '.##..#..##.',
      '##..###..##',
      '.##..#..##.',
      '...#####...',
      '..#.....#..',
      '.....#.....',
    ],
    sun: [
      '.....#.....',
      '.#...#...#.',
      '..#.###.#..',
      '...#...#...',
      '..#.....#..',
      '###.....###',
      '..#.....#..',
      '...#...#...',
      '..#.###.#..',
      '.#...#...#.',
      '.....#.....',
    ],
  };
  function stamp(g, rows, x, y, size, colors) {
    const l = Math.round(x - rows[0].length * size * 0.5),
      t = Math.round(y - rows.length * size * 0.5);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = colors[row[i]];
        if (!color) continue;
        g.fillStyle = color;
        g.fillRect(l + i * size, t + j * size, size, size);
      }
    });
  }
  function aura(g, x, y, radius, color) {
    const light = g.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, 'transparent');
    g.fillStyle = light;
    g.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }
  function stroke(g, x, y, x2, y2, color, width) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.stroke();
  }
  function ring(g, x, y, rad, color, width, from = 0, to = tau) {
    g.beginPath();
    g.arc(x, y, rad, from, to);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function plate(g, x, y, w, h, c, step = 3) {
    g.fillStyle = c;
    g.fillRect(x + step, y, w - step * 2, h);
    g.fillRect(x, y + step, w, h - 2 * step);
  }
  let back, lastRoom, lastSector;
  function backdrop(p) {
    if (back && lastRoom === r.room && lastSector === r.sector) return back;
    lastRoom = r.room;
    lastSector = r.sector;
    back ||= document.createElement('canvas');
    back.width = 692;
    back.height = 452;
    const g = back.getContext('2d');
    g.translate(26, 26);
    const [floor, shade, metal, main, alt, glyph] = p;
    const box = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    // Visual noise must never advance the run's RNG.
    let seed = (r.sector * 101 + r.doors.length * 79 + r.blocks.length * 17 + r.room.kind.length) | 0;
    const roll = (n) => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) % n;
    plate(g, -24, -23, 688, 449, ink, 13);
    plate(g, -22, -21, 684, 442, metal, 11);
    plate(g, -21, -19, 682, 439, shade, 10);
    box(0, 0, 640, 400, shade);
    for (let y = 0; y < 400; y += 40)
      for (let x = 0; x < 640; x += 40) {
        box(x + 1, y + 1, 39, 39, floor);
        box(x + 1, y + 1, 39, 39, ['#00000010', '#fffcff02', '#ffffff05', '#00000005'][roll(7) % 4]);
        box(x + 3, y + 1, 35, 1, '#ffffff0a');
        box(x + 1, y + 3, 1, 34, '#ffffff07');
        box(x + 3, y + 39, 35, 1, '#0000001a');
        for (let i = 0; i < 8; i++)
          box(x + roll(32) + 2, y + roll(35) + 2, roll(5) + 1, 1, i % 3 ? '#ffffff06' : '#00000014');
        if (roll(8) < 2) {
          for (let k = 0; k < 3; k++) box(x + 25, y + 7 + k * 3, 9, 1, '#00000031');
          box(x + 4, y + 34, 3, 2, metal + '66');
        }
        if (x && y) {
          box(x - 2, y - 2, 5, 5, shade);
          box(x - 1, y - 1, 3, 3, metal + '55');
        }
      }
    // Dual bus lines run from the four power couplers into the insignia.
    g.save();
    g.translate(320, 200);
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        g.save();
        g.scale(dx, dy);
        for (const k of [0, 6]) {
          g.strokeStyle = (k ? main : alt) + '25';
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(54, 42 + k);
          g.lineTo(128, 42 + k);
          g.lineTo(200, 114 + k);
          g.lineTo(238, 114 + k);
          g.lineTo(266 - k, 142);
          g.stroke();
          box(262 - k, 140, 5, 5, alt + '50');
        }
        box(301, 116, 2, 56, metal + '8a');
        box(235, 181, 60, 2, metal + '8a');
        for (let k = 0; k < 6; k++) stroke(g, 255 + k * 7, 173, 260 + k * 7, 166, main + '34', 3);
        g.restore();
      }
    const glow =
      {
        boss: '#ff476a',
        elite: '#ffa453',
        trial: '#ed80de',
        swarm: '#ff796a',
        shop: '#ffd658',
        cache: '#ffdc76',
        heal: '#70ffb7',
        event: '#c998ff',
        secret: '#d997ff',
        vault: '#ffad4c',
      }[r.room.kind] || main;
    aura(g, 0, 0, 148, alt + '18');
    ring(g, 0, 0, 70, shade + 'aa', 2);
    ring(g, 0, 0, 58, glow + '28', 1);
    for (let i = 0; i < 60; i++) {
      const a = (i * tau) / 60;
      if (i % 5 === 0) ring(g, 0, 0, 74, glow + '49', 3, a + 0.04, a + tau / 12 - 0.04);
      g.rotate(tau / 60);
      box(-1, 62, 2, i % 5 ? 2 : 6, glow + '55');
    }
    const emblem =
      { shop: icons.coin, heal: icons.heart, vault: icons.key }[r.room.kind] || insignia[glyph];
    stamp(g, emblem, 0, 0, 6, { '#': glow + '26', '+': glow + '18', '*': glow + '3b' });
    if (r.room.kind !== 'fight') {
      const side = ['boss', 'elite', 'swarm', 'trial'].includes(r.room.kind);
      for (const dx of [-1, 1])
        for (const dy of [-1, 1]) {
          g.save();
          g.scale(dx, dy);
          aura(g, 256, 140, 120, glow + '1e');
          if (side) {
            for (let j = 0; j < 3; j++) {
              stroke(g, 180 - j * 24, 178, 298, 60 - j * 24, glow + '27', 7);
              stroke(g, 180 - j * 24, 174, 294, 60 - j * 24, glow + '49', 1);
            }
          } else {
            ring(g, 320, 200, 116, glow + '21', 2, Math.PI, Math.PI * 1.5);
            ring(g, 320, 200, 122, glow + '37', 1, Math.PI, Math.PI * 1.5);
            for (let j = 0; j < 14; j++) {
              const a = ((j + 0.5) * Math.PI) / 28;
              box(318 - Math.cos(a) * 109, 198 - Math.sin(a) * 109, 4, 4, glow + '37');
            }
          }
          g.restore();
        }
    }
    g.restore();
    // Stacked plating, channels, rim lights and mechanical corner brackets.
    for (let i = 0; i < 4; i++) {
      g.save();
      const span = i % 2 ? 400 : 640,
        a = i % 2 ? alt : main;
      g.translate([0, 640, 640, 0][i], [0, 0, 400, 400][i]);
      g.rotate((i * Math.PI) / 2);
      const fade = g.createLinearGradient(0, 0, 0, 55);
      fade.addColorStop(0, '#020218b0');
      fade.addColorStop(1, '#02021800');
      box(0, 0, span, 55, fade);
      box(0, -18, span, 18, ink);
      for (let x = 0; x < span; x += 40) {
        box(x + 1, -18, 38, 11, metal);
        box(x + 2, -16, 36, 10, shade);
        box(x + 3, -16, 34, 8, floor);
        box(x + 6, -14, 3, 2, metal);
        box(x + 31, -14, 3, 2, metal);
        if ((x / 40) % 3 === 1) for (let j = 0; j < 4; j++) box(x + 13 + j * 4, -15, 2, 6, shade);
        box(x + 1, -6, 38, 3, metal + '88');
      }
      for (const d of [-1, 1]) {
        g.save();
        if (d === -1) {
          g.translate(span, 0);
          g.scale(-1, 1);
        }
        box(41, -5, span / 2 - 85, 2, a + 'a1');
        for (let j = 54; j < span / 2 - 60; j += 80) {
          box(j - 3, -17, 41, 10, ink);
          box(j, -15, 35, 6, a + '88');
          box(j + 2, -14, 31, 3, a);
          box(j + 4, -14, 27, 1, '#fff');
          aura(g, j + 17, -10, 58, a + '39');
          box(j, 1, 35, 1, a + '6a');
        }
        g.restore();
      }
      aura(g, 8, 8, 97, a + '32');
      plate(g, -19, -18, 53, 18, ink, 4);
      plate(g, -18, -17, 48, 15, metal, 3);
      plate(g, -16, -15, 44, 11, floor, 3);
      plate(g, -18, -17, 17, 47, ink, 3);
      plate(g, -17, -16, 15, 44, metal, 3);
      plate(g, -15, -14, 11, 40, floor, 3);
      for (let j = 0; j < 3; j++) {
        box(4 + j * 7, -12, 4, 5, a);
        box(-12, 4 + j * 7, 5, 4, a);
      }
      box(-14, -14, 10, 10, ink);
      box(-12, -12, 6, 6, a);
      box(-11, -11, 4, 4, '#fff');
      aura(g, -9, -9, 24, a + '86');
      g.restore();
    }
    return back;
  }
  const icons = {
    coin: ['..####..', '.#++++#.', '#+**+++#', '#+**+++#', '#+**+++#', '#++++++#', '.#++++#.', '..####..'],
    heart: [
      '.###.###.',
      '#**+#+..#',
      '#*+++++.#',
      '#+++++++#',
      '.#+++++#.',
      '..#+++#..',
      '...#+#...',
      '....#....',
    ],
    key: ['.####.....', '#**++#....', '#++##+####', '#+###++++#', '#++##+#++#', '.#+++#.#+#', '..###..###'],
    shield: [
      '....#....',
      '..##*##..',
      '##**+++##',
      '#*++#+++#',
      '#*+###++#',
      '#+++#+++#',
      '.#+++++#.',
      '..#+++#..',
      '...###...',
    ],
    bomb: [
      '......*..',
      '.....***.',
      '....#.*..',
      '..####...',
      '.#**++#..',
      '#*+++++#.',
      '#++++++#.',
      '#++++++#.',
      '.#++++#..',
      '..####...',
    ],
    lock: ['..###..', '.#...#.', '.#...#.', '#######', '###*###', '###*###', '#######'],
    check: ['......#', '.....##', '....##.', '#..##..', '####...', '.##....'],
  };
  let zoom;
  function label(t, x, y, c, size = 13, boxed = false, mark = '') {
    const sz = Math.max(size, 10 / zoom);
    ctx.font = 'bold ' + sz + 'px "Microsoft YaHei","PingFang SC",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shift = mark ? sz * 0.68 : 0;
    const w = Math.ceil(ctx.measureText(t).width / 2 + shift);
    x = clamp(x, w + 4, 636 - w);
    y = clamp(y, sz * 0.65, 400 - sz * 0.65);
    if (boxed) {
      const h = Math.ceil(sz * 0.5 + 5);
      plate(ctx, x - w - 8, y - h, w * 2 + 16, h * 2, ink + 'f2');
      rect(x - w - 5, y + h - 2, w * 2 + 10, 2, c);
    }
    if (mark) stamp(ctx, icons[mark], x - w + shift * 0.75, y - 1, sz / 8, { '#': c, '*': ink });
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeText(t, x + shift, y);
    ctx.fillStyle = c;
    ctx.fillText(t, x + shift, y);
  }
  function gate(d) {
    const sealed = !d.open;
    const c = sealed ? '#ff587c' : d.locked ? '#ffdc70' : d.visited ? '#a0a9dc' : d.c;
    const angle = ({ N: 0, E: 1, S: 2, W: 3 }[d.dir] * Math.PI) / 2;
    const near = Math.hypot(d.x - r.x, d.y - r.y) < 60;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(angle);
    plate(ctx, -43, -25, 86, 27, ink);
    for (const a of [-1, 1]) {
      plate(ctx, a * 37 - 6, -22, 12, 30, '#454168');
      rect(a * 37 - 4, -20, 8, 23, ink);
      for (let k = 0; k < 3; k++) rect(a * 37 - 2, -18 + k * 7, 4, 5, c);
    }
    if (d.open && !d.locked) {
      rect(-30, -21, 60, 20, c + '38');
      rect(-30, -21, 60, 3, c);
      rect(-30, -19, 60, 1, '#fff');
      rect(-30, -2, 60, 2, c + 'bb');
      aura(ctx, 0, 0, near ? 78 : 51, c + (near ? '66' : '30'));
      for (let i = 0; i < 3; i++) {
        const t = (r.time * 1.35 + i / 3) % 1;
        ctx.globalAlpha = 1 - Math.abs(t - 0.5) * 1.75;
        for (const a of [-1, 1]) stroke(ctx, 0, -t * 20, a * 8, 5 - t * 20, '#fff', 2.3);
      }
      // Leave an illuminated strip on the actual door approach.
      const ramp = ctx.createLinearGradient(0, 0, 0, 100);
      ramp.addColorStop(0, c + '40');
      ramp.addColorStop(1, c + '00');
      ctx.globalAlpha = 1;
      rect(-29, 0, 58, 100, ramp);
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.38 + 0.25 * Math.cos(i * 1.15 + r.time * 4.5);
        for (const a of [-1, 1]) stroke(ctx, 0, 41 + i * 11, a * 11, 47 + i * 11, c, 3);
      }
    } else {
      rect(-30, -21, 60, 20, '#382943');
      for (let j = -25; j < 30; j += 10) stroke(ctx, j - 3, -2, j + 3, -19, c + 'a0', 4);
      rect(-30, -12, 60, 4, ink);
      rect(-30, -3, 60, 3, c);
      plate(ctx, -10, -21, 20, 20, ink);
      ctx.translate(0, -11);
      ctx.rotate(-angle);
      stamp(ctx, icons.lock, 0, 0, 2, { '#': c, '*': ink });
    }
    ctx.restore();
    if (sealed) return;
    const side = d.dir === 'E' || d.dir === 'W';
    const cost = { vault: 'key', secret: 'bomb' }[r.rooms?.[d.id]?.kind];
    const tag = d.visited ? 'check' : cost || (d.locked ? 'lock' : '');
    const w = (d.label.length + Number(!!tag)) * Math.max(13, 10 / zoom) * 0.5 + 12;
    const tagX = side ? (d.dir === 'E' ? 640 - w : w) : d.x;
    const tagY = side ? d.y - 57 : d.dir === 'N' ? 19 : 381;
    const obstructed = Math.abs(tagX - r.x) < w + 33 && Math.abs(tagY - r.y) < 43;
    d.labelX = tagX + (obstructed && !side ? (r.x > d.x ? -1 : 1) * (w + 55) : 0);
    d.labelY = tagY + (obstructed && side ? 114 : 0);
    label(d.label, d.labelX, d.labelY, near ? '#fff' : c, 13, true, tag);
  }
  function block(b, p) {
    const { x, y, w, h } = b;
    const [floor, shade, metal, main] = p;
    const crate = b.breakable;
    const face = crate ? '#8e5742' : metal;
    const highlight = crate ? '#ffcf77' : main;
    plate(ctx, x - 1, y + 4, w + 2, h + 3, '#03071e88', 4);
    plate(ctx, x, y, w, h, ink, 3);
    plate(ctx, x + 2, y + 2, w - 4, h - 4, crate ? '#532f35' : shade, 2);
    plate(ctx, x + 2, y - 3, w - 4, h - 4, ink, 3);
    plate(ctx, x + 3, y - 2, w - 6, h - 7, face, 2);
    rect(x + 5, y - 1, w - 10, 1, highlight + '9a');
    rect(x + 6, y + 2, w - 12, h - 14, crate ? '#4c3240' : floor);
    if (crate) {
      const nx = Math.max(1, Math.round(w / 52)),
        ny = Math.max(1, Math.round(h / 52));
      const pw = (w - 12) / nx,
        ph = (h - 14) / ny;
      for (let m = 0; m < nx; m++)
        for (let n = 0; n < ny; n++) {
          const u = x + 6 + pw * m,
            v = y + 2 + ph * n;
          rect(u, v, pw, ph, '#301e31');
          rect(u + 1, v + 1, pw - 2, ph - 2, '#644048');
          for (let j = 7; j < ph - 3; j += 7) rect(u + 2, v + j, pw - 4, 1, '#321e37');
          for (const a of [0, 1]) {
            const l = u + 2,
              t = v + (a ? ph - 2 : 2),
              f = u + pw - 2,
              z = v + (a ? 2 : ph - 2);
            stroke(ctx, l, t + 1, f, z + 1, '#3c2433', 6);
            stroke(ctx, l, t, f, z, '#bc7550', 5);
            stroke(ctx, l, t - 1.5, f, z - 1.5, highlight + 'c0', 1.5);
          }
          rect(u + pw / 2 - 4, v + ph / 2 - 4, 8, 8, ink);
          rect(u + pw / 2 - 2, v + ph / 2 - 2, 4, 4, highlight);
        }
      for (const a of [x + 3, x + w - 10])
        for (const z of [y - 2, y + h - 12]) {
          rect(a, z, 7, 7, '#41263a');
          rect(a + 1, z + 1, 5, 5, '#dc9363');
          rect(a + 2, z + 2, 3, 3, '#77505d');
        }
      if (b.hp < b.max) {
        const cx = x + w / 2, cy = y + h * 0.44;
        for (const side of b.hp === 1 ? [-1, 1] : [-1]) {
          const ax = cx + side * w * 0.2, ay = cy + side * h * 0.17;
          stroke(ctx, cx, cy, ax, ay, ink, 3);
          stroke(ctx, ax, ay, ax - side * 5, ay + side * 2, ink, 3);
          stroke(ctx, ax - side * 5, ay + side * 2, cx + side * w * 0.27, cy + side * h * 0.38, ink, 2);
        }
        if (r.time - b.hitAt < 0.1) plate(ctx, x, y - 3, w, h + 3, '#fff1ad80');
      }
      const locked = held.aim?.box === b;
      if (locked || (held.hoverBox === b && !held.aim)) {
        const c = locked ? '#fff084' : '#8cfff2';
        for (const i of [-1, 1]) for (const j of [-1, 1]) {
          const a = x + w / 2 + i * (w / 2 + 4), z = y + h / 2 + j * (h / 2 + 5);
          stroke(ctx, a, z, a - i * 10, z, c, 2.5);
          stroke(ctx, a, z, a, z - j * 10, c, 2.5);
        }
        if (!locked) label(r.autoFire === false ? '按住拆箱' : '点击拆箱', x + w / 2, y - 19, c, 12, true);
      }
      for (let j = 0; j < b.max; j++)
        rect(x + w / 2 - b.max * 5 + j * 10 + 1, y + h - 6, 8, 3, j < b.hp ? highlight : '#321c30');
    } else {
      for (let j = 11; j < w - 10; j += 5) {
        rect(x + j, y + 6, 3, h - 22, shade);
        rect(x + j, y + 6, 1, h - 22, metal + '66');
      }
      for (const a of [x + 5, x + w - 12]) {
        rect(a, y + h - 10, 7, 3, ink);
        rect(a + 1, y + h - 10, 5, 2, highlight);
      }
      rect(x + 8, y + h - 4, w - 16, 2, metal + 'b0');
    }
  }
  function reticle() {
    const aim = held.aim;
    if (!aim) return;
    const { x, y } = aim.enemy && !aim.enemy.dead ? aim.enemy : aim;
    const c = aim.box || aim.part ? '#fff084' : '#8cfff2';
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.lineDashOffset = -r.time * 44;
    stroke(ctx, r.x, r.y, x, y, c + '92', 1.4);
    ctx.restore();
    if (aim.enemy && !aim.enemy.dead) return;
    ring(ctx, x, y, 9, ink, 3.5);
    ring(ctx, x, y, 9, c, 1.6);
    for (const d of [1, -1]) {
      stroke(ctx, x + d * 5, y, x + d * 14, y, c, 2);
      stroke(ctx, x, y + d * 5, x, y + d * 14, c, 2);
    }
  }
  function drop(d) {
    const x = d.x,
      bob = Math.sin(r.time * 3 + x * 0.2) * 2,
      y = d.y + bob;
    const c =
      d.c ||
      {
        heart: '#ff5989',
        shield: '#56fbff',
        key: '#ffdc52',
        bomb: '#aa94ff',
        altar: { event: '#cf97ff', heal: '#80ffad', shop: '#ffdb68' }[r.room.kind],
        portal: '#76faff',
      }[d.kind] ||
      '#ffcf64';
    const large = !icons[d.kind];
    aura(ctx, x, y, large ? 52 : 20, c + '49');
    if (!large) {
      stamp(ctx, icons[d.kind], x, y, 2, { '#': ink, '+': c, '*': '#fff9e8' });
    } else {
      ring(ctx, x, d.y, 24 + 2 * bob, c + '65', 1.3);
      for (let j = 0; j < 5; j++) {
        const a = r.time + (j * tau) / 5;
        rect(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 2, 2, c);
      }
      if (d.kind === 'cup') {
        const gold = '#ffdb72';
        for (const s of [-1, 1]) {
          ring(ctx, x + s * 14, y - 7, 7, gold, 3);
          rect(x + s * 27, y - 16 - bob * s, 3, 3, '#fffad3');
        }
        plate(ctx, x - 14, y - 17, 28, 22, ink);
        plate(ctx, x - 12, y - 15, 24, 18, gold);
        rect(x - 14, y - 16, 28, 3, '#fff6c4');
        rect(x - 9, y - 12, 3, 11, '#fffad7');
        rect(x + 6, y - 12, 5, 12, '#e98340');
        rect(x - 4, y + 3, 8, 10, gold);
        plate(ctx, x - 13, y + 12, 26, 8, ink, 2);
        rect(x - 11, y + 14, 22, 4, gold);
      } else if (d.kind === 'portal') {
        circle(x, y, 21, ink, true);
        for (let j = 0; j < 3; j++) {
          const a = (j * tau) / 3 + r.time * 2;
          ring(ctx, x, y, 20, c, 4, a, a + 1.78);
          ring(ctx, x, y, 15, '#fff', 1, -a, -a + 1.3);
        }
        for (const a of [-1, 1])
          for (const k of [0, 7]) stroke(ctx, x, y - 8 + k, x + 7 * a, y - 2 + k, c, 3);
      } else if (d.kind === 'chest') {
        plate(ctx, x - 19, y - 14, 38, 29, ink);
        plate(ctx, x - 16, y - 11, 32, 23, '#97444d');
        rect(x - 15, y - 10, 30, 3, c);
        for (const a of [-12, 9]) rect(x + a, y - 8, 4, 20, c);
        rect(x - 17, y - 2, 34, 4, ink);
        rect(x - 5, y - 5, 10, 11, c);
        rect(x - 2, y - 2, 4, 5, ink);
        rect(x - 4, y - 5, 8, 2, '#fff');
      } else {
        plate(ctx, x - 18, y + 6, 36, 10, ink);
        rect(x - 14, y + 7, 28, 3, c);
        rect(x - 10, y + 12, 20, 2, c + '88');
        ctx.save();
        ctx.translate(x, y - 7 + bob);
        ctx.rotate(Math.PI / 4);
        rect(-9, -9, 18, 18, ink);
        rect(-7, -7, 14, 14, c);
        rect(-4, -4, 8, 8, '#fff');
        ctx.restore();
      }
    }
    if (d.label) label(d.label, x, d.y - (large ? 43 : 22), c, 13, large);
  }
  function telegraph(o) {
    const f = clamp(1 - o.time / o.max, 0, 1),
      c = o.c || '#ff4473';
    const pulse = 0.5 + 0.5 * Math.cos(o.time * 21);
    ctx.save();
    if (o.x2 != null) {
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.2 + 0.22 * f;
      stroke(ctx, o.x, o.y, o.x2, o.y2, c, 2 * o.rad);
      ctx.globalAlpha = 0.8;
      const angle = Math.atan2(o.y2 - o.y, o.x2 - o.x);
      const x = Math.sin(angle) * o.rad,
        y = -Math.cos(angle) * o.rad;
      for (const d of [-1, 1]) stroke(ctx, o.x + d * x, o.y + d * y, o.x2 + d * x, o.y2 + d * y, c, 2);
      ring(ctx, o.x, o.y, o.rad, c, 2, angle + Math.PI / 2, angle + (3 * Math.PI) / 2);
      ring(ctx, o.x2, o.y2, o.rad, c, 2, angle - Math.PI / 2, angle + Math.PI / 2);
      ctx.setLineDash([5, 4]);
      ctx.lineDashOffset = -r.time * 32;
      stroke(ctx, o.x, o.y, o.x2, o.y2, '#ffe4ba', 1.5 + 1.5 * f);
    } else {
      ctx.globalAlpha = 0.16 + 0.16 * f;
      circle(o.x, o.y, o.rad, c, true);
      circle(o.x, o.y, o.rad * f, c, true);
      ctx.globalAlpha = 1;
      ring(ctx, o.x, o.y, o.rad, c, 2 + pulse);
      ring(ctx, o.x, o.y, o.rad, '#fff0bc', 2, -Math.PI / 2, tau * f - Math.PI / 2);
      for (const a of [-1, 1]) {
        rect(o.x + a * o.rad - 4, o.y - 1, 8, 2, '#fff0bc');
        rect(o.x - 1, o.y + a * o.rad - 4, 2, 8, '#fff0bc');
      }
      if (o.rad >= 18) label('!', o.x, o.y, '#ffced9', 16);
    }
    ctx.restore();
  }
  function shadow(x, y, w) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.36, 0, 0, tau);
    ctx.fillStyle = '#02061d8a';
    ctx.fill();
  }
  function enemy(e) {
    const x = e.x,
      y = e.y;
    const big = e.boss || e.elite;
    const size = bodySize(e);
    const c = e.c || '#ff5076';
    const barY = Math.max(6, y - size * 0.58 - 6);
    const w = Math.max(26, e.rad * 2.35),
      height = big ? 5 : 3;
    shadow(x, y + size * 0.4, size * 0.42);
    if (big) {
      aura(ctx, x, y, size * 0.94, c + '68');
      for (let j = 0; j < 3; j++) {
        const a = e.age * (e.phase === 2 ? 2 : 1) + (j * tau) / 3;
        ring(ctx, x, y, size * 0.55, c, 1.7, a, a + 1);
      }
    }
    if (e.warn > 0 || e.wind > 0 || e.rush > 0) {
      aura(ctx, x, y, size * 0.8, '#ff8248ab');
      ring(ctx, x, y, size * 0.52, '#ffe996', 2);
    }
    creatures.enemy(e, x, y + size * 0.45, size);
    if (e.slow > 0 || r.freeze > 0) {
      circle(x, y, size * 0.5, '#6ffaff30', true);
      ring(ctx, x, y, size * 0.5, '#89faff', 1.5);
    }
    if (r.target === e || (e.uid != null && r.target === e.uid)) {
      const radius = size * 0.6;
      for (let i = 0; i < 4; i++) {
        const a = (i * tau) / 4 + 0.55;
        ring(ctx, x, y, radius, '#ffdf63', 2.4, a, a + 0.48);
      }
    }
    rect(x - w / 2 - 1, barY - 1, w + 2, height + 2, ink);
    rect(x - w / 2, barY, w, height, '#522044');
    rect(x - w / 2, barY, w * clamp(e.hp / e.max, 0, 1), height, big ? c : '#ff5d79');
    if (big && barY > 18) label(e.name, x, barY - 10, e.phase === 2 ? '#ff93a3' : '#ffdf9c', 12);
  }
  let trailRoom,
    petX,
    petY,
    lastPetTime;
  function player() {
    const { x, y } = r,
      dash = r.rollTime > 0;
    const size = 50,
      d = r.dir < 0,
      t = r.time,
      c = hero.c;
    if (trailRoom !== r.room || lastPetTime > t) {
      lastPetTime = undefined;
      trailRoom = r.room;
    }
    actors.trail(x,y+size*0.49,size);
    if (r.pet >= 0) {
      const nextX = x + (x < 46 ? 1 : x > 594 ? -1 : d ? 1 : -1) * 32;
      const nextY = clamp(y - 13 + Math.sin(t * 3) * 3, 13, 385);
      const follow = lastPetTime == null ? 1 : 1 - Math.exp(-14 * Math.max(0, t - lastPetTime));
      petX = (petX ?? nextX) * (1 - follow) + nextX * follow;
      petY = (petY ?? nextY) * (1 - follow) + nextY * follow;
      lastPetTime = t;
      ctx.globalAlpha = 0.84;
      actors.companion(r.pet, petX, petY + 14, 32, (r.assist-3.92)/0.28, d);
      ctx.globalAlpha = 1;
    }
    for (const [slot, id] of r.crew.team.entries()) {
      const p = mazeCrewPos(slot), b = mazeGuest(id);
      const cheer = Math.max(0, r.gun.cheer || 0) / 0.85;
      const lift = Math.sin(cheer * Math.PI) * 10;
      const size = (b.boss ? 28 : 24) + lift;
      shadow(p.x, p.y + 9, 12);
      aura(ctx, p.x, p.y, size, b.color + (cheer ? 'aa' : '45'));
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 8, 13, 4, 0, 0, tau);
      ctx.strokeStyle = '#7fffd3';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      creatures.guest(b.sprite, p.x, p.y + 8 - lift, size, d, cheer);
      if (b.boss) label('★', p.x, p.y - size - lift + 4, '#ffe379', 10);
    }
    if (r.gun.cheer > 0) {
      const y0 = y < 84 ? y + 62 : y - 58;
      label(r.gun.combo, x, y0 - (1 - r.gun.cheer) * 6, '#81ffdf', 13, true);
    }
    shadow(x, y + size * 0.42, size * 0.39);
    aura(ctx, x, y, 40, c + '48');
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.38, size * 0.37, 6, 0, 0, tau);
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    actors.player(x,y+size*0.49,size);
    if (r.barrier > 0) {
      const time = mazeTalent(3, 0) ? 2.7 + 0.4 * mazeRank() : 2.4;
      circle(x, y, 29, '#ffbb6225', true);
      ring(ctx, x, y, 29, '#ffd188', 2.7, -Math.PI / 2, (tau * r.barrier) / time - Math.PI / 2);
    }
    if (r.shield || dash) {
      circle(x, y, 25, '#6dcfff20', true);
      ring(ctx, x, y, 25, '#6eecff97', 1.4);
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3 + t * 2;
        ring(ctx, x, y, 25, '#e6fffc', 2, a, a + 0.65);
      }
    }
    // Player collision stays centered while the idle and walking frames bob.
    if (r.missiles.length || r.haz.length) {
      circle(x, y, r.rad, c + '78');
      circle(x, y, 3, ink, true);
      circle(x, y, 2, '#fff', true);
    }
    if (r.hit > 0)
      for (let i = 0; i < 8; i++) {
        let a = (i * tau) / 8,
          dist = 26 + 32 * clamp(1 - r.hit / 0.22, 0, 1);
        rect(x + Math.cos(a) * dist, y + Math.sin(a) * dist, 3, 3, '#ff6492');
      }
  }
  function shotSprite(o, enemyShot) {
    const { x, y, rad } = o,
      c = o.c || (enemyShot ? '#fc3960' : hero.c);
    const v = Math.hypot(o.vx, o.vy) || 1;
    const d = ((enemyShot ? 1.9 : o.skill ? 4.8 : 3.2) * rad) / v;
    ctx.globalAlpha = enemyShot ? 0.52 : 0.42;
    stroke(ctx, x, y, x - o.vx * d, y - o.vy * d, c, 1.4 * rad);
    ctx.globalAlpha = 1;
    if (enemyShot) {
      circle(x, y, rad + 1.6, '#300d29', true);
      circle(x, y, rad + 0.65, '#ff2352', true);
      circle(x, y, rad * 0.83, c, true);
      circle(x, y, rad * 0.57, '#fffac4', true);
    } else {
      circle(x, y, rad, c, true);
      circle(x, y, rad * 0.5, '#fff', true);
    }
  }
  function splinters(o) {
    const t = 1 - o.life / o.max, count = o.broken ? 11 : 4;
    // One transient event per impact. Never draw randomness from the run's seed.
    const travel = (1 - (1 - t) ** 2) * (o.broken ? 42 : 15);
    const kick = o.broken ? 0.58 : -0.5;
    for (let i = 0; i < count; i++) {
      const a = o.angle + i * 2.4, dx = Math.cos(a), dy = Math.sin(a);
      const dist = travel * (0.55 + (i * 7 % 5) * 0.12);
      const x = o.x + (o.broken ? dx * o.w * 0.29 : 0) + dx * dist + Math.cos(o.angle) * kick * travel;
      const y = o.y + (o.broken ? dy * o.h * 0.29 : 0) + dy * dist + Math.sin(o.angle) * kick * travel;
      const z = 4 * t * (1 - t) * (o.broken ? 11 + i % 4 * 4 : 7);
      const w = o.broken ? 5 + (i % 4) * 2 : 4;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - t) * 3);
      rect(x - 2, y, 5, 2, '#130d2877');
      ctx.translate(x, y - z);
      ctx.rotate(a + (i % 2 ? 1 : -1) * t * 6);
      rect(-w / 2 - 1, -2, w + 2, 5, ink);
      rect(-w / 2, -1, w, 3, i % 2 ? '#b56944' : '#dd9150');
      rect(-w / 2, -1, w, 1, '#ffe399');
      ctx.restore();
    }
  }
  function effect(o) {
    const f = clamp(o.life / o.max, 0, 1);
    ctx.globalAlpha = Math.min(1, f * 2);
    if (o.text != null) label(o.text, o.x, o.y - (1 - f) * 29, o.c, 13);
    else if (o.x2 != null) {
      stroke(ctx, o.x, o.y, o.x2, o.y2, o.c, (o.width || 4) * f);
      stroke(ctx, o.x, o.y, o.x2, o.y2, '#fff', f * 1.4);
    } else if (o.rad) {
      ring(ctx, o.x, o.y, o.rad * (1 - f), o.c, 1 + f * 3);
      if (o.rad > 20)
        for (let i = 0; i < 8; i++) {
          const a = (i * tau) / 8,
            d = o.rad * (1 - f) * 1.25;
          rect(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 2, 2, o.c);
        }
    }
    ctx.globalAlpha = 1;
  }
  function atmosphere(p) {
    const zone = (r.sector - 1) % sectors.length;
    const calm = r.en.length === 0;
    for (let j = 0; j < 32; j++) {
      const t = (r.time * (0.14 + (j % 5) * 0.02) + j * 0.278) % 1;
      const x = ((j * 191 + 20) % 612) + Math.sin(t * 6 + j) * 7 + 14;
      const y = ((j * 163 + 53) % 330) + (t - 0.5) * 55 + 35;
      const color = p[3 + (j % 2)];
      ctx.globalAlpha = Math.sin(t * Math.PI) * (calm ? 0.62 : 0.34);
      switch (zone) {
        case 12:
          ring(ctx, x, 400 - y, 2 + t * 10, color, 1, t * tau, t * tau + 3.6);
          break;
        case 13:
          stroke(ctx, x, y, x - 1, y - 25, color, 0.75);
          rect(x - 1, y, 3, 3, color);
          break;
        case 14:
          rect(x, y, 6, 8, color + 'aa');
          rect(x + 1, y + 2, 4, 1, ink);
          rect(x + 1, y + 4, 3, 1, ink);
          break;
        case 1:
          ring(ctx, x, 400 - y, 1.5 + (j % 4) * 0.75, color, 1);
          break;
        case 3:
        case 7:
          rect(x, y, 4, 2, color);
          rect(x + 1, y - 1, 2, 4, color);
          break;
        case 4:
        case 5:
        case 10:
          rect(x - 3, y, 7, 1, color);
          rect(x, y - 3, 1, 7, color);
          break;
        case 6:
          stroke(ctx, x, y, x - 3, y + 9, color, 1);
          break;
        case 9:
        case 11:
          rect(x, 400 - y, 2, 5, color);
          rect(x - 1, 401 - y, 4, 2, color);
          break;
        default:
          rect(x, 400 - y, 2, 2, color);
      }
    }
    if (zone === 2 || zone === 8) {
      for (const d of [-1, 1]) {
        const angle = ((zone === 8 ? -1 : 1) * r.time) / 6 + (d * Math.PI) / 2;
        ctx.globalAlpha = 0.35;
        ring(ctx, 320, 200, 66, p[4], 2, angle, angle + 0.72);
      }
    }
    ctx.globalAlpha = 1;
  }
  function clipFloor() {
    ctx.beginPath();
    ctx.rect(0, 0, 640, 400);
    ctx.clip();
  }
  function missionZone() {
    const op = r.mission;
    if (!op || op.done || r.stage !== 'fight') return;
    const tint = mazeMissions[op.kind][2];
    ctx.save();
    if (op.kind === 1) {
      const { x, y } = op;
      circle(x, y, 56, tint + '26', true);
      ring(ctx, x, y, 56, tint + '88', 2);
      ring(ctx, x, y, 53, tint, 5, -tau/4, tau * op.hold / 1.6 - tau/4);
      for (let i = 0; i < 4; i++) {
        const a = r.time * 1.8 + i * tau / 4;
        ring(ctx, x, y, 45, tint, 2, a, a + 0.57);
      }
      if (mazeDist(op, r) > 56) label('进圈', x, y, tint, 13);
    } else {
      const marked = r.en.filter((e) => e.marked && !e.dead);
      if (marked.length === 2) {
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -r.time * 27;
        stroke(ctx, marked[0].x, marked[0].y, marked[1].x, marked[1].y, tint, 2);
        ctx.setLineDash([]);
      }
      for (const e of marked) {
        const rad = e.rad + 10 + 2 * Math.cos(6 * r.time);
        aura(ctx, e.x, e.y, rad * 1.8, tint + '88');
        ring(ctx, e.x, e.y, rad, tint, 2.5);
        if (op.kind === 0) label('信使', e.x, e.y - rad - 14, tint, 12, true);
      }
    }
    ctx.restore();
  }
  return function mazeDraw() {
    const { x, y, s } = mazeView();
    zoom = s;
    ctx.setTransform(px, 0, 0, px, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    rect(0, 0, W, H, '#0809265e');
    ctx.setTransform(px * s, 0, 0, px * s, px * x, px * y);
    const p = sectors[(r.sector - 1) % sectors.length];
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(backdrop(p), -26, -26);
    ctx.imageSmoothingEnabled = true;
    atmosphere(p);
    if (r.room.ring?.live) {
      const light = '#ffdf79';
      ring(ctx, 320, 200, 143, light + '28', 1);
      for (let j = 0; j < 12; j++) {
        const a = j * tau / 12 + r.time * 0.22;
        ring(ctx, 320, 200, 149, light + '55', 3, a, a + 0.32);
      }
      for (let j = 0; j < 3; j++) {
        const x0 = 288 + j * 32;
        ctx.save();
        ctx.translate(x0, 200);
        ctx.rotate(Math.PI * 0.25);
        rect(-8, -8, 16, 16, j < r.room.ring.wins ? light + '99' : light + '30');
        ctx.restore();
      }
    }
    for (const d of r.doors) gate(d);
    missionZone();
    for (const b of r.blocks) block(b, p);
    for (const o of r.fx) if (o.wood) splinters(o);
    for (const d of r.drops) drop(d);
    ctx.save();
    clipFloor();
    mazeDrawFrame();
    for (const e of r.en) if (e.parts && !e.dead) mazeDrawBossParts(ctx, e);
    for (const o of r.haz) telegraph(o);
    reticle();
    ctx.restore();
    for (const o of r.fx) if (o.fallen) creatures.defeat(o,o.y);
    for (const e of r.en) if (!e.dead) enemy(e);
    player();
    for (const o of r.shots) shotSprite(o, false);
    ctx.save();
    mazeDrawBuild();
    ctx.restore();
    ctx.save();
    clipFloor();
    for (const o of r.fx) if (!o.fallen && !o.wood) effect(o);
    for (const o of r.missiles) shotSprite(o, true);
    ctx.restore();
    if (r.hit > 0) {
      ctx.globalAlpha = clamp(r.hit * 1.9, 0, 0.6);
      ctx.strokeStyle = '#ff3267';
      ctx.lineWidth = 5;
      ctx.strokeRect(-3, -3, 646, 406);
    }
    ctx.restore();
  };
})();
