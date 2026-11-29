// =========================================================
// 🎉 正式リリース記念・豪華プレゼント配布システム
//   ・全プレイヤー1回限り（自動お祝いモーダル＋未受取時の受取バナー付き）
// =========================================================
(function installOfficialReleaseGift() {
  const RELEASE_GIFT_ID = "official_release_20261130_grand_gift";

  const RELEASE_GIFT_REWARDS = {
    gems: 3200,
    tickets: 20,
    rainbowCores: 1,
    crests: 150,
    cores: 30,
    books: 100,
    gifts: 10,
    credits: 100000,
    reserveEn: 200,
    title: "🎉 正式リリース記念・第7小隊隊長",
    frameId: "festival",
    frameName: "🎉 祝祭ゴールド枠"
  };

  function isGiftClaimed() {
    if (typeof state === "undefined" || !state) return true;
    if (Array.isArray(state.claimedGifts)) return state.claimedGifts.includes(RELEASE_GIFT_ID);
    if (state.claimedGifts && typeof state.claimedGifts === "object") return !!state.claimedGifts[RELEASE_GIFT_ID];
    return false;
  }

  function markGiftClaimed() {
    if (Array.isArray(state.claimedGifts)) {
      if (!state.claimedGifts.includes(RELEASE_GIFT_ID)) state.claimedGifts.push(RELEASE_GIFT_ID);
    } else if (state.claimedGifts && typeof state.claimedGifts === "object") {
      state.claimedGifts[RELEASE_GIFT_ID] = true;
    } else {
      state.claimedGifts = [RELEASE_GIFT_ID];
    }
  }

  function claimOfficialReleaseGift() {
    if (typeof state === "undefined" || !state || isGiftClaimed()) return;
    const r = RELEASE_GIFT_REWARDS;

    markGiftClaimed();
    state.gems = Number(state.gems || 0) + r.gems;
    state.cardTickets = Number(state.cardTickets || 0) + r.tickets;
    state.rainbowCores = Number(state.rainbowCores || 0) + r.rainbowCores;
    state.arcCrests = Number(state.arcCrests || 0) + r.crests;
    state.cores = Number(state.cores || 0) + r.cores;
    state.expBooks = Number(state.expBooks || 0) + r.books;
    state.bondGifts = Number(state.bondGifts || 0) + r.gifts;
    state.credits = Number(state.credits || 0) + r.credits;
    state.reserveEn = Number(state.reserveEn || 0) + r.reserveEn;

    // 記念称号付与（両配列へ安全登録）
    state.unlockedTitles = Array.isArray(state.unlockedTitles) ? state.unlockedTitles : ["第7小隊・新任隊長"];
    if (!state.unlockedTitles.includes(r.title)) state.unlockedTitles.push(r.title);
    if (Array.isArray(state.titles) && !state.titles.includes(r.title)) state.titles.push(r.title);

    // 記念IDカードフレーム解放
    state.goals = state.goals || { claimedSteps: [], claimedReclaim: [], unlockedFrames: ["default"], activeFrame: "default" };
    if (!Array.isArray(state.goals.unlockedFrames)) state.goals.unlockedFrames = ["default"];
    if (!state.goals.unlockedFrames.includes(r.frameId)) state.goals.unlockedFrames.push(r.frameId);

    if (typeof saveGame === "function") saveGame();
    if (typeof playSfx === "function") playSfx("win");
    if (typeof renderTopBar === "function") renderTopBar();

    document.getElementById("modal-official-release-gift")?.classList.remove("active");
    document.getElementById("rg-home-claim-btn")?.remove();

    if (typeof showToast === "function") {
      showToast("🎉 正式リリース記念プレゼントをすべて受け取りました！（💎+3,200 / 🌈虹コア+1 ほか）");
    }
  }

  function openOfficialReleaseGiftModal() {
    if (typeof state === "undefined" || !state || isGiftClaimed()) return;
    const r = RELEASE_GIFT_REWARDS;

    let modal = document.getElementById("modal-official-release-gift");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-official-release-gift";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1800";
      modal.onclick = () => modal.classList.remove("active");
      document.body.appendChild(modal);
    }

    const itemsHtml = [
      ["💎 結晶石", `×${r.gems.toLocaleString()}（20連分！）`],
      ["🎟️ 戦術パック券", `×${r.tickets}`],
      ["🌈 虹の共鳴コア", `×${r.rainbowCores}`],
      ["💠 スター・クレスト", `×${r.crests}`],
      ["💠 元素コア / 📘 作戦記録", `×${r.cores} / ×${r.books}`],
      ["💐 アーク花のブーケ", `×${r.gifts}`],
      ["🪙 クレジット / ⚡ 予備EN", `${r.credits.toLocaleString()} / +${r.reserveEn}`],
      ["🏅 限定記念称号", r.title],
      ["🖼️ 限定IDカード枠", r.frameName]
    ].map(([k, v]) => `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:5px 8px; border-radius:8px; background:rgba(255,255,255,0.08); font-size:11px;">
        <span style="font-weight:800;">${k}</span>
        <strong style="color:#ffd13b; text-align:right;">${v}</strong>
      </div>
    `).join("");

    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:88dvh; overflow-y:auto; border:2px solid #ffd13b; background:linear-gradient(160deg, #1b1530, #231942 55%, #2f2318); color:#fff;">
        <div style="text-align:center; margin-bottom:10px;">
          <span class="tag" style="background:linear-gradient(135deg,#ffd13b,#ff9f1c); color:#111; font-weight:900; font-size:10.5px;">🎊 OFFICIAL RELEASE CELEBRATION 🎊</span>
          <h3 style="margin:7px 0 4px; font-size:17px; color:#ffd13b; text-shadow:0 2px 10px rgba(255,209,59,0.45);">
            『ミアズマ・フロンティア』<br>正式リリース記念プレゼント！
          </h3>
          <p style="margin:0; font-size:11px; color:#e2e8f0; line-height:1.5;">
            プレイしてくださったすべての指揮官のみなさまへ、<br>感謝を込めて豪華記念物資をお届けします！
          </p>
        </div>

        <div style="display:flex; flex-direction:column; gap:5px; margin-bottom:12px;">
          ${itemsHtml}
        </div>

        <button class="btn-accent2" style="width:100%; padding:12px; font-size:14px; font-weight:900; border:2px solid #fff3b0; box-shadow:0 4px 14px rgba(255,209,59,0.4);" onclick="claimOfficialReleaseGift()">
          🎁 豪華プレゼントを一括受取！
        </button>
        <button class="btn-xs" style="width:100%; margin-top:6px; opacity:0.8;" onclick="document.getElementById('modal-official-release-gift').classList.remove('active')">
          あとで受け取る
        </button>
      </div>
    `;
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("gift");
  }

  // 未受取の間だけホームにワンタップ受取ボタンを表示（誤って閉じても安心）
  function renderReleaseGiftButton() {
    if (typeof state === "undefined" || !state || isGiftClaimed()) {
      document.getElementById("rg-home-claim-btn")?.remove();
      return;
    }
    const stage = document.getElementById("cf-home-main-stage") || document.getElementById("view-home");
    if (!stage || document.getElementById("rg-home-claim-btn")) return;

    const btn = document.createElement("button");
    btn.id = "rg-home-claim-btn";
    btn.style.cssText = "width:100%; margin:4px 0 2px; padding:7px 10px; border-radius:10px; border:2px solid #ffd13b; background:linear-gradient(135deg,#ff4d79,#ff9f1c); color:#fff; font-weight:900; font-size:11.5px; cursor:pointer; box-shadow:0 3px 10px rgba(255,77,121,0.35);";
    btn.textContent = "🎁 正式リリース記念・豪華プレゼント（💎3,200＋🌈虹コア）を受け取る！";
    btn.onclick = (e) => {
      e.stopPropagation();
      openOfficialReleaseGiftModal();
    };
    stage.prepend(btn);
  }

  // IDカードフレーム一覧に『🎉 祝祭ゴールド枠』を登録
  if (typeof GS_CARD_FRAMES !== "undefined" && Array.isArray(GS_CARD_FRAMES)) {
    if (!GS_CARD_FRAMES.some(f => f.id === RELEASE_GIFT_REWARDS.frameId)) {
      GS_CARD_FRAMES.push({ id: RELEASE_GIFT_REWARDS.frameId, name: "祝祭ゴールド枠", icon: "🎉", border: "#ffd13b" });
    }
  }

  window.openOfficialReleaseGiftModal = openOfficialReleaseGiftModal;
  window.claimOfficialReleaseGift = claimOfficialReleaseGift;

  function boot() {
    setTimeout(() => {
      if (typeof state === "undefined" || !state) return;
      if (!isGiftClaimed()) {
        renderReleaseGiftButton();
        openOfficialReleaseGiftModal();
      }
    }, 650);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
