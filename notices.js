// ---------- ⏳ 読み込み画面（Tips＆全画像アセット事前プリロード） ----------
const LOADING_TIPS = [
  "敵の『🛡️装甲硬化』や『⚡必殺チャージ』には【崩し】カードを合わせると大ダメージ＆行動キャンセル！",
  "『🔥炎×❄️氷＝融解(2.2倍)』『🔥炎×💧水＝蒸発(2.0倍)』『💧水×❄️氷＝凍結』で強敵を圧倒しよう。",
  "毎ターン手札から3枚すべて出し切ると、3枚目の威力が+30%＆EX必殺ゲージが大きく溜まります。",
  "同属性2名以上、または4属性バラバラ編成で『⚡元素共鳴』が発動！プリセット5枠で使い分けよう。",
  "スカウトで重なった隊員は『✨共鳴の記憶』になり、隊員詳細から手動で限界突破出来ます！",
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
    id: "apology_20261202_transfer",
    cat: "important",
    date: "2026/12/02",
    tag: "重要なお詫び",
    title: "【お詫びと補填配布】データ引き継ぎ不具合のお詫びと新方式への移行について",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイしていただきありがとうございます。",
      "",
      "このたび、従来の長文引き継ぎコードにおいて、コピーや貼り付け時にデータが途中で途切れてしまい、正常に復元できない不具合が発生いたしました。",
      "大切なセーブデータに影響を受けてしまった隊長様をはじめ、ご不安・ご不便をおかけいたしましたすべてのプレイヤー様に深くお詫び申し上げます。",
      "",
      "■ 実施した恒久対策",
      "・12文字の短いコード（MF-XXXX-XXXX）＋4桁暗証番号で保存・復元できる「クラウド引き継ぎ」を実装しました。",
      "・復元前のプレビュー確認機能、直前データの自動退避（緊急ロールバック）、および「.jsonファイル保存」を追加しました。",
      "※「端末設定 → データ引き継ぎ」より、新方式でのバックアップをお願いいたします。",
      "",
      "■ お詫びの配布について",
      "本件および各種不具合のお詫びとして、全プレイヤー様へ以下のアイテムを配布いたします。",
      "・💎 結晶石 × 1,600",
      "・🎟️ 戦術パック券 × 8",
      "・🪙 クレジット × 30,000",
      "",
      "※拠点（ホーム画面）へ戻ると自動で受取画面が表示されます（お1人様1回限り）。",
      "※万が一、引き継ぎによりデータが消失してしまった方は、大変お手数ですが公式意見箱またはご連絡窓口よりお知らせください。可能な限り個別復旧の対応を行わせていただきます。",
      "",
      "今後も安心して遊んでいただける環境づくりに努めてまいります。",
      "引き続き『ミアズマ・フロンティア』をよろしくお願いいたします。"
    ].join("\n")
  },

    {
    id: "upd_20261202_pvp_cloud",
    cat: "update",
    date: "2026/12/02",
    tag: "重要アプデ",
    title: "☁️ 短縮クラウド引き継ぎ実装 ＆ 対戦・ソロバトル大型アップデート",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイしていただきありがとうございます！",
      "データ引き継ぎの安全化および、オンライン対戦・ソロバトルの大型アップデートを実施いたしました。",
      "",
      "━━━━━━━━━━━━━━━━━━",
      "☁️ 1. データ引き継ぎを「12文字の短縮コード」へ刷新",
      "━━━━━━━━━━━━━━━━━━",
      "従来の長文コードによるコピー途切れ・復元失敗を防ぐため、新方式へ全面刷新しました。",
      "・12文字の短いコード（MF-XXXX-XXXX）＋4桁暗証番号でクラウド保存＆復元",
      "・復元前に隊長名・Lv・所持隊員数・結晶石を確認できるプレビュー画面を追加",
      "・万が一の誤操作でも安心な「直前データ自動退避（緊急ロールバック）」を搭載",
      "・オフラインでも保管できる「.jsonセーブファイル保存＆復元」に対応",
      "※「端末設定 → データ引き継ぎ」より、お早めのバックアップをおすすめいたします。",
      "",
      "━━━━━━━━━━━━━━━━━━",
      "⚔️ 2. オンライン対戦（アリーナ）大型アップデート",
      "━━━━━━━━━━━━━━━━━━",
      "・固有カード3枚＋戦術12枚の「24枚固定戦」に、キャラ育成（Lv・凸・絆・ステ配分）＆カードLv.5効果を反映（※ルーム戦の「完全フラット」では均一化）",
      "・1枠目配置で発動する「リーダーパッシブ」を実装（隊員画面でも確認可能）",
      "・競技ルールを追加：",
      "　- 消費APが軽い側が先手を取る「先制権」＆先手撃破で残行動を止める「キルストップ」",
      "　- 防御＞攻撃の完全三すくみを生む「ジャストガード（軽減＆反撃＋EX・次T AP+1）」",
      "　- 1T目1回限りの「開幕マリガン」／余剰AP+1繰り越し／6T目〜「瘴霧暴走」",
      "・重厚2段階バトル演出へ刷新（攻撃と被弾をわかりやすく分離／スキップ対応）",
      "・便利＆やり込み機能を追加：",
      "　- 相手の捨て札・山札・APを確認できる「👁️ 戦況インスペクタ」",
      "　- 「📖 ルール・コツ」4タブ攻略ガイド（元素反応表・リーダー一覧・デッキ黄金比）",
      "　- 手札の元素反応リアルタイムプレビュー",
      "　- 対戦デッキ3枠保存／対戦中ワンタップスタンプ／試合後バトル統計＆MVPカード",
      "　- 連勝オーラ表示 ＆ 毎日1戦プレイの対人デイリー報酬（🪙5,000＋🎟️パック券×1）",
      "",
      "━━━━━━━━━━━━━━━━━━",
      "💡 3. ソロバトルの視認性アップデート",
      "━━━━━━━━━━━━━━━━━━",
      "・手札に「元素反応プレビュー（全8種）」「敵の予兆への特効・警告バッジ」「3連チェイン＆バフ予告」を表示",
      "・防壁の具体数値＆敵予兆の「予測被ダメ目安」をリアルタイム表示",
      "・バトル中からいつでも開ける「📖 早見表」ボタンを追加",
      "",
      "━━━━━━━━━━━━━━━━━━",
      "🔧 4. 不具合修正",
      "━━━━━━━━━━━━━━━━━━",
      "・対戦中および編成中にURカード詳細を開くと操作不能になる不具合を修正",
      "・戦術カードパックのUR排出仕様および表記を統一",
      "",
      "※最新版の反映のため、画面の再読み込みをお願いいたします。"
    ].join("\n")
  },

    {
    id: "upd_20261201_pvp_ranking_social",
    cat: "update",
    date: "2026/12/01",
    tag: "大型アプデ",
    title: "⚔️ 大型アップデート：リアルタイムオンライン対戦・フレンド機能・シーズンランキング実装！",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイしていただきありがとうございます！",
      "本日、アリーナでのリアルタイムオンライン対戦やフレンド機能、月次シーズン制ランキングなどを追加する大型アップデートを実施しました。",
      "",
      "【⚔️ アリーナ刷新：リアルタイムオンライン対戦】",
      "・アリーナから『ランク戦』『ルーム戦』『戦術シミュレーター模擬戦』をプレイできるようになりました。",
      "・全員『固定カード12枚＋戦術カード12枚＝合計24枚固定』の専用デッキを使用し、毎ターン同時に最大3枚を選択して読み合う戦術バトルが楽しめます。",
      "・お互いの小隊戦力差に応じて50%〜150%の補正が適用される標準ルールに加え、ルーム戦では戦力差なしの完全フラットルールも選択できます。",
      "・アリーナのデッキ編成タブでは、PvE編成とは独立した対戦専用デッキの編集や、カード・隊員の詳細確認が可能です。",
      "・対戦開始時のランク連動VSカットイン演出およびオンライン対戦専用BGMを追加しました。",
      "",
      "【⚡ チーム元素共鳴の実戦効果＆6元素相性】",
      "・対戦小隊4名の属性構成で発動する元素共鳴に固有のバトル効果を追加しました。",
      "・6種の元素共鳴には『🔥紅蓮 ＞ ❄️極氷 ＞ 🌪️烈風 ＞ 🪨磐石 ＞ ⚡迅雷 ＞ 💧蒼海 ＞ 🔥紅蓮』の相性が働き、有利な共鳴では与ダメージ+12%・被ダメージ-8%のアドバンテージを得られます。四元素の共鳴は全共鳴と互角です。",
      "",
      "【🪪 指揮官IDカード閲覧＆フレンド機能】",
      "・各ランキングで他の隊長の名前をタップすると、その隊長の指揮官IDカードを確認し、そのままフレンド申請を送れるようになりました。",
      "・フレンドとはアリーナのフレンドタブやIDカードからワンタップでルーム戦へ招待し合えます。",
      "",
      "【🏆 統合オンラインランキング＆月次シーズン制】",
      "・画面上部のトップバーに『🏆』ボタンを追加し、総合・イベント・オンライン対戦・過去の記録を1つのページでまとめて閲覧できるようになりました。",
      "・総合ランキングとオンライン対戦ランキングはイベントと同じ毎月1日リセットのシーズン制となり、全員0からのスタートで競い合えます。従来の記録や過去シーズンの順位は『これまでの記録』からいつでも確認できます。",
      "",
      "【🔥 イベントEX『極限特別作戦』追加】",
      "・イベント画面のEXタブに、イベント主ボスの極限個体へ挑む無限深度チャレンジ『極限特別作戦』とイベントランキングを追加しました。",
      "",
      "【🛠️ 機能改善】",
      "・完凸済みの隊員を重複獲得した際、専用記憶を自動変換せず手元へ保管し、隊員詳細から任意のタイミングでスター・クレストへ変換できるように改善しました。"
    ].join("\n")
  },

    {
    id: "evt_202612_holynight_camp",
    cat: "event",
    date: "2026/12/01",
    tag: "イベント",
    title: "❄️ 12月限定イベント『聖夜の白銀キャンプと星降る奇蹟』開催！",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイしていただきありがとうございます！",
      "12月1日より、期間限定イベント『聖夜の白銀キャンプと星降る奇蹟』が開幕しました。",
      "",
      "【❄️ 開催期間】",
      "・2026年12月1日 ～ 12月31日 23:59",
      "",
      "【📖 長編イベントストーリー＆特別討伐】",
      "・白銀の雪原を舞台に、第7小隊とミコトが紡ぐ聖夜の特別ストーリーを公開！",
      "・ホーム画面のイベントバナーから、いつでもイベント会場へ移動できます。",
      "",
      "【🎁 豪華イベント報酬＆特別補給所】",
      "・イベントステージのクリアで結晶石やイベント通貨、累計功績Ptを獲得できます。",
      "・特別補給所や累計功績Pt報酬では、限定称号やクリスマス限定戦術カード、育成素材を多数ご用意しています。",
      "",
      "【🌟 12月ピックアップ＆復刻スカウト】",
      "・12月のピックアップスカウトに『ミコト』が登場！聖夜を彩る限定戦術カードもラインナップされます。",
      "・さらに12月11日 ～ 12月20日の期間中は、特別復刻スカウトも開催予定です。",
      "",
      "白銀の聖夜に訪れる奇蹟の物語を、ぜひ第7小隊のみんなとお楽しみください！"
    ].join("\n")
  },

    {
    id: "upd_20261130_infinite_ranking",
    cat: "update",
    date: "2026/11/30",
    tag: "アップデート",
    title: "🏆 オンライン総合ランキング＆青天井・限界超越／無限エンドコンテンツ実装！",
    body: [
      "いつも『ミアズマ・フロンティア』をプレイしていただきありがとうございます！",
      "今回の大型アップデートで、全プレイヤーと記録を競えるオンラインランキングや、上限なしの限界超越育成＆無限エンドコンテンツを実装しました。",
      "",
      "【🏆 オンライン総合ランキング実装】",
      "・『極限作戦』画面上部のボタンから、全プレイヤー参加型のランキングを確認・登録できるようになりました！",
      "・対応部門：🗼 無限タワー最高到達階 ／ ☄️ 極限レイド最高ダメージ ／ 🌀 終焉アビス最高WAVE ／ ⚔️ 主力小隊・総戦力",
      "",
      "【🌌 青天井・限界超越育成（上限撤廃）】",
      "・Lv.100に到達した隊員は、上限なし（Lv.101〜∞）で強化できるようになりました！（最大+5まとめ強化にも対応）",
      "・Lv.110以降は10Lvごとに超越限界突破（+6〜∞）の上限も順次解放されます。",
      "・戦術カードもLv.5到達後、上限なしで超越強化が可能です。",
      "",
      "【♾️ 極限作戦・到達者向け無限コンテンツ追加】",
      "・極限レイドの最終隠しランク制覇者向けに『青天井・超越スコア評価（Tier ∞）』を解放！",
      "・無限タワー100F＆極限レイド最終ランク制覇者向けの新モード『🌀 終焉アビス・エンドレスラッシュ（3択ブースト型・無限ボス連戦）』を実装！",
      "",
      "【✨ 便利機能＆新要素】",
      "・👥 小隊プリセット機能（最大5枠）を追加！編成＆戦術デッキを1タップで切り替えられます。",
      "・🏠 画面上部にどの画面からでもメイン画面（拠点）へ戻れるボタンを追加しました。",
      "・💗 隊長（主人公）の絆レベル（最大Lv.20）と専用絆称号を追加しました。",
      "",
      "【🛠️ バランス調整＆不具合修正】",
      "・補給ショップの品揃え更新コストを、1日内の更新回数に応じた段階制へ調整し、マンスリーパス等の表記を実報酬へ統一しました。",
      "・戦術カード詳細の倍率二重表示、究極鍛造の条件判定、デイリー任務（スカウト／カードパック／部位破壊）の未反映、完凸変換の誤作動などの不具合を修正しました。"
    ].join("\n")
  },


  {
    id: "notice_20261130_official_release",
    cat: "info",
    date: "2026-11-30",
    tag: "正式リリース",
    title: "🎉『ミアズマ・フロンティア』正式リリース！第7クリアラー小隊、前線へ出撃せよ！",
    body: [
      "『ミアズマ・フロンティア』へようこそ！",
      "本日、本作を正式リリースいたしました！プレイしてくださったすべての指揮官のみなさまに心より感謝申し上げます。",
      "",
      "【🌍 物語と地上奪還の旅へ】",
      "・紫の瘴霧に覆われた大地を取り戻すため、第7クリアラー小隊の隊長として物語・霧獣討伐・開拓を進めましょう。",
      "・『地上奪還率』が上がるほどホーム画面の空から霧が晴れ、方舟の住民たちから特別な通信と永続ステータスボーナスが届きます。",
      "",
      "【⚔️ 本作の主なコンテンツ】",
      "・戦術カードバトル：3連チェイン・元素反応・敵チャージへの『崩し（行動キャンセル）』・ボス部位破壊を駆使する戦略バトル",
      "・育成＆編成：最高位『🌌 UR』隊員・戦術カード全効果強化・キャンプ鍛造・控え隊員の前線派遣",
      "・長期目標＆ショップ：『開拓ロードマップ（STEP 1〜10）』『実績（全92種）』『💎 星晶ブティック』",
      "・エンドコンテンツ：上限なしの『🗼 無限の瘴霧タワー』＆ 未知の隠しランク12種が潜む『☄️ 極限レイド』",
      "・月次特別作戦：12月1日からは『🎄 聖夜の白銀キャンプと星降る奇蹟』が開幕予定！",
      "",
      "【💾 セーブデータ・ご意見について】",
      "・セーブデータはご利用のブラウザに自動保存されます。機種変更やキャッシュ削除に備え、設定画面の『セーブデータ書き出し』もご活用ください。",
      "・ご感想や不具合のご報告は、ゲーム内の『公式意見箱』よりいつでもお寄せいただけます。",
      "",
      "これからも『ミアズマ・フロンティア』をよろしくお願いいたします！"
      ].join("\n")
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
