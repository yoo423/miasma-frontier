// =========================================================
// 🖥️ PC大画面モード切替 ＆ キーボード操作完全対応（Wiki強化版）
// =========================================================
(function initPcDesktopAndKeyboard() {
  const LS_KEY = "mf_pc_wide_mode_v1";

  function isDesktopViewport() {
    return window.innerWidth >= 960;
  }

  function applyPcWideMode() {
    const saved = localStorage.getItem(LS_KEY);
    const wantWide = saved === null ? true : saved === "1";
    const active = isDesktopViewport() && wantWide;
    document.body.classList.toggle("pc-wide-mode", active);
    updateWideToggleBtn(active);
  }

  function updateWideToggleBtn(isWide) {
    const btn = document.getElementById("mf-pc-wide-toggle");
    if (!btn) return;
    btn.style.display = isDesktopViewport() ? "flex" : "none";
    btn.textContent = isWide ? "📱 標準幅へ" : "🖥️ PC大画面";
    btn.title = "PC大画面レイアウトとコンパクト表示を切り替えます";
  }

  function mountPcWideToggle() {
    if (document.getElementById("mf-pc-wide-toggle")) return;
    const btn = document.createElement("button");
    btn.id = "mf-pc-wide-toggle";
    btn.className = "mf-pc-wide-toggle";
    btn.onclick = () => {
      const next = !document.body.classList.contains("pc-wide-mode");
      localStorage.setItem(LS_KEY, next ? "1" : "0");
      applyPcWideMode();
      if (typeof playSfx === "function") playSfx("tap");
    };
    document.body.appendChild(btn);
    applyPcWideMode();
  }

  // ---------- 📖 Wiki検索欄のIME変換・フォーカス消失を完全保護 ----------
  let wikiComposing = false;

  function patchWikiInputSafety() {
    const wikiView = document.getElementById("view-wiki");
    if (!wikiView) return;

    // Wiki上部にPC用キーボードガイドバーを自動表示（PC幅のみ表示）
    if (!wikiView.querySelector(".mf-wiki-kb-hint")) {
      const card = wikiView.querySelector(".card") || wikiView;
      const hint = document.createElement("div");
      hint.className = "mf-wiki-kb-hint";
      hint.innerHTML = `
        <span>⌨️ <strong>キーボード操作：</strong></span>
        <span><kbd>/</kbd> 検索入力</span>
        <span><kbd>←</kbd><kbd>→</kbd> / <kbd>1</kbd>〜<kbd>7</kbd> タブ切替</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> スクロール</span>
        <span><kbd>Esc</kbd> クリア</span>
      `;
      card.prepend(hint);
    }

    const inp = document.getElementById("wiki-search-input") || wikiView.querySelector("input[type='text'], input[type='search'], input:not([type])");
    if (!inp || inp._kbPatched) return;
    inp._kbPatched = true;

    inp.addEventListener("compositionstart", () => { wikiComposing = true; });
    inp.addEventListener("compositionend", () => {
      wikiComposing = false;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
    });

    // 再描画でフォーカスが外れた場合に即復元
    if (typeof window.renderWikiView === "function" && !window.renderWikiView._kbFocusHooked) {
      const origRenderWiki = window.renderWikiView;
      window.renderWikiView = function() {
        const activeEl = document.activeElement;
        const wasWikiInput = activeEl && (activeEl.id === "wiki-search-input" || activeEl.closest?.("#view-wiki"));
        const selStart = wasWikiInput ? activeEl.selectionStart : null;
        const selEnd = wasWikiInput ? activeEl.selectionEnd : null;

        const r = origRenderWiki.apply(this, arguments);
        setTimeout(() => {
          patchWikiInputSafety();
          if (wasWikiInput) {
            const fresh = document.getElementById("wiki-search-input") || document.querySelector("#view-wiki input");
            if (fresh) {
              fresh.focus({ preventScroll: true });
              if (selStart !== null && typeof fresh.setSelectionRange === "function") {
                try { fresh.setSelectionRange(selStart, selEnd); } catch (_) {}
              }
            }
          }
        }, 0);
        return r;
      };
      window.renderWikiView._kbFocusHooked = true;
    }
  }

  function getWikiTabButtons() {
    const wikiView = document.getElementById("view-wiki");
    if (!wikiView) return [];
    // タブボタン群を自動取得（戻るボタン・検索クリアを除外）
    const allBtns = Array.from(wikiView.querySelectorAll("button"));
    return allBtns.filter(b => {
      const oc = b.getAttribute("onclick") || "";
      return /wikiTab|setWikiTab|selectWikiTab|switchWikiTab|renderWiki/i.test(oc)
        && !/switchView|clear|reset/i.test(oc);
    });
  }

  function isTypingInField(el) {
    if (!el) return false;
    const tag = (el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function closeTopmostModal() {
    const openModals = Array.from(document.querySelectorAll(".modal-overlay.active"));
    if (openModals.length === 0) return false;
    openModals.sort((a, b) => (parseInt(getComputedStyle(b).zIndex) || 0) - (parseInt(getComputedStyle(a).zIndex) || 0));
    const top = openModals[0];
    const closeBtn = top.querySelector("button[onclick*='Close'], button[onclick*='close'], button[onclick*='remove']");
    if (closeBtn) closeBtn.click();
    else top.classList.remove("active");
    return true;
  }

  // ---------- ⌨️ グローバルキーボードハンドラ ----------
  window.addEventListener("keydown", (e) => {
    if (e.isComposing || wikiComposing) return;

    const activeEl = document.activeElement;
    const typing = isTypingInField(activeEl);
    const wikiActive = document.getElementById("view-wiki")?.classList.contains("active");

    // 入力欄にフォーカス中の処理（通常の文字入力は一切邪魔しない）
    if (typing) {
      if (e.key === "Escape") {
        if (activeEl.id === "wiki-search-input" && activeEl.value) {
          activeEl.value = "";
          activeEl.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          activeEl.blur();
        }
        e.preventDefault();
      } else if (e.key === "Enter" && activeEl.id === "wiki-search-input") {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
        activeEl.blur();
        e.preventDefault();
      }
      return;
    }

    // 1. Esc：最前面モーダルを閉じる
    if (e.key === "Escape") {
      if (closeTopmostModal()) {
        e.preventDefault();
        return;
      }
    }

    // 2. ガチャ演出中（1枚ずつ公開）：Space / Enter で次へ、S でスキップ
    const dropOv = document.getElementById("go-drop-overlay");
    if (dropOv && dropOv.classList.contains("active")) {
      if (e.key === " " || e.key === "Enter") {
        const nextStage = dropOv.querySelector(".go-single-enter, .go-promo-stage");
        if (nextStage) { nextStage.click(); e.preventDefault(); return; }
      }
      if (e.key === "Escape" || e.key.toLowerCase() === "s") {
        const skipBtn = dropOv.querySelector(".go-skip-btn");
        if (skipBtn) { skipBtn.click(); e.preventDefault(); return; }
      }
    }

    // 3. 絆エピソード閲覧中：Enter / Space / → で次へ、← で戻る
    const boModal = document.getElementById("modal-bo-episode");
    if (boModal && boModal.classList.contains("active")) {
      if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") {
        const nextBtn = boModal.querySelector("button[onclick*='boStepEpisode(1)'], button[onclick*='boFinishEpisode']");
        if (nextBtn && !nextBtn.disabled) { nextBtn.click(); e.preventDefault(); return; }
      }
      if (e.key === "ArrowLeft") {
        const prevBtn = boModal.querySelector("button[onclick*='boStepEpisode(-1)']");
        if (prevBtn && !prevBtn.disabled) { prevBtn.click(); e.preventDefault(); return; }
      }
    }

    // 4. Wiki画面の専用キーボード操作
    if (wikiActive && !document.querySelector(".modal-overlay.active")) {
      if (e.key === "/" || (e.ctrlKey && e.key.toLowerCase() === "k")) {
        const inp = document.getElementById("wiki-search-input") || document.querySelector("#view-wiki input");
        if (inp) {
          inp.focus();
          inp.select();
          e.preventDefault();
        }
        return;
      }
      const tabs = getWikiTabButtons();
      if (tabs.length > 0) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const curIdx = Math.max(0, tabs.findIndex(b => b.classList.contains("btn-primary") || b.classList.contains("selected") || b.classList.contains("active")));
          const nextIdx = (curIdx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          tabs[nextIdx].click();
          e.preventDefault();
          return;
        }
        if (/^[1-9]$/.test(e.key)) {
          const idx = Number(e.key) - 1;
          if (tabs[idx]) {
            tabs[idx].click();
            e.preventDefault();
            return;
          }
        }
      }
      return;
    }

    // 5. ストーリー閲覧中：Space / Enter で次へ
    const storyView = document.getElementById("view-story");
    if (storyView && storyView.classList.contains("active") && !document.querySelector(".modal-overlay.active")) {
      if (e.key === " " || e.key === "Enter") {
        const nextBtn = storyView.querySelector("button[onclick*='nextStory'], button[onclick*='advanceStory'], #story-next-btn");
        if (nextBtn && !nextBtn.disabled && nextBtn.offsetParent !== null) {
          nextBtn.click();
          e.preventDefault();
          return;
        }
      }
    }

    // 6. バトル中：1〜9 で手札カード選択
    const btlView = document.getElementById("view-battle");
    if (btlView && btlView.classList.contains("active") && !document.querySelector(".modal-overlay.active")) {
      if (/^[1-9]$/.test(e.key)) {
        const handCards = btlView.querySelectorAll("#btl-hand .hand-card:not(:disabled), #btl-hand button:not(:disabled)");
        const idx = Number(e.key) - 1;
        if (handCards[idx]) {
          handCards[idx].click();
          e.preventDefault();
        }
      }
    }
  });

  // 画面切替時にWikiキーボード安全パッチを再適用
  if (typeof window.switchView === "function" && !window.switchView._pcKbHooked) {
    const origSwitch = window.switchView;
    window.switchView = function(viewId) {
      const r = origSwitch.apply(this, arguments);
      if (viewId === "wiki") setTimeout(patchWikiInputSafety, 40);
      return r;
    };
    window.switchView._pcKbHooked = true;
  }

  window.addEventListener("resize", applyPcWideMode);
  const boot = () => {
    mountPcWideToggle();
    setTimeout(patchWikiInputSafety, 200);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
