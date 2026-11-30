// =========================================================
// 🏆 オンライン対戦：月次シーズン決算（豪華報酬＆限定称号）
// 📊 通算キャリア指標（アリーナ＆指揮官IDカード連動）
// =========================================================
(function installPvpSeasonRewardsAndCareer() {
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";

  const SEASON_TIERS = [
    {
      min: 2000, level: 6, id: "gm", name: "グランドマスター", icon: "👑",
      color: "#f43f5e", bg: "linear-gradient(135deg,#ec4899,#8b5cf6,#06b6d4,#f59e0b)",
      rewards: { gems: 3200, rainbow: 3, crests: 600, tickets: 20, cores: 0, credits: 500000 },
      titleSuffix: "対人覇王"
    },
    {
      min: 1750, level: 5, id: "master", name: "マスター", icon: "🌌",
      color: "#a855f7", bg: "linear-gradient(135deg,#4c1d95,#9333ea,#ec4899)",
      rewards: { gems: 2400, rainbow: 2, crests: 400, tickets: 15, cores: 0, credits: 350000 },
      titleSuffix: "戦場の支配者"
    },
    {
      min: 1500, level: 4, id: "diamond", name: "ダイヤ", icon: "💎",
      color: "#38bdf8", bg: "linear-gradient(135deg,#0c4a6e,#0284c7,#38bdf8)",
      rewards: { gems: 1600, rainbow: 1, crests: 250, tickets: 10, cores: 0, credits: 250000 },
      titleSuffix: "蒼穹の決闘者"
    },
    {
      min: 1300, level: 3, id: "platinum", name: "プラチナ", icon: "💠",
      color: "#14b8a6", bg: "linear-gradient(135deg,#115e59,#0d9488,#2dd4bf)",
      rewards: { gems: 1100, rainbow: 0, crests: 180, tickets: 8, cores: 40, credits: 180000 },
      titleSuffix: "白金の戦術家"
    },
    {
      min: 1150, level: 2, id: "gold", name: "ゴールド", icon: "🥇",
      color: "#f59e0b", bg: "linear-gradient(135deg,#78350f,#d97706,#fbbf24)",
      rewards: { gems: 800, rainbow: 0, crests: 120, tickets: 5, cores: 25, credits: 120000 },
      titleSuffix: "黄金の闘士"
    },
    {
      min: 1000, level: 1, id: "silver", name: "シルバー", icon: "🥈",
      color: "#94a3b8", bg: "linear-gradient(135deg,#334155,#64748b,#cbd5e1)",
      rewards: { gems: 500, rainbow: 0, crests: 70, tickets: 3, cores: 15, credits: 80000 },
      titleSuffix: "白銀の挑戦者"
    },
    {
      min: 0, level: 0, id: "bronze", name: "ブロンズ", icon: "🥉",
      color: "#b45309", bg: "linear-gradient(135deg,#451a03,#92400e,#d97706)",
      rewards: { gems: 300, rainbow: 0, crests: 40, tickets: 2, cores: 0, credits: 50000 },
      titleSuffix: "前線決闘者"
    }
  ];

  const CAREER_MILESTONES = [
    { id: "c_win_10",  check: c => c.totalWins >= 10,   title: "⚔️ 通算10勝・熟練決闘者" },
    { id: "c_win_30",  check: c => c.totalWins >= 30,   title: "🔥 通算30勝・歴戦の指揮官" },
    { id: "c_win_50",  check: c => c.totalWins >= 50,   title: "⚡ 通算50勝・常勝の戦術家" },
    { id: "c_win_100", check: c => c.totalWins >= 100,  title: "👑 通算100勝・不滅の伝説" },
    { id: "c_master",  check: c => c.masterCount >= 1,  title: "🌌 生涯マスター到達者" },
    { id: "c_gm",      check: c => c.gmCount >= 1,      title: "👑 生涯グランドマスター" }
  ];

  let _obsTimer = null;
  let _autoPopupDone = false;
  let _lastCareerSyncSig = "";
  let _careerModalTab = "career"; // "career" | "rewards"
  let _idCardCache = {};

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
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
    try {
      const ev = typeof window.getCurrentActiveEvent === "function" ? window.getCurrentActiveEvent() : null;
      const m = String(ev?.id || "").match(/(\d{4})[_-](\d{2})/);
      if (m) { year = Number(m[1]); month = Number(m[2]); }
    } catch (_) {}
    const id = `${year}_${String(month).padStart(2, "0")}`;
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);
    const daysLeft = Math.max(0, Math.ceil((endOfMonth.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
    return { id, year, month, label: `${year}年${month}月シーズン`, daysLeft };
  }

  function formatSeasonLabel(sid) {
    const m = String(sid || "").match(/(\d{4})[_-](\d{2})/);
    if (m) return `${m[1]}年${Number(m[2])}月`;
    return String(sid || "");
  }

  function getTierForRp(rp) {
    const val = Number(rp ?? 1000);
    return SEASON_TIERS.find(t => val >= t.min) || SEASON_TIERS[SEASON_TIERS.length - 1];
  }

  function formatRewardsSummary(rw) {
    if (!rw) return "";
    const parts = [];
    if (rw.gems)    parts.push(`💎${rw.gems.toLocaleString()}`);
    if (rw.rainbow) parts.push(`🌈虹コア×${rw.rainbow}`);
    if (rw.crests)  parts.push(`💠クレスト×${rw.crests.toLocaleString()}`);
    if (rw.tickets) parts.push(`🎟️パック券×${rw.tickets}`);
    if (rw.cores)   parts.push(`💠元素コア×${rw.cores}`);
    if (rw.credits) parts.push(`🪙${(rw.credits / 10000).toFixed(0)}万`);
    return parts.join(" / ");
  }

  function grantTitleSafe(titleStr) {
    if (!titleStr || typeof state === "undefined" || !state) return false;
    state.unlockedTitles = Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ["第7小隊・新任隊長"];
    let added = false;
    if (!state.unlockedTitles.includes(titleStr)) {
      state.unlockedTitles.push(titleStr);
      added = true;
    }
    if (Array.isArray(state.titles) && !state.titles.includes(titleStr)) {
      state.titles.push(titleStr);
    }
    return added;
  }

  // =========================================================
  // PART 1: 📊 通算キャリア指標の集計＆永続化
  // =========================================================
  function computeCareerStats() {
    const empty = {
      totalWins: 0, totalLosses: 0, totalMatches: 0, winRate: 0,
      bestRp: 1000, bestTier: getTierForRp(1000), bestStreak: 0,
      gmCount: 0, masterCount: 0, seasonsPlayed: 0, history: []
    };
    if (typeof state === "undefined" || !state) return empty;

    state.onlinePvp = state.onlinePvp || {};
    state.onlinePvp.seasons = state.onlinePvp.seasons || {};
    const seasons = state.onlinePvp.seasons;

    let totalWins = 0;
    let totalLosses = 0;
    let bestRp = 1000;
    let maxStreakObserved = Number(state.onlinePvp.careerBestStreak || 0);
    let gmCount = 0;
    let masterCount = 0;
    let seasonsPlayed = 0;
    const history = [];

    const keys = Object.keys(seasons).sort().reverse();
    keys.forEach(sid => {
      const s = seasons[sid];
      if (!s || typeof s !== "object") return;
      const w = Math.max(0, Math.floor(Number(s.wins || 0)));
      const l = Math.max(0, Math.floor(Number(s.losses || 0)));
      const rp = Math.max(0, Math.floor(Number(s.rp ?? 1000)));
      const maxRp = Math.max(rp, Math.floor(Number(s.maxRp ?? rp)));
      const streak = Math.max(0, Math.floor(Number(s.streak || 0)));

      totalWins += w;
      totalLosses += l;
      if (streak > maxStreakObserved) maxStreakObserved = streak;

      if (w + l > 0) {
        seasonsPlayed += 1;
        if (maxRp > bestRp) bestRp = maxRp;
        if (maxRp >= 2000) gmCount += 1;
        if (maxRp >= 1750) masterCount += 1;
      }

      const tier = getTierForRp(maxRp);
      history.push({
        sid,
        label: formatSeasonLabel(sid),
        wins: w,
        losses: l,
        rp,
        maxRp,
        tier,
        rewarded: !!s.rewarded
      });
    });

    if (maxStreakObserved !== Number(state.onlinePvp.careerBestStreak || 0)) {
      state.onlinePvp.careerBestStreak = maxStreakObserved;
    }

    const totalMatches = totalWins + totalLosses;
    const winRate = totalMatches > 0 ? Math.round((totalWins / totalMatches) * 100) : 0;
    const bestTier = getTierForRp(bestRp);

    const summary = {
      totalWins,
      totalLosses,
      totalMatches,
      winRate,
      bestRp,
      bestTier,
      bestStreak: maxStreakObserved,
      gmCount,
      masterCount,
      seasonsPlayed,
      history
    };

    // 通算キャリア称号の自動解放チェック
    CAREER_MILESTONES.forEach(ms => {
      if (ms.check(summary)) {
        if (grantTitleSafe(ms.title) && typeof showToast === "function") {
          showToast(`🏅 通算対戦称号『${ms.title}』を獲得しました！`);
        }
      }
    });

    state.onlinePvp.career = {
      totalWins,
      totalLosses,
      bestRp,
      bestStreak: maxStreakObserved,
      gmCount,
      masterCount,
      seasonsPlayed
    };

    return summary;
  }

  // Firebase の profiles/{uid} へ通算キャリア指標を自動同期
  async function syncCareerToFirebaseProfile(force = false) {
    const baseUrl = getFirebaseBaseUrl();
    const uid = state?.onlineRankingUid;
    if (!baseUrl || !uid) return;

    const c = computeCareerStats();
    const name = String(
      state.playerName || state.captainName || state.commanderName || state.userName || state.name || "第7小隊隊長"
    ).trim().slice(0, 16);

    const sig = `${c.totalWins}:${c.totalLosses}:${c.bestRp}:${c.bestStreak}:${c.gmCount}:${c.masterCount}`;
    if (!force && sig === _lastCareerSyncSig) return;
    _lastCareerSyncSig = sig;

    const patch = {
      uid: String(uid),
      name,
      careerWins: c.totalWins,
      careerLosses: c.totalLosses,
      careerBestRp: c.bestRp,
      careerBestStreak: c.bestStreak,
      careerGmCount: c.gmCount,
      careerMasterCount: c.masterCount,
      careerSeasons: c.seasonsPlayed
    };
    _idCardCache[uid] = patch;

    try {
      await fetch(`${baseUrl}/profiles/${encodeURIComponent(uid)}.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch)
      });
    } catch (_) {}
  }

  // =========================================================
  // PART 2: 🎁 終了済みシーズンの自動検知＆豪華報酬受取
  // =========================================================
  function getUnclaimedEndedSeasons() {
    if (typeof state === "undefined" || !state || !state.onlinePvp?.seasons) return [];
    const curSid = getCurrentSeasonMeta().id;
    const seasons = state.onlinePvp.seasons;
    const pending = [];

    Object.keys(seasons).sort().forEach(sid => {
      if (sid >= curSid) return;
      const s = seasons[sid];
      if (!s || typeof s !== "object" || s.rewarded) return;

      const played = Number(s.wins || 0) + Number(s.losses || 0);
      if (played <= 0) {
        // 1戦も参加していない過去シーズンは静かに完了扱い
        s.rewarded = true;
        return;
      }

      const maxRp = Math.max(Number(s.rp ?? 1000), Number(s.maxRp ?? 1000));
      const tier = getTierForRp(maxRp);
      const ymLabel = formatSeasonLabel(sid);
      const titleStr = `${tier.icon} ${ymLabel}・${tier.titleSuffix}`;

      pending.push({
        sid,
        ymLabel,
        wins: Number(s.wins || 0),
        losses: Number(s.losses || 0),
        finalRp: Number(s.rp ?? 1000),
        maxRp,
        tier,
        rewards: tier.rewards,
        titleStr
      });
    });

    return pending;
  }

  function claimAllPendingSeasonRewards() {
    const list = getUnclaimedEndedSeasons();
    if (!list.length || typeof state === "undefined" || !state) {
      document.getElementById("modal-pvp-season-settlement")?.remove();
      return;
    }

    const totals = { gems: 0, rainbow: 0, crests: 0, tickets: 0, cores: 0, credits: 0 };
    const titles = [];

    list.forEach(item => {
      const s = state.onlinePvp.seasons[item.sid];
      if (!s || s.rewarded) return;
      s.rewarded = true;
      s.rewardedAt = Date.now();
      s.rewardedTier = item.tier.id;

      const rw = item.rewards;
      totals.gems    += rw.gems || 0;
      totals.rainbow += rw.rainbow || 0;
      totals.crests  += rw.crests || 0;
      totals.tickets += rw.tickets || 0;
      totals.cores   += rw.cores || 0;
      totals.credits += rw.credits || 0;

      grantTitleSafe(item.titleStr);
      titles.push(item.titleStr);
    });

    state.gems         = Number(state.gems || 0) + totals.gems;
    state.rainbowCores = Number(state.rainbowCores || 0) + totals.rainbow;
    state.arcCrests    = Number(state.arcCrests || 0) + totals.crests;
    state.cardTickets  = Number(state.cardTickets || 0) + totals.tickets;
    state.cores        = Number(state.cores || 0) + totals.cores;
    state.credits      = Number(state.credits || 0) + totals.credits;

    computeCareerStats();
    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("win");
    if (typeof renderTopBar === "function") renderTopBar();

    document.getElementById("modal-pvp-season-settlement")?.remove();
    refreshSeasonRewardDots();
    injectArenaCareerPanel();

    if (typeof showToast === "function") {
      showToast(`🏆 シーズン報酬を獲得！ ${formatRewardsSummary(totals)} ＋ 限定称号『${titles[titles.length - 1]}』`);
    }
  }

  function openSeasonSettlementModal() {
    const pending = getUnclaimedEndedSeasons();
    if (!pending.length) return;

    document.getElementById("modal-pvp-season-settlement")?.remove();
    const curMeta = getCurrentSeasonMeta();

    const modal = document.createElement("div");
    modal.id = "modal-pvp-season-settlement";
    modal.className = "modal-overlay active";
    modal.style.zIndex = "2200";

    const cardsHtml = pending.map(item => `
      <div style="padding:11px; margin-bottom:9px; border-radius:11px; border:2px solid ${item.tier.color}; background:linear-gradient(145deg, rgba(15,23,42,0.92), rgba(30,41,59,0.94)); color:#fff; text-align:left;">
        <div class="top-row" style="margin-bottom:5px;">
          <strong style="font-size:13px; color:#f8fafc;">🗓️ ${esc(item.ymLabel)}シーズン 結果</strong>
          <span class="tag" style="background:${item.tier.bg}; color:#fff; font-weight:900;">${item.tier.icon} ${item.tier.name}</span>
        </div>
        <div style="font-size:11px; color:#cbd5e1; margin-bottom:7px;">
          最高到達RP：<strong>${item.maxRp.toLocaleString()}</strong>（最終 ${item.finalRp.toLocaleString()}） ／ 戦績：<strong>${item.wins}勝 ${item.losses}敗</strong>
        </div>
        <div style="padding:7px 9px; border-radius:8px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.16); font-size:11px; line-height:1.55;">
          <div style="color:#fde047; font-weight:900; margin-bottom:2px;">🎁 到達ランク報酬</div>
          <div>${formatRewardsSummary(item.rewards)}</div>
          <div style="margin-top:4px; color:#f9a8d4; font-weight:900;">🏅 限定称号：${esc(item.titleStr)}</div>
        </div>
      </div>
    `).join("");

    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; overflow-y:auto; border:2.5px solid #f59e0b;">
        <div style="text-align:center; margin-bottom:10px;">
          <div style="font-size:24px; margin-bottom:2px;">🏆✨</div>
          <strong style="font-size:16px;">オンライン対戦 シーズン決算！</strong>
          <div style="font-size:11px; color:var(--muted); margin-top:3px;">
            ${esc(curMeta.label)}が開幕！全員RP 1,000から再スタートします。<br>前シーズンの到達ランク報酬と限定称号をお受け取りください！
          </div>
        </div>

        ${cardsHtml}

        <button class="btn-xs btn-accent2" style="width:100%; padding:12px; font-size:13.5px; font-weight:900;" onclick="pvpClaimSeasonSettlement()">
          🎁 豪華報酬＆限定称号をすべて受け取る！
        </button>
      </div>
    `;

    document.body.appendChild(modal);
    if (typeof playSfx === "function") playSfx("win");
  }

  // =========================================================
  // PART 3: 📊 通算キャリア ＆ シーズン報酬一覧モーダル
  // =========================================================
  function ensureCareerModal() {
    let modal = document.getElementById("modal-pvp-career-hub");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-pvp-career-hub";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1360";
      modal.onclick = () => modal.classList.remove("active");
      modal.innerHTML = `<div id="modal-pvp-career-hub-box" class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; overflow-y:auto; text-align:left;"></div>`;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function renderCareerModal() {
    const box = document.getElementById("modal-pvp-career-hub-box");
    if (!box) return;

    const c = computeCareerStats();
    const curMeta = getCurrentSeasonMeta();
    const curSeason = state?.onlinePvp?.seasons?.[curMeta.id] || { rp: 1000, maxRp: 1000, wins: 0, losses: 0 };
    const curMaxRp = Math.max(Number(curSeason.rp ?? 1000), Number(curSeason.maxRp ?? 1000));
    const curProjectedTier = getTierForRp(curMaxRp);
    const pending = getUnclaimedEndedSeasons();

    let bodyHtml = "";
    if (_careerModalTab === "rewards") {
      bodyHtml = `
        <div style="padding:8px 10px; border-radius:9px; border:1.5px solid ${curProjectedTier.color}; background:rgba(139,92,246,0.10); font-size:10.5px; margin-bottom:9px; line-height:1.5;">
          <strong>${esc(curMeta.label)}</strong>（残り <strong>${curMeta.daysLeft}日</strong> ／ 毎月1日リセット）<br>
          現在の到達予定：<strong style="color:${curProjectedTier.color};">${curProjectedTier.icon} ${curProjectedTier.name}</strong>（今季最高RP ${curMaxRp.toLocaleString()}）<br>
          <span style="color:var(--muted);">※ランク戦を1戦以上プレイしたシーズンの最高到達ランクに応じて報酬と限定称号が付与されます。</span>
        </div>

        <div style="display:flex; flex-direction:column; gap:6px;">
          ${SEASON_TIERS.map(t => {
            const reached = curMaxRp >= t.min && (Number(curSeason.wins || 0) + Number(curSeason.losses || 0) > 0);
            return `
              <div style="padding:8px 9px; border-radius:9px; border:1.5px solid ${reached ? t.color : "var(--border)"}; background:${reached ? "rgba(255,209,59,0.10)" : "var(--surface-sub)"};">
                <div class="top-row" style="margin-bottom:3px;">
                  <strong style="font-size:12px;">${t.icon} ${t.name} <span style="font-size:10px; color:var(--muted);">(RP ${t.min}+)</span></strong>
                  ${reached ? `<span class="tag" style="background:${t.color}; color:#fff; font-weight:900; font-size:9px;">到達済</span>` : ""}
                </div>
                <div style="font-size:10.5px; line-height:1.45;">${formatRewardsSummary(t.rewards)}</div>
                <div style="font-size:10px; color:#d97706; font-weight:800; margin-top:2px;">🏅 称号：${t.icon} ○年○月・${t.titleSuffix}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const historyHtml = c.history.length > 0
        ? c.history.map(h => `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; padding:7px 9px; margin-bottom:5px; border-radius:8px; background:var(--surface-sub); border:1px solid var(--border); font-size:11px;">
              <div>
                <strong>${esc(h.label)}シーズン</strong>
                ${h.sid === curMeta.id ? `<span class="tag" style="background:#10b981; color:#fff; font-size:8.5px; margin-left:4px;">開催中</span>` : ""}
                <div style="font-size:9.5px; color:var(--muted);">${h.wins}勝 ${h.losses}敗 ／ 最高RP ${h.maxRp.toLocaleString()}</div>
              </div>
              <span class="tag" style="background:${h.tier.bg}; color:#fff; font-weight:900; flex-shrink:0;">${h.tier.icon} ${h.tier.name}</span>
            </div>
          `).join("")
        : `<div style="padding:14px; text-align:center; font-size:11px; color:var(--muted);">まだランク戦の記録がありません</div>`;

      const msHtml = CAREER_MILESTONES.map(ms => {
        const done = ms.check(c);
        return `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:5px 8px; margin-bottom:4px; border-radius:7px; background:var(--surface-sub); border:1px solid ${done ? "#10b981" : "var(--border)"}; font-size:10.5px; opacity:${done ? 1 : 0.65};">
            <span>${esc(ms.title)}</span>
            <span class="tag" style="background:${done ? "#10b981" : "var(--surface)"}; color:${done ? "#fff" : "var(--muted)"}; font-size:9px;">${done ? "獲得済" : "未達成"}</span>
          </div>
        `;
      }).join("");

      bodyHtml = `
        ${pending.length > 0 ? `
          <button class="btn-xs btn-accent2" style="width:100%; padding:9px; margin-bottom:9px; font-size:12px;" onclick="document.getElementById('modal-pvp-career-hub').classList.remove('active'); pvpOpenSeasonSettlement();">
            🎁 未受取のシーズン終了報酬があります！（${pending.length}件）
          </button>
        ` : ""}

        <div style="padding:10px; border-radius:11px; border:2px solid ${c.bestTier.color}; background:linear-gradient(135deg, rgba(139,92,246,0.14), rgba(56,189,248,0.12)); margin-bottom:9px;">
          <div class="top-row" style="margin-bottom:5px;">
            <strong style="font-size:12.5px;">🏅 生涯最高ランク</strong>
            <span class="tag" style="background:${c.bestTier.bg}; color:#fff; font-weight:900;">${c.bestTier.icon} ${c.bestTier.name}（RP ${c.bestRp.toLocaleString()}）</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(2,1fr); gap:5px; font-size:10.5px;">
            <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
              <div style="font-size:9.5px; color:var(--muted);">通算戦績</div>
              <strong>${c.totalWins}勝 ${c.totalLosses}敗（勝率 ${c.winRate}%）</strong>
            </div>
            <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
              <div style="font-size:9.5px; color:var(--muted);">最長連勝 / 参戦数</div>
              <strong>${c.bestStreak}連勝 ／ ${c.seasonsPlayed}シーズン</strong>
            </div>
            <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
              <div style="font-size:9.5px; color:var(--muted);">👑 GM到達回数</div>
              <strong>${c.gmCount} 回</strong>
            </div>
            <div style="background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:6px 8px;">
              <div style="font-size:9.5px; color:var(--muted);">🌌 マスター以上</div>
              <strong>${c.masterCount} 回</strong>
            </div>
          </div>
        </div>

        <strong style="font-size:12px; display:block; margin-bottom:5px;">🗓️ シーズン別ヒストリー</strong>
        <div style="margin-bottom:9px;">${historyHtml}</div>

        <strong style="font-size:12px; display:block; margin-bottom:5px;">🏅 通算キャリア称号</strong>
        <div>${msHtml}</div>
      `;
    }

    box.innerHTML = `
      <div class="top-row" style="margin-bottom:8px;">
        <strong style="font-size:14.5px;">📊 対戦キャリア＆シーズン報酬</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-pvp-career-hub').classList.remove('active')">閉じる ✕</button>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:9px;">
        <button class="btn-xs ${_careerModalTab === "career" ? "btn-primary" : ""}" style="padding:7px; font-size:11.5px;" onclick="pvpSwitchCareerTab('career')">📊 通算キャリア</button>
        <button class="btn-xs ${_careerModalTab === "rewards" ? "btn-primary" : ""}" style="padding:7px; font-size:11.5px;" onclick="pvpSwitchCareerTab('rewards')">🎁 シーズン報酬一覧</button>
      </div>

      ${bodyHtml}
    `;
  }

  function openCareerHubModal(tab = "career") {
    _careerModalTab = tab === "rewards" ? "rewards" : "career";
    const modal = ensureCareerModal();
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("switch");
    renderCareerModal();
  }

  // =========================================================
  // PART 4: 🖥️ アリーナロビー＆指揮官IDカードへのUI自動統合
  // =========================================================
  function injectArenaCareerPanel() {
    const container = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!container || container.offsetParent === null) return;
    if (typeof state === "undefined" || !state) return;

    // 対戦ロビーの「対戦」タブが表示中のみ挿入（バトル中や別タブでは出さない）
    const rankBtn = Array.from(container.querySelectorAll("button")).find(b => (b.textContent || "").includes("オンライン対戦ランキングを見る"));
    const rankCard = rankBtn?.parentElement;
    if (!rankCard || !rankCard.parentElement) return;

    const c = computeCareerStats();
    const curMeta = getCurrentSeasonMeta();
    const pending = getUnclaimedEndedSeasons();
    const sig = `${curMeta.id}:${curMeta.daysLeft}:${c.totalWins}:${c.totalLosses}:${c.bestRp}:${c.bestStreak}:${c.gmCount}:${pending.length}`;

    let panel = container.querySelector("#pvp-career-summary-box");
    if (panel && panel.dataset.sig === sig) return;

    if (!panel) {
      panel = document.createElement("div");
      panel.id = "pvp-career-summary-box";
      panel.style.cssText = "margin-bottom:9px; text-align:left;";
      rankCard.after(panel);
    }
    panel.dataset.sig = sig;

    panel.innerHTML = `
      ${pending.length > 0 ? `
        <button class="btn-xs btn-accent2" style="width:100%; padding:9px; margin-bottom:7px; font-size:12px; font-weight:900; border:2px solid #ffd13b;" onclick="pvpOpenSeasonSettlement()">
          🎁 前シーズン終了報酬＆限定称号を受け取る！（${pending.length}件）
        </button>
      ` : ""}

      <div class="card" style="padding:9px 10px; border:1.5px solid var(--border); background:var(--surface-sub);">
        <div class="top-row" style="margin-bottom:5px; gap:6px;">
          <strong style="font-size:11.5px;">📊 通算キャリア指標</strong>
          <span class="tag" style="background:rgba(139,92,246,0.16); color:#7c3aed; font-weight:900; font-size:9.5px;">
            ${esc(curMeta.label)}・残り${curMeta.daysLeft}日
          </span>
        </div>

        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:4px; text-align:center; font-size:10px; margin-bottom:7px;">
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:7px; padding:5px 2px;">
            <div style="color:var(--muted); font-size:9px;">通算勝敗</div>
            <strong>${c.totalWins}勝${c.totalLosses}敗</strong>
            <div style="font-size:8.5px; color:#10b981; font-weight:800;">勝率 ${c.winRate}%</div>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:7px; padding:5px 2px;">
            <div style="color:var(--muted); font-size:9px;">生涯最高</div>
            <strong>${c.bestTier.icon} ${c.bestRp}</strong>
            <div style="font-size:8.5px; color:${c.bestTier.color}; font-weight:800;">${c.bestTier.name}</div>
          </div>
          <div style="background:var(--surface); border:1px solid var(--border); border-radius:7px; padding:5px 2px;">
            <div style="color:var(--muted); font-size:9px;">最長連勝/GM</div>
            <strong>${c.bestStreak}連勝</strong>
            <div style="font-size:8.5px; color:#f59e0b; font-weight:800;">GM ${c.gmCount}回</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px;">
          <button class="btn-xs btn-primary" style="padding:6px 4px; font-size:10.5px;" onclick="pvpOpenCareerHub('career')">
            📊 通算詳細・履歴
          </button>
          <button class="btn-xs btn-accent2" style="padding:6px 4px; font-size:10.5px;" onclick="pvpOpenCareerHub('rewards')">
            🎁 シーズン報酬一覧
          </button>
        </div>
      </div>
    `;
  }

  // 指揮官IDカードモーダルに通算キャリア帯を自動表示
  function injectCareerStripIntoIdCard(uid, profData) {
    const box = document.getElementById("modal-player-idcard-box");
    const modal = document.getElementById("modal-player-idcard");
    if (!box || !modal || !modal.classList.contains("active")) return;

    const myUid = String(state?.onlineRankingUid || "");
    const isMe = String(uid || "") === myUid;

    let wins, losses, bestRp, bestStreak, gmCount;
    if (isMe) {
      const c = computeCareerStats();
      wins = c.totalWins; losses = c.totalLosses; bestRp = c.bestRp;
      bestStreak = c.bestStreak; gmCount = c.gmCount;
    } else {
      const p = profData || _idCardCache[uid] || {};
      wins = Number(p.careerWins ?? p.pvpWins ?? p.wins ?? 0);
      losses = Number(p.careerLosses ?? p.pvpLosses ?? p.losses ?? 0);
      bestRp = Number(p.careerBestRp ?? p.maxRp ?? p.pvpRp ?? p.rp ?? 1000);
      bestStreak = Number(p.careerBestStreak || 0);
      gmCount = Number(p.careerGmCount || 0);
    }

    const total = wins + losses;
    const rate = total > 0 ? Math.round((wins / total) * 100) : 0;
    const bestTier = getTierForRp(bestRp);

    let strip = box.querySelector("#idcard-pvp-career-strip");
    if (!strip) {
      strip = document.createElement("div");
      strip.id = "idcard-pvp-career-strip";
      strip.style.cssText = "margin-top:8px; padding:7px 9px; border-radius:9px; border:1.5px solid var(--border); background:var(--surface-sub); text-align:left; font-size:10.5px;";
      const firstCard = box.children[1]; // OPERATOR PASS 本体直下へ配置
      if (firstCard && firstCard.nextSibling) box.insertBefore(strip, firstCard.nextSibling);
      else box.appendChild(strip);
    }

    strip.innerHTML = `
      <div class="top-row" style="margin-bottom:3px;">
        <strong style="font-size:11px;">🏟️ オンライン対戦・通算キャリア</strong>
        <span class="tag" style="background:${bestTier.bg}; color:#fff; font-weight:900; font-size:9px;">生涯最高 ${bestTier.icon} ${bestTier.name}</span>
      </div>
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px; font-size:10px; color:var(--muted);">
        <span>通算：<strong>${wins}勝 ${losses}敗</strong>${total > 0 ? ` (${rate}%)` : ""}</span>
        <span>最高RP：<strong>${bestRp.toLocaleString()}</strong></span>
        ${bestStreak > 0 ? `<span>最長：<strong>${bestStreak}連勝</strong></span>` : ""}
        ${gmCount > 0 ? `<span>👑GM：<strong>${gmCount}回</strong></span>` : ""}
      </div>
    `;
  }

  function refreshSeasonRewardDots() {
    const hasPending = getUnclaimedEndedSeasons().length > 0;
    const arenaBtns = Array.from(document.querySelectorAll("button")).filter(btn => {
      if (btn.closest("#view-arena, #view-online-pvp, #view-ranking-hub")) return false;
      const oc = btn.getAttribute("onclick") || "";
      const txt = (btn.textContent || "").trim();
      return /switchView\(\s*['"]arena['"]\s*\)|openArena/i.test(oc) || txt.includes("アリーナ");
    });

    arenaBtns.forEach(btn => {
      const old = btn.querySelector(":scope > .pvp-season-rw-dot");
      if (!hasPending) { if (old) old.remove(); return; }
      if (window.getComputedStyle(btn).position === "static") btn.style.position = "relative";
      if (!old) {
        const dot = document.createElement("span");
        dot.className = "pvp-season-rw-dot";
        dot.style.cssText = "position:absolute; top:2px; right:2px; width:10px; height:10px; border-radius:50%; background:#f59e0b; border:1.5px solid #fff; box-shadow:0 0 7px rgba(245,158,11,0.9); pointer-events:none; z-index:32;";
        btn.appendChild(dot);
      }
    });
  }

  // =========================================================
  // PART 5: フック登録
  // =========================================================
  function installHooks() {
    // 1. セーブ時に通算キャリアを自動集計＆プロフィールへ反映
    if (typeof window.saveGame === "function" && !window.saveGame._pvpCareerHooked) {
      const origSave = window.saveGame;
      const wrappedSave = function() {
        computeCareerStats();
        const r = origSave.apply(this, arguments);
        setTimeout(() => syncCareerToFirebaseProfile(false), 900);
        return r;
      };
      wrappedSave._pvpCareerHooked = true;
      window.saveGame = wrappedSave;
      try { saveGame = wrappedSave; } catch (_) {}
    }

    // 2. IDカード閲覧時に相手の通算キャリアも取得して表示
    if (typeof window.openPlayerIdCard === "function" && !window.openPlayerIdCard._pvpCareerHooked) {
      const origOpenCard = window.openPlayerIdCard;
      window.openPlayerIdCard = async function(uid, fallbackRow) {
        const r = await origOpenCard.apply(this, arguments);
        injectCareerStripIntoIdCard(uid, fallbackRow);
        const baseUrl = getFirebaseBaseUrl();
        if (baseUrl && uid && String(uid) !== String(state?.onlineRankingUid || "")) {
          try {
            const res = await fetch(`${baseUrl}/profiles/${encodeURIComponent(uid)}.json?t=${Date.now()}`, { cache: "no-store" });
            if (res.ok) {
              const d = await res.json();
              if (d && typeof d === "object") {
                _idCardCache[uid] = d;
                injectCareerStripIntoIdCard(uid, d);
              }
            }
          } catch (_) {}
        }
        return r;
      };
      window.openPlayerIdCard._pvpCareerHooked = true;
    }

    // 3. 画面切替時（アリーナ遷移で未受取のシーズン報酬があれば自動ポップアップ）
    if (typeof window.switchView === "function" && !window.switchView._pvpCareerHooked) {
      const origSw = window.switchView;
      window.switchView = function(viewName) {
        const r = origSw.apply(this, arguments);
        if (String(viewName || "").toLowerCase().includes("arena")) {
          setTimeout(() => {
            injectArenaCareerPanel();
            if (getUnclaimedEndedSeasons().length > 0 && !document.getElementById("modal-pvp-season-settlement")) {
              openSeasonSettlementModal();
            }
          }, 80);
        }
        return r;
      };
      window.switchView._pvpCareerHooked = true;
    }

    // 4. アリーナ内の再描画を検知して通算キャリアパネルを維持
    if (!document._pvpCareerObs && typeof MutationObserver !== "undefined") {
      const obs = new MutationObserver(() => {
        if (_obsTimer) clearTimeout(_obsTimer);
        _obsTimer = setTimeout(() => {
          injectArenaCareerPanel();
          refreshSeasonRewardDots();
        }, 60);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      document._pvpCareerObs = obs;
    }

    computeCareerStats();
    refreshSeasonRewardDots();
    injectArenaCareerPanel();

    // 起動後、未受取の終了済みシーズン報酬があれば自動で決算モーダルを表示
    if (!_autoPopupDone) {
      _autoPopupDone = true;
      setTimeout(() => {
        syncCareerToFirebaseProfile(true);
        if (getUnclaimedEndedSeasons().length > 0 && state?.initialized) {
          openSeasonSettlementModal();
        }
      }, 2600);
    }
  }

  window.pvpOpenCareerHub = openCareerHubModal;
  window.pvpSwitchCareerTab = (t) => { _careerModalTab = t; playSfx?.("tap"); renderCareerModal(); };
  window.pvpOpenSeasonSettlement = openSeasonSettlementModal;
  window.pvpClaimSeasonSettlement = claimAllPendingSeasonRewards;
  window.MF_PVP_CAREER = {
    computeCareerStats,
    getUnclaimedEndedSeasons,
    openCareerHubModal,
    openSeasonSettlementModal
  };

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 550);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
