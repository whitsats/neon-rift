// Keep team selection separate from combat. The bench previews the new
// combination before the player commits a swap, including on touch devices.
function mazeCrewCanSwap() {
  return r.stage === 'clear' && !r.ended && !r.choices && !r.queue.length;
}
function mazeSecretHints() {
  const known = meta.riftSecrets || [];
  return '<details class="tSecrets"><summary>✦ 隐藏合击 · ' + known.length + ' / ' + mazeSecrets.length +
    '</summary><p>让这两位队员在战斗中一起放招，就能永久记录彩蛋。</p>' +
    mazeSecrets.map(([ids, title, effect, clue], i) => {
      const pair = ids.map(mazeGuest);
      return known.includes(i)
        ? '<div>' + pair.map((m) => monsterHTML(m.sprite)).join('') +
          '<span><b>' + title + '</b>　' + pair.map((m) => m.name).join(' × ') + '<br>' + effect + '</span></div>'
        : '<div>◇ ' + (i + 1) + '　' + clue + '</div>';
    }).join('') + '</details>';
}
function mazeCrewUI(slot = 0, intro = false, filter = -1) {
  const c = r.crew, can = mazeCrewCanSwap();
  const duet = mazeDuets[mazeDuetKey()];
  const bonus = mazeSecretIndex(c.team);
  const card = (id, i) => {
    const selected = i === slot && can;
    const tag = '<small>' + (i + 1) + ' 号位' + (selected ? ' · 已选中' : '') + '</small>';
    if (id == null) return btn('mTeamSlot', tag + '<b>等待入队</b>', i, 'tCard empty', true);
    const b = mazeGuest(id);
    return btn('mTeamSlot',
      '<span class="tFace">' + monsterHTML(b.sprite) + '</span><span>' + tag +
      '<b style="color:' + b.color + '">' + (b.boss ? '★ ' : '') + b.name + '</b>' +
      '<strong>' + b.tag + ' · ' + b.move + '</strong><span>' + b.desc + '</span></span>',
      i, 'tCard' + (selected ? ' selected' : ''), !can);
  };
  const bench = c.owned.filter((id) => !c.team.includes(id));
  const filters = [[-1, '全部'], ...mazeFamilies.map(([label], i) => [i, label]), [4, '★ 首领']];
  const visible = (id, f) => f === -1 || (f === 4 ? id >= mazeCrownBase : mazeGuest(id).family === f);
  if (!bench.some((id) => visible(id, filter))) filter = -1;
  const bar = bench.length > 6 ? '<div class="tFilter">' + filters.map(([f, label]) =>
    btn('mTeamFilter', label, f, f === filter ? 'active' : '', !bench.some((id) => visible(id, f))),
  ).join('') + '</div>' : '';
  const showGuest = (id, invite = false) => {
    const b = mazeGuest(id);
    const team = [...c.team];
    team[slot] = id;
    const combo = mazeDuets[mazeDuetKey(team)];
    const extra = mazeSecretIndex(team);
    return btn(invite ? 'mInvite' : 'mTeamPick',
      monsterHTML(b.sprite) + '<span><b style="color:' + b.color + '">' + (b.boss ? '★ ' : '') +
      b.name + '</b><small>' + b.tag + ' · ' + b.move + '</small><span>' + b.desc +
      '</span>' + (combo ? '<em>合击 · ' + combo[0] +
        (extra >= 0 ? '　✦ ' + (meta.riftSecrets?.includes(extra) ? mazeSecrets[extra][1] : '彩蛋') : '') +
        '</em>' : '') + '</span>', id, 'tUnit', !can);
  };
  const invites = c.invited == null && c.team.length && can
    ? Object.keys(meta.riftCrowns || {}).map((n) => mazeCrownBase + Number(n) - 1)
        .filter((id) => !c.owned.includes(id) && mazeBosses[id - mazeCrownBase]) : [];
  show(
    'mCrew',
    intro ? '怪物入队 · 第一支小队' : '怪物小队 · 已收编 ' + c.owned.length,
    '<div class="tTips">' + (intro
      ? '击败的小怪自动入队。点出战位再选候补，按 B 可随时查看。'
      : '出战两只，各放一次招式，再按类型触发合击。不占芯片槽。') +
      '</div><div class="tSlots">' + card(c.team[0], 0) + card(c.team[1], 1) + '</div>' +
      '<div class="tDuet"><div>' + (duet ? '<b>✦ ' + duet[0] + '</b>　' + duet[1]
        : '再收编不同的怪物，凑齐两只触发合击。') + '</div>' +
      btn('mCrewAuto', c.auto ? '自动合击 ✓' : '手动合击 F', slot, c.auto ? 'active' : '') + '</div>' +
      (bonus >= 0 ? '<p class="tEgg">✦ ' + mazeSecrets[bonus][1] + '　' + mazeSecrets[bonus][2] + '</p>' : '') +
      '<p class="tHelp">每秒蓄力 7%，击杀 +4%，精准闪避 +13%。满能量按 F，或交给小队自动释放。' +
      '充能可带到下一场。</p>' +
      (can ? '' : '<p class="gold">战斗时可切换自动合击，清场并领完奖励后可以换队。</p>') +
      (invites.length ? '<details class="tInvite"><summary>★ 邀请往届冠军 · 每局限一位</summary>' +
        '<div class="tBench">' + invites.map((id) => showGuest(id, true)).join('') + '</div></details>' : '') +
      (bench.length
        ? '<div class="line"><b>候补 · ' + bench.length + '</b><small class="cy">' +
          (can ? '点一只替换 ' + (slot + 1) + ' 号位' : '本局已收编') +
          '</small></div>' + bar + '<div class="tBench">' +
          bench.filter((id) => visible(id, filter)).map((id) => showGuest(id)).join('') + '</div>'
        : '<p class="tHelp">清场收编新怪物。前往地图 ★ 擂台三连胜，还能招募本区首领。</p>') +
      mazeSecretHints() + row(btn('back', intro ? '带队出发' : '返回', 0, 'primary')),
    true, true,
  );
  dlg.dataset.teamSlot = slot;
  dlg.dataset.teamFilter = filter;
  c.fresh = 0;
  mazeCrewButton();
  mazeSave();
}
function mazeCrewButton() {
  const c = r.crew;
  const el = $('mCrewBtn');
  const portraits = c.team.map((id) => monsterHTML(mazeGuest(id).sprite)).join('');
  el.innerHTML = (portraits || '<i>♞</i>') + '<span class="tText">小队 B</span>';
  el.classList.toggle('fresh', !!c.fresh);
  el.title = '怪物小队 B　' + c.team.map((id) => mazeGuest(id).name).join(' · ') +
    (c.fresh ? '　新增 ' + c.fresh + ' 名' : '');
}
function mazeCrewSwap(id, slot) {
  const c = r.crew;
  if (!mazeCrewCanSwap() || !c.owned.includes(id) || c.team.includes(id) || ![0, 1].includes(slot)) return;
  c.team[slot] = id;
  SFX.equip();
  mazeRefresh();
  mazeCrewUI(1 - slot, false, Number(dlg.dataset.teamFilter));
}
function mazeCrewInvite(id, yes = false) {
  const c = r.crew, slot = Number(dlg.dataset.teamSlot);
  if (!mazeCrewCanSwap() || c.invited != null || !c.team.length ||
      c.owned.includes(id) || meta.riftCrowns?.[id - mazeCrownBase + 1] == null) return;
  const b = mazeGuest(id);
  if (!yes) {
    stack.push(() => mazeCrewUI(slot));
    show('mInvite', '邀请往届冠军', '<div class="rHead">' + monsterHTML(b.sprite) +
      '<div><b>' + b.name + ' · ' + b.move + '</b><p>' + b.desc + '</p></div></div>' +
      '<p>本局只可邀请一位往届冠军。加入后可自由换下，其他首领仍可通过擂台获得。</p>' +
      row(btn('back', '返回'), btn('mInviteYes', '邀请到 ' + (slot + 1) + ' 号位', id, 'primary')));
    return;
  }
  stack.pop();
  c.invited = id;
  c.owned.unshift(id);
  mazeCrewSwap(id, slot);
}
