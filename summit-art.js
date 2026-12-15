// The summit cast shares a 100-unit baseline and the regular creature animation clock.
// This also draws portraits without depending on a live run or the sprite atlas.
function drawSummitFoe(g, id, x, y, size, time = 0, foe = null, flip = false, motion = {}) {
  const { load = 0, release = 0, exit = 0, flash = 0, heat = 0 } = motion;
  const hot = foe?.phase === 2 || motion.hot;
  const beat = time * (hot ? 6.3 : 4.5), bob = Math.sin(beat);
  const tau = Math.PI * 2, dark = '#200e36', gold = '#ffbd40', lemon = '#fff69b', white = '#fffdf5';
  const paint = (fill, stroke, w = 3) => {
    if (fill) {
      g.fillStyle = flash > 0.55 && fill !== dark ? '#ffecf7' : fill;
      g.fill();
    }
    if (stroke) {
      g.lineWidth = w;
      g.strokeStyle = stroke;
      g.stroke();
    }
  };
  const path = (pts, fill, stroke = dark, w) => {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i+1]);
    if (fill) g.closePath();
    paint(fill, stroke, w);
  };
  const line = (c, w, ...pts) => path(pts, null, c, w);
  const oval = (x, y, a, b, c, border = dark, rot = 0, w = 3) => {
    g.beginPath();
    g.ellipse(x, y, a, b, rot, 0, tau);
    paint(c, border, w);
  };
  const both = fn => {
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(sign, 1);
      fn(sign);
      g.restore();
    }
  };
  const star = (x, y, v, c) =>
    path([x,y-v,x+v*.25,y-v*.25,x+v,y,x+v*.25,y+v*.25,x,y+v,x-v*.25,y+v*.25,x-v,y,x-v*.25,y-v*.25], c, null);
  const coin = (x, y, s) => {
    oval(x, y, s, s, gold, dark, 0, 2);
    oval(x, y, s*.63, s*.63, '#ff922b', lemon, 0, 1.7);
    line(lemon, s*.24, x,y-s*.35,x,y+s*.35);
  };
  const eyes = (cx, y, d, color, angry = true) => {
    g.save();
    g.translate(cx,y);
    both(() => {
      const h = Math.cos(time * 2.11 + id) > 0.988 ? 0.85 : d * 0.59;
      oval(d, 0, d*.73, h, color, dark, angry ? -0.28 : 0, 2.3);
      if (h > 1) {
        oval(d*.88, -0.2, d*.27, h*.82, dark, null);
        oval(d*.88+1, -h*.35, 1.15, 1.15, white, null);
      }
      if (angry) line(dark, 3.8, d*.25,-1,d*1.74,-d*.72);
    });
    g.restore();
  };
  g.save();
  g.lineJoin = g.lineCap = 'round';
  g.translate(x, y);
  g.scale((flip ? -1 : 1) * size / 100, size / 100);
  g.rotate(-exit*.97 + release*.055 - flash*.045);
  g.translate(-2*load + release*5, -49 + bob*2 + 4*load - 4*release);
  const stretch = 1 - .1*load + .062*release + .06*heat;
  g.scale(1.01 / stretch, stretch * (1 - .42*exit));
  if (id === 40) {
    // Bellows breathe in before each volley, then thrust two independent fists.
    const coal = hot ? '#ba1851' : '#88304b', iron = hot ? '#ff4774' : '#ec4a32';
    both(s => {
      const flick = Math.sin(beat*2+s)*5;
      path([9,-14,11,-34,19,-27,26,-42+flick,30,-30,39,-34,33,-9], '#ff6421');
      path([19,-14,25,-30+flick,28,-21,35,-25,29,-11], '#ffea67', null);
      path([6,27,24,25,35,37,33,43,8,43], coal);
      line(iron,3,15,37,27,37);
    });
    path([-29,-22,0,-31,29,-22,34,20,23,34,-23,34,-34,20], iron);
    path([-29,-16,-16,-22,-20,22,22,22,26,-14,33,21,24,33,-23,33,-33,20], coal, null);
    path([-30,-20,-20,-28,-4,-29,0,-40,8,-42,10,-27,26,-24,31,-14,1,-19], gold);
    path([-23,10,-17,3,17,3,23,10,18,24,-18,24], '#ff7528');
    path([-15,19,-11,10,-6,15,0,5,6,15,12,9,16,19], lemon, null);
    for (const dx of [-13,-4,5,14]) line(dark,3,dx,5,dx,22);
    eyes(2,-7,11, hot ? lemon : white);
    both(s => {
      g.translate(33+release*5,9 + s*4*bob - 11*load + 8*release);
      g.rotate(.26 - load*.35 + release*.28);
      oval(0,0,13,15,coal);
      path([-12,-10,5,-15,14,-7,13,7,4,15,-8,11,-13,4], iron);
      line(gold,3,-10,1,11,-5);
      line(gold,3,1,-12,4,11);
      line('#ffa27f',2,-8,-8,-4,-10);
    });
  } else if (id === 41) {
    // Counter-rotating masks guard a suspended crystal.
    oval(0,-3,34,34,null,'#603286',0,7);
    oval(0,-3,34,34,null,'#ffd476',0,2.6);
    both(s => {
      const tint = s < 0 ? '#9552f5' : '#198bd4', light = s < 0 ? '#ff92ed' : '#5cfff7';
      g.translate(23 + 3*bob - load*5 + release*7,s*Math.sin(beat*.61)*6 - 2);
      g.rotate(.18 + s*.13*bob);
      path([-17,-12,-9,-23,4,-20,22,-32,16,-10,24,0,13,10,11,24,-9,18,-19,9],tint);
      path([-10,-17,1,-13,15,-22,9,-7,16,0,6,15,-5,11,-13,2],light,null);
      path([-13,-8,14,-6,6,7,-4,10,-14,1],dark,null);
      oval(0,-1,8,5,hot?'#ffbadc':white,dark,.21,1.7);
      oval(-1,-1,2.6,4,tint,dark,0,1.4);
      line(white,1.8,-8,-13,0,-11);
      star(8,-16,3.4,white);
      path([-6,16,6,22,0,38,-10,26],light);
    });
    const reach = 18 + 5*release + 2*bob;
    path([0,-reach-4,10,-1,0,reach+6,-10,-1],gold);
    path([0,-reach+2,6,-1,0,reach-2,-4,-1],hot?'#ff467e':'#f459cb',null);
    star(0,-3,6,white);
  } else if (id === 42) {
    // A sealed letter with a mechanical halo and jointed feather panels.
    const ink = hot ? '#ab2867' : '#4855b2', wing = hot ? '#ff95b9' : '#91c7ff';
    g.save();
    g.translate(0,-8);
    g.rotate(time * (hot ? 1.6 : .76));
    oval(0,0,33,33,null,dark,0,7);
    oval(0,0,33,33,null,gold,0,3);
    for(let i=0;i<8;i++) {
      g.rotate(tau/8);
      path([0,-41,4,-33,0,-27,-4,-33],i%2 ? gold : lemon,dark,1.9);
    }
    g.restore();
    both(() => {
      g.translate(18,1);
      g.rotate(.13*bob - .25*load + .31*release);
      for(let i=2;i>=0;i--){
        const d = i*11;
        path([-6,0,15,2+d-14,33-i*3,d-32,30-i*3,d-14,13,d,0,12+d], wing);
        path([1,d,26-i*3,d-20,20-i*3,d-10],white,null);
      }
      path([-18,16,-3,15,4,38,-11,30,-18,46],ink);
    });
    path([-29,-10,0,-32,29,-10,29,19,24,24,-24,24,-29,19], white);
    path([-27,-8,0,13,27,-8,0,-28],ink);
    path([-27,21,-3,3,3,3,27,21],wing,dark,2.5);
    eyes(1,-10,9,hot?lemon:white);
    oval(0,9,12,12,'#f5365c');
    oval(0,9,8,8,'#b32059',gold,0,2);
    star(0,9,7,lemon);
    star(0,-30,10,lemon);
  } else if (id === 43) {
    // The landlord's stovepipe hat and moustache ride on a coin-operated piggy bank.
    both(s=>{
      path([9,-16,23,-28,33,-23,27,-6], '#e75468');
      path([8,24,29,23,32,37,15,39], '#77275b');
      coin(34,6+6*Math.sin(beat+s)-release*14,11);
    });
    oval(0,5,33,30,'#ff8ca0');
    path([-17,-24,-19,-42,14,-42,17,-25,24,-23,24,-18,-23,-18,-23,-24],'#443369');
    line(gold,4,-13,-28,12,-28);
    coin(1,-30,7);
    eyes(1,-3,12,white);
    oval(1,11,13,8,'#ff586c');
    for(const dx of [-4,6]) oval(dx,11,2,3,dark,null);
    both(()=>path([0,19,9,15,17,17,23,11,22,21,12,25,1,21], '#582249',dark,2.1));
    star(18,-5,5,lemon);
  } else if (id === 44) {
    const angle = time*1.51 + .42*release;
    for(let i=0;i<4;i++) {
      const a = angle+i*tau/4, offset=6+2*bob+(i===0?7*release:0);
      g.save();
      g.translate(Math.cos(a+.785)*offset,Math.sin(a+.785)*offset);
      g.beginPath();
      g.moveTo(0,0);
      g.arc(0,0,35,a,a+tau/4);
      g.closePath();
      paint(['#f58b49','#21d1c1','#ee479d','#9472ff'][i],dark);
      g.restore();
    }
    oval(0,0,25,24,'#393170');
    eyes(0,-5,10,'#aafffa',false);
    path([-9,7,10,7,7,13,0,17,-7,13],white,dark,2);
    both(()=>path([0,26,15,20,14,35,1,31], '#ff425e'));
    line(dark,6,19,27,44,-18-10*load);
    line(lemon,2,19,27,44,-18-10*load);
    oval(27,13,7,7,white);
    star(44,-18-10*load,7,lemon);
  } else if (id === 45) {
    const tilt = Math.sin(beat*.4)*.16 + ((foe?.turn || 0)%2?-1:1)*release*.42;
    path([0,-22,23,6,17,32,0,43,-17,32,-23,6], '#734ac5');
    path([-16,10,16,10,0,35], '#bb8aff',null);
    path([-25,-12,-13,-23,12,-23,25,-12,21,12,0,21,-21,12],gold);
    oval(0,-2,20,15,'#42356d');
    eyes(0,-3,9,'#99f6ff');
    g.save();
    g.translate(0,-25);g.rotate(tilt);
    line(dark,8,-38,0,38,0);
    line(lemon,3,-37,0,37,0);
    both(s=>{
      g.translate(34,1);g.rotate(-tilt*s);
      const c=s>0?'#76eafa':'#ff7d8d';
      line(dark,3,-12,24,0,0,12,24);
      path([-13,23,13,23,8,33,0,37,-8,33],c);
      line(white,2,-7,26,7,26);
    });
    path([0,-17,10,-2,0,6,-10,-2],gold);
    star(0,-4,7,white);
    g.restore();
  }
  g.restore();
}
