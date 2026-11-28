// =========================================================
// 📋 任務（ミッション）未反映バグ全修正 ＆ バリエーション大幅拡充パッチ
//   ・gacha_overhaul.js のスカウト（隊員／カード）を確実に任務へ反映
//   ・育成周回／料理／強化／クラフト／部位破壊／元素反応／3連チェイン等を連動
//   ・デイリー＆ウィークリー任務のバリエーションを追加
// =========================================================

function mpSafeAddProgress(type, amount = 1) {
  const n = Math.max(1, Number(amount || 1));
  try {
    if (typeof addMissionProgress === "function") {
      addMissionProgress(type, n);
      return;
    }
  } catch (_) {}

  // 万一 addMissionProgress が見つからない場合の直接加算フォールバック
  if (typeof state === "undefined" || !state) return;
  state.missions = state.missions || { dailyProg: {}, weeklyProg: {} };
  state.missions.dailyProg = state.missions.dailyProg || {};
  state.missions.weeklyProg = state.missions.weeklyProg || {};
  state.missions.dailyProg[type] = Number(state.missions.dailyProg[type] || 0) + n;
  state.missions.weeklyProg[type] = Number(state.missions.weeklyProg[type] || 0) + n;
  if (typeof saveGame === "function") saveGame();
}

// 既存ミッション配列（DAILY_MISSIONS / WEEKLY_MISSIONS）のキー形式を自動判別して安全に追加
function mpMakeCompatibleMission(sample, spec) {
  const obj = {
    id: spec.id,
    type: spec.type
  };

  // タイトル・名称キーを既存に合わせる
  if (sample && "name" in sample) obj.name = spec.title;
  if (sample && "label" in sample) obj.label = spec.title;
  if (sample && "text" in sample) obj.text = spec.title;
  obj.title = spec.title;
  if (sample && "desc" in sample) obj.desc = spec.desc || spec.title;
  if (sample && "icon" in sample) obj.icon = spec.icon;

  // 目標数キーを既存に合わせる
  if (sample && "max" in sample) obj.max = spec.target;
  if (sample && "goal" in sample) obj.goal = spec.target;
  if (sample && "req" in sample) obj.req = spec.target;
  obj.target = spec.target;

  // 報酬フォーマットを既存に合わせる
  if (sample && typeof sample.reward === "number") {
    obj.reward = spec.gems;
  } else if (sample && typeof sample.gems === "number" && !("reward" in sample)) {
    obj.gems = spec.gems;
    if ("credits" in sample) obj.credits = spec.credits || 0;
    if ("books" in sample) obj.books = spec.books || 0;
  } else {
    obj.reward = {
      gems: spec.gems,
      credits: spec.credits || 2000,
      books: spec.books || 4,
      tickets: spec.tickets || 0
    };
  }
  return obj;
}

function mpInjectExpandedMissions() {
  const extraDaily = [
    { id: "d_cook_1",      type: "cook",       icon: "🍳", title: "キャンプ飯を 1回 調理する",                  target: 1,  gems: 40,  credits: 2500,  books: 4 },
    { id: "d_upgrade_1",   type: "upgrade",    icon: "⬆️", title: "隊員のレベル強化またはスキル解放を 1回行う",  target: 1,  gems: 40,  credits: 2500,  books: 4 },
    { id: "d_card_pack_1", type: "card_scout", icon: "🃏", title: "戦術カードパックを 1回 開封する",            target: 1,  gems: 45,  credits: 3000,  books: 5 },
    { id: "d_manual_1",    type: "manual_win", icon: "🎮", title: "手動操作でバトルに 1回 勝利する",            target: 1,  gems: 50,  credits: 3500,  books: 6 },
    { id: "d_react_3",     type: "reaction",   icon: "⚡", title: "バトルで元素反応を 3回 発動する",            target: 3,  gems: 50,  credits: 3500,  books: 6 },
    { id: "d_chain3_2",    type: "chain3",     icon: "🔥", title: "バトルで3連チェインを 2回 発動する",         target: 2,  gems: 50,  credits: 3500,  books: 6 }
  ];

  const extraWeekly = [
    { id: "w_boss_5",      type: "boss_win",   icon: "👑", title: "ストーリーボス討伐で 5回 勝利する",          target: 5,  gems: 220, credits: 18000, books: 20, tickets: 1 },
    { id: "w_part_5",      type: "part_break", icon: "💥", title: "バトルで部位破壊を累計 5回 達成する",        target: 5,  gems: 200, credits: 16000, books: 18, tickets: 1 },
    { id: "w_react_15",    type: "reaction",   icon: "⚡", title: "元素反応を累計 15回 発動する",               target: 15, gems: 180, credits: 15000, books: 16, tickets: 1 },
    { id: "w_chain3_10",   type: "chain3",     icon: "🔥", title: "3連チェインを累計 10回 発動する",            target: 10, gems: 180, credits: 15000, books: 16, tickets: 1 },
    { id: "w_raid_2",      type: "raid",       icon: "☄️", title: "融光レイドに 2回 挑戦する",                  target: 2,  gems: 200, credits: 16000, books: 18, tickets: 1 },
    { id: "w_cook_3",      type: "cook",       icon: "🍳", title: "キャンプ飯を累計 3回 調理する",              target: 3,  gems: 150, credits: 12000, books: 14, tickets: 1 },
    { id: "w_craft_2",     type: "craft",      icon: "🔨", title: "クラフトまたは究極鍛造を 2回 行う",          target: 2,  gems: 160, credits: 14000, books: 15, tickets: 1 }
  ];

  try {
    if (typeof DAILY_MISSIONS !== "undefined" && Array.isArray(DAILY_MISSIONS)) {
      const sample = DAILY_MISSIONS[0] || null;
      extraDaily.forEach(spec => {
        if (!DAILY_MISSIONS.some(m => m && m.id === spec.id)) {
          DAILY_MISSIONS.push(mpMakeCompatibleMission(sample, spec));
        }
      });
    }
  } catch (_) {}

  try {
    if (typeof WEEKLY_MISSIONS !== "undefined" && Array.isArray(WEEKLY_MISSIONS)) {
      const sample = WEEKLY_MISSIONS[0] || null;
      extraWeekly.forEach(spec => {
        if (!WEEKLY_MISSIONS.some(m => m && m.id === spec.id)) {
          WEEKLY_MISSIONS.push(mpMakeCompatibleMission(sample, spec));
        }
      });
    }
  } catch (_) {}
}

(function installMissionPatchHooks() {
  mpInjectExpandedMissions();

  // 1. 隊員スカウト（gacha_overhaul.js）の確実な反映
  if (typeof window.goExecCharScout === "function" && !window.goExecCharScout._mpHooked) {
    const origCharScout = window.goExecCharScout;
    window.goExecCharScout = function(mode, count) {
      const beforeGems = Number(state?.gems || 0);
      const beforeOwned = (state?.ownedChars || []).length;
      const beforeDupes = JSON.stringify(state?.charDupes || {});
      const beforeMem = JSON.stringify(state?.charMemories || {});
      const r = origCharScout.apply(this, arguments);
      const changed =
        Number(state?.gems || 0) < beforeGems ||
        (state?.ownedChars || []).length !== beforeOwned ||
        JSON.stringify(state?.charDupes || {}) !== beforeDupes ||
        JSON.stringify(state?.charMemories || {}) !== beforeMem;
      if (changed) {
        const n = Math.max(1, Number(count || 1));
        mpSafeAddProgress("scout", n);
        mpSafeAddProgress("gacha", n);
        mpSafeAddProgress("char_scout", n);
      }
      return r;
    };
    window.goExecCharScout._mpHooked = true;
  }

  // 2. 戦術カードスカウト（gacha_overhaul.js）の確実な反映
  if (typeof window.goExecCardScout === "function" && !window.goExecCardScout._mpHooked) {
    const origCardScout = window.goExecCardScout;
    window.goExecCardScout = function(count) {
      const beforeTk = Number(state?.cardTickets || 0);
      const beforeGems = Number(state?.gems || 0);
      const beforeCards = JSON.stringify(state?.ownedCards || {});
      const r = origCardScout.apply(this, arguments);
      const changed =
        Number(state?.cardTickets || 0) < beforeTk ||
        Number(state?.gems || 0) < beforeGems ||
        JSON.stringify(state?.ownedCards || {}) !== beforeCards;
      if (changed) {
        const n = Math.max(1, Number(count || 1));
        mpSafeAddProgress("scout", n);
        mpSafeAddProgress("gacha", n);
        mpSafeAddProgress("card_scout", n);
      }
      return r;
    };
    window.goExecCardScout._mpHooked = true;
  }

  // 3. バトル勝利（手動・ボス・部位破壊・元素反応・3連チェイン）を確実に反映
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
      const beforeEn = Number(state?.en || 0);
      const r = origSweep.apply(this, arguments);
      if (Number(state?.en || 0) < beforeEn) {
        mpSafeAddProgress("battle", 1);
      }
      return r;
    };
    window.sweepGrowthQuestOnce._mpHooked = true;
  }

  // 5. 融光レイド → raid 任務へ反映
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

  // 6. キャンプ回収・料理・クラフト・究極鍛造・隊員強化・物語
  if (typeof window.collectCampOutput === "function" && !window.collectCampOutput._mpHooked) {
    const origCamp = window.collectCampOutput;
    window.collectCampOutput = function() {
      const before = Number(state?.camp?.lastCollectTime || 0);
      const r = origCamp.apply(this, arguments);
      if (Number(state?.camp?.lastCollectTime || 0) !== before) {
        mpSafeAddProgress("camp", 1);
      }
      return r;
    };
    window.collectCampOutput._mpHooked = true;
  }

  if (typeof window.stopCookingGame === "function" && !window.stopCookingGame._mpHooked) {
    const origCook = window.stopCookingGame;
    window.stopCookingGame = function() {
      const r = origCook.apply(this, arguments);
      mpSafeAddProgress("cook", 1);
      return r;
    };
    window.stopCookingGame._mpHooked = true;
  }

  if (typeof window.craftItem === "function" && !window.craftItem._mpHooked) {
    const origCraft = window.craftItem;
    window.craftItem = function() {
      const beforeCr = Number(state?.credits || 0);
      const r = origCraft.apply(this, arguments);
      if (Number(state?.credits || 0) < beforeCr) mpSafeAddProgress("craft", 1);
      return r;
    };
    window.craftItem._mpHooked = true;
  }

  if (typeof window.gafForgeItem === "function" && !window.gafForgeItem._mpHooked) {
    const origForge = window.gafForgeItem;
    window.gafForgeItem = function() {
      const beforeCr = Number(state?.credits || 0);
      const r = origForge.apply(this, arguments);
      if (Number(state?.credits || 0) < beforeCr) mpSafeAddProgress("craft", 1);
      return r;
    };
    window.gafForgeItem._mpHooked = true;
  }

  ["levelUpCharacter", "unlockSkillNode", "attemptAscensionTrial"].forEach(fnName => {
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

  const boot = () => setTimeout(mpInjectExpandedMissions, 100);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
