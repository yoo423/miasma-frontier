// =========================================================
// ⚔️ オンライン対戦・競技コアエンジン（固有カード保持・育成反映・先制＆キルストップ・ジャストガード・マリガン・戦況インスペクタ）
// =========================================================
(function installPvpTacticalCore() {
  const BASE_HP = 10000;
  const BASE_ATK = 1000;
  const BASE_DEF = 500;
  const PVP_REQ_PARTY = 4;
  const PVP_REQ_TACTICS = 12;

  const ELEM_META = {
    fire:  { icon: "🔥", name: "炎" },
    ice:   { icon: "❄️", name: "氷" },
    water: { icon: "💧", name: "水" },
    bolt:  { icon: "⚡", name: "雷" },
    wind:  { icon: "🌪️", name: "風" },
    earth: { icon: "🪨", name: "岩" }
  };

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function makeRng(seedStr) {
    let s = hashSeed(String(seedStr || "pvp"));
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function shuffleWithRng(arr, rng) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normalizeElem(c, fallback = "fire") {
    const raw = String(c?.element || c?.elem || c?.attr || fallback || "fire").toLowerCase();
    if (raw.includes("ice") || raw.includes("氷")) return "ice";
    if (raw.includes("water") || raw.includes("水")) return "water";
    if (raw.includes("bolt") || raw.includes("thunder") || raw.includes("elec") || raw.includes("雷")) return "bolt";
    if (raw.includes("wind") || raw.includes("風")) return "wind";
    if (raw.includes("earth") || raw.includes("rock") || raw.includes("岩")) return "earth";
    return "fire";
  }

  function detectType(card) {
    if (!card) return "attack";
    const t = String(card.type || "").toLowerCase();
    if (t === "ult") return "ult";
    if (t === "attack" || t === "atk") return "attack";
    if (t === "break" || t === "brk") return "break";
    if (t === "guard" || t === "defense" || t === "def" || t === "shield") return "defense";
    if (t === "buff" || t === "heal" || t === "support" || t === "sup") return "support";
    if (card.guardBreakMult && card.guardBreakMult >= 1.5) return "break";
    if (card.shield && !card.power) return "defense";
    if ((card.healRatio || card.heal || card.apGain || card.nextAtkMult > 1 || card.draw) && !card.power) return "support";
    return "attack";
  }

  // =========================================================
  // 1. キャラ実育成データ取得 ＆ リーダーパッシブ定義
  // =========================================================
  function getCharGrowthInfo(charId, ruleMode = "standard") {
    if (ruleMode === "flat") {
      return { lv: 1, dupe: 0, bondLv: 1, growthMult: 1.0, awakenings: [] };
    }
    const lv = Math.max(
      1,
      Number(state?.charLevels?.[charId] || 1),
      Number(state?.uncapped?.charLevels?.[charId] || 1)
    );
    const dupe = Math.min(
      5,
      Math.max(
        0,
        Number(state?.charDupes?.[charId] || 0),
        Number(state?.uncapped?.charDupes?.[charId] || 0),
        Number(window.MF_LIMIT_BREAK?.getDupeCount?.(charId) || 0)
      )
    );
    let bondLv = 1;
    try {
      if (typeof window.boGetLevel === "function") bondLv = Number(window.boGetLevel(charId) || 1);
      else if (typeof window.getBondLevel === "function") bondLv = Number(window.getBondLevel(charId) || 1);
      else {
        const pts = Number(state?.bonds?.[charId] || state?.bondPoints?.[charId] || 0);
        bondLv = pts >= 100 ? 5 + Math.floor((pts - 100) / 40) : (pts >= 65 ? 4 : (pts >= 35 ? 3 : (pts >= 15 ? 2 : 1)));
      }
    } catch (_) {}

    // 対数カーブで育成を確実に実感させつつワンパン環境を防止（最大約+34%）
    const lvBonus = Math.min(0.20, Math.log2(1 + (lv - 1) / 8) * 0.055);
    const dupeBonus = dupe * 0.024; // 5凸で+12%
    const bondBonus = Math.min(0.05, Math.max(0, bondLv - 1) * 0.01);
    const growthMult = Number((1 + lvBonus + dupeBonus + bondBonus).toFixed(3));

    const awakenings = [];
    if (dupe >= 3) awakenings.push("3凸:EX獲得+5%");
    if (dupe >= 5) awakenings.push("完凸:崩し特効+0.4倍/防御10%貫通");
    if (bondLv >= 5) awakenings.push("絆5:防御回復+250＆凍結解除");

    return { lv, dupe, bondLv, growthMult, awakenings };
  }

  function getLeaderPassive(charId) {
    const ch = (typeof window.getCharProfile === "function" ? window.getCharProfile(charId) : null)
      || window.MF_DATA?.CHARACTERS?.[charId] || {};

    // 限定キャラ固有パッシブ（元の個性をPvP用に保持）
    const limitedMap = {
      mikoto:   { id: "mikoto",   icon: "❄️", name: "極氷の先導",     desc: "開幕防壁+900 ＆ 相手に氷付着",               startShield: 900, startEnemyAura: "ice" },
      celestia: { id: "celestia", icon: "🌟", name: "星導の穿孔",     desc: "開幕EX+18% ＆ 全攻撃に防御8%貫通",           startEx: 18, pierceBonus: 0.08 },
      sylphy:   { id: "sylphy",   icon: "🌪️", name: "疾風の先陣",     desc: "開幕AP+1 ＆ 1ターン目手札+1枚",              startAp: 1, startExtraDraw: 1 },
      serina:   { id: "serina",   icon: "💚", name: "聖療の加護",     desc: "毎ターン終了時HP+450 ＆ EX+6%",             turnHeal: 450, turnEx: 6 },
      lily:     { id: "lily",     icon: "🛡️", name: "絶対聖壁",       desc: "開幕防壁+1200 ＆ 防壁維持率85%",             startShield: 1200, shieldKeepRate: 0.85 },
      marina:   { id: "marina",   icon: "💧", name: "蒼海の破甲",     desc: "開幕相手に水付着 ＆ 崩し威力+15%",           startEnemyAura: "water", breakBonus: 0.15 },
      iris:     { id: "iris",     icon: "⚡", name: "連閃の極意",     desc: "3連チェイン3枚目の威力さらに+15%",           chain3Bonus: 0.15 }
    };
    if (limitedMap[charId]) return limitedMap[charId];

    // 役割・武器によるリーダーパッシブ
    const roleText = `${ch.role || ""} ${ch.weapon || ""}`.toLowerCase();
    if (/tank|guard|shield|盾|守護|防御/.test(roleText)) {
      return { id: "role_guard", icon: "🛡️", name: "鉄壁の指揮", desc: "開幕防壁+700 ＆ ジャストガード反撃+30%", startShield: 700, jgBonus: 0.30 };
    }
    if (/hammer|spear|break|槌|槍|崩/.test(roleText)) {
      return { id: "role_break", icon: "💥", name: "破甲の指揮", desc: "崩し威力+15% ＆ 防壁破壊時EX+8%", breakBonus: 0.15, breakExBonus: 8 };
    }
    if (/staff|heal|support|sniper|assault|杖|支援|回復|狙撃/.test(roleText)) {
      return { id: "role_support", icon: "✨", name: "戦術支援指揮", desc: "回復効果+12% ＆ 毎ターン終了時EX+5%", healBonus: 0.12, turnEx: 5 };
    }
    return { id: "role_attack", icon: "⚔️", name: "強襲の指揮", desc: "3連チェイン3枚目の威力+12%", chain3Bonus: 0.12 };
  }

  function calcPartyStatProfile(partyIds, ruleMode = "standard") {
    const ids = Array.isArray(partyIds) ? partyIds.filter(Boolean).slice(0, PVP_REQ_PARTY) : [];
    if (ruleMode === "flat" || ids.length === 0) {
      return { hpRatio: 1.0, atkRatio: 1.0, defRatio: 1.0, growthBonus: 1.0, avgLv: 1, totalDupes: 0 };
    }

    let sumHp = 0, sumAtk = 0, sumDef = 0;
    let sumGrowth = 0, sumLv = 0, totalDupes = 0;
    const chars = window.MF_DATA?.CHARACTERS || {};

    ids.forEach(cid => {
      const ch = chars[cid] || {};
      const g = getCharGrowthInfo(cid, ruleMode);
      sumGrowth += g.growthMult;
      sumLv += g.lv;
      totalDupes += g.dupe;

      let st = null;
      try {
        if (typeof window.calcCharStatsAt === "function") {
          st = window.calcCharStatsAt(cid, { lv: g.lv, dupe: g.dupe });
        }
      } catch (_) {}

      const hp = Number(st?.hp || ch.baseHp || ch.hp || 1200);
      const atk = Number(st?.atk || ch.baseAtk || ch.atk || 220);
      const def = Number(st?.def || ch.baseDef || ch.def || 120);
      sumHp += hp;
      sumAtk += atk;
      sumDef += def;
    });

    // 攻撃型／耐久型の個性をステータス配分へ反映（0.88〜1.15倍の競技レンジ）
    const normHp = sumHp / Math.max(1, ids.length) / 1200;
    const normAtk = sumAtk / Math.max(1, ids.length) / 220;
    const normDef = sumDef / Math.max(1, ids.length) / 120;
    const avgNorm = Math.max(0.1, (normHp + normAtk + normDef) / 3);
    const clampRatio = (v) => Number(Math.max(0.88, Math.min(1.15, v)).toFixed(3));

    const avgGrowth = sumGrowth / Math.max(1, ids.length);
    const growthBonus = Number(Math.min(1.18, 1 + (avgGrowth - 1) * 0.55).toFixed(3));

    return {
      hpRatio: clampRatio(normHp / avgNorm),
      atkRatio: clampRatio(normAtk / avgNorm),
      defRatio: clampRatio(normDef / avgNorm),
      growthBonus,
      avgLv: Math.round(sumLv / Math.max(1, ids.length)),
      totalDupes
    };
  }

  // =========================================================
  // 2. 元カード固有性能を消さないPvPカード変換（固有3枚＋戦術12枚）
  // =========================================================
  function convertCardToPvpFormat(rawCard, opts = {}) {
    const {
      isCharCard = false,
      charId = "",
      ownerName = "戦術札",
      growth = { lv: 1, dupe: 0, bondLv: 1, growthMult: 1.0 },
      cardLv = 1,
      ruleMode = "standard",
      fallbackElem = "fire",
      uidSuffix = ""
    } = opts;

    const type = detectType(rawCard);
    const elem = normalizeElem(rawCard, fallbackElem);
    const em = ELEM_META[elem] || ELEM_META.fire;
    const cost = Math.max(0, Math.min(5, Math.round(Number(rawCard.cost ?? rawCard.ap ?? 1))));
    const isUr = !!(rawCard.isUr || String(rawCard.rarity || "").toUpperCase() === "UR" || /【極】/.test(rawCard.name || ""));
    const rarity = isCharCard ? "CHAR" : (isUr ? "UR" : String(rawCard.rarity || "R").toUpperCase());

    // 育成倍率（標準ルールではキャラ育成／カードLvがしっかり反映）
    const cardLvMult = ruleMode === "flat" ? 1.0 : (1 + Math.max(0, cardLv - 1) * 0.05);
    const rarMult = ruleMode === "flat" ? 1.0 : (isUr ? 1.08 : (rarity === "SSR" ? 1.04 : 1.0));
    const scaleMult = isCharCard ? growth.growthMult : (cardLvMult * rarMult);

    // 元の power を尊重（極端なPvE倍率だけ緩やかカーブ）
    const costBasePwr = [0.72, 1.06, 1.48, 1.92, 2.42, 2.95][cost] || 1.08;
    let power = 0;
    if (type === "attack" || type === "break") {
      const rawPwr = Number(rawCard.power || 0);
      const basePwr = rawPwr > 0
        ? (rawPwr <= 2.2 ? rawPwr : 2.2 + Math.min(1.15, (rawPwr - 2.2) * 0.42))
        : (type === "break" ? costBasePwr * 0.85 : costBasePwr);
      power = Number((basePwr * scaleMult).toFixed(2));
    }

    // 元の防壁・回復・バフ・AP供給・ドロー・崩し特効を保持
    let shield = 0;
    const rawShield = Number(rawCard.shield || 0);
    if (rawShield > 0) {
      const baseSh = rawShield <= 10
        ? Math.round(rawShield * BASE_HP * 0.28)
        : Math.round(rawShield);
      shield = Math.min(3600, Math.max(850, Math.round(baseSh * scaleMult)));
    } else if (type === "defense") {
      shield = Math.round((1150 + cost * 520) * scaleMult);
    }

    let heal = 0;
    const rawHealRatio = Number(rawCard.healRatio || 0);
    const rawHealFlat = Number(rawCard.heal || 0);
    if (rawHealRatio > 0) {
      heal = Math.min(2800, Math.max(450, Math.round(rawHealRatio * BASE_HP * 0.45 * scaleMult)));
    } else if (rawHealFlat > 0) {
      heal = Math.min(2800, Math.round(rawHealFlat * scaleMult));
    } else if (type === "support" && !rawCard.nextAtkMult && !rawCard.apGain && !rawCard.draw) {
      heal = Math.round((950 + cost * 420) * scaleMult);
    } else if (type === "defense" && rawShield === 0) {
      heal = Math.round(320 * scaleMult);
    }

    let buff = 0;
    if (Number(rawCard.nextAtkMult || 0) > 1) {
      buff = Number(Math.min(0.65, (Number(rawCard.nextAtkMult) - 1) * (ruleMode === "flat" ? 1 : (1 + (cardLv - 1) * 0.03))).toFixed(2));
    } else if (Number(rawCard.buff || 0) > 0) {
      buff = Number(Math.min(0.65, Number(rawCard.buff)).toFixed(2));
    } else if (type === "support" && heal === 0 && !rawCard.apGain && !rawCard.draw) {
      buff = Number((0.20 + cost * 0.07).toFixed(2));
    }

    const apGain = Math.min(2, Math.max(0, Math.floor(Number(rawCard.apGain || 0))));
    const draw = Math.min(2, Math.max(0, Math.floor(Number(rawCard.draw || 0))));
    let breakMult = type === "break"
      ? Math.max(1.8, Math.min(3.5, Number(rawCard.guardBreakMult || rawCard.breakMult || 2.4)))
      : 1.0;

    // キャラ凸・絆 ＆ カードLv.5マスター効果
    let pierce = Number(rawCard.pierce || 0);
    let extraExGain = 0;
    let breakExBonus = 0;
    let jgBonus = 0;
    let cleanseFreeze = false;
    const bonusTags = [];

    if (ruleMode !== "flat") {
      if (isCharCard) {
        if (growth.dupe >= 3) { extraExGain += 5; bonusTags.push("3凸EX+5%"); }
        if (growth.dupe >= 5) {
          if (type === "break") breakMult = Number((breakMult + 0.4).toFixed(2));
          if (type === "attack" || type === "break") pierce += 0.10;
          bonusTags.push("完凸覚醒");
        }
        if (growth.bondLv >= 5 && (type === "defense" || type === "support")) {
          heal += 250;
          cleanseFreeze = true;
          bonusTags.push("絆5浄化+250");
        }
      } else if (cardLv >= 5) {
        if (type === "attack") { pierce += 0.15; bonusTags.push("Lv5貫通15%"); }
        else if (type === "break") { breakExBonus += 10; bonusTags.push("Lv5破壊EX+10%"); }
        else if (type === "defense") { jgBonus += 0.25; bonusTags.push("Lv5反撃+25%"); }
        else if (type === "support") { heal += 450; bonusTags.push("Lv5回復+450"); }
      }
    }

    const summary = rawCard.summary || (
      type === "break" ? `${em.name}崩し×${power}/防壁×${breakMult}` :
      type === "defense" ? `防壁+${shield}${heal > 0 ? `/回復+${heal}` : ""}` :
      type === "support" ? `${heal > 0 ? `回復+${heal} ` : ""}${buff > 0 ? `バフ+${Math.round(buff * 100)}% ` : ""}${apGain > 0 ? `AP+${apGain} ` : ""}${draw > 0 ? `${draw}ドロー` : ""}`.trim() :
      `${em.name}${Math.round(power * 100)}%攻撃`
    );

    return {
      id: rawCard.id || `card_${uidSuffix}`,
      uid: `${rawCard.id || "c"}_${uidSuffix}`,
      charId: isCharCard ? charId : "",
      rarity,
      lv: isCharCard ? growth.lv : cardLv,
      dupe: isCharCard ? growth.dupe : 0,
      bondLv: isCharCard ? growth.bondLv : 0,
      name: String(rawCard.name || "戦術札").slice(0, 16),
      type,
      element: elem,
      cost,
      power,
      breakMult,
      shield,
      heal,
      buff,
      apGain,
      draw,
      pierce: Number(pierce.toFixed(2)),
      extraExGain,
      breakExBonus,
      jgBonus,
      cleanseFreeze,
      bonusTags,
      icon: rawCard.icon || (type === "break" ? "💥" : type === "defense" ? "🛡️" : type === "support" ? "💚" : em.icon),
      owner: isCharCard ? ownerName : (rarity === "UR" ? "戦術札・UR" : "戦術札"),
      summary,
      desc: rawCard.desc || ""
    };
  }

  function compileDeck(ruleMode, partyIds, tacticMap) {
    const fixedCards = [];
    const tacticCards = [];
    const charDb = window.MF_DATA?.CHARACTERS || {};
    const tacticDb = (window.MF_CARDS?.ensurePool ? window.MF_CARDS.ensurePool() : window.MF_CARDS?.TACTIC_CARDS) || {};

    // 1. 隊員4名の「元の固有カード3枚」をそのまま採用（計12枚）
    (partyIds || []).slice(0, PVP_REQ_PARTY).forEach((cid, pIdx) => {
      const ch = charDb[cid] || { name: cid, element: "fire" };
      const elem = normalizeElem(ch, "fire");
      const em = ELEM_META[elem] || ELEM_META.fire;
      const growth = getCharGrowthInfo(cid, ruleMode);

      let nativeCards = [];
      try {
        if (typeof window.MF_CARDS?.getCharCards === "function") {
          nativeCards = window.MF_CARDS.getCharCards(cid) || [];
        }
      } catch (_) {}

      if (Array.isArray(nativeCards) && nativeCards.length > 0) {
        nativeCards.slice(0, 3).forEach((nc, cIdx) => {
          fixedCards.push(convertCardToPvpFormat(nc, {
            isCharCard: true,
            charId: cid,
            ownerName: ch.name || cid,
            growth,
            ruleMode,
            fallbackElem: elem,
            uidSuffix: `ch_${cid}_${pIdx}_${cIdx}`
          }));
        });
      }

      // 固有カードが3枚未満だった場合の安全補完
      const fallbacks = [
        { id: `fix_${cid}_atk`, name: `${ch.name}・連撃`, type: "attack", element: elem, cost: 1, power: 1.08, icon: em.icon, summary: `${em.name}108%攻撃` },
        { id: `fix_${cid}_brk`, name: `${ch.name}・強襲崩し`, type: "break", element: elem, cost: 2, power: 0.98, guardBreakMult: 2.4, icon: "💥", summary: "防壁2.4倍崩し" },
        { id: `fix_${cid}_def`, name: `${ch.name}・結界展開`, type: "defense", element: elem, cost: 1, shield: 1350, heal: 420, buff: 0.15, icon: "🛡️", summary: "防壁+回復+次撃15%" }
      ];
      let fIdx = 0;
      while (fixedCards.length < (pIdx + 1) * 3) {
        fixedCards.push(convertCardToPvpFormat(fallbacks[fIdx % 3], {
          isCharCard: true,
          charId: cid,
          ownerName: ch.name || cid,
          growth,
          ruleMode,
          fallbackElem: elem,
          uidSuffix: `fb_${cid}_${pIdx}_${fIdx}`
        }));
        fIdx += 1;
      }
    });

    while (fixedCards.length < PVP_REQ_PARTY * 3) {
      const idx = fixedCards.length;
      fixedCards.push(convertCardToPvpFormat(
        { id: `fix_std_${idx}`, name: "第7小隊・戦術連撃", type: "attack", element: "fire", cost: 1, power: 1.05, icon: "🔥" },
        { isCharCard: true, ownerName: "第7小隊", ruleMode, uidSuffix: `std_${idx}` }
      ));
    }

    // 2. 戦術カード12枚（元カードの固有性能＆Lv1〜5・Lv.5ボーナスを保持）
    const leadElem = normalizeElem(charDb[partyIds?.[0]] || {}, "fire");
    Object.entries(tacticMap || {}).forEach(([cardId, count]) => {
      const base = tacticDb[cardId];
      if (!base) return;
      let leveled = base;
      try {
        if (ruleMode !== "flat" && typeof window.MF_CARDS?.getLeveledTacticCard === "function") {
          const lvCard = window.MF_CARDS.getLeveledTacticCard(cardId);
          if (lvCard) leveled = { ...base, ...lvCard };
        }
      } catch (_) {}

      const cardLv = ruleMode === "flat"
        ? 1
        : Math.max(1, Math.min(5, Number(window.MF_CARDS?.getCardLevel?.(cardId) || state?.cardLevels?.[cardId] || state?.ownedCards?.[cardId] || 1)));

      for (let i = 0; i < Math.min(3, Number(count || 0)); i++) {
        if (tacticCards.length < PVP_REQ_TACTICS) {
          tacticCards.push(convertCardToPvpFormat(leveled, {
            isCharCard: false,
            cardLv,
            ruleMode,
            fallbackElem: leadElem,
            uidSuffix: `tac_${cardId}_${i}`
          }));
        }
      }
    });

    let tFill = 0;
    const stdTactics = [
      { id: "tac_std_atk", name: "標準戦術・一閃", type: "attack", element: "fire", cost: 1, power: 1.08, icon: "⚔️" },
      { id: "tac_std_brk", name: "標準戦術・破盾", type: "break", element: "water", cost: 2, power: 1.15, guardBreakMult: 2.4, icon: "💥" },
      { id: "tac_std_def", name: "標準戦術・防壁", type: "defense", element: "earth", cost: 1, shield: 1550, heal: 350, icon: "🛡️" },
      { id: "tac_std_sup", name: "標準戦術・応急", type: "support", element: "wind", cost: 1, heal: 1350, buff: 0.25, icon: "💚" }
    ];
    while (tacticCards.length < PVP_REQ_TACTICS) {
      tacticCards.push(convertCardToPvpFormat(stdTactics[tFill % stdTactics.length], {
        isCharCard: false, cardLv: 1, ruleMode, uidSuffix: `tfill_${tFill}`
      }));
      tFill += 1;
    }

    return [...fixedCards, ...tacticCards];
  }

  // =========================================================
  // 3. ファイター初期化（相対戦力補正＋育成配分＋共鳴＋リーダーパッシブ）
  // =========================================================
  function calcCompetitiveScale(myPower, oppPower, ruleMode) {
    if (ruleMode === "flat") return 1.0;
    const pMe = Math.max(100, Number(myPower || 1000));
    const pOpp = Math.max(100, Number(oppPower || 1000));
    const delta = 0.25 * Math.tanh(Math.log10(pMe / pOpp) / 0.85);
    return Math.max(0.80, Math.min(1.25, Number((1.0 + delta).toFixed(2))));
  }

  function applyStatsToFighter(fighter, scale, getResonanceDef) {
    const sc = Math.max(0.75, Math.min(1.30, Number(scale || 1.0)));
    const res = getResonanceDef(fighter.resKey);
    const st = res?.stats || {};
    const lp = fighter.leaderPassive || getLeaderPassive(fighter.leadCharId);
    const prof = fighter.statProfile || { hpRatio: 1, atkRatio: 1, defRatio: 1, growthBonus: 1 };

  const effScale = Number((sc * (prof.growthBonus || 1)).toFixed(3));
    fighter.scalePct = Math.round(effScale * 100);
    fighter.maxHp = Math.round(BASE_HP * effScale * (prof.hpRatio || 1) * (1 + (st.hp || 0)));
    fighter.hp = fighter.maxHp;
    fighter.atk = Math.round(BASE_ATK * effScale * (prof.atkRatio || 1) * (1 + (st.atk || 0)));
    fighter.def = Math.round(BASE_DEF * effScale * (prof.defRatio || 1) * (1 + (st.def || 0)));
    fighter.shield = Math.round(((st.startShield || 0) + (lp.startShield || 0)) * effScale);
    fighter.ap = Math.min(6, 4 + (st.startAp || 0) + (lp.startAp || 0));
    fighter.ex = Math.min(100, (st.startEx || 0) + (lp.startEx || 0));
    fighter.leaderPassive = lp;
    return fighter;
  }

  function createFighterState(meta, oppPower, ruleMode, deckCards, seedStr, getResonanceDef) {
    const myUid = String(state?.onlineRankingUid || "");
    const isLocalSelf = myUid && String(meta.uid) === myUid;
    const partyIds = Array.isArray(meta.partyIds) && meta.partyIds.length > 0
      ? meta.partyIds.slice(0, 4)
      : [meta.leadCharId || "lunaria"];

    const statProfile = isLocalSelf
      ? calcPartyStatProfile(partyIds, ruleMode)
      : (meta.statProfile || { hpRatio: 1, atkRatio: 1, defRatio: 1, growthBonus: ruleMode === "flat" ? 1 : 1.06, avgLv: 1, totalDupes: 0 });
    const leaderPassive = getLeaderPassive(partyIds[0] || meta.leadCharId || "lunaria");

    const rng = makeRng(seedStr);
    const shuffled = shuffleWithRng(deckCards, rng);
    const initHandCount = Math.min(6, 5 + (leaderPassive.startExtraDraw || 0));
    const hand = shuffled.splice(0, initHandCount);

    const scale = calcCompetitiveScale(meta.partyPower, oppPower, ruleMode);
    return applyStatsToFighter({
      uid: meta.uid,
      name: meta.name,
      title: meta.title || "",
      rp: Number(meta.rp ?? 1000),
      leadCharId: partyIds[0] || meta.leadCharId || "lunaria",
      partyIds,
      resKey: meta.resKey || "neutral",
      partyPower: Math.max(100, Number(meta.partyPower || 1000)),
      statProfile,
      leaderPassive,
      mulliganDone: false,
      jgApBonus: 0,
      scalePct: 100,
      maxHp: BASE_HP,
      hp: BASE_HP,
      atk: BASE_ATK,
      def: BASE_DEF,
      shield: 0,
      ap: 4,
      ex: 0,
      aura: "",
      nextAtkBuff: 0,
      frozen: false,
      hand,
      deck: shuffled,
      discard: []
    }, scale, getResonanceDef);
  }

  // =========================================================
  // 4. 開幕マリガン実行（1T目・1回限り）
  // =========================================================
  function executeMulligan(fighter, selectedIndices, seedSalt) {
    if (!fighter || fighter.mulliganDone) return { ok: false, count: 0 };
    const hand = Array.isArray(fighter.hand) ? fighter.hand : [];
    const deck = Array.isArray(fighter.deck) ? fighter.deck : [];
    if (hand.length === 0 || deck.length === 0) return { ok: false, count: 0 };

    // カード選択中なら選択札だけ引き直し／未選択なら全手札を引き直し
    const validIdxs = Array.isArray(selectedIndices)
      ? [...new Set(selectedIndices.map(Number).filter(i => i >= 0 && i < hand.length))]
      : [];
    const targetIdxs = validIdxs.length > 0 ? validIdxs : hand.map((_, i) => i);

    const rng = makeRng(`mul_${fighter.uid}_${seedSalt}_${Date.now()}`);
    const returnSet = new Set(targetIdxs);
    const returned = [];
    const kept = [];

    hand.forEach((c, idx) => {
      if (returnSet.has(idx)) returned.push(c);
      else kept.push(c);
    });

    const newDeck = shuffleWithRng([...deck, ...returned], rng);
    const drawn = newDeck.splice(0, returned.length);

    fighter.hand = [...kept, ...drawn];
    fighter.deck = newDeck;
    fighter.mulliganDone = true;
    return { ok: true, count: drawn.length };
  }

  // =========================================================
  // 5. 完全競技ターン解決（先制権・キルストップ・ジャストガード・AP繰り越し・瘴霧暴走）
  // =========================================================
  function drawCards(fighter, count, rng) {
    for (let i = 0; i < count; i++) {
      if (fighter.hand.length >= 6) break;
      if (fighter.deck.length === 0) {
        if (fighter.discard.length === 0) break;
        fighter.deck = shuffleWithRng(fighter.discard, rng);
        fighter.discard = [];
      }
      const c = fighter.deck.shift();
      if (c) fighter.hand.push(c);
    }
  }

  function resolveTurn(room, hostMove, guestMove, helpers) {
    const { getResonanceDef, getResonanceMatchup, checkElementReaction } = helpers;
    const H = JSON.parse(JSON.stringify(room.hostState));
    const G = JSON.parse(JSON.stringify(room.guestState));
    const rng = makeRng(`${room.roomId}_T${room.turn}`);
    const logs = [];

    // 1ターン目の開幕リーダー相手付着効果（未適用時）
    if (room.turn === 1) {
      if (H.leaderPassive?.startEnemyAura && !G.aura) G.aura = H.leaderPassive.startEnemyAura;
      if (G.leaderPassive?.startEnemyAura && !H.aura) H.aura = G.leaderPassive.startEnemyAura;
    }

    // 6ターン目以降：瘴霧暴走（サドンデス）
    const suddenLv = Math.max(0, Number(room.turn || 1) - 5);
    const suddenDmgMult = 1 + suddenLv * 0.20;
    const suddenHealMult = Math.max(0.20, 1 - suddenLv * 0.25);
    if (suddenLv > 0) {
      logs.push(`☣️ 【瘴霧暴走 Lv.${suddenLv}】与ダメ+${Math.round(suddenLv * 20)}% ／ 回復-${Math.round((1 - suddenHealMult) * 100)}%`);
    }

    const extractPlayed = (fighter, move) => {
      const idxs = Array.isArray(move?.indices) ? move.indices : [];
      const uniqueSorted = [...new Set(idxs.map(Number).filter(i => i >= 0 && i < fighter.hand.length))].slice(0, 3);
      const played = [];
      let spentAp = 0;
      uniqueSorted.forEach(i => {
        const c = fighter.hand[i];
        const cost = Number(c?.cost || 0);
        if (c && spentAp + cost <= fighter.ap) { spentAp += cost; played.push(c); }
      });
      const usedSet = new Set(played);
      fighter.hand = fighter.hand.filter(c => !usedSet.has(c));
      played.forEach(c => {
        if (!c.isUlt && c.type !== "ult") fighter.discard.push(c);
      });
      fighter.ap = Math.max(0, fighter.ap - spentAp);
      return { cards: played, spentAp };
    };

    const hExt = extractPlayed(H, hostMove);
    const gExt = extractPlayed(G, guestMove);
    const hCards = hExt.cards;
    const gCards = gExt.cards;

    const hHasUltCard = hCards.some(c => c.isUlt || c.type === "ult");
    const gHasUltCard = gCards.some(c => c.isUlt || c.type === "ult");
    const hUseExLegacy = !hHasUltCard && !!(hostMove?.useEx && H.ex >= 100);
    const gUseExLegacy = !gHasUltCard && !!(guestMove?.useEx && G.ex >= 100);
    if (hUseExLegacy) H.ex = 0;
    if (gUseExLegacy) G.ex = 0;

    // --- ① 先制権（イニシアチブ）判定 ---
    const speedRank = (cards) => {
      const first = cards[0];
      if (!first) return 9;
      if (first.type === "defense" || first.type === "support") return 1;
      if (first.type === "break") return 2;
      if (first.type === "attack") return 3;
      return 4;
    };

    let hostFirst = true;
    const hScoreAp = hCards.length === 0 ? 99 : hExt.spentAp;
    const gScoreAp = gCards.length === 0 ? 99 : gExt.spentAp;
    if (hScoreAp !== gScoreAp) {
      hostFirst = hScoreAp < gScoreAp;
    } else if (speedRank(hCards) !== speedRank(gCards)) {
      hostFirst = speedRank(hCards) < speedRank(gCards);
    } else {
      hostFirst = (Number(room.turn || 1) % 2) === 1;
    }

    const firstSide = hostFirst
      ? { key: "host", actor: H, target: G, cards: hCards, useExLegacy: hUseExLegacy, chain3: hCards.length === 3, spentAp: hExt.spentAp }
      : { key: "guest", actor: G, target: H, cards: gCards, useExLegacy: gUseExLegacy, chain3: gCards.length === 3, spentAp: gExt.spentAp };
    const secondSide = hostFirst
      ? { key: "guest", actor: G, target: H, cards: gCards, useExLegacy: gUseExLegacy, chain3: gCards.length === 3, spentAp: gExt.spentAp }
      : { key: "host", actor: H, target: G, cards: hCards, useExLegacy: hUseExLegacy, chain3: hCards.length === 3, spentAp: hExt.spentAp };

    if (hCards.length > 0 || gCards.length > 0) {
      logs.push(`⚡ 【先制】${firstSide.actor.name}が先手を奪取！（消費AP ${firstSide.spentAp} vs ${secondSide.spentAp}）`);
    }

    const turnFlags = {
      host:  { guarded: false, jgTriggered: false, jgCardBonus: 0, staggered: false, brokeOpp: false },
      guest: { guarded: false, jgTriggered: false, jgCardBonus: 0, staggered: false, brokeOpp: false }
    };

    let killStopped = false;
    let winnerUid = "";

    const checkKillStop = (attacker, defender) => {
      if (defender.hp <= 0 && !killStopped) {
        killStopped = true;
        winnerUid = attacker.uid;
        logs.push(`💀 【キルストップ】${attacker.name}が先手で撃破！相手の後続行動を完全中断！`);
        return true;
      }
      return killStopped;
    };

    const addExWithRes = (actor, baseAmt) => {
      const mult = 1 + (getResonanceDef(actor.resKey)?.stats?.exGain || 0);
      actor.ex = Math.min(100, actor.ex + Math.round(baseAmt * mult));
    };

    // --- フェーズ1：防御・支援 ---
    const runDefSup = (side) => {
      const actor = side.actor;
      const sc = Number(actor.scalePct || 100) / 100;
      const resSt = getResonanceDef(actor.resKey)?.stats || {};
      const lp = actor.leaderPassive || {};

      side.cards.forEach((c, idx) => {
        if (c.type !== "defense" && c.type !== "support") return;
        const chainBonus = (side.chain3 && idx === 2) ? (1.25 + (lp.chain3Bonus || 0)) : 1.0;

        if (c.type === "defense") {
          turnFlags[side.key].guarded = true;
          turnFlags[side.key].jgCardBonus = Math.max(turnFlags[side.key].jgCardBonus, Number(c.jgBonus || 0));
        }

        if (c.shield > 0) {
          const sh = Math.round(c.shield * sc * (1 + (resSt.shield || 0)) * chainBonus);
          actor.shield += sh;
          logs.push(`${c.icon} ${actor.name}『${c.name}』防壁 +${sh.toLocaleString()}`);
        }
        if (c.heal > 0) {
          const hl = Math.round(c.heal * sc * (1 + (resSt.heal || 0) + (lp.healBonus || 0)) * chainBonus * suddenHealMult);
          actor.hp = Math.min(actor.maxHp, actor.hp + hl);
          logs.push(`💚 ${actor.name}『${c.name}』HP +${hl.toLocaleString()}`);
        }
        if (c.cleanseFreeze && actor.frozen) {
          actor.frozen = false;
          logs.push(`✨ ${actor.name}『${c.name}』絆覚醒で凍結を浄化！`);
        }
        if (c.buff > 0) {
          actor.nextAtkBuff = Number((actor.nextAtkBuff + c.buff * chainBonus).toFixed(2));
          logs.push(`✨ ${actor.name}『${c.name}』次撃強化 +${Math.round(c.buff * chainBonus * 100)}%`);
        }
        if (c.apGain > 0) {
          actor.ap = Math.min(6, actor.ap + c.apGain);
        }
        if (c.draw > 0) {
          drawCards(actor, c.draw, rng);
        }
        addExWithRes(actor, 14 + Number(c.extraExGain || 0));
      });
    };

    runDefSup(firstSide);
    runDefSup(secondSide);

    // --- フェーズ2：崩し ＆ フェーズ3：攻撃（先制→後攻・キルストップ＆ジャストガード対応） ---
    const runOffensive = (side, phaseType) => {
      if (killStopped) return;
      const actor = side.actor;
      const target = side.target;
      const myKey = side.key;
      const oppKey = myKey === "host" ? "guest" : "host";
      const actorResSt = getResonanceDef(actor.resKey)?.stats || {};
      const actorLp = actor.leaderPassive || {};
      const targetLp = target.leaderPassive || {};
      const matchup = getResonanceMatchup(actor.resKey, target.resKey);
      const matchupMult = matchup === "adv" ? 1.12 : (matchup === "dis" ? 0.92 : 1.0);

      for (let idx = 0; idx < side.cards.length; idx++) {
        if (killStopped) break;
        const c = side.cards[idx];
        if (c.type !== phaseType) continue;

        const chainBonus = (side.chain3 && idx === 2) ? (1.25 + (actorLp.chain3Bonus || 0)) : 1.0;
        const buffMult = 1 + Number(actor.nextAtkBuff || 0);
        actor.nextAtkBuff = 0;
        const staggerMult = turnFlags[myKey].staggered ? 0.65 : 1.0;
        const breakBonusMult = phaseType === "break"
          ? (1 + (actorResSt.breakBonus || 0) + (actorLp.breakBonus || 0))
          : 1.0;

        // 防御貫通（完凸・Lv5・リーダーパッシブ）
        const totalPierce = Math.min(0.45, Number(c.pierce || 0) + Number(actorLp.pierceBonus || 0));
        const effDef = target.def * (1 - totalPierce);

        // ジャストガード判定：攻撃フェーズで相手が防御展開中（かつ崩されていない）
        const triggerJustGuard = phaseType === "attack" && turnFlags[oppKey].guarded && !turnFlags[myKey].brokeOpp;
        const jgDmgCut = triggerJustGuard ? 0.75 : 1.0;

        const react = checkElementReaction(target.aura, c.element, target, actor);
        const defRed = 500 / (500 + effDef);
        let rawDmg = actor.atk * c.power * chainBonus * buffMult * staggerMult * breakBonusMult * matchupMult * react.mult * defRed * suddenDmgMult * jgDmgCut + react.bonusDmg;

        const softCap = target.maxHp * (0.34 + suddenLv * 0.04);
        if (rawDmg > softCap) rawDmg = softCap + (rawDmg - softCap) * 0.25;
        let finalDmg = Math.max(120, Math.round(rawDmg));
        let shieldMsg = "";

        if (target.shield > 0) {
          if (phaseType === "break") {
            const breakEff = Math.round(finalDmg * (c.breakMult || 2.4));
            if (breakEff >= target.shield) {
              const remainRatio = Math.max(0.22, 1 - (target.shield / Math.max(1, breakEff)));
              target.shield = 0;
              turnFlags[oppKey].staggered = true;
              turnFlags[oppKey].guarded = false;
              turnFlags[myKey].brokeOpp = true;
              finalDmg = Math.round(finalDmg * remainRatio);
              shieldMsg = " 💥防壁粉砕＆体勢崩し！";
              const extraBreakEx = Number(c.breakExBonus || 0) + Number(actorLp.breakExBonus || 0);
              if (extraBreakEx > 0) addExWithRes(actor, extraBreakEx);
            } else {
              target.shield -= breakEff;
              finalDmg = Math.round(finalDmg * 0.25);
              shieldMsg = `（防壁-${breakEff.toLocaleString()}）`;
            }
          } else {
            const absorbed = Math.min(target.shield, finalDmg);
            target.shield -= absorbed;
            finalDmg -= absorbed;
            shieldMsg = `（防壁軽減 ${absorbed.toLocaleString()}）`;
          }
        }

        target.hp = Math.max(0, target.hp - finalDmg);
        addExWithRes(actor, (phaseType === "break" ? 18 : 16) + Number(c.extraExGain || 0));
        if (c.draw > 0) drawCards(actor, c.draw, rng);
        if (c.apGain > 0) actor.ap = Math.min(6, actor.ap + c.apGain);

        const advTag = matchup === "adv" ? "[有利]" : "";
        logs.push(`${c.icon} ${actor.name}『${c.name}』${side.chain3 && idx === 2 ? "[3連!]" : ""}${advTag}${react.log} → ${finalDmg.toLocaleString()} DMG${shieldMsg}`);

        if (checkKillStop(actor, target)) break;

        // 🛡️⚡ ジャストガード反撃（1ターン1回）
        if (triggerJustGuard && !turnFlags[oppKey].jgTriggered && target.hp > 0) {
          turnFlags[oppKey].jgTriggered = true;
          const jgMult = 0.65 * (1 + Number(turnFlags[oppKey].jgCardBonus || 0) + Number(targetLp.jgBonus || 0));
          const counterRed = 500 / (500 + actor.def);
          let counterDmg = Math.max(220, Math.round(target.atk * jgMult * counterRed * suddenDmgMult));
          if (actor.shield > 0) {
            const abs = Math.min(actor.shield, counterDmg);
            actor.shield -= abs;
            counterDmg = Math.max(80, counterDmg - abs);
          }
          actor.hp = Math.max(0, actor.hp - counterDmg);
          addExWithRes(target, 15);
          target.jgApBonus = 1;
          logs.push(`🛡️⚡ 【ジャストガード】${target.name}の完璧な受け流し！反撃 → ${counterDmg.toLocaleString()} DMG（EX+15%・次T AP+1）`);
          if (checkKillStop(target, actor)) break;
        }
      }
    };

    runOffensive(firstSide, "break");
    runOffensive(secondSide, "break");
    runOffensive(firstSide, "attack");
    runOffensive(secondSide, "attack");

    // --- フェーズ4：EX必殺（先制→後攻・キルストップ対応） ---
    const runEx = (side) => {
      if (killStopped) return;
      const actor = side.actor;
      const target = side.target;
      const matchup = getResonanceMatchup(actor.resKey, target.resKey);
      const matchupMult = matchup === "adv" ? 1.12 : (matchup === "dis" ? 0.92 : 1.0);
      const lp = actor.leaderPassive || {};

      const fireEx = (ultCard, isChain3Third) => {
        if (killStopped) return;
        const chainMult = isChain3Third ? (1.15 + (lp.chain3Bonus || 0)) : 1.0;
        const defRed = 500 / (500 + target.def * 0.7);
        let dmg = Math.round(actor.atk * 2.45 * matchupMult * chainMult * defRed * suddenDmgMult);
        const cap = Math.round(target.maxHp * (0.42 + suddenLv * 0.05));
        if (dmg > cap) dmg = cap;
        const toShield = Math.min(target.shield, Math.round(dmg * 0.5));
        target.shield -= toShield;
        const hpDmg = Math.max(320, dmg - toShield);
        target.hp = Math.max(0, target.hp - hpDmg);
        logs.push(`🌟 【EX必殺】${actor.name}の全力解放！ → ${hpDmg.toLocaleString()} DMG！${ultCard?.name ? `（${ultCard.name}）` : ""}`);
        checkKillStop(actor, target);
      };

      side.cards.forEach((c, idx) => {
        if (c.isUlt || c.type === "ult") fireEx(c, side.chain3 && idx === 2);
      });
      if (side.useExLegacy) fireEx(null, false);
    };

    runEx(firstSide);
    runEx(secondSide);

    if (!killStopped) {
      if (firstSide.chain3) addExWithRes(firstSide.actor, 15);
      if (secondSide.chain3) addExWithRes(secondSide.actor, 15);
    }

    // --- 決着判定 ＆ ターン終了処理（AP+1繰り越し・リーダー毎T効果・EX札降臨） ---
    let phase = "select";
    if (killStopped || H.hp <= 0 || G.hp <= 0) {
      phase = "finished";
      if (!winnerUid) {
        if (H.hp > G.hp) winnerUid = H.uid;
        else if (G.hp > H.hp) winnerUid = G.uid;
        else winnerUid = firstSide.actor.uid;
      }
      logs.push(`🏆 決着！ ${winnerUid === H.uid ? H.name : G.name} の勝利！`);
    } else {
      const createUltCard = (actor) => {
        const ch = (typeof window.getCharProfile === "function" ? window.getCharProfile(actor.leadCharId) : null)
          || window.MF_DATA?.CHARACTERS?.[actor.leadCharId] || {};
        const elKey = ELEM_META[ch.element] ? ch.element : "fire";
        let ultName = "EX・全力解放";
        let ultDesc = "AP0で発動できる最強の切り札。防壁を50%貫通して大ダメージを与える。";
        try {
          const baseUlt = window.MF_CARDS?.getUltCard?.(actor.leadCharId || "protagonist");
          if (baseUlt?.name) ultName = baseUlt.name;
          if (baseUlt?.desc) ultDesc = baseUlt.desc;
        } catch (_) {}
        return {
          id: `pvp_ex_${room.turn}_${actor.uid}`,
          name: ultName,
          icon: "🌟",
          type: "ult",
          isUlt: true,
          rarity: "UR",
          element: elKey,
          cost: 0,
          power: 2.45,
          charId: actor.leadCharId || "lunaria",
          owner: "EX必殺",
          summary: "AP0 超絶ダメ＆防壁半貫通",
          desc: ultDesc
        };
      };

      [H, G].forEach(f => {
        const lp = f.leaderPassive || {};
        // リーダー毎ターン終了効果
        if (lp.turnHeal > 0) {
          const hAmt = Math.round(lp.turnHeal * suddenHealMult);
          f.hp = Math.min(f.maxHp, f.hp + hAmt);
        }
        if (lp.turnEx > 0) addExWithRes(f, lp.turnEx);

        // 防壁維持（リリーは85%、通常70%）
        const keepRate = lp.shieldKeepRate || 0.70;
        f.shield = Math.round(f.shield * keepRate);

        // AP回復 ＋ 余剰AP+1繰り越し ＋ ジャストガードAP+1
        const carryAp = Math.min(1, Math.max(0, Number(f.ap || 0)));
        const baseRecover = f.frozen ? 3 : 4;
        const jgAp = Number(f.jgApBonus || 0);
        f.frozen = false;
        f.jgApBonus = 0;
        f.ap = Math.min(6, baseRecover + carryAp + jgAp);

        // 手札5枚までドロー
        const needDraw = Math.max(0, 5 - f.hand.length);
        if (needDraw > 0) drawCards(f, needDraw, rng);

        // EX100%でEX必殺札降臨
        if (f.ex >= 100) {
          const alreadyHas = f.hand.some(c => c && (c.isUlt || c.type === "ult"));
          if (!alreadyHas) {
            f.ex = 0;
            const uc = createUltCard(f);
            f.hand.push(uc);
            logs.push(`🌟 ${f.name}の手札にEX必殺札『${uc.name}』が降臨！`);
          }
        }
      });
    }

  return {
      hostState: H,
      guestState: G,
      turn: phase === "finished" ? room.turn : room.turn + 1,
      phase,
      winnerUid,
      lastTurnLogs: logs.length ? logs : ["両者、様子見のターンとなった…"],
      turnStartedAt: Date.now()
    };
  }

  // =========================================================
  // 6. 👁️ 戦況・相手捨て札インスペクタ（Shadow DOMで絶対フリーズしない）
  // =========================================================
  function ensureInspectorShadowHost() {
    let host = document.getElementById("pvp-core-shadow-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "pvp-core-shadow-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99998; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function openFieldInspector(room, activeRole, getResonanceDef) {
    if (!room) return;
    const isHost = activeRole === "host" || activeRole === "ai_local";
    const me = isHost ? room.hostState : room.guestState;
    const foe = isHost ? room.guestState : room.hostState;
    if (!me || !foe) return;

    const myRes = getResonanceDef(me.resKey);
    const foeRes = getResonanceDef(foe.resKey);
    const myLp = me.leaderPassive || getLeaderPassive(me.leadCharId);
    const foeLp = foe.leaderPassive || getLeaderPassive(foe.leadCharId);

    const groupDiscard = (list) => {
      const map = new Map();
      (list || []).forEach(c => {
        const key = `${c.name}|${c.type}|${c.cost}`;
        if (!map.has(key)) map.set(key, { card: c, count: 0 });
        map.get(key).count += 1;
      });
      return Array.from(map.values());
    };

    const typeLabel = t => t === "break" ? "💥崩し" : t === "defense" ? "🛡️防御" : t === "support" ? "💚支援" : "⚔️攻撃";
    const renderDiscardChips = (list) => {
      const grouped = groupDiscard(list);
      if (!grouped.length) return `<div style="font-size:11px; color:#94a3b8; padding:6px 0;">まだ捨て札はありません</div>`;
      return `<div style="display:flex; flex-direction:column; gap:5px; margin-top:5px;">${
        grouped.map(({ card, count }) => `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; padding:5px 8px; border-radius:8px; background:#1e243b; border:1px solid #334155; font-size:11px;">
            <span style="font-weight:800; color:#f8fafc; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              ${card.icon || "🃏"} ${esc(card.name)}
            </span>
            <span style="flex-shrink:0; color:#cbd5e1; font-size:10px;">
              ${typeLabel(card.type)} / AP${Number(card.cost || 0)} <strong style="color:#fde047;">×${count}</strong>
            </span>
          </div>
        `).join("")
      }</div>`;
    };

    const host = ensureInspectorShadowHost();
    const sr = host.shadowRoot;
    sr.innerHTML = `
      <style>
        .ov { position:fixed; inset:0; background:rgba(2,6,23,0.75); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box; }
        .box { width:100%; max-width:430px; max-height:86dvh; overflow-y:auto; background:#0f172a; color:#f8fafc; border:2px solid #facc15; border-radius:14px; padding:13px; box-sizing:border-box; text-align:left; font-family:inherit; }
        .top { display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; }
        .sec { background:#141a2e; border:1.5px solid #334155; border-radius:10px; padding:9px 10px; margin-bottom:9px; }
        .btn { background:#1e293b; color:#f8fafc; border:1.5px solid #facc15; border-radius:8px; padding:5px 10px; font-size:11px; font-weight:900; cursor:pointer; }
        .pill { display:inline-block; padding:2px 7px; border-radius:999px; font-size:10px; font-weight:900; background:#1e293b; border:1px solid #475569; margin:0 4px 4px 0; }
      </style>
      <div class="ov" id="pvp-core-ov">
        <div class="box" id="pvp-core-box">
          <div class="top">
            <strong style="font-size:14.5px; color:#fde047;">👁️ 戦況・捨て札インスペクタ</strong>
            <button class="btn" id="pvp-core-close">閉じる ✕</button>
          </div>

          <div class="sec" style="border-color:#f43f5e;">
            <div style="font-size:12px; font-weight:900; color:#fda4af; margin-bottom:5px;">
              ◀ 相手：${esc(foe.name)}
            </div>
            <div style="margin-bottom:5px;">
              <span class="pill">山札 ${(foe.deck || []).length}枚</span>
              <span class="pill">手札 ${(foe.hand || []).length}枚</span>
              <span class="pill">現在AP ${Number(foe.ap || 0)}</span>
              <span class="pill">EX ${Number(foe.ex || 0)}%</span>
              <span class="pill">補正 ${Number(foe.scalePct || 100)}%</span>
            </div>
            <div style="font-size:10.5px; color:#e2e8f0; margin-bottom:6px; line-height:1.45;">
              <div>・共鳴：<strong>${foeRes.icon} ${foeRes.name}</strong>（${foeRes.desc}）</div>
              <div>・リーダー：<strong>${foeLp.icon} ${foeLp.name}</strong>（${foeLp.desc}）</div>
            </div>
            <div style="font-size:11px; font-weight:900; color:#fde047;">🗑️ 相手の捨て札（計${(foe.discard || []).length}枚）</div>
            ${renderDiscardChips(foe.discard)}
          </div>

          <div class="sec" style="border-color:#10b981;">
            <div style="font-size:12px; font-weight:900; color:#6ee7b7; margin-bottom:5px;">
              ▶ あなた：${esc(me.name)}
            </div>
            <div style="margin-bottom:5px;">
              <span class="pill">山札 ${(me.deck || []).length}枚</span>
              <span class="pill">手札 ${(me.hand || []).length}枚</span>
              <span class="pill">補正 ${Number(me.scalePct || 100)}%</span>
            </div>
            <div style="font-size:10.5px; color:#e2e8f0; margin-bottom:6px; line-height:1.45;">
              <div>・共鳴：<strong>${myRes.icon} ${myRes.name}</strong>（${myRes.desc}）</div>
              <div>・リーダー：<strong>${myLp.icon} ${myLp.name}</strong>（${myLp.desc}）</div>
            </div>
            <div style="font-size:11px; font-weight:900; color:#fde047;">🗑️ 自分の捨て札（計${(me.discard || []).length}枚）</div>
            ${renderDiscardChips(me.discard)}
          </div>

          <div class="sec" style="border-color:#64748b; font-size:10.5px; color:#cbd5e1; line-height:1.55;">
            <strong style="color:#fde047; display:block; margin-bottom:3px;">📖 競技ルール早見表</strong>
            ・<strong>先制権</strong>：合計消費APが軽い側が先手（同APは防御＞崩し＞攻撃）<br>
            ・<strong>キルストップ</strong>：先にHP0にすれば相手の残行動を中断して即勝利<br>
            ・<strong>ジャストガード</strong>：防御展開中に崩しを受けず攻撃されると軽減＆反撃（EX+15%・次T AP+1）<br>
            ・<strong>AP繰り越し</strong>：余ったAPは最大+1だけ次ターンへ持ち越し<br>
            ・<strong>瘴霧暴走</strong>：6ターン目から毎ターン与ダメ+20%＆回復-25%
          </div>
        </div>
      </div>
    `;

    sr.getElementById("pvp-core-ov")?.addEventListener("click", (e) => {
      if (e.target.id === "pvp-core-ov") host.style.display = "none";
    });
    sr.getElementById("pvp-core-box")?.addEventListener("click", e => e.stopPropagation());
    sr.getElementById("pvp-core-close")?.addEventListener("click", () => { host.style.display = "none"; });

    host.style.display = "block";
    playSfx?.("tap");
  }

  window.MF_PVP_CORE = {
    getCharGrowthInfo,
    getLeaderPassive,
    calcPartyStatProfile,
    convertCardToPvpFormat,
    compileDeck,
    calcCompetitiveScale,
    applyStatsToFighter,
    createFighterState,
    executeMulligan,
    resolveTurn,
    openFieldInspector
  };
    // =========================================================
  // 7. 📖 アリーナ内「ルール・勝つコツ」解説モーダル（Shadow DOM・3タブ）
  // =========================================================
  function ensureGuideShadowHost() {
    let host = document.getElementById("pvp-guide-shadow-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "pvp-guide-shadow-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99997; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function openPvpGuideModal(initialTab = "basic") {
    const host = ensureGuideShadowHost();
    const sr = host.shadowRoot;
    let activeTab = initialTab;

    const render = () => {
      const contentMap = {
        basic: `
          <div class="sec" style="border-color:#38bdf8;">
            <h4>🃏 全員24枚固定の同時選択バトル</h4>
            <p>・<strong>隊員4名の固有カード12枚</strong>（各3枚）＋ <strong>戦術カード12枚</strong>＝計24枚で戦います。</p>
            <p>・毎ターン最大3枚までカードを伏せて「決定」し、両者の行動が順番に解決されます。</p>
            <p>・<strong>3枚出し切り（3連チェイン）</strong>すると、3枚目の効果が <strong>+25%</strong> ＆ EXゲージ <strong>+15%</strong> 加速！</p>
          </div>
          <div class="sec" style="border-color:#facc15;">
            <h4>⚙️ 解決の順番とAPルール</h4>
            <p>1. <strong>🛡️ 防御・💚 支援</strong>（先に防壁・回復・バフを展開）</p>
            <p>2. <strong>💥 崩し</strong>（防壁へ2.4倍ダメージ・割ると相手の攻撃-35%）</p>
            <p>3. <strong>⚔️ 攻撃</strong>（元素反応や防御貫通を含めてHPへ攻撃）</p>
            <p>4. <strong>🌟 EX必殺</strong>（EX100%で手札に降臨・AP0＆防壁50%貫通）</p>
            <p style="margin-top:6px;">・<strong>AP繰り越し</strong>：使い残したAPは最大<strong>+1</strong>だけ次ターンへ持ち越せます（上限6）。</p>
            <p>・<strong>開幕マリガン</strong>：1ターン目だけ1回限り、不要な手札を引き直せます。</p>
            <p>・<strong>瘴霧暴走</strong>：6ターン目から毎ターン双方の与ダメ<strong>+20%</strong>・回復<strong>-25%</strong>が累積し、長期戦に決着がつきます。</p>
          </div>
        `,
        tips: `
          <div class="sec" style="border-color:#10b981;">
            <h4>🔺 勝敗を分ける「完全三すくみ」</h4>
            <p>・<strong>⚔️ 攻撃 ＞ 💥 崩し</strong>：崩しは素の倍率が控えめなので、防壁がない場面は攻撃の殴り合いが有利。</p>
            <p>・<strong>💥 崩し ＞ 🛡️ 防御</strong>：防壁に2.4倍特効！割り切ると相手の同ターン攻撃力を<strong>-35%</strong>下げて大優勢に。</p>
            <p>・<strong>🛡️ 防御 ＞ ⚔️ 攻撃（ジャストガード）</strong>：防御を構えたターンに相手が崩しを出さず攻撃してくると、<strong>被ダメ-25%＋カウンター反撃＋EX+15%＋次ターンAP+1</strong>が炸裂！</p>
          </div>
          <div class="sec" style="border-color:#f59e0b;">
            <h4>⚡ 先制権 ＆ キルストップを狙え！</h4>
            <p>・同じフェーズでは<strong>合計消費APが軽い側が先手</strong>を取ります（同APは防御＞崩し＞攻撃の順）。</p>
            <p>・先に相手のHPを0にすると<strong>💀 キルストップ</strong>が発動し、相手の残り攻撃をすべてキャンセルして即勝利できます。</p>
            <p>・終盤のお互い瀕死の場面では、重い大技より<strong>AP1〜2の軽量札で先手を取って倒し切る</strong>判断が強力です。</p>
          </div>
          <div class="sec" style="border-color:#ec4899;">
            <h4>👁️ 相手の捨て札・元素反応を読もう</h4>
            <p>・バトル右上の<strong>「👁️ 戦況」</strong>から相手の捨て札・残り山札・現在AP・リーダーパッシブをいつでも確認できます。「崩し札を何枚使い切ったか」を数えると防御が通しやすくなります。</p>
            <p>・<strong>元素反応</strong>：🔥❄️融解(1.75倍)／🔥💧蒸発(1.6倍)／💧❄️凍結(次T AP-1)／⚡🔥過負荷(防壁粉砕)を2〜3枚目で狙いましょう。</p>
            <p>・<strong>共鳴相性</strong>：🔥紅蓮 ＞ ❄️極氷 ＞ 🌪️烈風 ＞ 🪨磐石 ＞ ⚡迅雷 ＞ 💧蒼海 ＞ 🔥紅蓮（有利で与ダメ+12%・被ダメ-8%）。</p>
          </div>
        `,
        growth: `
          <div class="sec" style="border-color:#a855f7;">
            <h4>👤 隊員育成の反映（標準ルール）</h4>
            <p>・編成4名の<strong>Lv・凸・絆・実ステ配分</strong>（攻撃型／耐久型）が小隊ステと固有カード3枚に反映されます。</p>
            <p>・<strong>3凸以上</strong>：その隊員の固有カード使用時、EX獲得<strong>+5%</strong>。</p>
            <p>・<strong>完凸（5凸）</strong>：崩し特効<strong>+0.4倍</strong> ＆ 攻撃に<strong>防御10%貫通</strong>。</p>
            <p>・<strong>絆Lv5以上</strong>：防御・支援カードで<strong>追加HP+250回復＆凍結浄化</strong>。</p>
            <p style="margin-top:5px; color:#94a3b8;">※ルーム戦の「🎯 完全フラット」を選ぶと全育成がLv1均一になります。</p>
          </div>
          <div class="sec" style="border-color:#facc15;">
            <h4>🃏 戦術カードLv.5 マスター効果</h4>
            <p>・カードLvが上がるほど威力・防壁・回復が成長し、<strong>Lv.5</strong>で種別ボーナスが解放されます。</p>
            <p>・<strong>⚔️ 攻撃Lv.5</strong>：防御<strong>15%貫通</strong></p>
            <p>・<strong>💥 崩しLv.5</strong>：防壁破壊時に<strong>EX+10%</strong></p>
            <p>・<strong>🛡️ 防御Lv.5</strong>：ジャストガード反撃<strong>+25%</strong></p>
            <p>・<strong>💚 支援Lv.5</strong>：追加で<strong>HP+450回復</strong></p>
          </div>
          <div class="sec" style="border-color:#14b8a6;">
            <h4>👑 リーダー（1枠目）の選び方</h4>
            <p>・対戦小隊の<strong>一番左（1枠目）</strong>に編成した隊員のリーダーパッシブが発動します。</p>
            <p>・限定キャラは固有パッシブ（開幕防壁・開幕AP+1・毎ターン回復など）、通常キャラは武器・役割に応じた4系統パッシブが発動するため、デッキ方針に合わせて先頭を決めましょう。</p>
          </div>
        `
      };

      sr.innerHTML = `
        <style>
          .ov { position:fixed; inset:0; background:rgba(2,6,23,0.78); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box; }
          .box { width:100%; max-width:440px; max-height:88dvh; display:flex; flex-direction:column; background:#0f172a; color:#f8fafc; border:2px solid #facc15; border-radius:14px; padding:13px; box-sizing:border-box; text-align:left; font-family:inherit; box-shadow:0 14px 36px rgba(0,0,0,0.65); }
          .top { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-shrink:0; }
          .tabs { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-bottom:10px; flex-shrink:0; }
          .tab { background:#1e293b; color:#cbd5e1; border:1.5px solid #334155; border-radius:9px; padding:7px 4px; font-size:11px; font-weight:900; cursor:pointer; }
          .tab.on { background:linear-gradient(135deg,#f59e0b,#eab308); color:#111827; border-color:#fde047; }
          .body { overflow-y:auto; flex:1; padding-right:2px; }
          .sec { background:#141a2e; border:1.5px solid #334155; border-radius:10px; padding:10px 11px; margin-bottom:9px; }
          .sec h4 { margin:0 0 6px; font-size:12.5px; color:#fde047; }
          .sec p { margin:0 0 5px; font-size:11px; line-height:1.55; color:#e2e8f0; }
          .sec p:last-child { margin-bottom:0; }
          .btn { background:#1e293b; color:#f8fafc; border:1.5px solid #facc15; border-radius:8px; padding:5px 10px; font-size:11px; font-weight:900; cursor:pointer; }
        </style>
        <div class="ov" id="pvp-guide-ov">
          <div class="box" id="pvp-guide-box">
            <div class="top">
              <strong style="font-size:14.5px; color:#fde047;">📖 オンライン対戦 攻略＆ルール</strong>
              <button class="btn" id="pvp-guide-close">閉じる ✕</button>
            </div>
            <div class="tabs">
              <button class="tab ${activeTab === "basic" ? "on" : ""}" data-tab="basic">🔰 基本ルール</button>
              <button class="tab ${activeTab === "tips" ? "on" : ""}" data-tab="tips">🧠 勝つコツ</button>
              <button class="tab ${activeTab === "growth" ? "on" : ""}" data-tab="growth">💪 育成・編成</button>
            </div>
            <div class="body">${contentMap[activeTab] || contentMap.basic}</div>
          </div>
        </div>
      `;

      sr.getElementById("pvp-guide-ov")?.addEventListener("click", (e) => {
        if (e.target.id === "pvp-guide-ov") host.style.display = "none";
      });
      sr.getElementById("pvp-guide-box")?.addEventListener("click", e => e.stopPropagation());
      sr.getElementById("pvp-guide-close")?.addEventListener("click", () => { host.style.display = "none"; });
      sr.querySelectorAll(".tab").forEach(btn => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-tab") || "basic";
          playSfx?.("tap");
          render();
        });
      });
    };

    render();
    host.style.display = "block";
    playSfx?.("switch");
  }

  window.pvpOpenGuideModal = openPvpGuideModal;
  if (window.MF_PVP_CORE) window.MF_PVP_CORE.openGuideModal = openPvpGuideModal;

  // アリーナロビー画面のヘッダーに「📖 ルール・コツ」ボタンを自動配置（チカチカなし）
  let guideBtnBusy = false;
  function injectArenaGuideButton() {
    if (guideBtnBusy) return;
    guideBtnBusy = true;
    try {
      const container = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
      if (!container || container.querySelector(".pvp-arena-shell")) return;
      if (container.querySelector("#pvp-arena-guide-btn")) return;

      const topRow = container.querySelector(".top-row");
      const homeBtn = topRow && Array.from(topRow.querySelectorAll("button")).find(b => (b.textContent || "").includes("拠点"));
      if (!topRow || !homeBtn) return;

      const btn = document.createElement("button");
      btn.id = "pvp-arena-guide-btn";
      btn.className = "btn-xs";
      btn.style.cssText = "margin-left:auto; border-color:#f59e0b; font-weight:900;";
      btn.textContent = "📖 ルール・コツ";
      btn.onclick = (e) => {
        e?.stopPropagation?.();
        openPvpGuideModal("basic");
      };
      topRow.insertBefore(btn, homeBtn);
    } finally {
      guideBtnBusy = false;
    }
  }

  function installGuideBtnObserver() {
    injectArenaGuideButton();
    if (!document._pvpGuideBtnObs && typeof MutationObserver !== "undefined" && document.body) {
      const obs = new MutationObserver(() => {
        if (!guideBtnBusy) injectArenaGuideButton();
      });
      obs.observe(document.body, { childList: true, subtree: true });
      document._pvpGuideBtnObs = obs;
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installGuideBtnObserver);
  else installGuideBtnObserver();

})();
