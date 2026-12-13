function mazeForgeLinks() {
  const f = r.forge;
  const label = f.rank ? mazeFrames[f.type][1] + ' ' + ['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'][f.rank] +
    (mazeLinked() ? ' · 共鸣' : '') : '核心改造';
  return row(
    btn('mForge', label + (mazeForgeReady() ? (f.rank ? ' ↑ 升阶' : ' · 免费选装') : '　V'), 0,
      mazeForgeReady() ? 'gold' : ''),
    f.crates ? btn('mCrate', '开芯片箱 ×' + f.crates, 0, 'active', !mazeCanModify()) : '',
  );
}
function mazeForgeUI(type = null, materials = []) {
  const f = r.forge;
  const rank = f.rank;
  if (type == null) type = rank ? f.type : [0,1,2,3,4].sort((a,b) => mazeFrameCount(b)-mazeFrameCount(a))[0];
  const upgrade = type === f.type;
  const n = upgrade && rank < 4 ? rank + 1 : Math.max(1, rank);
  const [tag, name, icon, color, effect, bonus] = mazeFrames[type];
  const tabs = mazeFrames.map(([group, title, sign, c], i) =>
    btn('mFrame', '<b style="color:' + c + '">' + sign + '</b><strong>' + title +
      '</strong><small>' + (f.type === i ? '已装 · ' : '') + group + ' ' + mazeFrameCount(i) + '</small>',
      i, 'fStyle' + (i === type ? ' chosen' : ''))).join('');
  const price = mazeFrameCost(type, materials.length);
  const lock = !mazeCanModify() ? '清场并领完奖励后可改造' :
    !mazeForgeOpen() ? '击败第一位精英后开放' :
    upgrade && rank === 4 ? '已达最高阶' :
    upgrade && mazeIndex() < mazeForgeGate[rank] ? '第 ' + mazeForgeGate[rank] + ' 区可升阶' : '';
  const grant = !rank ? '免费装配' : (upgrade ? '升至 ' + n + ' 阶' : '切换核心') + ' · ' + price + ' 金币';
  const optional = upgrade && !lock && r.reserve.length > 0;
  show('mForge', '核心改造 · ' + r.coins + ' 金币',
    '<p class="fTips">' +
      (rank ? '当前装配 ' + mazeFrames[f.type][1] + ' · ' + rank + ' 阶。切换需 90 金币，保留阶数。'
        : '选一个核心改变打法。首次免费，只能装配一个，之后按 V 或打开芯片面板可切换。') +
      '第 4、7、10 区开放升阶。</p>' +
      '<div class="fTabs">' + tabs + '</div>' +
      '<section class="fDetails" style="--glow:' + color + '"><h3>' + name +
        '　' + (upgrade && rank < 4 ? '升阶预览 · ' : '') + n + ' 阶</h3>' +
        (upgrade && rank < 4 ? '<p class="mut">当前　' + effect(rank) + '</p>' : '') +
        '<p>' + effect(n) + '</p><p class="' + (mazeFrameCount(type) >= 3 ? 'cy' : 'gold') +
        '">共鸣 · ' + tag + ' ' + mazeFrameCount(type) + ' / 3　' + bonus + '</p>' +
      '</section>' +
      (optional
        ? '<p class="fTips">可选拆解备用芯片，每枚抵 25% 费用，最多两枚。' +
          '<b class="pink"> 升阶会消耗选中的芯片。</b></p>' +
          '<div class="fParts">' + r.reserve.map((id, i) => btn('mPart',
             (materials.includes(id) ? '✓ ' : '') + mazeItems[id].name, i,
             materials.includes(id) ? 'chosen' : '', !materials.includes(id) && materials.length === 2)).join('') +
          '</div>' +
          (materials.length ? '<p class="pink">将拆解　' + materials.map(id => mazeItems[id].name).join('、') + '</p>' : '')
        : '') +
      row(btn('back', '返回'), btn('mInstall', lock || grant + (price > r.coins ? ' · 金币不足' : ''),
        type, 'primary', !!lock || price > r.coins)),
    true, true,
  );
  dlg.dataset.frame = type;
  dlg.dataset.parts = materials.join(',');
}
function mazeForgePick(k, v) {
  const type = Number(dlg.dataset.frame);
  const materials = dlg.dataset.parts.split(',').filter(Boolean);
  if (k === 'mPart') {
    const id = r.reserve[v];
    if (!id) return;
    const i = materials.indexOf(id);
    if (i >= 0) materials.splice(i, 1);
    else if (materials.length < 2) materials.push(id);
    const pos = dlg.querySelector('.fParts').scrollTop;
    mazeForgeUI(type, materials);
    dlg.querySelector('.fParts').scrollTop = pos;
  } else if (mazeInstall(type, materials)) {
    back();
    toast(r.report);
  }
}
