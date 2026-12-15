// Canvas positions and pointer targets both use the current simulation camera.
function towerHit(e) {
  const x = (e.clientX - W / 2) / scale, y = (e.clientY - base) / scale;
  const t = r.tower;
  if (r.stage === 'relay') {
    const b = t.relay, next = b.at + Number(!!r.air);
    const row = b.rows[next];
    if (!row || r.air && r.air.t < r.air.duration * 0.62) return 0;
    const top = r.cam - r.n*80 - (next + 1)*80;
    return Math.abs(Math.abs(x)-row.x) < 51 && y >= top-51 && y <= top+14 ? Math.sign(x) : 0;
  }
  if (r.question || !t.routes.length) return 0;
  const f = floor(r.n+1), top = r.cam - f.y;
  if (y < top-45 || y > top+7) return 0;
  return t.routes.find(o=>Math.abs(x - f.x - o.side*f.w/4) < 51)?.side || 0;
}
function towerLine(points, color, width = 1) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i+1]);
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}
function towerPoly(points, color) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i+1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}
function towerGem(x, y, s, moon = false) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s/10,s/10);
  const col = moon ? '#ae9cff' : '#ffc644';
  ctx.shadowBlur = 11;
  ctx.shadowColor = col;
  if (moon) {
    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.arc(0,0,10,0.32,Math.PI * 1.40);
    ctx.bezierCurveTo(-4,1,5,6,9.49,3.15);
    ctx.closePath();
    ctx.fillStyle = '#cfbcff';
    ctx.fill();
    rect(3,-6,2,6,'#fff');
    rect(1,-4,6,2,'#fff');
  } else {
    ctx.rotate(Math.sin(3.7*r.time)*0.16);
    for (const [rad,c] of [[11,'#bc571d'],[9.8,'#ffde5a']]) {
      const p = [];
      for (let i=0;i<10;i++) {
        const a = i * Math.PI/5, d = i%2 ? rad*0.51 : rad;
        p.push(Math.sin(a)*d,-Math.cos(a)*d);
      }
      towerPoly(p,c);
    }
    towerPoly([0,-6,2,0,0,4,-3,0],'#fffadd');
  }
  ctx.restore();
}
function towerPad(x, y, w, color, active) {
  ctx.save();
  const left = x - w/2;
  ctx.shadowBlur = active ? 17 : 6;
  ctx.shadowColor = color;
  rect(left,y-2,w,3,color);
  rect(left+2,y-3,w-4,1,'#fff');
  ctx.shadowBlur = 0;
  rect(left,y+1,w,6,'#111332');
  for (let i = 0; i < 4; i++) rect(x - 12 + 7*i,y+2,4,2,color);
  for (const edge of [left+1,left+w-5]) rect(edge,y+1,4,5,color);
  ctx.restore();
}
function towerEmblem(kind, x, y, c) {
  ctx.save();
  ctx.translate(x,y);
  if (kind === 0) towerPoly([-1,-7,7,-7,1,-1,5,-1,-5,8,-2,1,-6,1],c);
  if (kind === 1) {
    for (let j of [-5,1]) towerLine([j-2,4,j+2,0,j-2,-4],c,2.4);
  }
  if (kind === 2) {
    rect(-2,-6,4,12,c);
    rect(-6,-2,12,4,c);
  }
  ctx.restore();
}
function drawTowerGates(f, y) {
  const t = r.tower, picked = towerPreferred(), bold = r.stage === 'clear';
  if (r.question) return;
  const small = scale < 1.35;
  for (const o of t.routes) {
    const x = f.x + o.side * f.w / 4;
    const active = picked === o.side, seal = towerSeals[o.kind], c = seal.color;
    const w = Math.min(101, f.w / 2 - 6), h = small ? 37 : 32;
    const left = x - w/2, top = y - h - 4;
    ctx.save();
    if (!active) ctx.globalAlpha = 0.90;
    if (active && bold) {
      const u = (Math.sin(r.time*5)+1)/2;
      const a = top - 5 - u * 3;
      towerPoly([x-6,a-4,x+6,a-4,x,a+1],c);
      for (let i=0;i<5;i++) {
        const s = (r.time*0.74 + i*0.21)%1;
        rect(x-32+i*17,top-2-13*s,1.6,1.6,c);
      }
    }
    rect(left+3,top-1,w-6,h+1,active?c:'#646993');
    rect(left,top+2,w,h-5,active?c:'#646993');
    rect(left+1,top+3,w-2,h-7,'#10122f');
    rect(left+4,top,w-8,h-1,'#111632');
    if (active) rect(left+4,top,w-8,h-1,c+'19');
    const head = top + (small?11:9);
    rect(left+5,head-6,13,12,active?c:'#464c77');
    ctx.fillStyle = active ? '#10132e' : '#f6f0ff';
    ctx.font = 'bold ' + Math.max(9,10/scale)+'px Consolas,monospace';
    ctx.textAlign = 'center';
    ctx.fillText(o.side<0?'Q':'E',left+11.5,head+3.5);
    towerEmblem(o.kind,x-20,head,c);
    const tuned = towerAttunes(f.n, o.kind);
    txt(tuned ? seal.name + '共鸣' : seal.name + ' +' + (o.risk?2:1),x+12,head+3.5,c,9.6);
    const sub = o.test + ' · ' + (tuned ? resonance[o.kind][0] : seal.hint);
    txt(sub,x,top+h-5,o.risk?'#ffa99b':'#dbe2ff',7.4);
    towerPad(x,y,w-10,c,active);
    ctx.restore();
  }
  if (bold && !r.air && !r.queue.length && meta.pilot && r.manual <= 0) {
    const yy = y+21;
    const time = r.delay + (t.wait || 0);
    const label = '自动起跳  ' + (time/speed).toFixed(1) + 's';
    txt(label, f.x, yy+2, '#f2f6ff', 8.3);
  }
}
function drawRelay() {
  const b = r.tower.relay, y = r.cam - floor().y;
  if (b.chase) {
    const foe = r.en.find(e => e.id === b.chase);
    const u = r.air ? r.air.t / r.air.duration : 0;
    const side = b.at % 2 ? 1 : -1;
    const x = side * 141 + 5 * Math.cos(r.time * 3);
    const yy = -126 - Math.sin(Math.PI * u) * 28 + 6 * Math.sin(r.time * 4);
    ctx.save();
    if (foe) {
      for (let j = 0; j < 3; j++) {
        const h = yy + 8 + ((r.time * 47 + j * 11) % 38);
        towerLine([x - 9 + 9*j,h, x - 9 + 9*j,h+14], '#fd799988', 1.8);
      }
      creatures.enemy(foe, x, yy, 50);
    }
    ctx.restore();
  }
  if (b.at <= 2) platform(floor(),y,b.at===0);
  for (let i = Math.max(0,b.at-2); i<Math.min(b.rows.length,b.at+4);i++) {
    const row=b.rows[i], top=y-(i+1)*80, now=i===b.at, past=i<b.at;
    ctx.save();
    ctx.globalAlpha = now ? 1 : past ? 0.46 : 0.72;
    for (const sign of [-1,1]) {
      const x = sign*row.x;
      const c = now ? '#64f0ef' : '#9294df';
      towerPad(x,top,78,c,now);
      if (!past) {
        const moon = sign === row.side ? row.moon : !row.moon;
        towerGem(x,top-21+2*Math.sin(5*r.time+i),now?13:10,moon);
        if (now) {
          txt(sign===-1?'A':'D',x+sign*25,top-16,'#fff',9.5);
          for(const d of [-1,1]) towerLine([x+d*34,top-4,x+d*34,top-22,x+d*29,top-26],c,1.3);
        }
      }
    }
    if (!past && (!b.chase || now)) {
      rect(-27,top-33,54,31,'#0f1235f2');
      txt(row.moon?'摘月':'摘星',0,top-19,row.moon?'#d7bcff':'#ffdf72',10);
      txt((i+1)+' / '+b.rows.length,0,top-6,'#fff',7.3);
      if (now && !r.air) {
        rect(-44,top+8,88,4,'#050628');
        rect(-44,top+8,88*b.left/b.max,4,b.left>b.max*0.48?'#ffe066':'#ff7e98');
        rect(-2,top+7,1.4,6,'#fff');
        if (b.fast===b.at && b.left > b.max*0.48)
          txt(b.chase?'抢拍 · 多削 1%':'全抢拍 · 重抽 +1',0,top+24,'#ffdf7f',7.4);
      }
    }
    ctx.restore();
  }
  for (let i=0;i<15;i++) {
    const x = i%2 ? -143-i%5*6 : 143+i%5*6;
    rect(x, ((r.cam*0.83 + i*39 + r.time*18) % 320)-220,1,10+i%5*3,'#7bfff663');
  }
}
function drawTowerField(fy) {
  const t = r.tower, f = floor(), w = t.field;
  if (t.arrival) {
    const a = t.arrival, u = 1-a.left/0.65;
    ctx.save();
    ctx.globalAlpha = u;
    mobPic(a.id,a.x,fy-40*(1-u),32);
    ctx.restore();
    towerPad(a.x,fy,45,'#ff825f',true);
  }
  if (w?.summit && !r.question) drawSummitField(w, f, fy);
  else if (w && !r.question && (w.kind === '电网' || w.kind === '禁空')) {
    const left = f.x - f.w/2, end = f.x + f.w/2;
    const gap = w.kind === '电网';
    const high = gap ? 0 : 19;
    const c = gap ? '#ff527d' : '#bc75ff';
    const p = 1 - w.left/w.max;
    const ranges = gap ? [[left,w.x-w.rad],[w.x+w.rad,end]] : [[left,end]];
    ctx.save();
    for (const [a,b] of ranges) {
      rect(a,fy-66,b-a,66-high,c+'44');
      rect(a,fy-high-2,b-a,2,c);
      rect(a,fy-high-2,(b-a)*p,1.5,'#ffefb0');
      for(let x=a+5;x<b-5;x+=12) {
        const y = fy-66 + ((r.time*22+x-left) % 31);
        towerLine([x-2,y,x+2,y+4,x-2,y+9],c,1.1);
      }
    }
    if (gap) {
      rect(w.x-w.rad,fy-66,2*w.rad,66,'#35f4b13d');
      towerPad(w.x,fy,2*w.rad,'#69ffce',true);
      txt('▼ 安全',w.x,fy-55,'#88ffde',8.5);
    } else txt('↓ 禁空 ↓',f.x,fy-53,'#ffe2ff',8.5);
    ctx.restore();
  } else if (w && !r.question) {
    const quake = w.kind === '震地', p = 1 - w.left/w.max;
    const x = quake ? f.x : w.x, width = quake ? f.w : 2*w.rad;
    const h = quake ? 18 : 70, left = x-width/2;
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.27*p;
    rect(left,fy-h,width,h,'#ff275e');
    ctx.globalAlpha = 1;
    for (let j=8;j<width-4;j+=14) {
      const q = left+j, v=fy-h+(quake?4:-3)+Math.sin(r.time*9)*1.6;
      towerLine([q-4,v,q,v+(quake?-4:4),q+4,v],'#ffac99',1.5);
    }
    rect(left,fy-3,width,4,'#f83c65');
    rect(left,fy-3,p*width,3,'#fff090');
    ctx.restore();
  }
  if (t.star && r.stage === 'fight') {
    const x = towerStarX(), y = fy - 54 + Math.sin(r.time * 4)*2;
    ctx.save();
    const v = 13 + Math.sin(r.time * 5);
    ctx.translate(x,y);
    ctx.rotate(r.time*1.9);
    for (let i=0;i<4;i++) {
      ctx.rotate(Math.PI/2);
      towerLine([-3,-v,0,-v-1,3,-v],'#ffe791',1);
    }
    ctx.restore();
    towerGem(x,y,10);
  }
  const impact = t.impact;
  if (!impact || r.time-impact.time > 0.44) return;
  const p = (r.time-impact.time) / 0.44, v = 1-(1-p)**3;
  const c = impact.charged ? '#ffe174' : '#83e4ff';
  ctx.save();
  ctx.globalAlpha = 1-p;
  ctx.translate(impact.x,fy);
  for (const x of impact.bolts || []) {
    const d=x-impact.x;
    const line=[d+12,-83,d-5,-56,d+6,-57,d-12,-30,d-1,-31,d,-6];
    towerLine(line,'#ff9a51',4.5);
    towerLine(line,'#fffac0',1.7);
  }
  ctx.beginPath();
  ctx.ellipse(0,-2,impact.rad*v,4+v*8,0,0,Math.PI*2);
  ctx.lineWidth = 4-3*p;
  ctx.strokeStyle = c;
  ctx.stroke();
  for (let i=0;i<14;i++) {
    const side = i%2 ? 1 : -1, d = side * impact.rad*(0.24+0.11*(i%7))*v;
    const yy = 5+(1+i%5)*28*p*(1-p);
    towerPoly([0,0,d*0.92,-yy*0.62,d,-yy,d*0.55,0],i%3 ? c : '#fff');
  }
  if (impact.rain) {
    for(let j=-5;j<=5;j++) {
      const x = j*29-impact.x, y = -130 + (p*200 + j*j*23)%130;
      towerLine([x+21,y-46,x,y],c,2);
      towerGem(x,y,5);
    }
  }
  ctx.restore();
}
function drawTowerAir(x, y, fy) {
  const a = r.air;
  if (r.tower.charged) {
    ctx.save();
    for(let i=0;i<3;i++) {
      const k=r.time*11+i*2.094;
      towerGem(x+Math.cos(k)*22,y-17+10*Math.sin(k),4.8);
    }
    ctx.restore();
  }
  if (!a?.dive) return;
  ctx.save();
  const col = r.tower.charged ? '#ffdb6a' : '#84dfff';
  ctx.globalAlpha = 0.65;
  for(const d of [-1,1]) {
    towerPoly([a.from+d*6,fy-48,x+d*18,y-18,x,y+3],col);
    towerLine([a.from+d*13,fy-54,x+d*13,y-5],'#fff',1.3);
  }
  ctx.restore();
}
function drawTowerArmor(e, y, size) {
  const x=e.x, h=size*0.58;
  ctx.save();
  ctx.translate(x,y-h);
  ctx.rotate(r.time*0.51);
  for(let j=0;j<6;j++){
    ctx.rotate(Math.PI/3);
    towerLine([-h*0.49,-h*0.92,0,-h*1.02,h*0.49,-h*0.92],'#ffcb75',1.7);
  }
  ctx.restore();
}
function towerBook() {
  const t = r.tower;
  return '<h3>登塔印记</h3><p>平路 +1，险路 +2。达到 3、8、16 枚时依次生效，满级后再拿每枚换 3 基础金币。</p>' +
    '<p>61 层起再选满级印记，即可切换共鸣。一次只激活一种。跳台连续三次抢拍成功，下一次星坠会触发流星雨。</p>' +
    towerSeals.map((s,i)=>'<div class="entry"><div><b style="color:'+s.color+'">'+s.name+' × '+t.seals[i] +
      '</b>' + s.perks.map((v,k)=>'<p class="'+(t.seals[i]>=sealLevels[k]?'cy':'')+'">'+sealLevels[k]+' 枚　'+v+'</p>').join('')+
      '<p class="'+(t.tune===i?'gold':'')+'">'+(t.tune===i?'◆ 当前共鸣 · ':'◇ ')+resonance[i].join('　')+'</p>' +
      '</div></div>').join('')+'<h3>本局流派</h3>';
}
function towerHint() {
  const t = r.tower, w = t.field;
  const lead = t.total > 1 ? '守台 '+ (t.total-t.waves) + '/' + t.total + '　' : '';
  if (r.stage === 'relay') {
    const b = t.relay;
    if (b.chase) return ['追击 '+b.got+'/'+b.rows.length, '跳向' + (b.rows[b.at].moon?'月亮':'星星') +
      (b.chase >= 40 ? '　踩空受伤，全对破甲' : '　全对破甲并刷新技能')];
    const tag = b.risk ? '险跳 '+b.got+'/'+Math.ceil(b.rows.length/2) : '跳台 '+b.got+'/'+b.rows.length;
    return [tag, 'A / D 或点跳台摘' + (b.rows[b.at].moon?'月':'星') + (b.risk ? '　达标双印' : '　全对加盾')];
  }
  if (r.air?.up) {
    if (t.chosen) return [t.chosen.test, towerSeals[t.chosen.kind].name + (t.chosen.risk?' +2':' +1')];
    return [(r.n+1)+' 层',(r.n+1)%10===0?'首领战':'精英试炼'];
  }
  if (r.stage === 'clear') {
    if (r.queue.length) return ['清场','领取奖励'];
    if (r.n===60) return ['AGI 已离线','草稿正在消失！选满级印记激活共鸣'];
    if (r.n===70) return ['草稿已找回','穿过镜像海关，躲开双重锁定'];
    if (r.n===80) return ['校验通过','前往天外信标，接星送出信件'];
    if (t.routes.length) return ['选择落点',r.n===0?'点上方路牌或按 Q / E　险路双倍印记':'Q / E 或点路牌起跳　空格走选中路线'];
    return ['向上跳跃','空格进入' + ((r.n+1)%10 === 0?'首领战':'精英试炼')];
  }
  if (r.question) return ['答题破盾','按 1 / 2 或点击选项'];
  if (w && !r.freeze) {
    const hint = { 震地:'跳过地面红波，刷新闪避', 落雷:'走出红区或闪避',
      禁空:'留在地面，或星坠破阵刷新技能', 电网:'跑进绿色安全区或闪避' };
    const guide = summitRegions.find(o => o.field === w.kind);
    return [w.kind+' '+w.left.toFixed(1)+'s', guide ? guide.escape : hint[w.kind]];
  }
  if (t.intro && r.fightTime < 1.55) return [mobs[t.intro][0], mobs[t.intro][2]];
  if (t.rainReady && t.star) return ['流星雨就绪','接星后再按跳跃下砸'];
  if (t.charged) return ['星坠就绪','再按跳跃或 ↓ 俯冲破甲'];
  if (t.arrival) return ['援军接近','准备迎战第 '+(t.total-t.waves+1)+' 波'];
  const armor = r.en.some(e=>!e.dead && e.plates);
  const label = lead || (armor ? '击破护甲' : t.chosen?.risk ? '险路 · '+t.trial : '星坠 '+(t.slams%3)+'/3');
  if (t.star) return [label,'跳起接星，再按跳跃下砸' + (armor?'破甲':'')];
  return [label,'下一颗星 '+Math.max(0,t.starAt-r.fightTime).toFixed(1)+'s　每 3 次星坠触发流星雨'];
}
function towerHUD() {
  const t = r.tower, b = t.relay;
  const [tag, msg] = towerHint();
  const tip = $('towerTip');
  tip.classList.toggle('warning',!!t.field && !r.question && !r.freeze);
  tip.innerHTML = '<b>'+tag+'</b><span>'+msg+'</span>';
  const seals = $('towerSeals'), key = t.seals.join('-') + '/' + t.tune;
  if (seals.dataset.state !== key) {
    seals.dataset.state = key;
    seals.innerHTML = towerSeals.map((s,i)=>{
      const n=t.seals[i], next=sealLevels.find(v=>v>n);
      return '<span style="color:'+s.color+'">'+icon(s.icon)+(t.tune===i?resonance[i][0]:s.name)+' '+n+'<small>'+(next?'/'+next:' ◆')+'</small></span>';
    }).join('');
  }
  const controller = $('controls');
  controller.classList.toggle('relay',!!b);
  const jumpBtn = controller.querySelector('[data-key="jump"]');
  jumpBtn.firstChild.nodeValue = r.air && !r.air.up ? (r.air.dive?'星坠':count('sky')&&!r.air.second&&!t.charged?'二段跳':'下砸') :
    r.stage==='clear'?'升层':'跳跃';
  jumpBtn.classList.toggle('starReady', !!t.charged);
  controller.querySelector('[data-key="left"]').firstChild.nodeValue = b ? '◀ 左跳' : '◀';
  controller.querySelector('[data-key="right"]').firstChild.nodeValue = b ? '右跳 ▶' : '▶';
}

// Summit scenery stays behind the platforms and never uses the gameplay RNG.
function drawSummitSky(region) {
  const x = W / (scale * 2), y = base / scale, h = H / scale;
  const t = r.time, c = region.color;
  const hot = region.field === '熔潮', glass = region.field === '镜锁';
  ctx.save();
  rect(-x, -y, x*2, h, hot ? '#41112372' : glass ? '#15266380' : '#130d388a');
  if (glass) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const a = side * (160+j*43);
        const top = -y + ((r.cam * 0.1 + j * 51) % h);
        towerPoly([a,top-75,a+26,top-12,a,top+75,a-26,top+12],'#7fdcff18');
        towerLine([a-26,top+12,a,top-75,a+26,top-12],c+'50',1);
        towerLine([a,top-75,a,top+75],c+'33',1);
      }
    }
  } else if (!hot) {
    for (const side of [-1, 1]) {
      const ax = side * Math.min(238, x - 30), ay = -y + h * 0.42;
      for (let j = 0; j < 4; j++) {
        const size = (j * 27 + t*15) % 108;
        ctx.globalAlpha = 0.5 * (1 - size/108);
        circle(ax, ay, size, c);
      }
      ctx.globalAlpha = 0.6;
      towerGem(ax, ay, 5);
    }
  } else {
    for (const side of [-1,1]) {
      for (let i=0;i<4;i++) {
        const ax = (175 + i * 46) * side;
        const top = 15 + Math.sin(t*.8 + i)*18 - 15*i;
        rect(ax-14, top, 28, h, '#330f23b3');
        rect(ax-16, top-3, 32, 4, '#ff7c4a55');
        rect(ax-12, top-5, 24, 2, '#ffc45488');
        for(let j=0;j<4;j++) rect(ax-9, top + 5+j*5, 18, 2, '#d3552f99');
      }
    }
  }
  for (let i=0; i < 54; i++) {
    const u = (i*.451 + t*(hot ? .11 : .04) + r.cam*.0002) % 1;
    const ax = (i*.61803%1)*x*2-x + 4*Math.sin(t+i);
    ctx.globalAlpha = (hot ? .65 : .4) * Math.sin(Math.PI*u);
    rect(ax, h*(1-u)-y, 1+i%2, hot ? 5 : 1.5, c);
  }
  ctx.restore();
}
function drawSummitField(w, f, y) {
  const p = clamp(1 - w.left / w.max, 0, 1);
  ctx.save();
  if (w.kind === '熔潮') {
    const ahead = w.left > w.scroll, dir = w.dir;
    const a = f.x - f.w / 2;
    rect(a,y-13,f.w,13,'#ff532633');
    for (let j=0; j<7; j++) {
      const x = a + 9 + ((r.time*50 + j*f.w/7) % (f.w-18));
      towerLine([x-dir*3,y-10,x+dir,y-7,x-dir*3,y-4],'#ff905599',1.6);
    }
    for (let j=0; j<6; j++) {
      const x = w.x - dir*j*3;
      const tip = 20 + 5*Math.sin(j*8+r.time*16) - j*2;
      towerPoly([x-5,y,x-dir*3,y-tip,x+6,y],j%2?'#ff652b':'#ffd563');
    }
    rect(w.x-2,y-17,4,17,'#fff3a3');
    if (ahead) txt(dir>0?'▶ 熔潮':'熔潮 ◀',w.x+dir*19,y-28,'#ffdf8a',9);
  } else if (w.kind === '镜锁') {
    for (const x of [w.x,w.other]) {
      const a = x-w.rad, b = x+w.rad;
      rect(a,y-65,b-a,65,'#ff336648');
      rect(a,y-3,b-a,3,'#ef427c');
      rect(a,y-3,p*(b-a),3,'#ffebaa');
      for (const k of [-1,1]) {
        const edge = x + k * w.rad;
        towerLine([edge-k*6,y-64,edge,y-64,edge,y-4,edge-k*6,y-4],'#ff91ba',1.3);
        const d = k*(w.rad-14*p);
        towerLine([x+d,y-54,x+d-k*7,y-47,x+d,y-40],'#ffbed1',2);
      }
    }
    towerPad(w.safe,y,21,'#70ffd6',true);
  } else {
    rect(w.x-w.rad,y-71,w.rad*2,71,'#ffdb6435');
    towerPad(w.x,y,w.rad*2,'#ffce59',true);
    towerGem(w.x,y-42,12);
    for (const dir of [-1,1]) {
      const x=w.x+w.rad*dir;
      towerLine([x,y,x,y-69*p],'#fff595',2);
    }
    txt('↑ 接星',w.x,y-58,'#fff199',9);
  }
  ctx.restore();
}
function drawSummitMissile(o,y) {
  ctx.save();
  ctx.translate(o.x,y);
  if (o.letter) {
    ctx.rotate(Math.atan(o.vy/o.vx));
    const c = o.bounce ? '#ffdf87':'#ff7292';
    rect(-10,-7,20,14,'#510d2e');
    rect(-9,-6,18,12,c);
    towerLine([-9,-6,0,1,9,-6],'#862c40',1.4);
    rect(-2,-1,4,4,'#ffefef');
    rect(-Math.sign(o.vx)*13,-1,-Math.sign(o.vx)*8,2,c);
  } else {
    ctx.rotate(o.age*7);
    circle(0,0,9,'#ff718f',true);
    circle(0,0,7,'#ffd570',true);
    towerPoly([0,0,0,-9,7,-6,9,0],'#902771');
    towerLine([-8,0,8,0],'#c96636');
  }
  ctx.restore();
}
