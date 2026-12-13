// Music uses its own media element so a suspended effects context doesn't
// silence the bgm. The offline build supplies data URLs and the site uses MP3s.
const trackTitles = {
  lobby: '启程前夜', district: '霓虹脉冲', signal: '追光信号',
  orbit: '失重航线', eclipse: '月蚀倒计时', boss: '破限时刻',
};
const fieldTracks = ['district', 'signal', 'orbit', 'eclipse'];
const bgm = {
  player: null, id: '', positions: {}, activated: false, blocked: false, pending: false,
  level: clamp(meta.bgmVolume ?? (meta.music === false ? 0 : 60), 0, 100),
};
A.level = clamp(meta.sfxVolume ?? 80, 0, 100);

function currentTrack() {
  if (!r || r.ended || (r.maze && r.choices?.reason === '起始芯片')) return 'lobby';
  if (r.stage === 'fight' && (r.maze
    ? r.room.ring?.live || r.room.kind === 'elite' || r.room.kind === 'boss'
    : r.n && r.n % 5 === 0)) return 'boss';
  const act = r.maze ? Math.floor((r.sector - 1) / 3) : Math.floor(Math.max(0, r.n - 1) / 15);
  return fieldTracks[act % fieldTracks.length];
}

function music(retry = false) {
  let p = bgm.player;
  if (!bgm.activated || A.muted || !bgm.level || scene || document.hidden) {
    if (p && !p.paused) p.pause();
    return;
  }
  if (!p) {
    p = bgm.player = new Audio();
    p.loop = true;
    p.onplaying = () => { bgm.blocked = false; soundStatus(); };
    p.onerror = () => { bgm.blocked = true; soundStatus(); };
    p.onloadedmetadata = () => {
      const at = bgm.positions[bgm.id];
      if (at > 0 && at < p.duration) p.currentTime = at;
    };
  }
  const id = currentTrack();
  if (bgm.id !== id || (retry && p.error)) {
    if (bgm.id && p.currentTime > 0) bgm.positions[bgm.id] = p.currentTime;
    bgm.id = id;
    bgm.blocked = bgm.pending = false;
    p.src = soundtrack[id];
  }
  const volume = bgm.level / 100 * (modal && modal !== 'audio' && r ? 0.42 : 0.74);
  if (Math.abs(p.volume - volume) > 0.001) p.volume = volume;
  if (p.paused && !bgm.pending && (retry || !bgm.blocked)) {
    bgm.pending = true;
    p.play().catch(error => {
      if (bgm.id === id && error.name !== 'AbortError') bgm.blocked = true;
    }).finally(() => {
      if (bgm.id === id) bgm.pending = false;
      soundStatus();
    });
  }
}

function unlockAudio() {
  if (scene || document.hidden) return;
  bgm.activated = true;
  unlockEffects();
  music(true);
}

function soundIcons() {
  const muted = A.muted || (!bgm.level && !A.level);
  document.querySelectorAll('.sound').forEach(el => {
    const state = muted ? 'mute' : 'sound';
    if (el.dataset.state === state) return;
    el.dataset.state = state;
    el.innerHTML = icon(state);
    el.title = muted ? '声音设置 · 当前静音' : '声音设置 · 音效和背景音乐';
    el.setAttribute('aria-label', el.title);
  });
}

function soundStatus() {
  if (modal !== 'audio') return;
  const status = $('audioStatus');
  if (!status) return;
  const p = bgm.player;
  status.textContent = A.muted ? '当前已静音' : !bgm.level ? '背景音乐已关闭'
    : p?.error ? '音乐加载失败，点下方重试' : bgm.blocked ? '点击重试播放'
    : p && !p.paused && p.readyState >= 2 ? '正在播放 · ' + trackTitles[bgm.id] : '音乐准备中';
  $('fxStatus').textContent = A.muted || !A.level ? '音效已关闭'
    : A.ctx?.state === 'running' ? '音效已开启' : '点击试听以启动音效';
  $('audioRetry').hidden = A.muted || !bgm.level || !(bgm.blocked || p?.error);
  const silent = A.muted || (!A.level && !bgm.level);
  $('masterSwitch').textContent = silent ? '开启声音' : '全部静音';
  $('masterSwitch').classList.toggle('primary', silent);
  for (const [id, level] of [['effectLevel', A.level], ['musicLevel', bgm.level]]) {
    $(id).value = level;
    $(id + 'Value').textContent = level + '%';
  }
}

function audioSettings() {
  if (modal === 'mPause' || modal === 'pause') stack.push(pause);
  const slider = (id, label) => '<label class="volumeRow" for="' + id + '"><b>' + label +
    '</b><input id="' + id + '" type="range" min="0" max="100" step="1" aria-label="' + label +
    '"><output id="' + id + 'Value" for="' + id + '"></output></label>';
  show('audio', '声音设置',
    '<div class="audioMix"><div class="mixStatus">' + icon('sound') +
    '<div><b id="audioStatus"></b><small id="fxStatus"></small></div></div>' +
    slider('musicLevel', '背景音乐') + slider('effectLevel', '游戏音效') +
    '<div class="mixActions"><button id="masterSwitch" data-do="mute"></button>' +
    '<button id="audioRetry" data-do="retryAudio" hidden>重试播放</button>' +
    '<button data-do="sampleAudio">试听音效</button>' +
    '<button class="primary" data-do="back">完成</button></div></div>');
  for (const id of ['musicLevel', 'effectLevel']) {
    const input = $(id);
    input.oninput = () => {
      const volume = input.valueAsNumber;
      if (id === 'musicLevel') bgm.level = volume;
      else A.level = volume;
      if (volume > 0) A.muted = false;
      applySound();
    };
    if (id === 'effectLevel') input.onchange = sampleEffect;
  }
  music(true);
  soundStatus();
}

function applySound() {
  meta.muted = A.muted;
  meta.music = bgm.level > 0;
  meta.bgmVolume = bgm.level;
  meta.sfxVolume = A.level;
  save();
  unlockAudio();
  if (A.master) A.master.gain.setTargetAtTime(effectVolume(), A.ctx.currentTime, 0.012);
  soundIcons();
  soundStatus();
}

function sampleEffect() {
  if (A.muted || !A.level) return;
  unlockEffects();
  const play = () => { soundStatus(); SFX.select(); };
  if (!A.ctx || A.ctx.state === 'running') play();
  else A.ctx.resume().then(play).catch(soundStatus);
}

// Mouse, touch-release and keyboard activation differ across browsers.
function startSound(e) {
  if (!e.isTrusted || e.repeat || scene || A.muted || document.hidden) return;
  if (!bgm.activated || (A.level && A.ctx?.state !== 'running') ||
      (bgm.level && (!bgm.player || bgm.player.paused))) unlockAudio();
}
for (const type of ['pointerdown','pointerup','keydown','click']) document.addEventListener(type, startSound, true);
document.addEventListener('visibilitychange', () => {
  if (A.master) A.master.gain.setTargetAtTime(effectVolume(), A.ctx.currentTime, 0.01);
  if (document.hidden) music();
  else if (bgm.activated) unlockAudio();
});
