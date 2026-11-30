// =========================================================
// 🛠️ ミアズマ・フロンティア バグ修正パッチ集（hotfixes.js）
//   ※必ず index.html の一番最後（</body> の直前）で読み込むこと
//   ※今後の修正は末尾へ [FIX #002], [FIX #003]... と追記する
// =========================================================

// ---------------------------------------------------------
// [FIX #001] 小隊プリセット ⇄ 隊員編成画面 完全同期パッチ
// ---------------------------------------------------------
(function fix001_PartyPresetFullSync() {
  let _hfCurrentView = "";
  let _hfSyncing = false;
  let _hfLastPartySig = "";

  // 現在表示されている画面名（view-〇〇 の 〇〇 部分）を確実に取得
  function detectVisibleViewName() {
    const activeEl = document.querySelector(".view.active, section.active[id^='view-'], div.active[id^='view-']");
    if (activeEl && activeEl.id) return activeEl.id.replace(/^view-/, "");

    const views = Array.from(document.querySelectorAll("[id^='view-']"));
    const visible = views.find(el => {
      if (el.offsetParent !== null) return true;
      const st = window.getComputedStyle(el);
      return st.display !== "none" && st.visibility !== "hidden";
    });
    if (visible && visible.id) return visible.id.replace(/^view-/, "");
    return _hfCurrentView || "";
  }

  // プリセット保存先（partyPresets / cfPresets / squadPresets）のズレを統一
  function syncPresetStorages() {
    if (typeof state === "undefined" || !state) return;
    if (!Array.isArray(state.partyPresets)) return;

    const mirror = state.partyPresets.map(p => ({
      name: p?.name || "小隊",
      party: Array.isArray(p?.party) ? [...p.party] : [],
      members: Array.isArray(p?.party) ? [...p.party] : [],
      deckIdx: typeof p?.deckIdx === "number" ? p.deckIdx : -1
    }));

    if (Array.isArray(state.cfPresets)) state.cfPresets = mirror.map(x => ({ ...x, party: [...x.party], members: [...x.members] }));
    if (Array.isArray(state.squadPresets)) state.squadPresets = mirror.map(x => ({ ...x, party: [...x.party], members: [...x.members] }));
  }

  // 現在開いている隊員編成画面を、関数名に依存せず強制的に完全再描画
  function forceSyncSquadScreen() {
    if (_hfSyncing || typeof state === "undefined" || !state) return;
    _hfSyncing = true;
    const prevScroll = window.scrollY;

    try {
      syncPresetStorages();
      _hfLastPartySig = JSON.stringify(state.party || []);

      if (typeof window.renderTopBar === "function") {
        try { window.renderTopBar(); } catch (_) {}
      }

      const curView = detectVisibleViewName();
      const isSquadLikeView = /squad|party|char|team|roster|unit|member|form/i.test(curView) ||
        !!document.querySelector(`#view-${curView} #pp-quick-preset-bar, #view-${curView} [onclick*="Preset"], #view-${curView} [onclick*="Party"]`);

      // 1. 現在開いている画面の switchView をそのまま再実行（最も確実な公式再描画ルート）
      if (curView && isSquadLikeView && typeof window.switchView === "function") {
        try { window.switchView(curView); } catch (_) {}
      }

      // 2. window上の編成系レンダラーを自動検出してすべて実行（switchViewが同画面スキップする場合の保険）
      const excludeRe = /(Modal|Detail|Card|Deck|Battle|Enemy|Gacha|Shop|Event|Quest|Home|Top|Bar|Notice|Wiki|Camp|Craft|Arena|Mission|Story|Novel|Tower|Raid|Bond|Title)/i;
      const includeRe = /^render.*(Squad|Party|Char|Chars|Character|Team|Roster|Unit|Member|Formation)/i;

      Object.keys(window).forEach(key => {
        if (!includeRe.test(key) || excludeRe.test(key)) return;
        const fn = window[key];
        if (typeof fn === "function" && fn.length === 0) {
          try { fn(); } catch (_) {}
        }
      });

      // 3. 補助UI・プリセットバーの再同期
      ["renderPartyEditor", "enhanceSquadRosterList", "renderBattlePrep", "cfRenderHomeWidgets", "ppRenderQuickBar"].forEach(fnName => {
        if (typeof window[fnName] === "function") {
          try { window[fnName](); } catch (_) {}
        }
      });

      // 4. クイック切替バーが別画面に置かれていたら現在の編成画面の先頭へ移動
      if (curView && isSquadLikeView) {
        const viewEl = document.getElementById(`view-${curView}`);
        const bar = document.getElementById("pp-quick-preset-bar");
        if (viewEl && bar && bar.parentNode !== viewEl) {
          viewEl.prepend(bar);
        }
      }
    } finally {
      _hfSyncing = false;
      try { window.scrollTo(0, prevScroll); } catch (_) {}
    }
  }

  function installFix001Hooks() {
    // 1. switchView を監視して現在の画面名を常に把握
    if (typeof window.switchView === "function" && !window.switchView._hf001Hooked) {
      const origSwitch = window.switchView;
      const wrappedSwitch = function(viewName) {
        if (viewName) _hfCurrentView = String(viewName);
        const r = origSwitch.apply(this, arguments);
        if (!_hfSyncing && /squad|party|char|team|roster|unit|member|form/i.test(_hfCurrentView)) {
          setTimeout(() => {
            if (typeof window.ppRenderQuickBar === "function") {
              try { window.ppRenderQuickBar(_hfCurrentView); } catch (_) {}
            }
            const viewEl = document.getElementById(`view-${_hfCurrentView}`);
            const bar = document.getElementById("pp-quick-preset-bar");
            if (viewEl && bar && bar.parentNode !== viewEl) viewEl.prepend(bar);
          }, 40);
        }
        return r;
      };
      wrappedSwitch._hf001Hooked = true;
      window.switchView = wrappedSwitch;
      try { switchView = wrappedSwitch; } catch (_) {}
    }

    // 2. すべてのプリセット読込・保存関数に強制画面同期を連結
    [
      "ppLoadPreset",
      "ppSaveCurrentToPreset",
      "cfLoadPreset",
      "cfSavePreset",
      "cfApplyPreset",
      "loadPartyPreset",
      "savePartyPreset",
      "applyPartyPreset"
    ].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf001Hooked) {
        const orig = window[fnName];
        const wrapped = function() {
          const r = orig.apply(this, arguments);
          setTimeout(forceSyncSquadScreen, 20);
          return r;
        };
        wrapped._hf001Hooked = true;
        window[fnName] = wrapped;
      }
    });

    // 3. 手動でメンバーを入れ替えた際も、プリセットバーの選択状態を即座に同期
    if (typeof window.saveGame === "function" && !window.saveGame._hf001Hooked) {
      const origSave = window.saveGame;
      const wrappedSave = function() {
        const r = origSave.apply(this, arguments);
        if (!_hfSyncing && typeof state !== "undefined" && state) {
          const sig = JSON.stringify(state.party || []);
          if (sig !== _hfLastPartySig) {
            _hfLastPartySig = sig;
            setTimeout(() => {
              if (typeof window.ppRenderQuickBar === "function") {
                try { window.ppRenderQuickBar(detectVisibleViewName()); } catch (_) {}
              }
            }, 30);
          }
        }
        return r;
      };
      wrappedSave._hf001Hooked = true;
      window.saveGame = wrappedSave;
      try { saveGame = wrappedSave; } catch (_) {}
    }
  }

  window.MF_HOTFIXES = window.MF_HOTFIXES || {};
  window.MF_HOTFIXES.forceSyncSquadScreen = forceSyncSquadScreen;

  const boot = () => {
    installFix001Hooks();
    setTimeout(installFix001Hooks, 300);
    setTimeout(installFix001Hooks, 800);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// 👇 今後のバグ修正はここより下に [FIX #002] として追加
// ---------------------------------------------------------
// ---------------------------------------------------------
// [FIX #002] カード未所持/バトル項目欠落・部位破壊任務・絆人数集計の一括修正
// ---------------------------------------------------------
(function fix002_CoreLogicIntegrity() {
  // 1. 戦術カード：未所持なら0を返し、バトル用の cardLv / charId / ownerName を補完
  function patchCardFunctions() {
    if (!window.MF_CARDS) return;

    if (typeof window.MF_CARDS.getCardLevel === "function" && !window.MF_CARDS.getCardLevel._hf002Hooked) {
      const prevGetLv = window.MF_CARDS.getCardLevel;
      const wrappedGetLv = function(cardId) {
        if (!cardId || typeof state === "undefined" || !state) return 0;
        const owned =
          Number(state.ownedCards?.[cardId] || 0) > 0 ||
          Number(state.cardCopies?.[cardId] || 0) > 0 ||
          Number(state.cardLevels?.[cardId] || 0) > 0 ||
          Number(state.uncapped?.cardLevels?.[cardId] || 0) > 0;
        if (!owned) return 0;
        return Math.max(1, Number(prevGetLv.apply(this, arguments) || 1));
      };
      wrappedGetLv._orig = prevGetLv._orig || prevGetLv;
      wrappedGetLv._hf002Hooked = true;
      window.MF_CARDS.getCardLevel = wrappedGetLv;
    }

    if (typeof window.MF_CARDS.getLeveledTacticCard === "function" && !window.MF_CARDS.getLeveledTacticCard._hf002Hooked) {
      const prevLeveled = window.MF_CARDS.getLeveledTacticCard;
      const wrappedLeveled = function(cardId, overrideLv) {
        const res = prevLeveled.apply(this, arguments);
        if (!res) return res;
        const lv = Math.max(1, Number(res.level || res.cardLv || overrideLv || 1));
        if (!res.cardLv) res.cardLv = lv;
        if (!res.level) res.level = lv;
        if (!res.charId) res.charId = (typeof state !== "undefined" && state?.party?.[0]) || "protagonist";
        if (!res.ownerName) res.ownerName = `戦術札 Lv.${lv}`;
        return res;
      };
      wrappedLeveled._hf002Hooked = true;
      window.MF_CARDS.getLeveledTacticCard = wrappedLeveled;
    }
  }

  // 2. 部位破壊ミッション（part と part_break）のズレを二重加算なしで自動同期
  function patchPartBreakMissionSync() {
    if (typeof window.addMissionProgress !== "function" || window.addMissionProgress._hf002Hooked) return;
    const origAdd = window.addMissionProgress;
    const wrappedAdd = function(type, amount = 1) {
      const r = origAdd.apply(this, arguments);
      if ((type === "part" || type === "part_break") && typeof state !== "undefined" && state?.missions) {
        const dp = state.missions.dailyProg || {};
        const wp = state.missions.weeklyProg || {};
        const dMax = Math.max(Number(dp.part || 0), Number(dp.part_break || 0));
        const wMax = Math.max(Number(wp.part || 0), Number(wp.part_break || 0));
        dp.part = dMax;
        dp.part_break = dMax;
        wp.part = wMax;
        wp.part_break = wMax;
        if (typeof updateMissionBadges === "function") updateMissionBadges();
      }
      return r;
    };
    wrappedAdd._hf002Hooked = true;
    window.addMissionProgress = wrappedAdd;
    try { addMissionProgress = wrappedAdd; } catch (_) {}
  }

  // 3. ロードマップ＆地上奪還率の「絆Lv.5以上人数」を boGetLevel 基準で正確に集計
  function patchGoalBondCount() {
    if (typeof window.gsGetMiscStats !== "function" || window.gsGetMiscStats._hf002Hooked) return;
    const origStats = window.gsGetMiscStats;
    const wrappedStats = function() {
      const res = origStats.apply(this, arguments);
      if (!res || typeof state === "undefined" || !state) return res;
      const charIds = new Set([
        ...(state.ownedChars || []),
        ...Object.keys(state.bonds || {}),
        ...Object.keys(state.bondPoints || {}),
        ...Object.keys(state.charBonds || {})
      ]);
      let realMaxCount = 0;
      charIds.forEach(id => {
        if (!id || id === "protagonist") return;
        let lv = 1;
        if (typeof window.boGetLevel === "function") {
          lv = Number(window.boGetLevel(id) || 1);
        } else if (typeof window.getBondLevel === "function") {
          lv = Number(window.getBondLevel(id) || 1);
        } else {
          const pts = Math.max(
            Number(state.bonds?.[id] || 0),
            Number(state.bondPoints?.[id] || 0),
            Number(state.charBonds?.[id] || 0)
          );
          if (pts >= 100) lv = 5;
        }
        if (lv >= 5) realMaxCount += 1;
      });
      res.bondMaxCount = Math.max(Number(res.bondMaxCount || 0), realMaxCount);
      return res;
    };
    wrappedStats._hf002Hooked = true;
    window.gsGetMiscStats = wrappedStats;
    try { gsGetMiscStats = wrappedStats; } catch (_) {}
  }

  function applyAllFix002() {
    patchCardFunctions();
    patchPartBreakMissionSync();
    patchGoalBondCount();
  }

  applyAllFix002();
  window.addEventListener("DOMContentLoaded", () => setTimeout(applyAllFix002, 220));
  window.addEventListener("load", () => setTimeout(applyAllFix002, 450));
})();
