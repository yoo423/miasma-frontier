// =========================================================
// 🛰️ スカウト演出完全版：軌道降下バリエーション・1枚ずつ公開・昇格演出・専用SE
// =========================================================
let goCurrentTab = "pickup"; // "pickup" | "rerun" | "standard" | "card_pack"
let goIsPulling = false;
let goDropTimers = [];
let goAudioCtx = null;
let goActiveSeq = null;

// 排出確率（合計 100%）
const GO_CHAR_RATES = {
  SSR: 0.008,
  SR:  0.062,
  R:   0.480,
  N:   0.450,
  SOFT_PITY_START: 120,
  HARD_PITY: 150
};

const GO_CARD_RATES = {
  SSR: 0.007,
  SR:  0.058,
  R:   0.465,
  N:   0.470,
  SOFT_PITY_START: 65,
  HARD_PITY: 80
};

const GO_LIMITED_ORDER = ["mikoto", "celestia", "sylphy", "serina", "lily", "marina", "iris"];
const GO_CARD_OVERFLOW_CRESTS = { SSR: 30, SR: 10, R: 3, N: 1 };
const GO_CHAR_OVERFLOW_CRESTS = { LIMITED_SSR: 80, SSR: 50, SR: 15, R: 5, N: 2 };

const GO_WEAPON_LABELS = {
  sword: "⚔️ 片手剣", greatsword: "🗡️ 大剣", dual: "⚔️ 双剣", sniper: "🎯 狙撃銃",
  hammer: "🔨 重槌", spear: "🔱 戦術槍", staff: "🪄 戦術杖", assault: "🔫 アサルト"
};

const GO_LIMITED_PASSIVES = {
  mikoto:   "開幕に氷結防壁を展開＆敵へ氷属性を付着",
  celestia: "開幕に3ターン防御DOWN付与＆EXゲージ+25%",
  sylphy:   "開幕にAP+2＆追加1ドローで最速展開",
  serina:   "毎ターン小隊HP10%回復＆EXゲージ+12%",
  lily:     "開幕に特大聖壁展開＆ターン経過時の防壁維持率UP",
  marina:   "開幕に水属性付着＆ボス部位破壊ダメージ大幅UP",
  iris:     "開幕次撃強化＆3連チェイン3枚目の火力を極大強化"
};

function goEsc(s) {
  if (typeof escapeHtml === "function") return escapeHtml(s);
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

function goTodayInfo() {
  const raw = typeof getEventTodayStr === "function"
    ? getEventTodayStr()
    : new Date().toISOString().slice(0, 10);
  const m = String(raw).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const month = m ? Number(m[2]) : (new Date().getMonth() + 1);
  const day = m ? Number(m[3]) : new Date().getDate();
  return { str: raw, month, day };
}

function goGetScheduleInfo() {
  const { month, day } = goTodayInfo();
  const monthMap = {
    11: "mikoto", 12: "mikoto",
    1: "celestia", 2: "sylphy", 3: "serina",
    4: "lily", 5: "marina", 6: "iris"
  };
  let puId = monthMap[month] || GO_LIMITED_ORDER[(month + 5) % GO_LIMITED_ORDER.length];
  const chars = window.MF_DATA?.CHARACTERS || {};
  if (!chars[puId]) {
    const anyLim = Object.values(chars).find(c => c.limited && c.rarity === "SSR");
    puId = anyLim ? anyLim.id : "lunaria";
  }

  const rerunActive = day >= 11 && day <= 20;
  const rerunPool = GO_LIMITED_ORDER.filter(id => id !== puId && chars[id]);
  const rerunId = rerunPool[(month - 1) % Math.max(1, rerunPool.length)] || puId;
  return { month, day, puId, rerunActive, rerunId };
}

function goEnsureState() {
  if (typeof state === "undefined" || !state) return;
  if (typeof state.gachaPity !== "number") state.gachaPity = 0;
  if (typeof state.gachaGuaranteed !== "boolean") state.gachaGuaranteed = false;
  if (typeof state.cardPity !== "number") state.cardPity = 0;
  if (!Array.isArray(state.ownedChars)) state.ownedChars = ["protagonist"];
  if (!state.charLevels) state.charLevels = { protagonist: 1 };
  if (!state.charMemories) state.charMemories = {};
  if (typeof state.arcCrests !== "number") state.arcCrests = 0;
  if (typeof state.cardTickets !== "number") state.cardTickets = 0;
  if (!state.ownedCards && window.MF_CARDS?.STARTER_OWNED_CARDS) {
    state.ownedCards = { ...window.MF_CARDS.STARTER_OWNED_CARDS };
  }
}

function goGetCharPool(mode, puId) {
  const all = Object.values(window.MF_DATA?.CHARACTERS || {}).filter(
    c => c && !c.isProtagonist && c.id !== "protagonist"
  );
  const stdSSR = all.filter(c => c.rarity === "SSR" && !c.limited);
  const puChar = all.find(c => c.id === puId) || stdSSR[0] || all[0];
  return {
    puChar,
    stdSSR: stdSSR.length ? stdSSR : all.filter(c => c.rarity === "SSR"),
    SR: all.filter(c => c.rarity === "SR"),
    R:  all.filter(c => c.rarity === "R"),
    N:  all.filter(c => c.rarity === "N"),
    all
  };
}

function goPickRandom(arr, fallback) {
  if (Array.isArray(arr) && arr.length > 0) return arr[Math.floor(Math.random() * arr.length)];
  return fallback;
}

function goGetCharSsrProb(nextPity) {
  if (nextPity >= GO_CHAR_RATES.HARD_PITY) return 1.0;
  if (nextPity >= GO_CHAR_RATES.SOFT_PITY_START) {
    return Math.min(0.95, GO_CHAR_RATES.SSR + (nextPity - GO_CHAR_RATES.SOFT_PITY_START + 1) * 0.032);
  }
  return GO_CHAR_RATES.SSR;
}

function goGetCardSsrProb(nextPity) {
  if (nextPity >= GO_CARD_RATES.HARD_PITY) return 1.0;
  if (nextPity >= GO_CARD_RATES.SOFT_PITY_START) {
    return Math.min(0.92, GO_CARD_RATES.SSR + (nextPity - GO_CARD_RATES.SOFT_PITY_START + 1) * 0.060);
  }
  return GO_CARD_RATES.SSR;
}


function goRollOneChar(mode, puId, forceSrPlus = false) {
  goEnsureState();
  const pool = goGetCharPool(mode, puId);
  const nextPity = state.gachaPity + 1;
  const ssrProb = goGetCharSsrProb(nextPity);
  const r = Math.random();

  let rarity = "N";
  if (r < ssrProb) rarity = "SSR";
  else if (forceSrPlus || r < ssrProb + GO_CHAR_RATES.SR) rarity = "SR";
  else if (r < ssrProb + GO_CHAR_RATES.SR + GO_CHAR_RATES.R) rarity = "R";
  else rarity = "N";

  let ch = null;
  let isPickupHit = false;
  if (rarity === "SSR") {
    state.gachaPity = 0;
    if (mode === "pickup" || mode === "rerun") {
      if (state.gachaGuaranteed || Math.random() < 0.5) {
        ch = pool.puChar;
        state.gachaGuaranteed = false;
        isPickupHit = true;
      } else {
        ch = goPickRandom(pool.stdSSR, pool.puChar);
        state.gachaGuaranteed = true;
      }
    } else {
      ch = goPickRandom(pool.stdSSR, pool.all[0]);
    }
  } else {
    state.gachaPity = nextPity;
    if (rarity === "SR") ch = goPickRandom(pool.SR, pool.all[0]);
    else if (rarity === "R") ch = goPickRandom(pool.R, pool.all[0]);
    else ch = goPickRandom(pool.N, pool.R[0] || pool.all[0]);
  }

  let statusTag = "";
  let statusKind = "new";
  if (!state.ownedChars.includes(ch.id)) {
    state.ownedChars.push(ch.id);
    state.charLevels[ch.id] = state.charLevels[ch.id] || 1;
    statusTag = "NEW!";
    statusKind = "new";
  } else {
    const curDupe = window.MF_LIMIT_BREAK?.getDupeCount ? window.MF_LIMIT_BREAK.getDupeCount(ch.id) : 0;
    const curMem = Number(state.charMemories[ch.id] || 0);
    if (curDupe + curMem < 5) {
      state.charMemories[ch.id] = curMem + 1;
      statusTag = "✨ 記憶+1";
      statusKind = "memory";
    } else {
      const crestVal = (ch.limited && ch.rarity === "SSR")
        ? GO_CHAR_OVERFLOW_CRESTS.LIMITED_SSR
        : (GO_CHAR_OVERFLOW_CRESTS[ch.rarity] || 5);
      state.arcCrests += crestVal;
      statusTag = `💠 クレスト+${crestVal}`;
      statusKind = "crest";
    }
  }

  return { kind: "char", rarity: ch.rarity, item: ch, isPickupHit, statusTag, statusKind };
}

function goRollOneCard(forceSrPlus = false) {
  goEnsureState();
  const poolObj = window.MF_CARDS?.ensurePool ? window.MF_CARDS.ensurePool() : (window.MF_CARDS?.TACTIC_CARDS || {});
  const all = Object.values(poolObj);
  const byRar = {
    SSR: all.filter(c => c.rarity === "SSR"),
    SR:  all.filter(c => c.rarity === "SR"),
    R:   all.filter(c => c.rarity === "R"),
    N:   all.filter(c => c.rarity === "N")
  };

  const nextPity = state.cardPity + 1;
  const ssrProb = goGetCardSsrProb(nextPity);
  const r = Math.random();

  let rarity = "N";
  if (r < ssrProb) rarity = "SSR";
  else if (forceSrPlus || r < ssrProb + GO_CARD_RATES.SR) rarity = "SR";
  else if (r < ssrProb + GO_CARD_RATES.SR + GO_CARD_RATES.R) rarity = "R";
  else rarity = "N";

  if (rarity === "SSR") state.cardPity = 0;
  else state.cardPity = nextPity;

  const card = goPickRandom(byRar[rarity], byRar.R[0] || all[0]);
  state.ownedCards = state.ownedCards || {};
  const prevLv = Number(state.ownedCards[card.id] || 0);

  let statusTag = "";
  let statusKind = "new";
  if (prevLv === 0) {
    state.ownedCards[card.id] = 1;
    statusTag = "NEW! Lv.1";
    statusKind = "new";
  } else if (prevLv < 5) {
    state.ownedCards[card.id] = prevLv + 1;
    statusTag = `Lv.${prevLv} ▶ Lv.${prevLv + 1}`;
    statusKind = "levelup";
  } else {
    const cr = GO_CARD_OVERFLOW_CRESTS[card.rarity] || 2;
    state.arcCrests += cr;
    statusTag = `MAX変換 💠+${cr}`;
    statusKind = "crest";
  }

  return { kind: "card", rarity: card.rarity, item: card, isPickupHit: false, statusTag, statusKind };
}

function goExecCharScout(mode, count) {
  if (goIsPulling) return;
  goEnsureState();
  const sched = goGetScheduleInfo();
  if (mode === "rerun" && !sched.rerunActive) {
    showToast("🔒 中旬復刻スカウトは毎月11日〜20日に開催されます");
    return;
  }

  const cost = count === 10 ? 1600 : 160;
  if ((state.gems || 0) < cost) {
    showToast(`💎 結晶石が不足しています（必要：${cost.toLocaleString()}）`);
    return;
  }

  state.gems -= cost;
  state.totalGachaPulls = (state.totalGachaPulls || 0) + count;
  const puId = mode === "rerun" ? sched.rerunId : sched.puId;

  const results = [];
  let hasSrPlus = false;
  for (let i = 0; i < count; i++) {
    const force = count === 10 && i === 9 && !hasSrPlus;
    const res = goRollOneChar(mode, puId, force);
    if (res.rarity === "SSR" || res.rarity === "SR") hasSrPlus = true;
    results.push(res);
  }

  if (typeof saveGame === "function") saveGame();
  if (typeof renderTopBar === "function") renderTopBar();
  if (typeof updateTabletBadge === "function") updateTabletBadge();
  renderGachaView();
  goPlayOrbitalDropSequence(results, mode === "standard" ? "STANDARD RECRUIT" : "LIMITED ORBITAL DROP");
}

function goExecCardScout(count) {
  if (goIsPulling) return;
  goEnsureState();
  const cost = count === 10 ? 8 : 1;
  if ((state.cardTickets || 0) < cost) {
    showToast(`🎟️ 戦術パック券が不足しています（必要：${cost}枚）`);
    return;
  }

  state.cardTickets -= cost;
  state.totalCardPulls = (state.totalCardPulls || 0) + count;

  const results = [];
  let hasSrPlus = false;
  for (let i = 0; i < count; i++) {
    const force = count === 10 && i === 9 && !hasSrPlus;
    const res = goRollOneCard(force);
    if (res.rarity === "SSR" || res.rarity === "SR") hasSrPlus = true;
    results.push(res);
  }

  if (typeof saveGame === "function") saveGame();
  if (typeof renderTopBar === "function") renderTopBar();
  if (typeof updateTabletBadge === "function") updateTabletBadge();
  renderGachaView();
  goPlayOrbitalDropSequence(results, "TACTICAL DATA ARCHIVE");
}

function goBuyCardTickets(qty) {
  goEnsureState();
  const cost = qty * 2000;
  if ((state.credits || 0) < cost) {
    showToast(`🪙 クレジットが不足しています（必要：${cost.toLocaleString()}）`);
    return;
  }
  state.credits -= cost;
  state.cardTickets += qty;
  if (typeof saveGame === "function") saveGame();
  if (typeof playSfx === "function") playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  renderGachaView();
  showToast(`🎟️ 戦術パック券を ${qty}枚 購入しました！`);
}

// =========================================================
// 🔊 専用サウンド合成エンジン（降下・ブラックアウト・開封・昇格割れ・SSRファンファーレ）
// =========================================================
function goPlayNoiseBurst(ctx, startTime, duration, volume, highpassHz = 1200) {
  const sampleRate = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sampleRate * duration));
  const buf = ctx.createBuffer(1, len, sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const flt = ctx.createBiquadFilter();
  flt.type = "highpass";
  flt.frequency.setValueAtTime(highpassHz, startTime);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
  src.connect(flt); flt.connect(gain); gain.connect(ctx.destination);
  src.start(startTime);
  src.stop(startTime + duration + 0.02);
}

function goPlayDropSfx(phase, rarity = "R") {
  if (typeof state !== "undefined" && state && state.soundOn === false) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!goAudioCtx) goAudioCtx = new AC();
    if (goAudioCtx.state === "suspended") goAudioCtx.resume();
    const ctx = goAudioCtx;
    const now = ctx.currentTime;

    if (phase === "prepare") {
      [440, 587.3, 880].forEach((f, idx) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        const t = now + idx * 0.2;
        o.type = "triangle"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.06, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.19);
      });
      const hum = ctx.createOscillator(), hg = ctx.createGain();
      hum.type = "sine";
      hum.frequency.setValueAtTime(52, now);
      hum.frequency.linearRampToValueAtTime(115, now + 0.95);
      hg.gain.setValueAtTime(0.001, now);
      hg.gain.linearRampToValueAtTime(0.15, now + 0.7);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      hum.connect(hg); hg.connect(ctx.destination);
      hum.start(now); hum.stop(now + 1.05);

    } else if (phase === "blackout") {
      // 暗転・緊急通信割り込み音（重低音ドロップ＋高周波警告パルス）
      const sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(92, now);
      sub.frequency.exponentialRampToValueAtTime(24, now + 0.85);
      sg.gain.setValueAtTime(0.45, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      sub.connect(sg); sg.connect(ctx.destination);
      sub.start(now); sub.stop(now + 0.92);

      [987.77, 1318.5, 987.77, 1479.98].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        const t = now + 0.25 + i * 0.16;
        o.type = "square"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.065, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.15);
      });

    } else if (phase === "descend") {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(250, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 1.5);
      const flt = ctx.createBiquadFilter();
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(760, now);
      flt.frequency.exponentialRampToValueAtTime(170, now + 1.5);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.3);
      gain.gain.linearRampToValueAtTime(0.22, now + 1.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(flt); flt.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 1.6);
      goPlayNoiseBurst(ctx, now + 0.1, 1.3, 0.055, 650);

    } else if (phase === "scan") {
      [330, 392, 494, 587, 659].forEach((f, idx) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        const t = now + idx * 0.1;
        o.type = "sine"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.055, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.11);
      });

    } else if (phase === "crack") {
      // 昇格演出：ガラス割れ＆高圧ノイズ＋上昇スイープ
      goPlayNoiseBurst(ctx, now, 0.24, 0.22, 2200);
      goPlayNoiseBurst(ctx, now + 0.09, 0.28, 0.18, 3400);
      [1864, 2489, 3135, 3951].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        const t = now + i * 0.032;
        o.type = "triangle"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.18);
      });
      const rise = ctx.createOscillator(), rg = ctx.createGain();
      rise.type = "sawtooth";
      rise.frequency.setValueAtTime(180, now + 0.15);
      rise.frequency.exponentialRampToValueAtTime(rarity === "SSR" ? 1320 : 880, now + 0.62);
      rg.gain.setValueAtTime(0.001, now + 0.15);
      rg.gain.linearRampToValueAtTime(0.11, now + 0.55);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      rise.connect(rg); rg.connect(ctx.destination);
      rise.start(now + 0.15); rise.stop(now + 0.7);

    } else if (phase === "override") {
      [523.25, 783.99, 523.25, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        const t = now + i * 0.085;
        o.type = "square"; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.08, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.14);
      });

    } else if (phase === "card_open") {
      // 1枚ずつの開封音（N / R / SR / SSRで音色と煌めきを差別化）
      if (rarity === "N") {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(340, now);
        o.frequency.exponentialRampToValueAtTime(510, now + 0.11);
        g.gain.setValueAtTime(0.075, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + 0.15);
      } else if (rarity === "R") {
        [392, 523.25, 659.25].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          const t = now + i * 0.04;
          o.type = "triangle"; o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.075, t);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
          o.connect(g); g.connect(ctx.destination);
          o.start(t); o.stop(t + 0.22);
        });
      } else if (rarity === "SR") {
        // 紫結晶の煌めき和音
        [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          const t = now + i * 0.048;
          o.type = "triangle"; o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.09, t);
          g.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
          o.connect(g); g.connect(ctx.destination);
          o.start(t); o.stop(t + 0.45);
        });
      } else {
        // SSR 重厚衝撃＋荘厳ファンファーレ
        const sub = ctx.createOscillator(), sg = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(150, now);
        sub.frequency.exponentialRampToValueAtTime(28, now + 0.85);
        sg.gain.setValueAtTime(0.46, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        sub.connect(sg); sg.connect(ctx.destination);
        sub.start(now); sub.stop(now + 0.92);

        const notes = [293.66, 440, 587.33, 739.99, 880, 1174.66, 1479.98];
        notes.forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          const t = now + 0.04 + i * 0.06;
          o.type = i % 2 === 0 ? "triangle" : "sine";
          o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.11, t + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0005, t + 0.95);
          o.connect(g); g.connect(ctx.destination);
          o.start(t); o.stop(t + 1.0);
        });
      }

    } else if (phase === "impact") {
      const sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(rarity === "SSR" ? 145 : 102, now);
      sub.frequency.exponentialRampToValueAtTime(26, now + (rarity === "SSR" ? 0.9 : 0.45));
      sg.gain.setValueAtTime(0.48, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + (rarity === "SSR" ? 0.95 : 0.5));
      sub.connect(sg); sg.connect(ctx.destination);
      sub.start(now); sub.stop(now + 0.98);

      const chord = rarity === "SSR"
        ? [293.66, 440, 587.33, 880, 1174.66]
        : (rarity === "SR" ? [261.63, 392, 523.25, 659.25] : [220, 329.63]);
      chord.forEach((f, idx) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        const t0 = now + idx * 0.06;
        o.type = rarity === "SSR" ? "triangle" : "sine";
        o.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(rarity === "SSR" ? 0.1 : 0.065, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0005, t0 + (rarity === "SSR" ? 0.78 : 0.35));
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + 0.8);
      });
    }
  } catch (_) {}
}

// =========================================================
// 🛰️ 軌道降下シネマティック ＋ 1枚ずつ公開 ＋ 昇格演出
// =========================================================
function goClearDropTimers() {
  goDropTimers.forEach(t => clearTimeout(t));
  goDropTimers = [];
}

function goEnsureDropOverlay() {
  let ov = document.getElementById("go-drop-overlay");
  if (!ov) {
    ov = document.createElement("div");
    ov.id = "go-drop-overlay";
    ov.className = "go-drop-overlay";
    document.body.appendChild(ov);
  }
  return ov;
}

// 各1枚ごとの昇格演出パターンを事前抽選
function goPlanIndividualPromotions(results, dropWasGolden) {
  let hasFakeSsr = false;
  return results.map(entry => {
    const r = entry.rarity;
    if (r === "SSR") {
      // 降下時に金を見せていないときは高確率で個別逆転昇格（R→SSR超大逆転 or SR→SSR逆転）
      const roll = Math.random();
      if (!dropWasGolden && roll < 0.38) {
        hasFakeSsr = true;
        return { ...entry, promoFrom: "R", promoMode: "mega_override" }; // 🌈 青→虹超大逆転
      }
      if (roll < (dropWasGolden ? 0.28 : 0.82)) {
        hasFakeSsr = true;
        return { ...entry, promoFrom: "SR", promoMode: "sr_to_ssr" }; // 👑 紫→金逆転昇格
      }
      return { ...entry, promoFrom: null, promoMode: entry.isPickupHit ? "pickup_direct" : "ssr_direct" };
    }
    if (r === "SR") {
      // SRの30%で「R(青)→SR(紫)」の昇格演出
      if (Math.random() < 0.32) {
        return { ...entry, promoFrom: "R", promoMode: "r_to_sr" };
      }
    }
    return { ...entry, promoFrom: null, promoMode: null };
  });
}

function goPlayOrbitalDropSequence(results, protocolName) {
  goClearDropTimers();
  goIsPulling = true;

  const hasSSR = results.some(r => r.rarity === "SSR");
  const hasPickup = results.some(r => r.isPickupHit);
  const hasSR = results.some(r => r.rarity === "SR");
  const topRarity = hasSSR ? "SSR" : (hasSR ? "SR" : "R");

  // 降下演出のバリエーション抽選
  // "blackout_pu" : 暗転通信割り込み（PU/SSR激熱確定）
  // "override_pod": 紫着弾→金オーバーライド（SSR確定）
  // "gold_direct" : 黄金軌道（SSR確定）
  // "stealth_ssr" : あえて蒼／紫のまま降下し、1枚ずつ開封時に逆転昇格させるドキドキ仕様
  // "purple_high" : 紫雷高出力（SR以上）
  // "blue_std"    : 標準蒼軌道
  let dropStyle = "blue_std";
  if (hasSSR) {
    const rv = Math.random();
    if (hasPickup && rv < 0.34) dropStyle = "blackout_pu";
    else if (rv < 0.58) dropStyle = "override_pod";
    else if (rv < 0.80) dropStyle = "stealth_ssr";
    else dropStyle = "gold_direct";
  } else if (hasSR) {
    dropStyle = Math.random() < 0.65 ? "purple_high" : "blue_std";
  }

  const dropShowedGold = dropStyle === "gold_direct" || dropStyle === "override_pod" || dropStyle === "blackout_pu";
  const plannedResults = goPlanIndividualPromotions(results, dropShowedGold);

  goActiveSeq = {
    results: plannedResults,
    protocolName,
    topRarity,
    dropStyle,
    revealIdx: 0,
    revealLocked: false,
    phase: "drop"
  };

  const ov = goEnsureDropOverlay();
  ov.className = "go-drop-overlay active";

  // バリエーションA：暗転ブラックアウト緊急通信割り込み（限定PU/SSR激熱確定！）
  if (dropStyle === "blackout_pu") {
    ov.style.setProperty("--go-sig", "#f3cf00");
    ov.innerHTML = `
      <div class="go-blackout-screen">
        <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>
        <div class="go-bo-warn">⚠ EMERGENCY INTERCEPT // PRIORITY 0</div>
        <div class="go-bo-title">高純度アーク信号・異常検知</div>
        <div class="go-bo-sub">ORBITAL SEAL BROKEN — CLASS SSR CONFIRMED</div>
        <div class="go-bo-line"></div>
      </div>
    `;
    goPlayDropSfx("blackout", "SSR");
    goDropTimers.push(setTimeout(() => goRunOrbitalPodDrop("gold_direct"), 1750));
    return;
  }

  goRunOrbitalPodDrop(dropStyle);
}

function goRunOrbitalPodDrop(dropStyle) {
  if (!goActiveSeq) return;
  const ov = goEnsureDropOverlay();
  const { protocolName, topRarity } = goActiveSeq;

  const isOverride = dropStyle === "override_pod";
  const isGold = dropStyle === "gold_direct";
  const isPurple = dropStyle === "purple_high" || dropStyle === "override_pod" || (dropStyle === "stealth_ssr" && Math.random() < 0.5);
  const revealColor = isGold ? "#f3cf00" : (isPurple ? "#b565ff" : "#38a3ff");

  ov.style.setProperty("--go-sig", isGold ? "#f3cf00" : "#18e0a8");
  ov.className = `go-drop-overlay active ${isGold ? "go-gold-trail" : (isPurple ? "go-purple-trail" : "")}`;

  ov.innerHTML = `
    <div class="ef-cine-grid"></div>
    <div class="ef-cine-scan"></div>
    <div class="ef-cine-hazard top"></div>
    <div class="ef-cine-hazard bottom"></div>
    <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>

    <div id="go-drop-stage" class="go-drop-stage">
      <div class="go-tele-top">
        <span>// ${goEsc(protocolName)}</span>
        <span id="go-alt-readout">ALT 12,000m</span>
      </div>

      <div class="go-rail">
        <div id="go-reticle" class="go-reticle"></div>
        <div id="go-beam" class="go-beam"></div>
        <div id="go-pod" class="go-pod waiting">
          <div class="go-pod-core">◆</div>
        </div>
        <div id="go-shockwave" class="go-shockwave"></div>
        <div id="go-shockwave-2" class="go-shockwave second"></div>
      </div>

      <div id="go-signal-plate" class="go-signal-plate">
        <div id="go-sig-code" class="go-sig-code">PHASE 01 // ORBITAL CALIBRATION</div>
        <div id="go-sig-main" class="go-sig-main">${isGold ? "HIGH-OUTPUT LOCKED!!" : "TARGET LOCKING..."}</div>
        <div class="go-scan-bar"><div id="go-scan-fill" class="go-scan-fill"></div></div>
      </div>
    </div>
  `;

  // Phase 1（0.0s〜0.9s）
  goPlayDropSfx("prepare", topRarity);
  goDropTimers.push(setTimeout(() => {
    const fill = document.getElementById("go-scan-fill");
    if (fill) fill.style.width = "35%";
  }, 80));

  // Phase 2（0.9s〜2.4s）：大気圏突入＆降下
  goDropTimers.push(setTimeout(() => {
    const pod = document.getElementById("go-pod");
    const beam = document.getElementById("go-beam");
    const sigCode = document.getElementById("go-sig-code");
    const sigMain = document.getElementById("go-sig-main");
    const fill = document.getElementById("go-scan-fill");
    if (pod) { pod.classList.remove("waiting"); pod.classList.add("descending"); }
    if (beam) beam.classList.add("ignited");
    if (sigCode) sigCode.textContent = "PHASE 02 // ATMOSPHERIC RE-ENTRY";
    if (sigMain) sigMain.textContent = isGold ? "GOLDEN DESCENT!!" : "ORBITAL DESCENT";
    if (fill) fill.style.width = "72%";
    goPlayDropSfx("descend", topRarity);

    const altEl = document.getElementById("go-alt-readout");
    for (let i = 1; i <= 10; i++) {
      goDropTimers.push(setTimeout(() => {
        const alt = Math.max(0, 12000 - i * 1200);
        if (altEl) altEl.textContent = alt === 0 ? "IMPACT // 0m" : `ALT ${alt.toLocaleString()}m`;
      }, i * 145));
    }
  }, 900));

  // Phase 3（2.4s〜）：着弾衝撃波＆波形解析 → 1枚ずつ公開フェーズへ
  goDropTimers.push(setTimeout(() => {
    const stage = document.getElementById("go-drop-stage");
    const wave1 = document.getElementById("go-shockwave");
    const wave2 = document.getElementById("go-shockwave-2");
    const sigCode = document.getElementById("go-sig-code");
    const sigMain = document.getElementById("go-sig-main");
    const fill = document.getElementById("go-scan-fill");

    ov.style.setProperty("--go-sig", revealColor);
    if (stage) stage.classList.add("impact-shake");
    if (wave1) wave1.classList.add("boom");
    if (wave2) wave2.classList.add("boom");
    if (fill) fill.style.width = "100%";

    goPlayDropSfx("impact", isGold ? "SSR" : (isPurple ? "SR" : "R"));

    if (isOverride) {
      if (sigCode) sigCode.textContent = "PHASE 03 // ANALYZING SIGNATURE...";
      if (sigMain) sigMain.textContent = "SIGNAL CLASS // SR";
      goDropTimers.push(setTimeout(() => goPlayDropSfx("scan", "SR"), 320));

      goDropTimers.push(setTimeout(() => {
        ov.style.setProperty("--go-sig", "#f3cf00");
        ov.classList.add("ssr-override");
        if (stage) { stage.classList.remove("impact-shake"); void stage.offsetWidth; stage.classList.add("impact-shake"); }
        goPlayDropSfx("crack", "SSR");
        goDropTimers.push(setTimeout(() => goPlayDropSfx("override", "SSR"), 260));
        if (sigCode) sigCode.textContent = "⚠ SIGNAL OVERRIDE // LIMIT EXCEEDED";
        if (sigMain) sigMain.textContent = "CLASS SSR DETECTED!!";

        goDropTimers.push(setTimeout(() => goStartOneByOneReveal(), 1150));
      }, 950));
    } else {
      if (sigCode) {
        sigCode.textContent = isGold
          ? "⚠ PHASE 03 // EXTREME ARC OUTPUT"
          : (isPurple ? "PHASE 03 // HIGH-GRADE SIGNATURE" : "PHASE 03 // STANDARD SIGNATURE");
      }
      if (sigMain) {
        sigMain.textContent = isGold
          ? "CLASS SSR DETECTED!!"
          : (isPurple ? "CLASS SR CONFIRMED" : "POD TOUCHDOWN");
      }
      goDropTimers.push(setTimeout(() => goPlayDropSfx("scan", isGold ? "SSR" : (isPurple ? "SR" : "R")), 320));
      goDropTimers.push(setTimeout(() => goStartOneByOneReveal(), isGold ? 1150 : 950));
    }
  }, 2400));
}

// =========================================================
// 🎴 1枚ずつ順次公開 ＆ 個別逆転昇格演出
// =========================================================
function goRarityColor(rar) {
  if (rar === "SSR") return "#f3cf00";
  if (rar === "SR")  return "#b565ff";
  if (rar === "R")   return "#38a3ff";
  return "#8fa0be";
}

function goBuildProgressDots(total, currentIdx, results) {
  if (total <= 1) return "";
  return `
    <div class="go-reveal-dots">
      ${results.map((r, i) => {
        const revealed = i < currentIdx;
        const cur = i === currentIdx;
        const cls = revealed ? `done rar-${r.rarity}` : (cur ? "current" : "");
        return `<span class="go-rev-dot ${cls}"></span>`;
      }).join("")}
    </div>
  `;
}

function goStartOneByOneReveal() {
  if (!goActiveSeq) return;
  goActiveSeq.phase = "one_by_one";
  goShowSingleReveal(0);
}

function goShowSingleReveal(idx) {
  goClearDropTimers();
  if (!goActiveSeq) return;
  const total = goActiveSeq.results.length;
  if (idx >= total) {
    goShowResultBoard();
    return;
  }

  goActiveSeq.revealIdx = idx;
  const entry = goActiveSeq.results[idx];

  // 昇格演出があるカードは、まず偽のレアリティ結晶（RまたはSR）を見せてから割れ→逆転昇格！
  if (entry.promoFrom) {
    goShowPromotionTease(idx, entry);
  } else {
    goRenderSingleFinalCard(idx, entry, false);
  }
}

function goShowPromotionTease(idx, entry) {
  goActiveSeq.revealLocked = true;
  const ov = goEnsureDropOverlay();
  const fakeRar = entry.promoFrom; // "R" or "SR"
  const fakeCol = goRarityColor(fakeRar);
  const isMega = entry.promoMode === "mega_override";
  const isSsrPromo = entry.rarity === "SSR";

  ov.style.setProperty("--go-sig", fakeCol);
  ov.className = "go-drop-overlay active";

  ov.innerHTML = `
    <div class="ef-cine-grid"></div>
    <div class="ef-cine-scan"></div>
    <div class="ef-cine-hazard top"></div>
    <div class="ef-cine-hazard bottom"></div>
    <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>

    <div class="go-promo-stage" id="go-promo-stage" onclick="goForceFinishPromotion(${idx})">
      <div class="ef-cine-hud-top">
        <span class="ef-code">// DECODING SIGNAL ${idx + 1} / ${goActiveSeq.results.length}</span>
        <span class="ef-code" id="go-promo-tag">CLASS ${fakeRar}</span>
      </div>
      ${goBuildProgressDots(goActiveSeq.results.length, idx, goActiveSeq.results)}

      <div class="go-crystal-wrap" id="go-crystal-wrap">
        <div class="go-crystal-core rar-${fakeRar}" id="go-crystal-core">
          <span class="go-crystal-rar">${fakeRar}</span>
        </div>
        <div class="go-crack-lines" id="go-crack-lines"></div>
      </div>

      <div class="go-promo-msg" id="go-promo-msg">DECODING UNIT DATA...</div>
    </div>
  `;

  goPlayDropSfx("card_open", fakeRar);

  // 0.65秒後：ノイズ＆ひび割れ発生 → 昇格発動！
  goDropTimers.push(setTimeout(() => {
    const stage = document.getElementById("go-promo-stage");
    const core = document.getElementById("go-crystal-core");
    const cracks = document.getElementById("go-crack-lines");
    const msg = document.getElementById("go-promo-msg");
    const tag = document.getElementById("go-promo-tag");

    ov.style.setProperty("--go-sig", isMega ? "#ff66cc" : goRarityColor(entry.rarity));
    if (stage) stage.classList.add("go-promo-shake");
    if (cracks) cracks.classList.add("shatter");
    if (core) {
      core.className = `go-crystal-core promo-burst rar-${entry.rarity} ${isMega ? "mega-rainbow" : ""}`;
      core.innerHTML = `<span class="go-crystal-rar">${entry.rarity}!</span>`;
    }
    if (tag) tag.textContent = isMega ? "⚠ SYSTEM OVERRIDE!!" : "⚡ RANK UP!!";
    if (msg) {
      msg.innerHTML = isMega
        ? `<span style="color:#f3cf00;">🌈 超大逆転！ ${fakeRar} ▶▶ SSR OVERRIDE!!</span>`
        : (isSsrPromo
            ? `<span style="color:#f3cf00;">👑 逆転昇格！ ${fakeRar} ▶ SSR!!</span>`
            : `<span style="color:#d29bff;">⚡ 昇格！ ${fakeRar} ▶ SR!!</span>`);
    }

    goPlayDropSfx("crack", entry.rarity);
    if (isMega) {
      goDropTimers.push(setTimeout(() => goPlayDropSfx("override", "SSR"), 220));
    }

    goDropTimers.push(setTimeout(() => {
      goActiveSeq.revealLocked = false;
      goRenderSingleFinalCard(idx, entry, true);
    }, isSsrPromo ? 1050 : 780));
  }, 620));
}

function goForceFinishPromotion(idx) {
  if (!goActiveSeq || goActiveSeq.revealIdx !== idx) return;
  goClearDropTimers();
  goActiveSeq.revealLocked = false;
  goRenderSingleFinalCard(idx, goActiveSeq.results[idx], true);
}

function goRenderSingleFinalCard(idx, entry, wasPromoted) {
  if (!goActiveSeq) return;
  const ov = goEnsureDropOverlay();
  const total = goActiveSeq.results.length;
  const rar = entry.rarity;
  const sigCol = goRarityColor(rar);
  const isChar = entry.kind === "char";
  const it = entry.item;
  const el = window.MF_DATA?.ELEMENTS?.[it.element] || { icon: "✨", name: "煌", color: sigCol };

  ov.style.setProperty("--go-sig", sigCol);
  ov.className = `go-drop-overlay active go-single-rar-${rar} ${entry.promoMode === "mega_override" ? "go-mega-glow" : ""}`;

  const visual = isChar
    ? (window.MF_SPRITES?.portraitHTML ? window.MF_SPRITES.portraitHTML(it, "contain") : `<div style="font-size:74px;">${it.emoji || "👤"}</div>`)
    : `<div class="go-ssr-card-visual el-pat-${it.element} rar-${rar}">
         <div style="font-size:56px;">${it.icon || "🃏"}</div>
         <div style="font-size:13.5px; font-weight:900; margin-top:6px;">${goEsc(it.name)}</div>
         <div style="font-size:11px; margin-top:4px; opacity:0.92;">${goEsc(it.summary || "")}</div>
       </div>`;

  const voice = isChar
    ? (Array.isArray(it.voiceLines) && it.voiceLines.length
        ? `「${goEsc(it.voiceLines[0])}」`
        : "「第7小隊へ合流します。よろしくお願いします。」")
    : goEsc(it.desc || it.summary || "");

  let promoBadge = "";
  if (wasPromoted) {
    if (entry.promoMode === "mega_override") {
      promoBadge = `<span class="go-promo-pill mega">🌈 ${entry.promoFrom}▶SSR 超大逆転!</span>`;
    } else if (rar === "SSR") {
      promoBadge = `<span class="go-promo-pill gold">👑 ${entry.promoFrom}▶SSR 逆転昇格!</span>`;
    } else {
      promoBadge = `<span class="go-promo-pill purple">⚡ ${entry.promoFrom}▶SR 昇格!</span>`;
    }
  }

  const rarBg = rar === "SSR" ? "#f3cf00" : (rar === "SR" ? "#b565ff" : (rar === "R" ? "#38a3ff" : "#7c8aa6"));
  const rarFg = rar === "SSR" ? "#111" : "#fff";
  const nextHint = idx + 1 < total
    ? `TAP FOR NEXT (${idx + 1}/${total}) // タップで次へ`
    : "TAP FOR SUMMARY // タップで結果一覧へ";

  ov.innerHTML = `
    <div class="ef-cine-grid"></div>
    <div class="ef-cine-scan"></div>
    ${(rar === "SSR" || rar === "SR" || wasPromoted) ? `<div class="ef-cine-flash"></div>` : ""}
    <div class="ef-cine-hazard top"></div>
    <div class="ef-cine-hazard bottom"></div>
    <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>

    <div class="ef-cine-stage go-single-enter" onclick="goNextSingleReveal()" style="cursor:pointer;">
      <div class="ef-cine-hud-top">
        <span class="ef-code">${isChar ? "OPERATOR DEPLOYED" : "TACTICAL ARCHIVE"} // ${rar}</span>
        <span class="ef-code">${idx + 1} / ${total}</span>
      </div>
      ${goBuildProgressDots(total, idx, goActiveSeq.results)}

      <div class="ef-cine-ring" style="opacity:${rar === "SSR" ? 0.72 : (rar === "SR" ? 0.45 : 0.2)}; border-color:${sigCol};"></div>

      <div class="ef-cine-portrait-wrap">
        ${visual}
      </div>

      <div class="ef-cine-banner" style="border-color:${sigCol};">
        <div class="ef-cine-sub">${el.icon} ${el.name}属性 ${entry.isPickupHit ? "／ 👑 PICKUP" : ""}</div>
        <div class="ef-cine-title" style="font-size:${rar === "SSR" ? 24 : 20}px;">${goEsc(it.name)}</div>
        <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
          <span class="rank-pill" style="background:${rarBg}; color:${rarFg};">★ ${rar}</span>
          <span class="rank-pill" style="background:#18e0a8; color:#111;">${goEsc(entry.statusTag)}</span>
          ${promoBadge}
        </div>
        <div class="ef-cine-voice">${voice}</div>
      </div>

      <div class="ef-cine-tap-hint">${nextHint}</div>
    </div>
  `;

  goPlayDropSfx("card_open", rar);

  // SSR/昇格直後の誤連打防止（0.32秒だけガード）
  goActiveSeq.revealLocked = true;
  goDropTimers.push(setTimeout(() => {
    if (goActiveSeq) goActiveSeq.revealLocked = false;
  }, rar === "SSR" ? 420 : 180));
}

function goNextSingleReveal() {
  if (!goActiveSeq || goActiveSeq.revealLocked) return;
  goShowSingleReveal(goActiveSeq.revealIdx + 1);
}

// 既存互換エイリアス
function goShowSsrSpotlight(idx) {
  goShowSingleReveal(idx);
}

function goSkipToResults() {
  goClearDropTimers();
  goShowResultBoard();
}

function goShowResultBoard() {
  goClearDropTimers();
  if (!goActiveSeq) { goCloseDropOverlay(); return; }
  goActiveSeq.phase = "results";

  const results = goActiveSeq.results;
  const ov = goEnsureDropOverlay();
  const ssrCnt = results.filter(r => r.rarity === "SSR").length;
  const srCnt = results.filter(r => r.rarity === "SR").length;

  ov.style.setProperty("--go-sig", ssrCnt > 0 ? "#f3cf00" : (srCnt > 0 ? "#b565ff" : "#38a3ff"));
  ov.className = "go-drop-overlay active";

  ov.innerHTML = `
    <div class="ef-cine-grid"></div>
    <div class="ef-cine-hazard top"></div>
    <div class="ef-cine-hazard bottom"></div>

    <div class="go-result-shell">
      <div class="ef-cine-hud-top" style="margin-bottom:4px;">
        <span class="ef-code">// DEPLOYMENT REPORT (${results.length} UNITS)</span>
        <span class="ef-code">SSR:${ssrCnt} / SR:${srCnt}</span>
      </div>
      <div style="font-size:10.5px; color:#c8d4ee; text-align:center; margin-bottom:7px; font-weight:800;">
        🔍 各キャラ・カードをタップすると性能やスキル詳細を確認できます
      </div>

      <div class="go-result-grid ${results.length === 1 ? "single" : ""}">
        ${results.map((r, i) => {
          const it = r.item;
          const el = window.MF_DATA?.ELEMENTS?.[it.element] || { icon: "✨" };
          const media = r.kind === "char"
            ? (window.MF_SPRITES?.portraitHTML ? window.MF_SPRITES.portraitHTML(it, "icon-lg") : `<div style="font-size:32px;">${it.emoji || "👤"}</div>`)
            : `<div class="go-res-card-ico el-pat-${it.element}">${it.icon || "🃏"}</div>`;
          return `
            <div class="go-res-tile rar-${r.rarity}" style="animation-delay:${i * 45}ms; cursor:pointer;" onclick="goOpenResultDetail(${i})">
              <div class="go-res-top">
                <span class="go-res-rar">${r.promoFrom ? "⚡" : ""}${r.rarity}</span>
                <span>${el.icon}</span>
              </div>
              <div class="go-res-media">${media}</div>
              <div class="go-res-name">${goEsc(it.name)}</div>
              <div class="go-res-tag kind-${r.statusKind}">${goEsc(r.statusTag)}</div>
              <div class="go-res-detail-hint">詳細を見る ▸</div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="go-result-footer">
        <button class="btn-primary" style="width:100%; padding:12px; font-size:14px;" onclick="goCloseDropOverlay()">
          ✅ 確認してスカウト画面へ戻る
        </button>
      </div>
    </div>
  `;
}

// ---------- 🔍 結果画面から開けるキャラ・カード詳細モーダル（最前面 z-index:2500） ----------
function goCloseResultDetail() {
  const m = document.getElementById("modal-go-detail");
  if (m) m.classList.remove("active");
}

function goOpenResultDetail(idx) {
  if (!goActiveSeq || !goActiveSeq.results[idx]) return;
  const entry = goActiveSeq.results[idx];
  const it = entry.item;
  const el = window.MF_DATA?.ELEMENTS?.[it.element] || { icon: "✨", name: "煌", color: "#f3cf00" };

  let modal = document.getElementById("modal-go-detail");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-go-detail";
    modal.className = "modal-overlay";
    modal.style.zIndex = "2500";
    modal.onclick = () => goCloseResultDetail();
    document.body.appendChild(modal);
  }

  let bodyHtml = "";

  if (entry.kind === "char") {
    const ch = typeof getCharProfile === "function" ? getCharProfile(it.id) : it;
    const lv = Number(state?.charLevels?.[ch.id] || 1);
    const dupe = window.MF_LIMIT_BREAK?.getDupeCount ? window.MF_LIMIT_BREAK.getDupeCount(ch.id) : 0;
    const mem = Number(state?.charMemories?.[ch.id] || 0);
    const pwr = typeof calcCharPower === "function" ? calcCharPower(ch.id) : 0;
    const wpLabel = GO_WEAPON_LABELS[ch.weapon] || "⚔️ 戦術武装";
    const sk = ch.skills || {};
    const limPassive = ch.limited && GO_LIMITED_PASSIVES[ch.id] ? GO_LIMITED_PASSIVES[ch.id] : "";
    const charCards = window.MF_CARDS?.getCharCards ? window.MF_CARDS.getCharCards(ch.id) : [];
    const voice = (Array.isArray(ch.voiceLines) && ch.voiceLines[0]) ? `「${ch.voiceLines[0]}」` : "";
    const portrait = window.MF_SPRITES?.portraitHTML
      ? window.MF_SPRITES.portraitHTML(ch, "contain")
      : `<div style="font-size:52px;">${ch.emoji || "👤"}</div>`;

    bodyHtml = `
      <div class="go-det-char-head">
        <div class="go-det-portrait">${portrait}</div>
        <div style="flex:1; min-width:0; text-align:left;">
          <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:4px;">
            <span class="rank-pill" style="background:${ch.rarity === "SSR" ? "#f3cf00" : "#18e0a8"}; color:#111;">${ch.limited ? "👑限定" : ""}${ch.rarity}</span>
            <span class="tag">${el.icon}${el.name}</span>
            <span class="tag">${wpLabel}</span>
          </div>
          <strong style="font-size:16px; display:block;">${goEsc(ch.name)}</strong>
          ${ch.role ? `<div style="font-size:10.5px; color:var(--muted); margin-top:2px;">${goEsc(ch.role)}</div>` : ""}
          <div style="margin-top:5px;">
            <span class="go-res-tag kind-${entry.statusKind}" style="display:inline-block;">${goEsc(entry.statusTag)}</span>
          </div>
          <div style="font-size:10.5px; font-weight:900; margin-top:5px;">
            Lv.${lv} ｜ 戦力 ${pwr.toLocaleString()} ｜ 凸＋${dupe}/5（記憶:${mem}）
          </div>
        </div>
      </div>

      ${voice ? `<div class="go-det-voice">${goEsc(voice)}</div>` : ""}

      ${limPassive ? `
        <div class="go-det-sec" style="border-color:#f3cf00; background:rgba(243,207,0,0.12);">
          <strong style="color:#f3cf00;">👑 限定固有パッシブ</strong>
          <div>${goEsc(limPassive)}</div>
        </div>
      ` : ""}

      <div class="go-det-sec">
        <strong>⚡ 固有スキル</strong>
        ${sk.normal ? `<div>・通常：${goEsc(sk.normal)}</div>` : ""}
        ${sk.active ? `<div>・戦技：${goEsc(sk.active)}</div>` : ""}
        ${sk.ult    ? `<div>・必殺：${goEsc(sk.ult)}</div>` : ""}
      </div>

      ${charCards.length ? `
        <div class="go-det-sec">
          <strong>🃏 バトル専用カード（3種）</strong>
          ${charCards.map(c => `
            <div class="go-det-mini-card">
              <span>${c.icon} <strong>${goEsc(c.name)}</strong>（AP${c.cost}）</span>
              <span style="color:var(--accent); font-weight:800;">${goEsc(c.summary)}</span>
            </div>
          `).join("")}
        </div>
      ` : ""}
    `;
  } else {
    const lv = window.MF_CARDS?.getCardLevel ? window.MF_CARDS.getCardLevel(it.id) : 1;
    const leveled = (window.MF_CARDS?.getLeveledTacticCard ? window.MF_CARDS.getLeveledTacticCard(it.id) : null) || it;
    const typeLabel = { attack: "⚔️ 攻撃", break: "💥 崩し", guard: "🛡️ 防御・反撃", buff: "✨ 戦術・支援", heal: "💚 回復", ult: "🌟 EX必殺" }[it.type] || "";
    const tipMap = {
      break: "💡 敵の『装甲硬化』や『必殺チャージ』に合わせると特効＆行動中断！",
      guard: "💡 敵の強襲や大技に合わせて展開すると被ダメージ激減・反撃できます！",
      attack: `💡 他の属性カードの直後に出すと『元素反応』が炸裂します！（${el.icon}${el.name}属性）`,
      buff: "💡 3連チェインの『1枚目』に置くと後続カードの威力を大きく伸ばせます！",
      heal: "💡 長期戦のボス攻略や高難度討伐での立て直しに活躍します！"
    };

    bodyHtml = `
      <div class="go-det-card-hero el-pat-${it.element}">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="rank-pill" style="background:#f3cf00; color:#111;">${it.rarity} Lv.${lv}</span>
          <span class="tcg-cost">${it.cost ?? 1}</span>
        </div>
        <div style="font-size:48px; margin:6px 0 4px;">${it.icon || "🃏"}</div>
        <strong style="font-size:16px; display:block; color:#fff;">${goEsc(it.name)}</strong>
        <div style="font-size:11px; color:#dfe8ff; margin-top:3px;">${el.icon}${el.name}属性 ／ ${typeLabel}</div>
        <div style="margin-top:6px;">
          <span class="go-res-tag kind-${entry.statusKind}" style="display:inline-block;">${goEsc(entry.statusTag)}</span>
        </div>
      </div>

      <div class="go-det-sec">
        <strong>✨ 効果サマリー</strong>
        <div style="font-weight:900; color:var(--accent); font-size:12.5px;">${goEsc(leveled.summary || it.summary || "")}</div>
      </div>

      <div class="go-det-sec">
        <strong>📖 カード詳細</strong>
        <div>${goEsc(it.desc || "")}</div>
      </div>

      ${tipMap[it.type] ? `<div class="go-det-sec" style="border-color:#18e0a8;"><div>${tipMap[it.type]}</div></div>` : ""}
    `;
  }

  modal.innerHTML = `
    <div class="modal-box" onclick="event.stopPropagation()" style="max-height:84dvh; overflow-y:auto;">
      <div class="top-row" style="margin-bottom:8px;">
        <strong style="font-size:13.5px;">🔍 ${entry.kind === "char" ? "隊員詳細データ" : "戦術カード詳細"}</strong>
        <button class="btn-xs" onclick="goCloseResultDetail()">閉じる ✕</button>
      </div>
      ${bodyHtml}
      <button class="btn-primary" style="width:100%; margin-top:10px; padding:10px;" onclick="goCloseResultDetail()">結果一覧へ戻る</button>
    </div>
  `;
  modal.classList.add("active");
  if (typeof playSfx === "function") playSfx("tap");
}

function goCloseDropOverlay() {
  goClearDropTimers();
  goCloseResultDetail();
  goIsPulling = false;
  goActiveSeq = null;
  const ov = document.getElementById("go-drop-overlay");
  if (ov) ov.classList.remove("active");
  renderGachaView();
  if (window.MF_LIMIT_BREAK?.renderCrestBanners) window.MF_LIMIT_BREAK.renderCrestBanners();
}

// ---------- 📊 提供割合モーダル ----------
function goOpenRatesModal() {
  let modal = document.getElementById("modal-go-rates");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-go-rates";
    modal.className = "modal-overlay";
    modal.style.zIndex = "1300";
    modal.onclick = () => modal.classList.remove("active");
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div class="modal-box" onclick="event.stopPropagation()" style="text-align:left;">
      <div class="top-row" style="margin-bottom:8px;">
        <strong style="font-size:14px;">📊 スカウト提供割合 ＆ 天井仕様</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-go-rates').classList.remove('active')">✕</button>
      </div>
      <div class="wk-step">
        <strong>🛰️ 隊員スカウト（限定PU／復刻／恒常）</strong><br>
        ・SSR：<strong>0.80%</strong>（120連目から確率上昇・160連でSSR確定）<br>
        ・SR：<strong>6.20%</strong>（10連ごとにSR以上1枠確定）<br>
        ・R：48.0% ／ N：48.0%<br>
        ・限定PUでSSR当選時50%でピックアップ対象（すり抜け時は次回SSR100%PU確定）
      </div>
      <div class="wk-step">
        <strong>🃏 戦術カードパック</strong><br>
        ・SSR：<strong>0.70%</strong>（65パックから確率上昇・80パックでSSR確定）<br>
        ・SR：<strong>5.80%</strong>（10連ごとにSR以上1枠確定）<br>
        ・R：46.5% ／ N：47.0%
      </div>
      <div class="wk-step">
        <strong>✨ 重複・完凸変換ルール</strong><br>
        ・所持済み隊員は自動で<strong>専用記憶+1</strong>（隊員詳細で手動限界突破）<br>
        ・完凸（＋5）超過時は<strong>💠スター・クレスト</strong>へ自動変換（限定SSR:+80 / SSR:+50 / SR:+15 / R:+5 / N:+2）<br>
        ・Lv.5到達済みカードもクレストへ自動変換（SSR:+30 / SR:+10 / R:+3 / N:+1）
      </div>
    </div>
  `;
  modal.classList.add("active");
  if (typeof playSfx === "function") playSfx("tap");
}

// ---------- 🛰️ スカウト画面（中旬復刻は11〜20日のみ表示） ----------
function goSelectTab(tabId) {
  goCurrentTab = tabId;
  try {
    if (typeof activeBannerId !== "undefined") activeBannerId = tabId;
  } catch (_) {}
  if (typeof playSfx === "function") playSfx("tap");
  renderGachaView();
}

function renderGachaView() {
  if (typeof renderTopBar === "function") renderTopBar();
  goEnsureState();

  try {
    if (typeof activeBannerId !== "undefined" && activeBannerId === "card_pack") {
      goCurrentTab = "card_pack";
      activeBannerId = "";
    }
  } catch (_) {}

  const sec = document.getElementById("view-gacha");
  if (!sec) return;

  const sched = goGetScheduleInfo();
  if (goCurrentTab === "rerun" && !sched.rerunActive) goCurrentTab = "pickup";
  const chars = window.MF_DATA?.CHARACTERS || {};
  const puChar = chars[sched.puId] || Object.values(chars).find(c => c.rarity === "SSR" && !c.isProtagonist) || { id: "lunaria", name: "ルナリア", rarity: "SSR", element: "fire", emoji: "🔥" };
  const rerunChar = chars[sched.rerunId] || puChar;
  const crests = state.arcCrests || 0;
  const rainbow = state.rainbowCores || 0;

  const tabs = [
    { id: "pickup",    label: "👑 限定PU" },
    ...(sched.rerunActive ? [{ id: "rerun", label: "🔄 中旬復刻" }] : []),
    { id: "standard",  label: "🛰️ 恒常招集" },
    { id: "card_pack", label: "🃏 カード" }
  ];

  let bodyHtml = "";

  if (goCurrentTab === "card_pack") {
    const remainCardPity = Math.max(1, GO_CARD_RATES.HARD_PITY - (state.cardPity || 0));
    const cardTotal = Object.keys(window.MF_CARDS?.ensurePool ? window.MF_CARDS.ensurePool() : {}).length || 102;
    bodyHtml = `
      <div class="go-banner-hero card-mode">
        <div class="go-banner-head">
          <span class="ef-code">// TACTICAL ARCHIVE</span>
          <span class="rank-pill" style="background:#f3cf00; color:#111;">全${cardTotal}種収録</span>
        </div>
        <div style="font-size:48px; margin:8px 0 4px;">🃏✨</div>
        <h3 style="margin:0; font-size:18px; color:#fff;">戦術データパック招集</h3>
        <div style="font-size:11px; color:#c8d4ee; margin-top:4px;">
          SSR 1.2% ／ SR 7.8% ｜ 10連は券8枚＆SR以上確定！<br>
          SSRカード確定天井まで：あと <strong style="color:#f3cf00;">${remainCardPity}パック</strong>
        </div>
      </div>

      <div class="go-wallet-strip">
        <span>🎟️ 所持パック券：<strong>${state.cardTickets || 0}枚</strong></span>
        <span>🪙 所持クレジット：<strong>${(state.credits || 0).toLocaleString()}</strong></span>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1.25fr; gap:8px; margin-bottom:9px;">
        <button class="btn-primary" style="padding:11px 6px;" onclick="goExecCardScout(1)">
          🎟️ 1パック開封<br><span style="font-size:10px; opacity:0.9;">券 ×1</span>
        </button>
        <button class="btn-accent2" style="padding:11px 6px;" onclick="goExecCardScout(10)">
          ⚡ 10連一括開封<br><span style="font-size:10px; opacity:0.9;">券 ×8（2枚お得！）</span>
        </button>
      </div>

      <div style="background:var(--surface-sub); border:1.5px solid var(--border); border-radius:10px; padding:8px;">
        <div style="font-size:11px; font-weight:900; margin-bottom:6px;">🏪 クレジットでパック券を補充</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
          <button class="btn-xs" style="padding:7px;" onclick="goBuyCardTickets(1)">🎟️×1 購入（🪙2,000）</button>
          <button class="btn-xs btn-primary" style="padding:7px;" onclick="goBuyCardTickets(8)">🎟️×8 購入（🪙16,000）</button>
        </div>
      </div>
    `;
  } else {
    const isPickup = goCurrentTab === "pickup";
    const isRerun = goCurrentTab === "rerun";
    const targetChar = isRerun ? rerunChar : (isPickup ? puChar : (chars.lunaria || puChar));
    const elInfo = window.MF_DATA?.ELEMENTS?.[targetChar.element] || { icon: "✨", name: "煌" };
    const remainPity = Math.max(1, GO_CHAR_RATES.HARD_PITY - (state.gachaPity || 0));
    const guarBadge = (isPickup || isRerun) && state.gachaGuaranteed
      ? `<span class="rank-pill" style="background:#18e0a8; color:#111;">✅ 次回SSRはPU100%確定</span>`
      : `<span class="rank-pill" style="background:rgba(255,255,255,0.14); color:#fff;">SSR確定まで あと${remainPity}連</span>`;
    const heroArt = window.MF_SPRITES?.portraitHTML ? window.MF_SPRITES.portraitHTML(targetChar, "contain") : "";
    const bannerTitle = isPickup
      ? `👑 限定軌道招集『${targetChar.name}』`
      : (isRerun ? `🔄 中旬限定復刻『${targetChar.name}』` : "🛰️ 恒常クリアラー隊員招集");
    const subNote = isPickup
      ? `${elInfo.icon}${elInfo.name}属性・限定SSRピックアップ（専用札3種＋固有パッシブ）`
      : (isRerun
          ? "毎月11日〜20日限定開催！過去限定SSRを招集可能"
          : "恒常SSR・SR・R・N隊員を招集（※限定SSRは含まれません）");

    bodyHtml = `
      <div class="go-banner-hero">
        <div class="go-banner-head">
          <span class="ef-code">// ORBITAL RECRUIT TERMINAL</span>
          ${guarBadge}
        </div>
        <div class="go-banner-visual">
          <div class="go-banner-art">${heroArt}</div>
          <div class="go-banner-info">
            <span class="rank-pill" style="background:#f3cf00; color:#111;">${isPickup || isRerun ? "👑 LIMITED SSR" : "★ STANDARD"}</span>
            <h3 style="margin:5px 0 3px; font-size:16px; color:#fff;">${goEsc(bannerTitle)}</h3>
            <div style="font-size:10.5px; color:#cfd9f0; line-height:1.45;">${goEsc(subNote)}</div>
            <div style="font-size:10px; color:#f3cf00; font-weight:900; margin-top:6px;">
              SSR 1.6%（60連〜UP / 80連天井）｜ SR 8.4%
            </div>
          </div>
        </div>
      </div>

      <div class="go-wallet-strip">
        <span>💎 所持結晶石：<strong>${(state.gems || 0).toLocaleString()}</strong></span>
        <span>累計カウント：<strong>${state.gachaPity || 0} / ${GO_CHAR_RATES.HARD_PITY}</strong></span>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1.25fr; gap:8px;">
        <button class="btn-primary" style="padding:11px 6px;" onclick="goExecCharScout('${goCurrentTab}', 1)">
          🛰️ 1回招集<br><span style="font-size:10px; opacity:0.9;">💎 160</span>
        </button>
        <button class="btn-accent2" style="padding:11px 6px;" onclick="goExecCharScout('${goCurrentTab}', 10)">
          🔥 10連軌道投下<br><span style="font-size:10px; opacity:0.9;">💎 1,600（SR以上1枠確定）</span>
        </button>
      </div>
    `;
  }

  sec.innerHTML = `
    <div class="card">
      <div class="section-title">
        <span>🛰️ 軌道スカウト端末</span>
        <div style="display:flex; gap:5px;">
          <button class="btn-xs" onclick="goOpenRatesModal()">📊 確率</button>
          <button class="btn-xs" onclick="switchView('home')">← 拠点へ</button>
        </div>
      </div>

      <div id="lb-crest-bar-gacha" class="lb-crest-shortcut">
        <div style="font-size:11px; font-weight:900;">
          💠 クレスト：<strong>${crests}</strong> ｜ 🌈 虹コア：<strong>${rainbow}</strong>
        </div>
        <button class="btn-xs btn-accent2" onclick="openCrestShopModal()">💠 交換所</button>
      </div>

      <div style="display:grid; grid-template-columns:repeat(${tabs.length},1fr); gap:4px; margin-bottom:9px;">
        ${tabs.map(t => `
          <button class="btn-xs ${goCurrentTab === t.id ? "btn-primary" : ""}" style="padding:6px 2px; font-size:10px;" onclick="goSelectTab('${t.id}')">${t.label}</button>
        `).join("")}
      </div>

      ${bodyHtml}
    </div>
  `;
}

window.renderGachaView = renderGachaView;
window.goSelectTab = goSelectTab;
window.goExecCharScout = goExecCharScout;
window.goExecCardScout = goExecCardScout;
window.goBuyCardTickets = goBuyCardTickets;
window.goOpenRatesModal = goOpenRatesModal;
window.goShowSsrSpotlight = goShowSsrSpotlight;
window.goNextSingleReveal = goNextSingleReveal;
window.goForceFinishPromotion = goForceFinishPromotion;
window.goSkipToResults = goSkipToResults;
window.goCloseDropOverlay = goCloseDropOverlay;
window.goOpenResultDetail = goOpenResultDetail;
window.goCloseResultDetail = goCloseResultDetail;

// =========================================================
// 🎵 スカウト専用BGM ＆ 演出中（ガチャ・レベルアップ等）のBGM自動停止
// =========================================================
let goPausedByCutin = false;
let goSavedTrackBeforeCutin = "home";

function goStopBgmNow() {
  const a = window.MF_AUDIO;
  if (!a) return;
  try {
    if (typeof a.stopLoop === "function") a.stopLoop();
    if (typeof a.stopBgm === "function") a.stopBgm();
    if ("currentTrack" in a) a.currentTrack = null;
    if ("currentBgm" in a) a.currentBgm = null;
  } catch (_) {}
}

function goPlayBgmSafe(track) {
  const a = window.MF_AUDIO;
  if (!a || typeof a.playBgm !== "function") return;
  if (typeof state !== "undefined" && state && state.soundOn === false) return;
  try { a.playBgm(track); } catch (_) {}
}

function goGetCurrentTrackSafe() {
  const a = window.MF_AUDIO;
  if (!a) return "home";
  return a.currentTrack || a.currentBgm || "home";
}

function goPauseBgmForEnhancement() {
  if (goIsPulling || goPausedByCutin) return;
  const cur = goGetCurrentTrackSafe();
  goSavedTrackBeforeCutin = cur || (document.getElementById("view-gacha")?.classList.contains("active") ? "gacha" : "home");
  goPausedByCutin = true;
  goStopBgmNow();
}

function goResumeBgmAfterEnhancement() {
  if (!goPausedByCutin) return;
  goPausedByCutin = false;
  if (goIsPulling) return;
  const target = document.getElementById("view-gacha")?.classList.contains("active")
    ? "gacha"
    : (goSavedTrackBeforeCutin || "home");
  goPlayBgmSafe(target);
}

(function installGachaAndCutinBgmHooks() {
  if (typeof window.renderGachaView === "function" && !window.renderGachaView._bgmV2Hooked) {
    const origRender = window.renderGachaView;
    window.renderGachaView = function() {
      const r = origRender.apply(this, arguments);
      if (!goIsPulling && !goPausedByCutin && document.getElementById("view-gacha")?.classList.contains("active")) {
        if (goGetCurrentTrackSafe() !== "gacha") goPlayBgmSafe("gacha");
      }
      return r;
    };
    window.renderGachaView._bgmV2Hooked = true;
  }

  if (typeof goPlayOrbitalDropSequence === "function" && !goPlayOrbitalDropSequence._bgmV2Hooked) {
    const origDrop = goPlayOrbitalDropSequence;
    goPlayOrbitalDropSequence = function() {
      goStopBgmNow();
      return origDrop.apply(this, arguments);
    };
    goPlayOrbitalDropSequence._bgmV2Hooked = true;
  }

  if (typeof window.goCloseDropOverlay === "function" && !window.goCloseDropOverlay._bgmV2Hooked) {
    const origClose = window.goCloseDropOverlay;
    window.goCloseDropOverlay = function() {
      const r = origClose.apply(this, arguments);
      if (document.getElementById("view-gacha")?.classList.contains("active")) {
        goPlayBgmSafe("gacha");
      }
      return r;
    };
    window.goCloseDropOverlay._bgmV2Hooked = true;
  }

  if (typeof window.switchView === "function" && !window.switchView._goBgmV2Hooked) {
    const origSwitch = window.switchView;
    window.switchView = function(viewId) {
      const wasGacha = document.getElementById("view-gacha")?.classList.contains("active");
      const r = origSwitch.apply(this, arguments);
      if (viewId === "gacha") {
        if (!goIsPulling) goPlayBgmSafe("gacha");
      } else if (wasGacha && goGetCurrentTrackSafe() === "gacha") {
        goPlayBgmSafe("home");
      }
      return r;
    };
    window.switchView._goBgmV2Hooked = true;
  }

  if (typeof window.triggerEnhancementCinematic === "function" && !window.triggerEnhancementCinematic._bgmV2Hooked) {
    const origTrig = window.triggerEnhancementCinematic;
    window.triggerEnhancementCinematic = function() {
      goPauseBgmForEnhancement();
      return origTrig.apply(this, arguments);
    };
    window.triggerEnhancementCinematic._bgmV2Hooked = true;
  }

  if (typeof window.closeEnhancementCinematic === "function" && !window.closeEnhancementCinematic._bgmV2Hooked) {
    const origCloseCin = window.closeEnhancementCinematic;
    window.closeEnhancementCinematic = function() {
      const r = origCloseCin.apply(this, arguments);
      goResumeBgmAfterEnhancement();
      return r;
    };
    window.closeEnhancementCinematic._bgmV2Hooked = true;
  }

  const watchCineOverlay = () => {
    const obs = new MutationObserver(() => {
      const ov = document.getElementById("ef-cine-overlay");
      if (!ov) return;
      if (ov.classList.contains("active")) goPauseBgmForEnhancement();
      else if (goPausedByCutin) goResumeBgmAfterEnhancement();
    });
    if (document.body) obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["class"] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchCineOverlay);
  else watchCineOverlay();
})();

// =========================================================
// 🛡️ ガチャ排出プール厳格フィルタ（パス限定・究極鍛造・イベント限定を完全除外）
// =========================================================
function goCollectExcludedCardIds() {
  const excluded = new Set();

  // 1. 月次開拓パス限定カード（1〜12月）
  try {
    if (typeof GSP_MONTHLY_THEMES !== "undefined" && GSP_MONTHLY_THEMES) {
      const list = Array.isArray(GSP_MONTHLY_THEMES)
        ? GSP_MONTHLY_THEMES
        : Object.values(GSP_MONTHLY_THEMES);
      list.forEach(th => {
        if (!th) return;
        if (th.cardId) excluded.add(th.cardId);
        if (th.card && th.card.id) excluded.add(th.card.id);
        if (th.rewardCard && th.rewardCard.id) excluded.add(th.rewardCard.id);
      });
    }
  } catch (_) {}

  // 2. 究極鍛造【極】レジェンド戦術カード
  try {
    if (typeof GAF_LEGEND_CARDS !== "undefined" && GAF_LEGEND_CARDS) {
      const list = Array.isArray(GAF_LEGEND_CARDS)
        ? GAF_LEGEND_CARDS
        : Object.values(GAF_LEGEND_CARDS);
      list.forEach(c => {
        if (!c) return;
        if (c.id) excluded.add(c.id);
        if (c.cardId) excluded.add(c.cardId);
        if (c.card && c.card.id) excluded.add(c.card.id);
      });
    }
  } catch (_) {}

  // 3. 季節イベント限定カード
  try {
    if (typeof SEASONAL_CARDS !== "undefined" && SEASONAL_CARDS) {
      const list = Array.isArray(SEASONAL_CARDS)
        ? SEASONAL_CARDS
        : Object.values(SEASONAL_CARDS);
      list.forEach(c => {
        if (c && c.id) excluded.add(c.id);
      });
    }
  } catch (_) {}

  // 4. キャラ固有・限定カード定義
  try {
    const limCharCards = window.MF_CARDS?.LIMITED_CHAR_CARDS;
    if (limCharCards && typeof limCharCards === "object") {
      Object.values(limCharCards).forEach(arr => {
        if (Array.isArray(arr)) arr.forEach(c => c && c.id && excluded.add(c.id));
      });
    }
  } catch (_) {}

  return excluded;
}

function goIsGachaEligibleCard(card, excludedSet) {
  if (!card || !card.id) return false;
  const id = String(card.id);

  // 明示的除外セット
  if (excludedSet && excludedSet.has(id)) return false;

  // 限定系IDプレフィックス
  if (/^(sp_card_|sp_|pass_|gaf_|leg_|legend_|forge_|ev_|event_|season_|limited_|char_|ult_)/i.test(id)) {
    return false;
  }

  // 限定系フラグ
  if (
    card.noGacha || card.excludeGacha || card.limited || card.exclusive ||
    card.isPass || card.isPassCard || card.isSeasonPass ||
    card.isLegend || card.isForge || card.isForgeCard ||
    card.isEvent || card.isEventCard || card.eventOnly ||
    card.passOnly || card.forgeOnly || card.charOnly ||
    card.charId || card.ownerId || card.source === "pass" ||
    card.source === "forge" || card.source === "event"
  ) {
    return false;
  }

  // 名称・説明文による最終セーフティネット
  const text = `${card.name || ""} ${card.desc || ""} ${card.summary || ""}`;
  if (/開拓パス限定|パス限定|究極鍛造|イベント限定|報酬限定|【極】/.test(text)) {
    return false;
  }

  return true;
}

function goGetGachaCardPool() {
  const poolObj = window.MF_CARDS?.ensurePool
    ? window.MF_CARDS.ensurePool()
    : (window.MF_CARDS?.TACTIC_CARDS || {});
  const excludedSet = goCollectExcludedCardIds();
  return Object.values(poolObj).filter(c => goIsGachaEligibleCard(c, excludedSet));
}

// 隊員スカウトプールも全レアリティで limited / eventOnly / noGacha を厳格除外
function goGetCharPool(mode, puId) {
  const all = Object.values(window.MF_DATA?.CHARACTERS || {}).filter(
    c => c && !c.isProtagonist && c.id !== "protagonist" && !c.noGacha
  );
  const stdAll = all.filter(c => !c.limited && !c.eventOnly);
  const stdSSR = stdAll.filter(c => c.rarity === "SSR");
  const puChar = all.find(c => c.id === puId) || stdSSR[0] || stdAll[0] || all[0];
  return {
    puChar,
    stdSSR: stdSSR.length ? stdSSR : all.filter(c => c.rarity === "SSR" && !c.limited),
    SR: stdAll.filter(c => c.rarity === "SR"),
    R:  stdAll.filter(c => c.rarity === "R"),
    N:  stdAll.filter(c => c.rarity === "N"),
    all: stdAll.length ? stdAll : all
  };
}

// 戦術カードパック抽選：限定カードを除外したプールのみから抽選
function goRollOneCard(forceSrPlus = false) {
  goEnsureState();
  const all = goGetGachaCardPool();
  const byRar = {
    SSR: all.filter(c => c.rarity === "SSR"),
    SR:  all.filter(c => c.rarity === "SR"),
    R:   all.filter(c => c.rarity === "R"),
    N:   all.filter(c => c.rarity === "N")
  };

  const nextPity = state.cardPity + 1;
  const ssrProb = goGetCardSsrProb(nextPity);
  const r = Math.random();

  let rarity = "N";
  if (r < ssrProb) rarity = "SSR";
  else if (forceSrPlus || r < ssrProb + GO_CARD_RATES.SR) rarity = "SR";
  else if (r < ssrProb + GO_CARD_RATES.SR + GO_CARD_RATES.R) rarity = "R";
  else rarity = "N";

  if (rarity === "SSR") state.cardPity = 0;
  else state.cardPity = nextPity;

  const fallback = byRar.R[0] || byRar.SR[0] || byRar.N[0] || all[0];
  const card = goPickRandom(byRar[rarity], fallback);
  state.ownedCards = state.ownedCards || {};
  const prevLv = Number(state.ownedCards[card.id] || 0);

  let statusTag = "";
  let statusKind = "new";
  if (prevLv === 0) {
    state.ownedCards[card.id] = 1;
    statusTag = "NEW! Lv.1";
    statusKind = "new";
  } else if (prevLv < 5) {
    state.ownedCards[card.id] = prevLv + 1;
    statusTag = `Lv.${prevLv} ▶ Lv.${prevLv + 1}`;
    statusKind = "levelup";
  } else {
    const cr = GO_CARD_OVERFLOW_CRESTS[card.rarity] || 2;
    state.arcCrests += cr;
    statusTag = `MAX変換 💠+${cr}`;
    statusKind = "crest";
  }

  return { kind: "card", rarity: card.rarity, item: card, isPickupHit: false, statusTag, statusKind };
}

// カードパック画面の「全〇〇種収録」＆注記を正確な排出プール数へ自動補正
(function installGachaPoolCountPatch() {
  if (typeof window.renderGachaView === "function" && !window.renderGachaView._poolFilterHooked) {
    const origRender = window.renderGachaView;
    window.renderGachaView = function() {
      const r = origRender.apply(this, arguments);
      if (goCurrentTab === "card_pack") {
        const sec = document.getElementById("view-gacha");
        if (sec) {
          const cnt = goGetGachaCardPool().length;
          sec.querySelectorAll(".rank-pill").forEach(el => {
            if (/^全\d+種収録$/.test(el.textContent.trim())) {
              el.textContent = `全${cnt}種収録`;
            }
          });
          const hero = sec.querySelector(".go-banner-hero.card-mode");
          if (hero && !hero.querySelector(".go-pool-note")) {
            const note = document.createElement("div");
            note.className = "go-pool-note";
            note.style.cssText = "font-size:9.5px; color:#9fb2d8; margin-top:5px;";
            note.textContent = "※月次開拓パス限定・究極鍛造・イベント限定・キャラ固有カードは排出されません";
            hero.appendChild(note);
          }
        }
      }
      return r;
    };
    window.renderGachaView._poolFilterHooked = true;
  }
})();

window.goGetGachaCardPool = goGetGachaCardPool;
window.goIsGachaEligibleCard = goIsGachaEligibleCard;

// =========================================================
// 🔍 ガチャ排出ラインナップ一覧 ＆ キャラ／カード詳細プレビュー
// =========================================================
(function initGachaLineupInspector() {
  let glFilterRar = "ALL";
  let glActiveTab = "pickup";
  let glActivePuId = null;

  function glEsc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function glGetCurrentTab() {
    try {
      if (typeof goCurrentTab !== "undefined" && goCurrentTab) return goCurrentTab;
    } catch (_) {}
    if (typeof window.activeBannerId === "string" && window.activeBannerId) return window.activeBannerId;
    return "pickup";
  }

  // 現在表示中のバナーからピックアップ対象キャラIDを確実に特定
  function glDetectActivePickupId(tab) {
    if (tab === "standard" || tab === "card_pack") return null;

    const allChars = Object.values(window.MF_DATA?.CHARACTERS || {}).filter(c => c && !c.isProtagonist);
    const limitedSSRs = allChars.filter(c => c.limited && c.rarity === "SSR");

    // 1. 画面上のバナー表示（画像altやタイトルテキスト）から一致する限定SSRを検出
    const sec = document.getElementById("view-gacha");
    if (sec) {
      const hero = sec.querySelector(".go-banner-hero, #gacha-banner-card");
      if (hero) {
        const imgs = Array.from(hero.querySelectorAll("img"));
        for (const img of imgs) {
          const alt = String(img.getAttribute("alt") || "").trim();
          const hit = limitedSSRs.find(c => c.name === alt) || allChars.find(c => c.name === alt);
          if (hit) return hit.id;
        }
        const txt = hero.textContent || "";
        const hitByText = limitedSSRs.find(c => c.name && txt.includes(c.name));
        if (hitByText) return hitByText.id;
      }
    }

    // 2. 既存関数フォールバック
    try {
      if (typeof goGetBannerInfo === "function") {
        const info = goGetBannerInfo(tab);
        if (info?.puId) return info.puId;
        if (info?.puChar?.id) return info.puChar.id;
      }
    } catch (_) {}

    return limitedSSRs[0]?.id || null;
  }

  function glIsCharOwned(charId) {
    if (!charId || typeof state === "undefined" || !state) return false;
    if (charId === "protagonist") return true;
    return Array.isArray(state.ownedChars) && state.ownedChars.includes(charId);
  }

  function glGetRates(isCard) {
    if (isCard) {
      const base = (typeof GO_CARD_RATES !== "undefined" && GO_CARD_RATES) ? GO_CARD_RATES : {};
      const ssr = Number(base.SSR ?? 0.012);
      const sr  = Number(base.SR  ?? 0.078);
      const r   = Number(base.R   ?? 0.46);
      const n   = Math.max(0, 1 - ssr - sr - r);
      return { SSR: ssr, SR: sr, R: r, N: n };
    }
    const base = (typeof GO_CHAR_RATES !== "undefined" && GO_CHAR_RATES) ? GO_CHAR_RATES : {};
    const ssr = Number(base.SSR ?? 0.016);
    const sr  = Number(base.SR  ?? 0.084);
    const r   = Number(base.R   ?? 0.50);
    const n   = Math.max(0, 1 - ssr - sr - r);
    return { SSR: ssr, SR: sr, R: r, N: n };
  }

  function glFmtPct(prob) {
    return `${(Number(prob || 0) * 100).toFixed(2)}%`;
  }

  function glEnsureLineupModal() {
    let modal = document.getElementById("modal-go-lineup");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-go-lineup";
      modal.className = "modal-overlay";
      modal.style.zIndex = "2200";
      modal.onclick = () => closeGachaLineupModal();
      document.body.appendChild(modal);
    }
    return modal;
  }

  function glEnsureDetailModal() {
    let modal = document.getElementById("modal-go-preview-detail");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-go-preview-detail";
      modal.className = "modal-overlay";
      modal.style.zIndex = "2400";
      modal.onclick = () => closeGachaPreviewDetail();
      document.body.appendChild(modal);
    }
    return modal;
  }

  window.closeGachaLineupModal = function() {
    const m = document.getElementById("modal-go-lineup");
    if (m) m.classList.remove("active");
  };

  window.closeGachaPreviewDetail = function() {
    const m = document.getElementById("modal-go-preview-detail");
    if (m) m.classList.remove("active");
  };

  window.setGachaLineupRarFilter = function(rar) {
    glFilterRar = rar;
    if (typeof playSfx === "function") playSfx("tap");
    renderGachaLineupModal();
  };

  // ---------- 🔎 個別詳細プレビュー：キャラ ----------
  window.openGachaCharPreview = function(charId) {
    const ch = typeof getCharProfile === "function"
      ? getCharProfile(charId)
      : window.MF_DATA?.CHARACTERS?.[charId];
    if (!ch) return;

    const el = window.MF_DATA?.ELEMENTS?.[ch.element] || { icon: "✨", name: "煌" };
    const wp = window.MF_DATA?.WEAPONS?.[ch.weapon] || { icon: "⚔️", name: ch.weapon || "武器" };
    const owned = glIsCharOwned(ch.id);
    const portrait = window.MF_SPRITES?.portraitHTML
      ? window.MF_SPRITES.portraitHTML(ch, "contain")
      : `<div style="font-size:64px;">${ch.emoji || "👤"}</div>`;

    let charCards = [];
    let ultCard = null;
    try {
      if (window.MF_CARDS?.getCharCards) charCards = window.MF_CARDS.getCharCards(ch.id) || [];
      if (window.MF_CARDS?.getUltCard) ultCard = window.MF_CARDS.getUltCard(ch.id);
    } catch (_) {}

    const sk = ch.skills || {};
    const modal = glEnsureDetailModal();
    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; overflow-y:auto; text-align:left;">
        <div class="top-row" style="margin-bottom:8px;">
          <strong style="font-size:15px;">${el.icon} ${glEsc(ch.name)}</strong>
          <button class="btn-xs" onclick="closeGachaPreviewDetail()">一覧へ戻る ✕</button>
        </div>

        <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; background:var(--surface-sub); border:1.5px solid ${ch.limited ? "#f3cf00" : "var(--border)"}; border-radius:12px; padding:10px; margin-bottom:10px;">
          <div style="width:128px; height:148px; flex-shrink:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.18); border-radius:10px; overflow:hidden; margin:0 auto;">
            ${portrait}
          </div>
          <div style="flex:1; min-width:190px;">
            <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:6px;">
              <span class="rank-pill" style="background:${ch.rarity === "SSR" ? "#f3cf00" : "var(--surface)"}; color:${ch.rarity === "SSR" ? "#111" : "var(--ink)"};">${ch.limited ? "👑限定SSR" : (ch.rarity || "R")}</span>
              <span class="tag">${el.icon} ${glEsc(el.name)}</span>
              <span class="tag">${wp.icon || "⚔️"} ${glEsc(wp.name)}</span>
              ${ch.role ? `<span class="tag">${glEsc(ch.role)}</span>` : ""}
              <span class="tag" style="background:${owned ? "#18b88a" : "#495268"}; color:#fff;">${owned ? "✓ 所持済" : "未所持"}</span>
            </div>
            ${ch.desc || ch.bio || ch.profile ? `<div style="font-size:11px; color:var(--muted); line-height:1.5; margin-bottom:6px;">${glEsc(ch.desc || ch.bio || ch.profile)}</div>` : ""}
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:4px; font-size:10.5px; text-align:center;">
              <div style="background:var(--surface); border-radius:7px; padding:4px;"><span style="color:var(--muted); display:block; font-size:9px;">基礎HP</span><strong>${ch.baseHp || ch.hp || "-"}</strong></div>
              <div style="background:var(--surface); border-radius:7px; padding:4px;"><span style="color:var(--muted); display:block; font-size:9px;">基礎攻撃</span><strong>${ch.baseAtk || ch.atk || "-"}</strong></div>
              <div style="background:var(--surface); border-radius:7px; padding:4px;"><span style="color:var(--muted); display:block; font-size:9px;">基礎防御</span><strong>${ch.baseDef || ch.def || "-"}</strong></div>
            </div>
          </div>
        </div>

        ${ch.passive || ch.passiveDesc ? `
          <div style="background:rgba(243,207,0,0.12); border:1.5px solid #f3cf00; border-radius:10px; padding:8px 10px; margin-bottom:9px; font-size:11px;">
            <strong style="color:#f3cf00;">✨ 編成パッシブ</strong>
            <div style="margin-top:2px; line-height:1.45;">${glEsc(typeof ch.passive === "string" ? ch.passive : (ch.passive?.desc || ch.passiveDesc || ""))}</div>
          </div>
        ` : ""}

        ${(sk.normal || sk.active || sk.ult) ? `
          <div style="background:var(--surface-sub); border-radius:10px; padding:8px 10px; margin-bottom:9px; font-size:11px; line-height:1.5;">
            <strong style="display:block; margin-bottom:4px;">⚔️ 隊員スキル</strong>
            ${sk.normal ? `<div>・<b>通常：</b>${glEsc(sk.normal)}</div>` : ""}
            ${sk.active ? `<div>・<b>戦技：</b>${glEsc(sk.active)}</div>` : ""}
            ${sk.ult    ? `<div>・<b>EX必殺：</b>${glEsc(sk.ult)}</div>` : ""}
          </div>
        ` : ""}

        ${charCards.length > 0 ? `
          <div style="margin-bottom:6px;">
            <strong style="font-size:11.5px; display:block; margin-bottom:5px;">🃏 編成時に自動追加される固有カード（＋EX必殺）</strong>
            <div style="display:grid; gap:6px;">
              ${[...charCards, ...(ultCard ? [ultCard] : [])].map(c => `
                <div style="background:var(--surface-sub); border:1.5px solid ${c.isUlt ? "#f3cf00" : "var(--border)"}; border-radius:9px; padding:7px 9px; font-size:11px;">
                  <div class="top-row" style="margin-bottom:2px;">
                    <strong>${c.icon || "🃏"} ${glEsc(c.name)}</strong>
                    <span class="tag">AP ${c.cost ?? 0}</span>
                  </div>
                  <div style="color:var(--accent); font-weight:900; font-size:10.5px;">${glEsc(c.summary || "")}</div>
                  <div style="color:var(--muted); font-size:10px; margin-top:2px; line-height:1.4;">${glEsc(c.desc || "")}</div>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("tap");
  };

  // ---------- 🔎 個別詳細プレビュー：戦術カード ----------
  window.openGachaCardPreview = function(cardId) {
    const pool = window.MF_CARDS?.ensurePool
      ? window.MF_CARDS.ensurePool()
      : (window.MF_CARDS?.TACTIC_CARDS || {});
    const card = pool[cardId];
    if (!card) return;

    const el = window.MF_DATA?.ELEMENTS?.[card.element] || { icon: "✨", name: "煌" };
    const typeLabel = { attack: "⚔️ 攻撃", break: "💥 崩し", guard: "🛡️ 防御・反撃", buff: "✨ 戦術・支援", heal: "💚 回復", ult: "🌟 EX必殺" }[card.type] || "";
    const tipMap = {
      break: "💡 敵の予兆が『🛡️装甲硬化』か『⚡チャージ中』の時に出すと特効＋行動キャンセル！",
      guard: "💡 敵の予兆が『💢強攻撃』か『☄️大技』の時に出すと被ダメージ激減・反撃できます！",
      attack: `💡 他属性カードの直後に出すと『元素反応』が炸裂します！（${el.icon}${el.name}属性）`,
      buff: "💡 3枚チェインの『1枚目』に置くと後続のカードを大幅に強化できます！",
      heal: "💡 長期戦や高難度ボスの立て直しで安定感が大きく上がります！"
    };

    const lv = window.MF_CARDS?.getCardLevel ? window.MF_CARDS.getCardLevel(card.id) : Number(state?.ownedCards?.[card.id] || 0);
    const copies = window.MF_CARDS?.getCardCopies ? window.MF_CARDS.getCardCopies(card.id) : (lv > 0 ? 1 : 0);

    const modal = glEnsureDetailModal();
    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:84dvh; overflow-y:auto; text-align:left;">
        <div class="top-row" style="margin-bottom:8px;">
          <strong style="font-size:15px;">${card.icon || "🃏"} ${glEsc(card.name)}</strong>
          <button class="btn-xs" onclick="closeGachaPreviewDetail()">一覧へ戻る ✕</button>
        </div>

        <div class="el-pat-${card.element}" style="border-radius:12px; padding:14px; text-align:center; margin-bottom:10px; border:2px solid rgba(255,255,255,0.22);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <span class="rank-pill" style="background:${card.rarity === "SSR" ? "#f3cf00" : "rgba(0,0,0,0.45)"}; color:${card.rarity === "SSR" ? "#111" : "#fff"};">${card.rarity || "R"}</span>
            <span class="tcg-cost" style="width:28px; height:28px; line-height:28px; font-size:13px;">${card.cost ?? 1}</span>
          </div>
          <div style="font-size:44px; margin:6px 0;">${card.icon || "🃏"}</div>
          <div style="font-size:15px; font-weight:900; color:#fff;">${glEsc(card.name)}</div>
          <div style="font-size:11px; color:rgba(255,255,255,0.88); margin-top:3px;">${el.icon} ${glEsc(el.name)}属性 ／ ${typeLabel}</div>
          <div style="margin-top:6px;">
            <span class="tag" style="background:${lv > 0 ? "#18b88a" : "rgba(0,0,0,0.5)"}; color:#fff;">
              ${lv > 0 ? `✓ 所持済（${copies}/3枚・Lv.${lv}）` : "未所持"}
            </span>
          </div>
        </div>

        <div style="background:var(--accent); color:#121318; font-weight:900; font-size:12.5px; padding:8px 10px; border-radius:9px; margin-bottom:8px;">
          ✨ 効果サマリー：${glEsc(card.summary || "")}
        </div>
        <div style="background:var(--surface-sub); border-radius:9px; padding:9px 10px; font-size:12px; line-height:1.55; margin-bottom:8px;">
          ${glEsc(card.desc || "")}
        </div>
        ${tipMap[card.type] ? `
          <div style="background:var(--surface-sub); border-left:4px solid var(--accent-2); padding:8px 10px; border-radius:0 9px 9px 0; font-size:11px; font-weight:800;">
            ${glEsc(tipMap[card.type])}
          </div>
        ` : ""}
      </div>
    `;
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("tap");
  };

  // ---------- 📊 排出一覧＆提供割合モーダル描画 ----------
  function renderGachaLineupModal() {
    const modal = glEnsureLineupModal();
    const isCard = glActiveTab === "card_pack";
    const rates = glGetRates(isCard);
    const rarOrder = ["SSR", "SR", "R", "N"];

    const titleMap = {
      pickup: "🌠 限定ピックアップ招集・排出一覧",
      rerun: "🔄 中旬復刻ピックアップ・排出一覧",
      standard: "🛰️ 恒常軌道スカウト・排出一覧",
      card_pack: "🃏 戦術カードパック・排出一覧"
    };
    const modalTitle = titleMap[glActiveTab] || "📊 スカウト排出一覧・提供割合";

    let bodyHtml = "";
    let totalCount = 0;

    if (isCard) {
      const pool = typeof window.goGetGachaCardPool === "function"
        ? window.goGetGachaCardPool()
        : Object.values(window.MF_CARDS?.ensurePool ? window.MF_CARDS.ensurePool() : (window.MF_CARDS?.TACTIC_CARDS || {}));
      totalCount = pool.length;

      const byRar = { SSR: [], SR: [], R: [], N: [] };
      pool.forEach(c => {
        if (byRar[c.rarity]) byRar[c.rarity].push(c);
      });

      const showRars = glFilterRar === "ALL" ? rarOrder : [glFilterRar];
      bodyHtml = showRars.map(r => {
        const list = byRar[r] || [];
        if (list.length === 0) return "";
        const eachPct = list.length > 0 ? rates[r] / list.length : 0;
        return `
          <div style="margin-bottom:12px;">
            <div class="top-row" style="margin-bottom:6px; padding:4px 8px; border-radius:8px; background:var(--surface-sub);">
              <strong style="font-size:12px;">${r === "SSR" ? "🌟" : (r === "SR" ? "💠" : "🃏")} ${r}（${list.length}種）</strong>
              <span style="font-size:10.5px; color:var(--accent); font-weight:900;">枠 ${glFmtPct(rates[r])} ／ 1種あたり ${glFmtPct(eachPct)}</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:6px;">
              ${list.map(c => {
                const el = window.MF_DATA?.ELEMENTS?.[c.element] || { icon: "✨" };
                const lv = window.MF_CARDS?.getCardLevel ? window.MF_CARDS.getCardLevel(c.id) : Number(state?.ownedCards?.[c.id] || 0);
                const copies = window.MF_CARDS?.getCardCopies ? window.MF_CARDS.getCardCopies(c.id) : (lv > 0 ? 1 : 0);
                return `
                  <button type="button" onclick="openGachaCardPreview('${c.id}')" style="display:flex; flex-direction:column; gap:2px; text-align:left; padding:7px 8px; border-radius:9px; border:1.5px solid ${r === "SSR" ? "#f3cf00" : "var(--border)"}; background:var(--surface-sub); color:var(--ink); cursor:pointer;">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%; font-size:10px;">
                      <span>${el.icon} AP${c.cost ?? 1}</span>
                      <span style="font-weight:900; color:${lv > 0 ? "#18b88a" : "var(--muted)"};">${lv > 0 ? `所持${copies}/3` : "未所持"}</span>
                    </div>
                    <div style="font-size:11.5px; font-weight:900; line-height:1.25;">${c.icon || "🃏"} ${glEsc(c.name)}</div>
                    <div style="font-size:9.5px; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; width:100%;">${glEsc(c.summary || "")}</div>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }).join("");
    } else {
      const poolObj = typeof goGetCharPool === "function"
        ? goGetCharPool(glActiveTab, glActivePuId)
        : null;
      const isPuMode = (glActiveTab === "pickup" || glActiveTab === "rerun");
      const puChar = isPuMode ? (poolObj?.puChar || null) : null;
      const stdSSR = (poolObj?.stdSSR || []).filter(c => !puChar || c.id !== puChar.id);
      const ssrList = puChar ? [puChar, ...stdSSR] : (poolObj?.stdSSR || []);

      const byRar = {
        SSR: ssrList,
        SR: poolObj?.SR || [],
        R:  poolObj?.R  || [],
        N:  poolObj?.N  || []
      };
      totalCount = byRar.SSR.length + byRar.SR.length + byRar.R.length + byRar.N.length;

      const showRars = glFilterRar === "ALL" ? rarOrder : [glFilterRar];
      bodyHtml = showRars.map(r => {
        const list = byRar[r] || [];
        if (list.length === 0) return "";

        const calcCharProb = (c) => {
          if (r === "SSR" && isPuMode && puChar) {
            if (c.id === puChar.id) return rates.SSR * 0.5;
            return stdSSR.length > 0 ? (rates.SSR * 0.5) / stdSSR.length : 0;
          }
          return list.length > 0 ? rates[r] / list.length : 0;
        };

        return `
          <div style="margin-bottom:12px;">
            <div class="top-row" style="margin-bottom:6px; padding:4px 8px; border-radius:8px; background:var(--surface-sub);">
              <strong style="font-size:12px;">${r === "SSR" ? "🌟" : (r === "SR" ? "💠" : "👤")} ${r}隊員（${list.length}名）</strong>
              <span style="font-size:10.5px; color:var(--accent); font-weight:900;">枠合計 ${glFmtPct(rates[r])}${r === "SSR" && isPuMode && puChar ? "（PU対象50%）" : ""}</span>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(156px, 1fr)); gap:6px;">
              ${list.map(c => {
                const el = window.MF_DATA?.ELEMENTS?.[c.element] || { icon: "✨" };
                const owned = glIsCharOwned(c.id);
                const isPu = isPuMode && puChar && c.id === puChar.id;
                const thumb = window.MF_SPRITES?.portraitHTML
                  ? window.MF_SPRITES.portraitHTML(c, "icon")
                  : `<span style="font-size:24px;">${c.emoji || "👤"}</span>`;
                return `
                  <button type="button" onclick="openGachaCharPreview('${c.id}')" style="display:flex; align-items:center; gap:7px; text-align:left; padding:6px 8px; border-radius:10px; border:1.5px solid ${isPu ? "#f3cf00" : "var(--border)"}; background:${isPu ? "rgba(243,207,0,0.12)" : "var(--surface-sub)"}; color:var(--ink); cursor:pointer;">
                    <div style="flex-shrink:0;">${thumb}</div>
                    <div style="flex:1; min-width:0;">
                      <div style="font-size:11.5px; font-weight:900; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${el.icon} ${glEsc(c.name)}</div>
                      <div style="display:flex; gap:3px; flex-wrap:wrap; align-items:center; margin-top:2px; font-size:9.5px;">
                        ${isPu ? `<span style="background:#f3cf00; color:#111; font-weight:900; padding:0 4px; border-radius:4px;">PU</span>` : ""}
                        <span style="color:var(--accent); font-weight:800;">${glFmtPct(calcCharProb(c))}</span>
                        <span style="color:${owned ? "#18b88a" : "var(--muted)"}; font-weight:800;">${owned ? "✓所持" : "未所持"}</span>
                      </div>
                    </div>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }).join("");
    }

    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; display:flex; flex-direction:column; text-align:left;">
        <div class="top-row" style="margin-bottom:6px; flex-shrink:0;">
          <strong style="font-size:14.5px;">${modalTitle}</strong>
          <button class="btn-xs" onclick="closeGachaLineupModal()">閉じる ✕</button>
        </div>

        <div style="background:var(--surface-sub); border-radius:10px; padding:7px 9px; margin-bottom:8px; font-size:10.5px; line-height:1.45; flex-shrink:0;">
          <div style="display:flex; gap:8px; flex-wrap:wrap; font-weight:900; margin-bottom:3px;">
            <span style="color:#f3cf00;">SSR：${glFmtPct(rates.SSR)}</span>
            <span style="color:#b388ff;">SR：${glFmtPct(rates.SR)}</span>
            <span>R：${glFmtPct(rates.R)}</span>
            <span>N：${glFmtPct(rates.N)}</span>
            <span style="color:var(--muted);">（全${totalCount}${isCard ? "種" : "名"}）</span>
          </div>
          <div style="color:var(--muted);">
            ${isCard
              ? "※タップすると各戦術カードの詳細・効果を確認できます（月次パス限定・究極鍛造・イベント限定は排出対象外）"
              : "※タップすると各隊員の立ち絵・スキル・固有カードの詳細を確認できます（10連時はSR以上1枠確定）"}
          </div>
        </div>

        <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:8px; flex-shrink:0;">
          ${["ALL", "SSR", "SR", "R", "N"].map(r => `
            <button class="btn-xs ${glFilterRar === r ? "btn-primary" : ""}" onclick="setGachaLineupRarFilter('${r}')">
              ${r === "ALL" ? "すべて" : r}
            </button>
          `).join("")}
        </div>

        <div style="flex:1; overflow-y:auto; padding-right:2px;">
          ${bodyHtml}
        </div>
      </div>
    `;
    modal.classList.add("active");
  }

  window.openGachaLineupModal = function(tabOverride) {
    glActiveTab = tabOverride || glGetCurrentTab();
    glActivePuId = glDetectActivePickupId(glActiveTab);
    glFilterRar = "ALL";
    if (typeof playSfx === "function") playSfx("switch");
    renderGachaLineupModal();
  };

  // 既存の「提供割合」ボタンからもこの強化版モーダルを開くよう統合
  window.openGachaRatesModal = window.openGachaLineupModal;

  // ガチャ画面へ「🔍 排出一覧・詳細を見る」ボタンを自動配置
  function injectGachaLineupButton() {
    const sec = document.getElementById("view-gacha");
    if (!sec) return;

    // 既存ヘッダーの提供割合ボタン表記も分かりやすく更新
    sec.querySelectorAll("button[onclick*='openGachaRatesModal']").forEach(b => {
      b.textContent = "📊 排出一覧・詳細";
    });

    if (sec.querySelector("#go-lineup-trigger-btn")) return;

    const btn = document.createElement("button");
    btn.id = "go-lineup-trigger-btn";
    btn.type = "button";
    btn.className = "btn-xs btn-primary";
    btn.style.cssText = "width:100%; padding:8px 10px; margin:7px 0; font-size:11.5px; display:flex; align-items:center; justify-content:center; gap:6px;";
    btn.innerHTML = "🔍 このガチャの排出一覧・キャラ／カード詳細を見る";
    btn.onclick = () => openGachaLineupModal();

    const hero = sec.querySelector(".go-banner-hero, #gacha-banner-card");
    if (hero && hero.parentNode) {
      hero.parentNode.insertBefore(btn, hero.nextSibling);
    } else {
      const firstCard = sec.querySelector(".card");
      if (firstCard) firstCard.appendChild(btn);
    }
  }

  // renderGachaView 描画のたびにボタンを確実配置
  if (typeof window.renderGachaView === "function" && !window.renderGachaView._lineupBtnHooked) {
    const origRender = window.renderGachaView;
    window.renderGachaView = function() {
      const r = origRender.apply(this, arguments);
      setTimeout(injectGachaLineupButton, 0);
      return r;
    };
    window.renderGachaView._lineupBtnHooked = true;
  }

  const boot = () => setTimeout(injectGachaLineupButton, 200);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

// =========================================================
// 📊 ガチャ詳細プレビュー：growth.js 基礎ステータス（Lv.1 ⇔ Lv.100完凸切替）完全同期
// =========================================================
(function syncGachaPreviewStats() {
  if (typeof window.openGachaCharPreview !== "function" || window.openGachaCharPreview._statsSynced) return;
  const origOpen = window.openGachaCharPreview;
  let previewMode = "max"; // "lv1" | "max"

  window._setGachaPreviewStatMode = function(charId, mode) {
    previewMode = mode;
    if (typeof playSfx === "function") playSfx("tap");
    window.openGachaCharPreview(charId);
  };

  window.openGachaCharPreview = function(charId) {
    const r = origOpen.apply(this, arguments);
    const modal = document.getElementById("modal-go-preview-detail");
    if (!modal || typeof window.calcCharStatsAt !== "function") return r;

    const nodesLen = (window.MF_DATA?.SKILL_TREE_NODES || []).length || 4;
    const stLv1 = window.calcCharStatsAt(charId, { lv: 1, rank: 0, dupe: 0, treeStage: 0 });
    const stMax = window.calcCharStatsAt(charId, { lv: 100, rank: 4, dupe: 5, treeStage: nodesLen });
    const cur = previewMode === "lv1" ? stLv1 : stMax;

    // 既存の「基礎HP / 基礎攻撃 / 基礎防御」グリッドを完全同期版へ差し替え
    const statGrid = Array.from(modal.querySelectorAll("div")).find(d => d.textContent && d.textContent.includes("基礎HP") && d.children.length === 3);
    if (statGrid) {
      statGrid.style.gridTemplateColumns = "1fr";
      statGrid.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
          <span style="font-size:10px; font-weight:900; color:var(--accent);">${cur.profileLabel}</span>
          <div style="display:flex; gap:4px;">
            <button type="button" class="btn-xs ${previewMode === "lv1" ? "btn-primary" : ""}" style="padding:2px 7px; font-size:9.5px;" onclick="window._setGachaPreviewStatMode('${charId}', 'lv1')">Lv.1 初期</button>
            <button type="button" class="btn-xs ${previewMode === "max" ? "btn-accent2" : ""}" style="padding:2px 7px; font-size:9.5px;" onclick="window._setGachaPreviewStatMode('${charId}', 'max')">Lv.100 完凸</button>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; text-align:center;">
          <div style="background:var(--surface); border-radius:7px; padding:5px 2px;"><span style="color:var(--muted); display:block; font-size:9px;">⚔️戦力</span><strong>${cur.power.toLocaleString()}</strong></div>
          <div style="background:var(--surface); border-radius:7px; padding:5px 2px;"><span style="color:var(--muted); display:block; font-size:9px;">💚HP</span><strong>${cur.hp.toLocaleString()}</strong></div>
          <div style="background:var(--surface); border-radius:7px; padding:5px 2px;"><span style="color:var(--muted); display:block; font-size:9px;">🔥攻撃</span><strong>${cur.atk.toLocaleString()}</strong></div>
          <div style="background:var(--surface); border-radius:7px; padding:5px 2px;"><span style="color:var(--muted); display:block; font-size:9px;">🛡️防御</span><strong>${cur.def.toLocaleString()}</strong></div>
        </div>
      `;
    }
    return r;
  };
  window.openGachaCharPreview._statsSynced = true;
})();
