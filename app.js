/* 界面与流程：主菜单 / 征战地图 / 卡组 / 对战 / 奖励 / 设置 */
(function () {
  'use strict';
  const E = Engine;
  const ROWI = { inf: '🛡️', arc: '🏹', sie: '💣' };
  const RN = E.ROW_NAME;
  const KEY = 'sgq_save_v1';
  const app = document.getElementById('app');
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------------- 存档 ---------------- */
  function starterDeck() { return Object.assign({}, STARTER); }
  function defaultSave() {
    return { v: 1, collection: starterDeck(), leaders: ['liubei'], deck: { leader: 'liubei', cards: starterDeck() },
      campaign: { idx: 0 }, cleared: {}, stats: { wins: 0, losses: 0, clears: 0 } };
  }
  function sanitize(o) {
    const d = defaultSave();
    if (!o || typeof o !== 'object') return d;
    const col = {};
    Object.keys(o.collection || {}).forEach((k) => { if (CARDS[k] && !CARDS[k].hidden && Number.isInteger(o.collection[k]) && o.collection[k] > 0) col[k] = Math.min(o.collection[k], 9); });
    if (!Object.keys(col).length) return d;
    const leaders = (o.leaders || []).filter((l) => LEADERS[l] && LEADERS[l].faction === 'shu');
    if (!leaders.includes('liubei')) leaders.unshift('liubei');
    const cards = {};
    Object.keys((o.deck && o.deck.cards) || {}).forEach((k) => { if (col[k]) cards[k] = Math.min(o.deck.cards[k] | 0, col[k]); });
    const cleared = {};
    Object.keys(o.cleared || {}).forEach((c) => { if (CITIES.some((x) => x.id === c) && Array.isArray(o.cleared[c])) cleared[c] = o.cleared[c].filter((x) => typeof x === 'string'); });
    return {
      v: 1, collection: col, leaders,
      deck: { leader: leaders.includes(o.deck && o.deck.leader) ? o.deck.leader : 'liubei', cards: Object.keys(cards).length ? cards : starterDeck() },
      campaign: { idx: Math.max(0, Math.min(CITIES.length - 1, (o.campaign && o.campaign.idx) | 0)) },
      cleared, stats: Object.assign(d.stats, o.stats || {}),
    };
  }
  function load() { try { return sanitize(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return defaultSave(); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('存档失败（存储已满或被禁用）'); } }
  let S = load();

  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1800); }

  /* ---------------- 工具 ---------------- */
  function tags(d) {
    if (d.type === 'special') return { weather: '天时', clear: '天时', horn: '战鼓', decoy: '计谋', scorch: '计谋', immune: '计谋', seal: '宝物' }[d.effect];
    const t = [];
    if (d.hero) t.push('名将'); if (d.bond) t.push('结义'); if (d.muster) t.push('招募'); if (d.morale) t.push('士气');
    if (d.spy) t.push('反间'); if (d.medic) t.push('救援'); if (d.row === 'agile') t.push('敏捷');
    if ((d.aura || d.on || d.solo || d.onLose) && d.hero) t.push('专属');
    return t.join(' ');
  }
  function rowIcon(d) { return d.type === 'special' ? '✨' : d.row === 'agile' ? '🛡️🏹' : ROWI[d.row]; }
  function cardDesc(d) {
    if (d.type === 'special') return `【${d.name}】${d.text}`;
    return `【${d.name}】${d.row === 'agile' ? '步/弓' : RN[d.row]} ${d.power}点 · ${d.text}`;
  }
  function handCardH(inst, attrs, cls) {
    const d = CARDS[inst.id];
    const c = d.type === 'special' ? 'sp' : d.faction;
    return `<div class="hc ${c} ${d.hero ? 'hero' : ''} ${cls || ''}" ${attrs || ''}>` +
      `<div class="pw">${d.type === 'special' ? '✨' : d.power}</div><div class="rwi">${d.type === 'special' ? '' : rowIcon(d)}</div>` +
      `<div class="nm">${d.name}</div><div class="tg">${tags(d)}</div></div>`;
  }
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(4 - n); }
  const owned = (id) => S.collection[id] || 0;
  const maxCopies = (id) => (CARDS[id].hero ? 1 : Math.min(3, owned(id)));

  function expandDeck(cards) { const a = []; Object.keys(cards).forEach((id) => { for (let i = 0; i < cards[id]; i++) a.push(id); }); return a; }
  function validDeck(cards) {
    const ids = expandDeck(cards);
    const units = ids.filter((i) => CARDS[i].type === 'unit').length, sp = ids.length - units;
    if (units < 22) return `单位卡不足 22 张（现在 ${units}）`;
    if (sp > 10) return `特殊卡最多 10 张（现在 ${sp}）`;
    return '';
  }

  /* ---------------- 主菜单 ---------------- */
  function menu() {
    stopBattle();
    const st = S.stats;
    app.innerHTML = `<div class="scr">
      <div class="title"><h1>三国昆特</h1><p>蜀汉北伐 · 测试版 v0.1</p></div>
      <div class="menu">
        <button class="pri" data-act="go-map">⚔️ 征战（第 ${S.campaign.idx + 1} / ${CITIES.length} 城：${CITIES[S.campaign.idx].name}）</button>
        <button data-act="go-deck">🃏 卡组与收藏</button>
        <button data-act="go-set">⚙️ 设置 / 存档备份</button>
      </div>
      <p class="dim" style="text-align:center">胜 ${st.wins} · 负 ${st.losses} · 通关 ${st.clears} 次</p>
      <div class="card-box dim">玩法：三局两胜，双方轮流出一张牌或放弃。点数高的一方赢下该小局。手牌不会自动补充，要想清楚什么时候放弃。</div>
    </div>`;
  }

  /* ---------------- 征战地图 ---------------- */
  function mapScreen() {
    const idx = S.campaign.idx;
    const err = validDeck(S.deck.cards);
    app.innerHTML = `<div class="top"><button data-act="go-menu">‹</button><h2>征战地图</h2></div><div class="scr">
      <p class="dim">从新野一路北上。中途败一场，本次征战结束，从新野重来；已解锁的卡牌保留。</p>
      ${CITIES.map((c, i) => {
        const cls = i < idx ? 'cleared' : i === idx ? 'cur' : 'lock';
        const claimed = S.cleared[c.id] || [];
        return `<div class="city ${cls}"><div class="no">${i < idx ? '✓' : i + 1}</div>
          <div class="info"><b>${c.name}</b> <span class="dim">守将 ${c.title}</span> <span class="stars">${stars(c.diff)}</span>
          <div class="dim">${c.intro}</div>
          <div class="rw">专属奖励：${c.rewards.map((r) => { const n = rewardName(r); return claimed.includes(r) ? `<s>${n}</s>` : n; }).join(' / ')}（三选一）</div></div>
          ${i === idx ? '<button class="pri" data-act="fight">出战</button>' : ''}</div>`;
      }).join('')}
      ${err ? `<p class="bad">⚠️ 卡组不合法：${err}。请先去「卡组」调整。</p>` : ''}
      <button data-act="go-deck">🃏 调整卡组</button>
    </div>`;
  }
  function rewardName(r) { return r.startsWith('L:') ? '主公·' + LEADERS[r.slice(2)].name : CARDS[r].name; }

  /* ---------------- 卡组编辑 ---------------- */
  function deckScreen(keep) {
    const sc = keep ? ($('.scr') || {}).scrollTop : 0;
    const dc = S.deck.cards, err = validDeck(dc);
    const ids = Object.keys(CARDS).filter((id) => owned(id) > 0 && ['shu', 'neutral'].includes(CARDS[id].faction));
    const order = (a, b) => (CARDS[a].type === 'unit' ? 0 : 1) - (CARDS[b].type === 'unit' ? 0 : 1) ||
      String(CARDS[a].row).localeCompare(String(CARDS[b].row)) || (CARDS[b].power || 0) - (CARDS[a].power || 0);
    ids.sort(order);
    const ids2 = expandDeck(dc), units = ids2.filter((i) => CARDS[i].type === 'unit').length;
    app.innerHTML = `<div class="top"><button data-act="go-menu">‹</button><h2>卡组与收藏</h2></div><div class="scr">
      <div class="sum">单位 <b class="${units >= 22 ? 'ok' : 'bad'}">${units}</b>/22+ · 特殊 <b class="${ids2.length - units <= 10 ? 'ok' : 'bad'}">${ids2.length - units}</b>/10
        ${err ? `<span class="bad"> · ${err}</span>` : '<span class="ok"> · 合法 ✓</span>'}</div>
      <div class="card-box"><b>主公</b>（每场可用一次）<div class="sel-leader" style="margin-top:8px;flex-wrap:wrap">
        ${S.leaders.map((l) => `<button class="${S.deck.leader === l ? 'on' : ''}" data-act="leader" data-id="${l}">${LEADERS[l].name}<br><small>${LEADERS[l].skill}：${LEADERS[l].text}</small></button>`).join('')}
      </div></div>
      ${ids.map((id) => {
        const d = CARDS[id], q = dc[id] || 0;
        return `<div class="dk ${d.faction}"><div class="n"><b>${d.name}</b> <span style="display:inline">${d.type === 'unit' ? (d.row === 'agile' ? '步/弓' : RN[d.row]) + ' ' + d.power : '特殊'} · ${tags(d) || '普通'}</span><span>${d.text}</span></div>
          <button data-act="dm" data-id="${id}">−</button><div class="q">${q}/${maxCopies(id)}</div><button data-act="dp" data-id="${id}">+</button></div>`;
      }).join('')}
    </div>`;
    if (keep) $('.scr').scrollTop = sc;
  }

  /* ---------------- 对战 ---------------- */
  let B = null;
  function stopBattle() { if (B && B.timer) clearTimeout(B.timer); B = null; }

  function startBattle() {
    const err = validDeck(S.deck.cards);
    if (err) { toast('卡组不合法：' + err); return; }
    const idx = S.campaign.idx, city = CITIES[idx];
    const st = E.newGame({ factions: ['shu', 'wei'], leaders: [S.deck.leader, city.leader], decks: [expandDeck(S.deck.cards), city.deck.slice()], names: ['你', city.title] });
    E.mulligan(st, 1, []);
    B = { st, city, idx, sel: null, mode: null, passConfirm: false, handScroll: 0, seen: 0, overlay: null, mull: [], timer: null, info: '' };
    renderMull();
  }

  function renderMull() {
    const st = B.st;
    app.innerHTML = `<div class="top"><button data-act="retreat">‹</button><h2>对阵 ${B.city.title}（${B.city.name}）</h2></div>
      <div class="scr"><div class="card-box"><b>调度手牌</b><p class="dim">最多可以换掉 2 张。点选要换的牌，再点「完成」。</p>
      <div class="info" style="border-radius:6px;margin:6px 0">${B.info || '点选任意手牌可查看说明。'}</div>
      <div class="hands">${st.players[0].hand.map((c) => handCardH(c, `data-act="mull" data-uid="${c.uid}"`, B.mull.includes(c.uid) ? 'sel' : '')).join('')}</div></div>
      <button class="pri" data-act="mull-ok">完成（换 ${B.mull.length} 张）</button></div>`;
  }

  function chipHtml(p, row, u) {
    const d = CARDS[u.id], pw = E.unitPower(B.st, p, row, u);
    const base = d.power;
    const cls = u.decoy ? 'neutral' : d.faction === 'neutral' ? 'neutral' : d.faction;
    const mv = !d.hero && !u.decoy ? (pw > base ? 'up' : pw < base ? 'down' : '') : '';
    const pick = B.mode === 'decoy' && p === 0 && !u.decoy && !d.hero ? 'pick' : '';
    return `<div class="chip ${cls} ${d.hero ? 'hero' : ''} ${mv} ${pick}" data-act="${pick ? 'decoy-t' : 'chip'}" data-uid="${u.uid}" data-p="${p}" data-row="${row}"><b>${pw}</b>${u.decoy ? '草人' : d.name}</div>`;
  }
  function rowHtml(p, row) {
    const st = B.st, P = st.players[p];
    const flags = (P.horn[row] ? '🥁' : '') + (P.immune[row] ? '🔰' : '');
    return `<div class="row ${st.weather[row] ? 'wthr' : ''}"><div class="lb">${ROWI[row]}<br>${RN[row]}</div>
      <div class="sc">${E.rowScore(st, p, row)}</div><div class="cs">${P.rows[row].map((u) => chipHtml(p, row, u)).join('')}</div>${flags ? `<div class="flag">${flags}</div>` : ''}</div>`;
  }
  const lifeStr = (n) => '❤'.repeat(Math.max(0, n)) + '🖤'.repeat(Math.max(0, 2 - n));

  function render() {
    if (!B) return;
    const st = B.st, me = st.players[0], op = st.players[1];
    const myTurn = st.phase === 'play' && st.turn === 0 && !me.passed;
    const wt = ['inf', 'arc', 'sie'].filter((r) => st.weather[r]).map((r) => ({ inf: '❄️寒冬', arc: '🌫️大雾', sie: '🌧️暴雨' }[r]));
    const L0 = LEADERS[me.leader], L1 = LEADERS[op.leader];
    const waitBtn = myTurn
      ? `<button data-act="wait" ${E.canWait(st, 0) ? '' : 'disabled'} title="跳过本回合，不消耗手牌（每小局限 1 次）">${me.waited ? '已观望' : '观望'}</button>`
      : '';
    const passBtn = myTurn
      ? (B.passConfirm ? '<button class="pri" style="background:#b8442f;border-color:#ff9c8c" data-act="pass-ok">确认跳过</button>' : '<button class="danger" data-act="pass">跳过本局</button>')
      : '';
    // 操作栏
    let bar = '', sel = null;
    if (B.sel) sel = me.hand.find((c) => c.uid === B.sel);
    if (!myTurn) bar = `<span class="dim">${st.phase === 'over' ? '战斗结束' : me.passed ? '你已跳过，等待对手…' : '对手思考中…'}</span>`;
    else if (sel) {
      const d = CARDS[sel.id];
      if (d.type === 'unit' && d.row === 'agile') bar = d.rows.map((r) => `<button class="pri" data-act="play" data-row="${r}">放${RN[r]}排</button>`).join('');
      else if (d.effect === 'horn' || d.effect === 'immune') bar = ['inf', 'arc', 'sie'].map((r) => `<button class="pri" data-act="play" data-row="${r}">${RN[r]}排</button>`).join('');
      else if (d.effect === 'decoy') bar = B.mode === 'decoy' ? '<span class="dim">点击己方场上闪烁的单位</span>' : '<button class="pri" data-act="decoy-start">选择收回的单位</button>';
      else bar = '<button class="pri" data-act="play">打出</button>';
      bar += '<button data-act="cancel">取消</button>';
    } else bar = '<span class="dim">选牌出牌 / 观望(跳过本回合)</span>';
    if (myTurn) bar += `<span class="sp"></span>${waitBtn}${passBtn}`;

    const prevHand = $('.hand');
    if (prevHand) B.handScroll = prevHand.scrollLeft;

    const lastLogs = st.log.slice(-2).join('<br>');
    app.innerHTML = `<div class="bt">
      <div class="hud"><button data-act="retreat" title="撤退">‹</button><span class="nm">${op.faction === 'wei' ? '魏' : '蜀'}·${st.names[1]}</span><span class="lives">${lifeStr(op.lives)}</span>
        <span class="dim">手牌 ${op.hand.length}${op.passed ? ' · 已跳过' : ''}</span><span class="sp"></span>
        <span class="dim">主公 ${L1.name}${op.leaderUsed ? '(已用)' : ''}</span><span class="total">${E.score(st, 1)}</span></div>
      <div class="rows">
        ${['sie', 'arc', 'inf'].map((r) => rowHtml(1, r)).join('')}
        <div class="mid"><span class="wt">${wt.length ? '天时：' + wt.join(' ') : '天时：晴'}</span><span class="dim">第 ${st.round} 局 · 本局 ${E.score(st, 0)} : ${E.score(st, 1)}</span></div>
        ${['inf', 'arc', 'sie'].map((r) => rowHtml(0, r)).join('')}
      </div>
      <div class="hud"><span class="nm">蜀·你</span><span class="lives">${lifeStr(me.lives)}</span><span class="dim">手牌 ${me.hand.length}${me.passed ? ' · 已跳过' : ''}</span><span class="sp"></span>
        <button data-act="leader" ${myTurn && E.leaderUsable(st, 0) ? '' : 'disabled'}>${L0.name}·${L0.skill}${me.leaderUsed ? '(已用)' : ''}</button>
        <span class="total">${E.score(st, 0)}</span></div>
      <div class="logs">${lastLogs}</div>
      <div class="info">${B.info || '点击场上单位可查看说明；手牌可滚轮或拖动查看。'}</div>
      <div class="bar">${bar}</div>
      <div class="hand">${me.hand.map((c) => handCardH(c, `data-act="sel" data-uid="${c.uid}"`, c.uid === B.sel ? 'sel' : '')).join('') || '<span class="dim">没有手牌了</span>'}</div>
    </div>${B.overlay || ''}`;
    const nh = $('.hand');
    if (nh) nh.scrollLeft = B.handScroll || 0;
  }

  function afterAct() {
    const st = B.st;
    B.sel = null; B.mode = null; B.passConfirm = false;
    render();
    if (st.roundHistory.length > B.seen) { showRoundOverlay(); return; }
    tick();
  }
  function showRoundOverlay() {
    const st = B.st, h = st.roundHistory[st.roundHistory.length - 1];
    B.seen = st.roundHistory.length;
    const over = st.phase === 'over';
    const txt = h.w === -1 ? '平局' : h.w === 0 ? '你赢下本局！' : '本局败北';
    B.overlay = `<div class="ov"><div class="box"><div class="res">第 ${h.round} 局 · ${txt}</div>
      <div class="big-score"><span>${h.s[0]}</span><span class="dim">:</span><span>${h.s[1]}</span></div>
      <div class="dim" style="text-align:center">你 ${lifeStr(st.players[0].lives)}　对手 ${lifeStr(st.players[1].lives)}</div>
      ${over ? `<div class="res">${st.winner === 0 ? '🏆 你赢得了这场战斗！' : st.winner === 1 ? '💀 你输掉了这场战斗' : '双方同归于尽'}</div>` : ''}
      <button class="pri" data-act="${over ? 'end-battle' : 'next-round'}">${over ? '继续' : '下一局'}</button></div></div>`;
    render();
  }
  function tick() {
    if (!B) return;
    const st = B.st;
    if (st.phase !== 'play' || st.turn !== 1 || B.overlay) return;
    clearTimeout(B.timer);
    const mine = B;
    B.timer = setTimeout(() => {
      if (B !== mine || !B || B.overlay || st.phase !== 'play' || st.turn !== 1) return;
      const a = AI.choose(st, 1, B.city.ai);
      const r = E.exec(st, 1, a);
      if (!r.ok) E.pass(st, 1);
      afterAct();
    }, 1000);
  }

  function human(action) {
    if (!B || B.overlay) return;
    const r = E.exec(B.st, 0, action);
    if (!r.ok) { toast(r.error); return; }
    B.info = '';
    afterAct();
  }

  function endBattle() {
    const st = B.st, idx = B.idx;
    const win = st.winner === 0;
    stopBattle();
    if (win) {
      S.stats.wins++; save();
      rewardScreen(idx);
    } else {
      S.stats.losses++; S.campaign.idx = 0; save();
      app.innerHTML = `<div class="scr"><div class="title"><h1 style="font-size:34px">征战失败</h1><p>兵败 ${CITIES[idx].name}。已解锁的卡牌依然保留。</p></div>
        <div class="menu"><button class="pri" data-act="go-map">重整旗鼓</button><button data-act="go-deck">调整卡组</button></div></div>`;
    }
  }

  /* ---------------- 奖励 ---------------- */
  function rewardScreen(idx) {
    const c = CITIES[idx], claimed = S.cleared[c.id] || [];
    const avail = c.rewards.filter((r) => !claimed.includes(r));
    if (!avail.length) { toast('该城奖励已全部获得'); advanceCampaign(idx); return; }
    app.innerHTML = `<div class="top"><h2>攻克 ${c.name}！</h2></div><div class="scr">
      <p class="res">选择一项专属奖励，永久加入收藏</p>
      ${avail.map((r) => {
        if (r.startsWith('L:')) { const L = LEADERS[r.slice(2)]; return `<div class="dk shu"><div class="n"><b>主公 · ${L.name}</b><span>${L.skill}：${L.text}</span></div><button class="pri" data-act="claim" data-id="${r}">选择</button></div>`; }
        const d = CARDS[r];
        return `<div class="dk ${d.faction}"><div class="n"><b>${d.name}</b> <span style="display:inline">${d.type === 'unit' ? (d.row === 'agile' ? '步/弓' : RN[d.row]) + ' ' + d.power : '特殊'}</span><span>${d.text}</span></div><button class="pri" data-act="claim" data-id="${r}">选择</button></div>`;
      }).join('')}
      <p class="dim">没选的奖励，下次再攻克这座城时还能拿。</p></div>`;
    B = null; rewardScreen.idx = idx;
  }
  function claim(r) {
    const idx = rewardScreen.idx, c = CITIES[idx];
    if (r.startsWith('L:')) { const l = r.slice(2); if (!S.leaders.includes(l)) S.leaders.push(l); }
    else S.collection[r] = (S.collection[r] || 0) + (CARDS[r].copies || 1);
    (S.cleared[c.id] = S.cleared[c.id] || []).push(r);
    toast('获得：' + rewardName(r));
    advanceCampaign(idx);
  }
  function advanceCampaign(idx) {
    if (idx + 1 >= CITIES.length) {
      S.campaign.idx = 0; S.stats.clears++; save();
      app.innerHTML = `<div class="scr"><div class="title"><h1 style="font-size:34px">🏆 天下归一</h1><p>你攻克了洛阳，完成北伐！<br>（通关 ${S.stats.clears} 次）</p></div>
        <div class="menu"><button class="pri" data-act="go-deck">看看新收藏，重新组牌</button><button data-act="go-menu">返回主菜单</button></div></div>`;
    } else { S.campaign.idx = idx + 1; save(); mapScreen(); }
  }

  /* ---------------- 设置 ---------------- */
  function exportCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
  function settingsScreen() {
    app.innerHTML = `<div class="top"><button data-act="go-menu">‹</button><h2>设置 / 存档</h2></div><div class="scr">
      <div class="card-box"><b>导出存档</b><p class="dim">复制下面这段文字保存到备忘录。换手机或数据丢失时可以导入。</p>
        <textarea id="exp" readonly>${exportCode()}</textarea><button data-act="copy">复制</button></div>
      <div class="card-box"><b>导入存档</b><textarea id="imp" placeholder="把备份文字粘贴到这里"></textarea><button data-act="import">导入（会覆盖当前存档）</button></div>
      <div class="card-box"><b>⚠️ iPhone 提示</b><p class="dim">请用 Safari 打开，点分享 → 「添加到主屏幕」后再玩。直接在 Safari 里玩，网站数据可能在长期不用后被清除。定期导出备份最稳妥。</p></div>
      <button class="danger" data-act="reset">清空所有进度</button></div>`;
  }

  /* ---------------- 手牌滚轮与鼠标拖动（电脑端） ---------------- */
  let drag = null, suppressClick = false;
  app.addEventListener('wheel', (ev) => {
    const h = ev.target.closest('.hand');
    if (!h) return;
    if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
      h.scrollLeft += ev.deltaY;
      ev.preventDefault();
    }
  }, { passive: false });
  app.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    const h = ev.target.closest('.hand');
    if (!h) return;
    drag = { h, x: ev.clientX, left: h.scrollLeft, moved: false };
  });
  window.addEventListener('mousemove', (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; drag.h.classList.add('dragging'); }
    if (drag.moved) { drag.h.scrollLeft = drag.left - dx; ev.preventDefault(); }
  });
  window.addEventListener('mouseup', () => {
    if (!drag) return;
    drag.h.classList.remove('dragging');
    if (drag.moved) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); }
    drag = null;
  });

  /* ---------------- 事件 ---------------- */
  app.addEventListener('click', (ev) => {
    if (suppressClick) return;
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    switch (a) {
      case 'go-menu': menu(); break;
      case 'go-map': mapScreen(); break;
      case 'go-deck': deckScreen(); break;
      case 'go-set': settingsScreen(); break;
      case 'fight': startBattle(); break;
      case 'leader': if (el.closest('.sel-leader')) { S.deck.leader = id; save(); deckScreen(true); } else human({ type: 'leader' }); break;
      case 'dp': { const q = S.deck.cards[id] || 0; if (q < maxCopies(id)) { S.deck.cards[id] = q + 1; save(); deckScreen(true); } break; }
      case 'dm': { const q = S.deck.cards[id] || 0; if (q > 0) { if (q === 1) delete S.deck.cards[id]; else S.deck.cards[id] = q - 1; save(); deckScreen(true); } break; }
      case 'mull': { const u = +el.dataset.uid, i = B.mull.indexOf(u); const c = B.st.players[0].hand.find((x) => x.uid === u); if (c) B.info = cardDesc(CARDS[c.id]); if (i >= 0) B.mull.splice(i, 1); else if (B.mull.length < 2) B.mull.push(u); renderMull(); break; }
      case 'mull-ok': B.info = ''; E.mulligan(B.st, 0, B.mull); render(); tick(); break;
      case 'retreat': if (confirm('确定撤退返回地图吗？（本局进度不保留）')) { stopBattle(); mapScreen(); } break;
      case 'sel': if (!B || B.overlay) break; B.passConfirm = false; B.sel = B.sel === +el.dataset.uid ? null : +el.dataset.uid; B.mode = null;
        B.info = B.sel ? cardDesc(CARDS[B.st.players[0].hand.find((c) => c.uid === B.sel).id]) : ''; render(); break;
      case 'cancel': B.sel = null; B.mode = null; B.passConfirm = false; B.info = ''; render(); break;
      case 'play': human({ type: 'play', uid: B.sel, opt: { row: el.dataset.row } }); break;
      case 'decoy-start': {
        const hasTarget = E.ROWS.some((r) => B.st.players[0].rows[r].some((u) => !u.decoy && !CARDS[u.id].hero));
        if (!hasTarget) { toast('己方场上没有可收回的非名将单位'); break; }
        B.mode = 'decoy'; render(); break;
      }
      case 'decoy-t': human({ type: 'play', uid: B.sel, opt: { targetUid: +el.dataset.uid } }); break;
      case 'wait': human({ type: 'wait' }); break;
      case 'pass': if (!B || B.overlay) break; B.passConfirm = true; B.info = '再点一次「确认跳过」，本小局将不再出牌。'; render(); break;
      case 'pass-ok': human({ type: 'pass' }); break;
      case 'chip': { const p = +el.dataset.p, row = el.dataset.row, u = B.st.players[p].rows[row].find((x) => x.uid === +el.dataset.uid); if (u) { B.info = (u.decoy ? '【草人】0点。' : cardDesc(CARDS[u.id])); render(); } break; }
      case 'next-round': B.overlay = null; render(); tick(); break;
      case 'end-battle': endBattle(); break;
      case 'claim': claim(id); break;
      case 'copy': { const t = $('#exp'); t.select(); try { navigator.clipboard.writeText(t.value); } catch (e) { document.execCommand('copy'); } toast('已复制'); break; }
      case 'import': {
        try { const o = JSON.parse(decodeURIComponent(escape(atob($('#imp').value.trim())))); if (!o || !o.collection) throw 0; S = sanitize(o); save(); toast('导入成功'); menu(); }
        catch (e) { toast('导入失败：内容不正确'); } break;
      }
      case 'reset': if (confirm('确定清空所有进度吗？此操作不可恢复。')) { S = defaultSave(); save(); menu(); } break;
    }
  });

  menu();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__game = { get S() { return S; }, get B() { return B; } };
})();
