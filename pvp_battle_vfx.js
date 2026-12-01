// =========================================================
// 💥 オンライン対戦：ダメージ演出・斬撃・元素反応＆EXカットイン
// =========================================================
(function installPvpBattleVfx() {
  const LS_PVP_BGM_MUTE = "mf_pvp_bgm_muted_v1";

  let lastBattleSnap = null;
  let vfxQueue = [];
  let vfxRunning = false;
  let audioCtx = null;

  const ELEM_COLOR = {
    "🔥": "#ff5722",
    "❄️": "#38bdf8",
    "💧": "#3b82f6",
    "⚡": "#facc15",
    "🌪️": "#34d399",
    "🪨": "#d97706",
    "💥": "#f59e0b"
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
    if (!document.getElementById("pvp-vfx-style")) {
      const st = document.createElement("style");
      st.id = "pvp-vfx-style";
      st.textContent = `
        @keyframes pvpDmgPop {
          0%   { transform: translate(-50%, 10px) scale(0.55); opacity: 0; }
          18%  { transform: translate(-50%, -18px) scale(1.22); opacity: 1; }
          40%  { transform: translate(-50%, -26px) scale(1.0); opacity: 1; }
          100% { transform: translate(-50%, -62px) scale(0.92); opacity: 0; }
        }
        @keyframes pvpSlashSweep {
          0%   { transform: translate(-50%,-50%) rotate(-32deg) scaleX(0.1); opacity: 0; }
          25%  { transform: translate(-50%,-50%) rotate(-32deg) scaleX(1.15); opacity: 1; }
          100% { transform: translate(-50%,-50%) rotate(-32deg) scaleX(1.45); opacity: 0; }
        }
        @keyframes pvpHitFlash {
          0%   { opacity: 0.85; transform: translate(-50%,-50%) scale(0.5); }
          100% { opacity: 0; transform: translate(-50%,-50%) scale(1.8); }
        }
        @keyframes pvpCutinBar {
          0%   { transform: translateX(-105%) skewX(-10deg); opacity: 0; }
          16%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
          80%  { transform: translateX(0) skewX(-6deg); opacity: 1; }
          100% { transform: translateX(105%) skewX(-10deg); opacity: 0; }
        }
        @keyframes pvpBadgeStamp {
          0%   { transform: translate(-50%,-50%) scale(2.2) rotate(-8deg); opacity: 0; }
          22%  { transform: translate(-50%,-50%) scale(0.95) rotate(2deg); opacity: 1; }
          75%  { transform: translate(-50%,-50%) scale(1.02) rotate(0deg); opacity: 1; }
          100% { transform: translate(-50%,-50%) scale(1.18) rotate(0deg); opacity: 0; }
        }
        @keyframes pvpArenaShakeSm {
          0%,100% { transform: translate(0,0); }
          25% { transform: translate(-4px, 3px); }
          50% { transform: translate(4px, -3px); }
          75% { transform: translate(-3px, -2px); }
        }
        @keyframes pvpArenaShakeLg {
          0%,100% { transform: translate(0,0); }
          15% { transform: translate(-8px, 5px); }
          35% { transform: translate(8px, -6px); }
          55% { transform: translate(-6px, -4px); }
          75% { transform: translate(6px, 4px); }
        }
        @keyframes pvpRedVignette {
          0%   { opacity: 0.72; }
          100% { opacity: 0; }
        }
        #pvp-vfx-layer {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 2350;
          overflow: hidden;
        }
        .pvp-shake-sm { animation: pvpArenaShakeSm 0.24s ease-out; }
        .pvp-shake-lg { animation: pvpArenaShakeLg 0.42s ease-out; }
      `;
      document.head.appendChild(st);
    }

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
      noise(0.11, 1800, 0.16);
      tone(220, 65, 0.14, "sawtooth", 0.12);
    } else if (kind === "heavy") {
      noise(0.18, 1200, 0.22);
      tone(170, 42, 0.24, "sawtooth", 0.18);
      tone(520, 260, 0.16, "square", 0.07, 0.03);
    } else if (kind === "break") {
      noise(0.24, 3400, 0.24);
      tone(880, 180, 0.22, "square", 0.12);
      tone(1320, 440, 0.18, "triangle", 0.10, 0.05);
    } else if (kind === "shield") {
      tone(523.25, 783.99, 0.18, "triangle", 0.09);
      tone(1046.5, 1046.5, 0.20, "sine", 0.06, 0.07);
    } else if (kind === "heal") {
      tone(587.33, 880, 0.20, "sine", 0.09);
      tone(880, 1174.66, 0.24, "triangle", 0.08, 0.09);
    } else if (kind === "ex") {
      tone(220, 880, 0.26, "sawtooth", 0.11);
      noise(0.32, 1400, 0.26, 0.16);
      tone(150, 38, 0.38, "sawtooth", 0.22, 0.16);
      tone(587.33, 1174.66, 0.34, "square", 0.09, 0.18);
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
      y: rect && rect.height > 0 ? rect.top - 8 : window.innerHeight * 0.68
    };
  }

  function triggerShake(heavy = false) {
    const target = document.getElementById("mf-online-pvp-container") || document.getElementById("view-online-pvp");
    if (!target) return;
    const cls = heavy ? "pvp-shake-lg" : "pvp-shake-sm";
    target.classList.remove("pvp-shake-sm", "pvp-shake-lg");
    void target.offsetWidth;
    target.classList.add(cls);
    setTimeout(() => target.classList.remove(cls), heavy ? 460 : 280);
  }

  function flashRedDamageVignette() {
    const layer = ensureVfxStyleAndLayer();
    const vig = document.createElement("div");
    vig.style.cssText = "position:absolute; inset:0; box-shadow:inset 0 0 65px 18px rgba(239,68,68,0.85); animation:pvpRedVignette 0.42s ease-out forwards;";
    layer.appendChild(vig);
    setTimeout(() => vig.remove(), 460);
  }

  // =========================================================
  // ✨ 各VFX描画関数
  // =========================================================
  function spawnFloatingNumber({ x, y, text, subText = "", color = "#fde047", big = false }) {
    const layer = ensureVfxStyleAndLayer();
    const jitterX = Math.round((Math.random() - 0.5) * 44);
    const jitterY = Math.round((Math.random() - 0.5) * 18);
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute;
      left: ${Math.round(x + jitterX)}px;
      top: ${Math.round(y + jitterY)}px;
      text-align: center;
      white-space: nowrap;
      font-weight: 900;
      font-style: italic;
      font-size: ${big ? "31px" : "23px"};
      line-height: 1.05;
      color: ${color};
      text-shadow: 0 2px 0 #090d1a, 0 -2px 0 #090d1a, 2px 0 0 #090d1a, -2px 0 0 #090d1a, 0 0 16px ${color};
      animation: pvpDmgPop ${big ? "1.05s" : "0.88s"} cubic-bezier(0.18,0.89,0.32,1.2) forwards;
    `;
    el.innerHTML = `${subText ? `<div style="font-size:11px; font-style:normal; letter-spacing:0.6px; margin-bottom:2px;">${esc(subText)}</div>` : ""}${esc(text)}`;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }

  function spawnSlashImpact(x, y, color = "#facc15", big = false) {
    const layer = ensureVfxStyleAndLayer();
    const slash = document.createElement("div");
    slash.style.cssText = `
      position: absolute;
      left: ${Math.round(x)}px;
      top: ${Math.round(y)}px;
      width: ${big ? "200px" : "145px"};
      height: ${big ? "9px" : "6px"};
      border-radius: 999px;
      background: linear-gradient(90deg, transparent, #ffffff 35%, ${color} 65%, transparent);
      box-shadow: 0 0 20px ${color}, 0 0 36px ${color};
      animation: pvpSlashSweep 0.34s ease-out forwards;
    `;
    const ring = document.createElement("div");
    ring.style.cssText = `
      position: absolute;
      left: ${Math.round(x)}px;
      top: ${Math.round(y)}px;
      width: ${big ? "105px" : "76px"};
      height: ${big ? "105px" : "76px"};
      border-radius: 50%;
      border: 3px solid ${color};
      box-shadow: 0 0 22px ${color};
      animation: pvpHitFlash 0.38s ease-out forwards;
    `;
    layer.appendChild(slash);
    layer.appendChild(ring);
    setTimeout(() => { slash.remove(); ring.remove(); }, 430);
  }

  function spawnStampBanner(title, sub, color) {
    const layer = ensureVfxStyleAndLayer();
    const el = document.createElement("div");
    el.style.cssText = `
      position: absolute;
      left: 50%;
      top: 38%;
      padding: 8px 18px;
      border-radius: 10px;
      border: 2px solid #fde047;
      background: linear-gradient(135deg, rgba(15,23,42,0.92), ${color}cc);
      color: #fff;
      text-align: center;
      box-shadow: 0 0 24px ${color};
      white-space: nowrap;
      animation: pvpBadgeStamp 0.92s cubic-bezier(0.16,1,0.3,1) forwards;
    `;
    el.innerHTML = `
      <div style="font-size:17px; font-weight:900; font-style:italic; letter-spacing:1px; text-shadow:0 2px 6px #000;">${esc(title)}</div>
      ${sub ? `<div style="font-size:10.5px; font-weight:800; color:#fef08a; margin-top:1px;">${esc(sub)}</div>` : ""}
    `;
    layer.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  function spawnExCutin({ actorName, isMe, imgUrl, dmgText }) {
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
      top: 33%;
      height: 104px;
      background: ${bgGrad};
      border-top: 3px solid #fde047;
      border-bottom: 3px solid #fde047;
      box-shadow: 0 0 36px ${themeCol}, 0 12px 30px rgba(0,0,0,0.75);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 0 28px;
      color: #fff;
      animation: pvpCutinBar 1.15s cubic-bezier(0.16,1,0.3,1) forwards;
    `;

    bar.innerHTML = `
      <div style="width:76px; height:84px; border-radius:10px; overflow:hidden; border:2.5px solid #fde047; background:#0f172a; flex-shrink:0; display:flex; align-items:center; justify-content:center;">
        ${imgUrl ? `<img src="${escAttr(imgUrl)}" alt="" style="width:100%; height:100%; object-fit:cover; object-position:top center;" onerror="this.style.display='none';" />` : `<span style="font-size:32px;">🌟</span>`}
      </div>
      <div style="text-align:left; min-width:0;">
        <div style="font-size:10.5px; font-weight:900; letter-spacing:2px; color:#fde047;">🌟 EX ULTIMATE BURST</div>
        <div style="font-size:19px; font-weight:900; font-style:italic; text-shadow:0 2px 8px #000; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${esc(actorName)} 全力解放！
        </div>
        ${dmgText ? `<div style="font-size:12px; font-weight:900; color:#fef08a;">→ ${esc(dmgText)}</div>` : ""}
      </div>
    `;
    layer.appendChild(bar);
    setTimeout(() => bar.remove(), 1220);
  }

  // =========================================================
  // 🎬 キュー再生エンジン
  // =========================================================
  function enqueueVfx(events) {
    if (!events || !events.length) return;
    vfxQueue.push(...events);
    if (!vfxRunning) runNextVfx();
  }

  function runNextVfx() {
    if (vfxQueue.length === 0) {
      vfxRunning = false;
      return;
    }
    vfxRunning = true;
    const ev = vfxQueue.shift();
    let waitMs = 210;

    const foePos = getFoePortraitInfo();
    const mePos = getMyHpAnchor();

    if (ev.kind === "ex") {
      playVfxSfx("ex");
      triggerShake(true);
      spawnExCutin({
        actorName: ev.actorName,
        isMe: ev.isMe,
        imgUrl: ev.isMe ? getMyLeadImgUrl() : foePos.imgUrl,
        dmgText: `${ev.amount.toLocaleString()} DMG!!`
      });
      setTimeout(() => {
        if (ev.isMe) {
          spawnSlashImpact(foePos.x, foePos.y, "#fde047", true);
          spawnFloatingNumber({ x: foePos.x, y: foePos.y - 10, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 EX必殺!", color: "#fde047", big: true });
        } else {
          flashRedDamageVignette();
          spawnFloatingNumber({ x: mePos.x, y: mePos.y, text: `-${ev.amount.toLocaleString()}`, subText: "🌟 相手EX必殺!", color: "#fb7185", big: true });
        }
      }, 320);
      waitMs = 950;
    } else if (ev.kind === "damage") {
      const col = ev.color || (ev.isMe ? "#fde047" : "#fb7185");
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
        spawnSlashImpact(foePos.x, foePos.y, col, !!(ev.reaction || ev.isGuardBreak));
        spawnFloatingNumber({
          x: foePos.x,
          y: foePos.y,
          text: `-${ev.amount.toLocaleString()}`,
          subText: ev.tag || "",
          color: ev.reaction || ev.isGuardBreak ? "#fde047" : "#ffffff",
          big: !!(ev.reaction || ev.isGuardBreak || ev.isChain3)
        });
      } else {
        flashRedDamageVignette();
        spawnFloatingNumber({
          x: mePos.x,
          y: mePos.y,
          text: `-${ev.amount.toLocaleString()}`,
          subText: ev.tag || "",
          color: "#fb7185",
          big: !!(ev.reaction || ev.isGuardBreak)
        });
      }
      waitMs = (ev.reaction || ev.isGuardBreak) ? 480 : 240;
    } else if (ev.kind === "shield") {
      playVfxSfx("shield");
      const pos = ev.isMe ? mePos : foePos;
      spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "🛡️ 防壁", color: "#38bdf8", big: false });
      waitMs = 190;
    } else if (ev.kind === "heal") {
      playVfxSfx("heal");
      const pos = ev.isMe ? mePos : foePos;
      spawnFloatingNumber({ x: pos.x, y: pos.y, text: `+${ev.amount.toLocaleString()}`, subText: "💚 回復", color: "#34d399", big: false });
      waitMs = 190;
    }

    setTimeout(runNextVfx, waitMs);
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
      const exM = line.match(/【EX必殺】(.+?)の全力解放！\s*→\s*([\d,]+)\s*DMG/);
      if (exM) {
        const actorName = exM[1].trim();
        const amount = Number(exM[2].replace(/,/g, ""));
        const isMe = isActorMe(actorName);
        if (isMe) parsedDmgToFoe += amount; else parsedDmgToMe += amount;
        events.push({ kind: "ex", actorName, isMe, amount });
        return;
      }

      // 2. 攻撃・崩しダメージ
      const dmgM = line.match(/^(\S+)\s+(.+?)『.+?』(.*?)→\s*([\d,]+)\s*DMG(.*)$/);
      if (dmgM) {
        const icon = dmgM[1];
        const actorName = dmgM[2].trim();
        const mid = dmgM[3] || "";
        const amount = Number(dmgM[4].replace(/,/g, ""));
        const tail = dmgM[5] || "";
        const isMe = isActorMe(actorName);
        if (isMe) parsedDmgToFoe += amount; else parsedDmgToMe += amount;

        const reactM = mid.match(/([🔥❄️💧⚡🌪️🪨]+【[^】]+】)/);
        const isChain3 = mid.includes("[3連!]");
        const isAdv = mid.includes("[有利]");
        const isGuardBreak = tail.includes("防壁粉砕");

        const tagParts = [];
        if (isAdv) tagParts.push("有利");
        if (isChain3) tagParts.push("3連");
        if (reactM) tagParts.push(reactM[1]);

        events.push({
          kind: "damage",
          isMe,
          amount,
          color: ELEM_COLOR[icon] || (isMe ? "#fde047" : "#fb7185"),
          reaction: reactM ? reactM[1] : "",
          isChain3,
          isGuardBreak,
          tag: tagParts.join(" ")
        });
        return;
      }

      // 3. 防壁
      const shM = line.match(/^(\S+)\s+(.+?)『.+?』防壁\s*\+([\d,]+)/);
      if (shM) {
        events.push({ kind: "shield", isMe: isActorMe(shM[2]), amount: Number(shM[3].replace(/,/g, "")) });
        return;
      }

      // 4. 回復
      const hlM = line.match(/^💚\s+(.+?)『.+?』HP\s*\+([\d,]+)/);
      if (hlM) {
        events.push({ kind: "heal", isMe: isActorMe(hlM[1]), amount: Number(hlM[2].replace(/,/g, "")) });
      }
    });

    // ログが5行上限で先頭が切れた分のダメージも取りこぼさず補完
    if (foeHpDrop > 0 && parsedDmgToFoe === 0) {
      events.unshift({ kind: "damage", isMe: true, amount: foeHpDrop, color: "#fde047", tag: "HIT!" });
    }
    if (meHpDrop > 0 && parsedDmgToMe === 0) {
      events.push({ kind: "damage", isMe: false, amount: meHpDrop, color: "#fb7185", tag: "" });
    }

    return events;
  }

  function inspectArenaDom() {
    const snap = readCurrentBattleSnapshot();
    if (!snap) {
      lastBattleSnap = null;
      return;
    }

    if (!lastBattleSnap) {
      lastBattleSnap = snap;
      return;
    }

    if (snap.key === lastBattleSnap.key) return;

    const prev = lastBattleSnap;
    lastBattleSnap = snap;

    // 対戦開始直後の初期ログだけは演出スキップ（VSカットイン側が担当）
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
