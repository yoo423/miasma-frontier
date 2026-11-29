// =========================================================
// 🎍🍫 1月（セレスティア主役）＆ 2月（シルフィ主役）特別作戦・重厚長編刷新
// =========================================================
(function initJanFebStoriesOverhaul() {
  const JAN_FEB_OVERHAUL = {
    // =====================================================
    // 2027年1月：セレスティア主役『暁を射抜く紫電』全6話
    // =====================================================
    ev_2027_01: {
      subtitle: "凍てつく元日の空を裂く雷鳴——孤高の狙撃手が過去を撃ち抜く初陣",
      stories: [
        {
          id: "e01_s1", phase: 1, title: "第一話：凍てつく元日の鐘と狙撃手の憂い",
          rewardMedals: 60, rewardGems: 140,
          scenes: [
            { bg: "verde_morning", bgm: "home", speaker: "narrator", text: "一月一日、夜明け前。雲海の遥か上方から方舟都市リベルタの新年を告げる鐘の音が微かに響き、凍てついたヴェルデ平原に静かな朝が訪れた。" },
            { bg: "verde_morning", speaker: "aoi", text: "隊長、新年あけましておめでとうございます！こうして皆で無事に新しい年を迎えられたこと、本当に嬉しく思います。" },
            { bg: "verde_morning", speaker: "kaede", text: "お雑煮の出汁もいい香りになってきたよ！初詣代わりの簡素な祭壇も広場に用意したから、あとでみんなでお祈りしようね。" },
            { bg: "verde_morning", speaker: "momo", text: "わぁい、お正月だぁ！……あれ？セレスティアお姉ちゃん、さっきからずっと東の見張り台で動かずに空を見てるよ？" },
            { bg: "verde_morning", speaker: "narrator", text: "広場から少し離れた鉄骨の見張り台。白い息を吐きながら、セレスティアは愛銃の照準器を黙々と拭き上げていた。その横顔には、祝賀の朝とは不釣り合いな冷たい影が差している。" },
            { bg: "verde_morning", speaker: "celestia", text: "……ああ、隊長。新年おめでとうございます。少しだけ、東の空の気流が気になったもので。お構いなく、皆の輪へ戻ってください。" },
            { bg: "verde_morning", speaker: "leila", text: "……嘘が下手ですね、セレスティア。先ほどから銃身の整備を三度もやり直している。あなたにとって『一月一日』は、忘れられない日なのでしょう。" },
            { bg: "verde_morning", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "chloe", text: "隊長、至急報告です！東の森林境界から異常な帯電反応を検知！新年の祝砲に刺激された霧獣の群れが、仮設の初詣祭壇へ向かって暴走を始めています！" },
            { bg: "verde_morning", speaker: "celestia", text: "……やはり、静かな元日など許してはくれませんか。隊長、先陣の狙撃は私にお任せください。今度こそ、一瞬の遅れも許しません。" },
            {
              bg: "verde_morning", speaker: "aoi", text: "新年最初の出撃ですね、隊長！セレスティアさんの様子も気がかりですが、どう布陣を組みましょうか？",
              choices: [
                { label: "「セレスティア、一人で抱え込むな。俺たちも必ず隣で背中を守る」", replySpeaker: "celestia", reply: "……っ、承知しました。貴方の隣であれば、私の照準は決して揺らぎません。", bondChar: "celestia" },
                { label: "「レイラとセレスティアで高所から制圧し、前衛で一気に押し返そう」", replySpeaker: "leila", reply: "……了解です。二人の狙撃が揃えば、森の霧獣ごとき一歩も通しません。", bondChar: "leila" }
              ]
            },
            { bg: "verde_morning", speaker: "narrator", text: "まだ昇り切らぬ初日の出の空の下、第7クリアラー小隊は新たな一年の戦場へと駆け出した。" }
          ]
        },
        {
          id: "e01_s2", phase: 1, title: "第二話：初霧の森に蘇る三年前の記憶",
          rewardMedals: 70, rewardGems: 140,
          scenes: [
            { bg: "forest_mist", bgm: "tension", speaker: "narrator", text: "白い朝霧が立ち込める東の密林。地面を深く抉る蹄の跡が、暴れ狂う大猪型の霧獣群の進路を物語っていた。" },
            { bg: "forest_mist", speaker: "lunaria", text: "新年早々、お祭りの準備を荒らしに来るなんて無粋な連中ね！一匹残らず追い払ってやるわよ！" },
            { bg: "forest_mist", speaker: "haruto", text: "おい、霧が濃くて視界が悪いぞ！木々の陰から急に突っ込んでくるかもしれねぇ、気を抜けなよ！" },
            { bg: "forest_mist", sfx: "roar", fx: "shake", speaker: "narrator", text: "ブモォォッ！！ 霧を裂いて飛び出した巨体の大猪が、前衛の死角からアオイの足元へと一直線に迫る！" },
            { bg: "forest_mist", sfx: "boom", fx: "flash", speaker: "narrator", text: "その刹那、蒼白い電光を纏った一発の狙撃弾が霧を貫き、大猪の鼻先寸前で牙を弾き飛ばした。" },
            { bg: "forest_mist", speaker: "aoi", text: "た、助かりました……！ありがとうございます、セレスティアさん！" },
            { bg: "forest_mist", speaker: "celestia", text: "……いえ、今の射撃はコンマ二秒遅れました。霧の屈折を読み違えた私の失態です。" },
            { bg: "forest_mist", speaker: "narrator", text: "完璧な援護だったにもかかわらず、セレスティアの指先はわずかに強張っていた。三年前の元日、旧防衛隊にいた頃の記憶が脳裏をよぎったのだ。" },
            { bg: "forest_mist", speaker: "celestia", text: "かつて方舟の外壁防衛に就いていた元日の朝……吹雪の中で一瞬だけ引き金を迷ったせいで、当時の小隊長に一生残る傷を負わせてしまったのです。それ以来、私は二度と迷わぬ『精密機械』になろうと決めました。" },
            {
              bg: "forest_mist", speaker: "protagonist", text: "静かに過去を打ち明けたセレスティアの瞳は、凍てつくほど真剣だった。彼女の言葉をまっすぐ受け止める。",
              choices: [
                { label: "「機械じゃなくていい。仲間を想う心があるからこそ、今の狙撃は間に合ったんだ」", replySpeaker: "celestia", reply: "……そんな風に言われたのは初めてです。……ありがとう、隊長。", bondChar: "celestia" },
                { label: "「迷いも痛みも全部背負って、今日ここで新しい一年の実績を刻もう」", replySpeaker: "aoi", reply: "はい！セレスティアさんの後ろには、私たち全員がついていますから！", bondChar: "aoi" }
              ]
            },
            { bg: "forest_mist", speaker: "narrator", text: "霧が晴れゆく森の奥から、今度は大地そのものを震わせる黄金色の凄まじい咆哮が響き渡った。" }
          ]
        },
        {
          id: "e01_s3", phase: 2, title: "第三話：黄金の嵐を呼ぶ獅子の巨獣",
          rewardMedals: 85, rewardGems: 160,
          scenes: [
            { bg: "gold_storm", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "森を抜けた丘陵地帯。黄金色の砂塵と雷光が渦巻く中心で、燃えるような鬣と巨大な角を掲げた『煌角のベヒーモス』が天を睨んでいた。" },
            { bg: "gold_storm", speaker: "chloe", text: "信じられません……！旧年中に各地へ蓄積した余剰ミアズマが、年明けの磁気変動で一点に集まり、融光化したベヒーモスを覚醒させたようです！" },
            { bg: "gold_storm", speaker: "koharu", text: "うわぁっ、あの黄金の角、まるで巨大な獅子舞みたいにギラギラ光ってるよ！あんなのがキャンプへ突っ込んだらひとたまりもないっ！" },
            { bg: "gold_storm", speaker: "ran", text: "方舟から降りてきた巡礼の民間人たちが、麓の避難テントにまだ残っています。ここで食い止めねば大惨事になります！" },
            { bg: "gold_storm", speaker: "celestia", text: "……あの巨獣の角が放電の核です。高台から私が単独で引き付け、角の付け根を撃ち抜きます。皆さんは民間人の避難を優先してください。" },
            { bg: "gold_storm", speaker: "lunaria", text: "ちょっと待ちなさいよ！また一人で背負い込んで突っ走る気！？そんなの隊長が許すと思ってるの！？" },
            { bg: "gold_storm", speaker: "valeria", text: "ええ、その通りですわセレスティア。誰か一人の犠牲で守る新年など、誰も望んでおりませんわ。" },
            { bg: "gold_storm", speaker: "celestia", text: "ですが、あの放電の射程内に大勢で踏み込めば、誰かが傷つく危険が——" },
            {
              bg: "gold_storm", speaker: "protagonist", text: "独りで高台へ上がろうとするセレスティアの肩に手を置き、正面から目を見つめた。",
              choices: [
                { label: "「誰一人欠けずに勝つのが第7小隊だ。お前が角を狙う隙は、俺たちが命を懸けて作る」", replySpeaker: "celestia", reply: "……っ、分かりました。貴方の指揮と仲間の背中を、完全に信じます。", bondChar: "celestia" },
                { label: "「ランとヴァレリアで正面の放電を受け止め、全員で黄金の巨獣を押し切るぞ！」", replySpeaker: "ran", reply: "承知しました！民間人も仲間も、一歩も退かずに守り抜きます！", bondChar: "ran" }
              ]
            },
            { bg: "gold_storm", sfx: "boom", fx: "redflash", speaker: "narrator", text: "小隊全員が前へ踏み出した瞬間、黄金の巨獣が大地を割り、凄絶な砂塵の嵐が戦場を飲み込んだ。" }
          ]
        },
        {
          id: "e01_s4", phase: 2, title: "第四話：夕映えの焚き火と白狐の助言",
          rewardMedals: 90, rewardGems: 160,
          scenes: [
            { bg: "camp_dusk", bgm: "story", speaker: "narrator", text: "激闘の末に煌角のベヒーモスを退け、麓の避難民も無事キャンプへ迎え入れた夕暮れ。朱色に染まる空の下、セレスティアは一人焚き火の傍らで温かい甘酒を口にしていた。" },
            { bg: "camp_dusk", speaker: "mikoto", text: "お見事な狙撃でしたわ、セレスティア殿。先ほどの戦場、貴方の放った雷光には以前のような『恐れ』がありませんでしたの。" },
            { bg: "camp_dusk", speaker: "celestia", text: "……ミコトさんですか。恐れ、ですか。私にはずっと、冷徹でいれば誰も失わずに済むという思い込みがあったのかもしれません。" },
            { bg: "camp_dusk", speaker: "mikoto", text: "ふふ、私も昔は同じでございましたわ。氷のように心を閉ざしていれば傷つかずに済むと信じておりましたの。" },
            { bg: "camp_dusk", speaker: "mikoto", text: "けれど、この第7小隊の温かさに触れて知りましたわ。守りたい相手がいるからこそ、刃にも弾丸にも本当の強さが宿るのだと。" },
            { bg: "camp_dusk", speaker: "celestia", text: "……ええ。今日、隊長と皆が私の前に立ってくれた時、三年ぶりに『撃つことが怖くない』と思えたのです。" },
            { bg: "camp_dusk", speaker: "narrator", text: "その時、遠くの峡谷から不気味な低周波の雷鳴が轟き、夕焼け雲の向こうに紫電の翼影が一瞬だけ横切った。" },
            { bg: "camp_dusk", bgm: "tension", speaker: "mint", text: "……っ、隊長、セレスティアさん。峡谷の奥で、さっきの巨獣よりもっと高くて鋭い雷の叫びが響いてるよ。" },
            { bg: "camp_dusk", speaker: "chloe", text: "観測衛星からの速報です！磁気嵐の震源地である大峡谷の頂上に、高圧放電を纏った主霧獣『天雷のワイバーン』が巣食っています！" },
            {
              bg: "camp_dusk", speaker: "celestia", text: "あいつが新年の空を覆う磁気嵐の元凶ですね。隊長、明朝の決戦へ向けて、私に一つだけお願いがあります。",
              choices: [
                { label: "「何でも言ってくれ。お前が最高の一発を撃てる舞台を整える」", replySpeaker: "celestia", reply: "……ありがとうございます。明日の夜明け、必ず私の銃で雲を割り、本物の初日の出をお見せします。", bondChar: "celestia" },
                { label: "「ミコトも一緒に力を貸してくれ。氷と雷で峡谷の嵐を静めよう」", replySpeaker: "mikoto", reply: "喜んでお供いたしますわ。白狐の氷華で、天雷の翼を凍てつかせてさしあげましょう。", bondChar: "mikoto" }
              ]
            }
          ]
        },
        {
          id: "e01_s5", phase: 3, title: "第五話：暗雲を裂く天雷の翼竜",
          rewardMedals: 110, rewardGems: 200,
          scenes: [
            { bg: "canyon_storm", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "翌朝、日の出直前の大峡谷。分厚い黒雲が東の空を完全に塞ぎ、崖の上では紫電を逆立てた『サンダー・ワイバーン』が凄まじい咆哮を轟かせていた。" },
            { bg: "canyon_storm", speaker: "sylphy", text: "おいおい、こいつが元凶かよ！新年の太陽まで独り占めしやがって、とんだ厄介者だな！" },
            { bg: "canyon_storm", speaker: "melissa", text: "大気中の静電気が限界まで膨れ上がってるわ！迂闊に近づくと落雷の直撃を食らうわよ！" },
            { bg: "canyon_storm", sfx: "roar", fx: "shake", speaker: "narrator", text: "キィィィィン！！ ワイバーンが巨大な翼を広げ、峡谷全体を焼き払うほどの超高圧放電を翼端へ収束させ始めた！" },
            { bg: "canyon_storm", speaker: "fiona", text: "放電が来る前に止めなければ、崖の足場ごと崩されてしまいます！" },
            { bg: "canyon_storm", speaker: "celestia", text: "——見えております。雷雲の奥、翼の付け根にある発電器官。風速二十メートル、距離六百……過去の私なら躊躇った軌道ですが、今は違います。" },
            { bg: "canyon_storm", speaker: "sylphy", text: "風向きなら俺が変えてやるぜ！セレスティア、俺の疾風に乗って一直線にブチ抜いてやれ！" },
            { bg: "canyon_storm", speaker: "mikoto", text: "氷の反射鏡も展開いたしましたわ。落雷の余波はすべて私が逸らします——さあ、お撃ちなさい！" },
            { bg: "canyon_storm", speaker: "celestia", text: "ありがとうございます、皆さん。そして隊長——三年分の迷い、この一発ですべて撃ち抜きます！" },
            {
              bg: "canyon_storm", speaker: "protagonist", text: "全員の想いが一点に重なった。峡谷の嵐を切り裂く最後の合図を送る！",
              choices: [
                { label: "「撃て、セレスティア！！ 暗雲ごと、新しい年の朝を貫け！！」", replySpeaker: "celestia", reply: "了解——零式レールショット、発射！！ 私の照準は、決して外れません！！", bondChar: "celestia" },
                { label: "「シルフィとミコトで翼を封じ、全員の総攻撃で一気に墜とすぞ！！」", replySpeaker: "sylphy", reply: "応ッ！！ 嵐の空ごと吹き飛ばして、一番綺麗な朝を掴み取ってやるぜ！！", bondChar: "sylphy" }
              ]
            },
            { bg: "danger", sfx: "boom", fx: "flash", speaker: "narrator", text: "天を貫く一筋の蒼白い雷光がワイバーンの発電器官を正確に撃ち抜き、凄まじい轟音とともに黒雲が真っ二つに割れ始めた——！" }
          ]
        },
        {
          id: "e01_s6", phase: 3, title: "最終話：雲を貫く初日の出と新たな誓い",
          rewardMedals: 150, rewardGems: 260,
          scenes: [
            { bg: "verde_morning", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "割れた黒雲の向こうから、眩い黄金色の朝日が峡谷とヴェルデ平原を一斉に照らし出した。遅れて届いた、どこまでも澄み渡る本物の初日の出だった。" },
            { bg: "verde_morning", speaker: "momo", text: "うわぁ〜っ、お日さまが出たよ隊長！！ すっごく眩しくてあったかいねーっ！" },
            { bg: "verde_morning", speaker: "kaede", text: "みんな、おかえりーっ！おせちもお雑煮も、ちょうど温め直したところだよ！避難してた人たちも一緒に、盛大にお祝いしよう！" },
            { bg: "verde_morning", speaker: "aoi", text: "麓の広場から拍手が聞こえてきますね。セレスティアさんの最後の一撃、みんなが見上げていましたよ！" },
            { bg: "verde_morning", speaker: "celestia", text: "……私一人の力ではありません。隊長が背中を押してくださり、皆が道を切り拓いてくれたからこそ放てた一撃です。" },
            { bg: "verde_morning", speaker: "narrator", text: "セレスティアはゆっくりと懐から一枚のおみくじを取り出し、朝日へかざしながら穏やかに微笑んだ。" },
            { bg: "verde_morning", speaker: "celestia", text: "今朝引いたおみくじに『過去の雲晴れ、真の縁を得て大吉に至る』と記されていました。……どうやら神様も、私の照準と同じくらい正確なようです。" },
            { bg: "verde_morning", speaker: "celestia", text: "隊長。これから始まる新しい一年も、貴方が目指す未来の障害はすべて私が撃ち抜きます。どうか、ずっと私の指揮官でいてください。" },
            {
              bg: "verde_morning", speaker: "protagonist", text: "朝日に照らされたセレスティアの笑顔は、もうどこにも迷いの影がなかった。温かな風の中で力強く応える。",
              choices: [
                { label: "「ああ、今年もよろしく頼む、セレスティア。最高の相棒だ」", replySpeaker: "celestia", reply: "……はい。光栄です、隊長。共に大吉の一年を歩みましょう。", bondChar: "celestia" },
                { label: "「第7小隊全員で、今年こそ地上へ穏やかな日々を取り戻そう！」", replySpeaker: "aoi", reply: "はいっ！本年もよろしくお願いいたします、隊長！", bondChar: "aoi" }
              ]
            },
            { bg: "verde_morning", speaker: "narrator", text: "清らかな新春の光と仲間たちの笑い声に包まれ、第7クリアラー小隊の新たな一年が力強く幕を開けた。" }
          ]
        }
      ]
    },

    // =====================================================
    // 2027年2月：シルフィ主役『灰雪の甘き契り』全6話
    // =====================================================
    ev_2027_02: {
      subtitle: "厳寒の二月に灯る感謝の炉火——孤狼が初めて知った『贈る』という絆",
      stories: [
        {
          id: "e02_s1", phase: 1, title: "第一話：厳寒の補給遅延と奪われたカカオ結晶",
          rewardMedals: 60, rewardGems: 140,
          scenes: [
            { bg: "camp_dusk", bgm: "story", speaker: "narrator", text: "二月の半ば。一年のうちで最も冷え込みが厳しいこの時期、連日の吹雪によって方舟都市からの定期補給便が足止めされ、前線キャンプと近隣集落には重たい疲労が漂っていた。" },
            { bg: "camp_dusk", speaker: "kaede", text: "みんな、お疲れさま。……やっぱりこんな寒い時こそ、二月の『感謝祭』を中止にしないで開きたいんだ。温かい特製ショコラがあれば、みんなの顔にも絶対笑顔が戻るから！" },
            { bg: "camp_dusk", speaker: "sakura", text: "ええ、私も賛成です。仮設集落の子どもたちも、カエデさんの甘いお菓子をずっと楽しみにしていましたから。" },
            { bg: "camp_dusk", speaker: "lunaria", text: "べ、別にあたしだって誰かのためにこっそり練習してたわけじゃないけど……せっかく準備した感謝祭を吹雪ごときに潰されるのは癪だわ！" },
            { bg: "camp_dusk", bgm: "tension", sfx: "alarm", fx: "flash", speaker: "koharu", text: "たいへんだよ、みんな！！ 倉庫に大事にしまっておいた希少な『アーク・カカオ結晶』の木箱が、まるごと外へ持ち出されてるっ！" },
            { bg: "camp_dusk", speaker: "kaede", text: "ええっ！？あのカカオ結晶は、寒さで凍えた身体を芯から温めてくれる特別な薬効もあるのに……！誰がそんなことを！？" },
            { bg: "camp_dusk", speaker: "sylphy", text: "……待て、倉庫の雪に小さな足跡と、甘い胞子の匂いが残ってるぜ。犯人は人間じゃねぇ。香りに釣られた森の霧獣の仕業だ。" },
            { bg: "camp_dusk", speaker: "narrator", text: "雪面に膝をつき、鋭い嗅覚で痕跡を辿っていたシルフィが立ち上がる。荒野で一人生き延びてきた孤狼の目が、森の奥を真っ直ぐに見据えていた。" },
            { bg: "camp_dusk", speaker: "sylphy", text: "甘い菓子だの感謝祭だの、正直俺には似合わねぇ話だと思ってたがな……集落のガキどもが楽しみにしてるもんを奪われたままにしとくのは、俺の流儀に反するぜ。" },
            {
              bg: "camp_dusk", speaker: "sylphy", text: "匂いはまだ新しい。雪で消えちまう前に俺が先導するぜ、隊長。どう動く？",
              choices: [
                { label: "「頼りにしてるぞ、シルフィ。お前の風と鼻を信じて森へ踏み込もう」", replySpeaker: "sylphy", reply: "へっ、任せとけ相棒！一粒残らず取り返してやるぜ！", bondChar: "sylphy" },
                { label: "「ルナリアとサクラも同行してくれ。温かいショコラを必ずみんなへ届けよう」", replySpeaker: "lunaria", reply: "当然でしょ！あたしの分のカカオまで食べられたら許さないんだから！", bondChar: "lunaria" }
              ]
            }
          ]
        },
        {
          id: "e02_s2", phase: 1, title: "第二話：甘い霧の森と孤狼の過去",
          rewardMedals: 70, rewardGems: 140,
          scenes: [
            { bg: "forest_mist", bgm: "story", speaker: "narrator", text: "シルフィの案内で踏み込んだ冬の密林。凍てつく空気の中に、場違いなほど甘く芳醇なカカオの香りが濃密に漂っていた。" },
            { bg: "forest_mist", speaker: "mint", text: "……ほんとに森じゅうがチョコレートの匂いだよ。あっちの倒木の陰で、胞子マッシュたちがカカオ結晶を抱え込んでふわふわ揺れてる。" },
            { bg: "forest_mist", speaker: "sakura", text: "まあ、あの子たちも寒くて、温かい香りに引き寄せられてしまったのかもしれませんね。……でも、結晶は返していただかないと。" },
            { bg: "forest_mist", speaker: "sylphy", text: "感傷的になるなよ、サクラ。あの胞子マッシュは取り込んだ成分を瘴気へ変えちまう。放っておけば森じゅうが痺れる毒の霧に包まれるぜ。" },
            { bg: "forest_mist", speaker: "aoi", text: "シルフィさんは本当に森の生態に詳しいですね。それにしても、さっきは『感謝祭は似合わない』なんて言っていましたけど、一番真剣に探してくれていますね。" },
            { bg: "forest_mist", speaker: "sylphy", text: "……うるせぇな。昔、俺が一人で荒野を彷徨ってた頃は、二月なんてただ凍え死なないように耐えるだけの月だった。" },
            { bg: "forest_mist", speaker: "sylphy", text: "誰かに『ありがとう』なんて言葉と一緒に贈り物を渡す文化も、渡される温もりも、俺はずっと知らずに生きてきたんだよ。" },
            { bg: "forest_mist", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "ボフッ……！！ 倒木の陰から膨れ上がった巨大な胞子マッシュの群れが、甘い香りの毒霧を吹き出しながら一斉に跳びかかってきた！" },
            { bg: "forest_mist", speaker: "sylphy", text: "チッ、昔話はここまでだ！毒霧は俺の疾風で吹き飛ばす、みんな一気に結晶を奪い返すぞ！" },
            {
              bg: "forest_mist", speaker: "protagonist", text: "胞子マッシュの群れが周囲を取り囲もうとしている。シルフィの風を軸に突破口を開く！",
              choices: [
                { label: "「シルフィ、毒霧を散らしてくれ！その隙に全員で中心へ踏み込む！」", replySpeaker: "sylphy", reply: "了解だ隊長！風の通り道、一秒で切り拓いてやるぜ！", bondChar: "sylphy" },
                { label: "「ミント、胞子の薄い方向を教えてくれ。確実に群れを分断しよう」", replySpeaker: "mint", reply: "……うん、右の風上が薄いよ。そこからなら綺麗に抜けられる！", bondChar: "mint" }
              ]
            },
            { bg: "forest_mist", sfx: "boom", fx: "flash", speaker: "narrator", text: "暴風の一閃が毒霧を晴らし、小隊は胞子マッシュから半分のカカオ結晶を無事に奪還した。だが、最高級の『ビター結晶』だけはさらに奥の峡谷へと運ばれた後だった。" }
          ]
        },
        {
          id: "e02_s3", phase: 2, title: "第三話：ビターな甲虫と峡谷の駆け引き",
          rewardMedals: 85, rewardGems: 160,
          scenes: [
            { bg: "canyon_storm", bgm: "tension", speaker: "narrator", text: "冷たい谷風が吹き抜ける雷鳴峡谷。岩棚の上で、紫電を帯びた巨大なスカラベが、最高級のビターカカオ結晶を大きなハサミで器用に抱え込んでいた。" },
            { bg: "canyon_storm", speaker: "sakura", text: "見つけました、隊長！あんなに頑丈なハサミで大事そうに抱え込んでいます……下手に衝撃を与えると、大切な結晶が砕けてしまいそうです。" },
            { bg: "canyon_storm", speaker: "crow", text: "フッ、なるほどな。力任せに吹き飛ばすんじゃなく、奴の注意を逸らしてハサミが開いた一瞬に結晶だけ掠め取るってわけか。" },
            { bg: "canyon_storm", speaker: "sylphy", text: "へっ、そういう器用な早業なら俺の十八番だぜ！正面からクロウがフェイントを掛けてくれりゃ、コンマ一秒で奪い返してやる。" },
            { bg: "canyon_storm", speaker: "crow", text: "ほう、あの単独行動主義だったお前が、随分と素直に俺へ連携を頼むようになったじゃねぇか。" },
            { bg: "canyon_storm", speaker: "sylphy", text: "……っ、一人でできることには限界があるって、この小隊で嫌というほど思い知らされたからな。文句あるかよ。" },
            { bg: "canyon_storm", sfx: "roar", fx: "shake", speaker: "narrator", text: "ギチギチッ！！ スカラベが異変を察知し、背中の甲殻から高圧の放電を放ちながら岩棚を駆け下りてきた！" },
            { bg: "canyon_storm", speaker: "crow", text: "ハハッ、文句どころか最高の褒め言葉だぜ！いくぞシルフィ、影と風の挟撃だ！" },
            {
              bg: "canyon_storm", speaker: "protagonist", text: "スカラベが放電の構えに入った瞬間、ハサミの力がわずかに緩む。今しかない！",
              choices: [
                { label: "「クロウ、陽動を頼む！シルフィは最速で結晶を奪い取れ！」", replySpeaker: "sylphy", reply: "応ッ！！ 俺のスピードについてこられる奴なんざいねぇよ！", bondChar: "sylphy" },
                { label: "「サクラ、奪還直後に小隊の癒やしを頼む！一気呵成に仕留めるぞ！」", replySpeaker: "sakura", reply: "お任せください！どなたにも傷ひとつ残させません！", bondChar: "sakura" }
              ]
            },
            { bg: "canyon_storm", sfx: "boom", fx: "flash", speaker: "narrator", text: "クロウの煙幕が視界を奪った刹那、シルフィの疾風がスカラベのハサミを潜り抜け、傷ひとつないビターカカオ結晶を見事に奪還してみせた。" }
          ]
        },
        {
          id: "e02_s4", phase: 2, title: "第四話：焚き火の夜、それぞれの想いを包んで",
          rewardMedals: 90, rewardGems: 160,
          scenes: [
            { bg: "camp_night", bgm: "home", speaker: "narrator", text: "雪の止んだ静かな夜。調理テントから漂う甘くほろ苦い香りが、キャンプ全体の凍えた空気を優しく溶かしていた。" },
            { bg: "camp_night", speaker: "aoi", text: "カエデさんのおかげで、集落の皆さんへ配る分もずいぶん形になってきましたね。……あれ、ルナリアさん、ずいぶん真剣な顔でリボンを結んでますね？" },
            { bg: "camp_night", speaker: "lunaria", text: "う、うるさいわね！ちょっと余った材料で試作品を作ってただけよ！誰に渡すかなんてまだ決めてないんだから！" },
            { bg: "camp_night", speaker: "narrator", text: "賑やかなテントの外れ、星を見上げていたシルフィの手元には、少し不格好ながらも丁寧に麻紐で結ばれた小さな包みがあった。" },
            { bg: "camp_night", speaker: "sylphy", text: "……よぉ、隊長。見られちまったか。笑いたきゃ笑えよ、荒野の狼が慣れねぇ手つきで菓子なんか包みやがってってな。" },
            { bg: "camp_night", speaker: "sylphy", text: "でもさ……カエデやアオイたちが『誰かの笑顔を思い浮かべながら作る』のを見てたら、なんだか俺も、これまでの礼を形にしてみたくなったんだ。" },
            { bg: "camp_night", speaker: "sylphy", text: "俺が今こうして暖かい飯を食って、背中を預けられる仲間と笑っていられるのは……あの荒野で俺を拾って信じてくれた、あんたのおかげだからな。" },
            { bg: "camp_night", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "chloe", text: "緊急事態です、隊長！！ 巨大な感謝祭ケーキを焼くために借りていた旧カルデラ外周の地熱オーブン付近で、強力な熱源反応が目を覚ましました！" },
            { bg: "camp_night", speaker: "koharu", text: "うわぁっ、焼いてる途中の特大グランドケーキの甘い匂いに釣られて、溶岩の奥から『マグマ・サラマンダー』が這い上がってきたよ！！" },
            {
              bg: "camp_night", speaker: "sylphy", text: "ちっ、せっかくの夜に無粋な邪魔が入りやがったな！隊長、みんなが心を込めて作ったケーキ、絶対に焦がさせるわけにはいかねぇよな！？",
              choices: [
                { label: "「もちろんだ。お前のその小さな包みも、みんなの想いも、全部守り抜くぞ！」", replySpeaker: "sylphy", reply: "へっ、そうこなくっちゃな相棒！一丁、溶岩竜の頭を冷やしてやろうぜ！", bondChar: "sylphy" },
                { label: "「カエデとコハルの炉を守れ！水と風で熱波を押し返すぞ！」", replySpeaker: "kaede", reply: "頼んだよ隊長！焼き加減を邪魔する霧獣なんて絶対に許さないんだから！", bondChar: "kaede" }
              ]
            }
          ]
        },
        {
          id: "e02_s5", phase: 3, title: "第五話：焦がし厳禁！灼熱炉の防衛戦",
          rewardMedals: 110, rewardGems: 200,
          scenes: [
            { bg: "caldera", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "地熱パイプが赤く脈打つカルデラ外周。甘く香ばしい湯気が立つ特設オーブンの目前へ、溶岩の鱗を逆立てた『マグマ・サラマンダー』が巨大な尾を振り上げた！" },
            { bg: "caldera", speaker: "koharu", text: "あと十分で焼き上がるのにっ！今オーブンを壊されたら、集落のみんなに届けるグランドケーキが台無しになっちゃうよ！" },
            { bg: "caldera", speaker: "yuzu", text: "大丈夫だよぉ、あたしの水流で熱風はちゃんと逸らすから！オーブンには一滴の溶岩も飛ばさせないよ！" },
            { bg: "caldera", speaker: "marina", text: "私も高圧の水弾で援護するよ！甘い香りに釣られて出てきた食いしん坊の竜さんには、冷たいシャワーで落ち着いてもらおうか！" },
            { bg: "caldera", speaker: "kaede", text: "料理人の意地にかけても、焼き上がりの瞬間は譲れません！隊長、あと少しだけあいつを食い止めて！" },
            { bg: "caldera", speaker: "sylphy", text: "へへっ、俺の風は炎を煽るだけじゃねぇ——マリナとユズの水霧を巻き込めば、溶岩の装甲ごと一気に冷やし固める『冷嵐』に変えられるぜ！" },
            { bg: "caldera", sfx: "roar", fx: "redflash", speaker: "narrator", text: "グォォォォッ！！ サラマンダーが口元へ真っ赤な業火を溜め込み、特設オーブンごと小隊を焼き尽くそうと踏み込んだ！" },
            { bg: "caldera", speaker: "sylphy", text: "遅ぇよ、デカブツ！仲間が誰かのために焼いてる大切なケーキに、指一本触れさせるかよ！！" },
            {
              bg: "caldera", speaker: "protagonist", text: "オーブンを守る最後の正念場だ！水霧と疾風を重ね、サラマンダーの業火を断ち切る！",
              choices: [
                { label: "「シルフィ、冷嵐で業火を吹き飛ばせ！一気に懐へ踏み込むぞ！」", replySpeaker: "sylphy", reply: "任せな隊長！！ 孤狼の牙が、絆を守る嵐に変わる瞬間を見せてやるぜ！！", bondChar: "sylphy" },
                { label: "「マリナとユズで完全に冷却し、全員の総攻撃で決着をつけよう！」", replySpeaker: "marina", reply: "了解っ！特大の蒼海シャワー、たっぷり浴びせてあげるね！", bondChar: "marina" }
              ]
            },
            { bg: "danger", sfx: "boom", fx: "flash", speaker: "narrator", text: "水霧を纏った疾風の連撃がマグマ・サラマンダーの業火を真っ向から打ち砕き、巨大な炎竜は地熱の奥へと退散していった——！" }
          ]
        },
        {
          id: "e02_s6", phase: 3, title: "最終話：灰雪の空に灯る温かな感謝祭",
          rewardMedals: 150, rewardGems: 260,
          scenes: [
            { bg: "camp_dusk", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "戦いを終えた翌日。厚かった冬雲の切れ間から柔らかな陽光が差し込む中、前線キャンプと仮設集落を結ぶ広場で待望の『二月の感謝祭』が開かれた。" },
            { bg: "camp_dusk", speaker: "kaede", text: "お待たせーっ！！ 焦げ目ひとつない完璧な焼き上がり、『第7小隊特製・絆のグランドケーキ』の完成だよ！さあ、みんな遠慮なく取り分けてね！" },
            { bg: "camp_dusk", speaker: "momo", text: "わぁ〜っ、甘くてちょっとほろ苦くて、口の中でとろけるよぉ！集落の子どもたちもみんなニコニコ笑ってるね！" },
            { bg: "camp_dusk", speaker: "aoi", text: "厳しかった冬の疲れが、一度に吹き飛んでいくみたいです。……あ、隊長、私からも日頃の感謝を込めて、特製ホットショコラを淹れましたよ。" },
            { bg: "camp_dusk", speaker: "lunaria", text: "ほ、ほら隊長！あんたにはこれ、あたし特製のビターショコラよ！せっかく命懸けで取り返したカカオなんだから、味わって食べなさいよねっ！" },
            { bg: "camp_dusk", speaker: "narrator", text: "仲間たちの笑顔が弾ける中、少し離れた柵にもたれていたシルフィが、照れくさそうに鼻を掻きながら隊長の前へ歩み寄ってきた。" },
            { bg: "camp_dusk", speaker: "sylphy", text: "よぉ、相棒。……これ、昨夜包んでたやつだ。中身はただの荒野仕込みの焼きチョコだが、俺なりに感謝を込めたつもりだ。受け取ってくれ。" },
            { bg: "camp_dusk", speaker: "sylphy", text: "一人で走ってた頃より、誰かを守るために走る風の方がずっと速くて温かいって……この二月でようやく分かったぜ。" },
            {
              bg: "camp_dusk", speaker: "protagonist", text: "少し不格好な麻紐の包みを受け取ると、まだほのかに温かかった。シルフィへ真っ直ぐに言葉を返す。",
              choices: [
                { label: "「ありがとう、シルフィ。どんな宝石より嬉しい贈り物だよ」", replySpeaker: "sylphy", reply: "……っ、やめろよそういう真顔で言うのは。これからもずっと、あんたの先陣は俺が切り拓くぜ、相棒。", bondChar: "sylphy" },
                { label: "「みんなの想いが詰まった最高の感謝祭だな。一緒に食べよう！」", replySpeaker: "kaede", reply: "うんっ！これからも辛い冬が来ても、こうして笑い合える居場所を守っていこうね！", bondChar: "kaede" }
              ]
            },
            { bg: "camp_dusk", speaker: "narrator", text: "灰色の雪空の下に灯った甘く温かな炉火は、凍てつく冬の終わりと、やがて訪れる春の芽吹きを静かに約束していた——。" }
          ]
        }
      ]
    }
  };

  function applyJanFebOverhaul() {
    const list = window.MF_EVENTS_DATA?.EVENTS;
    if (!Array.isArray(list)) return;
    list.forEach(ev => {
      const ov = JAN_FEB_OVERHAUL[ev.id];
      if (!ov) return;
      if (ov.subtitle) ev.subtitle = ov.subtitle;
      if (Array.isArray(ov.stories)) ev.stories = ov.stories;
    });
  }

  if (typeof window.renderEventView === "function" && !window.renderEventView._janFebOverhauled) {
    const orig = window.renderEventView;
    window.renderEventView = function() {
      applyJanFebOverhaul();
      return orig.apply(this, arguments);
    };
    window.renderEventView._janFebOverhauled = true;
  }

  applyJanFebOverhaul();
})();
