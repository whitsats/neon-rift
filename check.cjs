// Offline progression regression. Uses actual state, choices, enemy and pilot code.
// node check.cjs [number of seeds] [difficulty: 0/1/2] [direct|ring|blind|loot|supply|patch]
const fs = require('node:fs'),
  assert = require('node:assert/strict');
const src = ['core', 'data', 'motion', 'maze-foes', 'maze-pilot', 'maze-build', 'maze-crew', 'maze-ring', 'maze-missions', 'maze-patches', 'maze-forge', 'maze', 'maze-rewards']
  .map((n) => fs.readFileSync(__dirname + '/' + n + '.js', 'utf8'))
  .join('\n');
const run = new Function(
  'assert',
  'iterations',
  'diff',
  'mode',
  `
'use strict';
const window={addEventListener(){}},document={getElementById(){return {style:{},classList:{add(){}},hidden:false}}},
 memory=new Map(),localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},
 mazeVector=()=>({x:0,y:0}),pos=()=>0,resize=()=>{},draw=()=>{},mazeResetStick=()=>{},mazeRefresh=()=>{},mazeHUD=()=>{},mazeClock=()=>'',mazePause=()=>{},toast=()=>{},row=()=>'',btn=()=>'',monsterHTML=()=>'',
 mazeForgeLinks=()=>'',mazeForgeUI=()=>{modal='mForge'},mazeCrewUI=()=>{modal='mCrew'},show=(id)=>modal=id,closeAll=()=>{modal='';held={};};
${src}
A.muted=true;meta.skipScenes=true;meta.diff=diff;
let seed=12963;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let min=Infinity,max=0;
for(let i=1;i<=1200;i++){
 r={sector:1+i%mazeZones.length,rng:i*86731,cycle:0,keys:0,bombs:0,rooms:[],damaged:0,queue:[],pilot:{}};
 mazeMapGen();
 assert.equal(r.rooms.filter(o=>o.kind==='ring'&&o.seen).length,1);
 assert(mazeDefenses().every(o=>o?.seen&&o.kind==='fight'));
 r.hp=r.max=100;r.coins=50;
 const detour=mazePlan(true);
 if(detour.length){
   assert(['heal','shop','event'].includes(r.rooms[detour.at(-1)].kind));
   assert(detour.slice(0,-1).every(id=>['fight','swarm'].includes(r.rooms[id].kind)));
 }
 r.hp=35;assert(mazePlan(true).length<=1);r.hp=100;
 min=Math.min(min,r.rooms.length);max=Math.max(max,r.rooms.length);
 const open=new Set([r.room]);
 for(const n of open)for(const d of mazeDirs){
  const o=mazeNext(n,d);
  if(o&&!['secret','vault','boss'].includes(o.kind))open.add(o);
 }
 assert([...open].some(o=>o.kind==='elite'));
 assert([...open].some(o=>o.kind==='ring'));
 assert([...open].some(o=>mazeDirs.some(d=>mazeNext(o,d)?.kind==='boss')));
 // Both stretches must have a no-cost path even if all optional rooms are skipped.
 for(const goal of ['elite','boss']){
   const path=mazePlan();
   assert.equal(r.rooms[path.at(-1)].kind,goal);
   for(const id of path){
     const o=r.rooms[id];
     assert(['fight','swarm',goal].includes(o.kind));
     assert(mazeReach(o)&&!mazeLock(o));
     o.clear=o.visited=true;
   }
   r.seal=true;
 }
}
console.log('Connected maps',1200,'size',min,max);
function ringCheck(){
 const begin=()=>{
   mazeStart(43945);mazeClaim('heal');
   mazeAddGuest(11);mazeAddGuest(12);
   r.hp-=15;r.crew.charge=45;r.shield=2;r.cd=2.3;
   mazeEnter(r.rooms.find(o=>o.kind==='ring').id);
 };
 const stats=()=>[r.hp,r.shield,r.bombs,r.cd,r.xp,r.crew.charge,r.clears,r.coins,r.rerolls,r.bosses];
 begin();const before=stats();
 for(let i=0;i<3;i++){
   mazeRingStart();
   assert(r.room.ring.live);
   if(!i){
     mazeCrewCast(true);mazeDischarge();assert.equal(r.bombs,0);
     const snap=JSON.stringify([r.room,r.crew,r.hp,r.bombs,r.en]);
     mazeRestore();assert.equal(JSON.stringify([r.room,r.crew,r.hp,r.bombs,r.en]),snap);
   }
   assert.equal(r.bombs,0);
   mazeRingFinish(true);
   if(i<2)assert.deepEqual(stats(),before);
 }
 assert(r.crew.owned.includes(mazeCrownBase));
 assert.equal(r.crew.wins,1);assert.equal(meta.riftCrowns[1],diff);
 before[7]+=58; before[8]++;assert.deepEqual(stats(),before);
 mazeRingCash();assert.deepEqual(stats(),before);
 begin();const lost=stats();
 mazeRingStart();mazeRingFinish(true);mazeRingStart();
 for(let i=0;i<4;i++){r.inv=0;mazeHurt(40);}
 mazeStep(1/75);
 assert(r.room.used&&!r.ended);assert.deepEqual(stats(),lost);
 begin();const bank=stats();
 mazeRingStart();mazeRingFinish(true);mazeRingCash();
 bank[7]+=18;assert.deepEqual(stats(),bank);
 // Exercise every unlocked monster, both sprites for alternate bosses, and every pair bonus.
 const ids=mobs.slice(0,mazeCrownBase).map((m,i)=>i).filter(i=>mazeRecruitMoves[mobs[i][1]]).concat(mazeBosses.map((_,i)=>mazeCrownBase+i));
 assert.equal(ids.length,46);
 const pairs=new Set();
 for(const id of ids)for(const other of [9,1,0,12]){
   if(id===other)continue;
   mazeEnter(r.rooms.find(o=>o.kind==='fight').id);
   r.crew.team=[id,other];r.crew.charge=100;
   pairs.add(mazeDuetKey());
   const count=r.crew.casts;
   mazeCrewCast(true);
   assert.equal(r.crew.casts,count+1);
   assert(r.crew.charge<100&&r.en.every(e=>Number.isFinite(e.hp+e.cd)));
   for(let k=0;k<35&&r.stage==='fight';k++)mazeStep(1/75);
 }
 assert.equal(pairs.size,10);
 for(const [team] of mazeSecrets){
   mazeEnter(r.rooms.find(o=>o.kind==='fight').id);
   r.crew.team=team;r.crew.charge=100;
   mazeCrewCast(true);
   assert.equal(r.gun.combo,mazeSecrets[mazeSecretIndex(team)][1]);
   assert(r.gun.secretUsed);
 }
 assert.equal(meta.riftSecrets.length,6);
 console.log('Recruit skills, pair effects, mid-round save, arena win/bank/loss OK');
}
ringCheck();
function missionCheck(){
  mazeStart(51236);mazeClaim('fan');
  const nodes=mazeDefenses(),bossRoom=r.rooms.find(o=>o.kind==='boss');
  for(const o of nodes){
    mazeEnter(o.id);
    mazeMissionOrder();mazeSave();mazeRestore();
    assert(r.mission.order&&r.room.id===o.id);
    mazeMissionOrder();assert(!r.mission.order);
    if(o.op===1){
      r.x=r.mission.x;r.y=r.mission.y;
      mazeMissionStep(1.61);
    }else {
      for(const e of r.en)if(e.marked)mazeHit(e,e.hp*2,'#ffff00');
      mazeMissionStep(.01);
    }
    assert.equal(r.room.won,true);
  }
  mazeEnter(bossRoom.id);
  const hp=r.en[0].max;
  assert(!r.cannon&&!r.en[0].help);
  for(const o of mazeDefenses())o.won=false;
  mazeEnter(bossRoom.id);
  assert(r.en[0].help&&r.cannon);assert.equal(r.en[0].hp,hp*1.2);
  mazeCannonStep(4);assert(r.haz.length);
  r.en[0].hp*=.45;mazeFoes(.01);assert(r.en.length>=3);
  mazeEnter(0);r.seal=true;r.coins=1000;r.reserve=['fork','guard','clean'];
  assert(mazeInstall(1));assert(!mazeInstall(1));r.sector=4;
  assert(!mazeInstall(1,['fork','fork']));assert(!mazeInstall(1,['power']));
  assert(mazeInstall(1,['fork','guard']));assert.equal(r.coins,890);
  assert.deepEqual(r.reserve,['clean']);assert(mazeInstall(2));assert.equal(r.forge.rank,2);assert.equal(r.coins,800);
  r.items=['guard','clean'];r.shield=0;
  mazeEnter(nodes[0].id);
  r.missiles=Array(4).fill({});mazeCast();assert(r.gun.repairShield);
  r.inv=r.barrier=r.rollTime=0;const health=r.hp;
  mazeHurt(12);assert.equal(r.hp,health);assert(!r.gun.repairShield);
  r.cd=0;r.missiles=Array(4).fill({});mazeCast();assert(!r.gun.repairShield);
  mazeEnter(0);assert(!r.gun.repairShield);assert.equal(r.shield,0);
  for(let i=0;i<5;i++){
    r.forge.type=i;r.cd=r.roll=0;
    mazeEnter(nodes[0].id);
    r.items=Object.keys(mazeItems).filter(id=>mazeItems[id].tag===mazeFrames[i][0]).slice(0,3);
    assert(mazeLinked());assert(!mazeInstall(i));
    if(i===0){mazeFrameVolley(0);r.gun.round=7;mazeFrameVolley(0);assert(r.shots.some(o=>o.pierce));}
    if(i===1){mazeFrameHit({round:1},r.en[0]);assert(r.gun.well);}
    if(i===2){r.en[0].uidShot=1;for(let k=1;k<=5;k++)mazeFrameHit({round:k},r.en[0]);assert.equal(r.gun.lockHits,0);}
    if(i===3){mazeDash(1,0);assert(r.gun.rails.length===1);}
    if(i===4){mazeCast();assert(r.gun.image);}
    mazeSave();const gun=JSON.stringify(r.gun);mazeRestore();assert.equal(JSON.stringify(r.gun),gun);
    for(let step=0;step<100&&r.stage==='fight';step++)mazeStep(1/75);
    assert(r.en.every(e=>Number.isFinite(e.hp+e.x+e.y)));
  }
  console.log('Objectives, boss defences, shield limits, frame upgrades and save/restore OK');
}
missionCheck();
function fireCheck(){
  mazeStart(593328);
  mazeClaim('seek');
  mazeEnter(r.rooms.find(o=>o.kind==='fight').id);
  closeAll();
  r.auto=r.autoCast=r.autoFire=false;
  r.mission=null;r.x=80;r.y=200;
  r.en=[Object.assign(r.en[0],{x:120,y:355,hp:1e5,max:1e5})];
  r.items=['seek','recall'];
  const box={x:510,y:170,w:60,h:60,hp:3,max:3,breakable:true};
  r.blocks=r.room.blocks=[box];
  const bombs=r.bombs;
  const tap=()=>{held.aim={x:540,y:200,box,pending:true,down:false}};
  const advance=n=>{for(let i=0;i<n;i++)mazeMainFire(1/75,true)};
  advance(75);
  assert.equal(r.gun.round,undefined);
  tap();advance(1);
  assert.equal(r.shots[0].vy,0);
  assert(!held.aim);
  for(let i=0;i<8;i++)tap();
  advance(1);assert.equal(r.gun.round,1);
  advance(160);
  assert.equal(r.gun.round,2);
  assert.equal(box.hp,1);
  assert(r.fx.some(o=>o.wood && !o.broken && o.x===box.x && o.angle===0));
  r.autoFire=true;tap();advance(1);
  assert(held.aim?.box===box);
  advance(120);
  assert(!held.aim && !r.blocks.length && r.en[0].hp<1e5);
  assert.equal(r.bombs,bombs);
  assert(r.fx.some(o=>o.wood && o.broken && o.angle===0));
  const slab={x:510,y:170,w:60,h:60,hp:1,max:3,breakable:true};
  r.blocks.push(slab);
  r.items=['mirror'];
  r.shots=[];
  mazeShoot({x:505,y:200},0,1,'main',hero.c);
  assert(mazeAdvanceShot(r.shots[0],1/75));
  assert(!r.blocks.length && r.shots[0].vx<0);
  r.en=[];r.shots=[];r.gun={};r.drops=[];r.room.clear=true;r.stage='clear';
  r.blocks.push({...box,hp:3});
  const coins=r.coins,clears=r.clears;
  r.rng=1; // The next crate drops coins.
  held.KeyL=true;
  for(let i=0;i<180&&r.blocks.length;i++)mazeStep(1/75);
  delete held.KeyL;
  assert.deepEqual([r.blocks.length,r.drops.length,r.bombs,r.coins,r.clears],[0,0,bombs,coins+2,clears]);
  r.autoFire=false;
  assert(mazeSave());mazeRestore();
  assert(r.blocks===r.room.blocks && !r.blocks.length && !r.autoFire);
  delete r.autoFire;
  assert(mazeSave());mazeRestore();assert(r.autoFire);
}
fireCheck();
function expansionCheck(){
  assert.equal(heroes.length,8);assert.equal(mazeBosses.length,15);
  assert.equal(mazeZones.length,mazeActs.length*3);
  assert.equal(mazeCrownBase,37);
  assert.equal(mazeGuest(37).name,mazeBosses[0].name);
  assert.equal(mazeGuest(48).name,mazeBosses[11].name);
  mazeStart(520386);mazeClaim('fan');r.sector=7;r.rng=520386;mazeMapGen();
  mazeEnter(mazeDefenses()[1].id);r.auto=false;r.en=[];
  mazeStep(1/75);
  assert.equal(r.waves,2);assert(r.nextWave>0 && !r.mission.done && !r.room.won);
  r.wave=1;mazeMissionStep(1/75);assert(r.room.won);
  // Simulate an old save already on its third circuit of the 12-sector map.
  delete r.legacyOffset;r.cycle=2;r.crew.owned=[37,48];mazeSave();mazeRestore();
  assert.equal(mazeIndex(),31);assert.deepEqual(r.crew.owned,[37,48]);
  for (const sector of [7,13,14,15]) {
    hero=heroes[6+sector%2];
    mazeStart(60912);mazeClaim('fan');r.sector=sector-1;r.special=1;
    r.slots=sector>12?14:10;
    mazeProceed();
    if(sector>12){
      assert.equal(r.slots,16);assert.equal(mazeRank(),4);
      assert(mazeSpecialText().includes('Ⅳ'));
      mazeAcceptPatch();
      assert.equal(r.patch,mazePatchOffers[sector]);
      const coins=r.coins;
      mazeEnter(r.rooms.find(o=>o.kind==='elite').id);
      assert.equal(r.en[0].id,42+r.patch);
      assert.equal(r.coins,coins-2*(r.patch===1));
      if(r.patch===3) {
        mazeDash(1,0);assert(r.roll<1 && r.gun.decoy);
      }
      if(r.patch===1) assert.equal(mazePatchMultiplier(),1.45);
      if(r.patch===2) {
        mazeDeliverPie(4.01);assert.equal(r.shots.length,5);assert(r.haz.length);
      }
      r.inv=30;
      for(let k=0;k<430;k++)mazeStep(1/75);
      assert(r.en.every(e=>Number.isFinite(e.hp+e.cd+e.x+e.y)));
      assert(mazeSave());mazeRestore();
      assert.equal(r.patch,mazePatchOffers[sector]);
    }
    for (const ring of [false,true]) {
      if(ring) {
        mazeAddGuest(9);
        mazeEnter(r.rooms.find(o=>o.kind==='ring').id);
        r.room.ring.wins=2;mazeRingStart();
        assert.equal(mazePatchMultiplier(),1);
      }else mazeEnter(r.rooms.find(o=>o.kind==='boss').id);
      closeAll();
      assert.equal(r.en[0].parts.length,sector===14?2:1);
      for (const [i,p] of r.en[0].parts.entries()) {
        r.x=p.x+(p.x>320?-60:60);r.y=p.y;
        r.haz.push({part:i,time:1});
        held.aim={x:p.x,y:p.y,down:true};r.items=['twin','seek','recall'];
        for(let j=0;j<225 && p.hp;j++) mazeMainFire(1/75,true);
        assert.equal(p.hp,0);assert(!r.haz.some(o=>o.part===i));
      }
      mazeSave();mazeRestore();assert(r.en[0].parts.every(p=>!p.hp));
      r.inv=30;r.en[0].hp*=0.2;closeAll();
      for(let i=0;i<260;i++)mazeStep(1/75);
      assert.equal(r.en[0].phase,2);
      if(ring){
        mazeRingFinish(true);
        assert(r.crew.owned.includes(mazeCrownBase+sector-1));
      }
    }
    mazeProceed();assert.equal(r.patch,0);
    if(sector===15) assert.equal(mazeIndex(),16);
  }
  console.log('Multi-wave control, legacy roster, board patches, boss parts, archive and projections OK');
}
expansionCheck();
function grokCheck() {
  hero=heroes[6];assert.equal(hero.id,'grok');
  mazeStart(7042);mazeClaim('fan');
  mazeEnter(r.rooms.find(o=>o.kind==='fight').id);
  const attack=mazeStats().atk;
  const enemy=r.en[0];
  r.crit=-1;
  enemy.hp=enemy.max=2000;
  for (const [hp,bonus] of [[1,0],[0.5,25],[0.2,40],[0.01,40],[1,0]]) {
    r.hp=r.max*hp;
    const damage=mazeImpact(enemy,1,hero.c);
    assert.equal(grokBonus(),bonus);
    assert(Math.abs(damage-attack*(1+bonus/100))<1e-6);
  }
  r.hp=r.max/2;
  r.cd=0;assert(mazeCast());
  mazeRefrain(r.gun.refrain);mazeOnDash();
  mazeSave();mazeRestore();closeAll();
  assert.equal(grokBonus(),25);
  assert.equal(r.gun.refrain.index,1);
  r.missiles=[{x:r.x,y:r.y},{x:r.x+180,y:r.y}];
  for(let j=0;j<3;j++)mazeRefrain(r.gun.refrain);
  assert.equal(r.missiles.length,1);
  assert(!r.gun.refrain);
  mazeAddGuest(11);
  mazeEnter(r.rooms.find(o=>o.kind==='ring').id);
  mazeRingStart();assert.equal(grokBonus(),0);
  r.room.ring.lives=1;assert.equal(grokBonus(),37);
  mazeRingFinish(false);assert.equal(grokBonus(),25);
  hero=heroes[7];assert.equal(grokBonus(),0);
  console.log('Grok rift damage, healing, saved finisher and arena hearts OK');
}
grokCheck();
for(let i=0;i<iterations;i++){
 seed=12963+i*457;
 hero=heroes[i%heroes.length];
 mazeStart(593328+i*3251);
 let total=0,passes=0,steps=0,cards=0,bossTimes=[],missions=[0,0,0],played=[0,0,0];
 const auto=(id)=>r.choices.ids.includes(id);
 while(!r.ended&&r.cycle===0){
  assert(++steps<1700,'progression stuck at '+modal);
  assert(r.items.length<=r.slots);
  assert.equal(new Set([...r.items,...r.reserve]).size,r.items.length+r.reserve.length);
  assert(r.coins>=0&&r.bombs>=0&&r.keys>=0);
  if(modal==='mOffer'){
    cards++;
    const priority=['heal','haste','guard','clean','power','drone','orbit','twin','crit','keen','fan','seek','cool','pAtk','pSpd','pCrit'];
    const id=r.hp<r.max*.48&&auto('pHp')?'pHp':r.choices.ids.find(k=>mazeSynergies.some(s=>s.needs.includes(k)&&s.needs.some(j=>r.items.includes(j))))||priority.find(auto)||r.choices.ids[0];
    if(mode==='blind')mazeClaim(r.choices.ids[0]);
    else if(r.hp<r.max*.22&&!mazeItems[id])mazeClaim(null);else mazeClaim(id);
  }else if(modal==='mBrief'&&mode==='patch'&&mazePatchOffers[r.sector])mazeAcceptPatch();
  else if(modal==='mSpec'){mazeChooseSpecial(Math.floor(i/heroes.length)%2);}
  else if(modal==='mForge'){
    if(mode!=='blind'){
      const type=[0,1,2,4].sort((a,b)=>mazeFrameCount(b)-mazeFrameCount(a))[0];
      assert(mazeInstall(type));
    }
    closeAll();
  }
  else if(modal==='mRing'&&mode==='ring'&&r.crew.team.length)mazeRingStart();
  else if(modal==='mPodium'){
    const id=mazeCrownBase+r.sector-1;
    if(r.crew.owned.includes(id))r.crew.team[(r.sector-1)%2]=id;
    closeAll();
  }
  else if(modal==='mCamp'){r.max+=10;mazeHeal(10);r.shield=Math.min(2,r.shield+1);mazeUse();}
  else if(modal==='mWon'){mazeProceed();break;}
  else if(modal==='mEvent'){mazeEventPick(r.room.event===3||r.room.event===1&&r.coins>30?0:1);}
  else if(modal==='mShop'){
    if(!r.keys)mazeBuy(4);
    if(r.hp<r.max*.75)mazeBuy(2);
    if(!r.revive&&r.coins>=72)mazeBuy(5);
    if(r.coins>=44)mazeBuy(0);
    closeAll();
  }else if(modal)closeAll();
  else if(r.stage==='fight'){
   passes++;
   if(r.mission&&mode!=='blind'&&mode!=='direct')mazeMissionOrder();
   const start=r.time;
   while(r.stage==='fight'&&!r.ended){
    mazeStep(1/75);
    assert(Number.isFinite(r.x+r.y+r.hp));
    assert(r.elapsed<180,'room timeout at '+r.sector+' '+r.room.kind);
   }
   total+=r.time-start;
   if(r.room.kind==='boss')bossTimes.push(Number((r.time-start).toFixed(1)));
   if(r.room.op!=null){played[r.room.op]++;if(r.room.won)missions[r.room.op]++;}
  }else if(r.queue.length)mazeQueue();
  else if(mode==='loot'&&r.forge.crates)mazeCrate();
  else if(r.room.kind==='boss')mazeAdvance();
  else if(r.forge.rank&&mazeForgeReady()&&mode!=='blind'){
    const spent=r.coins;
    assert(mazeInstall(r.forge.type,r.coins<mazeFrameCost(r.forge.type)?r.reserve.slice(-2):[]));
    assert(r.coins<spent);
  }
  else{
    const choices=r.rooms.filter(o=>(o.kind!=='ring'||mode==='ring'&&r.crew.team.length)&&!o.visited&&mazeReach(o)&&!mazeLock(o));
    const rank=['vault','event','heal','shop','trial','secret','fight','swarm','elite','ring','boss'];
    const next=mode==='direct'?r.rooms[mazePlan()[0]]:
      (mode==='supply'||mode==='patch')?r.rooms[mazePlan(true)[0]??mazePlan()[0]]:
      choices.sort((a,b)=>rank.indexOf(a.kind)-rank.indexOf(b.kind))[0];
    assert(next,'no route to boss');
    mazeTravel(next.id);
  }
 }
 console.log(JSON.stringify({hero:hero.name,diff,bosses:r.bosses,rooms:passes,minutes:Math.round(total/60),hp:r.hp,max:r.max,level:r.level,items:r.items.length,damage:r.damaged,cycle:r.cycle,crowns:r.crew.wins,roster:r.crew.owned.length,casts:r.crew.casts,cards,bossTimes,missions,played}));
 if(r.cycle>0){assert.equal(r.bosses,mazeZones.length);assert.equal(r.sector,1);}
}
`,
);
run(assert, Number(process.argv[2] || 8), Number(process.argv[3] || 0),process.argv[4]);
