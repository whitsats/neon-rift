// Choices are generated once. Reopening the map, menus or a save never rerolls a reward.
const mazePerks = {
  pAtk: [
    '核心增幅',
    '攻击力 ×1.045',
    '▲',
    '#81e4ff',
    () => {
      r.power *= 1.045;
    },
  ],
  pHp: [
    '扩展内存',
    '生命上限 +8，恢复 20 点',
    '♥',
    '#ff81ae',
    () => {
      r.max += 8;
      mazeHeal(20);
    },
  ],
  pSpd: [
    '并行线程',
    '攻速 +5%',
    '»',
    '#87f5dc',
    () => {
      r.haste += 0.05;
    },
  ],
  pCrit: [
    '聚焦算法',
    '暴击率 +3 个百分点',
    '✦',
    '#ffbf6f',
    () => {
      r.crit += 0.03;
    },
  ],
  pCd: [
    '技能加速',
    '技能冷却缩短 4%',
    '◷',
    '#dcb1ff',
    () => {
      r.cool += 0.04;
    },
  ],
  pShield: [
    '备份进程',
    '护盾补到 2 层，脉冲 +1',
    '⬡',
    '#87e3ff',
    () => {
      r.shield = 2;
      r.bombs++;
    },
  ],
  pMoney: [
    '额外预算',
    '金币 +25，密钥 +1',
    '$',
    '#ffde84',
    () => {
      r.coins += 25;
      r.keys++;
    },
  ],
};
function mazeActive(s) {
  return s.needs.every((id) => r.items.includes(id));
}
function mazeGain(id) {
  if (mazePerks[id]) mazePerks[id][4]();
  else if (!r.items.includes(id) && !r.reserve.includes(id)) {
    if (r.items.length >= r.slots) {
      r.reserve.unshift(id);
      r.newChip = true;
      r.report = mazeItems[id].name + ' 已放入备用库';
      SFX.equip();
      return;
    }
    r.items.push(id);
    const pair = mazeSynergies.find((s) => s.needs.includes(id) && mazeActive(s));
    if (pair) r.report = '联动激活 · ' + pair.name;
  } else r.coins += 24;
  SFX.upgrade();
}
function mazeRoll(level, exclude = []) {
  const pool = mazeMix(
    Object.keys(mazeItems).filter((id) => !r.items.includes(id) && !r.reserve.includes(id)),
  );
  let set = [];
  if (!level) {
    const arrange = pool.filter((id) => !exclude.includes(id));
    if (mazeRand() < 0.45) {
      const pair = arrange.find((id) =>
        mazeSynergies.some((s) => s.needs.includes(id) && s.needs.some((a) => r.items.includes(a))),
      );
      if (pair) set.push(pair);
    }
    set = [...new Set([...set, ...arrange, ...pool])].slice(0, 3);
  }
  const perks = mazeMix(
    Object.keys(mazePerks).filter(
      (id) => (id !== 'pCrit' || mazeStats().crit < 0.98) && (id !== 'pCd' || r.cool < 0.36),
    ),
  );
  if (!r.cycle && r.hp < r.max * 0.4 && level && !exclude.includes('pHp')) set.push('pHp');
  return [...new Set([...set, ...perks.filter((id) => !exclude.includes(id)), ...perks])].slice(0, 3);
}
function mazeOffer(reason) {
  r.choices = { reason, ids: mazeRoll(reason === '升级') };
  mazeSave();
  mazeOfferUI();
}
function mazeQueue() {
  if (r.choices) return mazeOfferUI();
  if (r.queue[0] === '核心改造') {
    r.queue.shift();
    mazeSave();
    return mazeForgeUI();
  }
  if (r.queue[0] === '怪物入队') {
    r.queue.shift();
    return mazeCrewUI(0, true);
  }
  if (r.queue.length) mazeOffer(r.queue.shift());
}
function mazeChipInfo(id) {
  const a = mazeItems[id];
  if (a) return a;
  const [name, desc, icon, c] = mazePerks[id];
  return { name, desc, icon, c, tag: '强化' };
}
function mazeTile(id, i) {
  const a = mazeChipInfo(id);
  const syn = mazeSynergies.find((s) => s.needs.includes(id));
  const other = syn && syn.needs.find((k) => k !== id);
  return (
    '<span class="mIcon" style="--ac:' +
    a.c +
    '">' +
    a.icon +
    '</span><span><b style="color:' +
    a.c +
    '">' +
    a.name +
    '</b><small>' +
    a.tag +
    '</small><p>' +
    a.desc +
    '</p>' +
    (syn
      ? r.items.includes(other)
        ? '<em>联动 · ' + syn.name + '　' + syn.desc + '</em>'
        : '<small class="pair">搭配 ' + mazeItems[other].name + ' → ' + syn.name + '</small>'
      : '') +
    '</span>'
  );
}
function mazeOfferUI() {
  const { reason, ids } = r.choices,
    first = reason === '起始芯片';
  show(
    'mOffer',
    first ? '裂隙远征 · 选择起始芯片' : reason === '升级' ? '等级提升  Lv.' + r.level : reason,
    (first
      ? '<p class="mIntro"><b class="cy">默认半自动</b>　点木箱拆除，按住战场拖动扫射。R 切换手动射击，移动键或摇杆接管走位。<br>点门选路，G 赶路。任务战按 T 下指令，完成任务能削弱首领。<br><b class="gold">首战后收编怪物</b>　B 调整小队，擂台三连胜可招募首领。击败精英后按 V 免费选装核心。</p>'
      : '<p>' +
        (r.items.length === r.slots && ids.some((id) => mazeItems[id])
          ? '芯片槽已满，新芯片进入备用库，可在清场后换装。'
          : '选择一项强化。') +
        '　<span class="pink">生命 ' +
        Math.ceil(r.hp) +
        ' / ' +
        r.max +
        '</span>　<span class="gold">金币 ' +
        r.coins +
        '</span></p>') +
      '<div class="mChoices">' +
      ids
        .map((id, i) => btn('mPick', '<kbd>' + (i + 1) + '</kbd>' + mazeTile(id, i), i, 'mCard'))
        .join('') +
      '</div>' +
      row(
        btn(
          'mReroll',
          r.rerolls ? '免费重抽 ×' + r.rerolls : '重抽 · 18 金币',
          0,
          '',
          !r.rerolls && r.coins < 18,
        ),
        btn('mRecycle', '回收 · 恢复 30 生命', 0, '', r.hp >= r.max),
        btn('mBook', '联动图鉴'),
      ),
    false,
    true,
  );
}
function mazeClaim(id) {
  if (!r.choices) return;
  if (id) mazeGain(id);
  else mazeHeal(30);
  r.choices = null;
  closeAll();
  mazeRefresh();
  mazeSave();
  mazeQueue();
}
function mazeRack(index = 0) {
  const change = r.stage === 'clear' && !r.ended && !r.choices && !r.queue.length;
  const choice = r.reserve[index];
  const rack = (list, action) =>
    '<div class="mRack">' +
    list
      .map((id, i) => {
        const it = mazeItems[id];
        const pair = mazeSynergies.find((s) => s.needs.includes(id));
        const combo = mazeActive(pair),
          canLink = pair.needs.some((other) => other !== id && r.items.includes(other));
        return btn(
          action,
          '<b style="color:' +
            it.c +
            '">' +
            it.icon +
            ' ' +
            it.name +
            '</b><small>' +
            it.desc +
            '</small><small class="' +
            (combo || canLink ? 'gold' : 'mut') +
            '">' +
            (combo
              ? '已联动 · ' + pair.name
              : canLink
                ? '可联动 · ' + pair.name
                : '搭配 ' + mazeItems[pair.needs.find((j) => j !== id)].name) +
            '</small>',
          i,
          action === 'mReserve' && index === i ? 'active' : '',
          action === 'mSwap' && (!change || !choice),
        );
      })
      .join('') +
    '</div>';
  show(
    'mRack',
    '芯片换装 · ' + r.items.length + ' / ' + r.slots,
    mazeForgeLinks() + row(
      btn('mTab', '我的联动', 0),
      btn('mTab', '全部联动', 1),
      btn('mRack', '换装 · 备用 ' + r.reserve.length, 0, 'active'),
    ) +
      '<p>' +
      (change
        ? choice
          ? '已选备用芯片 <b class="cy">' + mazeItems[choice].name + '</b>，点下方已装芯片与它对换。'
          : '槽位满后，新芯片收进备用库。每 3 区增加 2 个槽，最多 14 个。'
        : '清场并领取奖励后可以换装。') +
      '</p>' +
      (choice ? '<h3 class="gold">备用库</h3>' + rack(r.reserve, 'mReserve') : '') +
      '<h3>已装备</h3>' +
      rack(r.items, 'mSwap'),
    true,
    true,
  );
  dlg.dataset.pick = index;
}
function mazeSwap(i) {
  const j = Number(dlg.dataset.pick);
  if (r.stage !== 'clear' || r.choices || r.queue.length || r.ended || !r.reserve[j] || !r.items[i]) return;
  [r.items[i], r.reserve[j]] = [r.reserve[j], r.items[i]];
  r.newChip = false;
  r.report = '已装备 ' + mazeItems[r.items[i]].name;
  SFX.equip();
  mazeRefresh();
  mazeSave();
  mazeRack(j);
}
function mazeBook(all = false) {
  const s = mazeStats();
  const rows = [...mazeSynergies]
    .sort((a, b) => Number(mazeActive(b)) - Number(mazeActive(a)))
    .filter((o) => all || o.needs.some((id) => r.items.includes(id)));
  const head =
    '<p>攻击 ' +
    s.atk.toFixed(1) +
    '　攻速 ' +
    s.spd.toFixed(2) +
    '　暴击 ' +
    Math.round(s.crit * 100) +
    '%　冷却 ' +
    s.cd.toFixed(1) +
    ' 秒　' +
    (r.pet >= 0 ? '搭档 ' + heroes[r.pet].name : '独行') +
    (r.revive ? '　可复活一次' : '') +
    '</p><p>' +
    (mazeSpecialText() || '到达第 4 区时，选择角色专精。') +
    '</p>';
  show(
    'mBook',
    '芯片与联动',
    head + mazePatchSummary() + mazeForgeLinks() +
      row(
        btn('mTab', '我的芯片 · ' + r.items.length, 0, all ? '' : 'active'),
        btn('mTab', '全部联动 · ' + mazeSynergies.length, 1, all ? 'active' : ''),
        btn('mRack', '换装 · 备用 ' + r.reserve.length),
      ) +
      (rows.length ? '' : '<p>得到芯片后，在这里查看已生效的能力和配对。</p>') +
      rows
        .map(
          (s) =>
            '<section class="mPair"><b class="' +
            (mazeActive(s) ? 'gold' : 'mut') +
            '">' +
            (mazeActive(s) ? '◆ ' : '◇ ') +
            s.name +
            '</b>　' +
            s.desc +
            '<div>' +
            s.needs
              .map(
                (id) =>
                  '<p style="color:' +
                  (r.items.includes(id) ? mazeItems[id].c : '#9b9fc2') +
                  '">' +
                  (r.items.includes(id) ? '✓ ' : '○ ') +
                  mazeItems[id].name +
                  ' · ' +
                  mazeItems[id].desc +
                  '</p>',
              )
              .join('') +
            '</div></section>',
        )
        .join(''),
    true,
    true,
  );
}
function mazeUse() {
  r.room.used = true;
  mazeObjects();
  closeAll();
  mazeRefresh();
  mazeSave();
}
function mazeShop() {
  const o = r.room;
  if (!o.stock)
    o.stock = [...mazeRoll(false).slice(0, 2), 'med', 'burst', 'key', 'life'].map((id, i) => ({
      id,
      price: [44, 52, 16, 12, 12, 72][i],
    }));
  show(
    'mShop',
    '街角商店 · ' + r.coins + ' 金币',
    '<p>可以多次购买。清场后可从地图折返，库存不刷新。</p>' + mazeForgeLinks() +
      o.stock
        .map(({ id, price, sold }, i) => {
          let label = {
            med: '应急包　恢复 36 生命',
            burst: '脉冲 +1　可清弹或开密室',
            key: '密钥 +1　可开启宝库',
            life: '断线重连　致命伤时恢复 40% 生命一次',
          }[id];
          return btn(
            'mBuy',
            (label ? '<b>' + label + '</b>' : mazeTile(id)) +
              '<strong class="gold">' +
              (sold ? '售罄' : price + ' 金币') +
              '</strong>',
            i,
            'entry mBuy',
            sold ||
              r.items.includes(id) ||
              r.reserve.includes(id) ||
              price > r.coins ||
              (id === 'life' && !!r.revive) ||
              (id === 'med' && r.hp >= r.max),
          );
        })
        .join('') +
      row(btn('back', '离开商店', '', 'primary')),
    true,
    true,
  );
}
function mazeBuy(i) {
  const it = r.room.stock[i];
  if (!it || it.sold || it.price > r.coins) return;
  r.coins -= it.price;
  it.sold = true;
  const pay = {
    med: () => mazeHeal(36),
    burst: () => r.bombs++,
    key: () => r.keys++,
    life: () => (r.revive = 1),
  };
  if (pay[it.id]) pay[it.id]();
  else mazeGain(it.id);
  mazeSave();
  mazeRefresh();
  mazeShop();
  SFX.buy();
}
const mazeEvents = [
  [
    '零点补丁',
    '维修员愿意放开散热限制。协议最后一行写着「后果由使用者承担」。',
    '签约 · 之后 4 战增伤 16%，受伤 +30%，获一枚芯片',
    '保留保修 · 恢复 25 生命',
  ],
  [
    '云端拍卖',
    '竞价席空无一人，后台却在飞快抬价。',
    '竞拍 · 花 26 金币选一枚芯片',
    '举报机器人 · 领取 15 金币',
  ],
  [
    '交换记忆',
    '你可以把一段记忆刻入芯片。被刻走的那部分，再也回不来了。',
    '献出 12 生命上限 · 获得芯片',
    '留个副本 · 获得一层护盾',
  ],
  [
    '双人频道',
    '另一支队伍传来了一段求救信号。',
    '接应搭档 · 每 4.2 秒援护攻击 160%',
    '交换物资 · 25 金币与一次重抽',
  ],
  [
    '逆向编译',
    '值班猫把维修台当成了暖床。尾巴扫过键盘，两套方案开始闪烁。',
    '应急重启 · 护盾补满，脉冲 +1',
    '优化算法 · 暴击率 +3 个百分点',
  ],
  [
    '旧日机柜',
    '一台机柜还在运行十年前的离线模型。它要用自己的最后一块电池给你充电。',
    '接入电池 · 恢复 40 生命',
    '留它运行 · 攻速 +5%',
  ],
];
function mazeEvent() {
  const o = r.room;
  if (o.event == null) {
    o.event = !r.cycle && r.sector === 1 ? 3 : mazePick([0, 1, 2, 3, 4, 5]);
    o.guest = mazePick(heroes.filter((h) => h !== hero && h.i !== r.pet)).i;
  }
  const [name, story, a, b] = mazeEvents[o.event],
    id = o.event;
  show(
    'mEvent',
    name,
    '<p>' +
      story +
      '</p>' +
      (id === 3
        ? '<div class="entry"><span class="mini" style="' + heroFace(o.guest) + '"></span>' +
          heroes[o.guest].name + ' · ' + heroes[o.guest].nick +
          '　「' +
          heroes[o.guest].quote +
          '」' +
          (r.pet >= 0 ? ' · 替换现有搭档' : '') +
          '</div>'
        : '') +
      btn('mEventPick', a, 0, 'entry cy', (id === 1 && r.coins < 26) || (id === 2 && r.max <= 60)) +
      btn('mEventPick', b, 1, 'entry'),
    true,
  );
}
function mazeEventPick(v) {
  const id = r.room.event;
  if (v) {
    if (id === 0) mazeHeal(25);
    if (id === 1) r.coins += 15;
    if (id === 2) r.shield = Math.min(2, r.shield + 1);
    if (id === 3) {
      r.coins += 25;
      r.rerolls++;
    }
    if (id === 4) mazeGain('pCrit');
    if (id === 5) mazeGain('pSpd');
  } else {
    if (id === 0) r.risk = 4;
    if (id === 1) r.coins -= 26;
    if (id === 2) {
      r.max -= 12;
      r.hp = Math.min(r.hp, r.max);
    }
    if (id === 3) {
      r.pet = r.room.guest;
      meta.meet[pairOf(hero.i, r.pet)] = true;
      save();
    }
    if (id === 4) mazeGain('pShield');
    if (id === 5) mazeHeal(40);
  }
  mazeUse();
  if (!v && id < 3) mazeOffer('异闻芯片');
  if (!v && id === 3 && !meta.skipScenes) cinema('meet', () => {}, pairOf(hero.i, r.pet));
}
function mazeInteract() {
  if (r.stage !== 'clear' || r.queue.length) return;
  const o = r.room;
  if (o.used) return;
  if (o.kind === 'boss') return mazeAdvance();
  if (o.kind === 'ring') return mazeRingUI();
  if (o.kind === 'shop') return mazeShop();
  if (o.kind === 'vault') {
    mazeUse();
    mazeOffer('宝库芯片');
    return;
  }
  if (o.kind === 'event') return mazeEvent();
  if (o.kind === 'heal')
    show(
      'mCamp',
      '修复站',
      '<p>生命 ' +
        Math.ceil(r.hp) +
        ' / ' +
        r.max +
        '　仅能启动一个维护程序。</p>' +
        row(
          btn('mHeal', '恢复 55% 生命', 0, 'primary', r.hp >= r.max),
          btn('mHeal', '生命上限 +10，获得 1 层盾', 1),
        ),
    );
}
function mazeBrief() {
  const choosing = r.special < 0 && r.sector === 4;
  const offer = mazePatchOffers[r.sector];
  const choices =
    '<section class="mPair"><b class="gold">' +
    hero.nick +
    ' · 选择专精</b><p>本局二选一。第 7、10、13 区自动进阶，不占用芯片槽。</p>' +
    (choosing
      ? mazeSpecials[hero.i]
          .map(([name, describe], i) =>
            btn(
              'mSpec',
              '<span><b class="cy">' + name + '</b><p>' + describe(1) + '</p></span>',
              i,
              'entry',
            ),
          )
          .join('')
      : '') +
    '</section>';
  show(
    choosing ? 'mSpec' : 'mBrief',
    (r.cycle ? '第 ' + (r.cycle + 1) + ' 轮 · ' : '') +
      '第 ' +
      r.sector +
      ' 区 · ' +
      mazeZones[r.sector - 1],
    '<div class="entry">' +
      monsterHTML(mazeBosses[r.sector - 1].id) +
      '<div><b class="pink">首领　' +
      mazeBosses[r.sector - 1].name +
      '</b><p>' +
      mazeBosses[r.sector - 1].hint +
      '</p></div></div>' +
      '<p><b class="gold">阶段 ' +
      (mazeAct() + 1) +
      ' · ' +
      mazeActs[mazeAct()][0] +
      '</b>　' +
      (archiveRules[r.sector - 13] || mazeActs[mazeAct()][1]) +
      (r.sector === 13 ? ' 第六指交出了最后一条线索，失踪的草稿就藏在海底。' : '') +
      (r.sector > 12 ? '</p><p class="gold">本区精英 · ' + mazePatches[offer][0] + ' 亲自看守通行印' : '') +
      '</p><p>本区 ' +
      r.rooms.length +
      ' 个房间　敌人生命倍率 ×' +
      mazeGrowth().toFixed(1) +
      '　重抽 +1</p><p>芯片槽 ' +
      r.slots +
      (r.expanded ? ' · 扩容 +2，优先装入最近获得的备用芯片' : '') +
      '</p>' +
      (mazeForgeReady() ? '<p class="gold">核心可改造 · 出发后按 V 或打开芯片面板</p>' : '') +
      (choosing
        ? choices
        : (r.special >= 0 ? '<p>' + mazeSpecialText() + '</p>' : '') +
          (offer ? mazePatchLine(offer, false) : '') +
          row(btn('back', offer ? '原样出发' : '出发', '', 'primary'),
            offer ? btn('mPatch', '接受补丁', '', 'gold') : '')),
    !choosing,
  );
}
function mazeChooseSpecial(v) {
  if (modal !== 'mSpec' || r.special >= 0 || !mazeSpecials[hero.i][v]) return;
  r.special = v;
  SFX.upgrade();
  closeAll();
  mazeSave();
  mazeRefresh();
  toast('已习得 · ' + mazeSpecials[hero.i][v][0]);
}
const mazePacts = [
  ['镜面边界', '敌人的飞弹会多反弹一次。'],
  ['平行追踪', '每隔 4 秒，三道落雷依次瞄准你的脚下。'],
  ['残影', '每轮攻击都会额外向你的方向射出一扇弧形弹幕。'],
  ['交叉火线', '斜向激光会定时穿过你的当前位置。'],
];
function mazeBossIntro() {
  const b = mazeBosses[r.sector - 1],
    p = mazePacts[(r.sector - 1) % 4];
  show(
    'mBoss',
    '首领 · ' + b.name,
    '<div class="entry">' +
      monsterHTML(b.id) +
      '<div><b class="pink">第 ' +
      r.sector +
      ' 区　' +
      mazeZones[r.sector - 1] +
      '</b><p>' +
      b.hint +
      '</p></div></div>' +
      mazeMissionBoard(true) +
      '<section class="mPair"><b class="gold">可选悬赏 · ' +
      p[0] +
      '</b><p>首领生命 +25%。' +
      p[1] +
      '</p><b class="cy">额外获得 28 金币、1 次重抽与 1 枚徽章。</b>' +
      '<p>战后恢复生命上限的 ' + (32 - mazeAct() * 4) + '%，完成悬赏则恢复 32%。</p></section>' +
      row(btn('back', '普通迎战', '', 'primary'), btn('mPact', '接受悬赏', '', 'gold')),
  );
}
function mazeAccept() {
  const b = r.en.find((e) => e.boss);
  if (!b || r.pact || modal !== 'mBoss') return;
  r.pact = 1 + ((r.sector - 1) % 4);
  r.markDelay = 3.5;
  b.max *= 1.25;
  b.hp = b.max;
  closeAll();
  mazeSave();
  mazeRefresh();
}
function mazeVictory() {
  const victory = () =>
    show(
      'mWon',
      '信件送达 · 第 ' + (r.cycle + 1) + ' 轮完成',
      '<p class="gold">本轮悬赏徽章 ' +
        r.roundMedals +
        ' / ' + mazeZones.length + '　' +
        (r.roundMedals === mazeZones.length ? '全契约达成 · 终稿猎人' : r.roundMedals >= 6 ? '精英猎人' : '裂隙行者') +
        '</p><p class="cy">本轮擂台冠军 ' + r.crew.crowns + ' / ' + mazeZones.length + '</p><p>' +
        (r.crew.crowns === mazeZones.length
          ? '十五位首领用奖杯摆出一只信封。裁决者在你写的终稿上盖了一个从未用过的章。「准予修改」。'
          : '你搬开裁决者的印章。整座城市被删掉的草稿像雪片一样飞回各自的发件箱。') +
        (r.pet >= 0
          ? heroes[r.pet].nick + '给你发来第一条消息。「下次还一起走吗？」'
          : '你给自己发了一封邮件。「这一次，答案由我来写。」') +
        '</p>' +
        '<p>继续远征会保留当前芯片、等级和搭档，生成新的 15 区地图。敌人继续成长，进攻更快，伤害更高。</p>' +
        row(btn('mSettle', '结算回城'), btn('mCycle', '继续下一轮', '', 'primary')),
      false,
    );
  if (meta.skipScenes) victory();
  else cinema('ed', victory);
}
function mazeEnd(win, retire = false) {
  if (r.ended) return;
  r.ended = true;
  try {
    localStorage.removeItem(mazeKey);
  } catch {}
  const gain = Math.floor(
    (r.clears * 1.8 + r.bosses * 12 + r.trials * 6 + r.clean * 0.5) * (1 + r.diff * 0.45),
  );
  meta.runs++;
  meta.coins += gain;
  const history = (meta.riftHistory ??= []);
  history.unshift({
    hero: hero.i,
    diff: r.diff,
    bosses: r.bosses,
    sector: r.sector,
    cycle: r.cycle,
    clears: r.clears,
    medals: r.medals,
    crowns: r.crew.wins,
    team: [...r.crew.team],
    special: r.special,
    time: Math.floor(r.time),
    items: [...r.items],
    win,
    retire,
  });
  history.length = Math.min(8, history.length);
  meta.riftBest = Math.max(meta.riftBest || 0, r.bosses);
  save();
  if (!win && !retire) SFX.death();
  show(
    'mResult',
    win ? '远征完成' : retire ? '返回营地' : '信号中断',
    '<h3 class="gold">' +
      hero.nick +
      '　' +
      difficulty[r.diff] +
      ' · 第 ' +
      (r.cycle + 1) +
      ' 轮 · ' +
      mazeZones[r.sector - 1] +
      '</h3>' +
      '<p>击败首领 ' +
      r.bosses +
      '　清场 ' +
      r.clears +
      '　无伤 ' +
      r.clean +
      '　击杀 ' +
      r.kills +
      '　试炼 ' +
      r.trials +
      '　悬赏徽章 ' +
      r.medals +
      '</p><p>擂台夺冠 ' + r.crew.wins + '　收编 ' + r.crew.owned.length +
      '　合击 ' + r.crew.casts + ' 次</p><p>芯片 ' +
      (r.items.length + r.reserve.length) +
      '　联动 ' +
      mazeSynergies.filter(mazeActive).length +
      '　用时 ' +
      mazeClock() +
      '　算力 +' +
      gain +
      '</p>' +
      row(btn('home', '返回选角'), btn('mBook', '本局构筑'), btn('mAgain', '再来一局', '', 'primary')),
    false,
  );
}
