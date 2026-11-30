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
    t0: [
      "（第7小隊のみんなの笑顔を守るため、今日も前線へ立とう）",
      "（装備の点検よし。みんなの背中を預かる隊長として、一歩も引けないな）"
    ],
    t1: [
      "（仲間たちとの息が日に日に合ってきた。この小隊なら、どんな霧獣にも負けない）",
      "（作戦記録を見返していると、これまでの激戦が昨日のことのように思い出される）"
    ],
    t2: [
      "（もう迷いはない。第7小隊の絆こそが、方舟と大地を繋ぐ一番の光だ）",
      "（みんなが自分を信じてくれるように、自分も誰よりみんなを信じている）"
    ],
    t3: [
      "（百年の霧を越えた先にある青い空を、必ず全員で見に行こう——それが俺たちの誓いだ）",
      "（ここまで一緒に歩んでくれた仲間たちへ、指揮官として最高の未来を届けたい）"
    ],
    t4: [
      "【絆Lv.20】（第7クリアラー小隊は、ただの部隊じゃない。かけがえのない家族だ。これからも共に前線へ！）"
    ]
  };

  function getBondStoreKey() {
    if (typeof state === "undefined" || !state) return "bonds";
    if (state.bondPoints && typeof state.bondPoints === "object" && Object.keys(state.bondPoints).length > 0) return "bondPoints";
    if (state.charBonds && typeof state.charBonds === "object" && Object.keys(state.charBonds).length > 0) return "charBonds";
    state.bonds = state.bonds || {};
    return "bonds";
  }

  function getProtagPts() {
    if (typeof state === "undefined" || !state) return 0;
    return Math.max(
      0,
      Number(state.bonds?.[PROTAG_ID] || 0),
      Number(state.bondPoints?.[PROTAG_ID] || 0),
      Number(state.charBonds?.[PROTAG_ID] || 0)
    );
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
    if (lv < 5) return base[lv];
    return 100 + (lv - 4) * 40;
  }

  function getProtagPrevThreshold(lv) {
    if (lv <= 1) return 0;
    const base = [0, 15, 35, 65, 100];
    if (lv <= 5) return base[lv - 1];
    return 100 + (lv - 5) * 40;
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
    const key = getBondStoreKey();
    state[key] = state[key] || {};
    state[key][PROTAG_ID] = nextPts;
    if (state.bonds && typeof state.bonds === "object") state.bonds[PROTAG_ID] = nextPts;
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

  // 主人公と「語らう」（1日3回まで無料 +8Pt）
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

  // 主人公へブーケを贈る（1個で +20Pt）
  function hfProtagGift(count = 1) {
    if (typeof state === "undefined" || !state) return;
    const owned = Number(state.bondGifts || 0);
    const use = Math.min(owned, Math.max(1, Number(count || 1)));
    if (use <= 0) {
      if (typeof showToast === "function") showToast("💐 アーク花のブーケが不足しています");
      return;
    }
    state.bondGifts = owned - use;
    addProtagBondPts(use * 20, false);
    if (typeof playSfx === "function") playSfx("gift");
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof showToast === "function") showToast(`💐 隊長（主人公）にブーケ×${use}を贈りました！（絆Pt +${use * 20}）`);
    injectProtagBondCard();
  }

  // 絆一覧画面に主人公の専用カードが未表示なら先頭へ自動配置
  function injectProtagBondCard() {
    if (typeof state === "undefined" || !state) return;
    const view =
      document.getElementById("view-bonds") ||
      document.getElementById("view-bond") ||
      document.querySelector(".view.active[id*='bond']");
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
      const listContainer =
        view.querySelector("#bo-bond-list, #bond-list, .bond-list, .card-grid") || view;
      listContainer.prepend(card);
    }
  }

  function installFix003Hooks() {
    // 1. BO_CHAR_LORE へ主人公データを補完
    if (window.BO_CHAR_LORE && !window.BO_CHAR_LORE[PROTAG_ID]) {
      window.BO_CHAR_LORE[PROTAG_ID] = {
        tone: "指揮官",
        hobby: "小隊の作戦立案と仲間との語らい",
        gift: "アーク花のブーケ",
        quote: "第7小隊のみんなと一緒なら、どんな瘴霧も必ず切り拓ける！"
      };
    }

    // 2. boGetMaxLevel / boGetLevel / getBondLevel を主人公Lv.20対応へ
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

    // 3. バトル勝利時、小隊に主人公がいれば確実に絆Pt+3加算
    if (typeof window.finishBattle === "function" && !window.finishBattle._hf003Hooked) {
      const origFin = window.finishBattle;
      window.finishBattle = function(isWin) {
        const beforePts = getProtagPts();
        const inParty = Array.isArray(state?.party) && state.party.includes(PROTAG_ID);
        const r = origFin.apply(this, arguments);
        if (isWin && inParty && getProtagPts() === beforePts) {
          addProtagBondPts(3, false);
        }
        return r;
      };
      window.finishBattle._hf003Hooked = true;
    }

    // 4. 絆画面描画・画面切替時に主人公カードを自動配置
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

    // 5. ロードマップ・地上奪還率の絆Lv.5カウントに主人公も含める
    if (typeof window.gsGetMiscStats === "function" && !window.gsGetMiscStats._hf003Hooked) {
      const origStats = window.gsGetMiscStats;
      window.gsGetMiscStats = function() {
        const res = origStats.apply(this, arguments);
        if (res && calcProtagLvFromPts(getProtagPts()) >= 5) {
          // 既に含まれていない分だけ+1補完
          const otherCount = Object.keys(window.MF_DATA?.CHARACTERS || {}).filter(id => {
            if (id === PROTAG_ID) return false;
            const lv = typeof window.boGetLevel === "function" ? Number(window.boGetLevel(id) || 1) : 1;
            return lv >= 5;
          }).length;
          res.bondMaxCount = Math.max(Number(res.bondMaxCount || 0), otherCount + 1);
        }
        return res;
      };
      window.gsGetMiscStats._hf003Hooked = true;
      try { gsGetMiscStats = window.gsGetMiscStats; } catch (_) {}
    }

    syncProtagTitles(false);
    injectProtagBondCard();
  }

  window.hfProtagTalk = hfProtagTalk;
  window.hfProtagGift = hfProtagGift;

  const boot = () => {
    installFix003Hooks();
    setTimeout(installFix003Hooks, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #004] Lv.100超えできないバグの完全修正（通常強化連動＆パネル確実表示）
// ---------------------------------------------------------
(function fix004_UncappedLv100Unlock() {
  let _lastOpenedCharId = "";

  function getSafeCharLv(charId) {
    if (!charId || typeof state === "undefined" || !state) return 1;
    if (window.MF_UNCAPPED?.getCharLv) return Number(window.MF_UNCAPPED.getCharLv(charId) || 1);
    return Math.max(1, Number(state.charLevels?.[charId] || 1), Number(state.uncapped?.charLevels?.[charId] || 1));
  }

  function getSafeCharDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return 0;
    if (window.MF_UNCAPPED?.getCharDupe) return Number(window.MF_UNCAPPED.getCharDupe(charId) || 0);
    return Math.max(0, Number(state.charDupes?.[charId] || 0), Number(state.uncapped?.charDupes?.[charId] || 0));
  }

  function getSafeMaxDupe(charId, lv) {
    if (window.MF_UNCAPPED?.getMaxDupe) return Number(window.MF_UNCAPPED.getMaxDupe(charId, lv) || 5);
    return lv < 100 ? 5 : 5 + Math.floor((lv - 100) / 10);
  }

  function detectCharIdInContainer(container) {
    if (!container) return "";
    // 1. ボタンの onclick から charId を確実抽出
    const btns = container.querySelectorAll("[onclick]");
    for (const b of btns) {
      const oc = b.getAttribute("onclick") || "";
      const m = oc.match(/(?:levelUpCharacter|levelUpChar|unlockSkillNode|executeManualLimitBreak|attemptAscensionTrial|ucUpgradeCharLv|ucUpgradeCharDupe)\(\s*['"]([^'"]+)['"]/);
      if (m && m[1]) return m[1];
    }
    // 2. 見出しやテキスト内の隊員名から照合
    const chars = window.MF_DATA?.CHARACTERS || {};
    const headText = Array.from(container.querySelectorAll("h2, h3, h4, strong")).slice(0, 6).map(e => e.textContent || "").join(" ");
    const hit = Object.entries(chars).find(([id, ch]) => ch?.name && headText.includes(ch.name));
    if (hit) return hit[0];
    return _lastOpenedCharId || "";
  }

  function buildUncappedPanelHtml(charId) {
    const lv = getSafeCharLv(charId);
    const dupe = getSafeCharDupe(charId);
    const maxDupe = getSafeMaxDupe(charId, lv);
    const overLv = Math.max(0, lv - 100);
    const overDupe = Math.max(0, dupe - 5);
    const mult = Math.pow(1.035, overLv) * Math.pow(1.15, overDupe);

    const nextLv = lv + 1;
    const isBreakthrough = nextLv % 10 === 0;
    const lvCost = {
      books:   Math.round(80 * Math.pow(1.14, overLv)),
      cores:   Math.round(15 * Math.pow(1.15, overLv)),
      crests:  Math.round(12 * Math.pow(1.14, overLv)),
      credits: Math.round(45000 * Math.pow(1.16, overLv)),
      rainbow: isBreakthrough ? (1 + Math.floor(Math.max(0, nextLv - 110) / 40)) : 0
    };

    const dpStep = Math.max(0, dupe - 5);
    const dpCost = {
      reqLv:   110 + dpStep * 10,
      rainbow: 1 + Math.floor(dpStep / 2),
      crests:  Math.round(150 * Math.pow(1.35, dpStep)),
      cores:   Math.round(40 * Math.pow(1.30, dpStep)),
      credits: Math.round(120000 * Math.pow(1.35, dpStep))
    };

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

    const curPwr = typeof window.calcCharPower === "function" ? Number(window.calcCharPower(charId) || 0) : 0;
    const estNextLvPwr = Math.round(curPwr * 1.035);
    const estNextDpPwr = Math.round(curPwr * 1.15);

    return `
      <div style="margin-top:10px; padding:10px; border-radius:11px; background:linear-gradient(135deg, rgba(139,70,232,0.22), rgba(0,229,255,0.14)); border:1.5px solid #c77dff; text-align:left;">
        <div class="top-row" style="margin-bottom:5px;">
          <strong style="font-size:12px; color:#e9d5ff;">🌌 限界超越育成（Lv.101〜∞ 解放中）</strong>
          <span class="tag" style="background:#9d4edd; color:#fff;">超越倍率 ×${mult.toFixed(2)}</span>
        </div>
        <div style="font-size:10.5px; margin-bottom:7px; font-weight:800;">
          現在：<strong style="color:#ffd13b;">Lv.${lv}</strong> ｜ 限界突破：<strong style="color:#6fffe9;">+${dupe} / 上限 +${maxDupe}</strong>
        </div>

        <div style="background:rgba(0,0,0,0.28); border-radius:8px; padding:7px 8px; margin-bottom:7px;">
          <div class="top-row" style="font-size:11px; margin-bottom:2px;">
            <strong>⬆️ Lv.${lv} ▶ Lv.${nextLv}${isBreakthrough ? "（⭐凸上限+1！）" : ""}</strong>
            <span style="color:#6fffe9; font-weight:900;">全ステ +3.5%</span>
          </div>
          ${curPwr > 0 ? `<div style="font-size:10px; color:#e2e8f0; margin-bottom:4px;">戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#6fffe9;">${estNextLvPwr.toLocaleString()}</strong></div>` : ""}
          <div style="font-size:10px; color:var(--muted); margin-bottom:5px; line-height:1.45;">
            必要：📘${lvCost.books.toLocaleString()} / 💠コア${lvCost.cores.toLocaleString()} / 💠クレスト${lvCost.crests.toLocaleString()} / 🪙${lvCost.credits.toLocaleString()}${lvCost.rainbow ? ` / 🌈虹コア${lvCost.rainbow}` : ""}
          </div>
          <button class="btn-xs ${canLv ? "btn-accent2" : ""}" style="width:100%; padding:8px; font-size:11.5px;" ${canLv ? "" : "disabled"} onclick="hfRunUncappedLv('${charId}')">
            ${canLv ? `🌌 Lv.${nextLv} へ超越強化する！` : "素材が不足しています"}
          </button>
        </div>

        <div style="background:rgba(0,0,0,0.28); border-radius:8px; padding:7px 8px;">
          <div class="top-row" style="font-size:11px; margin-bottom:2px;">
            <strong>⭐ 超越限界突破（+${dupe} ▶ +${dupe + 1}）</strong>
            <span style="color:#ffd13b; font-weight:900;">全ステ +15.0%</span>
          </div>
          ${dupe < 5 ? `
            <div style="font-size:10px; color:var(--muted);">※通常の限界突破で完凸（+5）に達すると解放されます。</div>
          ` : `
            ${curPwr > 0 ? `<div style="font-size:10px; color:#e2e8f0; margin-bottom:4px;">戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#ffd13b;">${estNextDpPwr.toLocaleString()}</strong></div>` : ""}
            <div style="font-size:10px; color:var(--muted); margin-bottom:5px; line-height:1.45;">
              解放条件：Lv.${dpCost.reqLv}以上（現在 Lv.${lv}）<br>
              必要：🌈虹コア${dpCost.rainbow} / 💠クレスト${dpCost.crests.toLocaleString()} / 💠コア${dpCost.cores.toLocaleString()} / 🪙${dpCost.credits.toLocaleString()}
            </div>
            <button class="btn-xs ${canDupe ? "btn-primary" : ""}" style="width:100%; padding:8px; font-size:11.5px;" ${canDupe ? "" : "disabled"} onclick="hfRunUncappedDupe('${charId}')">
              ${!dupeReadyByLv ? `🔒 Lv.${dpCost.reqLv} 到達で凸+${dupe + 1}解放` : (canDupe ? `⭐ 超越凸 +${dupe + 1} を実行！` : "素材が不足しています")}
            </button>
          `}
        </div>
      </div>
    `;
  }

  function ensureUncappedPanelVisible(preferredCharId = "") {
    if (typeof state === "undefined" || !state) return;

    // 対象コンテナ候補：開いているモーダル または 表示中の育成/隊員画面の詳細枠
    const targets = [];
    const activeModalBox = document.querySelector(".modal-overlay.active .modal-box");
    if (activeModalBox) targets.push(activeModalBox);

    const activeView = document.querySelector(".view.active[id*='growth'], .view.active[id*='squad'], .view.active[id*='char']");
    if (activeView) {
      const detailSub = activeView.querySelector("#char-detail-box, #growth-detail, #squad-detail, .char-detail-panel");
      if (detailSub) targets.push(detailSub);
    }

    targets.forEach(box => {
      const charId = preferredCharId || detectCharIdInContainer(box);
      if (!charId || !window.MF_DATA?.CHARACTERS?.[charId]) return;
      const lv = getSafeCharLv(charId);
      if (lv < 100) return;

      // すでに uncapped_growth.js のパネルがあり Lv>=100 用になっていればスキップ
      const existingUc = box.querySelector(".uc-char-panel");
      if (existingUc && existingUc.querySelector("button[onclick*='ucUpgradeCharLv']")) return;

      box.querySelectorAll(".hf-uc-fallback-panel").forEach(el => el.remove());
      const wrap = document.createElement("div");
      wrap.className = "hf-uc-fallback-panel";
      wrap.innerHTML = buildUncappedPanelHtml(charId);
      box.appendChild(wrap);
    });
  }

  function hfRunUncappedLv(charId) {
    _lastOpenedCharId = charId;
    if (typeof window.ucUpgradeCharLv === "function") {
      window.ucUpgradeCharLv(charId);
    }
    setTimeout(() => {
      if (window.MF_HOTFIXES?.forceSyncSquadScreen) window.MF_HOTFIXES.forceSyncSquadScreen();
      ensureUncappedPanelVisible(charId);
    }, 50);
  }

  function hfRunUncappedDupe(charId) {
    _lastOpenedCharId = charId;
    if (typeof window.ucUpgradeCharDupe === "function") {
      window.ucUpgradeCharDupe(charId);
    }
    setTimeout(() => {
      if (window.MF_HOTFIXES?.forceSyncSquadScreen) window.MF_HOTFIXES.forceSyncSquadScreen();
      ensureUncappedPanelVisible(charId);
    }, 50);
  }

  function installFix004Hooks() {
    // 1. Lv.100到達済みキャラのレベル上限を解放（Lv.1〜99の昇格試練は一切壊さない）
    ["getCharMaxLevel", "getMaxCharLevel", "getCharLevelCap", "getAscensionMaxLv"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf004Hooked) {
        const orig = window[fnName];
        window[fnName] = function(charId) {
          const baseCap = Number(orig.apply(this, arguments) || 100);
          if (charId && baseCap >= 100 && getSafeCharLv(charId) >= 100) {
            return 9999;
          }
          return baseCap;
        };
        window[fnName]._hf004Hooked = true;
      }
    });

    // 2. 通常の「Lvアップ」ボタン（levelUpCharacter / levelUpChar）を Lv.100以降は自動で超越強化へ接続
    ["levelUpCharacter", "levelUpChar", "upgradeCharLevel"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf004Hooked) {
        const orig = window[fnName];
        window[fnName] = function(charId) {
          if (charId && getSafeCharLv(charId) >= 100 && typeof window.ucUpgradeCharLv === "function") {
            hfRunUncappedLv(charId);
            return;
          }
          const r = orig.apply(this, arguments);
          setTimeout(() => ensureUncappedPanelVisible(charId), 40);
          return r;
        };
        window[fnName]._hf004Hooked = true;
      }
    });

    // 3. キャラ詳細・育成画面を開くあらゆる関数で超越パネルを確実に表示
    [
      "openCharDetail",
      "openCharacterDetail",
      "openCharModal",
      "showCharDetail",
      "renderCharDetail",
      "selectGrowthChar",
      "renderGrowthView",
      "renderSquadView"
    ].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf004Hooked) {
        const orig = window[fnName];
        window[fnName] = function(arg) {
          if (typeof arg === "string" && window.MF_DATA?.CHARACTERS?.[arg]) {
            _lastOpenedCharId = arg;
          }
          const r = orig.apply(this, arguments);
          setTimeout(() => ensureUncappedPanelVisible(typeof arg === "string" ? arg : ""), 45);
          return r;
        };
        window[fnName]._hf004Hooked = true;
      }
    });

    // 4. セーブ時に Lv.101以上が 100 に巻き戻されないよう保護
    if (typeof window.saveGame === "function" && !window.saveGame._hf004Hooked) {
      const origSave = window.saveGame;
      window.saveGame = function() {
        if (typeof state !== "undefined" && state?.uncapped?.charLevels) {
          state.charLevels = state.charLevels || {};
          Object.entries(state.uncapped.charLevels).forEach(([id, uLv]) => {
            if (Number(uLv) > Number(state.charLevels[id] || 1)) {
              state.charLevels[id] = Number(uLv);
            }
          });
        }
        return origSave.apply(this, arguments);
      };
      window.saveGame._hf004Hooked = true;
      try { saveGame = window.saveGame; } catch (_) {}
    }
  }

  window.hfRunUncappedLv = hfRunUncappedLv;
  window.hfRunUncappedDupe = hfRunUncappedDupe;

  const boot = () => {
    installFix004Hooks();
    setTimeout(installFix004Hooks, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #005] ショップ更新コストの1日内段階アップ ＆ ショップ表記修正
// ---------------------------------------------------------
(function fix005_ShopRefreshScalingAndTextSync() {
  let _hfShopBaseCost = 0;
  let _hfShopRefreshing = false;

  function getTodayLocalKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function ensureShopRefreshTracker() {
    if (typeof state === "undefined" || !state) return { date: getTodayLocalKey(), count: 0 };
    const today = getTodayLocalKey();
    if (!state.shopRefreshTracker || state.shopRefreshTracker.date !== today) {
      state.shopRefreshTracker = { date: today, count: 0 };
    }
    return state.shopRefreshTracker;
  }

  function getNextShopRefreshCost() {
    const tr = ensureShopRefreshTracker();
    const base = _hfShopBaseCost > 0 ? _hfShopBaseCost : 3000;
    // 1回目:1倍 → 2回目:2倍 → 3回目:4倍 → 4回目:8倍 → 5回目:16倍…（毎日0時リセット）
    return Math.round(base * Math.pow(2, tr.count));
  }

  function isShopRefreshButton(btn) {
    if (!btn || btn.tagName !== "BUTTON") return false;
    const oc = btn.getAttribute("onclick") || "";
    const txt = (btn.textContent || "").trim();
    if (/shopRefresh|refreshShop|refreshDailyShop|rerollShop|resetShopLineup/i.test(oc)) return true;
    return /(品揃え|ショップ|商品|ラインナップ).*(更新|リフレッシュ)|更新.*(🪙|クレジット)/.test(txt);
  }

  function parseCostFromButton(btn) {
    if (!btn) return 0;
    const raw = btn.dataset.hfOrigText || btn.textContent || "";
    const m = raw.match(/(\d[\d,]*)\s*(?:クレジット|Cr|G)?/i);
    if (!m) return 0;
    const num = Number(m[1].replace(/,/g, ""));
    return num >= 100 ? num : 0;
  }

  // ショップ画面の表記修正（マンスリーパス実報酬との同期・コア表記統一・更新ボタン更新）
  function syncShopDomAndLabels() {
    const shopRoot =
      document.getElementById("view-shop") ||
      document.querySelector(".view.active[id*='shop']");
    if (!shopRoot) return;

    // 1. 「🔮コア」→「💠元素コア」表記統一（テキストノードのみ安全置換）
    const walker = document.createTreeWalker(shopRoot, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const v = node.nodeValue || "";
      if (v.includes("🔮コア") || v.includes("🔮 コア")) {
        node.nodeValue = v.replace(/🔮\s*コア/g, "💠元素コア");
      }
    }

    // 2. フロンティア・マンスリーパスの表記をログインボーナス実報酬に完全同期
    const cards = Array.from(shopRoot.querySelectorAll(".card, [class*='shop-item'], [class*='pass']"));
    cards.forEach(card => {
      if (card.dataset.hfPassSynced === "1") return;
      const fullText = card.textContent || "";
      if (!/フロンティア・?マンスリーパス|マンスリーパス/.test(fullText)) return;
      // 親コンテナ全体（複数商品を囲む枠）を誤爆しないよう子に .card がないカードだけ対象
      if (card.querySelector(".card")) return;

      card.dataset.hfPassSynced = "1";

      // 古い毎日特典・累計特典の説明行を非表示にして、正確な仕様ブロックを挿入
      Array.from(card.querySelectorAll("div, p, span, li")).forEach(el => {
        if (el.closest("button") || el.querySelector("button")) return;
        const t = (el.textContent || "").trim();
        if (
          /毎日.*(?:結晶石|💎|予備EN|パック券|券)|累計\s*7日|累計\s*15日|累計\s*30日/.test(t) &&
          !/フロンティア・?マンスリーパス/.test(t)
        ) {
          el.style.display = "none";
        }
      });

      const infoBox = document.createElement("div");
      infoBox.className = "hf-pass-spec-box";
      infoBox.style.cssText = "margin:6px 0; padding:7px 8px; border-radius:8px; background:rgba(157,78,221,0.12); border:1px solid rgba(157,78,221,0.35); font-size:10.5px; line-height:1.5; text-align:left;";
      infoBox.innerHTML = `
        <div style="font-weight:900; color:#7c3aed; margin-bottom:3px;">🎁 30日間の受取特典（ログインボーナス連動）</div>
        <div>・毎日受取：<strong>💎25 ＋ 🎟️券×1 ＋ ⚡予備EN+100</strong></div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-top:5px; text-align:center; font-size:9.5px;">
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:6px; padding:4px 2px;">
            <div style="color:var(--muted);">累計7日</div>
            <strong>💎240 / 🎟️×3</strong>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:6px; padding:4px 2px;">
            <div style="color:var(--muted);">累計15日</div>
            <strong>💎480 / 💠コア×8</strong>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:6px; padding:4px 2px;">
            <div style="color:var(--muted);">累計30日</div>
            <strong>👑SSR確定＋💎640</strong>
          </div>
        </div>
      `;

      const actionBtn = card.querySelector("button");
      if (actionBtn && actionBtn.parentNode === card) {
        card.insertBefore(infoBox, actionBtn);
      } else {
        card.appendChild(infoBox);
      }
    });

    // 3. ショップ品揃え更新ボタンに現在の回数と段階コストを反映
    const tr = ensureShopRefreshTracker();
    const btns = Array.from(shopRoot.querySelectorAll("button"));
    btns.forEach(btn => {
      if (!isShopRefreshButton(btn)) return;
      if (!btn.dataset.hfOrigText) {
        btn.dataset.hfOrigText = btn.textContent || "";
        const parsed = parseCostFromButton(btn);
        if (parsed > 0 && _hfShopBaseCost === 0) _hfShopBaseCost = parsed;
      }
      const nextCost = getNextShopRefreshCost();
      btn.textContent = `🔄 品揃え更新（本日${tr.count + 1}回目：🪙${nextCost.toLocaleString()}）`;
      btn.dataset.hfRefreshBtn = "1";
    });
  }

  // 実際の更新関数を実行し、クレジット消費額を段階コストへ厳密調整
  function runScaledRefresh(execFn) {
    if (_hfShopRefreshing || typeof state === "undefined" || !state) return;
    const tr = ensureShopRefreshTracker();
    const targetCost = getNextShopRefreshCost();
    const beforeCr = Number(state.credits || 0);

    if (beforeCr < targetCost) {
      if (typeof playSfx === "function") playSfx("tap");
      if (typeof showToast === "function") {
        showToast(`🪙 クレジットが不足しています（本日${tr.count + 1}回目の更新：必要 ${targetCost.toLocaleString()}）`);
      }
      return;
    }

    _hfShopRefreshing = true;
    // 元の更新関数が内部で固定額チェックに失敗しないよう一時保護
    const beforeShopSnap = JSON.stringify(state.shop || state.dailyShop || state.shopItems || "");
    try {
      execFn();
    } finally {
      _hfShopRefreshing = false;
    }

    const afterCr = Number(state.credits || 0);
    const afterShopSnap = JSON.stringify(state.shop || state.dailyShop || state.shopItems || "");
    const didRefresh = afterCr < beforeCr || afterShopSnap !== beforeShopSnap;

    if (didRefresh) {
      // 元関数の固定消費額に関わらず、厳密に targetCost だけ減るように補正
      state.credits = Math.max(0, beforeCr - targetCost);
      tr.count += 1;
      if (typeof saveGame === "function") saveGame();
      if (typeof renderTopBar === "function") renderTopBar();
      setTimeout(syncShopDomAndLabels, 30);
      if (typeof showToast === "function") {
        const nextCost = getNextShopRefreshCost();
        showToast(`🔄 品揃えを更新しました！（消費 🪙${targetCost.toLocaleString()} ／ 次回 🪙${nextCost.toLocaleString()}）`);
      }
    }
  }

  function installFix005Hooks() {
    // 更新関数を網羅的にラップ
    ["shopRefresh", "refreshShop", "refreshDailyShop", "rerollShop", "updateShopStock", "resetShopLineup"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf005Hooked) {
        const orig = window[fnName];
        const wrapped = function() {
          if (_hfShopRefreshing) return orig.apply(this, arguments);
          return runScaledRefresh(() => orig.apply(this, arguments));
        };
        wrapped._hf005Hooked = true;
        window[fnName] = wrapped;
      }
    });

    // 描画関数フック
    ["renderShopView", "renderShop", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf005Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(syncShopDomAndLabels, 40);
          return r;
        };
        window[fnName]._hf005Hooked = true;
      }
    });

    // 関数名が想定外だった場合もボタンクリックをキャプチャで確実に保護
    if (!document._hf005ClickBound) {
      document._hf005ClickBound = true;
      document.addEventListener("click", (e) => {
        const btn = e.target?.closest?.("button[data-hf-refresh-btn='1']");
        if (!btn || _hfShopRefreshing) return;
        const tr = ensureShopRefreshTracker();
        const targetCost = getNextShopRefreshCost();
        if (Number(state?.credits || 0) < targetCost) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (typeof playSfx === "function") playSfx("tap");
          if (typeof showToast === "function") {
            showToast(`🪙 クレジットが不足しています（本日${tr.count + 1}回目の更新：必要 ${targetCost.toLocaleString()}）`);
          }
        }
      }, true);
    }

    syncShopDomAndLabels();
  }

  const boot = () => {
    installFix005Hooks();
    setTimeout(installFix005Hooks, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #006] Lv.100到達済み（すでに上限）の隊員を確実にLv.101〜∞へ強化可能にする
// ---------------------------------------------------------
(function fix006_ForceUnlockMaxLevelChars() {
  let _hfLastCharId = "";
  let _hfObserverTimer = null;

  function getActualCharLv(charId) {
    if (!charId || typeof state === "undefined" || !state) return 1;
    const uLv = Number(state.uncapped?.charLevels?.[charId] || 0);
    const sLv = Number(state.charLevels?.[charId] || 1);
    const fnLv = window.MF_UNCAPPED?.getCharLv ? Number(window.MF_UNCAPPED.getCharLv(charId) || 1) : 1;
    return Math.max(1, sLv, uLv, fnLv);
  }

  function getActualCharDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return 0;
    const uDp = Number(state.uncapped?.charDupes?.[charId] || 0);
    const sDp = Number(state.charDupes?.[charId] || 0);
    const fnDp = window.MF_UNCAPPED?.getCharDupe ? Number(window.MF_UNCAPPED.getCharDupe(charId) || 0) : 0;
    const lbDp = window.MF_LIMIT_BREAK?.getDupeCount ? Number(window.MF_LIMIT_BREAK.getDupeCount(charId) || 0) : 0;
    return Math.max(0, sDp, uDp, fnDp, lbDp);
  }

  function getMaxDupeForLv(lv) {
    return lv < 100 ? 5 : 5 + Math.floor((lv - 100) / 10);
  }

  function calcLvCost(curLv) {
    const over = Math.max(0, curLv - 100);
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

  function calcDupeCost(curDupe) {
    const step = Math.max(0, curDupe - 5);
    return {
      reqLv:   110 + step * 10,
      rainbow: 1 + Math.floor(step / 2),
      crests:  Math.round(150 * Math.pow(1.35, step)),
      cores:   Math.round(40 * Math.pow(1.30, step)),
      credits: Math.round(120000 * Math.pow(1.35, step))
    };
  }

  // 単体完結もできる超越Lvアップ実行
  function hfExecUncappedLv(charId) {
    if (!charId || typeof state === "undefined" || !state) return;
    _hfLastCharId = charId;

    if (typeof window.ucUpgradeCharLv === "function") {
      window.ucUpgradeCharLv(charId);
      setTimeout(() => {
        refreshCharDetailEverywhere(charId);
        scanAndPatchLv100UI(charId);
      }, 45);
      return;
    }

    const lv = getActualCharLv(charId);
    if (lv < 100) return;
    const c = calcLvCost(lv);
    if (Number(state.expBooks || 0) < c.books)   { showToast?.(`📘 作戦記録が不足（必要 ${c.books.toLocaleString()}）`); return; }
    if (Number(state.cores || 0) < c.cores)      { showToast?.(`💠 元素コアが不足（必要 ${c.cores.toLocaleString()}）`); return; }
    if (Number(state.arcCrests || 0) < c.crests) { showToast?.(`💠 スター・クレストが不足（必要 ${c.crests.toLocaleString()}）`); return; }
    if (Number(state.credits || 0) < c.credits)  { showToast?.(`🪙 クレジットが不足（必要 ${c.credits.toLocaleString()}）`); return; }
    if (c.rainbow > 0 && Number(state.rainbowCores || 0) < c.rainbow) {
      showToast?.(`🌈 虹の共鳴コアが不足（必要 ${c.rainbow}）`);
      return;
    }

    state.expBooks -= c.books;
    state.cores -= c.cores;
    state.arcCrests -= c.crests;
    state.credits -= c.credits;
    if (c.rainbow > 0) state.rainbowCores -= c.rainbow;

    const nextLv = lv + 1;
    state.charLevels = state.charLevels || {};
    state.charLevels[charId] = nextLv;
    state.uncapped = state.uncapped || { charLevels: {}, charDupes: {}, cardLevels: {} };
    state.uncapped.charLevels = state.uncapped.charLevels || {};
    state.uncapped.charLevels[charId] = nextLv;

    saveGame?.();
    playSfx?.(c.isBreakthrough ? "win" : "gift");
    renderTopBar?.();
    refreshCharDetailEverywhere(charId);
    setTimeout(() => scanAndPatchLv100UI(charId), 45);

    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast?.(
      c.isBreakthrough
        ? `🌌 ${chName} が Lv.${nextLv} へ限界突破！！（⭐凸上限が +${getMaxDupeForLv(nextLv)} に解放！）`
        : `🌌 ${chName} が Lv.${nextLv} へ超越強化！（全ステ +3.5%）`
    );
  }

  // 単体完結もできる超越凸実行
  function hfExecUncappedDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return;
    _hfLastCharId = charId;

    if (typeof window.ucUpgradeCharDupe === "function") {
      window.ucUpgradeCharDupe(charId);
      setTimeout(() => {
        refreshCharDetailEverywhere(charId);
        scanAndPatchLv100UI(charId);
      }, 45);
      return;
    }

    const lv = getActualCharLv(charId);
    const dupe = getActualCharDupe(charId);
    const maxDupe = getMaxDupeForLv(lv);
    const c = calcDupeCost(dupe);
    if (dupe < 5) { showToast?.("まずは通常の限界突破で完凸（+5）に到達してください"); return; }
    if (dupe >= maxDupe || lv < c.reqLv) { showToast?.(`🔒 凸+${dupe + 1} には Lv.${c.reqLv} 以上が必要です`); return; }
    if (Number(state.rainbowCores || 0) < c.rainbow) { showToast?.(`🌈 虹コア不足（必要 ${c.rainbow}）`); return; }
    if (Number(state.arcCrests || 0) < c.crests)     { showToast?.(`💠 クレスト不足（必要 ${c.crests.toLocaleString()}）`); return; }
    if (Number(state.cores || 0) < c.cores)          { showToast?.(`💠 元素コア不足（必要 ${c.cores.toLocaleString()}）`); return; }
    if (Number(state.credits || 0) < c.credits)      { showToast?.(`🪙 クレジット不足（必要 ${c.credits.toLocaleString()}）`); return; }

    state.rainbowCores -= c.rainbow;
    state.arcCrests -= c.crests;
    state.cores -= c.cores;
    state.credits -= c.credits;

    const nextDupe = dupe + 1;
    state.uncapped = state.uncapped || { charLevels: {}, charDupes: {}, cardLevels: {} };
    state.uncapped.charDupes = state.uncapped.charDupes || {};
    state.uncapped.charDupes[charId] = nextDupe;

    saveGame?.();
    playSfx?.("win");
    renderTopBar?.();
    refreshCharDetailEverywhere(charId);
    setTimeout(() => scanAndPatchLv100UI(charId), 45);

    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast?.(`⭐ ${chName} が 超越限界突破 +${nextDupe} に到達！！（全ステ +15.0%！）`);
  }

  function refreshCharDetailEverywhere(charId) {
    ["renderCharDetail", "openCharDetail", "renderGrowthView", "renderSquadView", "renderPartyEditor"].forEach(fn => {
      if (typeof window[fn] === "function") {
        try {
          if (fn === "renderCharDetail" || fn === "openCharDetail") {
            const modalOpen = !!document.querySelector(".modal-overlay.active");
            if (modalOpen || fn === "renderCharDetail") window[fn](charId);
          } else {
            window[fn]();
          }
        } catch (_) {}
      }
    });
  }

  function findCharIdInElement(el) {
    if (!el) return "";
    // 1. onclick属性から抽出
    const clickables = el.querySelectorAll("[onclick]");
    for (const node of clickables) {
      const oc = node.getAttribute("onclick") || "";
      const m = oc.match(/(?:levelUpCharacter|levelUpChar|upgradeCharLevel|unlockSkillNode|attemptAscensionTrial|executeManualLimitBreak|ucUpgradeCharLv|hfExecUncappedLv|renderCharDetail|openCharDetail)\(\s*['"]([^'"]+)['"]/);
      if (m && m[1] && window.MF_DATA?.CHARACTERS?.[m[1]]) return m[1];
    }
    // 2. data属性
    if (el.dataset?.charId && window.MF_DATA?.CHARACTERS?.[el.dataset.charId]) return el.dataset.charId;
    // 3. グローバル選択中変数
    const globalCandidates = [
      window.currentDetailCharId,
      window.selectedCharId,
      window.selectedGrowthChar,
      window.activeGrowthCharId,
      _hfLastCharId
    ];
    for (const cand of globalCandidates) {
      if (cand && window.MF_DATA?.CHARACTERS?.[cand]) {
        const ch = window.MF_DATA.CHARACTERS[cand];
        if ((el.textContent || "").includes(ch.name)) return cand;
      }
    }
    // 4. 見出しの隊員名から照合
    const chars = window.MF_DATA?.CHARACTERS || {};
    const headers = Array.from(el.querySelectorAll("h1, h2, h3, h4, strong, .char-name")).slice(0, 10);
    for (const h of headers) {
      const txt = (h.textContent || "").trim();
      if (!txt || txt.length > 30) continue;
      const hit = Object.entries(chars).find(([id, ch]) => ch?.name && txt.includes(ch.name));
      if (hit) return hit[0];
    }
    return "";
  }

  function renderPanelHtml(charId) {
    const lv = getActualCharLv(charId);
    const dupe = getActualCharDupe(charId);
    const maxDupe = getMaxDupeForLv(lv);
    const overLv = Math.max(0, lv - 100);
    const overDupe = Math.max(0, dupe - 5);
    const mult = Math.pow(1.035, overLv) * Math.pow(1.15, overDupe);

    const lvCost = calcLvCost(lv);
    const dpCost = calcDupeCost(dupe);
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

    const curPwr = typeof window.calcCharPower === "function" ? Number(window.calcCharPower(charId) || 0) : 0;

    return `
      <div style="margin-top:10px; padding:10px; border-radius:11px; background:linear-gradient(135deg, rgba(139,70,232,0.22), rgba(0,229,255,0.14)); border:1.5px solid #c77dff; text-align:left;">
        <div class="top-row" style="margin-bottom:5px;">
          <strong style="font-size:12px; color:#e9d5ff;">🌌 限界超越育成（Lv.101〜∞ 解放中）</strong>
          <span class="tag" style="background:#9d4edd; color:#fff;">超越倍率 ×${mult.toFixed(2)}</span>
        </div>
        <div style="font-size:10.5px; margin-bottom:7px; font-weight:800;">
          現在：<strong style="color:#ffd13b;">Lv.${lv}</strong> ｜ 限界突破：<strong style="color:#6fffe9;">+${dupe} / 上限 +${maxDupe}</strong>
        </div>

        <div style="background:rgba(0,0,0,0.28); border-radius:8px; padding:7px 8px; margin-bottom:7px;">
          <div class="top-row" style="font-size:11px; margin-bottom:2px;">
            <strong>⬆️ Lv.${lv} ▶ Lv.${lv + 1}${lvCost.isBreakthrough ? "（⭐凸上限+1！）" : ""}</strong>
            <span style="color:#6fffe9; font-weight:900;">全ステ +3.5%</span>
          </div>
          ${curPwr > 0 ? `<div style="font-size:10px; color:#e2e8f0; margin-bottom:4px;">戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#6fffe9;">${Math.round(curPwr * 1.035).toLocaleString()}</strong></div>` : ""}
          <div style="font-size:10px; color:var(--muted); margin-bottom:5px; line-height:1.45;">
            必要：📘${lvCost.books.toLocaleString()} / 💠元素コア${lvCost.cores.toLocaleString()} / 💠クレスト${lvCost.crests.toLocaleString()} / 🪙${lvCost.credits.toLocaleString()}${lvCost.rainbow ? ` / 🌈虹コア${lvCost.rainbow}` : ""}
            </div>
          <button class="btn-xs ${canLv ? "btn-accent2" : ""}" style="width:100%; padding:8px; font-size:11.5px;" ${canLv ? "" : "disabled"} onclick="hfExecUncappedLv('${charId}')">
            ${canLv ? `🌌 Lv.${lv + 1} へ超越強化する！` : "素材が不足しています"}
          </button>
        </div>

        <div style="background:rgba(0,0,0,0.28); border-radius:8px; padding:7px 8px;">
          <div class="top-row" style="font-size:11px; margin-bottom:2px;">
            <strong>⭐ 超越限界突破（+${dupe} ▶ +${dupe + 1}）</strong>
            <span style="color:#ffd13b; font-weight:900;">全ステ +15.0%</span>
          </div>
          ${dupe < 5 ? `
            <div style="font-size:10px; color:var(--muted);">※通常の限界突破で完凸（+5）に達すると解放されます。</div>
          ` : `
            ${curPwr > 0 ? `<div style="font-size:10px; color:#e2e8f0; margin-bottom:4px;">戦力：${curPwr.toLocaleString()} ▶ <strong style="color:#ffd13b;">${Math.round(curPwr * 1.15).toLocaleString()}</strong></div>` : ""}
            <div style="font-size:10px; color:var(--muted); margin-bottom:5px; line-height:1.45;">
              解放条件：Lv.${dpCost.reqLv}以上（現在 Lv.${lv}）<br>
              必要：🌈虹コア${dpCost.rainbow} / 💠クレスト${dpCost.crests.toLocaleString()} / 💠元素コア${dpCost.cores.toLocaleString()} / 🪙${dpCost.credits.toLocaleString()}
            </div>
            <button class="btn-xs ${canDupe ? "btn-primary" : ""}" style="width:100%; padding:8px; font-size:11.5px;" ${canDupe ? "" : "disabled"} onclick="hfExecUncappedDupe('${charId}')">
              ${!dupeReadyByLv ? `🔒 Lv.${dpCost.reqLv} 到達で凸+${dupe + 1}解放` : (canDupe ? `⭐ 超越凸 +${dupe + 1} を実行！` : "素材が不足しています")}
            </button>
          `}
        </div>
      </div>
    `;
  }

  // 表示中の隊員詳細モーダル・育成詳細枠をスキャンし、Lv.100以上のキャラを確実に強化可能にする
  function scanAndPatchLv100UI(forcedCharId = "") {
    if (typeof state === "undefined" || !state) return;

    const containers = [];
    document.querySelectorAll(".modal-overlay.active .modal-box, .modal.active .modal-box").forEach(el => containers.push(el));
    document.querySelectorAll("#char-detail-modal.active .modal-box, #modal-char-detail.active .modal-box").forEach(el => {
      if (!containers.includes(el)) containers.push(el);
    });
    const activeView = document.querySelector(".view.active[id*='squad'], .view.active[id*='growth'], .view.active[id*='char']");
    if (activeView) {
      const sub = activeView.querySelector("#char-detail-box, #growth-char-detail, #squad-char-detail, .char-detail-box");
      if (sub && !containers.includes(sub)) containers.push(sub);
    }

    containers.forEach(box => {
      // カード詳細やショップ等の別モーダルを誤爆しないようチェック
      if (box.querySelector(".uc-card-panel") || /カード|戦術札|ショップ|プリセット|ログインボーナス/.test((box.querySelector("h2,h3,strong")?.textContent || ""))) {
        return;
      }

      const charId = forcedCharId || findCharIdInElement(box);
      if (!charId || !window.MF_DATA?.CHARACTERS?.[charId]) return;
      const lv = getActualCharLv(charId);
      if (lv < 100) return;

      // 1. 「Lv.100 / 100」「Lv.MAX」等の disabled レベルアップボタンを直接押せるように活性化
      box.querySelectorAll("button").forEach(btn => {
        if (btn.closest(".hf-uc-v6-panel") || btn.closest(".uc-char-panel")) return;
        const txt = (btn.textContent || "").trim();
        const oc = btn.getAttribute("onclick") || "";
        const isMaxLvBtn =
          (btn.disabled && /(?:Lv\.?\s*MAX|最大レベル|レベル上限|上限到達|Lv\.?\s*100|強化上限)/i.test(txt)) ||
          (/levelUp|upgradeChar/i.test(oc) && btn.disabled);
        if (isMaxLvBtn) {
          btn.disabled = false;
          btn.classList.add("btn-accent2");
          btn.textContent = `🌌 Lv.${lv + 1} へ限界超越する！`;
          btn.setAttribute("onclick", `hfExecUncappedLv('${charId}')`);
        }
      });

      // 2. Lv.100/100 表記を Lv.100+/∞ へ更新
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null);
      let tNode;
      while ((tNode = walker.nextNode())) {
        if (tNode.parentElement?.closest(".hf-uc-v6-panel, .uc-char-panel")) continue;
        const v = tNode.nodeValue || "";
        if (/Lv\.?\s*100\s*\/\s*100/.test(v)) {
          tNode.nodeValue = v.replace(/Lv\.?\s*100\s*\/\s*100/g, `Lv.${lv} / ∞`);
        }
      }

      // 3. 古い重複パネルを整理し、最新の限界超越パネルを確実に1つだけ表示
      box.querySelectorAll(".uc-char-panel, .hf-uc-fallback-panel").forEach(el => el.remove());
      let panel = box.querySelector(".hf-uc-v6-panel");
      if (!panel) {
        panel = document.createElement("div");
        panel.className = "hf-uc-v6-panel";
        box.appendChild(panel);
      }
      panel.innerHTML = renderPanelHtml(charId);
    });
  }

  function installFix006Hooks() {
    // すでに Lv.100 のキャラでも「Lv.100」で止めるあらゆる上限判定関数を突破
    ["getCharMaxLevel", "getMaxCharLevel", "getCharLevelCap", "getAscensionMaxLv", "getMaxLevelByRank"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf006Hooked) {
        const orig = window[fnName];
        window[fnName] = function(arg) {
          const base = Number(orig.apply(this, arguments) || 100);
          if (base >= 100) {
            const charId = typeof arg === "string" ? arg : _hfLastCharId;
            if (!charId || getActualCharLv(charId) >= 100) return 9999;
          }
          return base;
        };
        window[fnName]._hf006Hooked = true;
      }
    });

    // DOM変化を監視して、どんな開き方でもLv.100隊員の詳細が出た瞬間に超越UIを適用
    if (!document._hf006Observer && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_hfObserverTimer) clearTimeout(_hfObserverTimer);
        _hfObserverTimer = setTimeout(() => scanAndPatchLv100UI(""), 60);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document._hf006Observer = obs;
    }

    scanAndPatchLv100UI("");
  }

  window.hfExecUncappedLv = hfExecUncappedLv;
  window.hfExecUncappedDupe = hfExecUncappedDupe;

  const boot = () => {
    installFix006Hooks();
    setTimeout(installFix006Hooks, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
 
