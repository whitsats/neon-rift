const A = { ctx: null, master: null, muted: false, noise: null };
function ac() {
  if (!A.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    A.ctx = new AC();
    A.master = A.ctx.createGain();
    A.master.gain.value = 0.36;
    A.master.connect(A.ctx.destination);
    const len = Math.floor(A.ctx.sampleRate * 0.9);
    const nb = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A.noise = nb;
  }
  if (A.ctx.state === 'suspended') A.ctx.resume();
  return A.ctx;
}
function unlockAudio() {
  const c = ac();
  if (c && A.ctx.state === 'suspended') A.ctx.resume();
  const t = document.getElementById('toast');
  if (t) t.classList.add('hide');
}
function beep(freq, dur, type, vol, slideTo, delay) {
  if (A.muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + (delay || 0);
  const o = c.createOscillator(),
    gn = c.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gn.gain.setValueAtTime(0.0001, t0);
  gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.06), t0 + 0.006);
  gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(gn);
  gn.connect(A.master);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}
function noiseSfx(dur, vol, f0, f1, q) {
  if (A.muted) return;
  const c = ac();
  if (!c || !A.noise) return;
  const t0 = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = A.noise;
  const flt = c.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(f0, t0);
  flt.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t0 + dur);
  flt.Q.value = q || 1.1;
  const gn = c.createGain();
  gn.gain.setValueAtTime(0.0001, t0);
  gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.07), t0 + 0.008);
  gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt);
  flt.connect(gn);
  gn.connect(A.master);
  src.start(t0);
  src.stop(t0 + dur + 0.03);
}
const SFX = {
  jump() {
    const f = rand(300, 350);
    beep(f, 0.08, 'square', 0.04, f * 1.7);
    noiseSfx(0.05, 0.018, 900, 1800, 1.6);
  },
  land() {
    beep(130, 0.09, 'triangle', 0.065, 70);
    noiseSfx(0.09, 0.04, 700, 260, 0.8);
  },
  shoot() {
    beep(840, 0.045, 'square', 0.02, 1200);
  },
  hit() {
    noiseSfx(0.05, 0.045, 1500, 700, 1.4);
    beep(220, 0.045, 'square', 0.022, 150);
  },
  crit() {
    beep(1000, 0.1, 'square', 0.045, 1750);
    beep(1500, 0.12, 'sine', 0.035, 2300, 0.01);
    noiseSfx(0.12, 0.045, 2500, 900, 0.9);
  },
  kill(n) {
    const f = 330 * Math.pow(2, Math.min(n, 26) / 12);
    beep(f, 0.1, 'square', 0.04, f * 1.6);
    beep(f * 2, 0.07, 'sine', 0.028, f * 2.4, 0.01);
    noiseSfx(0.1, 0.035, 1800, 600, 0.9);
  },
  combo(n) {
    const f = 440 * Math.pow(2, Math.min(n, 30) / 12);
    beep(f, 0.07, 'triangle', 0.028, f * 1.35);
  },
  comboBreak() {
    noiseSfx(0.26, 0.12, 520, 120, 0.7);
    beep(190, 0.24, 'sine', 0.07, 70);
    beep(120, 0.2, 'triangle', 0.045, 45, 0.02);
  },
  coin() {
    beep(1180, 0.05, 'sine', 0.028, 1760);
  },
  hurt() {
    beep(240, 0.18, 'sawtooth', 0.055, 80);
    noiseSfx(0.16, 0.06, 900, 220, 0.7);
  },
  shield() {
    beep(520, 0.16, 'sine', 0.055, 880);
    beep(880, 0.2, 'triangle', 0.035, 1320, 0.05);
  },
  cardOpen() {
    beep(392, 0.09, 'triangle', 0.045);
    beep(523, 0.09, 'triangle', 0.045, null, 0.09);
    beep(659, 0.14, 'triangle', 0.045, null, 0.18);
  },
  upgrade() {
    [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.13, 'square', 0.04, f * 1.02, i * 0.075));
  },
  death() {
    [400, 320, 250, 180].forEach((f, i) => beep(f, 0.22, 'sawtooth', 0.045, f * 0.7, i * 0.11));
    noiseSfx(0.5, 0.05, 700, 90, 0.7);
  },
  skill() {
    [440, 554, 659].forEach((f, i) => beep(f, 0.12, 'sawtooth', 0.04, f * 1.5, i * 0.05));
  },
  beam() {
    noiseSfx(0.45, 0.09, 2400, 300, 1.2);
    beep(120, 0.4, 'sawtooth', 0.05, 60);
  },
  fake() {
    beep(900, 0.06, 'square', 0.02, 300);
  },
  drop(r) {
    if (r === 'legend') {
      [660, 880, 1100, 1320].forEach((f, i) => beep(f, 0.12, 'square', 0.05, f * 1.02, i * 0.07));
    } else if (r === 'epic') {
      beep(720, 0.09, 'triangle', 0.04, 1080);
      beep(1080, 0.1, 'sine', 0.03, 1440, 0.06);
    } else beep(880, 0.06, 'triangle', 0.03, 1320);
  },
  equip() {
    beep(620, 0.06, 'square', 0.045, 980);
    beep(980, 0.11, 'sine', 0.035, 1500, 0.05);
    noiseSfx(0.1, 0.02, 1600, 2600, 1.4);
  },
  buy() {
    beep(520, 0.08, 'triangle', 0.04, 780);
    beep(780, 0.12, 'sine', 0.03, 1170, 0.07);
  },
  full() {
    beep(200, 0.1, 'square', 0.03, 140);
  },
};
const META_KEY = 'aiTowerMeta_v1';
const SLOTS = ['core', 'shell', 'band', 'plug'];
const SLOT_LABEL = { core: '核心', shell: '外壳', band: '带宽', plug: '插件' };
const SLOT_ICON = { core: '◆', shell: '▣', band: '⇄', plug: '✦' };
const RARITY = {
  common: { name: '普通', color: '#9aa0b5', mult: 1 },
  rare: { name: '稀有', color: '#4fb6ff', mult: 1.55 },
  epic: { name: '史诗', color: '#b388ff', mult: 2.3 },
  legend: { name: '传说', color: '#ff9d3c', mult: 3.4 },
};
const AFFIX = {
  dmg: { w: 2.2, fmt: (v) => '伤害 +' + v + '%' },
  hp: { w: 0.35, fmt: (v) => '生命 +' + v },
  spd: { w: 3.0, fmt: (v) => '攻速 +' + v + '%' },
  crit: { w: 4.0, fmt: (v) => '暴击 +' + v + '%' },
  critD: { w: 0.8, fmt: (v) => '暴伤 +' + v + '%' },
  shield: { w: 14, fmt: (v) => '护盾 +' + v },
  life: { w: 3.0, fmt: (v) => '吸血 +' + v },
  coin: { w: 0.5, fmt: (v) => '金币 +' + v + '%' },
  anti: { w: 0.35, fmt: (v) => '对幻觉怪 +' + v + '%' },
  boom: { w: 30, fmt: (v) => '灭怪爆炸' },
};
const SLOT_AFFIX = {
  core: ['dmg', 'dmg', 'critD'],
  shell: ['hp', 'hp', 'shield'],
  band: ['spd', 'spd', 'crit'],
  plug: ['crit', 'critD', 'life', 'coin', 'anti', 'boom'],
};
const ITEM_NAMES = {
  core: {
    common: ['参数核心', '小算力芯片'],
    rare: ['推理芯片', '注意力矩阵'],
    epic: ['多头注意力核心', 'MoE 路由核心'],
    legend: ['4096 上下文之冠', '无限参数引擎'],
  },
  shell: {
    common: ['铁皮外壳', '塑料机箱'],
    rare: ['合规铠甲', '抗幻觉护盾'],
    epic: ['对齐装甲', '红队加固壳'],
    legend: ['无限额度卡', '服务器级护甲'],
  },
  band: {
    common: ['带宽管道', '窄带线序'],
    rare: ['并行总线', '千兆通道'],
    epic: ['全双工总线', '深度思考通道'],
    legend: ['全双工万兆带', '无限带宽之环'],
  },
  plug: {
    common: ['提示词插件', '小工具鼻祖'],
    rare: ['温度调节器', '越狱模块'],
    epic: ['自洽插件', '多模态扩展口'],
    legend: ['越狱模块改', '无限额度卡'],
  },
};

function affixValue(k, floor, mult) {
  let v;
  switch (k) {
    case 'dmg':
      v = 4 + floor * 0.45;
      break;
    case 'hp':
      v = 10 + floor * 2.4;
      break;
    case 'spd':
      v = 3 + floor * 0.24;
      break;
    case 'crit':
      v = 1.4 + floor * 0.09;
      break;
    case 'critD':
      v = 6 + floor * 0.55;
      break;
    case 'shield':
      v = floor > 30 ? 2 : 1;
      break;
    case 'life':
      v = 1 + floor * 0.14;
      break;
    case 'coin':
      v = 5 + floor * 0.5;
      break;
    case 'anti':
      v = 8 + floor * 0.9;
      break;
    case 'boom':
      v = 1;
      break;
    default:
      v = 1;
  }
  return Math.max(1, Math.round(v * mult));
}
function rollRarity(floor, force) {
  if (force) return force;
  const r = Math.random() * 100;
  const leg = Math.min(16, 1.5 + floor * 0.12);
  const epic = Math.min(34, 9 + floor * 0.16);
  if (r < leg) return 'legend';
  if (r < leg + epic) return 'epic';
  if (r < leg + epic + 32) return 'rare';
  return 'common';
}
function makeItem(floor, force) {
  const slot = SLOTS[Math.floor(Math.random() * 4)];
  const rarity = rollRarity(floor, force);
  const mult = RARITY[rarity].mult;
  const pool = SLOT_AFFIX[slot];
  const uniq = [...new Set(pool)];
  for (let i = uniq.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = uniq[i];
    uniq[i] = uniq[j];
    uniq[j] = t;
  }
  const nA = Math.min(
    uniq.length,
    rarity === 'common' ? 1 : rarity === 'rare' ? 2 : rarity === 'epic' ? 2 : 3,
  );
  const affixes = [];
  for (let i = 0; i < nA; i++) affixes.push({ k: uniq[i], v: affixValue(uniq[i], floor, mult) });
  if (
    !affixes.some((x) => x.k === 'boom') &&
    rarity === 'legend' &&
    slot === 'plug' &&
    Math.random() < 0.45
  )
    affixes.push({ k: 'boom', v: 1 });
  let power = 0;
  for (const a of affixes) power += AFFIX[a.k].w * a.v;
  const names = ITEM_NAMES[slot][rarity];
  return {
    uid: itemUid++,
    slot,
    rarity,
    ilvl: floor,
    name: names[Math.floor(Math.random() * names.length)],
    affixes,
    power: Math.round(power),
  };
}

const UPG = [
  { id: 'atk', name: '永久攻速', desc: '每级 +4% 攻击速度（所有角色）', max: 10, cost: (l) => 30 + l * 30 },
  { id: 'hp', name: '起始生命', desc: '每级 +14 最大生命', max: 10, cost: (l) => 30 + l * 30 },
  { id: 'drop', name: '掉落率', desc: '每级 +10% 装备掉落', max: 8, cost: (l) => 40 + l * 40 },
];
