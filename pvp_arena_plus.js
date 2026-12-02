// =========================================================
// 🌟 オンライン対戦 拡張パック（pvp_arena_plus.js）
//   1. ガイド完全版（元素反応6種・リーダー一覧・24枚黄金比）＆ 戦況早見表
//   2. 手札の元素反応リアルタイムプレビュー
//   3. 対戦デッキ3枠スロット保存＆名前変更
//   4. 対戦中ワンタップ定型スタンプ（Firebase同期＆AI返信）
//   5. 試合終了時のバトル統計 ＆ MVPカード表彰
//   6. 連勝オーラ（ロビー＆VS演出）＆ 対人デイリー報酬
// =========================================================
(function installPvpArenaPlus() {
  if (window._mfPvpArenaPlusLoaded) return;
  window._mfPvpArenaPlusLoaded = true;

  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const LS_PVP_BGM_MUTE = "mf_pvp_bgm_muted_v1";

  const STAMPS = [
    { id: "hi",     icon: "👋", text: "よろしく！" },
    { id: "guard",  icon: "🛡️", text: "ナイスガード！" },
    { id: "read",   icon: "🧠", text: "読んでた！" },
    { id: "hot",    icon: "🔥", text: "いい勝負！" },
    { id: "finish", icon: "⚡", text: "決めるぞ！" },
    { id: "thanks", icon: "🤝", text: "ありがとう！" }
  ];

  const ICON_TO_ELEM = {
    "🔥": "fire",
    "❄️": "ice",
    "💧": "water",
    "⚡": "bolt",
    "🌪️": "wind",
    "🪨": "earth"
  };

  let trackedRoomId = "";
  let stampPollTimer = null;
  let lastSeenStampTs = 0;
  let lastStampSentAt = 0;
  let stampDrawerOpen = false;
  let uiBusy = false;

  // バトル統計トラッカー
  let matchStats = createEmptyStats();
  let lastCountedSnapKey = "";
  let dailyMarkedRoomKey = "";

  function createEmptyStats() {
    return {
      totalDmg: 0,
      maxHit: 0,
      reactions: 0,
      justGuards: 0,
      firstStrikes: 0,
      chain3: 0,
      guardBreaks: 0,
      cardScores: {} // { cardName: { icon, dmg, shield, heal, uses, score } }
    };
  }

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

  function getTodayJstStr() {
    const now = new Date(Date.now() + 9 * 60 * 60 * 1000);
    return now.toISOString().slice(0, 10);
  }

  function getMyUidSafe() {
    return String(state?.onlineRankingUid || "");
  }

  function getMyNameSafe() {
    try {
      const n = window.MF_PVP_SOCIAL?.getMyPvpRecord?.()?.name;
      if (n && String(n).trim()) return String(n).trim();
    } catch (_) {}
    if (typeof state !== "undefined" && state) {
      const n = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (n && String(n).trim()) return String(n).trim();
    }
    return "第7小隊隊長";
  }

  function getCurrentStreak() {
    try {
      const seasons = state?.onlinePvp?.seasons;
      if (!seasons || typeof seasons !== "object") return 0;
      const keys = Object.keys(seasons).sort().reverse();
      if (!keys.length) return 0;
      return Math.max(0, Number(seasons[keys[0]]?.streak || 0));
    } catch (_) {
      return 0;
    }
  }

  function playLightSfx(kind = "stamp") {
    if (localStorage.getItem(LS_PVP_BGM_MUTE) === "1") return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = window._mfPvpPlusAc || (window._mfPvpPlusAc = new AC());
      if (ac.state === "suspended") ac.resume().catch(() => {});
      const now = ac.currentTime;
      const freqs = kind === "reward" ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880];
      freqs.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        const t = now + i * 0.06;
        o.type = "triangle";
        o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + 0.18);
      });
    } catch (_) {}
  }

  // =========================================================
  // 🎨 拡張UI用スタイル
  // =========================================================
  function ensurePlusStyle() {
    if (document.getElementById("pvp-arena-plus-style")) return;
    const st = document.createElement("style");
    st.id = "pvp-arena-plus-style";
    st.textContent = `
      @keyframes pvpReactGlow {
        0%, 100% { box-shadow: 0 0 8px rgba(250,204,21,0.55); }
        50% { box-shadow: 0 0 16px rgba(236,72,153,0.95); }
      }
      @keyframes pvpStampPop {
        0%   { transform: translate(-50%, 14px) scale(0.6); opacity: 0; }
        16%  { transform: translate(-50%, 0) scale(1.06); opacity: 1; }
        82%  { transform: translate(-50%, -4px) scale(1.0); opacity: 1; }
        100% { transform: translate(-50%, -18px) scale(0.92); opacity: 0; }
      }
      @keyframes pvpStreakFlame {
        0%, 100% { box-shadow: 0 0 10px rgba(249,115,22,0.55); }
        50% { box-shadow: 0 0 22px rgba(250,204,21,0.95); }
      }
      .pvp-react-badge {
        position: absolute;
        left: 4px;
        right: 4px;
        top: 24px;
        z-index: 6;
        text-align: center;
        font-size: 9px;
        font-weight: 900;
        color: #111827;
        background: linear-gradient(90deg, #fde047, #fb923c);
        border: 1px solid #fff;
        border-radius: 999px;
        padding: 1px 4px;
        pointer-events: none;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        animation: pvpReactGlow 1.2s ease-in-out infinite;
      }
      #pvp-stamp-drawer {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 5px;
        background: #141728;
        border: 1.5px solid #facc15;
        border-radius: 10px;
        padding: 7px;
        margin-bottom: 7px;
      }
      .pvp-stamp-choice {
        background: #1e243b;
        color: #f8fafc;
        border: 1px solid #475569;
        border-radius: 8px;
        padding: 6px 4px;
        font-size: 10.5px;
        font-weight: 900;
        cursor: pointer;
        text-align: center;
      }
      .pvp-stamp-choice:active { transform: scale(0.96); }
      .pvp-stamp-toast {
        position: fixed;
        left: 50%;
        z-index: 2450;
        pointer-events: none;
        padding: 8px 16px;
        border-radius: 999px;
        font-size: 13px;
        font-weight: 900;
        color: #fff;
        white-space: nowrap;
        box-shadow: 0 8px 24px rgba(0,0,0,0.65);
        animation: pvpStampPop 2.4s cubic-bezier(0.16,1,0.3,1) forwards;
      }
      .pvp-streak-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 10px;
        border-radius: 999px;
        background: linear-gradient(90deg, #ea580c, #f59e0b, #fde047);
        color: #111827;
        font-size: 10.5px;
        font-weight: 900;
        animation: pvpStreakFlame 1.5s ease-in-out infinite;
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================
  // 1. 📖 ガイド完全版（4タブ：基本・勝つコツ・元素＆リーダー一覧・育成＆黄金比）
  // =========================================================
  function ensureGuideHost() {
    let host = document.getElementById("pvp-guide-shadow-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "pvp-guide-shadow-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99997; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function openEnhancedPvpGuide(initialTab = "basic") {
    const host = ensureGuideHost();
    const sr = host.shadowRoot;
    let activeTab = initialTab;

    const render = () => {
      const contentMap = {
        basic: `
          <div class="sec" style="border-color:#38bdf8;">
            <h4>🃏 全員24枚固定の同時選択バトル</h4>
            <p>・<strong>隊員4名の固有カード12枚</strong>（各3枚）＋ <strong>戦術カード12枚</strong>＝計24枚で戦います。</p>
            <p>・毎ターン最大3枚までカードを伏せて決定し、両者の行動が順番に解決されます。</p>
            <p>・<strong>3枚出し切り（3連チェイン）</strong>で3枚目の効果が <strong>+25%</strong> ＆ EXゲージ <strong>+15%</strong> 加速！</p>
          </div>
          <div class="sec" style="border-color:#facc15;">
            <h4>⚙️ 解決順と主要ルール</h4>
            <p>1. <strong>🛡️ 防御・💚 支援</strong> → 2. <strong>💥 崩し</strong> → 3. <strong>⚔️ 攻撃</strong> → 4. <strong>🌟 EX必殺</strong></p>
            <p>・<strong>AP繰り越し</strong>：余ったAPは最大<strong>+1</strong>だけ次ターンへ持ち越し（上限6）。</p>
            <p>・<strong>開幕マリガン</strong>：1ターン目だけ1回限り、不要な手札を引き直し可能。</p>
            <p>・<strong>瘴霧暴走</strong>：6ターン目から毎ターン双方の与ダメ<strong>+20%</strong>・回復<strong>-25%</strong>が累積。</p>
          </div>
          <div class="sec" style="border-color:#10b981;">
            <h4>🎁 デイリー報酬 ＆ 便利機能</h4>
            <p>・<strong>毎日1戦プレイ</strong>（ランク／ルーム／模擬戦いずれも対象）で<strong>🪙5,000＋🎟️パック券×1</strong>を獲得できます。</p>
            <p>・対戦中は<strong>💬スタンプ</strong>で挨拶や駆け引き、<strong>👁️戦況</strong>で相手の捨て札を確認できます。</p>
          </div>
        `,
        tips: `
          <div class="sec" style="border-color:#10b981;">
            <h4>🔺 完全三すくみ（ジャストガード）</h4>
            <p>・<strong>⚔️ 攻撃 ＞ 💥 崩し</strong>：防壁がない場面は攻撃札の殴り合いが有利。</p>
            <p>・<strong>💥 崩し ＞ 🛡️ 防御</strong>：防壁へ2.4倍特効！割り切ると相手の同ターン攻撃力<strong>-35%</strong>。</p>
            <p>・<strong>🛡️ 防御 ＞ ⚔️ 攻撃（ジャストガード）</strong>：崩しを受けず攻撃を防いだ瞬間、<strong>被ダメ-25%＋カウンター反撃＋EX+15%＋次ターンAP+1</strong>！</p>
          </div>
          <div class="sec" style="border-color:#f59e0b;">
            <h4>⚡ 先制権 ＆ キルストップの駆け引き</h4>
            <p>・同じフェーズでは<strong>合計消費APが軽い側が先手</strong>（同APは防御＞崩し＞攻撃の順）。</p>
            <p>・先に相手のHPを0にすると<strong>💀 キルストップ</strong>が発動し、相手の後続攻撃を完全キャンセルして即勝利！</p>
            <p>・お互い残りHPわずかの終盤は、重い大技より<strong>AP1〜2の軽量札で先制トドメ</strong>を狙うのが鉄則です。</p>
          </div>
          <div class="sec" style="border-color:#ec4899;">
            <h4>👁️ カウンティング＆反応コンボ</h4>
            <p>・バトル中の<strong>「👁️ 戦況」</strong>で相手の捨て札をチェックし、「崩し札を何枚使ったか」を数えると防御が通しやすくなります。</p>
            <p>・手札に<strong>光る反応バッジ</strong>が出ているカードは元素反応チャンス！2〜3枚目に置くと最大火力になります。</p>
          </div>
        `,
        chart: `
          <div class="sec" style="border-color:#ef4444;">
            <h4>🔥 元素反応 早見表（全6種）</h4>
            <table>
              <tr><th>組み合わせ</th><th>反応名</th><th>効果</th></tr>
              <tr><td>🔥炎 ＋ ❄️氷</td><td><strong>融解</strong></td><td>ダメージ <strong>1.75倍</strong>（最高火力）</td></tr>
              <tr><td>🔥炎 ＋ 💧水</td><td><strong>蒸発</strong></td><td>ダメージ <strong>1.60倍</strong></td></tr>
              <tr><td>💧水 ＋ ❄️氷</td><td><strong>凍結</strong></td><td>1.25倍 ＋ <strong>相手次T AP-1</strong></td></tr>
              <tr><td>⚡雷 ＋ 🔥炎</td><td><strong>過負荷</strong></td><td>1.35倍 ＋ <strong>防壁最大1800粉砕＋480</strong></td></tr>
              <tr><td>🌪️風 ＋ 他属性</td><td><strong>拡散</strong></td><td>1.30倍 ＋ <strong>EX+12%＋320</strong></td></tr>
              <tr><td>🪨岩 ＋ 他属性</td><td><strong>結晶</strong></td><td>1.20倍 ＋ <strong>自分に防壁+950</strong></td></tr>
            </table>
            <p style="margin-top:6px; color:#cbd5e1;">※共鳴相性：🔥紅蓮 ＞ ❄️極氷 ＞ 🌪️烈風 ＞ 🪨磐石 ＞ ⚡迅雷 ＞ 💧蒼海 ＞ 🔥紅蓮（有利で与ダメ+12%・被ダメ-8%）</p>
          </div>
          <div class="sec" style="border-color:#facc15;">
            <h4>👑 リーダーパッシブ一覧（1枠目で発動）</h4>
            <table>
              <tr><th>リーダー</th><th>パッシブ効果</th></tr>
              <tr><td>❄️ ミコト</td><td>開幕防壁+900 ＆ 相手に氷付着</td></tr>
              <tr><td>🌟 セレスティア</td><td>開幕EX+18% ＆ 全攻撃防御8%貫通</td></tr>
              <tr><td>🌪️ シルフィ</td><td>開幕AP+1 ＆ 1T目手札+1枚</td></tr>
              <tr><td>💚 セリナ</td><td>毎ターン終了時HP+450 ＆ EX+6%</td></tr>
              <tr><td>🛡️ リリー</td><td>開幕防壁+1200 ＆ 防壁維持率85%</td></tr>
              <tr><td>💧 マリーナ</td><td>開幕相手に水付着 ＆ 崩し威力+15%</td></tr>
              <tr><td>⚡ アイリス</td><td>3連チェイン3枚目の威力さらに+15%</td></tr>
              <tr><td>⚔️ 通常・攻撃系</td><td>3連チェイン3枚目の威力+12%</td></tr>
              <tr><td>💥 通常・崩し系</td><td>崩し威力+15% ＆ 破壊時EX+8%</td></tr>
              <tr><td>🛡️ 通常・防御系</td><td>開幕防壁+700 ＆ ジャストガード+30%</td></tr>
              <tr><td>✨ 通常・支援系</td><td>回復効果+12% ＆ 毎ターンEX+5%</td></tr>
            </table>
          </div>
        `,
        build: `
          <div class="sec" style="border-color:#14b8a6;">
            <h4>📐 勝率を上げる24枚デッキ黄金比</h4>
            <p>・<strong>戦術カード12枚の配分目安</strong></p>
            <p>　⚔️ 攻撃：<strong>5〜6枚</strong> ／ 💥 崩し：<strong>2〜3枚</strong> ／ 🛡️ 防御：<strong>2〜3枚</strong> ／ 💚 支援：<strong>1〜2枚</strong></p>
            <p>・<strong>APコスト配分</strong>：AP0〜1を多めにすると「3連チェイン」と「先制権」を同時に取りやすくなります。</p>
            <p>・<strong>デッキ3枠活用</strong>：共鳴相性に合わせて「🔥速攻・紅蓮」「❄️反撃・極氷」「✨万能・四元素」など3つ保存しておくと便利です。</p>
          </div>
          <div class="sec" style="border-color:#a855f7;">
            <h4>💪 キャラ＆カード育成の反映</h4>
            <p>・<strong>キャラ3凸</strong>：固有カード使用時、EX獲得<strong>+5%</strong>。</p>
            <p>・<strong>キャラ完凸(5凸)</strong>：崩し特効<strong>+0.4倍</strong> ＆ 攻撃に<strong>防御10%貫通</strong>。</p>
            <p>・<strong>絆Lv5以上</strong>：防御・支援で<strong>HP+250回復＆凍結浄化</strong>。</p>
            <p>・<strong>戦術カードLv.5効果</strong>：⚔️攻撃(防御15%貫通) ／ 💥崩し(破壊EX+10%) ／ 🛡️防御(JG反撃+25%) ／ 💚支援(追加回復+450)。</p>
            <p style="color:#94a3b8;">※ルーム戦の「🎯 完全フラット」選択時は全員Lv1均一になります。</p>
          </div>
        `
      };

      sr.innerHTML = `
        <style>
          .ov { position:fixed; inset:0; background:rgba(2,6,23,0.78); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box; }
          .box { width:100%; max-width:450px; max-height:88dvh; display:flex; flex-direction:column; background:#0f172a; color:#f8fafc; border:2px solid #facc15; border-radius:14px; padding:13px; box-sizing:border-box; text-align:left; font-family:inherit; box-shadow:0 14px 36px rgba(0,0,0,0.65); }
          .top { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-shrink:0; }
          .tabs { display:grid; grid-template-columns:repeat(4,1fr); gap:5px; margin-bottom:10px; flex-shrink:0; }
          .tab { background:#1e293b; color:#cbd5e1; border:1.5px solid #334155; border-radius:9px; padding:7px 2px; font-size:10px; font-weight:900; cursor:pointer; }
          .tab.on { background:linear-gradient(135deg,#f59e0b,#eab308); color:#111827; border-color:#fde047; }
          .body { overflow-y:auto; flex:1; padding-right:2px; }
          .sec { background:#141a2e; border:1.5px solid #334155; border-radius:10px; padding:10px 11px; margin-bottom:9px; }
          .sec h4 { margin:0 0 6px; font-size:12.5px; color:#fde047; }
          .sec p { margin:0 0 5px; font-size:11px; line-height:1.55; color:#e2e8f0; }
          .sec p:last-child { margin-bottom:0; }
          table { width:100%; border-collapse:collapse; font-size:10.5px; }
          th, td { border:1px solid #334155; padding:4px 6px; text-align:left; }
          th { background:#1e293b; color:#fde047; font-weight:900; }
          .btn { background:#1e293b; color:#f8fafc; border:1.5px solid #facc15; border-radius:8px; padding:5px 10px; font-size:11px; font-weight:900; cursor:pointer; }
        </style>
        <div class="ov" id="pvp-guide-ov">
          <div class="box" id="pvp-guide-box">
            <div class="top">
              <strong style="font-size:14.5px; color:#fde047;">📖 オンライン対戦 攻略＆ルール</strong>
              <button class="btn" id="pvp-guide-close">閉じる ✕</button>
            </div>
            <div class="tabs">
              <button class="tab ${activeTab === "basic" ? "on" : ""}" data-tab="basic">🔰 基本</button>
              <button class="tab ${activeTab === "tips" ? "on" : ""}" data-tab="tips">🧠 コツ</button>
              <button class="tab ${activeTab === "chart" ? "on" : ""}" data-tab="chart">🔥 元素表</button>
              <button class="tab ${activeTab === "build" ? "on" : ""}" data-tab="build">📐 編成</button>
            </div>
            <div class="body">${contentMap[activeTab] || contentMap.basic}</div>
          </div>
        </div>
      `;

      sr.getElementById("pvp-guide-ov")?.addEventListener("click", (e) => {
        if (e.target.id === "pvp-guide-ov") host.style.display = "none";
      });
      sr.getElementById("pvp-guide-box")?.addEventListener("click", e => e.stopPropagation());
      sr.getElementById("pvp-guide-close")?.addEventListener("click", () => { host.style.display = "none"; });
      sr.querySelectorAll(".tab").forEach(btn => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-tab") || "basic";
          playSfx?.("tap");
          render();
        });
      });
    };

    render();
    host.style.display = "block";
    playSfx?.("switch");
  }

  function hookGuideAndInspector() {
    window.pvpOpenGuideModal = openEnhancedPvpGuide;
    if (window.MF_PVP_CORE) {
      window.MF_PVP_CORE.openGuideModal = openEnhancedPvpGuide;
      if (typeof window.MF_PVP_CORE.openFieldInspector === "function" && !window.MF_PVP_CORE.openFieldInspector._plusWrapped) {
        const origInsp = window.MF_PVP_CORE.openFieldInspector;
        const wrapped = function() {
          const r = origInsp.apply(this, arguments);
          const host = document.getElementById("pvp-core-shadow-host");
          const box = host?.shadowRoot?.getElementById("pvp-core-box");
          if (box && !box.querySelector("#pvp-plus-insp-chart")) {
            const extra = document.createElement("div");
            extra.id = "pvp-plus-insp-chart";
            extra.className = "sec";
            extra.style.borderColor = "#f59e0b";
            extra.innerHTML = `
              <strong style="color:#fde047; font-size:11.5px; display:block; margin-bottom:4px;">🔥 元素反応 早見表</strong>
              <div style="font-size:10.5px; color:#e2e8f0; line-height:1.55;">
                ・🔥＋❄️ <strong>融解</strong>(1.75x) ／ 🔥＋💧 <strong>蒸発</strong>(1.6x)<br>
                ・💧＋❄️ <strong>凍結</strong>(次T AP-1) ／ ⚡＋🔥 <strong>過負荷</strong>(防壁粉砕)<br>
                ・🌪️＋他 <strong>拡散</strong>(EX+12%) ／ 🪨＋他 <strong>結晶</strong>(防壁+950)
              </div>
              <button class="btn" id="pvp-plus-open-guide-from-insp" style="width:100%; margin-top:7px;">📖 詳しいルール・リーダー一覧を開く</button>
            `;
            box.appendChild(extra);
            extra.querySelector("#pvp-plus-open-guide-from-insp")?.addEventListener("click", () => {
              host.style.display = "none";
              openEnhancedPvpGuide("chart");
            });
          }
          return r;
        };
        wrapped._plusWrapped = true;
        window.MF_PVP_CORE.openFieldInspector = wrapped;
      }
    }
  }

  // =========================================================
  // 2. 📂 対戦デッキ 3枠スロット保存
  // =========================================================
  function ensureDeckSlots() {
    if (typeof state === "undefined" || !state) return null;
    state.onlinePvp = state.onlinePvp || {};
    const curParty = Array.isArray(state.onlinePvp.pvpParty) ? [...state.onlinePvp.pvpParty] : [];
    const curTactics = state.onlinePvp.pvpTactics && typeof state.onlinePvp.pvpTactics === "object"
      ? { ...state.onlinePvp.pvpTactics }
      : {};

    if (!Array.isArray(state.onlinePvp.deckSlots) || state.onlinePvp.deckSlots.length < 3) {
      state.onlinePvp.deckSlots = [
        { name: "デッキ 1", party: [...curParty], tactics: { ...curTactics } },
        { name: "デッキ 2", party: [...curParty], tactics: { ...curTactics } },
        { name: "デッキ 3", party: [...curParty], tactics: { ...curTactics } }
      ];
      state.onlinePvp.activeDeckSlot = 0;
    }
    const idx = Math.max(0, Math.min(2, Number(state.onlinePvp.activeDeckSlot || 0)));
    state.onlinePvp.activeDeckSlot = idx;
    return { slots: state.onlinePvp.deckSlots, activeIdx: idx };
  }

  function syncActiveDeckToSlot() {
    const info = ensureDeckSlots();
    if (!info) return;
    const slot = info.slots[info.activeIdx];
    if (!slot) return;
    if (Array.isArray(state.onlinePvp.pvpParty)) slot.party = [...state.onlinePvp.pvpParty];
    if (state.onlinePvp.pvpTactics && typeof state.onlinePvp.pvpTactics === "object") {
      slot.tactics = { ...state.onlinePvp.pvpTactics };
    }
  }

  window.pvpPlusSwitchDeckSlot = (targetIdx) => {
    const info = ensureDeckSlots();
    if (!info) return;
    const nextIdx = Math.max(0, Math.min(2, Number(targetIdx || 0)));
    syncActiveDeckToSlot();
    state.onlinePvp.activeDeckSlot = nextIdx;
    const target = info.slots[nextIdx];
    state.onlinePvp.pvpParty = Array.isArray(target.party) ? [...target.party] : [];
    state.onlinePvp.pvpTactics = target.tactics ? { ...target.tactics } : {};
    if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    playSfx?.("switch");
    showToast?.(`📂 「${target.name}」へ切り替えました`);
    window.pvpSwitchLobbyTab?.("deck");
  };

  window.pvpPlusRenameDeckSlot = () => {
    const info = ensureDeckSlots();
    if (!info) return;
    const slot = info.slots[info.activeIdx];
    const nextName = prompt("このデッキスロットの名前を入力（最大10文字）", slot.name || `デッキ ${info.activeIdx + 1}`);
    if (nextName === null) return;
    slot.name = String(nextName).trim().slice(0, 10) || `デッキ ${info.activeIdx + 1}`;
    if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    playSfx?.("tap");
    window.pvpSwitchLobbyTab?.("deck");
  };

  function injectDeckSlotsBar(container) {
    if (!container || container.querySelector(".pvp-arena-shell")) return;
    if (!(container.textContent || "").includes("対戦専用デッキ（全員24枚固定）")) return;
    if (container.querySelector("#pvp-plus-deck-slots")) return;

    syncActiveDeckToSlot();
    const info = ensureDeckSlots();
    if (!info) return;

    const anchorCard = Array.from(container.querySelectorAll(".card")).find(c =>
      (c.textContent || "").includes("発動中：")
    );
    if (!anchorCard || !anchorCard.parentElement) return;

    const bar = document.createElement("div");
    bar.id = "pvp-plus-deck-slots";
    bar.style.cssText = "display:grid; grid-template-columns:1fr 1fr 1fr auto; gap:5px; margin-bottom:7px; align-items:center;";
    bar.innerHTML = `
      ${info.slots.map((s, i) => `
        <button class="btn-xs ${info.activeIdx === i ? "btn-primary" : ""}" style="padding:6px 4px; font-size:10.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" onclick="pvpPlusSwitchDeckSlot(${i})">
          📂 ${esc(s.name || `デッキ${i + 1}`)}
        </button>
      `).join("")}
      <button class="btn-xs" style="padding:6px 8px; font-size:10.5px;" title="デッキ名を変更" onclick="pvpPlusRenameDeckSlot()">✏️</button>
    `;
    anchorCard.parentElement.insertBefore(bar, anchorCard);
  }

  // =========================================================
  // 3. 🔥 連勝オーラ ＆ 🎁 対人デイリー報酬
  // =========================================================
  function getDailyStatus() {
    const today = getTodayJstStr();
    const played = state?.onlinePvp?.dailyPlayedDate === today;
    const claimed = state?.onlinePvp?.dailyClaimDate === today;
    return { today, played, claimed };
  }

  function markDailyPlayedNow() {
    if (typeof state === "undefined" || !state) return;
    state.onlinePvp = state.onlinePvp || {};
    const today = getTodayJstStr();
    if (state.onlinePvp.dailyPlayedDate !== today) {
      state.onlinePvp.dailyPlayedDate = today;
      if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
      showToast?.("🎁 対人デイリー達成！ロビーで報酬（🪙5,000＋🎟️パック券×1）を受け取れます");
    }
  }

  window.pvpPlusClaimDailyReward = () => {
    const st = getDailyStatus();
    if (!st.played) {
      showToast?.("まずは1戦プレイ（ランク・ルーム・模擬戦どれでもOK）で達成！");
      return;
    }
    if (st.claimed) {
      showToast?.("本日の対人デイリー報酬は受取済みです");
      return;
    }
    state.onlinePvp.dailyClaimDate = st.today;
    state.credits = Number(state.credits || 0) + 5000;
    state.cardTickets = Number(state.cardTickets || 0) + 1;
    if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}
    playLightSfx("reward");
    showToast?.("🎁 対人デイリー報酬を受け取りました！（🪙+5,000 ／ 🎟️パック券+1）");
    document.getElementById("pvp-plus-daily-bar")?.remove();
    injectLobbyEnhancements(document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp"));
  };

  function injectLobbyEnhancements(container) {
    if (!container || container.querySelector(".pvp-arena-shell")) return;
    if (!(container.textContent || "").includes("ランク戦（自動マッチング）")) return;

    // 1. 連勝オーラバッジ（2連勝以上でランク枠に表示）
    const streak = getCurrentStreak();
    if (streak >= 2 && !container.querySelector("#pvp-plus-lobby-streak")) {
      const rpTag = Array.from(container.querySelectorAll(".tag")).find(t => /^RP\s+\d+/.test((t.textContent || "").trim()));
      const rankRow = rpTag?.parentElement;
      if (rankRow) {
        const pill = document.createElement("span");
        pill.id = "pvp-plus-lobby-streak";
        pill.className = "pvp-streak-pill";
        pill.textContent = `🔥 ${streak}連勝中！`;
        rankRow.insertBefore(pill, rpTag);
      }
    }

    // 2. 対人デイリー報酬バー
    if (!container.querySelector("#pvp-plus-daily-bar")) {
      const rankCard = Array.from(container.querySelectorAll(".card")).find(c =>
        (c.textContent || "").includes("ランク戦（自動マッチング）")
      );
      if (rankCard && rankCard.parentElement) {
        const st = getDailyStatus();
        const bar = document.createElement("div");
        bar.id = "pvp-plus-daily-bar";
        bar.style.cssText = `display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px; margin-bottom:8px; border-radius:10px; border:1.5px solid ${st.played && !st.claimed ? "#10b981" : "var(--border)"}; background:${st.played && !st.claimed ? "rgba(16,185,129,0.14)" : "var(--surface-sub)"}; text-align:left;`;
        bar.innerHTML = `
          <div style="min-width:0;">
            <div style="font-size:11.5px; font-weight:900;">🎁 対人デイリー（1日1戦プレイ）</div>
            <div style="font-size:10px; color:var(--muted);">報酬：🪙クレジット 5,000 ＋ 🎟️パック券 ×1（模擬戦も対象）</div>
          </div>
          ${st.claimed
            ? `<span class="tag" style="background:#64748b; color:#fff; flex-shrink:0; font-weight:900;">受取済 ✓</span>`
            : (st.played
                ? `<button class="btn-xs btn-primary" style="flex-shrink:0; padding:6px 10px; font-weight:900;" onclick="pvpPlusClaimDailyReward()">🎁 受取る</button>`
                : `<span class="tag" style="background:rgba(245,158,11,0.2); color:#d97706; flex-shrink:0; font-weight:900;">0 / 1戦</span>`)}
        `;
        rankCard.parentElement.insertBefore(bar, rankCard);
      }
    }
  }

  function injectVsIntroStreakAura() {
    const ov = document.getElementById("pvp-vs-intro-overlay");
    if (!ov || ov.querySelector("#pvp-plus-vs-streak")) return;
    const streak = getCurrentStreak();
    if (streak < 2) return;
    const innerCol = ov.querySelector("div[style*='flex-direction:column']");
    if (!innerCol) return;
    const pill = document.createElement("div");
    pill.id = "pvp-plus-vs-streak";
    pill.className = "pvp-streak-pill";
    pill.style.cssText = "font-size:12px; padding:4px 14px;";
    pill.textContent = `🔥 ${getMyNameSafe()} ${streak}連勝オーラ発動中！`;
    innerCol.insertBefore(pill, innerCol.lastElementChild);
  }

  // =========================================================
  // 4. ⚡ 手札の元素反応リアルタイムプレビュー
  // =========================================================
  function getReactionPreviewLabel(baseElem, incomingElem) {
    if (!baseElem || !incomingElem || baseElem === incomingElem) return "";
    const pair = [baseElem, incomingElem].sort().join("+");
    if (pair === "fire+ice")   return "🔥❄️融解 1.75x";
    if (pair === "fire+water") return "🔥💧蒸発 1.6x";
    if (pair === "ice+water")  return "💧❄️凍結 AP-1";
    if (pair === "bolt+fire")  return "⚡🔥過負荷 粉砕";
    if (pair.includes("wind")) return "🌪️拡散 EX+12%";
    if (pair.includes("earth")) return "🪨結晶 防壁+950";
    return "⚡元素反応";
  }

  function extractElemFromText(txt) {
    const s = String(txt || "");
    for (const [icon, key] of Object.entries(ICON_TO_ELEM)) {
      if (s.includes(icon)) return key;
    }
    return "";
  }

  function patchHandReactionPreviews(shell) {
    if (!shell) return;

    // 1. 相手の現在付着元素を取得
    let activeAura = "";
    const auraSpan = Array.from(shell.querySelectorAll("span")).find(sp => /付着/.test(sp.textContent || ""));
    if (auraSpan) activeAura = extractElemFromText(auraSpan.textContent);

    // 2. 自分のセット済みスロット（1st / 2nd）による「次の付着予定元素」をシミュレート
    const filledSlots = Array.from(shell.querySelectorAll(".pvp-slot-box.filled"));
    filledSlots.forEach(slot => {
      const slotElem = extractElemFromText(slot.textContent);
      if (!slotElem) return;
      if (!activeAura || activeAura === slotElem) activeAura = slotElem;
      else activeAura = ""; // 反応消費される
    });

    // 3. 手札カードの攻撃・崩し・EXへ反応バッジを付与
    const cards = Array.from(shell.querySelectorAll(".pvp-tcg-card"));
    cards.forEach(card => {
      const isOffensive = card.classList.contains("type-attack") || card.classList.contains("type-break") || card.classList.contains("type-ult");
      const isSel = card.classList.contains("is-selected");
      const elemBadge = card.querySelector(".pvp-tcg-art > span[style*='right:3px']");
      const cardElem = extractElemFromText(elemBadge?.textContent || card.textContent);
      const label = (isOffensive && !isSel && activeAura && cardElem)
        ? getReactionPreviewLabel(activeAura, cardElem)
        : "";

      if (card.dataset.pvpReactSig === label) return;
      card.dataset.pvpReactSig = label;

      card.querySelector(".pvp-react-badge")?.remove();
      if (label) {
        const b = document.createElement("div");
        b.className = "pvp-react-badge";
        b.textContent = label;
        card.appendChild(b);
      }
    });
  }

  // =========================================================
  // 5. 💬 対戦中ワンタップ定型スタンプ（Firebase同期＆AI返信）
  // =========================================================
  function hookRoomFetchTracker() {
    if (typeof window.fetch !== "function" || window.fetch._pvpPlusTracked) return;
    const origFetch = window.fetch;
    const wrapped = function(input, init) {
      try {
        const url = typeof input === "string" ? input : (input?.url || "");
        const m = url.match(/\/pvpRooms\/([^/?]+?)(?:\.json|\/)/);
        if (m && m[1]) {
          trackedRoomId = decodeURIComponent(m[1]);
        }
      } catch (_) {}
      return origFetch.apply(this, arguments);
    };
    wrapped._pvpPlusTracked = true;
    window.fetch = wrapped;
  }

  function showStampToast(icon, text, senderName, isMe) {
    ensurePlusStyle();
    playLightSfx("stamp");
    const el = document.createElement("div");
    el.className = "pvp-stamp-toast";
    el.style.top = isMe ? "58%" : "18%";
    el.style.background = isMe
      ? "linear-gradient(135deg, #065f46, #10b981)"
      : "linear-gradient(135deg, #9f1239, #f43f5e)";
    el.style.border = `2px solid ${isMe ? "#fde047" : "#fda4af"}`;
    el.textContent = `${isMe ? "▶" : "◀"} ${senderName}：${icon} ${text}`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  window.pvpPlusToggleStampDrawer = () => {
    stampDrawerOpen = !stampDrawerOpen;
    playSfx?.("tap");
    const drawer = document.getElementById("pvp-stamp-drawer");
    if (drawer) drawer.style.display = stampDrawerOpen ? "grid" : "none";
  };

  window.pvpPlusSendStamp = async (stampId) => {
    const st = STAMPS.find(s => s.id === stampId);
    if (!st) return;
    const now = Date.now();
    if (now - lastStampSentAt < 1800) {
      showToast?.("少し待ってからスタンプを送ってください");
      return;
    }
    lastStampSentAt = now;
    stampDrawerOpen = false;
    const drawer = document.getElementById("pvp-stamp-drawer");
    if (drawer) drawer.style.display = "none";

    const myName = getMyNameSafe();
    const myUid = getMyUidSafe();
    showStampToast(st.icon, st.text, myName, true);

    const shell = document.querySelector(".pvp-arena-shell");
    const isPractice = !!(shell && (shell.textContent || "").includes("[模擬戦]"));

    if (isPractice) {
      const aiReplies = {
        hi:     { icon: "🤖", text: "模擬戦、全力で参ります！" },
        guard:  { icon: "🛡️", text: "見事な防御判断です！" },
        read:   { icon: "🧠", text: "読み負けるわけにはいきません！" },
        hot:    { icon: "🔥", text: "素晴らしい熱戦です！" },
        finish: { icon: "⚡", text: "こちらも迎え撃ちます！" },
        thanks: { icon: "🤝", text: "良い訓練になりました！" }
      };
      const rep = aiReplies[stampId] || { icon: "🤖", text: "了解しました！" };
      setTimeout(() => {
        if (document.querySelector(".pvp-arena-shell")) {
          showStampToast(rep.icon, rep.text, "仮想教官・アークAI", false);
        }
      }, 1100);
      return;
    }

    const baseUrl = getFirebaseBaseUrl();
    if (baseUrl && trackedRoomId && !trackedRoomId.startsWith("ai_")) {
      const payload = { uid: myUid, name: myName, icon: st.icon, text: st.text, ts: now };
      lastSeenStampTs = now;
      fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(trackedRoomId)}/lastStamp.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).catch(() => {});
    }
  };

  function startStampPollingIfNeeded(shell) {
    const isOnlineBattle = !!(shell && !(shell.textContent || "").includes("[模擬戦]") && trackedRoomId && !trackedRoomId.startsWith("ai_"));
    if (!isOnlineBattle) {
      if (stampPollTimer) { clearInterval(stampPollTimer); stampPollTimer = null; }
      return;
    }
    if (stampPollTimer) return;
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl) return;

    stampPollTimer = setInterval(async () => {
      if (!document.querySelector(".pvp-arena-shell") || !trackedRoomId) {
        clearInterval(stampPollTimer); stampPollTimer = null;
        return;
      }
      try {
        const res = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(trackedRoomId)}/lastStamp.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const d = await res.json();
        if (d && d.ts && Number(d.ts) > lastSeenStampTs && String(d.uid) !== getMyUidSafe()) {
          lastSeenStampTs = Number(d.ts);
          showStampToast(d.icon || "💬", d.text || "", d.name || "対戦相手", false);
        }
      } catch (_) {}
    }, 2400);
  }

  function injectStampUi(shell) {
    if (!shell) return;
    const topRight = shell.querySelector(".pvp-arena-top > div:last-child");
    if (topRight && !shell.querySelector("#pvp-plus-stamp-btn")) {
      const btn = document.createElement("button");
      btn.id = "pvp-plus-stamp-btn";
      btn.className = "pvp-top-btn";
      btn.textContent = "💬";
      btn.title = "スタンプを送る";
      btn.onclick = () => window.pvpPlusToggleStampDrawer();
      topRight.insertBefore(btn, topRight.firstChild);
    }

    if (!shell.querySelector("#pvp-stamp-drawer")) {
      const logBox = shell.querySelector(".pvp-log-box");
      if (logBox && logBox.parentElement) {
        const drawer = document.createElement("div");
        drawer.id = "pvp-stamp-drawer";
        drawer.style.display = stampDrawerOpen ? "grid" : "none";
        drawer.innerHTML = STAMPS.map(s => `
          <button type="button" class="pvp-stamp-choice" onclick="pvpPlusSendStamp('${s.id}')">${s.icon} ${esc(s.text)}</button>
        `).join("");
        logBox.parentElement.insertBefore(drawer, logBox);
      }
    }
  }

  // =========================================================
  // 6. 📊 バトル統計 ＆ 👑 MVPカード集計＆表示
  // =========================================================
  function updateMatchStatsFromBattleDom(shell) {
    if (!shell) return;

    const turnTxt = (shell.querySelector(".pvp-turn-pill")?.textContent || "").trim();
    const topEl = shell.querySelector(".pvp-arena-top");
    let foeName = "";
    if (topEl) {
      const nameDiv = Array.from(topEl.querySelectorAll("div")).find(d => /\[[^\]]+\]/.test(d.textContent || "") && d.children.length === 0);
      const src = (nameDiv?.textContent || topEl.textContent || "").replace(turnTxt, "").trim();
      const m = src.match(/\[[^\]]+\]\s*(.+?)(?:\s*残\d+s|\s*💬|\s*👁️|\s*🔊|\s*🔇|\s*降参|\s*戻る|$)/);
      foeName = (m ? m[1] : "").trim();
    }

    const logEls = Array.from(shell.querySelectorAll(".pvp-log-box > div"));
    const logs = logEls.map(d => (d.textContent || "").trim()).filter(Boolean);
    const fullText = shell.textContent || "";
    const finished = /VICTORY！！|DEFEAT…/.test(fullText);

    // 新規試合の開幕ログで統計リセット
    const isIntro = logs.length === 1 && /マッチング成立|模擬戦開始|入室！/.test(logs[0]);
    if (isIntro) {
      matchStats = createEmptyStats();
      lastCountedSnapKey = `${turnTxt}|${logs[0]}`;
      return;
    }

    const snapKey = `${turnTxt}|${finished ? "FIN" : "RUN"}|${logs.join("||")}`;
    if (snapKey !== lastCountedSnapKey) {
      lastCountedSnapKey = snapKey;
      const myName = getMyNameSafe();
      const isActorMe = (actorStr) => {
        const a = String(actorStr || "").trim();
        if (!a) return true;
        if (a.includes("アークAI") || a.includes("仮想教官")) return false;
        if (myName && a === myName) return true;
        if (foeName && a === foeName) return false;
        return true;
      };
      const addCardScore = (cardName, icon, add) => {
        if (!cardName) return;
        const cur = matchStats.cardScores[cardName] || { name: cardName, icon: icon || "🃏", dmg: 0, shield: 0, heal: 0, uses: 0, score: 0 };
        cur.dmg += add.dmg || 0;
        cur.shield += add.shield || 0;
        cur.heal += add.heal || 0;
        cur.uses += 1;
        cur.score += (add.dmg || 0) + (add.shield || 0) * 0.75 + (add.heal || 0) * 0.85 + (add.bonus || 0);
        matchStats.cardScores[cardName] = cur;
      };

      logs.forEach(line => {
        const initM = line.match(/【先制】(.+?)が先手を奪取！/);
        if (initM && isActorMe(initM[1])) { matchStats.firstStrikes += 1; return; }

        const jgM = line.match(/【ジャストガード】(.+?)の完璧な受け流し！反撃\s*→\s*([\d,]+)\s*DMG/);
        if (jgM && isActorMe(jgM[1])) {
          const amt = Number(jgM[2].replace(/,/g, ""));
          matchStats.justGuards += 1;
          matchStats.totalDmg += amt;
          matchStats.maxHit = Math.max(matchStats.maxHit, amt);
          return;
        }

        const exM = line.match(/【EX必殺】(.+?)の全力解放！\s*→\s*([\d,]+)\s*DMG(?:！（(.+?)）)?/);
        if (exM && isActorMe(exM[1])) {
          const amt = Number(exM[2].replace(/,/g, ""));
          matchStats.totalDmg += amt;
          matchStats.maxHit = Math.max(matchStats.maxHit, amt);
          addCardScore((exM[3] || "EX必殺").trim(), "🌟", { dmg: amt, bonus: 400 });
          return;
        }

        const dmgM = line.match(/^(\S+)\s+(.+?)『(.+?)』(.*?)→\s*([\d,]+)\s*DMG(.*)$/);
        if (dmgM && isActorMe(dmgM[2])) {
          const icon = dmgM[1], cardName = dmgM[3].trim(), mid = dmgM[4] || "", amt = Number(dmgM[5].replace(/,/g, "")), tail = dmgM[6] || "";
          matchStats.totalDmg += amt;
          matchStats.maxHit = Math.max(matchStats.maxHit, amt);
          const hasReact = /[🔥❄️💧⚡🌪️🪨]+【[^】]+】/.test(mid);
          const isChain3 = mid.includes("[3連!]");
          const isBreak = tail.includes("防壁粉砕");
          if (hasReact) matchStats.reactions += 1;
          if (isChain3) matchStats.chain3 += 1;
          if (isBreak) matchStats.guardBreaks += 1;
          addCardScore(cardName, icon, { dmg: amt, bonus: (hasReact ? 350 : 0) + (isBreak ? 450 : 0) });
          return;
        }

        const shM = line.match(/^(\S+)\s+(.+?)『(.+?)』防壁\s*\+([\d,]+)/);
        if (shM && isActorMe(shM[2])) {
          addCardScore(shM[3].trim(), shM[1], { shield: Number(shM[4].replace(/,/g, "")) });
          return;
        }

        const hlM = line.match(/^💚\s+(.+?)『(.+?)』HP\s*\+([\d,]+)/);
        if (hlM && isActorMe(hlM[1])) {
          addCardScore(hlM[2].trim(), "💚", { heal: Number(hlM[3].replace(/,/g, "")) });
        }
      });
    }

    // 決着時：デイリー達成記録 ＋ MVP統計パネル挿入
    if (finished) {
      const finKey = `${turnTxt}|${foeName}|${matchStats.totalDmg}`;
      if (dailyMarkedRoomKey !== finKey) {
        dailyMarkedRoomKey = finKey;
        markDailyPlayedNow();
      }
      injectFinishStatsPanel(shell);
    }
  }

  function injectFinishStatsPanel(shell) {
    if (!shell || shell.querySelector("#pvp-plus-finish-stats")) return;
    const backBtn = Array.from(shell.querySelectorAll("button")).find(b =>
      (b.textContent || "").includes("オンライン対戦ロビーへ戻る")
    );
    if (!backBtn || !backBtn.parentElement) return;

    const cards = Object.values(matchStats.cardScores).sort((a, b) => b.score - a.score);
    const mvp = cards[0] || null;

    const panel = document.createElement("div");
    panel.id = "pvp-plus-finish-stats";
    panel.style.cssText = "margin:10px 0; padding:10px; border-radius:10px; background:rgba(15,23,42,0.88); border:1.5px solid #334155; text-align:left;";
    panel.innerHTML = `
      <div style="font-size:11.5px; font-weight:900; color:#fde047; margin-bottom:7px;">📊 バトル統計 ＆ 振り返り</div>
      <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:5px; margin-bottom:8px; text-align:center;">
        <div style="background:#1e293b; border-radius:7px; padding:5px 3px;">
          <div style="font-size:9px; color:#94a3b8;">総与ダメ</div>
          <div style="font-size:12px; font-weight:900; color:#fde047;">${matchStats.totalDmg.toLocaleString()}</div>
        </div>
        <div style="background:#1e293b; border-radius:7px; padding:5px 3px;">
          <div style="font-size:9px; color:#94a3b8;">最大単発</div>
          <div style="font-size:12px; font-weight:900; color:#fb923c;">${matchStats.maxHit.toLocaleString()}</div>
        </div>
        <div style="background:#1e293b; border-radius:7px; padding:5px 3px;">
          <div style="font-size:9px; color:#94a3b8;">元素反応</div>
          <div style="font-size:12px; font-weight:900; color:#38bdf8;">${matchStats.reactions}回</div>
        </div>
        <div style="background:#1e293b; border-radius:7px; padding:5px 3px;">
          <div style="font-size:9px; color:#94a3b8;">先制奪取</div>
          <div style="font-size:12px; font-weight:900; color:#34d399;">${matchStats.firstStrikes}回</div>
        </div>
        <div style="background:#1e293b; border-radius:7px; padding:5px 3px;">
          <div style="font-size:9px; color:#94a3b8;">JG反撃</div>
          <div style="font-size:12px; font-weight:900; color:#7dd3fc;">${matchStats.justGuards}回</div>
        </div>
        <div style="background:#1e293b; border-radius:7px; padding:5px 3px;">
          <div style="font-size:9px; color:#94a3b8;">防壁粉砕</div>
          <div style="font-size:12px; font-weight:900; color:#facc15;">${matchStats.guardBreaks}回</div>
        </div>
      </div>
      ${mvp ? `
        <div style="padding:7px 9px; border-radius:8px; border:1.5px solid #f59e0b; background:linear-gradient(135deg, rgba(245,158,11,0.18), rgba(15,23,42,0.85)); display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <div style="min-width:0;">
            <div style="font-size:9.5px; font-weight:900; color:#fde047;">👑 この試合のMVPカード</div>
            <div style="font-size:12.5px; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${esc(mvp.icon)} ${esc(mvp.name)}
            </div>
          </div>
          <div style="text-align:right; font-size:10px; color:#cbd5e1; flex-shrink:0;">
            使用 ${mvp.uses}回<br>
            ${mvp.dmg > 0 ? `<strong style="color:#fde047;">計${mvp.dmg.toLocaleString()}DMG</strong>` : (mvp.shield > 0 ? `<strong style="color:#7dd3fc;">防壁+${mvp.shield.toLocaleString()}</strong>` : `<strong style="color:#6ee7b7;">回復+${mvp.heal.toLocaleString()}</strong>`)}
          </div>
        </div>
      ` : ""}
    `;
    backBtn.parentElement.insertBefore(panel, backBtn);
  }

  // =========================================================
  // 🔄 統合オブザーバー（再入防止＆軽量差分チェック）
  // =========================================================
  function runAllUiEnhancements() {
    if (uiBusy) return;
    uiBusy = true;
    try {
      ensurePlusStyle();
      hookGuideAndInspector();
      injectVsIntroStreakAura();

      const container = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
      if (!container) return;

      const shell = container.querySelector(".pvp-arena-shell");
      if (shell && shell.offsetParent !== null) {
        patchHandReactionPreviews(shell);
        injectStampUi(shell);
        startStampPollingIfNeeded(shell);
        updateMatchStatsFromBattleDom(shell);
      } else {
        if (stampPollTimer) { clearInterval(stampPollTimer); stampPollTimer = null; }
        stampDrawerOpen = false;
        injectLobbyEnhancements(container);
        injectDeckSlotsBar(container);
      }
    } finally {
      uiBusy = false;
    }
  }

  function install() {
    ensurePlusStyle();
    hookRoomFetchTracker();
    hookGuideAndInspector();

    // saveGame 時にアクティブなデッキスロットへ自動同期
    if (typeof window.saveGame === "function" && !window.saveGame._pvpPlusSlotSynced) {
      const origSave = window.saveGame;
      const wrapped = function() {
        syncActiveDeckToSlot();
        return origSave.apply(this, arguments);
      };
      wrapped._pvpPlusSlotSynced = true;
      window.saveGame = wrapped;
      try { saveGame = wrapped; } catch (_) {}
    }

    if (!document._pvpArenaPlusObs && typeof MutationObserver !== "undefined" && document.body) {
      let timer = null;
      const obs = new MutationObserver(() => {
        if (uiBusy) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(runAllUiEnhancements, 40);
      });
      obs.observe(document.body, { childList: true, subtree: true });
      document._pvpArenaPlusObs = obs;
    }

    runAllUiEnhancements();
  }

  const boot = () => {
    install();
    setTimeout(install, 450);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
