// =========================================================
// 🌸🤍 3月（セリーナ主役）＆ 4月（リリィ主役）大型特別作戦
//    イベント本体・限定戦術カード12種・重厚長編物語12話・EXボス連動
// =========================================================
(function initMarAprEvents() {
  if (!window.MF_EVENTS_DATA) return;
  window.MF_EVENTS_DATA.SEASONAL_CARDS = window.MF_EVENTS_DATA.SEASONAL_CARDS || [];
  window.MF_EVENTS_DATA.EVENTS = window.MF_EVENTS_DATA.EVENTS || [];

  // ---------- 1. 3月・4月解禁の新戦術カード（全12種） ----------
  const MAR_APR_CARDS = [
    // --- 2027年3月（桜風・鎮魂の旋律） ---
    { releaseDate: "2027-03-01", id: "ev_03_1", rarity: "R",   name: "初桜のそよ風前奏",       type: "buff",   element: "wind",  cost: 0, icon: "🌸", draw: 1, exGain: 18, summary: "🍃0コス1ドロー＋EX+18%", desc: "春一番とともに奏でる軽やかな前奏。手札を巡らせつつEXゲージを溜める。" },
    { releaseDate: "2027-03-01", id: "ev_03_2", rarity: "SR",  name: "花びら舞う癒やしの独唱", type: "heal",   element: "wind",  cost: 1, icon: "🎵", healRatio: 0.34, shield: 0.65, summary: "💚34%回復＋🛡️風の防壁", desc: "透き通る独唱が傷を癒やし、花吹雪の帳で小隊を優しく包み込む。" },
    { releaseDate: "2027-03-11", id: "ev_03_3", rarity: "SR",  name: "桜嵐・風刃カデンツァ",   type: "attack", element: "wind",  cost: 2, icon: "🌪️", power: 2.45, stagger: 30, draw: 1, summary: "🍃風245%＋崩し＋1ドロー", desc: "鋭い旋律とともに無数の風刃が敵を刻み、次の展開へと手札を繋ぐ。" },
    { releaseDate: "2027-03-11", id: "ev_03_4", rarity: "SR",  name: "響鳴する残響の障壁",     type: "guard",  element: "arc",   cost: 1, icon: "🎼", shield: 1.2, counterMult: 2.4, summary: "🛡️大防壁＋🪞240%反撃", desc: "音の波紋を結晶化させた障壁。敵の猛攻を美しい共鳴波で弾き返す。" },
    { releaseDate: "2027-03-21", id: "ev_03_5", rarity: "SSR", name: "【桜風】天翔ける鎮魂の嵐", type: "attack", element: "wind", cost: 2, icon: "🌺", power: 3.25, shredTurns: 3, exGain: 32, draw: 1, summary: "👑風325%＋防御DOWN＋EX32", desc: "花嵐の頂点から放たれる鎮魂の暴風。敵の守りを砕き戦局を一気に傾ける。" },
    { releaseDate: "2027-03-21", id: "ev_03_6", rarity: "SSR", name: "【桜風】約束の春風シンフォニー", type: "heal", element: "wind", cost: 1, icon: "🎻", healRatio: 0.48, apGain: 1, nextAtkMult: 1.7, summary: "👑実質0コス48%回復＋次撃1.7倍", desc: "小隊全員の想いが響き合う交響曲。傷を癒やしながら次の一撃を極限まで高める。" },

    // --- 2027年4月（純白・結晶の聖域） ---
    { releaseDate: "2027-04-01", id: "ev_04_1", rarity: "R",   name: "新緑の結晶バックラー",   type: "guard",  element: "arc",   cost: 0, icon: "🤍", shield: 0.72, draw: 1, summary: "🛡️0コス防壁＋1ドロー", desc: "澄んだ結晶の盾を瞬時に展開し、体勢を整えながら手札を引く。" },
    { releaseDate: "2027-04-01", id: "ev_04_2", rarity: "SR",  name: "白百合の号令陣",         type: "buff",   element: "arc",   cost: 1, icon: "⚜️", shield: 0.8, nextAtkMult: 1.55, exGain: 22, summary: "🛡️防壁＋次撃1.55倍＋EX22", desc: "純白の旗印のもと小隊の士気を高め、攻防一体の陣形を敷く。" },
    { releaseDate: "2027-04-11", id: "ev_04_3", rarity: "SR",  name: "聖結晶・破砕ランス",     type: "break",  element: "arc",   cost: 1, icon: "🔱", power: 1.65, stagger: 50, guardBreakMult: 2.65, summary: "💥煌崩し2.65倍＋大スタガー", desc: "一点に収束させた聖光の槍。強固な装甲や大技の溜めを貫き砕く。" },
    { releaseDate: "2027-04-11", id: "ev_04_4", rarity: "SR",  name: "清泉の聖域リペア",       type: "heal",   element: "water", cost: 1, icon: "💧", healRatio: 0.36, draw: 1, summary: "💚36%回復＋1ドロー", desc: "開拓村の清らかな湧水を模した癒やしの術。継戦能力を大きく支える。" },
    { releaseDate: "2027-04-21", id: "ev_04_5", rarity: "SSR", name: "【純白】不落の白百合イージス", type: "guard", element: "arc", cost: 1, icon: "🛡️", shield: 1.85, counterMult: 2.8, healRatio: 0.25, summary: "👑極大聖壁＋280%反撃＋25%回復", desc: "決して折れぬ誓いが結んだ純白の聖域。あらゆる災厄を退け強烈な反撃を返す。" },
    { releaseDate: "2027-04-21", id: "ev_04_6", rarity: "SSR", name: "【純白】星晶審判の聖光槍", type: "attack", element: "arc", cost: 2, icon: "🌟", power: 3.35, stagger: 45, shredTurns: 3, shield: 0.85, summary: "👑煌335%＋防御DOWN＋🛡️防壁", desc: "天より降り注ぐ純白の聖光槍。破格の威力と守護を同時に体現する切り札。" }
  ];

  MAR_APR_CARDS.forEach(card => {
    if (!window.MF_EVENTS_DATA.SEASONAL_CARDS.some(c => c.id === card.id)) {
      window.MF_EVENTS_DATA.SEASONAL_CARDS.push(card);
    }
  });

  // ---------- 2. 3月・4月の大型特別作戦本体 ----------
  const MAR_APR_EVENTS = [
    // =====================================================
    // 2027年3月：セリーナ主役『桜風の鎮魂歌』
    // =====================================================
    {
      id: "ev_2027_03",
      monthLabel: "2027年3月・特別作戦",
      icon: "🌸",
      title: "桜風の鎮魂歌〜廃墟に芽吹く約束の旋律〜",
      subtitle: "百年前の旧音楽堂に響く不協和音——春風の歌姫が紡ぐ再生の調べ",
      start: "2027-03-01",
      end: "2027-03-31",
      currencyName: "桜風の音片",
      currencyIcon: "🌸",
      bannerBg: "linear-gradient(135deg, #4f203d, #9b3d68, #28665a)",
      bonusChars: [
        { id: "serina", bonus: 50 },
        { id: "sylphy", bonus: 30 },
        { id: "sakura", bonus: 20 },
        { id: "fiona",  bonus: 20 }
      ],
      exBosses: ["radiant_behemoth", "radiant_wyvern", "spire_seraph"],
      phases: [
        { num: 1, unlockDate: "2027-03-01", label: "第1弾（3/1〜）", newCards: ["ev_03_1", "ev_03_2"] },
        { num: 2, unlockDate: "2027-03-11", label: "第2弾（3/11〜）", newCards: ["ev_03_3", "ev_03_4"] },
        { num: 3, unlockDate: "2027-03-21", label: "第3弾（3/21〜）", newCards: ["ev_03_5", "ev_03_6"] }
      ],
      stories: [
        {
          id: "e03_s1", phase: 1, title: "第一話：雪解けの風に混じる不協和音",
          rewardMedals: 60, rewardGems: 140,
          scenes: [
            { bg: "verde_morning", bgm: "home", speaker: "narrator", text: "三月。厳しい冬を越えたヴェルデ平原の丘陵に、百年前の生き残りである巨大な古桜が淡い蕾を膨らませ始めていた。" },
            { bg: "verde_morning", speaker: "sakura", text: "見てください、隊長！あの古桜、今年もちゃんと蕾をつけてくれましたよ。雪の下でずっと春を待っていたんですね。" },
            { bg: "verde_morning", speaker: "serina", text: "本当ですね……なんて健気で優しい色なのでしょう。この風が吹くと、私まで胸の奥から自然と旋律が湧き上がってきます。" },
            { bg: "verde_morning", speaker: "fiona", text: "セリーナさんの歌を聴くと、開拓で疲れた隊員さんたちもすぐ穏やかな表情になりますね。春に向けてまた演奏会を開いていただけませんか？" },
            { bg: "verde_morning", speaker: "serina", text: "ふふ、喜んで。……でも、少しだけ気になることがあるんです。昨夜から、古桜の丘のさらに奥——旧音楽堂の廃墟の方から、耳鳴りのような低い音が風に混じって聞こえるのです。" },
            { bg: "verde_morning", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "chloe", text: "セリーナさんの耳は正しかったようです！東の廃墟地区で異常な低周波振動を観測しました。地下の音響導管に溜まった瘴気が、雪解け水と反応して不協和音を撒き散らしています！" },
            { bg: "verde_morning", speaker: "aoi", text: "その振動に当てられた周辺の霧獣たちが、激しく興奮して丘陵地帯へ押し寄せてきています！放っておけば、せっかくの古桜もキャンプも危ないです！" },
            { bg: "verde_morning", speaker: "serina", text: "……百年前の人々が、音楽を愛して建てた場所が瘴気の巣になっているなんて。隊長、私にも同行させてください。音の乱れは、私の声で必ず鎮めてみせます。" },
            {
              bg: "verde_morning", speaker: "protagonist", text: "静かな決意を瞳に宿すセリーナと、警戒態勢に入った小隊の仲間たち。東の廃墟へ向けた調査・鎮圧作戦を命じる。",
              choices: [
                { label: "「セリーナの耳と歌声が頼りだ。一緒に旧音楽堂の異変を止めよう」", replySpeaker: "serina", reply: "ありがとうございます、隊長。私の旋律が、必ず道しるべになってみせます。", bondChar: "serina" },
                { label: "「サクラとフィオナは後方の護衛を頼む。古桜の丘を絶対に荒らさせるな」", replySpeaker: "sakura", reply: "はい！せっかく芽吹いた春の命、私たちがしっかり守り抜きます！", bondChar: "sakura" }
              ]
            },
            { bg: "verde_morning", speaker: "narrator", text: "淡い桜の花びらが舞う中、第7クリアラー小隊は不気味な低音が響く旧音楽堂の廃墟へと足を踏み入れた。" }
          ]
        },
        {
          id: "e03_s2", phase: 1, title: "第二話：花吹雪に狂う狼群と歌姫の傷",
          rewardMedals: 70, rewardGems: 140,
          scenes: [
            { bg: "forest_mist", bgm: "tension", speaker: "narrator", text: "旧音楽堂へ続く並木道。枯れ枝と散りかけた桜の蕾を踏み荒らし、目を赤く充血させた雪解け狼の群れが苦しげな唸り声を上げていた。" },
            { bg: "forest_mist", speaker: "mint", text: "……っ、ひどい音だよ。狼たちも怒ってるんじゃない、頭に響く不協和音が痛くて暴れちゃってるんだ……。" },
            { bg: "forest_mist", speaker: "serina", text: "なんて痛ましい……。私が柔らかな風の旋律を流してみます。少しでもあの子たちの苦しみが和らげば——" },
            { bg: "forest_mist", sfx: "roar", fx: "shake", speaker: "narrator", text: "だが、セリーナの優しい歌声が届きかけた瞬間、廃墟の奥から一段と激しい不協和音が轟き、狼群の牙が一斉にセリーナへ向けられた！" },
            { bg: "forest_mist", speaker: "sylphy", text: "危ねぇッ！！ セリーナ、下がってろ！今の連中は理性が完全に飛んでやがる、優しい子守唄だけじゃ止まらねぇぞ！" },
            { bg: "forest_mist", speaker: "narrator", text: "シルフィの疾風が迫る狼を弾き飛ばす。その背中を見つめながら、セリーナの胸に古い苦い記憶が突き刺さった。" },
            { bg: "forest_mist", speaker: "serina", text: "……やはり、無理なのでしょうか。方舟都市で慰問の歌を歌っていた頃も、前線の兵士の方に言われたことがあるのです。『戦場の血と霧の前では、綺麗な歌など何の役にも立たない』と……。" },
            { bg: "forest_mist", speaker: "fiona", text: "そんなことはありません、セリーナさん！今の数秒間、確かに狼たちの動きは鈍りましたし、私たちの耳鳴りも消えていました！" },
            {
              bg: "forest_mist", speaker: "protagonist", text: "俯きかけたセリーナの前へ立ち、不協和音に怯まず真っ直ぐに声を掛けた。",
              choices: [
                { label: "「お前の歌は俺たちの心を支える本物の力だ。恐れずにもっと大きく響かせてくれ」", replySpeaker: "serina", reply: "……っ、隊長……！はい、もう俯きません。私の声で、この霧を晴らしてみせます！", bondChar: "serina" },
                { label: "「シルフィ、前衛で狼の足を止めろ！セリーナの歌が届く空間を俺たちが作る！」", replySpeaker: "sylphy", reply: "へっ、お安い御用だ！歌姫のステージを荒らす無粋な狼どもは俺が片付けてやるぜ！", bondChar: "sylphy" }
              ]
            },
            { bg: "forest_mist", sfx: "boom", fx: "flash", speaker: "narrator", text: "澄み渡る高音の旋律が春の突風を呼び起こし、狼群を覆っていた瘴気の霧を吹き払った。小隊はついに旧音楽堂の重厚な石門へ辿り着いた。" }
          ]
        },
        {
          id: "e03_s3", phase: 2, title: "第三話：百年前の楽譜と苔むす大聖堂",
          rewardMedals: 85, rewardGems: 160,
          scenes: [
            { bg: "ruins_fog", bgm: "story", speaker: "narrator", text: "崩れ落ちた天井から春の陽光が差し込む旧音楽堂の内部。かつて数千人が耳を傾けた客席は濃い緑の苔に覆われ、舞台中央のパイプオルガンから紫の霧が絶えず噴き出していた。" },
            { bg: "ruins_fog", speaker: "noah", text: "……驚くべき構造です。この音楽堂のパイプオルガンは、単なる楽器ではなく、音の共鳴波で空気を清める旧文明の『音響浄化装置』を兼ねていたようです。" },
            { bg: "ruins_fog", speaker: "chloe", text: "なるほど！大瘴厄の時に破損して以来、浄化の旋律が途絶えたせいで、逆に瘴気を増幅する不協和音へ反転してしまっていたんですね！" },
            { bg: "ruins_fog", speaker: "serina", text: "見てください、譜面台の上に……劣化を免れた百年前の楽譜が残っています。『春を待つ者たちへの鎮魂と再生の交響曲』……。" },
            { bg: "ruins_fog", speaker: "narrator", text: "セリーナが震える指でページをめくる。そこには、大瘴厄の迫る最後の日まで地上へ希望を届けようとした音楽家たちの、切実な祈りの音符が綴られていた。" },
            { bg: "ruins_fog", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ゴゴゴゴッ！！ その瞬間、舞台全体を覆っていた巨大な苔の塊がゆっくりと隆起し、音楽堂そのものを守護するかのように『モス・ベヒーモス』が巨体を現した！" },
            { bg: "ruins_fog", speaker: "valeria", text: "オルガンの瘴気を吸い込んで肥大化した主霧獣ですわね！舞台へ近づくには、まずこの巨獣を退けるしかありませんわ！" },
            { bg: "ruins_fog", speaker: "serina", text: "……分かりました。百年前の音楽家たちが途中で筆を折らざるを得なかったこの曲を、私が必ず最後まで歌い切ります。そのためにも、まずは舞台を取り戻しましょう！" },
            {
              bg: "ruins_fog", speaker: "protagonist", text: "巨大な苔の主が前脚を振り上げる。楽譜を胸に抱くセリーナを守り、舞台奪還戦を開始する！",
              choices: [
                { label: "「ヴァレリアとノア、舞台正面の突破口を開いてくれ！」", replySpeaker: "valeria", reply: "承知いたしましたわ！芸術の殿堂を汚す野獣など、一息に薙ぎ払いますわ！", bondChar: "valeria" },
                { label: "「セリーナ、風の旋律で小隊を包んでくれ！全員で一気に押し通るぞ！」", replySpeaker: "serina", reply: "はいっ！百年前の祈りに恥じぬよう、ありったけの想いを込めて歌います！", bondChar: "serina" }
              ]
            },
            { bg: "ruins_fog", sfx: "boom", fx: "flash", speaker: "narrator", text: "激しい攻防の末に苔の巨獣を退け、第7小隊はついに百年前のパイプオルガンが眠る舞台中央へと到達した。" }
          ]
        },
        {
          id: "e03_s4", phase: 2, title: "第四話：夕暮れの調律、戦場で歌う意味",
          rewardMedals: 90, rewardGems: 160,
          scenes: [
            { bg: "camp_dusk", bgm: "story", speaker: "narrator", text: "夕暮れの旧音楽堂。コハルとメリッサが破損したオルガンの送風管を応急修理する傍ら、セリーナは客席の石段に腰掛けて百年前の楽譜を静かに読み込んでいた。" },
            { bg: "camp_dusk", speaker: "koharu", text: "ふぅーっ、これで壊れてたパイプの九割は直ったよ！あとはセリーナちゃんが正しい旋律を吹き込んであげれば、きっと昔みたいに綺麗な風が通るはず！" },
            { bg: "camp_dusk", speaker: "melissa", text: "ただ問題が一つあるわね。このオルガンを再起動すると、強烈な共鳴波が半径数キロに響き渡るわ。……空を飛んでる厄介な連中まで呼び寄せるかもしれないわよ。" },
            { bg: "camp_dusk", speaker: "serina", text: "……それでも、鳴らさなければなりません。先ほど楽譜の余白に、百年前のある指揮者が残した言葉を見つけたのです。" },
            { bg: "camp_dusk", speaker: "serina", text: "『霧がどれほど世界を奪っても、人が歌い、誰かを悼み、明日を願う声だけは奪えない』——その言葉を読んだ時、ずっと私を縛っていた迷いが解けた気がしました。" },
            { bg: "camp_dusk", speaker: "sylphy", text: "へっ、いい言葉じゃねぇか。武器を振るう奴だけが戦ってるわけじゃねぇ。仲間の心を折れさせねぇお前の歌は、どんな大剣より頼もしい武器だよ。" },
            { bg: "camp_dusk", speaker: "aoi", text: "はい！私たちが必ず空の脅威を食い止めますから、セリーナさんは安心して最後まで歌い切ってください！" },
            { bg: "camp_dusk", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "chloe", text: "警告！オルガンの試運転音に反応した超大型の飛行反応が急接近中！……高圧の雷光を纏った融光種『オーバーワイバーン』が音楽堂の上空へ降下してきます！" },
            {
              bg: "camp_dusk", speaker: "serina", text: "来ました……！隊長、百年ぶりの演奏会、これ以上ないほど過酷な舞台になりそうですね。",
              choices: [
                { label: "「最高の観客は俺たちだ。嵐の中でも、お前の歌を星まで届けてやろう」", replySpeaker: "serina", reply: "……はい！貴方が見届けてくれるなら、どんな雷鳴にも私の声は負けません！", bondChar: "serina" },
                { label: "「全員、対空迎撃態勢！セリーナの舞台に指一本触れさせるな！」", replySpeaker: "aoi", reply: "了解です！第7小隊、総員で音楽堂の空を守り抜きます！", bondChar: "aoi" }
              ]
            }
          ]
        },
        {
          id: "e03_s5", phase: 3, title: "第五話：雷鳴を裂く桜嵐の交響曲",
          rewardMedals: 110, rewardGems: 200,
          scenes: [
            { bg: "canyon_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "吹き抜けとなった旧音楽堂の天井を覆い尽くすように、紫電の翼を広げた『天雷のオーバーワイバーン』が轟音とともに舞い降りた！" },
            { bg: "canyon_storm", speaker: "sylphy", text: "デカい上にビカビカ放電しやがって！だがな、風の戦場で俺たち第7小隊に勝てると思うなよ！" },
            { bg: "canyon_storm", speaker: "celestia", text: "雷雲の切れ目から翼の関節を捕捉しました。セリーナさん、オルガンの共鳴が始まれば、私の狙撃と合わせて気流を一気に制圧できます。" },
            { bg: "canyon_storm", speaker: "serina", text: "——参ります！百年前の祈りも、この地で戦う私たちの誓いも、すべてこの歌声に乗せて！" },
            { bg: "canyon_storm", sfx: "gift", fx: "flash", speaker: "narrator", text: "セリーナが息を吸い込み、澄み切った第一声を響かせた瞬間、修復された巨大パイプオルガンが荘厳な和音で応え、無数の桜の花びらが黄金の渦となって天井へ舞い上がった！" },
            { bg: "canyon_storm", speaker: "fiona", text: "すごい……！歌声が響いただけで、みんなの傷も疲れもふっと軽くなって、雷の威圧感が嘘のように薄れていきます！" },
            { bg: "canyon_storm", sfx: "roar", fx: "redflash", speaker: "narrator", text: "キィィィィッ！！ 浄化の旋律を拒絶するように、オーバーワイバーンが口元へ極大の雷球を収束させ、舞台のセリーナへ向けて急降下を始めた！" },
            { bg: "canyon_storm", speaker: "sakura", text: "させません！みんなの春とセリーナさんの歌は、絶対に壊させないっ！" },
            { bg: "canyon_storm", speaker: "serina", text: "大丈夫、もう私は怯えません！さあ隊長、最後の一楽章——みんなで嵐の空を打ち払いましょう！" },
            {
              bg: "canyon_storm", speaker: "protagonist", text: "桜の花吹雪と交響曲が戦場を貫く。オーバーワイバーンの急降下に合わせ、総攻撃の合図を下す！",
              choices: [
                { label: "「セリーナの桜嵐に合わせろ！！ 全員で雷竜を空から引きずり下ろすぞ！！」", replySpeaker: "serina", reply: "響け、約束の旋律！！ すべての哀しみと霧を、春の風へ還して！！", bondChar: "serina" },
                { label: "「シルフィとセレスティア、翼を貫け！花吹雪の中で決着をつけるぞ！！」", replySpeaker: "sylphy", reply: "応ッ！！ 最高の伴奏付きだ、一撃でぶっ飛ばしてやるぜ！！", bondChar: "sylphy" }
              ]
            },
            { bg: "danger", sfx: "boom", fx: "flash", speaker: "narrator", text: "桜色の竜巻と仲間たちの連撃が天雷の翼竜を真正面から呑み込み、不協和音の嵐は清らかな和音とともに雲の彼方へと消え去った——！" }
          ]
        },
        {
          id: "e03_s6", phase: 3, title: "最終話：満開の古桜と春の演奏会",
          rewardMedals: 150, rewardGems: 260,
          scenes: [
            { bg: "verde_morning", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "数日後。瘴気の不協和音が完全に消え去った旧音楽堂と古桜の丘は、百年ぶりの澄んだ春風と満開の桜吹雪に包まれていた。" },
            { bg: "verde_morning", speaker: "momo", text: "うわぁ〜っ、古桜がぜーんぶ満開になったよ！！ 花びらが雪みたいに降ってきてすっごく綺麗だねっ！" },
            { bg: "verde_morning", speaker: "aoi", text: "方舟都市からも音楽を聴きに大勢の市民の方々が降りてきてくださいました。百年前の音楽堂に、再び人の笑顔が戻りましたね。" },
            { bg: "verde_morning", speaker: "sakura", text: "ほら、セリーナさんの演奏が始まりますよ。百年前の楽譜、最後まで聴けるのがとても楽しみです。" },
            { bg: "verde_morning", speaker: "narrator", text: "花びらが舞い落ちる舞台の上で、セリーナは穏やかに微笑み、パイプオルガンの柔らかな伴奏に乗せて最後の鎮魂歌を歌い上げた。拍手と歓声が、春の空へとどこまでも広がっていく。" },
            { bg: "verde_morning", speaker: "serina", text: "……ふふ、演奏会が終わってしまいましたね。隊長、先ほどの歌はいかがでしたでしょうか？" },
            { bg: "verde_morning", speaker: "serina", text: "『戦場で歌う意味』を探し続けてきた私ですが、ようやく答えが見つかりました。誰かの涙を拭い、明日へ踏み出す勇気を灯せるなら、歌は何度でも世界を救えるのですね。" },
            { bg: "verde_morning", speaker: "serina", text: "これからもどうか、私の歌の一番の聴き手でいてください。貴方が歩む開拓の道に、ずっと春風の旋律を添えさせてくださいね。" },
            {
              bg: "verde_morning", speaker: "protagonist", text: "満開の桜の下、柔らかな風に髪を揺らすセリーナへ心からの感謝を伝える。",
              choices: [
                { label: "「最高の歌だったよ、セリーナ。これからもずっとお前の旋律を聴かせてくれ」", replySpeaker: "serina", reply: "……はいっ！どんな季節が巡っても、貴方のために歌い続けます。", bondChar: "serina" },
                { label: "「百年前の約束を繋いでくれてありがとう。みんなで素晴らしい春を迎えられたな」", replySpeaker: "aoi", reply: "はい！この満開の桜の景色、一生忘れません！", bondChar: "aoi" }
              ]
            },
            { bg: "verde_morning", speaker: "narrator", text: "廃墟の舞台から吹き抜けた桜の風は、新しい命の歌を乗せて、広大な地上の果てまで優しく渡っていくのだった。" }
          ]
        }
      ],
      quests: [
        { id: "e03_q1", phase: 1, title: "【初級】花吹雪に狂う狼群の鎮圧",   enCost: 15, enemyId: "wolf_pack",      hpMult: 1.0,  atkMult: 1.0,  recPower: 460,  medals: 42 },
        { id: "e03_q2", phase: 2, title: "【上級】旧音楽堂を覆う苔巨獣戦",   enCost: 25, enemyId: "moss_behemoth",  hpMult: 1.15, atkMult: 1.05, recPower: 1250, medals: 90 },
        { id: "e03_q3", phase: 3, title: "【極限】不協和音を裂く天雷竜戦",   enCost: 30, enemyId: "radiant_wyvern", hpMult: 0.95, atkMult: 0.95, recPower: 2150, medals: 175 }
      ],
      shop: [
        { id: "e03_sh1", phase: 1, kind: "card",    cardId: "ev_03_2", name: "【SR】花びら舞う癒やしの独唱",     price: 120, stock: 2 },
        { id: "e03_sh2", phase: 1, kind: "tickets", qty: 5,            name: "🎟️ 戦術パック券 ×5",              price: 100, stock: 3 },
        { id: "e03_sh3", phase: 2, kind: "card",    cardId: "ev_03_3", name: "【SR】桜嵐・風刃カデンツァ",       price: 140, stock: 2 },
        { id: "e03_sh4", phase: 2, kind: "cores",   qty: 12,           name: "💠 元素コア ×12",                 price: 110, stock: 3 },
        { id: "e03_sh5", phase: 3, kind: "card",    cardId: "ev_03_5", name: "【SSR】天翔ける鎮魂の嵐",          price: 260, stock: 2 },
        { id: "e03_sh6", phase: 3, kind: "title",   titleName: "桜風の鎮魂奏者", name: "🏅 限定称号『桜風の鎮魂奏者』", price: 150, stock: 1 }
      ]
    },

    // =====================================================
    // 2027年4月：リリィ主役『純白の聖域』
    // =====================================================
    {
      id: "ev_2027_04",
      monthLabel: "2027年4月・特別作戦",
      icon: "🤍",
      title: "純白の聖域〜結晶の盾が護る新緑の誓い〜",
      subtitle: "地上初の移住計画『白百合の開拓村』——不落の守護姫が示す本当の強さ",
      start: "2027-04-01",
      end: "2027-04-30",
      currencyName: "純白の結晶片",
      currencyIcon: "🤍",
      bannerBg: "linear-gradient(135deg, #2b3a55, #566e92, #1d6d63)",
      bonusChars: [
        { id: "lily",    bonus: 50 },
        { id: "serina",  bonus: 30 },
        { id: "ran",     bonus: 20 },
        { id: "valeria", bonus: 20 }
      ],
      exBosses: ["radiant_mammoth", "spire_seraph", "radiant_zero"],
      phases: [
        { num: 1, unlockDate: "2027-04-01", label: "第1弾（4/1〜）", newCards: ["ev_04_1", "ev_04_2"] },
        { num: 2, unlockDate: "2027-04-11", label: "第2弾（4/11〜）", newCards: ["ev_04_3", "ev_04_4"] },
        { num: 3, unlockDate: "2027-04-21", label: "第3弾（4/21〜）", newCards: ["ev_04_5", "ev_04_6"] }
      ],
      stories: [
        {
          id: "e04_s1", phase: 1, title: "第一話：白百合の開拓村と新緑の門出",
          rewardMedals: 60, rewardGems: 140,
          scenes: [
            { bg: "verde_morning", bgm: "home", speaker: "narrator", text: "四月。若葉の香りが満ちる清々しい朝、ヴェルデ平原の南端で歴史的な事業が始まろうとしていた。方舟都市リベルタの市民が初めて地上へ定住するための拠点——『白百合の開拓村』の建設である。" },
            { bg: "verde_morning", speaker: "aoi", text: "見てください隊長！方舟から降りてきた第一陣の移住者の皆さんが、自分たちの手で木の柱を立てています。なんだか胸が熱くなりますね。" },
            { bg: "verde_morning", speaker: "lily", text: "……ええ、本当に素晴らしい光景です。私、幼い頃からずっと夢見ていたんです。子どもたちが怯えることなく、本物の土の上を走り回れる村ができる日を。" },
            { bg: "verde_morning", speaker: "ran", text: "だからこそ、我々第7小隊の護衛任務にはこれまで以上の重みがあります。この村が崩れれば、方舟議会の地上移住計画そのものが頓挫しかねません。" },
            { bg: "verde_morning", speaker: "valeria", text: "リリィ、あまり肩に力を入れすぎてはなりませんわよ。貴女は昨夜も一睡もせず外周の結晶杭を見回っていたと聞きましたわ。" },
            { bg: "verde_morning", speaker: "lily", text: "大丈夫です、ヴァレリアさん。私が少しでも目を離して、誰かが傷つくようなことだけは絶対に起こしたくないのです。" },
            { bg: "verde_morning", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "chloe", text: "隊長、地下センサーに異常反応です！開拓村の真下に眠っていた古代の純白結晶鉱脈が、地盤掘削の振動で露出し、強烈なアーク光を放ち始めました！" },
            { bg: "verde_morning", speaker: "chloe", text: "その輝きに引き寄せられて、周辺の霧獣たちが村の防衛柵へ向かって一斉に集まり始めています！" },
            { bg: "verde_morning", speaker: "lily", text: "私が正面のゲートへ出ます！移住者の皆さんは私が必ず守り切りますから、どうかご安心ください！" },
            {
              bg: "verde_morning", speaker: "protagonist", text: "迷わず純白の大盾を掲げるリリィ。彼女一人にすべての重荷を背負わせぬよう、即座に防衛線を指揮する。",
              choices: [
                { label: "「リリィ、前線を頼む。だが独りで抱え込むな、俺たち全員で村を護るぞ！」", replySpeaker: "lily", reply: "……はい、隊長！貴方の声があれば、私の盾は決して揺らぎません！", bondChar: "lily" },
                { label: "「ランとヴァレリアは左右の柵を固めろ！一人も村の中へ通すな！」", replySpeaker: "ran", reply: "了解しました！鉄壁の布陣で、開拓村の最初の一歩を守り抜きます！", bondChar: "ran" }
              ]
            },
            { bg: "verde_morning", speaker: "narrator", text: "新緑の風を切り裂くように、純白の結晶鉱脈を狙う霧獣の群れが村の南門へと押し寄せた。" }
          ]
        },
        {
          id: "e04_s2", phase: 1, title: "第二話：折れぬ盾と幼き日の記憶",
          rewardMedals: 70, rewardGems: 140,
          scenes: [
            { bg: "ruins_fog", bgm: "tension", speaker: "narrator", text: "開拓村の南門前。地下から伸びる結晶鉱脈を齧り、異様に硬化した結晶甲虫の群れが防衛柵を激しく揺さぶっていた。" },
            { bg: "ruins_fog", sfx: "roar", fx: "shake", speaker: "narrator", text: "ガキィィン！！ 鋼鉄の柵を弾き飛ばす勢いで突進してきた甲虫を、リリィの純白の聖壁が真正面から受け止める！" },
            { bg: "ruins_fog", speaker: "lily", text: "くっ……！ここを一歩も通すわけにはいきません！後ろには、今日初めて大地を踏んだ子どもたちがいるのですから！" },
            { bg: "ruins_fog", speaker: "haruto", text: "おいリリィ、無理して正面から全部受け止めすぎだ！腕が痺れてるじゃねぇか、少し俺に任せろ！" },
            { bg: "ruins_fog", speaker: "lily", text: "いいえ、下がれません……！もし私が退いて、誰かが傷ついたら……あの日と同じになってしまいます……！" },
            { bg: "ruins_fog", speaker: "narrator", text: "リリィの脳裏に蘇るのは、幼い頃に方舟の外縁区画で起きた瘴霧漏洩事故。崩壊する天井から彼女を庇って倒れた両親と、何もできず泣くことしかできなかった小さな自分の記憶だった。" },
            { bg: "ruins_fog", speaker: "valeria", text: "……なるほど、そういうことでしたのね。リリィ、貴女は誰かを護るためではなく、己を罰するように盾を構えてはいけませんわ。" },
            { bg: "ruins_fog", speaker: "serina", text: "リリィさん、後ろを振り返ってみてください。私たちが癒やしの風を送り、ハルトさんもヴァレリアさんも、貴女を守るために武器を構えていますよ。" },
            {
              bg: "ruins_fog", speaker: "protagonist", text: "震える肩で必死に踏ん張るリリィの隣へ踏み込み、共に甲虫の突進を押し返す。",
              choices: [
                { label: "「リリィは俺たちの誇りだ。お前が倒れたら悲しむ仲間がここにいることを忘れるな」", replySpeaker: "lily", reply: "……っ、隊長……！ごめんなさい、私、独りで背負おうとしすぎていました……！", bondChar: "lily" },
                { label: "「ハルト、正面の甲羅を砕け！リリィの盾を起点に一気に反撃するぞ！」", replySpeaker: "haruto", reply: "おうさ！リリィが受け止めてくれた分、俺が倍にして叩き返してやるぜ！", bondChar: "haruto" }
              ]
            },
            { bg: "ruins_fog", sfx: "boom", fx: "flash", speaker: "narrator", text: "リリィの聖壁が弾き返した衝撃へ仲間たちの連撃が重なり、結晶甲虫の群れは一掃された。だが、地下鉱脈の脈動はさらに激しさを増していた。" }
          ]
        },
        {
          id: "e04_s3", phase: 2, title: "第三話：鉱脈の共鳴と迫り来る凍土の巨獣",
          rewardMedals: 85, rewardGems: 160,
          scenes: [
            { bg: "frost_field", bgm: "tension", speaker: "narrator", text: "四月中旬。地下鉱脈から溢れる純白のエネルギーが遠方の山脈まで届いた結果、本来なら北の雪原に棲むはずの大型霧獣『グレイシャル・マンモス』が南下を始めたとの報が入った。" },
            { bg: "frost_field", speaker: "noah", text: "分析結果が出ました。開拓村の地下鉱脈は、旧文明が地脈を安定させるために埋設した『白銀の調律核』の一部です。だからこそ、強大な霧獣ほど本能的に引き寄せられるのです。" },
            { bg: "frost_field", speaker: "koharu", text: "つまり、村の防衛システムとしてあの鉱脈をうまく繋ぎ直せば、逆に霧獣を一切寄せ付けない最強の『聖域バリア』が作れるってことだよね！？" },
            { bg: "frost_field", speaker: "noah", text: "理論上は可能です。ただし調律が完了するまで、あと数日は鉱脈の暴走を抑え続けねばなりません。" },
            { bg: "frost_field", sfx: "roar", fx: "shake", speaker: "narrator", text: "パォォォォン！！ 北の稜線から冷気の嵐を巻き上げ、巨大な氷牙を輝かせたグレイシャル・マンモスが渓谷を踏み鳴らしながら進軍してくる！" },
            { bg: "frost_field", speaker: "ran", text: "村まで残り三キロ……この峡谷の隘路で迎え撃たねば、開拓村の建材も家屋もひとたまりもありません！" },
            { bg: "frost_field", speaker: "lily", text: "大丈夫です。もう以前の私のように、独りよがりな守り方はしません。皆さんの力を信じて、この渓谷に決して折れない防衛線を築きます！" },
            { bg: "frost_field", speaker: "lunaria", text: "いい目になったじゃない、リリィ！あんたがしっかり正面を支えてくれるなら、氷の巨獣なんかあたしの炎でまとめて溶かしてあげるわよ！" },
            {
              bg: "frost_field", speaker: "protagonist", text: "凍てつく突風が吹き荒れる渓谷の入口。リリィの盾を中心に迎撃の陣を敷く！",
              choices: [
                { label: "「リリィの聖壁で突進を受け止め、ルナリアの炎で氷装甲を焼き砕く！」", replySpeaker: "lily", reply: "承知しました、隊長！私の盾とルナリアさんの炎、息を合わせてみせます！", bondChar: "lily" },
                { label: "「ランとノアで足場を固め、巨獣の進路を完全に封鎖するぞ！」", replySpeaker: "noah", reply: "了解しました。地形を利用した完璧な迎撃線を描きます。", bondChar: "noah" }
              ]
            },
            { bg: "frost_field", sfx: "boom", fx: "flash", speaker: "narrator", text: "氷と炎と純白の聖光が交錯する激戦の末、第7小隊は凍土の巨獣を渓谷の外へと押し戻すことに成功した。" }
          ]
        },
        {
          id: "e04_s4", phase: 2, title: "第四話：白百合の花束と村人たちの笑顔",
          rewardMedals: 90, rewardGems: 160,
          scenes: [
            { bg: "camp_dusk", bgm: "home", speaker: "narrator", text: "夕焼けが新しい木造の家々を温かく染める『白百合の開拓村』。防衛戦を終えて戻ったリリィのもとへ、移住者の一人である小さな少女が駆け寄ってきた。" },
            { bg: "camp_dusk", speaker: "narrator", text: "少女は両手に摘んだばかりの真っ白な野の花を差し出し、「お姉ちゃん、村を守ってくれてありがとう！これ、お姉ちゃんの盾みたいにきれいな花だよ」と無邪気に笑った。" },
            { bg: "camp_dusk", speaker: "lily", text: "……っ、ありがとう。とても綺麗なお花ですね。大切にしますね。" },
            { bg: "camp_dusk", speaker: "narrator", text: "少女が母親のもとへ駆け戻っていく背中を見送りながら、リリィの瞳からひとすじの涙が静かにこぼれ落ちた。" },
            { bg: "camp_dusk", speaker: "lily", text: "隊長……私、ずっと怖かったんです。どれほど訓練を重ねても、いざという時にまた大切なものを失ってしまうのではないか、と。" },
            { bg: "camp_dusk", speaker: "lily", text: "でも今、ようやく分かりました。守るという行為は、過去の後悔を償うことではないのですね。こうして『ありがとう』と笑い合える明日を、仲間と一緒に繋いでいくことなのですね。" },
            { bg: "camp_dusk", speaker: "serina", text: "ええ、その通りですわリリィさん。貴女の純白の盾は、今やこの村みんなの希望の象徴なのですから。" },
            { bg: "camp_dusk", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "chloe", text: "隊長、大変です！地下の調律核が最終起動へ入った瞬間、旧文明の防衛プロトコルが誤作動し、高空から白銀の守護機構『セラフ型自律兵器』が降下してきました！" },
            { bg: "camp_dusk", speaker: "noah", text: "まずいです！古い識別コードのまま起動したため、開拓村の人々を『鉱脈への侵入者』と誤認して排除しようとしています！" },
            {
              bg: "camp_dusk", speaker: "lily", text: "せっかく芽生えた村の明日を、百年前の亡霊に奪わせるわけにはいきません！隊長、白百合の聖域を完成させる最後の戦いに、私を先陣へ立たせてください！",
              choices: [
                { label: "「ああ、頼んだぞリリィ。お前の純白の誓いで、開拓村の未来を証明してやろう」", replySpeaker: "lily", reply: "はいっ！もう迷いません。この盾に懸けて、必ず皆の笑顔を護り抜きます！", bondChar: "lily" },
                { label: "「ノア、識別コードの書き換えを頼む！俺たち全員で守護機構を抑え込む！」", replySpeaker: "noah", reply: "承知しました。必ず起動を正常化し、村を包む真の聖域へ変えてみせます！", bondChar: "noah" }
              ]
            }
          ]
        },
        {
          id: "e04_s5", phase: 3, title: "第五話：白銀の守護翼と純白の聖壁",
          rewardMedals: 110, rewardGems: 200,
          scenes: [
            { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "開拓村を見下ろす丘の上。六枚の結晶翼を広げた白銀の自律兵器『天蓋の守護天使セラフ』が冷徹な審判の光を灯し、村全体へ浄化砲撃の照準を合わせた！" },
            { bg: "gold_storm", speaker: "valeria", text: "なんと圧倒的な光量……！並の防壁では、あの一撃を受け止めることすら叶いませんわ！" },
            { bg: "gold_storm", speaker: "koharu", text: "地下の調律核とリリィちゃんの結晶盾の波長が完全に一致してるよ！リリィちゃん、鉱脈の力を盾に集めれば、あの砲撃ごと弾き返せるかもしれない！" },
            { bg: "gold_storm", speaker: "lily", text: "……分かります。大地の奥から、穏やかで力強い光が私の盾へ流れ込んでくるのを感じます。" },
            { bg: "gold_storm", speaker: "ran", text: "リリィ殿、私が隣で盾を重ねます！決して一人にはさせません！" },
            { bg: "gold_storm", speaker: "serina", text: "私の風も、皆さんの祈りも、すべてリリィさんの盾へ届けます！" },
            { bg: "gold_storm", sfx: "roar", fx: "redflash", speaker: "narrator", text: "キィィィィィン！！ セラフの審判コアが白熱し、大地を穿つ純白の極大光条が開拓村へ向けて放たれた！" },
            { bg: "gold_storm", speaker: "lily", text: "——この先にあるのは、私たちが取り戻した大切な明日です！絶対に、一歩も通しません！！ 展開——『不落の白百合イージス』！！" },
            { bg: "gold_storm", sfx: "gift", fx: "flash", speaker: "narrator", text: "リリィの盾から巨大な白百合を象った純白の結晶聖壁が咲き誇り、セラフの審判光条を正面から完全に受け止めて天へと逸らした！" },
            {
              bg: "gold_storm", speaker: "protagonist", text: "光条を受け止めきった今、セラフの防御翼が大きく開いた！識別コードを書き換える最後の一撃を叩き込む！",
              choices: [
                { label: "「今だリリィ！！ 聖結晶の槍でセラフの暴走回路を貫け！！」", replySpeaker: "lily", reply: "参ります、隊長！！ 護るための強さ、今ここで示してみせます！！", bondChar: "lily" },
                { label: "「全員でリリィの背中に続け！！ 開拓村の未来を切り拓くぞ！！」", replySpeaker: "valeria", reply: "応ッ！！ 麗しき純白の聖域、我らの手で完成させますわ！！", bondChar: "valeria" }
              ]
            },
            { bg: "danger", sfx: "boom", fx: "flash", speaker: "narrator", text: "聖壁の反撃と仲間全員の総攻撃がセラフの審判コアを貫き、暴走していた白銀の守護翼は静かな光を放って機能を停止した——！" }
          ]
        },
        {
          id: "e04_s6", phase: 3, title: "最終話：新緑の聖域に咲く笑顔",
          rewardMedals: 150, rewardGems: 260,
          scenes: [
            { bg: "verde_morning", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "五日後。正常な識別コードで再起動した地下の『白銀の調律核』は、柔らかな純白の結界となって『白百合の開拓村』全体を静かに包み込んでいた。" },
            { bg: "verde_morning", speaker: "aoi", text: "見てください隊長！村の周りのミアズマ濃度がゼロになって、花壇にはもう白い百合の芽が顔を出していますよ！" },
            { bg: "verde_morning", speaker: "kaede", text: "開村記念の祝賀会だって！村のみんなが、焼きたてのパンと搾りたてのミルクを振る舞ってくれるみたいだよ！" },
            { bg: "verde_morning", speaker: "ran", text: "方舟議会からも正式に『地上定住第一号』の認可が下りました。これで、地上に戻ることを夢見る大勢の人々へ確かな希望が繋がります。" },
            { bg: "verde_morning", speaker: "narrator", text: "広場では子どもたちが駆け回り、その輪の中心でリリィが穏やかな笑顔で花冠を受け取っていた。かつての張り詰めた緊張は、もうどこにもなかった。" },
            { bg: "verde_morning", speaker: "lily", text: "隊長、ありがとうございました。貴方と第7小隊の皆さんが隣にいてくれたから、私は『独りで耐える盾』から『皆と笑い合うための聖域』へ変わることができました。" },
            { bg: "verde_morning", speaker: "lily", text: "あの日守れなかった両親も、きっと今のこの青い空と村の笑い声を見て、安心してくれていると思います。" },
            { bg: "verde_morning", speaker: "lily", text: "これからもどうか、貴方の行く先を私に護らせてください。どんな嵐が訪れても、私は貴方とみんなの隣に立ち続けます。" },
            {
              bg: "verde_morning", speaker: "protagonist", text: "春の柔らかな陽射しの中、純白の花冠を載せたリリィへ温かな言葉を返した。",
              choices: [
                { label: "「ああ、頼りにしてるよリリィ。お前がいてくれるから俺たちは前へ進める」", replySpeaker: "lily", reply: "……はいっ！これからもずっと、貴方の一番確かな盾でいさせてください！", bondChar: "lily" },
                { label: "「ここが地上復興の最初の一歩だ。これからも全員で希望の村を増やしていこう！」", replySpeaker: "aoi", reply: "はい！白百合の開拓村から、新しい時代が始まりますね！", bondChar: "aoi" }
              ]
            },
            { bg: "verde_morning", speaker: "narrator", text: "新緑の大地に築かれた純白の聖域。その穏やかな光の下、人々が再び大地で暮らす新たな歴史が、確かな一歩を踏み出した。" }
          ]
        }
      ],
      quests: [
        { id: "e04_q1", phase: 1, title: "【初級】鉱脈を荒らす結晶甲虫戦",   enCost: 15, enemyId: "crystal_beetle",  hpMult: 1.0,  atkMult: 1.0,  recPower: 520,  medals: 45 },
        { id: "e04_q2", phase: 2, title: "【上級】開拓地へ迫る凍土巨獣戦",   enCost: 25, enemyId: "glacial_mammoth", hpMult: 0.9,  atkMult: 0.9,  recPower: 1350, medals: 95 },
        { id: "e04_q3", phase: 3, title: "【極限】暴走せし白銀の守護翼戦",   enCost: 30, enemyId: "spire_seraph",    hpMult: 0.85, atkMult: 0.9,  recPower: 2250, medals: 185 }
      ],
      shop: [
        { id: "e04_sh1", phase: 1, kind: "card",    cardId: "ev_04_2", name: "【SR】白百合の号令陣",             price: 120, stock: 2 },
        { id: "e04_sh2", phase: 1, kind: "tickets", qty: 5,            name: "🎟️ 戦術パック券 ×5",              price: 100, stock: 3 },
        { id: "e04_sh3", phase: 2, kind: "card",    cardId: "ev_04_3", name: "【SR】聖結晶・破砕ランス",         price: 140, stock: 2 },
        { id: "e04_sh4", phase: 2, kind: "books",   qty: 50,           name: "📘 作戦記録 ×50",                 price: 95,  stock: 3 },
        { id: "e04_sh5", phase: 3, kind: "card",    cardId: "ev_04_5", name: "【SSR】不落の白百合イージス",      price: 260, stock: 2 },
        { id: "e04_sh6", phase: 3, kind: "title",   titleName: "純白聖域の守護者", name: "🏅 限定称号『純白聖域の守護者』", price: 150, stock: 1 }
      ]
    }
  ];

  MAR_APR_EVENTS.forEach(ev => {
    const idx = window.MF_EVENTS_DATA.EVENTS.findIndex(e => e.id === ev.id);
    if (idx >= 0) window.MF_EVENTS_DATA.EVENTS[idx] = ev;
    else window.MF_EVENTS_DATA.EVENTS.push(ev);
  });

  // ---------- 3. イベント固有のEXボス（ev.exBosses）を自動反映するよう拡張 ----------
  if (typeof window.getEventExChallenges === "function" && !window.getEventExChallenges._customExHooked) {
    const origEx = window.getEventExChallenges;
    window.getEventExChallenges = function(ev) {
      const list = origEx.apply(this, arguments);
      if (ev && Array.isArray(ev.exBosses) && ev.exBosses.length >= 3) {
        return list.map((item, idx) => ({
          ...item,
          enemyId: ev.exBosses[idx] || item.enemyId
        }));
      }
      return list;
    };
    window.getEventExChallenges._customExHooked = true;
    try { getEventExChallenges = window.getEventExChallenges; } catch (_) {}
  }

  // 新カードの解禁同期＆ホームバナー再描画
  if (typeof syncEventUnlockedCards === "function") syncEventUnlockedCards();
  if (typeof renderHomeEventBanner === "function") renderHomeEventBanner();
})();
  
