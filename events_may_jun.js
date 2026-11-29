// =========================================================
// 🐚🌹 5月（マリナ主役）＆ 6月（イリス主役）大型特別作戦
//    イベント本体・限定戦術カード12種・重厚長編物語12話・EXボス連動
// =========================================================
(function initMayJunEvents() {
  if (!window.MF_EVENTS_DATA) return;
  window.MF_EVENTS_DATA.SEASONAL_CARDS = window.MF_EVENTS_DATA.SEASONAL_CARDS || [];
  window.MF_EVENTS_DATA.EVENTS = window.MF_EVENTS_DATA.EVENTS || [];

  // ---------- 1. 5月・6月解禁の新戦術カード（全12種） ----------
  const MAY_JUN_CARDS = [
    // --- 2027年5月（蒼海・深淵の灯台） ---
    { releaseDate: "2027-05-01", id: "ev_05_1", rarity: "R",   name: "潮風の精密照準",         type: "buff",   element: "water", cost: 0, icon: "🐚", draw: 1, nextAtkMult: 1.35, summary: "💧0コス1ドロー＋次撃1.35倍", desc: "海風を読み切り標的の弱点へ照準を定める。軽快に次の強撃へ繋ぐ一札。" },
    { releaseDate: "2027-05-01", id: "ev_05_2", rarity: "SR",  name: "蒼海灯台の導き波",       type: "heal",   element: "water", cost: 1, icon: "🌊", healRatio: 0.34, exGain: 24, summary: "💚34%回復＋EX+24%", desc: "深海を照らす灯台の光のごとく、小隊の傷を癒やしながらEXゲージを高める。" },
    { releaseDate: "2027-05-11", id: "ev_05_3", rarity: "SR",  name: "高圧ハーpoon・ブレイク",  type: "break",  element: "water", cost: 1, icon: "🔱", power: 1.65, stagger: 52, guardBreakMult: 2.7, shredTurns: 2, summary: "💥水崩し2.7倍＋防御DOWN", desc: "超高圧の水流銛で重装甲と体勢を一気に貫き、敵の守りを大きく崩す。" },
    { releaseDate: "2027-05-11", id: "ev_05_4", rarity: "SR",  name: "深淵ネオン・スパーク",   type: "attack", element: "volt",  cost: 2, icon: "⚡", power: 2.5, stagger: 32, draw: 1, summary: "⚡雷250%＋大崩し＋1ドロー", desc: "水気を帯びた敵へ高圧雷撃を走らせ、激しい感電とともに手札を補充する。" },
    { releaseDate: "2027-05-21", id: "ev_05_5", rarity: "SSR", name: "【蒼海】深淵貫く人魚の極射", type: "attack", element: "water", cost: 2, icon: "🐋", power: 3.35, stagger: 48, guardBreakMult: 2.5, shredTurns: 3, summary: "👑水335%＋装甲貫通＋防御DOWN", desc: "深海の闇を切り裂く超高圧精密狙撃。いかなる外殻も一撃で穿つ切り札。" },
    { releaseDate: "2027-05-21", id: "ev_05_6", rarity: "SSR", name: "【蒼海】星灯りの蒼海航路", type: "buff", element: "water", cost: 1, icon: "⚓", apGain: 2, draw: 2, shield: 0.9, summary: "👑AP+2 / 2ドロー / 🛡️防壁", desc: "穏やかな航路を拓く灯台の祈り。APと手札を潤沢に供給し防壁まで展開する。" },

    // --- 2027年6月（真紅・双刃の紅蓮） ---
    { releaseDate: "2027-06-01", id: "ev_06_1", rarity: "R",   name: "紅蓮・疾駆の初太刀",     type: "attack", element: "fire",  cost: 0, icon: "🌹", power: 1.25, exGain: 22, draw: 1, summary: "🔥0コス炎125%＋EX22＋1ドロー", desc: "目にも留まらぬ抜刀の一閃。コスト0で連撃の起点とEX加速を両立する。" },
    { releaseDate: "2027-06-01", id: "ev_06_2", rarity: "SR",  name: "真紅の双刃・クロス斬",   type: "attack", element: "fire",  cost: 1, icon: "⚔️", power: 2.15, exGain: 28, stagger: 24, summary: "🔥1コス炎215%＋EX+28%", desc: "左右の双剣が紅蓮の十字を描く高速連撃。低コストで驚異的な手数を誇る。" },
    { releaseDate: "2027-06-11", id: "ev_06_3", rarity: "SR",  name: "炉心炎壁・紅蓮返し",     type: "guard",  element: "fire",  cost: 1, icon: "🛡️", shield: 1.25, counterMult: 2.6, summary: "🛡️大防壁＋🪞炎260%反撃", desc: "敵の猛攻を双剣で受け流し、燃え盛る斬撃で即座に切り返す攻防一体の技。" },
    { releaseDate: "2027-06-11", id: "ev_06_4", rarity: "SR",  name: "緋色の戦意高揚",         type: "buff",   element: "fire",  cost: 1, icon: "🔥", apGain: 1, nextAtkMult: 1.65, exGain: 25, summary: "🔥実質0コス次撃1.65倍＋EX25", desc: "燃える闘志を刃へ宿し、続く一撃の威力とEXゲージを劇的に押し上げる。" },
    { releaseDate: "2027-06-21", id: "ev_06_5", rarity: "SSR", name: "【真紅】暁を裂く紅蓮双舞", type: "attack", element: "fire", cost: 2, icon: "🐦‍🔥", power: 3.45, exGain: 40, nextAtkMult: 1.5, summary: "👑炎345%＋EX+40%＋次撃1.5倍", desc: "極限の速度で放たれる真紅の連続乱舞。圧倒的な火力とEX爆速回収を体現する。" },
    { releaseDate: "2027-06-21", id: "ev_06_6", rarity: "SSR", name: "【真紅】不滅の炎炉オーバードライブ", type: "buff", element: "arc", cost: 1, icon: "☀️", apGain: 2, draw: 2, nextAtkMult: 1.8, summary: "👑AP+2 / 2ドロー / 次撃1.8倍", desc: "大鍛造炉の炎を刃へ宿す究極の加速術。全小隊の連撃を極限まで解き放つ。" }
  ];

  MAY_JUN_CARDS.forEach(card => {
    if (!window.MF_EVENTS_DATA.SEASONAL_CARDS.some(c => c.id === card.id)) {
      window.MF_EVENTS_DATA.SEASONAL_CARDS.push(card);
    }
  });

  // ---------- 2. 5月・6月の大型特別作戦本体 ----------
  const MAY_JUN_EVENTS = [
    // =====================================================
    // 2027年5月：マリナ主役『蒼海の深淵航路』
    // =====================================================
    {
      id: "ev_2027_05",
      monthLabel: "2027年5月・特別作戦",
      icon: "🐚",
      title: "蒼海の深淵航路〜沈んだ灯台と人魚の約束〜",
      subtitle: "水没都市の沖合に眠る百年前の灯台——蒼海の狙撃手が灯す希望の航路",
      start: "2027-05-01",
      end: "2027-05-31",
      currencyName: "蒼海の灯片",
      currencyIcon: "🐚",
      bannerBg: "linear-gradient(135deg, #0d2b4e, #125b78, #167a6f)",
      bonusChars: [
        { id: "marina", bonus: 50 },
        { id: "lily",   bonus: 30 },
        { id: "yuzu",   bonus: 20 },
        { id: "noah",   bonus: 20 }
      ],
      exBosses: ["abyss_kraken", "radiant_kraken", "radiant_zero"],
      phases: [
        { num: 1, unlockDate: "2027-05-01", label: "第1弾（5/1〜）", newCards: ["ev_05_1", "ev_05_2"] },
        { num: 2, unlockDate: "2027-05-11", label: "第2弾（5/11〜）", newCards: ["ev_05_3", "ev_05_4"] },
        { num: 3, unlockDate: "2027-05-21", label: "第3弾（5/21〜）", newCards: ["ev_05_5", "ev_05_6"] }
      ],
      stories: [
        {
          id: "e05_s1", phase: 1, title: "第一話：水平線の向こう、微かなモールス光",
          rewardMedals: 60, rewardGems: 140,
          scenes: [
            { bg: "aqua_city", bgm: "home", speaker: "narrator", text: "五月。水没都市アクア・メトロポリスの外縁に築かれた臨海観測所へ、初夏の潮風が吹き抜けていた。霧が薄れた水平線の先に、百年ぶりに青い海面が顔を覗かせている。" },
            { bg: "aqua_city", speaker: "marina", text: "……見て、隊長。あんな遠くの水平線まで見渡せるようになったよ。おばあちゃんが昔語ってくれた『空と海が溶け合う青』って、本当にあったんだね。" },
            { bg: "aqua_city", speaker: "yuzu", text: "潮の匂いもすごく澄んでるよぉ！水脈の流れも落ち着いてきて、沖合の古い港湾エリアまで船を出せそうな感じだね。" },
            { bg: "aqua_city", speaker: "noah", text: "ところが、静かになったのは表層だけです。昨夜から沖合三キロの海域——半ば水没した『旧第一海上灯台』の頂上から、不規則な光の点滅が観測されています。" },
            { bg: "aqua_city", speaker: "chloe", text: "点滅パターンを解析しました！旧文明の海難信号コードです。『……避難航路の記録、灯台最上階にて保管……霧が晴れたら、どうか受け取ってほしい』と繰り返しています！" },
            { bg: "aqua_city", speaker: "marina", text: "……っ！その灯台、もしかしたら私のおばあちゃんのお父さん——百年前の灯台守が最期まで守っていた場所かもしれない！" },
            { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "noah", text: "しかし問題があります。灯台が自動で予備電源を点灯させた結果、深層海域に潜んでいた発光性の霧獣たちが光へ引き寄せられ、灯台の周囲を取り囲み始めました。" },
            { bg: "aqua_city", speaker: "lily", text: "このままでは、百年前の人々が残した大切な記録ごと灯台が崩されてしまいますね。隊長、海上からの救援・回収作戦へ出撃しましょう！" },
            { bg: "aqua_city", speaker: "marina", text: "隊長、お願い！私を連れていって。おばあちゃんがずっと気に掛けていた灯台の灯りを、今度は私の手で守りたいの！" },
            {
              bg: "aqua_city", speaker: "protagonist", text: "水平線の小さな点滅を真っ直ぐに見つめるマリナ。小型高速艇の抜錨を命じ、沖合の旧灯台へ向かう。",
              choices: [
                { label: "「ああ、行こうマリナ。百年越しの約束、必ず俺たちで受け取りに行こう」", replySpeaker: "marina", reply: "ありがとう、隊長！海の上なら誰にも負けないよ、私に舵を任せて！", bondChar: "marina" },
                { label: "「ユズとノアは海流と水深の監視を頼む。リリィ、甲板の守りを固めてくれ」", replySpeaker: "lily", reply: "承知しました！どれほど荒波が押し寄せても、船と皆さんは私が護り抜きます！", bondChar: "lily" }
              ]
            },
            { bg: "aqua_city", speaker: "narrator", text: "白い波しぶきを上げ、第7クリアラー小隊の高速艇は蒼き霧の残る沖合航路へと滑り出した。" }
          ]
        },
        {
          id: "e05_s2", phase: 1, title: "第二話：ネオンの深海魚と沈没船の墓場",
          rewardMedals: 70, rewardGems: 140,
          scenes: [
            { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "旧海上灯台へ至る航路の途中。海面下に無数の旧輸送船が沈む浅瀬で、青紫色の発光器官を怪しく瞬かせる『ネオン・アングラー』の群れが船底を取り囲んだ。" },
            { bg: "aqua_city", speaker: "yuzu", text: "ひゃっ、船の真下にすごい数の影が集まってるよぉ！発光器官で海流を乱して、船を岩礁へ押し付けようとしてるみたい！" },
            { bg: "aqua_city", speaker: "marina", text: "沈没船の鉄骨が海面すぐ下にあるから、舵を誤ったら船底を裂かれちゃう！……でも大丈夫、潮目のわずかな揺らぎなら私には全部見えるよ。" },
            { bg: "aqua_city", sfx: "roar", fx: "shake", speaker: "narrator", text: "ザバァァン！！ 巨大な水柱を上げて飛び出したネオン・アングラーが、甲板の縁へ鋭い牙を突き立てようと迫る！" },
            { bg: "aqua_city", sfx: "boom", fx: "flash", speaker: "narrator", text: "マリナの放った超高圧の水流弾がアングラーの発光器官を寸分の狂いなく撃ち抜き、怪魚は飛沫を上げて海中へ叩き落とされた。" },
            { bg: "aqua_city", speaker: "melissa", text: "お見事ねマリナ！海面が揺れてるのに、あんな小さな発光器官を一発で撃ち抜くなんて大した腕前じゃない！" },
            { bg: "aqua_city", speaker: "marina", text: "へへ、これでも『蒼海のマーメイド』って呼ばれてるからね！……でも、本当は昔、海に出るのが少し怖かったんだ。" },
            { bg: "aqua_city", speaker: "marina", text: "おばあちゃんから聞いたんだ。大瘴厄の日、灯台守だった曾祖父さんは、最後の避難船が方舟への輸送機へ辿り着くまで、たった一人で灯台の光を守り続けて海へ残ったって。……だから、暗い海の底を見ると胸が締め付けられるの。" },
            { bg: "aqua_city", speaker: "lily", text: "マリナさん……。その方が最期まで灯し続けた光があったからこそ、今こうして貴女がここにいて、皆の未来へ繋がっているのですね。" },
            {
              bg: "aqua_city", speaker: "protagonist", text: "船首で銃を構え直すマリナの隣に立ち、荒れる波の向こうの灯台を指差した。",
              choices: [
                { label: "「もう暗い海じゃない。お前の狙撃と俺たちの力で、あの航路を明るい道に変えよう」", replySpeaker: "marina", reply: "……うん！隊長が隣にいてくれるなら、もう深海だって怖くないよ！", bondChar: "marina" },
                { label: "「メリッサの雷撃で水中の群れを一掃するぞ！一気に灯台の桟橋へ着岸だ！」", replySpeaker: "melissa", reply: "海水は電気をよく通すからね！まとめてシビれさせてあげるわよ！", bondChar: "melissa" }
              ]
            },
            { bg: "aqua_city", speaker: "narrator", text: "群れを退けた高速艇は、ついに波しぶきを浴びてそびえ立つ百年前の『旧第一海上灯台』の石造り桟橋へと接岸した。" }
          ]
        },
        {
          id: "e05_s3", phase: 2, title: "第三話：螺旋階段の記憶と絡みつく触手",
          rewardMedals: 85, rewardGems: 160,
          scenes: [
            { bg: "aqua_city", bgm: "story", speaker: "narrator", text: "潮風と錆の匂いが満ちる旧海上灯台の内部。螺旋階段の壁面には、百年前に避難した市民たちが感謝の言葉や家族の名を刻んだ跡が今も鮮明に残っていた。" },
            { bg: "aqua_city", speaker: "aoi", text: "『灯台の光が見えた時、生き延びられると確信した』『ありがとう、必ずこの海へ戻ってくる』……どれも、必死に生きた人たちの生の言葉ですね。" },
            { bg: "aqua_city", speaker: "marina", text: "……あった。ほら、最上階のレンズ室の扉に、曾祖父さんと同じ紋章のプレートがついてる。ずっと百年ものあいだ、ここで誰かが来るのを待っててくれたんだね……。" },
            { bg: "aqua_city", speaker: "noah", text: "データログの回収を開始します。……素晴らしい、この記録には旧海域の完全な海図だけでなく、海底に沈んだ複数の大気浄化ブイの起動周波数まで保存されています！" },
            { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ドォォォン！！ その時、灯台の基礎を大きく揺るがす激震が走り、割れたガラス窓から無数の蒼黒い巨大触手が室内に雪崩れ込んできた！" },
            { bg: "aqua_city", speaker: "chloe", text: "灯台の海底基礎部分に、超大型の軟体霧獣『アビス・クラーケン』が絡みついています！灯台ごと海の底へ引きずり込むつもりです！" },
            { bg: "aqua_city", speaker: "marina", text: "絶対にさせない！！ 百年前の人たちが命を繋いだこの灯台を、化け物なんかに沈めさせてたまるもんですか！" },
            { bg: "aqua_city", speaker: "yuzu", text: "レンズ室の回転ギアに触手が絡まってるよぉ！あれを断ち切らないと、灯台の光が消えちゃう！" },
            {
              bg: "aqua_city", speaker: "protagonist", text: "軋む螺旋階段と飛び散る飛沫の中、灯台の基礎とレンズ室を守り抜く迎撃を指示する！",
              choices: [
                { label: "「マリナ、ギアに絡む触手の付け根を撃ち抜け！灯台の光を絶やすな！」", replySpeaker: "marina", reply: "任せて隊長！コンマ一ミリの誤差もなく、全部まとめて断ち切ってみせるよ！", bondChar: "marina" },
                { label: "「ノア、データ回収を急げ！リリィとアオイでレンズ室の入口を死守するぞ！」", replySpeaker: "aoi", reply: "了解です！百年前の記録も、この灯台も、一歩も渡しません！", bondChar: "aoi" }
              ]
            },
            { bg: "aqua_city", sfx: "boom", fx: "flash", speaker: "narrator", text: "高圧水弾と連撃が巨大触手を次々と断ち切り、クラーケンは苦悶のうねりを上げて一度深海へと姿を消した。" }
          ]
        },
        {
          id: "e05_s4", phase: 2, title: "第四話：夕凪の灯台室、祖母と交わした約束",
          rewardMedals: 90, rewardGems: 160,
          scenes: [
            { bg: "camp_dusk", bgm: "story", speaker: "narrator", text: "茜色の夕日が海面を黄金色に染める頃。損傷した灯台レンズをコハルとノアが修復する傍ら、マリナはテラスの手すりに肘をつき、古い日誌を大事そうに抱えていた。" },
            { bg: "camp_dusk", speaker: "marina", text: "……ねぇ隊長、日誌の最後のページ、読んでもらえる？ 曾祖父さんが最後に書いた言葉なんだ。" },
            { bg: "camp_dusk", speaker: "narrator", text: "潮風に色褪せた紙面には、震えのない力強い筆致でこう記されていた。『霧に閉ざされた海は暗くとも、いつか子や孫の世代が青い水平線を取り戻す時、この灯りが迷わず帰れる目印となりますように』。" },
            { bg: "camp_dusk", speaker: "marina", text: "小さい頃ね、おばあちゃんに『マリナもいつか、誰かの迷いを照らせる優しい人になるんだよ』って言われてたんだ。私、ただ海が好きで銃を握ってたんだけど……今日ようやく、その言葉の意味が分かった気がする。" },
            { bg: "camp_dusk", speaker: "lily", text: "とても温かなお話ですね、マリナさん。百年前の灯台守の想いは、確かに今貴女の中へ受け継がれていますよ。" },
            { bg: "camp_dusk", speaker: "koharu", text: "みんな、朗報だよ！巨大レンズの回転軸と海底浄化ブイの連動回線、ぜんぶ繋がったよ！あとは主電源を入れれば、この海域ぜんぶが一気に晴れ渡るはず！" },
            { bg: "camp_dusk", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "chloe", text: "ですが待ってください！海底三百メートルの海溝から、先ほど退けたクラーケンとは次元が違う超高密度の融光反応が急浮上してきます！" },
            { bg: "camp_dusk", speaker: "noah", text: "……海底浄化ブイの起動信号を察知した深海の覇者——融光種『深淵ネオン・リヴァイアサン』です！灯台を丸ごと呑み込むほどの巨体です！" },
            {
              bg: "camp_dusk", speaker: "marina", text: "あの化け物を越えれば、この海は本当に百年前の青さを取り戻せるんだね。隊長、灯台最上階からの最終決戦——私に一番前の狙撃座を任せてくれる？",
              choices: [
                { label: "「もちろんだ、マリナ。お前の狙撃で深淵の闇を撃ち抜き、灯台の光を点けよう！」", replySpeaker: "marina", reply: "うんっ！曾祖父さんにも、おばあちゃんにも、最高の蒼海を見せてみせるよ！", bondChar: "marina" },
                { label: "「全員、灯台テラスへ配置につけ！第7小隊の総力で深海の覇者を撃ち沈めるぞ！」", replySpeaker: "lily", reply: "了解です！灯台の灯火、私たちが命を懸けて護り抜きます！", bondChar: "lily" }
              ]
            }
          ]
        },
        {
          id: "e05_s5", phase: 3, title: "第五話：深淵ネオン・リヴァイアサンとの激突",
          rewardMedals: 110, rewardGems: 200,
          scenes: [
            { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "夜空を覆う漆黒の波濤を割り、七色のネオン光を全身に脈打たせた超巨獣『深淵ネオン・リヴァイアサン』が灯台の目前へ聳え立った！" },
            { bg: "aqua_city", speaker: "yuzu", text: "うわぁっ、波の高さが灯台のテラスまで届きそうだよぉ！水脈がぜんぶあいつに吸い上げられてるっ！" },
            { bg: "aqua_city", speaker: "melissa", text: "体表の発光コアがいくつも点滅してるわ！あれが最大出力になる前に、一つずつ潰さないと大津波が来るわよ！" },
            { bg: "aqua_city", speaker: "lily", text: "大波が来ます！皆さん、私の聖壁の内側へ！テラスは絶対に流させません！" },
            { bg: "aqua_city", sfx: "roar", fx: "redflash", speaker: "narrator", text: "ゴォォォォッ！！ リヴァイアサンが巨大な吸盤と発光触手を振り上げ、灯台のレンズ室ごと叩き潰す極大の衝撃波を放った！" },
            { bg: "aqua_city", speaker: "noah", text: "リリィの聖壁が波を受け止めた今の数秒間、リヴァイアサンの中心発光核が完全に露出しています！ですが水飛沫で視界がほぼゼロです！" },
            { bg: "aqua_city", speaker: "marina", text: "——大丈夫、私には見えてるよ！波の音も、潮の匂いも、あいつの核の鼓動も……全部、照準のど真ん中にある！" },
            { bg: "aqua_city", speaker: "marina", text: "コハル、今すぐ灯台の主電源を入れて！百年分の光で、深海の化け物の目を眩ませてやって！" },
            { bg: "aqua_city", sfx: "gift", fx: "flash", speaker: "narrator", text: "パァァァッ！！ 百年ぶりに蘇った海上灯台の巨大レンズが真っ白な閃光を放ち、荒れ狂う夜の海とリヴァイアサンの中心核を白昼のように照らし出した！" },
            {
              bg: "aqua_city", speaker: "protagonist", text: "眩い灯台の光が一本の航路のようにリヴァイアサンの核へ伸びている。勝利を掴む最後の一撃を下す！",
              choices: [
                { label: "「撃ち抜け、マリナ！！ 蒼海を照らす光ごと、深淵の闇を貫け！！」", replySpeaker: "marina", reply: "いくよ隊長！！ 蒼海貫く人魚の極射——これで、この海を解き放つっ！！", bondChar: "marina" },
                { label: "「メリッサの雷撃とユズの激流を重ねろ！！ 全員でリヴァイアサンを沈めるぞ！！」", replySpeaker: "melissa", reply: "任せて！灯台の電力ごと乗せた特大サンダーで焼き切ってあげるわ！！", bondChar: "melissa" }
              ]
            },
            { bg: "danger", sfx: "boom", fx: "flash", speaker: "narrator", text: "灯台の閃光に重なったマリナの極射と仲間たちの総攻撃が中心核を真っ直ぐに貫き、深淵の覇者は眩い光の飛沫となって蒼き海へと還っていった——！" }
          ]
        },
        {
          id: "e05_s6", phase: 3, title: "最終話：星灯りの水平線と新たな船出",
          rewardMedals: 150, rewardGems: 260,
          scenes: [
            { bg: "aqua_city", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "翌朝。海底の浄化ブイが一斉に稼働を始めたことで、アクア・メトロポリスの沖合を覆っていた霧は嘘のように晴れ渡り、どこまでも澄み切ったコバルトブルーの海が広がっていた。" },
            { bg: "aqua_city", speaker: "momo", text: "うわぁ〜っ、海がすっごく青いよぉ！！ キラキラ光ってて、カモメみたいな鳥まで飛んでるねっ！" },
            { bg: "aqua_city", speaker: "aoi", text: "回収した旧海図のおかげで、対岸の未開拓大陸へ続く安全な海上航路も確認できました。方舟都市の皆さんも、港の復興に向けて大喜びしていますよ！" },
            { bg: "aqua_city", speaker: "yuzu", text: "水もすっごく綺麗になったから、今度みんなで浜辺に出て遊ぼうよぉ、マリナちゃん！" },
            { bg: "aqua_city", speaker: "narrator", text: "爽やかな潮風に髪をなびかせながら、マリナはゆっくりと稼働を続ける灯台のレンズを見上げ、柔らかな笑顔を浮かべた。" },
            { bg: "aqua_city", speaker: "marina", text: "……見ててくれたかな、曾祖父さん。おばあちゃん。私、最高の仲間と隊長と一緒に、ちゃんとこの海へ青い空と灯台の光を取り戻したよ。" },
            { bg: "aqua_city", speaker: "marina", text: "ねぇ隊長。この海の向こうには、まだ誰も見たことのない新しい島や大陸がたくさん待ってるんだよね。" },
            { bg: "aqua_city", speaker: "marina", text: "いつかまた大きな船で水平線の先へ旅立つ時は、絶対に私を一番前の見張り台に乗せてね。……貴方の航路は、いつまでも私が照らし続けるから！" },
            {
              bg: "aqua_city", speaker: "protagonist", text: "眩しい朝日に照らされた蒼い海原と、晴れやかに微笑むマリナ。力強く頷いて約束を交わす。",
              choices: [
                { label: "「ああ、約束だマリナ。新しい航路の案内人はお前にしか務まらないよ」", replySpeaker: "marina", reply: "えへへっ、やった！じゃあ次はもっと遠くの水平線まで一緒に行こうね、隊長！", bondChar: "marina" },
                { label: "「灯台の光が絶えないように、みんなでこの綺麗な海を守り続けよう！」", replySpeaker: "lily", reply: "はいっ！蒼海と新緑の大地、どちらも私たちがずっと護っていきます！", bondChar: "lily" }
              ]
            },
            { bg: "aqua_city", speaker: "narrator", text: "百年ぶりに蘇った海上灯台の温かな光は、波静かな水平線の彼方へと、人々が再び海へ漕ぎ出す未来を優しく照らし続けていた。" }
          ]
        }
      ],
      quests: [
        { id: "e05_q1", phase: 1, title: "【初級】沈没船航路の深海怪魚掃討", enCost: 15, enemyId: "neon_angler",    hpMult: 1.0,  atkMult: 1.0,  recPower: 560,  medals: 45 },
        { id: "e05_q2", phase: 2, title: "【上級】灯台基礎を襲う深淵触手戦", enCost: 25, enemyId: "abyss_kraken",   hpMult: 0.9,  atkMult: 0.9,  recPower: 1450, medals: 98 },
        { id: "e05_q3", phase: 3, title: "【極限】深淵ネオン・リヴァイアサン戦", enCost: 30, enemyId: "radiant_kraken", hpMult: 0.92, atkMult: 0.92, recPower: 2350, medals: 190 }
      ],
      shop: [
        { id: "e05_sh1", phase: 1, kind: "card",    cardId: "ev_05_2", name: "【SR】蒼海灯台の導き波",           price: 120, stock: 2 },
        { id: "e05_sh2", phase: 1, kind: "tickets", qty: 5,            name: "🎟️ 戦術パック券 ×5",              price: 100, stock: 3 },
        { id: "e05_sh3", phase: 2, kind: "card",    cardId: "ev_05_3", name: "【SR】高圧ハーpoon・ブレイク",     price: 140, stock: 2 },
        { id: "e05_sh4", phase: 2, kind: "cores",   qty: 12,           name: "💠 元素コア ×12",                 price: 110, stock: 3 },
        { id: "e05_sh5", phase: 3, kind: "card",    cardId: "ev_05_5", name: "【SSR】深淵貫く人魚の極射",        price: 260, stock: 2 },
        { id: "e05_sh6", phase: 3, kind: "title",   titleName: "蒼海航路の灯守", name: "🏅 限定称号『蒼海航路の灯守』", price: 150, stock: 1 }
      ]
    },

    // =====================================================
    // 2027年6月：イリス主役『真紅の双刃、暁を斬る』
    // =====================================================
    {
      id: "ev_2027_06",
      monthLabel: "2027年6月・特別作戦",
      icon: "🌹",
      title: "真紅の双刃、暁を斬る〜灼熱の炉心と紅蓮の誓い〜",
      subtitle: "暴走する旧大鍛造炉と紅蓮の炎帝竜——真紅の双剣乙女が越える己の限界",
      start: "2027-06-01",
      end: "2027-06-30",
      currencyName: "紅蓮の鍛造印",
      currencyIcon: "🌹",
      bannerBg: "linear-gradient(135deg, #5c101e, #9e1b32, #b85318)",
      bonusChars: [
        { id: "iris",    bonus: 50 },
        { id: "marina",  bonus: 30 },
        { id: "lunaria", bonus: 20 },
        { id: "haruto",  bonus: 20 }
      ],
      exBosses: ["radiant_salamander", "spire_seraph", "radiant_zero"],
      phases: [
        { num: 1, unlockDate: "2027-06-01", label: "第1弾（6/1〜）", newCards: ["ev_06_1", "ev_06_2"] },
        { num: 2, unlockDate: "2027-06-11", label: "第2弾（6/11〜）", newCards: ["ev_06_3", "ev_06_4"] },
        { num: 3, unlockDate: "2027-06-21", label: "第3弾（6/21〜）", newCards: ["ev_06_5", "ev_06_6"] }
      ],
      stories: [
        {
          id: "e06_s1", phase: 1, title: "第一話：梅雨空を焦がすカルデラの異変",
          rewardMedals: 60, rewardGems: 140,
          scenes: [
            { bg: "camp_dusk", bgm: "home", speaker: "narrator", text: "六月。しっとりとした初夏の雨がヴェルデ平原を潤す夕暮れ、南方の火山帯イグニス・カルデラの空だけが不気味な深紅に染まっていた。" },
            { bg: "camp_dusk", speaker: "chloe", text: "隊長、カルデラ観測所から緊急報告です！梅雨の大量の雨水が地下の旧大鍛造炉へ流れ込んだ結果、異常な水蒸気爆発と地熱の逆流が起きています！" },
            { bg: "camp_dusk", speaker: "koharu", text: "ええっ！？旧大鍛造炉って、あたしたちの装備に使う高純度アーク合金を精錬してた巨大遺跡だよね！？あれが暴走したらカルデラ全体が大噴火しかねないよ！" },
            { bg: "camp_dusk", speaker: "lunaria", text: "熱気のせいで周辺の火山霧獣まで一斉に暴れ出してるみたいね。……炎の扱いならあたしの出番じゃない！" },
            { bg: "camp_dusk", speaker: "iris", text: "——下がっていろ、ルナリア。熱波の霧を切り裂き、炉心の遮断弁まで最短で駆け抜けられるのは、私以外にいない。" },
            { bg: "camp_dusk", speaker: "narrator", text: "雨音を切り裂くように鋭く言い放ったのは、真紅の双剣を腰に帯びた剣士イリスだった。その表情には、普段以上の苛烈な焦燥が滲んでいた。" },
            { bg: "camp_dusk", speaker: "haruto", text: "おいおいイリス、いつも以上に突っ張ってねぇか？大鍛造炉の奥は足場も悪いし、一人で突っ込んでどうにかなる場所じゃねぇぞ！" },
            { bg: "camp_dusk", speaker: "iris", text: "……遅い歩調に合わせていては、炉心の臨界に間に合わないと言っているのだ。戦場では速さこそが正義。足手まといを抱える余裕はない。" },
            { bg: "camp_dusk", speaker: "aoi", text: "イリスさん、言い過ぎです……！でも、何か理由があるんですよね？カルデラの炉心と聞いてから、ずっと双剣の柄を強く握りしめていましたから。" },
            {
              bg: "camp_dusk", speaker: "protagonist", text: "独りで先陣へ飛び出そうとするイリスの前へ立ち、落ち着いた声で小隊の出撃を告げる。",
　　　　　　　  choices: [
                { label: "「お前の速さがこの作戦の切り札だ。だが孤立は許さない、俺たちも全力で食らいつく」", replySpeaker: "iris", reply: "……フン、言うだけなら誰でもできる。ならば隊長、私の速度に遅れずについてきてみせろ。", bondChar: "iris" },
                { label: "「ルナリアとハルト、イリスの背後を固めろ！全員で旧大鍛造炉の暴走を止めるぞ！」", replySpeaker: "lunaria", reply: "了解よ隊長！あんたに全部いいとこ取りなんかさせないんだから、イリス！", bondChar: "lunaria" }
              ]
            },
            { bg: "camp_dusk", speaker: "narrator", text: "雨雲を焼き焦がす赤熱の空へ向かい、第7クリアラー小隊は灼熱のカルデラへと急行した。" }
          ]
        },
        {
          id: "e06_s2", phase: 1, title: "第二話：灼熱回廊と折れた一振りの記憶",
          rewardMedals: 70, rewardGems: 140,
          scenes: [
            { bg: "caldera", bgm: "tension", speaker: "narrator", text: "旧大鍛造炉の入口へ続く溶岩回廊。吹き上がる高熱の水蒸気の中から、真っ赤な岩殻を纏った『ラーヴァ・ゴーレム』の群れが轟音とともに進路を塞いだ。" },
            { bg: "caldera", speaker: "iris", text: "邪魔だ、岩塊ども！真紅の双刃の錆にしてくれる！！" },
            { bg: "caldera", sfx: "boom", fx: "flash", speaker: "narrator", text: "イリスが紅蓮の残像を残して瞬時に三体のゴーレムを切り伏せる。だが、そのあまりの速さに隊列が伸びきった瞬間、死角の溶岩池から四体目の巨腕がイリスの側面へ振り下ろされた！" },
            { bg: "caldera", sfx: "roar", fx: "shake", speaker: "haruto", text: "危ねぇッ、イリス！！ ガァッ……くそっ、重てぇ拳だな！！" },
            { bg: "caldera", speaker: "narrator", text: "飛び込んだハルトが大槌で巨腕を受け止め、すかさずマリナの水弾がゴーレムの関節を冷やし固めた。" },
            { bg: "caldera", speaker: "marina", text: "イリス、大丈夫！？どんなに速くても、四方から溶岩が噴き出す場所じゃ一人じゃ死角をカバーしきれないよ！" },
            { bg: "caldera", speaker: "iris", text: "……っ、なぜ庇った。今の私なら、あと半歩踏み込めば自力で斬り伏せられたはずだ……！" },
            { bg: "caldera", speaker: "lunaria", text: "あんた、本当に頑固ね！もし今のを無理に斬りに行っていたら、溶岩の返り血で剣ごと焼かれてたわよ！" },
            { bg: "caldera", speaker: "narrator", text: "ルナリアの言葉に、イリスの視線がふと自身の左手の剣へ落ちた。かつて方舟の精鋭選抜試験に挑んだ日、焦って単独で突入し、仲間と呼吸を合わせられなかったせいで愛用の双剣の一振りをへし折られ、実戦部隊から外された苦い記憶が蘇ったのだ。" },
            { bg: "caldera", speaker: "iris", text: "……かつて、私は『誰にも頼らぬ絶対の速さ』さえ手に入れれば、二度と剣を折ることも、誰かに失望されることもないと思っていた。だから、どんな強敵も一人で斬り伏せねばならないと……。" },
            {
              bg: "caldera", speaker: "protagonist", text: "灼熱の回廊で初めて弱音をこぼしたイリスへ、揺るぎない言葉を届ける。",
              choices: [
                { label: "「誰かに背中を預けられるからこそ、お前の双剣は迷わず最速の一閃を放てるんだ」", replySpeaker: "iris", reply: "……っ。背後の守りを他人に委ねてこそ、最速に届く……か。面白い理屈だな、隊長。", bondChar: "iris" },
                { label: "「ハルトもマリナも、お前の強さを認めてるから飛び込んだんだ。次からは合図を出せ」", replySpeaker: "haruto", reply: "そうだぜイリス！お前が前を斬り拓くなら、後ろの岩塊は俺が全部引き受けてやるよ！", bondChar: "haruto" }
              ]
            },
            { bg: "caldera", speaker: "narrator", text: "イリスは静かに双剣を納め直し、小さく息を吐いた。その瞳から焦りの棘が消え、研ぎ澄まされた静かな闘志が宿り始めていた。" }
          ]
        },
        {
          id: "e06_s3", phase: 2, title: "第三話：大鍛造炉の心臓部と溶岩の主",
          rewardMedals: 85, rewardGems: 160,
          scenes: [
            { bg: "caldera", bgm: "tension", speaker: "narrator", text: "旧大鍛造炉の中枢区画。見上げるほど巨大な溶鉱炉の周囲を鉄の足場が取り巻き、暴走した熱風の中で『マグマ・サラマンダー』が遮断弁のある制御塔に陣取っていた。" },
            { bg: "caldera", speaker: "koharu", text: "制御塔の緊急冷却弁が見えたよ！でも、あのサラマンダーが熱源パイプから直接エネルギーを吸い上げてるせいで、炉心の圧力がどんどん上がってるっ！" },
            { bg: "caldera", speaker: "marina", text: "私の水弾でパイプを冷やそうにも、あの炎竜をどかさないと近づけないね。どう攻める、イリス？" },
            { bg: "caldera", speaker: "iris", text: "……一つ、作戦がある。私が最速で炎竜の視線を引き付け、首元の逆鱗へ斬り込む。だがその瞬間、奴は必ず周囲一帯へ炎の薙ぎ払いを放つはずだ。" },
            { bg: "caldera", speaker: "iris", text: "ルナリア、ハルト、マリナ——私が合図を送ったら、その薙ぎ払いを止めて私の退路と追撃の隙を作ってくれるか？" },
            { bg: "caldera", speaker: "lunaria", text: "ふふっ、ようやく素直に頼ってきたじゃない！望むところよ、あたしの炎で奴の炎を相殺してあげるわ！" },
            { bg: "caldera", speaker: "haruto", text: "おうさ！合図一つで最高の足場を作ってやるぜ！" },
            { bg: "caldera", sfx: "roar", fx: "shake", speaker: "narrator", text: "グォォォォッ！！ 侵入者を察知したマグマ・サラマンダーが溶鉱炉の縁を叩き割り、灼熱のブレスを放って襲い掛かってきた！" },
            {
              bg: "caldera", speaker: "protagonist", text: "イリスが初めて仲間と呼吸を合わせる連撃戦だ！完璧なタイミングで号令を下す！",
              choices: [
                { label: "「今だ、イリス！お前が斬り込み、ルナリアとマリナで一気に畳み掛けろ！」", replySpeaker: "iris", reply: "応ッ！！ 見ていろ隊長——仲間と共に振るう真紅の双刃、その真価を今ここに示す！！", bondChar: "iris" },
                { label: "「ハルト、正面の衝撃を受け止めろ！全員で制御塔の道をこじ開けるぞ！」", replySpeaker: "haruto", reply: "任せな隊長！！ イリスの速さに負けない一撃、叩き込んでやるぜ！！", bondChar: "haruto" }
              ]
            },
            { bg: "caldera", sfx: "boom", fx: "flash", speaker: "narrator", text: "迷いのない連撃が見事に噛み合い、マグマ・サラマンダーを溶鉱炉の縁から撃退。小隊はついに緊急冷却弁のある制御塔へ到達した。" }
          ]
        },
        {
          id: "e06_s4", phase: 2, title: "第四話：炎炉の鍛冶場、再び鍛えられる誓い",
          rewardMedals: 90, rewardGems: 160,
          scenes: [
            { bg: "camp_night", bgm: "story", speaker: "narrator", text: "緊急冷却弁の一次開放を終え、炉心外縁の仮設拠点で小休止を取る夜。イリスは一人、炉の残り火に照らされながら双剣の刃文を静かに研いでいた。" },
            { bg: "camp_night", speaker: "iris", text: "……隊長か。まだ起きていたのか。先ほどの戦場での連携……正直、驚いたよ。" },
            { bg: "camp_night", speaker: "iris", text: "一人で無我夢中に剣を振っていた時よりも、はるかに視界が広かった。背後をハルトやマリナが護ってくれていると確信できた瞬間、私の双剣はこれまで一度も届かなかった速度へ踏み込めたのだ。" },
            { bg: "camp_night", speaker: "koharu", text: "あ、イリスちゃん！さっき炉心の脇で見つけた最高純度のアーク炎鉱石を使って、イリスちゃんの双剣の柄を補強しておいたよ！これならどれだけ全力で振っても絶対に折れないはず！" },
            { bg: "camp_night", speaker: "iris", text: "……コハル、いつの間に。礼を言う。これならば、もう二度と私の刃が折れることはないな。" },
            { bg: "camp_night", speaker: "lunaria", text: "ふふ、いい顔になったじゃない。あんたと組めば、第7小隊の炎は誰にも止められないわね。" },
            { bg: "camp_night", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "chloe", text: "隊長、最大級の警報です！！ 大鍛造炉の最深部——溶岩溜まりの底で眠っていた炉心そのものの瘴気結晶が、冷却水との急激な反応で融光覚醒しました！" },
            { bg: "camp_night", speaker: "chloe", text: "観測データ上、かつてない高熱を放つ融光大ボス『紅蓮業火の炎帝竜』が、炉心ドームを突き破って地上へ這い上がろうとしています！" },
            {
              bg: "camp_night", speaker: "iris", text: "……なるほど、これ以上ないほどの試練だな。隊長、鍛え直した私の双剣と、この小隊の絆——紅蓮の炎帝竜に叩きつけて決着をつけよう！",
              choices: [
                { label: "「ああ、行こうイリス！お前の真紅の双舞で、カルデラの暁を切り拓くぞ！」", replySpeaker: "iris", reply: "承知した、隊長。貴方が指揮を執る限り、私の刃に斬れぬ災厄など存在しない！", bondChar: "iris" },
                { label: "「総員出撃準備！炎帝竜を炉心ドームで完全に食い止めるぞ！」", replySpeaker: "lunaria", reply: "上等よ！炎の王様だろうが、あたしたち第7小隊の団結で焼き伏せてやるわ！", bondChar: "lunaria" }
              ]
            }
          ]
        },
        {
          id: "e06_s5", phase: 3, title: "第五話：紅蓮業火の炎帝竜、極限の双舞",
          rewardMedals: 110, rewardGems: 200,
          scenes: [
            { bg: "caldera", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "夜明け前の大鍛造炉ドーム。溶けた鉄の川から立ち上がったのは、太陽のごとき白熱の鱗と六本の炎角を戴く融光種『紅蓮業火の炎帝竜』だった！" },
            { bg: "caldera", speaker: "haruto", text: "うおぉっ、立ってるだけで息が焼けるみてぇな熱気だ！こいつが外に出たら、せっかく春に作った白百合の開拓村まで灰になっちまうぞ！" },
            { bg: "caldera", speaker: "marina", text: "私の水弾で外殻の熱を少しでも削ぐよ！イリス、熱風が途切れる一瞬を見逃さないで！" },
            { bg: "caldera", speaker: "aoi", text: "全員の呼吸を合わせましょう！イリスさんが最速で懐へ入れるよう、私たちが炎の雨をすべて受け止めます！" },
            { bg: "caldera", sfx: "roar", fx: "redflash", speaker: "narrator", text: "ギィィィィッ！！ 炎帝竜が炉心の全エネルギーを吸い上げ、ドーム全体を融解させる終末の業火を口元へ凝縮させた！" },
            { bg: "caldera", speaker: "lunaria", text: "来ます、隊長！あの業火が放たれる前に、炎角の核を真っ二つに断ち切るしかないわ！" },
            { bg: "caldera", speaker: "iris", text: "——見えたぞ、業火の継ぎ目。ルナリア、私の刃へあんたの炎を重ねろ！マリナ、足元の蒸気を弾き飛ばせ！" },
            { bg: "caldera", sfx: "gift", fx: "flash", speaker: "narrator", text: "マリナの激流が熱波を割り、ルナリアの炎とコハルの補強を受けた真紅の双剣が眩い暁色の光を纏う。仲間の想いをすべて乗せたイリスの姿が、閃光となって炎帝竜の懐へ一直線に駆け上がった！" },
            { bg: "caldera", speaker: "iris", text: "かつて一人で振り回していた刃は、もうここにはない！これが、第7小隊の絆を宿した最速の一閃——『暁を裂く紅蓮双舞』！！" },
            {
              bg: "caldera", speaker: "protagonist", text: "真紅の軌道が炎帝竜の炎角を捉えた。全員の想いを一つに乗せ、決着の号令を叫ぶ！",
              choices: [
                { label: "「斬り伏せろ、イリス！！ 炎帝竜ごと、カルデラの闇を両断しろ！！」", replySpeaker: "iris", reply: "応ッ！！ 暁よ、来たれ——我が双刃で、この星の夜明けを切り拓く！！", bondChar: "iris" },
                { label: "「全員、イリスの軌跡に続け！！ 総攻撃で炎炉の暴走を止めるぞ！！」", replySpeaker: "aoi", reply: "はいっ！！ 第7小隊、最後の総力一斉攻撃、参ります！！", bondChar: "aoi" }
              ]
            },
            { bg: "danger", sfx: "boom", fx: "flash", speaker: "narrator", text: "暁色の十文字斬撃が紅蓮の炎帝竜の中心核を鮮やかに両断し、暴走していた大鍛造炉の業火は静かな朝霧の中へと鎮まっていった——！" }
          ]
        },
        {
          id: "e06_s6", phase: 3, title: "最終話：雨上がりの暁空と真紅の誓い",
          rewardMedals: 150, rewardGems: 260,
          scenes: [
            { bg: "verde_morning", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "戦いの翌朝。梅雨空がすっかり晴れ渡ったカルデラ外周の丘に、澄み切った初夏の朝日と大きな虹が架かっていた。暴走を止めた旧大鍛造炉は安定を取り戻し、開拓のための健全な熱源として蘇ったのだ。" },
            { bg: "verde_morning", speaker: "koharu", text: "やったね、みんな！大鍛造炉の制御が完全に安定したから、これからはもっと丈夫で安全な建材や道具を地上の村へ届けられるよ！" },
            { bg: "verde_morning", speaker: "haruto", text: "いやぁ、それにしても最後のイリスの双舞、めちゃくちゃカッコよかったぜ！俺も負けずに鍛え直さねぇとな！" },
            { bg: "verde_morning", speaker: "marina", text: "ふふ、イリスもようやくみんなと一緒に笑ってくれるようになったね。" },
            { bg: "verde_morning", speaker: "narrator", text: "仲間たちの賑やかな声を聞きながら、丘の縁で朝日に双剣を翳していたイリスが、わずかに頬を緩めて隊長の方へ振り返った。" },
            { bg: "verde_morning", speaker: "iris", text: "……フッ、完敗だな、隊長。独りで誰よりも速くなればいいと思っていた私が、仲間と呼吸を合わせた瞬間に初めて本当の極地へ辿り着くとはな。" },
            { bg: "verde_morning", speaker: "iris", text: "だが、悪くない気分だ。背中を預けられる仲間がいて、その先で私の剣を導いてくれる指揮官がいる——これ以上の戦場など、世界のどこにもない。" },
            { bg: "verde_morning", speaker: "iris", text: "隊長。これから先、どれほど険しい未踏の地平が待ち受けていようとも、最初の道を斬り拓く役目は私が引き受けよう。……この真紅の双刃、永遠に貴方の隣へ捧げる。" },
            {
              bg: "verde_morning", speaker: "protagonist", text: "雨上がりの澄んだ暁空の下、誇り高く微笑むイリスへ力強く頷いた。",
              choices: [
                { label: "「ああ、頼りにしてるぞイリス。これからも俺たちの先陣を切り拓いてくれ」", replySpeaker: "iris", reply: "……任せておけ、隊長。どんな闇も、私と貴方の連携で一閃のもとに斬り捨ててみせよう。", bondChar: "iris" },
                { label: "「冬から初夏まで、全員でたくさんの季節を越えてきたな。これからも一緒に進もう！」", replySpeaker: "aoi", reply: "はいっ！仲間と歩む日々は、これからますます輝いていきますね、隊長！", bondChar: "aoi" }
              ]
            },
            { bg: "verde_morning", speaker: "narrator", text: "白銀の冬から新緑の春、蒼き海を経て、真紅の初夏へ——季節を越えて深まり続ける第7クリアラー小隊の絆は、果てしない未来の空へと力強く伸びていくのだった。" }
          ]
        }
      ],
      quests: [
        { id: "e06_q1", phase: 1, title: "【初級】灼熱回廊の溶岩ゴーレム掃討", enCost: 15, enemyId: "lava_golem",         hpMult: 1.0,  atkMult: 1.0,  recPower: 600,  medals: 48 },
        { id: "e06_q2", phase: 2, title: "【上級】制御塔を阻む溶岩竜迎撃戦",     enCost: 25, enemyId: "magma_salamander",   hpMult: 0.9,  atkMult: 0.9,  recPower: 1500, medals: 100 },
        { id: "e06_q3", phase: 3, title: "【極限】紅蓮業火の炎帝竜・決戦",       enCost: 30, enemyId: "radiant_salamander", hpMult: 0.92, atkMult: 0.92, recPower: 2450, medals: 195 }
      ],
      shop: [
        { id: "e06_sh1", phase: 1, kind: "card",    cardId: "ev_06_2", name: "【SR】真紅の双刃・クロス斬",       price: 120, stock: 2 },
        { id: "e06_sh2", phase: 1, kind: "tickets", qty: 5,            name: "🎟️ 戦術パック券 ×5",              price: 100, stock: 3 },
        { id: "e06_sh3", phase: 2, kind: "card",    cardId: "ev_06_3", name: "【SR】炉心炎壁・紅蓮返し",         price: 140, stock: 2 },
        { id: "e06_sh4", phase: 2, kind: "books",   qty: 55,           name: "📘 作戦記録 ×55",                 price: 95,  stock: 3 },
        { id: "e06_sh5", phase: 3, kind: "card",    cardId: "ev_06_5", name: "【SSR】暁を裂く紅蓮双舞",          price: 260, stock: 2 },
        { id: "e06_sh6", phase: 3, kind: "title",   titleName: "暁を斬る紅蓮の双刃", name: "🏅 限定称号『暁を斬る紅蓮の双刃』", price: 150, stock: 1 }
      ]
    }
  ];

  MAY_JUN_EVENTS.forEach(ev => {
    const idx = window.MF_EVENTS_DATA.EVENTS.findIndex(e => e.id === ev.id);
    if (idx >= 0) window.MF_EVENTS_DATA.EVENTS[idx] = ev;
    else window.MF_EVENTS_DATA.EVENTS.push(ev);
  });

  if (typeof syncEventUnlockedCards === "function") syncEventUnlockedCards();
  if (typeof renderHomeEventBanner === "function") renderHomeEventBanner();
})();
