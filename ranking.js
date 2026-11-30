// =========================================================
// 🏆 ミアズマ・フロンティア オンライン総合ランキング（Firebase対応版）
//   ・無限タワー到達階 / 極限レイド最高DMG / 終焉アビスWAVE / 主力小隊戦力
//   ・極限作戦画面＆トップバーから1タップで開閉
// =========================================================
(function installOnlineRankingSystem() {
  // ▼ STEP 1 でコピーした Firebase Realtime Database の URL をここに貼り付け
  const FIREBASE_DB_URL = "Firebaseのhttps://miasma-ranking-default-rtdb.asia-southeast1.firebasedatabase.app/";

  const RANK_CATEGORIES = [
    { id: "towerFloor", label: "🗼 タワー",   title: "無限の瘴霧タワー 最高到達階" },
    { id: "raidDamage", label: "☄️ レイド",   title: "極限レイド 最高ダメージ" },
    { id: "abyssWave",  label: "🌀 アビス",   title: "終焉アビス 最高到達WAVE" },
    { id: "partyPower", label: "⚔️ 総戦力",   title: "主力小隊 総戦力" }
  ];

  let activeCat = "towerFloor";
  let cachedRows = null;
  let lastFetchTime = 0;
  let isLoading = false;
  let isSubmitting = false;

  function rkEsc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function getBaseUrl() {
    return String(FIREBASE_DB_URL || "").trim().replace(/\/+$/, "");
  }

  function isApiConfigured() {
    const u = getBaseUrl();
    return u.startsWith("https://") && (u.includes("firebaseio.com") || u.includes("firebasedatabase.app"));
  }

  function ensurePlayerUid() {
    if (typeof state === "undefined" || !state) return "guest";
    if (!state.onlineRankingUid) {
      const rand = Math.random().toString(36).slice(2, 10);
      const ts = Date.now().toString(36);
      state.onlineRankingUid = `mf_${ts}_${rand}`;
      if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    }
    return state.onlineRankingUid;
  }

  function getPlayerNameSafe() {
    if (typeof state !== "undefined" && state) {
      const cand = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (cand && String(cand).trim()) return String(cand).trim().slice(0, 16);
    }
    const topEl = document.querySelector("#top-player-name, .player-name, #player-name");
    if (topEl && topEl.textContent.trim()) return topEl.textContent.trim().slice(0, 16);
    return "第7小隊隊長";
  }

  function getPlayerRankSafe() {
    if (typeof state === "undefined" || !state) return 1;
    return Math.max(1, Number(state.rank || state.playerRank || state.commanderRank || state.level || 1));
  }

  function getPlayerTitleSafe() {
    if (typeof state === "undefined" || !state) return "";
    return String(state.activeTitle || state.title || "第7小隊・新任隊長").slice(0, 28);
  }

  function getBestTowerFloor() {
    if (typeof state === "undefined" || !state) return 0;
    const eg = state.endgame || {};
    const tw = (state.tower && typeof state.tower === "object") ? state.tower : {};
    const vals = [
      eg.towerClearedFloor, eg.towerBest, eg.towerMaxFloor, eg.towerBestFloor, eg.maxFloor, eg.towerFloor,
      tw.clearedFloor, tw.maxFloor, tw.bestFloor, tw.best,
      state.towerClearedFloor, state.towerMaxFloor, state.towerBestFloor, state.towerBest
    ];
    if (typeof window.gsGetMiscStats === "function") {
      try {
        const ms = window.gsGetMiscStats();
        if (ms) vals.push(ms.towerFloor, ms.towerBest, ms.maxTowerFloor);
      } catch (_) {}
    }
    return Math.max(0, ...vals.map(v => Math.floor(Number(v || 0))).filter(n => !Number.isNaN(n)));
  }

  function getBestRaidDamage() {
    if (typeof state === "undefined" || !state) return 0;
    const eg = state.endgame || {};
    const rd = (state.raid && typeof state.raid === "object") ? state.raid : {};
    const vals = [
      eg.raidBestScore, eg.raidBest, eg.raidBestDamage, eg.raidHighScore, eg.raidMaxDamage,
      rd.bestScore, rd.bestDamage, rd.highScore, rd.best, rd.maxDamage,
      state.raidBestScore, state.raidBestDamage, state.raidHighScore, state.raidBest
    ];
    [eg.raidRecords, eg.raidBestByBoss, rd.records, state.raidRecords].forEach(obj => {
      if (!obj || typeof obj !== "object") return;
      Object.values(obj).forEach(v => {
        if (typeof v === "number") vals.push(v);
        else if (v && typeof v === "object") vals.push(v.best, v.bestDamage, v.bestScore, v.score, v.damage);
      });
    });
    if (typeof window.gsGetMiscStats === "function") {
      try {
        const ms = window.gsGetMiscStats();
        if (ms) vals.push(ms.raidBest, ms.raidBestScore, ms.raidBestDamage);
      } catch (_) {}
    }
    return Math.max(0, ...vals.map(v => Math.floor(Number(v || 0))).filter(n => !Number.isNaN(n)));
  }

  function getBestAbyssWave() {
    if (typeof state === "undefined" || !state) return 0;
    return Math.max(0, Math.floor(Number(state.endgameInf?.abyssBestWave || 0)));
  }

  function getCurrentPartyPower() {
    if (typeof state === "undefined" || !state || !Array.isArray(state.party)) return 0;
    if (typeof window.calcCharPower !== "function") return 0;
    return Math.floor(state.party.reduce((sum, id) => sum + Number(window.calcCharPower(id) || 0), 0));
  }

  function formatNowJst() {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${mm}/${dd} ${hh}:${mi}`;
  }

  function buildMyPayload() {
    const uid = ensurePlayerUid();
    const prev = Array.isArray(cachedRows) ? cachedRows.find(r => r && r.uid === uid) : null;
    return {
      uid,
      name: getPlayerNameSafe(),
      title: getPlayerTitleSafe(),
      rank: Math.max(Number(prev?.rank || 1), getPlayerRankSafe()),
      towerFloor: Math.max(Number(prev?.towerFloor || 0), getBestTowerFloor()),
      raidDamage: Math.max(Number(prev?.raidDamage || 0), getBestRaidDamage()),
      abyssWave: Math.max(Number(prev?.abyssWave || 0), getBestAbyssWave()),
      partyPower: Math.max(Number(prev?.partyPower || 0), getCurrentPartyPower()),
      updatedAt: formatNowJst()
    };
  }

  function formatMetricValue(catId, val) {
    const n = Math.floor(Number(val || 0));
    if (catId === "towerFloor") return `${n.toLocaleString()} F`;
    if (catId === "abyssWave")  return `WAVE ${n.toLocaleString()}`;
    if (catId === "raidDamage") {
      if (n >= 1e12) return `${(n / 1e12).toFixed(2)}兆 DMG`;
      if (n >= 1e8)  return `${(n / 1e8).toFixed(2)}億 DMG`;
      if (n >= 1e4)  return `${(n / 1e4).toFixed(1)}万 DMG`;
      return `${n.toLocaleString()} DMG`;
    }
    return n.toLocaleString();
  }

  async function fetchOnlineRanking(force = false) {
    if (!isApiConfigured()) {
      cachedRows = [buildMyPayload()];
      renderRankingModalBody();
      return;
    }
    if (isLoading) return;
    if (!force && cachedRows && Date.now() - lastFetchTime < 15000) {
      renderRankingModalBody();
      return;
    }

    isLoading = true;
    renderRankingModalBody();
    try {
      const res = await fetch(`${getBaseUrl()}/ranking.json?t=${Date.now()}`, {
        method: "GET",
        cache: "no-store"
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === "object") {
        cachedRows = Object.values(data).filter(r => r && r.uid);
      } else {
        cachedRows = [];
      }
      lastFetchTime = Date.now();
    } catch (err) {
      if (typeof showToast === "function") showToast("⚠️ ランキングの読み込みに失敗しました（通信またはルール設定を確認してください）");
    } finally {
      isLoading = false;
      renderRankingModalBody();
    }
  }

  async function submitMyRankingScore(silent = false) {
    if (!isApiConfigured()) {
      if (!silent && typeof showToast === "function") {
        showToast("⚙️ ranking.js 先頭の FIREBASE_DB_URL に URL を設定してください");
      }
      return;
    }
    if (isSubmitting) return;
    isSubmitting = true;
    if (!silent) renderRankingModalBody();

    const payload = buildMyPayload();
    try {
      const res = await fetch(`${getBaseUrl()}/ranking/${encodeURIComponent(payload.uid)}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (!silent) {
        if (typeof playSfx === "function") playSfx("gift");
        if (typeof showToast === "function") showToast("📡 最新記録をオンラインランキングへ登録しました！");
        await fetchOnlineRanking(true);
      }
    } catch (err) {
      if (!silent && typeof showToast === "function") showToast("⚠️ スコア送信に失敗しました");
    } finally {
      isSubmitting = false;
      if (!silent) renderRankingModalBody();
    }
  }

  function openOnlineRankingModal(initialCat = "") {
    if (initialCat && RANK_CATEGORIES.some(c => c.id === initialCat)) activeCat = initialCat;

    let modal = document.getElementById("modal-online-ranking");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-online-ranking";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1750";
      modal.onclick = () => modal.classList.remove("active");
      document.body.appendChild(modal);
    }
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("switch");
    renderRankingModalBody();
    fetchOnlineRanking(false);
  }

  function renderRankingModalBody() {
    const modal = document.getElementById("modal-online-ranking");
    if (!modal || !modal.classList.contains("active")) return;

    const my = buildMyPayload();
    const cat = RANK_CATEGORIES.find(c => c.id === activeCat) || RANK_CATEGORIES[0];
    const configured = isApiConfigured();

    const rawList = Array.isArray(cachedRows) ? [...cachedRows] : [];
    const sorted = rawList
      .filter(r => Number(r[cat.id] || 0) > 0 || r.uid === my.uid)
      .sort((a, b) => Number(b[cat.id] || 0) - Number(a[cat.id] || 0));

    const myRankIdx = sorted.findIndex(r => r.uid === my.uid);
    const myRankText = myRankIdx >= 0 ? `${myRankIdx + 1}位 / ${sorted.length}人` : "未登録";

    const listHtml = isLoading && sorted.length === 0
      ? `<div style="padding:26px 10px; text-align:center; font-size:12px; color:var(--muted);">📡 オンラインランキングを読み込み中…</div>`
      : (sorted.length === 0
        ? `<div style="padding:22px 10px; text-align:center; font-size:11.5px; color:var(--muted);">まだ記録がありません。「📡 自分の記録を登録」から1位を目指そう！</div>`
        : sorted.slice(0, 100).map((row, idx) => {
            const rankNum = idx + 1;
            const isMe = row.uid === my.uid;
            const medal = rankNum === 1 ? "🥇" : (rankNum === 2 ? "🥈" : (rankNum === 3 ? "🥉" : `${rankNum}位`));
            const borderCol = isMe
              ? "#10b981"
              : (rankNum === 1 ? "#fbbf24" : (rankNum === 2 ? "#94a3b8" : (rankNum === 3 ? "#f97316" : "var(--border)")));
            const bgCol = isMe
              ? "rgba(16,185,129,0.16)"
              : (rankNum <= 3 ? "rgba(251,191,36,0.10)" : "var(--surface-sub)");

            return `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 9px; border-radius:9px; border:1.5px solid ${borderCol}; background:${bgCol}; text-align:left;">
                <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                  <div style="min-width:34px; text-align:center; font-weight:900; font-size:${rankNum <= 3 ? "16px" : "11.5px"};">
                    ${medal}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-size:12px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${rkEsc(row.name)}${isMe ? ` <span class="tag" style="background:#10b981; color:#fff; font-size:9px;">YOU</span>` : ""}
                    </div>
                    <div style="font-size:9.5px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      開拓Lv.${Number(row.rank || 1)}${row.title ? ` ｜ ${rkEsc(row.title)}` : ""}
                    </div>
                  </div>
                </div>
                <div style="text-align:right; flex-shrink:0;">
                  <div style="font-size:12.5px; font-weight:900; color:${rankNum === 1 ? "#f59e0b" : "var(--accent)"};">
                    ${formatMetricValue(cat.id, row[cat.id])}
                  </div>
                  ${row.updatedAt ? `<div style="font-size:8.5px; color:var(--muted);">${rkEsc(row.updatedAt)}</div>` : ""}
                </div>
              </div>
            `;
          }).join(""));

    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:88dvh; display:flex; flex-direction:column;">
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:15px;">🏆 オンライン総合ランキング</strong>
          <button class="btn-xs" onclick="document.getElementById('modal-online-ranking').classList.remove('active')">閉じる ✕</button>
        </div>

        ${!configured ? `
          <div style="padding:7px 9px; border-radius:8px; background:rgba(245,158,11,0.16); border:1px solid #f59e0b; font-size:10px; text-align:left; margin-bottom:7px; line-height:1.45;">
            ⚙️ <strong>未接続（プレビュー表示）</strong>：<code>ranking.js</code> 先頭の <code>FIREBASE_DB_URL</code> に Firebase URL を貼り付けると全プレイヤーとリアルタイム同期されます。
          </div>
        ` : ""}

        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; margin-bottom:7px;">
          ${RANK_CATEGORIES.map(c => `
            <button class="btn-xs ${activeCat === c.id ? "btn-primary" : ""}" style="padding:6px 2px; font-size:10px;" onclick="rkSwitchCat('${c.id}')">
              ${c.label}
            </button>
          `).join("")}
        </div>

        <div style="padding:8px 10px; border-radius:10px; background:linear-gradient(135deg, rgba(16,185,129,0.14), rgba(56,163,255,0.14)); border:1.5px solid #10b981; margin-bottom:8px; text-align:left;">
          <div class="top-row" style="font-size:11px; margin-bottom:4px;">
            <strong>${cat.title}</strong>
            <span class="tag" style="background:#10b981; color:#fff; font-weight:900;">現在：${myRankText}</span>
          </div>
          <div style="margin-bottom:6px; font-size:11px;">
            あなた（<strong>${rkEsc(my.name)}</strong>）：<strong style="font-size:13px; color:#059669;">${formatMetricValue(cat.id, my[cat.id])}</strong>
          </div>
          <div style="display:grid; grid-template-columns:1.6fr 1fr; gap:5px;">
            <button class="btn-xs btn-accent2" style="padding:7px; font-size:11px;" ${isSubmitting ? "disabled" : ""} onclick="rkSubmitMyScore()">
              ${isSubmitting ? "📡 送信中…" : "📡 自分の記録を登録・更新"}
            </button>
            <button class="btn-xs btn-primary" style="padding:7px; font-size:11px;" ${isLoading ? "disabled" : ""} onclick="rkReload()">
              ${isLoading ? "読込中…" : "🔄 最新を取得"}
            </button>
          </div>
        </div>

        <div style="flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:5px; padding-right:2px;">
          ${listHtml}
        </div>
      </div>
    `;
  }

  function injectRankingButtons() {
    const egView = document.getElementById("view-endgame");
    if (egView && !document.getElementById("btn-endgame-online-ranking")) {
      const box = document.createElement("div");
      box.id = "btn-endgame-online-ranking";
      box.style.cssText = "margin-bottom:8px;";
      box.innerHTML = `
        <button class="btn-accent2" style="width:100%; padding:10px 12px; font-size:13px; font-weight:900; border:2px solid #ffd13b; box-shadow:0 3px 10px rgba(255,209,59,0.28);" onclick="openOnlineRankingModal()">
          🏆 オンライン総合ランキング（タワー / レイド / アビス / 総戦力）
        </button>
      `;
      egView.prepend(box);
    }

    if (!document.getElementById("btn-topbar-online-ranking")) {
      const refBtn = document.querySelector("#top-bar button, .top-bar button, header button");
      const barGroup = refBtn?.parentElement;
      if (barGroup) {
        const iconBtn = document.createElement("button");
        iconBtn.id = "btn-topbar-online-ranking";
        iconBtn.className = refBtn.className || "btn-xs";
        iconBtn.title = "オンライン総合ランキング";
        iconBtn.textContent = "🏆";
        iconBtn.style.cssText = "font-size:14px; cursor:pointer;";
        iconBtn.onclick = (e) => {
          e.stopPropagation();
          openOnlineRankingModal();
        };
        barGroup.prepend(iconBtn);
      }
    }
  }

  function installHooks() {
    ["renderEndgameView", "renderTopBar", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._rkHooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(injectRankingButtons, 30);
          return r;
        };
        window[fnName]._rkHooked = true;
      }
    });

    if (typeof window.finishRaidBattle === "function" && !window.finishRaidBattle._rkHooked) {
      const origRaid = window.finishRaidBattle;
      window.finishRaidBattle = function() {
        const r = origRaid.apply(this, arguments);
        if (isApiConfigured()) setTimeout(() => submitMyRankingScore(true), 600);
        return r;
      };
      window.finishRaidBattle._rkHooked = true;
    }

    if (typeof window.finishBattle === "function" && !window.finishBattle._rkHooked) {
      const origFin = window.finishBattle;
      window.finishBattle = function(isWin) {
        const isTowerOrAbyss = typeof btl !== "undefined" && btl && (btl.isTower || btl.ctx?.isTower || btl.isAbyssEndless);
        const r = origFin.apply(this, arguments);
        if (isWin && isTowerOrAbyss && isApiConfigured()) {
          setTimeout(() => submitMyRankingScore(true), 700);
        }
        return r;
      };
      window.finishBattle._rkHooked = true;
    }

    injectRankingButtons();
  }

  window.openOnlineRankingModal = openOnlineRankingModal;
  window.rkSwitchCat = (catId) => {
    activeCat = catId;
    if (typeof playSfx === "function") playSfx("tap");
    renderRankingModalBody();
  };
  window.rkReload = () => {
    if (typeof playSfx === "function") playSfx("tap");
    fetchOnlineRanking(true);
  };
  window.rkSubmitMyScore = () => submitMyRankingScore(false);

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 350);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
