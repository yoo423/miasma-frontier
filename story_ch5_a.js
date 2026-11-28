window.MF_STORY_CH5_A = [
  {
    id: "ch5_ep1", chapter: "第一話", title: "深淵に沈むネオンの海", subtitle: "第五開拓領域・アクア・メトロポリス潜入",
    reqClear: "ch4_ep20", battleEnemyId: null, reward: { gems: 340, credits: 28000, books: 48, cores: 10 },
    scenes: [
      { bg: "aqua_city", bgm: "story", speaker: "narrator", text: "カルデラの灼熱を越えた第7小隊の眼下に広がっていたのは、水没した旧文明の巨大首都『アクア・メトロポリス』だった。" },
      { bg: "aqua_city", speaker: "narrator", text: "百年前の大崩壊で海面下へ沈んだはずの摩天楼には、今もなお淡い青と紫のネオン光がゆらめき、深海の潮騒と溶け合っていた。" },
      { bg: "aqua_city", speaker: "momo", text: "うわぁ〜っ、海の中に街があるよ隊長！お魚さんが看板の間を泳いでるーっ！" },
      { bg: "aqua_city", speaker: "yuzu", text: "水圧は強いけど、あたしの水脈感覚だとここ、すごく流れが澄んでるよぉ。……でも、どこか冷たい気配も混ざってるかも。" },
      { bg: "aqua_city", speaker: "chloe", text: "クロウさんが持ち帰った建造計画書の解析によると、この水没都市の最深部『中央データ塔』に、方舟と天蓋の塔を再接続する起動キーが保管されています。" },
      { bg: "aqua_city", speaker: "ran", text: "中央議会の強硬派が起動キーを奪えば、方舟都市リベルタを強制降下させて『アーク・スパイア』へ無理やり繋ぎ止めようとするでしょう。" },
      { bg: "aqua_city", speaker: "valeria", text: "そうなれば、地上の生態系も私たちの戦線も、議会の思惑通りに弄ばれてしまいますわ。一刻も早く起動キーを確保しなければなりません。" },
      { bg: "aqua_city", speaker: "haruto", text: "よし、水圧耐性スーツと潜水ギアの最終チェック完了だ！いつ水没回廊へ飛び込んでも大丈夫ぜ！" },
      {
        bg: "aqua_city", speaker: "aoi", text: "水没都市への第一歩ですね、隊長。まずはどのルートから中央データ塔を目指しましょうか？",
        choices: [
          { label: "「ネオン大通りを進み、都市の防衛システムを突破しながら中央塔へ迫る」", replySpeaker: "lunaria", reply: "派手でわかりやすいじゃない！邪魔な深海霧獣は全部ぶっ飛ばして進むわよ！", bondChar: "lunaria" },
          { label: "「水没した地下運河から静かに潜入し、奇襲で起動キーを狙う」", replySpeaker: "leila", reply: "……合理的です。水中の死角を活かせば、敵の迎撃網を最小限に抑えられます。", bondChar: "leila" }
        ]
      },
      { bg: "aqua_city", sfx: "comm", fx: "flash", speaker: "narrator", text: "ネオンの街灯が明滅する先、水底から巨大な触手がうねりを上げて立ち昇った。" }
    ]
  },
  {
    id: "ch5_ep2", chapter: "第二話", title: "ネオン街を揺らす深海触手", subtitle: "第一水没区画・深海触手アビス・テンタクル戦",
    reqClear: "ch5_ep1", battleEnemyId: "abyss_tentacle", reward: { gems: 360, credits: 30000, books: 50, cores: 10 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ビル群の隙間からヌルリと伸び出した巨大な触手群が、小隊の進路を塞ぐように叩きつけられた。" },
      { bg: "aqua_city", speaker: "yuzu", text: "わっ、深海の霧獣だ！触手の先端にミアズマ結晶がびっしり付いてるよ！" },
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
      { bg: "aqua_city", speaker: "fiona", text: "昔はここで音楽が流れたり、おいしいお菓子が売られたりしていたんでしょうね♪" },
      { bg: "aqua_city", speaker: "chloe", text: "あっ、隊長！アーケードの奥にある公共端末がまだ微弱な電力を保っています。ログを読み込んでみますね……！" },
      { bg: "aqua_city", bgm: "tension", sfx: "comm", speaker: "chloe", text: "……これは。百年前の『大崩壊』が起きた日の記録です。方舟都市リベルタは、最初から全員を救うために作られたわけじゃなかった……！" },
      { bg: "aqua_city", speaker: "ran", text: "どういう意味ですか、クロエさん？" },
      { bg: "aqua_city", speaker: "chloe", text: "『天蓋の塔アーク・スパイア』は本来、地上のミアズマを浄化し、世界を安定させるための巨大な制御装置でした。けれど、災厄『ゼロ』の侵攻を受けて塔の上部が切り離され、それが方舟になったんです。" },
      { bg: "aqua_city", speaker: "aoi", text: "つまり、私たちが守ってきた方舟は、塔から切り離された『かけら』で、地上の塔と再び繋がることで本来の機能が戻る……！" },
      {
        bg: "aqua_city", speaker: "valeria", text: "けれど、ノクスや議会の強硬派が望むのは、浄化ではなく『ゼロ』の力を使った支配ですわ。隊長、私たちの進むべき道は揺るぎませんわね？",
        choices: [
          { label: "「起動キーを俺たちが先に手に入れ、世界を正しい姿へ導く」", replySpeaker: "valeria", reply: "その覚悟、確かに受け止めましたわ！どんな深淵でも、あなたと一緒なら恐れません！", bondChar: "valeria" },
          { label: "「方舟の市民も、地上の命も、両方とも絶対に守り抜く」", replySpeaker: "aoi", reply: "はいっ！私たち第7クリアラー小隊が、必ず両方とも救ってみせます！" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep4", chapter: "第四話", title: "潮汐ゲートの守護者", subtitle: "水門制御区画・重装甲殻ドローン戦",
    reqClear: "ch5_ep3", battleEnemyId: "abyss_tentacle", reward: { gems: 380, credits: 32000, books: 52, cores: 11 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "中央データ塔へ続く潮汐水門の前。高水圧に耐える分厚い外殻を纏った深海霧獣が、水門のロック機構を守るように蠢いていた。" },
      { bg: "aqua_city", speaker: "haruto", text: "あいつを倒さねぇと水門のロックが解除できねぇらしい！一気に叩き潰すぜ！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "潮汐水門を突破する！総員、攻撃開始！" }
    ]
  },
  {
    id: "ch5_ep5", chapter: "第五話", title: "水底のエアポケットと夜更けの語らい", subtitle: "旧地下鉄シェルター・小隊の息抜き",
    reqClear: "ch5_ep4", battleEnemyId: null, reward: { gems: 340, credits: 30000, books: 50, cores: 10 },
    scenes: [
      { bg: "camp_night", bgm: "home", speaker: "narrator", text: "潮汐水門を抜けた先、隔壁が完全に密閉された旧地下鉄のシェルターで、小隊は酸素供給装置を稼働させてひと息ついていた。" },
      { bg: "camp_night", speaker: "kaede", text: "ふぅ〜、みんなお疲れさま！深海潜入の合間に、温かいハーブティーと軽食をどうぞ！" },
      { bg: "camp_night", speaker: "sylphy", text: "おっ、助かるぜ料理長。それにしても、海の中にこんなデカい街があるなんてな。俺の風も、ここでは水の流れと混ざり合って不思議と澄んでるぜ。" },
      { bg: "camp_night", speaker: "momo", text: "シルフィ、さっきすごく格好よく風を吹かせてたね！" },
      { bg: "camp_night", speaker: "sylphy", text: "へへっ、当たり前だろ！俺は第7小隊の疾風だからな！" },
      {
        bg: "camp_night", speaker: "protagonist", text: "中央データ塔まではもう半分だ。ここで少しだけ、隊員たちと言葉を交わしておこう。",
        choices: [
          { label: "「シルフィ、ここまでよく先陣を切ってくれた。後半も頼むぞ」", replySpeaker: "sylphy", reply: "おうさ隊長！どこまでもついていくぜ！", bondChar: "sylphy" },
          { label: "「ミント、深海の気配もよく見えてるか？無理はするなよ」", replySpeaker: "mint", reply: "……うん。水の中でも、みんなの気配はちゃんと感じてるよ。大丈夫。", bondChar: "mint" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep6", chapter: "第六話", title: "発光クラゲの群舞と罠", subtitle: "海底植物園・浮遊霧獣群迎撃",
    reqClear: "ch5_ep5", battleEnemyId: "abyss_tentacle", reward: { gems: 380, credits: 33000, books: 54, cores: 11 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "天井が崩落して海底の光を直接取り込む旧植物園。幻想的な発光の裏で、麻痺性の瘴気を撒き散らす深海霧獣が襲いかかってきた。" },
      { bg: "aqua_city", speaker: "fiona", text: "綺麗な光に気を取られないでください！毒と麻痺の胞子が混ざっています！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "幻想の罠を打ち破れ！迎撃開始！" }
    ]
  },
  {
    id: "ch5_ep7", chapter: "第七話", title: "議会の刺客とランの信念", subtitle: "水没広場・方舟中央議会の武装部隊と対峙",
    reqClear: "ch5_ep6", battleEnemyId: null, reward: { gems: 360, credits: 32000, books: 52, cores: 11 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "narrator", text: "中央データ塔を望む水没広場へ出た瞬間、上空の降下ポッドから黒い武装スーツを纏った一団が着地した。" },
      { bg: "aqua_city", speaker: "ran", text: "……っ！あの紋章は、方舟中央議会の直属特殊部隊『イージス・ハンド』です！起動キーを先取りする気です！" },
      { bg: "aqua_city", speaker: "crow", text: "フッ、議会の連中も本腰を入れてきやがったな。だが、俺たちの獲物を横取りさせはしないぜ。" },
      { bg: "aqua_city", speaker: "aoi", text: "同じ方舟の人間なのに、なぜ私たちを邪魔するんですか……！？" },
      { bg: "aqua_city", speaker: "ran", text: "彼らは『生き残る選民』を優先するあまり、未来の可能性を捨ててしまったのです。……隊長、彼らを止めるのは、私たちの役目です。" },
      {
        bg: "aqua_city", speaker: "ran", text: "私に先陣を任せていただけますか？警備隊長として、誤った命令に従う者たちを食い止めます！",
        choices: [
          { label: "「ランの覚悟に任せる。傷つけすぎず、確実に突破しよう」", replySpeaker: "ran", reply: "了解しました、隊長！必ず道を切り開きます！", bondChar: "ran" },
          { label: "「全員で連携し、中央データ塔への門をこじ開けるぞ！」", replySpeaker: "crow", reply: "それが一番スカッとするやり方だぜ、隊長！" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep8", chapter: "第八話", title: "深淵の門を巡る攻防", subtitle: "データ塔前広場・防衛戦",
    reqClear: "ch5_ep7", battleEnemyId: "abyss_tentacle", reward: { gems: 400, credits: 35000, books: 56, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "議会部隊の陽動と深海霧獣の襲撃が重なり、広場は激しい戦場と化した。" },
      { bg: "aqua_city", speaker: "celestia", text: "敵の照準を先に潰します！隊長、指示を！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "広場を制圧し、中央データ塔へ迫る！" }
    ]
  },
  {
    id: "ch5_ep9", chapter: "第九話", title: "起動キーの封印と深海の王", subtitle: "中央データ塔ロビー・『アビス・クラーケン』の気配",
    reqClear: "ch5_ep8", battleEnemyId: null, reward: { gems: 360, credits: 34000, books: 55, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "story", speaker: "narrator", text: "中央データ塔のロビーへ入った小隊の眼前で、蒼く輝く『起動キーの封印装置』がゆっくりと浮上していた。" },
      { bg: "aqua_city", speaker: "chloe", text: "起動キーを確認しました！……でも、封印を解くには塔の周囲にある三つの『深海安定炉』を稼働させる必要があります！" },
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ズズズズ……ッ！！ ロビーの床全体が激しく震え、巨大な窓ガラスの向こうで深海の闇が渦巻き始めた。" },
      { bg: "aqua_city", speaker: "yuzu", text: "うわっ、すっごい水圧と気配……！海の底の王様みたいなのが起きてきちゃったよぉ！" },
      { bg: "aqua_city", speaker: "mikoto", text: "第五開拓領域の主霧獣『アビス・クラーケン』……！起動キーを巡る戦いが、ここから本番を迎えますわ！" }
    ]
  },
  {
    id: "ch5_ep10", chapter: "第十話", title: "深海王の覚醒を阻め", subtitle: "第一安定炉前・前衛迎撃戦",
    reqClear: "ch5_ep9", battleEnemyId: "abyss_tentacle", reward: { gems: 440, credits: 38000, books: 60, cores: 13 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "アビス・クラーケンの覚醒に合わせて触手の群れが安定炉へ殺到する。炉を落とされれば起動キーの解放が遠のいてしまう。" },
      { bg: "aqua_city", speaker: "lunaria", text: "深海の王だろうが何だろうが、あたしたちが先に起動キーを掴み取るわよ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "安定炉を守り抜け！第一陣、突撃開始！" }
    ],
    epilogue: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "第一安定炉を死守した小隊の目の前で、深海の闇を割いて超巨大な『アビス・クラーケン』が姿を現した。" },
      { bg: "aqua_city", speaker: "aoi", text: "これより先は第5章・中盤〜終盤の激闘です！小隊の戦力を整えて、深海の主霧獣に挑みましょう！" }
    ]
  },
  {
    id: "ch5_ep11", chapter: "第十一話", title: "渦巻く海流と第二安定炉", subtitle: "水没発電区画・水流制御の試練",
    reqClear: "ch5_ep10", battleEnemyId: null, reward: { gems: 360, credits: 35000, books: 56, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "第二安定炉へ向かう水没発電区画。激しく渦巻く海流が小隊の隊形を崩そうと襲いかかる。" },
      { bg: "aqua_city", speaker: "yuzu", text: "海流の向きを読んで、流れに乗るように進めば大丈夫だよぉ！" },
      { bg: "aqua_city", speaker: "haruto", text: "よし、水流の渦を逆手に取って一気に突き抜けるぞ！" }
    ]
  },
  {
    id: "ch5_ep12", chapter: "第十二話", title: "渦潮の挟撃", subtitle: "第二安定炉外周・深海触手戦",
    reqClear: "ch5_ep11", battleEnemyId: "abyss_tentacle", reward: { gems: 400, credits: 37000, books: 58, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "渦潮の中心から伸びる無数の触手が、小隊を囲い込むように迫る。" },
      { bg: "aqua_city", speaker: "mikoto", text: "氷と風の連携で渦の勢いを削ぎ、確実に仕留めましょう！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "渦潮の挟撃を突破する！戦闘開始！" }
    ]
  },
  {
    id: "ch5_ep13", chapter: "第十三話", title: "ネオンの灯りと希望の約束", subtitle: "第二安定炉制御室・クロエとアオイの決意",
    reqClear: "ch5_ep12", battleEnemyId: null, reward: { gems: 360, credits: 36000, books: 56, cores: 12 },
    scenes: [
      { bg: "aqua_city", bgm: "story", speaker: "narrator", text: "第二安定炉の稼働を完了させた制御室。消えかけていたネオンの街灯が、一区画分だけ鮮やかに輝きを取り戻した。" },
      { bg: "aqua_city", speaker: "aoi", text: "綺麗……！まるで、この街がもう一度息を吹き返したみたいです！" },
      { bg: "aqua_city", speaker: "chloe", text: "はい！起動キーの封印が半分ほど解けました。残るは第三安定炉だけです！" },
      {
        bg: "aqua_city", speaker: "chloe", text: "隊長、ここまでずっと私を信じてデータを任せてくださって、本当にありがとうございます。",
        choices: [
          { label: "「クロエの解析があるからこそ、俺たちは迷わず進めるんだ」", replySpeaker: "chloe", reply: "……えへへ、そう言ってもらえると、どんな難解なコードも解けちゃいそうです！", bondChar: "chloe" },
          { label: "「最後の安定炉も必ず動かし、起動キーを手に入れよう」", replySpeaker: "aoi", reply: "はいっ！最後まで気を抜かずにいきましょう！" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep14", chapter: "第十四話", title: "深海回廊の奇襲", subtitle: "第三安定炉への道・触手群迎撃",
    reqClear: "ch5_ep13", battleEnemyId: "abyss_tentacle", reward: { gems: 420, credits: 39000, books: 60, cores: 13 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "第三安定炉へ続く深海回廊。暗闇から奇襲を仕掛けてくる触手群を突破する。" },
      { bg: "aqua_city", speaker: "leila", text: "暗がりの動きも完全に捉えています。狙い撃ちます！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "深海回廊を突破せよ！総員、突撃！" }
    ]
  },
  {
    id: "ch5_ep15", chapter: "第十五話", title: "第三安定炉とノクスの影", subtitle: "炉心直前・明かされる新たな計画",
    reqClear: "ch5_ep14", battleEnemyId: null, reward: { gems: 380, credits: 38000, books: 58, cores: 13 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "第三安定炉のコンソールへ近づいた瞬間、再びモニターにノクスの冷たい声が響いた。" },
      { bg: "aqua_city", sfx: "comm", speaker: "narrator", text: "『……起動キーの封印を解く手伝いをしてくれるとは、実に従順な使徒たちだ。だが、その鍵が指し示す本当の扉を知っているかな？』" },
      { bg: "aqua_city", speaker: "valeria", text: "黙りなさい、ノクス！起動キーは世界を救うために使うものですわ！" },
      { bg: "aqua_city", speaker: "narrator", text: "『フフフ……鍵は両刃の剣。深海の王『アビス・クラーケン』にその力を注ぎ込めば、この都市ごと深淵へ沈めることも容易いのだよ！』" }
    ]
  },
  {
    id: "ch5_ep16", chapter: "第十六話", title: "深淵の巨腕を断て", subtitle: "第三安定炉防衛・触手大群戦",
    reqClear: "ch5_ep15", battleEnemyId: "abyss_tentacle", reward: { gems: 440, credits: 41000, books: 62, cores: 14 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "第三安定炉を乗っ取ろうと、巨大な触手が炉のケーブルへ絡みつく！" },
      { bg: "aqua_city", speaker: "haruto", text: "ケーブルを切らせちゃダメだ！全力でぶっ飛ばすぞ！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "第三安定炉を守り切れ！迎撃開始！" }
    ]
  },
  {
    id: "ch5_ep17", chapter: "第十七話", title: "三つの炉が揃う時", subtitle: "起動キー解放・ネオンの街が蘇る",
    reqClear: "ch5_ep16", battleEnemyId: null, reward: { gems: 400, credits: 40000, books: 60, cores: 13 },
    scenes: [
      { bg: "aqua_city", bgm: "story", sfx: "gift", fx: "flash", speaker: "narrator", text: "三つの安定炉すべてが青白い光を放ち、中央データ塔の起動キーが完全に解放された。" },
      { bg: "aqua_city", speaker: "chloe", text: "起動キーの確保に成功しました！これで方舟都市と『アーク・スパイア』を繋ぐ鍵は私たちの手にあります！" },
      { bg: "aqua_city", speaker: "momo", text: "わぁ〜っ、街中のネオンが一斉についたよ！すごい綺麗〜！" }
    ]
  },
  {
    id: "ch5_ep18", chapter: "第十八話", title: "深海王の逆鱗", subtitle: "水没大広間・アビス・クラーケン接近",
    reqClear: "ch5_ep17", battleEnemyId: "abyss_tentacle", reward: { gems: 460, credits: 43000, books: 64, cores: 14 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "起動キーの光に反応するように、深海大広間の海面が割れた。アビス・クラーケンの巨腕が迫る！" },
      { bg: "aqua_city", speaker: "ran", text: "起動キーを奪いに来る気です！前衛は絶対に下がるな！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "深海王の猛攻を押し返せ！戦闘開始！" }
    ]
  },
  {
    id: "ch5_ep19", chapter: "第十九話", title: "深淵の決戦前夜", subtitle: "大広間・主霧獣との対峙",
    reqClear: "ch5_ep18", battleEnemyId: null, reward: { gems: 420, credits: 42000, books: 62, cores: 14 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "無数の触手と巨大な外套を広げ、深海の支配者『アビス・クラーケン』が正面に立ちはだかった。" },
      { bg: "aqua_city", speaker: "celestia", text: "『深淵の巨腕』と『発光コア』を確実に狙い撃ちます。隊長、号令を！" },
      {
        bg: "aqua_city", speaker: "protagonist", text: "起動キーを守り抜き、深海の主霧獣を討つぞ！全員、陣形を整えろ！",
        choices: [
          { label: "「雷と氷の連携で触手を封じ、一気に弱点を叩く！」", replySpeaker: "mikoto", reply: "承知いたしました！氷華と雷鳴で深淵を凍てつかせましょう！", bondChar: "mikoto" },
          { label: "「全員の力を合わせて、この深海都市に平和を取り戻す！」", replySpeaker: "yuzu", reply: "うんっ！あたしも全力でサポートするよぉ！" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep20", chapter: "第二十話", title: "深淵の王『アビス・クラーケン』", subtitle: "前編山場・主霧獣討伐戦",
    reqClear: "ch5_ep19", battleEnemyId: "abyss_kraken", reward: { gems: 680, credits: 52000, books: 78, cores: 18 },
    scenes: [
      { bg: "aqua_city", bgm: "boss", sfx: "roar", fx: "shake", speaker: "narrator", text: "海溝の圧力を纏った超巨大霧獣『アビス・クラーケン』が咆哮を上げる！" },
      { bg: "aqua_city", speaker: "valeria", text: "大技の予兆を見極め、防御と崩しで確実に押し切りましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "総員全力展開！！主霧獣『アビス・クラーケン』を討伐する！！" }
    ],
    epilogue: [
      { bg: "aqua_city", bgm: "story", sfx: "gift", fx: "flash", speaker: "narrator", text: "発光コアが砕け散り、アビス・クラーケンは静かに深海の光へと溶けていった。" },
      { bg: "aqua_city", speaker: "aoi", text: "やりました……！深海の主霧獣を討伐しました！" }
    ]
  },
  {
    id: "ch5_ep21", chapter: "第二十一話", title: "深淵に響く不穏な鼓動", subtitle: "勝利の余韻と海底の異変",
    reqClear: "ch5_ep20", battleEnemyId: null, reward: { gems: 420, credits: 44000, books: 64, cores: 14 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "alarm", fx: "shake", speaker: "narrator", text: "勝利を喜んだのも束の間、都市の最下層から重い鼓動のような振動が伝わってきた。" },
      { bg: "aqua_city", speaker: "chloe", text: "待ってください……起動キーが反応して、最下層の『融光深層炉』にエネルギーが流れ込んでいます！" },
      { bg: "aqua_city", speaker: "crow", text: "フッ、まだ終わらねぇらしいぜ。深海の底で、とんでもない化け物が目を覚まそうとしてる！" }
    ]
  },
  {
    id: "ch5_ep22", chapter: "第二十二話", title: "深海融光への序曲", subtitle: "前編ラスト・最下層への降下準備",
    reqClear: "ch5_ep21", battleEnemyId: "abyss_tentacle", reward: { gems: 520, credits: 48000, books: 72, cores: 16 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "最下層へ続くリフトを守る触手群を突破し、後編の決戦へ備える。" },
      { bg: "aqua_city", speaker: "ran", text: "ここを抜ければ最下層です！全員、万全の状態で臨みましょう！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "最下層への道を開く！総員、突撃！" }
    ],
    epilogue: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "flash", speaker: "narrator", text: "リフトが最下層へ到達した瞬間、黄金の光を纏った巨大な影が深海の闇から浮かび上がった。" },
      { bg: "gold_storm", speaker: "valeria", text: "これより先は第5章・後編！深海の融光種との死闘へ挑みましょう！" }
    ]
  }
];
