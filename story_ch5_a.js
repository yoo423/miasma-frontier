window.MF_STORY_CH5_A = [
  {
    id: "ch5_ep1", chapter: "第一話", title: "深淵に沈むネオンの海", subtitle: "第五開拓領域・アクア・メトロポリス潜入",
    reqClear: "ch4_ep20", battleEnemyId: null, reward: { gems: 340, credits: 28000, books: 48, cores: 10 },
    scenes: [
      { bg: "aqua_city", bgm: "story", speaker: "narrator", text: "カルデラの灼熱を越えた第7小隊の眼下に広がっていたのは、水没した旧文明の巨大首都『アクア・メトロポリス』だった。" },
      { bg: "aqua_city", speaker: "narrator", text: "百年前の大崩壊で海面下へ沈んだはずの摩天楼には、今もなお淡い青と紫のネオン光がゆらめき、深海の潮騒と溶け合っていた。" },
      { bg: "aqua_city", speaker: "momo", text: "うわぁ〜っ、海の中に街があるよ隊長！お魚さんが光る看板の間を泳いでるーっ！" },
      { bg: "aqua_city", speaker: "yuzu", text: "水圧は強いけど、あたしの水脈感覚だとここ、すごく流れが澄んでるよぉ。……でも、海の底のほうに重くて冷たい気配も混ざってるかも。" },
      { bg: "aqua_city", speaker: "chloe", text: "クロウさんが持ち帰った建造計画書の解析によると、この水没都市の最深部『中央データ塔』に、方舟都市リベルタと天蓋の塔を再接続する起動キーが保管されています。" },
      { bg: "aqua_city", speaker: "ran", text: "中央議会の強硬派が先に起動キーを奪えば、方舟を強制降下させて『アーク・スパイア』へ無理やり繋ぎ止めようとするでしょう。" },
      { bg: "aqua_city", speaker: "valeria", text: "そうなれば、地上の生態系も私たちの戦線も、議会の思惑通りに弄ばれてしまいますわ。一刻も早く起動キーを確保しなければなりません。" },
      { bg: "aqua_city", speaker: "haruto", text: "よし、水圧耐性スーツと潜水ギアの最終チェック完了だ！いつ水没回廊へ飛び込んでも大丈夫ぜ！" },
      {
        bg: "aqua_city", speaker: "aoi", text: "水没都市への第一歩ですね、隊長。まずはどのルートから中央データ塔を目指しましょうか？",
        choices: [
          { label: "「ネオン大通りを進み、都市の防衛網を突破しながら中央塔へ迫る」", replySpeaker: "lunaria", reply: "派手でわかりやすいじゃない！邪魔な深海霧獣は全部ぶっ飛ばして進むわよ！", bondChar: "lunaria" },
          { label: "「水没した地下運河から静かに潜入し、奇襲で起動キーを狙う」", replySpeaker: "leila", reply: "……合理的です。水中の死角を活かせば、敵の迎撃網を最小限に抑えられます。", bondChar: "leila" }
        ]
      },
      { bg: "aqua_city", sfx: "roar", fx: "shake", speaker: "narrator", text: "ネオンの街灯が明滅する先、水底の暗がりから巨大な触手がうねりを上げて立ち昇った。" }
    ]
  },
  {
    id: "ch5_ep2", chapter: "第二話", title: "ネオン街を揺らす深海触手", subtitle: "第一水没区画・深海触手アビス・テンタクル戦",
    reqClear: "ch5_ep1", battleEnemyId: "abyss_tentacle", reward: { gems: 360, credits: 30000, books: 50, cores: 10 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "水没ビルの隙間からヌルリと伸び出した巨大な触手群が、小隊の進路を塞ぐように叩きつけられた。" },
      { bg: "aqua_city", speaker: "yuzu", text: "わっ、深海の霧獣だ！触手の先端にミアズマ結晶がびっしり付いてるよ！" },
      { bg: "aqua_city", speaker: "chloe", text: "個体識別完了——『深海触手・アビス・テンタクル』！結晶化した吸盤が装甲代わりになっています、そこを砕けば動きが鈍るはずです！" },
      { bg: "aqua_city", speaker: "mikoto", text: "水中の相手とはいえ、雷や氷で動きを封じれば隙が生まれますわ。冷静に連携を合わせましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "水没都市の初戦！深海触手を打ち払い、前へ進むぞ！" }
    ]
  },
  {
    id: "ch5_ep3", chapter: "第三話", title: "沈んだ繁華街の記憶", subtitle: "ネオン回廊・旧文明の記録端末",
    reqClear: "ch5_ep2", battleEnemyId: null, reward: { gems: 340, credits: 29000, books: 48, cores: 10 },
    scenes: [
      { bg: "aqua_city", bgm: "story", speaker: "narrator", text: "触手を退けた小隊は、ガラスのアーケードが残る旧繁華街へ出た。水中で揺らめくホログラム看板が、かつてここに多くの人々が暮らしていた証を映し出している。" },
      { bg: "aqua_city", speaker: "belle", text: "不思議な場所ですわ……海の底なのに、どこか懐かしい温もりが漂っていますの。" },
      { bg: "aqua_city", speaker: "fiona", text: "昔はここで音楽が流れたり、おいしいお菓子が売られたりしていたんでしょうね♪ いつか地上にも、こんな賑やかな街を戻したいです。" },
      { bg: "aqua_city", speaker: "chloe", text: "あっ、隊長！アーケードの奥にある公共端末がまだ微弱な電力を保っています。ログを読み込んでみますね……！" },
      { bg: "aqua_city", bgm: "tension", sfx: "comm", speaker: "chloe", text: "……これは。百年前の『大崩壊』が起きた日の緊急記録です。方舟都市リベルタは、最初から避難船として作られたわけじゃなかった……！" },
      { bg: "aqua_city", speaker: "ran", text: "どういう意味ですか、クロエさん？" },
      { bg: "aqua_city", speaker: "chloe", text: "『天蓋の塔アーク・スパイア』は本来、地上のミアズマを浄化し、星全体の環境を安定させるための巨大な制御装置でした。けれど、災厄『ゼロ』の暴走を受けて塔の最上部が切り離され、それが方舟になったんです。" },
      { bg: "aqua_city", speaker: "aoi", text: "つまり、私たちが守ってきた方舟は、塔から切り離された『かけら』で、地上の塔と再び繋がることで本来の浄化機能が戻る……！" },
      {
        bg: "aqua_city", speaker: "valeria", text: "けれど、ノクスや議会の強硬派が望むのは、浄化ではなく『ゼロ』の力を使った支配ですわ。隊長、私たちの進むべき道は揺るぎませんわね？",
        choices: [
          { label: "「起動キーを俺たちが先に手に入れ、世界を正しい姿へ導く」", replySpeaker: "valeria", reply: "その覚悟、確かに受け止めましたわ！どんな深淵でも、あなたと一緒なら恐れません！", bondChar: "valeria" },
          { label: "「方舟の市民も、地上の命も、両方とも絶対に守り抜く」", replySpeaker: "aoi", reply: "はいっ！私たち第7クリアラー小隊が、必ず両方とも救ってみせます！", bondChar: "aoi" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep4", chapter: "第四話", title: "潮汐ゲートの守護者", subtitle: "水門制御区画・重装甲触手迎撃戦",
    reqClear: "ch5_ep3", battleEnemyId: "abyss_tentacle", reward: { gems: 380, credits: 32000, books: 52, cores: 11 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "narrator", text: "中央データ塔へ続く巨大な潮汐水門。赤く点滅するロック機構へ絡みつくように、高水圧に耐える分厚い外殻を纏った深海触手が蠢いていた。" },
      { bg: "aqua_city", speaker: "haruto", text: "おいおい、水門の動力ケーブルまで吸い尽くす気かよ！あいつを剥がさねぇとゲートが開かねぇ！" },
      { bg: "aqua_city", speaker: "koharu", text: "機械をいじめる奴は許さないよ！あたしの重槌で結晶吸盤ごとぶっ叩いてやるっ！" },
      { bg: "aqua_city", speaker: "rikka", text: "水圧で足場が不安定です。私の氷壁を盾にして踏み込んでください！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "潮汐水門を解放する！総員、攻撃開始！" }
    ]
  },
  {
    id: "ch5_ep5", chapter: "第五話", title: "水底のエアポケットと夜更けの語らい", subtitle: "旧地下鉄シェルター・小隊の息抜き",
    reqClear: "ch5_ep4", battleEnemyId: null, reward: { gems: 340, credits: 30000, books: 50, cores: 10 },
    scenes: [
      { bg: "camp_night", bgm: "home", speaker: "narrator", text: "潮汐水門を抜けた先、隔壁が完全に密閉された旧地下鉄のシェルターで、小隊は酸素供給装置を稼働させてひと息ついていた。" },
      { bg: "camp_night", speaker: "kaede", text: "ふぅ〜、みんなお疲れさま！深海潜入の合間に、温かいハーブティーと特製ホットサンドをどうぞ！" },
      { bg: "camp_night", speaker: "sylphy", text: "おっ、助かるぜ料理長。それにしても、海の中にこんなデカい街が丸ごと沈んでるなんてな。俺の風も、ここでは水の流れと混ざり合って不思議と澄んでるぜ。" },
      { bg: "camp_night", speaker: "momo", text: "シルフィ、さっきすごく格好よく水流ごと切り裂いてたね！あたしも負けてられないや！" },
      { bg: "camp_night", speaker: "sylphy", text: "へへっ、当たり前だろ！俺は第7小隊の疾風だからな。どんな深海でも先頭は譲らねぇよ！" },
      { bg: "camp_night", speaker: "mint", text: "……でも、さっきから壁の向こうで、金属の靴音みたいな響きがかすかに聞こえてる。霧獣だけじゃないかもしれない。" },
      { bg: "camp_night", speaker: "crow", text: "ほう、さすがの勘だなミント。どうやら俺たち以外にも、この水没都市へ潜り込んできた連中がいるらしいぜ。" },
      {
        bg: "camp_night", speaker: "protagonist", text: "中央データ塔まではあと少しだ。張り詰めた空気の中、隊員たちに声を掛けておこう。",
        choices: [
          { label: "「シルフィ、ここまでよく先陣を切ってくれた。この先も頼むぞ」", replySpeaker: "sylphy", reply: "おうさ隊長！どこまでもついていくぜ！", bondChar: "sylphy" },
          { label: "「ミント、いつも繊細な気配を拾ってくれて助かる。無理はするなよ」", replySpeaker: "mint", reply: "……うん。水の中でも、みんなの気配はちゃんと感じてるよ。大丈夫。", bondChar: "mint" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep6", chapter: "第六話", title: "発光クラゲの群舞と罠", subtitle: "海底植物園・浮遊霧獣群迎撃",
    reqClear: "ch5_ep5", battleEnemyId: "abyss_tentacle", reward: { gems: 380, credits: 33000, books: 54, cores: 11 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "天井が崩落して海底の光を直接取り込む旧植物園。幻想的な発光の裏で、麻痺性の瘴気を撒き散らす深海触手が四方から音もなく迫っていた。" },
      { bg: "aqua_city", speaker: "belle", text: "水晶玉が激しく曇っていますわ……！あの淡い光の粒子、吸うと神経が痺れるミアズマ胞子ですの！" },
      { bg: "aqua_city", speaker: "fiona", text: "防護マスクの密閉を確認してください！解毒と回復の体制は整っています、一気に押し切りましょう！" },
      { bg: "aqua_city", speaker: "lunaria", text: "ジメジメした胞子ごとき、あたしの炎で蒸発させてやるわ！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "幻想の罠を打ち破れ！迎撃開始！" }
    ]
  },
  {
    id: "ch5_ep7", chapter: "第七話", title: "議会の刺客とランの信念", subtitle: "水没広場・方舟中央議会の武装部隊と対峙",
    reqClear: "ch5_ep6", battleEnemyId: null, reward: { gems: 360, credits: 32000, books: 52, cores: 11 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "narrator", text: "中央データ塔を望む水没広場へ出た瞬間、上空の降下ポッドから黒い武装スーツを纏った一団が着地し、小隊の正面を塞いだ。" },
      { bg: "aqua_city", speaker: "ran", text: "……っ！あの紋章は、方舟中央議会の直属特殊部隊『イージス・ハンド』です！起動キーを先取りする気です！" },
      { bg: "aqua_city", sfx: "comm", speaker: "narrator", text: "『止まれ、第7小隊！議会最高決議により、お前たちの行動は凍結された。直ちに引き返し、アクア・メトロポリスの管轄を我らへ引き渡せ！』" },
      { bg: "aqua_city", speaker: "crow", text: "フッ、議会の連中も本腰を入れてきやがったな。だが、ノクスの裏取引を握り潰すための口封じに付き合う気はねぇぜ。" },
      { bg: "aqua_city", speaker: "aoi", text: "同じ方舟の人間なのに、なぜ私たちを邪魔するんですか……！？このままではノクスの思う壺なのに！" },
      { bg: "aqua_city", speaker: "ran", text: "彼らの一部上層部は『限られた選民の延命』を優先するあまり、未来の可能性を捨ててしまったのです。……ですが、現場の兵士たちは真実を知らされていないだけ。" },
      { bg: "aqua_city", speaker: "ran", text: "隊長、私に先陣を任せていただけますか？警備隊長として、誤った命令に従う者たちの目を覚まさせます！" },
      {
        bg: "aqua_city", speaker: "valeria", text: "同時に広場の外縁から深海霧獣の反応も近づいていますわ。隊長、突破の指揮をお願いします！",
        choices: [
          { label: "「ランの覚悟に任せる。傷つけすぎず、確実に包囲網を突破しよう」", replySpeaker: "ran", reply: "了解しました、隊長！必ず道を切り開きます！", bondChar: "ran" },
          { label: "「全員で連携し、中央データ塔への門を正面からこじ開けるぞ！」", replySpeaker: "crow", reply: "それが一番スカッとするやり方だぜ、隊長！", bondChar: "crow" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep8", chapter: "第八話", title: "深淵の門を巡る攻防", subtitle: "データ塔前広場・混戦突破戦",
    reqClear: "ch5_ep7", battleEnemyId: "abyss_tentacle", reward: { gems: 400, credits: 35000, books: 56, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "boom", fx: "shake", speaker: "narrator", text: "議会部隊の足止めと深海霧獣の乱入が重なり、水没広場は激しい混戦と化した。" },
      { bg: "aqua_city", speaker: "celestia", text: "議会部隊の威嚇射撃は私が軌道ごと逸らします。皆さんは広場へ雪崩れ込んできた触手群に集中してください！" },
      { bg: "aqua_city", speaker: "ran", text: "イージス・ハンドの諸君、後ろを見ろ！霧獣が迫っているぞ！今は仲間同士で争っている場合ではない！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "広場を制圧し、中央データ塔へ突入する！" }
    ]
  },
  {
    id: "ch5_ep9", chapter: "第九話", title: "起動キーの封印と深海の王", subtitle: "中央データ塔ロビー・『アビス・クラーケン』の気配",
    reqClear: "ch5_ep8", battleEnemyId: null, reward: { gems: 360, credits: 34000, books: 55, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "story", speaker: "narrator", text: "混乱の広場を突破し、中央データ塔の吹き抜けロビーへ入った第7小隊。中央の台座では、蒼白く輝く八面体の『起動キー』が幾重もの光の鎖に封じられていた。" },
      { bg: "aqua_city", speaker: "chloe", text: "起動キーを確認しました！……でも、旧文明の緊急ロックが掛かっています。封印を解くには、塔の周囲に配置された三つの『深海安定炉』をすべて再稼働させる必要があります！" },
      { bg: "aqua_city", speaker: "haruto", text: "三つの安定炉か！どいつもこいつも百年分の水圧に耐えてる頑丈な代物だろうが、直して動かすのはオレたちの十八番だぜ！" },
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ズズズズ……ッ！！ ロビーの床全体が激しく震え、巨大な耐圧ガラスの向こうで深海の闇が渦巻き始めた。" },
      { bg: "aqua_city", speaker: "yuzu", text: "うわっ、すっごい水圧と気配……！ビルより大きな影が、塔のまわりをぐるぐる回ってるよぉ！" },
      { bg: "aqua_city", speaker: "mikoto", text: "第五開拓領域の主霧獣『アビス・クラーケン』……！眠りから目覚めた深海の王が、安定炉の光を嗅ぎつけたようですわね。" },
      { bg: "aqua_city", speaker: "aoi", text: "まずは一番近い『第一安定炉』から確保しましょう！このままでは炉が壊されてしまいます！" }
    ]
  },
  {
    id: "ch5_ep10", chapter: "第十話", title: "深海王の覚醒を阻め", subtitle: "第一安定炉前・前衛迎撃戦",
    reqClear: "ch5_ep9", battleEnemyId: "abyss_tentacle", reward: { gems: 440, credits: 38000, books: 60, cores: 13 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "アビス・クラーケンの咆哮に呼応するように、無数の深海触手が第一安定炉へ殺到する。炉を落とされれば起動キーの解放が遠のいてしまう。" },
      { bg: "aqua_city", speaker: "lunaria", text: "深海の王だろうが何だろうが、あたしたちが先に起動キーを掴み取るわよ！" },
      { bg: "aqua_city", speaker: "melissa", text: "第一安定炉の起動シークエンス開始！あたしが配線を繋ぐあいだ、絶対に近寄らせないでよ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "第一安定炉を守り抜け！迎撃開始！" }
    ],
    epilogue: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "第一安定炉に蒼い光が灯った直後、深海の闇を割いて超巨大な外套と無数の触手——主霧獣『アビス・クラーケン』が威嚇の咆哮を轟かせた。" },
      { bg: "aqua_city", speaker: "aoi", text: "第一安定炉、稼働確認！……ですが、主霧獣が完全にこちらを標的と定めました。これより先は深海でのさらなる激闘が待っています！装備と戦術を万全に整えて挑みましょう！" }
    ]
  },
  {
    id: "ch5_ep11", chapter: "第十一話", title: "渦巻く海流と第二安定炉", subtitle: "水没発電区画・水流制御の試練",
    reqClear: "ch5_ep10", battleEnemyId: null, reward: { gems: 360, credits: 35000, books: 56, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "第二安定炉が置かれた水没発電区画。アビス・クラーケンが巨大な触手で海水を掻き回したせいで、区画全体が凄まじい渦潮に飲み込まれていた。" },
      { bg: "aqua_city", speaker: "momo", text: "うわぁ〜っ、足が浮いちゃいそうだよ隊長！まっすぐ歩けないーっ！" },
      { bg: "aqua_city", speaker: "yuzu", text: "慌てて逆らっちゃダメだよぉ。水の流れには必ず『静かな通り道』があるの。ほら、あたしの水圧ハンマーで流れを少し逸らすから、その隙に渡ろっか！" },
      { bg: "aqua_city", speaker: "haruto", text: "すげぇなユズ、まるで海と会話してるみてぇだ！よし、その流れに乗って一気に発電タービン室へ飛び込むぞ！" },
      { bg: "aqua_city", speaker: "valeria", text: "私も水の槍で周囲の飛沫を抑えますわ。はぐれぬよう、互いに距離を保って進みましょう。" },
      { bg: "aqua_city", speaker: "koharu", text: "第二安定炉の制御盤、見えてきたよ！……あっ、タービンの陰に何か大きい影が潜んでる！" },
      {
        bg: "aqua_city", speaker: "yuzu", text: "渦潮のど真ん中で待ち伏せされてるみたい。隊長、どうやって崩そうか？",
        choices: [
          { label: "「ユズの水流制御で敵の体勢を崩し、雷と氷で一気に叩く」", replySpeaker: "yuzu", reply: "任せてぇ♪ 流れを逆巻きにして、敵ごと足元を掬ってあげるよぉ！", bondChar: "yuzu" },
          { label: "「ハルトとコハルがタービンを止め、渦を鎮めてから総攻撃だ」", replySpeaker: "koharu", reply: "了解っ！機械を止めるならあたしたちに任せて！" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep12", chapter: "第十二話", title: "渦潮の挟撃", subtitle: "第二安定炉外周・深海触手戦",
    reqClear: "ch5_ep11", battleEnemyId: "abyss_tentacle", reward: { gems: 400, credits: 37000, books: 58, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "渦潮の中心から伸びた無数の触手が、小隊を前後から囲い込むように迫る。" },
      { bg: "aqua_city", speaker: "mikoto", text: "海流ごと凍てつかせれば、奴らの機動力を奪えますわ！雷と氷の連携を合わせましょう！" },
      { bg: "aqua_city", speaker: "melissa", text: "水中放電なんておあつらえ向きじゃない！高圧ボルト、ぶち込んでやるわ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "渦潮の挟撃を突破する！戦闘開始！" }
    ]
  },
  {
    id: "ch5_ep13", chapter: "第十三話", title: "ネオンの灯りと希望の約束", subtitle: "第二安定炉制御室・クロエとアオイの決意",
    reqClear: "ch5_ep12", battleEnemyId: null, reward: { gems: 360, credits: 36000, books: 56, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "story", sfx: "gift", fx: "flash", speaker: "narrator", text: "第二安定炉の稼働を完了させた制御室。重厚な起動音とともに、百年眠っていたネオンの街灯が一区画分まるごと鮮やかに輝きを取り戻した。" },
      { bg: "aqua_city", speaker: "aoi", text: "綺麗……！海の底なのに、まるで星空みたいに光が広がっていきます！この街が、もう一度息を吹き返したみたいです！" },
      { bg: "aqua_city", speaker: "chloe", text: "はい！起動キーの封印も三分の二まで解除されました。残るは最奥の『第三安定炉』だけです！" },
      { bg: "aqua_city", speaker: "aoi", text: "クロエさん、手が少し震えてますよ……？ずっと通信と解析を続けっぱなしだったから、疲れが出ているんじゃ……。" },
      { bg: "aqua_city", speaker: "chloe", text: "あ……ごめんなさい、大丈夫です。ただ、方舟の古い記録を読むたびに『本当に私たちが歴史を動かしていいのかな』って、少しだけ怖くなっちゃって……。" },
      { bg: "aqua_city", speaker: "aoi", text: "怖くて当然です。私だって何度も足がすくみました。……でも、ヴェルデ平原で出会った日からずっと、クロエさんの声が私たちを導いてくれたからここまで来られたんです！" },
      {
        bg: "aqua_city", speaker: "chloe", text: "アオイさん……それに隊長。ここまでずっと私を信じてデータを任せてくださって、本当にありがとうございます。",
        choices: [
          { label: "「クロエの解析があるからこそ、俺たちは迷わず進めるんだ」", replySpeaker: "chloe", reply: "……えへへ、そう言ってもらえると、どんな難解なコードも解けちゃいそうです！", bondChar: "chloe" },
          { label: "「最後の安定炉も必ず動かし、みんなで真実を掴み取ろう」", replySpeaker: "aoi", reply: "はいっ！最後まで気を抜かずにいきましょう、隊長！", bondChar: "aoi" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep14", chapter: "第十四話", title: "深海回廊の奇襲", subtitle: "第三安定炉への道・触手群迎撃",
    reqClear: "ch5_ep13", battleEnemyId: "abyss_tentacle", reward: { gems: 420, credits: 39000, books: 60, cores: 13 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "第三安定炉へ続く長い深海回廊。照明の途切れた暗がりから、気配を消していた触手群が一斉に奇襲を仕掛けてきた。" },
      { bg: "aqua_city", speaker: "leila", text: "熱源スコープと水中ソナーに全目標を捕捉済みです。暗闇に隠れたつもりなら見当違いですね。" },
      { bg: "aqua_city", speaker: "rikka", text: "前衛の氷壁、展開完了！レイラさんの援護に合わせて押し切ります！" },
      { bg: "aqua_city", speaker: "celestia", text: "右翼の触手は私が落とします。隊長、突破の号令を。" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "深海回廊を突破せよ！総員、突撃！" }
    ]
  },
  {
    id: "ch5_ep15", chapter: "第十五話", title: "第三安定炉とノクスの影", subtitle: "炉心直前・明かされる冷酷な罠",
    reqClear: "ch5_ep14", battleEnemyId: null, reward: { gems: 380, credits: 38000, books: 58, cores: 13 },
    scenes: [
      { bg: "powerplant", bgm: "tension", speaker: "narrator", text: "第三安定炉の制御室へ踏み込んだ瞬間、消えていたはずのメインモニターが青白いノイズを走らせて点灯した。" },
      { bg: "powerplant", sfx: "comm", fx: "flash", speaker: "narrator", text: "『……起動キーの封印を解く手伝いをしてくれるとは、実に優秀で従順な開拓者たちだ。感謝するよ、第7小隊』" },
      { bg: "powerplant", speaker: "valeria", text: "ドクター・ノクス……！雪原でも溶鉱炉でも退けたというのに、この深海網まで浸食していたのですか！" },
      { bg: "powerplant", speaker: "narrator", text: "『私をただの亡霊と侮るな。旧首都のデータ回線はすべて天蓋の塔と直結している。そして君たちが安定炉を動かすほど、都市全体のエネルギー回路も目を覚ますのだ』" },
      { bg: "powerplant", speaker: "chloe", text: "待ってください……まさか、第三安定炉を動かすと、同時に都市の最下層にある休眠施設にも電力が流れてしまうんですか！？" },
      { bg: "powerplant", speaker: "narrator", text: "『フフフ……鍵は両刃の剣だ。起動キーが欲しければ炉を動かすしかない。だが炉を動かせば、深海の王『アビス・クラーケン』もまた最大の怒りをもって君たちへ牙を剥く！』" },
      { bg: "powerplant", speaker: "lunaria", text: "上等じゃない！罠だろうが深海の王だろうが、全部正面から叩き潰して起動キーを奪ってやるわよ！" },
      { bg: "powerplant", sfx: "alarm", fx: "redflash", speaker: "haruto", text: "くそっ、話し込んでる間に触手の群れが炉の動力ケーブルへ噛みついてきやがった！早く引き剥がすぞ！" }
    ]
  },
  {
    id: "ch5_ep16", chapter: "第十六話", title: "深淵の巨腕を断て", subtitle: "第三安定炉防衛・触手大群戦",
    reqClear: "ch5_ep15", battleEnemyId: "abyss_tentacle", reward: { gems: 440, credits: 41000, books: 62, cores: 14 },
    scenes: [
      { bg: "powerplant", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "第三安定炉の心臓部へ、巨大な触手が幾重にも巻き付き火花を散らす！" },
      { bg: "powerplant", speaker: "haruto", text: "ケーブルを切らせちゃダメだ！オレが手動起動レバーを引くまで、全力で食い止めてくれ！" },
      { bg: "powerplant", speaker: "melissa", text: "高出力パルスで痺れさせてやるわ！ルナリア、炎の追撃よろしく！" },
      { bg: "aqua_city", speaker: "lunaria", text: "任せなさい！一本残らず焼き切ってやるわよ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "第三安定炉を守り切れ！迎撃開始！" }
    ]
  },
  {
    id: "ch5_ep17", chapter: "第十七話", title: "三つの炉が揃う時", subtitle: "起動キー解放・ネオンの街が蘇る",
    reqClear: "ch5_ep16", battleEnemyId: null, reward: { gems: 400, credits: 40000, books: 60, cores: 13 },
    scenes: [
      { bg: "aqua_city", bgm: "story", sfx: "gift", fx: "flash", speaker: "narrator", text: "第三安定炉が轟音とともに稼働した瞬間、水没都市の全域を貫く三本の蒼い光柱が中央データ塔へ収束した。" },
      { bg: "aqua_city", speaker: "narrator", text: "百年の沈黙を破り、アクア・メトロポリスの摩天楼すべてに蒼・紫・金のネオンが一斉に灯る。その中心で、光の鎖が解けた『起動キー』が隊長の手元へ静かに舞い降りた。" },
      { bg: "aqua_city", speaker: "chloe", text: "起動キーの確保に成功しました！認証コードも正常……これで方舟都市リベルタと『アーク・スパイア』を正しく繋ぐ鍵は、私たちの手にあります！" },
      { bg: "aqua_city", speaker: "momo", text: "わぁ〜っ、街中のネオンが一斉についたよ！海の中が光の宝石箱みたいで、すっごく綺麗〜！" },
      { bg: "aqua_city", speaker: "sakura", text: "かつての人々が愛した首都の輝きが、百年越しに蘇ったんですね……。" },
      { bg: "aqua_city", speaker: "ran", text: "感慨深い光景ですが、気を緩めるわけにはいきません。街の光が戻ったことで、深海の主霧獣も完全に目を覚ましました。" },
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "mint", text: "……来るよ。データ塔の下から、今までで一番大きな波が迫ってる……！" }
    ]
  },
  {
    id: "ch5_ep18", chapter: "第十八話", title: "深海王の逆鱗", subtitle: "水没大広間・アビス・クラーケン接近",
    reqClear: "ch5_ep17", battleEnemyId: "abyss_tentacle", reward: { gems: 460, credits: 43000, books: 64, cores: 14 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "起動キーの輝きに反応するように、データ塔の大広間を覆う海面が真っ二つに割れた。アビス・クラーケンの先遣触手が嵐のように降り注ぐ！" },
      { bg: "aqua_city", speaker: "ran", text: "起動キーを奪いに来る気です！前衛は一歩たりとも下がるな！" },
      { bg: "aqua_city", speaker: "fiona", text: "防壁と回復は私にお任せください！本体が来る前に先陣を片付けましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "深海王の猛攻を押し返せ！戦闘開始！" }
    ]
  },
  {
    id: "ch5_ep19", chapter: "第十九話", title: "深淵の決戦前夜", subtitle: "水没大広間・主霧獣との対峙",
    reqClear: "ch5_ep18", battleEnemyId: null, reward: { gems: 420, credits: 42000, books: 62, cores: 14 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "無数の触手と蒼い装甲外套を広げ、深海の支配者『アビス・クラーケン』がネオンの海を切り裂いて正面に立ちはだかった。" },
      { bg: "aqua_city", speaker: "narrator", text: "頭部の中央に宿る巨大な発光コアが脈打つたび、周囲の海水が凄まじい圧力波となって大広間の柱を軋ませる。" },
      { bg: "aqua_city", speaker: "chloe", text: "生体データ解析完了！弱点部位は『深淵の巨腕』と『ネオン発光コア』の二箇所です！巨腕を砕けば広範囲攻撃が弱まり、発光コアを壊せば圧力波を止められます！" },
      { bg: "aqua_city", speaker: "celestia", text: "二箇所とも明確に視認しました。私の狙撃で確実に照準を合わせます。" },
      { bg: "aqua_city", speaker: "sylphy", text: "デカブツ相手の方が燃えるってもんだぜ！風と雷で一気に押し込んでやろう！" },
      {
        bg: "aqua_city", speaker: "protagonist", text: "起動キーを守り抜き、深海の主霧獣を討つぞ！全員、最終陣形を整えろ！",
        choices: [
          { label: "「雷と氷の連携で巨腕の動きを封じ、発光コアを一気に砕く！」", replySpeaker: "mikoto", reply: "承知いたしました！氷華と雷鳴で深淵を凍てつかせましょう！", bondChar: "mikoto" },
          { label: "「全員の力を合わせて、この水没都市に静かな海を取り戻す！」", replySpeaker: "yuzu", reply: "うんっ！あたしも全力で水流を操ってサポートするよぉ！", bondChar: "yuzu" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep20", chapter: "第二十話", title: "深淵の王『アビス・クラーケン』", subtitle: "第五領域の主霧獣・大広間決戦",
    reqClear: "ch5_ep19", battleEnemyId: "abyss_kraken", reward: { gems: 680, credits: 52000, books: 78, cores: 18 },
    scenes: [
      { bg: "aqua_city", bgm: "boss", sfx: "roar", fx: "shake", speaker: "narrator", text: "海溝の圧力を纏った超巨大霧獣『アビス・クラーケン』が、大広間ごと飲み込むように咆哮を上げた！" },
      { bg: "aqua_city", speaker: "valeria", text: "大技の予兆を見極め、防御と崩し、そして部位破壊で確実に押し切りましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "総員全力展開！！主霧獣『アビス・クラーケン』を討伐する！！" }
    ],
    epilogue: [
      { bg: "aqua_city", bgm: "story", sfx: "gift", fx: "flash", speaker: "narrator", text: "ネオン発光コアが蒼白い光の粒子となって砕け散り、巨体を誇ったアビス・クラーケンは静かに深海の底へと沈んでいった。" },
      { bg: "aqua_city", speaker: "aoi", text: "……やりました！深海の主霧獣アビス・クラーケン、討伐完了です！" },
      { bg: "aqua_city", speaker: "momo", text: "やったぁーっ！みんなのおかげで勝てたね、隊長！" },
      { bg: "aqua_city", speaker: "leila", text: "……油断しないでください。討伐したはずの残骸から、異常なエネルギー反応が消えていません。" }
    ]
  },
  {
    id: "ch5_ep21", chapter: "第二十一話", title: "深淵に響く不穏な鼓動", subtitle: "勝利の余韻と最下層『深層融光炉』の異変",
    reqClear: "ch5_ep20", battleEnemyId: null, reward: { gems: 420, credits: 44000, books: 64, cores: 14 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "shake", speaker: "narrator", text: "勝利の安堵が訪れたのも束の間、データ塔の真下から大地を揺るがすような重い鼓動が何度も響き渡った。" },
      { bg: "aqua_city", speaker: "chloe", text: "大変です隊長！！先ほど解放された起動キーの信号に連動して、都市最下層の『深層融光炉』へ膨大なエネルギーが逆流しています！" },
      { bg: "aqua_city", speaker: "belle", text: "しかも……倒したはずのアビス・クラーケンの結晶残骸が、まるで見えない磁力に引かれるように海溝の底へ吸い込まれていきますわ！" },
      { bg: "aqua_city", speaker: "crow", text: "フッ、ノクスの野郎……やっぱり三つの安定炉に二重の仕掛けを仕込んでやがったか。海溝の底で、とんでもない化け物が目を覚まそうとしてるぜ。" },
      { bg: "aqua_city", speaker: "ran", text: "さらに悪い知らせです。先ほどの広場で退いたはずの議会部隊が、別の降下ルートから最下層へ回り込んでいる反応があります。" },
      { bg: "aqua_city", speaker: "valeria", text: "ノクスの暴走を止めるためにも、議会部隊との衝突を収めるためにも——私たちは最下層の『深層融光炉』へ降りるしかありませんわね。" },
      { bg: "aqua_city", speaker: "haruto", text: "最下層行きの大型耐圧リフトはまだ生きてる！ただし、リフトの乗降口に触手の連中が群がってやがる。ぶっ飛ばして乗り込むぞ！" }
    ]
  },
  {
    id: "ch5_ep22", chapter: "第二十二話", title: "深海融光への序曲", subtitle: "最下層リフト強行突破戦",
    reqClear: "ch5_ep21", battleEnemyId: "abyss_tentacle", reward: { gems: 520, credits: 48000, books: 72, cores: 16 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "最下層へ続く大型耐圧リフト。その周囲を固める強化触手群が、黄金の光を微かに帯びながら襲いかかってきた。" },
      { bg: "aqua_city", speaker: "ran", text: "ここを抜ければ最下層の深層融光炉です！全員、余力を残しつつ一気に突破しましょう！" },
      { bg: "aqua_city", speaker: "lunaria", text: "さっさと片付けて、海溝の底で待ってる黒幕の尻尾を掴んでやるわよ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "最下層リフトを制圧せよ！総員、突撃！" }
    ],
    epilogue: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "flash", speaker: "narrator", text: "触手群を蹴散らし、大型耐圧リフトで海溝の底へと降下した第7小隊。開いた扉の向こうには、深海の闇を焼き尽くす黄金の奔流が渦巻いていた。" },
      { bg: "gold_storm", speaker: "valeria", text: "……この眩い黄金の瘴気、間違いありませんわ。これより先は深層融光炉の奥底——黄金に目覚める深海の融光種との死闘へ挑みましょう！" }
    ]
  }
];
