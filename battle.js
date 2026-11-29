let btl = null;
let battleAutoMode = false;
let battleSpeed = 1;
let prevThemeBeforeBattle = "camp";
let btlUidSeq = 1;
let currentHuntTier = 0;
let activeGrowthQuestId = null;

// 5段階難易度（通常 → ★強敵 → ★★極限 → ★★★災厄 → ★★★★終焉［Lv.100完凸限定SSR基準］）
const HUNT_TIERS = [
  { id: 0, label: "⚔️ 通常",     short: "通常", lvAdd: 0,  lvCap: 88,  lvFloor: 0,  hpMult: 1.00, atkMult: 1.00, rwMult: 1.0,  extraTk: 0, firstGems: 120,  firstTk: 1,  firstCrest: 0  },
  { id: 1, label: "🔥 ★強敵",    short: "強敵", lvAdd: 12, lvCap: 92,  lvFloor: 35, hpMult: 1.35, atkMult: 1.12, rwMult: 2.2,  extraTk: 1, firstGems: 240,  firstTk: 2,  firstCrest: 0  },
  { id: 2, label: "💀 ★★極限",   short: "極限", lvAdd: 24, lvCap: 96,  lvFloor: 60, hpMult: 1.75, atkMult: 1.24, rwMult: 3.6,  extraTk: 2, firstGems: 400,  firstTk: 4,  firstCrest: 0  },
  { id: 3, label: "🩸 ★★★災厄",  short: "災厄", lvAdd: 36, lvCap: 99,  lvFloor: 84, hpMult: 2.20, atkMult: 1.34, rwMult: 5.8,  extraTk: 3, firstGems: 700,  firstTk: 6,  firstCrest: 15 },
  { id: 4, label: "👑 ★★★★終焉", short: "終焉", lvAdd: 48, lvCap: 100, lvFloor: 96, hpMult: 2.65, atkMult: 1.42, rwMult: 9.0,  extraTk: 5, firstGems: 1200, firstTk: 10, firstCrest: 40 }
];

// =========================================================
// 👑 ストーリーボス判定＆自動拡張・進行度スケーリング
// =========================================================
const KNOWN_STORY_BOSS_IDS = new Set([
  "moss_behemoth", "radiant_behemoth",
  "thunder_wyvern", "radiant_wyvern",
  "glacial_mammoth", "radiant_mammoth",
  "magma_salamander", "radiant_salamander",
  "abyss_kraken", "radiant_kraken",
  "spire_seraph", "radiant_zero"
]);

function isStoryBossEnemy(en) {
  if (!en || !en.id) return false;
  if (KNOWN_STORY_BOSS_IDS.has(en.id)) return true;
  if (en.isBoss || en.isRadiant) return true;
  if (Array.isArray(en.parts) && en.parts.length >= 2) return true;
  if (en.image) return true;
  if (window.MF_RESOLVED_IMG_SRC && window.MF_RESOLVED_IMG_SRC[`assets/${en.id}`]) return true;
  return false;
}

function getStoryBossEnemies() {
  return (window.MF_DATA?.ENEMIES || []).filter(isStoryBossEnemy);
}

function getStoryBossIndex(enemyId) {
  return getStoryBossEnemies().findIndex(e => e.id === enemyId);
}

function isStoryBossDefeated(enemyId) {
  if (!enemyId) return false;
  try {
    if (typeof getHuntEntry === "function" && (getHuntEntry(enemyId)?.kills || 0) > 0) return true;
  } catch (_) {}
  const log = state?.huntLog || state?.bestiary || {};
  if ((log[enemyId]?.kills || 0) > 0) return true;

  const cleared = state?.clearedStories || [];
  if (cleared.length > 0) {
    for (let ch = 1; ch <= 12; ch++) {
      const eps = [
        ...(window[`MF_STORY_CH${ch}_A`] || []),
        ...(window[`MF_STORY_CH${ch}_B`] || []),
        ...(window[`MF_STORY_CH${ch}`] || [])
      ];
      if (eps.some(ep => ep && ep.battleEnemyId === enemyId && cleared.includes(ep.id))) {
        return true;
      }
    }
  }
  return false;
}

window.MF_STORY_BOSS_HELPER = {
  isStoryBossEnemy,
  getStoryBossEnemies,
  getStoryBossIndex,
  isStoryBossDefeated
};

function getStepDelay(baseMs) { return battleSpeed === 2 ? Math.round(baseMs * 0.5) : baseMs; }

function toggleBattleSpeed() {
  battleSpeed = battleSpeed === 1 ? 2 : 1;
  playSfx("tap");
  const btn = document.getElementById("btn-btl-speed");
  if (btn) btn.textContent = battleSpeed === 1 ? "🐢 じっくり" : "⚡ 倍速";
  showToast(battleSpeed === 1 ? "🐢 演出をじっくり見る速度にしました" : "⚡ 倍速モードにしました");
}

function getCraftAtkMultiplier(extraPct = 0) {
  let bonus = extraPct || 0;
  const wp = state.craftedWeapons || [];
  if (wp.includes("wp_behemoth")) bonus += 12;
  if (wp.includes("wp_wyvern")) bonus += 18;
  if (wp.includes("wp_radiant")) bonus += 28;
  if (state.camp?.activeBuff?.atkBonus) bonus += state.camp.activeBuff.atkBonus;
  return 1 + bonus / 100;
}

// 全敵の基礎適正レベル（新ステータス体系：Lv.3〜Lv.88）
function getEnemyBaseLevel(en) {
  if (!en) return 5;
  const bossIdx = getStoryBossIndex(en.id);
  if (bossIdx >= 0) {
    const progressiveLv = 16 + bossIdx * 6;
    const dataLv = en.isRadiant
      ? Math.max(40, Math.round((en.recPower || 2200) / 44))
      : Math.max(16, Math.round((en.recPower || 1000) / 48));
    return Math.min(88, Math.max(progressiveLv, dataLv));
  }
  const list = window.MF_DATA?.ENEMIES || [];
  const idx = list.findIndex(x => x.id === en.id);
  if (idx === 0) return 3;
  if (idx === 1) return 7;
  if (idx === 2) return 11;
  return Math.min(72, Math.max(12, Math.round((en.recPower || 550) / 46)));
}

function getTierReqLevel(en, tier) {
  const base = getEnemyBaseLevel(en);
  const raw = Math.max(tier.lvFloor || 0, base + (tier.lvAdd || 0));
  return Math.min(tier.lvCap || 100, raw);
}

// 敵レベル L（1〜100）に応じた基準HP・ATK曲線（完凸限定SSRが終焉Lv.100で死闘を繰り広げる設計）
function calcEnemyCurveHp(L) {
  if (L <= 30) {
    return 1200 + L * 480 + L * L * 18;
  }
  const d = L - 30;
  return 31800 + d * 2800 + d * d * 58;
}

function calcEnemyCurveAtk(L) {
  if (L <= 30) {
    return 220 + L * 55 + L * L * 0.7;
  }
  const d = L - 30;
  return 2500 + d * 165 + d * d * 2.4;
}

function getCurrentPartyAvgLv() {
  if (typeof getPartyAvgLevel === "function") return getPartyAvgLevel();
  const ids = state?.party || [];
  if (!ids.length) return 1;
  return Math.round(ids.reduce((s, id) => s + (state.charLevels?.[id] || 1), 0) / ids.length);
}

function getBattleClearKey(enemyId, opts) {
  if (opts?.questTitle) return `${enemyId}::${opts.questTitle}`;
  if (opts?.huntTier > 0) return `${enemyId}::tier_${opts.huntTier}`;
  return `${enemyId}::base`;
}

function isBattleAutoUnlocked(enemyId, opts) {
  if (opts?.isRaid) return false;
  if (opts?.questTitle && opts.questTitle.includes("模擬戦")) return false;
  const key = getBattleClearKey(enemyId, opts);
  const clearedKeys = state?.clearedBattleKeys || [];
  if (clearedKeys.includes(key)) return true;
  if (!opts?.questTitle && !(opts?.huntTier > 0)) {
    const kills = typeof getHuntEntry === "function" ? (getHuntEntry(enemyId)?.kills || 0) : 0;
    if (kills > 0) return true;
  }
  return false;
}

function markBattleClearedForAuto(enemyId, opts) {
  if (!state) return;
  state.clearedBattleKeys = state.clearedBattleKeys || [];
  const key = getBattleClearKey(enemyId, opts);
  if (!state.clearedBattleKeys.includes(key)) state.clearedBattleKeys.push(key);
}

function isTierFirstCleared(enemyId, tierId) {
  return !!(state?.huntFirstClears?.[`${enemyId}_t${tierId}`]);
}

function setHuntTier(tierId) {
  currentHuntTier = tierId;
  playSfx("tap");
  renderBattleView();
}

function startTieredHunt(enemyId) {
  const tier = HUNT_TIERS[currentHuntTier] || HUNT_TIERS[0];
  const bossIdx = Math.max(0, getStoryBossIndex(enemyId));
  // 後の章のボスほど段階的に強化＆報酬アップ（終焉BOSS#12でHP400万級へ到達）
  const progHp = 1 + bossIdx * 0.045;
  const progAtk = 1 + bossIdx * 0.025;
  const progRw = 1 + bossIdx * 0.14;

  startBattle(enemyId, {
    isTieredHunt: true,
    huntTier: tier.id,
    hpMult: +(tier.hpMult * progHp).toFixed(2),
    atkMult: +(tier.atkMult * progAtk).toFixed(2),
    rwMult: +(tier.rwMult * progRw).toFixed(2),
    extraTickets: tier.extraTk,
    lvAdd: tier.lvAdd,
    lvCap: tier.lvCap,
    lvFloor: tier.lvFloor,
    questTitle: tier.id > 0 ? `【${tier.label}】` : ""
  });
}

function toggleBattleAuto() {
  if (!btl) return;
  if (!btl.canAuto) {
    playSfx("tap");
    showToast("🔒 AUTOはこの敵・難易度を1度手動で撃破すると解放されます");
    return;
  }
  battleAutoMode = !battleAutoMode;
  playSfx("switch");
  if (battleAutoMode) btl.usedAuto = true;
  updateAutoButtonUI();
  showToast(battleAutoMode ? "🤖 AUTO ON（※一部ボーナス・チャレンジ対象外）" : "🎮 手動モード");
  if (battleAutoMode && !btl.resolving && !btl.finished) setTimeout(() => runAutoTurn(), getStepDelay(700));
}

function updateAutoButtonUI() {
  const btn = document.getElementById("btn-btl-auto");
  if (!btn) return;
  if (btl && !btl.canAuto) {
    btn.textContent = "🔒 AUTO";
    btn.className = "btn-xs";
    btn.style.opacity = "0.55";
    return;
  }
  btn.style.opacity = "1";
  btn.textContent = battleAutoMode ? "🤖 AUTO中" : "🎮 手動";
  btn.className = battleAutoMode ? "btn-xs btn-accent2" : "btn-xs btn-primary";
}

function renderBattleView() {
  renderTopBar();
  const listEl = document.getElementById("btl-enemy-list");
  if (!listEl) return;
  const avgLv = getCurrentPartyAvgLv();

  const allBosses = getStoryBossEnemies();
  const unlocked = allBosses.filter(en => isStoryBossDefeated(en.id));

  if (unlocked.length === 0) {
    listEl.innerHTML = `
      <div class="card" style="text-align:center; padding:22px 12px; background:var(--surface-sub);">
        <div style="font-size:44px; margin-bottom:6px;">👑</div>
        <strong style="font-size:14px;">まだ解放されたストーリーボスがいません</strong>
        <p style="font-size:11.5px; color:var(--muted); margin:6px 0 12px; line-height:1.5;">
          物語で各章のボス（主霧獣・融光種）を撃破すると、ここに討伐ターゲットとして自動追加されます！<br>まずは「📖 物語」や「📘 育成クエスト」から進めよう！
        </p>
        <button class="btn-accent2" style="width:100%;" onclick="switchView('story')">📖 物語を進めてボスに挑む ▶</button>
      </div>
    `;
    return;
  }

  const tier = HUNT_TIERS[currentHuntTier] || HUNT_TIERS[0];
  const pioneer = window.MF_PIONEER?.getBattleBonuses ? window.MF_PIONEER.getBattleBonuses() : { statBonusPct: 0, creditMult: 1 };
  const remainFirstCnt = unlocked.filter(en => !isTierFirstCleared(en.id, tier.id)).length;

  const tierBar = `
    <div class="btl-tier-grid-top">
      ${HUNT_TIERS.slice(0, 3).map(t => `
        <button class="btn-xs ${t.id === currentHuntTier ? "btn-accent2" : ""}" style="font-size:10px; padding:6px 2px;" onclick="setHuntTier(${t.id})">${t.label}</button>
      `).join("")}
    </div>
    <div class="btl-tier-grid-end">
      ${HUNT_TIERS.slice(3).map(t => `
        <button class="btn-xs btl-tier-endbtn ${t.id === currentHuntTier ? "selected" : ""}" onclick="setHuntTier(${t.id})">
          ${t.label} <span style="font-size:9px; opacity:0.9;">(初回💎+${t.firstGems})</span>
        </button>
      `).join("")}
    </div>
    <div style="font-size:10.5px; font-weight:900; color:var(--muted); margin:6px 0 8px;">
      解放ボス <strong>${unlocked.length}/${allBosses.length}体</strong> ｜ 小隊平均Lv.<strong>${avgLv}</strong> ｜ ${tier.label} 未制覇：<strong>${remainFirstCnt}/${unlocked.length}</strong>
    </div>
  `;

  listEl.innerHTML = tierBar + unlocked.map(en => {
    const bossIdx = Math.max(0, getStoryBossIndex(en.id));
    const progRw = 1 + bossIdx * 0.14;
    const log = typeof getHuntEntry === "function" ? getHuntEntry(en.id) : { kills: 0 };
    const reqLv = getTierReqLevel(en, tier);
    const diff = reqLv - avgLv;
    const warn = diff >= 5
      ? `<span style="color:#ff4d5a;">☠️ 危険（適正Lv.${reqLv}）</span>`
      : (diff > 0 ? `<span style="color:#ff9f1c;">⚠️ 強敵（適正Lv.${reqLv}）</span>` : `<span style="color:#18b88a;">✅ 適正Lv.${reqLv}</span>`);
    const partsLabel = en.parts.length ? `💥 部位：${en.parts.map(p => p.name).join("・")}` : "👑 ストーリーボス";
    const clearedFirst = isTierFirstCleared(en.id, tier.id);
    const firstBadge = clearedFirst
      ? `<span class="tag" style="background:#18b88a; color:#fff; font-size:9px;">✓${tier.short}制覇</span>`
      : `<span class="tag" style="background:#f3cf00; color:#111; font-size:9px;">🎁初回 💎+${tier.firstGems} / 🎟️+${tier.firstTk}${tier.firstCrest ? ` / 💠+${tier.firstCrest}` : ""}</span>`;
    const borderCls = tier.id === 4 ? "border-color:#ff4d5a;" : (tier.id === 3 || en.isRadiant ? "border-color:#f3cf00;" : "");
    const thumb = window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(en, "thumb") : "";
    const estCredits = Math.round((en.rewards.credits || 1000) * tier.rwMult * progRw * pioneer.creditMult);
    const estTk = (en.rewards.tickets || 1) + tier.extraTk;

    return `
      <div class="card" style="padding:10px; margin-bottom:8px; ${borderCls}">
        <div style="display:flex; gap:9px; align-items:center;">
          ${thumb}
          <div style="flex:1; min-width:0;">
            <div class="top-row">
              <strong style="font-size:12.5px;">${escapeHtml(en.name)}</strong>
              <span class="rank-pill">BOSS #${bossIdx + 1}</span>
            </div>
            <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap; margin:3px 0;">
              <span class="tag">討伐 ${log.kills}</span>
              <span style="font-size:10px; font-weight:900;">${warn}</span>
            </div>
            <div style="margin:2px 0;">${firstBadge}</div>
            <div style="font-size:10px; color:var(--muted);">${partsLabel}</div>
          </div>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;">
          <span style="font-size:10px; font-weight:800;">通常枠：🪙+${estCredits.toLocaleString()} / 🎟️+${estTk}</span>
          <button class="btn-xs btn-accent2" onclick="startTieredHunt('${en.id}')">🃏 出撃</button>
        </div>
      </div>
    `;
  }).join("") + (unlocked.length < allBosses.length ? `
    <div style="font-size:10.5px; color:var(--muted); text-align:center; padding:6px 4px;">
      🔒 物語を進めて新たなボスを倒すと、さらに強力なターゲットが自動で解放されます
    </div>
  ` : "");

  if (window.MF_REWARD_HUB?.renderEntryBanners) window.MF_REWARD_HUB.renderEntryBanners();
}

function shuffleCards(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function pickNextEnemyIntent(turn, prevType, enemy, enraged, tierId = 0) {
  const mult = (enraged ? 1.38 : 1.0) * (tierId >= 4 ? 1.12 : 1.0);
  if (prevType === "charge") {
    return {
      type: "heavy", icon: "☄️", threat: "極大脅威",
      name: tierId >= 4 ? "【終焉】絶滅ミアズマ崩壊" : (enraged ? "【怒り】極・ミアズマ崩壊" : "ミアズマ大崩壊"),
      dmg: Math.round(enemy.atk * (tierId >= 3 ? 2.55 : 2.35) * mult),
      hint: "壊滅的な一撃が迫る！防壁・カウンター・凍結で備えろ！"
    };
  }
  const r = Math.random();
  const chargeRate = tierId >= 3 ? (enraged ? 0.42 : 0.34) : (enraged ? 0.36 : 0.26);
  if (turn >= 2 && r < chargeRate) {
    return {
      type: "charge", icon: "⚡", threat: "エネルギー収束",
      name: "必殺チャージ中", dmg: 0,
      hint: "凄まじい瘴気が集中している……【崩し】で阻止しろ！"
    };
  }
  if (r < 0.58) {
    return {
      type: "guard", icon: "🛡️", threat: "堅牢態勢",
      name: "装甲硬化・反撃構え", dmg: Math.round(enemy.atk * 0.95 * mult),
      hint: "外殻が硬化している！【崩し】カードで装甲を砕け！"
    };
  }
  if (r < 0.85) {
    return {
      type: "heavy", icon: "💢", threat: "強襲警戒",
      name: "猛襲叩きつけ", dmg: Math.round(enemy.atk * 1.65 * mult),
      hint: "重い一撃の気配！【防御】や【カウンター】で迎え撃て！"
    };
  }
  return {
    type: "attack", icon: "⚔️", threat: "攻撃予兆",
    name: "霧獣の連撃", dmg: Math.round(enemy.atk * mult),
    hint: "敵が前線へ踏み込んでくる。元素連携で押し切れ！"
  };
}

function applyLimitedAndPioneerOpeningPassives() {
  if (!btl) return;
  const p = state.party || [];
  const logs = [];
  const pb = btl.pioneer || {};

  if (pb.statBonusPct > 0) {
    if (pb.startEx > 0) btl.exGauge = Math.min(95, btl.exGauge + pb.startEx);
    if (pb.startShieldRatio > 0) btl.shield += Math.round(btl.teamMaxHp * pb.startShieldRatio);
    if (pb.startApBonus > 0) btl.ap = Math.min(8, btl.ap + pb.startApBonus);
    logs.push("🗺️ 開拓本部の前線支援が展開された！");
  }

  if (p.includes("mikoto")) { btl.shield += Math.round(btl.teamMaxHp * 0.22); btl.attachedElement = "ice"; logs.push("👑 ミコトの氷華が戦場を包み込む！"); }
  if (p.includes("celestia")) { btl.shredTurns = Math.max(btl.shredTurns, 3); btl.exGauge = Math.min(95, btl.exGauge + 25); logs.push("👑 セレスティアが敵の急所をロックオン！"); }
  if (p.includes("sylphy")) { btl.ap = Math.min(8, btl.ap + 2); drawCards(1); logs.push("👑 シルフィが疾風のように先手を取る！"); }
  if (p.includes("lily")) { btl.shield += Math.round(btl.teamMaxHp * 0.32); logs.push("👑 リリィの純白の聖壁が展開された！"); }
  if (p.includes("marina")) { if (!btl.attachedElement) btl.attachedElement = "water"; logs.push("👑 マリナが水流弾で敵を捕捉した！"); }
  if (p.includes("iris")) { btl.nextAtkMult = Math.max(btl.nextAtkMult, 1.35); logs.push("👑 イリスが紅蓮の闘気を纏う！"); }
  if (p.includes("serina")) { btl.exGauge = Math.min(95, btl.exGauge + 12); logs.push("👑 セリーナの旋律が小隊を鼓舞する！"); }
  if (logs.length > 0) {
    logs.reverse().forEach(l => pushBattleLog(l));
    setTimeout(() => spawnBattleFloat("✨ 先制陣形展開", "#ffd000"), 250);
  }
}

function startBattle(enemyId, opts = null) {
  const baseTemplate = (window.MF_DATA.ENEMIES || []).find(e => e.id === enemyId);
  if (!baseTemplate) return;

  const isRaid = !!opts?.isRaid;
  const isTutorialSim = !!(opts?.questTitle && opts.questTitle.includes("模擬戦"));
  const tierId = Number(opts?.huntTier || 0);
  const hpMult = opts?.hpMult || 1.0;
  const atkMultEn = opts?.atkMult || 1.0;
  const isBoss = isRaid || baseTemplate.isRadiant || baseTemplate.parts.length >= 2 || hpMult >= 1.8 || tierId >= 3;

  const avgLv = getCurrentPartyAvgLv();
  const strictMinLv = opts?.minReqLv || 0;
  let enemyTargetLv = 1;
  if (!isTutorialSim) {
    if (opts?.overrideLv > 0) enemyTargetLv = Math.min(100, opts.overrideLv);
    else if (strictMinLv > 0) enemyTargetLv = Math.min(100, strictMinLv);
    else {
      const rawLv = Math.max(opts?.lvFloor || 0, getEnemyBaseLevel(baseTemplate) + (opts?.lvAdd || 0));
      enemyTargetLv = Math.min(opts?.lvCap || 100, rawLv);
    }
  }
  const lvGap = strictMinLv > 0 ? Math.max(0, strictMinLv - avgLv) : 0;
  const softLvDiff = isTutorialSim || isRaid ? 0 : (enemyTargetLv - avgLv);

  const L = enemyTargetLv;
  const roleHpMult = baseTemplate.isRadiant ? 2.2 : (isBoss ? 1.7 : 1.0);
  const roleAtkMult = baseTemplate.isRadiant ? 1.45 : (isBoss ? 1.25 : 1.0);

  const calcMaxHp = isTutorialSim
    ? 950
    : Math.max(
        Math.round(baseTemplate.maxHp * 2.4 * hpMult),
        Math.round(calcEnemyCurveHp(L) * roleHpMult * hpMult)
      );
  const calcAtk = isTutorialSim
    ? 140
    : Math.max(
        Math.round(baseTemplate.atk * 1.9 * atkMultEn),
        Math.round(calcEnemyCurveAtk(L) * roleAtkMult * atkMultEn)
      );

  const stagScale = tierId >= 4 ? 3.2 : (tierId >= 3 ? 2.7 : (isBoss ? 2.2 : 1.65));
  const scaledMaxStagger = Math.round(baseTemplate.maxStagger * stagScale * Math.sqrt(Math.min(6.0, Math.max(0.7, hpMult))));

  const template = {
    ...baseTemplate,
    name: opts?.questTitle ? `${baseTemplate.name}${opts.questTitle.startsWith("【") ? opts.questTitle : `（${opts.questTitle.replace(/.*【/, "【")}）`}` : baseTemplate.name,
    maxHp: isRaid ? 99999999 : calcMaxHp,
    atk: isRaid ? Math.round(calcAtk * 0.55) : calcAtk,
    maxStagger: scaledMaxStagger
  };

  prevThemeBeforeBattle = state.uiTheme;
  document.body.classList.add("theme-tactical");
  battleAutoMode = false;

  if (window.MF_AUDIO) window.MF_AUDIO.playBgm(isBoss ? "boss" : "battle");
  playSfx(isBoss ? "roar" : "switch");

  const pioneer = window.MF_PIONEER?.getBattleBonuses
    ? window.MF_PIONEER.getBattleBonuses()
    : { statBonusPct: 0, statMult: 1, creditMult: 1, startEx: 0, startShieldRatio: 0, startApBonus: 0, partDmgMult: 1 };

  const atkMult = getCraftAtkMultiplier(opts?.extraAtkBuff || 0) * pioneer.statMult;
  const hasSpotter = state.party.some(id => id === "mint" || id === "scanner" || id === "marina");

  const members = state.party.map(id => {
    const ch = getCharProfile(id);
    const st = typeof getCharStats === "function"
      ? getCharStats(id)
      : { power: calcCharPower(id), hp: calcCharPower(id) * 3.15, atk: calcCharPower(id) * 0.42, def: calcCharPower(id) * 0.24 };
    const lv = state.charLevels?.[id] || 1;
    return {
      id, name: ch.name, emoji: ch.emoji, element: ch.element, limited: !!ch.limited,
      atk: Math.round(st.atk * 1.18 * atkMult),
      maxHp: Math.round(st.hp * pioneer.statMult),
      def: Math.round((st.def * 0.35 + lv * 2.0) * pioneer.statMult)
    };
  });

  const totalMaxHp = members.reduce((s, m) => s + m.maxHp, 0);
  const teamDef = Math.round(members.reduce((s, m) => s + m.def, 0) / Math.max(1, members.length));
  const parts = isRaid ? [] : template.parts.map(p => ({
    ...p, hp: Math.round(template.maxHp * p.hpRatio), maxHp: Math.round(template.maxHp * p.hpRatio), broken: false, spotted: hasSpotter
  }));

  const rawDeck = window.MF_CARDS.buildActiveDeck().map(c => ({ ...c, uid: btlUidSeq++ }));
  const canAuto = isBattleAutoUnlocked(baseTemplate.id, opts);

  let introMsg = `⚔️ ${template.name} が立ちはだかった！`;
  if (isRaid) introMsg = "☄️ 極限レイド開始！5ターン以内に限界火力を叩き込め！";
  else if (tierId >= 4) introMsg = "👑 【終焉領域】万全の極限戦力でなければ太刀打ちできぬ脅威が顕現した！";
  else if (tierId >= 3) introMsg = "🩸 【災厄級】凄まじい瘴気が空間を歪めている！";
  else if (lvGap > 0 || softLvDiff >= 5) introMsg = "☠️ 圧倒的な瘴気を感じる……適正レベルに届いていない！";

  btl = {
    ctx: opts, enemy: template, rawEnemy: baseTemplate, isBoss, isRaid, canAuto, tierId,
    growthQuestId: activeGrowthQuestId || opts?.growthQuestId || null,
    pioneer,
    raidMaxTurns: opts?.raidMaxTurns || 5,
    totalDamageDealt: 0,
    enraged: false, avgLv, minReqLv: strictMinLv, enemyTargetLv, lvGap, softLvDiff,
    hp: template.maxHp, maxHp: template.maxHp,
    stagger: 0, maxStagger: template.maxStagger, baseMaxStagger: template.maxStagger, breakCount: 0,
    stunned: false,
    attachedElement: null, shredTurns: 0, electroTurns: 0,
    parts, targetPartIdx: parts.length > 0 ? 0 : -1,
    members, teamHp: totalMaxHp, teamMaxHp: totalMaxHp, teamDef,
    shield: 0, counterMult: 0, nextAtkMult: 1.0, exGauge: 0,
    ap: 4, maxAp: 4, turnBaseAp: 4, apGainThisTurn: 0, turn: 1,
    drawPile: shuffleCards(rawDeck), discardPile: [], hand: [], queue: [],
    intent: pickNextEnemyIntent(1, null, template, false, tierId),
    log: [introMsg],
    stats: { reactions: 0, chains3: 0, partBreaks: 0, usedElements: [] },
    resolving: false, usedAuto: false, finished: false
  };
  activeGrowthQuestId = null;

  const stageVisual = document.getElementById("btl-stage-emoji");
  if (stageVisual) {
    stageVisual.className = "stage-enemy-wrap";
    stageVisual.innerHTML = window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(baseTemplate, "stage") : baseTemplate.emoji;
  }

  drawCards(5);
  applyLimitedAndPioneerOpeningPassives();
  btl.turnBaseAp = btl.ap;

  document.getElementById("modal-battle-result").classList.remove("active");
  document.getElementById("btl-select-panel").style.display = "none";
  document.getElementById("btl-arena-panel").style.display = "block";
  updateAutoButtonUI();
  renderBattleHUD();
}

function exitBattleArena(didWin = false) {
  const ctx = btl?.ctx || null;
  battleAutoMode = false;
  btl = null;
  document.getElementById("modal-battle-result").classList.remove("active");
  document.body.classList.toggle("theme-tactical", prevThemeBeforeBattle === "tactical");
  document.getElementById("btl-arena-panel").style.display = "none";
  document.getElementById("btl-select-panel").style.display = "block";

  if (didWin && typeof ctx?.onWin === "function") ctx.onWin();
  if (ctx?.returnView === "battle") {
    if (window.MF_AUDIO) window.MF_AUDIO.playBgm("home");
    if (typeof setBattleSubTab === "function") setBattleSubTab(currentBattleSubTab || "hunt");
  } else if (ctx?.returnView) {
    switchView(ctx.returnView);
  } else {
    if (window.MF_AUDIO) window.MF_AUDIO.playBgm("home");
    renderBattleView();
  }
  setTimeout(() => enhanceGrowthQuestSweepButtons(), 60);
}

function openBattleCardDetail(uid) {
  if (!btl) return;
  const card = btl.hand.find(c => c.uid === uid) || btl.queue.find(c => c.uid === uid);
  if (card) openCardDetailModal(card);
}

function triggerBattleFx(color = "#ffd000", icon = "💥") {
  const layer = document.getElementById("btl-fx-layer");
  if (!layer) return;
  const flash = document.createElement("div");
  flash.className = "fx-flash";
  flash.style.background = `radial-gradient(circle, ${color}88 0%, transparent 72%)`;
  const ring = document.createElement("div");
  ring.className = "fx-ring"; ring.style.borderColor = color; ring.textContent = icon;
  layer.appendChild(flash); layer.appendChild(ring);
  setTimeout(() => { flash.remove(); ring.remove(); }, 850);
}

function showBattleCutin(charId, titleText, subText, accentColor) {
  const box = document.getElementById("btl-cutin");
  if (!box) return;
  const ch = getCharProfile(charId || state.party[0]);
  document.getElementById("cutin-portrait").innerHTML = window.MF_SPRITES.portraitHTML(ch, "cutin");
  document.getElementById("cutin-title").textContent = titleText;
  document.getElementById("cutin-sub").textContent = subText || ch.voiceLines?.[0] || "";
  box.style.borderColor = accentColor || "#ffd000";
  box.style.boxShadow = `0 0 36px ${accentColor || "#ffd000"}aa, 0 12px 32px rgba(0,0,0,0.85)`;
  box.classList.remove("show"); void box.offsetWidth; box.classList.add("show");
  clearTimeout(box._t);
  box._t = setTimeout(() => box.classList.remove("show"), getStepDelay(1500));
}

function spawnBattleFloat(text, color = "#ffd000") {
  const layer = document.getElementById("btl-float-layer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "dmg-float"; el.style.color = color;
  el.style.left = `${30 + Math.random() * 40}%`;
  el.textContent = text; layer.appendChild(el);
  setTimeout(() => el.remove(), 1350);
}

function shakeBattleStage() {
  const stage = document.getElementById("btl-stage");
  if (!stage) return;
  stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake");
}

function drawCards(count) {
  for (let i = 0; i < count; i++) {
    if (btl.hand.length >= 7) break;
    if (btl.drawPile.length === 0) {
      if (btl.discardPile.length === 0) break;
      btl.drawPile = shuffleCards(btl.discardPile);
      btl.discardPile = [];
    }
    btl.hand.push(btl.drawPile.pop());
  }
}

function selectHandCard(uid) {
  if (!btl || btl.resolving || btl.finished) return;
  if (btl.queue.length >= 3) { showToast("プレイマットに出せるのは最大3枚までです！"); return; }
  const idx = btl.hand.findIndex(c => c.uid === uid);
  if (idx < 0) return;
  const card = btl.hand[idx];
  if (btl.ap < card.cost) { showToast(`AP不足（必要 AP${card.cost}）`); return; }

  btl.ap -= card.cost;
  if (card.apGain) {
    btl.ap = Math.min(8, btl.ap + card.apGain);
  }
  btl.hand.splice(idx, 1);
  btl.queue.push(card);
  playSfx("switch");
  renderBattleHUD();
}

function removeQueueCard(qIdx) {
  if (!btl || btl.resolving || btl.finished) return;
  const removed = btl.queue.splice(qIdx, 1)[0];
  if (!removed) return;
  btl.hand.push(removed);

  let simAp = btl.turnBaseAp ?? btl.maxAp;
  const validQueue = [];
  const returnedExtra = [];
  btl.queue.forEach(c => {
    if (simAp >= c.cost) {
      simAp -= c.cost;
      if (c.apGain) simAp = Math.min(8, simAp + c.apGain);
      validQueue.push(c);
    } else {
      returnedExtra.push(c);
    }
  });
  btl.queue = validQueue;
  returnedExtra.forEach(c => btl.hand.push(c));
  btl.ap = simAp;

  playSfx("tap");
  if (returnedExtra.length > 0) {
    showToast("AP供給札を外したため、AP不足の後続札も手札へ戻しました");
  }
  renderBattleHUD();
}

function clearQueueCards() {
  if (!btl || btl.resolving || btl.finished) return;
  while (btl.queue.length > 0) btl.hand.push(btl.queue.pop());
  btl.ap = btl.turnBaseAp ?? btl.maxAp;
  playSfx("tap");
  renderBattleHUD();
}

function buildQueuePreviewText() {
  if (!btl || btl.queue.length === 0) return "👆 手札を上にスワイプ または タップで配置";
  const notes = [];
  let simEl = btl.attachedElement;
  let totalApGain = 0;

  btl.queue.forEach(c => {
    if (c.apGain) totalApGain += c.apGain;
    if ((c.type === "break" || c.type === "ult") && (btl.intent.type === "guard" || btl.intent.type === "charge")) notes.push("💥 装甲・チャージ破壊");
    if (c.counterMult && (btl.intent.type === "attack" || btl.intent.type === "heavy")) notes.push("🪞 カウンター待機");
    if (c.type === "attack" || c.type === "break" || c.type === "ult") {
      if (simEl && simEl !== c.element) { notes.push(`✨ ${getReactionName(simEl, c.element)}`); simEl = null; }
      else simEl = c.element;
    }
  });
  if (totalApGain > 0) {
    const carry = Math.min(4, Math.min(totalApGain, btl.ap));
    notes.push(carry > 0 ? `⚡ AP+${totalApGain}（次ターン+${carry}持越）` : `⚡ AP+${totalApGain}即時還元`);
  }
  if (btl.queue.length === 3) notes.push("🔥 3連チェイン");
  return [...new Set(notes)].join(" / ") || "準備完了！「チェイン発動」をタップ";
}

function getReactionName(elA, elB) {
  const p = [elA, elB];
  if (p.includes("arc")) return "結晶化";
  if (p.includes("fire") && p.includes("water")) return "蒸発";
  if (p.includes("fire") && p.includes("ice")) return "融解";
  if (p.includes("fire") && p.includes("volt")) return "過負荷";
  if (p.includes("water") && p.includes("volt")) return "感電";
  if (p.includes("water") && p.includes("ice")) return "凍結";
  if (p.includes("volt") && p.includes("ice")) return "超電導";
  if (p.includes("wind")) return "元素拡散";
  return "元素共鳴";
}

function pushBattleLog(msg) { btl.log.unshift(msg); if (btl.log.length > 4) btl.log.pop(); }

function executeTurnQueue() {
  if (!btl || btl.resolving || btl.finished) return;
  if (btl.queue.length === 0 && !confirm("カードを1枚も出さずにターン終了しますか？")) return;

  btl.resolving = true; btl.counterMult = 0; btl.apGainThisTurn = 0;
  const cardsToRun = [...btl.queue];
  btl.queue = [];
  const hasFullChain = cardsToRun.length === 3;
  if (hasFullChain && btl.stats) btl.stats.chains3 += 1;
  renderBattleHUD();

  let step = 0;
  const runNext = () => {
    if (!btl || btl.finished) return;
    if (step >= cardsToRun.length) { setTimeout(() => resolveEnemyTurn(), getStepDelay(1450)); return; }
    const card = cardsToRun[step];
    const isHeavy = card.isUlt || card.isLimitedCard || card.cost >= 2 || card.type === "break" || card.counterMult || card.rarity === "SSR";
    resolveSingleCard(card, hasFullChain && step === 2);
    if (!card.isUlt) btl.discardPile.push(card);
    renderBattleHUD();
    step += 1;
    if (!btl.finished) setTimeout(runNext, getStepDelay(isHeavy ? 1950 : 1500));
  };
  setTimeout(runNext, getStepDelay(450));
}

function getLvGapOutMult() {
  if (!btl) return 1.0;
  if (btl.lvGap > 0) return Math.max(0.05, Math.pow(0.84, btl.lvGap));
  if (btl.softLvDiff > 0) return Math.max(0.10, Math.pow(0.88, btl.softLvDiff));
  if (btl.softLvDiff < 0) return Math.min(1.25, 1 + Math.abs(btl.softLvDiff) * 0.018);
  return 1.0;
}

function getLvGapInMult() {
  if (!btl) return 1.0;
  const defReduct = Math.min(0.45, (btl.teamDef || 0) / ((btl.teamDef || 0) + 320));
  const defMult = 1 - defReduct;
  if (btl.lvGap > 0) return (1 + btl.lvGap * 0.28) * defMult;
  if (btl.softLvDiff > 0) return Math.min(2.8, 1 + btl.softLvDiff * 0.14) * defMult;
  if (btl.softLvDiff < 0) return Math.max(0.75, 1 - Math.abs(btl.softLvDiff) * 0.015) * defMult;
  return defMult;
}

function dealDamageToEnemy(dmg) {
  btl.totalDamageDealt = (btl.totalDamageDealt || 0) + dmg;
  if (!btl.isRaid) btl.hp = Math.max(0, btl.hp - dmg);
}

function resolveSingleCard(card, isThirdChain) {
  const member = btl.members.find(m => m.id === card.charId) || btl.members[0];
  const elInfo = window.MF_DATA.ELEMENTS[card.element];
  if (btl.stats && card.element && !btl.stats.usedElements.includes(card.element)) {
    btl.stats.usedElements.push(card.element);
  }

  if (card.isUlt || card.isLimitedCard || card.cost >= 2 || card.type === "break" || card.counterMult || card.rarity === "SSR") {
    showBattleCutin(member.id, `${card.icon} ${card.name}`, `${member.name}「いくぞ！${elInfo.name}の力！」`, elInfo.color);
  }
  if (card.draw) drawCards(card.draw);
  if (card.apGain) {
    btl.apGainThisTurn = (btl.apGainThisTurn || 0) + card.apGain;
    triggerBattleFx("#ffd000", "⚡");
    spawnBattleFloat(`⚡ AP+${card.apGain}`, "#ffd000");
    pushBattleLog(`⚡ ${card.name}！AP+${card.apGain} を還元！`);
  }
  if (card.shredTurns) { btl.shredTurns = Math.max(btl.shredTurns, card.shredTurns); triggerBattleFx("#00e5ff", "🎯"); spawnBattleFloat("🎯 装甲脆弱", "#00e5ff"); pushBattleLog(`🎯 ${card.name}！敵の装甲が脆くなった！`); }
  if (card.healRatio) {
    const heal = Math.round(btl.teamMaxHp * card.healRatio);
    btl.teamHp = Math.min(btl.teamMaxHp, btl.teamHp + heal);
    playSfx("guard"); triggerBattleFx("#18b88a", "💚"); spawnBattleFloat(`+${heal.toLocaleString()}`, "#18b88a"); pushBattleLog(`💚 ${card.name}！小隊HP回復`);
  }
  if (card.shield) {
    const sh = Math.round(btl.teamMaxHp * card.shield * 0.26);
    btl.shield += sh; playSfx("guard"); triggerBattleFx("#00e5ff", "🛡️"); spawnBattleFloat("🛡️ 防壁展開", "#00e5ff"); pushBattleLog(`🛡️ ${card.name}！結晶防壁を展開`);
  }
  if (card.counterMult) { btl.counterMult = Math.max(btl.counterMult, card.counterMult); playSfx("guard"); pushBattleLog(`🪞 ${card.name}！反撃の構え`); }

  if (card.power) {
    const chainMult = isThirdChain ? ((state.party || []).includes("iris") ? 1.55 : 1.3) : 1.0;
    let dmg = Math.round(member.atk * card.power * btl.nextAtkMult * chainMult);
    btl.nextAtkMult = 1.0;

    const isBreakCard = card.type === "break" || card.type === "ult" || !!card.guardBreakMult;
    let stag = Math.round((card.stagger || 12) * (isBreakCard ? 0.85 : 0.52));

    if (btl.intent.type === "guard") {
      if (isBreakCard) {
        dmg = Math.round(dmg * (card.guardBreakMult || 2.2));
        stag += 24;
        playSfx("break"); triggerBattleFx("#ffd000", "💥"); spawnBattleFloat("💥 装甲粉砕!", "#ffd000"); pushBattleLog(`💥 ${card.name}が敵の硬化装甲を砕いた！`);
      } else { dmg = Math.round(dmg * 0.45); }
    } else if (btl.intent.type === "charge" && isBreakCard) {
      dmg = Math.round(dmg * 1.8); stag += 20;
      if (btl.lvGap < 5 && btl.softLvDiff < 8) btl.stunned = true;
      playSfx("break"); triggerBattleFx("#ffd000", "⚡"); spawnBattleFloat("⚡ チャージ阻止!", "#ffd000"); pushBattleLog("⚡ 敵の必殺チャージを中断させた！");
    }

    if (btl.shredTurns > 0) dmg = Math.round(dmg * 1.35);
    if (btl.stunned) dmg = Math.round(dmg * 1.25);
    if (btl.attachedElement && btl.attachedElement !== card.element) {
      dmg = applyElementReaction(btl.attachedElement, card.element, dmg); btl.attachedElement = null;
    } else { btl.attachedElement = card.element; }

    dmg = Math.max(1, Math.round(dmg * getLvGapOutMult()));
    if (btl.lvGap >= 5 || btl.softLvDiff >= 8) stag = Math.max(2, Math.round(stag * 0.3));

    dealDamageToEnemy(dmg);
    playSfx(card.isUlt ? "ult" : "slash");
    triggerBattleFx(elInfo.color, card.icon);
    shakeBattleStage();
    const isResisted = btl.lvGap > 0 || btl.softLvDiff >= 5;
    spawnBattleFloat(`-${dmg.toLocaleString()}`, isResisted ? "#b4bacf" : elInfo.color);
    pushBattleLog(`${elInfo.icon} ${card.name}！${dmg.toLocaleString()} のダメージ！`);

    if (btl.targetPartIdx >= 0 && btl.parts[btl.targetPartIdx] && !btl.parts[btl.targetPartIdx].broken) {
      const part = btl.parts[btl.targetPartIdx];
      const marinaBonus = (state.party || []).includes("marina") ? 1.45 : 1.0;
      const pioneerPartMult = btl.pioneer?.partDmgMult || 1.0;
      const pMult = (part.spotted ? 1.25 : 1.0) * (btl.shredTurns > 0 ? 1.3 : 1.0) * marinaBonus * pioneerPartMult;
      part.hp = Math.max(0, part.hp - Math.round(dmg * pMult));
      if (part.hp === 0) {
        part.broken = true; btl.stunned = true;
        if (btl.stats) btl.stats.partBreaks += 1;
        playSfx("break");
        triggerBattleFx("#ffd000", "💥"); spawnBattleFloat(`💥 ${part.name}破壊!`, "#ffd000");
        pushBattleLog(`💥 部位破壊！【${part.name}】を粉砕した！`);
        btl.targetPartIdx = btl.parts.findIndex(p => !p.broken);
      }
    }

    if (!btl.stunned) {
      btl.stagger = Math.min(btl.maxStagger, btl.stagger + stag);
      if (btl.stagger >= btl.maxStagger) {
        btl.stagger = 0;
        btl.stunned = true;
        btl.breakCount = (btl.breakCount || 0) + 1;
        btl.maxStagger = Math.round(btl.baseMaxStagger * (1 + btl.breakCount * (btl.tierId >= 3 ? 0.48 : 0.38)));
        playSfx("break");
        spawnBattleFloat("💫 BREAK!", "#ffd000");
        pushBattleLog("💫 体勢ブレイク！敵が大きく怯んだ！");
      }
    }

    const enrageRatio = btl.tierId >= 4 ? 0.65 : (btl.tierId >= 3 ? 0.58 : 0.5);
    if (!btl.isRaid && !btl.enraged && btl.hp > 0 && btl.hp <= btl.maxHp * enrageRatio && (btl.isBoss || btl.parts.length > 0)) {
      btl.enraged = true; playSfx("roar"); triggerBattleFx("#ff2e4c", "💢"); shakeBattleStage();
      spawnBattleFloat("💢 怒り覚醒!!", "#ff2e4c");
      pushBattleLog(`💢 ${btl.enemy.name}が猛り狂い、瘴気が激増した！`);
    }
  }

  if (card.nextAtkMult) {
    btl.nextAtkMult *= card.nextAtkMult;
    triggerBattleFx("#ff7b39", "🔥");
    pushBattleLog(`🔥 ${card.name}！次撃へ力を収束！`);
  }

  if (!card.isUlt) {
    btl.exGauge = Math.min(100, btl.exGauge + (card.exGain || 14) + (isThirdChain ? 15 : 0));
    if (btl.exGauge >= 100) {
      btl.exGauge = 0;
      const ultOwner = (state.party || []).find(id => window.MF_DATA.CHARACTERS[id]?.limited) || state.party[0] || "protagonist";
      const ultCard = { ...window.MF_CARDS.getUltCard(ultOwner), uid: btlUidSeq++ };
      btl.hand.push(ultCard); playSfx("gift");
      pushBattleLog(`🌟 EX必殺札『${ultCard.name}』が手札に降臨！`);
    }
  }
  if (!btl.isRaid && btl.hp <= 0) setTimeout(() => finishBattle(true), getStepDelay(800));
}

function applyElementReaction(elA, elB, dmg) {
  const p = [elA, elB]; let out = dmg, txt = "";
  if (p.includes("arc")) { btl.shield += Math.round(btl.teamMaxHp * 0.18); out = Math.round(dmg * 1.3); txt = "✨ 結晶化"; }
  else if (p.includes("fire") && p.includes("water")) { out = Math.round(dmg * 2.0); txt = "💧🔥 蒸発!"; }
  else if (p.includes("fire") && p.includes("ice")) { out = Math.round(dmg * 2.2); txt = "❄️🔥 融解!"; }
  else if (p.includes("fire") && p.includes("volt")) { out = Math.round(dmg * 1.65); if (!btl.stunned) btl.stagger += 18; txt = "⚡🔥 過負荷!"; }
  else if (p.includes("water") && p.includes("ice")) { out = Math.round(dmg * 1.3); if (btl.lvGap < 5 && btl.softLvDiff < 8 && btl.tierId < 4) btl.stunned = true; txt = "💧❄️ 凍結!"; }
  else if (p.includes("volt") && p.includes("ice")) { out = Math.round(dmg * 1.45); btl.shredTurns = 2; txt = "⚡❄️ 超電導!"; }
  else if (p.includes("water") && p.includes("volt")) { out = Math.round(dmg * 1.5); btl.electroTurns = 2; txt = "💧⚡ 感電!"; }
  else if (p.includes("wind")) { out = Math.round(dmg * 1.55); txt = "🌪️ 元素拡散!"; }
  if (txt) {
    if (btl.stats) btl.stats.reactions += 1;
    spawnBattleFloat(txt, "#ffffff"); pushBattleLog(`⚡ 元素反応【${txt}】発動！`);
  }
  return out;
}

function resolveEnemyTurn() {
  if (!btl || btl.finished) return;
  if (btl.electroTurns > 0) {
    btl.electroTurns -= 1;
    const dot = Math.max(1, Math.round(btl.members[0].atk * 0.8 * getLvGapOutMult()));
    dealDamageToEnemy(dot);
    spawnBattleFloat(`⚡ -${dot.toLocaleString()}`, "#ffca3a");
    if (!btl.isRaid && btl.hp <= 0) { finishBattle(true); return; }
  }

  const intent = btl.intent;
  if (btl.stunned) {
    spawnBattleFloat("💫 行動不能", "#ffd000"); pushBattleLog(`💫 ${btl.enemy.name}は体勢を崩している！`); btl.stunned = false;
  } else if (intent.dmg > 0) {
    const brokenCnt = btl.parts.filter(p => p.broken).length;
    let dmg = Math.max(1, Math.round(intent.dmg * Math.max(0.58, 1 - brokenCnt * 0.14) * getLvGapInMult()));
    if (btl.counterMult > 0) {
      const cDmg = Math.max(1, Math.round(btl.members[0].atk * btl.counterMult * getLvGapOutMult()));
      dealDamageToEnemy(cDmg);
      dmg = Math.round(dmg * (btl.lvGap >= 5 || btl.softLvDiff >= 8 ? 0.72 : 0.32));
      playSfx("break");
      showBattleCutin(state.party[0], "🪞 カウンター炸裂！", "敵の斬撃を受け流した！", "#00e5ff");
      triggerBattleFx("#00e5ff", "🪞"); spawnBattleFloat(`-${cDmg.toLocaleString()}`, "#00e5ff");
      pushBattleLog(`🪞 カウンター反撃！${cDmg.toLocaleString()} のダメージ！`);
      if (!btl.isRaid && btl.hp <= 0) { setTimeout(() => finishBattle(true), getStepDelay(800)); return; }
    }
    if (btl.shield > 0) { const ab = Math.min(btl.shield, dmg); btl.shield -= ab; dmg -= ab; }
    if (dmg > 0) {
      btl.teamHp = Math.max(0, btl.teamHp - dmg);
      playSfx("hit"); triggerBattleFx("#ff2e4c", "💥"); shakeBattleStage();
      pushBattleLog(`💥 敵の『${intent.name}』！小隊が ${dmg.toLocaleString()} のダメージを受けた！`);
    } else { playSfx("guard"); triggerBattleFx("#00e5ff", "🛡️"); pushBattleLog("🛡️ 防壁で敵の一撃を完全に防ぎきった！"); }
  } else { playSfx("alarm"); pushBattleLog(`⚡ ${btl.enemy.name}の周囲に凄まじい瘴気が渦巻いている……！`); }

  renderBattleHUD();

  if (btl.isRaid && (btl.teamHp <= 0 || btl.turn >= btl.raidMaxTurns)) {
    setTimeout(() => finishRaidBattle(), getStepDelay(800));
    return;
  }
  if (btl.teamHp <= 0) { setTimeout(() => finishBattle(false), getStepDelay(800)); return; }

  setTimeout(() => {
    if (!btl || btl.finished) return;
    btl.turn += 1; if (btl.shredTurns > 0) btl.shredTurns -= 1;

    const carryAp = Math.min(4, Math.min(btl.apGainThisTurn || 0, btl.ap || 0));
    btl.ap = Math.min(8, btl.maxAp + carryAp);
    btl.turnBaseAp = btl.ap;
    btl.apGainThisTurn = 0;
    if (carryAp > 0) {
      pushBattleLog(`⚡ AP還元効果により、次ターン開始AP +${carryAp}（計${btl.ap}）！`);
      setTimeout(() => spawnBattleFloat(`⚡ AP+${carryAp}持越`, "#ffd000"), 180);
    }

    const keepRatio = (state.party || []).includes("lily") ? 0.75 : 0.5;
    btl.shield = Math.floor(btl.shield * keepRatio);
    if ((state.party || []).includes("serina")) {
      const h = Math.round(btl.teamMaxHp * 0.1);
      btl.teamHp = Math.min(btl.teamMaxHp, btl.teamHp + h);
      btl.exGauge = Math.min(99, btl.exGauge + 12);
      pushBattleLog("🌸 セリーナの旋律が傷を癒やした！");
    }
    btl.intent = pickNextEnemyIntent(btl.turn, intent.type, btl.enemy, btl.enraged, btl.tierId);
    drawCards(Math.max(2, 5 - btl.hand.length));
    btl.resolving = false; renderBattleHUD();
    if (battleAutoMode && !btl.finished) setTimeout(() => runAutoTurn(), getStepDelay(750));
  }, getStepDelay(1200));
}

function runAutoTurn() {
  if (!btl || btl.resolving || btl.finished || !battleAutoMode || !btl.canAuto) return;
  btl.usedAuto = true; clearQueueCards();
  const sorted = [...btl.hand].sort((a, b) =>
    (b.apGain ? 110 : 0) - (a.apGain ? 110 : 0) ||
    (b.isUlt ? 99 : 0) - (a.isUlt ? 99 : 0) ||
    (b.isLimitedCard ? 50 : 0) - (a.isLimitedCard ? 50 : 0) ||
    b.cost - a.cost
  );
  for (const card of sorted) { if (btl.queue.length >= 3) break; if (btl.ap >= card.cost) selectHandCard(card.uid); }
  executeTurnQueue();
}

function finishRaidBattle() {
  if (!btl || btl.finished) return;
  btl.finished = true; btl.resolving = false;
  playSfx("win");

  const totalDmg = btl.totalDamageDealt || 0;
  const res = typeof btl.ctx?.onRaidFinish === "function"
    ? btl.ctx.onRaidFinish(totalDmg)
    : { tier: { rank: "B", gems: 80, tickets: 1, credits: 6000 }, isNewBest: false, bestBonus: 0, newlyDiscovered: [] };

  const tier = res.tier || {};
  const isSecret = !!tier.secret;
  const rankColor = tier.color || "#ffd000";
  const secretList = Array.isArray(res.newlyDiscovered) ? res.newlyDiscovered : [];

  const discoveryHtml = secretList.length > 0 ? `
    <div style="background:linear-gradient(135deg, rgba(255,208,0,0.22), rgba(181,101,255,0.25)); border:2px solid #ffd000; border-radius:10px; padding:8px 10px; margin-top:9px; font-size:11.5px; font-weight:900; text-align:left;">
      ✨ 隠しランク新発見！（${secretList.length}段階解放）<br>
      ${secretList.map(s => `
        <div style="margin-top:4px; color:${s.color || "#ffd000"};">
          🌌 Rank ${escapeHtml(s.rank)}『${escapeHtml(s.label)}』：💎+${s.discoverGems} / 💠クレスト+${s.discoverCrests}${s.title ? ` / 🏅称号` : ""}
        </div>
      `).join("")}
    </div>
  ` : "";

  const modal = document.getElementById("modal-battle-result");
  const body = document.getElementById("btl-result-modal-body");
  body.innerHTML = `
    <div style="font-size:46px; margin-bottom:2px;">${isSecret ? "🌌" : "☄️"}</div>
    ${isSecret ? `<span class="tag" style="background:${rankColor}; color:#111; font-weight:900; margin-bottom:4px;">✨ SECRET RANK REACHED ✨</span>` : ""}
    <h3 style="margin:2px 0 4px; color:${rankColor}; font-size:21px;">
      Rank ${escapeHtml(tier.rank)}${tier.label ? `『${escapeHtml(tier.label)}』` : ""}
    </h3>
    <div style="font-size:22px; font-weight:900; color:var(--accent); margin:6px 0;">
      ${totalDmg.toLocaleString()} DMG ${res.isNewBest ? "🎉NEW!" : ""}
    </div>
    <div style="background:var(--surface-sub); border-radius:10px; padding:9px; font-size:12px; font-weight:900;">
      評価報酬：💎+${tier.gems} ｜ 🎟️パック券+${tier.tickets} ｜ 🪙+${(tier.credits || 0).toLocaleString()}${tier.crests ? ` ｜ 💠クレスト+${tier.crests}` : ""}
      ${res.bestBonus ? `<div style="color:#ff7b39; margin-top:4px;">👑 ハイスコア更新ボーナス：💎+${res.bestBonus}</div>` : ""}
    </div>
    ${discoveryHtml}
    <button class="btn-primary" style="width:100%; padding:13px; font-size:15px; margin-top:14px;" onclick="exitBattleArena(false)">極限作戦へ戻る</button>
  `;
  modal.classList.add("active");
}

function finishBattle(isWin) {
  if (!btl || btl.finished) return;
  btl.finished = true; btl.resolving = false;

  const modal = document.getElementById("modal-battle-result");
  const body = document.getElementById("btl-result-modal-body");

  if (!isWin) {
    playSfx("lose");
    const lvAdvice = (btl.lvGap > 0 || btl.softLvDiff > 0)
      ? `小隊のレベルが不足しています（現在平均Lv.${btl.avgLv} ／ 適正Lv.${btl.enemyTargetLv}）。育成クエストや開拓本部で戦力を整えて再挑戦しよう！`
      : `強敵に押し切られた……！防御・回復カードや元素反応、キャンプ飯、限界突破を見直して再挑戦しよう！`;
    body.innerHTML = `
      <div style="font-size:48px; margin-bottom:4px;">💀</div>
      <h3 style="margin:0 0 6px; color:#ff595e; font-size:20px;">作戦撤退……</h3>
      <p style="font-size:12px; color:var(--muted); margin:0 0 14px; line-height:1.5;">${lvAdvice}</p>
      <button class="btn-primary" style="width:100%; padding:12px; font-size:15px;" onclick="exitBattleArena(false)">拠点・マップへ戻る</button>
    `;
    modal.classList.add("active");
    return;
  }

  playSfx("win");
  const rawId = (btl.rawEnemy || btl.enemy).id;
  markBattleClearedForAuto(rawId, btl.ctx);

  if (btl.growthQuestId) {
    state.clearedGrowthQuests = state.clearedGrowthQuests || [];
    if (!state.clearedGrowthQuests.includes(btl.growthQuestId)) {
      state.clearedGrowthQuests.push(btl.growthQuestId);
    }
  }

  if (state.camp?.activeBuff) state.camp.activeBuff = null;

  const tier = HUNT_TIERS[btl.tierId || 0] || HUNT_TIERS[0];
  const rw = btl.enemy.rewards;
  const rwMult = btl.ctx?.rwMult || 1.0;
  const creditMult = (btl.pioneer?.creditMult || 1.0) * rwMult;
  const isManual = !btl.usedAuto;
  const brokenParts = btl.parts.filter(p => p.broken);
  const huntRes = typeof recordHuntVictory === "function" ? recordHuntVictory(btl.rawEnemy || btl.enemy, brokenParts.length) : { isFirstClear: false, dropTickets: 1 };

  const gainCredits = Math.round((rw.credits || 1000) * creditMult);
  const gainBooks = Math.round((rw.books || 2) * rwMult);
  const gainCores = Math.max(rw.cores || 0, Math.round((rw.cores || 1) * rwMult));
  const gainGems = Math.round((rw.gems || 20) * (1 + (btl.tierId || 0) * 0.45));
  const extraTk = btl.ctx?.extraTickets || 0;

  state.credits += gainCredits;
  state.expBooks = (state.expBooks || 0) + gainBooks;
  state.cores = (state.cores || 0) + gainCores;
  if (extraTk > 0) state.cardTickets = (state.cardTickets || 0) + extraTk;
  state.playerExp = (state.playerExp || 0) + Math.round((rw.rankExp || 15) * rwMult);
  while (state.playerExp >= state.playerRank * 100) { state.playerExp -= state.playerRank * 100; state.playerRank += 1; }

  let tierFirstHtml = "";
  const isHuntBattle = !!(btl.ctx?.isTieredHunt || !btl.ctx);
  if (isHuntBattle && !isTierFirstCleared(rawId, tier.id)) {
    state.huntFirstClears = state.huntFirstClears || {};
    state.huntFirstClears[`${rawId}_t${tier.id}`] = true;
    state.gems += tier.firstGems;
    state.cardTickets = (state.cardTickets || 0) + tier.firstTk;
    if (tier.firstCrest > 0) state.arcCrests = (state.arcCrests || 0) + tier.firstCrest;
    tierFirstHtml = `
      <div style="background:rgba(243,207,0,0.18); border:2px solid #f3cf00; border-radius:10px; padding:7px; font-size:11.5px; color:#f3cf00; font-weight:900; margin-top:8px;">
        👑 【${tier.label}】初回撃破ボーナス！<br>
        💎+${tier.firstGems.toLocaleString()} ／ 🎟️パック券+${tier.firstTk}${tier.firstCrest ? ` ／ 💠クレスト+${tier.firstCrest}` : ""}
      </div>
    `;
  }

    let bonusHtml = "";
  if (isManual) {
    const actPt = rw.activityPt || 10;
    if (!isHuntBattle) state.gems += gainGems;
    state.activityPt = (state.activityPt || 0) + actPt;
    state.materials = state.materials || {};
    brokenParts.forEach(p => { state.materials[p.drop] = (state.materials[p.drop] || 0) + 1; });
    const manualGemText = isHuntBattle ? "" : `💎+${gainGems} / `;
    bonusHtml = `<div style="background:rgba(24,184,138,0.16); border:1.5px solid #18b88a; border-radius:10px; padding:7px; font-size:11px; color:#18b88a; font-weight:900; margin-top:8px;">🎮 手動撃破報酬：${manualGemText}🎟️パック券+${(huntRes.dropTickets || 1) + extraTk}${brokenParts.length ? `<br>💥部位破壊：${brokenParts.map(p => p.drop).join("・")}` : ""}</div>`;
  } else {
    bonusHtml = `<div style="font-size:11px; color:#ff9f1c; font-weight:800; margin-top:8px;">🤖 AUTO周回クリア</div>`;
  }

  let hubNoteHtml = "";
  if (window.MF_REWARD_HUB?.onBattleWin) {
    const hubRes = window.MF_REWARD_HUB.onBattleWin({
      enemyId: rawId,
      tierId: btl.tierId || 0,
      isHunt: isHuntBattle,
      turns: btl.turn,
      isManual,
      reactions: btl.stats?.reactions || 0,
      chains3: btl.stats?.chains3 || 0,
      partBreaks: btl.stats?.partBreaks || 0,
      usedElements: btl.stats?.usedElements || [],
      partyElements: (btl.members || []).map(m => m.element)
    });
    if (hubRes?.unlockedLabels?.length) {
      hubNoteHtml = `<div style="background:rgba(56,163,255,0.18); border:1.5px solid #38a3ff; border-radius:10px; padding:6px 8px; font-size:11px; font-weight:900; margin-top:7px;">🏅 達成：${hubRes.unlockedLabels.map(x => escapeHtml(x)).join(" / ")}</div>`;
    }
  }

  const growthUnlockHtml = btl.growthQuestId
    ? `<div style="font-size:11px; color:#38a3ff; font-weight:900; margin-top:6px;">⚡ この育成クエストの『1周周回ボタン』が利用可能になりました！</div>`
    : "";

  const firstHtml = huntRes.isFirstClear
    ? `<div style="font-size:11px; color:#ffd000; font-weight:900; margin-top:6px;">📓 初討伐達成！調査ノート報酬＆AUTO周回が解放されました！</div>` : "";

  saveGame(); renderTopBar();
  const nextLabel = btl.ctx?.returnView === "story" ? "▶ 次の物語・探索へ進む" : "✅ 戦利品を受け取って次へ";
  body.innerHTML = `
    <div style="font-size:48px; margin-bottom:2px;">🏆</div>
    <h3 style="margin:0 0 4px; color:#18b88a; font-size:20px;">討伐完了！</h3>
    <div style="font-size:11px; color:var(--muted); margin-bottom:8px;">${escapeHtml(btl.enemy.name)}（${btl.turn}ターン撃破）</div>
    <div style="background:var(--surface-sub); border-radius:10px; padding:8px; font-size:12px; font-weight:900;">🪙 +${gainCredits.toLocaleString()} ｜ 📘 記録+${gainBooks} ｜ 💠 コア+${gainCores}</div>
    ${tierFirstHtml}${bonusHtml}${hubNoteHtml}${growthUnlockHtml}${firstHtml}
    <button class="btn-primary" style="width:100%; padding:13px; font-size:15px; margin-top:14px;" onclick="exitBattleArena(true)">${nextLabel}</button>
  `;
  modal.classList.add("active");
}

function attachHandSwipeHandlers() {
  const cards = document.querySelectorAll("#btl-hand-tray .tcg-card");
  cards.forEach(el => {
    const uid = Number(el.dataset.uid);
    let sx = 0, sy = 0, lifting = false;
    const setDropHighlight = (on) => { const s = document.querySelector("#btl-chain-slots .pm-slot.empty"); if (s) s.classList.toggle("drop-ready", on); };
    el.addEventListener("touchstart", e => { if (e.target.closest(".tcg-q-btn")) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; lifting = false; }, { passive: true });
    el.addEventListener("touchmove", e => {
      if (e.target.closest(".tcg-q-btn") || !btl || btl.resolving) return;
      const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (!lifting && dy < -15 && Math.abs(dy) > Math.abs(dx) * 1.15) { lifting = true; el.classList.add("is-lifting"); setDropHighlight(true); }
      if (lifting) { e.preventDefault(); el.style.transform = `translateY(${Math.max(-92, Math.min(0, dy))}px) scale(1.07)`; }
    }, { passive: false });
    el.addEventListener("touchend", e => {
      if (!lifting) return;
      const dy = (e.changedTouches[0]?.clientY || sy) - sy;
      el.classList.remove("is-lifting"); el.style.transform = ""; setDropHighlight(false); lifting = false;
      if (dy < -40) { el.dataset.swipedAt = String(Date.now()); selectHandCard(uid); }
    });
    el.addEventListener("click", e => { if (e.target.closest(".tcg-q-btn") || Date.now() - Number(el.dataset.swipedAt || 0) < 420) return; selectHandCard(uid); });
  });
}

function renderBattleHUD() {
  if (!btl) return;
  document.getElementById("btl-turn-badge").textContent = btl.isRaid ? `TURN ${btl.turn}/${btl.raidMaxTurns}` : `TURN ${btl.turn}`;
  document.getElementById("btl-enemy-name").textContent = `${btl.enraged ? "💢" : ""}${btl.enemy.name}`;

  const stage = document.getElementById("btl-stage");
  if (stage) {
    const baseCls = btl.enemy.isRadiant || btl.tierId >= 4 ? "stage-radiant" : (btl.isBoss ? "stage-boss" : "stage-field");
    stage.className = `battle-stage ${baseCls} ${btl.enraged || btl.lvGap > 0 || btl.softLvDiff >= 5 ? "stage-enraged" : ""}`;
  }

  const elTag = btl.attachedElement ? `${window.MF_DATA.ELEMENTS[btl.attachedElement].icon}付着` : "無付着";
  const debuffs = [elTag];
  if (btl.isRaid) debuffs.push(`☄️累計 ${btl.totalDamageDealt.toLocaleString()}`);
  if (btl.stunned) debuffs.push("💫体勢崩壊");
  if (btl.lvGap > 0 || btl.softLvDiff >= 5) debuffs.push("☠️強大な瘴気");
  if (btl.enraged) debuffs.push("💢怒り覚醒");
  if (btl.shredTurns > 0) debuffs.push("🎯装甲脆弱");
  if (btl.electroTurns > 0) debuffs.push("⚡帯電");
  document.getElementById("btl-enemy-status").textContent = debuffs.join(" / ");

  document.getElementById("btl-hp-fill").style.width = btl.isRaid ? "100%" : `${Math.round((btl.hp / btl.maxHp) * 100)}%`;
  document.getElementById("btl-hp-text").textContent = btl.isRaid
    ? `☄️ 総ダメージ：${btl.totalDamageDealt.toLocaleString()}`
    : `HP ${btl.hp.toLocaleString()} / ${btl.maxHp.toLocaleString()}`;
  document.getElementById("btl-stagger-fill").style.width = btl.stunned ? "100%" : `${Math.round((btl.stagger / btl.maxStagger) * 100)}%`;
  document.getElementById("btl-stagger-text").textContent = btl.stunned ? "💫 BREAK" : "体勢ゲージ";

  const it = btl.intent;
  document.getElementById("btl-intent-box").innerHTML = `
    <div style="font-size:11.5px; font-weight:900;">${it.icon} ${escapeHtml(it.name)} <span style="opacity:0.85; font-size:10px;">【${escapeHtml(it.threat || "警戒")}】</span></div>
    <div style="font-size:10px; opacity:0.9;">${escapeHtml(it.hint)}</div>
  `;

  document.getElementById("btl-parts-row").innerHTML = btl.parts.map((p, i) => `<button class="btn-xs ${i === btl.targetPartIdx && !p.broken ? "btn-primary" : ""}" style="opacity:${p.broken ? 0.45 : 1};" onclick="btl.targetPartIdx=${i}; renderBattleHUD();" ${p.broken ? "disabled" : ""}>${p.broken ? "💥破壊済" : "🎯"} ${p.name}</button>`).join("");

  document.getElementById("btl-deck-count").textContent = btl.drawPile.length;
  document.getElementById("btl-discard-count").textContent = btl.discardPile.length;
  document.getElementById("btl-chain-slots").innerHTML = [0, 1, 2].map(i => {
    const c = btl.queue[i];
    if (!c) return `<div class="pm-slot empty"><span class="pm-slot-num">${i + 1}st</span><span style="font-size:9px; opacity:0.7;">空き枠</span></div>`;
    const el = window.MF_DATA.ELEMENTS[c.element];
    return `<div class="pm-slot filled el-pat-${c.element}" onclick="removeQueueCard(${i})"><div style="font-size:9px; font-weight:900; color:#ffd000;">${i + 1}番目 ${el.icon}</div><div style="font-size:20px; line-height:1.1;">${c.icon}</div><div style="font-size:9.5px; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; width:100%;">${escapeHtml(c.name)}</div><div style="font-size:8px; color:#ccc;">戻す</div></div>`;
  }).join("");

  document.getElementById("btl-preview").textContent = buildQueuePreviewText();
  document.getElementById("btl-log-box").innerHTML = btl.log.slice(0, 2).map(l => `<div>${escapeHtml(l)}</div>`).join("");
  document.getElementById("btl-team-hp-fill").style.width = `${Math.round((btl.teamHp / btl.teamMaxHp) * 100)}%`;
  document.getElementById("btl-team-hp-text").textContent = `小隊HP ${btl.teamHp.toLocaleString()} / ${btl.teamMaxHp.toLocaleString()}`;
  document.getElementById("btl-shield-text").textContent = btl.shield > 0 ? "🛡️防壁展開中" : "";

  const totalQGain = btl.queue.reduce((s, c) => s + (c.apGain || 0), 0);
  const estCarry = Math.min(4, Math.min(totalQGain, btl.ap));
  const orbs = Array.from({ length: Math.max(btl.maxAp, btl.ap) }, (_, i) => `<span class="ap-orb ${i < btl.ap ? "lit" : ""}"></span>`).join("");
  document.getElementById("btl-ap-orbs").innerHTML = `AP ${orbs} <strong>${btl.ap}/${btl.maxAp}</strong>${estCarry > 0 ? ` <span style="color:#ffd000; font-size:10px;">(次T+${estCarry})</span>` : ""}`;
  document.getElementById("btl-ex-text").textContent = `🌟EX ${btl.exGauge}%`;
  document.getElementById("btl-ex-fill").style.width = `${btl.exGauge}%`;
  const execBtn = document.getElementById("btn-btl-exec");
  if (execBtn) execBtn.disabled = btl.resolving || btl.finished;

  document.getElementById("btl-hand-tray").innerHTML = btl.hand.map(c => {
    const el = window.MF_DATA.ELEMENTS[c.element];
    const canPlay = !btl.resolving && btl.ap >= c.cost && btl.queue.length < 3;
    const typeLabel = { attack: "攻撃", break: "崩し", guard: "防御", buff: "戦術", heal: "回復", ult: "EX必殺" }[c.type] || "";
    const ch = !String(c.ownerName || "").startsWith("戦術札") ? getCharProfile(c.charId) : null;
    const holoCls = (c.rarity === "SSR" || c.isUlt || c.isLimitedCard) ? "holo-card" : "";
    const artWindow = ch
      ? `<div class="tcg-art-box">${window.MF_SPRITES.portraitHTML(ch, "cutin")}<span class="tcg-art-badge">${c.icon}</span></div>`
      : `<div class="tcg-art-box tactic-art"><span class="tcg-big-icon">${c.icon}</span><span class="tcg-rar-badge">${c.rarity || "R"}</span></div>`;
    return `
      <div class="tcg-card el-pat-${c.element} type-${c.type} ${holoCls} ${canPlay ? "" : "disabled-card"}" data-uid="${c.uid}">
        <div class="tcg-head"><span class="tcg-name">${escapeHtml(c.name)}</span><span class="tcg-cost">${c.cost}</span></div>
        ${artWindow}
        <div class="tcg-meta"><span>${el.icon}${typeLabel}</span><span style="color:#ffd000;">${escapeHtml(c.ownerName || "")}</span></div>
        <div class="tcg-foot"><span class="tcg-sum">${escapeHtml(c.summary || "")}</span><button class="tcg-q-btn" onclick="event.stopPropagation(); openBattleCardDetail(${c.uid});" ontouchstart="event.stopPropagation();">？</button></div>
      </div>
    `;
  }).join("");

  attachHandSwipeHandlers();
}

// =========================================================
// ⚡ 育成クエスト：一度クリアしたらボタンで1周ずつ即周回
// =========================================================
function getGrowthQuestsCatalog() {
  try {
    if (typeof GROWTH_QUESTS !== "undefined" && Array.isArray(GROWTH_QUESTS)) return GROWTH_QUESTS;
  } catch (_) {}
  if (Array.isArray(window.GROWTH_QUESTS)) return window.GROWTH_QUESTS;
  if (Array.isArray(window.MF_DATA?.GROWTH_QUESTS)) return window.MF_DATA.GROWTH_QUESTS;
  return [];
}

function isGrowthQuestCleared(qId) {
  if (!state || !qId) return false;
  if (Array.isArray(state.clearedGrowthQuests) && state.clearedGrowthQuests.includes(qId)) return true;

  const q = getGrowthQuestsCatalog().find(x => x.id === qId);
  const clearedKeys = state.clearedBattleKeys || [];
  if (q && clearedKeys.length > 0) {
    const title = q.title || q.name || "";
    if (title && clearedKeys.some(k => String(k).includes(title))) return true;
    if (q.enemyId && title && clearedKeys.includes(`${q.enemyId}::${title}`)) return true;
  }
  return false;
}

function sweepGrowthQuestOnce(qId) {
  if (!isGrowthQuestCleared(qId)) {
    playSfx("tap");
    showToast("🔒 一度バトルでクリアすると1周周回ボタンが解放されます！");
    return;
  }
  const q = getGrowthQuestsCatalog().find(x => x.id === qId);
  if (!q) { showToast("クエスト情報が見つかりませんでした"); return; }

  if (typeof updateEnergyRegen === "function") updateEnergyRegen();
  const enCost = Number(q.enCost ?? 15);
  const curEn = Number(state.en || 0);
  const curReserve = Number(state.reserveEn || 0);

  if (curEn < enCost) {
    const need = enCost - curEn;
    if (curReserve >= need) {
      state.reserveEn = curReserve - need;
      state.en = curEn + need;
    } else {
      playSfx("tap");
      showToast(`⚡ EN不足（必要 ${enCost} ／ 現在 ${curEn}＋予備${curReserve}）`);
      return;
    }
  }
  state.en = Math.max(0, Number(state.en || 0) - enCost);

  const b = q.bonus || q.reward || {};
  const books = Number(b.books || 0);
  const credits = Number(b.credits || 0);
  const cores = Number(b.cores || 0);
  const tickets = Number(b.tickets || 0);

  if (books > 0) state.expBooks = Number(state.expBooks || 0) + books;
  if (credits > 0) state.credits = Number(state.credits || 0) + credits;
  if (cores > 0) state.cores = Number(state.cores || 0) + cores;
  if (tickets > 0) state.cardTickets = Number(state.cardTickets || 0) + tickets;

  state.playerExp = Number(state.playerExp || 0) + 20;
  while (state.playerExp >= state.playerRank * 100) {
    state.playerExp -= state.playerRank * 100;
    state.playerRank += 1;
  }

  saveGame();
  playSfx("gift");
  renderTopBar();
  if (typeof renderGrowthQuestList === "function") renderGrowthQuestList();

  if (curEn === 0) {
    if (window.MF_SEASON_PASS?.addPoints) window.MF_SEASON_PASS.addPoints(18, true);
    if (typeof addMissionProgress === "function") addMissionProgress("battle", 1);
  }

  const gains = [];
  if (books > 0) gains.push(`📘記録+${books}`);
  if (credits > 0) gains.push(`🪙+${credits.toLocaleString()}`);
  if (cores > 0) gains.push(`💠コア+${cores}`);
  if (tickets > 0) gains.push(`🎟️パック券+${tickets}`);
  showToast(`⚡ ${q.title} 1周周回！（EN-${enCost}）${gains.join(" / ")}`);
}

function enhanceGrowthQuestSweepButtons() {
  const box = document.getElementById("btl-growth-list");
  if (!box) return;
  box.querySelectorAll("button").forEach(btn => {
    const oc = btn.getAttribute("onclick") || "";
    const m = oc.match(/startGrowthQuest\(\s*['"]([^'"]+)['"]\s*\)/);
    if (!m) return;
    const qId = m[1];
    const parent = btn.parentNode;
    if (!parent || parent.querySelector(`.mf-sweep-btn[data-qid="${qId}"]`)) return;

    const cleared = isGrowthQuestCleared(qId);
    const sweepBtn = document.createElement("button");
    sweepBtn.className = cleared ? "btn-xs btn-primary mf-sweep-btn" : "btn-xs mf-sweep-btn";
    sweepBtn.dataset.qid = qId;
    sweepBtn.style.marginLeft = "5px";
    if (!cleared) {
      sweepBtn.style.opacity = "0.5";
      sweepBtn.textContent = "🔒 1周周回";
    } else {
      sweepBtn.textContent = "⚡ 1周周回";
    }
    sweepBtn.onclick = (e) => {
      e.stopPropagation();
      sweepGrowthQuestOnce(qId);
    };
    parent.insertBefore(sweepBtn, btn.nextSibling);
  });
}

window.sweepGrowthQuestOnce = sweepGrowthQuestOnce;
window.enhanceGrowthQuestSweepButtons = enhanceGrowthQuestSweepButtons;

(function installGrowthQuestSweepHooks() {
  const attach = () => {
    if (typeof window.startGrowthQuest === "function" && !window.startGrowthQuest._sweepHooked) {
      const origStart = window.startGrowthQuest;
      window.startGrowthQuest = function(qId) {
        activeGrowthQuestId = qId;
        const r = origStart.apply(this, arguments);
        setTimeout(() => { activeGrowthQuestId = null; }, 400);
        return r;
      };
      window.startGrowthQuest._sweepHooked = true;
    }

    if (typeof window.renderGrowthQuestList === "function" && !window.renderGrowthQuestList._sweepHooked) {
      const origRender = window.renderGrowthQuestList;
      window.renderGrowthQuestList = function() {
        const r = origRender.apply(this, arguments);
        enhanceGrowthQuestSweepButtons();
        return r;
      };
      window.renderGrowthQuestList._sweepHooked = true;
    }

    if (typeof window.setBattleSubTab === "function" && !window.setBattleSubTab._sweepHooked) {
      const origTab = window.setBattleSubTab;
      window.setBattleSubTab = function() {
        const r = origTab.apply(this, arguments);
        setTimeout(enhanceGrowthQuestSweepButtons, 30);
        return r;
      };
      window.setBattleSubTab._sweepHooked = true;
    }

    enhanceGrowthQuestSweepButtons();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(attach, 120));
  else setTimeout(attach, 120);
})();

// =========================================================
// 🛡️ チェイン発動フリーズ完全修正・安全進行パッチ
// =========================================================
(function installBattleExecutionSafetyPatch() {
  let execWatchdog = null;

  function clearExecWatchdog() {
    if (execWatchdog) {
      clearTimeout(execWatchdog);
      execWatchdog = null;
    }
  }

  function safeElInfo(elementKey) {
    return window.MF_DATA?.ELEMENTS?.[elementKey] || { icon: "✨", name: "煌", color: "#ffd000" };
  }

  function safeHud() {
    try {
      if (typeof window.renderBattleHUD === "function") window.renderBattleHUD();
      else if (typeof renderBattleHUD === "function") renderBattleHUD();
    } catch (err) {
      console.error("[renderBattleHUD error]", err);
      const execBtn = document.getElementById("btn-btl-exec");
      if (execBtn && btl) execBtn.disabled = !!(btl.resolving || btl.finished);
    }
  }

  // 1. カード個別解決（resolveSingleCard）の欠損補完＆例外保護
  const origResolveSingle = typeof window.resolveSingleCard === "function" ? window.resolveSingleCard : null;
  window.resolveSingleCard = function(card, isThirdChain) {
    if (!btl || !card) return;
    if (!card.element || !window.MF_DATA?.ELEMENTS?.[card.element]) {
      card.element = btl.members?.[0]?.element || "arc";
    }
    if (!card.icon) card.icon = "✨";
    if (!card.name) card.name = "戦術行動";
    if (!Array.isArray(btl.members) || btl.members.length === 0) {
      btl.members = [{ id: "protagonist", name: "隊長", emoji: "⚔️", element: "arc", atk: 300, maxHp: 1500, def: 100 }];
    }

    try {
      if (origResolveSingle) origResolveSingle.call(this, card, isThirdChain);
    } catch (err) {
      console.error("[resolveSingleCard error]", err, card);
      const elInfo = safeElInfo(card.element);
      pushBattleLog(`⚠️ 処理補正：${card.name}（${err?.message || "err"}）`);
      if (typeof showToast === "function") showToast(`⚠️ カード処理エラー補正：${err?.message || err}`);
      if (card.power && !btl.finished) {
        const atk = btl.members[0]?.atk || 300;
        const dmg = Math.max(1, Math.round(atk * Number(card.power || 1)));
        dealDamageToEnemy(dmg);
        spawnBattleFloat(`-${dmg.toLocaleString()}`, elInfo.color);
      }
    }
  };
  try { resolveSingleCard = window.resolveSingleCard; } catch (_) {}

  // 2. 敵ターン処理（resolveEnemyTurn）の例外保護＆自動復帰ウォッチドッグ
  const origResolveEnemy = typeof window.resolveEnemyTurn === "function" ? window.resolveEnemyTurn : null;
  window.resolveEnemyTurn = function() {
    clearExecWatchdog();
    if (!btl || btl.finished) return;
    const turnAtCall = btl.turn;

    try {
      if (origResolveEnemy) origResolveEnemy.call(this);
    } catch (err) {
      console.error("[resolveEnemyTurn error]", err);
      pushBattleLog(`⚠️ 敵ターン処理補正：${err?.message || "err"}`);
      if (typeof showToast === "function") showToast(`⚠️ 敵ターンエラー補正：${err?.message || err}`);
      btl.turn = (btl.turn || 1) + 1;
      btl.ap = btl.maxAp || 4;
      btl.turnBaseAp = btl.ap;
      btl.apGainThisTurn = 0;
      btl.resolving = false;
      try { drawCards(Math.max(2, 5 - btl.hand.length)); } catch (_) {}
      safeHud();
      return;
    }

    execWatchdog = setTimeout(() => {
      if (btl && !btl.finished && btl.resolving && btl.turn === turnAtCall) {
        btl.turn += 1;
        btl.ap = btl.maxAp || 4;
        btl.turnBaseAp = btl.ap;
        btl.apGainThisTurn = 0;
        btl.resolving = false;
        try { drawCards(Math.max(2, 5 - btl.hand.length)); } catch (_) {}
        safeHud();
      }
    }, Math.max(2800, getStepDelay(2600)));
  };
  try { resolveEnemyTurn = window.resolveEnemyTurn; } catch (_) {}

  // 3. チェイン発動（executeTurnQueue）の完全保護版
  window.executeTurnQueue = function() {
    if (!btl || btl.resolving || btl.finished) return;
    if (btl.queue.length === 0 && !confirm("カードを1枚も出さずにターン終了しますか？")) return;

    clearExecWatchdog();
    btl.resolving = true;
    btl.counterMult = 0;
    btl.apGainThisTurn = 0;

    const cardsToRun = [...btl.queue];
    btl.queue = [];
    const hasFullChain = cardsToRun.length === 3;
    if (hasFullChain && btl.stats) btl.stats.chains3 += 1;

    safeHud();

    let step = 0;
    const runNext = () => {
      clearExecWatchdog();
      if (!btl || btl.finished) return;

      if (step >= cardsToRun.length) {
        setTimeout(() => window.resolveEnemyTurn(), getStepDelay(1200));
        return;
      }

      const card = cardsToRun[step];
      const isHeavy = !!(card && (card.isUlt || card.isLimitedCard || card.cost >= 2 || card.type === "break" || card.counterMult || card.rarity === "SSR" || card.rarity === "UR"));

      try {
        window.resolveSingleCard(card, hasFullChain && step === 2);
        if (card && !card.isUlt) btl.discardPile.push(card);
      } catch (err) {
        console.error("[runNext error]", err);
        pushBattleLog(`⚠️ 行動処理エラー：${err?.message || "err"}`);
      }

      safeHud();
      step += 1;

      if (btl && !btl.finished) {
        setTimeout(runNext, getStepDelay(isHeavy ? 1800 : 1350));
      }
    };

    setTimeout(runNext, getStepDelay(400));
  };
  try { executeTurnQueue = window.executeTurnQueue; } catch (_) {}
})();

// =========================================================
// 💥 チャージ中の崩しカード「行動キャンセル」＋ レイド5T終了保証パッチ
// =========================================================
(function installChargeCancelFix() {
  function isBreakTacticCard(card) {
    if (!card) return false;
    if (card.type === "break" || card.isBreakCard) return true;
    if (Number(card.guardBreakMult || 0) > 0) return true;
    const text = `${card.name || ""} ${card.summary || ""} ${card.desc || ""}`;
    return /崩し|行動キャンセル|チャージ中断/.test(text);
  }

  function isEnemyChargingNow() {
    if (typeof btl === "undefined" || !btl) return false;
    const intent = btl.enemyIntent || btl.intent;
    if (intent === "charge") return true;
    if (intent && typeof intent === "object") {
      if (intent.type === "charge" || intent.kind === "charge" || intent.isCharge) return true;
      const label = `${intent.name || ""} ${intent.label || ""} ${intent.text || ""}`;
      if (/チャージ|溜め|大技準備|詠唱/.test(label)) return true;
    }
    if (btl.enemyCharging || btl.isCharging) return true;
    const intentEl = document.getElementById("btl-enemy-intent");
    if (intentEl && /チャージ|溜め|大技準備/.test(intentEl.textContent || "")) return true;
    return false;
  }

  function triggerRaidFinishSafely() {
    if (!btl || btl.finished || btl._raidEnding) return false;
    btl._raidEnding = true;
    if (typeof finishRaidBattle === "function") {
      finishRaidBattle();
      return true;
    }
    btl.finished = true;
    if (typeof btl.onRaidFinish === "function") {
      btl.onRaidFinish(Number(btl.raidTotalDamage || btl.totalDamage || 0));
    }
    return true;
  }

  // 1. 崩しカード使用時にチャージ中なら確実にキャンセルフラグを立てる
  if (typeof window.resolveSingleCard === "function" && !window.resolveSingleCard._chargeCancelFixed) {
    const prevResolve = window.resolveSingleCard;
    window.resolveSingleCard = function(card, isThirdChain) {
      const wasCharging = isEnemyChargingNow();
      const isBreak = isBreakTacticCard(card);
      const res = prevResolve.apply(this, arguments);

      if (btl && !btl.finished && wasCharging && isBreak && !btl._chargeCancelled) {
        btl.stunned = true;
        btl.enemyStunned = true;
        btl.enemyCharging = false;
        btl.isCharging = false;
        btl._chargeCancelled = true;

        if (typeof pushBattleLog === "function") {
          pushBattleLog(`💥 【行動キャンセル】${card.name || "崩し"}で敵のチャージを強制中断！`);
        }
        if (typeof spawnBattleFloat === "function") {
          spawnBattleFloat("CANCEL!!", "#00f0ff");
        }
        if (typeof playSfx === "function") playSfx("break");

        const intentEl = document.getElementById("btl-enemy-intent");
        if (intentEl) intentEl.textContent = "💫 行動キャンセル（スタン中）";
      }
      return res;
    };
    window.resolveSingleCard._chargeCancelFixed = true;
    try { resolveSingleCard = window.resolveSingleCard; } catch (_) {}
  }

  // 2. 敵ターン処理：キャンセル時は攻撃をスキップしつつ、レイド最終ターンなら確実に終了させる
  if (typeof window.resolveEnemyTurn === "function" && !window.resolveEnemyTurn._chargeCancelFixed) {
    const prevEnemyTurn = window.resolveEnemyTurn;
    window.resolveEnemyTurn = function() {
      if (btl && !btl.finished && (btl._chargeCancelled || btl.stunned || btl.enemyStunned)) {
        btl._chargeCancelled = false;
        btl.stunned = false;
        btl.enemyStunned = false;
        btl.enemyCharging = false;
        btl.isCharging = false;

        if (typeof pushBattleLog === "function") {
          pushBattleLog("💫 行動キャンセル！敵は体勢を崩して動けない！");
        }
        if (typeof spawnBattleFloat === "function") {
          spawnBattleFloat("STUNNED!", "#ffd13b");
        }

        const delay = typeof getStepDelay === "function" ? getStepDelay(700) : 700;
        setTimeout(() => {
          if (!btl || btl.finished) return;

          // レイドの最終ターン（5T目）が終わったら次ターンへ行かず即座に集計終了
          const maxT = Number(btl.raidMaxTurns || 5);
          if (btl.isRaid && (btl.turn || 1) >= maxT) {
            triggerRaidFinishSafely();
            return;
          }

          btl.turn = (btl.turn || 1) + 1;
          const carryAp = Math.min(4, Number(btl.ap || 0));
          btl.ap = Math.min(8, (btl.maxAp || 4) + carryAp);
          btl.turnBaseAp = btl.ap;
          btl.apGainThisTurn = 0;
          if (typeof pickNextEnemyIntent === "function") {
            try { pickNextEnemyIntent(); } catch (_) {}
          }
          if (typeof drawCards === "function") {
            try { drawCards(Math.max(2, 5 - (btl.hand?.length || 0))); } catch (_) {}
          }
          btl.resolving = false;
          if (typeof renderBattleHUD === "function") renderBattleHUD();
        }, delay);
        return;
      }
      return prevEnemyTurn.apply(this, arguments);
    };
    window.resolveEnemyTurn._chargeCancelFixed = true;
    try { resolveEnemyTurn = window.resolveEnemyTurn; } catch (_) {}
  }

  // 3. 安全ガード：万が一レイドで6ターン目に入りそうになっても即終了させる
  if (typeof window.renderBattleHUD === "function" && !window.renderBattleHUD._raidTurnGuard) {
    const origHud = window.renderBattleHUD;
    window.renderBattleHUD = function() {
      const r = origHud.apply(this, arguments);
      if (btl && !btl.finished && !btl._raidEnding && btl.isRaid && !btl.resolving) {
        const maxT = Number(btl.raidMaxTurns || 5);
        if ((btl.turn || 1) > maxT) {
          setTimeout(triggerRaidFinishSafely, 120);
        }
      }
      return r;
    };
    window.renderBattleHUD._raidTurnGuard = true;
    try { renderBattleHUD = window.renderBattleHUD; } catch (_) {}
  }
})();
