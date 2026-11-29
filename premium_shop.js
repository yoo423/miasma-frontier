// =========================================================
// 💎 星晶ブティック（ジェム専用・高級ショップ）
//   ・月間特選 / 週間補給 / 永続特権・限定枠＆称号
// =========================================================
let psActiveTab = "monthly"; // "monthly" | "weekly" | "vip"

function psEsc(s) {
  if (typeof escapeHtml === "function") return escapeHtml(s);
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

function psGetMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function psGetWeekKey() {
  const d = new Date();
  const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function psEnsureState() {
  if (typeof state === "undefined" || !state) return null;
  const mk = psGetMonthKey();
  const wk = psGetWeekKey();
  state.premiumShop = state.premiumShop || {
    monthKey: mk,
    weekKey: wk,
    monthlyBought: {},
    weeklyBought: {},
    onceBought: {}
  };
  const ps = state.premiumShop;
  if (ps.monthKey !== mk) {
    ps.monthKey = mk;
    ps.monthlyBought = {};
  }
  if (ps.weekKey !== wk) {
    ps.weekKey = wk;
    ps.weeklyBought = {};
  }
  if (!ps.monthlyBought) ps.monthlyBought = {};
  if (!ps.weeklyBought) ps.weeklyBought = {};
  if (!ps.onceBought) ps.onceBought = {};
  return ps;
}

const PS_CATALOG = [
  // ===== 📅 月間特選（毎月1日リセット） =====
  {
    id: "m_rainbow_core", tab: "monthly", limitType: "monthly", stock: 1, price: 3200,
    icon: "🌈", name: "虹の共鳴コア ×1",
    desc: "UR・SSR隊員の限界突破に使える最希少コア。",
    grant: () => { state.rainbowCores = Number(state.rainbowCores || 0) + 1; }
  },
  {
    id: "m_crests_300", tab: "monthly", limitType: "monthly", stock: 2, price: 1600,
    icon: "💠", name: "スター・クレスト ×300",
    desc: "クレスト交換所で使える高純度スター・クレスト束。",
    grant: () => { state.arcCrests = Number(state.arcCrests || 0) + 300; }
  },
  {
    id: "m_tickets_15", tab: "monthly", limitType: "monthly", stock: 2, price: 1200,
    icon: "🎟️", name: "戦術パック券 ×15",
    desc: "戦術カード収集＆Lv.5強化を一気に進める特選束。",
    grant: () => { state.cardTickets = Number(state.cardTickets || 0) + 15; }
  },
  {
    id: "m_growth_bundle", tab: "monthly", limitType: "monthly", stock: 3, price: 800,
    icon: "📦", name: "極限育成パック（元素コア×50＋作戦記録×200）",
    desc: "Lv.100育成と戦術カード強化を支える特大セット。",
    grant: () => {
      state.cores = Number(state.cores || 0) + 50;
      state.expBooks = Number(state.expBooks || 0) + 200;
    }
  },
  {
    id: "m_bouquet_20", tab: "monthly", limitType: "monthly", stock: 3, price: 600,
    icon: "💐", name: "アーク花のブーケ ×20",
    desc: "推し隊員の絆Lv.5（MAX）を一気に目指せる花束。",
    grant: () => { state.bondGifts = Number(state.bondGifts || 0) + 20; }
  },

  // ===== 🗓️ 週間補給（毎週月曜リセット） =====
  {
    id: "w_en_240", tab: "weekly", limitType: "weekly", stock: 5, price: 120,
    icon: "⚡", name: "予備EN特大チャージ（+240 EN）",
    desc: "予備ENへ+240補充。育成・イベント周回に最適。",
    grant: () => { state.reserveEn = Number(state.reserveEn || 0) + 240; }
  },
  {
    id: "w_credits_150k", tab: "weekly", limitType: "weekly", stock: 3, price: 240,
    icon: "🪙", name: "軍資金特大金庫（クレジット ×150,000）",
    desc: "終盤の強化・鍛造費用をまとめて賄える軍資金。",
    grant: () => { state.credits = Number(state.credits || 0) + 150000; }
  },
  {
    id: "w_ore_60", tab: "weekly", limitType: "weekly", stock: 2, price: 300,
    icon: "⛏️", name: "アーク結晶鉱 ×60",
    desc: "キャンプ施設・武装鍛造用の高純度結晶鉱。",
    grant: () => {
      state.materials = state.materials || {};
      state.materials["アーク結晶鉱"] = Number(state.materials["アーク結晶鉱"] || 0) + 60;
    }
  },

  // ===== 👑 永続特権・限定枠＆称号（買い切り） =====
  {
    id: "v_medallion_1", tab: "vip", limitType: "once", stock: 1, price: 2000,
    icon: "🎖️", name: "星晶の勲章 I（永続：全隊員戦力 +2%）",
    desc: "所持しているだけで全隊員の戦力が永続で+2%上昇。",
    grant: () => {}
  },
  {
    id: "v_medallion_2", tab: "vip", limitType: "once", stock: 1, price: 3500, reqId: "v_medallion_1",
    icon: "🎖️", name: "星晶の勲章 II（永続：全隊員戦力 +2%・計+4%）",
    desc: "星晶の勲章 I 所持で購入可能。全隊員戦力がさらに+2%。",
    grant: () => {}
  },
  {
    id: "v_medallion_3", tab: "vip", limitType: "once", stock: 1, price: 5000, reqId: "v_medallion_2",
    icon: "👑", name: "星晶の勲章 III（永続：全隊員戦力 +2%・計+6%）",
    desc: "星晶の勲章 II 所持で購入可能。最高位の永続戦力特権。",
    grant: () => {}
  },
  {
    id: "v_frame_platinum", tab: "vip", limitType: "once", stock: 1, price: 2400,
    icon: "🖼️", name: "限定IDカード枠『💎 白金プラチナ枠』",
    desc: "星晶ブティック限定の高級白金フレームを解放＆即時装備。",
    grant: () => {
      state.goals = state.goals || { claimedSteps: [], claimedReclaim: [], unlockedFrames: ["default"], activeFrame: "default" };
      if (!Array.isArray(state.goals.unlockedFrames)) state.goals.unlockedFrames = ["default"];
      if (!state.goals.unlockedFrames.includes("platinum")) state.goals.unlockedFrames.push("platinum");
      state.goals.activeFrame = "platinum";
    }
  },
  {
    id: "v_title_tycoon", tab: "vip", limitType: "once", stock: 1, price: 1500,
    icon: "🏅", name: "高級称号『💎 星晶の富豪指揮官』",
    desc: "IDカードに飾れる星晶ブティック限定称号。",
    grant: () => {
      state.unlockedTitles = state.unlockedTitles || ["第7小隊・新任隊長"];
      if (!state.unlockedTitles.includes("💎 星晶の富豪指揮官")) state.unlockedTitles.push("💎 星晶の富豪指揮官");
    }
  },
  {
    id: "v_title_sovereign", tab: "vip", limitType: "once", stock: 1, price: 5000,
    icon: "🌌", name: "最高級称号『🌌 蒼穹の星晶王』",
    desc: "極限まで結晶石を極めた指揮官のみが手にする至高の称号。",
    grant: () => {
      state.unlockedTitles = state.unlockedTitles || ["第7小隊・新任隊長"];
      if (!state.unlockedTitles.includes("🌌 蒼穹の星晶王")) state.unlockedTitles.push("🌌 蒼穹の星晶王");
    }
  }
];

function psGetBoughtCount(item) {
  const ps = psEnsureState();
  if (!ps) return 0;
  if (item.limitType === "monthly") return Number(ps.monthlyBought[item.id] || 0);
  if (item.limitType === "weekly") return Number(ps.weeklyBought[item.id] || 0);
  return Number(ps.onceBought[item.id] || 0);
}

function psGetMedallionBonusPct() {
  const ps = psEnsureState();
  if (!ps) return 0;
  let pct = 0;
  if (ps.onceBought.v_medallion_1) pct += 2;
  if (ps.onceBought.v_medallion_2) pct += 2;
  if (ps.onceBought.v_medallion_3) pct += 2;
  return pct;
}

function psBuyItem(itemId) {
  const ps = psEnsureState();
  const item = PS_CATALOG.find(x => x.id === itemId);
  if (!ps || !item) return;

  const bought = psGetBoughtCount(item);
  if (bought >= item.stock) {
    showToast("すでに購入上限に達しています");
    return;
  }
  if (item.reqId && !ps.onceBought[item.reqId]) {
    showToast("🔒 前段階の勲章を先に購入してください");
    return;
  }
  if (Number(state.gems || 0) < item.price) {
    showToast(`💎 結晶石が不足しています（必要：${item.price.toLocaleString()}）`);
    return;
  }
  if (!confirm(`💎 結晶石 ${item.price.toLocaleString()}個 を消費して\n『${item.name}』を購入しますか？`)) return;

  state.gems = Number(state.gems || 0) - item.price;
  if (item.limitType === "monthly") ps.monthlyBought[item.id] = bought + 1;
  else if (item.limitType === "weekly") ps.weeklyBought[item.id] = bought + 1;
  else ps.onceBought[item.id] = bought + 1;

  item.grant();

  if (typeof saveGame === "function") saveGame();
  if (typeof playSfx === "function") playSfx("win");
  if (typeof renderTopBar === "function") renderTopBar();
  psRenderModal();
  showToast(`💎 『${item.name}』を購入しました！`);
}

function psOpenModal(tab = "monthly") {
  psEnsureState();
  psActiveTab = tab;
  let modal = document.getElementById("modal-premium-shop");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-premium-shop";
    modal.className = "modal-overlay";
    modal.style.zIndex = "1550";
    modal.onclick = () => modal.classList.remove("active");
    document.body.appendChild(modal);
  }
  psRenderModal();
  modal.classList.add("active");
  if (typeof playSfx === "function") playSfx("switch");
}

function psRenderModal() {
  const modal = document.getElementById("modal-premium-shop");
  if (!modal) return;
  const ps = psEnsureState();
  if (!ps) return;

  const items = PS_CATALOG.filter(x => x.tab === psActiveTab);
  const medPct = psGetMedallionBonusPct();
  const gemsNow = Number(state.gems || 0);

  modal.innerHTML = `
    <div class="modal-box" onclick="event.stopPropagation()" style="max-height:88dvh; display:flex; flex-direction:column; border-color:#ffd13b;">
      <div class="top-row" style="margin-bottom:6px;">
        <strong style="font-size:14.5px; color:#ffd13b;">💎 星晶ブティック（高級ショップ）</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-premium-shop').classList.remove('active')">閉じる ✕</button>
      </div>

      <div class="top-row" style="background:linear-gradient(135deg, rgba(255,209,59,0.16), rgba(181,101,255,0.18)); border:1.5px solid rgba(255,209,59,0.5); border-radius:10px; padding:7px 10px; margin-bottom:8px; font-size:11px;">
        <span>所持結晶石：<strong style="font-size:13px; color:#ffd13b;">💎 ${gemsNow.toLocaleString()}</strong></span>
        <span style="font-weight:900; color:#6fffe9;">🎖️ 勲章バフ：全隊員戦力 +${medPct}%</span>
      </div>

      <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:5px; margin-bottom:8px;">
        <button class="btn-xs ${psActiveTab === "monthly" ? "btn-primary" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="psActiveTab='monthly'; playSfx('tap'); psRenderModal();">📅 月間特選</button>
        <button class="btn-xs ${psActiveTab === "weekly" ? "btn-primary" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="psActiveTab='weekly'; playSfx('tap'); psRenderModal();">🗓️ 週間補給</button>
        <button class="btn-xs ${psActiveTab === "vip" ? "btn-primary" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="psActiveTab='vip'; playSfx('tap'); psRenderModal();">👑 特権・称号</button>
      </div>

      <div style="font-size:10px; color:var(--muted); text-align:left; margin-bottom:7px;">
        ${psActiveTab === "monthly" ? `📅 毎月1日に在庫リセット（現在：${ps.monthKey}）` : (psActiveTab === "weekly" ? `🗓️ 毎週月曜0時に在庫リセット（現在：${ps.weekKey}）` : "👑 一度購入すると永続反映される高級特権＆限定アイテム")}
      </div>

      <div style="flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:7px;">
        ${items.map(it => {
          const bought = psGetBoughtCount(it);
          const remain = Math.max(0, it.stock - bought);
          const lockedByReq = !!(it.reqId && !ps.onceBought[it.reqId]);
          const canBuy = remain > 0 && !lockedByReq && gemsNow >= it.price;
          const limLabel = it.limitType === "monthly" ? `月残 ${remain}/${it.stock}` : (it.limitType === "weekly" ? `週残 ${remain}/${it.stock}` : (remain > 0 ? "1回限定" : "購入済"));
          return `
            <div style="background:var(--surface-sub); border:1.5px solid ${remain === 0 ? "#18b88a" : (canBuy ? "#ffd13b" : "var(--border)")}; border-radius:10px; padding:9px 10px; opacity:${remain === 0 || lockedByReq ? 0.62 : 1}; text-align:left;">
              <div class="top-row" style="margin-bottom:3px; gap:6px;">
                <strong style="font-size:12px;">${it.icon} ${psEsc(it.name)}</strong>
                <span class="tag" style="${remain === 0 ? "background:#18b88a; color:#fff;" : ""}">${limLabel}</span>
              </div>
              <div style="font-size:10.5px; color:var(--muted); margin-bottom:6px; line-height:1.4;">${psEsc(it.desc)}</div>
              <div class="top-row">
                <strong style="font-size:12.5px; color:#ffd13b;">💎 ${it.price.toLocaleString()}</strong>
                <button class="btn-xs ${canBuy ? "btn-accent2" : ""}" style="padding:6px 12px;" ${canBuy ? "" : "disabled"} onclick="psBuyItem('${it.id}')">
                  ${remain === 0 ? "✓ 購入済" : (lockedByReq ? "🔒 前段階が必要" : (gemsNow < it.price ? "結晶石不足" : "購入する"))}
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

// ショップ画面（#view-shop）の先頭へ高級ショップ入口バナーを自動配置
function psInjectShopBanner() {
  const shopView = document.getElementById("view-shop");
  if (!shopView) return;
  psEnsureState();
  const medPct = psGetMedallionBonusPct();

  let banner = document.getElementById("ps-shop-entry");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "ps-shop-entry";
    banner.style.marginBottom = "9px";
    shopView.prepend(banner);
  }
  banner.innerHTML = `
    <div class="card" style="background:linear-gradient(135deg, #211638, #3d1f5c, #4d3512); border:2px solid #ffd13b; cursor:pointer; box-shadow:0 4px 16px rgba(0,0,0,0.3);" onclick="psOpenModal('monthly')">
      <div class="top-row" style="gap:8px;">
        <div style="flex:1; min-width:0; text-align:left;">
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap; margin-bottom:3px;">
            <span class="tag" style="background:#ffd13b; color:#111; font-weight:900;">💎 ジェム専用</span>
            ${medPct > 0 ? `<span class="tag" style="background:#18b88a; color:#fff;">🎖️ 勲章戦力+${medPct}%</span>` : ""}
          </div>
          <strong style="font-size:14px; color:#fff; display:block;">💎 星晶ブティック（特選高級ショップ）</strong>
          <div style="font-size:10.5px; color:#e9ddff; margin-top:2px;">
            🌈虹コア・💠クレスト・永続戦力バフ勲章・限定白金枠＆称号を結晶石で交換！
          </div>
        </div>
        <div style="flex-shrink:0; background:#ffd13b; color:#111; font-size:11px; font-weight:900; padding:7px 11px; border-radius:9px;">
          入店 ▶
        </div>
      </div>
    </div>
  `;
}

(function installPremiumShopHooks() {
  // 1. IDカードフレーム一覧に『白金プラチナ枠』を登録
  if (typeof GS_CARD_FRAMES !== "undefined" && Array.isArray(GS_CARD_FRAMES)) {
    if (!GS_CARD_FRAMES.some(f => f.id === "platinum")) {
      GS_CARD_FRAMES.push({ id: "platinum", name: "白金プラチナ枠", icon: "💎", border: "#e2f1ff" });
    }
  }

  // 2. 星晶の勲章による永続戦力ボーナス（最大+6%）を全隊員へ反映
  if (typeof window.calcCharPower === "function" && !window.calcCharPower._psHooked) {
    const origPwr = window.calcCharPower;
    const wrapped = function(charId) {
      const base = origPwr.apply(this, arguments);
      try {
        const pct = psGetMedallionBonusPct();
        if (pct > 0) return Math.round(base * (1 + pct / 100));
      } catch (_) {}
      return base;
    };
    wrapped._psHooked = true;
    window.calcCharPower = wrapped;
  }

  // 3. ショップ描画・画面切替時に自動配置
  if (typeof window.renderShopView === "function" && !window.renderShopView._psHooked) {
    const origShop = window.renderShopView;
    window.renderShopView = function() {
      const r = origShop.apply(this, arguments);
      setTimeout(psInjectShopBanner, 0);
      return r;
    };
    window.renderShopView._psHooked = true;
    try { renderShopView = window.renderShopView; } catch (_) {}
  }

  if (typeof window.switchView === "function" && !window.switchView._psHooked) {
    const origSw = window.switchView;
    window.switchView = function(v) {
      const r = origSw.apply(this, arguments);
      if (v === "shop") setTimeout(psInjectShopBanner, 40);
      return r;
    };
    window.switchView._psHooked = true;
  }

  const boot = () => setTimeout(psInjectShopBanner, 250);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

window.psOpenModal = psOpenModal;
window.psRenderModal = psRenderModal;
window.psBuyItem = psBuyItem;
