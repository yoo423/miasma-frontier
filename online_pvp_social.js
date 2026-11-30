// =========================================================
// ⚔️ オンライン対戦（ランク戦・ルーム戦・フレンド招待）
// 🪪 公開IDカード＆フレンド申請システム
// 🃏 対戦ページ内デッキ＆小隊編成エディタ
// =========================================================
(function installOnlinePvpAndSocial() {
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const LS_PVP_SEEN_PREFIX = "mf_dot_seen_pvp_rank_";

  const BASE_HP = 10000;
  const BASE_ATK = 1000;
  const BASE_DEF = 500;
  const TURN_LIMIT_SEC = 45;

  const RANK_TIERS = [
    { min: 2000, name: "グランドマスター", icon: "👑", color: "#f43f5e" },
    { min: 1750, name: "マスター",         icon: "🌌", color: "#a855f7" },
    { min: 1500, name: "ダイヤ",           icon: "💎", color: "#38bdf8" },
    { min: 1300, name: "プラチナ",         icon: "💠", color: "#14b8a6" },
    { min: 1150, name: "ゴールド",         icon: "🥇", color: "#f59e0b" },
    { min: 1000, name: "シルバー",         icon: "🥈", color: "#94a3b8" },
    { min: 0,    name: "ブロンズ",         icon: "🥉", color: "#b45309" }
  ];

  const ELEM_META = {
    fire:  { icon: "🔥", name: "炎" },
    ice:   { icon: "❄️", name: "氷" },
    water: { icon: "💧", name: "水" },
    bolt:  { icon: "⚡", name: "雷" },
    wind:  { icon: "🌪️", name: "風" },
    earth: { icon: "🪨", name: "岩" }
  };

  // UI・通信状態
  let pvpLobbyTab = "match"; // "match" | "deck" | "friends"
  let roomRuleChoice = "standard"; // "standard" | "flat"
  let joinRoomInput = "";
  let deckEditorMode = "tactic"; // "tactic" | "party"

  // ソーシャルキャッシュ
  let friendsMap = {};       // { uid: { uid, name, since } }
  let incomingReqs = {};     // { fromUid: { fromUid, fromName, title, pioneerLv, createdAt } }
  let outgoingReqUids = new Set();
  let incomingInvites = {};  // { inviteId: { inviteId, fromUid, fromName, roomId, ruleMode, createdAt } }
  let profileCache = {};     // { uid: profileObj }

  // 対戦ランキングキャッシュ
  let pvpRankCache = [];
  let pvpRankLoading = false;
  let pvpRankUnread = false;
  let pvpRankLatestSig = "";

  // マッチング・リアルタイム対戦状態
  let matchmakingTimer = null;
  let matchmakingStartedAt = 0;
  let isMatching = false;

  let activeRoomId = null;
  let activeRole = null; // "host" | "guest" | "ai_local"
  let activeRoomData = null;
  let roomPollTimer = null;
  let selectedQueueIndices = [];
  let useExThisTurn = false;
  let hasSubmittedTurn = -1;
  let localAiMatch = null;
  let isResolvingTurn = false;
  let matchResultRecordedRoomId = null;

  // =========================================================
  // 基本ユーティリティ
  // =========================================================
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

  function getFirebaseBaseUrl() {
    const raw = window.MF_FIREBASE_DB_URL || localStorage.getItem(LS_CACHED_URL) || "";
    const clean = String(raw).trim().replace(/\/+$/, "");
    if (clean.startsWith("https://") && (clean.includes("firebasedatabase.app") || clean.includes("firebaseio.com"))) {
      return clean;
    }
    return "";
  }

  function getCurrentSeasonId() {
    let year = new Date().getFullYear();
    let month = new Date().getMonth() + 1;
    try {
      const ev = typeof window.getCurrentActiveEvent === "function" ? window.getCurrentActiveEvent() : null;
      const m = String(ev?.id || "").match(/(\d{4})[_-](\d{2})/);
      if (m) { year = Number(m[1]); month = Number(m[2]); }
    } catch (_) {}
    return `${year}_${String(month).padStart(2, "0")}`;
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

  function calcPartyPowerSafe() {
    if (typeof state === "undefined" || !state) return 0;
    const party = Array.isArray(state.party) ? state.party.filter(Boolean) : [];
    if (typeof window.calcCharPower === "function") {
      return Math.round(party.reduce((sum, id) => sum + Number(window.calcCharPower(id) || 0), 0));
    }
    return party.length * 1000;
  }

  function getPvpRankTier(rp) {
    const val = Number(rp ?? 1000);
    return RANK_TIERS.find(t => val >= t.min) || RANK_TIERS[RANK_TIERS.length - 1];
  }

  function ensurePvpSave() {
    if (typeof state === "undefined" || !state) return null;
    const sid = getCurrentSeasonId();
    state.onlinePvp = state.onlinePvp || {};
    if (!state.onlinePvp.comment) state.onlinePvp.comment = "よろしくお願いします！";
    state.onlinePvp.seasons = state.onlinePvp.seasons || {};
    if (!state.onlinePvp.seasons[sid]) {
      state.onlinePvp.seasons[sid] = { rp: 1000, wins: 0, losses: 0, streak: 0, maxRp: 1000 };
    }
    return state.onlinePvp.seasons[sid];
  }

  function getMyPvpRecord() {
    const sc = ensurePvpSave() || { rp: 1000, wins: 0, losses: 0, streak: 0, maxRp: 1000 };
    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      rp: Math.max(0, Math.floor(Number(sc.rp ?? 1000))),
      wins: Math.max(0, Math.floor(Number(sc.wins || 0))),
      losses: Math.max(0, Math.floor(Number(sc.losses || 0))),
      maxRp: Math.max(1000, Math.floor(Number(sc.maxRp || sc.rp || 1000))),
      partyPower: calcPartyPowerSafe(),
      updatedAt: Date.now()
    };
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
    let s = hashSeed(seedStr);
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

  // =========================================================
  // PART 1: 🪪 公開IDカードプロフィール同期 ＆ フレンド機能
  // =========================================================
  function buildMyProfilePayload() {
    const partyIds = Array.isArray(state?.party) ? state.party.filter(Boolean).slice(0, 4) : [];
    const chars = window.MF_DATA?.CHARACTERS || {};
    const partySummary = partyIds.map(id => {
      const ch = chars[id] || {};
      const lv = Math.max(1, Number(state?.charLevels?.[id] || 1), Number(state?.uncapped?.charLevels?.[id] || 1));
      const dupe = Math.max(0, Number(state?.charDupes?.[id] || 0), Number(state?.uncapped?.charDupes?.[id] || 0));
      return { id, name: ch.name || id, emoji: ch.emoji || "⭐", lv, dupe };
    });

    const leadCharId = state?.homeCharId || state?.favoriteCharId || partyIds[0] || "lunaria";
    const pvpRec = getMyPvpRecord();
    const eg = state?.endgame || {};

    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      comment: String(state?.onlinePvp?.comment || state?.idCardComment || "よろしくお願いします！").slice(0, 60),
      leadCharId,
      party: partySummary,
      partyPower: calcPartyPowerSafe(),
      pvpRp: pvpRec.rp,
      pvpWins: pvpRec.wins,
      pvpLosses: pvpRec.losses,
      towerBest: Math.max(Number(eg.towerClearedFloor || 0), Number(state?.towerClearedFloor || 0)),
      raidBest: Math.max(Number(eg.raidBestScore || 0), Number(eg.raidBest || 0), Number(state?.raidBestScore || 0)),
      abyssBest: Number(state?.endgameInf?.abyssBestWave || 0),
      updatedAt: Date.now()
    };
  }

  async function publishMyProfile() {
    const baseUrl = getFirebaseBaseUrl();
    const uid = getOrCreateUid();
    if (!baseUrl || !uid) return;
    const payload = buildMyProfilePayload();
    profileCache[uid] = payload;
    try {
      await fetch(`${baseUrl}/profiles/${encodeURIComponent(uid)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    } catch (_) {}
  }

  async function fetchPlayerProfile(uid) {
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl || !uid) return null;
    try {
      const res = await fetch(`${baseUrl}/profiles/${encodeURIComponent(uid)}.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && typeof data === "object" && data.uid) {
        profileCache[uid] = data;
        return data;
      }
    } catch (_) {}
    return null;
  }

  async function pollSocialData() {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid) return;

    try {
      const [frRes, reqRes, invRes] = await Promise.all([
        fetch(`${baseUrl}/friends/${encodeURIComponent(myUid)}.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null),
        fetch(`${baseUrl}/friendRequests/${encodeURIComponent(myUid)}.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null),
        fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}.json?t=${Date.now()}`, { cache: "no-store" }).catch(() => null)
      ]);

      if (frRes && frRes.ok) {
        const d = await frRes.json();
        friendsMap = (d && typeof d === "object") ? d : {};
      }
      if (reqRes && reqRes.ok) {
        const d = await reqRes.json();
        incomingReqs = (d && typeof d === "object") ? d : {};
      }
      if (invRes && invRes.ok) {
        const d = await invRes.json();
        const now = Date.now();
        const fresh = {};
        if (d && typeof d === "object") {
          Object.entries(d).forEach(([k, v]) => {
            if (v && v.roomId && (now - Number(v.createdAt || 0)) < 10 * 60 * 1000) {
              fresh[k] = { ...v, inviteId: k };
            }
          });
        }
        incomingInvites = fresh;
      }
      refreshSocialDots();
      renderPvpPageIfVisible();
    } catch (_) {}
  }

  async function sendFriendRequest(targetUid, targetName) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid || !targetUid || targetUid === myUid) return;
    if (friendsMap[targetUid]) {
      showToast?.("すでにフレンドです");
      return;
    }

    const reqPayload = {
      fromUid: myUid,
      fromName: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      partyPower: calcPartyPowerSafe(),
      createdAt: Date.now()
    };

    try {
      const res = await fetch(`${baseUrl}/friendRequests/${encodeURIComponent(targetUid)}/${encodeURIComponent(myUid)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reqPayload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      outgoingReqUids.add(targetUid);
      publishMyProfile();
      if (typeof playSfx === "function") playSfx("gift");
      showToast?.(`🤝 ${targetName || "隊長"} へフレンド申請を送りました！`);
      renderIdCardModal(targetUid, profileCache[targetUid]);
    } catch (_) {
      showToast?.("⚠️ フレンド申請に失敗しました（Firebaseのルール更新をご確認ください）");
    }
  }

  async function acceptFriendRequest(fromUid) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    const req = incomingReqs[fromUid];
    if (!baseUrl || !myUid || !fromUid) return;

    const myInfo = { uid: myUid, name: getPlayerName(), title: getPlayerTitle(), pioneerLv: getPlayerLevel(), since: Date.now() };
    const peerInfo = {
      uid: fromUid,
      name: req?.fromName || profileCache[fromUid]?.name || "隊長",
      title: req?.title || profileCache[fromUid]?.title || "",
      pioneerLv: Number(req?.pioneerLv || profileCache[fromUid]?.pioneerLv || 1),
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

      friendsMap[fromUid] = peerInfo;
      delete incomingReqs[fromUid];
      if (typeof playSfx === "function") playSfx("win");
      showToast?.(`🎉 ${peerInfo.name} とフレンドになりました！`);
      refreshSocialDots();
      renderPvpPageIfVisible();
      if (document.getElementById("modal-player-idcard")?.classList.contains("active")) {
        renderIdCardModal(fromUid, profileCache[fromUid]);
      }
    } catch (_) {
      showToast?.("⚠️ 承認に失敗しました");
    }
  }

  async function declineFriendRequest(fromUid) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid || !fromUid) return;
    try {
      await fetch(`${baseUrl}/friendRequests/${encodeURIComponent(myUid)}/${encodeURIComponent(fromUid)}.json`, { method: "DELETE" });
      delete incomingReqs[fromUid];
      refreshSocialDots();
      renderPvpPageIfVisible();
      showToast?.("フレンド申請を辞退しました");
    } catch (_) {}
  }

  async function removeFriend(friendUid) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid || !friendUid) return;
    if (!confirm("この隊長をフレンドから解除しますか？")) return;
    try {
      await Promise.all([
        fetch(`${baseUrl}/friends/${encodeURIComponent(myUid)}/${encodeURIComponent(friendUid)}.json`, { method: "DELETE" }),
        fetch(`${baseUrl}/friends/${encodeURIComponent(friendUid)}/${encodeURIComponent(myUid)}.json`, { method: "DELETE" })
      ]);
      delete friendsMap[friendUid];
      showToast?.("フレンドを解除しました");
      renderPvpPageIfVisible();
      if (document.getElementById("modal-player-idcard")?.classList.contains("active")) {
        renderIdCardModal(friendUid, profileCache[friendUid]);
      }
    } catch (_) {}
  }

  // =========================================================
  // 🪪 公開IDカードモーダル（ランキングの名前タップで起動）
  // =========================================================
  function ensureIdCardModal() {
    let modal = document.getElementById("modal-player-idcard");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-player-idcard";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1350";
      modal.onclick = () => modal.classList.remove("active");
      modal.innerHTML = `<div id="modal-player-idcard-box" class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; overflow-y:auto;"></div>`;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function renderCharMiniPortrait(charId) {
    const ch = window.MF_DATA?.CHARACTERS?.[charId];
    if (ch && window.MF_SPRITES?.portraitHTML) {
      return `<div style="width:66px; height:66px; border-radius:12px; overflow:hidden; border:2px solid #38bdf8; flex-shrink:0;">${window.MF_SPRITES.portraitHTML(ch, "mini")}</div>`;
    }
    const emoji = ch?.emoji || "🧑‍✈️";
    return `<div style="width:66px; height:66px; border-radius:12px; border:2px solid #38bdf8; background:var(--surface-sub); display:flex; align-items:center; justify-content:center; font-size:28px; flex-shrink:0;">${emoji}</div>`;
  }

  function renderIdCardModal(uid, data) {
    const box = document.getElementById("modal-player-idcard-box");
    if (!box) return;

    const myUid = getOrCreateUid();
    const isMe = String(uid) === String(myUid);
    const prof = isMe ? buildMyProfilePayload() : (data || { uid, name: "隊長" });
    const tier = getPvpRankTier(prof.pvpRp ?? prof.rp ?? 1000);
    const rpVal = Number(prof.pvpRp ?? prof.rp ?? 1000);
    const wins = Number(prof.pvpWins ?? prof.wins ?? 0);
    const losses = Number(prof.pvpLosses ?? prof.losses ?? 0);
    const totalMatches = wins + losses;
    const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

    const isFriend = !!friendsMap[uid];
    const hasIncoming = !!incomingReqs[uid];
    const hasOutgoing = outgoingReqUids.has(uid);

    const partyHtml = Array.isArray(prof.party) && prof.party.length > 0
      ? `
        <div style="margin-bottom:9px;">
          <div style="font-size:10px; color:var(--muted); font-weight:800; margin-bottom:4px;">主力小隊編成</div>
          <div style="display:grid; grid-template-columns:repeat(${Math.min(4, prof.party.length)}, 1fr); gap:4px;">
            ${prof.party.map(m => `
              <div style="background:var(--surface-sub); border:1px solid var(--border); border-radius:8px; padding:5px 3px; text-align:center;">
                <div style="font-size:14px;">${esc(m.emoji || "⭐")}</div>
                <div style="font-size:9.5px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(m.name || m.id)}</div>
                <div style="font-size:8.5px; color:var(--muted);">Lv.${Number(m.lv || 1)}${Number(m.dupe || 0) > 0 ? ` +${m.dupe}` : ""}</div>
              </div>
            `).join("")}
          </div>
        </div>
      `
      : "";

    let actionsHtml = "";
    if (isMe) {
      actionsHtml = `
        <button class="btn-xs btn-primary" style="width:100%; padding:9px; font-size:11.5px;" onclick="pvpEditMyComment()">
          ✏️ ひとことコメント編集＆プロフィール同期
        </button>
      `;
    } else if (isFriend) {
      actionsHtml = `
        <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:6px;">
          <button class="btn-xs btn-accent2" style="padding:9px; font-size:12px;" onclick="pvpInviteFriendDirect('${escAttr(uid)}', '${escAttr(prof.name)}')">
            ⚔️ 対戦に招待する
          </button>
          <button class="btn-xs" style="padding:9px; font-size:11px;" onclick="pvpRemoveFriend('${escAttr(uid)}')">
            フレンド解除
          </button>
        </div>
      `;
    } else if (hasIncoming) {
      actionsHtml = `
        <div style="display:grid; grid-template-columns:1.3fr 1fr; gap:6px;">
          <button class="btn-xs btn-accent2" style="padding:9px; font-size:12px;" onclick="pvpAcceptFriend('${escAttr(uid)}')">
            ✅ フレンド申請を承認
          </button>
          <button class="btn-xs" style="padding:9px; font-size:11px;" onclick="pvpDeclineFriend('${escAttr(uid)}')">
            辞退する
          </button>
        </div>
      `;
    } else if (hasOutgoing) {
      actionsHtml = `
        <button class="btn-xs" style="width:100%; padding:9px; font-size:11.5px;" disabled>
          ⏳ フレンド申請を送信済み
        </button>
      `;
    } else {
      actionsHtml = `
        <button class="btn-xs btn-accent2" style="width:100%; padding:10px; font-size:12.5px;" onclick="pvpSendFriendReq('${escAttr(uid)}', '${escAttr(prof.name)}')">
          🤝 フレンド申請を送る
        </button>
      `;
    }

    box.innerHTML = `
      <div class="top-row" style="margin-bottom:8px;">
        <strong style="font-size:14.5px;">🪪 指揮官IDカード</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-player-idcard').classList.remove('active')">閉じる ✕</button>
      </div>

      <div style="padding:11px; border-radius:12px; border:2px solid ${tier.color}; background:linear-gradient(145deg, rgba(56,189,248,0.12), rgba(139,92,246,0.12)); text-align:left; margin-bottom:10px;">
        <div style="display:flex; gap:10px; align-items:center; margin-bottom:9px;">
          ${renderCharMiniPortrait(prof.leadCharId)}
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap; margin-bottom:2px;">
              <strong style="font-size:15px;">${esc(prof.name || "隊長")}</strong>
              <span class="tag" style="background:#0ea5e9; color:#fff; font-weight:900; font-size:9.5px;">開拓Lv.${Number(prof.pioneerLv || 1)}</span>
              ${isFriend ? `<span class="tag" style="background:#10b981; color:#fff; font-size:9px;">フレンド</span>` : ""}
            </div>
            <div style="font-size:10.5px; color:var(--muted); font-weight:800; margin-bottom:4px;">🏅 ${esc(prof.title || "第7小隊・新任隊長")}</div>
            <div style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:999px; background:${tier.color}; color:#fff; font-size:10px; font-weight:900;">
              ${tier.icon} ${tier.name}（RP ${rpVal}）
            </div>
          </div>
        </div>

        <div style="font-size:11px; padding:6px 8px; border-radius:8px; background:var(--surface); border:1px solid var(--border); margin-bottom:9px;">
          💬 ${esc(prof.comment || "よろしくお願いします！")}
        </div>

        ${partyHtml}

        <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:5px; font-size:10.5px;">
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
            <div style="font-size:9.5px; color:var(--muted);">⚔️ 主力小隊・総戦力</div>
            <strong>${Number(prof.partyPower || 0).toLocaleString()}</strong>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
            <div style="font-size:9.5px; color:var(--muted);">🏟️ オンライン対戦戦績</div>
            <strong>${wins}勝 ${losses}敗${totalMatches > 0 ? ` (${winRate}%)` : ""}</strong>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
            <div style="font-size:9.5px; color:var(--muted);">🗼 無限タワー最高</div>
            <strong>${Number(prof.towerBest || prof.towerFloor || 0)} F</strong>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
            <div style="font-size:9.5px; color:var(--muted);">☄️ 極限レイド最高</div>
            <strong>${formatBig(prof.raidBest || prof.raidDamage || 0)}</strong>
          </div>
        </div>
      </div>

      ${actionsHtml}
    `;
  }

  async function openPlayerIdCard(uid, fallbackRow = null) {
    if (!uid) return;
    const modal = ensureIdCardModal();
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("switch");

    const initial = profileCache[uid] || fallbackRow || { uid, name: "読み込み中…" };
    renderIdCardModal(uid, initial);

    const fresh = await fetchPlayerProfile(uid);
    if (fresh && modal.classList.contains("active")) {
      const merged = { ...(fallbackRow || {}), ...fresh };
      profileCache[uid] = merged;
      renderIdCardModal(uid, merged);
    }
  }

  function pvpEditMyComment() {
    ensurePvpSave();
    const cur = state.onlinePvp.comment || "";
    const next = prompt("IDカードに表示するひとことコメントを入力（最大50文字）", cur);
    if (next === null) return;
    state.onlinePvp.comment = String(next).trim().slice(0, 50) || "よろしくお願いします！";
    if (typeof saveGame === "function") saveGame();
    publishMyProfile();
    showToast?.("🪪 IDカードを更新しました！");
    renderIdCardModal(getOrCreateUid(), buildMyProfilePayload());
  }

  // =========================================================
  // PART 2: 🃏 対戦ページ内デッキ＆小隊編成ヘルパー
  // =========================================================
  function getActiveDeckIndex() {
    if (typeof state === "undefined" || !state) return 0;
    return Math.max(0, Number(state.activeDeckIdx ?? state.currentDeckIdx ?? 0));
  }

  function getDeckSlotObj(idx) {
    if (typeof state === "undefined" || !state) return null;
    if (Array.isArray(state.decks) && state.decks.length > 0) {
      return state.decks[idx] || state.decks[0];
    }
    return null;
  }

  function readDeckTacticMap(idx = getActiveDeckIndex()) {
    const map = {};
    const slot = getDeckSlotObj(idx);
    const src = slot ? (slot.cards || slot.deck || slot) : (state?.activeDeck || state?.deck || state?.tacticDeck);
    if (Array.isArray(src)) {
      src.forEach(id => { if (id) map[id] = (map[id] || 0) + 1; });
    } else if (src && typeof src === "object") {
      Object.entries(src).forEach(([id, cnt]) => {
        const n = Math.floor(Number(cnt || 0));
        if (n > 0) map[id] = n;
      });
    }
    return map;
  }

  function writeDeckTacticMap(map, idx = getActiveDeckIndex()) {
    if (typeof state === "undefined" || !state) return;
    const flatArr = [];
    Object.entries(map).forEach(([id, cnt]) => {
      for (let i = 0; i < Math.floor(Number(cnt || 0)); i++) flatArr.push(id);
    });

    const slot = getDeckSlotObj(idx);
    if (slot) {
      if (Array.isArray(slot.cards)) slot.cards = flatArr;
      else if (slot.cards && typeof slot.cards === "object") slot.cards = { ...map };
      else if (Array.isArray(slot.deck)) slot.deck = flatArr;
      else if (slot.deck && typeof slot.deck === "object") slot.deck = { ...map };
      else if (Array.isArray(slot)) state.decks[idx] = flatArr;
      else slot.cards = flatArr;
    } else if (Array.isArray(state.activeDeck)) {
      state.activeDeck = flatArr;
    } else {
      state.activeDeck = flatArr;
    }

    if (typeof saveGame === "function") saveGame();
  }

  function getOwnedCardCopies(cardId) {
    if (typeof state === "undefined" || !state) return 0;
    const c1 = Number(state.ownedCards?.[cardId] || 0);
    const c2 = Number(state.cardCopies?.[cardId] || 0);
    const lv = Number(state.cardLevels?.[cardId] || 0);
    const maxOwned = Math.max(c1, c2, lv > 0 ? 1 : 0);
    return Math.min(3, Math.max(0, Math.floor(maxOwned)));
  }

  function pvpSelectDeckSlot(idx) {
    if (typeof state === "undefined" || !state) return;
    if (typeof window.selectDeckSlot === "function") {
      try { window.selectDeckSlot(idx); } catch (_) {}
    }
    state.activeDeckIdx = idx;
    if (typeof state.currentDeckIdx === "number") state.currentDeckIdx = idx;
    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("tap");
    renderPvpPageIfVisible();
  }

  function pvpLoadPreset(idx) {
    if (typeof window.ppLoadPreset === "function") {
      try { window.ppLoadPreset(idx); } catch (_) {}
    } else if (Array.isArray(state?.partyPresets) && state.partyPresets[idx]) {
      const p = state.partyPresets[idx];
      if (Array.isArray(p.party) && p.party.length > 0) state.party = [...p.party];
      if (typeof p.deckIdx === "number" && p.deckIdx >= 0) state.activeDeckIdx = p.deckIdx;
      if (typeof saveGame === "function") saveGame();
    }
    if (typeof playSfx === "function") playSfx("switch");
    publishMyProfile();
    renderPvpPageIfVisible();
  }

  function pvpAdjustCardInDeck(cardId, delta) {
    const map = readDeckTacticMap();
    const curTotal = Object.values(map).reduce((s, n) => s + n, 0);
    const curCnt = map[cardId] || 0;
    const owned = Math.max(1, getOwnedCardCopies(cardId));

    if (delta > 0) {
      if (curTotal >= 28) { showToast?.("戦術カードは最大28枚までです"); return; }
      if (curCnt >= Math.min(3, owned)) { showToast?.("これ以上採用できません"); return; }
      map[cardId] = curCnt + 1;
    } else {
      if (curCnt <= 0) return;
      if (curTotal <= 8) { showToast?.("戦術カードは最低8枚必要です"); return; }
      if (curCnt === 1) delete map[cardId];
      else map[cardId] = curCnt - 1;
    }
    writeDeckTacticMap(map);
    if (typeof playSfx === "function") playSfx("tap");
    renderPvpPageIfVisible();
  }

  function pvpTogglePartyChar(charId) {
    if (typeof state === "undefined" || !state) return;
    state.party = Array.isArray(state.party) ? state.party.filter(Boolean) : [];
    const idx = state.party.indexOf(charId);
    if (idx >= 0) {
      if (state.party.length <= 1) {
        showToast?.("小隊には最低1名の編成が必要です");
        return;
      }
      state.party.splice(idx, 1);
    } else {
      if (state.party.length >= 4) {
        showToast?.("小隊は最大4名まで編成できます");
        return;
      }
      state.party.push(charId);
    }
    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("tap");
    publishMyProfile();
    renderPvpPageIfVisible();
  }

  // =========================================================
  // PART 3: ⚖️ PS重視PvP用ステータス標準化 ＆ デッキコンパイラ
  // =========================================================
  function calcGrowthBonusRate(partyPower, ruleMode) {
    if (ruleMode === "flat") return 0;
    const p = Math.max(1000, Number(partyPower || 1000));
    // 対数圧縮：戦力差が大きくても最大+25%までに収め、PS重視の駆け引きを維持
    const norm = Math.log10(p / 1000) / Math.log10(500);
    return Number(Math.max(0, Math.min(0.25, norm * 0.25)).toFixed(3));
  }

  function detectCardType(c) {
    const raw = String(c.type || c.role || c.category || "").toLowerCase();
    const txt = `${c.name || ""} ${c.summary || ""} ${c.desc || ""}`;
    if (raw.includes("break") || c.breakPower > 0 || c.stagger > 0 || /崩し|ブレイク|装甲破壊/.test(txt)) return "break";
    if (raw.includes("def") || raw.includes("shield") || raw.includes("guard") || c.shield > 0 || /防壁|ガード|防御|反撃/.test(txt)) return "defense";
    if (raw.includes("sup") || raw.includes("heal") || raw.includes("buff") || c.heal > 0 || /回復|支援|バフ|ドロー|AP/.test(txt)) return "support";
    return "attack";
  }

  function normalizeCardElement(c, fallbackElem) {
    const raw = String(c.element || c.elem || c.attr || fallbackElem || "fire").toLowerCase();
    if (raw.includes("ice") || raw.includes("氷")) return "ice";
    if (raw.includes("water") || raw.includes("水")) return "water";
    if (raw.includes("bolt") || raw.includes("thunder") || raw.includes("elec") || raw.includes("雷")) return "bolt";
    if (raw.includes("wind") || raw.includes("風")) return "wind";
    if (raw.includes("earth") || raw.includes("rock") || raw.includes("岩")) return "earth";
    if (raw.includes("fire") || raw.includes("flame") || raw.includes("炎")) return "fire";
    return "fire";
  }

  function compileNormalizedPvpDeck(ruleMode) {
    const cards = [];
    const party = Array.isArray(state?.party) ? state.party.filter(Boolean) : ["protagonist"];
    const charDb = window.MF_DATA?.CHARACTERS || {};
    const tacticDb = window.MF_CARDS?.TACTIC_CARDS || {};

    // 1. 編成隊員の固定カード（1人あたり3枚：攻撃・崩し・防御支援）
    party.forEach((cid, pIdx) => {
      const ch = charDb[cid] || { name: cid, element: "fire" };
      const elem = normalizeCardElement(ch, "fire");
      const em = ELEM_META[elem] || ELEM_META.fire;
      cards.push(
        {
          id: `fix_${cid}_atk_${pIdx}`,
          name: `${ch.name}・連撃`,
          type: "attack",
          element: elem,
          cost: 1,
          power: 1.05,
          shield: 0,
          heal: 0,
          buff: 0,
          icon: em.icon,
          owner: ch.name || cid
        },
        {
          id: `fix_${cid}_brk_${pIdx}`,
          name: `${ch.name}・強襲崩し`,
          type: "break",
          element: elem,
          cost: 2,
          power: 0.95,
          breakMult: 2.4,
          shield: 0,
          heal: 0,
          buff: 0,
          icon: "💥",
          owner: ch.name || cid
        },
        {
          id: `fix_${cid}_def_${pIdx}`,
          name: `${ch.name}・結界展開`,
          type: "defense",
          element: elem,
          cost: 1,
          power: 0,
          shield: 1350,
          heal: 450,
          buff: 0.15,
          icon: "🛡️",
          owner: ch.name || cid
        }
      );
    });

    // 2. 採用中の戦術カードをPvP用にソフトキャップ正規化
    const tacticMap = readDeckTacticMap();
    const leadElem = normalizeCardElement(charDb[party[0]] || {}, "fire");

    Object.entries(tacticMap).forEach(([cardId, count]) => {
      const base = tacticDb[cardId];
      if (!base) return;
      const lv = ruleMode === "flat"
        ? 1
        : Math.max(1, Number(window.MF_CARDS?.getCardLevel?.(cardId) || state?.cardLevels?.[cardId] || 1));
      // Lv.1〜5は+4%/Lv、Lv.6以上の超越は対数で緩やかに最大+26%まで
      const lvBonus = lv <= 5 ? (lv - 1) * 0.04 : (0.16 + Math.min(0.10, Math.log2(lv - 4) * 0.03));
      const rarBonus = (String(base.rarity || "").toUpperCase() === "UR" || String(base.name || "").includes("【極】"))
        ? 0.12
        : (String(base.rarity || "").toUpperCase() === "SSR" ? 0.07 : 0.02);

      const type = detectCardType(base);
      const cost = Math.max(0, Math.min(3, Math.round(Number(base.cost ?? base.ap ?? 1))));
      const elem = normalizeCardElement(base, leadElem);
      const multScale = 1 + lvBonus + rarBonus;

      // コスト別の健全な基準値（1枚即死を防ぐ設計）
      const costPowerBase = [0.68, 1.08, 1.52, 1.98][cost] || 1.1;
      const cardDef = {
        id: cardId,
        name: String(base.name || cardId).slice(0, 14),
        type,
        element: elem,
        cost,
        power: type === "attack"
          ? Number((costPowerBase * multScale).toFixed(2))
          : (type === "break" ? Number((costPowerBase * 0.78 * multScale).toFixed(2)) : 0),
        breakMult: type === "break" ? 2.4 : 1.0,
        shield: type === "defense" ? Math.round((1050 + cost * 580) * multScale) : 0,
        heal: type === "support" ? Math.round((900 + cost * 480) * multScale) : (type === "defense" ? Math.round(350 * multScale) : 0),
        buff: type === "support" ? Number((0.20 + cost * 0.08).toFixed(2)) : 0,
        apGain: (type === "support" && cost === 0) ? 1 : 0,
        icon: base.icon || (type === "break" ? "💥" : type === "defense" ? "🛡️" : type === "support" ? "💚" : (ELEM_META[elem]?.icon || "⚔️")),
        owner: "戦術札"
      };

      for (let i = 0; i < Math.min(3, count); i++) {
        cards.push({ ...cardDef, uid: `${cardId}_${i}` });
      }
    });

    return cards;
  }

  function createInitialFighterState(uid, name, title, partyPower, ruleMode, deckCards, seedStr) {
    const bonus = calcGrowthBonusRate(partyPower, ruleMode);
    const maxHp = Math.round(BASE_HP * (1 + bonus));
    const atk = Math.round(BASE_ATK * (1 + bonus));
    const def = Math.round(BASE_DEF * (1 + bonus * 0.7));
    const rng = makeRng(seedStr);
    const shuffled = shuffleWithRng(deckCards, rng);
    const hand = shuffled.splice(0, 5);
    return {
      uid,
      name,
      title,
      partyPower,
      bonusPct: Math.round(bonus * 100),
      maxHp,
      hp: maxHp,
      atk,
      def,
      shield: 0,
      ap: 4,
      ex: 0,
      aura: "",
      nextAtkBuff: 0,
      frozen: false,
      hand,
      deck: shuffled,
      discard: []
    };
  }

  function drawCardsToFive(fighter, rng) {
    while (fighter.hand.length < 5) {
      if (fighter.deck.length === 0) {
        if (fighter.discard.length === 0) break;
        fighter.deck = shuffleWithRng(fighter.discard, rng);
        fighter.discard = [];
      }
      const c = fighter.deck.shift();
      if (c) fighter.hand.push(c);
    }
  }

  // 元素反応の解決（PS重視の戦術的コンボ）
  function checkElementReaction(existingAura, incomingElem, targetFighter, actorFighter) {
    if (!existingAura || existingAura === incomingElem) {
      targetFighter.aura = incomingElem;
      return { mult: 1.0, log: "", bonusDmg: 0 };
    }
    const pair = [existingAura, incomingElem].sort().join("+");
    targetFighter.aura = "";

    if (pair === "fire+ice") {
      return { mult: 1.75, log: "🔥❄️【融解 ×1.75】", bonusDmg: 0 };
    }
    if (pair === "fire+water") {
      return { mult: 1.60, log: "🔥💧【蒸発 ×1.60】", bonusDmg: 0 };
    }
    if (pair === "ice+water") {
      targetFighter.frozen = true;
      return { mult: 1.25, log: "💧❄️【凍結(次T AP-1)】", bonusDmg: 0 };
    }
    if (pair === "bolt+fire") {
      const shred = Math.min(targetFighter.shield, 1800);
      targetFighter.shield = Math.max(0, targetFighter.shield - shred);
      return { mult: 1.35, log: "⚡🔥【過負荷(防壁粉砕)】", bonusDmg: 480 };
    }
    if (pair.includes("wind")) {
      actorFighter.ex = Math.min(100, actorFighter.ex + 12);
      return { mult: 1.30, log: "🌪️【拡散(EX+12%)】", bonusDmg: 320 };
    }
    if (pair.includes("earth")) {
      actorFighter.shield += 950;
      return { mult: 1.20, log: "🪨【結晶(防壁+950)】", bonusDmg: 0 };
    }
    return { mult: 1.25, log: "⚡【元素共鳴 ×1.25】", bonusDmg: 0 };
  }

  // 同時ターン解決エンジン（ホスト端末＆AI模擬戦で共通使用）
  function resolveSimultaneousTurn(room, hostMove, guestMove) {
    const H = JSON.parse(JSON.stringify(room.hostState));
    const G = JSON.parse(JSON.stringify(room.guestState));
    const rng = makeRng(`${room.roomId}_T${room.turn}`);
    const logs = [];

    const extractPlayed = (fighter, move) => {
      const idxs = Array.isArray(move?.indices) ? move.indices : [];
      const uniqueSorted = [...new Set(idxs.map(Number).filter(i => i >= 0 && i < fighter.hand.length))].slice(0, 3);
      const played = [];
      let spentAp = 0;
      uniqueSorted.forEach(i => {
        const c = fighter.hand[i];
        if (c && spentAp + c.cost <= fighter.ap) {
          spentAp += c.cost;
          played.push(c);
        }
      });
      // 使用済みカードを手札から捨て札へ移動
      const usedSet = new Set(played);
      fighter.hand = fighter.hand.filter(c => !usedSet.has(c));
      played.forEach(c => fighter.discard.push(c));
      fighter.ap = Math.max(0, fighter.ap - spentAp);
      return played;
    };

    const hCards = extractPlayed(H, hostMove);
    const gCards = extractPlayed(G, guestMove);
    const hUseEx = !!(hostMove?.useEx && H.ex >= 100);
    const gUseEx = !!(guestMove?.useEx && G.ex >= 100);
    if (hUseEx) H.ex = 0;
    if (gUseEx) G.ex = 0;

    const hChain3 = hCards.length === 3;
    const gChain3 = gCards.length === 3;
    let hStaggered = false;
    let gStaggered = false;

    const applyDefSup = (actor, cards, isChain3) => {
      cards.forEach((c, idx) => {
        if (c.type !== "defense" && c.type !== "support") return;
        const chainMult = (isChain3 && idx === 2) ? 1.25 : 1.0;
        if (c.shield > 0) {
          const sh = Math.round(c.shield * chainMult);
          actor.shield += sh;
          logs.push(`${c.icon} ${actor.name}『${c.name}』防壁 +${sh.toLocaleString()}`);
        }
        if (c.heal > 0) {
          const hl = Math.round(c.heal * chainMult);
          actor.hp = Math.min(actor.maxHp, actor.hp + hl);
          logs.push(`💚 ${actor.name}『${c.name}』HP +${hl.toLocaleString()}`);
        }
        if (c.buff > 0) {
          actor.nextAtkBuff = Number((actor.nextAtkBuff + c.buff * chainMult).toFixed(2));
          logs.push(`✨ ${actor.name}『${c.name}』次撃強化 +${Math.round(c.buff * chainMult * 100)}%`);
        }
        if (c.apGain > 0) {
          actor.ap = Math.min(6, actor.ap + c.apGain);
        }
        actor.ex = Math.min(100, actor.ex + 14);
      });
    };

    const applyOffensive = (actor, target, cards, isChain3, phaseType, isStaggered) => {
      let brokeShield = false;
      cards.forEach((c, idx) => {
        if (c.type !== phaseType) return;
        const chainMult = (isChain3 && idx === 2) ? 1.25 : 1.0;
        const buffMult = 1 + Number(actor.nextAtkBuff || 0);
        actor.nextAtkBuff = 0;
        const staggerMult = isStaggered ? 0.65 : 1.0;

        const react = checkElementReaction(target.aura, c.element, target, actor);
        const defRed = 500 / (500 + target.def);
        let rawDmg = actor.atk * c.power * chainMult * buffMult * staggerMult * react.mult * defRed + react.bonusDmg;

        // PvPソフトキャップ：1撃の最大ダメージを相手最大HPの32%で緩やかに抑制
        const softCap = target.maxHp * 0.32;
        if (rawDmg > softCap) rawDmg = softCap + (rawDmg - softCap) * 0.25;
        let finalDmg = Math.max(120, Math.round(rawDmg));

        let shieldMsg = "";
        if (target.shield > 0) {
          if (phaseType === "break") {
            const breakEff = Math.round(finalDmg * (c.breakMult || 2.4));
            if (breakEff >= target.shield) {
              const remainRatio = Math.max(0.2, 1 - (target.shield / Math.max(1, breakEff)));
              target.shield = 0;
              brokeShield = true;
              finalDmg = Math.round(finalDmg * remainRatio);
              shieldMsg = " 💥防壁粉砕＆体勢崩し！";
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
        actor.ex = Math.min(100, actor.ex + (phaseType === "break" ? 18 : 16));
        logs.push(
          `${c.icon} ${actor.name}『${c.name}』${isChain3 && idx === 2 ? "[3連!]" : ""}${react.log} → ${finalDmg.toLocaleString()} DMG${shieldMsg}`
        );
      });
      return brokeShield;
    };

    const applyExUlt = (actor, target) => {
      const defRed = 500 / (500 + target.def * 0.7);
      let dmg = Math.round(actor.atk * 2.45 * defRed);
      const cap = Math.round(target.maxHp * 0.38);
      if (dmg > cap) dmg = cap;
      // 防壁の50%を貫通
      const toShield = Math.min(target.shield, Math.round(dmg * 0.5));
      target.shield -= toShield;
      const hpDmg = Math.max(300, dmg - toShield);
      target.hp = Math.max(0, target.hp - hpDmg);
      logs.push(`🌟 【EX必殺】${actor.name}の全力解放！ → ${hpDmg.toLocaleString()} DMG！`);
    };

    // フェーズ1：防御・支援が先制発動
    applyDefSup(H, hCards, hChain3);
    applyDefSup(G, gCards, gChain3);

    // フェーズ2：崩しカード同時解決（防壁破壊で相手攻撃を弱体化）
    if (applyOffensive(H, G, hCards, hChain3, "break", false)) gStaggered = true;
    if (applyOffensive(G, H, gCards, gChain3, "break", false)) hStaggered = true;

    // フェーズ3：攻撃カード＆EX必殺技
    applyOffensive(H, G, hCards, hChain3, "attack", hStaggered);
    applyOffensive(G, H, gCards, gChain3, "attack", gStaggered);
    if (hUseEx) applyExUlt(H, G);
    if (gUseEx) applyExUlt(G, H);

    // 3連チェインEXボーナス
    if (hChain3) H.ex = Math.min(100, H.ex + 15);
    if (gChain3) G.ex = Math.min(100, G.ex + 15);

    // 勝敗判定
    let phase = "select";
    let winnerUid = "";
    if (H.hp <= 0 || G.hp <= 0) {
      phase = "finished";
      if (H.hp > G.hp) winnerUid = H.uid;
      else if (G.hp > H.hp) winnerUid = G.uid;
      else winnerUid = room.hostUid; // 同時0の場合は僅差で先手側
      logs.push(`🏆 決着！ ${winnerUid === H.uid ? H.name : G.name} の勝利！`);
    } else {
      // 次ターン準備（防壁は次ターンに30%減衰して持ち越し、AP補充、5枚までドロー）
      [H, G].forEach(f => {
        f.shield = Math.round(f.shield * 0.7);
        const apAdd = f.frozen ? 3 : 4;
        f.frozen = false;
        f.ap = Math.min(6, f.ap + apAdd);
        drawCardsToFive(f, rng);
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
  // PART 4: 🌐 ランク戦マッチング / ルーム戦 / フレンド招待 / AI模擬戦
  // =========================================================
  async function startRankMatchmaking() {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid) {
      showToast?.("オンライン接続設定を確認してください");
      return;
    }

    stopMatchmaking(false);
    isMatching = true;
    matchmakingStartedAt = Date.now();
    renderPvpPageIfVisible();

    const myRec = getMyPvpRecord();
    const myDeck = compileNormalizedPvpDeck("standard");

    try {
      // 1. 待機中の対戦相手を検索
      const qRes = await fetch(`${baseUrl}/pvpQueue.json?t=${Date.now()}`, { cache: "no-store" });
      const qData = (qRes.ok ? await qRes.json() : null) || {};
      const now = Date.now();
      const candidates = Object.values(qData).filter(q =>
        q && q.uid && String(q.uid) !== myUid && !q.matchedRoomId && (now - Number(q.heartbeat || 0)) < 25000
      );

      if (candidates.length > 0) {
        // 最もRPが近い相手を優先選出
        candidates.sort((a, b) => Math.abs(Number(a.rp || 1000) - myRec.rp) - Math.abs(Number(b.rp || 1000) - myRec.rp));
        const peer = candidates[0];
        const roomId = `rank_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

        const hostState = createInitialFighterState(
          myUid, myRec.name, myRec.title, myRec.partyPower, "standard", myDeck, `${roomId}_H`
        );
        const guestState = createInitialFighterState(
          peer.uid, peer.name, peer.title || "", Number(peer.partyPower || 1000), "standard",
          Array.isArray(peer.deck) && peer.deck.length > 0 ? peer.deck : myDeck, `${roomId}_G`
        );

        const roomObj = {
          roomId,
          mode: "rank",
          ruleMode: "standard",
          hostUid: myUid,
          guestUid: peer.uid,
          hostRp: myRec.rp,
          guestRp: Number(peer.rp || 1000),
          phase: "select",
          turn: 1,
          turnStartedAt: Date.now(),
          hostState,
          guestState,
          lastTurnLogs: ["⚔️ ランク戦マッチング成立！手札から最大3枚を選んで行動を確定しよう！"],
          createdAt: Date.now()
        };

        await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json`, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(roomObj)
        });
        await fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(peer.uid)}.json`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ matchedRoomId: roomId })
        });

        isMatching = false;
        enterOnlineRoom(roomId, "host", roomObj);
        return;
      }

      // 2. 相手がいなければ待機キューへ登録してポーリング
      const myQueueEntry = {
        uid: myUid,
        name: myRec.name,
        title: myRec.title,
        rp: myRec.rp,
        partyPower: myRec.partyPower,
        deck: myDeck,
        heartbeat: Date.now(),
        matchedRoomId: ""
      };
      await fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(myUid)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(myQueueEntry)
      });

      matchmakingTimer = setInterval(async () => {
        if (!isMatching) return;
        try {
          const checkRes = await fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(myUid)}.json?t=${Date.now()}`, { cache: "no-store" });
          const curEntry = checkRes.ok ? await checkRes.json() : null;
          if (curEntry && curEntry.matchedRoomId) {
            const matchedId = curEntry.matchedRoomId;
            stopMatchmaking(true);
            const rRes = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(matchedId)}.json?t=${Date.now()}`, { cache: "no-store" });
            const rData = rRes.ok ? await rRes.json() : null;
            if (rData && rData.roomId) {
              enterOnlineRoom(matchedId, "guest", rData);
            }
            return;
          }
          // ハートビート更新
          await fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(myUid)}.json`, {
            method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ heartbeat: Date.now() })
          });
          renderPvpPageIfVisible();
        } catch (_) {}
      }, 2200);
    } catch (_) {
      stopMatchmaking(true);
      showToast?.("⚠️ マッチング通信に失敗しました（Firebaseルールを確認してください）");
    }
  }

  async function stopMatchmaking(deleteQueue = true) {
    isMatching = false;
    if (matchmakingTimer) { clearInterval(matchmakingTimer); matchmakingTimer = null; }
    if (deleteQueue) {
      const baseUrl = getFirebaseBaseUrl();
      const myUid = getOrCreateUid();
      if (baseUrl && myUid) {
        fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(myUid)}.json`, { method: "DELETE" }).catch(() => {});
      }
    }
    renderPvpPageIfVisible();
  }

  async function createCustomRoom(ruleMode = roomRuleChoice, autoInviteUid = null, autoInviteName = "") {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid) {
      showToast?.("オンライン接続設定を確認してください");
      return null;
    }

    const code = String(Math.floor(10000 + Math.random() * 90000));
    const roomId = `room_${code}`;
    const myRec = getMyPvpRecord();
    const myDeck = compileNormalizedPvpDeck(ruleMode);
    const hostState = createInitialFighterState(myUid, myRec.name, myRec.title, myRec.partyPower, ruleMode, myDeck, `${roomId}_H`);

    const roomObj = {
      roomId,
      roomCode: code,
      mode: "room",
      ruleMode,
      hostUid: myUid,
      guestUid: "",
      hostRp: myRec.rp,
      guestRp: 1000,
      phase: "waiting",
      turn: 1,
      turnStartedAt: Date.now(),
      hostState,
      guestState: null,
      lastTurnLogs: [`🏠 ルーム【${code}】を作成しました。相手の入室を待っています…`],
      createdAt: Date.now()
    };

    try {
      const res = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(roomObj)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      if (autoInviteUid) {
        await sendPvpInviteToFriend(autoInviteUid, autoInviteName, roomId, code, ruleMode);
      }
      enterOnlineRoom(roomId, "host", roomObj);
      return roomId;
    } catch (_) {
      showToast?.("⚠️ ルーム作成に失敗しました（Firebaseルールを確認してください）");
      return null;
    }
  }

  async function joinCustomRoomByCode(codeOrRoomId) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    const raw = String(codeOrRoomId || "").trim();
    if (!baseUrl || !myUid || !raw) {
      showToast?.("ルームIDを入力してください");
      return;
    }
    const roomId = raw.startsWith("room_") ? raw : `room_${raw}`;

    try {
      const res = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json?t=${Date.now()}`, { cache: "no-store" });
      const room = res.ok ? await res.json() : null;
      if (!room || !room.roomId) {
        showToast?.("そのルームIDは見つかりませんでした");
        return;
      }
      if (room.phase !== "waiting" || (room.guestUid && room.guestUid !== myUid)) {
        showToast?.("このルームはすでに対戦中または満員です");
        return;
      }
      if (room.hostUid === myUid) {
        enterOnlineRoom(roomId, "host", room);
        return;
      }

      const myRec = getMyPvpRecord();
      const myDeck = compileNormalizedPvpDeck(room.ruleMode || "standard");
      const guestState = createInitialFighterState(myUid, myRec.name, myRec.title, myRec.partyPower, room.ruleMode || "standard", myDeck, `${roomId}_G`);

      const patchData = {
        guestUid: myUid,
        guestRp: myRec.rp,
        guestState,
        phase: "select",
        turn: 1,
        turnStartedAt: Date.now(),
        lastTurnLogs: [`⚔️ ${myRec.name} が入室！ルーム戦スタート！`]
      };

      await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patchData)
      });

      enterOnlineRoom(roomId, "guest", { ...room, ...patchData });
    } catch (_) {
      showToast?.("⚠️ ルーム参加に失敗しました");
    }
  }

  async function sendPvpInviteToFriend(targetUid, targetName, roomId, roomCode, ruleMode) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid || !targetUid || !roomId) return;
    const inviteId = `inv_${myUid}_${Date.now().toString(36)}`;
    const payload = {
      inviteId,
      fromUid: myUid,
      fromName: getPlayerName(),
      roomId,
      roomCode: roomCode || roomId.replace(/^room_/, ""),
      ruleMode: ruleMode || "standard",
      createdAt: Date.now()
    };
    try {
      await fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(targetUid)}/${encodeURIComponent(inviteId)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      if (typeof playSfx === "function") playSfx("gift");
      showToast?.(`📨 ${targetName || "フレンド"} へ対戦招待を送りました！`);
    } catch (_) {
      showToast?.("⚠️ 招待の送信に失敗しました");
    }
  }

  async function acceptPvpInvite(inviteId) {
    const inv = incomingInvites[inviteId];
    if (!inv) return;
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    delete incomingInvites[inviteId];
    if (baseUrl && myUid) {
      fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}/${encodeURIComponent(inviteId)}.json`, { method: "DELETE" }).catch(() => {});
    }
    refreshSocialDots();
    await joinCustomRoomByCode(inv.roomId);
  }

  async function dismissPvpInvite(inviteId) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    delete incomingInvites[inviteId];
    if (baseUrl && myUid) {
      fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}/${encodeURIComponent(inviteId)}.json`, { method: "DELETE" }).catch(() => {});
    }
    refreshSocialDots();
    renderPvpPageIfVisible();
  }

  // ローカルAI模擬戦（1人でもPSバランスやデッキを即座にテスト可能）
  function startAiPracticeMatch() {
    const myUid = getOrCreateUid();
    const myRec = getMyPvpRecord();
    const myDeck = compileNormalizedPvpDeck(roomRuleChoice);
    const roomId = `ai_${Date.now().toString(36)}`;
    const hostState = createInitialFighterState(myUid, myRec.name, myRec.title, myRec.partyPower, roomRuleChoice, myDeck, `${roomId}_H`);
    const guestState = createInitialFighterState("ai_rival", "仮想教官・アークAI", "戦術シミュレーター", myRec.partyPower, roomRuleChoice, myDeck, `${roomId}_G`);

    localAiMatch = {
      roomId,
      mode: "practice",
      ruleMode: roomRuleChoice,
      hostUid: myUid,
      guestUid: "ai_rival",
      phase: "select",
      turn: 1,
      turnStartedAt: Date.now(),
      hostState,
      guestState,
      lastTurnLogs: ["🤖 模擬戦開始！3すくみ（防御→崩し→攻撃）と元素反応を試してみよう！"]
    };
    activeRoomId = roomId;
    activeRole = "ai_local";
    activeRoomData = localAiMatch;
    selectedQueueIndices = [];
    useExThisTurn = false;
    hasSubmittedTurn = -1;
    if (typeof playSfx === "function") playSfx("switch");
    renderPvpPageIfVisible();
  }

  function enterOnlineRoom(roomId, role, initialRoomData) {
    leaveActiveRoom(false);
    activeRoomId = roomId;
    activeRole = role;
    activeRoomData = initialRoomData;
    selectedQueueIndices = [];
    useExThisTurn = false;
    hasSubmittedTurn = -1;
    matchResultRecordedRoomId = null;
    if (typeof playSfx === "function") playSfx("win");
    renderPvpPageIfVisible();

    const baseUrl = getFirebaseBaseUrl();
    roomPollTimer = setInterval(async () => {
      if (!activeRoomId || activeRole === "ai_local" || !baseUrl) return;
      try {
        const res = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const room = await res.json();
        if (!room) return;

        const prevTurn = activeRoomData?.turn || 0;
        const prevPhase = activeRoomData?.phase || "";
        activeRoomData = room;

        if (room.turn !== prevTurn || room.phase !== prevPhase) {
          selectedQueueIndices = [];
          useExThisTurn = false;
          hasSubmittedTurn = -1;
          if (room.phase === "finished") {
            handleFinishedOnlineMatch(room);
          }
        }

        // ホストが両者の行動揃いを検知して同時ターン解決を実行
        if (activeRole === "host" && room.phase === "select" && !isResolvingTurn) {
          const tKey = `t${room.turn}`;
          const m = room.moves?.[tKey];
          const elapsedSec = (Date.now() - Number(room.turnStartedAt || 0)) / 1000;
          const bothReady = !!(m && m.host && m.guest);
          const timedOut = elapsedSec >= TURN_LIMIT_SEC && (m?.host || m?.guest);

          if (bothReady || timedOut) {
            isResolvingTurn = true;
            try {
              const resolved = resolveSimultaneousTurn(room, m?.host || { indices: [] }, m?.guest || { indices: [] });
              await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}.json`, {
                method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(resolved)
              });
              activeRoomData = { ...room, ...resolved };
              selectedQueueIndices = [];
              useExThisTurn = false;
              hasSubmittedTurn = -1;
              if (resolved.phase === "finished") handleFinishedOnlineMatch(activeRoomData);
            } finally {
              isResolvingTurn = false;
            }
          }
        }

        renderPvpPageIfVisible();
      } catch (_) {}
    }, 1200);
  }

  function leaveActiveRoom(goLobby = true) {
    if (roomPollTimer) { clearInterval(roomPollTimer); roomPollTimer = null; }
    activeRoomId = null;
    activeRole = null;
    activeRoomData = null;
    localAiMatch = null;
    selectedQueueIndices = [];
    useExThisTurn = false;
    hasSubmittedTurn = -1;
    if (goLobby) renderPvpPageIfVisible();
  }

  async function submitPvpTurnAction() {
    if (!activeRoomData || activeRoomData.phase !== "select") return;
    if (hasSubmittedTurn === activeRoomData.turn) return;

    const myMove = {
      indices: [...selectedQueueIndices],
      useEx: useExThisTurn,
      submittedAt: Date.now()
    };

    if (typeof playSfx === "function") playSfx("tap");

    if (activeRole === "ai_local") {
      // AIの思考（AP内で最大3枚、相手の防壁が多ければ崩し優先、HPが減っていれば防御優先）
      const ai = activeRoomData.guestState;
      const pl = activeRoomData.hostState;
      const scored = ai.hand.map((c, idx) => {
        let score = 10;
        if (pl.shield >= 1200 && c.type === "break") score += 25;
        if (ai.hp < ai.maxHp * 0.55 && (c.type === "defense" || c.type === "support")) score += 20;
        if (pl.aura && pl.aura !== c.element) score += 14;
        return { idx, cost: c.cost, score };
      }).sort((a, b) => b.score - a.score);

      const aiIdxs = [];
      let apLeft = ai.ap;
      for (const item of scored) {
        if (aiIdxs.length >= 3) break;
        if (item.cost <= apLeft) {
          aiIdxs.push(item.idx);
          apLeft -= item.cost;
        }
      }
      const aiMove = { indices: aiIdxs, useEx: ai.ex >= 100 };
      const resolved = resolveSimultaneousTurn(activeRoomData, myMove, aiMove);
      localAiMatch = { ...activeRoomData, ...resolved };
      activeRoomData = localAiMatch;
      selectedQueueIndices = [];
      useExThisTurn = false;
      if (resolved.phase === "finished") {
        if (typeof playSfx === "function") playSfx(resolved.winnerUid === getOrCreateUid() ? "win" : "lose");
      }
      renderPvpPageIfVisible();
      return;
    }

    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl || !activeRoomId) return;
    hasSubmittedTurn = activeRoomData.turn;
    const tKey = `t${activeRoomData.turn}`;
    renderPvpPageIfVisible();

    try {
      await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}/moves/${tKey}/${activeRole}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(myMove)
      });
    } catch (_) {
      hasSubmittedTurn = -1;
      showToast?.("⚠️ 行動の送信に失敗しました。もう一度押してください");
      renderPvpPageIfVisible();
    }
  }

  async function surrenderActiveMatch() {
    if (!activeRoomData || activeRoomData.phase === "finished") {
      leaveActiveRoom(true);
      return;
    }
    if (!confirm("この対戦から降参しますか？")) return;

    if (activeRole === "ai_local") {
      leaveActiveRoom(true);
      return;
    }

    const baseUrl = getFirebaseBaseUrl();
    const winnerUid = activeRole === "host" ? activeRoomData.guestUid : activeRoomData.hostUid;
    if (baseUrl && activeRoomId && winnerUid) {
      const patch = {
        phase: "finished",
        winnerUid,
        lastTurnLogs: [`🏳️ ${getPlayerName()} が降参しました。`]
      };
      await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}.json`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch)
      }).catch(() => {});
      activeRoomData = { ...activeRoomData, ...patch };
      handleFinishedOnlineMatch(activeRoomData);
      renderPvpPageIfVisible();
    } else {
      leaveActiveRoom(true);
    }
  }

  function handleFinishedOnlineMatch(room) {
    if (!room || matchResultRecordedRoomId === room.roomId) return;
    matchResultRecordedRoomId = room.roomId;

    const myUid = getOrCreateUid();
    const isWin = String(room.winnerUid) === String(myUid);
    if (typeof playSfx === "function") playSfx(isWin ? "win" : "lose");

    if (room.mode === "rank") {
      const sc = ensurePvpSave();
      const myRp = Number(sc.rp ?? 1000);
      const peerRp = Number(activeRole === "host" ? (room.guestRp || 1000) : (room.hostRp || 1000));
      const expected = 1 / (1 + Math.pow(10, (peerRp - myRp) / 400));
      const k = 36;
      const delta = isWin ? Math.max(12, Math.round(k * (1 - expected))) : Math.min(-8, Math.round(k * (0 - expected)));

      sc.rp = Math.max(0, myRp + delta);
      sc.maxRp = Math.max(Number(sc.maxRp || 1000), sc.rp);
      if (isWin) {
        sc.wins = Number(sc.wins || 0) + 1;
        sc.streak = Number(sc.streak || 0) + 1;
        state.gems = Number(state.gems || 0) + 20;
        state.credits = Number(state.credits || 0) + 10000;
      } else {
        sc.losses = Number(sc.losses || 0) + 1;
        sc.streak = 0;
        state.credits = Number(state.credits || 0) + 3000;
      }
      if (typeof saveGame === "function") saveGame();
      if (typeof renderTopBar === "function") renderTopBar();

      showToast?.(
        isWin
          ? `🏆 ランク戦勝利！ RP +${delta}（現在 ${sc.rp}）／ 💎+20`
          : `⚔️ ランク戦終了 RP ${delta}（現在 ${sc.rp}）`
      );
      submitPvpRanking(true);
      publishMyProfile();
    } else if (room.mode === "room") {
      showToast?.(isWin ? "🏆 ルーム戦勝利！" : "⚔️ ルーム戦終了！おつかれさまでした！");
    }
  }

  // =========================================================
  // PART 5: 🏆 オンライン対戦ランキング（Firebase通信）
  // =========================================================
  async function fetchPvpRankingList(seasonId = getCurrentSeasonId(), silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const myRec = getMyPvpRecord();
    if (!baseUrl) {
      pvpRankCache = [myRec];
      return pvpRankCache;
    }
    if (!silent) pvpRankLoading = true;
    try {
      const res = await fetch(`${baseUrl}/pvpRanking/${encodeURIComponent(seasonId)}.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = (data && typeof data === "object") ? Object.values(data).filter(r => r && r.uid) : [];
      pvpRankCache = rows;

      const myUid = String(myRec.uid);
      const sig = rows.filter(r => String(r.uid) !== myUid).map(r => `${r.uid}:${r.rp || 0}:${r.wins || 0}`).sort().join("|");
      pvpRankLatestSig = sig;
      const lsKey = LS_PVP_SEEN_PREFIX + seasonId;
      const seen = localStorage.getItem(lsKey);
      if (seen === null) { localStorage.setItem(lsKey, sig); pvpRankUnread = false; }
      else if (sig && sig !== seen) pvpRankUnread = true;

      window.MF_RANKING_HUB?.refreshDots?.();
      return pvpRankCache;
    } catch (_) {
      return pvpRankCache;
    } finally {
      pvpRankLoading = false;
    }
  }

  async function fetchPvpArchives() {
    const baseUrl = getFirebaseBaseUrl();
    const curSid = getCurrentSeasonId();
    const out = { map: {}, keys: [] };
    if (!baseUrl) return out;
    try {
      const res = await fetch(`${baseUrl}/pvpRanking.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const allData = await res.json();
        if (allData && typeof allData === "object") {
          Object.keys(allData)
            .filter(k => k !== curSid && allData[k] && typeof allData[k] === "object")
            .sort()
            .reverse()
            .forEach(sid => {
              const rows = Object.values(allData[sid]).filter(r => r && r.uid);
              if (rows.length > 0) { out.map[sid] = rows; out.keys.push(sid); }
            });
        }
      }
    } catch (_) {}
    return out;
  }

  async function submitPvpRanking(silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const sid = getCurrentSeasonId();
    const rec = getMyPvpRecord();
    if (!baseUrl || !rec.uid) {
      if (!silent) showToast?.("オンライン接続設定を確認してください");
      return false;
    }
    try {
      const res = await fetch(`${baseUrl}/pvpRanking/${encodeURIComponent(sid)}/${encodeURIComponent(rec.uid)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rec)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      publishMyProfile();
      if (!silent) {
        if (typeof playSfx === "function") playSfx("gift");
        showToast?.("🏆 オンライン対戦ランキングへ登録・更新しました！");
      }
      await fetchPvpRankingList(sid, true);
      window.MF_RANKING_HUB?.renderIfVisible?.();
      return true;
    } catch (_) {
      if (!silent) showToast?.("⚠️ 登録に失敗しました（Firebaseルールに pvpRanking が追加されているか確認してください）");
      return false;
    }
  }

  function markPvpRankingSeen() {
    pvpRankUnread = false;
    if (pvpRankLatestSig !== "") {
      localStorage.setItem(LS_PVP_SEEN_PREFIX + getCurrentSeasonId(), pvpRankLatestSig);
    }
    window.MF_RANKING_HUB?.refreshDots?.();
  }

  // =========================================================
  // PART 6: 🖥️ オンライン対戦ページ（#view-online-pvp）の描画
  // =========================================================
    function findNativeArenaView() {
    return (
      document.getElementById("view-arena") ||
      Array.from(document.querySelectorAll("[id^='view-']")).find(
        el => el.id !== "view-online-pvp" && /arena/i.test(el.id)
      ) ||
      null
    );
  }

  function ensurePvpPageView() {
    const arenaView = findNativeArenaView();
    if (arenaView) {
      // 既存アリーナ画面の元の要素を隠し、その中にオンライン対戦UIをそのまま展開
      Array.from(arenaView.children).forEach(ch => {
        if (ch.id !== "mf-online-pvp-container") {
          ch.style.display = "none";
        }
      });
      let box = document.getElementById("mf-online-pvp-container");
      if (!box) {
        box = document.createElement("div");
        box.id = "mf-online-pvp-container";
        arenaView.appendChild(box);
      }
      return box;
    }

    // 万一 #view-arena が見つからない環境用のフォールバック
    let view = document.getElementById("view-online-pvp");
    if (!view) {
      view = document.createElement("section");
      view.id = "view-online-pvp";
      view.className = "view";
      const refView = document.getElementById("view-endgame") || document.getElementById("view-home");
      if (refView && refView.parentElement) refView.parentElement.appendChild(view);
      else document.body.appendChild(view);
    }
    return view;
  }


  function renderActiveBattleScreen(view) {
    const room = activeRoomData;
    const myUid = getOrCreateUid();
    const isHost = activeRole === "host" || activeRole === "ai_local";
    const me = isHost ? room.hostState : room.guestState;
    const foe = isHost ? room.guestState : room.hostState;

    // 待機画面（ルーム作成直後）
    if (room.phase === "waiting") {
      const friendList = Object.values(friendsMap);
      view.innerHTML = `
        <div class="card" style="padding:12px; text-align:left;">
          <div class="top-row" style="margin-bottom:8px;">
            <strong style="font-size:15px;">🏠 ルーム待機中</strong>
            <button class="btn-xs" onclick="pvpLeaveRoom()">解散して戻る</button>
          </div>

          <div style="padding:12px; border-radius:11px; border:2px solid #38bdf8; background:rgba(56,189,248,0.12); text-align:center; margin-bottom:10px;">
            <div style="font-size:11px; color:var(--muted); margin-bottom:3px;">対戦相手にこのルームIDを伝えよう</div>
            <div style="font-size:26px; font-weight:900; letter-spacing:4px; color:#0284c7; margin-bottom:6px;">${esc(room.roomCode || room.roomId)}</div>
            <div style="font-size:10.5px; color:var(--muted); margin-bottom:8px;">
              ルール：<strong>${room.ruleMode === "flat" ? "完全フラット（純PS勝負）" : "標準（育成最大+25%反映）"}</strong>
            </div>
            <button class="btn-xs btn-primary" style="padding:6px 14px;" onclick="pvpCopyRoomCode('${escAttr(room.roomCode || room.roomId)}')">
              📋 ルームIDをコピー
            </button>
          </div>

          <div style="font-size:12px; font-weight:900; margin-bottom:6px;">📨 フレンドをこの部屋へ直接招待</div>
          ${friendList.length > 0 ? friendList.map(f => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 9px; margin-bottom:5px; border-radius:9px; border:1px solid var(--border); background:var(--surface-sub);">
              <strong style="font-size:12px;">${esc(f.name || "フレンド")}</strong>
              <button class="btn-xs btn-accent2" style="padding:5px 10px;" onclick="pvpSendInviteForCurrentRoom('${escAttr(f.uid)}', '${escAttr(f.name)}')">
                📨 招待を送る
              </button>
            </div>
          `).join("") : `<div style="font-size:11px; color:var(--muted); padding:8px 0;">フレンドを追加すると、ここからワンタップで招待できます。</div>`}
        </div>
      `;
      return;
    }

    // バトル本編画面
    const myHpPct = Math.max(0, Math.min(100, Math.round((me.hp / Math.max(1, me.maxHp)) * 100)));
    const foeHpPct = Math.max(0, Math.min(100, Math.round((foe.hp / Math.max(1, foe.maxHp)) * 100)));

    let usedAp = 0;
    selectedQueueIndices.forEach(i => { if (me.hand[i]) usedAp += me.hand[i].cost; });
    const remAp = Math.max(0, me.ap - usedAp);

    const waitingOpp = hasSubmittedTurn === room.turn && room.phase === "select";
    const secLeft = Math.max(0, TURN_LIMIT_SEC - Math.floor((Date.now() - Number(room.turnStartedAt || Date.now())) / 1000));

    const typeBadge = t => t === "break" ? "💥崩し" : t === "defense" ? "🛡️防御" : t === "support" ? "💚支援" : "⚔️攻撃";
    const typeColor = t => t === "break" ? "#f59e0b" : t === "defense" ? "#3b82f6" : t === "support" ? "#10b981" : "#f43f5e";

    const logsHtml = (room.lastTurnLogs || []).slice(-6).map(l => `<div style="margin-bottom:2px;">${esc(l)}</div>`).join("");

    view.innerHTML = `
      <div class="card" style="padding:10px; text-align:left;">
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:13px;">
            ${room.mode === "rank" ? "🏆 ランク戦" : room.mode === "practice" ? "🤖 模擬戦" : "🏠 ルーム戦"} ｜ TURN ${room.turn}
          </strong>
          <div style="display:flex; gap:5px; align-items:center;">
            ${room.phase === "select" && activeRole !== "ai_local" ? `<span class="tag" style="font-size:9.5px;">残り ${secLeft}秒</span>` : ""}
            <button class="btn-xs" onclick="pvpSurrenderMatch()">${room.phase === "finished" ? "ロビーへ" : "降参"}</button>
          </div>
        </div>

        <!-- 相手ステータス -->
        <div style="padding:8px 10px; border-radius:10px; border:1.5px solid #f43f5e; background:rgba(244,63,94,0.10); margin-bottom:7px;">
          <div class="top-row" style="font-size:12px; margin-bottom:3px;">
            <strong>${esc(foe.name)} ${foe.aura ? (ELEM_META[foe.aura]?.icon || "") : ""}</strong>
            <span style="font-size:10.5px;">HP <strong>${foe.hp.toLocaleString()}</strong> / ${foe.maxHp.toLocaleString()}</span>
          </div>
          <div class="gauge-bar" style="height:8px; margin-bottom:4px;">
            <div style="width:${foeHpPct}%; background:linear-gradient(90deg,#f43f5e,#fb7185);"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--muted);">
            <span>🛡️防壁：<strong>${foe.shield.toLocaleString()}</strong></span>
            <span>🌟EX：<strong>${foe.ex}%</strong></span>
            <span>育成補正：+${foe.bonusPct}%</span>
          </div>
        </div>

        <!-- バトルログ -->
        <div style="padding:7px 9px; border-radius:9px; background:var(--surface-sub); border:1px solid var(--border); font-size:10.5px; line-height:1.45; max-height:108px; overflow-y:auto; margin-bottom:7px;">
          ${logsHtml}
        </div>

        <!-- 自分ステータス -->
        <div style="padding:8px 10px; border-radius:10px; border:1.5px solid #10b981; background:rgba(16,185,129,0.10); margin-bottom:8px;">
          <div class="top-row" style="font-size:12px; margin-bottom:3px;">
            <strong>${esc(me.name)} ${me.aura ? (ELEM_META[me.aura]?.icon || "") : ""}</strong>
            <span style="font-size:10.5px;">HP <strong>${me.hp.toLocaleString()}</strong> / ${me.maxHp.toLocaleString()}</span>
          </div>
          <div class="gauge-bar" style="height:8px; margin-bottom:4px;">
            <div style="width:${myHpPct}%; background:linear-gradient(90deg,#10b981,#34d399);"></div>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:10.5px; font-weight:800;">
            <span>⚡AP：${remAp} / ${me.ap}</span>
            <span>🛡️防壁：${me.shield.toLocaleString()}</span>
            <span>🌟EX：${me.ex}%</span>
          </div>
        </div>

        ${room.phase === "finished" ? `
          <div style="padding:14px; border-radius:11px; border:2px solid #ffd13b; background:rgba(255,209,59,0.15); text-align:center;">
            <div style="font-size:18px; font-weight:900; margin-bottom:6px;">
              ${String(room.winnerUid) === String(myUid) ? "🏆 VICTORY！！" : "⚔️ DEFEAT…"}
            </div>
            <div style="font-size:11.5px; color:var(--muted); margin-bottom:10px;">
              ${String(room.winnerUid) === String(myUid) ? `${esc(me.name)} の勝利！` : `${esc(foe.name)} の勝利`}
            </div>
            <button class="btn-xs btn-primary" style="width:100%; padding:10px; font-size:12.5px;" onclick="pvpLeaveRoom()">
              オンライン対戦ロビーへ戻る
            </button>
          </div>
        ` : `
          <div style="font-size:10px; color:var(--muted); margin-bottom:5px;">
            選択中（${selectedQueueIndices.length}/3枚）※3枚出し切りで3枚目＋25%＆EX加速 ／ 防御→崩し(防壁2.4倍)→攻撃の順で解決
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(96px, 1fr)); gap:5px; margin-bottom:8px;">
            ${me.hand.map((c, idx) => {
              const order = selectedQueueIndices.indexOf(idx);
              const isSel = order >= 0;
              const canPick = isSel || (selectedQueueIndices.length < 3 && c.cost <= remAp);
              const col = typeColor(c.type);
              return `
                <button style="text-align:left; padding:7px 6px; border-radius:9px; border:2px solid ${isSel ? "#ffd13b" : col}; background:${isSel ? "rgba(255,209,59,0.22)" : "var(--surface)"}; color:var(--ink); opacity:${canPick || isSel ? 1 : 0.45}; cursor:pointer; position:relative;" ${waitingOpp ? "disabled" : ""} onclick="pvpToggleHandCard(${idx})">
                  ${isSel ? `<span style="position:absolute; top:-6px; right:-5px; background:#ffd13b; color:#111; border-radius:999px; font-size:9.5px; font-weight:900; padding:1px 6px;">${order + 1}</span>` : ""}
                  <div style="display:flex; justify-content:space-between; align-items:center; font-size:9.5px; font-weight:900; margin-bottom:2px;">
                    <span style="color:${col};">${typeBadge(c.type)}</span>
                    <span style="background:var(--surface-sub); border-radius:99px; padding:0 5px;">${c.cost}</span>
                  </div>
                  <div style="font-size:11px; font-weight:900; line-height:1.25; margin-bottom:2px;">${c.icon} ${esc(c.name)}</div>
                  <div style="font-size:9px; color:var(--muted);">${ELEM_META[c.element]?.icon || ""}${ELEM_META[c.element]?.name || ""} ${c.power ? `×${c.power}` : (c.shield ? `防壁${c.shield}` : (c.heal ? `回復${c.heal}` : ""))}</div>
                </button>
              `;
            }).join("")}
          </div>

          ${me.ex >= 100 ? `
            <button class="btn-xs ${useExThisTurn ? "btn-accent2" : ""}" style="width:100%; padding:7px; margin-bottom:6px; border:1.5px solid #f59e0b; font-size:11.5px;" ${waitingOpp ? "disabled" : ""} onclick="pvpToggleExUlt()">
              ${useExThisTurn ? "🌟 EX必殺技：このターン発動する（ON）" : "🌟 EX必殺技を発動予約する（EX 100%）"}
            </button>
          ` : ""}

          <div style="display:grid; grid-template-columns:1.8fr 1fr; gap:6px;">
            <button class="btn-xs btn-accent2" style="padding:10px; font-size:12.5px;" ${waitingOpp ? "disabled" : ""} onclick="pvpCommitTurn()">
              ${waitingOpp ? "⏳ 相手の行動を待機中……" : "🔥 行動を確定！"}
            </button>
            <button class="btn-xs" style="padding:10px; font-size:11.5px;" ${waitingOpp ? "disabled" : ""} onclick="pvpClearQueue()">
              やり直す
            </button>
          </div>
        `}
      </div>
    `;
  }

  function renderDeckBuilderSection() {
    const party = Array.isArray(state?.party) ? state.party.filter(Boolean) : [];
    const presets = Array.isArray(state?.partyPresets) ? state.partyPresets : [];
    const curDeckIdx = getActiveDeckIndex();
    const deckMap = readDeckTacticMap(curDeckIdx);
    const tacticCount = Object.values(deckMap).reduce((s, n) => s + n, 0);
    const fixedCount = party.length * 3;

    const presetsHtml = presets.length > 0 ? `
      <div style="margin-bottom:8px;">
        <div style="font-size:10.5px; font-weight:800; color:var(--muted); margin-bottom:4px;">👥 小隊プリセット切替</div>
        <div style="display:flex; gap:4px; overflow-x:auto; padding-bottom:2px;">
          ${presets.slice(0, 5).map((p, i) => `
            <button class="btn-xs" style="flex-shrink:0; padding:6px 8px; font-size:10.5px;" onclick="pvpLoadPreset(${i})">
              ${i + 1}:${esc((p?.name || `小隊${i + 1}`).slice(0, 6))}
            </button>
          `).join("")}
        </div>
      </div>
    ` : "";

    const deckSlots = Array.isArray(state?.decks) && state.decks.length > 0
      ? state.decks.slice(0, 5)
      : [{ name: "マイデッキ1" }];

    const deckSlotsHtml = `
      <div style="margin-bottom:9px;">
        <div style="font-size:10.5px; font-weight:800; color:var(--muted); margin-bottom:4px;">🃏 使用マイデッキ選択</div>
        <div style="display:grid; grid-template-columns:repeat(${deckSlots.length}, 1fr); gap:4px;">
          ${deckSlots.map((d, i) => `
            <button class="btn-xs ${curDeckIdx === i ? "btn-primary" : ""}" style="padding:6px 2px; font-size:10px;" onclick="pvpSelectDeckSlot(${i})">
              #${i + 1}
            </button>
          `).join("")}
        </div>
      </div>
    `;

    let editorBody = "";
    if (deckEditorMode === "party") {
      const owned = Array.isArray(state?.ownedChars) ? state.ownedChars : Object.keys(window.MF_DATA?.CHARACTERS || {});
      const chars = window.MF_DATA?.CHARACTERS || {};
      editorBody = `
        <div style="font-size:10.5px; color:var(--muted); margin-bottom:6px;">
          出撃隊員をタップで入れ替え（現在 ${party.length} / 4人・固定カード ${fixedCount}枚）
        </div>
        <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:5px; max-height:280px; overflow-y:auto;">
          ${owned.map(cid => {
            const ch = chars[cid];
            if (!ch) return "";
            const inParty = party.includes(cid);
            const lv = Math.max(1, Number(state?.charLevels?.[cid] || 1), Number(state?.uncapped?.charLevels?.[cid] || 1));
            return `
              <button style="text-align:left; padding:7px 8px; border-radius:9px; border:1.5px solid ${inParty ? "#10b981" : "var(--border)"}; background:${inParty ? "rgba(16,185,129,0.14)" : "var(--surface-sub)"}; color:var(--ink); cursor:pointer;" onclick="pvpTogglePartyChar('${escAttr(cid)}')">
                <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:900;">
                  <span>${ch.emoji || "⭐"} ${esc(ch.name)}</span>
                  <span style="color:${inParty ? "#10b981" : "var(--muted)"};">${inParty ? "編成中" : "待機"}</span>
                </div>
                <div style="font-size:9.5px; color:var(--muted);">Lv.${lv}</div>
              </button>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const tacticDb = window.MF_CARDS?.TACTIC_CARDS || {};
      const ownedIds = Object.keys(tacticDb).filter(id => getOwnedCardCopies(id) > 0 || (deckMap[id] || 0) > 0);
      ownedIds.sort((a, b) => (deckMap[b] || 0) - (deckMap[a] || 0));

      editorBody = `
        <div style="font-size:10.5px; color:var(--muted); margin-bottom:6px;">
          固定カード ${fixedCount}枚 ＋ 戦術カード <strong>${tacticCount} / 28枚</strong>（最低8枚）＝ 合計 <strong>${fixedCount + tacticCount}枚</strong>
        </div>
        <div style="max-height:280px; overflow-y:auto; display:flex; flex-direction:column; gap:5px;">
          ${ownedIds.map(id => {
            const c = tacticDb[id];
            const cnt = deckMap[id] || 0;
            const maxC = Math.min(3, Math.max(1, getOwnedCardCopies(id)));
            const type = detectCardType(c);
            return `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 8px; border-radius:8px; border:1.5px solid ${cnt > 0 ? "#38bdf8" : "var(--border)"}; background:${cnt > 0 ? "rgba(56,189,248,0.10)" : "var(--surface-sub)"};">
                <div style="min-width:0; flex:1;">
                  <div style="font-size:11px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${c.icon || "🃏"} ${esc(c.name)}
                  </div>
                  <div style="font-size:9.5px; color:var(--muted);">
                    AP:${c.cost ?? c.ap ?? 1} ｜ ${type === "break" ? "崩し" : type === "defense" ? "防御" : type === "support" ? "支援" : "攻撃"} ｜ 採用 ${cnt}/${maxC}
                  </div>
                </div>
                <div style="display:flex; gap:4px; flex-shrink:0;">
                  <button class="btn-xs" style="padding:4px 8px;" ${cnt <= 0 ? "disabled" : ""} onclick="pvpAdjustCardInDeck('${escAttr(id)}', -1)">－</button>
                  <button class="btn-xs btn-primary" style="padding:4px 8px;" ${cnt >= maxC ? "disabled" : ""} onclick="pvpAdjustCardInDeck('${escAttr(id)}', 1)">＋</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    return `
      <div style="text-align:left;">
        ${presetsHtml}
        ${deckSlotsHtml}
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:5px; margin-bottom:8px;">
          <button class="btn-xs ${deckEditorMode === "tactic" ? "btn-accent2" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="pvpSetDeckEditorMode('tactic')">
            🃏 戦術カード
          </button>
          <button class="btn-xs ${deckEditorMode === "party" ? "btn-accent2" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="pvpSetDeckEditorMode('party')">
            👥 隊員編成
          </button>
          <button class="btn-xs" style="padding:7px 2px; font-size:10.5px;" onclick="switchView('deck')">
            詳細デッキ画面 ↗
          </button>
        </div>
        ${editorBody}
      </div>
    `;
  }

  function renderFriendsSection() {
    const invList = Object.values(incomingInvites);
    const reqList = Object.values(incomingReqs);
    const frList = Object.values(friendsMap);

    return `
      <div style="text-align:left;">
        ${invList.length > 0 ? `
          <div style="margin-bottom:10px;">
            <strong style="font-size:12px; color:#f43f5e; display:block; margin-bottom:5px;">📨 届いている対戦招待（${invList.length}）</strong>
            ${invList.map(inv => `
              <div class="card" style="padding:8px 9px; margin-bottom:5px; border:1.5px solid #f43f5e; background:rgba(244,63,94,0.10);">
                <div style="font-size:11.5px; font-weight:900; margin-bottom:4px;">
                  ⚔️ ${esc(inv.fromName)} からルーム戦の招待！
                </div>
                <div style="font-size:10px; color:var(--muted); margin-bottom:6px;">
                  ルームID：${esc(inv.roomCode)} ／ ${inv.ruleMode === "flat" ? "完全フラット" : "標準ルール"}
                </div>
                <div style="display:grid; grid-template-columns:1.4fr 1fr; gap:5px;">
                  <button class="btn-xs btn-accent2" style="padding:6px;" onclick="pvpAcceptInvite('${escAttr(inv.inviteId)}')">✅ 参加する</button>
                  <button class="btn-xs" style="padding:6px;" onclick="pvpDismissInvite('${escAttr(inv.inviteId)}')">辞退</button>
                </div>
              </div>
            `).join("")}
          </div>
        ` : ""}

        ${reqList.length > 0 ? `
          <div style="margin-bottom:10px;">
            <strong style="font-size:12px; color:#f59e0b; display:block; margin-bottom:5px;">🔔 届いているフレンド申請（${reqList.length}）</strong>
            ${reqList.map(r => `
              <div class="card" style="padding:8px 9px; margin-bottom:5px; border:1.5px solid #f59e0b;">
                <div class="top-row" style="margin-bottom:5px;">
                  <strong style="font-size:12px; cursor:pointer; text-decoration:underline;" onclick="openPlayerIdCard('${escAttr(r.fromUid)}')">
                    🪪 ${esc(r.fromName || "隊長")}（Lv.${Number(r.pioneerLv || 1)}）
                  </strong>
                </div>
                <div style="display:grid; grid-template-columns:1.3fr 1fr; gap:5px;">
                  <button class="btn-xs btn-primary" style="padding:6px;" onclick="pvpAcceptFriend('${escAttr(r.fromUid)}')">✅ 承認</button>
                  <button class="btn-xs" style="padding:6px;" onclick="pvpDeclineFriend('${escAttr(r.fromUid)}')">辞退</button>
                </div>
              </div>
            `).join("")}
          </div>
        ` : ""}

        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:12.5px;">🤝 フレンド一覧（${frList.length}人）</strong>
          <button class="btn-xs" onclick="pvpOpenMyIdCard()">🪪 自分のIDカード</button>
        </div>

        ${frList.length > 0 ? frList.map(f => `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 9px; margin-bottom:6px; border-radius:10px; border:1px solid var(--border); background:var(--surface-sub);">
            <div style="min-width:0; cursor:pointer;" onclick="openPlayerIdCard('${escAttr(f.uid)}')">
              <div style="font-size:12px; font-weight:900;">🪪 ${esc(f.name || "フレンド")}</div>
              <div style="font-size:9.5px; color:var(--muted);">タップでIDカードを表示</div>
            </div>
            <button class="btn-xs btn-accent2" style="flex-shrink:0; padding:6px 10px;" onclick="pvpInviteFriendDirect('${escAttr(f.uid)}', '${escAttr(f.name)}')">
              ⚔️ 対戦招待
            </button>
          </div>
        `).join("") : `
          <div style="padding:18px 10px; text-align:center; font-size:11px; color:var(--muted); background:var(--surface-sub); border-radius:9px;">
            まだフレンドがいません。<br>ランキングで他の隊長の名前をタップするとIDカードからフレンド申請できます！
          </div>
        `}
      </div>
    `;
  }

  function renderPvpPage() {
    const view = ensurePvpPageView();
    if (activeRoomData) {
      renderActiveBattleScreen(view);
      return;
    }

    const myRec = getMyPvpRecord();
    const tier = getPvpRankTier(myRec.rp);
    const totalMatches = myRec.wins + myRec.losses;
    const winRate = totalMatches > 0 ? Math.round((myRec.wins / totalMatches) * 100) : 0;
    const bonusPct = Math.round(calcGrowthBonusRate(myRec.partyPower, "standard") * 100);
    const socialBadgeCnt = Object.keys(incomingReqs).length + Object.keys(incomingInvites).length;
    const waitSec = isMatching ? Math.floor((Date.now() - matchmakingStartedAt) / 1000) : 0;

    let bodyHtml = "";
    if (pvpLobbyTab === "deck") {
      bodyHtml = renderDeckBuilderSection();
    } else if (pvpLobbyTab === "friends") {
      bodyHtml = renderFriendsSection();
    } else {
      const invList = Object.values(incomingInvites);
      bodyHtml = `
        ${invList.length > 0 ? `
          <div style="padding:8px 10px; margin-bottom:8px; border-radius:10px; border:1.5px solid #f43f5e; background:rgba(244,63,94,0.14); text-align:left;">
            <div style="font-size:11.5px; font-weight:900; margin-bottom:5px;">📨 ${esc(invList[0].fromName)} から対戦招待が届いています！</div>
            <div style="display:grid; grid-template-columns:1.4fr 1fr; gap:5px;">
              <button class="btn-xs btn-accent2" style="padding:6px;" onclick="pvpAcceptInvite('${escAttr(invList[0].inviteId)}')">✅ 今すぐ参加</button>
              <button class="btn-xs" style="padding:6px;" onclick="pvpDismissInvite('${escAttr(invList[0].inviteId)}')">辞退</button>
            </div>
          </div>
        ` : ""}

        <!-- 自分の対戦ランクカード -->
        <div style="padding:10px; border-radius:11px; border:2px solid ${tier.color}; background:linear-gradient(135deg, rgba(139,92,246,0.14), rgba(56,189,248,0.12)); text-align:left; margin-bottom:9px;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:13.5px;">${tier.icon} ${tier.name}</strong>
            <span class="tag" style="background:${tier.color}; color:#fff; font-weight:900;">RP ${myRec.rp}</span>
          </div>
          <div style="font-size:10.5px; color:var(--muted); margin-bottom:7px;">
            今季戦績：<strong>${myRec.wins}勝 ${myRec.losses}敗</strong>${totalMatches > 0 ? `（勝率 ${winRate}%）` : ""} ／ 育成補正：<strong>+${bonusPct}%</strong>
          </div>
          <button class="btn-xs btn-primary" style="width:100%; padding:7px; font-size:11.5px;" onclick="openRankingHubPage('pvp')">
            🏆 オンライン対戦ランキングを見る
          </button>
        </div>

        <!-- ランク戦 -->
        <div class="card" style="padding:10px; margin-bottom:8px; border:1.5px solid #f59e0b; text-align:left;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:13px;">🏆 ランク戦（自動マッチング）</strong>
            <span class="tag" style="background:#f59e0b; color:#111; font-weight:900;">RP変動あり</span>
          </div>
          <div style="font-size:10.5px; color:var(--muted); margin-bottom:7px; line-height:1.45;">
            PS重視の標準化ルール（基礎ステ共通＋育成最大+25%・同時3枚読み合い）で全国の隊長と真剣勝負！
          </div>
          ${isMatching ? `
            <div style="text-align:center; padding:8px; border-radius:8px; background:var(--surface-sub); margin-bottom:6px; font-size:11.5px; font-weight:900;">
              🔍 対戦相手を探しています……（${waitSec}秒）
            </div>
            <button class="btn-xs" style="width:100%; padding:8px;" onclick="pvpCancelMatchmaking()">マッチングをキャンセル</button>
          ` : `
            <button class="btn-xs btn-accent2" style="width:100%; padding:10px; font-size:12.5px;" onclick="pvpStartRankMatch()">
              ⚔️ ランク戦マッチング開始！
            </button>
          `}
        </div>

        <!-- ルーム戦 -->
        <div class="card" style="padding:10px; margin-bottom:8px; border:1.5px solid #38bdf8; text-align:left;">
          <div class="top-row" style="margin-bottom:5px;">
            <strong style="font-size:13px;">🏠 ルーム戦（フレンド・合言葉対戦）</strong>
            <span class="tag" style="background:#0284c7; color:#fff; font-weight:900;">RP変動なし</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:7px;">
            <button class="btn-xs ${roomRuleChoice === "standard" ? "btn-primary" : ""}" style="padding:6px 3px; font-size:10px;" onclick="pvpSetRoomRule('standard')">
              ⚖️ 標準（育成+25%迄）
            </button>
            <button class="btn-xs ${roomRuleChoice === "flat" ? "btn-primary" : ""}" style="padding:6px 3px; font-size:10px;" onclick="pvpSetRoomRule('flat')">
              🎯 完全フラット（純PS）
            </button>
          </div>
          <button class="btn-xs btn-primary" style="width:100%; padding:8px; font-size:12px; margin-bottom:7px;" onclick="pvpCreateRoom()">
            🏠 ルームを作成する（招待・ID発行）
          </button>
          <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:5px;">
            <input id="pvp-join-code-input" type="text" value="${esc(joinRoomInput)}" placeholder="5桁のルームID" oninput="pvpOnCodeInput(this.value)" style="padding:7px 8px; border-radius:8px; border:1.5px solid var(--border); background:var(--surface-sub); color:var(--ink); font-size:12px;" />
            <button class="btn-xs btn-accent2" style="padding:7px; font-size:11.5px;" onclick="pvpJoinRoomFromInput()">
              🔑 入室する
            </button>
          </div>
        </div>

        <!-- 模擬戦（練習） -->
        <button class="btn-xs" style="width:100%; padding:9px; font-size:11.5px; font-weight:900;" onclick="pvpStartAiPractice()">
          🤖 戦術シミュレーターで模擬戦（1人でデッキ＆読み合いテスト）
        </button>
      `;
    }

    view.innerHTML = `
      <div class="card" style="padding:11px;">
        <div class="top-row" style="margin-bottom:8px;">
          <strong style="font-size:15px;">⚔️ オンライン対戦</strong>
          <button class="btn-xs" onclick="switchView('home')">← 拠点へ</button>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr 1.15fr; gap:5px; margin-bottom:9px;">
          <button class="btn-xs ${pvpLobbyTab === "match" ? "btn-primary" : ""}" style="padding:8px 3px; font-size:11px;" onclick="pvpSwitchLobbyTab('match')">
            ⚔️ 対戦
          </button>
          <button class="btn-xs ${pvpLobbyTab === "deck" ? "btn-primary" : ""}" style="padding:8px 3px; font-size:11px;" onclick="pvpSwitchLobbyTab('deck')">
            🃏 デッキ編成
          </button>
          <button class="btn-xs ${pvpLobbyTab === "friends" ? "btn-primary" : ""}" style="padding:8px 3px; font-size:11px; position:relative;" onclick="pvpSwitchLobbyTab('friends')">
            🤝 フレンド${socialBadgeCnt > 0 ? ` (${socialBadgeCnt})` : ""}
          </button>
        </div>

        ${bodyHtml}
      </div>
    `;
  }

    function isPvpArenaVisible() {
    const arenaView = findNativeArenaView();
    if (arenaView) {
      return arenaView.classList.contains("active") || arenaView.offsetParent !== null;
    }
    const fallback = document.getElementById("view-online-pvp");
    return !!(fallback && fallback.classList.contains("active"));
  }

  function renderPvpPageIfVisible() {
    if (isPvpArenaVisible()) {
      renderPvpPage();
    }
  }

  function openOnlinePvpPage(tab = "match") {
    if (["match", "deck", "friends"].includes(tab)) pvpLobbyTab = tab;
    document.querySelectorAll(".modal-overlay.active, .modal.active").forEach(m => m.classList.remove("active"));

    const arenaView = findNativeArenaView();
    if (arenaView && typeof window.switchView === "function") {
      const targetName = arenaView.id.replace(/^view-/, "");
      window.switchView(targetName);
      if (!arenaView.classList.contains("active")) {
        document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
        arenaView.classList.add("active");
      }
    } else {
      ensurePvpPageView();
      document.querySelectorAll("[id^='view-']").forEach(v => v.classList.remove("active"));
      document.getElementById("view-online-pvp")?.classList.add("active");
    }

    if (typeof playSfx === "function") playSfx("switch");
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) {}

    publishMyProfile();
    pollSocialData();
    renderPvpPage();
  }

  // =========================================================
  // PART 7: トップバーの⚔️ボタン撤去 ＆ 既存アリーナタブへ統合
  // =========================================================
  function injectTopbarPvpButton() {
    // トップバーの対戦ボタンは置かない（既存があれば削除）
    document.getElementById("btn-topbar-online-pvp")?.remove();
    refreshSocialDots();
  }

  function refreshSocialDots() {
    const hasAlert = Object.keys(incomingReqs).length > 0 || Object.keys(incomingInvites).length > 0;
    const arenaBtns = Array.from(document.querySelectorAll("button")).filter(btn => {
      if (btn.closest("#view-arena, #view-online-pvp, #view-ranking-hub")) return false;
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      return /switchView\(\s*['"]arena['"]\s*\)|openArena/i.test(oc) || txt.includes("アリーナ");
    });

    arenaBtns.forEach(btn => {
      const old = btn.querySelector(":scope > .pvp-social-dot");
      if (!hasAlert) { if (old) old.remove(); return; }
      if (window.getComputedStyle(btn).position === "static") btn.style.position = "relative";
      if (!old) {
        const dot = document.createElement("span");
        dot.className = "pvp-social-dot";
        dot.style.cssText = "position:absolute; top:2px; right:2px; width:9px; height:9px; border-radius:50%; background:#ff2e4c; border:1.5px solid #fff; box-shadow:0 0 6px rgba(255,46,76,0.85); pointer-events:none; z-index:30;";
        btn.appendChild(dot);
      }
    });
  }

  function installHooks() {
    if (typeof window.switchView === "function" && !window.switchView._pvpSocialHooked) {
      const origSw = window.switchView;
      window.switchView = function(viewName) {
        if (viewName === "online-pvp") {
          openOnlinePvpPage(pvpLobbyTab);
          return;
        }
        document.getElementById("view-online-pvp")?.classList.remove("active");
        const r = origSw.apply(this, arguments);

        if (String(viewName || "").toLowerCase().includes("arena")) {
          publishMyProfile();
          pollSocialData();
          renderPvpPage();
          setTimeout(renderPvpPageIfVisible, 40);
        }
        setTimeout(injectTopbarPvpButton, 40);
        return r;
      };
      window.switchView._pvpSocialHooked = true;
    }

    // 元のアリーナ描画関数が走ってもオンライン対戦UIを維持
    ["renderArenaView", "renderArena", "openArenaView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._pvpSocialHooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(renderPvpPageIfVisible, 20);
          return r;
        };
        window[fnName]._pvpSocialHooked = true;
      }
    });

    if (typeof window.renderTopBar === "function" && !window.renderTopBar._pvpSocialHooked) {
      const origTop = window.renderTopBar;
      window.renderTopBar = function() {
        const r = origTop.apply(this, arguments);
        setTimeout(injectTopbarPvpButton, 40);
        return r;
      };
      window.renderTopBar._pvpSocialHooked = true;
    }

    if (!window._pvpSocialPollingStarted) {
      window._pvpSocialPollingStarted = true;
      setTimeout(() => {
        publishMyProfile();
        pollSocialData();
        fetchPvpRankingList(getCurrentSeasonId(), true);
      }, 2400);
      setInterval(() => {
        if (!document.hidden) pollSocialData();
      }, 25000);
    }

    injectTopbarPvpButton();
    renderPvpPageIfVisible();
  }

  // グローバルハンドラ公開
  window.openPlayerIdCard = openPlayerIdCard;
  window.openOnlinePvpPage = openOnlinePvpPage;
  window.pvpSwitchLobbyTab = (t) => { pvpLobbyTab = t; playSfx?.("tap"); if (t === "friends") pollSocialData(); renderPvpPage(); };
  window.pvpSetRoomRule = (m) => { roomRuleChoice = m; playSfx?.("tap"); renderPvpPage(); };
  window.pvpOnCodeInput = (v) => { joinRoomInput = v; };
  window.pvpStartRankMatch = startRankMatchmaking;
  window.pvpCancelMatchmaking = () => stopMatchmaking(true);
  window.pvpCreateRoom = () => createCustomRoom(roomRuleChoice);
  window.pvpJoinRoomFromInput = () => joinCustomRoomByCode(joinRoomInput);
  window.pvpStartAiPractice = startAiPracticeMatch;
  window.pvpLeaveRoom = () => leaveActiveRoom(true);
  window.pvpSurrenderMatch = surrenderActiveMatch;
  window.pvpCopyRoomCode = (code) => {
    try { navigator.clipboard?.writeText(code); } catch (_) {}
    showToast?.(`📋 ルームID「${code}」をコピーしました！`);
  };
  window.pvpSendInviteForCurrentRoom = (uid, name) => {
    if (!activeRoomData) return;
    sendPvpInviteToFriend(uid, name, activeRoomData.roomId, activeRoomData.roomCode, activeRoomData.ruleMode);
  };
  window.pvpInviteFriendDirect = async (uid, name) => {
    document.getElementById("modal-player-idcard")?.classList.remove("active");
    openOnlinePvpPage("match");
    await createCustomRoom(roomRuleChoice, uid, name);
  };
  window.pvpAcceptInvite = acceptPvpInvite;
  window.pvpDismissInvite = dismissPvpInvite;
  window.pvpSendFriendReq = sendFriendRequest;
  window.pvpAcceptFriend = acceptFriendRequest;
  window.pvpDeclineFriend = declineFriendRequest;
  window.pvpRemoveFriend = removeFriend;
  window.pvpEditMyComment = pvpEditMyComment;
  window.pvpOpenMyIdCard = () => openPlayerIdCard(getOrCreateUid(), buildMyProfilePayload());

  window.pvpSetDeckEditorMode = (m) => { deckEditorMode = m; playSfx?.("tap"); renderPvpPage(); };
  window.pvpSelectDeckSlot = pvpSelectDeckSlot;
  window.pvpLoadPreset = pvpLoadPreset;
  window.pvpAdjustCardInDeck = pvpAdjustCardInDeck;
  window.pvpTogglePartyChar = pvpTogglePartyChar;

  window.pvpToggleHandCard = (idx) => {
    if (!activeRoomData || activeRoomData.phase !== "select" || hasSubmittedTurn === activeRoomData.turn) return;
    const isHost = activeRole === "host" || activeRole === "ai_local";
    const me = isHost ? activeRoomData.hostState : activeRoomData.guestState;
    const pos = selectedQueueIndices.indexOf(idx);
    if (pos >= 0) {
      selectedQueueIndices.splice(pos, 1);
    } else {
      if (selectedQueueIndices.length >= 3) return;
      let usedAp = 0;
      selectedQueueIndices.forEach(i => { if (me.hand[i]) usedAp += me.hand[i].cost; });
      if ((me.hand[idx]?.cost || 0) > me.ap - usedAp) {
        showToast?.("APが足りません");
        return;
      }
      selectedQueueIndices.push(idx);
    }
    playSfx?.("tap");
    renderPvpPage();
  };
  window.pvpClearQueue = () => { selectedQueueIndices = []; useExThisTurn = false; playSfx?.("tap"); renderPvpPage(); };
  window.pvpToggleExUlt = () => { useExThisTurn = !useExThisTurn; playSfx?.("tap"); renderPvpPage(); };
  window.pvpCommitTurn = submitPvpTurnAction;

  window.MF_PVP_SOCIAL = {
    openPlayerIdCard,
    openOnlinePvpPage,
    getMyPvpRecord,
    getPvpRankTier,
    fetchPvpRankingList,
    fetchPvpArchives,
    submitPvpRanking,
    markPvpRankingSeen,
    publishMyProfile,
    getCache: () => pvpRankCache,
    isLoading: () => pvpRankLoading,
    isUnread: () => pvpRankUnread
  };

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 450);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
