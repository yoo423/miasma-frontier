// =========================================================
// 👥 小隊プリセット完全システム（隊員編成画面・即時再描画＆完全連動版）
// =========================================================
(function installPartyPresetSystem() {
  const MAX_PARTY_PRESETS = 5;
  const DEFAULT_NAMES = ["第1小隊・主力", "第2小隊・ボス用", "第3小隊・レイド", "第4小隊・属性", "第5小隊・自由"];
  const PARTY_VIEW_NAMES = ["squad", "party", "growth", "chars", "team", "roster"];
  let _ppRefreshing = false;

  function ppEsc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function ppGetActiveViewName() {
    const el = document.querySelector(".view.active, section.active[id^='view-'], div.active[id^='view-']");
    if (!el || !el.id) return "";
    return el.id.replace(/^view-/, "");
  }

  function ppEnsurePresets() {
    if (typeof state === "undefined" || !state) return [];

    if (!Array.isArray(state.partyPresets) || state.partyPresets.length === 0) {
      const legacy = state.cfPresets || state.squadPresets || state.presets;
      if (Array.isArray(legacy) && legacy.length > 0) {
        state.partyPresets = legacy.map((item, idx) => {
          if (Array.isArray(item)) return { name: DEFAULT_NAMES[idx] || `小隊${idx + 1}`, party: [...item], deckIdx: -1 };
          if (item && typeof item === "object") {
            const p = Array.isArray(item.party) ? item.party : (Array.isArray(item.members) ? item.members : []);
            return {
              name: item.name || DEFAULT_NAMES[idx] || `小隊${idx + 1}`,
              party: [...p],
              deckIdx: typeof item.deckIdx === "number" ? item.deckIdx : -1
            };
          }
          return null;
        });
      } else {
        state.partyPresets = [];
      }
    }

    const curParty = Array.isArray(state.party) && state.party.length > 0 ? [...state.party] : ["protagonist"];
    const curDeck = typeof state.activeDeckIdx === "number" ? state.activeDeckIdx : 0;

    for (let i = 0; i < MAX_PARTY_PRESETS; i++) {
      const raw = state.partyPresets[i];
      if (!raw) {
        state.partyPresets[i] = {
          name: DEFAULT_NAMES[i],
          party: i === 0 ? [...curParty] : [],
          deckIdx: i === 0 ? curDeck : -1
        };
      } else if (Array.isArray(raw)) {
        state.partyPresets[i] = { name: DEFAULT_NAMES[i], party: [...raw], deckIdx: -1 };
      } else {
        if (!raw.name) raw.name = DEFAULT_NAMES[i];
        if (!Array.isArray(raw.party)) raw.party = Array.isArray(raw.members) ? [...raw.members] : [];
        if (typeof raw.deckIdx !== "number") raw.deckIdx = -1;
      }
    }
    state.partyPresets.length = MAX_PARTY_PRESETS;
    if (typeof state.activePartyPresetIdx !== "number") state.activePartyPresetIdx = 0;

    // 既存プリセット領域がある場合は同期しておく
    if (Array.isArray(state.cfPresets)) {
      state.cfPresets = state.partyPresets.map(p => ({ name: p.name, party: [...p.party], deckIdx: p.deckIdx }));
    }
    return state.partyPresets;
  }

  function ppApplyPartyIds(nextIds) {
    if (!state) return;
    if (Array.isArray(state.party)) {
      state.party.splice(0, state.party.length, ...nextIds);
    } else {
      state.party = [...nextIds];
    }
  }

  function ppRefreshPartyUI() {
    if (_ppRefreshing) return;
    _ppRefreshing = true;
    try {
      if (typeof saveGame === "function") saveGame();
      if (typeof renderTopBar === "function") renderTopBar();

      const curView = ppGetActiveViewName();

      // 1. 現在開いている画面の公式切替関数（switchView）で画面全体を再描画
      if (curView && PARTY_VIEW_NAMES.includes(curView) && typeof window.switchView === "function") {
        try { window.switchView(curView); } catch (_) {}
      }

      // 2. 編成画面の各種描画関数を正しい順序（本体→エディタ→一覧補強）で実行
      const baseRenderers = [
        "renderSquadView",
        "renderGrowthView",
        "renderPartyView",
        "renderRosterView",
        "renderCharsView",
        "renderTeamView",
        "renderSquad",
        "renderParty",
        "renderRoster"
      ];
      baseRenderers.forEach(fn => {
        if (typeof window[fn] === "function") {
          try { window[fn](); } catch (_) {}
        }
      });

      ["renderPartyEditor", "enhanceSquadRosterList", "renderBattlePrep", "cfRenderHomeWidgets"].forEach(fn => {
        if (typeof window[fn] === "function") {
          try { window[fn](); } catch (_) {}
        }
      });
    } finally {
      _ppRefreshing = false;
      setTimeout(() => {
        ppRenderQuickBar();
        ppRenderModal();
      }, 40);
    }
  }

  function ppSaveCurrentToPreset(idx) {
    const list = ppEnsurePresets();
    if (!list[idx]) return;
    const curParty = Array.isArray(state.party) && state.party.length > 0 ? [...state.party] : ["protagonist"];
    list[idx].party = [...curParty];
    list[idx].deckIdx = typeof state.activeDeckIdx === "number" ? state.activeDeckIdx : 0;
    state.activePartyPresetIdx = idx;

    if (typeof playSfx === "function") playSfx("gift");
    ppRefreshPartyUI();
    if (typeof showToast === "function") {
      showToast(`💾 『${list[idx].name}』に現在の小隊編成＆デッキを保存しました！`);
    }
  }

  function ppLoadPreset(idx, withDeck = true, closeModal = false) {
    const list = ppEnsurePresets();
    const p = list[idx];
    if (!p || !Array.isArray(p.party) || p.party.length === 0) {
      if (typeof showToast === "function") showToast("この枠はまだ未登録です。『現在編成を上書保存』を押してください");
      return;
    }

    const ownedSet = new Set(["protagonist", ...(state.ownedChars || [])]);
    const valid = [];
    p.party.forEach(id => {
      if (ownedSet.has(id) && !valid.includes(id) && valid.length < 4) {
        valid.push(id);
      }
    });
    if (valid.length === 0) valid.push("protagonist");

    ppApplyPartyIds(valid);
    state.activePartyPresetIdx = idx;

    if (withDeck && p.deckIdx >= 0 && Array.isArray(state.deckSlots) && state.deckSlots[p.deckIdx]) {
      state.activeDeckIdx = p.deckIdx;
      state.tacticDeck = state.deckSlots[p.deckIdx].cards;
    }

    if (closeModal) {
      document.getElementById("modal-party-presets")?.classList.remove("active");
    }

    if (typeof playSfx === "function") playSfx("switch");
    ppRefreshPartyUI();

    if (typeof showToast === "function") {
      const chars = window.MF_DATA?.CHARACTERS || {};
      const memberStr = valid.map(id => chars[id]?.name || id).join("・");
      showToast(`👥 『${p.name}』へ切替！（${memberStr}）`);
    }
  }

  function ppRenamePreset(idx) {
    const list = ppEnsurePresets();
    const p = list[idx];
    if (!p) return;
    const next = prompt("プリセット名を入力してください（最大12文字）：", p.name);
    if (!next || !next.trim()) return;
    p.name = next.trim().slice(0, 12);
    if (typeof playSfx === "function") playSfx("tap");
    ppRefreshPartyUI();
    if (typeof showToast === "function") showToast(`✏️ プリセット名を『${p.name}』へ変更しました`);
  }

  function ppCalcPresetPower(partyIds) {
    if (!Array.isArray(partyIds) || typeof calcCharPower !== "function") return 0;
    return partyIds.reduce((s, id) => s + Number(calcCharPower(id) || 0), 0);
  }

  function ppOpenPresetModal() {
    ppEnsurePresets();
    document.getElementById("modal-cf-presets")?.classList.remove("active");

    let modal = document.getElementById("modal-party-presets");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-party-presets";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1580";
      modal.onclick = () => modal.classList.remove("active");
      document.body.appendChild(modal);
    }
    modal.classList.add("active");
    ppRenderModal();
    if (typeof playSfx === "function") playSfx("switch");
  }

  function ppRenderModal() {
    const modal = document.getElementById("modal-party-presets");
    if (!modal || !modal.classList.contains("active")) return;
    const list = ppEnsurePresets();
    const chars = window.MF_DATA?.CHARACTERS || {};
    const curPartyNames = (state.party || []).map(id => chars[id]?.name || id).join("・");

    modal.innerHTML = `
      <div class="modal-box" onclick="event.stopPropagation()" style="max-height:86dvh; display:flex; flex-direction:column;">
        <div class="top-row" style="margin-bottom:6px;">
          <strong style="font-size:14.5px;">👥 小隊プリセット（最大5枠）</strong>
          <button class="btn-xs" onclick="document.getElementById('modal-party-presets').classList.remove('active')">閉じる ✕</button>
        </div>
        <div style="font-size:10.5px; color:var(--muted); background:var(--surface-sub); border-radius:8px; padding:6px 8px; margin-bottom:8px; text-align:left;">
          現在の出撃小隊：<strong>${ppEsc(curPartyNames)}</strong>（総戦力 ${ppCalcPresetPower(state.party).toLocaleString()}）
        </div>
        <div style="flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:7px;">
          ${list.map((p, idx) => {
            const hasSaved = Array.isArray(p.party) && p.party.length > 0;
            const isSameAsNow = hasSaved && JSON.stringify(p.party) === JSON.stringify(state.party || []);
            const names = hasSaved
              ? p.party.map(id => `${chars[id]?.emoji || "👤"}${chars[id]?.name || id}`).join(" / ")
              : "（未保存：下のボタンで現在編成を登録）";
            const pwr = hasSaved ? ppCalcPresetPower(p.party) : 0;
            const deckLbl = (p.deckIdx >= 0 && state.deckSlots?.[p.deckIdx]?.name)
              ? `🃏 ${state.deckSlots[p.deckIdx].name}`
              : "";
            return `
              <div style="background:var(--surface-sub); border:1.5px solid ${isSameAsNow ? "#18b88a" : "var(--border)"}; border-radius:10px; padding:8px 9px; text-align:left;">
                <div class="top-row" style="margin-bottom:3px; gap:6px;">
                  <strong style="font-size:12px;">${isSameAsNow ? "✅ " : ""}[${idx + 1}] ${ppEsc(p.name)}</strong>
                  <div style="display:flex; gap:4px; align-items:center;">
                    ${hasSaved ? `<span class="tag" style="font-size:9.5px;">戦力 ${pwr.toLocaleString()}</span>` : ""}
                    <button class="btn-xs" style="font-size:9.5px; padding:2px 6px;" onclick="ppRenamePreset(${idx})">✏️</button>
                  </div>
                </div>
                <div style="font-size:10.5px; color:var(--ink); margin-bottom:3px; line-height:1.4;">${ppEsc(names)}</div>
                ${deckLbl ? `<div style="font-size:9.5px; color:var(--muted); margin-bottom:5px;">連動デッキ：${ppEsc(deckLbl)}</div>` : `<div style="height:4px;"></div>`}
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px;">
                  <button class="btn-xs ${hasSaved ? "btn-primary" : ""}" style="padding:6px;" ${hasSaved ? "" : "disabled"} onclick="ppLoadPreset(${idx}, true, true)">
                    🚀 この小隊を呼出
                  </button>
                  <button class="btn-xs btn-accent2" style="padding:6px;" onclick="ppSaveCurrentToPreset(${idx})">
                    💾 現在編成を上書保存
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function ppFindPartyViewContainer(preferredViewName = "") {
    if (preferredViewName && PARTY_VIEW_NAMES.includes(preferredViewName)) {
      const el = document.getElementById(`view-${preferredViewName}`);
      if (el) return el;
    }
    const cur = ppGetActiveViewName();
    if (cur && PARTY_VIEW_NAMES.includes(cur)) {
      const el = document.getElementById(`view-${cur}`);
      if (el) return el;
    }
    for (const name of PARTY_VIEW_NAMES) {
      const el = document.getElementById(`view-${name}`);
      if (el) return el;
    }
    return (
      document.getElementById("party-slots")?.closest(".view, section") ||
      document.getElementById("squad-party-slots")?.closest(".view, section") ||
      null
    );
  }

  function ppRenderQuickBar(preferredViewName = "") {
    if (typeof state === "undefined" || !state) return;
    const view = ppFindPartyViewContainer(preferredViewName);
    if (!view) return;

    const list = ppEnsurePresets();
    let bar = document.getElementById("pp-quick-preset-bar");
    if (bar && bar.parentNode !== view) {
      bar.remove();
      bar = null;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "pp-quick-preset-bar";
      bar.className = "card";
      bar.style.cssText = "padding:8px 9px; margin-bottom:8px;";
      view.prepend(bar);
    }

    bar.innerHTML = `
      <div class="top-row" style="margin-bottom:5px;">
        <strong style="font-size:11.5px;">👥 小隊プリセット切替</strong>
        <button class="btn-xs btn-accent2" style="font-size:10px; padding:3px 8px;" onclick="cfOpenPresetModal()">💾 保存・編集</button>
      </div>
      <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:4px;">
        ${list.map((p, idx) => {
          const hasSaved = Array.isArray(p.party) && p.party.length > 0;
          const active = hasSaved && JSON.stringify(p.party) === JSON.stringify(state.party || []);
          return `
            <button class="btn-xs ${active ? "btn-primary" : ""}" style="padding:5px 2px; font-size:9.5px; opacity:${hasSaved ? 1 : 0.55}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"
                    onclick="${hasSaved ? `ppLoadPreset(${idx}, true, false)` : "cfOpenPresetModal()"}">
              ${idx + 1}:${ppEsc(p.name.slice(0, 4))}
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  function bindGlobalPresetFunctions() {
    window.openPresetModal = ppOpenPresetModal;
    window.openPartyPresetModal = ppOpenPresetModal;
    window.cfOpenPresetModal = ppOpenPresetModal;
    window.cfSavePreset = ppSaveCurrentToPreset;
    window.cfLoadPreset = (idx) => ppLoadPreset(idx, true, true);

    try { cfOpenPresetModal = ppOpenPresetModal; } catch (_) {}
    try { cfSavePreset = ppSaveCurrentToPreset; } catch (_) {}
    try { cfLoadPreset = (idx) => ppLoadPreset(idx, true, true); } catch (_) {}

    window.ppSaveCurrentToPreset = ppSaveCurrentToPreset;
    window.ppLoadPreset = ppLoadPreset;
    window.ppRenamePreset = ppRenamePreset;
    window.ppRenderQuickBar = ppRenderQuickBar;

    ["renderSquadView", "renderGrowthView", "renderPartyView", "renderPartyEditor", "renderCharsView", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._ppHooked) {
        const orig = window[fnName];
        window[fnName] = function(arg) {
          const r = orig.apply(this, arguments);
          if (!_ppRefreshing) {
            const target = fnName === "switchView" ? String(arg || "") : "";
            setTimeout(() => ppRenderQuickBar(target), 30);
          }
          return r;
        };
        window[fnName]._ppHooked = true;
      }
    });

    ppRenderQuickBar();
  }

  bindGlobalPresetFunctions();
  window.addEventListener("DOMContentLoaded", () => {
    bindGlobalPresetFunctions();
    setTimeout(bindGlobalPresetFunctions, 250);
  });
  window.addEventListener("load", () => {
    bindGlobalPresetFunctions();
    setTimeout(bindGlobalPresetFunctions, 400);
  });
})();
