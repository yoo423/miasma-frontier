// =========================================================
// 📚 ミアズマ・フロンティア 完全攻略Wiki（正式リリース最新総まとめ版）
// =========================================================
let wikiActiveCat = "all";
let wikiSearchQuery = "";

const WIKI_COMPLETE_CATS = [
  { id: "all",     label: "📚 すべて" },
  { id: "basic",   label: "🧭 基本" },
  { id: "battle",  label: "⚔️ 戦闘" },
  { id: "growth",  label: "🌌 UR・育成" },
  { id: "shop",    label: "💎 ガチャ・店" },
  { id: "goals",   label: "🏆 目標・派遣" },
  { id: "endgame", label: "👑 エンド" }
];

const WIKI_COMPLETE_DB = [
  // ===== 🧭 基本・序盤 =====
  {
    id: "wiki_start_guide",
    cat: "basic",
    badge: "基本",
    title: "🚀 序盤の進め方＆最速で強くなるコツ",
    html: `
      <ol style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>メインストーリー第1〜2章を進める</strong>：霧獣討伐・キャンプ・育成クエストなどの機能が順番に解放されます。</li>
        <li><strong>ホーム上部の『🧭 開拓ロードマップ』を指標にする</strong>：STEP 1 から順番に達成すると大量の結晶石・パック券・限定IDカードフレームがもらえます。</li>
        <li><strong>戦術カードを集めて強化する</strong>：攻撃札だけでなく、回復・防壁・バフ・崩し札もすべてLv強化で性能が大きく伸びます。</li>
        <li><strong>日課を習慣にする</strong>：ログインボーナス・デイリー任務・無限タワー毎日掃討・極限レイド（1日3回）・控え隊員の前線派遣を回すと安定して強くなれます。</li>
      </ol>
    `
  },
  {
    id: "wiki_reclaim_save",
    cat: "basic",
    badge: "重要",
    title: "🌍 地上奪還率とセーブデータの守り方",
    html: `
      <p style="margin:4px 0;"><strong>■ 地上奪還率（0.0%〜100.0%）</strong><br>
      物語踏破（25%）・ボス5段階制覇（45%）・開拓/タワー/絆/レイド（30%）の合計で上昇します。<strong>10%ごとに全隊員の戦力が永続+1%（最大+10%）</strong>され、20%刻みでホームの空から瘴霧が晴れて特別報酬＆通信が届きます。</p>
      <p style="margin:6px 0 0;"><strong>■ セーブデータ保護</strong><br>
      データはブラウザに自動保存されます。機種変更やキャッシュ削除に備え、設定画面の<strong>『セーブデータ書き出し』</strong>でバックアップコードを保存しておくのがおすすめです。</p>
    `
  },

  // ===== ⚔️ バトル・戦術 =====
  {
    id: "wiki_battle_chain",
    cat: "battle",
    badge: "戦闘",
    title: "⚡ 3連チェイン・AP管理・EX必殺技",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>3連チェイン</strong>：1ターンにカードを3枚選択して発動すると、3枚目の威力にチェインボーナスが乗ります。</li>
        <li><strong>崩し（行動キャンセル）</strong>：敵が<strong>『チャージ（溜め・大技準備）』状態</strong>のときに『崩し』カードを出すと、敵の大技を<strong>強制キャンセル＆スタン</strong>させ、そのターンの敵行動を丸ごとスキップできます。</li>
        <li><strong>部位破壊</strong>：大型ボスには破壊可能な部位があり、削り切ると大ダメージ・敵の弱体化・希少クラフト素材ドロップが発生します。</li>
        <li><strong>EX必殺技</strong>：カード使用や被弾でEXゲージが100%になると、AP消費なしで超強力な切り札を放てます。</li>
      </ul>
    `
  },
  {
    id: "wiki_elements",
    cat: "battle",
    badge: "元素",
    title: "🔥 6元素と元素反応コンボ一覧",
    html: `
      <p style="margin:4px 0;">敵に属性を付着させた状態で別の属性を当てると強力な<strong>元素反応</strong>が発動します。</p>
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li>🔥炎 ＋ 💧水 ＝ <strong>蒸発</strong>（大ダメージ倍率）</li>
        <li>🔥炎 ＋ ❄️氷 ＝ <strong>融解</strong>（特大ダメージ倍率）</li>
        <li>🔥炎 ＋ ⚡雷 ＝ <strong>過負荷</strong>（追加爆発＋体勢削り）</li>
        <li>💧水 ＋ ⚡雷 ＝ <strong>感電</strong>（継続追加ダメージ）</li>
        <li>💧水 ＋ ❄️氷 ＝ <strong>凍結</strong>（敵の行動阻害・被ダメ増）</li>
        <li>🌪️風 / ✨煌 ＋ 各元素 ＝ <strong>拡散・共鳴</strong>（追加ダメージ＆ゲージ加速）</li>
      </ul>
    `
  },

  // ===== 🌌 UR・育成・限界超越 =====
  {
    id: "wiki_ur_rank",
    cat: "growth",
    badge: "🌌 UR",
    title: "🌌 最高位『UR』ランクの仕様（隊員＆戦術カード）",
    html: `
      <p style="margin:4px 0;">SSRを超える最高レアリティ<strong>『🌌 UR』</strong>が隊員・戦術カードの双方に存在します。</p>
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>UR隊員</strong>：限定スカウトの目玉隊員および最終覚醒枠。基礎ステータス・成長係数・固有スキルすべてが最高峰で、虹色のURバッジとプリズム枠が付きます。</li>
        <li><strong>UR戦術カード</strong>：イベント限定・パス限定・究極鍛造【極】などの最希少カード。レベル強化時の伸び率がSSR以上（攻撃+22%/Lv・バフ+24%/Lv 等）に設定されています。</li>
        <li><strong>カード図鑑</strong>：『🌌 UR』専用フィルターでURカードだけを一覧確認できます。</li>
      </ul>
    `
  },
  {
    id: "wiki_card_growth",
    cat: "growth",
    badge: "カード",
    title: "🃏 戦術カードの強化（全効果対応＆Lv.6〜青天井）",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>全効果が成長</strong>：攻撃倍率だけでなく、<strong>HP回復量・防壁強度・反撃倍率・次撃バフ倍率・装甲貫通・EX増加量・防御DOWN持続ターン</strong>すべてがカードLvに応じて強化されます。</li>
        <li><strong>Lv.1〜5（通常強化）</strong>：クレジット＋元素コアで手動強化できます（デッキ投入枚数制限とLv強化は独立しています）。</li>
        <li><strong>Lv.6〜∞（限界超越）</strong>：Lv.5到達後、カード詳細の下部に<strong>『🌌 カード限界超越』</strong>が出現。元素コア・クレスト・クレジット（5Lvごとに虹コア）を消費して上限なしで強化でき、回復札はLv.6以降で防壁＆EX加速も追加成長します。</li>
      </ul>
    `
  },
  {
    id: "wiki_uncapped_char",
    cat: "growth",
    badge: "青天井",
    title: "♾️ 隊員の限界超越育成（Lv.101〜∞ ＆ 凸上限解放）",
    html: `
      <p style="margin:4px 0;">通常育成で<strong>Lv.100</strong>（昇格ランク最大）に到達した隊員は、詳細画面の下部に<strong>『🌌 限界超越育成』</strong>が解放されます。</p>
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>青天井レベル（Lv.101〜∞）</strong>：作戦記録・元素コア・スター・クレスト・クレジット（10Lv刻みの節目で虹コア）を消費し、<strong>1Lvごとに全ステ＆戦力が複利で +3.5%</strong> 上昇します。</li>
        <li><strong>レベル連動・超越凸（+6〜∞）</strong>：完凸（+5）済みの隊員は、<strong>Lv.110で凸+6、以降10Lvごとに凸上限が+1ずつ解放</strong>されます。</li>
        <li><strong>超越凸の効果</strong>：虹コア・クレスト・元素コア・クレジットを消費し、<strong>1凸ごとに全ステ＆戦力が +15%</strong> 上昇します。無限タワー深淵（101F〜200F）や終焉攻略の鍵です。</li>
      </ul>
    `
  },

  // ===== 💎 ガチャ・ショップ =====
  {
    id: "wiki_gacha_spec",
    cat: "shop",
    badge: "スカウト",
    title: "🌠 軌道スカウト確率・天井＆スター・クレスト交換所",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>消費結晶石</strong>：1回 💎160 ／ 10連 💎1,600</li>
        <li><strong>最高レア（UR/SSR）確率</strong>：基本 0.80%（120連目から確率が段階的に急上昇し、<strong>150連目で確定天井</strong>／ピックアップ率50%・すり抜け後の次回天井はPU確定）。</li>
        <li><strong>スター・クレスト交換所</strong>：完凸超過やエンドコンテンツで貯まる💠スター・クレストを使い、🌈虹の共鳴コア（1,000）・💎結晶石×160（150）・🎟️パック券×5（120）・各種育成素材と交換できます。</li>
      </ul>
    `
  },
  {
    id: "wiki_premium_shop",
    cat: "shop",
    badge: "新設",
    title: "💎 星晶ブティック（ジェム専用・高級ショップ）",
    html: `
      <p style="margin:4px 0;">ショップ画面の最上部から入店できる、結晶石（ジェム）専用の特選ショップです。</p>
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>📅 月間特選（毎月1日更新）</strong>：🌈虹の共鳴コア（💎3,200）・💠クレスト×300（💎1,600）・🎟️パック券×15・極限育成パック・ブーケ束。</li>
        <li><strong>🗓️ 週間補給（毎週月曜更新）</strong>：⚡予備EN+240（💎120）・🪙軍資金15万（💎240）・⛏️結晶鉱×60（💎300）。</li>
        <li><strong>👑 永続特権・限定品（買切り）</strong>：所持するだけで全隊員戦力が永続アップする<strong>『🎖️ 星晶の勲章 I〜III（最大+6%）』</strong>、限定IDカード枠<strong>『💎 白金プラチナ枠』</strong>、高級称号を購入できます。</li>
      </ul>
    `
  },

  // ===== 🏆 目標・実績・派遣・イベント =====
  {
    id: "wiki_roadmap_ach",
    cat: "goals",
    badge: "目標",
    title: "🧭 開拓ロードマップ（STEP 1〜10）＆ 実績（全92種）",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>開拓ロードマップ（全10段階）</strong>：STEP 1 から順番に完走していく長期目標。STEP 7〜10では無限タワー200F・レイド隠しランク・地上奪還率100%などの頂点目標と、専用IDカードフレーム＆🌈虹コアが解放されます（※前のSTEPを受け取ると次が解放されます）。</li>
        <li><strong>実績・アチーブメント（全92種）</strong>：戦術・育成・収集・エンドコンテンツの4カテゴリ。達成ごとに結晶石・パック券・クレスト・虹コアを獲得できます。</li>
      </ul>
    `
  },
  {
    id: "wiki_dispatch_weekly",
    cat: "goals",
    badge: "日課/週課",
    title: "🚁 前線派遣・🎯 週替わり挑戦・🎪 月次特別作戦",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>控え隊員の前線派遣</strong>：編成外の控え隊員を最大3部隊（4〜24時間）遠征させ、結晶石・パック券・ブーケ・元素コア・クレストを自動回収。高Lv隊員ほど大成功（報酬1.5倍）率が上がります。</li>
        <li><strong>週替わり戦術チャレンジ</strong>：毎週月曜0時に更新される5つの縛りお題（属性封印・部位解体・速攻・災厄撃破など）。全制覇で追加ボーナス。</li>
        <li><strong>月次特別作戦（イベント）</strong>：限定物語・適性ボーナス付き討伐・EN消費0の高難度EX3戦・累計功績Pt報酬（5,000Pt以降も1,000Ptごとに継続報酬あり）・特別補給所を楽しめます。</li>
      </ul>
    `
  },

  // ===== 👑 エンドコンテンツ =====
  {
    id: "wiki_hunt_tiers",
    cat: "endgame",
    badge: "討伐",
    title: "🩸 霧獣討伐（通常〜★★★★終焉）の報酬ルール",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li>各ボスに<strong>通常／★強敵／★★極限／★★★災厄／★★★★終焉</strong>の5段階があります。</li>
        <li><strong>初回撃破ボーナス</strong>：各ボス×各難易度の初回撃破で豪華な💎結晶石を獲得できます。</li>
        <li><strong>2回目以降の周回</strong>：EN消費なしでクレジット・戦術パック券・部位破壊素材（武装鍛造用）を何度でも集められます。</li>
      </ul>
    `
  },
  {
    id: "wiki_tower",
    cat: "endgame",
    badge: "無限",
    title: "🗼 無限の瘴霧タワー（1F〜100F ＋ 無限深淵領域）",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>EN消費ゼロ・上限なし</strong>：1〜100Fは第1〜6章の敵が登場し、<strong>101F以降は『♾️ 無限深淵領域』</strong>として際限なく強敵が待ち受けます。</li>
        <li><strong>節目報酬</strong>：5F/10Fごとのボス報酬に加え、<strong>100F以降は50Fごとに🌈虹の共鳴コア＋大量クレスト＋限定称号</strong>を獲得できます。</li>
        <li><strong>毎日掃討ボーナス</strong>：最高踏破階層に応じて毎日1回、結晶石（最大💎100/日）・作戦記録・クレジット・（100F以上は）スター・クレストを受け取れます。</li>
      </ul>
    `
  },
  {
    id: "wiki_raid",
    cat: "endgame",
    badge: "レイド",
    title: "☄️ 極限レイド（5Tスコアアタック＆隠しランク12種）",
    html: `
      <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
        <li><strong>1日3回・EN消費なし</strong>：日替わり全7大ボスに対し、5ターンで叩き出した総ダメージで評価が決まります。</li>
        <li><strong>基本5ランク</strong>：C / B / A / S / SS（220,000 DMG〜）。</li>
        <li><strong>未知の隠しランク12種</strong>：SSを超えた先（40万DMG〜1,100万DMG）に <strong>SSS・EX・EX+・Z・ZZ・Ω・Ω+・APEX・MYTH・∞・ORIGIN・ZERO-BREAKER</strong> が隠されています。初発見ごとに豪華な💎結晶石＋💠クレスト＋限定称号が解放されます！</li>
      </ul>
    `
  }
];

function wikiEsc(s) {
  if (typeof escapeHtml === "function") return escapeHtml(s);
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

function renderCompleteWikiBox() {
  const host =
    document.getElementById("wiki-complete-hub") ||
    document.getElementById("view-wiki") ||
    document.getElementById("view-glossary");
  if (!host) return;

  let hub = document.getElementById("wiki-complete-hub");
  if (!hub) {
    hub = document.createElement("div");
    hub.id = "wiki-complete-hub";
    hub.style.marginBottom = "12px";
    host.prepend(hub);
      // もともとあった古い攻略ガイドを非表示にして最新Wikiのみ表示
  Array.from(host.children).forEach(el => {
    if (el.id !== "wiki-complete-hub") el.style.display = "none";
  });

  }

  const q = String(wikiSearchQuery || "").trim().toLowerCase();
  const filtered = WIKI_COMPLETE_DB.filter(item => {
    const catOk = wikiActiveCat === "all" || item.cat === wikiActiveCat;
    if (!catOk) return false;
    if (!q) return true;
    const plain = `${item.title} ${item.badge} ${item.html.replace(/<[^>]+>/g, " ")}`.toLowerCase();
    return plain.includes(q);
  });

  hub.innerHTML = `
    <div class="card" style="border-color:#38a3ff; background:linear-gradient(135deg, rgba(56,163,255,0.14), rgba(157,78,221,0.14)); margin-bottom:9px;">
      <div class="top-row" style="margin-bottom:6px;">
        <strong style="font-size:14.5px;">📚 ミアズマ・フロンティア 完全攻略Wiki</strong>
        <span class="tag" style="background:#ffd13b; color:#111; font-weight:900;">正式版最新</span>
      </div>
      <div style="font-size:10.5px; color:var(--muted); margin-bottom:8px; line-height:1.45;">
        🌌 UR仕様・行動キャンセル・青天井の限界超越・星晶ブティック・ロードマップ10段階・隠しランクまで全仕様を網羅！
      </div>
      <input
        id="wiki-search-input"
        type="text"
        value="${wikiEsc(wikiSearchQuery)}"
        placeholder="🔍 キーワード検索（例：UR、崩し、超越、ブティック、隠しランク…）"
        style="width:100%; box-sizing:border-box; padding:8px 10px; border-radius:9px; border:1.5px solid var(--border); background:var(--surface); color:var(--ink); font-size:12px; margin-bottom:8px;"
        oninput="wikiSearchQuery = this.value; renderCompleteWikiBox();"
      />
      <div style="display:flex; gap:4px; flex-wrap:wrap;">
        ${WIKI_COMPLETE_CATS.map(c => `
          <button class="btn-xs ${wikiActiveCat === c.id ? "btn-primary" : ""}" style="font-size:10px; padding:5px 7px;" onclick="wikiActiveCat='${c.id}'; if(typeof playSfx==='function') playSfx('tap'); renderCompleteWikiBox();">
            ${c.label}
          </button>
        `).join("")}
      </div>
    </div>

    <div style="display:flex; flex-direction:column; gap:7px;">
      ${filtered.length === 0 ? `
        <div class="card" style="text-align:center; font-size:11.5px; color:var(--muted); padding:16px;">
          該当する項目が見つかりませんでした。別のキーワードをお試しください。
        </div>
      ` : filtered.map((it, idx) => `
        <details class="card" style="padding:9px 11px; text-align:left;" ${(q || idx < 2) ? "open" : ""}>
          <summary style="cursor:pointer; font-weight:900; font-size:12.5px; list-style:none; display:flex; align-items:center; justify-content:space-between; gap:6px;">
            <span>${wikiEsc(it.title)}</span>
            <span class="tag" style="flex-shrink:0; font-size:9.5px;">${wikiEsc(it.badge)}</span>
          </summary>
          <div style="margin-top:8px; padding-top:7px; border-top:1px dashed var(--border); font-size:11.5px; line-height:1.55; color:var(--ink);">
            ${it.html}
          </div>
        </details>
      `).join("")}
    </div>
  `;

  // 検索入力中にフォーカスを維持
  if (q && document.activeElement?.id !== "wiki-search-input") {
    const inp = document.getElementById("wiki-search-input");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  }
}

window.WIKI_COMPLETE_CATS = WIKI_COMPLETE_CATS;
window.WIKI_COMPLETE_DB = WIKI_COMPLETE_DB;
window.renderCompleteWikiBox = renderCompleteWikiBox;
window.renderWikiView = renderCompleteWikiBox;

(function installWikiHooks() {
  if (typeof window.switchView === "function" && !window.switchView._wikiHooked) {
    const orig = window.switchView;
    window.switchView = function(v) {
      const r = orig.apply(this, arguments);
      if (v === "wiki" || v === "glossary") setTimeout(renderCompleteWikiBox, 30);
      return r;
    };
    window.switchView._wikiHooked = true;
  }
  const boot = () => setTimeout(renderCompleteWikiBox, 260);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
