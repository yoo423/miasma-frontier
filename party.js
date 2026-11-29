// =========================================================
// 👥 小隊プリセット完全システム（最大5枠：保存・ワンタップ切替・デッキ連動）
// =========================================================
(function installPartyPresetSystem() {
  const MAX_PARTY_PRESETS = 5;
  const DEFAULT_NAMES = ["第1小隊・主力", "第2小隊・ボス用", "第3小隊・レイド", "第4小隊・属性", "第5小隊・自由"];

  function ppEsc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function ppEnsurePresets() {
    if (typeof state === "undefined" || !state) return [];
    if (!Array.isArray(state.partyPresets)) state.partyPresets = [];

    // 既存フォーマット（配列のみ／オブジェクト形式）を安全に5枠へ正規化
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
    return state.partyPresets;
  }

  function ppRefreshPartyUI() {
    if (typeof saveGame === "function") saveGame();
    if (typeof renderTopBar === "function") renderTopBar();
    ["renderPartyView", "renderTeamView", "renderSquadView", "renderCharsView"].forEach(fn => {
      if (typeof window[fn] === "function") {
        try { window[fn](); } catch (_) {}
      }
    });
    if (typeof window.cfRenderHomeWidgets === "function") {
      try { window.cfRenderHomeWidgets(); } catch (_) {}
    }
    ppRenderQuickBar();
    ppRenderModal();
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

  function ppLoadPreset(idx, withDeck = true) {
    const list = ppEnsurePresets();
    const p = list[idx];
    if (!p || !Array.isArray(p.party) || p.party.length === 0) {
      if (typeof showToast === "function") showToast("この枠はまだ未登録です。『現在編成を保存』を押してください");
      return;
    }

    const ownedSet = new Set(["protagonist", ...(state.ownedChars || [])]);
    const valid = p.party.filter(id => ownedSet.has(id)).slice(0, 4);
    if (valid.length === 0) valid.push("protagonist");

    state.party = [...valid];
    state.activePartyPresetIdx = idx;

    // 紐づけデッキがあれば同時に切替
    if (withDeck && p.deckIdx >= 0 && Array.isArray(state.deckSlots) && state.deckSlots[p.deckIdx]) {
      state.activeDeckIdx = p.deckIdx;
      state.tacticDeck = state.deckSlots[p.deckIdx].cards;
    }

    if (typeof playSfx === "function") playSfx("switch");
    ppRefreshPartyUI();
    if (typeof showToast === "function") {
      const deckName = (withDeck && p.deckIdx >= 0 && state.deckSlots?.[p.deckIdx]?.name)
        ? `（デッキ：${state.deckSlots[p.deckIdx].name}）`
        : "";
      showToast(`👥 『${p.name}』へ小隊を切り替えました！${deckName}`);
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
    let modal = document.getElementById("modal-party-presets");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modal-party-presets";
      modal.className = "modal-overlay";
      modal.style.zIndex = "1580";
      modal.onclick = () => modal.classList.remove("active");
      document.body.appendChild(modal);
    }
    ppRenderModal();
    modal.classList.add("active");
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
            const isActive = state.activePartyPresetIdx === idx && hasSaved;
            const names = hasSaved
              ? p.party.map(id => `${chars[id]?.emoji || "👤"}${chars[id]?.name || id}`).join(" / ")
              : "（未保存：下のボタンで現在編成を登録）";
            const pwr = hasSaved ? ppCalcPresetPower(p.party) : 0;
            const deckLbl = (p.deckIdx >= 0 && state.deckSlots?.[p.deckIdx]?.name)
              ? `🃏 ${state.deckSlots[p.deckIdx].name}`
              : "";
            return `
              <div style="background:var(--surface-sub); border:1.5px solid ${isActive ? "#18b88a" : "var(--border)"}; border-radius:10px; padding:8px 9px; text-align:left;">
                <div class="top-row" style="margin-bottom:3px; gap:6px;">
                  <strong style="font-size:12px;">${isActive ? "✅ " : ""}[${idx + 1}] ${ppEsc(p.name)}</strong>
                  <div style="display:flex; gap:4px; align-items:center;">
                    ${hasSaved ? `<span class="tag" style="font-size:9.5px;">戦力 ${pwr.toLocaleString()}</span>` : ""}
                    <button class="btn-xs" style="font-size:9.5px; padding:2px 6px;" onclick="ppRenamePreset(${idx})">✏️</button>
                  </div>
                </div>
                <div style="font-size:10.5px; color:var(--ink); margin-bottom:3px; line-height:1.4;">${ppEsc(names)}</div>
                ${deckLbl ? `<div style="font-size:9.5px; color:var(--muted); margin-bottom:5px;">連動デッキ：${ppEsc(deckLbl)}</div>` : `<div style="height:4px;"></div>`}
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px;">
                  <button class="btn-xs ${hasSaved ? "btn-primary" : ""}" style="padding:6px;" ${hasSaved ? "" : "disabled"} onclick="ppLoadPreset(${idx}, true)">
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

  // 編成画面（#view-party 等）の先頭にワンタップ切替バーを自動配置
  function ppRenderQuickBar() {
    const view =
      document.getElementById("view-party") ||
      document.getElementById("view-team") ||
      document.getElementById("view-chars");
    if (!view || typeof state === "undefined" || !state) return;

    const list = ppEnsurePresets();
    let bar = document.getElementById("pp-quick-preset-bar");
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
        <button class="btn-xs btn-accent2" style="font-size:10px; padding:3px 8px;" onclick="openPresetModal()">💾 保存・編集</button>
      </div>
      <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:4px;">
        ${list.map((p, idx) => {
          const hasSaved = Array.isArray(p.party) && p.party.length > 0;
          const active = state.activePartyPresetIdx === idx && hasSaved;
          return `
            <button class="btn-xs ${active ? "btn-primary" : ""}" style="padding:5px 2px; font-size:9.5px; opacity:${hasSaved ? 1 : 0.55}; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;"
                    onclick="${hasSaved ? `ppLoadPreset(${idx}, true)` : "openPresetModal()"}">
              ${idx + 1}:${ppEsc(p.name.slice(0, 4))}
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  // 既存の openPresetModal / partyPreset 関数を正式実装で上書き
  window.openPresetModal = ppOpenPresetModal;
  window.openPartyPresetModal = ppOpenPresetModal;
  window.ppSaveCurrentToPreset = ppSaveCurrentToPreset;
  window.ppLoadPreset = ppLoadPreset;
  window.ppRenamePreset = ppRenamePreset;
  window.ppRenderQuickBar = ppRenderQuickBar;

  function installHooks() {
    ["renderPartyView", "renderTeamView", "renderCharsView", "switchView"].forEach(fnName => {
      if (typeof window[fnName] === "function" && !window[fnName]._ppHooked) {
        const orig = window[fnName];
        window[fnName] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(ppRenderQuickBar, 40);
          return r;
        };
        window[fnName]._ppHooked = true;
      }
    });
    ppRenderQuickBar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(installHooks, 180));
  } else {
    setTimeout(installHooks, 180);
  }
})();
