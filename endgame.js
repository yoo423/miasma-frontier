let currentEndgameTab = "tower"; // "tower" | "raid"

// =========================================================
// 🗼 無限の瘴霧タワー階層テーブル（現上限：100F）
//   ※第7章以降が追加されたら、この配列の末尾に { start: 101, end: 120, ... } を足すだけで自動拡張されます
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

function getTowerMaxFloor() {
  return TOWER_SECTIONS.reduce((mx, s) => Math.max(mx, s.end), 100);
}

// 極限レイド：第1〜6章の融光種＆守護天使セラフ＆ゼロ全7体が日替わり登場
const RAID_BOSSES = [
  { id: "radiant_behemoth",   title: "【極限レイド】煌角のベヒーモス・EX",         weakness: "炎・氷の融解コンボで巨角を砕け！" },
  { id: "radiant_wyvern",     title: "【極限レイド】天雷のオーバーワイバーン・EX",   weakness: "凍結と防御DOWNを重ねて極大チェインを狙え！" },
  { id: "radiant_mammoth",    title: "【極限レイド】絶対零度の帝王マンモス・EX",     weakness: "炎と雷の過負荷で氷装甲を粉砕せよ！" },
  { id: "radiant_salamander", title: "【極限レイド】紅蓮業火の炎帝竜・EX",           weakness: "水・氷の蒸発＆冷却ブレイクで業火を鎮めろ！" },
  { id: "radiant_kraken",     title: "【極限レイド】深淵ネオン・リヴァイアサン・EX", weakness: "雷の感電と崩し札で発光コアを一気に貫け！" },
  { id: "spire_seraph",       title: "【極限レイド】天蓋の守護天使セラフ・EX",       weakness: "聖光翼と審判コアを砕き、属性チェインを叩き込め！" },
  { id: "radiant_zero",       title: "【極限レイド】原初の災厄・ゼロ・EX",           weakness: "全6元素の総力戦で5ターンの限界火力へ挑め！" }
];

const RAID_TIERS = [
  { rank: "SS", min: 45000, gems: 300, tickets: 4, credits: 25000 },
  { rank: "S",  min: 25000, gems: 200, tickets: 3, credits: 16000 },
  { rank: "A",  min: 12000, gems: 120, tickets: 2, credits: 10000 },
  { rank: "B",  min: 5000,  gems: 80,  tickets: 1, credits: 6000  },
  { rank: "C",  min: 0,     gems: 40,  tickets: 1, credits: 3000  }
];

function ensureEndgameState() {
  const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
  state.endgame = state.endgame || {
    towerClearedFloor: 0,
    towerDailyClaimDate: "",
    raidDateKey: today,
    raidTodayAttempts: 0,
    raidBestScore: 0,
    raidTodayBest: 0
  };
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
  return TOWER_SECTIONS.find(s => floor >= s.start && floor <= s.end) || TOWER_SECTIONS[TOWER_SECTIONS.length - 1];
}

function getTowerFloorSpec(floor) {
  const maxFloor = getTowerMaxFloor();
  const clamped = Math.max(1, Math.min(maxFloor, floor));
  const sec = getTowerSection(clamped);
  const isFinal = clamped === maxFloor;
  const isBoss = isFinal || clamped % 5 === 0 || !!(sec.milestones && sec.milestones[clamped]);

  let enemyId = sec.milestones?.[clamped];
  if (!enemyId) {
    const offset = Math.max(0, clamped - sec.start);
    enemyId = sec.pool[offset % sec.pool.length];
  }

  const enemies = window.MF_DATA?.ENEMIES || [];
  const baseEn = enemies.find(e => e.id === enemyId) || enemies[enemies.length - 1] || enemies[0];

  // 1F〜100Fを綺麗に登れる滑らかな難易度カーブ（各ボスの基礎ステ差を考慮）
  const prog = clamped / 100;
  const scale = Number((0.80 + prog * 1.45 + (isFinal ? 0.45 : (isBoss ? 0.22 : 0))).toFixed(2));
  const atkMult = Number((0.75 + prog * 0.95 + (isFinal ? 0.25 : (isBoss ? 0.12 : 0))).toFixed(2));
  const recPower = Math.round(350 + clamped * 68 + (isFinal ? 1200 : (isBoss ? 260 : 0)));

  let reward;
  if (isFinal) {
    reward = { gems: 1500, tickets: 10, cores: 30, rainbowCores: 1, title: `無限タワー${maxFloor}F制覇者` };
  } else if (isBoss) {
    reward = { gems: 200 + Math.min(300, clamped * 3), tickets: 3 + (clamped >= 75 ? 1 : 0), cores: 4 + Math.floor(clamped / 10) };
  } else {
    reward = { gems: 60 + Math.min(100, clamped), tickets: 1, books: 12 + Math.floor(clamped * 0.8) };
  }

  return { floor: clamped, maxFloor, section: sec, isBoss, isFinal, enemyId, baseEn, scale, atkMult, recPower, reward };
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

function renderTowerPanel(eg) {
  const maxFloor = getTowerMaxFloor();
  const cleared = Math.min(maxFloor, eg.towerClearedFloor || 0);
  const allCleared = cleared >= maxFloor;
  const targetFloor = allCleared ? maxFloor : cleared + 1;
  const spec = getTowerFloorSpec(targetFloor);
  const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
  const claimedDaily = eg.towerDailyClaimDate === today;
  const teamPower = state.party.reduce((s, id) => s + calcCharPower(id), 0);

  const dailyGems = Math.min(360, 20 + cleared * 4);
  const dailyBooks = Math.min(120, 5 + Math.floor(cleared * 1.2));
  const dailyCredits = 2000 + cleared * 700;

  const previewFloors = [];
  for (let f = targetFloor; f <= Math.min(maxFloor, targetFloor + 4); f++) {
    previewFloors.push(f);
  }
  const thumb = window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(spec.baseEn, "thumb") : "";
  const pct = Math.round((cleared / maxFloor) * 100);

  document.getElementById("eg-tower-body").innerHTML = `
    <div class="card" style="background:linear-gradient(135deg, rgba(139,70,232,0.16), rgba(24,184,138,0.14)); margin-bottom:9px;">
      <div class="top-row">
        <strong style="font-size:14px;">🗼 現在の踏破記録：${cleared}F / ${maxFloor}F</strong>
        <span class="rank-pill" style="${allCleared ? "background:#ffd000; color:#111;" : ""}">
          ${allCleared ? "👑 全階層制覇" : `次：${targetFloor}F${spec.isFinal ? " FINAL" : (spec.isBoss ? " BOSS" : "")}`}
        </span>
      </div>
      <div class="gauge-bar" style="height:7px; margin:6px 0;">
        <div style="background:linear-gradient(90deg,#18e0a8,#ffd000); width:${pct}%;"></div>
      </div>
      <div style="font-size:11px; color:var(--muted); margin-bottom:8px;">
        到達階層が高いほど毎日の掃討ボーナスが永続アップ！${maxFloor}F頂上には第6章ラスボス『原初の災厄・ゼロ』が君臨します。
      </div>
      <button class="btn-primary" style="width:100%;" ${cleared === 0 || claimedDaily ? "disabled" : ""} onclick="claimTowerDailySweep()">
        ${cleared === 0
          ? "🔒 まずは1Fを踏破しよう"
          : (claimedDaily
              ? "✅ 本日のタワー掃討ボーナス受取済"
              : `🎁 毎日掃討ボーナス（💎+${dailyGems} / 📘+${dailyBooks} / 🪙${dailyCredits.toLocaleString()}）`)}
      </button>
    </div>

    <div class="card" style="border-color:${spec.isFinal ? "#ffd000" : (spec.isBoss ? "#ff4d79" : "var(--border)")}; margin-bottom:9px;">
      <div class="top-row" style="margin-bottom:4px;">
        <strong style="font-size:13.5px;">
          ${allCleared ? `👑 ${maxFloor}F 頂上決戦（再挑戦）` : (spec.isFinal ? `🌌 最終階層 ${maxFloor}F 決戦` : (spec.isBoss ? `👑 階層ボス挑戦：${targetFloor}F` : `⚔️ 次の挑戦階層：${targetFloor}F`))}
        </strong>
        <span class="tag">推奨戦力 ${spec.recPower.toLocaleString()}（${teamPower < spec.recPower ? "⚠️強敵" : "✅圏内"}）</span>
      </div>
      <div style="font-size:10.5px; color:var(--accent); font-weight:800; margin-bottom:6px;">
        📍 ${escapeHtml(spec.section.label)}
      </div>
      <div style="display:flex; gap:10px; align-items:center; margin-bottom:8px;">
        ${thumb}
        <div style="flex:1;">
          <strong style="font-size:13px;">${escapeHtml(spec.baseEn.name)}</strong>
          <div style="font-size:10.5px; color:var(--muted); margin-top:2px;">
            ${allCleared
              ? "※100F初回踏破報酬は受取済です（腕試しとして何度でも再挑戦可能／今後の新章追加で101F以降を解放予定！）"
              : `初回踏破：💎+${spec.reward.gems} / 🎟️券+${spec.reward.tickets}${spec.reward.cores ? ` / 💠コア+${spec.reward.cores}` : ` / 📘記録+${spec.reward.books}`}${spec.reward.rainbowCores ? ` / 🌈虹コア+${spec.reward.rainbowCores} / 🏅称号` : ""}`}
          </div>
        </div>
      </div>
      <button class="btn-accent2" style="width:100%; padding:11px; font-size:14px;" onclick="startTowerBattle(${targetFloor})">
        ${allCleared ? `🔥 ${maxFloor}F（${escapeHtml(spec.baseEn.name)}）へ再挑戦` : `🗼 ${targetFloor}F へ挑戦する（EN消費なし）`}
      </button>
    </div>

    ${!allCleared ? `
      <div class="card" style="padding:9px;">
        <strong style="font-size:12px; display:block; margin-bottom:6px;">📋 今後の階層スケジュール（上限 ${maxFloor}F）</strong>
        ${previewFloors.map(f => {
          const sp = getTowerFloorSpec(f);
          return `
            <div class="top-row" style="padding:5px 7px; border-radius:8px; background:var(--surface-sub); margin-bottom:4px; font-size:11px;">
              <span><strong>${f}F</strong> ${sp.isFinal ? "🌌" : (sp.isBoss ? "👑" : "⚔️")} ${escapeHtml(sp.baseEn.name)}</span>
              <span style="color:var(--accent); font-weight:900;">💎+${sp.reward.gems} / 🎟️+${sp.reward.tickets}${sp.reward.rainbowCores ? " / 🌈+1" : ""}</span>
            </div>
          `;
        }).join("")}
      </div>
    ` : ""}
  `;
}

function claimTowerDailySweep() {
  const eg = ensureEndgameState();
  const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
  const cleared = Math.min(getTowerMaxFloor(), eg.towerClearedFloor || 0);
  if (cleared <= 0 || eg.towerDailyClaimDate === today) return;

  const gems = Math.min(360, 20 + cleared * 4);
  const books = Math.min(120, 5 + Math.floor(cleared * 1.2));
  const credits = 2000 + cleared * 700;

  eg.towerDailyClaimDate = today;
  state.gems += gems;
  state.expBooks = (state.expBooks || 0) + books;
  state.credits += credits;
  saveGame(); playSfx("gift");
  renderEndgameView();
  showToast(`🗼 タワー${cleared}F掃討完了！💎+${gems} / 📘+${books} / 🪙+${credits.toLocaleString()}`);
}

function startTowerBattle(floor) {
  const spec = getTowerFloorSpec(floor);
  const run = () => {
    switchView("battle");
    startBattle(spec.enemyId, {
      returnView: "endgame",
      hpMult: spec.scale,
      atkMult: spec.atkMult,
      questTitle: `無限タワー【${spec.floor}F${spec.isFinal ? " FINAL" : ""}】`,
      onWin: () => {
        const eg = ensureEndgameState();
        if (spec.floor > (eg.towerClearedFloor || 0)) {
          eg.towerClearedFloor = spec.floor;
          state.gems += spec.reward.gems;
          state.cardTickets = (state.cardTickets || 0) + spec.reward.tickets;
          if (spec.reward.cores) state.cores = (state.cores || 0) + spec.reward.cores;
          if (spec.reward.books) state.expBooks = (state.expBooks || 0) + spec.reward.books;
          if (spec.reward.rainbowCores) state.rainbowCores = Number(state.rainbowCores || 0) + spec.reward.rainbowCores;
          if (spec.reward.title) {
            const tKey = Array.isArray(state.unlockedTitles) ? "unlockedTitles" : (Array.isArray(state.titles) ? "titles" : "unlockedTitles");
            if (!Array.isArray(state[tKey])) state[tKey] = ["第7小隊・新任隊長"];
            if (!state[tKey].includes(spec.reward.title)) state[tKey].push(spec.reward.title);
          }
          saveGame();
          showToast(
            spec.isFinal
              ? `👑 無限タワー${spec.floor}F 完全制覇！！ 💎+${spec.reward.gems} / 🎟️+${spec.reward.tickets} / 🌈虹コア+1 / 🏅称号獲得！`
              : `🗼 無限タワー ${spec.floor}F 初回踏破！💎+${spec.reward.gems} / 🎟️券+${spec.reward.tickets}！`
          );
        } else {
          showToast(`⚔️ 無限タワー ${spec.floor}F 撃破！（再挑戦クリア）`);
        }
      }
    });
  };
  if (typeof showLoadingScreen === "function") showLoadingScreen(`無限の瘴霧タワー ${spec.floor}F へ降下中……`, run, 620);
  else run();
}

// ---------- ☄️ 融光レイド・スコアアタック（5ターン総ダメージ勝負） ----------
function getRaidTierByScore(score) {
  return RAID_TIERS.find(t => score >= t.min) || RAID_TIERS[RAID_TIERS.length - 1];
}

function renderRaidPanel(eg) {
  const bossMeta = getTodayRaidBoss();
  const baseEn = (window.MF_DATA.ENEMIES || []).find(e => e.id === bossMeta.id) || window.MF_DATA.ENEMIES[5];
  const remain = Math.max(0, 3 - (eg.raidTodayAttempts || 0));
  const thumb = window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(baseEn, "thumb") : "";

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
      <div class="stat-grid" style="grid-template-columns:repeat(2,1fr); margin-bottom:9px;">
        <div class="stat-cell"><span>歴代ハイスコア</span><strong>${(eg.raidBestScore || 0).toLocaleString()} DMG</strong></div>
        <div class="stat-cell"><span>本日ベスト</span><strong>${(eg.raidTodayBest || 0).toLocaleString()} DMG</strong></div>
      </div>
      <button class="btn-accent2" style="width:100%; padding:12px; font-size:14px;" ${remain <= 0 ? "disabled" : ""} onclick="startRaidBattle()">
        ${remain <= 0 ? "✅ 本日のレイド挑戦回数を消化済" : "☄️ 5ターン・レイド出撃！（EN消費なし）"}
      </button>
    </div>

    <div class="card" style="padding:9px;">
      <strong style="font-size:12px; display:block; margin-bottom:6px;">🏆 5ターン総ダメージ・評価ランク報酬</strong>
      ${RAID_TIERS.map(t => `
        <div class="top-row" style="padding:5px 7px; border-radius:8px; background:var(--surface-sub); margin-bottom:4px; font-size:11px;">
          <span><strong style="color:#ffd000;">Rank ${t.rank}</strong>（${t.min.toLocaleString()} DMG〜）</span>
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
      questTitle: "極限レイド【5T計測】",
      onRaidFinish: (totalDmg) => {
        const cur = ensureEndgameState();
        cur.raidTodayAttempts = (cur.raidTodayAttempts || 0) + 1;
        const isNewBest = totalDmg > (cur.raidBestScore || 0);
        if (isNewBest) cur.raidBestScore = totalDmg;
        if (totalDmg > (cur.raidTodayBest || 0)) cur.raidTodayBest = totalDmg;

        const tier = getRaidTierByScore(totalDmg);
        const bestBonus = isNewBest && totalDmg > 0 ? 120 : 0;
        state.gems += tier.gems + bestBonus;
        state.cardTickets = (state.cardTickets || 0) + tier.tickets;
        state.credits += tier.credits;
        if (typeof addMissionProgress === "function") addMissionProgress("battle", 1);
        saveGame();
        renderTopBar();
        return { tier, isNewBest, bestBonus };
      }
    });
  };
  if (typeof showLoadingScreen === "function") showLoadingScreen("極限レイド戦域へ転送中……", run, 650);
  else run();
}
