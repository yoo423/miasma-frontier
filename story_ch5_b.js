// =========================================================
// 🌊 第5章『アクア・メトロポリス』敵データ自動組み込み
//   ・abyss_tentacle（前衛・通常枠：画像ありだがボス討伐一覧には混ぜない）
//   ・abyss_kraken（主霧獣ボス：ストーリー撃破で討伐＆キャンプ生体リンク解放）
//   ・radiant_kraken（融光種ボス：ストーリー撃破で討伐＆キャンプ生体リンク解放）
// =========================================================
(function registerChapter5Enemies() {
  if (!window.MF_DATA) window.MF_DATA = {};
  window.MF_DATA.ENEMIES = window.MF_DATA.ENEMIES || [];

  const CH5_ENEMIES = [
    {
      id: "abyss_tentacle",
      name: "深海触手・アビス・テンタクル",
      rank: "A+",
      emoji: "🐙",
      image: "assets/abyss_tentacle.png",
      isBoss: false,
      isRadiant: false,
      recPower: 1850,
      maxHp: 3200,
      atk: 340,
      maxStagger: 120,
      parts: [
        { name: "結晶吸盤", hpRatio: 0.38, drop: "深海ミアズマ結晶" }
      ],
      rewards: { credits: 4200, books: 14, cores: 4, gems: 35, tickets: 1, rankExp: 45, activityPt: 15 }
    },
    {
      id: "abyss_kraken",
      name: "深淵の海王『アビス・クラーケン』",
      rank: "SS",
      emoji: "🦑",
      image: "assets/abyss_kraken.png",
      isBoss: true,
      isRadiant: false,
      recPower: 2550,
      maxHp: 6400,
      atk: 460,
      maxStagger: 195,
      parts: [
        { name: "深淵の巨腕", hpRatio: 0.36, drop: "海王の蒼甲殻" },
        { name: "ネオン発光コア", hpRatio: 0.32, drop: "深海発光核" }
      ],
      rewards: { credits: 9500, books: 26, cores: 8, gems: 75, tickets: 2, rankExp: 85, activityPt: 25 }
    },
    {
      id: "radiant_kraken",
      name: "【融光種】深淵の融光海王・オーバークラーケン",
      rank: "EX",
      emoji: "👑",
      image: "assets/radiant_kraken.png",
      isBoss: true,
      isRadiant: true,
      recPower: 3350,
      maxHp: 9200,
      atk: 590,
      maxStagger: 260,
      parts: [
        { name: "融光巨腕", hpRatio: 0.36, drop: "黄金海王の大触手" },
        { name: "深層プラズマ核", hpRatio: 0.34, drop: "深淵の融光太陽晶" }
      ],
      rewards: { credits: 16500, books: 42, cores: 14, gems: 120, tickets: 3, rankExp: 130, activityPt: 35 }
    }
  ];

  CH5_ENEMIES.forEach(en => {
    const idx = window.MF_DATA.ENEMIES.findIndex(x => x && x.id === en.id);
    if (idx >= 0) window.MF_DATA.ENEMIES[idx] = { ...window.MF_DATA.ENEMIES[idx], ...en };
    else window.MF_DATA.ENEMIES.push(en);
  });

  // 通常敵（isBoss === false）が画像付きでも「ストーリーボス一覧」へ混ざらないよう保護
  const patchBossFilter = () => {
    if (window.MF_STORY_BOSS_HELPER && !window.MF_STORY_BOSS_HELPER._ch5Patched) {
      const origCheck = window.MF_STORY_BOSS_HELPER.isStoryBossEnemy;
      window.MF_STORY_BOSS_HELPER.isStoryBossEnemy = function(en) {
        if (!en || en.isBoss === false) return false;
        return origCheck(en);
      };
      window.MF_STORY_BOSS_HELPER._ch5Patched = true;
    }
  };
  patchBossFilter();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", patchBossFilter);
})();

// =========================================================
// 📖 第5章 後編（第二十三話〜第四十四話・大型ボリューム版）
// =========================================================
window.MF_STORY_CH5_B = [
  {
    id: "ch5_ep23", chapter: "第二十三話", title: "深層融光炉、黄金の海溝", subtitle: "最下層リフト到着・異変の震源地へ",
    reqClear: "ch5_ep22", battleEnemyId: null, reward: { gems: 420, credits: 46000, books: 66, cores: 14 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "shake", speaker: "narrator", text: "最下層『深層融光炉』へ降り立った第7小隊の視界を、海溝の底とは思えぬほど眩い黄金色の奔流が焼き尽くしていた。" },
      { bg: "gold_storm", speaker: "aoi", text: "水圧計とエネルギー計測器が両方振り切れています……！先ほど倒したアビス・クラーケンの残骸が、深層炉の黄金光に吸い寄せられていきます！" },
      { bg: "gold_storm", speaker: "chloe", text: "ダメです、止められません！誰かが起動キーの解放に連動させて、深層炉の安全弁を遠隔で吹き飛ばしました！" },
      { bg: "gold_storm", sfx: "comm", speaker: "narrator", text: "『……実に見事な働きだったよ、第7小隊。三つの安定炉をすべて再起動してくれたおかげで、百年眠っていた深層炉の封印が完全に解かれた』" },
      { bg: "gold_storm", speaker: "lunaria", text: "ノクス！！あんた、最初からあたしたちに封印を解かせるために待ってたっていうの！？" },
      { bg: "gold_storm", speaker: "narrator", text: "『無論だ。そして同時に、方舟中央議会の愚かな強硬派どもにも連絡を入れておいた。“起動キーは第7小隊が奪い、深層炉へ逃げ込んだ”とな』" },
      { bg: "gold_storm", speaker: "ran", text: "卑劣な……！私たちと議会部隊をこの海溝の底で潰し合わせ、その隙に深海の融光種を完成させるつもりですか！" },
      { bg: "gold_storm", speaker: "valeria", text: "策謀に怯んでいてはノクスの思う壺ですわ。まずはこの黄金の奔流を食い止めるため、深層炉の中枢制御室を目指しましょう。" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "議会部隊の追撃と深海霧獣の暴走——最悪の挟撃だ。小隊の突入方針を決めるぞ。",
        choices: [
          { label: "「ランとヴァレリアを軸に正面を固め、深層炉へ一気に切り込む」", replySpeaker: "ran", reply: "承知しました！方舟警備隊長の誇りに懸けて、前線は私が支え抜きます！", bondChar: "ran" },
          { label: "「クロウとレイラの索敵で敵の包囲網の穴を突き、中枢へ先回りする」", replySpeaker: "crow", reply: "フッ、そういう危ない橋を渡るのは大好物だぜ。俺の後ろにぴったりついて来な！", bondChar: "crow" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep24", chapter: "第二十四話", title: "黄金を帯びた深海の触手", subtitle: "深層炉外周・暴走テンタクル群迎撃",
    reqClear: "ch5_ep23", battleEnemyId: "abyss_tentacle", reward: { gems: 440, credits: 48000, books: 68, cores: 15 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "深層炉から溢れ出した黄金のミアズマを浴び、異様に肥大化した深海触手群が隔壁を突き破って襲いかかってきた。" },
      { bg: "gold_storm", speaker: "haruto", text: "おいおい、さっきまでと桁違いの硬度だぜ！結晶吸盤を叩き潰して勢いを削ぐしかねぇ！" },
      { bg: "gold_storm", speaker: "mikoto", text: "焦りは禁物ですわ。冷気と雷撃を正確に重ね、一体ずつ確実に沈めましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "暴走する触手群を突破する！戦闘開始！" }
    ]
  },
  {
    id: "ch5_ep25", chapter: "第二十五話", title: "封鎖された連絡橋と議会の最後通牒", subtitle: "深層連絡橋・イージス・ハンドとの全面対峙",
    reqClear: "ch5_ep24", battleEnemyId: null, reward: { gems: 420, credits: 47000, books: 68, cores: 14 },
    scenes: [
      { bg: "powerplant", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "深層炉へと架かる巨大なガラス連絡橋。その中央を塞ぐように、方舟中央議会の直属部隊『イージス・ハンド』が重装甲シールドを並べていた。" },
      { bg: "powerplant", sfx: "comm", speaker: "narrator", text: "『第7クリアラー小隊に告ぐ！直ちに起動キーを差し出し、武装を解除せよ！これは方舟中央議会による最高命令である！』" },
      { bg: "powerplant", speaker: "aoi", text: "待ってください！あなたたちはノクスに騙されているんです！このまま深層炉が臨界すれば、この都市も方舟も無事じゃ済みません！" },
      { bg: "powerplant", speaker: "narrator", text: "『黙れ！方舟を天蓋の塔へ直結し、限られた市民だけでも生き残らせるには起動キーが不可欠なのだ！裏切り者の戯言に耳を貸すな！』" },
      { bg: "powerplant", speaker: "ran", text: "……限られた市民だけ、ですか。下層街の住民も、地上で命を懸けて戦っている開拓員も切り捨てるのが、議会の正義だというのですか！" },
      { bg: "powerplant", speaker: "ran", text: "私は方舟都市の警備隊長として誓いました——『誰一人見捨てない』と！その誇りを踏みにじる命令なら、私はここで刃を交えることも厭いません！" },
      { bg: "powerplant", speaker: "valeria", text: "ラン殿、お一人にはさせませんわ。方舟の真の未来を守るため、私たちが盾となり矛となりましょう！" },
      { bg: "powerplant", sfx: "boom", fx: "shake", speaker: "narrator", text: "その瞬間、連絡橋の真下から凄まじい爆発音が轟き、強化ガラスに無数の亀裂が走った。" },
      { bg: "powerplant", speaker: "chloe", text: "ノクスが連絡橋の隔壁を遠隔爆破しました！！議会部隊ごと私たちを海溝へ沈める気です！！" }
    ]
  },
  {
    id: "ch5_ep26", chapter: "第二十六話", title: "崩落するガラス橋の救出戦", subtitle: "海溝連絡橋・議会部隊の防衛と触手撃退",
    reqClear: "ch5_ep25", battleEnemyId: "abyss_tentacle", reward: { gems: 460, credits: 50000, books: 70, cores: 15 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "割れゆくガラス橋へ海水と深海触手が一気に雪崩れ込む。足を取られて海溝へ落ちかけた議会部隊の兵士へ、ランが迷わず手を伸ばした。" },
      { bg: "aqua_city", speaker: "ran", text: "掴まれ！命を落とすな！第7小隊、彼らが退避するまでこの橋を死守するぞ！" },
      { bg: "aqua_city", speaker: "fiona", text: "負傷した兵士さんの応急処置は私にお任せください！みんな、触手を食い止めて！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "誰一人海溝へ落とすな！深海触手を叩き切るぞ！" }
    ]
  },
  {
    id: "ch5_ep27", chapter: "第二十七話", title: "折れた偏見、託された方舟の盾", subtitle: "緊急退避区画・議会部隊との和解",
    reqClear: "ch5_ep26", battleEnemyId: null, reward: { gems: 420, credits: 49000, books: 70, cores: 15 },
    scenes: [
      { bg: "camp_dusk", bgm: "story", speaker: "narrator", text: "崩落する連絡橋から辛うじて隔壁の奥へ退避した第7小隊とイージス・ハンドの隊員たち。静まり返った区画の中で、議会部隊の指揮官がヘルメットを外し深く頭を下げた。" },
      { bg: "camp_dusk", speaker: "narrator", text: "『……すまなかった、ラン隊長、そして第7小隊の諸君。議会の一部がノクスと結託していたことも、我々まで切り捨てられる駒だったことも、今ようやく理解した』" },
      { bg: "camp_dusk", speaker: "ran", text: "頭を上げてください。あなたたちも方舟を守りたい一心だったことは、誰よりも私が知っています。" },
      { bg: "camp_dusk", speaker: "narrator", text: "『我々の部隊はここで深層炉の背面隔壁を封鎖し、海水の流入を食い止める。起動キーと方舟の未来——どうか、第7小隊に託させてくれ！』" },
      { bg: "camp_dusk", speaker: "koharu", text: "おおっ、議会部隊の人たちが味方になってくれたよ！しかも予備の高圧エネルギーセルまで譲ってくれた！" },
      { bg: "camp_dusk", speaker: "melissa", text: "へぇ、軍用の最高級品じゃない！これを使えば、みんなの武装出力をもう一段引き上げられるわよ！" },
      {
        bg: "camp_dusk", speaker: "ran", text: "方舟の心が、今ようやく一つになり始めています。隊長、最深部へ向かう前に一言いただけますか。",
        choices: [
          { label: "「ランの真っ直ぐな信念が彼らを動かしたんだ。胸を張って進もう」", replySpeaker: "ran", reply: "……ありがとうございます、隊長。あなたのもとで戦えて本当によかった。", bondChar: "ran" },
          { label: "「託された想いは絶対に無駄にしない。ノクスの計画をここで砕く」", replySpeaker: "aoi", reply: "はいっ！方舟のみんなの希望を背負って、最後まで走り抜きます！", bondChar: "aoi" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep28", chapter: "第二十八話", title: "深海配電網の異常電流", subtitle: "旧海底変電所・高圧触手迎撃戦",
    reqClear: "ch5_ep27", battleEnemyId: "abyss_tentacle", reward: { gems: 460, credits: 52000, books: 72, cores: 15 },
    scenes: [
      { bg: "powerplant", bgm: "tension", sfx: "boom", fx: "flash", speaker: "narrator", text: "深層炉へ電力を送り続ける旧海底変電所。漏電した海水の中を、高圧電流を纏った深海触手がうねりながら迫る。" },
      { bg: "powerplant", speaker: "melissa", text: "電気と水の組み合わせなんて最悪ね！あたしの絶縁フィールドを展開するから、一気に主配電盤を落とすわよ！" },
      { bg: "powerplant", speaker: "sylphy", text: "電撃ごと俺の風で吹き飛ばしてやるぜ！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "海底変電所を制圧する！全員、散開して迎撃！" }
    ]
  },
  {
    id: "ch5_ep29", chapter: "第二十九話", title: "蒼き海の記憶、ユズとマリナの約束", subtitle: "沈没水族館ドーム・束の間の静寂",
    reqClear: "ch5_ep28", battleEnemyId: null, reward: { gems: 420, credits: 50000, books: 72, cores: 15 },
    scenes: [
      { bg: "aqua_city", bgm: "home", speaker: "narrator", text: "変電所を抜けた小隊は、かつて旧首都の象徴だった巨大な海底水族館ドームへ足を踏み入れた。割れた大水槽の向こうを、光を帯びた魚群がゆったりと横切っていく。" },
      { bg: "aqua_city", speaker: "yuzu", text: "わぁ……すごく綺麗だねぇ。こんなにも豊かな海が、ずっと霧の下に隠れてたんだ。" },
      { bg: "aqua_city", speaker: "momo", text: "ねえねえユズちゃん、全部終わったらさ、みんなで綺麗な海辺でピクニックしようよ！" },
      { bg: "aqua_city", speaker: "yuzu", text: "ふふっ、いいねぇ。あたし、特大の魚を釣ってカエデさんに焼いてもらうよぉ。" },
      { bg: "aqua_city", speaker: "kaede", text: "おおっ、それ最高だね！『アクア・メトロポリス凱旋・大漁バーベキュー』、絶対に実現させよう！" },
      { bg: "aqua_city", speaker: "sakura", text: "こうして未来の約束ができるって、本当に素敵なことですね。みんなの傷が少しでも軽くなるよう、私も最後まで支えます。" },
      {
        bg: "aqua_city", speaker: "yuzu", text: "ねえ隊長。海ってね、怒ると怖いけど、ちゃんと向き合えば何でも受け止めてくれるんだよ。……隊長も、少しは肩の力を抜いていいんだからね？",
        choices: [
          { label: "「ありがとうユズ。お前のマイペースさにいつも救われてるよ」", replySpeaker: "yuzu", reply: "えへへ、褒められちゃったぁ♪ よーし、次の戦いもびしっと決めちゃうよぉ！", bondChar: "yuzu" },
          { label: "「必ずみんなであの青い海を取り戻そう。約束だ」", replySpeaker: "sakura", reply: "はい、約束です隊長！全員笑顔で凱旋しましょうね！", bondChar: "sakura" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep30", chapter: "第三十話", title: "大水槽を裂く影", subtitle: "水族館中央トンネル・奇襲迎撃戦",
    reqClear: "ch5_ep29", battleEnemyId: "abyss_tentacle", reward: { gems: 480, credits: 54000, books: 74, cores: 16 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "穏やかな時間は長く続かなかった。大水槽の暗がりから、黄金の光を帯びた触手がトンネルの天井を打ち砕く！" },
      { bg: "aqua_city", speaker: "rikka", text: "天井の崩落は私の氷壁で受け止めます！皆さん、その隙に敵の核を撃ち抜いてください！" },
      { bg: "aqua_city", speaker: "leila", text: "氷壁の隙間から急所は丸見えです。……逃がしません。" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "トンネルを崩させるな！総員、即座に反撃！" }
    ]
  },
  {
    id: "ch5_ep31", chapter: "第三十一話", title: "旧文明アーカイブ、災厄『ゼロ』の正体", subtitle: "中央データ塔・最下層機密保管庫",
    reqClear: "ch5_ep30", battleEnemyId: null, reward: { gems: 440, credits: 53000, books: 74, cores: 16 },
    scenes: [
      { bg: "powerplant", bgm: "story", speaker: "narrator", text: "水族館トンネルを抜け、ついに中央データ塔の最下層アーカイブへ辿り着いた小隊。起動キーをコンソールへかざすと、百年前の最後の記録映像が空間へ投影された。" },
      { bg: "powerplant", sfx: "comm", fx: "flash", speaker: "chloe", text: "……見てください、隊長。これが百年前の大崩壊の瞬間に記録された、原初の災厄『ゼロ』の正体です……！" },
      { bg: "powerplant", speaker: "narrator", text: "映像に映っていたのは、単なる巨大な霧獣ではなかった。天蓋の塔『アーク・スパイア』の頂から溢れ出した、意思を持つ純白と黄金の結晶集合体——旧文明が自ら生み出した『環境制御中枢』の暴走体だった。" },
      { bg: "powerplant", speaker: "belle", text: "そんな……人類を滅ぼした災厄『ゼロ』は、外から来た怪物ではなく……旧文明が星を創り変えようとして生み出した中枢そのものだったのですわね……！" },
      { bg: "powerplant", speaker: "chloe", text: "はい。暴走した『ゼロ』を封じ込めるため、当時の技術者たちは塔の最上層——つまり『方舟都市リベルタ』を切り離し、緊急封印を掛けたんです。" },
      { bg: "powerplant", speaker: "mikoto", text: "そしてドクター・ノクスは、各領域の融光エネルギーを集めることでその封印をこじ開け、『ゼロ』を再び目覚めさせようとしている……。" },
      { bg: "powerplant", speaker: "crow", text: "なるほどな、ようやく全部の線が繋がったぜ。起動キーがあれば、塔と方舟を正しく再接続して『ゼロ』を完全停止させることもできるってわけだ。" },
      { bg: "powerplant", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "aoi", text: "緊急警報！！深層融光炉の出力が限界を突破しました！海溝の底から、黄金のクラーケンが浮上してきます！！" }
    ]
  },
  {
    id: "ch5_ep32", chapter: "第三十二話", title: "深層炉防衛ライン、第一波", subtitle: "深層炉外郭ゲート・強化触手軍団戦",
    reqClear: "ch5_ep31", battleEnemyId: "abyss_tentacle", reward: { gems: 480, credits: 56000, books: 76, cores: 16 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", speaker: "narrator", text: "アーカイブから飛び出した小隊の前に、融光エネルギーで武装した触手の大群が壁のように立ちはだかる。" },
      { bg: "gold_storm", speaker: "lunaria", text: "歴史の真実も、ノクスの狂気も、全部わかったわ！あとは目の前の化け物をぶっ倒して、天蓋の塔へ乗り込むだけよ！" },
      { bg: "gold_storm", speaker: "koharu", text: "あたしの重槌も絶好調だよ！一気に蹴散らしちゃおう！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "外郭ゲートを押し切れ！全員、全力突撃！" }
    ]
  },
  {
    id: "ch5_ep33", chapter: "第三十三話", title: "黄金の海溝に響く狙撃手の誓い", subtitle: "深層炉展望回廊・セレスティアとレイラの共闘",
    reqClear: "ch5_ep32", battleEnemyId: null, reward: { gems: 440, credits: 55000, books: 76, cores: 16 },
    scenes: [
      { bg: "gold_storm", bgm: "story", speaker: "narrator", text: "深層炉を見下ろす高台回廊。セレスティアとレイラが並び立ち、眼下の黄金の渦へ精密照準を合わせていた。" },
      { bg: "gold_storm", speaker: "celestia", text: "……見えますか、レイラ。黄金の渦の中央に、深層炉の主核と融合した巨大な外套が形を成しています。" },
      { bg: "gold_storm", speaker: "leila", text: "ええ、視認しています。峡谷の雷竜や雪原の帝王マンモスすら上回る出力……並の弾丸では外殻に弾かれますね。" },
      { bg: "gold_storm", speaker: "celestia", text: "ならば、二人の弾道を完全に重ねましょう。私が外殻に亀裂を入れ、零コンマ一秒後にあなたがその一点を貫く。" },
      { bg: "gold_storm", speaker: "leila", text: "……心強い連携です、セレスティア先輩。極北の狙撃手として、その期待に必ず応えてみせます。" },
      {
        bg: "gold_storm", speaker: "celestia", text: "隊長。深層炉の決戦では、私たち二人が必ず敵の『深層プラズマ核』をこじ開けます。背後はお任せください。",
        choices: [
          { label: "「最高の二人の狙撃手だ。前衛が必ず射線を作り出す！」", replySpeaker: "celestia", reply: "……ええ。全弾、勝利の軌道へ撃ち込みます。", bondChar: "celestia" },
          { label: "「レイラ、雪原からここまでよく支えてくれた。一緒に勝ち抜こう」", replySpeaker: "leila", reply: "はい、隊長。この引き金に、今の私のすべてを込めます。", bondChar: "leila" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep34", chapter: "第三十四話", title: "深層炉心へ続く螺旋回廊", subtitle: "炉心直前通路・防衛触手掃討戦",
    reqClear: "ch5_ep33", battleEnemyId: "abyss_tentacle", reward: { gems: 500, credits: 58000, books: 78, cores: 17 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", speaker: "narrator", text: "深層炉心へと下る螺旋回廊。黄金の放電を放つ触手群が、最後の防衛線として小隊を待ち受けていた。" },
      { bg: "gold_storm", speaker: "noah", text: "うわぁっ、ビリビリする光があちこちから飛んでくるよ！でも、みんなの陣形なら絶対に抜けられる！" },
      { bg: "gold_storm", speaker: "mint", text: "……敵の死角、ぜんぶ見えてるよ。隊長、合図を。" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "螺旋回廊を駆け抜けろ！総員、迎撃！" }
    ]
  },
  {
    id: "ch5_ep35", chapter: "第三十五話", title: "再臨する深海王、黄金への変貌", subtitle: "深層融光炉中央・融光海王の胎動",
    reqClear: "ch5_ep34", battleEnemyId: null, reward: { gems: 460, credits: 58000, books: 78, cores: 17 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "螺旋回廊を抜けた巨大な円形ドームの中央。黄金の奔流が天へ突き抜け、その中から白金と黄金に輝く巨大な影がゆっくりと頭をもたげた。" },
      { bg: "gold_storm", speaker: "chloe", text: "生体反応、計測上限を突破！！先ほどのアビス・クラーケンが深層炉の太陽晶を取り込み、完全変異を遂げています！！" },
      { bg: "gold_storm", sfx: "comm", speaker: "narrator", text: "『見よ、第7小隊！これぞ深淵の極致——【融光種】深淵の融光海王・オーバークラーケン！天蓋の塔へ至る最後の門番だ！』" },
      { bg: "gold_storm", speaker: "haruto", text: "チッ、とんでもねぇ迫力だぜ！ドームの耐圧ガラスが悲鳴を上げてやがる！" },
      { bg: "gold_storm", speaker: "valeria", text: "このままでは都市ごと圧壊してしまいますわ。まずは奴の周囲に展開された『融光触手』を断ち切り、本体の防御膜を剥がしましょう！" }
    ]
  },
  {
    id: "ch5_ep36", chapter: "第三十六話", title: "海王の影、蒼き再戦", subtitle: "深層炉外縁・残存クラーケン分体戦",
    reqClear: "ch5_ep35", battleEnemyId: "abyss_kraken", reward: { gems: 640, credits: 65000, books: 86, cores: 19 },
    scenes: [
      { bg: "aqua_city", bgm: "boss", sfx: "roar", fx: "shake", speaker: "narrator", text: "融光海王が放った深海エネルギーの奔流から、巨大な分体『アビス・クラーケン』が実体化して小隊の退路を塞いだ！" },
      { bg: "aqua_city", speaker: "mikoto", text: "分体とはいえ主霧獣に匹敵する強さですわ！油断せず、部位破壊と元素連携で一気に沈めましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "海王の分体を打ち砕き、本体への道を切り開く！" }
    ]
  },
  {
    id: "ch5_ep37", chapter: "第三十七話", title: "分断された深層ドーム、仲間たちの信頼", subtitle: "炉心制御区画・二正面作戦の立案",
    reqClear: "ch5_ep36", battleEnemyId: null, reward: { gems: 460, credits: 60000, books: 80, cores: 17 },
    scenes: [
      { bg: "camp_night", bgm: "story", speaker: "narrator", text: "分体を撃破した小隊は、決戦前のわずかな合間に制御区画の陰で最終作戦を練っていた。" },
      { bg: "camp_night", speaker: "chloe", text: "解析が終わりました！オーバークラーケンは深層炉の冷却パイプから絶えず黄金エネルギーを補給しています。" },
      { bg: "camp_night", speaker: "haruto", text: "なるほどな！だったらオレとコハル、メリッサの整備チームが裏から冷却バルブを強引に逆回転させて、補給を一時遮断するぜ！" },
      { bg: "camp_night", speaker: "melissa", text: "あたしたちが補給を止めた瞬間に、あんたたちが正面から一気に畳みかける——完璧な二正面作戦じゃない！" },
      { bg: "camp_night", speaker: "fiona", text: "みんなの体力と防壁は私とサクラさん、リッカさんで全力で支えますからね♪" },
      {
        bg: "camp_night", speaker: "aoi", text: "これまで出会ってきた全員の力が、今ひとつに繋がっていますね。隊長、最終作戦の開始宣言をお願いします！",
        choices: [
          { label: "「整備班が作る一瞬の隙を、全員の総力連携で必ず掴み取る！」", replySpeaker: "haruto", reply: "任せとけ隊長！絶対に最高のチャンスを作ってやるぜ！", bondChar: "haruto" },
          { label: "「誰一人欠けるな。全員で生きてこの深海から地上へ還るぞ！」", replySpeaker: "fiona", reply: "はいっ！誰一人倒れさせません、全員で笑いながら帰りましょう！", bondChar: "fiona" }
        ]
      }
    ]
  },
  {
    id: "ch5_ep38", chapter: "第三十八話", title: "冷却バルブ強行突破", subtitle: "深層炉配管区画・整備班護衛戦",
    reqClear: "ch5_ep37", battleEnemyId: "abyss_tentacle", reward: { gems: 520, credits: 62000, books: 82, cores: 18 },
    scenes: [
      { bg: "powerplant", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "ハルトたちが巨大バルブへ取り付いた瞬間、配管の陰から無数の触手が襲いかかる！" },
      { bg: "powerplant", speaker: "koharu", text: "あとちょっとでバルブが回り切るよ！みんな、ほんの数分だけ守ってて！" },
      { bg: "powerplant", speaker: "sylphy", text: "指一本触れさせるかよ！俺とルナリアで全部吹き飛ばしてやる！" },
      { bg: "danger", sfx: "roar", fx: "redflash", speaker: "protagonist", text: "整備班を守り抜け！護衛戦開始！" }
    ]
  },
  {
    id: "ch5_ep39", chapter: "第三十九話", title: "逆流する海流、剥がれた黄金の鎧", subtitle: "深層炉心・補給遮断成功",
    reqClear: "ch5_ep38", battleEnemyId: null, reward: { gems: 480, credits: 62000, books: 82, cores: 18 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "boom", fx: "flash", speaker: "narrator", text: "ゴォォォン……ッ！！ 逆回転した冷却ポンプが超高圧の深海水を炉心へ叩き込み、オーバークラーケンへ繋がっていた黄金の供給線が断ち切られた！" },
      { bg: "gold_storm", sfx: "roar", fx: "shake", speaker: "narrator", text: "苦悶の咆哮を上げた融光海王の周囲から、絶対防御の障壁がガラスのように砕け散っていく。" },
      { bg: "gold_storm", speaker: "haruto", text: "よしっ、補給カット完了だ！！今ならアイツの装甲にも刃が通るぜ隊長！！" },
      { bg: "gold_storm", speaker: "narrator", text: "『……小賢しい真似を！ならばその小隊ごと、この海溝の底へ圧し潰してやろう！オーバークラーケン、全出力解放！』" }
    ]
  },
  {
    id: "ch5_ep40", chapter: "第四十話", title: "黄金海溝の前哨突破", subtitle: "炉心中央足場・最終防衛触手戦",
    reqClear: "ch5_ep39", battleEnemyId: "abyss_tentacle", reward: { gems: 540, credits: 65000, books: 85, cores: 18 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", speaker: "narrator", text: "オーバークラーケンの懐へ飛び込む最後の足場。黄金の雷撃を帯びた触手が雨のように降り注ぐ。" },
      { bg: "gold_storm", speaker: "crow", text: "ここを抜ければいよいよ本体だ！全力でぶち抜くぞ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "海王の懐へ飛び込め！突破戦開始！" }
    ]
  },
  {
    id: "ch5_ep41", chapter: "第四十一話", title: "水没都市の灯火を背に", subtitle: "最終決戦直前・第7小隊の軌跡",
    reqClear: "ch5_ep40", battleEnemyId: null, reward: { gems: 500, credits: 66000, books: 86, cores: 18 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "黄金の嵐が渦巻く深海ドームの中央。ついに完全体となった『深淵の融光海王・オーバークラーケン』が、天を衝く巨躯で小隊を見下ろしていた。" },
      { bg: "gold_storm", speaker: "momo", text: "す、すっごい迫力……！でもね、ヴェルデ平原からここまで一緒に戦ってきたみんながいるから、あたし全然怖くないよ！" },
      { bg: "gold_storm", speaker: "lunaria", text: "当然よ！峡谷の雷竜も、雪原の帝王も、溶鉱炉の炎帝竜も、全部あたしたちが越えてきたんだから！" },
      { bg: "gold_storm", speaker: "mikoto", text: "ええ。この深海の海王を討ち果たせば、いよいよ天蓋の塔『アーク・スパイア』への道が開かれますわ。" },
      { bg: "gold_storm", speaker: "valeria", text: "方舟で待つ人々、そしてこの美しい海と大地のため——一撃たりとも退くわけには参りませんわ！" }
    ]
  },
  {
    id: "ch5_ep42", chapter: "第四十二話", title: "深海王の猛威、耐え抜け蒼き防壁", subtitle: "最終前哨・海王の強襲迎撃戦",
    reqClear: "ch5_ep41", battleEnemyId: "abyss_kraken", reward: { gems: 700, credits: 72000, books: 92, cores: 20 },
    scenes: [
      { bg: "gold_storm", bgm: "boss", sfx: "roar", fx: "shake", speaker: "narrator", text: "オーバークラーケンが放った海溝の圧力波が、周囲の深海結晶を巨大な海王の影へと変えて襲いかかる！" },
      { bg: "gold_storm", speaker: "rikka", text: "防壁を厚く保ちながら押し返します！ここで崩れるわけにはいきません！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "海王の先制猛攻を打ち砕け！戦闘開始！" }
    ]
  },
  {
    id: "ch5_ep43", chapter: "第四十三話", title: "全元素共鳴、深淵を照らす光", subtitle: "オーバークラーケン最終決戦・号令",
    reqClear: "ch5_ep42", battleEnemyId: null, reward: { gems: 560, credits: 72000, books: 92, cores: 20 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "boom", fx: "flash", speaker: "narrator", text: "前衛の影を払い除け、ついにオーバークラーケン本体の『融光巨腕』と『深層プラズマ核』が射程圏内へ収まった。" },
      { bg: "gold_storm", speaker: "chloe", text: "解析完了！奴の『融光巨腕』と『深層プラズマ核』の二箇所を破壊できれば、暴走する黄金出力が一気に崩壊します！" },
      { bg: "gold_storm", speaker: "celestia", text: "照準、完全固定。レイラ、準備はよろしいですね。" },
      { bg: "gold_storm", speaker: "leila", text: "いつでも撃てます。……深淵の闇ごと貫きましょう。" },
      {
        bg: "gold_storm", speaker: "aoi", text: "隊長、すべての準備が整いました！水没都市に光を呼び戻す、最後の号令をお願いします！！",
        choices: [
          { label: "「全員の絆と元素を重ね、深淵の融光海王を撃ち抜く！行くぞ第7小隊！」", replySpeaker: "aoi", reply: "了解しました、隊長！！第7クリアラー小隊、総員全力展開！！", bondChar: "aoi" },
          { label: "「冷静に大技を見極め、部位を砕いて完全勝利を掴み取る！」", replySpeaker: "valeria", reply: "お任せください！私たちの戦術と誇り、今ここで証明してみせますわ！", bondChar: "valeria" }
        ]
      },
      { bg: "gold_storm", sfx: "roar", fx: "shake", speaker: "narrator", text: "黄金の海溝を貫くように、第7小隊の戦術光が一斉に解き放たれた！" }
    ]
  },
  {
    id: "ch5_ep44", chapter: "第四十四話", title: "深淵の融光海王を超えて", subtitle: "【融光種】オーバークラーケン最終決戦",
    reqClear: "ch5_ep43", battleEnemyId: "radiant_kraken", reward: { gems: 1500, credits: 85000, books: 120, cores: 30 },
    scenes: [
      { bg: "gold_storm", bgm: "boss", sfx: "roar", fx: "shake", speaker: "narrator", text: "深海の圧力と過飽和の黄金光が渦巻く、かつてない死闘。水没都市と方舟の命運を懸けた最終決戦が始まった。" },
      { bg: "gold_storm", speaker: "lunaria", text: "ここまで磨き上げた全部の力、一滴残らず叩き込むわよ！行くわよ隊長っ！！" },
      { bg: "gold_storm", speaker: "protagonist", text: "第7クリアラー小隊、全力解放！！【融光種】深淵の融光海王・オーバークラーケンを撃破する！！" }
    ],
    epilogue: [
      { bg: "aqua_city", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "セレスティアとレイラの双撃が深層プラズマ核を貫き、小隊の総力連携が巨腕を砕いた瞬間——黄金の嵐は澄み渡る蒼い光へと変わり、静かに深海へ溶けていった。" },
      { bg: "aqua_city", speaker: "aoi", text: "……やりました！！融光海王オーバークラーケン、完全沈黙！深層炉の暴走も停止していきます！" },
      { bg: "aqua_city", speaker: "yuzu", text: "見て見て！濁ってた海水が、あっという間に透き通ってきたよぉ……！ネオンの光が、すっごく綺麗に海面まで届いてる！" },
      { bg: "aqua_city", speaker: "ran", text: "見事でした、隊長。議会部隊からも通信が入っています——『方舟中央議会の強硬派を制圧し、全権を現場指揮系統へ委譲した』とのことです。" },
      { bg: "aqua_city", speaker: "valeria", text: "これでようやく、方舟と地上が一つの想いのもとで手を取り合えますわね……！" },
      { bg: "ark_night", bgm: "tension", sfx: "alarm", fx: "shake", speaker: "narrator", text: "しかしその時——隊長が握りしめていた『起動キー』が突如として激しく共鳴し、遥か北東の空へ向かって蒼い光の柱を放った。" },
      { bg: "ark_night", sfx: "comm", speaker: "chloe", text: "なっ……！衛星観測に超高エネルギー反応！厚い雲海を突き破って、巨大な塔が姿を現しました——あれが『天蓋の塔・アーク・スパイア』です！！" },
      { bg: "ark_night", sfx: "roar", fx: "redflash", speaker: "narrator", text: "『……よくぞここまで辿り着いた、第7小隊。オーバークラーケンすら越えた君たちのデータをもって——ついに最後の鍵が揃った』" },
      { bg: "ark_night", speaker: "narrator", text: "『天蓋の塔の最上階で待っているぞ。百年の眠りから目覚める、原初の災厄『ゼロ』とともにね……！』" },
      { bg: "verde_morning", bgm: "story", speaker: "mikoto", text: "……すべての元凶が眠る『天蓋の塔・アーク・スパイア』が、ついに姿を現しましたわね。" },
      { bg: "verde_morning", speaker: "lunaria", text: "上等じゃない！ノクスの狂気も、百年の呪縛も、天蓋の塔のてっぺんで全部終わらせてやろうじゃないの！" },
      { bg: "verde_morning", speaker: "protagonist", text: "起動キーは俺たちの手にある。方舟と地上の未来を掴み取るため——最後の決戦地『天蓋の塔・アーク・スパイア』へ進軍するぞ！" }
    ]
  }
];
