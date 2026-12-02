// =========================================================
// 💥 オンライン対戦：1枚ずつ追えるダメージ演出・アクション表示・元素反応＆EXカットイン
// =========================================================
(function installPvpBattleVfx() {
  const LS_PVP_BGM_MUTE = "mf_pvp_bgm_muted_v1";

  let lastBattleSnap = null;
  let vfxQueue = [];
  let vfxRunning = false;
  let vfxStepTotal = 0;
  let vfxStepCurrent = 0;
  let vfxTimer = null;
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

  // =========================================================
  // 🎨 演出用CSS＆固定オーバーレイ層
  // =========================================================
  function ensureVfxStyleAndLayer() {
    let st = document.getElementById("pvp-vfx-style");
    if (!st) {
      st = document.createElement("style");
      st.id = "pvp-vfx-style";
      document.head.appendChild(st);
    }
    st.textContent = `
      @keyframes pvpDmgPop {
        0%   { transform: translate(-50%, 16px) scale(0.5); opacity: 0; }
        14%  { transform: translate(-50%, -14px) scale(1.24); opacity: 1; }
        26%  { transform: translate(-50%, -22px) scale(1.0); opacity: 1; }
        76%  { transform: translate(-50%, -32px) scale(1.0); opacity: 1; }
        100% { transform: translate(-50%, -68px) scale(0.92); opacity: 0; }
      }
      @keyframes pvpActionBanner {
        0%   { transform: translate(-50%, -12px) scale(0.94); opacity: 0; }
        12%  { transform: translate(-50%, 0) scale(1.01); opacity: 1; }
        84%  { transform: translate(-50%, 0) scale(1.0); opacity: 1; }
        100% { transform: translate(-50%, -6px) scale(0.97); opacity: 0; }
      }
      @keyframes pvpSlashSweep {
        0%   { transform: translate(-50%,-50%) rotate(-32deg) scaleX(0.1); opacity: 0; }
        22%  { transform: translate(-50%,-50%) rotate(-32deg) scaleX(1.18); opacity: 1; }
        68%  { transform: translate(-50%,-50%) rotate(-32deg) scaleX(1.36); opacity: 0.9; }
        100% { transform: translate(-50%,-50%) rotate(-32deg) scaleX(1.52); opacity: 0; }
      }
      @keyframes pvpHitFlash {
        0%   { opacity: 0.9; transform: translate(-50%,-50%) scale(0.45); }
        55%  { opacity: 0.65; transform: translate(-50%,-50%) scale(1.45); }
        100% { opacity: 0; transform: translate(-50%,-50%) scale(2.0); }
      }
      @keyframes pvpCutinBar {
        0%   { transform: translateX(-105%) skewX(-10deg); opacity: 0; }
        14%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
        82%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
        100% { transform: translateX(105%) skewX(-10deg); opacity: 0; }
      }
      @keyframes pvpBadgeStamp {
        0%   { transform: translate(-50%,-50%) scale(2.1) rotate(-7deg); opacity: 0; }
        18%  { transform: translate(-50%,-50%) scale(0.96) rotate(2deg); opacity: 1; }
        78%  { transform: translate(-50%,-50%) scale(1.02) rotate(0deg); opacity: 1; }
        100% { transform: translate(-50%,-50%) scale(1.14) rotate(0deg); opacity: 0; }
      }
      @keyframes pvpArenaShakeSm {
        0%,100% { transform: translate(0,0); }
        25% { transform: translate(-4px, 3px); }
        50% { transform: translate(4px, -3px); }
        75% { transform: translate(-3px, -2px); }
      }
      @keyframes pvpArenaShakeLg {
        0%,100% { transform: translate(0,0); }
        15% { transform: translate(-9px, 5px); }
        35% { transform: translate(9px, -6px); }
        55% { transform: translate(-6px, -4px); }
        75% { transform: translate(6px, 4px); }
      }
      @keyframes pvpRedVignette {
        0%   { opacity: 0.78; }
        45%  { opacity: 0.52; }
        100% { opacity: 0; }
      }
      @keyframes pvpPortraitHit {
        0%   { filter: brightness(2.4) saturate(1.4); transform: scale(1.05); }
        45%  { filter: brightness(1.3); transform: translateX(-4px); }
        100% { filter: brightness(1); transform: scale(1); }
      }
      #pvp-vfx-layer {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 2350;
        overflow: hidden;
      }
      .pvp-shake-sm { animation: pvpArenaShakeSm 0.30s ease-out; }
      .pvp-shake-lg { animation: pvpArenaShakeLg 0.52s ease-out; }
      .pvp-foe-hit  { animation: pvpPortraitHit 0.42s ease-out; }
    `;

    let layer = document.getElementById("pvp-vfx-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "pvp-vfx-layer";
      document.body.appendChild(layer);
    }
    return layer;
  }

  // =========================================================
  // 🔊 バトル効果音（BGMミュート設定と連動）
  // =========================================================
  function isMuted() {
    return localStorage.getItem(LS_PVP_BGM_MUTE) === "1";
  }

  function getAc() {
    if (isMuted()) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
      audioCtx._mfPvpDedicated = true;
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function playVfxSfx(kind) {
    const ac = getAc();
    if (!ac) return;
    const now = ac.currentTime;

    const tone = (freq1, freq2, dur, type, vol, delay = 0) => {
      const t = now + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq1, t);
      if (freq2 !== freq1) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq2), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    const noise = (dur, freq, vol, delay = 0) => {
      const t = now + delay;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const flt = ac.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.setValueAtTime(freq, t);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(gain);
      gain.connect(ac.destination);
      src.start(t);
    };

    if (kind === "hit") {
      noise(0.13, 1800, 0.16);
      tone(220, 65, 0.16, "sawtooth", 0.12);
    } else if (kind === "heavy") {
      noise(0.20, 1200, 0.22);
      tone(170, 42, 0.26, "sawtooth", 0.18);
      tone(520, 260, 0.18, "square", 0.07, 0.04);
    } else if (kind === "break") {
      noise(0.26, 3400, 0.24);
      tone(880, 180, 0.24, "square", 0.12);
      tone(1320, 440, 0.20, "triangle", 0.10, 0.06);
    } else if (kind === "shield") {
      tone(523.25, 783.99, 0.20, "triangle", 0.09);
      tone(1046.5, 1046.5, 0.24, "sine", 0.06, 0.08);
    } else if (kind === "heal") {
      tone(587.33, 880, 0.22, "sine", 0.09);
      tone(880, 1174.66, 0.26, "triangle", 0.08, 0.10);
    } else if (kind === "buff") {
      tone(440, 659.25, 0.18, "triangle", 0.08);
      tone(659.25, 987.77, 0.22, "sine", 0.07, 0.09);
    } else if (kind === "ex") {
      tone(220, 880, 0.30, "sawtooth", 0.12);
      noise(0.36, 1400, 0.26, 0.22);
      tone(150, 38, 0.44, "sawtooth", 0.22, 0.22);
      tone(587.33, 1174.66, 0.40, "square", 0.09, 0.26);
    }
  }

  // =========================================================
  // 🎯 座標取得・画像解決ヘルパー
  // =========================================================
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
      el,
      x: rect && rect.width > 0 ? rect.left + rect.width / 2 : window.innerWidth * 0.5,
      y: rect && rect.height > 0 ? rect.top + rect.height / 2 : window.innerHeight * 0.26,
      imgUrl: img?.getAttribute("src") || ""
    };
  }

  function getMyHpAnchor() {
    const bar = document.querySelector(".pvp-hp-bar-me");
    const rect = bar ? bar.getBoundingClientRect() : null;
    return {
      x: rect && rect.width > 0 ? rect.left + rect.width * 0.5 : window.innerWidth * 0.5,
      y: rect && rect.height > 0 ? rect.top - 12 : window.innerHeight * 0.68
    };
  }

  function triggerShake(heavy = false) {
    const target = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!target) return;
    const cls = heavy ? "pvp-shake-lg" : "pvp-shake-sm";
    target.classList.remove("pvp-shake-sm", "pvp-shake-lg");
    void target.offsetWidth;
    target.classList.add(cls);
    setTimeout(() => target.classList.remove(cls), heavy ? 560 : 340);
  }

  function flashFoePortrait() {
    const el = document.querySelector(".pvp-foe-portrait");
    if (!el) return;
    el.classList.remove("pvp-foe-hit");
    void el.offsetWidth;
    el.classList.add("pvp-foe-hit");
    setTimeout(() => el.classList.remove("pvp-foe-hit"), 460);
  }

  function flashRedDamageVignette() {
    const layer = ensureVfxStyleAndLayer();
    const vig = document.createElement("div");
    vig.style.cssText = "position:absolute; inset:0; box-shadow:inset 0 0 70px 20px rgba(239,68,68,0.88); animation:pvpRedVignette 0.65s ease-out forwards;";
    layer.appendChild(vig);
    setTimeout(() => vig.remove(), 700);
  }

  // =========================================================
  // ✨ 各VFX描画関数（1枚ずつ視認しやすい長めの表示）
  // =========================================================
  function spawnActionBanner({ isMe, actorName, icon, cardName, resultText, accentColor, stepIdx, stepTotal, durationMs = 880 }) {
    const layer = ensureVfxStyleAndLayer();
    layer.querySelectorAll(".pvp-vfx-action-banner").forEach(el => el.remove());

    const sideBorder = isMe ? "#10b981" : "#f43f5e";
    const sideBg = isMe
      ? "linear-gradient(135deg, rgba(6,78,59,0.94), rgba(15,23,42,0.95))"
      : "linear-gradient(135deg, rgba(136,19,55,0.94), rgba(15,23,42,0.95))";
    const sideLabel = isMe ? "▶ あなたの行動" : "◀ 相手の行動";
    const sidePillBg = isMe ? "#10b981" : "#f43f5e";

    const box = document.createElement("div");
    box.className = "pvp-vfx-action-banner";
    box.style.cssText = `
      position: absolute;
      left: 50%;
      top: 12%;
      width: min(90vw, 350px);
      padding: 8px 12px;
      border-radius: 12px;
      border: 2px solid ${sideBorder};
      background: ${sideBg};
      box-shadow: 0 8px 24px rgba(0,0,0,0.65), 0 0 16px ${sideBorder}66;
      color: #fff;
      text-align: left;
      animation: pvpActionBanner ${durationMs}ms ease-out forwards;
    `;
    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
        <span style="background:${sidePillBg}; color:#fff; font-size:9.5px; font-weight:900; padding:1px 8px; border-radius:999px;">
          ${sideLabel}
        </span>
        <span style="font-size:9.5px; font-weight:900; color:#cbd5e1;">
          ${stepTotal > 1 ? `STEP ${stepIdx} / ${stepTotal}` : "ACTION"}
        </span>
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
        <div style="min-width:0; flex:1;">
          <div style="font-size:13px; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            ${icon ? `${esc(icon)} ` : ""}${esc(cardName || actorName || "行動")}
          </div>
        </div>
        <div style="font-size:13.5px; font-weight:900; color:${accentColor || "#fde047"}; flex-shrink:0;">
          ${esc(resultText)}
        </div>
      </div>
    `;
    layer.appendChild(box);
    setTimeout(() => box.remove(), durationMs + 60);
  }

  function spawnFloatingNumber({ x, y, text, subText = "", color = "#fde047", big = false }) {
    const layer = ensureVfxStyleAndLayer();
    const jitterX = Math.round((Math.random() - 0.5) * 24);
    const jitterY = Math.round((Math.random() - 0.5) * 12);
    const dur = big ? 1750 : 1480;
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute;
      left: ${Math.round(x + jitterX)}px;
      top: ${Math.round(y + jitterY)}px;
      text-align: center;
      white-space: nowrap;
      font-weight: 900;
      font-style: italic;
      font-size: ${big ? "33px" : "25px"};
      line-height: 1.08;
      color: ${color};
      text-shadow: 0 2px 0 #090d1a, 0 -2px 0 #090d1a, 2px 0 0 #090d1a, -2px 0 0 #090d1a, 0 0 18px ${color};
      animation: pvpDmgPop ${dur}ms cubic-bezier(0.18,0.89,0.32,1.15) forwards;
    `;
    el.innerHTML = `${subText ? `<div style="font-size:11.5px; font-style:normal; letter-spacing:0.6px; margin-bottom:2px;">${esc(subText)}</div>` : ""}${esc(text)}`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), dur + 80);
  }

  function spawnSlashImpact(x, y, color = "#facc15", big = false) {
    const layer = ensureVfxStyleAndLayer();
    const slash = document.createElement("div");
    slash.style.cssText = `
      position: absolute;
      left: ${Math.round(x)}px;
      top: ${Math.round(y)}px;
      width: ${big ? "215px" : "155px"};
      height: ${big ? "10px" : "7px"};
      border-radius: 999px;
      background: linear-gradient(90deg, transparent, #ffffff 35%, ${color} 65%, transparent);
      box-shadow: 0 0 22px ${color}, 0 0 40px ${color};
      animation: pvpSlashSweep 0.54s ease-out forwards;
    `;
    const ring = document.createElement("div");
    ring.style.cssText = `
      position: absolute;
      left: ${Math.round(x)}px;
      top: ${Math.round(y)}px;
      width: ${big ? "115px" : "82px"};
      height: ${big ? "115px" : "82px"};
      border-radius: 50%;
      border: 3px solid ${color};
      box-shadow: 0 0 24px ${color};
      animation: pvpHitFlash 0.60s ease-out forwards;
    `;
    layer.appendChild(slash);
    layer.appendChild(ring);
    setTimeout(() => { slash.remove(); ring.remove(); }, 660);
  }

  function spawnStampBanner(title, sub, color) {
    const layer = ensureVfxStyleAndLayer();
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute;
      left: 50%;
      top: 40%;
      padding: 9px 20px;
      border-radius: 10px;
      border: 2px solid #fde047;
      background: linear-gradient(135deg, rgba(15,23,42,0.94), ${color}cc);
      color: #fff;
      text-align: center;
      box-shadow: 0 0 26px ${color};
      white-space: nowrap;
      animation: pvpBadgeStamp 1.30s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    el.innerHTML = `
      <div style="font-size:18px; font-weight:900; font-style:italic; letter-spacing:1px; text-shadow:0 2px 6px #000;">${esc(title)}</div>
      ${sub ? `<div style="font-size:11px; font-weight:800; color:#fef08a; margin-top:2px;">${esc(sub)}</div>` : ""}
    `;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1380);
  }

  function spawnExCutin({ actorName, isMe, imgUrl, dmgText, cardName }) {
    const layer = ensureVfxStyleAndLayer();
    const themeCol = isMe ? "#f59e0b" : "#f43f5e";
    const bgGrad = isMe
      ? "linear-gradient(90deg, #1e1b4b 0%, #7c3aed 42%, #f59e0b 100%)"
      : "linear-gradient(90deg, #450a0a 0%, #be123c 48%, #f43f5e 100%)";

    const bar = document.createElement("div");
    bar.style.cssText = `
      position: absolute;
      left: -4%;
      right: -4%;
      top: 32%;
      height: 112px;
      background: ${bgGrad};
      border-top: 3px solid #fde047;
      border-bottom: 3px solid #fde047;
      box-shadow: 0 0 40px ${themeCol}, 0 12px 32px rgba(0,0,0,0.78);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 0 28px;
      color: #fff;
      animation: pvpCutinBar 1.75s cubic-bezier(0.16,1,0.3,1) forwards;
    `;

    bar.innerHTML = `
      <div style="width:80px; height:90px; border-radius:10px; overflow:hidden; border:2.5px solid #fde047; background:#0f172a; flex-shrink:0; display:flex; align-items:center; justify-content:center;">
        ${imgUrl ? `<img src="${escAttr(imgUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; object-position:top center;" onerror="this.style.display='none';" />` : `<span style="font-size:34px;">🌟</span>`}
      </div>
      <div style="text-align:left; min-width:0;">
        <div style="font-size:10.5px; font-weight:900; letter-spacing:2px; color:#fde047;">🌟 EX ULTIMATE BURST</div>
        <div style="font-size:19px; font-weight:900; font-style:italic; text-shadow:0 2px 8px #000; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${esc(actorName)} ${cardName ? `『${esc(cardName)}』` : "全力解放！"}
        </div>
        ${dmgText ? `<div style="font-size:13px; font-weight:900; color:#fef08a;">→ ${esc(dmgText)}</div>` : ""}
      </div>
    `;
    layer.appendChild(bar);
    setTimeout(() => bar.remove(), 1820);
  }

  // =========================================================
  // 🎬 キュー再生エンジン（1枚ずつハッキリ見えるテンポ）
  // =========================================================
  function clearVfxQueue() {
    if (vfxTimer) { clearTimeout(vfxTimer); vfxTimer = null; }
    vfxQueue = [];
    vfxRunning = false;
    vfxStepTotal = 0;
    vfxStepCurrent = 0;
  }

  function enqueueVfx(events) {
    if (!events || !events.length) return;
    if (!vfxRunning) {
      vfxStepTotal = events.length;
      vfxStepCurrent = 0;
    } else {
      vfxStepTotal += events.length;
    }
    vfxQueue.push(...events);
    if (!vfxRunning) runNextVfx();
  }

  function runNextVfx() {
    if (vfxQueue.length === 0) {
      vfxRunning = false;
      vfxStepTotal = 0;
      vfxStepCurrent = 0;
      return;
    }

    // 対戦画面を離れていたら残りを破棄
    if (!document.querySelector(".pvp-arena-shell")) {
      clearVfxQueue();
      return;
    }

    vfxRunning = true;
    vfxStepCurrent += 1;
    const ev = vfxQueue.shift();
    let waitMs = 820;

    const foePos = getFoePortraitInfo();
    const mePos = getMyHpAnchor();

    if (ev.kind === "ex") {
      playVfxSfx("ex");
      triggerShake(true);
      spawnActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: "🌟",
        cardName: ev.cardName || "EX必殺・全力解放",
        resultText: `${ev.amount.toLocaleString()} DMG!!`,
        accentColor: "#fde047",
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal,
        durationMs: 1650
      });
      spawnExCutin({
        actorName: ev.actorName,
        cardName: ev.cardName,
        isMe: ev.isMe,
        imgUrl: ev.isMe ? getMyLeadImgUrl() : foePos.imgUrl,
        dmgText: `${ev.amount.toLocaleString()} DMG!!`
      });
      setTimeout(() => {
        if (ev.isMe) {
          flashFoePortrait();
          spawnSlashImpact(foePos.x, foePos.y, "#fde047", true);
          spawnFloatingNumber({ x: foePos.x, y: foePos.y - 10, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 EX必殺!", color: "#fde047", big: true });
        } else {
          flashRedDamageVignette();
          spawnFloatingNumber({ x: mePos.x, y: mePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 相手EX必殺!", color: "#fb7185", big: true });
        }
      }, 620);
      waitMs = 1800;
    } else if (ev.kind === "damage") {
      const col = ev.color || (ev.isMe ? "#fde047" : "#fb7185");
      const isSpecial = !!(ev.reaction || ev.isGuardBreak || ev.isChain3);
      const stepDur = isSpecial ? 1240 : 880;

      spawnActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: ev.icon || "⚔️",
        cardName: ev.cardName || "攻撃",
        resultText: `${ev.amount.toLocaleString()} DMG${ev.shieldNote ? ` ${ev.shieldNote}` : ""}`,
        accentColor: ev.isMe ? "#fde047" : "#fda4af",
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal,
        durationMs: stepDur
      });

      if (ev.isGuardBreak) {
        playVfxSfx("break");
        triggerShake(true);
        spawnStampBanner("💥 GUARD BREAK!!", "防壁粉砕＆相手攻撃-35%!", "#f59e0b");
      } else if (ev.reaction) {
        playVfxSfx("heavy");
        triggerShake(true);
        spawnStampBanner(ev.reaction, ev.isChain3 ? "🔥 3-CHAIN BONUS!" : "ELEMENTAL REACTION", col);
      } else if (ev.isChain3) {
        playVfxSfx("heavy");
        triggerShake(false);
        spawnStampBanner("🔥 3-CHAIN!!", "3枚目 威力+25% ＆ EX加速!", "#ec4899");
      } else {
        playVfxSfx("hit");
        triggerShake(false);
      }

      if (ev.isMe) {
        flashFoePortrait();
        spawnSlashImpact(foePos.x, foePos.y, col, isSpecial);
        spawnFloatingNumber({
          x: foePos.x,
          y: foePos.y,
          text: `-${ev.amount.toLocaleString()}`,
          subText: ev.tag || ev.cardName || "",
          color: ev.reaction || ev.isGuardBreak ? "#fde047" : "#ffffff",
          big: isSpecial
        });
      } else {
        flashRedDamageVignette();
        spawnFloatingNumber({
          x: mePos.x,
          y: mePos.y,
          text: `-${ev.amount.toLocaleString()}`,
          subText: ev.tag || ev.cardName || "",
          color: "#fb7185",
          big: isSpecial
        });
      }
      waitMs = isSpecial ? 1280 : 920;
    } else if (ev.kind === "shield") {
      playVfxSfx("shield");
      const pos = ev.isMe ? mePos : foePos;
      spawnActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: ev.icon || "🛡️",
        cardName: ev.cardName || "防壁展開",
        resultText: `防壁 +${ev.amount.toLocaleString()}`,
        accentColor: "#7dd3fc",
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal,
        durationMs: 700
      });
      spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "🛡️ 防壁", color: "#38bdf8", big: false });
      waitMs = 720;
    } else if (ev.kind === "heal") {
      playVfxSfx("heal");
      const pos = ev.isMe ? mePos : foePos;
      spawnActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: "💚",
        cardName: ev.cardName || "HP回復",
        resultText: `HP +${ev.amount.toLocaleString()}`,
        accentColor: "#6ee7b7",
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal,
        durationMs: 700
      });
      spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "💚 回復", color: "#34d399", big: false });
      waitMs = 720;
    } else if (ev.kind === "buff") {
      playVfxSfx("buff");
      const pos = ev.isMe ? mePos : foePos;
      spawnActionBanner({
        isMe: ev.isMe,
        actorName: ev.actorName,
        icon: "✨",
        cardName: ev.cardName || "次撃強化",
        resultText: `次撃 +${ev.amount}%`,
        accentColor: "#e9d5ff",
        stepIdx: vfxStepCurrent,
        stepTotal: vfxStepTotal,
        durationMs: 650
      });
      spawnFloatingNumber({ x: pos.x, y: pos.y, text: `ATK +${ev.amount}%`, subText: "✨ 次撃強化", color: "#c084fc", big: false });
      waitMs = 680;
    }

    vfxTimer = setTimeout(runNextVfx, waitMs);
  }

  // =========================================================
  // 🔍 バトル画面の変化検知＆ログ解析
  // =========================================================
  function readCurrentBattleSnapshot() {
    const shell = document.querySelector(".pvp-arena-shell");
    if (!shell || shell.offsetParent === null) return null;

    const turnTxt = (shell.querySelector(".pvp-turn-pill")?.textContent || "").trim();
    const topEl = shell.querySelector(".pvp-arena-top");
    const rawHeader = (topEl?.textContent || "").replace(turnTxt, "").trim();
    const foeMatch = rawHeader.match(/\[[^\]]+\]\s*(.+?)(?:\s*残\d+s|\s*🔊|\s*🔇|\s*降参|\s*戻る|$)/);
    const foeName = (foeMatch ? foeMatch[1] : "").trim();

    const fullText = shell.textContent || "";
    const foeHpM = fullText.match(/(?:^|[^隊])HP\s*([\d,]+)\s*\/\s*([\d,]+)/);
    const meHpM = fullText.match(/小隊HP\s*([\d,]+)\s*\/\s*([\d,]+)/);
    const foeHp = foeHpM ? Number(foeHpM[1].replace(/,/g, "")) : 0;
    const meHp = meHpM ? Number(meHpM[1].replace(/,/g, "")) : 0;

    const logEls = Array.from(shell.querySelectorAll(".pvp-log-box > div"));
    const logs = logEls.map(d => (d.textContent || "").trim()).filter(Boolean);
    const finished = /VICTORY！！|DEFEAT…/.test(fullText);

    return {
      key: `${turnTxt}|${finished ? "FIN" : "RUN"}|${logs.join("||")}`,
      turnTxt,
      foeName,
      myName: getMyPlayerName(),
      foeHp,
      meHp,
      logs,
      finished
    };
  }

  function parseEventsFromLogs(snap, prevSnap) {
    const events = [];
    const myName = snap.myName;
    const foeName = snap.foeName;
    const foeHpDrop = Math.max(0, (prevSnap?.foeHp || 0) - snap.foeHp);
    const meHpDrop = Math.max(0, (prevSnap?.meHp || 0) - snap.meHp);

    let parsedDmgToFoe = 0;
    let parsedDmgToMe = 0;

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
      // 1. EX必殺
      const exM = line.match(/【EX必殺】(.+?)の全力解放！\s*→\s*([\d,]+)\s*DMG(?:！（(.+?)）)?/);
      if (exM) {
        const actorName = exM[1].trim();
        const amount = Number(exM[2].replace(/,/g, ""));
        const cardName = (exM[3] || "").trim();
        const isMe = isActorMe(actorName);
        if (isMe) parsedDmgToFoe += amount; else parsedDmgToMe += amount;
        events.push({ kind: "ex", actorName, cardName, isMe, amount });
        return;
      }

      // 2. 攻撃・崩しダメージ
      const dmgM = line.match(/^(\S+)\s+(.+?)『(.+?)』(.*?)→\s*([\d,]+)\s*DMG(.*)$/);
      if (dmgM) {
        const icon = dmgM[1];
        const actorName = dmgM[2].trim();
        const cardName = dmgM[3].trim();
        const mid = dmgM[4] || "";
        const amount = Number(dmgM[5].replace(/,/g, ""));
        const tail = dmgM[6] || "";
        const isMe = isActorMe(actorName);
        if (isMe) parsedDmgToFoe += amount; else parsedDmgToMe += amount;

        const reactM = mid.match(/([🔥❄️💧⚡🌪️🪨]+【[^】]+】)/);
        const isChain3 = mid.includes("[3連!]");
        const isAdv = mid.includes("[有利]");
        const isGuardBreak = tail.includes("防壁粉砕");

        let shieldNote = "";
        const shAbsM = tail.match(/（(防壁[^）]+)）/);
        if (isGuardBreak) shieldNote = "💥粉砕";
        else if (shAbsM) shieldNote = `(${shAbsM[1]})`;

        const tagParts = [];
        if (isAdv) tagParts.push("有利");
        if (isChain3) tagParts.push("3連");
        if (reactM) tagParts.push(reactM[1]);

        events.push({
          kind: "damage",
          icon,
          actorName,
          cardName,
          isMe,
          amount,
          color: ELEM_COLOR[icon] || (isMe ? "#fde047" : "#fb7185"),
          reaction: reactM ? reactM[1] : "",
          isChain3,
          isGuardBreak,
          shieldNote,
          tag: tagParts.join(" ")
        });
        return;
      }

      // 3. 防壁
      const shM = line.match(/^(\S+)\s+(.+?)『(.+?)』防壁\s*\+([\d,]+)/);
      if (shM) {
        events.push({
          kind: "shield",
          icon: shM[1],
          actorName: shM[2].trim(),
          cardName: shM[3].trim(),
          isMe: isActorMe(shM[2]),
          amount: Number(shM[4].replace(/,/g, ""))
        });
        return;
      }

      // 4. 回復
      const hlM = line.match(/^💚\s+(.+?)『(.+?)』HP\s*\+([\d,]+)/);
      if (hlM) {
        events.push({
          kind: "heal",
          icon: "💚",
          actorName: hlM[1].trim(),
          cardName: hlM[2].trim(),
          isMe: isActorMe(hlM[1]),
          amount: Number(hlM[3].replace(/,/g, ""))
        });
        return;
      }

      // 5. 次撃強化バフ
      const bfM = line.match(/^✨\s+(.+?)『(.+?)』次撃強化\s*\+(\d+)%/);
      if (bfM) {
        events.push({
          kind: "buff",
          icon: "✨",
          actorName: bfM[1].trim(),
          cardName: bfM[2].trim(),
          isMe: isActorMe(bfM[1]),
          amount: Number(bfM[3])
        });
      }
    });

    // ログの表示行数制限で先頭が切れた分のダメージも補完
    if (foeHpDrop > 0 && parsedDmgToFoe === 0) {
      events.unshift({ kind: "damage", icon: "⚔️", actorName: myName, cardName: "追撃", isMe: true, amount: foeHpDrop, color: "#fde047", tag: "HIT!" });
    }
    if (meHpDrop > 0 && parsedDmgToMe === 0) {
      events.push({ kind: "damage", icon: "⚔️", actorName: foeName, cardName: "敵攻撃", isMe: false, amount: meHpDrop, color: "#fb7185", tag: "" });
    }

    return events;
  }

  function inspectArenaDom() {
    const snap = readCurrentBattleSnapshot();
    if (!snap) {
      lastBattleSnap = null;
      clearVfxQueue();
      return;
    }

    if (!lastBattleSnap) {
      lastBattleSnap = snap;
      return;
    }

    if (snap.key === lastBattleSnap.key) return;

    const prev = lastBattleSnap;
    lastBattleSnap = snap;

    const isIntroOnly = snap.logs.length === 1 && /マッチング成立|模擬戦開始|入室！/.test(snap.logs[0]);
    if (isIntroOnly) return;

    const events = parseEventsFromLogs(snap, prev);
    if (events.length > 0) {
      enqueueVfx(events);
    }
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
