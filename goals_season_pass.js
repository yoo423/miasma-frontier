// =========================================================
// 🎫 長期目標システム（第2弾）：月次開拓パス（Lv.1〜30）＆ IDカード月次エンブレム
//   ・毎月1日0時に自動リセット＆テーマ・限定戦術カード・エンブレム切替
//   ・ホームのボタンは増やさず、既存の目標ハブ（modal-gs-hub）に3タブ目を統合
// =========================================================

const GSP_MONTHLY_THEMES = {
  1:  { name: "初日の出と新春開拓",       icon: "🎍", badgeShort: "新春制覇", titleSuffix: "新春の先駆者",
        card: { id: "sp_card_m01", name: "初春・紅蓮の御来光", icon: "🌅", element: "fire", type: "attack", cost: 2, power: 2.35, stagger: 26, nextAtkMult: 1.25, exGain: 24, summary: "炎大攻撃＋次撃強化", desc: "1月開拓パス限定SSR戦術札。灼熱の御来光で敵を焼き、次撃の威力を高める。" } },
  2:  { name: "蒼氷のバレンタイン戦線",   icon: "❄️", badgeShort: "蒼氷制覇", titleSuffix: "蒼氷の誓い手",
        card: { id: "sp_card_m02", name: "氷晶の誓約シールド", icon: "💎", element: "ice", type: "guard", cost: 1, power: 1.15, shield: 1.45, healRatio: 0.14, exGain: 20, summary: "氷攻撃＋特大防壁＆回復", desc: "2月開拓パス限定SSR戦術札。極氷の障壁を展開しながら小隊の傷を癒やす。" } },
  3:  { name: "桜舞う春風の開拓祭",       icon: "🌸", badgeShort: "春風制覇", titleSuffix: "桜嵐の開拓者",
        card: { id: "sp_card_m03", name: "花吹雪の疾風連撃", icon: "🌸", element: "wind", type: "attack", cost: 1, power: 1.75, draw: 2, apGain: 1, exGain: 22, summary: "風攻撃＋2ドロー＋AP+1", desc: "3月開拓パス限定SSR戦術札。春嵐に乗せて手札とAPを一気に循環させる。" } },
  4:  { name: "新緑と芽吹きの戦線",       icon: "🌿", badgeShort: "新緑制覇", titleSuffix: "芽吹きの守護者",
        card: { id: "sp_card_m04", name: "翠嵐の再生プロトコル", icon: "🌿", element: "water", type: "heal", cost: 1, healRatio: 0.28, shield: 1.1, draw: 1, exGain: 20, summary: "大回復＋防壁＋1ドロー", desc: "4月開拓パス限定SSR戦術札。清冽な泉の力で小隊を立て直す。" } },
  5:  { name: "蒼穹の雷鳴遠征",           icon: "⚡", badgeShort: "雷鳴制覇", titleSuffix: "蒼穹の撃墜王",
        card: { id: "sp_card_m05", name: "天雷穿つ轟閃破", icon: "⚡", element: "volt", type: "break", cost: 2, power: 2.1, stagger: 42, guardBreakMult: 2.6, shredTurns: 3, exGain: 26, summary: "雷崩し＋装甲脆弱3T", desc: "5月開拓パス限定SSR戦術札。敵の硬化装甲とチャージを一撃で粉砕する。" } },
  6:  { name: "梅雨霧の深層踏査",         icon: "🌧️", badgeShort: "深霧制覇", titleSuffix: "深霧の踏破者",
        card: { id: "sp_card_m06", name: "蒼雨の共鳴陣", icon: "🌧️", element: "water", type: "attack", cost: 2, power: 2.25, shredTurns: 2, draw: 1, exGain: 24, summary: "水大攻撃＋脆弱＋1ドロー", desc: "6月開拓パス限定SSR戦術札。豪雨の圧力で敵の守りを崩し切る。" } },
  7:  { name: "星河と真夏の海岸線",       icon: "🌊", badgeShort: "盛夏制覇", titleSuffix: "星海の指揮官",
        card: { id: "sp_card_m07", name: "星波スプラッシュ", icon: "🌊", element: "water", type: "break", cost: 2, power: 2.15, stagger: 38, guardBreakMult: 2.5, healRatio: 0.12, exGain: 24, summary: "水崩し＋小隊回復", desc: "7月開拓パス限定SSR戦術札。激流で敵の体勢を崩しつつ味方を癒やす。" } },
  8:  { name: "灼熱の太陽祭と炎帝戦",     icon: "☀️", badgeShort: "灼熱制覇", titleSuffix: "炎夏を征く者",
        card: { id: "sp_card_m08", name: "真夏の太陽核バースト", icon: "☀️", element: "fire", type: "attack", cost: 2, power: 2.5, stagger: 28, exGain: 28, summary: "極大炎攻撃＋EX大幅増", desc: "8月開拓パス限定SSR戦術札。太陽の如き超高熱で敵の装甲ごと焼き払う。" } },
  9:  { name: "月見と澄空の戦術演習",     icon: "🌕", badgeShort: "月影制覇", titleSuffix: "月夜の戦術家",
        card: { id: "sp_card_m09", name: "満月煌晶のカウンター", icon: "🌕", element: "arc", type: "guard", cost: 1, shield: 1.5, counterMult: 2.8, exGain: 22, summary: "特大防壁＋超反撃", desc: "9月開拓パス限定SSR戦術札。満月の障壁で受け流し強烈な反撃を叩き込む。" } },
  10: { name: "紅蓮の収穫祭・仮装戦線",   icon: "🎃", badgeShort: "紅月制覇", titleSuffix: "紅月の狩人",
        card: { id: "sp_card_m10", name: "トリック・ヴォルト連鎖", icon: "🎃", element: "volt", type: "buff", cost: 1, nextAtkMult: 1.55, draw: 2, apGain: 1, exGain: 25, summary: "次撃1.55倍＋2ドロー＋AP+1", desc: "10月開拓パス限定SSR戦術札。奇襲の閃きで次の一撃を極限まで高める。" } },
  11: { name: "開拓前夜・黎明の記録",     icon: "✨", badgeShort: "黎明制覇", titleSuffix: "黎明の先駆者",
        card: { id: "sp_card_m11", name: "黎明の星導オーバードライブ", icon: "✨", element: "arc", type: "break", cost: 2, power: 2.2, stagger: 40, guardBreakMult: 2.5, shield: 0.9, exGain: 26, summary: "煌崩し＋防壁＋EX増", desc: "11月開拓パス限定SSR戦術札。黎明の星光を纏い装甲破壊と防衛を両立する。" } },
  12: { name: "聖夜の白銀キャンプ",       icon: "🎄", badgeShort: "聖夜制覇", titleSuffix: "聖夜の星守り",
        card: { id: "sp_card_m12", name: "聖夜星降りの蒼穹陣", icon: "🌟", element: "ice", type: "attack", cost: 2, power: 2.3, stagger: 32, shield: 1.0, draw: 1, exGain: 26, summary: "氷大攻撃＋防壁＋1ドロー", desc: "12月開拓パス限定SSR戦術札。星降る聖夜の光で敵を凍てつかせ仲間を守る。" } }
};

// Lv.1〜30 の硬派な必要ポイントテーブル（1〜10:100 / 11〜20:220 / 21〜30:400 → 累計7,200Pt）
function gspGetReqPtForLevel(lv) {
  if (lv <= 10) return 100;
  if (lv <= 20) return 220;
  return 400;
}

function gspCalcLevelFromPt(totalPt) {
  let rem = Math.max(0, Number(totalPt || 0));
  let lv = 0;
  for (let i = 1; i <= 30; i++) {
    const req = gspGetReqPtForLevel(i);
    if (rem >= req) {
      rem -= req;
      lv = i;
    } else {
      return { lv, curInLv: rem, reqNext: req, isMax: false };
    }
  }
  return { lv: 30, curInLv: 400, reqNext: 400, isMax: true };
}

function gspGetCurrentKeys() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const monthKey = `${y}-${String(m).padStart(2, "0")}`;
  const dayKey = `${monthKey}-${String(d).padStart(2, "0")}`;
  const theme = GSP_MONTHLY_THEMES[m] || GSP_MONTHLY_THEMES[12];
  const shortYm = `${y}.${String(m).padStart(2, "0")}`;
  const daysLeft = new Date(y, m, 0).getDate() - d;
  return { y, m, d, monthKey, dayKey, shortYm, daysLeft, theme };
}

// 月次限定SSR戦術カードをゲーム内のカード図鑑・デッキ編成プールへ安全登録
function gspRegisterMonthlyCardsToPool() {
  const cardsToAdd = Object.values(GSP_MONTHLY_THEMES).map(t => ({
    ...t.card,
    rarity: "SSR",
    ownerName: "戦術札・月次限定",
    isLimitedCard: true
  }));

  const targets = [
    window.MF_CARDS?.TACTIC_CARDS,
    window.MF_DATA?.TACTIC_CARDS,
    window.MF_DATA?.CARDS
  ];
  try {
    if (typeof TACTIC_CARDS !== "undefined") targets.push(TACTIC_CARDS);
  } catch (_) {}

  targets.forEach(pool => {
    if (!pool) return;
    if (Array.isArray(pool)) {
      cardsToAdd.forEach(c => {
        if (!pool.some(x => x && x.id === c.id)) pool.push({ ...c });
      });
    } else if (typeof pool === "object") {
      cardsToAdd.forEach(c => {
        if (!pool[c.id]) pool[c.id] = { ...c };
      });
    }
  });
}

function gspEnsureState() {
  if (typeof state === "undefined" || !state) return null;
  if (typeof gsEnsureState === "function") gsEnsureState();
  state.goals = state.goals || {
    claimedSteps: [],
    claimedReclaim: [],
    unlockedFrames: ["default"],
    activeFrame: "default"
  };

  const { monthKey, dayKey } = gspGetCurrentKeys();
  if (!Array.isArray(state.goals.seasonEmblems)) state.goals.seasonEmblems = [];
  if (!Array.isArray(state.goals.equippedEmblems)) state.goals.equippedEmblems = [];

  if (!state.goals.seasonPass || state.goals.seasonPass.monthKey !== monthKey) {
    state.goals.seasonPass = {
      monthKey,
      pt: 0,
      claimedLevels: [],
      dailyKey: dayKey,
      daily: { battles: 0, manualWins: 0, campOrUpgrade: 0, claimed: [] },
      monthly: { wins: 0, tier2Wins: 0, tier3Manual: 0, tier4Manual: 0, raids: 0, claimed: [] }
    };
  }

  const sp = state.goals.seasonPass;
  if (sp.dailyKey !== dayKey) {
    sp.dailyKey = dayKey;
    sp.daily = { battles: 0, manualWins: 0, campOrUpgrade: 0, claimed: [] };
  }
  sp.claimedLevels = sp.claimedLevels || [];
  sp.daily.claimed = sp.daily.claimed || [];
  sp.monthly.claimed = sp.monthly.claimed || [];
  return sp;
}

// Lv.1〜30 の報酬テーブル（限定SSR隊員なし・月限定戦術カード＆エンブレムが目玉）
function gspBuildRewardTiers() {
  const { shortYm, theme } = gspGetCurrentKeys();
  const rows = [];
  for (let lv = 1; lv <= 30; lv++) {
    let rw = {};
    let label = "";
    let highlight = false;

    if (lv === 30) {
      const embText = `${theme.icon} ${shortYm} ${theme.badgeShort}`;
      rw = { gems: 1200, tickets: 10, crests: 50, emblem: { id: `emb_${shortYm}`, label: embText } };
      label = `🏅 IDカード限定エンブレム『${embText}』＋ 💎1,200 / 🎟️10 / 💠50`;
      highlight = true;
    } else if (lv === 25) {
      rw = { card: theme.card, gems: 400 };
      label = `🃏 月限定SSR戦術札『${theme.card.icon}${theme.card.name}』＋ 💎400`;
      highlight = true;
    } else if (lv === 15) {
      const titleText = `${theme.icon} ${shortYm} ${theme.titleSuffix}`;
      rw = { gems: 400, tickets: 4, title: titleText };
      label = `🏅 記念称号『${titleText}』＋ 💎400 / 🎟️4`;
      highlight = true;
    } else if (lv === 20) {
      rw = { gems: 500, tickets: 5, crests: 20 };
      label = "💎+500 ／ 🎟️パック券+5 ／ 💠クレスト+20";
      highlight = true;
    } else if (lv === 10) {
      rw = { gems: 350, tickets: 3, cores: 12 };
      label = "💎+350 ／ 🎟️パック券+3 ／ 🔮元素コア+12";
      highlight = true;
    } else if (lv % 5 === 0) {
      rw = { gems: 250, tickets: 2, books: 20 };
      label = "💎+250 ／ 🎟️パック券+2 ／ 📘記録+20";
    } else if (lv % 3 === 0) {
      const amt = 120 + Math.floor(lv / 5) * 40;
      const cr = lv >= 18 ? 8 : 0;
      rw = { gems: amt, crests: cr };
      label = `💎+${amt}${cr ? ` ／ 💠クレスト+${cr}` : ""}`;
    } else if (lv % 2 === 0) {
      const tk = lv >= 21 ? 2 : 1;
      const cores = 4 + Math.floor(lv / 4);
      rw = { tickets: tk, cores };
      label = `🎟️パック券+${tk} ／ 🔮元素コア+${cores}`;
    } else {
      const books = 10 + lv * 2;
      const credits = 6000 + lv * 1500;
      rw = { books, credits };
      label = `📘作戦記録+${books} ／ 🪙+${credits.toLocaleString()}`;
    }
    rows.push({ lv, rw, label, highlight });
  }
  return rows;
}

function gspGetPassMissions() {
  const sp = gspEnsureState();
  if (!sp) return { daily: [], monthly: [] };
  return {
    daily: [
      { id: "d_btl3", label: "任意のバトル／周回を 3回 クリア", cur: sp.daily.battles, max: 3, pt: 120, claimed: sp.daily.claimed.includes("d_btl3") },
      { id: "d_man1", label: "手動操作でバトルに 1回 勝利", cur: sp.daily.manualWins, max: 1, pt: 100, claimed: sp.daily.claimed.includes("d_man1") },
      { id: "d_camp", label: "キャンプ回収 または 隊員レベル強化を 1回", cur: sp.daily.campOrUpgrade, max: 1, pt: 80, claimed: sp.daily.claimed.includes("d_camp") }
    ],
    monthly: [
      { id: "m_win30", label: "今月のバトル／周回 累計30勝", cur: sp.monthly.wins, max: 30, pt: 450, claimed: sp.monthly.claimed.includes("m_win30") },
      { id: "m_t2_3",  label: "討伐『💀 ★★極限』以上のボスを今月3回撃破", cur: sp.monthly.tier2Wins, max: 3, pt: 500, claimed: sp.monthly.claimed.includes("m_t2_3") },
      { id: "m_t3_2",  label: "討伐『🩸 ★★★災厄』以上のボスを手動で2回撃破", cur: sp.monthly.tier3Manual, max: 2, pt: 700, claimed: sp.monthly.claimed.includes("m_t3_2") },
      { id: "m_t4_1",  label: "討伐『👑 ★★★★終焉』ボスを手動で1回撃破", cur: sp.monthly.tier4Manual, max: 1, pt: 900, claimed: sp.monthly.claimed.includes("m_t4_1") },
      { id: "m_raid3", label: "☄️ 融光レイドへ今月3回挑戦", cur: sp.monthly.raids, max: 3, pt: 450, claimed: sp.monthly.claimed.includes("m_raid3") }
    ]
  };
}

function gspAddPoints(amount, silent = false) {
  const sp = gspEnsureState();
  if (!sp || !amount) return;
  const beforeLv = gspCalcLevelFromPt(sp.pt).lv;
  sp.pt = Math.min(99999, Number(sp.pt || 0) + Number(amount));
  const afterLv = gspCalcLevelFromPt(sp.pt).lv;
  if (typeof saveGame === "function") saveGame();
  if (typeof gsRenderHomeReclaimBar === "function") gsRenderHomeReclaimBar();
  if (!silent && afterLv > beforeLv) {
    showToast(`🎫 開拓パス Lv.${afterLv} にランクアップ！（目標ハブから報酬受取）`);
  }
}

function gspCountClaimable() {
  const sp = gspEnsureState();
  if (!sp) return 0;
  const info = gspCalcLevelFromPt(sp.pt);
  let cnt = 0;
  for (let lv = 1; lv <= info.lv; lv++) {
    if (!sp.claimedLevels.includes(lv)) cnt += 1;
  }
  const mis = gspGetPassMissions();
  [...mis.daily, ...mis.monthly].forEach(m => {
    if (!m.claimed && m.cur >= m.max) cnt += 1;
  });
  return cnt;
}

function gspGrantRewardObj(rw) {
  if (!rw || !state) return;
  if (rw.gems) state.gems = Number(state.gems || 0) + rw.gems;
  if (rw.tickets) state.cardTickets = Number(state.cardTickets || 0) + rw.tickets;
  if (rw.crests) state.arcCrests = Number(state.arcCrests || 0) + rw.crests;
  if (rw.cores) state.cores = Number(state.cores || 0) + rw.cores;
  if (rw.books) state.expBooks = Number(state.expBooks || 0) + rw.books;
  if (rw.credits) state.credits = Number(state.credits || 0) + rw.credits;
  if (rw.title && typeof gsGrantTitle === "function") gsGrantTitle(rw.title);
  if (rw.card) {
    gspRegisterMonthlyCardsToPool();
    state.ownedCards = state.ownedCards || {};
    state.ownedCards[rw.card.id] = Number(state.ownedCards[rw.card.id] || 0) + 1;
  }
  if (rw.emblem) {
    state.goals.seasonEmblems = state.goals.seasonEmblems || [];
    if (!state.goals.seasonEmblems.some(e => e.id === rw.emblem.id)) {
      state.goals.seasonEmblems.unshift(rw.emblem);
    }
    state.goals.equippedEmblems = state.goals.equippedEmblems || [];
    if (!state.goals.equippedEmblems.includes(rw.emblem.id)) {
      state.goals.equippedEmblems.unshift(rw.emblem.id);
      if (state.goals.equippedEmblems.length > 3) state.goals.equippedEmblems.length = 3;
    }
  }
}

function gspClaimMission(kind, mId) {
  const sp = gspEnsureState();
  if (!sp) return;
  const mis = gspGetPassMissions()[kind] || [];
  const target = mis.find(m => m.id === mId);
  if (!target || target.claimed || target.cur < target.max) return;
  sp[kind].claimed.push(mId);
  gspAddPoints(target.pt, true);
  playSfx("gift");
  showToast(`🎫 開拓パスPt +${target.pt} 獲得！`);
  if (typeof gsRenderHubModal === "function") gsRenderHubModal();
}

function gspClaimLevel(lv) {
  const sp = gspEnsureState();
  if (!sp || sp.claimedLevels.includes(lv)) return;
  const info = gspCalcLevelFromPt(sp.pt);
  if (info.lv < lv) return;
  const row = gspBuildRewardTiers().find(r => r.lv === lv);
  if (!row) return;
  sp.claimedLevels.push(lv);
  gspGrantRewardObj(row.rw);
  saveGame();
  playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  if (typeof gsRenderHomeReclaimBar === "function") gsRenderHomeReclaimBar();
  if (typeof gsRenderHubModal === "function") gsRenderHubModal();
  showToast(`🎁 開拓パス Lv.${lv} 報酬を受け取りました！`);
}

function gspClaimAll() {
  const sp = gspEnsureState();
  if (!sp) return;
  let claimedCnt = 0;

  // 1. 達成済みの任務を先にすべて回収してレベルを上げる
  const mis = gspGetPassMissions();
  ["daily", "monthly"].forEach(kind => {
    mis[kind].forEach(m => {
      if (!m.claimed && m.cur >= m.max) {
        sp[kind].claimed.push(m.id);
        sp.pt = Math.min(99999, Number(sp.pt || 0) + m.pt);
        claimedCnt += 1;
      }
    });
  });

  // 2. 到達済みのパスLv報酬をまとめて回収
  const info = gspCalcLevelFromPt(sp.pt);
  const rows = gspBuildRewardTiers();
  rows.forEach(r => {
    if (r.lv <= info.lv && !sp.claimedLevels.includes(r.lv)) {
      sp.claimedLevels.push(r.lv);
      gspGrantRewardObj(r.rw);
      claimedCnt += 1;
    }
  });

  if (claimedCnt === 0) {
    showToast("受け取れるパス報酬・任務はありません");
    return;
  }
  saveGame();
  playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  if (typeof gsRenderHomeReclaimBar === "function") gsRenderHomeReclaimBar();
  if (typeof gsRenderHubModal === "function") gsRenderHubModal();
  showToast(`🎁 月次開拓パス報酬を ${claimedCnt}件 一括受取しました！`);
}

function gspToggleEquippedEmblem(embId) {
  gspEnsureState();
  const eq = state.goals.equippedEmblems;
  const idx = eq.indexOf(embId);
  if (idx >= 0) {
    eq.splice(idx, 1);
  } else {
    if (eq.length >= 3) eq.pop();
    eq.unshift(embId);
  }
  saveGame();
  playSfx("switch");
  if (typeof cfRenderIdCardModal === "function" && document.getElementById("modal-cf-idcard")?.classList.contains("active")) {
    cfRenderIdCardModal();
  }
}

function gspGetEquippedEmblemLabels() {
  gspEnsureState();
  const all = state?.goals?.seasonEmblems || [];
  const eq = state?.goals?.equippedEmblems || [];
  if (!all.length) return [];
  const picked = eq.map(id => all.find(e => e.id === id)).filter(Boolean);
  return (picked.length ? picked : all.slice(0, 3)).map(e => e.label);
}

// ---------- 🖥️ 目標ハブ「🎫 月次パス」タブの描画 ----------
function gspBuildPassTabHtml() {
  const sp = gspEnsureState();
  const { shortYm, daysLeft, theme } = gspGetCurrentKeys();
  const info = gspCalcLevelFromPt(sp.pt);
  const pct = info.isMax ? 100 : Math.min(100, Math.round((info.curInLv / info.reqNext) * 100));
  const mis = gspGetPassMissions();
  const rows = gspBuildRewardTiers();
  const claimable = gspCountClaimable();

  const renderMissionList = (kind, list) => list.map(m => {
    const ok = m.cur >= m.max;
    return `
      <div class="gsp-mission-row ${m.claimed ? "done" : (ok ? "ready" : "")}">
        <div style="flex:1; min-width:0; text-align:left;">
          <div style="font-size:10.5px; font-weight:800;">${m.claimed ? "✅ " : ""}${gsEsc(m.label)}</div>
          <div style="font-size:9.5px; color:var(--muted);">進捗：${Math.min(m.cur, m.max)}/${m.max} ｜ 報酬：<strong>+${m.pt} Pt</strong></div>
        </div>
        ${m.claimed
          ? `<span class="tag" style="font-size:9px; background:#18b88a; color:#fff;">済</span>`
          : (ok
              ? `<button class="btn-xs btn-accent2" onclick="gspClaimMission('${kind}', '${m.id}')">受取</button>`
              : `<span style="font-size:9.5px; color:var(--muted); font-weight:900;">進行中</span>`)}
      </div>
    `;
  }).join("");

  return `
    <div class="gsp-hero">
      <div class="top-row">
        <strong style="font-size:13px;">${theme.icon} ${shortYm}：${gsEsc(theme.name)}</strong>
        <span class="tag" style="background:rgba(0,0,0,0.35); color:#f3cf00; font-size:9.5px;">残り ${daysLeft}日</span>
      </div>
      <div class="top-row" style="margin-top:6px;">
        <span style="font-size:20px; font-weight:900;">Lv.${info.lv} <small style="font-size:11px; opacity:0.85;">/ 30</small></span>
        <span style="font-size:10.5px; font-weight:800;">${info.isMax ? "👑 SEASON MAX 完走！" : `次Lvまで ${info.curInLv} / ${info.reqNext} Pt`}</span>
      </div>
      <div class="gs-reclaim-bar-lg"><div style="width:${pct}%;"></div></div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-top:7px;">
        <span style="font-size:9.5px; opacity:0.9;">Lv.25限定戦術札 ／ Lv.30 IDカード制覇エンブレム</span>
        <button class="btn-xs ${claimable > 0 ? "btn-accent2" : ""}" ${claimable > 0 ? "" : "disabled"} onclick="gspClaimAll()">
          🎁 一括受取${claimable > 0 ? `(${claimable})` : ""}
        </button>
      </div>
    </div>

    <details open style="margin-top:8px; background:var(--surface-sub); border:1px solid var(--border); border-radius:10px; padding:7px 9px;">
      <summary style="font-size:11.5px; font-weight:900; cursor:pointer; text-align:left;">📅 デイリー開拓任務（毎日0時リセット）</summary>
      <div style="display:flex; flex-direction:column; gap:5px; margin-top:6px;">
        ${renderMissionList("daily", mis.daily)}
      </div>
    </details>

    <details style="margin-top:7px; background:var(--surface-sub); border:1px solid var(--border); border-radius:10px; padding:7px 9px;">
      <summary style="font-size:11.5px; font-weight:900; cursor:pointer; text-align:left;">🗓️ マンスリー高難度任務（大量パスPt）</summary>
      <div style="display:flex; flex-direction:column; gap:5px; margin-top:6px;">
        ${renderMissionList("monthly", mis.monthly)}
      </div>
    </details>

    <div style="font-size:11px; font-weight:900; text-align:left; margin:9px 0 5px;">🎁 月次パス報酬トラック（Lv.1〜30）</div>
    <div style="display:flex; flex-direction:column; gap:5px;">
      ${rows.map(r => {
        const unlocked = info.lv >= r.lv;
        const claimed = sp.claimedLevels.includes(r.lv);
        return `
          <div class="gsp-tier-row ${r.highlight ? "is-hl" : ""} ${claimed ? "is-claimed" : (unlocked ? "is-ready" : "")}">
            <span class="gsp-lv-pill">Lv.${r.lv}</span>
            <div style="flex:1; min-width:0; text-align:left; font-size:10.5px; font-weight:${r.highlight ? "900" : "700"};">
              ${gsEsc(r.label)}
            </div>
            ${claimed
              ? `<span class="tag" style="background:#18b88a; color:#fff; font-size:9px;">受取済</span>`
              : (unlocked
                  ? `<button class="btn-xs btn-accent2" onclick="gspClaimLevel(${r.lv})">受取</button>`
                  : `<span style="font-size:9.5px; opacity:0.55;">🔒</span>`)}
          </div>
        `;
      }).join("")}
    </div>
  `;
}

// ---------- 🔗 第1弾（goals_system.js）・バトル・IDカードとの安全フック ----------
(function installSeasonPassHooks() {
  gspRegisterMonthlyCardsToPool();

  // 1. 目標ハブの未受取カウントに月次パスを合算
  if (typeof window.gsCountClaimable === "function" && !window.gsCountClaimable._gspHooked) {
    const origCount = window.gsCountClaimable;
    window.gsCountClaimable = function() {
      const base = origCount.apply(this, arguments);
      const passCnt = gspCountClaimable();
      return { ...base, pass: passCnt, total: (base.total || 0) + passCnt };
    };
    window.gsCountClaimable._gspHooked = true;
  }

  // 2. 目標ハブモーダルを3タブ構成（ロードマップ / 奪還率 / 月次パス）へ拡張
  if (typeof window.gsRenderHubModal === "function" && !window.gsRenderHubModal._gspHooked) {
    const origRenderHub = window.gsRenderHubModal;
    window.gsRenderHubModal = function() {
      const counts = window.gsCountClaimable();
      const rec = typeof gsCalcReclaimRate === "function" ? gsCalcReclaimRate() : { pct: 0 };
      const sp = gspEnsureState();
      const passLv = sp ? gspCalcLevelFromPt(sp.pt).lv : 0;

      if (gsActiveHubTab === "pass") {
        const modal = document.getElementById("modal-gs-hub");
        if (!modal) return;
        modal.innerHTML = `
          <div class="modal-box" onclick="event.stopPropagation()" style="max-height:88dvh; overflow-y:auto;">
            <div class="top-row" style="margin-bottom:8px;">
              <strong style="font-size:14.5px;">🧭 開拓目標 ＆ 月次パス</strong>
              <button class="btn-xs" onclick="document.getElementById('modal-gs-hub').classList.remove('active')">閉じる ✕</button>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:5px; margin-bottom:9px;">
              <button class="btn-xs" style="padding:7px 2px; font-size:10px;" onclick="gsActiveHubTab='roadmap'; playSfx('tap'); gsRenderHubModal();">🧭 ロードマップ${counts.roadmap ? `(${counts.roadmap})` : ""}</button>
              <button class="btn-xs" style="padding:7px 2px; font-size:10px;" onclick="gsActiveHubTab='reclaim'; playSfx('tap'); gsRenderHubModal();">🌍 ${rec.pct.toFixed(0)}%${counts.reclaim ? `(${counts.reclaim})` : ""}</button>
              <button class="btn-xs btn-primary" style="padding:7px 2px; font-size:10px;" onclick="gsActiveHubTab='pass'; playSfx('tap'); gsRenderHubModal();">🎫 パスLv.${passLv}${counts.pass ? `(${counts.pass})` : ""}</button>
            </div>
            ${gspBuildPassTabHtml()}
          </div>
        `;
        return;
      }

      origRenderHub.apply(this, arguments);
      const modal = document.getElementById("modal-gs-hub");
      const tabGrid = modal?.querySelector(".modal-box > div:nth-child(2)");
      if (tabGrid) {
        tabGrid.style.gridTemplateColumns = "repeat(3, 1fr)";
        tabGrid.style.gap = "5px";
        tabGrid.innerHTML = `
          <button class="btn-xs ${gsActiveHubTab === "roadmap" ? "btn-primary" : ""}" style="padding:7px 2px; font-size:10px;" onclick="gsActiveHubTab='roadmap'; playSfx('tap'); gsRenderHubModal();">🧭 ロードマップ${counts.roadmap ? `(${counts.roadmap})` : ""}</button>
          <button class="btn-xs ${gsActiveHubTab === "reclaim" ? "btn-primary" : ""}" style="padding:7px 2px; font-size:10px;" onclick="gsActiveHubTab='reclaim'; playSfx('tap'); gsRenderHubModal();">🌍 ${rec.pct.toFixed(0)}%${counts.reclaim ? `(${counts.reclaim})` : ""}</button>
          <button class="btn-xs" style="padding:7px 2px; font-size:10px;" onclick="gsActiveHubTab='pass'; playSfx('tap'); gsRenderHubModal();">🎫 パスLv.${passLv}${counts.pass ? `(${counts.pass})` : ""}</button>
        `;
      }
    };
    window.gsRenderHubModal._gspHooked = true;
  }

  // 3. IDカード（自分・共有URL・掲示板・名刺帳）に月次制覇エンブレムを自動反映
  if (typeof window.cfBuildMyCardPayload === "function" && !window.cfBuildMyCardPayload._gspHooked) {
    const origPayload = window.cfBuildMyCardPayload;
    window.cfBuildMyCardPayload = function() {
      const p = origPayload.apply(this, arguments);
      const embs = gspGetEquippedEmblemLabels();
      if (embs.length) p.em = embs;
      return p;
    };
    window.cfBuildMyCardPayload._gspHooked = true;
  }

  if (typeof window.cfRenderIdCardPlateHtml === "function" && !window.cfRenderIdCardPlateHtml._gspHooked) {
    const origPlate = window.cfRenderIdCardPlateHtml;
    window.cfRenderIdCardPlateHtml = function(card, isForeign) {
      let html = origPlate.apply(this, arguments);
      const embs = isForeign ? (Array.isArray(card?.em) ? card.em : []) : gspGetEquippedEmblemLabels();
      if (embs.length > 0) {
        const embBar = `
          <div class="gsp-id-emblem-row">
            ${embs.slice(0, 3).map(lbl => `<span class="gsp-id-emblem-chip">${gsEsc(lbl)}</span>`).join("")}
          </div>
        `;
        html = html.replace('<div class="cf-id-footer">', `${embBar}<div class="cf-id-footer">`);
      }
      return html;
    };
    window.cfRenderIdCardPlateHtml._gspHooked = true;
  }

  if (typeof window.cfRenderIdCardModal === "function" && !window.cfRenderIdCardModal._gspHooked) {
    const origIdModal = window.cfRenderIdCardModal;
    window.cfRenderIdCardModal = function() {
      const r = origIdModal.apply(this, arguments);
      const modal = document.getElementById("modal-cf-idcard");
      const box = modal?.querySelector(".modal-box");
      if (!box || box.querySelector("#gsp-emblem-picker")) return r;
      if (typeof cfActiveIdCardTab !== "undefined" && cfActiveIdCardTab !== "mine") return r;
      gspEnsureState();
      const all = state?.goals?.seasonEmblems || [];
      if (!all.length) return r;
      const eq = state?.goals?.equippedEmblems || [];
      const wrap = document.createElement("div");
      wrap.id = "gsp-emblem-picker";
      wrap.style.cssText = "margin-top:6px; padding-top:6px; border-top:1px dashed var(--border); text-align:left;";
      wrap.innerHTML = `
        <div style="font-size:10px; font-weight:900; color:var(--muted); margin-bottom:4px;">🏅 月次制覇エンブレム（名刺に最大3個まで表示）：</div>
        <div style="display:flex; flex-wrap:wrap; gap:4px;">
          ${all.map(e => `
            <button class="btn-xs ${eq.includes(e.id) ? "btn-primary" : ""}" style="font-size:9.5px; padding:3px 7px;" onclick="gspToggleEquippedEmblem('${gsEsc(e.id)}')">
              ${eq.includes(e.id) ? "✓ " : ""}${gsEsc(e.label)}
            </button>
          `).join("")}
        </div>
      `;
      box.appendChild(wrap);
      return r;
    };
    window.cfRenderIdCardModal._gspHooked = true;
  }

  // 4. バトル・周回・ストーリー・レイド・キャンプ/強化とパス進捗を自動連動
  if (typeof window.finishBattle === "function" && !window.finishBattle._gspHooked) {
    const origFinish = window.finishBattle;
    window.finishBattle = function(isWin) {
      const snap = (isWin && typeof btl !== "undefined" && btl && !btl.finished)
        ? { tierId: Number(btl.tierId || 0), isManual: !btl.usedAuto, isHunt: !!(btl.ctx?.isTieredHunt || !btl.ctx) }
        : null;
      const r = origFinish.apply(this, arguments);
      if (snap) {
        const sp = gspEnsureState();
        if (sp) {
          sp.daily.battles += 1;
          sp.monthly.wins += 1;
          if (snap.isManual) sp.daily.manualWins += 1;
          if (snap.isHunt && snap.tierId >= 2) sp.monthly.tier2Wins += 1;
          if (snap.isHunt && snap.tierId >= 3 && snap.isManual) sp.monthly.tier3Manual += 1;
          if (snap.isHunt && snap.tierId >= 4 && snap.isManual) sp.monthly.tier4Manual += 1;
          const ptByTier = [25, 40, 60, 95, 150][snap.tierId] || 25;
          gspAddPoints(ptByTier + (snap.isManual ? 15 : 0));
        }
      }
      return r;
    };
    window.finishBattle._gspHooked = true;
  }

  if (typeof window.sweepGrowthQuestOnce === "function" && !window.sweepGrowthQuestOnce._gspHooked) {
    const origSweep = window.sweepGrowthQuestOnce;
    window.sweepGrowthQuestOnce = function() {
      const beforeEn = Number(state?.en || 0);
      const r = origSweep.apply(this, arguments);
      if (Number(state?.en || 0) < beforeEn) {
        const sp = gspEnsureState();
        if (sp) {
          sp.daily.battles += 1;
          sp.monthly.wins += 1;
          gspAddPoints(18);
        }
      }
      return r;
    };
    window.sweepGrowthQuestOnce._gspHooked = true;
  }

  if (typeof window.finishRaidBattle === "function" && !window.finishRaidBattle._gspHooked) {
    const origRaid = window.finishRaidBattle;
    window.finishRaidBattle = function() {
      const valid = typeof btl !== "undefined" && btl && !btl.finished;
      const r = origRaid.apply(this, arguments);
      if (valid) {
        const sp = gspEnsureState();
        if (sp) {
          sp.daily.battles += 1;
          sp.monthly.raids += 1;
          gspAddPoints(60);
        }
      }
      return r;
    };
    window.finishRaidBattle._gspHooked = true;
  }

  if (typeof window.completeStoryChapter === "function" && !window.completeStoryChapter._gspHooked) {
    const origStory = window.completeStoryChapter;
    window.completeStoryChapter = function() {
      const first = origStory.apply(this, arguments);
      if (first) gspAddPoints(40);
      return first;
    };
    window.completeStoryChapter._gspHooked = true;
  }

  const hookCampUpgrade = (fnName) => {
    if (typeof window[fnName] === "function" && !window[fnName]._gspHooked) {
      const orig = window[fnName];
      window[fnName] = function() {
        const r = orig.apply(this, arguments);
        const sp = gspEnsureState();
        if (sp) {
          sp.daily.campOrUpgrade += 1;
          if (typeof saveGame === "function") saveGame();
          if (typeof gsRenderHomeReclaimBar === "function") gsRenderHomeReclaimBar();
        }
        return r;
      };
      window[fnName]._gspHooked = true;
    }
  };
  hookCampUpgrade("collectCampOutput");
  hookCampUpgrade("levelUpCharacter");

  const boot = () => setTimeout(() => {
    gspRegisterMonthlyCardsToPool();
    if (typeof gsRenderHomeReclaimBar === "function") gsRenderHomeReclaimBar();
  }, 420);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

window.gspClaimMission = gspClaimMission;
window.gspClaimLevel = gspClaimLevel;
window.gspClaimAll = gspClaimAll;
window.gspToggleEquippedEmblem = gspToggleEquippedEmblem;
window.MF_SEASON_PASS = {
  getKeys: gspGetCurrentKeys,
  addPoints: gspAddPoints,
  countClaimable: gspCountClaimable
};
