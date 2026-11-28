// =========================================================
// 🌌 長期目標システム（第3弾）
//   1. 👑 極・覚醒（APEX：全レアリティ）＆ 🌌 超極・覚醒（SSR限定・完凸必須）
//   2. ⚒️ 究極鍛造（レジェンド戦術カード全6属性 ＆ 究極アーク武器3種）
//   ※ホームのボタンは増やさず、隊員詳細画面＆クラフト画面へ自然に統合
// =========================================================

const GAF_LEGEND_CARDS = [
  {
    id: "leg_card_fire", name: "【極】紅蓮創世・イグニスノヴァ", icon: "🔥", element: "fire", type: "attack",
    rarity: "SSR", cost: 2, power: 3.1, stagger: 36, nextAtkMult: 1.35, exGain: 30,
    summary: "極大炎攻撃＋次撃1.35倍＋EX大増",
    desc: "究極鍛造でのみ生まれる炎属性レジェンド戦術札。太陽核の業火で敵を焼き尽くす。",
    req: { credits: 120000, cores: 40, ore: 180, prism: 5, calamityProof: 3, endProof: 1, minTower: 20 }
  },
  {
    id: "leg_card_ice", name: "【極】絶対零度・コキュートス", icon: "❄️", element: "ice", type: "break",
    rarity: "SSR", cost: 2, power: 2.65, stagger: 54, guardBreakMult: 2.9, shield: 1.3, exGain: 28,
    summary: "極大氷崩し＋特大防壁",
    desc: "究極鍛造でのみ生まれる氷属性レジェンド戦術札。絶対零度で装甲ごと凍てつかせる。",
    req: { credits: 120000, cores: 40, ore: 180, prism: 5, calamityProof: 3, endProof: 1, minTower: 20 }
  },
  {
    id: "leg_card_water", name: "【極】蒼海再生・アビスヒール", icon: "💧", element: "water", type: "heal",
    rarity: "SSR", cost: 1, power: 1.5, healRatio: 0.36, shield: 1.4, draw: 2, exGain: 26,
    summary: "水攻撃＋超回復＋防壁＋2ドロー",
    desc: "究極鍛造でのみ生まれる水属性レジェンド戦術札。戦線を一瞬で立て直す切り札。",
    req: { credits: 120000, cores: 40, ore: 180, prism: 5, calamityProof: 3, endProof: 1, minTower: 20 }
  },
  {
    id: "leg_card_volt", name: "【極】天雷裁断・ゼウスボルト", icon: "⚡", element: "volt", type: "break",
    rarity: "SSR", cost: 2, power: 2.85, stagger: 50, guardBreakMult: 2.8, shredTurns: 4, exGain: 30,
    summary: "極大雷崩し＋装甲脆弱4T",
    desc: "究極鍛造でのみ生まれる雷属性レジェンド戦術札。天雷で敵の守りを完全に砕く。",
    req: { credits: 120000, cores: 40, ore: 180, prism: 5, calamityProof: 3, endProof: 1, minTower: 20 }
  },
  {
    id: "leg_card_wind", name: "【極】神風連鎖・テンペスト", icon: "🌪️", element: "wind", type: "buff",
    rarity: "SSR", cost: 0, power: 1.4, draw: 3, apGain: 2, nextAtkMult: 1.45, exGain: 26,
    summary: "AP0・風攻撃＋3ドロー＋AP+2＋次撃1.45倍",
    desc: "究極鍛造でのみ生まれる風属性レジェンド戦術札。圧倒的な手数と爆発力を生む。",
    req: { credits: 120000, cores: 40, ore: 180, prism: 5, calamityProof: 3, endProof: 1, minTower: 20 }
  },
  {
    id: "leg_card_arc", name: "【極】星導結晶・アークイージス", icon: "✨", element: "arc", type: "guard",
    rarity: "SSR", cost: 1, power: 1.8, shield: 2.0, counterMult: 3.4, exGain: 28,
    summary: "煌攻撃＋極大防壁＋超反撃",
    desc: "究極鍛造でのみ生まれる煌属性レジェンド戦術札。終焉の一撃すら跳ね返す絶対防壁。",
    req: { credits: 150000, cores: 50, ore: 220, prism: 6, calamityProof: 4, endProof: 2, minTower: 30 }
  }
];

const GAF_ULTIMATE_WEAPONS = [
  {
    id: "ult_wp_blade",
    icon: "🗡️",
    name: "究極アーク刃『ミアズマ・バスター』",
    desc: "所持しているだけで全隊員の戦力+8% ＆ バトル攻撃力さらに+15%（永続）",
    powerPct: 8,
    atkPct: 15,
    req: { credits: 200000, cores: 60, ore: 300, prism: 8, calamityProof: 5, endProof: 2, minRaid: 80000 }
  },
  {
    id: "ult_wp_aegis",
    icon: "🛡️",
    name: "究極星導盾『リベルタ・イージス』",
    desc: "所持しているだけで全隊員の戦力+10% ＆ バトル攻撃力さらに+12%（永続）",
    powerPct: 10,
    atkPct: 12,
    req: { credits: 250000, cores: 75, ore: 360, prism: 10, calamityProof: 6, endProof: 3, minTower: 35 }
  },
  {
    id: "ult_wp_crown",
    icon: "👑",
    name: "究極統括核『ゼロ・オーバーロード』",
    desc: "所持しているだけで全隊員の戦力+15% ＆ バトル攻撃力さらに+20%（永続）",
    powerPct: 15,
    atkPct: 20,
    req: { credits: 400000, cores: 100, ore: 500, prism: 15, calamityProof: 8, endProof: 5, minRaid: 150000, minTower: 40 }
  }
];

function gafEsc(s) {
  if (typeof escapeHtml === "function") return escapeHtml(s);
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

function gafEnsureState() {
  if (typeof state === "undefined" || !state) return null;
  state.apex = state.apex || {
    unlocked: {},        // { charId: true }  👑 極・覚醒
    superUnlocked: {},   // { charId: true }  🌌 超極・覚醒（SSR限定）
    calamityTrial: {},   // { charId: true }  ★★★災厄以上を手動撃破した証
    endTrial: {}         // { charId: true }  ★★★★終焉を手動撃破した証
  };
  state.apex.unlocked = state.apex.unlocked || {};
  state.apex.superUnlocked = state.apex.superUnlocked || {};
  state.apex.calamityTrial = state.apex.calamityTrial || {};
  state.apex.endTrial = state.apex.endTrial || {};

  state.forge = state.forge || {
    calamityProofs: 0,
    endProofs: 0,
    forgedCards: [],
    forgedWeapons: []
  };
  if (!Array.isArray(state.forge.forgedCards)) state.forge.forgedCards = [];
  if (!Array.isArray(state.forge.forgedWeapons)) state.forge.forgedWeapons = [];
  return { apex: state.apex, forge: state.forge };
}

function gafRegisterLegendCardsToPool() {
  const list = GAF_LEGEND_CARDS.map(c => ({
    ...c,
    ownerName: "戦術札・究極鍛造",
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
      list.forEach(c => { if (!pool.some(x => x && x.id === c.id)) pool.push({ ...c }); });
    } else if (typeof pool === "object") {
      list.forEach(c => { if (!pool[c.id]) pool[c.id] = { ...c }; });
    }
  });
}

// ---------- 👑 極・覚醒 ＆ 🌌 超極・覚醒 ロジック ----------
function gafGetCharApexTier(charId) {
  const s = gafEnsureState();
  if (!s || !charId) return 0;
  if (s.apex.superUnlocked[charId]) return 2; // 🌌 超極・覚醒
  if (s.apex.unlocked[charId]) return 1;      // 👑 極・覚醒
  return 0;
}

function gafGetCharBondPt(charId) {
  const m = state?.bonds || state?.bondPoints || state?.charBonds || {};
  return Number(m[charId] || 0);
}

function gafCheckApexConditions(charId) {
  const s = gafEnsureState();
  const ch = typeof getCharProfile === "function" ? getCharProfile(charId) : null;
  if (!s || !ch) return null;

  const lv = Number(state.charLevels?.[charId] || 1);
  const rank = Number(state.charRanks?.[charId] || 0);
  const dupe = Number(state.charDupes?.[charId] || 0);
  const treeStage = Number(state.skillTrees?.[charId] || 0);
  const treeMax = (window.MF_DATA?.SKILL_TREE_NODES || []).length || 4;
  const isProtag = !!ch.isProtagonist;
  const bondOk = isProtag ? Number(state.playerRank || 1) >= 20 : gafGetCharBondPt(charId) >= 100;

  const apexChecks = [
    { label: "レベル Lv.100（昇格ランク4 MAX）", ok: lv >= 100 && rank >= 4, cur: `Lv.${lv} / R${rank}` },
    { label: `スキルツリー全ノード解放（${treeMax}/${treeMax}）`, ok: treeStage >= treeMax, cur: `${treeStage}/${treeMax}` },
    { label: isProtag ? "開拓ランク Lv.20 以上（主人公特別条件）" : "絆Lv.5（100Pt）達成", ok: bondOk, cur: isProtag ? `Rank.${state.playerRank || 1}` : `${gafGetCharBondPt(charId)}Pt` },
    { label: "極の試練：この隊員を編成して★★★災厄以上を手動撃破", ok: !!s.apex.calamityTrial[charId], cur: s.apex.calamityTrial[charId] ? "達成済" : "未達成" }
  ];

  const isSSR = ch.rarity === "SSR";
  const superChecks = isSSR ? [
    { label: "👑 極・覚醒を解放済み", ok: !!s.apex.unlocked[charId], cur: s.apex.unlocked[charId] ? "達成済" : "未解放" },
    { label: "限界突破 完凸（凸 +5 / 5）", ok: dupe >= 5, cur: `凸 +${dupe}/5` },
    { label: "超極の試練：この隊員を編成して★★★★終焉を手動撃破", ok: !!s.apex.endTrial[charId], cur: s.apex.endTrial[charId] ? "達成済" : "未達成" }
  ] : [];

  return {
    ch,
    isSSR,
    tier: gafGetCharApexTier(charId),
    apexChecks,
    canApex: !s.apex.unlocked[charId] && apexChecks.every(c => c.ok),
    superChecks,
    canSuper: isSSR && !s.apex.superUnlocked[charId] && superChecks.every(c => c.ok)
  };
}

function gafExecuteApexAwaken(charId, isSuper = false) {
  const info = gafCheckApexConditions(charId);
  if (!info) return;
  const s = gafEnsureState();

  if (!isSuper) {
    if (!info.canApex) { showToast("👑 極・覚醒の条件をすべて満たしていません"); return; }
    s.apex.unlocked[charId] = true;
    if (typeof gsGrantTitle === "function") gsGrantTitle(`👑 極・${info.ch.name}`);
    saveGame();
    playSfx("gift");
    if (typeof window.triggerEnhancementCinematic === "function") {
      try { window.triggerEnhancementCinematic(charId, "limitbreak", "👑 極・覚醒 達成！"); } catch (_) {}
    }
    if (typeof renderCharDetailView === "function") renderCharDetailView();
    showToast(`👑 ${info.ch.name} が『極・覚醒』に到達！（戦力永続+12%）`);
  } else {
    if (!info.canSuper) { showToast("🌌 超極・覚醒（SSR限定）の条件をすべて満たしていません"); return; }
    s.apex.superUnlocked[charId] = true;
    if (typeof gsGrantTitle === "function") gsGrantTitle(`🌌 超極・${info.ch.name}`);
    saveGame();
    playSfx("ult");
    if (typeof window.triggerEnhancementCinematic === "function") {
      try { window.triggerEnhancementCinematic(charId, "limitbreak", "🌌 超極・覚醒 顕現！"); } catch (_) {}
    }
    if (typeof renderCharDetailView === "function") renderCharDetailView();
    showToast(`🌌 ${info.ch.name} が最高位『超極・覚醒』へ到達！（戦力永続+25%＆虹煌オーラ解放！）`);
  }
}

function gafRenderApexPanelInCharDetail() {
  const view = document.getElementById("view-char_detail");
  if (!view) return;
  const id = typeof selectedDetailCharId !== "undefined" ? selectedDetailCharId : "protagonist";
  const info = gafCheckApexConditions(id);
  if (!info) return;

  let panel = document.getElementById("gaf-apex-panel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "gaf-apex-panel";
    panel.className = "card";
    panel.style.marginTop = "10px";
    view.appendChild(panel);
  }

  const tierBadge = info.tier === 2
    ? `<span class="gaf-badge-super">🌌 超極・覚醒 済（+25%）</span>`
    : (info.tier === 1
        ? `<span class="gaf-badge-apex">👑 極・覚醒 済（+12%）</span>`
        : `<span class="tag">未覚醒</span>`);

  const renderChecks = (list) => list.map(c => `
    <div style="display:flex; justify-content:space-between; align-items:center; font-size:10.5px; padding:3px 0; border-bottom:1px dashed rgba(128,138,160,0.22);">
      <span style="color:${c.ok ? "#18b88a" : "var(--ink)"}; font-weight:${c.ok ? "900" : "700"}; text-align:left;">${c.ok ? "✅" : "⬜"} ${gafEsc(c.label)}</span>
      <strong style="font-size:10px; flex-shrink:0; margin-left:6px; color:${c.ok ? "#18b88a" : "var(--muted)"};">${gafEsc(c.cur)}</strong>
    </div>
  `).join("");

  const superBlock = info.isSSR ? `
    <div class="gaf-super-box" style="margin-top:9px;">
      <div class="top-row" style="margin-bottom:4px;">
        <strong style="font-size:12px; color:#f3cf00;">🌌 超極・覚醒（SSR限定・最終到達点）</strong>
        <span style="font-size:10px; font-weight:900; color:#c77dff;">戦力+25% ＆ 虹煌オーラ</span>
      </div>
      ${renderChecks(info.superChecks)}
      <div style="margin-top:7px;">
        ${info.tier === 2
          ? `<div style="font-size:11px; font-weight:900; color:#f3cf00; text-align:center;">✨ 最高位『超極・覚醒』顕現中！</div>`
          : `<button class="btn-accent2" style="width:100%; padding:9px; font-size:12px;" ${info.canSuper ? "" : "disabled"} onclick="gafExecuteApexAwaken('${id}', true)">
               ${info.canSuper ? "🌌 超極・覚醒を発動する！" : "条件達成で解放（完凸＋終焉手動撃破）"}
             </button>`}
      </div>
    </div>
  ` : `
    <div style="font-size:10px; color:var(--muted); margin-top:7px; text-align:left;">
      ※『🌌 超極・覚醒』はSSR隊員限定の最終段階です。
    </div>
  `;

  panel.className = `card ${info.tier === 2 ? "gaf-card-super" : (info.tier === 1 ? "gaf-card-apex" : "")}`;
  panel.innerHTML = `
    <div class="top-row" style="margin-bottom:6px;">
      <strong style="font-size:13px;">👑 極・覚醒 ＆ 超極・覚醒</strong>
      ${tierBadge}
    </div>
    <div style="background:var(--surface-sub); border-radius:9px; padding:8px; text-align:left;">
      <div style="font-size:11px; font-weight:900; margin-bottom:4px;">👑 極・覚醒（全レアリティ対象：戦力+12%＆専用金オーラ）</div>
      ${renderChecks(info.apexChecks)}
      <div style="margin-top:7px;">
        ${info.tier >= 1
          ? `<div style="font-size:11px; font-weight:900; color:#18b88a; text-align:center;">✓ 極・覚醒 達成済み</div>`
          : `<button class="btn-primary" style="width:100%; padding:9px; font-size:12px;" ${info.canApex ? "" : "disabled"} onclick="gafExecuteApexAwaken('${id}', false)">
               ${info.canApex ? "👑 極・覚醒を発動する！" : "全条件達成で解放"}
             </button>`}
      </div>
    </div>
    ${superBlock}
  `;
}

// ---------- ⚒️ 究極鍛造（レジェンド戦術カード＆究極アーク武器） ----------
function gafCheckForgeRequirements(req) {
  const s = gafEnsureState();
  const mats = state?.materials || {};
  const ore = Number(mats["アーク結晶鉱"] || 0);
  const prism = Number(mats["純度100%アーク・プリズム"] || 0);
  const tower = Number(state?.towerMaxFloor ?? state?.towerBestFloor ?? state?.endgame?.towerBest ?? state?.towerFloor ?? 0);
  const raid = Number(state?.raidBestScore ?? state?.raidHighScore ?? state?.endgame?.raidBest ?? 0);

  const missing = [];
  if (Number(state?.credits || 0) < (req.credits || 0)) missing.push(`🪙${(req.credits || 0).toLocaleString()}`);
  if (Number(state?.cores || 0) < (req.cores || 0)) missing.push(`🔮コア${req.cores}`);
  if (ore < (req.ore || 0)) missing.push(`⛏️鉱石${req.ore}`);
  if (prism < (req.prism || 0)) missing.push(`✨プリズム${req.prism}`);
  if ((s.forge.calamityProofs || 0) < (req.calamityProof || 0)) missing.push(`🩸災厄の証${req.calamityProof}`);
  if ((s.forge.endProofs || 0) < (req.endProof || 0)) missing.push(`👑終焉の証${req.endProof}`);
  if (req.minTower && tower < req.minTower) missing.push(`🗼タワー${req.minTower}階`);
  if (req.minRaid && raid < req.minRaid) missing.push(`☄️レイド${req.minRaid.toLocaleString()}`);

  return { ok: missing.length === 0, missing, ore, prism, tower, raid };
}

function gafForgeItem(kind, itemId) {
  const s = gafEnsureState();
  const item = kind === "card"
    ? GAF_LEGEND_CARDS.find(c => c.id === itemId)
    : GAF_ULTIMATE_WEAPONS.find(w => w.id === itemId);
  if (!item) return;

  const doneList = kind === "card" ? s.forge.forgedCards : s.forge.forgedWeapons;
  if (doneList.includes(itemId)) { showToast("すでに鍛造済みです"); return; }

  const chk = gafCheckForgeRequirements(item.req);
  if (!chk.ok) {
    playSfx("tap");
    showToast(`条件・素材不足：${chk.missing.slice(0, 3).join(" / ")}`);
    return;
  }

  state.materials = state.materials || {};
  state.credits -= item.req.credits || 0;
  state.cores -= item.req.cores || 0;
  state.materials["アーク結晶鉱"] = Math.max(0, (state.materials["アーク結晶鉱"] || 0) - (item.req.ore || 0));
  state.materials["純度100%アーク・プリズム"] = Math.max(0, (state.materials["純度100%アーク・プリズム"] || 0) - (item.req.prism || 0));
  s.forge.calamityProofs = Math.max(0, (s.forge.calamityProofs || 0) - (item.req.calamityProof || 0));
  s.forge.endProofs = Math.max(0, (s.forge.endProofs || 0) - (item.req.endProof || 0));
  doneList.push(itemId);

  if (kind === "card") {
    gafRegisterLegendCardsToPool();
    state.ownedCards = state.ownedCards || {};
    state.ownedCards[item.id] = Number(state.ownedCards[item.id] || 0) + 1;
  }

  saveGame();
  playSfx("ult");
  if (typeof renderTopBar === "function") renderTopBar();
  if (typeof renderCraftView === "function") renderCraftView();
  showToast(`⚒️ 究極鍛造完了！『${item.name}』を獲得しました！`);
}

function gafRenderUltimateForgeInCraft() {
  const listEl = document.getElementById("craft-recipe-list");
  if (!listEl) return;
  const s = gafEnsureState();
  const mats = state?.materials || {};

  let box = document.getElementById("gaf-ultimate-forge-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "gaf-ultimate-forge-box";
    box.style.marginTop = "12px";
    listEl.parentNode.insertBefore(box, listEl.nextSibling);
  }

  const renderReqLine = (req) => {
    const parts = [
      `🩸災厄証×${req.calamityProof}`,
      `👑終焉証×${req.endProof}`,
      `✨プリズム×${req.prism}`,
      `⛏️鉱石×${req.ore}`,
      `🔮コア×${req.cores}`,
      `🪙${req.credits.toLocaleString()}`
    ];
    if (req.minTower) parts.push(`🗼${req.minTower}階到達`);
    if (req.minRaid) parts.push(`☄️${req.minRaid.toLocaleString()}DMG`);
    return parts.join(" / ");
  };

  box.innerHTML = `
    <div class="card" style="border:2px solid #f3cf00; background:linear-gradient(180deg, rgba(243,207,0,0.08), var(--surface));">
      <div class="top-row" style="margin-bottom:5px;">
        <strong style="font-size:13.5px;">⚒️ 究極鍛造（エンドコンテンツ長期目標）</strong>
        <span class="tag" style="background:#f3cf00; color:#111;">最高峰</span>
      </div>
      <div style="font-size:10.5px; color:var(--muted); margin-bottom:8px; text-align:left; line-height:1.45;">
        所持証：<strong>🩸災厄の証 ×${s.forge.calamityProofs || 0}</strong> ｜ <strong>👑終焉の証 ×${s.forge.endProofs || 0}</strong> ｜ <strong>✨プリズム ×${mats["純度100%アーク・プリズム"] || 0}</strong><br>
        ※討伐『★★★災厄』『★★★★終焉』の手動撃破で討伐証がドロップします。
      </div>

      <div style="font-size:11.5px; font-weight:900; text-align:left; margin:6px 0 5px;">🗡️ 究極アーク武器（所持で全隊員へ永続バフ）</div>
      ${GAF_ULTIMATE_WEAPONS.map(w => {
        const done = s.forge.forgedWeapons.includes(w.id);
        const chk = gafCheckForgeRequirements(w.req);
        return `
          <div class="card" style="padding:9px; margin-bottom:6px; background:var(--surface-sub); ${done ? "border-color:#18b88a;" : ""}">
            <div class="top-row">
              <strong style="font-size:12px;">${w.icon} ${gafEsc(w.name)}</strong>
              ${done
                ? `<span class="tag" style="background:#18b88a; color:#fff;">鍛造済・発動中</span>`
                : `<button class="btn-xs ${chk.ok ? "btn-accent2" : ""}" onclick="gafForgeItem('weapon', '${w.id}')">究極鍛造</button>`}
            </div>
            <div style="font-size:10.5px; color:var(--muted); margin-top:3px; text-align:left;">${gafEsc(w.desc)}</div>
            <div style="font-size:9.5px; font-weight:800; margin-top:4px; text-align:left;">条件：${renderReqLine(w.req)}</div>
          </div>
        `;
      }).join("")}

      <div style="font-size:11.5px; font-weight:900; text-align:left; margin:9px 0 5px;">🃏 レジェンド戦術カード（各属性1枚・最強の切り札）</div>
      ${GAF_LEGEND_CARDS.map(c => {
        const done = s.forge.forgedCards.includes(c.id);
        const chk = gafCheckForgeRequirements(c.req);
        return `
          <div class="card" style="padding:9px; margin-bottom:6px; background:var(--surface-sub); ${done ? "border-color:#18b88a;" : ""}">
            <div class="top-row">
              <strong style="font-size:11.5px;">${c.icon} ${gafEsc(c.name)} <small>(AP${c.cost})</small></strong>
              ${done
                ? `<span class="tag" style="background:#18b88a; color:#fff;">鍛造済</span>`
                : `<button class="btn-xs ${chk.ok ? "btn-accent2" : ""}" onclick="gafForgeItem('card', '${c.id}')">究極鍛造</button>`}
            </div>
            <div style="font-size:10.5px; color:var(--muted); margin-top:2px; text-align:left;">${gafEsc(c.summary)}</div>
            <div style="font-size:9.5px; font-weight:800; margin-top:4px; text-align:left;">条件：${renderReqLine(c.req)}</div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

// ---------- 🔗 既存システムへの安全なフック ----------
(function installApexAndForgeHooks() {
  gafRegisterLegendCardsToPool();

  // 1. 戦力計算に極・覚醒(+12%) / 超極・覚醒(+25%) / 究極武器の永続ボーナスを反映
  if (typeof window.calcCharPower === "function" && !window.calcCharPower._gafHooked) {
    const origCalc = window.calcCharPower;
    const wrapped = function(charId) {
      let val = origCalc.apply(this, arguments);
      try {
        const tier = gafGetCharApexTier(charId);
        if (tier === 2) val = Math.round(val * 1.25);
        else if (tier === 1) val = Math.round(val * 1.12);

        const forgedWp = state?.forge?.forgedWeapons || [];
        let wpPct = 0;
        GAF_ULTIMATE_WEAPONS.forEach(w => { if (forgedWp.includes(w.id)) wpPct += w.powerPct; });
        if (wpPct > 0) val = Math.round(val * (1 + wpPct / 100));
      } catch (_) {}
      return val;
    };
    wrapped._gafHooked = true;
    window.calcCharPower = wrapped;
  }

  // 2. クラフト攻撃倍率に究極アーク武器を加算
  if (typeof window.getCraftAtkMultiplier === "function" && !window.getCraftAtkMultiplier._gafHooked) {
    const origMult = window.getCraftAtkMultiplier;
    window.getCraftAtkMultiplier = function(extraPct = 0) {
      let add = Number(extraPct || 0);
      const forgedWp = state?.forge?.forgedWeapons || [];
      GAF_ULTIMATE_WEAPONS.forEach(w => { if (forgedWp.includes(w.id)) add += w.atkPct; });
      return origMult.call(this, add);
    };
    window.getCraftAtkMultiplier._gafHooked = true;
  }

  // 3. ★★★災厄・★★★★終焉の手動撃破で「試練達成」＆「討伐証ドロップ」を自動記録
  if (typeof window.finishBattle === "function" && !window.finishBattle._gafHooked) {
    const origFinish = window.finishBattle;
    window.finishBattle = function(isWin) {
      const snap = (isWin && typeof btl !== "undefined" && btl && !btl.finished)
        ? {
            tierId: Number(btl.tierId || 0),
            isManual: !btl.usedAuto,
            isHunt: !!(btl.ctx?.isTieredHunt || !btl.ctx),
            partyIds: [...(state?.party || [])]
          }
        : null;
      const r = origFinish.apply(this, arguments);
      if (snap && snap.isHunt && snap.isManual && snap.tierId >= 3) {
        const s = gafEnsureState();
        if (s) {
          snap.partyIds.forEach(id => {
            s.apex.calamityTrial[id] = true;
            if (snap.tierId >= 4) s.apex.endTrial[id] = true;
          });
          s.forge.calamityProofs = Number(s.forge.calamityProofs || 0) + 1;
          if (snap.tierId >= 4) s.forge.endProofs = Number(s.forge.endProofs || 0) + 1;
          saveGame();
          const dropMsg = snap.tierId >= 4
            ? "👑 究極鍛造素材『終焉の証×1』『災厄の証×1』＆超極試練達成！"
            : "🩸 究極鍛造素材『災厄の証×1』＆極・覚醒試練達成！";
          setTimeout(() => showToast(dropMsg), 550);
        }
      }
      return r;
    };
    window.finishBattle._gafHooked = true;
  }

  // 4. 隊員詳細画面へ「極・覚醒 / 超極・覚醒」パネルを自動描画
  if (typeof window.renderCharDetailView === "function" && !window.renderCharDetailView._gafHooked) {
    const origDetail = window.renderCharDetailView;
    window.renderCharDetailView = function() {
      const r = origDetail.apply(this, arguments);
      gafRenderApexPanelInCharDetail();
      return r;
    };
    window.renderCharDetailView._gafHooked = true;
  }

  // 5. クラフト画面へ「究極鍛造」セクションを自動描画
  if (typeof window.renderCraftView === "function" && !window.renderCraftView._gafHooked) {
    const origCraft = window.renderCraftView;
    window.renderCraftView = function() {
      const r = origCraft.apply(this, arguments);
      gafRenderUltimateForgeInCraft();
      return r;
    };
    window.renderCraftView._gafHooked = true;
  }

  // 6. ホーム秘書官＆IDカードに「👑極」「🌌超極」オーラを自動反映
  if (typeof window.cfRenderHomeWidgets === "function" && !window.cfRenderHomeWidgets._gafHooked) {
    const origHome = window.cfRenderHomeWidgets;
    window.cfRenderHomeWidgets = function() {
      const r = origHome.apply(this, arguments);
      const stage = document.getElementById("cf-home-main-stage");
      if (stage && state) {
        const secId = state.secretaryId || state.party?.[0] || "protagonist";
        const tier = gafGetCharApexTier(secId);
        stage.classList.toggle("gaf-sec-apex", tier === 1);
        stage.classList.toggle("gaf-sec-super", tier === 2);
      }
      return r;
    };
    window.cfRenderHomeWidgets._gafHooked = true;
  }

  if (typeof window.cfRenderIdCardPlateHtml === "function" && !window.cfRenderIdCardPlateHtml._gafHooked) {
    const origPlate = window.cfRenderIdCardPlateHtml;
    window.cfRenderIdCardPlateHtml = function(card, isForeign) {
      let html = origPlate.apply(this, arguments);
      if (!isForeign && state) {
        const secId = state.secretaryId || state.party?.[0] || "protagonist";
        const tier = gafGetCharApexTier(secId);
        if (tier === 2) {
          html = html.replace('class="cf-idcard-plate', 'class="cf-idcard-plate gaf-id-super');
        } else if (tier === 1) {
          html = html.replace('class="cf-idcard-plate', 'class="cf-idcard-plate gaf-id-apex');
        }
      }
      return html;
    };
    window.cfRenderIdCardPlateHtml._gafHooked = true;
  }
})();

window.gafExecuteApexAwaken = gafExecuteApexAwaken;
window.gafForgeItem = gafForgeItem;
window.gafGetCharApexTier = gafGetCharApexTier;
window.MF_APEX_FORGE = {
  getTier: gafGetCharApexTier,
  LEGEND_CARDS: GAF_LEGEND_CARDS,
  ULTIMATE_WEAPONS: GAF_ULTIMATE_WEAPONS
};

// =========================================================
// 🌌 超極・覚醒 条件アップデート（絆Lv.20 ＋ 終焉3体・12T以内・部位破壊・手動撃破）
// =========================================================
(function upgradeSuperApexConditions() {
  function gafGetBondLvSafe(charId) {
    if (typeof boGetLevel === "function") return boGetLevel(charId);
    const pt = gafGetCharBondPt(charId);
    if (pt >= 1280) return 20;
    if (pt >= 100) return 5;
    return 1;
  }

  const origEnsure = gafEnsureState;
  gafEnsureState = function() {
    const s = origEnsure.apply(this, arguments);
    if (s && s.apex) {
      s.apex.endMasterTrial = s.apex.endMasterTrial || {}; // { charId: [enemyId, ...] }
    }
    return s;
  };

  gafCheckApexConditions = function(charId) {
    const s = gafEnsureState();
    const ch = typeof getCharProfile === "function" ? getCharProfile(charId) : null;
    if (!s || !ch) return null;

    const lv = Number(state.charLevels?.[charId] || 1);
    const rank = Number(state.charRanks?.[charId] || 0);
    const dupe = Number(state.charDupes?.[charId] || 0);
    const treeStage = Number(state.skillTrees?.[charId] || 0);
    const treeMax = (window.MF_DATA?.SKILL_TREE_NODES || []).length || 4;
    const isProtag = !!ch.isProtagonist;
    const bondLv = gafGetBondLvSafe(charId);
    const bondOk5 = isProtag ? Number(state.playerRank || 1) >= 20 : (bondLv >= 5 || gafGetCharBondPt(charId) >= 100);

    const apexChecks = [
      { label: "レベル Lv.100（昇格ランク4 MAX）", ok: lv >= 100 && rank >= 4, cur: `Lv.${lv} / R${rank}` },
      { label: `スキルツリー全ノード解放（${treeMax}/${treeMax}）`, ok: treeStage >= treeMax, cur: `${treeStage}/${treeMax}` },
      { label: isProtag ? "開拓ランク Lv.20 以上（主人公特別条件）" : "絆Lv.5（100Pt）達成", ok: bondOk5, cur: isProtag ? `Rank.${state.playerRank || 1}` : `絆Lv.${bondLv}` },
      { label: "極の試練：この隊員を編成して★★★災厄以上を手動撃破", ok: !!s.apex.calamityTrial[charId], cur: s.apex.calamityTrial[charId] ? "達成済" : "未達成" }
    ];

    const isSSR = ch.rarity === "SSR";
    const masteredList = Array.isArray(s.apex.endMasterTrial?.[charId]) ? s.apex.endMasterTrial[charId] : [];
    const superChecks = isSSR ? [
      { label: "👑 極・覚醒を解放済み", ok: !!s.apex.unlocked[charId], cur: s.apex.unlocked[charId] ? "達成済" : "未解放" },
      { label: "限界突破 完凸（凸 +5 / 5）", ok: dupe >= 5, cur: `凸 +${dupe}/5` },
      { label: "💞 絆レベル Lv.20（MAX）到達", ok: bondLv >= 20, cur: `絆Lv.${bondLv}/20` },
      { label: "超極の試練：この隊員を編成して★★★★終焉を手動撃破", ok: !!s.apex.endTrial[charId], cur: s.apex.endTrial[charId] ? "達成済" : "未達成" },
      { label: "🔥【超絶試練】異なる3体の★★★★終焉ボスを『手動・12T以内・部位破壊あり』で撃破", ok: masteredList.length >= 3, cur: `${Math.min(3, masteredList.length)} / 3体` }
    ] : [];

    return {
      ch,
      isSSR,
      tier: gafGetCharApexTier(charId),
      apexChecks,
      canApex: !s.apex.unlocked[charId] && apexChecks.every(c => c.ok),
      superChecks,
      canSuper: isSSR && !s.apex.superUnlocked[charId] && superChecks.every(c => c.ok)
    };
  };

  // バトル勝利時に「異なる★★★★終焉ボスを12T以内・部位破壊あり・手動撃破」を記録
  if (typeof window.finishBattle === "function" && !window.finishBattle._gafMasterHooked) {
    const origFinish = window.finishBattle;
    window.finishBattle = function(isWin) {
      const snap = (isWin && typeof btl !== "undefined" && btl && !btl.finished)
        ? {
            tierId: Number(btl.tierId || 0),
            isManual: !btl.usedAuto,
            isHunt: !!(btl.ctx?.isTieredHunt || !btl.ctx),
            turns: Number(btl.turn ?? btl.turns ?? 1),
            partBreaks: Math.max(
              Number(btl.stats?.partBreaks || 0),
              (btl.parts || []).filter(p => p && (p.broken || Number(p.hp) <= 0)).length
            ),
            enemyId: String(btl.enemy?.id || btl.enemyId || btl.id || "boss"),
            partyIds: [...(state?.party || [])]
          }
        : null;
      const r = origFinish.apply(this, arguments);
      if (snap && snap.isHunt && snap.isManual && snap.tierId >= 4 && snap.turns <= 12 && snap.partBreaks >= 1) {
        const s = gafEnsureState();
        if (s) {
          let updated = false;
          snap.partyIds.forEach(id => {
            s.apex.endMasterTrial[id] = Array.isArray(s.apex.endMasterTrial[id]) ? s.apex.endMasterTrial[id] : [];
            if (!s.apex.endMasterTrial[id].includes(snap.enemyId)) {
              s.apex.endMasterTrial[id].push(snap.enemyId);
              updated = true;
            }
          });
          if (updated) {
            saveGame();
            setTimeout(() => showToast("🔥 超極・超絶試練進捗！異なる★★★★終焉ボスを12T以内＆部位破壊で手動撃破！"), 900);
          }
        }
      }
      return r;
    };
    window.finishBattle._gafMasterHooked = true;
  }
})();
