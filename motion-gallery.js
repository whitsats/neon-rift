// The codex samples the live renderers on a separate clock. No run is started,
// no input is sent to the pilot, and neither the current hero nor the save changes.
const gallery = (() => {
  const lists = [
    heroes.map(h => ({id:h.i,name:h.nick,tag:h.skill,c:h.c})),
    [...allMobs, ...towerCaptains.slice(6).map(([id])=>id)].map(id => ({id,name:mobs[id][0],tag:mobs[id][1],c:'#fc91c7'})),
    mazeBosses.map((b,i) => ({...b,tag:'第 '+(i+1)+' 区'})).concat(
      towerBosses.slice(6).map((id,i)=>({id,name:mobs[id][0],tag:(70+i*10)+' 层',c:['#ff9351','#78f6ec','#ffca77'][i]}))),
  ];
  let group=0,index=0,playing=true,rate=1,clock=0;
  const length = 5.6;
  const selected = () => lists[group][index];
  const html = () =>
    '<div class="showcase" id="showcase"><div class="scView">'+
      '<div class="scTitle"><b id="scName"></b><span id="scCount"></span></div>'+
      '<canvas id="scStage" width="720" height="568" aria-label="动作特写"></canvas>'+
      '<div class="scInfo"><span id="scBeat"></span><span id="scType"></span></div>'+
      '<input id="scTime" type="range" min="0" max="5600" value="0" aria-label="动作进度">'+
      '<div class="scButtons">'+btn('showcaseStep','上一个',-1)+btn('showcasePlay','暂停')+
      btn('showcaseRate','1×')+btn('showcaseStep','下一个',1)+'</div></div>'+
      '<div class="scSelect"><div class="scGroups">'+['主角','小怪','首领'].map((s,i)=>btn('showcaseGroup',s,i)).join('')+
      '</div><div id="scGrid"></div></div></div>';
  function select(next) {
    const list = lists[group];
    index = (list.length+next)%list.length;
    const d = selected();
    clock = 0;
    $('showcase').style.setProperty('--tone',d.c);
    $('scName').textContent=group===0 ? heroes[d.id].name+' · '+d.name : d.name;
    $('scCount').textContent=(index+1)+' / '+list.length;
    $('scType').textContent=d.tag;
    $('scGrid').className=['scHeroes','scMobs','scBosses'][group];
    $('scGrid').innerHTML = list.map((item,i) => {
      const art = group===0 ? '<span class="scFace" style="'+heroFace(item.id)+'"></span>' : monsterHTML(item.id);
      const label = group===0 ? heroes[item.id].name+' · '+item.name : item.name;
      const name = group===0 ? '<span>'+heroes[item.id].name+'</span>' : '';
      return '<button data-do="showcasePick" data-v="'+i+'" title="'+label+'" aria-label="'+label+
        '" aria-pressed="'+(i===index)+'">'+art+name+'</button>';
    }).join('');
    document.querySelectorAll('.scGroups button').forEach((b,i)=>b.classList.toggle('active',i===group));
    tick(0);
  }
  function open() {
    group=0;
    playing=true;
    rate=1;
    $('scTime').oninput=e=>{
      clock=+e.target.value/1000;
      playing=false;
      tick(0);
    };
    select(hero.i);
  }
  function action(k,v) {
    if (!$('scStage') || modal!=='codex') return;
    if (k==='showcaseStep') select(index+v);
    else if (k==='showcasePick') select(v);
    else if (k==='showcaseGroup') {group=v;select(group===0?hero.i:0)}
    else if (k==='showcaseRate') rate=rate===1?0.5:rate===0.5?0.25:1;
    else if (k==='showcasePlay') playing=!playing;
    tick(0);
  }
  function heroPose(i,t) {
    const move=t>0.62&&t<2.36;
    const roll=t>=2.36&&t<2.6;
    const skill=t>=3.1;
    const shot = t>1.57 && t<1.88;
    const hit = t>4.67 && t<4.89;
    const motion = {
      speed:move?joints.ease((t-0.62)/0.13):0,stride:(t-0.62)*2.36,vx:1,vy:0,
      lastDash:t>=2.6?2.6:undefined,
      shot:shot?{t:1.57,left:false,pitch:-0.3}:undefined,
      cast:skill?{t:3.1,left:false,pitch:-0.12}:undefined,
    };
    const state = {time:t,maze:true,motion,dir:1,dashX:1,rollTime:roll?2.6-t:0,
      hit:hit?4.89-t:0,gun:{attack:1.57-t,charge:skill&&t<3.7?3.7-t:0}};
    actors.player(180,240,187,state,heroes[i]);
    return hit?'受击':roll?'闪避':shot?'普攻':move?'跑动':
      skill&&t<3.1+[0.66,0.79,0.51,0.91,0.66,0.44,0.95,0.8][i]?(i===3&&t<3.7?'蓄力':'技能'):t>=2.6&&t<2.78?'收步':'待机';
  }
  function enemyPose(entry,t) {
    const {id,c}=entry, boss=group===2;
    const rush = boss ? id===22||id===24||id===26 : mobs[id][1]==='冲刺';
    const state = {x:0,maze:true};
    const time = t<2.87 ? t : t-2.87;
    const hot = t>=2.87 && boss, fireAt=1.07;
    const f=time-fireAt;
    const wind = rush && f>=0 && f<0.65;
    const charge = rush && f>=0.65 && f<1.16;
    const hit = time>2.43&&time<2.53;
    const e = {id,c,x:180,age:t+1.5,boss,phase:hot?2:1,phaseAt:hot?4.37:undefined,
      strikeAt:f>=0?t+1.5-f:undefined,strikeAngle:Math.PI,strikeLeft:true,lookLeft:true,
      distance:36*t+(rush?Math.max(0,Math.min(0.51,f-0.65))*260:0),
      side:1,turn:f>=0?1:0,cd:fireAt-time,warn:fireAt-time,
      windLength:0.65,wind:wind?0.65-f:0,rush:charge?1.16-f:0,
      vx:-1,vy:0,brakeAt:rush&&f>1.16?t+1.5-(f-1.16):undefined,flash:hit?2.53-time:0};
    if(boss && f>=0) {
      const beats = {8:[0.91,1.41],19:[0.84,1.1,1.36,1.62,1.88,2.14].slice(0,hot?6:4),
        21:[0.92],23:[0.73,0.85,0.97,1.09,1.21],27:[0.85,1.04,1.23,1.42,1.61,1.62]}[id];
      e.beats=beats?.map(v=>e.strikeAt+v);
    }
    creatures.enemy(e,180,237,boss?176:167,state);
    const delayed=e.beats?.some(at=>Math.abs(e.age-at)<0.1);
    return hit?'受击':charge?'冲锋':wind?'锁定':delayed?'落点':e.beats&&id===21&&f<0.92?'悬停':f< -0.33 ? hot?'二阶段':'移动':f<0?'前摇':
      f<0.3?'出招':rush&&f<1.37?'刹停':f<0.58?'收招':hot?'二阶段':'待机';
  }
  function tick(dt) {
    const target = $('scStage');
    if (!target || (dt && !playing)) return;
    const entry = selected();
    if (playing) clock=(clock+dt*rate)%length;
    const beat=$('scBeat');
    const previous=ctx;
    try {
      ctx=target.getContext('2d');
      ctx.setTransform(2,0,0,2,0,0);
      ctx.clearRect(0,0,360,284);
      const {oval,star}=joints;
      oval(180,234,109,18,entry.c+'66');
      oval(180,234,106,16,'#141233');
      oval(180,234,86,11,entry.c+'26');
      oval(180,234,61,8,'#08091a92');
      for(let j=0;j<12;j++){
        const x=26+((j*87)%310), y=217-((clock*35+j*59)%196);
        star(x,y,2+Math.sin(clock*3+j),entry.c+'88');
      }
      const name = group===0 ? heroPose(entry.id,clock) : enemyPose(entry,clock);
      if(beat.textContent!==name) beat.textContent=name;
    } finally {
      ctx=previous;
    }
    $('scTime').value=Math.round(clock*1000);
    if(!dt) {
      document.querySelector('[data-do="showcasePlay"]').textContent=playing?'暂停':'播放';
      document.querySelector('[data-do="showcaseRate"]').textContent=rate+'×';
    }
  }
  return { html,open,action,tick };
})();
