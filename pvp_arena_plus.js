// =========================================================
// 🌟 オンライン対戦 拡張パック v2（pvp_arena_plus.js）
//   1. ガイド完全版（未登場キャラ非表示・ロビーボタン統一）＆ 戦況早見表
//   2. 隊員詳細の固有カード3枚を実データ表示 ＆ 隊員画面へのパッシブ表示
//   3. 手札の元素反応リアルタイムプレビュー
//   4. 対戦デッキ3枠スロット保存＆名前変更
//   5. 対戦中ワンタップ定型スタンプ（Firebase同期＆AI返信）
//   6. 試合終了時のバトル統計 ＆ MVPカード表彰
//   7. 連勝オーラ（ロビー＆VS演出）＆ 対人デイリー報酬
// =========================================================
(function installPvpArenaPlus() {
  if (window._mfPvpArenaPlusV2Loaded) return;
  window._mfPvpArenaPlusV2Loaded = true;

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

  const ELEM_META = {
    fire:  { icon: "🔥", name: "炎" },
    ice:   { icon: "❄️", name: "氷" },
    water: { icon: "💧", name: "水" },
    bolt:  { icon: "⚡", name: "雷" },
    wind:  { icon: "🌪️", name: "風" },
    earth: { icon: "🪨", name: "岩" },
    arc:   { icon: "✨", name: "煌" }
  };

  // 限定キャラの登場順（未登場キャラを一覧に出さないための参照用）
  const LIMITED_RELEASE_ORDER = [
    { id: "mikoto",   label: "ミコト",       unlockMonthIdx: 0 }, // 11〜12月
    { id: "celestia", label: "セレスティア", unlockMonthIdx: 1 }, // 1月
    { id: "sylphy",   label: "シルフィ",     unlockMonthIdx: 2 }, // 2月
    { id: "serina",   label: "セリナ",       unlockMonthIdx: 3 }, // 3月
    { id: "lily",     label: "リリー",       unlockMonthIdx: 4 }, // 4月
    { id: "marina",   label: "マリーナ",     unlockMonthIdx: 5 }, // 5月
    { id: "iris",     label: "アイリス",     unlockMonthIdx: 6 }  // 6月
  ];

  let trackedRoomId = "";
  let stampPollTimer = null;
  let lastSeenStampTs = 0;
  let lastStampSentAt = 0;
  let stampDrawerOpen = false;
  let uiBusy = false;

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
      cardScores: {}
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

  function getLeaderPassiveSafe(charId) {
    if (window.MF_PVP_CORE?.getLeaderPassive) {
      return window.MF_PVP_CORE.getLeaderPassive(charId);
    }
    return { icon: "⚔️", name: "強襲の指揮", desc: "3連チェイン3枚目の威力+12%" };
  }

  // 現在登場済みの限定キャラだけを返す（未登場キャラを完全除外）
  function getReleasedLimitedIds() {
    const chars = window.MF_DATA?.CHARACTERS || {};
    const owned = new Set(Array.isArray(state?.ownedChars) ? state.ownedChars : []);
    const activeSet = new Set();

    try {
      if (typeof goGetScheduleInfo === "function") {
        const sc = goGetScheduleInfo();
        if (sc?.puId) activeSet.add(sc.puId);
        if (sc?.rerunActive && sc?.rerunId) activeSet.add(sc.rerunId);
      }
    } catch (_) {}

    // 現在月（11〜12月=0, 1月=1, 2月=2...）
    let curMonth = new Date().getMonth() + 1;
    try {
      if (typeof goTodayInfo === "function") curMonth = goTodayInfo().month || curMonth;
    } catch (_) {}
    const monthProgressIdx = (curMonth === 11 || curMonth === 12) ? 0 : Math.min(6, curMonth);

    return LIMITED_RELEASE_ORDER
      .filter(entry => {
        if (!chars[entry.id]) return false;
        if (owned.has(entry.id)) return true;
        if (activeSet.has(entry.id)) return true;
        return entry.unlockMonthIdx <= monthProgressIdx;
      })
      .map(entry => entry.id);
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
        position: absolute; left: 4px; right: 4px; top: 24px; z-index: 6;
        text-align: center; font-size: 9px; font-weight: 900; color: #111827;
        background: linear-gradient(90deg, #fde047, #fb923c);
        border: 1px solid #fff; border-radius: 999px; padding: 1px 4px;
        pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        animation: pvpReactGlow 1.2s ease-in-out infinite;
      }
      #pvp-stamp-drawer {
        display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px;
        background: #141728; border: 1.5px solid #facc15; border-radius: 10px;
        padding: 7px; margin-bottom: 7px;
      }
      .pvp-stamp-choice {
        background: #1e243b; color: #f8fafc; border: 1px solid #475569;
        border-radius: 8px; padding: 6px 4px; font-size: 10.5px; font-weight: 900;
        cursor: pointer; text-align: center;
      }
      .pvp-stamp-choice:active { transform: scale(0.96); }
      .pvp-stamp-toast {
        position: fixed; left: 50%; z-index: 2450; pointer-events: none;
        padding: 8px 16px; border-radius: 999px; font-size: 13px; font-weight: 900;
        color: #fff; white-space: nowrap; box-shadow: 0 8px 24px rgba(0,0,0,0.65);
        animation: pvpStampPop 2.4s cubic-bezier(0.16,1,0.3,1) forwards;
      }
      .pvp-streak-pill {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 2px 10px; border-radius: 999px;
        background: linear-gradient(90deg, #ea580c, #f59e0b, #fde047);
        color: #111827; font-size: 10.5px; font-weight: 900;
        animation: pvpStreakFlame 1.5s ease-in-out infinite;
      }
      .pvp-unit-passive-box {
        margin: 8px 0;
        padding: 8px 10px;
        border-radius: 10px;
        border: 1.5px solid #f59e0b;
        background: linear-gradient(135deg, rgba(245,158,11,0.14), rgba(15,23,42,0.08));
        text-align: left;
        font-size: 11px;
        line-height: 1.5;
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================
  // 1. 📖 ガイド完全版（4タブ・未登場キャラ除外・ロビーボタン完全統一）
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
      const chars = window.MF_DATA?.CHARACTERS || {};
      const releasedLimitedIds = getReleasedLimitedIds();
      const limitedRowsHtml = releasedLimitedIds.map(id => {
        const ch = chars[id];
        const lp = getLeaderPassiveSafe(id);
        return `<tr><td>${lp.icon} ${esc(ch?.name || id)}</td><td>${esc(lp.desc)}</td></tr>`;
      }).join("");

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
              ${limitedRowsHtml}
              <tr><td>⚔️ 通常・攻撃系</td><td>3連チェイン3枚目の威力+12%</td></tr>
              <tr><td>💥 通常・崩し系</td><td>崩し威力+15% ＆ 破壊時EX+8%</td></tr>
              <tr><td>🛡️ 通常・防御系</td><td>開幕防壁+700 ＆ ジャストガード+30%</td></tr>
              <tr><td>✨ 通常・支援系</td><td>回復効果+12% ＆ 毎ターンEX+5%</td></tr>
            </table>
            <p style="margin-top:6px; color:#94a3b8; font-size:10px;">※今後登場する限定隊員の固有パッシブは登場後に自動追加されます。各隊員のパッシブは隊員画面でも確認できます。</p>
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

  // アリーナメイン画面の「📖 ルール・コツ」ボタンも確実に新4タブ版へ差し替える
  function syncLobbyGuideButton(container) {
    if (!container || container.querySelector(".pvp-arena-shell")) return;
    const btn = container.querySelector("#pvp-arena-guide-btn");
    if (btn && btn.dataset.plusGuideBound !== "1") {
      btn.dataset.plusGuideBound = "1";
      btn.onclick = (e) => {
        e?.stopPropagation?.();
        openEnhancedPvpGuide("basic");
      };
    }
  }

  // =========================================================
  // 2. 👤 アリーナ隊員詳細モーダルを「本物の固有カード3枚＋リーダーパッシブ＋育成」へ完全刷新
  // =========================================================
  function ensureCharDetailShadowHost() {
    let host = document.getElementById("pvp-chardet-shadow-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "pvp-chardet-shadow-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99999; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function resolveCharImgSafe(cid) {
    if (window.MF_SYNC_CHAR_IMG?.resolve) {
      const s = window.MF_SYNC_CHAR_IMG.resolve(cid);
      if (s) return s;
    }
    const ch = window.MF_DATA?.CHARACTERS?.[cid];
    if (ch?.image) return ch.image;
    const base = cid === "protagonist" ? "assets/protagonist_m_cool" : `assets/${cid}`;
    if (window.MF_RESOLVED_IMG_SRC?.[base]) return window.MF_RESOLVED_IMG_SRC[base];
    return `${base}.jpg?v=${window.MF_IMG_VER || "536"}`;
  }

  function openRealPvpCharDetail(charId) {
    const ch = (typeof getCharProfile === "function" ? getCharProfile(charId) : null)
      || window.MF_DATA?.CHARACTERS?.[charId];
    if (!ch) return;

    const party = Array.isArray(state?.onlinePvp?.pvpParty) ? state.onlinePvp.pvpParty : [];
    const inParty = party.includes(charId);
    const isLeader = party[0] === charId;
    const growth = window.MF_PVP_CORE?.getCharGrowthInfo
      ? window.MF_PVP_CORE.getCharGrowthInfo(charId, "standard")
      : { lv: Number(state?.charLevels?.[charId] || 1), dupe: Number(state?.charDupes?.[charId] || 0), bondLv: 1, growthMult: 1, awakenings: [] };
    const lp = getLeaderPassiveSafe(charId);
    const pwr = typeof window.calcCharPower === "function" ? Math.round(Number(window.calcCharPower(charId) || 0)) : 0;
    const elKey = String(ch.element || "fire").toLowerCase();
    const em = ELEM_META[elKey] || ELEM_META.fire;

    // 各キャラ本来の固有カード3枚を取得（全員同じテンプレにしない！）
    let nativeCards = [];
    try {
      if (typeof window.MF_CARDS?.getCharCards === "function") {
        nativeCards = window.MF_CARDS.getCharCards(charId) || [];
      }
    } catch (_) {}

    const pvpCards = nativeCards.slice(0, 3).map((nc, idx) => {
      if (window.MF_PVP_CORE?.convertCardToPvpFormat) {
        return {
          raw: nc,
          pvp: window.MF_PVP_CORE.convertCardToPvpFormat(nc, {
            isCharCard: true,
            charId,
            ownerName: ch.name || charId,
            growth,
            ruleMode: "standard",
            fallbackElem: elKey,
            uidSuffix: `det_${idx}`
          })
        };
      }
      return { raw: nc, pvp: nc };
    });

    const typeLabel = t => t === "break" ? "💥 崩し" : (t === "defense" || t === "guard" ? "🛡️ 防御" : (t === "support" || t === "buff" || t === "heal" ? "💚 支援" : "⚔️ 攻撃"));

    const cardsHtml = pvpCards.length > 0 ? pvpCards.map(({ raw, pvp }) => {
      const cEm = ELEM_META[pvp.element] || em;
      const effParts = [];
      if (pvp.power > 0) effParts.push(`威力×${pvp.power}`);
      if (pvp.type === "break") effParts.push(`防壁特効×${pvp.breakMult || 2.4}`);
      if (pvp.shield > 0) effParts.push(`防壁+${Number(pvp.shield).toLocaleString()}`);
      if (pvp.heal > 0) effParts.push(`回復+${Number(pvp.heal).toLocaleString()}`);
      if (pvp.buff > 0) effParts.push(`次撃+${Math.round(pvp.buff * 100)}%`);
      if (pvp.apGain > 0) effParts.push(`AP+${pvp.apGain}`);
      if (pvp.draw > 0) effParts.push(`${pvp.draw}ドロー`);
      const bonusStr = Array.isArray(pvp.bonusTags) && pvp.bonusTags.length > 0
        ? `<div style="margin-top:3px; font-size:9.5px; color:#facc15; font-weight:900;">✨ 育成覚醒：${pvp.bonusTags.map(esc).join(" ／ ")}</div>`
        : "";

      return `
        <div class="card-row">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:3px;">
            <strong style="font-size:12px; color:#f8fafc;">${raw.icon || pvp.icon || "🃏"} ${esc(raw.name || pvp.name)}</strong>
            <span class="pill" style="background:#facc15; color:#111; border-color:#fde047;">AP ${Number(pvp.cost ?? raw.cost ?? 1)}</span>
          </div>
          <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:4px;">
            <span class="pill">${typeLabel(pvp.type)}</span>
            <span class="pill">${cEm.icon} ${cEm.name}属性</span>
          </div>
          ${raw.summary ? `<div style="font-size:10.5px; color:#38bdf8; font-weight:900;">${esc(raw.summary)}</div>` : ""}
          ${raw.desc ? `<div style="font-size:10px; color:#cbd5e1; line-height:1.45; margin-top:2px;">${esc(raw.desc)}</div>` : ""}
          ${effParts.length ? `<div style="font-size:10px; color:#fde68a; margin-top:3px; font-weight:800;">⚔️ 対人戦性能：${effParts.join(" ／ ")}</div>` : ""}
          ${bonusStr}
        </div>
      `;
    }).join("") : `<div style="font-size:11px; color:#94a3b8;">固有カード情報が見つかりませんでした</div>`;

    const imgUrl = resolveCharImgSafe(charId);
    const stars = "★".repeat(growth.dupe) + "☆".repeat(Math.max(0, 5 - growth.dupe));

    const host = ensureCharDetailShadowHost();
    const sr = host.shadowRoot;
    sr.innerHTML = `
      <style>
        .ov { position:fixed; inset:0; background:rgba(2,6,23,0.78); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box; }
        .box { width:100%; max-width:440px; max-height:88dvh; overflow-y:auto; background:#0f172a; color:#f8fafc; border:2px solid #facc15; border-radius:14px; padding:13px; box-sizing:border-box; text-align:left; font-family:inherit; box-shadow:0 14px 36px rgba(0,0,0,0.68); }
        .top { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:9px; }
        .pill { display:inline-block; padding:1px 7px; border-radius:999px; font-size:10px; font-weight:900; background:#1e293b; border:1px solid #475569; color:#e2e8f0; }
        .sec { background:#141a2e; border:1.5px solid #334155; border-radius:10px; padding:9px 10px; margin-bottom:9px; }
        .card-row { background:#192038; border:1px solid #334155; border-radius:9px; padding:8px 9px; margin-bottom:6px; }
        .btn { background:#1e293b; color:#f8fafc; border:1.5px solid #facc15; border-radius:9px; padding:6px 10px; font-size:11.5px; font-weight:900; cursor:pointer; }
        .btn-go { background:linear-gradient(135deg,#10b981,#059669); border-color:#34d399; color:#fff; width:100%; padding:10px; font-size:12.5px; }
      </style>
      <div class="ov" id="cd-ov">
        <div class="box" id="cd-box">
          <div class="top">
            <strong style="font-size:14.5px; color:#fde047;">👤 隊員詳細（固有カード・パッシブ）</strong>
            <button class="btn" id="cd-close">閉じる ✕</button>
          </div>

          <div style="display:flex; gap:10px; align-items:center; margin-bottom:10px;">
            <div style="width:84px; height:104px; border-radius:10px; overflow:hidden; border:2px solid #facc15; background:#1e293b; flex-shrink:0; display:flex; align-items:center; justify-content:center;">
              <img src="${esc(imgUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; object-position:top center;" onerror="this.style.display='none';" />
            </div>
            <div style="flex:1; min-width:0;">
              <div style="font-size:16px; font-weight:900; margin-bottom:4px;">${esc(ch.name || charId)}</div>
              <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:5px;">
                <span class="pill">${em.icon} ${em.name}属性</span>
                <span class="pill">Lv.${growth.lv}</span>
                <span class="pill" style="color:#facc15;">${stars}</span>
                <span class="pill" style="color:#f472b6;">💕絆${growth.bondLv}</span>
                ${pwr > 0 ? `<span class="pill">戦力 ${pwr.toLocaleString()}</span>` : ""}
              </div>
              <div style="font-size:10.5px; color:#cbd5e1; line-height:1.45;">
                ${esc(ch.role || ch.title || ch.desc || "第7クリアラー小隊の隊員")}
              </div>
            </div>
          </div>

          <div class="sec" style="border-color:#f59e0b; background:linear-gradient(135deg, rgba(245,158,11,0.16), rgba(15,23,42,0.85));">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <strong style="font-size:12px; color:#fde047;">👑 対人リーダーパッシブ（1枠目配置時）</strong>
              ${isLeader ? `<span class="pill" style="background:#10b981; color:#fff; border-color:#34d399;">発動中</span>` : ""}
            </div>
            <div style="font-size:12.5px; font-weight:900; color:#fff; margin-bottom:2px;">${lp.icon} ${esc(lp.name)}</div>
            <div style="font-size:11px; color:#fef08a;">${esc(lp.desc)}</div>
            ${growth.awakenings?.length ? `<div style="font-size:10px; color:#7dd3fc; margin-top:5px; font-weight:800;">💪 現在の育成覚醒：${growth.awakenings.map(esc).join(" ／ ")}</div>` : `<div style="font-size:10px; color:#94a3b8; margin-top:5px;">※3凸・完凸・絆Lv5で追加の対戦覚醒が解放されます</div>`}
          </div>

          <div style="font-size:12px; font-weight:900; color:#fde047; margin-bottom:6px;">
            🃏 この隊員の固有カード（3枚）
          </div>
          ${cardsHtml}

          <button class="btn ${inParty ? "" : "btn-go"}" id="cd-toggle" style="width:100%; padding:10px; margin-top:4px;">
            ${inParty ? "対戦小隊から外す" : "✅ 対戦小隊に編成する"}
          </button>
        </div>
      </div>
    `;

    sr.getElementById("cd-ov")?.addEventListener("click", (e) => {
      if (e.target.id === "cd-ov") host.style.display = "none";
    });
    sr.getElementById("cd-box")?.addEventListener("click", e => e.stopPropagation());
    sr.getElementById("cd-close")?.addEventListener("click", () => { host.style.display = "none"; });
    sr.getElementById("cd-toggle")?.addEventListener("click", () => {
      window.pvpTogglePartyChar?.(charId);
      openRealPvpCharDetail(charId);
    });

    host.style.display = "block";
    playSfx?.("tap");
  }

  // =========================================================
  // 3. 👑 隊員画面（通常編成・育成・詳細モーダル・アリーナ小隊タブ）へパッシブを表示
  // =========================================================
  function findCharByTextInElement(el) {
    const chars = Object.values(window.MF_DATA?.CHARACTERS || {});
    if (!chars.length || !el) return null;

    // 1. まず見出し・太字テキストから完全一致を探す
    const headings = Array.from(el.querySelectorAll("h2, h3, h4, strong, .char-name, .unit-name"));
    for (const h of headings) {
      const txt = (h.textContent || "").trim();
      if (!txt || txt.length > 26) continue;
      const exact = chars.find(c => c.name && (txt === c.name || txt.endsWith(` ${c.name}`) || txt.includes(`『${c.name}』`)));
      if (exact) return exact;
    }

    // 2. ボタンの onclick 属性にあるキャラID（例：('mikoto')）から特定
    const btns = Array.from(el.querySelectorAll("[onclick]"));
    for (const b of btns) {
      const oc = b.getAttribute("onclick") || "";
      for (const c of chars) {
        if (oc.includes(`'${c.id}'`) || oc.includes(`"${c.id}"`)) return c;
      }
    }
    return null;
  }

  function buildPassiveBannerHtml(ch, badgeText = "") {
    const lp = getLeaderPassiveSafe(ch.id);
    const growth = window.MF_PVP_CORE?.getCharGrowthInfo
      ? window.MF_PVP_CORE.getCharGrowthInfo(ch.id, "standard")
      : null;
    const awakeHtml = growth?.awakenings?.length
      ? `<div style="font-size:10px; color:#0284c7; font-weight:800; margin-top:2px;">💪 対戦覚醒：${growth.awakenings.map(esc).join(" ／ ")}</div>`
      : "";
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:2px;">
        <strong style="color:#d97706; font-size:11.5px;">👑 対人リーダーパッシブ（1枠目配置時）</strong>
        ${badgeText ? `<span class="tag" style="background:#10b981; color:#fff; font-size:9.5px; font-weight:900;">${esc(badgeText)}</span>` : ""}
      </div>
      <div><strong>${lp.icon} ${esc(lp.name)}</strong>：${esc(lp.desc)}</div>
      ${awakeHtml}
    `;
  }

  function injectPassiveIntoUnitScreens() {
    const chars = window.MF_DATA?.CHARACTERS || {};

    // A. アリーナの「👥 対戦小隊」タブ各隊員行へパッシブ1行追記
    const pvpBox = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (pvpBox && !pvpBox.querySelector(".pvp-arena-shell") && (pvpBox.textContent || "").includes("隊員名をタップで詳細表示")) {
      const pvpParty = Array.isArray(state?.onlinePvp?.pvpParty) ? state.onlinePvp.pvpParty : [];
      pvpBox.querySelectorAll("[onclick*='pvpOpenCharDetail']").forEach(row => {
        if (row.querySelector(".pvp-plus-row-passive")) return;
        const m = (row.getAttribute("onclick") || "").match(/pvpOpenCharDetail\(\s*['"]([^'"]+)['"]\s*\)/);
        if (!m || !m[1]) return;
        const cid = m[1];
        const lp = getLeaderPassiveSafe(cid);
        const isLead = pvpParty[0] === cid;
        const infoCol = row.querySelector("div[style*='min-width:0']");
        if (!infoCol) return;
        const line = document.createElement("div");
        line.className = "pvp-plus-row-passive";
        line.style.cssText = "font-size:9.5px; color:#d97706; font-weight:800; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;";
        line.textContent = `${isLead ? "👑リーダー発動中：" : "リーダー時："}${lp.icon}${lp.name}（${lp.desc}）`;
        infoCol.appendChild(line);
      });
    }

    // B. 通常画面の「隊員詳細モーダル」（#modal-char-detail 等）へ対人リーダーパッシブを自動挿入
    const activeModals = Array.from(document.querySelectorAll(".modal-overlay.active, .modal.active"));
    activeModals.forEach(modal => {
      if (modal.id === "modal-player-idcard" || modal.id === "modal-go-lineup" || modal.id === "modal-go-rates") return;
      const box = modal.querySelector(".modal-box") || modal;
      const txt = box.textContent || "";
      const looksLikeCharModal = txt.includes("固有スキル") || txt.includes("バトル専用カード") || txt.includes("限界突破") || txt.includes("戦技：");
      if (!looksLikeCharModal) return;

      const ch = findCharByTextInElement(box);
      if (!ch) return;
      const existing = box.querySelector(".pvp-unit-passive-box");
      if (existing && existing.dataset.cid === ch.id) return;
      existing?.remove();

      const div = document.createElement("div");
      div.className = "pvp-unit-passive-box";
      div.dataset.cid = ch.id;
      div.innerHTML = buildPassiveBannerHtml(ch);

      const skillSec = Array.from(box.querySelectorAll("div")).find(d =>
        d.parentElement === box && ((d.textContent || "").includes("固有スキル") || (d.textContent || "").includes("隊員スキル") || (d.textContent || "").includes("バトル専用カード"))
      );
      if (skillSec && skillSec.parentElement) skillSec.parentElement.insertBefore(div, skillSec);
      else box.appendChild(div);
    });

    // C. 隊員・編成画面（#view-party / #view-growth）が表示中なら、表示中キャラ／リーダーのパッシブを表示
    ["view-growth", "view-party"].forEach(viewId => {
      const view = document.getElementById(viewId);
      if (!view || !view.classList.contains("active")) return;

      if (viewId === "view-party") {
        const leadId = Array.isArray(state?.party) && state.party[0] ? state.party[0] : "";
        const ch = chars[leadId];
        if (!ch) return;
        const existing = view.querySelector(".pvp-unit-passive-box");
        if (existing && existing.dataset.cid === ch.id) return;
        existing?.remove();

        const firstCard = view.querySelector(".card") || view;
        const div = document.createElement("div");
        div.className = "pvp-unit-passive-box";
        div.dataset.cid = ch.id;
        div.innerHTML = buildPassiveBannerHtml(ch, `小隊1枠目：${ch.name}`);
        firstCard.appendChild(div);
      } else if (viewId === "view-growth") {
        const txt = view.textContent || "";
        if (!txt.includes("固有スキル") && !txt.includes("限界突破") && !txt.includes("戦力")) return;
        const ch = findCharByTextInElement(view);
        if (!ch) return;
        const existing = view.querySelector(".pvp-unit-passive-box");
        if (existing && existing.dataset.cid === ch.id) return;
        existing?.remove();

        const targetCard = Array.from(view.querySelectorAll(".card")).find(c => (c.textContent || "").includes(ch.name)) || view.querySelector(".card");
        if (!targetCard) return;
        const div = document.createElement("div");
        div.className = "pvp-unit-passive-box";
        div.dataset.cid = ch.id;
        div.innerHTML = buildPassiveBannerHtml(ch, ch.name);
        targetCard.appendChild(div);
      }
    });
  }

  function hookGuideAndInspector() {
    window.pvpOpenGuideModal = openEnhancedPvpGuide;
    window.pvpOpenCharDetail = openRealPvpCharDetail;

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
  // 4. 📂 対戦デッキ 3枠スロット保存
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
  // 5. 🔥 連勝オーラ ＆ 🎁 対人デイリー報酬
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
  // 6. ⚡ 手札の元素反応リアルタイムプレビュー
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
    let activeAura = "";
    const auraSpan = Array.from(shell.querySelectorAll("span")).find(sp => /付着/.test(sp.textContent || ""));
    if (auraSpan) activeAura = extractElemFromText(auraSpan.textContent);

    const filledSlots = Array.from(shell.querySelectorAll(".pvp-slot-box.filled"));
    filledSlots.forEach(slot => {
      const slotElem = extractElemFromText(slot.textContent);
      if (!slotElem) return;
      if (!activeAura || activeAura === slotElem) activeAura = slotElem;
      else activeAura = "";
    });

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
  // 7. 💬 対戦中ワンタップ定型スタンプ（Firebase同期＆AI返信）
  // =========================================================
  function hookRoomFetchTracker() {
    if (typeof window.fetch !== "function" || window.fetch._pvpPlusTracked) return;
    const origFetch = window.fetch;
    const wrapped = function(input) {
      try {
        const url = typeof input === "string" ? input : (input?.url || "");
        const m = url.match(/\/pvpRooms\/([^/?]+?)(?:\.json|\/)/);
        if (m && m[1]) trackedRoomId = decodeURIComponent(m[1]);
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
  // 8. 📊 バトル統計 ＆ 👑 MVPカード集計＆表示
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
  // 🔄 統合オブザーバー
 // =========================================================
  function runAllUiEnhancements() {
    if (uiBusy) return;
    uiBusy = true;
    try {
      ensurePlusStyle();
      hookGuideAndInspector();
      injectVsIntroStreakAura();
      injectPassiveIntoUnitScreens();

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
        syncLobbyGuideButton(container);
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
