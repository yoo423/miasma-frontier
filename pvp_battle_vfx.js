// =========================================================
// 💥 オンライン対戦：重厚2段階演出（暗転・宣言タメ→着弾・先制・ジャストガード・キルストップ・EX）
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
        0%   { transform: translate(-50%, 18px) scale(0.42); opacity: 0; }
        10%  { transform: translate(-50%, -14px) scale(1.34); opacity: 1; }
        22%  { transform: translate(-50%, -22px) scale(1.0); opacity: 1; }
        78%  { transform: translate(-50%, -30px) scale(1.02); opacity: 1; }
        100% { transform: translate(-50%, -66px) scale(0.92); opacity: 0; }
      }
      @keyframes pvpBannerIn {
        0%   { transform: translate(-50%, -18px) scale(0.92); opacity: 0; }
        100% { transform: translate(-50%, 0) scale(1.0); opacity: 1; }
      }
      @keyframes pvpBannerImpact {
        0%   { transform: translate(-50%, 0) scale(1.07); }
        100% { transform: translate(-50%, 0) scale(1.0); }
      }
      @keyframes pvpSlashHeavy {
        0%   { transform: translate(-50%,-50%) rotate(-28deg) scaleX(0.05); opacity: 0; }
        16%  { transform: translate(-50%,-50%) rotate(-28deg) scaleX(1.22); opacity: 1; }
        60%  { transform: translate(-50%,-50%) rotate(-28deg) scaleX(1.42); opacity: 0.92; }
        100% { transform: translate(-50%,-50%) rotate(-28deg) scaleX(1.62); opacity: 0; }
      }
      @keyframes pvpHitRingHeavy {
        0%   { opacity: 0.95; transform: translate(-50%,-50%) scale(0.35); }
        45%  { opacity: 0.72; transform: translate(-50%,-50%) scale(1.35); }
        100% { opacity: 0; transform: translate(-50%,-50%) scale(2.25); }
      }
      @keyframes pvpImpactFlash {
        0%   { opacity: 0.44; }
        100% { opacity: 0; }
      }
      @keyframes pvpCutinHeavy {
        0%   { transform: translateX(-108%) skewX(-10deg); opacity: 0; }
        12%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
        84%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
        100% { transform: translateX(108%) skewX(-10deg); opacity: 0; }
      }
      @keyframes pvpStampHeavy {
        0%   { transform: translate(-50%,-50%) scale(2.4) rotate(-8deg); opacity: 0; }
        16%  { transform: translate(-50%,-50%) scale(0.95) rotate(2deg); opacity: 1; }
        80%  { transform: translate(-50%,-50%) scale(1.03) rotate(0deg); opacity: 1; }
        100% { transform: translate(-50%,-50%) scale(1.16) rotate(0deg); opacity: 0; }
      }
      @keyframes pvpArenaShakeSm {
        0%,100% { transform: translate(0,0); }
        20% { transform: translate(-5px, 3px); }
        45% { transform: translate(5px, -4px); }
        70% { transform: translate(-3px, -2px); }
      }
      @keyframes pvpArenaShakeLg {
        0%,100% { transform: translate(0,0); }
        12% { transform: translate(-11px, 6px); }
        28% { transform: translate(11px, -7px); }
        46% { transform: translate(-8px, -5px); }
        64% { transform: translate(8px, 5px); }
        82% { transform: translate(-4px, 2px); }
      }
      @keyframes pvpRedVignetteHeavy {
        0%   { opacity: 0.88; }
        35%  { opacity: 0.62; }
        100% { opacity: 0; }
      }
      @keyframes pvpPortraitHitHeavy {
        0%   { filter: brightness(2.8) contrast(1.4); transform: scale(1.08) translateX(6px); }
        25%  { filter: brightness(1.5) saturate(1.6); transform: translateX(-7px); }
        55%  { filter: brightness(1.15); transform: translateX(3px); }
        100% { filter: brightness(1); transform: scale(1) translateX(0); }
      }
      #pvp-vfx-layer { position: fixed; inset: 0; pointer-events: none; z-index: 2350; overflow: hidden; }
      #pvp-vfx-cine-dim {
        position: absolute; inset: 0;
        background: radial-gradient(circle at 50% 42%, rgba(2,6,23,0.18), rgba(2,6,23,0.62) 85%);
        opacity: 0; transition: opacity 0.28s ease;
      }
      #pvp-vfx-cine-dim.active { opacity: 1; }
      .pvp-cine-bar { position: absolute; left: 0; right: 0; height: 22px; background: #020617; transform: scaleY(0); transition: transform 0.28s ease; }
      .pvp-cine-bar.top { top: 0; transform-origin: top; border-bottom: 1.5px solid rgba(250,204,21,0.55); }
      .pvp-cine-bar.bottom { bottom: 0; transform-origin: bottom; border-top: 1.5px solid rgba(250,204,21,0.55); }
      #pvp-vfx-cine-dim.active .pvp-cine-bar { transform: scaleY(1); }
      #pvp-vfx-skip-btn {
        position: absolute; right: 12px; bottom: 30px; pointer-events: auto;
        background: rgba(15,23,42,0.88); color: #fde047;
        border: 1.5px solid rgba(250,204,21,0.75); border-radius: 999px;
        padding: 5px 12px; font-size: 10.5px; font-weight: 900; cursor: pointer;
        display: none; box-shadow: 0 4px 14px rgba(0,0,0,0.55);
      }
      .pvp-shake-sm { animation: pvpArenaShakeSm 0.36s ease-out; }
      .pvp-shake-lg { animation: pvpArenaShakeLg 0.62s ease-out; }
      .pvp-foe-hit  { animation: pvpPortraitHitHeavy 0.54s ease-out; }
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

    if (kind === "declare") { tone(92, 46, 0.24, "sine", 0.20); tone(660, 440, 0.08, "triangle", 0.05, 0.02); }
    else if (kind === "declare_foe") { tone(78, 38, 0.26, "sawtooth", 0.11); tone(311, 277, 0.14, "square", 0.04, 0.03); }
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

  function getMyPlayerName() {
    if (typeof state !== "undefined" && state) {
      const n = state.playerName || state.captainName || state.commanderName || state.userName || state.name || state.profile?.name;
      if (n && String(n).trim()) return String(n).trim();
    }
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
      y: rect && rect.height > 0 ? rect.top + rect.height / 2 : window.innerHeight * 0.27,
      imgUrl: img?.getAttribute("src") || ""
    };
  }

  function getMyHpAnchor() {
    const bar = document.querySelector(".pvp-hp-bar-me");
    const rect = bar ? bar.getBoundingClientRect() : null;
    return {
      x: rect && rect.width > 0 ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5,
      y: rect && rect.height > 0 ? rect.top - 14 : window.innerHeight * 0.67
    };
  }

  function triggerShake(heavy = false) {
    const target = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!target) return;
    const cls = heavy ? "pvp-shake-lg" : "pvp-shake-sm";
    target.classList.remove("pvp-shake-sm", "pvp-shake-lg");
    void target.offsetWidth;
    target.classList.add(cls);
    scheduleSub(() => target.classList.remove(cls), heavy ? 660 : 400);
  }

  function flashFoePortrait() {
    const el = document.querySelector(".pvp-foe-portrait");
    if (!el) return;
    el.classList.remove("pvp-foe-hit");
    void el.offsetWidth;
    el.classList.add("pvp-foe-hit");
    scheduleSub(() => el.classList.remove("pvp-foe-hit"), 580);
  }

  function flashScreenImpact(color = "#ffffff") {
    const stage = getVfxStage();
    const fl = document.createElement("div");
    fl.style.cssText = `position:absolute; inset:0; background:${color}; animation:pvpImpactFlash 0.36s ease-out forwards;`;
    stage.appendChild(fl);
    scheduleSub(() => fl.remove(), 400);
  }

  function flashRedDamageVignette(strong = false) {
    const stage = getVfxStage();
    const vig = document.createElement("div");
    const spread = strong ? "95px 30px" : "70px 20px";
    vig.style.cssText = `position:absolute; inset:0; box-shadow:inset 0 0 ${spread} rgba(220,38,38,0.92); animation:pvpRedVignetteHeavy ${strong ? "0.95s" : "0.75s"} ease-out forwards;`;
    stage.appendChild(vig);
    scheduleSub(() => vig.remove(), 1000);
  }

  function createActionBanner({ isMe, actorName, icon, cardName, phaseLabel, stepIdx, stepTotal }) {
    const stage = getVfxStage();
    stage.querySelectorAll(".pvp-vfx-action-banner").forEach(el => el.remove());

    const sideBorder = isMe ? "#10b981" : "#f43f5e";
    const sideBg = isMe
      ? "linear-gradient(135deg, rgba(6,78,59,0.96), rgba(9,13,26,0.97))"
      : "linear-gradient(135deg, rgba(136,19,55,0.96), rgba(9,13,26,0.97))";
    const sideLabel = isMe ? "▶ YOUR ACTION" : "◀ ENEMY ACTION";
    const sidePillBg = isMe ? "#10b981" : "#f43f5e";

    const box = document.createElement("div");
    box.className = "pvp-vfx-action-banner";
    box.style.cssText = `
      position: absolute; left: 50%; top: 10%; width: min(92vw, 360px);
      padding: 10px 13px; border-radius: 12px; border: 2px solid ${sideBorder};
      background: ${sideBg}; box-shadow: 0 12px 30px rgba(0,0,0,0.78), 0 0 22px ${sideBorder}77;
      color: #fff; text-align: left; animation: pvpBannerIn 0.24s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
        <span style="background:${sidePillBg}; color:#fff; font-size:9.5px; font-weight:900; letter-spacing:0.8px; padding:2px 9px; border-radius:999px;">${sideLabel}</span>
        <span style="font-size:10px; font-weight:900; color:#cbd5e1;">${esc(phaseLabel)} ${stepTotal > 1 ? `｜ ${stepIdx} / ${stepTotal}` : ""}</span>
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
        <div style="min-width:0; flex:1;">
          <div style="font-size:14.5px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${icon ? `${esc(icon)} ` : ""}${esc(cardName || actorName || "行動")}
          </div>
          <div style="font-size:10px; color:#94a3b8; margin-top:1px;">${esc(actorName || "")}</div>
        </div>
        <div class="pvp-vfx-banner-res" style="font-size:11px; font-weight:900; color:#fde047; letter-spacing:1px; flex-shrink:0;">LOCK ON…</div>
      </div>
    `;
    stage.appendChild(box);
    return box;
  }

  function resolveActionBanner(box, resultText, accentColor) {
    if (!box || !box.isConnected) return;
    const resEl = box.querySelector(".pvp-vfx-banner-res");
    if (resEl) {
      resEl.style.fontSize = "15px";
      resEl.style.color = accentColor || "#fde047";
      resEl.textContent = resultText;
    }
    box.style.animation = "pvpBannerImpact 0.22s ease-out forwards";
  }

  function spawnFloatingNumber({ x, y, text, subText = "", color = "#fde047", big = false }) {
    const stage = getVfxStage();
    const jitterX = Math.round((Math.random() - 0.5) * 18);
    const jitterY = Math.round((Math.random() - 0.5) * 10);
    const dur = big ? 2100 : 1750;
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute; left: ${Math.round(x + jitterX)}px; top: ${Math.round(y + jitterY)}px;
      text-align: center; white-space: nowrap; font-weight: 900; font-style: italic;
      font-size: ${big ? "36px" : "27px"}; line-height: 1.08; color: ${color};
      text-shadow: 0 3px 0 #020617, 0 -2px 0 #020617, 2px 0 0 #020617, -2px 0 0 #020617, 0 0 22px ${color};
      animation: pvpDmgPopHeavy ${dur}ms cubic-bezier(0.18,0.89,0.32,1.15) forwards;
    `;
    el.innerHTML = `${subText ? `<div style="font-size:12px; font-style:normal; letter-spacing:0.8px; margin-bottom:2px;">${esc(subText)}</div>` : ""}${esc(text)}`;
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
      position: absolute; left: 50%; top: 41%; padding: 10px 22px; border-radius: 10px;
      border: 2.5px solid #fde047; background: linear-gradient(135deg, rgba(2,6,23,0.96), ${color}dd);
      color: #fff; text-align: center; box-shadow: 0 0 34px ${color}, 0 10px 26px rgba(0,0,0,0.75);
      white-space: nowrap; animation: pvpStampHeavy 1.55s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    el.innerHTML = `
      <div style="font-size:20px; font-weight:900; font-style:italic; letter-spacing:1.2px; text-shadow:0 2px 8px #000;">${esc(title)}</div>
      ${sub ? `<div style="font-size:11.5px; font-weight:800; color:#fef08a; margin-top:2px;">${esc(sub)}</div>` : ""}
    `;
    stage.appendChild(el);
    scheduleSub(() => el.remove(), 1620);
  }

  function spawnExCutin({ actorName, isMe, imgUrl, dmgText, cardName }) {
    const stage = getVfxStage();
    const themeCol = isMe ? "#f59e0b" : "#f43f5e";
    const bgGrad = isMe
      ? "linear-gradient(90deg, #090d1a 0%, #6d28d9 42%, #f59e0b 100%)"
      : "linear-gradient(90deg, #1c050a 0%, #be123c 48%, #f43f5e 100%)";

    const bar = document.createElement("div");
    bar.style.cssText = `
      position: absolute; left: -4%; right: -4%; top: 32%; height: 118px;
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
        <div style="font-size:10.5px; font-weight:900; letter-spacing:2.4px; color:#fde047;">🌟 EX ULTIMATE BURST</div>
        <div style="font-size:20px; font-weight:900; font-style:italic; text-shadow:0 2px 8px #000; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${esc(actorName)} ${cardName ? `『${esc(cardName)}』` : "全力解放！"}
        </div>
        ${dmgText ? `<div style="font-size:13.5px; font-weight:900; color:#fef08a; margin-top:2px;">→ ${esc(dmgText)}</div>` : ""}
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
      }, 360);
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
      triggerShake(false);
      spawnStampBanner(`☣️ 瘴霧暴走 Lv.${ev.lv}`, ev.sub, "#9333ea");
      vfxMainTimer = setTimeout(runNextVfx, 1300);
      return;
    }

    if (ev.kind === "initiative") {
      playVfxSfx("initiative");
      spawnStampBanner(ev.isMe ? "⚡ FIRST STRIKE!!" : "⚠️ ENEMY FIRST STRIKE", `${ev.actorName} が先制！（${ev.sub}）`, ev.isMe ? "#10b981" : "#f43f5e");
      vfxMainTimer = setTimeout(runNextVfx, 1250);
      return;
    }

    if (ev.kind === "killstop") {
      playVfxSfx("killstop");
      triggerShake(true);
      flashScreenImpact("rgba(250,204,21,0.55)");
      spawnStampBanner("💀 KILL STOP!!", `${ev.actorName} が先手で撃破・後続中断！`, "#dc2626");
      vfxMainTimer = setTimeout(runNextVfx, 1750);
      return;
    }

    if (ev.kind === "justguard") {
      playVfxSfx("declare");
      const banner = createActionBanner({
        isMe: ev.isMe, actorName: ev.actorName, icon: "🛡️⚡", cardName: "ジャストガード反撃",
        phaseLabel: "COUNTER", stepIdx: vfxStepCurrent, stepTotal: vfxStepTotal
      });
      scheduleSub(() => {
        playVfxSfx("justguard");
        triggerShake(true);
        flashScreenImpact("rgba(56,189,248,0.48)");
        resolveActionBanner(banner, `${ev.amount.toLocaleString()} DMG`, "#7dd3fc");
        spawnStampBanner("🛡️ JUST GUARD!!", "受け流し反撃 ＆ EX+15%・次T AP+1!", "#0284c7");
        if (ev.isMe) {
          flashFoePortrait();
          spawnSlashImpact(foePos.x, foePos.y, "#38bdf8", true);
          spawnFloatingNumber({ x: foePos.x, y: foePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🛡️ COUNTER!", color: "#7dd3fc", big: true });
        } else {
          flashRedDamageVignette(true);
          spawnFloatingNumber({ x: mePos.x, y: mePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🛡️ 相手反撃!", color: "#fb7185", big: true });
        }
      }, 420);
      vfxMainTimer = setTimeout(runNextVfx, 1850);
      return;
    }

    if (ev.kind === "ex") {
      playVfxSfx("ex_charge");
      const banner = createActionBanner({
        isMe: ev.isMe, actorName: ev.actorName, icon: "🌟", cardName: ev.cardName || "EX必殺・全力解放",
        phaseLabel: "EX BURST", stepIdx: vfxStepCurrent, stepTotal: vfxStepTotal
      });
      spawnExCutin({ actorName: ev.actorName, cardName: ev.cardName, isMe: ev.isMe, imgUrl: ev.isMe ? getMyLeadImgUrl() : foePos.imgUrl, dmgText: `${ev.amount.toLocaleString()} DMG!!` });
      scheduleSub(() => {
        playVfxSfx("ex_impact");
        triggerShake(true);
        flashScreenImpact(ev.isMe ? "rgba(253,224,71,0.55)" : "rgba(244,63,94,0.5)");
        resolveActionBanner(banner, `${ev.amount.toLocaleString()} DMG!!`, "#fde047");
        if (ev.isMe) {
          flashFoePortrait();
          spawnSlashImpact(foePos.x, foePos.y, "#fde047", true);
          spawnFloatingNumber({ x: foePos.x, y: foePos.y - 10, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 EX必殺!", color: "#fde047", big: true });
        } else {
          flashRedDamageVignette(true);
          spawnFloatingNumber({ x: mePos.x, y: mePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 相手EX必殺!", color: "#fb7185", big: true });
        }
        if (isPinch) scheduleSub(() => playVfxSfx("pinch"), 320);
      }, 850);
      vfxMainTimer = setTimeout(runNextVfx, 2650);
      return;
    }

    if (ev.kind === "damage") {
      const col = ev.color || (ev.isMe ? "#fde047" : "#fb7185");
      const isSpecial = !!(ev.reaction || ev.isGuardBreak || ev.isChain3);
      const telegraphMs = isSpecial ? 540 : 420;
      const totalWaitMs = isSpecial ? 1950 : 1450;

      playVfxSfx(ev.isMe ? "declare" : "declare_foe");
      const banner = createActionBanner({
        isMe: ev.isMe, actorName: ev.actorName, icon: ev.icon || "⚔️", cardName: ev.cardName || "攻撃",
        phaseLabel: ev.isGuardBreak ? "GUARD BREAK" : (ev.reaction ? "REACTION" : "ATTACK"),
        stepIdx: vfxStepCurrent, stepTotal: vfxStepTotal
      });

      scheduleSub(() => {
        resolveActionBanner(banner, `${ev.amount.toLocaleString()} DMG${ev.shieldNote ? ` ${ev.shieldNote}` : ""}`, ev.isMe ? "#fde047" : "#fda4af");
        if (ev.isGuardBreak) {
          playVfxSfx("break"); triggerShake(true); flashScreenImpact("rgba(245,158,11,0.45)");
          spawnStampBanner("💥 GUARD BREAK!!", "防壁粉砕 ＆ 相手攻撃 -35%!", "#f59e0b");
        } else if (ev.reaction) {
          playVfxSfx("heavy"); triggerShake(true); flashScreenImpact(`${col}55`);
          spawnStampBanner(ev.reaction, ev.isChain3 ? "🔥 3-CHAIN BONUS!" : "ELEMENTAL REACTION", col);
        } else if (ev.isChain3) {
          playVfxSfx("heavy"); triggerShake(true);
          spawnStampBanner("🔥 3-CHAIN!!", "3枚目 威力+25% ＆ EX加速!", "#ec4899");
        } else {
          playVfxSfx("hit"); triggerShake(false);
        }

        if (ev.isMe) {
          flashFoePortrait();
          spawnSlashImpact(foePos.x, foePos.y, col, isSpecial);
          spawnFloatingNumber({ x: foePos.x, y: foePos.y, text: `-${ev.amount.toLocaleString()}`, subText: ev.tag || ev.cardName || "", color: ev.reaction || ev.isGuardBreak ? "#fde047" : "#ffffff", big: isSpecial });
        } else {
          flashRedDamageVignette(isSpecial || isPinch);
          spawnFloatingNumber({ x: mePos.x, y: mePos.y, text: `-${ev.amount.toLocaleString()}`, subText: ev.tag || ev.cardName || "", color: "#fb7185", big: isSpecial });
        }
        if (isPinch) scheduleSub(() => playVfxSfx("pinch"), 340);
      }, telegraphMs);

      vfxMainTimer = setTimeout(runNextVfx, totalWaitMs);
      return;
    }

    playVfxSfx(ev.isMe ? "declare" : "declare_foe");
    const pos = ev.isMe ? mePos : foePos;
    const isShield = ev.kind === "shield";
    const isHeal = ev.kind === "heal";

    const banner = createActionBanner({
      isMe: ev.isMe, actorName: ev.actorName, icon: ev.icon || (isShield ? "🛡️" : (isHeal ? "💚" : "✨")),
      cardName: ev.cardName || (isShield ? "防壁展開" : (isHeal ? "HP回復" : "次撃強化")),
      phaseLabel: isShield ? "DEFENSE" : (isHeal ? "RECOVERY" : "BOOST"),
      stepIdx: vfxStepCurrent, stepTotal: vfxStepTotal
    });

    scheduleSub(() => {
      if (isShield) {
        playVfxSfx("shield"); resolveActionBanner(banner, `防壁 +${ev.amount.toLocaleString()}`, "#7dd3fc");
        spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "🛡️ 防壁展開", color: "#38bdf8", big: false });
      } else if (isHeal) {
        playVfxSfx("heal"); resolveActionBanner(banner, `HP +${ev.amount.toLocaleString()}`, "#6ee7b7");
        spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "💚 HP回復", color: "#34d399", big: false });
      } else {
        playVfxSfx("buff"); resolveActionBanner(banner, `次撃 +${ev.amount}%`, "#e9d5ff");
        spawnFloatingNumber({ x: pos.x, y: pos.y, text: `ATK +${ev.amount}%`, subText: "✨ 次撃強化", color: "#c084fc", big: false });
      }
    }, 320);

    vfxMainTimer = setTimeout(runNextVfx, 1150);
  }

  function readCurrentBattleSnapshot() {
    const shell = document.querySelector(".pvp-arena-shell");
    if (!shell || shell.offsetParent === null) return null;
    const turnTxt = (shell.querySelector(".pvp-turn-pill")?.textContent || "").trim();
    const topEl = shell.querySelector(".pvp-arena-top");
    const rawHeader = (topEl?.textContent || "").replace(turnTxt, "").trim();
    const foeMatch = rawHeader.match(/\[[^\]]+\]\s*(.+?)(?:\s*残\d+s|\s*👁️|\s*🔊|\s*🔇|\s*降参|\s*戻る|$)/);
    const foeName = (foeMatch ? foeMatch[1] : "").trim();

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
      if (myName && foeName && myName !== foeName) {
        if (a === myName) return true;
        if (a === foeName) return false;
      }
      if (a.includes("アークAI") || a === foeName) return false;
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
      if (ksM) { events.push({ kind: "killstop", actorName: ksM[1].trim() }); return; }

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
        const shieldNote = isGuardBreak ? "💥粉砕" : (shAbsM ? `(${shAbsM[1]})` : "");
        const tagParts = [];
        if (isAdv) tagParts.push("有利");
        if (isChain3) tagParts.push("3連");
        if (reactM) tagParts.push(reactM[1]);
        events.push({
          kind: "damage", icon, actorName, cardName, isMe, amount,
          color: ELEM_COLOR[icon] || (isMe ? "#fde047" : "#fb7185"),
          reaction: reactM ? reactM[1] : "", isChain3, isGuardBreak, shieldNote, tag: tagParts.join(" ")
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

    if (foeHpDrop > 0 && parsedDmgToFoe === 0) events.unshift({ kind: "damage", icon: "⚔️", actorName: myName, cardName: "追撃", isMe: true, amount: foeHpDrop, color: "#fde047", tag: "HIT!" });
    if (meHpDrop > 0 && parsedDmgToMe === 0) events.push({ kind: "damage", icon: "⚔️", actorName: foeName, cardName: "敵攻撃", isMe: false, amount: meHpDrop, color: "#fb7185", tag: "" });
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
