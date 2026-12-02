// =========================================================
// 🏆 実績120項目 大型拡張パック（achievements_expand.js）
//   ・既存92項目 ＋ 新規120項目 ＝ 合計212項目（★1入門〜★5ゲキムズ）
//   ・最新要素（対人競技・先制・JG・キルストップ・クラウド引継・UR等）を完全網羅
//   ・新タブ「🏟️対人・新」＆ 難易度フィルタ（★1〜★5鬼）を自動追加
// =========================================================
(function installAchievementsExpansion120() {
  if (window._mfAchExpand120Loaded) return;
  window._mfAchExpand120Loaded = true;

  let rhDiffFilter = 0; // 0:全難度, 1..5: ★1..★5

  const DIFF_META = {
    1: { label: "★1 入門",     bg: "#10b981", fg: "#ffffff" },
    2: { label: "★2 初級",     bg: "#3b82f6", fg: "#ffffff" },
    3: { label: "★3 中級",     bg: "#8b5cf6", fg: "#ffffff" },
    4: { label: "★4 上級",     bg: "#f59e0b", fg: "#111827" },
    5: { label: "★5 ゲキムズ", bg: "linear-gradient(135deg,#dc2626,#9333ea,#facc15)", fg: "#ffffff" }
  };

  const PVP_NEW_UR_IDS = [
    "pvp_ur_aegis_breaker",
    "pvp_ur_chrono_tempo",
    "pvp_ur_meteor_catastrophe",
    "pvp_ur_eternal_sanctuary"
  ];

  function ensureExtraStats() {
    if (typeof state === "undefined" || !state) return {};
    if (!state.achStats) state.achStats = {};
    const s = state.achStats;
    const numKeys = [
      "manualWins", "fastWins5", "fastWins3", "highReactBattles", "highChainBattles",
      "tier1Clears", "endFastManual",
      "pvpMatches", "pvpTotalWins", "pvpFirstStrikes", "pvpJustGuards",
      "pvpKillStops", "pvpGuardBreaks", "pvpStampsSent", "pvpMulligans",
      "pvpSuddenWins", "jsonBackups", "friendsMax"
    ];
    numKeys.forEach(k => { if (typeof s[k] !== "number") s[k] = Number(s[k] || 0); });
    return s;
  }

  function getMyNameSafe() {
    try {
      const n = window.MF_PVP_SOCIAL?.getMyPvpRecord?.()?.name;
      if (n && String(n).trim()) return String(n).trim();
    } catch (_) {}
    if (typeof state !== "undefined" && state) {
      const n = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (n && String(n).trim()) return String(n).trim();
    }
    return "第7小隊隊長";
  }

  // ---------- 集計ヘルパー（すべて安全フォールバック付き） ----------
  function getPvpSeasonsArr() {
    const map = state?.onlinePvp?.seasons;
    return (map && typeof map === "object") ? Object.values(map) : [];
  }
  function getRankWinsTotal() {
    return getPvpSeasonsArr().reduce((sum, s) => sum + Number(s?.wins || 0), 0);
  }
  function getRankBestRp() {
    const arr = getPvpSeasonsArr();
    if (!arr.length) return 1000;
    return Math.max(1000, ...arr.map(s => Math.max(Number(s?.rp || 1000), Number(s?.maxRp || 1000))));
  }
  function getRankBestStreak() {
    const arr = getPvpSeasonsArr();
    const curMax = arr.length ? Math.max(0, ...arr.map(s => Number(s?.streak || 0))) : 0;
    const saved = Number(state?.achStats?.pvpBestStreak || 0);
    const best = Math.max(curMax, saved);
    if (state?.achStats && best > saved) state.achStats.pvpBestStreak = best;
    return best;
  }
  function getPvpTotalWins() {
    return Math.max(Number(state?.achStats?.pvpTotalWins || 0), getRankWinsTotal());
  }
  function getPvpTotalMatches() {
    const rankMatches = getPvpSeasonsArr().reduce((sum, s) => sum + Number(s?.wins || 0) + Number(s?.losses || 0), 0);
    return Math.max(Number(state?.achStats?.pvpMatches || 0), rankMatches);
  }
  function countFullDupeChars() {
    const owned = state?.ownedChars || [];
    return owned.filter(id => {
      const d = window.MF_LIMIT_BREAK?.getDupeCount
        ? Number(window.MF_LIMIT_BREAK.getDupeCount(id) || 0)
        : Math.max(Number(state?.charDupes?.[id] || 0), Number(state?.uncapped?.charDupes?.[id] || 0));
      return d >= 5;
    }).length;
  }
  function countPvpNewUrOwned() {
    return PVP_NEW_UR_IDS.filter(id =>
      Number(state?.ownedCards?.[id] || 0) > 0 || Number(state?.cardLevels?.[id] || 0) > 0
    ).length;
  }
  function countUltimateKiwamiOwned() {
    const pool = (window.MF_CARDS?.ensurePool ? window.MF_CARDS.ensurePool() : window.MF_CARDS?.TACTIC_CARDS) || {};
    return Object.keys(pool).filter(id => {
      const c = pool[id];
      if (!c) return false;
      const isKiwami = /【極】/.test(c.name || "") || c.isUltimateForge;
      return isKiwami && (Number(state?.ownedCards?.[id] || 0) > 0 || Number(state?.cardLevels?.[id] || 0) > 0);
    }).length;
  }
  function hasEditedIdComment() {
    const c = String(state?.onlinePvp?.comment || "").trim();
    return (c && c !== "第7クリアラー小隊、前線開拓中！") ? 1 : 0;
  }
  function hasUsedDeckSlots() {
    const slots = state?.onlinePvp?.deckSlots;
    if (!Array.isArray(slots)) return 0;
    const renamed = slots.some((s, i) => s?.name && s.name !== `デッキ ${i + 1}`);
    const switched = Number(state?.onlinePvp?.activeDeckSlot || 0) > 0;
    return (renamed || switched) ? 1 : 0;
  }
  function countClaimedTotal() {
    return Array.isArray(state?.claimedAchievements) ? state.claimedAchievements.length : 0;
  }
  function safeLvCount(minLv) {
    if (typeof rhCountCharsWithLv === "function") return rhCountCharsWithLv(minLv);
    return Object.values(state?.charLevels || {}).filter(v => Number(v || 0) >= minLv).length;
  }
  function safeOwnedCards() {
    if (typeof rhCountOwnedCards === "function") return rhCountOwnedCards();
    return Object.values(state?.ownedCards || {}).filter(v => Number(v || 0) > 0).length;
  }
  function safeMaxLvCards() {
    if (typeof rhCountMaxLvCards === "function") return rhCountMaxLvCards();
    const lvMap = state?.cardLevels || state?.ownedCards || {};
    return Object.values(lvMap).filter(v => Number(v || 0) >= 5).length;
  }
  function safeTeamPower() {
    if (typeof rhGetTeamPower === "function") return rhGetTeamPower();
    return 0;
  }
  function safeTowerBest() {
    if (typeof rhGetTowerBest === "function") return rhGetTowerBest();
    return Number(state?.endgame?.towerClearedFloor ?? state?.towerMaxFloor ?? 0);
  }
  function safeRaidBest() {
    if (typeof rhGetRaidBest === "function") return rhGetRaidBest();
    return Number(state?.endgame?.raidBestScore ?? state?.raidBestScore ?? 0);
  }

  // =========================================================
  // 🏆 追加120項目リスト（★1入門 〜 ★5ゲキムズ）
  // =========================================================
  const EXTRA_ACHIEVEMENTS_120 = [
    // ===== 🏟️ オンライン対戦・競技（35項目） =====
    { id: "ex_pvp_play_1",    cat: "pvp", diff: 1, title: "アリーナ初陣",            desc: "オンライン対戦（模擬戦含む）を1戦プレイ",       target: 1,    get: () => getPvpTotalMatches(),                        gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_pvp_play_5",    cat: "pvp", diff: 2, title: "アリーナ常連隊長",        desc: "オンライン対戦（模擬戦含む）を累計5戦プレイ",   target: 5,    get: () => getPvpTotalMatches(),                        gems: 100,  tk: 2,  cr: 0,   rb: 0 },
    { id: "ex_pvp_play_20",   cat: "pvp", diff: 3, title: "歴戦のデュエリスト",      desc: "オンライン対戦（模擬戦含む）を累計20戦プレイ",  target: 20,   get: () => getPvpTotalMatches(),                        gems: 180,  tk: 3,  cr: 10,  rb: 0 },
    { id: "ex_pvp_play_50",   cat: "pvp", diff: 4, title: "戦場に生きる決闘者",      desc: "オンライン対戦（模擬戦含む）を累計50戦プレイ",  target: 50,   get: () => getPvpTotalMatches(),                        gems: 320,  tk: 5,  cr: 25,  rb: 0 },

    { id: "ex_pvp_win_1",     cat: "pvp", diff: 1, title: "対人戦・初勝利！",        desc: "オンライン対戦（模擬戦含む）で初めて勝利",      target: 1,    get: () => getPvpTotalWins(),                           gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_pvp_win_5",     cat: "pvp", diff: 2, title: "戦術読み合いの勝者",      desc: "オンライン対戦（模擬戦含む）で累計5勝",         target: 5,    get: () => getPvpTotalWins(),                           gems: 120,  tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_pvp_win_15",    cat: "pvp", diff: 3, title: "アリーナの注目株",        desc: "オンライン対戦（模擬戦含む）で累計15勝",        target: 15,   get: () => getPvpTotalWins(),                           gems: 220,  tk: 3,  cr: 15,  rb: 0 },
    { id: "ex_pvp_win_50",    cat: "pvp", diff: 4, title: "百戦のアリーナ王者",      desc: "オンライン対戦（模擬戦含む）で累計50勝",        target: 50,   get: () => getPvpTotalWins(),                           gems: 420,  tk: 6,  cr: 35,  rb: 0 },
    { id: "ex_pvp_win_150",   cat: "pvp", diff: 5, title: "不敗神話の剣闘士",        desc: "オンライン対戦（模擬戦含む）で累計150勝",       target: 150,  get: () => getPvpTotalWins(),                           gems: 850,  tk: 10, cr: 80,  rb: 1 },

    { id: "ex_rank_win_1",    cat: "pvp", diff: 2, title: "ランク戦・初星",          desc: "ランク戦で初めて勝利",                          target: 1,    get: () => getRankWinsTotal(),                          gems: 100,  tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_rank_win_3",    cat: "pvp", diff: 2, title: "ランク戦・新星",          desc: "ランク戦で累計3勝",                             target: 3,    get: () => getRankWinsTotal(),                          gems: 150,  tk: 2,  cr: 10,  rb: 0 },
    { id: "ex_rank_win_10",   cat: "pvp", diff: 3, title: "ランク戦・精鋭指揮官",    desc: "ランク戦で累計10勝",                            target: 10,   get: () => getRankWinsTotal(),                          gems: 260,  tk: 4,  cr: 20,  rb: 0 },
    { id: "ex_rank_win_30",   cat: "pvp", diff: 4, title: "ランク戦・猛者",          desc: "ランク戦で累計30勝",                            target: 30,   get: () => getRankWinsTotal(),                          gems: 480,  tk: 6,  cr: 45,  rb: 0 },
    { id: "ex_rank_win_100",  cat: "pvp", diff: 5, title: "ランク戦・生ける伝説",    desc: "ランク戦で累計100勝",                           target: 100,  get: () => getRankWinsTotal(),                          gems: 1000, tk: 12, cr: 100, rb: 1 },

    { id: "ex_rp_1050",       cat: "pvp", diff: 2, title: "レート上昇の兆し",        desc: "ランク戦 RP 1,050 に到達",                      target: 1050, get: () => getRankBestRp(),                             gems: 100,  tk: 1,  cr: 5,   rb: 0 },
    { id: "ex_rp_1150",       cat: "pvp", diff: 2, title: "🥇 ゴールド昇格",         desc: "ランク戦 ゴールド帯（RP 1,150）に到達",         target: 1150, get: () => getRankBestRp(),                             gems: 160,  tk: 2,  cr: 10,  rb: 0 },
    { id: "ex_rp_1300",       cat: "pvp", diff: 3, title: "💠 プラチナ昇格",         desc: "ランク戦 プラチナ帯（RP 1,300）に到達",         target: 1300, get: () => getRankBestRp(),                             gems: 260,  tk: 4,  cr: 20,  rb: 0 },
    { id: "ex_rp_1500",       cat: "pvp", diff: 4, title: "💎 ダイヤ昇格",           desc: "ランク戦 ダイヤ帯（RP 1,500）に到達",           target: 1500, get: () => getRankBestRp(),                             gems: 400,  tk: 5,  cr: 35,  rb: 0 },
    { id: "ex_rp_1750",       cat: "pvp", diff: 4, title: "🌌 マスター降臨",         desc: "ランク戦 マスター帯（RP 1,750）に到達",         target: 1750, get: () => getRankBestRp(),                             gems: 650,  tk: 8,  cr: 60,  rb: 1 },
    { id: "ex_rp_2000",       cat: "pvp", diff: 5, title: "👑 グランドマスター",     desc: "ランク戦 グランドマスター（RP 2,000）に到達",   target: 2000, get: () => getRankBestRp(),                             gems: 1000, tk: 12, cr: 100, rb: 1 },
    { id: "ex_rp_2300",       cat: "pvp", diff: 5, title: "🌌 頂点を超えし覇者",     desc: "ランク戦 RP 2,300 に到達（超難関）",            target: 2300, get: () => getRankBestRp(),                             gems: 1500, tk: 15, cr: 150, rb: 1 },

    { id: "ex_streak_2",      cat: "pvp", diff: 2, title: "🔥 連勝オーラ覚醒",       desc: "ランク戦で2連勝を達成",                         target: 2,    get: () => getRankBestStreak(),                         gems: 120,  tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_streak_3",      cat: "pvp", diff: 3, title: "🔥 破竹の3連勝",          desc: "ランク戦で3連勝を達成",                         target: 3,    get: () => getRankBestStreak(),                         gems: 200,  tk: 3,  cr: 15,  rb: 0 },
    { id: "ex_streak_5",      cat: "pvp", diff: 4, title: "🔥 止まらぬ5連勝",        desc: "ランク戦で5連勝を達成",                         target: 5,    get: () => getRankBestStreak(),                         gems: 420,  tk: 6,  cr: 35,  rb: 0 },
    { id: "ex_streak_10",     cat: "pvp", diff: 5, title: "🔥 無双の10連勝伝説",     desc: "ランク戦で10連勝を達成（ゲキムズ）",            target: 10,   get: () => getRankBestStreak(),                         gems: 1000, tk: 12, cr: 100, rb: 1 },

    { id: "ex_fs_1",          cat: "pvp", diff: 1, title: "⚡ 電光先制",             desc: "対人戦で先制権を初めて奪取",                    target: 1,    get: () => Number(state?.achStats?.pvpFirstStrikes || 0), gems: 50,  tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_fs_15",         cat: "pvp", diff: 2, title: "⚡ 盤面の主導権",         desc: "対人戦で先制権を累計15回奪取",                  target: 15,   get: () => Number(state?.achStats?.pvpFirstStrikes || 0), gems: 130, tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_fs_60",         cat: "pvp", diff: 3, title: "⚡ 先手必勝の達人",       desc: "対人戦で先制権を累計60回奪取",                  target: 60,   get: () => Number(state?.achStats?.pvpFirstStrikes || 0), gems: 260, tk: 4,  cr: 20,  rb: 0 },
    { id: "ex_fs_200",        cat: "pvp", diff: 4, title: "⚡ 音速の戦術眼",         desc: "対人戦で先制権を累計200回奪取",                 target: 200,  get: () => Number(state?.achStats?.pvpFirstStrikes || 0), gems: 480, tk: 6,  cr: 45,  rb: 0 },

    { id: "ex_jg_1",          cat: "pvp", diff: 1, title: "🛡️ 完璧な受け流し",     desc: "対人戦でジャストガード反撃を初めて成功",        target: 1,    get: () => Number(state?.achStats?.pvpJustGuards || 0), gems: 70,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_jg_10",         cat: "pvp", diff: 3, title: "🛡️ 鉄壁の読み手",       desc: "対人戦でジャストガード反撃を累計10回成功",      target: 10,   get: () => Number(state?.achStats?.pvpJustGuards || 0), gems: 180,  tk: 3,  cr: 15,  rb: 0 },
    { id: "ex_jg_40",         cat: "pvp", diff: 4, title: "🛡️ 絶対防御の達人",     desc: "対人戦でジャストガード反撃を累計40回成功",      target: 40,   get: () => Number(state?.achStats?.pvpJustGuards || 0), gems: 360,  tk: 5,  cr: 30,  rb: 0 },
    { id: "ex_jg_120",        cat: "pvp", diff: 5, title: "🛡️ 心眼のカウンター神", desc: "対人戦でジャストガード反撃を累計120回成功",     target: 120,  get: () => Number(state?.achStats?.pvpJustGuards || 0), gems: 700,  tk: 9,  cr: 70,  rb: 1 },

    { id: "ex_ks_1",          cat: "pvp", diff: 2, title: "💀 キルストップ決着",     desc: "対人戦で先手撃破（キルストップ）を初めて決める",target: 1,    get: () => Number(state?.achStats?.pvpKillStops || 0),  gems: 100,  tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_ks_10",         cat: "pvp", diff: 4, title: "💀 必殺の先手処刑人",     desc: "対人戦でキルストップを累計10回決める",          target: 10,   get: () => Number(state?.achStats?.pvpKillStops || 0),  gems: 360,  tk: 5,  cr: 30,  rb: 0 },

    // ===== 🔰 新機能・ソーシャル・便利機能（15項目） =====
    { id: "ex_cloud_issue",   cat: "pvp", diff: 1, title: "☁️ クラウド保険完備",     desc: "短縮クラウド引き継ぎコードを発行する",          target: 1,    get: () => state?.cloudTransferCode ? 1 : 0,           gems: 80,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_json_bk",       cat: "pvp", diff: 1, title: "💾 万全のローカル保存",   desc: "セーブファイル（.json）を1回保存する",          target: 1,    get: () => Number(state?.achStats?.jsonBackups || 0),  gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_id_comment",    cat: "pvp", diff: 1, title: "🪪 自己紹介の嗜み",       desc: "指揮官IDカードのひとことコメントを編集する",    target: 1,    get: () => hasEditedIdComment(),                         gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_pvp_daily_1",   cat: "pvp", diff: 1, title: "🎁 対人デイリー初達成",   desc: "対人デイリー報酬を初めて受け取る",              target: 1,    get: () => state?.onlinePvp?.dailyClaimDate ? 1 : 0,   gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_deck_slot",     cat: "pvp", diff: 1, title: "📂 戦術デッキの使い分け", desc: "対戦デッキ3枠を切替または名前変更する",         target: 1,    get: () => hasUsedDeckSlots(),                           gems: 60,   tk: 1,  cr: 0,   rb: 0 },

    { id: "ex_stamp_1",       cat: "pvp", diff: 1, title: "💬 まずはご挨拶",         desc: "対戦中にスタンプを初めて送信する",              target: 1,    get: () => Number(state?.achStats?.pvpStampsSent || 0),  gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_stamp_10",      cat: "pvp", diff: 2, title: "💬 ムードメーカー",       desc: "対戦中にスタンプを累計10回送信する",            target: 10,   get: () => Number(state?.achStats?.pvpStampsSent || 0),  gems: 100,  tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_stamp_50",      cat: "pvp", diff: 3, title: "💬 戦場のコミュニケーター",desc: "対戦中にスタンプを累計50回送信する",           target: 50,   get: () => Number(state?.achStats?.pvpStampsSent || 0),  gems: 200,  tk: 3,  cr: 10,  rb: 0 },

    { id: "ex_mul_1",         cat: "pvp", diff: 1, title: "🔄 運命の引き直し",       desc: "対人戦で開幕マリガンを初めて使う",              target: 1,    get: () => Number(state?.achStats?.pvpMulligans || 0),   gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_mul_10",        cat: "pvp", diff: 2, title: "🔄 初手構築のプロ",       desc: "対人戦で開幕マリガンを累計10回使う",            target: 10,   get: () => Number(state?.achStats?.pvpMulligans || 0),   gems: 120,  tk: 2,  cr: 5,   rb: 0 },

    { id: "ex_fr_1",          cat: "pvp", diff: 1, title: "🤝 初めての戦友",         desc: "フレンドを1人作る",                             target: 1,    get: () => Number(state?.achStats?.friendsMax || 0),     gems: 100,  tk: 2,  cr: 0,   rb: 0 },
    { id: "ex_fr_3",          cat: "pvp", diff: 2, title: "🤝 頼もしき戦友たち",     desc: "フレンドを3人作る",                             target: 3,    get: () => Number(state?.achStats?.friendsMax || 0),     gems: 180,  tk: 3,  cr: 10,  rb: 0 },
    { id: "ex_fr_10",         cat: "pvp", diff: 4, title: "🤝 広大な指揮官ネット",   desc: "フレンドを10人作る",                            target: 10,   get: () => Number(state?.achStats?.friendsMax || 0),     gems: 400,  tk: 6,  cr: 30,  rb: 0 },

    { id: "ex_pvp_gb_1",      cat: "pvp", diff: 1, title: "💥 対人・防壁粉砕！",     desc: "対人戦で相手の防壁を崩し札で初めて粉砕",        target: 1,    get: () => Number(state?.achStats?.pvpGuardBreaks || 0), gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_pvp_gb_25",     cat: "pvp", diff: 3, title: "💥 鉄壁砕きの戦術家",     desc: "対人戦で相手の防壁を累計25回粉砕",              target: 25,   get: () => Number(state?.achStats?.pvpGuardBreaks || 0), gems: 260,  tk: 4,  cr: 20,  rb: 0 },

    // ===== ⚔️ ソロバトル戦術・スピード・高難度（25項目） =====
    { id: "ex_hunt_1",        cat: "battle", diff: 1, title: "初陣の凱歌",           desc: "討伐バトルで初めて勝利する",                    target: 1,    get: () => Number(state?.achStats?.hunts || 0),          gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_hunt_5",        cat: "battle", diff: 1, title: "一人前の討伐隊員",     desc: "討伐バトルに累計5勝",                           target: 5,    get: () => Number(state?.achStats?.hunts || 0),          gems: 70,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_react_1",       cat: "battle", diff: 1, title: "元素反応・初体験",     desc: "元素反応を初めて発動する",                      target: 1,    get: () => Number(state?.achStats?.reactions || 0),      gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_react_5",       cat: "battle", diff: 1, title: "元素連携のコツ",       desc: "元素反応を累計5回発動",                         target: 5,    get: () => Number(state?.achStats?.reactions || 0),      gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_chain_1",       cat: "battle", diff: 1, title: "初めての3連チェイン",  desc: "3連チェインを初めて発動する",                   target: 1,    get: () => Number(state?.achStats?.chains3 || 0),        gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_chain_5",       cat: "battle", diff: 1, title: "連携攻撃の心得",       desc: "3連チェインを累計5回発動",                      target: 5,    get: () => Number(state?.achStats?.chains3 || 0),        gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_part_1",        cat: "battle", diff: 1, title: "弱点破壊・第一撃",     desc: "ボスの部位破壊を初めて達成",                    target: 1,    get: () => Number(state?.achStats?.partBreaks || 0),     gems: 60,   tk: 1,  cr: 0,   rb: 0 },

    { id: "ex_man_1",         cat: "battle", diff: 1, title: "己の指揮で勝利",       desc: "手動操作でバトルに初めて勝利",                  target: 1,    get: () => Number(state?.achStats?.manualWins || 0),     gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_man_10",        cat: "battle", diff: 2, title: "現場主義の指揮官",     desc: "手動操作でバトルに累計10勝",                    target: 10,   get: () => Number(state?.achStats?.manualWins || 0),     gems: 110,  tk: 2,  cr: 0,   rb: 0 },
    { id: "ex_man_50",        cat: "battle", diff: 3, title: "熟練マニュアル指揮官", desc: "手動操作でバトルに累計50勝",                    target: 50,   get: () => Number(state?.achStats?.manualWins || 0),     gems: 240,  tk: 4,  cr: 15,  rb: 0 },
    { id: "ex_man_200",       cat: "battle", diff: 4, title: "生粋の戦術マスター",   desc: "手動操作でバトルに累計200勝",                   target: 200,  get: () => Number(state?.achStats?.manualWins || 0),     gems: 480,  tk: 6,  cr: 40,  rb: 0 },
    { id: "ex_man_500",       cat: "battle", diff: 5, title: "手動極致の軍神",       desc: "手動操作でバトルに累計500勝（ゲキムズ）",       target: 500,  get: () => Number(state?.achStats?.manualWins || 0),     gems: 900,  tk: 12, cr: 90,  rb: 1 },

    { id: "ex_fast5_1",       cat: "battle", diff: 2, title: "⚡ 速攻制圧",          desc: "手動で5ターン以内にバトル勝利",                 target: 1,    get: () => Number(state?.achStats?.fastWins5 || 0),      gems: 80,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_fast5_15",      cat: "battle", diff: 3, title: "⚡ 電撃作戦の鬼",      desc: "手動・5ターン以内勝利を累計15回",               target: 15,   get: () => Number(state?.achStats?.fastWins5 || 0),      gems: 180,  tk: 3,  cr: 10,  rb: 0 },
    { id: "ex_fast5_60",      cat: "battle", diff: 4, title: "⚡ 閃光殲滅部隊",      desc: "手動・5ターン以内勝利を累計60回",               target: 60,   get: () => Number(state?.achStats?.fastWins5 || 0),      gems: 360,  tk: 5,  cr: 30,  rb: 0 },
    { id: "ex_fast3_1",       cat: "battle", diff: 3, title: "⚡ 瞬殺の三拍子",      desc: "手動で3ターン以内にバトル勝利",                 target: 1,    get: () => Number(state?.achStats?.fastWins3 || 0),      gems: 150,  tk: 2,  cr: 10,  rb: 0 },
    { id: "ex_fast3_10",      cat: "battle", diff: 4, title: "⚡ 刹那の決着者",      desc: "手動・3ターン以内勝利を累計10回",               target: 10,   get: () => Number(state?.achStats?.fastWins3 || 0),      gems: 350,  tk: 5,  cr: 30,  rb: 0 },

    { id: "ex_hreact_1",      cat: "battle", diff: 2, title: "元素の嵐を呼ぶ者",     desc: "1回の手動戦で元素反応を5回以上発動して勝利",    target: 1,    get: () => Number(state?.achStats?.highReactBattles || 0), gems: 100, tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_hreact_10",     cat: "battle", diff: 3, title: "元素連鎖の魔術師",     desc: "1戦5反応以上の勝利を累計10回",                  target: 10,   get: () => Number(state?.achStats?.highReactBattles || 0), gems: 260, tk: 4,  cr: 20,  rb: 0 },
    { id: "ex_hchain_1",      cat: "battle", diff: 2, title: "ノンストップ連撃",     desc: "1回の手動戦で3連チェインを4回以上発動して勝利", target: 1,    get: () => Number(state?.achStats?.highChainBattles || 0), gems: 100, tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_hchain_10",     cat: "battle", diff: 3, title: "怒濤の連撃指揮官",     desc: "1戦4チェイン以上の勝利を累計10回",              target: 10,   get: () => Number(state?.achStats?.highChainBattles || 0), gems: 260, tk: 4,  cr: 20,  rb: 0 },

    { id: "ex_t1_1",          cat: "battle", diff: 2, title: "🔥 強敵への挑戦",      desc: "★強敵の討伐バトルに初めて勝利",                 target: 1,    get: () => Number(state?.achStats?.tier1Clears || 0),    gems: 100,  tk: 2,  cr: 0,   rb: 0 },
    { id: "ex_t1_10",         cat: "battle", diff: 3, title: "🔥 強敵ハンター",      desc: "★強敵以上の討伐に累計10勝",                     target: 10,   get: () => Number(state?.achStats?.tier1Clears || 0),    gems: 200,  tk: 3,  cr: 10,  rb: 0 },
    { id: "ex_t2_1",          cat: "battle", diff: 3, title: "💀 極限への踏み出し",  desc: "★★極限の討伐バトルに初めて勝利",                target: 1,    get: () => Number(state?.achStats?.tier2Clears || 0),    gems: 140,  tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_t2_25",         cat: "battle", diff: 4, title: "💀 極限踏破の常連",    desc: "★★極限以上の討伐に累計25勝",                    target: 25,   get: () => Number(state?.achStats?.tier2Clears || 0),    gems: 400,  tk: 5,  cr: 30,  rb: 0 },

    // ===== 📈 育成・開拓（15項目） =====
    { id: "ex_lv10_1",        cat: "growth", diff: 1, title: "訓練の成果",           desc: "Lv.10以上の隊員を1名育成",                      target: 1,    get: () => safeLvCount(10),                            gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_lv30_4",        cat: "growth", diff: 2, title: "頼れる前線小隊",       desc: "Lv.30以上の隊員を4名育成",                      target: 4,    get: () => safeLvCount(30),                            gems: 110,  tk: 2,  cr: 0,   rb: 0 },
    { id: "ex_lv50_4",        cat: "growth", diff: 3, title: "歴戦の主力部隊",       desc: "Lv.50以上の隊員を4名育成",                      target: 4,    get: () => safeLvCount(50),                            gems: 180,  tk: 3,  cr: 10,  rb: 0 },
    { id: "ex_lv70_4",        cat: "growth", diff: 3, title: "精鋭特務小隊",         desc: "Lv.70以上の隊員を4名育成",                      target: 4,    get: () => safeLvCount(70),                            gems: 280,  tk: 4,  cr: 20,  rb: 0 },
    { id: "ex_lv90_4",        cat: "growth", diff: 4, title: "極限領域への先陣",     desc: "Lv.90以上の隊員を4名育成",                      target: 4,    get: () => safeLvCount(90),                            gems: 420,  tk: 6,  cr: 35,  rb: 0 },
    { id: "ex_lv100_15",      cat: "growth", diff: 5, title: "星煌連隊の総司令官",   desc: "Lv.100到達の隊員を15名育成（ゲキムズ）",        target: 15,   get: () => safeLvCount(100),                           gems: 1200, tk: 14, cr: 110, rb: 1 },

    { id: "ex_fulldupe_1",    cat: "growth", diff: 3, title: "★5 完凸覚醒・第一号",desc: "完凸（5凸）の隊員を1名達成",                    target: 1,    get: () => countFullDupeChars(),                         gems: 220,  tk: 3,  cr: 15,  rb: 0 },
    { id: "ex_fulldupe_4",    cat: "growth", diff: 4, title: "★5 完凸精鋭カルテット",desc: "完凸（5凸）の隊員を4名達成",                   target: 4,    get: () => countFullDupeChars(),                         gems: 550,  tk: 7,  cr: 50,  rb: 1 },
    { id: "ex_fulldupe_10",   cat: "growth", diff: 5, title: "★5 完全覚醒の大隊",  desc: "完凸（5凸）の隊員を10名達成（ゲキムズ）",       target: 10,   get: () => countFullDupeChars(),                         gems: 1200, tk: 14, cr: 120, rb: 1 },

    { id: "ex_pwr_3k",        cat: "growth", diff: 1, title: "小隊結成！戦力3,000",  desc: "編成小隊の総戦力 3,000 到達",                   target: 3000,   get: () => safeTeamPower(),                          gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_pwr_70k",       cat: "growth", diff: 5, title: "超越戦力 70,000",      desc: "編成小隊の総戦力 70,000 到達",                  target: 70000,  get: () => safeTeamPower(),                          gems: 900,  tk: 12, cr: 90,  rb: 1 },
    { id: "ex_pwr_100k",      cat: "growth", diff: 5, title: "十万戦力の神話小隊",   desc: "編成小隊の総戦力 100,000 到達（超ゲキムズ）",   target: 100000, get: () => safeTeamPower(),                          gems: 1600, tk: 18, cr: 160, rb: 2 },

    { id: "ex_pio_5",         cat: "growth", diff: 1, title: "開拓の第一歩",         desc: "開拓Lv.5に到達",                                target: 5,    get: () => Number(state?.playerRank || 1),             gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_pio_80",        cat: "growth", diff: 5, title: "大開拓時代の象徴",     desc: "開拓Lv.80に到達",                               target: 80,   get: () => Number(state?.playerRank || 1),             gems: 900,  tk: 12, cr: 95,  rb: 1 },
    { id: "ex_pio_100",       cat: "growth", diff: 5, title: "フロンティア・レジェンド",desc: "開拓Lv.100に到達（ゲキムズ）",                target: 100,  get: () => Number(state?.playerRank || 1),             gems: 1500, tk: 18, cr: 150, rb: 2 },

    // ===== 🃏 収集・ガチャ・UR・カード（15項目） =====
    { id: "ex_char_5",        cat: "collect", diff: 1, title: "仲間との出会い",      desc: "隊員を累計5名招集",                             target: 5,    get: () => (state?.ownedChars || []).length,           gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_char_12",       cat: "collect", diff: 2, title: "充実の小隊名簿",      desc: "隊員を累計12名招集",                            target: 12,   get: () => (state?.ownedChars || []).length,           gems: 150,  tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_char_30",       cat: "collect", diff: 5, title: "全小隊オールスター",  desc: "隊員を累計30名招集",                            target: 30,   get: () => (state?.ownedChars || []).length,           gems: 750,  tk: 10, cr: 75,  rb: 1 },

    { id: "ex_card_10",       cat: "collect", diff: 1, title: "初めての戦術書庫",    desc: "戦術カードを10種収集",                          target: 10,   get: () => safeOwnedCards(),                           gems: 50,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_card_50",       cat: "collect", diff: 2, title: "戦術研究家",          desc: "戦術カードを50種収集",                          target: 50,   get: () => safeOwnedCards(),                           gems: 160,  tk: 3,  cr: 10,  rb: 0 },
    { id: "ex_card_110",      cat: "collect", diff: 5, title: "大図書館の完全編纂",  desc: "戦術カードを110種収集（ゲキムズ）",             target: 110,  get: () => safeOwnedCards(),                           gems: 800,  tk: 10, cr: 80,  rb: 1 },

    { id: "ex_clv5_1",        cat: "collect", diff: 2, title: "マスター札・初完成",  desc: "Lv.5（MAX）の戦術カードを初めて作成",           target: 1,    get: () => safeMaxLvCards(),                           gems: 90,   tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_clv5_8",        cat: "collect", diff: 3, title: "精鋭戦術デッキ",      desc: "Lv.5（MAX）の戦術カードを8種所持",              target: 8,    get: () => safeMaxLvCards(),                           gems: 240,  tk: 4,  cr: 20,  rb: 0 },
    { id: "ex_clv5_60",       cat: "collect", diff: 5, title: "全札極限の魔導書庫",  desc: "Lv.5（MAX）の戦術カードを60種所持（ゲキムズ）", target: 60,   get: () => safeMaxLvCards(),                           gems: 1100, tk: 14, cr: 110, rb: 1 },

    { id: "ex_cpull_10",      cat: "collect", diff: 1, title: "戦術パック開封・初段",desc: "戦術カードパックを累計10回引く",                target: 10,   get: () => Number(state?.totalCardPulls || 0),         gems: 60,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_cpull_100",     cat: "collect", diff: 3, title: "戦術パック収集家",    desc: "戦術カードパックを累計100回引く",               target: 100,  get: () => Number(state?.totalCardPulls || 0),         gems: 240,  tk: 4,  cr: 15,  rb: 0 },
    { id: "ex_cpull_500",     cat: "collect", diff: 5, title: "アーカイブの開拓王",  desc: "戦術カードパックを累計500回引く",               target: 500,  get: () => Number(state?.totalCardPulls || 0),         gems: 700,  tk: 10, cr: 70,  rb: 1 },

    { id: "ex_pvpur_1",       cat: "collect", diff: 4, title: "🌌 奇跡の0.30%！",    desc: "戦術パック対人新UR4種のうち1種を入手",          target: 1,    get: () => countPvpNewUrOwned(),                       gems: 320,  tk: 5,  cr: 30,  rb: 0 },
    { id: "ex_pvpur_4",       cat: "collect", diff: 5, title: "🌌 対人UR四天王制覇", desc: "戦術パック対人新UR4種をすべてコンプリート",     target: 4,    get: () => countPvpNewUrOwned(),                       gems: 1500, tk: 16, cr: 150, rb: 2 },
    { id: "ex_kiwami_1",      cat: "collect", diff: 4, title: "⚒️ 究極鍛造【極】",   desc: "究極鍛造【極】カードを1種以上所持",             target: 1,    get: () => countUltimateKiwamiOwned(),                   gems: 400,  tk: 5,  cr: 40,  rb: 1 },

    // ===== 👑 エンドコンテンツ・極み（15項目） =====
    { id: "ex_t3_30",         cat: "endgame", diff: 4, title: "🩸 災厄の狩人・極",   desc: "★★★災厄を累計30回撃破",                         target: 30,   get: () => Number(state?.achStats?.tier3Clears || 0),    gems: 700,  tk: 9,  cr: 65,  rb: 1 },
    { id: "ex_t3_100",        cat: "endgame", diff: 5, title: "🩸 災厄完全殲滅者",   desc: "★★★災厄を累計100回撃破（ゲキムズ）",            target: 100,  get: () => Number(state?.achStats?.tier3Clears || 0),    gems: 1300, tk: 15, cr: 130, rb: 1 },
    { id: "ex_t4_50",         cat: "endgame", diff: 5, title: "👑 終焉を統べる者",   desc: "★★★★終焉を累計50回撃破（ゲキムズ）",            target: 50,   get: () => Number(state?.achStats?.tier4Clears || 0),    gems: 1600, tk: 18, cr: 160, rb: 2 },
    { id: "ex_t4_100",        cat: "endgame", diff: 5, title: "👑 終焉の絶対神",     desc: "★★★★終焉を累計100回撃破（超ゲキムズ）",         target: 100,  get: () => Number(state?.achStats?.tier4Clears || 0),    gems: 2400, tk: 25, cr: 250, rb: 3 },
    { id: "ex_t4_fast10",     cat: "endgame", diff: 5, title: "👑 終焉・電撃撃破",   desc: "★★★★終焉を手動・10ターン以内で撃破（ゲキムズ）",target: 1,    get: () => Number(state?.achStats?.endFastManual || 0),  gems: 1000, tk: 12, cr: 100, rb: 1 },

    { id: "ex_tw_5",          cat: "endgame", diff: 1, title: "瘴霧タワー初登頂",    desc: "無限の瘴霧タワー 5F 踏破",                      target: 5,    get: () => safeTowerBest(),                            gems: 70,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_tw_10",         cat: "endgame", diff: 2, title: "下層制覇の開拓者",    desc: "無限の瘴霧タワー 10F 踏破",                     target: 10,   get: () => safeTowerBest(),                            gems: 100,  tk: 2,  cr: 5,   rb: 0 },
    { id: "ex_tw_300",        cat: "endgame", diff: 5, title: "天穹三百層の超越神",  desc: "無限の瘴霧タワー 300F 踏破（超ゲキムズ）",      target: 300,  get: () => safeTowerBest(),                            gems: 2000, tk: 20, cr: 200, rb: 2 },

    { id: "ex_rd_50k",        cat: "endgame", diff: 1, title: "極限レイド初参戦",    desc: "極限レイド 50,000 DMG 到達",                    target: 50000,    get: () => safeRaidBest(),                         gems: 80,   tk: 1,  cr: 0,   rb: 0 },
    { id: "ex_rd_5m",         cat: "endgame", diff: 4, title: "五百万の星煌砲撃",    desc: "極限レイド 5,000,000 DMG 到達",                 target: 5000000,  get: () => safeRaidBest(),                         gems: 750,  tk: 9,  cr: 75,  rb: 1 },
    { id: "ex_rd_20m",        cat: "endgame", diff: 5, title: "二千万の創世崩壊",    desc: "極限レイド 20,000,000 DMG 到達（超ゲキムズ）",  target: 20000000, get: () => safeRaidBest(),                         gems: 2000, tk: 22, cr: 200, rb: 2 },

    { id: "ex_ach_50",        cat: "endgame", diff: 3, title: "🏅 実績コレクター50", desc: "実績を累計50個受け取る",                        target: 50,   get: () => countClaimedTotal(),                        gems: 300,  tk: 4,  cr: 25,  rb: 0 },
    { id: "ex_ach_100",       cat: "endgame", diff: 4, title: "🏅 実績ハンター100",  desc: "実績を累計100個受け取る",                       target: 100,  get: () => countClaimedTotal(),                        gems: 600,  tk: 8,  cr: 60,  rb: 1 },
    { id: "ex_ach_150",       cat: "endgame", diff: 5, title: "🏅 実績覇王150",      desc: "実績を累計150個受け取る（ゲキムズ）",           target: 150,  get: () => countClaimedTotal(),                        gems: 1200, tk: 15, cr: 120, rb: 2 },
    { id: "ex_ach_200",       cat: "endgame", diff: 5, title: "👑 ミアズマ完全制覇者",desc: "実績を累計200個受け取る（究極ゲキムズ）",      target: 200,  get: () => countClaimedTotal(),                        gems: 2500, tk: 30, cr: 250, rb: 3 }
  ];

  function inferDifficulty(a) {
    if (a.diff) return a.diff;
    if (a.rb >= 1 || a.gems >= 700) return 5;
    if (a.gems >= 360) return 4;
    if (a.gems >= 180) return 3;
    if (a.gems >= 100) return 2;
    return 1;
  }

  // =========================================================
  // 🔗 1. RH_ACHIEVEMENTS へ120項目を安全追加
  // =========================================================
  function appendAchievements() {
    if (typeof RH_ACHIEVEMENTS === "undefined" || !Array.isArray(RH_ACHIEVEMENTS)) return false;
    const existingIds = new Set(RH_ACHIEVEMENTS.map(x => x.id));
    EXTRA_ACHIEVEMENTS_120.forEach(item => {
      if (!existingIds.has(item.id)) RH_ACHIEVEMENTS.push(item);
    });
    return true;
  }

  // =========================================================
  // 📡 2. ソロ＆対人＆新機能の自動進捗トラッカー
  // =========================================================
  function installProgressHooks() {
    // A. ソロバトル勝利フック（手動・速攻・1戦多反応・強敵・終焉10T以内）
    if (window.MF_REWARD_HUB?.onBattleWin && !window.MF_REWARD_HUB.onBattleWin._ach120Hooked) {
      const origWin = window.MF_REWARD_HUB.onBattleWin;
      const wrappedWin = function(info) {
        const s = ensureExtraStats();
        if (info) {
          if (info.isManual) {
            s.manualWins += 1;
            if (Number(info.turns || 99) <= 5) s.fastWins5 += 1;
            if (Number(info.turns || 99) <= 3) s.fastWins3 += 1;
            if (Number(info.reactions || 0) >= 5) s.highReactBattles += 1;
            if (Number(info.chains3 || 0) >= 4) s.highChainBattles += 1;
            if (info.isHunt && Number(info.tierId || 0) >= 4 && Number(info.turns || 99) <= 10) {
              s.endFastManual += 1;
            }
          }
          if (info.isHunt && Number(info.tierId || 0) >= 1) {
            s.tier1Clears += 1;
          }
        }
        return origWin.apply(this, arguments);
      };
      wrappedWin._ach120Hooked = true;
      window.MF_REWARD_HUB.onBattleWin = wrappedWin;
      if (typeof rhOnBattleWin === "function") try { rhOnBattleWin = wrappedWin; } catch (_) {}
    }

    // B. オンライン対戦エンジン（先制・ジャストガード・キルストップ・防壁粉砕・対戦勝利）
    if (window.MF_PVP_CORE?.resolveTurn && !window.MF_PVP_CORE.resolveTurn._ach120Hooked) {
      const origResolve = window.MF_PVP_CORE.resolveTurn;
      const wrappedResolve = function(room) {
        const res = origResolve.apply(this, arguments);
        try {
          const s = ensureExtraStats();
          const myName = getMyNameSafe();
          const myUid = String(state?.onlineRankingUid || "");
          const logs = Array.isArray(res?.lastTurnLogs) ? res.lastTurnLogs : [];

          logs.forEach(line => {
            if (line.includes(`【先制】${myName}が先手を奪取`)) s.pvpFirstStrikes += 1;
            if (line.includes(`【ジャストガード】${myName}の完璧な受け流し`)) s.pvpJustGuards += 1;
            if (line.includes(`【キルストップ】${myName}が先手で撃破`)) s.pvpKillStops += 1;
            if (line.includes(` ${myName}『`) && line.includes("防壁粉砕")) s.pvpGuardBreaks += 1;
          });

          if (res?.phase === "finished") {
            s.pvpMatches += 1;
            if (myUid && String(res.winnerUid) === myUid) {
              s.pvpTotalWins += 1;
              if (Number(room?.turn || 1) >= 6) s.pvpSuddenWins += 1;
            }
            if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
            setTimeout(() => window.MF_REWARD_HUB?.renderEntryBanners?.(), 150);
          }
        } catch (_) {}
        return res;
      };
      wrappedResolve._ach120Hooked = true;
      window.MF_PVP_CORE.resolveTurn = wrappedResolve;
    }

    // C. 開幕マリガン回数
    if (window.MF_PVP_CORE?.executeMulligan && !window.MF_PVP_CORE.executeMulligan._ach120Hooked) {
      const origMul = window.MF_PVP_CORE.executeMulligan;
      const wrappedMul = function() {
        const r = origMul.apply(this, arguments);
        if (r?.ok) {
          ensureExtraStats().pvpMulligans += 1;
          if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
        }
        return r;
      };
      wrappedMul._ach120Hooked = true;
      window.MF_PVP_CORE.executeMulligan = wrappedMul;
    }

    // D. 対戦スタンプ送信回数
    if (typeof window.pvpPlusSendStamp === "function" && !window.pvpPlusSendStamp._ach120Hooked) {
      const origSt = window.pvpPlusSendStamp;
      const wrappedSt = function() {
        ensureExtraStats().pvpStampsSent += 1;
        if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
        return origSt.apply(this, arguments);
      };
      wrappedSt._ach120Hooked = true;
      window.pvpPlusSendStamp = wrappedSt;
    }

    // E. .json ファイルバックアップ回数
    if (window.MF_CLOUD_TRANSFER?.downloadJson && !window.MF_CLOUD_TRANSFER.downloadJson._ach120Hooked) {
      const origDl = window.MF_CLOUD_TRANSFER.downloadJson;
      const wrappedDl = function() {
        const r = origDl.apply(this, arguments);
        ensureExtraStats().jsonBackups += 1;
        if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
        setTimeout(() => window.MF_REWARD_HUB?.renderEntryBanners?.(), 120);
        return r;
      };
      wrappedDl._ach120Hooked = true;
      window.MF_CLOUD_TRANSFER.downloadJson = wrappedDl;
    }

    // F. フレンド人数（Firebaseの /friends/{myUid}.json 応答から自動記録）
    if (typeof window.fetch === "function" && !window.fetch._ach120FriendTracked) {
      const origFetch = window.fetch;
      const wrappedFetch = async function(input, init) {
        const resp = await origFetch.apply(this, arguments);
        try {
          const url = typeof input === "string" ? input : (input?.url || "");
          const myUid = String(state?.onlineRankingUid || "");
          if (myUid && resp.ok && url.includes(`/friends/${encodeURIComponent(myUid)}.json`)) {
            const cloned = resp.clone();
            cloned.json().then(d => {
              if (d && typeof d === "object") {
                const cnt = Object.keys(d).length;
                const s = ensureExtraStats();
                if (cnt > s.friendsMax) {
                  s.friendsMax = cnt;
                  if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
                  window.MF_REWARD_HUB?.renderEntryBanners?.();
                }
              }
            }).catch(() => {});
          }
        } catch (_) {}
        return resp;
      };
      wrappedFetch._ach120FriendTracked = true;
      window.fetch = wrappedFetch;
    }
  }

  // =========================================================
  // 🖥️ 3. 実績タブUIを「新カテゴリ🏟️対人・新 ＋ 難易度★1〜★5フィルタ」へ拡張
  // =========================================================
  function installEnhancedAchModalRenderer() {
    if (typeof window.rhRenderModal !== "function" || window.rhRenderModal._ach120UiHooked) return;
    const origRenderModal = window.rhRenderModal;

    const wrappedRenderModal = function() {
      // 派遣・週次タブは元の描画に完全委譲
      if (typeof rhActiveTab !== "undefined" && rhActiveTab !== "ach") {
        return origRenderModal.apply(this, arguments);
      }

      const modal = document.getElementById("modal-reward-hub");
      if (!modal) return;
      if (typeof rhEnsureState === "function") rhEnsureState();
      ensureExtraStats();

      const badges = typeof rhCountBadges === "function" ? rhCountBadges() : { ach: 0, disp: 0, weekly: 0 };
      const cats = [
        { id: "all",     label: `すべて(${RH_ACHIEVEMENTS.length})` },
        { id: "pvp",     label: "🏟️対人・新" },
        { id: "battle",  label: "⚔️戦術" },
        { id: "growth",  label: "📈育成" },
        { id: "collect", label: "🃏収集" },
        { id: "endgame", label: "👑終焉" }
      ];
      const diffs = [
        { v: 0, label: "全難度" },
        { v: 1, label: "★1入門" },
        { v: 2, label: "★2初級" },
        { v: 3, label: "★3中級" },
        { v: 4, label: "★4上級" },
        { v: 5, label: "★5鬼" }
      ];

      const safeGetVal = (a) => {
        try { return Math.max(0, Number(a.get() || 0)); } catch (_) { return 0; }
      };

      const doneTotal = RH_ACHIEVEMENTS.filter(a => state.claimedAchievements.includes(a.id)).length;
      const items = RH_ACHIEVEMENTS
        .filter(a => (rhAchFilter === "all" || a.cat === rhAchFilter) && (rhDiffFilter === 0 || inferDifficulty(a) === rhDiffFilter))
        .sort((a, b) => {
          const va = safeGetVal(a), vb = safeGetVal(b);
          const sa = state.claimedAchievements.includes(a.id) ? 2 : (va >= a.target ? 0 : 1);
          const sb = state.claimedAchievements.includes(b.id) ? 2 : (vb >= b.target ? 0 : 1);
          if (sa !== sb) return sa - sb;
          return inferDifficulty(a) - inferDifficulty(b);
        });

      const contentHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
          <div style="font-size:10.5px; font-weight:900; color:var(--muted);">
            🏆 達成済み：<strong>${doneTotal} / ${RH_ACHIEVEMENTS.length}</strong>（表示 ${items.length}件）
          </div>
          <button class="btn-xs ${badges.ach > 0 ? "btn-accent2" : ""}" ${badges.ach > 0 ? "" : "disabled"} onclick="rhClaimAllAchievements()">🎁 一括(${badges.ach})</button>
        </div>

        <div style="display:flex; gap:3px; flex-wrap:wrap; margin-bottom:5px;">
          ${cats.map(c => `<button class="btn-xs ${rhAchFilter === c.id ? "btn-primary" : ""}" style="font-size:9.5px; padding:4px 6px;" onclick="rhAchFilter='${c.id}'; playSfx?.('tap'); rhRenderModal();">${c.label}</button>`).join("")}
        </div>

        <div style="display:flex; gap:3px; flex-wrap:wrap; margin-bottom:7px;">
          ${diffs.map(d => `<button class="btn-xs ${rhDiffFilter === d.v ? "btn-accent2" : ""}" style="font-size:9px; padding:3px 6px;" onclick="rhSetDiffFilter(${d.v})">${d.label}</button>`).join("")}
        </div>

        <div class="rh-scroll-list">
          ${items.map(a => {
            const cur = Math.min(a.target, safeGetVal(a));
            const done = state.claimedAchievements.includes(a.id);
            const ready = !done && cur >= a.target;
            const pct = Math.min(100, Math.round((cur / Math.max(1, a.target)) * 100));
            const df = DIFF_META[inferDifficulty(a)] || DIFF_META[1];
            return `
              <div class="rh-item-card ${ready ? "ready" : ""} ${done ? "done" : ""}">
                <div style="flex:1; min-width:0; text-align:left;">
                  <div class="top-row" style="margin-bottom:2px; gap:4px;">
                    <strong style="font-size:11.5px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                      <span style="display:inline-block; font-size:8.5px; font-weight:900; padding:1px 5px; border-radius:999px; background:${df.bg}; color:${df.fg}; margin-right:3px; vertical-align:middle;">${df.label}</span>${rhEsc(a.title)}
                    </strong>
                    <span style="font-size:10px; font-weight:900; flex-shrink:0;">${cur.toLocaleString()} / ${a.target.toLocaleString()}</span>
                  </div>
                  <div style="font-size:10px; color:var(--muted);">${rhEsc(a.desc)}</div>
                  <div class="gauge-bar" style="height:5px; margin:4px 0;"><div style="background:${ready ? "#f3cf00" : "#18b88a"}; width:${pct}%;"></div></div>
                  <div style="font-size:10px; font-weight:900; color:var(--accent);">
                    💎+${a.gems.toLocaleString()} ｜ 🎟️+${a.tk}${a.cr ? ` ｜ 💠クレスト+${a.cr}` : ""}${a.rb ? ` ｜ 🌈虹コア+${a.rb}` : ""}
                  </div>
                </div>
                <button class="btn-xs ${ready ? "btn-accent2" : ""}" style="flex-shrink:0; padding:7px 8px;" ${ready ? "" : "disabled"} onclick="rhClaimAchievement('${a.id}')">
                  ${done ? "✓済" : (ready ? "🎁受取" : "進行中")}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      `;

      modal.innerHTML = `
        <div class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; display:flex; flex-direction:column;">
          <div class="top-row" style="margin-bottom:7px;">
            <strong style="font-size:14.5px;">🏅 戦術報酬ハブ</strong>
            <button class="btn-xs" onclick="rhCloseHubModal()">閉じる ✕</button>
          </div>
          <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-bottom:8px;">
            <button class="btn-xs btn-primary" style="padding:7px 2px; font-size:10px;" onclick="rhActiveTab='ach'; playSfx?.('tap'); rhRenderModal();">
              🏆 実績${badges.ach ? ` (${badges.ach})` : ""}
            </button>
            <button class="btn-xs" style="padding:7px 2px; font-size:10px;" onclick="rhActiveTab='dispatch'; rhDispatchDraft.slotIdx=-1; playSfx?.('tap'); rhRenderModal();">
              🚁 派遣${badges.disp ? ` (${badges.disp})` : ""}
            </button>
            <button class="btn-xs" style="padding:7px 2px; font-size:10px;" onclick="rhActiveTab='weekly'; playSfx?.('tap'); rhRenderModal();">
              🎯 週次${badges.weekly ? ` (${badges.weekly})` : ""}
            </button>
          </div>
          <div style="flex:1; min-height:0; overflow-y:auto;">${contentHtml}</div>
        </div>
      `;
    };

    wrappedRenderModal._ach120UiHooked = true;
    window.rhRenderModal = wrappedRenderModal;
    try { rhRenderModal = wrappedRenderModal; } catch (_) {}
  }

  window.rhSetDiffFilter = (v) => {
    rhDiffFilter = Number(v || 0);
    playSfx?.("tap");
    window.rhRenderModal?.();
  };

  function boot() {
    appendAchievements();
    installProgressHooks();
    installEnhancedAchModalRenderer();
    setTimeout(() => {
      appendAchievements();
      installProgressHooks();
      installEnhancedAchModalRenderer();
      window.MF_REWARD_HUB?.renderEntryBanners?.();
    }, 500);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
