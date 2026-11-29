// =========================================================
// 🌌 青天井・限界超越システム（凸リセット完全修正＆上昇率完全一致版）
//   ・隊員Lv.101〜∞（1Lvごとに全ステ＆戦力 +3.5%・複利）
//   ・レベル連動凸上限（Lv.110で+6、以降10Lvごとに+1／1凸ごとに +15.0%・複利）
//   ・戦術カードLv.6〜∞（全効果青天井成長）
// =========================================================
(function installUncappedGrowthSystem() {
  const DUPE_KEYS = ["charDupes", "charLimitBreaks", "charBreaks", "charCopies"];

  // ---------- 🔒 セーブ・保存キー完全同期＆リセット防止 ----------
  function ucEnsureStore() {
    if (typeof state === "undefined" || !state) return null;
    state.uncapped = state.uncapped || { charLevels: {}, charDupes: {}, cardLevels: {} };
    if (!state.uncapped.charLevels) state.uncapped.charLevels = {};
    if (!state.uncapped.charDupes) state.uncapped.charDupes = {};
    if (!state.uncapped.cardLevels) state.uncapped.cardLevels = {};
    return state.uncapped;
  }

  function ucGetExistingDupeKeys() {
    if (typeof state === "undefined" || !state) return ["charDupes"];
    const found = DUPE_KEYS.filter(k => state[k] && typeof state[k] === "object");
    if (!found.includes("charDupes")) found.unshift("charDupes");
    return found;
  }

  function ucReadRawDupe(charId) {
    if (typeof state === "undefined" || !state || !charId) return 0;
    let best = 0;
    DUPE_KEYS.forEach(k => {
      if (state[k] && typeof state[k] === "object") {
        const v = Number(state[k][charId] || 0);
        if (!Number.isNaN(v) && v > best) best = v;
      }
    });
    if (window.MF_LIMIT_BREAK?.getDupeCount?._orig) {
      try {
        const v = Number(window.MF_LIMIT_BREAK.getDupeCount._orig(charId) || 0);
        if (!Number.isNaN(v) && v > best) best = v;
      } catch (_) {}
    }
    const u = ucEnsureStore();
    const uv = Number(u?.charDupes?.[charId] || 0);
    if (!Number.isNaN(uv) && uv > best) best = uv;
    return best;
  }

  function ucWriteDupeToAllKeys(charId, val) {
    if (typeof state === "undefined" || !state || !charId) return;
    const clean = Math.max(0, Math.floor(Number(val || 0)));
    const u = ucEnsureStore();
    u.charDupes[charId] = clean;

    const keys = ucGetExistingDupeKeys();
    keys.forEach(k => {
      state[k] = state[k] || {};
      state[k][charId] = clean;
    });
    if (typeof window.MF_LIMIT_BREAK?.setDupeCount === "function") {
      try {
        const fn = window.MF_LIMIT_BREAK.setDupeCount._orig || window.MF_LIMIT_BREAK.setDupeCount;
        fn(charId, clean);
      } catch (_) {}
    }
  }

  function ucSyncAllValues() {
    const u = ucEnsureStore();
    if (!u || !state) return;
    state.charLevels = state.charLevels || {};
    state.charDupes = state.charDupes || {};
    state.cardLevels = state.cardLevels || {};

    // 全隊員のLvと凸数を最大値で統一同期（通常凸の増加も超越凸も両方保護）
    const charIdSet = new Set([
      ...(state.ownedChars || []),
      ...Object.keys(state.charLevels || {}),
      ...Object.keys(u.charLevels || {}),
      ...Object.keys(u.charDupes || {})
    ]);
    DUPE_KEYS.forEach(k => {
      if (state[k] && typeof state[k] === "object") {
        Object.keys(state[k]).forEach(id => charIdSet.add(id));
      }
    });

    const activeDupeKeys = ucGetExistingDupeKeys();
    charIdSet.forEach(id => {
      const bestLv = Math.max(1, Number(state.charLevels[id] || 1), Number(u.charLevels[id] || 1));
      state.charLevels[id] = bestLv;
      if (bestLv > 100 || u.charLevels[id]) u.charLevels[id] = bestLv;

      const bestDupe = ucReadRawDupe(id);
      if (bestDupe > 0 || u.charDupes[id] != null) {
        u.charDupes[id] = bestDupe;
        activeDupeKeys.forEach(k => {
          state[k] = state[k] || {};
          state[k][id] = bestDupe;
        });
      }
    });

    // カードLv同期
    const cardIdSet = new Set([
      ...Object.keys(state.cardLevels || {}),
      ...Object.keys(u.cardLevels || {})
    ]);
    cardIdSet.forEach(id => {
      const bestCardLv = Math.max(1, Number(state.cardLevels[id] || 1), Number(u.cardLevels[id] || 1));
      state.cardLevels[id] = bestCardLv;
      if (bestCardLv > 5 || u.cardLevels[id]) u.cardLevels[id] = bestCardLv;
    });
  }

  function ucGetCharLv(charId) {
    const u = ucEnsureStore();
    return Math.max(1, Number(state?.charLevels?.[charId] || 1), Number(u?.charLevels?.[charId] || 1));
  }

  function ucGetCharDupe(charId) {
    return ucReadRawDupe(charId);
  }

  // レベルが上がると凸上限も解放（Lv.100まで+5 ／ Lv.110で+6 ／ 以降10Lvごとに+1）
  function ucGetMaxDupeForChar(charId, overrideLv) {
    const lv = overrideLv != null ? Number(overrideLv) : ucGetCharLv(charId);
    if (lv < 100) return 5;
    return 5 + Math.floor((lv - 100) / 10);
  }

  // 厳密な超越倍率：Lv100超過は1Lvごとに +3.5%（×1.035）、凸+5超過は1凸ごとに +15.0%（×1.15）
  function ucCalcCharMult(lv, dupe) {
    const overLv = Math.max(0, Number(lv || 1) - 100);
    const overDupe = Math.max(0, Number(dupe || 0) - 5);
    if (overLv === 0 && overDupe === 0) return 1.0;
    return Math.pow(1.035, overLv) * Math.pow(1.15, overDupe);
  }

  // ---------- 💰 素材コスト計算 ----------
  function ucGetCharLvCost(curLv) {
    const over = Math.max(0, Number(curLv || 100) - 100);
    const nextLv = curLv + 1;
    const isBreakthrough = nextLv % 10 === 0;
    return {
      books:   Math.round(80 * Math.pow(1.14, over)),
      cores:   Math.round(15 * Math.pow(1.15, over)),
      crests:  Math.round(12 * Math.pow(1.14, over)),
      credits: Math.round(45000 * Math.pow(1.16, over)),
      rainbow: isBreakthrough ? (1 + Math.floor(Math.max(0, nextLv - 110) / 40)) : 0,
      isBreakthrough
    };
  }

  function ucGetCharDupeCost(curDupe) {
    const step = Math.max(0, Number(curDupe || 5) - 5);
    return {
      reqLv:   110 + step * 10,
      rainbow: 1 + Math.floor(step / 2),
      crests:  Math.round(150 * Math.pow(1.35, step)),
      cores:   Math.round(40 * Math.pow(1.30, step)),
      credits: Math.round(120000 * Math.pow(1.35, step))
    };
  }

  function ucGetCardLv(cardId) {
    const u = ucEnsureStore();
    let base = 1;
    if (typeof window.MF_CARDS?.getCardLevel === "function") {
      const fn = window.MF_CARDS.getCardLevel._orig || window.MF_CARDS.getCardLevel;
      try { base = Number(fn(cardId) || 1); } catch (_) {}
    }
    return Math.max(1, base, Number(state?.cardLevels?.[cardId] || 1), Number(u?.cardLevels?.[cardId] || 1));
  }

  function ucGetCardCost(card, curLv) {
    const over = Math.max(0, Number(curLv || 5) - 5);
    const nextLv = curLv + 1;
    const isUr = typeof window.isUrCard === "function" ? window.isUrCard(card) : card?.rarity === "UR";
    const rMult = isUr ? 1.5 : ({ SSR: 1.25, SR: 1.0, R: 0.85, N: 0.7 }[card?.rarity || "R"] || 1.0);
    const isMilestone = nextLv >= 10 && nextLv % 5 === 0;
    return {
      cores:   Math.round(22 * rMult * Math.pow(1.32, over)),
      crests:  Math.round(28 * rMult * Math.pow(1.35, over)),
      credits: Math.round(55000 * rMult * Math.pow(1.35, over)),
      rainbow: isMilestone ? (1 + Math.floor((nextLv - 10) / 10)) : 0,
      isMilestone
    };
  }

  // ---------- ⚔️ キャラ強化アクション ----------
  function ucUpgradeCharLv(charId) {
    ucSyncAllValues();
    const lv = ucGetCharLv(charId);
    if (lv < 100) {
      showToast("まずは通常強化で Lv.100 に到達してください");
      return;
    }
    const c = ucGetCharLvCost(lv);
    if (Number(state.expBooks || 0) < c.books)   { showToast(`📘 作戦記録が不足（必要 ${c.books.toLocaleString()}）`); return; }
    if (Number(state.cores || 0) < c.cores)      { showToast(`💠 元素コアが不足（必要 ${c.cores.toLocaleString()}）`); return; }
    if (Number(state.arcCrests || 0) < c.crests) { showToast(`💠 スター・クレストが不足（必要 ${c.crests.toLocaleString()}）`); return; }
    if (Number(state.credits || 0) < c.credits)  { showToast(`🪙 クレジットが不足（必要 ${c.credits.toLocaleString()}）`); return; }
    if (c.rainbow > 0 && Number(state.rainbowCores || 0) < c.rainbow) {
      showToast(`🌈 虹の共鳴コアが不足（必要 ${c.rainbow}）`);
      return;
    }

    state.expBooks -= c.books;
    state.cores -= c.cores;
    state.arcCrests -= c.crests;
    state.credits -= c.credits;
    if (c.rainbow > 0) state.rainbowCores -= c.rainbow;

    const nextLv = lv + 1;
    const u = ucEnsureStore();
    state.charLevels = state.charLevels || {};
    state.charLevels[charId] = nextLv;
    u.charLevels[charId] = nextLv;

    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx(c.isBreakthrough ? "win" : "gift");
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof renderPartyView === "function") try { renderPartyView(); } catch (_) {}
    if (typeof window.openCharDetail === "function") window.openCharDetail(charId);

    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast(
      c.isBreakthrough
        ? `🌌 ${chName} が Lv.${nextLv} へ限界突破！！（⭐凸上限が +${ucGetMaxDupeForChar(charId, nextLv)} に解放！）`
        : `🌌 ${chName} が Lv.${nextLv} へ超越強化！（全ステ +3.5%）`
    );
  }

  function ucUpgradeCharDupe(charId) {
    ucSyncAllValues();
    const lv = ucGetCharLv(charId);
    const dupe = ucGetCharDupe(charId);
    const maxDupe = ucGetMaxDupeForChar(charId, lv);

    if (dupe < 5) {
      showToast("まずは通常の限界突破で完凸（+5）に到達してください");
      return;
    }
    const c = ucGetCharDupeCost(dupe);
    if (dupe >= maxDupe || lv < c.reqLv) {
      showToast(`🔒 凸+${dupe + 1} の解放には隊員 Lv.${c.reqLv} 以上が必要です`);
      return;
    }
    if (Number(state.rainbowCores || 0) < c.rainbow) { showToast(`🌈 虹の共鳴コアが不足（必要 ${c.rainbow}）`); return; }
    if (Number(state.arcCrests || 0) < c.crests)     { showToast(`💠 スター・クレストが不足（必要 ${c.crests.toLocaleString()}）`); return; }
    if (Number(state.cores || 0) < c.cores)          { showToast(`💠 元素コアが不足（必要 ${c.cores.toLocaleString()}）`); return; }
    if (Number(state.credits || 0) < c.credits)      { showToast(`🪙 クレジットが不足（必要 ${c.credits.toLocaleString()}）`); return; }

    state.rainbowCores -= c.rainbow;
    state.arcCrests -= c.crests;
    state.cores -= c.cores;
    state.credits -= c.credits;

    const nextDupe = dupe + 1;
    ucWriteDupeToAllKeys(charId, nextDupe);

    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("win");
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof renderPartyView === "function") try { renderPartyView(); } catch (_) {}
    if (typeof window.openCharDetail === "function") window.openCharDetail(charId);

    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast(`⭐ ${chName} が 超越限界突破 +${nextDupe} に到達！！（全ステ +15.0%！）`);
  }

  // ---------- 🃏 カード超越強化アクション ----------
  function ucUpgradeCardLv(cardId) {
    ucSyncAllValues();
    const pool = window.MF_CARDS?.TACTIC_CARDS || {};
    const base = pool[cardId];
    if (!base) return;

    const lv = ucGetCardLv(cardId);
    if (lv < 5) {
      showToast("まずは通常強化で Lv.5 に到達してください");
      return;
    }
    const c = ucGetCardCost(base, lv);
    if (Number(state.cores || 0) < c.cores)      { showToast(`💠 元素コアが不足（必要 ${c.cores.toLocaleString()}）`); return; }
    if (Number(state.arcCrests || 0) < c.crests) { showToast(`💠 スター・クレストが不足（必要 ${c.crests.toLocaleString()}）`); return; }
    if (Number(state.credits || 0) < c.credits)  { showToast(`🪙 クレジットが不足（必要 ${c.credits.toLocaleString()}）`); return; }
    if (c.rainbow > 0 && Number(state.rainbowCores || 0) < c.rainbow) {
      showToast(`🌈 虹の共鳴コアが不足（必要 ${c.rainbow}）`);
      return;
    }

    state.cores -= c.cores;
    state.arcCrests -= c.crests;
    state.credits -= c.credits;
    if (c.rainbow > 0) state.rainbowCores -= c.rainbow;

    const nextLv = lv + 1;
    const u = ucEnsureStore();
    state.cardLevels = state.cardLevels || {};
    state.cardLevels[cardId] = nextLv;
    u.cardLevels[cardId] = nextLv;

    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx(c.isMilestone ? "win" : "gift");
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof renderDeckView === "function") try { renderDeckView(); } catch (_) {}
    if (typeof renderCardDexView === "function") try { renderCardDexView(); } catch (_) {}
    if (typeof window.openTacticCardDetail === "function") window.openTacticCardDetail(cardId);

    showToast(`🌌 戦術カード『${base.name}』が Lv.${nextLv} へ超越強化！`);
  }

  // ---------- 🧮 ステータス計算フック（全キー完全整合・二重計上ゼロ） ----------
  let _ucDepth = 0;

  function applyMultToResult(res, mult) {
    if (mult <= 1 || res == null) return res;
    if (typeof res === "number") return Math.round(res * mult);
    if (typeof res === "object") {
      const out = { ...res };
      ["hp", "maxHp", "atk", "def", "power"].forEach(k => {
        if (typeof out[k] === "number") out[k] = Math.round(out[k] * mult);
      });
      return out;
    }
    return res;
  }

  function withClampedAllKeys(charId, fn, simLv, simDupe) {
    const actualLv = simLv != null ? Number(simLv) : ucGetCharLv(charId);
    const actualDupe = simDupe != null ? Number(simDupe) : ucGetCharDupe(charId);
    const mult = ucCalcCharMult(actualLv, actualDupe);

    const clampedLv = Math.min(100, actualLv);
    const clampedDupe = Math.min(5, actualDupe);

    // 計算中だけ全キーを一時的に (<=100, <=5) に揃え、finallyで100%元の値へ復元
    const savedLv = state?.charLevels && Object.prototype.hasOwnProperty.call(state.charLevels, charId)
      ? { had: true, val: state.charLevels[charId] }
      : { had: false, val: undefined };

    const savedDupes = {};
    DUPE_KEYS.forEach(k => {
      if (state?.[k] && typeof state[k] === "object") {
        const had = Object.prototype.hasOwnProperty.call(state[k], charId);
        savedDupes[k] = { had, val: state[k][charId] };
        state[k][charId] = clampedDupe;
      }
    });
    if (state?.charLevels) state.charLevels[charId] = clampedLv;

    try {
      const baseRes = fn(clampedLv, clampedDupe);
      return applyMultToResult(baseRes, mult);
    } finally {
      if (state?.charLevels) {
        if (savedLv.had) state.charLevels[charId] = savedLv.val;
        else delete state.charLevels[charId];
      }
      Object.entries(savedDupes).forEach(([k, info]) => {
        if (info.had) state[k][charId] = info.val;
        else delete state[k][charId];
      });
    }
  }

  // 任意の (Lv, 凸数) での正確な戦力をシミュレーション（UIプレビュー用）
  function ucSimulatePower(charId, lv, dupe) {
    if (typeof window.calcCharPower !== "function") return 0;
    const orig = window.calcCharPower._ucOrig || window.calcCharPower;
    _ucDepth += 1;
    try {
      return Number(withClampedAllKeys(charId, () => orig(charId), lv, dupe) || 0);
    } finally {
      _ucDepth -= 1;
    }
  }

  function installStatHooks() {
    // 1. saveGame() の直前に全キー同期＆クランプ中セーブを完全防止
    if (typeof window.saveGame === "function" && !window.saveGame._ucHooked) {
      const origSave = window.saveGame;
      const wrappedSave = function() {
        if (_ucDepth === 0) ucSyncAllValues();
        return origSave.apply(this, arguments);
      };
      wrappedSave._ucHooked = true;
      window.saveGame = wrappedSave;
      try { saveGame = wrappedSave; } catch (_) {}
    }

    // 2. limit_break.js の getDupeCount / setDupeCount / executeManualLimitBreak を完全同期
    if (window.MF_LIMIT_BREAK) {
      if (typeof window.MF_LIMIT_BREAK.getDupeCount === "function" && !window.MF_LIMIT_BREAK.getDupeCount._ucHooked) {
        const origGetDupe = window.MF_LIMIT_BREAK.getDupeCount;
        const wrapped = function(charId) {
          if (_ucDepth > 0) return Math.min(5, ucReadRawDupe(charId));
          return ucReadRawDupe(charId);
        };
        wrapped._orig = origGetDupe;
        wrapped._ucHooked = true;
        window.MF_LIMIT_BREAK.getDupeCount = wrapped;
      }

      if (typeof window.MF_LIMIT_BREAK.setDupeCount === "function" && !window.MF_LIMIT_BREAK.setDupeCount._ucHooked) {
        const origSetDupe = window.MF_LIMIT_BREAK.setDupeCount;
        const wrappedSet = function(charId, val) {
          const r = origSetDupe.apply(this, arguments);
          const u = ucEnsureStore();
          if (u && charId) {
            const nextVal = Math.max(Number(val || 0), Number(u.charDupes[charId] || 0));
            u.charDupes[charId] = nextVal;
            ucGetExistingDupeKeys().forEach(k => {
              state[k] = state[k] || {};
              state[k][charId] = nextVal;
            });
          }
          return r;
        };
        wrappedSet._orig = origSetDupe;
        wrappedSet._ucHooked = true;
        window.MF_LIMIT_BREAK.setDupeCount = wrappedSet;
      }

      ["executeManualLimitBreak"].forEach(fnName => {
        if (typeof window[fnName] === "function" && !window[fnName]._ucSyncHooked) {
          const origFn = window[fnName];
          window[fnName] = function() {
            const r = origFn.apply(this, arguments);
            ucSyncAllValues();
            return r;
          };
          window[fnName]._ucSyncHooked = true;
        }
      });
    }

    // 3. calcCharPower / getCharStats / calcCharStatsAt を厳密な1回計算に統一
    ["calcCharPower", "getCharStats", "calcCharStatsAt"].forEach(fnName => {
      if (typeof window[fnName] !== "function" || window[fnName]._ucHooked) return;
      const orig = window[fnName];
      const wrapped = function(charId) {
        if (_ucDepth > 0 || !charId || typeof state === "undefined" || !state) {
          return orig.apply(this, arguments);
        }
        _ucDepth += 1;
        try {
          if (fnName === "calcCharStatsAt" && arguments.length >= 2 && typeof arguments[1] === "number") {
            const reqLv = Number(arguments[1]);
            const reqDupe = arguments.length >= 4 && typeof arguments[3] === "number"
              ? Number(arguments[3])
              : ucGetCharDupe(charId);
            const args = Array.from(arguments);
            args[1] = Math.min(100, reqLv);
            if (args.length >= 4 && typeof args[3] === "number") args[3] = Math.min(5, reqDupe);
            return withClampedAllKeys(charId, () => orig.apply(this, args), reqLv, reqDupe);
          }
          return withClampedAllKeys(charId, () => orig.apply(this, arguments));
        } finally {
          _ucDepth -= 1;
        }
      };
      wrapped._ucOrig = orig;
      wrapped._ucHooked = true;
      window[fnName] = wrapped;
      try {
        if (fnName === "calcCharPower") calcCharPower = wrapped;
        if (fnName === "getCharStats") getCharStats = wrapped;
        if (fnName === "calcCharStatsAt") calcCharStatsAt = wrapped;
      } catch (_) {}
    });
  }

  // ---------- 🃏 カード青天井スケーリング ----------
  function computeUncappedCard(baseCard, lvInput) {
    if (!baseCard) return null;
    const lv = Math.max(1, Number(lvInput || 1));
    const sc = { ...baseCard, level: lv };
    if (lv <= 1) return sc;

    const isUr = typeof window.isUrCard === "function" ? window.isUrCard(baseCard) : baseCard?.rarity === "UR";
    const g = isUr
      ? { main: 0.22, heal: 0.16, buff: 0.24, ex: 0.18, stag: 0.16, brk: 0.14 }
      : ({
          SSR: { main: 0.18, heal: 0.14, buff: 0.20, ex: 0.15, stag: 0.14, brk: 0.12 },
          SR:  { main: 0.15, heal: 0.12, buff: 0.17, ex: 0.12, stag: 0.12, brk: 0.10 },
          R:   { main: 0.12, heal: 0.10, buff: 0.14, ex: 0.10, stag: 0.10, brk: 0.08 },
          N:   { main: 0.10, heal: 0.08, buff: 0.12, ex: 0.08, stag: 0.08, brk: 0.06 }
        }[baseCard.rarity || "R"] || { main: 0.12, heal: 0.10, buff: 0.14, ex: 0.10, stag: 0.10, brk: 0.08 });

    const baseStep = Math.min(4, lv - 1);
    const overStep = Math.max(0, lv - 5);
    const overMult = overStep > 0 ? Math.pow(1 + g.main * 0.65, overStep) : 1;

    if (baseCard.power) sc.power = Number((baseCard.power * (1 + baseStep * g.main) * overMult).toFixed(2));
    if (baseCard.healRatio) {
      sc.healRatio = Math.min(1.0, Number((baseCard.healRatio * (1 + (lv - 1) * g.heal)).toFixed(2)));
      if (overStep > 0) {
        sc.shield = Number(((baseCard.shield || 0) + overStep * 0.15).toFixed(2));
        sc.exGain = (baseCard.exGain || 0) + overStep * 5;
      }
    }
    if (baseCard.shield && !baseCard.healRatio) sc.shield = Number((baseCard.shield * (1 + baseStep * g.main) * overMult).toFixed(2));
    if (baseCard.counterMult) sc.counterMult = Number((baseCard.counterMult * (1 + baseStep * g.main) * overMult).toFixed(2));
    if (baseCard.nextAtkMult && baseCard.nextAtkMult > 1) {
      const bonus = (baseCard.nextAtkMult - 1) * (1 + baseStep * g.buff) * (overStep > 0 ? Math.pow(1.08, overStep) : 1);
      sc.nextAtkMult = Number((1 + bonus).toFixed(2));
    }
    if (baseCard.stagger) sc.stagger = Math.round(baseCard.stagger * (1 + baseStep * g.stag + overStep * 0.18));
    if (baseCard.guardBreakMult) sc.guardBreakMult = Number((baseCard.guardBreakMult * (1 + baseStep * g.brk) * (overStep > 0 ? Math.pow(1.07, overStep) : 1)).toFixed(2));
    if (baseCard.exGain) sc.exGain = Math.round(baseCard.exGain * (1 + baseStep * g.ex) + overStep * 6);
    if (baseCard.shredTurns) sc.shredTurns = baseCard.shredTurns + (lv >= 4 ? 1 : 0) + Math.floor(overStep / 5);
    if (!baseCard.power && !baseCard.healRatio && !baseCard.shield && !baseCard.counterMult && !(baseCard.nextAtkMult > 1) && !baseCard.exGain) {
      sc.exGain = (lv - 1) * 8;
    }

    const el = window.MF_DATA?.ELEMENTS?.[sc.element] || { icon: "✨", name: "" };
    const parts = [];
    if (sc.power) {
      const pct = Math.round(sc.power * 100);
      parts.push(sc.guardBreakMult ? `💥${el.name}崩し${sc.guardBreakMult.toFixed(2)}倍(${pct}%)` : `${el.icon}${el.name}${pct}%`);
    }
    if (sc.healRatio) parts.push(`💚${Math.round(sc.healRatio * 100)}%回復`);
    if (sc.shield) parts.push(`🛡️防壁(${Math.round(sc.shield * 100)}%)`);
    if (sc.counterMult) parts.push(`🪞${Math.round(sc.counterMult * 100)}%反撃`);
    if (sc.nextAtkMult > 1) parts.push(`🔥次撃${sc.nextAtkMult.toFixed(2)}倍`);
    if (sc.apGain) parts.push(`⚡AP+${sc.apGain}`);
    if (sc.draw) parts.push(`🃏${sc.draw}ドロー`);
    if (sc.shredTurns) parts.push(`🎯防御DOWN(${sc.shredTurns}T)`);
    if (sc.exGain) parts.push(`🌟EX+${sc.exGain}%`);
    sc.summary = parts.join(" / ") || baseCard.summary || "";
    return sc;
  }

  function installCardHooks() {
    if (!window.MF_CARDS) return;
    if (typeof window.MF_CARDS.getCardLevel === "function" && !window.MF_CARDS.getCardLevel._ucHooked) {
      const orig = window.MF_CARDS.getCardLevel;
      const wrapped = function(cardId) {
        const u = ucEnsureStore();
        return Math.max(
          1,
          Number(orig.apply(this, arguments) || 1),
          Number(state?.cardLevels?.[cardId] || 1),
          Number(u?.cardLevels?.[cardId] || 1)
        );
      };
      wrapped._orig = orig;
      wrapped._ucHooked = true;
      window.MF_CARDS.getCardLevel = wrapped;
    }

    window.MF_CARDS.computeScaledTacticCard = computeUncappedCard;
    window.MF_CARDS.getLeveledTacticCard = function(cardId, overrideLv) {
      const pool = typeof window.MF_CARDS.ensurePool === "function"
        ? window.MF_CARDS.ensurePool()
        : (window.MF_CARDS.TACTIC_CARDS || {});
      const base = typeof cardId === "object" ? cardId : pool[cardId];
      if (!base) return null;
      const lv = overrideLv != null ? overrideLv : ucGetCardLv(base.id);
      return computeUncappedCard(base, lv);
    };
  }

  // ---------- 🖥️ 隊員詳細モーダル：実測上昇率付き『🌌 青天井超越パネル』 ----------
  function injectCharUncappedPanel(charId) {
    const modal = document.querySelector(".modal-overlay.active");
    if (!modal || !charId) return;
    const box = modal.querySelector(".modal-box");
    if (!box) return;
    box.querySelectorAll(".uc-char-panel").forEach(el => el.remove());

    const lv = ucGetCharLv(charId);
    const dupe = ucGetCharDupe(charId);
    const maxDupe = ucGetMaxDupeForChar(charId, lv);
    const mult = ucCalcCharMult(lv, dupe);

    const wrap = document.createElement("div");
    wrap.className = "uc-char-panel";

    if (lv < 100) {
      wrap.innerHTML = `
        <div style="margin-top:8px; padding:7px 9px; border-radius:9px; background:var(--surface-sub); border:1px dashed var(--border); font-size:10px; color:var(--muted); text-align:left;">
          🌌 <strong>限界超越（青天井育成）</strong>：Lv.100到達で解放。Lv.101〜∞へ強化でき、<strong>10Lvごとに凸上限も+1解放</strong>されます。
        </div>
      `;
      box.appendChild(wrap);
      return;
    }

    const curPwr = ucSimulatePower(charId, lv, dupe);
    const nextLvPwr = ucSimulatePower(charId, lv + 1, dupe);
    const lvPctReal = curPwr > 0 ? (((nextLvPwr / curPwr) - 1) * 100).toFixed(1) : "3.5";

    const nextDpPwr = ucSimulatePower(charId, lv, dupe + 1);
    const dpPctReal = curPwr > 0 ? (((nextDpPwr / curPwr) - 1) * 100).toFixed(1) : "15.0";

    const lvCost = ucGetCharLvCost(lv);
    const dpCost = ucGetCharDupeCost(dupe);
    const canLv =
      Number(state.expBooks || 0) >= lvCost.books &&
      Number(state.cores || 0) >= lvCost.cores &&
      Number(state.arcCrests || 0) >= lvCost.crests &&
      Number(state.credits || 0) >= lvCost.credits &&
      Number(state.rainbowCores || 0) >= lvCost.rainbow;

    const dupeReadyByLv = dupe >= 5 && dupe < maxDupe && lv >= dpCost.reqLv;
    const canDupe =
      dupeReadyByLv &&
      Number(state.rainbowCores || 0) >= dpCost.rainbow &&
      Number(state.arcCrests || 0) >= dpCost.crests &&
      Number(state.cores || 0) >= dpCost.cores &&
      Number(state.credits || 0) >= dpCost.credits;

    wrap.innerHTML = `
      <div style="margin-top:10px; padding:10px; border-radius:11px; background:linear-gradient(135deg, rgba(139,70,232,0.18), rgba(0,229,255,0.12)); border:1.5px solid #c77dff; text-align:left;">
        <div class="top-row" style="margin-bottom:5px;">
          <strong style="font-size:12px; color:#e9d5ff;">🌌 限界超越育成（上限なし）</strong>
          <span class="tag" style="background:#9d4edd; color:#fff;">超越倍率 ×${mult.toFixed(2)}</span>
        </div>

        <div style="font-size:10.5px; margin-bottom:7px; font-weight:800;">
          現在：<strong style="color:#ffd13b;">Lv.${lv}</strong> ｜ 限界突破：<strong style="color:#6fffe9;">+${dupe} / 上限 +${maxDupe}</strong>
        </div>

        <div style="background:rgba(0,0,0,0.25); border-radius:8px; padding:7px 8px; margin-bottom:7px;">
          <div class="top-row" style="font-size:11px; margin-bottom:2px;">
            <strong>⬆️ Lv.${lv} ▶ Lv.${lv + 1}${lvCost.isBreakthrough ? "（⭐凸上限+1！）" : ""}</strong>
            <span style="color:#6fffe9; font-weight:900;">実上昇 +${lvPctReal}%</span>
          </div>
          <div style="font-size:10px; color:#e2e8f0; margin-bottom:4px;">
            戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#6fffe9;">${nextLvPwr.toLocaleString()}</strong>
          </div>
          <div style="font-size:10px; color:var(--muted); margin-bottom:5px; line-height:1.45;">
            必要：📘${lvCost.books.toLocaleString()} / 💠コア${lvCost.cores.toLocaleString()} / 💠クレスト${lvCost.crests.toLocaleString()} / 🪙${lvCost.credits.toLocaleString()}${lvCost.rainbow ? ` / 🌈虹コア${lvCost.rainbow}` : ""}
          </div>
          <button class="btn-xs ${canLv ? "btn-accent2" : ""}" style="width:100%; padding:7px;" ${canLv ? "" : "disabled"} onclick="ucUpgradeCharLv('${charId}')">
            ${canLv ? `🌌 Lv.${lv + 1} へ超越強化する` : "素材が不足しています"}
          </button>
        </div>

        <div style="background:rgba(0,0,0,0.25); border-radius:8px; padding:7px 8px;">
          <div class="top-row" style="font-size:11px; margin-bottom:2px;">
            <strong>⭐ 超越限界突破（+${dupe} ▶ +${dupe + 1}）</strong>
            <span style="color:#ffd13b; font-weight:900;">実上昇 +${dpPctReal}%</span>
          </div>
          ${dupe < 5 ? `
            <div style="font-size:10px; color:var(--muted);">※先に通常の限界突破で完凸（+5）に到達すると解放されます。</div>
          ` : `
            <div style="font-size:10px; color:#e2e8f0; margin-bottom:4px;">
              戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#ffd13b;">${nextDpPwr.toLocaleString()}</strong>
            </div>
            <div style="font-size:10px; color:var(--muted); margin-bottom:5px; line-height:1.45;">
              解放条件：Lv.${dpCost.reqLv}以上（現在 Lv.${lv}）<br>
              必要：🌈虹コア${dpCost.rainbow} / 💠クレスト${dpCost.crests.toLocaleString()} / 💠コア${dpCost.cores.toLocaleString()} / 🪙${dpCost.credits.toLocaleString()}
            </div>
            <button class="btn-xs ${canDupe ? "btn-primary" : ""}" style="width:100%; padding:7px;" ${canDupe ? "" : "disabled"} onclick="ucUpgradeCharDupe('${charId}')">
              ${!dupeReadyByLv ? `🔒 Lv.${dpCost.reqLv} 到達で凸+${dupe + 1}解放` : (canDupe ? `⭐ 超越凸 +${dupe + 1} を実行！` : "素材が不足しています")}
            </button>
          `}
        </div>
      </div>
    `;
    box.appendChild(wrap);
  }

  // ---------- 🖥️ カード詳細モーダル：『🌌 カード青天井強化パネル』 ----------
  function injectCardUncappedPanel(cardOrId) {
    const modal = document.querySelector(".modal-overlay.active");
    if (!modal) return;
    const pool = window.MF_CARDS?.TACTIC_CARDS || {};
    const base = typeof cardOrId === "object" ? cardOrId : pool[cardOrId];
    if (!base || !base.id || !pool[base.id]) return;

    const box = modal.querySelector(".modal-box");
    if (!box) return;
    box.querySelectorAll(".uc-card-panel").forEach(el => el.remove());

    const lv = ucGetCardLv(base.id);
    if (lv < 5) return;

    const cur = computeUncappedCard(base, lv);
    const next = computeUncappedCard(base, lv + 1);
    const c = ucGetCardCost(base, lv);
    const canUp =
      Number(state.cores || 0) >= c.cores &&
      Number(state.arcCrests || 0) >= c.crests &&
      Number(state.credits || 0) >= c.credits &&
      Number(state.rainbowCores || 0) >= c.rainbow;

    const rows = [];
    const addRow = (icon, lbl, a, b) => {
      rows.push(`<div style="display:flex; justify-content:space-between; font-size:10.5px; padding:2px 0;"><span>${icon} ${lbl}</span><strong>${a} <span style="color:#ffd13b;">▶ ${b}</span></strong></div>`);
    };
    if (cur.power) addRow("⚔️", "攻撃倍率", `${Math.round(cur.power * 100)}%`, `${Math.round(next.power * 100)}%`);
    if (cur.healRatio) addRow("💚", "HP回復量", `${Math.round(cur.healRatio * 100)}%`, `${Math.round(next.healRatio * 100)}%`);
    if (cur.shield || next.shield) addRow("🛡️", "防壁強度", `${Math.round((cur.shield || 0) * 100)}%`, `${Math.round((next.shield || 0) * 100)}%`);
    if (cur.counterMult) addRow("🪞", "反撃倍率", `${Math.round(cur.counterMult * 100)}%`, `${Math.round(next.counterMult * 100)}%`);
    if (cur.nextAtkMult > 1) addRow("🔥", "次撃バフ", `${cur.nextAtkMult.toFixed(2)}倍`, `${next.nextAtkMult.toFixed(2)}倍`);
    if (cur.guardBreakMult) addRow("💥", "装甲貫通", `${cur.guardBreakMult.toFixed(2)}倍`, `${next.guardBreakMult.toFixed(2)}倍`);
    if (cur.exGain || next.exGain) addRow("🌟", "EX獲得", `+${cur.exGain || 0}%`, `+${next.exGain || 0}%`);
    if (cur.shredTurns) addRow("🎯", "防御DOWN", `${cur.shredTurns}T`, `${next.shredTurns}T`);

    const wrap = document.createElement("div");
    wrap.className = "uc-card-panel";
    wrap.innerHTML = `
      <div style="margin-top:8px; padding:9px 10px; border-radius:10px; background:linear-gradient(135deg, rgba(139,70,232,0.18), rgba(255,209,59,0.14)); border:1.5px solid #ffd13b; text-align:left;">
        <div class="top-row" style="margin-bottom:4px;">
          <strong style="font-size:12px; color:#ffd13b;">🌌 カード限界超越（Lv.${lv} ▶ Lv.${lv + 1}）</strong>
          <span class="tag" style="background:#9d4edd; color:#fff;">上限なし</span>
        </div>
        ${rows.join("")}
        <div style="font-size:10px; color:var(--muted); margin:5px 0;">
          必要素材：💠コア${c.cores.toLocaleString()} / 💠クレスト${c.crests.toLocaleString()} / 🪙${c.credits.toLocaleString()}${c.rainbow ? ` / 🌈虹コア${c.rainbow}` : ""}
        </div>
        <button class="btn-xs ${canUp ? "btn-accent2" : ""}" style="width:100%; padding:7px;" ${canUp ? "" : "disabled"} onclick="ucUpgradeCardLv('${base.id}')">
          ${canUp ? `🌌 Lv.${lv + 1} へ超越強化する` : "素材が不足しています"}
        </button>
      </div>
    `;
    box.appendChild(wrap);
  }

  function installUiHooks() {
    if (typeof window.openCharDetail === "function" && !window.openCharDetail._ucHooked) {
      const orig = window.openCharDetail;
      window.openCharDetail = function(charId) {
        ucSyncAllValues();
        const r = orig.apply(this, arguments);
        setTimeout(() => injectCharUncappedPanel(charId), 20);
        return r;
      };
      window.openCharDetail._ucHooked = true;
      try { openCharDetail = window.openCharDetail; } catch (_) {}
    }

    ["openTacticCardDetail", "openCardDetailModal"].forEach(fn => {
      if (typeof window[fn] === "function" && !window[fn]._ucHooked) {
        const orig = window[fn];
        window[fn] = function(cardOrId) {
          ucSyncAllValues();
          const r = orig.apply(this, arguments);
          setTimeout(() => injectCardUncappedPanel(cardOrId), 25);
          return r;
        };
        window[fn]._ucHooked = true;
      }
    });
  }

  window.ucUpgradeCharLv = ucUpgradeCharLv;
  window.ucUpgradeCharDupe = ucUpgradeCharDupe;
  window.ucUpgradeCardLv = ucUpgradeCardLv;
  window.MF_UNCAPPED = {
    getCharLv: ucGetCharLv,
    getCharDupe: ucGetCharDupe,
    getMaxDupe: ucGetMaxDupeForChar,
    getCardLv: ucGetCardLv,
    calcCharMult: ucCalcCharMult,
    syncAll: ucSyncAllValues
  };

  function boot() {
    ucSyncAllValues();
    installStatHooks();
    installCardHooks();
    installUiHooks();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 160));
  } else {
    setTimeout(boot, 160);
  }
})();
