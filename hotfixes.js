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
// [FIX #005] マスター領域 MAX Lv.100 隊員の限界超越（Lv.101〜∞ & 超越凸+6〜∞）直結パッチ
// ---------------------------------------------------------
(function fix005_MasterLv100DirectUncapped() {
  let _hfObsTimer = null;

  function getRealLv(charId) {
    if (!charId || typeof state === "undefined" || !state) return 1;
    return Math.max(
      1,
      Number(state.charLevels?.[charId] || 1),
      Number(state.uncapped?.charLevels?.[charId] || 1),
      Number(window.MF_UNCAPPED?.getCharLv?.(charId) || 1)
    );
  }

  function getRealDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return 0;
    return Math.max(
      0,
      Number(state.charDupes?.[charId] || 0),
      Number(state.uncapped?.charDupes?.[charId] || 0),
      Number(window.MF_UNCAPPED?.getCharDupe?.(charId) || 0),
      Number(window.MF_LIMIT_BREAK?.getDupeCount?.(charId) || 0)
    );
  }

  function getMaxDupe(lv) {
    return lv < 100 ? 5 : 5 + Math.floor((lv - 100) / 10);
  }

  function getLvCost(curLv) {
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

  function getDupeCost(curDupe) {
    const step = Math.max(0, curDupe - 5);
    return {
      reqLv:   110 + step * 10,
      rainbow: 1 + Math.floor(step / 2),
      crests:  Math.round(150 * Math.pow(1.35, step)),
      cores:   Math.round(40 * Math.pow(1.30, step)),
      credits: Math.round(120000 * Math.pow(1.35, step))
    };
  }

  // 画面上の「手動限界突破（ミコト）」などから現在表示中の隊員IDを100%確実に特定
  function detectDisplayedCharId(scopeEl) {
    const chars = window.MF_DATA?.CHARACTERS || {};
    const root = scopeEl || document.body;
    const text = root.textContent || "";

    // 1. 「手動限界突破（隊員名）」から最優先で特定
    const m = text.match(/手動限界突破\s*[（(]([^）)]+)[）)]/);
    if (m && m[1]) {
      const name = m[1].trim();
      const hit = Object.entries(chars).find(([id, ch]) => ch?.name === name || name.includes(ch?.name));
      if (hit) return hit[0];
    }

    // 2. ボタンの onclick から特定
    const btns = root.querySelectorAll("[onclick]");
    for (const b of btns) {
      const oc = b.getAttribute("onclick") || "";
      const hit = oc.match(/(?:levelUpCharacter|levelUpChar|unlockSkillNode|attemptAscensionTrial|executeManualLimitBreak|hfMasterUpgradeLv|ucUpgradeCharLv)\(\s*['"]([^'"]+)['"]/);
      if (hit && hit[1] && chars[hit[1]]) return hit[1];
    }

    // 3. 固有スキルの文字から特定
    for (const [id, ch] of Object.entries(chars)) {
      const activeSkill = (ch?.skills?.active || "").split("：")[0];
      if (activeSkill && activeSkill.length >= 4 && text.includes(activeSkill)) return id;
    }
    return "";
  }

  function refreshCurrentCharPage(charId) {
    if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}
    ["renderCharDetail", "openCharDetail", "renderSquadView", "renderGrowthView", "renderPartyEditor"].forEach(fn => {
      if (typeof window[fn] === "function") {
        try {
          if (fn === "renderCharDetail" || fn === "openCharDetail") window[fn](charId);
          else window[fn]();
        } catch (_) {}
      }
    });
    setTimeout(patchMasterLv100Cards, 50);
  }

  function hfMasterUpgradeLv(charId) {
    if (!charId || typeof state === "undefined" || !state) return;
    if (typeof window.ucUpgradeCharLv === "function") {
      window.ucUpgradeCharLv(charId);
      setTimeout(() => refreshCurrentCharPage(charId), 40);
      return;
    }

    const lv = getRealLv(charId);
    if (lv < 100) return;
    const c = getLvCost(lv);
    if (Number(state.expBooks || 0) < c.books)   { showToast?.(`📘 作戦記録不足（必要 ${c.books.toLocaleString()}）`); return; }
    if (Number(state.cores || 0) < c.cores)      { showToast?.(`💠 元素コア不足（必要 ${c.cores.toLocaleString()}）`); return; }
    if (Number(state.arcCrests || 0) < c.crests) { showToast?.(`💠 クレスト不足（必要 ${c.crests.toLocaleString()}）`); return; }
    if (Number(state.credits || 0) < c.credits)  { showToast?.(`🪙 クレジット不足（必要 ${c.credits.toLocaleString()}）`); return; }
    if (c.rainbow > 0 && Number(state.rainbowCores || 0) < c.rainbow) {
      showToast?.(`🌈 虹コア不足（必要 ${c.rainbow}）`);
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
    state.uncapped.charLevels[charId] = nextLv;

    saveGame?.();
    playSfx?.(c.isBreakthrough ? "win" : "gift");
    refreshCurrentCharPage(charId);
    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast?.(
      c.isBreakthrough
        ? `🌌 ${chName} が Lv.${nextLv} へ限界突破！！（⭐凸上限が +${getMaxDupe(nextLv)} に解放！）`
        : `🌌 ${chName} が Lv.${nextLv} へ超越強化！（全ステ +3.5%）`
    );
  }

  function hfMasterUpgradeDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return;
    if (typeof window.ucUpgradeCharDupe === "function") {
      window.ucUpgradeCharDupe(charId);
      setTimeout(() => refreshCurrentCharPage(charId), 40);
      return;
    }

    const lv = getRealLv(charId);
    const dupe = getRealDupe(charId);
    const maxDupe = getMaxDupe(lv);
    const c = getDupeCost(dupe);
    if (dupe < 5) { showToast?.("まずは完凸（+5）に到達してください"); return; }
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
    state.uncapped.charDupes[charId] = nextDupe;

    saveGame?.();
    playSfx?.("win");
    refreshCurrentCharPage(charId);
    const chName = window.MF_DATA?.CHARACTERS?.[charId]?.name || charId;
    showToast?.(`⭐ ${chName} が 超越限界突破 +${nextDupe} に到達！！（全ステ +15.0%！）`);
  }

  function buildPanelHtml(charId) {
    const lv = getRealLv(charId);
    const dupe = getRealDupe(charId);
    const maxDupe = getMaxDupe(lv);
    const mult = Math.pow(1.035, Math.max(0, lv - 100)) * Math.pow(1.15, Math.max(0, dupe - 5));

    const lvCost = getLvCost(lv);
    const dpCost = getDupeCost(dupe);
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
      <div style="margin-top:9px; padding:10px; border-radius:11px; background:linear-gradient(135deg, rgba(139,70,232,0.16), rgba(0,200,255,0.12)); border:2px solid #9d4edd; text-align:left;">
        <div class="top-row" style="margin-bottom:5px;">
          <strong style="font-size:12.5px; color:#6d28d9;">🌌 限界超越育成（Lv.101〜∞ 解放中）</strong>
          <span class="tag" style="background:#9d4edd; color:#fff; font-weight:900;">超越 ×${mult.toFixed(2)}倍</span>
        </div>
        <div style="font-size:11px; margin-bottom:7px; font-weight:800;">
          現在：<strong>Lv.${lv}</strong> ｜ 限界突破：<strong>+${dupe} / 上限 +${maxDupe}</strong>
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
          <button class="btn-xs ${canLv ? "btn-accent2" : ""}" style="width:100%; padding:8px; font-size:12px;" ${canLv ? "" : "disabled"} onclick="hfMasterUpgradeLv('${charId}')">
            ${canLv ? `🌌 Lv.${lv + 1} へ超越強化する！` : "素材が不足しています"}
          </button>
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
            <button class="btn-xs ${canDupe ? "btn-primary" : ""}" style="width:100%; padding:8px; font-size:12px;" ${canDupe ? "" : "disabled"} onclick="hfMasterUpgradeDupe('${charId}')">
              ${!dupeReadyByLv ? `🔒 Lv.${dpCost.reqLv} 到達で凸+${dupe + 1}解放` : (canDupe ? `⭐ 超越凸 +${dupe + 1} を実行！` : "素材が不足しています")}
            </button>
          `}
        </div>
      </div>
    `;
  }

  function patchMasterLv100Cards() {
    if (typeof state === "undefined" || !state) return;

    // 画面内の「マスター領域 MAX Lv.100 達成！」または「Lv.100 / 100」を含むカードを直接検出
    const candidates = Array.from(document.querySelectorAll(".card, section, div")).filter(el => {
      if (el.offsetParent === null) return false; // 非表示ビューは除外
      if (el.classList.contains("hf-master-uc-panel")) return false;
      const txt = el.textContent || "";
      if (!/マスター領域\s*MAX\s*Lv\.?\s*100|Lv\.?\s*100\s*\/\s*100/.test(txt)) return false;
      // 一番内側のカード要素だけを対象にする
      return !Array.from(el.children).some(ch =>
        !ch.classList.contains("hf-master-uc-panel") &&
        /マスター領域\s*MAX\s*Lv\.?\s*100|Lv\.?\s*100\s*\/\s*100/.test(ch.textContent || "") &&
        (ch.classList.contains("card") || ch.textContent.includes("昇格ランク"))
      );
    });

    if (candidates.length === 0) return;

    candidates.forEach(lvCard => {
      // 同じページ（親ビュー）から表示中の隊員IDを特定
      const pageRoot = lvCard.closest(".view, .modal-box, main") || lvCard.parentElement?.parentElement || document.body;
      const charId = detectDisplayedCharId(pageRoot);
      if (!charId) return;

      const lv = getRealLv(charId);
      const dupe = getRealDupe(charId);
      const maxDupe = getMaxDupe(lv);
      if (lv < 100) return;

      // 1. 「Lv.100 / 100」を実際の超越Lvへ同期
      const walker = document.createTreeWalker(lvCard, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement?.closest(".hf-master-uc-panel")) continue;
        const v = node.nodeValue || "";
        if (/Lv\.?\s*100\s*\/\s*100/.test(v)) {
          node.nodeValue = v.replace(/Lv\.?\s*100\s*\/\s*100/g, `Lv.${lv} / ∞`);
        } else if (lv > 100 && /マスター領域\s*MAX\s*Lv\.?\s*100\s*達成！/.test(v)) {
          node.nodeValue = v.replace(/マスター領域\s*MAX\s*Lv\.?\s*100\s*達成！/g, `🌌 限界超越領域 Lv.${lv} 到達！`);
        }
      }

      // 2. 超越凸（+6以上）がある場合は、上の「凸 +5 / 5 MAX」表記も同期
      if (dupe > 5) {
        const dpWalker = document.createTreeWalker(pageRoot, NodeFilter.SHOW_TEXT, null);
        let dNode;
        while ((dNode = dpWalker.nextNode())) {
          if (dNode.parentElement?.closest(".hf-master-uc-panel")) continue;
          const v = dNode.nodeValue || "";
          if (/凸\s*\+5\s*\/\s*5\s*MAX/.test(v)) {
            dNode.nodeValue = v.replace(/凸\s*\+5\s*\/\s*5\s*MAX/g, `凸 +${dupe} / ${maxDupe}`);
          }
        }
      }

      // 3. Lv.100カードのすぐ中に限界超越育成パネルを1つだけ描画
      let panel = lvCard.querySelector(".hf-master-uc-panel");
      if (!panel) {
        panel = document.createElement("div");
        panel.className = "hf-master-uc-panel";
        lvCard.appendChild(panel);
      }
      const sig = `${charId}:${lv}:${dupe}:${state.expBooks}:${state.cores}:${state.arcCrests}:${state.credits}:${state.rainbowCores}`;
      if (panel.dataset.sig !== sig) {
        panel.dataset.sig = sig;
        panel.innerHTML = buildPanelHtml(charId);
      }
    });
  }

  window.hfMasterUpgradeLv = hfMasterUpgradeLv;
  window.hfMasterUpgradeDupe = hfMasterUpgradeDupe;

  function boot() {
    if (!document._hf005MasterObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_hfObsTimer) clearTimeout(_hfObsTimer);
        _hfObsTimer = setTimeout(patchMasterLv100Cards, 60);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      document._hf005MasterObs = obs;
    }
    patchMasterLv100Cards();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 250));
  else setTimeout(boot, 250);
})();

// ---------------------------------------------------------
// [FIX #006] ショップ「品揃え更新」ボタンの文字・最新費用を確実に同期
// ---------------------------------------------------------
(function fix006_ShopRefreshLabelSync() {
  let _shopObsTimer = null;

  function calcCurrentShopRefreshInfo() {
    const today = typeof getLoginTodayStr === "function"
      ? getLoginTodayStr()
      : new Date().toISOString().slice(0, 10);
    const sh = state?.shopState && state.shopState.dateKey === today
      ? state.shopState
      : { dateKey: today, refreshCount: 0 };
    const cnt = Math.max(0, Number(sh.refreshCount || 0));
    const cost = typeof window.getShopRefreshCost === "function"
      ? Number(window.getShopRefreshCost(cnt))
      : Math.round(3000 * Math.pow(2, cnt));
    return { cnt, nextNum: cnt + 1, cost };
  }

  function syncShopRefreshButtonText() {
    if (typeof state === "undefined" || !state) return;
    const shopRoot =
      document.getElementById("shop-header-info") ||
      document.getElementById("view-shop") ||
      document.querySelector(".view.active[id*='shop']");
    if (!shopRoot) return;

    const { cnt, nextNum, cost } = calcCurrentShopRefreshInfo();
    const targetLabel = `🔄 品揃え更新（${nextNum}回目：🪙${cost.toLocaleString()}）`;

    const btns = Array.from(shopRoot.querySelectorAll("button")).filter(b => {
      const oc = b.getAttribute("onclick") || "";
      const txt = (b.textContent || "").trim();
      return /refreshShopLineup|refreshShop|shopRefresh/i.test(oc) || /品揃え更新|更新\(\d+回目/.test(txt);
    });

    btns.forEach(btn => {
      if (btn.textContent !== targetLabel) {
        btn.textContent = targetLabel;
      }
    });

    // ヘッダー内の更新回数・クレジット表示も同期
    const header = document.getElementById("shop-header-info");
    if (header) {
      let note = header.querySelector(".hf-shop-refresh-note");
      if (!note && btns.length > 0) {
        note = document.createElement("div");
        note.className = "hf-shop-refresh-note";
        note.style.cssText = "font-size:10px; color:var(--muted); margin-top:3px;";
        header.appendChild(note);
      }
      if (note) {
        const nextAfter = typeof window.getShopRefreshCost === "function"
          ? Number(window.getShopRefreshCost(cnt + 1))
          : Math.round(3000 * Math.pow(2, cnt + 1));
        const txt = `本日の更新回数：${cnt}回 ／ 次回更新費用：🪙${cost.toLocaleString()}（その次は 🪙${nextAfter.toLocaleString()}）`;
        if (note.textContent !== txt) note.textContent = txt;
      }
    }
  }

  function installFix006() {
    ["renderShopView", "refreshShopLineup", "buyShopItem", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf006Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(syncShopRefreshButtonText, 25);
          return r;
        };
        window[fnName]._hf006Hooked = true;
      }
    });

    if (!document._hf006ShopObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_shopObsTimer) clearTimeout(_shopObsTimer);
        _shopObsTimer = setTimeout(syncShopRefreshButtonText, 40);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      document._hf006ShopObs = obs;
    }

    syncShopRefreshButtonText();
  }

  const boot = () => {
    installFix006();
    setTimeout(installFix006, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #007] 究極鍛造（タワー到達階・レイド最高ダメージ）条件判定の完全同期
// ---------------------------------------------------------
(function fix007_UltimateForgeConditionSync() {
  // あらゆる保存キーから実際のタワー最高階＆レイド最高ダメージを収集
  function getTrueEndgameRecords() {
    if (typeof state === "undefined" || !state) return { bestFloor: 0, bestRaid: 0 };

    const eg = state.endgame || {};
    const tw = (state.tower && typeof state.tower === "object") ? state.tower : {};
    const rd = (state.raid && typeof state.raid === "object") ? state.raid : {};

    const floorCandidates = [
      eg.towerClearedFloor, eg.towerBest, eg.towerMaxFloor, eg.towerBestFloor, eg.maxFloor, eg.towerFloor,
      tw.clearedFloor, tw.maxFloor, tw.bestFloor, tw.best, tw.highestFloor, tw.floor,
      state.towerClearedFloor, state.towerMaxFloor, state.towerBestFloor, state.towerBest, state.towerFloor,
      typeof window.getTowerMaxFloor === "function" ? window.getTowerMaxFloor() : 0,
      typeof window.getTowerBestFloor === "function" ? window.getTowerBestFloor() : 0
    ];

    const raidCandidates = [
      eg.raidBestScore, eg.raidBest, eg.raidBestDamage, eg.raidHighScore, eg.raidMaxDamage, eg.bestRaidDamage,
      rd.bestScore, rd.bestDamage, rd.highScore, rd.best, rd.maxDamage, rd.topDamage, rd.maxScore,
      state.raidBestScore, state.raidBestDamage, state.raidHighScore, state.raidBest, state.raidMaxDamage, state.bestRaidDamage,
      typeof window.getRaidBestScore === "function" ? window.getRaidBestScore() : 0,
      typeof window.getRaidBestDamage === "function" ? window.getRaidBestDamage() : 0
    ];

    // ボス別レイド記録オブジェクト等があればその最大値も拾う
    [eg.raidRecords, eg.raidBestByBoss, rd.records, rd.bestByBoss, state.raidRecords].forEach(obj => {
      if (!obj || typeof obj !== "object") return;
      Object.values(obj).forEach(v => {
        if (typeof v === "number") raidCandidates.push(v);
        else if (v && typeof v === "object") {
          raidCandidates.push(v.best, v.bestDamage, v.bestScore, v.score, v.damage, v.maxDamage);
        }
      });
    });

    // goals_system.js の統計値からも補完
    if (typeof window.gsGetMiscStats === "function") {
      try {
        const ms = window.gsGetMiscStats();
        if (ms) {
          floorCandidates.push(ms.towerFloor, ms.towerBest, ms.maxTowerFloor);
          raidCandidates.push(ms.raidBest, ms.raidBestScore, ms.raidBestDamage);
        }
      } catch (_) {}
    }

    const bestFloor = Math.max(0, ...floorCandidates.map(v => Number(v || 0)).filter(n => !Number.isNaN(n)));
    const bestRaid = Math.max(0, ...raidCandidates.map(v => Number(v || 0)).filter(n => !Number.isNaN(n)));
    return { bestFloor, bestRaid };
  }

  // 全保存キーへ最高記録を安全に同期（既存構造は壊さない）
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
      if (state.tower && typeof state.tower === "object") {
        state.tower.clearedFloor = Math.max(Number(state.tower.clearedFloor || 0), bestFloor);
        state.tower.maxFloor = Math.max(Number(state.tower.maxFloor || 0), bestFloor);
        state.tower.bestFloor = Math.max(Number(state.tower.bestFloor || 0), bestFloor);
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
      if (state.raid && typeof state.raid === "object") {
        state.raid.bestScore = Math.max(Number(state.raid.bestScore || 0), bestRaid);
        state.raid.bestDamage = Math.max(Number(state.raid.bestDamage || 0), bestRaid);
        state.raid.highScore = Math.max(Number(state.raid.highScore || 0), bestRaid);
        state.raid.best = Math.max(Number(state.raid.best || 0), bestRaid);
      }
    }

    return { bestFloor, bestRaid };
  }

  // gafForgeItem 実行中だけ state.tower / state.raid が未定義でも参照できるよう一時補完
  function runWithEndgameBridge(fn) {
    const { bestFloor, bestRaid } = syncEndgameRecordKeys();
    const hadTower = Object.prototype.hasOwnProperty.call(state, "tower");
    const hadRaid = Object.prototype.hasOwnProperty.call(state, "raid");

    if (!hadTower && bestFloor > 0) {
      state.tower = { clearedFloor: bestFloor, maxFloor: bestFloor, bestFloor, best: bestFloor, floor: bestFloor };
    }
    if (!hadRaid && bestRaid > 0) {
      state.raid = { bestScore: bestRaid, bestDamage: bestRaid, highScore: bestRaid, best: bestRaid, maxDamage: bestRaid };
    }

    try {
      return fn();
    } finally {
      if (!hadTower) delete state.tower;
      if (!hadRaid) delete state.raid;
    }
  }

  function installFix007() {
    syncEndgameRecordKeys();

    if (typeof window.gafForgeItem === "function" && !window.gafForgeItem._hf007Hooked) {
      const origForge = window.gafForgeItem;
      const wrappedForge = function() {
        return runWithEndgameBridge(() => origForge.apply(this, arguments));
      };
      wrappedForge._hf007Hooked = true;
      window.gafForgeItem = wrappedForge;
      try { gafForgeItem = wrappedForge; } catch (_) {}
    }

    ["renderCraftView", "gafRenderForgeSection", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf007Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          syncEndgameRecordKeys();
          return orig.apply(this, arguments);
        };
        window[fnName]._hf007Hooked = true;
      }
    });
  }

  window.MF_HOTFIXES = window.MF_HOTFIXES || {};
  window.MF_HOTFIXES.syncEndgameRecordKeys = syncEndgameRecordKeys;

  const boot = () => {
    installFix007();
    setTimeout(installFix007, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #008] 戦術カード詳細モーダルの倍率二重計算バグ修正（バトル採用値へ完全統一）
// ---------------------------------------------------------
(function fix008_CardSummaryDoubleScaleFix() {
  let _cardObsTimer = null;

  function patchCardScalingDoubleGuard() {
    if (!window.MF_CARDS) return;

    // 1. computeScaledTacticCard：すでに計算済みのカードへ二度掛けされるのを完全防止
    if (typeof window.MF_CARDS.computeScaledTacticCard === "function" && !window.MF_CARDS.computeScaledTacticCard._hf008Hooked) {
      const origCompute = window.MF_CARDS.computeScaledTacticCard;
      const wrappedCompute = function(baseCard, lvInput) {
        if (!baseCard) return null;
        const reqLv = Math.max(1, Number(lvInput || baseCard.level || baseCard.cardLv || 1));

        // すでにスケーリング済みのオブジェクトが再度渡された場合
        if (baseCard._hfScaled) {
          if (reqLv <= Number(baseCard._hfScaledLv || 1)) {
            return { ...baseCard };
          }
          // 次Lvプレビュー等（より高いLv指定）のときだけマスターデータから1回計算
          const pool = window.MF_CARDS.TACTIC_CARDS || {};
          const master = (baseCard.id && pool[baseCard.id]) ? pool[baseCard.id] : baseCard;
          const res = origCompute.call(this, master, reqLv);
          if (res) {
            res._hfScaled = true;
            res._hfScaledLv = reqLv;
            res.cardLv = reqLv;
            res.level = reqLv;
          }
          return res;
        }

        // マスターデータが存在する戦術カードは必ず素の定義から1回だけ計算
        const pool = window.MF_CARDS.TACTIC_CARDS || {};
        const master = (baseCard.id && pool[baseCard.id]) ? pool[baseCard.id] : baseCard;
        const res = origCompute.call(this, master, reqLv);
        if (res) {
          res._hfScaled = true;
          res._hfScaledLv = reqLv;
          res.cardLv = reqLv;
          res.level = reqLv;
        }
        return res;
      };
      wrappedCompute._hf008Hooked = true;
      window.MF_CARDS.computeScaledTacticCard = wrappedCompute;
    }

    // 2. getLeveledTacticCard：戻り値に _hfScaled 印を確実に付与
    if (typeof window.MF_CARDS.getLeveledTacticCard === "function" && !window.MF_CARDS.getLeveledTacticCard._hf008Hooked) {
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
      wrappedLeveled._hf008Hooked = true;
      window.MF_CARDS.getLeveledTacticCard = wrappedLeveled;
    }
  }

  // カード詳細モーダル内の緑サマリー枠をバトル採用データへ強制同期（自前計算対策）
  function syncCardDetailModalSummary(forcedCardOrId = null) {
    const modal = document.querySelector(".modal-overlay.active");
    if (!modal || !window.MF_CARDS?.TACTIC_CARDS) return;
    const box = modal.querySelector(".modal-box");
    if (!box) return;

    const pool = window.MF_CARDS.TACTIC_CARDS;
    let cardId = "";
    if (forcedCardOrId) {
      cardId = typeof forcedCardOrId === "object" ? (forcedCardOrId.id || "") : String(forcedCardOrId);
    }
    if (!cardId || !pool[cardId]) {
      const upBtn = box.querySelector("button[onclick*='ucUpgradeCardLv'], button[onclick*='upgradeTacticCardLevel']");
      const oc = upBtn?.getAttribute("onclick") || "";
      const m = oc.match(/\(\s*['"]([^'"]+)['"]/);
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

    // 1. 緑のサマリー枠（現在攻撃倍率の括弧書きや効果サマリー）をバトル実数値へ一致させる
    const summaryTargets = Array.from(box.querySelectorAll("div, p")).filter(el => {
      if (el.closest(".uc-card-panel") || el.querySelector("button, .uc-card-panel")) return false;
      const t = (el.textContent || "").trim();
      if (!t || t.length > 180) return false;
      if (realCard.desc && t.includes(realCard.desc)) return false;
      if (t.includes("コツ：")) return false;
      return t.includes("現在攻撃倍率") || (t.includes("/") && /(?:%|倍)/.test(t) && !t.includes("デッキ投入上限"));
    });

    if (summaryTargets.length > 0) {
      // 一番内側の要素だけを更新
      const inner = summaryTargets.find(el => !summaryTargets.some(other => other !== el && el.contains(other))) || summaryTargets[0];
      if (inner && inner.textContent.trim() !== realCard.summary) {
        inner.textContent = realCard.summary;
      }
    }

    // 2. Lv.6以上なら「MAX強化済み (Lv.5 / 5)」を実際の超越レベル表記へ同期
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

  function installFix008() {
    patchCardScalingDoubleGuard();

    ["openTacticCardDetail", "openCardDetailModal"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf008Hooked) {
        const orig = window[fnName];
        window[fnName] = function(cardOrId) {
          const r = orig.apply(this, arguments);
          setTimeout(() => syncCardDetailModalSummary(cardOrId), 30);
          return r;
        };
        window[fnName]._hf008Hooked = true;
      }
    });

    if (!document._hf008CardObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_cardObsTimer) clearTimeout(_cardObsTimer);
        _cardObsTimer = setTimeout(() => syncCardDetailModalSummary(null), 40);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document._hf008CardObs = obs;
    }
  }

  const boot = () => {
    installFix008();
    setTimeout(installFix008, 300);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// ---------------------------------------------------------
// [FIX #009] キャラLv・超越凸の完全青天井化（入れ子増殖バグ完全修正版）
// ---------------------------------------------------------
(function fix009_TrueInfiniteCharGrowth() {
  let _obsTimer = null;
  let _isPatching = false;

  function getLv(charId) {
    if (!charId || typeof state === "undefined" || !state) return 1;
    return Math.max(
      1,
      Number(state.charLevels?.[charId] || 1),
      Number(state.uncapped?.charLevels?.[charId] || 1)
    );
  }

  function getDupe(charId) {
    if (!charId || typeof state === "undefined" || !state) return 0;
    return Math.max(
      0,
      Number(state.charDupes?.[charId] || 0),
      Number(state.uncapped?.charDupes?.[charId] || 0),
      Number(window.MF_LIMIT_BREAK?.getDupeCount?.(charId) || 0)
    );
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

  // 自作パネル以外の純粋なテキストだけを取得（無限入れ子防止の要）
  function getPureTextWithoutPanel(el) {
    if (!el) return "";
    let out = "";
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let n;
    while ((n = walker.nextNode())) {
      if (n.parentElement?.closest(".hf-inf-uc-panel, .hf-master-uc-panel, .uc-char-panel, .hf-uc-fallback-panel, .hf-uc-v6-panel")) {
        continue;
      }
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
      const hm = oc.match(/(?:levelUpCharacter|levelUpChar|unlockSkillNode|attemptAscensionTrial|executeManualLimitBreak|hfInfUpgradeLv|hfMasterUpgradeLv|ucUpgradeCharLv)\(\s*['"]([^'"]+)['"]/);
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
    if (lv < 100) {
      showToast?.("まずは通常強化で Lv.100 に到達してください");
      return;
    }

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
      state.expBooks -= c.books;
      state.cores -= c.cores;
      state.arcCrests -= c.crests;
      state.credits -= c.credits;
      if (c.rainbow > 0) state.rainbowCores -= c.rainbow;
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
    if (dupe >= maxDupe || lv < c.reqLv) {
      showToast?.(`🔒 凸+${dupe + 1} の解放には Lv.${c.reqLv} 以上が必要です`);
      return;
    }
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
      const lvCardRegex = /(?:マスター領域\s*MAX\s*Lv\.?\s*\d+|限界超越領域\s*Lv\.?\s*\d+|昇格ランク\s*4\s*\/\s*4)/;

      // 自作パネル内部は一切除外し、本来のレベルカード（.card）だけを対象にする
      const candidates = Array.from(document.querySelectorAll(".card")).filter(el => {
        if (el.offsetParent === null) return false;
        if (el.closest(".hf-inf-uc-panel, .hf-master-uc-panel, .uc-char-panel")) return false;
        if (el.querySelector(".card")) return false;
        const pureTxt = getPureTextWithoutPanel(el);
        return lvCardRegex.test(pureTxt);
      });

      candidates.forEach(lvCard => {
        const pageRoot = lvCard.closest(".view, .modal-box, main") || lvCard.parentElement?.parentElement || document.body;
        const charId = detectCharId(pageRoot);
        if (!charId) return;

        const lv = getLv(charId);
        const dupe = getDupe(charId);
        const maxDupe = getMaxDupe(lv);
        if (lv < 100) return;

        // 古いパネルや誤って入れ子になったパネルを一掃
        lvCard.querySelectorAll(".hf-master-uc-panel, .uc-char-panel, .hf-uc-fallback-panel, .hf-uc-v6-panel").forEach(e => e.remove());

        // Lv表記を実際の超越Lvへ同期（パネル外のみ）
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

        // 直下に1つだけ配置（万一複数あれば余分なものを消す）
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

  window.hfInfUpgradeLv = hfInfUpgradeLv;
  window.hfInfUpgradeDupe = hfInfUpgradeDupe;
  window.hfMasterUpgradeLv = (id) => hfInfUpgradeLv(id, 1);
  window.hfMasterUpgradeDupe = hfInfUpgradeDupe;

  function boot() {
    if (!document._hf009Obs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_isPatching) return;
        if (_obsTimer) clearTimeout(_obsTimer);
        _obsTimer = setTimeout(patchInfiniteCharCards, 60);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
      document._hf009Obs = obs;
    }
    patchInfiniteCharCards();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 260));
  else setTimeout(boot, 260);
})();

// ---------------------------------------------------------
// [FIX #011] ランキング・掲示板・お知らせの更新通知（赤いちょぼ）システム
// ---------------------------------------------------------
(function fix011_UpdateRedDotBadges() {
  const LS_RANK_SIG   = "mf_dot_seen_rank_sig_v1";
  const LS_BOARD_TS   = "mf_dot_seen_board_ts_v1";
  const LS_NOTICE_ID  = "mf_dot_seen_notice_id_v1";
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";

  let unreadState = { ranking: false, board: false, notice: false };
  let latestRemote = { rankSig: "", boardTs: 0, boardBy: "", noticeId: "" };
  let lastPingSentAt = 0;

  // 赤いちょぼ用のCSSを1回だけ注入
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
    if (clean.startsWith("https://") && (clean.includes("firebasedatabase.app") || clean.includes("firebaseio.com"))) {
      return clean;
    }
    return "";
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

  // 指定した要素へ赤いちょぼを付け外しする
  function setRedDot(el, show, key) {
    if (!el) return;
    const dotClass = `hf-red-dot-${key}`;
    const existing = el.querySelector(`:scope > .${dotClass}`);
    if (!show) {
      if (existing) existing.remove();
      return;
    }
    ensureDotStyle();
    const pos = window.getComputedStyle(el).position;
    if (pos === "static") el.style.position = "relative";
    if (!existing) {
      const dot = document.createElement("span");
      dot.className = `hf-red-dot ${dotClass}`;
      el.appendChild(dot);
    }
  }

  // 画面上の対象ボタンを探して赤いちょぼを反映
  function applyAllRedDots() {
    const allButtons = Array.from(document.querySelectorAll("button"));

    // 1. ランキング用：極限作戦ボタン ＆ 極限作戦内のランキングボタン
    allButtons.forEach(btn => {
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      const isEndgameBtn = /switchView\(\s*['"]endgame['"]\s*\)/.test(oc) || (txt.includes("極限作戦") && !btn.closest("#view-endgame"));
      const isRankBtn = /openOnlineRankingModal/.test(oc) || !!btn.closest("#btn-endgame-online-ranking");
      if (isEndgameBtn || isRankBtn) {
        setRedDot(btn, unreadState.ranking, "ranking");
      }
    });

    // 2. 掲示板用：トップバーの 💬 ボタン ＆ 掲示板遷移ボタン
    allButtons.forEach(btn => {
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      const isBoardBtn =
        /switchView\(\s*['"]board['"]\s*\)/.test(oc) ||
        (txt === "💬" && btn.getBoundingClientRect().top < 120);
      if (isBoardBtn) {
        setRedDot(btn, unreadState.board, "board");
      }
    });

    // 3. お知らせ用：トップバーの 📢 ボタン
    allButtons.forEach(btn => {
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      const isNoticeBtn =
        /openNotice|showNotice|renderNotice/i.test(oc) ||
        ((txt === "📢" || txt === "📣") && btn.getBoundingClientRect().top < 120);
      if (isNoticeBtn) {
        setRedDot(btn, unreadState.notice, "notice");
      }
    });
  }

  // お知らせの新着チェック（notices.js の最新IDと既読IDを比較）
  function checkNoticeUpdates() {
    let list = null;
    try {
      if (typeof ADMIN_NOTICES !== "undefined" && Array.isArray(ADMIN_NOTICES)) list = ADMIN_NOTICES;
      else if (Array.isArray(window.ADMIN_NOTICES)) list = window.ADMIN_NOTICES;
    } catch (_) {}
    if (!list || list.length === 0) return;

    const latestId = String(list[0]?.id || list[0]?.title || "");
    if (!latestId) return;
    latestRemote.noticeId = latestId;

    const seenId = localStorage.getItem(LS_NOTICE_ID) || "";
    unreadState.notice = seenId !== latestId;
    applyAllRedDots();
  }

  // ランキング＆掲示板の新着をFirebaseから軽量チェック
  async function checkOnlineUpdates() {
    checkNoticeUpdates();
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl) return;
    const myUid = getMyUid();

    // 1. ランキング更新チェック（自分以外の誰かが新規登録／記録更新したか）
    try {
      const res = await fetch(`${baseUrl}/ranking.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const rows = (data && typeof data === "object") ? Object.values(data).filter(r => r && r.uid) : [];
        const others = rows
          .filter(r => String(r.uid) !== myUid)
          .map(r => `${r.uid}:${r.towerFloor || 0}:${r.raidDamage || 0}:${r.abyssWave || 0}:${r.partyPower || 0}:${r.updatedAt || ""}`)
          .sort();
        const sig = others.join("|");
        latestRemote.rankSig = sig;

        const seenSig = localStorage.getItem(LS_RANK_SIG);
        if (seenSig === null) {
          // 初回は現在の状態を基準として保存（他の人の記録が増えていれば次回から確実に通知）
          localStorage.setItem(LS_RANK_SIG, sig);
          unreadState.ranking = false;
        } else if (sig && sig !== seenSig) {
          unreadState.ranking = true;
        }
      }
    } catch (_) {}

    // 2. 掲示板の新着通知チェック（/boardPing.json）
    try {
      const res = await fetch(`${baseUrl}/boardPing.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object" && Number(data.ts || 0) > 0) {
          latestRemote.boardTs = Number(data.ts);
          latestRemote.boardBy = String(data.by || "");
          const seenTs = Number(localStorage.getItem(LS_BOARD_TS) || 0);
          if (latestRemote.boardTs > seenTs && String(data.uid || "") !== myUid) {
            unreadState.board = true;
          }
        }
      }
    } catch (_) {}

    applyAllRedDots();
    renderBoardNotifyBar();
  }

  function markRankingSeen() {
    unreadState.ranking = false;
    if (latestRemote.rankSig !== "") {
      localStorage.setItem(LS_RANK_SIG, latestRemote.rankSig);
    }
    applyAllRedDots();
  }

  function markBoardSeen() {
    unreadState.board = false;
    const ts = Math.max(Date.now(), Number(latestRemote.boardTs || 0));
    localStorage.setItem(LS_BOARD_TS, String(ts));
    applyAllRedDots();
  }

  function markNoticeSeen() {
    unreadState.notice = false;
    if (latestRemote.noticeId) {
      localStorage.setItem(LS_NOTICE_ID, latestRemote.noticeId);
    }
    applyAllRedDots();
  }

  // 掲示板画面に「🔔 書き込みをみんなに知らせる」バーを配置
  function renderBoardNotifyBar() {
    const boardView = document.getElementById("view-board");
    if (!boardView) return;

    let bar = document.getElementById("hf-board-notify-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "hf-board-notify-bar";
      bar.className = "card";
      bar.style.cssText = "padding:8px 10px; margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; gap:8px; background:linear-gradient(135deg, rgba(255,46,76,0.10), rgba(56,163,255,0.10)); border:1.5px solid #ff5c77;";
      // ヘッダー行の直下（なければ先頭）に挿入
      const firstChild = boardView.firstElementChild;
      if (firstChild && firstChild.nextSibling) {
        boardView.insertBefore(bar, firstChild.nextSibling);
      } else {
        boardView.prepend(bar);
      }
    }

    const lastStr = latestRemote.boardTs > 0
      ? (() => {
          const d = new Date(latestRemote.boardTs);
          return `最終通知：${latestRemote.boardBy || "誰か"} (${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")})`;
        })()
      : "書き込んだ後に押すと全員の💬に🔴通知が届きます";

    bar.innerHTML = `
      <div style="font-size:10px; color:var(--muted); text-align:left; line-height:1.35;">
        <strong style="color:var(--ink); font-size:11px;">🔴 掲示板の新着お知らせ</strong><br>
        ${lastStr}
      </div>
      <button class="btn-xs btn-accent2" style="flex-shrink:0; padding:6px 9px; font-size:10.5px;" onclick="hfNotifyBoardUpdate()">
        🔔 新着を通知
      </button>
    `;
  }

  async function hfNotifyBoardUpdate() {
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl) {
      showToast?.("⚙️ 先にランキングを1回開くか ranking.js の設定を確認してください");
      return;
    }
    if (Date.now() - lastPingSentAt < 30000) {
      showToast?.("⏳ 連打防止のため、30秒後にまた通知できます");
      return;
    }
    lastPingSentAt = Date.now();
    const payload = {
      ts: Date.now(),
      by: getMyName(),
      uid: getMyUid() || "anon"
    };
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

  function installFix011Hooks() {
    // 1. fetch を軽く監視して Firebase URL を自動記憶（1行追加を忘れても動作する保険）
    if (typeof window.fetch === "function" && !window.fetch._hf011Hooked) {
      const origFetch = window.fetch;
      const wrappedFetch = function(input) {
        try {
          const urlStr = typeof input === "string" ? input : (input?.url || "");
          const m = urlStr.match(/^(https:\/\/[^/]+(?:firebasedatabase\.app|firebaseio\.com))/i);
          if (m && m[1]) localStorage.setItem(LS_CACHED_URL, m[1]);
        } catch (_) {}
        return origFetch.apply(this, arguments);
      };
      wrappedFetch._hf011Hooked = true;
      window.fetch = wrappedFetch;
    }

    // 2. ランキングを開いたら既読にする
    if (typeof window.openOnlineRankingModal === "function" && !window.openOnlineRankingModal._hf011Hooked) {
      const origOpen = window.openOnlineRankingModal;
      window.openOnlineRankingModal = function() {
        markRankingSeen();
        return origOpen.apply(this, arguments);
      };
      window.openOnlineRankingModal._hf011Hooked = true;
    }

    // 3. 画面切替時：掲示板を開いたら既読＆通知バー表示、他画面ではドット再描画
    if (typeof window.switchView === "function" && !window.switchView._hf011Hooked) {
      const origSw = window.switchView;
      window.switchView = function(viewName) {
        const r = origSw.apply(this, arguments);
        if (viewName === "board") {
          markBoardSeen();
          setTimeout(renderBoardNotifyBar, 40);
        }
        setTimeout(applyAllRedDots, 40);
        return r;
      };
      window.switchView._hf011Hooked = true;
    }

    // 4. お知らせを開いたら既読にする
    ["openNoticeModal", "openNoticesModal", "showNotices", "renderNotices"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._hf011Hooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          markNoticeSeen();
          return orig.apply(this, arguments);
        };
        window[fnName]._hf011Hooked = true;
      }
    });

    if (!document._hf011NoticeClickBound) {
      document._hf011NoticeClickBound = true;
      document.addEventListener("click", (e) => {
        const btn = e.target?.closest?.("button");
        if (!btn) return;
        const oc = btn.getAttribute("onclick") || "";
        const txt = (btn.textContent || "").trim();
        if (/notice/i.test(oc) || txt === "📢" || txt === "📣") markNoticeSeen();
        if (/switchView\(\s*['"]board['"]\s*\)/.test(oc) || txt === "💬") {
          markBoardSeen();
          setTimeout(renderBoardNotifyBar, 50);
        }
      }, true);
    }

    if (typeof window.renderTopBar === "function" && !window.renderTopBar._hf011Hooked) {
      const origTop = window.renderTopBar;
      window.renderTopBar = function() {
        const r = origTop.apply(this, arguments);
        setTimeout(applyAllRedDots, 30);
        return r;
      };
      window.renderTopBar._hf011Hooked = true;
    }

    // 起動直後＋90秒ごと＋タブ復帰時に自動チェック
    if (!window._hf011PollingStarted) {
      window._hf011PollingStarted = true;
      setTimeout(checkOnlineUpdates, 1800);
      setInterval(() => {
        if (!document.hidden) checkOnlineUpdates();
      }, 90000);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) checkOnlineUpdates();
      });
    }

    applyAllRedDots();
  }

  window.hfNotifyBoardUpdate = hfNotifyBoardUpdate;
  window.hfCheckOnlineUpdatesNow = checkOnlineUpdates;

  const boot = () => {
    installFix011Hooks();
    setTimeout(installFix011Hooks, 400);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
