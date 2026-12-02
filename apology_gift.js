// =========================================================
// 🎁 運営からのお詫び・補填アイテム配布システム（apology_gift.js）
//   ・未受取プレイヤーのホーム画面で自動表示（Shadow DOM製・フリーズなし）
//   ・state.claimedAdminGifts で二重受取を完全防止
//   ・今後の記念配布・お詫びでも先頭の GIFT_CONFIG を変えるだけで再利用可能
// =========================================================
(function installApologyGiftSystem() {
  if (window._mfApologyGiftLoaded) return;
  window._mfApologyGiftLoaded = true;

  // ▼ 配布内容・文言はここを書き換えるだけで調整できます
  const GIFT_CONFIG = {
    id: "apology_20261202_transfer_v1",
    badge: "運営からのお詫び配布",
    title: "データ引き継ぎ不具合のお詫び",
    message: [
      "このたびはデータ引き継ぎの不具合および各種調整により、ご不便・ご心配をおかけし誠に申し訳ございません。",
      "12文字の短縮クラウド引き継ぎへ刷新いたしましたので、端末設定よりぜひバックアップをご利用ください。",
      "お詫びとして以下のアイテムをお受け取りください。"
    ].join("\n"),
    rewards: {
      gems: 1600,         // 💎 結晶石
      cardTickets: 8,     // 🎟️ 戦術パック券
      credits: 30000      // 🪙 クレジット
    }
  };

  let modalShownOnce = false;
  let deferredThisSession = false;

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function isGiftClaimed() {
    try {
      if (typeof state === "undefined" || !state) return true;
      return !!(state.claimedAdminGifts && state.claimedAdminGifts[GIFT_CONFIG.id]);
    } catch (_) {
      return true;
    }
  }

  function isSafeToShowPopup() {
    if (typeof state === "undefined" || !state) return false;
    if (isGiftClaimed() || deferredThisSession || modalShownOnce) return false;

    // 拠点（ホーム画面）表示中のみ出す（バトル中・ストーリー中・ガチャ中は邪魔しない）
    const homeView = document.getElementById("view-home");
    if (homeView && !homeView.classList.contains("active")) return false;

    // 他に開いているモーダルや演出オーバーレイがあれば待機
    const activeOverlay = document.querySelector(".modal-overlay.active, .modal.active, #go-drop-overlay, #pvp-vs-intro-overlay");
    if (activeOverlay) return false;

    return true;
  }

  function ensureGiftHost() {
    let host = document.getElementById("mf-apology-gift-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "mf-apology-gift-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99995; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function claimGiftNow() {
    if (typeof state === "undefined" || !state) return false;
    state.claimedAdminGifts = state.claimedAdminGifts || {};
    if (state.claimedAdminGifts[GIFT_CONFIG.id]) {
      showToast?.("このお詫び配布はすでに受取済みです");
      return false;
    }

    const r = GIFT_CONFIG.rewards || {};
    if (r.gems > 0) state.gems = Number(state.gems || 0) + r.gems;
    if (r.cardTickets > 0) state.cardTickets = Number(state.cardTickets || 0) + r.cardTickets;
    if (r.credits > 0) state.credits = Number(state.credits || 0) + r.credits;
    if (r.expBooks > 0) state.expBooks = Number(state.expBooks || 0) + r.expBooks;
    if (r.cores > 0) state.cores = Number(state.cores || 0) + r.cores;
    if (r.arcCrests > 0) state.arcCrests = Number(state.arcCrests || 0) + r.arcCrests;

    state.claimedAdminGifts[GIFT_CONFIG.id] = {
      claimedAt: Date.now(),
      rewards: { ...r }
    };

    if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}
    if (typeof updateTabletBadge === "function") try { updateTabletBadge(); } catch (_) {}
    playSfx?.("gift");

    const parts = [];
    if (r.gems > 0) parts.push(`💎+${r.gems.toLocaleString()}`);
    if (r.cardTickets > 0) parts.push(`🎟️+${r.cardTickets}`);
    if (r.credits > 0) parts.push(`🪙+${r.credits.toLocaleString()}`);
    if (r.expBooks > 0) parts.push(`📘+${r.expBooks}`);
    if (r.cores > 0) parts.push(`💠コア+${r.cores}`);
    if (r.arcCrests > 0) parts.push(`💠クレスト+${r.arcCrests}`);

    showToast?.(`🎁 お詫び配布を受け取りました！（${parts.join(" ／ ")}）`);
    return true;
  }

  function openApologyGiftModal(forceOpen = false) {
    if (!forceOpen && isGiftClaimed()) return;
    modalShownOnce = true;

    const host = ensureGiftHost();
    const sr = host.shadowRoot;
    const claimed = isGiftClaimed();
    const r = GIFT_CONFIG.rewards || {};

    const rewardItems = [];
    if (r.gems > 0) rewardItems.push({ icon: "💎", name: "結晶石", amt: `×${r.gems.toLocaleString()}` });
    if (r.cardTickets > 0) rewardItems.push({ icon: "🎟️", name: "戦術パック券", amt: `×${r.cardTickets}` });
    if (r.credits > 0) rewardItems.push({ icon: "🪙", name: "クレジット", amt: `×${r.credits.toLocaleString()}` });
    if (r.expBooks > 0) rewardItems.push({ icon: "📘", name: "訓練記録", amt: `×${r.expBooks}` });
    if (r.cores > 0) rewardItems.push({ icon: "💠", name: "コア", amt: `×${r.cores}` });
    if (r.arcCrests > 0) rewardItems.push({ icon: "💠", name: "アーククレスト", amt: `×${r.arcCrests}` });

    sr.innerHTML = `
      <style>
        .ov {
          position: fixed; inset: 0; background: rgba(2, 6, 23, 0.80);
          display: flex; align-items: center; justify-content: center;
          padding: 14px; box-sizing: border-box; font-family: inherit;
        }
        .box {
          width: 100%; max-width: 410px; max-height: 86dvh; overflow-y: auto;
          background: #0f172a; color: #f8fafc; border: 2px solid #facc15;
          border-radius: 15px; padding: 15px; box-sizing: border-box;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.72); text-align: left;
        }
        .badge {
          display: inline-block; padding: 2px 10px; border-radius: 999px;
          background: linear-gradient(135deg, #f59e0b, #eab308); color: #111827;
          font-size: 10px; font-weight: 900; margin-bottom: 6px;
        }
        h3 { margin: 0 0 8px; font-size: 15.5px; color: #fde047; line-height: 1.35; }
        .msg {
          font-size: 11.5px; line-height: 1.6; color: #e2e8f0;
          white-space: pre-line; margin-bottom: 12px;
        }
        .grid {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px;
          margin-bottom: 13px;
        }
        .tile {
          background: #141b30; border: 1.5px solid #334155; border-radius: 10px;
          padding: 9px 4px; text-align: center;
        }
        .tile-icon { font-size: 22px; line-height: 1.2; }
        .tile-name { font-size: 9.5px; color: #cbd5e1; margin-top: 3px; font-weight: 800; }
        .tile-amt  { font-size: 13px; color: #fde047; font-weight: 900; margin-top: 2px; }
        .btn-row { display: flex; flex-direction: column; gap: 7px; }
        .btn-claim {
          width: 100%; padding: 11px; border-radius: 10px; border: 2px solid #34d399;
          background: linear-gradient(135deg, #10b981, #059669); color: #ffffff;
          font-size: 13.5px; font-weight: 900; cursor: pointer;
          box-shadow: 0 0 16px rgba(16, 185, 129, 0.45);
        }
        .btn-later {
          width: 100%; padding: 8px; border-radius: 9px; border: 1.5px solid #475569;
          background: #1e293b; color: #cbd5e1; font-size: 11.5px; font-weight: 900;
          cursor: pointer;
        }
      </style>
      <div class="ov" id="ag-ov">
        <div class="box" id="ag-box">
          <span class="badge">🎁 ${esc(GIFT_CONFIG.badge)}</span>
          <h3>${esc(GIFT_CONFIG.title)}</h3>
          <div class="msg">${esc(GIFT_CONFIG.message)}</div>

          <div class="grid">
            ${rewardItems.map(it => `
              <div class="tile">
                <div class="tile-icon">${it.icon}</div>
                <div class="tile-name">${esc(it.name)}</div>
                <div class="tile-amt">${esc(it.amt)}</div>
              </div>
            `).join("")}
          </div>

          <div class="btn-row">
            ${claimed
              ? `<button class="btn-later" id="ag-close">受取済み（閉じる）</button>`
              : `
                <button class="btn-claim" id="ag-claim">🎁 お詫びアイテムをすべて受け取る</button>
                <button class="btn-later" id="ag-later">あとで受け取る</button>
              `}
          </div>
        </div>
      </div>
    `;

    const close = () => { host.style.display = "none"; };

    sr.getElementById("ag-ov")?.addEventListener("click", (e) => {
      if (e.target.id === "ag-ov") { deferredThisSession = true; close(); }
    });
    sr.getElementById("ag-box")?.addEventListener("click", e => e.stopPropagation());
    sr.getElementById("ag-close")?.addEventListener("click", close);
    sr.getElementById("ag-later")?.addEventListener("click", () => {
      deferredThisSession = true;
      close();
    });
    sr.getElementById("ag-claim")?.addEventListener("click", () => {
      claimGiftNow();
      close();
    });

    host.style.display = "block";
    playSfx?.("switch");
  }

  function tryAutoShow() {
    if (isSafeToShowPopup()) {
      openApologyGiftModal(false);
    }
  }

  function install() {
    // ホーム画面へ戻ったタイミングでもチェック
    if (typeof window.switchView === "function" && !window.switchView._apologyGiftHooked) {
      const orig = window.switchView;
      window.switchView = function(viewName) {
        const r = orig.apply(this, arguments);
        if (viewName === "home") setTimeout(tryAutoShow, 450);
        return r;
      };
      window.switchView._apologyGiftHooked = true;
    }

    // 起動後、初期ロードが落ち着いたタイミングで自動チェック
    setTimeout(tryAutoShow, 1200);
    setTimeout(tryAutoShow, 2600);
  }

  window.openApologyGiftModal = () => openApologyGiftModal(true);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install);
  else install();
})();
