// =========================================================
// 🌌 URランク完全導入（限定7名＋最終試練突破後の主人公）
//    ＋ 重厚な軌道降下＆UR確定演出＆「N▶▶▶UR」奇跡の大逆転演出
//    ＋ 全画面UR表記統一＆スカウト提供割合・排出一覧同期
// =========================================================
(function initUrRankAndHeavyGacha() {
  // ---------- 1. 共通UR判定＆表示レアリティ関数 ----------
  window.isUrCharacter = function(charOrId, opts = null) {
    const ch = typeof charOrId === "string"
      ? (typeof getCharProfile === "function" ? getCharProfile(charOrId) : window.MF_DATA?.CHARACTERS?.[charOrId])
      : charOrId;
    if (!ch) return false;
    // 限定SSR7名は常にUR
    if (ch.limited && ch.rarity === "SSR") return true;
    // 主人公は最終試練（昇格ランク4＝Lv上限100解放）突破でURへ覚醒
    if (ch.id === "protagonist" || ch.isProtagonist) {
      const rank = opts && typeof opts.rank === "number"
        ? opts.rank
        : Number(state?.charRanks?.protagonist || 0);
      return rank >= 4;
    }
    return ch.rarity === "UR";
  };

  window.getDisplayRarity = function(charOrId, opts = null) {
    const ch = typeof charOrId === "string"
      ? (typeof getCharProfile === "function" ? getCharProfile(charOrId) : window.MF_DATA?.CHARACTERS?.[charOrId])
      : charOrId;
    if (!ch) return "R";
    if (window.isUrCharacter(ch, opts)) return "UR";
    return ch.rarity || "R";
  };

  // ---------- 2. 主人公UR覚醒時のステータス連動（ランク4突破で限定UR級へ昇華） ----------
  if (typeof window.calcCharStatsAt === "function" && !window.calcCharStatsAt._urProtHooked) {
    const origCalc = window.calcCharStatsAt;
    window.calcCharStatsAt = function(charId, opts = {}) {
      const res = origCalc.apply(this, arguments);
      if (charId !== "protagonist") return res;

      const rank = Number(opts.rank ?? 0);
      if (rank < 4) return res;

      // 最終試練（ランク4）を突破した主人公は限定UR同等の領域へ覚醒！
      const dupe = Math.max(0, Math.min(5, Number(opts.dupe ?? 0)));
      const ssrDupeMult = 1 + dupe * 0.14 + (dupe >= 5 ? 0.15 : 0);
      const urDupeMult  = 1 + dupe * 0.18 + (dupe >= 5 ? 0.25 : 0);
      const scale = (3.10 / 2.35) * (urDupeMult / ssrDupeMult);

      const roundClean = (v, isHp) => {
        const n = Math.max(10, v);
        if (isHp) return n >= 10000 ? Math.round(n / 100) * 100 : Math.round(n / 50) * 50;
        return n >= 5000 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10;
      };
      return {
        ...res,
        power: roundClean(res.power * scale, false),
        hp:    roundClean(res.hp    * scale, true),
        atk:   roundClean(res.atk   * scale, false),
        def:   roundClean(res.def   * scale, false),
        profileLabel: "🌌 UR覚醒・蒼穹の指揮官"
      };
    };
    window.calcCharStatsAt._urProtHooked = true;
    window.calcCharStatsAt._ssrBoosted = true;
  }

  // ---------- 3. 隊員一覧ソート順（UR最上位）＆ 隊員詳細・小隊画面のURバッジ同期 ----------
  if (typeof window.getSortedOwnedIds === "function" && !window.getSortedOwnedIds._urSorted) {
    window.getSortedOwnedIds = function() {
      const rarityOrder = { UR: 0, SSR: 1, SR: 2, R: 3, N: 4 };
      const party = state?.party || [];
      return [...(state?.ownedChars || [])].sort((a, b) => {
        const pa = party.indexOf(a);
        const pb = party.indexOf(b);
        if (pa >= 0 && pb >= 0) return pa - pb;
        if (pa >= 0) return -1;
        if (pb >= 0) return 1;
        if (a === "protagonist") return -1;
        if (b === "protagonist") return 1;
        const ra = window.getDisplayRarity(a);
        const rb = window.getDisplayRarity(b);
        const rDiff = (rarityOrder[ra] ?? 9) - (rarityOrder[rb] ?? 9);
        if (rDiff !== 0) return rDiff;
        return (state?.charLevels?.[b] || 1) - (state?.charLevels?.[a] || 1);
      });
    };
    window.getSortedOwnedIds._urSorted = true;
    try { getSortedOwnedIds = window.getSortedOwnedIds; } catch (_) {}
  }

  function applyUrBadgesToSquadAndDetail() {
    // 1. 隊員詳細画面
    const heroBox = document.getElementById("cd-hero-box");
    if (heroBox && typeof selectedDetailCharId === "string") {
      const chId = selectedDetailCharId;
      const disp = window.getDisplayRarity(chId);
      const pill = heroBox.querySelector(".rank-pill");
      if (pill) {
        if (disp === "UR") {
          pill.textContent = "🌌 UR RANK";
          pill.classList.add("rank-pill-ur");
        } else {
          pill.classList.remove("rank-pill-ur");
        }
      }
      // 主人公がランク4未満のときUR覚醒条件を表示
      if (chId === "protagonist" && disp !== "UR" && !heroBox.querySelector(".ur-prot-hint")) {
        const hint = document.createElement("div");
        hint.className = "ur-prot-hint";
        hint.style.cssText = "margin-top:6px; font-size:10px; font-weight:900; color:#ffd13b; background:rgba(181,101,255,0.18); border:1px solid #b565ff; border-radius:8px; padding:4px 8px;";
        hint.textContent = "🌌 最終試練（昇格ランク4）突破で最高位【UR】へ覚醒！";
        heroBox.appendChild(hint);
      }
    }

    // 2. 隊員一覧（#sq-roster-list）
    const roster = document.getElementById("sq-roster-list");
    if (roster) {
      roster.querySelectorAll("[data-char-id]").forEach(card => {
        const cid = card.dataset.charId;
        if (!cid || window.getDisplayRarity(cid) !== "UR") return;
        card.classList.add("ur-card-glow");
        card.querySelectorAll(".rank-pill, .tag, span, strong").forEach(el => {
          if (el.children.length === 0 && /^(👑\s*)?(限定\s*)?SSR(\s*RANK)?$/.test(el.textContent.trim())) {
            el.textContent = "🌌 UR";
            el.classList.add("rank-pill-ur");
          }
        });
      });
    }

    // 3. スロットピッカー（#sq-slot-picker）
    const picker = document.getElementById("sq-slot-picker");
    if (picker) {
      picker.querySelectorAll("button.select-chip").forEach(btn => {
        const oc = btn.getAttribute("onclick") || "";
        const m = oc.match(/assignPartySlot\(\s*\d+\s*,\s*['"]([^'"]+)['"]\s*\)/);
        if (m && window.getDisplayRarity(m[1]) === "UR") {
          btn.innerHTML = btn.innerHTML.replace(/\(SSR\)/g, "(🌌UR)");
        }
      });
    }
  }

  function hookUiUrDisplay() {
    if (typeof window.renderCharDetailView === "function" && !window.renderCharDetailView._urHooked) {
      const orig = window.renderCharDetailView;
      window.renderCharDetailView = function() {
        const r = orig.apply(this, arguments);
        applyUrBadgesToSquadAndDetail();
        return r;
      };
      window.renderCharDetailView._urHooked = true;
      try { renderCharDetailView = window.renderCharDetailView; } catch (_) {}
    }

    if (typeof window.renderSquadView === "function" && !window.renderSquadView._urHooked) {
      const orig = window.renderSquadView;
      window.renderSquadView = function() {
        const r = orig.apply(this, arguments);
        setTimeout(applyUrBadgesToSquadAndDetail, 0);
        return r;
      };
      window.renderSquadView._urHooked = true;
      try { renderSquadView = window.renderSquadView; } catch (_) {}
    }

    if (typeof window.renderPartyEditor === "function" && !window.renderPartyEditor._urHooked) {
      const orig = window.renderPartyEditor;
      window.renderPartyEditor = function() {
        const r = orig.apply(this, arguments);
        setTimeout(applyUrBadgesToSquadAndDetail, 0);
        return r;
      };
      window.renderPartyEditor._urHooked = true;
      try { renderPartyEditor = window.renderPartyEditor; } catch (_) {}
    }
  }

  // ---------- 4. UR専用・重厚サウンド合成拡張 ----------
  function urPlaySfx(phase, rarity = "R") {
    if (typeof state !== "undefined" && state && state.soundOn === false) return;
    if (!["ur_cataclysm", "ur_crack", "ur_open", "ur_impact", "ur_freeze"].includes(phase)) {
      if (typeof goPlayDropSfx === "function") goPlayDropSfx(phase, rarity === "UR" ? "SSR" : rarity);
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!window._urAudioCtx) window._urAudioCtx = new AC();
      if (window._urAudioCtx.state === "suspended") window._urAudioCtx.resume();
      const ctx = window._urAudioCtx;
      const now = ctx.currentTime;

      if (phase === "ur_cataclysm") {
        // 深淵の重低音ドローン ＋ 脈打つ警告パルス ＋ 空間亀裂音
        const sub = ctx.createOscillator(), sg = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(68, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 1.8);
        sg.gain.setValueAtTime(0.01, now);
        sg.gain.linearRampToValueAtTime(0.48, now + 0.25);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
        sub.connect(sg); sg.connect(ctx.destination);
        sub.start(now); sub.stop(now + 2.15);

        [220, 329.63, 440, 659.25, 880, 1318.5].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          const t = now + 0.45 + i * 0.16;
          o.type = i % 2 === 0 ? "sawtooth" : "triangle";
          o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.07, t + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
          o.connect(g); g.connect(ctx.destination);
          o.start(t); o.stop(t + 0.58);
        });
      } else if (phase === "ur_freeze") {
        // N→UR逆転前の不穏な静寂＆グリッチ音
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(95, now);
        o.frequency.linearRampToValueAtTime(42, now + 0.65);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + 0.72);
      } else if (phase === "ur_crack") {
        if (typeof goPlayDropSfx === "function") goPlayDropSfx("crack", "SSR");
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          const t = now + 0.12 + i * 0.065;
          o.type = "triangle";
          o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.11, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0006, t + 0.75);
          o.connect(g); g.connect(ctx.destination);
          o.start(t); o.stop(t + 0.78);
        });
      } else if (phase === "ur_impact" || phase === "ur_open") {
        // UR専用：荘厳プリズム交響ファンファーレ＋重低音着弾
        const sub = ctx.createOscillator(), sg = ctx.createGain();
        sub.type = "sine";
        sub.frequency.setValueAtTime(160, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 1.3);
        sg.gain.setValueAtTime(0.52, now);
        sg.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
        sub.connect(sg); sg.connect(ctx.destination);
        sub.start(now); sub.stop(now + 1.4);

        const chord = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98];
        chord.forEach((f, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          const t = now + 0.05 + i * 0.075;
          o.type = i < 3 ? "sawtooth" : "triangle";
          o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(i < 3 ? 0.055 : 0.105, t + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0004, t + 1.45);
          o.connect(g); g.connect(ctx.destination);
          o.start(t); o.stop(t + 1.5);
        });
      }
    } catch (_) {}
  }

  // ---------- 5. 重厚な軌道降下 ＋ UR確定演出 ＋ 「N▶▶▶UR」大逆転演出 ----------
  function urRarityColor(rar) {
    if (rar === "UR")  return "#ff4da6";
    if (rar === "SSR") return "#f3cf00";
    if (rar === "SR")  return "#b565ff";
    if (rar === "R")   return "#38a3ff";
    return "#8fa0be";
  }

  function urAnnotateResults(results) {
    return results.map(r => {
      const dispRar = r.kind === "char" ? window.getDisplayRarity(r.item) : r.rarity;
      return { ...r, displayRarity: dispRar };
    });
  }

  function urPlanPromotions(results, dropStyle) {
    const dropShowedUr = dropStyle === "ur_cataclysm" || dropStyle === "ur_override" || dropStyle === "ur_direct";
    const dropShowedGold = dropShowedUr || dropStyle === "gold_direct" || dropStyle === "override_pod" || dropStyle === "blackout_pu";

    return results.map(entry => {
      const dr = entry.displayRarity || entry.rarity;

      if (dr === "UR") {
        // 「N降下からのUR大逆転」パターン時は確実に N → UR 奇跡昇格を発生！
        if (dropStyle === "stealth_n_ur") {
          return { ...entry, promoFrom: "N", promoMode: "n_to_ur" };
        }
        const roll = Math.random();
        if (!dropShowedUr) {
          if (roll < 0.42) return { ...entry, promoFrom: "N",  promoMode: "n_to_ur" };
          if (roll < 0.74) return { ...entry, promoFrom: "R",  promoMode: "r_to_ur" };
          return { ...entry, promoFrom: "SR", promoMode: "sr_to_ur" };
        }
        // UR確定降下を見せた場合も30%で結晶逆転演出を挟んで盛り上げる
        if (roll < 0.14) return { ...entry, promoFrom: "N",  promoMode: "n_to_ur" };
        if (roll < 0.32) return { ...entry, promoFrom: "SR", promoMode: "sr_to_ur" };
        return { ...entry, promoFrom: null, promoMode: "ur_direct" };
      }

      if (dr === "SSR") {
        const roll = Math.random();
        if (!dropShowedGold && roll < 0.35) return { ...entry, promoFrom: "N",  promoMode: "mega_override" };
        if (!dropShowedGold && roll < 0.65) return { ...entry, promoFrom: "R",  promoMode: "mega_override" };
        if (roll < (dropShowedGold ? 0.28 : 0.85)) return { ...entry, promoFrom: "SR", promoMode: "sr_to_ssr" };
        return { ...entry, promoFrom: null, promoMode: "ssr_direct" };
      }

      if (dr === "SR") {
        if (Math.random() < 0.30) return { ...entry, promoFrom: "R", promoMode: "r_to_sr" };
      }

      return { ...entry, promoFrom: null, promoMode: null };
    });
  }

  function urPlayOrbitalDropSequence(rawResults, protocolName) {
    if (typeof goClearDropTimers === "function") goClearDropTimers();
    if (typeof goStopBgmNow === "function") goStopBgmNow();
    goIsPulling = true;

    const results = urAnnotateResults(rawResults);
    const hasUR  = results.some(r => r.displayRarity === "UR");
    const hasSSR = results.some(r => r.displayRarity === "SSR");
    const hasSR  = results.some(r => r.displayRarity === "SR");
    const topRarity = hasUR ? "UR" : (hasSSR ? "SSR" : (hasSR ? "SR" : "R"));

    // 降下演出バリエーション（N演出でもURが出る＋UR専用確定演出を追加！）
    let dropStyle = "blue_std";
    if (hasUR) {
      const rv = Math.random();
      if (rv < 0.38)      dropStyle = "ur_cataclysm";  // 🌌 UR確定・深淵プリズム亀裂ブラックアウト
      else if (rv < 0.62) dropStyle = "ur_override";   // 🌈 着弾後エラー→UR空間書き換え
      else if (rv < 0.86) dropStyle = "stealth_n_ur";  // 🌠 N相当の質素な降下→開封で『N▶▶▶UR』奇跡の大逆転！
      else                dropStyle = "ur_direct";     // 👑 最初から虹光降下
    } else if (hasSSR) {
      const rv = Math.random();
      if (rv < 0.32)      dropStyle = "blackout_pu";
      else if (rv < 0.58) dropStyle = "override_pod";
      else if (rv < 0.80) dropStyle = "stealth_ssr";
      else                dropStyle = "gold_direct";
    } else if (hasSR) {
      dropStyle = Math.random() < 0.65 ? "purple_high" : "blue_std";
    }

    const plannedResults = urPlanPromotions(results, dropStyle);

    goActiveSeq = {
      results: plannedResults,
      protocolName,
      topRarity,
      dropStyle,
      revealIdx: 0,
      revealLocked: false,
      phase: "drop"
    };

    const ov = goEnsureDropOverlay();
    ov.className = "go-drop-overlay active";

    // バリエーションUR：深淵ブラックアウト・特異点プリズム亀裂（約2.45秒の重厚な溜め）
    if (dropStyle === "ur_cataclysm") {
      ov.style.setProperty("--go-sig", "#ff4da6");
      ov.innerHTML = `
        <div class="go-ur-cataclysm">
          <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>
          <div class="go-ur-rift"></div>
          <div class="go-ur-rift sub"></div>
          <div class="go-ur-warn">⚠ SINGULARITY BREACH // PRIORITY OMEGA</div>
          <div class="go-ur-title">規格外アーク反応・次元干渉</div>
          <div class="go-ur-sub">ORBITAL SEAL SHATTERED — CLASS UR CONFIRMED</div>
        </div>
      `;
      urPlaySfx("ur_cataclysm", "UR");
      goDropTimers.push(setTimeout(() => urRunOrbitalPodDrop("ur_direct"), 2450));
      return;
    }

    // 既存SSR暗転割り込み（じっくり2.05秒）
    if (dropStyle === "blackout_pu") {
      ov.style.setProperty("--go-sig", "#f3cf00");
      ov.innerHTML = `
        <div class="go-blackout-screen">
          <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>
          <div class="go-bo-warn">⚠ EMERGENCY INTERCEPT // PRIORITY 0</div>
          <div class="go-bo-title">高純度アーク信号・異常検知</div>
          <div class="go-bo-sub">ORBITAL SEAL BROKEN — CLASS SSR CONFIRMED</div>
          <div class="go-bo-line"></div>
        </div>
      `;
      urPlaySfx("blackout", "SSR");
      goDropTimers.push(setTimeout(() => urRunOrbitalPodDrop("gold_direct"), 2050));
      return;
    }

    urRunOrbitalPodDrop(dropStyle);
  }

  function urRunOrbitalPodDrop(dropStyle) {
    if (!goActiveSeq) return;
    const ov = goEnsureDropOverlay();
    const { protocolName, topRarity } = goActiveSeq;

    const isUrDirect   = dropStyle === "ur_direct";
    const isUrOverride = dropStyle === "ur_override";
    const isSsrOverride = dropStyle === "override_pod";
    const isGold       = dropStyle === "gold_direct";
    const isStealthN   = dropStyle === "stealth_n_ur";
    const isPurple     = dropStyle === "purple_high" || isSsrOverride || (dropStyle === "stealth_ssr" && Math.random() < 0.5);

    const initSig = isUrDirect ? "#ff4da6" : (isGold ? "#f3cf00" : (isStealthN ? "#8fa0be" : "#18e0a8"));
    const revealColor = isUrDirect ? "#ff4da6" : (isGold ? "#f3cf00" : (isPurple ? "#b565ff" : (isStealthN ? "#8fa0be" : "#38a3ff")));

    ov.style.setProperty("--go-sig", initSig);
    ov.className = `go-drop-overlay active ${isUrDirect ? "go-ur-trail" : (isGold ? "go-gold-trail" : (isPurple ? "go-purple-trail" : ""))}`;

    ov.innerHTML = `
      <div class="ef-cine-grid"></div>
      <div class="ef-cine-scan"></div>
      <div class="ef-cine-hazard top"></div>
      <div class="ef-cine-hazard bottom"></div>
      <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>

      <div id="go-drop-stage" class="go-drop-stage">
        <div class="go-tele-top">
          <span>// ${goEsc(protocolName)}</span>
          <span id="go-alt-readout">ALT 15,000m</span>
        </div>

        <div class="go-rail">
          <div id="go-reticle" class="go-reticle"></div>
          <div id="go-beam" class="go-beam"></div>
          <div id="go-pod" class="go-pod waiting">
            <div class="go-pod-core">${isUrDirect ? "✦" : "◆"}</div>
          </div>
          <div id="go-shockwave" class="go-shockwave"></div>
          <div id="go-shockwave-2" class="go-shockwave second"></div>
        </div>

        <div id="go-signal-plate" class="go-signal-plate">
          <div id="go-sig-code" class="go-sig-code">PHASE 01 // ORBITAL CALIBRATION</div>
          <div id="go-sig-main" class="go-sig-main">${isUrDirect ? "PRISM SINGULARITY LOCKED!!" : (isGold ? "HIGH-OUTPUT LOCKED!!" : "TARGET LOCKING...")}</div>
          <div class="go-scan-bar"><div id="go-scan-fill" class="go-scan-fill"></div></div>
        </div>
      </div>
    `;

    // Phase 1（0.0s〜1.2s）：軌道ロックの重厚な溜め
    urPlaySfx("prepare", topRarity);
    goDropTimers.push(setTimeout(() => {
      const fill = document.getElementById("go-scan-fill");
      if (fill) fill.style.width = "34%";
    }, 120));

    // Phase 2（1.2s〜3.25s）：大気圏突入＆じっくり降下
    goDropTimers.push(setTimeout(() => {
      const pod = document.getElementById("go-pod");
      const beam = document.getElementById("go-beam");
      const sigCode = document.getElementById("go-sig-code");
      const sigMain = document.getElementById("go-sig-main");
      const fill = document.getElementById("go-scan-fill");
      if (pod) { pod.classList.remove("waiting"); pod.classList.add("descending"); }
      if (beam) beam.classList.add("ignited");
      if (sigCode) sigCode.textContent = "PHASE 02 // ATMOSPHERIC RE-ENTRY";
      if (sigMain) sigMain.textContent = isUrDirect ? "PRISM DESCENT!!" : (isGold ? "GOLDEN DESCENT!!" : "ORBITAL DESCENT");
      if (fill) fill.style.width = "72%";
      urPlaySfx("descend", topRarity);

      const altEl = document.getElementById("go-alt-readout");
      for (let i = 1; i <= 12; i++) {
        goDropTimers.push(setTimeout(() => {
          const alt = Math.max(0, 15000 - i * 1250);
          if (altEl) altEl.textContent = alt === 0 ? "IMPACT // 0m" : `ALT ${alt.toLocaleString()}m`;
        }, i * 165));
      }
    }, 1200));

    // Phase 3（3.25s〜）：重厚な着弾衝撃波＆波形解析
    goDropTimers.push(setTimeout(() => {
      const stage = document.getElementById("go-drop-stage");
      const wave1 = document.getElementById("go-shockwave");
      const wave2 = document.getElementById("go-shockwave-2");
      const sigCode = document.getElementById("go-sig-code");
      const sigMain = document.getElementById("go-sig-main");
      const fill = document.getElementById("go-scan-fill");

      ov.style.setProperty("--go-sig", revealColor);
      if (stage) stage.classList.add("impact-shake");
      if (wave1) wave1.classList.add("boom");
      if (wave2) wave2.classList.add("boom");
      if (fill) fill.style.width = "100%";

      if (isUrDirect) urPlaySfx("ur_impact", "UR");
      else urPlaySfx("impact", isGold ? "SSR" : (isPurple ? "SR" : "R"));

      if (isUrOverride) {
        // 一見普通の着弾→解析停止→空間粉砕してURへ書き換え！
        if (sigCode) sigCode.textContent = "PHASE 03 // ANALYZING SIGNATURE...";
        if (sigMain) sigMain.textContent = "SIGNAL CLASS // STANDARD";
        goDropTimers.push(setTimeout(() => urPlaySfx("ur_freeze", "UR"), 480));

        goDropTimers.push(setTimeout(() => {
          ov.style.setProperty("--go-sig", "#ff4da6");
          ov.classList.add("ur-override", "go-ur-trail");
          if (stage) { stage.classList.remove("impact-shake"); void stage.offsetWidth; stage.classList.add("impact-shake"); }
          urPlaySfx("ur_crack", "UR");
          if (sigCode) sigCode.textContent = "⚠ SINGULARITY OVERRIDE // LIMIT SHATTERED";
          if (sigMain) sigMain.textContent = "🌌 CLASS UR DETECTED!!";

          goDropTimers.push(setTimeout(() => goStartOneByOneReveal(), 1650));
        }, 1300));
      } else if (isSsrOverride) {
        if (sigCode) sigCode.textContent = "PHASE 03 // ANALYZING SIGNATURE...";
        if (sigMain) sigMain.textContent = "SIGNAL CLASS // SR";
        goDropTimers.push(setTimeout(() => urPlaySfx("scan", "SR"), 400));

        goDropTimers.push(setTimeout(() => {
          ov.style.setProperty("--go-sig", "#f3cf00");
          ov.classList.add("ssr-override");
          if (stage) { stage.classList.remove("impact-shake"); void stage.offsetWidth; stage.classList.add("impact-shake"); }
          urPlaySfx("crack", "SSR");
          goDropTimers.push(setTimeout(() => urPlaySfx("override", "SSR"), 300));
          if (sigCode) sigCode.textContent = "⚠ SIGNAL OVERRIDE // LIMIT EXCEEDED";
          if (sigMain) sigMain.textContent = "CLASS SSR DETECTED!!";

          goDropTimers.push(setTimeout(() => goStartOneByOneReveal(), 1450));
        }, 1150));
      } else {
        if (sigCode) {
          sigCode.textContent = isUrDirect
            ? "⚠ PHASE 03 // SINGULARITY ARC OUTPUT"
            : (isGold
                ? "⚠ PHASE 03 // EXTREME ARC OUTPUT"
                : (isStealthN ? "PHASE 03 // LOW-OUTPUT SIGNAL" : (isPurple ? "PHASE 03 // HIGH-GRADE SIGNATURE" : "PHASE 03 // STANDARD SIGNATURE")));
        }
        if (sigMain) {
          sigMain.textContent = isUrDirect
            ? "🌌 CLASS UR CONFIRMED!!"
            : (isGold
                ? "CLASS SSR DETECTED!!"
                : (isStealthN ? "SIGNAL CLASS // N" : (isPurple ? "CLASS SR CONFIRMED" : "POD TOUCHDOWN")));
        }
        goDropTimers.push(setTimeout(() => urPlaySfx("scan", isUrDirect || isGold ? "SSR" : (isPurple ? "SR" : "R")), 380));
        goDropTimers.push(setTimeout(() => goStartOneByOneReveal(), isUrDirect ? 1650 : (isGold ? 1400 : 1200)));
      }
    }, 3250));
  }

  // ---------- 6. 1枚ずつ順次公開（UR完全対応 ＋ N▶▶▶UR 奇跡の大逆転） ----------
  function urBuildProgressDots(total, currentIdx, results) {
    if (total <= 1) return "";
    return `
      <div class="go-reveal-dots">
        ${results.map((r, i) => {
          const revealed = i < currentIdx;
          const cur = i === currentIdx;
          const dr = r.displayRarity || r.rarity;
          const cls = revealed ? `done rar-${dr}` : (cur ? "current" : "");
          return `<span class="go-rev-dot ${cls}"></span>`;
        }).join("")}
      </div>
    `;
  }

  function urShowPromotionTease(idx, entry) {
    goActiveSeq.revealLocked = true;
    const ov = goEnsureDropOverlay();
    const fakeRar = entry.promoFrom; // "N" | "R" | "SR"
    const realRar = entry.displayRarity || entry.rarity;
    const fakeCol = urRarityColor(fakeRar);
    const isToUr = realRar === "UR";
    const isFromN = fakeRar === "N";
    const isMega = entry.promoMode === "mega_override" || entry.promoMode === "n_to_ur" || entry.promoMode === "r_to_ur";

    ov.style.setProperty("--go-sig", fakeCol);
    ov.className = "go-drop-overlay active";

    ov.innerHTML = `
      <div class="ef-cine-grid"></div>
      <div class="ef-cine-scan"></div>
      <div class="ef-cine-hazard top"></div>
      <div class="ef-cine-hazard bottom"></div>
      <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>

      <div class="go-promo-stage" id="go-promo-stage" onclick="goForceFinishPromotion(${idx})">
        <div class="ef-cine-hud-top">
          <span class="ef-code">// DECODING SIGNAL ${idx + 1} / ${goActiveSeq.results.length}</span>
          <span class="ef-code" id="go-promo-tag">CLASS ${fakeRar}</span>
        </div>
        ${urBuildProgressDots(goActiveSeq.results.length, idx, goActiveSeq.results)}

        <div class="go-crystal-wrap" id="go-crystal-wrap">
          <div class="go-crystal-core rar-${fakeRar}" id="go-crystal-core">
            <span class="go-crystal-rar">${fakeRar}</span>
          </div>
          <div class="go-crack-lines" id="go-crack-lines"></div>
        </div>

        <div class="go-promo-msg" id="go-promo-msg">DECODING UNIT DATA...</div>
      </div>
    `;

    urPlaySfx("card_open", fakeRar);

    // ステップ1：NやRの結晶がじわっと揺れ、一瞬の不穏な「間（ま）」
    const freezeDelay = isFromN ? 920 : 760;
    goDropTimers.push(setTimeout(() => {
      const msg = document.getElementById("go-promo-msg");
      const tag = document.getElementById("go-promo-tag");
      const stage = document.getElementById("go-promo-stage");
      if (isToUr || isFromN) {
        urPlaySfx("ur_freeze", "UR");
        if (stage) stage.classList.add("ur-cataclysm-shake");
        if (tag) tag.textContent = "⚠ SIGNAL ERROR...";
        if (msg) msg.innerHTML = `<span style="color:#ff80b5;">……出力異常検知。封印コードを書き換えています……</span>`;
      }

      // ステップ2：結晶粉砕＆逆転昇格炸裂！
      const burstDelay = (isToUr || isFromN) ? 620 : 80;
      goDropTimers.push(setTimeout(() => {
        const core = document.getElementById("go-crystal-core");
        const cracks = document.getElementById("go-crack-lines");
        ov.style.setProperty("--go-sig", urRarityColor(realRar));
        if (stage) stage.classList.add("go-promo-shake");
        if (cracks) cracks.classList.add("shatter");
        if (core) {
          core.className = `go-crystal-core promo-burst rar-${realRar} ${(isToUr || isMega) ? "mega-rainbow" : ""}`;
          core.innerHTML = `<span class="go-crystal-rar">${realRar}!</span>`;
        }
        if (tag) tag.textContent = isToUr ? "🌌 SINGULARITY OVERRIDE!!" : (isMega ? "⚠ SYSTEM OVERRIDE!!" : "⚡ RANK UP!!");
        if (msg) {
          if (isToUr && isFromN) {
            msg.innerHTML = `<span style="color:#ffd13b; font-size:15px;">🌌 奇跡の超大逆転！！ N ▶▶▶ UR AWAKENED!!</span>`;
          } else if (isToUr) {
            msg.innerHTML = `<span style="color:#ffd13b; font-size:15px;">🌌 極限昇格！！ ${fakeRar} ▶▶ UR OVERRIDE!!</span>`;
          } else if (isMega) {
            msg.innerHTML = `<span style="color:#f3cf00;">🌈 超大逆転！ ${fakeRar} ▶▶ SSR OVERRIDE!!</span>`;
          } else if (realRar === "SSR") {
            msg.innerHTML = `<span style="color:#f3cf00;">👑 逆転昇格！ ${fakeRar} ▶ SSR!!</span>`;
          } else {
            msg.innerHTML = `<span style="color:#d29bff;">⚡ 昇格！ ${fakeRar} ▶ SR!!</span>`;
          }
        }

        if (isToUr) {
          urPlaySfx("ur_crack", "UR");
        } else {
          urPlaySfx("crack", realRar);
          if (isMega) goDropTimers.push(setTimeout(() => urPlaySfx("override", "SSR"), 240));
        }

        goDropTimers.push(setTimeout(() => {
          goActiveSeq.revealLocked = false;
          urRenderSingleFinalCard(idx, entry, true);
        }, isToUr ? 1450 : (realRar === "SSR" ? 1150 : 880)));
      }, burstDelay));
    }, freezeDelay));
  }

  function urRenderSingleFinalCard(idx, entry, wasPromoted) {
    if (!goActiveSeq) return;
    const ov = goEnsureDropOverlay();
    const total = goActiveSeq.results.length;
    const rar = entry.displayRarity || entry.rarity;
    const isUr = rar === "UR";
    const sigCol = urRarityColor(rar);
    const isChar = entry.kind === "char";
    const it = entry.item;
    const el = window.MF_DATA?.ELEMENTS?.[it.element] || { icon: "✨", name: "煌", color: sigCol };

    ov.style.setProperty("--go-sig", sigCol);
    ov.className = `go-drop-overlay active go-single-rar-${rar} ${(isUr || entry.promoMode === "mega_override") ? "go-mega-glow" : ""}`;

    const visual = isChar
      ? (window.MF_SPRITES?.portraitHTML ? window.MF_SPRITES.portraitHTML(it, "contain") : `<div style="font-size:74px;">${it.emoji || "👤"}</div>`)
      : `<div class="go-ssr-card-visual el-pat-${it.element} rar-${rar}">
           <div style="font-size:56px;">${it.icon || "🃏"}</div>
           <div style="font-size:13.5px; font-weight:900; margin-top:6px;">${goEsc(it.name)}</div>
           <div style="font-size:11px; margin-top:4px; opacity:0.92;">${goEsc(it.summary || "")}</div>
         </div>`;

    const voice = isChar
      ? (Array.isArray(it.voiceLines) && it.voiceLines.length
          ? `「${goEsc(it.voiceLines[0])}」`
          : "「第7小隊へ合流します。よろしくお願いします。」")
      : goEsc(it.desc || it.summary || "");

    let promoBadge = "";
    if (wasPromoted) {
      if (isUr && entry.promoFrom === "N") {
        promoBadge = `<span class="go-promo-pill ur-miracle">🌌 N▶▶▶UR 奇跡の超大逆転!</span>`;
      } else if (isUr) {
        promoBadge = `<span class="go-promo-pill ur-miracle">🌌 ${entry.promoFrom}▶▶UR 極限昇格!</span>`;
      } else if (entry.promoMode === "mega_override") {
        promoBadge = `<span class="go-promo-pill mega">🌈 ${entry.promoFrom}▶SSR 超大逆転!</span>`;
      } else if (rar === "SSR") {
        promoBadge = `<span class="go-promo-pill gold">👑 ${entry.promoFrom}▶SSR 逆転昇格!</span>`;
      } else {
        promoBadge = `<span class="go-promo-pill purple">⚡ ${entry.promoFrom}▶SR 昇格!</span>`;
      }
    }

    const rarPillHtml = isUr
      ? `<span class="rank-pill rank-pill-ur">🌌 UR RANK</span>`
      : `<span class="rank-pill" style="background:${rar === "SSR" ? "#f3cf00" : (rar === "SR" ? "#b565ff" : (rar === "R" ? "#38a3ff" : "#7c8aa6"))}; color:${rar === "SSR" ? "#111" : "#fff"};">★ ${rar}</span>`;

    const nextHint = idx + 1 < total
      ? `TAP FOR NEXT (${idx + 1}/${total}) // タップで次へ`
      : "TAP FOR SUMMARY // タップで結果一覧へ";

    ov.innerHTML = `
      <div class="ef-cine-grid"></div>
      <div class="ef-cine-scan"></div>
      ${(isUr || rar === "SSR" || rar === "SR" || wasPromoted) ? `<div class="ef-cine-flash"></div>` : ""}
      <div class="ef-cine-hazard top"></div>
      <div class="ef-cine-hazard bottom"></div>
      <button class="go-skip-btn" onclick="goSkipToResults()">SKIP ⏭</button>

      <div class="ef-cine-stage go-single-enter" onclick="goNextSingleReveal()" style="cursor:pointer;">
        <div class="ef-cine-hud-top">
          <span class="ef-code">${isChar ? "OPERATOR DEPLOYED" : "TACTICAL ARCHIVE"} // ${rar}</span>
          <span class="ef-code">${idx + 1} / ${total}</span>
        </div>
        ${urBuildProgressDots(total, idx, goActiveSeq.results)}

        <div class="ef-cine-ring" style="opacity:${isUr ? 0.92 : (rar === "SSR" ? 0.72 : (rar === "SR" ? 0.45 : 0.2))}; border-color:${sigCol};"></div>

        <div class="ef-cine-portrait-wrap">
          ${visual}
        </div>

        <div class="ef-cine-banner" style="border-color:${sigCol}; ${isUr ? "box-shadow:0 0 28px rgba(255,77,166,0.45);" : ""}">
          <div class="ef-cine-sub">${el.icon} ${el.name}属性 ${isUr ? "／ 🌌 LIMITED UR PICKUP" : (entry.isPickupHit ? "／ 👑 PICKUP" : "")}</div>
          <div class="ef-cine-title" style="font-size:${isUr ? 27 : (rar === "SSR" ? 24 : 20)}px;">${goEsc(it.name)}</div>
          <div style="display:flex; gap:5px; flex-wrap:wrap; margin-bottom:6px;">
            ${rarPillHtml}
            <span class="rank-pill" style="background:#18e0a8; color:#111;">${goEsc(entry.statusTag)}</span>
            ${promoBadge}
          </div>
          <div class="ef-cine-voice">${voice}</div>
        </div>

        <div class="ef-cine-tap-hint">${nextHint}</div>
      </div>
    `;

    if (isUr) urPlaySfx("ur_open", "UR");
    else urPlaySfx("card_open", rar);

    goActiveSeq.revealLocked = true;
    goDropTimers.push(setTimeout(() => {
      if (goActiveSeq) goActiveSeq.revealLocked = false;
    }, isUr ? 750 : (rar === "SSR" ? 480 : 200)));
  }

  // 既存関数を上書きしてUR演出を完全接続
  window.goShowSingleReveal = function(idx) {
    if (typeof goClearDropTimers === "function") goClearDropTimers();
    if (!goActiveSeq) return;
    const total = goActiveSeq.results.length;
    if (idx >= total) {
      window.goShowResultBoard();
      return;
    }
    goActiveSeq.revealIdx = idx;
    const entry = goActiveSeq.results[idx];
    if (entry.promoFrom) urShowPromotionTease(idx, entry);
    else urRenderSingleFinalCard(idx, entry, false);
  };
  try { goShowSingleReveal = window.goShowSingleReveal; } catch (_) {}

  window.goForceFinishPromotion = function(idx) {
    if (!goActiveSeq || goActiveSeq.revealIdx !== idx) return;
    if (typeof goClearDropTimers === "function") goClearDropTimers();
    goActiveSeq.revealLocked = false;
    urRenderSingleFinalCard(idx, goActiveSeq.results[idx], true);
  };
  try { goForceFinishPromotion = window.goForceFinishPromotion; } catch (_) {}

  window.goStartOneByOneReveal = function() {
    if (!goActiveSeq) return;
    goActiveSeq.phase = "one_by_one";
    window.goShowSingleReveal(0);
  };
  try { goStartOneByOneReveal = window.goStartOneByOneReveal; } catch (_) {}

  window.goNextSingleReveal = function() {
    if (!goActiveSeq || goActiveSeq.revealLocked) return;
    window.goShowSingleReveal(goActiveSeq.revealIdx + 1);
  };
  try { goNextSingleReveal = window.goNextSingleReveal; } catch (_) {}

  window.goShowResultBoard = function() {
    if (typeof goClearDropTimers === "function") goClearDropTimers();
    if (!goActiveSeq) { goCloseDropOverlay(); return; }
    goActiveSeq.phase = "results";

    const results = goActiveSeq.results;
    const ov = goEnsureDropOverlay();
    const urCnt  = results.filter(r => (r.displayRarity || r.rarity) === "UR").length;
    const ssrCnt = results.filter(r => (r.displayRarity || r.rarity) === "SSR").length;
    const srCnt  = results.filter(r => (r.displayRarity || r.rarity) === "SR").length;

    ov.style.setProperty("--go-sig", urCnt > 0 ? "#ff4da6" : (ssrCnt > 0 ? "#f3cf00" : (srCnt > 0 ? "#b565ff" : "#38a3ff")));
    ov.className = "go-drop-overlay active";

    ov.innerHTML = `
      <div class="ef-cine-grid"></div>
      <div class="ef-cine-hazard top"></div>
      <div class="ef-cine-hazard bottom"></div>

      <div class="go-result-shell">
        <div class="ef-cine-hud-top" style="margin-bottom:4px;">
          <span class="ef-code">// DEPLOYMENT REPORT (${results.length} UNITS)</span>
          <span class="ef-code">${urCnt > 0 ? `UR:${urCnt} / ` : ""}SSR:${ssrCnt} / SR:${srCnt}</span>
        </div>
        <div style="font-size:10.5px; color:#c8d4ee; text-align:center; margin-bottom:7px; font-weight:800;">
          🔍 各キャラ・カードをタップすると性能やスキル詳細を確認できます
        </div>

        <div class="go-result-grid ${results.length === 1 ? "single" : ""}">
          ${results.map((r, i) => {
            const it = r.item;
            const dr = r.displayRarity || r.rarity;
            const el = window.MF_DATA?.ELEMENTS?.[it.element] || { icon: "✨" };
            const media = r.kind === "char"
              ? (window.MF_SPRITES?.portraitHTML ? window.MF_SPRITES.portraitHTML(it, "icon-lg") : `<div style="font-size:32px;">${it.emoji || "👤"}</div>`)
              : `<div class="go-res-card-ico el-pat-${it.element}">${it.icon || "🃏"}</div>`;
            return `
              <div class="go-res-tile rar-${dr}" style="animation-delay:${i * 45}ms; cursor:pointer;" onclick="goOpenResultDetail(${i})">
                <div class="go-res-top">
                  <span class="go-res-rar">${r.promoFrom ? "⚡" : ""}${dr}</span>
                  <span>${el.icon}</span>
                </div>
                <div class="go-res-media">${media}</div>
                <div class="go-res-name">${goEsc(it.name)}</div>
                <div class="go-res-tag kind-${r.statusKind}">${goEsc(r.statusTag)}</div>
                <div class="go-res-detail-hint">詳細を見る ▸</div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="go-result-footer">
          <button class="btn-primary" style="width:100%; padding:12px; font-size:14px;" onclick="goCloseDropOverlay()">
            ✅ 確認してスカウト画面へ戻る
          </button>
        </div>
      </div>
    `;
  };
  try { goShowResultBoard = window.goShowResultBoard; } catch (_) {}

  // スカウト実行入口を新・重厚UR演出へ直結（既存の抽選・天井・フィルタ関数はそのまま使用）
  window.goExecCharScout = function(mode, count) {
    if (goIsPulling) return;
    goEnsureState();
    const sched = goGetScheduleInfo();
    if (mode === "rerun" && !sched.rerunActive) {
      showToast("🔒 中旬復刻スカウトは毎月11日〜20日に開催されます");
      return;
    }

    const cost = count === 10 ? 1600 : 160;
    if ((state.gems || 0) < cost) {
      showToast(`💎 結晶石が不足しています（必要：${cost.toLocaleString()}）`);
      return;
    }

    state.gems -= cost;
    state.totalGachaPulls = (state.totalGachaPulls || 0) + count;
    const puId = mode === "rerun" ? sched.rerunId : sched.puId;

    const results = [];
    let hasSrPlus = false;
    for (let i = 0; i < count; i++) {
      const force = count === 10 && i === 9 && !hasSrPlus;
      const res = goRollOneChar(mode, puId, force);
      if (res.rarity === "SSR" || res.rarity === "SR") hasSrPlus = true;
      results.push(res);
    }

    if (typeof saveGame === "function") saveGame();
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof updateTabletBadge === "function") updateTabletBadge();
    renderGachaView();
    urPlayOrbitalDropSequence(results, mode === "standard" ? "STANDARD RECRUIT" : "LIMITED UR ORBITAL DROP");
  };
  try { goExecCharScout = window.goExecCharScout; } catch (_) {}

  window.goExecCardScout = function(count) {
    if (goIsPulling) return;
    goEnsureState();
    const cost = count === 10 ? 8 : 1;
    if ((state.cardTickets || 0) < cost) {
      showToast(`🎟️ 戦術パック券が不足しています（必要：${cost}枚）`);
      return;
    }

    state.cardTickets -= cost;
    state.totalCardPulls = (state.totalCardPulls || 0) + count;

    const results = [];
    let hasSrPlus = false;
    for (let i = 0; i < count; i++) {
      const force = count === 10 && i === 9 && !hasSrPlus;
      const res = goRollOneCard(force);
      if (res.rarity === "SSR" || res.rarity === "SR") hasSrPlus = true;
      results.push(res);
    }

    if (typeof saveGame === "function") saveGame();
    if (typeof renderTopBar === "function") renderTopBar();
    if (typeof updateTabletBadge === "function") updateTabletBadge();
    renderGachaView();
    urPlayOrbitalDropSequence(results, "TACTICAL DATA ARCHIVE");
  };
  try { goExecCardScout = window.goExecCardScout; } catch (_) {}

  // ---------- 7. スカウト画面・提供割合・結果詳細・排出一覧のUR表記＆新確率完全統一 ----------
  function patchGachaViewForUrAndRates() {
    const sec = document.getElementById("view-gacha");
    if (!sec) return;

    const isCard = goCurrentTab === "card_pack";
    const isPuOrRerun = goCurrentTab === "pickup" || goCurrentTab === "rerun";

    if (isCard) {
      const hero = sec.querySelector(".go-banner-hero.card-mode");
      if (hero) {
        hero.innerHTML = hero.innerHTML
          .replace(/SSR\s*1\.2%\s*／\s*SR\s*7\.8%/g, "SSR 0.70% ／ SR 5.80%（65連〜UP / 80連天井）");
      }
    } else {
      const hero = sec.querySelector(".go-banner-hero");
      if (hero) {
        if (isPuOrRerun) {
          hero.classList.add("ur-card-glow");
          hero.querySelectorAll(".rank-pill").forEach(p => {
            if (p.textContent.includes("LIMITED SSR")) {
              p.textContent = "🌌 LIMITED UR";
              p.classList.add("rank-pill-ur");
            }
            if (p.textContent.includes("次回SSRはPU100%確定")) {
              p.textContent = "✅ 次回最高レアは限定UR100%確定";
            }
            if (p.textContent.includes("SSR確定まで")) {
              p.textContent = p.textContent.replace("SSR確定まで", "UR/SSR確定まで");
            }
          });
          hero.innerHTML = hero.innerHTML
            .replace(/限定SSRピックアップ/g, "限定URピックアップ")
            .replace(/過去限定SSR/g, "過去限定UR")
            .replace(/SSR\s*1\.6%（60連〜UP\s*\/\s*80連天井）｜\s*SR\s*8\.4%/g,
              "🌌 限定UR 0.40% ＋ 恒常SSR 0.40%（計0.80%・120連〜UP / 150連天井）｜ SR 6.20%");
        } else {
          hero.innerHTML = hero.innerHTML
            .replace(/限定SSRは含まれません/g, "限定URは含まれません")
            .replace(/SSR\s*1\.6%（60連〜UP\s*\/\s*80連天井）｜\s*SR\s*8\.4%/g,
              "SSR 0.80%（120連〜UP / 150連天井）｜ SR 6.20%");
        }
      }
    }
  }

  if (typeof window.renderGachaView === "function" && !window.renderGachaView._urPatched) {
    const origRender = window.renderGachaView;
    window.renderGachaView = function() {
      const r = origRender.apply(this, arguments);
      patchGachaViewForUrAndRates();
      return r;
    };
    window.renderGachaView._urPatched = true;
    try { renderGachaView = window.renderGachaView; } catch (_) {}
  }

  // 結果詳細モーダルもUR表記へ補正
  if (typeof window.goOpenResultDetail === "function" && !window.goOpenResultDetail._urPatched) {
    const origDet = window.goOpenResultDetail;
    window.goOpenResultDetail = function(idx) {
      const r = origDet.apply(this, arguments);
      const entry = goActiveSeq?.results?.[idx];
      const modal = document.getElementById("modal-go-detail");
      if (modal && entry?.kind === "char" && window.getDisplayRarity(entry.item) === "UR") {
        modal.querySelectorAll(".rank-pill").forEach(p => {
          if (p.textContent.includes("SSR")) {
            p.textContent = "🌌 限定UR";
            p.classList.add("rank-pill-ur");
          }
        });
      }
      return r;
    };
    window.goOpenResultDetail._urPatched = true;
    try { goOpenResultDetail = window.goOpenResultDetail; } catch (_) {}
  }

  // 提供割合モーダル（📊 確率）をUR＆150連/80連新基準へ更新
  window.goOpenRatesModal = function() {
    let modal = document.getElementById("modal-go-rates");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-go-rates";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1300";
      modal.onclick = () => modal.classList.remove("active");
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="text-align:left;">
        <div class="top-row" style="margin-bottom:8px;">
          <strong style="font-size:14px;">📊 スカウト提供割合 ＆ 天井仕様</strong>
          <button class="btn-xs" onclick="document.getElementById('modal-go-rates').classList.remove('active')">✕</button>
        </div>
        <div class="wk-step">
          <strong>🌌 限定URピックアップ ／ 中旬復刻スカウト</strong><br>
          ・最高レア合計：<strong>0.80%</strong>（120連目から確率上昇・<strong>150連で確定</strong>）<br>
          　├ <strong style="color:#ff4da6;">限定UR（ピックアップ）</strong>：<strong>0.40%</strong>（すり抜け時は次回最高レア100%限定UR確定）<br>
          　└ <strong style="color:#f3cf00;">恒常SSR</strong>：<strong>0.40%</strong><br>
          ・SR：<strong>6.20%</strong>（10連ごとにSR以上1枠確定）<br>
          ・R：48.00% ／ N：45.00%
        </div>
        <div class="wk-step">
          <strong>🛰️ 恒常クリアラー隊員招集</strong><br>
          ・恒常SSR：<strong>0.80%</strong>（120連目から確率上昇・<strong>150連でSSR確定</strong>）<br>
          ・SR：<strong>6.20%</strong> ／ R：48.00% ／ N：45.00%（※限定URは含まれません）
        </div>
        <div class="wk-step">
          <strong>🃏 戦術カードパック</strong><br>
          ・SSR：<strong>0.70%</strong>（65パックから確率上昇・<strong>80パックでSSR確定</strong>）<br>
          ・SR：<strong>5.80%</strong>（10連ごとにSR以上1枠確定）<br>
          ・R：46.50% ／ N：47.00%
        </div>
        <div class="wk-step">
          <strong>✨ 重複・完凸変換ルール</strong><br>
          ・所持済み隊員は自動で<strong>専用記憶+1</strong>（隊員詳細で手動限界突破）<br>
          ・完凸（＋5）超過時は<strong>💠スター・クレスト</strong>へ自動変換（限定UR:+80 / SSR:+50 / SR:+15 / R:+5 / N:+2）<br>
          ・Lv.5到達済みカードもクレストへ自動変換（SSR:+30 / SR:+10 / R:+3 / N:+1）
        </div>
      </div>
    `;
    modal.classList.add("active");
    if (typeof playSfx === "function") playSfx("tap");
  };
  try { goOpenRatesModal = window.goOpenRatesModal; } catch (_) {}

  // 排出一覧モーダル＆プレビュー詳細のUR表記パッチ
  if (typeof window.openGachaCharPreview === "function" && !window.openGachaCharPreview._urPreviewPatched) {
    const origPrev = window.openGachaCharPreview;
    window.openGachaCharPreview = function(charId) {
      const r = origPrev.apply(this, arguments);
      const modal = document.getElementById("modal-go-preview-detail");
      if (modal && window.getDisplayRarity(charId, { rank: 4 }) === "UR" && window.isUrCharacter(charId)) {
        modal.querySelectorAll(".rank-pill").forEach(p => {
          if (p.textContent.includes("SSR")) {
            p.textContent = "🌌 限定UR";
            p.classList.add("rank-pill-ur");
          }
        });
      }
      return r;
    };
    window.openGachaCharPreview._urPreviewPatched = true;
  }

  // 排出一覧モーダル描画後に限定PUキャラのセクション・表記をURへ整形
  function patchLineupModalUrLabels() {
    const modal = document.getElementById("modal-go-lineup");
    if (!modal || !modal.classList.contains("active")) return;
    if (goCurrentTab === "card_pack" || goCurrentTab === "standard") return;

    modal.querySelectorAll("strong").forEach(el => {
      if (el.textContent.includes("SSR隊員")) {
        el.textContent = el.textContent.replace("SSR隊員", "🌌 UR・SSR隊員");
      }
    });
    modal.querySelectorAll("span").forEach(el => {
      if (el.textContent.trim() === "PU") {
        el.textContent = "🌌UR・PU";
        el.classList.add("rank-pill-ur");
      }
      if (el.textContent.includes("SSR：0.80%")) {
        el.textContent = "🌌限定UR 0.40% ＋ SSR 0.40%";
      }
    });
  }

  if (typeof window.openGachaLineupModal === "function" && !window.openGachaLineupModal._urPatched) {
    const origLu = window.openGachaLineupModal;
    window.openGachaLineupModal = function() {
      const r = origLu.apply(this, arguments);
      setTimeout(patchLineupModalUrLabels, 0);
      return r;
    };
    window.openGachaLineupModal._urPatched = true;
  }
  if (typeof window.setGachaLineupRarFilter === "function" && !window.setGachaLineupRarFilter._urPatched) {
    const origF = window.setGachaLineupRarFilter;
    window.setGachaLineupRarFilter = function() {
      const r = origF.apply(this, arguments);
      setTimeout(patchLineupModalUrLabels, 0);
      return r;
    };
    window.setGachaLineupRarFilter._urPatched = true;
  }

  // 起動時にフック適用
  const boot = () => {
    hookUiUrDisplay();
    patchGachaViewForUrAndRates();
    applyUrBadgesToSquadAndDetail();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 80));
  else setTimeout(boot, 80);
})();
