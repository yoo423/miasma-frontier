window.MF_STORY_CH6_B = [
  {
    id: "ch6_ep23", chapter: "第二十三話", title: "白亜の聖堂・アーク中枢", subtitle: "最上層入口・星を繋ぐ光の柱",
    reqClear: "ch6_ep22", battleEnemyId: null, reward: { gems: 580, credits: 72000, books: 94, cores: 24 },
    scenes: [
      { bg: "gold_storm", bgm: "story", speaker: "narrator", text: "守護天使セラフを退け、純白の巨門をくぐった第7小隊の眼前に広がっていたのは、息を呑むほど壮麗な円形聖堂だった。" },
      { bg: "gold_storm", speaker: "narrator", text: "床も柱も透き通る結晶で築かれ、中央を貫く巨大な光の柱が、はるか雲海の下の大地と天頂の宙をまっすぐに繋いでいる。" },
      { bg: "gold_storm", speaker: "aoi", text: "これが、天蓋の塔の中枢……！空気そのものが震えるような、ものすごいエネルギーが流れています。" },
      { bg: "gold_storm", speaker: "chloe", text: "中央の光の柱は、星全体の地脈と大気浄化回路を束ねる『メイン・アーク・コア』です。けれど、その周囲を漆黒の瘴霧パイプが何重にも巻き付いて汚染しています……！" },
      { bg: "gold_storm", speaker: "mikoto", text: "清らかな光と、おぞましい瘴気が同じ器の中でせめぎ合っておりますわ。……あの奥の祭壇に、すべての元凶が控えているのですね。" },
      { bg: "gold_storm", speaker: "momo", text: "ねえ隊長、なんだか胸のあたりがキュッてするよ。こわいっていうか……すごく哀しい声が奥から聞こえるみたいなの。" },
      { bg: "gold_storm", speaker: "mint", text: "……モモの言う通りだよ。ずっと長いあいだ、ひとりで閉じ込められて暴れ続けてる巨大な『何か』の叫びが、壁を伝わって響いてる。" },
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "leila", text: "感傷に浸る暇はありません。聖堂の外縁から、高純度結晶を纏った中枢親衛体が起動しました！" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "最上層の入り口で足止めを食らうわけにはいかない。陣形を整えて突破しよう。",
        choices: [
          { label: "「ミントとモモの感じた『声』の正体も、必ずこの目で確かめるぞ！」", replySpeaker: "mint", reply: "……うん。隊長の隣なら、どんなに重たい気配でも真っ直ぐ見られるよ。", bondChar: "mint" },
          { label: "「親衛体を一気に蹴散らし、ノクスの待つ祭壇へ直行する！」", replySpeaker: "sylphy", reply: "待ってました！最上階だろうが、俺が一番乗りで風穴を開けてやるぜ！", bondChar: "sylphy" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep24", chapter: "第二十四話", title: "聖堂の結晶親衛体", subtitle: "中枢外縁・超高密度結晶甲虫迎撃戦",
    reqClear: "ch6_ep23", battleEnemyId: "crystal_beetle", reward: { gems: 620, credits: 76000, books: 96, cores: 25 },
    scenes: [
      { bg: "powerplant", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "アーク・コアの余剰光を直接取り込み、白銀と紫に輝く結晶親衛体が聖堂の通路を塞ぐように展開した！" },
      { bg: "powerplant", speaker: "haruto", text: "おいおい、硬さも重さも外門の奴らとは別格だぜ！中途半端な一撃じゃ弾き返されるぞ！" },
      { bg: "powerplant", speaker: "koharu", text: "大丈夫、あたしの重槌なら絶対砕けるよ！防御を固めた瞬間に崩しを叩き込もう！" },
      { bg: "powerplant", speaker: "noah", text: "床のエネルギー回路と同期しているようです。体勢を崩せば供給が一瞬止まります、そこが最大の好機です！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "中枢親衛体を粉砕せよ！総員、戦闘開始！" }
    ]
  },
  {
    id: "ch6_ep25", chapter: "第二十五話", title: "百年前の真実と『共鳴』の秘密", subtitle: "中枢記録の間・初代調停者の遺言",
    reqClear: "ch6_ep24", battleEnemyId: null, reward: { gems: 600, credits: 74000, books: 96, cores: 25 },
    scenes: [
      { bg: "frost_lab", bgm: "story", speaker: "narrator", text: "親衛体を突破した先の小聖堂で、隊長の持つ『起動キー』が突然強く脈打ち、空間の中央に百年前の立体記録映像を投影し始めた。" },
      { bg: "frost_lab", sfx: "comm", fx: "flash", speaker: "narrator", text: "映像に映し出されたのは、崩れゆく塔の中で制御盤にしがみつく、白衣を纏ったかつての科学者たちの姿だった。" },
      { bg: "frost_lab", speaker: "narrator", text: "『……記録を残す。アーク・スパイアの暴走は外部からの災厄ではない。星の地脈から過剰にエネルギーを吸い上げ続けた結果、星の自浄作用が反転し、すべてを還す瘴霧——『ゼロ』を生んでしまったのだ』" },
      { bg: "frost_lab", speaker: "aoi", text: "そんな……！ミアズマも霧獣も、かつての人類が星から奪いすぎたことで生まれた、星自身の拒絶反応だったんですか……！？" },
      { bg: "frost_lab", speaker: "narrator", text: "『我々は塔の最上部を方舟として切り離し、人類を逃がすことしかできなかった。だが、希望は一つ残した。星と人とを再び繋ぐ『調停の共鳴因子』を、未来を生きる誰かの血脈へ託したのだ』" },
      { bg: "frost_lab", speaker: "chloe", text: "……っ！隊長、解析データの波形を見てください！起動キーが反応している共鳴波長は、隊長自身の生体波形と完全に一致しています！" },
      { bg: "frost_lab", speaker: "valeria", text: "道理で……あなたが指揮を執るだけで、なぜ私たちが属性の垣根を越えてここまで強い連携を紡げるのか、ずっと不思議でしたわ。" },
      { bg: "frost_lab", speaker: "ran", text: "隊長は、かつての過ちを終わらせ、星と人とをもう一度結び直すための『共鳴の鍵』そのものだったのですね。" },
      { bg: "frost_lab", speaker: "lunaria", text: "難しい理屈はよくわかんないけどさ！あんたが特別な血筋だろうが何だろうが、あたしたちがここまでついてきたのは『あんた自身』を信じたからよ！" },
      {
        bg: "frost_lab", speaker: "aoi", text: "ルナリアさんの言う通りです！歴史の重みに押し潰される必要なんてありません。隊長、私たちの気持ちはいつだって一つです！",
        choices: [
          { label: "「過去がどうあれ、今目の前にいる仲間と未来を守るために戦うだけだ」", replySpeaker: "aoi", reply: "はいっ！その真っ直ぐな言葉が、私にとって一番の光です！", bondChar: "aoi" },
          { label: "「みんなの想いが響き合うから『共鳴』なんだ。最後まで力を貸してくれ！」", replySpeaker: "lunaria", reply: "当然でしょ！あたしの炎、あんたのために限界まで燃やしてあげるわよ！", bondChar: "lunaria" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep26", chapter: "第二十六話", title: "玉座へ続く雷光の橋", subtitle: "中枢連絡橋・融光雷竜の最終迎撃",
    reqClear: "ch6_ep25", battleEnemyId: "radiant_wyvern", reward: { gems: 660, credits: 78000, books: 100, cores: 26 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "記録の間を抜け、最奥の祭壇へ真っ直ぐ伸びる光の架け橋へ踏み出した瞬間、頭上の雷雲を裂いて黄金の翼竜が再び襲い掛かってきた！" },
      { bg: "gold_storm", speaker: "melissa", text: "しつこいわね、ノクスったら中枢の予備電源まで翼竜に流し込んでるじゃない！" },
      { bg: "gold_storm", speaker: "celestia", text: "橋の上は遮蔽物がありません。先手を取って翼の帯電器官を撃ち抜き、一気に墜とします。" },
      { bg: "gold_storm", speaker: "fiona", text: "回復と防壁の体制は整っています！息を合わせて駆け抜けましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "光の架け橋を突破せよ！迎撃開始！" }
    ]
  },
  {
    id: "ch6_ep27", chapter: "第二十七話", title: "黒幕との邂逅・ドクター・ノクス", subtitle: "ゼロの玉座前・歪んだ救済論",
    reqClear: "ch6_ep26", battleEnemyId: null, reward: { gems: 620, credits: 76000, books: 98, cores: 26 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", speaker: "narrator", text: "架け橋を渡り切った先に広がる広大な玉座の間。その中央、巨大な黒い繭のように脈打つ封印球体の前で、白衣の裾を揺らして立つ一人の男が振り返った。" },
      { bg: "gold_storm", speaker: "narrator", text: "映像でも通信でもない——ついに姿を現した、すべての黒幕『ドクター・ノクス』だった。" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『……よくぞここまで辿り着いた、第7小隊。そして百年前の『調停の因子』を宿す若き指揮官よ』" },
      { bg: "gold_storm", speaker: "ran", text: "ドクター・ノクス……！ついに追い詰めました。今すぐ封印球体から離れ、アーク・スパイアの制御権を返しなさい！" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『追い詰めた？笑わせるな。君たちが記録の間で見た通り、人類は一度この星を壊したのだ。方舟へ逃げ込んだ後も、議会は利権争いに明け暮れ、地上の浄化などとうに放棄した』" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『どれほど浄化ビーコンを灯そうと、愚かな人の性が変わらぬ限り、同じ滅びが繰り返される。ならば『ゼロ』の力で一度すべてを白紙へ還し、ミアズマと共生できる完全な新人類へ強制進化させるほかないのだ！』" },
      { bg: "gold_storm", speaker: "valeria", text: "……哀れな方ですわね、ドクター。あなたは未来を信じることが怖くなり、人の可能性ごと切り捨ててしまっただけですわ。" },
      { bg: "gold_storm", speaker: "crow", text: "へっ、立派な理屈を並べてやがるが、要は『誰も信じられなくなった臆病者』の独りよがりじゃねぇか。" },
      { bg: "gold_storm", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "ドクター・ノクス『……ならば、その脆弱な絆とやらが私の造り上げた進化の刃にどこまで耐えられるか、この玉座の前で証明してみせろ！』" }
    ]
  },
  {
    id: "ch6_ep28", chapter: "第二十八話", title: "氷結の守護者・進化の試練", subtitle: "玉座前広間・中枢強化型融光マンモス戦",
    reqClear: "ch6_ep27", battleEnemyId: "radiant_mammoth", reward: { gems: 680, credits: 82000, books: 102, cores: 27 },
    scenes: [
      { bg: "frost_field", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ノクスが制御盤を叩くと、玉座の床が開き、『ゼロ』の波動を直接注ぎ込まれた強化型『ラディアント・マンモス』が冷気の嵐とともにせり上がってきた！" },
      { bg: "frost_field", speaker: "rikka", text: "ゼロの波動が混ざり、氷の硬度がこれまでとは比べ物になりません！炎属性と崩し札で一気に装甲を割る必要があります！" },
      { bg: "frost_field", speaker: "iris", text: "何度氷の壁を並べようと無駄だ！私の紅蓮の剣で、ノクスの妄執ごと焼き斬ってやる！" },
      { bg: "frost_field", speaker: "lily", text: "冷気の衝撃波は私がすべて受け止めます！皆さん、迷わず踏み込んでください！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "ノクスの第一の刺客を打ち倒せ！戦闘開始！" }
    ]
  },
  {
    id: "ch6_ep29", chapter: "第二十九話", title: "不完全だからこそ手を繋ぐ", subtitle: "玉座前広間・第7小隊の答え",
    reqClear: "ch6_ep28", battleEnemyId: null, reward: { gems: 620, credits: 78000, books: 100, cores: 26 },
    scenes: [
      { bg: "gold_storm", bgm: "story", speaker: "narrator", text: "凍てつく巨獣が霧散してもなお、ノクスの瞳に宿る冷徹な光は揺らいでいなかった。むしろ玉座の奥で、封印球体の鼓動が一段と速まっていく。" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『見事な連携だ。だが、どれほど君たちが優れていようと、地上に残る大半の人間は弱く、迷い、過ちを犯す。それをどう救うと言うのだ？』" },
      { bg: "gold_storm", speaker: "aoi", text: "……確かに、私たちだって完璧じゃありません。何度も怖くなって、失敗して、立ち止まりそうになりました。" },
      { bg: "gold_storm", speaker: "aoi", text: "でも、一人では越えられない壁を、誰かが隣で手を差し伸べてくれたから越えてこられたんです！弱くて不完全だからこそ、人は手を取り合って変わっていけるんです！" },
      { bg: "gold_storm", speaker: "serina", text: "そうです。痛みを知るからこそ、誰かの傷に寄り添う歌が生まれるんです。すべてを塗り替えてしまった世界に、本当の希望なんてありません！" },
      { bg: "gold_storm", speaker: "sakura", text: "ヴェルデ平原でも、雪原でも、カルデラでも……私たちが歩いた跡にはちゃんと新しい芽が吹いています。星は、まだ私たちを見放してなんかいません！" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "仲間たちの言葉が玉座の間に響き渡る。ノクスへ向けて、第7小隊としての最後の答えを突きつけた。",
        choices: [
          { label: "「人が人のままで生きられる明日を、俺たちの手で必ず証明してみせる！」", replySpeaker: "valeria", reply: "ええ！その証明の証人となるのは、この空の下に生きるすべての人々ですわ！", bondChar: "valeria" },
          { label: "「お前の孤独な絶望はここで終わらせる。もう誰にも未来は奪わせない！」", replySpeaker: "kaede", reply: "迷い無き一言、見事にございます。我が刃も最後まで共に！", bondChar: "kaede" }
        ]
      },
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "ドクター・ノクス『……耳障りな理想論だ！ならば、炎帝の業火でその甘い夢ごと焼き尽くしてくれる！』" }
    ]
  },
  {
    id: "ch6_ep30", chapter: "第三十話", title: "業火の防壁を焼き抜け", subtitle: "玉座前広間・中枢強化型融光炎帝竜戦",
    reqClear: "ch6_ep29", battleEnemyId: "radiant_salamander", reward: { gems: 700, credits: 84000, books: 104, cores: 28 },
    scenes: [
      { bg: "caldera", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ノクスの激情に応えるように、玉座の間が灼熱の炎に包まれ、強化型『ラディアント・サラマンダー』が凄まじい熱波を放って立ち塞がった！" },
      { bg: "caldera", speaker: "marina", text: "熱気がさっきの比じゃないよ！でも、私の蒼海の障壁と水流があれば絶対に押し負けない！" },
      { bg: "caldera", speaker: "mikoto", text: "極氷の陣、展開いたします。炎の暴威を凍らせ、隊長たちの勝機を拓きましょう！" },
      { bg: "caldera", speaker: "yuzu", text: "水脈の力も全開だよぉ！みんなで息を合わせて押し切ろうっ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "業火の防壁を打ち砕き、ノクスへ迫れ！" }
    ]
  },
  {
    id: "ch6_ep31", chapter: "第三十一話", title: "五つの領域、響き合う光", subtitle: "玉座の間・地上と方舟からの大共鳴",
    reqClear: "ch6_ep30", battleEnemyId: null, reward: { gems: 660, credits: 80000, books: 102, cores: 27 },
    scenes: [
      { bg: "gold_storm", bgm: "story", sfx: "gift", fx: "flash", speaker: "narrator", text: "炎帝竜が崩れ落ちた瞬間、玉座の天井を覆っていた厚い暗雲を突き破り、地上の五方向から眩い蒼光の柱が天蓋の塔へ集束した！" },
      { bg: "gold_storm", speaker: "chloe", text: "あっ……！見てください、隊長！ヴェルデ平原、フロスト・ピーク、イグニス・カルデラ、アクア・メトロポリス、そして方舟都市リベルタの全ビーコンが同時に最大共鳴を起こしています！" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『馬鹿な……！？各地の浄化ビーコンが自律連動し、アーク・コアの汚染を押し戻しているだと！？』" },
      { bg: "gold_storm", speaker: "chloe", text: "しかも、方舟から市民の皆さんと残ったクリアラー隊員たちが、一斉に浄化炉へ電力を送ってくれています！みんなが私たちへ光を届けてくれているんです！" },
      { bg: "gold_storm", speaker: "belle", text: "水晶玉がまばゆい黄金に輝いていますわ！地上の命も、方舟の願いも、いま一つに響き合っていますの！" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『くっ……計画の狂いなど認めん！この百年の絶望を知る私だけが、世界を正しく導けるのだ……！』" },
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "追い詰められたノクスは、震える手で制御盤の真っ赤な最終解除キーへ手を掛け、同時に中枢の非常回路を叩き割った！" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『セラフ、全リミッター解除・強制再起動！『ゼロ』の覚醒が完了するまで、一秒たりとも奴らを通すな！！』" }
    ]
  },
  {
    id: "ch6_ep32", chapter: "第三十二話", title: "暴走する再臨の翼", subtitle: "玉座直前・限界突破セラフの襲来",
    reqClear: "ch6_ep31", battleEnemyId: null, reward: { gems: 660, credits: 82000, books: 104, cores: 28 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "凄まじい放電とともに、機能を停止していたはずの守護天使『セラフ』が紫と黄金の火花を散らしながら再び宙へ浮かび上がった！" },
      { bg: "gold_storm", speaker: "chloe", text: "危険です！安全装置がすべて焼き切れています！今のセラフは自壊すら厭わず、最大出力の審判光線を連発してきます！" },
      { bg: "gold_storm", speaker: "haruto", text: "ノクスの奴、自分の切り札まで使い捨てにして『ゼロ』を起こす気かよ！くそっ、間に合わせてやる！" },
      { bg: "gold_storm", speaker: "celestia", text: "封印球体の解除カウントダウンが始まっています。一撃一撃に迷いは禁物——最速でセラフを沈めましょう！" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "ここで止めればゼロの完全暴走を防げるかもしれない。全員、限界を超えて踏み込め！",
        choices: [
          { label: "「リリィとクロエで猛攻を捌き、一気に審判コアを貫くぞ！」", replySpeaker: "lily", reply: "承知しました！どれほど凄まじい光線も、一歩も退かずに受け止めます！", bondChar: "lily" },
          { label: "「シルフィとイリスの速攻で、封印が解ける前に叩き伏せる！」", replySpeaker: "sylphy", reply: "任せろ隊長！光の速さでぶち抜いてやるぜ！", bondChar: "sylphy" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep33", chapter: "第三十三話", title: "終末の門番・再臨セラフ死闘", subtitle: "ゼロの玉座・限界突破セラフ撃破戦",
    reqClear: "ch6_ep32", battleEnemyId: "spire_seraph", reward: { gems: 900, credits: 98000, books: 120, cores: 32 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "暴走した六枚の翼が眩い残光を撒き散らし、玉座の間そのものを焼き払おうと審判の光輪が回転する！" },
      { bg: "gold_storm", speaker: "aoi", text: "セラフの最大出力が来ます！防御・回復・崩しの連携を一切切らさず、必ず越えてみせます！" },
      { bg: "gold_storm", speaker: "valeria", text: "雷鳴よ、偽りの審判を打ち砕きなさい！隊長、今こそ私たちの真価を示す時ですわ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "限界突破セラフを討ち倒し、ノクスの暴走を止めろ！！" }
    ],
    epilogue: [
      { bg: "gold_storm", bgm: "tension", sfx: "boom", fx: "flash", speaker: "narrator", text: "凄絶な死闘の果て、限界突破したセラフの機体がついに砕け散り、静かな光の粒となって消え去った。" },
      { bg: "gold_storm", speaker: "ran", text: "やった……！今だ、制御盤を止めるぞ！" },
      { bg: "danger", sfx: "roar", fx: "shake", speaker: "narrator", text: "だが、その一歩が届く直前——玉座の中央に鎮座していた巨大な漆黒の封印球体に、真っ白な亀裂が走った。" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "narrator", text: "ドクター・ノクス『ハハハ……遅かったな、第7小隊！！ 視よ、百年の眠りから目覚めた星の審判——原初の災厄『ゼロ』の降臨だ！！』" },
      { bg: "danger", speaker: "narrator", text: "空間そのものが軋み、虹色の光輪と底知れぬ漆黒の翼を広げた規格外の存在が、ついに玉座の天蓋を突き破って姿を現した——。" }
    ]
  }
];

window.MF_STORY_CH6_B.push(
  {
    id: "ch6_ep34", chapter: "第三十四話", title: "原初の災厄『ゼロ』覚醒", subtitle: "ゼロの玉座・星を覆う漆黒と虹の光輪",
    reqClear: "ch6_ep33", battleEnemyId: null, reward: { gems: 680, credits: 84000, books: 106, cores: 28 },
    scenes: [
      { bg: "danger", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "砕け散った漆黒の封印球体から溢れ出したのは、大気を震わせ、光の法則すら歪める圧倒的な波動だった。" },
      { bg: "danger", speaker: "narrator", text: "天蓋の天井を突き破って浮かび上がったのは、無数の結晶羽根と虹色の光輪、そして深い漆黒の核を宿す原初の災厄——『ゼロ』だった。" },
      { bg: "danger", speaker: "chloe", text: "計測不能……っ！エネルギー出力が従来の融光種の桁を二つ以上超えています！玉座の床ごと空間が歪み始めています！" },
      { bg: "danger", speaker: "aoi", text: "息をするだけで身体が重い……これが、百年前に世界を呑み込んだ災厄の正体……！" },
      { bg: "danger", speaker: "narrator", text: "ドクター・ノクス『素晴らしい……見ろ、この神々しき光の波動を！さあ『ゼロ』よ、我が制御プロトコルに従い、新世界を創世せよ！』" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "narrator", text: "だが、ノクスの呼びかけに応じたのは服従ではなかった。『ゼロ』がひとたび光輪を震わせた瞬間、ノクスの制御盤が火花を散らして吹き飛んだ！" },
      { bg: "danger", speaker: "narrator", text: "ドクター・ノクス『なっ……！？制御コードが弾かれただと！？馬鹿な、私が百年分の理論を注ぎ込んだはずなのに……！』" },
      { bg: "danger", speaker: "mikoto", text: "愚かな……人の手綱で星そのものの怒りを縛れるはずがないのですわ。ゼロはノクスごと、この塔すべてを呑み込むつもりです！" },
      { bg: "danger", speaker: "narrator", text: "ゼロの波動が玉座の周囲から濃密な瘴霧を呼び寄せ、崩壊する空間の裂け目から巨大な深海の幻影が牙を剥いた！" }
    ]
  },
  {
    id: "ch6_ep35", chapter: "第三十五話", title: "崩落する玉座、揺るがぬ盾", subtitle: "玉座外周・ゼロの波動が呼ぶ深淵迎撃戦",
    reqClear: "ch6_ep34", battleEnemyId: "radiant_kraken", reward: { gems: 720, credits: 88000, books: 108, cores: 29 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ゼロの放つ余波が塔のエネルギー網を暴走させ、極大の融光海王の幻影が崩れゆく足場を分断しようと襲い掛かる！" },
      { bg: "aqua_city", speaker: "lily", text: "足場が崩れる前に押し切ります！私の聖壁の後ろに続いてください！" },
      { bg: "aqua_city", speaker: "marina", text: "ゼロへ辿り着く前にここで止まるわけにはいかないよ！深海の波、まとめて断ち切るよっ！" },
      { bg: "aqua_city", speaker: "melissa", text: "高圧雷撃で回路ごと焼き切ってあげるわ！いくわよみんな！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "暴走の余波を突破し、ゼロの懐へ飛び込むぞ！" }
    ]
  },
  {
    id: "ch6_ep36", chapter: "第三十六話", title: "ノクスの誤算と残された良心", subtitle: "崩落する制御壇・託された最後のコード",
    reqClear: "ch6_ep35", battleEnemyId: null, reward: { gems: 680, credits: 86000, books: 106, cores: 29 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "boom", fx: "shake", speaker: "narrator", text: "ゼロの放った光の奔流が制御壇を直撃し、足場を失ったドクター・ノクスが奈落の亀裂へ滑り落ちようとしていた。" },
      { bg: "gold_storm", speaker: "narrator", text: "その腕を寸前で掴み上げたのは、誰よりも先へ飛び込んだ隊長とランだった。" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『……なぜ助ける！？私をこのまま落とせば、お前たちの敵は一人消えるだろうに！』" },
      { bg: "gold_storm", speaker: "ran", text: "勘違いするな、ノクス。お前の罪は方舟と地上の人々の前で正しく裁かれねばならない。ここで逃げさせるわけにはいかないのだ。" },
      { bg: "gold_storm", speaker: "aoi", text: "それに、隊長はどんな相手であっても目の前で落ちゆく命を見捨てたりしません！それが、あなたが見限った『人間の強さ』です！" },
      { bg: "gold_storm", speaker: "narrator", text: "引き上げられたノクスは、白衣の埃を払うこともせず、震える手で懐から一枚の白銀のデータチップを取り出した。" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『……完敗だな。受け取れ。私が解析した『ゼロ』の最終遮断キーと、アーク・コアの逆流防止コードだ』" },
      { bg: "gold_storm", speaker: "chloe", text: "これは……ゼロの外殻バリアを一時的に解除し、浄化回路と直結させるための最上位コードです！本当に私たちが使っていいのですか？" },
      { bg: "gold_storm", speaker: "narrator", text: "ドクター・ノクス『フッ……私には制御できぬ神を、お前たちの言う『絆』とやらで本当に鎮められるのか、最後の実験を見届けてやろう。行け、第7小隊……！』" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "ノクスから受け取った最終コードをクロエへ託す。残る相手は、ただ一つ——原初の災厄『ゼロ』のみだ。",
        choices: [
          { label: "「お前の見損なった『人の未来』を、今ここで証明してみせる」", replySpeaker: "ran", reply: "見事です、隊長！このコードで必ずゼロの障壁を打ち破りましょう！", bondChar: "ran" },
          { label: "「クロエ、遮断コードの展開を頼む。全員で最後の戦場へ向かうぞ！」", replySpeaker: "chloe", reply: "はいっ！絶対に失敗しません、すべての回路を隊長へ繋ぎます！", bondChar: "chloe" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep37", chapter: "第三十七話", title: "全隊員、天蓋に響く誓い", subtitle: "ゼロの玉座・第7クリアラー小隊総力結集",
    reqClear: "ch6_ep36", battleEnemyId: null, reward: { gems: 700, credits: 90000, books: 110, cores: 30 },
    scenes: [
      { bg: "gold_storm", bgm: "story", speaker: "narrator", text: "雲海を完全に切り裂く天蓋の頂。虹と漆黒の光輪を背負う『ゼロ』と向き合い、第7クリアラー小隊の仲間たちが隊長の背後へ一列に並び立った。" },
      { bg: "gold_storm", speaker: "lunaria", text: "ヴェルデ平原から始まって、雪原も溶鉱炉も深海も全部越えてきたのよ。最後の一歩で負けるわけがないわ！" },
      { bg: "gold_storm", speaker: "haruto", text: "おうさ！俺たちの拳も剣も、ここまでずっと隊長と一緒に磨いてきたんだ。全部ぶつけてやるぜ！" },
      { bg: "gold_storm", speaker: "koharu", text: "みんなで笑顔で帰って、また焼きたてのパンを食べる約束だもんね！絶対に負けないよっ！" },
      { bg: "gold_storm", speaker: "momo", text: "隊長、モモの元気ぜんぶあげるっ！いっしょに青い空を取り戻そうね！" },
      { bg: "gold_storm", speaker: "serina", text: "私の歌で、皆さんの心をひとつに繋ぎます。どんな闇も、希望の旋律には勝てませんから。" },
      { bg: "gold_storm", speaker: "celestia", text: "ゼロの弱点部位、完全に捕捉しました。私の全射程を、この一戦に捧げます。" },
      { bg: "gold_storm", speaker: "iris", text: "フッ、原初の災厄を斬り伏せる好機など二度とはない。最高の舞台だ、いくぞ隊長！" },
      { bg: "gold_storm", speaker: "mikoto", text: "千年先まで語り継がれる夜明けを、貴方と共に切り拓きましょう。" },
      { bg: "gold_storm", speaker: "aoi", text: "第7クリアラー小隊、全隊員出撃準備完了！隊長——最後の号令をお願いします！" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "仲間たちの揺るぎない眼差しと、掌で熱く脈打つ起動キーの輝きを感じる。大きく息を吸い込み、天蓋へ叫んだ。",
        choices: [
          { label: "「総員出撃！俺たちの手で、この星に青い空を取り戻すぞ！！」", replySpeaker: "aoi", reply: "了解！！ 第7小隊、全力で参ります！！", bondChar: "aoi" },
          { label: "「誰一人諦めるな！全ての絆を乗せて、原初の災厄を越えるぞ！！」", replySpeaker: "lunaria", reply: "応ッ！！ 行くわよみんな、最後の大勝負だ！！", bondChar: "lunaria" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep38", chapter: "第三十八話", title: "原初の審判・第一波", subtitle: "天蓋頂上・原初の災厄『ゼロ』外殻突破戦",
    reqClear: "ch6_ep37", battleEnemyId: "radiant_zero", reward: { gems: 1000, credits: 110000, books: 130, cores: 35 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ゼロの六対の結晶羽根が開き、天と地を揺るがす原初の咆哮が玉座全体を呑み込んだ！" },
      { bg: "gold_storm", speaker: "chloe", text: "遮断コード送信完了！まずはゼロを覆う外殻と光輪の防御を削り、中心核を露出させましょう！" },
      { bg: "gold_storm", speaker: "valeria", text: "並の攻撃では通りませんわ！属性反応と三連チェイン、部位破壊を惜しみなく叩き込みますわよ！" },
      { bg: "gold_storm", speaker: "sylphy", text: "いくぜ隊長！俺が先陣を切って、あのデカい光輪に風穴を開けてやる！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "原初の災厄『ゼロ』第一戦！外殻を打ち砕け！！" }
    ]
  },
  {
    id: "ch6_ep39", chapter: "第三十九話", title: "星の哀しみ、人の祈り", subtitle: "外殻崩壊・ゼロの核に宿る記憶",
    reqClear: "ch6_ep38", battleEnemyId: null, reward: { gems: 720, credits: 92000, books: 112, cores: 30 },
    scenes: [
      { bg: "gold_storm", bgm: "story", sfx: "flash", fx: "flash", speaker: "narrator", text: "激しい攻防の末、ゼロを覆っていた漆黒の外殻が大きく砕け散った。露出した中心核から溢れ出したのは、破壊の衝動ではなく、言葉にならぬ深い哀しみの響きだった。" },
      { bg: "gold_storm", speaker: "mint", text: "……っ、聞こえたよ隊長。ゼロは、世界を滅ぼしたくて暴れてるんじゃない……。" },
      { bg: "gold_storm", speaker: "belle", text: "水晶玉に映っていますわ。百年前に傷つけられた星の地脈が、これ以上奪われないよう必死に身を護り続けた結果……悲鳴が形になった姿なのですわね。" },
      { bg: "gold_storm", speaker: "sakura", text: "ずっと長いあいだ、痛みと孤独の中で叫び続けていたんですね……。" },
      { bg: "gold_storm", speaker: "serina", text: "ならば、私たちの戦いはただ滅ぼすためじゃありません。この苦しみを終わらせ、もう一度星と人が手を取り合うための『調停』なのですね。" },
      { bg: "gold_storm", speaker: "chloe", text: "隊長！ゼロの中心核が完全に露出した今なら、隊長の『共鳴因子』と起動キーをアーク・コアへ繋ぎ、瘴霧を丸ごと清らかな大気へ還元できます！" },
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "だがその瞬間、傷ついた本能が最後の拒絶反応を起こし、ゼロの中心核が眩い白銀と深紅の暴走光へ変貌した！" },
      { bg: "gold_storm", speaker: "kaede", text: "最後の荒波が参ります。この激流を越えてこそ、真の鎮魂と夜明けが訪れますわ。" }
    ]
  },
  {
    id: "ch6_ep40", chapter: "第四十話", title: "蒼穹の共鳴・最終形態", subtitle: "天蓋頂上・全開拓領域の光が一つに",
    reqClear: "ch6_ep39", battleEnemyId: null, reward: { gems: 760, credits: 96000, books: 116, cores: 32 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "gift", fx: "flash", speaker: "narrator", text: "暴走するゼロの嵐に押し戻されかけたその時——隊長の胸元で『起動キー』が太陽のように燃え上がり、小隊全員のアーク結晶と激しく共鳴した！" },
      { bg: "gold_storm", speaker: "narrator", text: "地上の五つの浄化ビーコンと、空に浮かぶ方舟都市リベルタから放たれた蒼い光条が、天蓋の頂に立つ第7小隊の背中へ降り注ぐ。" },
      { bg: "gold_storm", speaker: "fiona", text: "身体の奥から温かい力が溢れてきます……！傷も疲れも、みんなの祈りが癒やしてくれています！" },
      { bg: "gold_storm", speaker: "noah", text: "すべての環境データとエネルギー軌道が一点に収束しました。今ならゼロの最終形態とも真っ向から渡り合えます！" },
      { bg: "gold_storm", speaker: "crow", text: "へっ、方舟の連中も地上の仲間も、みーんな俺たちに賭けてやがる。かっこ悪いところは見せられねぇな！" },
      { bg: "gold_storm", speaker: "yuzu", text: "あたしの水脈も、みんなの炎も氷も雷も風も煌も……全部がひとつに繋がってるよ隊長！" },
      {
        bg: "gold_storm", speaker: "aoi", text: "これが本当に最後の戦いです！隊長、すべての想いを乗せてゼロの核を浄化しましょう！",
        choices: [
          { label: "「みんなの力と祈りを俺に預けてくれ！必ず未来を掴み取る！」", replySpeaker: "serina", reply: "すべて預けます、隊長さん！希望の歌よ、星の果てまで届いて！", bondChar: "serina" },
          { label: "「第7小隊・最終決戦！一撃も悔いを残さず、出し切るぞ！！」", replySpeaker: "iris", reply: "ああ、生涯最高の一閃をここで刻んでやろう！！", bondChar: "iris" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep41", chapter: "第四十一話", title: "天蓋の最終決戦『原初の災厄ゼロ』", subtitle: "第六章クライマックス・真の最終決戦",
    reqClear: "ch6_ep40", battleEnemyId: "radiant_zero", reward: { gems: 2000, credits: 200000, books: 200, cores: 50 },
    scenes: [
      { bg: "danger", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "天蓋の空を割り、全力を解き放った原初の災厄『ゼロ』が最後の審判を降す！雲海が割れ、星々の光と瘴霧の嵐が激突する！" },
      { bg: "danger", speaker: "aoi", text: "来ます、隊長！！ チャージの大技には防壁と崩しを、隙ができたら三連チェインとEX必殺をすべて叩き込みましょう！" },
      { bg: "danger", speaker: "lunaria", text: "あたしたちの物語を、こんなところで終わらせない！焼き尽くして、照らし出してやるわ！！" },
      { bg: "danger", speaker: "mikoto", text: "氷華よ、星々の祈りよ——この一撃にすべてを乗せて！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "これが最後の一戦だ！！ 原初の災厄『ゼロ』を浄化し、世界を解き放て！！" }
    ],
    epilogue: [
      { bg: "gold_storm", bgm: "story", sfx: "boom", fx: "flash", speaker: "narrator", text: "六つの属性と仲間全員の想いを重ねた最後の一撃が、ゼロの中心核を真っ直ぐに貫いた。" },
      { bg: "gold_storm", sfx: "gift", fx: "flash", speaker: "narrator", text: "激しい閃光のあと、ゼロを包んでいた漆黒の瘴霧が嘘のように溶け去り、残された純白の光球が穏やかな音色を奏でて隊長の掌の起動キーへと吸い込まれていく。" },
      { bg: "gold_storm", speaker: "mint", text: "……消えたよ。ううん、違う……苦しんでた声が、静かに『ありがとう』って笑って、星の大地へ還っていった……。" },
      { bg: "gold_storm", speaker: "aoi", text: "やった……やったんですね、隊長！！ 私たち、本当にやり遂げたんです……！！" }
    ]
  },
  {
    id: "ch6_ep42", chapter: "第四十二話", title: "霧の晴れる朝", subtitle: "アーク・スパイア頂上・百年ぶりの青空",
    reqClear: "ch6_ep41", battleEnemyId: null, reward: { gems: 800, credits: 100000, books: 120, cores: 30 },
    scenes: [
      { bg: "gold_storm", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "隊長が起動キーをメイン・アーク・コアへ接続すると、天蓋の塔全体から清らかな蒼い光の波紋が放たれ、地平線の果てまで広がっていった。" },
      { bg: "gold_storm", speaker: "narrator", text: "百年のあいだ大地を覆い尽くしていた厚く重苦しい紫の瘴霧が、波紋に触れた端から次々とほどけ、澄み渡る真っ青な空が姿を現す。" },
      { bg: "gold_storm", speaker: "momo", text: "見て見てっ、隊長！！ 空が……空がすっごく真っ青だよ！！ 雲も真っ白でふわふわしてる！！" },
      { bg: "gold_storm", speaker: "marina", text: "あははっ、見てよ水平線……！おばあちゃんが語ってくれた、空と同じくらい青い海が本当にあるよ……！" },
      { bg: "gold_storm", speaker: "sakura", text: "暖かい風が吹いています。瘴気の匂いがしない、土と草の匂いがする本物の春の風です……。" },
      { bg: "gold_storm", speaker: "chloe", text: "全世界のミアズマ濃度、急速に低下中！アーク・スパイア本来の『大気再生プラント』機能が完全に復旧しました！" },
      { bg: "gold_storm", speaker: "valeria", text: "……美しいですわね。どれほど苦しい戦いを重ねてきても、この一瞬の青空を見るためだったと思えば、すべてが報われますわ。" },
      { bg: "gold_storm", speaker: "lunaria", text: "ふふ……ちょっと目にゴミが入ったみたい。あんた、こっち見ないでよね、隊長。" },
      { bg: "gold_storm", speaker: "aoi", text: "私たちは今、百年分の夜を越えたんですね。……おめでとうございます、隊長。そして、ここまで導いてくれて本当にありがとうございました。" }
    ]
  },
  {
    id: "ch6_ep43", chapter: "第四十三話", title: "地上に降り立つ方舟", subtitle: "ヴェルデ平原・リベルタ再接続と新たな時代",
    reqClear: "ch6_ep42", battleEnemyId: null, reward: { gems: 800, credits: 100000, books: 120, cores: 30 },
    scenes: [
      { bg: "camp_dusk", bgm: "home", speaker: "narrator", text: "数日後。青空の下、雲を割ってゆっくりと高度を下げてきた方舟都市リベルタが、アーク・スパイアの接続ドックと百年の時を経て再び一つに結ばれた。" },
      { bg: "camp_dusk", speaker: "narrator", text: "開放されたタラップから、大勢の市民たちが恐る恐る、そして歓声を上げながら生まれて初めて『自分の足で大地』へ降り立っていく。" },
      { bg: "camp_dusk", speaker: "ran", text: "中央議会の強硬派はすべて解任され、市民代表による新しい復興委員会が発足しました。方舟と地上が共に歩む時代が、今日から始まります。" },
      { bg: "camp_dusk", speaker: "leila", text: "……なお、ドクター・ノクスは自ら出頭し、すべての研究データと浄化技術の引き渡しに応じた上で、法廷の裁きを受ける道を選びました。" },
      { bg: "camp_dusk", speaker: "narrator", text: "護送車へ乗り込む直前、遠くでこちらを振り返ったノクスは、青空を見上げてただ一言『……見事な実験結果だったよ』と静かに呟いたという。" },
      { bg: "camp_dusk", speaker: "kaede", text: "さあさあ、難しいお話はそこまで！今日は地上の緑の下で、方舟のみんなも交えた大祝勝会だよ！お肉もパンも山ほど焼いたからね！" },
      { bg: "camp_dusk", speaker: "haruto", text: "よっしゃあ！食うぞーっ！ポチもタマもロボ隊員のみんなも、今日は遠慮なしだぜ！" },
      { bg: "camp_dusk", speaker: "koharu", text: "隊長さん、焼きたての特製記念パン、一番にどうぞっ！" },
      { bg: "camp_dusk", speaker: "serina", text: "青空の下で歌うのって、こんなに気持ちいいんですね♪ みんなの笑顔が、どんな宝石より輝いています！" }
    ]
  },
  {
    id: "ch6_ep44", chapter: "第四十四話", title: "ミアズマ・フロンティア——新しい地平へ", subtitle: "第六章完結・蒼穹を拓きし開拓者たち",
    reqClear: "ch6_ep43", battleEnemyId: null, reward: { gems: 2400, credits: 250000, books: 220, cores: 60 },
    scenes: [
      { bg: "camp_dusk", bgm: "home", speaker: "narrator", text: "祝勝会の喧騒が心地よく響く夕暮れ。緑の風吹き抜ける丘の上で、第7クリアラー小隊の仲間たちは晴れ渡った地平線を見つめていた。" },
      { bg: "camp_dusk", speaker: "chloe", text: "アーク・スパイアの浄化網は順調に広がっていますが、まだ海の向こうや未踏の大陸には、古いミアズマの残滓や未知の遺跡がたくさん眠っているようです。" },
      { bg: "camp_dusk", speaker: "sylphy", text: "へっ、最高じゃねぇか！まだ誰も走ったことのない新しい地平が、こんなにも広く待ってるってことだろ！" },
      { bg: "camp_dusk", speaker: "melissa", text: "旧文明を超える新しい技術だって、これからいくらでも創れるわよ！ワクワクしてきたわ！" },
      { bg: "camp_dusk", speaker: "lily", text: "平和になっても、私の盾は皆さんの笑顔を守るためにあり続けます。" },
      { bg: "camp_dusk", speaker: "rikka", text: "どんな季節が巡ってきても、この小隊の仲間と一緒なら温かく過ごせそうです。" },
      { bg: "camp_dusk", speaker: "aoi", text: "ねえ、隊長。私たちの『瘴霧を晴らす旅』はここで一つの区切りを迎えましたけれど……これからも、ずっと第7小隊の隊長でいてくれますよね？" },
      {
        bg: "camp_dusk", speaker: "protagonist", text: "澄み渡る空と、振り返れば笑顔で待っている最高の仲間たち。新しい地平を見据えて、力強く頷いた。",
        choices: [
          { label: "「もちろんだ。これからも全員で、まだ見ぬ新しい地平を開拓し続けよう！」", replySpeaker: "aoi", reply: "はいっ！どこまでも、いつまでも、隊長の隣で歩み続けます！", bondChar: "aoi" },
          { label: "「俺たちの冒険はここからが本番だ。さあ、次の空へ踏み出そう！」", replySpeaker: "lunaria", reply: "ふふっ、そうこなくっちゃね！行くわよ、最高の指揮官！" , bondChar: "lunaria" }
        ]
      },
      { bg: "gold_storm", sfx: "gift", fx: "flash", speaker: "narrator", text: "霧は晴れ、空は蒼く開かれた。人と星が再び手を取り合う新たな時代の幕開け——第7クリアラー小隊の物語は、果てしない地平線の先へと続いていく。" }
    ]
  }
);
