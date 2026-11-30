function hashStringSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pickFromPoolWithSeed(pool, seed, offset = 0) {
  if (!pool.length) return null;
  return pool[(seed + offset * 7) % pool.length];
}

// 1日の中で更新を重ねるごとにコストが2倍ずつ増加（3,000 → 6,000 → 12,000 → 24,000…）
function getShopRefreshCost(refreshCount = 0) {
  const cnt = Math.max(0, Number(refreshCount || 0));
  return Math.round(3000 * Math.pow(2, cnt));
}

function generateDailyShopItems(dateKey, refreshCount = 0) {
  const seed = hashStringSeed(`${dateKey}-shop-${refreshCount}`);
  const allCards = Object.values(window.MF_CARDS?.TACTIC_CARDS || {});
  const ssrCards = allCards.filter(c => c.rarity === "SSR" || c.rarity === "UR");
  const srCards = allCards.filter(c => c.rarity === "SR");
  const rCards = allCards.filter(c => c.rarity === "R");

  const cSsr = pickFromPoolWithSeed(ssrCards, seed, 1);
  const cSr1 = pickFromPoolWithSeed(srCards, seed, 2);
  const cSr2 = pickFromPoolWithSeed(srCards, seed, 5);
  const cR1 = pickFromPoolWithSeed(rCards, seed, 3);

  const items = [];
  if (cSsr) {
    const isUr = typeof window.isUrCard === "function" ? window.isUrCard(cSsr) : cSsr.rarity === "UR";
    items.push({
      uid: "s_ssr", kind: "card", cardId: cSsr.id, icon: cSsr.icon,
      name: `${isUr ? "【🌌UR】" : "【SSR】"}${cSsr.name}`,
      desc: cSsr.summary, price: 18000, tag: isUr ? "目玉UR" : "目玉SSR"
    });
  }
  if (cSr1) items.push({ uid: "s_sr1", kind: "card", cardId: cSr1.id, icon: cSr1.icon, name: `【SR】${cSr1.name}`, desc: cSr1.summary, price: 7500, tag: "日替SR" });
  if (cSr2 && cSr2.id !== cSr1?.id) items.push({ uid: "s_sr2", kind: "card", cardId: cSr2.id, icon: cSr2.icon, name: `【SR】${cSr2.name}`, desc: cSr2.summary, price: 7500, tag: "日替SR" });
  if (cR1) items.push({ uid: "s_r1", kind: "card", cardId: cR1.id, icon: cR1.icon, name: `【R】${cR1.name}`, desc: cR1.summary, price: 3200, tag: "日替R" });

  items.push(
    { uid: "s_tk",   kind: "tickets", qty: 3,  icon: "🎟️", name: "戦術パック券 ×3",     desc: "戦術カードスカウト用の割引パック券セット", price: 5000, tag: "お得" },
    { uid: "s_book", kind: "books",   qty: 25, icon: "📘", name: "作戦記録 ×25",        desc: "隊員のレベルを引き上げる戦術教本", price: 4500, tag: "育成" },
    { uid: "s_core", kind: "cores",   qty: 5,  icon: "💠", name: "元素コア ×5",         desc: "昇格試練・カード強化・スキルツリー用の結晶コア", price: 6000, tag: "育成" },
    { uid: "s_gift", kind: "gift",    qty: 2,  icon: "💐", name: "アーク花のブーケ ×2", desc: "隊員に贈ると絆ポイント大幅アップ（絆Lv・個別話解放用）", price: 3000, tag: "絆ギフト" }
  );
  return items;
}

function ensureShopState() {
  const today = typeof getLoginTodayStr === "function" ? getLoginTodayStr() : new Date().toISOString().slice(0, 10);
  if (!state.shopState || state.shopState.dateKey !== today) {
    state.shopState = { dateKey: today, refreshCount: 0, boughtIds: [] };
  }
  return state.shopState;
}

function renderShopView() {
  renderTopBar();
  const sh = ensureShopState();
  const items = generateDailyShopItems(sh.dateKey, sh.refreshCount);
  const mp = typeof ensureMonthlyPassState === "function" ? ensureMonthlyPassState() : { remainDays: 0, cycleClaimedDays: 0 };
  const refreshCost = getShopRefreshCost(sh.refreshCount);
  const nextRefreshNum = (sh.refreshCount || 0) + 1;

  // フロンティア・マンスリーパス（ログインボーナス実報酬と完全一致）
  const passBanner = `
    <div style="background:linear-gradient(135deg, rgba(139,70,232,0.18), rgba(255,208,0,0.22)); border:2px solid #b565ff; border-radius:12px; padding:9px; margin-bottom:9px;">
      <div class="top-row">
        <strong style="font-size:13px;">🎫 フロンティア・マンスリーパス（30日間）</strong>
        <span class="rank-pill">${mp.remainDays > 0 ? `残り${mp.remainDays}日` : "未加入"}</span>
      </div>
      <div style="font-size:10.5px; margin:4px 0 6px; line-height:1.5;">
        毎日受取：<strong>💎25 ＋ 🎟️券×1 ＋ ⚡予備EN+100</strong>（累計受取：${mp.cycleClaimedDays || 0}/30日）
      </div>
      <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-bottom:7px; text-align:center; font-size:9.5px;">
        <div style="background:var(--surface); border:1px solid var(--border); border-radius:7px; padding:4px 2px;">
          <div style="color:var(--muted);">累計7日</div>
          <strong>💎240 / 🎟️×3</strong>
        </div>
        <div style="background:var(--surface); border:1px solid var(--border); border-radius:7px; padding:4px 2px;">
          <div style="color:var(--muted);">累計15日</div>
          <strong>💎480 / 💠コア×8</strong>
        </div>
        <div style="background:var(--surface); border:1px solid var(--border); border-radius:7px; padding:4px 2px;">
          <div style="color:var(--muted);">累計30日</div>
          <strong>👑SSR確定＋💎640</strong>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
        <button class="btn-xs btn-primary" onclick="activateMonthlyPass('gems')">💎 480で${mp.remainDays > 0 ? "30日延長" : "有効化"}</button>
        <button class="btn-xs btn-accent2" onclick="activateMonthlyPass('credits')">🪙 60,000で${mp.remainDays > 0 ? "30日延長" : "有効化"}</button>
      </div>
    </div>
  `;

  document.getElementById("shop-header-info").innerHTML = passBanner + `
    <div class="top-row" style="gap:6px;">
      <span style="font-size:11px; font-weight:900;">📅 本日の日替わり補給（毎日0時更新）</span>
      <button class="btn-xs btn-primary" onclick="refreshShopLineup()">🔄 更新(${nextRefreshNum}回目：🪙${refreshCost.toLocaleString()})</button>
    </div>
    <div style="font-size:10px; color:var(--muted); margin-top:4px;">
      所持クレジット：🪙 ${state.credits.toLocaleString()} ｜ 本日の更新回数：${sh.refreshCount || 0}回（更新するほど費用上昇）
    </div>
  `;

  document.getElementById("shop-item-list").innerHTML = items.map(it => {
    const sold = (sh.boughtIds || []).includes(it.uid);
    const canBuy = !sold && state.credits >= it.price;
    const ownedLv = it.kind === "card" ? window.MF_CARDS.getCardLevel(it.cardId) : 0;
    const cardExtra = it.kind === "card"
      ? (ownedLv >= 5 ? `（所持Lv.${ownedLv}・購入時💠クレスト変換）` : (ownedLv > 0 ? `（所持Lv.${ownedLv}→Lv.${ownedLv + 1}）` : "（🆕未所持）"))
      : "";
    return `
      <div class="card" style="padding:10px; margin-bottom:7px; opacity:${sold ? 0.55 : 1};">
        <div class="top-row">
          <strong style="font-size:12.5px;">${it.icon} ${escapeHtml(it.name)} <span class="tag">${it.tag}</span></strong>
          <span style="font-size:11px; font-weight:900; color:var(--accent);">🪙 ${it.price.toLocaleString()}</span>
        </div>
        <div style="font-size:10.5px; color:var(--muted); margin:3px 0;">${escapeHtml(it.desc)}${cardExtra}</div>
        <div style="display:flex; justify-content:flex-end; gap:5px; margin-top:5px;">
          ${it.kind === "card" ? `<button class="btn-xs" onclick="openTacticCardDetail('${it.cardId}')">詳細</button>` : ""}
          <button class="btn-xs ${canBuy ? "btn-accent2" : ""}" ${sold ? "disabled" : ""} onclick="buyShopItem('${it.uid}')">
            ${sold ? "SOLD OUT" : "購入する"}
          </button>
        </div>
      </div>
    `;
  }).join("");
}

function buyShopItem(uid) {
  const sh = ensureShopState();
  if (sh.boughtIds.includes(uid)) return;
  const items = generateDailyShopItems(sh.dateKey, sh.refreshCount);
  const it = items.find(x => x.uid === uid);
  if (!it) return;
  if (state.credits < it.price) { showToast(`🪙 クレジットが足りません（必要 ${it.price.toLocaleString()}）`); return; }

  state.credits -= it.price;
  sh.boughtIds.push(uid);

  if (it.kind === "card") {
    state.ownedCards = state.ownedCards || { ...window.MF_CARDS.STARTER_OWNED_CARDS };
    const prev = Math.max(Number(state.ownedCards[it.cardId] || 0), Number(window.MF_CARDS.getCardLevel(it.cardId) || 0));
    if (prev >= 5) {
      const crestGain = it.uid === "s_ssr" ? 30 : (it.uid.startsWith("s_sr") ? 15 : 8);
      state.arcCrests = Number(state.arcCrests || 0) + crestGain;
      showToast(`🃏 ${it.name} はLv.${prev}到達済みのため 💠スター・クレスト×${crestGain} に変換されました！`);
    } else {
      state.ownedCards[it.cardId] = prev + 1;
      if (state.cardLevels && state.cardLevels[it.cardId] != null && state.cardLevels[it.cardId] < prev + 1) {
        state.cardLevels[it.cardId] = prev + 1;
      }
      showToast(`🃏 ${it.name} を購入！（Lv.${prev + 1}）`);
    }
  } else if (it.kind === "tickets") {
    state.cardTickets = (state.cardTickets || 0) + it.qty;
    showToast(`🎟️ 戦術パック券 ×${it.qty} を購入しました！`);
  } else if (it.kind === "books") {
    state.expBooks = (state.expBooks || 0) + it.qty;
    showToast(`📘 作戦記録 ×${it.qty} を購入しました！`);
  } else if (it.kind === "cores") {
    state.cores = (state.cores || 0) + it.qty;
    showToast(`💠 元素コア ×${it.qty} を購入しました！`);
  } else if (it.kind === "gift") {
    state.bondGifts = (state.bondGifts || 0) + it.qty;
    showToast(`💐 アーク花のブーケ ×${it.qty} を購入！（絆画面で隊員に贈れます）`);
  }

  saveGame(); playSfx("gift");
  renderShopView();
}

function refreshShopLineup() {
  const sh = ensureShopState();
  const cost = getShopRefreshCost(sh.refreshCount);
  const countNum = (sh.refreshCount || 0) + 1;
  if (state.credits < cost) {
    showToast(`🪙 本日${countNum}回目の品揃え更新には ${cost.toLocaleString()} クレジット必要です`);
    return;
  }
  const nextCost = getShopRefreshCost(countNum);
  if (!confirm(`🪙 ${cost.toLocaleString()} を使って本日のショップ品揃えを更新しますか？\n（本日${countNum}回目 ／ 次回の更新費用：🪙${nextCost.toLocaleString()}）`)) return;

  state.credits -= cost;
  sh.refreshCount = countNum;
  sh.boughtIds = [];
  saveGame(); playSfx("switch");
  renderShopView();
  showToast(`🔄 品揃えを更新しました！（本日${countNum}回目 ／ 次回 🪙${nextCost.toLocaleString()}）`);
}
