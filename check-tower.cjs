// node check-tower.cjs [seeds] [difficulty] [farm|assist|active]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const read = n => fs.readFileSync(path.join(__dirname, n + '.js'), 'utf8');
const ui = read('ui');
const section = (start, end) => ui.slice(ui.indexOf(start), end ? ui.indexOf(end) : undefined);
const code = [
  ...['core','data','motion','motion-heroes','motion-foes','logic','tower','tower-view'].map(read),
  read('draw').slice(read('draw').indexOf('function rect('), read('draw').indexOf('let prev =')),
  section('function take(c)', 'function buildView()'),
  section('const better =','function bag()'),
  section('function action(k, v)', 'const keyMap ='),
  section('const quizzes =', 'function quizUI()'),
  section('function answer(i)'),
].join('\n');
const test = new Function('assert', 'times', 'difficultyId', 'mode', `
'use strict';
const memory = new Map();
const localStorage = {getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
const document={getElementById:()=>({style:{}}),createElement:()=>({getContext:()=>ctx})}, window={addEventListener(){}};
const noop=()=>'', resize=noop, setBackground=noop, icon=noop, art=noop, btn=noop, row=noop,
  updateHUD=noop, toast=noop, mazeAction=noop, quizUI=noop, pause=()=>{modal='pause'},
  finish=()=>{r.ended=true}, ending=()=>{r.ended=true}, show=id=>{modal=id;held={}},
  closeAll=()=>{pending=null;modal='';held={}};
let depth=0, samples=0;
const px=1, W=390, H=844, base=H*.66, scale=W/378;
const finite=(...args)=>assert(args.every(Number.isFinite),'bad coordinate '+args);
const coords=n=>(...args)=>{assert(args.length>=n,'missing Canvas parameter');finite(...args.slice(0,n))};
const ctx={
  save(){depth++},restore(){assert(depth>0);depth--},beginPath:noop,closePath:noop,clip:noop,stroke:noop,fill:noop,
  lineTo:coords(2),moveTo:coords(2),arc:coords(5),ellipse:coords(7),bezierCurveTo:coords(6),
  translate:coords(2),rotate:coords(1),scale:coords(2),setTransform:coords(6),fillRect:coords(4),clearRect:coords(4),
  fillText(s,x,y){finite(x,y)},strokeText(s,x,y){finite(x,y)},drawImage(o,...args){assert(o);finite(...args)}
};
const tex=(naturalWidth,naturalHeight)=>({naturalWidth,naturalHeight});
const img={persons:tex(1440,1440),monsters:tex(1120,480),more:tex(1254,1254)};
${code}
let seed=5;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
function reset(i, farm){
  A.muted=true;
  Object.assign(meta, {farm,pilot:true,diff:difficultyId,skipScenes:true,introVideo:true,eq:{},bag:[],meet:{},seen:{}});
  seed=i*3217+469;
  hero=heroes[i%6];
  start();
}
function choose(){
  if (pending) return pending.fn();
  switch(modal) {
    case 'choice': return take([...r.options].sort((a,b)=>score(b)-score(a))[0]);
    case 'relic': return action('relic',r.options[0]);
    case 'meet': return action(r.pet<0?'pet':'passPet');
    case 'event': return action('event',r.hp<r.s.max*.56?2:r.event===0&&r.coins>20?0:r.event===1?1:2);
    default: assert.fail('Unexpected modal '+modal);
  }
}
function frame(){
  draw();
  assert.equal(depth,0);
  assert(!towerHint().join(' ').includes('NaN'));
  samples++;
}
function ticks(n){
  for(let i=0;i<n;i++){step(1/75);frame()}
}
function visit(n) {
  reset(1,false);
  meta.pilot=false;
  r.n=n;
  r.floors=Array.from({length:8},(_,i)=>createFloor(n-1+i));
  r.y=r.cam=n*80; r.x=floor().x;
  spawn();
  r.autoFire=false;
}
function checks(){
  reset(0,false);
  meta.pilot=false;
  frame();
  const route = r.tower.routes.find(o=>o.risk), f=floor(1);
  assert.equal(towerHit({clientX:W/2+(f.x+route.side*f.w/4)*scale,clientY:base-95*scale}),route.side);
  towerPick(route.side);
  ticks(55);
  assert.equal(r.n,1);
  assert.equal(r.tower.trial,'震地');
  const side=r.tower.routes[0].side;
  towerPick(side);
  assert.equal(r.tower.side,side);
  r.autoFire=false;
  r.en[0].hp=1;
  r.queue.push('经验突破');
  operate('jump');operate('jump');
  ticks(14);
  assert(r.air.dive && r.tower.charged);
  assert(checkpoint());
  restoreRun(); closeAll();
  assert(r.air.dive && r.tower.charged);
  ticks(18);
  assert.equal(r.tower.slams,1);
  assert.equal(r.tower.seals[route.kind],2);
  assert.equal(r.stage,'clear');
  assert.equal(r.tower.side,side);
  assert.equal(r.queue[0],'经验突破');
  visit(10);
  r.tower.seals=[16,16,16];r.tower.slams=2;
  r.missiles.push({x:154,y:r.y+10,age:0,vx:-1,vy:0,e:r.en[0]});
  assert(r.en[0].plates>0);
  operate('jump'); ticks(17); operate('dive');ticks(16);
  assert.equal(r.tower.slams,3);
  assert.equal(r.tower.breaks,1);
  assert.equal(r.en[0].plates,0);
  assert.equal(r.missiles.length,0);
  assert(r.rapid>0 && r.tower.impact.rain);
  assert(towerBook().includes('雷印'));
  visit(23);
  const b=r.tower.relay;
  assert(b.rows.some(o=>o.moon));
  assert.equal(r.stage,'relay');
  relayJump(b.rows[0].side);
  ticks(15);
  assert(checkpoint());
  restoreRun();closeAll();
  assert.equal(r.tower.relay.at,0);
  ticks(28);
  for (const row of b.rows.slice(1)) {
    towerPick(row.side);
    ticks(43);
  }
  assert.equal(r.reroll,3);
  assert.equal(r.tower.perfect,1);
  assert.equal(r.stage,'clear');
  assert.equal(r.n,23);
  assert.equal(r.y,23*80);
  visit(3);
  r.tower.relay.risk=true;
  r.tower.chosen={kind:1,risk:true,side:1,test:'险跳'};
  relayJump(-r.tower.relay.rows[0].side);
  ticks(43);
  assert(r.hp<r.s.max);
  while(r.tower.relay) {
    const b=r.tower.relay;
    relayJump(-b.rows[b.at].side);
    ticks(43);
  }
  assert.equal(r.tower.seals[1],1);
  assert.equal(r.tower.trials,0);
  visit(8);
  r.hp=1;
  r.tower.relay.risk=true;
  relayJump(-r.tower.relay.rows[0].side);
  ticks(43);
  assert(r.ended);
  visit(24);
  for(let i=0;i<3;i++){
    assert.equal(r.tower.waves,2-i);
    assert(r.en.length);
    r.en=[]; r.haz=[];
    ticks(i<2?51:1);
  }
  assert.equal(r.stage,'clear');
  visit(12);
  r.tower.trial='震地';r.tower.hazardAt=0;r.en[0].cd=10;
  r.en=r.en.slice(0,1);
  ticks(1);
  r.tower.field.left=0.3;operate('jump');ticks(24);
  assert.equal(r.hits,0);
  assert(!r.tower.field);
  for (const offset of [0,0.1]) {
    visit(20);
    r.tower.hazardAt=0;
    ticks(1);
    assert.equal(r.tower.field.kind,'电网');
    const w=r.tower.field;
    r.x=w.x+w.rad+offset;
    w.left=0.03;
    assert(checkpoint());
    restoreRun();
    assert.deepEqual(r.tower.field,w);
    step(2);
    assert.equal(r.tower.field.left,0.03);
    closeAll();ticks(3);
    assert.equal(r.hits,Number(offset>0));
  }
  for(const move of ['still','jump','slam']){
    visit(30);
    r.tower.hazardAt=0;
    r.cd=4;
    ticks(1);
    assert.equal(r.tower.field.kind,'禁空');
    if(move!=='still') operate('jump');
    r.tower.field.left=0.29;
    if(move==='slam') {
      r.tower.field.left=0.61;
      operate('dive');
    }
    ticks(32);
    assert.equal(r.hits,Number(move==='jump'));
    assert.equal(!r.cd,move==='slam');
    assert(!r.tower.field);
  }
  visit(6);
  r.tower.trial='落雷';r.tower.hazardAt=0;
  ticks(1);
  r.tower.field.left=0.02;ticks(2);
  assert.equal(r.hits,1);
  delete r.tower;
  assert(checkpoint());
  restoreRun();closeAll();frame();
  assert(r.tower.star && r.tower.routes.length===2);
  visit(63); assert.equal(r.stage,'relay');frame();
  visit(70); assert.equal(r.en[0].id,bossAt(70));frame();
  console.log('Tower mechanics, checkpoint, endless and',samples,'render frames passed.');
}
checks();
let floors=[],wins=0,duration=0;
for(let i=0;i<times;i++){
  reset(i, mode==='farm');
  while(!r.ended && !r.won && r.time < 1400) {
    if(modal){choose();continue}
    if(r.question)answer(r.right);
    if (mode==='active') {
      if(r.stage==='relay' && !r.air) relayJump(r.tower.relay.rows[r.tower.relay.at].side);
      if(r.stage==='fight' && r.tower.star && !r.air && target() && !(target().guard>0) &&
        Math.abs(towerStarX()-r.x)<22 && r.fightTime>0.23) jump();
      if(r.tower.charged && !r.air?.dive) towerDive();
    }
    step(1/75);
  }
  assert.ok(Number.isFinite(r.x+r.y+r.hp+r.cam+r.s.atk+r.time));
  assert.ok(r.ended||r.won,'stuck at '+r.n+' '+r.stage);
  if (r.won) assert.equal(r.tower.relays,12);
  floors.push(r.n);
  wins+=+r.won;
  duration+=r.time;
}
if(times)console.log(mode,difficulty[difficultyId], 'floors', floors.join(','),'wins',wins+'/'+times,'mean seconds',Math.round(duration/times));
`);
test(assert,Number(process.argv[2]??6),Number(process.argv[3]??0),process.argv[4]||'farm');
