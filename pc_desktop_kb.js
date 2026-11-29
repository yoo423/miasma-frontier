// =========================================================
// 🖥️ 完全PCゲーム仕様レイアウト（左サイドバー・2カラム化）＆ キーボード全対応
// =========================================================
(function initPcDesktopEdition() {
  const LS_KEY = "mf_pc_desktop_mode_v2";

  const NAV_SECTIONS = [
    {
      title: "作戦・出撃",
      items: [
        { id: "home",    ico: "🏕️", label: "拠点ホーム",   key: "H", action: () => switchView("home") },
        { id: "story",   ico: "📖", label: "物語・開拓",   key: "S", action: () => switchView("story") },
        { id: "battle",  ico: "⚔️", label: "討伐・育成",   key: "B", action: () => switchView("battle") },
        { id: "endgame", ico: "🗼", label: "極限作戦",     key: "E", action: () => switchView("endgame") },
        { id: "event",   ico: "🎪", label: "限定イベント", key: "",  action: () => switchView("event") }
      ]
    },
    {
      title: "編成・招集",
      items: [
        { id: "deck",   ico: "🃏", label: "デッキ編成",   key: "D", action: () => switchView("deck") },
        { id: "squad",  ico: "🧑‍✈️", label: "隊員・強化", key: "Q", action: () => switchView("squad") },
        { id: "gacha",  ico: "🌠", label: "軌道スカウト", key: "G", action: () => switchView("gacha") },
        { id: "shop",   ico: "🏪", label: "補給ショップ", key: "",  action: () => switchView("shop") }
      ]
    },
    {
      title: "日課・図鑑・攻略",
      items: [
        { id: "missions",    ico: "📋", label: "任務",       key: "",  badgeFrom: "home-mission-badge",  action: () => switchView("missions") },
        { id: "login_bonus", ico: "📅", label: "ログボ",     key: "",  badgeFrom: "home-login-badge",    action: () => { if (typeof tabletGo === "function") tabletGo("login_bonus"); else if (typeof openLoginBonusModal === "function") openLoginBonusModal(); } },
        { id: "bonds",       ico: "💞", label: "絆・称号",   key: "",  action: () => switchView("bonds") },
        { id: "card_dex",    ico: "📚", label: "カード図鑑", key: "",  badgeFrom: "home-dex-badge",      action: () => switchView("card_dex") },
        { id: "bestiary",    ico: "📓", label: "調査ノート", key: "",  badgeFrom: "home-bestiary-badge", action: () => switchView("bestiary") },
        { id: "wiki",        ico: "📘", label: "攻略ガイド", key: "W", action: () => switchView("wiki") }
      ]
    },
    {
      title: "拠点・交流・設定",
      items: [
        { id: "camp",     ico: "🏭", label: "キャンプ",   key: "", lockFrom: "tb-lock-camp",    action: () => switchView("camp") },
        { id: "craft",    ico: "🔨", label: "クラフト",   key: "", lockFrom: "tb-lock-craft",   action: () => switchView("craft") },
        { id: "arena",    ico: "🏆", label: "対人アリーナ", key: "", lockFrom: "tb-lock-arena", action: () => switchView("arena") },
        { id: "friends",  ico: "🤝", label: "フレンド",   key: "", lockFrom: "tb-lock-friends", action: () => switchView("friends") },
        { id: "board",    ico: "💬", label: "交流掲示板", key: "", action: () => switchView("board") },
        { id: "mail",     ico: "🎁", label: "配布箱",     key: "", badgeFrom: "home-mail-badge", action: () => switchView("mail") },
        { id: "bag",      ico: "🎒", label: "持ち物倉庫", key: "", action: () => switchView("bag") },
        { id: "feedback", ico: "💌", label: "意見箱",     key: "", badgeFrom: "tablet-feedback-badge", action: () => switchView("feedback") },
        { id: "terminal", ico: "⚙️", label: "端末設定",   key: "", action: () => switchView("terminal") }
      ]
    }
  ];

  function isDesktopWidth() {
    return window.innerWidth >= 1024;
  }

  function isPcModeActive() {
    return document.body.classList.contains("pc-desktop-mode");
  }

  // ---------- 1. ホーム画面の右カラムDOM構築（スマホでは display:contents で透過） ----------
  function ensureHomePcColumns() {
    const home = document.getElementById("view-home");
    if (!home || home.querySelector(".pc-home-right-col")) return;

    const rightCol = document.createElement("div");
    rightCol.className = "pc-home-right-col";

    const children = Array.from(home.children);
    children.forEach(el => {
      if (!el.classList.contains("home-hero-stage")) {
        rightCol.appendChild(el);
      }
    });
    home.appendChild(rightCol);
  }

  // ---------- 2. 左固定コマンドサイドバー生成＆上部ヘッダーPC切替ボタン ----------
  function mountPcSidebar() {
    if (document.getElementById("pc-side-nav")) return;
    const shell = document.querySelector(".app-shell");
    if (!shell) return;

    const nav = document.createElement("aside");
    nav.id = "pc-side-nav";
    nav.className = "pc-side-nav";
    nav.innerHTML = `
      <div class="pc-nav-brand" onclick="switchView('home')">
        <div class="pc-nav-logo">MIASMA FRONTIER</div>
        <div class="pc-nav-sub">DESKTOP COMMAND CONSOLE</div>
      </div>
      <div class="pc-nav-scroll">
        ${NAV_SECTIONS.map(sec => `
          <div class="pc-nav-group">
            <div class="pc-nav-group-title">${sec.title}</div>
            ${sec.items.map(it => `
              <button class="pc-nav-btn" data-pc-nav="${it.id}" type="button">
                <span class="pc-nav-ico">${it.ico}</span>
                <span class="pc-nav-label">${it.label}</span>
                <span class="pc-nav-badge" data-pc-badge="${it.id}" style="display:none;">!</span>
                ${it.key ? `<kbd class="pc-nav-key">${it.key}</kbd>` : ""}
              </button>
            `).join("")}
          </div>
        `).join("")}
      </div>
      <div class="pc-nav-footer">
        <button class="btn-xs" style="width:100%; padding:7px;" onclick="window._mfTogglePcDesktopMode()">
          📱 スマホ幅へ切替
        </button>
      </div>
    `;

    nav.querySelectorAll(".pc-nav-btn").forEach(btn => {
      const id = btn.getAttribute("data-pc-nav");
      let item = null;
      for (const s of NAV_SECTIONS) {
        const f = s.items.find(x => x.id === id);
        if (f) { item = f; break; }
      }
      if (item) {
        btn.addEventListener("click", () => {
          if (typeof playSfx === "function") playSfx("tap");
          item.action();
        });
      }
    });

    shell.prepend(nav);

    // 上部ヘッダー右側にも「🖥️ PC / 📱 スマホ」切替ボタンを追加
    const topBtnGroup = document.querySelector(".top-bar .top-row > div:last-child");
    if (topBtnGroup && !document.getElementById("btn-pc-mode-toggle")) {
      const tgl = document.createElement("button");
      tgl.id = "btn-pc-mode-toggle";
      tgl.className = "btn-xs";
      tgl.title = "PC大画面とスマホ表示を切り替え";
      tgl.onclick = () => window._mfTogglePcDesktopMode();
      topBtnGroup.appendChild(tgl);
    }
  }

  function syncPcNavState(forcedViewId) {
    const nav = document.getElementById("pc-side-nav");
    if (!nav) return;

    let activeId = forcedViewId || "";
    if (!activeId) {
      const activeView = document.querySelector(".view.active");
      if (activeView && activeView.id) activeId = activeView.id.replace(/^view-/, "");
    }
    if (activeId === "char_detail") activeId = "squad";

    nav.querySelectorAll(".pc-nav-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.getAttribute("data-pc-nav") === activeId);
    });

    // 既存タブレットの通知バッジ・ロック表示を左サイドバーへ同期
    NAV_SECTIONS.forEach(sec => {
      sec.items.forEach(it => {
        const badgeEl = nav.querySelector(`[data-pc-badge="${it.id}"]`);
        if (!badgeEl) return;
        let showText = "";
        if (it.lockFrom) {
          const srcLock = document.getElementById(it.lockFrom);
          if (srcLock && srcLock.style.display !== "none") showText = "🔒";
        }
        if (!showText && it.badgeFrom) {
          const src = document.getElementById(it.badgeFrom);
          if (src && src.style.display !== "none") showText = src.textContent.trim() || "!";
        }
        if (showText) {
          badgeEl.textContent = showText;
          badgeEl.style.display = "inline-flex";
        } else {
          badgeEl.style.display = "none";
        }
      });
    });
  }

  function applyPcDesktopMode() {
    const saved = localStorage.getItem(LS_KEY);
    const wantPc = saved === null ? true : saved === "1";
    const active = isDesktopWidth() && wantPc;
    document.body.classList.toggle("pc-desktop-mode", active);

    const tgl = document.getElementById("btn-pc-mode-toggle");
    if (tgl) {
      tgl.style.display = isDesktopWidth() ? "inline-flex" : "none";
      tgl.textContent = active ? "📱" : "🖥️";
      tgl.title = active ? "スマホ幅表示へ切り替え" : "PC大画面仕様へ切り替え";
    }
    syncPcNavState();
  }

  window._mfTogglePcDesktopMode = function() {
    const next = !document.body.classList.contains("pc-desktop-mode");
    localStorage.setItem(LS_KEY, next ? "1" : "0");
    applyPcDesktopMode();
    if (typeof playSfx === "function") playSfx("tap");
  };

  // ---------- 3. 攻略Wikiのキーボード入力完全対応（IME保護＋専用ガイド＋タブ切替） ----------
  let wikiComposing = false;

  function enhanceWikiKeyboardAndLayout() {
    const wikiView = document.getElementById("view-wiki");
    if (!wikiView) return;
    const card = wikiView.querySelector(".card");
    if (!card) return;

    if (!card.querySelector(".pc-wiki-kb-bar")) {
      const bar = document.createElement("div");
      bar.className = "pc-wiki-kb-bar";
      bar.innerHTML = `
        <span>⌨️ <strong>Wikiキーボード操作：</strong></span>
        <span><kbd>/</kbd> 検索入力</span>
        <span><kbd>←</kbd><kbd>→</kbd> または <kbd>1</kbd>〜<kbd>7</kbd> カテゴリ切替</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> スクロール</span>
        <span><kbd>Esc</kbd> 検索クリア</span>
      `;
      const tabsEl = document.getElementById("wiki-tabs");
      if (tabsEl && tabsEl.parentNode) tabsEl.parentNode.insertBefore(bar, tabsEl);
      else card.appendChild(bar);
    }

    // Wiki検索入力欄のIME保護と再描画フォーカス復元
    const inp = document.getElementById("wiki-search-input") || wikiView.querySelector("input[type='text'], input[type='search'], input:not([type])");
    if (inp && !inp._pcKbBound) {
      inp._pcKbBound = true;
      inp.setAttribute("autocomplete", "off");
      inp.addEventListener("compositionstart", () => { wikiComposing = true; });
      inp.addEventListener("compositionend", () => {
        wikiComposing = false;
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
  }

  function installWikiHooks() {
    if (typeof window.renderWikiView === "function" && !window.renderWikiView._pcWikiHooked) {
      const orig = window.renderWikiView;
      window.renderWikiView = function() {
        const active = document.activeElement;
        const wasWikiInp = active && (active.id === "wiki-search-input" || active.closest?.("#view-wiki"));
        const sStart = wasWikiInp ? active.selectionStart : null;
        const sEnd = wasWikiInp ? active.selectionEnd : null;

        const r = orig.apply(this, arguments);
        setTimeout(() => {
          enhanceWikiKeyboardAndLayout();
          if (wasWikiInp) {
            const fresh = document.getElementById("wiki-search-input") || document.querySelector("#view-wiki input");
            if (fresh) {
              fresh.focus({ preventScroll: true });
              if (sStart !== null && typeof fresh.setSelectionRange === "function") {
                try { fresh.setSelectionRange(sStart, sEnd); } catch (_) {}
              }
            }
          }
        }, 0);
        return r;
      };
      window.renderWikiView._pcWikiHooked = true;
    }
  }

  function getWikiTabBtns() {
    const tabsWrap = document.getElementById("wiki-tabs");
    if (tabsWrap) return Array.from(tabsWrap.querySelectorAll("button"));
    const wikiView = document.getElementById("view-wiki");
    if (!wikiView) return [];
    return Array.from(wikiView.querySelectorAll("button")).filter(b => {
      const oc = b.getAttribute("onclick") || "";
      return /wiki/i.test(oc) && !/switchView|clear|reset/i.test(oc);
    });
  }

  function isTyping(el) {
    if (!el) return false;
    const t = (el.tagName || "").toUpperCase();
    return t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || el.isContentEditable;
  }

  function closeTopmostModal() {
    const modals = Array.from(document.querySelectorAll(".modal-overlay.active"));
    if (modals.length === 0) return false;
    modals.sort((a, b) => (parseInt(getComputedStyle(b).zIndex) || 0) - (parseInt(getComputedStyle(a).zIndex) || 0));
    const top = modals[0];
    const btn = top.querySelector("button[onclick*='Close'], button[onclick*='close'], button[onclick*='remove']");
    if (btn) btn.click();
    else top.classList.remove("active");
    return true;
  }

  // ---------- 4. グローバルキーボード操作 ----------
  window.addEventListener("keydown", (e) => {
    if (e.isComposing || wikiComposing) return;

    const activeEl = document.activeElement;
    const typing = isTyping(activeEl);
    const wikiActive = document.getElementById("view-wiki")?.classList.contains("active");

    // 入力欄（Wiki検索・部屋番号・フレンドコード等）への入力中
    if (typing) {
      if (e.key === "Escape") {
        if (wikiActive && activeEl.value) {
          activeEl.value = "";
          activeEl.dispatchEvent(new Event("input", { bubbles: true }));
        } else {
          activeEl.blur();
        }
        e.preventDefault();
      } else if (e.key === "Enter" && wikiActive) {
        activeEl.dispatchEvent(new Event("input", { bubbles: true }));
        activeEl.blur();
        e.preventDefault();
      }
      return;
    }

    // 0. オープニング画面（Enter/Spaceでスタート）
    const opOv = document.getElementById("opening-overlay");
    if (opOv && getComputedStyle(opOv).display !== "none" && opOv.offsetParent !== null) {
      if (e.key === "Enter" || e.key === " ") {
        const titleBox = document.getElementById("op-title-box");
        if (titleBox && getComputedStyle(titleBox).display !== "none" && typeof tapTitleToStart === "function") {
          tapTitleToStart();
          e.preventDefault();
        }
      }
      return;
    }

    // 1. Esc：最前面モーダルを閉じる
    if (e.key === "Escape") {
      if (closeTopmostModal()) { e.preventDefault(); return; }
    }

    // 2. 強化カットイン演出中：Enter / Space で閉じる
    const cineOv = document.getElementById("ef-cine-overlay");
    if (cineOv && cineOv.classList.contains("active")) {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        if (typeof closeEnhancementCinematic === "function") closeEnhancementCinematic();
        e.preventDefault();
        return;
      }
    }

    // 3. ガチャ演出中：Enter / Space で1枚ずつ次へ、S でスキップ
    const dropOv = document.getElementById("go-drop-overlay");
    if (dropOv && dropOv.classList.contains("active")) {
      if (e.key === "Enter" || e.key === " ") {
        const target = dropOv.querySelector(".go-single-enter, .go-promo-stage");
        if (target) { target.click(); e.preventDefault(); return; }
      }
      if (e.key.toLowerCase() === "s" || e.key === "Escape") {
        const skip = dropOv.querySelector(".go-skip-btn");
        if (skip) { skip.click(); e.preventDefault(); return; }
      }
      return;
    }

    // 4. 絆エピソードモーダル中
    const boModal = document.getElementById("modal-bo-episode");
    if (boModal && boModal.classList.contains("active")) {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        const nxt = boModal.querySelector("button[onclick*='boStepEpisode(1)'], button[onclick*='boFinishEpisode']");
        if (nxt && !nxt.disabled) { nxt.click(); e.preventDefault(); return; }
      }
      if (e.key === "ArrowLeft") {
        const prv = boModal.querySelector("button[onclick*='boStepEpisode(-1)']");
        if (prv && !prv.disabled) { prv.click(); e.preventDefault(); return; }
      }
      return;
    }

    if (document.querySelector(".modal-overlay.active")) return;

    // 5. 攻略Wiki画面の専用キー操作
    if (wikiActive) {
      if (e.key === "/" || (e.ctrlKey && e.key.toLowerCase() === "k")) {
        const inp = document.getElementById("wiki-search-input") || document.querySelector("#view-wiki input");
        if (inp) { inp.focus(); inp.select(); e.preventDefault(); }
        return;
      }
      const tabs = getWikiTabBtns();
      if (tabs.length > 0) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const cur = Math.max(0, tabs.findIndex(b => b.classList.contains("selected") || b.classList.contains("btn-primary") || b.classList.contains("active")));
          const next = (cur + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          tabs[next].click();
          e.preventDefault();
          return;
        }
        if (/^[1-9]$/.test(e.key)) {
          const t = tabs[Number(e.key) - 1];
          if (t) { t.click(); e.preventDefault(); return; }
        }
      }
    }

    // 6. メインストーリー / イベント物語の会話送り（Enter / Space）
    const storyNovel = document.getElementById("story-novel-panel");
    if (storyNovel && getComputedStyle(storyNovel).display !== "none") {
      if (e.key === "Enter" || e.key === " ") {
        const nxt = document.getElementById("btn-novel-next");
        if (nxt && getComputedStyle(nxt).display !== "none" && !nxt.disabled) {
          nxt.click(); e.preventDefault(); return;
        }
      }
    }
    const evNovel = document.getElementById("ev-novel-panel");
    if (evNovel && getComputedStyle(evNovel).display !== "none") {
      if (e.key === "Enter" || e.key === " ") {
        if (typeof advanceEventNovel === "function") { advanceEventNovel(); e.preventDefault(); return; }
      }
    }

    // 7. バトル中：1〜9で手札選択、Enterでチェイン発動、Backspaceでやり直し
    const btlArena = document.getElementById("btl-arena-panel");
    if (btlArena && getComputedStyle(btlArena).display !== "none") {
      if (/^[1-9]$/.test(e.key)) {
        const cards = btlArena.querySelectorAll("#btl-hand-tray > button:not(:disabled), #btl-hand-tray .hand-card:not(:disabled)");
        const target = cards[Number(e.key) - 1];
        if (target) { target.click(); e.preventDefault(); return; }
      }
      if (e.key === "Enter") {
        const execBtn = document.getElementById("btn-btl-exec");
        if (execBtn && !execBtn.disabled) { execBtn.click(); e.preventDefault(); return; }
      }
      if (e.key === "Backspace") {
        if (typeof clearQueueCards === "function") { clearQueueCards(); e.preventDefault(); return; }
      }
      return;
    }

    // 8. 隊員詳細画面：← / → で前後の隊員へ切替
    const charDetail = document.getElementById("view-char_detail");
    if (charDetail && charDetail.classList.contains("active")) {
      if (e.key === "ArrowLeft" && typeof cycleDetailChar === "function") { cycleDetailChar(-1); e.preventDefault(); return; }
      if (e.key === "ArrowRight" && typeof cycleDetailChar === "function") { cycleDetailChar(1); e.preventDefault(); return; }
    }

    // 9. PCグローバル画面移動ショートカット（Ctrl/Altなし単押し）
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = e.key.toUpperCase();
      const map = { H: "home", S: "story", B: "battle", D: "deck", Q: "squad", G: "gacha", E: "endgame", W: "wiki" };
      if (map[k] && typeof switchView === "function") {
        switchView(map[k]);
        e.preventDefault();
      }
    }
  });

  // ---------- 5. 既存関数フック（画面切替・バッジ更新に同期） ----------
  if (typeof window.switchView === "function" && !window.switchView._pcDeskHooked) {
    const origSwitch = window.switchView;
    window.switchView = function(viewId) {
      const r = origSwitch.apply(this, arguments);
      setTimeout(() => {
        syncPcNavState(viewId);
        if (viewId === "wiki") enhanceWikiKeyboardAndLayout();
      }, 20);
      return r;
    };
    window.switchView._pcDeskHooked = true;
  }

  if (typeof window.updateTabletBadge === "function" && !window.updateTabletBadge._pcDeskHooked) {
    const origBadge = window.updateTabletBadge;
    window.updateTabletBadge = function() {
      const r = origBadge.apply(this, arguments);
      setTimeout(() => syncPcNavState(), 30);
      return r;
    };
    window.updateTabletBadge._pcDeskHooked = true;
  }

  window.addEventListener("resize", applyPcDesktopMode);

  const boot = () => {
    ensureHomePcColumns();
    mountPcSidebar();
    installWikiHooks();
    applyPcDesktopMode();
    setTimeout(() => {
      enhanceWikiKeyboardAndLayout();
      syncPcNavState();
    }, 260);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
    
