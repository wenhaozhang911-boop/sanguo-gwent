/* 卡牌、主公、城池数据。加卡、调数值只改这个文件。 */
(function () {
  const U = (o) => Object.assign({ type: 'unit' }, o);
  const S = (o) => Object.assign({ type: 'special', faction: 'neutral' }, o);

  const CARDS = {
    /* ---------- 蜀 ---------- */
    guanyu:   U({ name: '关羽', faction: 'shu', row: 'inf', power: 10, hero: 1, aura: 1, text: '名将。武圣：同排其他单位 +1。' }),
    zhangfei: U({ name: '张飞', faction: 'shu', row: 'inf', power: 9, hero: 1, on: 'zhangfei', text: '名将。喝断长坂：敌方步兵排总点≥10 时，消灭其中最高的非名将单位。' }),
    zhaoyun:  U({ name: '赵云', faction: 'shu', row: 'agile', rows: ['inf', 'arc'], power: 8, hero: 1, on: 'draw', text: '名将。敏捷。七进七出：打出时抽 1 张牌。' }),
    guanping: U({ name: '关平', faction: 'shu', row: 'inf', power: 5, morale: 1, text: '士气：同排其他单位 +1。' }),
    baier:    U({ name: '白耳兵', faction: 'shu', row: 'inf', power: 4, bond: 1, text: '结义：同排每有一张同名卡，点数×同名卡数量。' }),
    shuqiang: U({ name: '蜀汉枪兵', faction: 'shu', row: 'inf', power: 3, text: '普通步兵。' }),
    jiangzu:  U({ name: '降卒', faction: 'shu', row: 'inf', power: 4, spy: 1, text: '反间：放到对方场上，你抽 2 张牌。' }),
    liannu:   U({ name: '连弩手', faction: 'shu', row: 'arc', power: 5, text: '普通弓兵。' }),
    shugong:  U({ name: '蜀汉弓手', faction: 'shu', row: 'arc', power: 4, text: '普通弓兵。' }),
    wudang:   U({ name: '无当飞军', faction: 'shu', row: 'arc', power: 3, muster: 'wudang', text: '招募：打出时，从牌库打出所有无当飞军。' }),
    yiguan:   U({ name: '随军医官', faction: 'shu', row: 'arc', power: 3, medic: 1, text: '救援：打出时，从弃牌堆复活 1 张非名将单位。' }),
    chongche: U({ name: '冲车', faction: 'shu', row: 'sie', power: 5, text: '普通器械。' }),
    toushiche:U({ name: '投石车', faction: 'shu', row: 'sie', power: 6, text: '普通器械。' }),

    /* ---------- 魏（敌方） ---------- */
    zhangliao:U({ name: '张辽', faction: 'wei', row: 'inf', power: 10, hero: 1, aura: 1, text: '名将。威震逍遥津：同排其他单位 +1。' }),
    xuchu:    U({ name: '许褚', faction: 'wei', row: 'inf', power: 9, hero: 1, solo: 1, text: '名将。裸衣：同排没有其他单位时点数翻倍。' }),
    xiahoudun:U({ name: '夏侯惇', faction: 'wei', row: 'inf', power: 8, hero: 1, onLose: 'draw', text: '名将。拔矢啖睛：魏输掉一小局时（他在场）抽 1 张牌。' }),
    guojia:   U({ name: '郭嘉', faction: 'wei', row: 'arc', power: 6, hero: 1, on: 'weatherDeck', text: '名将。遗计：打出时从牌库打出 1 张天时卡。' }),
    huboqi:   U({ name: '虎豹骑', faction: 'wei', row: 'inf', power: 6, bond: 1, text: '结义：同排每有一张同名卡，点数×同名卡数量。' }),
    qingzhou: U({ name: '青州兵', faction: 'wei', row: 'inf', power: 3, muster: 'qingzhou', text: '招募：打出时，从牌库打出所有青州兵。' }),
    weispy:   U({ name: '魏国细作', faction: 'wei', row: 'inf', power: 4, spy: 1, text: '反间：放到对方场上，你抽 2 张牌。' }),
    weidao:   U({ name: '魏国刀盾', faction: 'wei', row: 'inf', power: 4, text: '普通步兵。' }),
    weigong:  U({ name: '魏弓手', faction: 'wei', row: 'arc', power: 4, text: '普通弓兵。' }),
    weiyi:    U({ name: '魏军医', faction: 'wei', row: 'arc', power: 3, medic: 1, text: '救援：打出时，从弃牌堆复活 1 张非名将单位。' }),
    jinglan:  U({ name: '井阑', faction: 'wei', row: 'sie', power: 4, morale: 1, text: '士气：同排其他单位 +1。' }),

    /* ---------- 中立（含城池奖励：归降武将） ---------- */
    weiyan:   U({ name: '魏延', faction: 'shu', row: 'inf', power: 7, morale: 1, text: '士气：同排其他单位 +1。' }),
    xushu:    U({ name: '徐庶', faction: 'neutral', row: 'arc', power: 6, hero: 1, on: 'draw', text: '名将。打出时抽 1 张牌。' }),
    xiangyong:U({ name: '乡勇', faction: 'neutral', row: 'inf', power: 2, muster: 'xiangyong', copies: 3, text: '招募：打出时，从牌库打出所有乡勇。（一次获得 3 张）' }),
    jiaxu:    U({ name: '贾诩', faction: 'neutral', row: 'arc', power: 7, hero: 1, on: 'weatherDeck', text: '名将。毒士：打出时从牌库打出 1 张天时卡。' }),
    huchaer:  U({ name: '胡车儿', faction: 'neutral', row: 'inf', power: 5, spy: 1, text: '反间：放到对方场上，你抽 2 张牌。' }),
    pilike:   U({ name: '霹雳车', faction: 'neutral', row: 'sie', power: 6, copies: 2, text: '普通器械。（一次获得 2 张）' }),
    manchong: U({ name: '满宠', faction: 'neutral', row: 'sie', power: 8, hero: 1, text: '名将。' }),
    xuyou:    U({ name: '许攸', faction: 'neutral', row: 'inf', power: 3, spy: 1, spyDraw: 3, text: '反间：放到对方场上，你抽 3 张牌。' }),
    yanwen:   U({ name: '颜良文丑', faction: 'neutral', row: 'inf', power: 6, bond: 1, copies: 2, text: '结义：同排每有一张同名卡，点数×同名卡数量。（一次获得 2 张）' }),
    huatuo:   U({ name: '华佗', faction: 'neutral', row: 'arc', power: 5, medic: 1, text: '救援：打出时，从弃牌堆复活 1 张非名将单位。' }),
    simayi:   U({ name: '司马懿', faction: 'neutral', row: 'arc', power: 8, hero: 1, medic: 1, text: '名将。救援：打出时，从弃牌堆复活 1 张非名将单位。' }),
    diaochan: U({ name: '貂蝉', faction: 'neutral', row: 'arc', power: 5, spy: 1, text: '反间：放到对方场上，你抽 2 张牌。' }),
    lubu:     U({ name: '吕布', faction: 'neutral', row: 'inf', power: 12, hero: 1, on: 'lubu', text: '名将。无双：你的下一个回合必须放弃。' }),
    decoy:    U({ name: '草人', faction: 'neutral', row: 'inf', power: 0, text: '空城计留下的草人。' }),

    /* ---------- 特殊卡 ---------- */
    cold: S({ name: '寒冬', effect: 'weather', row: 'inf', text: '双方步兵排非名将单位变为 1 点。' }),
    fog:  S({ name: '大雾', effect: 'weather', row: 'arc', text: '双方弓兵排非名将单位变为 1 点。' }),
    rain: S({ name: '暴雨', effect: 'weather', row: 'sie', text: '双方器械排非名将单位变为 1 点。' }),
    wind: S({ name: '借东风', effect: 'clear', text: '清除场上所有天时。' }),
    drum: S({ name: '战鼓', effect: 'horn', text: '选择己方一排：该排非名将单位点数 ×2。' }),
    ruse: S({ name: '空城计', effect: 'decoy', text: '收回己方场上 1 张非名将单位到手牌，原位留下 0 点草人。' }),
    fire: S({ name: '火攻', effect: 'scorch', text: '消灭场上点数最高的非名将单位（同点全灭，含己方）。' }),
    bamen:S({ name: '八门金锁', effect: 'immune', text: '选择己方一排：本小局该排免疫天时。' }),
    seal: S({ name: '传国玉玺', effect: 'seal', text: '本小局若平局，判你获胜。' }),
  };
  CARDS.decoy.hidden = true;

  /* 主公（每场限用一次） */
  const LEADERS = {
    liubei:      { name: '刘备', faction: 'shu', effect: 'draw', skill: '仁德', text: '抽 1 张牌。' },
    zhugeliang:  { name: '诸葛亮', faction: 'shu', effect: 'weatherDeck', skill: '观星', text: '从牌库打出 1 张天时卡或借东风。' },
    xiahoudun_l: { name: '夏侯惇', faction: 'wei', effect: 'draw', skill: '刚烈', text: '抽 1 张牌。' },
    jiaxu_l:     { name: '贾诩', faction: 'wei', effect: 'weatherEnemy', skill: '乱武', text: '对你点数最高的一排施加对应天时。' },
    caoren_l:    { name: '曹仁', faction: 'wei', effect: 'hornSie', skill: '攻坚', text: '己方器械排 ×2。' },
    zhangliao_l: { name: '张辽', faction: 'wei', effect: 'hornInf', skill: '突袭', text: '己方步兵排 ×2。' },
    simayi_l:    { name: '司马懿', faction: 'wei', effect: 'revive', skill: '鹰视', text: '从弃牌堆复活 1 张非名将单位。' },
    caocao_l:    { name: '曹操', faction: 'wei', effect: 'scorchRow', skill: '霸业', text: '消灭你点数最高一排中最强的非名将单位。' },
  };

  /* 初始收藏：蜀 */
  const STARTER = {
    guanyu: 1, zhangfei: 1, zhaoyun: 1, guanping: 1, baier: 3, shuqiang: 3, jiangzu: 1,
    liannu: 2, shugong: 2, wudang: 3, yiguan: 1, chongche: 2, toushiche: 2,
    cold: 1, fog: 1, wind: 1, drum: 1, ruse: 1,
  };

  const D = (o) => { const a = []; for (const k in o) for (let i = 0; i < o[k]; i++) a.push(k); return a; };

  /* 征战地图：一条线 6 座城。rewards 三选一；以 'L:' 开头表示解锁主公 */
  const CITIES = [
    { id: 'xinye', name: '新野', title: '夏侯惇', leader: 'xiahoudun_l', diff: 1, ai: { margin: 7, noise: 3 },
      intro: '教学关：步兵为主，打法直接。',
      deck: D({ weidao: 5, qingzhou: 3, weigong: 4, weiyi: 1, jinglan: 2, pilike: 2, huboqi: 2, weispy: 1, xiahoudun: 1, xuchu: 1, drum: 1 }),
      rewards: ['weiyan', 'xushu', 'xiangyong'] },
    { id: 'wancheng', name: '宛城', title: '贾诩', leader: 'jiaxu_l', diff: 2, ai: { margin: 8, noise: 2 },
      intro: '天时流：寒冬、大雾、暴雨压制你的单排。',
      deck: D({ weidao: 4, qingzhou: 3, weigong: 4, weiyi: 1, jinglan: 2, pilike: 2, huboqi: 2, weispy: 1, guojia: 1, jiaxu: 1, xuchu: 1, cold: 1, fog: 1, rain: 1, wind: 1, drum: 1 }),
      rewards: ['jiaxu', 'huchaer', 'rain'] },
    { id: 'xuchang', name: '许昌', title: '曹仁', leader: 'caoren_l', diff: 2, ai: { margin: 8, noise: 2 },
      intro: '器械流：器械排强力，注意用火攻或暴雨。',
      deck: D({ pilike: 3, jinglan: 3, weidao: 3, weigong: 3, qingzhou: 3, weiyi: 1, huboqi: 2, manchong: 1, xuchu: 1, zhangliao: 1, weispy: 1, drum: 1 }),
      rewards: ['pilike', 'bamen', 'manchong'] },
    { id: 'guandu', name: '官渡', title: '张辽', leader: 'zhangliao_l', diff: 3, ai: { margin: 9, noise: 1 },
      intro: '结义 / 招募流：同名卡叠起来点数惊人。',
      deck: D({ huboqi: 3, qingzhou: 3, yanwen: 2, weidao: 3, weigong: 3, weiyi: 1, weispy: 2, xuyou: 1, zhangliao: 1, xuchu: 1, xiahoudun: 1, pilike: 2, fire: 1, drum: 1 }),
      rewards: ['fire', 'xuyou', 'yanwen'] },
    { id: 'yecheng', name: '邺城', title: '司马懿', leader: 'simayi_l', diff: 3, ai: { margin: 9, noise: 1 },
      intro: '反间 / 救援流：抢你的牌，还会复活弃牌。',
      deck: D({ weispy: 2, xuyou: 1, huchaer: 1, diaochan: 1, weiyi: 2, huatuo: 1, simayi: 1, guojia: 1, weigong: 3, weidao: 3, huboqi: 2, qingzhou: 3, pilike: 2, jinglan: 1, xuchu: 1, wind: 1, fire: 1, ruse: 1 }),
      rewards: ['huatuo', 'simayi', 'diaochan'] },
    { id: 'luoyang', name: '洛阳', title: '曹操', leader: 'caocao_l', diff: 4, ai: { margin: 10, noise: 0 },
      intro: '最终决战：名将云集，不要被一击打穿。',
      deck: D({ zhangliao: 1, xuchu: 1, xiahoudun: 1, guojia: 1, jiaxu: 1, simayi: 1, manchong: 1, huboqi: 3, qingzhou: 3, weigong: 3, weiyi: 1, pilike: 2, jinglan: 2, weispy: 2, huatuo: 1, weidao: 2, fire: 1, drum: 1, cold: 1, fog: 1, wind: 1 }),
      rewards: ['L:zhugeliang', 'lubu', 'seal'] },
  ];

  const G = typeof globalThis !== 'undefined' ? globalThis : window;
  G.CARDS = CARDS; G.LEADERS = LEADERS; G.STARTER = STARTER; G.CITIES = CITIES;
})();
