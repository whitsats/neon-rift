// node check-sound.cjs after building. Check packaged audio and simulate media
// events without opening the player's save or sending sound to their speakers.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const web = fs.existsSync(path.join(__dirname, 'site/index.html'));
const html = read(web ? 'site/index.html' : 'index.html');
const prefix = 'const soundtrack=';
const start = html.indexOf(prefix);
assert(start > 0);
const urls = JSON.parse(html.slice(start + prefix.length, html.indexOf(';\n', start)));
const tracks = ['lobby', 'district', 'signal', 'orbit', 'eclipse', 'boss'];
assert.equal(Object.keys(urls).length, tracks.length);
for (const id of tracks) {
  const asset = fs.readFileSync(path.join(__dirname, 'assets/audio', id + '.mp3'));
  assert(asset.length > 500000);
  if (!web) assert(urls[id].startsWith('data:audio/mpeg;base64,'));
  else assert.equal(urls[id], 'assets/audio/' + id + '.mp3');
  const embedded = web ? fs.readFileSync(path.join(__dirname, 'site', urls[id])) :
    Buffer.from(urls[id].split(',')[1], 'base64');
  assert(asset.equals(embedded), id + ' differs from source');
}

const src = ['core', 'data', 'sound'].map(id => read(id + '.js')).join('\n');
async function exercise(metaAtStart) {
  const events = {};
  const document = {
    hidden: false, addEventListener(k, f) { events[k] = f; }, querySelectorAll: () => [],
  };
  let effects = 0, denied = false;
  const param = () => ({ setValueAtTime(){}, exponentialRampToValueAtTime(){}, setTargetAtTime(x){this.value=x} });
  const node = () => ({
    connect(){}, gain:param(), frequency:param(), Q:{}, start(){effects++}, stop(){},
  });
  class Context {
    constructor(){this.state='running';this.sampleRate=48000;this.currentTime=0}
    resume(){this.state='running';return Promise.resolve()}
    createGain(){return node()}
    createOscillator(){return node()}
    createBiquadFilter(){return node()}
    createBufferSource(){return node()}
    createBuffer(){return {getChannelData(){return new Float32Array(43200)}}}
    createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}}
  }
  class Player {
    constructor(){this.volume=1;this.paused=true;this.duration=51}
    set src(value){ this.url=value;this.currentTime=0;this.paused=true; }
    pause(){this.paused=true}
    async play(){if(denied)throw new Error('blocked');this.paused=false;this.onplaying()}
  }
  const storage = {getItem:k=>k==='aiTowerMeta_v1'?JSON.stringify(metaAtStart):null,setItem(){}};
  const test = new Function('window','document','localStorage','Audio','soundtrack',
    src+'\nreturn {A, bgm, music, unlockAudio, applySound, SFX, currentTrack, run:x=>r=x, film:x=>scene=x};');
  const game = test({AudioContext:Context},document,storage,Player,urls);
  const {A,bgm,SFX} = game;
  game.music(); assert(!bgm.player);
  events.keydown({isTrusted:true});
  if (metaAtStart.muted) {
    assert(!bgm.player && !A.ctx);
    assert.equal(bgm.level,0);
    return;
  }
  const flush = () => new Promise(done => setImmediate(done));
  const p=bgm.player;
  assert(!p.paused && p.loop && p.volume>0 && bgm.id==='lobby');
  await flush();
  const run = {maze:true,sector:1,stage:'fight',room:{kind:'fight'}};
  game.run(run);
  for (const [i,id] of tracks.slice(1,5).entries()){
    run.sector=1+i*3;game.music();await flush();
    assert.equal(bgm.id,id);
  }
  p.currentTime=13.8;
  run.room.kind='boss';game.music();await flush();assert.equal(bgm.id,'boss');
  run.stage='clear';game.music();p.onloadedmetadata();await flush();assert.equal(p.currentTime,13.8);
  game.run({stage:'fight',n:5});game.music();await flush();assert.equal(bgm.id,'boss');
  game.film({});game.music();assert(p.paused);
  game.film(null);game.music();await flush();assert(!p.paused);
  bgm.level=0;game.applySound();assert(p.paused);
  SFX.shoot();SFX.wood(true);SFX.impact(false);assert(effects>0);
  const before=effects;
  A.level=0;bgm.level=60;game.applySound();await flush();
  SFX.shoot();assert.equal(effects,before);assert(!p.paused);
  A.level=80;A.muted=true;game.applySound();SFX.shoot();assert.equal(effects,before);assert(p.paused);
  A.muted=false;game.applySound();await flush();
  document.hidden=true;events.visibilitychange();assert(p.paused);SFX.shoot();assert.equal(effects,before);
  denied=true;document.hidden=false;events.visibilitychange();await flush();assert(bgm.blocked);
  denied=false;A.ctx.state='suspended';events.pointerup({isTrusted:true});await flush();
  assert(!bgm.blocked && !p.paused && A.ctx.state==='running');
}
(async()=>{
  await exercise({});
  await exercise({muted:true,music:false});
  console.log((web?'Web':'Offline')+': 6 audio assets, gesture activation, music changes, boss return, video, saved mute, independent levels, hidden tab and retry OK');
})().catch(error=>{console.error(error);process.exitCode=1});
