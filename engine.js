/* 对战规则引擎（纯逻辑，不碰界面）。状态是普通 JSON，可以 clone。 */
(function () {
  'use strict';
  const G = globalThis;
  const CARDS = G.CARDS, LEADERS = G.LEADERS;
  const ROWS = ['inf', 'arc', 'sie'];
  const ROW_NAME = { inf: '步兵', arc: '弓兵', sie: '器械' };
  let rng = Math.random;
  function setRng(f) { rng = f || Math.random; }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  const err = (m) => ({ ok: false, error: m });
  const OK = { ok: true };

  function log(st, m) { st.log.push(m); if (st.log.length > 80) st.log.shift(); }
  const pn = (st, p) => st.names[p];
  const mk = (st, id, owner) => ({ uid: st.nextUid++, id, owner });

  /* ---------- 新游戏 ---------- */
  function newGame(cfg) {
    const st = {
      players: [], weather: { inf: false, arc: false, sie: false }, turn: 0, round: 1,
      phase: 'mulligan', log: [], nextUid: 1, roundHistory: [], starter: 0, winner: null,
      mullDone: [false, false], names: cfg.names || ['玩家', '对手'],
    };
    for (let p = 0; p < 2; p++) {
      const P = {
        faction: cfg.factions[p], leader: cfg.leaders[p], leaderUsed: false,
        hand: [], deck: [], discard: [], rows: { inf: [], arc: [], sie: [] },
        passed: false, waited: false, lives: 2, horn: {}, immune: {}, seal: false, forcePass: false,
      };
      P.deck = shuffle(cfg.decks[p].map((id) => mk(st, id, p)));
      for (let i = 0; i < 10 && P.deck.length; i++) P.hand.push(P.deck.pop());
      st.players.push(P);
    }
    st.starter = rng() < 0.5 ? 0 : 1;
    return st;
  }

  function draw(st, p, n) {
    const P = st.players[p]; let c = 0;
    for (let i = 0; i < n; i++) if (P.deck.length) { P.hand.push(P.deck.pop()); c++; }
    return c;
  }

  function mulligan(st, p, uids) {
    if (st.phase !== 'mulligan' || st.mullDone[p]) return err('不能调度');
    const P = st.players[p];
    uids = (uids || []).slice(0, 2);
    let n = 0;
    uids.forEach((u) => {
      const i = P.hand.findIndex((c) => c.uid === u);
      if (i >= 0) { P.deck.push(P.hand.splice(i, 1)[0]); n++; }
    });
    shuffle(P.deck); draw(st, p, n);
    st.mullDone[p] = true;
    if (st.mullDone[0] && st.mullDone[1]) {
      st.phase = 'play'; st.turn = st.starter;
      log(st, `第 1 局开始，${pn(st, st.turn)}先手。`);
      autoSkip(st);
    }
    return OK;
  }

  /* ---------- 点数计算 ---------- */
  function unitPower(st, p, row, inst) {
    if (inst.decoy) return 0;
    const d = CARDS[inst.id], P = st.players[p], list = P.rows[row];
    if (d.hero) { let v = d.power; if (d.solo && list.length === 1) v *= 2; return v; }
    let v = d.power;
    if (st.weather[row] && !P.immune[row]) v = Math.min(v, 1);
    if (d.bond) v *= list.filter((x) => x.id === inst.id).length;
    v += list.filter((x) => x !== inst && !x.decoy && (CARDS[x.id].morale || CARDS[x.id].aura)).length;
    if (P.horn[row]) v *= 2;
    return v;
  }
  function rowScore(st, p, row) { return st.players[p].rows[row].reduce((s, u) => s + unitPower(st, p, row, u), 0); }
  function score(st, p) { return ROWS.reduce((s, r) => s + rowScore(st, p, r), 0); }

  /* ---------- 效果 ---------- */
  function destroy(st, targets) {
    const list = [];
    targets.forEach(([p, row]) => st.players[p].rows[row].forEach((u) => {
      if (u.decoy || CARDS[u.id].hero) return;
      list.push({ p, row, u, v: unitPower(st, p, row, u) });
    }));
    if (!list.length) return [];
    const max = Math.max.apply(null, list.map((x) => x.v));
    if (max <= 0) return [];
    const dead = list.filter((x) => x.v === max);
    dead.forEach((x) => {
      const arr = st.players[x.p].rows[x.row];
      arr.splice(arr.indexOf(x.u), 1);
      st.players[x.u.owner].discard.push(x.u);
      log(st, `【${CARDS[x.u.id].name}】被消灭。`);
    });
    return dead;
  }

  function applyWeather(st, row) { st.weather[row] = true; log(st, `天时：${ROW_NAME[row]}排受到压制。`); }
  function clearWeather(st) { st.weather = { inf: false, arc: false, sie: false }; log(st, '天时被清除。'); }

  function playFromDeck(st, p, allowClear) {
    const P = st.players[p];
    const cand = P.deck.filter((c) => { const d = CARDS[c.id]; return d.effect === 'weather' || (allowClear && d.effect === 'clear'); });
    if (!cand.length) return false;
    const opp = 1 - p;
    let best = null, bv = -1e9;
    cand.forEach((c) => {
      const d = CARDS[c.id]; let v;
      if (d.effect === 'weather') v = rowScore(st, opp, d.row) - rowScore(st, p, d.row);
      else v = Object.keys(st.weather).filter((r) => st.weather[r]).length ? 0 : -50;
      if (v > bv) { bv = v; best = c; }
    });
    P.deck.splice(P.deck.indexOf(best), 1);
    const d = CARDS[best.id];
    log(st, `${pn(st, p)}从牌库打出【${d.name}】。`);
    if (d.effect === 'weather') applyWeather(st, d.row); else clearWeather(st);
    P.discard.push(best);
    return true;
  }

  function reviveBest(st, p, depth) {
    const P = st.players[p];
    const cand = P.discard.filter((c) => { const x = CARDS[c.id]; return x.type === 'unit' && !x.hero && !c.decoy; });
    if (!cand.length) return false;
    cand.sort((a, b) => CARDS[b.id].power - CARDS[a.id].power);
    const c = cand[0], d = CARDS[c.id];
    P.discard.splice(P.discard.indexOf(c), 1);
    const row = d.row === 'agile' ? d.rows[0] : d.row;
    log(st, `${pn(st, p)}复活了【${d.name}】。`);
    placeUnit(st, p, c, row, d.spy ? 1 - p : p, depth);
    return true;
  }

  function placeUnit(st, owner, inst, row, side, depth) {
    const d = CARDS[inst.id], S = st.players[side], O = st.players[owner];
    S.rows[row].push(inst);
    if (d.muster && depth === 0) {
      const grp = O.deck.filter((c) => CARDS[c.id].muster === d.muster);
      grp.forEach((c) => { O.deck.splice(O.deck.indexOf(c), 1); S.rows[row].push(c); });
      if (grp.length) log(st, `招募：又打出 ${grp.length} 张【${d.name}】。`);
    }
    if (d.spy) { const n = draw(st, owner, d.spyDraw || 2); log(st, `${pn(st, owner)}反间成功，抽 ${n} 张牌。`); }
    if (d.medic && depth < 3) reviveBest(st, owner, depth + 1);
    switch (d.on) {
      case 'zhangfei': { const opp = 1 - owner; if (rowScore(st, opp, 'inf') >= 10) destroy(st, [[opp, 'inf']]); break; }
      case 'draw': draw(st, owner, 1); break;
      case 'weatherDeck': playFromDeck(st, owner, false); break;
      case 'lubu': O.forcePass = true; break;
    }
  }

  /* ---------- 回合推进 ---------- */
  function advance(st, p) {
    if (st.phase !== 'play') return;
    if (st.players[0].passed && st.players[1].passed) { endRound(st); return; }
    const o = 1 - p;
    st.turn = st.players[o].passed ? p : o;
    autoSkip(st);
  }
  function autoSkip(st) {
    if (st.phase !== 'play') return;
    const p = st.turn, P = st.players[p];
    if (P.passed) { advance(st, p); return; }
    if (P.forcePass) { P.forcePass = false; log(st, `${pn(st, p)}被迫放弃（无双）。`); doPass(st, p); return; }
    if (P.hand.length === 0 && P.leaderUsed) doPass(st, p);
  }
  function doPass(st, p) {
    st.players[p].passed = true;
    log(st, `${pn(st, p)}放弃。`);
    advance(st, p);
  }

  function endRound(st) {
    const s = [score(st, 0), score(st, 1)];
    const tw = (P) => P.faction === 'wei' || P.seal;
    let w;
    if (s[0] > s[1]) w = 0; else if (s[1] > s[0]) w = 1;
    else {
      const a = tw(st.players[0]), b = tw(st.players[1]);
      w = a && !b ? 0 : b && !a ? 1 : -1;
    }
    const losers = w === -1 ? [0, 1] : [1 - w];
    losers.forEach((p) => {
      st.players[p].lives--;
      const P = st.players[p];
      ROWS.forEach((r) => P.rows[r].forEach((u) => { if (!u.decoy && CARDS[u.id].onLose === 'draw') draw(st, p, 1); }));
    });
    if (w >= 0 && st.players[w].faction === 'shu') draw(st, w, 1);
    st.roundHistory.push({ s, w, round: st.round });
    log(st, `第 ${st.round} 局：${s[0]} : ${s[1]}，${w === -1 ? '平局' : pn(st, w) + '获胜'}。`);
    for (let p = 0; p < 2; p++) {
      const P = st.players[p];
      ROWS.forEach((r) => { P.rows[r].forEach((u) => { if (!u.decoy) st.players[u.owner].discard.push(u); }); P.rows[r] = []; });
      P.horn = {}; P.immune = {}; P.seal = false; P.passed = false; P.waited = false; P.forcePass = false;
    }
    st.weather = { inf: false, arc: false, sie: false };
    const dead = st.players.map((P) => P.lives <= 0);
    if (dead[0] || dead[1]) {
      st.phase = 'over';
      st.winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0;
      log(st, st.winner === -1 ? '双方同归于尽，平局。' : `${pn(st, st.winner)}赢得整场战斗！`);
      return;
    }
    st.round++;
    st.starter = w === -1 ? 1 - st.starter : 1 - w;
    st.turn = st.starter;
    autoSkip(st);
  }

  /* ---------- 玩家动作 ---------- */
  function playCard(st, p, uid, opt) {
    opt = opt || {};
    if (st.phase !== 'play' || st.turn !== p) return err('现在不是你的回合');
    const P = st.players[p];
    const i = P.hand.findIndex((c) => c.uid === uid);
    if (i < 0) return err('手牌里没有这张牌');
    const inst = P.hand[i], d = CARDS[inst.id];
    if (d.type === 'unit') {
      let row = d.row;
      if (row === 'agile') { row = opt.row; if (!d.rows.includes(row)) return err('请选择要放的排'); }
      P.hand.splice(i, 1);
      log(st, `${pn(st, p)}打出【${d.name}】。`);
      placeUnit(st, p, inst, row, d.spy ? 1 - p : p, 0);
    } else {
      if ((d.effect === 'horn' || d.effect === 'immune') && !ROWS.includes(opt.row)) return err('请选择一排');
      let tgt = null, ti = -1, trow = null;
      if (d.effect === 'decoy') {
        ROWS.forEach((r) => P.rows[r].forEach((u, k) => { if (u.uid === opt.targetUid && !u.decoy && !CARDS[u.id].hero) { tgt = u; ti = k; trow = r; } }));
        if (!tgt) return err('请选择己方场上一个非名将单位');
      }
      P.hand.splice(i, 1);
      log(st, `${pn(st, p)}使用【${d.name}】。`);
      switch (d.effect) {
        case 'weather': applyWeather(st, d.row); P.discard.push(inst); break;
        case 'clear': clearWeather(st); P.discard.push(inst); break;
        case 'horn': P.horn[opt.row] = true; log(st, `${ROW_NAME[opt.row]}排点数翻倍。`); P.discard.push(inst); break;
        case 'immune': P.immune[opt.row] = true; log(st, `${ROW_NAME[opt.row]}排免疫天时。`); P.discard.push(inst); break;
        case 'seal': P.seal = true; P.discard.push(inst); break;
        case 'scorch': destroy(st, ROWS.map((r) => [0, r]).concat(ROWS.map((r) => [1, r]))); P.discard.push(inst); break;
        case 'decoy':
          P.rows[trow][ti] = { uid: inst.uid, id: 'decoy', owner: p, decoy: true };
          P.hand.push(tgt);
          break;
      }
    }
    advance(st, p);
    return OK;
  }

  function pass(st, p) {
    if (st.phase !== 'play' || st.turn !== p) return err('现在不是你的回合');
    doPass(st, p); return OK;
  }

  function canWait(st, p) {
    return st.phase === 'play' && st.turn === p && !st.players[p].passed && !st.players[p].waited && !st.players[1 - p].passed;
  }
  function wait(st, p) {
    if (!canWait(st, p)) return err('本小局无法观望（已用过或对手已跳过本局）');
    st.players[p].waited = true;
    log(st, `${pn(st, p)}选择观望，跳过本回合。`);
    advance(st, p);
    return OK;
  }

  function leaderUsable(st, p) {
    const P = st.players[p];
    if (P.leaderUsed) return false;
    const L = LEADERS[P.leader], o = st.players[1 - p];
    switch (L.effect) {
      case 'draw': return P.deck.length > 0;
      case 'weatherDeck': return P.deck.some((c) => ['weather', 'clear'].includes(CARDS[c.id].effect));
      case 'weatherEnemy': return true;
      case 'hornSie': return !P.horn.sie;
      case 'hornInf': return !P.horn.inf;
      case 'revive': return P.discard.some((c) => { const x = CARDS[c.id]; return x.type === 'unit' && !x.hero && !c.decoy; });
      case 'scorchRow': return ROWS.some((r) => o.rows[r].some((u) => !u.decoy && !CARDS[u.id].hero));
    }
    return false;
  }

  function useLeader(st, p) {
    if (st.phase !== 'play' || st.turn !== p) return err('现在不是你的回合');
    if (!leaderUsable(st, p)) return err('主公技能现在不能用');
    const P = st.players[p], L = LEADERS[P.leader], o = 1 - p;
    P.leaderUsed = true;
    log(st, `${pn(st, p)}发动主公技【${L.skill}】。`);
    switch (L.effect) {
      case 'draw': draw(st, p, 1); break;
      case 'weatherDeck': playFromDeck(st, p, true); break;
      case 'weatherEnemy': {
        let best = 'inf', bv = -1;
        ROWS.forEach((r) => { const v = rowScore(st, o, r); if (v > bv) { bv = v; best = r; } });
        applyWeather(st, best); break;
      }
      case 'hornSie': P.horn.sie = true; break;
      case 'hornInf': P.horn.inf = true; break;
      case 'revive': reviveBest(st, p, 1); break;
      case 'scorchRow': {
        let best = 'inf', bv = -1;
        ROWS.forEach((r) => { const v = rowScore(st, o, r); if (v > bv && st.players[o].rows[r].some((u) => !u.decoy && !CARDS[u.id].hero)) { bv = v; best = r; } });
        destroy(st, [[o, best]]); break;
      }
    }
    advance(st, p);
    return OK;
  }

  /* ---------- 动作枚举（给 AI 和界面用） ---------- */
  function getActions(st, p) {
    const acts = [], seen = {};
    if (st.phase !== 'play' || st.turn !== p) return acts;
    const P = st.players[p];
    const add = (a, key) => { if (!seen[key]) { seen[key] = 1; acts.push(a); } };
    P.hand.forEach((c) => {
      const d = CARDS[c.id];
      if (d.type === 'unit') {
        if (d.row === 'agile') d.rows.forEach((r) => add({ type: 'play', uid: c.uid, opt: { row: r } }, c.id + r));
        else add({ type: 'play', uid: c.uid, opt: {} }, c.id);
      } else if (d.effect === 'horn' || d.effect === 'immune') {
        ROWS.forEach((r) => add({ type: 'play', uid: c.uid, opt: { row: r } }, c.id + r));
      } else if (d.effect === 'decoy') {
        ROWS.forEach((r) => P.rows[r].forEach((u) => { if (!u.decoy && !CARDS[u.id].hero) add({ type: 'play', uid: c.uid, opt: { targetUid: u.uid } }, c.id + 't' + u.id + r); }));
      } else add({ type: 'play', uid: c.uid, opt: {} }, c.id);
    });
    if (leaderUsable(st, p)) acts.push({ type: 'leader' });
    if (canWait(st, p)) acts.push({ type: 'wait' });
    acts.push({ type: 'pass' });
    return acts;
  }

  function exec(st, p, a) {
    if (a.type === 'play') return playCard(st, p, a.uid, a.opt);
    if (a.type === 'leader') return useLeader(st, p);
    if (a.type === 'wait') return wait(st, p);
    return pass(st, p);
  }

  G.Engine = { newGame, mulligan, playCard, pass, wait, canWait, useLeader, leaderUsable, getActions, exec, score, rowScore, unitPower, setRng, clone, ROWS, ROW_NAME };
})();
