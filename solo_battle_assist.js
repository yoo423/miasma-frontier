// =========================================================
// 💡 ソロバトル視認性・戦術アシスト（solo_battle_assist.js）
//   ・手札の元素反応プレビュー（全8種・battle.js倍率完全一致）
//   ・敵予兆（装甲硬化／チャージ／大技）への特効＆警告バッジ
//   ・3連チェイン＆次撃バフのリアルタイム予告
//   ・防壁の具体数値＆予測被ダメ目安表示
//   ・バトル中から開けるソロ攻略早見表（Shadow DOM）
// =========================================================
(function installSoloBattleAssist() {
  if (window._mfSoloBattleAssistLoaded) return;
  window._mfSoloBattleAssistLoaded = true;

  function getBtlSafe() {
    try {
      return typeof btl !== "undefined" ? btl : null;
    } catch (_) {
      return null;
    }
  }

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  // =========================================================
  // 🎨 専用CSS（手札バッジ・予測被ダメ行）
  // =========================================================
  function ensureAssistStyle() {
    if (document.getElementById("sba-style")) return;
    const st = document.createElement("style");
    st.id = "sba-style";
    st.textContent = `
      @keyframes sbaGlowPulse {
        0%, 100% { filter: brightness(1); transform: scale(1); }
        50% { filter: brightness(1.16); transform: scale(1.03); }
      }
      #btl-hand-tray .tcg-card {
        position: relative;
      }
      .sba-badge-top {
        position: absolute;
        left: 3px;
        right: 3px;
        top: 23px;
        z-index: 8;
        text-align: center;
        font-size: 8.5px;
        font-weight: 900;
        line-height: 1.25;
        padding: 1.5px 4px;
        border-radius: 999px;
        border: 1px solid rgba(255,255,255,0.9);
        box-shadow: 0 2px 7px rgba(0,0,0,0.65);
        pointer-events: none;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        animation: sbaGlowPulse 1.45s ease-in-out infinite;
      }
      .sba-badge-warn {
        animation: none !important;
        border-color: rgba(254,202,202,0.85) !important;
      }
      .sba-badge-sub {
        position: absolute;
        left: 4px;
        right: 4px;
        top: 41px;
        z-index: 7;
        text-align: center;
        font-size: 8px;
        font-weight: 900;
        line-height: 1.2;
        padding: 1px 4px;
        border-radius: 6px;
        background: rgba(15,23,42,0.88);
        color: #fde047;
        border: 1px solid rgba(250,204,21,0.75);
        pointer-events: none;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sba-intent-est {
        margin-top: 4px;
        padding-top: 4px;
        border-top: 1px dashed rgba(255,255,255,0.22);
        font-size: 10px;
        font-weight: 900;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: wrap;
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================
  // 🧠 キュー適用後の盤面シミュレーター（battle.js と完全一致）
  // =========================================================
  function simulateQueueState(b) {
    let simEl = b.attachedElement || null;
    let simNextAtkMult = Number(b.nextAtkMult || 1.0);
    let simShield = Number(b.shield || 0);
    let simCounterMult = Number(b.counterMult || 0);
    let simStunned = !!b.stunned;
    let simGuardBroken = false;
    let simShredTurns = Number(b.shredTurns || 0);

    (b.queue || []).forEach(c => {
      if (!c) return;
      if (c.shredTurns) simShredTurns = Math.max(simShredTurns, c.shredTurns);
      if (c.shield) simShield += Math.round(b.teamMaxHp * c.shield * 0.26);
      if (c.counterMult) simCounterMult = Math.max(simCounterMult, c.counterMult);

      if (c.power) {
        simNextAtkMult = 1.0;
        const isBrk = c.type === "break" || c.type === "ult" || !!c.guardBreakMult;
        if (b.intent?.type === "guard" && isBrk) {
          simGuardBroken = true;
        } else if (b.intent?.type === "charge" && isBrk) {
          simGuardBroken = true;
          if (b.lvGap < 5 && b.softLvDiff < 8) simStunned = true;
        }

        if (simEl && simEl !== c.element) {
          const pair = [simEl, c.element];
          if (pair.includes("arc")) simShield += Math.round(b.teamMaxHp * 0.18);
          if (pair.includes("water") && pair.includes("ice") && b.lvGap < 5 && b.softLvDiff < 8 && b.tierId < 4) {
            simStunned = true;
          }
          if (pair.includes("volt") && pair.includes("ice")) simShredTurns = Math.max(simShredTurns, 2);
          simEl = null;
        } else {
          simEl = c.element;
        }
      }

      if (c.nextAtkMult) {
        simNextAtkMult *= c.nextAtkMult;
      }
    });

    return {
      simEl,
      simNextAtkMult,
      simShield,
      simCounterMult,
      simStunned,
      simGuardBroken,
      simShredTurns
    };
  }

  function getSoloReactionBadge(elA, elB, b) {
    if (!elA || !elB || elA === elB) return null;
    const p = [elA, elB];
    if (p.includes("arc")) {
      return { text: "✨結晶化 1.3x+防壁", bg: "linear-gradient(90deg,#f59e0b,#fde047)", fg: "#111827" };
    }
    if (p.includes("fire") && p.includes("ice")) {
      return { text: "❄️🔥融解 2.2x!", bg: "linear-gradient(90deg,#0284c7,#f97316)", fg: "#ffffff" };
    }
    if (p.includes("fire") && p.includes("water")) {
      return { text: "💧🔥蒸発 2.0x!", bg: "linear-gradient(90deg,#2563eb,#ef4444)", fg: "#ffffff" };
    }
    if (p.includes("fire") && p.includes("volt")) {
      return { text: "⚡🔥過負荷 1.65x", bg: "linear-gradient(90deg,#eab308,#ef4444)", fg: "#111827" };
    }
    if (p.includes("wind")) {
      return { text: "🌪️拡散 1.55x", bg: "linear-gradient(90deg,#059669,#34d399)", fg: "#ffffff" };
    }
    if (p.includes("water") && p.includes("volt")) {
      return { text: "💧⚡感電 1.5x+継続", bg: "linear-gradient(90deg,#2563eb,#eab308)", fg: "#ffffff" };
    }
    if (p.includes("volt") && p.includes("ice")) {
      return { text: "⚡❄️超電導 防御↓", bg: "linear-gradient(90deg,#0ea5e9,#eab308)", fg: "#111827" };
    }
    if (p.includes("water") && p.includes("ice")) {
      const canFreeze = b.lvGap < 5 && b.softLvDiff < 8 && b.tierId < 4;
      return {
        text: canFreeze ? "💧❄️凍結 スタン!" : "💧❄️凍結 1.3x",
        bg: "linear-gradient(90deg,#0284c7,#38bdf8)",
        fg: "#ffffff"
      };
    }
    return null;
  }

  // =========================================================
  // 🃏 手札バッジ ＆ 予兆ダメージ目安 ＆ 防壁数値の反映
  // =========================================================
  function enhanceSoloBattleHud() {
    const b = getBtlSafe();
    if (!b || b.finished) return;
    const arena = document.getElementById("btl-arena-panel");
    if (!arena || arena.style.display === "none") return;

    ensureAssistStyle();
    injectSoloGuideButton();

    const sim = simulateQueueState(b);
    const hasIris = Array.isArray(state?.party) && state.party.includes("iris");
    const isThirdNext = (b.queue || []).length === 2;
    const intentType = b.intent?.type || "attack";

    // 1. 防壁テキストへ具体的な数値を表示（＋次撃バフ待機中も併記）
    const shEl = document.getElementById("btl-shield-text");
    if (shEl) {
      const parts = [];
      if (sim.simShield > 0) {
        const queuedAdd = sim.simShield - Number(b.shield || 0);
        parts.push(
          queuedAdd > 0
            ? `🛡️防壁 ${Number(b.shield || 0).toLocaleString()}(+${queuedAdd.toLocaleString()})`
            : `🛡️防壁 ${Number(b.shield || 0).toLocaleString()}`
        );
      }
      if (sim.simCounterMult > 0) parts.push("🪞反撃待機");
      if (sim.simNextAtkMult > 1.01) parts.push(`🔥次撃×${sim.simNextAtkMult.toFixed(2)}`);
      shEl.textContent = parts.join(" ");
    }

    // 2. 敵予兆枠へ「予測被ダメ目安（防壁・カウンター反映後）」を追記
    const intentBox = document.getElementById("btl-intent-box");
    if (intentBox && !intentBox.querySelector(".sba-intent-est")) {
      let estHtml = "";
      if (sim.simStunned) {
        estHtml = `<span style="color:#fde047;">💫 敵は行動不能（このターン被ダメ 0！）</span>`;
      } else if (intentType === "charge") {
        estHtml = sim.simGuardBroken
          ? `<span style="color:#34d399;">⚡ 崩し予約済み！チャージ中断予定</span>`
          : `<span style="color:#fde047;">⚡ 次ターン極大攻撃！今のうちに【💥崩し】で止めよう</span>`;
      } else if ((b.intent?.dmg || 0) > 0) {
        const brokenCnt = (b.parts || []).filter(p => p.broken).length;
        const inMult = typeof getLvGapInMult === "function" ? getLvGapInMult() : 1.0;
        let rawDmg = Math.max(1, Math.round(b.intent.dmg * Math.max(0.58, 1 - brokenCnt * 0.14) * inMult));
        if (sim.simCounterMult > 0) {
          rawDmg = Math.round(rawDmg * (b.lvGap >= 5 || b.softLvDiff >= 8 ? 0.72 : 0.32));
        }
        const afterShield = Math.max(0, rawDmg - sim.simShield);
        const fatalWarn = afterShield >= b.teamHp;
        const dmgColor = afterShield === 0 ? "#34d399" : (fatalWarn ? "#fb7185" : "#fde047");
        const statusMsg = afterShield === 0
          ? "🛡️ 防壁で完全ガード予定！"
          : (fatalWarn ? `☠️ 危険！予測被ダメ 約${afterShield.toLocaleString()}（防御・回復推奨）` : `💥 予測被ダメ：約 ${afterShield.toLocaleString()}`);
        const guardTag = intentType === "guard"
          ? (sim.simGuardBroken ? `<span style="color:#34d399;">💥 装甲粉砕予定</span>` : `<span style="color:#fca5a5;">🛡️ 硬化中（通常攻撃0.45倍）</span>`)
          : "";
        estHtml = `<span style="color:${dmgColor};">${statusMsg}</span>${guardTag}`;
      }

      if (estHtml) {
        const row = document.createElement("div");
        row.className = "sba-intent-est";
        row.innerHTML = estHtml;
        intentBox.appendChild(row);
      }
    }

    // 3. プレイマット下のプレビュー行をさらに分かりやすく補完
    const prevEl = document.getElementById("btl-preview");
    if (prevEl && !b.resolving) {
      const elMap = window.MF_DATA?.ELEMENTS || {};
      const nextElInfo = sim.simEl ? elMap[sim.simEl] : null;
      const hints = [];
      if (nextElInfo) hints.push(`現在付着:${nextElInfo.icon}${nextElInfo.name}（他属性で反応！）`);
      if (sim.simNextAtkMult > 1.01) hints.push(`次撃×${sim.simNextAtkMult.toFixed(2)}`);
      if (isThirdNext) hints.push(`あと1枚で🔥3連(${hasIris ? "+55%" : "+30%"})!`);
      if (hints.length > 0 && !(prevEl.textContent || "").includes("現在付着:")) {
        const baseTxt = prevEl.textContent || "";
        prevEl.textContent = baseTxt.includes("タップで配置")
          ? hints.join(" ｜ ")
          : `${baseTxt} ｜ ${hints.join(" / ")}`;
      }
    }

    // 4. 手札1枚1枚へリアルタイムバッジ付与
    if (b.resolving) return;
    const cardsEl = document.querySelectorAll("#btl-hand-tray .tcg-card");
    cardsEl.forEach(el => {
      el.querySelector(".sba-badge-top")?.remove();
      el.querySelector(".sba-badge-sub")?.remove();

      const uid = Number(el.dataset.uid);
      const card = (b.hand || []).find(c => c.uid === uid);
      if (!card) return;

      const canPlay = b.ap >= card.cost && (b.queue || []).length < 3;
      const isBrk = card.type === "break" || card.type === "ult" || !!card.guardBreakMult;
      const isOffensive = !!card.power;

      let topBadge = null;
      const subLabels = [];

      // 優先度1：敵の予兆に対する特効・中断・反撃
      if (!sim.simStunned && intentType === "charge" && isBrk && !sim.simGuardBroken) {
        topBadge = { text: "⚡チャージ中断!", bg: "linear-gradient(90deg,#f59e0b,#ef4444)", fg: "#ffffff" };
      } else if (!sim.simStunned && intentType === "guard" && isBrk) {
        topBadge = { text: `💥装甲粉砕 ${card.guardBreakMult || 2.2}x`, bg: "linear-gradient(90deg,#f59e0b,#eab308)", fg: "#111827" };
      } else if (!sim.simStunned && intentType === "heavy" && card.counterMult) {
        topBadge = { text: "🪞大技反撃!", bg: "linear-gradient(90deg,#0284c7,#06b6d4)", fg: "#ffffff" };
      } else if (!sim.simStunned && intentType === "heavy" && card.shield && !card.power) {
        topBadge = { text: "🛡️大技ガード", bg: "linear-gradient(90deg,#0369a1,#38bdf8)", fg: "#ffffff" };
      } else if (!sim.simStunned && intentType === "attack" && card.counterMult) {
        topBadge = { text: "🪞反撃チャンス", bg: "linear-gradient(90deg,#0284c7,#38bdf8)", fg: "#ffffff" };
      }

      // 優先度2：元素反応プレビュー
      const reactBadge = isOffensive ? getSoloReactionBadge(sim.simEl, card.element, b) : null;
      if (reactBadge) {
        if (!topBadge) topBadge = reactBadge;
        else subLabels.push(reactBadge.text);
      }

      // 優先度3：装甲硬化中に通常攻撃を出すときの軽減警告
      if (!topBadge && !sim.simStunned && intentType === "guard" && isOffensive && !isBrk && !sim.simGuardBroken) {
        topBadge = { text: "⚠️硬化 0.45x", bg: "rgba(127,29,29,0.92)", fg: "#fecaca", isWarn: true };
      }

      // サブ予告：3連チェイン・次撃バフ・AP供給
      if (canPlay && isThirdNext && isOffensive) {
        subLabels.push(`🔥3連 ${hasIris ? "+55%" : "+30%"}`);
      } else if (canPlay && sim.simNextAtkMult > 1.01 && isOffensive) {
        subLabels.push(`⬆️強化 ×${sim.simNextAtkMult.toFixed(2)}`);
      } else if (canPlay && card.apGain > 0 && !topBadge) {
        topBadge = { text: `⚡AP+${card.apGain}供給`, bg: "linear-gradient(90deg,#ca8a04,#fde047)", fg: "#111827" };
      }

      if (topBadge) {
        const bEl = document.createElement("div");
        bEl.className = `sba-badge-top ${topBadge.isWarn ? "sba-badge-warn" : ""}`;
        bEl.style.background = topBadge.bg;
        bEl.style.color = topBadge.fg;
        bEl.textContent = topBadge.text;
        el.appendChild(bEl);
      }

      if (subLabels.length > 0) {
        const sEl = document.createElement("div");
        sEl.className = "sba-badge-sub";
        sEl.textContent = subLabels[0];
        el.appendChild(sEl);
      }
    });
  }

  // =========================================================
  // 📖 ソロバトル攻略早見表モーダル（Shadow DOM・フリーズ防止）
  // =========================================================
  function ensureSoloGuideHost() {
    let host = document.getElementById("sba-guide-shadow-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "sba-guide-shadow-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99996; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function openSoloBattleGuide(initialTab = "react") {
    const host = ensureSoloGuideHost();
    const sr = host.shadowRoot;
    let tab = initialTab;

    const render = () => {
      const panels = {
        react: `
          <div class="sec" style="border-color:#f59e0b;">
            <h4>⚡ ソロ元素反応 早見表（全8種）</h4>
            <p style="margin-bottom:6px; color:#cbd5e1;">異なる属性の攻撃を続けて当てると元素反応が発動！手札に光るバッジが出たら狙い目です。</p>
            <table>
              <tr><th>組み合わせ</th><th>反応名</th><th>倍率・効果</th></tr>
              <tr><td>❄️氷 ＋ 🔥炎</td><td><strong>融解</strong></td><td><strong>2.2倍</strong>（最高火力！）</td></tr>
              <tr><td>💧水 ＋ 🔥炎</td><td><strong>蒸発</strong></td><td><strong>2.0倍</strong>（高火力）</td></tr>
              <tr><td>⚡雷 ＋ 🔥炎</td><td><strong>過負荷</strong></td><td><strong>1.65倍</strong> ＋ 体勢削り+18</td></tr>
              <tr><td>🌪️風 ＋ 他属性</td><td><strong>元素拡散</strong></td><td><strong>1.55倍</strong></td></tr>
              <tr><td>💧水 ＋ ⚡雷</td><td><strong>感電</strong></td><td><strong>1.5倍</strong> ＋ 2T継続ダメージ</td></tr>
              <tr><td>⚡雷 ＋ ❄️氷</td><td><strong>超電導</strong></td><td><strong>1.45倍</strong> ＋ 2T装甲脆弱(与ダメ1.35倍)</td></tr>
              <tr><td>💧水 ＋ ❄️氷</td><td><strong>凍結</strong></td><td><strong>1.3倍</strong> ＋ 敵行動不能（※終焉除く）</td></tr>
              <tr><td>✨煌 ＋ 他属性</td><td><strong>結晶化</strong></td><td><strong>1.3倍</strong> ＋ 最大HP18%の防壁</td></tr>
            </table>
          </div>
        `,
        intent: `
          <div class="sec" style="border-color:#ef4444;">
            <h4>🎯 敵の予兆とベストな対処法</h4>
            <p>・<strong>⚡ 必殺チャージ中</strong>：放置すると次ターンに壊滅的な大技が来ます。<strong>💥崩しカード</strong>を当てると1.8倍ダメージ＆<strong>行動キャンセル</strong>で阻止可能！</p>
            <p>・<strong>🛡️ 装甲硬化</strong>：通常攻撃は<strong>0.45倍</strong>に激減します。<strong>💥崩しカード</strong>なら2.2倍以上の特効で装甲を粉砕できます。</p>
            <p>・<strong>💢 猛襲 ／ ☄️ 大崩壊</strong>：大ダメージの予兆。<strong>🛡️防壁</strong>や<strong>🪞カウンター</strong>（被ダメ68%軽減＋反撃）で受け止めましょう。</p>
          </div>
          <div class="sec" style="border-color:#38bdf8;">
            <h4>💫 体勢ブレイク ＆ 部位破壊</h4>
            <p>・体勢ゲージが満タンになるか、狙った<strong>🎯部位</strong>を破壊すると敵が<strong>💫行動不能</strong>になり、その間の与ダメージが<strong>1.25倍</strong>になります。</p>
            <p>・部位を破壊するごとに敵の攻撃力も低下し、手動撃破時に部位素材もドロップします。</p>
          </div>
        `,
        tips: `
          <div class="sec" style="border-color:#10b981;">
            <h4>🔥 3連チェイン ＆ 配置順のコツ</h4>
            <p>・<strong>1枚目</strong>に「次撃強化バフ」や「装甲脆弱（超電導）」、<strong>2枚目</strong>に元素付着、<strong>3枚目</strong>に高倍率の反応フィニッシュを置くと最大ダメージが出ます。</p>
            <p>・3枚出し切ると3枚目の威力が<strong>+30%</strong>（イリス編成時は<strong>+55%</strong>）＆ EXゲージが追加で<strong>+15%</strong>溜まります。</p>
          </div>
          <div class="sec" style="border-color:#facc15;">
            <h4>⚡ AP供給 ＆ 次ターン持越し</h4>
            <p>・AP供給カードで増えたAPを使い切らずに残すと、<strong>増えた分だけ次ターンへ持ち越し</strong>（最大AP8）できます。大技前のターンにAPを溜める動きも強力です。</p>
          </div>
        `
      };

      sr.innerHTML = `
        <style>
          .ov { position:fixed; inset:0; background:rgba(2,6,23,0.78); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box; }
          .box { width:100%; max-width:440px; max-height:86dvh; display:flex; flex-direction:column; background:#0f172a; color:#f8fafc; border:2px solid #facc15; border-radius:14px; padding:13px; box-sizing:border-box; text-align:left; font-family:inherit; }
          .top { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-shrink:0; }
          .tabs { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-bottom:10px; flex-shrink:0; }
          .tab { background:#1e293b; color:#cbd5e1; border:1.5px solid #334155; border-radius:9px; padding:7px 4px; font-size:11px; font-weight:900; cursor:pointer; }
          .tab.on { background:linear-gradient(135deg,#f59e0b,#eab308); color:#111827; border-color:#fde047; }
          .body { overflow-y:auto; flex:1; }
          .sec { background:#141a2e; border:1.5px solid #334155; border-radius:10px; padding:10px 11px; margin-bottom:9px; }
          .sec h4 { margin:0 0 6px; font-size:12.5px; color:#fde047; }
          .sec p { margin:0 0 5px; font-size:11px; line-height:1.55; color:#e2e8f0; }
          .sec p:last-child { margin-bottom:0; }
          table { width:100%; border-collapse:collapse; font-size:10.5px; }
          th, td { border:1px solid #334155; padding:4px 6px; text-align:left; }
          th { background:#1e293b; color:#fde047; font-weight:900; }
          .btn { background:#1e293b; color:#f8fafc; border:1.5px solid #facc15; border-radius:8px; padding:5px 10px; font-size:11px; font-weight:900; cursor:pointer; }
        </style>
        <div class="ov" id="sba-ov">
          <div class="box" id="sba-box">
            <div class="top">
              <strong style="font-size:14.5px; color:#fde047;">📖 バトル攻略・元素反応早見表</strong>
              <button class="btn" id="sba-close">閉じる ✕</button>
            </div>
            <div class="tabs">
              <button class="tab ${tab === "react" ? "on" : ""}" data-tab="react">⚡ 元素反応</button>
              <button class="tab ${tab === "intent" ? "on" : ""}" data-tab="intent">🎯 予兆対策</button>
              <button class="tab ${tab === "tips" ? "on" : ""}" data-tab="tips">🔥 勝つコツ</button>
            </div>
            <div class="body">${panels[tab] || panels.react}</div>
          </div>
        </div>
      `;

      sr.getElementById("sba-ov")?.addEventListener("click", (e) => {
        if (e.target.id === "sba-ov") host.style.display = "none";
      });
      sr.getElementById("sba-box")?.addEventListener("click", e => e.stopPropagation());
      sr.getElementById("sba-close")?.addEventListener("click", () => { host.style.display = "none"; });
      sr.querySelectorAll(".tab").forEach(btn => {
        btn.addEventListener("click", () => {
          tab = btn.getAttribute("data-tab") || "react";
          playSfx?.("tap");
          render();
        });
      });
    };

    render();
    host.style.display = "block";
    playSfx?.("tap");
  }

  function injectSoloGuideButton() {
    if (document.getElementById("btn-btl-solo-guide")) return;
    const speedBtn = document.getElementById("btn-btl-speed") || document.getElementById("btn-btl-auto");
    if (!speedBtn || !speedBtn.parentElement) return;

    const btn = document.createElement("button");
    btn.id = "btn-btl-solo-guide";
    btn.className = "btn-xs";
    btn.style.cssText = "border-color:#facc15; font-weight:900;";
    btn.textContent = "📖 早見表";
    btn.onclick = (e) => {
      e?.stopPropagation?.();
      openSoloBattleGuide("react");
    };
    speedBtn.parentElement.insertBefore(btn, speedBtn);
  }

  // =========================================================
  // 🔗 renderBattleHUD フック（battle.js を無改変のまま自動連動）
  // =========================================================
  function installHooks() {
    ensureAssistStyle();
    if (typeof window.renderBattleHUD === "function" && !window.renderBattleHUD._sbaHooked) {
      const orig = window.renderBattleHUD;
      const wrapped = function() {
        const r = orig.apply(this, arguments);
        try { enhanceSoloBattleHud(); } catch (_) {}
        return r;
      };
      wrapped._sbaHooked = true;
      window.renderBattleHUD = wrapped;
      try { renderBattleHUD = wrapped; } catch (_) {}
    }
    try { enhanceSoloBattleHud(); } catch (_) {}
  }

  window.openSoloBattleGuide = openSoloBattleGuide;

  const boot = () => {
    installHooks();
    setTimeout(installHooks, 400);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
