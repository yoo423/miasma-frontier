// ---------- ⏳ 読み込み画面（Tips＆全画像アセット事前プリロード） ----------
const LOADING_TIPS = [
  "敵の『🛡️装甲硬化』や『⚡必殺チャージ』には【崩し】カードを合わせると大ダメージ＆行動キャンセル！",
  "『🔥炎×❄️氷＝融解(2.2倍)』『🔥炎×💧水＝蒸発(2.0倍)』『💧水×❄️氷＝凍結』で強敵を圧倒しよう。",
  "毎ターン手札から3枚すべて出し切ると、3枚目の威力が+30%＆EX必殺ゲージが大きく溜まります。",
  "同属性2名以上、または4属性バラバラ編成で『⚡元素共鳴』が発動！プリセット5枠で使い分けよう。",
  "スカウトで重なった隊員は『✨共鳴の記憶』になり、隊員詳細から手動で限界突破！完凸超過は『💠クレスト』へ自動変換されます。",
  "控えの隊員は『🚁前線派遣』へ送り出そう。時間経過で💎結晶石や🎟️パック券、💐ブーケを持ち帰ってくれます。",
  "ホームの『🪪IDカード』は共有リンクや掲示板コードで友達と見せ合えます。名刺帳にコレクションしよう！",
  "開拓マップは25%ごとに『🚨関門ガーディアン』が出現！突破すると上限解放＆豪華マイルストーン報酬がもらえます。",
  "討伐は『通常』〜『★★★★終焉』の5段階。各難易度ごとの初回撃破ボーナスで💎結晶石と🎟️パック券を大量獲得！",
  "『無限の瘴霧タワー』は登った階層が高いほど、毎日もらえる掃討ボーナスが豪華になります。"
];

window.MF_RESOLVED_IMG_SRC = window.MF_RESOLVED_IMG_SRC || {};
window.MF_PRELOADED_IMAGES = window.MF_PRELOADED_IMAGES || [];

let loadingTimer = null;
let preloadPromise = null;
let preloadState = { total: 0, done: 0, finished: false };

function collectAllImageBases() {
  const bases = [
    "assets/protagonist_m_cool",
    "assets/protagonist_m_genki",
    "assets/protagonist_f_cool",
    "assets/protagonist_f_genki"
  ];
  Object.values(window.MF_DATA?.CHARACTERS || {}).forEach(ch => {
    if (!ch.isProtagonist && ch.id) bases.push(`assets/${ch.id}`);
  });
  const bossIds = [
    "moss_behemoth", "radiant_behemoth", "thunder_wyvern", "radiant_wyvern",
    "glacial_mammoth", "radiant_mammoth", "magma_salamander", "radiant_salamander",
    "abyss_kraken", "radiant_kraken", "spire_seraph", "radiant_zero"
  ];
  bossIds.forEach(id => bases.push(`assets/${id}`));
  return [...new Set(bases)];
}

function preloadSingleBaseImage(base) {
  return new Promise(resolve => {
    if (window.MF_RESOLVED_IMG_SRC[base]) { resolve(true); return; }
    const v = window.MF_IMG_VER || "536";
    const exts = [".jpg", ".jpeg", ".png"];
    let idx = 0;

    const tryNext = () => {
      if (idx >= exts.length) { resolve(false); return; }
      const url = `${base}${exts[idx]}?v=${v}`;
      idx += 1;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        window.MF_RESOLVED_IMG_SRC[base] = url;
        window.MF_PRELOADED_IMAGES.push(img);
        if (typeof img.decode === "function") img.decode().catch(() => {}).finally(() => resolve(true));
        else resolve(true);
      };
      img.onerror = () => tryNext();
      img.src = url;
    };
    tryNext();
  });
}

function startAssetPreload() {
  if (preloadPromise) return preloadPromise;
  const bases = collectAllImageBases();
  preloadState = { total: bases.length, done: 0, finished: false };

  const tasks = bases.map(base =>
    preloadSingleBaseImage(base).finally(() => {
      preloadState.done += 1;
    })
  );

  // 最大6秒の安全タイムアウト付き（低速回線でもフリーズしない）
  preloadPromise = Promise.race([
    Promise.all(tasks),
    new Promise(res => setTimeout(res, 6000))
  ]).finally(() => {
    preloadState.done = preloadState.total;
    preloadState.finished = true;
  });

  return preloadPromise;
}

function showLoadingScreen(label = "作戦データを展開中……", onDone = null, durationMs = 720, waitAssets = false) {
  const ov = document.getElementById("loading-overlay");
  if (!ov) { if (typeof onDone === "function") onDone(); return; }
  clearInterval(loadingTimer);

  const lblEl = document.getElementById("loading-label");
  const tipEl = document.getElementById("loading-tip");
  const fillEl = document.getElementById("loading-bar-fill");
  const pctEl = document.getElementById("loading-pct");

  if (lblEl) lblEl.textContent = label;
  if (tipEl) tipEl.textContent = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  if (fillEl) fillEl.style.width = "0%";
  if (pctEl) pctEl.textContent = "0%";

  ov.classList.add("active");
  if (waitAssets) startAssetPreload();

  const start = Date.now();
  loadingTimer = setInterval(() => {
    const timePct = Math.min(100, Math.round(((Date.now() - start) / durationMs) * 100));
    let p = timePct;

    if (waitAssets) {
      const assetPct = preloadState.total > 0
        ? Math.min(100, Math.round((preloadState.done / preloadState.total) * 100))
        : 100;
      p = preloadState.finished ? timePct : Math.min(timePct, Math.max(8, assetPct));
      if (lblEl) {
        lblEl.textContent = preloadState.finished
          ? "前線キャンプへ接続中……"
          : `隊員・ボス画像を読み込み中… (${preloadState.done}/${preloadState.total})`;
      }
    }

    if (fillEl) fillEl.style.width = `${p}%`;
    if (pctEl) pctEl.textContent = `${p}%`;

    const readyToClose = waitAssets ? (preloadState.finished && timePct >= 100) : (p >= 100);
    if (readyToClose) {
      clearInterval(loadingTimer);
      loadingTimer = null;
      if (fillEl) fillEl.style.width = "100%";
      if (pctEl) pctEl.textContent = "100%";
      setTimeout(() => {
        ov.classList.remove("active");
        if (typeof onDone === "function") onDone();
      }, 120);
    }
  }, 40);
}

// ---------- 🎬 オープニング＆タイトル画面 ----------
const OPENING_SLIDES = [
  { tag: "PROLOGUE I",   title: "百年前、大地は紫の霧に呑まれた", desc: "未知の結晶『アーク』の暴走により、地上は瘴霧ミアズマと霧獣の領域へと変貌した。" },
  { tag: "PROLOGUE II",  title: "天空の避難所・方舟都市リベルタ", desc: "空へ逃れた人類。だが都市を支える中央アーク炉の寿命は、もう長くない。" },
  { tag: "PROLOGUE III", title: "霧を祓う者たち——第7クリアラー小隊", desc: "仲間との絆、6つの元素、そして戦術カードを手に、今ふたたび大地を取り戻す戦いが始まる。" }
];

let opSlideTimer = null;

function startOpeningSequence(forceCinematic = false) {
  const ov = document.getElementById("opening-overlay");
  if (!ov) return;
  ov.classList.add("active");
  startAssetPreload();
  const shouldPlayMovie = forceCinematic || !state?.seenOpening;
  if (shouldPlayMovie) runOpeningSlides(0);
  else showTitleScreen();
}

function runOpeningSlides(idx) {
  clearTimeout(opSlideTimer);
  const cinBox = document.getElementById("op-cinematic-box");
  const titleBox = document.getElementById("op-title-box");
  if (idx >= OPENING_SLIDES.length) {
    if (state) { state.seenOpening = true; saveGame(); }
    showTitleScreen();
    return;
  }

  cinBox.style.display = "flex";
  titleBox.style.display = "none";
  const sl = OPENING_SLIDES[idx];
  document.getElementById("op-cin-tag").textContent = sl.tag;
  document.getElementById("op-cin-title").textContent = sl.title;
  document.getElementById("op-cin-desc").textContent = sl.desc;
  cinBox.classList.remove("op-fade-in");
  void cinBox.offsetWidth;
  cinBox.classList.add("op-fade-in");

  opSlideTimer = setTimeout(() => runOpeningSlides(idx + 1), 2700);
}

function skipOpeningMovie() {
  clearTimeout(opSlideTimer);
  if (state) { state.seenOpening = true; saveGame(); }
  showTitleScreen();
}

function showTitleScreen() {
  clearTimeout(opSlideTimer);
  document.getElementById("op-cinematic-box").style.display = "none";
  const titleBox = document.getElementById("op-title-box");
  titleBox.style.display = "flex";
  const heroBox = document.getElementById("op-title-hero");
  if (heroBox && window.MF_SPRITES) {
    heroBox.innerHTML = window.MF_SPRITES.portraitHTML(window.MF_DATA.CHARACTERS.lunaria, "hero");
  }
}

function tapTitleToStart() {
  if (window.MF_AUDIO) {
    window.MF_AUDIO.unlock();
    window.MF_AUDIO.playSfx("gift");
    window.MF_AUDIO.playBgm("home");
  }
  const ov = document.getElementById("opening-overlay");
  if (ov) ov.classList.remove("active");

  showLoadingScreen("隊員・ボス画像を読み込み中……", () => {
    switchView(state.initialized ? "home" : "creator");
    if (state.initialized && typeof checkLoginBonusAutoOpen === "function") checkLoginBonusAutoOpen();
  }, 850, true);
}

// ---------- 📢 運営からのお知らせ（2026/11/29 0:00 JST 自動リリース切替対応） ----------
let currentNoticeCat = "all";
const OFFICIAL_RELEASE_AT = new Date("2026-11-29T00:00:00+09:00").getTime();

const ADMIN_NOTICES = [
      {
    id: "upd_20261129_ur_grand_update",
    cat: "update",
    date: "2026-11-29",
    tag: "大型アップデート",
    title: "🌌 最高位『UR』新設・重厚スカウト演出・全バランス刷新・無限タワー＆レイド隠しランク実装！",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイいただきありがとうございます！",
      "最高位レアリティ『🌌 UR』の新設、重厚なスカウト降下＆全ランク昇格演出、全隊員・全霧獣のバランス刷新、および新エンドコンテンツを一斉実装しました。",
      "",
      "【🌌 最高位レアリティ『UR』新設（隊員 ＆ 戦術カード）】",
      "・限定ピックアップ隊員7名（ミコト／セレスティア／シルフィ／セリーナ／リリィ／マリナ／イリス）を最高位『🌌 UR』へ昇格しました。",
      "・主人公も『最終試練（昇格ランク4）』を突破することで『🌌 UR』へ覚醒し、ステータスもUR級へと大きく成長します。",
      "・限定戦術カード（特別作戦限定・月次開拓パス限定・限定UR隊員固有）および究極鍛造【極】カードも『🌌 UR』表記へ統一しました（※通常SSR戦術カードはSSRのまま据え置きとなります）。",
      "",
      "【🌟 全隊員の個別ステータス刷新 ＆ UR・SSRの大幅強化】",
      "・全隊員の戦力・HP・攻撃力・防御力を役割ごとの個性が際立つ見やすい数値体系へ一新し、育成画面・バトル・スカウト詳細を完全同期しました。",
      "・URおよびSSR隊員の基礎戦力と限界突破（特に完凸＋5）の伸び幅を大幅に引き上げました。",
      "",
      "【🌠 軌道スカウト改定 ＆ 重厚UR確定・全ランク昇格演出の実装】",
      "・限定URピックアップ／中旬復刻：最高レア合計 0.80%（限定UR 0.40% ＋ 恒常SSR 0.40%）／ 120連〜確率上昇・150連確定天井",
      "・恒常招集：恒常SSR 0.80% ／ 120連〜確率上昇・150連確定天井",
      "・戦術カードパック：SSR 0.70% ／ 65連〜確率上昇・80連確定天井",
      "・軌道降下演出をより重厚なテンポへ刷新し、UR確定の『深淵プリズム亀裂演出』および、N・R・SR・SSRのすべてのランクから上位レアへ逆転する昇格演出（『N ▶▶▶▶ UR』奇跡の大逆転を含む全10パターン）を追加しました。",
      "",
      "【⚔️ 全霧獣・育成クエスト・特別作戦EXの新基準調整 ＆ AP増加カード改善】",
      "・完凸UR小隊で挑む最高難度『★★★★終焉』を新基準とし、すべての討伐・特別作戦・育成クエストの難易度を全面再調整しました。",
      "・育成クエストに終盤強化向けの最高効率ステージ『👑 【極限】戦術記録／クレジット／元素コア（全3種）』を新設しました（一度クリアすると『⚡ 1周周回』解放）。",
      "・AP増加効果を持つ戦術カードは配置時に即時AP還元され、ターン終了時に使い切れなかった分は次ターン開始AP（最大＋4／上限8）へ持ち越されるようになりました。",
      "",
      "【🗼 無限の瘴霧タワー上限解放 ＆ ☄️ 極限レイド『未知の隠しランク12種』】",
      "・『無限の瘴霧タワー』の上限を撤廃！100F踏破後に『♾️ 無限深淵領域（101F〜∞）』が解放され、登るほど強大になる霧獣たちへ際限なく挑戦できます（50F節目ごとに🌈虹の共鳴コア＋限定称号）。",
      "・『極限レイド（5ターン計測）』に、Rank SSを超える全12段階の未知の隠しランクを追加しました。初発見ごとに豪華ボーナス（💎結晶石・💠クレスト・専用称号）を獲得できます。",
      "",
      "【🎪 特別作戦『白銀前夜祭』開催中】",
      "・11月30日まで『❄️ 白銀前夜祭〜星降る冬への前哨戦〜』を開催中！12月1日からは『🎄 聖夜の白銀キャンプと星降る奇蹟』が開幕します。",
      "",
      "【🛠️ 不具合修正・表示最適化】",
      "・補給ショップに究極鍛造【極】カードおよび限定カードが誤って並んでいた不具合を修正し、通常カードへ差し替えました。",
      "・PC大画面モードでの物語・戦闘画面を画面いっぱいの固定サイズへ最適化し、一部背景や発光枠のはみ出し・スマートフォン表示の崩れを修正しました。",
      "",
      "※最新の更新が反映されない場合は、ブラウザの再読み込み（リロード）をお試しください。"
    ].join("\n")
  },


    {
    id: "upd_20261129_event_gacha_ssr_overhaul",
    cat: "update",
    date: "2026-11-29",
    tag: "大型アップデート",
    title: "🎪 特別作戦『白銀前夜祭』開幕＆大型イベント刷新・スカウト詳細＆SSR強化！",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイいただきありがとうございます！",
      "期間限定の特別作戦（イベント）を本作の中核コンテンツへと大幅進化させ、あわせてスカウト排出詳細・SSR隊員の戦力バランスを更新しました。",
      "",
      "【🎪 特別作戦・大型刷新 ＆『❄️ 白銀前夜祭』ただいま開催中！】",
      "・特別作戦に『📖 長編物語（選択肢＆絆上昇・演出付き）』『⚔️ 霧獣討伐』『💀 高難度EX討伐（EN消費なし）』『🏆 累計功績Pt報酬＆特別任務』『🎁 特別補給所』の5大コンテンツを実装しました。",
      "・累計功績Ptは上限なしでいくらでも蓄積可能！5,000Pt到達後も1,000Ptごとに『♾️ 継続功績ボーナス（💎結晶石+80／🪙+15,000）』を何度でも受け取れます。",
      "・作戦適性隊員を小隊に編成すると、交換物資および功績Ptの獲得効率が最大+125%アップします。",
      "・ホーム画面の特設バナーから開催状況・残り日数・次の功績報酬・未受取件数が一目で確認できるようになりました。",
      "・まずは11月30日まで開催中の『❄️ 白銀前夜祭〜星降る冬への前哨戦〜』をお楽しみください！（12月1日からは『🎄 聖夜の白銀キャンプと星降る奇蹟』が開幕します）",
      "",
      "【🔍 軌道スカウト：排出一覧＆キャラ／カード詳細プレビュー実装】",
      "・各スカウト画面に『🔍 排出一覧・キャラ／カード詳細を見る』ボタンを追加しました。",
      "・隊員をタップすると立ち絵・スキル・固有カード・EX必殺に加え、『Lv.1 初期』と『Lv.100 完凸』の戦力・HP・攻撃・防御を切り替えて確認できます。",
      "",
      "【🌟 隊員ステータスの個性化 ＆ SSR戦力引き上げ】",
      "・守護型・高火力型・支援回復型など隊員ごとの役割に応じたステータス特性を導入し、育成画面・バトル・スカウト詳細を完全同期しました。",
      "・SSR隊員および限定SSR隊員の基礎ステータスをさらに引き上げ、最高レアリティにふさわしい存在感へと調整しました。",
      "",
      "※最新の更新が反映されない場合は、ブラウザの再読み込み（リロード）をお試しください。"
    ].join("\n")
  },

    {
    id: "upd_20261129_ch6_pc_camp_overhaul",
    cat: "update",
    date: "2026-11-29",
    tag: "アップデート",
    title: "🗼 極限作戦100F・PC大画面対応・生産ライン刷新！",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイいただきありがとうございます！",
      "エンドコンテンツ・PC専用UI・前線キャンプの大幅アップデートを実施しました。",
      "",
      "【🗼 エンドコンテンツ『極限作戦』大幅拡張】",
      "・『無限の瘴霧タワー』を1F〜100Fの段階制覇仕様へ刷新しました。第1章〜第6章の全ボス・全融光種が登場し、95Fに『守護天使セラフ』、100F頂上に『原初の災厄・ゼロ』が君臨します（今後の新章追加で101F以降も拡張予定）。",
      "・『極限レイド（5T計測）』の日替わりボスへ、第4〜6章の融光炎帝竜・深淵リヴァイアサン・守護天使セラフ・原初の災厄ゼロを含む全7大ボスを完全収録しました。",
      "",
      "【🖥️ パソコン専用大画面レイアウト ＆ キーボード操作対応】",
      "・PCブラウザ（幅1024px以上）で開くと、左コマンドコンソール・縦フル拡張の秘書官ステージ・右下タブレット主要機能・デッキ＆Wikiの2カラム表示へ自動最適化されます（右上の📱/🖥️ボタンでいつでも切替可能）。",
      "・キーボード操作に対応！攻略ガイド（Wiki）では『/』で検索、『←/→』『1〜7』でタブ切替、『Esc』でクリアが可能。バトル中の手札選択（1〜9）やストーリー送り（Enter/Space）も快適に行えます。",
      "",
      "【🏭 前線キャンプ・生産ライン刷新 ＆ バランス調整】",
      "・放置だけで際限なく資材が増える仕様を見直し、作りたい資材（結晶鉱・資金・作戦記録・ブーケ・元素コア・高純度プリズム）を選んでコストを投じて製造する『選択式オーダー生産』へ刷新しました。",
      "・各工場設備のレベル上限（Lv.10）と強化コスト（クレジット＋結晶鉱＋元素コア）および生体リンク倍率を適正バランスへ調整しました。",
      "",
      "【⭐ 限界突破演出の修正 ＆ クレスト交換所バランス調整】",
      "・限界突破カットイン画面で突破数に応じた5連星（★）が1個しか点灯しなかった不具合を修正しました。",
      "・スター・クレスト交換所の『🌈 虹の共鳴コア』および各育成素材の交換レートを長期育成向けに見直しました。",
      "",
      "※最新の更新が反映されない場合は、ブラウザの再読み込み（リロード）をお試しください。"
    ].join("\n")
  },

    {
    id: "upd_20261129_bond20_cards_v2",
    cat: "update",
    date: "2026-11-29",
    tag: "アップデート",
    title: "💞 絆Lv.20＆全32名ストーリー刷新・カード育成＆図鑑の仕様改定",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイいただきありがとうございます！",
      "絆システムの大幅拡張、超極・覚醒の新条件追加、および戦術カード・デッキ編成・図鑑の仕様刷新を実施しました。",
      "",
      "【💞 絆システム大幅拡張 ＆ 全32キャラ個別ストーリー刷新】",
      "・レアリティ別に絆レベル上限を拡張しました（SSR：Lv.20［全6話］／SR：Lv.12［全4話］／R：Lv.8［全3話］／N：Lv.5［全2話］）。",
      "・全32隊員の絆エピソードを専用ストーリーへ全面刷新！一人ひとりの背景や想いを描く物語と、到達時の報酬・極専用称号をお楽しみください。",
      "",
      "【🌌 超極・覚醒（SSR）の解放条件をアップデート】",
      "・最高位の覚醒にふさわしい最終試練として、『💞 絆レベル Lv.20（MAX）到達』および『🔥 異なる3体の★★★★終焉ボスを手動・12ターン以内・部位破壊ありで撃破』の2条件を追加しました。",
      "",
      "【🃏 デッキ編成・カード強化の仕様刷新】",
      "・デッキに入れられる同名カードの上限を『所持枚数（最大3枚）』までとしました。",
      "・戦術カードパックで重複カードを引いた際は、1〜3枚目まで所持枚数が増加し、4枚目以降は自動で💠スター・クレストへ変換されます。",
      "・カードのレベル強化（Lv.1→Lv.5）は、デッキ画面または図鑑からカード詳細を開き、クレジットと元素コアを使って手動で強化する仕様へ変更しました（1枚限定の特別カードもLv.5まで強化可能です）。",
      "",
      "【📚 戦術カードパック・カード図鑑の不具合修正】",
      "・戦術カードパックから月次開拓パス限定・究極鍛造・イベント限定カードが誤って排出されていた不具合を修正しました。",
      "・カード図鑑にて未開催月のパス限定カードが表示されていた問題および収集率の計算ズレを修正しました。",
      "・本不具合で対象外月のパス限定カードを入手していた場合、初回読み込み時に自動回収のうえ、同数の🎟️戦術パック券を返還いたします。",
      "",
      "※最新の更新が反映されない場合は、ブラウザの再読み込み（リロード）をお試しください。"
    ].join("\n")
  },

    {
    id: "upd_20261129_gacha_cinematic",
    cat: "update",
    date: "2026-11-29",
    tag: "スカウトアップデート",
    title: "🛰️ スカウト演出を完全リニューアル！1枚ずつ公開＆逆転昇格演出を追加",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイいただきありがとうございます！",
      "スカウト（ガチャ）演出の大幅パワーアップおよび育成クエストの不具合修正を実施しました。",
      "",
      "【🛰️ スカウト演出リニューアル＆バリエーション大幅追加】",
      "・軌道降下後に結果が一気に表示されるのではなく、1枚ずつ立ち絵・セリフ付きで順番に公開される演出へ刷新しました（タップで次へ／右上『SKIP』で一括確認も可能）。",
      "・降下演出に『緊急ブラックアウト通信割り込み（限定PU／SSR確定）』や『紫→金オーバーライド』などの新バリエーションを追加しました。",
      "・個別開封時の逆転昇格演出を3パターン追加！（R→SR昇格／SR→SSR逆転昇格／R→SSR超大逆転システムオーバーライド）",
      "・ブラックアウト警報、ガラス割れ逆転昇格音、レアリティ別の開封SE・SSRファンファーレなど専用サウンドを新搭載しました。",
      "・スカウト画面では専用BGMが流れ、引く演出中や隊員強化カットイン中は自動でBGMが一時停止して効果音がクリアに響くよう調整しました。",
      "",
      "※最新の更新が反映されない場合は、ブラウザの再読み込み（リロード）をお試しください。"
    ].join("\n")
  },

    {
    id: "upd_20261129_mission_dispatch",
    cat: "update",
    date: "2026-11-29",
    tag: "アップデート",
    title: "📋 任務の大幅拡充＆不具合修正・前線派遣の表示改善",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイいただきありがとうございます！以下のアップデートおよび不具合修正を実施しました。",
      "",
      "【📋 任務（ミッション）の修正＆バリエーション大幅追加】",
      "・スカウト（隊員／戦術カード）などの一部行動が任務に反映されていなかった不具合を修正しました。",
      "・育成クエストの1周周回、キャンプ飯調理、隊員強化、クラフト・究極鍛造、融光レイド、元素反応、3連チェイン、部位破壊、ボス討伐など、デイリー・ウィークリー任務のバリエーションを大幅に拡充しました！",
      "",
      "【🚁 前線派遣のUI表示修正】",
      "・戦術報酬ハブの「前線派遣（行き先＆隊員選択）」にて、コースの報酬表示と隊員選択欄が重なっていた表示崩れを修正しました。",
      "",
      "【📘育成クエスト表示修正】",
      "・育成クエストにおいて表示と異なるアイテム、量が入手されていた問題を修整しました。",
      "",
      "※最新の更新が反映されない場合は、ブラウザの再読み込み（リロード）をお試しください。ありがとう阿蘇山！"
    ].join("\n")
  },

  // ① 2026/11/29 0:00 JST になった瞬間から自動表示される正式リリース記念文
  {
    id: "n_2026_official_release",
    cat: "important",
    date: "2026/11/29",
    tag: "正式リリース",
    showFrom: OFFICIAL_RELEASE_AT,
    title: "🎉『ミアズマ・フロンティア』正式リリース記念のお知らせ！",
    body: "お待たせいたしました！\n本日 2026年11月29日 0:00 より、戦略カードバトルRPG『ミアズマ・フロンティア』を正式リリースいたしました！\n\n【正式リリース公開コンテンツ】\n・メインストーリー＆地域別『実戦・瘴霧浄化』全6エリア／開拓本部Lv.10\n・戦術カード全102種＆最大5枠の小隊プリセット・『⚡元素共鳴』システム\n・討伐5段階難易度（通常〜『👑★★★★終焉』）＆各初回撃破ボーナス\n・手動限界突破＆完凸超過『💠スター・クレスト交換所』\n・所持隊員との『💞絆Lv.5・全4話エピソード＆全キャラ専用称号』\n・ホーム『🎙️秘書官＆時間帯ボイス』・友達と共有できる『🪪指揮官IDカード』\n・やり込み報酬ハブ（🏆実績・🚁控え隊員の前線派遣・🎯週替わりチャレンジ）\n・安定通信版『🏆同時プロットオンライン対戦』＆『💬交流掲示板』\n\n【正式リリース記念キャンペーン】\n・開始から7日間『初心者応援ログボ』と通常ログボのW受取を開催！\n・タブレットの『⚙️端末設定』→支援コード欄に『FRONTIER2026』を入力で特別支援パックを贈呈！\n・12月1日からは初の月次大型イベント『聖夜の白銀キャンプ』が開幕予定です！\n\n第7クリアラー小隊の新たな開拓を、どうぞ存分にお楽しみください！"
  },

  // ② 2026/11/28 23:59:59 JST まで表示される正式リリース直前のお知らせ
  {
    id: "n_2026_pre_release",
    cat: "important",
    date: "2026/11/28",
    tag: "リリース直前",
    showUntil: OFFICIAL_RELEASE_AT,
    title: "⏳ 明日 11/29(日) 0:00 正式リリース！直前のご案内",
    body: "『ミアズマ・フロンティア』はいよいよ明日【2026年11月29日（日）0:00】に正式リリースを迎えます！\n\n正式リリースに向けて、以下の最終アップデートが完了しております。\n・ホーム画面『🎙️秘書官メインステージ』＆自由移動できる立ち絵拡大機能\n・パーティ属性で発動する『⚡元素共鳴』＆小隊プリセット5枠\n・友達や掲示板で見せ合える『🪪指揮官IDカード』\n・超難度『🩸災厄』『👑終焉』＆開拓本部Lv.10・全6エリア実戦浄化\n・控え隊員の『🚁前線派遣』『🏆実績』『🎯週替わりチャレンジ』\n\n【リリース前のご注意】\n・現在のセーブデータは正式リリース後もそのまま引き継がれます。\n・万一に備え、タブレット『⚙️端末設定』より引き継ぎコードの事前保管をおすすめします。\n\n明日 0:00 の正式リリース＆12月1日の初大型イベント開幕を、どうぞお楽しみに！"
  },

  // ③ 重要：データ引き継ぎコード保管
  {
    id: "n_2026_backup",
    cat: "important",
    date: "重要",
    tag: "データ保護",
    title: "🔑 データ引き継ぎコード保管のお願い",
    body: "本作のセーブデータはお使いの端末のブラウザ内に保存されます。\n\nブラウザの履歴・キャッシュ削除、シークレットモードでのプレイ、端末の機種変更などを行うとデータが消失する可能性があります。\n\n大切な育成記録を守るため、タブレットの『⚙️ 端末設定』にある『🔑 引き継ぎコード発行』から、定期的にコードをメモ帳等へ保存しておくことを強くおすすめいたします。"
  },

  // ④ 重要：定期更新＆イベントスケジュール
  {
    id: "n_2026_schedule",
    cat: "event",
    date: "案内",
    tag: "スケジュール",
    title: "🗓️ 定期リセット・月次イベント開催スケジュール",
    body: "本作では以下のサイクルでコンテンツや報酬が自動更新されます。\n\n【毎日 0:00 更新】\n・ログインボーナス／デイリー任務／補給ショップの品揃え\n・開拓本部の『📦毎日開拓配当』／絆の無料『💬語らう』／アリーナ勝利報酬枠（5回）\n\n【毎週月曜 0:00 更新】\n・『🎯週替わり戦術チャレンジ』（全5お題＋コンプリート報酬）\n\n【毎月の定期イベント＆スカウト】\n・毎月1日：新・月次イベント開幕＆限定ピックアップスカウト切替\n・毎月11日〜20日：中旬イベント追加＆過去限定SSR『🔄中旬復刻スカウト』出現\n・毎月21日：後半チャレンジ解放＆新規戦術カード追加"
  },

  // ⑤ 重要：プレイ環境・アップデート反映・掲示板＆意見箱
  {
    id: "n_2026_guidelines",
    cat: "important",
    date: "案内",
    tag: "ご利用案内",
    title: "⚙️ 最新版の反映方法・交流掲示板＆ご意見箱について",
    body: "【アップデートが反映されない場合】\n画面やボタンが古いままの場合は、ブラウザの再読み込み（リロード）をお試しください。セーブデータは消えずに最新版へ更新されます。\n\n【オンライン対戦＆交流掲示板について】\n・オンライン対戦はWi-Fi／4G・5G回線に対応しています。通信が不安定な場合は電波の良い場所で再度お試しください。\n・『💬交流掲示板』は全プレイヤー共有の場です。公序良俗に反する投稿や個人情報の書き込みはお控えください。\n・『🪪指揮官IDカード』の掲示板用コードを貼ると、他の隊長とワンタップで名刺交換ができます！\n\n【不具合報告・ご要望】\n気づいた点や「こんな機能がほしい！」などのご要望は、タブレットの『💌 意見箱』よりいつでもお送りください。"
  }
];

function getActiveNotices(nowMs = Date.now()) {
  return ADMIN_NOTICES.filter(n => {
    if (typeof n.showFrom === "number" && nowMs < n.showFrom) return false;
    if (typeof n.showUntil === "number" && nowMs >= n.showUntil) return false;
    return true;
  });
}

function getUnreadNoticeCount() {
  const read = state?.readNoticeIds || [];
  return getActiveNotices().filter(n => !read.includes(n.id)).length;
}

function updateNoticeBadge() {
  const cnt = getUnreadNoticeCount();
  [document.getElementById("home-notice-badge"), document.getElementById("tablet-notice-badge")].forEach(el => {
    if (!el) return;
    el.style.display = cnt > 0 ? "inline-block" : "none";
    el.textContent = cnt > 9 ? "9+" : `${cnt}`;
  });
  if (typeof updateTabletBadge === "function") updateTabletBadge();
}

function openNoticeModal() {
  playSfx("switch");
  const readSet = new Set(state.readNoticeIds || []);
  getActiveNotices().forEach(n => readSet.add(n.id));
  state.readNoticeIds = [...readSet];
  saveGame();
  updateNoticeBadge();
  renderNoticeList();
  document.getElementById("modal-notices").classList.add("active");
}

function closeNoticeModal() {
  document.getElementById("modal-notices").classList.remove("active");
}

function setNoticeCat(cat) {
  currentNoticeCat = cat;
  playSfx("tap");
  renderNoticeList();
}

function renderNoticeList() {
  const cats = [
    { id: "all", label: "すべて" },
    { id: "important", label: "重要" },
    { id: "event", label: "イベント" },
    { id: "update", label: "アプデ" }
  ];
  document.getElementById("notice-cat-tabs").innerHTML = cats.map(c => `
    <button class="btn-xs ${currentNoticeCat === c.id ? "btn-primary" : ""}" onclick="setNoticeCat('${c.id}')">${c.label}</button>
  `).join("");

  const list = getActiveNotices().filter(n => currentNoticeCat === "all" || n.cat === currentNoticeCat);
  document.getElementById("notice-list-body").innerHTML = list.length
    ? list.map(n => `
      <div class="card" style="padding:10px; margin-bottom:8px; text-align:left; background:var(--surface-sub);">
        <div class="top-row" style="margin-bottom:4px;">
          <span class="rank-pill" style="font-size:9.5px;">${n.tag}</span>
          <span style="font-size:10px; color:var(--muted); font-weight:800;">${n.date}</span>
        </div>
        <strong style="font-size:13px; display:block; margin-bottom:4px;">${escapeHtml(n.title)}</strong>
        <div style="font-size:11.5px; line-height:1.55; white-space:pre-line; color:var(--ink);">${escapeHtml(n.body)}</div>
      </div>
    `).join("")
    : `<div style="text-align:center; padding:18px; font-size:11.5px; color:var(--muted);">このカテゴリのお知らせはありません</div>`;
}

// 2026/11/29 0:00 JST をまたいでプレイ中でも自動でリリースお知らせ＆未読バッジを点灯
(function scheduleOfficialReleaseNotice() {
  const diff = OFFICIAL_RELEASE_AT - Date.now();
  if (diff > 0 && diff < 24 * 60 * 60 * 1000) {
    setTimeout(() => {
      updateNoticeBadge();
      if (document.getElementById("modal-notices")?.classList.contains("active")) renderNoticeList();
      if (typeof showToast === "function") showToast("🎉『ミアズマ・フロンティア』正式リリース！お知らせが届いています！");
    }, diff + 500);
  }
})();
