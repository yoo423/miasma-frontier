// =========================================================
// ⭐ 手動限界突破（本体ステータス完全同期・完凸後記憶保持対応）＆ クレスト交換所
// =========================================================
let lbNativeDupeKeysCache = null;
let lbLastDupeSnap = {};
let lbStashedDupes = null;
let lbManualActionRunning = false;
let lbDomUpdating = false;
let lbLastCharId = null;

const LB_CREST_RATES = {
  LIMITED_SSR: 80,
  SSR: 50,
  SR: 15,
  R: 5,
  N: 2
};

const LB_SHOP_ITEMS = [
  { id: "rainbow_core", icon: "🌈", name: "虹の共鳴コア ×1",    desc: "どの隊員（主人公・限定SSR含む）でも手動で1段階限界突破できる最高位万能コア", cost: 1000 },
  { id: "gems_160",     icon: "💎", name: "結晶石 ×160",        desc: "隊員スカウト1回分の結晶石", cost: 150 },
  { id: "tickets_5",    icon: "🎟️", name: "戦術パック券 ×5",    desc: "戦術カードパック用チケット5枚", cost: 120 },
  { id: "cores_15",     icon: "💠", name: "元素コア ×15",       desc: "隊員の昇格・ランク解放＆カード強化素材", cost: 100 },
  { id: "bouquet_5",    icon: "💐", name: "アーク花のブーケ ×5", desc: "隊員の絆ポイントを深める贈り物", cost: 100 },
  { id: "books_60",     icon: "📘", name: "作戦記録 ×60",       desc: "隊員のレベル強化用アイテム", cost: 80 },
  { id: "credits_30k",  icon: "🪙", name: "クレジット ×30,000", desc: "強化・ショップ用の軍資金", cost: 70 }
];

// 凸数専用のホワイトリスト（記憶・素材系キーには絶対に触れない）
const LB_KNOWN_DUPE_KEYS = [
  "charDupes", "charLimitBreaks", "charBreaks", "charLimit",
  "dupes", "limitBreaks", "charStars", "charTotsu"
];

function lbEsc(s) {
  if (typeof escapeHtml === "function") return escapeHtml(s);
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

// ゲーム本体（ステータス計算・詳細描画）が実際に使っている凸数キーをすべて特定
function detectNativeDupeKeys() {
  if (lbNativeDupeKeysCache && lbNativeDupeKeysCache.length > 0) return lbNativeDupeKeysCache;
  const found = new Set(["charDupes"]);

  try {
    const coreFns = [
      "calcCharStatsAt", "calcCharPower", "getCharStats",
      "renderCharDetail", "showCharDetail", "renderGrowthView", "renderSquadView"
    ];
    const codeBlob = coreFns.map(n => {
      try { return typeof window[n] === "function" ? window[n].toString() : ""; } catch (_) { return ""; }
    }).join("\n");

    LB_KNOWN_DUPE_KEYS.forEach(k => {
      if (codeBlob.includes(`state.${k}`) || codeBlob.includes(`"${k}"`) || codeBlob.includes(`'${k}'`)) {
        found.add(k);
      }
    });
  } catch (_) {}

  if (typeof state !== "undefined" && state) {
    LB_KNOWN_DUPE_KEYS.forEach(k => {
      if (state[k] && typeof state[k] === "object" && !Array.isArray(state[k])) {
        found.add(k);
      }
    });
  }

  lbNativeDupeKeysCache = Array.from(found);
  return lbNativeDupeKeysCache;
}

function ensureLbState() {
  if (typeof state === "undefined" || !state) return null;
  const keys = detectNativeDupeKeys();
  keys.forEach(k => {
    if (!state[k] || typeof state[k] !== "object") state[k] = {};
  });
  if (!state.charMemories || typeof state.charMemories !== "object") state.charMemories = {};
  if (typeof state.arcCrests !== "number") state.arcCrests = 0;
  if (typeof state.rainbowCores !== "number") state.rainbowCores = 0;
  return state[keys[0]];
}

function getDupeCount(charId) {
  if (typeof state === "undefined" || !state || !charId) return 0;
  const keys = detectNativeDupeKeys();
  let best = Number(state.uncapped?.charDupes?.[charId] || 0);
  keys.forEach(k => {
    best = Math.max(best, Number(state[k]?.[charId] || 0));
  });
  return Math.min(5, Math.max(0, Math.floor(best)));
}

function setDupeCount(charId, val) {
  if (typeof state === "undefined" || !state || !charId) return;
  const keys = detectNativeDupeKeys();
  const clamped = Math.min(5, Math.max(0, Math.floor(Number(val || 0))));
  keys.forEach(k => {
    if (!state[k] || typeof state[k] !== "object") state[k] = {};
    state[k][charId] = clamped;
  });
  // 超越限界突破（+6以上）は潰さずに維持しつつ同期
  if (state.uncapped && typeof state.uncapped === "object") {
    state.uncapped.charDupes = state.uncapped.charDupes || {};
    const curUc = Number(state.uncapped.charDupes[charId] || 0);
    if (clamped > curUc) state.uncapped.charDupes[charId] = clamped;
  }
}

// 起動時・ロード時に本体キーと charDupes のズレを一括修復
function syncAllNativeDupeKeys() {
  if (typeof state === "undefined" || !state) return;
  ensureLbState();
  const keys = detectNativeDupeKeys();
  const ids = new Set();
  if (Array.isArray(state.ownedChars)) state.ownedChars.forEach(id => id && ids.add(id));
  keys.forEach(k => Object.keys(state[k] || {}).forEach(id => ids.add(id)));
  if (state.uncapped?.charDupes) Object.keys(state.uncapped.charDupes).forEach(id => ids.add(id));

  ids.forEach(id => {
    const trueVal = getDupeCount(id);
    if (trueVal > 0) setDupeCount(id, trueVal);
  });
}

function getCharMemoryCount(charId) {
  ensureLbState();
  return Math.max(0, Number(state?.charMemories?.[charId] || 0));
}

function getCrestValueForChar(charId) {
  const ch = window.MF_DATA?.CHARACTERS?.[charId];
  if (!ch) return LB_CREST_RATES.R;
  if ((ch.limited || ch.isLimited) && (ch.rarity === "SSR" || ch.rarity === "UR")) return LB_CREST_RATES.LIMITED_SSR;
  if (ch.rarity === "UR") return LB_CREST_RATES.LIMITED_SSR;
  return LB_CREST_RATES[ch.rarity] || LB_CREST_RATES.R;
}

function syncDupeSnapshot() {
  if (typeof state === "undefined" || !state) return;
  const keys = detectNativeDupeKeys();
  lbLastDupeSnap = {};
  const ids = new Set();
  keys.forEach(k => Object.keys(state[k] || {}).forEach(id => ids.add(id)));
  ids.forEach(id => {
    lbLastDupeSnap[id] = getDupeCount(id);
  });
}

// 完凸後も記憶を自動でクレスト変換しない（そのまま記憶として貯める）
function convertOverflowMemories() {
  return 0;
}

// ガチャ実行フックの直後だけ実行（拠点切替や通常セーブでは一切動かない）
function processGachaDupeChanges() {
  if (typeof state === "undefined" || !state || lbManualActionRunning || !lbStashedDupes) return;
  ensureLbState();

  const keys = detectNativeDupeKeys();
  const baseSnap = lbStashedDupes;
  const memSummary = [];
  let changed = false;

  const allIds = new Set(Object.keys(baseSnap));
  keys.forEach(k => Object.keys(state[k] || {}).forEach(id => allIds.add(id)));

  allIds.forEach(id => {
    const prevReal = Math.min(5, Math.max(0, Number(baseSnap[id] || 0)));
    let delta = 0;
    keys.forEach(k => {
      delta = Math.max(delta, Number(state[k]?.[id] || 0));
    });

    // ガチャ本体が直接増やした凸数を元の値へ戻し、増えた分は完凸後も含めてすべて専用記憶へ貯める
    setDupeCount(id, prevReal);

    if (delta > 0) {
      changed = true;
      const curMem = getCharMemoryCount(id);
      state.charMemories[id] = curMem + delta;
      const ch = window.MF_DATA?.CHARACTERS?.[id];
      memSummary.push(`${ch?.name || id}の記憶+${delta}`);
    }
  });

  lbStashedDupes = null;
  syncDupeSnapshot();

  if (changed && typeof saveGame === "function") {
    try { saveGame(); } catch (_) {}
  }

  if (changed && typeof showToast === "function" && memSummary.length > 0) {
    setTimeout(() => {
      showToast(`✨ 共鳴の記憶を獲得：${memSummary.slice(0, 2).join("・")}${memSummary.length > 2 ? "ほか" : ""}`);
    }, 220);
  }
  if (changed) {
    setTimeout(() => {
      renderCrestBanners();
      renderManualLimitBreakPanel();
    }, 120);
  }
}

// 完凸後に溜まった専用記憶を、ユーザーが希望した時だけ手動でクレストへ変換
function convertCharMemoryToCrestManual(charId) {
  ensureLbState();
  if (!charId || typeof state === "undefined" || !state) return;
  const mem = getCharMemoryCount(charId);
  if (mem < 1) {
    showToast("変換できる専用記憶がありません");
    return;
  }
  const ch = typeof getCharProfile === "function" ? getCharProfile(charId) : { name: charId };
  const rate = getCrestValueForChar(charId);
  const gain = mem * rate;
  if (!confirm(`${ch.name}の専用記憶 ${mem}個 を 💠スター・クレスト ${gain} に変換しますか？`)) return;

  state.charMemories[charId] = 0;
  state.arcCrests = Number(state.arcCrests || 0) + gain;
  if (typeof saveGame === "function") saveGame();
  if (typeof playSfx === "function") playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  renderManualLimitBreakPanel();
  renderCrestBanners();
  showToast(`💠 ${ch.name}の記憶×${mem} を スター・クレスト +${gain} に変換しました！`);
}

function executeManualLimitBreak(charId, source = "memory") {
  ensureLbState();
  if (!charId || typeof state === "undefined" || !state) return;

  const cur = getDupeCount(charId);
  if (cur >= 5) {
    showToast("👑 すでに最大限界突破（＋5）です！");
    return;
  }

  if (source === "rainbow") {
    if ((state.rainbowCores || 0) < 1) {
      showToast("🌈 虹の共鳴コアが足りません（クレスト交換所で交換できます）");
      return;
    }
    const ch = typeof getCharProfile === "function" ? getCharProfile(charId) : { name: charId };
    if (!confirm(`🌈『虹の共鳴コア』を1個消費して、${ch.name}を限界突破（＋${cur} → ＋${cur + 1}）しますか？`)) return;
    state.rainbowCores -= 1;
  } else {
    const mem = getCharMemoryCount(charId);
    if (mem < 1) {
      showToast("✨ この隊員の『共鳴の記憶』がありません");
      return;
    }
    state.charMemories[charId] = mem - 1;
  }

  lbManualActionRunning = true;
  try {
    setDupeCount(charId, cur + 1);
    syncDupeSnapshot();
    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("win");
    if (typeof renderTopBar === "function") renderTopBar();

    refreshCharDetailScreen(charId);
    renderManualLimitBreakPanel();

    const ch = typeof getCharProfile === "function" ? getCharProfile(charId) : { name: charId };
    showToast(`⭐ ${ch.name} 限界突破成功！（＋${cur} → ＋${cur + 1}）`);
  } finally {
    lbManualActionRunning = false;
  }
}

function refreshCharDetailScreen(charId) {
  const candidates = ["renderCharDetail", "showCharDetail", "openCharDetail", "renderCharDetailView"];
  for (const fn of candidates) {
    if (typeof window[fn] === "function") {
      try { window[fn](charId); return; } catch (_) {}
    }
  }
  if (typeof window.renderGrowthView === "function") {
    try { window.renderGrowthView(); } catch (_) {}
  }
}

function buildFiveStarHtml(cur) {
  let out = "";
  for (let i = 1; i <= 5; i++) {
    const lit = i <= cur;
    out += `<span style="display:inline-block; font-size:17px; line-height:1; margin:0 1.5px; color:${lit ? "#ffd13b" : "#7a869e"}; text-shadow:${lit ? "0 0 8px rgba(255,209,59,0.7)" : "none"};">${lit ? "★" : "☆"}</span>`;
  }
  return out;
}

function syncNativeLimitBreakStars(view, cur) {
  if (!view) return;
  const starsPlain = "★".repeat(cur) + "☆".repeat(Math.max(0, 5 - cur));
  const nodes = view.querySelectorAll("*:not(#lb-manual-panel):not(#lb-manual-panel *)");
  nodes.forEach(el => {
    if (el.children.length > 0) return;
    const txt = (el.textContent || "").trim();
    if (!txt) return;
    if (/^限界突破[:：]?\s*[★☆⭐]+\s*\d*$/.test(txt) || /^限界突破[:：]?\s*[＋+]?\d+(\s*\/\s*5)?$/.test(txt)) {
      el.textContent = `限界突破：${starsPlain}（＋${cur}/5）`;
    }
  });
}

function detectCurrentDetailCharId() {
  const heroBox = document.getElementById("cd-hero-box");
  if (!heroBox) return null;
  const view = heroBox.closest(".view, section");
  if (view && !view.classList.contains("active") && view.style.display === "none") return null;

  const chars = Object.values(window.MF_DATA?.CHARACTERS || {});
  const byId = id => (id && (id === "protagonist" || window.MF_DATA?.CHARACTERS?.[id])) ? id : null;

  const dsId = byId(heroBox.dataset?.charId || view?.dataset?.charId);
  if (dsId) return dsId;

  const candidates = [];
  const img = heroBox.querySelector("img");
  if (img && img.getAttribute("alt")) candidates.push(String(img.getAttribute("alt")).trim());
  const fb = heroBox.querySelector(".portrait-fallback span:last-child");
  if (fb && fb.textContent) candidates.push(String(fb.textContent).trim());
  heroBox.querySelectorAll("h1, h2, h3, strong, .char-name").forEach(el => {
    if (el.textContent) candidates.push(String(el.textContent).trim());
  });

  for (const raw of candidates) {
    if (!raw) continue;
    if (typeof state !== "undefined" && state && state.playerName && raw.includes(state.playerName)) return "protagonist";
    const exact = chars.find(c => c.name === raw);
    if (exact) return exact.id;
    const partial = chars.find(c => c.name && raw.includes(c.name));
    if (partial) return partial.id;
  }

  return byId(window.currentCharId) || byId(window.selectedCharId) || byId(window.detailCharId) || lbLastCharId;
}

function renderManualLimitBreakPanel() {
  const heroBox = document.getElementById("cd-hero-box");
  if (!heroBox) return;
  const view = heroBox.closest(".view, section") || heroBox.parentElement;
  if (!view) return;

  const charId = detectCurrentDetailCharId();
  if (!charId) return;
  lbLastCharId = charId;
  ensureLbState();

  const ch = typeof getCharProfile === "function" ? getCharProfile(charId) : { name: charId };
  const cur = getDupeCount(charId);
  const mem = getCharMemoryCount(charId);
  const rainbow = state?.rainbowCores || 0;
  const crests = state?.arcCrests || 0;
  const isMax = cur >= 5;
  const rate = getCrestValueForChar(charId);

  lbDomUpdating = true;
  try {
    syncNativeLimitBreakStars(view, cur);

    let panel = document.getElementById("lb-manual-panel");
    if (!panel) {
      panel = document.createElement("div");
      panel.id = "lb-manual-panel";
      panel.className = "card lb-panel";

      const cards = Array.from(view.querySelectorAll(".card"));
      const targetCard = cards.find(c => c.textContent && c.textContent.includes("限界突破")) || heroBox.closest(".card");
      if (targetCard && targetCard.parentNode) {
        targetCard.parentNode.insertBefore(panel, targetCard.nextSibling);
      } else {
        view.appendChild(panel);
      }
    }

    panel.innerHTML = `
      <div class="top-row" style="margin-bottom:6px; gap:6px; flex-wrap:wrap;">
        <strong style="font-size:12.5px;">⭐ 手動限界突破（${lbEsc(ch.name)}）</strong>
        <span class="rank-pill" style="background:${isMax ? "#ffd13b" : "var(--surface-sub)"}; color:${isMax ? "#111" : "var(--ink)"}; font-weight:900;">
          凸 ＋${cur} / 5${isMax ? " MAX" : ""}
        </span>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; background:var(--surface-sub); border:1.5px solid ${isMax ? "#ffd13b" : "var(--border)"}; border-radius:9px; padding:6px 10px; margin-bottom:6px;">
        <span style="font-size:10.5px; font-weight:800; color:var(--muted);">突破ランク</span>
        <div style="display:flex; align-items:center; white-space:nowrap;">${buildFiveStarHtml(cur)}</div>
      </div>

      <div class="lb-stock-row">
        <span>✨ 専用記憶：<strong>${mem}個</strong></span>
        <span>🌈 虹コア：<strong>${rainbow}個</strong></span>
        <span>💠 クレスト：<strong>${crests}</strong></span>
      </div>
      ${isMax ? `
        <div class="lb-max-banner">
          👑 最大限界突破（完凸）達成！<br>
          <span>完凸後に獲得した専用記憶はそのまま保管されます。</span>
        </div>
        ${mem > 0 ? `
          <button class="btn-xs btn-accent2" style="width:100%; margin-top:7px; padding:7px;" onclick="convertCharMemoryToCrestManual('${charId}')">
            💠 保管中の記憶(${mem}個)を手動でクレスト変換 (+${mem * rate})
          </button>
        ` : ""}
      ` : `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-top:7px;">
          <button class="${mem > 0 ? "btn-primary" : ""}" style="padding:8px 4px; font-size:11px;" ${mem > 0 ? "" : "disabled"} onclick="executeManualLimitBreak('${charId}', 'memory')">
            ⭐ 記憶で突破<br><span style="font-size:9.5px; opacity:0.88;">(${mem} / 1個)</span>
          </button>
          <button class="${rainbow > 0 ? "btn-accent2" : ""}" style="padding:8px 4px; font-size:11px;" ${rainbow > 0 ? "" : "disabled"} onclick="executeManualLimitBreak('${charId}', 'rainbow')">
            🌈 虹コアで突破<br><span style="font-size:9.5px; opacity:0.88;">(${rainbow} / 1個)</span>
          </button>
        </div>
      `}
      <button class="btn-xs" style="width:100%; margin-top:7px; padding:6px;" onclick="openCrestShopModal()">
        💠 スター・クレスト交換所を開く（所持：${crests}） ▶
      </button>
    `;
  } finally {
    setTimeout(() => { lbDomUpdating = false; }, 0);
  }
}

function renderCrestBanners() {
  ensureLbState();
  const crests = state?.arcCrests || 0;
  const rainbow = state?.rainbowCores || 0;
  const targets = [
    { viewId: "view-gacha", barId: "lb-crest-bar-gacha" },
    { viewId: "view-shop",  barId: "lb-crest-bar-shop" }
  ];

  lbDomUpdating = true;
  try {
    targets.forEach(({ viewId, barId }) => {
      const sec = document.getElementById(viewId);
      if (!sec) return;
      let bar = document.getElementById(barId);
      if (!bar) {
        bar = document.createElement("div");
        bar.id = barId;
        bar.className = "lb-crest-shortcut";
        const firstCard = sec.querySelector(".card");
        if (firstCard) firstCard.prepend(bar);
        else sec.prepend(bar);
      }
      bar.innerHTML = `
        <div style="font-size:11px; font-weight:900;">
          💠 クレスト：<strong>${crests}</strong> ｜ 🌈 虹コア：<strong>${rainbow}</strong>
        </div>
        <button class="btn-xs btn-accent2" onclick="openCrestShopModal()">💠 交換所</button>
      `;
    });
  } finally {
    setTimeout(() => { lbDomUpdating = false; }, 0);
  }
}

function ensureCrestShopModal() {
  let modal = document.getElementById("modal-crest-shop");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-crest-shop";
    modal.className = "modal-overlay";
    modal.style.zIndex = "1150";
    modal.onclick = () => closeCrestShopModal();
    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:84dvh; overflow-y:auto;">
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:15px;">💠 スター・クレスト交換所</strong>
          <button class="btn-xs" onclick="closeCrestShopModal()">閉じる ✕</button>
        </div>
        <div id="crest-shop-wallet" class="lb-wallet-box"></div>
        <div style="font-size:10.5px; color:var(--muted); text-align:left; margin:6px 0 8px; line-height:1.45;">
          完凸後に保管した専用記憶の手動変換や、3枚超過カードの重複分で手に入れたスター・クレストを豪華アイテムと交換できます。
        </div>
        <div id="crest-shop-list"></div>
      </div>
    `;
    document.body.appendChild(modal);
  }
  return modal;
}

function openCrestShopModal() {
  ensureLbState();
  const modal = ensureCrestShopModal();
  renderCrestShopList();
  modal.classList.add("active");
  if (typeof playSfx === "function") playSfx("switch");
}

function closeCrestShopModal() {
  const modal = document.getElementById("modal-crest-shop");
  if (modal) modal.classList.remove("active");
}

function renderCrestShopList() {
  ensureLbState();
  const crests = state?.arcCrests || 0;
  const rainbow = state?.rainbowCores || 0;
  const wallet = document.getElementById("crest-shop-wallet");
  if (wallet) {
    wallet.innerHTML = `
      <span>💠 所持クレスト：<strong>${crests.toLocaleString()}</strong></span>
      <span>🌈 虹の共鳴コア：<strong>${rainbow}個</strong></span>
    `;
  }
  const list = document.getElementById("crest-shop-list");
  if (!list) return;
  list.innerHTML = LB_SHOP_ITEMS.map(it => {
    const canBuy = crests >= it.cost;
    return `
      <div class="lb-shop-row">
        <div style="flex:1; min-width:0; text-align:left;">
          <strong style="font-size:12px;">${it.icon} ${it.name}</strong>
          <div style="font-size:10px; color:var(--muted); line-height:1.35;">${it.desc}</div>
        </div>
        <button class="btn-xs ${canBuy ? "btn-primary" : ""}" style="flex-shrink:0; padding:6px 9px;" ${canBuy ? "" : "disabled"} onclick="buyCrestShopItem('${it.id}')">
          💠 ${it.cost}
        </button>
      </div>
    `;
  }).join("");
}

function buyCrestShopItem(itemId) {
  ensureLbState();
  const it = LB_SHOP_ITEMS.find(x => x.id === itemId);
  if (!it) return;
  if ((state.arcCrests || 0) < it.cost) {
    showToast("💠 スター・クレストが足りません");
    return;
  }
  if (itemId === "rainbow_core") {
    if (!confirm(`💠 スター・クレスト ${it.cost} を消費して『🌈 虹の共鳴コア ×1』と交換しますか？`)) return;
  }

  state.arcCrests -= it.cost;
  if (itemId === "rainbow_core") state.rainbowCores = (state.rainbowCores || 0) + 1;
  else if (itemId === "gems_160") state.gems = (state.gems || 0) + 160;
  else if (itemId === "tickets_5") state.cardTickets = (state.cardTickets || 0) + 5;
  else if (itemId === "cores_15") state.cores = (state.cores || 0) + 15;
  else if (itemId === "books_60") state.expBooks = (state.expBooks || 0) + 60;
  else if (itemId === "credits_30k") state.credits = (state.credits || 0) + 30000;
  else if (itemId === "bouquet_5") state.bondGifts = (state.bondGifts || 0) + 5;

  if (typeof saveGame === "function") saveGame();
  if (typeof playSfx === "function") playSfx("gift");
  if (typeof renderTopBar === "function") renderTopBar();
  renderCrestShopList();
  renderCrestBanners();
  renderManualLimitBreakPanel();
  showToast(`✨ ${it.name} と交換しました！`);
}

window.executeManualLimitBreak = executeManualLimitBreak;
window.convertCharMemoryToCrestManual = convertCharMemoryToCrestManual;
window.openCrestShopModal = openCrestShopModal;
window.closeCrestShopModal = closeCrestShopModal;
window.buyCrestShopItem = buyCrestShopItem;
window.MF_LIMIT_BREAK = {
  getDupeCount,
  getCharMemoryCount,
  openCrestShopModal,
  renderManualLimitBreakPanel,
  renderCrestBanners,
  syncAllNativeDupeKeys
};

(function installLimitBreakHooks() {
  syncAllNativeDupeKeys();
  syncDupeSnapshot();

  ["renderCharDetail", "showCharDetail", "openCharDetail", "renderCharDetailView"].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig === "function" && !orig._lbIdHooked) {
      window[fnName] = function(charId) {
        if (typeof charId === "string" && charId) lbLastCharId = charId;
        const r = orig.apply(this, arguments);
        setTimeout(() => renderManualLimitBreakPanel(), 20);
        return r;
      };
      window[fnName]._lbIdHooked = true;
    }
  });

  if (typeof window.loadGame === "function" && !window.loadGame._lbLoadHooked) {
    const origLoad = window.loadGame;
    window.loadGame = function() {
      const r = origLoad.apply(this, arguments);
      syncAllNativeDupeKeys();
      syncDupeSnapshot();
      return r;
    };
    window.loadGame._lbLoadHooked = true;
  }

  // ガチャ実行関数のみをフック（セーブ・拠点切替では一切走らせない）
  const gachaFnNames = Object.keys(window).filter(k =>
    typeof window[k] === "function" &&
    /^(pull|do|run|exec|roll|draw|perform|start|goRoll)?(Char)?(Gacha|Scout|Summon|OneChar)/i.test(k) &&
    !/card|pack|render|view|close|open|modal|switch|banner|tab/i.test(k)
  );

  gachaFnNames.forEach(fnName => {
    const orig = window[fnName];
    if (!orig || orig._lbHooked) return;
    window[fnName] = function() {
      const keys = detectNativeDupeKeys();
      const startedHere = !lbStashedDupes;
      if (startedHere && typeof state !== "undefined" && state) {
        ensureLbState();
        lbStashedDupes = {};
        const ids = new Set();
        keys.forEach(k => Object.keys(state[k] || {}).forEach(id => ids.add(id)));
        ids.forEach(id => {
          lbStashedDupes[id] = getDupeCount(id);
          keys.forEach(k => { if (state[k]) state[k][id] = 0; });
        });
      }
      try {
        return orig.apply(this, arguments);
      } finally {
        if (startedHere && lbStashedDupes) {
          processGachaDupeChanges();
        }
      }
    };
    window[fnName]._lbHooked = true;
  });

  if (typeof window.switchView === "function" && !window.switchView._lbHooked) {
    const origSwitch = window.switchView;
    window.switchView = function() {
      const r = origSwitch.apply(this, arguments);
      setTimeout(() => {
        renderCrestBanners();
        renderManualLimitBreakPanel();
      }, 40);
      return r;
    };
    window.switchView._lbHooked = true;
  }

  let obsTimer = null;
  const observer = new MutationObserver(() => {
    if (lbDomUpdating) return;
    clearTimeout(obsTimer);
    obsTimer = setTimeout(() => {
      renderManualLimitBreakPanel();
      renderCrestBanners();
    }, 60);
  });

  const attachObs = () => {
    syncAllNativeDupeKeys();
    syncDupeSnapshot();
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
      renderCrestBanners();
      renderManualLimitBreakPanel();
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", attachObs);
  else attachObs();
})();
