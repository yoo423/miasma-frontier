// =========================================================
// 🏆 全ランキング統合ページ ＆ トップバー「🏆」ボタン
//   ・総合（シーズン別［開催中・過去各シーズン］／通算ランキング切替）
//   ・イベント / オンライン対戦 / 過去記録
//   ・プレイヤー名タップでIDカード表示＆フレンド申請対応
// =========================================================
(function installUnifiedRankingHub() {
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const LS_SEASON_SEEN_PREFIX = "mf_dot_seen_season_rank_";

  const SEASON_TABS = [
    { id: "tower", label: "🗼 タワー", title: "無限の瘴霧タワー", unitLabel: "最高到達階" },
    { id: "raid",  label: "☄️ レイド", title: "極限レイド",       unitLabel: "最高ダメージ" },
    { id: "abyss", label: "🌀 アビス", title: "終焉アビス",       unitLabel: "最高WAVE" },
    { id: "power", label: "⚔️ 総戦力", title: "主力小隊",         unitLabel: "最高戦力" }
  ];

  let mainCat = "season";        // "season" | "event" | "pvp" | "archive"
  let seasonScope = "season";    // "season" | "alltime"
  let selectedSeasonId = "";     // "" = 現在の開催中シーズン
  let seasonSubTab = "tower";
  let eventSubTab = "points";
  let archiveKind = "season";    // "season" | "event" | "pvp"
  let selectedArchiveKey = "legacy";
  let selectedEvArchiveId = "";
  let selectedPvpArchiveId = "";

  let currentSeasonRows = [];
  let allSeasonMap = {};         // { "2026_12": [...], "2026_11": [...] }
  let allSeasonKeys = [];        // 開催中含む全シーズンキー（降順）
  let allTimeRows = [];          // 通算ランキング（/ranking.json）
  let archiveMap = { legacy: [] };
  let archiveSeasonKeys = [];
  let evArchiveMap = {};
  let evArchiveKeys = [];
  let pvpArchiveMap = {};
  let pvpArchiveKeys = [];
  let isLoading = false;
  let seasonUnread = false;
  let seasonLatestSig = "";
  let lastStartedTowerFloor = 0;

  // タップ時に相手のランキング情報をIDカードへ渡す一時マップ
  let rowLookupMap = {};

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function escAttr(s) {
    return String(s || "").replace(/['"\\<>]/g, "");
  }

  function formatBig(n) {
    const v = Math.floor(Number(n || 0));
    if (v >= 1e12) return `${(v / 1e12).toFixed(2)}兆`;
    if (v >= 1e8)  return `${(v / 1e8).toFixed(2)}億`;
    if (v >= 1e4)  return `${(v / 1e4).toFixed(1)}万`;
    return v.toLocaleString();
  }

  function formatShortDate(ts) {
    if (!ts) return "";
    if (typeof ts === "string" && !/^\d+$/.test(ts)) return ts.slice(0, 16);
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return String(ts).slice(0, 16);
    return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  function getFirebaseBaseUrl() {
    const raw = window.MF_FIREBASE_DB_URL || localStorage.getItem(LS_CACHED_URL) || "";
    const clean = String(raw).trim().replace(/\/+$/, "");
    if (clean.startsWith("https://") && (clean.includes("firebasedatabase.app") || clean.includes("firebaseio.com"))) {
      return clean;
    }
    return "";
  }

  function getCurrentSeasonMeta() {
    let year = new Date().getFullYear();
    let month = new Date().getMonth() + 1;
    let eventTitle = "";
    try {
      const ev = typeof window.getCurrentActiveEvent === "function" ? window.getCurrentActiveEvent() : null;
      if (ev) {
        if (ev.title) eventTitle = ev.title;
        const m = String(ev.id || "").match(/(\d{4})[_-](\d{2})/);
        if (m) { year = Number(m[1]); month = Number(m[2]); }
      }
    } catch (_) {}

    const id = `${year}_${String(month).padStart(2, "0")}`;
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);
    const daysLeft = Math.max(0, Math.ceil((endOfMonth.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
    return { id, label: `${year}年${month}月シーズン`, eventTitle, daysLeft };
  }

  function formatSeasonLabel(seasonId) {
    if (seasonId === "legacy") return "👑 通算ランキング";
    const m = String(seasonId || "").match(/(\d{4})[_-](\d{2})/);
    if (m) return `🗓️ ${m[1]}年${Number(m[2])}月シーズン`;
    return String(seasonId);
  }

  function formatSeasonChipLabel(seasonId, curSid) {
    const m = String(seasonId || "").match(/(\d{4})[_-](\d{2})/);
    const base = m ? `${m[1]}年${Number(m[2])}月` : String(seasonId);
    return seasonId === curSid ? `🗓️ ${base}（開催中）` : `🗓️ ${base}`;
  }

  function formatEventArchiveLabel(evId) {
    const m = String(evId || "").match(/(\d{4})[_-](\d{2})/);
    if (m) return `🗓️ ${m[1]}年${Number(m[2])}月イベント`;
    return String(evId);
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
    let lv = 1;
    if (typeof state !== "undefined" && state) {
      lv = Math.max(
        1,
        Number(state.pioneerLv || 0),
        Number(state.pioneerLevel || 0),
        Number(state.commanderLv || 0),
        Number(state.commanderLevel || 0),
        Number(state.playerLv || 0),
        Number(state.playerLevel || 0),
        Number(state.level || 0),
        Number(state.rank || 0)
      );
    }
    if (lv <= 1) {
      const topText = document.body?.textContent?.slice(0, 200) || "";
      const m = topText.match(/開拓Lv\.(\d+)/);
      if (m) lv = Math.max(lv, Number(m[1]));
    }
    return lv;
  }

  function calcCurrentPartyPower() {
    if (typeof state === "undefined" || !state) return 0;
    const party = Array.isArray(state.party) ? state.party.filter(Boolean) : [];
    if (typeof window.calcCharPower === "function") {
      return Math.round(party.reduce((sum, id) => sum + Number(window.calcCharPower(id) || 0), 0));
    }
    return 0;
  }

  function ensureSeasonScoreObj(seasonId) {
    if (typeof state === "undefined" || !state) return null;
    const sid = seasonId || getCurrentSeasonMeta().id;
    state.seasonalRanking = state.seasonalRanking || {};
    if (!state.seasonalRanking[sid] || typeof state.seasonalRanking[sid] !== "object") {
      state.seasonalRanking[sid] = { towerFloor: 0, raidDamage: 0, abyssWave: 0, partyPower: 0 };
    }
    return state.seasonalRanking[sid];
  }

  function buildMySeasonRecord(forSubmit = false) {
    const season = getCurrentSeasonMeta();
    const sc = ensureSeasonScoreObj(season.id) || { towerFloor: 0, raidDamage: 0, abyssWave: 0, partyPower: 0 };
    if (forSubmit) {
      const curPwr = calcCurrentPartyPower();
      if (curPwr > Number(sc.partyPower || 0)) {
        sc.partyPower = curPwr;
        if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
      }
    }
    const lv = getPlayerLevel();
    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: lv,
      rank: lv,
      towerFloor: Math.max(0, Math.floor(Number(sc.towerFloor || 0))),
      raidDamage: Math.max(0, Math.floor(Number(sc.raidDamage || 0))),
      abyssWave:  Math.max(0, Math.floor(Number(sc.abyssWave || 0))),
      partyPower: Math.max(0, Math.floor(Number(sc.partyPower || 0))),
      updatedAt: Date.now()
    };
  }

  function buildMyAllTimeRecord() {
    const uid = getOrCreateUid();
    const prev = allTimeRows.find(r => String(r?.uid) === uid) || {};
    const eg = (typeof state !== "undefined" && state?.endgame) || {};
    const tw = (typeof state !== "undefined" && state?.tower && typeof state.tower === "object") ? state.tower : {};
    const rd = (typeof state !== "undefined" && state?.raid && typeof state.raid === "object") ? state.raid : {};
    const seasonsObj = (typeof state !== "undefined" && state?.seasonalRanking && typeof state.seasonalRanking === "object")
      ? Object.values(state.seasonalRanking) : [];

    const towerVals = [
      prev.towerFloor, eg.towerClearedFloor, eg.towerBest, eg.towerMaxFloor, eg.towerBestFloor, eg.maxFloor, eg.towerFloor,
      tw.clearedFloor, tw.maxFloor, tw.bestFloor, tw.best,
      state?.towerClearedFloor, state?.towerMaxFloor, state?.towerBestFloor, state?.towerBest,
      ...seasonsObj.map(s => s?.towerFloor)
    ];

    const raidVals = [
      prev.raidDamage, eg.raidBestScore, eg.raidBest, eg.raidBestDamage, eg.raidHighScore, eg.raidMaxDamage,
      rd.bestScore, rd.bestDamage, rd.highScore, rd.best, rd.maxDamage,
      state?.raidBestScore, state?.raidBestDamage, state?.raidHighScore, state?.raidBest,
      ...seasonsObj.map(s => s?.raidDamage)
    ];
    [eg.raidRecords, eg.raidBestByBoss, rd.records, state?.raidRecords].forEach(obj => {
      if (!obj || typeof obj !== "object") return;
      Object.values(obj).forEach(v => {
        if (typeof v === "number") raidVals.push(v);
        else if (v && typeof v === "object") raidVals.push(v.best, v.bestDamage, v.bestScore, v.score, v.damage);
      });
    });

    const abyssVals = [
      prev.abyssWave,
      state?.endgameInf?.abyssBestWave,
      ...seasonsObj.map(s => s?.abyssWave)
    ];

    const powerVals = [
      prev.partyPower,
      calcCurrentPartyPower(),
      ...seasonsObj.map(s => s?.partyPower)
    ];

    const maxInt = arr => Math.max(0, ...arr.map(v => Math.floor(Number(v || 0))).filter(n => !Number.isNaN(n)));
    const lv = Math.max(Number(prev.pioneerLv || prev.rank || 1), getPlayerLevel());

    return {
      uid,
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: lv,
      rank: lv,
      towerFloor: maxInt(towerVals),
      raidDamage: maxInt(raidVals),
      abyssWave:  maxInt(abyssVals),
      partyPower: maxInt(powerVals),
      updatedAt: Date.now()
    };
  }

  function getScoreValue(rec, tabId) {
    if (!rec) return 0;
    if (tabId === "tower") return Number(rec.towerFloor || 0);
    if (tabId === "raid")  return Number(rec.raidDamage || 0);
    if (tabId === "abyss") return Number(rec.abyssWave || 0);
    return Number(rec.partyPower || 0);
  }

  function formatTabScore(val, tabId) {
    const n = Math.max(0, Math.floor(Number(val || 0)));
    if (tabId === "tower") return `${n.toLocaleString()} F`;
    if (tabId === "raid")  return `${formatBig(n)} DMG`;
    if (tabId === "abyss") return `WAVE ${n.toLocaleString()}`;
    return `${n.toLocaleString()}`;
  }

  function getActiveEventSafe() {
    if (window.MF_EVENT_RANKING?.getActiveEventSafe) return window.MF_EVENT_RANKING.getActiveEventSafe();
    const s = getCurrentSeasonMeta();
    return { id: `ev_${s.id}`, title: s.eventTitle || `${s.label} イベント` };
  }

  function buildMyEventRecordSafe() {
    if (window.MF_EVENT_RANKING?.buildMyEventRankRecord) return window.MF_EVENT_RANKING.buildMyEventRankRecord();
    const lv = getPlayerLevel();
    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: lv,
      eventPoints: 0,
      bestDepth: 0,
      bestTurns: 0,
      partyPower: calcCurrentPartyPower(),
      updatedAt: Date.now()
    };
  }

  // =========================================================
  // Firebase 通信
  // =========================================================
  function rebuildSeasonKeyList(curSid) {
    const keys = new Set([curSid]);
    Object.keys(allSeasonMap).forEach(k => {
      if (Array.isArray(allSeasonMap[k]) && allSeasonMap[k].length > 0) keys.add(k);
    });
    allSeasonKeys = Array.from(keys).sort().reverse();
    if (!selectedSeasonId || !allSeasonKeys.includes(selectedSeasonId)) {
      selectedSeasonId = curSid;
    }
  }

  async function fetchCurrentSeasonRanking(silent = false, includeAllSeasonsAndTotal = false) {
    const baseUrl = getFirebaseBaseUrl();
    const season = getCurrentSeasonMeta();
    const myRec = buildMySeasonRecord(false);
    if (!baseUrl) {
      currentSeasonRows = [myRec];
      allSeasonMap[season.id] = currentSeasonRows;
      allTimeRows = [buildMyAllTimeRecord()];
      rebuildSeasonKeyList(season.id);
      return currentSeasonRows;
    }

    if (!silent) isLoading = true;
    try {
      // 1. 今シーズン取得
      const res = await fetch(`${baseUrl}/seasonalRanking/${encodeURIComponent(season.id)}.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        currentSeasonRows = (data && typeof data === "object") ? Object.values(data).filter(r => r && r.uid) : [];
        allSeasonMap[season.id] = currentSeasonRows;
      }

      // 2. 画面表示時は過去シーズン一覧＆通算ランキングも取得
      if (includeAllSeasonsAndTotal) {
        await Promise.all([
          (async () => {
            try {
              const rAll = await fetch(`${baseUrl}/seasonalRanking.json?t=${Date.now()}`, { cache: "no-store" });
              if (rAll.ok) {
                const allData = await rAll.json();
                if (allData && typeof allData === "object") {
                  Object.keys(allData).forEach(sid => {
                    if (allData[sid] && typeof allData[sid] === "object") {
                      const rows = Object.values(allData[sid]).filter(r => r && r.uid);
                      if (rows.length > 0 || sid === season.id) allSeasonMap[sid] = rows;
                    }
                  });
                  if (Array.isArray(allSeasonMap[season.id])) currentSeasonRows = allSeasonMap[season.id];
                }
              }
            } catch (_) {}
          })(),
          (async () => {
            try {
              const rTot = await fetch(`${baseUrl}/ranking.json?t=${Date.now()}`, { cache: "no-store" });
              if (rTot.ok) {
                const tData = await rTot.json();
                allTimeRows = (tData && typeof tData === "object") ? Object.values(tData).filter(r => r && r.uid) : [];
                archiveMap.legacy = allTimeRows;
              }
            } catch (_) {}
          })()
        ]);
      }

      rebuildSeasonKeyList(season.id);

      const myUid = String(myRec.uid);
      const sig = currentSeasonRows
        .filter(r => String(r.uid) !== myUid)
        .map(r => `${r.uid}:${r.towerFloor || 0}:${r.raidDamage || 0}:${r.abyssWave || 0}:${r.partyPower || 0}:${r.updatedAt || 0}`)
        .sort()
        .join("|");
      seasonLatestSig = sig;

      const lsKey = LS_SEASON_SEEN_PREFIX + season.id;
      const seenSig = localStorage.getItem(lsKey);
      if (seenSig === null) { localStorage.setItem(lsKey, sig); seasonUnread = false; }
      else if (sig && sig !== seenSig) seasonUnread = true;

      refreshAllRankingDots();
      return currentSeasonRows;
    } catch (_) {
      rebuildSeasonKeyList(season.id);
      return currentSeasonRows;
    } finally {
      isLoading = false;
    }
  }

  async function submitAllTimeRankingScore(silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const rec = buildMyAllTimeRecord();
    if (!baseUrl || !rec.uid) {
      if (!silent) showToast?.("オンライン接続設定を確認してください");
      return false;
    }
    try {
      const res = await fetch(`${baseUrl}/ranking/${encodeURIComponent(rec.uid)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rec)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.MF_PVP_SOCIAL?.publishMyProfile?.();
      if (!silent) {
        if (typeof playSfx === "function") playSfx("gift");
        showToast?.("👑 通算ランキングへ記録を登録・更新しました！");
        await fetchCurrentSeasonRanking(true, true);
        renderRankingHubIfVisible();
      }
      return true;
    } catch (_) {
      if (!silent) showToast?.("⚠️ 通算記録の登録に失敗しました");
      return false;
    }
  }

  async function submitSeasonRankingScore(silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const season = getCurrentSeasonMeta();
    const rec = buildMySeasonRecord(true);
    if (!baseUrl || !rec.uid) {
      if (!silent) showToast?.("オンライン接続設定を確認してください");
      return false;
    }

    try {
      const res = await fetch(`${baseUrl}/seasonalRanking/${encodeURIComponent(season.id)}/${encodeURIComponent(rec.uid)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rec)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // 通算ランキングにも最大値を自動同期
      await submitAllTimeRankingScore(true);
      window.MF_PVP_SOCIAL?.publishMyProfile?.();
      if (!silent) {
        if (typeof playSfx === "function") playSfx("gift");
        showToast?.(`🏆 ${season.label}＆通算ランキングへ記録を登録しました！`);
      }
      await fetchCurrentSeasonRanking(true, true);
      renderRankingHubIfVisible();
      return true;
    } catch (_) {
      if (!silent) showToast?.("⚠️ 登録に失敗しました（Firebaseのルールに seasonalRanking が追加されているか確認してください）");
      return false;
    }
  }

  async function fetchAllArchives() {
    const baseUrl = getFirebaseBaseUrl();
    const curSid = getCurrentSeasonMeta().id;
    const curEvId = getActiveEventSafe().id;

    archiveMap = { legacy: [] };
    archiveSeasonKeys = [];
    evArchiveMap = {};
    evArchiveKeys = [];
    pvpArchiveMap = {};
    pvpArchiveKeys = [];

    if (!baseUrl) return;
    isLoading = true;
    try {
      try {
        const resLegacy = await fetch(`${baseUrl}/ranking.json?t=${Date.now()}`, { cache: "no-store" });
        if (resLegacy.ok) {
          const data = await resLegacy.json();
          if (data && typeof data === "object") {
            archiveMap.legacy = Object.values(data).filter(r => r && r.uid);
            allTimeRows = archiveMap.legacy;
          }
        }
      } catch (_) {}

      try {
        const resSeasons = await fetch(`${baseUrl}/seasonalRanking.json?t=${Date.now()}`, { cache: "no-store" });
        if (resSeasons.ok) {
          const allData = await resSeasons.json();
          if (allData && typeof allData === "object") {
            Object.keys(allData)
              .filter(k => allData[k] && typeof allData[k] === "object")
              .sort().reverse()
              .forEach(sid => {
                const rows = Object.values(allData[sid]).filter(r => r && r.uid);
                if (rows.length > 0) {
                  allSeasonMap[sid] = rows;
                  if (sid !== curSid) {
                    archiveMap[sid] = rows;
                    archiveSeasonKeys.push(sid);
                  }
                }
              });
            rebuildSeasonKeyList(curSid);
          }
        }
      } catch (_) {}

      try {
        const resEv = await fetch(`${baseUrl}/eventRanking.json?t=${Date.now()}`, { cache: "no-store" });
        if (resEv.ok) {
          const allEv = await resEv.json();
          if (allEv && typeof allEv === "object") {
            Object.keys(allEv)
              .filter(k => k !== curEvId && allEv[k] && typeof allEv[k] === "object")
              .sort().reverse()
              .forEach(evId => {
                const rows = Object.values(allEv[evId]).filter(r => r && r.uid);
                if (rows.length > 0) { evArchiveMap[evId] = rows; evArchiveKeys.push(evId); }
              });
          }
        }
      } catch (_) {}

      if (window.MF_PVP_SOCIAL?.fetchPvpArchives) {
        const pvpArc = await window.MF_PVP_SOCIAL.fetchPvpArchives();
        pvpArchiveMap = pvpArc.map || {};
        pvpArchiveKeys = pvpArc.keys || [];
      }

      if (!archiveMap[selectedArchiveKey]) {
        selectedArchiveKey = archiveSeasonKeys.length > 0 ? archiveSeasonKeys[0] : "legacy";
      }
      if (!selectedEvArchiveId || !evArchiveMap[selectedEvArchiveId]) {
        selectedEvArchiveId = evArchiveKeys[0] || "";
      }
      if (!selectedPvpArchiveId || !pvpArchiveMap[selectedPvpArchiveId]) {
        selectedPvpArchiveId = pvpArchiveKeys[0] || "";
      }
    } finally {
      isLoading = false;
    }
  }

  // =========================================================
  // 全ランキング統合ページ描画（プレイヤー名タップでIDカード＆申請）
  // =========================================================
  function ensureRankingHubView() {
    let view = document.getElementById("view-ranking-hub");
    if (!view) {
      view = document.createElement("section");
      view.id = "view-ranking-hub";
      view.className = "view";
      const refView = document.getElementById("view-endgame") || document.getElementById("view-home");
      if (refView && refView.parentElement) refView.parentElement.appendChild(view);
      else document.body.appendChild(view);
    }
    return view;
  }

  function renderRankingRowsHtml(sorted, myUid, getValHtml) {
    const medalIcon = i => i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));
    if (!sorted.length) {
      return `<div style="padding:22px; text-align:center; font-size:11.5px; color:var(--muted);">まだ登録されている記録がありません</div>`;
    }
    return sorted.slice(0, 50).map((r, i) => {
      const uid = String(r.uid || "");
      rowLookupMap[uid] = r;
      const isMe = uid === String(myUid);
      const dispLv = Number(r.pioneerLv || r.rank || 1);
      return `
        <div onclick="rhubOpenPlayerCard('${escAttr(uid)}')" style="cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 9px; margin-bottom:6px; border-radius:10px; border:1.5px solid ${isMe ? "#10b981" : "var(--border)"}; background:${isMe ? "rgba(16,185,129,0.12)" : "var(--surface-sub)"}; text-align:left;">
          <div style="display:flex; align-items:center; gap:8px; min-width:0;">
            <span style="font-size:${i < 3 ? "16px" : "12px"}; font-weight:900; width:26px; text-align:center; flex-shrink:0;">${medalIcon(i)}</span>
            <div style="min-width:0;">
              <div style="font-size:12px; font-weight:900; display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                <span style="text-decoration:underline; text-underline-offset:2px;">${esc(r.name || "隊長")}</span>
                <span style="font-size:10px; opacity:0.75;">🪪</span>
                ${isMe ? `<span class="tag" style="background:#10b981; color:#fff; font-size:9px;">YOU</span>` : ""}
              </div>
              <div style="font-size:9.5px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                開拓Lv.${dispLv}${r.title ? ` ｜ ${esc(r.title)}` : ""}
              </div>
            </div>
          </div>
          <div style="text-align:right; flex-shrink:0;">
            <div style="font-size:13px; font-weight:900; color:#d97706;">${getValHtml(r)}</div>
            <div style="font-size:9px; color:var(--muted);">${formatShortDate(r.updatedAt)}</div>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderRankingHubPage() {
    const view = ensureRankingHubView();
    const season = getCurrentSeasonMeta();
    const ev = getActiveEventSafe();
    const connected = !!getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    rowLookupMap = {};

    if (!selectedSeasonId) selectedSeasonId = season.id;
    rebuildSeasonKeyList(season.id);

    const mainTabsHtml = `
      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; margin-bottom:8px;">
        <button class="btn-xs ${mainCat === "season" ? "btn-primary" : ""}" style="padding:8px 2px; font-size:10.5px;" onclick="rhubSwitchMain('season')">
          🏆 総合
        </button>
        <button class="btn-xs ${mainCat === "event" ? "btn-primary" : ""}" style="padding:8px 2px; font-size:10.5px;" onclick="rhubSwitchMain('event')">
          ❄️ イベント
        </button>
        <button class="btn-xs ${mainCat === "pvp" ? "btn-primary" : ""}" style="padding:8px 2px; font-size:10.5px;" onclick="rhubSwitchMain('pvp')">
          ⚔️ 対戦
        </button>
        <button class="btn-xs ${mainCat === "archive" ? "btn-primary" : ""}" style="padding:8px 2px; font-size:10.5px;" onclick="rhubSwitchMain('archive')">
          📜 過去記録
        </button>
      </div>
    `;

    let bodyHtml = "";

    if (mainCat === "season") {
      const tabMeta = SEASON_TABS.find(t => t.id === seasonSubTab) || SEASON_TABS[0];

      // シーズン別 ⇔ 通算ランキング 切替バー
      const scopeBarHtml = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:7px;">
          <button class="btn-xs ${seasonScope === "season" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11px;" onclick="rhubSwitchSeasonScope('season')">
            🗓️ シーズン別
          </button>
          <button class="btn-xs ${seasonScope === "alltime" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11px;" onclick="rhubSwitchSeasonScope('alltime')">
            👑 通算ランキング
          </button>
        </div>
      `;

      const catTabsHtml = `
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; margin-bottom:8px;">
          ${SEASON_TABS.map(t => `
            <button class="btn-xs ${seasonSubTab === t.id ? "btn-accent2" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="rhubSwitchSeasonSub('${t.id}')">
              ${t.label}
            </button>
          `).join("")}
        </div>
      `;

      if (seasonScope === "alltime") {
        // --- 👑 通算ランキング ---
        const myAllRec = buildMyAllTimeRecord();
        const listWithMe = [...allTimeRows];
        if (!listWithMe.some(r => String(r.uid) === String(myAllRec.uid))) listWithMe.push(myAllRec);
        const sorted = listWithMe.sort((a, b) => getScoreValue(b, seasonSubTab) - getScoreValue(a, seasonSubTab));
        const myRankNum = sorted.findIndex(r => String(r.uid) === String(myAllRec.uid)) + 1;
        const myRegistered = allTimeRows.some(r => String(r.uid) === String(myAllRec.uid));

        bodyHtml = `
          ${scopeBarHtml}
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:10.5px; color:var(--muted); margin-bottom:7px; text-align:left;">
            <span>表示中：<strong>👑 通算ランキング（全期間）</strong></span>
            <span class="tag" style="background:rgba(245,158,11,0.2); color:#d97706; font-weight:900;">リセットなし</span>
          </div>
          ${catTabsHtml}

          <div class="card" style="padding:9px; margin-bottom:9px; border:1.5px solid #f59e0b; background:rgba(245,158,11,0.08); text-align:left;">
            <div class="top-row" style="margin-bottom:4px;">
              <strong style="font-size:11.5px;">${tabMeta.title} 通算${tabMeta.unitLabel}</strong>
              <span class="tag" style="background:#f59e0b; color:#111; font-weight:900;">現在：${myRankNum}位 / ${sorted.length}人</span>
            </div>
            <div style="font-size:12px; font-weight:900; margin-bottom:7px;">
              あなた（${esc(myAllRec.name)}）：<span style="color:#d97706;">${formatTabScore(getScoreValue(myAllRec, seasonSubTab), seasonSubTab)}</span>
              ${!myRegistered ? `<span style="font-size:9.5px; color:var(--muted); margin-left:4px;">未登録</span>` : ""}
            </div>
            <div style="display:grid; grid-template-columns:1.25fr 1fr; gap:6px;">
              <button class="btn-xs btn-accent2" style="padding:7px;" onclick="rhubSubmitAllTime()">🚀 通算記録を登録・更新</button>
              <button class="btn-xs btn-primary" style="padding:7px;" onclick="rhubRefreshCurrent()">🔄 最新を取得</button>
            </div>
          </div>

          <div style="font-size:10px; color:var(--muted); text-align:left; margin-bottom:5px;">
            ※プレイヤー名をタップするとIDカードの確認＆フレンド申請ができます
          </div>

          <div>
            ${isLoading
              ? `<div style="padding:20px; text-align:center; font-size:11.5px; color:var(--muted);">通算ランキングを読み込み中……</div>`
              : renderRankingRowsHtml(sorted, myUid, r => formatTabScore(getScoreValue(r, seasonSubTab), seasonSubTab))}
          </div>
        `;
      } else {
        // --- 🗓️ シーズン別（開催中＋過去各シーズン切替） ---
        const isCurrentSeason = selectedSeasonId === season.id;
        const seasonChipsHtml = `
          <div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:4px; margin-bottom:7px;">
            ${allSeasonKeys.map(sid => `
              <button class="btn-xs ${selectedSeasonId === sid ? "btn-accent2" : ""}" style="flex-shrink:0; padding:5px 9px; font-size:10.5px;" onclick="rhubSelectSeason('${escAttr(sid)}')">
                ${formatSeasonChipLabel(sid, season.id)}
              </button>
            `).join("")}
          </div>
        `;

        const rawRows = isCurrentSeason ? currentSeasonRows : (allSeasonMap[selectedSeasonId] || []);
        const myRec = isCurrentSeason
          ? buildMySeasonRecord(false)
          : (rawRows.find(r => String(r.uid) === myUid) || null);
        const listWithMe = [...rawRows];
        if (isCurrentSeason && myRec && !listWithMe.some(r => String(r.uid) === String(myRec.uid))) {
          listWithMe.push(myRec);
        }
        const sorted = listWithMe.sort((a, b) => getScoreValue(b, seasonSubTab) - getScoreValue(a, seasonSubTab));
        const myRankIdx = sorted.findIndex(r => String(r.uid) === myUid);
        const myRegistered = rawRows.some(r => String(r.uid) === myUid);

        bodyHtml = `
          ${scopeBarHtml}
          ${seasonChipsHtml}

          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:10.5px; color:var(--muted); margin-bottom:7px; text-align:left;">
            <span>${isCurrentSeason ? "開催中" : "終了済"}：<strong>${esc(formatSeasonLabel(selectedSeasonId).replace(/^🗓️\s*/, ""))}</strong></span>
            ${isCurrentSeason
              ? `<span class="tag" style="background:rgba(139,92,246,0.18); color:#7c3aed; font-weight:900;">毎月1日リセット・残り${season.daysLeft}日</span>`
              : `<span class="tag" style="background:rgba(148,163,184,0.22); color:var(--muted); font-weight:900;">確定アーカイブ</span>`}
          </div>

          ${catTabsHtml}

          <div class="card" style="padding:9px; margin-bottom:9px; border:1.5px solid #10b981; background:rgba(16,185,129,0.08); text-align:left;">
            <div class="top-row" style="margin-bottom:4px;">
              <strong style="font-size:11.5px;">${tabMeta.title} ${isCurrentSeason ? "今季" : ""}${tabMeta.unitLabel}</strong>
              <span class="tag" style="background:#10b981; color:#fff; font-weight:900;">
                ${myRankIdx >= 0 ? `順位：${myRankIdx + 1}位 / ${sorted.length}人` : `全${sorted.length}人`}
              </span>
            </div>
            <div style="font-size:12px; font-weight:900; margin-bottom:7px;">
              あなた（${esc(getPlayerName())}）：<span style="color:#0d9488;">${myRec ? formatTabScore(getScoreValue(myRec, seasonSubTab), seasonSubTab) : "記録なし"}</span>
              ${isCurrentSeason && !myRegistered ? `<span style="font-size:9.5px; color:var(--muted); margin-left:4px;">未登録</span>` : ""}
            </div>
            ${isCurrentSeason ? `
              <div style="display:grid; grid-template-columns:1.25fr 1fr; gap:6px;">
                <button class="btn-xs btn-accent2" style="padding:7px;" onclick="rhubSubmitSeason()">🚀 自分の記録を登録・更新</button>
                <button class="btn-xs btn-primary" style="padding:7px;" onclick="rhubRefreshCurrent()">🔄 最新を取得</button>
              </div>
            ` : `
              <button class="btn-xs btn-primary" style="width:100%; padding:7px;" onclick="rhubRefreshCurrent()">🔄 このシーズンの最新を取得</button>
            `}
          </div>

          <div style="font-size:10px; color:var(--muted); text-align:left; margin-bottom:5px;">
            ※プレイヤー名をタップするとIDカードの確認＆フレンド申請ができます
          </div>

          <div>
            ${isLoading
              ? `<div style="padding:20px; text-align:center; font-size:11.5px; color:var(--muted);">ランキングを読み込み中……</div>`
              : renderRankingRowsHtml(sorted, myUid, r => formatTabScore(getScoreValue(r, seasonSubTab), seasonSubTab))}
          </div>

          <div style="margin-top:10px; padding-top:8px; border-top:1.5px dashed var(--border);">
            <button class="btn-xs" style="width:100%; padding:9px; font-size:11.5px; font-weight:900;" onclick="rhubSwitchSeasonScope('alltime')">
              👑 通算ランキングを見る
            </button>
          </div>
        `;
      }
    } else if (mainCat === "event") {
      const myEvRec = buildMyEventRecordSafe();
      const rawCache = window.MF_EVENT_RANKING?.getCache?.() || [];
      const listWithMe = [...rawCache];
      if (!listWithMe.some(r => String(r.uid) === String(myEvRec.uid))) listWithMe.push(myEvRec);

      const sorted = listWithMe.sort((a, b) => {
        if (eventSubTab === "depth") {
          const dd = Number(b.bestDepth || 0) - Number(a.bestDepth || 0);
          if (dd !== 0) return dd;
          const tA = Number(a.bestTurns || 999);
          const tB = Number(b.bestTurns || 999);
          if (tA !== tB) return tA - tB;
          return Number(b.partyPower || 0) - Number(a.partyPower || 0);
        }
        const dp = Number(b.eventPoints || 0) - Number(a.eventPoints || 0);
        if (dp !== 0) return dp;
        return Number(b.bestDepth || 0) - Number(a.bestDepth || 0);
      });

      const myRankNum = sorted.findIndex(r => String(r.uid) === String(myEvRec.uid)) + 1;
      const myRegistered = rawCache.some(r => String(r.uid) === String(myEvRec.uid));
      const myValDisp = eventSubTab === "depth"
        ? `DEPTH ${myEvRec.bestDepth}${myEvRec.bestTurns > 0 ? `（${myEvRec.bestTurns}T）` : ""}`
        : `${Number(myEvRec.eventPoints || 0).toLocaleString()} Pt`;
      const evLoading = isLoading || !!window.MF_EVENT_RANKING?.isLoading?.();

      bodyHtml = `
        <div style="font-size:10.5px; color:var(--muted); text-align:left; margin-bottom:7px;">
          開催中イベント：<strong>${esc(ev.title || ev.id)}</strong>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
          <button class="btn-xs ${eventSubTab === "points" ? "btn-accent2" : ""}" style="padding:7px 4px; font-size:11.5px;" onclick="rhubSwitchEventSub('points')">
            ✨ 累計イベントPt
          </button>
          <button class="btn-xs ${eventSubTab === "depth" ? "btn-accent2" : ""}" style="padding:7px 4px; font-size:11.5px;" onclick="rhubSwitchEventSub('depth')">
            🔥 極限深度
          </button>
        </div>

        <div class="card" style="padding:9px; margin-bottom:9px; border:1.5px solid #f43f5e; background:rgba(244,63,94,0.08); text-align:left;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:11.5px;">${eventSubTab === "depth" ? "極限特別作戦 最高到達深度" : "イベント累計功績Pt"}</strong>
            <span class="tag" style="background:#f43f5e; color:#fff; font-weight:900;">現在：${myRankNum}位 / ${sorted.length}人</span>
          </div>
          <div style="font-size:12px; font-weight:900; margin-bottom:7px;">
            あなた（${esc(myEvRec.name)}）：<span style="color:#e11d48;">${myValDisp}</span>
            ${!myRegistered ? `<span style="font-size:9.5px; color:var(--muted); margin-left:4px;">未登録</span>` : ""}
          </div>
          <div style="display:grid; grid-template-columns:1.25fr 1fr; gap:6px;">
            <button class="btn-xs btn-accent2" style="padding:7px;" onclick="rhubSubmitEvent()">🚀 自分の記録を登録・更新</button>
            <button class="btn-xs btn-primary" style="padding:7px;" onclick="rhubRefreshCurrent()">🔄 最新を取得</button>
          </div>
        </div>

        <div style="font-size:10px; color:var(--muted); text-align:left; margin-bottom:5px;">
          ※プレイヤー名をタップするとIDカードの確認＆フレンド申請ができます
        </div>

        <div>
          ${evLoading
            ? `<div style="padding:20px; text-align:center; font-size:11.5px; color:var(--muted);">ランキングを読み込み中……</div>`
            : renderRankingRowsHtml(sorted, myUid, r => eventSubTab === "depth"
                ? `DEPTH ${Number(r.bestDepth || 0)}${Number(r.bestTurns || 0) > 0 ? `<span style="font-size:9.5px; color:var(--muted);"> (${r.bestTurns}T)</span>` : ""}`
                : `${Number(r.eventPoints || 0).toLocaleString()} Pt`)}
        </div>

        <div style="margin-top:10px; padding-top:8px; border-top:1.5px dashed var(--border);">
          <button class="btn-xs" style="width:100%; padding:9px; font-size:11.5px; font-weight:900;" onclick="rhubOpenArchive('event')">
            📜 過去のイベントランキングを見る
          </button>
        </div>
      `;
    } else if (mainCat === "pvp") {
      // --- ⚔️ オンライン対戦ランキング ---
      const myPvpRec = window.MF_PVP_SOCIAL?.getMyPvpRecord?.() || { uid: myUid, name: getPlayerName(), rp: 1000, wins: 0, losses: 0 };
      const rawCache = window.MF_PVP_SOCIAL?.getCache?.() || [];
      const listWithMe = [...rawCache];
      if (!listWithMe.some(r => String(r.uid) === String(myPvpRec.uid))) listWithMe.push(myPvpRec);

      const sorted = listWithMe.sort((a, b) => {
        const dr = Number(b.rp || 0) - Number(a.rp || 0);
        if (dr !== 0) return dr;
        return Number(b.wins || 0) - Number(a.wins || 0);
      });
      const myRankNum = sorted.findIndex(r => String(r.uid) === String(myPvpRec.uid)) + 1;
      const myTier = window.MF_PVP_SOCIAL?.getPvpRankTier?.(myPvpRec.rp) || { icon: "🥈", name: "シルバー", color: "#94a3b8" };
      const pvpLoading = isLoading || !!window.MF_PVP_SOCIAL?.isLoading?.();

      bodyHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:10.5px; color:var(--muted); margin-bottom:7px; text-align:left;">
          <span>開催中：<strong>${esc(season.label)} 対戦ランク</strong></span>
          <button class="btn-xs btn-accent2" style="padding:4px 9px;" onclick="openOnlinePvpPage('match')">⚔️ 対戦ページへ</button>
        </div>

        <div class="card" style="padding:9px; margin-bottom:9px; border:1.5px solid ${myTier.color}; background:rgba(139,92,246,0.08); text-align:left;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:11.5px;">${myTier.icon} ${myTier.name}</strong>
            <span class="tag" style="background:${myTier.color}; color:#fff; font-weight:900;">現在：${myRankNum}位 / ${sorted.length}人</span>
          </div>
          <div style="font-size:12px; font-weight:900; margin-bottom:7px;">
            あなた（${esc(myPvpRec.name)}）：<span style="color:#7c3aed;">RP ${Number(myPvpRec.rp || 1000).toLocaleString()}</span>
            <span style="font-size:10px; color:var(--muted); margin-left:4px;">(${myPvpRec.wins}勝${myPvpRec.losses}敗)</span>
          </div>
          <div style="display:grid; grid-template-columns:1.25fr 1fr; gap:6px;">
            <button class="btn-xs btn-accent2" style="padding:7px;" onclick="rhubSubmitPvp()">🚀 自分の戦績を登録・更新</button>
            <button class="btn-xs btn-primary" style="padding:7px;" onclick="rhubRefreshCurrent()">🔄 最新を取得</button>
          </div>
        </div>

        <div style="font-size:10px; color:var(--muted); text-align:left; margin-bottom:5px;">
          ※プレイヤー名をタップするとIDカードの確認＆フレンド申請ができます
        </div>

        <div>
          ${pvpLoading
            ? `<div style="padding:20px; text-align:center; font-size:11.5px; color:var(--muted);">ランキングを読み込み中……</div>`
            : renderRankingRowsHtml(sorted, myUid, r => {
                const t = window.MF_PVP_SOCIAL?.getPvpRankTier?.(r.rp) || { icon: "⚔️" };
                return `${t.icon} RP ${Number(r.rp || 1000).toLocaleString()}<div style="font-size:9px; color:var(--muted);">${Number(r.wins || 0)}勝${Number(r.losses || 0)}敗</div>`;
              })}
        </div>

        <div style="margin-top:10px; padding-top:8px; border-top:1.5px dashed var(--border);">
          <button class="btn-xs" style="width:100%; padding:9px; font-size:11.5px; font-weight:900;" onclick="rhubOpenArchive('pvp')">
            📜 過去の対戦ランキングを見る
          </button>
        </div>
      `;
    } else {
      // --- 📜 これまでの記録 ---
      const archiveSwitchHtml = `
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:5px; margin-bottom:8px;">
          <button class="btn-xs ${archiveKind === "season" ? "btn-accent2" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="rhubSwitchArchiveKind('season')">
            🏆 総合・過去
          </button>
          <button class="btn-xs ${archiveKind === "event" ? "btn-accent2" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="rhubSwitchArchiveKind('event')">
            ❄️ イベント
          </button>
          <button class="btn-xs ${archiveKind === "pvp" ? "btn-accent2" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="rhubSwitchArchiveKind('pvp')">
            ⚔️ 対戦
          </button>
        </div>
      `;

      if (archiveKind === "season") {
        const keysAll = [...archiveSeasonKeys, "legacy"];
        const rowsRaw = archiveMap[selectedArchiveKey] || [];
        const sorted = [...rowsRaw].sort((a, b) => getScoreValue(b, seasonSubTab) - getScoreValue(a, seasonSubTab));

        bodyHtml = `
          ${archiveSwitchHtml}
          <div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:4px; margin-bottom:7px;">
            ${keysAll.map(k => `
              <button class="btn-xs ${selectedArchiveKey === k ? "btn-primary" : ""}" style="flex-shrink:0; padding:6px 9px; font-size:10.5px;" onclick="rhubSelectSeasonArchive('${k}')">
                ${formatSeasonLabel(k)}
              </button>
            `).join("")}
          </div>
          <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; margin-bottom:8px;">
            ${SEASON_TABS.map(t => `
              <button class="btn-xs ${seasonSubTab === t.id ? "btn-accent2" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="rhubSwitchSeasonSub('${t.id}')">
                ${t.label}
              </button>
            `).join("")}
          </div>
          <div>
            ${isLoading
              ? `<div style="padding:20px; text-align:center; font-size:11.5px; color:var(--muted);">過去データを読み込み中……</div>`
              : renderRankingRowsHtml(sorted, myUid, r => formatTabScore(getScoreValue(r, seasonSubTab), seasonSubTab))}
          </div>
        `;
      } else if (archiveKind === "event") {
        const rawRows = selectedEvArchiveId ? (evArchiveMap[selectedEvArchiveId] || []) : [];
        const sorted = [...rawRows].sort((a, b) => {
          if (eventSubTab === "depth") {
            const dd = Number(b.bestDepth || 0) - Number(a.bestDepth || 0);
            if (dd !== 0) return dd;
            return Number(a.bestTurns || 999) - Number(b.bestTurns || 999);
          }
          return Number(b.eventPoints || 0) - Number(a.eventPoints || 0);
        });

        bodyHtml = `
          ${archiveSwitchHtml}
          ${evArchiveKeys.length > 0 ? `
            <div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:4px; margin-bottom:7px;">
              ${evArchiveKeys.map(k => `
                <button class="btn-xs ${selectedEvArchiveId === k ? "btn-primary" : ""}" style="flex-shrink:0; padding:6px 9px; font-size:10.5px;" onclick="rhubSelectEventArchive('${k}')">
                  ${formatEventArchiveLabel(k)}
                </button>
              `).join("")}
            </div>
          ` : ""}
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
            <button class="btn-xs ${eventSubTab === "points" ? "btn-accent2" : ""}" style="padding:7px 4px; font-size:11px;" onclick="rhubSwitchEventSub('points')">✨ 累計イベントPt</button>
            <button class="btn-xs ${eventSubTab === "depth" ? "btn-accent2" : ""}" style="padding:7px 4px; font-size:11px;" onclick="rhubSwitchEventSub('depth')">🔥 極限深度</button>
          </div>
          <div>
            ${isLoading
              ? `<div style="padding:20px; text-align:center; font-size:11.5px; color:var(--muted);">過去データを読み込み中……</div>`
              : (evArchiveKeys.length === 0
                  ? `<div style="padding:22px; text-align:center; font-size:11.5px; color:var(--muted);">過去のイベントランキング記録はまだありません</div>`
                  : renderRankingRowsHtml(sorted, myUid, r => eventSubTab === "depth"
                      ? `DEPTH ${Number(r.bestDepth || 0)}`
                      : `${Number(r.eventPoints || 0).toLocaleString()} Pt`))}
          </div>
        `;
      } else {
        const rawRows = selectedPvpArchiveId ? (pvpArchiveMap[selectedPvpArchiveId] || []) : [];
        const sorted = [...rawRows].sort((a, b) => Number(b.rp || 0) - Number(a.rp || 0));

        bodyHtml = `
          ${archiveSwitchHtml}
          ${pvpArchiveKeys.length > 0 ? `
            <div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:4px; margin-bottom:7px;">
              ${pvpArchiveKeys.map(k => `
                <button class="btn-xs ${selectedPvpArchiveId === k ? "btn-primary" : ""}" style="flex-shrink:0; padding:6px 9px; font-size:10.5px;" onclick="rhubSelectPvpArchive('${k}')">
                  ${formatSeasonLabel(k)}
                </button>
              `).join("")}
            </div>
          ` : ""}
          <div>
            ${isLoading
              ? `<div style="padding:20px; text-align:center; font-size:11.5px; color:var(--muted);">過去データを読み込み中……</div>`
              : (pvpArchiveKeys.length === 0
                  ? `<div style="padding:22px; text-align:center; font-size:11.5px; color:var(--muted);">過去の対戦ランキング記録はまだありません</div>`
                  : renderRankingRowsHtml(sorted, myUid, r => `RP ${Number(r.rp || 1000).toLocaleString()}`))}
          </div>
        `;
      }
    }

    view.innerHTML = `
      <div class="card" style="padding:11px;">
        <div class="top-row" style="margin-bottom:8px;">
          <strong style="font-size:15px;">🏆 オンラインランキング</strong>
          <div style="display:flex; gap:5px;">
            <button class="btn-xs" onclick="openOnlinePvpPage('friends')">🤝 フレンド</button>
            <button class="btn-xs" onclick="switchView('home')">← 拠点</button>
          </div>
        </div>

        ${!connected ? `
          <div style="padding:7px 9px; margin-bottom:8px; border-radius:8px; background:rgba(245,158,11,0.16); border:1px solid #f59e0b; font-size:10.5px; text-align:left;">
            オンライン接続待機中です。通信状態をご確認ください。
          </div>
        ` : ""}

        ${mainTabsHtml}
        ${bodyHtml}
      </div>
    `;
  }

  function renderRankingHubIfVisible() {
    const view = document.getElementById("view-ranking-hub");
    if (view && view.classList.contains("active")) renderRankingHubPage();
  }

  async function openRankingHubPage(cat = "season", sub = null) {
    const battleView = document.getElementById("view-battle");
    const inBattle =
      (battleView && battleView.classList.contains("active")) ||
      (typeof btl !== "undefined" && btl && !btl.finished && battleView && battleView.offsetParent !== null);
    if (inBattle) {
      if (!confirm("バトルを中断してランキングページへ移動しますか？")) return;
      if (typeof btl !== "undefined" && btl) { btl.finished = true; btl.resolving = false; }
    }

    if (["season", "event", "pvp", "archive"].includes(cat)) mainCat = cat;
    if (mainCat === "season" && sub && SEASON_TABS.some(t => t.id === sub)) seasonSubTab = sub;
    if (mainCat === "event" && (sub === "points" || sub === "depth")) eventSubTab = sub;

    document.querySelectorAll(".modal-overlay.active, .modal.active").forEach(m => m.classList.remove("active"));

    if (mainCat === "season") {
      seasonUnread = false;
      if (seasonLatestSig !== "") localStorage.setItem(LS_SEASON_SEEN_PREFIX + getCurrentSeasonMeta().id, seasonLatestSig);
    } else if (mainCat === "event") {
      window.MF_EVENT_RANKING?.markEventRankingSeen?.();
    } else if (mainCat === "pvp") {
      window.MF_PVP_SOCIAL?.markPvpRankingSeen?.();
    }
    refreshAllRankingDots();

    ensureRankingHubView();
    if (typeof playSfx === "function") playSfx("switch");

    document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
    document.getElementById("view-ranking-hub")?.classList.add("active");
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) {}

    renderRankingHubPage();

    if (mainCat === "season") await fetchCurrentSeasonRanking(false, true);
    else if (mainCat === "event") await window.MF_EVENT_RANKING?.fetchEventRankingList?.(getActiveEventSafe().id, false);
    else if (mainCat === "pvp") await window.MF_PVP_SOCIAL?.fetchPvpRankingList?.(getCurrentSeasonMeta().id, false);
    else await fetchAllArchives();

    renderRankingHubIfVisible();
  }

  function injectTopbarRankingButton() {
    if (document.getElementById("btn-topbar-all-rankings")) {
      refreshAllRankingDots();
      return;
    }

    const homeBtn = document.getElementById("btn-topbar-go-home");
    const refBtn = homeBtn || Array.from(document.querySelectorAll("button")).find(b => {
      if (b.id === "btn-topbar-all-rankings") return false;
      const rect = b.getBoundingClientRect();
      if (rect.width === 0 || rect.top > 120 || rect.width > 64) return false;
      const txt = (b.textContent || "").trim();
      const oc = b.getAttribute("onclick") || "";
      return /sound|bgm|sfx|mute|notice|board|chat|bbs|camp/i.test(oc) || (txt.length > 0 && txt.length <= 3 && !/拠点|戻る|閉じる/.test(txt));
    });

    const barGroup = refBtn?.parentElement;
    if (!barGroup) return;

    const rankBtn = document.createElement("button");
    rankBtn.id = "btn-topbar-all-rankings";
    rankBtn.className = refBtn.className || "btn-xs";
    rankBtn.title = "オンラインランキング一覧";
    rankBtn.textContent = "🏆";
    rankBtn.style.cssText = "cursor:pointer;";
    rankBtn.onclick = (e) => {
      if (e) e.stopPropagation();
      openRankingHubPage("season");
    };

    if (homeBtn && homeBtn.parentElement === barGroup) homeBtn.after(rankBtn);
    else barGroup.prepend(rankBtn);
    refreshAllRankingDots();
  }

  function setDotOnBtn(btn, show, cls) {
    if (!btn) return;
    const old = btn.querySelector(`:scope > .${cls}`);
    if (!show) { if (old) old.remove(); return; }
    if (window.getComputedStyle(btn).position === "static") btn.style.position = "relative";
    if (!old) {
      const dot = document.createElement("span");
      dot.className = cls;
      dot.style.cssText = "position:absolute; top:2px; right:2px; width:9px; height:9px; border-radius:50%; background:#ff2e4c; border:1.5px solid #fff; box-shadow:0 0 6px rgba(255,46,76,0.85); pointer-events:none; z-index:30;";
      btn.appendChild(dot);
    }
  }

  function refreshAllRankingDots() {
    const anyUnread = seasonUnread || !!window.MF_EVENT_RANKING?.isUnread?.() || !!window.MF_PVP_SOCIAL?.isUnread?.();
    setDotOnBtn(document.getElementById("btn-topbar-all-rankings"), anyUnread, "sr-red-dot");

    Array.from(document.querySelectorAll("button")).forEach(btn => {
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      const isSeasonTarget =
        /switchView\(\s*['"]endgame['"]\s*\)/.test(oc) ||
        /openOnlineRankingModal/.test(oc) ||
        !!btn.closest("#btn-endgame-online-ranking") ||
        (txt.includes("極限作戦") && !btn.closest("#view-endgame"));
      if (isSeasonTarget) setDotOnBtn(btn, seasonUnread, "sr-red-dot");
    });
  }

  function recordSeasonProgress(updates) {
    const sc = ensureSeasonScoreObj();
    if (!sc) return;
    let changed = false;
    if (updates.towerFloor && Number(updates.towerFloor) > Number(sc.towerFloor || 0)) {
      sc.towerFloor = Math.floor(Number(updates.towerFloor)); changed = true;
    }
    if (updates.raidDamage && Number(updates.raidDamage) > Number(sc.raidDamage || 0)) {
      sc.raidDamage = Math.floor(Number(updates.raidDamage)); changed = true;
    }
    if (updates.abyssWave && Number(updates.abyssWave) > Number(sc.abyssWave || 0)) {
      sc.abyssWave = Math.floor(Number(updates.abyssWave)); changed = true;
    }
    if (updates.updatePower) {
      const pwr = calcCurrentPartyPower();
      if (pwr > Number(sc.partyPower || 0)) { sc.partyPower = pwr; changed = true; }
    }
    if (changed && typeof saveGame === "function") try { saveGame(); } catch (_) {}
  }

  function installHooks() {
    window.openOnlineRankingModal = (tab) => openRankingHubPage("season", tab || seasonSubTab);

    if (typeof window.switchView === "function" && !window.switchView._rhubHooked) {
      const origSw = window.switchView;
      window.switchView = function(viewName) {
        if (viewName === "ranking-hub") { openRankingHubPage(mainCat); return; }
        document.getElementById("view-ranking-hub")?.classList.remove("active");
        const r = origSw.apply(this, arguments);
        setTimeout(injectTopbarRankingButton, 35);
        return r;
      };
      window.switchView._rhubHooked = true;
    }

    if (typeof window.renderTopBar === "function" && !window.renderTopBar._rhubHooked) {
      const origTop = window.renderTopBar;
      window.renderTopBar = function() {
        const r = origTop.apply(this, arguments);
        setTimeout(injectTopbarRankingButton, 35);
        return r;
      };
      window.renderTopBar._rhubHooked = true;
    }

    if (typeof window.startTowerBattle === "function" && !window.startTowerBattle._srHooked) {
      const origTower = window.startTowerBattle;
      window.startTowerBattle = function(floorOrId) {
        lastStartedTowerFloor = (typeof floorOrId === "number" && floorOrId > 0)
          ? floorOrId
          : Math.max(1, Number(state?.endgame?.towerClearedFloor || 0) + 1);
        return origTower.apply(this, arguments);
      };
      window.startTowerBattle._srHooked = true;
    }

    if (typeof window.finishRaidBattle === "function" && !window.finishRaidBattle._srHooked) {
      const origRaid = window.finishRaidBattle;
      window.finishRaidBattle = function() {
        const dmg = (typeof btl !== "undefined" && btl) ? Number(btl.raidTotalDamage || btl.totalDamage || 0) : 0;
        const r = origRaid.apply(this, arguments);
        if (dmg > 0) recordSeasonProgress({ raidDamage: dmg, updatePower: true });
        return r;
      };
      window.finishRaidBattle._srHooked = true;
    }

    if (typeof window.finishBattle === "function" && !window.finishBattle._srHooked) {
      const origFin = window.finishBattle;
      window.finishBattle = function(isWin) {
        const bSnap = (typeof btl !== "undefined" && btl) ? {
          isTower: !!(btl.isTower || btl.opts?.isTower),
          towerFloor: Number(btl.towerFloor || btl.opts?.towerFloor || btl.opts?.floor || lastStartedTowerFloor || 0),
          isRaid: !!(btl.isRaid || btl.opts?.isRaid),
          raidDmg: Number(btl.raidTotalDamage || btl.totalDamage || 0),
          isAbyss: !!btl.isAbyssEndless,
          abyssWave: Number(btl.abyssWave || 0)
        } : null;

        const prevClearedTower = Number(state?.endgame?.towerClearedFloor || 0);
        const r = origFin.apply(this, arguments);

        if (bSnap) {
          if (bSnap.isRaid && bSnap.raidDmg > 0) recordSeasonProgress({ raidDamage: bSnap.raidDmg, updatePower: true });
          if (isWin) {
            const afterClearedTower = Number(state?.endgame?.towerClearedFloor || 0);
            const upd = { updatePower: true };
            if (bSnap.isTower || afterClearedTower > prevClearedTower) {
              upd.towerFloor = Math.max(bSnap.towerFloor, afterClearedTower > prevClearedTower ? afterClearedTower : 0);
            }
            if (bSnap.isAbyss && bSnap.abyssWave > 0) upd.abyssWave = bSnap.abyssWave;
            recordSeasonProgress(upd);
          }
        }
        lastStartedTowerFloor = 0;
        return r;
      };
      window.finishBattle._srHooked = true;
    }

    if (!window._srPollingStarted) {
      window._srPollingStarted = true;
      setTimeout(() => fetchCurrentSeasonRanking(true, false), 2000);
      setInterval(() => { if (!document.hidden) fetchCurrentSeasonRanking(true, false); }, 90000);
    }

    ensureSeasonScoreObj();
    ensureRankingHubView();
    injectTopbarRankingButton();
  }

  window.openRankingHubPage = openRankingHubPage;
  window.rhubOpenPlayerCard = (uid) => {
    if (typeof window.openPlayerIdCard === "function") {
      window.openPlayerIdCard(uid, rowLookupMap[uid] || { uid });
    }
  };
  window.rhubSwitchMain = async (cat) => {
    mainCat = cat;
    if (typeof playSfx === "function") playSfx("tap");
    if (cat === "season") {
      seasonUnread = false;
      if (seasonLatestSig !== "") localStorage.setItem(LS_SEASON_SEEN_PREFIX + getCurrentSeasonMeta().id, seasonLatestSig);
      refreshAllRankingDots();
      renderRankingHubPage();
      await fetchCurrentSeasonRanking(false, true);
    } else if (cat === "event") {
      window.MF_EVENT_RANKING?.markEventRankingSeen?.();
      renderRankingHubPage();
      await window.MF_EVENT_RANKING?.fetchEventRankingList?.(getActiveEventSafe().id, false);
    } else if (cat === "pvp") {
      window.MF_PVP_SOCIAL?.markPvpRankingSeen?.();
      renderRankingHubPage();
      await window.MF_PVP_SOCIAL?.fetchPvpRankingList?.(getCurrentSeasonMeta().id, false);
    } else {
      renderRankingHubPage();
      await fetchAllArchives();
    }
    renderRankingHubIfVisible();
  };
  window.rhubSwitchSeasonScope = async (scope) => {
    seasonScope = scope === "alltime" ? "alltime" : "season";
    playSfx?.("tap");
    renderRankingHubPage();
    if (seasonScope === "alltime" && allTimeRows.length === 0) {
      await fetchCurrentSeasonRanking(false, true);
      renderRankingHubIfVisible();
    }
  };
  window.rhubSelectSeason = (sid) => {
    selectedSeasonId = sid;
    seasonScope = "season";
    playSfx?.("tap");
    renderRankingHubPage();
  };
  window.rhubSwitchSeasonSub = (tab) => { seasonSubTab = tab; playSfx?.("tap"); renderRankingHubPage(); };
  window.rhubSwitchEventSub = (tab) => { eventSubTab = tab; playSfx?.("tap"); renderRankingHubPage(); };
  window.rhubSwitchArchiveKind = (kind) => { archiveKind = kind; playSfx?.("tap"); renderRankingHubPage(); };
  window.rhubSelectSeasonArchive = (k) => { selectedArchiveKey = k; playSfx?.("tap"); renderRankingHubPage(); };
  window.rhubSelectEventArchive = (id) => { selectedEvArchiveId = id; playSfx?.("tap"); renderRankingHubPage(); };
  window.rhubSelectPvpArchive = (id) => { selectedPvpArchiveId = id; playSfx?.("tap"); renderRankingHubPage(); };
  window.rhubOpenArchive = async (kind) => {
    mainCat = "archive";
    archiveKind = ["event", "pvp"].includes(kind) ? kind : "season";
    playSfx?.("switch");
    renderRankingHubPage();
    await fetchAllArchives();
    renderRankingHubIfVisible();
  };
  window.rhubSubmitSeason = () => submitSeasonRankingScore(false);
  window.rhubSubmitAllTime = () => submitAllTimeRankingScore(false);
  window.rhubSubmitEvent = () => window.MF_EVENT_RANKING?.submitEventRankingScore?.(false);
  window.rhubSubmitPvp = () => window.MF_PVP_SOCIAL?.submitPvpRanking?.(false);
  window.rhubRefreshCurrent = async () => {
    playSfx?.("tap");
    if (mainCat === "season") await fetchCurrentSeasonRanking(false, true);
    else if (mainCat === "event") await window.MF_EVENT_RANKING?.fetchEventRankingList?.(getActiveEventSafe().id, false);
    else if (mainCat === "pvp") await window.MF_PVP_SOCIAL?.fetchPvpRankingList?.(getCurrentSeasonMeta().id, false);
    else await fetchAllArchives();
    renderRankingHubIfVisible();
    showToast?.("🔄 最新のランキングを取得しました");
  };

  window.MF_RANKING_HUB = {
    open: openRankingHubPage,
    renderIfVisible: renderRankingHubIfVisible,
    refreshDots: refreshAllRankingDots
  };

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 400);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
