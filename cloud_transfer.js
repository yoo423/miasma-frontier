// =========================================================
// ☁️ 安全・短縮クラウドデータ引き継ぎ ＆ ファイルバックアップ（cloud_transfer.js）
//   ・12文字コード（MF-XXXX-XXXX）＋ 4桁暗証番号でFirebase保存＆復元
//   ・復元前プレビュー確認 ＆ 直前データの緊急自動退避（ロールバック）
//   ・.json ファイルバックアップ＆復元（コピペ不要・長文切れゼロ）
// =========================================================
(function installSafeCloudTransfer() {
  if (window._mfSafeCloudTransferLoaded) return;
  window._mfSafeCloudTransferLoaded = true;

  const LS_CACHED_URL = "mf_dot_firebase_url_v1";
  const LS_EMERGENCY_BACKUP = "mf_emergency_backup_before_transfer_v1";
  const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

  function esc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s || "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[c]));
  }

  function getFirebaseBaseUrl() {
    const raw = window.MF_FIREBASE_DB_URL || localStorage.getItem(LS_CACHED_URL) || "";
    const clean = String(raw).trim().replace(/\/+$/, "");
    if (clean.startsWith("https://") && (clean.includes("firebasedatabase.app") || clean.includes("firebaseio.com"))) {
      return clean;
    }
    return "";
  }

  function hashPin(code, pin) {
    const str = `mf_pin_v1|${String(code || "").toUpperCase()}|${String(pin || "")}`;
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  function generateShortCode() {
    const pick = (n) => {
      let out = "";
      for (let i = 0; i < n; i++) {
        out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      return out;
    };
    return `MF-${pick(4)}-${pick(4)}`;
  }

  function generatePin4() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function normalizeCodeInput(raw) {
    const cleaned = String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
    if (/^MF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(cleaned)) return cleaned;
    const flat = cleaned.replace(/-/g, "");
    if (/^MF[A-Z0-9]{8}$/.test(flat)) return `MF-${flat.slice(2, 6)}-${flat.slice(6, 10)}`;
    if (/^[A-Z0-9]{8}$/.test(flat)) return `MF-${flat.slice(0, 4)}-${flat.slice(4, 8)}`;
    return cleaned;
  }

  function validateSaveData(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
    const knownKeys = ["ownedChars", "party", "credits", "gems", "charLevels", "ownedCards", "playerRank", "pioneerLevel"];
    return knownKeys.some(k => k in obj);
  }

  function summarizeSave(obj) {
    const name = obj.playerName || obj.captainName || obj.commanderName || obj.name || "第7小隊隊長";
    const rank = Number(obj.playerRank || obj.pioneerLevel || obj.level || 1);
    const chars = Array.isArray(obj.ownedChars) ? obj.ownedChars.length : 0;
    const gems = Number(obj.gems || 0);
    const credits = Number(obj.credits || 0);
    return { name, rank, chars, gems, credits };
  }

  function getEmergencyBackupInfo() {
    try {
      const raw = localStorage.getItem(LS_EMERGENCY_BACKUP);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && validateSaveData(parsed.state)) return parsed;
    } catch (_) {}
    return null;
  }

  function applyRestoredState(nextStateObj) {
    if (!validateSaveData(nextStateObj)) {
      throw new Error("セーブデータの形式が正しくありません");
    }
    if (typeof state === "undefined" || !state) {
      throw new Error("ゲームデータの初期化が完了していません");
    }

    // 1. 現在のデータを緊急退避スロットへ保存（万が一のロールバック用）
    try {
      localStorage.setItem(LS_EMERGENCY_BACKUP, JSON.stringify({
        savedAt: Date.now(),
        summary: summarizeSave(state),
        state: JSON.parse(JSON.stringify(state))
      }));
    } catch (_) {}

    // 2. state オブジェクトを安全に丸ごと差し替え
    Object.keys(state).forEach(k => { delete state[k]; });
    Object.assign(state, nextStateObj);

    // 3. 既存の saveGame() で正規セーブ領域へ保存
    if (typeof saveGame === "function") {
      saveGame();
    } else if (typeof window.saveGame === "function") {
      window.saveGame();
    }
  }

  // =========================================================
  // ☁️ Firebase クラウド保存 ＆ 取得
  // =========================================================
  async function uploadToCloud(pin4, reuseCode = "") {
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl) {
      throw new Error("オンライン接続先が設定されていません（下の「ファイル保存」をご利用ください）");
    }
    if (typeof state === "undefined" || !state) {
      throw new Error("セーブデータが見つかりません");
    }
    if (!/^\d{4}$/.test(String(pin4 || ""))) {
      throw new Error("暗証番号は4桁の半角数字で入力してください");
    }

    const code = reuseCode && /^MF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(reuseCode)
      ? reuseCode
      : generateShortCode();

    // JSON文字列として保存することでFirebaseのキー文字制限や空配列消失を完全回避
    const stateJson = JSON.stringify(state);
    const summary = summarizeSave(state);
    const payload = {
      v: 2,
      code,
      pinHash: hashPin(code, pin4),
      summary,
      sizeBytes: stateJson.length,
      updatedAt: Date.now(),
      stateJson
    };

    const res = await fetch(`${baseUrl}/saveTransfers/${encodeURIComponent(code)}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      throw new Error(`クラウド保存に失敗しました (HTTP ${res.status})`);
    }

    // 発行したコードをセーブ側にも控えておく（再更新が1タップで可能）
    state.cloudTransferCode = code;
    if (typeof saveGame === "function") try { saveGame(); } catch (_) {}

    return { code, pin: pin4, summary, updatedAt: payload.updatedAt };
  }

  async function fetchFromCloud(rawCode, pin4) {
    const baseUrl = getFirebaseBaseUrl();
    if (!baseUrl) {
      throw new Error("オンライン接続先が設定されていません");
    }
    const code = normalizeCodeInput(rawCode);
    if (!/^MF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
      throw new Error("引き継ぎコードの形式が正しくありません（例：MF-7K9P-3X2A）");
    }
    if (!/^\d{4}$/.test(String(pin4 || ""))) {
      throw new Error("4桁の暗証番号を入力してください");
    }

    const res = await fetch(`${baseUrl}/saveTransfers/${encodeURIComponent(code)}.json?t=${Date.now()}`, {
      cache: "no-store"
    });
    if (!res.ok) {
      throw new Error(`クラウド読込に失敗しました (HTTP ${res.status})`);
    }
    const data = await res.json();
    if (!data || !data.stateJson) {
      throw new Error("その引き継ぎコードのデータは見つかりませんでした");
    }
    if (data.pinHash !== hashPin(code, pin4)) {
      throw new Error("暗証番号が一致しません");
    }

    let parsed = null;
    try {
      parsed = JSON.parse(data.stateJson);
    } catch (_) {
      throw new Error("保存データが破損しているため読み込みを中止しました");
    }
    if (!validateSaveData(parsed)) {
      throw new Error("有効なセーブデータではありません");
    }
    return { code, parsed, summary: summarizeSave(parsed), updatedAt: data.updatedAt || 0 };
  }

  // 旧・長文コード（Base64 / JSON）の後方互換デコーダ
  function tryDecodeLegacyCode(rawText) {
    const txt = String(rawText || "").trim();
    if (!txt) throw new Error("旧コードが空です");
    let parsed = null;
    try {
      if (txt.startsWith("{")) {
        parsed = JSON.parse(txt);
      } else {
        const bin = atob(txt.replace(/\s+/g, ""));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const decoded = new TextDecoder("utf-8").decode(bytes);
        parsed = JSON.parse(decoded);
      }
    } catch (_) {
      try {
        parsed = JSON.parse(decodeURIComponent(escape(atob(txt.replace(/\s+/g, "")))));
      } catch (__) {
        throw new Error("コードが途中で切れているか形式が不正です（末尾までコピーできているか確認してください）");
      }
    }
    if (!validateSaveData(parsed)) {
      throw new Error("セーブデータの必須項目が欠けているため復元を中止しました");
    }
    return parsed;
  }

  // =========================================================
  // 💾 .json バックアップファイル保存
  // =========================================================
  function downloadSaveJsonFile() {
    if (typeof state === "undefined" || !state) {
      showToast?.("セーブデータが見つかりません");
      return;
    }
    const now = new Date();
    const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    const payload = {
      game: "miasma_frontier",
      v: 2,
      exportedAt: Date.now(),
      state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `miasma_save_${ymd}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    playSfx?.("gift");
    showToast?.("💾 セーブファイル（.json）を保存しました！");
  }

  // =========================================================
  // 🖥️ Shadow DOM 引き継ぎモーダル（フリーズ防止＆スマホ入力完全対応）
  // =========================================================
  function ensureModalHost() {
    let host = document.getElementById("mf-cloud-transfer-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "mf-cloud-transfer-host";
      host.style.cssText = "position:fixed; inset:0; z-index:99999; display:none;";
      host.attachShadow({ mode: "open" });
      document.body.appendChild(host);
    }
    return host;
  }

  function openCloudTransferModal(initialTab = "issue") {
    const host = ensureModalHost();
    const sr = host.shadowRoot;

    let tab = initialTab === "restore" ? "restore" : "issue";
    let issuedResult = null;
    let pendingRestore = null; // { sourceLabel, parsed, summary }
    let statusMsg = "";
    let statusIsErr = false;
    let busy = false;
    let draftPin = generatePin4();
    let inputCode = "";
    let inputPin = "";

    const fmtDate = (ts) => {
      if (!ts) return "";
      const d = new Date(ts);
      return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    };

    const render = () => {
      const curSum = typeof state !== "undefined" && state ? summarizeSave(state) : null;
      const savedCode = state?.cloudTransferCode || "";
      const backupInfo = getEmergencyBackupInfo();

      const statusHtml = statusMsg
        ? `<div class="msg ${statusIsErr ? "err" : "ok"}">${esc(statusMsg)}</div>`
        : "";

      let bodyHtml = "";

      if (pendingRestore) {
        const s = pendingRestore.summary;
        bodyHtml = `
          <div class="sec" style="border-color:#10b981; background:rgba(16,185,129,0.12);">
            <h4>✅ 復元データの確認（まだ上書きされていません）</h4>
            <p style="margin-bottom:8px;">以下のデータで現在の端末データを上書きしますか？</p>
            <div class="preview-grid">
              <div><span>隊長名</span><strong>${esc(s.name)}</strong></div>
              <div><span>ランク/Lv</span><strong>Lv.${s.rank}</strong></div>
              <div><span>所持隊員</span><strong>${s.chars}名</strong></div>
              <div><span>結晶石</span><strong>💎 ${s.gems.toLocaleString()}</strong></div>
            </div>
            <p class="note" style="margin-top:8px;">※安全のため、上書き直前の現在データは自動退避されます。</p>
            <div style="display:grid; grid-template-columns:1fr 1.4fr; gap:8px; margin-top:10px;">
              <button class="btn" id="ct-cancel-apply">キャンセル</button>
              <button class="btn btn-go" id="ct-confirm-apply">🔄 このデータで復元する</button>
            </div>
          </div>
        `;
      } else if (tab === "issue") {
        bodyHtml = `
          <div class="sec" style="border-color:#38bdf8;">
            <h4>☁️ 短いコードでクラウド保存（おすすめ）</h4>
            <p>現在のセーブデータをクラウドに保存し、<strong>12文字の短いコード＋4桁暗証番号</strong>を発行します。長文コピー切れの心配がありません。</p>
            ${curSum ? `<p class="note">現在データ：<strong>${esc(curSum.name)}</strong>（Lv.${curSum.rank} ／ 隊員${curSum.chars}名 ／ 💎${curSum.gems.toLocaleString()}）</p>` : ""}
            <label class="lbl">4桁の暗証番号（好きな数字4桁に変更OK）</label>
            <input id="ct-pin-issue" class="inp" type="tel" maxlength="4" value="${esc(draftPin)}" placeholder="例：1234" />
            <div style="display:grid; grid-template-columns:${savedCode ? "1fr 1fr" : "1fr"}; gap:6px; margin-top:8px;">
              <button class="btn btn-go" id="ct-do-issue" ${busy ? "disabled" : ""}>${busy ? "保存中…" : "☁️ 新しいコードを発行"}</button>
              ${savedCode ? `<button class="btn btn-sub" id="ct-do-update" ${busy ? "disabled" : ""}>🔄 前回コードを上書き更新</button>` : ""}
            </div>
            ${savedCode && !issuedResult ? `<p class="note" style="margin-top:6px;">前回発行コード：<strong>${esc(savedCode)}</strong></p>` : ""}
          </div>

          ${issuedResult ? `
            <div class="sec" style="border-color:#facc15; background:rgba(250,204,21,0.12);">
              <h4>🎫 引き継ぎコード発行完了！</h4>
              <div class="code-box">
                <div style="font-size:10px; color:#cbd5e1;">引き継ぎコード（12文字）</div>
                <div class="big-code">${esc(issuedResult.code)}</div>
                <div style="font-size:12px; color:#fde047; font-weight:900; margin-top:4px;">暗証番号：${esc(issuedResult.pin)}</div>
              </div>
              <button class="btn btn-go" id="ct-copy-issued" style="width:100%; margin-top:8px;">📋 コードと暗証番号をコピー</button>
              <p class="note" style="margin-top:6px;">※スクショまたはメモに控えて、新しい端末の「データを復元」タブで入力してください。</p>
            </div>
          ` : ""}

          <div class="sec" style="border-color:#64748b;">
            <h4>💾 端末へファイル保存（オフライン保険）</h4>
            <p>セーブデータを丸ごと <strong>.json ファイル</strong> としてダウンロード保存します。</p>
            <button class="btn" id="ct-dl-file" style="width:100%; margin-top:6px;">📥 セーブファイル(.json)を保存</button>
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="sec" style="border-color:#10b981;">
            <h4>☁️ 短いコードからデータを復元</h4>
            <label class="lbl">引き継ぎコード（12文字）</label>
            <input id="ct-code-in" class="inp" type="text" value="${esc(inputCode)}" placeholder="例：MF-7K9P-3X2A" autocomplete="off" />
            <label class="lbl" style="margin-top:7px;">4桁の暗証番号</label>
            <input id="ct-pin-in" class="inp" type="tel" maxlength="4" value="${esc(inputPin)}" placeholder="4桁の数字" autocomplete="off" />
            <button class="btn btn-go" id="ct-do-fetch" style="width:100%; margin-top:9px;" ${busy ? "disabled" : ""}>
              ${busy ? "確認中…" : "🔍 データを照会して確認する"}
            </button>
          </div>

          <div class="sec" style="border-color:#38bdf8;">
            <h4>📂 保存した .json ファイルから復元</h4>
            <p>「セーブファイルを保存」でダウンロードした .json ファイルを選んで復元できます。</p>
            <input id="ct-file-in" type="file" accept=".json,application/json,text/plain" style="display:none;" />
            <button class="btn btn-sub" id="ct-pick-file" style="width:100%; margin-top:6px;">📂 .json ファイルを選択して確認</button>
          </div>

          <details class="sec" style="border-color:#475569;">
            <summary style="cursor:pointer; font-size:11.5px; font-weight:900; color:#cbd5e1;">📜 旧・長文コードから復元したい場合</summary>
            <p class="note" style="margin-top:6px;">以前の長文コードをメモ済みの方はここに貼り付けてください。破損時は上書きせず中止します。</p>
            <textarea id="ct-legacy-in" class="inp" rows="3" placeholder="旧引き継ぎコードを貼り付け"></textarea>
            <button class="btn" id="ct-do-legacy" style="width:100%; margin-top:6px;">🔍 旧コードを確認する</button>
          </details>

          ${backupInfo ? `
            <div class="sec" style="border-color:#f59e0b; background:rgba(245,158,11,0.10);">
              <h4>🛟 緊急ロールバック（直前のデータに戻す）</h4>
              <p class="note">退避日時：${fmtDate(backupInfo.savedAt)} ／ ${esc(backupInfo.summary?.name || "隊長")}（Lv.${backupInfo.summary?.rank || 1}）</p>
              <button class="btn" id="ct-rollback" style="width:100%; margin-top:6px; border-color:#f59e0b; color:#fde047;">↩ 引き継ぎ直前のデータに戻す</button>
            </div>
          ` : ""}
        `;
      }

      sr.innerHTML = `
        <style>
          .ov { position:fixed; inset:0; background:rgba(2,6,23,0.82); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box; }
          .box { width:100%; max-width:440px; max-height:88dvh; display:flex; flex-direction:column; background:#0f172a; color:#f8fafc; border:2px solid #facc15; border-radius:14px; padding:13px; box-sizing:border-box; text-align:left; font-family:inherit; box-shadow:0 14px 36px rgba(0,0,0,0.72); }
          .top { display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px; flex-shrink:0; }
          .tabs { display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:10px; flex-shrink:0; }
          .tab { background:#1e293b; color:#cbd5e1; border:1.5px solid #334155; border-radius:9px; padding:8px 4px; font-size:11.5px; font-weight:900; cursor:pointer; }
          .tab.on { background:linear-gradient(135deg,#f59e0b,#eab308); color:#111827; border-color:#fde047; }
          .body { overflow-y:auto; flex:1; }
          .sec { background:#141a2e; border:1.5px solid #334155; border-radius:10px; padding:10px 11px; margin-bottom:9px; }
          .sec h4 { margin:0 0 6px; font-size:12.5px; color:#fde047; }
          .sec p { margin:0 0 5px; font-size:11px; line-height:1.5; color:#e2e8f0; }
          .note { font-size:10px !important; color:#94a3b8 !important; }
          .lbl { display:block; font-size:10.5px; font-weight:900; color:#cbd5e1; margin-bottom:3px; }
          .inp { width:100%; box-sizing:border-box; padding:9px 10px; border-radius:8px; border:1.5px solid #475569; background:#0b1120; color:#fff; font-size:14px; font-weight:800; font-family:monospace; }
          .btn { background:#1e293b; color:#f8fafc; border:1.5px solid #64748b; border-radius:9px; padding:8px 10px; font-size:11.5px; font-weight:900; cursor:pointer; }
          .btn:disabled { opacity:0.5; cursor:not-allowed; }
          .btn-go { background:linear-gradient(135deg,#10b981,#059669); border-color:#34d399; color:#fff; }
          .btn-sub { background:linear-gradient(135deg,#0284c7,#0369a1); border-color:#38bdf8; color:#fff; }
          .code-box { background:#0b1120; border:2px dashed #facc15; border-radius:10px; padding:10px; text-align:center; }
          .big-code { font-size:22px; font-weight:900; letter-spacing:2px; color:#fff; font-family:monospace; margin-top:2px; user-select:all; }
          .msg { padding:8px 10px; border-radius:8px; font-size:11px; font-weight:900; margin-bottom:8px; }
          .msg.ok { background:rgba(16,185,129,0.2); border:1px solid #10b981; color:#6ee7b7; }
          .msg.err { background:rgba(244,63,94,0.2); border:1px solid #f43f5e; color:#fda4af; }
          .preview-grid { display:grid; grid-template-columns:1fr 1fr; gap:6px; }
          .preview-grid > div { background:#0b1120; border:1px solid #334155; border-radius:8px; padding:6px 8px; }
          .preview-grid span { display:block; font-size:9.5px; color:#94a3b8; }
          .preview-grid strong { font-size:12.5px; color:#fff; }
        </style>
        <div class="ov" id="ct-ov">
          <div class="box" id="ct-box">
            <div class="top">
              <strong style="font-size:14.5px; color:#fde047;">☁️ データ引き継ぎ（短縮コード対応）</strong>
              <button class="btn" id="ct-close" style="padding:5px 10px; border-color:#facc15;">閉じる ✕</button>
            </div>
            ${!pendingRestore ? `
              <div class="tabs">
                <button class="tab ${tab === "issue" ? "on" : ""}" data-tab="issue">☁️ コード発行・保存</button>
                <button class="tab ${tab === "restore" ? "on" : ""}" data-tab="restore">🔄 データを復元</button>
              </div>
            ` : ""}
            <div class="body">
              ${statusHtml}
              ${bodyHtml}
            </div>
          </div>
        </div>
      `;

      // イベント接続
      sr.getElementById("ct-ov")?.addEventListener("click", (e) => {
        if (e.target.id === "ct-ov" && !busy) host.style.display = "none";
      });
      sr.getElementById("ct-box")?.addEventListener("click", e => e.stopPropagation());
      sr.getElementById("ct-close")?.addEventListener("click", () => { if (!busy) host.style.display = "none"; });

      sr.querySelectorAll(".tab").forEach(b => {
        b.addEventListener("click", () => {
          tab = b.getAttribute("data-tab") || "issue";
          statusMsg = "";
          playSfx?.("tap");
          render();
        });
      });

      const pinIssueEl = sr.getElementById("ct-pin-issue");
      pinIssueEl?.addEventListener("input", () => { draftPin = pinIssueEl.value.replace(/[^0-9]/g, "").slice(0, 4); pinIssueEl.value = draftPin; });

      const codeInEl = sr.getElementById("ct-code-in");
      codeInEl?.addEventListener("input", () => { inputCode = codeInEl.value; });

      const pinInEl = sr.getElementById("ct-pin-in");
      pinInEl?.addEventListener("input", () => { inputPin = pinInEl.value.replace(/[^0-9]/g, "").slice(0, 4); pinInEl.value = inputPin; });

      const runIssue = async (reuse) => {
        if (busy) return;
        busy = true; statusMsg = ""; statusIsErr = false; render();
        try {
          const res = await uploadToCloud(draftPin, reuse ? savedCode : "");
          issuedResult = res;
          statusMsg = "クラウドへ安全に保存しました！下の12文字コードと暗証番号を控えてください。";
          statusIsErr = false;
          playSfx?.("gift");
        } catch (err) {
          statusMsg = err?.message || "保存に失敗しました";
          statusIsErr = true;
        } finally {
          busy = false; render();
        }
      };

      sr.getElementById("ct-do-issue")?.addEventListener("click", () => runIssue(false));
      sr.getElementById("ct-do-update")?.addEventListener("click", () => runIssue(true));

      sr.getElementById("ct-copy-issued")?.addEventListener("click", () => {
        if (!issuedResult) return;
        const copyText = `引き継ぎコード：${issuedResult.code}\n暗証番号：${issuedResult.pin}`;
        try { navigator.clipboard?.writeText(copyText); } catch (_) {}
        showToast?.("📋 12文字コードと暗証番号をコピーしました！");
        playSfx?.("tap");
      });

      sr.getElementById("ct-dl-file")?.addEventListener("click", () => downloadSaveJsonFile());

      sr.getElementById("ct-do-fetch")?.addEventListener("click", async () => {
        if (busy) return;
        busy = true; statusMsg = ""; statusIsErr = false; render();
        try {
          const res = await fetchFromCloud(inputCode, inputPin);
          pendingRestore = { sourceLabel: `クラウド(${res.code})`, parsed: res.parsed, summary: res.summary };
          statusMsg = "データを照会しました。内容を確認してから復元を押してください。";
          statusIsErr = false;
          playSfx?.("switch");
        } catch (err) {
          statusMsg = err?.message || "照会に失敗しました";
          statusIsErr = true;
        } finally {
          busy = false; render();
        }
      });

      const fileIn = sr.getElementById("ct-file-in");
      sr.getElementById("ct-pick-file")?.addEventListener("click", () => fileIn?.click());
      fileIn?.addEventListener("change", () => {
        const f = fileIn.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const raw = JSON.parse(String(reader.result || ""));
            const targetState = raw?.state && validateSaveData(raw.state) ? raw.state : raw;
            if (!validateSaveData(targetState)) throw new Error("有効なセーブファイルではありません");
            pendingRestore = { sourceLabel: f.name, parsed: targetState, summary: summarizeSave(targetState) };
            statusMsg = "ファイルを読み込みました。内容を確認してから復元を押してください。";
            statusIsErr = false;
            playSfx?.("switch");
          } catch (err) {
            statusMsg = err?.message || "ファイルの読み込みに失敗しました";
            statusIsErr = true;
          }
          render();
        };
        reader.readAsText(f, "utf-8");
      });

      sr.getElementById("ct-do-legacy")?.addEventListener("click", () => {
        const rawTxt = sr.getElementById("ct-legacy-in")?.value || "";
        try {
          const parsed = tryDecodeLegacyCode(rawTxt);
          pendingRestore = { sourceLabel: "旧コード", parsed, summary: summarizeSave(parsed) };
          statusMsg = "旧コードの検証に成功しました。内容を確認してから復元を押してください。";
          statusIsErr = false;
          playSfx?.("switch");
        } catch (err) {
          statusMsg = err?.message || "旧コードの解析に失敗しました";
          statusIsErr = true;
        }
        render();
      });

      sr.getElementById("ct-cancel-apply")?.addEventListener("click", () => {
        pendingRestore = null;
        statusMsg = "復元をキャンセルしました";
        statusIsErr = false;
        render();
      });

      sr.getElementById("ct-confirm-apply")?.addEventListener("click", () => {
        if (!pendingRestore) return;
        try {
          applyRestoredState(pendingRestore.parsed);
          showToast?.("✅ データを復元しました！画面を再読み込みします…");
          playSfx?.("win");
          host.style.display = "none";
          setTimeout(() => location.reload(), 650);
        } catch (err) {
          pendingRestore = null;
          statusMsg = err?.message || "復元に失敗しました";
          statusIsErr = true;
          render();
        }
      });

      sr.getElementById("ct-rollback")?.addEventListener("click", () => {
        const bk = getEmergencyBackupInfo();
        if (!bk) return;
        pendingRestore = { sourceLabel: "緊急退避バックアップ", parsed: bk.state, summary: summarizeSave(bk.state) };
        statusMsg = "引き継ぎ直前の退避データを読み込みました。";
        statusIsErr = false;
        render();
      });
    };

    render();
    host.style.display = "block";
    playSfx?.("switch");
  }

  // =========================================================
  // 🔗 既存の「データ引き継ぎ」ボタンを安全版モーダルへ自動接続
  // =========================================================
  function installButtonInterceptor() {
    if (document._mfCloudTransferClickBound) return;
    document._mfCloudTransferClickBound = true;

    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.("button, a");
      if (!btn || btn.closest("#mf-cloud-transfer-host")) return;
      const txt = (btn.textContent || "").trim();
      if (!txt || txt.length > 26) return;
      if (/引き継ぎ|引継ぎ|データ移行|セーブ移行/.test(txt)) {
        e.preventDefault();
        e.stopPropagation();
        const isRestore = /復元|入力|読込|読み込|インポート/.test(txt);
        openCloudTransferModal(isRestore ? "restore" : "issue");
      }
    }, true);
  }

  window.openCloudTransferModal = openCloudTransferModal;
  window.MF_CLOUD_TRANSFER = {
    open: openCloudTransferModal,
    downloadJson: downloadSaveJsonFile
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installButtonInterceptor);
  else installButtonInterceptor();
})();
