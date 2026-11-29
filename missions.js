let currentMissionTab = "daily";

const DAILY_MISSIONS = [
  { id: "d_login",  title: "前線キャンプへログイン",      type: "login",  target: 1, reward: { tickets: 2, gems: 20 } },
  { id: "d_btl1",   title: "霧獣を1体討伐する",           type: "battle", target: 1, reward: { tickets: 2, credits: 3000 } },
  { id: "d_btl3",   title: "霧獣を3体討伐する",           type: "battle", target: 3, reward: { gems: 30, books: 8 } },
  { id: "d_part1",  title: "部位破壊を1回達成する",       type: "part",   target: 1, reward: { tickets: 2, cores: 2 } },
  { id: "d_scout1", title: "スカウトを1回引く",           type: "scout",  target: 1, reward: { tickets: 2, gems: 15 } },
  { id: "d_camp1",  title: "キャンプ回収か料理を1回行う", type: "camp",   target: 1, reward: { credits: 3500, books: 6 } }
];

// 1日では完了できない複数日プレイ型の本格ウィークリー任務（全6種）
const WEEKLY_MISSIONS = [
  { id: "w_days3",  title: "今週3日間ログインする",                 type: "login_days", target: 3,  reward: { gems: 50, tickets: 3 } },
  { id: "w_days5",  title: "今週5日間ログインする",                 type: "login_days", target: 5,  reward: { gems: 100, tickets: 5 } },
  { id: "w_daily3", title: "デイリー任務を4個以上達成（計3日分）",  type: "daily_days", target: 3,  reward: { gems: 100, books: 30 } },
  { id: "w_camp3",  title: "異なる3日間でキャンプ回収か料理を行う", type: "camp_days",  target: 3,  reward: { credits: 25000, tickets: 4 } },
  { id: "w_btl30",  title: "霧獣を累計30体討伐する",                type: "battle",     target: 30, reward: { gems: 120, tickets: 6 } },
  { id: "w_part10", title: "部位破壊を累計10回達成する",            type: "part",       target: 10, reward: { cores: 14, tickets: 5 } }
];

const DAILY_MILESTONES = [
  { count: 3,  reward: { gems: 20 },             label: "3個達成" },
  { count: 8,  reward: { gems: 40 },             label: "8個達成" },
  { count: 12, reward: { gems: 100, tickets: 2 }, label: "全12個達成" }
];

const WEEKLY_MILESTONES = [
  { count: 4,  reward: { gems: 50 },             label: "4個達成" },
  { count: 8,  reward: { gems: 100 },            label: "8個達成" },
  { count: 13, reward: { gems: 200, tickets: 5 }, label: "全13個達成" }
];

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getWeekKey() {
  const d = new Date();
  const oneJan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - oneJan) / 86400000) + oneJan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

function syncMissions() {
  state.missions = state.missions || {};
  const today = getTodayKey();
  const week = getWeekKey();

  if (state.missions.dailyKey !== today) {
    state.missions.dailyKey = today;
    state.missions.dailyProg = { login: 1, battle: 0, part: 0, scout: 0, camp: 0, card_scout: 0 };
    state.missions.dailyClaimed = [];
    state.missions.dailyMsClaimed = [];
  }
  if (state.missions.weeklyKey !== week) {
    state.missions.weeklyKey = week;
    state.missions.weeklyProg = { battle: 0, part: 0, scout: 0, camp: 0, login_days: 0, daily_days: 0, camp_days: 0 };
    state.missions.weeklyLoginDates = [];
    state.missions.weeklyCampDates = [];
    state.missions.weeklyDailyCompDates = [];
    state.missions.weeklyClaimed = [];
    state.missions.weeklyMsClaimed = [];
  }

  state.missions.dailyMsClaimed = state.missions.dailyMsClaimed || [];
  state.missions.weeklyMsClaimed = state.missions.weeklyMsClaimed || [];
  state.missions.weeklyLoginDates = state.missions.weeklyLoginDates || [];
  state.missions.weeklyCampDates = state.missions.weeklyCampDates || [];
  state.missions.weeklyDailyCompDates = state.missions.weeklyDailyCompDates || [];

  if (!state.missions.weeklyLoginDates.includes(today)) {
    state.missions.weeklyLoginDates.push(today);
  }
  state.missions.weeklyProg.login_days = state.missions.weeklyLoginDates.length;

  if (countCompletedMissions(true) >= 4 && !state.missions.weeklyDailyCompDates.includes(today)) {
    state.missions.weeklyDailyCompDates.push(today);
  }
  state.missions.weeklyProg.daily_days = state.missions.weeklyDailyCompDates.length;
  state.missions.weeklyProg.camp_days = state.missions.weeklyCampDates.length;

  updateMissionBadges();
}

function addMissionProgress(type, amount = 1) {
  if (!state || amount <= 0) return;
  syncMissions();
  const today = getTodayKey();
  state.missions.dailyProg[type] = (state.missions.dailyProg[type] || 0) + amount;
  state.missions.weeklyProg[type] = (state.missions.weeklyProg[type] || 0) + amount;

  if (type === "camp" && !state.missions.weeklyCampDates.includes(today)) {
    state.missions.weeklyCampDates.push(today);
    state.missions.weeklyProg.camp_days = state.missions.weeklyCampDates.length;
  }
  if (countCompletedMissions(true) >= 4 && !state.missions.weeklyDailyCompDates.includes(today)) {
    state.missions.weeklyDailyCompDates.push(today);
    state.missions.weeklyProg.daily_days = state.missions.weeklyDailyCompDates.length;
  }

  saveGame();
  updateMissionBadges();
}

function countCompletedMissions(isDaily) {
  const list = isDaily ? DAILY_MISSIONS : WEEKLY_MISSIONS;
  const prog = isDaily ? (state.missions?.dailyProg || {}) : (state.missions?.weeklyProg || {});
  return list.filter(m => (prog[m.type] || 0) >= m.target).length;
}

function getUnclaimedMissionCount() {
  if (!state?.missions) return 0;
  let cnt = 0;
  DAILY_MISSIONS.forEach(m => {
    if ((state.missions.dailyProg?.[m.type] || 0) >= m.target && !(state.missions.dailyClaimed || []).includes(m.id)) cnt += 1;
  });
  WEEKLY_MISSIONS.forEach(m => {
    if ((state.missions.weeklyProg?.[m.type] || 0) >= m.target && !(state.missions.weeklyClaimed || []).includes(m.id)) cnt += 1;
  });
  const dComp = countCompletedMissions(true);
  const wComp = countCompletedMissions(false);
  DAILY_MILESTONES.forEach(ms => { if (dComp >= ms.count && !(state.missions.dailyMsClaimed || []).includes(ms.count)) cnt += 1; });
  WEEKLY_MILESTONES.forEach(ms => { if (wComp >= ms.count && !(state.missions.weeklyMsClaimed || []).includes(ms.count)) cnt += 1; });
  return cnt;
}

function updateMissionBadges() {
  const cnt = getUnclaimedMissionCount();
  const badge = document.getElementById("home-mission-badge");
  if (badge) {
    badge.style.display = cnt > 0 ? "inline-block" : "none";
    badge.textContent = cnt > 9 ? "9+" : `${cnt}件`;
  }
  if (typeof updateTabletBadge === "function") updateTabletBadge();
}

function formatMissionReward(rw) {
  const p = [];
  if (rw.gems) p.push(`💎${rw.gems}`);
  if (rw.tickets) p.push(`🎟️パック券×${rw.tickets}`);
  if (rw.credits) p.push(`🪙${rw.credits.toLocaleString()}`);
  if (rw.books) p.push(`📘記録×${rw.books}`);
  if (rw.cores) p.push(`💠コア×${rw.cores}`);
  return p.join(" / ");
}

function applyMissionReward(rw) {
  if (rw.tickets) state.cardTickets = (state.cardTickets || 0) + rw.tickets;
  if (rw.gems) state.gems += rw.gems;
  if (rw.credits) state.credits += rw.credits;
  if (rw.books) state.expBooks = (state.expBooks || 0) + rw.books;
  if (rw.cores) state.cores = (state.cores || 0) + rw.cores;
}

function renderMissionView() {
  renderTopBar();
  syncMissions();

  document.getElementById("ms-tab-daily").className = `select-chip ${currentMissionTab === "daily" ? "selected" : ""}`;
  document.getElementById("ms-tab-weekly").className = `select-chip ${currentMissionTab === "weekly" ? "selected" : ""}`;

  const isDaily = currentMissionTab === "daily";
  const list = isDaily ? DAILY_MISSIONS : WEEKLY_MISSIONS;
  const prog = isDaily ? state.missions.dailyProg : state.missions.weeklyProg;
  const claimed = isDaily ? state.missions.dailyClaimed : state.missions.weeklyClaimed;
  const msList = isDaily ? DAILY_MILESTONES : WEEKLY_MILESTONES;
  const msClaimed = isDaily ? state.missions.dailyMsClaimed : state.missions.weeklyMsClaimed;
  const compCnt = countCompletedMissions(isDaily);
  const pctTotal = Math.round((compCnt / list.length) * 100);

  document.getElementById("ms-reset-note").textContent = isDaily
    ? `📅 デイリー任務（毎日0時更新：${state.missions.dailyKey}）`
    : `🗓️ ウィークリー任務（複数日プレイで達成・毎週更新：${state.missions.weeklyKey}）`;

  const milestoneHtml = `
    <div class="card" style="padding:10px; margin-bottom:10px; background:linear-gradient(135deg, rgba(255,208,0,0.14), rgba(139,70,232,0.12)); border-color:#ffd000;">
      <div class="top-row" style="margin-bottom:4px;">
        <strong style="font-size:12px;">💎 任務達成数ボーナス（${compCnt} / ${list.length}個 達成）</strong>
      </div>
      <div class="gauge-bar" style="height:8px; margin-bottom:8px;">
        <div style="background:linear-gradient(90deg, #18b88a, #ffd000); width:${pctTotal}%;"></div>
      </div>
      <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px;">
        ${msList.map(ms => {
          const done = msClaimed.includes(ms.count);
          const ready = compCnt >= ms.count && !done;
          return `
            <button class="btn-xs ${ready ? "btn-accent2" : ""}" style="padding:6px 4px; display:flex; flex-direction:column; align-items:center; gap:2px; opacity:${done ? 0.55 : 1};"
                    ${ready ? `onclick="claimMissionMilestone(${ms.count}, ${isDaily})"` : "disabled"}>
              <span style="font-size:9.5px;">${done ? "✓受取済" : (ready ? "🎁タップ受取" : ms.label)}</span>
              <strong style="font-size:10px;">${formatMissionReward(ms.reward)}</strong>
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `;

  const listHtml = list.map(m => {
    const cur = Math.min(m.target, prog[m.type] || 0);
    const done = claimed.includes(m.id);
    const ready = cur >= m.target && !done;
    const pct = Math.round((cur / m.target) * 100);
    return `
      <div class="card" style="padding:10px; margin-bottom:7px; opacity:${done ? 0.6 : 1};">
        <div class="top-row">
          <strong style="font-size:12.5px;">${escapeHtml(m.title)}</strong>
          <span style="font-size:11px; font-weight:900;">${cur} / ${m.target}</span>
        </div>
        <div class="gauge-bar" style="height:6px; margin:5px 0;"><div style="background:${ready ? "#ff7b39" : "var(--accent)"}; width:${pct}%;"></div></div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:5px;">
          <span style="font-size:10.5px; font-weight:900; color:var(--accent);">${formatMissionReward(m.reward)}</span>
          ${done
            ? `<span class="tag" style="background:#18b88a; color:#fff;">受取済</span>`
            : (ready
                ? `<button class="btn-xs btn-accent2" onclick="claimSingleMission('${m.id}', ${isDaily})">受け取る</button>`
                : `<span class="tag" style="opacity:0.65;">進行中</span>`)}
        </div>
      </div>
    `;
  }).join("");

  document.getElementById("ms-list").innerHTML = milestoneHtml + listHtml;
}

function claimMissionMilestone(targetCount, isDaily) {
  syncMissions();
  const msList = isDaily ? DAILY_MILESTONES : WEEKLY_MILESTONES;
  const msClaimed = isDaily ? state.missions.dailyMsClaimed : state.missions.weeklyMsClaimed;
  const ms = msList.find(x => x.count === targetCount);
  if (!ms || msClaimed.includes(targetCount) || countCompletedMissions(isDaily) < targetCount) return;

  msClaimed.push(targetCount);
  applyMissionReward(ms.reward);
  saveGame(); playSfx("gift");
  updateMissionBadges();
  renderMissionView();
  showToast(`💎 ${ms.label}ボーナス受取！${formatMissionReward(ms.reward)}`);
}

function claimSingleMission(id, isDaily) {
  syncMissions();
  const list = isDaily ? DAILY_MISSIONS : WEEKLY_MISSIONS;
  const prog = isDaily ? state.missions.dailyProg : state.missions.weeklyProg;
  const claimed = isDaily ? state.missions.dailyClaimed : state.missions.weeklyClaimed;
  const m = list.find(x => x.id === id);
  if (!m || claimed.includes(id) || (prog[m.type] || 0) < m.target) return;

  claimed.push(id);
  applyMissionReward(m.reward);
  saveGame(); playSfx("gift");
  updateMissionBadges();
  renderMissionView();
  showToast(`📋 任務達成！${formatMissionReward(m.reward)}`);
}

function claimAllMissions() {
  syncMissions();
  let count = 0;
  [
    { list: DAILY_MISSIONS, prog: state.missions.dailyProg, claimed: state.missions.dailyClaimed, msList: DAILY_MILESTONES, msClaimed: state.missions.dailyMsClaimed, isDaily: true },
    { list: WEEKLY_MISSIONS, prog: state.missions.weeklyProg, claimed: state.missions.weeklyClaimed, msList: WEEKLY_MILESTONES, msClaimed: state.missions.weeklyMsClaimed, isDaily: false }
  ].forEach(g => {
    g.list.forEach(m => {
      if ((g.prog[m.type] || 0) >= m.target && !g.claimed.includes(m.id)) {
        g.claimed.push(m.id); applyMissionReward(m.reward); count += 1;
      }
    });
    const comp = countCompletedMissions(g.isDaily);
    g.msList.forEach(ms => {
      if (comp >= ms.count && !g.msClaimed.includes(ms.count)) {
        g.msClaimed.push(ms.count); applyMissionReward(ms.reward); count += 1;
      }
    });
  });

  if (count === 0) { showToast("受け取れる達成済み報酬はありません"); return; }
  saveGame(); playSfx("gift");
  updateMissionBadges();
  renderMissionView();
  showToast(`🎉 任務＆達成数ボーナス計 ${count}件を一括受取しました！`);
}

// =========================================================
// 📋 任務（ミッション）未反映バグ全修正 ＆ 遅延再フック対応パッチ
// =========================================================
function mpSafeAddProgress(type, amount = 1) {
  const n = Math.max(1, Number(amount || 1));
  try {
    if (typeof addMissionProgress === "function") {
      addMissionProgress(type, n);
      return;
    }
  } catch (_) {}

  if (typeof state === "undefined" || !state) return;
  state.missions = state.missions || { dailyProg: {}, weeklyProg: {} };
  state.missions.dailyProg = state.missions.dailyProg || {};
  state.missions.weeklyProg = state.missions.weeklyProg || {};
  state.missions.dailyProg[type] = Number(state.missions.dailyProg[type] || 0) + n;
  state.missions.weeklyProg[type] = Number(state.missions.weeklyProg[type] || 0) + n;
  if (typeof saveGame === "function") saveGame();
}

function mpMakeCompatibleMission(sample, spec) {
  const obj = { id: spec.id, type: spec.type, title: spec.title, target: spec.target };
  if (sample && "name" in sample) obj.name = spec.title;
  if (sample && "label" in sample) obj.label = spec.title;
  if (sample && "text" in sample) obj.text = spec.title;
  if (sample && "desc" in sample) obj.desc = spec.desc || spec.title;
  if (sample && "icon" in sample) obj.icon = spec.icon;
  if (sample && "max" in sample) obj.max = spec.target;
  if (sample && "goal" in sample) obj.goal = spec.target;
  if (sample && "req" in sample) obj.req = spec.target;
  obj.reward = {
    gems: spec.gems,
    credits: spec.credits || 2000,
    books: spec.books || 4,
    tickets: spec.tickets || 0
  };
  return obj;
}

function mpInjectExpandedMissions() {
  const extraDaily = [
    { id: "d_cook_1",      type: "cook",       icon: "🍳", title: "キャンプ飯を 1回 調理する",                  target: 1,  gems: 10, credits: 2500, books: 4 },
    { id: "d_upgrade_1",   type: "upgrade",    icon: "⬆️", title: "隊員のレベル強化またはスキル解放を 1回行う",  target: 1,  gems: 10, credits: 2500, books: 4 },
    { id: "d_card_pack_1", type: "card_scout", icon: "🃏", title: "戦術カードパックを 1回 開封する",            target: 1,  gems: 15, credits: 3000, books: 5 },
    { id: "d_manual_1",    type: "manual_win", icon: "🎮", title: "手動操作でバトルに 1回 勝利する",            target: 1,  gems: 20, credits: 3500, books: 6 },
    { id: "d_react_3",     type: "reaction",   icon: "⚡", title: "バトルで元素反応を 3回 発動する",            target: 3,  gems: 20, credits: 3500, books: 6 },
    { id: "d_chain3_2",    type: "chain3",     icon: "🔥", title: "バトルで3連チェインを 2回 発動する",         target: 2,  gems: 20, credits: 3500, books: 6 }
  ];

  const extraWeekly = [
    { id: "w_boss_5",      type: "boss_win",   icon: "👑", title: "ストーリーボス討伐で 5回 勝利する",          target: 5,  gems: 60, credits: 8000,  books: 20, tickets: 1 },
    { id: "w_part_5",      type: "part_break", icon: "💥", title: "バトルで部位破壊を累計 5回 達成する",        target: 5,  gems: 60, credits: 8000,  books: 18, tickets: 1 },
    { id: "w_react_15",    type: "reaction",   icon: "⚡", title: "元素反応を累計 15回 発動する",               target: 15, gems: 50, credits: 10000, books: 16, tickets: 1 },
    { id: "w_chain3_10",   type: "chain3",     icon: "🔥", title: "3連チェインを累計 10回 発動する",            target: 10, gems: 60, credits: 10000, books: 16, tickets: 1 },
    { id: "w_raid_2",      type: "raid",       icon: "☄️", title: "融光レイドに 2回 挑戦する",                  target: 2,  gems: 80, credits: 8000,  books: 18, tickets: 1 },
    { id: "w_cook_3",      type: "cook",       icon: "🍳", title: "キャンプ飯を累計 3回 調理する",              target: 3,  gems: 60, credits: 6000,  books: 14, tickets: 1 },
    { id: "w_craft_2",     type: "craft",      icon: "🔨", title: "クラフトまたは究極鍛造を 2回 行う",          target: 2,  gems: 50, credits: 8000,  books: 15, tickets: 1 }
  ];

  const dSample = DAILY_MISSIONS[0] || null;
  extraDaily.forEach(spec => {
    if (!DAILY_MISSIONS.some(m => m && m.id === spec.id)) {
      DAILY_MISSIONS.push(mpMakeCompatibleMission(dSample, spec));
    }
  });
  const wSample = WEEKLY_MISSIONS[0] || null;
  extraWeekly.forEach(spec => {
    if (!WEEKLY_MISSIONS.some(m => m && m.id === spec.id)) {
      WEEKLY_MISSIONS.push(mpMakeCompatibleMission(wSample, spec));
    }
  });
}

function mpSnapshotScoutState() {
  return {
    gems: Number(state?.gems || 0),
    tickets: Number(state?.cardTickets || 0),
    crests: Number(state?.arcCrests || 0),
    pity: Number(state?.pity || state?.gachaPity || 0),
    ownedLen: (state?.ownedChars || []).length,
    dupes: JSON.stringify(state?.charDupes || {}),
    mem: JSON.stringify(state?.charMemories || {}),
    cards: JSON.stringify(state?.ownedCards || {}),
    copies: JSON.stringify(state?.cardCopies || {})
  };
}

function mpHasScoutChanged(before) {
  const after = mpSnapshotScoutState();
  return (
    after.gems !== before.gems ||
    after.tickets !== before.tickets ||
    after.crests !== before.crests ||
    after.pity !== before.pity ||
    after.ownedLen !== before.ownedLen ||
    after.dupes !== before.dupes ||
    after.mem !== before.mem ||
    after.cards !== before.cards ||
    after.copies !== before.copies
  );
}

// 後から読み込まれる gacha_overhaul.js 等も含めて確実にフックを張る（冪等）
function mpAttachAllMissionHooks() {
  mpInjectExpandedMissions();

  // 1. 隊員スカウト全候補関数（gacha_overhaul.js / gacha.js / ur_rank_overhaul.js）
  ["goExecCharScout", "pullGacha", "execGacha", "doGacha", "runGacha"].forEach(fnName => {
    if (typeof window[fnName] === "function" && !window[fnName]._mpHooked) {
      const orig = window[fnName];
      const wrapped = function() {
        const before = mpSnapshotScoutState();
        const r = orig.apply(this, arguments);
        if (mpHasScoutChanged(before)) {
          const numArg = Array.from(arguments).reverse().find(a => typeof a === "number" && a >= 1);
          const n = Math.max(1, Number(numArg || 1));
          mpSafeAddProgress("scout", n);
          mpSafeAddProgress("gacha", n);
          mpSafeAddProgress("char_scout", n);
        }
        return r;
      };
      wrapped._mpHooked = true;
      window[fnName] = wrapped;
    }
  });

  // 2. 戦術カードパック全候補関数
  ["goExecCardScout", "pullCardPack", "openCardPack", "drawCardPack", "execCardPack", "pullTacticPack"].forEach(fnName => {
    if (typeof window[fnName] === "function" && !window[fnName]._mpHooked) {
      const orig = window[fnName];
      const wrapped = function() {
        const before = mpSnapshotScoutState();
        const r = orig.apply(this, arguments);
        if (mpHasScoutChanged(before)) {
          const numArg = Array.from(arguments).reverse().find(a => typeof a === "number" && a >= 1);
          const n = Math.max(1, Number(numArg || 1));
          mpSafeAddProgress("card_scout", n);
          mpSafeAddProgress("scout", n);
          mpSafeAddProgress("gacha", n);
        }
        return r;
      };
      wrapped._mpHooked = true;
      window[fnName] = wrapped;
    }
  });

  // 3. バトル勝利（手動・ボス・部位破壊・元素反応・3連チェイン）
  if (typeof window.finishBattle === "function" && !window.finishBattle._mpHooked) {
    const origFinish = window.finishBattle;
    window.finishBattle = function(isWin) {
      const snap = (isWin && typeof btl !== "undefined" && btl && !btl.finished)
        ? {
            isManual: !btl.usedAuto,
            isBoss: !!(btl.isBoss || btl.ctx?.isTieredHunt || !btl.ctx),
            reactions: Number(btl.stats?.reactions || 0),
            chains3: Number(btl.stats?.chains3 || 0),
            partBreaks: Number(btl.stats?.partBreaks || 0)
          }
        : null;
      const r = origFinish.apply(this, arguments);
      if (snap) {
        if (snap.isManual) mpSafeAddProgress("manual_win", 1);
        if (snap.isBoss) mpSafeAddProgress("boss_win", 1);
        if (snap.reactions > 0) mpSafeAddProgress("reaction", snap.reactions);
        if (snap.chains3 > 0) mpSafeAddProgress("chain3", snap.chains3);
        if (snap.partBreaks > 0) mpSafeAddProgress("part_break", snap.partBreaks);
      }
      return r;
    };
    window.finishBattle._mpHooked = true;
  }

  // 4. 育成クエスト1周周回 → バトル回数にも反映
  if (typeof window.sweepGrowthQuestOnce === "function" && !window.sweepGrowthQuestOnce._mpHooked) {
    const origSweep = window.sweepGrowthQuestOnce;
    window.sweepGrowthQuestOnce = function() {
      const beforeEn = Number(state?.en || 0) + Number(state?.reserveEn || 0);
      const r = origSweep.apply(this, arguments);
      const afterEn = Number(state?.en || 0) + Number(state?.reserveEn || 0);
      if (afterEn < beforeEn) mpSafeAddProgress("battle", 1);
      return r;
    };
    window.sweepGrowthQuestOnce._mpHooked = true;
  }

  // 5. 融光レイド
  if (typeof window.finishRaidBattle === "function" && !window.finishRaidBattle._mpHooked) {
    const origRaid = window.finishRaidBattle;
    window.finishRaidBattle = function() {
      const valid = typeof btl !== "undefined" && btl && !btl.finished;
      const r = origRaid.apply(this, arguments);
      if (valid) mpSafeAddProgress("raid", 1);
      return r;
    };
    window.finishRaidBattle._mpHooked = true;
  }

  // 6. キャンプ回収・料理・クラフト・究極鍛造・強化・物語
  if (typeof window.collectCampOutput === "function" && !window.collectCampOutput._mpHooked) {
    const origCamp = window.collectCampOutput;
    window.collectCampOutput = function() {
      const before = Number(state?.camp?.lastCollectTime || 0);
      const r = origCamp.apply(this, arguments);
      if (Number(state?.camp?.lastCollectTime || 0) !== before) mpSafeAddProgress("camp", 1);
      return r;
    };
    window.collectCampOutput._mpHooked = true;
  }

  if (typeof window.stopCookingGame === "function" && !window.stopCookingGame._mpHooked) {
    const origCook = window.stopCookingGame;
    window.stopCookingGame = function() {
      const r = origCook.apply(this, arguments);
      mpSafeAddProgress("camp", 1);
      mpSafeAddProgress("cook", 1);
      return r;
    };
    window.stopCookingGame._mpHooked = true;
  }

  ["craftItem", "gafForgeItem"].forEach(fnName => {
    if (typeof window[fnName] === "function" && !window[fnName]._mpHooked) {
      const orig = window[fnName];
      window[fnName] = function() {
        const beforeCr = Number(state?.credits || 0);
        const r = orig.apply(this, arguments);
        if (Number(state?.credits || 0) < beforeCr) mpSafeAddProgress("craft", 1);
        return r;
      };
      window[fnName]._mpHooked = true;
    }
  });

  ["levelUpCharacter", "unlockSkillNode", "attemptAscensionTrial", "ucUpgradeCharLv"].forEach(fnName => {
    if (typeof window[fnName] === "function" && !window[fnName]._mpHooked) {
      const orig = window[fnName];
      window[fnName] = function() {
        const beforeCr = Number(state?.credits || 0);
        const r = orig.apply(this, arguments);
        if (Number(state?.credits || 0) < beforeCr) mpSafeAddProgress("upgrade", 1);
        return r;
      };
      window[fnName]._mpHooked = true;
    }
  });

  if (typeof window.completeStoryChapter === "function" && !window.completeStoryChapter._mpHooked) {
    const origStory = window.completeStoryChapter;
    window.completeStoryChapter = function() {
      const first = origStory.apply(this, arguments);
      if (first) mpSafeAddProgress("story", 1);
      return first;
    };
    window.completeStoryChapter._mpHooked = true;
  }
}

mpAttachAllMissionHooks();
window.addEventListener("DOMContentLoaded", () => {
  mpAttachAllMissionHooks();
  setTimeout(mpAttachAllMissionHooks, 350);
});
window.addEventListener("load", () => {
  mpAttachAllMissionHooks();
  setTimeout(mpAttachAllMissionHooks, 600);
});
