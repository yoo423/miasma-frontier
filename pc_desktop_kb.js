// =========================================================
// 🖥️ 完全PCゲーム仕様レイアウト（1024px以上限定・スマホDOM完全保護）＆ キーボード全対応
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
        { id: "camp",     ico: "🏭", label: "キャンプ",     key: "", lockFrom: "tb-lock-camp",          action: () => switchView("camp") },
        { id: "craft",    ico: "🔨", label: "クラフト",     key: "", lockFrom: "tb-lock-craft",         action: () => switchView("craft") },
        { id: "arena",    ico: "🏆", label: "対人アリーナ", key: "", lockFrom: "tb-lock-arena",         action: () => switchView("arena") },
        { id: "friends",  ico: "🤝", label: "フレンド",     key: "", lockFrom: "tb-lock-friends",       action: () => switchView("friends") },
        { id: "board",    ico: "💬", label: "交流掲示板",   key: "",                                    action: () => switchView("board") },
        { id: "mail",     ico: "🎁", label: "配布箱",       key: "", badgeFrom: "home-mail-badge",      action: () => switchView("mail") },
        { id: "bag",      ico: "🎒", label: "持ち物倉庫",   key: "",                                    action: () => switchView("bag") },
        { id: "feedback", ico: "💌", label: "意見箱",       key: "", badgeFrom: "tablet-feedback-badge", action: () => switchView("feedback") },
        { id: "terminal", ico: "⚙️", label: "端末設定",     key: "",                                    action: () => switchView("terminal") }
      ]
    }
  ];

  const HOME_TABLET_QUICK_ITEMS = [
    { id: "gacha",       ico: "🌠", label: "スカウト",   cls: "btn-primary",  action: () => switchView("gacha") },
    { id: "missions",    ico: "📋", label: "任務",       cls: "btn-accent2",  badgeFrom: "home-mission-badge", action: () => switchView("missions") },
    { id: "login_bonus", ico: "📅", label: "ログボ",     cls: "btn-accent2",  badgeFrom: "home-login-badge",   action: () => { if (typeof tabletGo === "function") tabletGo("login_bonus"); else if (typeof openLoginBonusModal === "function") openLoginBonusModal(); } },
    { id: "event",       ico: "🎪", label: "イベント",   cls: "btn-accent2",  action: () => switchView("event") },
    { id: "bonds",       ico: "💞", label: "絆・称号",   cls: "btn-primary",  action: () => switchView("bonds") },
    { id: "shop",        ico: "🏪", label: "ショップ",   cls: "btn-primary",  action: () => switchView("shop") },
    { id: "card_dex",    ico: "📚", label: "カード図鑑", cls: "",             badgeFrom: "home-dex-badge",     action: () => switchView("card_dex") },
    { id: "wiki",        ico: "📘", label: "攻略ガイド", cls: "",             action: () => switchView("wiki") },
    { id: "camp",        ico: "🏭", label: "キャンプ",   cls: "",             lockFrom: "tb-lock-camp",        action: () => switchView("camp") },
    { id: "craft",       ico: "🔨", label: "クラフト",   cls: "",             lockFrom: "tb-lock-craft",       action: () => switchView("craft") },
    { id: "mail",        ico: "🎁", label: "配布箱",     cls: "",             badgeFrom: "home-mail-badge",    action: () => switchView("mail") },
    { id: "bag",         ico: "🎒", label: "倉庫",       cls: "",             action: () => switchView("bag") }
  ];

  function isDesktopWidth() {
    return window.innerWidth >= 1024;
  }

  function isPcActiveNow() {
    const saved = localStorage.getItem(LS_KEY);
    const wantPc = saved === null ? true : saved === "1";
    return isDesktopWidth() && wantPc;
  }

  function isOverlayVisible(el) {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) <= 0.05) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function syncBlockingOverlayState() {
    const op = document.getElementById("opening-overlay");
    const ld = document.getElementById("loading-overlay");
    const blocking = isOverlayVisible(op) || isOverlayVisible(ld);
    document.body.classList.toggle("pc-overlay-active", blocking);
  }

  function observeBlockingOverlays() {
    ["opening-overlay", "loading-overlay"].forEach(id => {
      const el = document.getElementById(id);
      if (!el || el._pcOvObserved) return;
      el._pcOvObserved = true;
      const obs = new MutationObserver(() => syncBlockingOverlayState());
      obs.observe(el, { attributes: true, attributeFilter: ["class", "style"] });
    });

    if (typeof window.showLoadingScreen === "function" && !window.showLoadingScreen._pcOvHooked) {
      const orig = window.showLoadingScreen;
      window.showLoadingScreen = function() {
        document.body.classList.add("pc-overlay-active");
        const r = orig.apply(this, arguments);
        setTimeout(syncBlockingOverlayState, 40);
        return r;
      };
      window.showLoadingScreen._pcOvHooked = true;
    }

    syncBlockingOverlayState();
  }

  // ---------- 1. ホーム画面PC2カラム化（PC幅ONのときだけ実行・スマホ時は完全に元構造へ戻す） ----------
  let homeSyncing = false;

  function isOriginalRightHomeEl(el) {
    if (!el) return false;
    if (el.id === "home-event-banner" || el.id === "pc-home-tablet-panel") return true;
    if (el.classList.contains("home-play-row") || el.classList.contains("home-main-dock")) return true;
    if (el.querySelector && el.querySelector("#home-party-strip")) return true;
    return false;
  }

  function tagSecretaryCardElements(centerCol) {
    if (!centerCol) return;
    Array.from(centerCol.children).forEach(child => {
      const img = child.querySelector("img");
      if (!img) return;
      child.classList.add("pc-secretary-card");
      const artWrap = img.parentElement;
      if (artWrap && artWrap !== child) {
        artWrap.classList.add("pc-secretary-art-wrap");
        const row = artWrap.parentElement;
        if (row && row !== child) {
          row.classList.add("pc-secretary-main-row");
        }
      }
    });
  }

  // スマホ幅またはPCモードOFF時：PC用カラムを解体して #view-home 直下の元の順序へ完全復元
  function restoreHomeMobileDom() {
    if (homeSyncing) return;
    const home = document.getElementById("view-home");
    if (!home) return;
    const centerCol = home.querySelector(".pc-home-center-col");
    const rightCol = home.querySelector(".pc-home-right-col");
    if (!centerCol && !rightCol) return;

    homeSyncing = true;
    try {
      const heroStage = home.querySelector(".home-hero-stage");
      if (centerCol) {
        Array.from(centerCol.children).forEach(el => {
          el.classList.remove("pc-secretary-card");
          el.querySelectorAll(".pc-secretary-art-wrap, .pc-secretary-main-row").forEach(n => {
            n.classList.remove("pc-secretary-art-wrap", "pc-secretary-main-row");
          });
          if (heroStage) home.insertBefore(el, heroStage);
          else home.prepend(el);
        });
        centerCol.remove();
      }
      if (rightCol) {
        const tabPanel = rightCol.querySelector("#pc-home-tablet-panel");
        if (tabPanel) tabPanel.remove();
        Array.from(rightCol.children).forEach(el => home.appendChild(el));
        rightCol.remove();
      }
    } finally {
      homeSyncing = false;
    }
  }

  function ensureHomePcColumns() {
    if (!isPcActiveNow()) {
      restoreHomeMobileDom();
      return;
    }
    if (homeSyncing) return;
    const home = document.getElementById("view-home");
    if (!home) return;

    homeSyncing = true;
    try {
      let centerCol = home.querySelector(".pc-home-center-col");
      if (!centerCol) {
        centerCol = document.createElement("div");
        centerCol.className = "pc-home-center-col";
        home.prepend(centerCol);
      }

      let rightCol = home.querySelector(".pc-home-right-col");
      if (!rightCol) {
        rightCol = document.createElement("div");
        rightCol.className = "pc-home-right-col";
        home.appendChild(rightCol);
      }

      Array.from(home.children).forEach(el => {
        if (el.classList.contains("home-hero-stage")) return;
        if (el === centerCol || el === rightCol) return;
        if (isOriginalRightHomeEl(el)) {
          rightCol.appendChild(el);
        } else {
          centerCol.appendChild(el);
        }
      });

      let tabPanel = rightCol.querySelector("#pc-home-tablet-panel");
      if (!tabPanel) {
        tabPanel = document.createElement("div");
        tabPanel.id = "pc-home-tablet-panel";
        tabPanel.className = "card pc-home-tablet-panel";
        tabPanel.innerHTML = `
          <div class="top-row" style="margin-bottom:8px;">
            <strong style="font-size:12.5px;">📱 タブレット主要機能（クイックアクセス）</strong>
            <button class="btn-xs" onclick="openTabletMenu()">全機能を開く ▶</button>
          </div>
          <div class="pc-home-tablet-grid">
            ${HOME_TABLET_QUICK_ITEMS.map(it => `
              <button class="menu-btn ${it.cls}" data-pc-home-tb="${it.id}" type="button">
                <span class="menu-badge" data-pc-home-badge="${it.id}" style="display:none;">!</span>
                <span class="m-ico">${it.ico}</span>
                <span>${it.label}</span>
              </button>
            `).join("")}
          </div>
        `;
        tabPanel.querySelectorAll("[data-pc-home-tb]").forEach(btn => {
          const id = btn.getAttribute("data-pc-home-tb");
          const item = HOME_TABLET_QUICK_ITEMS.find(x => x.id === id);
          if (item) {
            btn.addEventListener("click", () => {
              if (typeof playSfx === "function") playSfx("tap");
              item.action();
            });
          }
        });
        rightCol.appendChild(tabPanel);
      } else if (rightCol.lastElementChild !== tabPanel) {
        rightCol.appendChild(tabPanel);
      }

      tagSecretaryCardElements(centerCol);
    } finally {
      homeSyncing = false;
    }
  }

  function observeHomeDynamicNodes() {
    const home = document.getElementById("view-home");
    if (!home || home._pcHomeObserved) return;
    home._pcHomeObserved = true;

    const obs = new MutationObserver(() => {
      if (isPcActiveNow()) ensureHomePcColumns();
    });
    obs.observe(home, { childList: true });

    [150, 450, 1100].forEach(ms => setTimeout(() => {
      if (isPcActiveNow()) ensureHomePcColumns();
    }, ms));
  }

  // ---------- 2. 左固定コマンドサイドバー生成＆切替ボタン ----------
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

  function resolveBadgeText(it) {
    if (it.lockFrom) {
      const srcLock = document.getElementById(it.lockFrom);
      if (srcLock && srcLock.style.display !== "none") return "🔒";
    }
    if (it.badgeFrom) {
      const src = document.getElementById(it.badgeFrom);
      if (src && src.style.display !== "none") return src.textContent.trim() || "!";
    }
    return "";
  }

  function syncPcNavState(forcedViewId) {
    const nav = document.getElementById("pc-side-nav");
    if (nav) {
      let activeId = forcedViewId || "";
      if (!activeId) {
        const activeView = document.querySelector(".view.active");
        if (activeView && activeView.id) activeId = activeView.id.replace(/^view-/, "");
      }
      if (activeId === "char_detail") activeId = "squad";

      nav.querySelectorAll(".pc-nav-btn").forEach(btn => {
        btn.classList.toggle("is-active", btn.getAttribute("data-pc-nav") === activeId);
      });

      NAV_SECTIONS.forEach(sec => {
        sec.items.forEach(it => {
          const badgeEl = nav.querySelector(`[data-pc-badge="${it.id}"]`);
          if (!badgeEl) return;
          const txt = resolveBadgeText(it);
          if (txt) { badgeEl.textContent = txt; badgeEl.style.display = "inline-flex"; }
          else badgeEl.style.display = "none";
        });
      });
    }

    const homePanel = document.getElementById("pc-home-tablet-panel");
    if (homePanel) {
      HOME_TABLET_QUICK_ITEMS.forEach(it => {
        const b = homePanel.querySelector(`[data-pc-home-badge="${it.id}"]`);
        if (!b) return;
        const txt = resolveBadgeText(it);
        if (txt) { b.textContent = txt; b.style.display = "inline-flex"; }
        else b.style.display = "none";
      });
    }
  }

  function applyPcDesktopMode() {
    const active = isPcActiveNow();
    document.body.classList.toggle("pc-desktop-mode", active);

    const tgl = document.getElementById("btn-pc-mode-toggle");
    if (tgl) {
      tgl.style.display = isDesktopWidth() ? "inline-flex" : "none";
      tgl.textContent = active ? "📱" : "🖥️";
      tgl.title = active ? "スマホ幅表示へ切り替え" : "PC大画面仕様へ切り替え";
    }

    if (active) ensureHomePcColumns();
    else restoreHomeMobileDom();

    syncBlockingOverlayState();
    syncPcNavState();
  }

  window._mfTogglePcDesktopMode = function() {
    const next = !document.body.classList.contains("pc-desktop-mode");
    localStorage.setItem(LS_KEY, next ? "1" : "0");
    applyPcDesktopMode();
    if (typeof playSfx === "function") playSfx("tap");
  };

  // ---------- 3. 攻略Wikiのキーボード入力完全対応 ----------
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

  window.addEventListener("keydown", (e) => {
    if (e.isComposing || wikiComposing) return;

    const activeEl = document.activeElement;
    const typing = isTyping(activeEl);
    const wikiActive = document.getElementById("view-wiki")?.classList.contains("active");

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

    const opOv = document.getElementById("opening-overlay");
    if (isOverlayVisible(opOv)) {
      if (e.key === "Enter" || e.key === " ") {
        const titleBox = document.getElementById("op-title-box");
        if (isOverlayVisible(titleBox) && typeof tapTitleToStart === "function") {
          tapTitleToStart();
          e.preventDefault();
        }
      }
      return;
    }

    if (e.key === "Escape") {
      if (closeTopmostModal()) { e.preventDefault(); return; }
    }

    const cineOv = document.getElementById("ef-cine-overlay");
    if (cineOv && cineOv.classList.contains("active")) {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        if (typeof closeEnhancementCinematic === "function") closeEnhancementCinematic();
        e.preventDefault();
        return;
      }
    }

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

    const charDetail = document.getElementById("view-char_detail");
    if (charDetail && charDetail.classList.contains("active")) {
      if (e.key === "ArrowLeft" && typeof cycleDetailChar === "function") { cycleDetailChar(-1); e.preventDefault(); return; }
      if (e.key === "ArrowRight" && typeof cycleDetailChar === "function") { cycleDetailChar(1); e.preventDefault(); return; }
    }

    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const k = e.key.toUpperCase();
      const map = { H: "home", S: "story", B: "battle", D: "deck", Q: "squad", G: "gacha", E: "endgame", W: "wiki" };
      if (map[k] && typeof switchView === "function") {
        switchView(map[k]);
        e.preventDefault();
      }
    }
  });

  if (typeof window.switchView === "function" && !window.switchView._pcDeskHooked) {
    const origSwitch = window.switchView;
    window.switchView = function(viewId) {
      const r = origSwitch.apply(this, arguments);
      setTimeout(() => {
        syncBlockingOverlayState();
        syncPcNavState(viewId);
        if (viewId === "home") {
          if (isPcActiveNow()) ensureHomePcColumns();
          else restoreHomeMobileDom();
        }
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
    mountPcSidebar();
    observeBlockingOverlays();
    observeHomeDynamicNodes();
    installWikiHooks();
    applyPcDesktopMode();
    setTimeout(() => {
      applyPcDesktopMode();
      enhanceWikiKeyboardAndLayout();
      syncPcNavState();
    }, 260);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
