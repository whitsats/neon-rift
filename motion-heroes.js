// Each character has independent shoulder, hem and trailing accessory pivots.
// Leg coordinates are hips, knees and soles in the standing pose.
const actors = (() => {
  const { draw, rig, star, oval, line, ease } = joints;
  const tau = Math.PI * 2;
  const styles = [
    {
      hip: [143,170], castHip: [111,166], arm: [135,100, 147,87,174,76,200,57,200,92,177,106,168,139,154,139,145,116,131,106],
      hand: [190,78], hair: [80,102, 72,0, 36,17, 26,209, 63,217, 88,170, 87,146, 108,125, 116,110, 94,115, 85,121, 83,103],
      sleeve: [122,111, 126,123, 112,162, 85,169, 81,144, 102,132, 115,105],
      wing: [96,104, 93,95, 66,95, 40,119, 80,129, 91,116],
      feet: [131,201,149,236, 131,201,149,236],
      legs: [[122,199,131,190,143,180,146,170,162,169,156,201,157,219,166,240,116,240,122,220],[]],
      castLegs: [78,175,95,180,114,166,134,159,142,184,166,240,50,240,70,208],
      coat: '#6e76bd', skin: '#ffd5ce', trim: '#52467b', stride: 0.9,
    },
    {
      hip: [151,171], castHip:[119,184], arm: [130,137, 150,125,178,125,192,107,202,112,202,146,179,155,139,152,120,151],
      hand: [191,129], hair: [95,184, 90,159, 71,152, 76,116, 9,108, 10,220, 90,220, 105,202, 91,193],
      sleeve: [124,122, 125,111,143,137,142,155,120,166,94,152,95,134,110,120],
      wing: [88,65, 75,63, 38,66, 38,99, 72,95, 85,84],
      feet: [126,199,110,237, 163,197,163,237],
      legs: [[119,198,135,179,140,172,154,172,136,203,127,240,87,240,101,195],[154,172,176,172,174,200,189,240,134,240,145,201]],
      castLegs: [80,184,84,184,107,198,124,184,144,174,166,184,166,240,38,240,53,206],
      coat:'#162777',skin:'#ffd2b8',trim:'#231944',stride:1,
    },
    {
      hip:[137,169],castHip:[123,173],arm:[137,126, 155,116,179,113,188,100,202,100,202,141,184,149,140,147,136,137],
      hand:[192,118],hair:[78,57, 76,29, 25,21, 0,107, 0,181, 43,175, 52,150, 68,143, 70,114, 56,87, 70,73],
      wing:[177,57, 169,38,210,18,240,88,240,190,180,189,206,151,173,129,176,98,190,73],
      sleeve:[111,122, 97,112,82,129,79,152,105,165,121,159,130,138,124,122],
      feet:[111,194,95,237,151,193,156,236],
      legs:[[108,180,125,161,139,161,119,201,121,240,66,240,79,205,97,184],[138,162,159,162,161,202,191,240,121,240,134,205]],
      castLegs:[83,179,108,187,128,161,169,176,174,240,29,240,46,204],
      coat:'#48255f',skin:'#ffd0bd',trim:'#2b1338',stride:1.1,
    },
    {
      hip:[145,172],castHip:[117,176],arm:[140,123, 160,113,180,110,204,102,207,135,191,143,180,163,143,153],
      hand:[194,118],hair:[97,54, 79,18,30,12,13,152,78,151,93,122,79,106,74,73],
      sleeve:[124,127, 117,114,104,133,78,155,79,166,112,183,125,151,136,133],
      wing:[182,144, 167,134,179,113,213,110,215,171,196,172,180,159],
      feet:[129,202,122,237,163,201,165,237],
      legs:[[123,174,145,174,143,202,139,240,95,240,115,200],[145,174,171,174,179,209,194,240,143,240]],
      castLegs:[77,177,107,186,126,187,154,178,183,206,190,240,23,240,46,207],
      coat:'#7c322c',skin:'#75444d',trim:'#31172b',stride:0.94,
    },
    {
      hip:[136,186],castHip:[115,185],arm:[138,133, 151,120,177,118,205,105,205,136,184,141,166,177,139,169],
      hand:[195,129],hair:[90,106, 79,94,68,106,31,118,10,185,42,213,55,190,74,181,70,158,116,119,116,110],
      sleeve:[123,130, 120,117,97,138,70,159,79,187,109,198,136,151,155,156,151,136],
      wing:[178,124, 158,114,142,103,164,86,195,81,225,108,194,125,187,137,174,138],
      feet:[112,205,104,237,155,205,162,237],
      legs:[[],[]],castLegs:[20,217,63,235,111,238,140,226,161,206,187,240,17,240],
      coat:'#614096',skin:'#5e3a50',trim:'#321943',stride:0.72,
    },
    {
      hip:[141,183],castHip:[115,191],arm:[145,119, 156,110,181,106,202,93,210,124,190,135,172,143,149,141,143,134],
      hand:[197,113],hair:[87,72, 61,38,22,58,16,166,53,195,76,190,64,170,85,148,82,108,97,81],
      sleeve:[119,123, 119,111,103,123,102,139,120,162,143,161,146,146,127,123],
      wing:[91,41, 83,8,49,2,34,34,32,88,66,84],
      feet:[128,203,115,237,163,207,164,237],
      legs:[[121,200,141,204,129,240,93,240,106,202],[158,206,175,204,198,240,139,240]],
      castLegs:[63,187,94,208,129,215,158,196,195,240,32,240],
      coat:'#472c55',skin:'#543448',trim:'#201631',stride:1,
    },
    { // Grok · ponytail, star earring and biker jacket
      hip:[142,173], castHip:[119,181],
      arm:[137,129, 146,118,159,115,179,109,196,98,209,98,209,133,181,143,139,143],
      hand:[201,119], hair:[85,67, 71,50,37,45,19,115,35,166,86,158,101,128,110,108,106,85,98,74],
      wing:[114,88, 106,95,113,102,122,98,120,92],
      sleeve:[125,119, 111,116,93,151,89,181,111,184,114,168,115,156,123,153,133,125],
      feet:[117,199,109,237, 154,199,160,237],
      legs:[[120,171,141,175,139,188,131,240,88,240,95,201,113,183],[146,175,164,174,171,198,194,240,136,240,140,189]],
      castLegs:[90,172,110,184,133,185,153,168,172,184,195,240,36,240,47,195],
      coat:'#292334', skin:'#604454', trim:'#151528', stride:1.06,
    },
    { // 豆包 · scarf, lantern and coat sleeve
      hip:[138,182], castHip:[119,185],
      arm:[145,122, 153,108,170,100,186,98,193,85,208,85,208,129,193,132,183,141,143,138],
      hand:[199,112], hair:[107,102, 85,86,37,83,29,121,83,149,93,131,109,119,100,115],
      wing:[116,159, 101,166,100,183,112,192,127,183,127,168],
      sleeve:[125,114, 107,120,96,129,83,151,85,158,103,171,109,158,118,160,135,117],
      feet:[118,202,111,237, 156,202,162,237],
      legs:[[111,191,127,183,138,186,135,240,89,240,97,199],[146,185,169,184,177,200,187,240,136,240,139,192]],
      castLegs:[62,189,81,195,119,201,143,193,158,171,178,171,188,240,17,240,27,203],
      coat:'#d5a080', skin:'#75444d', trim:'#281935', stride:0.98,
    },
  ];
  // Keep the sleeve visually attached even when the elbow leads the torso.
  for (const s of styles) {
    const cut = (key, p) => [key,p[0],p[1],p];
    s.still = [cut('wing',s.wing),cut('hair',s.hair),cut('sleeve',s.sleeve)];
    s.walk = [...s.still];
    for (let i = 0; i < 2; i++) {
      const points = s.legs[i];
      if (points.length) s.walk.push(['leg'+i, s.feet[4*i], s.feet[4*i+1], points]);
    }
    const spark = s === styles[6] || s === styles[7]
      ? [206,76,240,76,240,149,206,149]
      : [191,0,240,0,240,185,196,185,196,86,191,71];
    s.attack = [cut('hand',s.arm),['spark',221,111,spark],['feet',...s.castHip,s.castLegs]];
  }
  styles[0].attack.unshift(['boot',131,201,[120,199,138,196,166,240,130,240,130,221]]);
  styles[0].walk.push(['train',146,170,[117,193,144,170,165,166,191,201,196,240,107,240]]);
  styles[4].walk.push(['hem',136,177,[46,196,74,175,120,160,153,165,177,153,194,185,215,240,31,240]]);
  // Two linked bones per leg. The support foot travels backward while the other
  // folds under the skirt, leads with the knee and extends into the next step.
  function stride(s, parts, hip, phase, speed, tilt, bob, travel) {
    ctx.save();
    ctx.translate(hip[0], hip[1]);
    const width = s === styles[4] ? 17 : 14;
    const skirt = s === styles[0] || s === styles[3] || s === styles[4];
    if(skirt) {
      oval(0,15,32,17,s.trim);
      oval(0,12,31,18,s.coat);
      if(s===styles[0]) {
        line(-10,1,-16,22,6,'#9ba2e7');
        line(11,4,18,24,5,'#9ba2e7');
      }
    } else oval(0,4,23,10,s.coat);
    for (let j of [1,0]) {
      const a = phase + Math.PI * j;
      const sweep = (Math.cos(a) * 40 * s.stride * travel) * speed;
      const fold = Math.max(0, -Math.sin(a)) * speed;
      const x = (j ? 1 : -1) * (13 - speed * 8);
      const ankleX = x + sweep - 14 * fold + tilt * 36;
      const ankleY = 236 - hip[1] - fold * 29 + Math.max(0, -bob) * 0.6;
      const kneeX = (x + ankleX) / 2 + 4 + fold * 21;
      const kneeY = ankleY * 0.47 - fold * 6;
      const leg = s===styles[0] ? rig(0,5,s.attack).boot : parts['leg'+j];
      const [kx, ky, fx, fy] = s.feet.slice(4*j,4*j+4);
      const dx = kneeX-x;
      const stocking = s===styles[2]||s===styles[5]||s===styles[3]||s===styles[6]||s===styles[7];
      line(x,-3,kneeX,kneeY,width+7,s.trim);
      line(x,-3,kneeX,kneeY,width+2,stocking?'#4a304c':'#df9d97');
      line(x+1,1,kneeX+2,kneeY,width-2,stocking?'#653852':'#ffd7c4');
      line(x+4,0,kneeX+4,kneeY,width*0.38,'#fff4ef42');
      if(s===styles[2]) {
        line(x,1,x+0.37*dx,kneeY*0.37,14,s.skin);
        line(x+0.6*dx,kneeY*0.6,kneeX,kneeY+3,19,s.trim);
        line(x+0.66*dx+3,kneeY*0.66,kneeX+3,kneeY+2,10,'#492b53');
      }
      line(kneeX,kneeY,kneeX+0.34*(ankleX-kneeX),kneeY+0.35*(ankleY-kneeY),17,s.trim);
      if (s===styles[6]) line(kneeX,kneeY-3,kneeX+0.35*(ankleX-kneeX),kneeY+0.35*(ankleY-kneeY),13,s.skin);
      const a0 = Math.atan2(ankleY-kneeY, ankleX-kneeX) - Math.atan2(fy-ky, fx-kx);
      if (leg) {
        ctx.save();
        ctx.translate(kneeX,kneeY);
        ctx.rotate(a0);
        const length = Math.hypot(ankleX-kneeX,ankleY-kneeY) / Math.hypot(fx-kx,fy-ky);
        ctx.scale(1, clamp(length,0.74,1.36));
        // Clip away the old thigh. Knee overlaps both segments at extreme bends.
        ctx.beginPath();
        ctx.rect(-34,s===styles[2]?-1:-5,68,76);
        ctx.clip();
        draw(leg,0,-kx,-ky);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(ankleX,ankleY);
        ctx.rotate(a0*0.68);
        line(-3,-19,-2,-6,22,s.trim);
        line(-3,-19,-2,-6,16,s.skin);
        oval(3,-5,15,8,s.trim);
        oval(4,-7,12,5,'#7d4d50');
        line(-9,-14,4,-10,3,'#e8a965');
        line(-9,-18,4,-14,3,'#ffc781');
        line(6,-9,12,-7,3,'#ffdfa8');
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function sigil(i, age, c) {
    const u = clamp(age / [0.65,0.8,0.52,0.94,0.72,0.48,0.95,0.8][i],0,1);
    if (u >= 1 || u < 0) return;
    ctx.save();
    ctx.globalAlpha *= i===6 ? 1-ease((u-0.92)/0.08) : 1-ease((u-0.62)/0.38);
    const a = u*tau;
    if (i === 6) {
      // A tilted accretion disc tightens on the first three hits and flares on the last.
      const last = age >= 0.84, phase = (age % 0.28) / 0.28;
      const size = last ? 113 + phase * 145 : 134 - 24 * phase;
      ctx.rotate(-0.46);
      oval(0,0,size * 0.73,size * 0.73,'#090818bb');
      for (const [rad,ratio,width,col] of [[size*0.73,1,4,c],[size,0.32,6,'#ea802f'],[size+8,0.32,3,'#fff1af']]) {
        ctx.beginPath();
        ctx.ellipse(0,0,rad,rad*ratio,0,0,tau);
        ctx.lineWidth=width;
        ctx.strokeStyle=col;
        ctx.stroke();
      }
      for (let j=0; j<4; j++) {
        const t = a * 1.4 + j * tau / 4;
        star(Math.cos(t)*size,Math.sin(t)*size*0.32,12+8*(1-phase),j%2?c:'#fff');
      }
    } else if (i === 7) {
      ctx.rotate(0.35 * a);
      for(let j = 0; j < 8; j++) {
        const rad = 95 + 46 * Math.sin(Math.PI * u);
        ctx.rotate(Math.PI / 4);
        star(rad,0,j%2?10:23,j%2?c:'#ffdc75');
        star(rad,0,7,'#fff');
      }
    } else if (i === 5) {
      // A thin crescent sweeps in the same direction as the cast.
      ctx.rotate(-2.4 + 4.3*ease(u*1.45));
      ctx.fillStyle = '#fff3b9';
      ctx.beginPath();
      ctx.moveTo(0,-139);
      ctx.bezierCurveTo(212,-102,211,91,18,132);
      ctx.bezierCurveTo(176,68,172,-78,0,-139);
      ctx.fill();
      star(123,-67,20,'#fff');
    } else if (i === 1) {
      for (let j=0; j<7; j++) {
        const f = age / 0.105 - j;
        if (f < 0 || f > 2.4) continue;
        const x = -83 + f * 101;
        const y = 86 - 22*f*f;
        oval(x,y,13,19,c,0.72);
        oval(x+3,y-8,5,9,'#dffcff',0.72);
        star(x-28,y+14,8,'#fff');
      }
    } else {
      const n = [6,0,2,4,3][i];
      const radius = i===3 ? (u<0.64 ? 153 - 113*u : 80 + 290*(u-0.64)) : 103+42*Math.sin(u*Math.PI);
      for (let j=0; j<n; j++) {
        const t = tau*j/n + a*(i===2 ? 0.83:0.34);
        ctx.save();
        ctx.translate(Math.cos(t)*radius,Math.sin(t)*radius*0.85);
        if (i===0) {
          ctx.rotate(t);
          for(let k=0;k<3;k++) {
            ctx.rotate(Math.PI/3);
            line(-14,0,14,0,4,c);
          }
          star(0,0,9,'#fff');
        } else if (i===2) {
          star(0,0,32,c,t);
          star(0,0,17,'#fff',t);
        } else if (i===3) {
          ctx.rotate(0.6+0.5*Math.sin(t*3));
          rect(-11,-15,22,30,'#fff7cd');
          for(let k=-8;k<9;k+=7) rect(-7,k,13,3,'#ee9053');
        } else {
          const flap = 0.58+0.38*Math.cos(31*age);
          ctx.rotate(Math.sin(t)*0.62);
          for(const side of [-1,1]) {
            oval(12*side*flap,-5,12*flap,16,c,0.52*side);
            oval(9*side*flap,9,8*flap,9,'#ff9df3',-0.45*side);
          }
          line(0,-5,0,10,4,'#ffeeff');
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function dress(i, pose, time, run, phase, angle, pulse, flash, tilt, bob, travel,ready) {
    const s = styles[i], idle = pose === 0, attack = pose === 5;
    const p = rig(i, pose, idle ? s.walk : attack ? s.attack : []);
    if (!p) return;
    if (!(idle || attack)) {
      draw(p.body,0,0,0,1,1,flash);
      return;
    }
    const sway = Math.sin(3.6*time+i), swing = Math.sin(phase-0.78)*run;
    const hip = attack ? s.castHip : s.hip;
    if(p.train) draw(p.train,run*0.03,0,0,1,1,flash);
    if(idle && i===3) oval(112,158,18,26,'#9f3b28',0.52);
    if(idle && i===0) oval(109,147,14,26,'#acb2e3',0.46);
    if(idle && i===6) {
      oval(125,138,9,19,'#241e2b',0.3);
      oval(96,84,7,11,'#171627');
    }
    if(idle && i===7) oval(121,138,10,19,'#ac7959',0.49);
    if(attack && i===1 && run>0.16) {
      line(47,205,76,185,19,'#26336a');
      line(48,206,76,188,14,'#c6d4fd');
    }
    if (run > 0.16) {
      const legs = idle ? p : rig(i,0,s.walk);
      stride(s,legs,hip,phase,run,tilt,bob,travel);
    } else if (attack) {
      draw(p.feet,0,0,0,1,1,flash);
      draw(p.boot,0,0,0,1,1,flash);
    }
    else for (let j=0; j<2; j++) draw(p['leg'+j],0,0,0,1,1,flash);
    if (idle) {
      const lag = (0.052*sway + run*0.085*travel + swing*0.091) * (i===6 ? 0.78 : 1);
      draw(p.hair,lag,-swing*2,Math.sin(time*4)*2,1.025,1.01,flash);
      const wing = i===0 ? Math.sin(6*time)*0.16 + run*0.21 : i===2 ? -lag*0.75 : i===1 ? lag*0.71 : 0.043*sway+0.1*swing;
      if(i<3||i===5) draw(p.wing,wing,0,0,1.03,1.015,flash);
      if(i===4) {
        if(run>0.16) oval(130,169,46,22,s.coat);
        draw(p.hem,run*0.068*Math.sin(phase),-run*4,-run*(10+6*Math.cos(phase*2)),1.03,1,flash);
      }
      draw(p.body,0,0,0,1,1,flash);
      if(i===3||i===4||i===6||i===7) draw(p.wing,i===7 ? -2.1*wing : wing,0,sway*2,1.02,1.025,flash);
      const arm = 0.041*sway + (Math.cos(phase-0.24)*-0.35-0.07)*run - ready*0.19;
      draw(p.sleeve,arm,0,-run*2,1.05,1.04,flash);
    } else {
      const reach = [0.35,0.12,0.2,0.16,0.14,0.21,0.22,0.16][i];
      const arm = clamp(angle*0.69+reach,-0.58,0.63) + 0.09 - 0.25*pulse;
      const [ax,ay] = s.arm, [hx,hy] = s.hand;
      const dx = 4*pulse, dy = -3*pulse;
      // Overlap shoulder and cuff across the full aiming arc.
      oval(ax+1,ay+3,14,13,s.coat);
      draw(p.body,0,0,0,1,1,flash);
      draw(p.hand,arm,dx,dy,1.06,1.03,flash);
      const ex = ax+dx+(hx-ax+23)*Math.cos(arm)-(hy-ay)*Math.sin(arm);
      const ey = ay+dy+(hx-ax+23)*Math.sin(arm)+(hy-ay)*Math.cos(arm);
      const scale = 0.48+pulse*0.69;
      ctx.save();
      ctx.translate(ex,ey);
      ctx.rotate(0.24 - pulse*0.45);
      ctx.scale(scale,scale);
      star(0,0,22,heroes[i].c);
      star(0,0,12,heroes[i].c,Math.PI/4);
      star(0,0,15,'#fff');
      ctx.restore();
    }
  }
  function paint(i,x,y,size,left,pose,tilt,lift,scaleY,run,phase,pitch,pulse,flash,travel=1,skill=Infinity,time=r.time,ready=0) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale((left?-1:1)*size/240, size/240);
    ctx.translate(0,lift);
    ctx.rotate(tilt);
    ctx.scale(1+(1-scaleY)*0.38,scaleY);
    if (skill < 1) {
      ctx.save();
      ctx.translate(0,-115);
      sigil(i,skill,heroes[i].c);
      ctx.restore();
    }
    ctx.translate(-120,-238);
    dress(i,pose,time,run,phase,pitch,pulse,flash,tilt,lift,travel,ready);
    ctx.restore();
  }
  function companion(i,x,y,size,casting,left,offset=0) {
    const phase = r.time*4.1+i+offset;
    const shot = casting>0;
    const pose = shot ? 5 : (r.time+offset+i*0.4)%3.4<0.105 ? 1 : 0;
    paint(i,x,y,size,left,pose,Math.sin(phase)*0.049-(shot?0.064:0),Math.sin(phase)*6,1,0,0,0,shot ? Math.sin(Math.PI*casting) : 0,0);
  }
  function slide(roll, total, vertical=0) {
    const f = clamp(1-roll/total,0,1);
    return [0.1+0.12*Math.sin(f*Math.PI)+vertical*0.16,-8*Math.sin(f*Math.PI),0.87+0.14*Math.sin(f*Math.PI)];
  }
  function trail(x,y,size) {
    const m = r.motion;
    if (!m?.trail || r.time - m.lastDash > 0.2) return;
    ctx.save();
    for(const a of m.trail) {
      const life = 1-(r.time-a.t)/0.19;
      if (life<=0) continue;
      ctx.globalAlpha = 0.38*life;
      const tx = x + a.x-r.x, ty = y+(r.maze?1:-1)*(a.y-r.y);
      paint(hero.i,tx,ty,size,a.left,2,...slide(a.roll,r.maze?0.24:0.34,r.dashY),0,0,0,0,0);
    }
    ctx.restore();
  }
  function player(x,y,size,state=r,chosen=hero) {
    const r=state, hero=chosen;
    const m = r.motion || {};
    const t = r.time, i = hero.i, air = r.air;
    const castAge = m.cast ? t-m.cast.t : Infinity;
    const shotAge = m.shot ? t-m.shot.t : Infinity;
    const afterDash = m.lastDash!=null ? t-m.lastDash : Infinity;
    const casting = castAge < [0.66,0.79,0.51,0.91,0.66,0.44,0.95,0.8][i];
    const aiming = shotAge < 0.155 || casting;
    const aim = casting ? m.cast : m.shot;
    const next = r.maze ? r.gun.attack : r.atk;
    const ready = !aiming && next>0 && next<0.105 ? ease(1-next/0.105) : 0;
    let left = aiming || shotAge<0.29 ? aim.left : r.dir<0;
    const phase = tau * ((m.stride || 0)%1), step = Math.cos(phase);
    let run = m.speed || 0;
    const travel = (m.vx||0) * (left?-1:1);
    const breath = Math.sin(3.6*t+i);
    const hit = r.hit>0 ? r.hit / (r.maze ? 0.22 : 0.23) : 0;
    let pitch = aim?.pitch||0;
    let lift = -run * (2+11*step*step);
    let tilt = run*(0.095*travel+0.029*Math.sin(phase)) + breath*0.012 - ready*0.07;
    let sy = 1 + breath*0.016 + run*(step*step-0.6)*0.036 - ready*0.042;
    let pose = run<0.03 && (t+0.31*i)%3.33<0.116 ? 1 : 0;
    let pulse = shotAge<0.155 ? 1-ease(shotAge/0.155) : 0;
    if (aiming) {
      pose = 5;
      tilt += 0.044 - 0.118*pulse;
      if (casting) {
        switch(i) {
          case 0:
            pose = castAge<0.16 ? 4 : castAge<0.29 ? 3 : 5;
            lift -= 29*Math.sin(Math.PI*castAge/0.66);
            pitch -= (0.66-castAge)*1.5;
            break;
          case 1:
            pose = castAge<0.073 ? 2 : 5;
            pulse = 1 - (castAge/0.105)%1;
            tilt -= pulse*0.084;
            sy -= 0.05*pulse;
            break;
          case 2:
            pose = castAge<0.13 ? 3 : castAge<0.3 ? 4 : 5;
            tilt += Math.sin(castAge*tau/0.51)*0.28;
            lift -= Math.sin(Math.PI*castAge/0.51)*30;
            break;
          case 3: {
            const charging = r.maze ? r.gun.charge>0 : !!r.charge;
            const f = Math.min(1,castAge/0.6);
            if (charging) {
              pose = 0;
              tilt -= 0.11*f;
              sy -= 0.11*f;
            } else {
              pulse = 1-ease((castAge-0.6)/0.27);
              tilt += 0.14*pulse;
            }
            break;
          }
          case 4:
            pose = castAge<0.13 ? 3 : castAge<0.42 ? 4 : 5;
            lift -= Math.sin(Math.PI*castAge/0.66)*25;
            tilt += Math.cos(castAge*7.6)*0.09;
            break;
          case 5:
            pose = castAge<0.095 ? 2 : castAge<0.32 ? 5 : 4;
            pitch = -0.96+ease((castAge-0.085)/0.22)*1.6;
            tilt += Math.sin(castAge*12)*0.16;
            break;
          case 6:
            pulse = 1 - ease(castAge % 0.28 / 0.22);
            // Jump on the third hit, landing into the finisher.
            pose = castAge < 0.56 || castAge >= 0.84 ? 5 : castAge < 0.7 ? 3 : 4;
            if (pose !== 5) lift -= 22 * Math.sin(Math.PI * (castAge-0.56) / 0.28);
            sy -= 0.065*pulse;
            tilt += 0.09 * Math.cos(tau * castAge / 0.56);
            break;
          case 7:
            pose = castAge < 0.12 ? 3 : castAge < 0.27 ? 4 : 5;
            pulse = Math.sin(Math.PI * castAge / 0.8);
            lift -= 18*pulse;
            tilt -= 0.11*pulse;
            break;
        }
      }
    }
    if (air) {
      const u = clamp(air.t/air.duration,0,1);
      pose = u<0.51 ? 3 : 4;
      tilt = Math.cos(u*Math.PI)*0.13;
      run = 0;
      sy = 1+0.043*Math.cos(u*tau);
      if (air.dive) {
        pose = 4;
        left = air.to < air.from;
        tilt = 0.38 - 0.31*u;
        lift = -5 * (1-u);
        sy = 0.93 + 0.19 * Math.sin(u*Math.PI);
        pitch = 0.98;
      }
    }
    if (r.land>0 || afterDash<0.14 && !air) {
      const squash = Math.max((r.land||0)/0.1,1-afterDash/0.14);
      sy -= 0.13*squash;
      tilt -= 0.09*squash;
    }
    if (hit>0) {
      pose = hit>0.33 ? 2 : 0;
      tilt = -0.18*Math.sin(hit*2.7);
      sy = 1-0.13*hit;
      lift = -12*Math.sin(hit*Math.PI);
      run = 0;
    }
    if (r.rollTime>0) {
      pose = 2;
      const dx=r.maze ? r.dashX : r.rd;
      left = dx ? dx<0 : r.dir<0;
      [tilt,lift,sy] = slide(r.rollTime,r.maze?0.24:0.34,r.dashY);
      if (r.maze) {
        ctx.save();
        ctx.translate(x,y-size*0.38);
        ctx.rotate(Math.atan2(r.dashY||0,dx));
        ctx.scale(size/50,size/50);
        ctx.globalAlpha *= 0.42 + 0.42*Math.sin(r.rollTime*Math.PI/0.24);
        for(let j=0;j<4;j++) {
          const start=-18-((r.rollTime*170+j*13)%22);
          line(start,8*j-12,start+13,8*j-12,1.1,j%2?'#f2feff':hero.c);
        }
        ctx.restore();
      }
      run = 0;
    }
    if (run>0.45 && !air && !r.rollTime) {
      const u = ((m.stride || 0)*2)%1;
      ctx.save();
      ctx.globalAlpha *= run*(1-u)*0.7;
      for(let j=0;j<3;j++) {
        const x0=x-((m.vx||0)*(0.17+0.43*u)+(j-1)*0.068)*size;
        const y0=y-((m.vy||0)*0.47*u+u*(0.09+0.067*j))*size;
        rect(x0,y0,1.7,1.7,j===0?'#fff':hero.c);
      }
      ctx.restore();
    }
    if (r.inv>0 && !hit && !r.rollTime) ctx.globalAlpha *= 0.84+0.14*Math.sin(t*39);
    const direction=travel < -0.35 ? -1 : 1;
    paint(i,x,y,size,left,pose,tilt,lift,sy,run,phase*direction,pitch,pulse,Math.max(0,hit-0.38),0.67+0.33*Math.abs(travel),castAge,t,ready);
    ctx.globalAlpha = 1;
  }
  return { player, companion, trail };
})();
