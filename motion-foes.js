// Enemy poses and motion profiles.

const creatures = (() => {
  const { rig, draw, oval, star, line, ease } = joints;
  const tau = Math.PI*2;
  const wings = new Set([3,4,8,15,16,24,30]);
  const air = new Set([0,3,4,7,8,15,16,24,26,28,30,32,33]);
  const rolling = new Set([9,18,26,31]);
  const cuts = [
    // 0–5  长鼻、限流牌、纸带、反射盾、金币蝠、旧电脑
    [['nose',65,81,[0,71,67,71,77,78,77,86,64,90,0,90]]],
    [['l',31,104,[0,74,20,81,38,89,39,108,19,128,0,127]],
     ['r',128,104,[120,100,130,84,160,78,160,130,134,122,122,111]]],
    [['roll',69,84,[0,145,27,124,25,116,44,99,54,80,79,80,91,89,74,121,63,122,40,160,0,160]],
     ['slip',126,87,[115,76,133,80,160,104,153,126,130,109]]],
    [['l',47,74,[0,45,38,42,32,59,51,73,43,97,22,88,0,106]],
     ['r',118,56,[109,26,160,30,160,80,136,74,120,67]],
     ['shield',102,104,[75,81,105,65,146,78,158,114,132,159,98,160,73,131,66,100]]],
    [['l',34,60,[0,30,41,33,46,44,30,67,22,88,0,83]],
     ['r',121,55,[113,43,128,28,160,26,160,88,133,80]]],
    [['l',37,130,[0,131,53,121,60,138,53,160,0,160]],
     ['r',118,130,[98,124,125,114,160,126,160,160,92,160]]],
    // 6–10  服务器的双拳、四只沙漏、双翼眼、车轮、口水
    [['l',35,94,[0,90,20,91,44,99,48,122,42,137,0,144]],
     ['r',119,94,[111,106,130,92,147,94,160,135,123,146,106,127]]],
    [['l',39,80,[0,24,40,24,46,36,39,70,51,104,21,113,0,99]],
     ['r',121,80,[120,31,160,18,160,103,136,111,112,98,122,77]],
     ['ll',46,112,[0,88,25,86,44,102,55,111,25,135,0,132]],
     ['rr',114,112,[118,102,135,88,160,87,160,134,137,131,105,114]],
     ['tail',80,123,[50,116,99,113,126,160,35,160]]],
    [['l',50,56,[0,10,45,13,61,37,51,53,32,72,15,83,0,93]],
     ['r',110,56,[100,34,115,8,160,10,160,94,134,74,114,59]],
     ['eye',72,84,[38,81,53,70,80,65,110,79,99,93,73,102,50,98]]],
    [['feather',100,80,[91,79,106,61,154,40,160,98,134,101]]],
    [['drool',65,97,[45,95,67,94,78,98,75,111,66,114,63,137,82,144,94,154,85,160,33,160,23,146,52,136,52,110]]],
    // 11–16  叶冠、羊驼、盆栽、话筒、鹦鹉、存档魔
    [['leaf',85,49,[13,25,49,19,49,0,132,0,160,32,154,63,121,59,103,65,86,51,73,68,60,62,41,48,26,49]]],
    [['tail',128,103,[110,89,130,71,160,72,160,119,135,115]],
     ['l',43,134,[19,134,55,134,77,138,76,160,25,160]],
     ['r',107,135,[81,135,132,133,139,160,79,160]]],
    [['l',38,79,[0,25,34,27,47,54,37,96,0,97]],
     ['r',104,86,[108,67,134,52,160,40,160,111,103,98]]],
    [['mic',111,67,[101,45,116,41,132,53,132,73,110,85,83,99,58,101,56,82,79,78,98,73]]],
    [['l',53,104,[0,38,38,51,56,87,51,126,0,131]],
     ['r',101,98,[96,92,113,74,160,46,160,131,113,124]]],
    [['l',33,91,[0,44,32,51,32,107,30,115,0,116]],
     ['r',122,91,[122,57,160,37,160,119,120,115]]],
    // 17–20  双钳、滚轮仓鼠、指针与双铃、筷子
    [['l',45,94,[0,27,35,27,51,53,48,85,59,99,51,108,0,94]],
     ['r',116,94,[109,74,119,33,160,19,160,97,113,104]]],
    [['hamster',72,88,[20,89,51,44,78,51,92,41,111,54,108,76,128,88,117,119,94,122,65,133,43,124,23,111]]],
    [['l',39,39,[0,0,52,0,53,20,32,33,17,62,0,65]],
     ['r',110,35,[98,16,106,0,160,0,160,65,133,56,116,33]]],
    [['sticks',28,104,[0,83,24,85,57,91,70,80,83,84,81,105,29,111,21,128,0,124]]],
    // 21–24  印章冲杆、锅盖、抢答键、光环
    [['l',47,106,[0,32,56,31,60,69,43,84,33,88,45,96,40,111,0,112]],
     ['r',120,100,[114,84,160,74,160,140,134,138,122,115,119,106]],
     ['press',90,88,[43,0,147,0,131,74,115,87,60,87,61,66,47,65]]],
    [['lid',87,41,[47,48,49,9,121,0,144,32,131,59,119,57,108,45,78,41]],
     ['l',44,48,[0,0,54,0,56,46,36,61,0,45]],
     ['r',129,39,[122,0,160,0,160,51,139,57,128,44]]],
    [['l',23,105,[11,97,18,89,33,89,46,106,30,119,12,118]],
     ['r',97,118,[81,115,92,106,107,108,117,125,110,133,88,129]],
     ['button',60,134,[27,131,32,114,43,105,72,104,87,119,87,134]]],
    [['ring',80,25,[8,0,151,0,136,28,101,42,80,26,62,42,22,29]],
     ['l',43,83,[0,22,35,36,48,61,34,83,51,105,40,126,0,115]],
     ['r',119,83,[111,61,127,38,160,17,160,124,123,120,107,102,125,84]]],
    // 25–31  勋章、悬浮车、五根手指、杯中飞沫、键盘、蜂翼、吸口
    [['badge',120,121,[92,108,108,95,136,93,160,114,153,160,97,160,89,136]]],
    [['l',32,105,[0,103,51,103,43,160,0,160]],
     ['r',119,94,[114,91,149,85,160,148,102,149]],
     ['jet',86,110,[50,107,101,107,110,160,57,160]]],
    [['a',34,83,[0,35,24,37,44,66,31,88,0,83]],
     ['b',56,69,[27,9,64,0,66,65,45,77,36,57]],
     ['c',77,60,[64,0,103,0,89,65,65,65]],
     ['d',101,68,[92,43,108,0,143,22,122,62,108,76,87,65]],
     ['e',122,91,[119,74,160,47,160,95,116,105]]],
    [['splash',122,33,[109,0,160,0,160,84,125,77,121,50,123,22]]],
    [['l',48,101,[31,89,49,94,65,100,63,117,31,118]],
     ['r',98,102,[83,99,109,91,121,101,117,118,82,121]]],
    [['l',42,53,[0,8,20,12,46,42,34,57,23,69,0,64]],
     ['r',96,55,[89,41,105,6,160,0,160,86,120,81,99,65]]],
    [['pull',66,112,[18,97,66,99,91,112,96,160,0,160,0,121]]],
    // 32–36  日冕、虾尾、茄子叶、活动箱盖、爆米花
    [['face',68,79,[17,53,29,44,51,35,87,35,108,52,112,77,101,104,87,116,55,121,29,107,17,86]]],
    [['tail',119,125,[98,101,139,97,150,128,129,160,73,160,77,128,105,120]]],
    [['leaf',93,47,[37,0,137,0,145,57,127,58,107,43,91,55,78,48,61,32,43,28]]],
    [['lid',117,76,[0,0,160,0,160,94,124,93,114,81,105,92,23,89,24,74,0,78]]],
    [['corn',82,64,[0,0,160,0,160,69,146,77,127,72,108,76,86,66,66,72,45,63,23,72,0,64]]],
  ];

  function arc(x,y,radius,start,end,width,color) {
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.beginPath();
    ctx.arc(x,y,radius,start,end);
    ctx.stroke();
  }
  function plume(x,y,age,scale) {
    for(let j=0;j<3;j++) {
      const v = (age*1.65+j/3)%1;
      const w = (6+v*9)*scale;
      ctx.save();
      ctx.globalAlpha *= 0.7*(1-v);
      oval(x+Math.sin(v*6+x)*7,y-v*42,w,w*0.94,'#c9edff');
      ctx.restore();
    }
  }
  function thumb(p,k,age,t,power,direction) {
    const delayed = t>=-0.14 && t<0.14 ? Math.cos(t*Math.PI/0.28) : 0;
    const squeeze = Math.sin(age*5+k*0.63)*0.05;
    const amount = (2-k)*0.105*power+squeeze;
    const part = p['abcde'[direction ? 4-k : k]];
    oval(part.x,part.y,13,13,'#ffcd23');
    draw(part,amount*(direction?-1:1),0,delayed*5,1.04,1-power*0.14-delayed*0.22,delayed*0.83);
  }
  function articulate(e, p, a) {
    const { id, age, distance=0 } = e;
    const { load, release, power, flash, firing, elapsed, hot, rush, heat, left, impact=0 } = a;
    const wave = age*(hot?7.7:5.2)+id*1.891;
    const sway = Math.sin(wave), beat = Math.sin(distance*0.23+id);
    const aim = e.strikeAngle ?? 0;
    const limb = (name,angle=0,x=0,y=0,sx=1,sy=1,light=0) =>
      draw(p[name],angle,x,y,sx,sy,Math.max(flash,light));
    const body = () => limb('body');
    const tuck = load*0.64 - release;
    const pump = hot ? 1.2 : 1;
    if (wings.has(id)) {
      if(id===30) oval(72,75,35,24,'#ffd630');
      if(id===16) rect(29,72,96,39,'#4569c8');
      const flap = Math.sin(wave*(id===30?4.7:id===24?1.31:2.15))*0.26*pump;
      const lift = flap+load*0.37-release*0.36;
      const sy = Math.max(0.4,1-0.42*Math.max(0,-Math.cos(wave*2))+tuck*0.14);
      const size = 1+0.12*load+0.04*heat;
      limb('l',lift,1,0,size,sy);
      limb('r',-lift,-1,0,size,sy);
    }
    switch(id) {
      case 0:
        oval(40,82,22,10,'#be42ef');
        body();
        limb('nose',-0.018*sway,0,0,1-0.25*load+0.51*release,1.07);
        break;
      case 1: case 6: case 17: {
        const claw = id===17;
        if(id===1) oval(80,96,54,20,'#b80f32');
        if(id===6) {
          plume(18,36,age,0.54+power);
          plume(143,33,age+0.27,0.54+power);
          oval(81,110,52,24,'#721635');
          for(const side of [-1,1]){
            const x=80+side*47;
            line(x,90,x-9*release,114,19,'#34142f');
            line(x,90,x-9*release,114,12,'#94334c');
          }
        }
        body();
        for(let j=0;j<2;j++) {
          const dir = j ? 1:-1;
          const lead = (e.turn%2===j) ? 1:0.62;
          const rotate = claw ? dir*(-0.1+0.18*load-0.48*release+0.1*sway) :
            dir*(0.065*beat + 0.28*load - 0.27*release);
          const lunge = -lead*release*(id===6?13:9);
          limb(j?'r':'l',rotate,dir*3*load+lunge,dir*sway*3-11*load+5*release,
            1+0.17*release*lead,1+0.17*release*lead);
        }
        if(id===6) {
          for(let j=0;j<3;j++) {
            const intensity = Math.min(1,0.23+0.4*hot+0.26*Math.sin(age*7+j)+load+release);
            ctx.save();ctx.globalAlpha *= intensity;
            rect(61,104+j*15,32,4,hot?'#fff1a4':'#ff8055');
            ctx.restore();
          }
          if(power>0.32) star(82,83,14*power,'#ffde80');
        }
        break;
      }
      case 2:
        oval(67,95,27,16,'#4b8715');
        body();
        limb('roll',0.089*sway-0.11*load+0.18*release,0,0,1,0.92+0.1*Math.sin(wave+1)+0.25*release);
        limb('slip',0.16*Math.sin(wave+1),0,-4*load);
        break;
      case 3:
        oval(93,96,31,30,'#e5531d');
        body();
        limb('shield',0.055*sway+0.2*load-0.1*release,-12*release,-7*load,
          1+0.12*release,1+0.12*release);
        if(load>0.3) star(100,92,13*load,'#fff');
        break;
      case 4: case 15: case 16: case 30:
        body();
        if(id===4) star(58,101+7*sway,6+7*power,'#fffaad',wave);
        if(id===16) rect(62,125,38*(0.5+0.45*sway),3,'#a3fcff');
        if(id===30) star(46,78,5+7*load,'#fff');
        break;
      case 5: case 12: {
        const u = Math.sin(0.15*distance);
        if(id===12) oval(78,132,50,7,'#ffe7d9');
        limb('l',0.16*u,u*7,-Math.max(0,u)*9,1,1.06);
        limb('r',-0.16*u,-u*7,Math.min(0,u)*9,1,1.06);
        if(id===12) limb('tail',0.27*Math.sin(wave*2)-0.33*load);
        body();
        if(id===5) {
          const scan=36+56*((age*0.92)%1);
          rect(31,scan,70,3,'#7bfeffa6');
          if(load>0) star(98,44,18*load,'#abffff');
        }
        break;
      }
      case 7: {
        const curl = 0.13*sway+0.35*load-0.32*release;
        oval(81,97,40,31,'#7914ac');
        limb('tail',0.12*Math.sin(wave+1.1),0,-3*load,1+0.16*release,1+0.05*sway);
        limb('ll',0.13*Math.cos(wave)+curl*0.77,3,0,1.04,1.04);
        limb('rr',0.13*Math.cos(wave)-curl*0.77,-3,0,1.04,1.04);
        body();
        limb('l',curl,2,-2,1.06,1.04);
        limb('r',-curl,-2,-2,1.06,1.04);
        if (load || release) {
          const d = power*(hot?1.12:1);
          oval(80,106,13*d,12*d,'#331550');
          arc(80,106,14*d,wave,wave+5,3,'#fed4ff');
        }
        break;
      }
      case 8: {
        const blink = ease(Math.abs(((age+0.64)%2.78)-1.39)/0.105);
        oval(75,83,37,19,'#680e59');
        body();
        limb('eye',0,0,0,1,Math.max(0.04,blink*(1-0.48*load+0.15*release)));
        if(blink>0.6) star(76,77,4+11*power,'#ffefff',age*3);
        break;
      }
      case 9:
        body();
        for(const x of [41,108]){
          for(let k=0;k<3;k++){
            const angle = -distance/19+tau*k/3;
            arc(x,135,17,angle,angle+0.92,3,'#c3e2fb');
          }
          oval(x,135,3,3,'#d3dbff');
        }
        limb('feather',0.21*Math.sin(2.1*wave)-load*0.46+0.13*rush,-3,1);
        break;
      case 10:
        oval(62,116,20,26,'#f04b9d');
        oval(62,139,25,9,'#e14593');
        body();
        limb('drool',Math.cos(wave)*0.05+0.32*release,0,0,1,0.88+0.13*sway-0.23*load+0.14*release);
        break;
      case 11: case 34:
        oval(83,54,32,20,id===34?'#af37ce':'#df1844');
        body();
        limb('leaf',0.113*sway+0.24*release,0,-4*power,1+0.13*load,1+0.09*sway);
        if(load>0.25) star(55,95,12*load,'#fff');
        break;
      case 13:
        limb('l',0.2*sway+0.32*tuck,4,2);
        limb('r',0.2*sway-0.32*tuck,-4,1);
        body();
        break;
      case 14:
        oval(90,81,33,21,'#ffc51c');
        body();
        limb('mic',0.051*sway+0.09*load-0.1*release);
        if(power>0) arc(118,64,11+release*4,0,5,3,'#85fbff');
        break;
      case 18: {
        // The cage rotates around the hamster. The stand stays grounded.
        oval(80,82,55,59,'#4c3550');
        body();
        const spin = -distance/55;
        for(let j=0;j<14;j++){
          const q = spin+j*tau/14;
          arc(80,80,63,q,q+0.21,4,'#ffe1f9');
        }
        limb('hamster',0.12*beat-0.12*load,-1,-Math.abs(beat)*6,1.04,1-0.12*load+0.05*beat);
        break;
      }
      case 19: {
        const bell = (0.05 + power*0.4+0.09*hot)*Math.sin(age*45);
        limb('l',bell,3,1);
        limb('r',-bell,-3,1);
        body();
        if (e.parts && !e.parts[0].hp) {
          line(73,79,82,85,6,'#521834');
          oval(73,79,6,6,'#ffad78');
          break;
        }
        const sweep = e.boss && e.turn%2 && elapsed<2.35;
        // The warning sweeps in 30 degree steps every 0.26 seconds.
        const step = e.beats?.length
          ? Math.min(e.beats.length-1,e.beats.filter(t=>age>=t).length)
          : clamp(Math.floor((elapsed-0.84)/0.26)+1,0,hot?5:3);
        const hand = sweep ? aim+(step-1)*tau/12 : Math.floor(age*5)*tau/24;
        const dx = 39*Math.cos(hand)*(left?1:-1), dy = 39*Math.sin(hand);
        line(73,79,73+dx,79+dy,7,'#521834');
        line(73,79,73+dx,79+dy,4,'#ffdf80');
        oval(73,79,6,6,'#fffacf');
        if (impact) star(73+dx,79+dy,18*impact,'#ffe975');
        break;
      }
      case 20:
        oval(43,100,36,20,'#ffe8d3');
        body();
        limb('sticks',0.12*sway-0.3*load+0.13*release,4*release,-7*load);
        break;

      case 21: {
        const drive = 14*release - 14*load;
        rect(72,59,36,34,'#89254e');
        line(116,101,131,107,13,'#342146');
        limb('press',0,0,drive,1,1+0.06*sway);
        body();
        limb('l',0.086*sway+0.29*tuck,2,-6*load+15*release);
        limb('r',-0.086*sway-0.22*tuck,-2,5*release-12*load);
        if (release>0) {
          rect(41,143,84,4,'#ff617d');
          star(42,142,17*release,'#ffdca4');
          star(128,142,14*release,'#ffdca4');
        }
        break;
      }
      case 22: {
        const steam = 0.55+load+0.65*rush;
        plume(32,33,age,steam);
        plume(133,36,age+0.18,steam);
        limb('l',-0.07*sway,0,-6*load,1,1.1);
        limb('r',0.07*sway,0,-5*load,1,1.1);
        limb('lid',0.05*sway+0.14*load,0,-10*load-3*sway+3*release);
        body();
        rect(61,119,22+12*power,5,rush?'#fff':'#66f9ff');
        break;
      }
      case 23: {
        oval(64,105,53,30,'#ffe5d3');
        oval(99,123,16,14,'#ffe5d3');
        rect(25,124,61,12,'#331c49');
        body();
        const press = Math.max(release,impact,0.11+0.1*Math.sin(3*wave));
        limb('button',0,0,0,1+0.08*press,1-0.56*press);
        limb('l',0.17*load,8*press,12*press-12*load);
        limb('r',-0.28*load,-6*press,5*press-8*load);
        if(press>0.23) star(56,115,14*press,'#fff6ab');
        break;
      }
      case 24:
        limb('ring',0.043*sway,0,-7*load-3*sway,0.94+0.12*power,1+0.09*sway);
        body();
        oval(81,82,9+8*load,12-7*load,'#690f88ce');
        star(85,77,5+13*power,'#ffffdf',wave);
        break;
      case 25:
        oval(112,114,19,20,'#a84f29');
        body();
        limb('badge',0.1*sway-0.21*tuck,0,-6*load,1+0.23*release,1+0.23*release);
        break;
      case 26:
        for(let k=0;k<3;k++) {
          const thrust = 0.71+0.29*Math.sin(wave*4.1+k*2)+0.43*load+0.5*rush;
          limb(['l','jet','r'][k],-rush*0.39,0,0,1.03,thrust);
        }
        body();
        if(rush || load>0) {
          star(32,83,14*power,'#fff5aa');
          star(85,82,17*power,'#fff5aa');
        }
        break;
      case 27:
        for(let k=0;k<5;k++) {
          const dt=e.beats?.[k]!=null ? age-e.beats[k] : elapsed-0.85-k*0.19;
          thumb(p,k,age,e.boss && e.turn%4===1 ? dt : 9,load+release*0.47,!!(e.side>0)===left);
        }
        body();
        if(e.boss && e.turn%4===1 && elapsed>1.28 && elapsed<1.84) {
          const tap = Math.sin(Math.PI*(elapsed-1.28)/0.56);
          ctx.save();
          ctx.globalAlpha *= tap;
          line(117,88,143,59-15*tap,20,'#93317c');
          line(117,88,143,59-15*tap,15,'#fff79e');
          star(143,53-16*tap,15,'#fff');
          ctx.restore();
        }
        break;
      case 28:
        body();
        limb('splash',-0.18*sway,release*9,-release*12,1+0.14*sway,1+0.31*power);
        break;
      case 29:
        rect(31,94,86,24,'#64bb23');
        body();
        limb('l',-0.18*load,1,Math.sin(wave*4)*3-7*load+6*release);
        limb('r',0.18*load,-1,-Math.sin(wave*4)*3-6*load+6*release);
        break;
      case 31:
        body();
        limb('pull',0.064*sway,0,0,0.93+power*0.23,0.91+0.13*sway);
        for(let j=0;j<3;j++) {
          const v=(age*2.7+j/3)%1;
          const x=8+j*13+33*v;
          line(x,149-37*v,x+5,143-37*v,3,'#9eeaff');
        }
        break;
      case 32: {
        // Spin just the corona. The sunglass mask remains facing the player.
        const spin = age*(hot?1.33:0.74)+release*0.17;
        ctx.save();
        ctx.translate(68,79);
        ctx.rotate(spin);
        ctx.scale(1+power*0.055,1+power*0.055);
        ctx.translate(-68,-79);
        oval(68,79,56,52,'#ffc50e');
        body();
        ctx.restore();
        oval(68,79,55,54,'#ffb21e');
        oval(68,79,50,48,'#c76918');
        oval(68,79,47,45,'#ffda1d');
        limb('face',0.038*sway,0,-2*load,1,1);
        star(86,64,6+12*power,'#fff');
        break;
      }
      case 33:
        limb('tail',-0.25*Math.cos(wave*2)+0.39*tuck,1,-3,1,1+0.12*load);
        body();
        break;
      case 35: {
        const open = 0.055+0.06*sway+0.27*load+0.13*release;
        ctx.beginPath();
        ctx.moveTo(21,77-96*open);ctx.lineTo(110,65);
        ctx.lineTo(110,107);ctx.lineTo(21,107);ctx.closePath();
        ctx.fillStyle='#571329';ctx.fill();
        line(22,82-96*open,22,111,5,'#c08015');
        oval(64,97,17,8,'#fd557d');
        body();
        limb('lid',open,0,0,1,1.02);
        if (release>0) star(38,83,16*release,'#ffe29c');
        break;
      }
      case 36:
        oval(74,64,64,16,'#ffdc91');
        body();
        limb('corn',0.034*sway,0,3*sway-6*power);
        if(firing) for(let j=0;j<3;j++) {
          const v=elapsed/0.4;
          const x=48+j*23+(j-1)*17*v, y=43-Math.sin(v*Math.PI)*(23+j*7);
          oval(x,y,9,9,'#813923');oval(x,y-1,7,7,'#fff2b6');
        }
        break;
    }
  }

  function pose(e, x, y, size, left, a) {
    const { id,age,distance=0 } = e;
    if (id >= 40 && id <= 45) return drawSummitFoe(ctx, id, x, y, size, age, e, left, a);
    if (id >= 37 && id <= 39) return drawRiftBoss(ctx, id, x, y-size/2, size, e, a, left);
    const p = rig(id,null,cuts[id]);
    if (!p) return;
    const { load,release,hot,flash,rush,brake,heat,elapsed,exit=0 } = a;
    const cycle = age*(hot?7.3:5.3)+id*1.61;
    const stride = distance/(e.boss?13:7)+id;
    const heavy = e.boss || e.cap || e.elite;
    const spawn = 1-ease(age/0.21);
    const float = air.has(id);
    const wheel = rolling.has(id);
    const hop = float ? 5+6*Math.sin(cycle) : wheel ? 1.1*Math.sin(cycle*2) :
      Math.abs(Math.sin(stride))*(heavy?3.1:7.5);
    const bodyWave = Math.sin(cycle)*(wheel?0.011:0.025);
    const slam = (id===21 || id===23 || id===5 || id===29);
    const retreat = (slam ? 1:0.65)*load;
    const squash = slam ? 0.17*release-0.05*load : 0.13*load-0.065*release;
    const scaleY = 1+bodyWave-squash-0.09*rush-0.12*brake+0.065*heat-0.24*spawn;
    const scaleX = 1-0.62*bodyWave+0.59*squash+0.085*rush+0.09*brake+0.05*heat;
    const bank = wheel ? 0.02*Math.sin(cycle) : float ? 0.049*Math.sin(cycle+0.32) :
      0.058*Math.cos(stride)*(heavy?0.67:1);
    const lean = id===19 && e.boss && e.turn%2 ? 0 :
      bank+0.124*retreat-0.104*release-0.18*rush+0.105*brake+0.11*flash;
    const lift = hop+spawn*16+(slam?load*16:0)+heat*8;
    const kick = flash*9 + 7*retreat - 10*release + 6*brake;
    ctx.save();
    ctx.translate(x,y-size*0.5);
    const facing = left?1:-1;
    ctx.scale(facing*size/160,size/160);
    if(rush && !exit) {
      // Streaks run parallel to the real rush vector, including vertical dashes.
      ctx.save();
      ctx.rotate(Math.atan2(e.vy||0,(e.vx||e.sign||-1)*facing));
      for(let j=0;j<4;j++){
        const dx=-73-((age*311+j*18)%41);
        line(dx,-35+j*22,dx+47,-35+j*22,3,'#ffedafbc');
      }
      ctx.restore();
    }
    if(exit) {
      ctx.translate(36*exit,-106*exit*(1-exit)+26*exit*exit);
      ctx.rotate(exit*(e.boss?0.33:0.81));
      ctx.scale(1-exit*0.7,1-exit*0.84);
    }
    // Grounded parts hinge around the contact patch. Flyers bank around their center.
    const gravity = float ? 0 : 68;
    ctx.translate(kick,gravity-lift);
    ctx.rotate(lean);
    ctx.scale(scaleX,scaleY);
    ctx.translate(-80,-80-gravity);
    if(hot && e.boss && !exit) {
      const hue = e.c||'#ffa756';
      for(let j=0;j<5;j++){
        const v=(age*0.95+j*0.2)%1;
        const x=80+(j%2?1:-1)*(44+13*Math.sin(j+age*5));
        ctx.save();
        ctx.globalAlpha *= Math.sin(v*Math.PI);
        star(x,145-v*125,6+heat*6,hue,0.3);
        ctx.restore();
      }
    }
    articulate(e,p,{...a,left});
    if(load>0 && !exit) {
      ctx.save();
      ctx.globalAlpha*=load;
      for(let j=0;j<4;j++){
        const angle = 0.32*Math.PI+Math.PI*0.5*j+load*0.66;
        const d = 91-29*load;
        star(80+Math.cos(angle)*d,77+Math.sin(angle)*d,6+5*load,'#ffed99',angle);
      }
      ctx.restore();
    }
    if(release>0.02 && !rush && !exit && elapsed<0.25) {
      const a = e.strikeAngle || 0;
      const dx = Math.cos(a)*facing;
      star(80+56*dx,79+53*Math.sin(a),16*release,'#fff6cf',a);
    }
    ctx.restore();
  }
  function enemy(e,x,y,size,state=r) {
    const elapsed = e.age-(e.strikeAt??-9);
    const moving = e.rush>0 || e.run>0;
    const winding = e.wind>0;
    const rush = moving?1:0;
    const brake = 1-ease((e.age-(e.brakeAt??-9))/0.22);
    const aim = winding || moving || brake>0.5;
    const left = aim ? (e.vx??e.sign??-1)<0 :
      elapsed<0.28 ? e.strikeLeft : e.lookLeft??(state.x<x);
    const warn = state.maze ? e.warn : e.cd;
    let load = winding ? 0.45+0.55*ease(1-e.wind/(e.windLength||0.62)) :
      !moving && warn>0 && warn<0.33 ? ease(1-warn/0.33) : 0;
    let release = aim ? 0 : 1-ease(elapsed/0.32);
    let impact = 0;
    if(e.beats?.length && e.boss) {
      for(const beat of e.beats) if(e.age>=beat) impact=Math.max(impact,1-ease((e.age-beat)/0.17));
      if(e.id===21) {
        // Lift on the targeting cue, hold the stamp, strike on detonation.
        const remaining = e.beats[0]-e.age;
        load = remaining>0 ? 0.62+0.38*ease(1-remaining/0.24) : load;
        release = 1-ease(Math.abs(remaining)/(remaining>0?0.085:0.27));
        if (remaining<0.085) load*=1-release;
      }
      if(e.id===8) release=Math.max(release,impact);
    }
    const flash = e.flash>0 ? Math.min(0.76, e.flash*7.9) : 0;
    const hot = e.phase===2;
    const heat = hot ? 1-ease((e.age-(e.phaseAt??-9))/0.56) : 0;
    pose(e,x,y,size,left,{load,release,flash,hot,heat,brake,rush,elapsed,impact,
      firing:elapsed<0.4,power:Math.max(load,release,rush,heat,impact)});
  }
  function guest(id,x,y,size,left,cheer) {
    const punch = Math.sin(Math.PI*cheer);
    pose({id,age:r.time+1,distance:r.time*37,turn:0},x,y,size,left,{
      load:0,release:punch,power:punch,flash:0,hot:false,heat:0,rush:0,brake:0,elapsed:9,
    });
  }
  function defeat(o,ground) {
    const e = o.fallen;
    const size = bodySize(e), f=clamp(1-o.life/o.max,0,1);
    const center = ground-(r.maze?0.05:0.5)*size;
    ctx.save();
    if(f<0.7) {
      ctx.globalAlpha *= 1-ease((f-0.18)/0.52);
      pose(e,o.x,center+size*0.5,size,o.left,{
        load:0,release:0,flash:1-ease(f/0.45),hot:false,heat:0,rush:0,brake:0,
        power:0,elapsed:9,exit:f,
      });
    }
    ctx.globalAlpha = 1-ease((f-0.53)/0.47);
    const n=e.boss?16:8;
    for(let j=0;j<n;j++) {
      const a=j*tau/n+e.id;
      const d=size*(0.11+(0.6+j%3*0.17)*f);
      const x=o.x+Math.cos(a)*d, y=center+Math.sin(a)*d*0.77+size*f*(f-0.96);
      const w=size*0.1*(1-f*0.87);
      ctx.save();ctx.translate(x,y);ctx.rotate(a+f*4);
      rect(-w,-w*0.6,w*2,w*1.2,j%2?e.c||'#ff9fb7':'#fff2cc');
      ctx.restore();
    }
    ctx.restore();
  }
  return { enemy, guest, defeat };
})();
