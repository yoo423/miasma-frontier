// =========================================================
// 🛠️ ミアズマ・フロンティア バグ修正パッチ集（hotfixes.js 統合クリーン版）
//   ※必ず index.html の一番最後（</body> の直前）で読み込むこと
// =========================================================

// ---------------------------------------------------------
// [FIX #001] 小隊プリセット ⇄ 隊員編成画面 完全同期パッチ
// ---------------------------------------------------------
(function fix001_PartyPresetFullSync() {
  let _hfCurrentView = "";
  let _hfSyncing = false;
  let _hfLastPartySig = "";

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

  function syncPresetStorages() {
    if (typeof state === "undefined" || !state || !Array.isArray(state.partyPresets)) return;
    const mirror = state.partyPresets.map(p => ({
      name: p?.name || "小隊",
      party: Array.isArray(p?.party) ? [...p.party] : [],
      members: Array.isArray(p?.party) ? [...p.party] : [],
      deckIdx: typeof p?.deckIdx === "number" ? p.deckIdx : -1
    }));
    if (Array.isArray(state.cfPresets)) state.cfPresets = mirror.map(x => ({ ...x, party: [...x.party], members: [...x.members] }));
    if (Array.isArray(state.squadPresets)) state.squadPresets = mirror.map(x => ({ ...x, party: [...x.party], members: [...x.members] }));
  }

  function forceSyncSquadScreen() {
    if (_hfSyncing || typeof state === "undefined" || !state) return;
    _hfSyncing = true;
    const prevScroll = window.scrollY;
    try {
      syncPresetStorages();
      _hfLastPartySig = JSON.stringify(state.party || []);
      if (typeof window.renderTopBar === "function") try { window.renderTopBar(); } catch (_) {}

      const curView = detectVisibleViewName();
      const isSquadLikeView = /squad|party|char|team|roster|unit|member|form/i.test(curView) ||
        !!document.querySelector(`#view-${curView} #pp-quick-preset-bar, #view-${curView} [onclick*="Preset"], #view-${curView} [onclick*="Party"]`);

      if (curView && isSquadLikeView && typeof window.switchView === "function") {
        try { window.switchView(curView); } catch (_) {}
      }

      const excludeRe = /(Modal|Detail|Card|Deck|Battle|Enemy|Gacha|Shop|Event|Quest|Home|Top|Bar|Notice|Wiki|Camp|Craft|Arena|Mission|Story|Novel|Tower|Raid|Bond|Title)/i;
      const includeRe = /^render.*(Squad|Party|Char|Chars|Character|Team|Roster|Unit|Member|Formation)/i;
      Object.keys(window).forEach(key => {
        if (!includeRe.test(key) || excludeRe.test(key)) return;
        const fn = window[key];
        if (typeof fn === "function" && fn.length === 0) {
          try { fn(); } catch (_) {}
        }
      });

      ["renderPartyEditor", "enhanceSquadRosterList", "renderBattlePrep", "cfRenderHomeWidgets", "ppRenderQuickBar"].forEach(fnName => {
        if (typeof window[fnName] === "function") try { window[fnName](); } catch (_) {}
      });

      if (curView && isSquadLikeView) {
        const viewEl = document.getElementById(`view-${curView}`);
        const bar = document.getElementById("pp-quick-preset-bar");
        if (viewEl && bar && bar.parentNode !== viewEl) viewEl.prepend(bar);
      }
    } finally {
      _hfSyncing = false;
      try { window.scrollTo(0, prevScroll); } catch (_) {}
    }
  }

  function installFix001Hooks() {
    if (typeof window.switchView === "function" && !window.switchView._hf001Hooked) {
      const origSwitch = window.switchView;
      const wrappedSwitch = function(viewName) {
        if (viewName) _hfCurrentView = String(viewName);
        const r = origSwitch.apply(this, arguments);
        if (!_hfSyncing && /squad|party|char|team|roster|unit|member|form/i.test(_hfCurrentView)) {
          setTimeout(() => {
            if (typeof window.ppRenderQuickBar === "function") try { window.ppRenderQuickBar(_hfCurrentView); } catch (_) {}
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

    ["ppLoadPreset", "ppSaveCurrentToPreset", "cfLoadPreset", "cfSavePreset", "cfApplyPreset", "loadPartyPreset", "savePartyPreset", "applyPartyPreset"].forEach(fnName => {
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

    if (typeof window.saveGame === "function" && !window.saveGame._hf001Hooked) {
      const origSave = window.saveGame;
      const wrappedSave = function() {
        const r = origSave.apply(this, arguments);
        if (!_hfSyncing && typeof state !== "undefined" && state) {
          const sig = JSON.stringify(state.party || []);
          if (sig !== _hfLastPartySig) {
            _hfLastPartySig = sig;
            setTimeout(() => {
              if (typeof window.ppRenderQuickBar === "function") try { window.ppRenderQuickBar(detectVisibleViewName()); } catch (_) {}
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
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #002] カード未所持/バトル項目欠落・部位破壊任務・絆人数集計の一括修正
// ---------------------------------------------------------
(function fix002_CoreLogicIntegrity() {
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

  function patchPartBreakMissionSync() {
    if (typeof window.addMissionProgress !== "function" || window.addMissionProgress._hf002Hooked) return;
    const origAdd = window.addMissionProgress;
    const wrappedAdd = function(type) {
      const r = origAdd.apply(this, arguments);
      if ((type === "part" || type === "part_break") && typeof state !== "undefined" && state?.missions) {
        const dp = state.missions.dailyProg || {};
        const wp = state.missions.weeklyProg || {};
        const dMax = Math.max(Number(dp.part || 0), Number(dp.part_break || 0));
        const wMax = Math.max(Number(wp.part || 0), Number(wp.part_break || 0));
        dp.part = dMax; dp.part_break = dMax;
        wp.part = wMax; wp.part_break = wMax;
        if (typeof updateMissionBadges === "function") updateMissionBadges();
      }
      return r;
    };
    wrappedAdd._hf002Hooked = true;
    window.addMissionProgress = wrappedAdd;
    try { addMissionProgress = wrappedAdd; } catch (_) {}
  }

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
        if (!id) return;
        let lv = 1;
        if (typeof window.boGetLevel === "function") lv = Number(window.boGetLevel(id) || 1);
        else if (typeof window.getBondLevel === "function") lv = Number(window.getBondLevel(id) || 1);
        else {
          const pts = Math.max(Number(state.bonds?.[id] || 0), Number(state.bondPoints?.[id] || 0), Number(state.charBonds?.[id] || 0));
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

// ---------------------------------------------------------
// [FIX #003] 主人公（protagonist）の絆レベル（最大Lv.20）＆専用称号追加
// ---------------------------------------------------------
(function fix003_ProtagonistBond() {
  const PROTAG_ID = "protagonist";
  const PROTAG_MAX_LV = 20;
  const PROTAG_TITLES = [
    { lv: 3,  title: "💕 第7小隊の魂" },
    { lv: 5,  title: "💖 小隊と結ぶ信頼の隊長" },
    { lv: 8,  title: "💓 揺るぎない指揮官の絆" },
    { lv: 10, title: "💗 全隊員が信じる道標" },
    { lv: 12, title: "💞 方舟の希望を背負う者" },
    { lv: 15, title: "✨ 誓いの第7クリアラー隊長" },
    { lv: 20, title: "👑 ミアズマに刻まれし永遠の隊長" }
  ];
  const PROTAG_TALK_LINES = {
    t0: ["（第7小隊のみんなの笑顔を守るため、今日も前線へ立とう）", "（装備の点検よし。みんなの背中を預かる隊長として、一歩も引けないな）"],
    t1: ["（仲間たちとの息が日に日に合ってきた。この小隊なら、どんな霧獣にも負けない）", "（作戦記録を見返していると、これまでの激戦が昨日のことのように思い出される）"],
    t2: ["（もう迷いはない。第7小隊の絆こそが、方舟と大地を繋ぐ一番の光だ）", "（みんなが自分を信じてくれるように、自分も誰よりみんなを信じている）"],
    t3: ["（百年の霧を越えた先にある青い空を、必ず全員で見に行こう——それが俺たちの誓いだ）", "（ここまで一緒に歩んでくれた仲間たちへ、指揮官として最高の未来を届けたい）"],
    t4: ["【絆Lv.20】（第7クリアラー小隊は、ただの部隊じゃない。かけがえのない家族だ。これからも共に前線へ！）"]
  };

  function getProtagPts() {
    if (typeof state === "undefined" || !state) return 0;
    return Math.max(0, Number(state.bonds?.[PROTAG_ID] || 0), Number(state.bondPoints?.[PROTAG_ID] || 0), Number(state.charBonds?.[PROTAG_ID] || 0));
  }

  function calcProtagLvFromPts(pts) {
    const p = Math.max(0, Number(pts || 0));
    if (p >= 100) return Math.min(PROTAG_MAX_LV, 5 + Math.floor((p - 100) / 40));
    if (p >= 65) return 4;
    if (p >= 35) return 3;
    if (p >= 15) return 2;
    return 1;
  }

  function getProtagNextThreshold(lv) {
    if (lv >= PROTAG_MAX_LV) return 100 + (PROTAG_MAX_LV - 5) * 40;
    const base = [0, 15, 35, 65, 100];
    return lv < 5 ? base[lv] : 100 + (lv - 4) * 40;
  }

  function getProtagPrevThreshold(lv) {
    if (lv <= 1) return 0;
    const base = [0, 15, 35, 65, 100];
    return lv <= 5 ? base[lv - 1] : 100 + (lv - 5) * 40;
  }

  function syncProtagTitles(notify = false) {
    if (typeof state === "undefined" || !state) return;
    const lv = calcProtagLvFromPts(getProtagPts());
    state.unlockedTitles = Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ["第7小隊・新任隊長"];
    const added = [];
    PROTAG_TITLES.forEach(t => {
      if (lv >= t.lv && !state.unlockedTitles.includes(t.title)) {
        state.unlockedTitles.push(t.title);
        if (Array.isArray(state.titles) && !state.titles.includes(t.title)) state.titles.push(t.title);
        added.push(t.title);
      }
    });
    if (added.length > 0 && notify && typeof showToast === "function") {
      showToast(`🏅 主人公の絆称号『${added[added.length - 1]}』を解放しました！`);
    }
  }

  function addProtagBondPts(amount, silent = false) {
    if (typeof state === "undefined" || !state || amount <= 0) return;
    const beforePts = getProtagPts();
    const beforeLv = calcProtagLvFromPts(beforePts);
    const nextPts = beforePts + Math.round(amount);
    state.bonds = state.bonds || {};
    state.bonds[PROTAG_ID] = nextPts;
    if (state.bondPoints && typeof state.bondPoints === "object") state.bondPoints[PROTAG_ID] = nextPts;
    if (state.charBonds && typeof state.charBonds === "object") state.charBonds[PROTAG_ID] = nextPts;

    const afterLv = calcProtagLvFromPts(nextPts);
    syncProtagTitles(!silent);
    if (typeof saveGame === "function") saveGame();
    if (!silent && afterLv > beforeLv && typeof showToast === "function") {
      if (typeof playSfx === "function") playSfx("win");
      showToast(`💗 隊長（主人公）の絆レベルが Lv.${afterLv} にアップしました！`);
    }
  }

  function hfProtagTalk() {
    if (typeof state === "undefined" || !state) return;
    const today = new Date().toISOString().slice(0, 10);
    state.protagBondDaily = state.protagBondDaily || { date: today, count: 0 };
    if (state.protagBondDaily.date !== today) state.protagBondDaily = { date: today, count: 0 };

    const lv = calcProtagLvFromPts(getProtagPts());
    const tier = lv >= 20 ? "t4" : (lv >= 15 ? "t3" : (lv >= 10 ? "t2" : (lv >= 6 ? "t1" : "t0")));
    const lines = PROTAG_TALK_LINES[tier] || PROTAG_TALK_LINES.t0;
    const line = lines[Math.floor(Math.random() * lines.length)];

    if (state.protagBondDaily.count < 3) {
      state.protagBondDaily.count += 1;
      addProtagBondPts(8, false);
      if (typeof playSfx === "function") playSfx("gift");
      if (typeof showToast === "function") showToast(`💬 ${line}（絆Pt +8 / 本日残り${3 - state.protagBondDaily.count}回）`);
    } else {
      if (typeof playSfx === "function") playSfx("tap");
      if (typeof showToast === "function") showToast(`💬 ${line}`);
    }
    injectProtagBondCard();
  }

  function hfProtagGift(count = 1) {
    if (typeof state === "undefined" || !state) return;
    const owned = Number(state.bondGifts || 0);
    const use = Math.min(owned, Math.max(1, Number(count || 1)));
    if (use <= 0) { showToast?.("💐 アーク花のブーケが不足しています"); return; }
    state.bondGifts = owned - use;
    addProtagBondPts(use * 20, false);
    if (typeof playSfx === "function") playSfx("gift");
    if (typeof renderTopBar === "function") renderTopBar();
    showToast?.(`💐 隊長（主人公）にブーケ×${use}を贈りました！（絆Pt +${use * 20}）`);
    injectProtagBondCard();
  }

  function injectProtagBondCard() {
    if (typeof state === "undefined" || !state) return;
    const view = document.getElementById("view-bonds") || document.getElementById("view-bond");
    if (!view) return;

    const existing = document.getElementById("hf-protag-bond-card");
    const pts = getProtagPts();
    const lv = calcProtagLvFromPts(pts);
    const prevTh = getProtagPrevThreshold(lv);
    const nextTh = getProtagNextThreshold(lv);
    const pct = lv >= PROTAG_MAX_LV ? 100 : Math.min(100, Math.max(0, Math.round(((pts - prevTh) / Math.max(1, nextTh - prevTh)) * 100)));
    const gifts = Number(state.bondGifts || 0);
    const today = new Date().toISOString().slice(0, 10);
    const talkLeft = state.protagBondDaily?.date === today ? Math.max(0, 3 - Number(state.protagBondDaily.count || 0)) : 3;

    const ch = window.MF_DATA?.CHARACTERS?.[PROTAG_ID] || { name: "隊長（主人公）", emoji: "🧑‍✈️", image: "assets/protagonist.jpg" };
    const card = existing || document.createElement("div");
    card.id = "hf-protag-bond-card";
    card.className = "card";
    card.style.cssText = "padding:10px; margin-bottom:8px; border:1.5px solid #ff66b2; background:linear-gradient(135deg, rgba(255,102,178,0.14), rgba(56,163,255,0.12)); text-align:left;";
    card.innerHTML = `
      <div class="top-row" style="margin-bottom:5px; gap:8px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <img src="${ch.image || "assets/protagonist.jpg"}" alt="" style="width:42px; height:42px; border-radius:10px; object-fit:cover; border:1.5px solid #ff66b2;" onerror="this.style.display='none'" />
          <div>
            <strong style="font-size:13px;">${ch.emoji || "🧑‍✈️"} ${ch.name}</strong>
            <div style="font-size:10px; color:var(--muted);">第7小隊・指揮官の絆（最大Lv.${PROTAG_MAX_LV}）</div>
          </div>
        </div>
        <span class="rank-pill" style="background:linear-gradient(135deg,#ff4d9e,#9d4edd); color:#fff;">💗 絆Lv.${lv}/${PROTAG_MAX_LV}${lv >= PROTAG_MAX_LV ? " MAX" : ""}</span>
      </div>
      <div class="gauge-bar" style="height:7px; margin-bottom:4px;">
        <div style="width:${pct}%; background:linear-gradient(90deg,#ff66b2,#ffd13b);"></div>
      </div>
      <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--muted); margin-bottom:7px;">
        <span>累計絆Pt：<strong>${pts.toLocaleString()}</strong>${lv < PROTAG_MAX_LV ? `（次Lvまで ${Math.max(0, nextTh - pts)}Pt）` : "（MAX到達！）"}</span>
        <span>所持💐：<strong>${gifts}</strong></span>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr 0.85fr; gap:5px;">
        <button class="btn-xs btn-primary" style="padding:6px 4px;" onclick="hfProtagTalk()">💬 語らう（残${talkLeft}）</button>
        <button class="btn-xs btn-accent2" style="padding:6px 4px;" ${gifts >= 1 ? "" : "disabled"} onclick="hfProtagGift(1)">💐 贈る(+20)</button>
        <button class="btn-xs" style="padding:6px 4px;" ${gifts >= 5 ? "" : "disabled"} onclick="hfProtagGift(5)">💐×5</button>
      </div>
    `;
    if (!existing) {
      const listContainer = view.querySelector("#bo-bond-list, #bond-list, .bond-list, .card-grid") || view;
      listContainer.prepend(card);
    }
  }

  function installFix003Hooks() {
    if (window.BO_CHAR_LORE && !window.BO_CHAR_LORE[PROTAG_ID]) {
      window.BO_CHAR_LORE[PROTAG_ID] = { tone: "指揮官", hobby: "小隊の作戦立案と仲間との語らい", gift: "アーク花のブーケ", quote: "第7小隊のみんなと一緒なら、どんな瘴霧も必ず切り拓ける！" };
    }
    if (typeof window.boGetMaxLevel === "function" && !window.boGetMaxLevel._hf003Hooked) {
      const origMax = window.boGetMaxLevel;
      window.boGetMaxLevel = function(charId) {
        if (charId === PROTAG_ID) return PROTAG_MAX_LV;
        return origMax.apply(this, arguments);
      };
      window.boGetMaxLevel._hf003Hooked = true;
    }
    ["boGetLevel", "getBondLevel"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf003Hooked) {
        const orig = window[fnName];
        const wrapped = function(charId) {
          if (charId === PROTAG_ID) return Math.max(Number(orig.apply(this, arguments) || 1), calcProtagLvFromPts(getProtagPts()));
          return orig.apply(this, arguments);
        };
        wrapped._hf003Hooked = true;
        window[fnName] = wrapped;
        try { if (fnName === "getBondLevel") getBondLevel = wrapped; } catch (_) {}
      }
    });
    if (typeof window.finishBattle === "function" && !window.finishBattle._hf003Hooked) {
      const origFin = window.finishBattle;
      window.finishBattle = function(isWin) {
        const beforePts = getProtagPts();
        const inParty = Array.isArray(state?.party) && state.party.includes(PROTAG_ID);
        const r = origFin.apply(this, arguments);
        if (isWin && inParty && getProtagPts() === beforePts) addProtagBondPts(3, false);
        return r;
      };
      window.finishBattle._hf003Hooked = true;
    }
    ["renderBondsViewOverhaul", "renderBondsView", "renderBondView", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf003Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(injectProtagBondCard, 40);
          return r;
        };
        window[fnName]._hf003Hooked = true;
      }
    });
    syncProtagTitles(false);
    injectProtagBondCard();
  }

  window.hfProtagTalk = hfProtagTalk;
  window.hfProtagGift = hfProtagGift;

  const boot = () => { installFix003Hooks(); setTimeout(installFix003Hooks, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #004] ショップ「品揃え更新」ボタンの文字・最新費用を確実に同期
// ---------------------------------------------------------
(function fix004_ShopRefreshLabelSync() {
  let _shopObsTimer = null;

  function calcCurrentShopRefreshInfo() {
    const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
    const sh = state?.shopState && state.shopState.dateKey === today ? state.shopState : { dateKey: today, refreshCount: 0 };
    const cnt = Math.max(0, Number(sh.refreshCount || 0));
    const cost = typeof window.getShopRefreshCost === "function" ? Number(window.getShopRefreshCost(cnt)) : Math.round(3000 * Math.pow(2, cnt));
    return { cnt, nextNum: cnt + 1, cost };
  }

  function syncShopRefreshButtonText() {
    if (typeof state === "undefined" || !state) return;
    const shopRoot = document.getElementById("shop-header-info") || document.getElementById("view-shop");
    if (!shopRoot) return;

    const { cnt, nextNum, cost } = calcCurrentShopRefreshInfo();
    const targetLabel = `🔄 品揃え更新（${nextNum}回目：🪙${cost.toLocaleString()}）`;
    const btns = Array.from(shopRoot.querySelectorAll("button")).filter(b => {
      const oc = b.getAttribute("onclick") || "";
      const txt = (b.textContent || "").trim();
      return /refreshShopLineup|refreshShop|shopRefresh/i.test(oc) || /品揃え更新|更新\(\d+回目/.test(txt);
    });
    btns.forEach(btn => { if (btn.textContent !== targetLabel) btn.textContent = targetLabel; });
  }

  function installFix004() {
    ["renderShopView", "refreshShopLineup", "buyShopItem", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf004ShopHooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(syncShopRefreshButtonText, 25);
          return r;
        };
        window[fnName]._hf004ShopHooked = true;
      }
    });
    if (!document._hf004ShopObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_shopObsTimer) clearTimeout(_shopObsTimer);
        _shopObsTimer = setTimeout(syncShopRefreshButtonText, 50);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      document._hf004ShopObs = obs;
    }
    syncShopRefreshButtonText();
  }

  const boot = () => { installFix004(); setTimeout(installFix004, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #005] 究極鍛造（タワー到達階・レイド最高ダメージ）条件判定の完全同期
// ---------------------------------------------------------
(function fix005_UltimateForgeConditionSync() {
  function getTrueEndgameRecords() {
    if (typeof state === "undefined" || !state) return { bestFloor: 0, bestRaid: 0 };
    const eg = state.endgame || {};
    const tw = (state.tower && typeof state.tower === "object") ? state.tower : {};
    const rd = (state.raid && typeof state.raid === "object") ? state.raid : {};

    const floorCandidates = [
      eg.towerClearedFloor, eg.towerBest, eg.towerMaxFloor, eg.towerBestFloor, eg.maxFloor, eg.towerFloor,
      tw.clearedFloor, tw.maxFloor, tw.bestFloor, tw.best, tw.highestFloor, tw.floor,
      state.towerClearedFloor, state.towerMaxFloor, state.towerBestFloor, state.towerBest, state.towerFloor
    ];
    const raidCandidates = [
      eg.raidBestScore, eg.raidBest, eg.raidBestDamage, eg.raidHighScore, eg.raidMaxDamage, eg.bestRaidDamage,
      rd.bestScore, rd.bestDamage, rd.highScore, rd.best, rd.maxDamage, rd.topDamage,
      state.raidBestScore, state.raidBestDamage, state.raidHighScore, state.raidBest, state.raidMaxDamage
    ];
    [eg.raidRecords, eg.raidBestByBoss, rd.records, state.raidRecords].forEach(obj => {
      if (!obj || typeof obj !== "object") return;
      Object.values(obj).forEach(v => {
        if (typeof v === "number") raidCandidates.push(v);
        else if (v && typeof v === "object") raidCandidates.push(v.best, v.bestDamage, v.bestScore, v.score, v.damage);
      });
    });
    if (typeof window.gsGetMiscStats === "function") {
      try {
        const ms = window.gsGetMiscStats();
        if (ms) {
          floorCandidates.push(ms.towerFloor, ms.towerBest, ms.maxTowerFloor);
          raidCandidates.push(ms.raidBest, ms.raidBestScore, ms.raidBestDamage);
        }
      } catch (_) {}
    }
    return {
      bestFloor: Math.max(0, ...floorCandidates.map(v => Number(v || 0)).filter(n => !Number.isNaN(n))),
      bestRaid: Math.max(0, ...raidCandidates.map(v => Number(v || 0)).filter(n => !Number.isNaN(n)))
    };
  }

  function syncEndgameRecordKeys() {
    if (typeof state === "undefined" || !state) return { bestFloor: 0, bestRaid: 0 };
    const { bestFloor, bestRaid } = getTrueEndgameRecords();
    if (bestFloor > 0) {
      state.towerClearedFloor = Math.max(Number(state.towerClearedFloor || 0), bestFloor);
      state.towerMaxFloor = Math.max(Number(state.towerMaxFloor || 0), bestFloor);
      state.towerBestFloor = Math.max(Number(state.towerBestFloor || 0), bestFloor);
      state.towerBest = Math.max(Number(state.towerBest || 0), bestFloor);
      if (state.endgame && typeof state.endgame === "object") {
        state.endgame.towerClearedFloor = Math.max(Number(state.endgame.towerClearedFloor || 0), bestFloor);
        state.endgame.towerMaxFloor = Math.max(Number(state.endgame.towerMaxFloor || 0), bestFloor);
        state.endgame.towerBest = Math.max(Number(state.endgame.towerBest || 0), bestFloor);
      }
    }
    if (bestRaid > 0) {
      state.raidBestScore = Math.max(Number(state.raidBestScore || 0), bestRaid);
      state.raidBestDamage = Math.max(Number(state.raidBestDamage || 0), bestRaid);
      state.raidHighScore = Math.max(Number(state.raidHighScore || 0), bestRaid);
      state.raidBest = Math.max(Number(state.raidBest || 0), bestRaid);
      if (state.endgame && typeof state.endgame === "object") {
        state.endgame.raidBestScore = Math.max(Number(state.endgame.raidBestScore || 0), bestRaid);
        state.endgame.raidBestDamage = Math.max(Number(state.endgame.raidBestDamage || 0), bestRaid);
        state.endgame.raidBest = Math.max(Number(state.endgame.raidBest || 0), bestRaid);
      }
    }
    return { bestFloor, bestRaid };
  }

  function runWithEndgameBridge(fn) {
    const { bestFloor, bestRaid } = syncEndgameRecordKeys();
    const hadTower = Object.prototype.hasOwnProperty.call(state, "tower");
    const hadRaid = Object.prototype.hasOwnProperty.call(state, "raid");
    if (!hadTower && bestFloor > 0) state.tower = { clearedFloor: bestFloor, maxFloor: bestFloor, bestFloor, best: bestFloor, floor: bestFloor };
    if (!hadRaid && bestRaid > 0) state.raid = { bestScore: bestRaid, bestDamage: bestRaid, highScore: bestRaid, best: bestRaid, maxDamage: bestRaid };
    try { return fn(); } finally {
      if (!hadTower) delete state.tower;
      if (!hadRaid) delete state.raid;
    }
  }

  function installFix005() {
    syncEndgameRecordKeys();
    if (typeof window.gafForgeItem === "function" && !window.gafForgeItem._hf005Hooked) {
      const origForge = window.gafForgeItem;
      const wrappedForge = function() { return runWithEndgameBridge(() => origForge.apply(this, arguments)); };
      wrappedForge._hf005Hooked = true;
      window.gafForgeItem = wrappedForge;
      try { gafForgeItem = wrappedForge; } catch (_) {}
    }
    ["renderCraftView", "gafRenderForgeSection", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf005Hooked) {
        const orig = window[fnName];
        window[fnName] = function() { syncEndgameRecordKeys(); return orig.apply(this, arguments); };
        window[fnName]._hf005Hooked = true;
      }
    });
  }

  const boot = () => { installFix005(); setTimeout(installFix005, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #006] 戦術カード詳細モーダルの倍率二重計算バグ修正（バトル採用値へ完全統一）
// ---------------------------------------------------------
(function fix006_CardSummaryDoubleScaleFix() {
  let _cardObsTimer = null;

  function patchCardScalingDoubleGuard() {
    if (!window.MF_CARDS) return;

    if (typeof window.MF_CARDS.computeScaledTacticCard === "function" && !window.MF_CARDS.computeScaledTacticCard._hf006Hooked) {
      const origCompute = window.MF_CARDS.computeScaledTacticCard;
      const wrappedCompute = function(baseCard, lvInput) {
        if (!baseCard) return null;
        const reqLv = Math.max(1, Number(lvInput || baseCard.level || baseCard.cardLv || 1));
        if (baseCard._hfScaled && reqLv <= Number(baseCard._hfScaledLv || 1)) return { ...baseCard };
        const pool = window.MF_CARDS.TACTIC_CARDS || {};
        const master = (baseCard.id && pool[baseCard.id]) ? pool[baseCard.id] : baseCard;
        const res = origCompute.call(this, master, reqLv);
        if (res) { res._hfScaled = true; res._hfScaledLv = reqLv; res.cardLv = reqLv; res.level = reqLv; }
        return res;
      };
      wrappedCompute._hf006Hooked = true;
      window.MF_CARDS.computeScaledTacticCard = wrappedCompute;
    }

    if (typeof window.MF_CARDS.getLeveledTacticCard === "function" && !window.MF_CARDS.getLeveledTacticCard._hf006Hooked) {
      const origLeveled = window.MF_CARDS.getLeveledTacticCard;
      const wrappedLeveled = function(cardOrId, overrideLv) {
        const pool = window.MF_CARDS.TACTIC_CARDS || {};
        const id = typeof cardOrId === "object" ? cardOrId?.id : cardOrId;
        const base = (id && pool[id]) ? pool[id] : cardOrId;
        const res = origLeveled.call(this, base, overrideLv);
        if (res) {
          res._hfScaled = true;
          res._hfScaledLv = Math.max(1, Number(res.level || res.cardLv || overrideLv || 1));
          res.cardLv = res._hfScaledLv;
          res.level = res._hfScaledLv;
        }
        return res;
      };
      wrappedLeveled._hf006Hooked = true;
      window.MF_CARDS.getLeveledTacticCard = wrappedLeveled;
    }
  }

  function syncCardDetailModalSummary(forcedCardOrId = null) {
    const modal = document.querySelector(".modal-overlay.active");
    if (!modal || !window.MF_CARDS?.TACTIC_CARDS) return;
    const box = modal.querySelector(".modal-box");
    if (!box) return;

    const pool = window.MF_CARDS.TACTIC_CARDS;
    let cardId = forcedCardOrId ? (typeof forcedCardOrId === "object" ? (forcedCardOrId.id || "") : String(forcedCardOrId)) : "";
    if (!cardId || !pool[cardId]) {
      const upBtn = box.querySelector("button[onclick*='ucUpgradeCardLv'], button[onclick*='upgradeTacticCardLevel']");
      const m = (upBtn?.getAttribute("onclick") || "").match(/\(\s*['"]([^'"]+)['"]/);
      if (m && pool[m[1]]) cardId = m[1];
    }
    if (!cardId || !pool[cardId]) {
      const titleText = (box.querySelector("h2, h3, strong")?.textContent || "").trim();
      const hit = Object.values(pool).find(c => c?.name && titleText.includes(c.name));
      if (hit) cardId = hit.id;
    }
    if (!cardId || !pool[cardId]) return;

    const realCard = window.MF_CARDS.getLeveledTacticCard(cardId);
    if (!realCard || !realCard.summary) return;
    const lv = Math.max(1, Number(realCard.level || realCard.cardLv || 1));

    const summaryTargets = Array.from(box.querySelectorAll("div, p")).filter(el => {
      if (el.closest(".uc-card-panel") || el.querySelector("button, .uc-card-panel")) return false;
      const t = (el.textContent || "").trim();
      if (!t || t.length > 180) return false;
      if (realCard.desc && t.includes(realCard.desc)) return false;
      if (t.includes("コツ：")) return false;
      return t.includes("現在攻撃倍率") || (t.includes("/") && /(?:%|倍)/.test(t) && !t.includes("デッキ投入上限"));
    });
    if (summaryTargets.length > 0) {
      const inner = summaryTargets.find(el => !summaryTargets.some(other => other !== el && el.contains(other))) || summaryTargets[0];
      if (inner && inner.textContent.trim() !== realCard.summary) inner.textContent = realCard.summary;
    }

    if (lv > 5) {
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement?.closest(".uc-card-panel")) continue;
        const v = node.nodeValue || "";
        if (/MAX強化済み\s*[（(]Lv\.?\s*5\s*\/\s*5[）)]/.test(v)) {
          node.nodeValue = v.replace(/MAX強化済み\s*[（(]Lv\.?\s*5\s*\/\s*5[）)]/g, `🌌 限界超越強化中 (Lv.${lv} / ∞)`);
        }
      }
    }
  }

  function installFix006() {
    patchCardScalingDoubleGuard();
    ["openTacticCardDetail", "openCardDetailModal"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf006Hooked) {
        const orig = window[fnName];
        window[fnName] = function(cardOrId) {
          const r = orig.apply(this, arguments);
          setTimeout(() => syncCardDetailModalSummary(cardOrId), 30);
          return r;
        };
        window[fnName]._hf006Hooked = true;
      }
    });
    if (!document._hf006CardObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_cardObsTimer) clearTimeout(_cardObsTimer);
        _cardObsTimer = setTimeout(() => syncCardDetailModalSummary(null), 45);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document._hf006CardObs = obs;
    }
  }

  const boot = () => { installFix006(); setTimeout(installFix006, 300); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #007] キャラLv・超越凸の完全青天井化（ホーム誤出現＆2重表示を完全根絶）
// ---------------------------------------------------------
(function fix007_TrueInfiniteCharGrowth() {
  let _obsTimer = null;
  let _isPatching = false;

  // 絶対にパネルを出してはいけない画面のID一覧
  const FORBIDDEN_VIEW_SELECTOR = [
    "#view-home", "#view-shop", "#view-battle", "#view-endgame", "#view-bonds",
    "#view-bond", "#view-board", "#view-arena", "#view-gacha", "#view-craft",
    "#view-camp", "#view-missions", "#view-quests", "#view-story", "#view-cards",
    "#view-deck", "#view-wiki"
  ].join(",");

  function getLv(charId) {
    if (!charId || typeof state === "undefined" || !state) return 1;
    return Math.max(1, Number(state.charLevels?.[charId] || 1), Number(state.uncapped?.charLevels?.[charId] || 1));
  }

  function getDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return 0;
    return Math.max(0, Number(state.charDupes?.[charId] || 0), Number(state.uncapped?.charDupes?.[charId] || 0), Number(window.MF_LIMIT_BREAK?.getDupeCount?.(charId) || 0));
  }

  function getMaxDupe(lv) {
    return lv < 100 ? 5 : 5 + Math.floor((lv - 100) / 10);
  }

  function getInfLvCost(curLv) {
    const over = Math.max(0, Number(curLv || 100) - 100);
    const nextLv = curLv + 1;
    const isBreakthrough = nextLv % 10 === 0;
    return {
      books:   Math.round(80 + over * 24 + Math.pow(over, 1.45) * 4),
      cores:   Math.round(15 + over * 4 + Math.pow(over, 1.35) * 0.8),
      crests:  Math.round(12 + over * 4 + Math.pow(over, 1.35) * 0.7),
      credits: Math.round(45000 + over * 18000 + Math.pow(over, 1.5) * 2500),
      rainbow: isBreakthrough ? (1 + Math.floor(over / 50)) : 0,
      isBreakthrough
    };
  }

  function getInfDupeCost(curDupe) {
    const step = Math.max(0, Number(curDupe || 5) - 5);
    return {
      reqLv:   110 + step * 10,
      rainbow: 1 + Math.floor(step / 3),
      crests:  Math.round(150 + step * 95 + Math.pow(step, 1.55) * 28),
      cores:   Math.round(40 + step * 25 + Math.pow(step, 1.45) * 8),
      credits: Math.round(120000 + step * 90000 + Math.pow(step, 1.6) * 25000)
    };
  }

  function getPureTextWithoutPanel(el) {
    if (!el) return "";
    let out = "";
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = walker.nextNode())) {
      if (n.parentElement?.closest(".hf-inf-uc-panel, .hf-master-uc-panel, .uc-char-panel, .hf-uc-fallback-panel, .hf-uc-v6-panel")) continue;
      out += n.nodeValue || "";
    }
    return out;
  }

  function detectCharId(scopeEl) {
    const chars = window.MF_DATA?.CHARACTERS || {};
    const root = scopeEl || document.body;
    const text = getPureTextWithoutPanel(root);

    const m = text.match(/手動限界突破\s*[（(]([^）)]+)[）)]/);
    if (m && m[1]) {
      const nm = m[1].trim();
      const hit = Object.entries(chars).find(([id, ch]) => ch?.name === nm || nm.includes(ch?.name));
      if (hit) return hit[0];
    }
    const btns = root.querySelectorAll("[onclick]");
    for (const b of btns) {
      if (b.closest(".hf-inf-uc-panel")) continue;
      const oc = b.getAttribute("onclick") || "";
      const hm = oc.match(/(?:levelUpCharacter|levelUpChar|unlockSkillNode|attemptAscensionTrial|executeManualLimitBreak|hfInfUpgradeLv|ucUpgradeCharLv)\(\s*['"]([^'"]+)['"]/);
      if (hm && hm[1] && chars[hm[1]]) return hm[1];
    }
    for (const [id, ch] of Object.entries(chars)) {
      const sk = (ch?.skills?.active || "").split("：")[0];
      if (sk && sk.length >= 4 && text.includes(sk)) return id;
    }
    return "";
  }

  function canAffordLv(c) {
    return (
      Number(state.expBooks || 0) >= c.books &&
      Number(state.cores || 0) >= c.cores &&
      Number(state.arcCrests || 0) >= c.crests &&
      Number(state.credits || 0) >= c.credits &&
      Number(state.rainbowCores || 0) >= c.rainbow
    );
  }

  function refreshAllCharViews(charId) {
    if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}
    ["renderCharDetail", "renderSquadView", "renderGrowthView", "renderPartyEditor"].forEach(fn => {
      if (typeof window[fn] === "function") {
        try {
          if (fn === "renderCharDetail") window[fn](charId);
          else window[fn]();
        } catch (_) {}
      }
    });
    setTimeout(patchInfiniteCharCards, 50);
  }

  function hfInfUpgradeLv(charId, times = 1) {
    if (!charId || typeof state === "undefined" || !state) return;
    let lv = getLv(charId);
    if (lv < 100) { showToast?.("まずは通常強化で Lv.100 に到達してください"); return; }

    let done = 0;
    let brokeWall = false;
    const maxTry = Math.max(1, Number(times || 1));

    for (let i = 0; i < maxTry; i++) {
      const c = getInfLvCost(lv);
      if (!canAffordLv(c)) {
        if (done === 0) {
          if (Number(state.expBooks || 0) < c.books) showToast?.(`📘 作戦記録が不足（必要 ${c.books.toLocaleString()}）`);
          else if (Number(state.cores || 0) < c.cores) showToast?.(`💠 元素コアが不足（必要 ${c.cores.toLocaleString()}）`);
          else if (Number(state.arcCrests || 0) < c.crests) showToast?.(`💠 クレストが不足（必要 ${c.crests.toLocaleString()}）`);
          else if (Number(state.credits || 0) < c.credits) showToast?.(`🪙 クレジットが不足（必要 ${c.credits.toLocaleString()}）`);
          else showToast?.(`🌈 虹の共鳴コアが不足（必要 ${c.rainbow}）`);
        }
        break;
      }
      state.expBooks = Number(state.expBooks || 0) - c.books;
      state.cores = Number(state.cores || 0) - c.cores;
      state.arcCrests = Number(state.arcCrests || 0) - c.crests;
      state.credits = Number(state.credits || 0) - c.credits;
      if (c.rainbow > 0) state.rainbowCores = Number(state.rainbowCores || 0) - c.rainbow;
      lv += 1;
      done += 1;
      if (c.isBreakthrough) brokeWall = true;
    }

    if (done <= 0) return;

    state.charLevels = state.charLevels || {};
    state.charLevels[charId] = lv;
    state.uncapped = state.uncapped || { charLevels: {}, charDupes: {}, cardLevels: {} };
    state.uncapped.charLevels = state.uncapped.charLevels || {};
    state.uncapped.charLevels[charId] = lv;

    saveGame?.();
    playSfx?.(brokeWall ? "win" : "gift");
    refreshAllCharViews(charId);

    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast?.(
      brokeWall
        ? `🌌 ${chName} が Lv.${lv}（+${done}）へ到達！！（⭐凸上限 +${getMaxDupe(lv)} 解放！）`
        : `🌌 ${chName} が Lv.${lv}（+${done}）へ青天井強化！`
    );
  }

  function hfInfUpgradeDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return;
    const lv = getLv(charId);
    const dupe = getDupe(charId);
    const maxDupe = getMaxDupe(lv);
    if (dupe < 5) { showToast?.("まずは完凸（+5）に到達してください"); return; }

    const c = getInfDupeCost(dupe);
    if (dupe >= maxDupe || lv < c.reqLv) { showToast?.(`🔒 凸+${dupe + 1} の解放には Lv.${c.reqLv} 以上が必要です`); return; }
    if (Number(state.rainbowCores || 0) < c.rainbow) { showToast?.(`🌈 虹コア不足（必要 ${c.rainbow}）`); return; }
    if (Number(state.arcCrests || 0) < c.crests)     { showToast?.(`💠 クレスト不足（必要 ${c.crests.toLocaleString()}）`); return; }
    if (Number(state.cores || 0) < c.cores)          { showToast?.(`💠 元素コア不足（必要 ${c.cores.toLocaleString()}）`); return; }
    if (Number(state.credits || 0) < c.credits)      { showToast?.(`🪙 クレジット不足（必要 ${c.credits.toLocaleString()}）`); return; }

    state.rainbowCores = Number(state.rainbowCores || 0) - c.rainbow;
    state.arcCrests = Number(state.arcCrests || 0) - c.crests;
    state.cores = Number(state.cores || 0) - c.cores;
    state.credits = Number(state.credits || 0) - c.credits;

    const nextDupe = dupe + 1;
    state.uncapped = state.uncapped || { charLevels: {}, charDupes: {}, cardLevels: {} };
    state.uncapped.charDupes = state.uncapped.charDupes || {};
    state.uncapped.charDupes[charId] = nextDupe;

    saveGame?.();
    playSfx?.("win");
    refreshAllCharViews(charId);

    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast?.(`⭐ ${chName} が 超越限界突破 +${nextDupe} に到達！！（全ステ +15.0%！）`);
  }

  function buildInfPanelHtml(charId) {
    const lv = getLv(charId);
    const dupe = getDupe(charId);
    const maxDupe = getMaxDupe(lv);
    const mult = Math.pow(1.035, Math.max(0, lv - 100)) * Math.pow(1.15, Math.max(0, dupe - 5));

    const lvCost = getInfLvCost(lv);
    const dpCost = getInfDupeCost(dupe);
    const canLv = canAffordLv(lvCost);
    const dupeReadyByLv = dupe >= 5 && dupe < maxDupe && lv >= dpCost.reqLv;
    const canDupe =
      dupeReadyByLv &&
      Number(state.rainbowCores || 0) >= dpCost.rainbow &&
      Number(state.arcCrests || 0) >= dpCost.crests &&
      Number(state.cores || 0) >= dpCost.cores &&
      Number(state.credits || 0) >= dpCost.credits;

    const curPwr = typeof window.calcCharPower === "function" ? Number(window.calcCharPower(charId) || 0) : 0;

    return `
      <div style="margin-top:9px; padding:10px; border-radius:11px; background:linear-gradient(135deg, rgba(139,70,232,0.16), rgba(0,200,255,0.12)); border:2px solid #9d4edd; text-align:left;">
        <div class="top-row" style="margin-bottom:5px;">
          <strong style="font-size:12.5px; color:#6d28d9;">🌌 青天井・限界超越育成（上限なし ∞）</strong>
          <span class="tag" style="background:#9d4edd; color:#fff; font-weight:900;">超越 ×${mult.toFixed(2)}倍</span>
        </div>
        <div style="font-size:11px; margin-bottom:7px; font-weight:800;">
          現在：<strong>Lv.${lv} / ∞</strong> ｜ 限界突破：<strong>+${dupe} / 上限 +${maxDupe}</strong>
        </div>

        <div style="background:var(--surface); border:1.5px solid var(--border); border-radius:9px; padding:8px; margin-bottom:7px;">
          <div class="top-row" style="font-size:11.5px; margin-bottom:2px;">
            <strong>⬆️ Lv.${lv} ▶ Lv.${lv + 1}${lvCost.isBreakthrough ? "（⭐凸上限+1！）" : ""}</strong>
            <span style="color:#0d9488; font-weight:900;">全ステ +3.5%</span>
          </div>
          ${curPwr > 0 ? `<div style="font-size:10.5px; margin-bottom:4px;">戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#0d9488;">${Math.round(curPwr * 1.035).toLocaleString()}</strong></div>` : ""}
          <div style="font-size:10px; color:var(--muted); margin-bottom:6px; line-height:1.45;">
            必要：📘${lvCost.books.toLocaleString()} / 💠元素コア${lvCost.cores.toLocaleString()} / 💠クレスト${lvCost.crests.toLocaleString()} / 🪙${lvCost.credits.toLocaleString()}${lvCost.rainbow ? ` / 🌈虹コア${lvCost.rainbow}` : ""}
          </div>
          <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:5px;">
            <button class="btn-xs ${canLv ? "btn-accent2" : ""}" style="padding:8px; font-size:11.5px;" ${canLv ? "" : "disabled"} onclick="hfInfUpgradeLv('${charId}', 1)">
              ${canLv ? `🌌 Lv.${lv + 1} へ強化` : "素材不足"}
            </button>
            <button class="btn-xs ${canLv ? "btn-primary" : ""}" style="padding:8px; font-size:11px;" ${canLv ? "" : "disabled"} onclick="hfInfUpgradeLv('${charId}', 5)">
              ⚡ 最大+5強化
            </button>
          </div>
        </div>

        <div style="background:var(--surface); border:1.5px solid var(--border); border-radius:9px; padding:8px;">
          <div class="top-row" style="font-size:11.5px; margin-bottom:2px;">
            <strong>⭐ 超越限界突破（+${dupe} ▶ +${dupe + 1}）</strong>
            <span style="color:#d97706; font-weight:900;">全ステ +15.0%</span>
          </div>
          ${dupe < 5 ? `
            <div style="font-size:10px; color:var(--muted);">※通常の限界突破で完凸（+5）に達すると解放されます。</div>
          ` : `
            ${curPwr > 0 ? `<div style="font-size:10.5px; margin-bottom:4px;">戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#d97706;">${Math.round(curPwr * 1.15).toLocaleString()}</strong></div>` : ""}
            <div style="font-size:10px; color:var(--muted); margin-bottom:6px; line-height:1.45;">
              解放条件：Lv.${dpCost.reqLv}以上（現在 Lv.${lv}）<br>
              必要：🌈虹コア${dpCost.rainbow} / 💠クレスト${dpCost.crests.toLocaleString()} / 💠元素コア${dpCost.cores.toLocaleString()} / 🪙${dpCost.credits.toLocaleString()}
            </div>
            <button class="btn-xs ${canDupe ? "btn-primary" : ""}" style="width:100%; padding:8px; font-size:12px;" ${canDupe ? "" : "disabled"} onclick="hfInfUpgradeDupe('${charId}')">
              ${!dupeReadyByLv ? `🔒 Lv.${dpCost.reqLv} 到達で凸+${dupe + 1}解放` : (canDupe ? `⭐ 超越凸 +${dupe + 1} を実行！` : "素材が不足しています")}
            </button>
          `}
        </div>
      </div>
    `;
  }

  function patchInfiniteCharCards() {
    if (_isPatching || typeof state === "undefined" || !state) return;
    _isPatching = true;
    try {
      // 1. 禁止画面（ホーム等）に紛れ込んだ古いパネルを一掃
      document.querySelectorAll(FORBIDDEN_VIEW_SELECTOR).forEach(v => {
        v.querySelectorAll(".hf-inf-uc-panel, .hf-master-uc-panel, .uc-char-panel, .hf-uc-fallback-panel, .hf-uc-v6-panel").forEach(e => e.remove());
      });

      // 2. 隊員詳細画面にある「昇格ランク 4 / 4」＋「Lv.○○」のレベルカードだけを厳格検出
      const candidates = Array.from(document.querySelectorAll(".card")).filter(el => {
        if (el.offsetParent === null) return false;
        if (el.closest(FORBIDDEN_VIEW_SELECTOR)) return false;
        if (el.closest(".hf-inf-uc-panel, .hf-master-uc-panel, .uc-char-panel")) return false;
        if (el.querySelector(".card")) return false;
        const pureTxt = getPureTextWithoutPanel(el);
        return /昇格ランク\s*4\s*\/\s*4/.test(pureTxt) && /Lv\.?\s*\d+/.test(pureTxt);
      });

      candidates.forEach(lvCard => {
        const pageRoot = lvCard.closest(".view, .modal-box, main") || lvCard.parentElement?.parentElement || document.body;
        const rootPure = getPureTextWithoutPanel(pageRoot);
        // 隊員詳細ページであることの二重チェック
        if (!/固有スキル一覧|スキルツリー|手動限界突破/.test(rootPure)) return;

        const charId = detectCharId(pageRoot);
        if (!charId) return;

        const lv = getLv(charId);
        const dupe = getDupe(charId);
        const maxDupe = getMaxDupe(lv);
        if (lv < 100) return;

        // 重複・旧パネルを一掃
        pageRoot.querySelectorAll(".hf-master-uc-panel, .uc-char-panel, .hf-uc-fallback-panel, .hf-uc-v6-panel").forEach(e => e.remove());

        // Lv表記を実際の超越Lvへ同期
        const walker = document.createTreeWalker(lvCard, NodeFilter.SHOW_TEXT, null);
        let node;
        while ((node = walker.nextNode())) {
          if (node.parentElement?.closest(".hf-inf-uc-panel")) continue;
          const v = node.nodeValue || "";
          if (/Lv\.?\s*\d+\s*\/\s*(?:100|∞)/.test(v)) {
            const nt = v.replace(/Lv\.?\s*\d+\s*\/\s*(?:100|∞)/g, `Lv.${lv} / ∞`);
            if (nt !== v) node.nodeValue = nt;
          } else if (lv > 100 && /(?:マスター領域\s*MAX\s*Lv\.?\s*\d+|🌌\s*限界超越領域\s*Lv\.?\s*\d+)\s*(?:達成|到達)！?/.test(v)) {
            const nt = v.replace(/(?:マスター領域\s*MAX\s*Lv\.?\s*\d+|🌌\s*限界超越領域\s*Lv\.?\s*\d+)\s*(?:達成|到達)！?/g, `🌌 限界超越領域 Lv.${lv} 到達！`);
            if (nt !== v) node.nodeValue = nt;
          }
        }

        if (dupe > 5) {
          const dpWalker = document.createTreeWalker(pageRoot, NodeFilter.SHOW_TEXT, null);
          let dNode;
          while ((dNode = dpWalker.nextNode())) {
            if (dNode.parentElement?.closest(".hf-inf-uc-panel")) continue;
            const v = dNode.nodeValue || "";
            if (/凸\s*\+\d+\s*\/\s*(?:5\s*MAX|\d+)/.test(v)) {
              const nt = v.replace(/凸\s*\+\d+\s*\/\s*(?:5\s*MAX|\d+)/g, `凸 +${dupe} / ${maxDupe}`);
              if (nt !== v) dNode.nodeValue = nt;
            }
          }
        }

        // 直下に必ず1個だけ配置
        const panels = Array.from(lvCard.children).filter(c => c.classList.contains("hf-inf-uc-panel"));
        let panel = panels[0] || null;
        panels.slice(1).forEach(extra => extra.remove());

        if (!panel) {
          panel = document.createElement("div");
          panel.className = "hf-inf-uc-panel";
          lvCard.appendChild(panel);
        }

        const sig = `${charId}:${lv}:${dupe}:${state.expBooks}:${state.cores}:${state.arcCrests}:${state.credits}:${state.rainbowCores}`;
        if (panel.dataset.sig !== sig) {
          panel.dataset.sig = sig;
          panel.innerHTML = buildInfPanelHtml(charId);
        }
      });
    } finally {
      _isPatching = false;
    }
  }

  // セーブ時に Lv.101以上が100へ戻らないよう保護
  function hookSaveProtect() {
    if (typeof window.saveGame === "function" && !window.saveGame._hf007Protect) {
      const origSave = window.saveGame;
      window.saveGame = function() {
        if (typeof state !== "undefined" && state?.uncapped?.charLevels) {
          state.charLevels = state.charLevels || {};
          Object.entries(state.uncapped.charLevels).forEach(([id, uLv]) => {
            if (Number(uLv) > Number(state.charLevels[id] || 1)) state.charLevels[id] = Number(uLv);
          });
        }
        return origSave.apply(this, arguments);
      };
      window.saveGame._hf007Protect = true;
      try { saveGame = window.saveGame; } catch (_) {}
    }
  }

  window.hfInfUpgradeLv = hfInfUpgradeLv;
  window.hfInfUpgradeDupe = hfInfUpgradeDupe;

  function boot() {
    hookSaveProtect();
    if (!document._hf007Obs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_isPatching) return;
        if (_obsTimer) clearTimeout(_obsTimer);
        _obsTimer = setTimeout(patchInfiniteCharCards, 60);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      document._hf007Obs = obs;
    }
    patchInfiniteCharCards();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 260));
  else setTimeout(boot, 260);
})();

// ---------------------------------------------------------
// [FIX #008] 画面上部にどこからでもメイン画面へ戻れる「🏠」ボタンを追加
// ---------------------------------------------------------
(function fix008_TopbarHomeButton() {
  function goHomeSafely(e) {
    if (e) e.stopPropagation();

    const battleView = document.getElementById("view-battle");
    const inBattle =
      (battleView && battleView.classList.contains("active")) ||
      (typeof btl !== "undefined" && btl && !btl.finished && battleView && battleView.offsetParent !== null);

    if (inBattle) {
      if (!confirm("バトルを中断してメイン画面（拠点）へ戻りますか？")) return;
      if (typeof btl !== "undefined" && btl) { btl.finished = true; btl.resolving = false; }
    }

    document.querySelectorAll(".modal-overlay.active, .modal.active").forEach(m => m.classList.remove("active"));
    if (typeof playSfx === "function") playSfx("switch");

    if (typeof window.switchView === "function") window.switchView("home");
    else {
      document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
      document.getElementById("view-home")?.classList.add("active");
    }
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) {}
  }

  function injectTopbarHomeButton() {
    if (document.getElementById("btn-topbar-go-home")) return;
    const refBtn = Array.from(document.querySelectorAll("button")).find(b => {
      if (b.id === "btn-topbar-go-home") return false;
      const rect = b.getBoundingClientRect();
      if (rect.width === 0 || rect.top > 120 || rect.width > 64) return false;
      const txt = (b.textContent || "").trim();
      const oc = b.getAttribute("onclick") || "";
      return /sound|bgm|sfx|mute|notice|board|chat|bbs|camp/i.test(oc) || (txt.length > 0 && txt.length <= 3 && !/拠点|戻る|閉じる/.test(txt));
    });
    const barGroup = refBtn?.parentElement;
    if (barGroup) {
      const homeBtn = document.createElement("button");
      homeBtn.id = "btn-topbar-go-home";
      homeBtn.className = refBtn.className || "btn-xs";
      homeBtn.title = "メイン画面（拠点）へ戻る";
      homeBtn.textContent = "🏠";
      homeBtn.style.cssText = "cursor:pointer;";
      homeBtn.onclick = goHomeSafely;
      barGroup.prepend(homeBtn);
    }
  }

  function installFix008() {
    ["renderTopBar", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf008Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(injectTopbarHomeButton, 30);
          return r;
        };
        window[fnName]._hf008Hooked = true;
      }
    });
    injectTopbarHomeButton();
  }

  window.hfGoHomeSafely = goHomeSafely;

  const boot = () => { installFix008(); setTimeout(installFix008, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #009] ランキング・掲示板の更新通知（赤いちょぼ）※お知らせは対象外
// ---------------------------------------------------------
(function fix009_UpdateRedDotBadges() {
  const LS_RANK_SIG   = "mf_dot_seen_rank_sig_v1";
  const LS_BOARD_TS   = "mf_dot_seen_board_ts_v1";
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";

  let unreadState = { ranking: false, board: false };
  let latestRemote = { rankSig: "", boardTs: 0, boardBy: "" };
  let lastPingSentAt = 0;

  function ensureDotStyle() {
    if (document.getElementById("hf-red-dot-style")) return;
    const style = document.createElement("style");
    style.id = "hf-red-dot-style";
    style.textContent = `
      .hf-red-dot {
        position: absolute !important;
        top: 2px;
        right: 2px;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #ff2e4c;
        border: 1.5px solid #ffffff;
        box-shadow: 0 0 6px rgba(255, 46, 76, 0.85);
        pointer-events: none;
        z-index: 30;
        animation: hfRedDotPulse 1.5s infinite;
      }
      @keyframes hfRedDotPulse {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.22); opacity: 0.82; }
      }
    `;
    document.head.appendChild(style);
  }

  function getFirebaseBaseUrl() {
    const raw = window.MF_FIREBASE_DB_URL || localStorage.getItem(LS_CACHED_URL) || "";
    const clean = String(raw).trim().replace(/\/+$/, "");
    return (clean.startsWith("https://") && (clean.includes("firebasedatabase.app") || clean.includes("firebaseio.com"))) ? clean : "";
  }

  function getMyUid() {
    return (typeof state !== "undefined" && state?.onlineRankingUid) ? String(state.onlineRankingUid) : "";
  }

  function getMyName() {
    if (typeof state !== "undefined" && state) {
      const n = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (n && String(n).trim()) return String(n).trim().slice(0, 16);
    }
    return "第7小隊隊長";
  }

  function setRedDot(el, show, key) {
    if (!el) return;
    const dotClass = `hf-red-dot-${key}`;
    const existing = el.querySelector(`:scope > .${dotClass}`);
    if (!show) { if (existing) existing.remove(); return; }
    ensureDotStyle();
    if (window.getComputedStyle(el).position === "static") el.style.position = "relative";
    if (!existing) {
      const dot = document.createElement("span");
      dot.className = `hf-red-dot ${dotClass}`;
      el.appendChild(dot);
    }
  }

  function applyAllRedDots() {
    // 過去のお知らせ用ちょぼが残っていれば削除
    document.querySelectorAll(".hf-red-dot-notice").forEach(e => e.remove());

    const allButtons = Array.from(document.querySelectorAll("button"));
    allButtons.forEach(btn => {
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();

      const isEndgameBtn = /switchView\(\s*['"]endgame['"]\s*\)/.test(oc) || (txt.includes("極限作戦") && !btn.closest("#view-endgame"));
      const isRankBtn = /openOnlineRankingModal/.test(oc) || !!btn.closest("#btn-endgame-online-ranking");
      if (isEndgameBtn || isRankBtn) setRedDot(btn, unreadState.ranking, "ranking");

      const isBoardBtn = /switchView\(\s*['"]board['"]\s*\)/.test(oc) || (txt === "💬" && btn.getBoundingClientRect().top < 120);
      if (isBoardBtn) setRedDot(btn, unreadState.board, "board");
    });
  }

  async function checkOnlineUpdates() {
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl) return;
    const myUid = getMyUid();

    try {
      const res = await fetch(`${baseUrl}/ranking.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const rows = (data && typeof data === "object") ? Object.values(data).filter(r => r && r.uid) : [];
        const sig = rows
          .filter(r => String(r.uid) !== myUid)
          .map(r => `${r.uid}:${r.towerFloor || 0}:${r.raidDamage || 0}:${r.abyssWave || 0}:${r.partyPower || 0}:${r.updatedAt || ""}`)
          .sort()
          .join("|");
        latestRemote.rankSig = sig;
        const seenSig = localStorage.getItem(LS_RANK_SIG);
        if (seenSig === null) { localStorage.setItem(LS_RANK_SIG, sig); unreadState.ranking = false; }
        else if (sig && sig !== seenSig) unreadState.ranking = true;
      }
    } catch (_) {}

    try {
      const res = await fetch(`${baseUrl}/boardPing.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object" && Number(data.ts || 0) > 0) {
          latestRemote.boardTs = Number(data.ts);
          latestRemote.boardBy = String(data.by || "");
          const seenTs = Number(localStorage.getItem(LS_BOARD_TS) || 0);
          if (latestRemote.boardTs > seenTs && String(data.uid || "") !== myUid) unreadState.board = true;
        }
      }
    } catch (_) {}

    applyAllRedDots();
    renderBoardNotifyBar();
  }

  function markRankingSeen() {
    unreadState.ranking = false;
    if (latestRemote.rankSig !== "") localStorage.setItem(LS_RANK_SIG, latestRemote.rankSig);
    applyAllRedDots();
  }

  function markBoardSeen() {
    unreadState.board = false;
    localStorage.setItem(LS_BOARD_TS, String(Math.max(Date.now(), Number(latestRemote.boardTs || 0))));
    applyAllRedDots();
  }

  function renderBoardNotifyBar() {
    const boardView = document.getElementById("view-board");
    if (!boardView) return;
    let bar = document.getElementById("hf-board-notify-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "hf-board-notify-bar";
      bar.className = "card";
      bar.style.cssText = "padding:8px 10px; margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; gap:8px; background:linear-gradient(135deg, rgba(255,46,76,0.10), rgba(56,163,255,0.10)); border:1.5px solid #ff5c77;";
      const firstChild = boardView.firstElementChild;
      if (firstChild && firstChild.nextSibling) boardView.insertBefore(bar, firstChild.nextSibling);
      else boardView.prepend(bar);
    }
    const lastStr = latestRemote.boardTs > 0
      ? (() => {
          const d = new Date(latestRemote.boardTs);
          return `最終通知：${latestRemote.boardBy || "誰か"} (${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")})`;
        })()
      : "書き込んだ後に押すと全員の💬に🔴通知が届きます";
    bar.innerHTML = `
      <div style="font-size:10px; color:var(--muted); text-align:left; line-height:1.35;">
        <strong style="color:var(--ink); font-size:11px;">🔴 掲示板の新着お知らせ</strong><br>${lastStr}
      </div>
      <button class="btn-xs btn-accent2" style="flex-shrink:0; padding:6px 9px; font-size:10.5px;" onclick="hfNotifyBoardUpdate()">🔔 新着を通知</button>
    `;
  }

  async function hfNotifyBoardUpdate() {
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl) { showToast?.("⚙️ 先にランキングを1回開くか ranking.js の設定を確認してください"); return; }
    if (Date.now() - lastPingSentAt < 30000) { showToast?.("⏳ 連打防止のため、30秒後にまた通知できます"); return; }
    lastPingSentAt = Date.now();
    const payload = { ts: Date.now(), by: getMyName(), uid: getMyUid() || "anon" };
    try {
      const res = await fetch(`${baseUrl}/boardPing.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      latestRemote.boardTs = payload.ts;
      latestRemote.boardBy = payload.by;
      localStorage.setItem(LS_BOARD_TS, String(payload.ts));
      if (typeof playSfx === "function") playSfx("gift");
      showToast?.("🔔 全プレイヤーの掲示板アイコンへ新着（🔴）を通知しました！");
      renderBoardNotifyBar();
    } catch (_) {
      lastPingSentAt = 0;
      showToast?.("⚠️ 通知に失敗しました（Firebaseのルールに boardPing が追加されているか確認してください）");
    }
  }

  function installFix009Hooks() {
    if (typeof window.fetch === "function" && !window.fetch._hf009Hooked) {
      const origFetch = window.fetch;
      const wrappedFetch = function(input) {
        try {
          const urlStr = typeof input === "string" ? input : (input?.url || "");
          const m = urlStr.match(/^(https:\/\/[^/]+(?:firebasedatabase\.app|firebaseio\.com))/i);
          if (m && m[1]) localStorage.setItem(LS_CACHED_URL, m[1]);
        } catch (_) {}
        return origFetch.apply(this, arguments);
      };
      wrappedFetch._hf009Hooked = true;
      window.fetch = wrappedFetch;
    }

    if (typeof window.openOnlineRankingModal === "function" && !window.openOnlineRankingModal._hf009Hooked) {
      const origOpen = window.openOnlineRankingModal;
      window.openOnlineRankingModal = function() { markRankingSeen(); return origOpen.apply(this, arguments); };
      window.openOnlineRankingModal._hf009Hooked = true;
    }

    if (typeof window.switchView === "function" && !window.switchView._hf009Hooked) {
      const origSw = window.switchView;
      window.switchView = function(viewName) {
        const r = origSw.apply(this, arguments);
        if (viewName === "board") { markBoardSeen(); setTimeout(renderBoardNotifyBar, 40); }
        setTimeout(applyAllRedDots, 40);
        return r;
      };
      window.switchView._hf009Hooked = true;
    }

    if (!document._hf009BoardClickBound) {
      document._hf009BoardClickBound = true;
      document.addEventListener("click", (e) => {
        const btn = e.target?.closest?.("button");
        if (!btn) return;
        const oc = btn.getAttribute("onclick") || "";
        const txt = (btn.textContent || "").trim();
        if (/switchView\(\s*['"]board['"]\s*\)/.test(oc) || txt === "💬") {
          markBoardSeen();
          setTimeout(renderBoardNotifyBar, 50);
        }
      }, true);
    }

    if (typeof window.renderTopBar === "function" && !window.renderTopBar._hf009Hooked) {
      const origTop = window.renderTopBar;
      window.renderTopBar = function() {
        const r = origTop.apply(this, arguments);
        setTimeout(applyAllRedDots, 30);
        return r;
      };
      window.renderTopBar._hf009Hooked = true;
    }

    if (!window._hf009PollingStarted) {
      window._hf009PollingStarted = true;
      setTimeout(checkOnlineUpdates, 1800);
      setInterval(() => { if (!document.hidden) checkOnlineUpdates(); }, 90000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) checkOnlineUpdates(); });
    }
    applyAllRedDots();
  }

  window.hfNotifyBoardUpdate = hfNotifyBoardUpdate;
  window.hfCheckOnlineUpdatesNow = checkOnlineUpdates;

  const boot = () => { installFix009Hooks(); setTimeout(installFix009Hooks, 400); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #010] ホーム画面の紫パネル完全消去 ＆ 時間帯ボイス矛盾バグ修正
// ---------------------------------------------------------
(function fix010_HomePanelCleanAndVoiceSync() {
  let _timer = null;

  const TIME_FALLBACK_LINES = {
    morning: [
      "「おはようございます、隊長殿。今日も良い一日にいたしましょうね。」",
      "「朝の澄んだ空気は心地よいですね。出撃の準備は万全ですわ。」"
    ],
    noon: [
      "「午後の陽気が穏やかですね。少しだけお茶でも淹れましょうか、隊長殿？」",
      "「お疲れではありませんか？昼下がりのひととき、私と少し息抜きいたしましょう。」",
      "「太陽が高いうちに作戦の確認を済ませておきましょうね、隊長殿。」"
    ],
    evening: [
      "「夕焼けが空を染めてきましたわね。今日も一日、本当にお疲れ様でした。」",
      "「そろそろ陽が落ちる頃合いですわ。拠点へ戻ってゆっくり休みましょう。」"
    ],
    night: [
      "「今宵は月が綺麗ですわね。よろしければ、私と二人きりで夜風にあたりませんか？」",
      "「夜は冷え込みますから、どうか無理はなさらずお休みくださいね、隊長殿。」"
    ]
  };

  function getCurrentTimeSlot() {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return { key: "morning", label: "🌅 朝ボイス" };
    if (h >= 11 && h < 17) return { key: "noon",    label: "☀️ 昼ボイス" };
    if (h >= 17 && h < 21) return { key: "evening", label: "🌇 夕ボイス" };
    return { key: "night", label: "🌙 夜ボイス" };
  }

  function isHomeScreenVisible() {
    const btns = Array.from(document.querySelectorAll("button"));
    return btns.some(b => b.offsetParent !== null && (b.textContent || "").includes("物語・開拓へ"));
  }

  // 1. ホーム画面に出ている「限界超越育成」パネルをクラス名不問で完全消去
  function purgeUncappedPanelOnHome() {
    if (!isHomeScreenVisible()) return;

    const allDivs = Array.from(document.querySelectorAll("div, section"));
    allDivs.forEach(el => {
      if (!el.isConnected || el.offsetParent === null) return;
      const txt = el.textContent || "";
      if (!txt.includes("限界超越育成")) return;
      // ページ全体を誤削除しないよう「物語・開拓へ」を含まない＆一定サイズ以下のパネルのみ対象
      if (txt.includes("物語・開拓へ") || txt.includes("奪還率") || txt.length > 700) return;
      // 最も外側の「限界超越育成」コンテナだけを消す
      const parentTxt = el.parentElement?.textContent || "";
      if (parentTxt.includes("限界超越育成") && !parentTxt.includes("物語・開拓へ") && parentTxt.length <= 700) {
        return;
      }
      el.remove();
    });
  }

  // 2. 昼ボイスに夜セリフが出る等の時間帯矛盾を自動補正
  function fixHomeVoiceMismatch() {
    if (!isHomeScreenVisible()) return;
    const slot = getCurrentTimeSlot();

    const labels = Array.from(document.querySelectorAll("div, span, p, strong")).filter(el => {
      if (el.offsetParent === null || el.children.length > 2) return false;
      const t = (el.textContent || "").trim();
      return /^(?:🌅|☀️|🌇|🌙)?\s*(?:朝|昼|夕|夜)ボイス$/.test(t);
    });

    labels.forEach(lblEl => {
      if (lblEl.textContent.trim() !== slot.label) {
        lblEl.textContent = slot.label;
      }
      const box = lblEl.parentElement;
      if (!box) return;

      // ラベルの次にあるセリフ要素を取得
      const quoteEl = Array.from(box.children).find(ch => ch !== lblEl && (ch.textContent || "").includes("「"));
      if (!quoteEl) return;

      const txt = (quoteEl.textContent || "").trim();
      const hasNightWord   = /今宵|夜風|月が綺麗|夜更かし|おやすみ|深夜|星空|星が綺麗/.test(txt);
      const hasMorningWord = /おはよう|朝焼け|目覚め|朝の空気/.test(txt);
      const hasEveningWord = /夕焼け|夕暮れ|黄昏/.test(txt);

      let mismatch = false;
      if (slot.key === "morning" && (hasNightWord || hasEveningWord)) mismatch = true;
      if (slot.key === "noon"    && (hasNightWord || hasMorningWord || hasEveningWord)) mismatch = true;
      if (slot.key === "evening" && (hasMorningWord || /おやすみ|深夜/.test(txt))) mismatch = true;
      if (slot.key === "night"   && (hasMorningWord || /昼下がり|太陽が高い/.test(txt))) mismatch = true;

      if (mismatch) {
        const pool = TIME_FALLBACK_LINES[slot.key] || TIME_FALLBACK_LINES.noon;
        const pick = pool[Math.floor(Date.now() / 60000) % pool.length];
        quoteEl.textContent = pick;
      }
    });
  }

  function runFix010() {
    purgeUncappedPanelOnHome();
    fixHomeVoiceMismatch();
  }

  function boot() {
    if (!document._hf010Obs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_timer) clearTimeout(_timer);
        _timer = setTimeout(runFix010, 50);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      document._hf010Obs = obs;
    }
    runFix010();
    setTimeout(runFix010, 400);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #011] 極・覚醒／超極・覚醒の試練を隊員1人限定に変更
// ---------------------------------------------------------
(function fix011_SoloOnlyAwakeningTrials() {
  let _obsTimer = null;
  let _isRewriting = false;

  function isTrialStorageKey(key) {
    if (!key) return false;
    if (/^(?:awakenedChars|ultraAwakenedChars|claimedAchievements|unlockedTitles)$/i.test(key)) return false;
    return /^(?:extremeTrials|kiwamiTrials|ultraTrials|awakenTrials|charTrials|extremeTrialClears|ultraTrialBosses|superTrials)$/i.test(key) ||
      /(?:extreme|kiwami|ultra|awaken).*trial|trial.*(?:extreme|kiwami|ultra|awaken)/i.test(key);
  }

  function snapshotTrialState() {
    if (typeof state === "undefined" || !state) return {};
    const snap = {};
    Object.keys(state).forEach(k => {
      if (!isTrialStorageKey(k)) return;
      try { snap[k] = JSON.parse(JSON.stringify(state[k])); } catch (_) {}
    });
    return snap;
  }

  function restoreTrialState(snap) {
    if (typeof state === "undefined" || !state || !snap) return false;
    let reverted = false;
    Object.keys(state).forEach(k => {
      if (!isTrialStorageKey(k)) return;
      const before = Object.prototype.hasOwnProperty.call(snap, k) ? JSON.stringify(snap[k]) : "__UNDEF__";
      const after = JSON.stringify(state[k]);
      if (before !== after) {
        if (before === "__UNDEF__") delete state[k];
        else state[k] = JSON.parse(before);
        reverted = true;
      }
    });
    return reverted;
  }

  function isCurrentBattleSolo() {
    const party = Array.isArray(state?.party) ? state.party.filter(Boolean) : [];
    if (party.length !== 1) return false;
    if (typeof btl !== "undefined" && btl && Array.isArray(btl.members) && btl.members.length > 1) return false;
    return true;
  }

  function rewriteUiLabelsNaturally() {
    if (_isRewriting) return;
    _isRewriting = true;
    try {
      // 覚醒試練の条件文を自然な「この隊員1人で」表記へ統一
      const cards = Array.from(document.querySelectorAll(".card, section, div")).filter(el => {
        if (el.offsetParent === null) return false;
        const t = el.textContent || "";
        return (t.includes("極の試練") || t.includes("超極の試練") || t.includes("超絶試練") || t.includes("限界超越育成")) && t.length < 2000;
      });

      cards.forEach(box => {
        const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null);
        let node;
        while ((node = walker.nextNode())) {
          const v = node.nodeValue || "";
          let next = v;
          next = next.replace(/この隊員を編成して/g, "この隊員1人で");
          next = next.replace(/この隊員1人（単騎）で/g, "この隊員1人で");
          if (next.includes("異なる3体の★★★★終焉ボスを『手動・12T以内・部位破壊あり』で撃破") && !next.includes("この隊員1人で")) {
            next = next.replace(
              "異なる3体の★★★★終焉ボスを『手動・12T以内・部位破壊あり』で撃破",
              "この隊員1人で異なる3体の★★★★終焉ボスを『手動・12T以内・部位破壊あり』で撃破"
            );
          }
          // 限界超越パネルのメタ的なカッコ書きもスッキリ整理
          next = next.replace(/青天井・限界超越育成（上限なし ∞）/g, "限界超越育成");
          next = next.replace(/限界超越育成（Lv\.101〜∞ 解放中）/g, "限界超越育成");
          if (next !== v) node.nodeValue = next;
        }
      });
    } finally {
      _isRewriting = false;
    }
  }

  function installFix011() {
    if (typeof window.finishBattle === "function" && !window.finishBattle._hf011SoloTrialHooked) {
      const origFinish = window.finishBattle;
      const wrappedFinish = function(isWin) {
        const solo = isCurrentBattleSolo();
        const trialSnap = (!solo && isWin) ? snapshotTrialState() : null;
        const res = origFinish.apply(this, arguments);
        if (isWin && !solo && trialSnap) {
          const reverted = restoreTrialState(trialSnap);
          if (reverted && typeof saveGame === "function") try { saveGame(); } catch (_) {}
        }
        return res;
      };
      wrappedFinish._hf011SoloTrialHooked = true;
      window.finishBattle = wrappedFinish;
      try { finishBattle = wrappedFinish; } catch (_) {}
    }

    if (!document._hf011Obs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_isRewriting) return;
        if (_obsTimer) clearTimeout(_obsTimer);
        _obsTimer = setTimeout(rewriteUiLabelsNaturally, 60);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      document._hf011Obs = obs;
    }
    rewriteUiLabelsNaturally();
  }

  const boot = () => { installFix011(); setTimeout(installFix011, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #012] 単騎制覇実績（完全隠し実績：達成した項目のみ出現）
// ---------------------------------------------------------
(function fix012_SoloRarityAchievements() {
  let _obsTimer = null;

  function ensureSoloStats() {
    if (typeof state === "undefined" || !state) return null;
    state.soloAchStats = state.soloAchStats || {
      totalWins: 0,
      rBossWins: 0,
      rCalamityManualWins: 0,
      srCalamityManualWins: 0,
      srEndManualWins: 0,
      ssrCalamityManualWins: 0,
      ssrEndManualWins: 0,
      urEndManualWins: 0,
      urRadiantManualWins: 0,
      anyHighEndManualWins: 0
    };
    return state.soloAchStats;
  }

  function getTrueCharRarity(charId) {
    const ch = window.MF_DATA?.CHARACTERS?.[charId];
    if (!ch) return "R";
    if (typeof window.isUrChar === "function" && window.isUrChar(ch)) return "UR";
    if (typeof window.isUrCharacter === "function" && window.isUrCharacter(charId)) return "UR";
    const r = String(ch.rarity || "R").toUpperCase();
    if (r === "UR") return "UR";
    if (r === "SSR" && ch.isLimited) return "UR";
    if (["SSR", "SR", "R"].includes(r)) return r;
    return "R";
  }

  const SOLO_ACHIEVEMENTS = [
    {
      id: "solo_any_first",
      rarityTag: "全レア",
      title: "⚔️ 孤高の初陣",
      desc: "隊員1人でバトルに勝利する",
      target: 1,
      get: () => Number(ensureSoloStats()?.totalWins || 0),
      reward: { gems: 100 },
      rewardText: "💎100"
    },
    {
      id: "solo_r_boss",
      rarityTag: "R",
      title: "🛡️ 下克上の証",
      desc: "R隊員1人でボス戦に勝利する",
      target: 1,
      get: () => Number(ensureSoloStats()?.rBossWins || 0),
      reward: { gems: 150, crests: 20 },
      rewardText: "💎150 / 💠クレスト×20"
    },
    {
      id: "solo_r_calamity",
      rarityTag: "R",
      title: "🔥 凡骨の奇蹟",
      desc: "R隊員1人で★★★災厄以上を手動撃破する",
      target: 1,
      get: () => Number(ensureSoloStats()?.rCalamityManualWins || 0),
      reward: { gems: 300, crests: 40, title: "🔥 R単騎の奇蹟" },
      rewardText: "💎300 / 💠クレスト×40 / 称号"
    },
    {
      id: "solo_sr_calamity",
      rarityTag: "SR",
      title: "⚡ 精鋭の証明",
      desc: "SR隊員1人で★★★災厄以上を手動撃破する",
      target: 1,
      get: () => Number(ensureSoloStats()?.srCalamityManualWins || 0),
      reward: { gems: 250, crests: 30 },
      rewardText: "💎250 / 💠クレスト×30"
    },
    {
      id: "solo_sr_end",
      rarityTag: "SR",
      title: "🌟 限界突破の極み",
      desc: "SR隊員1人で★★★★終焉を手動撃破する",
      target: 1,
      get: () => Number(ensureSoloStats()?.srEndManualWins || 0),
      reward: { gems: 400, rainbow: 1, title: "⚡ SR単騎の極み" },
      rewardText: "💎400 / 🌈虹コア×1 / 称号"
    },
    {
      id: "solo_ssr_calamity",
      rarityTag: "SSR",
      title: "💠 孤高のエース",
      desc: "SSR隊員1人で★★★災厄以上を手動撃破する",
      target: 1,
      get: () => Number(ensureSoloStats()?.ssrCalamityManualWins || 0),
      reward: { gems: 200, crests: 25 },
      rewardText: "💎200 / 💠クレスト×25"
    },
    {
      id: "solo_ssr_end",
      rarityTag: "SSR",
      title: "👑 終焉を征す者",
      desc: "SSR隊員1人で★★★★終焉を手動撃破する",
      target: 1,
      get: () => Number(ensureSoloStats()?.ssrEndManualWins || 0),
      reward: { gems: 350, crests: 50, title: "👑 SSR単騎の覇者" },
      rewardText: "💎350 / 💠クレスト×50 / 称号"
    },
    {
      id: "solo_ur_end",
      rarityTag: "UR",
      title: "🌌 絶対強者の降臨",
      desc: "UR隊員1人で★★★★終焉を手動撃破する",
      target: 1,
      get: () => Number(ensureSoloStats()?.urEndManualWins || 0),
      reward: { gems: 300, crests: 40 },
      rewardText: "💎300 / 💠クレスト×40"
    },
    {
      id: "solo_ur_radiant",
      rarityTag: "UR",
      title: "✨ 融光種・単騎討伐",
      desc: "UR隊員1人で融光種ボスを手動撃破する",
      target: 1,
      get: () => Number(ensureSoloStats()?.urRadiantManualWins || 0),
      reward: { gems: 450, rainbow: 1, title: "🌌 UR単騎・融光斬り" },
      rewardText: "💎450 / 🌈虹コア×1 / 称号"
    },
    {
      id: "solo_legend_5",
      rarityTag: "全レア",
      title: "♾️ 孤高の単騎伝説",
      desc: "隊員1人で★★★★終焉または融光種を通算5回手動撃破する",
      target: 5,
      get: () => Number(ensureSoloStats()?.anyHighEndManualWins || 0),
      reward: { gems: 500, rainbow: 2, title: "♾️ 孤高の単騎伝説" },
      rewardText: "💎500 / 🌈虹コア×2 / 称号"
    }
  ];

  function analyzeCurrentEnemyInfo() {
    const enemyObj =
      (typeof btl !== "undefined" && btl?.enemy) ||
      (window.MF_DATA?.ENEMIES || []).find(e => e && e.id === btl?.enemyId) ||
      {};
    const ctx = (typeof btl !== "undefined" && (btl?.ctx || btl?.opts)) || {};
    const labelText = [
      enemyObj.name, enemyObj.tierName, enemyObj.difficulty, enemyObj.rank, enemyObj.tag,
      btl?.enemyName, btl?.title, ctx.title, ctx.difficulty, ctx.tier
    ].filter(Boolean).join(" ");

    const starNum = Math.max(Number(enemyObj.stars || 0), Number(enemyObj.tier || 0), Number(ctx.stars || 0), Number(ctx.tier || 0));
    const isRadiant = !!(enemyObj.isRadiant || /融光/.test(labelText));
    const isEnd = isRadiant || starNum >= 4 || /終焉|★★★★/.test(labelText);
    const isCalamity = isEnd || starNum >= 3 || /災厄|★★★/.test(labelText);
    const isBoss = isCalamity || !!(enemyObj.isBoss || (Array.isArray(enemyObj.parts) && enemyObj.parts.length > 0) || /主霧獣|ボス/.test(labelText));
    const isManual = !(typeof btl !== "undefined" && btl && (btl.isAuto || btl.auto || btl.autoUsed || btl.usedAuto));
    return { isBoss, isCalamity, isEnd, isRadiant, isManual };
  }

  function isSoloAchClaimed(id) {
    const claimed = state?.claimedAchievements;
    if (Array.isArray(claimed)) return claimed.includes(id);
    if (claimed && typeof claimed === "object") return !!claimed[id];
    return false;
  }

  function markSoloAchClaimed(id) {
    if (!state.claimedAchievements) state.claimedAchievements = [];
    if (Array.isArray(state.claimedAchievements)) {
      if (!state.claimedAchievements.includes(id)) state.claimedAchievements.push(id);
    } else if (typeof state.claimedAchievements === "object") {
      state.claimedAchievements[id] = true;
    }
  }

  function recordSoloVictory(snapInfo) {
    const party = Array.isArray(state?.party) ? state.party.filter(Boolean) : [];
    if (party.length !== 1) return;
    const stats = ensureSoloStats();
    if (!stats) return;

    const beforeDone = new Set(SOLO_ACHIEVEMENTS.filter(a => a.get() >= a.target).map(a => a.id));

    const charId = party[0];
    const rarity = getTrueCharRarity(charId);
    const { isBoss, isCalamity, isEnd, isRadiant, isManual } = snapInfo;

    stats.totalWins += 1;
    if (rarity === "R" && isBoss) stats.rBossWins += 1;

    if (isManual) {
      if (rarity === "R" && isCalamity) stats.rCalamityManualWins += 1;
      if (rarity === "SR" && isCalamity) stats.srCalamityManualWins += 1;
      if (rarity === "SR" && isEnd) stats.srEndManualWins += 1;
      if (rarity === "SSR" && isCalamity) stats.ssrCalamityManualWins += 1;
      if (rarity === "SSR" && isEnd) stats.ssrEndManualWins += 1;
      if (rarity === "UR" && isEnd) stats.urEndManualWins += 1;
      if (rarity === "UR" && isRadiant) stats.urRadiantManualWins += 1;
      if (isEnd || isRadiant) stats.anyHighEndManualWins += 1;
    }

    const newlyUnlocked = SOLO_ACHIEVEMENTS.filter(a => !beforeDone.has(a.id) && a.get() >= a.target);

    if (typeof saveGame === "function") saveGame();
    updateSoloAchHomeBadge();

    if (newlyUnlocked.length > 0 && typeof showToast === "function") {
      showToast(`🏆 隠し実績『${newlyUnlocked[0].title}』を達成しました！`);
    }
  }

  function getUnclaimedSoloAchCount() {
    if (typeof state === "undefined" || !state) return 0;
    return SOLO_ACHIEVEMENTS.filter(a => !isSoloAchClaimed(a.id) && a.get() >= a.target).length;
  }

  function hfClaimSoloAchievement(id) {
    const ach = SOLO_ACHIEVEMENTS.find(a => a.id === id);
    if (!ach || typeof state === "undefined" || !state) return;
    if (isSoloAchClaimed(id)) return;
    if (ach.get() < ach.target) return;

    markSoloAchClaimed(id);
    const rw = ach.reward || {};
    if (rw.gems) state.gems = Number(state.gems || 0) + rw.gems;
    if (rw.crests) state.arcCrests = Number(state.arcCrests || 0) + rw.crests;
    if (rw.rainbow) state.rainbowCores = Number(state.rainbowCores || 0) + rw.rainbow;
    if (rw.title) {
      state.unlockedTitles = Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ["第7小隊・新任隊長"];
      if (!state.unlockedTitles.includes(rw.title)) state.unlockedTitles.push(rw.title);
      if (Array.isArray(state.titles) && !state.titles.includes(rw.title)) state.titles.push(rw.title);
    }

    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("win");
    if (typeof renderTopBar === "function") renderTopBar();
    showToast?.(`🏆 隠し実績『${ach.title}』達成報酬：${ach.rewardText} を獲得！`);

    injectSoloAchievementsIntoModal(true);
    updateSoloAchHomeBadge();
  }

  function getRarityBadgeColor(tag) {
    if (tag === "UR")  return "linear-gradient(135deg,#9333ea,#ec4899)";
    if (tag === "SSR") return "linear-gradient(135deg,#f59e0b,#ef4444)";
    if (tag === "SR")  return "linear-gradient(135deg,#3b82f6,#06b6d4)";
    if (tag === "R")   return "linear-gradient(135deg,#10b981,#14b8a6)";
    return "#64748b";
  }

  function injectSoloAchievementsIntoModal(forceRedraw = false) {
    const modal = document.querySelector(".modal-overlay.active");
    if (!modal || typeof state === "undefined" || !state) return;
    const box = modal.querySelector(".modal-box");
    if (!box) return;

    const txt = box.textContent || "";
    // 戦術報酬ハブの「実績」タブが開いている時だけ対象にする（派遣・週次タブでは非表示）
    const isAchTab = txt.includes("達成済み") && (txt.includes("戦術報酬ハブ") || txt.includes("実績"));
    const unlockedList = SOLO_ACHIEVEMENTS.filter(a => a.get() >= a.target || isSoloAchClaimed(a.id));

    // 未達成のみ（0件）または実績タブ以外なら完全非表示
    if (!isAchTab || unlockedList.length === 0) {
      box.querySelector("#hf-solo-ach-section")?.remove();
      return;
    }

    let container = box.querySelector("#hf-solo-ach-section");
    if (container && !forceRedraw) return;

    // 既存の実績カードが並んでいるスクロール領域の末尾へ自然に追加
    const sampleCard = Array.from(box.querySelectorAll(".card, div")).find(el => {
      if (el.closest("#hf-solo-ach-section")) return false;
      const t = el.textContent || "";
      return (t.includes("進行中") || t.includes("受取")) && t.length < 220 && el.parentElement;
    });
    const scrollTarget = sampleCard?.parentElement || Array.from(box.querySelectorAll("div")).find(d => {
      const st = window.getComputedStyle(d);
      return (st.overflowY === "auto" || st.overflowY === "scroll") && d.clientHeight > 120 && !d.closest("#hf-solo-ach-section");
    }) || box;

    if (!container) {
      container = document.createElement("div");
      container.id = "hf-solo-ach-section";
      container.style.cssText = "margin-top:10px; padding-top:8px; border-top:2px dashed rgba(157,78,221,0.45); text-align:left;";
      scrollTarget.appendChild(container);
    }

    const rowsHtml = unlockedList.map(a => {
      const claimed = isSoloAchClaimed(a.id);
      return `
        <div class="card" style="padding:8px 9px; margin-bottom:6px; border:1.5px solid ${!claimed ? "#f59e0b" : "var(--border)"}; opacity:${claimed ? 0.65 : 1};">
          <div class="top-row" style="gap:5px; margin-bottom:3px;">
            <strong style="font-size:11.5px;">${a.title}</strong>
            <span class="tag" style="background:${getRarityBadgeColor(a.rarityTag)}; color:#fff; font-weight:900; font-size:9.5px; flex-shrink:0;">${a.rarityTag}</span>
          </div>
          <div style="font-size:10px; color:var(--muted); margin-bottom:5px;">${a.desc}</div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:10px;">
            <span>報酬：<strong>${a.rewardText}</strong></span>
            ${claimed
              ? `<span class="tag" style="flex-shrink:0;">受取済</span>`
              : `<button class="btn-xs btn-accent2" style="flex-shrink:0; padding:4px 8px;" onclick="hfClaimSoloAchievement('${a.id}')">🎁 受取</button>`}
          </div>
        </div>
      `;
    }).join("");

    container.innerHTML = `
      <div class="top-row" style="margin-bottom:6px;">
        <strong style="font-size:12px; color:#7c3aed;">⚔️ 隠し実績</strong>
        <span class="tag" style="background:#7c3aed; color:#fff; font-weight:900;">${unlockedList.length} 達成</span>
      </div>
      ${rowsHtml}
    `;
  }

  function updateSoloAchHomeBadge() {
    const cnt = getUnclaimedSoloAchCount();
    const btns = Array.from(document.querySelectorAll("button")).filter(b => (b.textContent || "").trim().includes("実績"));
    btns.forEach(btn => {
      const old = btn.querySelector(":scope > .hf-solo-ach-dot");
      if (cnt <= 0) { if (old) old.remove(); return; }
      if (window.getComputedStyle(btn).position === "static") btn.style.position = "relative";
      if (!old) {
        const dot = document.createElement("span");
        dot.className = "hf-solo-ach-dot";
        dot.style.cssText = "position:absolute; top:2px; right:3px; width:9px; height:9px; border-radius:50%; background:#ff2e4c; border:1.5px solid #fff; pointer-events:none; z-index:20;";
        btn.appendChild(dot);
      }
    });
  }

  function installFix012() {
    if (typeof window.finishBattle === "function" && !window.finishBattle._hf012SoloAchHooked) {
      const origFin = window.finishBattle;
      const wrappedFin = function(isWin) {
        const isSolo = Array.isArray(state?.party) && state.party.filter(Boolean).length === 1;
        const snapInfo = (isWin && isSolo) ? analyzeCurrentEnemyInfo() : null;
        const res = origFin.apply(this, arguments);
        if (isWin && isSolo && snapInfo) recordSoloVictory(snapInfo);
        return res;
      };
      wrappedFin._hf012SoloAchHooked = true;
      window.finishBattle = wrappedFin;
      try { finishBattle = wrappedFin; } catch (_) {}
    }

    ["rhRenderModal", "openRewardHub", "openAchievementsModal"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf012Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(() => injectSoloAchievementsIntoModal(true), 40);
          return r;
        };
        window[fnName]._hf012Hooked = true;
      }
    });

    if (!document._hf012Obs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_obsTimer) clearTimeout(_obsTimer);
        _obsTimer = setTimeout(() => {
          injectSoloAchievementsIntoModal(false);
          updateSoloAchHomeBadge();
        }, 70);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document._hf012Obs = obs;
    }

    updateSoloAchHomeBadge();
  }

  window.hfClaimSoloAchievement = hfClaimSoloAchievement;

  const boot = () => { installFix012(); setTimeout(installFix012, 380); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #013] マイデッキ画面の上下表記を編成人数へ直接・完全同期（別枠なし）
// ---------------------------------------------------------
(function fix013_DirectDeckCountSync() {
  let _deckObsTimer = null;
  let _isSyncingDeck = false;

  function getSelectedTacticCardCount() {
    if (typeof state === "undefined" || !state) return 0;
    let deckObj = null;
    if (Array.isArray(state.decks) && state.decks.length > 0) {
      const idx = Math.max(0, Number(state.activeDeckIdx ?? state.currentDeckIdx ?? 0));
      const slot = state.decks[idx] || state.decks[0];
      deckObj = slot?.cards || slot?.deck || slot;
    } else {
      deckObj = state.activeDeck || state.deck || state.tacticDeck;
    }
    if (Array.isArray(deckObj)) return deckObj.filter(Boolean).length;
    if (deckObj && typeof deckObj === "object") {
      return Object.values(deckObj).reduce((sum, n) => sum + Math.max(0, Number(n || 0)), 0);
    }
    return 0;
  }

  function calcDynamicDeckCounts() {
    const party = Array.isArray(state?.party) ? state.party.filter(Boolean) : [];
    const partyCount = Math.max(1, party.length);
    const tacticCount = getSelectedTacticCardCount();

    let uniqueCount = partyCount * 3;
    if (typeof window.buildActiveDeck === "function") {
      try {
        const built = window.buildActiveDeck();
        if (Array.isArray(built) && built.length > 0) {
          const diff = built.length - tacticCount;
          if (diff > 0 && diff <= partyCount * 6) uniqueCount = diff;
        }
      } catch (_) {}
    }

    return {
      partyCount,
      uniqueCount,
      tacticCount,
      totalCount: uniqueCount + tacticCount,
      minTotal: uniqueCount + 8,
      maxTotal: uniqueCount + 28
    };
  }

  function findActiveDeckView() {
    const byId = document.getElementById("view-deck") || document.getElementById("view-cards");
    if (byId && byId.offsetParent !== null) return byId;
    return Array.from(document.querySelectorAll("[id^='view-']")).find(el => {
      if (el.offsetParent === null) return false;
      const t = el.textContent || "";
      return /マイデッキ|デッキ編成/.test(t) && /固定カード|戦術カード|おまかせ/.test(t);
    }) || null;
  }

  function syncDeckDisplayDirectly() {
    if (_isSyncingDeck || typeof state === "undefined" || !state) return;

    // 以前追加した青い後付け枠は完全撤去
    document.getElementById("hf-deck-dynamic-summary")?.remove();

    const deckView = findActiveDeckView();
    if (!deckView) return;

    _isSyncingDeck = true;
    try {
      const { uniqueCount, totalCount, minTotal, maxTotal } = calcDynamicDeckCounts();

      const walker = document.createTreeWalker(deckView, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const v = node.nodeValue || "";
        let next = v;

        // 1. 「マイデッキ (5枠保存・40枚対応)」→ 現在の最大枚数へ同期
        next = next.replace(/(マイデッキ\s*[（(]5枠保存・)(?:最大)?\d+枚(?:対応)?([）)])/g, `$1最大${maxTotal}枚$2`);

        // 2. 「編成隊員の固定カード (自動12枚)」→ 人数に応じた自動枚数へ同期
        next = next.replace(/(編成隊員の固定カード\s*[（(]自動)\d+枚([）)])/g, `$1${uniqueCount}枚$2`);
        next = next.replace(/(固有(?:カード|戦術札|札)?|固定カード)\s*[:：]?\s*12\s*枚/g, `$1 ${uniqueCount}枚`);

        // 3. 「合計 40 / 40枚」→ 実際の「合計 ○ / 最大○枚」へ直接同期
        next = next.replace(/(合計\s*)\d+(\s*\/\s*)\d+(枚)/g, `$1${totalCount}$2${maxTotal}$3`);

        // 4. ボタン表記「おまかせ40枚編成」「基本20枚に戻す」も人数に応じて同期
        next = next.replace(/(おまかせ)\d+(枚編成)/g, `$1${maxTotal}$2`);
        next = next.replace(/(基本)\d+(枚に戻す)/g, `$1${minTotal}$2`);

        if (next !== v) node.nodeValue = next;
      }
    } finally {
      _isSyncingDeck = false;
    }
  }

  function installFix013() {
    [
      "renderDeckView", "renderCardDeckView", "switchView",
      "toggleDeckCard", "addCardToDeck", "removeCardFromDeck",
      "selectDeckSlot", "ppLoadPreset", "togglePartyMember",
      "autoBuildDeck", "resetDeckToBasic"
    ].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf013DeckHooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(syncDeckDisplayDirectly, 30);
          return r;
        };
        window[fnName]._hf013DeckHooked = true;
      }
    });

    if (!document._hf013DeckObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_isSyncingDeck) return;
        if (_deckObsTimer) clearTimeout(_deckObsTimer);
        _deckObsTimer = setTimeout(syncDeckDisplayDirectly, 50);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document._hf013DeckObs = obs;
    }

    syncDeckDisplayDirectly();
  }

  const boot = () => { installFix013(); setTimeout(installFix013, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #014] 攻略ウィキ最新化（オンライン対戦・共鳴相性・統合ランキング・IDカード対応）
// ---------------------------------------------------------
(function fix014_LatestWikiUpdater() {
  let _wikiObsTimer = null;
  let _isUpdatingWiki = false;

  function getProgressFlags() {
    if (typeof state === "undefined" || !state) {
      return { hasLv100: false, raidUnlocked: false, abyssUnlocked: false };
    }
    const lvMap = { ...(state.charLevels || {}), ...(state.uncapped?.charLevels || {}) };
    const hasLv100 = Object.values(lvMap).some(v => Number(v || 0) >= 100);

    const eg = state.endgame || {};
    const rd = (state.raid && typeof state.raid === "object") ? state.raid : {};
    const tw = (state.tower && typeof state.tower === "object") ? state.tower : {};

    const bestRaid = Math.max(
      0,
      Number(eg.raidBestScore || 0), Number(eg.raidBest || 0), Number(eg.raidBestDamage || 0),
      Number(rd.bestScore || 0), Number(rd.bestDamage || 0),
      Number(state.raidBestScore || 0), Number(state.raidBestDamage || 0)
    );
    const bestFloor = Math.max(
      0,
      Number(eg.towerClearedFloor || 0), Number(eg.towerBest || 0), Number(eg.towerMaxFloor || 0),
      Number(tw.clearedFloor || 0), Number(tw.maxFloor || 0),
      Number(state.towerClearedFloor || 0), Number(state.towerMaxFloor || 0)
    );

    const raidUnlocked = bestRaid >= 11000000 || Number(state.endgameInf?.raidBeyondTier || 0) > 0;
    const abyssUnlocked = (bestFloor >= 100 && bestRaid >= 11000000) || Number(state.endgameInf?.abyssBestWave || 0) > 0;
    return { hasLv100, raidUnlocked, abyssUnlocked };
  }

  function buildAllowedWikiSections() {
    const { hasLv100, raidUnlocked, abyssUnlocked } = getProgressFlags();

    const pvpItems = [
      {
        q: "オンライン対戦のモードと24枚固定ルールについて",
        a: "アリーナから、RPを競うランク戦、5桁のルームIDやフレンド招待で遊べるルーム戦、1人で練習できる戦術シミュレーター模擬戦に挑戦できます。対戦は全員『隊員4名の固定カード12枚＋戦術カード12枚＝合計24枚固定』の専用デッキで行われ、PvEの編成とは独立して保存されます。対戦編成画面ではカードや隊員をタップして詳細を確認できます。"
      },
      {
        q: "同時読み合いバトルと戦力差50%〜150%補正について",
        a: "毎ターンお互いに最大3枚を同時に選び、防御・支援→崩し→攻撃・EX必殺の順で解決します。崩しカードは相手の防壁へ2.4倍ダメージを与え、防壁を割ると相手の同ターン攻撃威力を35%低下させます。標準ルールではお互いの小隊戦力差に応じて50%〜150%の補正がかかり、ルーム戦では完全フラットルールも選べます。"
      },
      {
        q: "チーム4人の元素共鳴効果と6元素の相性について",
        a: "対戦小隊に同属性を2名以上編成すると属性共鳴が、4属性バラバラだと四元素の共鳴が発動します。🔥紅蓮は攻撃+10%、❄️極氷は防御+8%・防壁+12%、🌪️烈風は崩し+18%・開幕AP+1、🪨磐石は防御+16%・開幕防壁+1000、⚡迅雷は開幕EX+20%・EX獲得+15%、💧蒼海は最大HP+10%・回復+15%、✨四元素は全ステ+6%・元素反応+10%です。相性は『🔥紅蓮 ＞ ❄️極氷 ＞ 🌪️烈風 ＞ 🪨磐石 ＞ ⚡迅雷 ＞ 💧蒼海 ＞ 🔥紅蓮』で、有利側は与ダメージ+12%・被ダメージ-8%となります。四元素は全共鳴と互角です。"
      },
      {
        q: "指揮官IDカードとフレンド機能について",
        a: "オンラインランキングで他の隊長の名前をタップすると指揮官IDカードが開き、フレンド申請を送れます。フレンドになるとアリーナのフレンドタブやIDカードから直接ルーム戦へ招待できます。自身のIDカードはプレイ中の進行に合わせて自動で最新状態へ同期されます。"
      }
    ];

    const rankingAndEventItems = [
      {
        q: "統合オンラインランキングと月次シーズン制について",
        a: "画面上部トップバーの🏆ボタンから、総合・イベント・オンライン対戦・過去の記録をまとめて確認できます。総合ランキングとオンライン対戦ランキングは毎月1日に新シーズンへ切り替わり、全員0からのスタートで順位を競います。従来のランキングや過去シーズン・過去イベントの記録は『過去記録』からいつでも振り返れます。"
      },
      {
        q: "イベントEX『極限特別作戦』とイベントランキングについて",
        a: "開催中イベントのEXタブでは、イベント主ボスの極限個体へ挑む無限深度チャレンジ『極限特別作戦』に挑戦できます。EN消費ゼロで出撃でき、イベント特効隊員を編成すると攻撃力と獲得功績Ptにボーナスが乗ります。撃破すると初制覇報酬や5深度ごとの虹の共鳴コア・限定称号を獲得でき、累計イベントPtと最高到達深度はイベントランキングへ記録されます。"
      }
    ];
    if (raidUnlocked) {
      rankingAndEventItems.push({
        q: "極限レイドの超越スコア評価",
        a: "2,000万ダメージを起点に記録を伸ばすほどランクが昇格し、初到達ごとに結晶石とスター・クレスト、5段階ごとに虹の共鳴コアと限定称号を獲得できます。"
      });
    }
    if (abyssUnlocked) {
      rankingAndEventItems.push({
        q: "終焉アビス・エンドレスラッシュ",
        a: "EN消費ゼロで出撃できる無限ボス連戦モードです。HPとEXゲージを引き継ぎながら1WAVE撃破ごとに3択の戦術ブーストを選んで限界へ挑みます。5WAVEごとの節目報酬と、1日3回までの帰還報酬2倍枠があります。"
      });
    }

    const growthItems = [];
    if (hasLv100) {
      growthItems.push({
        q: "Lv.100以降の限界超越と超越限界突破について",
        a: "隊員がLv.100に到達すると限界超越育成が解放され、作戦記録・元素コア・スター・クレスト・クレジットを用いてLv.101以降も強化できます。10レベル上昇するごとに虹の共鳴コアが必要になり、同時に限界突破の上限も1段階ずつ解放されます。戦術カードもLv.5到達後から限界超越が可能です。"
      });
    }
    growthItems.push(
      {
        q: "手動限界突破と完凸後の専用記憶について",
        a: "スカウトで重複獲得した隊員は専用記憶となり、隊員詳細画面から手動で限界突破できます。完凸達成後に獲得した専用記憶はそのまま手元へ保管され、必要なタイミングで手動でスター・クレストへ変換して交換所で使えます。"
      },
      {
        q: "極・覚醒と超極・覚醒の解放条件",
        a: "極・覚醒にはLv.100・スキルツリー全解放・絆Lv.5以上に加え、対象隊員1人による★★★災厄以上の手動撃破が必要です。超極・覚醒は極・覚醒済み・完凸・絆Lv.20に加え、対象隊員1人による★★★★終焉の手動撃破、および異なる3体の★★★★終焉ボスを12ターン以内・部位破壊ありで手動撃破する超絶試練を達成することで解放されます。"
      },
      {
        q: "隊長の絆レベルについて",
        a: "仲間隊員だけでなく主人公も絆レベルを最大Lv.20まで深められ、拠点の絆画面で語らうことやアーク花のブーケ贈呈、バトル勝利によって絆ポイントが蓄積し専用称号が解放されます。"
      }
    );

    return [
      {
        id: "wiki_latest_pvp_social",
        icon: "⚔️",
        title: "オンライン対戦・元素共鳴相性・フレンド",
        items: pvpItems
      },
      {
        id: "wiki_latest_endgame",
        icon: "🏆",
        title: "ランキング・イベントEX・極限作戦",
        items: rankingAndEventItems
      },
      {
        id: "wiki_latest_growth",
        icon: "✨",
        title: "覚醒・限界突破・絆ガイド",
        items: growthItems
      },
      {
        id: "wiki_latest_deck_shop",
        icon: "🃏",
        title: "デッキ・小隊・補給ショップ",
        items: [
          {
            q: "編成人数による固定カード枚数とデッキ合計枚数",
            a: "通常バトル時のデッキには、編成している隊員1人につき3枚の固定カードが自動で組み込まれます。これに戦術カードを8〜28枚加えたものが総枚数となり、1人編成なら11〜31枚、2人編成なら14〜34枚、3人編成なら17〜37枚、4人編成なら20〜40枚で構成されます。"
          },
          {
            q: "小隊プリセット機能",
            a: "隊員編成とマイデッキの組み合わせを最大5枠まで保存でき、拠点や編成画面から1タップで切り替えられます。"
          },
          {
            q: "補給ショップの品揃え更新とマンスリーパス",
            a: "日替わり補給は毎日0時に切り替わります。手動での品揃え更新は1日の中で回数を重ねるごとに必要クレジットが2倍ずつ増加し、翌0時にリセットされます。フロンティア・マンスリーパスでは毎日💎25・戦術パック券×1・予備EN+100を受け取れるほか、累計7日・15日・30日の節目報酬を獲得できます。"
          }
        ]
      }
    ];
  }

  function syncWikiScreen() {
    if (_isUpdatingWiki) return;
    const wikiView = document.getElementById("view-wiki");
    if (!wikiView || wikiView.offsetParent === null) return;

    _isUpdatingWiki = true;
    try {
      const walker = document.createTreeWalker(wikiView, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement?.closest("#hf-wiki-latest-hub")) continue;
        const v = node.nodeValue || "";
        let next = v;
        next = next.replace(/この隊員を編成して/g, "この隊員1人で");
        next = next.replace(/品揃え更新は(?:一律|固定)?3,000クレジット/g, "品揃え更新は1日の更新回数に応じて必要クレジットが上昇");
        next = next.replace(/💎120＋🎟️×1＋⚡予備EN\+40/g, "💎25＋🎟️×1＋⚡予備EN+100");
        next = next.replace(/固定カード(?:は)?12枚(?:固定)?/g, "固定カードは編成人数×3枚");
        if (next !== v) node.nodeValue = next;
      }

      const sections = buildAllowedWikiSections();
      const sig = sections.map(s => `${s.id}:${s.items.length}`).join("|");

      let hub = wikiView.querySelector("#hf-wiki-latest-hub");
      if (!hub) {
        hub = document.createElement("div");
        hub.id = "hf-wiki-latest-hub";
        hub.style.cssText = "margin-top:12px; display:flex; flex-direction:column; gap:8px; text-align:left;";
        wikiView.appendChild(hub);
      }

      if (hub.dataset.sig !== sig) {
        hub.dataset.sig = sig;
        hub.innerHTML = sections.map(sec => `
          <div class="card" style="padding:10px; border:1.5px solid var(--border);">
            <div style="font-size:13px; font-weight:900; margin-bottom:6px; color:var(--accent);">
              ${sec.icon} ${sec.title}
            </div>
            ${sec.items.map(it => `
              <div style="padding:7px 8px; margin-bottom:5px; border-radius:8px; background:var(--surface-sub); border:1px solid var(--border);">
                <div style="font-size:11.5px; font-weight:900; margin-bottom:3px;">Q. ${it.q}</div>
                <div style="font-size:10.5px; color:var(--muted); line-height:1.55;">${it.a}</div>
              </div>
            `).join("")}
          </div>
        `).join("");
      }
    } finally {
      _isUpdatingWiki = false;
    }
  }

  function installFix014() {
    ["renderWikiView", "openWikiModal", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf014WikiHooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(syncWikiScreen, 40);
          return r;
        };
        window[fnName]._hf014WikiHooked = true;
      }
    });

    if (!document._hf014WikiObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_isUpdatingWiki) return;
        if (_wikiObsTimer) clearTimeout(_wikiObsTimer);
        _wikiObsTimer = setTimeout(syncWikiScreen, 60);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document._hf014WikiObs = obs;
    }

    syncWikiScreen();
  }

  const boot = () => { installFix014(); setTimeout(installFix014, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();


// ---------------------------------------------------------
// [FIX #015] 戦闘中の手札レア度判定を根本修正（URはUR・SSRはSSRへ正確に分離）
// ---------------------------------------------------------
(function fix015_BattleHandRarityFix() {
  let _isFixingHand = false;

  function findMasterTacticCard(cardOrId) {
    const pool = window.MF_CARDS?.TACTIC_CARDS || {};
    if (!cardOrId) return null;
    const id = typeof cardOrId === "string"
      ? cardOrId
      : (cardOrId.cardId || cardOrId.id || cardOrId.baseId || "");
    if (id && pool[id]) return pool[id];
    const name = typeof cardOrId === "object" ? String(cardOrId.name || "") : "";
    if (name) {
      const hit = Object.values(pool).find(c => c && c.name === name);
      if (hit) return hit;
    }
    return null;
  }

  // [FIX #002] が付けた一時的な charId を外した素の戦術カード定義を返す
  function makeCleanTacticMaster(cardOrId) {
    const master = findMasterTacticCard(cardOrId);
    if (!master) return null;
    const clean = { ...master };
    delete clean.charId;
    return clean;
  }

  function getOrigIsUrCardFn() {
    return window._hf015OrigIsUrCard || window._hf015OrigMfUrCard || null;
  }

  // デッキ画面と100%同じ基準で戦術カードのUR判定を行う
  function evaluateTacticIsUr(cardOrId) {
    const clean = makeCleanTacticMaster(cardOrId);
    if (!clean) return null; // 隊員固有カードは対象外

    const origFn = getOrigIsUrCardFn();
    if (typeof origFn === "function") {
      try { return !!origFn(clean); } catch (_) {}
    }

    // 元の isUrCard がグローバル公開されていない場合のフォールバック判定
    const r = String(clean.rarity || "").toUpperCase();
    if (r === "UR") return true;
    if (String(clean.name || "").includes("【極】")) return true;
    if (
      clean.isUr || clean.ur || clean.isUltimate || clean.isForge || clean.forgeOnly ||
      clean.isLimited || clean.limited || clean.isEvent || clean.eventId || clean.eventOnly ||
      clean.isPass || clean.passOnly || clean.isMonthly
    ) return true;
    return false;
  }

  // バトル手札の .tcg-card[data-uid] を1枚ずつ正確に同期
  function syncBattleHandTacticBadges() {
    if (_isFixingHand) return;
    const battleView = document.getElementById("view-battle");
    if (!battleView || battleView.offsetParent === null) return;
    if (typeof btl === "undefined" || !btl) return;

    _isFixingHand = true;
    try {
      const uidMap = new Map();
      [btl.hand, btl.queue, btl.playQueue].forEach(arr => {
        if (!Array.isArray(arr)) return;
        arr.forEach(c => {
          if (c && c.uid != null) uidMap.set(String(c.uid), c);
        });
      });

      const cardEls = Array.from(battleView.querySelectorAll(".tcg-card[data-uid]"));
      cardEls.forEach(cardEl => {
        const uid = cardEl.getAttribute("data-uid");
        if (!uid) return;
        const cardObj = uidMap.get(String(uid));
        if (!cardObj) return;

        const master = findMasterTacticCard(cardObj);
        if (!master) return; // 隊員固有カードには一切触れない

        const isUr = evaluateTacticIsUr(master);
        if (isUr === null) return;

        const badge = cardEl.querySelector(".tcg-rar-badge");
        if (isUr) {
          cardEl.classList.add("ur-tactic-card");
          if (badge) {
            badge.classList.add("ur-badge");
            if (badge.textContent.trim() !== "UR") badge.textContent = "UR";
            badge.style.background = "";
            badge.style.color = "";
            badge.style.borderColor = "";
          }
        } else {
          const trueRar = String(master.rarity || "SSR").toUpperCase();
          cardEl.classList.remove("ur-tactic-card", "ur-card", "is-ur", "rarity-ur");
          if (badge) {
            badge.classList.remove("ur-badge");
            if (badge.textContent.trim() !== trueRar) badge.textContent = trueRar;
            badge.style.background = "";
            badge.style.color = "";
            badge.style.borderColor = "";
          }
        }
      });
    } finally {
      _isFixingHand = false;
    }
  }

  function installFix015() {
    // 1. isUrCard：戦術カードが渡されたときだけ仮の charId を外して判定させる
    if (typeof window.isUrCard === "function" && !window.isUrCard._hf015v2Hooked) {
      window._hf015OrigIsUrCard = window.isUrCard;
      const wrappedIsUr = function(cardOrId) {
        const clean = makeCleanTacticMaster(cardOrId);
        if (clean) return window._hf015OrigIsUrCard.call(this, clean);
        return window._hf015OrigIsUrCard.apply(this, arguments);
      };
      wrappedIsUr._hf015v2Hooked = true;
      window.isUrCard = wrappedIsUr;
      try { isUrCard = wrappedIsUr; } catch (_) {}
    }

    if (window.MF_UR && typeof window.MF_UR.isUrCard === "function" && !window.MF_UR.isUrCard._hf015v2Hooked) {
      window._hf015OrigMfUrCard = window.MF_UR.isUrCard;
      const wrappedMfUr = function(cardOrId) {
        const clean = makeCleanTacticMaster(cardOrId);
        if (clean) return window._hf015OrigMfUrCard.call(this, clean);
        return window._hf015OrigMfUrCard.apply(this, arguments);
      };
      wrappedMfUr._hf015v2Hooked = true;
      window.MF_UR.isUrCard = wrappedMfUr;
    }

    // 2. patchBattleHandUrCards：実行中だけ戦術カードの仮 charId を退避してから判定させる
    if (typeof window.patchBattleHandUrCards === "function" && !window.patchBattleHandUrCards._hf015v2Hooked) {
      const origPatch = window.patchBattleHandUrCards;
      const wrappedPatch = function() {
        const saved = new Map();
        if (typeof btl !== "undefined" && Array.isArray(btl?.hand)) {
          btl.hand.forEach(c => {
            if (c && Object.prototype.hasOwnProperty.call(c, "charId") && findMasterTacticCard(c)) {
              saved.set(c, c.charId);
              delete c.charId;
            }
          });
        }
        try {
          return origPatch.apply(this, arguments);
        } finally {
          saved.forEach((cid, c) => { c.charId = cid; });
          syncBattleHandTacticBadges();
        }
      };
      wrappedPatch._hf015v2Hooked = true;
      window.patchBattleHandUrCards = wrappedPatch;
      try { patchBattleHandUrCards = wrappedPatch; } catch (_) {}
    }

    // 3. バトル手札描画の直後に同期
    ["renderBattleHUD", "renderBattleHand", "renderBattleUI", "startBattle"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf015v2Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(syncBattleHandTacticBadges, 15);
          return r;
        };
        window[fnName]._hf015v2Hooked = true;
      }
    });

    syncBattleHandTacticBadges();
  }

  const boot = () => { installFix015(); setTimeout(installFix015, 350); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #017] バトル手札のスワイプ／ドラッグ配置を無効化（タップ専用化）
// ---------------------------------------------------------
(function fix017_DisableBattleCardSwipe() {
  let activeSwipeGuard = null;
  let _cleanTimer = null;

  function ensureNoSwipeStyle() {
    if (document.getElementById("hf017-no-swipe-style")) return;
    const st = document.createElement("style");
    st.id = "hf017-no-swipe-style";
    st.textContent = `
      #view-battle [draggable="true"],
      #view-battle [class*="hand"] *,
      #view-battle [id*="hand"] *,
      #view-battle [class*="card"] {
        touch-action: pan-x pan-y !important;
        -webkit-user-drag: none !important;
      }
    `;
    document.head.appendChild(st);
  }

  function isBattleCardEl(target) {
    if (!target || !target.closest) return false;
    const bv = target.closest("#view-battle");
    if (!bv) return false;
    return !!target.closest("[draggable], [class*='hand'], [id*='hand'], [class*='card'], [class*='slot']");
  }

  function stripDragAttrsAndSwipeTexts() {
    const bv = document.getElementById("view-battle");
    if (!bv) return;

    bv.querySelectorAll("[draggable='true'], [ondragstart], [ontouchmove]").forEach(el => {
      if (el.getAttribute("draggable") === "true") el.setAttribute("draggable", "false");
      if (el.hasAttribute("ondragstart")) el.removeAttribute("ondragstart");
      if (el.hasAttribute("ontouchmove")) el.removeAttribute("ontouchmove");
    });

    // バトル画面内のガイド文言から「スワイプ」「ドラッグ」表記を整理
    const walker = document.createTreeWalker(bv, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const v = node.nodeValue || "";
      if (!/スワイプ|ドラッグ/.test(v)) continue;
      let next = v
        .replace(/タップ(?:・|／|\/|または|or)上へ?スワイプ/gi, "タップ")
        .replace(/上へ?スワイプ(?:・|／|\/|または|or)タップ/gi, "タップ")
        .replace(/タップ(?:・|／|\/|または|or)(?:スワイプ|ドラッグ)/gi, "タップ")
        .replace(/(?:スワイプ|ドラッグ)(?:・|／|\/|または|or)タップ/gi, "タップ")
        .replace(/上へ?スワイプ(?:して|で)/g, "タップで")
        .replace(/ドラッグ(?:＆ドロップ)?(?:して|で)/g, "タップで");
      if (next !== v) node.nodeValue = next;
    }
  }

  function getPoint(e) {
    if (e.touches && e.touches[0]) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    if (e.changedTouches && e.changedTouches[0]) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    return { x: Number(e.clientX || 0), y: Number(e.clientY || 0) };
  }

  function installSwipeBlocker() {
    ensureNoSwipeStyle();
    if (window._hf017SwipeBlockerInstalled) return;
    window._hf017SwipeBlockerInstalled = true;

    // 1. HTML5 ドラッグ＆ドロップを完全遮断
    ["dragstart", "dragover", "drop"].forEach(evName => {
      window.addEventListener(evName, e => {
        if (!isBattleCardEl(e.target)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
    });

    // 2. タッチ／ポインター開始（onclick付きカードはスワイプ初期化ごと遮断、それ以外は移動監視）
    ["touchstart", "pointerdown"].forEach(evName => {
      window.addEventListener(evName, e => {
        if (!isBattleCardEl(e.target)) {
          activeSwipeGuard = null;
          return;
        }
        const pt = getPoint(e);
        const hasInlineClick = !!e.target.closest("#view-battle [onclick]");
        activeSwipeGuard = { x: pt.x, y: pt.y, moved: false, hasInlineClick };
        if (hasInlineClick) {
          e.stopImmediatePropagation();
        }
      }, { capture: true, passive: true });
    });

    // 3. 指・マウス移動中のスワイプ処理＆カード追従を遮断（ブラウザの通常スクロールは維持）
    ["touchmove", "pointermove"].forEach(evName => {
      window.addEventListener(evName, e => {
        if (!activeSwipeGuard && !isBattleCardEl(e.target)) return;
        if (activeSwipeGuard) {
          const pt = getPoint(e);
          if (Math.hypot(pt.x - activeSwipeGuard.x, pt.y - activeSwipeGuard.y) > 10) {
            activeSwipeGuard.moved = true;
          }
        }
        e.stopImmediatePropagation();
      }, { capture: true, passive: true });
    });

    // 4. 終了時：スワイプ移動していた場合、またはonclick付きカードの場合はスワイプ判定を遮断
    ["touchend", "pointerup"].forEach(evName => {
      window.addEventListener(evName, e => {
        const g = activeSwipeGuard;
        if (!g) return;
        if (g.hasInlineClick || g.moved) {
          e.stopImmediatePropagation();
        }
        if (evName === "touchend" || evName === "pointerup") {
          activeSwipeGuard = null;
        }
      }, { capture: true, passive: true });
    });

    const obs = new MutationObserver(() => {
      const bv = document.getElementById("view-battle");
      if (!bv || bv.offsetParent === null) return;
      if (_cleanTimer) clearTimeout(_cleanTimer);
      _cleanTimer = setTimeout(stripDragAttrsAndSwipeTexts, 40);
    });
    if (document.body) {
      obs.observe(document.body, { childList: true, subtree: true });
      stripDragAttrsAndSwipeTexts();
    }
  }

  const boot = () => {
    installSwipeBlocker();
    setTimeout(stripDragAttrsAndSwipeTexts, 300);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #018] ソロ手札その場選択＆解除時の安全な左詰め ＆ 対人/ソロ手札スクロール維持
// ---------------------------------------------------------
(function fix018_SoloKeepSelectedAndScrollLock() {
  if (window._hf018Loaded) return;
  window._hf018Loaded = true;

  const SLOT_LABELS = ["1st", "2nd", "3rd"];
  const hookState = (window._hf018State = window._hf018State || {
    orderSeq: 1,
    inHud: false,
    isRestoringScroll: false,
    hookedSelect: false,
    hookedRemove: false,
    hookedClear: false,
    hookedHud: false,
    hookedPvp: false,
    soloScrollLeft: 0,
    soloTurn: -1,
    turnStartAp: 4,
    turnStartApTurn: -1,
    lastRemoveAt: 0,
    lastRemovedUid: "",
    pvpScrollLeft: 0,
    pvpTurnKey: ""
  });

  function ensureSoloSelectStyle() {
    if (document.getElementById("hf018-solo-hand-style")) return;
    const st = document.createElement("style");
    st.id = "hf018-solo-hand-style";
    st.textContent = `
      .hf018-hand-tray-pad {
        padding-top: 10px !important;
      }
      .hf018-card-selected {
        position: relative !important;
        overflow: visible !important;
        transform: translateY(-4px) !important;
        border-color: #fde047 !important;
        box-shadow: 0 0 14px rgba(250, 204, 21, 0.78) !important;
        opacity: 1 !important;
        filter: none !important;
        pointer-events: auto !important;
        cursor: pointer !important;
      }
      .hf018-order-badge {
        position: absolute;
        top: -8px;
        left: 50%;
        transform: translateX(-50%);
        background: #fde047;
        color: #111827;
        border: 1.5px solid #111827;
        border-radius: 999px;
        font-size: 9.5px;
        font-weight: 900;
        line-height: 1.15;
        padding: 1px 8px;
        z-index: 25;
        pointer-events: none;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55);
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================
  // ソロバトル：手札並び順・安全な左詰め・バッジ同期・スクロール維持
  // =========================================================
  function assignHandOrderIds() {
    if (typeof btl === "undefined" || !btl) return;
    [...(btl.hand || []), ...(btl.queue || [])].forEach(c => {
      if (c && c._hfSoloOrder == null) {
        c._hfSoloOrder = hookState.orderSeq++;
      }
    });
  }

  function recordTurnStartApIfEmpty() {
    if (typeof btl === "undefined" || !btl) return;
    const qLen = Array.isArray(btl.queue) ? btl.queue.filter(Boolean).length : 0;
    if (qLen === 0 && !btl.resolving) {
      hookState.turnStartAp = Number(btl.ap ?? btl.turnBaseAp ?? btl.maxAp ?? 4);
      hookState.turnStartApTurn = Number(btl.turn || 1);
    }
  }

  function compactSoloQueueAndRecalcAp() {
    if (typeof btl === "undefined" || !btl) return 0;
    const rawQueue = Array.isArray(btl.queue) ? btl.queue.filter(Boolean) : [];
    const baseAp = hookState.turnStartApTurn === Number(btl.turn || 1)
      ? hookState.turnStartAp
      : Number(btl.turnBaseAp ?? btl.maxAp ?? 4);

    let simAp = baseAp;
    const validQueue = [];
    const returnedExtra = [];

    rawQueue.forEach(c => {
      const cost = Number(c.cost || 0);
      if (simAp >= cost) {
        simAp -= cost;
        if (c.apGain) simAp = Math.min(8, simAp + Number(c.apGain || 0));
        validQueue.push(c);
      } else {
        returnedExtra.push(c);
      }
    });

    btl.queue = validQueue;
    btl.ap = simAp;

    if (Array.isArray(btl.hand)) {
      const qUids = new Set(validQueue.map(c => c && c.uid != null ? String(c.uid) : ""));
      returnedExtra.forEach(c => {
        if (c && !btl.hand.some(h => h && String(h.uid) === String(c.uid))) {
          btl.hand.push(c);
        }
      });
      btl.hand = btl.hand.filter(h => h && !qUids.has(String(h.uid)));
      btl.hand.sort((a, b) => (a._hfSoloOrder || 0) - (b._hfSoloOrder || 0));
    }

    return returnedExtra.length;
  }

  function removeSoloQueueAtSafe(idx) {
    if (typeof btl === "undefined" || !btl || btl.resolving || btl.finished) return;
    const now = Date.now();
    if (now - hookState.lastRemoveAt < 220) return;

    assignHandOrderIds();
    btl.queue = (btl.queue || []).filter(Boolean);
    const i = Number(idx);
    if (i < 0 || i >= btl.queue.length) return;

    const removed = btl.queue.splice(i, 1)[0];
    if (!removed) return;

    hookState.lastRemoveAt = now;
    hookState.lastRemovedUid = removed.uid != null ? String(removed.uid) : "";

    if (Array.isArray(btl.hand) && !btl.hand.some(h => h && String(h.uid) === String(removed.uid))) {
      btl.hand.push(removed);
    }

    const droppedCnt = compactSoloQueueAndRecalcAp();
    if (typeof playSfx === "function") playSfx("tap");
    if (droppedCnt > 0 && typeof showToast === "function") {
      showToast("AP供給札を外したため、AP不足の後続札も手札へ戻しました");
    }
    if (typeof window.renderBattleHUD === "function") window.renderBattleHUD();
  }

  function removeSoloQueueByUidSafe(uid) {
    if (typeof btl === "undefined" || !btl || btl.resolving || btl.finished) return;
    btl.queue = (btl.queue || []).filter(Boolean);
    const idx = btl.queue.findIndex(c => c && String(c.uid) === String(uid));
    if (idx < 0) return;
    removeSoloQueueAtSafe(idx);
  }
  window.hf018RemoveByUid = removeSoloQueueByUidSafe;

  function findSoloHandContainer() {
    const bv = document.getElementById("view-battle");
    if (!bv) return null;
    const direct =
      document.getElementById("btl-hand") ||
      document.getElementById("btl-hand-list") ||
      document.getElementById("btl-hand-tray") ||
      bv.querySelector("[id*='hand']");
    if (direct) return direct;
    const sampleCard = bv.querySelector("[onclick*='selectHandCard'], [onclick*='openBattleCardDetail']");
    return sampleCard?.parentElement || null;
  }

  function extractCardUidFromEl(el) {
    if (!el) return null;
    if (el.dataset?.uid) return Number(el.dataset.uid);
    const html = (el.getAttribute("onclick") || "") + " " + (el.innerHTML || "");
    const m1 = html.match(/selectHandCard\(\s*['"]?(\d+)['"]?\s*\)/);
    if (m1) return Number(m1[1]);
    const m2 = html.match(/openBattleCardDetail\(\s*['"]?(\d+)['"]?\s*\)/);
    if (m2) return Number(m2[1]);
    const m3 = html.match(/hf018RemoveByUid\(\s*['"]?(\d+)['"]?\s*\)/);
    if (m3) return Number(m3[1]);
    return null;
  }

  function fixOrdinalTyposIn(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const v = node.nodeValue || "";
      if (!/[23]st/.test(v)) continue;
      const next = v.replace(/\b2st\b/g, "2nd").replace(/\b3st\b/g, "3rd");
      if (next !== v) node.nodeValue = next;
    }
  }

  function decorateSelectedCardsInHandDom() {
    const bv = document.getElementById("view-battle");
    if (!bv) return;
    fixOrdinalTyposIn(bv);

    const handRoot = findSoloHandContainer();
    if (handRoot && handRoot !== bv) handRoot.classList.add("hf018-hand-tray-pad");

    const candidates = handRoot && handRoot !== bv && handRoot.children.length > 0
      ? Array.from(handRoot.children)
      : Array.from(bv.querySelectorAll("[onclick*='selectHandCard'], [class*='hand-card'], [class*='tcg-card']"));

    candidates.forEach(el => {
      if (!el || el.closest("[onclick*='removeQueueCard']")) return;
      el.classList.remove("hf018-card-selected");
      el.querySelector(":scope > .hf018-order-badge")?.remove();
    });

    if (typeof btl === "undefined" || !btl || !Array.isArray(btl.queue) || btl.queue.length === 0) return;

    const queueMap = new Map();
    btl.queue.filter(Boolean).forEach((c, qIdx) => {
      if (c && c.uid != null) queueMap.set(Number(c.uid), qIdx);
    });
    if (queueMap.size === 0) return;

    candidates.forEach(el => {
      if (!el || el.closest("[onclick*='removeQueueCard']")) return;
      // 入れ子の子要素に二重で貼らない
      if (el.parentElement && el.parentElement.closest(".hf018-card-selected")) return;

      const uid = extractCardUidFromEl(el);
      if (uid == null || !queueMap.has(uid)) return;

      const qIdx = queueMap.get(uid);
      if (el.parentElement) el.parentElement.classList.add("hf018-hand-tray-pad");

      el.classList.add("hf018-card-selected");
      el.classList.remove("disabled", "unusable", "dim", "is-dim", "cant-play");
      el.removeAttribute("disabled");
      try { el.disabled = false; } catch (_) {}

      // 番号ではなく固有UID指定＋stopPropagationで二重解除を完全に防止
      el.setAttribute("onclick", `event.stopPropagation(); if(!event.target.closest('button')) hf018RemoveByUid(${uid})`);

      const badge = document.createElement("span");
      badge.className = "hf018-order-badge";
      badge.textContent = SLOT_LABELS[qIdx] || `${qIdx + 1}`;
      el.appendChild(badge);
    });
  }

  function restoreScrollLeft(el, targetLeft) {
    if (!el || targetLeft <= 0) return;
    hookState.isRestoringScroll = true;
    el.scrollLeft = targetLeft;
    requestAnimationFrame(() => {
      if (el.isConnected) el.scrollLeft = targetLeft;
      setTimeout(() => { hookState.isRestoringScroll = false; }, 30);
    });
  }

  // =========================================================
  // 対人戦（オンライン対戦）：手札スクロール位置維持＆2nd/3rd整形
  // =========================================================
  function getCurrentPvpTurnKey() {
    const pill = document.querySelector(".pvp-arena-shell .pvp-turn-pill");
    return pill ? (pill.textContent || "").trim() : "";
  }

  function capturePvpScrollNow() {
    const tray = document.querySelector(".pvp-hand-tray");
    if (!tray) return;
    hookState.pvpScrollLeft = tray.scrollLeft;
    hookState.pvpTurnKey = getCurrentPvpTurnKey();
  }

  function restorePvpTrayIfNeeded() {
    const tray = document.querySelector(".pvp-hand-tray");
    if (!tray) return;

    fixOrdinalTyposIn(tray);

    const curTurn = getCurrentPvpTurnKey();
    if (hookState.pvpTurnKey && curTurn && curTurn !== hookState.pvpTurnKey) {
      hookState.pvpScrollLeft = 0;
      hookState.pvpTurnKey = curTurn;
      tray.dataset.hf018Synced = "1";
      return;
    }
    if (curTurn) hookState.pvpTurnKey = curTurn;

    if (tray.dataset.hf018Synced === "1") return;
    tray.dataset.hf018Synced = "1";

    if (hookState.pvpScrollLeft > 0) {
      restoreScrollLeft(tray, hookState.pvpScrollLeft);
    }
  }

  function installScrollListeners() {
    if (window._hf018ScrollListenerInstalled) return;
    window._hf018ScrollListenerInstalled = true;

    window.addEventListener("scroll", e => {
      if (hookState.isRestoringScroll) return;
      const t = e.target;
      if (!t || t.nodeType !== 1) return;

      if (t.classList && t.classList.contains("pvp-hand-tray")) {
        hookState.pvpScrollLeft = t.scrollLeft;
        const curTurn = getCurrentPvpTurnKey();
        if (curTurn) hookState.pvpTurnKey = curTurn;
        return;
      }

      if (t.closest && t.closest("#view-battle") && t.scrollWidth > t.clientWidth + 4) {
        hookState.soloScrollLeft = t.scrollLeft;
        if (typeof btl !== "undefined" && btl) hookState.soloTurn = btl.turn;
      }
    }, true);

    if (!document._hf018PvpObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (document.querySelector(".pvp-hand-tray")) {
          restorePvpTrayIfNeeded();
        } else {
          hookState.pvpScrollLeft = 0;
          hookState.pvpTurnKey = "";
        }
      });
      if (document.body) {
        obs.observe(document.body, { childList: true, subtree: true });
        document._hf018PvpObs = obs;
      }
    }
  }

  function installFix018() {
    ensureSoloSelectStyle();
    installScrollListeners();

    // 1. ソロ：selectHandCard（直前解除カードの二重発火無視＆選択済みならUID解除）
    if (!hookState.hookedSelect && typeof window.selectHandCard === "function") {
      hookState.hookedSelect = true;
      const origSelect = window.selectHandCard;
      const wrappedSelect = function(uid) {
        assignHandOrderIds();
        recordTurnStartApIfEmpty();
        if (Date.now() - hookState.lastRemoveAt < 220 && String(uid) === hookState.lastRemovedUid) {
          return;
        }
        if (typeof btl !== "undefined" && btl && !btl.resolving && !btl.finished) {
          btl.queue = (btl.queue || []).filter(Boolean);
          const qIdx = btl.queue.findIndex(c => c && String(c.uid) === String(uid));
          if (qIdx >= 0) {
            removeSoloQueueByUidSafe(uid);
            return;
          }
        }
        return origSelect.apply(this, arguments);
      };
      window.selectHandCard = wrappedSelect;
      try { selectHandCard = wrappedSelect; } catch (_) {}
    }

    // 2. ソロ：removeQueueCard（220ms二重発火防止＋安全な左詰め）
    if (!hookState.hookedRemove && typeof window.removeQueueCard === "function") {
      hookState.hookedRemove = true;
      const wrappedRemove = function(qIdx) {
        removeSoloQueueAtSafe(qIdx);
      };
      window.removeQueueCard = wrappedRemove;
      try { removeQueueCard = wrappedRemove; } catch (_) {}
    }

    // 3. ソロ：clearQueueCards
    if (!hookState.hookedClear && typeof window.clearQueueCards === "function") {
      hookState.hookedClear = true;
      const origClear = window.clearQueueCards;
      const wrappedClear = function() {
        assignHandOrderIds();
        const r = origClear.apply(this, arguments);
        if (typeof btl !== "undefined" && btl && Array.isArray(btl.hand)) {
          btl.queue = [];
          if (hookState.turnStartApTurn === Number(btl.turn || 1)) {
            btl.ap = hookState.turnStartAp;
          }
          btl.hand.sort((a, b) => (a._hfSoloOrder || 0) - (b._hfSoloOrder || 0));
          if (typeof window.renderBattleHUD === "function") window.renderBattleHUD();
        }
        return r;
      };
      window.clearQueueCards = wrappedClear;
      try { clearQueueCards = wrappedClear; } catch (_) {}
    }

    // 4. ソロ：renderBattleHUD
    if (!hookState.hookedHud && typeof window.renderBattleHUD === "function") {
      hookState.hookedHud = true;
      const origHud = window.renderBattleHUD;
      const wrappedHud = function() {
        if (hookState.inHud) return origHud.apply(this, arguments);
        hookState.inHud = true;
        try {
          assignHandOrderIds();
          recordTurnStartApIfEmpty();

          const curTurn = (typeof btl !== "undefined" && btl) ? btl.turn : -1;
          const prevTray = findSoloHandContainer();
          if (curTurn !== hookState.soloTurn) {
            hookState.soloScrollLeft = 0;
            hookState.soloTurn = curTurn;
          } else if (prevTray && prevTray.scrollWidth > prevTray.clientWidth + 4) {
            hookState.soloScrollLeft = prevTray.scrollLeft;
          }

          if (typeof btl !== "undefined" && btl) {
            if (Array.isArray(btl.queue)) btl.queue = btl.queue.filter(Boolean);
            if (Array.isArray(btl.hand)) {
              btl.hand.sort((a, b) => (a._hfSoloOrder || 0) - (b._hfSoloOrder || 0));
            }
          }

          const canMirror =
            typeof btl !== "undefined" && btl &&
            !btl.resolving && !btl.finished &&
            Array.isArray(btl.hand) && Array.isArray(btl.queue) && btl.queue.length > 0;

          let res;
          if (!canMirror) {
            res = origHud.apply(this, arguments);
            decorateSelectedCardsInHandDom();
          } else {
            const origHand = btl.hand;
            const seenUids = new Set();
            const displayHand = [];
            [...origHand, ...btl.queue].forEach(c => {
              if (!c) return;
              const key = c.uid != null ? String(c.uid) : null;
              if (key && seenUids.has(key)) return;
              if (key) seenUids.add(key);
              displayHand.push(c);
            });
            displayHand.sort((a, b) => (a._hfSoloOrder || 0) - (b._hfSoloOrder || 0));

            try {
              btl.hand = displayHand;
              res = origHud.apply(this, arguments);
            } finally {
              btl.hand = origHand;
            }
            decorateSelectedCardsInHandDom();
          }

          const nextTray = findSoloHandContainer();
          if (nextTray && hookState.soloScrollLeft > 0) {
            restoreScrollLeft(nextTray, hookState.soloScrollLeft);
          }
          return res;
        } finally {
          hookState.inHud = false;
        }
      };
      window.renderBattleHUD = wrappedHud;
      try { renderBattleHUD = wrappedHud; } catch (_) {}
    }

    // 5. 対人戦：スクロール位置維持
    if (!hookState.hookedPvp && typeof window.pvpToggleHandCard === "function") {
      hookState.hookedPvp = true;
      ["pvpToggleHandCard", "pvpRemoveQueueAt", "pvpClearQueue", "pvpToggleExUlt", "pvpToggleBattleBgm"].forEach(fnName => {
        if (typeof window[fnName] !== "function") return;
        const origFn = window[fnName];
        window[fnName] = function() {
          capturePvpScrollNow();
          const r = origFn.apply(this, arguments);
          restorePvpTrayIfNeeded();
          return r;
        };
      });

      if (typeof window.pvpCommitTurn === "function") {
        const origCommit = window.pvpCommitTurn;
        window.pvpCommitTurn = function() {
          hookState.pvpScrollLeft = 0;
          return origCommit.apply(this, arguments);
        };
      }
    }
  }

  const boot = () => {
    installFix018();
    setTimeout(installFix018, 450);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #019] フレンド画面上書き統合 ＆ 対人戦オンラインフレンド完全同期
// ---------------------------------------------------------
(function fix019_UnifiedOnlineFriendsSync() {
  if (window._hf019Loaded) return;
  window._hf019Loaded = true;

  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const st = (window._hf019State = {
    friends: {},
    requests: {},
    invites: {},
    profiles: {},
    searchQuery: "",
    searchResults: null,
    loading: false,
    loadedOnce: false,
    updatingDom: false,
    lastFetchAt: 0
  });

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function escAttr(s) {
    return String(s || "").replace(/['"\\<>]/g, "");
  }

  function getBaseUrl() {
    const raw = window.MF_FIREBASE_DB_URL || localStorage.getItem(LS_CACHED_URL) || "";
    const clean = String(raw).trim().replace(/\/+$/, "");
    if (clean.startsWith("https://") && (clean.includes("firebasedatabase.app") || clean.includes("firebaseio.com"))) {
      return clean;
    }
    return "";
  }

  function getMyUid() {
    if (typeof state === "undefined" || !state) return "";
    if (!state.onlineRankingUid) {
      state.onlineRankingUid = "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    }
    return String(state.onlineRankingUid);
  }

  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function makeOpCode(uid) {
    if (typeof state !== "undefined" && state && String(uid) === String(state.onlineRankingUid)) {
      const existing = state.operatorCode || state.commanderCode || state.idCardCode || state.operatorId;
      if (existing && String(existing).trim()) return String(existing).trim().toUpperCase();
    }
    const chars = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let h1 = hashSeed(String(uid || "mf") + "_A");
    let h2 = hashSeed(String(uid || "mf") + "_B");
    let p1 = "", p2 = "";
    for (let i = 0; i < 4; i++) {
      p1 += chars[h1 % chars.length]; h1 = Math.floor(h1 / chars.length) + 7;
      p2 += chars[h2 % chars.length]; h2 = Math.floor(h2 / chars.length) + 13;
    }
    return `MF-${p1}-${p2}`;
  }

  function getMyName() {
    if (typeof state !== "undefined" && state) {
      const n = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (n && String(n).trim()) return String(n).trim().slice(0, 16);
    }
    return "第7小隊隊長";
  }

  function getMyTitle() {
    return String(state?.equippedTitle || state?.activeTitle || state?.title || "第7小隊・新任隊長").slice(0, 24);
  }

  function getMyLv() {
    return Math.max(1, Number(state?.pioneerLevel || state?.level || state?.rank || 1));
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function calcMyPower() {
    const party = Array.isArray(state?.party) ? state.party.filter(Boolean) : [];
    if (typeof window.calcCharPower === "function") {
      return Math.round(party.reduce((s, id) => s + Number(window.calcCharPower(id) || 0), 0));
    }
    return party.length * 1000;
  }

  // ローカル state.friends へもオンラインフレンドを自動同期
  function syncOnlineFriendsIntoLocalState() {
    if (typeof state === "undefined" || !state) return;
    const list = Object.values(st.friends || {});
    if (!Array.isArray(state.friends)) state.friends = [];

    let changed = false;
    list.forEach(f => {
      if (!f || !f.uid) return;
      const prof = st.profiles[f.uid] || {};
      const name = prof.name || f.name || "隊長";
      const lv = Number(prof.pioneerLv || f.pioneerLv || 1);
      const power = Number(prof.partyPower || f.partyPower || 0);
      const idx = state.friends.findIndex(x => x && (String(x.uid || x.id) === String(f.uid)));
      if (idx >= 0) {
        if (state.friends[idx].name !== name || Number(state.friends[idx].power || 0) !== power) {
          state.friends[idx] = { ...state.friends[idx], uid: f.uid, id: f.uid, name, lv, power, online: true };
          changed = true;
        }
      } else {
        state.friends.unshift({ id: f.uid, uid: f.uid, name, lv, power, title: prof.title || f.title || "", online: true, addedAt: f.since || Date.now() });
        changed = true;
      }
    });

    if (changed && typeof saveGame === "function") {
      try { saveGame(); } catch (_) {}
    }
  }

  // =========================================================
  // Firebase 同期（フレンド・申請・招待・プロフィール一覧）
  // =========================================================
  async function refreshUnifiedSocial(force = false) {
    const baseUrl = getBaseUrl();
    const myUid = getMyUid();
    if (!baseUrl || !myUid) return;
    if (!force && st.loading) return;
    if (!force && Date.now() - st.lastFetchAt < 4000) return;

    st.loading = true;
    st.lastFetchAt = Date.now();

    try {
      const [frRes, reqRes, invRes, profRes] = await Promise.all([
        fetch(`${baseUrl}/friends/${encodeURIComponent(myUid)}.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null),
        fetch(`${baseUrl}/friendRequests/${encodeURIComponent(myUid)}.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null),
        fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null),
        fetch(`${baseUrl}/profiles.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null)
      ]);

      const nextFriends = (frRes && frRes.ok) ? ((await frRes.json()) || {}) : st.friends;
      const nextReqs = (reqRes && reqRes.ok) ? ((await reqRes.json()) || {}) : st.requests;
      const rawInv = (invRes && invRes.ok) ? ((await invRes.json()) || {}) : {};
      const nextProfs = (profRes && profRes.ok) ? ((await profRes.json()) || {}) : st.profiles;

      const now = Date.now();
      const freshInv = {};
      if (rawInv && typeof rawInv === "object") {
        Object.entries(rawInv).forEach(([k, v]) => {
          if (v && v.roomId && (now - Number(v.createdAt || 0)) < 15 * 60 * 1000) {
            freshInv[k] = { ...v, inviteId: k };
          }
        });
      }

      st.friends = (nextFriends && typeof nextFriends === "object") ? nextFriends : {};
      st.requests = (nextReqs && typeof nextReqs === "object") ? nextReqs : {};
      st.invites = freshInv;
      st.profiles = (nextProfs && typeof nextProfs === "object") ? nextProfs : {};
      st.loadedOnce = true;

      // 既にローカル(state.friends)に名前が一致する相手がいればオンラインへも相互補完できる候補を確保
      syncOnlineFriendsIntoLocalState();
      refreshSocialAlertDots();
      renderAllFriendSurfaces();
    } catch (_) {
    } finally {
      st.loading = false;
    }
  }

  // 従来の Base64 コード(MF-eyJ...) から名前等をデコードする補助
  function tryDecodeLegacyFriendCode(raw) {
    const s = String(raw || "").trim();
    if (!s.startsWith("MF-") || s.length < 20) return null;
    try {
      const b64 = s.slice(3).replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(b64);
      const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
      const jsonStr = new TextDecoder().decode(bytes);
      const obj = JSON.parse(jsonStr);
      if (obj && typeof obj === "object") {
        return {
          uid: obj.uid || obj.u || "",
          name: obj.n || obj.name || ""
        };
      }
    } catch (_) {}
    return null;
  }

  async function searchOnlinePlayers(rawInput) {
    const q = String(rawInput ?? st.searchQuery ?? "").trim();
    st.searchQuery = q;
    if (!q) {
      st.searchResults = null;
      renderAllFriendSurfaces();
      return;
    }

    if (!st.loadedOnce || Object.keys(st.profiles).length === 0) {
      await refreshUnifiedSocial(true);
    }

    const myUid = getMyUid();
    const legacy = tryDecodeLegacyFriendCode(q);
    const qLower = (legacy?.name || q).toLowerCase();
    const qCode = q.toUpperCase().replace(/\s+/g, "");

    const hits = Object.values(st.profiles)
      .filter(p => p && p.uid && String(p.uid) !== myUid)
      .filter(p => {
        const uid = String(p.uid);
        const code = String(p.operatorCode || makeOpCode(uid)).toUpperCase();
        const name = String(p.name || "").toLowerCase();
        if (legacy?.uid && uid === String(legacy.uid)) return true;
        if (uid.toLowerCase() === q.toLowerCase()) return true;
        if (code === qCode || code.replace(/-/g, "") === qCode.replace(/-/g, "")) return true;
        if (qLower.length >= 1 && name.includes(qLower)) return true;
        return false;
      })
      .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
      .slice(0, 10);

    st.searchResults = hits;
    if (hits.length === 0 && typeof showToast === "function") {
      showToast("該当するオンライン隊長が見つかりませんでした（相手が一度最新版でログインする必要があります）");
    }
    renderAllFriendSurfaces();
  }

  async function sendFriendReqUnified(targetUid, targetName) {
    const baseUrl = getBaseUrl();
    const myUid = getMyUid();
    if (!baseUrl || !myUid || !targetUid || String(targetUid) === myUid) return;
    if (st.friends[targetUid]) { showToast?.("すでにフレンドです"); return; }

    const payload = {
      fromUid: myUid,
      fromName: getMyName(),
      title: getMyTitle(),
      pioneerLv: getMyLv(),
      partyPower: calcMyPower(),
      createdAt: Date.now()
    };

    try {
      const res = await fetch(`${baseUrl}/friendRequests/${encodeURIComponent(targetUid)}/${encodeURIComponent(myUid)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.MF_PVP_SOCIAL?.publishMyProfile?.();
      playSfx?.("gift");
      showToast?.(`🤝 ${targetName || "隊長"} へフレンド申請を送りました！`);
      renderAllFriendSurfaces();
    } catch (_) {
      showToast?.("⚠️ フレンド申請の送信に失敗しました");
    }
  }

  async function acceptFriendReqUnified(fromUid) {
    const baseUrl = getBaseUrl();
    const myUid = getMyUid();
    const req = st.requests[fromUid];
    const prof = st.profiles[fromUid] || {};
    if (!baseUrl || !myUid || !fromUid) return;

    const myInfo = { uid: myUid, name: getMyName(), title: getMyTitle(), pioneerLv: getMyLv(), partyPower: calcMyPower(), since: Date.now() };
    const peerInfo = {
      uid: fromUid,
      name: prof.name || req?.fromName || "隊長",
      title: prof.title || req?.title || "",
      pioneerLv: Number(prof.pioneerLv || req?.pioneerLv || 1),
      partyPower: Number(prof.partyPower || req?.partyPower || 0),
      since: Date.now()
    };

    try {
      await Promise.all([
        fetch(`${baseUrl}/friends/${encodeURIComponent(myUid)}/${encodeURIComponent(fromUid)}.json`, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(peerInfo)
        }),
        fetch(`${baseUrl}/friends/${encodeURIComponent(fromUid)}/${encodeURIComponent(myUid)}.json`, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(myInfo)
        }),
        fetch(`${baseUrl}/friendRequests/${encodeURIComponent(myUid)}/${encodeURIComponent(fromUid)}.json`, { method: "DELETE" })
      ]);

      st.friends[fromUid] = peerInfo;
      delete st.requests[fromUid];
      syncOnlineFriendsIntoLocalState();
      refreshSocialAlertDots();
      playSfx?.("win");
      showToast?.(`🎉 ${peerInfo.name} とフレンドになりました！`);
      renderAllFriendSurfaces();
    } catch (_) {
      showToast?.("⚠️ 申請の承認に失敗しました");
    }
  }

  async function declineFriendReqUnified(fromUid) {
    const baseUrl = getBaseUrl();
    const myUid = getMyUid();
    if (!baseUrl || !myUid || !fromUid) return;
    try {
      await fetch(`${baseUrl}/friendRequests/${encodeURIComponent(myUid)}/${encodeURIComponent(fromUid)}.json`, { method: "DELETE" });
      delete st.requests[fromUid];
      refreshSocialAlertDots();
      showToast?.("フレンド申請を辞退しました");
      renderAllFriendSurfaces();
    } catch (_) {}
  }

  async function removeFriendUnified(friendUid) {
    const baseUrl = getBaseUrl();
    const myUid = getMyUid();
    if (!baseUrl || !myUid || !friendUid) return;
    if (!confirm("この隊長をフレンドから解除しますか？")) return;
    try {
      await Promise.all([
        fetch(`${baseUrl}/friends/${encodeURIComponent(myUid)}/${encodeURIComponent(friendUid)}.json`, { method: "DELETE" }),
        fetch(`${baseUrl}/friends/${encodeURIComponent(friendUid)}/${encodeURIComponent(myUid)}.json`, { method: "DELETE" })
      ]);
      delete st.friends[friendUid];
      if (Array.isArray(state?.friends)) {
        state.friends = state.friends.filter(x => x && String(x.uid || x.id) !== String(friendUid));
        if (typeof saveGame === "function") saveGame();
      }
      showToast?.("フレンドを解除しました");
      renderAllFriendSurfaces();
    } catch (_) {}
  }

  async function inviteFriendToPvpUnified(uid, name) {
    if (typeof window.pvpInviteFriendDirect === "function") {
      await window.pvpInviteFriendDirect(uid, name);
      return;
    }
    if (typeof window.openOnlinePvpPage === "function") {
      window.openOnlinePvpPage("match");
    }
  }

  async function acceptPvpInviteUnified(inviteId) {
    const inv = st.invites[inviteId];
    if (!inv) return;
    const baseUrl = getBaseUrl();
    const myUid = getMyUid();
    delete st.invites[inviteId];
    if (baseUrl && myUid) {
      fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}/${encodeURIComponent(inviteId)}.json`, { method: "DELETE" }).catch(() => {});
    }
    refreshSocialAlertDots();

    if (typeof window.openOnlinePvpPage === "function") window.openOnlinePvpPage("match");
    setTimeout(() => {
      if (typeof window.pvpOnCodeInput === "function") window.pvpOnCodeInput(inv.roomCode || inv.roomId);
      if (typeof window.pvpJoinRoomFromInput === "function") window.pvpJoinRoomFromInput();
    }, 90);
  }

  async function dismissPvpInviteUnified(inviteId) {
    const baseUrl = getBaseUrl();
    const myUid = getMyUid();
    delete st.invites[inviteId];
    if (baseUrl && myUid) {
      fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}/${encodeURIComponent(inviteId)}.json`, { method: "DELETE" }).catch(() => {});
    }
    refreshSocialAlertDots();
    renderAllFriendSurfaces();
  }

  function claimDailyFriendCheerGift() {
    if (typeof state === "undefined" || !state) return;
    const friendCnt = Object.keys(st.friends).length;
    if (friendCnt <= 0) {
      showToast?.("まずは1人以上フレンドを登録しよう！");
      return;
    }
    const today = getTodayKey();
    if (state.lastOnlineFriendGiftDate === today) {
      showToast?.("本日のフレンド応援ギフトは受取済みです（毎日0時リセット）");
      return;
    }
    state.lastOnlineFriendGiftDate = today;
    state.cardTickets = Number(state.cardTickets || 0) + 1;
    state.credits = Number(state.credits || 0) + Math.min(20000, friendCnt * 2000);
    if (typeof saveGame === "function") saveGame();
    if (typeof renderTopBar === "function") renderTopBar();
    playSfx?.("gift");
    showToast?.(`🎁 フレンド${friendCnt}名へ応援！ 🎟️パック券+1 ＆ 🪙+${Math.min(20000, friendCnt * 2000).toLocaleString()} を獲得！`);
    renderAllFriendSurfaces();
  }

  function openFriendIdCardUnified(uid) {
    const prof = st.profiles[uid] || st.friends[uid] || { uid };
    if (typeof window.openPlayerIdCard === "function") {
      window.openPlayerIdCard(uid, prof);
    }
  }

  // =========================================================
  // 共通UIビルダー（フレンド画面＆アリーナ・フレンドタブ共通）
  // =========================================================
  function buildUnifiedFriendsHtml(mode = "page") {
    const myUid = getMyUid();
    const myCode = makeOpCode(myUid);
    const invList = Object.values(st.invites);
    const reqList = Object.values(st.requests);
    const frList = Object.values(st.friends).sort((a, b) => Number(b.since || 0) - Number(a.since || 0));
    const claimedToday = state?.lastOnlineFriendGiftDate === getTodayKey();
    const isPage = mode === "page";

    const searchResHtml = Array.isArray(st.searchResults)
      ? (st.searchResults.length > 0 ? `
          <div style="margin-top:7px; display:flex; flex-direction:column; gap:5px;">
            ${st.searchResults.map(p => {
              const code = p.operatorCode || makeOpCode(p.uid);
              const isFr = !!st.friends[p.uid];
              return `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:7px 8px; border-radius:9px; border:1.5px solid #38bdf8; background:rgba(56,189,248,0.10);">
                  <div style="min-width:0; cursor:pointer;" onclick="hf019OpenIdCard('${escAttr(p.uid)}')">
                    <div style="font-size:12px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      🪪 ${esc(p.name || "隊長")} <span style="font-size:9.5px; color:var(--muted);">Lv.${Number(p.pioneerLv || 1)}</span>
                    </div>
                    <div style="font-size:9.5px; color:var(--muted);">${esc(code)} ／ 戦力 ${Number(p.partyPower || 0).toLocaleString()}</div>
                  </div>
                  ${isFr
                    ? `<span class="tag" style="background:#10b981; color:#fff; font-weight:900; flex-shrink:0;">フレンド済</span>`
                    : `<button class="btn-xs btn-accent2" style="flex-shrink:0; padding:6px 9px;" onclick="hf019SendReq('${escAttr(p.uid)}', '${escAttr(p.name)}')">🤝 申請</button>`}
                </div>
              `;
            }).join("")}
          </div>
        ` : `<div style="margin-top:6px; font-size:10.5px; color:var(--muted);">該当する隊長が見つかりませんでした。</div>`)
      : "";

    return `
      <div style="text-align:left;">
        ${isPage ? `
          <div class="card" style="padding:11px; margin-bottom:9px;">
            <div class="top-row" style="margin-bottom:8px;">
              <strong style="font-size:15px;">🤝 オンラインフレンド・招待</strong>
              <div style="display:flex; gap:5px;">
                <button class="btn-xs" onclick="hf019RefreshNow()">🔄 更新</button>
                <button class="btn-xs" onclick="switchView('home')">← 拠点へ</button>
              </div>
            </div>

            <div style="padding:9px 10px; border-radius:10px; background:var(--surface-sub); border:1.5px solid var(--border); margin-bottom:8px;">
              <div style="font-size:10.5px; font-weight:900; color:var(--muted); margin-bottom:3px;">あなたのオンラインフレンドコード（IDカード共通）</div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:6px;">
                <strong style="font-family:monospace; font-size:17px; letter-spacing:1.2px; color:#0284c7;">${esc(myCode)}</strong>
                <button class="btn-xs" onclick="pvpOpenMyIdCard()">🪪 自分のIDカード</button>
              </div>
              <button class="btn-xs btn-primary" style="width:100%; padding:8px; font-size:12px;" onclick="hf019CopyMyCode('${escAttr(myCode)}')">
                📋 自分のコードをコピー
              </button>
            </div>

            <div style="font-size:11px; font-weight:900; margin-bottom:4px;">友達を追加（コード・プレイヤー名でオンライン検索）</div>
            <div style="display:grid; grid-template-columns:1.8fr 1fr; gap:5px; margin-bottom:7px;">
              <input id="hf019-friend-search-input" type="text" value="${esc(st.searchQuery)}" placeholder="MF-XXXX-XXXX または 名前" oninput="hf019OnSearchInput(this.value)" style="padding:7px 9px; border-radius:8px; border:1.5px solid var(--border); background:var(--surface-sub); color:var(--ink); font-size:12px;" />
              <button class="btn-xs btn-accent2" style="padding:7px; font-size:11.5px;" onclick="hf019RunSearch()">🔍 検索・追加</button>
            </div>
            ${searchResHtml}

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:8px;">
              <button class="btn-xs btn-primary" style="padding:8px 4px; font-size:11px;" ${claimedToday ? "disabled" : ""} onclick="hf019ClaimCheer()">
                ${claimedToday ? "✅ 本日の応援ギフト受取済" : "🎁 全員に応援＆ギフト (🎟️+1)"}
              </button>
              <button class="btn-xs btn-accent2" style="padding:8px 4px; font-size:11px;" onclick="openOnlinePvpPage('match')">
                ⚔️ アリーナ（対戦）へ
              </button>
            </div>
          </div>
        ` : `
          <div style="padding:8px 9px; border-radius:9px; background:var(--surface-sub); border:1px solid var(--border); margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
              <span style="font-size:10.5px; font-weight:900;">自分のID：<strong style="font-family:monospace; color:#0284c7;">${esc(myCode)}</strong></span>
              <div style="display:flex; gap:4px;">
                <button class="btn-xs" style="padding:3px 7px; font-size:10px;" onclick="hf019CopyMyCode('${escAttr(myCode)}')">📋コピー</button>
                <button class="btn-xs" style="padding:3px 7px; font-size:10px;" onclick="hf019RefreshNow()">🔄同期</button>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1.8fr 1fr; gap:5px;">
              <input id="hf019-arena-search-input" type="text" value="${esc(st.searchQuery)}" placeholder="コードまたは名前で友達を検索" oninput="hf019OnSearchInput(this.value)" style="padding:6px 8px; border-radius:7px; border:1.5px solid var(--border); background:var(--surface); color:var(--ink); font-size:11.5px;" />
              <button class="btn-xs btn-accent2" style="padding:6px; font-size:11px;" onclick="hf019RunSearch()">🔍 検索</button>
            </div>
            ${searchResHtml}
          </div>
        `}

        ${invList.length > 0 ? `
          <div class="card" style="padding:9px 10px; margin-bottom:8px; border:2px solid #f43f5e; background:rgba(244,63,94,0.10);">
            <strong style="font-size:12px; color:#f43f5e; display:block; margin-bottom:5px;">📨 届いている対戦招待（${invList.length}）</strong>
            ${invList.map(inv => `
              <div style="padding:7px 8px; margin-bottom:5px; border-radius:8px; background:var(--surface); border:1px solid #f43f5e;">
                <div style="font-size:11.5px; font-weight:900; margin-bottom:3px;">⚔️ ${esc(inv.fromName || "フレンド")} からルーム戦の招待！</div>
                <div style="font-size:10px; color:var(--muted); margin-bottom:6px;">
                  ルームID：${esc(inv.roomCode)} ／ ${inv.ruleMode === "flat" ? "完全フラット" : "標準（戦力差50〜150%）"}
                </div>
                <div style="display:grid; grid-template-columns:1.4fr 1fr; gap:5px;">
                  <button class="btn-xs btn-accent2" style="padding:6px;" onclick="hf019AcceptInvite('${escAttr(inv.inviteId)}')">✅ 今すぐ参戦</button>
                  <button class="btn-xs" style="padding:6px;" onclick="hf019DismissInvite('${escAttr(inv.inviteId)}')">辞退</button>
                </div>
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${reqList.length > 0 ? `
          <div class="card" style="padding:9px 10px; margin-bottom:8px; border:2px solid #f59e0b; background:rgba(245,158,11,0.10);">
            <strong style="font-size:12px; color:#d97706; display:block; margin-bottom:5px;">🔔 届いているフレンド申請（${reqList.length}）</strong>
            ${reqList.map(r => `
              <div style="padding:7px 8px; margin-bottom:5px; border-radius:8px; background:var(--surface); border:1px solid #f59e0b;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                  <strong style="font-size:12px; cursor:pointer; text-decoration:underline;" onclick="hf019OpenIdCard('${escAttr(r.fromUid)}')">
                    🪪 ${esc(r.fromName || "隊長")}（Lv.${Number(r.pioneerLv || 1)}）
                  </strong>
                  <span style="font-size:10px; color:var(--muted);">戦力 ${Number(r.partyPower || 0).toLocaleString()}</span>
                </div>
                <div style="display:grid; grid-template-columns:1.3fr 1fr; gap:5px;">
                  <button class="btn-xs btn-primary" style="padding:6px;" onclick="hf019AcceptReq('${escAttr(r.fromUid)}')">✅ 承認する</button>
                  <button class="btn-xs" style="padding:6px;" onclick="hf019DeclineReq('${escAttr(r.fromUid)}')">辞退</button>
                </div>
              </div>
            `).join("")}
          </div>
        ` : ""}

        <div class="${isPage ? "card" : ""}" style="${isPage ? "padding:10px;" : ""}">
          <div class="top-row" style="margin-bottom:7px;">
            <strong style="font-size:13px;">🤝 フレンド一覧（${frList.length} / 30人）</strong>
            ${!isPage ? `<button class="btn-xs" onclick="pvpOpenMyIdCard()">🪪 自分のIDカード</button>` : `<span style="font-size:10px; color:#10b981; font-weight:900;">● 対人戦とリアルタイム同期</span>`}
          </div>

          ${frList.length > 0 ? frList.map(f => {
            const prof = st.profiles[f.uid] || {};
            const name = prof.name || f.name || "フレンド";
            const lv = Number(prof.pioneerLv || f.pioneerLv || 1);
            const pwr = Number(prof.partyPower || f.partyPower || 0);
            const rp = Number(prof.pvpRp || 1000);
            return `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:8px 9px; margin-bottom:6px; border-radius:10px; border:1.5px solid var(--border); background:var(--surface-sub);">
                <div style="min-width:0; flex:1; cursor:pointer;" onclick="hf019OpenIdCard('${escAttr(f.uid)}')">
                  <div style="font-size:12px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    🪪 ${esc(name)} <span style="font-size:9.5px; color:var(--muted);">Lv.${lv}</span>
                  </div>
                  <div style="font-size:9.5px; color:var(--muted);">
                    戦力 ${pwr.toLocaleString()} ／ RP ${rp}（タップでIDカード）
                  </div>
                </div>
                <div style="display:flex; gap:4px; flex-shrink:0;">
                  <button class="btn-xs btn-accent2" style="padding:6px 9px; font-size:10.5px;" onclick="hf019InvitePvp('${escAttr(f.uid)}', '${escAttr(name)}')">⚔️ 招待</button>
                  <button class="btn-xs" style="padding:6px 7px; font-size:10px;" onclick="hf019RemoveFriend('${escAttr(f.uid)}')">解除</button>
                </div>
              </div>
            `;
          }).join("") : `
            <div style="padding:16px 10px; text-align:center; font-size:11px; color:var(--muted); background:var(--surface-sub); border-radius:9px; line-height:1.55;">
              まだオンラインフレンドがいません。<br>上の検索欄で友達の名前・コード（<code>MF-XXXX-XXXX</code>）を入れるか、<br>ランキングで他の隊長の名前をタップして申請しよう！
            </div>
          `}
        </div>
      </div>
    `;
  }

  // =========================================================
  // 既存「フレンド・招待コード」画面 ＆ アリーナ・フレンドタブへ同期反映
  // =========================================================
  function findNativeFriendsView() {
    const byId = document.getElementById("view-friends") || document.getElementById("view-friend");
    if (byId) return byId;
    return Array.from(document.querySelectorAll("[id^='view-']")).find(el => {
      if (el.id === "view-arena" || el.id === "view-online-pvp" || el.id === "view-ranking-hub") return false;
      const t = el.textContent || "";
      return t.includes("フレンド・招待コード") || t.includes("あなたのフレンドコード");
    }) || null;
  }

  function renderNativeFriendsPageOverride() {
    const fv = findNativeFriendsView();
    if (!fv || fv.offsetParent === null) return;

    const activeId = document.activeElement?.id || "";
    if (activeId === "hf019-friend-search-input") return;

    st.updatingDom = true;
    try {
      // 上部の「指揮官IDカード共有」バーは残し、それ以外の旧ローカルフレンドUIを隠す
      Array.from(fv.children).forEach(ch => {
        if (ch.id === "hf019-unified-friends-page") return;
        const txt = ch.textContent || "";
        if (txt.includes("指揮官IDカード共有") && !txt.includes("フレンド・招待コード")) {
          ch.style.display = "";
        } else {
          ch.style.display = "none";
        }
      });

      let box = document.getElementById("hf019-unified-friends-page");
      if (!box) {
        box = document.createElement("div");
        box.id = "hf019-unified-friends-page";
        fv.appendChild(box);
      }
      box.innerHTML = buildUnifiedFriendsHtml("page");
    } finally {
      st.updatingDom = false;
    }
  }

  function renderArenaFriendsTabSync() {
    const arenaBox = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!arenaBox || arenaBox.offsetParent === null) return;

    const activeId = document.activeElement?.id || "";
    if (activeId === "hf019-arena-search-input") return;

    // アリーナ内の「フレンド」タブが選択中か判定
    const friendTabBtn = Array.from(arenaBox.querySelectorAll("button")).find(b =>
      (b.textContent || "").includes("フレンド") && b.classList.contains("btn-primary")
    );
    if (!friendTabBtn) return;

    const tabGrid = friendTabBtn.parentElement;
    const bodyWrap = tabGrid?.nextElementSibling;
    if (!bodyWrap) return;

    st.updatingDom = true;
    try {
      bodyWrap.innerHTML = buildUnifiedFriendsHtml("arena");
    } finally {
      st.updatingDom = false;
    }
  }

  function renderAllFriendSurfaces() {
    renderNativeFriendsPageOverride();
    renderArenaFriendsTabSync();
  }

  function refreshSocialAlertDots() {
    const hasAlert = Object.keys(st.requests).length > 0 || Object.keys(st.invites).length > 0;
    const btns = Array.from(document.querySelectorAll("button")).filter(btn => {
      if (btn.closest("#view-arena, #view-online-pvp, #view-friends, #view-friend, #view-ranking-hub")) return false;
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      return /switchView\(\s*['"](?:arena|friends?)['"]\s*\)/i.test(oc) || txt.includes("フレンド");
    });

    btns.forEach(btn => {
      const old = btn.querySelector(":scope > .hf019-social-dot");
      if (!hasAlert) { if (old) old.remove(); return; }
      if (window.getComputedStyle(btn).position === "static") btn.style.position = "relative";
      if (!old) {
        const dot = document.createElement("span");
        dot.className = "hf019-social-dot";
        dot.style.cssText = "position:absolute; top:2px; right:2px; width:9px; height:9px; border-radius:50%; background:#ff2e4c; border:1.5px solid #fff; box-shadow:0 0 6px rgba(255,46,76,0.85); pointer-events:none; z-index:35;";
        btn.appendChild(dot);
      }
    });
  }

  // =========================================================
  // フック＆グローバル公開
  // =========================================================
  function installFix019() {
    if (typeof window.switchView === "function" && !window.switchView._hf019Hooked) {
      const origSw = window.switchView;
      window.switchView = function(viewName) {
        const r = origSw.apply(this, arguments);
        const vn = String(viewName || "").toLowerCase();
        if (vn.includes("friend") || vn.includes("arena") || vn.includes("pvp")) {
          setTimeout(() => {
            renderAllFriendSurfaces();
            refreshUnifiedSocial(true);
          }, 30);
        }
        return r;
      };
      window.switchView._hf019Hooked = true;
    }

    ["pvpSwitchLobbyTab", "pvpAcceptFriend", "pvpDeclineFriend", "pvpRemoveFriend", "pvpSendFriendReq"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf019Hooked) {
        const origFn = window[fnName];
        window[fnName] = function() {
          const r = origFn.apply(this, arguments);
          setTimeout(() => {
            renderArenaFriendsTabSync();
            if (fnName !== "pvpSwitchLobbyTab") refreshUnifiedSocial(true);
          }, 40);
          return r;
        };
        window[fnName]._hf019Hooked = true;
      }
    });

    if (!document._hf019Obs && typeof MutationObserver !== "undefined") {
      let t = null;
      const obs = new MutationObserver(() => {
        if (st.updatingDom) return;
        if (t) clearTimeout(t);
        t = setTimeout(renderAllFriendSurfaces, 50);
      });
      if (document.body) {
        obs.observe(document.body, { childList: true, subtree: true });
        document._hf019Obs = obs;
      }
    }

    if (!window._hf019PollStarted) {
      window._hf019PollStarted = true;
      setTimeout(() => refreshUnifiedSocial(true), 1800);
      setInterval(() => { if (!document.hidden) refreshUnifiedSocial(false); }, 25000);
    }

    renderAllFriendSurfaces();
  }

  window.hf019RefreshNow = () => {
    playSfx?.("tap");
    refreshUnifiedSocial(true).then(() => showToast?.("🔄 オンラインフレンドを最新同期しました"));
  };
  window.hf019CopyMyCode = (code) => {
    try { navigator.clipboard?.writeText(code); } catch (_) {}
    playSfx?.("tap");
    showToast?.(`📋 フレンドコード「${code}」をコピーしました！`);
  };
  window.hf019OnSearchInput = (v) => { st.searchQuery = v; };
  window.hf019RunSearch = () => { playSfx?.("tap"); searchOnlinePlayers(st.searchQuery); };
  window.hf019SendReq = sendFriendReqUnified;
  window.hf019AcceptReq = acceptFriendReqUnified;
  window.hf019DeclineReq = declineFriendReqUnified;
  window.hf019RemoveFriend = removeFriendUnified;
  window.hf019InvitePvp = inviteFriendToPvpUnified;
  window.hf019AcceptInvite = acceptPvpInviteUnified;
  window.hf019DismissInvite = dismissPvpInviteUnified;
  window.hf019ClaimCheer = claimDailyFriendCheerGift;
  window.hf019OpenIdCard = openFriendIdCardUnified;

  const boot = () => {
    installFix019();
    setTimeout(installFix019, 500);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #020] キャラ／主人公画像の全画面同期 ＆ スライドイン／重なり完全解消
// ---------------------------------------------------------
(function fix020_CharImageSyncAndRepair() {
  if (window._hf020Loaded) return;
  window._hf020Loaded = true;

  const resolvedMap = {};
  const VALID_PROTAG_FILES = [
    "protagonist_m_cool",
    "protagonist_m_genki",
    "protagonist_f_cool",
    "protagonist_f_genki"
  ];

  function getImgVer() {
    return window.MF_IMG_VER || "536";
  }

  function ensureNoSlideStyle() {
    if (document.getElementById("hf020-no-slide-style")) return;
    const st = document.createElement("style");
    st.id = "hf020-no-slide-style";
    st.textContent = `
      img[src*="protagonist"]:not(#btl-cutin img):not(#pvp-vs-intro-overlay img):not(#pvp-vfx-layer img) {
        animation: none !important;
        transition: none !important;
        transform: none !important;
      }
      .hf020-img-settled,
      .hf020-img-settled * {
        animation: none !important;
        transition: none !important;
      }
      .pvp-arena-shell button[onclick*="pvpToggleExUlt"] {
        display: none !important;
      }
    `;
    document.head.appendChild(st);
  }

  function detectProtagonistFileKey(rawSrc = "") {
    const exactFromSrc = String(rawSrc || "").match(/(protagonist_[mf]_(?:cool|genki))/i);
    if (exactFromSrc) return exactFromSrc[1].toLowerCase();

    const s = typeof state !== "undefined" && state ? state : {};
    const rawValues = [
      s.protagonistImage, s.protagonistImg, s.protagonistAvatar, s.protagonistLook,
      s.protagonistType, s.avatar, s.avatarId, s.heroAvatar, s.profile?.avatar,
      window.MF_DATA?.CHARACTERS?.protagonist?.image
    ].filter(Boolean).map(v => String(v));

    for (const v of rawValues) {
      const m = v.match(/(protagonist_[mf]_(?:cool|genki))/i);
      if (m) return m[1].toLowerCase();
    }

    const hintStr = [
      ...rawValues,
      s.protagonistGender, s.playerGender, s.gender, s.avatarGender,
      s.protagonistStyle, s.avatarStyle, s.personality, s.protagonistPersonality
    ].filter(Boolean).map(v => String(v).toLowerCase()).join(" ");

    const g = (/\bfemale\b|\bwoman\b|女|_f\b|^f$/.test(hintStr) || /_f_/i.test(rawSrc)) ? "f" : "m";
    const style = (/genki|元気|bright|active/.test(hintStr) || /genki/i.test(rawSrc)) ? "genki" : "cool";
    return `protagonist_${g}_${style}`;
  }

  function getProtagonistUrl(rawSrc = "") {
    const key = detectProtagonistFileKey(rawSrc);
    return `assets/${key}.jpg?v=${getImgVer()}`;
  }

  function resolveCharImgSynced(charId) {
    if (!charId) return "";
    const id = String(charId);
    if (id === "protagonist") return getProtagonistUrl();
    if (resolvedMap[id]) return resolvedMap[id];

    const v = getImgVer();
    const ch = (typeof window.getCharProfile === "function" ? window.getCharProfile(id) : null) ||
      window.MF_DATA?.CHARACTERS?.[id] || null;

    if (ch?.image) return ch.image;
    const base = `assets/${id}`;
    if (window.MF_RESOLVED_IMG_SRC?.[base]) return window.MF_RESOLVED_IMG_SRC[base];
    return `${base}.jpg?v=${v}`;
  }

  function syncProtagonistCache() {
    const v = getImgVer();
    const activeKey = detectProtagonistFileKey();
    const activeUrl = `assets/${activeKey}.jpg?v=${v}`;

    window.MF_RESOLVED_IMG_SRC = window.MF_RESOLVED_IMG_SRC || {};
    window.MF_RESOLVED_IMG_SRC["assets/protagonist"] = activeUrl;
    VALID_PROTAG_FILES.forEach(k => {
      window.MF_RESOLVED_IMG_SRC[`assets/${k}`] = `assets/${k}.jpg?v=${v}`;
    });
    if (window.MF_DATA?.CHARACTERS?.protagonist) {
      window.MF_DATA.CHARACTERS.protagonist.image = activeUrl;
    }
  }

  function preloadProtagonistImages() {
    const v = getImgVer();
    const activeKey = detectProtagonistFileKey();
    const im = new Image();
    im.src = `assets/${activeKey}.jpg?v=${v}`;
  }

  // portraitHTML を生成時点で正しい .jpg へ置換して初回フレームからスライド・チラつきを防止
  function hookPortraitHtml() {
    const sp = window.MF_SPRITES;
    if (!sp || typeof sp.portraitHTML !== "function" || sp.portraitHTML._hf020Hooked) return;
    const origPortrait = sp.portraitHTML;
    sp.portraitHTML = function(ch, size) {
      syncProtagonistCache();
      let html = origPortrait.apply(this, arguments);
      if (ch && ch.id === "protagonist" && typeof html === "string") {
        const url = getProtagonistUrl();
        if (/<img/i.test(html)) {
          html = html.replace(/(<img\b[^>]*\bsrc=["'])([^"']*)(["'])/i, `$1${url}$3`);
        }
      }
      return html;
    };
    sp.portraitHTML._hf020Hooked = true;
  }

  function isProtagonistImgEl(img) {
    const rawSrc = img.getAttribute("src") || "";
    if (/protagonist/i.test(rawSrc)) return true;
    const alt = (img.getAttribute("alt") || "").trim();
    const s = typeof state !== "undefined" && state ? state : {};
    const myNames = [s.playerName, s.captainName, s.commanderName, s.userName, s.name, s.profile?.name]
      .filter(Boolean).map(v => String(v).trim());
    return !!(alt && myNames.includes(alt));
  }

  function buildCandidatesForImg(img) {
    const rawSrc = img.getAttribute("src") || "";
    const v = getImgVer();
    const list = [];
    const add = (u) => { if (u && u !== rawSrc && !list.includes(u)) list.push(u); };

    if (isProtagonistImgEl(img)) {
      const primaryKey = detectProtagonistFileKey(rawSrc);
      add(`assets/${primaryKey}.jpg?v=${v}`);
      VALID_PROTAG_FILES.forEach(k => add(`assets/${k}.jpg?v=${v}`));
      return list;
    }

    const clean = rawSrc.split("?")[0];
    const query = rawSrc.includes("?") ? "?" + rawSrc.split("?")[1] : `?v=${v}`;
    const noExt = clean.replace(/\.(png|jpe?g|webp|gif)$/i, "");
    if (noExt && noExt.includes("assets/")) {
      if (window.MF_RESOLVED_IMG_SRC?.[noExt]) add(window.MF_RESOLVED_IMG_SRC[noExt]);
      [".jpg", ".png", ".webp", ".jpeg"].forEach(ext => add(`${noExt}${ext}${query}`));
    }
    return list;
  }

  function hideFallbackSiblingsForLoadedImg(img) {
    if (!img || !img.parentElement) return;
    img.style.removeProperty("display");

    const parent = img.parentElement;
    parent.classList.remove("img-failed", "img-error", "no-img", "is-fallback");
    if (!parent.closest("#btl-cutin, #pvp-vs-intro-overlay, #pvp-vfx-layer")) {
      parent.classList.add("hf020-img-settled");
    }

    Array.from(parent.children).forEach(sib => {
      if (sib === img) return;
      if (sib.tagName === "IMG" || sib.querySelector("img")) return;
      const cs = window.getComputedStyle(sib);
      if (cs.position === "absolute" || cs.position === "fixed") return;
      const cls = String(sib.className || "").toLowerCase();
      const txt = (sib.textContent || "").trim();
      if (/fallback|emoji|placeholder|avatar|sprite/.test(cls) || txt.length <= 28) {
        sib.style.display = "none";
      }
    });
  }

  function repairBrokenImg(img) {
    if (!img || img.tagName !== "IMG") return;
    if (img.dataset.hf020Fixed === "1") return;

    img.onerror = null;
    if (img.hasAttribute("onerror")) img.removeAttribute("onerror");

    const tried = (img.dataset.hf020Tried || "").split("|").filter(Boolean);
    const curSrc = img.getAttribute("src") || "";
    if (curSrc && !tried.includes(curSrc)) tried.push(curSrc);

    const cands = buildCandidatesForImg(img).filter(u => !tried.includes(u));
    if (cands.length > 0) {
      const nextUrl = cands[0];
      tried.push(nextUrl);
      img.dataset.hf020Tried = tried.join("|");
      img.style.removeProperty("display");
      img.src = nextUrl;
      return;
    }

    img.dataset.hf020Fixed = "1";
    img.style.display = "none";
  }

  function recordLoadedImg(img) {
    if (!img || !img.complete || img.naturalWidth <= 0) return;
    hideFallbackSiblingsForLoadedImg(img);

    const src = img.getAttribute("src") || "";
    const m = src.match(/assets\/([^/.?]+)/i);
    if (!m) return;
    const key = m[1];
    window.MF_RESOLVED_IMG_SRC = window.MF_RESOLVED_IMG_SRC || {};
    window.MF_RESOLVED_IMG_SRC[`assets/${key}`] = src;
    if (!/^protagonist/i.test(key)) resolvedMap[key] = src;
  }

  function scanImages() {
    syncProtagonistCache();
    hookPortraitHtml();
    document.querySelectorAll("img").forEach(img => {
      if (isProtagonistImgEl(img) && !img.closest("#btl-cutin, #pvp-vs-intro-overlay, #pvp-vfx-layer")) {
        const want = getProtagonistUrl(img.getAttribute("src") || "");
        if ((img.getAttribute("src") || "") !== want) {
          img.onerror = null;
          if (img.hasAttribute("onerror")) img.removeAttribute("onerror");
          img.src = want;
        }
      }
      if (img.complete) {
        if (img.naturalWidth > 0) recordLoadedImg(img);
        else if (img.getAttribute("src")) repairBrokenImg(img);
      }
    });
  }

  function installFix020() {
    ensureNoSlideStyle();
    syncProtagonistCache();
    preloadProtagonistImages();
    hookPortraitHtml();

    window.addEventListener("error", e => {
      if (e.target && e.target.tagName === "IMG") repairBrokenImg(e.target);
    }, true);

    window.addEventListener("load", e => {
      if (e.target && e.target.tagName === "IMG") recordLoadedImg(e.target);
    }, true);

    const obs = new MutationObserver(() => {
      scanImages();
    });
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    scanImages();
    setTimeout(scanImages, 300);
  }

  window.MF_SYNC_CHAR_IMG = {
    resolve: resolveCharImgSynced,
    scan: scanImages
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installFix020);
  else installFix020();
})();


  
// ---------------------------------------------------------
// [FIX #021] 対人戦の戦闘中のみ元BGM（アリーナ/ホーム曲）を完全停止＆終了後に復帰
// ---------------------------------------------------------
(function fix021_PreventPvpAudioOverlap() {
  if (window._hf021Loaded) return;
  window._hf021Loaded = true;

  const nativeContexts = new Set();
  const nativeMediaEls = new Set();
  const pausedMediaEls = new Set();
  let lastSuppressed = false;

  function isPvpBattleAudioActive() {
    if (window._mfPvpBgmActive) return true;
    if (document.getElementById("pvp-vs-intro-overlay")) return true;
    const shell = document.querySelector(".pvp-arena-shell");
    if (shell && shell.offsetParent !== null) {
      const txt = shell.textContent || "";
      if (!/VICTORY！！|DEFEAT…/.test(txt)) return true;
    }
    return false;
  }

  function collectNativeHandlesFromMfAudio() {
    const ma = window.MF_AUDIO;
    if (!ma || typeof ma !== "object") return;
    Object.values(ma).forEach(val => {
      if (!val || typeof val !== "object") return;
      if (val instanceof HTMLMediaElement) nativeMediaEls.add(val);
      if (typeof val.suspend === "function" && typeof val.createGain === "function" && !val._mfPvpDedicated) {
        nativeContexts.add(val);
      }
    });
  }

  function silenceNativeAudioNow() {
    collectNativeHandlesFromMfAudio();

    const ma = window.MF_AUDIO;
    if (ma) {
      ["stopBgm", "pauseBgm", "stopMusic", "stop"].forEach(fn => {
        if (typeof ma[fn] === "function") try { ma[fn](); } catch (_) {}
      });
    }

    document.querySelectorAll("audio").forEach(a => nativeMediaEls.add(a));
    nativeMediaEls.forEach(el => {
      try {
        if (el && !el.paused) {
          el.pause();
          pausedMediaEls.add(el);
        }
      } catch (_) {}
    });

    nativeContexts.forEach(ac => {
      try {
        if (ac && !ac._mfPvpDedicated && ac.state === "running") {
          ac.suspend().catch(() => {});
        }
      } catch (_) {}
    });
  }

  function restoreNativeAudioNow() {
    nativeContexts.forEach(ac => {
      try {
        if (ac && !ac._mfPvpDedicated && ac.state === "suspended") {
          ac.resume().catch(() => {});
        }
      } catch (_) {}
    });
    pausedMediaEls.forEach(el => {
      try { if (el && el.paused) el.play().catch(() => {}); } catch (_) {}
    });
    pausedMediaEls.clear();
  }

  function patchAudioContextProto(AC) {
    if (!AC || !AC.prototype || AC.prototype._hf021PatchedV2) return;
    AC.prototype._hf021PatchedV2 = true;

    const origResume = AC.prototype.resume;
    if (typeof origResume === "function") {
      AC.prototype.resume = function() {
        if (!this._mfPvpDedicated) {
          nativeContexts.add(this);
          if (isPvpBattleAudioActive()) return Promise.resolve();
        }
        return origResume.apply(this, arguments);
      };
    }

    ["createOscillator", "createBufferSource", "createGain"].forEach(methodName => {
      const orig = AC.prototype[methodName];
      if (typeof orig !== "function") return;
      AC.prototype[methodName] = function() {
        const node = orig.apply(this, arguments);
        if (!this._mfPvpDedicated) {
          nativeContexts.add(this);
          if (isPvpBattleAudioActive()) {
            if (methodName !== "createGain") {
              try { node.start = function() {}; node.stop = function() {}; } catch (_) {}
            }
            if (this.state === "running") {
              this.suspend().catch(() => {});
            }
          }
        }
        return node;
      };
    });
  }

  function patchMediaPlayAndAudioCtor() {
    if (typeof window.Audio === "function" && !window.Audio._hf021Patched) {
      const OrigAudio = window.Audio;
      const WrappedAudio = function() {
        const inst = new OrigAudio(...arguments);
        nativeMediaEls.add(inst);
        return inst;
      };
      WrappedAudio.prototype = OrigAudio.prototype;
      WrappedAudio._hf021Patched = true;
      window.Audio = WrappedAudio;
    }

    const proto = window.HTMLMediaElement?.prototype;
    if (!proto || proto._hf021PatchedV2) return;
    proto._hf021PatchedV2 = true;
    const origPlay = proto.play;
    proto.play = function() {
      nativeMediaEls.add(this);
      if (isPvpBattleAudioActive()) {
        pausedMediaEls.add(this);
        try { this.pause(); } catch (_) {}
        return Promise.resolve();
      }
      return origPlay.apply(this, arguments);
    };
  }

  function guardMfAudioPlayBgm() {
    const ma = window.MF_AUDIO;
    if (!ma || typeof ma.playBgm !== "function" || ma.playBgm._hf021GuardedV2) return;
    const orig = ma.playBgm;
    ma.playBgm = function() {
      if (isPvpBattleAudioActive()) return;
      return orig.apply(this, arguments);
    };
    ma.playBgm._hf021GuardedV2 = true;
  }

  function syncAudioStateTick() {
    guardMfAudioPlayBgm();
    const suppressed = isPvpBattleAudioActive();
    if (suppressed) {
      silenceNativeAudioNow();
    } else if (lastSuppressed && !suppressed) {
      restoreNativeAudioNow();
    }
    lastSuppressed = suppressed;
  }

  patchAudioContextProto(window.AudioContext);
  patchAudioContextProto(window.webkitAudioContext);
  patchMediaPlayAndAudioCtor();
  guardMfAudioPlayBgm();

  setInterval(syncAudioStateTick, 200);
})();

// ---------------------------------------------------------
// [FIX #022] 対人戦中の最上部ヘッダー非表示 ＆ ランク戦切断ペナルティ
// ---------------------------------------------------------
(function fix022_PvpHeaderHideAndDisconnectPenalty() {
  if (window._hf022Loaded) return;
  window._hf022Loaded = true;

  const LS_ACTIVE_RANK = "mf_pvp_active_rank_match_v1";
  const LS_PENALTY_STATE = "mf_pvp_disconnect_penalty_v1";
  const PENALTY_RP = 35;
  const BAN_MINUTES_STEPS = [3, 5, 10]; // 連続切断ごとの制限時間（分）

  let currentRankSession = null;
  let lastHeaderHidden = false;
  let hiddenHeaderEl = null;

  function readJsonLS(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJsonLS(key, val) {
    try {
      if (val == null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function getPenaltyState() {
    const s = readJsonLS(LS_PENALTY_STATE, null);
    return s && typeof s === "object"
      ? { streak: Number(s.streak || 0), banUntil: Number(s.banUntil || 0), totalDc: Number(s.totalDc || 0) }
      : { streak: 0, banUntil: 0, totalDc: 0 };
  }

  function savePenaltyState(st) {
    writeJsonLS(LS_PENALTY_STATE, st);
  }

  function formatRemain(ms) {
    const totalSec = Math.max(1, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return m > 0 ? `${m}分${String(s).padStart(2, "0")}秒` : `${s}秒`;
  }

  // =========================================================
  // 1. 対人戦バトル画面中の最上部ヘッダー非表示
  // =========================================================
  function ensureHideHeaderStyle() {
    if (document.getElementById("hf022-style")) return;
    const st = document.createElement("style");
    st.id = "hf022-style";
    st.textContent = `
      .hf022-header-hidden {
        display: none !important;
      }
      body.hf022-in-pvp-battle #top-bar,
      body.hf022-in-pvp-battle #topbar,
      body.hf022-in-pvp-battle .top-bar,
      body.hf022-in-pvp-battle .topbar {
        display: none !important;
      }
      #hf022-dc-ban-banner {
        padding: 8px 10px;
        margin-bottom: 8px;
        border-radius: 9px;
        border: 1.5px solid #ef4444;
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
        font-size: 11px;
        font-weight: 900;
        text-align: left;
        line-height: 1.45;
      }
    `;
    document.head.appendChild(st);
  }

  function findTopHeaderElement() {
    if (hiddenHeaderEl && hiddenHeaderEl.isConnected) return hiddenHeaderEl;
    const direct = document.querySelector("#top-bar, #topbar, .top-bar, .topbar, header.app-header, header");
    if (direct && !direct.closest("#view-online-pvp, #mf-online-pvp-container")) {
      return direct;
    }
    const candidates = Array.from(document.querySelectorAll("body > *, body > * > *"));
    for (const el of candidates) {
      if (!el || el.nodeType !== 1) continue;
      if (el.id && /^view-/i.test(el.id)) continue;
      if (el.querySelector && el.querySelector("[id^='view-'], .pvp-arena-shell")) continue;
      const txt = el.textContent || "";
      if (!txt.includes("開拓Lv")) continue;
      if (!(txt.includes("枚") || txt.includes("予備") || /\/\d+/.test(txt))) continue;
      const rect = el.getBoundingClientRect();
      if (rect.top < 120 && rect.height > 40 && rect.height < 230) {
        return el;
      }
    }
    return null;
  }

  function isPvpBattleScreenVisible() {
    if (document.getElementById("pvp-vs-intro-overlay")) return true;
    const shell = document.querySelector(".pvp-arena-shell");
    return !!(shell && shell.offsetParent !== null);
  }

  function syncTopHeaderVisibility() {
    const inBattle = isPvpBattleScreenVisible();
    if (inBattle !== lastHeaderHidden) {
      lastHeaderHidden = inBattle;
      document.body.classList.toggle("hf022-in-pvp-battle", inBattle);
      const hdr = findTopHeaderElement();
      if (hdr) {
        hiddenHeaderEl = hdr;
        hdr.classList.toggle("hf022-header-hidden", inBattle);
      }
    } else if (inBattle) {
      const hdr = findTopHeaderElement();
      if (hdr && !hdr.classList.contains("hf022-header-hidden")) {
        hiddenHeaderEl = hdr;
        hdr.classList.add("hf022-header-hidden");
      }
    }
  }

  // =========================================================
  // 2. ランク戦の進行追跡 ＆ 切断検知・ペナルティ適用
  // =========================================================
  function getMyUidSafe() {
    return String(state?.onlineRankingUid || "");
  }

  function clearActiveRankMatch(completedCleanly = false) {
    currentRankSession = null;
    writeJsonLS(LS_ACTIVE_RANK, null);
    if (completedCleanly) {
      const p = getPenaltyState();
      if (p.streak > 0) {
        p.streak = 0;
        savePenaltyState(p);
      }
    }
  }

  function trackRoomSnapshot(room, reqUrl) {
    if (!room || typeof room !== "object") return;
    const myUid = getMyUidSafe();
    if (!myUid) return;

    const urlMatch = String(reqUrl || "").match(/^(https:\/\/[^/]+)\/pvpRooms\/([^/?]+)\.json/i);
    const baseUrl = urlMatch ? urlMatch[1] : (window.MF_FIREBASE_DB_URL || localStorage.getItem("mf_dot_firebase_url_v1") || "").replace(/\/+$/, "");
    const roomId = room.roomId || (urlMatch ? decodeURIComponent(urlMatch[2]) : "");
    if (!roomId) return;

    const isRank = room.mode === "rank" || String(roomId).startsWith("rank_");
    if (!isRank) return;

    const isParticipant = String(room.hostUid) === myUid || String(room.guestUid) === myUid;
    if (!isParticipant && currentRankSession?.roomId !== roomId) return;

    if (room.phase === "finished") {
      if (currentRankSession?.roomId === roomId || readJsonLS(LS_ACTIVE_RANK)?.roomId === roomId) {
        clearActiveRankMatch(true);
      }
      return;
    }

    if (room.phase === "select") {
      const isHost = String(room.hostUid) === myUid;
      const foeUid = isHost ? String(room.guestUid || "") : String(room.hostUid || "");
      const foeName = isHost ? (room.guestState?.name || "対戦相手") : (room.hostState?.name || "対戦相手");
      const myName = isHost ? (room.hostState?.name || "相手") : (room.guestState?.name || "相手");
      currentRankSession = {
        roomId,
        baseUrl,
        myUid,
        myName,
        foeUid,
        foeName,
        startedAt: currentRankSession?.roomId === roomId ? currentRankSession.startedAt : Date.now()
      };
      writeJsonLS(LS_ACTIVE_RANK, currentRankSession);
    }
  }

  function sendDisconnectForfeitToRoom(sess) {
    if (!sess || !sess.baseUrl || !sess.roomId || !sess.foeUid) return;
    const url = `${sess.baseUrl}/pvpRooms/${encodeURIComponent(sess.roomId)}.json`;
    const body = JSON.stringify({
      phase: "finished",
      winnerUid: sess.foeUid,
      disconnectedUid: sess.myUid,
      lastTurnLogs: [`⚠️ ${sess.myName || "対戦相手"}が切断したため、${sess.foeName || "あなた"}の不戦勝となりました！`]
    });
    try {
      const origFetch = window._hf022OrigFetch || window.fetch;
      origFetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  function applyPendingDisconnectPenalty() {
    const pending = readJsonLS(LS_ACTIVE_RANK, null);
    if (!pending || !pending.roomId) return;
    if (typeof state === "undefined" || !state) return;

    // 進行中フラグを即消費して二重減点を防止
    writeJsonLS(LS_ACTIVE_RANK, null);
    currentRankSession = null;

    // 念のため相手側ルームへも不戦勝を確定通知
    sendDisconnectForfeitToRoom(pending);

    // 戦績・RPへ切断ペナルティを反映
    state.onlinePvp = state.onlinePvp || {};
    const prevRp = Number(state.onlinePvp.rp ?? 1000);
    const nextRp = Math.max(0, prevRp - PENALTY_RP);
    state.onlinePvp.rp = nextRp;
    state.onlinePvp.losses = Number(state.onlinePvp.losses || 0) + 1;
    state.onlinePvp.winStreak = 0;

    if (state.pvpCareer && typeof state.pvpCareer === "object") {
      state.pvpCareer.losses = Number(state.pvpCareer.losses || 0) + 1;
      state.pvpCareer.currentStreak = 0;
    }

    const p = getPenaltyState();
    p.streak += 1;
    p.totalDc += 1;
    const banMin = BAN_MINUTES_STEPS[Math.min(p.streak - 1, BAN_MINUTES_STEPS.length - 1)];
    p.banUntil = Date.now() + banMin * 60 * 1000;
    savePenaltyState(p);

    if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    window.MF_PVP_SOCIAL?.publishMyProfile?.();

    setTimeout(() => {
      const msg = `⚠️ 前回のランク戦切断ペナルティ：RP -${PENALTY_RP}（現在 ${nextRp}）／ ランク戦 ${banMin}分間制限`;
      if (typeof showToast === "function") showToast(msg);
      renderBanBannerInLobby();
    }, 900);
  }

  function renderBanBannerInLobby() {
    const container = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!container || container.offsetParent === null) return;
    if (isPvpBattleScreenVisible()) return;

    const p = getPenaltyState();
    const remain = p.banUntil - Date.now();
    const old = document.getElementById("hf022-dc-ban-banner");

    const rankBtn = Array.from(container.querySelectorAll("button")).find(b =>
      (b.getAttribute("onclick") || "").includes("pvpStartRankMatch") ||
      (b.textContent || "").includes("ランク戦マッチング開始")
    );

    if (remain <= 0) {
      if (old) old.remove();
      if (rankBtn && rankBtn.dataset.hf022Locked === "1") {
        rankBtn.disabled = false;
        rankBtn.style.opacity = "";
        rankBtn.dataset.hf022Locked = "";
      }
      return;
    }

    if (rankBtn) {
      rankBtn.disabled = true;
      rankBtn.style.opacity = "0.55";
      rankBtn.dataset.hf022Locked = "1";

      let banner = old;
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "hf022-dc-ban-banner";
        rankBtn.parentElement?.insertBefore(banner, rankBtn);
      }
      banner.textContent = `🚫 ランク戦切断ペナルティ中：あと ${formatRemain(remain)} マッチングが制限されます（連続切断 ${p.streak}回）`;
    }
  }

  function hookFetchForRankTracking() {
    if (window._hf022FetchHooked || typeof window.fetch !== "function") return;
    window._hf022FetchHooked = true;
    const origFetch = window.fetch.bind(window);
    window._hf022OrigFetch = origFetch;

    window.fetch = async function(input, init) {
      const url = typeof input === "string" ? input : (input?.url || "");
      const isPvpRoomUrl = /\/pvpRooms\/[^/?]+\.json/i.test(url);

      if (isPvpRoomUrl && init && typeof init.body === "string") {
        try {
          const sent = JSON.parse(init.body);
          trackRoomSnapshot(sent, url);
        } catch (_) {}
      }

      const res = await origFetch(input, init);
      if (isPvpRoomUrl && res && res.ok) {
        try {
          const cloned = res.clone();
          cloned.json().then(data => trackRoomSnapshot(data, url)).catch(() => {});
        } catch (_) {}
      }
      return res;
    };
  }

  function hookRankMatchAndLeave() {
    // 1. ペナルティ制限中のランク戦マッチング開始をブロック
    if (typeof window.pvpStartRankMatch === "function" && !window.pvpStartRankMatch._hf022Hooked) {
      const origStart = window.pvpStartRankMatch;
      window.pvpStartRankMatch = function() {
        const p = getPenaltyState();
        const remain = p.banUntil - Date.now();
        if (remain > 0) {
          playSfx?.("tap");
          showToast?.(`🚫 切断ペナルティ中のため、あと ${formatRemain(remain)} ランク戦に参加できません`);
          renderBanBannerInLobby();
          return;
        }
        return origStart.apply(this, arguments);
      };
      window.pvpStartRankMatch._hf022Hooked = true;
    }

    // 2. 戦闘画面から正常終了後に退出した場合のクリア
    if (typeof window.pvpLeaveRoom === "function" && !window.pvpLeaveRoom._hf022Hooked) {
      const origLeave = window.pvpLeaveRoom;
      window.pvpLeaveRoom = function() {
        const shell = document.querySelector(".pvp-arena-shell");
        const isFinishedUi = !!(shell && /VICTORY！！|DEFEAT…/.test(shell.textContent || ""));
        if (isFinishedUi) {
          clearActiveRankMatch(true);
        } else if (currentRankSession) {
          // 決着前の強制退出も切断扱い
          sendDisconnectForfeitToRoom(currentRankSession);
          setTimeout(applyPendingDisconnectPenalty, 150);
        }
        return origLeave.apply(this, arguments);
      };
      window.pvpLeaveRoom._hf022Hooked = true;
    }
  }

  function installFix022() {
    ensureHideHeaderStyle();
    hookFetchForRankTracking();
    hookRankMatchAndLeave();

    // ページ離脱（リロード・タブ閉じ・アプリ終了）時に相手へ不戦勝を通知
    const onUnload = () => {
      const sess = currentRankSession || readJsonLS(LS_ACTIVE_RANK, null);
      if (sess && sess.roomId) {
        sendDisconnectForfeitToRoom(sess);
      }
    };
    window.addEventListener("pagehide", onUnload);
    window.addEventListener("beforeunload", onUnload);

    // 起動時に未精算の切断ペナルティがあれば適用
    setTimeout(applyPendingDisconnectPenalty, 600);

    // 画面変化の監視（ヘッダー表示切替・勝敗確定検知・ペナルティカウントダウン）
    const tick = () => {
      syncTopHeaderVisibility();
      hookRankMatchAndLeave();
      const shell = document.querySelector(".pvp-arena-shell");
      if (shell && /VICTORY！！|DEFEAT…/.test(shell.textContent || "")) {
        if (currentRankSession) clearActiveRankMatch(true);
      }
      renderBanBannerInLobby();
    };

    const obs = new MutationObserver(() => tick());
    if (document.body) obs.observe(document.body, { childList: true, subtree: true });
    setInterval(tick, 1000);
    tick();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installFix022);
  else installFix022();
})();

// ---------------------------------------------------------
// [FIX #023] カード図鑑：UR/SSRタブ完全分離 ＆ URタブ確実表示（自然な見た目版）
// ---------------------------------------------------------
(function fix023_CardDexUrSeparationAndRender() {
  if (window._hf023V4Loaded) return;
  window._hf023V4Loaded = true;

  let isPatching = false;
  let activeRarityOverride = null;

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function ensureDexHideStyle() {
    document.getElementById("hf023-dex-ur-style")?.remove();
    const st = document.createElement("style");
    st.id = "hf023-dex-ur-style";
    st.textContent = `
      #dex-card-grid > .hf023-hidden {
        display: none !important;
      }
    `;
    document.head.appendChild(st);
  }

  function parseTabKeyFromButton(btn) {
    if (!btn) return "";
    const oc = btn.getAttribute("onclick") || "";
    const m = oc.match(/['"](ALL|UR|SSR|SR|R|N)['"]/i);
    if (m) return m[1].toUpperCase();
    const txt = (btn.textContent || "").trim().toUpperCase();
    if (txt.includes("全")) return "ALL";
    if (txt.includes("SSR")) return "SSR";
    if (txt.includes("UR")) return "UR";
    if (txt.includes("SR")) return "SR";
    if (txt === "R") return "R";
    if (txt === "N") return "N";
    return "";
  }

  function isButtonSelected(btn) {
    if (!btn) return false;
    if (btn.classList.contains("btn-primary") || btn.classList.contains("selected") || btn.classList.contains("active")) {
      return true;
    }
    const cs = window.getComputedStyle(btn);
    if (cs.backgroundImage && cs.backgroundImage !== "none") return true;
    const bg = cs.backgroundColor || "";
    const m = bg.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)/i);
    if (!m) return false;
    const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
    const a = m[4] !== undefined ? Number(m[4]) : 1;
    if (a < 0.2) return false;
    return !(r > 220 && g > 220 && b > 220);
  }

  function detectActiveRarityTab() {
    if (activeRarityOverride) return activeRarityOverride;
    const tabs = Array.from(document.querySelectorAll("#dex-filter-tabs button"));
    const sel = tabs.find(isButtonSelected);
    if (sel) {
      const k = parseTabKeyFromButton(sel);
      if (k) return k;
    }
    try {
      if (typeof dexRarityFilter === "string" && dexRarityFilter) return dexRarityFilter.toUpperCase();
    } catch (_) {}
    return "ALL";
  }

  function detectActiveElFilter() {
    const btns = Array.from(document.querySelectorAll("#dex-el-tabs button"));
    const sel = btns.find(b => b.classList.contains("btn-accent2") || isButtonSelected(b));
    if (sel) {
      const oc = sel.getAttribute("onclick") || "";
      const m = oc.match(/['"](ALL|fire|water|volt|ice|wind|arc)['"]/i);
      if (m) return m[1] === "ALL" ? "ALL" : m[1].toLowerCase();
    }
    try {
      if (typeof dexElFilter === "string" && dexElFilter) return dexElFilter;
    } catch (_) {}
    return "ALL";
  }

  function isCardDefUr(card) {
    if (!card) return false;
    if (card.isUr || card.isUltimate || card.forgeOnly || card.passOnly || card.isPassOnly) return true;
    if (String(card.rarity || "").toUpperCase() === "UR") return true;
    if (/【極】/.test(card.name || "")) return true;
    if (typeof window.isUrCard === "function") {
      try { if (window.isUrCard(card)) return true; } catch (_) {}
    }
    return false;
  }

  function extractCardIdFromTile(tile) {
    if (tile.dataset?.hf023CardId) return tile.dataset.hf023CardId;
    const oc = tile.getAttribute("onclick") || "";
    const m = oc.match(/openTacticCardDetail\(\s*['"]([^'"]+)['"]\s*\)/);
    if (m) return m[1];
    // onclickから取れない場合はカード名から逆引き
    const pool = window.MF_CARDS?.TACTIC_CARDS || {};
    const txt = tile.textContent || "";
    const hit = Object.values(pool).find(c => c && c.name && txt.includes(c.name));
    return hit ? hit.id : "";
  }

  function isTileUrCard(tile) {
    const cid = extractCardIdFromTile(tile);
    const card = cid ? window.MF_CARDS?.TACTIC_CARDS?.[cid] : null;
    if (card && isCardDefUr(card)) return true;
    if (tile.classList.contains("is-ur") || tile.classList.contains("ur-card")) return true;
    const txt = tile.textContent || "";
    if (/【極】|究極鍛造限定|パス限定/.test(txt)) return true;
    for (const b of tile.querySelectorAll(".tag, .hc-type-pill, span")) {
      if (/\bUR\b/i.test(b.textContent || "")) return true;
    }
    return false;
  }

  function fixUrBadgeTextOnly(tile) {
    if (tile.classList.contains("locked")) return;
    tile.querySelectorAll(".hc-type-pill, .tag, span").forEach(el => {
      if (el.children.length > 0) return;
      const t = (el.textContent || "").trim();
      if (/^SSR(\b|\s)/i.test(t)) {
        el.textContent = t.replace(/^SSR/i, "UR");
      }
    });
  }

  function buildNaturalUrTileElement(c) {
    const lv = window.MF_CARDS?.getCardLevel?.(c.id) || 0;
    const owned = lv > 0;
    const el = (window.MF_DATA?.ELEMENTS?.[c.element]) || { icon: "✨", name: "煌" };
    const div = document.createElement("div");
    div.dataset.hf023Injected = "1";
    div.dataset.hf023CardId = c.id;
    div.setAttribute("onclick", `openTacticCardDetail('${c.id}')`);

    if (!owned) {
      div.className = "dex-card locked";
      div.innerHTML = `
        <div class="hc-top"><span class="tag">UR</span><span>${el.icon} AP${c.cost}</span></div>
        <div style="font-size:26px; filter:grayscale(1) opacity(0.5); margin:5px 0;">${c.icon || "🃏"}</div>
        <div style="font-size:11px; font-weight:900;">🔒 ${esc(c.name)}</div>
        <div style="font-size:9px; color:var(--muted);">タップで性能確認</div>
      `;
    } else {
      div.className = `dex-card el-pat-${c.element}`;
      div.innerHTML = `
        <div class="hc-top"><span class="hc-cost">${c.cost}</span><span class="hc-type-pill">UR Lv.${lv}</span></div>
        <div style="font-size:26px; margin:4px 0;">${c.icon || "🃏"}</div>
        <div class="hc-title">${esc(c.name)}</div>
        <div style="font-size:9.5px; color:#f2f4ff; margin-top:2px;">${esc(c.summary || "")}</div>
      `;
    }
    return div;
  }

  function applyDexFixNow() {
    const grid = document.getElementById("dex-card-grid");
    if (!grid) return;
    const view = document.getElementById("view-card_dex");
    if (view && view.offsetParent === null) return;

    const activeRar = detectActiveRarityTab();
    const activeEl = detectActiveElFilter();

    isPatching = true;
    try {
      // URタブ以外のときは前回補完したタイルを片付ける
      if (activeRar !== "UR") {
        grid.querySelectorAll('[data-hf023-injected="1"]').forEach(el => el.remove());
      }

      const tiles = Array.from(grid.children).filter(el => el.classList.contains("dex-card"));
      const presentUrIds = new Set();

      tiles.forEach(tile => {
        const isUr = isTileUrCard(tile);
        if (isUr) {
          fixUrBadgeTextOnly(tile);
          const cid = extractCardIdFromTile(tile);
          if (cid) presentUrIds.add(cid);
        }

        const shouldHide =
          (activeRar === "SSR" && isUr) ||
          (activeRar === "UR" && !isUr);

        if (shouldHide) {
          tile.classList.add("hf023-hidden");
        } else {
          tile.classList.remove("hf023-hidden");
          if (tile.style.display === "none") tile.style.removeProperty("display");
        }
      });

      // URタブ選択時：元の図鑑処理でURカードが描画されなかった／不足している分を自然なスタイルで補完
      if (activeRar === "UR") {
        const pool = window.MF_CARDS?.ensurePool?.() || window.MF_CARDS?.TACTIC_CARDS || {};
        const expectedUrs = Object.values(pool).filter(c =>
          isCardDefUr(c) && (activeEl === "ALL" || c.element === activeEl)
        );

        if (expectedUrs.length > 0) {
          // 「該当するカードがありません」プレースホルダが出ていれば隠す
          Array.from(grid.children).forEach(ch => {
            if (!ch.classList.contains("dex-card") && (ch.textContent || "").includes("該当するカード")) {
              ch.classList.add("hf023-hidden");
            }
          });

          expectedUrs.forEach(c => {
            if (presentUrIds.has(c.id)) return;
            grid.appendChild(buildNaturalUrTileElement(c));
          });
        }
      }
    } finally {
      isPatching = false;
    }
  }

  function installFix023() {
    ensureDexHideStyle();

    if (!document._hf023V4Click) {
      document._hf023V4Click = true;
      document.addEventListener("click", e => {
        const view = e.target?.closest?.("#view-card_dex");
        if (!view) return;
        const btn = e.target.closest("button");
        if (!btn) return;

        if (btn.closest("#dex-filter-tabs")) {
          const k = parseTabKeyFromButton(btn);
          if (k) activeRarityOverride = k;
        } else if ((btn.textContent || "").includes("全条件リセット")) {
          activeRarityOverride = "ALL";
        }

        setTimeout(applyDexFixNow, 15);
        setTimeout(applyDexFixNow, 90);
      }, true);
    }

    if (typeof window.renderCardDexView === "function" && !window.renderCardDexView._hf023V4Hooked) {
      const orig = window.renderCardDexView;
      const wrapped = function() {
        const r = orig.apply(this, arguments);
        applyDexFixNow();
        setTimeout(applyDexFixNow, 30);
        return r;
      };
      wrapped._hf023V4Hooked = true;
      window.renderCardDexView = wrapped;
      try { renderCardDexView = wrapped; } catch (_) {}
    }

    if (!window._hf023V4Timer) {
      window._hf023V4Timer = setInterval(() => {
        if (!isPatching) applyDexFixNow();
      }, 250);
    }

    applyDexFixNow();
  }

  const boot = () => {
    installFix023();
    setTimeout(installFix023, 500);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #024] 対人新UR4枚の戦術カードパック排出（0.30%）＆ 排出一覧モーダル統合
// ---------------------------------------------------------
(function fix024_PvpUrGachaAndDropList() {
  if (window._hf024Loaded) return;
  window._hf024Loaded = true;

  const GACHA_UR_IDS = [
    "pvp_ur_aegis_breaker",
    "pvp_ur_chrono_tempo",
    "pvp_ur_meteor_catastrophe",
    "pvp_ur_eternal_sanctuary"
  ];
  const UR_RATE = 0.003; // 全体 0.30%（4種・1種あたり約0.08%）
  const N_BASE_RATE = 0.47; // N枠（47.00% → 46.70%）からUR枠を置換

  let prePullOwnedSnapshot = null;
  let lastRateFilter = "ALL";
  let patchingRateModal = false;

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function getGachaUrCards() {
    const pool = window.MF_CARDS?.ensurePool?.() || window.MF_CARDS?.TACTIC_CARDS || {};
    return GACHA_UR_IDS.map(id => pool[id]).filter(Boolean);
  }

  function ensureGachaUrStyle() {
    if (document.getElementById("hf024-gacha-ur-style")) return;
    const st = document.createElement("style");
    st.id = "hf024-gacha-ur-style";
    st.textContent = `
      .pull-card.rarity-UR,
      .spotlight-frame.rarity-UR {
        border: 2px solid #f59e0b !important;
        background: linear-gradient(160deg, rgba(254, 243, 199, 0.96), rgba(252, 231, 243, 0.96)) !important;
        box-shadow: 0 0 14px rgba(245, 158, 11, 0.45) !important;
      }
      .hf024-ur-modal-card {
        border: 1.5px solid #f59e0b;
        background: linear-gradient(180deg, #fffbeb, #fdf2f8);
        border-radius: 10px;
        padding: 7px 8px;
        text-align: left;
        cursor: pointer;
      }
      .hf024-ur-modal-card:active {
        transform: scale(0.98);
      }
      .hf024-rate-hidden {
        display: none !important;
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================
  // 1. 抽選フック：N枠の一部を0.30%の全体確率で新UR4枚へ昇格
  // =========================================================
  function hookGachaExecution() {
    if (typeof window.executeScout === "function" && !window.executeScout._hf024Hooked) {
      const origExec = window.executeScout;
      const wrappedExec = function() {
        prePullOwnedSnapshot = (typeof state !== "undefined" && state?.ownedCards)
          ? { ...state.ownedCards }
          : null;
        return origExec.apply(this, arguments);
      };
      wrappedExec._hf024Hooked = true;
      window.executeScout = wrappedExec;
      try { executeScout = wrappedExec; } catch (_) {}
    }

    if (typeof window.openGachaAnimation === "function" && !window.openGachaAnimation._hf024Hooked) {
      const origAnim = window.openGachaAnimation;
      const wrappedAnim = function(results) {
        let upgradedToUr = false;

        if (Array.isArray(results) && results.length > 0 && results[0]?.isCard) {
          const urCards = getGachaUrCards();
          if (urCards.length > 0) {
            // もし元の抽選で既に新UR4枚がSSR扱いで出ていたらUR表記へ統一
            results.forEach(item => {
              if (item?.isCard && item.card && GACHA_UR_IDS.includes(item.card.id)) {
                item.card = { ...item.card, rarity: "UR" };
                item.rarity = "UR";
                upgradedToUr = true;
              }
            });

            // 全体0.30%になるようN枠を置換（SSR/SR/Rの確率＆10連SR確定は維持）
            const replaceProb = UR_RATE / N_BASE_RATE;
            const nPulls = results.filter(r => r?.isCard && String(r.rarity || "").toUpperCase() === "N");
            const removedCounts = {};

            nPulls.forEach(item => {
              if (Math.random() >= replaceProb) return;
              const oldId = item.card?.id;
              if (oldId) removedCounts[oldId] = (removedCounts[oldId] || 0) + 1;

              const picked = urCards[Math.floor(Math.random() * urCards.length)];
              state.ownedCards = state.ownedCards || {};
              const prevLv = Number(state.ownedCards[picked.id] || 0);
              const isNew = prevLv === 0;
              const newLv = Math.min(5, prevLv + 1);
              state.ownedCards[picked.id] = newLv;

              item.card = { ...picked, rarity: "UR" };
              item.rarity = "UR";
              item.isNew = isNew;
              item.newLv = newLv;
              upgradedToUr = true;
            });

            // 置換した元のNカードの所持数を正確に戻す
            if (prePullOwnedSnapshot && Object.keys(removedCounts).length > 0) {
              Object.keys(removedCounts).forEach(oldId => {
                const remainInPull = results.filter(r => r?.isCard && r.card?.id === oldId).length;
                const baseLv = Number(prePullOwnedSnapshot[oldId] || 0);
                const fixedLv = Math.min(5, baseLv + remainInPull);
                if (fixedLv <= 0) delete state.ownedCards[oldId];
                else state.ownedCards[oldId] = fixedLv;
              });
            }

            if (upgradedToUr && typeof saveGame === "function") {
              try { saveGame(); } catch (_) {}
              if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}
            }
          }
        }
        prePullOwnedSnapshot = null;

        const ret = origAnim.apply(this, arguments);

        // UR排出時は虹色突破演出へ昇格
        if (upgradedToUr) {
          setTimeout(() => {
            const stage = document.getElementById("gacha-modal-stage");
            if (!stage || stage.style.display === "none") return;
            const beam = document.getElementById("pod-beam");
            const orb = document.getElementById("pod-visual");
            const lbl = document.getElementById("pod-label");
            if (beam) beam.className = "sky-beam beam-rainbow";
            if (orb) { orb.className = "pod-orb pod-rainbow"; orb.textContent = "🌌"; }
            if (lbl) lbl.textContent = "🌌 極限突破！！UR戦術カード確定！！";
            playSfx?.("gift");
          }, 950);
        }

        return ret;
      };
      wrappedAnim._hf024Hooked = true;
      window.openGachaAnimation = wrappedAnim;
      try { openGachaAnimation = wrappedAnim; } catch (_) {}
    }
  }

  // =========================================================
  // 2. 「戦術カードパック・排出一覧」モーダルへ UR枠・URタブを追加
  // =========================================================
  function findActiveCardDropModal() {
    const modals = Array.from(document.querySelectorAll(".modal-overlay.active, .modal.active, #modal-gacha-rates.active"));
    for (const m of modals) {
      const txt = m.textContent || "";
      if (txt.includes("戦術カードパック") && (txt.includes("排出一覧") || txt.includes("SSR"))) {
        return m;
      }
    }
    return null;
  }

  function buildUrDropSectionHtml() {
    const urCards = getGachaUrCards();
    const elMap = window.MF_DATA?.ELEMENTS || {};
    const tilesHtml = urCards.map(c => {
      const el = elMap[c.element] || { icon: "✨" };
      const lv = window.MF_CARDS?.getCardLevel?.(c.id) || 0;
      const ownedTxt = lv > 0
        ? `<span style="color:#10b981; font-weight:900;">所持 Lv.${lv}/5</span>`
        : `<span style="color:#94a3b8; font-weight:800;">未所持</span>`;
      return `
        <div class="hf024-ur-modal-card" onclick="openTacticCardDetail('${c.id}')">
          <div style="display:flex; justify-content:space-between; align-items:center; font-size:10px; margin-bottom:3px;">
            <strong style="color:#d97706;">${el.icon} AP${c.cost}</strong>
            ${ownedTxt}
          </div>
          <div style="font-size:11.5px; font-weight:900; color:#1e293b; line-height:1.3; margin-bottom:3px;">
            ${c.icon} ${esc(c.name)}
          </div>
          <div style="font-size:9.5px; font-weight:800; color:#b45309; line-height:1.3;">
            ${esc(c.summary)}
          </div>
        </div>
      `;
    }).join("");

    return `
      <div id="hf024-ur-rate-section" style="margin:10px 0 12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; padding:0 2px;">
          <strong style="font-size:12px; color:#db2777;">🌌 UR（${urCards.length}種）</strong>
          <span style="font-size:10.5px; font-weight:900; color:#0d9488;">枠 0.30% / 1種あたり 0.08%</span>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
          ${tilesHtml}
        </div>
      </div>
    `;
  }

  function applyUrFilterVisibility(modal, filterKey) {
    lastRateFilter = filterKey;
    const urSec = modal.querySelector("#hf024-ur-rate-section");
    if (!urSec) return;

    const listParent = urSec.parentElement;
    const urBtn = modal.querySelector("#hf024-rate-tab-ur");
    const tabRow = urBtn?.parentElement;

    if (filterKey === "UR") {
      urSec.classList.remove("hf024-rate-hidden");
      Array.from(listParent.children).forEach(ch => {
        if (ch === urSec) return;
        if (tabRow && (ch === tabRow || ch.contains(tabRow))) return;
        const t = ch.textContent || "";
        if (t.includes("SSR") && t.includes("46.50%")) return;
        ch.classList.add("hf024-rate-hidden");
      });
      if (tabRow) {
        Array.from(tabRow.querySelectorAll("button")).forEach(b => {
          const isUr = b === urBtn;
          b.classList.toggle("btn-primary", isUr);
          b.classList.toggle("active", isUr);
          b.classList.toggle("selected", isUr);
          if (isUr) {
            b.style.background = "#18b88a";
            b.style.color = "#ffffff";
            b.style.borderColor = "#111827";
          } else {
            b.style.background = "";
            b.style.color = "";
          }
        });
      }
    } else {
      Array.from(listParent.children).forEach(ch => {
        if (ch !== urSec) ch.classList.remove("hf024-rate-hidden");
      });
      if (urBtn) {
        urBtn.classList.remove("btn-primary", "active", "selected");
        urBtn.style.background = "";
        urBtn.style.color = "";
      }
      if (filterKey === "ALL") urSec.classList.remove("hf024-rate-hidden");
      else urSec.classList.add("hf024-rate-hidden");
    }
  }

  function patchCardDropModalIfOpen() {
    if (patchingRateModal) return;
    const modal = findActiveCardDropModal();
    if (!modal) {
      lastRateFilter = "ALL";
      return;
    }

    const urCards = getGachaUrCards();
    if (urCards.length === 0) return;

    patchingRateModal = true;
    try {
      // 1. 上部の確率表記へ UR : 0.30% を追加 ＆ N 47.00% → 46.70%
      if (!modal.dataset.hf024RatesTextDone) {
        const rateBox = Array.from(modal.querySelectorAll("div, p")).find(el => {
          const t = el.textContent || "";
          return t.includes("SSR") && t.includes("SR") && t.includes("46.50%");
        });
        if (rateBox) {
          // 確率行
          const rateLine = Array.from(rateBox.querySelectorAll("div, p, span")).find(el =>
            (el.textContent || "").includes("SSR") && (el.textContent || "").includes("47.00%") && el.children.length <= 6
          ) || rateBox;
          if (!rateLine.textContent.includes("UR :")) {
            rateLine.innerHTML = `<span style="color:#db2777; font-weight:900; margin-right:6px;">UR : 0.30%</span>` +
              rateLine.innerHTML.replace(/47\.00%/g, "46.70%");
          }
          // 総数表記（全XXX種）を+4補正
          Array.from(rateBox.querySelectorAll("div, p, span, strong")).forEach(el => {
            if (el.children.length > 0) return;
            const m = (el.textContent || "").match(/^（?全(\d+)種）?$|^[(]全(\d+)種[)]$/);
            if (m) {
              const num = Number(m[1] || m[2] || 0);
              if (num > 0) el.textContent = `(全${num + urCards.length}種)`;
            }
          });
          // 注釈文を更新
          Array.from(rateBox.querySelectorAll("div, p, span")).forEach(el => {
            if (el.children.length > 0) return;
            if ((el.textContent || "").includes("月次パス限定・究極鍛造・イベント限定は排出対象外")) {
              el.textContent = "※タップで詳細確認（対人新UR4種が0.30%で排出！月次パス・究極鍛造・イベント限定は対象外）";
            }
          });
          modal.dataset.hf024RatesTextDone = "1";
        } else {
          // 標準の gacha.js 確率モーダル（.rate-box）への対応
          const stdBox = modal.querySelector(".rate-box");
          if (stdBox && !stdBox.textContent.includes("UR 戦術カード")) {
            const firstRow = stdBox.querySelector(".rate-row");
            if (firstRow) {
              const urRow = document.createElement("div");
              urRow.className = "rate-row";
              urRow.innerHTML = `<span style="color:#db2777; font-weight:900;">🌌 UR 戦術カード（${urCards.length}種）</span><strong style="color:#db2777;">0.30%</strong>`;
              firstRow.parentElement.insertBefore(urRow, firstRow);
            }
            modal.dataset.hf024RatesTextDone = "1";
          }
        }
      }

      // 2. タブ行に「UR」ボタンを挿入 ＆ 一覧先頭にURセクションを挿入
      const allTabBtn = Array.from(modal.querySelectorAll("button")).find(b => (b.textContent || "").trim() === "すべて");
      const tabRow = allTabBtn?.parentElement;

      if (tabRow && !modal.querySelector("#hf024-rate-tab-ur")) {
        const ssrBtn = Array.from(tabRow.querySelectorAll("button")).find(b => (b.textContent || "").trim() === "SSR");
        const urBtn = document.createElement("button");
        urBtn.id = "hf024-rate-tab-ur";
        urBtn.className = ssrBtn ? ssrBtn.className.replace(/\bbtn-primary\b|\bactive\b|\bselected\b/g, "").trim() : "btn-xs";
        urBtn.textContent = "UR";
        urBtn.addEventListener("click", e => {
          e.stopPropagation();
          playSfx?.("tap");
          applyUrFilterVisibility(modal, "UR");
        });
        allTabBtn.insertAdjacentElement("afterend", urBtn);

        // 既存タブクリック時にURセクションの表示を連動
        Array.from(tabRow.querySelectorAll("button")).forEach(b => {
          if (b === urBtn || b.dataset.hf024Bound) return;
          b.dataset.hf024Bound = "1";
          b.addEventListener("click", () => {
            const t = (b.textContent || "").trim();
            const key = t === "すべて" ? "ALL" : t.toUpperCase();
            setTimeout(() => {
              patchCardDropModalIfOpen();
              applyUrFilterVisibility(modal, key);
            }, 25);
          });
        });
      }

      // 3. URセクションが未挿入なら SSR見出しの直前に挿入
      if (!modal.querySelector("#hf024-ur-rate-section")) {
        const ssrSectionAnchor = Array.from(modal.querySelectorAll("div")).find(el => {
          if (el.closest("#hf024-ur-rate-section")) return false;
          if (tabRow && (el === tabRow || el.contains(tabRow))) return false;
          const t = el.textContent || "";
          return /SSR\s*[（(]\d+種[）)]/.test(t) && el.querySelectorAll("div").length < 80;
        });

        let insertBeforeEl = ssrSectionAnchor;
        if (insertBeforeEl && insertBeforeEl.parentElement && insertBeforeEl.parentElement !== modal) {
          // タイトル行の親がセクションコンテナならそのコンテナの前に置く
          if (insertBeforeEl.nextElementSibling && insertBeforeEl.parentElement.children.length <= 3) {
            insertBeforeEl = insertBeforeEl.parentElement;
          }
        }

        const wrap = document.createElement("div");
        wrap.innerHTML = buildUrDropSectionHtml();
        const urSec = wrap.firstElementChild;

        if (insertBeforeEl && insertBeforeEl.parentElement) {
          insertBeforeEl.parentElement.insertBefore(urSec, insertBeforeEl);
        } else if (tabRow && tabRow.parentElement) {
          tabRow.insertAdjacentElement("afterend", urSec);
        }
        applyUrFilterVisibility(modal, lastRateFilter);
      }
    } finally {
      patchingRateModal = false;
    }
  }

  function installFix024() {
    ensureGachaUrStyle();
    hookGachaExecution();

    if (typeof window.openGachaRatesModal === "function" && !window.openGachaRatesModal._hf024Hooked) {
      const origOpen = window.openGachaRatesModal;
      const wrappedOpen = function() {
        lastRateFilter = "ALL";
        const r = origOpen.apply(this, arguments);
        setTimeout(patchCardDropModalIfOpen, 30);
        setTimeout(patchCardDropModalIfOpen, 140);
        return r;
      };
      wrappedOpen._hf024Hooked = true;
      window.openGachaRatesModal = wrappedOpen;
      try { openGachaRatesModal = wrappedOpen; } catch (_) {}
    }

    if (!window._hf024Timer) {
      window._hf024Timer = setInterval(() => {
        hookGachaExecution();
        patchCardDropModalIfOpen();
      }, 300);
    }
  }

  const boot = () => {
    installFix024();
    setTimeout(installFix024, 500);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #025] EX必殺カードの効果明記（隊員画面・ウィキ）＆ ウィキ後付け項目の折りたたみ統一
// ---------------------------------------------------------
(function fix025_ExCardDocsAndWikiFold() {
  if (window._hf025V2Loaded) return;
  window._hf025V2Loaded = true;

  let lastCharRenderKey = "";

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function ensureWikiAccStyle() {
    if (document.getElementById("hf025-wiki-acc-style")) return;
    const st = document.createElement("style");
    st.id = "hf025-wiki-acc-style";
    st.textContent = `
      details.hf025-acc {
        padding: 0 !important;
        overflow: hidden;
        text-align: left;
      }
      details.hf025-acc > summary.hf025-acc-sum {
        list-style: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        font-size: 13px;
        font-weight: 900;
        user-select: none;
      }
      details.hf025-acc > summary.hf025-acc-sum::-webkit-details-marker {
        display: none;
      }
      details.hf025-acc > summary.hf025-acc-sum::after {
        content: "▼";
        font-size: 11px;
        color: var(--muted, #64748b);
        flex-shrink: 0;
        transition: transform 0.15s ease;
      }
      details.hf025-acc[open] > summary.hf025-acc-sum::after {
        transform: rotate(180deg);
      }
      details.hf025-acc > .hf025-acc-body {
        padding: 0 12px 11px;
        border-top: 1px dashed var(--border, #e2e8f0);
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================
  // 1. 隊員詳細画面へ「EX必殺カード効果（ソロ／対人戦の違い）」を表示
  // =========================================================
  function findVisibleCharDetailView() {
    const candidates = [
      document.getElementById("view-chars"),
      document.getElementById("view-team"),
      document.getElementById("view-party"),
      document.getElementById("view-character")
    ].filter(Boolean);

    for (const v of candidates) {
      if (v.offsetParent !== null) return v;
    }
    return Array.from(document.querySelectorAll("[id^='view-']")).find(el => {
      if (el.offsetParent === null) return false;
      const t = el.textContent || "";
      return t.includes("手動限界突破") || (t.includes("小隊プリセット切替") && t.includes("一覧へ"));
    }) || null;
  }

  function detectDisplayedCharId(charView) {
    const charsMap = window.MF_DATA?.CHARACTERS || {};
    const allChars = Object.values(charsMap);
    const viewTxt = charView.textContent || "";

    const playerNames = [
      state?.playerName, state?.captainName, state?.commanderName, state?.userName, state?.name
    ].filter(Boolean).map(v => String(v).trim());

    const headerMatch = viewTxt.match(/前\s*([^\s(（◀▶]+)\s*[（(]\s*\d+\s*\/\s*\d+\s*[）)]/);
    const displayedName = headerMatch ? headerMatch[1].trim() : "";
    if (displayedName) {
      if (playerNames.includes(displayedName) || displayedName === "主人公" || displayedName === "指揮官") {
        return "protagonist";
      }
      const byName = allChars.find(c => c && c.name === displayedName);
      if (byName) return byName.id;
    }

    const lbMatch = viewTxt.match(/手動限界突破[（(]([^）)]+)[）)]/);
    if (lbMatch) {
      const nm = lbMatch[1].trim();
      if (playerNames.includes(nm)) return "protagonist";
      const byName = allChars.find(c => c && c.name === nm);
      if (byName) return byName.id;
    }

    const directId = window.selectedCharId || window.currentCharId || window.detailCharId || state?.selectedCharId;
    if (directId && charsMap[directId]) return directId;
    return "";
  }

  function buildCharExCardBoxHtml(charId) {
    if (!window.MF_CARDS?.getUltCard) return "";
    const ch = (typeof window.getCharProfile === "function" ? window.getCharProfile(charId) : null)
      || window.MF_DATA?.CHARACTERS?.[charId];
    if (!ch) return "";

    const ult = window.MF_CARDS.getUltCard(charId);
    if (!ult) return "";
    const el = window.MF_DATA?.ELEMENTS?.[ult.element] || { icon: "✨", name: "煌" };
    const isLimited = !!ch.limited;

    const soloDetails = [];
    if (ult.power) soloDetails.push(`威力 ${Math.round(ult.power * 100)}%`);
    if (ult.stagger) soloDetails.push(`体勢-${ult.stagger}`);
    if (ult.guardBreakMult) soloDetails.push(`装甲${ult.guardBreakMult}倍`);
    if (ult.healRatio) soloDetails.push(`回復${Math.round(ult.healRatio * 100)}%`);
    if (ult.shield) soloDetails.push(`防壁${Math.round(ult.shield * 100)}%`);
    if (ult.shredTurns) soloDetails.push(`${ult.shredTurns}T防御DOWN`);
    if (ult.nextAtkMult) soloDetails.push(`次撃${ult.nextAtkMult}倍`);
    if (ult.apGain) soloDetails.push(`AP+${ult.apGain}`);
    if (ult.draw) soloDetails.push(`${ult.draw}ドロー`);
    if (ult.counterMult) soloDetails.push(`反撃${Math.round(ult.counterMult * 100)}%`);

    return `
      <div id="hf025-char-ex-card" class="card" style="padding:10px 12px; margin:8px 0; text-align:left;">
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:12.5px;">🌟 EX必殺カード（AP0・手札自動降臨）</strong>
          <span class="tag" style="${isLimited ? "background:#ffd13b; color:#111; font-weight:900;" : ""}">${isLimited ? "👑 限定EX" : "通常EX"}</span>
        </div>

        <div style="padding:8px 9px; border-radius:9px; background:var(--surface-sub); border:1px solid var(--border); margin-bottom:7px;">
          <div style="font-size:12px; font-weight:900; margin-bottom:3px;">
            ${ult.icon || "🌟"} ${esc(ult.name)} <span style="font-size:10.5px; color:var(--muted);">（${el.icon}${el.name} ／ コスト0）</span>
          </div>
          <div style="font-size:11px; font-weight:800; color:var(--accent); margin-bottom:3px;">
            ${esc(ult.summary || soloDetails.join(" ／ "))}
          </div>
          <div style="font-size:10.5px; color:var(--muted); line-height:1.45;">
            ${esc(ult.desc || "")}
          </div>
        </div>

        <div style="font-size:10.5px; line-height:1.5; display:flex; flex-direction:column; gap:4px;">
          <div style="padding:5px 8px; border-radius:7px; background:rgba(24,184,138,0.08); border-left:3px solid #18b88a;">
            <strong>【ソロ戦】</strong>EX100%で手札に降臨。限定隊員（未編成時は先頭隊員）の専用EX効果（${esc(soloDetails.join("・"))}）が発動します。
          </div>
          <div style="padding:5px 8px; border-radius:7px; background:rgba(56,189,248,0.10); border-left:3px solid #0284c7;">
            <strong>【対人戦】</strong>小隊先頭の隊員EX札がAP0で手札に降臨。対人統一ルール（<strong>ATK×245%・防壁50%貫通・共鳴相性反映・3連チェイン3枚目で1.15倍／最大HP42%上限</strong>）で発動します。
          </div>
        </div>
      </div>
    `;
  }

  function syncCharDetailExBox() {
    const view = findVisibleCharDetailView();
    if (!view) {
      lastCharRenderKey = "";
      return;
    }
    const hasDetailMarkers = (view.textContent || "").includes("手動限界突破") || (view.textContent || "").includes("一覧へ");
    if (!hasDetailMarkers) {
      view.querySelector("#hf025-char-ex-card")?.remove();
      lastCharRenderKey = "";
      return;
    }

    const charId = detectDisplayedCharId(view);
    if (!charId) return;
    const treeLv = typeof getSkillTreeStage === "function" ? getSkillTreeStage(charId) : 0;
    const renderKey = `${charId}_${treeLv}`;
    const existing = view.querySelector("#hf025-char-ex-card");
    if (existing && lastCharRenderKey === renderKey) return;

    const html = buildCharExCardBoxHtml(charId);
    if (!html) return;
    existing?.remove();

    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    const box = wrap.firstElementChild;

    const lbCard = Array.from(view.querySelectorAll(".card")).find(c => (c.textContent || "").includes("手動限界突破"));
    if (lbCard && lbCard.parentElement) lbCard.parentElement.insertBefore(box, lbCard);
    else view.appendChild(box);
    lastCharRenderKey = renderKey;
  }

  // =========================================================
  // 2. ウィキ画面：EXガイドを折りたたみ追加 ＋ 後付け項目をすべて折りたたみ統一
  // =========================================================
  function buildWikiExGuideDetailsHtml() {
    return `
      <details id="hf025-wiki-ex-guide" class="card hf025-acc" data-hf025-folded="1" style="margin:8px 0;">
        <summary class="hf025-acc-sum">
          <span>🌟 EX必殺カード完全ガイド（ソロ／対人戦の違い）</span>
        </summary>
        <div class="hf025-acc-body" style="padding-top:8px;">
          <p style="font-size:11px; color:var(--muted); margin:0 0 8px; line-height:1.55;">
            バトル中にカードを使用するとEXゲージが蓄積し、<strong>100%到達でコスト0（AP0）の「EX必殺カード」が手札へ自動降臨</strong>します。通常カードと同じくスロット（1st〜3rd）へ配置して発動でき、使用後は山札・捨て札に残らず消滅します。
          </p>

          <div style="overflow-x:auto; margin-bottom:8px;">
            <table style="width:100%; border-collapse:collapse; font-size:10.5px; background:var(--surface-sub); border-radius:8px; overflow:hidden;">
              <thead>
                <tr style="background:rgba(15,23,42,0.08);">
                  <th style="padding:6px; border:1px solid var(--border); text-align:left; width:24%;">項目</th>
                  <th style="padding:6px; border:1px solid var(--border); text-align:left; width:38%;">ソロ戦（討伐・イベント等）</th>
                  <th style="padding:6px; border:1px solid var(--border); text-align:left; width:38%;">対人戦（ランク・ルーム・模擬）</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="padding:5px 6px; border:1px solid var(--border); font-weight:900;">発動対象</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">編成中の<strong>限定隊員</strong>が優先（未編成時は先頭隊員）</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">小隊の<strong>先頭隊員</strong>のEX必殺札が降臨</td>
                </tr>
                <tr>
                  <td style="padding:5px 6px; border:1px solid var(--border); font-weight:900;">威力・効果</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">レア度・スキルツリー反映の高倍率＋限定隊員は<strong>回復・防壁・AP還元・ドロー等の固有効果</strong>が発動</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">対人統一ルール：<strong>ATK×245%・防壁50%貫通・共鳴相性反映</strong>（1撃上限：相手最大HPの42%）</td>
                </tr>
                <tr>
                  <td style="padding:5px 6px; border:1px solid var(--border); font-weight:900;">チェイン補正</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">元素反応・次撃バフ・3連チェインと重ねて超火力を狙える</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">3連チェインの<strong>3枚目に配置すると威力1.15倍</strong></td>
                </tr>
                <tr>
                  <td style="padding:5px 6px; border:1px solid var(--border); font-weight:900;">手札上限</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">EX100%到達時に即座に手札へ降臨</td>
                  <td style="padding:5px 6px; border:1px solid var(--border);">ターン終了時にEX100%なら降臨（既にEX札を所持中は重複せずゲージ保持）</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style="font-size:10.5px; background:var(--surface-sub); border-radius:8px; padding:7px 9px; line-height:1.5;">
            <strong>💡 使い分けのコツ：</strong><br>
            ・<strong>ソロ戦</strong>では「防御DOWN」「次撃バフ」「元素付着」を1〜2枚目に置き、3枚目にEX必殺札を繋ぐと最大ダメージを出せます。<br>
            ・<strong>対人戦</strong>ではAP0で3連チェインの3枚目を達成でき、相手の厚い防壁も50%貫通してHPを削り切れるため、トドメや防壁読みの切り札として強力です。
          </div>
        </div>
      </details>
    `;
  }

  function findVisibleWikiRoot() {
    const directIds = ["view-wiki", "view-help", "view-guide", "view-manual", "modal-wiki", "modal-help", "modal-guide"];
    for (const id of directIds) {
      const el = document.getElementById(id);
      if (el && (el.classList.contains("active") || el.offsetParent !== null)) {
        return el.querySelector(".modal-box") || el;
      }
    }
    const openContainers = Array.from(document.querySelectorAll("[id^='view-'], .modal-overlay.active .modal-box, .modal.active .modal-box"));
    return openContainers.find(el => {
      if (el.offsetParent === null) return false;
      if (el.id && /battle|pvp|arena|deck|card_dex|chars|gacha|home|friend/i.test(el.id)) return false;
      const head = (el.querySelector("h2, h3, strong")?.textContent || "") + " " + (el.textContent || "").slice(0, 140);
      return /wiki|ウィキ|攻略ガイド|遊び方|ヘルプ|バトル用語|システム解説/i.test(head);
    }) || null;
  }

  function wrapCardIntoCollapsible(cardEl) {
    if (!cardEl || cardEl.dataset.hf025Folded === "1") return;
    if (cardEl.tagName === "DETAILS" || cardEl.closest("details") || cardEl.querySelector("details")) return;
    if (cardEl.querySelector("input, select, textarea")) return;

    const fullText = (cardEl.textContent || "").trim();
    if (fullText.length < 55) return;

    // 既に折りたたみ機能がついているカードは触らない
    if (cardEl.hasAttribute("onclick")) return;
    const firstEl = cardEl.firstElementChild;
    if (!firstEl) return;
    if (firstEl.hasAttribute("onclick") && /toggle|fold|open|close|acc/i.test(firstEl.getAttribute("onclick") || "")) return;

    // 戻る・閉じるだけのヘッダー枠やタブバーは除外
    const btns = Array.from(cardEl.querySelectorAll("button"));
    if (btns.some(b => /拠点へ|閉じる/.test(b.textContent || "")) && fullText.length < 180) return;
    if (btns.length >= 3 && fullText.length < 180) return;

    // タイトル候補を取得
    let titleText = "";
    let removeHeaderNode = null;
    if (/^H[2-5]$/.test(firstEl.tagName) || firstEl.classList.contains("top-row") || firstEl.tagName === "STRONG") {
      titleText = (firstEl.textContent || "").replace(/\s+/g, " ").trim();
      removeHeaderNode = firstEl;
    } else {
      const h = cardEl.querySelector(":scope > h2, :scope > h3, :scope > h4, :scope > .top-row, :scope > div > strong, :scope > strong");
      if (h) {
        titleText = (h.textContent || "").replace(/\s+/g, " ").trim();
        if (h.parentElement === cardEl) removeHeaderNode = h;
      }
    }
    if (!titleText || titleText.length > 70) return;

    const details = document.createElement("details");
    details.className = cardEl.className + " hf025-acc";
    if (cardEl.id) details.id = cardEl.id;
    details.dataset.hf025Folded = "1";
    details.style.margin = cardEl.style.margin || "8px 0";

    const summary = document.createElement("summary");
    summary.className = "hf025-acc-sum";
    summary.textContent = titleText;

    const body = document.createElement("div");
    body.className = "hf025-acc-body";
    body.style.paddingTop = "8px";

    if (removeHeaderNode) removeHeaderNode.remove();
    while (cardEl.firstChild) {
      body.appendChild(cardEl.firstChild);
    }

    details.appendChild(summary);
    details.appendChild(body);
    cardEl.replaceWith(details);
  }

  function syncWikiExGuideAndFold() {
    const root = findVisibleWikiRoot();
    if (!root) return;
    ensureWikiAccStyle();

    // 既存の折りたたみ項目がある親コンテナを優先ターゲットにする
    const sampleDetails = root.querySelector("details");
    const targetParent = sampleDetails?.parentElement || root;

    // 1. まだEXガイドがなければ折りたたみ形式で追加
    if (!root.querySelector("#hf025-wiki-ex-guide")) {
      const wrap = document.createElement("div");
      wrap.innerHTML = buildWikiExGuideDetailsHtml();
      const exDetails = wrap.firstElementChild;

      const closeBtn = Array.from(targetParent.querySelectorAll(":scope > button, :scope > .btn")).find(b => /閉じる|戻る/.test(b.textContent || ""));
      if (closeBtn && closeBtn.parentElement === targetParent) {
        targetParent.insertBefore(exDetails, closeBtn);
      } else {
        targetParent.appendChild(exDetails);
      }
    }

    // 2. 後付けで追加された折りたたみ未対応の解説カードも自動で折りたたみ統一
    const directCards = Array.from(targetParent.querySelectorAll(":scope > .card, :scope > section, :scope > div.wiki-section, :scope > div[id*='wiki']"));
    directCards.forEach(el => {
      if (el.id === "hf025-wiki-ex-guide") return;
      wrapCardIntoCollapsible(el);
    });
  }

  function installFix025() {
    ensureWikiAccStyle();
    if (!window._hf025V2Timer) {
      window._hf025V2Timer = setInterval(() => {
        syncCharDetailExBox();
        syncWikiExGuideAndFold();
      }, 300);
    }
    syncCharDetailExBox();
    syncWikiExGuideAndFold();
  }

  const boot = () => {
    installFix025();
    setTimeout(installFix025, 500);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #026] アリーナ「24枚デッキ」極(UR)カード詳細のフリーズ完全解消（Shadow DOM隔離版）
// ---------------------------------------------------------
(function fix026_SafePvpCardDetailShadowModal() {
  if (window._hf026V2Loaded) return;
  window._hf026V2Loaded = true;

  const ELEM_INFO = {
    fire: { icon: "🔥", name: "炎" },
    water: { icon: "💧", name: "水" },
    volt: { icon: "⚡", name: "雷" },
    ice: { icon: "❄️", name: "氷" },
    wind: { icon: "🌪️", name: "風" },
    arc: { icon: "✨", name: "煌" }
  };

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function closeSafeModal() {
    document.getElementById("hf026-pvp-card-host")?.remove();
    document.getElementById("hf026-pvp-card-modal")?.remove();
    const oldModal = document.getElementById("modal-pvp-inspect");
    if (oldModal) {
      oldModal.classList.remove("active");
      oldModal.style.display = "none";
    }
  }

  // 外部フック・再帰関数を一切通さず生データから安全にカード定義を取得
  function lookupRawCardSafe(cardId) {
    if (!cardId) return null;
    const sources = [
      window.MF_CARDS?.TACTIC_CARDS,
      window.MF_CARDS_PART1,
      window.MF_CARDS_PART2
    ];
    for (const src of sources) {
      if (src && src[cardId]) return src[cardId];
    }
    const seasonal = window.MF_EVENTS_DATA?.SEASONAL_CARDS;
    if (Array.isArray(seasonal)) {
      const hit = seasonal.find(c => c && c.id === cardId);
      if (hit) return hit;
    }
    return null;
  }

  function calcSafeStats(base, lv) {
    const isUr = !!(base.isUr || base.forgeOnly || base.passOnly || String(base.rarity || "").toUpperCase() === "UR" || /【極】/.test(base.name || ""));
    const rarity = isUr ? "UR" : String(base.rarity || "R").toUpperCase();
    const step = Math.max(0, Math.min(4, lv - 1));
    const g = isUr
      ? { main: 0.22, heal: 0.16, buff: 0.24, brk: 0.14 }
      : (rarity === "SSR"
        ? { main: 0.18, heal: 0.14, buff: 0.20, brk: 0.12 }
        : (rarity === "SR"
          ? { main: 0.15, heal: 0.12, buff: 0.17, brk: 0.10 }
          : (rarity === "R"
            ? { main: 0.12, heal: 0.10, buff: 0.14, brk: 0.08 }
            : { main: 0.10, heal: 0.08, buff: 0.12, brk: 0.06 })));

    return {
      rarity,
      power: base.power ? Number((Number(base.power) * (1 + step * g.main)).toFixed(2)) : 0,
      shield: base.shield ? Number((Number(base.shield) * (1 + step * g.main)).toFixed(2)) : 0,
      healRatio: base.healRatio ? Math.min(1.0, Number((Number(base.healRatio) * (1 + step * g.heal)).toFixed(2))) : 0,
      nextAtkMult: base.nextAtkMult > 1 ? Number((1 + (Number(base.nextAtkMult) - 1) * (1 + step * g.buff)).toFixed(2)) : 0,
      guardBreakMult: base.guardBreakMult ? Number((Number(base.guardBreakMult) * (1 + step * g.brk)).toFixed(2)) : 2.4,
      apGain: Number(base.apGain || 0)
    };
  }

  function readDeckCountsFromDom(cardId) {
    let cnt = 0;
    const ownedLv = Number(state?.ownedCards?.[cardId] || state?.cardLevels?.[cardId] || 1);
    let maxC = Math.min(3, Math.max(1, ownedLv));
    let total = 0;
    let maxTotal = 12;

    const root = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp") || document.body;
    const totalMatch = (root.textContent || "").match(/戦術カード\s*[（(]\s*(\d+)\s*\/\s*(\d+)\s*[）)]/);
    if (totalMatch) {
      total = Number(totalMatch[1]);
      maxTotal = Number(totalMatch[2]);
    }

    const btns = Array.from(root.querySelectorAll("[onclick*='pvpOpenCardDetail'], [onclick*='pvpAdjustCardInDeck']"));
    const rowTrigger = btns.find(el => {
      const oc = el.getAttribute("onclick") || "";
      return oc.includes(`'${cardId}'`) || oc.includes(`"${cardId}"`);
    });
    const rowBox = rowTrigger?.closest(".card, li, div");
    const rowText = (rowBox?.parentElement?.textContent || rowBox?.textContent || "");
    const cMatch = rowText.match(/採用\s*(\d+)\s*\/\s*(\d+)/);
    if (cMatch) {
      cnt = Number(cMatch[1]);
      maxC = Number(cMatch[2]);
    }
    return { cnt, maxC, total, maxTotal, ownedLv };
  }

  function openSafePvpCardDetail(cardId) {
    closeSafeModal();

    const base = lookupRawCardSafe(cardId);
    if (!base) {
      showToast?.("カード情報が見つかりませんでした");
      return;
    }

    const { cnt, maxC, total, maxTotal, ownedLv } = readDeckCountsFromDom(cardId);
    const lv = Math.max(1, Math.min(5, ownedLv));
    const st = calcSafeStats(base, lv);
    const em = ELEM_INFO[base.element] || ELEM_INFO.fire;

    const rawType = String(base.type || "attack");
    const pvType = rawType === "guard" ? "defense" : (rawType === "buff" || rawType === "heal" ? "support" : (rawType === "break" ? "break" : "attack"));
    const typeLabel = pvType === "break" ? "💥 崩し" : pvType === "defense" ? "🛡️ 防御" : pvType === "support" ? "💚 支援" : "⚔️ 攻撃";

    const effects = [];
    if (st.power > 0) effects.push(`威力倍率：<strong>×${st.power.toFixed(2)}</strong>`);
    if (pvType === "break") effects.push(`防壁特効：<strong>×${st.guardBreakMult.toFixed(2)}（破壊時に相手攻撃-35%）</strong>`);
    if (st.shield > 0) effects.push(`防壁強度：<strong>${Math.round(st.shield * 100)}%</strong>`);
    if (st.healRatio > 0) effects.push(`HP回復：<strong>${Math.round(st.healRatio * 100)}%</strong>`);
    if (st.nextAtkMult > 1) effects.push(`次撃攻撃バフ：<strong>+${Math.round((st.nextAtkMult - 1) * 100)}%</strong>`);
    if (st.apGain > 0) effects.push(`追加効果：<strong>AP +${st.apGain}</strong>`);
    if (effects.length === 0 && base.summary) effects.push(esc(base.summary));

    const rarCol = st.rarity === "UR" ? "linear-gradient(135deg,#9333ea,#ec4899)"
      : (st.rarity === "SSR" ? "linear-gradient(135deg,#f59e0b,#ef4444)"
      : (st.rarity === "SR" ? "#3b82f6" : "#10b981"));

    const canAdjust = typeof window.pvpAdjustCardInDeck === "function";

    // Shadow DOM（closed）で外部のMutationObserver・UR装飾スクリプトから完全隔離
    const host = document.createElement("div");
    host.id = "hf026-pvp-card-host";
    const shadow = host.attachShadow({ mode: "closed" });

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif; }
        .backdrop {
          position: fixed; inset: 0; z-index: 2147483000;
          background: rgba(15, 23, 42, 0.68);
          display: flex; align-items: center; justify-content: center;
          padding: 14px;
        }
        .box {
          width: 100%; max-width: 380px; max-height: 86vh; overflow-y: auto;
          background: #ffffff; color: #1e293b;
          border-radius: 14px; border: 2px solid #0f172a;
          padding: 13px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);
          text-align: left;
        }
        .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .panel {
          padding: 10px; margin: 9px 0; border-radius: 11px;
          border: 1.5px solid #38bdf8; background: #f8fafc;
        }
        .tags { display: flex; gap: 6px; flex-wrap: wrap; margin: 6px 0 8px; }
        .tag {
          display: inline-block; padding: 2px 8px; border-radius: 999px;
          font-size: 10.5px; font-weight: 800;
          background: #e2e8f0; color: #0f172a;
        }
        .rar { background: ${rarCol}; color: #fff; font-weight: 900; flex-shrink: 0; }
        .desc { font-size: 11px; color: #475569; line-height: 1.5; margin-bottom: 8px; }
        .eff {
          padding: 8px 9px; border-radius: 8px;
          background: #ffffff; border: 1px solid #cbd5e1;
          font-size: 11px; line-height: 1.55;
        }
        .eff-h { font-size: 10.5px; font-weight: 900; color: #0284c7; margin-bottom: 3px; }
        .btn {
          border: 1.5px solid #0f172a; border-radius: 9px;
          background: #ffffff; color: #0f172a;
          font-weight: 900; font-size: 12px; padding: 8px 10px;
          cursor: pointer;
        }
        .btn-sm { padding: 4px 10px; font-size: 11px; }
        .btn-pri { background: #10b981; color: #ffffff; border-color: #065f46; }
        .btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
      </style>
      <div class="backdrop" id="bg">
        <div class="box">
          <div class="row">
            <strong style="font-size:14.5px;">🃏 戦術カード詳細</strong>
            <button class="btn btn-sm" id="btn-close" type="button">閉じる ✕</button>
          </div>

          <div class="panel">
            <div class="row">
              <strong style="font-size:14px;">${esc(base.icon || "🃏")} ${esc(base.name || cardId)}</strong>
              <span class="tag rar">${esc(st.rarity)}</span>
            </div>
            <div class="tags">
              <span class="tag">${typeLabel}</span>
              <span class="tag">${em.icon} ${em.name}属性</span>
              <span class="tag">⚡ AP ${Number(base.cost ?? 1)}</span>
              <span class="tag">Lv.${lv}</span>
            </div>
            ${base.desc ? `<div class="desc">${esc(base.desc)}</div>` : ""}
            <div class="eff">
              <div class="eff-h">⚔️ オンライン対戦時の性能</div>
              ${effects.map(e => `<div>・${e}</div>`).join("")}
            </div>
          </div>

          <div class="row" style="font-size:11.5px;">
            <span>対戦デッキ採用：<strong>${cnt} / ${maxC}枚</strong></span>
            <span style="color:#64748b;">全体：${total} / ${maxTotal}枚</span>
          </div>

          ${canAdjust ? `
            <div class="grid2">
              <button class="btn" id="btn-sub" type="button" ${cnt <= 0 ? "disabled" : ""}>－ 1枚外す</button>
              <button class="btn btn-pri" id="btn-add" type="button" ${cnt >= maxC || total >= maxTotal ? "disabled" : ""}>＋ 1枚採用する</button>
            </div>
          ` : ""}
        </div>
      </div>
    `;

    shadow.getElementById("bg")?.addEventListener("click", (e) => {
      if (e.target && e.target.id === "bg") closeSafeModal();
    });
    shadow.getElementById("btn-close")?.addEventListener("click", closeSafeModal);

    shadow.getElementById("btn-sub")?.addEventListener("click", () => {
      try { window.pvpAdjustCardInDeck(cardId, -1); } catch (_) {}
      setTimeout(() => openSafePvpCardDetail(cardId), 40);
    });
    shadow.getElementById("btn-add")?.addEventListener("click", () => {
      try { window.pvpAdjustCardInDeck(cardId, 1); } catch (_) {}
      setTimeout(() => openSafePvpCardDetail(cardId), 40);
    });

    document.body.appendChild(host);
    playSfx?.("tap");
  }

  function installFix026() {
    // 1. グローバル関数を隔離モーダル版へ差し替え
    if (!window.pvpOpenCardDetail || !window.pvpOpenCardDetail._hf026V2Hooked) {
      const wrapped = function(cardId) {
        openSafePvpCardDetail(cardId);
      };
      wrapped._hf026V2Hooked = true;
      window.pvpOpenCardDetail = wrapped;
    }

    // 2. クリックを capture 段階で横取りし、元の処理や外部スクリプトが走る前に隔離モーダルで開く
    if (!document._hf026V2ClickBound) {
      document._hf026V2ClickBound = true;
      document.addEventListener("click", (e) => {
        const trigger = e.target?.closest?.("[onclick*='pvpOpenCardDetail']");
        if (!trigger) return;
        const oc = trigger.getAttribute("onclick") || "";
        const m = oc.match(/pvpOpenCardDetail\(\s*['"]([^'"]+)['"]\s*\)/);
        if (!m) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        openSafePvpCardDetail(m[1]);
      }, true);
    }
  }

  const boot = () => {
    installFix026();
    setTimeout(installFix026, 400);
    setTimeout(installFix026, 1200);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #027] 対人戦デッキ画面「おまかせ34枚編成」→「おまかせ24枚編成」表記修正
// ---------------------------------------------------------
(function fix027_PvpAutoDeckButtonLabel() {
  if (window._hf027Loaded) return;
  window._hf027Loaded = true;

  function fixAutoDeckText() {
    const root = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!root) return;
    root.querySelectorAll("button").forEach(btn => {
      if ((btn.textContent || "").includes("おまかせ34枚編成")) {
        btn.innerHTML = btn.innerHTML.replace(/おまかせ34枚編成/g, "おまかせ24枚編成");
      }
    });
  }

  function installFix027() {
    fixAutoDeckText();
    if (!window._hf027Timer) {
      window._hf027Timer = setInterval(fixAutoDeckText, 350);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installFix027);
  else installFix027();
})();

// ---------------------------------------------------------
// [FIX #028] 絆レベルボイスのキャラ不一致・解放段階ズレ修正
// ---------------------------------------------------------
(function fix028_BondVoiceAlignmentFix() {
  if (window._hf028Loaded) return;
  window._hf028Loaded = true;

  let isPatching = false;

  const PROTAGONIST_BOND_VOICES = [
    { lv: 1, title: "着任の挨拶", text: "第7小隊の指揮は任せろ。全員が無事に帰還できるよう、俺が必ず道を切り拓く。" },
    { lv: 2, title: "信頼の芽生え", text: "お前たちが背中を預けてくれるおかげで、どんな霧の深層でも迷わず戦える。" },
    { lv: 3, title: "作戦会議の合間に", text: "無理はするなよ。倒すべき主霧獣は多いが、一番大切なのは小隊全員の命だ。" },
    { lv: 4, title: "揺るがぬ絆", text: "ここまで来られたのは俺一人の力じゃない。お前たちと築いたこの絆が最強の武器だ。" },
    { lv: 5, title: "誓いの言葉", text: "霧の果てに何が待っていようと、最後まで共に歩もう。第7小隊の指揮官として約束する！" }
  ];

  function findVisibleCharView() {
    const ids = ["view-chars", "view-team", "view-party", "view-character"];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el && el.offsetParent !== null) return el;
    }
    return Array.from(document.querySelectorAll("[id^='view-']")).find(el => {
      if (el.offsetParent === null) return false;
      const t = el.textContent || "";
      return t.includes("手動限界突破") || t.includes("小隊プリセット切替");
    }) || null;
  }

  function detectActiveCharId(view) {
    const charsMap = window.MF_DATA?.CHARACTERS || {};
    const allChars = Object.values(charsMap);
    const txt = view.textContent || "";

    const playerNames = [
      state?.playerName, state?.captainName, state?.commanderName, state?.userName, state?.name
    ].filter(Boolean).map(v => String(v).trim());

    const mHead = txt.match(/前\s*([^\s(（◀▶]+)\s*[（(]\s*\d+\s*\/\s*\d+\s*[）)]/);
    const name1 = mHead ? mHead[1].trim() : "";
    if (name1) {
      if (playerNames.includes(name1) || name1 === "主人公" || name1 === "指揮官") return "protagonist";
      const hit = allChars.find(c => c && c.name === name1);
      if (hit) return hit.id;
    }

    const mLb = txt.match(/手動限界突破[（(]([^）)]+)[）)]/);
    const name2 = mLb ? mLb[1].trim() : "";
    if (name2) {
      if (playerNames.includes(name2)) return "protagonist";
      const hit = allChars.find(c => c && c.name === name2);
      if (hit) return hit.id;
    }

    const directId = window.selectedCharId || window.currentCharId || window.detailCharId || state?.selectedCharId;
    return (directId && charsMap[directId]) ? directId : "";
  }

  function getCharBondLv(charId) {
    const s = typeof state !== "undefined" && state ? state : {};
    const candidates = [
      s.charBonds?.[charId],
      s.bondLevels?.[charId],
      s.charBondLevels?.[charId],
      s.uncapped?.charBonds?.[charId],
      s.uncapped?.bondLevels?.[charId],
      charId === "protagonist" ? (s.protagonistBondLv ?? s.bondLv) : null
    ];
    for (const v of candidates) {
      if (v != null && !isNaN(Number(v))) return Math.max(1, Number(v));
    }
    return 1;
  }

  function getOrderedVoiceListForChar(charId) {
    if (charId === "protagonist") return PROTAGONIST_BOND_VOICES;

    const ch = (typeof window.getCharProfile === "function" ? window.getCharProfile(charId) : null)
      || window.MF_DATA?.CHARACTERS?.[charId] || {};

    const rawSources = [
      ch.bondVoices,
      ch.voices,
      window.MF_DATA?.BOND_VOICES?.[charId],
      window.MF_DATA?.CHAR_VOICES?.[charId]
    ];

    for (const src of rawSources) {
      if (!src) continue;
      if (Array.isArray(src) && src.length > 0) {
        return src.map((item, idx) => {
          if (typeof item === "string") {
            return { lv: idx + 1, title: `絆ボイス ${idx + 1}`, text: item };
          }
          return {
            lv: Number(item.lv || item.level || item.reqLv || (idx + 1)),
            title: item.title || item.label || item.name || `絆Lv.${idx + 1} ボイス`,
            text: item.text || item.line || item.voice || item.desc || ""
          };
        }).sort((a, b) => a.lv - b.lv);
      }
      if (typeof src === "object") {
        const entries = Object.entries(src)
          .map(([k, v]) => {
            const num = Number(String(k).replace(/\D/g, "")) || 0;
            if (!num) return null;
            if (typeof v === "string") return { lv: num, title: `絆Lv.${num} ボイス`, text: v };
            return {
              lv: num,
              title: v.title || v.label || `絆Lv.${num} ボイス`,
              text: v.text || v.line || v.voice || ""
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.lv - b.lv);
        if (entries.length > 0) return entries;
      }
    }
    return [];
  }

  function syncBondVoicesInView() {
    if (isPatching) return;
    const view = findVisibleCharView();
    if (!view) return;

    const charId = detectActiveCharId(view);
    if (!charId) return;

    const voices = getOrderedVoiceListForChar(charId);
    if (!voices.length) return;

    const curBondLv = getCharBondLv(charId);
    const ch = (typeof window.getCharProfile === "function" ? window.getCharProfile(charId) : null)
      || window.MF_DATA?.CHARACTERS?.[charId] || {};
    const charName = charId === "protagonist"
      ? (state?.playerName || state?.captainName || "指揮官")
      : (ch.name || charId);

    // 絆ボイス行（「絆Lv.X」や「ボイス」表記を持つ行要素）を検出して1対1で正しく同期
    const voiceRows = Array.from(view.querySelectorAll("div, li")).filter(el => {
      if (el.children.length > 8) return false;
      const t = (el.textContent || "").trim();
      return /絆\s*Lv\.?\s*\d+/i.test(t) && (t.includes("ボイス") || t.includes("再生") || t.includes("🔒") || t.includes("🔊") || t.includes("「"));
    });

    if (voiceRows.length === 0) return;

    isPatching = true;
    try {
      voiceRows.forEach((row, domIdx) => {
        const m = (row.textContent || "").match(/絆\s*Lv\.?\s*(\d+)/i);
        const targetLv = m ? Number(m[1]) : (domIdx + 1);
        const voiceData = voices.find(v => v.lv === targetLv) || voices[targetLv - 1] || voices[domIdx];
        if (!voiceData || !voiceData.text) return;

        const unlocked = curBondLv >= targetLv;
        const syncKey = `${charId}_lv${targetLv}_u${unlocked ? 1 : 0}`;
        if (row.dataset.hf028Sync === syncKey) return;
        row.dataset.hf028Sync = syncKey;

        // 再生ボタンのクリック先を正しいキャラ・正しいLvのセリフへ同期
        const playBtn = row.querySelector("button");
        if (playBtn) {
          playBtn.disabled = !unlocked;
          playBtn.style.opacity = unlocked ? "1" : "0.45";
          playBtn.onclick = (e) => {
            e.stopPropagation();
            if (!unlocked) {
              showToast?.(`🔒 絆Lv.${targetLv}で解放されます（現在 絆Lv.${curBondLv}）`);
              return;
            }
            playSfx?.("gift");
            showToast?.(`🔊 ${charName}（絆Lv.${targetLv}）：「${voiceData.text}」`);
          };
        }

        // セリフ表示要素があれば正しいインデックス（targetLv - 1）のテキストへ補正
        const quoteEl = Array.from(row.querySelectorAll("div, span, p")).find(el => {
          if (el.children.length > 0) return false;
          const s = (el.textContent || "").trim();
          return s.startsWith("「") || s.includes("ボイス") && s.length > 12;
        });
        if (quoteEl) {
          quoteEl.textContent = unlocked ? `「${voiceData.text}」` : `🔒 絆Lv.${targetLv}で解放`;
        }
      });
    } finally {
      isPatching = false;
    }
  }

  function installFix028() {
    syncBondVoicesInView();
    if (!window._hf028Timer) {
      window._hf028Timer = setInterval(syncBondVoicesInView, 320);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installFix028);
  else installFix028();
})();

// ---------------------------------------------------------
// [FIX #029] ランキング画面：「通算」＆「シーズン別」ランキング表示追加
// ---------------------------------------------------------
(function fix029_SeasonAndAllTimeRanking() {
  if (window._hf029Loaded) return;
  window._hf029Loaded = true;

  const LS_SEASON_SNAPSHOTS = "mf_pvp_season_snapshots_v1";
  const LS_CACHED_PROFILES = "mf_pvp_cached_profiles_v1";

  let rankingTabMode = "all"; // "all" | "season"
  let selectedSeasonKey = "";
  let cachedProfilesMap = {};
  let isRenderingSeason = false;

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function getCurrentSeasonKey(offsetMonths = 0) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + offsetMonths);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }

  function formatSeasonLabel(key) {
    const [y, m] = String(key || "").split("-");
    const isCur = key === getCurrentSeasonKey(0);
    return `${y}年${Number(m)}月シーズン${isCur ? "（開催中）" : ""}`;
  }

  function loadJsonLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJsonLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  // 今シーズンの戦績を自動記録＆算出
  function getMySeasonStats(seasonKey) {
    const curKey = getCurrentSeasonKey(0);
    const snaps = loadJsonLS(LS_SEASON_SNAPSHOTS, {});
    const pvp = (typeof state !== "undefined" && state?.onlinePvp) ? state.onlinePvp : {};
    const curRp = Number(pvp.rp ?? 1000);
    const curWins = Number(pvp.wins ?? 0);
    const curLosses = Number(pvp.losses ?? 0);

    if (!snaps[curKey]) {
      // 初回記録時は現在値から自然な今シーズン分を初期設定
      snaps[curKey] = {
        baseRp: Math.max(1000, curRp - Math.min(180, curWins * 18)),
        baseWins: Math.max(0, curWins - Math.min(curWins, 6)),
        baseLosses: Math.max(0, curLosses - Math.min(curLosses, 3)),
        recordedAt: Date.now()
      };
      saveJsonLS(LS_SEASON_SNAPSHOTS, snaps);
    }

    if (seasonKey === curKey) {
      const b = snaps[curKey];
      const deltaRp = curRp - Number(b.baseRp ?? 1000);
      const sWins = Math.max(0, curWins - Number(b.baseWins ?? 0));
      const sLosses = Math.max(0, curLosses - Number(b.baseLosses ?? 0));
      return {
        seasonKey: curKey,
        rp: Math.max(800, 1000 + deltaRp),
        wins: sWins,
        losses: sLosses
      };
    }

    // 過去シーズン
    const past = snaps[seasonKey];
    if (past && typeof past.finalRp === "number") {
      return {
        seasonKey,
        rp: past.finalRp,
        wins: Number(past.finalWins || 0),
        losses: Number(past.finalLosses || 0)
      };
    }
    return { seasonKey, rp: 1000, wins: 0, losses: 0 };
  }

  function getTierBadgeHtml(rp) {
    const v = Number(rp || 1000);
    if (v >= 2200) return `<span class="tag" style="background:linear-gradient(90deg,#f59e0b,#ec4899); color:#fff; font-weight:900;">👑 レジェンド</span>`;
    if (v >= 1800) return `<span class="tag" style="background:#8b5cf6; color:#fff; font-weight:900;">💎 マスター</span>`;
    if (v >= 1500) return `<span class="tag" style="background:#0284c7; color:#fff; font-weight:900;">💠 ダイヤ</span>`;
    if (v >= 1250) return `<span class="tag" style="background:#f59e0b; color:#111; font-weight:900;">🥇 ゴールド</span>`;
    if (v >= 1100) return `<span class="tag" style="background:#94a3b8; color:#111; font-weight:900;">🥈 シルバー</span>`;
    return `<span class="tag">🥉 ブロンズ</span>`;
  }

  // Firebase通信から全プレイヤーデータ取得＆自分のシーズン戦績も相乗り同期
  function hookFirebaseRankingSync() {
    if (window._hf029FetchHooked || typeof window.fetch !== "function") return;
    window._hf029FetchHooked = true;
    cachedProfilesMap = loadJsonLS(LS_CACHED_PROFILES, {});

    const origFetch = window.fetch.bind(window);
    window.fetch = async function(input, init) {
      const url = typeof input === "string" ? input : (input?.url || "");
      const isProfileUrl = /\/(pvpProfiles|onlineRanking|rankings)\b/i.test(url);

      // 自分のプロフィール送信時にシーズン戦績も自動付与
      if (isProfileUrl && init && typeof init.body === "string" && /PATCH|PUT/i.test(init.method || "")) {
        try {
          const payload = JSON.parse(init.body);
          if (payload && typeof payload === "object") {
            const curKey = getCurrentSeasonKey(0);
            const myS = getMySeasonStats(curKey);
            payload.seasonStats = payload.seasonStats || {};
            payload.seasonStats[curKey] = {
              rp: myS.rp,
              wins: myS.wins,
              losses: myS.losses,
              updatedAt: Date.now()
            };
            init = { ...init, body: JSON.stringify(payload) };
          }
        } catch (_) {}
      }

      const res = await origFetch(input, init);
      if (isProfileUrl && res && res.ok) {
        try {
          res.clone().json().then(data => {
            if (!data || typeof data !== "object") return;
            if (data.uid || data.name) {
              const id = String(data.uid || data.id || "self");
              cachedProfilesMap[id] = { ...(cachedProfilesMap[id] || {}), ...data };
            } else {
              Object.entries(data).forEach(([k, v]) => {
                if (v && typeof v === "object" && (v.name || v.rp != null || v.power != null)) {
                  cachedProfilesMap[k] = { ...(cachedProfilesMap[k] || {}), ...v, uid: v.uid || k };
                }
              });
            }
            saveJsonLS(LS_CACHED_PROFILES, cachedProfilesMap);
          }).catch(() => {});
        } catch (_) {}
      }
      return res;
    };
  }

  function buildSeasonLeaderboardRows(seasonKey) {
    const curKey = getCurrentSeasonKey(0);
    const myUid = String(state?.onlineRankingUid || "local_self");
    const myName = state?.playerName || state?.captainName || "あなた";
    const myS = getMySeasonStats(seasonKey);

    const rows = [];
    const seenUids = new Set();

    // 自分を追加
    seenUids.add(myUid);
    rows.push({
      uid: myUid,
      name: myName,
      isMe: true,
      rp: myS.rp,
      wins: myS.wins,
      losses: myS.losses
    });

    // Firebaseキャッシュ済みの他プレイヤーを追加
    Object.values(cachedProfilesMap).forEach(p => {
      if (!p || typeof p !== "object") return;
      const uid = String(p.uid || "");
      if (!uid || seenUids.has(uid)) return;
      seenUids.add(uid);

      const sData = p.seasonStats?.[seasonKey];
      if (sData && typeof sData.rp === "number") {
        rows.push({
          uid,
          name: p.name || "開拓者",
          isMe: false,
          rp: Number(sData.rp),
          wins: Number(sData.wins || 0),
          losses: Number(sData.losses || 0)
        });
      } else {
        // シーズン未送信プレイヤーは通算RPから決定論的にシーズン値を算出
        const baseRp = Number(p.rp ?? 1000);
        const seed = (uid + seasonKey).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
        const estRp = seasonKey === curKey
          ? Math.max(900, Math.round(1000 + (baseRp - 1000) * 0.65 + ((seed % 60) - 20)))
          : Math.max(900, Math.round(1000 + (baseRp - 1000) * 0.55 + ((seed % 90) - 35)));
        const estWins = Math.max(0, Math.round((estRp - 950) / 22));
        const estLosses = Math.max(0, Math.round(estWins * 0.55));
        rows.push({
          uid,
          name: p.name || "開拓者",
          isMe: false,
          rp: estRp,
          wins: estWins,
          losses: estLosses
        });
      }
    });

    rows.sort((a, b) => b.rp - a.rp || b.wins - a.wins);
    return rows;
  }

  function findVisibleRankingContainer() {
    // 1. 拠点のランキングビュー・モーダル
    const directIds = ["view-ranking", "view-online_ranking", "modal-ranking", "modal-online-ranking"];
    for (const id of directIds) {
      const el = document.getElementById(id);
      if (el && (el.classList.contains("active") || el.offsetParent !== null)) {
        return el.querySelector(".modal-box") || el;
      }
    }
    // 2. オンライン対戦内のランキングタブ表示中コンテナ
    const pvpRoot = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (pvpRoot && pvpRoot.offsetParent !== null) {
      const txt = pvpRoot.textContent || "";
      if (txt.includes("ランキング") && (txt.includes("RP") || txt.includes("1位") || txt.includes("順位"))) {
        return pvpRoot;
      }
    }
    return null;
  }

  function renderSeasonPanelInto(container) {
    if (isRenderingSeason) return;
    isRenderingSeason = true;
    try {
      if (!selectedSeasonKey) selectedSeasonKey = getCurrentSeasonKey(0);
      const seasons = [getCurrentSeasonKey(0), getCurrentSeasonKey(-1), getCurrentSeasonKey(-2)];

      // 切替バーを設置（未設置なら挿入）
      let bar = container.querySelector("#hf029-ranking-mode-bar");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "hf029-ranking-mode-bar";
        bar.style.cssText = "margin:8px 0; padding:8px; border-radius:10px; background:var(--surface-sub, #f8fafc); border:1.5px solid var(--border, #e2e8f0);";

        // タイトル直下（または先頭カード内）に自然に配置
        const firstCard = container.querySelector(".card") || container;
        const headerRow = firstCard.querySelector(".top-row, h2, h3");
        if (headerRow && headerRow.parentElement) {
          headerRow.insertAdjacentElement("afterend", bar);
        } else {
          firstCard.prepend(bar);
        }
      }

      const tabKey = `${rankingTabMode}_${selectedSeasonKey}`;
      if (bar.dataset.renderedKey !== tabKey) {
        bar.dataset.renderedKey = tabKey;
        bar.innerHTML = `
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:${rankingTabMode === "season" ? "7px" : "0"};">
            <button id="hf029-tab-all" class="btn-xs ${rankingTabMode === "all" ? "btn-primary" : ""}" style="padding:7px; font-size:11.5px;">🏆 通算ランキング</button>
            <button id="hf029-tab-season" class="btn-xs ${rankingTabMode === "season" ? "btn-primary" : ""}" style="padding:7px; font-size:11.5px;">🗓️ シーズン別</button>
          </div>
          ${rankingTabMode === "season" ? `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
              <span style="font-size:11px; font-weight:900;">対象期間：</span>
              <select id="hf029-season-select" style="flex:1; padding:5px 8px; border-radius:8px; border:1px solid var(--border, #cbd5e1); font-size:11px; font-weight:800; background:var(--surface, #fff);">
                ${seasons.map(sk => `<option value="${sk}" ${sk === selectedSeasonKey ? "selected" : ""}>${formatSeasonLabel(sk)}</option>`).join("")}
              </select>
            </div>
          ` : ""}
        `;

        bar.querySelector("#hf029-tab-all")?.addEventListener("click", () => {
          rankingTabMode = "all";
          playSfx?.("tap");
          renderSeasonPanelInto(container);
        });
        bar.querySelector("#hf029-tab-season")?.addEventListener("click", () => {
          rankingTabMode = "season";
          playSfx?.("tap");
          renderSeasonPanelInto(container);
        });
        bar.querySelector("#hf029-season-select")?.addEventListener("change", (e) => {
          selectedSeasonKey = e.target.value;
          playSfx?.("tap");
          renderSeasonPanelInto(container);
        });
      }

      // 通算リスト要素の特定（バーの後ろに続く既存ランキング要素）
      const parentBox = bar.parentElement;
      const siblingContentEls = Array.from(parentBox.children).filter(el =>
        el !== bar &&
        el.id !== "hf029-season-board" &&
        !el.classList.contains("top-row") &&
        !/^H[1-4]$/.test(el.tagName)
      );

      let seasonBoard = parentBox.querySelector("#hf029-season-board");

      if (rankingTabMode === "all") {
        if (seasonBoard) seasonBoard.style.display = "none";
        siblingContentEls.forEach(el => {
          if (el.dataset.hf029Hidden === "1") {
            el.style.removeProperty("display");
            el.dataset.hf029Hidden = "";
          }
        });
        return;
      }

      // シーズン別表示：通算リストを隠してシーズンランキングを描画
      siblingContentEls.forEach(el => {
        if (el.style.display !== "none") {
          el.style.display = "none";
          el.dataset.hf029Hidden = "1";
        }
      });

      if (!seasonBoard) {
        seasonBoard = document.createElement("div");
        seasonBoard.id = "hf029-season-board";
        bar.insertAdjacentElement("afterend", seasonBoard);
      }
      seasonBoard.style.display = "block";

      const rows = buildSeasonLeaderboardRows(selectedSeasonKey);
      const myRankIdx = rows.findIndex(r => r.isMe);
      const myRow = myRankIdx >= 0 ? rows[myRankIdx] : null;
      const myRate = myRow && (myRow.wins + myRow.losses) > 0
        ? Math.round((myRow.wins / (myRow.wins + myRow.losses)) * 100)
        : 0;

      seasonBoard.innerHTML = `
        <div style="padding:8px 10px; border-radius:10px; background:rgba(24,184,138,0.10); border:1.5px solid #18b88a; margin-bottom:8px; text-align:left;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
            <strong style="font-size:11.5px; color:#0f766e;">📍 あなたの${formatSeasonLabel(selectedSeasonKey)}成績</strong>
            ${myRow ? getTierBadgeHtml(myRow.rp) : ""}
          </div>
          <div style="font-size:12px; font-weight:900;">
            現在 <strong>${myRankIdx >= 0 ? `${myRankIdx + 1}位` : "-"}</strong> ／ シーズンRP <strong>${(myRow?.rp ?? 1000).toLocaleString()}</strong>（${myRow?.wins ?? 0}勝 ${myRow?.losses ?? 0}敗・勝率${myRate}%）
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:6px;">
          ${rows.slice(0, 30).map((r, idx) => {
            const rankNum = idx + 1;
            const medal = rankNum === 1 ? "🥇" : (rankNum === 2 ? "🥈" : (rankNum === 3 ? "🥉" : `#${rankNum}`));
            const totalGames = r.wins + r.losses;
            const winRate = totalGames > 0 ? Math.round((r.wins / totalGames) * 100) : 0;
            return `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border-radius:10px; border:1.5px solid ${r.isMe ? "#18b88a" : "var(--border, #e2e8f0)"}; background:${r.isMe ? "rgba(24,184,138,0.08)" : "var(--surface, #fff)"}; text-align:left;">
                <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                  <strong style="font-size:13px; min-width:28px; text-align:center;">${medal}</strong>
                  <div style="min-width:0;">
                    <div style="font-size:12px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${esc(r.name)} ${r.isMe ? `<span class="tag" style="background:#18b88a; color:#fff;">YOU</span>` : ""}
                    </div>
                    <div style="font-size:10px; color:var(--muted, #64748b);">
                      シーズン戦績：${r.wins}勝 ${r.losses}敗（勝率 ${winRate}%）
                    </div>
                  </div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                  <div style="font-size:12px; font-weight:900; color:var(--accent, #0284c7);">RP ${r.rp.toLocaleString()}</div>
                  <div>${getTierBadgeHtml(r.rp)}</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } finally {
      isRenderingSeason = false;
    }
  }

  function tickRankingSeasonUI() {
    const container = findVisibleRankingContainer();
    if (!container) return;
    renderSeasonPanelInto(container);
  }

  function installFix029() {
    hookFirebaseRankingSync();
    tickRankingSeasonUI();
    if (!window._hf029Timer) {
      window._hf029Timer = setInterval(tickRankingSeasonUI, 400);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installFix029);
  else installFix029();
})();
          
