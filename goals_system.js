// =========================================================
// 🧭 長期目標システム（第1弾）
//   1. 開拓ロードマップ（Step 1〜6：新バランス＆UR時代基準・IDカードフレーム報酬）
//   2. 地上奪還率（0.0%〜100.0%：節目報酬・方舟メッセージ・ホーム空変化）
//   3. 指揮官IDカード フレーム着せ替え連動
// =========================================================
let gsActiveHubTab = "roadmap";

const GS_CARD_FRAMES = [
  { id: "default", name: "標準フレーム",   icon: "🪪", border: "#3d4659" },
  { id: "bronze",  name: "ブロンズ枠",     icon: "🥉", border: "#cd7f32" },
  { id: "silver",  name: "シルバー枠",     icon: "🥈", border: "#cbd5e1" },
  { id: "gold",    name: "ゴールド枠",     icon: "🥇", border: "#f3cf00" },
  { id: "obsidian",name: "黒金フレーム",   icon: "🖤", border: "#ffd000" },
  { id: "azure",   name: "蒼炎フレーム",   icon: "🔷", border: "#38a3ff" },
  { id: "rainbow", name: "虹煌フレーム",   icon: "🌈", border: "#ff66cc" }
];

const GS_RECLAIM_MILESTONES = [
  {
    pct: 20, label: "薄霧の晴れ間", skyTier: 1,
    reward: { gems: 300, tickets: 2, crests: 0 },
    message: "【方舟市民からの通信】「展望デッキから、ヴェルデ平原の緑が少し見えたよ！第7小隊のみんな、ありがとう！」"
  },
  {
    pct: 40, label: "蒼空の兆し", skyTier: 2,
    reward: { gems: 500, tickets: 4, crests: 10 },
    message: "【中央整備班より】「大気中の瘴霧濃度が目に見えて下がっています。地上移住計画の試算が、初めて黒字に転じました！」"
  },
  {
    pct: 60, label: "澄み渡る青空", skyTier: 3,
    reward: { gems: 800, tickets: 6, crests: 25 },
    message: "【方舟の子どもたちより】「ねえ隊長さん、絵本でしか見たことなかった“青い空”って、あんなに綺麗なんだね！」"
  },
  {
    pct: 80, label: "黄金の夜明け", skyTier: 4,
    reward: { gems: 1400, tickets: 10, crests: 50 },
    message: "【第7小隊・共同宣言】「もう誰にも空を奪わせない。人類が大地へ還る日は、すぐそこまで来ている！」"
  },
  {
    pct: 100, label: "星煌の楽園", skyTier: 5,
    reward: { gems: 3000, tickets: 20, crests: 120, title: "🌍 大地を取り戻せし英雄" },
    message: "【方舟都市リベルタ・全市民放送】「百年続いた紫の霧は完全に晴れました。新たな時代を切り拓いた第7クリアラー小隊に、永遠の栄光を！」"
  }
];

function gsEsc(s) {
  if (typeof escapeHtml === "function") return escapeHtml(s);
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

function gsEnsureState() {
  if (typeof state === "undefined" || !state) return null;
  state.goals = state.goals || {
    claimedSteps: [],
    claimedReclaim: [],
    unlockedFrames: ["default"],
    activeFrame: "default"
  };
  if (!Array.isArray(state.goals.claimedSteps)) state.goals.claimedSteps = [];
  if (!Array.isArray(state.goals.claimedReclaim)) state.goals.claimedReclaim = [];
  if (!Array.isArray(state.goals.unlockedFrames)) state.goals.unlockedFrames = ["default"];
  if (!state.goals.unlockedFrames.includes("default")) state.goals.unlockedFrames.unshift("default");
  if (!state.goals.activeFrame) state.goals.activeFrame = "default";
  return state.goals;
}

// ---------- 📊 各種進捗データの安全な取得 ----------
function gsGetStoryStats() {
  const cleared = state?.clearedStories || [];
  const all = typeof getStoryChapters === "function" ? getStoryChapters() : [];
  const total = Math.max(1, all.length);
  const done = all.filter(ep => cleared.includes(ep.id)).length;
  return { done, total, ratio: Math.min(1, done / total), cleared };
}

function gsGetBossStats() {
  const bosses = window.MF_STORY_BOSS_HELPER?.getStoryBossEnemies
    ? window.MF_STORY_BOSS_HELPER.getStoryBossEnemies()
    : (window.MF_DATA?.ENEMIES || []).filter(e => e.isBoss || e.isRadiant || (e.parts || []).length >= 2);
  const firstMap = state?.huntFirstClears || {};
  const tierCounts = [0, 0, 0, 0, 0];
  let defeatedCount = 0;

  bosses.forEach(en => {
    const def = window.MF_STORY_BOSS_HELPER?.isStoryBossDefeated
      ? window.MF_STORY_BOSS_HELPER.isStoryBossDefeated(en.id)
      : ((state?.huntLog?.[en.id]?.kills || 0) > 0);
    if (def) defeatedCount += 1;
    for (let t = 0; t <= 4; t++) {
      if (firstMap[`${en.id}_t${t}`]) tierCounts[t] += 1;
    }
  });

  // 現在公開中のボス数基準で分母を調整（最低4体＝第1・2章の主霧獣＆融光種）
  const pubMaxCh = typeof PUBLISHED_MAX_CHAPTER !== "undefined" ? PUBLISHED_MAX_CHAPTER : 2;
  const activeBossPool = Math.max(4, Math.min(bosses.length, pubMaxCh * 2));
  const totalTierClears = tierCounts.reduce((a, b) => a + b, 0);
  return {
    bosses,
    activeBossPool,
    defeatedCount,
    tierCounts,
    totalTierClears,
    tierRatio: Math.min(1, totalTierClears / (activeBossPool * 5))
  };
}

function gsGetMiscStats() {
  const levels = Object.values(state?.charLevels || { protagonist: 1 }).map(Number);
  const maxLv = Math.max(1, ...levels);
  const avgLv = typeof getCurrentPartyAvgLv === "function" ? getCurrentPartyAvgLv() : maxLv;
  const ranks = Object.values(state?.charRanks || {}).map(Number);
  const maxRank = Math.max(0, ...ranks);

  const nodesLen = (window.MF_DATA?.SKILL_TREE_NODES || []).length || 4;
  const fullyBuiltCount = (state?.ownedChars || []).filter(id => {
    const lv = Number(state?.charLevels?.[id] || 1);
    const st = Number(state?.skillTrees?.[id] || 0);
    return lv >= 100 && st >= nodesLen;
  }).length;

  const camp = state?.camp || {};
  const campSumLv = Number(camp.minerLv || 1) + Number(camp.smelterLv || 1) + Number(camp.labLv || 1);

  const bondMap = state?.bonds || state?.bondPoints || state?.charBonds || {};
  const bondMaxCount = Object.values(bondMap).filter(v => Number(v || 0) >= 100).length;

  // endgame.js の保存キー（towerClearedFloor / raidBestScore）を確実に参照
  const towerBest = Math.max(
    0,
    Number(state?.endgame?.towerClearedFloor ?? 0),
    Number(state?.towerMaxFloor ?? state?.towerBestFloor ?? state?.endgame?.towerBest ?? state?.towerFloor ?? 0)
  );
  const raidBest = Math.max(
    0,
    Number(state?.endgame?.raidBestScore ?? 0),
    Number(state?.raidBestScore ?? state?.raidHighScore ?? state?.endgame?.raidBest ?? 0)
  );
  const raidSecretCount = Array.isArray(state?.endgame?.discoveredRaidRanks)
    ? state.endgame.discoveredRaidRanks.length
    : 0;

  // 開拓度（存在する場合に安全取得）
  let pioneerRatio = 0;
  try {
    const pAreas = state?.pioneer?.areas || state?.pioneerProgress || {};
    const vals = Object.values(pAreas).map(v => Number(typeof v === "object" ? (v.pct ?? v.progress ?? 0) : v)).filter(n => !Number.isNaN(n));
    if (vals.length > 0) {
      pioneerRatio = Math.min(1, vals.reduce((a, b) => a + b, 0) / (Math.max(4, vals.length) * 100));
    } else {
      pioneerRatio = Math.min(1, Number(state?.playerRank || 1) / 30);
    }
  } catch (_) {}

  const totalKills = Object.values(state?.huntLog || {}).reduce((s, e) => s + Number(e?.kills || 0), 0);

  return {
    maxLv, avgLv, maxRank, fullyBuiltCount, campSumLv,
    bondMaxCount, towerBest, raidBest, raidSecretCount, pioneerRatio, totalKills
  };
}

// ---------- 🌍 地上奪還率（0.0% 〜 100.0%） ----------
// ・物語踏破：最大 25%
// ・ボス5段階制覇（通常〜終焉）：最大 45%
// ・開拓＆育成＆エンドコンテンツ：最大 30%
function gsCalcReclaimRate() {
  const st = gsGetStoryStats();
  const bs = gsGetBossStats();
  const ms = gsGetMiscStats();

  const storyPart = st.ratio * 25;

  // 難易度ごとに重み付け（通常4% / 強敵6% / 極限9% / 災厄12% / 終焉14% ＝ 計45%）
  const weights = [4, 6, 9, 12, 14];
  let bossPart = 0;
  weights.forEach((w, idx) => {
    bossPart += Math.min(1, bs.tierCounts[idx] / bs.activeBossPool) * w;
  });

  const growthPart =
    Math.min(1, ms.pioneerRatio) * 12 +
    Math.min(1, ms.towerBest / 100) * 8 +
    Math.min(1, ms.bondMaxCount / 4) * 5 +
    Math.min(1, ms.raidBest / 400000) * 5;

  const pct = Math.min(100, +(storyPart + bossPart + growthPart).toFixed(1));

  let skyTier = 0;
  let skyName = "濃霧の境界";
  if (pct >= 100) { skyTier = 5; skyName = "星煌の楽園"; }
  else if (pct >= 80) { skyTier = 4; skyName = "黄金の夜明け"; }
  else if (pct >= 60) { skyTier = 3; skyName = "澄み渡る青空"; }
  else if (pct >= 40) { skyTier = 2; skyName = "蒼空の兆し"; }
  else if (pct >= 20) { skyTier = 1; skyName = "薄霧の晴れ間"; }

  const statBonusPct = Math.floor(pct / 10); // 10%ごとに全ステ+1%（最大+10%）
  return {
    pct,
    skyTier,
    skyName,
    statBonusPct,
    breakdown: {
      story: +storyPart.toFixed(1),
      boss: +bossPart.toFixed(1),
      growth: +growthPart.toFixed(1)
    }
  };
}

// ---------- 🧭 開拓ロードマップ（Step 1 〜 Step 6：新バランス＆UR時代基準） ----------
function gsBuildRoadmapSteps() {
  const st = gsGetStoryStats();
  const bs = gsGetBossStats();
  const ms = gsGetMiscStats();

  return [
    {
      step: 1,
      title: "STEP 1：前線への第一歩",
      badge: "初級",
      tasks: [
        { label: "メインストーリー第1章を踏破（第二十話クリア）", cur: st.cleared.includes("ch1_ep20") ? 1 : 0, max: 1 },
        { label: "小隊の平均レベルを Lv.20 以上にする", cur: ms.avgLv, max: 20 },
        { label: "ストーリーボスを 1体以上 撃破する", cur: bs.defeatedCount, max: 1 }
      ],
      reward: { gems: 300, books: 25, credits: 15000, frameId: "bronze", frameName: "🥉ブロンズ枠" }
    },
    {
      step: 2,
      title: "STEP 2：前線指揮官の証明",
      badge: "中級",
      tasks: [
        { label: "メインストーリー第2章を踏破（第二十話クリア）", cur: st.cleared.includes("ch2_ep20") ? 1 : 0, max: 1 },
        { label: "討伐『🔥 ★強敵』でボスを 2体以上 制覇する", cur: bs.tierCounts[1], max: 2 },
        { label: "キャンプ施設（採掘・精錬・解析）合計Lv.6以上", cur: ms.campSumLv, max: 6 }
      ],
      reward: { gems: 500, tickets: 3, cores: 10, frameId: "silver", frameName: "🥈シルバー枠" }
    },
    {
      step: 3,
      title: "STEP 3：戦術の熟達者",
      badge: "上級",
      tasks: [
        { label: "討伐『💀 ★★極限』でボスを 2体以上 制覇する", cur: bs.tierCounts[2], max: 2 },
        { label: "隊員1名以上を Lv.60（昇格ランク3）以上に育成", cur: ms.maxLv, max: 60 },
        { label: "無限の瘴霧タワー 20階 に到達する", cur: ms.towerBest, max: 20 }
      ],
      reward: { gems: 800, tickets: 5, crests: 15, frameId: "gold", frameName: "🥇ゴールド枠" }
    },
    {
      step: 4,
      title: "STEP 4：災厄へ抗う指揮官",
      badge: "高難度",
      tasks: [
        { label: "討伐『🩸 ★★★災厄』でボスを 1体以上 制覇する", cur: bs.tierCounts[3], max: 1 },
        { label: "絆Lv.5（MAX）の隊員を 2名以上 達成する", cur: ms.bondMaxCount, max: 2 },
        { label: "極限レイドで 220,000 DMG（Rank SS）以上を記録", cur: ms.raidBest, max: 220000 }
      ],
      reward: { gems: 1200, tickets: 6, crests: 30, title: "🩸 災厄へ抗う指揮官", frameId: "obsidian", frameName: "🖤黒金フレーム" }
    },
    {
      step: 5,
      title: "STEP 5：極限の開拓者",
      badge: "超難度",
      tasks: [
        { label: "討伐『🩸 ★★★災厄』でボスを 3体以上 制覇する", cur: bs.tierCounts[3], max: 3 },
        { label: "無限の瘴霧タワー 60階 に到達する", cur: ms.towerBest, max: 60 },
        { label: "隊員1名以上を Lv.100 ＆ スキルツリー全解放", cur: ms.fullyBuiltCount, max: 1 }
      ],
      reward: { gems: 1800, tickets: 8, crests: 50, title: "🔷 極限を征く開拓者", frameId: "azure", frameName: "🔷蒼炎フレーム" }
    },
    {
      step: 6,
      title: "STEP 6：終焉の征服者",
      badge: "最高峰",
      tasks: [
        { label: "討伐『👑 ★★★★終焉』でボスを 2体以上 制覇する", cur: bs.tierCounts[4], max: 2 },
        { label: "無限の瘴霧タワー 100階 を踏破する", cur: ms.towerBest, max: 100 },
        { label: "極限レイドで 1,000,000 DMG（隠しRank EX+）以上を記録", cur: ms.raidBest, max: 1000000 }
      ],
      reward: { gems: 3000, tickets: 15, crests: 100, title: "👑 ミアズマを統べし者", frameId: "rainbow", frameName: "🌈虹煌フレーム" }
    }
  ];
}

function gsCountClaimable() {
  const g = gsEnsureState();
  if (!g) return { roadmap: 0, reclaim: 0, total: 0 };

  const steps = gsBuildRoadmapSteps();
  let roadmap = 0;
  steps.forEach(s => {
    const done = s.tasks.every(t => t.cur >= t.max);
    if (done && !g.claimedSteps.includes(s.step)) roadmap += 1;
  });

  const rec = gsCalcReclaimRate();
  let reclaim = 0;
  GS_RECLAIM_MILESTONES.forEach(m => {
    if (rec.pct >= m.pct && !g.claimedReclaim.includes(m.pct)) reclaim += 1;
  });

  return { roadmap, reclaim, total: roadmap + reclaim };
}

function gsGrantTitle(titleText) {
  if (!titleText || !state) return;
  state.unlockedTitles = state.unlockedTitles || [];
  if (!state.unlockedTitles.includes(titleText)) state.unlockedTitles.push(titleText);
}

function gsClaimRoadmapStep(stepNum) {
  const g = gsEnsureState();
  if (!g || g.claimedSteps.includes(stepNum)) return;
  const step = gsBuildRoadmapSteps().find(s => s.step === stepNum);
  if (!step || !step.tasks.every(t => t.cur >= t.max)) {
    showToast("すべての条件を達成すると受け取れます");
    return;
  }

  const rw = step.reward;
  g.claimedSteps.push(stepNum);
  if (rw.gems) state.gems = Number(state.gems || 0) + rw.gems;
  if (rw.books) state.expBooks = Number(state.expBooks || 0) + rw.books;
  if (rw.credits) state.credits = Number(state.credits || 0) + rw.credits;
  if (rw.cores) state.cores = Number(state.cores || 0) + rw.cores;
  if (rw.tickets) state.cardTickets = Number(state.cardTickets || 0) + rw.tickets;
  if (rw.crests) state.arcCrests = Number(state.arcCrests || 0) + rw.crests;
  if (rw.title) gsGrantTitle(rw.title);
  if (rw.frameId && !g.unlockedFrames.includes(rw.frameId)) {
    g.unlockedFrames.push(rw.frameId);
    g.activeFrame = rw.frameId; // 獲得した最新フレームを自動装備
  }

  saveGame();
  playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  gsRenderHomeReclaimBar();
  gsRenderHubModal();
  showToast(`🧭 ${step.title} 達成報酬を受取！（IDカード『${rw.frameName}』解放＆装備！）`);
}

function gsClaimReclaimMilestone(pct) {
  const g = gsEnsureState();
  if (!g || g.claimedReclaim.includes(pct)) return;
  const m = GS_RECLAIM_MILESTONES.find(x => x.pct === pct);
  const rec = gsCalcReclaimRate();
  if (!m || rec.pct < m.pct) return;

  g.claimedReclaim.push(pct);
  const rw = m.reward;
  if (rw.gems) state.gems = Number(state.gems || 0) + rw.gems;
  if (rw.tickets) state.cardTickets = Number(state.cardTickets || 0) + rw.tickets;
  if (rw.crests) state.arcCrests = Number(state.arcCrests || 0) + rw.crests;
  if (rw.title) gsGrantTitle(rw.title);

  saveGame();
  playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  gsRenderHomeReclaimBar();
  gsRenderHubModal();
  showToast(`🌍 地上奪還率 ${pct}% 到達報酬を受け取りました！`);
}

function gsSetIdCardFrame(frameId) {
  const g = gsEnsureState();
  if (!g || !g.unlockedFrames.includes(frameId)) {
    playSfx("tap");
    showToast("🔒 開拓ロードマップの達成で解放されるフレームです");
    return;
  }
  g.activeFrame = frameId;
  saveGame();
  playSfx("switch");
  if (typeof cfRenderIdCardModal === "function" && document.getElementById("modal-cf-idcard")?.classList.contains("active")) {
    cfRenderIdCardModal();
  }
  gsRenderHubModal();
  const f = GS_CARD_FRAMES.find(x => x.id === frameId);
  showToast(`🖼️ IDカードを『${f?.name || frameId}』へ変更しました！`);
}

// ---------- 🖥️ 目標ハブモーダル（タブ切替：ロードマップ / 地上奪還率） ----------
function gsOpenHubModal(tab = "roadmap") {
  gsEnsureState();
  gsActiveHubTab = tab;
  let modal = document.getElementById("modal-gs-hub");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-gs-hub";
    modal.className = "modal-overlay";
    modal.style.zIndex = "1560";
    modal.onclick = () => modal.classList.remove("active");
    document.body.appendChild(modal);
  }
  gsRenderHubModal();
  modal.classList.add("active");
  if (typeof playSfx === "function") playSfx("switch");
}

function gsRenderHubModal() {
  const modal = document.getElementById("modal-gs-hub");
  if (!modal) return;
  const g = gsEnsureState();
  if (!g) return;
  const counts = gsCountClaimable();
  const rec = gsCalcReclaimRate();

  let bodyHtml = "";
  if (gsActiveHubTab === "roadmap") {
    const steps = gsBuildRoadmapSteps();
    const curStepObj = steps.find(s => !g.claimedSteps.includes(s.step)) || steps[steps.length - 1];
    bodyHtml = `
      <div class="gs-summary-card">
        <div class="top-row">
          <strong style="font-size:12px;">🎯 現在の目標：${gsEsc(curStepObj.title)}</strong>
          <span class="tag" style="background:#f3cf00; color:#111;">${g.claimedSteps.length} / ${steps.length} 完走</span>
        </div>
        <div style="font-size:10px; color:var(--muted); margin-top:3px; text-align:left;">
          各STEP完走で限定IDカードフレーム＆大量の結晶石・クレストを獲得！（実力勝負の長期目標）
        </div>
      </div>
      <div style="display:flex; flex-direction:column; gap:8px; margin-top:8px;">
        ${steps.map(s => {
          const claimed = g.claimedSteps.includes(s.step);
          const allDone = s.tasks.every(t => t.cur >= t.max);
          const rwParts = [];
          if (s.reward.gems) rwParts.push(`💎+${s.reward.gems.toLocaleString()}`);
          if (s.reward.tickets) rwParts.push(`🎟️+${s.reward.tickets}`);
          if (s.reward.crests) rwParts.push(`💠+${s.reward.crests}`);
          if (s.reward.books) rwParts.push(`📘+${s.reward.books}`);
          if (s.reward.cores) rwParts.push(`🔮+${s.reward.cores}`);
          if (s.reward.frameName) rwParts.push(`🖼️${s.reward.frameName}`);
          if (s.reward.title) rwParts.push(`🏅称号`);
          return `
            <div class="gs-step-card ${claimed ? "is-claimed" : (allDone ? "is-ready" : "")}">
              <div class="top-row" style="margin-bottom:5px;">
                <strong style="font-size:12.5px;">${claimed ? "✅ " : ""}${gsEsc(s.title)}</strong>
                <span class="rank-pill" style="font-size:9.5px;">${s.badge}</span>
              </div>
              <div style="display:flex; flex-direction:column; gap:4px; margin-bottom:7px;">
                ${s.tasks.map(t => {
                  const ok = t.cur >= t.max;
                  const pct = Math.min(100, Math.round((t.cur / Math.max(1, t.max)) * 100));
                  return `
                    <div class="gs-task-row">
                      <div class="top-row" style="font-size:10.5px;">
                        <span style="text-align:left; font-weight:${ok ? "900" : "700"}; color:${ok ? "#18b88a" : "var(--ink)"};">${ok ? "✓" : "・"} ${gsEsc(t.label)}</span>
                        <strong style="font-size:10px; flex-shrink:0; margin-left:6px;">${Math.min(t.cur, t.max).toLocaleString()}/${t.max.toLocaleString()}</strong>
                      </div>
                      <div class="gs-mini-bar"><div style="width:${pct}%; background:${ok ? "#18b88a" : "#38a3ff"};"></div></div>
                    </div>
                  `;
                }).join("")}
              </div>
              <div style="font-size:10px; font-weight:900; color:var(--muted); text-align:left; margin-bottom:6px;">
                完走報酬：${rwParts.join(" / ")}
              </div>
              ${claimed
                ? `<div style="font-size:10.5px; color:#18b88a; font-weight:900; text-align:right;">✓ 完走・報酬受取済み</div>`
                : `<button class="btn-xs ${allDone ? "btn-accent2" : ""}" style="width:100%; padding:7px;" ${allDone ? "" : "disabled"} onclick="gsClaimRoadmapStep(${s.step})">
                     ${allDone ? "🎁 STEP完走報酬を受け取る！" : "条件達成で解放"}
                   </button>`}
            </div>
          `;
        }).join("")}
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="gs-reclaim-hero gs-sky-preview-${rec.skyTier}">
        <div style="font-size:10px; font-weight:900; letter-spacing:0.08em; opacity:0.9;">SURFACE RECLAMATION RATE</div>
        <div style="font-size:28px; font-weight:900; line-height:1.1; margin:3px 0;">${rec.pct.toFixed(1)}<span style="font-size:14px;">%</span></div>
        <div style="font-size:11px; font-weight:900;">現在の空：${gsEsc(rec.skyName)} ｜ 全隊員永続ステ <strong>+${rec.statBonusPct}%</strong></div>
        <div class="gs-reclaim-bar-lg"><div style="width:${rec.pct}%;"></div></div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-top:7px; font-size:9.5px; font-weight:800;">
          <div class="gs-bd-chip">📖 物語<br><strong>${rec.breakdown.story} / 25%</strong></div>
          <div class="gs-bd-chip">👑 ボス制覇<br><strong>${rec.breakdown.boss} / 45%</strong></div>
          <div class="gs-bd-chip">🗺️ 開拓/極限<br><strong>${rec.breakdown.growth} / 30%</strong></div>
        </div>
      </div>

      <div style="font-size:10.5px; color:var(--muted); text-align:left; margin:8px 0 6px;">
        ※奪還率が上がるにつれホーム画面の空から瘴霧が晴れ、方舟の住民から特別な通信が届きます。
      </div>

      <div style="display:flex; flex-direction:column; gap:7px;">
        ${GS_RECLAIM_MILESTONES.map(m => {
          const reached = rec.pct >= m.pct;
          const claimed = g.claimedReclaim.includes(m.pct);
          return `
            <div class="gs-step-card ${claimed ? "is-claimed" : (reached ? "is-ready" : "")}">
              <div class="top-row" style="margin-bottom:4px;">
                <strong style="font-size:12px;">🌍 奪還率 ${m.pct}%：${gsEsc(m.label)}</strong>
                <span class="tag" style="${claimed ? "background:#18b88a; color:#fff;" : ""}">${claimed ? "受取済" : (reached ? "到達！" : "未到達")}</span>
              </div>
              <div style="font-size:10.5px; background:var(--surface-sub); border-radius:8px; padding:6px 8px; margin-bottom:5px; text-align:left; line-height:1.45;">
                ${reached ? gsEsc(m.message) : "🔒 奪還率到達で方舟からの特別通信＆ホームの空が変化"}
              </div>
              <div class="top-row">
                <span style="font-size:10px; font-weight:900; color:var(--muted);">
                  報酬：💎+${m.reward.gems} / 🎟️+${m.reward.tickets}${m.reward.crests ? ` / 💠+${m.reward.crests}` : ""}${m.reward.title ? " / 🏅称号" : ""}
                </span>
                ${!claimed && reached
                  ? `<button class="btn-xs btn-accent2" onclick="gsClaimReclaimMilestone(${m.pct})">🎁 受取</button>`
                  : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  modal.innerHTML = `
    <div class="modal-box" onclick="event.stopPropagation()" style="max-height:88dvh; overflow-y:auto;">
      <div class="top-row" style="margin-bottom:8px;">
        <strong style="font-size:14.5px;">🧭 開拓目標 ＆ 地上奪還率</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-gs-hub').classList.remove('active')">閉じる ✕</button>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:9px;">
        <button class="btn-xs ${gsActiveHubTab === "roadmap" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11px;" onclick="gsActiveHubTab='roadmap'; playSfx('tap'); gsRenderHubModal();">
          🧭 ロードマップ${counts.roadmap ? ` (${counts.roadmap})` : ""}
        </button>
        <button class="btn-xs ${gsActiveHubTab === "reclaim" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11px;" onclick="gsActiveHubTab='reclaim'; playSfx('tap'); gsRenderHubModal();">
          🌍 奪還率 ${rec.pct.toFixed(1)}%${counts.reclaim ? ` (${counts.reclaim})` : ""}
        </button>
      </div>
      ${bodyHtml}
    </div>
  `;
}

// ---------- 🏠 ホーム画面：既存ボタン配置を崩さずステージ上端に1本バーを内蔵 ----------
function gsRenderHomeReclaimBar() {
  if (typeof state === "undefined" || !state) return;
  gsEnsureState();
  const stage = document.getElementById("cf-home-main-stage");
  if (!stage) return;

  const rec = gsCalcReclaimRate();
  const counts = gsCountClaimable();

  for (let i = 0; i <= 5; i++) stage.classList.remove(`gs-sky-${i}`);
  stage.classList.add(`gs-sky-${rec.skyTier}`);

  let bar = document.getElementById("gs-home-reclaim-strip");
  if (!bar) {
    bar = document.createElement("button");
    bar.id = "gs-home-reclaim-strip";
    bar.className = "gs-home-strip";
    bar.onclick = (e) => {
      e.stopPropagation();
      gsOpenHubModal(counts.reclaim > 0 && counts.roadmap === 0 ? "reclaim" : "roadmap");
    };
    const topRow = stage.querySelector(".cf-stage-top");
    if (topRow) stage.insertBefore(bar, topRow);
    else stage.prepend(bar);
  }

  bar.classList.toggle("has-claim", counts.total > 0);
  bar.innerHTML = `
    <span class="gs-strip-lbl">🌍 奪還率 <strong>${rec.pct.toFixed(1)}%</strong></span>
    <span class="gs-strip-track"><i style="width:${rec.pct}%;"></i></span>
    <span class="gs-strip-cta">${counts.total > 0 ? `🎁 目標(${counts.total})` : "🧭 目標 ▶"}</span>
  `;
}

// ---------- 🪪 IDカード フレーム連動＆戦力ボーナス連動 ----------
function gsInjectFrameSelectorIntoIdCard() {
  const modal = document.getElementById("modal-cf-idcard");
  if (!modal || !modal.classList.contains("active")) return;
  const g = gsEnsureState();
  if (!g) return;

  const plate = modal.querySelector(".cf-idcard-plate");
  if (plate && !plate.dataset.isForeign) {
    GS_CARD_FRAMES.forEach(f => plate.classList.remove(`gs-frame-${f.id}`));
    plate.classList.add(`gs-frame-${g.activeFrame || "default"}`);
  }

  const box = modal.querySelector(".modal-box");
  if (!box || box.querySelector("#gs-idcard-frame-bar")) return;
  if (typeof cfActiveIdCardTab !== "undefined" && cfActiveIdCardTab !== "mine") return;

  const bar = document.createElement("div");
  bar.id = "gs-idcard-frame-bar";
  bar.style.cssText = "margin-top:8px; padding-top:7px; border-top:1px dashed var(--border); text-align:left;";
  bar.innerHTML = `
    <div style="font-size:10px; font-weight:900; color:var(--muted); margin-bottom:4px;">🖼️ IDカードフレーム（ロードマップ完走で解放）：</div>
    <div style="display:flex; flex-wrap:wrap; gap:4px;">
      ${GS_CARD_FRAMES.map(f => {
        const unlocked = g.unlockedFrames.includes(f.id);
        const active = g.activeFrame === f.id;
        return `
          <button class="btn-xs ${active ? "btn-primary" : ""}" style="font-size:9.5px; padding:3px 7px; ${unlocked ? "" : "opacity:0.45;"}"
                  onclick="gsSetIdCardFrame('${f.id}')">
            ${unlocked ? f.icon : "🔒"} ${f.name}
          </button>
        `;
      }).join("")}
    </div>
  `;
  box.appendChild(bar);
}

(function installGoalsSystemHooks() {
  if (typeof window.cfRenderHomeWidgets === "function" && !window.cfRenderHomeWidgets._gsHooked) {
    const origHome = window.cfRenderHomeWidgets;
    window.cfRenderHomeWidgets = function() {
      const r = origHome.apply(this, arguments);
      gsRenderHomeReclaimBar();
      return r;
    };
    window.cfRenderHomeWidgets._gsHooked = true;
  }

  if (typeof window.cfRenderIdCardPlateHtml === "function" && !window.cfRenderIdCardPlateHtml._gsHooked) {
    const origPlate = window.cfRenderIdCardPlateHtml;
    window.cfRenderIdCardPlateHtml = function(card, isForeign) {
      let html = origPlate.apply(this, arguments);
      if (!isForeign) {
        const g = gsEnsureState();
        const frame = g?.activeFrame || "default";
        html = html.replace('class="cf-idcard-plate"', `class="cf-idcard-plate gs-frame-${frame}"`);
      } else {
        html = html.replace('class="cf-idcard-plate"', 'class="cf-idcard-plate" data-is-foreign="1"');
      }
      return html;
    };
    window.cfRenderIdCardPlateHtml._gsHooked = true;
  }

  if (typeof window.cfRenderIdCardModal === "function" && !window.cfRenderIdCardModal._gsHooked) {
    const origIdModal = window.cfRenderIdCardModal;
    window.cfRenderIdCardModal = function() {
      const r = origIdModal.apply(this, arguments);
      gsInjectFrameSelectorIntoIdCard();
      return r;
    };
    window.cfRenderIdCardModal._gsHooked = true;
  }

  if (typeof window.calcCharPower === "function" && !window.calcCharPower._gsReclaimHooked) {
    const origPower = window.calcCharPower;
    const wrapped = function(charId) {
      const base = origPower.apply(this, arguments);
      try {
        const pct = gsCalcReclaimRate().statBonusPct || 0;
        if (pct > 0) return Math.round(base * (1 + pct / 100));
      } catch (_) {}
      return base;
    };
    wrapped._gsReclaimHooked = true;
    window.calcCharPower = wrapped;
  }

  if (typeof window.switchView === "function" && !window.switchView._gsHooked) {
    const origSw = window.switchView;
    window.switchView = function() {
      const r = origSw.apply(this, arguments);
      setTimeout(gsRenderHomeReclaimBar, 80);
      return r;
    };
    window.switchView._gsHooked = true;
  }

  const boot = () => setTimeout(gsRenderHomeReclaimBar, 380);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

window.MF_GOALS = {
  openHubModal: gsOpenHubModal,
  calcReclaimRate: gsCalcReclaimRate,
  countClaimable: gsCountClaimable,
  renderHomeBar: gsRenderHomeReclaimBar
};
window.gsOpenHubModal = gsOpenHubModal;
window.gsRenderHubModal = gsRenderHubModal;
window.gsClaimRoadmapStep = gsClaimRoadmapStep;
window.gsClaimReclaimMilestone = gsClaimReclaimMilestone;
window.gsSetIdCardFrame = gsSetIdCardFrame;

// =========================================================
// 🔒 ロードマップ飛び級防止パッチ（前のSTEPを完走・受取するまで次を受取不可に）
// =========================================================
gsCountClaimable = function() {
  const g = gsEnsureState();
  if (!g) return { roadmap: 0, reclaim: 0, total: 0 };

  const steps = gsBuildRoadmapSteps();
  let roadmap = 0;
  steps.forEach(s => {
    const prevClaimed = s.step === 1 || g.claimedSteps.includes(s.step - 1);
    const done = s.tasks.every(t => t.cur >= t.max);
    if (prevClaimed && done && !g.claimedSteps.includes(s.step)) roadmap += 1;
  });

  const rec = gsCalcReclaimRate();
  let reclaim = 0;
  GS_RECLAIM_MILESTONES.forEach(m => {
    if (rec.pct >= m.pct && !g.claimedReclaim.includes(m.pct)) reclaim += 1;
  });

  return { roadmap, reclaim, total: roadmap + reclaim };
};

gsClaimRoadmapStep = function(stepNum) {
  const g = gsEnsureState();
  if (!g || g.claimedSteps.includes(stepNum)) return;
  if (stepNum > 1 && !g.claimedSteps.includes(stepNum - 1)) {
    showToast(`🔒 先に STEP ${stepNum - 1} を完走・受取してください`);
    return;
  }
  const step = gsBuildRoadmapSteps().find(s => s.step === stepNum);
  if (!step || !step.tasks.every(t => t.cur >= t.max)) {
    showToast("すべての条件を達成すると受け取れます");
    return;
  }

  const rw = step.reward;
  g.claimedSteps.push(stepNum);
  if (rw.gems) state.gems = Number(state.gems || 0) + rw.gems;
  if (rw.books) state.expBooks = Number(state.expBooks || 0) + rw.books;
  if (rw.credits) state.credits = Number(state.credits || 0) + rw.credits;
  if (rw.cores) state.cores = Number(state.cores || 0) + rw.cores;
  if (rw.tickets) state.cardTickets = Number(state.cardTickets || 0) + rw.tickets;
  if (rw.crests) state.arcCrests = Number(state.arcCrests || 0) + rw.crests;
  if (rw.title) gsGrantTitle(rw.title);
  if (rw.frameId && !g.unlockedFrames.includes(rw.frameId)) {
    g.unlockedFrames.push(rw.frameId);
    g.activeFrame = rw.frameId;
  }

  saveGame();
  playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  gsRenderHomeReclaimBar();
  gsRenderHubModal();
  showToast(`🧭 ${step.title} 達成報酬を受取！（IDカード『${rw.frameName}』解放＆装備！）`);
};

const _origGsRenderHubModal = gsRenderHubModal;
gsRenderHubModal = function() {
  _origGsRenderHubModal();
  if (gsActiveHubTab !== "roadmap") return;
  const modal = document.getElementById("modal-gs-hub");
  const g = gsEnsureState();
  if (!modal || !g) return;

  const steps = gsBuildRoadmapSteps();
  const cards = modal.querySelectorAll(".gs-step-card");
  steps.forEach((s, idx) => {
    const card = cards[idx];
    if (!card) return;
    const claimed = g.claimedSteps.includes(s.step);
    const prevClaimed = s.step === 1 || g.claimedSteps.includes(s.step - 1);
    const allDone = s.tasks.every(t => t.cur >= t.max);
    if (!claimed && !prevClaimed) {
      card.classList.remove("is-ready");
      const btn = card.querySelector("button");
      if (btn) {
        btn.disabled = true;
        btn.classList.remove("btn-accent2");
        btn.textContent = allDone
          ? `🔒 STEP ${s.step - 1} 完走後に受取可能`
          : `🔒 STEP ${s.step - 1} 完走後に解放`;
      }
    }
  });
};

window.MF_GOALS.countClaimable = gsCountClaimable;
window.gsClaimRoadmapStep = gsClaimRoadmapStep;
window.gsRenderHubModal = gsRenderHubModal;
