// =========================================================
// 🌌 超越育成・上位帯素材サプライ拡張（endgame_supply_boost.js・厳しめ調整版）
//   1. ★★極限 / ★★★災厄 / ★★★★終焉 討伐に超越素材ボーナスを追加
//      （無限タワー＆アビス到達度で最大 ×4.5 まで自動スケール）
//   2. 1日1回「🌌 超越・開拓補給」（タワー＆アビス連動デイリー支給）
//   3. 前線派遣へ上位2コース（推奨Lv.120 / Lv.160・🌈虹コア獲得）を追加
// =========================================================
(function installEndgameSupplyBoost() {
  if (window._mfEndgameSupplyBoostLoaded) return;
  window._mfEndgameSupplyBoostLoaded = true;

  function getTodayJst() {
    return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }

  function getTowerFloorSafe() {
    if (typeof state === "undefined" || !state) return 0;
    return Math.max(
      Number(state.endgame?.towerClearedFloor || 0),
      Number(state.endgame?.towerMaxFloor || 0),
      Number(state.towerClearedFloor || 0),
      Number(state.towerMaxFloor || 0)
    );
  }

  function getAbyssWaveSafe() {
    if (typeof state === "undefined" || !state) return 0;
    return Math.max(
      Number(state.endgameInf?.abyssBestWave || 0),
      Number(state.abyssBestWave || 0)
    );
  }

  function getMaxCharLvSafe() {
    if (typeof state === "undefined" || !state) return 1;
    const vals = [
      ...Object.values(state.charLevels || {}),
      ...Object.values(state.uncapped?.charLevels || {})
    ].map(v => Number(v || 1));
    return vals.length ? Math.max(...vals) : 1;
  }

  // 無限タワー＆アビス連動の進行度倍率（基本1.0倍〜最大4.5倍／塔200F＋アビス86＝約3.77倍）
  function calcEndgameProgressMult() {
    const tower = getTowerFloorSafe();
    const abyss = getAbyssWaveSafe();
    const towerBonus = Math.min(1.75, tower / 150);
    const abyssBonus = Math.min(1.75, abyss / 60);
    return +(1.0 + towerBonus + abyssBonus).toFixed(2);
  }

  function isTranscendSupplyUnlocked() {
    if (typeof state === "undefined" || !state) return false;
    if (getMaxCharLvSafe() >= 100) return true;
    if (getTowerFloorSafe() >= 30) return true;
    if (Number(state.achStats?.tier3Clears || 0) > 0 || Number(state.achStats?.tier4Clears || 0) > 0) return true;
    return false;
  }

  // =========================================================
  // 1. ⚔️ ★★極限 / ★★★災厄 / ★★★★終焉 討伐時の超越素材ドロップ
  // =========================================================
  const TIER_BASE_SUPPLY = {
    2: { label: "★★極限",   books: 140,  cores: 28,  crests: 20,  credits: 100000, rainbowRate: 0.00 },
    3: { label: "★★★災厄",  books: 420,  cores: 84,  crests: 60,  credits: 300000, rainbowRate: 0.08 },
    4: { label: "★★★★終焉", books: 1050, cores: 210, crests: 150, credits: 780000, rainbowRate: 0.22 }
  };

  function installHuntSupplyHook() {
    if (typeof window.finishBattle !== "function" || window.finishBattle._esbHooked) return;
    const origFinish = window.finishBattle;

    const wrapped = function(isWin) {
      const snap = (isWin && typeof btl !== "undefined" && btl && !btl.finished)
        ? {
            tierId: Number(btl.tierId || 0),
            isManual: !btl.usedAuto,
            isHunt: !!(btl.ctx?.isTieredHunt || !btl.ctx)
          }
        : null;

      const res = origFinish.apply(this, arguments);

      if (snap && snap.isHunt && snap.tierId >= 2 && typeof state !== "undefined" && state) {
        const base = TIER_BASE_SUPPLY[snap.tierId] || TIER_BASE_SUPPLY[2];
        const progMult = calcEndgameProgressMult();
        const manualMult = snap.isManual ? 1.15 : 1.0;
        const mult = progMult * manualMult;

        const addBooks = Math.round(base.books * mult);
        const addCores = Math.round(base.cores * mult);
        const addCrests = Math.round(base.crests * mult);
        const addCredits = Math.round(base.credits * mult);
        const gotRainbow = (base.rainbowRate > 0 && Math.random() < (snap.isManual ? base.rainbowRate : base.rainbowRate * 0.4)) ? 1 : 0;

        state.expBooks = Number(state.expBooks || 0) + addBooks;
        state.cores = Number(state.cores || 0) + addCores;
        state.arcCrests = Number(state.arcCrests || 0) + addCrests;
        state.credits = Number(state.credits || 0) + addCredits;
        if (gotRainbow > 0) state.rainbowCores = Number(state.rainbowCores || 0) + gotRainbow;

        if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
        if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}

        const body = document.getElementById("btl-result-modal-body");
        if (body && !body.querySelector("#esb-hunt-bonus")) {
          const box = document.createElement("div");
          box.id = "esb-hunt-bonus";
          box.style.cssText = "background:linear-gradient(135deg, rgba(139,70,232,0.20), rgba(0,229,255,0.14)); border:1.5px solid #c77dff; border-radius:10px; padding:7px 9px; font-size:10.5px; font-weight:900; margin-top:7px; text-align:left; line-height:1.55;";
          box.innerHTML = `
            <div style="color:#e9d5ff; margin-bottom:2px;">
              🌌 ${base.label} 超越素材ボーナス（塔＆アビス倍率 ×${progMult.toFixed(2)}${snap.isManual ? "・手動×1.15" : ""}）
            </div>
            <div style="color:#f8fafc;">
              📘記録 +${addBooks.toLocaleString()} ／ 💠コア +${addCores.toLocaleString()} ／ 💠クレスト +${addCrests.toLocaleString()}<br>
              🪙クレジット +${addCredits.toLocaleString()}${gotRainbow ? ` ／ <span style="color:#ffd13b;">🌈虹コア +${gotRainbow}!!</span>` : ""}
            </div>
          `;
          const exitBtn = body.querySelector("button");
          if (exitBtn) body.insertBefore(box, exitBtn);
          else body.appendChild(box);
        }
      }
      return res;
    };

    wrapped._esbHooked = true;
    window.finishBattle = wrapped;
    try { finishBattle = wrapped; } catch (_) {}
  }

  // =========================================================
  // 2. 🎁 1日1回「🌌 超越・開拓補給」（タワー＆アビス連動デイリー）
  // =========================================================
  function calcDailySupplyReward() {
    const mult = calcEndgameProgressMult();
    const tower = getTowerFloorSafe();
    const abyss = getAbyssWaveSafe();
    const rainbow = (tower >= 150 || abyss >= 60) ? 1 : 0;
    return {
      mult,
      books: Math.round(550 * mult),
      cores: Math.round(110 * mult),
      crests: Math.round(80 * mult),
      credits: Math.round(420000 * mult),
      rainbow
    };
  }

  function claimDailyTranscendSupply() {
    if (typeof state === "undefined" || !state) return;
    if (!isTranscendSupplyUnlocked()) {
      showToast?.("🔒 隊員Lv.100到達 または 無限タワー30F踏破で解放されます");
      return;
    }
    const today = getTodayJst();
    if (state.transcendDailySupplyDate === today) {
      showToast?.("本日の超越・開拓補給はすでに受取済みです");
      return;
    }

    const r = calcDailySupplyReward();
    state.transcendDailySupplyDate = today;
    state.expBooks = Number(state.expBooks || 0) + r.books;
    state.cores = Number(state.cores || 0) + r.cores;
    state.arcCrests = Number(state.arcCrests || 0) + r.crests;
    state.credits = Number(state.credits || 0) + r.credits;
    if (r.rainbow > 0) state.rainbowCores = Number(state.rainbowCores || 0) + r.rainbow;

    if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
    if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}
    if (typeof playSfx === "function") playSfx("gift");

    showToast?.(
      `🌌 超越デイリー補給を受取！（×${r.mult.toFixed(2)}）📘+${r.books.toLocaleString()} / 💠コア+${r.cores.toLocaleString()} / 💠クレスト+${r.crests.toLocaleString()} / 🪙+${r.credits.toLocaleString()}${r.rainbow ? ` / 🌈虹コア+${r.rainbow}` : ""}`
    );
    renderDailySupplyBanners();
  }

  function renderDailySupplyBanners() {
    if (typeof state === "undefined" || !state) return;
    if (!isTranscendSupplyUnlocked()) return;

    const today = getTodayJst();
    const claimed = state.transcendDailySupplyDate === today;
    const r = calcDailySupplyReward();
    const tower = getTowerFloorSafe();
    const abyss = getAbyssWaveSafe();

    const targets = [
      { hostId: "btl-select-panel", barId: "esb-daily-battle" },
      { hostId: "view-home",        barId: "esb-daily-home" }
    ];

    targets.forEach(({ hostId, barId }) => {
      const host = document.getElementById(hostId);
      if (!host) return;
      let bar = document.getElementById(barId);
      if (!bar) {
        bar = document.createElement("div");
        bar.id = barId;
        const rhBar = host.querySelector(".rh-entry-bar");
        if (rhBar && rhBar.parentNode === host) {
          host.insertBefore(bar, rhBar.nextSibling);
        } else {
          host.prepend(bar);
        }
      }
      bar.style.cssText = `display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; margin:0 0 8px; border-radius:10px; border:1.5px solid ${claimed ? "var(--border)" : "#c77dff"}; background:${claimed ? "var(--surface-sub)" : "linear-gradient(135deg, rgba(139,70,232,0.18), rgba(0,229,255,0.10))"}; text-align:left;`;
      bar.innerHTML = `
        <div style="min-width:0; flex:1;">
          <div style="font-size:11px; font-weight:900; color:${claimed ? "var(--ink)" : "#e9d5ff"};">
            🌌 超越デイリー補給（塔${tower}F・アビスW${abyss} ▶ ×${r.mult.toFixed(2)}）
          </div>
          <div style="font-size:9.5px; color:var(--muted); margin-top:1px;">
            📘${r.books.toLocaleString()} ／ 💠コア${r.cores.toLocaleString()} ／ 💠クレスト${r.crests.toLocaleString()} ／ 🪙${(r.credits / 10000).toFixed(0)}万${r.rainbow ? ` ／ 🌈虹コア+${r.rainbow}` : ""}
          </div>
        </div>
        ${claimed
          ? `<span class="tag" style="background:#64748b; color:#fff; flex-shrink:0; font-size:9.5px; font-weight:900;">本日受取済 ✓</span>`
          : `<button class="btn-xs btn-accent2" style="flex-shrink:0; padding:6px 10px; font-weight:900;" onclick="esbClaimDailySupply()">🎁 受取る</button>`}
      `;
    });
  }

  // =========================================================
  // 3. 🚁 前線派遣の上位2コース追加（推奨Lv.120 / Lv.160・🌈虹コア付）
  // =========================================================
  function installHighTierDispatchCourses() {
    try {
      if (typeof RH_DISPATCH_COURSES === "undefined" || !Array.isArray(RH_DISPATCH_COURSES)) return;

      const extraCourses = [
        {
          id: "transcend_mine",
          icon: "🌌",
          name: "超越領域・星晶採掘（📘420・💠85）",
          hours: 12,
          recLv: 120,
          gems: 30,
          tk: 3,
          credits: 320000,
          books: 420,
          cores: 85,
          gifts: 2,
          crests: 60,
          rainbow: 0
        },
        {
          id: "abyss_expedition",
          icon: "☄️",
          name: "アビス深淵・極限遠征（🌈虹コア+1）",
          hours: 24,
          recLv: 160,
          gems: 55,
          tk: 6,
          credits: 850000,
          books: 1100,
          cores: 220,
          gifts: 5,
          crests: 160,
          rainbow: 1
        }
      ];

      extraCourses.forEach(c => {
        if (!RH_DISPATCH_COURSES.some(x => x && x.id === c.id)) {
          RH_DISPATCH_COURSES.push(c);
        }
      });

      if (typeof window.rhClaimDispatch === "function" && !window.rhClaimDispatch._esbHooked) {
        const origClaim = window.rhClaimDispatch;
        const wrapped = function(slotIdx) {
          const d = state?.dispatches?.[slotIdx];
          const course = d ? RH_DISPATCH_COURSES.find(c => c.id === d.missionId) : null;
          const canGiveRainbow = !!(d && course && Number(course.rainbow || 0) > 0 && Date.now() >= d.endAt);

          const r = origClaim.apply(this, arguments);

          if (canGiveRainbow && !state?.dispatches?.[slotIdx]) {
            const addRb = Number(course.rainbow || 0);
            state.rainbowCores = Number(state.rainbowCores || 0) + addRb;
            if (typeof saveGame === "function") try { saveGame(); } catch (_) {}
            if (typeof renderTopBar === "function") try { renderTopBar(); } catch (_) {}
            setTimeout(() => showToast?.(`🌈 アビス極限遠征の特別報酬：虹の共鳴コア +${addRb} 獲得！`), 600);
          }
          return r;
        };
        wrapped._esbHooked = true;
        window.rhClaimDispatch = wrapped;
        try { rhClaimDispatch = wrapped; } catch (_) {}
      }
    } catch (_) {}
  }

  window.esbClaimDailySupply = claimDailyTranscendSupply;
  window.MF_ENDGAME_SUPPLY = {
    getMult: calcEndgameProgressMult,
    claimDaily: claimDailyTranscendSupply,
    renderBanners: renderDailySupplyBanners
  };

  function boot() {
    installHuntSupplyHook();
    installHighTierDispatchCourses();
    renderDailySupplyBanners();

    if (typeof window.switchView === "function" && !window.switchView._esbHooked) {
      const origSw = window.switchView;
      window.switchView = function() {
        const r = origSw.apply(this, arguments);
        setTimeout(renderDailySupplyBanners, 60);
        return r;
      };
      window.switchView._esbHooked = true;
    }
    if (typeof window.renderBattleView === "function" && !window.renderBattleView._esbHooked) {
      const origBtl = window.renderBattleView;
      window.renderBattleView = function() {
        const r = origBtl.apply(this, arguments);
        setTimeout(renderDailySupplyBanners, 40);
        return r;
      };
      window.renderBattleView._esbHooked = true;
    }
  }

  const run = () => {
    boot();
    setTimeout(boot, 450);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
