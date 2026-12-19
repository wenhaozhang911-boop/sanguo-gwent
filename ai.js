/* 规则型 AI：会 Pass、会留牌、用刚好够用的牌反超。 */
(function () {
  'use strict';
  const G = globalThis;
  const CARDS = G.CARDS, E = G.Engine;

  function cost(st, p, a) {
    if (a.type === 'wait') return 1;
    if (a.type === 'leader') return 3;
    const d = CARDS[st.players[p].hand.find((c) => c.uid === a.uid).id];
    if (d.type === 'unit') { let c = d.power; if (d.hero) c += 4; if (d.on === 'lubu') c += 8; return c; }
    return { weather: 3, clear: 1, horn: 5, decoy: 2, scorch: 5, immune: 2, seal: 4 }[d.effect] || 3;
  }
  function bonus(st, p, a) {
    if (a.type === 'wait') {
      const me = E.score(st, p), op = E.score(st, 1 - p);
      return me === 0 && op === 0 && st.players[p].hand.length >= 3 ? 2.2 : 0.6;
    }
    if (a.type === 'leader') return 0;
    const P = st.players[p], d = CARDS[P.hand.find((c) => c.uid === a.uid).id];
    let b = 0;
    if (d.spy) b += d.spyDraw === 3 ? 9 : 6;
    if (d.medic && P.discard.some((c) => CARDS[c.id].type === 'unit' && !CARDS[c.id].hero)) b += 3;
    if (d.on === 'draw') b += 3;
    return b;
  }
  function sim(st, p, a) {
    const c = E.clone(st), n = c.roundHistory.length;
    E.exec(c, p, a);
    if (c.roundHistory.length > n) { const h = c.roundHistory[c.roundHistory.length - 1]; return { me: h.s[p], op: h.s[1 - p] }; }
    return { me: E.score(c, p), op: E.score(c, 1 - p) };
  }

  function choose(st, p, params) {
    params = params || { margin: 8, noise: 1 };
    const o = 1 - p, P = st.players[p], O = st.players[o];
    const pass = { type: 'pass' };
    const acts = E.getActions(st, p).filter((a) => a.type !== 'pass');
    if (!acts.length) return pass;
    const me = E.score(st, p), op = E.score(st, o);
    const tw = (X) => X.faction === 'wei' || X.seal;
    const tieWin = tw(P) && !tw(O);
    const evals = acts.map((a) => {
      const r = sim(st, p, a);
      return { a, me: r.me, op: r.op, cost: cost(st, p, a), bonus: bonus(st, p, a), d: (r.me - r.op) - (me - op) };
    });
    const beats = (e) => e.me > e.op || (e.me === e.op && tieWin);

    if (O.passed) {
      if (me > op || (me === op && tieWin)) return pass;
      const win = evals.filter(beats).sort((x, y) => (x.cost - x.bonus) - (y.cost - y.bonus));
      if (win.length) return win[0].a;
      if (P.lives === 1) {
        const g = evals.filter((e) => e.d > 0).sort((x, y) => y.d - x.d);
        if (g.length) return g[0].a;
      }
      return pass;
    }

    const lead = me - op;
    if (lead >= params.margin) return pass;
    if (P.hand.length <= 1 && lead > 0) return pass;

    const win = evals.filter(beats).sort((x, y) => (x.cost - x.bonus) - (y.cost - y.bonus));
    if (win.length && lead < 0) {
      const w = win[0];
      if (!(w.cost - w.bonus > 10 && P.lives === 2 && O.lives === 2 && P.hand.length <= O.hand.length)) return w.a;
      return pass; // 代价太大，放弃这一小局保留手牌
    }
    const good = evals.filter((e) => e.d + e.bonus > 0).map((e) => ({ e, s: (e.d + e.bonus) / (e.cost + 3) + Math.random() * params.noise * 0.04 }))
      .sort((x, y) => y.s - x.s);
    if (good.length) return good[0].e.a;
    return pass;
  }

  G.AI = { choose };
})();
