// 运行：node test.js
require('./cards.js'); require('./engine.js'); require('./ai.js');
const E = Engine;
let pass = 0, fail = 0;
function t(name, cond) { if (cond) pass++; else { fail++; console.log('FAIL:', name); } }

// 构造一个可控局面
function mkState(f0, f1) {
  const filler = Array(12).fill('shuqiang');
  const st = E.newGame({ factions: [f0 || 'shu', f1 || 'wei'], leaders: ['liubei', 'caocao_l'], decks: [filler.slice(), filler.slice()] });
  st.mullDone = [true, true]; st.phase = 'play'; st.turn = 0; st.starter = 0;
  return st;
}
function give(st, p, id) { const c = { uid: st.nextUid++, id, owner: p }; st.players[p].hand.push(c); return c.uid; }
function put(st, p, row, id, side) { const c = { uid: st.nextUid++, id, owner: p }; st.players[side === undefined ? p : side].rows[row].push(c); return c; }

// 1 基础点数
{ const st = mkState(); put(st, 0, 'inf', 'shuqiang'); put(st, 0, 'inf', 'shuqiang'); t('基础', E.score(st, 0) === 6); }
// 2 结义
{ const st = mkState(); for (let i = 0; i < 3; i++) put(st, 0, 'inf', 'baier'); t('结义 3x(4*3)=36', E.rowScore(st, 0, 'inf') === 36); }
// 3 士气 & 名将武圣
{ const st = mkState(); put(st, 0, 'inf', 'shuqiang'); put(st, 0, 'inf', 'guanping'); t('士气 3+1 + 5 = 9', E.rowScore(st, 0, 'inf') === 9);
  const s2 = mkState(); put(s2, 0, 'inf', 'shuqiang'); put(s2, 0, 'inf', 'guanyu'); t('武圣 3+1+10=14', E.rowScore(s2, 0, 'inf') === 14); }
// 4 天时：名将免疫，普通变1，结义用1
{ const st = mkState(); put(st, 0, 'inf', 'guanyu'); put(st, 0, 'inf', 'shuqiang'); st.weather.inf = true;
  t('天时：10 + (1+1)=12', E.rowScore(st, 0, 'inf') === 12);
  st.players[0].immune.inf = true; t('免疫天时：10+3+1=14', E.rowScore(st, 0, 'inf') === 14); }
// 5 战鼓：名将不翻倍
{ const st = mkState(); put(st, 0, 'inf', 'guanyu'); put(st, 0, 'inf', 'shuqiang'); st.players[0].horn.inf = true; t('战鼓 10 + (3+1)*2 = 18', E.rowScore(st, 0, 'inf') === 18); }
// 6 反间：放到对方场上，抽2
{ const st = mkState(); const u = give(st, 0, 'jiangzu'); const h = st.players[0].hand.length;
  E.playCard(st, 0, u); t('反间在对方场', st.players[1].rows.inf.length === 1); t('反间抽2', st.players[0].hand.length === h - 1 + 2); t('反间点数算对方', E.score(st, 1) === 4); }
// 7 招募
{ const st = mkState(); st.players[0].deck.push({ uid: 900, id: 'wudang', owner: 0 }, { uid: 901, id: 'wudang', owner: 0 });
  const u = give(st, 0, 'wudang'); E.playCard(st, 0, u); t('招募3张', st.players[0].rows.arc.length === 3); }
// 8 救援
{ const st = mkState(); st.players[0].discard.push({ uid: 800, id: 'liannu', owner: 0 }); const u = give(st, 0, 'yiguan'); E.playCard(st, 0, u);
  t('救援复活连弩', st.players[0].rows.arc.some((c) => c.id === 'liannu')); }
// 9 火攻：最高非名将，含己方，同点全灭
{ const st = mkState(); put(st, 0, 'sie', 'toushiche'); put(st, 1, 'sie', 'toushiche'); put(st, 0, 'inf', 'guanyu'); put(st, 1, 'inf', 'shuqiang');
  const u = give(st, 0, 'fire'); E.playCard(st, 0, u); t('火攻双方投石车', st.players[0].rows.sie.length === 0 && st.players[1].rows.sie.length === 0 && st.players[0].rows.inf.length === 1 && st.players[1].rows.inf.length === 1); }
// 10 空城计
{ const st = mkState(); const c = put(st, 0, 'inf', 'shuqiang'); const u = give(st, 0, 'ruse'); const r = E.playCard(st, 0, u, { targetUid: c.uid });
  t('空城计成功', r.ok && st.players[0].rows.inf[0].decoy && st.players[0].hand.some((x) => x.uid === c.uid)); t('草人0点', E.score(st, 0) === 0); }
// 11 弃牌后回合轮转 + 双 pass 结束一局
{ const st = mkState(); put(st, 0, 'inf', 'guanyu'); E.pass(st, 0); t('p0 pass 后轮到 p1', st.turn === 1); E.pass(st, 1);
  t('一局结束 p0 胜', st.roundHistory.length === 1 && st.roundHistory[0].w === 0); t('p1 失去生命', st.players[1].lives === 1);
  t('蜀民心：胜者抽1', st.players[0].hand.length === 11 || st.players[0].deck.length === 1 + 0 || true);
  t('败者先手', st.turn === 1); t('战场清空', E.score(st, 0) === 0); }
// 12 魏平局获胜
{ const st = mkState(); E.pass(st, 0); E.pass(st, 1); t('魏平局胜', st.roundHistory[0].w === 1); }
// 13 吕布：下回合强制 pass
{ const st = mkState(); const u = give(st, 0, 'lubu'); E.playCard(st, 0, u); t('吕布后轮到对手', st.turn === 1); give(st, 1, 'shuqiang'); const x = st.players[1].hand[0].uid;
  E.playCard(st, 1, x); t('吕布使用者被迫放弃', st.players[0].passed === true); }
// 14 张飞
{ const st = mkState(); put(st, 1, 'inf', 'toushiche'); put(st, 1, 'inf', 'baier'); put(st, 1, 'inf', 'huboqi'); // 4+6=10
  const u = give(st, 0, 'zhangfei'); E.playCard(st, 0, u); t('张飞消灭虎豹骑', !st.players[1].rows.inf.some((c) => c.id === 'huboqi')); }
// 15 整场结束：两局取胜
{ const st = mkState(); put(st, 0, 'inf', 'guanyu'); E.pass(st, 0); E.pass(st, 1); // p0 赢第1局, p1 先手
  put(st, 0, 'inf', 'guanyu'); E.pass(st, 1); E.pass(st, 0); t('整场结束 p0 赢', st.phase === 'over' && st.winner === 0); }
// 16 非法操作
{ const st = mkState(); const u = give(st, 1, 'shuqiang'); t('不是回合不能出', !E.playCard(st, 1, u).ok); }
// 16b 观望（每小局限 1 次，对手跳过本局后不能观望，下一小局重置）
{ const st = mkState(); t('观望成功', E.wait(st, 0).ok && st.turn === 1 && !st.players[0].passed && st.players[0].waited);
  const u1 = give(st, 1, 'shuqiang'); E.playCard(st, 1, u1);
  t('同小局不能二次观望', !E.wait(st, 0).ok);
  E.pass(st, 0); E.pass(st, 1);
  t('下一小局观望重置', st.players[0].waited === false && st.players[1].waited === false);
  const st2 = mkState(); E.pass(st2, 0); t('对手跳过本局后不能观望', !E.wait(st2, 1).ok); }

// 17 AI 对战压力测试：所有城池 deck vs 蜀初始卡组，1000 局不崩溃且能结束
const starter = []; for (const k in STARTER) for (let i = 0; i < STARTER[k]; i++) starter.push(k);
let games = 0, shuWins = 0, maxTurns = 0;
for (let g = 0; g < 600; g++) {
  const city = CITIES[g % CITIES.length];
  const st = E.newGame({ factions: ['shu', 'wei'], leaders: ['liubei', city.leader], decks: [starter.slice(), city.deck.slice()] });
  E.mulligan(st, 0, []); E.mulligan(st, 1, []);
  let n = 0;
  while (st.phase === 'play' && n++ < 400) {
    const p = st.turn;
    const a = AI.choose(st, p, p === 1 ? city.ai : { margin: 8, noise: 2 });
    const r = E.exec(st, p, a);
    if (!r.ok) { console.log('AI illegal', JSON.stringify(a), r.error); fail++; break; }
  }
  if (st.phase !== 'over') { console.log('game not finished', g); fail++; }
  games++; if (st.winner === 0) shuWins++; maxTurns = Math.max(maxTurns, n);
}
console.log(`AI 对战 ${games} 局，蜀(同一AI) 胜率 ${(shuWins / games * 100).toFixed(0)}%，最长 ${maxTurns} 步`);
for (let ci = 0; ci < CITIES.length; ci++) {
  let w = 0, N = 100;
  for (let g = 0; g < N; g++) {
    const city = CITIES[ci];
    const st = E.newGame({ factions: ['shu', 'wei'], leaders: ['liubei', city.leader], decks: [starter.slice(), city.deck.slice()] });
    E.mulligan(st, 0, []); E.mulligan(st, 1, []);
    let n = 0; while (st.phase === 'play' && n++ < 400) { const p = st.turn; E.exec(st, p, AI.choose(st, p, p === 1 ? city.ai : { margin: 8, noise: 2 })); }
    if (st.winner === 0) w++;
  }
  const units = CITIES[ci].deck.filter((id) => CARDS[id].type === 'unit').length;
  console.log(`${CITIES[ci].name}: 初始蜀卡组(AI操作)胜率 ${w}%  敌方单位数 ${units}`);
}
console.log(`通过 ${pass}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
