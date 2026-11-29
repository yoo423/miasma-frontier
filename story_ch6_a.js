window.MF_STORY_CH6_A = [
  {
    id: "ch6_ep1", chapter: "第一話", title: "蒼天を貫く白亜の塔", subtitle: "最終開拓領域・天蓋の塔アーク・スパイア外門",
    reqClear: "ch5_ep44", battleEnemyId: null, reward: { gems: 460, credits: 48000, books: 70, cores: 16 },
    scenes: [
      { bg: "gold_storm", bgm: "story", speaker: "narrator", text: "水没都市の深淵から持ち帰った八面体の『起動キー』が、乾いた荒野の風に呼応して淡い蒼光を放っている。" },
      { bg: "gold_storm", speaker: "narrator", text: "第7クリアラー小隊の目の前に聳え立つのは、厚い瘴霧の雲海を真っ二つに突き抜ける白亜の巨塔——『天蓋の塔アーク・スパイア』だった。" },
      { bg: "gold_storm", speaker: "aoi", text: "ついにここまで辿り着きましたね、隊長……！遠くから何度も見上げてきた塔が、今こうして目の前にあるなんて。" },
      { bg: "gold_storm", speaker: "lunaria", text: "見上げてるだけで首が痛くなる高さじゃない！でも、あの一番上にノクスと『ゼロ』がいるなら、登り切ってやるだけよ！" },
      { bg: "gold_storm", speaker: "chloe", text: "外門の認証スリットを確認しました。アクア・メトロポリスで回収した起動キーを差し込めば、百年閉じられていた封印が解除されるはずです。" },
      { bg: "gold_storm", speaker: "ran", text: "方舟都市リベルタの住民たちも、上空から私たちの行方を見守っています。ここからは一歩も引けない正念場です。" },
      { bg: "gold_storm", speaker: "valeria", text: "ノクスは必ずこの塔の全域に迎撃網を張り巡らせているはずですわ。ですが、幾多の領域を越えてきた私たちを止めることなどできません。" },
      { bg: "gold_storm", sfx: "gift", fx: "flash", speaker: "narrator", text: "隊長が起動キーを白亜の台座へ差し込んだ瞬間、重厚な地響きとともに巨大な外門が左右へゆっくりと開かれていく。" },
      {
        bg: "gold_storm", speaker: "aoi", text: "外門が開きました！隊長、突入の前にみんなへ一言お願いします！",
        choices: [
          { label: "「ここまで積み上げてきた絆のすべてを懸けて、青い空を取り戻すぞ！」", replySpeaker: "aoi", reply: "はいっ！第7小隊、全員で必ず笑顔で帰還しましょう！", bondChar: "aoi" },
          { label: "「誰一人欠けさせない。背中を預け合って最上階まで突き進むぞ！」", replySpeaker: "lunaria", reply: "当然でしょ！あんたの隣はあたしが一番近くで焼き拓いてあげるわ！", bondChar: "lunaria" }
        ]
      },
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "門の奥から響く鋭い警報音とともに、硬質な結晶装甲を纏った霧獣の群れが一斉に飛び出してきた！" }
    ]
  },
  {
    id: "ch6_ep2", chapter: "第二話", title: "白亜の外門を砕く先陣", subtitle: "外門防衛区画・結晶装甲霧獣迎撃戦",
    reqClear: "ch6_ep1", battleEnemyId: "crystal_beetle", reward: { gems: 480, credits: 50000, books: 72, cores: 16 },
    scenes: [
      { bg: "powerplant", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "塔の外門を抜けた直後の広間は、侵入者を焼き払うための第一防衛区画となっていた。高濃度のミアズマを浴びて異様に肥大化した結晶甲虫が立ち塞がる。" },
      { bg: "powerplant", speaker: "haruto", text: "こいつら、昔戦った奴らより装甲が分厚くなってやがる！塔のエネルギーを吸い上げてるみてぇだな！" },
      { bg: "powerplant", speaker: "koharu", text: "どんなに硬い甲羅だって関係ないよ！あたしの重槌で正面からひび割れさせてやるっ！" },
      { bg: "powerplant", speaker: "chloe", text: "装甲の継ぎ目にエネルギー流の集中点があります！体勢を崩してから一気に属性連携を叩き込みましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "外門の防衛網を突破する！総員、攻撃開始！" }
    ]
  },
  {
    id: "ch6_ep3", chapter: "第三話", title: "百年前の残響と白亜の回廊", subtitle: "塔第一層・旧文明アーカイブ回廊",
    reqClear: "ch6_ep2", battleEnemyId: null, reward: { gems: 460, credits: 49000, books: 70, cores: 16 },
    scenes: [
      { bg: "frost_lab", bgm: "story", speaker: "narrator", text: "防衛群を突破した先には、傷ひとつない白亜の壁と光の回路が天へと伸びる巨大な回廊が広がっていた。" },
      { bg: "frost_lab", speaker: "momo", text: "わぁ……！外の荒れた大地とは全然ちがうよ！すっごく静かで、きれいな場所だね……。" },
      { bg: "frost_lab", speaker: "sakura", text: "壁に刻まれているのは……百年前の人々が描いた、青空と森の記録映像でしょうか。" },
      { bg: "frost_lab", speaker: "chloe", text: "壁面の端末にアクセスできました。……隊長、見てください。この塔はもともと『大気再生プラント』として、世界中の技術者が力を合わせて築き上げたものだったんです。" },
      { bg: "frost_lab", speaker: "belle", text: "水晶玉が淡く震えていますわ。……かつてここで働いていた人々の、切実な祈りのような残響が満ちていますの。" },
      { bg: "frost_lab", speaker: "noah", text: "けれど、この先の上層階からは、まったく異質な高圧電流の気配が流れ込んでいます。誰かが浄化回路を兵器転用していますね。" },
      { bg: "frost_lab", bgm: "tension", sfx: "comm", speaker: "narrator", text: "突如、回廊の天井モニターが一斉に点灯し、冷ややかな微笑みを浮かべたドクター・ノクスの姿が映し出された。" },
      { bg: "frost_lab", speaker: "narrator", text: "『ようこそ、我が実験の最高傑作であるアーク・スパイアへ。起動キーをここまで運んでくれた労はねぎらってやろう』" },
      { bg: "frost_lab", speaker: "ran", text: "ドクター・ノクス！今すぐ塔の制御権を解放し、降伏しなさい！方舟と地上の命をこれ以上弄ぶことは許さない！" },
      { bg: "frost_lab", speaker: "narrator", text: "『降伏だと？滑稽だな、警備隊長。愚かな多数派に星を委ねた結果が百年の滅びだ。私は『ゼロ』の力で世界を焼き直し、選ばれし進化の扉を開くのだよ』" },
      { bg: "frost_lab", sfx: "alarm", fx: "flash", speaker: "narrator", text: "ノクスの映像が消えると同時に、回廊の天井隔壁が開き、高圧雷撃を纏った翼竜の咆哮が轟き渡った！" }
    ]
  },
  {
    id: "ch6_ep4", chapter: "第四話", title: "雷鳴の迎撃空域", subtitle: "第一層吹き抜け・サンダー・ワイバーン迎撃戦",
    reqClear: "ch6_ep3", battleEnemyId: "thunder_wyvern", reward: { gems: 500, credits: 52000, books: 74, cores: 17 },
    scenes: [
      { bg: "powerplant", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "吹き抜けの縦穴から急降下してきたのは、塔の送電コイルから直接雷を吸い上げ、紫電を纏った『サンダー・ワイバーン』だった！" },
      { bg: "powerplant", speaker: "melissa", text: "ちょっ、送電塔の電力を丸飲みしてるじゃない！放電の威力が桁違いになってるわよ！" },
      { bg: "powerplant", speaker: "celestia", text: "翼の付け根にある発電器官を撃ち抜けば、帯電状態を断てます。私が照準を合わせますので、前衛は回避と防壁を。" },
      { bg: "powerplant", speaker: "sylphy", text: "空を飛ぶ奴には、こっちも最速の風で張り付いてやるぜ！逃がしはしねぇ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "雷竜を撃墜し、上層への昇降ゲートを確保するぞ！" }
    ]
  },
  {
    id: "ch6_ep5", chapter: "第五話", title: "偽りの楽園・記憶回廊", subtitle: "第二層・環境再現フロア『緑野』へ",
    reqClear: "ch6_ep4", battleEnemyId: null, reward: { gems: 480, credits: 51000, books: 72, cores: 17 },
    scenes: [
      { bg: "camp_dusk", bgm: "story", speaker: "narrator", text: "昇降ゲートを抜けて第二層へ足を踏み入れた小隊は、目の前の光景に息を呑んだ。塔の内部であるはずの空間に、夕陽に染まる広大な草原と密林が広がっていたのだ。" },
      { bg: "camp_dusk", speaker: "yuzu", text: "えっ……！？ここ、塔の中だよね？風も土の匂いも、ヴェルデ平原そっくりだよぉ！" },
      { bg: "camp_dusk", speaker: "chloe", text: "光学投影と気象制御装置による『環境再現フロア』です！ノクスは各地の開拓領域のデータをこの塔に集積し、擬似生態系を構築していたんですね……！" },
      { bg: "camp_dusk", speaker: "mint", text: "……でも、この草の匂いはどこか冷たい。本当の森じゃない。奥から、すごく重たくて大きな足音が近づいてるよ。" },
      { bg: "camp_dusk", bgm: "tension", sfx: "comm", speaker: "narrator", text: "『この塔の試練は、君たちが辿ってきた戦いの記憶そのものだ。かつて辛うじて退けた主たちを、より完全な形で再構築してやったぞ。乗り越えてみせろ！』" },
      { bg: "camp_dusk", speaker: "crow", text: "チッ、趣味の悪い野郎だぜ。過去の亡霊を並べ立てて、俺たちの足を止めようって魂胆か。" },
      {
        bg: "camp_dusk", speaker: "protagonist", text: "どれほど強化されていようと、一度越えた壁に負けるわけにはいかない。陣形を整えよう。",
        choices: [
          { label: "「あの頃より俺たちは何倍も強くなっている。正面から叩き伏せるぞ！」", replySpeaker: "haruto", reply: "おうさ！今のオレたちの力、ノクスの奴に見せつけてやろうぜ！", bondChar: "haruto" },
          { label: "「偽物の環境でも敵の弱点は変わらない。冷静に連携で崩そう」", replySpeaker: "chloe", reply: "はいっ！過去の解析データをすべて引き出します！", bondChar: "chloe" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep6", chapter: "第六話", title: "再臨せし密林の巨獣", subtitle: "記憶回廊・緑野『モス・ベヒーモス』戦",
    reqClear: "ch6_ep5", battleEnemyId: "moss_behemoth", reward: { gems: 520, credits: 54000, books: 76, cores: 18 },
    scenes: [
      { bg: "camp_dusk", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "偽りの密林をなぎ倒し、巨木のような角と苔の装甲を纏った『モス・ベヒーモス』が地響きとともに姿を現した！" },
      { bg: "camp_dusk", speaker: "fiona", text: "以前戦った個体より再生力が上がっています！長期戦になる前に、炎属性で一気に焼き切るのが得策です！" },
      { bg: "camp_dusk", speaker: "iris", text: "フッ、好都合だ。偽りの森ごと、私の紅蓮の刃で灰にしてやろう！" },
      { bg: "camp_dusk", speaker: "rikka", text: "突進の衝撃波が来ます！私が氷壁で受け止めますので、その隙に反撃を！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "記憶の巨獣を打ち破り、次の階層へ進むぞ！" }
    ]
  },
  {
    id: "ch6_ep7", chapter: "第七話", title: "灼熱の記憶と折れない炎", subtitle: "第三層・再現溶鉱炉『カルデラ回廊』",
    reqClear: "ch6_ep6", battleEnemyId: null, reward: { gems: 480, credits: 52000, books: 74, cores: 17 },
    scenes: [
      { bg: "caldera", bgm: "tension", speaker: "narrator", text: "緑野の隔壁を越えた途端、頬を焼くような熱風が吹き付けた。第三層に再現されていたのは、溶岩が脈打つ『イグニス・カルデラ』の灼熱炉だった。" },
      { bg: "caldera", speaker: "momo", text: "あちちっ！さっきまで草原だったのに、今度は溶鉱炉だよぉ！ノクスって本当に意地悪だねっ！" },
      { bg: "caldera", speaker: "kaede", text: "みんな、こまめに水分を摂ってね！特製の冷たいミント水を配るから、熱気にやられないように！" },
      { bg: "caldera", speaker: "leila", text: "熱源反応、前方三百メートルに単体の超高熱体を確認。……カルデラの主と同型、しかも外殻温度がさらに上昇しています。" },
      { bg: "caldera", speaker: "lunaria", text: "炎の勝負ならこっちだって負ける気はないわ！……でも隊長、さすがにここは水と氷の援護も頼りにしていい？" },
      { bg: "caldera", speaker: "marina", text: "もちろん任せて、ルナリア！私の水流で熱気を冷やしながら、一気に蒸発コンボを決めちゃおうよ！" },
      { bg: "caldera", speaker: "mikoto", text: "私の氷華も添えましょう。灼熱の偽りなど、凍てつかせてみせますわ。" },
      {
        bg: "caldera", speaker: "protagonist", text: "溶岩流の向こうから巨体が這い上がってくる。迎え撃つ準備だ！",
        choices: [
          { label: "「マリナとミコトで熱を封じ、一気に弱点を貫く！」", replySpeaker: "marina", reply: "了解っ！深海の冷たい波、たっぷり浴びせてあげるね！", bondChar: "marina" },
          { label: "「ルナリアとイリスで正面から押し返し、崩しに繋げよう！」", replySpeaker: "iris", reply: "いい判断だ隊長！炎の格の違いを教えてやろう！", bondChar: "iris" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep8", chapter: "第八話", title: "紅蓮の溶岩竜、再び", subtitle: "記憶回廊・灼熱『マグマ・サラマンダー』戦",
    reqClear: "ch6_ep7", battleEnemyId: "magma_salamander", reward: { gems: 540, credits: 56000, books: 78, cores: 18 },
    scenes: [
      { bg: "caldera", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "溶岩の池を吹き飛ばし、煮えたぎるマグマの鎧を纏った『マグマ・サラマンダー』が咆哮を上げた！" },
      { bg: "caldera", speaker: "valeria", text: "熱波の勢いが凄まじいですわ！防御札と回復のタイミングを合わせ、確実に体勢を崩しますわよ！" },
      { bg: "caldera", speaker: "lily", text: "炎の嵐はすべて私の聖壁で受け止めます！どうか安心して前へ出てください、隊長！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "灼熱の記憶を乗り越える！戦闘開始！" }
    ]
  },
  {
    id: "ch6_ep9", chapter: "第九話", title: "方舟から届く無数の灯り", subtitle: "中間中継室・リベルタ市民からの応援通信",
    reqClear: "ch6_ep8", battleEnemyId: null, reward: { gems: 500, credits: 54000, books: 76, cores: 18 },
    scenes: [
      { bg: "camp_night", bgm: "home", speaker: "narrator", text: "灼熱層を突破した先の中継室は、かつて塔の保守要員が休息していた静かな観測ラウンジだった。大きな窓の向こう、雲海の遥か上方に方舟都市リベルタの灯りが瞬いている。" },
      { bg: "camp_night", speaker: "serina", text: "ふぅ……少しだけ呼吸を整えましょうか。みんな本当によく頑張っていますから、今夜は穏やかな旋律を奏でますね。" },
      { bg: "camp_night", speaker: "narrator", text: "セリーナの澄んだ歌声がラウンジに溶け込んだとき、クロエの携帯端末が温かな音を立てて受信ランプを灯した。" },
      { bg: "camp_night", sfx: "comm", speaker: "chloe", text: "あっ……！方舟都市リベルタの民間通信網から、暗号化されていない公開メッセージが次々に届いています！" },
      { bg: "camp_night", speaker: "aoi", text: "読んでみてください、クロエさん！" },
      { bg: "camp_night", speaker: "chloe", text: "『第7小隊の皆さん、塔の外門が開いた光を空から見ました！』『強硬派の議会にはもう従いません、私たちの未来を託します！』『絶対に生きて帰ってきてください！』……何千件も届いています！" },
      { bg: "camp_night", speaker: "ran", text: "……っ。市民たちが自ら声を上げてくれたのですね。私たちが各地で灯してきた浄化ビーコンの光は、確かに人々の心へ届いていたのです。" },
      { bg: "camp_night", speaker: "haruto", text: "へっ、こりゃあ負けられなくなったな！背中に方舟丸ごとの期待を背負ってるんじゃ、気合が入らねぇわけがねぇ！" },
      {
        bg: "camp_night", speaker: "serina", text: "みんなの祈りが、こんなにも温かく背中を押してくれています。隊長さん、次の階層へ向かう前に少しだけ気持ちを聞かせてください。",
        choices: [
          { label: "「みんなの想いを背負って、必ず青空の下で再会しよう」", replySpeaker: "serina", reply: "はいっ！その日のために、私の歌は最後まで枯らしませんからね。", bondChar: "serina" },
          { label: "「リリィ、この先さらに激しい戦いになる。小隊の守りを頼むぞ」", replySpeaker: "lily", reply: "お任せください！市民の願いも仲間の命も、この盾で必ず守り抜きます！", bondChar: "lily" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep10", chapter: "第十話", title: "深淵の記憶を断つ蒼海", subtitle: "第四層・再現深海『アビス・クラーケン』戦",
    reqClear: "ch6_ep9", battleEnemyId: "abyss_kraken", reward: { gems: 560, credits: 58000, books: 80, cores: 19 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "第四層は高圧の擬似海水がガラス回廊を覆う深海再現区画。記憶回廊の門番として、再び『アビス・クラーケン』が巨大な触手を広げて立ち塞がった！" },
      { bg: "aqua_city", speaker: "yuzu", text: "うわっ、さっき戦ったばっかりなのにまたクラーケンだよぉ！しかも水の圧力がもっと重くなってる！" },
      { bg: "aqua_city", speaker: "melissa", text: "何度出てこようが、水中の相手に雷が効くって理屈は変わらないわ！感電させて丸焼きにしてやりなさい！" },
      { bg: "aqua_city", speaker: "celestia", text: "発光コアの位置は把握済みです。私の照準に合わせて、一気に部位を粉砕しましょう。" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "深海の王を越え、塔の上層中枢へ駆け上がるぞ！" }
    ]
  },
  {
    id: "ch6_ep11", chapter: "第十一話", title: "全戦力集結・天蓋への総進撃", subtitle: "中央連絡橋・別働隊合流と最終決戦への誓い",
    reqClear: "ch6_ep10", battleEnemyId: null, reward: { gems: 520, credits: 56000, books: 78, cores: 19 },
    scenes: [
      { bg: "gold_storm", bgm: "story", sfx: "gift", fx: "flash", speaker: "narrator", text: "記憶回廊の第四層を突破し、外気へ開かれた巨大な連絡橋へ出た第7小隊。そこへ、別ルートから塔の動力妨害を行っていた仲間たちと自律ロボ隊員たちが続々と合流を果たした。" },
      { bg: "gold_storm", speaker: "lily", text: "隊長、無事合流いたしました！下層の増援ゲートは私とガード子たちで完全に封鎖済みです！" },
      { bg: "gold_storm", speaker: "marina", text: "補給ラインも確保したよ！これで後ろを気にせず、最上階まで一直線に突き進めるね！" },
      { bg: "gold_storm", speaker: "iris", text: "フッ、どうやら一番美味しい舞台はここかららしいな。私の紅蓮の刃も待ちくたびれていたところだ。" },
      { bg: "gold_storm", speaker: "mikoto", text: "ここから先は、塔のさらに奥——ノクスが『人工融光化』の実験を繰り返してきた禁断の区画ですわ。凄まじい瘴気と光が渦巻いています。" },
      { bg: "gold_storm", speaker: "chloe", text: "生体センサーに超高エネルギー反応が三つ……いえ、そのさらに奥にも規格外の守護反応が一つ見えます！これまで私たちが倒した『融光種』のデータが、塔の動力で再構成されているんです！" },
      { bg: "gold_storm", speaker: "aoi", text: "どんな化け物が待ち受けていようと、今の私たちなら絶対に乗り越えられます。だって、これまで出会った全員がここに揃っているんですから！" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "見上げる空のすぐ先に、天蓋の最上層がある。総員、最後の登攀へ挑むぞ！",
        choices: [
          { label: "「全員の力を合わせて、融光実験棟を一気に突破しよう！」", replySpeaker: "mikoto", reply: "ええ、貴方の号令があれば、どのような災厄も恐るるに足りませんわ。", bondChar: "mikoto" },
          { label: "「ここからは一戦一戦が総力戦だ。抜かりなくいこう！」", replySpeaker: "celestia", reply: "承知しました。私の全射程、貴方のためにすべて注ぎ込みます。", bondChar: "celestia" }
        ]
      }
    ]
  }
];

window.MF_STORY_CH6_A.push(
  {
    id: "ch6_ep12", chapter: "第十二話", title: "凍てつく融光実験棟", subtitle: "第五層・極低温融光区画へ突入",
    reqClear: "ch6_ep11", battleEnemyId: null, reward: { gems: 520, credits: 58000, books: 80, cores: 20 },
    scenes: [
      { bg: "frost_lab", bgm: "tension", speaker: "narrator", text: "中央連絡橋を越えた第五層は、白銀の霜と蒼白い培養槽が林立する『融光実験棟』だった。吐く息が瞬時に白く凍りつく。" },
      { bg: "frost_lab", speaker: "rikka", text: "この冷気……単なる低温空調ではありません。雪原で対峙した『融光種』と同質の、超高密度の氷結ミアズマが充満しています！" },
      { bg: "frost_lab", speaker: "chloe", text: "培養槽の記録ログを照合しました。ドクター・ノクスは各地の霧獣をただ放置していたのではなく、この塔へ生体データを転送し、人為的に『融光化』を再現する実験を続けていたんです……！" },
      { bg: "frost_lab", speaker: "fiona", text: "自然の命を歪め、苦しみながら暴走する化け物を量産していたなんて……あまりにも残酷です。" },
      { bg: "frost_lab", speaker: "mikoto", text: "凍てつく苦悶の気配が、奥の格納庫から溢れ出しておりますわ。……どうやら、最初に立ち塞がる『白銀の帝王』が目を覚ましたようです。" },
      { bg: "frost_lab", sfx: "roar", fx: "shake", speaker: "narrator", text: "ガガガガッ……！！ 巨大な耐圧ガラスが内側からひび割れ、絶対零度の冷気とともに重厚な蹄の音が響き渡った！" },
      {
        bg: "frost_lab", speaker: "valeria", text: "融光化した氷の巨獣が来ますわ。隊長、ここはどの布陣で迎え撃ちますか？",
        choices: [
          { label: "「ルナリアとイリスの炎で氷装甲を融かし、一気に融解反応を叩き込む！」", replySpeaker: "lunaria", reply: "待ってました！凍った実験室ごと、あたしの炎で溶かし尽くしてやるわよ！", bondChar: "lunaria" },
          { label: "「リリィの聖壁とセリーナの癒やしで冷気を耐え、確実に体勢を崩そう！」", replySpeaker: "lily", reply: "お任せください！どれほど凍てつく一撃も、この盾で必ず弾き返します！", bondChar: "lily" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep13", chapter: "第十三話", title: "絶対零度の再臨", subtitle: "第五層格納庫・融光帝王『ラディアント・マンモス』戦",
    reqClear: "ch6_ep12", battleEnemyId: "radiant_mammoth", reward: { gems: 600, credits: 64000, books: 86, cores: 22 },
    scenes: [
      { bg: "frost_field", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "砕け散った培養槽の残骸を踏み砕き、黄金と蒼氷の光を纏った巨体——『絶対零度の帝王マンモス』が咆哮とともに突進してきた！" },
      { bg: "frost_field", speaker: "haruto", text: "うおっ、床ごと凍らせやがった！足場を取られる前に、巨牙と氷冠の弱点を狙い撃つぞ！" },
      { bg: "frost_field", speaker: "iris", text: "フッ、上等だ。偽りの氷帝め、私の紅蓮の一閃でその凍てつく苦しみから解き放ってやろう！" },
      { bg: "frost_field", speaker: "serina", text: "凍傷対策の回復準備は万全です！皆さんの背中、私の歌でしっかり支えますからね！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "融光マンモスを討ち払い、凍てつく実験棟を突破せよ！" }
    ]
  },
  {
    id: "ch6_ep14", chapter: "第十四話", title: "歪められた進化の記録", subtitle: "第六層連絡路・ノクスの研究日誌",
    reqClear: "ch6_ep13", battleEnemyId: null, reward: { gems: 540, credits: 60000, books: 82, cores: 20 },
    scenes: [
      { bg: "frost_lab", bgm: "story", speaker: "narrator", text: "氷結区画の隔壁を閉じた先、第六層へ続く連絡路の端末に、暗号の解けた古い音声ログが残されていた。" },
      { bg: "frost_lab", sfx: "comm", speaker: "narrator", text: "『記録412。……また失敗だ。方舟の上層部は地上の浄化を諦め、限られた血統だけを延命させる方針へ舵を切った。このままでは人類は百年以内に緩やかに滅ぶ』" },
      { bg: "frost_lab", speaker: "aoi", text: "これ……ドクター・ノクスの、ずっと昔の声でしょうか？今よりずっと、焦りと哀しみが混じっているように聞こえます。" },
      { bg: "frost_lab", sfx: "comm", speaker: "narrator", text: "『ならば、私が書き換えるしかない。ミアズマに適応できぬ脆弱な肉体を捨て、原初の光——『ゼロ』の因子を取り込むことで、人類は霧の中でも生きられる新種へ至るのだ』" },
      { bg: "frost_lab", speaker: "crow", text: "……なるほどな。最初は滅びへの恐怖と絶望から始まった研究が、いつの間にか『世界を自分の手で作り直す』狂気へすり替わっちまったってわけか。" },
      { bg: "frost_lab", speaker: "ran", text: "どれほど切実な動機があったとしても、多くの命を犠牲にし、地上と方舟の未来を踏みにじる行為は断じて許されません。" },
      { bg: "frost_lab", speaker: "valeria", text: "ええ。絶望に屈して人間であることを捨てるなど、開拓者の道ではありませんわ。私たちは、人の心のままでこの星を取り戻します。" },
      { bg: "frost_lab", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "その時、第六層の隔壁が真っ赤に熱せられ、溶岩の臭いとともに灼熱の融光反応が警報を鳴らし始めた！" }
    ]
  },
  {
    id: "ch6_ep15", chapter: "第十五話", title: "紅蓮業火の再構成", subtitle: "第六層灼熱炉・融光炎帝『ラディアント・サラマンダー』戦",
    reqClear: "ch6_ep14", battleEnemyId: "radiant_salamander", reward: { gems: 620, credits: 66000, books: 88, cores: 22 },
    scenes: [
      { bg: "caldera", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "第六層の炉心区画を焼き尽くすように、眩い黄金の炎を噴き上げる『紅蓮業火の炎帝竜』が巨大な尾を叩きつけた！" },
      { bg: "caldera", speaker: "koharu", text: "うわぁっ、カルデラの時より火の勢いがすごいよ！床の鉄板まで真っ赤に溶けちゃってる！" },
      { bg: "caldera", speaker: "marina", text: "大丈夫、私の水流と防壁で熱波を押し返すよ！水と氷を絶やさず重ねて、一気に冷却ブレイクを狙おう！" },
      { bg: "caldera", speaker: "mikoto", text: "ええ、紅蓮の暴威など極氷の陣で封じ込めますわ。隊長、連携の合図を！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "融光炎帝竜を打ち倒し、上層区画へ駆け上がれ！" }
    ]
  },
  {
    id: "ch6_ep16", chapter: "第十六話", title: "深層水槽と方舟の記憶", subtitle: "第七層・高圧深海培養区画",
    reqClear: "ch6_ep15", battleEnemyId: null, reward: { gems: 540, credits: 62000, books: 84, cores: 21 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", speaker: "narrator", text: "灼熱の炉を抜けた第七層は、一転して巨大な耐圧ガラスの円柱水槽がそびえ立つ青暗い空間だった。水槽の奥で、無数のネオン光が脈打っている。" },
      { bg: "aqua_city", speaker: "yuzu", text: "ここは……アクア・メトロポリスと同じ深海の圧力が再現されてるよぉ。水槽の奥から、すごく大きな鼓動が響いてくる……。" },
      { bg: "aqua_city", speaker: "chloe", text: "待ってください！この水槽のデータケーブル、塔の中枢だけじゃなく、方舟都市リベルタの旧気象制御ユニットとも直結しています！" },
      { bg: "aqua_city", speaker: "noah", text: "つまり、ここを守っている融光種を倒して回路を切り離せば、ノクスが方舟へ干渉する手段を完全に断てるということですね。" },
      { bg: "aqua_city", speaker: "leila", text: "……水槽の圧力が限界値を超えました。隔壁が弾けます、全員衝撃に備えてください！" },
      { bg: "aqua_city", sfx: "boom", fx: "shake", speaker: "narrator", text: "ドゴォォン！！ 耐圧ガラスが砕け、奔流とともに紫と黄金に輝く巨大な触手がフロア全体へ雪崩れ込んだ！" },
      {
        bg: "aqua_city", speaker: "melissa", text: "来たわね、深淵の融光海王！水浸しのフロアなら、雷属性の出番じゃない隊長！？",
        choices: [
          { label: "「メリッサとセレスティアの雷撃で感電させ、一気にコアを砕く！」", replySpeaker: "melissa", reply: "いいわね最高よ！高圧放電のフルコースを味わわせてやりなさい！", bondChar: "melissa" },
          { label: "「ユズとマリナで水流を抑え、全員の総攻撃で押し切るぞ！」", replySpeaker: "yuzu", reply: "わかったよぉ！波の流れを全部あたしたちの味方に変えちゃうねっ！", bondChar: "yuzu" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep17", chapter: "第十七話", title: "深淵ネオンの咆哮", subtitle: "第七層水槽区画・融光海王『ラディアント・クラーケン』戦",
    reqClear: "ch6_ep16", battleEnemyId: "radiant_kraken", reward: { gems: 640, credits: 68000, books: 90, cores: 23 },
    scenes: [
      { bg: "aqua_city", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "奔流の渦から姿を現したのは、煌めくネオン回路と黄金の融光外殻を纏った『深淵ネオン・リヴァイアサン』だった！" },
      { bg: "aqua_city", speaker: "celestia", text: "水膜を纏った瞬間は防御が上がります。崩し札と雷撃を重ね、露出する発光コアを撃ち抜きましょう。" },
      { bg: "aqua_city", speaker: "sylphy", text: "三体目の融光種だろうが関係ねぇ！俺たちのスピードで触手ごと斬り刻んでやるぜ！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "最後の融光実験体を撃破し、天蓋の門へ到達せよ！" }
    ]
  },
  {
    id: "ch6_ep18", chapter: "第十八話", title: "天蓋前室の静かな夜", subtitle: "第八層展望回廊・決戦前の語らい",
    reqClear: "ch6_ep17", battleEnemyId: null, reward: { gems: 560, credits: 64000, books: 86, cores: 22 },
    scenes: [
      { bg: "camp_night", bgm: "home", speaker: "narrator", text: "三体の融光種をすべて退けた第7小隊は、厚い雲海を完全に突き抜けた第八層『天蓋前室』へ到達した。ガラス天井の向こうには、瘴霧に遮られない満天の星空が広がっている。" },
      { bg: "camp_night", speaker: "momo", text: "すごーい……っ！雲の上って、こんなに星がいっぱい見えるんだね！手を伸ばしたら届きそうだよ隊長！" },
      { bg: "camp_night", speaker: "sakura", text: "この美しい空を、地上で暮らすみんなにも早く見せてあげたいですね。" },
      { bg: "camp_night", speaker: "kaede", text: "みんな、ここまで本当にお疲れさま！最後の戦いに向けて、温かいスープと特製おにぎりを用意したよ。しっかり食べて力を蓄えてね。" },
      { bg: "camp_night", speaker: "mint", text: "……ねえ隊長。この上の階から、さっきまでの霧獣とは全然ちがう、澄んでいて冷たい光の気配が聞こえるよ。まるで『星そのもの』みたいな強い音……。" },
      { bg: "camp_night", speaker: "chloe", text: "はい、センサーにも確認されました。最上層『ゼロの玉座』へ至る直前の回廊に、旧文明が残した最強の自動防衛機構——天蓋の守護天使『セラフ』が待機しています。" },
      { bg: "camp_night", speaker: "aoi", text: "セラフを越えれば、いよいよドクター・ノクスと原初の災厄『ゼロ』の元へ辿り着きます。……隊長、ここまで一緒に歩んでこられて、本当によかったです。" },
      {
        bg: "camp_night", speaker: "protagonist", text: "満天の星の下、仲間たちの顔を見渡す。決戦を前に、一番伝えたい言葉を口にした。",
        choices: [
          { label: "「誰か一人でも欠けていたらここまで来られなかった。みんな、ありがとう」", replySpeaker: "aoi", reply: "……っ、そんなこと言われたら泣いちゃいますよ隊長。最後まで全員で駆け抜けましょう！", bondChar: "aoi" },
          { label: "「この星空を地上の当たり前にするために、必ず勝ち抜こう」", replySpeaker: "valeria", reply: "ええ、必ず成し遂げましょう。歴史に刻まれる夜明けを、私たちの手で！", bondChar: "valeria" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep19", chapter: "第十九話", title: "雲海を裂く黄金の雷翼", subtitle: "第九層防空回廊・天蓋防衛網の起動",
    reqClear: "ch6_ep18", battleEnemyId: null, reward: { gems: 560, credits: 65000, books: 88, cores: 22 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "narrator", text: "最上層直下の防空回廊へ足を踏み入れた瞬間、白亜の床に黄金の幾何学模様が走り、塔の最終防衛プロトコルが発動した。" },
      { bg: "gold_storm", sfx: "comm", speaker: "narrator", text: "『警告。未承認の生体群が天蓋中枢へ接近。防衛レベルを最高位へ引き上げ、迎撃翼および守護天使セラフを起動します』" },
      { bg: "gold_storm", speaker: "ran", text: "塔そのものが私たちを排除しに来ました！頭上を見てください、黄金の光を纏った竜が急降下してきます！" },
      { bg: "gold_storm", speaker: "celestia", text: "あれは……融光化した雷竜『ラディアント・ワイバーン』！セラフの前衛として配置されていたのですね。" },
      { bg: "gold_storm", speaker: "haruto", text: "上等だ！天使だろうが黄金の竜だろうが、まとめて吹き飛ばして扉をこじ開けてやるぜ！" }
    ]
  },
  {
    id: "ch6_ep20", chapter: "第二十話", title: "天蓋の防空網を撃ち抜け", subtitle: "第九層防空回廊・融光雷竜『ラディアント・ワイバーン』戦",
    reqClear: "ch6_ep19", battleEnemyId: "radiant_wyvern", reward: { gems: 660, credits: 72000, books: 94, cores: 24 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "雲海を切り裂き、黄金の稲妻を纏った『ラディアント・ワイバーン』が防空回廊へ急降下した！" },
      { bg: "gold_storm", speaker: "fiona", text: "連撃と帯電ダメージが凄まじいです！防御札と回復を切らさず、チャージの瞬間に崩しを叩き込みましょう！" },
      { bg: "gold_storm", speaker: "kaede", text: "見切ってみせます。雷の軌道さえ読めれば、必ず斬り伏せられるはずです！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "黄金の防空翼を撃墜せよ！総員、戦闘開始！" }
    ]
  },
  {
    id: "ch6_ep21", chapter: "第二十一話", title: "純白の審判者・セラフ降臨", subtitle: "天蓋の聖域・守護天使セラフとの対峙",
    reqClear: "ch6_ep20", battleEnemyId: null, reward: { gems: 600, credits: 70000, books: 92, cores: 24 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "flash", fx: "flash", speaker: "narrator", text: "防空回廊の扉が開き、雲海を見下ろす純白の円形聖域へ出た瞬間、天頂から眩い光の柱が降り注いだ。" },
      { bg: "gold_storm", sfx: "roar", fx: "shake", speaker: "narrator", text: "光の中からゆっくりと舞い降りたのは、六枚の結晶翼と巨大な光輪を背負う白銀の機械天使——天蓋の守護者『セラフ』だった。" },
      { bg: "gold_storm", speaker: "belle", text: "なんという神々しさと圧迫感でしょう……！水晶玉が震えて止まりませんわ！" },
      { bg: "gold_storm", speaker: "chloe", text: "対象識別——『アーク・スパイア最終守護機構・セラフ』！ノクスの改ざんにより『最上層へ近づく全人類を排除せよ』という命令が上書きされています！" },
      { bg: "gold_storm", speaker: "chloe", text: "弱点部位を解析しました！背部の『聖光翼ユニット』と胸部の『審判のコア』の二箇所です！翼を砕けば広範囲の浄化光線を抑えられ、コアを破壊すれば絶対防御を突破できます！" },
      { bg: "gold_storm", speaker: "lily", text: "どれほど神々しい裁きの光であろうと、仲間と未来を守る私の聖壁は決して砕けません！" },
      { bg: "gold_storm", speaker: "iris", text: "フッ、偽りの神の使いめ。人の意志が機械仕掛けの審判を凌駕する瞬間、その身に焼き付けてやる！" },
      {
        bg: "gold_storm", speaker: "protagonist", text: "最上層への最後の門番だ。全員、持てる戦術と絆のすべてを解き放て！",
        choices: [
          { label: "「聖光翼と審判コアを的確に狙い、元素反応チェインで押し切るぞ！」", replySpeaker: "chloe", reply: "了解です！敵の行動予兆をすべてリアルタイムで伝えます！", bondChar: "chloe" },
          { label: "「全員で背中を守り合い、セラフの審判を正面から越えてみせる！」", replySpeaker: "ran", reply: "はい、隊長！第7小隊の誇りを懸けて突破しましょう！", bondChar: "ran" }
        ]
      }
    ]
  },
  {
    id: "ch6_ep22", chapter: "第二十二話", title: "天蓋の守護天使『セラフ』決戦", subtitle: "第六章前編クライマックス・セラフ撃破戦",
    reqClear: "ch6_ep21", battleEnemyId: "spire_seraph", reward: { gems: 1000, credits: 100000, books: 130, cores: 32 },
    scenes: [
      { bg: "gold_storm", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "narrator", text: "六枚の結晶翼が大きく広がり、聖域全体が黄金の閃光に包まれる。守護天使『セラフ』が静かに審判の光刃を振り上げた！" },
      { bg: "gold_storm", speaker: "aoi", text: "来ます、隊長！セラフのチャージ攻撃には必ず崩し札と防御札を合わせてください！" },
      { bg: "gold_storm", speaker: "lunaria", text: "こんなところで止まってられないのよ！あんたの翼ごと焼き抜いて、最上階へ上がってやるわ！" },
      { bg: "gold_storm", speaker: "mikoto", text: "氷華よ、聖光の嵐を静めなさい——さあ、決着をつけましょう！" },
      { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "天蓋の守護天使セラフを撃破せよ！総員、全力突撃！！" }
    ],
    epilogue: [
      { bg: "gold_storm", bgm: "story", sfx: "boom", fx: "flash", speaker: "narrator", text: "激闘の末、第7小隊の総力を込めた一撃が『審判のコア』を貫いた。六枚の翼が淡い光の粒子となって散り、守護天使セラフは静かに膝をついて機能を停止する。" },
      { bg: "gold_storm", speaker: "narrator", text: "その瞬間、聖域の奥に鎮座していた純白の巨門から、重厚な封印解除の鐘の音が響き渡った。" },
      { bg: "gold_storm", speaker: "chloe", text: "……開きました。この扉の向こうが、アーク・スパイア最上層『ゼロの玉座』——ドクター・ノクスと原初の災厄が待つ最終地点です。" },
      { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "門の隙間から溢れ出したのは、かつて見たどの霧獣とも異なる、世界そのものを塗り替えるかのような虹色と漆黒の膨大な波動だった。" },
      { bg: "gold_storm", speaker: "aoi", text: "……ついに、本当に最後ですね、隊長。方舟の真実も、瘴霧の始まりも、すべてがこの先にあります。……行きましょう、私たちの物語の結末を掴み取るために！" }
    ]
  }
);
