const paths = {
  cross: 'M9 1h6v6H9zM1 9h6v6H1zm16 0h6v6h-6zM9 17h6v6H9zM8 8h8v8H8z',
  help: 'M5 2h14v3h3v14h-3v3H5v-3H2V5h3zm1 4v4h3V8h6v3h-5v4h4v-2h4V6zm4 11v3h4v-3z',
  sound: 'M1 9h5l7-6v18l-7-6H1zm15-2h2v10h-2zm4-3h2v16h-2z',
  mute: 'M1 9h5l7-6v18l-7-6H1zm14-1h2v2h3V8h2v3h-2v2h2v3h-2v-2h-3v2h-2v-3h2v-2h-2z',
  up: 'M10 2h4v3h3v3h3v3h3v3h-6v8H7v-8H1v-3h3V8h3V5h3z',
  bag: 'M8 1h8v3h3v3h2v3h2v11H1V10h2V7h2V4h3zm2 2v2h4V3zm-4 8v2h12v-2zm1 4v4h10v-4z',
  book: 'M1 3h9v2h4V3h9v17h-9v2h-4v-2H1zm3 3v11h6V6zm10 0v11h6V6z',
  dice: 'M4 2h16v2h2v16h-2v2H4v-2H2V4h2zm1 3v4h4V5zm10 0v4h4V5zm-5 5v4h4v-4zm-5 5v4h4v-4zm10 0v4h4v-4z',
  heart: 'M4 3h6v3h4V3h6v3h3v8h-3v2h-3v3h-3v3h-4v-3H7v-3H4v-2H1V6h3z',
  atk: 'M15 2h7v7l-10 9-6-6zM4 11l9 9-2 2-3-3-4 4-3-3 4-4-3-3z',
  bolt: 'M11 1h10l-7 9h7L6 24l4-11H3z',
  crit: 'M11 0h2l3 8 8 3v2l-8 3-3 8h-2l-3-8-8-3v-2l8-3z',
  go: 'M1 3h5l8 9-8 9H1l8-9zm10 0h5l8 9-8 9h-5l8-9z',
  pause: 'M4 3h6v18H4zm10 0h6v18h-6z',
  cup: 'M5 2h14v2h4v8h-5v2h-2v2h-3v3h5v3H6v-3h5v-3H8v-2H6v-2H1V4h4zm-2 4v4h2V6zm16 0v4h2V6z',
  coin: 'M6 1h12v2h3v3h2v12h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3zm-1 5v12h14V6zm5 2h4v8h-4z',
  map: 'M1 6l7-4 8 4 7-4v16l-7 4-8-4-7 4zm6 0v10h2V6zm8 2v10h2V8z',
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' + paths[k] + '"/></svg>';
document.querySelectorAll('[data-i]').forEach((e) => (e.innerHTML = icon(e.dataset.i)));
const art = (i) => i >= 6
  ? '<div class="illustration duoArt" style="--ratio:.667;background-position:' + (i === 6 ? 0 : 100) + '% 0"></div>'
  :
  '<div class="illustration" style="background-image:var(--art' +
  (i < 3 ? 0 : 1) +
  ');background-position:' +
  (i % 3) * 50 +
  '% 0;--ratio:' +
  (i < 3 ? '.834' : '.667') +
  '"></div>';
const enemyIcons = new Map();
function monsterHTML(i) {
  if (i >= 37) {
    if (!enemyIcons.has(i)) {
      const icon = document.createElement('canvas');
      icon.width = icon.height = 160;
      const g = icon.getContext('2d');
      if (i >= 40) drawSummitFoe(g, i, 80, 144, 126, 0.8);
      else drawRiftBoss(g, i, 80, 80, 154);
      enemyIcons.set(i, icon.toDataURL());
    }
    return '<span class="monster" style="background:url(' + enemyIcons.get(i) + ') center/contain no-repeat"></span>';
  }
  let j = i < 21 ? i : i - 21,
    c = i < 21 ? 7 : 4;
  return (
    '<span class="monster" style="background:var(--' +
    (i < 21 ? 'monsters' : 'more') +
    ') ' +
    ((j % c) * 100) / (c - 1) +
    '% ' +
    (Math.floor(j / c) * 100) / (i < 21 ? 2 : 3) +
    '% / ' +
    100 * c +
    '% ' +
    (i < 21 ? 300 : 400) +
    '%"></span>'
  );
}
function renderHome() {
  const expedition=meta.mode!=='tower';
  document.body.classList.toggle('expedition',expedition);
  $('modeTabs').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('active',expedition?i===0:i===1));
  $('start').childNodes[1].nodeValue = expedition ? '开始远征' : '开始爬塔 · ' + towerGoal + ' 层';
  let snap = read(expedition?mazeKey:'neonSession2', null);
  $('resumeRun').hidden = !snap;
  if (snap) $('resumeRun').textContent = '继续上局 · ' + heroes[snap.h].name + ' · ' + (expedition ? '第 '+snap.run.sector+' 区 · Lv.'+snap.run.level : snap.run.n + ' 层');
  const ms=mazeStats();
  let s = expedition? {max:hero.hp+meta.up.hp*2,atk:ms.atk,spd:ms.spd*(1+meta.up.atk*.008),crit:Math.round(ms.crit*100)}:derive();
  $('wallet').title = '最高 ' + meta.best + ' 层 · 算力 ' + meta.coins;
  $('wallet').innerHTML =
    icon('cup') + '<span>最高</span><b>' + meta.best + '</b><span>层</span><i></i>' +
    icon('coin') + '<span>算力</span><b>' + meta.coins + '</b>';
  if(expedition){
    $('wallet').title='单局最多击败 '+(meta.riftBest||0)+' 位首领';
    $('wallet').innerHTML=icon('cup')+'<span>首领</span><b>'+(meta.riftBest||0)+'</b><i></i>'+icon('coin')+'<span>算力</span><b>'+meta.coins+'</b>';
  }
  $('roster').innerHTML = heroes
    .map(
      (h) =>
        '<button data-do="pick" data-v="' +
        h.i +
        '" class="portrait ' +
        (h === hero ? 'chosen' : '') +
        '" style="--acc:' +
        h.c +
        '" aria-pressed="' +
        (h === hero) +
        '"><span style="' + heroFace(h.i) + '"></span><label>' +
        h.name +
        '</label></button>',
    )
    .join('');
  if ($('art').dataset.i != hero.i) {
    $('art').dataset.i = hero.i;
    $('art').innerHTML = art(hero.i);
  }
  $('voice').textContent = hero.quote;
  $('detail').style.setProperty('--acc', hero.c);
  $('detail').innerHTML =
    '<div class="line"><h3>' +
    hero.nick +
    ' <small>' +
    hero.name +
    '</small></h3><span class="badge">' +
    hero.job +
    '</span></div><div class="stats">' +
    ['生命', '攻击', '攻速', '暴击']
      .map(
        (t, i) =>
          '<span>' +
          icon(['heart', 'atk', 'bolt', 'crit'][i]) +
          t +
          ' <b>' +
          [s.max, Math.round(s.atk), +s.spd.toFixed(2), Math.min(100, s.crit) + '%'][i] +
          '</b></span>',
      )
      .join('') +
    '</div><div class="skillBox"><b>' +
    hero.skill +
    '</b>' +
    (expedition&&hero.i===3?'获得 2.4 秒临时盾，抵挡一次伤害，蓄力全体 5 倍重击':hero.desc) +
    '</div>';
  $('diff').innerHTML =
    '难度 ' + difficulty.map((d, i) => btn('diff', d, i, i === meta.diff ? 'active' : '')).join('');
  $('realm').innerHTML = icon('map') + zones[meta.zone] + ' ﹀';
  switches();
}
function switches() {
  soundIcons();
  document.querySelectorAll('.auto').forEach((e) => {
    e.classList.toggle('on', meta.pilot);
    e.textContent = r && r.manual > 0 && meta.pilot ? '接管 ' + Math.ceil(r.manual) + 's' : '自动战斗';
  });
  $('farm').textContent = meta.farm ? '连刷中' : '自动连刷';
  $('farm').classList.toggle('on', meta.farm);
  const autoFire = r?.autoFire !== false;
  $('fireAuto').textContent = autoFire ? '自动射击' : '手动射击';
  $('fireAuto').classList.toggle('on', autoFire);
  $('fireAuto').setAttribute('aria-pressed', autoFire);
  $('speed').textContent = speed + '×';
}
function btn(action, label, v = '', cls = '', disabled = false) {
  return (
    '<button class="' +
    cls +
    '" data-do="' +
    action +
    '" data-v="' +
    v +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>'
  );
}
const row = (...a) => '<div class="actions">' + a.join('') + '</div>',
  bar = (n, m, c) =>
    '<div class="meter"><i style="width:' +
    clamp((n / m) * 100, 0, 100) +
    '%;background:' +
    c +
    '"></i></div>';
function hudHeroName() {
  if (hero.id !== 'grok') return hero.name;
  const boost = grokBonus();
  return hero.name + ' <small class="gold" title="逆风爆发 · 当前攻击加成">攻+' + boost + '%</small>';
}
function updateHUD() {
  if(r?.maze)return mazeHUD();
  if (!r) return;
  quizUI();
  towerHUD();
  let s = r.s,
    f = r.n,
    b = r.en.find((e) => (e.boss || e.cap) && !e.dead),
    q = r.contract;
  $('character').innerHTML =
    '<span class="mini" style="' + heroFace(hero.i) + '"></span><div><div class="line"><b>' +
    hudHeroName() +
    '</b><span class="cy">盾 ' +
    r.shield +
    '/' +
    s.cap +
    '</span></div><div class="line"><span>生命 ' +
    Math.ceil(r.hp) +
    ' / ' +
    s.max +
    '</span><span class="gold">Lv.' +
    r.level +
    '</span></div>' +
    bar(r.hp, s.max, '#fa668b') +
    bar(r.xp, r.need, '#55f8f0') +
    '<div class="line"><small>经验 ' +
    r.xp +
    '/' +
    r.need +
    '</small><b class="gold">金币 ' +
    r.coins +
    '</b></div></div>';
  $('level').innerHTML =
    '<b>' +
    f +
    ' <small>/ ' +
    (f > towerGoal ? '∞' : towerGoal) +
    ' 层</small></b><div>' +
    towerRegion(f) +
    ' · ' +
    difficulty[meta.diff] +
    '</div>';
  $('goal').innerHTML =
    '<b class="gold">悬赏　' +
    q.name +
    ' ' +
    Math.min(q.goal, r[q.k] - q.from) +
    '/' +
    q.goal +
    '</b><div>' +
    (r.pet >= 0
      ? '协战 · ' + heroes[r.pet].name + ' ' + (r.assist > 0 ? Math.ceil(r.assist) + 's' : '就绪')
      : f === towerGoal && !r.won ? '最终战 · 送出信件' : '下个首领 · ' + mobs[bossAt(f + 1)][0]) +
    '</div>' +
    (r.curse ? '<b class="pink">易伤 +25% · ' + r.curse + ' 层</b>' : '') +
    (r.combo > 1 ? '<h3 class="cy">' + r.combo + ' 连击</h3>' : '');
  $('danger').innerHTML =
    (b
      ? '<div class="bossTag">' +
        (b.cap ? b.cap[1] : mobs[b.id][0]) +
        '　' +
        Math.ceil(b.hp) +
        ' / ' +
        Math.ceil(b.max) +
        (b.plates ? '　甲 ×' + b.plates : '') +
        bar(b.hp, b.max, '#ff497e') +
        '</div>'
      : '') +
    '<b>' +
    [
      r.stupid > 0 ? '降智 · 暴击失效' : '',
      r.silence > 0 ? '封技' : '',
      r.poison > 0 ? '中毒' : '',
      r.freeze > 0 ? '冻结' : '',
      r.en.some((e) => e.id === 1) ? '429 限流' : '',
    ]
      .filter(Boolean)
      .join('　') +
    '</b>';
  for (let [k, n, t] of [
    ['dash', '闪避', r.roll],
    ['skill', hero.skill, Math.max(r.cd, r.silence)],
  ]) {
    let o = document.querySelector('[data-key="' + k + '"]');
    o.classList.toggle('ready', !t);
    o.firstChild.nodeValue = t ? Math.ceil(t * 10) / 10 + 's' : n;
  }
  $('bagBtn').classList.toggle('on', meta.bag.some(better));
  switches();
}
const dlg = $('modal');
function show(id, title, html, close = true, wide = false) {
  $('msg').className = '';
  if(r?.maze)mazeResetStick();
  modal = id;
  held = {};
  document.querySelectorAll('.pressed').forEach((o) => o.classList.remove('pressed'));
  dlg.className = wide ? 'wide' : '';
  dlg.innerHTML =
    '<div class="plate"><div class="inner"><div class="line"><h2 id="modalTitle">' +
    icon('cross') +
    title +
    '</h2>' +
    (close ? btn('back', '×', '', 'close') : '') +
    '</div><div class="body">' +
    html +
    '</div></div></div>';
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('.inner').scrollTop = 0;
  dlg.querySelector('button')?.blur();
}
function back() {
  if (modal === 'mBrief' && r?.patchPending) {
    r.patchPending = false;
    mazeSave();
  }
  if (stack.length) stack.pop()();
  else {
    closeAll();
    if (r) updateHUD();
    else renderHome();
  }
}
function closeAll() {
  stack = [];
  modal = '';
  pending = null;
  dlg.close();
  held = {};
  prev = performance.now();
}
function toast(t) {
  clearTimeout(notice);
  $('msg').textContent = t;
  $('msg').className = 'show';
  notice = setTimeout(() => ($('msg').className = ''), 2400);
}
function take(c) {
  r.lv[c.id] = count(c.id) + 1;
  recalc();
  switch (c.id) {
    case 'hp':
      heal(45);
      break;
    case 'shield':
      shield(9);
      break;
    case 'trade':
      r.hp = Math.max(1, Math.ceil(0.8 * r.hp));
      break;
    case 'cash':
      money(35);
      break;
    case 'reroll':
      r.reroll += 3;
      break;
    case 'u10':
      heal(35);
      break;
    case 'u33':
      r.reroll += 2;
      break;
    case 'u42':
      money(25);
      break;
  }
  SFX.upgrade();
  toast('获得 · ' + c.name);
  closeAll();
  updateHUD();
}
function reward() {
  const type = r.queue.shift();
  if (type === '结局') {
    ending();
    return;
  }
  if (type === '遗物') {
    relicChoice();
    return;
  }
  if (type === '邂逅') {
    meet();
    return;
  }
  if (type === '岔路') {
    eventRoom();
    return;
  }
  if (has(2)) r.reroll++;
  offer(type);
}
function tags() {
  return (
    '<div class="tags">' +
    pools
      .map(
        ([n, c], i) =>
          '<span style="color:' + c + '">' + n + ' ' + r.s.t[i] + '/' + (r.s.t[i] >= 2 ? 4 : 2) + '</span>',
      )
      .join('') +
    '</div>'
  );
}
function offer(type, old = []) {
  let avail = shuffle(
    cards.filter((c) => count(c.id) < c.max && (c.h === -1 || c.h === hero.i) && !old.includes(c)),
  );
  const u = avail.filter((c) => c.h === hero.i),
    first = !Object.keys(r.lv).length;
  let list = avail
    .filter((c) => c.h === -1)
    .sort(
      (a, b) => Number(r.s.t[b.t] === 1 || r.s.t[b.t] === 3) - Number(r.s.t[a.t] === 1 || r.s.t[a.t] === 3),
    )
    .slice(0, 3);
  if (u.length) list[0] = first ? u.find((c) => c.id === 'u' + hero.i + '0') || u[0] : u[0];
  if (!list.length && old.length) {
    offer(type);
    return;
  }
  if (!list.length) {
    money(25);
    closeAll();
    return;
  }
  r.options = list;
  r.reason = type;
  show(
    'choice',
    type + ' · 三选一',
    '<p>' +
      hero.nick +
      '　生命 ' +
      Math.ceil(r.hp) +
      ' / ' +
      r.s.max +
      '　金币 ' +
      r.coins +
      '　<span class="cy">同系 2 / 4 层联动</span></p><div class="cards">' +
      list
        .map((c, i) => {
          const [n, col, a, b] = pools[c.t],
            v = r.s.t[c.t];
          return btn(
            'take',
            '<div style="display:contents;--c:' +
              col +
              '"><div class="line" style="color:' +
              col +
              '">' +
              (c.h >= 0 ? hero.nick + '专属' : n) +
              ' <small>' +
              (count(c.id) + 1) +
              ' / ' +
              c.max +
              '</small></div><div class="artbox" style="color:' +
              col +
              '">' +
              (c.h >= 0 ? art(c.h) : icon(['crit', 'bolt', 'heart', 'cross', 'coin'][c.t])) +
              '</div><strong>' +
              c.name +
              '</strong><p>' +
              c.desc +
              '</p><small style="color:' +
              col +
              '">' +
              n +
              ' ' +
              v +
              ' → ' +
              (v + 1) +
              (v === 1 ? ' · ' + a : v === 3 ? ' · ' + b : '') +
              '</small></div>',
            i,
            'card',
          );
        })
        .join('') +
      '</div>' +
      tags() +
      row(
        btn(
          'reroll',
          '换一批 · ' + (r.reroll ? '免费 ×' + r.reroll : '12 金币'),
          '',
          '',
          !r.reroll && r.coins < 12,
        ),
        btn('skip', '放弃 · 回血 22%'),
        btn('build', '查看词条'),
      ) +
      autoLabel(),
    false,
    true,
  );
  autoChoose(() => take([...list].sort((a, b) => score(b) - score(a))[0]));
}
function score(c) {
  return (
    (c.h >= 0 ? 4 : 0) +
    (['power', 'spd', 'elite', 'cd', 'crit', 'burn', 'vamp'].includes(c.id) ? 4 : 0) +
    (r.hp < r.s.max * 0.65 && c.t === 2 ? 3 : 0) +
    (r.s.t[c.t] % 2 ? 2 : 0) +
    Math.random()
  );
}
function autoLabel() {
  return meta.farm ? row(btn('farm', '连刷中 · 点击停止')) : '';
}
function autoChoose(fn) {
  pending = meta.farm ? { fn, at: performance.now() + 1250 } : null;
}
function relicChoice() {
  r.options = shuffle(relics.map((_, i) => i).filter((i) => !has(i))).slice(0, 3);
  if (!r.options.length) {
    heal(50);
    money(40);
    return;
  }
  show(
    'relic',
    '首领遗物 · 选择一件',
    '<p>本局持续生效。已结算 10 算力。</p>' +
      r.options
        .map((i) =>
          btn(
            'relic',
            icon('cup') + '<div><b class="gold">' + relics[i][0] + '</b><p>' + relics[i][1] + '</p></div>',
            i,
            'entry',
          ),
        )
        .join('') +
      autoLabel(),
    false,
  );
  autoChoose(() => action('relic', r.options[0]));
}
function meet() {
  const p = pick(heroes.filter((h) => h.i !== hero.i && h.i !== r.pet)),
    id = pairOf(hero.i, p.i);
  r.nextPet = p.i;
  if (meta.farm || meta.skipScenes) return meetChoices(p, id);
  cinema('meet', () => meetChoices(p, id), id);
}
function meetChoices(p, id) {
  const a = duo[id];
  const [h1, h2] = pairs[id].map(heroBy);
  show(
    'meet',
    '天台偶遇 · ' + a[0],
    '<div class="pairArt">' +
      art(h1.i) +
      art(h2.i) +
      '</div><p><b style="color:' +
      h1.c +
      '">' +
      h1.name +
      '</b>　' +
      a[1] +
      '</p><p><b style="color:' +
      h2.c +
      '">' +
      h2.name +
      '</b>　' +
      a[2] +
      '</p><div class="entry"><div><b>邀请' +
      p.name +
      '并肩作战</b><p>' +
      p.skill +
      ' · ' +
      p.desc +
      '<br><span class="cy">羁绊　' +
      a[3] +
      '</span></p></div></div>' +
      row(
        btn('passPet', r.pet < 0 ? '独行 · 拿 25 金币' : '保留原搭档 · 拿 25 金币'),
        btn('pet', r.pet < 0 ? '组队' : '更换搭档', '', 'primary'),
      ) +
      autoLabel(),
    false,
  );
  autoChoose(() => action(r.pet < 0 ? 'pet' : 'passPet'));
}
function eventRoom() {
  const f = pick([0, 1, 2]);
  r.event = f;
  const a = [
    ['黑市 · 付费解锁', ['18 金币买一份随机三选一', '10 金币恢复 40% 生命', '免费试用 · 拿 5 金币']],
    [
      '异常协议 · 同意并继续',
      [
        '立即获得三选一，接下来 4 层受到的伤害 +25%',
        '下层挑战双变异怪，获胜再拿一份三选一',
        '拒绝授权 · 恢复 18% 生命',
      ],
    ],
    [
      '算力矿洞 · 风险投资',
      [
        '消耗 20% 当前生命，获得 45 金币',
        '押 12 金币挑战双变异怪，获胜获得三选一和稀有装备',
        '正常下班 · 获得 2 次重抽',
      ],
    ],
  ][f];
  show(
    'event',
    a[0],
    '<p>本局金币 ' +
      r.coins +
      '　剩余生命 ' +
      Math.ceil(r.hp) +
      '</p>' +
      a[1]
        .map((v, i) =>
          btn(
            'event',
            icon(['coin', 'bolt', 'heart'][i]) + v,
            i,
            'entry',
            r.coins <
              [
                [18, 10, 0],
                [0, 0, 0],
                [0, 12, 0],
              ][f][i],
          ),
        )
        .join('') +
      autoLabel(),
    false,
  );
  autoChoose(() =>
    action('event', r.hp < r.s.max * 0.56 ? 2 : f === 0 && r.coins > 20 ? 0 : f === 1 ? 1 : 2),
  );
}
function spend(n) {
  r.coins -= n;
  recalc();
}
function eventPick(i) {
  const f = r.event;
  closeAll();
  if (f === 0) {
    if (!i) {
      spend(18);
      offer('付费解锁');
    } else if (i === 1) {
      spend(10);
      heal(0.4 * r.s.max);
    } else money(5);
  }
  if (f === 1) {
    if (!i) {
      r.curse = 4;
      offer('异常协议');
    } else if (i === 1) r.bonus = 1;
    else heal(r.s.max * 0.18);
  }
  if (f === 2) {
    if (!i) {
      r.hp = Math.ceil(r.hp * 0.8);
      money(45);
    } else if (i === 1) {
      spend(12);
      r.bonus = 1;
      r.extraLoot = true;
    } else r.reroll += 2;
  }
}
function buildView() {
  if (modal === 'choice') {
    let html = dlg.innerHTML;
    pending = null;
    stack.push(() => {
      modal = 'choice';
      dlg.className = 'wide';
      dlg.innerHTML = html;
      autoChoose(() => take(r.options[0]));
    });
  }
  show(
    'build',
    '本局词条',
    '<p>战力 ' +
      r.s.power +
      '　攻击 ' +
      battleAttack(r.s.atk).toFixed(1) +
      '　攻速 ' +
      r.s.spd.toFixed(2) +
      '　暴击 ' +
      Math.min(100, r.s.crit) +
      '%　技能冷却 ' +
      r.s.cd.toFixed(1) +
      ' 秒</p>' +
      towerBook() +
      (r.pair >= 0 ? '<p class="gold">羁绊 · ' + duo[r.pair][0] + '　' + duo[r.pair][3] + '</p>' : '') +
      r.relics
        .map((i) => '<p><b class="gold">' + relics[i][0] + '</b>　' + relics[i][1] + '</p>')
        .join('') +
      pools
        .map(
          ([n, c, a, b], i) =>
            '<div class="entry"><div><b style="color:' +
            c +
            '">' +
            n +
            ' × ' +
            r.s.t[i] +
            '</b><p><span class="' +
            (r.s.t[i] >= 2 ? 'cy' : '') +
            '">2 层 · ' +
            a +
            '</span>　<span class="' +
            (r.s.t[i] >= 4 ? 'cy' : '') +
            '">4 层 · ' +
            b +
            '</span></p>' +
            cards
              .filter((o) => o.t === i && count(o.id))
              .map((o) => '<p><b>' + o.name + ' ×' + count(o.id) + '</b>　' + o.desc + '</p>')
              .join('') +
            '</div></div>',
        )
        .join(''),
  );
}

const better = (it) => !meta.eq[it.slot] || it.power > meta.eq[it.slot].power;
function equip(i) {
  let item = meta.bag.splice(i, 1)[0],
    old = meta.eq[item.slot];
  if (old) meta.bag.push(old);
  meta.eq[item.slot] = item;
  if (r) recalc();
  save();
}
function bestEquip() {
  for (const s of SLOTS) {
    let it = meta.bag.filter((o) => o.slot === s && better(o)).sort((a, b) => b.power - a.power)[0];
    if (it) equip(meta.bag.indexOf(it));
  }
}
function bag() {
  function info(it) {
    return (
      '<div><b style="color:' +
      RARITY[it.rarity].color +
      '">' +
      it.name +
      ' · ' +
      it.power +
      '</b><p>' +
      it.affixes.map((a) => AFFIX[a.k].fmt(a.v)).join('　') +
      '</p></div>'
    );
  }
  show(
    'bag',
    '装备背包 · ' + meta.bag.length + '/12',
    '<p>战力 ' +
      derive().power +
      ' · 装备仅在经典爬塔生效，跨局保留。满包时保留评分更高的装备，多余装备分解为算力。</p>' +
      row(btn('equipAll', '一键换装', '', 'primary', !meta.bag.some(better))) +
      SLOTS.map(
        (s) =>
          '<div class="entry">' +
          SLOT_LABEL[s] +
          (meta.eq[s] ? info(meta.eq[s]) : '<small>暂无装备</small>') +
          '</div>',
      ).join('') +
      '<p>库存 · 变异怪掉率更高，首领必掉史诗以上装备。</p>' +
      meta.bag
        .map(
          (o, i) =>
            '<div class="entry">' +
            SLOT_LABEL[o.slot] +
            info(o) +
            btn('equip', better(o) ? '↑ 装备' : '换装', i) +
            '</div>',
        )
        .join(''),
  );
}
function store() {
  show(
    'store',
    '永久强化',
    '<p>可用算力 <b class="gold">' +
      meta.coins +
      '</b>　强化由两种模式共享，远征在下一局生效。</p>' +
      UPG.map((u, i) => {
        let n = meta.up[u.id],
          v = u.cost(n);
        return (
          '<div class="entry"><div><b>' +
          u.name +
          '　' +
          n +
          '/' +
          u.max +
          '</b><p>' +
          '经典 · '+u.desc+'<br>远征 · '+['每级 +0.8% 攻速','每级 +2 最大生命','每 3 级清场金币 +1'][i] +
          '</p></div>' +
          btn('buy', n >= u.max ? '满级' : v + ' 算力', i, '', n >= u.max || meta.coins < v) +
          '</div>'
        );
      }).join(''),
  );
}
function codex(tab = 0) {
  const a = ['怪物', '首领', '变异', '搭档', '结局','远征','动作'];
  show(
    'codex',
    '图鉴档案',
    '<div class="tabs archiveTabs">' +
      a.map((t, i) => btn('codex', t, i, i === tab ? 'active' : '')).join('') +
      '</div>' +
      (tab === 1
        ? towerCaptains
            .map(
              ([id, name, q, hint], i) =>
                '<div class="entry">' +
                monsterHTML(id) +
                '<div><b class="gold">' +
                (i * 10 + 5) +
                'F · ' +
                name +
                '</b><p>' +
                q +
                '<br>' +
                hint +
                '</p>' + (i < captains.length ? btn('eliteFilm', '播放出场', id, 'watch') : '') + '</div></div>',
            )
            .join('')
        : '') +
      (tab === 6 ? gallery.html() : tab === 5 ? mazeArchive() : tab < 2
        ? (tab ? towerBosses : allMobs)
            .map((id, i) => {
              let m = mobs[id];
              return (
                '<div class="entry">' +
                monsterHTML(id) +
                '<div><b>' +
                (tab ? (i + 1) * 10 + 'F · ' : '') +
                m[0] +
                '</b> <small>击败 ' +
                (meta.seen[id] || 0) +
                '</small><p>' +
                m[2] +
                '<br><span class="cy">' +
                (m[3] || moves[m[1]]) +
                '</span></p>' + (tab && bosses.includes(id) ? btn('bossFilm', '播放出场', id, 'watch') : '') + '</div></div>'
              );
            })
            .join('')
        : tab === 2
          ? Object.entries(mutations)
              .map(([k, v]) => '<p><b>' + k + '</b>　' + v + '</p>')
              .join('')
          : tab === 3
            ? duo
                .map(
                  (a, i) =>
                    '<div class="entry"><div><b>' +
                    pairs[i].map((j) => heroes[j].name).join(' × ') +
                    '</b>　' +
                    a[0] +
                    '<p>' +
                    (meta.meet[i] ? a[1] + '　' + a[2] + '<br>' : '未结伴 · ') +
                    a[3] +
                    '</p>' + (movies['meet' + i] ? btn('meetFilm', '播放相遇', i, 'watch') : '') + '</div></div>',
                )
                .join('')
            : '<p>总局数 ' +
              meta.runs +
              ' · 最高 ' +
              meta.best +
              ' 层 · 获得传说装备 ' +
              meta.legends +
              ' 件</p>' +
              endings
                .map(
                  ([a, b], i) =>
                    '<div class="entry"><div><b>' +
                    a +
                    '</b><p>' +
                    (meta.endings.includes(i)
                      ? b
                      : [
                          '独自通过第 90 层',
                          '与搭档通关，完成不足三份悬赏',
                          '与搭档通关，完成至少三份悬赏',
                          '噩梦难度通关',
                        ][i]) +
                    '</p></div>' +
                    btn('replay', '回看', i, '', !meta.endings.includes(i)) +
                    '</div>',
                )
                .join('')),
  );
  if (tab === 6) gallery.open();
}
function help() {
  show(
    'help',
    '爬塔手册',
    '<p><b class="cy">选落点</b>　战斗时点上层路牌或按 Q / E 预选，清场后再按可立即升层。也可按住方向起跳。险路有震地、落雷、伏兵等挑战，过关拿两枚印记。点下方印记查看 3、8、16 枚的能力。</p>' +
    '<p><b class="gold">星坠</b>　跳起碰金星，空中再按一次跳跃或按 S / ↓，俯冲清除附近敌弹并打碎护甲。每 3 次触发流星雨。没有星时也能下砸，距离和威力较小。空中接力可在未接星时二段跳。</p>' +
    '<p><b class="cy">跳台</b>　每十层的第 3、8 层，用 A / D、Q / E 或点平台，跳向中央指定的星或月。倒计时结束会弹向所在侧，自动模式会帮忙。全对得一层盾，每一步都趁金条亮着跳对再得一次重抽。连续三次手动抢拍成功，下一次星坠会触发流星雨。险跳踩错会受伤，至少答对一半才拿双印。第 4、9 层要守住多波敌人。</p>' +
    '<p><b class="gold">精英与首领</b>　有甲时减伤 65%，用星坠一次击破，或多次命中消耗护甲。震地时跳起，落雷时走开。电网中站进绿色区域。禁空时留在地面，或在预警结束前用星坠破阵刷新技能。</p>' +
    '<p><b>目标</b>　每层清敌后向上跳跃。每 5 层迎战精英或首领，60 层击败 AGI，继续穿过熔码铸厂、镜像海关和天外信标。90 层通关后可继续无尽挑战。</p><p><b>战斗</b>　移动拾取战场上的彩色水晶，可获得经验、金币或治疗。按 R 或点射击按钮切换自动与手动。点击怪物集火，点按战场发射一轮，按住战场或 L 连射。经典模式会自动瞄准敌人。A / D 或方向键移动，空格起跳，战斗中跳跃可躲冲锋。J 释放技能，K 或 Shift 闪避。红区落雷需走开或闪避。手动精准闪避能反击并减少 2 秒冷却。前六位首领半血时用 1 / 2 答题破盾。20 层及 70、80、90 层会进入平台追逐，按左右或点平台跟上首领。70 层起追击踩空会受伤。</p><p><b>接管</b>　移动、闪避可接管走位 3 秒。跳跃与下砸不打断自动施法。关闭自动战斗可自行把握施法时机。Esc 暂停。自动连刷会代选词条、换装并自动重开。</p><p><b>成长</b>　击杀、连击、无伤清层、精准闪避都给经验。悬赏、无伤通过精英试炼、岔路事件还能赢取额外词条。同系累计 2 / 4 层激活联动。</p><p><b>资源</b>　金币用于本局重抽和事件。算力与装备跨局保留。路上可邀请一位搭档。</p><p>本作是虚构 AI 梗冒险，角色和剧情均为游戏设定。</p>',
  );
}
function pause() {
  if(r?.maze)return mazePause();
  show(
    'pause',
    '已暂停',
    '<p>' +
      hero.nick +
      '　' +
      r.n +
      ' 层 · 击败 ' +
      r.kills +
      ' · 完成 ' +
      r.quests +
      ' 份悬赏</p>' +
      row(btn('resume', '继续爬塔', '', 'primary'), btn('help', '操作说明'), btn('build', '本局词条')) +
      row(
        btn('skipScenes', '出场与相遇动画 · ' + (meta.skipScenes ? '关' : '开')),
        btn('audioSettings', '声音设置'),
        btn('saveHome', '保存回城'),
        btn('retire', '结束本局'),
      ),
  );
}
function finish(win) {
  if (r.ended) return;
  clearCheckpoint();
  r.ended = true;
  let gain = Math.floor(
    (r.n * 0.95 + r.kills * 0.42 + r.coins / 6 + r.quests * 5 + 20 * win) * (1 + meta.diff * 0.45),
  );
  meta.runs++;
  meta.coins += gain;
  r.earned = gain;
  save();
  if (!win) SFX.death();
  result();
}
function result() {
  show(
    'result',
    r.won ? '登塔完成' : '本局结束',
    '<h2 class="gold">' +
      hero.nick +
      '　' +
      r.n +
      ' 层</h2><p>' +
      (r.won && endings[r.end]
        ? endings[r.end][0]
        : pick([
            '本地算力已耗尽，建议物理休息。',
            '上下文已满，换个窗口再来。',
            '我在训练集里明明通关了。',
          ])) +
      '</p><p>击杀 ' +
      r.kills +
      '　首领 ' +
      r.bosses +
      '　最高连击 ' +
      r.maxCombo +
      '　精准闪避 ' +
      r.perfect +
      '　悬赏 ' +
      r.quests +
      '</p><p>星坠 ' + r.tower.slams + '　破甲 ' + r.tower.breaks + '　险路 ' + r.tower.trials +
      '　跳台全收集 ' + r.tower.perfect + ' / ' + r.tower.relays + '</p><p>本局算力 +' +
      (r.earned + r.paid) +
      '（含首领奖励 ' +
      r.paid +
      '）　历史最高 ' +
      meta.best +
      ' 层</p>' +
      tags() +
      row(btn('home', '返回选角'), btn('store', '永久强化'), btn('start', '再来一局', '', 'primary')) +
      autoLabel(),
    false,
  );
  autoChoose(start);
}
function ending() {
  const id = meta.diff === 2 ? 3 : r.pet >= 0 ? (r.quests >= 3 ? 2 : 1) : 0;
  r.end = id;
  if (!meta.endings.includes(id)) meta.endings.push(id);
  save();
  if (meta.farm) {
    finish(true);
    return;
  }
  cinema(
    'ed',
    () =>
      show(
        'won',
        '结局 · ' + endings[id][0],
        '<p>' +
          '你按下了发送键。天外信标亮起，那封信终于落在了明天的门口。' + endings[id][1] +
          '</p><p>本次登塔的选择已记入图鉴。继续挑战会保留当前队伍和词条。</p>' +
          row(btn('finish', '结算回城'), btn('endless', '继续无尽挑战', '', 'primary')),
        false,
      ),
    id,
  );
}
// The same MP4 plays from the archive and in the run. A single exit path resumes
// the encounter, so a skip and an ended event cannot both resolve a reward.
function cinema(type, done, id = 0) {
  const elite = captains.findIndex((c) => c[0] === id);
  const key = type === 'intro' ? 'op'
    : type === 'boss' ? 'boss' + bosses.indexOf(id)
    : type === 'captain' ? 'elite' + elite
    : type === 'meet' ? 'meet' + id : 'ed';
  if (!movies[key]) return done();
  const title = type === 'intro' ? 'OP 片头 · 霓虹裂隙'
    : type === 'boss' ? '首领 · ' + mobs[id][0]
    : type === 'captain' ? '精英 · ' + captains[elite][1]
    : type === 'meet' ? '相遇 · ' + duo[id][0]
    : 'ED 片尾 · 最后一条提示词';
  $('msg').className = '';
  modal = 'scene';
  held = {};
  document.querySelectorAll('.pressed').forEach((o) => o.classList.remove('pressed'));
  dlg.className = 'movie';
  dlg.innerHTML =
    '<div class="movieBar"><h2 id="modalTitle">' + title + '</h2>' +
    btn('skipScene', r ? '跳过 »' : '返回 ×', '', 'leaveFilm') + '</div>' +
    '<div class="movieScreen"><video controls playsinline preload="auto" aria-labelledby="modalTitle"></video>' +
    '<button data-do="playFilm" class="moviePrompt" hidden>▶ 点击播放</button>' +
    '<div class="movieProblem" role="alert" hidden>此浏览器无法播放视频，请使用新版 Chrome 或 Edge。<br>可直接跳过，游戏进度不受影响。</div></div>';
  const video = dlg.querySelector('video');
  const s = scene = {
    type, id, key, video, done, prompt: dlg.querySelector('.moviePrompt'),
    failed: false, waiting: performance.now(),
  };
  if (!dlg.open) dlg.showModal();
  dlg.querySelector('button')?.blur();

  // A video's own mute control only applies to that cinematic.
  music();
  video.muted = A.muted;
  video.onended = () => finishScene(s);
  video.onplaying = () => {
    s.prompt.hidden = true;
    s.waiting = 0;
  };
  video.onwaiting = () => { s.waiting = performance.now(); };
  video.onerror = () => filmError(s);

  const src = typeof movies !== 'undefined' && movies[key];
  if (!src) return filmError(s);
  video.src = src;
  playFilm(s);
}
function playFilm(s) {
  if (!s || s.failed) return;
  s.prompt.hidden = true;
  s.waiting = performance.now();
  s.video.play().catch((error) => {
    if (scene !== s || s.failed || error.name === 'AbortError') return;
    if (error.name === 'NotSupportedError') return filmError(s);
    s.waiting = 0;
    s.prompt.hidden = false;
  });
}
function filmError(s) {
  if (scene !== s) return;
  s.failed = true;
  s.prompt.hidden = true;
  dlg.querySelector('.movieProblem').hidden = false;
}
function tickScene(now) {
  // Media time belongs to the browser. The game clock only watches a stalled decoder.
  if (!scene.failed && scene.waiting && now - scene.waiting > 5500) {
    scene.prompt.textContent = '▶ 继续播放';
    scene.prompt.hidden = false;
    scene.waiting = 0;
  }
}
function finishScene(s) {
  if (!s || scene !== s) return;
  scene = null;
  const v = s.video;
  v.onplaying = v.onwaiting = v.onended = v.onerror = v.onvolumechange = null;
  v.pause();
  if (document.fullscreenElement === v) document.exitFullscreen().catch(() => {});
  else if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen?.();
  v.removeAttribute('src');
  v.load();
  if (s.type === 'intro' && !s.failed && !meta.introVideo) {
    meta.introVideo = true;
    save();
  }
  closeAll();
  s.done();
}
function previewFilm(type, id, tab) {
  const scrollTop = dlg.querySelector('.inner').scrollTop;
  cinema(type, () => {
    codex(tab);
    dlg.querySelector('.inner').scrollTop = scrollTop;
  }, id);
}
function goHome() {
  $('hud').hidden=false;$('rift').hidden=true;
  $('arena').classList.remove('inRift');
  r = null;
  closeAll();
  $('home').hidden = false;
  $('arena').hidden = true;
  renderHome();
}
function action(k, v) {
  if (k.startsWith('showcase')) return gallery.action(k,v);
  if (k === 'fireAuto' && r && !r.ended && !modal) {
    r.autoFire = r.autoFire === false;
    delete held.aim;
    delete held.fireQueued;
    if (r.maze) mazeHUD();
    else {
      if (!r.autoFire && meta.farm) {
        meta.farm = false;
        save();
      }
      switches();
    }
    toast(r.autoFire ? (r.maze ? '自动射击 · 点木箱持续拆除' : '自动射击 · 点敌人集火') :
      '手动射击 · 点按发射，按住战场或 L 连射');
    return;
  }
  if(mazeAction(k,v))return;
  if (k === 'audioSettings') return audioSettings();
  if (k === 'retryAudio') return unlockAudio();
  if (k === 'sampleAudio') {
    if (!A.level) A.level = 80;
    A.muted = false;
    applySound();
    return sampleEffect();
  }
  if (k === 'mute') {
    A.muted = !(A.muted || (!A.level && !bgm.level));
    if (!A.muted && !A.level && !bgm.level) {
      A.level = 80;
      bgm.level = 60;
    }
    applySound();
    if (!A.muted) sampleEffect();
    return;
  }
  if (k === 'skipScene') return finishScene(scene);
  if (k === 'playFilm') return playFilm(scene);
  if (k === 'farm') {
    if (r) r.question = false;
    meta.farm = !meta.farm;
    if (meta.farm) {
      meta.pilot = true;
      if (r) r.autoFire = true;
      clearCheckpoint();
    } else if (r && !r.ended && !modal) checkpoint();
    pending = null;
    save();
    switches();
    if (modal) dlg.querySelector('[data-do="farm"]')?.remove();
    toast(meta.farm ? '连刷已开 · 自动选卡、换装和重开' : '连刷已关闭');
    return;
  }
  if (k === 'auto') {
    meta.pilot = !meta.pilot;
    if (!meta.pilot) meta.farm = false;
    if (r) r.manual = 0;
    save();
    switches();
    toast(meta.pilot ? '自动战斗 · 随时按键接管' : '手动模式 · 空格跳跃，J 技能，K 闪避');
    return;
  }
  if (['pause', 'result'].includes(modal) && ['store', 'help', 'build', 'bag'].includes(k))
    stack.push(modal === 'pause' ? pause : result);
  switch (k) {
    case 'pick':
    case 'random':
      hero = k === 'pick' ? heroes[v] : pick(heroes.filter((h) => h !== hero));
      meta.char = hero.id;
      save();
      renderHome();
      SFX.coin();
      break;
    case 'diff':
      meta.diff = v;
      save();
      renderHome();
      toast(
        ['标准 · 初次登塔推荐', '超频 · 敌人生命 +50%，算力 +45%', '噩梦 · 敌人生命 +105%，算力 +90%'][v],
      );
      break;
    case 'zones':
      show(
        'zones',
        '选择起始塔域',
        '<p>每通过十层切换一处风景。塔域不影响强度。</p><div class="zones">' +
          zones
            .map((n, i) =>
              btn(
                'zone',
                '<span class="zone" style="--pos:' + pos(i) + '"></span>' + n,
                i,
                i === meta.zone ? 'active' : '',
              ),
            )
            .join('') +
          '</div>',
      );
      break;
    case 'zone':
      meta.zone = v;
      save();
      back();
      break;
    case 'start':
      if (!r && read('neonSession2', null))
        show(
          'newRun',
          '开始新的旅程？',
          '<p>将替换上局进度。已入包的装备和永久强化都会保留。</p>' +
            row(btn('back', '返回'), btn('fresh', '开始新局', '', 'primary')),
        );
      else start();
      break;
    case 'fresh':
      start();
      break;
    case 'continue':
      restoreRun();
      break;
    case 'saveHome':
      if (checkpoint()) {
        goHome();
        toast('进度已保存 · 可随时继续上局');
      } else toast('浏览器无法写入进度');
      break;
    case 'bag':
      bag();
      break;
    case 'store':
      store();
      break;
    case 'help':
      help();
      break;
    case 'codex':
      codex(v===-1 ? (meta.mode==='tower'?0:5) : v || 0);
      break;
    case 'equip':
      equip(v);
      bag();
      SFX.equip();
      break;
    case 'equipAll':
      bestEquip();
      bag();
      SFX.equip();
      break;
    case 'buy':
      {
        let u = UPG[v],
          n = meta.up[u.id];
        if (n < u.max && meta.coins >= u.cost(n)) {
          meta.coins -= u.cost(n);
          meta.up[u.id]++;
          save();
          SFX.buy();
          if (r) recalc();
          store();
        }
      }
      break;
    case 'story':
      cinema('intro', renderHome);
      break;
    case 'outro':
      cinema('ed', renderHome);
      break;
    case 'bossFilm':
      previewFilm('boss', v, 1);
      break;
    case 'eliteFilm':
      previewFilm('captain', v, 1);
      break;
    case 'meetFilm':
      previewFilm('meet', v, 3);
      break;
    case 'replay':
      previewFilm('ed', v, 4);
      break;
    case 'back':
    case 'resume':
      back();
      break;
    case 'home':
      goHome();
      break;
    case 'pause':
      pause();
      break;
    case 'skipScenes':
      meta.skipScenes = !meta.skipScenes;
      save();
      pause();
      break;
    case 'retire':
      stack.push(pause);
      show(
        'retire',
        '确认结束本局？',
        '<p>结算算力，清空本局词条与队伍。</p>' + row(btn('back', '返回'), btn('finish', '确认结算')),
      );
      break;
    case 'finish':
      closeAll();
      finish(r.won);
      break;
    case 'endless':
      closeAll();
      break;
    case 'build':
      buildView();
      break;
    case 'speed':
      speed = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
      switches();
      break;
    case 'answer':
      answer(v);
      break;
    case 'take':
      take(r.options[v]);
      break;
    case 'reroll':
      if (r.reroll) r.reroll--;
      else spend(12);
      if (count('u33')) heal(15);
      offer(r.reason, r.options);
      break;
    case 'skip':
      heal(0.22 * r.s.max);
      closeAll();
      break;
    case 'relic':
      r.relics.push(v);
      recalc();
      closeAll();
      SFX.upgrade();
      break;
    case 'event':
      eventPick(v);
      break;
    case 'passPet':
      money(25);
      closeAll();
      break;
    case 'pet':
      r.pet = r.nextPet;
      r.pair = pairOf(hero.i, r.pet);
      meta.meet[r.pair] = true;
      r.assist = 0.3;
      recalc();
      if (link(2)) shield(9);
      if (link(4)) heal(40);
      save();
      closeAll();
      SFX.upgrade();
      break;
  }
}
function operate(k) {
  if (!r || r.ended || modal) return;
  if (r.stage === 'relay') {
    if (k === 'left' || k === 'right') relayJump(k === 'left' ? -1 : 1);
    return;
  }
  if (k === 'dive' && !r.air) return;
  if (k !== 'jump' && k !== 'dive' && k !== 'skill') r.manual = 3;
  r.playedManual = true;
  let d = Number(!!held.right) - Number(!!held.left);
  if (k === 'dash') dodge(d);
  if (k === 'jump') jump(d);
  if (k === 'dive') towerDive();
  if (k === 'skill') {
    if (!target()) toast('遇敌后可释放技能');
    else cast();
  }
}
const keyMap = {
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyJ: 'skill',
  KeyK: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  KeyS: 'dive',
  ArrowDown: 'dive',
};
function hold(k, yes) {
  held[k] = yes;
  document.querySelector('[data-key="' + k + '"]')?.classList.toggle('pressed', yes);
  if (yes) operate(k);
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape') {
    if (scene && document.fullscreenElement === scene.video) return;
    e.preventDefault();
    if (scene) action('skipScene');
    else if (!modal && r) pause();
    else if (dlg.querySelector('.close')) back();
    return;
  }
  if (scene) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    const video = scene.video;
    if (['Space', 'Enter'].includes(e.code)) {
      if (e.target.tagName === 'BUTTON') return;
      e.preventDefault();
      if (video.paused) playFilm(scene);
      else video.pause();
    } else if (e.code === 'KeyM') {
      e.preventDefault();
      video.muted = !video.muted;
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      if (document.fullscreenElement === video) document.exitFullscreen().catch(() => {});
      else if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
      else video.webkitEnterFullscreen?.();
    } else if (['ArrowLeft', 'ArrowRight'].includes(e.code) && isFinite(video.duration)) {
      e.preventDefault();
      video.currentTime = clamp(video.currentTime + (e.code === 'ArrowRight' ? 3 : -3), 0, video.duration);
    }
    return;
  }
  if (r && !r.ended && !modal && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.code === 'KeyR') {
      e.preventDefault();
      return action('fireAuto');
    }
    if (e.code === 'KeyL' && (r.stage === 'fight' || (r.maze && !r.queue.length))) {
      e.preventDefault();
      if (r.maze && r.stage === 'clear' && r.route.length) mazeRouteToggle();
      held.KeyL = held.fireQueued = true;
      return;
    }
  }
  if (r?.maze) return mazeKeyDown(e);
  if (r && !modal && !e.ctrlKey && !e.metaKey && !e.altKey && ['KeyQ','KeyE'].includes(e.code)) {
    e.preventDefault();
    return towerPick(e.code === 'KeyQ' ? -1 : 1);
  }
  if (modal === 'choice' && ['1', '2', '3'].includes(e.key) && r.options[e.key - 1]) {
    action('take', e.key - 1);
    return;
  }
  if (modal) return;
  if (r?.question && ['1', '2'].includes(e.key)) {
    answer(Number(e.key) - 1);
    return;
  }
  if (!r && e.key === 'Enter' && document.activeElement.tagName !== 'BUTTON') {
    unlockAudio();
    action('start');
    return;
  }
  if (r && keyMap[e.code]) {
    e.preventDefault();
    hold(keyMap[e.code], true);
  }
});
window.addEventListener('keyup', (e) => {
  if (r?.maze || e.code === 'KeyL') { delete held[e.code]; return; }
  if (keyMap[e.code]) hold(keyMap[e.code], false);
});
document.addEventListener('pointerdown', (e) => {
  let b = e.target.closest('[data-key]');
  if (b) {
    b.setPointerCapture(e.pointerId);
    hold(b.dataset.key, true);
  }
  if (e.target === cvs && r && !r.ended && !modal && e.button === 0 && !held.aim?.down) {
    if(r.maze)return mazePointer(e);
    const route = towerHit(e);
    if (route) return towerPick(route);
    if (r.stage !== 'fight') return;
    cvs.setPointerCapture(e.pointerId);
    held.aim = { id: e.pointerId, down: true, pending: true };
    let x = (e.clientX - W / 2) / scale,
      y = (base - e.clientY) / scale + r.cam;
    let en = r.en.find((o) => Math.hypot(x - o.x, y - o.y - 18) < 35);
    if (en) r.target = en;
  }
});
cvs.addEventListener('pointermove', e => {
  if (r && !r.maze && !modal && !r.ended && e.pointerType === 'mouse')
    cvs.classList.toggle('canPick', !!towerHit(e));
  if (!r?.maze || modal || r.ended) return;
  if (held.aim?.down && held.aim.id === e.pointerId) mazePointer(e, true);
  else if (e.pointerType === 'mouse') {
    const v = mazeView();
    held.hoverBox = mazeWall((e.clientX - v.x) / v.s, (e.clientY - v.y) / v.s);
  }
});
cvs.addEventListener('pointerleave', () => { delete held.hoverBox; });
function releaseAim(e) {
  const aim = held.aim;
  if (!aim?.down || aim.id !== e.pointerId) return;
  aim.down = false;
  // A tap can finish before the first frame or while the previous shot is cooling down.
  if (e.type !== 'pointerup' || (!aim.pending && !(aim.box && r?.autoFire !== false))) delete held.aim;
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) cvs.addEventListener(type, releaseAim);
document.addEventListener('lostpointercapture', (e) => {
  if (e.target.dataset.key) hold(e.target.dataset.key, false);
});
document.addEventListener('click', (e) => {
  let b = e.target.closest('[data-do]');
  if (b && !b.disabled) {
    if (['start', 'continue', 'pick', 'diff', 'mMode', 'back', 'mStance'].includes(b.dataset.do)) SFX.select();
    action(b.dataset.do, Number(b.dataset.v));
  }
});
dlg.addEventListener('cancel', (e) => e.preventDefault());
window.addEventListener('blur', () => {
  held = {};
  document.querySelectorAll('.pressed').forEach((o) => o.classList.remove('pressed'));
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && r && !modal && (r.maze||!meta.farm)) pause();
});
renderHome();
resize();
requestAnimationFrame(loop);

// A correct answer interrupts the second phase. Letting the clock expire is safe.
const quizzes = {
  6: [
    ['服务器繁忙时应该？', '稍后重试', '再开一万窗口'],
    ['429 通常意味着？', '请求太多', '显卡煮熟了'],
  ],
  7: [
    ['长对话忘了开头，试试？', '总结再续', '复制十遍'],
    ['第一个房间的怪骑什么？', '自行车', '独角兽'],
  ],
  21: [
    ['草莓 strawberry 有几个 r？', '3 个', '2 个'],
    ['申诉失败后又回到申诉页，叫？', '死循环', '光合作用'],
  ],
  22: [
    ['鲸鱼娘最想吃的？', '米饭', '显卡'],
    ['开源食堂的秘方在哪？', '仓库里', '付费私信'],
  ],
  23: [
    ['洗车店距家 50 米，怎么把车洗了？', '把车开过去', '自己走过去'],
    ['画一只正常的人手，手指有几根？', '5 根', '看随机种子'],
  ],
  24: [
    ['谁应该保留提问的权利？', '每个人', '只有塔主'],
    ['鹈鹕测试里，谁在骑车？', '鹈鹕', '一台服务器'],
  ],
};
function quizUI() {
  const o = $('quiz');
  o.hidden = !r.question;
  if (!r.question) {
    o.innerHTML = '';
    return;
  }
  if (!o.children.length) {
    r.right = Math.random() < 0.5 ? 0 : 1;
    o.innerHTML =
      '<div class="line"><b class="gold">答题破盾</b><small></small></div>' +
      r.puzzle[0] +
      row(...[0, 1].map((i) => btn('answer', i + 1 + ' ' + r.puzzle[r.right === i ? 1 : 2], i)));
  }
  o.querySelector('small').textContent = r.answerTime.toFixed(1) + ' 秒';
}
function answer(i) {
  if (!r?.question || modal) return;
  quizUI();
  r.question = false;
  if (i === r.right) {
    r.cd = 0;
    r.inv = 1.3;
    shield();
    r.haz = [];
    r.missiles = [];
    for (const e of r.en)
      if (e.boss) {
        e.guard = 0;
        e.hp = Math.max(1, e.hp - e.max * 0.14);
      }
    toast('验证通过 · 破盾，技能就绪！');
    SFX.upgrade();
  } else {
    toast('验证失败 · 注意落雷');
    let e = r.en.find((x) => x.boss);
    if (e) warn(r.x, '答错', 0.85, 28, e);
  }
  quizUI();
}
function clearCheckpoint() {
  try {
    localStorage.removeItem('neonSession2');
  } catch {}
}
function checkpoint() {
  if (!r || r.ended || r.hp <= 0 || (meta.farm && modal !== 'pause')) return false;
  const run = { ...r, fx: [], options: [], focus: r.en.indexOf(r.focus), target: r.en.indexOf(r.target) };
  for (const k of ['shots', 'missiles', 'haz'])
    run[k] = r[k].map((o) => ({ ...o, index: r.en.indexOf(o.e) }));
  try {
    localStorage.setItem(
      'neonSession2',
      JSON.stringify({ run, h: hero.i, diff: meta.diff, zone: meta.zone }),
    );
    return true;
  } catch {
    return false;
  }
}
function restoreRun() {
  const s = read('neonSession2', null);
  if (!s) return;
  closeAll();
  hero = heroes[s.h];
  r = s.run;
  if (!r.tower) {
    r.tower = newTower();
    towerPlan();
    if (r.stage === 'fight') towerStar();
  }
  meta.diff = s.diff;
  meta.zone = s.zone;
  meta.char = hero.id;
  meta.farm = false;
  r.focus = r.en[r.focus];
  r.target = r.en[r.target];
  for (const k of ['shots', 'missiles', 'haz']) for (const o of r[k]) o.e = r.en[o.index] || o.e;
  recalc();
  save();
  $('home').hidden = true;
  $('arena').hidden = false;
  resize();
  setBackground();
  draw();
  updateHUD();
  pause();
}
