// =========================================================
// 💥 オンライン対戦：重厚2段階演出 v5
//   ・自分の攻撃（下→上・敵枠のみ振動）と被弾（上→下・自画面振動＋赤枠）を完全分離
//   ・何が起こったか一瞬で分かる日本語解説バナー＆効果チップ
// =========================================================
(function installPvpBattleVfx() {
  const LS_PVP_BGM_MUTE = "mf_pvp_bgm_muted_v1";

  let lastBattleSnap = null;
  let vfxQueue = [];
  let vfxRunning = false;
  let vfxStepTotal = 0;
  let vfxStepCurrent = 0;
  let vfxMainTimer = null;
  let vfxSubTimers = [];
  let currentSnapMeta = { foeHpRatio: 1, meHpRatio: 1 };
  let audioCtx = null;

  const ELEM_COLOR = {
    "🔥": "#ff5722",
    "❄️": "#38bdf8",
    "💧": "#3b82f6",
    "⚡": "#facc15",
    "🌪️": "#34d399",
    "🪨": "#d97706",
    "💥": "#f59e0b",
    "🛡️": "#38bdf8",
    "💚": "#34d399",
    "✨": "#c084fc"
  };

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function escAttr(s) {
    return String(s || "").replace(/['"\\<>]/g, "");
  }

  function scheduleSub(fn, ms) {
    const id = setTimeout(() => {
      vfxSubTimers = vfxSubTimers.filter(t => t !== id);
      fn();
    }, ms);
    vfxSubTimers.push(id);
    return id;
  }

  function clearAllTimers() {
    if (vfxMainTimer) { clearTimeout(vfxMainTimer); vfxMainTimer = null; }
    vfxSubTimers.forEach(t => clearTimeout(t));
    vfxSubTimers = [];
  }

  function ensureVfxStyleAndLayer() {
    let st = document.getElementById("pvp-vfx-style");
    if (!st) {
      st = document.createElement("style");
      st.id = "pvp-vfx-style";
      document.head.appendChild(st);
    }
    st.textContent = `
      @keyframes pvpDmgPopHeavy {
        0%   { transform: translate(-50%, 18px) scale(0.45); opacity: 0; }
        12%  { transform: translate(-50%, -14px) scale(1.32); opacity: 1; }
        24%  { transform: translate(-50%, -22px) scale(1.0); opacity: 1; }
        78%  { transform: translate(-50%, -30px) scale(1.02); opacity: 1; }
        100% { transform: translate(-50%, -62px) scale(0.92); opacity: 0; }
      }
      @keyframes pvpBannerIn {
        0%   { transform: translate(-50%, -12px) scale(0.93); opacity: 0; }
        100% { transform: translate(-50%, 0) scale(1.0); opacity: 1; }
      }
      @keyframes pvpBannerImpact {
        0%   { transform: translate(-50%, 0) scale(1.06); }
        100% { transform: translate(-50%, 0) scale(1.0); }
      }
      @keyframes pvpProjectileUp {
        0%   { transform: translate(-50%, 140px) scaleY(0.4); opacity: 0; }
        30%  { opacity: 1; }
        100% { transform: translate(-50%, -18px) scaleY(1.35); opacity: 0; }
      }
      @keyframes pvpProjectileDown {
        0%   { transform: translate(-50%, -150px) scaleY(0.4); opacity: 0; }
        30%  { opacity: 1; }
        100% { transform: translate(-50%, 16px) scaleY(1.35); opacity: 0; }
      }
      @keyframes pvpSlashHeavy {
        0%   { transform: translate(-50%,-50%) rotate(-28deg) scaleX(0.05); opacity: 0; }
        18%  { transform: translate(-50%,-50%) rotate(-28deg) scaleX(1.22); opacity: 1; }
        62%  { transform: translate(-50%,-50%) rotate(-28deg) scaleX(1.40); opacity: 0.9; }
        100% { transform: translate(-50%,-50%) rotate(-28deg) scaleX(1.60); opacity: 0; }
      }
      @keyframes pvpHitRingHeavy {
        0%   { opacity: 0.95; transform: translate(-50%,-50%) scale(0.35); }
        45%  { opacity: 0.72; transform: translate(-50%,-50%) scale(1.35); }
        100% { opacity: 0; transform: translate(-50%,-50%) scale(2.2); }
      }
      @keyframes pvpAuraPulse {
        0%   { opacity: 0; transform: translate(-50%,-50%) scale(0.55); }
        30%  { opacity: 0.9; transform: translate(-50%,-50%) scale(1.05); }
        100% { opacity: 0; transform: translate(-50%,-50%) scale(1.65); }
      }
      @keyframes pvpCutinHeavy {
        0%   { transform: translateX(-108%) skewX(-10deg); opacity: 0; }
        12%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
        84%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
        100% { transform: translateX(108%) skewX(-10deg); opacity: 0; }
      }
      @keyframes pvpStampHeavy {
        0%   { transform: translate(-50%,-50%) scale(2.3) rotate(-7deg); opacity: 0; }
        16%  { transform: translate(-50%,-50%) scale(0.96) rotate(2deg); opacity: 1; }
        80%  { transform: translate(-50%,-50%) scale(1.03) rotate(0deg); opacity: 1; }
        100% { transform: translate(-50%,-50%) scale(1.14) rotate(0deg); opacity: 0; }
      }
      @keyframes pvpSelfShakeSm {
        0%,100% { transform: translate(0,0); }
        20% { transform: translate(-5px, 3px); }
        45% { transform: translate(5px, -4px); }
        70% { transform: translate(-3px, -2px); }
      }
      @keyframes pvpSelfShakeLg {
        0%,100% { transform: translate(0,0); }
        14% { transform: translate(-10px, 6px); }
        30% { transform: translate(10px, -6px); }
        48% { transform: translate(-7px, -4px); }
        66% { transform: translate(7px, 4px); }
        84% { transform: translate(-3px, 2px); }
      }
      @keyframes pvpFoeStageShake {
        0%,100% { transform: translate(0,0); filter: brightness(1); }
        15% { transform: translate(-9px, -5px); filter: brightness(1.7); }
        35% { transform: translate(9px, 4px); filter: brightness(1.25); }
        55% { transform: translate(-6px, 3px); }
        75% { transform: translate(5px, -2px); }
      }
      @keyframes pvpFoeChargeGlow {
        0%,100% { box-shadow: 0 0 0 rgba(244,63,94,0); border-color: #facc15; }
        50%     { box-shadow: 0 0 28px rgba(244,63,94,0.95); border-color: #f43f5e; }
      }
      @keyframes pvpRedVignetteHeavy {
        0%   { opacity: 0.90; }
        35%  { opacity: 0.65; }
        100% { opacity: 0; }
      }
      @keyframes pvpPortraitHitHeavy {
        0%   { filter: brightness(2.8) contrast(1.4); transform: scale(1.08) translateX(7px); }
        25%  { filter: brightness(1.5) saturate(1.7); transform: translateX(-8px); }
        55%  { filter: brightness(1.15); transform: translateX(4px); }
        100% { filter: brightness(1); transform: scale(1) translateX(0); }
      }
      #pvp-vfx-layer { position: fixed; inset: 0; pointer-events: none; z-index: 2350; overflow: hidden; }
      #pvp-vfx-cine-dim {
        position: absolute; inset: 0;
        background: radial-gradient(circle at 50% 42%, rgba(2,6,23,0.14), rgba(2,6,23,0.58) 86%);
        opacity: 0; transition: opacity 0.28s ease;
      }
      #pvp-vfx-cine-dim.active { opacity: 1; }
      .pvp-cine-bar { position: absolute; left: 0; right: 0; height: 22px; background: #020617; transform: scaleY(0); transition: transform 0.28s ease; }
      .pvp-cine-bar.top { top: 0; transform-origin: top; border-bottom: 1.5px solid rgba(250,204,21,0.55); }
      .pvp-cine-bar.bottom { bottom: 0; transform-origin: bottom; border-top: 1.5px solid rgba(250,204,21,0.55); }
      #pvp-vfx-cine-dim.active .pvp-cine-bar { transform: scaleY(1); }
      #pvp-vfx-skip-btn {
        position: absolute; right: 12px; bottom: 30px; pointer-events: auto;
        background: rgba(15,23,42,0.90); color: #fde047;
        border: 1.5px solid rgba(250,204,21,0.8); border-radius: 999px;
        padding: 5px 12px; font-size: 10.5px; font-weight: 900; cursor: pointer;
        display: none; box-shadow: 0 4px 14px rgba(0,0,0,0.55);
      }
      .pvp-self-shake-sm { animation: pvpSelfShakeSm 0.36s ease-out; }
      .pvp-self-shake-lg { animation: pvpSelfShakeLg 0.60s ease-out; }
      .pvp-foe-stage-hit { animation: pvpFoeStageShake 0.48s ease-out; }
      .pvp-foe-stage-charge { animation: pvpFoeChargeGlow 0.44s ease-in-out; }
      .pvp-foe-hit { animation: pvpPortraitHitHeavy 0.52s ease-out; }
    `;

    let layer = document.getElementById("pvp-vfx-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "pvp-vfx-layer";
      layer.innerHTML = `
        <div id="pvp-vfx-cine-dim">
          <div class="pvp-cine-bar top"></div>
          <div class="pvp-cine-bar bottom"></div>
        </div>
        <div id="pvp-vfx-stage"></div>
        <button id="pvp-vfx-skip-btn" type="button">⏩ 演出スキップ</button>
      `;
      document.body.appendChild(layer);
      layer.querySelector("#pvp-vfx-skip-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        clearVfxQueue();
      });
    }
    return layer;
  }

  function getVfxStage() {
    const layer = ensureVfxStyleAndLayer();
    return layer.querySelector("#pvp-vfx-stage") || layer;
  }

  function setCinemaMode(on) {
    const layer = ensureVfxStyleAndLayer();
    layer.querySelector("#pvp-vfx-cine-dim")?.classList.toggle("active", !!on);
    const skipBtn = layer.querySelector("#pvp-vfx-skip-btn");
    if (skipBtn) skipBtn.style.display = on ? "inline-flex" : "none";
  }

  function isMuted() { return localStorage.getItem(LS_PVP_BGM_MUTE) === "1"; }

  function getAc() {
    if (isMuted()) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) { audioCtx = new AC(); audioCtx._mfPvpDedicated = true; }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playVfxSfx(kind) {
    const ac = getAc();
    if (!ac) return;
    const now = ac.currentTime;
    const tone = (f1, f2, dur, type, vol, delay = 0) => {
      const t = now + delay;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, t);
      if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(Math.max(22, f2), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.03);
    };
    const noise = (dur, freq, vol, delay = 0) => {
      const t = now + delay;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource(); src.buffer = buf;
      const flt = ac.createBiquadFilter(); flt.type = "bandpass"; flt.frequency.setValueAtTime(freq, t);
      const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt); flt.connect(g); g.connect(ac.destination);
      src.start(t);
    };

    if (kind === "declare") { tone(92, 46, 0.24, "sine", 0.20); tone(660, 880, 0.09, "triangle", 0.06, 0.02); }
    else if (kind === "declare_foe") { tone(74, 34, 0.28, "sawtooth", 0.13); tone(277, 233, 0.16, "square", 0.05, 0.03); }
    else if (kind === "initiative") { tone(523.25, 1046.5, 0.22, "triangle", 0.11); tone(110, 55, 0.24, "sine", 0.22); }
    else if (kind === "justguard") { tone(1318.5, 1760, 0.18, "triangle", 0.12); noise(0.20, 4200, 0.20, 0.04); tone(160, 40, 0.30, "sine", 0.28, 0.05); }
    else if (kind === "killstop") { noise(0.45, 900, 0.30); tone(120, 20, 0.72, "sine", 0.40); tone(220, 45, 0.55, "sawtooth", 0.22); }
    else if (kind === "sudden") { tone(82, 41, 0.48, "sawtooth", 0.16); tone(185, 92, 0.40, "square", 0.07, 0.08); }
    else if (kind === "hit") { noise(0.18, 1500, 0.20); tone(160, 34, 0.28, "sine", 0.28); tone(210, 58, 0.20, "sawtooth", 0.14); }
    else if (kind === "heavy") { noise(0.28, 950, 0.26); tone(135, 26, 0.44, "sine", 0.34); tone(185, 42, 0.34, "sawtooth", 0.18); tone(490, 220, 0.22, "square", 0.08, 0.04); }
    else if (kind === "break") { noise(0.34, 3200, 0.28); tone(125, 28, 0.42, "sine", 0.32); tone(920, 160, 0.28, "square", 0.13); tone(1380, 420, 0.22, "triangle", 0.10, 0.06); }
    else if (kind === "shield") { tone(180, 95, 0.22, "sine", 0.16); tone(523.25, 783.99, 0.26, "triangle", 0.10, 0.03); tone(1046.5, 1046.5, 0.30, "sine", 0.07, 0.10); }
    else if (kind === "heal") { tone(587.33, 880, 0.28, "sine", 0.10); tone(880, 1174.66, 0.32, "triangle", 0.09, 0.12); }
    else if (kind === "buff") { tone(330, 587.33, 0.24, "sawtooth", 0.07); tone(587.33, 880, 0.28, "triangle", 0.09, 0.10); }
    else if (kind === "pinch") { tone(62, 28, 0.18, "sine", 0.30, 0); tone(56, 26, 0.22, "sine", 0.24, 0.22); }
    else if (kind === "ex_charge") { tone(110, 440, 0.55, "sawtooth", 0.12); tone(55, 220, 0.55, "sine", 0.22); }
    else if (kind === "ex_impact") { noise(0.48, 1100, 0.30); tone(140, 22, 0.65, "sine", 0.38); tone(180, 36, 0.52, "sawtooth", 0.22); tone(587.33, 1174.66, 0.45, "square", 0.09, 0.06); }
  }

  // =========================================================
  // 🎯 自分の名前＆相手名の厳密取得（判定ズレを完全防止）
  // =========================================================
  function getMyPlayerName() {
    try {
      const fromPvp = window.MF_PVP_SOCIAL?.getMyPvpRecord?.()?.name;
      if (fromPvp && String(fromPvp).trim()) return String(fromPvp).trim();
    } catch (_) {}
    if (typeof state !== "undefined" && state) {
      const n = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (n && String(n).trim()) return String(n).trim();
    }
    const topEl = document.querySelector("#top-player-name, .player-name, #player-name");
    if (topEl && topEl.textContent.trim()) return topEl.textContent.trim();
    return "第7小隊隊長";
  }

  function getMyLeadImgUrl() {
    const cid = state?.onlinePvp?.pvpParty?.[0] || state?.party?.[0] || state?.homeCharId || "lunaria";
    const ch = window.MF_DATA?.CHARACTERS?.[cid];
    if (ch?.image) return ch.image;
    const base = cid === "protagonist" ? "assets/protagonist_m_cool" : `assets/${cid}`;
    if (window.MF_RESOLVED_IMG_SRC?.[base]) return window.MF_RESOLVED_IMG_SRC[base];
    return `${base}.jpg?v=${window.MF_IMG_VER || "536"}`;
  }

  function getFoePortraitInfo() {
    const el = document.querySelector(".pvp-foe-portrait");
    const img = el?.querySelector("img");
    const rect = el ? el.getBoundingClientRect() : null;
    return {
      x: rect && rect.width > 0 ? rect.left + rect.width / 2 : window.innerWidth * 0.5,
      y: rect && rect.height > 0 ? rect.top + rect.height / 2 : window.innerHeight * 0.25,
      imgUrl: img?.getAttribute("src") || ""
    };
  }

  function getMyHpAnchor() {
    const bar = document.querySelector(".pvp-hp-bar-me");
    const rect = bar ? bar.getBoundingClientRect() : null;
    return {
      x: rect && rect.width > 0 ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5,
      y: rect && rect.height > 0 ? rect.top - 10 : window.innerHeight * 0.72
    };
  }

  // 自分が攻撃したときは「敵のステージ枠だけ」を揺らす（自画面は揺らさない！）
  function triggerFoeHitShake() {
    const stageBox = document.querySelector(".pvp-stage-box");
    const portrait = document.querySelector(".pvp-foe-portrait");
    if (stageBox) {
      stageBox.classList.remove("pvp-foe-stage-hit");
      void stageBox.offsetWidth;
      stageBox.classList.add("pvp-foe-stage-hit");
      scheduleSub(() => stageBox.classList.remove("pvp-foe-stage-hit"), 520);
    }
    if (portrait) {
      portrait.classList.remove("pvp-foe-hit");
      void portrait.offsetWidth;
      portrait.classList.add("pvp-foe-hit");
      scheduleSub(() => portrait.classList.remove("pvp-foe-hit"), 560);
    }
  }

  // 相手が攻撃を仕掛けてくる前の赤発光タメ
  function triggerFoeAttackCharge() {
    const stageBox = document.querySelector(".pvp-stage-box");
    if (!stageBox) return;
    stageBox.classList.remove("pvp-foe-stage-charge");
    void stageBox.offsetWidth;
    stageBox.classList.add("pvp-foe-stage-charge");
    scheduleSub(() => stageBox.classList.remove("pvp-foe-stage-charge"), 480);
  }

  // 自分がダメージを受けたときだけ画面全体が揺れて赤く光る
  function triggerSelfDamageShake(heavy = false) {
    const target = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!target) return;
    const cls = heavy ? "pvp-self-shake-lg" : "pvp-self-shake-sm";
    target.classList.remove("pvp-self-shake-sm", "pvp-self-shake-lg");
    void target.offsetWidth;
    target.classList.add(cls);
    scheduleSub(() => target.classList.remove(cls), heavy ? 640 : 400);
  }

  function flashRedDamageVignette(strong = false) {
    const stage = getVfxStage();
    const vig = document.createElement("div");
    const spread = strong ? "95px 32px" : "70px 20px";
    vig.style.cssText = `position:absolute; inset:0; box-shadow:inset 0 0 ${spread} rgba(220,38,38,0.92); animation:pvpRedVignetteHeavy ${strong ? "0.95s" : "0.75s"} ease-out forwards;`;
    stage.appendChild(vig);
    scheduleSub(() => vig.remove(), 1000);
  }

  // 攻撃の方向（下→上＝自分から敵／上→下＝敵から自分）を光の軌跡で可視化
  function spawnDirectionalStrike(x, y, color, goingUp) {
    const stage = getVfxStage();
    const beam = document.createElement("div");
    beam.style.cssText = `
      position: absolute;
      left: ${Math.round(x)}px;
      top: ${Math.round(y)}px;
      width: 14px;
      height: 120px;
      border-radius: 999px;
      background: linear-gradient(${goingUp ? "to top" : "to bottom"}, transparent, ${color} 55%, #ffffff);
      box-shadow: 0 0 24px ${color}, 0 0 42px ${color};
      animation: ${goingUp ? "pvpProjectileUp" : "pvpProjectileDown"} 0.34s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    stage.appendChild(beam);
    scheduleSub(() => beam.remove(), 380);
  }

  function spawnAuraBurst(x, y, color) {
    const stage = getVfxStage();
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute;
      left: ${Math.round(x)}px;
      top: ${Math.round(y)}px;
      width: 130px;
      height: 130px;
      border-radius: 50%;
      border: 3px solid ${color};
      background: radial-gradient(circle, ${color}55, transparent 70%);
      box-shadow: 0 0 28px ${color};
      animation: pvpAuraPulse 0.78s ease-out forwards;
    `;
    stage.appendChild(el);
    scheduleSub(() => el.remove(), 840);
  }

  // =========================================================
  // ✨ 日本語解説付き 重厚アクションバナー（敵の顔も自分HPも隠さない中央配置）
  // =========================================================
  function createActionBanner({ isMe, actorName, icon, cardName, actionLabel, telegraphText, chips = [], stepIdx, stepTotal }) {
    const stage = getVfxStage();
    stage.querySelectorAll(".pvp-vfx-action-banner").forEach(el => el.remove());

    const sideBorder = isMe ? "#10b981" : "#f43f5e";
    const sideBg = isMe
      ? "linear-gradient(135deg, rgba(6,78,59,0.96), rgba(9,13,26,0.97))"
      : "linear-gradient(135deg, rgba(136,19,55,0.96), rgba(9,13,26,0.97))";
    const sidePillBg = isMe ? "#10b981" : "#f43f5e";

    const chipsHtml = chips.length > 0
      ? `<div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:5px;">${
          chips.map(ch => `<span style="background:rgba(250,204,21,0.18); border:1px solid #facc15; color:#fef08a; font-size:9.5px; font-weight:900; padding:1px 7px; border-radius:999px;">${esc(ch)}</span>`).join("")
        }</div>`
      : "";

    const box = document.createElement("div");
    box.className = "pvp-vfx-action-banner";
    box.style.cssText = `
      position: absolute; left: 50%; top: 47%; width: min(92vw, 370px);
      padding: 10px 13px; border-radius: 12px; border: 2px solid ${sideBorder};
      background: ${sideBg}; box-shadow: 0 12px 32px rgba(0,0,0,0.82), 0 0 22px ${sideBorder}77;
      color: #fff; text-align: left; animation: pvpBannerIn 0.24s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
        <span style="background:${sidePillBg}; color:#fff; font-size:10px; font-weight:900; padding:2px 9px; border-radius:999px;">
          ${esc(actionLabel)}
        </span>
        </div>
      <div style="font-size:14.5px; font-weight:900; margin-bottom:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
        ${icon ? `${esc(icon)} ` : ""}${esc(cardName || actorName || "行動")}
      </div>
      <div class="pvp-vfx-banner-explain" style="font-size:12px; font-weight:900; color:#fde047; line-height:1.35;">
        ${esc(telegraphText || "発動中…")}
      </div>
      ${chipsHtml}
    `;
    stage.appendChild(box);
    return box;
  }

  function resolveActionBanner(box, explainText, accentColor) {
    if (!box || !box.isConnected) return;
    const exEl = box.querySelector(".pvp-vfx-banner-explain");
    if (exEl) {
      exEl.style.fontSize = "13.5px";
      exEl.style.color = accentColor || "#fde047";
      exEl.textContent = explainText;
    }
    box.style.animation = "pvpBannerImpact 0.22s ease-out forwards";
  }

  function spawnFloatingNumber({ x, y, text, subText = "", color = "#fde047", big = false }) {
    const stage = getVfxStage();
    const jitterX = Math.round((Math.random() - 0.5) * 16);
    const jitterY = Math.round((Math.random() - 0.5) * 8);
    const dur = big ? 2100 : 1750;
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute; left: ${Math.round(x + jitterX)}px; top: ${Math.round(y + jitterY)}px;
      text-align: center; white-space: nowrap; font-weight: 900; font-style: italic;
      font-size: ${big ? "36px" : "27px"}; line-height: 1.08; color: ${color};
      text-shadow: 0 3px 0 #020617, 0 -2px 0 #020617, 2px 0 0 #020617, -2px 0 0 #020617, 0 0 22px ${color};
      animation: pvpDmgPopHeavy ${dur}ms cubic-bezier(0.18,0.89,0.32,1.15) forwards;
    `;
    el.innerHTML = `${subText ? `<div style="font-size:12px; font-style:normal; letter-spacing:0.6px; margin-bottom:2px;">${esc(subText)}</div>` : ""}${esc(text)}`;
    stage.appendChild(el);
    scheduleSub(() => el.remove(), dur + 80);
  }

  function spawnSlashImpact(x, y, color = "#facc15", big = false) {
    const stage = getVfxStage();
    const slash = document.createElement("div");
    slash.style.cssText = `
      position: absolute; left: ${Math.round(x)}px; top: ${Math.round(y)}px;
      width: ${big ? "240px" : "170px"}; height: ${big ? "12px" : "8px"}; border-radius: 999px;
      background: linear-gradient(90deg, transparent, #ffffff 35%, ${color} 65%, transparent);
      box-shadow: 0 0 26px ${color}, 0 0 48px ${color}; animation: pvpSlashHeavy 0.68s ease-out forwards;
    `;
    const ring = document.createElement("div");
    ring.style.cssText = `
      position: absolute; left: ${Math.round(x)}px; top: ${Math.round(y)}px;
      width: ${big ? "130px" : "92px"}; height: ${big ? "130px" : "92px"}; border-radius: 50%;
      border: 3.5px solid ${color}; box-shadow: 0 0 28px ${color}; animation: pvpHitRingHeavy 0.76s ease-out forwards;
    `;
    stage.appendChild(slash); stage.appendChild(ring);
    scheduleSub(() => { slash.remove(); ring.remove(); }, 820);
  }

  function spawnStampBanner(title, sub, color) {
    const stage = getVfxStage();
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute; left: 50%; top: 28%; padding: 10px 20px; border-radius: 10px;
      border: 2.5px solid #fde047; background: linear-gradient(135deg, rgba(2,6,23,0.96), ${color}dd);
      color: #fff; text-align: center; box-shadow: 0 0 34px ${color}, 0 10px 26px rgba(0,0,0,0.75);
      max-width: 92vw; animation: pvpStampHeavy 1.55s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    el.innerHTML = `
      <div style="font-size:19px; font-weight:900; font-style:italic; letter-spacing:1px; text-shadow:0 2px 8px #000;">${esc(title)}</div>
      ${sub ? `<div style="font-size:11.5px; font-weight:800; color:#fef08a; margin-top:2px;">${esc(sub)}</div>` : ""}
    `;
    stage.appendChild(el);
    scheduleSub(() => el.remove(), 1620);
  }

  function spawnExCutin({ actorName, isMe, imgUrl, dmgText, cardName }) {
    const stage = getVfxStage();
    const themeCol = isMe ? "#10b981" : "#f43f5e";
    const bgGrad = isMe
      ? "linear-gradient(90deg, #064e3b 0%, #6d28d9 48%, #f59e0b 100%)"
      : "linear-gradient(90deg, #1c050a 0%, #be123c 48%, #f43f5e 100%)";

    const bar = document.createElement("div");
    bar.style.cssText = `
      position: absolute; left: -4%; right: -4%; top: 27%; height: 118px;
      background: ${bgGrad}; border-top: 3px solid #fde047; border-bottom: 3px solid #fde047;
      box-shadow: 0 0 46px ${themeCol}, 0 14px 36px rgba(0,0,0,0.85);
      display: flex; align-items: center; justify-content: center; gap: 13px; padding: 0 28px;
      color: #fff; animation: pvpCutinHeavy 2.25s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    bar.innerHTML = `
      <div style="width:84px; height:94px; border-radius:10px; overflow:hidden; border:2.5px solid #fde047; background:#020617; flex-shrink:0; display:flex; align-items:center; justify-content:center;">
        ${imgUrl ? `<img src="${escAttr(imgUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; object-position:top center;" onerror="this.style.display='none';" />` : `<span style="font-size:34px;">🌟</span>`}
      </div>
      <div style="text-align:left; min-width:0;">
        <div style="font-size:10.5px; font-weight:900; letter-spacing:1.6px; color:#fde047;">
          ${isMe ? "▶ あなたのEX必殺発動！" : "◀ 相手のEX必殺が迫る！"}
        </div>
        <div style="font-size:19px; font-weight:900; font-style:italic; text-shadow:0 2px 8px #000; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${esc(cardName || `${actorName} 全力解放！`)}
        </div>
        ${dmgText ? `<div style="font-size:13px; font-weight:900; color:#fef08a; margin-top:2px;">${esc(dmgText)}</div>` : ""}
      </div>
    `;
    stage.appendChild(bar);
    scheduleSub(() => bar.remove(), 2320);
  }

  function clearVfxQueue() {
    clearAllTimers();
    vfxQueue = [];
    vfxRunning = false;
    vfxStepTotal = 0;
    vfxStepCurrent = 0;
    getVfxStage().innerHTML = "";
    setCinemaMode(false);
  }

  function enqueueVfx(events) {
    if (!events || !events.length) return;
    if (!vfxRunning) { vfxStepTotal = events.length; vfxStepCurrent = 0; }
    else vfxStepTotal += events.length;
    vfxQueue.push(...events);
    if (!vfxRunning) {
      setCinemaMode(true);
      vfxMainTimer = setTimeout(runNextVfx, 220);
    }
  }

  function runNextVfx() {
    if (vfxQueue.length === 0) {
      vfxRunning = false; vfxStepTotal = 0; vfxStepCurrent = 0;
      scheduleSub(() => {
        if (!vfxRunning) {
          getVfxStage().querySelectorAll(".pvp-vfx-action-banner").forEach(el => el.remove());
          setCinemaMode(false);
        }
      }, 380);
      return;
    }

    if (!document.querySelector(".pvp-arena-shell")) { clearVfxQueue(); return; }

    vfxRunning = true;
    vfxStepCurrent += 1;
    const ev = vfxQueue.shift();
    const foePos = getFoePortraitInfo();
    const mePos = getMyHpAnchor();
    const isPinch = (ev.isMe ? currentSnapMeta.foeHpRatio : currentSnapMeta.meHpRatio) <= 0.30;

    if (ev.kind === "sudden") {
      playVfxSfx("sudden");
      spawnStampBanner(`☣️ 瘴霧暴走 Lv.${ev.lv}`, `長期戦ペナルティ：${ev.sub}`, "#9333ea");
      vfxMainTimer = setTimeout(runNextVfx, 1350);
      return;
    }

    if (ev.kind === "initiative") {
      playVfxSfx("initiative");
      spawnStampBanner(
        ev.isMe ? "⚡ あなたが先制奪取！" : "⚠️ 相手が先制！",
        `${ev.isMe ? "先に行動できる" : "相手が先に動く"}（${ev.sub}）`,
        ev.isMe ? "#10b981" : "#f43f5e"
      );
      vfxMainTimer = setTimeout(runNextVfx, 1300);
      return;
    }

    if (ev.kind === "killstop") {
      playVfxSfx("killstop");
      if (ev.isMe) triggerFoeHitShake();
      else { triggerSelfDamageShake(true); flashRedDamageVignette(true); }
      spawnStampBanner(
        "💀 先手撃破・キルストップ！",
        `${ev.isMe ? "相手を撃破し、残りの行動を完全中断！" : "先手で倒され、後続行動が中断された…"}`,
        ev.isMe ? "#10b981" : "#dc2626"
      );
      vfxMainTimer = setTimeout(runNextVfx, 1800);
      return;
    }

    if (ev.kind === "justguard") {
      playVfxSfx(ev.isMe ? "declare" : "declare_foe");
      if (!ev.isMe) triggerFoeAttackCharge();
      const banner = createActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: "🛡️⚡",
        cardName: "ジャストガード反撃",
        actionLabel: ev.isMe ? "▶ あなたのカウンター！" : "◀ 相手のカウンター！",
        telegraphText: ev.isMe ? "相手の攻撃を受け流して反撃…！" : "防御で受け流され、反撃が来る…！",
        chips: ["被ダメ-25%", "EX+15%", "次T AP+1"],
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal
      });
      scheduleSub(() => {
        playVfxSfx("justguard");
        spawnStampBanner("🛡️ ジャストガード成功！", "完璧な受け流し反撃 ＆ EX+15%・次T AP+1", "#0284c7");
        if (ev.isMe) {
          resolveActionBanner(banner, `相手へ ${ev.amount.toLocaleString()} カウンターダメージ！`, "#7dd3fc");
          spawnDirectionalStrike(foePos.x, foePos.y, "#38bdf8", true);
          triggerFoeHitShake();
          spawnSlashImpact(foePos.x, foePos.y, "#38bdf8", true);
          spawnFloatingNumber({ x: foePos.x, y: foePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🛡️ 反撃HIT!", color: "#7dd3fc", big: true });
        } else {
          resolveActionBanner(banner, `反撃で ${ev.amount.toLocaleString()} ダメージを受けた！`, "#fda4af");
          spawnDirectionalStrike(mePos.x, mePos.y, "#fb7185", false);
          triggerSelfDamageShake(true);
          flashRedDamageVignette(true);
          spawnSlashImpact(mePos.x, mePos.y, "#fb7185", true);
          spawnFloatingNumber({ x: mePos.x, y: mePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🛡️ 相手反撃被弾", color: "#fb7185", big: true });
        }
      }, 450);
      vfxMainTimer = setTimeout(runNextVfx, 1900);
      return;
    }

    if (ev.kind === "ex") {
      playVfxSfx("ex_charge");
      if (!ev.isMe) triggerFoeAttackCharge();
      const banner = createActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: "🌟",
        cardName: ev.cardName || "EX必殺・全力解放",
        actionLabel: ev.isMe ? "▶ あなたのEX必殺！" : "◀ 相手のEX必殺！",
        telegraphText: ev.isMe ? "全力解放チャージ中……！" : "相手のEX必殺が迫る……！",
        chips: ["防壁50%貫通", "超絶威力"],
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal
      });
      spawnExCutin({
        actorName: ev.actorName,
        cardName: ev.cardName,
        isMe: ev.isMe,
        imgUrl: ev.isMe ? getMyLeadImgUrl() : foePos.imgUrl,
        dmgText: ev.isMe ? `相手へ ${ev.amount.toLocaleString()} ダメージ!!` : `あなたが ${ev.amount.toLocaleString()} 被ダメージ!!`
      });
      scheduleSub(() => {
        playVfxSfx("ex_impact");
        if (ev.isMe) {
          resolveActionBanner(banner, `相手へ ${ev.amount.toLocaleString()} EXダメージ！！`, "#fde047");
          spawnDirectionalStrike(foePos.x, foePos.y, "#fde047", true);
          triggerFoeHitShake();
          spawnSlashImpact(foePos.x, foePos.y, "#fde047", true);
          spawnFloatingNumber({ x: foePos.x, y: foePos.y - 10, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 相手へEX直撃!", color: "#fde047", big: true });
        } else {
          resolveActionBanner(banner, `EX必殺で ${ev.amount.toLocaleString()} ダメージを受けた！`, "#fda4af");
          spawnDirectionalStrike(mePos.x, mePos.y, "#f43f5e", false);
          triggerSelfDamageShake(true);
          flashRedDamageVignette(true);
          spawnSlashImpact(mePos.x, mePos.y, "#f43f5e", true);
          spawnFloatingNumber({ x: mePos.x, y: mePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 相手EX被弾!", color: "#fb7185", big: true });
        }
        if (isPinch) scheduleSub(() => playVfxSfx("pinch"), 320);
      }, 860);
      vfxMainTimer = setTimeout(runNextVfx, 2650);
      return;
    }

    if (ev.kind === "damage") {
      const col = ev.color || (ev.isMe ? "#fde047" : "#fb7185");
      const isSpecial = !!(ev.reaction || ev.isGuardBreak || ev.isChain3);
      const telegraphMs = isSpecial ? 520 : 420;
      const totalWaitMs = isSpecial ? 1950 : 1480;

      const chips = [];
      if (ev.isAdv) chips.push("共鳴有利 +12%");
      if (ev.isChain3) chips.push("3連チェイン +25%");
      if (ev.reaction) chips.push(ev.reaction);
      if (ev.isGuardBreak) chips.push("💥防壁粉砕→相手攻撃-35%");
      else if (ev.shieldNote) chips.push(ev.shieldNote);

      playVfxSfx(ev.isMe ? "declare" : "declare_foe");
      if (!ev.isMe) triggerFoeAttackCharge();

      const banner = createActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: ev.icon || "⚔️",
        cardName: ev.cardName || "攻撃",
        actionLabel: ev.isMe
          ? (ev.isGuardBreak ? "▶ あなたの崩し！" : "▶ あなたの攻撃！")
          : (ev.isGuardBreak ? "◀ 相手の崩し！" : "◀ 相手の攻撃！"),
        telegraphText: ev.isMe ? "相手を狙って攻撃を発動……！" : "相手の攻撃がこちらへ迫る……！",
        chips,
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal
      });

      scheduleSub(() => {
        if (ev.isGuardBreak) {
          playVfxSfx("break");
          spawnStampBanner("💥 防壁粉砕・体勢崩し！", ev.isMe ? "相手の防壁を割り、攻撃力を-35%低下！" : "防壁を割られ、同ターン攻撃力-35%…", "#f59e0b");
        } else if (ev.reaction) {
          playVfxSfx("heavy");
          spawnStampBanner(ev.reaction, ev.isMe ? "元素反応が炸裂！" : "相手の元素反応を受けた！", col);
        } else if (ev.isChain3) {
          playVfxSfx("heavy");
          spawnStampBanner("🔥 3連チェイン発動！", "3枚目の威力+25% ＆ EXゲージ+15%", "#ec4899");
        } else {
          playVfxSfx("hit");
        }

        if (ev.isMe) {
          // 自分が殴る：下→上への軌跡＋相手枠だけ振動（自分の画面は揺らさない！）
          resolveActionBanner(banner, `相手へ ${ev.amount.toLocaleString()} ダメージを与えた！`, "#fde047");
          spawnDirectionalStrike(foePos.x, foePos.y, col, true);
          triggerFoeHitShake();
          spawnSlashImpact(foePos.x, foePos.y, col, isSpecial);
          spawnFloatingNumber({
            x: foePos.x,
            y: foePos.y,
            text: `-${ev.amount.toLocaleString()}`,
            subText: ev.reaction || (ev.isGuardBreak ? "💥防壁粉砕!" : "HIT!"),
            color: isSpecial ? "#fde047" : "#ffffff",
            big: isSpecial
          });
        } else {
          // 自分が殴られる：上→下への赤い斬撃＋自画面振動＋赤ビネット
          resolveActionBanner(banner, `あなたが ${ev.amount.toLocaleString()} ダメージを受けた！`, "#fda4af");
          spawnDirectionalStrike(mePos.x, mePos.y, "#fb7185", false);
          triggerSelfDamageShake(isSpecial || isPinch);
          flashRedDamageVignette(isSpecial || isPinch);
          spawnSlashImpact(mePos.x, mePos.y, "#fb7185", isSpecial);
          spawnFloatingNumber({
            x: mePos.x,
            y: mePos.y,
            text: `-${ev.amount.toLocaleString()}`,
            subText: ev.reaction || (ev.isGuardBreak ? "💥防壁粉砕被弾" : "被ダメージ"),
            color: "#fb7185",
            big: isSpecial
          });
        }
        if (isPinch) scheduleSub(() => playVfxSfx("pinch"), 340);
      }, telegraphMs);

      vfxMainTimer = setTimeout(runNextVfx, totalWaitMs);
      return;
    }

    // 防壁・回復・バフ
    playVfxSfx(ev.isMe ? "declare" : "declare_foe");
    const pos = ev.isMe ? mePos : foePos;
    const isShield = ev.kind === "shield";
    const isHeal = ev.kind === "heal";

    const banner = createActionBanner({
      isMe: ev.isMe,
      actorName: ev.actorName,
      icon: ev.icon || (isShield ? "🛡️" : (isHeal ? "💚" : "✨")),
      cardName: ev.cardName || (isShield ? "防壁展開" : (isHeal ? "HP回復" : "次撃強化")),
      actionLabel: ev.isMe ? "▶ あなたの戦術展開" : "◀ 相手の戦術展開",
      telegraphText: isShield ? "防壁を展開中……" : (isHeal ? "小隊HPを回復中……" : "次撃パワーを集中中……"),
      stepIdx: vfxStepCurrent,
      stepTotal: vfxStepTotal
    });

    scheduleSub(() => {
      if (isShield) {
        playVfxSfx("shield");
        spawnAuraBurst(pos.x, pos.y, "#38bdf8");
        resolveActionBanner(banner, `${ev.isMe ? "あなた" : "相手"}に防壁 +${ev.amount.toLocaleString()} を展開！`, "#7dd3fc");
        spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "🛡️ 防壁展開", color: "#38bdf8", big: false });
      } else if (isHeal) {
        playVfxSfx("heal");
        spawnAuraBurst(pos.x, pos.y, "#34d399");
        resolveActionBanner(banner, `${ev.isMe ? "あなた" : "相手"}のHPが +${ev.amount.toLocaleString()} 回復！`, "#6ee7b7");
        spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "💚 HP回復", color: "#34d399", big: false });
      } else {
        playVfxSfx("buff");
        spawnAuraBurst(pos.x, pos.y, "#c084fc");
        resolveActionBanner(banner, `${ev.isMe ? "あなた" : "相手"}の次の攻撃が +${ev.amount}% 強化！`, "#e9d5ff");
        spawnFloatingNumber({ x: pos.x, y: pos.y, text: `ATK +${ev.amount}%`, subText: "✨ 次撃強化", color: "#c084fc", big: false });
      }
    }, 320);

    vfxMainTimer = setTimeout(runNextVfx, 1180);
  }

  function readCurrentBattleSnapshot() {
    const shell = document.querySelector(".pvp-arena-shell");
    if (!shell || shell.offsetParent === null) return null;
    const turnTxt = (shell.querySelector(".pvp-turn-pill")?.textContent || "").trim();

    // ヘッダー内の「[模擬戦] 相手名」divから相手名だけを正確に抽出
    let foeName = "";
    const topEl = shell.querySelector(".pvp-arena-top");
    if (topEl) {
      const nameDiv = Array.from(topEl.querySelectorAll("div")).find(d => /\[[^\]]+\]/.test(d.textContent || "") && d.children.length === 0);
      const srcTxt = (nameDiv?.textContent || topEl.textContent || "").replace(turnTxt, "").trim();
      const foeMatch = srcTxt.match(/\[[^\]]+\]\s*(.+?)(?:\s*残\d+s|\s*👁️|\s*🔊|\s*🔇|\s*降参|\s*戻る|$)/);
      foeName = (foeMatch ? foeMatch[1] : "").trim();
    }

    const fullText = shell.textContent || "";
    const foeHpM = fullText.match(/(?:^|[^隊])HP\s*([\d,]+)\s*\/\s*([\d,]+)/);
    const meHpM = fullText.match(/小隊HP\s*([\d,]+)\s*\/\s*([\d,]+)/);
    const foeHp = foeHpM ? Number(foeHpM[1].replace(/,/g, "")) : 0;
    const foeMaxHp = foeHpM ? Math.max(1, Number(foeHpM[2].replace(/,/g, ""))) : 10000;
    const meHp = meHpM ? Number(meHpM[1].replace(/,/g, "")) : 0;
    const meMaxHp = meHpM ? Math.max(1, Number(meHpM[2].replace(/,/g, ""))) : 10000;

    const logEls = Array.from(shell.querySelectorAll(".pvp-log-box > div"));
    const logs = logEls.map(d => (d.textContent || "").trim()).filter(Boolean);
    const finished = /VICTORY！！|DEFEAT…/.test(fullText);

    return {
      key: `${turnTxt}|${finished ? "FIN" : "RUN"}|${logs.join("||")}`,
      turnTxt, foeName, myName: getMyPlayerName(), foeHp, foeMaxHp, meHp, meMaxHp, logs, finished
    };
  }

  function parseEventsFromLogs(snap, prevSnap) {
    const events = [];
    const myName = snap.myName;
    const foeName = snap.foeName;
    const foeHpDrop = Math.max(0, (prevSnap?.foeHp || 0) - snap.foeHp);
    const meHpDrop = Math.max(0, (prevSnap?.meHp || 0) - snap.meHp);
    let parsedDmgToFoe = 0, parsedDmgToMe = 0;

    const isActorMe = (actorStr) => {
      const a = String(actorStr || "").trim();
      if (!a) return true;
      if (a.includes("アークAI") || a.includes("仮想教官")) return false;
      if (myName && a === myName) return true;
      if (foeName && a === foeName) return false;
      if (foeName && foeName.length >= 2 && a.includes(foeName) && (!myName || !a.includes(myName))) return false;
      return true;
    };

    snap.logs.forEach(line => {
      const sudM = line.match(/【瘴霧暴走 Lv\.(\d+)】(.+)$/);
      if (sudM) { events.push({ kind: "sudden", lv: Number(sudM[1]), sub: sudM[2].trim() }); return; }

      const initM = line.match(/【先制】(.+?)が先手を奪取！(?:（(.+?)）)?/);
      if (initM) {
        const actorName = initM[1].trim();
        events.push({ kind: "initiative", actorName, isMe: isActorMe(actorName), sub: initM[2] || "" });
        return;
      }

      const jgM = line.match(/【ジャストガード】(.+?)の完璧な受け流し！反撃\s*→\s*([\d,]+)\s*DMG/);
      if (jgM) {
        const actorName = jgM[1].trim();
        const amount = Number(jgM[2].replace(/,/g, ""));
        const isMe = isActorMe(actorName);
        if (isMe) parsedDmgToFoe += amount; else parsedDmgToMe += amount;
        events.push({ kind: "justguard", actorName, isMe, amount });
        return;
      }

      const ksM = line.match(/【キルストップ】(.+?)が先手で撃破/);
      if (ksM) {
        const actorName = ksM[1].trim();
        events.push({ kind: "killstop", actorName, isMe: isActorMe(actorName) });
        return;
      }

      const exM = line.match(/【EX必殺】(.+?)の全力解放！\s*→\s*([\d,]+)\s*DMG(?:！（(.+?)）)?/);
      if (exM) {
        const actorName = exM[1].trim();
        const amount = Number(exM[2].replace(/,/g, ""));
        const isMe = isActorMe(actorName);
        if (isMe) parsedDmgToFoe += amount; else parsedDmgToMe += amount;
        events.push({ kind: "ex", actorName, cardName: (exM[3] || "").trim(), isMe, amount });
        return;
      }

      const dmgM = line.match(/^(\S+)\s+(.+?)『(.+?)』(.*?)→\s*([\d,]+)\s*DMG(.*)$/);
      if (dmgM) {
        const icon = dmgM[1], actorName = dmgM[2].trim(), cardName = dmgM[3].trim();
        const mid = dmgM[4] || "", amount = Number(dmgM[5].replace(/,/g, "")), tail = dmgM[6] || "";
        const isMe = isActorMe(actorName);
        if (isMe) parsedDmgToFoe += amount; else parsedDmgToMe += amount;
        const reactM = mid.match(/([🔥❄️💧⚡🌪️🪨]+【[^】]+】)/);
        const isChain3 = mid.includes("[3連!]"), isAdv = mid.includes("[有利]"), isGuardBreak = tail.includes("防壁粉砕");
        const shAbsM = tail.match(/（(防壁[^）]+)）/);
        const shieldNote = isGuardBreak ? "💥防壁粉砕" : (shAbsM ? `🛡️${shAbsM[1]}` : "");
        events.push({
          kind: "damage", icon, actorName, cardName, isMe, amount,
          color: ELEM_COLOR[icon] || (isMe ? "#fde047" : "#fb7185"),
          reaction: reactM ? reactM[1] : "", isChain3, isAdv, isGuardBreak, shieldNote
        });
        return;
      }

      const shM = line.match(/^(\S+)\s+(.+?)『(.+?)』防壁\s*\+([\d,]+)/);
      if (shM) { events.push({ kind: "shield", icon: shM[1], actorName: shM[2].trim(), cardName: shM[3].trim(), isMe: isActorMe(shM[2]), amount: Number(shM[4].replace(/,/g, "")) }); return; }

      const hlM = line.match(/^💚\s+(.+?)『(.+?)』HP\s*\+([\d,]+)/);
      if (hlM) { events.push({ kind: "heal", icon: "💚", actorName: hlM[1].trim(), cardName: hlM[2].trim(), isMe: isActorMe(hlM[1]), amount: Number(hlM[3].replace(/,/g, "")) }); return; }

      const bfM = line.match(/^✨\s+(.+?)『(.+?)』次撃強化\s*\+(\d+)%/);
      if (bfM) { events.push({ kind: "buff", icon: "✨", actorName: bfM[1].trim(), cardName: bfM[2].trim(), isMe: isActorMe(bfM[1]), amount: Number(bfM[3]) }); }
    });

    if (foeHpDrop > 0 && parsedDmgToFoe === 0) events.unshift({ kind: "damage", icon: "⚔️", actorName: myName, cardName: "攻撃", isMe: true, amount: foeHpDrop, color: "#fde047" });
    if (meHpDrop > 0 && parsedDmgToMe === 0) events.push({ kind: "damage", icon: "⚔️", actorName: foeName, cardName: "相手の攻撃", isMe: false, amount: meHpDrop, color: "#fb7185" });
    return events;
  }

  function inspectArenaDom() {
    const snap = readCurrentBattleSnapshot();
    if (!snap) { lastBattleSnap = null; clearVfxQueue(); return; }
    currentSnapMeta = { foeHpRatio: snap.foeHp / Math.max(1, snap.foeMaxHp), meHpRatio: snap.meHp / Math.max(1, snap.meMaxHp) };
    if (!lastBattleSnap) { lastBattleSnap = snap; return; }
    if (snap.key === lastBattleSnap.key) return;
    const prev = lastBattleSnap;
    lastBattleSnap = snap;
    const isIntroOnly = snap.logs.length === 1 && /マッチング成立|模擬戦開始|入室！/.test(snap.logs[0]);
    if (isIntroOnly) return;
    const events = parseEventsFromLogs(snap, prev);
    if (events.length > 0) enqueueVfx(events);
  }

  function installObserver() {
    ensureVfxStyleAndLayer();
    if (document._pvpVfxObserver) return;
    let timer = null;
    const obs = new MutationObserver(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(inspectArenaDom, 25);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    document._pvpVfxObserver = obs;
    inspectArenaDom();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installObserver);
  else installObserver();
})();
        
