// =========================================================
// ⚔️ オンライン対戦（ソロ統一TCGバトルUI・24枚固定・元素共鳴＆相性・VS演出・専用BGM・戦力差50〜150%）
// 🪪 指揮官IDカード（OPERATOR PASS形式・自動同期）＆ フレンド申請
// 🃏 アリーナ画面内 対戦専用24枚デッキ＆詳細確認モーダル
// =========================================================
(function installOnlinePvpAndSocial() {
  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const LS_PVP_SEEN_PREFIX = "mf_dot_seen_pvp_rank_";
  const LS_PVP_BGM_MUTE = "mf_pvp_bgm_muted_v1";

  const PVP_REQ_PARTY = 4;
  const PVP_REQ_TACTICS = 12;
  const BASE_HP = 10000;
  const BASE_ATK = 1000;
  const BASE_DEF = 500;
  const TURN_LIMIT_SEC = 45;
  const AUTO_SYNC_COOLDOWN_MS = 45000;

  const RANK_TIERS = [
    { min: 2000, level: 6, name: "グランドマスター", icon: "👑", color: "#f43f5e", bg: "linear-gradient(135deg,#ec4899,#8b5cf6,#06b6d4,#f59e0b)" },
    { min: 1750, level: 5, name: "マスター",         icon: "🌌", color: "#a855f7", bg: "linear-gradient(135deg,#4c1d95,#9333ea,#ec4899)" },
    { min: 1500, level: 4, name: "ダイヤ",           icon: "💎", color: "#38bdf8", bg: "linear-gradient(135deg,#0c4a6e,#0284c7,#38bdf8)" },
    { min: 1300, level: 3, name: "プラチナ",         icon: "💠", color: "#14b8a6", bg: "linear-gradient(135deg,#115e59,#0d9488,#2dd4bf)" },
    { min: 1150, level: 2, name: "ゴールド",         icon: "🥇", color: "#f59e0b", bg: "linear-gradient(135deg,#78350f,#d97706,#fbbf24)" },
    { min: 1000, level: 1, name: "シルバー",         icon: "🥈", color: "#94a3b8", bg: "linear-gradient(135deg,#334155,#64748b,#cbd5e1)" },
    { min: 0,    level: 0, name: "ブロンズ",         icon: "🥉", color: "#b45309", bg: "linear-gradient(135deg,#451a03,#92400e,#d97706)" }
  ];

  const ELEM_META = {
    fire:  { icon: "🔥", name: "炎", resName: "紅蓮の共鳴" },
    ice:   { icon: "❄️", name: "氷", resName: "極氷の共鳴" },
    water: { icon: "💧", name: "水", resName: "蒼海の共鳴" },
    bolt:  { icon: "⚡", name: "雷", resName: "迅雷の共鳴" },
    wind:  { icon: "🌪️", name: "風", resName: "烈風の共鳴" },
    earth: { icon: "🪨", name: "岩", resName: "磐石の共鳴" }
  };

  const RESONANCE_DEFS = {
    fire:    { key: "fire",    icon: "🔥", name: "紅蓮の共鳴",     color: "#ef4444", beats: "ice",   weakTo: "water", desc: "攻撃力 +10%",                   stats: { atk: 0.10 } },
    ice:     { key: "ice",     icon: "❄️", name: "極氷の共鳴",     color: "#38bdf8", beats: "wind",  weakTo: "fire",  desc: "防御力 +8% ／ 防壁効果 +12%",   stats: { def: 0.08, shield: 0.12 } },
    wind:    { key: "wind",    icon: "🌪️", name: "烈風の共鳴",     color: "#34d399", beats: "earth", weakTo: "ice",   desc: "崩し威力 +18% ／ 開幕AP +1",    stats: { breakBonus: 0.18, startAp: 1 } },
    earth:   { key: "earth",   icon: "🪨", name: "磐石の共鳴",     color: "#d97706", beats: "bolt",  weakTo: "wind",  desc: "防御力 +16% ／ 開幕防壁 +1000", stats: { def: 0.16, startShield: 1000 } },
    bolt:    { key: "bolt",    icon: "⚡", name: "迅雷の共鳴",     color: "#eab308", beats: "water", weakTo: "earth", desc: "開幕EX +20% ／ EX獲得 +15%",    stats: { startEx: 20, exGain: 0.15 } },
    water:   { key: "water",   icon: "💧", name: "蒼海の共鳴",     color: "#3b82f6", beats: "fire",  weakTo: "bolt",  desc: "最大HP +10% ／ 回復効果 +15%",  stats: { hp: 0.10, heal: 0.15 } },
    rainbow: { key: "rainbow", icon: "✨", name: "四元素の共鳴",   color: "#a855f7", beats: "",      weakTo: "",      desc: "全ステ +6% ／ 元素反応 +10%",   stats: { hp: 0.06, atk: 0.06, def: 0.06, reactBonus: 0.10 } },
    neutral: { key: "neutral", icon: "⚔️", name: "第7小隊の共鳴",  color: "#64748b", beats: "",      weakTo: "",      desc: "全ステ +3%",                    stats: { hp: 0.03, atk: 0.03, def: 0.03 } }
  };

  let pvpLobbyTab = "match"; // "match" | "deck" | "friends"
  let roomRuleChoice = "standard"; // "standard" | "flat"
  let joinRoomInput = "";
  let deckEditorMode = "tactic"; // "tactic" | "party"

  let friendsMap = {};
  let incomingReqs = {};
  let outgoingReqUids = new Set();
  let incomingInvites = {};
  let profileCache = {};
  let lastProfilePublishAt = 0;
  let lastProfileSig = "";
  let _lastSocialSig = "";

  let pvpRankCache = [];
  let pvpRankLoading = false;
  let pvpRankUnread = false;
  let pvpRankLatestSig = "";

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
  let shownIntroRoomId = null;
  let vsIntroTimer = null;

  // =========================================================
  // 🎵 オンライン対戦専用BGM ＆ ランク連動ファンファーレエンジン
  // =========================================================
  
      const PvpBgmEngine = (() => {
    let ctx = null;
    let step = 0;
    let playing = false;
    let pendingStart = false;
    let startDelayTimer = null;
    let savedNativeGain = null;
    let muted = localStorage.getItem(LS_PVP_BGM_MUTE) === "1";

    const BASS_SEQ = [
      73.42, 73.42, 146.83, 73.42,  87.31, 87.31, 174.61, 87.31,
      98.00, 98.00, 196.00, 98.00,  110.00, 110.00, 130.81, 110.00,
      73.42, 73.42, 146.83, 73.42,  116.54, 116.54, 233.08, 116.54,
      130.81, 130.81, 261.63, 130.81, 110.00, 123.47, 130.81, 146.83
    ];
    const LEAD_SEQ = [
      587.33, 0, 659.25, 698.46,  0, 659.25, 587.33, 523.25,
      440.00, 0, 523.25, 587.33,  659.25, 0, 587.33, 523.25,
      587.33, 0, 698.46, 880.00,  0, 783.99, 698.46, 659.25,
      587.33, 659.25, 698.46, 880.00, 1046.50, 0, 880.00, 659.25
    ];
    const ARP_SEQ = [
      293.66, 349.23, 440.00, 587.33, 349.23, 440.00, 523.25, 698.46,
      392.00, 466.16, 587.33, 783.99, 329.63, 440.00, 523.25, 659.25
    ];

        function getCtx() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        ctx._mfPvpDedicated = true;
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }


    function playNoteAt(ac, when, freq, type, dur, vol, detune = 0) {
      if (!freq || freq <= 0) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, when);
      if (detune) osc.detune.setValueAtTime(detune, when);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(vol, when + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(when);
      osc.stop(when + dur + 0.03);
    }

    function playKick(ac) {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    function playHat(ac, accent) {
      const now = ac.currentTime;
      const len = Math.floor(ac.sampleRate * (accent ? 0.055 : 0.03));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filt = ac.createBiquadFilter();
      filt.type = "highpass";
      filt.frequency.setValueAtTime(accent ? 5200 : 7800, now);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(accent ? 0.055 : 0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (accent ? 0.055 : 0.03));
      src.connect(filt);
      filt.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
    }

    function tick() {
      if (!playing || muted || document.hidden) return;
      const ac = getCtx();
      if (!ac || ac.state !== "running") return;
      const idx = step % 32;
      const now = ac.currentTime;
      if (idx % 4 === 0) playKick(ac);
      if (idx % 4 === 2) playHat(ac, true);
      else if (idx % 2 === 1) playHat(ac, false);
      playNoteAt(ac, now, BASS_SEQ[idx], "sawtooth", 0.17, 0.055);
      playNoteAt(ac, now, ARP_SEQ[step % 16], "triangle", 0.12, 0.028);
      if (LEAD_SEQ[idx] > 0) {
        playNoteAt(ac, now, LEAD_SEQ[idx], "square", 0.20, 0.034, -5);
        playNoteAt(ac, now, LEAD_SEQ[idx], "sawtooth", 0.20, 0.022, 6);
      }
      step += 1;
    }

    function playVsFanfare(rankLevel = 1) {
      if (muted) return;
      const ac = getCtx();
      if (!ac) return;
      const t0 = ac.currentTime + 0.03;
      playNoteAt(ac, t0, 110, "sine", 0.35, 0.22);
      playNoteAt(ac, t0 + 0.18, 73.42, "sawtooth", 0.45, 0.12);

      if (rankLevel <= 1) {
        playNoteAt(ac, t0 + 0.16, 440, "triangle", 0.25, 0.10);
        playNoteAt(ac, t0 + 0.30, 587.33, "triangle", 0.45, 0.12);
      } else if (rankLevel <= 3) {
        [440, 554.37, 659.25, 880].forEach((f, i) => playNoteAt(ac, t0 + 0.12 + i * 0.09, f, "sawtooth", 0.38, 0.075));
      } else if (rankLevel === 4) {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          playNoteAt(ac, t0 + 0.08 + i * 0.075, f, "triangle", 0.55, 0.085);
          playNoteAt(ac, t0 + 0.08 + i * 0.075, f * 0.5, "sawtooth", 0.42, 0.045);
        });
      } else {
        const chord = rankLevel >= 6
          ? [293.66, 440, 587.33, 739.99, 880, 1174.66, 1479.98]
          : [293.66, 440, 587.33, 698.46, 880, 1174.66];
        chord.forEach((f, i) => {
          playNoteAt(ac, t0 + 0.06 + i * 0.065, f, "sawtooth", 0.72, 0.068, -6);
          playNoteAt(ac, t0 + 0.06 + i * 0.065, f, "square", 0.65, 0.042, 6);
        });
        playNoteAt(ac, t0 + 0.52, 587.33, "sawtooth", 0.95, 0.09);
        playNoteAt(ac, t0 + 0.52, 880.00, "triangle", 0.95, 0.09);
        playNoteAt(ac, t0 + 0.52, 1174.66, "triangle", 1.05, 0.085);
      }
    }

    function hookNativeAudioGuard() {
      const ma = window.MF_AUDIO;
      if (!ma || typeof ma.playBgm !== "function" || ma.playBgm._pvpBgmGuarded) return;
      const origPlay = ma.playBgm;
      ma.playBgm = function() {
        if (window._mfPvpBgmActive) return;
        return origPlay.apply(this, arguments);
      };
      ma.playBgm._pvpBgmGuarded = true;
    }

    function pauseNativeBgm() {
      window._mfPvpBgmActive = true;
      hookNativeAudioGuard();
      try {
        const ma = window.MF_AUDIO;
        if (ma) {
          ["stopBgm", "pauseBgm", "stopMusic", "stop"].forEach(fn => {
            if (typeof ma[fn] === "function") try { ma[fn](); } catch (_) {}
          });
          // Web Audio / HTMLAudio を内部保持している場合も確実にミュート・一時停止
          const g = ma.bgmGain || ma.musicGain || ma.masterGain;
          if (g && g.gain && typeof g.gain.value === "number") {
            if (savedNativeGain === null) savedNativeGain = g.gain.value;
            g.gain.value = 0;
          }
          if (ma.bgmAudio && typeof ma.bgmAudio.pause === "function") ma.bgmAudio.pause();
          if (ma.audio && typeof ma.audio.pause === "function") ma.audio.pause();
          if (ma.bgmTimer) { clearInterval(ma.bgmTimer); ma.bgmTimer = null; }
        }
        document.querySelectorAll("audio").forEach(a => {
          try { if (!a.paused) a.pause(); } catch (_) {}
        });
      } catch (_) {}
    }

    function resumeNativeBgm() {
      window._mfPvpBgmActive = false;
      try {
        const ma = window.MF_AUDIO;
        if (ma) {
          const g = ma.bgmGain || ma.musicGain || ma.masterGain;
          if (g && g.gain && savedNativeGain !== null) {
            g.gain.value = savedNativeGain;
            savedNativeGain = null;
          }
          if (typeof ma.playBgm === "function") ma.playBgm("home");
        }
      } catch (_) {}
    }

    function beginLoopNow() {
      if (!playing) return;
      pendingStart = false;
      clearTimeout(startDelayTimer);
      startDelayTimer = null;
      clearInterval(window._mfPvpBgmTimer);
      if (!muted) getCtx();
      window._mfPvpBgmTimer = setInterval(tick, 145);
    }

    return {
      start(delayMs = 0) {
        pauseNativeBgm();
        if (playing && !pendingStart && window._mfPvpBgmTimer) return;
        playing = true;
        step = 0;
        clearTimeout(startDelayTimer);
        clearInterval(window._mfPvpBgmTimer);
        window._mfPvpBgmTimer = null;

        if (delayMs > 0) {
          pendingStart = true;
          startDelayTimer = setTimeout(beginLoopNow, delayMs);
        } else {
          beginLoopNow();
        }
      },
      startNowIfPending() {
        if (playing && pendingStart) beginLoopNow();
      },
      stop(restoreHome = true) {
        const wasActive = playing || pendingStart || window._mfPvpBgmActive;
        playing = false;
        pendingStart = false;
        clearTimeout(startDelayTimer);
        startDelayTimer = null;
        clearInterval(window._mfPvpBgmTimer);
        window._mfPvpBgmTimer = null;
        if (wasActive && restoreHome) resumeNativeBgm();
        else window._mfPvpBgmActive = false;
      },
      playVsFanfare,
      toggleMute() {
        muted = !muted;
        localStorage.setItem(LS_PVP_BGM_MUTE, muted ? "1" : "0");
        if (!muted && playing && !pendingStart) getCtx();
        return !muted;
      },
      isMuted: () => muted,
      isPlaying: () => playing || pendingStart
    };
  })();

  // =========================================================
  // 🎨 ソロ統一TCGバトルUI用CSS（#pvp-solo-arena）
  // =========================================================
  function ensurePvpBattleArenaStyle() {
    if (document.getElementById("pvp-solo-arena-style")) return;
    const st = document.createElement("style");
    st.id = "pvp-solo-arena-style";
    st.textContent = `
      .pvp-arena-shell {
        background: #0d0d17;
        border: 2px solid #facc15;
        border-radius: 14px;
        padding: 10px 9px 11px;
        color: #f8fafc;
        text-align: left;
        box-shadow: 0 8px 24px rgba(0,0,0,0.55);
      }
      .pvp-arena-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-bottom: 7px;
      }
      .pvp-turn-pill {
        background: #facc15;
        color: #111827;
        font-weight: 900;
        font-size: 11px;
        padding: 2px 9px;
        border-radius: 999px;
        flex-shrink: 0;
      }
      .pvp-top-btn {
        background: #141422;
        color: #f8fafc;
        border: 1.5px solid #facc15;
        border-radius: 9px;
        padding: 4px 8px;
        font-size: 10.5px;
        font-weight: 900;
        cursor: pointer;
        flex-shrink: 0;
      }
      .pvp-stage-box {
        border: 2px solid #facc15;
        border-radius: 10px;
        overflow: hidden;
        background: radial-gradient(circle at 50% 45%, #1f2440 0%, #0b0d17 75%);
        margin-bottom: 7px;
      }
      .pvp-hazard-bar {
        height: 8px;
        background: repeating-linear-gradient(-45deg, #facc15 0 10px, #111827 10px 20px);
      }
      .pvp-stage-inner {
        position: relative;
        min-height: 146px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 8px 10px;
      }
      .pvp-foe-portrait {
        width: 118px;
        height: 132px;
        border-radius: 10px;
        overflow: hidden;
        border: 2px solid rgba(250,204,21,0.75);
        box-shadow: 0 0 22px rgba(244,63,94,0.35);
        background: #181c30;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .pvp-foe-portrait img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: top center;
        display: block;
      }
      .pvp-hp-bar-track {
        height: 11px;
        border-radius: 999px;
        background: #23273d;
        border: 1px solid #3f4668;
        overflow: hidden;
      }
      .pvp-hp-bar-foe {
        height: 100%;
        background: linear-gradient(90deg, #ef4444, #fb7185);
        transition: width 0.25s ease;
      }
      .pvp-hp-bar-me {
        height: 100%;
        background: linear-gradient(90deg, #10b981, #34d399);
        transition: width 0.25s ease;
      }
      .pvp-ex-bar-fill {
        height: 100%;
        background: linear-gradient(90deg, #f59e0b, #fde047);
        transition: width 0.25s ease;
      }
      .pvp-shield-bar-fill {
        height: 100%;
        background: linear-gradient(90deg, #0ea5e9, #38bdf8);
        transition: width 0.25s ease;
      }
      .pvp-foe-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 3px 9px;
        border-radius: 999px;
        border: 1.5px solid #facc15;
        background: #191c2e;
        color: #fef08a;
        font-size: 10.5px;
        font-weight: 900;
      }
      .pvp-status-banner {
        border: 1.5px solid #ec4899;
        border-radius: 10px;
        background: linear-gradient(90deg, rgba(236,72,153,0.20), rgba(139,92,246,0.16));
        padding: 7px 10px;
        margin-bottom: 7px;
      }
      .pvp-playmat-row {
        display: grid;
        grid-template-columns: 50px 1fr 1fr 1fr 50px;
        gap: 5px;
        margin-bottom: 6px;
      }
      .pvp-pile-box {
        border: 1.5px solid #facc15;
        border-radius: 10px;
        background: #141728;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 6px 2px;
        text-align: center;
        min-height: 68px;
      }
      .pvp-slot-box {
        border: 1.5px dashed #8b7b38;
        border-radius: 10px;
        background: rgba(25,28,46,0.72);
        min-height: 68px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 4px 3px;
        text-align: center;
        cursor: pointer;
        transition: transform 0.12s ease, border-color 0.15s ease;
      }
      .pvp-slot-box.filled {
        border-style: solid;
        border-color: #facc15;
        background: linear-gradient(155deg, #272244, #171a2d);
        box-shadow: 0 0 10px rgba(250,204,21,0.28);
      }
      .pvp-guide-strip {
        border: 1.5px solid #facc15;
        border-radius: 999px;
        background: #171824;
        color: #fde047;
        font-size: 10.5px;
        font-weight: 900;
        text-align: center;
        padding: 4px 8px;
        margin-bottom: 7px;
      }
      .pvp-log-box {
        background: #131626;
        border: 1px solid #2b3152;
        border-radius: 9px;
        padding: 6px 9px;
        font-size: 10.5px;
        line-height: 1.48;
        color: #e2e8f0;
        max-height: 82px;
        overflow-y: auto;
        margin-bottom: 8px;
      }
      .pvp-action-row {
        display: grid;
        grid-template-columns: 1.75fr 1fr;
        gap: 7px;
        margin-bottom: 8px;
      }
      .pvp-commit-btn {
        background: linear-gradient(90deg, #7c3aed, #a855f7, #ec4899);
        color: #ffffff;
        border: 2px solid #facc15;
        border-radius: 999px;
        padding: 9px 10px;
        font-size: 12.5px;
        font-weight: 900;
        cursor: pointer;
        box-shadow: 0 0 14px rgba(168,85,247,0.45);
      }
      .pvp-commit-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .pvp-reset-btn {
        background: #141728;
        color: #f8fafc;
        border: 2px solid #facc15;
        border-radius: 999px;
        padding: 9px 8px;
        font-size: 11.5px;
        font-weight: 900;
        cursor: pointer;
      }
      .pvp-ap-dot {
        display: inline-block;
        width: 11px;
        height: 11px;
        border-radius: 50%;
        border: 1.5px solid #38bdf8;
        background: radial-gradient(circle at 35% 35%, #e0f2fe, #06b6d4 60%, #0369a1);
        box-shadow: 0 0 6px rgba(56,189,248,0.85);
        margin-right: 3px;
      }
      .pvp-ap-dot.spent {
        background: #1e293b;
        border-color: #475569;
        box-shadow: none;
        opacity: 0.45;
      }
      .pvp-hand-tray {
        display: flex;
        gap: 7px;
        overflow-x: auto;
        padding: 6px 2px 4px;
        scroll-snap-type: x proximity;
      }
      .pvp-tcg-card {
        position: relative;
        flex: 0 0 112px;
        width: 112px;
        border-radius: 11px;
        border: 2px solid #ec4899;
        background: linear-gradient(180deg, #1b1730 0%, #111322 100%);
        padding: 6px 6px 5px;
        color: #fff;
        text-align: left;
        cursor: pointer;
        scroll-snap-align: start;
        transition: transform 0.14s ease, opacity 0.14s ease, box-shadow 0.14s ease;
        user-select: none;
      }
      .pvp-tcg-card.type-attack  { border-color: #ec4899; }
      .pvp-tcg-card.type-break   { border-color: #f59e0b; }
      .pvp-tcg-card.type-defense { border-color: #38bdf8; }
      .pvp-tcg-card.type-support { border-color: #10b981; }
      .pvp-tcg-card.is-ur {
        border-color: #e879f9;
        box-shadow: 0 0 12px rgba(232,121,249,0.55), inset 0 0 12px rgba(56,189,248,0.22);
      }
      .pvp-tcg-card.is-selected {
        transform: translateY(-4px);
        border-color: #fde047 !important;
        box-shadow: 0 0 14px rgba(250,204,21,0.75);
      }
      .pvp-tcg-card.is-dim {
        opacity: 0.45;
      }
      .pvp-tcg-art {
        position: relative;
        height: 68px;
        border-radius: 7px;
        overflow: hidden;
        background: linear-gradient(155deg, #222645, #14182b);
        border: 1px solid rgba(255,255,255,0.14);
        margin: 4px 0;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .pvp-tcg-art img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: top center;
        display: block;
      }
      .pvp-tcg-cost {
        width: 19px;
        height: 19px;
        border-radius: 50%;
        background: #facc15;
        color: #111827;
        font-size: 11px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .pvp-tcg-help {
        width: 19px;
        height: 19px;
        border-radius: 5px;
        border: 1px solid #facc15;
        background: #141728;
        color: #fde047;
        font-size: 10px;
        font-weight: 900;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        padding: 0;
      }
      .pvp-tcg-rar {
        position: absolute;
        top: 3px;
        left: 3px;
        font-size: 8.5px;
        font-weight: 900;
        padding: 1px 5px;
        border-radius: 999px;
        color: #fff;
      }
      .pvp-tcg-rar.ur  { background: linear-gradient(135deg,#9333ea,#ec4899,#38bdf8); border: 1px solid #fde047; }
      .pvp-tcg-rar.ssr { background: linear-gradient(135deg,#f59e0b,#ef4444); }
      .pvp-tcg-rar.sr  { background: #3b82f6; }
      .pvp-tcg-rar.r   { background: #10b981; }
    `;
    document.head.appendChild(st);
  }

  // =========================================================
  // 基本ユーティリティ ＆ 元素共鳴判定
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

  function makeOperatorCode(uid) {
    if (typeof state !== "undefined" && state && String(uid) === String(state.onlineRankingUid)) {
      const existing = state.operatorCode || state.commanderCode || state.idCardCode || state.operatorId;
      if (existing && String(existing).trim()) return String(existing).trim().toUpperCase();
    }
    const chars = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let h1 = hashSeed(String(uid || "mf") + "_A");
    let h2 = hashSeed(String(uid || "mf") + "_B");
    let p1 = "", p2 = "";
    for (let i = 0; i < 4; i++) {
      p1 += chars[h1 % chars.length]; h1 = Math.floor(h1 / chars.length) + 7;
      p2 += chars[h2 % chars.length]; h2 = Math.floor(h2 / chars.length) + 13;
    }
    return `MF-${p1}-${p2}`;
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
      return Math.max(1, Number(state.playerRank || state.pioneerLevel || state.level || state.rank || 1));
    }
    return 1;
  }


  function calcPowerForParty(partyIds) {
    const list = Array.isArray(partyIds) ? partyIds.filter(Boolean) : [];
    if (typeof window.calcCharPower === "function") {
      return Math.round(list.reduce((sum, id) => sum + Number(window.calcCharPower(id) || 0), 0));
    }
    return list.length * 1000;
  }

  function calcPartyPowerSafe() {
    if (typeof state === "undefined" || !state) return 0;
    const party = Array.isArray(state.party) ? state.party.filter(Boolean) : [];
    return calcPowerForParty(party);
  }

  function getPvpRankTier(rp) {
    const val = Number(rp ?? 1000);
    return RANK_TIERS.find(t => val >= t.min) || RANK_TIERS[RANK_TIERS.length - 1];
  }

  function ensurePvpSave() {
    if (typeof state === "undefined" || !state) return null;
    const sid = getCurrentSeasonId();
    state.onlinePvp = state.onlinePvp || {};
    if (!state.onlinePvp.comment) {
      state.onlinePvp.comment = state.idCardComment || state.bio || state.profileComment || "第7クリアラー小隊、前線開拓中！";
    }
    state.onlinePvp.seasons = state.onlinePvp.seasons || {};
    if (!state.onlinePvp.seasons[sid]) {
      state.onlinePvp.seasons[sid] = { rp: 1000, wins: 0, losses: 0, streak: 0, maxRp: 1000 };
    }
    return state.onlinePvp.seasons[sid];
  }

  function normalizeCardElement(c, fallbackElem) {
    const raw = String(c?.element || c?.elem || c?.attr || fallbackElem || "fire").toLowerCase();
    if (raw.includes("ice") || raw.includes("氷")) return "ice";
    if (raw.includes("water") || raw.includes("水")) return "water";
    if (raw.includes("bolt") || raw.includes("thunder") || raw.includes("elec") || raw.includes("雷")) return "bolt";
    if (raw.includes("wind") || raw.includes("風")) return "wind";
    if (raw.includes("earth") || raw.includes("rock") || raw.includes("岩")) return "earth";
    if (raw.includes("fire") || raw.includes("flame") || raw.includes("炎")) return "fire";
    return "fire";
  }

  function detectResonanceKeyForParty(partyIdsOrObjs) {
    const charDb = window.MF_DATA?.CHARACTERS || {};
    const counts = {};
    (partyIdsOrObjs || []).forEach(item => {
      const obj = typeof item === "string" ? (charDb[item] || {}) : (item || {});
      const el = normalizeCardElement(obj, "fire");
      counts[el] = (counts[el] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    if (sorted[0] && sorted[0][1] >= 2 && RESONANCE_DEFS[sorted[0][0]]) return sorted[0][0];
    if (Object.keys(counts).length >= 4) return "rainbow";
    return "neutral";
  }

  function getResonanceDef(resKey) {
    return RESONANCE_DEFS[resKey] || RESONANCE_DEFS.neutral;
  }

  function getResonanceMatchup(myResKey, oppResKey) {
    const mine = getResonanceDef(myResKey);
    const foe = getResonanceDef(oppResKey);
    if (mine.beats && mine.beats === foe.key) return "adv";
    if (foe.beats && foe.beats === mine.key) return "dis";
    return "even";
  }

  function getMyPvpRecord() {
    const sc = ensurePvpSave() || { rp: 1000, wins: 0, losses: 0, streak: 0, maxRp: 1000 };
    const pvpParty = getPvpPartyIds();
    return {
      uid: getOrCreateUid(),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      rp: Math.max(0, Math.floor(Number(sc.rp ?? 1000))),
      wins: Math.max(0, Math.floor(Number(sc.wins || 0))),
      losses: Math.max(0, Math.floor(Number(sc.losses || 0))),
      maxRp: Math.max(1000, Math.floor(Number(sc.maxRp || sc.rp || 1000))),
      partyPower: calcPowerForParty(pvpParty),
      resKey: detectResonanceKeyForParty(pvpParty),
      leadCharId: pvpParty[0] || state?.homeCharId || "lunaria",
      partyIds: [...pvpParty],
      updatedAt: Date.now()
    };
  }

  function getCharBondLvSafe(charId) {
    if (!charId || typeof state === "undefined" || !state) return 1;
    if (typeof window.boGetLevel === "function") try { return Number(window.boGetLevel(charId) || 1); } catch (_) {}
    if (typeof window.getBondLevel === "function") try { return Number(window.getBondLevel(charId) || 1); } catch (_) {}
    const pts = Number(state.bonds?.[charId] || state.bondPoints?.[charId] || 0);
    if (pts >= 100) return 5 + Math.floor((pts - 100) / 40);
    if (pts >= 65) return 4;
    if (pts >= 35) return 3;
    if (pts >= 15) return 2;
    return 1;
  }

    function resolveCharImgUrl(charId) {
    if (!charId) return "";
    if (window.MF_SYNC_CHAR_IMG?.resolve) {
      const synced = window.MF_SYNC_CHAR_IMG.resolve(charId);
      if (synced) return synced;
    }
    const ch = window.MF_DATA?.CHARACTERS?.[charId];
    if (ch?.image) return ch.image;
    const base = charId === "protagonist" ? "assets/protagonist_m_cool" : `assets/${charId}`;
    if (window.MF_RESOLVED_IMG_SRC?.[base]) return window.MF_RESOLVED_IMG_SRC[base];
    const v = window.MF_IMG_VER || "536";
    return `${base}.jpg?v=${v}`;
  }


  // =========================================================
  // PART 1: 🎬 ランク連動VS開幕演出オーバーレイ
  // =========================================================
  function ensureVsIntroStyle() {
    if (document.getElementById("pvp-vs-intro-style")) return;
    const st = document.createElement("style");
    st.id = "pvp-vs-intro-style";
    st.textContent = `
      @keyframes pvpSlideFromLeft {
        0% { transform: translateX(-110%) skewX(-6deg); opacity: 0; }
        65% { transform: translateX(4%) skewX(-2deg); opacity: 1; }
        100% { transform: translateX(0) skewX(0); opacity: 1; }
      }
      @keyframes pvpSlideFromRight {
        0% { transform: translateX(110%) skewX(6deg); opacity: 0; }
        65% { transform: translateX(-4%) skewX(2deg); opacity: 1; }
        100% { transform: translateX(0) skewX(0); opacity: 1; }
      }
      @keyframes pvpVsSlam {
        0% { transform: scale(3.2) rotate(-14deg); opacity: 0; }
        55% { transform: scale(0.92) rotate(3deg); opacity: 1; }
        75% { transform: scale(1.08) rotate(-1deg); opacity: 1; }
        100% { transform: scale(1) rotate(0); opacity: 1; }
      }
      @keyframes pvpIntroShake {
        0%, 100% { transform: translate(0, 0); }
        20% { transform: translate(-6px, 4px); }
        40% { transform: translate(6px, -4px); }
        60% { transform: translate(-4px, -3px); }
        80% { transform: translate(4px, 3px); }
      }
      @keyframes pvpRingPulse {
        0% { transform: translate(-50%,-50%) scale(0.4); opacity: 0.9; }
        100% { transform: translate(-50%,-50%) scale(2.4); opacity: 0; }
      }
      @keyframes pvpSpinSlow {
        from { transform: translate(-50%,-50%) rotate(0deg); }
        to { transform: translate(-50%,-50%) rotate(360deg); }
      }
      @keyframes pvpSparkFloat {
        0% { transform: translateY(30px) scale(0.4); opacity: 0; }
        25% { opacity: 1; }
        100% { transform: translateY(-140px) scale(1.2); opacity: 0; }
      }
      @keyframes pvpRainbowShift {
        0% { filter: hue-rotate(0deg); }
        100% { filter: hue-rotate(360deg); }
      }
      #pvp-vs-intro-overlay {
        position: fixed;
        inset: 0;
        z-index: 2400;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        color: #fff;
        padding: 16px;
        user-select: none;
      }
      .pvp-vs-shake { animation: pvpIntroShake 0.36s ease-out 0.25s; }
    `;
    document.head.appendChild(st);
  }

    function closePvpVsIntro() {
    if (vsIntroTimer) { clearTimeout(vsIntroTimer); vsIntroTimer = null; }
    document.getElementById("pvp-vs-intro-overlay")?.remove();
    PvpBgmEngine.startNowIfPending();
  }


  function triggerPvpVsIntro(room) {
    if (!room || !room.hostState || !room.guestState) return;
    if (shownIntroRoomId === room.roomId) return;
    shownIntroRoomId = room.roomId;

    ensureVsIntroStyle();
    closePvpVsIntro();

    const isHost = activeRole === "host" || activeRole === "ai_local";
    const me = isHost ? room.hostState : room.guestState;
    const foe = isHost ? room.guestState : room.hostState;

    const myRp = Number(me.rp ?? (isHost ? room.hostRp : room.guestRp) ?? 1000);
    const foeRp = Number(foe.rp ?? (isHost ? room.guestRp : room.hostRp) ?? 1000);
    const myTier = getPvpRankTier(myRp);
    const foeTier = getPvpRankTier(foeRp);
    const peakTier = myTier.level >= foeTier.level ? myTier : foeTier;
    const lv = peakTier.level;

    const myRes = getResonanceDef(me.resKey);
    const foeRes = getResonanceDef(foe.resKey);
    const matchup = getResonanceMatchup(me.resKey, foe.resKey);

    const matchupBanner = matchup === "adv"
      ? `<span style="background:#10b981; color:#fff; padding:2px 9px; border-radius:999px; font-weight:900;">⚡ 共鳴相性 有利！（与ダメ+12% / 被ダメ-8%）</span>`
      : (matchup === "dis"
          ? `<span style="background:#f43f5e; color:#fff; padding:2px 9px; border-radius:999px; font-weight:900;">⚠️ 共鳴相性 不利（PSで覆せ！）</span>`
          : `<span style="background:rgba(255,255,255,0.18); color:#fff; padding:2px 9px; border-radius:999px; font-weight:900;">⚖️ 共鳴相性 互角</span>`);

    const sparkCount = [4, 8, 14, 20, 26, 34, 46][lv] || 10;
    const sparkColors = lv >= 6
      ? ["#facc15", "#f472b6", "#38bdf8", "#a855f7", "#34d399"]
      : (lv >= 5 ? ["#c084fc", "#f472b6", "#facc15"] : [peakTier.color, "#ffffff"]);

    let sparksHtml = "";
    for (let i = 0; i < sparkCount; i++) {
      const left = Math.round((i * 37 + 13) % 100);
      const top = Math.round((i * 53 + 20) % 90);
      const size = lv >= 5 ? (5 + (i % 6)) : (3 + (i % 4));
      const delay = ((i % 10) * 0.14).toFixed(2);
      const col = sparkColors[i % sparkColors.length];
      sparksHtml += `<span style="position:absolute; left:${left}%; top:${top}%; width:${size}px; height:${size}px; border-radius:50%; background:${col}; box-shadow:0 0 ${size * 2}px ${col}; animation:pvpSparkFloat 1.9s ease-out ${delay}s infinite; pointer-events:none;"></span>`;
    }

    const bgGrad = lv >= 6
      ? "radial-gradient(circle at center, rgba(147,51,234,0.88), rgba(15,23,42,0.97) 75%)"
      : (lv >= 4
          ? `radial-gradient(circle at center, ${peakTier.color}55, #090d1a 78%)`
          : `radial-gradient(circle at center, ${peakTier.color}38, #0f172a 80%)`);

    const ringHtml = lv >= 2
      ? `<div style="position:absolute; left:50%; top:50%; width:220px; height:220px; border-radius:50%; border:3px solid ${peakTier.color}; animation:pvpRingPulse 1.3s ease-out infinite; pointer-events:none;"></div>`
      : "";
    const magicCircleHtml = lv >= 5
      ? `<div style="position:absolute; left:50%; top:50%; width:330px; height:330px; border-radius:50%; border:2px dashed ${lv >= 6 ? "#facc15" : "#c084fc"}; box-shadow:0 0 36px ${peakTier.color}; animation:pvpSpinSlow 7s linear infinite${lv >= 6 ? ", pvpRainbowShift 4s linear infinite" : ""}; pointer-events:none; opacity:0.65;"></div>`
      : "";

    const renderFighterBanner = (fighter, tier, res, isLeft) => {
      const imgUrl = resolveCharImgUrl(fighter.leadCharId || "lunaria");
      const anim = isLeft ? "pvpSlideFromLeft" : "pvpSlideFromRight";
      const borderCol = lv >= 6 ? "#facc15" : tier.color;
      return `
        <div style="width:100%; max-width:350px; display:flex; align-items:center; gap:10px; flex-direction:${isLeft ? "row" : "row-reverse"}; padding:10px 12px; border-radius:12px; border:2px solid ${borderCol}; background:rgba(15,23,42,0.88); box-shadow:0 0 ${lv >= 4 ? "24px" : "12px"} ${tier.color}77; animation:${anim} 0.55s cubic-bezier(0.22,1,0.36,1) both; text-align:${isLeft ? "left" : "right"};">
          <div style="width:66px; height:66px; border-radius:10px; overflow:hidden; border:2px solid ${tier.color}; background:#1e293b; flex-shrink:0; display:flex; align-items:center; justify-content:center;">
            <img src="${escAttr(imgUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; object-position:top center;" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';" />
            <span style="display:none; font-size:28px;">⚔️</span>
          </div>
          <div style="flex:1; min-width:0;">
            <div style="display:inline-flex; align-items:center; gap:4px; padding:1px 8px; border-radius:999px; background:${tier.bg}; color:#fff; font-size:9.5px; font-weight:900; margin-bottom:3px;">
              ${tier.icon} ${tier.name} (RP ${Number(fighter.rp || 1000)})
            </div>
            <div style="font-size:16px; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(fighter.name)}</div>
            <div style="font-size:10.5px; color:#cbd5e1; margin-top:2px;">
              <span style="color:${res.color}; font-weight:900;">${res.icon} ${res.name}</span>
              <span style="margin-left:5px;">補正 ${Number(fighter.scalePct || 100)}%</span>
            </div>
          </div>
        </div>
      `;
    };

    const ov = document.createElement("div");
    ov.id = "pvp-vs-intro-overlay";
    ov.style.background = bgGrad;
    if (lv >= 4) ov.classList.add("pvp-vs-shake");

    const modeBadge = room.mode === "rank"
      ? `${peakTier.icon} ${peakTier.name}帯 ランクマッチ`
      : (room.mode === "practice" ? "🤖 戦術シミュレーター模擬戦" : "🏠 カスタムルームマッチ");

    ov.innerHTML = `
      ${magicCircleHtml}
      ${ringHtml}
      ${sparksHtml}
      <div style="position:relative; z-index:5; width:100%; max-width:360px; display:flex; flex-direction:column; align-items:center; gap:10px;">
        <div style="padding:4px 14px; border-radius:999px; background:${peakTier.bg}; font-size:11px; font-weight:900; letter-spacing:1px; box-shadow:0 0 18px ${peakTier.color}; ${lv >= 6 ? "animation:pvpRainbowShift 3s linear infinite;" : ""}">
          ${lv >= 6 ? "✨ SUPREME CLASH ✨ " : ""}${modeBadge}
        </div>
        ${renderFighterBanner(foe, foeTier, foeRes, false)}
        <div style="position:relative; padding:2px 0; text-align:center; animation:pvpVsSlam 0.55s cubic-bezier(0.16,1,0.3,1) 0.16s both;">
          <div style="font-size:${lv >= 5 ? "54px" : "44px"}; font-weight:900; font-style:italic; letter-spacing:3px; line-height:1; background:${lv >= 6 ? "linear-gradient(90deg,#fde047,#f472b6,#38bdf8,#fde047)" : `linear-gradient(180deg,#ffffff,${peakTier.color})`}; -webkit-background-clip:text; color:transparent; filter:drop-shadow(0 0 16px ${peakTier.color});">
            VS
          </div>
          <div style="margin-top:6px; font-size:10.5px;">${matchupBanner}</div>
        </div>
        ${renderFighterBanner(me, myTier, myRes, true)}
        <div style="font-size:10px; color:rgba(255,255,255,0.65); margin-top:4px;">タップでスキップ</div>
      </div>
    `;

    const openedAt = Date.now();
    ov.onclick = () => { if (Date.now() - openedAt >= 550) closePvpVsIntro(); };
    document.body.appendChild(ov);

    PvpBgmEngine.playVsFanfare(lv);
    vsIntroTimer = setTimeout(closePvpVsIntro, lv >= 5 ? 2900 : 2400);
  }

  // =========================================================
  // PART 2: 🪪 指揮官IDカード（OPERATOR PASS形式・自動更新）＆ フレンド
  // =========================================================
  function buildMyProfilePayload() {
    const partyIds = Array.isArray(state?.party) ? state.party.filter(Boolean).slice(0, 4) : [];
    const chars = window.MF_DATA?.CHARACTERS || {};

    const partySummary = partyIds.map(id => {
      const ch = chars[id] || {};
      const lv = Math.max(1, Number(state?.charLevels?.[id] || 1), Number(state?.uncapped?.charLevels?.[id] || 1));
      const dupe = Math.max(0, Number(state?.charDupes?.[id] || 0), Number(state?.uncapped?.charDupes?.[id] || 0));
      const elem = normalizeCardElement(ch, "fire");
      return { id, name: ch.name || id, emoji: ch.emoji || "⭐", element: elem, lv, dupe, bondLv: getCharBondLvSafe(id) };
    });

    const leadCharId = state?.homeCharId || state?.favoriteCharId || partyIds[0] || "lunaria";
    const leadCh = chars[leadCharId] || {};
    const leadInfo = {
      id: leadCharId,
      name: leadCh.name || leadCharId,
      emoji: leadCh.emoji || "⭐",
      element: normalizeCardElement(leadCh, "ice"),
      lv: Math.max(1, Number(state?.charLevels?.[leadCharId] || 1), Number(state?.uncapped?.charLevels?.[leadCharId] || 1)),
      dupe: Math.min(5, Math.max(0, Number(state?.charDupes?.[leadCharId] || 0), Number(state?.uncapped?.charDupes?.[leadCharId] || 0))),
      bondLv: getCharBondLvSafe(leadCharId)
    };

    const allLvVals = [
      ...Object.values(state?.charLevels || {}),
      ...Object.values(state?.uncapped?.charLevels || {})
    ].map(v => Number(v || 1));
    const maxCharLv = Math.max(1, ...allLvVals);

    const ownedCardCount = Object.values(state?.ownedCards || {}).filter(v => Number(v || 0) > 0).length ||
      Object.values(state?.cardLevels || {}).filter(v => Number(v || 0) > 0).length;

    let bondMaxCount = 0;
    (state?.ownedChars || []).forEach(id => { if (getCharBondLvSafe(id) >= 5) bondMaxCount += 1; });

    const achStats = state?.achStats || state?.stats || {};
    const endClears = Number(achStats.endClears || achStats.tier4Clears || achStats.shuenClears || 0);
    const calamityClears = Number(achStats.calamityClears || achStats.tier3Clears || achStats.saiyakuClears || 0);

    const pvpRec = getMyPvpRecord();
    const totalPvpWins = Number(pvpRec.wins || 0) + Number(achStats.arenaWins || state?.arenaWins || 0);
    const resObj = getResonanceDef(detectResonanceKeyForParty(partySummary));

    return {
      uid: getOrCreateUid(),
      operatorCode: makeOperatorCode(getOrCreateUid()),
      name: getPlayerName(),
      title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(),
      comment: String(state?.onlinePvp?.comment || state?.idCardComment || "第7クリアラー小隊、前線開拓中！").slice(0, 60),
      leadCharId,
      leadChar: leadInfo,
      party: partySummary,
      resonance: `${resObj.icon} ${resObj.name}`,
      partyPower: calcPartyPowerSafe(),
      maxCharLv,
      endClears,
      calamityClears,
      bondMaxCount,
      ownedCardCount,
      pvpRp: pvpRec.rp,
      pvpWins: totalPvpWins,
      pvpLosses: pvpRec.losses,
      updatedAt: Date.now()
    };
  }

  async function publishMyProfile(force = false) {
    const baseUrl = getFirebaseBaseUrl();
    const uid = getOrCreateUid();
    if (!baseUrl || !uid) return;

    const payload = buildMyProfilePayload();
    const sigObj = { ...payload };
    delete sigObj.updatedAt;
    const sig = JSON.stringify(sigObj);

    const now = Date.now();
    if (!force) {
      if (sig === lastProfileSig && (now - lastProfilePublishAt) < 10 * 60 * 1000) return;
      if ((now - lastProfilePublishAt) < AUTO_SYNC_COOLDOWN_MS) return;
    }

    lastProfilePublishAt = now;
    lastProfileSig = sig;
    profileCache[uid] = payload;

    try {
      await fetch(`${baseUrl}/profiles/${encodeURIComponent(uid)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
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

      let nextFriends = friendsMap;
      let nextReqs = incomingReqs;
      let nextInvites = incomingInvites;

      if (frRes && frRes.ok) { const d = await frRes.json(); nextFriends = (d && typeof d === "object") ? d : {}; }
      if (reqRes && reqRes.ok) { const d = await reqRes.json(); nextReqs = (d && typeof d === "object") ? d : {}; }
      if (invRes && invRes.ok) {
        const d = await invRes.json();
        const now = Date.now();
        const fresh = {};
        if (d && typeof d === "object") {
          Object.entries(d).forEach(([k, v]) => {
            if (v && v.roomId && (now - Number(v.createdAt || 0)) < 10 * 60 * 1000) fresh[k] = { ...v, inviteId: k };
          });
        }
        nextInvites = fresh;
      }

      const nextSig = JSON.stringify({ f: nextFriends, r: nextReqs, i: nextInvites });
      const changed = nextSig !== _lastSocialSig;
      friendsMap = nextFriends;
      incomingReqs = nextReqs;
      incomingInvites = nextInvites;
      _lastSocialSig = nextSig;

      refreshSocialDots();
      if (changed && !activeRoomData) {
        const focused = document.activeElement?.id === "pvp-join-code-input";
        if (!focused) renderPvpPageIfVisible();
      }
    } catch (_) {}
  }

  async function sendFriendRequest(targetUid, targetName) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid || !targetUid || targetUid === myUid) return;
    if (friendsMap[targetUid]) { showToast?.("すでにフレンドです"); return; }

    const reqPayload = {
      fromUid: myUid, fromName: getPlayerName(), title: getPlayerTitle(),
      pioneerLv: getPlayerLevel(), partyPower: calcPartyPowerSafe(), createdAt: Date.now()
    };
    try {
      const res = await fetch(`${baseUrl}/friendRequests/${encodeURIComponent(targetUid)}/${encodeURIComponent(myUid)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(reqPayload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      outgoingReqUids.add(targetUid);
      publishMyProfile(true);
      playSfx?.("gift");
      showToast?.(`🤝 ${targetName || "隊長"} へフレンド申請を送りました！`);
      renderIdCardModal(targetUid, profileCache[targetUid]);
    } catch (_) {
      showToast?.("⚠️ フレンド申請に失敗しました");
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
        fetch(`${baseUrl}/friends/${encodeURIComponent(myUid)}/${encodeURIComponent(fromUid)}.json`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(peerInfo) }),
        fetch(`${baseUrl}/friends/${encodeURIComponent(fromUid)}/${encodeURIComponent(myUid)}.json`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(myInfo) }),
        fetch(`${baseUrl}/friendRequests/${encodeURIComponent(myUid)}/${encodeURIComponent(fromUid)}.json`, { method: "DELETE" })
      ]);
      friendsMap[fromUid] = peerInfo;
      delete incomingReqs[fromUid];
      playSfx?.("win");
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

  function ensureIdCardModal() {
    let modal = document.getElementById("modal-player-idcard");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-player-idcard";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1350";
      modal.onclick = () => modal.classList.remove("active");
      modal.innerHTML = `<div id="modal-player-idcard-box" class="modal-box" onclick="event.stopPropagation()" style="max-height:88dvh; overflow-y:auto; padding:12px;"></div>`;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function renderOperatorCardPortrait(leadInfo) {
    const cid = leadInfo?.id || "lunaria";
    const ch = window.MF_DATA?.CHARACTERS?.[cid];
    const imgUrl = resolveCharImgUrl(cid);
    const elem = ELEM_META[normalizeCardElement(leadInfo || ch, "ice")] || ELEM_META.ice;
    const lv = Number(leadInfo?.lv || 1);
    const dupe = Math.min(5, Math.max(0, Number(leadInfo?.dupe || 0)));
    const bondLv = Number(leadInfo?.bondLv || 1);
    const stars = "★".repeat(dupe) + "☆".repeat(Math.max(0, 5 - dupe));

    return `
      <div style="position:relative; width:114px; min-height:152px; border-radius:9px; overflow:hidden; border:2px solid #f59e0b; background:#f8fafc; flex-shrink:0; display:flex; align-items:center; justify-content:center;">
        <img src="${escAttr(imgUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; object-position:top center; display:block;" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        <div style="display:none; width:100%; height:152px; align-items:center; justify-content:center; font-size:40px; background:#1e293b; color:#fff;">${esc(leadInfo?.emoji || ch?.emoji || "⭐")}</div>
        <div style="position:absolute; left:0; right:0; bottom:0; padding:16px 6px 5px; background:linear-gradient(to top, rgba(15,23,42,0.95) 55%, rgba(15,23,42,0)); text-align:left;">
          <div style="font-size:10.5px; font-weight:900; color:#ffffff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${elem.icon} ${esc(leadInfo?.name || ch?.name || cid)}
          </div>
          <div style="font-size:9px; font-weight:900; color:#facc15; white-space:nowrap; margin-top:1px;">
            Lv.${lv} <span style="letter-spacing:-1px;">${stars}</span> <span style="color:#f472b6;">💕${bondLv}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderPartyCircleHtml(m) {
    const cid = m?.id || "protagonist";
    const ch = window.MF_DATA?.CHARACTERS?.[cid];
    const imgUrl = resolveCharImgUrl(cid);
    return `
      <div style="width:36px; height:36px; border-radius:50%; overflow:hidden; border:2px solid #e2e8f0; background:#f1f5f9; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
        <img src="${escAttr(imgUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; object-position:top center;" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';" />
        <span style="display:none; font-size:16px;">${esc(m?.emoji || ch?.emoji || "⭐")}</span>
      </div>
    `;
  }

  function renderIdCardModal(uid, data) {
    const box = document.getElementById("modal-player-idcard-box");
    if (!box) return;

    const myUid = getOrCreateUid();
    const isMe = String(uid) === String(myUid);
    const prof = isMe ? buildMyProfilePayload() : (data || { uid, name: "隊長" });

    const opCode = prof.operatorCode || makeOperatorCode(uid);
    const leadInfo = prof.leadChar || {
      id: prof.leadCharId || prof.party?.[0]?.id || "lunaria",
      name: prof.party?.[0]?.name || "第7小隊",
      lv: prof.maxCharLv || 1,
      dupe: prof.party?.[0]?.dupe || 0,
      bondLv: 1
    };
    const partyList = Array.isArray(prof.party) && prof.party.length > 0 ? prof.party.slice(0, 4) : [leadInfo];
    const resObj = getResonanceDef(detectResonanceKeyForParty(partyList));
    const resonance = prof.resonance || `${resObj.icon} ${resObj.name}`;
    const maxLv = Number(prof.maxCharLv || leadInfo.lv || 1);
    const endClr = Number(prof.endClears || 0);
    const calClr = Number(prof.calamityClears || 0);
    const pvpWins = Number(prof.pvpWins ?? prof.wins ?? 0);
    const bondMax = Number(prof.bondMaxCount || 0);
    const cardCnt = Number(prof.ownedCardCount || 0);

    const isFriend = !!friendsMap[uid];
    const hasIncoming = !!incomingReqs[uid];
    const hasOutgoing = outgoingReqUids.has(uid);

    let actionsHtml = "";
    if (isMe) {
      actionsHtml = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-top:10px;">
          <button class="btn-xs btn-accent2" style="padding:10px 6px; font-size:12px;" onclick="pvpEditMyComment()">✏️ ひとこと編集</button>
          <button class="btn-xs btn-primary" style="padding:10px 6px; font-size:12px;" onclick="pvpSyncMyIdCardNow()">🔄 今すぐ同期</button>
        </div>
      `;
    } else if (isFriend) {
      actionsHtml = `
        <div style="display:grid; grid-template-columns:1.4fr 1fr; gap:7px; margin-top:10px;">
          <button class="btn-xs btn-accent2" style="padding:10px 6px; font-size:12px;" onclick="pvpInviteFriendDirect('${escAttr(uid)}', '${escAttr(prof.name)}')">⚔️ 対戦に招待する</button>
          <button class="btn-xs" style="padding:10px 6px; font-size:11.5px;" onclick="pvpRemoveFriend('${escAttr(uid)}')">フレンド解除</button>
        </div>
      `;
    } else if (hasIncoming) {
      actionsHtml = `
        <div style="display:grid; grid-template-columns:1.3fr 1fr; gap:7px; margin-top:10px;">
          <button class="btn-xs btn-accent2" style="padding:10px 6px; font-size:12px;" onclick="pvpAcceptFriend('${escAttr(uid)}')">✅ フレンド申請を承認</button>
          <button class="btn-xs" style="padding:10px 6px; font-size:11.5px;" onclick="pvpDeclineFriend('${escAttr(uid)}')">辞退する</button>
        </div>
      `;
    } else if (hasOutgoing) {
      actionsHtml = `<button class="btn-xs" style="width:100%; margin-top:10px; padding:10px; font-size:12px;" disabled>⏳ フレンド申請を送信済み</button>`;
    } else {
      actionsHtml = `<button class="btn-xs btn-accent2" style="width:100%; margin-top:10px; padding:11px; font-size:12.5px; font-weight:900;" onclick="pvpSendFriendReq('${escAttr(uid)}', '${escAttr(prof.name)}')">🤝 フレンド申請を送る</button>`;
    }

    box.innerHTML = `
      <div class="top-row" style="margin-bottom:9px;">
        <strong style="font-size:15px;">🪪 指揮官IDカード</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-player-idcard').classList.remove('active')">閉じる ✕</button>
      </div>

      <div style="border-radius:10px; overflow:hidden; border:2.5px solid #f59e0b; background:#0f172a; color:#f8fafc; box-shadow:0 6px 18px rgba(0,0,0,0.4); text-align:left;">
        <div style="height:8px; background:repeating-linear-gradient(-45deg, #f59e0b 0 11px, #111827 11px 22px);"></div>
        <div style="padding:10px 11px 10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-family:monospace; font-size:10px; font-weight:900; letter-spacing:0.6px; margin-bottom:9px;">
            <span style="color:#e2e8f0;">MIASMA FRONTIER // OPERATOR PASS</span>
            <span style="color:#2dd4bf;">${esc(opCode)}</span>
          </div>

          <div style="display:flex; gap:10px; align-items:stretch; margin-bottom:10px;">
            ${renderOperatorCardPortrait(leadInfo)}
            <div style="flex:1; min-width:0; display:flex; flex-direction:column; justify-content:space-between;">
              <div>
                <div style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:999px; border:1px solid #f59e0b; background:rgba(245,158,11,0.16); color:#fde68a; font-size:9.5px; font-weight:900; margin-bottom:4px; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                  🏅 ${esc(prof.title || "第7小隊・新任隊長")}
                </div>
               <div style="font-size:10.5px; color:#cbd5e1; font-weight:800; margin-bottom:7px;">
                  開拓 <span style="color:#38bdf8; font-weight:900;">Lv.${Math.max(1, Number(prof.playerRank || prof.pioneerLv || prof.lv || 1))}</span>
                </div>
                <div style="font-size:10.5px; color:#cbd5e1; font-weight:800; margin-bottom:7px;">
                  開拓 <span style="color:#38bdf8; font-weight:900;">Lv.${Number(prof.pioneerLv || 1)}</span>
                  <span style="margin-left:6px;">小隊戦力 <span style="color:#38bdf8; font-weight:900;">${Number(prof.partyPower || 0).toLocaleString()}</span></span>
                </div>
              </div>

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:7px;">
                <div style="background:rgba(30,41,59,0.9); border:1px solid rgba(148,163,184,0.3); border-radius:7px; padding:4px 7px;">
                  <div style="font-size:8.5px; color:#94a3b8;">最高Lv</div>
                  <div style="font-size:12px; font-weight:900; color:#ffffff;">Lv.${maxLv}</div>
                </div>
                <div style="background:rgba(30,41,59,0.9); border:1px solid rgba(148,163,184,0.3); border-radius:7px; padding:4px 7px;">
                  <div style="font-size:8.5px; color:#94a3b8;">終焉/災厄</div>
                  <div style="font-size:12px; font-weight:900; color:#ffffff;">${endClr} / ${calClr}</div>
                </div>
                <div style="background:rgba(30,41,59,0.9); border:1px solid rgba(148,163,184,0.3); border-radius:7px; padding:4px 7px;">
                  <div style="font-size:8.5px; color:#94a3b8;">対人勝利</div>
                  <div style="font-size:12px; font-weight:900; color:#ffffff;">${pvpWins}勝</div>
                </div>
                <div style="background:rgba(30,41,59,0.9); border:1px solid rgba(148,163,184,0.3); border-radius:7px; padding:4px 7px;">
                  <div style="font-size:8.5px; color:#94a3b8;">絆MAX/札</div>
                  <div style="font-size:12px; font-weight:900; color:#ffffff;">${bondMax}名 / ${cardCnt}</div>
                </div>
              </div>

              <div style="padding:5px 8px; border-left:3px solid #2dd4bf; background:rgba(30,41,59,0.85); border-radius:0 6px 6px 0; font-size:10px; color:#f1f5f9; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                「${esc(prof.comment || "第7クリアラー小隊、前線開拓中！")}」
              </div>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding-top:8px; border-top:1px solid rgba(148,163,184,0.22); margin-bottom:7px;">
            <div style="display:flex; gap:6px; align-items:center;">
              ${partyList.map(m => renderPartyCircleHtml(m)).join("")}
            </div>
            <div style="padding:4px 9px; border-radius:6px; background:#f59e0b; color:#111827; font-size:10px; font-weight:900; white-space:nowrap;">
              ${esc(resonance)}
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; font-family:monospace; font-size:8.5px; color:#64748b; letter-spacing:0.8px;">
            <span>AUTH // VERIFIED COMMANDER${isFriend ? " [FRIEND]" : ""}</span>
            <span style="letter-spacing:1.5px; color:#94a3b8;">||| || ||| | |||| || |</span>
          </div>
        </div>
      </div>

      ${window.MF_PVP_CAREER?.buildIdCardCareerStripHtml?.(uid, prof) || ""}
      ${actionsHtml}
    `;
  }

  async function openPlayerIdCard(uid, fallbackRow = null) {
    if (!uid) return;
    const modal = ensureIdCardModal();
    modal.classList.add("active");
    playSfx?.("switch");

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
    state.onlinePvp.comment = String(next).trim().slice(0, 50) || "第7クリアラー小隊、前線開拓中！";
    if (typeof saveGame === "function") saveGame();
    publishMyProfile(true);
    showToast?.("🪪 指揮官IDカードを更新しました！");
    renderIdCardModal(getOrCreateUid(), buildMyProfilePayload());
  }

  // =========================================================
  // PART 3: 🔍 カード詳細＆隊員詳細モーダル（編成中＆バトル中兼用）
  // =========================================================
  function ensureInspectModal() {
    let modal = document.getElementById("modal-pvp-inspect");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-pvp-inspect";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1380";
      modal.onclick = () => modal.classList.remove("active");
      modal.innerHTML = `<div id="modal-pvp-inspect-box" class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; overflow-y:auto; text-align:left;"></div>`;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function buildNormalizedCardStatsPreview(cardId, ruleMode = "standard") {
    const base = window.MF_CARDS?.TACTIC_CARDS?.[cardId];
    if (!base) return null;
    const lv = ruleMode === "flat"
      ? 1
      : Math.max(1, Number(window.MF_CARDS?.getCardLevel?.(cardId) || state?.cardLevels?.[cardId] || 1));
    const lvBonus = lv <= 5 ? (lv - 1) * 0.04 : (0.16 + Math.min(0.10, Math.log2(lv - 4) * 0.03));
    const isUr = !!(base.isUr || String(base.rarity || "").toUpperCase() === "UR" || String(base.name || "").includes("【極】"));
    const rarBonus = isUr ? 0.12 : (String(base.rarity || "").toUpperCase() === "SSR" ? 0.07 : 0.02);

    const type = detectCardType(base);
    const cost = Math.max(0, Math.min(5, Math.round(Number(base.cost ?? base.ap ?? 1))));
    const elem = normalizeCardElement(base, "fire");
    const multScale = 1 + lvBonus + rarBonus;
    const costPowerBase = [0.68, 1.08, 1.52, 1.98, 2.55, 3.15][cost] || 1.1;

    return {
      id: cardId,
      name: base.name || cardId,
      rarity: isUr ? "UR" : String(base.rarity || "R").toUpperCase(),
      lv,
      type,
      cost,
      elem,
      power: type === "attack"
        ? Number((costPowerBase * multScale).toFixed(2))
        : (type === "break" ? Number((costPowerBase * 0.78 * multScale).toFixed(2)) : 0),
      breakMult: type === "break" ? Number(base.guardBreakMult || 2.4) : 1.0,
      shield: type === "defense" ? Math.round((1050 + cost * 580) * multScale) : 0,
      heal: type === "support" ? Math.round((900 + cost * 480) * multScale) : (type === "defense" ? Math.round(350 * multScale) : 0),
      buff: type === "support" ? Number((0.20 + cost * 0.08).toFixed(2)) : 0,
      apGain: Number(base.apGain || ((type === "support" && cost === 0) ? 1 : 0)),
      icon: base.icon || (type === "break" ? "💥" : type === "defense" ? "🛡️" : type === "support" ? "💚" : (ELEM_META[elem]?.icon || "⚔️")),
      desc: base.desc || base.summary || base.text || ""
    };
  }

    function ensurePvpShadowModalHost() {
    let host = document.getElementById("pvp-shadow-inspect-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "pvp-shadow-inspect-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99999; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function closePvpInspectModalSafe() {
    const host = document.getElementById("pvp-shadow-inspect-host");
    if (host) host.style.display = "none";
    const oldModal = document.getElementById("modal-pvp-inspect");
    if (oldModal) {
      oldModal.classList.remove("active");
      oldModal.style.removeProperty("display");
    }
  }
  window.pvpCloseInspectModal = closePvpInspectModalSafe;

  function openPvpShadowModal(innerHtml, isDarkBattle, bindEvents) {
    const host = ensurePvpShadowModalHost();
    const sr = host.shadowRoot;
    const bg = isDarkBattle ? "#141728" : "var(--surface, #ffffff)";
    const subBg = isDarkBattle ? "#1d2238" : "var(--surface-sub, #f8fafc)";
    const ink = isDarkBattle ? "#f8fafc" : "var(--ink, #111827)";
    const muted = isDarkBattle ? "#cbd5e1" : "var(--muted, #64748b)";
    const border = isDarkBattle ? "#334155" : "var(--border, #cbd5e1)";

    sr.innerHTML = `
      <style>
        .ov {
          position: fixed; inset: 0; background: rgba(0,0,0,0.68);
          display: flex; align-items: center; justify-content: center;
          padding: 14px; box-sizing: border-box;
          font-family: inherit;
        }
        .box {
          width: 100%; max-width: 420px; max-height: 86dvh; overflow-y: auto;
          background: ${bg}; color: ${ink}; border: 2px solid ${isDarkBattle ? "#facc15" : border};
          border-radius: 14px; padding: 13px; box-sizing: border-box;
          box-shadow: 0 12px 32px rgba(0,0,0,0.45); text-align: left;
        }
        .top-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .card { background: ${subBg}; border: 1.5px solid ${border}; border-radius: 10px; padding: 10px; }
        .tag {
          display: inline-block; padding: 2px 7px; border-radius: 999px;
          font-size: 10.5px; font-weight: 800; background: ${isDarkBattle ? "#27304d" : "#e2e8f0"};
          color: ${ink};
        }
        .muted { color: ${muted}; }
        .btn {
          border: 1.5px solid ${border}; background: ${subBg}; color: ${ink};
          border-radius: 8px; padding: 6px 10px; font-size: 11.5px; font-weight: 900;
          cursor: pointer;
        }
        .btn-primary {
          background: #10b981; border-color: #059669; color: #ffffff;
        }
        .btn:disabled { opacity: 0.45; cursor: not-allowed; }
      </style>
      <div class="ov" data-close="1">
        <div class="box">${innerHtml}</div>
      </div>
    `;

    const ov = sr.querySelector(".ov");
    const box = sr.querySelector(".box");
    ov?.addEventListener("click", (e) => {
      if (e.target === ov) closePvpInspectModalSafe();
    });
    box?.addEventListener("click", (e) => e.stopPropagation());
    sr.querySelectorAll("[data-close-btn]").forEach(btn => {
      btn.addEventListener("click", () => closePvpInspectModalSafe());
    });
    if (typeof bindEvents === "function") bindEvents(sr);

    host.style.display = "block";
    playSfx?.("tap");
  }

  function openBattleHandCardInspect(handIdx) {
    if (!activeRoomData) return;
    const isHost = activeRole === "host" || activeRole === "ai_local";
    const me = isHost ? activeRoomData.hostState : activeRoomData.guestState;
    const c = me?.hand?.[handIdx];
    if (!c) return;

    const em = ELEM_META[c.element] || ELEM_META.fire;
    const isUlt = !!(c.isUlt || c.type === "ult");
    const isUr = isUlt || String(c.rarity || "").toUpperCase() === "UR" || /【極】/.test(c.name || "");
    const typeLabel = isUlt ? "🌟 EX必殺" : (c.type === "break" ? "💥 崩し" : c.type === "defense" ? "🛡️ 防御" : c.type === "support" ? "💚 支援" : "⚔️ 攻撃");

    const baseCard = window.MF_CARDS?.TACTIC_CARDS?.[c.id] || null;
    const descText = c.desc || baseCard?.desc || "";

    const lines = [];
    if (isUlt) lines.push("EX必殺技：<strong>威力 ×2.45 ／ 防壁50%貫通</strong>");
    else if (c.power > 0) lines.push(`威力倍率：<strong>×${c.power}</strong>（${em.icon}${em.name}属性）`);
    if (c.type === "break") lines.push(`防壁特効：<strong>×${c.breakMult || 2.4}</strong>（防壁破壊で相手攻撃-35%）`);
    if (c.shield > 0) lines.push(`防壁付与：<strong>+${Math.round(c.shield * (Number(me.scalePct || 100) / 100)).toLocaleString()}</strong>`);
    if (c.heal > 0) lines.push(`小隊HP回復：<strong>+${Math.round(c.heal * (Number(me.scalePct || 100) / 100)).toLocaleString()}</strong>`);
    if (c.buff > 0) lines.push(`次撃バフ：<strong>+${Math.round(c.buff * 100)}%</strong>`);
    if (c.apGain > 0) lines.push(`AP供給：<strong>+${c.apGain}</strong>`);

    const rarCol = isUr ? "linear-gradient(135deg,#9333ea,#ec4899)" : "#334155";

    openPvpShadowModal(`
      <div class="top-row" style="margin-bottom:9px;">
        <strong style="font-size:14.5px;">🃏 カード詳細（対戦中）</strong>
        <button class="btn" data-close-btn="1">閉じる ✕</button>
      </div>
      <div class="card" style="border-color:${isUr ? "#ec4899" : "#facc15"};">
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:14px;">${c.icon || "🃏"} ${esc(c.name)}</strong>
          <span class="tag" style="background:#facc15; color:#111; font-weight:900;">AP ${Number(c.cost || 0)}</span>
        </div>
        <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:8px;">
          ${c.rarity ? `<span class="tag" style="background:${rarCol}; color:#fff;">${esc(c.rarity)}</span>` : ""}
          <span class="tag">${typeLabel}</span>
          <span class="tag">${em.icon} ${em.name}属性</span>
          <span class="tag">${esc(c.owner || "戦術札")}</span>
        </div>
        ${descText ? `<div class="muted" style="font-size:11px; line-height:1.5; margin-bottom:8px;">${esc(descText)}</div>` : ""}
        <div style="font-size:11.5px; line-height:1.65;">
          ${lines.map(l => `<div>・${l}</div>`).join("")}
        </div>
      </div>
    `, true);
  }

  function openPvpCardDetail(cardId) {
    try {
      const pool = (typeof window.MF_CARDS?.ensurePool === "function"
        ? window.MF_CARDS.ensurePool()
        : window.MF_CARDS?.TACTIC_CARDS) || {};
      const base = pool[cardId];
      if (!base) {
        showToast?.("カード情報が見つかりませんでした");
        return;
      }

      let scaled = base;
      try {
        if (typeof window.MF_CARDS?.getLeveledTacticCard === "function") {
          const s = window.MF_CARDS.getLeveledTacticCard(cardId);
          if (s) scaled = s;
        }
      } catch (_) {}

      const isUr = !!(base.isUr || String(base.rarity || "").toUpperCase() === "UR" || /【極】/.test(base.name || ""));
      const rarity = isUr ? "UR" : String(base.rarity || "R").toUpperCase();
      const pvType = detectCardType(base);
      const lv = Math.max(1, Number(scaled.level || scaled.cardLv || window.MF_CARDS?.getCardLevel?.(cardId) || 1));
      const baseHpRef = typeof BASE_HP === "number" && BASE_HP > 0 ? BASE_HP : 8000;

      const pv = {
        name: base.name || cardId,
        icon: base.icon || "🃏",
        desc: base.desc || "",
        summary: scaled.summary || base.summary || "",
        rarity,
        type: pvType,
        elem: normalizeCardElement(base, "fire"),
        cost: Number(base.cost ?? 1),
        lv,
        power: Number(scaled.power || 0),
        breakMult: Number(scaled.guardBreakMult || 2.4),
        shield: scaled.shield ? Math.round(Number(scaled.shield) * baseHpRef * 0.28) : 0,
        heal: scaled.healRatio ? Math.round(Number(scaled.healRatio) * baseHpRef * 0.75) : 0,
        buff: scaled.nextAtkMult > 1 ? Number((Number(scaled.nextAtkMult) - 1).toFixed(2)) : 0,
        apGain: Number(scaled.apGain || 0)
      };

      const map = getPvpTacticMap();
      const cnt = Number(map[cardId] || 0);
      const total = Object.values(map).reduce((s, n) => s + Number(n || 0), 0);
      const maxC = Math.min(3, Math.max(1, Number(getOwnedCardCopies(cardId) || 1)));
      const em = ELEM_META[pv.elem] || ELEM_META.fire;

      const typeLabel = pv.type === "break" ? "💥 崩し" : pv.type === "defense" ? "🛡️ 防御" : pv.type === "support" ? "💚 支援" : "⚔️ 攻撃";
      const pvpEffects = [];
      if (pv.power > 0) pvpEffects.push(`威力倍率：<strong>×${pv.power}</strong>`);
      if (pv.type === "break") pvpEffects.push(`防壁特効：<strong>×${pv.breakMult}（破壊時に相手攻撃-35%）</strong>`);
      if (pv.shield > 0) pvpEffects.push(`防壁付与：<strong>+${pv.shield.toLocaleString()}</strong>`);
      if (pv.heal > 0) pvpEffects.push(`HP回復：<strong>+${pv.heal.toLocaleString()}</strong>`);
      if (pv.buff > 0) pvpEffects.push(`次撃攻撃バフ：<strong>+${Math.round(pv.buff * 100)}%</strong>`);
      if (pv.apGain > 0) pvpEffects.push(`追加効果：<strong>AP +${pv.apGain}</strong>`);
      if (pvpEffects.length === 0 && pv.summary) pvpEffects.push(esc(pv.summary));

      const rarCol = pv.rarity === "UR" ? "linear-gradient(135deg,#9333ea,#ec4899)"
        : (pv.rarity === "SSR" ? "linear-gradient(135deg,#f59e0b,#ef4444)"
        : (pv.rarity === "SR" ? "#3b82f6" : "#10b981"));

      openPvpShadowModal(`
        <div class="top-row" style="margin-bottom:8px;">
          <strong style="font-size:14.5px;">🃏 戦術カード詳細</strong>
          <button class="btn" data-close-btn="1">閉じる ✕</button>
        </div>

        <div class="card" style="margin-bottom:9px; border-color:${isUr ? "#ec4899" : "#38bdf8"};">
          <div class="top-row" style="gap:6px; margin-bottom:6px;">
            <strong style="font-size:14px;">${pv.icon} ${esc(pv.name)}</strong>
            <span class="tag" style="background:${rarCol}; color:#fff; font-weight:900; flex-shrink:0;">${pv.rarity}</span>
          </div>
          <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:7px;">
            <span class="tag">${typeLabel}</span>
            <span class="tag">${em.icon} ${em.name}属性</span>
            <span class="tag">⚡ AP ${pv.cost}</span>
            <span class="tag">Lv.${pv.lv}</span>
          </div>
          ${pv.desc ? `<div class="muted" style="font-size:11px; line-height:1.5; margin-bottom:8px;">${esc(pv.desc)}</div>` : ""}
          <div style="padding:8px 9px; border-radius:8px; background:var(--surface, #ffffff); border:1px solid var(--border, #cbd5e1); font-size:11px; line-height:1.6;">
            <div style="font-size:10.5px; font-weight:900; color:#0284c7; margin-bottom:3px;">⚔️ オンライン対戦時の性能（100%基準）</div>
            ${pvpEffects.map(e => `<div>・${e}</div>`).join("")}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:11.5px; margin-bottom:8px;">
          <span>対戦デッキ採用：<strong>${cnt} / ${maxC}枚</strong></span>
          <span class="muted">全体：${total} / ${PVP_REQ_TACTICS}枚</span>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
          <button id="pvp-sh-sub" class="btn" style="padding:9px;" ${cnt <= 0 ? "disabled" : ""}>－ 1枚外す</button>
          <button id="pvp-sh-add" class="btn btn-primary" style="padding:9px;" ${cnt >= maxC || total >= PVP_REQ_TACTICS ? "disabled" : ""}>＋ 1枚採用する</button>
        </div>
      `, false, (sr) => {
        sr.getElementById("pvp-sh-sub")?.addEventListener("click", () => {
          pvpAdjustCardInDeck(cardId, -1);
          openPvpCardDetail(cardId);
        });
        sr.getElementById("pvp-sh-add")?.addEventListener("click", () => {
          pvpAdjustCardInDeck(cardId, 1);
          openPvpCardDetail(cardId);
        });
      });
    } catch (_) {
      closePvpInspectModalSafe();
      showToast?.("⚠️ カード詳細の表示でエラーが発生しました");
    }
  }



  function openPvpCharDetail(charId) {
    const ch = window.MF_DATA?.CHARACTERS?.[charId];
    if (!ch) return;
    const modal = ensureInspectModal();
    const box = document.getElementById("modal-pvp-inspect-box");

    const party = getPvpPartyIds();
    const inParty = party.includes(charId);
    const lv = Math.max(1, Number(state?.charLevels?.[charId] || 1), Number(state?.uncapped?.charLevels?.[charId] || 1));
    const dupe = Math.max(0, Number(state?.charDupes?.[charId] || 0), Number(state?.uncapped?.charDupes?.[charId] || 0));
    const bondLv = getCharBondLvSafe(charId);
    const pwr = typeof window.calcCharPower === "function" ? Math.round(Number(window.calcCharPower(charId) || 0)) : 0;
    const elem = normalizeCardElement(ch, "fire");
    const em = ELEM_META[elem] || ELEM_META.fire;
    const res = getResonanceDef(elem);
    const beatRes = res.beats ? getResonanceDef(res.beats) : null;
    const weakRes = res.weakTo ? getResonanceDef(res.weakTo) : null;

    const leadInfo = { id: charId, name: ch.name || charId, emoji: ch.emoji || "⭐", element: elem, lv, dupe, bondLv };

    box.innerHTML = `
      <div class="top-row" style="margin-bottom:8px;">
        <strong style="font-size:14.5px;">👤 隊員詳細（オンライン対戦）</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-pvp-inspect').classList.remove('active')">閉じる ✕</button>
      </div>

      <div style="display:flex; gap:10px; align-items:stretch; margin-bottom:10px;">
        ${renderOperatorCardPortrait(leadInfo)}
        <div style="flex:1; min-width:0;">
          <div style="font-size:15px; font-weight:900; margin-bottom:3px;">${esc(ch.name || charId)}</div>
          <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:6px;">
            <span class="tag" style="background:${res.color}; color:#fff; font-weight:900;">${em.icon} ${em.name}属性</span>
            <span class="tag">戦力 ${pwr.toLocaleString()}</span>
          </div>
          <div style="font-size:10.5px; color:var(--muted); line-height:1.45; margin-bottom:6px;">
            ${esc(ch.role || ch.title || ch.desc || "第7クリアラー小隊の精鋭隊員")}
          </div>
          <div style="font-size:10px; padding:6px 7px; border-radius:7px; background:var(--surface-sub); border:1px solid var(--border); line-height:1.45;">
            <strong>同属性2名で発動：${res.icon} ${res.name}</strong><br>
            効果：${res.desc}<br>
            ${beatRes ? `有利：${beatRes.icon}${beatRes.name}` : ""}${weakRes ? ` ／ 不利：${weakRes.icon}${weakRes.name}` : ""}
          </div>
        </div>
      </div>

      <div style="font-size:11px; font-weight:900; margin-bottom:5px;">🃏 この隊員が対戦デッキへ加える固定カード（3枚）</div>
      <div style="display:flex; flex-direction:column; gap:5px; margin-bottom:10px;">
        <div style="padding:6px 8px; border-radius:8px; background:var(--surface-sub); border:1px solid var(--border); font-size:10.5px;">
          <strong>${em.icon} ${esc(ch.name)}・連撃</strong>（⚔️攻撃 / AP 1）<br>
          <span style="color:var(--muted);">${em.name}属性攻撃 ×1.05（元素反応の起点・追撃に最適）</span>
        </div>
        <div style="padding:6px 8px; border-radius:8px; background:var(--surface-sub); border:1px solid var(--border); font-size:10.5px;">
          <strong>💥 ${esc(ch.name)}・強襲崩し</strong>（💥崩し / AP 2）<br>
          <span style="color:var(--muted);">${em.name}属性崩し ×0.95 ／ 防壁へ2.4倍ダメージ＆割ると相手攻撃-35%</span>
        </div>
        <div style="padding:6px 8px; border-radius:8px; background:var(--surface-sub); border:1px solid var(--border); font-size:10.5px;">
          <strong>🛡️ ${esc(ch.name)}・結界展開</strong>（🛡️防御 / AP 1）<br>
          <span style="color:var(--muted);">防壁 +1,350 ／ HP回復 +450 ／ 次撃攻撃 +15%</span>
        </div>
      </div>

      <button class="btn-xs ${inParty ? "" : "btn-accent2"}" style="width:100%; padding:10px; font-size:12px;" onclick="pvpTogglePartyChar('${escAttr(charId)}'); pvpOpenCharDetail('${escAttr(charId)}')">
        ${inParty ? "対戦小隊から外す" : "✅ 対戦小隊に編成する"}
      </button>
    `;
    modal.classList.add("active");
    playSfx?.("tap");
  }

  // =========================================================
  // PART 4: 🃏 対戦専用・全員24枚固定デッキ管理
  // =========================================================
  function getOwnedCardCopies(cardId) {
    if (typeof state === "undefined" || !state) return 0;
    const c1 = Number(state.ownedCards?.[cardId] || 0);
    const c2 = Number(state.cardCopies?.[cardId] || 0);
    const lv = Number(state.cardLevels?.[cardId] || 0);
    return Math.min(3, Math.max(0, Math.floor(Math.max(c1, c2, lv > 0 ? 1 : 0))));
  }

  function getTotalAvailableOwnedTacticSlots() {
    const tacticDb = window.MF_CARDS?.TACTIC_CARDS || {};
    return Object.keys(tacticDb).reduce((sum, id) => sum + getOwnedCardCopies(id), 0);
  }

  function readPveActiveDeckMap() {
    const map = {};
    if (typeof state === "undefined" || !state) return map;
    const idx = Math.max(0, Number(state.activeDeckIdx ?? state.currentDeckIdx ?? 0));
    const slot = (Array.isArray(state.decks) && state.decks.length > 0) ? (state.decks[idx] || state.decks[0]) : null;
    const src = slot ? (slot.cards || slot.deck || slot) : (state.activeDeck || state.deck || state.tacticDeck);
    if (Array.isArray(src)) src.forEach(id => { if (id) map[id] = (map[id] || 0) + 1; });
    else if (src && typeof src === "object") {
      Object.entries(src).forEach(([id, cnt]) => { const n = Math.floor(Number(cnt || 0)); if (n > 0) map[id] = n; });
    }
    return map;
  }

  function scoreCardForAutoPick(cardId) {
    const c = window.MF_CARDS?.TACTIC_CARDS?.[cardId];
    if (!c) return 0;
    const r = String(c.rarity || "R").toUpperCase();
    const lv = Math.max(1, Number(window.MF_CARDS?.getCardLevel?.(cardId) || state?.cardLevels?.[cardId] || 1));
    const s = r === "UR" || String(c.name || "").includes("【極】") ? 400 : (r === "SSR" ? 300 : (r === "SR" ? 200 : 100));
    return s + lv * 10;
  }

  function buildBalanced12CardMap(preferMap = null) {
    const tacticDb = window.MF_CARDS?.TACTIC_CARDS || {};
    const out = {};
    let total = 0;

    if (preferMap && typeof preferMap === "object") {
      const ids = Object.keys(preferMap)
        .filter(id => tacticDb[id] && getOwnedCardCopies(id) > 0)
        .sort((a, b) => scoreCardForAutoPick(b) - scoreCardForAutoPick(a));
      for (const id of ids) {
        if (total >= PVP_REQ_TACTICS) break;
        const maxC = Math.min(3, getOwnedCardCopies(id), Number(preferMap[id] || 0));
        const take = Math.min(maxC, PVP_REQ_TACTICS - total);
        if (take > 0) { out[id] = take; total += take; }
      }
    }

    if (total < PVP_REQ_TACTICS) {
      const ownedIds = Object.keys(tacticDb)
        .filter(id => getOwnedCardCopies(id) > 0)
        .sort((a, b) => scoreCardForAutoPick(b) - scoreCardForAutoPick(a));
      for (const id of ownedIds) {
        if (total >= PVP_REQ_TACTICS) break;
        const cur = out[id] || 0;
        const maxC = Math.min(3, getOwnedCardCopies(id));
        const take = Math.min(maxC - cur, PVP_REQ_TACTICS - total);
        if (take > 0) { out[id] = cur + take; total += take; }
      }
    }
    return out;
  }

  function ensurePvpLoadout() {
    ensurePvpSave();
    if (typeof state === "undefined" || !state) return { party: [], tactics: {} };

    const ownedChars = Array.isArray(state.ownedChars) && state.ownedChars.length > 0
      ? state.ownedChars
      : Object.keys(window.MF_DATA?.CHARACTERS || {});

    if (!Array.isArray(state.onlinePvp.pvpParty) || state.onlinePvp.pvpParty.length === 0) {
      const base = Array.isArray(state.party) ? state.party.filter(id => ownedChars.includes(id)) : [];
      const set = new Set(base);
      const sortedOwned = [...ownedChars].sort((a, b) => {
        const pa = typeof window.calcCharPower === "function" ? Number(window.calcCharPower(a) || 0) : 0;
        const pb = typeof window.calcCharPower === "function" ? Number(window.calcCharPower(b) || 0) : 0;
        return pb - pa;
      });
      for (const id of sortedOwned) {
        if (set.size >= Math.min(PVP_REQ_PARTY, ownedChars.length)) break;
        set.add(id);
      }
      state.onlinePvp.pvpParty = Array.from(set).slice(0, PVP_REQ_PARTY);
    }

    if (!state.onlinePvp.pvpTactics || typeof state.onlinePvp.pvpTactics !== "object") {
      state.onlinePvp.pvpTactics = buildBalanced12CardMap(readPveActiveDeckMap());
    }

    return { party: state.onlinePvp.pvpParty, tactics: state.onlinePvp.pvpTactics };
  }

  function getPvpPartyIds() { return ensurePvpLoadout().party; }
  function getPvpTacticMap() { return ensurePvpLoadout().tactics; }

  function getPvpLoadoutValidation() {
    const ownedChars = Array.isArray(state?.ownedChars) && state.ownedChars.length > 0
      ? state.ownedChars
      : Object.keys(window.MF_DATA?.CHARACTERS || {});
    const reqParty = Math.min(PVP_REQ_PARTY, ownedChars.length);
    const reqTactics = Math.min(PVP_REQ_TACTICS, getTotalAvailableOwnedTacticSlots());
    const party = getPvpPartyIds();
    const map = getPvpTacticMap();
    const tacticCnt = Object.values(map).reduce((s, n) => s + Math.max(0, Number(n || 0)), 0);
    return { ok: party.length === reqParty && tacticCnt === reqTactics, partyCnt: party.length, reqParty, tacticCnt, reqTactics };
  }

  function ensureLoadoutReadyOrWarn() {
    const v = getPvpLoadoutValidation();
    if (v.ok) return true;
    const msgs = [];
    if (v.partyCnt !== v.reqParty) msgs.push(`隊員を${v.reqParty}名編成してください（現在${v.partyCnt}名）`);
    if (v.tacticCnt !== v.reqTactics) msgs.push(`戦術カードをちょうど${v.reqTactics}枚にしてください（現在${v.tacticCnt}枚）`);
    showToast?.(`🃏 デッキ未完成：${msgs.join(" / ")}`);
    pvpLobbyTab = "deck";
    renderPvpPageIfVisible();
    return false;
  }

  function pvpAdjustCardInDeck(cardId, delta) {
    const map = getPvpTacticMap();
    const curTotal = Object.values(map).reduce((s, n) => s + n, 0);
    const curCnt = map[cardId] || 0;
    const owned = Math.max(1, getOwnedCardCopies(cardId));

    if (delta > 0) {
      if (curTotal >= PVP_REQ_TACTICS) { showToast?.(`オンライン対戦の戦術カードは全員${PVP_REQ_TACTICS}枚固定です`); return; }
      if (curCnt >= Math.min(3, owned)) { showToast?.("これ以上採用できません"); return; }
      map[cardId] = curCnt + 1;
    } else {
      if (curCnt <= 0) return;
      if (curCnt === 1) delete map[cardId];
      else map[cardId] = curCnt - 1;
    }
    if (typeof saveGame === "function") saveGame();
    playSfx?.("tap");
    renderPvpPageIfVisible();
  }

  function pvpTogglePartyChar(charId) {
    const loadout = ensurePvpLoadout();
    const party = loadout.party;
    const idx = party.indexOf(charId);
    if (idx >= 0) {
      if (party.length <= 1) { showToast?.("最低1名は編成してください"); return; }
      party.splice(idx, 1);
    } else {
      if (party.length >= PVP_REQ_PARTY) { showToast?.(`対戦小隊は${PVP_REQ_PARTY}名固定です`); return; }
      party.push(charId);
    }
    if (typeof saveGame === "function") saveGame();
    playSfx?.("tap");
    renderPvpPageIfVisible();
  }

  function pvpAutoBuild12Deck() {
    ensurePvpSave();
    state.onlinePvp.pvpTactics = buildBalanced12CardMap(null);
    if (typeof saveGame === "function") saveGame();
    playSfx?.("gift");
    showToast?.("✨ オンライン対戦用の戦術カード12枚を自動編成しました！");
    renderPvpPageIfVisible();
  }

  function pvpImportFromPveDeck() {
    ensurePvpSave();
    state.onlinePvp.pvpTactics = buildBalanced12CardMap(readPveActiveDeckMap());
    if (typeof saveGame === "function") saveGame();
    playSfx?.("switch");
    showToast?.("📥 マイデッキから上位12枚を対戦デッキへ読み込みました！");
    renderPvpPageIfVisible();
  }

  // =========================================================
  // PART 5: ⚖️ 戦力差50%〜150%補正・共鳴適用・24枚固定コンパイラ
  // =========================================================
  function calcRelativePowerScale(myPower, oppPower, ruleMode) {
    if (window.MF_PVP_CORE?.calcCompetitiveScale) return window.MF_PVP_CORE.calcCompetitiveScale(myPower, oppPower, ruleMode);
    if (ruleMode === "flat") return 1.0;
    const pMe = Math.max(100, Number(myPower || 1000));
    const pOpp = Math.max(100, Number(oppPower || 1000));
    const ratio = pMe / pOpp;
    const delta = 0.50 * Math.tanh(Math.log10(ratio) / 0.85);
    return Math.max(0.50, Math.min(1.50, Number((1.0 + delta).toFixed(2))));
  }

  function applyScaleAndResonanceToFighter(fighter, scale) {
    if (window.MF_PVP_CORE?.applyStatsToFighter) return window.MF_PVP_CORE.applyStatsToFighter(fighter, scale, getResonanceDef);
    const sc = Math.max(0.50, Math.min(1.50, Number(scale || 1.0)));
    const res = getResonanceDef(fighter.resKey);
    const st = res.stats || {};

    fighter.scalePct = Math.round(sc * 100);
    fighter.maxHp = Math.round(BASE_HP * sc * (1 + (st.hp || 0)));
    fighter.hp = fighter.maxHp;
    fighter.atk = Math.round(BASE_ATK * sc * (1 + (st.atk || 0)));
    fighter.def = Math.round(BASE_DEF * sc * (1 + (st.def || 0)));
    fighter.shield = Math.round((st.startShield || 0) * sc);
    fighter.ap = Math.min(6, 4 + (st.startAp || 0));
    fighter.ex = Math.min(100, st.startEx || 0);
    return fighter;
  }

    function detectCardType(card) {
    if (!card) return "attack";
    const t = String(card.type || "").toLowerCase();
    // 1. カード定義の type を最優先（攻撃カードが崩し扱いになるのを防ぐ）
    if (t === "attack" || t === "atk" || t === "ult") return "attack";
    if (t === "break" || t === "brk") return "break";
    if (t === "guard" || t === "defense" || t === "def" || t === "shield") return "defense";
    if (t === "buff" || t === "heal" || t === "support" || t === "sup") return "support";

    // 2. type 未定義カード用のフォールバック
    if (card.guardBreakMult && card.guardBreakMult >= 1.5) return "break";
    if (card.shield && !card.power) return "defense";
    if ((card.healRatio || card.apGain || card.nextAtkMult > 1 || card.draw) && !card.power) return "support";
    return "attack";
  }


  function compileNormalizedPvpDeck(ruleMode) {
    if (window.MF_PVP_CORE?.compileDeck) return window.MF_PVP_CORE.compileDeck(ruleMode, getPvpPartyIds(), getPvpTacticMap());
    const fixedCards = [];
    const tacticCards = [];
    const party = getPvpPartyIds();
    const charDb = window.MF_DATA?.CHARACTERS || {};

    party.slice(0, PVP_REQ_PARTY).forEach((cid, pIdx) => {
      const ch = charDb[cid] || { name: cid, element: "fire" };
      const elem = normalizeCardElement(ch, "fire");
      const em = ELEM_META[elem] || ELEM_META.fire;
      fixedCards.push(
        { id: `fix_${cid}_atk_${pIdx}`, charId: cid, rarity: "CHAR", name: `${ch.name}・連撃`, type: "attack", element: elem, cost: 1, power: 1.05, shield: 0, heal: 0, buff: 0, icon: em.icon, owner: ch.name || cid, summary: `${em.name}105%攻撃` },
        { id: `fix_${cid}_brk_${pIdx}`, charId: cid, rarity: "CHAR", name: `${ch.name}・強襲崩し`, type: "break", element: elem, cost: 2, power: 0.95, breakMult: 2.4, shield: 0, heal: 0, buff: 0, icon: "💥", owner: ch.name || cid, summary: `防壁2.4倍崩し` },
        { id: `fix_${cid}_def_${pIdx}`, charId: cid, rarity: "CHAR", name: `${ch.name}・結界展開`, type: "defense", element: elem, cost: 1, power: 0, shield: 1350, heal: 450, buff: 0.15, icon: "🛡️", owner: ch.name || cid, summary: `防壁+回復+次撃15%` }
      );
    });

    let fillIdx = 0;
    const fillTemplates = [
      { name: "標準・連撃", type: "attack", element: "fire", cost: 1, power: 1.05, shield: 0, heal: 0, buff: 0, icon: "🔥", owner: "第7小隊", rarity: "CHAR", summary: "炎105%攻撃" },
      { name: "標準・強襲崩し", type: "break", element: "bolt", cost: 2, power: 0.95, breakMult: 2.4, shield: 0, heal: 0, buff: 0, icon: "💥", owner: "第7小隊", rarity: "CHAR", summary: "防壁2.4倍崩し" },
      { name: "標準・結界展開", type: "defense", element: "ice", cost: 1, power: 0, shield: 1350, heal: 450, buff: 0.15, icon: "🛡️", owner: "第7小隊", rarity: "CHAR", summary: "防壁+回復+バフ" }
    ];
    while (fixedCards.length < PVP_REQ_PARTY * 3) {
      const tpl = fillTemplates[fillIdx % fillTemplates.length];
      fixedCards.push({ ...tpl, id: `fix_std_${fillIdx}` });
      fillIdx += 1;
    }

    const tacticMap = getPvpTacticMap();
    const leadElem = normalizeCardElement(charDb[party[0]] || {}, "fire");

    Object.entries(tacticMap).forEach(([cardId, count]) => {
      const pv = buildNormalizedCardStatsPreview(cardId, ruleMode);
      if (!pv) return;
      const em = ELEM_META[pv.elem || leadElem] || ELEM_META.fire;
      const sumText = pv.type === "break"
        ? `${em.name}崩し×${pv.power}/防壁特効`
        : (pv.type === "defense"
            ? `防壁${pv.shield}+回復${pv.heal}`
            : (pv.type === "support"
                ? `回復${pv.heal}+バフ${Math.round(pv.buff * 100)}%`
                : `${em.name}${Math.round(pv.power * 100)}%攻撃`));

      const cardDef = {
        id: cardId,
        rarity: pv.rarity,
        name: String(pv.name).slice(0, 14),
        type: pv.type,
        element: pv.elem || leadElem,
        cost: pv.cost,
        power: pv.power,
        breakMult: pv.breakMult,
        shield: pv.shield,
        heal: pv.heal,
        buff: pv.buff,
        apGain: pv.apGain,
        icon: pv.icon,
        owner: pv.rarity === "UR" ? "戦術札・究極" : "戦術札",
        summary: sumText
      };
      for (let i = 0; i < Math.min(3, count); i++) {
        if (tacticCards.length < PVP_REQ_TACTICS) tacticCards.push({ ...cardDef, uid: `${cardId}_${i}` });
      }
    });

    let tFillIdx = 0;
    const stdTactics = [
      { name: "標準戦術・一閃", type: "attack", element: "fire", cost: 1, power: 1.08, shield: 0, heal: 0, buff: 0, icon: "⚔️", owner: "戦術札", rarity: "R", summary: "炎108%攻撃" },
      { name: "標準戦術・破盾", type: "break", element: "water", cost: 2, power: 1.15, breakMult: 2.4, shield: 0, heal: 0, buff: 0, icon: "💥", owner: "戦術札", rarity: "R", summary: "防壁2.4倍崩し" },
      { name: "標準戦術・防壁", type: "defense", element: "earth", cost: 1, power: 0, shield: 1550, heal: 350, buff: 0, icon: "🛡️", owner: "戦術札", rarity: "R", summary: "防壁1550+回復" },
      { name: "標準戦術・応急", type: "support", element: "wind", cost: 1, power: 0, shield: 0, heal: 1350, buff: 0.25, icon: "💚", owner: "戦術札", rarity: "R", summary: "回復1350+バフ" }
    ];
    while (tacticCards.length < PVP_REQ_TACTICS) {
      const tpl = stdTactics[tFillIdx % stdTactics.length];
      tacticCards.push({ ...tpl, id: `tac_std_${tFillIdx}`, uid: `tac_std_${tFillIdx}` });
      tFillIdx += 1;
    }

    return [...fixedCards, ...tacticCards];
  }

  function createInitialFighterState(meta, oppPower, ruleMode, deckCards, seedStr) {
    if (window.MF_PVP_CORE?.createFighterState) return window.MF_PVP_CORE.createFighterState(meta, oppPower, ruleMode, deckCards, seedStr, getResonanceDef);
    const scale = calcRelativePowerScale(meta.partyPower, oppPower, ruleMode);
    const rng = makeRng(seedStr);
    const shuffled = shuffleWithRng(deckCards, rng);
    const hand = shuffled.splice(0, 5);
    return applyScaleAndResonanceToFighter({
      uid: meta.uid,
      name: meta.name,
      title: meta.title || "",
      rp: Number(meta.rp ?? 1000),
      leadCharId: meta.leadCharId || "lunaria",
      partyIds: Array.isArray(meta.partyIds) ? meta.partyIds.slice(0, 4) : [meta.leadCharId || "lunaria"],
      resKey: meta.resKey || "neutral",
      partyPower: Math.max(100, Number(meta.partyPower || 1000)),
      scalePct: 100,
      maxHp: BASE_HP,
      hp: BASE_HP,
      atk: BASE_ATK,
      def: BASE_DEF,
      shield: 0,
      ap: 4,
      ex: 0,
      aura: "",
      nextAtkBuff: 0,
      frozen: false,
      hand,
      deck: shuffled,
      discard: []
    }, scale);
  }

    function toSafeArray(val) {
    if (Array.isArray(val)) return val.filter(x => x !== undefined && x !== null);
    if (val && typeof val === "object") {
      return Object.keys(val)
        .sort((a, b) => Number(a) - Number(b))
        .map(k => val[k])
        .filter(x => x !== undefined && x !== null);
    }
    return [];
  }

  function normalizeFighterState(f) {
    if (!f || typeof f !== "object") return f;
    f.hand = toSafeArray(f.hand);
    f.deck = toSafeArray(f.deck);
    f.discard = toSafeArray(f.discard);
    f.partyIds = toSafeArray(f.partyIds);
    f.hp = Number(f.hp ?? 0);
    f.maxHp = Math.max(1, Number(f.maxHp ?? BASE_HP));
    f.shield = Number(f.shield ?? 0);
    f.ap = Number(f.ap ?? 4);
    f.ex = Number(f.ex ?? 0);
    return f;
  }

  function normalizeRoomData(room) {
    if (!room || typeof room !== "object") return room;
    if (room.hostState) room.hostState = normalizeFighterState(room.hostState);
    if (room.guestState) room.guestState = normalizeFighterState(room.guestState);
    room.lastTurnLogs = toSafeArray(room.lastTurnLogs);
    if (room.moves && typeof room.moves === "object") {
      Object.values(room.moves).forEach(turnMoves => {
        if (!turnMoves || typeof turnMoves !== "object") return;
        if (turnMoves.host && typeof turnMoves.host === "object") {
          turnMoves.host.indices = toSafeArray(turnMoves.host.indices);
        }
        if (turnMoves.guest && typeof turnMoves.guest === "object") {
          turnMoves.guest.indices = toSafeArray(turnMoves.guest.indices);
        }
      });
    }
    return room;
  }

  function getRoomRenderSig(room, role) {
    if (!room) return "";
    const isHost = role === "host" || role === "ai_local";
    const oppKey = isHost ? "guest" : "host";
    const oppSubmitted = !!(room.moves?.[`t${room.turn}`]?.[oppKey]);
    return [
      room.roomId,
      room.phase,
      room.turn,
      room.guestUid || "",
      room.winnerUid || "",
      oppSubmitted ? 1 : 0,
      room.hostState?.hp ?? -1,
      room.guestState?.hp ?? -1,
      (room.lastTurnLogs || []).length
    ].join("|");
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

  function checkElementReaction(existingAura, incomingElem, targetFighter, actorFighter) {
    if (!existingAura || existingAura === incomingElem) {
      targetFighter.aura = incomingElem;
      return { mult: 1.0, log: "", bonusDmg: 0 };
    }
    const pair = [existingAura, incomingElem].sort().join("+");
    targetFighter.aura = "";
    const bonusReact = getResonanceDef(actorFighter.resKey).stats?.reactBonus || 0;

    if (pair === "fire+ice")   return { mult: 1.75 + bonusReact, log: "🔥❄️【融解】", bonusDmg: 0 };
    if (pair === "fire+water") return { mult: 1.60 + bonusReact, log: "🔥💧【蒸発】", bonusDmg: 0 };
    if (pair === "ice+water") {
      targetFighter.frozen = true;
      return { mult: 1.25 + bonusReact, log: "💧❄️【凍結(次T AP-1)】", bonusDmg: 0 };
    }
    if (pair === "bolt+fire") {
      const shred = Math.min(targetFighter.shield, 1800);
      targetFighter.shield = Math.max(0, targetFighter.shield - shred);
      return { mult: 1.35 + bonusReact, log: "⚡🔥【過負荷(防壁粉砕)】", bonusDmg: 480 };
    }
    if (pair.includes("wind")) {
      actorFighter.ex = Math.min(100, actorFighter.ex + 12);
      return { mult: 1.30 + bonusReact, log: "🌪️【拡散(EX+12%)】", bonusDmg: 320 };
    }
    if (pair.includes("earth")) {
      actorFighter.shield += 950;
      return { mult: 1.20 + bonusReact, log: "🪨【結晶(防壁+950)】", bonusDmg: 0 };
    }
    return { mult: 1.25 + bonusReact, log: "⚡【元素反応】", bonusDmg: 0 };
  }

  function resolveSimultaneousTurn(room, hostMove, guestMove) {
    if (window.MF_PVP_CORE?.resolveTurn) return window.MF_PVP_CORE.resolveTurn(room, hostMove, guestMove, { getResonanceDef, getResonanceMatchup, checkElementReaction });
    const H = JSON.parse(JSON.stringify(room.hostState));
    const G = JSON.parse(JSON.stringify(room.guestState));
    const rng = makeRng(`${room.roomId}_T${room.turn}`);
    const logs = [];

    const createPvpExUltCard = (actor) => {
      const ch = (typeof window.getCharProfile === "function" ? window.getCharProfile(actor.leadCharId) : null)
        || window.MF_DATA?.CHARACTERS?.[actor.leadCharId] || {};
      const elKey = ELEM_META[ch.element] ? ch.element : "fire";
      let ultName = "EX・全力解放";
      try {
        const baseUlt = window.MF_CARDS?.getUltCard?.(actor.leadCharId || "protagonist");
        if (baseUlt?.name) ultName = baseUlt.name;
      } catch (_) {}
      return {
        id: `pvp_ex_${room.turn}_${actor.uid}`,
        name: ultName,
        icon: "🌟",
        type: "ult",
        isUlt: true,
        rarity: "UR",
        element: elKey,
        cost: 0,
        power: 2.45,
        charId: actor.leadCharId || "lunaria",
        owner: "EX必殺",
        summary: "AP0 超絶ダメ＆防壁半貫通"
      };
    };

    const grantExCardIfReady = (actor) => {
      if (actor.ex < 100) return;
      const alreadyHas = (actor.hand || []).some(c => c && (c.isUlt || c.type === "ult"));
      if (alreadyHas) {
        actor.ex = 100;
        return;
      }
      actor.ex = 0;
      const ultCard = createPvpExUltCard(actor);
      actor.hand.push(ultCard);
      logs.push(`🌟 ${actor.name}の手札にEX必殺札『${ultCard.name}』が降臨！`);
    };

    const extractPlayed = (fighter, move) => {
      const idxs = Array.isArray(move?.indices) ? move.indices : [];
      const uniqueSorted = [...new Set(idxs.map(Number).filter(i => i >= 0 && i < fighter.hand.length))].slice(0, 3);
      const played = [];
      let spentAp = 0;
      uniqueSorted.forEach(i => {
        const c = fighter.hand[i];
        const cost = Number(c?.cost || 0);
        if (c && spentAp + cost <= fighter.ap) { spentAp += cost; played.push(c); }
      });
      const usedSet = new Set(played);
      fighter.hand = fighter.hand.filter(c => !usedSet.has(c));
      played.forEach(c => {
        if (!c.isUlt && c.type !== "ult") fighter.discard.push(c);
      });
      fighter.ap = Math.max(0, fighter.ap - spentAp);
      return played;
    };

    const hCards = extractPlayed(H, hostMove);
    const gCards = extractPlayed(G, guestMove);
    const hHasUltCard = hCards.some(c => c.isUlt || c.type === "ult");
    const gHasUltCard = gCards.some(c => c.isUlt || c.type === "ult");
    const hUseExLegacy = !hHasUltCard && !!(hostMove?.useEx && H.ex >= 100);
    const gUseExLegacy = !gHasUltCard && !!(guestMove?.useEx && G.ex >= 100);
    if (hUseExLegacy) H.ex = 0;
    if (gUseExLegacy) G.ex = 0;

    const hChain3 = hCards.length === 3;
    const gChain3 = gCards.length === 3;
    let hStaggered = false;
    let gStaggered = false;

    const addExWithRes = (actor, baseAmt) => {
      const mult = 1 + (getResonanceDef(actor.resKey).stats?.exGain || 0);
      actor.ex = Math.min(100, actor.ex + Math.round(baseAmt * mult));
    };

    const applyDefSup = (actor, cards, isChain3) => {
      const sc = Number(actor.scalePct || 100) / 100;
      const resSt = getResonanceDef(actor.resKey).stats || {};
      cards.forEach((c, idx) => {
        if (c.type !== "defense" && c.type !== "support") return;
        const chainMult = (isChain3 && idx === 2) ? 1.25 : 1.0;
        if (c.shield > 0) {
          const sh = Math.round(c.shield * sc * (1 + (resSt.shield || 0)) * chainMult);
          actor.shield += sh;
          logs.push(`${c.icon} ${actor.name}『${c.name}』防壁 +${sh.toLocaleString()}`);
        }
        if (c.heal > 0) {
          const hl = Math.round(c.heal * sc * (1 + (resSt.heal || 0)) * chainMult);
          actor.hp = Math.min(actor.maxHp, actor.hp + hl);
          logs.push(`💚 ${actor.name}『${c.name}』HP +${hl.toLocaleString()}`);
        }
        if (c.buff > 0) {
          actor.nextAtkBuff = Number((actor.nextAtkBuff + c.buff * chainMult).toFixed(2));
          logs.push(`✨ ${actor.name}『${c.name}』次撃強化 +${Math.round(c.buff * chainMult * 100)}%`);
        }
        if (c.apGain > 0) actor.ap = Math.min(6, actor.ap + c.apGain);
        addExWithRes(actor, 14);
      });
    };

    const applyOffensive = (actor, target, cards, isChain3, phaseType, isStaggered) => {
      let brokeShield = false;
      const actorResSt = getResonanceDef(actor.resKey).stats || {};
      const matchup = getResonanceMatchup(actor.resKey, target.resKey);
      const matchupMult = matchup === "adv" ? 1.12 : (matchup === "dis" ? 0.92 : 1.0);

      cards.forEach((c, idx) => {
        if (c.type !== phaseType) return;
        const chainMult = (isChain3 && idx === 2) ? 1.25 : 1.0;
        const buffMult = 1 + Number(actor.nextAtkBuff || 0);
        actor.nextAtkBuff = 0;
        const staggerMult = isStaggered ? 0.65 : 1.0;
        const breakBonusMult = phaseType === "break" ? (1 + (actorResSt.breakBonus || 0)) : 1.0;

        const react = checkElementReaction(target.aura, c.element, target, actor);
        const defRed = 500 / (500 + target.def);
        let rawDmg = actor.atk * c.power * chainMult * buffMult * staggerMult * breakBonusMult * matchupMult * react.mult * defRed + react.bonusDmg;

        const softCap = target.maxHp * 0.34;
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
        addExWithRes(actor, phaseType === "break" ? 18 : 16);
        const advTag = matchup === "adv" ? "[有利]" : "";
        logs.push(`${c.icon} ${actor.name}『${c.name}』${isChain3 && idx === 2 ? "[3連!]" : ""}${advTag}${react.log} → ${finalDmg.toLocaleString()} DMG${shieldMsg}`);
      });
      return brokeShield;
    };

    const applyExUlt = (actor, target, ultCard = null, isChain3Third = false) => {
      const matchup = getResonanceMatchup(actor.resKey, target.resKey);
      const matchupMult = matchup === "adv" ? 1.12 : (matchup === "dis" ? 0.92 : 1.0);
      const chainMult = isChain3Third ? 1.15 : 1.0;
      const defRed = 500 / (500 + target.def * 0.7);
      let dmg = Math.round(actor.atk * 2.45 * matchupMult * chainMult * defRed);
      const cap = Math.round(target.maxHp * 0.42);
      if (dmg > cap) dmg = cap;
      const toShield = Math.min(target.shield, Math.round(dmg * 0.5));
      target.shield -= toShield;
      const hpDmg = Math.max(300, dmg - toShield);
      target.hp = Math.max(0, target.hp - hpDmg);
      logs.push(`🌟 【EX必殺】${actor.name}の全力解放！ → ${hpDmg.toLocaleString()} DMG！${ultCard?.name ? `（${ultCard.name}）` : ""}`);
    };

    applyDefSup(H, hCards, hChain3);
    applyDefSup(G, gCards, gChain3);
    if (applyOffensive(H, G, hCards, hChain3, "break", false)) gStaggered = true;
    if (applyOffensive(G, H, gCards, gChain3, "break", false)) hStaggered = true;
    applyOffensive(H, G, hCards, hChain3, "attack", hStaggered);
    applyOffensive(G, H, gCards, gChain3, "attack", gStaggered);

    hCards.forEach((c, idx) => {
      if (c.isUlt || c.type === "ult") applyExUlt(H, G, c, hChain3 && idx === 2);
    });
    gCards.forEach((c, idx) => {
      if (c.isUlt || c.type === "ult") applyExUlt(G, H, c, gChain3 && idx === 2);
    });
    if (hUseExLegacy) applyExUlt(H, G);
    if (gUseExLegacy) applyExUlt(G, H);

    if (hChain3) addExWithRes(H, 15);
    if (gChain3) addExWithRes(G, 15);

    let phase = "select";
    let winnerUid = "";
    if (H.hp <= 0 || G.hp <= 0) {
      phase = "finished";
      if (H.hp > G.hp) winnerUid = H.uid;
      else if (G.hp > H.hp) winnerUid = G.uid;
      else winnerUid = room.hostUid;
      logs.push(`🏆 決着！ ${winnerUid === H.uid ? H.name : G.name} の勝利！`);
    } else {
      [H, G].forEach(f => {
        f.shield = Math.round(f.shield * 0.7);
        const apAdd = f.frozen ? 3 : 4;
        f.frozen = false;
        f.ap = Math.min(6, f.ap + apAdd);
        drawCardsToFive(f, rng);
        grantExCardIfReady(f);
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
  // PART 6: 🌐 ランク戦 / ルーム戦 / フレンド招待 / AI模擬戦
  // =========================================================
    async function startRankMatchmaking() {
    if (!ensureLoadoutReadyOrWarn()) return;
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid) { showToast?.("オンライン接続設定を確認してください"); return; }

    stopMatchmaking(false);
    isMatching = true;
    matchmakingStartedAt = Date.now();
    renderPvpPageIfVisible();

    const myRec = getMyPvpRecord();
    const myDeck = compileNormalizedPvpDeck("standard");

    const createRankRoomWithPeer = async (peer) => {
      const roomId = `rank_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const peerPower = Math.max(100, Number(peer.partyPower || 1000));
      const peerDeck = toSafeArray(peer.deck);

      const hostState = createInitialFighterState(myRec, peerPower, "standard", myDeck, `${roomId}_H`);
      const guestState = createInitialFighterState({
        uid: peer.uid, name: peer.name, title: peer.title || "", rp: Number(peer.rp || 1000),
        leadCharId: peer.leadCharId || "lunaria",
        partyIds: toSafeArray(peer.partyIds).length ? toSafeArray(peer.partyIds) : [peer.leadCharId || "lunaria"],
        resKey: peer.resKey || "neutral", partyPower: peerPower
      }, myRec.partyPower, "standard", peerDeck.length === 24 ? peerDeck : myDeck, `${roomId}_G`);

      const hRes = getResonanceDef(hostState.resKey);
      const gRes = getResonanceDef(guestState.resKey);
      const roomObj = normalizeRoomData({
        roomId, mode: "rank", ruleMode: "standard",
        hostUid: myUid, guestUid: peer.uid,
        hostRp: myRec.rp, guestRp: Number(peer.rp || 1000),
        phase: "select", turn: 1, turnStartedAt: Date.now(),
        hostState, guestState,
        lastTurnLogs: [`⚔️ マッチング成立！ ${hRes.icon}${hRes.name} vs ${gRes.icon}${gRes.name}（補正 ${hostState.scalePct}% vs ${guestState.scalePct}%）`],
        createdAt: Date.now()
      });

      await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(roomObj)
      });
      await fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(peer.uid)}.json`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ matchedRoomId: roomId })
      });

      stopMatchmaking(true);
      enterOnlineRoom(roomId, "host", roomObj);
    };

    try {
      const qRes = await fetch(`${baseUrl}/pvpQueue.json?t=${Date.now()}`, { cache: "no-store" });
      const qData = (qRes.ok ? await qRes.json() : null) || {};
      const now = Date.now();
      const candidates = Object.values(qData).filter(q =>
        q && q.uid && String(q.uid) !== myUid && !q.matchedRoomId && (now - Number(q.heartbeat || 0)) < 25000
      );

      if (candidates.length > 0) {
        candidates.sort((a, b) => Math.abs(Number(a.rp || 1000) - myRec.rp) - Math.abs(Number(b.rp || 1000) - myRec.rp));
        await createRankRoomWithPeer(candidates[0]);
        return;
      }

      const myQueueEntry = {
        uid: myUid, name: myRec.name, title: myRec.title, rp: myRec.rp,
        partyPower: myRec.partyPower, resKey: myRec.resKey, leadCharId: myRec.leadCharId,
        partyIds: myRec.partyIds, deck: myDeck, heartbeat: Date.now(), matchedRoomId: ""
      };
      await fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(myUid)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(myQueueEntry)
      });

      let pollBusy = false;
      matchmakingTimer = setInterval(async () => {
        if (!isMatching || pollBusy) return;
        pollBusy = true;
        try {
          // 1. キュー全体を再確認（自分がマッチ済みか＆同時待機相手がいるか）
          const allRes = await fetch(`${baseUrl}/pvpQueue.json?t=${Date.now()}`, { cache: "no-store" });
          const allData = (allRes.ok ? await allRes.json() : null) || {};
          const curEntry = allData[myUid];

          if (curEntry && curEntry.matchedRoomId) {
            const matchedId = curEntry.matchedRoomId;
            stopMatchmaking(true);
            const rRes = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(matchedId)}.json?t=${Date.now()}`, { cache: "no-store" });
            const rData = normalizeRoomData(rRes.ok ? await rRes.json() : null);
            if (rData && rData.roomId) enterOnlineRoom(matchedId, "guest", rData);
            return;
          }

          // 2. 同時待機している相手を再検索（衝突防止のためUIDが小さい側だけがルーム作成）
          const nowTs = Date.now();
          const peers = Object.values(allData).filter(q =>
            q && q.uid && String(q.uid) !== myUid && !q.matchedRoomId && (nowTs - Number(q.heartbeat || 0)) < 25000
          );
          if (peers.length > 0) {
            peers.sort((a, b) => Math.abs(Number(a.rp || 1000) - myRec.rp) - Math.abs(Number(b.rp || 1000) - myRec.rp));
            const target = peers[0];
            if (String(myUid) < String(target.uid)) {
              await createRankRoomWithPeer(target);
              return;
            }
          }

          // 3. ハートビート更新＆待機秒数のみ軽く反映
          await fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(myUid)}.json`, {
            method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ heartbeat: Date.now() })
          });
          renderPvpPageIfVisible();
        } catch (_) {
        } finally {
          pollBusy = false;
        }
      }, 2000);
    } catch (_) {
      stopMatchmaking(true);
      showToast?.("⚠️ マッチング通信に失敗しました");
    }
  }


  async function stopMatchmaking(deleteQueue = true) {
    isMatching = false;
    if (matchmakingTimer) { clearInterval(matchmakingTimer); matchmakingTimer = null; }
    if (deleteQueue) {
      const baseUrl = getFirebaseBaseUrl();
      const myUid = getOrCreateUid();
      if (baseUrl && myUid) fetch(`${baseUrl}/pvpQueue/${encodeURIComponent(myUid)}.json`, { method: "DELETE" }).catch(() => {});
    }
    renderPvpPageIfVisible();
  }

  async function createCustomRoom(ruleMode = roomRuleChoice, autoInviteUid = null, autoInviteName = "") {
    if (!ensureLoadoutReadyOrWarn()) return null;
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    if (!baseUrl || !myUid) { showToast?.("オンライン接続設定を確認してください"); return null; }

    const code = String(Math.floor(10000 + Math.random() * 90000));
    const roomId = `room_${code}`;
    const myRec = getMyPvpRecord();
    const myDeck = compileNormalizedPvpDeck(ruleMode);
    const hostState = createInitialFighterState(myRec, myRec.partyPower, ruleMode, myDeck, `${roomId}_H`);

    const roomObj = {
      roomId, roomCode: code, mode: "room", ruleMode,
      hostUid: myUid, guestUid: "", hostRp: myRec.rp, guestRp: 1000,
      phase: "waiting", turn: 1, turnStartedAt: Date.now(),
      hostState, guestState: null,
      lastTurnLogs: [`🏠 ルーム【${code}】を作成しました（全員24枚固定）。相手の入室を待っています…`],
      createdAt: Date.now()
    };

    try {
      const res = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(roomObj) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (autoInviteUid) await sendPvpInviteToFriend(autoInviteUid, autoInviteName, roomId, code, ruleMode);
      enterOnlineRoom(roomId, "host", roomObj);
      return roomId;
    } catch (_) {
      showToast?.("⚠️ ルーム作成に失敗しました");
      return null;
    }
  }

  async function joinCustomRoomByCode(codeOrRoomId) {
    if (!ensureLoadoutReadyOrWarn()) return;
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    const raw = String(codeOrRoomId || "").trim();
    if (!baseUrl || !myUid || !raw) { showToast?.("ルームIDを入力してください"); return; }
    const roomId = raw.startsWith("room_") ? raw : `room_${raw}`;

    try {
      const res = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json?t=${Date.now()}`, { cache: "no-store" });
      const room = normalizeRoomData(res.ok ? await res.json() : null);
      if (!room || !room.roomId) { showToast?.("そのルームIDは見つかりませんでした"); return; }
      if (room.phase !== "waiting" || (room.guestUid && room.guestUid !== myUid)) { showToast?.("このルームはすでに対戦中または満員です"); return; }
      if (room.hostUid === myUid) { enterOnlineRoom(roomId, "host", room); return; }

      const rule = room.ruleMode || "standard";
      const myRec = getMyPvpRecord();
      const myDeck = compileNormalizedPvpDeck(rule);
      const hostPower = Math.max(100, Number(room.hostState?.partyPower || 1000));

      const updatedHostState = applyScaleAndResonanceToFighter(
        JSON.parse(JSON.stringify(room.hostState)),
        calcRelativePowerScale(hostPower, myRec.partyPower, rule)
      );
      const guestState = createInitialFighterState(myRec, hostPower, rule, myDeck, `${roomId}_G`);
      const hRes = getResonanceDef(updatedHostState.resKey);
      const gRes = getResonanceDef(guestState.resKey);

      const patchData = {
        guestUid: myUid,
        guestRp: myRec.rp,
        hostState: updatedHostState,
        guestState,
        phase: "select",
        turn: 1,
        turnStartedAt: Date.now(),
        lastTurnLogs: [`⚔️ ${myRec.name} 入室！ ${hRes.icon}${hRes.name} vs ${gRes.icon}${gRes.name}（補正 ${updatedHostState.scalePct}% vs ${guestState.scalePct}%）`]
      };

      await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(roomId)}.json`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patchData) });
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
    const payload = { inviteId, fromUid: myUid, fromName: getPlayerName(), roomId, roomCode: roomCode || roomId.replace(/^room_/, ""), ruleMode: ruleMode || "standard", createdAt: Date.now() };
    try {
      await fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(targetUid)}/${encodeURIComponent(inviteId)}.json`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      playSfx?.("gift");
      showToast?.(`📨 ${targetName || "フレンド"} へ対戦招待を送りました！`);
    } catch (_) {
      showToast?.("⚠️ 招待の送信に失敗しました");
    }
  }

  async function acceptPvpInvite(inviteId) {
    const inv = incomingInvites[inviteId];
    if (!inv || !ensureLoadoutReadyOrWarn()) return;
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    delete incomingInvites[inviteId];
    if (baseUrl && myUid) fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}/${encodeURIComponent(inviteId)}.json`, { method: "DELETE" }).catch(() => {});
    refreshSocialDots();
    await joinCustomRoomByCode(inv.roomId);
  }

  async function dismissPvpInvite(inviteId) {
    const baseUrl = getFirebaseBaseUrl();
    const myUid = getOrCreateUid();
    delete incomingInvites[inviteId];
    if (baseUrl && myUid) fetch(`${baseUrl}/pvpInvites/${encodeURIComponent(myUid)}/${encodeURIComponent(inviteId)}.json`, { method: "DELETE" }).catch(() => {});
    refreshSocialDots();
    renderPvpPageIfVisible();
  }

  function startAiPracticeMatch() {
    if (!ensureLoadoutReadyOrWarn()) return;
    const myRec = getMyPvpRecord();
    const myDeck = compileNormalizedPvpDeck(roomRuleChoice);
    const roomId = `ai_${Date.now().toString(36)}`;

    const aiResPool = ["fire", "ice", "wind", "earth", "bolt", "water", "rainbow"];
    const aiResKey = aiResPool[Math.floor(Math.random() * aiResPool.length)];
    const charIds = Object.keys(window.MF_DATA?.CHARACTERS || {});
    const aiLeadId = charIds[Math.floor(Math.random() * Math.max(1, charIds.length))] || "lunaria";

    const hostState = createInitialFighterState(myRec, myRec.partyPower, roomRuleChoice, myDeck, `${roomId}_H`);
    const guestState = createInitialFighterState({
      uid: "ai_rival", name: "仮想教官・アークAI", title: "戦術シミュレーター",
      rp: myRec.rp, leadCharId: aiLeadId, partyIds: [aiLeadId], resKey: aiResKey, partyPower: myRec.partyPower
    }, myRec.partyPower, roomRuleChoice, myDeck, `${roomId}_G`);

    const hRes = getResonanceDef(hostState.resKey);
    const gRes = getResonanceDef(guestState.resKey);

    localAiMatch = {
      roomId, mode: "practice", ruleMode: roomRuleChoice,
      hostUid: myRec.uid, guestUid: "ai_rival",
      hostRp: myRec.rp, guestRp: myRec.rp,
      phase: "select", turn: 1, turnStartedAt: Date.now(),
      hostState, guestState,
      lastTurnLogs: [`🤖 模擬戦開始！ ${hRes.icon}${hRes.name} vs ${gRes.icon}${gRes.name}`]
    };
    activeRoomId = roomId;
    activeRole = "ai_local";
    activeRoomData = localAiMatch;
    selectedQueueIndices = [];
    useExThisTurn = false;
    hasSubmittedTurn = -1;
    PvpBgmEngine.start();
    renderPvpPageIfVisible();
    triggerPvpVsIntro(localAiMatch);
  }

    function enterOnlineRoom(roomId, role, initialRoomData) {
    leaveActiveRoom(false);
    activeRoomId = roomId;
    activeRole = role;
    activeRoomData = normalizeRoomData(initialRoomData);
    selectedQueueIndices = [];
    useExThisTurn = false;
    hasSubmittedTurn = -1;
    matchResultRecordedRoomId = null;

    renderPvpPageIfVisible();
    if (activeRoomData.phase === "select") {
      PvpBgmEngine.start();
      triggerPvpVsIntro(activeRoomData);
    } else {
      playSfx?.("switch");
    }

    const baseUrl = getFirebaseBaseUrl();
    roomPollTimer = setInterval(async () => {
      if (!activeRoomId || activeRole === "ai_local" || !baseUrl) return;
      try {
        const res = await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}.json?t=${Date.now()}`, { cache: "no-store" });
        if (!res.ok) return;
        const room = normalizeRoomData(await res.json());
        if (!room) return;

        const prevTurn = activeRoomData?.turn || 0;
        const prevPhase = activeRoomData?.phase || "";
        const prevSig = getRoomRenderSig(activeRoomData, activeRole);
        activeRoomData = room;

        if (prevPhase === "waiting" && room.phase === "select") {
          PvpBgmEngine.start();
          triggerPvpVsIntro(room);
        }

        let needRender = getRoomRenderSig(room, activeRole) !== prevSig;

        if (room.turn !== prevTurn || room.phase !== prevPhase) {
          selectedQueueIndices = [];
          useExThisTurn = false;
          hasSubmittedTurn = -1;
          needRender = true;
          if (room.phase === "finished") {
            PvpBgmEngine.stop(true);
            handleFinishedOnlineMatch(room);
          }
        }

        if (activeRole === "host" && room.phase === "select" && !isResolvingTurn) {
          const tKey = `t${room.turn}`;
          const m = room.moves?.[tKey];
          const elapsedSec = (Date.now() - Number(room.turnStartedAt || 0)) / 1000;
          const bothReady = !!(m && m.host && m.guest);
          const timedOut = elapsedSec >= TURN_LIMIT_SEC && (m?.host || m?.guest);

          if (bothReady || timedOut) {
            isResolvingTurn = true;
            try {
              const resolved = normalizeRoomData(
                resolveSimultaneousTurn(room, m?.host || { indices: [] }, m?.guest || { indices: [] })
              );
              await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}.json`, {
                method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(resolved)
              });
              activeRoomData = normalizeRoomData({ ...room, ...resolved });
              selectedQueueIndices = [];
              useExThisTurn = false;
              hasSubmittedTurn = -1;
              needRender = true;
              if (resolved.phase === "finished") {
                PvpBgmEngine.stop(true);
                handleFinishedOnlineMatch(activeRoomData);
              }
            } finally {
              isResolvingTurn = false;
            }
          }
        }

        if (needRender) {
          renderPvpPageIfVisible();
        } else if (room.phase === "select") {
          // 変化がない間は残り秒数だけ更新して手札タップを邪魔しない
          const secEl = document.getElementById("pvp-turn-sec-tag");
          if (secEl) {
            const secLeft = Math.max(0, TURN_LIMIT_SEC - Math.floor((Date.now() - Number(room.turnStartedAt || Date.now())) / 1000));
            secEl.textContent = `残${secLeft}s`;
          }
        }
      } catch (_) {}
    }, 1200);
  }


  function leaveActiveRoom(goLobby = true) {
    closePvpVsIntro();
    PvpBgmEngine.stop(true);
    if (roomPollTimer) { clearInterval(roomPollTimer); roomPollTimer = null; }
    activeRoomId = null;
    activeRole = null;
    activeRoomData = null;
    localAiMatch = null;
    selectedQueueIndices = [];
    useExThisTurn = false;
    hasSubmittedTurn = -1;
    shownIntroRoomId = null;
    if (goLobby) renderPvpPageIfVisible();
  }

  async function submitPvpTurnAction() {
    if (!activeRoomData || activeRoomData.phase !== "select") return;
    if (hasSubmittedTurn === activeRoomData.turn) return;

    const myMove = { indices: [...selectedQueueIndices], useEx: useExThisTurn, submittedAt: Date.now() };
    playSfx?.("tap");

    if (activeRole === "ai_local") {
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
        if (item.cost <= apLeft) { aiIdxs.push(item.idx); apLeft -= item.cost; }
      }
      const aiMove = { indices: aiIdxs, useEx: ai.ex >= 100 };
      const resolved = resolveSimultaneousTurn(activeRoomData, myMove, aiMove);
      localAiMatch = { ...activeRoomData, ...resolved };
      activeRoomData = localAiMatch;
      selectedQueueIndices = [];
      useExThisTurn = false;
      if (resolved.phase === "finished") {
        PvpBgmEngine.stop(true);
        playSfx?.(resolved.winnerUid === getOrCreateUid() ? "win" : "lose");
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
    if (!activeRoomData || activeRoomData.phase === "finished") { leaveActiveRoom(true); return; }
    if (!confirm("この対戦から降参しますか？")) return;
    if (activeRole === "ai_local") { leaveActiveRoom(true); return; }

    PvpBgmEngine.stop(true);
    const baseUrl = getFirebaseBaseUrl();
    const winnerUid = activeRole === "host" ? activeRoomData.guestUid : activeRoomData.hostUid;
    if (baseUrl && activeRoomId && winnerUid) {
      const patch = { phase: "finished", winnerUid, lastTurnLogs: [`🏳️ ${getPlayerName()} が降参しました。`] };
      await fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}.json`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }).catch(() => {});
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
    playSfx?.(isWin ? "win" : "lose");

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

      showToast?.(isWin ? `🏆 ランク戦勝利！ RP +${delta}（現在 ${sc.rp}）／ 💎+20` : `⚔️ ランク戦終了 RP ${delta}（現在 ${sc.rp}）`);
      submitPvpRanking(true);
      publishMyProfile(true);
    } else if (room.mode === "room") {
      showToast?.(isWin ? "🏆 ルーム戦勝利！" : "⚔️ ルーム戦終了！");
    }
  }

  // =========================================================
  // PART 7: 🏆 オンライン対戦ランキング通信
  // =========================================================
  async function fetchPvpRankingList(seasonId = getCurrentSeasonId(), silent = false) {
    const baseUrl = getFirebaseBaseUrl();
    const myRec = getMyPvpRecord();
    if (!baseUrl) { pvpRankCache = [myRec]; return pvpRankCache; }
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
            .sort().reverse()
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
    if (!baseUrl || !rec.uid) { if (!silent) showToast?.("オンライン接続設定を確認してください"); return false; }
    try {
      const res = await fetch(`${baseUrl}/pvpRanking/${encodeURIComponent(sid)}/${encodeURIComponent(rec.uid)}.json`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rec)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      publishMyProfile(true);
      if (!silent) { playSfx?.("gift"); showToast?.("🏆 オンライン対戦ランキングへ登録・更新しました！"); }
      await fetchPvpRankingList(sid, true);
      window.MF_RANKING_HUB?.renderIfVisible?.();
      return true;
    } catch (_) {
      if (!silent) showToast?.("⚠️ 登録に失敗しました");
      return false;
    }
  }

  function markPvpRankingSeen() {
    pvpRankUnread = false;
    if (pvpRankLatestSig !== "") localStorage.setItem(LS_PVP_SEEN_PREFIX + getCurrentSeasonId(), pvpRankLatestSig);
    window.MF_RANKING_HUB?.refreshDots?.();
  }

  // =========================================================
  // PART 8: 🖥️ ソロ統一バトル画面 ＆ アリーナロビー描画
  // =========================================================
  function findNativeArenaView() {
    return (
      document.getElementById("view-arena") ||
      Array.from(document.querySelectorAll("[id^='view-']")).find(el => el.id !== "view-online-pvp" && /arena/i.test(el.id)) ||
      null
    );
  }

  function ensurePvpPageView() {
    const arenaView = findNativeArenaView();
    if (arenaView) {
      Array.from(arenaView.children).forEach(ch => {
        if (ch.id !== "mf-online-pvp-container") ch.style.display = "none";
      });
      let box = document.getElementById("mf-online-pvp-container");
      if (!box) {
        box = document.createElement("div");
        box.id = "mf-online-pvp-container";
        arenaView.appendChild(box);
      }
      return box;
    }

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
    ensurePvpBattleArenaStyle();
    const room = normalizeRoomData(activeRoomData);
    const myUid = getOrCreateUid();
    const isHost = activeRole === "host" || activeRole === "ai_local";
    const me = isHost ? room.hostState : room.guestState;
    const foe = isHost ? room.guestState : room.hostState;

    // ルーム待機画面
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
              ルール：<strong>全員24枚固定 ／ ${room.ruleMode === "flat" ? "完全フラット(100%均一)" : "標準(戦力差50%〜150%)"}</strong>
            </div>
            <button class="btn-xs btn-primary" style="padding:6px 14px;" onclick="pvpCopyRoomCode('${escAttr(room.roomCode || room.roomId)}')">📋 ルームIDをコピー</button>
          </div>
          <div style="font-size:12px; font-weight:900; margin-bottom:6px;">📨 フレンドをこの部屋へ直接招待</div>
          ${friendList.length > 0 ? friendList.map(f => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 9px; margin-bottom:5px; border-radius:9px; border:1px solid var(--border); background:var(--surface-sub);">
              <strong style="font-size:12px;">${esc(f.name || "フレンド")}</strong>
              <button class="btn-xs btn-accent2" style="padding:5px 10px;" onclick="pvpSendInviteForCurrentRoom('${escAttr(f.uid)}', '${escAttr(f.name)}')">📨 招待を送る</button>
            </div>
          `).join("") : `<div style="font-size:11px; color:var(--muted); padding:8px 0;">フレンドを追加すると、ここからワンタップで招待できます。</div>`}
        </div>
      `;
      return;
    }

    // --- ソロ統一デザイン バトル画面本体 ---
    const myHpPct = Math.max(0, Math.min(100, Math.round((me.hp / Math.max(1, me.maxHp)) * 100)));
    const foeHpPct = Math.max(0, Math.min(100, Math.round((foe.hp / Math.max(1, foe.maxHp)) * 100)));
    const foeShieldPct = Math.max(0, Math.min(100, Math.round((Number(foe.shield || 0) / Math.max(1, foe.maxHp * 0.4)) * 100)));

    const myRes = getResonanceDef(me.resKey);
    const foeRes = getResonanceDef(foe.resKey);
    const foeTier = getPvpRankTier(foe.rp ?? 1000);
    const matchup = getResonanceMatchup(me.resKey, foe.resKey);

    let usedAp = 0;
    selectedQueueIndices.forEach(i => { if (me.hand[i]) usedAp += me.hand[i].cost; });
    const remAp = Math.max(0, me.ap - usedAp);

    const waitingOpp = hasSubmittedTurn === room.turn && room.phase === "select";
    const secLeft = Math.max(0, TURN_LIMIT_SEC - Math.floor((Date.now() - Number(room.turnStartedAt || Date.now())) / 1000));
    const bgmMuted = PvpBgmEngine.isMuted();
    const oppSubmitted = !!(room.moves?.[`t${room.turn}`]?.[isHost ? "guest" : "host"]);

    const foeLeadImg = resolveCharImgUrl(foe.leadCharId || "lunaria");
    const foeAuraMeta = foe.aura ? ELEM_META[foe.aura] : null;
    const myAuraMeta = me.aura ? ELEM_META[me.aura] : null;

    const modeTag = room.mode === "rank" ? "ランク戦" : (room.mode === "practice" ? "模擬戦" : "ルーム戦");

    // ソロの「攻撃予兆」枠と同位置に戦況・共鳴相性バナーを表示
    const bannerTitle = matchup === "adv"
      ? `⚡ 共鳴相性 有利！【${myRes.icon}${myRes.name} ＞ ${foeRes.icon}${foeRes.name}】`
      : (matchup === "dis"
          ? `⚠️ 共鳴相性 不利【${myRes.icon}${myRes.name} ＜ ${foeRes.icon}${foeRes.name}】`
          : `⚔️ 共鳴相性 互角【${myRes.icon}${myRes.name} vs ${foeRes.icon}${foeRes.name}】`);
    const bannerSub = room.phase === "finished"
      ? "対戦終了！勝敗が確定しました。"
      : (waitingOpp
          ? "行動を確定しました。相手の決定を待っています……"
          : (oppSubmitted
              ? "🔥 相手はすでに行動を確定済み！読み切ってチェインを決めろ！"
              : (foe.shield > 0
                  ? `相手は防壁(${foe.shield.toLocaleString()})を展開中！【💥崩し】で粉砕して体勢を崩せ！`
                  : "同時選択バトル！防御→崩し→攻撃の順で解決・3枚出し切りで3枚目＋25%！")));

    // プレイマットの 1st / 2nd / 3rd スロット
    const slotLabels = ["1st", "2nd", "3rd"];
    const slotsHtml = slotLabels.map((lbl, sIdx) => {
      const handIdx = selectedQueueIndices[sIdx];
      const card = handIdx != null ? me.hand[handIdx] : null;
      if (!card) {
        return `
          <div class="pvp-slot-box">
            <div style="font-size:11px; font-weight:900; color:#facc15;">${lbl}</div>
            <div style="font-size:9.5px; color:#94a3b8;">空き枠</div>
          </div>
        `;
      }
      const em = ELEM_META[card.element] || ELEM_META.fire;
      return `
        <div class="pvp-slot-box filled" onclick="pvpRemoveQueueAt(${sIdx})" title="タップで外す">
          <div style="font-size:9px; font-weight:900; color:#fde047;">${lbl} ${em.icon}</div>
          <div style="font-size:15px; line-height:1.1; margin:1px 0;">${card.icon}</div>
          <div style="font-size:9px; font-weight:900; color:#fff; width:100%; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(card.name)}</div>
        </div>
      `;
    }).join("");

    // AP シアン発光ドット
    const totalDots = Math.max(me.ap, 4);
    let apDotsHtml = "";
    for (let i = 0; i < totalDots; i++) {
      apDotsHtml += `<span class="pvp-ap-dot ${i < remAp ? "" : "spent"}"></span>`;
    }

    // バトルログ
    const logsHtml = (room.lastTurnLogs || []).slice(-14).map(l => `<div style="margin-bottom:2px;">${esc(l)}</div>`).join("");
        // 手札カード（ソロの縦長TCGカードスタイル＋EX必殺カード対応）
    const typeLabelText = t => t === "ult" ? "🌟EX必殺" : t === "break" ? "💥崩し" : t === "defense" ? "🛡️防御" : t === "support" ? "💚支援" : "⚔️攻撃";
    const handCardsHtml = me.hand.map((c, idx) => {
      const order = selectedQueueIndices.indexOf(idx);
      const isSel = order >= 0;
      const isUltCard = !!(c.isUlt || c.type === "ult");
      const canPick = isSel || (selectedQueueIndices.length < 3 && Number(c.cost || 0) <= remAp);
      const em = ELEM_META[c.element] || ELEM_META.fire;
      const isUr = isUltCard || String(c.rarity || "").toUpperCase() === "UR";
      const rarLower = String(c.rarity || "").toLowerCase();
      const rarBadge = isUltCard
        ? `<span class="pvp-tcg-rar ur" style="background:linear-gradient(90deg,#f59e0b,#ec4899); color:#fff;">EX</span>`
        : (["ur", "ssr", "sr", "r"].includes(rarLower) ? `<span class="pvp-tcg-rar ${rarLower}">${c.rarity}</span>` : "");

      let artHtml = "";
      if (c.charId) {
        const imgUrl = resolveCharImgUrl(c.charId);
        artHtml = `
          <img src="${escAttr(imgUrl)}" alt="" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div style="display:none; font-size:30px; align-items:center; justify-content:center; width:100%; height:100%;">${c.icon}</div>
        `;
      } else {
        artHtml = `<div style="font-size:32px; filter:drop-shadow(0 0 8px rgba(255,255,255,0.35));">${c.icon}</div>`;
      }

      const summaryTxt = c.summary || (c.power ? `${em.name}${Math.round(c.power * 100)}%` : (c.shield ? `防壁+${c.shield}` : (c.heal ? `回復+${c.heal}` : "")));
      const ultCardStyle = isUltCard ? `style="border-color:#fde047; background:linear-gradient(180deg, rgba(124,58,237,0.45), rgba(245,158,11,0.35)); box-shadow:0 0 12px rgba(250,204,21,0.55);"` : "";

      return `
        <div class="pvp-tcg-card type-${c.type} ${isUr ? "is-ur" : ""} ${isSel ? "is-selected" : ""} ${(!canPick && !isSel) || waitingOpp ? "is-dim" : ""}" ${ultCardStyle} onclick="pvpToggleHandCard(${idx})">
          ${isSel ? `<span style="position:absolute; top:-7px; left:50%; transform:translateX(-50%); background:#fde047; color:#111; border-radius:999px; font-size:9.5px; font-weight:900; padding:1px 8px; z-index:5; box-shadow:0 2px 6px rgba(0,0,0,0.45);">${slotLabels[order] || `${order + 1}`}</span>` : ""}
          <div style="display:flex; align-items:center; justify-content:space-between; gap:3px;">
            <span style="font-size:10px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(c.name)}</span>
            <span class="pvp-tcg-cost" ${isUltCard ? `style="background:#fde047; color:#111;"` : ""}>${Number(c.cost || 0)}</span>
          </div>

          <div class="pvp-tcg-art">
            ${rarBadge}
            ${artHtml}
            <span style="position:absolute; right:3px; bottom:2px; font-size:12px; text-shadow:0 1px 4px #000;">${em.icon}</span>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; font-size:9px; font-weight:900; margin-bottom:2px;">
            <span style="color:${isUltCard ? "#fde047" : "#93c5fd"};">${typeLabelText(c.type)}</span>
            <span style="color:#facc15; max-width:54px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(c.owner || "")}</span>
          </div>

          <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:3px;">
            <div style="font-size:9px; line-height:1.25; color:#fde68a; font-weight:800; flex:1; min-width:0; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">
              ${esc(summaryTxt)}
            </div>
            <button class="pvp-tcg-help" onclick="event.stopPropagation(); pvpInspectBattleHandCard(${idx})">?</button>
          </div>
        </div>
      `;
    }).join("");


    view.innerHTML = `
      <div class="pvp-arena-shell">
        <!-- 1. 最上部ヘッダー（TURN ＋ 相手名 ＋ BGM / 降参） -->
        <div class="pvp-arena-top">
          <div style="display:flex; align-items:center; gap:6px; min-width:0; flex:1;">
            <span class="pvp-turn-pill">TURN ${room.turn}</span>
            <div style="font-size:12.5px; font-weight:900; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              [${modeTag}] ${esc(foe.name)}
            </div>
          </div>
          <div style="display:flex; gap:4px; align-items:center; flex-shrink:0;">
          ${room.phase === "select" && activeRole !== "ai_local" ? `<span id="pvp-turn-sec-tag" class="tag" style="background:#1e293b; color:#fde047; border:1px solid #facc15; font-size:9.5px;">残${secLeft}s</span>` : ""}
            <button class="pvp-top-btn" onclick="pvpToggleBattleBgm()">${bgmMuted ? "🔇" : "🔊"}</button>
            <button class="pvp-top-btn" onclick="pvpOpenFieldInspector()">👁️ 戦況</button>
            <button class="pvp-top-btn" onclick="pvpSurrenderMatch()">${room.phase === "finished" ? "戻る" : "降参"}</button>
          </div>
        </div>

        <!-- 相手付着元素＆ランク帯 -->
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:10.5px; margin-bottom:4px;">
          <span style="color:#93c5fd; font-weight:900;">
            ${foeAuraMeta ? `${foeAuraMeta.icon}${foeAuraMeta.name}付着` : `${foeTier.icon} ${foeTier.name} (RP ${Number(foe.rp || 1000)})`}
          </span>
          <span style="color:#cbd5e1; font-size:10px;">戦力補正 <strong style="color:#fde047;">${Number(foe.scalePct || 100)}%</strong> ／ 山札 ${foe.deck.length}枚</span>
        </div>

        <!-- 2. ハザード枠付き 相手ステージ -->
        <div class="pvp-stage-box">
          <div class="pvp-hazard-bar"></div>
          <div class="pvp-stage-inner">
            <div class="pvp-foe-portrait">
              <img src="${escAttr(foeLeadImg)}" alt="" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';" />
              <span style="display:none; font-size:48px;">⚔️</span>
            </div>
            <div style="position:absolute; top:7px; right:8px; padding:2px 8px; border-radius:999px; background:rgba(15,23,42,0.85); border:1px solid ${foeRes.color}; font-size:10px; font-weight:900; color:#fff;">
              ${foeRes.icon} ${foeRes.name}
            </div>
            <div style="position:absolute; bottom:7px; left:8px; padding:2px 8px; border-radius:999px; background:rgba(15,23,42,0.85); border:1px solid #facc15; font-size:9.5px; font-weight:900; color:#fde047;">
              🌟相手EX ${foe.ex}%
            </div>
          </div>
        </div>

        <!-- 3. 相手HPバー ＆ 相手防壁ゲージ -->
        <div style="display:grid; grid-template-columns:1.7fr 1fr; gap:8px; margin-bottom:6px;">
          <div>
            <div style="font-size:11px; font-weight:900; margin-bottom:3px;">
              HP ${foe.hp.toLocaleString()} / ${foe.maxHp.toLocaleString()}
            </div>
            <div class="pvp-hp-bar-track">
              <div class="pvp-hp-bar-foe" style="width:${foeHpPct}%;"></div>
            </div>
          </div>
          <div>
            <div style="font-size:10.5px; font-weight:900; text-align:right; color:#7dd3fc; margin-bottom:3px;">
              🛡️防壁 ${foe.shield.toLocaleString()}
            </div>
            <div class="pvp-hp-bar-track">
              <div class="pvp-shield-bar-fill" style="width:${foeShieldPct}%;"></div>
            </div>
          </div>
        </div>

        <!-- 相手情報チップ -->
        <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:7px;">
          <span class="pvp-foe-chip">${foeRes.icon} ${foeRes.name}</span>
          <span class="pvp-foe-chip">⚔️ 24枚固定戦</span>
          ${foe.frozen ? `<span class="pvp-foe-chip" style="border-color:#38bdf8; color:#7dd3fc;">❄️ 凍結中</span>` : ""}
        </div>

        <!-- 4. 戦況・共鳴相性バナー（ソロのピンク予兆枠と同位置） -->
        <div class="pvp-status-banner">
          <div style="font-size:11.5px; font-weight:900; color:#f9a8d4; margin-bottom:2px;">${bannerTitle}</div>
          <div style="font-size:10.5px; color:#f1f5f9;">${bannerSub}</div>
        </div>

        <!-- 5. プレイマット（山札 ／ 1st・2nd・3rd ／ 捨て札） -->
        <div class="pvp-playmat-row">
          <div class="pvp-pile-box">
            <div style="font-size:9.5px; color:#cbd5e1; font-weight:800;">山札</div>
            <div style="font-size:15px; font-weight:900; color:#facc15; line-height:1.1;">${me.deck.length}</div>
            <div style="font-size:9px; color:#94a3b8;">枚</div>
          </div>
          ${slotsHtml}
          <div class="pvp-pile-box">
            <div style="font-size:9.5px; color:#cbd5e1; font-weight:800;">捨て札</div>
            <div style="font-size:15px; font-weight:900; color:#facc15; line-height:1.1;">${me.discard.length}</div>
            <div style="font-size:9px; color:#94a3b8;">枚</div>
          </div>
        </div>

        <div class="pvp-guide-strip">
          ${selectedQueueIndices.length === 3
            ? "🔥 3連チェイン準備完了！（3枚目威力+25% ＆ EX+15%加速）"
            : "👆 下の手札をタップで配置（最大3枚・配置枠タップで解除）"}
        </div>

        <!-- 6. バトルログ -->
        <div class="pvp-log-box">${logsHtml}</div>

        ${room.phase === "finished" ? `
          <div style="padding:14px; border-radius:12px; border:2px solid #facc15; background:linear-gradient(150deg, rgba(124,58,237,0.32), rgba(15,23,42,0.94)); text-align:center; margin-bottom:6px;">
            <div style="font-size:21px; font-weight:900; color:#fde047; margin-bottom:4px;">
              ${String(room.winnerUid) === String(myUid) ? "🏆 VICTORY！！" : "⚔️ DEFEAT…"}
            </div>
            <div style="font-size:12px; color:#e2e8f0; margin-bottom:10px;">
              ${String(room.winnerUid) === String(myUid) ? `${esc(me.name)} の勝利！` : `${esc(foe.name)} の勝利`}
            </div>
            <button class="pvp-commit-btn" style="width:100%;" onclick="pvpLeaveRoom()">
              オンライン対戦ロビーへ戻る
            </button>
          </div>
        ` : `
          <!-- 7. EX必殺予約（EX100%時）＆ 決定・やり直すボタン -->
          ${me.ex >= 100 ? `
            <button class="pvp-top-btn" style="width:100%; padding:7px; margin-bottom:7px; background:${useExThisTurn ? "linear-gradient(90deg,#f59e0b,#ef4444)" : "#1c1930"}; color:#fff; font-size:11.5px;" ${waitingOpp ? "disabled" : ""} onclick="pvpToggleExUlt()">
              ${useExThisTurn ? "🌟 EX必殺技：このターン全力解放する！（ON）" : "🌟 EX必殺技を発動予約する（EX 100% READY）"}
            </button>
          ` : ""}
          ${room.turn === 1 && !me.mulliganDone && !waitingOpp ? `
            <button class="pvp-top-btn" style="width:100%; padding:7px; margin-bottom:7px; border-color:#38bdf8; color:#7dd3fc; font-size:11px;" onclick="pvpDoMulligan()">
              🔄 開幕マリガン（${selectedQueueIndices.length > 0 ? `選択中の${selectedQueueIndices.length}枚を引き直す` : "全手札を引き直す"}・1回限り）
            </button>
          ` : ""}

          <div class="pvp-action-row">
            <button class="pvp-commit-btn" ${waitingOpp ? "disabled" : ""} onclick="pvpCommitTurn()">
              ${waitingOpp ? "⏳ 相手の行動を待機中……" : "🔥 決定してチェイン発動！"}
            </button>
            <button class="pvp-reset-btn" ${waitingOpp ? "disabled" : ""} onclick="pvpClearQueue()">
              ↩ やり直す
            </button>
          </div>

          <!-- 8. 小隊HP ＆ 防壁 ＆ APドット ＆ EXゲージ -->
          <div style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; font-size:11px; font-weight:900; margin-bottom:3px;">
              <span>小隊HP ${me.hp.toLocaleString()} / ${me.maxHp.toLocaleString()} ${myAuraMeta ? myAuraMeta.icon : ""}</span>
              <span style="color:#7dd3fc;">
                ${me.shield > 0 ? `🛡️防壁展開中 (${me.shield.toLocaleString()})` : `戦力補正 ${Number(me.scalePct || 100)}%`}
              </span>
            </div>
            <div class="pvp-hp-bar-track" style="margin-bottom:6px;">
              <div class="pvp-hp-bar-me" style="width:${myHpPct}%;"></div>
            </div>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div style="display:flex; align-items:center; font-size:11px; font-weight:900;">
                <span style="margin-right:5px; color:#7dd3fc;">AP</span>
                ${apDotsHtml}
                <span style="margin-left:3px;">${remAp}/${me.ap}</span>
              </div>
              <div style="width:128px;">
                <div style="font-size:10.5px; font-weight:900; color:#fde047; text-align:right; margin-bottom:2px;">🌟 EX ${me.ex}%</div>
                <div class="pvp-hp-bar-track" style="height:7px;">
                  <div class="pvp-ex-bar-fill" style="width:${Math.min(100, me.ex)}%;"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- 9. 手札トレイ（ソロ統一TCGカード） -->
          <div class="pvp-hand-tray">
            ${handCardsHtml}
          </div>
        `}
      </div>
    `;
  }

  function renderDeckBuilderSection() {
    const v = getPvpLoadoutValidation();
    const party = getPvpPartyIds();
    const deckMap = getPvpTacticMap();
    const pvpPower = calcPowerForParty(party);
    const res = getResonanceDef(detectResonanceKeyForParty(party));
    const beatRes = res.beats ? getResonanceDef(res.beats) : null;
    const weakRes = res.weakTo ? getResonanceDef(res.weakTo) : null;

    let editorBody = "";
    if (deckEditorMode === "party") {
      const owned = Array.isArray(state?.ownedChars) ? state.ownedChars : Object.keys(window.MF_DATA?.CHARACTERS || {});
      const chars = window.MF_DATA?.CHARACTERS || {};
      editorBody = `
        <div style="font-size:10px; color:var(--muted); margin-bottom:6px;">
          隊員名をタップで詳細表示 ／ 右ボタンで編成切替（戦力 ${pvpPower.toLocaleString()}）
        </div>
        <div style="display:flex; flex-direction:column; gap:5px; max-height:290px; overflow-y:auto;">
          ${owned.map(cid => {
            const ch = chars[cid];
            if (!ch) return "";
            const inParty = party.includes(cid);
            const lv = Math.max(1, Number(state?.charLevels?.[cid] || 1), Number(state?.uncapped?.charLevels?.[cid] || 1));
            const el = normalizeCardElement(ch, "fire");
            const em = ELEM_META[el] || ELEM_META.fire;
            return `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 9px; border-radius:9px; border:1.5px solid ${inParty ? "#10b981" : "var(--border)"}; background:${inParty ? "rgba(16,185,129,0.12)" : "var(--surface-sub)"};">
                <div onclick="pvpOpenCharDetail('${escAttr(cid)}')" style="display:flex; align-items:center; gap:8px; flex:1; min-width:0; cursor:pointer;">
                  ${renderPartyCircleHtml({ id: cid, emoji: ch.emoji })}
                  <div style="min-width:0;">
                    <div style="font-size:11.5px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${em.icon} ${esc(ch.name)} <span style="font-size:9.5px; opacity:0.65;">ⓘ</span>
                    </div>
                    <div style="font-size:9.5px; color:var(--muted);">Lv.${lv} ｜ ${em.name}属性</div>
                  </div>
                </div>
                <button class="btn-xs ${inParty ? "btn-primary" : ""}" style="flex-shrink:0; padding:6px 10px; font-size:10.5px;" onclick="event.stopPropagation(); pvpTogglePartyChar('${escAttr(cid)}')">
                  ${inParty ? "編成中" : "＋編成"}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const tacticDb = window.MF_CARDS?.TACTIC_CARDS || {};
      const ownedIds = Object.keys(tacticDb).filter(id => getOwnedCardCopies(id) > 0 || (deckMap[id] || 0) > 0);
      ownedIds.sort((a, b) => {
        const diff = (deckMap[b] || 0) - (deckMap[a] || 0);
        if (diff !== 0) return diff;
        return scoreCardForAutoPick(b) - scoreCardForAutoPick(a);
      });

      editorBody = `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:6px;">
          <button class="btn-xs btn-accent2" style="padding:7px 4px; font-size:10.5px;" onclick="pvpAutoBuild12Deck()">✨ おまかせ12枚編成</button>
          <button class="btn-xs btn-primary" style="padding:7px 4px; font-size:10.5px;" onclick="pvpImportFromPveDeck()">📥 マイデッキから読込</button>
        </div>
        <div style="font-size:10px; color:var(--muted); margin-bottom:5px;">
          ※カード名をタップすると対戦時の詳細性能を確認できます
        </div>
        <div style="max-height:280px; overflow-y:auto; display:flex; flex-direction:column; gap:5px;">
          ${ownedIds.map(id => {
            const c = tacticDb[id];
            const cnt = deckMap[id] || 0;
            const maxC = Math.min(3, Math.max(1, getOwnedCardCopies(id)));
            const type = detectCardType(c);
            return `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 8px; border-radius:8px; border:1.5px solid ${cnt > 0 ? "#38bdf8" : "var(--border)"}; background:${cnt > 0 ? "rgba(56,189,248,0.10)" : "var(--surface-sub)"};">
                <div onclick="pvpOpenCardDetail('${escAttr(id)}')" style="min-width:0; flex:1; cursor:pointer;">
                  <div style="font-size:11px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${c.icon || "🃏"} ${esc(c.name)} <span style="font-size:9.5px; opacity:0.65;">ⓘ</span>
                  </div>
                  <div style="font-size:9.5px; color:var(--muted);">
                    AP:${c.cost ?? c.ap ?? 1} ｜ ${type === "break" ? "崩し" : type === "defense" ? "防御" : type === "support" ? "支援" : "攻撃"} ｜ 採用 ${cnt}/${maxC}
                  </div>
                </div>
                <div style="display:flex; gap:4px; flex-shrink:0;">
                  <button class="btn-xs" style="padding:4px 8px;" ${cnt <= 0 ? "disabled" : ""} onclick="event.stopPropagation(); pvpAdjustCardInDeck('${escAttr(id)}', -1)">－</button>
                  <button class="btn-xs btn-primary" style="padding:4px 8px;" ${cnt >= maxC || v.tacticCnt >= PVP_REQ_TACTICS ? "disabled" : ""} onclick="event.stopPropagation(); pvpAdjustCardInDeck('${escAttr(id)}', 1)">＋</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    return `
      <div style="text-align:left;">
        <div class="card" style="padding:8px 10px; margin-bottom:7px; border:1.5px solid ${res.color}; background:linear-gradient(135deg, ${res.color}22, rgba(15,23,42,0.06));">
          <div class="top-row" style="margin-bottom:3px;">
            <strong style="font-size:12px;">${res.icon} 発動中：${res.name}</strong>
            <span class="tag" style="background:${res.color}; color:#fff; font-weight:900; font-size:9.5px;">${res.desc}</span>
          </div>
          <div style="font-size:10px; color:var(--muted); line-height:1.4;">
            ${beatRes
              ? `有利（与ダメ+12%/被ダメ-8%）：<strong>${beatRes.icon}${beatRes.name}</strong> ／ 不利：<strong>${weakRes.icon}${weakRes.name}</strong>`
              : `全共鳴と相性互角（有利・不利なし）`}
            <div style="font-size:9px; margin-top:2px; opacity:0.85;">相性：🔥紅蓮 ＞ ❄️極氷 ＞ 🌪️烈風 ＞ 🪨磐石 ＞ ⚡迅雷 ＞ 💧蒼海 ＞ 🔥紅蓮</div>
          </div>
        </div>

        <div class="card" style="padding:8px 10px; margin-bottom:8px; border:1.5px solid ${v.ok ? "#10b981" : "#f59e0b"}; background:${v.ok ? "rgba(16,185,129,0.10)" : "rgba(245,158,11,0.12)"};">
          <div class="top-row" style="margin-bottom:2px;">
            <strong style="font-size:11.5px;">⚖️ 対戦専用デッキ（全員24枚固定）</strong>
            <span class="tag" style="background:${v.ok ? "#10b981" : "#f59e0b"}; color:#fff; font-weight:900;">${v.ok ? "出撃OK" : "枚数調整中"}</span>
          </div>
          <div style="font-size:10.5px;">
            隊員 <strong>${v.partyCnt}/${v.reqParty}名</strong>（固定12枚）＋ 戦術カード <strong>${v.tacticCnt}/${v.reqTactics}枚</strong> ＝ <strong>計24枚</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:8px;">
          <button class="btn-xs ${deckEditorMode === "tactic" ? "btn-accent2" : ""}" style="padding:7px 4px; font-size:11px;" onclick="pvpSetDeckEditorMode('tactic')">🃏 戦術カード (${v.tacticCnt}/${v.reqTactics})</button>
          <button class="btn-xs ${deckEditorMode === "party" ? "btn-accent2" : ""}" style="padding:7px 4px; font-size:11px;" onclick="pvpSetDeckEditorMode('party')">👥 対戦小隊 (${v.partyCnt}/${v.reqParty})</button>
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
                <div style="font-size:11.5px; font-weight:900; margin-bottom:4px;">⚔️ ${esc(inv.fromName)} からルーム戦の招待！</div>
                <div style="font-size:10px; color:var(--muted); margin-bottom:6px;">
                  ルームID：${esc(inv.roomCode)} ／ ${inv.ruleMode === "flat" ? "完全フラット" : "標準（戦力差50〜150%）"}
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
            <button class="btn-xs btn-accent2" style="flex-shrink:0; padding:6px 10px;" onclick="pvpInviteFriendDirect('${escAttr(f.uid)}', '${escAttr(f.name)}')">⚔️ 対戦招待</button>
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
    if (activeRoomData) { renderActiveBattleScreen(view); return; }

    const myRec = getMyPvpRecord();
    const tier = getPvpRankTier(myRec.rp);
    const myRes = getResonanceDef(myRec.resKey);
    const v = getPvpLoadoutValidation();
    const totalMatches = myRec.wins + myRec.losses;
    const winRate = totalMatches > 0 ? Math.round((myRec.wins / totalMatches) * 100) : 0;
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

        <div style="padding:10px; border-radius:11px; border:2px solid ${tier.color}; background:linear-gradient(135deg, rgba(139,92,246,0.14), rgba(56,189,248,0.12)); text-align:left; margin-bottom:9px;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:13.5px;">${tier.icon} ${tier.name}</strong>
            <span class="tag" style="background:${tier.bg}; color:#fff; font-weight:900;">RP ${myRec.rp}</span>
          </div>
          <div style="font-size:10.5px; color:var(--muted); margin-bottom:4px;">
            今季戦績：<strong>${myRec.wins}勝 ${myRec.losses}敗</strong>${totalMatches > 0 ? `（勝率 ${winRate}%）` : ""} ／ 対戦戦力：<strong>${myRec.partyPower.toLocaleString()}</strong>
          </div>
          <div style="font-size:10.5px; margin-bottom:7px;">
            発動共鳴：<strong style="color:${myRes.color};">${myRes.icon} ${myRes.name}</strong>（${myRes.desc}）
          </div>
          <button class="btn-xs btn-primary" style="width:100%; padding:7px; font-size:11.5px;" onclick="openRankingHubPage('pvp')">🏆 オンライン対戦ランキングを見る</button>
        </div>

        ${window.MF_PVP_CAREER?.buildArenaCareerPanelHtml?.() || ""}

        ${!v.ok ? `
          <div style="padding:8px 10px; margin-bottom:8px; border-radius:9px; border:1.5px solid #f59e0b; background:rgba(245,158,11,0.14); text-align:left; font-size:10.5px;">
            ⚠️ 対戦デッキが未完成です（現在 隊員${v.partyCnt}/${v.reqParty}名・戦術${v.tacticCnt}/${v.reqTactics}枚）。「🃏 24枚デッキ」で整えてください。
          </div>
        ` : ""}
                    
        <div class="card" style="padding:10px; margin-bottom:8px; border:1.5px solid #f59e0b; text-align:left;">
          <div class="top-row" style="margin-bottom:4px;">
            <strong style="font-size:13px;">🏆 ランク戦（自動マッチング）</strong>
            <span class="tag" style="background:#f59e0b; color:#111; font-weight:900;">24枚固定・RP変動</span>
          </div>
          <div style="font-size:10.5px; color:var(--muted); margin-bottom:7px; line-height:1.45;">
            全員24枚固定・元素共鳴＆相性あり・戦力差 <strong>50%〜150%</strong> のPS重視バトル！
          </div>
          ${isMatching ? `
            <div style="text-align:center; padding:8px; border-radius:8px; background:var(--surface-sub); margin-bottom:6px; font-size:11.5px; font-weight:900;">
              🔍 対戦相手を探しています……（${waitSec}秒）
            </div>
            <button class="btn-xs" style="width:100%; padding:8px;" onclick="pvpCancelMatchmaking()">マッチングをキャンセル</button>
          ` : `
            <button class="btn-xs btn-accent2" style="width:100%; padding:10px; font-size:12.5px;" onclick="pvpStartRankMatch()">⚔️ ランク戦マッチング開始！</button>
          `}
        </div>

        <div class="card" style="padding:10px; margin-bottom:8px; border:1.5px solid #38bdf8; text-align:left;">
          <div class="top-row" style="margin-bottom:5px;">
            <strong style="font-size:13px;">🏠 ルーム戦（フレンド・合言葉対戦）</strong>
            <span class="tag" style="background:#0284c7; color:#fff; font-weight:900;">24枚固定</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:7px;">
            <button class="btn-xs ${roomRuleChoice === "standard" ? "btn-primary" : ""}" style="padding:6px 3px; font-size:10px;" onclick="pvpSetRoomRule('standard')">⚖️ 標準（戦力差50〜150%）</button>
            <button class="btn-xs ${roomRuleChoice === "flat" ? "btn-primary" : ""}" style="padding:6px 3px; font-size:10px;" onclick="pvpSetRoomRule('flat')">🎯 完全フラット（100%均一）</button>
          </div>
          <button class="btn-xs btn-primary" style="width:100%; padding:8px; font-size:12px; margin-bottom:7px;" onclick="pvpCreateRoom()">🏠 ルームを作成する（招待・ID発行）</button>
          <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:5px;">
            <input id="pvp-join-code-input" type="text" value="${esc(joinRoomInput)}" placeholder="5桁のルームID" oninput="pvpOnCodeInput(this.value)" style="padding:7px 8px; border-radius:8px; border:1.5px solid var(--border); background:var(--surface-sub); color:var(--ink); font-size:12px;" />
            <button class="btn-xs btn-accent2" style="padding:7px; font-size:11.5px;" onclick="pvpJoinRoomFromInput()">🔑 入室する</button>
          </div>
        </div>

        <button class="btn-xs" style="width:100%; padding:9px; font-size:11.5px; font-weight:900;" onclick="pvpStartAiPractice()">🤖 戦術シミュレーターで模擬戦</button>
      `;
    }

    view.innerHTML = `
      <div class="card" style="padding:11px;">
        <div class="top-row" style="margin-bottom:8px;">
          <strong style="font-size:15px;">⚔️ オンライン対戦</strong>
          <button class="btn-xs" onclick="switchView('home')">← 拠点へ</button>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1.15fr 1.15fr; gap:5px; margin-bottom:9px;">
          <button class="btn-xs ${pvpLobbyTab === "match" ? "btn-primary" : ""}" style="padding:8px 3px; font-size:11px;" onclick="pvpSwitchLobbyTab('match')">⚔️ 対戦</button>
          <button class="btn-xs ${pvpLobbyTab === "deck" ? "btn-primary" : ""}" style="padding:8px 3px; font-size:11px;" onclick="pvpSwitchLobbyTab('deck')">🃏 24枚デッキ${!v.ok ? "!" : ""}</button>
          <button class="btn-xs ${pvpLobbyTab === "friends" ? "btn-primary" : ""}" style="padding:8px 3px; font-size:11px;" onclick="pvpSwitchLobbyTab('friends')">🤝 フレンド${socialBadgeCnt > 0 ? ` (${socialBadgeCnt})` : ""}</button>
        </div>

        ${bodyHtml}
      </div>
    `;
  }

  function isPvpArenaVisible() {
    const arenaView = findNativeArenaView();
    if (arenaView) return arenaView.classList.contains("active") || arenaView.offsetParent !== null;
    const fallback = document.getElementById("view-online-pvp");
    return !!(fallback && fallback.classList.contains("active"));
  }

  function renderPvpPageIfVisible() {
    if (isPvpArenaVisible()) renderPvpPage();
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

    playSfx?.("switch");
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (_) {}
    publishMyProfile(false);
    pollSocialData();
    renderPvpPage();
  }

  function injectTopbarPvpButton() {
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
    if (typeof window.saveGame === "function" && !window.saveGame._pvpAutoSyncHooked) {
      const origSave = window.saveGame;
      const wrappedSave = function() {
        const r = origSave.apply(this, arguments);
        setTimeout(() => publishMyProfile(false), 600);
        return r;
      };
      wrappedSave._pvpAutoSyncHooked = true;
      window.saveGame = wrappedSave;
      try { saveGame = wrappedSave; } catch (_) {}
    }

    if (typeof window.switchView === "function" && !window.switchView._pvpSocialHooked) {
      const origSw = window.switchView;
      window.switchView = function(viewName) {
        if (viewName === "online-pvp") { openOnlinePvpPage(pvpLobbyTab); return; }
        const goingArena = String(viewName || "").toLowerCase().includes("arena");
        if (!goingArena && PvpBgmEngine.isPlaying()) PvpBgmEngine.stop(true);
        document.getElementById("view-online-pvp")?.classList.remove("active");
        const r = origSw.apply(this, arguments);

        if (goingArena) {
          publishMyProfile(false);
          pollSocialData();
          renderPvpPage();
          setTimeout(renderPvpPageIfVisible, 40);
        }
        setTimeout(injectTopbarPvpButton, 40);
        return r;
      };
      window.switchView._pvpSocialHooked = true;
    }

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
        publishMyProfile(true);
        pollSocialData();
        fetchPvpRankingList(getCurrentSeasonId(), true);
      }, 2400);
      setInterval(() => { if (!document.hidden) pollSocialData(); }, 25000);
    }

    injectTopbarPvpButton();
    renderPvpPageIfVisible();
  }

  // グローバルハンドラ公開
  window.openPlayerIdCard = openPlayerIdCard;
  window.openOnlinePvpPage = openOnlinePvpPage;
  window.pvpOpenCardDetail = openPvpCardDetail;
  window.pvpOpenCharDetail = openPvpCharDetail;
  window.pvpInspectBattleHandCard = openBattleHandCardInspect;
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
  window.pvpToggleBattleBgm = () => {
    const isOn = PvpBgmEngine.toggleMute();
    showToast?.(isOn ? "🔊 オンライン対戦BGM：ON" : "🔇 オンライン対戦BGM：OFF");
    renderPvpPageIfVisible();
  };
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
  window.pvpSyncMyIdCardNow = async () => {
    await publishMyProfile(true);
    showToast?.("🪪 最新の指揮官IDカードを同期しました！");
    renderIdCardModal(getOrCreateUid(), buildMyProfilePayload());
  };
  window.pvpOpenMyIdCard = () => openPlayerIdCard(getOrCreateUid(), buildMyProfilePayload());

  window.pvpSetDeckEditorMode = (m) => { deckEditorMode = m; playSfx?.("tap"); renderPvpPage(); };
  window.pvpAdjustCardInDeck = pvpAdjustCardInDeck;
  window.pvpTogglePartyChar = pvpTogglePartyChar;
  window.pvpAutoBuild12Deck = pvpAutoBuild12Deck;
  window.pvpImportFromPveDeck = pvpImportFromPveDeck;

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
      if ((me.hand[idx]?.cost || 0) > me.ap - usedAp) { showToast?.("APが足りません"); return; }
      selectedQueueIndices.push(idx);
    }
    playSfx?.("tap");
    renderPvpPage();
  };
  window.pvpRemoveQueueAt = (slotPos) => {
    if (!activeRoomData || activeRoomData.phase !== "select" || hasSubmittedTurn === activeRoomData.turn) return;
    if (slotPos >= 0 && slotPos < selectedQueueIndices.length) {
      selectedQueueIndices.splice(slotPos, 1);
      playSfx?.("tap");
      renderPvpPage();
    }
  };
  window.pvpClearQueue = () => { selectedQueueIndices = []; useExThisTurn = false; playSfx?.("tap"); renderPvpPage(); };
  window.pvpToggleExUlt = () => { useExThisTurn = !useExThisTurn; playSfx?.("tap"); renderPvpPage(); };
  window.pvpCommitTurn = submitPvpTurnAction;
    window.pvpOpenFieldInspector = () => {
    window.MF_PVP_CORE?.openFieldInspector?.(activeRoomData, activeRole, getResonanceDef);
  };
  window.pvpDoMulligan = async () => {
    if (!activeRoomData || activeRoomData.phase !== "select" || activeRoomData.turn !== 1) return;
    if (hasSubmittedTurn === 1) return;
    const isHost = activeRole === "host" || activeRole === "ai_local";
    const stateKey = isHost ? "hostState" : "guestState";
    const me = activeRoomData[stateKey];
    if (!me || me.mulliganDone) return;

    const res = window.MF_PVP_CORE?.executeMulligan?.(me, selectedQueueIndices, activeRoomData.roomId);
    if (!res?.ok) { showToast?.("引き直せるカードがありません"); return; }
    selectedQueueIndices = [];
    playSfx?.("switch");
    showToast?.(`🔄 開幕マリガン完了！${res.count}枚を引き直しました`);

    if (activeRole !== "ai_local" && activeRoomId) {
      const baseUrl = getFirebaseBaseUrl();
      if (baseUrl) {
        fetch(`${baseUrl}/pvpRooms/${encodeURIComponent(activeRoomId)}/${stateKey}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(me)
        }).catch(() => {});
      }
    }
    renderPvpPageIfVisible();
  };


  window.MF_PVP_SOCIAL = {
    openPlayerIdCard,
    openOnlinePvpPage,
    getMyPvpRecord,
    getPvpRankTier,
    fetchPvpRankingList,
    fetchPvpArchives,
    submitPvpRanking,
    markPvpRankingSeen,
    publishMyProfile: () => publishMyProfile(true),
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
