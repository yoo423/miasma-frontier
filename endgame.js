let currentEndgameTab = "tower"; // "tower" | "raid"

// =========================================================
// 🗼 無限の瘴霧タワー（1F〜100F：第1〜6章領域 ／ 101F〜∞：無限深淵領域）
// =========================================================
const TOWER_SECTIONS = [
  {
    chapter: 1, label: "第1章領域・ヴェルデ平原", start: 1, end: 15,
    pool: ["wolf_pack", "spore_slime", "forest_boar", "crystal_beetle"],
    milestones: { 5: "crystal_beetle", 10: "forest_boar", 15: "moss_behemoth" }
  },
  {
    chapter: 2, label: "第2章領域・サンダー荒野", start: 16, end: 30,
    pool: ["spark_raptor", "volt_scarab", "crystal_beetle", "moss_behemoth"],
    milestones: { 20: "volt_scarab", 25: "moss_behemoth", 30: "thunder_wyvern" }
  },
  {
    chapter: 3, label: "第3章領域・フロスト・ピーク", start: 31, end: 45,
    pool: ["blizzard_hound", "frost_spider", "thunder_wyvern", "radiant_behemoth"],
    milestones: { 35: "frost_spider", 40: "radiant_behemoth", 45: "glacial_mammoth" }
  },
  {
    chapter: 4, label: "第4章領域・イグニス・カルデラ", start: 46, end: 60,
    pool: ["lava_golem", "frost_spider", "glacial_mammoth", "radiant_wyvern"],
    milestones: { 50: "radiant_wyvern", 55: "glacial_mammoth", 60: "magma_salamander" }
  },
  {
    chapter: 5, label: "第5章領域・アクア・メトロポリス", start: 61, end: 75,
    pool: ["abyss_tentacle", "neon_angler", "magma_salamander", "radiant_mammoth"],
    milestones: { 65: "abyss_tentacle", 70: "radiant_mammoth", 75: "abyss_kraken" }
  },
  {
    chapter: 6, label: "第6章領域・天蓋の塔アーク・スパイア", start: 76, end: 100,
    pool: ["radiant_behemoth", "radiant_wyvern", "radiant_mammoth", "radiant_salamander", "radiant_kraken"],
    milestones: {
      80: "radiant_mammoth",
      85: "radiant_salamander",
      90: "radiant_kraken",
      95: "spire_seraph",
      100: "radiant_zero"
    }
  }
];

// 101F以降の無限深淵ローテーション（全12大ボス＆融光種が強化され続けて登場）
const TOWER_ENDLESS_CYCLE = [
  "moss_behemoth", "thunder_wyvern", "glacial_mammoth", "magma_salamander", "radiant_behemoth",
  "abyss_kraken", "radiant_wyvern", "radiant_mammoth", "radiant_salamander", "spire_seraph",
  "radiant_behemoth", "radiant_wyvern", "radiant_mammoth", "radiant_salamander", "radiant_kraken",
  "abyss_kraken", "radiant_mammoth", "radiant_salamander", "spire_seraph", "radiant_zero"
];

// 極限レイド：全7大ボスが日替わり登場
const RAID_BOSSES = [
  { id: "radiant_behemoth",   title: "【極限レイド】煌角のベヒーモス・EX",         weakness: "炎・氷の融解コンボで巨角を砕け！" },
  { id: "radiant_wyvern",     title: "【極限レイド】天雷のオーバーワイバーン・EX",   weakness: "凍結と防御DOWNを重ねて極大チェインを狙え！" },
  { id: "radiant_mammoth",    title: "【極限レイド】絶対零度の帝王マンモス・EX",     weakness: "炎と雷の過負荷で氷装甲を粉砕せよ！" },
  { id: "radiant_salamander", title: "【極限レイド】紅蓮業火の炎帝竜・EX",           weakness: "水・氷の蒸発＆冷却ブレイクで業火を鎮めろ！" },
  { id: "radiant_kraken",     title: "【極限レイド】深淵ネオン・リヴァイアサン・EX", weakness: "雷の感電と崩し札で発光コアを一気に貫け！" },
  { id: "spire_seraph",       title: "【極限レイド】天蓋の守護天使セラフ・EX",       weakness: "聖光翼と審判コアを砕き、属性チェインを叩き込め！" },
  { id: "radiant_zero",       title: "【極限レイド】原初の災厄・ゼロ・EX",           weakness: "全6元素の総力戦で5ターンの限界火力へ挑め！" }
];

// =========================================================
// 🌌 極限レイド評価ランク（通常5段階 C〜SS ＋ 隠しランク12段階！）
//   ※降順（高ランクが先頭）で定義
// =========================================================
const RAID_TIERS = [
  // --- 隠しランク12種（到達するまでシークレット！） ---
  { rank: "ZERO-BREAKER", label: "創世の奇跡", min: 11000000, gems: 1500, tickets: 15, credits: 180000, crests: 120, secret: true, color: "#ff4dff", discoverGems: 2000, discoverCrests: 150, title: "🌌 創世の奇跡・ZERO-BREAKER" },
  { rank: "ORIGIN",       label: "原初凌駕",   min: 8500000,  gems: 1200, tickets: 12, credits: 145000, crests: 90,  secret: true, color: "#ff5e7e", discoverGems: 1400, discoverCrests: 100, title: "🌠 原初を凌駕せし者" },
  { rank: "∞",            label: "無限超越",   min: 6500000,  gems: 1000, tickets: 10, credits: 120000, crests: 70,  secret: true, color: "#00f5ff", discoverGems: 1000, discoverCrests: 80,  title: "♾️ 無限火力の超越者" },
  { rank: "MYTH",         label: "神話刻銘",   min: 5000000,  gems: 850,  tickets: 9,  credits: 100000, crests: 55,  secret: true, color: "#ffd700", discoverGems: 800,  discoverCrests: 60,  title: "👑 戦場に刻まれし神話" },
  { rank: "APEX",         label: "頂点君臨",   min: 4000000,  gems: 750,  tickets: 8,  credits: 85000,  crests: 45,  secret: true, color: "#ff9f1c", discoverGems: 650,  discoverCrests: 50,  title: "⚜️ 極限レイド頂点君臨" },
  { rank: "Ω+",           label: "神域踏破",   min: 3200000,  gems: 660,  tickets: 7,  credits: 72000,  crests: 36,  secret: true, color: "#c77dff", discoverGems: 550,  discoverCrests: 40,  title: "✨ 神域踏破の極光" },
  { rank: "Ω",            label: "終焉の覇者", min: 2500000,  gems: 580,  tickets: 7,  credits: 62000,  crests: 30,  secret: true, color: "#a855f7", discoverGems: 480,  discoverCrests: 35,  title: "🔥 終焉の覇者・Ω" },
  { rank: "ZZ",           label: "深淵穿孔",   min: 1900000,  gems: 510,  tickets: 6,  credits: 54000,  crests: 24,  secret: true, color: "#38bdf8", discoverGems: 420,  discoverCrests: 28,  title: "⚡ 深淵穿孔・ZZ" },
  { rank: "Z",            label: "零域到達",   min: 1400000,  gems: 450,  tickets: 6,  credits: 46000,  crests: 18,  secret: true, color: "#2dd4bf", discoverGems: 360,  discoverCrests: 22,  title: "💎 零域到達者・Z" },
  { rank: "EX+",          label: "百万の閃光", min: 1000000,  gems: 400,  tickets: 5,  credits: 40000,  crests: 14,  secret: true, color: "#fb7185", discoverGems: 320,  discoverCrests: 18,  title: "💥 百万ダメージの閃光" },
  { rank: "EX",           label: "星晶覚醒",   min: 650000,   gems: 360,  tickets: 5,  credits: 34000,  crests: 10,  secret: true, color: "#facc15", discoverGems: 260,  discoverCrests: 12,  title: "🌟 星晶覚醒・EX" },
  { rank: "SSS",          label: "極限突破",   min: 400000,   gems: 320,  tickets: 4,  credits: 29000,  crests: 6,   secret: true, color: "#fde047", discoverGems: 200,  discoverCrests: 8,   title: "⚔️ 極限突破・SSS" },

  // --- 通常公開ランク5種 ---
  { rank: "SS", label: "", min: 220000, gems: 260, tickets: 4, credits: 24000, crests: 0, secret: false, color: "#ffd000" },
  { rank: "S",  label: "", min: 100000, gems: 190, tickets: 3, credits: 16000, crests: 0, secret: false, color: "#ffd000" },
  { rank: "A",  label: "", min: 45000,  gems: 130, tickets: 2, credits: 10000, crests: 0, secret: false, color: "#6fffe9" },
  { rank: "B",  label: "", min: 15000,  gems: 80,  tickets: 1, credits: 6000,  crests: 0, secret: false, color: "#a5b4fc" },
  { rank: "C",  label: "", min: 0,      gems: 40,  tickets: 1, credits: 3000,  crests: 0, secret: false, color: "#cbd5e1" }
];

function ensureEndgameState() {
  const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
  state.endgame = state.endgame || {
    towerClearedFloor: 0,
    towerDailyClaimDate: "",
    raidDateKey: today,
    raidTodayAttempts: 0,
    raidBestScore: 0,
    raidTodayBest: 0,
    discoveredRaidRanks: []
  };
  if (!Array.isArray(state.endgame.discoveredRaidRanks)) {
    state.endgame.discoveredRaidRanks = [];
  }
  if (state.endgame.raidDateKey !== today) {
    state.endgame.raidDateKey = today;
    state.endgame.raidTodayAttempts = 0;
    state.endgame.raidTodayBest = 0;
  }
  return state.endgame;
}

function getTodayRaidBoss() {
  const d = new Date();
  const idx = (d.getFullYear() + d.getMonth() + d.getDate()) % RAID_BOSSES.length;
  return RAID_BOSSES[idx];
}

function getTowerSection(floor) {
  const f = Math.max(1, floor);
  const fixed = TOWER_SECTIONS.find(s => f >= s.start && f <= s.end);
  if (fixed) return fixed;
  const depth = Math.floor((f - 101) / 10) + 1;
  return {
    chapter: 6 + depth,
    label: `♾️ 無限深淵領域・Depth ${depth}（${101 + (depth - 1) * 10}F〜）`,
    start: 101 + (depth - 1) * 10,
    end: 100 + depth * 10,
    isEndless: true
  };
}

// 1F〜∞まで際限なく強くなり続ける階層スペック算出
function getTowerFloorSpec(floor) {
  const f = Math.max(1, Math.floor(floor));
  const sec = getTowerSection(f);
  const isEndless = f > 100;
  const isMajorBoss = f % 10 === 0;
  const isBoss = isMajorBoss || f % 5 === 0 || !!(sec.milestones && sec.milestones[f]);
  const isMegaMilestone = f >= 100 && f % 50 === 0;

  let enemyId;
  if (!isEndless) {
    enemyId = sec.milestones?.[f];
    if (!enemyId) {
      const offset = Math.max(0, f - sec.start);
      enemyId = sec.pool[offset % sec.pool.length];
    }
  } else {
    enemyId = TOWER_ENDLESS_CYCLE[(f - 101) % TOWER_ENDLESS_CYCLE.length];
  }

  const enemies = window.MF_DATA?.ENEMIES || [];
  const baseEn = enemies.find(e => e.id === enemyId) || enemies[enemies.length - 1] || enemies[0];

  let overrideLv, scale, atkMult, recPower;
  if (!isEndless) {
    // 1F〜100F：序盤から終盤（完凸恒常SSR〜限定SSR中凸級）へ滑らかに上昇
    const prog = f / 100;
    overrideLv = Math.min(100, Math.max(3, Math.round(f * 0.98 + 2)));
    scale = Number((0.72 + prog * 1.65 + (isMajorBoss ? 0.28 : (isBoss ? 0.14 : 0))).toFixed(2));
    atkMult = Number((0.68 + prog * 0.62 + (isMajorBoss ? 0.10 : (isBoss ? 0.05 : 0))).toFixed(2));
    recPower = Math.round(500 + f * 180 + Math.pow(f, 1.92) * 3.8 + (isMajorBoss ? 2400 : (isBoss ? 900 : 0)));
  } else {
    // 101F〜∞：完凸限定SSRフル編成（戦力55,000）を基準に際限なく強化され続ける！
    const over = f - 100;
    overrideLv = 100;
    scale = Number((2.65 * Math.pow(1.065, over) * (isMajorBoss ? 1.18 : (isBoss ? 1.08 : 1.0))).toFixed(2));
    atkMult = Number((1.36 * Math.pow(1.036, over) * (isMajorBoss ? 1.06 : 1.0)).toFixed(2));
    recPower = Math.round(48000 * Math.pow(1.032, over) + (isMajorBoss ? 4000 : 0));
  }

  let reward;
  if (isMegaMilestone) {
    reward = {
      gems: 1200 + Math.min(1800, Math.floor(f / 50) * 200),
      tickets: 10,
      cores: 30,
      rainbowCores: 1,
      crests: 40 + Math.floor(f / 50) * 15,
      title: `♾️ 無限タワー${f}F踏破者`
    };
  } else if (isMajorBoss) {
    reward = {
      gems: 280 + Math.min(420, Math.floor(f * 2.5)),
      tickets: 4,
      cores: 8 + Math.min(20, Math.floor(f / 15)),
      crests: f >= 100 ? 15 + Math.floor((f - 100) / 20) * 5 : 0
    };
  } else if (isBoss) {
    reward = {
      gems: 180 + Math.min(260, Math.floor(f * 1.8)),
      tickets: 2 + (f >= 75 ? 1 : 0),
      cores: 5 + Math.min(15, Math.floor(f / 20))
    };
  } else {
    reward = {
      gems: 60 + Math.min(140, Math.floor(f * 0.9)),
      tickets: 1,
      books: 14 + Math.min(90, Math.floor(f * 0.7))
    };
  }

  return {
    floor: f,
    section: sec,
    isEndless,
    isBoss,
    isMajorBoss,
    isMegaMilestone,
    enemyId,
    baseEn,
    overrideLv,
    scale,
    atkMult,
    recPower,
    reward
  };
}

function setEndgameTab(tab) {
  currentEndgameTab = tab;
  playSfx("tap");
  renderEndgameView();
}

function renderEndgameView() {
  renderTopBar();
  const eg = ensureEndgameState();
  document.getElementById("eg-tab-tower").className = `select-chip ${currentEndgameTab === "tower" ? "selected" : ""}`;
  document.getElementById("eg-tab-raid").className = `select-chip ${currentEndgameTab === "raid" ? "selected" : ""}`;

  document.getElementById("eg-tower-panel").style.display = currentEndgameTab === "tower" ? "block" : "none";
  document.getElementById("eg-raid-panel").style.display = currentEndgameTab === "raid" ? "block" : "none";

  if (currentEndgameTab === "tower") renderTowerPanel(eg);
  else renderRaidPanel(eg);
}

function calcTowerDailyRewards(cleared) {
  const baseGems = 20 + Math.min(100, cleared) * 3.2 + Math.max(0, cleared - 100) * 1.5;
  const gems = Math.min(600, Math.round(baseGems));
  const books = Math.min(180, 5 + Math.floor(cleared * 1.1));
  const credits = 2000 + Math.min(100, cleared) * 800 + Math.max(0, cleared - 100) * 1200;
  const crests = cleared >= 100 ? Math.min(40, 5 + Math.floor((cleared - 100) / 10) * 2) : 0;
  return { gems, books, credits, crests };
}

function renderTowerPanel(eg) {
  const cleared = eg.towerClearedFloor || 0;
  const nextFloor = cleared + 1;
  const spec = getTowerFloorSpec(nextFloor);
  const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
  const claimedDaily = eg.towerDailyClaimDate === today;
  const teamPower = (state.party || []).reduce((s, id) => s + calcCharPower(id), 0);
  const daily = calcTowerDailyRewards(cleared);

  const previewFloors = [nextFloor, nextFloor + 1, nextFloor + 2, nextFloor + 3, nextFloor + 4];
  const thumb = window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(spec.baseEn, "thumb") : "";

  document.getElementById("eg-tower-body").innerHTML = `
    <div class="card" style="background:linear-gradient(135deg, rgba(139,70,232,0.18), rgba(24,184,138,0.16)); margin-bottom:9px;">
      <div class="top-row">
        <strong style="font-size:14px;">🗼 現在の踏破記録：${cleared}F / ∞</strong>
        <span class="rank-pill" style="${spec.isEndless ? "background:#b565ff; color:#fff;" : ""}">
          次：${nextFloor}F${spec.isMegaMilestone ? " MEGA" : (spec.isMajorBoss ? " 大BOSS" : (spec.isBoss ? " BOSS" : ""))}
        </span>
      </div>
      <div style="font-size:11px; color:var(--muted); margin:5px 0 8px; line-height:1.45;">
        上限なし！登るほど敵が際限なく強くなり、毎日掃討ボーナスも永続アップ！<br>
        100F以降は『♾️ 無限深淵領域』へ突入し、50Fごとに🌈虹コア＋限定称号を獲得できます。
      </div>
      <button class="btn-primary" style="width:100%;" ${cleared === 0 || claimedDaily ? "disabled" : ""} onclick="claimTowerDailySweep()">
        ${cleared === 0
          ? "🔒 まずは1Fを踏破しよう"
          : (claimedDaily
              ? "✅ 本日のタワー掃討ボーナス受取済"
              : `🎁 毎日掃討ボーナス（💎+${daily.gems} / 📘+${daily.books} / 🪙${daily.credits.toLocaleString()}${daily.crests ? ` / 💠+${daily.crests}` : ""}）`)}
      </button>
    </div>

    <div class="card" style="border-color:${spec.isMegaMilestone ? "#ffd000" : (spec.isEndless ? "#b565ff" : (spec.isBoss ? "#ff4d79" : "var(--border)"))}; margin-bottom:9px;">
      <div class="top-row" style="margin-bottom:4px;">
        <strong style="font-size:13.5px;">
          ${spec.isMegaMilestone ? `🌌 節目決戦：${nextFloor}F` : (spec.isMajorBoss ? `👑 階層大ボス：${nextFloor}F` : (spec.isBoss ? `🔥 階層ボス：${nextFloor}F` : `⚔️ 次の挑戦階層：${nextFloor}F`))}
        </strong>
        <span class="tag">推奨戦力 ${spec.recPower.toLocaleString()}（${teamPower < spec.recPower ? "⚠️強敵" : "✅圏内"}）</span>
      </div>
      <div style="font-size:10.5px; color:${spec.isEndless ? "#c77dff" : "var(--accent)"}; font-weight:800; margin-bottom:6px;">
        📍 ${escapeHtml(spec.section.label)}（敵強度 ×${spec.scale}）
      </div>
      <div style="display:flex; gap:10px; align-items:center; margin-bottom:8px;">
        ${thumb}
        <div style="flex:1;">
          <strong style="font-size:13px;">${escapeHtml(spec.baseEn.name)}</strong>
          <div style="font-size:10.5px; color:var(--muted); margin-top:2px;">
            初回踏破：💎+${spec.reward.gems} / 🎟️券+${spec.reward.tickets}${spec.reward.cores ? ` / 💠コア+${spec.reward.cores}` : ` / 📘記録+${spec.reward.books}`}${spec.reward.crests ? ` / 💠クレスト+${spec.reward.crests}` : ""}${spec.reward.rainbowCores ? ` / 🌈虹コア+${spec.reward.rainbowCores}` : ""}
          </div>
        </div>
      </div>
      <button class="btn-accent2" style="width:100%; padding:11px; font-size:14px;" onclick="startTowerBattle(${nextFloor})">
        🗼 ${nextFloor}F へ挑戦する（EN消費なし）
      </button>
    </div>

    <div class="card" style="padding:9px;">
      <strong style="font-size:12px; display:block; margin-bottom:6px;">📋 これからの階層スケジュール（無限拡張）</strong>
      ${previewFloors.map(f => {
        const sp = getTowerFloorSpec(f);
        return `
          <div class="top-row" style="padding:5px 7px; border-radius:8px; background:var(--surface-sub); margin-bottom:4px; font-size:11px;">
            <span><strong>${f}F</strong> ${sp.isMegaMilestone ? "🌌" : (sp.isMajorBoss ? "👑" : (sp.isBoss ? "🔥" : "⚔️"))} ${escapeHtml(sp.baseEn.name)}</span>
            <span style="color:var(--accent); font-weight:900;">💎+${sp.reward.gems} / 🎟️+${sp.reward.tickets}${sp.reward.rainbowCores ? " / 🌈+1" : (sp.reward.crests ? ` / 💠+${sp.reward.crests}` : "")}</span>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function claimTowerDailySweep() {
  const eg = ensureEndgameState();
  const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
  const cleared = eg.towerClearedFloor || 0;
  if (cleared <= 0 || eg.towerDailyClaimDate === today) return;

  const daily = calcTowerDailyRewards(cleared);
  eg.towerDailyClaimDate = today;
  state.gems += daily.gems;
  state.expBooks = (state.expBooks || 0) + daily.books;
  state.credits += daily.credits;
  if (daily.crests > 0) state.arcCrests = (state.arcCrests || 0) + daily.crests;
  saveGame(); playSfx("gift");
  renderEndgameView();
  showToast(`🗼 タワー${cleared}F掃討完了！💎+${daily.gems} / 📘+${daily.books} / 🪙+${daily.credits.toLocaleString()}${daily.crests ? ` / 💠+${daily.crests}` : ""}`);
}

function startTowerBattle(floor) {
  const spec = getTowerFloorSpec(floor);
  const run = () => {
    switchView("battle");
    startBattle(spec.enemyId, {
      returnView: "endgame",
      overrideLv: spec.overrideLv,
      hpMult: spec.scale,
      atkMult: spec.atkMult,
      huntTier: spec.isEndless ? 4 : (spec.floor >= 76 ? 3 : 0),
      questTitle: `無限タワー【${spec.floor}F${spec.isEndless ? "・深淵" : ""}】`,
      onWin: () => {
        const eg = ensureEndgameState();
        if (spec.floor > (eg.towerClearedFloor || 0)) {
          eg.towerClearedFloor = spec.floor;
          state.gems += spec.reward.gems;
          state.cardTickets = (state.cardTickets || 0) + spec.reward.tickets;
          if (spec.reward.cores) state.cores = (state.cores || 0) + spec.reward.cores;
          if (spec.reward.books) state.expBooks = (state.expBooks || 0) + spec.reward.books;
          if (spec.reward.crests) state.arcCrests = Number(state.arcCrests || 0) + spec.reward.crests;
          if (spec.reward.rainbowCores) state.rainbowCores = Number(state.rainbowCores || 0) + spec.reward.rainbowCores;
          if (spec.reward.title) {
            const tKey = Array.isArray(state.unlockedTitles) ? "unlockedTitles" : (Array.isArray(state.titles) ? "titles" : "unlockedTitles");
            if (!Array.isArray(state[tKey])) state[tKey] = ["第7小隊・新任隊長"];
            if (!state[tKey].includes(spec.reward.title)) state[tKey].push(spec.reward.title);
          }
          saveGame();
          showToast(
            spec.isMegaMilestone
              ? `🌌 無限タワー ${spec.floor}F 節目制覇！！ 💎+${spec.reward.gems} / 🌈虹コア+1 / 💠クレスト+${spec.reward.crests} / 🏅称号獲得！`
              : `🗼 無限タワー ${spec.floor}F 初回踏破！💎+${spec.reward.gems} / 🎟️券+${spec.reward.tickets}！`
          );
        }
      }
    });
  };
  if (typeof showLoadingScreen === "function") showLoadingScreen(`無限の瘴霧タワー ${spec.floor}F へ降下中……`, run, 620);
  else run();
}

// ---------- ☄️ 融光レイド・スコアアタック（通常5ランク＋隠し12ランク） ----------
function getRaidTierByScore(score) {
  return RAID_TIERS.find(t => score >= t.min) || RAID_TIERS[RAID_TIERS.length - 1];
}

function renderRaidPanel(eg) {
  const bossMeta = getTodayRaidBoss();
  const baseEn = (window.MF_DATA.ENEMIES || []).find(e => e.id === bossMeta.id) || window.MF_DATA.ENEMIES[5];
  const remain = Math.max(0, 3 - (eg.raidTodayAttempts || 0));
  const thumb = window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(baseEn, "thumb") : "";

  const bestTier = getRaidTierByScore(eg.raidBestScore || 0);
  const allSecrets = RAID_TIERS.filter(t => t.secret);
  const discoveredSet = new Set(eg.discoveredRaidRanks || []);
  // 過去ハイスコアがすでに隠しランクに届いていた場合も自動同期
  allSecrets.forEach(s => { if ((eg.raidBestScore || 0) >= s.min) discoveredSet.add(s.rank); });

  const discoveredSecrets = allSecrets.filter(s => discoveredSet.has(s.rank));
  const lockedSecretCount = allSecrets.length - discoveredSecrets.length;
  const publicTiers = RAID_TIERS.filter(t => !t.secret);

  document.getElementById("eg-raid-body").innerHTML = `
    <div class="card" style="border-color:#ffd000; background:linear-gradient(135deg, rgba(255,208,0,0.16), rgba(157,78,221,0.18)); margin-bottom:9px;">
      <div class="top-row" style="margin-bottom:6px;">
        <strong style="font-size:13.5px;">☄️ 本日の極限レイドボス</strong>
        <span class="rank-pill">本日残り ${remain} / 3回</span>
      </div>
      <div style="display:flex; gap:10px; align-items:center; margin-bottom:8px;">
        ${thumb}
        <div style="flex:1;">
          <strong style="font-size:13px;">${escapeHtml(bossMeta.title)}</strong>
          <div style="font-size:10.5px; color:var(--muted); margin-top:2px;">💡 ${escapeHtml(bossMeta.weakness)}</div>
        </div>
      </div>
      <div class="stat-grid" style="grid-template-columns:repeat(3,1fr); margin-bottom:9px;">
        <div class="stat-cell"><span>歴代ハイスコア</span><strong>${(eg.raidBestScore || 0).toLocaleString()}</strong></div>
        <div class="stat-cell"><span>最高評価ランク</span><strong style="color:${bestTier.color || "#ffd000"};">${escapeHtml(bestTier.rank)}</strong></div>
        <div class="stat-cell"><span>隠しランク発見</span><strong style="color:#c77dff;">${discoveredSecrets.length} / ${allSecrets.length}</strong></div>
      </div>
      <button class="btn-accent2" style="width:100%; padding:12px; font-size:14px;" ${remain <= 0 ? "disabled" : ""} onclick="startRaidBattle()">
        ${remain <= 0 ? "✅ 本日のレイド挑戦回数を消化済" : "☄️ 5ターン・レイド出撃！（EN消費なし）"}
      </button>
    </div>

    <div class="card" style="padding:9px; margin-bottom:9px; border-color:rgba(199,125,255,0.5);">
      <div class="top-row" style="margin-bottom:6px;">
        <strong style="font-size:12px; color:#c77dff;">🌌 未知の隠しランク（発見済 ${discoveredSecrets.length} / ${allSecrets.length}種）</strong>
        <span class="tag" style="background:rgba(199,125,255,0.2); color:#e9d5ff;">初発見で💎＋💠＋🏅</span>
      </div>
      ${discoveredSecrets.length > 0 ? discoveredSecrets.map(s => `
        <div class="top-row" style="padding:5px 7px; border-radius:8px; background:rgba(199,125,255,0.12); border:1px solid ${s.color}66; margin-bottom:4px; font-size:11px;">
          <span><strong style="color:${s.color};">Rank ${escapeHtml(s.rank)}</strong>『${escapeHtml(s.label)}』（${s.min.toLocaleString()}〜）</span>
          <span style="font-weight:900;">💎+${s.gems} / 🎟️+${s.tickets} / 💠+${s.crests}</span>
        </div>
      `).join("") : `
        <div style="font-size:11px; color:var(--muted); padding:6px 4px;">
          Rank SS（220,000 DMG）を超えた先に、計${allSecrets.length}段階の隠しランクが存在します……！限界火力を引き出して解き明かそう！
        </div>
      `}
      ${lockedSecretCount > 0 ? `
        <div class="top-row" style="padding:6px 8px; border-radius:8px; background:var(--surface-sub); border:1px dashed var(--border); font-size:11px; opacity:0.85;">
          <span>🔒 <strong>Rank ???</strong>（さらに上位の未知ランクが残り <strong>${lockedSecretCount}段階</strong> 存在）</span>
          <span style="color:#c77dff; font-weight:900;">到達で解放</span>
        </div>
      ` : `
        <div style="font-size:11px; color:#ffd000; font-weight:900; text-align:center; padding:4px;">
          👑 すべての隠しランク（全${allSecrets.length}種）を完全踏破しました！
        </div>
      `}
    </div>

    <div class="card" style="padding:9px;">
      <strong style="font-size:12px; display:block; margin-bottom:6px;">🏆 5ターン総ダメージ・基本評価ランク報酬</strong>
      ${publicTiers.map(t => `
        <div class="top-row" style="padding:5px 7px; border-radius:8px; background:var(--surface-sub); margin-bottom:4px; font-size:11px;">
          <span><strong style="color:${t.color};">Rank ${t.rank}</strong>（${t.min.toLocaleString()} DMG〜）</span>
          <span style="font-weight:900;">💎+${t.gems} / 🎟️+${t.tickets} / 🪙${t.credits.toLocaleString()}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function startRaidBattle() {
  const eg = ensureEndgameState();
  if (eg.raidTodayAttempts >= 3) { showToast("本日のレイド挑戦上限（3回）に達しています"); return; }
  const bossMeta = getTodayRaidBoss();

  const run = () => {
    switchView("battle");
    startBattle(bossMeta.id, {
      returnView: "endgame",
      isRaid: true,
      raidMaxTurns: 5,
      overrideLv: 85,
      questTitle: "極限レイド【5T計測】",
      onRaidFinish: (totalDmg) => {
        const cur = ensureEndgameState();
        cur.raidTodayAttempts = (cur.raidTodayAttempts || 0) + 1;
        const isNewBest = totalDmg > (cur.raidBestScore || 0);
        if (isNewBest) cur.raidBestScore = totalDmg;
        if (totalDmg > (cur.raidTodayBest || 0)) cur.raidTodayBest = totalDmg;

        const tier = getRaidTierByScore(totalDmg);
        const bestBonus = isNewBest && totalDmg > 0 ? 150 : 0;
        state.gems += tier.gems + bestBonus;
        state.cardTickets = (state.cardTickets || 0) + tier.tickets;
        state.credits += tier.credits;
        if (tier.crests) state.arcCrests = (state.arcCrests || 0) + tier.crests;

        // 今回新たに到達した隠しランクをすべて解放＆初発見ボーナス付与
        const newlyDiscovered = [];
        const secretAsc = RAID_TIERS.filter(t => t.secret).slice().reverse();
        secretAsc.forEach(s => {
          if (totalDmg >= s.min && !cur.discoveredRaidRanks.includes(s.rank)) {
            cur.discoveredRaidRanks.push(s.rank);
            state.gems += s.discoverGems || 0;
            state.arcCrests = (state.arcCrests || 0) + (s.discoverCrests || 0);
            if (s.title) {
              const tKey = Array.isArray(state.unlockedTitles) ? "unlockedTitles" : (Array.isArray(state.titles) ? "titles" : "unlockedTitles");
              if (!Array.isArray(state[tKey])) state[tKey] = ["第7小隊・新任隊長"];
              if (!state[tKey].includes(s.title)) state[tKey].push(s.title);
            }
            newlyDiscovered.push(s);
          }
        });

        if (typeof addMissionProgress === "function") addMissionProgress("battle", 1);
        saveGame();
        renderTopBar();
        return { tier, isNewBest, bestBonus, newlyDiscovered };
      }
    });
  };
  if (typeof showLoadingScreen === "function") showLoadingScreen("極限レイド戦域へ転送中……", run, 650);
  else run();
}
