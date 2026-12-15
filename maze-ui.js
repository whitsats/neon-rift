// Fit the arena between two control strips. The map rail only uses space beside the board.
const mazeStances = ['游击', '强攻', '稳守'];
const mazeTactics = [
  '中距离绕行，攻防均衡',
  '主动贴近，伤害 +22%，受伤 +20%',
  '拉开距离，伤害 −15%，受伤 −18%',
];
let stick = { x: 0, y: 0 },
  lastFlow = '';
const mazeClock = () => Math.floor(r.time / 60) + ':' + String(Math.floor(r.time % 60)).padStart(2, '0');
function mazeView() {
  const thin = W <= 780,
    flat = H <= 520 && W > H;
  const top = flat ? 54 : thin ? 124 : 98,
    bottom = flat ? 88 : thin ? 202 : 126;
  const rail = W >= 1120 && H >= 660 ? Math.min(246, W * 0.18) : 0;
  const s = Math.max(0.2, Math.min((W - rail - 8) / 692, (H - top - bottom) / 452));
  return { x: (W - rail) / 2 - 320 * s, y: top + (H - top - bottom) / 2 - 200 * s, s };
}
function mazeGrid(mini) {
  const max = Math.max(...r.rooms.map((a) => a.depth));
  const nodes = r.rooms;
  return (
    '<div class="mGrid ' +
    (mini ? 'miniMap' : '') +
    '" style="--rows:' +
    (max + 1) +
    '">' +
    nodes
      .map((o) => {
        const planned = r.route.indexOf(o.id);
        const [name, mark, c] = mazeRoomInfo(o),
          here = o === r.room;
        const can = mazeReach(o) && !mazeLock(o) && r.stage === 'clear' && !r.queue.length && !here;
        const right = mazeAt(o.col + 1, o.depth),
          below = mazeAt(o.col, o.depth - 1);
        const link = (a) => !!a;
        return (
          '<div class="mapSlot ' +
          (planned >= 0 ? 'planned ' : '') +
          (link(right) ? 'east ' : '') +
          (link(below) ? 'below' : '') +
          '" style="grid-column:' +
          (o.col + 3) +
          ';grid-row:' +
          (max + 1 - o.depth) +
          ';--ac:' +
          c +
          '">' +
          (!o.seen && !o.visited
            ? '<div class="mFog">' + (planned >= 0 ? planned + 1 : '·') + '</div>'
            : '<button data-do="mGo" data-v="' +
              o.id +
              '" aria-label="' +
              name +
              '" title="' +
              name +
              '　' +
              mazeLock(o) +
              '" class="' +
              (here ? 'here ' : o.visited ? 'seen ' : '') +
              '" ' +
              (can ? '' : 'disabled') +
              '>' +
              (here ? '●' : o.clear && o.op != null && !o.won ? '×' : o.clear && !(o.kind === 'ring' && !o.used) && !['shop', 'boss', 'heal', 'event'].includes(o.kind) ? '✓' : mark) +
              (mini ? '' : ' ' + name) +
              '</button>') +
          '</div>'
        );
      })
      .join('') +
    '</div>'
  );
}
function mazeRouteButton() {
  if (r.route.length) return btn('mRoute', '停止赶路 · 余 ' + r.route.length + ' 战', 0, 'mRoute active');
  if (!mazeCanPlan()) return '';
  return btn(
    'mRoute',
    '赶路至' + (r.seal ? '首领' : '精英') + ' · ' + mazePlan().length + ' 战',
    0,
    'mRoute',
  );
}
function mazeMap() {
  const supplies = r.stage === 'clear' && !r.queue.length && !r.choices && !r.route.length ? mazePlan(true) : [];
  show(
    'mMap',
    '第 ' + r.sector + ' 区 · ' + mazeZones[r.sector - 1],
    '<div class="line"><b class="cy">' +
      (r.stage === 'fight'
        ? '战斗中 · 仅可查看'
        : r.seal
          ? '通行印已取得 · 寻找首领'
          : '先击败精英，取得通行印') +
      '</b><small>已探索 ' +
      r.rooms.filter((a) => a.visited).length +
      ' / ' +
      r.rooms.length +
      '</small></div>' +
      mazeGrid(false) +
      '<div class="mapRoutes">' + mazeRouteButton() +
      (supplies.length ? btn('mSupply', '找补给 H · ' + mazeKinds[r.rooms[supplies.at(-1)].kind][0] +
        ' · ' + (supplies.length-1) + ' 战', 0, 'mRoute') : '') + '</div>' +
      mazeMissionBoard() + mazePatchSummary() +
      '<p>● 当前位置　✓ 已清场　× 目标失败　点亮框前往。<br><b class="gold">★ 擂台</b>　三连胜可收编首领。宝库消耗密钥，密室消耗脉冲。<br>G 走最短战斗路线，同样距离优先拆防。H 找新补给点。生命不超过 35% 时不自动开战。</p>',
  );
}
function mazeRefresh() {
  lastFlow = '';
  mazeCrewButton();
  const book = $('mBookButton');
  book.classList.toggle('ready', mazeForgeReady() || !!r.forge.crates);
  book.title = '芯片 I　核心改造 V　暂存芯片箱 ' + r.forge.crates;
  book.querySelector('span').textContent = mazeForgeReady() ? '改造 ↑' :
    r.forge.crates ? '开箱 ' + r.forge.crates : '芯片';
  mazeDoors();
  const o = r.room;
  const goal = r.stage === 'fight' && r.mission && !r.mission.done
    ? '目标 · 解除' + mazeMissions[o.op][5]
    : o.ring?.live
    ? ['躲开烟花，清掉助阵怪', '离开连线，集火一只', '避开通电的地板'][o.ring.wins]
    : o.kind === 'ring' && !o.used ? '三连胜可收编首领'
    : o.kind === 'boss' && o.clear ? (r.sector === mazeZones.length ? '结束本轮' : '前往下一区域')
    : r.seal ? '通行印 ✓　挑战首领' : '击败精英，获取通行印';
  $('mMode').innerHTML = mazeStances
    .map((n, i) => btn('mStance', n, i, r.stance === i ? 'active' : ''))
    .join('');
  $('mMode')
    .querySelectorAll('button')
    .forEach((b, i) => (b.title = mazeTactics[i]));
  $('mBriefLine').innerHTML =
    '<span>' +
    goal +
    '</span><span class="cy">芯片 ' +
    r.items.length +
    '/' +
    r.slots +
    '　联动 ' +
    mazeSynergies.filter(mazeActive).length +
    '</span>';
  $('mRail').innerHTML =
    '<div class="line"><b>区域地图</b><small class="cy">' +
    r.rooms.filter((a) => a.visited).length +
    ' / ' +
    r.rooms.length +
    '</small></div>' +
    mazeGrid(true) +
    '<b class="mGoal">' +
    goal +
    '</b>' +
    mazeRouteButton() +
    '<div class="mInfo"><b class="gold">' +
    mazeStances[r.stance] +
    '</b>　' +
    mazeTactics[r.stance] +
    '</div>' +
    '<div class="line"><b>芯片 ' +
    r.items.length +
    '/' +
    r.slots +
    '</b><span class="cy">联动 ' +
    mazeSynergies.filter(mazeActive).length +
    '</span></div>' +
    '<div class="mIcons">' +
    (r.items
      .slice(-10)
      .map(
        (id) =>
          '<span title="' +
          mazeItems[id].name +
          '" style="color:' +
          mazeItems[id].c +
          '">' +
          mazeItems[id].icon +
          '</span>',
      )
      .join('') || '暂无芯片') +
    '</div>';
  mazeHUD();
}
function mazeHUD() {
  const k = r.room.kind,
    boss = r.en.find((e) => e.boss || e.elite);
  const t = r.stage === 'fight',
    auto = r.manual > 0 && r.auto ? '接管 ' + r.manual.toFixed(1) : r.auto ? '自动走位' : '手动走位';
  const ring = r.room.ring?.live ? r.room.ring : null;
  $('mHero').innerHTML =
    '<div class="mini" style="' + heroFace(hero.i) + '"></div><div><div class="line"><b>' +
    hudHeroName() +
    ' Lv.' +
    r.level +
    '</b><span class="cy">盾 ' +
    r.shield +
    (r.barrier > 0 || r.gun.repairShield ? '<b class="gold"> +' +
      (Number(r.barrier > 0) + Number(!!r.gun.repairShield)) + '</b>' : '') +
    '</span></div>' +
    '<div class="mHp">' +
    (ring ? bar(ring.lives, 4, '#f6738e') : bar(r.hp, r.max, '#ff668e')) +
    '<b>' +
    (ring ? '擂台　' + '♥ '.repeat(ring.lives) + '♡ '.repeat(4 - ring.lives) : Math.max(0, Math.ceil(r.hp)) + ' / ' + r.max) +
    '</b></div>' +
    '<div class="line"><span class="gold">金币 ' +
    r.coins +
    '</span><span class="cy">密钥 ' +
    r.keys +
    '</span><span>经验 ' +
    r.xp +
    '/' +
    r.need +
    '</span></div></div>';
  $('mRegion').innerHTML =
    '<b><i>' +
    String(r.sector).padStart(2, '0') +
    '</i> / ' + mazeZones.length + '　' +
    mazeZones[r.sector - 1] +
    (r.cycle ? ' · ' + (r.cycle + 1) + '周目' : '') +
    '</b>' +
    '<div>' +
    difficulty[r.diff] +
    ' · ' +
    mazeActs[mazeAct()][0] +
    '　' +
    (ring ? '擂台 ' + (ring.wins + 1) + '/3' : mazeRoomInfo(r.room)[0]) +
    (r.waves > 1 && t ? ' ' + (r.wave + 1) + '/' + r.waves : '') +
    (r.risk ? '　<span class="pink">易伤 ×' + r.risk + '</span>' : '') +
    '　' +
    mazeClock() +
    '</div>';
  $('mSpeed').textContent = speed + '×';
  const set = (key, label, on) => {
    const el = $(key);
    if (el.dataset.text !== label) {
      el.dataset.text = label;
      el.innerHTML = label;
    }
    el.classList.toggle('on', !!on);
  };
  set('mAutobtn', auto + '<kbd>C</kbd>', r.auto);
  set('mFirebtn', (r.autoFire === false ? '手动射击' : '自动射击') + '<kbd>R</kbd>', r.autoFire !== false);
  $('mFirebtn').setAttribute('aria-pressed', r.autoFire !== false);
  set('mCastbtn', r.autoCast ? '自动技能' : '手动技能', r.autoCast);
  const crew = r.crew;
  const pct = Math.floor(crew.charge);
  set('mCombo', (crew.team.length ? (pct === 100 ? '合击' : pct + '%') : '小队') + '<kbd>' +
    (t && crew.team.length ? 'F' : 'B') + '</kbd>', !!crew.team.length && pct === 100);
  $('mCombo').style.setProperty('--charge', (crew.team.length ? pct : 0) + '%');
  set('mBomb', '脉冲 ×' + r.bombs + '<kbd>Q</kbd>', false);
  set('mDash', (r.roll ? r.roll.toFixed(1) + 's' : '闪避') + '<kbd>空格</kbd>', !r.roll);
  set('mSkill', (r.cd ? r.cd.toFixed(1) + 's' : '技能') + '<kbd>J</kbd>', !r.cd);
  let flow = '';
  if (t) {
    flow = boss
      ? '<div class="mBossBar"><div class="line"><b>' +
        boss.name +
        ' · ' +
        (r.pact ? mazePacts[r.pact - 1][0] + ' · ' : '') +
        (boss.phase === 2 ? '二阶段' : '交战中') +
        '</b><strong><span class="mNumbers">' +
        Math.ceil(boss.hp) +
        ' / ' +
        Math.ceil(boss.max) +
        '　</span>' +
        Math.ceil((100 * boss.hp) / boss.max) +
        '%</strong></div>' +
        bar(boss.hp, boss.max, boss.c) +
        '</div>'
      : '<span class="mHint">' +
        (r.nextWave
          ? '援军即将到达'
          : !r.en.length
            ? '避开剩余预警'
            : '剩余 ' + r.en.length + ' 只　·　' +
              (r.autoFire === false ? '点按射击，按住或 L 连射' :
                r.blocks.length ? '点敌人集火，点木箱拆除' : '点敌人集火，按住拖动扫射')) +
        '</span>';
  } else if (r.queue.length || r.choices) {
    flow = '<span class="mHint">清场奖励</span>';
  } else if (r.route.length) {
    flow =
      '<span class="mHint">前往' +
      mazeRoomInfo(r.rooms[r.route[0]])[0] +
      ' · ' +
      Math.ceil(r.travelTime) +
      ' 秒</span>' +
      (W >= 1120 && H >= 660 ? '<span class="cy">按 G 停止赶路</span>' : mazeRouteButton());
  } else {
    const obj = r.drops.find((d) => d.label);
    flow =
      (r.newChip ? btn('mRack', '换芯片', 0, 'active') : '') +
      (obj ? btn('mUse', obj.label, 0, 'primary') : '') +
      r.doors
        .map((d) =>
          btn(
            'mGo',
            '<b style="color:' +
              d.c +
              '">' +
              d.arrow +
              '</b>' +
              d.label +
              (d.visited
                ? ' ✓'
                : d.label === '宝库'
                  ? ' −1钥'
                  : d.label === '密室'
                    ? ' −1脉冲'
                    : d.locked
                      ? ' 🔒'
                      : ''),
            d.id,
            d.visited ? 'mSeen' : '',
            d.locked,
          ),
        )
        .join('');
    if (r.doors.every((d) => d.visited || d.locked) && !obj) flow += btn('mMap', '选路线', 0, 'active');
    flow =
      '<span class="mHint">' +
      (r.report || (r.seal ? '前往首领房' : '选择路线，寻找精英')) +
      '</span>' +
      flow;
  }
  if (t && ring) flow = '<b class="rStage">' + mazeRingRounds[ring.wins][0] + '　' +
    '♥'.repeat(ring.lives) + '</b>' + flow;
  if (t && r.mission) {
    const op = r.mission;
    const label = op.kind === 1 && !r.auto ? '手动进圈' :
      op.order ? '取消指令' : mazeMissions[op.kind][3];
    flow = '<div id="mTask"></div>' + (op.done ? '' :
      btn('mOrder', label + '<kbd>T</kbd>', 0, op.order ? 'active' : '', op.kind === 1 && !r.auto));
  }
  if (flow !== lastFlow) {
    $('mFlow').innerHTML = flow;
    lastFlow = flow;
  }
  // Don't replace the command button under a pointer whenever the clock ticks.
  if (t && r.mission) $('mTask').innerHTML = mazeMissionMessage();
}
function mazePause() {
  if (r.ended) return;
  mazeSave();
  show(
    'mPause',
    '远征暂停',
    '<p>' +
      hero.nick +
      ' · 第 ' +
      (r.cycle + 1) +
      ' 轮　' +
      r.sector +
      ' / ' + mazeZones.length + ' 区　' +
      mazeZones[r.sector - 1] +
      '　' +
      mazeClock() +
      '</p><p>清场 ' +
      r.clears +
      '　首领 ' +
      r.bosses +
      '　无伤 ' +
      r.clean +
      '　击杀 ' +
      r.kills +
      '　徽章 ' +
      r.medals +
      '　精准闪避 ' +
      r.perfect +
      '</p>' +
      '<p><b class="gold">' +
      mazeActs[mazeAct()][0] +
      '</b>　' +
      mazeActs[mazeAct()][1] +
      '</p>' +
      row(btn('back', '继续远征', '', 'primary'), btn('mHow', '操作说明'), btn('mBook', '本局芯片')) +
      row(
        btn('mFilm', '剧情动画 · ' + (meta.skipScenes ? '关' : '开')),
        btn('audioSettings', '声音设置'),
      ) +
      row(btn('mSave', '保存回城'), btn('mRetire', '结束本局')),
  );
}
function mazeHelp() {
  show(
    'mHow',
    '裂隙远征 · 玩法',
    '<p><b class="cy">目标</b>　15 区，5 个阶段。每区打倒精英拿通行印，击败首领进入下一区。每 3 区会增加一种威胁，过完 15 区可保留构筑继续下一轮。</p>' +
      '<p><b class="cy">射击</b>　点击战场发射一轮，按住拖动可连续扫射。点敌人集火，点空地解除集火。默认自动射击，点木箱会一直打到碎。按 R 或点下方射击按钮切换手动，松手即停。按住 L 可辅助瞄准连射。清场后也能打木箱，掉落自动拾取。</p>' +
      '<p><b class="cy">部件与补丁</b>　第 7、13、14、15 区可对准首领的金框连射，打碎部件减少威胁。部分区域简报中可选择临时补丁，按 M 查看效果。补丁仅限本区，擂台除外。</p>' +
      '<p><b class="cy">走位与技能</b>　WASD、方向键或左下摇杆接管走位，松开约 1.4 秒后自动走位。C 切换走位模式，空格 / K 闪避，J 技能，Q 消耗脉冲清弹、震碎掩体并造成伤害。手动精准闪避缩短技能冷却。</p>' +
      '<p><b class="cy">战术</b>　' +
      mazeStances.map((n, i) => n + ' · ' + mazeTactics[i]).join('。') +
      '。战斗中可随时切换。</p>' +
      '<p><b class="cy">选路</b>　清场自动拾取。点门、下方路线按钮或按 M 查看地图。宝库花 1 密钥，密室花 1 脉冲。试炼与虫潮各有两波。Esc 暂停，数字 1～3 选芯片。</p>' +
      '<p><b class="cy">拆除防线</b>　每区有截击、占点、双生三间任务房。完成后修复 5 点生命，并分别解除首领的装甲、炮台和援军。按 T 或点任务旁的按钮指挥角色，再按取消。点敌人可随时改为手动集火。错过目标也能继续，按 M 查看首领还保留了什么。</p>' +
      '<p><b class="cy">核心改造</b>　打倒首名精英免费选装。V 打开改造，装上 3 枚同类芯片触发共鸣。第 4、7、10 区可花金币升阶，可选用最多 2 枚备用芯片抵扣。切换核心保留阶数。</p>' +
      '<p><b class="cy">怪物小队</b>　清场后自动收编普通怪物。按 B 选择两个出战位置，点候补换队员。两只各出一招，再按类型触发合击。默认自动，切到手动后按 F 或点合击按钮释放。击杀与精准闪避能加速蓄力。</p>' +
      '<p><b class="cy">★ 擂台</b>　每区一次，三战共用 4 颗心、1 枚脉冲。前两战后可收手领钱，三连胜可收编本区首领。心用完则失去未领的奖金，远征进度安全。下一局收编小怪后可邀请一位往届冠军。</p>' +
      '<p><b class="cy">赶路</b>　清场后按 G 走最短战斗路线。H 寻找没去过的修复站、商店或异闻，按血量和金币优先安排补给。不会自动消费。选卡时等待，生命不超过 35% 时不自动开战。按 G 取消。</p>' +
      '<p><b class="cy">成长</b>　偶数等级选卡，奇数等级自动加 2% 攻击和 3 点生命上限。生命低于 40% 时改为选卡。第 4 区选择角色专精，第 7、10、13 区进阶。芯片起始 8 槽，每 3 区扩 2 槽。满槽后试炼、密室奖励存入芯片箱，按 I 开箱或换装。</p>' +
      '<p><b class="cy">存档</b>　远征与经典爬塔各自保存，算力通用。远征每级永久生命 +2，每级攻速 +0.8%，每 3 级掉落使清场金币 +1。装备只用于经典爬塔。</p>',
  );
}
function mazeAction(k, v) {
  if (k === 'mMode') {
    meta.mode = v ? 'tower' : 'rift';
    save();
    renderHome();
    return true;
  }
  if (!r && meta.mode !== 'tower') {
    if (k === 'start') {
      if (read(mazeKey, null))
        show(
          'mNew',
          '重新远征？',
          '<p>开始新远征将替换远征存档。经典爬塔的进度会保留。</p>' +
            row(btn('back', '返回'), btn('mAgain', '开始新局', '', 'primary')),
        );
      else mazeStart();
      return true;
    }
    if (k === 'continue') {
      mazeRestore();
      return true;
    }
    if (k === 'help') {
      mazeHelp();
      return true;
    }
    if (k === 'diff') {
      meta.diff = v;
      save();
      renderHome();
      toast(
        ['标准 · 推荐首次远征', '超频 · 敌人生命 +18%，伤害 +16%', '噩梦 · 敌人生命 +41%，伤害 +38%'][v],
      );
      return true;
    }
  }
  if (k === 'mAgain') {
    mazeStart();
    return true;
  }
  if (!r?.maze || !k.startsWith('m') || k === 'mute' || k === 'meetFilm') return false;
  if (k === 'mBook' || k === 'mHow') {
    if (modal === 'mOffer') stack.push(mazeOfferUI);
    if (modal === 'mPause') stack.push(mazePause);
    if (modal === 'mResult') {
      const html = dlg.innerHTML;
      stack.push(() => {
        dlg.className = '';
        dlg.innerHTML = html;
        modal = 'mResult';
      });
    }
    if (k === 'mHow') mazeHelp();
    else mazeBook();
    return true;
  }
  switch (k) {
    case 'mForge':
      if (modal === 'mShop') stack.push(mazeShop);
      if (modal === 'mBook') stack.push(mazeBook);
      if (modal === 'mRack') stack.push(() => mazeRack(0));
      mazeForgeUI();
      break;
    case 'mFrame':
      mazeForgeUI(v);
      break;
    case 'mCrate':
      mazeCrate();
      break;
    case 'mPart':
    case 'mInstall':
      mazeForgePick(k, v);
      break;
    case 'mCrew':
      if (modal === 'mRing') stack.push(mazeRingUI);
      mazeCrewUI();
      break;
    case 'mTeamSlot':
      mazeCrewUI(v, false, Number(dlg.dataset.teamFilter));
      break;
    case 'mTeamFilter':
      mazeCrewUI(Number(dlg.dataset.teamSlot), false, v);
      break;
    case 'mTeamPick':
      mazeCrewSwap(v, Number(dlg.dataset.teamSlot));
      break;
    case 'mInvite':
    case 'mInviteYes':
      mazeCrewInvite(v, k === 'mInviteYes');
      break;
    case 'mCrewAuto':
      r.crew.auto = !r.crew.auto;
      mazeCrewUI(v, false, Number(dlg.dataset.teamFilter));
      break;
    case 'mCombo':
      if (r.stage === 'clear' || !r.crew.team.length) mazeCrewUI();
      else mazeCrewCast(true);
      break;
    case 'mFightRing':
      mazeRingStart();
      break;
    case 'mCash':
      mazeRingCash();
      break;
    case 'mPatch':
      mazeAcceptPatch();
      break;
    case 'mSpec':
      mazeChooseSpecial(v);
      break;
    case 'mPact':
      mazeAccept();
      break;
    case 'mPick':
      mazeClaim(r.choices.ids[v]);
      break;
    case 'mRecycle':
      mazeClaim(null);
      break;
    case 'mReroll':
      if (r.rerolls > 0) r.rerolls--;
      else if (r.coins >= 18) r.coins -= 18;
      else break;
      r.choices.ids = mazeRoll(r.choices.reason === '升级', r.choices.ids);
      mazeSave();
      mazeOfferUI();
      break;
    case 'mRack':
    case 'mReserve':
      mazeRack(v);
      break;
    case 'mSwap':
      mazeSwap(v);
      break;
    case 'mTab':
      mazeBook(!!v);
      break;
    case 'mBuy':
      mazeBuy(v);
      break;
    case 'mEventPick':
      mazeEventPick(v);
      break;
    case 'mHeal':
      if (v) {
        r.max += 10;
        mazeHeal(10);
        r.shield = Math.min(2, r.shield + 1);
      } else mazeHeal(0.55 * r.max);
      mazeUse();
      break;
    case 'mGo':
      mazeTravel(v);
      break;
    case 'mUse':
      mazeInteract();
      break;
    case 'mMap':
      mazeMap();
      break;
    case 'mRoute':
      mazeRouteToggle();
      break;
    case 'mSupply':
      mazeSupply();
      break;
    case 'mOrder':
      delete held.aim;
      mazeMissionOrder();
      break;
    case 'mDash': {
      const { x, y } = mazeVector();
      mazeDash(x || y ? x : r.pilot.x || r.dir, x || y ? y : r.pilot.y || 0);
      if (r.rollTime > 0) r.manual = Math.max(r.manual, 0.32);
      break;
    }
    case 'mBomb':
      mazeDischarge();
      break;
    case 'mSkill':
      if (r.stage === 'fight') mazeCast();
      else toast('进入战斗后可施法');
      break;
    case 'mAuto':
      r.auto = !r.auto;
      r.manual = 0;
      if (!r.auto) r.route = [];
      mazeRefresh();
      break;
    case 'mCastAuto':
      r.autoCast = !r.autoCast;
      mazeHUD();
      break;
    case 'mStance':
      r.stance = v;
      r.pilot = {};
      mazeRefresh();
      toast(mazeTactics[v]);
      break;
    case 'mSave':
      if (mazeSave()) {
        goHome();
        toast('远征已保存');
      } else toast('浏览器无法写入存档');
      break;
    case 'mFilm':
      meta.skipScenes = !meta.skipScenes;
      save();
      mazePause();
      break;
    case 'mRetire':
      stack.push(mazePause);
      show(
        'mRetire',
        '结束远征？',
        '<p>结算本局算力并清除远征进度。</p>' + row(btn('back', '返回'), btn('mQuit', '确认结算')),
      );
      break;
    case 'mQuit':
      closeAll();
      mazeEnd(false, true);
      break;
    case 'mSettle':
      mazeEnd(true);
      break;
    case 'mCycle':
      mazeProceed();
      break;
    default:
      return false;
  }
  return true;
}
function mazeVector() {
  const x = stick.x + Number(!!(held.KeyD || held.ArrowRight)) - Number(!!(held.KeyA || held.ArrowLeft));
  const y = stick.y + Number(!!(held.KeyS || held.ArrowDown)) - Number(!!(held.KeyW || held.ArrowUp));
  const len = Math.max(1, Math.hypot(x, y));
  return { x: x / len, y: y / len };
}
function mazeKeyDown(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (modal === 'mOffer' && ['1', '2', '3'].includes(e.key)) return mazeAction('mPick', Number(e.key) - 1);
  if (modal === 'mMap' && e.code === 'KeyM') return back();
  if (modal === 'mMap' && e.code === 'KeyH') return mazeSupply();
  if (modal === 'mCrew' && e.code === 'KeyB') return back();
  if (modal === 'mForge' && e.code === 'KeyV') return back();
  if (modal || r.ended) return;
  const cmd = {
    KeyM: 'mMap',
    KeyB: 'mCrew',
    KeyV: 'mForge',
    KeyF: 'mCombo',
    KeyG: 'mRoute',
    KeyH: 'mSupply',
    KeyT: 'mOrder',
    Tab: 'mMap',
    KeyE: 'mUse',
    KeyJ: 'mSkill',
    KeyQ: 'mBomb',
    Space: 'mDash',
    KeyK: 'mDash',
    ShiftLeft: 'mDash',
    ShiftRight: 'mDash',
    KeyC: 'mAuto',
    KeyI: 'mBook',
  }[e.code];
  if (cmd) {
    e.preventDefault();
    mazeAction(cmd);
    return;
  }
  if (['1', '2', '3'].includes(e.key)) return mazeAction('mStance', +e.key - 1);
  if (
    ['KeyA', 'KeyW', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)
  ) {
    e.preventDefault();
    held[e.code] = true;
  }
}
function mazePointer(e, drag = false) {
  const view = mazeView();
  const pt = { x: (e.clientX - view.x) / view.s, y: (e.clientY - view.y) / view.s };
  const wall = mazeWall(pt.x, pt.y);
  const box = wall?.breakable && wall.hp > 0 ? wall : null;
  if (!drag) {
    if (r.stage !== 'fight') {
      if (r.queue.length || r.choices) return;
      // Door labels extend past the edge of the playfield.
      const d = !box && r.doors.find(
        (o) => mazeDistance(o, pt) < 62 || (Math.abs(o.labelX - pt.x) < 55 && Math.abs(o.labelY - pt.y) < 20),
      );
      if (d) return d.locked ? toast(mazeLock(r.rooms[d.id])) : mazeTravel(d.id);
      if (!box && r.drops.some((o) => o.label && mazeDistance(o, pt) < 66)) return mazeInteract();
    }
    if (pt.x < 0 || pt.y < 0 || pt.x > 640 || pt.y > 400) return;
    if (r.stage === 'clear' && r.route.length) mazeRouteToggle();
    cvs.setPointerCapture(e.pointerId);
    delete held.hoverBox;
    held.aim = { id: e.pointerId, down: true, pending: true };
  }
  const padding = e.pointerType === 'touch' ? 16 : 6;
  // A tap on a glowing component takes priority over the larger boss hitbox.
  const part = !box && r.en[0]?.parts?.find(p => p.hp && mazeDistance(p, pt) <= 16 + padding);
  const enemy = !box && !part && r.en.filter(o => !o.dead && mazeDistance(o, pt) < o.rad + padding)
    .sort((a, b) => mazeDistance(a, pt) - mazeDistance(b, pt))[0];
  Object.assign(held.aim, {
    x: box ? box.x + box.w / 2 : part ? part.x : clamp(pt.x, 0, 640),
    y: box ? box.y + box.h / 2 : part ? part.y : clamp(pt.y, 0, 400),
    box, enemy, part,
  });
  if (!box && r.stage === 'fight') {
    if (r.mission?.order) {
      r.mission.order = false;
      r.pilot = {};
    }
    r.target = enemy || null;
  }
}
function mazeResetStick() {
  stick = { x: 0, y: 0 };
  $('mStick').firstElementChild.style.transform = '';
}
function mazeDrag(e) {
  if (e.pointerId !== stick.id) return;
  const b = $('mStick').getBoundingClientRect();
  const x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2,
    len = Math.max(b.width * 0.28, Math.hypot(x, y));
  stick.x = x / len;
  stick.y = y / len;
  $('mStick').firstElementChild.style.transform =
    'translate(' + stick.x * 26 + 'px,' + stick.y * 26 + 'px)';
}
$('mStick').addEventListener('pointerdown', (e) => {
  $('mStick').setPointerCapture(e.pointerId);
  stick.id = e.pointerId;
  mazeDrag(e);
});
$('mStick').addEventListener('pointermove', mazeDrag);
$('mStick').addEventListener('lostpointercapture', mazeResetStick);
window.addEventListener('blur', mazeResetStick);
window.addEventListener('resize', () => {
  if (r?.maze) {
    draw();
    mazeHUD();
  }
});

function mazeArchive() {
  const records = meta.riftHistory || [];
  let html = '<p class="gold">远征纪录　单局最多击败 ' + (meta.riftBest || 0) +
    ' 位首领　擂台冠军 ' + Object.keys(meta.riftCrowns || {}).length + ' / ' + mazeZones.length + '</p>' + mazeSecretHints();
  if (records.length) {
    html +=
      '<h3>最近结算</h3>' +
      records
        .map((v) => {
          const role = heroes[v.hero],
            spec = mazeSpecials[v.hero][v.special];
          const time = Math.floor(v.time / 60) + ' 分 ' + (v.time % 60) + ' 秒';
          return (
            '<details class="mPair"><summary><b style="color:' +
            role.c +
            '">' +
            role.nick +
            '</b>　' +
            difficulty[v.diff] +
            ' · 第 ' +
            (v.cycle + 1) +
            ' 轮 · ' +
            mazeZones[v.sector - 1] +
            '　' +
            (v.win ? '通关' : v.retire ? '撤离' : '战败') +
            '</summary>' +
            '<p>首领 ' +
            v.bosses +
            '　清场 ' +
            v.clears +
            '　徽章 ' +
            v.medals +
            '　用时 ' +
            time +
            '<br>专精 ' +
            (spec?.[0] || '尚未选择') +
            (v.team?.length ? '<br>小队 ' + v.team.map((id) => mazeGuest(id).name).join(' × ') +
              '　夺冠 ' + v.crowns + ' 次' : '') +
            '</p><small>' +
            v.items.map((id) => mazeItems[id]?.name).join(' · ') +
            '</small></details>'
          );
        })
        .join('');
  } else html += '<p>远征结束后，可以在这里回看最近 8 局的成绩和芯片组合。</p>';
  return (
    html +
    mazeActs
      .map(([name, desc], act) => {
        const progression =
          '<div class="mAct"><b class="cy">' +
          (act + 1) +
          '　' +
          name +
          '</b>　芯片槽 ' +
          (8 + act * 2) +
          '<p>' +
          desc +
          '</p></div>';
        return (
          progression +
          mazeBosses
            .slice(act * 3, act * 3 + 3)
            .map((b, i) => {
              const n = act * 3 + i + 1,
                best = meta.riftBosses?.[n];
              return (
                '<div class="entry">' +
                monsterHTML(b.id) +
                '<div><b>' +
                n +
                ' 区 · ' +
                mazeZones[n - 1] +
                '　' +
                b.name +
                '</b>　<small class="gold">' +
                (best == null ? '未击败' : difficulty[best] + ' ✓') +
                '</small>' +
                (meta.riftCrowns?.[n] != null ? '　<b class="cy">★ ' + difficulty[meta.riftCrowns[n]] + ' 冠军</b>' : '') +
                '<p>' +
                b.hint +
                '</p></div></div>'
              );
            })
            .join('')
        );
      })
      .join('')
  );
}
