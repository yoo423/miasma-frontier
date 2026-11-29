let cookCursor = 0;
let cookDir = 1;
let cookAnimId = null;
let cookingActive = false;

const CAMP_FACILITY_MAX_LV = 10;

// 選択式・製造オーダー一覧（コスト消費＋時間経過で完成）
const CAMP_PROD_RECIPES = [
  {
    id: "mine_ore",
    icon: "⛏️",
    name: "アーク結晶鉱の集中採掘",
    desc: "各種製造や施設強化の基礎となる鉱石を採掘します",
    reqLabLv: 1,
    durationMin: 30,
    costCredits: 2500,
    costOre: 0,
    costCores: 0,
    rewardType: "ore",
    rewardName: "アーク結晶鉱",
    baseAmount: 18
  },
  {
    id: "trade_credits",
    icon: "🪙",
    name: "精錬資金の委託取引",
    desc: "採掘したアーク結晶鉱を精錬し、軍資金へ換金します",
    reqLabLv: 1,
    durationMin: 40,
    costCredits: 0,
    costOre: 22,
    costCores: 0,
    rewardType: "credits",
    rewardName: "クレジット",
    baseAmount: 16000
  },
  {
    id: "parse_books",
    icon: "📘",
    name: "作戦記録の精密解析",
    desc: "鉱石と資金を投じて隊員育成用の作戦記録を生成します",
    reqLabLv: 1,
    durationMin: 50,
    costCredits: 12000,
    costOre: 14,
    costCores: 0,
    rewardType: "books",
    rewardName: "作戦記録",
    baseAmount: 18
  },
  {
    id: "grow_bouquet",
    icon: "💐",
    name: "アーク花のブーケ栽培",
    desc: "隊員との絆を深めるブーケを温室ラインで育成します",
    reqLabLv: 2,
    durationMin: 75,
    costCredits: 20000,
    costOre: 18,
    costCores: 0,
    rewardType: "bouquets",
    rewardName: "アーク花のブーケ",
    baseAmount: 2
  },
  {
    id: "refine_cores",
    icon: "💠",
    name: "元素コアの高圧精製",
    desc: "昇格やカード強化に使う希少な元素コアを精製します",
    reqLabLv: 3,
    durationMin: 110,
    costCredits: 32000,
    costOre: 32,
    costCores: 0,
    rewardType: "cores",
    rewardName: "元素コア",
    baseAmount: 3
  },
  {
    id: "synth_prism",
    icon: "✨",
    name: "高純度アーク・プリズム合成",
    desc: "極限鍛造・上位クラフト用の希少結晶を合成します",
    reqLabLv: 5,
    durationMin: 180,
    costCredits: 75000,
    costOre: 65,
    costCores: 3,
    rewardType: "prism",
    rewardName: "純度100%アーク・プリズム",
    baseAmount: 1
  }
];

function getCampSave() {
  state.camp = state.camp || {
    minerLv: 1,
    smelterLv: 1,
    labLv: 1,
    linkedBeast: "none",
    lastCollectTime: Date.now(),
    activeBuff: null,
    selectedRecipeId: "mine_ore",
    activeOrder: null
  };
  if (!state.camp.selectedRecipeId) state.camp.selectedRecipeId = "mine_ore";
  if (typeof state.camp.activeOrder === "undefined") state.camp.activeOrder = null;
  return state.camp;
}

const CAMP_KNOWN_BOSS_IDS = new Set([
  "moss_behemoth", "radiant_behemoth",
  "thunder_wyvern", "radiant_wyvern",
  "glacial_mammoth", "radiant_mammoth",
  "magma_salamander", "radiant_salamander",
  "abyss_kraken", "radiant_kraken",
  "spire_seraph", "radiant_zero"
]);

function isCampStoryBoss(en) {
  if (window.MF_STORY_BOSS_HELPER?.isStoryBossEnemy) {
    return window.MF_STORY_BOSS_HELPER.isStoryBossEnemy(en);
  }
  if (!en || !en.id) return false;
  if (CAMP_KNOWN_BOSS_IDS.has(en.id)) return true;
  return !!(en.isBoss || en.isRadiant || (Array.isArray(en.parts) && en.parts.length >= 2) || en.image);
}

function isCampBossDefeated(enemyId) {
  if (!enemyId || enemyId === "none") return true;
  if (window.MF_STORY_BOSS_HELPER?.isStoryBossDefeated) {
    return window.MF_STORY_BOSS_HELPER.isStoryBossDefeated(enemyId);
  }
  try {
    if (typeof getHuntEntry === "function" && (getHuntEntry(enemyId)?.kills || 0) > 0) return true;
  } catch (_) {}
  const log = state?.huntLog || state?.bestiary || {};
  return (log[enemyId]?.kills || 0) > 0;
}

// ストーリー撃破ボスに応じた生体リンク（最大2.2倍程度の適正バランスへ調整）
function getCampBeastLinks() {
  const list = [
    {
      id: "none",
      enemyId: null,
      name: "未リンク（標準稼働）",
      emoji: "⚙️",
      bonusText: "稼働効率 1.00倍",
      mult: 1.0,
      unlocked: true,
      bossNum: 0
    }
  ];

  const bosses = (window.MF_DATA?.ENEMIES || []).filter(isCampStoryBoss);
  bosses.forEach((en, idx) => {
    const mult = Number(Math.min(2.2, 1.1 + idx * 0.1).toFixed(2));
    const roleText = en.isRadiant ? "融光オーバークロック" : "主霧獣ジェネレーター";
    list.push({
      id: en.id,
      enemyId: en.id,
      name: en.name,
      emoji: en.emoji || "👑",
      bonusText: `${roleText} ${mult.toFixed(2)}倍`,
      mult,
      unlocked: isCampBossDefeated(en.id),
      bossNum: idx + 1
    });
  });

  return list;
}

function resolveActiveCampBeastLink(camp) {
  const links = getCampBeastLinks();
  const legacyMap = { wyvern: "thunder_wyvern" };
  if (legacyMap[camp.linkedBeast]) camp.linkedBeast = legacyMap[camp.linkedBeast];
  const current = links.find(b => b.id === camp.linkedBeast);
  if (!current || !current.unlocked) {
    camp.linkedBeast = "none";
    return links[0];
  }
  return current;
}

// 施設強化コスト計算（ヌルゲー防止：クレジット＋結晶鉱＋高Lvは元素コア消費）
function getCampFacilityUpgradeCost(lv) {
  if (lv >= CAMP_FACILITY_MAX_LV) return null;
  const credits = Math.round((7500 * Math.pow(lv, 1.75)) / 500) * 500;
  const ore = Math.round(10 * Math.pow(lv, 1.45));
  const cores = lv >= 3 ? Math.round(Math.pow(lv - 2, 1.45) * 1.5) : 0;
  return { credits, ore, cores };
}

// レシピの実効所要時間（精錬炉Lvと生体リンクで短縮）＆予想産出量（採掘リグLvとリンクで増加）
function calcCampRecipeSpec(rec, camp, activeLink) {
  const minerLv = Math.min(CAMP_FACILITY_MAX_LV, camp.minerLv || 1);
  const smelterLv = Math.min(CAMP_FACILITY_MAX_LV, camp.smelterLv || 1);
  const labLv = Math.min(CAMP_FACILITY_MAX_LV, camp.labLv || 1);

  const speedMult = (1 + (smelterLv - 1) * 0.12) * (1 + (activeLink.mult - 1) * 0.65);
  const durationMin = Math.max(8, Math.round(rec.durationMin / speedMult));

  const yieldMult = (1 + (minerLv - 1) * 0.1) * (1 + (activeLink.mult - 1) * 0.35);
  const amount = rec.rewardType === "prism"
    ? rec.baseAmount + (minerLv >= 8 ? 1 : 0)
    : Math.max(1, Math.round(rec.baseAmount * yieldMult));

  const critChance = Math.min(35, 5 + (labLv - 1) * 3); // 大成功（産出1.5倍）確率%
  return { durationMin, amount, critChance };
}

function formatCampRemainTime(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}時間${String(m).padStart(2, "0")}分`;
  if (m > 0) return `${m}分${String(s).padStart(2, "0")}秒`;
  return `${s}秒`;
}

function renderCampView() {
  renderTopBar();
  const camp = getCampSave();
  const activeLink = resolveActiveCampBeastLink(camp);
  const mats = state.materials || {};
  const ownedOre = Number(mats["アーク結晶鉱"] || 0);
  const labLv = camp.labLv || 1;

  // ---------- 1. 上部：製造ラインの稼働状況 ＆ 製造オーダー選択 ----------
  const order = camp.activeOrder;
  let lineHtml = "";

  if (order) {
    const rec = CAMP_PROD_RECIPES.find(r => r.id === order.recipeId) || CAMP_PROD_RECIPES[0];
    const now = Date.now();
    const totalMs = Math.max(1000, order.endTime - order.startTime);
    const remainMs = Math.max(0, order.endTime - now);
    const pct = Math.min(100, Math.round(((now - order.startTime) / totalMs) * 100));
    const isDone = remainMs <= 0;

    lineHtml = `
      <div class="top-row" style="margin-bottom:4px;">
        <strong>🏭 製造ライン稼働中：${rec.icon} ${escapeHtml(rec.name)}</strong>
        <span class="rank-pill" style="${isDone ? "background:#18b88a; color:#fff;" : ""}">${isDone ? "✅ 完成！" : `残り ${formatCampRemainTime(remainMs)}`}</span>
      </div>
      <div style="font-size:10.5px; color:var(--muted); margin-bottom:5px;">
        稼働リンク：${activeLink.emoji} <strong>${escapeHtml(activeLink.name)}</strong>（効率 ×${activeLink.mult.toFixed(2)}）
      </div>
      <div class="gauge-bar" style="height:8px; margin-bottom:6px;">
        <div style="background:${isDone ? "#18b88a" : "linear-gradient(90deg,#ffd000,#18b88a)"}; width:${pct}%;"></div>
      </div>
      <div style="font-size:11.5px; font-weight:800; margin-bottom:8px;">
        完成予定：<strong>${rec.icon} ${escapeHtml(rec.rewardName)} ×${order.amount.toLocaleString()}</strong>（大成功で1.5倍：発生率 ${order.critChance || 5}%）
      </div>
      ${isDone ? `
        <button class="btn-accent2" style="width:100%; padding:10px; font-size:13px;" onclick="collectCampOutput()">
          📦 完成した資材を受け取る！
        </button>
      ` : `
        <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:6px;">
          <button class="btn-primary" onclick="renderCampView()">🔄 進捗を更新（${pct}%）</button>
          <button class="btn-xs" onclick="cancelCampOrder()">✕ 中止（50%返還）</button>
        </div>
      `}
    `;
  } else {
    const sel = CAMP_PROD_RECIPES.find(r => r.id === camp.selectedRecipeId) || CAMP_PROD_RECIPES[0];
    const spec = calcCampRecipeSpec(sel, camp, activeLink);
    const locked = labLv < sel.reqLabLv;
    const okCredits = (state.credits || 0) >= sel.costCredits;
    const okOre = ownedOre >= sel.costOre;
    const okCores = (state.cores || 0) >= sel.costCores;
    const canStart = !locked && okCredits && okOre && okCores;

    const costParts = [];
    if (sel.costCredits > 0) costParts.push(`🪙${sel.costCredits.toLocaleString()}`);
    if (sel.costOre > 0) costParts.push(`⛏️結晶鉱×${sel.costOre}`);
    if (sel.costCores > 0) costParts.push(`💠コア×${sel.costCores}`);

    lineHtml = `
      <div class="top-row" style="margin-bottom:4px;">
        <strong>🏭 製造オーダーを選択（現在待機中）</strong>
        <span class="rank-pill">効率 ×${activeLink.mult.toFixed(2)}</span>
      </div>
      <div style="font-size:10.5px; color:var(--muted); margin-bottom:7px;">
        所持資材：⛏️結晶鉱 <strong>${ownedOre}</strong> ｜ 🪙 <strong>${(state.credits || 0).toLocaleString()}</strong> ｜ 💠コア <strong>${state.cores || 0}</strong>
      </div>

      <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:6px; margin-bottom:8px;">
        ${CAMP_PROD_RECIPES.map(r => {
          const isSel = r.id === sel.id;
          const isLk = labLv < r.reqLabLv;
          const sp = calcCampRecipeSpec(r, camp, activeLink);
          return `
            <button class="select-chip ${isSel ? "selected" : ""}" style="text-align:left; padding:7px 8px; ${isLk ? "opacity:0.52;" : ""}" onclick="selectCampRecipe('${r.id}')">
              <div style="font-size:11px; font-weight:900;">${isLk ? "🔒" : r.icon} ${escapeHtml(r.name)}</div>
              <div style="font-size:9.5px; color:var(--muted); margin-top:2px;">
                ${isLk ? `要：解析機 Lv.${r.reqLabLv}` : `⏱️${sp.durationMin}分 ／ 産出 ×${sp.amount.toLocaleString()}`}
              </div>
            </button>
          `;
        }).join("")}
      </div>

      <div style="background:var(--surface); border:1.5px solid var(--border); border-radius:10px; padding:8px 10px; margin-bottom:8px; font-size:11px;">
        <div style="font-weight:900; margin-bottom:3px;">${sel.icon} ${escapeHtml(sel.name)}</div>
        <div style="font-size:10.5px; color:var(--muted); margin-bottom:5px;">${escapeHtml(sel.desc)}</div>
        <div>📥 製造コスト：<strong>${costParts.join(" ＋ ")}</strong></div>
        <div>📤 完成産出：<strong>${sel.icon} ${escapeHtml(sel.rewardName)} ×${spec.amount.toLocaleString()}</strong>（⏱️ 約${spec.durationMin}分 ／ 大成功 ${spec.critChance}%）</div>
      </div>

      <button class="${canStart ? "btn-accent2" : "btn-xs"}" style="width:100%; padding:10px; font-size:13px;" ${canStart ? "" : "disabled"} onclick="startCampProduction('${sel.id}')">
        ${locked
          ? `🔒 戦術データ解析機 Lv.${sel.reqLabLv} で解放`
          : (canStart ? `🚀 コストを支払って製造を開始する（⏱️${spec.durationMin}分）` : "⚠️ 製造コストが不足しています")}
      </button>
    `;
  }

  document.getElementById("camp-pending-box").innerHTML = lineHtml;

  // ---------- 2. 工場設備の強化（上限Lv.10・大幅バランス調整） ----------
  const facilities = [
    { key: "minerLv",   icon: "⛏️", name: "自動採掘リグ",     desc: "全オーダーの完成産出量を増加（+10% / Lv）" },
    { key: "smelterLv", icon: "🔥", name: "アーク精錬炉",     desc: "全オーダーの製造時間を短縮（速度 +12% / Lv）" },
    { key: "labLv",     icon: "🔬", name: "戦術データ解析機", desc: "上位製造レシピ解放（Lv.2/3/5）＆大成功率アップ（+3% / Lv）" }
  ];

  document.getElementById("camp-facility-list").innerHTML = facilities.map(f => {
    const lv = Math.min(CAMP_FACILITY_MAX_LV, camp[f.key] || 1);
    const cost = getCampFacilityUpgradeCost(lv);
    if (!cost) {
      return `
        <div class="card" style="padding:9px; margin-bottom:6px; border-color:#ffd000;">
          <div class="top-row">
            <strong>${f.icon} ${f.name}（Lv.${lv} MAX）</strong>
            <span class="rank-pill" style="background:#ffd000; color:#111;">👑 最大</span>
          </div>
          <div style="font-size:11px; color:var(--muted); margin-top:3px;">${f.desc}</div>
        </div>
      `;
    }
    const canUp = (state.credits || 0) >= cost.credits && ownedOre >= cost.ore && (state.cores || 0) >= cost.cores;
    const reqText = `🪙${cost.credits.toLocaleString()} ＋ ⛏️結晶鉱×${cost.ore}` + (cost.cores > 0 ? ` ＋ 💠コア×${cost.cores}` : "");
    return `
      <div class="card" style="padding:9px; margin-bottom:6px;">
        <div class="top-row">
          <strong>${f.icon} ${f.name}（Lv.${lv} / ${CAMP_FACILITY_MAX_LV}）</strong>
          <button class="btn-xs ${canUp ? "btn-accent2" : ""}" ${canUp ? "" : "disabled"} onclick="upgradeCampFacility('${f.key}')">強化する</button>
        </div>
        <div style="font-size:10.5px; color:var(--muted); margin-top:3px;">${f.desc}</div>
        <div style="font-size:10px; font-weight:800; margin-top:4px; color:${canUp ? "var(--ink)" : "#ff6b6b"};">必要コスト：${reqText}</div>
      </div>
    `;
  }).join("");

  // ---------- 3. モンスター生態リンク ----------
  const links = getCampBeastLinks();
  const bossLinks = links.slice(1);
  const unlockedBosses = bossLinks.filter(b => b.unlocked);
  const lockedBosses = bossLinks.filter(b => !b.unlocked);
  const ordered = [links[0], ...unlockedBosses.sort((a, b) => b.mult - a.mult), ...lockedBosses];

  document.getElementById("camp-beast-grid").innerHTML = `
    <div style="grid-column:1 / -1; font-size:10.5px; color:var(--muted); text-align:left; margin-bottom:2px;">
      👑 ストーリー撃破ボスをリンクすると製造時間短縮＆産出量アップ！（解放：<strong>${unlockedBosses.length} / ${bossLinks.length}体</strong>）
    </div>
    ${ordered.map(b => {
      const selected = camp.linkedBeast === b.id;
      if (!b.unlocked) {
        return `
          <button class="select-chip" style="opacity:0.46; filter:grayscale(0.75);" onclick="setCampBeastLink('${b.id}')">
            🔒 <strong>BOSS #${b.bossNum}（未撃破）</strong><br>
            <span style="font-size:9.5px;">ストーリー撃破で ×${b.mult.toFixed(2)} 解放</span>
          </button>
        `;
      }
      return `
        <button class="select-chip ${selected ? "selected" : ""}" onclick="setCampBeastLink('${b.id}')">
          ${b.emoji} <strong>${escapeHtml(b.name)}</strong><br>
          <span style="font-size:9.5px;">${b.bonusText}</span>
        </button>
      `;
    }).join("")}
  `;
}

function selectCampRecipe(recipeId) {
  const camp = getCampSave();
  camp.selectedRecipeId = recipeId;
  saveGame();
  playSfx("tap");
  renderCampView();
}

function startCampProduction(recipeId) {
  const camp = getCampSave();
  if (camp.activeOrder) {
    showToast("現在別の製造ラインが稼働中です");
    return;
  }
  const rec = CAMP_PROD_RECIPES.find(r => r.id === recipeId);
  if (!rec) return;
  if ((camp.labLv || 1) < rec.reqLabLv) {
    showToast(`🔒 戦術データ解析機 Lv.${rec.reqLabLv} 以上が必要です`);
    return;
  }

  state.materials = state.materials || {};
  const ownedOre = Number(state.materials["アーク結晶鉱"] || 0);
  if ((state.credits || 0) < rec.costCredits) { showToast(`🪙 クレジット不足（必要：${rec.costCredits.toLocaleString()}）`); return; }
  if (ownedOre < rec.costOre) { showToast(`⛏️ アーク結晶鉱が不足しています（必要：${rec.costOre}個）`); return; }
  if ((state.cores || 0) < rec.costCores) { showToast(`💠 元素コアが不足しています（必要：${rec.costCores}個）`); return; }

  // 製造コスト消費
  state.credits -= rec.costCredits;
  if (rec.costOre > 0) state.materials["アーク結晶鉱"] = ownedOre - rec.costOre;
  if (rec.costCores > 0) state.cores -= rec.costCores;

  const activeLink = resolveActiveCampBeastLink(camp);
  const spec = calcCampRecipeSpec(rec, camp, activeLink);
  const now = Date.now();
  camp.activeOrder = {
    recipeId: rec.id,
    startTime: now,
    endTime: now + spec.durationMin * 60000,
    amount: spec.amount,
    critChance: spec.critChance,
    paidCredits: rec.costCredits,
    paidOre: rec.costOre,
    paidCores: rec.costCores
  };

  saveGame();
  playSfx("switch");
  renderTopBar();
  renderCampView();
  showToast(`🚀『${rec.name}』の製造を開始しました！（完成まで約${spec.durationMin}分）`);
}

function cancelCampOrder() {
  const camp = getCampSave();
  const order = camp.activeOrder;
  if (!order) return;
  if (!confirm("製造を中止しますか？（投入したコストの50%のみ返還されます）")) return;

  state.materials = state.materials || {};
  const retCr = Math.floor((order.paidCredits || 0) * 0.5);
  const retOre = Math.floor((order.paidOre || 0) * 0.5);
  const retCores = Math.floor((order.paidCores || 0) * 0.5);
  state.credits += retCr;
  if (retOre > 0) state.materials["アーク結晶鉱"] = (state.materials["アーク結晶鉱"] || 0) + retOre;
  if (retCores > 0) state.cores = (state.cores || 0) + retCores;

  camp.activeOrder = null;
  saveGame();
  playSfx("tap");
  renderTopBar();
  renderCampView();
  showToast("製造を中止し、コストの50%を返還しました");
}

function collectCampOutput() {
  const camp = getCampSave();
  const order = camp.activeOrder;
  if (!order) {
    showToast("稼働中の製造オーダーはありません");
    return;
  }
  if (Date.now() < order.endTime) {
    showToast(`まだ製造中です（残り ${formatCampRemainTime(order.endTime - Date.now())}）`);
    return;
  }

  const rec = CAMP_PROD_RECIPES.find(r => r.id === order.recipeId) || CAMP_PROD_RECIPES[0];
  const isCrit = Math.random() * 100 < (order.critChance || 5);
  const finalAmount = isCrit ? Math.max(order.amount + 1, Math.round(order.amount * 1.5)) : order.amount;

  state.materials = state.materials || {};
  if (rec.rewardType === "ore") {
    state.materials["アーク結晶鉱"] = (state.materials["アーク結晶鉱"] || 0) + finalAmount;
  } else if (rec.rewardType === "credits") {
    state.credits += finalAmount;
  } else if (rec.rewardType === "books") {
    state.expBooks = (state.expBooks || 0) + finalAmount;
  } else if (rec.rewardType === "bouquets") {
    state.bondGifts = (state.bondGifts || 0) + finalAmount;
  } else if (rec.rewardType === "cores") {
    state.cores = (state.cores || 0) + finalAmount;
  } else if (rec.rewardType === "prism") {
    state.materials["純度100%アーク・プリズム"] = (state.materials["純度100%アーク・プリズム"] || 0) + finalAmount;
  }

  camp.activeOrder = null;
  camp.lastCollectTime = Date.now();
  saveGame();
  playSfx(isCrit ? "win" : "gift");
  renderTopBar();
  renderCampView();
  showToast(
    `${isCrit ? "✨大成功(1.5倍)！ " : "📦 受取完了！ "}${rec.icon} ${rec.rewardName} ×${finalAmount.toLocaleString()} を獲得しました！`
  );
}

function upgradeCampFacility(key) {
  const camp = getCampSave();
  const lv = camp[key] || 1;
  const cost = getCampFacilityUpgradeCost(lv);
  if (!cost) { showToast("👑 すでに最大レベル（Lv.10）です！"); return; }

  state.materials = state.materials || {};
  const ownedOre = Number(state.materials["アーク結晶鉱"] || 0);
  if ((state.credits || 0) < cost.credits) { showToast(`🪙 クレジット不足（必要：${cost.credits.toLocaleString()}）`); return; }
  if (ownedOre < cost.ore) { showToast(`⛏️ アーク結晶鉱不足（必要：${cost.ore}個）`); return; }
  if ((state.cores || 0) < cost.cores) { showToast(`💠 元素コア不足（必要：${cost.cores}個）`); return; }

  state.credits -= cost.credits;
  state.materials["アーク結晶鉱"] = ownedOre - cost.ore;
  if (cost.cores > 0) state.cores -= cost.cores;

  camp[key] = lv + 1;
  saveGame();
  playSfx("win");
  renderTopBar();
  renderCampView();
  showToast(`🏭 施設レベルが Lv.${lv + 1} にアップしました！`);
}

function setCampBeastLink(beastId) {
  const links = getCampBeastLinks();
  const target = links.find(b => b.id === beastId);
  if (!target) return;
  if (!target.unlocked) {
    playSfx("tap");
    showToast("🔒 ストーリーを進めてこのボスを撃破すると生体リンクが解放されます！");
    return;
  }
  getCampSave().linkedBeast = beastId;
  saveGame();
  playSfx("switch");
  renderCampView();
  showToast(`👑 生体リンクを『${target.name}』（×${target.mult.toFixed(2)}）へ切り替えました！`);
}

function renderCraftView() {
  renderTopBar();
  const camp = getCampSave();
  const mats = state.materials || {};
  state.craftedWeapons = state.craftedWeapons || [];

  document.getElementById("craft-buff-status").textContent = camp.activeBuff
    ? `🍖 現在のキャンプ飯バフ：${camp.activeBuff.name}（次回バトル攻撃力 +${camp.activeBuff.atkBonus}%）`
    : "🍖 キャンプ飯バフ：なし（下の調理ミニゲームでバフを獲得！）";

  document.getElementById("craft-recipe-list").innerHTML = (window.MF_DATA.CRAFT_RECIPES || []).map(rec => {
    const ownedWeapon = rec.cat === "weapon" && state.craftedWeapons.includes(rec.id);
    const reqText = Object.entries(rec.req).map(([k, v]) => `${k}×${v}(所持${mats[k] || 0})`).join(" / ");
    return `
      <div class="card" style="padding:10px; margin-bottom:8px;">
        <div class="top-row">
          <strong>${rec.icon} ${escapeHtml(rec.name)}</strong>
          ${ownedWeapon
            ? `<span class="tag" style="background:#18b88a; color:#fff;">鍛造済・効果発動中</span>`
            : `<button class="btn-xs btn-accent2" onclick="craftItem('${rec.id}')">作成（🪙${rec.credits.toLocaleString()}）</button>`}
        </div>
        <div style="font-size:11px; color:var(--muted); margin-top:3px;">${escapeHtml(rec.desc)}</div>
        <div style="font-size:10px; font-weight:800; margin-top:4px;">必要素材：${reqText}</div>
      </div>
    `;
  }).join("");
}

function craftItem(recipeId) {
  const rec = (window.MF_DATA.CRAFT_RECIPES || []).find(r => r.id === recipeId);
  if (!rec) return;
  state.materials = state.materials || {};
  state.craftedWeapons = state.craftedWeapons || [];

  if (state.credits < rec.credits) { showToast(`🪙 クレジット不足（必要：${rec.credits.toLocaleString()}）`); return; }
  for (const [matName, need] of Object.entries(rec.req)) {
    if ((state.materials[matName] || 0) < need) { showToast(`素材不足：『${matName}』が ${need}個 必要です`); return; }
  }

  state.credits -= rec.credits;
  for (const [matName, need] of Object.entries(rec.req)) state.materials[matName] -= need;
  if (rec.cat === "weapon") state.craftedWeapons.push(rec.id);
  else state.materials[rec.name] = (state.materials[rec.name] || 0) + 1;

  saveGame();
  playSfx("gift");
  renderCraftView();
  showToast(`🔨『${rec.name}』を作成しました！`);
}

function startCookingGame() {
  if (cookingActive) { stopCookingGame(); return; }
  cookingActive = true;
  cookCursor = 0;
  cookDir = 1;
  document.getElementById("btn-cook-action").textContent = "🔥 今だ！火を止める！";

  const step = () => {
    if (!cookingActive) return;
    cookCursor += cookDir * 2.6;
    if (cookCursor >= 100) { cookCursor = 100; cookDir = -1; }
    if (cookCursor <= 0) { cookCursor = 0; cookDir = 1; }
    const bar = document.getElementById("cook-cursor");
    if (bar) bar.style.left = `${cookCursor}%`;
    cookAnimId = requestAnimationFrame(step);
  };
  cookAnimId = requestAnimationFrame(step);
}

function stopCookingGame() {
  cookingActive = false;
  cancelAnimationFrame(cookAnimId);
  document.getElementById("btn-cook-action").textContent = "🍳 キャンプ飯を作る（無料）";

  const camp = getCampSave();
  const dist = Math.abs(50 - cookCursor);
  if (dist <= 12) {
    camp.activeBuff = { name: "特上・主霧獣ステーキ", atkBonus: 30 };
    playSfx("gift");
    showToast("🌟 大成功！『特上・主霧獣ステーキ』完成（攻撃力+30%）！");
  } else if (dist <= 28) {
    camp.activeBuff = { name: "こんがりアーク串焼き", atkBonus: 15 };
    playSfx("switch");
    showToast("🍖 成功！『こんがりアーク串焼き』完成（攻撃力+15%）！");
  } else {
    camp.activeBuff = { name: "謎の焦げ焦げダークシチュー", atkBonus: 5 };
    playSfx("tap");
    showToast("💀 焦げた……『謎のダークシチュー』完成（攻撃力+5%）");
  }
  saveGame();
  renderCraftView();
}
