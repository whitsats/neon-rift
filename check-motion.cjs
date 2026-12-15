// node check-motion.cjs
// Exercise real sprite code without a browser or npm dependencies. This checks
// coordinates, event timing and canvas stack balance. Inspect art in the codex.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const src = ['data','logic','maze-foes','motion','motion-heroes','rift-art','summit-art','motion-foes','motion-gallery']
  .map(n => fs.readFileSync(path.join(__dirname,n+'.js'),'utf8')).join('\n');

function check() {
  let depth=0,frames=0,images=0;
  const poses=new Set();
  const finite=(...coords)=>assert(coords.every(Number.isFinite),'invalid coordinate '+coords);
  const ctx={
    globalAlpha:1, beginPath(){}, closePath(){}, clip(){}, stroke(){images++},fill(){images++},setLineDash(){},quadraticCurveTo:finite,
    save(){depth++}, restore(){assert(depth>0);depth--},
    lineTo:finite,moveTo:finite,bezierCurveTo:finite,translate:finite,rotate:finite,scale:finite,rect:finite,
    ellipse:finite,arc:finite,fillRect:finite,clearRect:finite,setTransform:finite,
    drawImage(source,...coords){
      assert(source);
      finite(...coords);
      if (source === img.persons2) {
        const [x,y,w,h]=coords;
        assert(x>=0 && y>=0 && x+w<=source.naturalWidth && y+h<=source.naturalHeight);
        poses.add(x+','+y);
      }
      images++;
    },
  };
  const canvas={getContext:()=>ctx,toDataURL:()=>''};
  const dom = {scStage:canvas,scTime:{},scGrid:{},scName:{},scCount:{},scType:{},scBeat:{},
    showcase:{style:{setProperty(){}}}};
  const document={getElementById:id=>dom[id],createElement:()=>({...canvas}),
    querySelectorAll:()=>[],querySelector:()=>({})};
  const image=(naturalWidth,naturalHeight)=>({naturalWidth,naturalHeight});
  const img={persons:image(1440,1440),persons2:image(1440,480),monsters:image(1120,480),more:image(1254,1254)};
  const rect=(x,y,w,h)=>finite(x,y,w,h);
  const env={img,document,A:{},rect,monsterHTML:()=>'',localStorage:{getItem:()=>null}};
  const run=new Function('env','ctx','assert','checkSample',`
    'use strict';
    const {img,document,A,rect,monsterHTML,localStorage}=env;
    ${src}
    // The viewer must remain usable without an active run.
    modal='codex';
    gallery.open();
    for(const [group,list] of [heroes,[...allMobs,...towerCaptains.slice(6)],[...mazeBosses,...towerBosses.slice(6)]].entries()) {
      gallery.action('showcaseGroup',group);
      for(let i=0;i<list.length;i++){
        gallery.action('showcasePick',i);
        for(let j=0;j<168;j++){
          gallery.tick(1/30);
          checkSample();
        }
      }
    }
    assert.equal(r,null);
    for(const maze of [true,false]){
      for(const h of heroes){
        hero=h;
        r={x:50,y:50,dir:1,time:1,gun:{},fx:[],maze};
        // Jump ascent and landing are absent in the arena and the gallery loop.
        for (const t of [0.25,0.75]) {
          r.air={t,duration:1};
          actors.player(0,0,50);
        }
        r.air=null;
        // Test missing motion fields from older saves.
        actors.player(0,0,50);
        trackFooting(1/75,2,0);
        const stride=r.motion.stride;
        trackFooting(1/75,0,0);
        assert.equal(stride,r.motion.stride);
        trackCast({x:20,y:26},true);
        r.rollTime=0.19;r.rd=-1;r.dashX=0;r.dashY=1;
        trackFooting(1/75,0,3);
        const before=JSON.stringify(r);
        actors.trail(0,0,50);
        actors.player(0,0,50);
        actors.companion(h.i,0,0,32,0.8,true);
        assert.equal(before,JSON.stringify(r));
        checkSample();
      }
      for(const [id] of mobs.entries()){
        const e={id,x:23,y:14,age:3,turn:1,rad:18,phase:2,boss:mazeBosses.some(b=>b.id===id)};
        trackAttack(e);
        e.beats=[3.81,4.45];e.wind=0.58;
        creatures.enemy(e,23,14,60);
        e.age+=0.6;e.wind=0;e.rush=0.45;e.vx=-30;e.vy=110;
        creatures.enemy(e,23,14,60);
        creatures.guest(id,0,0,32,true,0.42);
        trackDefeat(e);
        const fx=r.fx.pop();
        for(const n of [1,0.6,0.3]){fx.life=fx.max*n;creatures.defeat(fx,14)}
        checkSample();
      }
    }
  `);
  let last=0;
  run(env,ctx,assert,()=>{
    assert.equal(depth,0,'unbalanced save/restore');
    assert(images>last,'missing sprite');
    last=images;
    frames++;
  });
  assert.equal(poses.size,12,'each extra hero should use all six poses');
  console.log('Motion OK:',frames,'samples including 8 heroes, 31 mobs, 3 new elites and 18 distinct boss encounters');
}
check();
