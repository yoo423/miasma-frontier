// =========================================================
// ♾️ 極限作戦・無限拡張パック（endgame_infinite.js）
//   ※既存エンドコンテンツ到達者のみへ段階表示（未到達者には完全非表示）
//   1. 極限レイド：青天井・超越スコア評価（Tier 1〜∞）
//   2. 新モード：🌀 終焉アビス・エンドレスラッシュ（無限ボス連戦）
// =========================================================
(function installEndgameInfinitePack() {
  // ▼ 解放条件
  const UNLOCK_REQ_RAID_DMG = 11000000; // 極限レイド最終隠しランク到達
  const UNLOCK_REQ_TOWER_FLOOR = 100;   // 無限の瘴霧タワー 100F 踏破

  // =========================================================
  // PART 1: 🌌 極限レイド 青天井・超越スコアランク（Tier 1〜∞）
  // =========================================================
  const BEYOND_BASE_DMG = 20000000;
  const BEYOND_STEP_RATIO = 1.55;

  function egEsc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function formatBigNum(n) {
    const v = Math.floor(Number(n || 0));
    if (v >= 1e12) return `${(v / 1e12).toFixed(2)}兆`;
    if (v >= 1e8)  return `${(v / 1e8).toFixed(2)}億`;
    if (v >= 1e4)  return `${(v / 1e4).toFixed(1)}万`;
    return v.toLocaleString();
  }

  function getBeyondThreshold(tier) {
    if (tier <= 0) return 0;
    return Math.round(BEYOND_BASE_DMG * Math.pow(BEYOND_STEP_RATIO, tier - 1));
  }

  function getBeyondTierFromDmg(dmg) {
    const d = Number(dmg || 0);
    if (d < BEYOND_BASE_DMG) return 0;
    return Math.floor(Math.log(d / BEYOND_BASE_DMG) / Math.log(BEYOND_STEP_RATIO)) + 1;
  }

  function getBeyondRankMeta(tier) {
    if (tier <= 0) return { tier: 0, name: "未到達", icon: "☄️", color: "#94a3b8" };
    if (tier < 10) return { tier, name: `BEYOND-${tier}`,      icon: "🌌", color: "#c084fc" };
    if (tier < 20) return { tier, name: `ETERNITY-${tier}`,    icon: "⚡", color: "#38bdf8" };
    if (tier < 30) return { tier, name: `SINGULARITY-${tier}`, icon: "🔥", color: "#fb7185" };
    if (tier < 40) return { tier, name: `OVERLORD-${tier}`,    icon: "👑", color: "#fbbf24" };
    if (tier < 50) return { tier, name: `CELESTIAL-${tier}`,   icon: "🌟", color: "#34d399" };
    return { tier, name: `INFINITY-${tier}`, icon: "♾️", color: "#f472b6" };
  }

  function ensureInfiniteSave() {
    if (typeof state === "undefined" || !state) return null;
    state.endgameInf = state.endgameInf || {
      raidBeyondTier: 0,
      raidClaimedTier: 0,
      abyssBestWave: 0,
      abyssClaimedStep: 0,
      abyssDailyDate: "",
      abyssDailyBonusUsed: 0,
      notifiedRaidUnlock: false,
      notifiedAbyssUnlock: false
    };
    const today = new Date().toISOString().slice(0, 10);
    if (state.endgameInf.abyssDailyDate !== today) {
      state.endgameInf.abyssDailyDate = today;
      state.endgameInf.abyssDailyBonusUsed = 0;
    }
    return state.endgameInf;
  }

  function getBestRaidDamageAnywhere() {
    if (typeof state === "undefined" || !state) return 0;
    const eg = state.endgame || {};
    const rd = (state.raid && typeof state.raid === "object") ? state.raid : {};
    const vals = [
      eg.raidBestScore, eg.raidBest, eg.raidBestDamage, eg.raidHighScore, eg.raidMaxDamage, eg.bestRaidDamage,
      rd.bestScore, rd.bestDamage, rd.highScore, rd.best, rd.maxDamage, rd.topDamage,
      state.raidBestScore, state.raidBestDamage, state.raidHighScore, state.raidBest, state.raidMaxDamage
    ];
    [eg.raidRecords, eg.raidBestByBoss, rd.records, rd.bestByBoss, state.raidRecords].forEach(obj => {
      if (!obj || typeof obj !== "object") return;
      Object.values(obj).forEach(v => {
        if (typeof v === "number") vals.push(v);
        else if (v && typeof v === "object") vals.push(v.best, v.bestDamage, v.bestScore, v.score, v.damage, v.maxDamage);
      });
    });
    if (typeof window.gsGetMiscStats === "function") {
      try {
        const ms = window.gsGetMiscStats();
        if (ms) vals.push(ms.raidBest, ms.raidBestScore, ms.raidBestDamage);
      } catch (_) {}
    }
    return Math.max(0, ...vals.map(v => Number(v || 0)).filter(n => !Number.isNaN(n)));
  }

  function getBestTowerFloorAnywhere() {
    if (typeof state === "undefined" || !state) return 0;
    const eg = state.endgame || {};
    const tw = (state.tower && typeof state.tower === "object") ? state.tower : {};
    const vals = [
      eg.towerClearedFloor, eg.towerBest, eg.towerMaxFloor, eg.towerBestFloor, eg.maxFloor, eg.towerFloor,
      tw.clearedFloor, tw.maxFloor, tw.bestFloor, tw.best, tw.highestFloor, tw.floor,
      state.towerClearedFloor, state.towerMaxFloor, state.towerBestFloor, state.towerBest, state.towerFloor
    ];
    if (typeof window.gsGetMiscStats === "function") {
      try {
        const ms = window.gsGetMiscStats();
        if (ms) vals.push(ms.towerFloor, ms.towerBest, ms.maxTowerFloor);
      } catch (_) {}
    }
    return Math.max(0, ...vals.map(v => Number(v || 0)).filter(n => !Number.isNaN(n)));
  }

  function checkInfiniteUnlockStatus(extraRaidDmg = 0) {
    const inf = ensureInfiniteSave();
    const bestRaid = Math.max(Number(extraRaidDmg || 0), getBestRaidDamageAnywhere());
    const bestFloor = getBestTowerFloorAnywhere();

    const raidUnlocked = bestRaid >= UNLOCK_REQ_RAID_DMG || Number(inf?.raidBeyondTier || 0) > 0;
    const abyssUnlocked =
      (bestFloor >= UNLOCK_REQ_TOWER_FLOOR && bestRaid >= UNLOCK_REQ_RAID_DMG) ||
      Number(inf?.abyssBestWave || 0) > 0;

    return { bestRaid, bestFloor, raidUnlocked, abyssUnlocked };
  }

  function grantTitleSafe(titleStr) {
    if (!titleStr || typeof state === "undefined" || !state) return;
    state.unlockedTitles = Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ["第7小隊・新任隊長"];
    if (!state.unlockedTitles.includes(titleStr)) state.unlockedTitles.push(titleStr);
    if (Array.isArray(state.titles) && !state.titles.includes(titleStr)) state.titles.push(titleStr);
  }

  function evaluateRaidBeyondScore(dmg, showPopup = false) {
    const inf = ensureInfiniteSave();
    if (!inf) return;
    const status = checkInfiniteUnlockStatus(dmg);

    if (showPopup && status.raidUnlocked && !inf.notifiedRaidUnlock) {
      inf.notifiedRaidUnlock = true;
      if (typeof saveGame === "function") saveGame();
      if (typeof showToast === "function") {
        showToast("🌌 最終隠しランク制覇！極限作戦に『レイド超越スコア評価』が解放されました！");
      }
    }
    if (showPopup && status.abyssUnlocked && !inf.notifiedAbyssUnlock) {
      inf.notifiedAbyssUnlock = true;
      if (typeof saveGame === "function") saveGame();
      if (typeof showToast === "function") {
        showToast("🌀 終焉の扉が開かれた！新モード『終焉アビス・エンドレスラッシュ』解放！");
      }
    }

    if (!status.raidUnlocked) return;

    const reachedTier = getBeyondTierFromDmg(status.bestRaid);
    if (reachedTier > inf.raidBeyondTier) {
      inf.raidBeyondTier = reachedTier;
      if (typeof saveGame === "function") saveGame();
    }
    if (showPopup && reachedTier > inf.raidClaimedTier) {
      claimRaidBeyondRewards(true);
    }
  }

  function claimRaidBeyondRewards(fromBattle = false) {
    const inf = ensureInfiniteSave();
    if (!inf) return;
    const status = checkInfiniteUnlockStatus(0);
    if (!status.raidUnlocked) return;

    const maxTier = Math.max(inf.raidBeyondTier, getBeyondTierFromDmg(status.bestRaid));
    if (maxTier <= inf.raidClaimedTier) {
      if (!fromBattle && typeof showToast === "function") showToast("受け取れる超越ランク報酬はまだありません");
      return;
    }

    let totalGems = 0;
    let totalCrests = 0;
    let totalRainbow = 0;

    for (let t = inf.raidClaimedTier + 1; t <= maxTier; t++) {
      totalGems += Math.min(300, 80 + t * 15);
      totalCrests += 30 + t * 10;
      if (t % 5 === 0) {
        totalRainbow += 1;
        const meta = getBeyondRankMeta(t);
        grantTitleSafe(`${meta.icon} レイド超越『${meta.name}』`);
      }
    }

    inf.raidBeyondTier = maxTier;
    inf.raidClaimedTier = maxTier;
    state.gems = Number(state.gems || 0) + totalGems;
    state.arcCrests = Number(state.arcCrests || 0) + totalCrests;
    state.rainbowCores = Number(state.rainbowCores || 0) + totalRainbow;

    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("win");
    if (typeof renderTopBar === "function") renderTopBar();

    const meta = getBeyondRankMeta(maxTier);
    const rwText = `💎+${totalGems.toLocaleString()} / 💠クレスト+${totalCrests.toLocaleString()}${totalRainbow ? ` / 🌈虹コア+${totalRainbow}` : ""}`;
    if (typeof showToast === "function") {
      showToast(`🌌 レイド超越ランク【${meta.icon} ${meta.name}】到達報酬！ ${rwText}`);
    }
    injectInfiniteEndgameUI();
  }

  // =========================================================
  // PART 2: 🌀 終焉アビス・エンドレスラッシュ（無限ボス連戦）
  // =========================================================
  const ABYSS_BOOST_POOL = [
    { id: "atk_up",    icon: "⚔️", name: "殲滅オーバークロック", desc: "この挑戦中、小隊攻撃力 +28%", apply: (r) => { r.atkMult = Number((r.atkMult + 0.28).toFixed(2)); } },
    { id: "heal_hp",   icon: "💚", name: "極限ナノ修復",         desc: "小隊HPを55%回復 ＆ 最大HP +15%", apply: (r) => { r.hpMult = Number((r.hpMult + 0.15).toFixed(2)); r.hpRatio = Math.min(1, r.hpRatio + 0.55); } },
    { id: "full_heal", icon: "✨", name: "聖晶フルリカバリー",   desc: "小隊HPを全回復 ＆ 開幕防壁付与", apply: (r) => { r.hpRatio = 1.0; r.startShield += 0.35; } },
    { id: "ex_charge", icon: "🌟", name: "星晶リアクター開放",   desc: "毎WAVE開幕EXゲージ +45% ＆ 攻撃+15%", apply: (r) => { r.startEx = Math.min(100, r.startEx + 45); r.atkMult = Number((r.atkMult + 0.15).toFixed(2)); } },
    { id: "def_fort",  icon: "🛡️", name: "絶対防壁プロトコル",   desc: "小隊防御力 +30% ＆ HPを30%回復", apply: (r) => { r.defMult = Number((r.defMult + 0.30).toFixed(2)); r.hpRatio = Math.min(1, r.hpRatio + 0.30); } },
    { id: "ap_boost",  icon: "⚡", name: "戦術加速ドライブ",     desc: "毎WAVE開幕AP +1 ＆ 攻撃力 +18%", apply: (r) => { r.startApBonus += 1; r.atkMult = Number((r.atkMult + 0.18).toFixed(2)); } }
  ];

  let abyssRun = null;

  // MF_DATA.ENEMIES が配列でもオブジェクトでも安全に一覧化
  function getAllEnemiesSafe() {
    const raw = window.MF_DATA?.ENEMIES;
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (raw && typeof raw === "object") {
      return Object.entries(raw).map(([id, e]) => (e && typeof e === "object" ? { id, ...e } : null)).filter(Boolean);
    }
    return [];
  }

  function getAbyssBossForWave(wave) {
    const enemies = getAllEnemiesSafe();
    const bosses = enemies.filter(e => e && (e.isBoss || e.isRadiant || (Array.isArray(e.parts) && e.parts.length >= 2)));
    const pool = bosses.length > 0 ? bosses : enemies;
    if (!pool.length) return { id: "moss_behemoth", name: "主霧獣『モス・ベヒーモス』", emoji: "🦏" };

    const radiants = pool.filter(e => e.isRadiant || String(e.id || "").includes("radiant"));
    if (wave % 5 === 0 && radiants.length > 0) {
      return radiants[Math.floor((wave / 5 - 1)) % radiants.length];
    }
    return pool[(wave - 1) % pool.length];
  }

  function calcAbyssWaveSpec(wave) {
    const hpMult = Number((2.2 * Math.pow(1.17, wave - 1)).toFixed(2));
    const atkMult = Number((1.45 * Math.pow(1.10, wave - 1)).toFixed(2));
    const isMajor = wave % 5 === 0;
    return {
      hpMult: isMajor ? Number((hpMult * 1.35).toFixed(2)) : hpMult,
      atkMult: isMajor ? Number((atkMult * 1.15).toFixed(2)) : atkMult,
      isMajor
    };
  }

  function startAbyssEndlessRun(startWave = 1) {
    const status = checkInfiniteUnlockStatus(0);
    if (!status.abyssUnlocked) {
      showToast?.("🔒 解放条件を満たしていません");
      return;
    }
    if (typeof window.startBattle !== "function") {
      showToast?.("バトルシステムが見つかりません");
      return;
    }
    const inf = ensureInfiniteSave();
    const w = Math.max(1, Math.min(Number(startWave || 1), Math.max(1, (inf?.abyssBestWave || 0) - 4)));

    abyssRun = {
      active: true,
      wave: w,
      clearedWaves: 0,
      hpRatio: 1.0,
      ex: 0,
      atkMult: 1.0,
      defMult: 1.0,
      hpMult: 1.0,
      startEx: 0,
      startApBonus: 0,
      startShield: 0,
      pickedBoosts: []
    };

    if (typeof playSfx === "function") playSfx("switch");
    launchAbyssWaveBattle();
  }

  function launchAbyssWaveBattle() {
    if (!abyssRun || !abyssRun.active) return;
    const w = abyssRun.wave;
    const boss = getAbyssBossForWave(w);
    const spec = calcAbyssWaveSpec(w);
    const waveTitle = `🌀 無限アビス WAVE ${w}${spec.isMajor ? "【深淵主】" : ""}`;

    // 1. 開いているモーダルをすべて閉じて黒背景の残留を防止
    document.querySelectorAll(".modal-overlay.active, .modal.active").forEach(m => {
      m.classList.remove("active");
    });

    // 2. 先に討伐・バトル画面（#view-battle）へ切り替えてから startBattle を呼ぶ（通常討伐と同一手順）
    if (typeof window.switchView === "function") {
      try { window.switchView("battle"); } catch (_) {}
    } else {
      document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
      document.getElementById("view-battle")?.classList.add("active");
    }

    // 3. EN消費0を確実に通すため全オプション名を併記して出撃
    try {
      window.startBattle(boss.id, {
        isAbyssEndless: true,
        abyssWave: w,
        enCost: 0,
        noEnCost: true,
        freeEnergy: true,
        hpMult: spec.hpMult,
        atkMult: spec.atkMult,
        hpScale: spec.hpMult,
        atkScale: spec.atkMult,
        title: waveTitle,
        questTitle: waveTitle,
        battleTitle: waveTitle
      });
    } catch (err) {
      abyssRun = null;
      if (typeof showToast === "function") showToast("⚠️ アビス出撃の初期化に失敗しました");
      if (typeof window.switchView === "function") window.switchView("endgame");
      return;
    }

    // 4. バトル画面の表示保証＆アビス仕様（敵強化・HP/EX引継・ブースト）の安全適用
    setTimeout(() => {
      // 万一 #view-battle が非表示になっていたら強制アクティブ化
      const battleView = document.getElementById("view-battle");
      if (battleView && !battleView.classList.contains("active")) {
        document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
        battleView.classList.add("active");
      }

      if (typeof btl === "undefined" || !btl || btl.finished) return;
      btl.isAbyssEndless = true;
      btl.abyssWave = w;

      const baseEnemy = getAllEnemiesSafe().find(e => e.id === boss.id) || {};
      const baseHp = Number(baseEnemy.maxHp || baseEnemy.hp || btl.enemyMaxHp || 20000);
      const baseAtk = Number(baseEnemy.atk || btl.enemyAtk || 500);
      const targetMaxHp = Math.round(baseHp * spec.hpMult);
      const targetAtk = Math.round(baseAtk * spec.atkMult);

      // startBattle 側で倍率が未反映だった場合のみ補正（二重掛け防止）
      if (Number(btl.enemyMaxHp || 0) < targetMaxHp * 0.95) {
        btl.enemyMaxHp = targetMaxHp;
        btl.enemyHp = targetMaxHp;
      }
      if (Number(btl.enemyAtk || 0) < targetAtk * 0.95) {
        btl.enemyAtk = targetAtk;
      }

      const displayBossName = `[W.${w}] ${boss.name}`;
      if (btl.enemy) btl.enemy.name = displayBossName;
      btl.enemyName = displayBossName;

      // 小隊ブースト＆HP/EX引き継ぎ
      if (typeof btl.maxHp === "number" && btl.maxHp > 0) {
        btl.maxHp = Math.round(btl.maxHp * abyssRun.hpMult);
        btl.hp = Math.max(1, Math.min(btl.maxHp, Math.round(btl.maxHp * abyssRun.hpRatio)));
      }
      if (typeof btl.atk === "number") btl.atk = Math.round(btl.atk * abyssRun.atkMult);
      if (typeof btl.def === "number") btl.def = Math.round(btl.def * abyssRun.defMult);
      if (Array.isArray(btl.members)) {
        btl.members.forEach(m => {
          if (typeof m.atk === "number") m.atk = Math.round(m.atk * abyssRun.atkMult);
          if (typeof m.def === "number") m.def = Math.round(m.def * abyssRun.defMult);
          if (typeof m.maxHp === "number") m.maxHp = Math.round(m.maxHp * abyssRun.hpMult);
        });
      }
      if (typeof btl.ex === "number") {
        btl.ex = Math.min(100, Math.max(btl.ex, abyssRun.ex + abyssRun.startEx));
      }
      if (abyssRun.startApBonus > 0 && typeof btl.ap === "number") {
        btl.ap = Math.min(10, btl.ap + abyssRun.startApBonus);
      }
      if (abyssRun.startShield > 0 && typeof btl.maxHp === "number") {
        btl.shield = Math.round((btl.shield || 0) + btl.maxHp * abyssRun.startShield);
      }

      if (typeof pushBattleLog === "function") {
        try { pushBattleLog(`🌀 【終焉アビス WAVE ${w}】${boss.name} 出現！（HP ${formatBigNum(btl.enemyMaxHp)}）`); } catch (_) {}
      }
      ["renderBattleHUD", "renderBattleUI", "updateBattleUI", "renderBattleArena"].forEach(fn => {
        if (typeof window[fn] === "function") {
          try { window[fn](); } catch (_) {}
        }
      });
    }, 80);
  }

  function handleAbyssBattleEnd(isWin, snapHpRatio, snapEx) {
    if (!abyssRun || !abyssRun.active) return;
    const inf = ensureInfiniteSave();

    if (isWin) {
      const clearedW = abyssRun.wave;
      abyssRun.clearedWaves += 1;
      abyssRun.hpRatio = Math.max(0.15, Math.min(1.0, Number(snapHpRatio || 0.7)));
      abyssRun.ex = Math.min(100, Math.max(0, Number(snapEx || 0)));

      let milestoneMsg = "";
      if (inf && clearedW > inf.abyssBestWave) {
        inf.abyssBestWave = clearedW;
        while (inf.abyssClaimedStep + 5 <= inf.abyssBestWave) {
          inf.abyssClaimedStep += 5;
          const stepW = inf.abyssClaimedStep;
          const addGems = Math.min(250, 60 + Math.floor(stepW / 5) * 15);
          const addCrests = 25 + Math.floor(stepW / 5) * 12;
          const addCores = 6 + Math.floor(stepW / 5) * 2;
          const addRainbow = stepW % 20 === 0 ? 1 : 0;

          state.gems = Number(state.gems || 0) + addGems;
          state.arcCrests = Number(state.arcCrests || 0) + addCrests;
          state.cores = Number(state.cores || 0) + addCores;
          if (addRainbow) {
            state.rainbowCores = Number(state.rainbowCores || 0) + addRainbow;
            grantTitleSafe(`🌀 深淵制覇・WAVE ${stepW}`);
          }
          milestoneMsg = `🎉 WAVE ${stepW} 初到達ボーナス！ 💎+${addGems} / 💠クレスト+${addCrests} / 💠コア+${addCores}${addRainbow ? " / 🌈虹コア+1" : ""}`;
        }
        if (typeof saveGame === "function") saveGame();
      }

      setTimeout(() => openAbyssBoostModal(clearedW, milestoneMsg), 350);
    } else {
      setTimeout(() => finishAbyssRunAndReward(false), 350);
    }
  }

  function openAbyssBoostModal(clearedWave, milestoneMsg) {
    if (!abyssRun || !abyssRun.active) return;
    const shuffled = [...ABYSS_BOOST_POOL].sort(() => Math.random() - 0.5).slice(0, 3);
    abyssRun.pendingChoices = shuffled;

    let modal = document.getElementById("modal-abyss-boost");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-abyss-boost";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1950";
      document.body.appendChild(modal);
    }

    const nextW = clearedWave + 1;
    const nextBoss = getAbyssBossForWave(nextW);

    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="border:2px solid #a855f7; background:linear-gradient(160deg,#161129,#1f1638); color:#fff; text-align:left;">
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:15px; color:#e9d5ff;">🌀 WAVE ${clearedWave} 撃破！！</strong>
          <span class="tag" style="background:#9333ea; color:#fff;">残HP ${Math.round(abyssRun.hpRatio * 100)}%</span>
        </div>

        ${milestoneMsg ? `
          <div style="padding:7px 9px; border-radius:8px; background:rgba(255,209,59,0.2); border:1px solid #ffd13b; font-size:11px; color:#fef08a; font-weight:800; margin-bottom:8px;">
            ${egEsc(milestoneMsg)}
          </div>
        ` : ""}

        <div style="font-size:11px; color:#cbd5e1; margin-bottom:8px;">
          次の敵：<strong>WAVE ${nextW} ${nextBoss.emoji || "👑"} ${egEsc(nextBoss.name)}</strong><br>
          戦術ブーストを1つ選んで連戦へ突入しよう！
        </div>

        <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:10px;">
          ${shuffled.map((b, idx) => `
            <button style="text-align:left; padding:9px 10px; border-radius:10px; border:1.5px solid #c084fc; background:rgba(255,255,255,0.08); color:#fff; cursor:pointer;" onclick="egPickAbyssBoost(${idx})">
              <div style="font-size:12.5px; font-weight:900; color:#ffd13b;">${b.icon} ${egEsc(b.name)}</div>
              <div style="font-size:10.5px; color:#e2e8f0; margin-top:2px;">${egEsc(b.desc)}</div>
            </button>
          `).join("")}
        </div>

        <button class="btn-xs" style="width:100%; padding:8px; background:rgba(255,255,255,0.12); color:#fff;" onclick="egRetreatAbyssRun()">
          🏁 ここで帰還して戦利品を受け取る（撃破 ${abyssRun.clearedWaves} WAVE）
        </button>
      </div>
    `;
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("win");
  }

  function egPickAbyssBoost(idx) {
    if (!abyssRun || !abyssRun.active) return;
    const choice = abyssRun.pendingChoices?.[idx];
    if (choice) {
      choice.apply(abyssRun);
      abyssRun.pickedBoosts.push(choice.name);
    }
    abyssRun.wave += 1;
    document.getElementById("modal-abyss-boost")?.classList.remove("active");
    document.querySelectorAll(".modal-overlay.active").forEach(m => {
      if (m.id !== "modal-abyss-boost") m.classList.remove("active");
    });
    launchAbyssWaveBattle();
  }

  function finishAbyssRunAndReward(isRetreat) {
    document.getElementById("modal-abyss-boost")?.classList.remove("active");
    if (!abyssRun) return;
    const cleared = abyssRun.clearedWaves;
    const maxW = isRetreat ? abyssRun.wave : Math.max(0, abyssRun.wave - 1);
    abyssRun = null;

    if (cleared <= 0) {
      if (typeof showToast === "function") showToast("🌀 終焉アビスから帰還しました");
      if (typeof switchView === "function") switchView("endgame");
      return;
    }

    const inf = ensureInfiniteSave();
    const isBonus = inf && inf.abyssDailyBonusUsed < 3;
    if (isBonus) inf.abyssDailyBonusUsed += 1;
    const mult = isBonus ? 2 : 1;

    const credits = Math.round((12000 * cleared + 1800 * maxW) * mult);
    const books   = Math.round((6 * cleared + Math.floor(maxW * 1.2)) * mult);
    const cores   = Math.round((2 * cleared + Math.floor(maxW / 3)) * mult);
    const crests  = Math.round((4 * cleared + Math.floor(maxW / 2)) * mult);

    state.credits = Number(state.credits || 0) + credits;
    state.expBooks = Number(state.expBooks || 0) + books;
    state.cores = Number(state.cores || 0) + cores;
    state.arcCrests = Number(state.arcCrests || 0) + crests;

    if (typeof saveGame === "function") saveGame();
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof playSfx === "function") playSfx("gift");

    if (typeof switchView === "function") switchView("endgame");
    setTimeout(injectInfiniteEndgameUI, 80);

    if (typeof showToast === "function") {
      showToast(
        `🌀 アビス帰還（${cleared}WAVE撃破${isBonus ? "・日次2倍！" : ""}）🪙+${credits.toLocaleString()} / 📘+${books} / 💠コア+${cores} / 💠クレスト+${crests}`
      );
    }
  }

  // =========================================================
  // PART 3: 🖥️ 到達者のみへ極限作戦UIを表示（未到達者には完全非表示）
  // =========================================================
  function injectInfiniteEndgameUI() {
    const view =
      document.getElementById("view-endgame") ||
      document.querySelector(".view.active[id*='endgame']");
    if (!view || typeof state === "undefined" || !state) return;

    const inf = ensureInfiniteSave();
    const { bestRaid, raidUnlocked, abyssUnlocked } = checkInfiniteUnlockStatus(0);

    if (!raidUnlocked && !abyssUnlocked) {
      document.getElementById("eg-infinite-expansion-hub")?.remove();
      return;
    }

    let hub = document.getElementById("eg-infinite-expansion-hub");
    if (!hub) {
      hub = document.createElement("div");
      hub.id = "eg-infinite-expansion-hub";
      hub.style.cssText = "margin-top:10px; display:flex; flex-direction:column; gap:9px;";
      view.appendChild(hub);
    }

    const blocks = [];

    if (raidUnlocked) {
      const curTier = Math.max(inf.raidBeyondTier, getBeyondTierFromDmg(bestRaid));
      if (curTier > inf.raidBeyondTier) inf.raidBeyondTier = curTier;
      const curMeta = getBeyondRankMeta(curTier);
      const nextTier = curTier + 1;
      const nextMeta = getBeyondRankMeta(nextTier);
      const nextReq = getBeyondThreshold(nextTier);
      const prevReq = curTier > 0 ? getBeyondThreshold(curTier) : UNLOCK_REQ_RAID_DMG;
      const pct = Math.min(100, Math.max(0, Math.round(((bestRaid - prevReq) / Math.max(1, nextReq - prevReq)) * 100)));
      const unclaimedTiers = Math.max(0, curTier - inf.raidClaimedTier);

      blocks.push(`
        <div class="card" style="padding:10px; border:2px solid #c084fc; background:linear-gradient(135deg, rgba(168,85,247,0.16), rgba(56,189,248,0.12)); text-align:left;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:13px;">🌌 極限レイド：超越スコア評価</strong>
            <span class="tag" style="background:${curMeta.color}; color:#111; font-weight:900;">${curMeta.icon} ${curMeta.name}</span>
          </div>
          <div style="font-size:10.5px; color:var(--muted); margin-bottom:6px; line-height:1.45;">
            最高ダメージ：<strong>${formatBigNum(bestRaid)} DMG</strong> ／ 次ランク【${nextMeta.icon} ${nextMeta.name}】：<strong>${formatBigNum(nextReq)} DMG</strong>
          </div>
          <div class="gauge-bar" style="height:7px; margin-bottom:6px;">
            <div style="width:${pct}%; background:linear-gradient(90deg,#a855f7,#38bdf8,#ffd13b);"></div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:10px;">
            <span style="color:var(--muted);">毎Tier初到達：💎＋💠クレスト（5Tierごとに🌈虹コア＋称号）</span>
            ${unclaimedTiers > 0 ? `
              <button class="btn-xs btn-accent2" style="flex-shrink:0; padding:5px 9px;" onclick="egClaimRaidBeyond()">
                🎁 超越報酬受取 (${unclaimedTiers}Tier)
              </button>
            ` : `<span class="tag" style="flex-shrink:0;">Tier ${curTier} 済</span>`}
          </div>
        </div>
      `);
    }

    if (abyssUnlocked) {
      const bestW = Number(inf.abyssBestWave || 0);
      const nextStepW = Math.floor(bestW / 5) * 5 + 5;
      const bonusLeft = Math.max(0, 3 - Number(inf.abyssDailyBonusUsed || 0));
      const quickStartW = bestW >= 10 ? Math.max(1, bestW - 4) : 1;

      blocks.push(`
        <div class="card" style="padding:10px; border:2px solid #f43f5e; background:linear-gradient(135deg, rgba(244,63,94,0.16), rgba(139,70,232,0.14)); text-align:left;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:13.5px;">🌀 終焉アビス・エンドレスラッシュ</strong>
            <span class="tag" style="background:#f43f5e; color:#fff; font-weight:900;">EN消費0・無限連戦</span>
          </div>
          <div style="font-size:10.5px; color:var(--muted); margin-bottom:7px; line-height:1.5;">
            HP・EXゲージを引き継ぎ、歴代ボス＆融光種と連戦するサバイバル！<br>
            1WAVE撃破ごとに<strong>3択の戦術ブースト</strong>で小隊を強化しながら限界WAVEへ挑め！
          </div>

          <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:5px; margin-bottom:8px; text-align:center; font-size:10px;">
            <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 3px;">
              <div style="color:var(--muted);">最高到達</div>
              <strong style="font-size:12px; color:#f43f5e;">WAVE ${bestW}</strong>
            </div>
            <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 3px;">
              <div style="color:var(--muted);">次の節目報酬</div>
              <strong style="font-size:11.5px;">WAVE ${nextStepW}${nextStepW % 20 === 0 ? " (🌈)" : ""}</strong>
            </div>
            <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 3px;">
              <div style="color:var(--muted);">本日2倍枠</div>
              <strong style="font-size:12px; color:#10b981;">残り ${bonusLeft} / 3</strong>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:${quickStartW > 1 ? "1fr 1.2fr" : "1fr"}; gap:6px;">
            <button class="btn-xs btn-accent2" style="padding:9px; font-size:12px;" onclick="egStartAbyssRun(1)">
              🌀 WAVE 1 から出撃！
            </button>
            ${quickStartW > 1 ? `
              <button class="btn-xs btn-primary" style="padding:9px; font-size:12px;" onclick="egStartAbyssRun(${quickStartW})">
                ⚡ WAVE ${quickStartW} から連続挑戦！
              </button>
            ` : ""}
          </div>
        </div>
      `);
    }

    hub.innerHTML = blocks.join("");
  }

  // =========================================================
  // PART 4: バトル・レイド・画面切替フック
  // =========================================================
  function installHooks() {
    if (typeof window.finishRaidBattle === "function" && !window.finishRaidBattle._egInfHooked) {
      const origRaid = window.finishRaidBattle;
      window.finishRaidBattle = function() {
        const dmgSnap = (typeof btl !== "undefined" && btl)
          ? Number(btl.raidTotalDamage || btl.totalDamage || 0)
          : 0;
        const r = origRaid.apply(this, arguments);
        setTimeout(() => {
          evaluateRaidBeyondScore(dmgSnap, true);
          injectInfiniteEndgameUI();
        }, 250);
        return r;
      };
      window.finishRaidBattle._egInfHooked = true;
    }

    if (typeof window.finishBattle === "function" && !window.finishBattle._egInfHooked) {
      const origFin = window.finishBattle;
      window.finishBattle = function(isWin) {
        const isAbyss = !!(abyssRun && abyssRun.active && typeof btl !== "undefined" && btl && btl.isAbyssEndless);
        const hpRatio = isAbyss && btl.maxHp > 0 ? (btl.hp / btl.maxHp) : 0.7;
        const exVal = isAbyss ? Number(btl.ex || 0) : 0;
        const r = origFin.apply(this, arguments);
        if (isAbyss) {
          handleAbyssBattleEnd(!!isWin, hpRatio, exVal);
        } else if (isWin) {
          setTimeout(() => evaluateRaidBeyondScore(0, true), 300);
        }
        return r;
      };
      window.finishBattle._egInfHooked = true;
    }

    // 拠点へ強制帰還・バトル離脱された場合は進行中フラグをクリーンアップ
    ["exitBattleArena", "hfGoHomeSafely"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._egInfCleanup) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          const modalActive = document.getElementById("modal-abyss-boost")?.classList.contains("active");
          if (abyssRun && abyssRun.active && !modalActive) {
            if (typeof btl === "undefined" || !btl || btl.finished) abyssRun = null;
          }
          return r;
        };
        window[fnName]._egInfCleanup = true;
      }
    });

    ["renderEndgameView", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._egInfHooked) {
        const orig = window[fnName];
        window[fnName] = function(arg) {
          const r = orig.apply(this, arguments);
          if (fnName !== "switchView" || arg === "endgame") {
            setTimeout(() => {
              evaluateRaidBeyondScore(0, false);
              injectInfiniteEndgameUI();
            }, 40);
          }
          return r;
        };
        window[fnName]._egInfHooked = true;
      }
    });

    evaluateRaidBeyondScore(0, false);
    injectInfiniteEndgameUI();
  }

  window.egClaimRaidBeyond = () => claimRaidBeyondRewards(false);
  window.egStartAbyssRun = startAbyssEndlessRun;
  window.egPickAbyssBoost = egPickAbyssBoost;
  window.egRetreatAbyssRun = () => finishAbyssRunAndReward(true);

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
