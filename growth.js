let editingSlotIndex = null;
let selectedDetailCharId = "protagonist";

function getLevelUpCost(currentLv) {
  if (currentLv < 20) return { books: 1 + Math.floor(currentLv / 5), credits: 150 * currentLv };
  if (currentLv < 60) return { books: 4 + Math.floor((currentLv - 20) / 3), credits: 450 * currentLv };
  if (currentLv < 80) return { books: 18 + (currentLv - 60), credits: 1200 * currentLv };
  return { books: 45 + (currentLv - 80) * 3, credits: 3500 * currentLv };
}

function getRankCap(rank) {
  return [20, 40, 60, 80, 100][rank] || 20;
}

function getAscensionCost(rank) {
  const table = [
    { cores: 3,  credits: 3000,  reqPower: 120, trialName: "第1試練：草原の結晶獣" },
    { cores: 8,  credits: 10000, reqPower: 320, trialName: "第2試練：峡谷の雷翼獣" },
    { cores: 18, credits: 30000, reqPower: 650, trialName: "第3試練：氷結の守護機" },
    { cores: 35, credits: 80000, reqPower: 1100, trialName: "最終試練：マスター領域覚醒" }
  ];
  return table[rank] || null;
}

function getSkillTreeStage(charId) {
  state.skillTrees = state.skillTrees || {};
  return state.skillTrees[charId] || 0;
}

function calcCharPower(charId) {
  const ch = getCharProfile(charId);
  const lv = state.charLevels[charId] || 1;
  const rank = state.charRanks[charId] || 0;
  const dupe = state.charDupes[charId] || 0;
  const nodes = window.MF_DATA.SKILL_TREE_NODES || [];
  const treeBonus = nodes.slice(0, getSkillTreeStage(charId)).reduce((s, n) => s + n.powerBonus, 0);
  const rarityMult = ch.rarity === "SSR" ? 1.35 : (ch.rarity === "SR" ? 1.18 : (ch.rarity === "R" ? 1.05 : 1.0));
  return Math.round((80 + lv * 14 + rank * 45 + treeBonus) * rarityMult * (1 + dupe * 0.08));
}

function getCharStats(charId) {
  const power = calcCharPower(charId);
  return {
    power,
    hp: Math.round(power * 3.2),
    atk: Math.round(power * 0.42),
    def: Math.round(power * 0.24)
  };
}

// 編成中のキャラ（1枠目〜4枠目）を必ず一番上から順番に並べ、その下に控えをレア度＆Lv順で表示
function getSortedOwnedIds() {
  const rarityOrder = { SSR: 0, SR: 1, R: 2, N: 3 };
  const party = state?.party || [];
  return [...(state?.ownedChars || [])].sort((a, b) => {
    const pa = party.indexOf(a);
    const pb = party.indexOf(b);
    if (pa >= 0 && pb >= 0) return pa - pb;
    if (pa >= 0) return -1;
    if (pb >= 0) return 1;
    if (a === "protagonist") return -1;
    if (b === "protagonist") return 1;
    const ca = getCharProfile(a), cb = getCharProfile(b);
    const rDiff = (rarityOrder[ca.rarity] ?? 9) - (rarityOrder[cb.rarity] ?? 9);
    if (rDiff !== 0) return rDiff;
    return (state.charLevels?.[cb.id] || 1) - (state.charLevels?.[ca.id] || 1);
  });
}

function renderPartyEditor() {
  const box = document.getElementById("sq-party-editor");
  if (!box) return;
  const party = state.party || [];

  // 上部の操作ガイドバー（編成方法をわかりやすく常時表示）
  let guide = document.getElementById("sq-party-guide");
  if (!guide) {
    guide = document.createElement("div");
    guide.id = "sq-party-guide";
    box.parentNode.insertBefore(guide, box);
  }

  const res = window.MF_COMMANDER?.calcResonance ? window.MF_COMMANDER.calcResonance(party) : { active: [] };
  const resText = res.active.length
    ? `⚡ 共鳴中：${res.active.map(r => r.icon + r.name).join("・")}`
    : "⚡ 同属性2人 or 4属性で共鳴発動";

  guide.innerHTML = `
    <div style="background:var(--surface-sub); border:1.5px solid ${editingSlotIndex !== null ? "#ff7b39" : "var(--border)"}; border-radius:10px; padding:7px 9px; margin-bottom:7px; text-align:left;">
      <div class="top-row" style="gap:6px;">
        <strong style="font-size:11px; color:${editingSlotIndex !== null ? "#ff7b39" : "var(--ink)"};">
          ${editingSlotIndex !== null
            ? `👇 枠${editingSlotIndex + 1}に入れる隊員を下のリストから選んでください`
            : "💡 編成方法：下の隊員の『＋編成』ボタン、または上の枠をタップ！"}
        </strong>
        ${editingSlotIndex !== null
          ? `<button class="btn-xs" onclick="editingSlotIndex=null; renderPartyEditor(); enhanceSquadRosterList();">キャンセル</button>`
          : (typeof cfOpenPresetModal === "function" ? `<button class="btn-xs btn-primary" onclick="cfOpenPresetModal()">プリセット</button>` : "")}
      </div>
      <div style="font-size:10px; color:var(--muted); margin-top:3px; font-weight:800;">${resText}</div>
    </div>
  `;

  box.innerHTML = [0, 1, 2, 3].map(idx => {
    const id = party[idx];
    const isEditing = editingSlotIndex === idx;
    if (!id) {
      return `
        <div class="party-slot ${isEditing ? "selected" : ""}"
             style="${isEditing ? "background:var(--accent); color:#121318;" : "border-style:dashed; opacity:0.85;"}"
             onclick="openSlotPicker(${idx})">
          <span class="slot-icon">➕</span>
          <div style="font-size:10.5px; font-weight:900;">枠${idx + 1} 空き</div>
          <div style="font-size:9px; margin-top:2px;">タップで編成</div>
        </div>
      `;
    }
    const m = getCharProfile(id);
    const el = window.MF_DATA.ELEMENTS[m.element];
    const lv = state.charLevels[id] || 1;
    const iconHtml = window.MF_SPRITES?.portraitHTML
      ? `<div style="width:40px; height:40px; margin:0 auto 2px; border-radius:8px; overflow:hidden;">${window.MF_SPRITES.portraitHTML(m, "icon")}</div>`
      : `<span class="slot-icon">${m.emoji}</span>`;
    return `
      <div class="party-slot ${isEditing ? "selected" : ""}"
           style="${isEditing ? "background:var(--accent); color:#121318; box-shadow:0 0 0 2px #ff7b39;" : ""}"
           onclick="openSlotPicker(${idx})">
        <div style="font-size:8.5px; font-weight:900; margin-bottom:2px; color:${isEditing ? "#121318" : (idx === 0 ? "#ff9f1c" : "var(--accent)")};">
          ${idx === 0 ? "👑 1枠・リーダー" : `⚔️ ${idx + 1}枠目`}
        </div>
        ${iconHtml}
        <div style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-weight:900; font-size:11px;">${escapeHtml(m.name)}</div>
        <div style="font-size:9.5px; opacity:0.9;">${el.icon} Lv.${lv}</div>
        <div style="font-size:8.5px; margin-top:2px; font-weight:900; opacity:0.85;">${isEditing ? "選択中▼" : "🔄 変更"}</div>
      </div>
    `;
  }).join("");

  const picker = document.getElementById("sq-slot-picker");
  if (!picker) return;
  if (editingSlotIndex === null) { picker.style.display = "none"; return; }
  picker.style.display = "block";
  const candidates = getSortedOwnedIds().filter(id => !party.includes(id) || party[editingSlotIndex] === id);
  picker.innerHTML = `
    <div class="top-row" style="margin-bottom:6px;">
      <strong style="font-size:11.5px;">🔄 枠${editingSlotIndex + 1}に編成する隊員を選択：</strong>
      <button class="btn-xs" onclick="editingSlotIndex=null; renderPartyEditor(); enhanceSquadRosterList();">閉じる</button>
    </div>
    <div class="chip-grid">
      ${candidates.map(id => {
        const c = getCharProfile(id);
        const el = window.MF_DATA.ELEMENTS[c.element];
        const isCur = party[editingSlotIndex] === id;
        return `
          <button class="select-chip ${isCur ? "selected" : ""}"
                  onclick="assignPartySlot(${editingSlotIndex}, '${id}')">
            ${c.emoji} <strong>${escapeHtml(c.name)}</strong> (${c.rarity})<br>
            <span style="font-size:10px;">${el.icon}${el.name} / Lv.${state.charLevels[id] || 1} ${isCur ? "・編成中" : ""}</span>
          </button>
        `;
      }).join("")}
    </div>
  `;
}

function openSlotPicker(idx) {
  playSfx("tap");
  editingSlotIndex = editingSlotIndex === idx ? null : idx;
  renderPartyEditor();
  enhanceSquadRosterList();
}

function assignPartySlot(slotIdx, charId) {
  state.party = state.party || [];
  const existIdx = state.party.indexOf(charId);
  if (existIdx >= 0 && existIdx !== slotIdx) {
    // すでに別枠にいる場合はスワップ（入れ替え）
    const prev = state.party[slotIdx];
    state.party[slotIdx] = charId;
    if (prev) state.party[existIdx] = prev;
  } else {
    state.party[slotIdx] = charId;
  }
  state.party = state.party.filter(Boolean).slice(0, 4);
  editingSlotIndex = null;
  saveGame();
  playSfx("switch");
  if (typeof renderSquadView === "function") renderSquadView();
  else renderPartyEditor();
  showToast(`⚔️ ${getCharProfile(charId).name} を枠${slotIdx + 1}に編成しました！`);
}

function removePartyMemberById(charId) {
  state.party = state.party || [];
  if (state.party.length <= 1) {
    playSfx("tap");
    showToast("小隊には最低1名の編成が必要です");
    return;
  }
  state.party = state.party.filter(id => id !== charId);
  editingSlotIndex = null;
  saveGame();
  playSfx("tap");
  if (typeof renderSquadView === "function") renderSquadView();
  else renderPartyEditor();
  showToast(`${getCharProfile(charId).name} を小隊から外しました`);
}

function quickAssignOrSwapChar(charId) {
  state.party = state.party || [];
  if (editingSlotIndex !== null) {
    assignPartySlot(editingSlotIndex, charId);
    return;
  }
  if (state.party.length < 4 && !state.party.includes(charId)) {
    assignPartySlot(state.party.length, charId);
    return;
  }
  // 4人編成済みの場合は、どの枠と入れ替えるか1タップで選べるモーダルを表示
  openQuickSwapModal(charId);
}

function openQuickSwapModal(charId) {
  const ch = getCharProfile(charId);
  const el = window.MF_DATA.ELEMENTS[ch.element];
  let modal = document.getElementById("modal-sq-quick-swap");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "modal-sq-quick-swap";
    modal.className = "modal-overlay";
    modal.style.zIndex = "1580";
    modal.onclick = () => modal.classList.remove("active");
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-box" onclick="event.stopPropagation()">
      <div class="top-row" style="margin-bottom:8px;">
        <strong style="font-size:14px;">🔄 どの枠と入れ替えますか？</strong>
        <button class="btn-xs" onclick="document.getElementById('modal-sq-quick-swap').classList.remove('active')">閉じる ✕</button>
      </div>
      <div style="font-size:11.5px; background:var(--surface-sub); border-radius:9px; padding:7px 9px; margin-bottom:9px; text-align:left;">
        編成する隊員：<strong>${el.icon} ${escapeHtml(ch.name)}</strong>（Lv.${state.charLevels[charId] || 1}）
      </div>
      <div style="display:flex; flex-direction:column; gap:6px;">
        ${(state.party || []).map((pid, idx) => {
          const pm = getCharProfile(pid);
          const pel = window.MF_DATA.ELEMENTS[pm.element];
          const isSame = pid === charId;
          return `
            <button class="btn-primary" style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; font-size:12px;"
                    ${isSame ? "disabled" : ""}
                    onclick="document.getElementById('modal-sq-quick-swap').classList.remove('active'); assignPartySlot(${idx}, '${charId}');">
              <span>${idx === 0 ? "👑 1枠・リーダー" : `⚔️ ${idx + 1}枠目`}：${pel.icon} ${escapeHtml(pm.name)}（Lv.${state.charLevels[pid] || 1}）</span>
              <span style="font-size:10.5px;">${isSame ? "現在ここ" : "入れ替える ▶"}</span>
            </button>
          `;
        }).join("")}
      </div>
    </div>
  `;
  modal.classList.add("active");
  playSfx("tap");
}

// 隊員一覧（#sq-roster-list）を「編成中（1〜4枠）→ 控え」の順に並び替え＆各カードに1タップ編成ボタンを追加
function enhanceSquadRosterList() {
  const roster = document.getElementById("sq-roster-list");
  if (!roster) return;

  // 既存の区切り見出しを除去
  roster.querySelectorAll(".sq-roster-divider").forEach(el => el.remove());

  const cards = Array.from(roster.children).filter(el => el.nodeType === 1);
  if (!cards.length) return;

  const party = state?.party || [];
  const sortedIds = getSortedOwnedIds();

  const items = cards.map(card => {
    const oc = card.getAttribute("onclick") || "";
    const html = card.innerHTML || "";
    const m = oc.match(/openCharDetail\(\s*['"]([^'"]+)['"]\s*\)/) || html.match(/openCharDetail\(\s*['"]([^'"]+)['"]\s*\)/);
    const charId = card.dataset.charId || (m ? m[1] : "");
    if (charId) card.dataset.charId = charId;
    const pIdx = party.indexOf(charId);
    const sIdx = sortedIds.indexOf(charId);
    return { card, charId, pIdx, sIdx: sIdx >= 0 ? sIdx : 999 };
  });

  // 編成中（枠1〜4順）が必ず一番上、その後に控え
  items.sort((a, b) => {
    if (a.pIdx >= 0 && b.pIdx >= 0) return a.pIdx - b.pIdx;
    if (a.pIdx >= 0) return -1;
    if (b.pIdx >= 0) return 1;
    return a.sIdx - b.sIdx;
  });

  const makeDivider = (label) => {
    const d = document.createElement("div");
    d.className = "sq-roster-divider";
    d.style.cssText = "grid-column:1 / -1; font-size:11px; font-weight:900; color:var(--accent); text-align:left; padding:5px 2px 2px; border-bottom:1.5px solid var(--border); margin-bottom:3px;";
    d.textContent = label;
    return d;
  };

  let addedPartyHdr = false;
  let addedBenchHdr = false;

  items.forEach(({ card, charId, pIdx }) => {
    if (pIdx >= 0 && !addedPartyHdr) {
      roster.appendChild(makeDivider(`⚔️ 編成中の小隊メンバー（${party.length} / 4枠）`));
      addedPartyHdr = true;
    } else if (pIdx < 0 && !addedBenchHdr) {
      roster.appendChild(makeDivider("📋 控えの隊員（『＋編成』で小隊へ／カードタップで育成・詳細）"));
      addedBenchHdr = true;
    }

    // 編成中カードを目立たせる枠線
    if (pIdx >= 0) {
      card.style.borderColor = pIdx === 0 ? "#ff9f1c" : "#18b88a";
      card.style.boxShadow = pIdx === 0 ? "0 0 0 1.5px rgba(255,159,28,0.45)" : "0 0 0 1.5px rgba(24,184,138,0.35)";
    } else {
      card.style.borderColor = "";
      card.style.boxShadow = "";
    }

    // 各カード下部にわかりやすい編成操作バーを配置
    card.querySelectorAll(".sq-quick-bar").forEach(b => b.remove());
    if (charId) {
      const bar = document.createElement("div");
      bar.className = "sq-quick-bar";
      bar.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:5px; margin-top:7px; padding-top:6px; border-top:1px dashed var(--border);";
      bar.onclick = (e) => e.stopPropagation();

      if (pIdx >= 0) {
        const slotLbl = pIdx === 0 ? "👑 1枠目・リーダー" : `⚔️ ${pIdx + 1}枠目 編成中`;
        bar.innerHTML = `
          <span class="tag" style="background:${pIdx === 0 ? "#ff9f1c" : "#18b88a"}; color:#fff; font-size:9.5px;">${slotLbl}</span>
          <div style="display:flex; gap:4px;">
            <button class="btn-xs" style="font-size:10px; padding:4px 7px;" onclick="event.stopPropagation(); openQuickSwapModal('${charId}')">🔄 枠移動</button>
            ${party.length > 1 ? `<button class="btn-xs" style="font-size:10px; padding:4px 7px;" onclick="event.stopPropagation(); removePartyMemberById('${charId}')">✕ 外す</button>` : ""}
            <button class="btn-xs btn-primary" style="font-size:10px; padding:4px 8px;" onclick="event.stopPropagation(); openCharDetail('${charId}')">育成 ▶</button>
          </div>
        `;
      } else {
        const assignLbl = editingSlotIndex !== null
          ? `✨ 枠${editingSlotIndex + 1}に入れる`
          : (party.length < 4 ? "＋ 小隊に入れる" : "＋ 小隊へ編成");
        bar.innerHTML = `
          <button class="btn-xs ${editingSlotIndex !== null ? "btn-accent2" : "btn-primary"}" style="flex:1; font-size:10.5px; padding:5px 8px;" onclick="event.stopPropagation(); quickAssignOrSwapChar('${charId}')">
            ${assignLbl}
          </button>
          <button class="btn-xs" style="font-size:10px; padding:5px 8px;" onclick="event.stopPropagation(); openCharDetail('${charId}')">育成・詳細 ▶</button>
        `;
      }
      card.appendChild(bar);
    }

    roster.appendChild(card);
  });
}

(function hookSquadViewEnhancer() {
  const attach = () => {
    if (typeof window.renderSquadView === "function" && !window.renderSquadView._sqEnhanced) {
      const orig = window.renderSquadView;
      window.renderSquadView = function() {
        const r = orig.apply(this, arguments);
        enhanceSquadRosterList();
        return r;
      };
      window.renderSquadView._sqEnhanced = true;
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(attach, 80));
  else setTimeout(attach, 80);
})();

window.quickAssignOrSwapChar = quickAssignOrSwapChar;
window.removePartyMemberById = removePartyMemberById;
window.openQuickSwapModal = openQuickSwapModal;
window.enhanceSquadRosterList = enhanceSquadRosterList;

function openCharDetail(charId) {
  selectedDetailCharId = charId;
  switchView("char_detail");
}

function cycleDetailChar(delta) {
  const list = getSortedOwnedIds();
  const idx = list.indexOf(selectedDetailCharId);
  selectedDetailCharId = list[(idx + delta + list.length) % list.length];
  playSfx("tap");
  renderCharDetailView();
}

function renderCharDetailView() {
  renderTopBar();
  if (!state.ownedChars.includes(selectedDetailCharId)) selectedDetailCharId = "protagonist";

  const id = selectedDetailCharId;
  const ch = getCharProfile(id);
  const el = window.MF_DATA.ELEMENTS[ch.element];
  const wp = window.MF_DATA.WEAPONS[ch.weapon];
  const lv = state.charLevels[id] || 1;
  const rank = state.charRanks[id] || 0;
  const dupe = state.charDupes[id] || 0;
  const cap = getRankCap(rank);
  const stats = getCharStats(id);
  const nextCost = getLevelUpCost(lv);
  const ascReq = getAscensionCost(rank);
  const list = getSortedOwnedIds();

  document.getElementById("cd-header-title").textContent = `${ch.name}（${list.indexOf(id) + 1} / ${list.length}）`;

  const line = ch.voiceLines?.[Math.floor(Math.random() * ch.voiceLines.length)] || "作戦準備完了です！";
  document.getElementById("cd-hero-box").innerHTML = `
    <div style="display:grid; grid-template-columns:138px 1fr; gap:10px; align-items:center;">
      <div class="portrait-frame" style="width:138px; height:180px;">
        <img src="${ch.image}" alt="${escapeHtml(ch.name)}"
             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
        <div class="portrait-fallback" style="display:none;">
          <span style="font-size:54px;">${ch.emoji}</span>
          <span style="font-size:11px; font-weight:900;">${escapeHtml(ch.name)}</span>
        </div>
      </div>
      <div>
        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap; margin-bottom:5px;">
          <span class="rank-pill" style="font-size:12px;">${ch.rarity} RANK</span>
          <span class="tag" style="background:#ffd13b;">凸 +${dupe} / 5</span>
        </div>
        <h3 style="margin:0 0 4px; font-size:18px;">${escapeHtml(ch.name)}</h3>
        <div style="font-size:11px; font-weight:900; margin-bottom:6px;">
          ${el.icon} ${el.name}属性 ｜ ${wp.icon} ${wp.name}<br>
          🏷️ ${ch.trait || "開拓隊員"}
        </div>
        <div class="speech-bubble" style="font-size:11px;" onclick="playSfx('switch'); renderCharDetailView();">
          💬「${escapeHtml(line)}」
        </div>
      </div>
    </div>
  `;

  const stars = Array.from({ length: 5 }, (_, i) => (i < dupe ? "★" : "☆")).join("");
  document.getElementById("cd-stats-box").innerHTML = `
    <div class="stat-grid">
      <div class="stat-cell"><span>戦力</span><strong>⚔️ ${stats.power}</strong></div>
      <div class="stat-cell"><span>HP</span><strong>💚 ${stats.hp}</strong></div>
      <div class="stat-cell"><span>攻撃力</span><strong>🔥 ${stats.atk}</strong></div>
      <div class="stat-cell"><span>防御力</span><strong>🛡️ ${stats.def}</strong></div>
    </div>
    <div style="font-size:11px; margin-top:8px; background:var(--surface-sub); padding:7px 9px; border-radius:10px;">
      <div><strong>限界突破：</strong><span style="color:#ff9f1c; font-size:13px;">${stars}</span>（全ステータス +${dupe * 8}%）</div>
      <div style="margin-top:3px;"><strong>🏭 拠点特技：</strong>${ch.campSkill}</div>
    </div>
  `;

  const pct = Math.min(100, Math.round((lv / cap) * 100));
  let growthControls = "";
  if (lv >= cap && ascReq) {
    growthControls = `
      <div style="font-size:11px; color:var(--accent-2); font-weight:900; margin-bottom:6px;">⚠️ 現在のレベル上限（Lv.${cap}）に到達しています！</div>
      <button class="btn-accent2" style="width:100%; padding:11px;" onclick="attemptAscensionTrial('${id}')">
        🏆 ${ascReq.trialName} に挑む<br>
        <span style="font-size:10px;">必要：💠コア ${ascReq.cores} / 🪙${ascReq.credits.toLocaleString()} / 推奨戦力 ${ascReq.reqPower}</span>
      </button>
    `;
  } else if (lv < 100) {
    growthControls = `
      <div style="font-size:11px; color:var(--muted); margin-bottom:6px;">
        所持素材：📘 作戦記録 <strong>${state.expBooks || 0}冊</strong> ｜ 🪙 <strong>${state.credits.toLocaleString()}</strong>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <button class="btn-primary" onclick="levelUpCharacter('${id}', 1)">
          +1 レベル強化<br><span style="font-size:10px;">記録${nextCost.books} / 🪙${nextCost.credits.toLocaleString()}</span>
        </button>
        <button onclick="levelUpCharacter('${id}', 5)">
          +5 まとめて強化<br><span style="font-size:10px;">上限Lv.${cap}まで</span>
        </button>
      </div>
    `;
  } else {
    growthControls = `<div class="tag" style="background:#ffd13b; font-size:13px;">👑 マスター領域 MAX Lv.100 達成！</div>`;
  }

  document.getElementById("cd-growth-box").innerHTML = `
    <div class="top-row" style="margin-bottom:4px;">
      <strong style="font-size:14px;">Lv.${lv} / ${cap}</strong>
      <span style="font-size:11px; color:var(--muted);">昇格ランク ${rank} / 4</span>
    </div>
    <div class="gauge-bar" style="margin-bottom:10px;"><div style="background:var(--accent); width:${pct}%;"></div></div>
    ${growthControls}
  `;

  renderSkillTreeBox(id);

  const protagBox = document.getElementById("cd-protag-box");
  if (ch.isProtagonist) {
    protagBox.style.display = "block";
    document.getElementById("cd-element-grid").innerHTML = Object.values(window.MF_DATA.ELEMENTS).map(e => `
      <button class="select-chip ${state.protagonistElement === e.id ? "selected" : ""}" onclick="setProtagonistElement('${e.id}')">
        ${e.icon} <strong>${e.name}</strong>
      </button>
    `).join("");
    document.getElementById("cd-weapon-grid").innerHTML = Object.values(window.MF_DATA.WEAPONS).map(w => `
      <button class="select-chip ${state.protagonistWeapon === w.id ? "selected" : ""}" onclick="setProtagonistWeapon('${w.id}')">
        ${w.icon} <strong>${w.name}</strong>
      </button>
    `).join("");
  } else {
    protagBox.style.display = "none";
  }
}

function renderSkillTreeBox(charId) {
  const box = document.getElementById("cd-skill-box");
  if (!box) return;
  const ch = getCharProfile(charId);
  const stage = getSkillTreeStage(charId);
  const nodes = window.MF_DATA.SKILL_TREE_NODES || [];
  const sk = ch.skills || { normal: "通常攻撃", active: "戦技", ult: "必殺連携" };

  const treeHtml = nodes.map((n, idx) => {
    const unlocked = idx < stage;
    const isNext = idx === stage;
    return `
      <div style="border:2px solid ${unlocked ? "#18b88a" : (isNext ? "#ff7b39" : "var(--border)")};
                  background:${unlocked ? "rgba(24,184,138,0.14)" : "var(--surface-sub)"};
                  border-radius:10px; padding:7px 9px; margin-bottom:5px; opacity:${!unlocked && !isNext ? 0.6 : 1};">
        <div class="top-row">
          <strong style="font-size:12px;">${unlocked ? "✅" : (isNext ? "🔓" : "🔒")} Node ${n.step}：${n.name}</strong>
          ${unlocked
            ? `<span class="tag" style="background:#18b88a; color:#fff;">覚醒済</span>`
            : (isNext
                ? `<button class="btn-xs btn-accent2" onclick="unlockSkillNode('${charId}')">解放（記録${n.books}/コア${n.cores}/🪙${n.credits.toLocaleString()}）</button>`
                : `<span style="font-size:10px; color:var(--muted);">前段階解放で開放</span>`)}
        </div>
        <div style="font-size:11px; color:var(--muted); margin-top:2px;">${n.desc}（戦力 +${n.powerBonus}）</div>
      </div>
    `;
  }).join("");

  box.innerHTML = `
    <div class="section-title"><span>⚡ 固有スキル一覧</span></div>
    <div style="font-size:11px; background:var(--surface-sub); padding:8px; border-radius:10px; margin-bottom:10px; line-height:1.5;">
      <div><strong>⚔️ 通常：</strong>${escapeHtml(sk.normal)}</div>
      <div style="margin-top:3px;"><strong>🔥 戦技：</strong>${escapeHtml(sk.active)}</div>
      <div style="margin-top:3px;"><strong>✨ 必殺連携：</strong>${escapeHtml(sk.ult)}</div>
    </div>
    <div class="section-title"><span>🌳 スキルツリー・潜在覚醒（${stage} / ${nodes.length}）</span></div>
    ${treeHtml}
  `;
}

function unlockSkillNode(charId) {
  const stage = getSkillTreeStage(charId);
  const nodes = window.MF_DATA.SKILL_TREE_NODES || [];
  const node = nodes[stage];
  if (!node) return;

  if ((state.expBooks || 0) < node.books || (state.cores || 0) < node.cores || state.credits < node.credits) {
    showToast(`素材不足（作戦記録 ${node.books} / 元素コア ${node.cores} / 🪙${node.credits.toLocaleString()} 必要）`);
    return;
  }
  state.expBooks -= node.books;
  state.cores -= node.cores;
  state.credits -= node.credits;
  state.skillTrees = state.skillTrees || {};
  state.skillTrees[charId] = stage + 1;

  saveGame();
  playSfx("gift");
  renderTopBar();
  renderCharDetailView();
  showToast(`🌳 スキルツリー「${node.name}」を解放しました！`);
}

function levelUpCharacter(charId, steps) {
  const ch = getCharProfile(charId);
  let lv = state.charLevels[charId] || 1;
  const rank = state.charRanks[charId] || 0;
  const cap = getRankCap(rank);

  if (lv >= cap) { showToast(`上限Lv.${cap}に到達！「昇格試練」で解放してください`); return; }

  let leveled = 0;
  for (let i = 0; i < steps; i++) {
    if (lv >= cap) break;
    const cost = getLevelUpCost(lv);
    if ((state.expBooks || 0) < cost.books || state.credits < cost.credits) {
      if (leveled === 0) showToast(`素材不足（記録 ${cost.books} / 🪙${cost.credits.toLocaleString()} 必要）`);
      break;
    }
    state.expBooks -= cost.books;
    state.credits -= cost.credits;
    lv += 1;
    leveled += 1;
  }
  if (leveled === 0) return;

  state.charLevels[charId] = lv;
  saveGame();
  playSfx("switch");
  renderTopBar();
  renderCharDetailView();
  showToast(`${ch.name} が Lv.${lv} にアップ！（戦力 ${calcCharPower(charId)}）`);
}

function attemptAscensionTrial(charId) {
  const ch = getCharProfile(charId);
  const rank = state.charRanks[charId] || 0;
  const req = getAscensionCost(rank);
  if (!req) return;

  if ((state.cores || 0) < req.cores || state.credits < req.credits) {
    showToast(`試練素材不足（元素コア ${req.cores}個 / 🪙${req.credits.toLocaleString()} 必要）`);
    return;
  }
  const teamPower = state.party.reduce((sum, id) => sum + calcCharPower(id), 0);
  if (teamPower < req.reqPower) {
    showToast(`⚠️ 戦力不足！小隊総戦力 ${req.reqPower} 以上で挑めます（現在 ${teamPower}）`);
    return;
  }

  state.cores -= req.cores;
  state.credits -= req.credits;
  state.charRanks[charId] = rank + 1;
  if (ch.isProtagonist) {
    window.MF_DATA.CHARACTERS.protagonist.rarity = rank + 1 === 1 ? "SR" : "SSR";
  }
  saveGame();
  playSfx("gift");
  renderTopBar();
  renderCharDetailView();
  showToast(`🏆 ${req.trialName} 突破！上限が Lv.${getRankCap(rank + 1)} に解放！`);
}

// =========================================================
// 📊 キャラ別ステータス共通エンジン（キリのよい数値・全員個別差・SSR＆限定完凸の圧倒的強化）
// =========================================================
(function installUnifiedCharStats() {
  // 全主要キャラの個別性能バランス（全員で明確な差をつける）
  const CHAR_STAT_PROFILES = {
    // --- 👑 限定SSR（圧倒的スペック＋個性特化） ---
    iris:        { label: "🔥 極限双剣アタッカー", pwr: 1.05, hp: 0.90, atk: 1.38, def: 0.84 },
    celestia:    { label: "⚡ 精密雷撃スナイパー", pwr: 1.04, hp: 0.88, atk: 1.34, def: 0.86 },
    marina:      { label: "🐚 蒼海部位破壊スナイパー", pwr: 1.03, hp: 0.93, atk: 1.28, def: 0.92 },
    sylphy:      { label: "🐺 疾風速攻アタッカー", pwr: 1.03, hp: 0.96, atk: 1.24, def: 0.94 },
    mikoto:      { label: "❄️ 白狐・氷華の覇者", pwr: 1.04, hp: 1.12, atk: 1.16, def: 1.10 },
    serina:      { label: "🌸 桜風・聖域の歌姫", pwr: 1.02, hp: 1.24, atk: 0.95, def: 1.16 },
    lily:        { label: "🤍 純白・不落の守護姫", pwr: 1.04, hp: 1.38, atk: 0.88, def: 1.44 },

    // --- 🌟 恒常SSR・主要メンバー ---
    protagonist: { label: "🧭 万能指揮官型", pwr: 1.03, hp: 1.06, atk: 1.08, def: 1.04 },
    valeria:     { label: "👑 蒼銀・攻防一体騎士", pwr: 1.03, hp: 1.14, atk: 1.12, def: 1.16 },
    lunaria:     { label: "🔥 紅蓮・突撃アタッカー", pwr: 1.02, hp: 0.94, atk: 1.22, def: 0.90 },
    aoi:         { label: "💧 副官・戦術バランス型", pwr: 1.01, hp: 1.05, atk: 1.02, def: 1.06 },
    ran:         { label: "🛡️ 鉄壁・前衛守護型", pwr: 1.02, hp: 1.30, atk: 0.86, def: 1.36 },
    chloe:       { label: "📡 重装・管制守護型", pwr: 1.00, hp: 1.22, atk: 0.88, def: 1.28 },
    crow:        { label: "🗡️ 隠密・高火力暗殺型", pwr: 1.02, hp: 0.88, atk: 1.26, def: 0.86 },
    noah:        { label: "📘 戦術解析・技巧型", pwr: 1.01, hp: 1.02, atk: 1.14, def: 0.98 },
    fiona:       { label: "💚 聖光・回復支援型", pwr: 1.00, hp: 1.18, atk: 0.90, def: 1.10 },
    kaede:       { label: "🍲 炎槍・前衛支援型", pwr: 1.00, hp: 1.08, atk: 1.10, def: 1.00 },
    haruto:      { label: "🔨 剛腕・重撃突破型", pwr: 1.01, hp: 1.16, atk: 1.14, def: 1.08 },
    koharu:      { label: "⚙️ 機関・重槌ブレイカー", pwr: 1.00, hp: 1.12, atk: 1.08, def: 1.12 },
    rikka:       { label: "❄️ 氷壁・防戦守護型", pwr: 1.00, hp: 1.24, atk: 0.90, def: 1.26 },
    melissa:     { label: "⚡ 高圧・雷撃砲手型", pwr: 1.01, hp: 0.92, atk: 1.20, def: 0.90 },
    leila:       { label: "🎯 長距離・精密狙撃型", pwr: 1.01, hp: 0.90, atk: 1.22, def: 0.88 },
    sakura:      { label: "🌸 春風・回復バランス型", pwr: 0.99, hp: 1.14, atk: 0.94, def: 1.06 },
    mint:        { label: "🌿 偵察・機動支援型", pwr: 0.99, hp: 1.04, atk: 0.98, def: 1.02 },
    yuzu:        { label: "🌊 急流・機動遊撃型", pwr: 1.00, hp: 0.98, atk: 1.12, def: 0.96 },
    belle:       { label: "🔮 占星・煌術支援型", pwr: 1.00, hp: 1.08, atk: 1.06, def: 1.04 },
    momo:        { label: "🍑 元気・遊撃バランス型", pwr: 0.99, hp: 1.02, atk: 1.04, def: 0.98 }
  };

  function getCharStatProfile(ch) {
    const id = ch?.id || "unknown";
    if (CHAR_STAT_PROFILES[id]) return CHAR_STAT_PROFILES[id];

    // 未登録キャラ・メカ系などもIDごとの固有ハッシュで被らない個性差を付与
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
    const h = Math.abs(hash);
    const wp = ch?.weapon || "sword";

    let base = { label: "⚖️ 万能バランス型", pwr: 1.00, hp: 1.00, atk: 1.00, def: 1.00 };
    if (wp === "staff") base = { label: "💚 支援・回復型", pwr: 0.99, hp: 1.14, atk: 0.92, def: 1.08 };
    else if (["sniper", "dual", "greatsword"].includes(wp)) base = { label: "⚔️ 高火力・速攻型", pwr: 1.01, hp: 0.92, atk: 1.18, def: 0.90 };
    else if (["hammer", "spear"].includes(wp)) base = { label: "💥 突破・前衛型", pwr: 1.01, hp: 1.10, atk: 1.08, def: 1.06 };

    return {
      label: base.label,
      pwr: +(base.pwr + ((h % 7) - 3) * 0.008).toFixed(3),
      hp:  +(base.hp  + (((h >> 3) % 9) - 4) * 0.015).toFixed(3),
      atk: +(base.atk + (((h >> 6) % 9) - 4) * 0.015).toFixed(3),
      def: +(base.def + (((h >> 9) % 9) - 4) * 0.015).toFixed(3)
    };
  }

  // キリのよい数字へ整形（HPは100/50/10刻み、戦力・攻撃・防御は50/10刻み）
  function roundCleanStat(val, isHp = false) {
    const n = Math.max(10, Number(val || 0));
    if (isHp) {
      if (n >= 10000) return Math.round(n / 100) * 100;
      if (n >= 1000)  return Math.round(n / 50) * 50;
      return Math.round(n / 10) * 10;
    }
    if (n >= 5000) return Math.round(n / 50) * 50;
    return Math.round(n / 10) * 10;
  }

  window.calcCharStatsAt = function(charId, opts = {}) {
    const ch = typeof getCharProfile === "function"
      ? getCharProfile(charId)
      : (window.MF_DATA?.CHARACTERS?.[charId] || { id: charId, rarity: "R", weapon: "sword" });

    const lv = Math.max(1, Number(opts.lv ?? 1));
    const rank = Math.max(0, Math.min(4, Number(opts.rank ?? 0)));
    const dupe = Math.max(0, Math.min(5, Number(opts.dupe ?? 0)));
    const nodes = window.MF_DATA?.SKILL_TREE_NODES || [];
    const treeStage = Math.max(0, Math.min(nodes.length, Number(opts.treeStage ?? 0)));
    const treeBonus = nodes.slice(0, treeStage).reduce((s, n) => s + (n.powerBonus || 0), 0);

    const isLimited = !!ch.limited;
    const rar = ch.rarity || "R";

    // レアリティ格差（SSR・限定SSRを圧倒的な別格へ）
    const rarityMult = isLimited
      ? 3.10
      : (rar === "SSR" ? 2.35 : (rar === "SR" ? 1.55 : (rar === "R" ? 1.20 : 1.00)));

    // 限界突破（凸）倍率：SSR・限定SSRは完凸(+5)で爆発的に覚醒
    let dupeMult = 1 + dupe * 0.08;
    if (isLimited) dupeMult = 1 + dupe * 0.18 + (dupe >= 5 ? 0.25 : 0);
    else if (rar === "SSR") dupeMult = 1 + dupe * 0.14 + (dupe >= 5 ? 0.15 : 0);
    else if (rar === "SR")  dupeMult = 1 + dupe * 0.10;
    else if (rar === "R")   dupeMult = 1 + dupe * 0.09;

    const prof = getCharStatProfile(ch);
    const baseCore = 100 + (lv - 1) * 14 + rank * 65 + treeBonus;
    const rawPower = baseCore * rarityMult * dupeMult * prof.pwr;

    return {
      power: roundCleanStat(rawPower, false),
      hp:    roundCleanStat(rawPower * 3.15 * prof.hp, true),
      atk:   roundCleanStat(rawPower * 0.42 * prof.atk, false),
      def:   roundCleanStat(rawPower * 0.24 * prof.def, false),
      profileLabel: prof.label
    };
  };
  // events_story_overhaul.js の旧追加補正が二重にかからないようマーク
  window.calcCharStatsAt._ssrBoosted = true;

  window.calcCharPower = function(charId) {
    const lv = state?.charLevels?.[charId] || 1;
    const rank = state?.charRanks?.[charId] || 0;
    const dupe = state?.charDupes?.[charId] || 0;
    const treeStage = typeof getSkillTreeStage === "function" ? getSkillTreeStage(charId) : 0;
    return window.calcCharStatsAt(charId, { lv, rank, dupe, treeStage }).power;
  };
  window.calcCharPower._mfBoosted = true;

  window.getCharStats = function(charId) {
    const lv = state?.charLevels?.[charId] || 1;
    const rank = state?.charRanks?.[charId] || 0;
    const dupe = state?.charDupes?.[charId] || 0;
    const treeStage = typeof getSkillTreeStage === "function" ? getSkillTreeStage(charId) : 0;
    return window.calcCharStatsAt(charId, { lv, rank, dupe, treeStage });
  };

  try { calcCharPower = window.calcCharPower; } catch (_) {}
  try { getCharStats = window.getCharStats; } catch (_) {}
})();

