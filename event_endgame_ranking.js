// =========================================================
// 🏆 イベント限定エンドコンテンツ『極限特別作戦』＆ イベントオンラインランキング
//   ・累計イベントPtランキング / 極限深度ランキング（イベントごとに自動切替）
//   ・イベント主ボスの無限深度チャレンジ（DEPTH 1〜∞）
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

  // =========================================================
  // 現在開催中イベントの安全な取得・進捗読み書き
  // =========================================================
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

  // state.eventProgress が「イベントIDごとのマップ」でも「単一オブジェクト」でも安全に取得
  function getEventProgObj(evId) {
    if (typeof state === "undefined" || !state) return null;
    if (!state.eventProgress || typeof state.eventProgress !== "object") {
      state.eventProgress = {};
    }
    const ep = state.eventProgress;
    if (ep[evId] && typeof ep[evId] === "object") {
      return ep[evId];
    }
    if (
      Object.prototype.hasOwnProperty.call(ep, "points") ||
      Object.prototype.hasOwnProperty.call(ep, "medals")
    ) {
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
      state.eventEndgame[evId] = {
        bestDepth: 0,
        bestTurns: 0,
        totalClears: 0,
        claimedDepth: 0
      };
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

  // 開催中イベントの主ボスID・表示名を自動特定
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
      if (found) {
        return {
          id: found.id,
          name: c.name || found.name,
          emoji: found.emoji || "👑"
        };
      }
    }

    // 12月イベント等のフォールバック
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

  // イベント適性隊員（ボーナス対象）の編成人数を判定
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
    if (bonusSet.size === 0 && new Date().getMonth() + 1 === 12) {
      bonusSet.add("mikoto");
    }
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
      rewardPoints: Math.round(350 + d * 120 + (isMilestone ? 500 : 0)),
      rewardMedals: Math.round(80 + d * 25 + (isMilestone ? 120 : 0)),
      firstGems: Math.min(250, 50 + d * 12),
      firstCrests: 15 + d * 5,
      firstRainbow: isMilestone ? 1 : 0
    };
  }

  // =========================================================
  // PART 1: 🔥 イベント限定エンドコンテンツ『極限特別作戦・深度討伐』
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

      // 敵HPは満タン保証、名前へ深度を反映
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

      // イベント適性隊員の攻撃力ボーナスを適用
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

    // オンライン接続済みならイベントランキングへ自動送信
    submitEventRankingScore(true);
    setTimeout(injectEventEndgameUI, 150);
  }

  // =========================================================
  // PART 2: 🏆 イベントオンラインランキング（Firebase 連動）
  // =========================================================
  function buildMyEventRankRecord(ev) {
    const save = ensureEventEndgameSave(ev.id) || { bestDepth: 0, bestTurns: 0 };
    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      eventPoints: getCurrentEventPoints(ev.id),
      bestDepth: Number(save.bestDepth || 0),
      bestTurns: Number(save.bestTurns || 0),
      partyPower: getPartyPowerSafe(),
      updatedAt: Date.now()
    };
  }

  async function fetchEventRankingList(evId, silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const myRec = buildMyEventRankRecord(getActiveEventSafe());
    if (!baseUrl) {
      evRankCache = [myRec];
      return evRankCache;
    }

    if (!silent) evRankLoading = true;
    try {
      const res = await fetch(`${baseUrl}/eventRanking/${encodeURIComponent(evId)}.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = (data && typeof data === "object")
        ? Object.values(data).filter(r => r && r.uid)
        : [];

      // 自分がまだ未登録ならローカル表示用に仮追加
      if (!rows.some(r => String(r.uid) === String(myRec.uid))) {
        rows.push(myRec);
      }
      evRankCache = rows;

      // 新着通知判定
      const myUid = String(myRec.uid);
      const sig = rows
        .filter(r => String(r.uid) !== myUid)
        .map(r => `${r.uid}:${r.eventPoints || 0}:${r.bestDepth || 0}:${r.updatedAt || 0}`)
        .sort()
        .join("|");
      evRankLatestSig = sig;

      const lsKey = LS_EV_RANK_SIG_PREFIX + evId;
      const seenSig = localStorage.getItem(lsKey);
      if (seenSig === null) {
        localStorage.setItem(lsKey, sig);
        evRankUnread = false;
      } else if (sig && sig !== seenSig) {
        evRankUnread = true;
      }
      applyEventRankingRedDot();
      return evRankCache;
    } catch (_) {
      if (evRankCache.length === 0) evRankCache = [myRec];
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
      if (document.getElementById("modal-event-ranking")?.classList.contains("active")) {
        renderEventRankingModalContent();
      }
      return true;
    } catch (_) {
      if (!silent) {
        showToast?.("⚠️ 登録に失敗しました（Firebaseのルールに eventRanking が追加されているか確認してください）");
      }
      return false;
    }
  }

  function formatShortDate(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return "";
    return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function sortEventRankingRows(rows, tab) {
    const list = [...rows];
    if (tab === "depth") {
      list.sort((a, b) => {
        const diffD = Number(b.bestDepth || 0) - Number(a.bestDepth || 0);
        if (diffD !== 0) return diffD;
        const tA = Number(a.bestTurns || 999);
        const tB = Number(b.bestTurns || 999);
        if (tA !== tB) return tA - tB;
        return Number(b.partyPower || 0) - Number(a.partyPower || 0);
      });
    } else {
      list.sort((a, b) => {
        const diffP = Number(b.eventPoints || 0) - Number(a.eventPoints || 0);
        if (diffP !== 0) return diffP;
        return Number(b.bestDepth || 0) - Number(a.bestDepth || 0);
      });
    }
    return list;
  }

  function ensureEventRankingModal() {
    let modal = document.getElementById("modal-event-ranking");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-event-ranking";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1250";
      modal.onclick = () => closeEventRankingModal();
      modal.innerHTML = `<div id="modal-event-ranking-box" class="modal-box" onclick="event.stopPropagation()" style="max-height:85dvh; overflow-y:auto;"></div>`;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function renderEventRankingModalContent() {
    const box = document.getElementById("modal-event-ranking-box");
    if (!box) return;

    const ev = getActiveEventSafe();
    const myRec = buildMyEventRankRecord(ev);
    const connected = !!getFirebaseBaseUrl();
    const sorted = sortEventRankingRows(evRankCache.length ? evRankCache : [myRec], evRankTab);
    const myIdx = sorted.findIndex(r => String(r.uid) === String(myRec.uid));
    const myRankNum = myIdx >= 0 ? myIdx + 1 : "-";

    const tabLabel = evRankTab === "depth" ? "極限特別作戦 最高到達深度" : "イベント累計功績Pt";
    const myValText = evRankTab === "depth"
      ? `DEPTH ${myRec.bestDepth}${myRec.bestTurns > 0 ? `（${myRec.bestTurns}T）` : ""}`
      : `${myRec.eventPoints.toLocaleString()} Pt`;

    const medalIcon = i => i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));

    const rowsHtml = sorted.slice(0, 50).map((r, i) => {
      const isMe = String(r.uid) === String(myRec.uid);
      const valDisp = evRankTab === "depth"
        ? `DEPTH ${Number(r.bestDepth || 0)}${Number(r.bestTurns || 0) > 0 ? `<span style="font-size:9.5px; color:var(--muted);"> (${r.bestTurns}T)</span>` : ""}`
        : `${Number(r.eventPoints || 0).toLocaleString()} Pt`;

      return `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 9px; margin-bottom:6px; border-radius:10px; border:1.5px solid ${isMe ? "#10b981" : "var(--border)"}; background:${isMe ? "rgba(16,185,129,0.12)" : "var(--surface-sub)"}; text-align:left;">
          <div style="display:flex; align-items:center; gap:8px; min-width:0;">
            <span style="font-size:${i < 3 ? "16px" : "12px"}; font-weight:900; width:26px; text-align:center; flex-shrink:0;">${medalIcon(i)}</span>
            <div style="min-width:0;">
              <div style="font-size:12px; font-weight:900; display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                <span>${esc(r.name || "隊長")}</span>
                ${isMe ? `<span class="tag" style="background:#10b981; color:#fff; font-size:9px;">YOU</span>` : ""}
              </div>
              <div style="font-size:9.5px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                開拓Lv.${Number(r.pioneerLv || 1)} ｜ ${esc(r.title || "")}
              </div>
            </div>
          </div>
          <div style="text-align:right; flex-shrink:0;">
            <div style="font-size:13px; font-weight:900; color:#d97706;">${valDisp}</div>
            <div style="font-size:9px; color:var(--muted);">${formatShortDate(r.updatedAt)}</div>
          </div>
        </div>
      `;
    }).join("");

    box.innerHTML = `
      <div class="top-row" style="margin-bottom:6px;">
        <strong style="font-size:14.5px;">🏆 イベントランキング</strong>
        <button class="btn-xs" onclick="closeEventRankingModal()">閉じる ✕</button>
      </div>
      <div style="font-size:10.5px; color:var(--muted); text-align:left; margin-bottom:7px;">
        対象イベント：<strong>${esc(ev.title || ev.id)}</strong>
      </div>

      ${!connected ? `
        <div style="padding:7px 9px; margin-bottom:7px; border-radius:8px; background:rgba(245,158,11,0.16); border:1px solid #f59e0b; font-size:10.5px; text-align:left;">
          オンライン接続待機中です。極限作戦のランキングを一度開くか通信状態をご確認ください。
        </div>
      ` : ""}

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
        <button class="btn-xs ${evRankTab === "points" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11.5px;" onclick="switchEventRankingTab('points')">
          ✨ 累計イベントPt
        </button>
        <button class="btn-xs ${evRankTab === "depth" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11.5px;" onclick="switchEventRankingTab('depth')">
          🔥 極限深度
        </button>
      </div>

      <div class="card" style="padding:9px; margin-bottom:9px; border:1.5px solid #10b981; background:rgba(16,185,129,0.08); text-align:left;">
        <div class="top-row" style="margin-bottom:4px;">
          <strong style="font-size:11.5px;">${tabLabel}</strong>
          <span class="tag" style="background:#10b981; color:#fff; font-weight:900;">現在：${myRankNum}位 / ${sorted.length}人</span>
        </div>
        <div style="font-size:12px; font-weight:900; margin-bottom:7px;">
          あなた（${esc(myRec.name)}）：<span style="color:#0d9488;">${myValText}</span>
        </div>
        <div style="display:grid; grid-template-columns:1.25fr 1fr; gap:6px;">
          <button class="btn-xs btn-accent2" style="padding:7px;" onclick="evSubmitEventRanking()">
            🚀 自分の記録を登録・更新
          </button>
          <button class="btn-xs btn-primary" style="padding:7px;" onclick="evRefreshEventRanking()">
            🔄 最新を取得
          </button>
        </div>
      </div>

      <div>
        ${evRankLoading ? `<div style="padding:18px; font-size:11.5px; color:var(--muted);">ランキングを読み込み中……</div>` : rowsHtml}
      </div>
    `;
  }

  async function openEventRankingModal(defaultTab) {
    if (defaultTab === "points" || defaultTab === "depth") evRankTab = defaultTab;
    const ev = getActiveEventSafe();
    evRankUnread = false;
    if (evRankLatestSig !== "") {
      localStorage.setItem(LS_EV_RANK_SIG_PREFIX + ev.id, evRankLatestSig);
    }
    applyEventRankingRedDot();

    const modal = ensureEventRankingModal();
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("switch");
    renderEventRankingModalContent();

    await fetchEventRankingList(ev.id, false);
    renderEventRankingModalContent();
  }

  function closeEventRankingModal() {
    document.getElementById("modal-event-ranking")?.classList.remove("active");
  }

  function switchEventRankingTab(tab) {
    evRankTab = tab === "depth" ? "depth" : "points";
    if (typeof playSfx === "function") playSfx("tap");
    renderEventRankingModalContent();
  }

  async function evRefreshEventRanking() {
    const ev = getActiveEventSafe();
    if (typeof playSfx === "function") playSfx("tap");
    await fetchEventRankingList(ev.id, false);
    renderEventRankingModalContent();
    showToast?.("🔄 最新のイベントランキングを取得しました");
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
  // PART 3: 🖥️ イベント画面（#view-event）への自然な統合描画
  // =========================================================
  function injectEventEndgameUI() {
    const view = document.getElementById("view-event");
    if (!view || typeof state === "undefined" || !state) return;

    const ev = getActiveEventSafe();
    const save = ensureEventEndgameSave(ev.id);
    const pts = getCurrentEventPoints(ev.id);
    const boss = resolveEventEndgameBoss(ev);
    const nextDepth = save.bestDepth + 1;
    const nextSpec = calcDepthSpec(nextDepth);
    const bonusCount = countEventBonusCharsInParty(ev);

    // 1. イベントランキングボタン（イベント画面上部に配置）
    let rankWrap = document.getElementById("ev-online-ranking-wrap");
    if (!rankWrap) {
      rankWrap = document.createElement("div");
      rankWrap.id = "ev-online-ranking-wrap";
      rankWrap.style.cssText = "margin-bottom:8px;";
      const firstChild = view.firstElementChild;
      if (firstChild && firstChild.nextSibling) view.insertBefore(rankWrap, firstChild.nextSibling);
      else view.prepend(rankWrap);
    }

    const rankSig = `${ev.id}:${pts}:${save.bestDepth}`;
    if (rankWrap.dataset.sig !== rankSig) {
      rankWrap.dataset.sig = rankSig;
      rankWrap.innerHTML = `
        <button id="btn-event-online-ranking" class="btn-accent2" style="width:100%; padding:10px 12px; font-size:12.5px; font-weight:900; border:2px solid #ffd13b; box-shadow:0 3px 10px rgba(255,209,59,0.25);" onclick="openEventRankingModal()">
          🏆 イベントオンラインランキング（累計Pt：${pts.toLocaleString()} ／ 最高DEPTH ${save.bestDepth}）
        </button>
      `;
    }
    applyEventRankingRedDot();

    // 2. イベント限定エンドコンテンツカード（イベント画面下部に配置）
    let egCard = document.getElementById("ev-endgame-challenge-card");
    if (!egCard) {
      egCard = document.createElement("div");
      egCard.id = "ev-endgame-challenge-card";
      egCard.className = "card";
      egCard.style.cssText = "margin-top:10px; padding:11px; border:2px solid #f43f5e; background:linear-gradient(135deg, rgba(244,63,94,0.14), rgba(14,165,233,0.14)); text-align:left;";
      view.appendChild(egCard);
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
  // PART 4: フック登録
  // =========================================================
  function installHooks() {
    if (typeof window.finishBattle === "function" && !window.finishBattle._evEgHooked) {
      const origFin = window.finishBattle;
      window.finishBattle = function(isWin) {
        const isEvEg = !!(activeEventRun && activeEventRun.active && typeof btl !== "undefined" && btl && btl.isEventEndgame);
        const turns = isEvEg ? Number(btl.turn || btl.turns || 1) : 0;
        const r = origFin.apply(this, arguments);
        if (isEvEg) {
          handleEventEndgameBattleEnd(!!isWin, turns);
        }
        return r;
      };
      window.finishBattle._evEgHooked = true;
    }

    ["exitBattleArena", "hfGoHomeSafely"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._evEgCleanup) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          if (activeEventRun && (typeof btl === "undefined" || !btl || btl.finished)) {
            activeEventRun = null;
          }
          return r;
        };
        window[fnName]._evEgCleanup = true;
      }
    });

    ["renderEventView", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._evEgHooked) {
        const orig = window[fnName];
        window[fnName] = function(arg) {
          const r = orig.apply(this, arguments);
          if (fnName !== "switchView" || arg === "event") {
            setTimeout(injectEventEndgameUI, 45);
          }
          return r;
        };
        window[fnName]._evEgHooked = true;
      }
    });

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
  window.closeEventRankingModal = closeEventRankingModal;
  window.switchEventRankingTab = switchEventRankingTab;
  window.evSubmitEventRanking = () => submitEventRankingScore(false);
  window.evRefreshEventRanking = evRefreshEventRanking;

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 380);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
