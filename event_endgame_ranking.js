// =========================================================
// 🏆 イベント限定エンドコンテンツ『極限特別作戦』＆ イベントランキング（EXタブ限定）
// =========================================================
(function installEventEndgameAndRanking() {
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const LS_EV_RANK_SIG_PREFIX = "mf_dot_seen_evrank_";

  let activeEventRun = null;
  let evRankTab = "points";
  let evRankCache = [];
  let evRankUnread = false;
  let evRankLatestSig = "";
  let evRankLoading = false;
  let _evObsTimer = null;

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function formatBig(n) {
    const v = Math.floor(Number(n || 0));
    if (v >= 1e12) return `${(v / 1e12).toFixed(2)}兆`;
    if (v >= 1e8)  return `${(v / 1e8).toFixed(2)}億`;
    if (v >= 1e4)  return `${(v / 1e4).toFixed(1)}万`;
    return v.toLocaleString();
  }

  function getFirebaseBaseUrl() {
    const raw = window.MF_FIREBASE_DB_URL || localStorage.getItem(LS_CACHED_URL) || "";
    const clean = String(raw).trim().replace(/\/+$/, "");
    if (clean.startsWith("https://") && (clean.includes("firebasedatabase.app") || clean.includes("firebaseio.com"))) {
      return clean;
    }
    return "";
  }

  function getOrCreateUid() {
    if (typeof state === "undefined" || !state) return "";
    if (!state.onlineRankingUid) {
      state.onlineRankingUid = "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    }
    return String(state.onlineRankingUid);
  }

  function getPlayerName() {
    if (typeof state !== "undefined" && state) {
      const n = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (n && String(n).trim()) return String(n).trim().slice(0, 16);
    }
    return "第7小隊隊長";
  }

  function getPlayerTitle() {
    if (typeof state !== "undefined" && state) {
      return String(state.equippedTitle || state.activeTitle || state.title || "第7小隊・新任隊長").slice(0, 24);
    }
    return "第7小隊・新任隊長";
  }

  function getPlayerLevel() {
    if (typeof state !== "undefined" && state) {
      return Math.max(1, Number(state.pioneerLevel || state.level || state.rank || 1));
    }
    return 1;
  }

  function getPartyPowerSafe() {
    if (typeof state === "undefined" || !state) return 0;
    const party = Array.isArray(state.party) ? state.party.filter(Boolean) : [];
    if (typeof window.calcCharPower === "function") {
      return Math.round(party.reduce((sum, id) => sum + Number(window.calcCharPower(id) || 0), 0));
    }
    return 0;
  }

  function getActiveEventSafe() {
    try {
      if (typeof window.getCurrentActiveEvent === "function") {
        const ev = window.getCurrentActiveEvent();
        if (ev && ev.id) return ev;
      }
      if (typeof getCurrentActiveEvent === "function") {
        const ev = getCurrentActiveEvent();
        if (ev && ev.id) return ev;
      }
    } catch (_) {}

    const now = new Date();
    const ym = `${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, "0")}`;
    return {
      id: `ev_${ym}`,
      title: `${now.getMonth() + 1}月 特別作戦イベント`,
      enemyId: "radiant_mammoth"
    };
  }

  function getEventProgObj(evId) {
    if (typeof state === "undefined" || !state) return null;
    if (!state.eventProgress || typeof state.eventProgress !== "object") {
      state.eventProgress = {};
    }
    const ep = state.eventProgress;
    if (ep[evId] && typeof ep[evId] === "object") return ep[evId];
    if (Object.prototype.hasOwnProperty.call(ep, "points") || Object.prototype.hasOwnProperty.call(ep, "medals")) {
      if (!ep.eventId || ep.eventId === evId) return ep;
    }
    ep[evId] = { points: 0, medals: 0, clearedStories: [], clearedEx: [], boughtCounts: {} };
    return ep[evId];
  }

  function getCurrentEventPoints(evId) {
    const prog = getEventProgObj(evId);
    if (!prog) return 0;
    return Math.max(0, Math.floor(Number(prog.points || prog.eventPoints || prog.score || 0)));
  }

  function addEventPointsAndMedals(evId, addPts, addMedals) {
    const prog = getEventProgObj(evId);
    if (!prog) return;
    prog.points = Math.max(0, Math.floor(Number(prog.points || 0)) + Math.floor(addPts));
    prog.medals = Math.max(0, Math.floor(Number(prog.medals || 0)) + Math.floor(addMedals));
  }

  function ensureEventEndgameSave(evId) {
    if (typeof state === "undefined" || !state) return null;
    state.eventEndgame = state.eventEndgame || {};
    if (!state.eventEndgame[evId]) {
      state.eventEndgame[evId] = { bestDepth: 0, bestTurns: 0, totalClears: 0, claimedDepth: 0 };
    }
    return state.eventEndgame[evId];
  }

  function getAllEnemiesSafe() {
    const raw = window.MF_DATA?.ENEMIES;
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (raw && typeof raw === "object") {
      return Object.entries(raw).map(([id, e]) => (e && typeof e === "object" ? { id, ...e } : null)).filter(Boolean);
    }
    return [];
  }

  function resolveEventEndgameBoss(ev) {
    const enemies = getAllEnemiesSafe();
    const byId = id => enemies.find(e => e && e.id === id) || null;

    const candidates = [];
    if (ev?.exBoss?.enemyId) candidates.push({ id: ev.exBoss.enemyId, name: ev.exBoss.name });
    if (ev?.bossEnemyId) candidates.push({ id: ev.bossEnemyId, name: ev.bossName });
    if (ev?.enemyId) candidates.push({ id: ev.enemyId, name: ev.bossName });

    [ev?.exQuests, ev?.ex, ev?.quests, ev?.stages].forEach(list => {
      if (!Array.isArray(list)) return;
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i];
        if (q && (q.enemyId || q.bossId)) {
          candidates.push({ id: q.enemyId || q.bossId, name: q.bossName || q.enemyName || q.title || "" });
        }
      }
    });

    for (const c of candidates) {
      const found = byId(c.id);
      if (found) return { id: found.id, name: c.name || found.name, emoji: found.emoji || "👑" };
    }

    const month = new Date().getMonth() + 1;
    const monthFallback = {
      12: { id: "radiant_mammoth", fallbackId: "glacial_mammoth", name: "極限・聖夜の蒼氷マンモス", emoji: "🦣" },
      1:  { id: "radiant_zero",    fallbackId: "spire_seraph",    name: "極限・年明けの星穹セラフ", emoji: "🪽" }
    }[month];
    if (monthFallback) {
      const hit = byId(monthFallback.id) || byId(monthFallback.fallbackId);
      if (hit) return { id: hit.id, name: monthFallback.name, emoji: monthFallback.emoji };
    }

    const anyBoss = enemies.find(e => e.isRadiant || e.isBoss) || enemies[0];
    return anyBoss
      ? { id: anyBoss.id, name: anyBoss.name, emoji: anyBoss.emoji || "👑" }
      : { id: "glacial_mammoth", name: "極限・蒼氷マンモス", emoji: "🦣" };
  }

  function countEventBonusCharsInParty(ev) {
    const party = Array.isArray(state?.party) ? state.party.filter(Boolean) : [];
    const bonusSet = new Set();
    [ev?.bonusChars, ev?.bonusCharIds, ev?.pickupChars, ev?.featuredChars].forEach(arr => {
      if (Array.isArray(arr)) {
        arr.forEach(item => {
          if (typeof item === "string") bonusSet.add(item);
          else if (item && item.id) bonusSet.add(item.id);
        });
      }
    });
    if (ev?.pickupCharId) bonusSet.add(ev.pickupCharId);
    if (bonusSet.size === 0 && new Date().getMonth() + 1 === 12) bonusSet.add("mikoto");
    return party.filter(id => bonusSet.has(id)).length;
  }

  function calcDepthSpec(depth) {
    const d = Math.max(1, Number(depth || 1));
    const isMilestone = d % 5 === 0;
    const baseHp = 2.0 * Math.pow(1.22, d - 1);
    const baseAtk = 1.35 * Math.pow(1.11, d - 1);
    return {
      depth: d,
      isMilestone,
      hpMult: Number((isMilestone ? baseHp * 1.25 : baseHp).toFixed(2)),
      atkMult: Number((isMilestone ? baseAtk * 1.12 : baseAtk).toFixed(2)),
      rewardPoints: Math.round((350 + d * 120 + (isMilestone ? 500 : 0)) * 0.28),
      rewardMedals: Math.round(80 + d * 25 + (isMilestone ? 120 : 0)),
      firstGems: Math.min(250, 50 + d * 12),
      firstCrests: 15 + d * 5,
      firstRainbow: isMilestone ? 1 : 0
    };
  }


  // イベント画面で「EX」タブが開かれているか厳密判定
  function isEventExTabActive() {
    try {
      if (typeof currentEventSubTab !== "undefined") {
        return String(currentEventSubTab) === "ex";
      }
      if (typeof window.currentEventSubTab !== "undefined") {
        return String(window.currentEventSubTab) === "ex";
      }
    } catch (_) {}

    const tabsWrap = document.getElementById("ev-tabs-wrap") || document.getElementById("view-event");
    if (!tabsWrap) return false;
    const btns = Array.from(tabsWrap.querySelectorAll("button"));
    const exBtn = btns.find(b => {
      const txt = (b.textContent || "").trim();
      const oc = b.getAttribute("onclick") || "";
      return /EX/i.test(txt) || /['"]ex['"]/.test(oc);
    });
    if (!exBtn) return false;
    return exBtn.classList.contains("btn-primary") || exBtn.classList.contains("active") || exBtn.classList.contains("btn-accent2");
  }

  // =========================================================
  // PART 1: 🔥 イベント限定・極限特別作戦（深度討伐）
  // =========================================================
  function startEventEndgameBattle(depthInput) {
    const ev = getActiveEventSafe();
    const save = ensureEventEndgameSave(ev.id);
    if (!save) return;
    if (typeof window.startBattle !== "function") {
      showToast?.("バトルシステムを読み込めませんでした");
      return;
    }

    const maxAllowed = save.bestDepth + 1;
    const depth = Math.max(1, Math.min(Number(depthInput || maxAllowed), maxAllowed));
    const boss = resolveEventEndgameBoss(ev);
    const spec = calcDepthSpec(depth);
    const bonusCount = countEventBonusCharsInParty(ev);
    const atkBonusMult = bonusCount > 0 ? Number((1 + Math.min(0.6, bonusCount * 0.2)).toFixed(2)) : 1.0;

    activeEventRun = {
      active: true,
      eventId: ev.id,
      eventTitle: ev.title || "特別作戦イベント",
      depth,
      bossName: boss.name,
      spec,
      bonusCount,
      atkBonusMult
    };

    const titleText = `🔥 極限特別作戦 DEPTH ${depth}${spec.isMilestone ? "【深層主】" : ""}`;
    document.querySelectorAll(".modal-overlay.active, .modal.active").forEach(m => m.classList.remove("active"));

    if (typeof window.switchView === "function") {
      try { window.switchView("battle"); } catch (_) {}
    } else {
      document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
      document.getElementById("view-battle")?.classList.add("active");
    }

    if (typeof playSfx === "function") playSfx("switch");

    try {
      window.startBattle(boss.id, {
        isEventEndgame: true,
        eventEndgameDepth: depth,
        returnView: "event",
        enCost: 0,
        noEnCost: true,
        freeEnergy: true,
        hpMult: spec.hpMult,
        atkMult: spec.atkMult,
        hpScale: spec.hpMult,
        atkScale: spec.atkMult,
        title: titleText,
        questTitle: titleText,
        battleTitle: titleText
      });

    } catch (_) {
      activeEventRun = null;
      showToast?.("出撃の初期化に失敗しました");
      if (typeof window.switchView === "function") window.switchView("event");
      return;
    }

    setTimeout(() => {
      const battleView = document.getElementById("view-battle");
      if (battleView && !battleView.classList.contains("active")) {
        document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
        battleView.classList.add("active");
      }
      if (typeof btl === "undefined" || !btl || btl.finished) return;

      btl.isEventEndgame = true;
      btl.eventEndgameDepth = depth;
      btl.eventEndgameId = ev.id;
    　btl.isEventEndgame = true;
      btl.eventEndgameDepth = depth;
      btl.eventEndgameId = ev.id;
      btl.ctx = { ...(btl.ctx || {}), returnView: "event" };


      const realMaxHp = Number(btl.maxHp || btl.enemy?.maxHp || 0);
      if (realMaxHp > 0) {
        btl.maxHp = realMaxHp;
        btl.hp = realMaxHp;
        if (btl.enemy) {
          btl.enemy.maxHp = realMaxHp;
          btl.enemy.hp = realMaxHp;
        }
      }
      const dispName = `[DEPTH ${depth}] ${boss.name}`;
      if (btl.enemy) btl.enemy.name = dispName;
      btl.enemyName = dispName;

      if (atkBonusMult > 1 && Array.isArray(btl.members)) {
        btl.members.forEach(m => {
          if (typeof m.atk === "number") m.atk = Math.round(m.atk * atkBonusMult);
        });
      }

      if (typeof pushBattleLog === "function") {
        try {
          pushBattleLog(`🔥 【極限特別作戦 DEPTH ${depth}】${boss.name} 出現！（HP ${formatBig(realMaxHp)}）`);
          if (bonusCount > 0) {
            pushBattleLog(`✨ イベント特効発動：小隊攻撃力 ×${atkBonusMult.toFixed(2)} ＆ 獲得功績Ptボーナス！`);
          }
        } catch (_) {}
      }

      ["renderBattleHUD", "renderBattleUI", "updateBattleUI", "renderBattleArena"].forEach(fn => {
        if (typeof window[fn] === "function") {
          try { window[fn](); } catch (_) {}
        }
      });
    }, 80);
  }

  function handleEventEndgameBattleEnd(isWin, turnsUsed) {
    if (!activeEventRun || !activeEventRun.active) return;
    const run = activeEventRun;
    activeEventRun = null;

    if (!isWin) return;

    const save = ensureEventEndgameSave(run.eventId);
    if (!save) return;

    const ptBonusMult = 1 + Math.min(0.6, run.bonusCount * 0.2);
    const gainPts = Math.round(run.spec.rewardPoints * ptBonusMult);
    const gainMedals = run.spec.rewardMedals;

    addEventPointsAndMedals(run.eventId, gainPts, gainMedals);
    save.totalClears += 1;

    let firstClearMsg = "";
    if (run.depth > save.bestDepth) {
      save.bestDepth = run.depth;
      save.bestTurns = Math.max(1, Number(turnsUsed || 1));
    } else if (run.depth === save.bestDepth && turnsUsed > 0) {
      if (!save.bestTurns || turnsUsed < save.bestTurns) save.bestTurns = turnsUsed;
    }

    if (run.depth > save.claimedDepth) {
      save.claimedDepth = run.depth;
      state.gems = Number(state.gems || 0) + run.spec.firstGems;
      state.arcCrests = Number(state.arcCrests || 0) + run.spec.firstCrests;
      if (run.spec.firstRainbow > 0) {
        state.rainbowCores = Number(state.rainbowCores || 0) + run.spec.firstRainbow;
        const titleStr = `🔥 極限特別作戦・DEPTH ${run.depth}制覇`;
        state.unlockedTitles = Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ["第7小隊・新任隊長"];
        if (!state.unlockedTitles.includes(titleStr)) state.unlockedTitles.push(titleStr);
        if (Array.isArray(state.titles) && !state.titles.includes(titleStr)) state.titles.push(titleStr);
      }
      firstClearMsg = ` ／ 初制覇ボーナス：💎+${run.spec.firstGems} / 💠クレスト+${run.spec.firstCrests}${run.spec.firstRainbow ? " / 🌈虹コア+1 / 限定称号" : ""}`;
    }

    if (typeof saveGame === "function") saveGame();
    if (typeof renderTopBar === "function") renderTopBar();

    if (typeof showToast === "function") {
      setTimeout(() => {
        showToast(`🔥 DEPTH ${run.depth} 撃破！ 功績Pt+${gainPts.toLocaleString()} / 通貨+${gainMedals.toLocaleString()}${firstClearMsg}`);
      }, 260);
    }

    submitEventRankingScore(true);
    setTimeout(injectEventEndgameUI, 150);
  }

  // =========================================================
  // PART 2: 🏆 イベントオンラインランキング通信
  // =========================================================
  function buildMyEventRankRecord(ev) {
    const targetEv = ev || getActiveEventSafe();
    const save = ensureEventEndgameSave(targetEv.id) || { bestDepth: 0, bestTurns: 0 };
    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      eventPoints: getCurrentEventPoints(targetEv.id),
      bestDepth: Number(save.bestDepth || 0),
      bestTurns: Number(save.bestTurns || 0),
      partyPower: getPartyPowerSafe(),
      updatedAt: Date.now()
    };
  }

  async function fetchEventRankingList(evId, silent = false) {
    const targetId = evId || getActiveEventSafe().id;
    const baseUrl = getFirebaseBaseUrl();
    const myRec = buildMyEventRankRecord(getActiveEventSafe());
    if (!baseUrl) {
      evRankCache = [myRec];
      return evRankCache;
    }

    if (!silent) evRankLoading = true;
    try {
      const res = await fetch(`${baseUrl}/eventRanking/${encodeURIComponent(targetId)}.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = (data && typeof data === "object")
        ? Object.values(data).filter(r => r && r.uid)
        : [];
      evRankCache = rows;

      const myUid = String(myRec.uid);
      const sig = rows
        .filter(r => String(r.uid) !== myUid)
        .map(r => `${r.uid}:${r.eventPoints || 0}:${r.bestDepth || 0}:${r.updatedAt || 0}`)
        .sort()
        .join("|");
      evRankLatestSig = sig;

      const lsKey = LS_EV_RANK_SIG_PREFIX + targetId;
      const seenSig = localStorage.getItem(lsKey);
      if (seenSig === null) {
        localStorage.setItem(lsKey, sig);
        evRankUnread = false;
      } else if (sig && sig !== seenSig) {
        evRankUnread = true;
      }
      applyEventRankingRedDot();
      window.MF_RANKING_HUB?.refreshDots?.();
      return evRankCache;
    } catch (_) {
      return evRankCache;
    } finally {
      evRankLoading = false;
    }
  }

  async function submitEventRankingScore(silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const ev = getActiveEventSafe();
    const rec = buildMyEventRankRecord(ev);
    if (!baseUrl || !rec.uid) {
      if (!silent) showToast?.("オンライン接続設定を確認してください");
      return false;
    }

    try {
      const res = await fetch(`${baseUrl}/eventRanking/${encodeURIComponent(ev.id)}/${encodeURIComponent(rec.uid)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rec)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!silent) {
        if (typeof playSfx === "function") playSfx("gift");
        showToast?.("🏆 イベントランキングへ記録を登録・更新しました！");
      }
      await fetchEventRankingList(ev.id, true);
      window.MF_RANKING_HUB?.renderIfVisible?.();
      return true;
    } catch (_) {
      if (!silent) {
        showToast?.("⚠️ 登録に失敗しました（Firebaseのルールに eventRanking が追加されているか確認してください）");
      }
      return false;
    }
  }

  function markEventRankingSeen() {
    const ev = getActiveEventSafe();
    evRankUnread = false;
    if (evRankLatestSig !== "") {
      localStorage.setItem(LS_EV_RANK_SIG_PREFIX + ev.id, evRankLatestSig);
    }
    applyEventRankingRedDot();
    window.MF_RANKING_HUB?.refreshDots?.();
  }

  function openEventRankingModal(defaultTab) {
    if (defaultTab === "points" || defaultTab === "depth") evRankTab = defaultTab;
    markEventRankingSeen();
    // 統合ランキングページが利用可能ならそのままイベント部門を開く
    if (typeof window.openRankingHubPage === "function") {
      window.openRankingHubPage("event", evRankTab);
      return;
    }
    showToast?.("ランキングページを読み込み中です");
  }

  function applyEventRankingRedDot() {
    const btn = document.getElementById("btn-event-online-ranking");
    if (!btn) return;
    const old = btn.querySelector(":scope > .ev-rank-red-dot");
    if (!evRankUnread) {
      if (old) old.remove();
      return;
    }
    if (window.getComputedStyle(btn).position === "static") btn.style.position = "relative";
    if (!old) {
      const dot = document.createElement("span");
      dot.className = "ev-rank-red-dot";
      dot.style.cssText = "position:absolute; top:3px; right:4px; width:9px; height:9px; border-radius:50%; background:#ff2e4c; border:1.5px solid #fff; box-shadow:0 0 6px rgba(255,46,76,0.85); pointer-events:none; z-index:20;";
      btn.appendChild(dot);
    }
  }

  // =========================================================
  // PART 3: 🖥️ EXタブを開いている時だけイベントランキング＆極限特別作戦を表示
  // =========================================================
  function injectEventEndgameUI() {
    const view = document.getElementById("view-event");
   if (!view || typeof state === "undefined" || !state) return;

    // EXタブ以外では一切表示しない
    if (!isEventExTabActive()) {
      document.getElementById("ev-online-ranking-wrap")?.remove();
      document.getElementById("ev-endgame-challenge-card")?.remove();
      return;
    }

    const evBody = document.getElementById("ev-body") || view;
    const ev = getActiveEventSafe();
    const save = ensureEventEndgameSave(ev.id);
    const pts = getCurrentEventPoints(ev.id);
    const boss = resolveEventEndgameBoss(ev);
    const nextDepth = save.bestDepth + 1;
    const nextSpec = calcDepthSpec(nextDepth);
    const bonusCount = countEventBonusCharsInParty(ev);

    // 1. イベントランキングボタン（EXタブの先頭に配置）
    let rankWrap = document.getElementById("ev-online-ranking-wrap");
    if (rankWrap && rankWrap.parentElement !== evBody) {
      rankWrap.remove();
      rankWrap = null;
    }
    if (!rankWrap) {
      rankWrap = document.createElement("div");
      rankWrap.id = "ev-online-ranking-wrap";
      rankWrap.style.cssText = "margin-bottom:8px;";
      evBody.prepend(rankWrap);
    }

    const rankSig = `${ev.id}:${pts}:${save.bestDepth}`;
    if (rankWrap.dataset.sig !== rankSig) {
      rankWrap.dataset.sig = rankSig;
      rankWrap.innerHTML = `
        <button id="btn-event-online-ranking" class="btn-accent2" style="width:100%; padding:10px 12px; font-size:12.5px; font-weight:900; border:2px solid #ffd13b; box-shadow:0 3px 10px rgba(255,209,59,0.25);" onclick="openEventRankingModal('points')">
          🏆 イベントランキング（累計Pt：${pts.toLocaleString()} ／ 最高DEPTH ${save.bestDepth}）
        </button>
      `;
    }
    applyEventRankingRedDot();

    // 2. イベント限定エンドコンテンツカード（EXタブの末尾に配置）
    let egCard = document.getElementById("ev-endgame-challenge-card");
    if (egCard && egCard.parentElement !== evBody) {
      egCard.remove();
      egCard = null;
    }
    if (!egCard) {
      egCard = document.createElement("div");
      egCard.id = "ev-endgame-challenge-card";
      egCard.className = "card";
      egCard.style.cssText = "margin-top:10px; padding:11px; border:2px solid #f43f5e; background:linear-gradient(135deg, rgba(244,63,94,0.14), rgba(14,165,233,0.14)); text-align:left;";
      evBody.appendChild(egCard);
    }

    const egSig = `${ev.id}:${save.bestDepth}:${save.bestTurns}:${bonusCount}:${boss.id}`;
    if (egCard.dataset.sig !== egSig) {
      egCard.dataset.sig = egSig;
      const nextMilestone = Math.floor(save.bestDepth / 5) * 5 + 5;
      egCard.innerHTML = `
        <div class="top-row" style="margin-bottom:5px; gap:6px;">
          <strong style="font-size:13.5px;">🔥 イベント限定・極限特別作戦</strong>
          <span class="tag" style="background:#f43f5e; color:#fff; font-weight:900;">EN消費0・深度∞</span>
        </div>
        <div style="font-size:11px; color:var(--muted); margin-bottom:7px; line-height:1.5;">
          強敵 <strong>${boss.emoji} ${esc(boss.name)}</strong> の極限個体へ挑むイベント専用エンドコンテンツ。<br>
          撃破するごとに深度が解放され、大量のイベント功績Ptと初回制覇報酬を獲得できます。
        </div>

        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:5px; margin-bottom:8px; text-align:center; font-size:10px;">
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 3px;">
            <div style="color:var(--muted);">最高制覇</div>
            <strong style="font-size:12px; color:#f43f5e;">DEPTH ${save.bestDepth}</strong>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 3px;">
            <div style="color:var(--muted);">次の虹コア節目</div>
            <strong style="font-size:11.5px;">DEPTH ${nextMilestone} 🌈</strong>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:5px 3px;">
            <div style="color:var(--muted);">特効ボーナス</div>
            <strong style="font-size:11.5px; color:${bonusCount > 0 ? "#10b981" : "var(--muted)"};">${bonusCount > 0 ? `ATK+${Math.min(60, bonusCount * 20)}%` : "編成で発動"}</strong>
          </div>
        </div>

        <div style="font-size:10.5px; background:var(--surface-sub); border:1px solid var(--border); border-radius:8px; padding:6px 8px; margin-bottom:8px; line-height:1.45;">
          <strong>挑戦対象：DEPTH ${nextDepth}${nextSpec.isMilestone ? "【深層主】" : ""}</strong><br>
          撃破報酬：功績Pt +${nextSpec.rewardPoints.toLocaleString()} ／ イベント通貨 +${nextSpec.rewardMedals.toLocaleString()}<br>
          初制覇：💎+${nextSpec.firstGems} ／ 💠クレスト+${nextSpec.firstCrests}${nextSpec.firstRainbow ? " ／ 🌈虹コア+1 ／ 限定称号" : ""}
        </div>

        <div style="display:grid; grid-template-columns:${save.bestDepth >= 1 ? "1.35fr 1fr" : "1fr"}; gap:6px;">
          <button class="btn-xs btn-accent2" style="padding:9px 6px; font-size:12px;" onclick="evStartEndgameDepth(${nextDepth})">
            🔥 DEPTH ${nextDepth} へ出撃！
          </button>
          ${save.bestDepth >= 1 ? `
            <button class="btn-xs btn-primary" style="padding:9px 6px; font-size:11.5px;" onclick="openEventRankingModal('depth')">
              🏆 深度ランキング
            </button>
          ` : ""}
        </div>
      `;
    }
  }

  // =========================================================
  // PART 4: フック登録＆統合ランキングページ向けAPI公開
  // =========================================================
  function installHooks() {
    if (typeof window.finishBattle === "function" && !window.finishBattle._evEgHooked) {
      const origFin = window.finishBattle;
      window.finishBattle = function(isWin) {
        const isEvEg = !!(activeEventRun && activeEventRun.active && typeof btl !== "undefined" && btl && btl.isEventEndgame);
        const turns = isEvEg ? Number(btl.turn || btl.turns || 1) : 0;
        const r = origFin.apply(this, arguments);
        if (isEvEg) handleEventEndgameBattleEnd(!!isWin, turns);
        return r;
      };
      window.finishBattle._evEgHooked = true;
    }

    ["exitBattleArena", "hfGoHomeSafely"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._evEgCleanup) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          if (activeEventRun && (typeof btl === "undefined" || !btl || btl.finished)) activeEventRun = null;
          return r;
        };
        window[fnName]._evEgCleanup = true;
      }
    });

    ["renderEventView", "renderEventExList", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._evEgHooked) {
        const orig = window[fnName];
        window[fnName] = function(arg) {
          const r = orig.apply(this, arguments);
          if (fnName !== "switchView" || arg === "event") {
            setTimeout(injectEventEndgameUI, 35);
          }
          return r;
        };
        window[fnName]._evEgHooked = true;
      }
    });

    // イベント内のタブ切替（#ev-body / #ev-tabs-wrap の変化）を即座に検知
    if (!document._evExTabObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        const evView = document.getElementById("view-event");
        if (!evView || evView.offsetParent === null) return;
        if (_evObsTimer) clearTimeout(_evObsTimer);
        _evObsTimer = setTimeout(injectEventEndgameUI, 40);
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      document._evExTabObs = obs;
    }

    if (!window._evRankPollingStarted) {
      window._evRankPollingStarted = true;
      setTimeout(() => fetchEventRankingList(getActiveEventSafe().id, true), 2200);
      setInterval(() => {
        if (!document.hidden) fetchEventRankingList(getActiveEventSafe().id, true);
      }, 120000);
    }

    injectEventEndgameUI();
  }

  window.evStartEndgameDepth = startEventEndgameBattle;
  window.openEventRankingModal = openEventRankingModal;
  window.evSubmitEventRanking = () => submitEventRankingScore(false);
  window.MF_EVENT_RANKING = {
    getActiveEventSafe,
    buildMyEventRankRecord,
    fetchEventRankingList,
    submitEventRankingScore,
    markEventRankingSeen,
    getCache: () => evRankCache,
    isLoading: () => evRankLoading,
    isUnread: () => evRankUnread
  };

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 380);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
