let currentWikiTab = "beginner";
let wikiSearchQuery = "";

const WIKI_TABS = [
  { id: "beginner", label: "🔰 序盤・日課" },
  { id: "battle",   label: "⚡ 戦闘・元素" },
  { id: "deck",     label: "🃏 デッキ・武器" },
  { id: "growth",   label: "👑 育成・限定SSR" },
  { id: "contents", label: "🗼 極限・イベント" },
  { id: "glossary", label: "📖 用語集" },
  { id: "faq",      label: "❓ FAQ・機能" }
];

function getWikiSections() {
  const cardTotal = Object.keys(window.MF_CARDS?.TACTIC_CARDS || {}).length || 102;
  const redeemedLaunch = (state?.redeemedCodes || []).includes("FRONTIER2026");

  return {
    beginner: [
      {
        title: "🚀 リリース記念・最初にやるべき3つのこと",
        tags: "初心者 序盤 コード ログボ FRONTIER2026",
        html: `
          <div class="wk-step"><strong>1. 支援コードを受け取る</strong><br>
            タブレット2ページ目の『⚙️ 端末設定』→ 支援コード欄に <code>FRONTIER2026</code> を入力すると特別支援物資がもらえます！${redeemedLaunch ? " <span class='tag' style='background:#18b88a;color:#fff;'>✓受取済</span>" : ""}</div>
          <div class="wk-step"><strong>2. Wログインボーナス＆配布箱を回収</strong><br>
            開始7日間は『初心者応援ログボ』と『通常ログボ』の2つを毎日同時に受け取れます。配布箱のプレゼントも忘れずに回収しましょう。</div>
          <div class="wk-step"><strong>3. 第1章・第四話まで進めて全基本機能を解放</strong><br>
            ・第1章 第三話踏破 → <strong>🤝 フレンド</strong>解放<br>
            ・第1章 第四話踏破 → <strong>🏭 キャンプ ＆ 🔨 クラフト</strong>解放<br>
            ・第1章 第二十話踏破 → <strong>🏆 対人アリーナ</strong>解放</div>
        `
      },
      {
        title: "📅 毎日やりたい日課チェックリスト",
        tags: "日課 デイリー 効率 ルーティン",
        html: `
          <ul class="wk-list">
            <li><strong>📅 ログインボーナス</strong>：Wログボのスタンプ受取</li>
            <li><strong>📋 デイリー任務</strong>：討伐・育成・強化をこなして石とパック券を回収</li>
            <li><strong>🏭 キャンプ回収</strong>：時間経過で貯まったクレジット・作戦記録を回収</li>
            <li><strong>🏪 補給ショップ</strong>：毎日0時更新。SSR戦術カードや『💐 アーク花のブーケ』をチェック</li>
            <li><strong>💞 隊員と語らう</strong>：1日1回無料で絆ポイント+1（Lv.3で個別エピソード解放）</li>
            <li><strong>🗼 無限タワー掃討</strong>：登った最高階層に応じた毎日ボーナスをワンタップ受取</li>
            <li><strong>🤝 フレンド応援</strong>：1日1回の応援ギフト受取</li>
          </ul>
        `
      },
      {
        title: "⚡ スタミナ（EN）と予備ENの仕組み",
        tags: "EN スタミナ 予備 回復",
        html: `
          <p class="wk-p">ENは最大 <strong>160</strong>（6分で1自動回復）です。上限160を超えて溢れた分も無駄にならず、<strong>2回に1回『予備EN（最大1,000）』へ自動貯蓄</strong>されます。ENが足りない時は自動で予備ENから補填されます。</p>
        `
      }
    ],

    battle: [
      {
        title: "⚡ 6元素反応・完全データ表（ダメージ激増の要）",
        tags: "元素 反応 融解 蒸発 凍結 過負荷 感電 超電導 拡散 結晶化 倍率",
        html: `
          <p class="wk-p">敵に1つ目の属性を付着させた状態で、<strong>別の属性カード</strong>を当てると強力な元素反応が炸裂します！</p>
          <div class="wk-table">
            <div class="wk-tr wk-th"><span>組み合わせ</span><span>反応名・効果</span></div>
            <div class="wk-tr"><span>🔥炎 × ❄️氷</span><span><strong>融解（2.2倍）</strong>：全反応中最大の単発火力！</span></div>
            <div class="wk-tr"><span>🔥炎 × 💧水</span><span><strong>蒸発（2.0倍）</strong>：水→炎でも炎→水でも大ダメージ</span></div>
            <div class="wk-tr"><span>🔥炎 × ⚡雷</span><span><strong>過負荷（1.65倍）</strong>：追加で敵の体勢ゲージ +30削り</span></div>
            <div class="wk-tr"><span>🌪️風 × 他属性</span><span><strong>元素拡散（1.55倍）</strong>：どの属性とも繋がる万能火力</span></div>
            <div class="wk-tr"><span>💧水 × ⚡雷</span><span><strong>感電（1.5倍）</strong>：2ターン継続の追加雷ダメージ</span></div>
            <div class="wk-tr"><span>⚡雷 × ❄️氷</span><span><strong>超電導（1.45倍）</strong>：2T防御DOWN（被ダメ1.35倍）</span></div>
            <div class="wk-tr"><span>💧水 × ❄️氷</span><span><strong>凍結（1.3倍）</strong>：敵を1ターン行動不能（※Lv差5以上は無効）</span></div>
            <div class="wk-tr"><span>✨煌 × 他属性</span><span><strong>結晶化（1.3倍）</strong>：小隊最大HP20%のバリア展開</span></div>
          </div>
        `
      },
      {
        title: "🎯 敵の予兆（行動予告）と完璧なカウンター対策",
        tags: "予兆 装甲硬化 チャージ 崩し 防御 カウンター 怒り",
        html: `
          <div class="wk-step"><strong>🛡️ 装甲硬化・反撃構え</strong><br>
            通常攻撃が半減します。<strong>【💥 崩し】カード</strong>を当てると特効ダメージ＋体勢+35＋強制行動不能（装甲粉砕）！</div>
          <div class="wk-step"><strong>⚡ 必殺チャージ中</strong><br>
            放置すると次ターンに致命級の大技（2.25倍）が来ます。<strong>【💥 崩し】カード</strong>で1.8倍ダメージ＆チャージ強制中断！</div>
          <div class="wk-step"><strong>💢 猛襲叩きつけ(1.55倍) ／ ☄️ 大技(2.25倍)</strong><br>
            <strong>【🛡️ 防御・バリア】</strong>や<strong>【🪞 カウンター】</strong>、または<strong>💧×❄️凍結</strong>で無力化しましょう。</div>
          <div class="wk-step"><strong>💢 怒り覚醒（オーバードライブ）</strong><br>
            ボスのHPが50%以下になると発動し攻撃力が1.35倍に上昇します。後半は防御札や回復札を手元に残すと安定します。</div>
        `
      },
      {
        title: "🔥 3連チェイン・EX必殺・手動ボーナス",
        tags: "3連チェイン EX 必殺 部位破壊 手動 AUTO Lv差圧倒",
        html: `
          <ul class="wk-list">
            <li><strong>🔥 3連チェイン</strong>：プレイマットに3枚並べて発動すると、<strong>3枚目の威力が+30%</strong>（🌹イリス編成時は<strong>+55%</strong>）＆EXゲージ追加+15%。「バフ → 起点属性 → フィニッシャー」の順が最強！</li>
            <li><strong>🌟 EX必殺札</strong>：ゲージ100%で<strong>コスト0の超必殺札</strong>が手札に降臨。限定SSRがいると優先して超強力な限定EX札が出現します。</li>
            <li><strong>💥 部位破壊</strong>：ボスの破壊可能部位を壊すと敵が即行動不能＆攻撃力ダウン、さらに鍛造用の希少素材が確定ドロップ！</li>
            <li><strong>🎮 手動 vs AUTO</strong>：手動クリア限定で『💎結晶石・活躍Pt・部位破壊ドロップ・🎟️パック券』のボーナスが付きます。</li>
            <li><strong>☠️ Lv差圧倒オーラ</strong>：中級・上級の育成クエストは基準Lv未満だと与ダメ激減・被ダメ激増します。まずは初級で隊員Lvを上げて挑みましょう。</li>
          </ul>
        `
      }
    ],

    deck: [
      {
        title: "🃏 デッキ編成の基本ルール（20〜40枚・5枠保存）",
        tags: "デッキ 20枚 40枚 スロット 圧縮 同名 3枚",
        html: `
          <p class="wk-p">デッキは<strong>「編成隊員4人の固定カード12枚」＋「自由な戦術カード8〜28枚」＝合計20〜40枚</strong>で構成します（同名カードは3枚まで／最大5枠まで名前付き保存可能）。</p>
          <div class="wk-step"><strong>⚖️ 20〜24枚（コンパクト圧縮型）</strong><br>
            隊員の強力な固有カードや限定SSR札が何度も手札に回ってきます。短期決戦・融光レイド・対人戦におすすめ！</div>
          <div class="wk-step"><strong>📚 32〜40枚（フルボリューム万能型）</strong><br>
            多彩な属性・回復・カウンターを幅広く採用できます。ギミックが多い高難度ボスや無限タワーで真価を発揮！</div>
          <div class="wk-step"><strong>✨ カードレベル強化（最大Lv.5）</strong><br>
            カードパックやショップで同名カードを集めると自動でLvアップします。レア度が高いほど強化幅が大きく、<strong>SSRは基礎1.24倍＆1Lvごとに+22%</strong>と別格の伸びを見せます（現在全${cardTotal}種）。</div>
        `
      },
      {
        title: "⚔️ 全8武器種ごとの固有カード特性一覧",
        tags: "武器 大剣 双剣 狙撃銃 重槌 戦術槍 戦術杖 アサルト 片手剣",
        html: `
          <div class="wk-table">
            <div class="wk-tr wk-th"><span>武器種</span><span>固有カードの強み・役割</span></div>
            <div class="wk-tr"><span>🗡️ 大剣</span><span>通常・戦技ともに高倍率＆体勢削りが優秀な主砲</span></div>
            <div class="wk-tr"><span>⚔️ 双剣</span><span>通常札が<strong>0コスト</strong>＆戦技にAP+1還元。EX回収最速</span></div>
            <div class="wk-tr"><span>🎯 狙撃銃</span><span>通常・崩し札に<strong>2T防御DOWN</strong>付与＆高火力</span></div>
            <div class="wk-tr"><span>🔨 重槌</span><span>圧倒的な体勢削り＆<strong>崩し2.8倍特効</strong>のブレイカー</span></div>
            <div class="wk-tr"><span>🔱 戦術槍</span><span>通常札に小防壁＆戦技に<strong>カウンター反撃</strong>付き</span></div>
            <div class="wk-tr"><span>🪄 戦術杖</span><span>通常札に1ドロー＆戦技に<strong>小隊回復</strong>の命綱</span></div>
            <div class="wk-tr"><span>🔫 アサルト</span><span>通常札に<strong>1ドロー</strong>付きで手札事故を徹底防止</span></div>
            <div class="wk-tr"><span>⚔️ 片手剣</span><span>攻防バランス型＆通常札のEXゲージ回収が高め</span></div>
          </div>
        `
      },
      {
        title: "💡 おすすめデッキ構築サンプル（3タイプ）",
        tags: "おすすめ テンプレ 構築 例 コンボ",
        html: `
          <div class="wk-step"><strong>① 迷ったらコレ！王道バランス型（24〜28枚）</strong><br>
            0コスドロー札（戦術リロード等）×3、崩し札×3〜4、防壁／カウンター札×4、回復札×2〜3、残りを小隊と元素反応が起きる攻撃札で固めます。</div>
          <div class="wk-step"><strong>② 対ボス・融解／蒸発ワンパン型（20〜24枚）</strong><br>
            炎アタッカー＋氷／水キャラを編成し、『元素オーバーロード』『弱点部位スキャン』などバフ＆防御DOWN札を多めに採用。3連チェインの3枚目で2.2倍融解を叩き込みます。</div>
          <div class="wk-step"><strong>③ 鉄壁カウンター持久戦型（30〜36枚）</strong><br>
            リリィ・クロエ・ランなどバリア持ちと『見切りカウンター』『イージス防壁』を厚めに採用。敵の大技を反撃しながら安定勝利を狙います。</div>
        `
      }
    ],

    growth: [
      {
        title: "📈 戦力を効率よく伸ばす4つの強化軸",
        tags: "育成 レベル 昇格 スキルツリー 凸 限界突破 主人公",
        html: `
          <ul class="wk-list">
            <li><strong>1. レベル上げ（📘作戦記録）</strong>：最も基本の火力・HP強化。育成クエスト『記録の間』で大量入手。</li>
            <li><strong>2. 昇格・ランク解放（💠元素コア）</strong>：Lv上限（20→40→60→80）を開放。<strong>主人公は昇格するとレア度自体が R → SR → SSR へ進化</strong>します！</li>
            <li><strong>3. スキルツリー</strong>：解放するほど固有カードとEX必殺の倍率が段階的にアップ。</li>
            <li><strong>4. 限界突破（凸＋1〜5）</strong>：スカウトで隊員が重なると自動で戦力が大きく底上げされます。</li>
            <li><strong>⚔️ 隊長の自由カスタマイズ</strong>：隊員詳細画面から、主人公の『6属性』と『8武器種』をいつでも無料で切替可能。パーティに足りない属性を埋めるのに最適です。</li>
          </ul>
        `
      },
      {
        title: "👑 限定ピックアップSSR 7名の固有パッシブ一覧",
        tags: "限定 ピックアップ SSR ミコト セレスティア シルフィ セリーナ リリィ マリナ イリス パッシブ",
        html: `
          <p class="wk-p">限定SSRは基礎戦力が別格（約1.38倍＋ボーナス）なうえ、<strong>完全専用の強力カード3枚・限定EX必殺・編成するだけで発動する固有パッシブ</strong>を持っています。</p>
          <div class="wk-table">
            <div class="wk-tr wk-th"><span>限定隊員</span><span>編成パッシブ＆特徴</span></div>
            <div class="wk-tr"><span>❄️ ミコト<br><small>(12月PU)</small></span><span>開幕に<strong>氷結バリア25%＆敵へ氷付着</strong>。攻防回復すべて高水準</span></div>
            <div class="wk-tr"><span>⚡ セレスティア<br><small>(1月PU)</small></span><span>開幕に<strong>3T防御DOWN＆EX+25%</strong>。初手から超火力狙撃</span></div>
            <div class="wk-tr"><span>🐺 シルフィ<br><small>(2月PU)</small></span><span>開幕に<strong>AP+2＆追加1ドロー</strong>。1ターン目から怒涛の連撃</span></div>
            <div class="wk-tr"><span>🌸 セリーナ<br><small>(3月PU)</small></span><span><strong>毎ターンHP10%回復＆EX+12%</strong>。圧倒的継戦サポート</span></div>
            <div class="wk-tr"><span>🤍 リリィ<br><small>(4月PU)</small></span><span>開幕<strong>特大バリア38%</strong>＆ターン経過時のバリア維持率UP(75%)</span></div>
            <div class="wk-tr"><span>🐚 マリナ<br><small>(5月PU)</small></span><span>開幕<strong>水付着＆部位破壊ダメ+45%</strong>。ボス部位破壊の鬼</span></div>
            <div class="wk-tr"><span>🌹 イリス<br><small>(6月PU)</small></span><span>開幕次撃1.35倍＆<strong>3連チェイン3枚目+55%</strong>の最強炎火力</span></div>
          </div>
        `
      },
      {
        title: "🌠 スカウト天井ルール ＆ 💞 絆システム",
        tags: "ガチャ スカウト 天井 復刻 絆 エピソード 称号",
        html: `
          <ul class="wk-list">
            <li><strong>🎯 80連SSR天井</strong>：SSR確率3.5%（65連目から14%へ確率UP・80連で確定）。PU招集でSSRがすり抜けた場合、次回のSSRは<strong>100%ピックアップ確定</strong>！</li>
            <li><strong>🔄 限定＆復刻ルール</strong>：限定SSRは恒常招集やすり抜け枠には出現せず、本PUまたは<strong>毎月11日〜20日の『中旬復刻PU』</strong>でのみ招集できます。</li>
            <li><strong>💞 絆Lv.3（30pt）で個別エピソード解放</strong>：読了すると💎結晶石+240・🎟️パック券+3・<strong>専用称号</strong>がもらえます。</li>
          </ul>
        `
      }
    ],

    contents: [
      {
        title: "🗼 無限の瘴霧タワー ＆ ☄️ 融光レイド",
        tags: "極限作戦 エンドコンテンツ タワー レイド ハイスコア 掃討",
        html: `
          <div class="wk-step"><strong>🗼 無限の瘴霧タワー</strong><br>
            階層が上がるほど敵が強くなる腕試しダンジョン。一度クリアした最高階層に応じて、<strong>毎日ワンタップで『掃討ボーナス』</strong>を受け取れるため、登れるところまで登るほど毎日お得になります。</div>
          <div class="wk-step"><strong>☄️ 融光レイド（5ターン・スコアアタック）</strong><br>
            5ターン以内にどれだけ総ダメージを稼げるか競うモード。<strong>防御DOWN（超電導／スキャン／セレスティア）＋攻撃倍率バフ＋融解(2.2倍)／蒸発(2.0倍)＋3連チェイン＋限定EX</strong>を重ねるのがSランク突破の鍵！</div>
        `
      },
      {
        title: "🏆 同時プロット対人アリーナ（オンライン＆1台2人）",
        tags: "対人 PvP アリーナ オンライン ルーム 読み合い 三すくみ",
        html: `
          <p class="wk-p">お互いにカードを伏せて同時にオープンする心理戦バトル！4桁の部屋番号を友達や<strong>💬 掲示板</strong>で共有すれば、離れた相手ともリアルタイム対戦できます。</p>
          <div class="wk-step"><strong>🔺 読み合いの基本三すくみ</strong><br>
            ・<strong>⚔️ 攻撃</strong> は <strong>💥 崩し</strong> に勝つ（純粋火力勝ち）<br>
            ・<strong>🛡️ 防御／カウンター</strong> は <strong>⚔️ 攻撃</strong> に勝つ（反撃で大逆転）<br>
            ・<strong>💥 崩し</strong> は <strong>🛡️ 防御</strong> に勝つ（装甲粉砕で大ダメージ）</div>
        `
      },
      {
        title: "🎪 月次期間限定イベント ＆ 🏭 キャンプ／クラフト",
        tags: "イベント 交換所 キャンプ 調理 料理 武器鍛造 クラフト",
        html: `
          <ul class="wk-list">
            <li><strong>🎪 月次大型イベント</strong>：毎月1日開幕！<strong>1日（第1弾）・11日（第2弾）・21日（第3弾）の3回更新</strong>で物語・狩猟・交換所が拡張され、更新ごとに新戦術カード2種（月計6種）が自動追加されます。</li>
            <li><strong>🍳 タイミング調理ミニゲーム</strong>：無料で挑戦でき、成功すると次のバトルの攻撃力に強力バフが付きます。難敵ボス戦の前に必ず食べましょう！</li>
            <li><strong>🔨 武器鍛造</strong>：ボスの部位破壊素材から作る伝説武器は、<strong>所持しているだけで常時パーティ全体の攻撃力が永続UP</strong>します。</li>
          </ul>
        `
      }
    ],

    glossary: [
      {
        title: "🌍 世界観・ストーリー用語集",
        tags: "用語集 世界観 ミアズマ 瘴霧 アーク 方舟都市 リベルタ クリアラー 第7小隊 霧獣 主霧獣 融光種 浄化ビーコン 軌道ポッド",
        html: `
          <div class="wk-table">
            <div class="wk-tr wk-th"><span>用語</span><span>解説</span></div>
            <div class="wk-tr"><span>🟣 ミアズマ<br><small>（瘴霧）</small></span><span>百年前に地上を覆った紫の霧。生物を凶暴化させ、通常の人間は長時間吸い込むと活動できない。</span></div>
            <div class="wk-tr"><span>💎 アーク結晶</span><span>旧文明が発見した未知のエネルギー結晶。都市の動力源であり、隊員の武器や戦術カードの力にも使われる。</span></div>
            <div class="wk-tr"><span>🏙️ 方舟都市<br><small>リベルタ</small></span><span>瘴霧から逃れた人類が築いた天空の避難都市。中央アーク炉の寿命が迫り、地上奪還計画が始動した。</span></div>
            <div class="wk-tr"><span>🛡️ 第7クリアラー<br><small>小隊</small></span><span>プレイヤーが隊長を務める地上開拓の精鋭部隊。浄化ビーコンを設置し、霧に閉ざされた大地を切り拓く。</span></div>
            <div class="wk-tr"><span>👾 霧獣<br><small>ミアズマ・ビースト</small></span><span>ミアズマと結晶を取り込んで変異した地上の怪物。強大な個体は『主霧獣』と呼ばれ領域を支配している。</span></div>
            <div class="wk-tr"><span>👑 融光種<br><small>ラディアント</small></span><span>超高純度の黄金アークと融合し暴走した特異個体。通常の主霧獣を遥かに凌ぐ戦闘力を持つ。</span></div>
            <div class="wk-tr"><span>📡 浄化ビーコン</span><span>周囲の瘴霧を吹き払い、前線キャンプや安全地帯を確保するための開拓装置。</span></div>
            <div class="wk-tr"><span>🛰️ 軌道ポッド</span><span>方舟都市から地上の前線へ、増援隊員や戦術物資を高速投下する降下カプセル（スカウト演出）。</span></div>
          </div>
        `
      },
      {
        title: "⚔️ バトル・システム用語集",
        tags: "用語集 AP コスト チェイン EX ブレイク 体勢 部位破壊 装甲硬化 チャージ オーバードライブ 凸 昇格 予備EN",
        html: `
          <div class="wk-table">
            <div class="wk-tr wk-th"><span>用語</span><span>意味・ルール</span></div>
            <div class="wk-tr"><span>🔵 AP</span><span>カードを使うための行動ポイント。毎ターン基本4回復し、一部カードの『AP+1』効果でさらに伸ばせる。</span></div>
            <div class="wk-tr"><span>🔥 3連チェイン</span><span>プレイマットの3枠すべてにカードを並べて発動すること。3枚目の威力が大幅UPし、EXゲージも追加上昇。</span></div>
            <div class="wk-tr"><span>🌟 EX必殺札</span><span>EXゲージ100%で手札に自動生成されるコスト0の超必殺カード。1度使うと消滅する切り札。</span></div>
            <div class="wk-tr"><span>💫 ブレイク<br><small>（体勢崩し）</small></span><span>敵の黄色い『体勢ゲージ』を満タンにすると発生。敵の行動を1ターン完全に止められる。</span></div>
            <div class="wk-tr"><span>🛡️ 装甲硬化</span><span>敵の防御構え。通常攻撃は半減されるが、【💥崩し】カードを当てると特効大ダメージ＆即ブレイク！</span></div>
            <div class="wk-tr"><span>💥 部位破壊</span><span>ボスの角や翼など特定部位のHPを0にすること。敵が弱体化し、武器鍛造用のレア素材が落ちる。</span></div>
            <div class="wk-tr"><span>💢 怒り覚醒</span><span>ボスのHPが50%以下で発動するオーバードライブ状態。敵の攻撃力が1.35倍に跳ね上がる。</span></div>
            <div class="wk-tr"><span>☠️ Lv差圧倒</span><span>育成クエスト中級・上級などで小隊平均Lvが基準未満の時に発動するペナルティ。育成すれば解除される。</span></div>
            <div class="wk-tr"><span>⭐ 凸（限界突破）</span><span>スカウトで所持済み隊員を再獲得した際の自動強化（最大凸＋5）。基礎戦力が大きく上昇する。</span></div>
            <div class="wk-tr"><span>⚡ 予備EN</span><span>上限160から溢れたスタミナが自動で貯まるタンク（最大1,000）。EN不足時に自動で補填される。</span></div>
          </div>
        `
      }
    ],

    faq: [
      {
        title: "❓ 戦術パック券（🎟️）はどこで集められる？",
        tags: "パック券 カードガチャ 集め方 クレジット",
        html: `
          <p class="wk-p">戦術カードは石を使わず『🎟️ 戦術パック券』で引けます（10連は券8枚でお得＆SR以上確定）。主な入手先は以下の通りです。</p>
          <ul class="wk-list">
            <li>霧獣討伐の手動クリア報酬（毎回ドロップ）</li>
            <li>デイリー・ウィークリー任務＆ログボ＆絆エピソード読了</li>
            <li>期間限定イベントの交換所</li>
            <li>スカウトの『🎟️ カード』画面でクレジット購入（🪙2,000＝券1枚）</li>
          </ul>
        `
      },
      {
        title: "❓ 強敵やストーリーのボスに勝てない時は？",
        tags: "勝てない 詰まった 攻略 コツ 難しい",
        html: `
          <ol class="wk-list">
            <li><strong>『⚔️ 討伐・育成』→『📘 育成クエスト（初級）』</strong>で隊員Lvと昇格ランクを上げる</li>
            <li>隊員詳細の<strong>スキルツリー</strong>を解放し、固有カード倍率を上げる</li>
            <li>敵の弱点に合わせた<strong>元素反応（特に融解2.2倍・蒸発2.0倍・凍結）</strong>が起きる小隊に組み替える</li>
            <li><strong>🍳 クラフト画面のキャンプ飯</strong>で攻撃力バフを付けてから挑む</li>
            <li>デッキに<strong>【崩し】と【防御・回復】</strong>をバランスよく入れる</li>
          </ol>
        `
      },
      {
        title: "❓ セーブデータの引き継ぎ・交流・設定について",
        tags: "セーブ 引き継ぎ バックアップ 掲示板 意見箱 音楽 テーマ 速度",
        html: `
          <ul class="wk-list">
            <li><strong>🔑 引き継ぎコード</strong>：データはブラウザ内に保存されます。キャッシュ削除や機種変更に備え、『⚙️ 端末設定』から定期的に『MF-SAVE-』コードをメモ帳等へ保存してください。</li>
            <li><strong>💬 掲示板 ＆ 💌 意見箱</strong>：画面上部の『💬』から他プレイヤーとの交流やフレンド募集が可能。バグ報告や要望はタブレット2ページ目の『💌 意見箱』から開発者へ直接送れます。</li>
            <li><strong>🎨 快適設定</strong>：上部バーの『🏕️／⚡』で明暗テーマ切替、『🔊』で全12曲BGM＆SEのON/OFF、物語画面の上部ボタンで文字速度＆オート再生＆ログ確認ができます。</li>
          </ul>
        `
      }
    ]
  };
}

function setWikiSearch(val) {
  wikiSearchQuery = String(val || "").trim();
  renderWikiBodyOnly();
}

function clearWikiSearch() {
  wikiSearchQuery = "";
  const inp = document.getElementById("wiki-search-input");
  if (inp) inp.value = "";
  playSfx("tap");
  renderWikiBodyOnly();
}

function renderWikiView() {
  renderTopBar();
  const tabsEl = document.getElementById("wiki-tabs");
  if (tabsEl) {
    tabsEl.innerHTML = WIKI_TABS.map(t => `
      <button class="select-chip ${currentWikiTab === t.id && !wikiSearchQuery ? "selected" : ""}"
              onclick="currentWikiTab='${t.id}'; wikiSearchQuery=''; playSfx('tap'); renderWikiView();">
        ${t.label}
      </button>
    `).join("");
  }

  const bodyEl = document.getElementById("wiki-body");
  if (!bodyEl) return;

  bodyEl.innerHTML = `
    <div style="display:flex; gap:5px; margin-bottom:10px;">
      <input type="text" id="wiki-search-input" value="${escapeHtml(wikiSearchQuery)}"
             placeholder="🔍 キーワード検索（例：融解 / 融光種 / AP / ミコト）"
             oninput="setWikiSearch(this.value)"
             style="flex:1; font-size:12px; padding:7px 10px;" />
      <button class="btn-xs" onclick="clearWikiSearch()">✕</button>
    </div>
    <div id="wiki-content-area"></div>
  `;

  renderWikiBodyOnly();
}

function renderWikiBodyOnly() {
  const area = document.getElementById("wiki-content-area");
  if (!area) return;
  const allData = getWikiSections();
  const q = wikiSearchQuery.toLowerCase();

  let items = [];
  if (q) {
    Object.values(allData).forEach(list => {
      list.forEach(sec => {
        const hay = `${sec.title} ${sec.tags || ""} ${sec.html.replace(/<[^>]+>/g, " ")}`.toLowerCase();
        if (hay.includes(q)) items.push(sec);
      });
    });
  } else {
    items = allData[currentWikiTab] || allData.beginner;
  }

  if (items.length === 0) {
    area.innerHTML = `
      <div style="text-align:center; padding:18px; font-size:12px; color:var(--muted); background:var(--surface-sub); border-radius:12px;">
        『${escapeHtml(wikiSearchQuery)}』に一致する記事が見つかりませんでした。
      </div>
    `;
    return;
  }

  area.innerHTML = (q ? `<div style="font-size:11px; font-weight:900; color:var(--accent); margin-bottom:7px;">🔍 検索結果：${items.length}件</div>` : "") +
    items.map(sec => `
      <div style="background:var(--surface-sub); border:2px solid var(--border); border-radius:12px; padding:10px; margin-bottom:9px; text-align:left;">
        <strong style="display:block; font-size:13px; color:var(--accent); margin-bottom:6px; border-bottom:1.5px dashed var(--border); padding-bottom:4px;">${sec.title}</strong>
        <div class="wk-box">${sec.html}</div>
      </div>
    `).join("");
}
// =========================================================
// 📚 完全整理版 公式攻略Wiki（検索・5カテゴリタブ・折りたたみUI）
//   ※「わからないことがあればWikiを見れば解決する」完全リファレンス
// =========================================================
let wikiGuideActiveCat = "stuck";
let wikiGuideQuery = "";

const WIKI_COMPLETE_CATS = [
  { id: "stuck",  label: "🆘 詰まったら" },
  { id: "goals",  label: "🧭 長期目標" },
  { id: "battle", label: "⚔️ 戦闘・討伐" },
  { id: "growth", label: "👥 育成・拠点" },
  { id: "system", label: "🛰️ ガチャ・便利" }
];

const WIKI_COMPLETE_DB = {
  stuck: [
    {
      open: true,
      title: "🆘 敵に勝てない！詰まった時にまず確認する6つのこと",
      tags: "詰まった 勝てない 強い 難しい 攻略 初心者 レベル 育成 バフ",
      html: `
        <ol style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>適正レベルを確認する</strong>：小隊の平均Lvが敵の適正Lvより低いと与ダメージが減り被ダメージが増えます。まずは<strong>『討伐・育成 → 📘育成クエスト』</strong>で小隊4人のLvを上げましょう。</li>
          <li><strong>昇格（上限解放）＆ 手動限界突破</strong>：Lv20/40/60/80で上限に達したら元素コアで昇格試練へ。スカウトで重なった隊員の<strong>『✨専用記憶』</strong>は、隊員詳細から手動で限界突破（最大＋5）すると大幅に強くなります。</li>
          <li><strong>⚡元素共鳴を発動させる</strong>：小隊4人に<strong>同属性2名以上</strong>、または<strong>4人全員違う属性（四極調和）</strong>を入れるだけで常時強化や開幕ボーナスが発動します。</li>
          <li><strong>🍖キャンプ飯＆クラフト武器</strong>：キャンプの調理ミニゲームで大成功すると次回バトル<strong>攻撃力+30%</strong>！クラフト武器・究極アーク武器は所持しているだけで永続強化されます。</li>
          <li><strong>🌍地上奪還率＆開拓本部を上げる</strong>：開拓本部Lvや地上奪還率が上がるほど、<strong>全隊員のステータスが永続アップ</strong>します。</li>
          <li><strong>敵の行動予兆に合わせて札を切る</strong>：『🛡️装甲硬化』『⚡必殺チャージ』には<strong>【崩し】札</strong>、『💢強襲』『☄️大崩壊』には<strong>【防御・カウンター・凍結】</strong>を合わせましょう。</li>
        </ol>
      `
    },
    {
      title: "💎 結晶石・🎟️パック券・🪙クレジットの効率的な稼ぎ方",
      tags: "石 結晶石 ガチャ チケット パック券 クレジット 金策 稼ぎ方 足りない",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>① ストーリーボス討伐の5段階『初回撃破ボーナス』</strong>：同じボスでも<strong>通常・★強敵・★★極限・★★★災厄・★★★★終焉</strong>ごとに初回💎+120〜1,000＆🎟️+1〜10を獲得！</li>
          <li><strong>② 🧭開拓目標ハブ（ホーム上端の奪還率バー）</strong>：ロードマップ完走・地上奪還率の節目・🎫月次開拓パス（Lv.1〜30）で大量の💎・🎟️・💠クレストが貯まります。</li>
          <li><strong>③ 📘育成クエストの『⚡1周周回』</strong>：一度クリアした育成クエストはボタン1つでEN消費即周回可能。記録・資金・コア稼ぎの最速ルートです。</li>
          <li><strong>④ 🏭キャンプのボス生体リンク</strong>：ストーリーで倒した強力なボスをリンクさせると、放置するだけで🪙クレジット・鉱石・記録が最大数倍の速度で貯まります。</li>
          <li><strong>⑤ 💞絆エピソード ＆ 🚁前線派遣 ＆ 🎯週次挑戦</strong>：絆Lv.2〜5の全4話読了で1人あたり💎+920＆🎟️+8。控え隊員は前線派遣に出しておきましょう。</li>
        </ul>
      `
    },
    {
      title: "🔒 「解放されない！出てこない！」の原因と解決法まとめ",
      tags: "解放 開拓 関門 ロック 討伐 出ない キャンプ 生体リンク AUTO 周回",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>霧獣討伐・キャンプ生体リンクにボスがいない</strong>：どちらも<strong>ストーリーで撃破したボス（主霧獣・融光種）</strong>から順に自動解放されます。まずは『📖 物語』を進めましょう。</li>
          <li><strong>育成クエストの『⚡1周周回』がロックされている</strong>：その難易度を<strong>バトルで1回クリア</strong>すると即座に解放されます。</li>
          <li><strong>バトルのAUTOボタンが押せない</strong>：その敵・難易度を<strong>1度手動で撃破</strong>すると解放されます（※模擬戦・融光レイドは手動専用）。</li>
          <li><strong>開拓度が24%・49%・74%・99%で止まった</strong>：各25%ごとの<strong>🚨関門ガーディアン</strong>を倒すと上限が解放されます。</li>
        </ul>
      `
    },
    {
      title: "⚙️ データ保護・最新版反映・音や動作のトラブル解決",
      tags: "セーブ 引き継ぎ コード データ 消えた 更新 リロード 音 BGM 不具合 意見箱",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>セーブデータのバックアップ</strong>：データはブラウザに保存されます。機種変更やキャッシュ削除に備え、タブレットの<strong>『⚙️端末設定 → 🔑引き継ぎコード』</strong>を定期的にメモへ控えてください。</li>
          <li><strong>アプデが反映されない</strong>：ブラウザの<strong>再読み込み（リロード）</strong>で最新版に切り替わります（通常リロードでデータは消えません）。</li>
          <li><strong>BGMが一時的に止まる</strong>：ガチャ降下演出中やレベルアップ等の強化カットイン中は、効果音を際立たせるため自動でBGMを一時停止し、終了後に再開します。</li>
          <li><strong>解決しない不具合・要望</strong>：タブレットの<strong>『💌意見箱』</strong>からいつでも開発者へ直接送れます。</li>
        </ul>
      `
    }
  ],

  goals: [
    {
      open: true,
      title: "🧭 開拓ロードマップ（Step 1〜6：段階的な長期目標）",
      tags: "目標 ロードマップ ステップ フレーム IDカード 称号 報酬",
      html: `
        <p style="margin:0 0 6px; line-height:1.55;">ホーム画面上端の<strong>『🌍 奪還率 / 🧭 目標』バー</strong>から開けます。初心者からやり込み勢まで一直線に追える6段階の硬派な目標です。</p>
        <ul style="padding-left:18px; margin:4px 0; line-height:1.55;">
          <li><strong>Step 1〜2（初〜中級）</strong>：第1〜2章踏破・★強敵撃破・キャンプ強化 → 🥉ブロンズ／🥈シルバーIDカード枠</li>
          <li><strong>Step 3〜4（上〜高難度）</strong>：★★極限・★★★災厄撃破・絆MAX・レイド挑戦 → 🥇ゴールド／🖤黒金フレーム＆称号</li>
          <li><strong>Step 5〜6（超難度〜最高峰）</strong>：★★★災厄複数制覇・タワー高層・Lv.100育成・★★★★終焉制覇 → 🔷蒼炎／🌈虹煌フレーム＆伝説称号</li>
        </ul>
      `
    },
    {
      title: "🌍 地上奪還率（0.0% → 100.0%）とホーム空の変化",
      tags: "地上奪還率 奪還 空 背景 永続 ボーナス メッセージ",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>算出内訳</strong>：📖物語踏破（最大25%）＋ 👑ボス5段階制覇（最大45%）＋ 🗺️開拓/タワー/絆/レイド（最大30%）。</li>
          <li><strong>永続ステータス強化</strong>：奪還率が<strong>10%上がるごとに全隊員の戦力が+1%（最大+10%）</strong>永続アップします。</li>
          <li><strong>節目イベント（20/40/60/80/100%）</strong>：到達ごとに豪華報酬＆方舟市民からの特別通信が届き、<strong>ホーム画面の空が濃霧→青空→黄金の夜明け→星煌へと変化</strong>します。</li>
        </ul>
      `
    },
    {
      title: "🎫 月次開拓パス（Lv.1〜30・毎月1日0時自動切替）",
      tags: "月次 パス シーズンパス 12月 限定カード エンブレム デイリー マンスリー",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>完全無料・毎月リセット</strong>：毎月1日0時にテーマ・限定報酬が自動更新されます（目標ハブの『🎫 パス』タブ）。</li>
          <li><strong>ポイントの貯め方</strong>：バトル勝利・育成周回・物語・レイドに加え、デイリー＆高難度マンスリー任務で大量Ptを獲得。Lv.21以降は必要Ptが増える歯応え設計です。</li>
          <li><strong>目玉報酬</strong>：<strong>Lv.15</strong>＝月次記念称号 ／ <strong>Lv.25</strong>＝<strong>その月限定のSSR戦術カード</strong> ／ <strong>Lv.30</strong>＝<strong>IDカードに最大3個まで飾れる月次制覇エンブレム</strong>。</li>
        </ul>
      `
    },
    {
      title: "👑 極・覚醒 ＆ 🌌 超極・覚醒（SSR限定・推し隊員の最終到達点）",
      tags: "極覚醒 超極覚醒 APEX SSR 完凸 凸5 試練 オーラ 秘書官",
      html: `
        <p style="margin:0 0 6px; line-height:1.55;"><strong>隊員詳細画面の下部</strong>から条件確認＆発動ができます。</p>
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>👑 極・覚醒（全レアリティ対象／戦力+12%＆金オーラ）</strong><br>
            ① Lv.100（昇格ランク4） ② スキルツリー全解放 ③ 絆Lv.5（主人公は開拓Rank.20） ④ 編成入りで<strong>★★★災厄以上を手動撃破</strong></li>
          <li><strong>🌌 超極・覚醒（SSR限定／戦力+25%＆虹煌オーラ）</strong><br>
            ① 極・覚醒済み ② <strong>限界突破 完凸（凸+5）</strong> ③ 編成入りで<strong>★★★★終焉を手動撃破</strong></li>
          <li><strong>特別演出</strong>：覚醒済み隊員をホーム秘書官にすると、ホーム背景と<strong>指揮官IDカードに専用オーラ＆バッジ</strong>が表示されます。</li>
        </ul>
      `
    },
    {
      title: "⚒️ 究極鍛造（レジェンド戦術カード＆究極アーク武器）",
      tags: "究極鍛造 レジェンド カード 究極武器 災厄の証 終焉の証 クラフト",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>場所</strong>：キャンプ画面の<strong>『🔨 クラフト』下部</strong>にあります。</li>
          <li><strong>必要素材</strong>：討伐『★★★災厄』『★★★★終焉』の<strong>手動撃破でドロップする『🩸災厄の証』『👑終焉の証』</strong>、✨純度100%アーク・プリズム、大量の鉱石・コア・資金、タワー＆レイド記録。</li>
          <li><strong>報酬</strong>：<strong>全6属性の最強切り札『【極】レジェンド戦術カード』</strong>と、所持しているだけで全隊員の戦力＆攻撃力を永続強化する<strong>『究極アーク武器（3種）』</strong>を鍛造できます。</li>
        </ul>
      `
    }
  ],

  battle: [
    {
      open: true,
      title: "⚡ 6元素反応とダメージ倍率一覧",
      tags: "元素 反応 蒸発 融解 凍結 超電導 過負荷 感電 拡散 結晶化 倍率",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.55;">
          <li><strong>❄️×🔥 融解（2.2倍）</strong>：最高倍率の単発火力。高火力札を2〜3枚目に重ねるのが鉄則。</li>
          <li><strong>💧×🔥 蒸発（2.0倍）</strong>：扱いやすく高倍率。水・炎アタッカーの主力コンボ。</li>
          <li><strong>⚡×🔥 過負荷（1.65倍＋体勢削り）</strong>：ダメージとブレイクを同時に狙える。</li>
          <li><strong>🌪️×他 元素拡散（1.55倍）</strong>：どんな属性の下地にも合わせやすい万能反応。</li>
          <li><strong>💧×⚡ 感電（1.5倍＋継続雷ダメージ）</strong>：ターン終了時にも追加ダメージ。</li>
          <li><strong>⚡×❄️ 超電導（1.45倍＋装甲脆弱2T）</strong>：敵の防御を下げ、後続ダメージを大幅UP。</li>
          <li><strong>💧×❄️ 凍結（1.3倍＋行動停止）</strong>：敵の大技を丸ごと封じる（※終焉級は耐性あり）。</li>
          <li><strong>✨×他 結晶化（1.3倍＋結晶防壁）</strong>：攻撃しながら小隊のシールドを確保。</li>
        </ul>
      `
    },
    {
      title: "🔥 3連チェイン・部位破壊・体勢ブレイクのコツ",
      tags: "チェイン 3連 部位破壊 ブレイク 崩し カウンター デッキ",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>3連チェイン</strong>：1ターンにカードを3枚出し切ると、<strong>3枚目の威力が+30%（イリス編成時は+55%）</strong>＆EXゲージ+15。バフ札→下地札→切り札の順が基本です。</li>
          <li><strong>部位破壊</strong>：ボスの部位を破壊すると即座に怯み（行動停止）＋敵の攻撃力ダウン＋希少素材ドロップ。上部の部位ボタンで狙う部位を切り替えられます。</li>
          <li><strong>体勢ブレイク</strong>：体勢ゲージを満タンにすると敵が行動不能＆被ダメ1.25倍。敵の『🛡️装甲硬化』『⚡必殺チャージ』に【崩し】札を当てると一気に削れます。</li>
          <li><strong>デッキ構築のコツ</strong>：AP2〜3の重い札ばかりにせず、<strong>AP0〜1の軽い札・ドロー札・崩し札・防御/回復札</strong>を混ぜると毎ターン安定して3連チェインが組めます。</li>
        </ul>
      `
    },
    {
      title: "👑 ストーリーボス討伐（5段階難易度）と育成クエスト周回",
      tags: "討伐 ボス 難易度 通常 強敵 極限 災厄 終焉 育成クエスト 周回",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>霧獣討伐</strong>：ストーリーで倒したボス（主霧獣・融光種）が順番に追加され、後の章のボスほど強さと報酬が上がります。</li>
          <li><strong>5段階難易度</strong>：⚔️通常 → 🔥★強敵 → 💀★★極限 → 🩸★★★災厄 → 👑★★★★終焉。<strong>★★★災厄・★★★★終焉の手動撃破</strong>で究極鍛造の『討伐証』や覚醒試練が達成できます。</li>
          <li><strong>育成クエスト</strong>：一度バトルでクリアすると<strong>『⚡ 1周周回』ボタン</strong>が解放され、EN消費だけで即座に報酬を獲得できます。</li>
        </ul>
      `
    }
  ],

  growth: [
    {
      open: true,
      title: "👥 隊員編成のやり方と並び順・プリセット活用",
      tags: "編成 小隊 パーティ 入れ替え リーダー プリセット 共鳴",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>並び順</strong>：隊員一覧では<strong>現在編成中の4人（1枠目〜4枠目）が必ず一番上</strong>に表示されます。</li>
          <li><strong>簡単な編成方法</strong>：控え隊員のカード下部にある<strong>『＋ 小隊へ編成』</strong>を押すだけ！4人満員のときは「どの枠と入れ替えますか？」の画面が出るので1タップで交代できます。</li>
          <li><strong>小隊プリセット（5枠）</strong>：隊員画面やホームの『⚡共鳴/小隊』から<strong>「小隊4人＋マイデッキ」をセット保存</strong>可能。ボス用・属性別・アリーナ用を作っておくと便利です。</li>
        </ul>
      `
    },
    {
      title: "📈 効率的な育成の優先順位（Lv・昇格・スキルツリー・限界突破）",
      tags: "育成 レベル 昇格 スキルツリー 限界突破 専用記憶 クレスト",
      html: `
        <ol style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>主力4人のレベルを均等に上げる</strong>：敵とのLv差補正は「小隊4人の平均Lv」で計算されます。1人だけ突出させるより4人揃えて上げるのが効果的です。</li>
          <li><strong>昇格試練（Lv.20/40/60/80）</strong>：上限に達したら元素コアで昇格。主人公は昇格でレアリティもSR→SSRへ進化します。</li>
          <li><strong>スキルツリー＆手動限界突破</strong>：ツリー解放で戦力が底上げされ、同キャラ重複で手に入る<strong>『✨専用記憶』</strong>を使うと最大凸+5（全ステ+40%）まで伸びます。</li>
        </ol>
      `
    },
    {
      title: "🏭 キャンプ自動生産・ボス生体リンク・キャンプ飯",
      tags: "キャンプ 生産 生体リンク 施設 料理 キャンプ飯 クラフト プリズム",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>自動生産（最大720分蓄積）</strong>：放置時間に応じて鉱石・資金・作戦記録が自動蓄積。5分以上溜めて回収すると確率で希少素材<strong>『✨純度100%アーク・プリズム』</strong>が突然変異ドロップします。</li>
          <li><strong>👑 ボス生体リンク</strong>：ストーリーで倒したボスをリンクすると生産効率が大幅アップ（後の章のボスほど高倍率）。未撃破のボスはロックされています。</li>
          <li><strong>🍳 キャンプ飯</strong>：クラフト画面の調理ミニゲーム（無料）で中央の金色エリアに止めると、次回バトル限定で<strong>攻撃力+30%</strong>！強敵戦の前に必ず食べておきましょう。</li>
        </ul>
      `
    }
  ],

  system: [
    {
      open: true,
      title: "🛰️ スカウト（ガチャ）の天井・確率上昇・中旬復刻",
      tags: "スカウト ガチャ 天井 確率 ピックアップ 復刻 クレスト 交換所",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>隊員スカウト</strong>：60連目からSSR確率が段階上昇、<strong>80連でSSR確定天井</strong>。ピックアップすり抜け時は次回SSRでピックアップ確定です。</li>
          <li><strong>戦術カードスカウト</strong>：38連目からSSR確率上昇、<strong>50連でSSR確定天井</strong>。</li>
          <li><strong>🔄 中旬復刻スカウト（毎月11日〜20日限定）</strong>：過去の限定SSR隊員が復刻登場します。</li>
          <li><strong>💠 クレスト交換所</strong>：完凸超過や高難度報酬で貯まったアーク・クレストを、パック券や希少素材と交換できます。</li>
        </ul>
      `
    },
    {
      title: "🪪 指揮官IDカード・秘書官・交流掲示板の楽しみ方",
      tags: "IDカード 名刺 フレーム エンブレム 秘書官 拡大 掲示板 フレンド",
      html: `
        <ul style="padding-left:18px; margin:4px 0; line-height:1.6;">
          <li><strong>🪪 指揮官IDカード</strong>：ロードマップで解放した<strong>6種のフレーム</strong>、月次パスLv.30の<strong>制覇エンブレム</strong>、秘書官の<strong>👑極／🌌超極オーラ</strong>がすべて名刺に反映されます。</li>
          <li><strong>共有＆名刺帳</strong>：共有URLを友達へ送るか、掲示板用コードを交流掲示板に貼ると、他のプレイヤーがワンタップで名刺を閲覧＆保存できます。</li>
          <li><strong>🏠 秘書官＆拡大ビューア</strong>：ホームの『🔄秘書官変更』で好きな隊員を配置可能。時間帯でセリフが変わり、『🔍拡大・移動』でドラッグ移動やピンチ拡大も楽しめます。</li>
        </ul>
      `
    }
  ]
};

function wikiEscSafe(s) {
  if (typeof escapeHtml === "function") return escapeHtml(s);
  return String(s || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[c]));
}

function renderCompleteWikiBox() {
  const view = document.getElementById("view-wiki") || document.getElementById("view-glossary");
  if (!view) return;

  let box = document.getElementById("wiki-complete-hub");
  if (!box) {
    box = document.createElement("div");
    box.id = "wiki-complete-hub";
    box.className = "card";
    box.style.cssText = "border:2px solid var(--accent); margin-bottom:10px; text-align:left;";
    const firstCard = view.querySelector(".card");
    if (firstCard && firstCard.parentNode === view) view.insertBefore(box, firstCard);
    else view.prepend(box);
  }

  const q = (wikiGuideQuery || "").trim().toLowerCase();
  let items = [];
  if (q) {
    Object.values(WIKI_COMPLETE_DB).forEach(list => {
      list.forEach(it => {
        const hay = `${it.title} ${it.tags || ""} ${it.html}`.toLowerCase();
        if (hay.includes(q)) items.push(it);
      });
    });
  } else {
    items = WIKI_COMPLETE_DB[wikiGuideActiveCat] || WIKI_COMPLETE_DB.stuck;
  }

  box.innerHTML = `
    <div class="top-row" style="margin-bottom:6px;">
      <strong style="font-size:14px;">📚 ミアズマ・フロンティア 完全攻略Wiki</strong>
      <span class="tag" style="background:#f3cf00; color:#111; font-size:9.5px;">最新版</span>
    </div>
    <div style="font-size:10.5px; color:var(--muted); margin-bottom:7px;">
      わからないことがあればここをチェック！カテゴリ切替やキーワード検索ですぐ見つかります。
    </div>
    <div style="display:flex; gap:5px; margin-bottom:7px;">
      <input type="text" id="wiki-complete-search" value="${wikiEscSafe(wikiGuideQuery)}"
             placeholder="🔍 キーワード検索（例：勝てない、極覚醒、周回、天井…）"
             style="flex:1; padding:7px 9px; border-radius:8px; border:1.5px solid var(--border); background:var(--surface-sub); color:var(--ink); font-size:11.5px;"
             oninput="wikiGuideQuery=this.value; renderCompleteWikiBox();" />
      ${q ? `<button class="btn-xs" onclick="wikiGuideQuery=''; renderCompleteWikiBox();">✕</button>` : ""}
    </div>
    <div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:4px; margin-bottom:8px;">
      ${WIKI_COMPLETE_CATS.map(c => `
        <button class="btn-xs ${!q && wikiGuideActiveCat === c.id ? "btn-primary" : ""}"
                style="font-size:9.5px; padding:6px 2px; white-space:nowrap;"
                onclick="wikiGuideQuery=''; wikiGuideActiveCat='${c.id}'; if(typeof playSfx==='function') playSfx('tap'); renderCompleteWikiBox();">
          ${c.label}
        </button>
      `).join("")}
    </div>
    <div style="display:flex; flex-direction:column; gap:6px;">
      ${items.length === 0
        ? `<div style="font-size:11.5px; color:var(--muted); text-align:center; padding:12px;">該当する項目が見つかりませんでした。別の言葉で検索してみてください。</div>`
        : items.map((it, idx) => `
            <details ${(q || it.open || idx === 0) ? "open" : ""} style="background:var(--surface-sub); border:1.5px solid var(--border); border-radius:10px; padding:8px 10px;">
              <summary style="font-size:12px; font-weight:900; cursor:pointer; list-style:none;">
                ${it.title}
              </summary>
              <div style="font-size:11.5px; margin-top:7px; padding-top:6px; border-top:1px dashed var(--border);">
                ${it.html}
              </div>
            </details>
          `).join("")}
    </div>
  `;

  // 検索入力中のフォーカス維持
  if (q) {
    const inp = document.getElementById("wiki-complete-search");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  }
}

window.renderCompleteWikiBox = renderCompleteWikiBox;

(function installCompleteWikiHook() {
  if (typeof window.renderWikiView === "function" && !window.renderWikiView._completeWikiHooked) {
    const orig = window.renderWikiView;
    window.renderWikiView = function() {
      const r = orig.apply(this, arguments);
      renderCompleteWikiBox();
      return r;
    };
    window.renderWikiView._completeWikiHooked = true;
  }
  const boot = () => setTimeout(renderCompleteWikiBox, 250);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
