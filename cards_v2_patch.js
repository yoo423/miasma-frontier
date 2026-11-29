// =========================================================
// 🃏 案A：カード所持枚数(1〜3枚)＆手動レベル強化(Lv.1〜5)分離 ＋ 図鑑収集率修正
// =========================================================
(function initCardsV2Patch() {
  if (!window.MF_CARDS) window.MF_CARDS = {};

  const RARITY_UPGRADE_MULT = { N: 1.0, R: 1.4, SR: 2.0, SSR: 3.0 };
  const LEVEL_UP_BASE = {
    1: { credits: 2000,  cores: 1 }, // Lv.1 -> 2
    2: { credits: 5000,  cores: 2 }, // Lv.2 -> 3
    3: { credits: 10000, cores: 4 }, // Lv.3 -> 4
    4: { credits: 18000, cores: 6 }  // Lv.4 -> 5
  };

  function cvGetTodayMonth() {
    try {
      if (typeof getEventTodayStr === "function") {
        const m = String(getEventTodayStr()).match(/^\d{4}-(\d{2})-/);
        if (m) return Number(m[1]);
      }
    } catch (_) {}
    return new Date().getMonth() + 1;
  }

  function cvGetPassCardMonth(cardId) {
    const m = String(cardId || "").match(/^sp_card_m(\d{1,2})$/i);
    return m ? Number(m[1]) : 0;
  }

  function cvIsSingleCopyExclusive(card) {
    if (!card || !card.id) return false;
    const id = String(card.id);
    if (/^(sp_card_|gaf_|leg_|legend_|forge_|ev_)/i.test(id)) return true;
    const txt = `${card.name || ""} ${card.desc || ""}`;
    return /開拓パス限定|究極鍛造|イベント限定|【極】/.test(txt);
  }

  // 初回のみ：誤排出された「今月以外の開拓パス限定カード」を自動回収＆パック券返還
  function cvCleanupWrongMonthPassCards() {
    if (typeof state === "undefined" || !state) return;
    if (state._cleanedWrongPassCardsV1) return;
    state._cleanedWrongPassCardsV1 = true;

    const curMonth = cvGetTodayMonth();
    const owned = state.ownedCards || {};
    const removedIds = [];

    Object.keys(owned).forEach(id => {
      const pm = cvGetPassCardMonth(id);
      if (pm > 0 && pm !== curMonth && Number(owned[id] || 0) > 0) {
        delete owned[id];
        if (state.cardCopies) delete state.cardCopies[id];
        removedIds.push(id);
      }
    });

    if (removedIds.length > 0) {
      const remSet = new Set(removedIds);
      if (Array.isArray(state.deckSlots)) {
        state.deckSlots.forEach(sl => {
          if (sl && Array.isArray(sl.cards)) {
            sl.cards = sl.cards.filter(id => !remSet.has(id));
          }
        });
      }
      if (Array.isArray(state.tacticDeck)) {
        state.tacticDeck = state.tacticDeck.filter(id => !remSet.has(id));
      }
      state.cardTickets = Number(state.cardTickets || 0) + removedIds.length;
      if (typeof saveGame === "function") saveGame();
      setTimeout(() => {
        if (typeof showToast === "function") {
          showToast(`🛠️ 対象外月のパス限定カード${removedIds.length}種を回収し、🎟️パック券+${removedIds.length}を返還しました`);
        }
      }, 900);
    }
  }

  // 所持枚数（state.cardCopies）の初期化・既存セーブ移行・デッキ超過枚数の自動補正
  function cvEnsureCardCopies() {
    if (typeof state === "undefined" || !state) return {};
    cvCleanupWrongMonthPassCards();

    const pool = window.MF_CARDS.ensurePool ? window.MF_CARDS.ensurePool() : (window.MF_CARDS.TACTIC_CARDS || {});
    state.ownedCards = state.ownedCards || { ...(window.MF_CARDS.STARTER_OWNED_CARDS || {}) };
    state.cardCopies = state.cardCopies || {};

    let changed = false;
    Object.keys(state.ownedCards).forEach(id => {
      const lv = Number(state.ownedCards[id] || 0);
      if (lv > 0 && !(Number(state.cardCopies[id] || 0) > 0)) {
        const card = pool[id];
        state.cardCopies[id] = cvIsSingleCopyExclusive(card)
          ? 1
          : Math.min(window.MF_CARDS.MAX_COPIES || 3, Math.max(1, lv));
        changed = true;
      }
    });

    // 既存デッキに所持枚数を超えて入っているカードがあれば自動で上限内へ整頓
    if (Array.isArray(state.deckSlots)) {
      const ownedFallbackIds = Object.keys(state.ownedCards).filter(id => Number(state.ownedCards[id] || 0) > 0 && pool[id]);
      state.deckSlots.forEach(sl => {
        if (!sl || !Array.isArray(sl.cards)) return;
        const counts = {};
        const next = [];
        sl.cards.forEach(id => {
          const maxC = Math.min(window.MF_CARDS.MAX_COPIES || 3, Number(state.cardCopies[id] || 0));
          if (maxC <= 0 || !pool[id]) { changed = true; return; }
          const cur = counts[id] || 0;
          if (cur < maxC) {
            counts[id] = cur + 1;
            next.push(id);
          } else {
            changed = true;
          }
        });
        // 万一8枚未満になったら所持している別カードで補完
        const minSize = window.MF_CARDS.MIN_TACTIC_SIZE || 8;
        if (next.length < minSize) {
          for (const id of ownedFallbackIds) {
            if (next.length >= minSize) break;
            const maxC = Math.min(window.MF_CARDS.MAX_COPIES || 3, Number(state.cardCopies[id] || 0));
            while ((counts[id] || 0) < maxC && next.length < minSize) {
              counts[id] = (counts[id] || 0) + 1;
              next.push(id);
              changed = true;
            }
          }
        }
        sl.cards = next;
      });
      if (typeof state.activeDeckIdx === "number" && state.deckSlots[state.activeDeckIdx]) {
        state.tacticDeck = state.deckSlots[state.activeDeckIdx].cards;
      }
    }

    if (changed && typeof saveGame === "function") saveGame();
    return state.cardCopies;
  }

  function cvGetCardCopies(cardId) {
    cvEnsureCardCopies();
    const lv = Number(state?.ownedCards?.[cardId] || 0);
    if (lv <= 0) return 0;
    return Math.min(window.MF_CARDS.MAX_COPIES || 3, Math.max(1, Number(state?.cardCopies?.[cardId] || 1)));
  }

  function cvGetCardUpgradeCost(card, curLv) {
    if (!card || curLv >= 5) return null;
    const base = LEVEL_UP_BASE[curLv];
    if (!base) return null;
    const mult = RARITY_UPGRADE_MULT[card.rarity] || 1.0;
    return {
      credits: Math.round((base.credits * mult) / 100) * 100,
      cores: Math.max(1, Math.ceil(base.cores * mult))
    };
  }

  // 図鑑の表示対象（未開催・別月の開拓パス限定カードや未来イベントカードを除外）
  function cvGetDexVisibleCards() {
    cvEnsureCardCopies();
    const pool = window.MF_CARDS.ensurePool ? window.MF_CARDS.ensurePool() : (window.MF_CARDS.TACTIC_CARDS || {});
    const curMonth = cvGetTodayMonth();
    const todayStr = typeof getEventTodayStr === "function"
      ? getEventTodayStr()
      : new Date().toISOString().slice(0, 10);

    return Object.values(pool).filter(c => {
      if (!c || !c.id) return false;
      const pm = cvGetPassCardMonth(c.id);
      if (pm > 0) {
        // 開拓パス限定カードは「今月開催分」または「正規所持中」のみ表示
        return pm === curMonth || Number(state?.ownedCards?.[c.id] || 0) > 0;
      }
      if (c.releaseDate && todayStr < c.releaseDate && Number(state?.ownedCards?.[c.id] || 0) <= 0) {
        return false;
      }
      return true;
    });
  }

  function cvGetCardSourceBadge(card) {
    if (!card) return "";
    const pm = cvGetPassCardMonth(card.id);
    if (pm > 0) return `👑${pm}月パス限定`;
    if (/^(gaf_|leg_|legend_|forge_)/i.test(card.id) || /究極鍛造|【極】/.test(card.desc || card.name || "")) {
      return "⚒️究極鍛造限定";
    }
    if (/^ev_/i.test(card.id) || card.releaseDate) return "🎉イベント限定";
    return "";
  }

  // MF_CARDS へメソッド追加
  window.MF_CARDS.ensureCardCopies = cvEnsureCardCopies;
  window.MF_CARDS.getCardCopies = cvGetCardCopies;
  window.MF_CARDS.getCardUpgradeCost = cvGetCardUpgradeCost;
  window.MF_CARDS.getDexVisibleCards = cvGetDexVisibleCards;

  // ---------- ⬆️ 戦術カード手動レベルアップ（Lv.1 → Lv.5） ----------
  window.upgradeTacticCardLevel = function(tid) {
    cvEnsureCardCopies();
    const pool = window.MF_CARDS.ensurePool();
    const card = pool[tid];
    if (!card) return;
    const curLv = window.MF_CARDS.getCardLevel(tid);
    if (curLv <= 0) { showToast("未所持のカードは強化できません"); return; }
    if (curLv >= 5) { showToast("✨ すでに最大レベル（Lv.5）です！"); return; }

    const cost = cvGetCardUpgradeCost(card, curLv);
    if (!cost) return;
    if (Number(state.credits || 0) < cost.credits) {
      showToast(`🪙 クレジットが不足しています（必要：${cost.credits.toLocaleString()}）`);
      return;
    }
    if (Number(state.cores || 0) < cost.cores) {
      showToast(`💠 元素コアが不足しています（必要：${cost.cores}個）`);
      return;
    }

    state.credits -= cost.credits;
    state.cores -= cost.cores;
    state.ownedCards[tid] = curLv + 1;

    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("win");
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof addMissionProgress === "function") addMissionProgress("upgrade", 1);

    if (document.getElementById("view-deck")?.classList.contains("active")) renderDeckView();
    if (document.getElementById("view-dex")?.classList.contains("active")) renderCardDexView();
    openTacticCardDetail(tid);
    showToast(`⬆️ 『${card.name}』を Lv.${curLv + 1} に強化しました！`);
  };

  // ---------- 🔍 カード詳細モーダルへ「所持枚数」＋「手動レベル強化ボタン」を統合 ----------
  const origOpenCardDetail = window.openCardDetailModal;
  window.openCardDetailModal = function(card) {
    if (typeof origOpenCardDetail === "function") origOpenCardDetail.apply(this, arguments);
    if (!card) return;

    const pool = window.MF_CARDS.ensurePool();
    const isTactic = !!pool[card.id];
    const metaEl = document.getElementById("cdm-meta");
    const tipEl = document.getElementById("cdm-tip");
    if (!tipEl) return;

    let upBox = document.getElementById("cdm-upgrade-box");
    if (!upBox) {
      upBox = document.createElement("div");
      upBox.id = "cdm-upgrade-box";
      upBox.style.cssText = "margin-top:8px; padding:8px; border-radius:10px; background:var(--surface-sub); border:1.5px solid var(--border);";
      tipEl.parentNode.insertBefore(upBox, tipEl.nextSibling);
    }

    if (!isTactic) {
      upBox.style.display = "none";
      return;
    }

    cvEnsureCardCopies();
    const lv = window.MF_CARDS.getCardLevel(card.id);
    const copies = cvGetCardCopies(card.id);
    const maxCopies = cvIsSingleCopyExclusive(card) ? 1 : (window.MF_CARDS.MAX_COPIES || 3);
    const srcBadge = cvGetCardSourceBadge(card);

    if (metaEl) {
      if (srcBadge) {
        metaEl.insertAdjacentHTML("beforeend", ` <span class="tag" style="background:#f3cf00; color:#111;">${srcBadge}</span>`);
      }
      if (lv > 0) {
        metaEl.insertAdjacentHTML("beforeend", ` <span class="tag" style="background:#18b88a; color:#fff;">所持 ${copies}/${maxCopies}枚</span>`);
      }
    }

    upBox.style.display = "block";
    if (lv <= 0) {
      upBox.innerHTML = `<div style="font-size:10.5px; color:var(--muted); text-align:center;">🔒 未所持カード（入手すると素材でLv.5まで強化できます）</div>`;
      return;
    }

    const leveled = window.MF_CARDS.getLeveledTacticCard(card.id) || card;
    const sumEl = document.getElementById("cdm-summary");
    if (sumEl && leveled.power) {
      sumEl.textContent = `${card.summary || ""}（現在Lv.${lv} 威力倍率 ${Math.round(leveled.power * 100)}%）`;
    }

    if (lv >= 5) {
      upBox.innerHTML = `
        <div style="font-size:11px; font-weight:900; color:#f3cf00; text-align:center;">
          ✨ MAX強化済み（Lv.5 / 5）｜ デッキ投入上限：${copies}枚
        </div>
      `;
      return;
    }

    const cost = cvGetCardUpgradeCost(card, lv);
    const canPay = Number(state.credits || 0) >= cost.credits && Number(state.cores || 0) >= cost.cores;
    upBox.innerHTML = `
      <div class="top-row" style="margin-bottom:5px;">
        <strong style="font-size:11.5px;">⬆️ カード強化（Lv.${lv} ▶ Lv.${lv + 1}）</strong>
        <span style="font-size:10px; color:var(--muted);">所持 ${copies}/${maxCopies}枚</span>
      </div>
      <div style="font-size:10.5px; margin-bottom:6px;">
        必要素材：🪙 <strong>${cost.credits.toLocaleString()}</strong>（所持 ${(state.credits || 0).toLocaleString()}） ／ 💠コア <strong>${cost.cores}</strong>（所持 ${state.cores || 0}）
      </div>
      <button class="${canPay ? "btn-accent2" : "btn-xs"}" style="width:100%; padding:8px; font-size:11.5px;" ${canPay ? "" : "disabled"} onclick="upgradeTacticCardLevel('${card.id}')">
        ${canPay ? `⬆️ Lv.${lv + 1} へ強化する` : "素材が不足しています"}
      </button>
    `;
  };

  // ---------- 🃏 デッキ編成：所持枚数上限の厳格化＆UI表示 ----------
  window.addTacticCard = function(tid) {
    cvEnsureCardCopies();
    const slot = window.MF_CARDS.ensureDeckSlots();
    if (slot.cards.length >= window.MF_CARDS.MAX_TACTIC_SIZE) {
      showToast("戦術枠は最大28枚（合計40枚）までです");
      return;
    }
    const ownedCopies = cvGetCardCopies(tid);
    const maxAllowed = Math.min(window.MF_CARDS.MAX_COPIES, ownedCopies);
    const curCnt = slot.cards.filter(id => id === tid).length;
    if (curCnt >= maxAllowed) {
      if (ownedCopies < window.MF_CARDS.MAX_COPIES) {
        showToast(`所持枚数（${ownedCopies}枚）を超えて編成できません（パックで同名カードを引くと最大3枚まで増えます）`);
      } else {
        showToast("同名カードは最大3枚までです");
      }
      return;
    }
    slot.cards.push(tid);
    state.tacticDeck = slot.cards;
    saveGame(); playSfx("tap"); renderDeckView();
  };

  window.autoFillDeck40 = function() {
    cvEnsureCardCopies();
    const pool = window.MF_CARDS.ensurePool();
    const slot = window.MF_CARDS.ensureDeckSlots();
    const rarScore = { SSR: 40, SR: 30, R: 20, N: 10 };
    const owned = Object.values(pool)
      .filter(c => cvGetCardCopies(c.id) > 0)
      .sort((a, b) => (rarScore[b.rarity] + window.MF_CARDS.getCardLevel(b.id) * 2) - (rarScore[a.rarity] + window.MF_CARDS.getCardLevel(a.id) * 2));

    const next = [];
    for (let copy = 1; copy <= window.MF_CARDS.MAX_COPIES; copy++) {
      for (const c of owned) {
        if (next.length >= window.MF_CARDS.MAX_TACTIC_SIZE) break;
        const maxC = Math.min(window.MF_CARDS.MAX_COPIES, cvGetCardCopies(c.id));
        if (copy <= maxC && next.filter(x => x === c.id).length < copy) {
          next.push(c.id);
        }
      }
      if (next.length >= window.MF_CARDS.MAX_TACTIC_SIZE) break;
    }
    slot.cards = next;
    state.tacticDeck = slot.cards;
    saveGame(); playSfx("gift"); renderDeckView();
    showToast(`✨『${slot.name}』を所持枚数内で合計 ${12 + next.length}枚に自動編成しました！`);
  };

  // デッキ画面：カードごとに「編成数 / 所持上限」と強化ヒントを正確表示
  const origRenderDeckView = window.renderDeckView;
  window.renderDeckView = function() {
    cvEnsureCardCopies();
    if (typeof origRenderDeckView === "function") origRenderDeckView.apply(this, arguments);

    const pool = window.MF_CARDS.ensurePool();
    const activeSlot = window.MF_CARDS.ensureDeckSlots();
    const rarOrd = { SSR: 0, SR: 1, R: 2, N: 3 };
    const ownedList = Object.values(pool)
      .filter(c => {
        if (cvGetCardCopies(c.id) <= 0) return false;
        if (deckElFilter !== "ALL" && c.element !== deckElFilter) return false;
        if (deckTypeFilter === "support") return c.type === "buff" || c.type === "heal";
        if (deckTypeFilter !== "ALL" && c.type !== deckTypeFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const inA = activeSlot.cards.includes(a.id) ? 0 : 1;
        const inB = activeSlot.cards.includes(b.id) ? 0 : 1;
        return (rarOrd[a.rarity] ?? 9) - (rarOrd[b.rarity] ?? 9) || inA - inB;
      });

    const poolEl = document.getElementById("deck-tactic-pool");
    if (!poolEl) return;
    if (ownedList.length === 0) {
      poolEl.innerHTML = `<div style="text-align:center; padding:14px; font-size:11.5px; color:var(--muted);">条件に合う所持カードがありません</div>`;
      return;
    }

    poolEl.innerHTML = `
      <div style="font-size:10px; color:var(--muted); margin-bottom:6px;">
        💡 カードをタップすると詳細確認＆素材での<strong>レベル強化（Lv.1〜5）</strong>ができます（編成できるのは所持枚数まで）
      </div>
      <div class="deck-card-grid">${ownedList.map(c => {
        const el = window.MF_DATA.ELEMENTS[c.element] || { icon: "✨", name: "煌" };
        const lv = window.MF_CARDS.getCardLevel(c.id);
        const copies = cvGetCardCopies(c.id);
        const maxAllowed = Math.min(window.MF_CARDS.MAX_COPIES, copies);
        const inDeck = activeSlot.cards.filter(id => id === c.id).length;
        const canAdd = activeSlot.cards.length < window.MF_CARDS.MAX_TACTIC_SIZE && inDeck < maxAllowed;
        const canRem = inDeck > 0;
        const typeLabel = { attack: "攻撃", break: "崩し", guard: "防御", buff: "戦術", heal: "回復" }[c.type] || "";

        return `
          <div class="deck-visual-card el-pat-${c.element} ${inDeck > 0 ? "in-deck" : ""}">
            <div class="dvc-top" onclick="openTacticCardDetail('${c.id}')">
              <span class="dvc-rar">${c.rarity} Lv.${lv}</span>
              <span class="tcg-cost">${c.cost}</span>
            </div>
            <div class="dvc-mid" onclick="openTacticCardDetail('${c.id}')">
              <div class="dvc-ico">${c.icon}</div>
              <div class="dvc-name">${escapeHtml(c.name)}</div>
              <div class="dvc-meta">${el.icon}${typeLabel} ｜ 所持${copies}枚</div>
              <div class="dvc-sum">${escapeHtml(c.summary)}</div>
            </div>
            <div class="dvc-ctrl">
              <button class="dvc-step-btn" ${canRem ? "" : "disabled"} onclick="removeTacticCardById('${c.id}')">－</button>
              <span class="dvc-count">${inDeck} / ${maxAllowed}</span>
              <button class="dvc-step-btn add" ${canAdd ? "" : "disabled"} onclick="addTacticCard('${c.id}')">＋</button>
            </div>
          </div>
        `;
      }).join("")}</div>
    `;
  };

  // ---------- 📚 図鑑＆収集率の完全修正（表示対象と分母を100%一致） ----------
  window.getOwnedCardCount = function() {
    const visible = cvGetDexVisibleCards();
    return visible.filter(c => window.MF_CARDS.getCardLevel(c.id) > 0).length;
  };

  window.getUnclaimedDexCount = function() {
    const owned = getOwnedCardCount();
    const claimed = state.claimedDexMilestones || [];
    return window.MF_CARDS.DEX_MILESTONES.filter(m => owned >= m.count && !claimed.includes(m.count)).length;
  };

  window.renderCardDexView = function() {
    renderTopBar();
    cvEnsureCardCopies();
    const all = cvGetDexVisibleCards();
    const ownedCnt = all.filter(c => window.MF_CARDS.getCardLevel(c.id) > 0).length;
    const claimed = state.claimedDexMilestones || [];
    const pct = Math.min(100, Math.round((ownedCnt / Math.max(1, all.length)) * 100));

    document.getElementById("dex-progress-bar").innerHTML = `
      <div class="top-row" style="margin-bottom:4px;">
        <strong>📚 カード収集率：${ownedCnt} / ${all.length}種（${pct}%）</strong>
        <button class="btn-xs btn-accent2" onclick="activeBannerId='card_pack'; switchView('gacha');">🃏 カードを引く</button>
      </div>
      <div class="gauge-bar"><div style="background:var(--accent); width:${pct}%;"></div></div>
      <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:7px;">
        ${window.MF_CARDS.DEX_MILESTONES.map(m => {
          const done = claimed.includes(m.count);
          const ready = ownedCnt >= m.count && !done;
          if (done) return `<span class="tag" style="background:#18b88a; color:#fff;">✓ ${m.count}種済</span>`;
          if (ready) return `<button class="btn-xs btn-accent2" onclick="claimDexMilestone(${m.count})">🎁 ${m.count}種達成 💎+${m.gems}</button>`;
          return `<span class="tag" style="opacity:0.65;">${m.count}種で💎+${m.gems}</span>`;
        }).join("")}
      </div>
    `;

    document.getElementById("dex-filter-tabs").innerHTML = ["ALL", "SSR", "SR", "R", "N"].map(r => `
      <button class="btn-xs ${dexRarityFilter === r ? "btn-primary" : ""}" onclick="dexRarityFilter='${r}'; playSfx('tap'); renderCardDexView();">${r === "ALL" ? "全レア" : r}</button>
    `).join("");

    const elBtns = [{ id: "ALL", label: "全属性" }, ...Object.values(window.MF_DATA?.ELEMENTS || {}).map(e => ({ id: e.id, label: e.icon }))];
    document.getElementById("dex-el-tabs").innerHTML = elBtns.map(b => `
      <button class="btn-xs ${dexElFilter === b.id ? "btn-accent2" : ""}" onclick="dexElFilter='${b.id}'; playSfx('tap'); renderCardDexView();">${b.label}</button>
    `).join("");

    const rarOrd = { SSR: 0, SR: 1, R: 2, N: 3 };
    const filtered = all
      .filter(c => (dexRarityFilter === "ALL" || c.rarity === dexRarityFilter) && (dexElFilter === "ALL" || c.element === dexElFilter))
      .sort((a, b) => (rarOrd[a.rarity] ?? 9) - (rarOrd[b.rarity] ?? 9));

    const gridEl = document.getElementById("dex-card-grid");
    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div class="card" style="grid-column:1 / -1; text-align:center; padding:16px; background:var(--surface-sub);">
          <div style="font-size:12px; font-weight:900; margin-bottom:8px;">該当するカードがありません</div>
          <button class="btn-xs btn-primary" onclick="resetDexFilters()">全条件リセットして表示</button>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = filtered.map(c => {
      const lv = window.MF_CARDS.getCardLevel(c.id);
      const owned = lv > 0;
      const copies = owned ? cvGetCardCopies(c.id) : 0;
      const el = (window.MF_DATA?.ELEMENTS?.[c.element]) || { icon: "✨", name: "煌" };
      const srcBadge = cvGetCardSourceBadge(c);
      if (!owned) {
        return `
          <div class="dex-card locked" onclick="openTacticCardDetail('${c.id}')">
            <div class="hc-top"><span class="tag">${c.rarity}</span><span>${el.icon} AP${c.cost}</span></div>
            <div style="font-size:26px; filter:grayscale(1) opacity(0.5); margin:5px 0;">${c.icon}</div>
            <div style="font-size:11px; font-weight:900;">🔒 ${escapeHtml(c.name)}</div>
            <div style="font-size:9px; color:var(--muted);">${srcBadge || "タップで性能確認"}</div>
          </div>
        `;
      }
      return `
        <div class="dex-card el-pat-${c.element}" onclick="openTacticCardDetail('${c.id}')">
          <div class="hc-top"><span class="hc-cost">${c.cost}</span><span class="hc-type-pill">${c.rarity} Lv.${lv} ×${copies}</span></div>
          <div style="font-size:26px; margin:4px 0;">${c.icon}</div>
          <div class="hc-title">${escapeHtml(c.name)}</div>
          <div style="font-size:9.5px; color:#f2f4ff; margin-top:2px;">${escapeHtml(c.summary)}</div>
        </div>
      `;
    }).join("");
  };

  // ---------- 🛰️ 戦術カードパックの重複処理を案A（1〜3枚で所持数増／4枚目〜クレスト変換）へ更新 ----------
  if (typeof window.goRollOneCard === "function" || typeof goRollOneCard === "function") {
    window.goRollOneCard = function(forceSrPlus = false) {
      if (typeof goEnsureState === "function") goEnsureState();
      cvEnsureCardCopies();

      const all = typeof window.goGetGachaCardPool === "function"
        ? window.goGetGachaCardPool()
        : Object.values(window.MF_CARDS.ensurePool());
      const byRar = {
        SSR: all.filter(c => c.rarity === "SSR"),
        SR:  all.filter(c => c.rarity === "SR"),
        R:   all.filter(c => c.rarity === "R"),
        N:   all.filter(c => c.rarity === "N")
      };

      const nextPity = (state.cardPity || 0) + 1;
      const ssrProb = typeof goGetCardSsrProb === "function" ? goGetCardSsrProb(nextPity) : 0.012;
      const r = Math.random();

      let rarity = "N";
      if (r < ssrProb) rarity = "SSR";
      else if (forceSrPlus || r < ssrProb + (typeof GO_CARD_RATES !== "undefined" ? GO_CARD_RATES.SR : 0.078)) rarity = "SR";
      else if (r < ssrProb + (typeof GO_CARD_RATES !== "undefined" ? GO_CARD_RATES.SR + GO_CARD_RATES.R : 0.538)) rarity = "R";
      else rarity = "N";

      if (rarity === "SSR") state.cardPity = 0;
      else state.cardPity = nextPity;

      const fallback = byRar.R[0] || byRar.SR[0] || byRar.N[0] || all[0];
      const arr = byRar[rarity];
      const card = (Array.isArray(arr) && arr.length > 0) ? arr[Math.floor(Math.random() * arr.length)] : fallback;

      state.ownedCards = state.ownedCards || {};
      state.cardCopies = state.cardCopies || {};
      const prevCopies = cvGetCardCopies(card.id);
      const maxCopies = window.MF_CARDS.MAX_COPIES || 3;

      let statusTag = "";
      let statusKind = "new";
      if (prevCopies === 0) {
        state.ownedCards[card.id] = 1;
        state.cardCopies[card.id] = 1;
        statusTag = "NEW! (1/3枚)";
        statusKind = "new";
      } else if (prevCopies < maxCopies) {
        state.cardCopies[card.id] = prevCopies + 1;
        statusTag = `所持 +1 (${prevCopies + 1}/3枚)`;
        statusKind = "levelup";
      } else {
        const overflow = (typeof GO_CARD_OVERFLOW_CRESTS !== "undefined" && GO_CARD_OVERFLOW_CRESTS)
          ? GO_CARD_OVERFLOW_CRESTS
          : { SSR: 30, SR: 10, R: 3, N: 1 };
        const cr = overflow[card.rarity] || 2;
        state.arcCrests = Number(state.arcCrests || 0) + cr;
        statusTag = `3枚超過 💠+${cr}`;
        statusKind = "crest";
      }

      return { kind: "card", rarity: card.rarity, item: card, isPickupHit: false, statusTag, statusKind };
    };
    // ローカル宣言の goRollOneCard からも呼ばれるようグローバル同期
    try { goRollOneCard = window.goRollOneCard; } catch (_) {}
  }

  // 起動時に一度だけ所持枚数移行＆誤排出カード回収を実行
  const boot = () => setTimeout(() => { try { cvEnsureCardCopies(); } catch (_) {} }, 180);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
