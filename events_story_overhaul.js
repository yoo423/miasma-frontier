// =========================================================
// 🛡️ 11月前夜祭＆12月聖夜イベント 長編データ直接注入（events.js依存の構文崩れ回避）
// =========================================================
(function injectGuaranteedLongEventStories() {
  const GUARANTEED_STORIES = {
    ev_2026_11_pre: [
      {
        id: "e11_s1", phase: 1, title: "第一話：白銀の風と特別演習の幕開け",
        rewardMedals: 60, rewardGems: 140,
        scenes: [
          { bg: "camp_dusk", bgm: "home", speaker: "narrator", text: "十一月の終わり。ヴェルデ平原の前線キャンプにも、冬の訪れを告げる澄んだ冷気が吹き込み始めていた。" },
          { bg: "camp_dusk", speaker: "kaede", text: "はーい、みんな集合！まもなく十二月の『聖夜祭』を迎えるけど、その前に基地全体で特別演習『白銀前夜祭』を開くことになったよ！" },
          { bg: "camp_dusk", speaker: "momo", text: "わぁーっ、前夜祭だって！お祭りってことは、温かいごちそうとかご褒美がいっぱいあるんだよね、隊長！？" },
          { bg: "camp_dusk", speaker: "aoi", text: "ふふ、方舟の補給部からも特別物資が届けられています。冬本番へ向けて霧獣たちの動きも活発になっているので、実戦訓練と冬支度を兼ねた大切な作戦なんです。" },
          { bg: "camp_dusk", speaker: "chloe", text: "演習エリアの雪原寄りに『前夜祭エンブレム』の回収ポイントをいくつか設置しました。冬の地形に詳しいメンバーと歩調を合わせれば、回収作業もぐっと捗るはずです！" },
          { bg: "camp_dusk", speaker: "mikoto", text: "冬の冷気が満ちる季節は、白狐である私の最も得意とするところですわ。隊長殿の指揮のもと、小隊の連携を一段階引き上げましょう。" },
          { bg: "camp_dusk", speaker: "lunaria", text: "冬だからって氷ばっかり目立たせないわよ！寒い時こそ、あたしの炎で凍えた霧獣ごとまとめて焼き払ってあげるんだから！" },
          { bg: "camp_dusk", speaker: "haruto", text: "ハハッ、炎と氷の競演だな！こりゃあ前夜祭から景気よく燃え上がりそうだぜ！" },
          {
            bg: "camp_dusk", speaker: "aoi", text: "特別演習の初陣です、隊長！まずはどちらの方針で前線へ出ましょうか？",
            choices: [
              { label: "「ミコトの先導で冷気の流れを読み、的確に演習目標を制圧しよう」", replySpeaker: "mikoto", reply: "ふふ、光栄ですわ隊長殿。雪の舞う戦場へ、優雅にご案内いたしましょう。", bondChar: "mikoto" },
              { label: "「ルナリアの炎を軸に一気に攻め込み、寒さごと吹き飛ばすぞ！」", replySpeaker: "lunaria", reply: "よく言ったわ隊長！あたしの隣でしっかり見てなさいよね！", bondChar: "lunaria" }
            ]
          },
          { bg: "camp_dusk", sfx: "alarm", fx: "flash", speaker: "chloe", text: "あっ、演習開始のサイレンと同時に、北の森林地帯から本物の霧獣反応を複数キャッチ！さっそく実戦形式の幕開けになりそうです！" }
        ]
      },
      {
        id: "e11_s2", phase: 2, title: "第二話：雪原の模擬ビーコンと霧獣の襲来",
        rewardMedals: 80, rewardGems: 160,
        scenes: [
          { bg: "frost_field", bgm: "tension", speaker: "narrator", text: "初雪が薄く積もる演習エリア。補給物資を積んだ模擬ビーコンの周囲に、鋭い牙を光らせた霧獣の群れが集結していた。" },
          { bg: "frost_field", speaker: "valeria", text: "模擬ビーコンの微弱なアーク光に引き寄せられたようですわね。訓練とはいえ、補給物資を傷つけるわけには参りませんわ！" },
          { bg: "frost_field", speaker: "rikka", text: "足元が凍り始めています……皆さん、滑りやすいので気をつけてください。私の氷壁で進路を狭めますね。" },
          { bg: "frost_field", speaker: "ran", text: "素晴らしい判断です、リッカさん。敵の動きを中央へ誘導できれば、一網打尽にできます。" },
          { bg: "frost_field", sfx: "roar", fx: "shake", speaker: "narrator", text: "ガァァッ！！ 群れの後方から、分厚い結晶殻を背負った大型の甲虫種が地響きを上げて突進してきた！" },
          { bg: "frost_field", speaker: "haruto", text: "うおっ、重装の結晶甲虫まで混ざってやがる！正面から力任せに叩いても弾かれちまう、まずは体勢を崩してから畳み掛けるぞ！" },
          { bg: "frost_field", speaker: "mikoto", text: "慌てる必要はございませんわ。私が氷華で動きを鈍らせますので、その隙に皆様の息を合わせた一撃を叩き込んでくださいませ。" },
          { bg: "frost_field", speaker: "chloe", text: "ターゲットの装甲に亀裂を確認！今ならみんなの元素の力を重ねて一気に撃破できます！" },
          {
            bg: "frost_field", speaker: "valeria", text: "絶好の好機ですわ、隊長！とどめの号令をお願いします！",
            choices: [
              { label: "「ヴァレリア、正面から突撃して装甲を貫いてくれ！」", replySpeaker: "valeria", reply: "承知いたしましたわ！名門の槍捌き、篤とご覧あそばせ！", bondChar: "valeria" },
              { label: "「リッカとランで防壁を固め、全員の総攻撃で一気に押し切るぞ！」", replySpeaker: "rikka", reply: "はいっ！絶対に一歩も通しませんから、安心してください隊長！", bondChar: "rikka" }
            ]
          },
          { bg: "frost_field", sfx: "boom", fx: "flash", speaker: "narrator", text: "息の合った連撃が炸裂し、重装甲虫は光の粒子となって霧散。模擬ビーコンと補給物資は無傷で守り抜かれた。" }
        ]
      },
      {
        id: "e11_s3", phase: 3, title: "最終話：星降る冬の約束と前夜祭の宴",
        rewardMedals: 120, rewardGems: 220,
        scenes: [
          { bg: "camp_night", bgm: "home", speaker: "narrator", text: "特別演習を無事に完遂した夜。キャンプ中央の広場には大きな焚き火が焚かれ、前夜祭の温かな祝宴が開かれていた。" },
          { bg: "camp_night", speaker: "kaede", text: "みんなお疲れさまー！特製チキンのクリームシチューと、ホクホクの焼き芋ができたよ！遠慮しないでどんどん食べてね！" },
          { bg: "camp_night", speaker: "momo", text: "はふはふっ、おいしーい！寒い外で食べる温かいシチューって、どうしてこんなに最高なんだろうねっ！" },
          { bg: "camp_night", speaker: "koharu", text: "見て見て隊長！演習で集めたエンブレム結晶を繋いで、十二月の聖夜ツリーに使う試作ランタンも作ってみたんだよ！" },
          { bg: "camp_night", sfx: "gift", fx: "flash", speaker: "narrator", text: "コハルがスイッチを入れると、金と蒼の柔らかな光が広場全体を包み込み、隊員たちから小さな歓声が上がった。" },
          { bg: "camp_night", speaker: "aoi", text: "すごく綺麗……！この光があれば、これから始まる長い冬も、きっとみんなで乗り越えていけますね。" },
          { bg: "camp_night", speaker: "mikoto", text: "……ふふ、不思議なものですね。かつての私なら、こうして大勢の輪の中で笑い合う冬など想像もしておりませんでしたわ。" },
          { bg: "camp_night", speaker: "mikoto", text: "すべては貴方が私たちを繋いでくださったおかげです、隊長殿。まもなく訪れる十二月の聖夜も、どうか傍にいさせてくださいませ。" },
          {
            bg: "camp_night", speaker: "protagonist", text: "満天の冬空の下、仲間たちの笑い声が心地よく響いている。これからの冬へ向けて想いを言葉にした。",
            choices: [
              { label: "「ああ、十二月の聖夜祭も、最高の冬をみんなで作ろうな、ミコト」", replySpeaker: "mikoto", reply: "ええ、喜んで。星降る夜の奇蹟を、貴方と共に迎えましょう。", bondChar: "mikoto" },
              { label: "「アオイもみんなも本当にありがとう。この小隊ならどんな冬も越えられる」", replySpeaker: "aoi", reply: "はいっ！これからもずっと、隊長の隣で全力で支え続けます！", bondChar: "aoi" }
            ]
          },
          { bg: "camp_night", speaker: "narrator", text: "温かな灯火と揺るがぬ絆を胸に、第7クリアラー小隊は星降る十二月——聖夜の舞台へと踏み出すのだった。" }
        ]
      }
    ]
  };

  function applyNow() {
    if (typeof ensurePreLaunchEventData === "function") ensurePreLaunchEventData();
    const list = window.MF_EVENTS_DATA?.EVENTS;
    if (!Array.isArray(list)) return;
    list.forEach(ev => {
      if (GUARANTEED_STORIES[ev.id]) ev.stories = GUARANTEED_STORIES[ev.id];
    });
  }

  applyNow();
  setTimeout(applyNow, 150);
})();

// =========================================================
// 🎪 特別作戦・長編物語（メタ発言ゼロの自然な会話＋選択肢＆演出）
//    ＋ SSR基礎ステータス倍率の明確化
// =========================================================
(function initEventsStoryOverhaul() {
  if (!document.getElementById("ev-overhaul-style")) {
    const st = document.createElement("style");
    st.id = "ev-overhaul-style";
    st.textContent = `
      @keyframes evStageShake {
        0%, 100% { transform: translate3d(0, 0, 0); }
        20% { transform: translate3d(-7px, 3px, 0); }
        40% { transform: translate3d(7px, -3px, 0); }
        60% { transform: translate3d(-5px, -2px, 0); }
        80% { transform: translate3d(5px, 2px, 0); }
      }
      @keyframes evFlashFade {
        0% { opacity: 0.85; }
        100% { opacity: 0; }
      }
      #ev-novel-stage.ev-fx-shake { animation: evStageShake 0.42s ease-in-out; }
      #ev-novel-stage { position: relative; overflow: hidden; }
      .ev-stage-flash-layer {
        position: absolute; inset: 0; pointer-events: none; z-index: 5;
        animation: evFlashFade 0.48s ease-out forwards;
      }
      #ev-novel-choices {
        display: none; flex-direction: column; gap: 6px; margin-top: 8px;
      }
      #ev-novel-choices .ev-choice-btn {
        width: 100%; text-align: left; padding: 10px 12px;
        border-radius: 10px; font-size: 12px; font-weight: 900;
        border: 2px solid var(--accent); background: var(--surface-sub); color: var(--ink);
        cursor: pointer; transition: transform 0.12s, background 0.15s;
      }
      #ev-novel-choices .ev-choice-btn:hover {
        transform: translateY(-1px); background: rgba(24, 184, 138, 0.18);
      }
      .ev-narrator-stage { filter: brightness(0.72); }
    `;
    document.head.appendChild(st);
  }

  // ---------- 1. SSR基礎ステータス倍率の明確化 ----------
  if (typeof window.calcCharStatsAt === "function" && !window.calcCharStatsAt._ssrBoosted) {
    const origCalc = window.calcCharStatsAt;
    window.calcCharStatsAt = function(charId, opts = {}) {
      const res = origCalc.apply(this, arguments);
      const ch = typeof getCharProfile === "function"
        ? getCharProfile(charId)
        : window.MF_DATA?.CHARACTERS?.[charId];
      if (!ch || ch.rarity !== "SSR") return res;

      const extraMult = ch.limited ? 1.135 : 1.095;
      return {
        ...res,
        power: Math.round(res.power * extraMult),
        hp:    Math.round(res.hp    * extraMult),
        atk:   Math.round(res.atk   * extraMult),
        def:   Math.round(res.def   * extraMult)
      };
    };
    window.calcCharStatsAt._ssrBoosted = true;
  }

  function grantEventBondPoint(charId, pts = 25) {
    if (!charId || typeof state === "undefined" || !state) return;
    try {
      if (typeof addBondExp === "function") { addBondExp(charId, pts); return; }
      if (typeof addBondPoints === "function") { addBondPoints(charId, pts); return; }
      if (typeof gainBond === "function") { gainBond(charId, pts); return; }
    } catch (_) {}

    state.bonds = state.bonds || {};
    if (typeof state.bonds[charId] === "number") {
      state.bonds[charId] += pts;
    } else if (state.bonds[charId] && typeof state.bonds[charId] === "object") {
      state.bonds[charId].exp = (state.bonds[charId].exp || 0) + pts;
      state.bonds[charId].pt  = (state.bonds[charId].pt  || 0) + pts;
    } else {
      state.bondExp = state.bondExp || {};
      state.bondExp[charId] = (state.bondExp[charId] || 0) + pts;
    }
    if (typeof saveGame === "function") saveGame();
  }

  // ---------- 2. 長編物語（11月前夜祭・12月聖夜／メタ表現完全排除） ----------
  const OVERHAULED_STORIES = {
    ev_2026_11_pre: [
      {
        id: "e11_s1", phase: 1, title: "第一話：白銀の風と特別演習の幕開け",
        rewardMedals: 60, rewardGems: 140,
        scenes: [
          { bg: "camp_dusk", bgm: "home", speaker: "narrator", text: "十一月の終わり。ヴェルデ平原の前線キャンプにも、冬の訪れを告げる澄んだ冷気が吹き込み始めていた。" },
          { bg: "camp_dusk", speaker: "kaede", text: "はーい、みんな集合！まもなく十二月の『聖夜祭』を迎えるけど、その前に基地全体で特別演習『白銀前夜祭』を開くことになったよ！" },
          { bg: "camp_dusk", speaker: "momo", text: "わぁーっ、前夜祭だって！お祭りってことは、温かいごちそうとかご褒美がいっぱいあるんだよね、隊長！？" },
          { bg: "camp_dusk", speaker: "aoi", text: "ふふ、方舟の補給部からも特別物資が届けられています。冬本番へ向けて霧獣たちの動きも活発になっているので、実戦訓練と冬支度を兼ねた大切な作戦なんです。" },
          { bg: "camp_dusk", speaker: "chloe", text: "演習エリアの雪原寄りに『前夜祭エンブレム』の回収ポイントをいくつか設置しました。冬の地形に詳しいメンバーと歩調を合わせれば、回収作業もぐっと捗るはずです！" },
          { bg: "camp_dusk", speaker: "mikoto", text: "冬の冷気が満ちる季節は、白狐である私の最も得意とするところですわ。隊長殿の指揮のもと、小隊の連携を一段階引き上げましょう。" },
          { bg: "camp_dusk", speaker: "lunaria", text: "冬だからって氷ばっかり目立たせないわよ！寒い時こそ、あたしの炎で凍えた霧獣ごとまとめて焼き払ってあげるんだから！" },
          { bg: "camp_dusk", speaker: "haruto", text: "ハハッ、炎と氷の競演だな！こりゃあ前夜祭から景気よく燃え上がりそうだぜ！" },
          {
            bg: "camp_dusk", speaker: "aoi", text: "特別演習の初陣です、隊長！まずはどちらの方針で前線へ出ましょうか？",
            choices: [
              { label: "「ミコトの先導で冷気の流れを読み、的確に演習目標を制圧しよう」", replySpeaker: "mikoto", reply: "ふふ、光栄ですわ隊長殿。雪の舞う戦場へ、優雅にご案内いたしましょう。", bondChar: "mikoto" },
              { label: "「ルナリアの炎を軸に一気に攻め込み、寒さごと吹き飛ばすぞ！」", replySpeaker: "lunaria", reply: "よく言ったわ隊長！あたしの隣でしっかり見てなさいよね！", bondChar: "lunaria" }
            ]
          },
          { bg: "camp_dusk", sfx: "alarm", fx: "flash", speaker: "chloe", text: "あっ、演習開始のサイレンと同時に、北の森林地帯から本物の霧獣反応を複数キャッチ！さっそく実戦形式の幕開けになりそうです！" }
        ]
      },
      {
        id: "e11_s2", phase: 2, title: "第二話：雪原の模擬ビーコンと霧獣の襲来",
        rewardMedals: 80, rewardGems: 160,
        scenes: [
          { bg: "frost_field", bgm: "tension", speaker: "narrator", text: "初雪が薄く積もる演習エリア。補給物資を積んだ模擬ビーコンの周囲に、鋭い牙を光らせた霧獣の群れが集結していた。" },
          { bg: "frost_field", speaker: "valeria", text: "模擬ビーコンの微弱なアーク光に引き寄せられたようですわね。訓練とはいえ、補給物資を傷つけるわけには参りませんわ！" },
          { bg: "frost_field", speaker: "rikka", text: "足元が凍り始めています……皆さん、滑りやすいので気をつけてください。私の氷壁で進路を狭めますね。" },
          { bg: "frost_field", speaker: "ran", text: "素晴らしい判断です、リッカさん。敵の動きを中央へ誘導できれば、一網打尽にできます。" },
          { bg: "frost_field", sfx: "roar", fx: "shake", speaker: "narrator", text: "ガァァッ！！ 群れの後方から、分厚い結晶殻を背負った大型の甲虫種が地響きを上げて突進してきた！" },
          { bg: "frost_field", speaker: "haruto", text: "うおっ、重装の結晶甲虫まで混ざってやがる！正面から力任せに叩いても弾かれちまう、まずは体勢を崩してから畳み掛けるぞ！" },
          { bg: "frost_field", speaker: "mikoto", text: "慌てる必要はございませんわ。私が氷華で動きを鈍らせますので、その隙に皆様の息を合わせた一撃を叩き込んでくださいませ。" },
          { bg: "frost_field", speaker: "chloe", text: "ターゲットの装甲に亀裂を確認！今ならみんなの元素の力を重ねて一気に撃破できます！" },
          {
            bg: "frost_field", speaker: "valeria", text: "絶好の好機ですわ、隊長！とどめの号令をお願いします！",
            choices: [
              { label: "「ヴァレリア、正面から突撃して装甲を貫いてくれ！」", replySpeaker: "valeria", reply: "承知いたしましたわ！名門の槍捌き、篤とご覧あそばせ！", bondChar: "valeria" },
              { label: "「リッカとランで防壁を固め、全員の総攻撃で一気に押し切るぞ！」", replySpeaker: "rikka", reply: "はいっ！絶対に一歩も通しませんから、安心してください隊長！", bondChar: "rikka" }
            ]
          },
          { bg: "frost_field", sfx: "boom", fx: "flash", speaker: "narrator", text: "息の合った連撃が炸裂し、重装甲虫は光の粒子となって霧散。模擬ビーコンと補給物資は無傷で守り抜かれた。" }
        ]
      },
      {
        id: "e11_s3", phase: 3, title: "最終話：星降る冬の約束と前夜祭の宴",
        rewardMedals: 120, rewardGems: 220,
        scenes: [
          { bg: "camp_night", bgm: "home", speaker: "narrator", text: "特別演習を無事に完遂した夜。キャンプ中央の広場には大きな焚き火が焚かれ、前夜祭の温かな祝宴が開かれていた。" },
          { bg: "camp_night", speaker: "kaede", text: "みんなお疲れさまー！特製チキンのクリームシチューと、ホクホクの焼き芋ができたよ！遠慮しないでどんどん食べてね！" },
          { bg: "camp_night", speaker: "momo", text: "はふはふっ、おいしーい！寒い外で食べる温かいシチューって、どうしてこんなに最高なんだろうねっ！" },
          { bg: "camp_night", speaker: "koharu", text: "見て見て隊長！演習で集めたエンブレム結晶を繋いで、十二月の聖夜ツリーに使う試作ランタンも作ってみたんだよ！" },
          { bg: "camp_night", sfx: "gift", fx: "flash", speaker: "narrator", text: "コハルがスイッチを入れると、金と蒼の柔らかな光が広場全体を包み込み、隊員たちから小さな歓声が上がった。" },
          { bg: "camp_night", speaker: "aoi", text: "すごく綺麗……！この光があれば、これから始まる長い冬も、きっとみんなで乗り越えていけますね。" },
          { bg: "camp_night", speaker: "mikoto", text: "……ふふ、不思議なものですね。かつての私なら、こうして大勢の輪の中で笑い合う冬など想像もしておりませんでしたわ。" },
          { bg: "camp_night", speaker: "mikoto", text: "すべては貴方が私たちを繋いでくださったおかげです、隊長殿。まもなく訪れる十二月の聖夜も、どうか傍にいさせてくださいませ。" },
          {
            bg: "camp_night", speaker: "protagonist", text: "満天の冬空の下、仲間たちの笑い声が心地よく響いている。これからの冬へ向けて想いを言葉にした。",
            choices: [
              { label: "「ああ、十二月の聖夜祭も、最高の冬をみんなで作ろうな、ミコト」", replySpeaker: "mikoto", reply: "ええ、喜んで。星降る夜の奇蹟を、貴方と共に迎えましょう。", bondChar: "mikoto" },
              { label: "「アオイもみんなも本当にありがとう。この小隊ならどんな冬も越えられる」", replySpeaker: "aoi", reply: "はいっ！これからもずっと、隊長の隣で全力で支え続けます！", bondChar: "aoi" }
            ]
          },
          { bg: "camp_night", speaker: "narrator", text: "温かな灯火と揺るがぬ絆を胸に、第7クリアラー小隊は星降る十二月——聖夜の舞台へと踏み出すのだった。" }
        ]
      }
    ],

    ev_2026_12: [
      {
        id: "e12_s1", phase: 1, title: "第一話：雪降るキャンプの飾り付け大作戦",
        rewardMedals: 60, rewardGems: 140,
        scenes: [
          { bg: "camp_night", bgm: "home", speaker: "narrator", text: "十二月一日。静かな夜空から舞い降りた粉雪が、前線キャンプのテントと大地を真っ白に染め上げていた。" },
          { bg: "camp_night", speaker: "kaede", text: "みてみて隊長！ヴェルデ平原にも本格的な雪が降ってきたよ！せっかくの十二月だし、前線キャンプで盛大な『聖夜祭』を開こうよ！" },
          { bg: "camp_night", speaker: "momo", text: "わぁーっ、賛成！！方舟都市にいた頃は写真でしか見たことなかったけど、本物のモミの木にキラキラの飾り付けをしてみたいな！" },
          { bg: "camp_night", speaker: "koharu", text: "それならあたしに任せて！キャンプ広場の真ん中に、見上げるくらい大きなモミの木を立てて、特製の発光オーナメントを飾ろうよ！" },
          { bg: "camp_night", speaker: "haruto", text: "ハハッ、力仕事ならオレの出番だな！巨大なモミの木だろうが丸ごと担いで運んでやるぜ！" },
          { bg: "camp_night", speaker: "aoi", text: "みんな楽しそうで嬉しいです！でも、オーナメントに使う『星屑結晶』がまだ少し足りませんね……。" },
          { bg: "camp_night", bgm: "tension", speaker: "mikoto", text: "ふふ、ちょうど良い知らせがございますわ。先ほど北の森を偵察した際、星屑のように光る綺麗な結晶を咥えて運ぶ雪狼の群れを見かけましたの。" },
          { bg: "camp_night", speaker: "lunaria", text: "ちょっと、聖夜祭の大切な飾りを霧獣に独り占めさせるわけにはいかないでしょ！今すぐ取り返しにいくわよ！" },
          {
            bg: "camp_night", speaker: "kaede", text: "よぉし、決まりだね！隊長、飾り付け隊と結晶回収隊、どんな段取りで動こうか？",
            choices: [
              { label: "「カエデとモモは広場の準備を頼む。俺たちは結晶を取り返してくる！」", replySpeaker: "kaede", reply: "了解っ！みんなが帰ってくる頃には、温かいシチューも用意しておくからね！", bondChar: "kaede" },
              { label: "「全員で北の森へ出発だ！結晶を山ほど集めて一番豪華なツリーにしよう！」", replySpeaker: "momo", reply: "やったぁーっ！モモも一番大きな星屑結晶を見つけてみせるよっ！", bondChar: "momo" }
            ]
          },
          { bg: "camp_night", speaker: "narrator", text: "こうして、第7小隊による波乱万丈の『聖夜祭・星屑オーナメント収集作戦』の幕が上がった。" }
        ]
      },
      {
        id: "e12_s2", phase: 1, title: "第二話：白狐と雪原の星屑結晶",
        rewardMedals: 70, rewardGems: 140,
        scenes: [
          { bg: "frost_field", bgm: "story", speaker: "narrator", text: "月明かりが雪面を青白く照らす北の雪原。木々の陰から、星屑のように淡く煌めく結晶の気配がいくつも浮かび上がっていた。" },
          { bg: "frost_field", speaker: "mikoto", text: "隊長殿、お寒くはありませんか？白狐の冷気は自在に抑えられますので、風が冷たければどうぞ私の隣へ。" },
          { bg: "frost_field", speaker: "rikka", text: "雪の結晶と星屑の光が混ざり合って、本当に幻想的ですね……。あ、隊長、手袋はちゃんとはめていますか？" },
          { bg: "frost_field", speaker: "leila", text: "……前方百五十メートル、雪狼の群れを確認。巣穴の周囲に、高純度の星屑オーナメントを積み上げているようです。" },
          { bg: "frost_field", speaker: "yuzu", text: "うわぁ、ほんとだ！まるでキラキラの宝石箱みたいだよぉ。……あっ、こっちの匂いに気づかれたかも！" },
          { bg: "frost_field", bgm: "tension", sfx: "roar", fx: "shake", speaker: "narrator", text: "アオォォーン！！ 鋭い遠吠えとともに、冷気を纏った雪狼たちが左右の雪煙から一斉に飛び出してきた！" },
          { bg: "frost_field", speaker: "aoi", text: "結晶を砕かれないよう気をつけてください！素早く動きを封じて、オーナメントを守りながら制圧しましょう！" },
          { bg: "frost_field", speaker: "mikoto", text: "氷の領域で私に牙を剥くとは、なかなか勇敢な子犬たちですわね。さあ、静かに眠っていただきましょう。" },
          {
            bg: "frost_field", speaker: "mikoto", text: "隊長殿、雪狼たちの包囲網をどう崩しましょうか？",
            choices: [
              { label: "「ミコトの氷華で足止めし、レイラの精密狙撃でリーダー格を落とす！」", replySpeaker: "mikoto", reply: "見事な策ですわ。氷と銃弾の美しい協奏曲をお見せいたします。", bondChar: "mikoto" },
              { label: "「ユズとアオイで左右の退路を塞ぎ、一気に中央から突破するぞ！」", replySpeaker: "yuzu", reply: "了解だよぉ！雪の道なんてあたしたちの庭みたいなもんだからねっ！", bondChar: "yuzu" }
            ]
          },
          { bg: "frost_field", sfx: "boom", fx: "flash", speaker: "narrator", text: "鮮やかな連携によって雪狼の群れを退け、第7小隊は眩く輝く星屑オーナメントをたっぷりと確保した。" }
        ]
      },
      {
        id: "e12_s3", phase: 2, title: "第三話：輝くイルミネーション作戦と迫る影",
        rewardMedals: 85, rewardGems: 160,
        scenes: [
          { bg: "camp_night", bgm: "home", speaker: "narrator", text: "十二月中旬。集めた星屑オーナメントを巨大モミの木へ飾り終えた広場で、コハルとメリッサが最終配線の調整に挑んでいた。" },
          { bg: "camp_night", speaker: "koharu", text: "じゃじゃーん！発電タービンと星屑結晶を直結して、キャンプ全体を照らす超大型ツリーライトを完成させちゃったよ！" },
          { bg: "camp_night", speaker: "melissa", text: "あたしの高出力コンデンサも組み込んでおいたわ！これなら吹雪の中でも星みたいに眩しく光るはずよ。……さあ、試験点灯いくわよ！" },
          { bg: "camp_night", sfx: "gift", fx: "flash", speaker: "narrator", text: "パァァッ……！！ 広場の中央にそびえる巨大ツリーが七色のイルミネーションを放ち、夜の雪景色を昼間のように照らし出した！" },
          { bg: "camp_night", speaker: "valeria", text: "まあ……なんと気高く、美しい光でしょう。方舟都市の式典にも負けない見事な輝きですわ。" },
          { bg: "camp_night", bgm: "tension", speaker: "belle", text: "……あら？水晶玉が急にざわつき始めましたわ。この強くて美しい光に引き寄せられて、森の奥から硬くて重い気配が近づいていますの。" },
          { bg: "camp_night", sfx: "alarm", fx: "redflash", speaker: "chloe", text: "警戒レーダーに大型反応！ツリーの強い電磁光に反応した『星屑の重装甲虫』が、外周ゲートへ向かって突進してきます！" },
          { bg: "camp_night", speaker: "koharu", text: "ええっ！？せっかく作ったツリーを壊させたら大変だよ！あたしも一緒に出て食い止める！" },
          {
            bg: "camp_night", speaker: "melissa", text: "ツリーの発電回路は切らずに守りたいわね！隊長、外周迎撃の指揮をお願い！",
            choices: [
              { label: "「メリッサの雷撃で動きを止め、コハルの重槌で装甲を叩き割るぞ！」", replySpeaker: "melissa", reply: "上等よ！イルミネーションの余剰電力ごと、特大ボルトを浴びせてやるわ！", bondChar: "melissa" },
              { label: "「ベルの予知で突進を読み、外周ゲート前で確実に迎え撃とう！」", replySpeaker: "belle", reply: "お任せくださいまし！水晶玉が示す光の道筋、余さずお伝えしますわ！", bondChar: "belle" }
            ]
          },
          { bg: "camp_night", speaker: "narrator", text: "眩い聖夜の灯りを守るため、第7小隊は雪の舞う外周防衛ラインへと駆け出した。" }
        ]
      },
      {
        id: "e12_s4", phase: 2, title: "第四話：聖夜の騎士と白銀の誓い",
        rewardMedals: 90, rewardGems: 160,
        scenes: [
          { bg: "ruins_fog", bgm: "tension", speaker: "narrator", text: "ツリーの光が届く外周の旧遺跡前。重厚な甲殻に星屑結晶を纏った大型甲虫が、防衛柵を押し潰そうと迫っていた。" },
          { bg: "ruins_fog", speaker: "valeria", text: "方舟都市の名門騎士として、皆の笑顔が集う聖夜を霧獣に踏みにじらせるわけには参りませんわ！" },
          { bg: "ruins_fog", speaker: "lunaria", text: "お嬢様、いい気合じゃない！あたしも一緒に行って、その分厚い甲羅ごと真っ赤に焼き上げてやるわよ！" },
          { bg: "ruins_fog", speaker: "ran", text: "お二人とも前に出すぎないでください。私が盾で正面を受け止めますので、左右から挟撃を。" },
          { bg: "ruins_fog", speaker: "crow", text: "フッ、相変わらず賑やかな連中だ。屋根の上から背後の雑魚は俺が全部片付けておいてやるよ。安心して前だけ見な。" },
          { bg: "ruins_fog", speaker: "celestia", text: "装甲の継ぎ目を確認しました。次の突進の瞬間、私の狙撃で体勢を崩します。" },
          { bg: "ruins_fog", sfx: "roar", fx: "shake", speaker: "narrator", text: "ギィィィッ！！ 重装甲虫が全身の結晶を光らせ、防衛ラインへ猛烈な突進を仕掛けた！" },
          { bg: "ruins_fog", speaker: "valeria", text: "来ますわ！隊長の合図に合わせ、騎士の槍と炎の刃を重ねますわよ！" },
          {
            bg: "ruins_fog", speaker: "protagonist", text: "甲虫の勢いが頂点に達する直前だ。一気に体勢を崩して押し返す！",
            choices: [
              { label: "「ヴァレリアとルナリア、今だ！交差の一撃で装甲を砕け！」", replySpeaker: "valeria", reply: "承知いたしましたわ！蒼銀と紅蓮の連撃、受けてみなさい！", bondChar: "valeria" },
              { label: "「クロウとセレスティア、死角から同時射撃で動きを完全に封じろ！」", replySpeaker: "crow", reply: "了解だ隊長。聖夜に水を差す無粋な虫けらは、影から沈めてやるぜ。", bondChar: "crow" }
            ]
          },
          { bg: "ruins_fog", sfx: "boom", fx: "flash", speaker: "narrator", text: "完璧な連携によって重装甲虫は吹き飛び、キャンプ外周の静寂と聖夜の光は再び守られた。だが、さらに深い雪原の奥では巨大な影が目を覚まそうとしていた——。" }
        ]
      },
      {
        id: "e12_s5", phase: 3, title: "第五話：星降る夜の巨獣現る",
        rewardMedals: 110, rewardGems: 200,
        scenes: [
          { bg: "frost_field", bgm: "tension", sfx: "alarm", fx: "redflash", speaker: "narrator", text: "聖夜本番まであとわずかとなった二十一日。空にオーロラのような磁気嵐が走った瞬間、キャンプ全体の警報装置が一斉に鳴り響いた。" },
          { bg: "frost_field", speaker: "chloe", text: "緊急通信です、隊長！！磁気嵐とツリーの光が共鳴した影響で、超大型の主霧獣『聖夜の蒼氷マンモス』がこちらへ進軍しています！" },
          { bg: "frost_field", speaker: "sylphy", text: "おいおい、聖夜祭のゲストにしてはデカすぎねぇか！？一歩歩くたびに雪崩が起きてるぞ！" },
          { bg: "frost_field", speaker: "lily", text: "キャンプの中には飾り付けや料理を準備している仲間たちがいます。一歩たりともあそこへ近づけさせるわけにはいきません！" },
          { bg: "frost_field", sfx: "roar", fx: "shake", speaker: "narrator", text: "パォォォォン！！ 吹雪を切り裂き、星明かりを反射する巨牙を掲げた『聖夜の蒼氷マンモス』が第7小隊の正面へ立ち塞がった！" },
          { bg: "frost_field", speaker: "aoi", text: "すごい冷気と迫力……！でも、ここまで準備してきたみんなの聖夜祭を、絶対に諦めません！" },
          { bg: "frost_field", speaker: "mikoto", text: "なるほど、一年の締めくくりに相応しい大物ですわね。……同じ氷を操る者として、白狐の格の違いを教えてさしあげましょう。" },
          { bg: "frost_field", speaker: "lunaria", text: "氷の巨獣なら、あたしの炎で一気に焼き溶かしてやるまでよ！リリィ、防壁よろしく頼むわね！" },
          { bg: "frost_field", speaker: "lily", text: "お任せください！どれほど苛烈な吹雪も、私の聖壁が必ず受け止めます！" },
          {
            bg: "frost_field", speaker: "mikoto", text: "さあ隊長殿、聖夜の奇蹟を賭けた総力戦ですわ！最後の作戦をお示しくださいませ！",
            choices: [
              { label: "「ミコトの氷とルナリアの炎を重ね、巨牙と氷冠を一気に粉砕する！」", replySpeaker: "mikoto", reply: "素晴らしい判断ですわ隊長殿！氷と炎の舞、心ゆくまでご覧くださいませ。", bondChar: "mikoto" },
              { label: "「リリィの聖壁とシルフィの疾風で翻弄し、全員の総攻撃で仕留めるぞ！」", replySpeaker: "lily", reply: "はいっ！みんなの笑顔と聖夜の光、この盾で必ず守り抜きます！", bondChar: "lily" }
            ]
          },
          { bg: "danger", sfx: "boom", fx: "redflash", speaker: "protagonist", text: "聖夜の蒼氷マンモスを撃破し、みんなで笑顔の聖夜を迎えるぞ！総員、突撃！！" }
        ]
      },
      {
        id: "e12_s6", phase: 3, title: "最終話：満天の星と第7小隊の聖夜",
        rewardMedals: 150, rewardGems: 260,
        scenes: [
          { bg: "camp_night", bgm: "home", sfx: "gift", fx: "flash", speaker: "narrator", text: "蒼氷マンモスとの激闘を制した夜。磁気嵐が晴れ渡った空には、宝石箱をひっくり返したような満天の星空と淡い雪が舞っていた。" },
          { bg: "camp_night", speaker: "momo", text: "やったぁーっ！巨大ツリーが無事に全点灯したよ！！隊長、みんな、メリークリスマスっ！！" },
          { bg: "camp_night", speaker: "kaede", text: "特製ローストチキンに、星屑ベリーのブッシュ・ド・ノエルも焼き上がったよ！今夜は作戦のことも忘れて、朝まで思いっきりお祝いしようね！" },
          { bg: "camp_night", speaker: "serina", text: "聖夜のために新しい祝歌を用意してきたんです♪ ツリーの光の下で、みんなの幸せを願って歌わせてくださいね。" },
          { bg: "camp_night", speaker: "narrator", text: "セリーナの澄んだ歌声が冬の夜空へ溶けていき、広場のあちこちで仲間たちがプレゼントを交換し合う笑い声が響く。" },
          { bg: "camp_night", speaker: "lunaria", text: "ほ、ほら隊長！あんたにもこれ、あたしからのプレゼントよ。手編みのマフラーなんだから、寒い戦場でちゃんと巻きなさいよねっ！" },
          { bg: "camp_night", speaker: "aoi", text: "私もささやかですが、新しい作戦手帳を用意しました！来年も、この手帳がいっぱいになるくらい素敵な思い出を一緒に作っていきましょうね！" },
          { bg: "camp_night", speaker: "mikoto", text: "……素敵な聖夜をありがとうございます、隊長殿。凍てつく雪原の向こうに、こんなにも温かな居場所があるとは思いませんでしたわ。" },
          { bg: "camp_night", speaker: "mikoto", text: "白狐の私にとって、貴方と第7小隊の皆様と過ごす今夜こそが、何にも代えがたい『星降る奇蹟』ですの。" },
          {
            bg: "camp_night", speaker: "protagonist", text: "眩いツリーの光と、大切な仲間たちの笑顔に包まれている。聖夜の星に願いを込めて言葉を返した。",
            choices: [
              { label: "「来年も、その先もずっと、この小隊のみんなで聖夜を祝おうな」", replySpeaker: "mikoto", reply: "ええ、約束ですわ隊長殿。永遠に色褪せぬ冬の記憶を、これからも共に紡ぎましょう。", bondChar: "mikoto" },
              { label: "「最高のプレゼントをありがとう。みんながいてくれて本当に幸せだ」", replySpeaker: "aoi", reply: "……っ、そんな風に言われたら胸がいっぱいです！メリークリスマス、隊長！", bondChar: "aoi" }
            ]
          },
          { bg: "camp_night", speaker: "narrator", text: "白銀の大地に灯った小さな聖夜の光は、やがて来る新しい年への確かな希望となって、いつまでも温かく輝き続けていた——。" }
        ]
      }
    ]
  };

  function applyOverhauledStoriesToData() {
    if (typeof ensurePreLaunchEventData === "function") ensurePreLaunchEventData();
    const list = window.MF_EVENTS_DATA?.EVENTS;
    if (!Array.isArray(list)) return;

    list.forEach(ev => {
      if (OVERHAULED_STORIES[ev.id]) {
        ev.stories = OVERHAULED_STORIES[ev.id];
      }
    });
  }

  // ---------- 3. ノベル描画＆進行（選択肢・絆UP・SE/揺れ/フラッシュ対応） ----------
  let evPendingReply = null;
  let evWaitingChoice = false;

  function ensureEvChoicesBox() {
    const panel = document.getElementById("ev-novel-panel");
    if (!panel) return null;
    let box = document.getElementById("ev-novel-choices");
    if (!box) {
      box = document.createElement("div");
      box.id = "ev-novel-choices";
      const nextBtn = panel.querySelector("button.btn-primary");
      if (nextBtn && nextBtn.parentNode) nextBtn.parentNode.insertBefore(box, nextBtn);
      else panel.appendChild(box);
    }
    return box;
  }

  function triggerEvSceneEffects(sc) {
    if (!sc) return;
    if (sc.bgm && window.MF_AUDIO.playBgm(sc.bgm); } catch (_) {}
    }
    if (sc.sfx && typeof playSfx === "function") {
      try { playSfx(sc.sfx); } catch (_) {}
    }
    const stage = document.getElementById("ev-novel-stage");
    if (!stage || !sc.fx) return;

    if (sc.fx === "shake") {
      stage.classList.remove("ev-fx-shake");
      void stage.offsetWidth;
      stage.classList.add("ev-fx-shake");
    } else if (sc.fx === "flash" || sc.fx === "redflash") {
      const fl = document.createElement("div");
      fl.className = "ev-stage-flash-layer";
      fl.style.background = sc.fx === "redflash" ? "rgba(255, 55, 75, 0.72)" : "rgba(255, 255, 255, 0.85)";
      stage.appendChild(fl);
      setTimeout(() => fl.remove(), 520);
    }
  }

  function renderEvDialogueLine(speakerId, text, bgName, titleStr, choices) {
    clearInterval(evTypeTimer);
    const panel = document.getElementById("ev-novel-panel");
    const stage = document.getElementById("ev-novel-stage");
    const spEl = document.getElementById("ev-novel-speaker");
    const textEl = document.getElementById("ev-novel-text");
    const nextBtn = panel?.querySelector("button.btn-primary");
    const choicesBox = ensureEvChoicesBox();

    document.getElementById("ev-novel-title").textContent = titleStr;
    stage.className = `novel-stage nbg-${bgName || "camp_dusk"}`;

    if (speakerId === "narrator") {
      stage.classList.add("ev-narrator-stage");
      stage.innerHTML = `<div style="display:flex; align-items:center; justify-content:center; height:100%; font-size:12px; color:rgba(255,255,255,0.68); letter-spacing:0.14em;">✦ 特別作戦記録 ✦</div>`;
      spEl.textContent = "ナレーション";
    } else {
      const ch = typeof getCharProfile === "function" ? getCharProfile(speakerId) : { name: speakerId };
      stage.innerHTML = window.MF_SPRITES?.portraitHTML ? window.MF_SPRITES.portraitHTML(ch, "contain") : "";
      spEl.textContent = ch?.name || speakerId;
    }

    evWaitingChoice = Array.isArray(choices) && choices.length > 0;
    if (choicesBox) {
      if (evWaitingChoice) {
        choicesBox.style.display = "flex";
        choicesBox.innerHTML = choices.map((c, i) => `
          <button type="button" class="ev-choice-btn" onclick="window.selectEventNovelChoice(${i})">
            ▶ ${typeof escapeHtml === "function" ? escapeHtml(c.label) : c.label}
          </button>
        `).join("");
        if (nextBtn) nextBtn.style.display = "none";
      } else {
        choicesBox.style.display = "none";
        choicesBox.innerHTML = "";
        if (nextBtn) nextBtn.style.display = "block";
      }
    }

    const spd = typeof getTextSpeedObj === "function" ? getTextSpeedObj() : { ms: 32 };
    evFullText = text || "";
    if (spd.ms === 0) {
      textEl.textContent = evFullText;
      evIsTyping = false;
      return;
    }
    evIsTyping = true;
    textEl.textContent = "";
    let pos = 0;
    evTypeTimer = setInterval(() => {
      pos += 1;
      textEl.textContent = evFullText.slice(0, pos);
      if (pos >= evFullText.length) {
        clearInterval(evTypeTimer);
        evIsTyping = false;
      }
    }, spd.ms);
  }

  window.renderEventNovelScene = function() {
    if (!activeEventNovel) return;
    const { st, idx } = activeEventNovel;
    const sc = st.scenes[idx];
    if (!sc) return;

    if (evPendingReply) {
      const rep = evPendingReply;
      renderEvDialogueLine(rep.speaker, rep.text, sc.bg, `${st.title}（${idx + 1}/${st.scenes.length}）`, null);
      return;
    }

    renderEvDialogueLine(sc.speaker, sc.text, sc.bg, `${st.title}（${idx + 1}/${st.scenes.length}）`, sc.choices || null);
    triggerEvSceneEffects(sc);
  };

  window.selectEventNovelChoice = function(choiceIdx) {
    if (!activeEventNovel) return;
    const { st, idx } = activeEventNovel;
    const sc = st.scenes[idx];
    const ch = sc?.choices?.[choiceIdx];
    if (!ch) return;

    if (typeof playSfx === "function") playSfx("switch");
    if (ch.bondChar) {
      grantEventBondPoint(ch.bondChar, 25);
      const prof = typeof getCharProfile === "function" ? getCharProfile(ch.bondChar) : { name: ch.bondChar };
      if (typeof showToast === "function") showToast(`💞 ${prof.name}との絆が深まった！（+25）`);
    }

    evWaitingChoice = false;
    evPendingReply = { speaker: ch.replySpeaker || sc.speaker, text: ch.reply || "" };
    window.renderEventNovelScene();
  };

  window.advanceEventNovel = function() {
    if (!activeEventNovel) return;
    if (evIsTyping) {
      clearInterval(evTypeTimer);
      evIsTyping = false;
      document.getElementById("ev-novel-text").textContent = evFullText;
      return;
    }
    if (evWaitingChoice) return;
    if (evPendingReply) evPendingReply = null;

    const { ev, st, idx } = activeEventNovel;
    if (idx < st.scenes.length - 1) {
      activeEventNovel.idx += 1;
      if (typeof playSfx === "function") playSfx("tap");
      window.renderEventNovelScene();
      return;
    }

    activeEventNovel = null;
    const prog = ensureEventSave(ev.id);
    if (!prog.clearedStories.includes(st.id)) {
      prog.clearedStories.push(st.id);
      prog.medals += st.rewardMedals;
      prog.points += st.rewardMedals * 2;
      state.gems += st.rewardGems;
      saveGame();
      if (typeof playSfx === "function") playSfx("gift");
      if (typeof showToast === "function") {
        showToast(`📖 物語読了！💎+${st.rewardGems} / ${ev.currencyIcon}+${st.rewardMedals} / 🏆+${st.rewardMedals * 2}Pt`);
      }
    }
    if (window.MF_AUDIO) window.MF_AUDIO.playBgm("home");
    renderEventView();
    if (typeof renderHomeEventBanner === "function") renderHomeEventBanner();
  };

  const origCloseEv = window.closeEventNovel;
  window.closeEventNovel = function() {
    evPendingReply = null;
    evWaitingChoice = false;
    if (typeof origCloseEv === "function") origCloseEv.apply(this, arguments);
  };

  try { renderEventNovelScene = window.renderEventNovelScene; } catch (_) {}
  try { advanceEventNovel = window.advanceEventNovel; } catch (_) {}
  try { closeEventNovel = window.closeEventNovel; } catch (_) {}

  if (typeof window.renderEventView === "function" && !window.renderEventView._storyOverhauled) {
    const origRenderEv = window.renderEventView;
    window.renderEventView = function() {
      applyOverhauledStoriesToData();
      return origRenderEv.apply(this, arguments);
    };
    window.renderEventView._storyOverhauled = true;
  }

  applyOverhauledStoriesToData();
})();

// =========================================================
// 🔧 長編イベント物語の確実適用パッチ（簡易データへの先祖返り防止）
// =========================================================
(function lockOverhauledEventStories() {
  function forceApplyAllOverhauls() {
    if (typeof window.renderEventView === "function" && window.renderEventView._storyOverhauled) {
      // 既にフック済みの内部処理を安全に発火させるため、直接データ確認
    }
    if (typeof ensurePreLaunchEventData === "function") ensurePreLaunchEventData();
  }

  // openEventStory が呼ばれる直前に必ず長編データを再適用
  if (typeof window.openEventStory === "function" && !window.openEventStory._forceLongHooked) {
    const origOpen = window.openEventStory;
    window.openEventStory = function(storyId) {
      if (typeof window.renderEventView === "function") {
        try {
          // renderEventViewのフック経由で最新長編を適用
          const ev = typeof getCurrentActiveEvent === "function" ? getCurrentActiveEvent() : null;
          if (ev && ev.stories && ev.stories[0] && (ev.stories[0].scenes?.length || 0) < 5) {
            window.renderEventView();
          }
        } catch (_) {}
      }
      return origOpen.apply(this, arguments);
    };
    window.openEventStory._forceLongHooked = true;
    try { openEventStory = window.openEventStory; } catch (_) {}
  }

  window.addEventListener("DOMContentLoaded", () => {
    setTimeout(forceApplyAllOverhauls, 100);
  });
})();
