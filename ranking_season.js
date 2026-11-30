// =========================================================
// 🏆 シーズン制オンラインランキング（月次リセット・全員0スタート）
//   ＆ これまでのランキング・過去イベントアーカイブ閲覧機能
// =========================================================
(function installSeasonalRankingSystem() {
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const LS_SEASON_SEEN_PREFIX = "mf_dot_seen_season_rank_";

  const TABS = [
    { id: "tower", label: "🗼 タワー",   title: "無限の瘴霧タワー 今季最高到達階", unit: "F" },
    { id: "raid",  label: "☄️ レイド",   title: "極限レイド 今季最高ダメージ",     unit: "DMG" },
    { id: "abyss", label: "🌀 アビス",   title: "終焉アビス 今季最高WAVE",         unit: "WAVE" },
    { id: "power", label: "⚔️ 総戦力",   title: "主力小隊 今季最高戦力",           unit: "" }
  ];

  let curTab = "tower";
  let viewMode = "current"; // "current" | "archive"
  let selectedArchiveKey = "legacy"; // "legacy" | "YYYY_MM"
  let currentSeasonRows = [];
  let archiveMap = { legacy: [] }; // { legacy: [...], "2026_12": [...] }
  let archiveSeasonKeys = [];
  let isLoading = false;
  let seasonUnread = false;
  let seasonLatestSig = "";
  let lastStartedTowerFloor = 0;

  // イベント過去アーカイブ用状態
  let evArchiveOpen = false;
  let evArchiveTab = "points";
  let evArchiveMap = {};
  let evArchiveKeys = [];
  let selectedEvArchiveId = "";
  let evArchiveLoading = false;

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

  function formatShortDate(ts) {
    if (!ts) return "";
    const d = new Date(ts);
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

  // イベント周期と同期した当月シーズンID（例：2026_12）
  function getCurrentSeasonMeta() {
    let year = new Date().getFullYear();
    let month = new Date().getMonth() + 1;
    let eventTitle = "";

    try {
      const ev = typeof window.getCurrentActiveEvent === "function" ? window.getCurrentActiveEvent() : null;
      if (ev) {
        if (ev.title) eventTitle = ev.title;
        const m = String(ev.id || "").match(/(\d{4})[_-](\d{2})/);
        if (m) {
          year = Number(m[1]);
          month = Number(m[2]);
        }
      }
    } catch (_) {}

    const id = `${year}_${String(month).padStart(2, "0")}`;
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);
    const daysLeft = Math.max(0, Math.ceil((endOfMonth.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
    return {
      id,
      label: `${year}年${month}月シーズン`,
      eventTitle,
      daysLeft
    };
  }

  function formatSeasonLabel(seasonId) {
    if (seasonId === "legacy") return "👑 これまでのランキング";
    const m = String(seasonId || "").match(/(\d{4})[_-](\d{2})/);
    if (m) return `🗓️ ${m[1]}年${Number(m[2])}月シーズン`;
    return String(seasonId);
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
    if (typeof state !== "undefined" && state) {
      return Math.max(1, Number(state.pioneerLevel || state.level || state.rank || 1));
    }
    return 1;
  }

  function calcCurrentPartyPower() {
    if (typeof state === "undefined" || !state) return 0;
    const party = Array.isArray(state.party) ? state.party.filter(Boolean) : [];
    if (typeof window.calcCharPower === "function") {
      return Math.round(party.reduce((sum, id) => sum + Number(window.calcCharPower(id) || 0), 0));
    }
    return 0;
  }

  // 今シーズンの個人記録（毎月1日に全員0から開始）
  function ensureSeasonScoreObj(seasonId) {
    if (typeof state === "undefined" || !state) return null;
    const sid = seasonId || getCurrentSeasonMeta().id;
    state.seasonalRanking = state.seasonalRanking || {};
    if (!state.seasonalRanking[sid] || typeof state.seasonalRanking[sid] !== "object") {
      state.seasonalRanking[sid] = {
        towerFloor: 0,
        raidDamage: 0,
        abyssWave: 0,
        partyPower: 0
      };
    }
    return state.seasonalRanking[sid];
  }

  function buildMySeasonRecord(forSubmit = false) {
    const season = getCurrentSeasonMeta();
    const sc = ensureSeasonScoreObj(season.id) || { towerFloor: 0, raidDamage: 0, abyssWave: 0, partyPower: 0 };
    if (forSubmit) {
      // 登録時に現在の主力小隊戦力を今季記録へ反映
      const curPwr = calcCurrentPartyPower();
      if (curPwr > Number(sc.partyPower || 0)) {
        sc.partyPower = curPwr;
        if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
      }
    }
    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      towerFloor: Math.max(0, Math.floor(Number(sc.towerFloor || 0))),
      raidDamage: Math.max(0, Math.floor(Number(sc.raidDamage || 0))),
      abyssWave:  Math.max(0, Math.floor(Number(sc.abyssWave || 0))),
      partyPower: Math.max(0, Math.floor(Number(sc.partyPower || 0))),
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

  // =========================================================
  // Firebase 通信：今シーズン ＆ 過去アーカイブ
  // =========================================================
  async function fetchCurrentSeasonRanking(silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const season = getCurrentSeasonMeta();
    const myRec = buildMySeasonRecord(false);

    if (!baseUrl) {
      currentSeasonRows = [myRec];
      return currentSeasonRows;
    }

    if (!silent) isLoading = true;
    try {
      const res = await fetch(`${baseUrl}/seasonalRanking/${encodeURIComponent(season.id)}.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = (data && typeof data === "object")
        ? Object.values(data).filter(r => r && r.uid)
        : [];
      currentSeasonRows = rows;

      // 新着チェック（赤い通知ドット）
      const myUid = String(myRec.uid);
      const sig = rows
        .filter(r => String(r.uid) !== myUid)
        .map(r => `${r.uid}:${r.towerFloor || 0}:${r.raidDamage || 0}:${r.abyssWave || 0}:${r.partyPower || 0}:${r.updatedAt || 0}`)
        .sort()
        .join("|");
      seasonLatestSig = sig;

      const lsKey = LS_SEASON_SEEN_PREFIX + season.id;
      const seenSig = localStorage.getItem(lsKey);
      if (seenSig === null) {
        localStorage.setItem(lsKey, sig);
        seasonUnread = false;
      } else if (sig && sig !== seenSig) {
        seasonUnread = true;
      }
      applySeasonRankingRedDots();
      return currentSeasonRows;
    } catch (_) {
      return currentSeasonRows;
    } finally {
      isLoading = false;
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

      if (!silent) {
        if (typeof playSfx === "function") playSfx("gift");
        showToast?.(`🏆 ${season.label}のランキングへ記録を登録しました！`);
      }
      await fetchCurrentSeasonRanking(true);
      if (document.getElementById("modal-seasonal-ranking")?.classList.contains("active")) {
        renderSeasonalRankingModal();
      }
      return true;
    } catch (_) {
      if (!silent) {
        showToast?.("⚠️ 登録に失敗しました（Firebaseのルールに seasonalRanking が追加されているか確認してください）");
      }
      return false;
    }
  }

  async function fetchArchiveRankings() {
    const baseUrl = getFirebaseBaseUrl();
    const curSid = getCurrentSeasonMeta().id;
    archiveMap = { legacy: [] };
    archiveSeasonKeys = [];

    if (!baseUrl) return;
    isLoading = true;
    try {
      // 1. これまでの従来ランキング（/ranking.json）を取得
      try {
        const resLegacy = await fetch(`${baseUrl}/ranking.json?t=${Date.now()}`, { cache: "no-store" });
        if (resLegacy.ok) {
          const data = await resLegacy.json();
          if (data && typeof data === "object") {
            archiveMap.legacy = Object.values(data).filter(r => r && r.uid);
          }
        }
      } catch (_) {}

      // 2. 過去シーズン一覧（/seasonalRanking.json）を取得
      try {
        const resSeasons = await fetch(`${baseUrl}/seasonalRanking.json?t=${Date.now()}`, { cache: "no-store" });
        if (resSeasons.ok) {
          const allData = await resSeasons.json();
          if (allData && typeof allData === "object") {
            Object.keys(allData)
              .filter(k => k !== curSid && allData[k] && typeof allData[k] === "object")
              .sort()
              .reverse()
              .forEach(sid => {
                const rows = Object.values(allData[sid]).filter(r => r && r.uid);
                if (rows.length > 0) {
                  archiveMap[sid] = rows;
                  archiveSeasonKeys.push(sid);
                }
              });
          }
        }
      } catch (_) {}

      if (!archiveMap[selectedArchiveKey]) {
        selectedArchiveKey = archiveSeasonKeys.length > 0 ? archiveSeasonKeys[0] : "legacy";
      }
    } finally {
      isLoading = false;
    }
  }

  // =========================================================
  // モーダル描画：今シーズン ＆ これまでのランキング
  // =========================================================
  function ensureSeasonalRankingModal() {
    let modal = document.getElementById("modal-seasonal-ranking");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-seasonal-ranking";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1260";
      modal.onclick = () => closeSeasonalRankingModal();
      modal.innerHTML = `<div id="modal-seasonal-ranking-box" class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; overflow-y:auto;"></div>`;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function renderSeasonalRankingModal() {
    const box = document.getElementById("modal-seasonal-ranking-box");
    if (!box) return;

    const season = getCurrentSeasonMeta();
    const myRec = buildMySeasonRecord(false);
    const tabMeta = TABS.find(t => t.id === curTab) || TABS[0];
    const connected = !!getFirebaseBaseUrl();
    const medalIcon = i => i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));

    const tabsHtml = `
      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; margin-bottom:8px;">
        ${TABS.map(t => `
          <button class="btn-xs ${curTab === t.id ? "btn-primary" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="srSwitchTab('${t.id}')">
            ${t.label}
          </button>
        `).join("")}
      </div>
    `;

    if (viewMode === "archive") {
      // --- 📜 これまでのランキング（通算・過去シーズン） ---
      const archiveKeysAll = [...archiveSeasonKeys, "legacy"];
      const rowsRaw = archiveMap[selectedArchiveKey] || [];
      const sorted = [...rowsRaw].sort((a, b) => getScoreValue(b, curTab) - getScoreValue(a, curTab));

      const rowsHtml = sorted.length > 0
        ? sorted.slice(0, 50).map((r, i) => {
            const isMe = String(r.uid) === String(myRec.uid);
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
                  <div style="font-size:13px; font-weight:900; color:#d97706;">${formatTabScore(getScoreValue(r, curTab), curTab)}</div>
                  <div style="font-size:9px; color:var(--muted);">${formatShortDate(r.updatedAt)}</div>
                </div>
              </div>
            `;
          }).join("")
        : `<div style="padding:20px; font-size:11.5px; color:var(--muted);">この期間の記録はまだありません</div>`;

      box.innerHTML = `
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:14.5px;">📜 これまでのランキング</strong>
          <button class="btn-xs" onclick="closeSeasonalRankingModal()">閉じる ✕</button>
        </div>

        <button class="btn-xs btn-primary" style="width:100%; padding:7px; margin-bottom:8px; font-size:11.5px;" onclick="srBackToCurrentSeason()">
          ← ${esc(season.label)}のランキングへ戻る
        </button>

        <div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:4px; margin-bottom:7px;">
          ${archiveKeysAll.map(k => `
            <button class="btn-xs ${selectedArchiveKey === k ? "btn-accent2" : ""}" style="flex-shrink:0; padding:6px 9px; font-size:10.5px;" onclick="srSelectArchive('${k}')">
              ${formatSeasonLabel(k)}
            </button>
          `).join("")}
        </div>

        ${tabsHtml}

        <div style="font-size:11px; color:var(--muted); text-align:left; margin-bottom:6px; font-weight:800;">
          表示中：${formatSeasonLabel(selectedArchiveKey)}（${sorted.length}名）
        </div>

        <div>
          ${isLoading ? `<div style="padding:18px; font-size:11.5px; color:var(--muted);">過去データを読み込み中……</div>` : rowsHtml}
        </div>
      `;
      return;
    }

    // --- 🏆 今シーズンのランキング（全員0スタート） ---
    const listWithMe = [...currentSeasonRows];
    if (!listWithMe.some(r => String(r.uid) === String(myRec.uid))) {
      listWithMe.push(myRec);
    }
    const sorted = listWithMe.sort((a, b) => getScoreValue(b, curTab) - getScoreValue(a, curTab));
    const myIdx = sorted.findIndex(r => String(r.uid) === String(myRec.uid));
    const myRankNum = myIdx >= 0 ? myIdx + 1 : "-";
    const myRegistered = currentSeasonRows.some(r => String(r.uid) === String(myRec.uid));

    const rowsHtml = sorted.slice(0, 50).map((r, i) => {
      const isMe = String(r.uid) === String(myRec.uid);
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
            <div style="font-size:13px; font-weight:900; color:#d97706;">${formatTabScore(getScoreValue(r, curTab), curTab)}</div>
            <div style="font-size:9px; color:var(--muted);">${formatShortDate(r.updatedAt)}</div>
          </div>
        </div>
      `;
    }).join("");

    box.innerHTML = `
      <div class="top-row" style="margin-bottom:5px;">
        <strong style="font-size:14.5px;">🏆 オンライン総合ランキング</strong>
        <button class="btn-xs" onclick="closeSeasonalRankingModal()">閉じる ✕</button>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:10.5px; color:var(--muted); margin-bottom:7px; text-align:left;">
        <span>開催中：<strong>${esc(season.label)}</strong></span>
        <span class="tag" style="background:rgba(139,92,246,0.18); color:#7c3aed; font-weight:900;">毎月1日リセット・残り${season.daysLeft}日</span>
      </div>

      ${!connected ? `
        <div style="padding:7px 9px; margin-bottom:7px; border-radius:8px; background:rgba(245,158,11,0.16); border:1px solid #f59e0b; font-size:10.5px; text-align:left;">
          オンライン接続待機中です。通信状態をご確認ください。
        </div>
      ` : ""}

      ${tabsHtml}

      <div class="card" style="padding:9px; margin-bottom:9px; border:1.5px solid #10b981; background:rgba(16,185,129,0.08); text-align:left;">
        <div class="top-row" style="margin-bottom:4px;">
        <strong style="font-size:11.5px;">${tabMeta.title}</strong>
          <span class="tag" style="background:#10b981; color:#fff; font-weight:900;">現在：${myRankNum}位 / ${sorted.length}人</span>
        </div>
        <div style="font-size:12px; font-weight:900; margin-bottom:7px;">
          あなた（${esc(myRec.name)}）：<span style="color:#0d9488;">${formatTabScore(getScoreValue(myRec, curTab), curTab)}</span>
          ${!myRegistered ? `<span style="font-size:9.5px; color:var(--muted); margin-left:4px;">未登録</span>` : ""}
        </div>
        <div style="display:grid; grid-template-columns:1.25fr 1fr; gap:6px;">
          <button class="btn-xs btn-accent2" style="padding:7px;" onclick="srSubmitScore()">
            🚀 自分の記録を登録・更新
          </button>
          <button class="btn-xs btn-primary" style="padding:7px;" onclick="srRefreshCurrent()">
            🔄 最新を取得
          </button>
        </div>
      </div>

      <div style="margin-bottom:10px;">
        ${isLoading ? `<div style="padding:18px; font-size:11.5px; color:var(--muted);">ランキングを読み込み中……</div>` : rowsHtml}
      </div>

      <div style="padding-top:8px; border-top:1.5px dashed var(--border);">
        <button class="btn-xs" style="width:100%; padding:9px; font-size:11.5px; font-weight:900;" onclick="srOpenArchiveView()">
          📜 これまでのランキングを見る
        </button>
      </div>
    `;
  }

  async function openSeasonalRankingModal(defaultTab) {
    if (defaultTab && TABS.some(t => t.id === defaultTab)) curTab = defaultTab;
    viewMode = "current";
    const season = getCurrentSeasonMeta();

    // 旧モーダルが開いていれば閉じる
    document.getElementById("modal-online-ranking")?.classList.remove("active");

    seasonUnread = false;
    if (seasonLatestSig !== "") {
      localStorage.setItem(LS_SEASON_SEEN_PREFIX + season.id, seasonLatestSig);
    }
    applySeasonRankingRedDots();

    const modal = ensureSeasonalRankingModal();
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("switch");
    renderSeasonalRankingModal();

    await fetchCurrentSeasonRanking(false);
    renderSeasonalRankingModal();
  }

  function closeSeasonalRankingModal() {
    document.getElementById("modal-seasonal-ranking")?.classList.remove("active");
  }

  async function srOpenArchiveView() {
    viewMode = "archive";
    if (typeof playSfx === "function") playSfx("switch");
    renderSeasonalRankingModal();
    await fetchArchiveRankings();
    renderSeasonalRankingModal();
  }

  function srBackToCurrentSeason() {
    viewMode = "current";
    if (typeof playSfx === "function") playSfx("tap");
    renderSeasonalRankingModal();
  }

  function srSelectArchive(key) {
    selectedArchiveKey = key;
    if (typeof playSfx === "function") playSfx("tap");
    renderSeasonalRankingModal();
  }

  function srSwitchTab(tabId) {
    curTab = tabId;
    if (typeof playSfx === "function") playSfx("tap");
    renderSeasonalRankingModal();
  }

  async function srRefreshCurrent() {
    if (typeof playSfx === "function") playSfx("tap");
    await fetchCurrentSeasonRanking(false);
    renderSeasonalRankingModal();
    showToast?.("🔄 最新のランキングを取得しました");
  }

  function applySeasonRankingRedDots() {
    const allButtons = Array.from(document.querySelectorAll("button"));
    allButtons.forEach(btn => {
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      const isTarget =
        /switchView\(\s*['"]endgame['"]\s*\)/.test(oc) ||
        /openOnlineRankingModal/.test(oc) ||
        !!btn.closest("#btn-endgame-online-ranking") ||
        (txt.includes("極限作戦") && !btn.closest("#view-endgame"));
      if (!isTarget) return;

      const old = btn.querySelector(":scope > .sr-red-dot");
      if (!seasonUnread) { if (old) old.remove(); return; }
      if (window.getComputedStyle(btn).position === "static") btn.style.position = "relative";
      if (!old) {
        const dot = document.createElement("span");
        dot.className = "sr-red-dot";
        dot.style.cssText = "position:absolute; top:2px; right:2px; width:9px; height:9px; border-radius:50%; background:#ff2e4c; border:1.5px solid #fff; box-shadow:0 0 6px rgba(255,46,76,0.85); pointer-events:none; z-index:30;";
        btn.appendChild(dot);
      }
    });
  }

  // =========================================================
  // イベントランキング下部に「📜 過去のイベントランキングを見る」ボタンを統合
  // =========================================================
  function getActiveEventIdSafe() {
    try {
      const ev = typeof window.getCurrentActiveEvent === "function" ? window.getCurrentActiveEvent() : null;
      if (ev && ev.id) return ev.id;
    } catch (_) {}
    return `ev_${getCurrentSeasonMeta().id}`;
  }

  function injectEventArchiveButton() {
    const box = document.getElementById("modal-event-ranking-box");
    if (!box || evArchiveOpen) return;
    if (box.querySelector("#btn-open-event-archive")) return;

    const wrap = document.createElement("div");
    wrap.style.cssText = "margin-top:10px; padding-top:8px; border-top:1.5px dashed var(--border);";
    wrap.innerHTML = `
      <button id="btn-open-event-archive" class="btn-xs" style="width:100%; padding:9px; font-size:11.5px; font-weight:900;" onclick="srOpenEventArchive()">
        📜 過去のイベントランキングを見る
      </button>
    `;
    box.appendChild(wrap);
  }

  async function srOpenEventArchive() {
    evArchiveOpen = true;
    evArchiveLoading = true;
    if (typeof playSfx === "function") playSfx("switch");
    renderEventArchiveContent();

    const baseUrl = getFirebaseBaseUrl();
    const curEvId = getActiveEventIdSafe();
    evArchiveMap = {};
    evArchiveKeys = [];

    if (baseUrl) {
      try {
        const res = await fetch(`${baseUrl}/eventRanking.json?t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const allData = await res.json();
          if (allData && typeof allData === "object") {
            Object.keys(allData)
              .filter(k => k !== curEvId && allData[k] && typeof allData[k] === "object")
              .sort()
              .reverse()
              .forEach(evId => {
                const rows = Object.values(allData[evId]).filter(r => r && r.uid);
                if (rows.length > 0) {
                  evArchiveMap[evId] = rows;
                  evArchiveKeys.push(evId);
                }
              });
          }
        }
      } catch (_) {}
    }

    selectedEvArchiveId = evArchiveKeys[0] || "";
    evArchiveLoading = false;
    renderEventArchiveContent();
  }

  function srCloseEventArchiveToCurrent() {
    evArchiveOpen = false;
    if (typeof window.openEventRankingModal === "function") {
      window.openEventRankingModal(evArchiveTab);
    }
  }

  function srSelectEventArchive(evId) {
    selectedEvArchiveId = evId;
    if (typeof playSfx === "function") playSfx("tap");
    renderEventArchiveContent();
  }

  function srSwitchEventArchiveTab(tab) {
    evArchiveTab = tab === "depth" ? "depth" : "points";
    if (typeof playSfx === "function") playSfx("tap");
    renderEventArchiveContent();
  }

  function renderEventArchiveContent() {
    const box = document.getElementById("modal-event-ranking-box");
    if (!box) return;
    const myUid = getOrCreateUid();
    const medalIcon = i => i === 0 ? "🥇" : (i === 1 ? "🥈" : (i === 2 ? "🥉" : `#${i + 1}`));

    const rawRows = selectedEvArchiveId ? (evArchiveMap[selectedEvArchiveId] || []) : [];
    const sorted = [...rawRows].sort((a, b) => {
      if (evArchiveTab === "depth") {
        const dd = Number(b.bestDepth || 0) - Number(a.bestDepth || 0);
        if (dd !== 0) return dd;
        return Number(a.bestTurns || 999) - Number(b.bestTurns || 999);
      }
      return Number(b.eventPoints || 0) - Number(a.eventPoints || 0);
    });

    const rowsHtml = sorted.length > 0
      ? sorted.slice(0, 50).map((r, i) => {
          const isMe = String(r.uid) === String(myUid);
          const valDisp = evArchiveTab === "depth"
            ? `DEPTH ${Number(r.bestDepth || 0)}${Number(r.bestTurns || 0) > 0 ? `<span style="font-size:9.5px; color:var(--muted);"> (${r.bestTurns}T)</span>` : ""}`
            : `${Number(r.eventPoints || 0).toLocaleString()} Pt`;
          return `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 9px; margin-bottom:6px; border-radius:10px; border:1.5px solid ${isMe ? "#10b981" : "var(--border)"}; background:${isMe ? "rgba(16,185,129,0.12)" : "var(--surface-sub)"}; text-align:left;">
              <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                <span style="font-size:${i < 3 ? "16px" : "12px"}; font-weight:900; width:26px; text-align:center; flex-shrink:0;">${medalIcon(i)}</span>
                <div style="min-width:0;">
                  <div style="font-size:12px; font-weight:900;">${esc(r.name || "隊長")}${isMe ? ` <span class="tag" style="background:#10b981; color:#fff; font-size:9px;">YOU</span>` : ""}</div>
                  <div style="font-size:9.5px; color:var(--muted);">開拓Lv.${Number(r.pioneerLv || 1)} ｜ ${esc(r.title || "")}</div>
                </div>
              </div>
              <div style="text-align:right; flex-shrink:0;">
                <div style="font-size:13px; font-weight:900; color:#d97706;">${valDisp}</div>
                <div style="font-size:9px; color:var(--muted);">${formatShortDate(r.updatedAt)}</div>
              </div>
            </div>
          `;
        }).join("")
      : `<div style="padding:20px; font-size:11.5px; color:var(--muted);">過去のイベントランキング記録はまだありません</div>`;

    box.innerHTML = `
      <div class="top-row" style="margin-bottom:6px;">
        <strong style="font-size:14.5px;">📜 過去のイベントランキング</strong>
        <button class="btn-xs" onclick="closeEventRankingModal()">閉じる ✕</button>
      </div>

      <button class="btn-xs btn-primary" style="width:100%; padding:7px; margin-bottom:8px; font-size:11.5px;" onclick="srCloseEventArchiveToCurrent()">
        ← 開催中イベントのランキングへ戻る
      </button>

      ${evArchiveKeys.length > 0 ? `
        <div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:4px; margin-bottom:7px;">
          ${evArchiveKeys.map(k => `
            <button class="btn-xs ${selectedEvArchiveId === k ? "btn-accent2" : ""}" style="flex-shrink:0; padding:6px 9px; font-size:10.5px;" onclick="srSelectEventArchive('${k}')">
              ${formatEventArchiveLabel(k)}
            </button>
          `).join("")}
        </div>
      ` : ""}

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:8px;">
        <button class="btn-xs ${evArchiveTab === "points" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11.5px;" onclick="srSwitchEventArchiveTab('points')">
          ✨ 累計イベントPt
        </button>
        <button class="btn-xs ${evArchiveTab === "depth" ? "btn-primary" : ""}" style="padding:7px 4px; font-size:11.5px;" onclick="srSwitchEventArchiveTab('depth')">
          🔥 極限深度
        </button>
      </div>

      <div>
        ${evArchiveLoading ? `<div style="padding:18px; font-size:11.5px; color:var(--muted);">過去データを読み込み中……</div>` : rowsHtml}
      </div>
    `;
  }

  // =========================================================
  // 今シーズンのスコア自動計測フック（全員0から計測・累計記録は保護）
  // =========================================================
  function recordSeasonProgress(updates) {
    const sc = ensureSeasonScoreObj();
    if (!sc) return;
    let changed = false;

    if (updates.towerFloor && Number(updates.towerFloor) > Number(sc.towerFloor || 0)) {
      sc.towerFloor = Math.floor(Number(updates.towerFloor));
      changed = true;
    }
    if (updates.raidDamage && Number(updates.raidDamage) > Number(sc.raidDamage || 0)) {
      sc.raidDamage = Math.floor(Number(updates.raidDamage));
      changed = true;
    }
    if (updates.abyssWave && Number(updates.abyssWave) > Number(sc.abyssWave || 0)) {
      sc.abyssWave = Math.floor(Number(updates.abyssWave));
      changed = true;
    }
    if (updates.updatePower) {
      const pwr = calcCurrentPartyPower();
      if (pwr > Number(sc.partyPower || 0)) {
        sc.partyPower = pwr;
        changed = true;
      }
    }

    if (changed && typeof saveGame === "function") {
      try { saveGame(); } catch (_) {}
    }
  }

  function installSeasonRankingHooks() {
    // 1. 既存の openOnlineRankingModal をシーズン制モーダルへ置き換え
    window.openOnlineRankingModal = openSeasonalRankingModal;

    // 2. タワー出撃階層を記録
    if (typeof window.startTowerBattle === "function" && !window.startTowerBattle._srHooked) {
      const origTower = window.startTowerBattle;
      window.startTowerBattle = function(floorOrId) {
        if (typeof floorOrId === "number" && floorOrId > 0) {
          lastStartedTowerFloor = floorOrId;
        } else {
          lastStartedTowerFloor = Math.max(1, Number(state?.endgame?.towerClearedFloor || 0) + 1);
        }
        return origTower.apply(this, arguments);
      };
      window.startTowerBattle._srHooked = true;
    }

    // 3. レイド終了時に今季最高ダメージを記録
    if (typeof window.finishRaidBattle === "function" && !window.finishRaidBattle._srHooked) {
      const origRaid = window.finishRaidBattle;
      window.finishRaidBattle = function() {
        const dmg = (typeof btl !== "undefined" && btl)
          ? Number(btl.raidTotalDamage || btl.totalDamage || 0)
          : 0;
        const r = origRaid.apply(this, arguments);
        if (dmg > 0) {
          recordSeasonProgress({ raidDamage: dmg, updatePower: true });
        }
        return r;
      };
      window.finishRaidBattle._srHooked = true;
    }

    // 4. バトル終了時にタワー階層・アビスWAVE・レイド・今季戦力を記録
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
          if (bSnap.isRaid && bSnap.raidDmg > 0) {
            recordSeasonProgress({ raidDamage: bSnap.raidDmg, updatePower: true });
          }
          if (isWin) {
            const afterClearedTower = Number(state?.endgame?.towerClearedFloor || 0);
            const upd = { updatePower: true };
            if (bSnap.isTower || afterClearedTower > prevClearedTower) {
              upd.towerFloor = Math.max(bSnap.towerFloor, afterClearedTower > prevClearedTower ? afterClearedTower : 0);
            }
            if (bSnap.isAbyss && bSnap.abyssWave > 0) {
              upd.abyssWave = bSnap.abyssWave;
            }
            recordSeasonProgress(upd);
          }
        }
        lastStartedTowerFloor = 0;
        return r;
      };
      window.finishBattle._srHooked = true;
    }

    // 5. イベントランキングモーダルへ「過去イベント」ボタンを自動挿入
    if (typeof window.openEventRankingModal === "function" && !window.openEventRankingModal._srEvHooked) {
      const origEvOpen = window.openEventRankingModal;
      window.openEventRankingModal = async function() {
        evArchiveOpen = false;
        const r = await origEvOpen.apply(this, arguments);
        setTimeout(injectEventArchiveButton, 30);
        setTimeout(injectEventArchiveButton, 250);
        return r;
      };
      window.openEventRankingModal._srEvHooked = true;
    }

    if (typeof window.closeEventRankingModal === "function" && !window.closeEventRankingModal._srEvCloseHooked) {
      const origEvClose = window.closeEventRankingModal;
      window.closeEventRankingModal = function() {
        evArchiveOpen = false;
        return origEvClose.apply(this, arguments);
      };
      window.closeEventRankingModal._srEvCloseHooked = true;
    }

    // イベントモーダル内の再描画（タブ切替・更新時）にもボタンを維持
    if (!document._srEvObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        const modal = document.getElementById("modal-event-ranking");
        if (modal && modal.classList.contains("active") && !evArchiveOpen) {
          injectEventArchiveButton();
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
      document._srEvObs = obs;
    }

    if (!window._srPollingStarted) {
      window._srPollingStarted = true;
      setTimeout(() => fetchCurrentSeasonRanking(true), 2000);
      setInterval(() => {
        if (!document.hidden) fetchCurrentSeasonRanking(true);
      }, 90000);
    }

    ensureSeasonScoreObj();
    applySeasonRankingRedDots();
  }

  window.closeSeasonalRankingModal = closeSeasonalRankingModal;
  window.srSwitchTab = srSwitchTab;
  window.srSubmitScore = () => submitSeasonRankingScore(false);
  window.srRefreshCurrent = srRefreshCurrent;
  window.srOpenArchiveView = srOpenArchiveView;
  window.srBackToCurrentSeason = srBackToCurrentSeason;
  window.srSelectArchive = srSelectArchive;
  window.srOpenEventArchive = srOpenEventArchive;
  window.srCloseEventArchiveToCurrent = srCloseEventArchiveToCurrent;
  window.srSelectEventArchive = srSelectEventArchive;
  window.srSwitchEventArchiveTab = srSwitchEventArchiveTab;

  const boot = () => {
    installSeasonRankingHooks();
    setTimeout(installSeasonRankingHooks, 400);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
