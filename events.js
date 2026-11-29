// =========================================================
// 🎪 特別作戦・大型イベントシステム（石バランス調整・継続ボーナス石上限付き）
// =========================================================
let currentEventSubTab = "story"; // "story" | "quest" | "ex" | "rewards" | "shop"
let activeEventNovel = null;
let evTypeTimer = null;
let evIsTyping = false;
let evFullText = "";

function getEventTodayStr() {
  if (window.MF_EVENT_DATE_OVERRIDE && /^\d{4}-\d{2}-\d{2}$/.test(window.MF_EVENT_DATE_OVERRIDE)) {
    return window.MF_EVENT_DATE_OVERRIDE;
  }
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getDaysUntil(targetDateStr) {
  const today = new Date(`${getEventTodayStr()}T00:00:00`);
  const tgt = new Date(`${targetDateStr}T00:00:00`);
  return Math.max(0, Math.ceil((tgt - today) / 86400000));
}

// 11月末にすぐ遊べる前夜祭の特別作戦を補完（12/1以降は自動で12月の聖夜作戦へ切替）
function ensurePreLaunchEventData() {
  if (!window.MF_EVENTS_DATA || !Array.isArray(window.MF_EVENTS_DATA.EVENTS)) return;
  if (window.MF_EVENTS_DATA.EVENTS.some(e => e.id === "ev_2026_11_pre")) return;

  window.MF_EVENTS_DATA.EVENTS.unshift({
    id: "ev_2026_11_pre",
    monthLabel: "十一月・特別前線演習",
    icon: "❄️",
    title: "白銀前夜祭〜星降る冬への前哨戦〜",
    subtitle: "冬の到来に備える前線基地の特別演習と補給作戦",
    start: "2026-11-20",
    end: "2026-11-30",
    currencyName: "前夜祭エンブレム",
    currencyIcon: "❄️",
    bannerBg: "linear-gradient(135deg, #162a4a, #2f4f7f, #186a5b)",
    bonusChars: [
      { id: "mikoto", bonus: 50 },
      { id: "valeria", bonus: 25 },
      { id: "aoi", bonus: 25 },
      { id: "lunaria", bonus: 25 }
    ],
    phases: [
      { num: 1, unlockDate: "2026-11-20", label: "前哨戦（解放済）", newCards: [] },
      { num: 2, unlockDate: "2026-11-25", label: "本演習（解放済）", newCards: [] },
      { num: 3, unlockDate: "2026-11-28", label: "総力戦（解放済）", newCards: [] }
    ],
    stories: [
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
    quests: [
      { id: "e11_q1", phase: 1, title: "【初級】白銀の雪狼・偵察演習",   enCost: 15, enemyId: "wolf_pack",       hpMult: 1.0,  atkMult: 1.0,  recPower: 400,  medals: 45 },
      { id: "e11_q2", phase: 2, title: "【上級】結晶重装甲虫・迎撃演習", enCost: 22, enemyId: "crystal_beetle",  hpMult: 1.35, atkMult: 1.25, recPower: 950,  medals: 90 },
      { id: "e11_q3", phase: 3, title: "【極限】蒼氷マンモス・総力演習", enCost: 28, enemyId: "glacial_mammoth", hpMult: 1.15, atkMult: 1.05, recPower: 1850, medals: 170 }
    ],
    shop: [
      { id: "e11_sh1", phase: 1, kind: "tickets", qty: 5,  name: "🎟️ 戦術パック券 ×5",       price: 90,  stock: 4 },
      { id: "e11_sh2", phase: 1, kind: "gift",    qty: 5,  name: "💐 アーク花のブーケ ×5",   price: 90,  stock: 4 },
      { id: "e11_sh3", phase: 2, kind: "cores",   qty: 12, name: "💠 元素コア ×12",           price: 110, stock: 4 },
      { id: "e11_sh4", phase: 2, kind: "books",   qty: 50, name: "📘 作戦記録 ×50",           price: 85,  stock: 4 },
      { id: "e11_sh5", phase: 3, kind: "title",   titleName: "白銀前夜祭の覇者", name: "🏅 限定称号『白銀前夜祭の覇者』", price: 150, stock: 1 }
    ]
  });
}

function syncEventUnlockedCards() {
  ensurePreLaunchEventData();
  if (!window.MF_CARDS?.TACTIC_CARDS || !window.MF_EVENTS_DATA?.SEASONAL_CARDS) return;
  const today = getEventTodayStr();
  window.MF_EVENTS_DATA.SEASONAL_CARDS.forEach(c => {
    if (today >= c.releaseDate) {
      window.MF_CARDS.TACTIC_CARDS[c.id] = { ...c };
    }
  });
}

function getCurrentActiveEvent() {
  ensurePreLaunchEventData();
  const today = getEventTodayStr();
  const list = window.MF_EVENTS_DATA?.EVENTS || [];
  return list.find(ev => today >= ev.start && today <= ev.end) || null;
}

function getNextUpcomingEvent() {
  ensurePreLaunchEventData();
  const today = getEventTodayStr();
  const list = (window.MF_EVENTS_DATA?.EVENTS || []).filter(ev => ev.start > today);
  return list[0] || null;
}

function getCurrentEventPhase(ev) {
  if (!ev) return 0;
  const today = getEventTodayStr();
  let p = 0;
  ev.phases.forEach(ph => { if (today >= ph.unlockDate) p = Math.max(p, ph.num); });
  return p;
}

function ensureEventSave(evId) {
  state.eventProgress = state.eventProgress || {};
  if (!state.eventProgress[evId]) {
    state.eventProgress[evId] = {
      medals: 0,
      points: 0,
      questWins: 0,
      clearedStories: [],
      clearedEx: [],
      claimedPtMilestones: [],
      claimedRepeatCount: 0,
      claimedMissions: [],
      boughtCounts: {}
    };
  }
  const p = state.eventProgress[evId];
  if (typeof p.points !== "number") p.points = p.medals || 0;
  if (typeof p.questWins !== "number") p.questWins = 0;
  if (typeof p.claimedRepeatCount !== "number") p.claimedRepeatCount = 0;
  if (!Array.isArray(p.clearedEx)) p.clearedEx = [];
  if (!Array.isArray(p.claimedPtMilestones)) p.claimedPtMilestones = [];
  if (!Array.isArray(p.claimedMissions)) p.claimedMissions = [];
  if (!p.boughtCounts) p.boughtCounts = {};
  return p;
}

// ---------- ⚡ 作戦適性隊員（編成すると回収効率アップ） ----------
function getEventBonusChars(ev) {
  if (!ev) return [];
  if (Array.isArray(ev.bonusChars) && ev.bonusChars.length > 0) return ev.bonusChars;

  const ym = String(ev.start || "").slice(0, 7);
  const schedules = (window.MF_EVENTS_DATA?.GACHA_SCHEDULES || []).filter(g => String(g.start || "").startsWith(ym));
  const out = [];
  const added = new Set();

  schedules.forEach(g => {
    if (g.featuredSsr && !added.has(g.featuredSsr)) {
      out.push({ id: g.featuredSsr, bonus: g.isRerun ? 30 : 50 });
      added.add(g.featuredSsr);
    }
  });
  ["aoi", "lunaria", "kaede"].forEach(id => {
    if (out.length < 4 && !added.has(id)) {
      out.push({ id, bonus: 20 });
      added.add(id);
    }
  });
  return out;
}

function calcEventPartyBonusPct(ev) {
  const party = new Set(state?.party || []);
  const list = getEventBonusChars(ev);
  let total = 0;
  list.forEach(b => {
    if (party.has(b.id)) total += b.bonus;
  });
  return Math.min(125, total);
}

// ---------- 🏆 累計功績Pt報酬（5,000Pt以降：石は10回まで💎+30、以降は🪙+20,000＆💠コア+2） ----------
const EV_REPEAT_START_PT = 5000;
const EV_REPEAT_STEP_PT  = 1000;
const EV_REPEAT_GEM_CAP  = 10; // 継続ボーナスの石付与は最大10回（計💎300）まで

function getEventPtMilestones(ev) {
  const icon = ev?.icon || "🎪";
  const prefix = String(ev?.title || "特別作戦").slice(0, 6);
  return [
    { pt: 150,  icon: "💎", label: "結晶石 ×150",          kind: "gems",     qty: 150 },
    { pt: 350,  icon: "🎟️", label: "戦術パック券 ×3",      kind: "tickets",  qty: 3 },
    { pt: 600,  icon: "🪙", label: "クレジット ×40,000",   kind: "credits",  qty: 40000 },
    { pt: 900,  icon: "💐", label: "アーク花のブーケ ×5",  kind: "gift",     qty: 5 },
    { pt: 1250, icon: "💎", label: "結晶石 ×250",          kind: "gems",     qty: 250 },
    { pt: 1650, icon: "💠", label: "元素コア ×10",         kind: "cores",    qty: 10 },
    { pt: 2100, icon: "🎟️", label: "戦術パック券 ×5",      kind: "tickets",  qty: 5 },
    { pt: 2600, icon: "📘", label: "作戦記録 ×80",         kind: "books",    qty: 80 },
    { pt: 3200, icon: "💎", label: "結晶石 ×400",          kind: "gems",     qty: 400 },
    { pt: 3800, icon: "💐", label: "アーク花のブーケ ×10", kind: "gift",     qty: 10 },
    { pt: 4400, icon: "💎", label: "結晶石 ×500",          kind: "gems",     qty: 500 },
    { pt: 5000, icon: "🌈", label: "虹の共鳴コア ×1 ＋ 限定称号", kind: "rainbow", qty: 1, titleName: `${icon}${prefix}・功績覇者` }
  ];
}

function getEventRepeatReadyCount(prog) {
  const totalEarned = prog.points >= EV_REPEAT_START_PT + EV_REPEAT_STEP_PT
    ? Math.floor((prog.points - EV_REPEAT_START_PT) / EV_REPEAT_STEP_PT)
    : 0;
  return Math.max(0, totalEarned - (prog.claimedRepeatCount || 0));
}

function calcRepeatBatchReward(prevClaimed, count) {
  let gems = 0, credits = 0, cores = 0;
  for (let i = 1; i <= count; i++) {
    const idx = prevClaimed + i;
    if (idx <= EV_REPEAT_GEM_CAP) {
      gems += 30;
      credits += 15000;
    } else {
      credits += 20000;
      cores += 2;
    }
  }
  return { gems, credits, cores };
}

function getNextPtGoalInfo(ev, prog) {
  const milestones = getEventPtMilestones(ev);
  const nextM = milestones.find(m => prog.points < m.pt);
  if (nextM) {
    const prevPt = milestones.filter(m => m.pt < nextM.pt).slice(-1)[0]?.pt || 0;
    const span = Math.max(1, nextM.pt - prevPt);
    const pct = Math.min(100, Math.round(((prog.points - prevPt) / span) * 100));
    return { nextTarget: nextM.pt, remain: nextM.pt - prog.points, pct, label: `${nextM.icon} ${nextM.label}` };
  }
  const doneLoops = Math.floor((prog.points - EV_REPEAT_START_PT) / EV_REPEAT_STEP_PT);
  const nextTarget = EV_REPEAT_START_PT + (doneLoops + 1) * EV_REPEAT_STEP_PT;
  const curInLoop = (prog.points - EV_REPEAT_START_PT) % EV_REPEAT_STEP_PT;
  const nextLoopNum = doneLoops + 1;
  const label = nextLoopNum <= EV_REPEAT_GEM_CAP
    ? `🎁 継続功績ボーナス（💎+30 / 🪙+15,000）`
    : `🎁 継続功績ボーナス（🪙+20,000 / 💠コア+2）`;
  return {
    nextTarget,
    remain: nextTarget - prog.points,
    pct: Math.min(100, Math.round((curInLoop / EV_REPEAT_STEP_PT) * 100)),
    label
  };
}

// ---------- 📋 特別作戦任務（合計 💎900） ----------
function getEventMissions(ev, prog) {
  const totalStories = (ev.stories || []).length;
  return [
    { id: "m_st1",   title: "作戦物語を1話読む",        cur: prog.clearedStories.length, max: 1,            rewardText: `💎+60 / ${ev.currencyIcon}+60`,  gems: 60,  medals: 60, pts: 120 },
    { id: "m_q3",    title: "霧獣討伐を3回クリア",      cur: prog.questWins,             max: 3,            rewardText: `🎟️+2 / ${ev.currencyIcon}+80`,  tickets: 2, medals: 80, pts: 180 },
    { id: "m_q10",   title: "霧獣討伐を10回クリア",     cur: prog.questWins,             max: 10,           rewardText: `💎+120 / 💐+4`,                 gems: 120, gift: 4,     pts: 350 },
    { id: "m_stall", title: "作戦物語をすべて読了する", cur: prog.clearedStories.length, max: totalStories, rewardText: `💎+180 / 🎟️+3`,                gems: 180, tickets: 3,  pts: 400 },
    { id: "m_ex1",   title: "高難度EX討伐を1つ突破",    cur: prog.clearedEx.length,      max: 1,            rewardText: `💎+180 / 💠+8`,                 gems: 180, cores: 8,    pts: 450 },
    { id: "m_ex3",   title: "高難度EX討伐を全3種制覇",  cur: prog.clearedEx.length,      max: 3,            rewardText: `💎+360 / 🎟️+5`,                gems: 360, tickets: 5,  pts: 800 }
  ];
}

// ---------- 💀 高難度EX討伐（3段階・EN消費0） ----------
function getEventExChallenges(ev) {
  const bossPool = {
    ev_2026_11_pre: ["radiant_behemoth", "radiant_mammoth", "spire_seraph"],
    ev_2026_12:     ["radiant_behemoth", "radiant_mammoth", "spire_seraph"],
    ev_2027_01:     ["radiant_wyvern",   "radiant_salamander", "radiant_zero"],
    ev_2027_02:     ["radiant_salamander", "radiant_kraken", "radiant_zero"]
  }[ev.id] || ["radiant_behemoth", "radiant_mammoth", "spire_seraph"];

  return [
    {
      id: `${ev.id}_ex1`, phase: 1, rank: "EX-I", title: "【EX-I】精鋭融光・強襲戦",
      enemyId: bossPool[0], hpMult: 1.35, atkMult: 1.15, recPower: 2200,
      note: "強固な体勢を誇る融光種。元素の連携を重ねて一気に崩せ。",
      reward: { gems: 200, medals: 220, pts: 350, cores: 6 }
    },
    {
      id: `${ev.id}_ex2`, phase: 2, rank: "EX-II", title: "【EX-II】極限災厄・猛攻戦",
      enemyId: bossPool[1], hpMult: 1.65, atkMult: 1.32, recPower: 3400,
      note: "苛烈な大技を繰り出す強敵。的確な防御と部位破壊が勝利の鍵。",
      reward: { gems: 300, medals: 360, pts: 550, tickets: 4 }
    },
    {
      id: `${ev.id}_ex3`, phase: 3, rank: "EX-FINAL", title: "【EX-FINAL】終焉級・超決戦",
      enemyId: bossPool[2], hpMult: 2.0, atkMult: 1.48, recPower: 5000,
      note: "極限の脅威が待ち受ける最終試練。小隊の総力を挙げて挑め。",
      reward: { gems: 500, medals: 550, pts: 900, cores: 15, titleName: `💀${String(ev.title).slice(0, 6)}・極限突破` }
    }
  ];
}

// ---------- 🎁 特別補給所（目玉限定・育成支援・無制限交換） ----------
function getEnhancedEventShop(ev) {
  const base = (ev.shop || []).map(it => ({ ...it, cat: (it.kind === "card" || it.kind === "title") ? "featured" : "growth" }));
  const extras = [
    { id: `${ev.id}_ex_rcore`,   phase: 3, cat: "featured",  kind: "rainbow", qty: 1,     name: "🌈 虹の共鳴コア ×1（特選目玉）",  price: 650, stock: 1 },
    { id: "ev_shared_bouquet",   phase: 1, cat: "growth",    kind: "gift",    qty: 5,     name: "💐 アーク花のブーケ ×5",           price: 110, stock: 4 },
    { id: `${ev.id}_ex_credits`, phase: 1, cat: "unlimited", kind: "credits", qty: 15000, name: "🪙 クレジット ×15,000（無制限）",  price: 50,  stock: 9999 },
    { id: `${ev.id}_ex_ore`,     phase: 1, cat: "unlimited", kind: "ore",     qty: 12,    name: "⛏️ アーク結晶鉱 ×12（無制限）",    price: 45,  stock: 9999 }
  ];
  const hasGift = base.some(b => b.kind === "gift");
  const filteredExtras = extras
    .filter(e => !(e.kind === "gift" && hasGift))
    .map(e => e.id === "ev_shared_bouquet" ? { ...e, id: `${ev.id}_ex_bouquet` } : e);
  return [...base, ...filteredExtras];
}

function getEventUnclaimedCount(ev) {
  if (!ev) return 0;
  const prog = ensureEventSave(ev.id);
  const ptReady = getEventPtMilestones(ev).filter(m => prog.points >= m.pt && !prog.claimedPtMilestones.includes(m.pt)).length;
  const repReady = getEventRepeatReadyCount(prog);
  const msReady = getEventMissions(ev, prog).filter(m => m.cur >= m.max && !prog.claimedMissions.includes(m.id)).length;
  return ptReady + repReady + msReady;
}

// ---------- 🏠 メイン（ホーム）画面の視認性強化バナー ----------
function renderHomeEventBanner() {
  const box = document.getElementById("home-event-banner");
  if (!box) return;
  const active = getCurrentActiveEvent();
  if (active) {
    const phase = getCurrentEventPhase(active);
    const prog = ensureEventSave(active.id);
    const bonusPct = calcEventPartyBonusPct(active);
    const unclaimed = getEventUnclaimedCount(active);
    const remainDays = getDaysUntil(active.end);
    const nextGoal = getNextPtGoalInfo(active, prog);

    box.style.display = "block";
    box.innerHTML = `
      <div class="event-home-banner" style="background:${active.bannerBg}; border:2px solid #ffd13b; border-radius:13px; padding:10px 12px; cursor:pointer; box-shadow:0 5px 18px rgba(0,0,0,0.32); position:relative;" onclick="switchView('event')">
        <div class="top-row" style="gap:6px; margin-bottom:4px;">
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            <span class="tag" style="background:#ffd13b; color:#121318; font-weight:900;">🎪 開催中・第${phase}弾</span>
            ${unclaimed > 0 ? `<span class="tag" style="background:#ff4d5a; color:#fff; font-weight:900;">🎁 報酬受取可(${unclaimed})</span>` : ""}
          </div>
          <span style="font-size:10px; color:#fff; font-weight:900; background:rgba(0,0,0,0.35); padding:2px 7px; border-radius:999px;">残り${remainDays}日</span>
        </div>

        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <div style="flex:1; min-width:0;">
            <strong style="font-size:14px; color:#fff; display:block; text-shadow:0 1px 4px rgba(0,0,0,0.45); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              ${active.icon} ${escapeHtml(active.title)}
            </strong>
            <div style="display:flex; gap:8px; flex-wrap:wrap; font-size:10.5px; color:#eef2ff; margin-top:3px; font-weight:800;">
              <span>🏆 功績 <strong>${prog.points.toLocaleString()}Pt</strong></span>
              <span>${active.currencyIcon} <strong>${prog.medals.toLocaleString()}個</strong></span>
              ${bonusPct > 0 ? `<span style="color:#ffd13b;">⚡適性+${bonusPct}%</span>` : ""}
            </div>
          </div>
          <div style="flex-shrink:0; background:#ffd13b; color:#121318; font-size:11px; font-weight:900; padding:7px 11px; border-radius:9px; box-shadow:0 2px 8px rgba(0,0,0,0.25);">
            特設会場へ ▶
          </div>
        </div>

        <div style="margin-top:6px;">
          <div class="gauge-bar" style="height:5px; background:rgba(0,0,0,0.38);">
            <div style="background:linear-gradient(90deg,#18e0a8,#ffd13b); width:${nextGoal.pct}%;"></div>
          </div>
          <div style="font-size:9.5px; color:rgba(255,255,255,0.88); margin-top:2px; display:flex; justify-content:space-between;">
            <span>次の功績報酬まであと <strong>${nextGoal.remain.toLocaleString()}Pt</strong></span>
            <span>${nextGoal.label}</span>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const next = getNextUpcomingEvent();
  if (next) {
    const days = getDaysUntil(next.start);
    box.style.display = "block";
    box.innerHTML = `
      <div class="event-home-banner" style="background:${next.bannerBg}; border:2px solid rgba(255,255,255,0.28); border-radius:13px; padding:10px 12px; cursor:pointer;" onclick="switchView('event')">
        <div class="top-row">
          <span class="tag" style="background:#00e5ff; color:#121318;">🔜 ${next.start.slice(5)} 開幕（あと${days}日）</span>
          <span style="font-size:10px; color:#fff; font-weight:900;">詳細を見る ▶</span>
        </div>
        <strong style="font-size:13.5px; color:#fff; display:block; margin-top:3px;">${next.icon} ${escapeHtml(next.title)}</strong>
        <div style="font-size:10px; color:#eef2ff;">限定物語・霧獣討伐・高難度EX・特別補給所が開催予定</div>
      </div>
    `;
    return;
  }
  box.style.display = "none";
}

// ---------- 🎪 特別作戦画面メイン描画 ----------
function renderEventView() {
  renderTopBar();
  syncEventUnlockedCards();
  const active = getCurrentActiveEvent();
  const novelBox = document.getElementById("ev-novel-panel");
  const mainBox = document.getElementById("ev-main-panel");

  if (activeEventNovel) {
    novelBox.style.display = "block";
    mainBox.style.display = "none";
    renderEventNovelScene();
    return;
  }
  novelBox.style.display = "none";
  mainBox.style.display = "block";

  if (!active) {
    const next = getNextUpcomingEvent();
    const list = (window.MF_EVENTS_DATA?.EVENTS || []).filter(e => e.id !== "ev_2026_11_pre");
    document.getElementById("ev-hero-card").innerHTML = next
      ? `<div style="background:${next.bannerBg}; color:#fff; padding:14px; border-radius:14px;">
           <span class="tag" style="background:#ffd13b; color:#121318;">🔜 ${next.start} 開幕（あと${getDaysUntil(next.start)}日）</span>
           <h3 style="margin:6px 0 4px; font-size:16px;">${next.icon} ${escapeHtml(next.title)}</h3>
           <div style="font-size:11.5px; opacity:0.92;">${escapeHtml(next.subtitle)}</div>
         </div>`
      : `<div style="padding:12px; text-align:center;">次期特別作戦の準備中です。</div>`;

    document.getElementById("ev-tabs-wrap").style.display = "none";
    document.getElementById("ev-body").innerHTML = `
      <div class="card" style="background:var(--surface-sub);">
        <strong style="font-size:13px; display:block; margin-bottom:6px;">📅 今後の特別作戦スケジュール</strong>
        ${list.map(ev => `
          <div style="background:var(--surface); border:1.5px solid var(--border); border-radius:10px; padding:9px; margin-bottom:6px;">
            <div class="top-row"><strong style="font-size:12px;">${ev.icon} ${escapeHtml(ev.title)}</strong><span class="tag">${ev.start.slice(5)}〜</span></div>
            <div style="font-size:10.5px; color:var(--muted); margin-top:3px;">限定物語・霧獣討伐・高難度EX・功績報酬・特別補給所</div>
          </div>
        `).join("")}
      </div>
    `;
    return;
  }

  const phase = getCurrentEventPhase(active);
  const prog = ensureEventSave(active.id);
  const bonusChars = getEventBonusChars(active);
  const bonusPct = calcEventPartyBonusPct(active);
  const unclaimed = getEventUnclaimedCount(active);
  const partySet = new Set(state?.party || []);
  const remainDays = getDaysUntil(active.end);
  const nextGoal = getNextPtGoalInfo(active, prog);

  const phaseChips = active.phases.map(ph => {
    const open = phase >= ph.num;
    return `<span class="tag" style="${open ? "background:#18b88a; color:#fff;" : "background:rgba(0,0,0,0.35); color:#ccc;"}">${open ? "✓" : "🔒"} ${ph.label}</span>`;
  }).join("");

  const bonusChipsHtml = bonusChars.map(b => {
    const ch = typeof getCharProfile === "function" ? getCharProfile(b.id) : { name: b.id, emoji: "👤" };
    const activeInParty = partySet.has(b.id);
    return `
      <span style="display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:999px; font-size:10px; font-weight:900; background:${activeInParty ? "#ffd13b" : "rgba(0,0,0,0.38)"}; color:${activeInParty ? "#111" : "#e8eeff"}; border:1px solid ${activeInParty ? "#fff" : "rgba(255,255,255,0.22)"};">
        ${ch.emoji || "👤"} ${escapeHtml(ch.name)} +${b.bonus}%${activeInParty ? "✓" : ""}
      </span>
    `;
  }).join("");

  document.getElementById("ev-hero-card").innerHTML = `
    <div style="background:${active.bannerBg}; color:#fff; padding:13px; border-radius:14px; border:2px solid rgba(255,209,59,0.55); box-shadow:0 6px 20px rgba(0,0,0,0.32);">
      <div class="top-row" style="gap:6px; flex-wrap:wrap;">
        <span class="tag" style="background:#ffd13b; color:#121318;">${active.monthLabel}</span>
        <span style="font-size:10.5px; font-weight:900; background:rgba(0,0,0,0.35); padding:2px 8px; border-radius:999px;">
          ⏳ 残り${remainDays}日（〜${active.end.slice(5)}）
        </span>
      </div>
      <h3 style="margin:6px 0 3px; font-size:16.5px; text-shadow:0 2px 6px rgba(0,0,0,0.45);">${active.icon} ${escapeHtml(active.title)}</h3>
      <div style="font-size:11px; opacity:0.92; margin-bottom:8px;">${escapeHtml(active.subtitle)}</div>

      <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px; margin-bottom:8px; text-align:center;">
        <div style="background:rgba(0,0,0,0.34); border-radius:9px; padding:5px 4px;">
          <div style="font-size:9px; opacity:0.85;">${escapeHtml(active.currencyName)}</div>
          <strong style="font-size:13px; color:#ffd13b;">${active.currencyIcon} ${prog.medals.toLocaleString()}</strong>
        </div>
        <div style="background:rgba(0,0,0,0.34); border-radius:9px; padding:5px 4px;">
          <div style="font-size:9px; opacity:0.85;">🏆 累計功績Pt</div>
          <strong style="font-size:13px; color:#6fffe9;">${prog.points.toLocaleString()} Pt</strong>
        </div>
        <div style="background:rgba(0,0,0,0.34); border-radius:9px; padding:5px 4px;">
          <div style="font-size:9px; opacity:0.85;">⚡ 作戦適性ボーナス</div>
          <strong style="font-size:13px; color:${bonusPct > 0 ? "#ffd13b" : "#fff"};">+${bonusPct}%</strong>
        </div>
      </div>
      <div class="gauge-bar" style="height:6px; background:rgba(0,0,0,0.38); margin-bottom:3px;">
        <div style="background:linear-gradient(90deg,#18e0a8,#ffd13b); width:${nextGoal.pct}%;"></div>
      </div>
      <div style="font-size:9.5px; opacity:0.9; margin-bottom:7px; display:flex; justify-content:space-between;">
        <span>次の報酬（${nextGoal.nextTarget.toLocaleString()}Pt）まであと <strong>${nextGoal.remain.toLocaleString()}Pt</strong></span>
        <span>${nextGoal.label}</span>
      </div>

      <div style="font-size:10px; font-weight:800; margin-bottom:4px;">⚡ 作戦適性隊員（編成で回収効率アップ）：</div>
      <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:7px;">${bonusChipsHtml}</div>
      <div style="display:flex; gap:4px; flex-wrap:wrap;">${phaseChips}</div>
    </div>
  `;

  const tabsWrap = document.getElementById("ev-tabs-wrap");
  tabsWrap.style.display = "grid";
  tabsWrap.style.gridTemplateColumns = "repeat(5, 1fr)";
  tabsWrap.style.gap = "5px";
  const tabDefs = [
    { id: "story",   label: "📖 物語" },
    { id: "quest",   label: "⚔️ 討伐" },
    { id: "ex",      label: "💀 EX討伐" },
    { id: "rewards", label: `🏆 功績${unclaimed > 0 ? `(${unclaimed})` : ""}` },
    { id: "shop",    label: "🎁 補給所" }
  ];
  tabsWrap.innerHTML = tabDefs.map(t => `
    <button class="select-chip ${currentEventSubTab === t.id ? "selected" : ""}" style="padding:7px 2px; font-size:10.5px;" onclick="currentEventSubTab='${t.id}'; playSfx('tap'); renderEventView();">
      ${t.label}
    </button>
  `).join("");

  if (currentEventSubTab === "story") renderEventStoryList(active, phase, prog);
  else if (currentEventSubTab === "quest") renderEventQuestList(active, phase, bonusPct);
  else if (currentEventSubTab === "ex") renderEventExList(active, phase, prog);
  else if (currentEventSubTab === "rewards") renderEventRewardsAndMissions(active, prog);
  else renderEventShopList(active, phase, prog);
}

// ---------- 📖 1. 作戦物語 ----------
function renderEventStoryList(ev, phase, prog) {
  const doneCnt = prog.clearedStories.length;
  const totalCnt = ev.stories.length;
  document.getElementById("ev-body").innerHTML = `
    <div class="card" style="padding:9px; margin-bottom:8px; background:var(--surface-sub); font-size:11px;">
      📖 物語読了：<strong>${doneCnt} / ${totalCnt}話</strong>（初回読了で💎結晶石・${escapeHtml(ev.currencyName)}・🏆功績Ptを獲得）
    </div>
    ${ev.stories.map(st => {
      const locked = st.phase > phase;
      const done = prog.clearedStories.includes(st.id);
      const unlockDate = ev.phases.find(p => p.num === st.phase)?.unlockDate || "";
      return `
        <div class="card" style="padding:10px; margin-bottom:7px; opacity:${locked ? 0.55 : 1}; border-color:${done ? "rgba(24,184,138,0.45)" : "var(--border)"};">
          <div class="top-row">
            <strong style="font-size:12.5px;">📖 ${escapeHtml(st.title)}</strong>
            <span class="tag" style="${done ? "background:#18b88a; color:#fff;" : ""}">${done ? "✓読了済" : (locked ? `🔒${unlockDate.slice(5)}〜` : `第${st.phase}弾`)}</span>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;">
            <span style="font-size:10.5px; font-weight:900; color:var(--accent);">初回：💎+${st.rewardGems} / ${ev.currencyIcon}+${st.rewardMedals} / 🏆+${st.rewardMedals * 2}Pt</span>
            <button class="btn-xs ${locked ? "" : "btn-primary"}" ${locked ? "disabled" : ""} onclick="openEventStory('${st.id}')">${done ? "回想" : "読む ▶"}</button>
          </div>
        </div>
      `;
    }).join("")}
  `;
}

// ---------- ⚔️ 2. 霧獣討伐 ----------
function renderEventQuestList(ev, phase, bonusPct) {
  const mult = 1 + bonusPct / 100;
  document.getElementById("ev-body").innerHTML = `
    <div class="card" style="padding:9px; margin-bottom:8px; background:var(--surface-sub); font-size:11px;">
      ⚡ 現在の小隊適性ボーナス：<strong>+${bonusPct}%</strong>（適性隊員を小隊に加えると獲得量が増加します）
    </div>
    ${ev.quests.map(q => {
      const locked = q.phase > phase;
      const unlockDate = ev.phases.find(p => p.num === q.phase)?.unlockDate || "";
      const enObj = (window.MF_DATA.ENEMIES || []).find(e => e.id === q.enemyId);
      const thumb = enObj && window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(enObj, "thumb") : "";
      const effMedals = Math.round(q.medals * mult);
      const effPts = Math.round(q.medals * 2 * mult);
      return `
        <div class="card" style="padding:10px; margin-bottom:8px; opacity:${locked ? 0.55 : 1};">
          <div style="display:flex; gap:9px; align-items:center;">
            ${thumb}
            <div style="flex:1;">
              <div class="top-row"><strong style="font-size:12.5px;">${escapeHtml(q.title)}</strong><span class="rank-pill">⚡EN ${q.enCost}</span></div>
              <div style="font-size:10.5px; color:var(--muted); margin-top:2px;">
                推奨戦力 ${q.recPower} ｜ ${locked ? `🔒 ${unlockDate.slice(5)} 解放` : `獲得：${ev.currencyIcon}×${effMedals} / 🏆+${effPts}Pt${bonusPct > 0 ? ` (適性+${bonusPct}%)` : ""}`}
              </div>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:6px;">
            <button class="btn-xs ${locked ? "" : "btn-accent2"}" ${locked ? "disabled" : ""} onclick="startEventQuest('${q.id}')">⚔️ 討伐へ出撃</button>
          </div>
        </div>
      `;
    }).join("")}
  `;
}

// ---------- 💀 3. 高難度EX討伐 ----------
function renderEventExList(ev, phase, prog) {
  const list = getEventExChallenges(ev);
  const teamPower = (state.party || []).reduce((s, id) => s + (typeof calcCharPower === "function" ? calcCharPower(id) : 0), 0);

  document.getElementById("ev-body").innerHTML = `
    <div class="card" style="padding:9px; margin-bottom:8px; background:linear-gradient(135deg, rgba(255,77,90,0.16), rgba(139,70,232,0.16)); border-color:#ff4d5a; font-size:11px;">
      💀 <strong>高難度EX討伐（EN消費なし）</strong><br>
      強大な霧獣に挑む腕試し作戦。初回撃破で結晶石・交換物資・功績Pt・クレスト・限定称号を獲得できます（現在小隊戦力：${teamPower.toLocaleString()}）。
    </div>
    ${list.map(ex => {
      const locked = ex.phase > phase;
      const cleared = prog.clearedEx.includes(ex.id);
      const unlockDate = ev.phases.find(p => p.num === ex.phase)?.unlockDate || "";
      const enObj = (window.MF_DATA.ENEMIES || []).find(e => e.id === ex.enemyId);
      const thumb = enObj && window.MF_SPRITES.enemyHTML ? window.MF_SPRITES.enemyHTML(enObj, "thumb") : "";
      const rwParts = [`💎+${ex.reward.gems}`, `${ev.currencyIcon}+${ex.reward.medals}`, `🏆+${ex.reward.pts}Pt`];
      if (ex.reward.cores) rwParts.push(`💠+${ex.reward.cores}`);
      if (ex.reward.tickets) rwParts.push(`🎟️+${ex.reward.tickets}`);
      if (ex.reward.crests) rwParts.push(`💠クレスト+${ex.reward.crests}`);
      if (ex.reward.titleName) rwParts.push(`🏅極称号`);

      return `
        <div class="card" style="padding:10px; margin-bottom:8px; border-color:${cleared ? "#18b88a" : "#ff4d79"}; opacity:${locked ? 0.55 : 1};">
          <div style="display:flex; gap:10px; align-items:center;">
            ${thumb}
            <div style="flex:1;">
              <div class="top-row">
                <strong style="font-size:12.5px;">${escapeHtml(ex.title)}</strong>
                <span class="tag" style="${cleared ? "background:#18b88a; color:#fff;" : "background:#ff4d5a; color:#fff;"}">${cleared ? "✓制覇済" : ex.rank}</span>
              </div>
              <div style="font-size:10px; color:var(--muted); margin:2px 0;">推奨戦力 ${ex.recPower.toLocaleString()} ｜ ${escapeHtml(ex.note)}</div>
              <div style="font-size:10.5px; font-weight:900; color:var(--accent);">初回撃破：${rwParts.join(" / ")}</div>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; margin-top:6px;">
            <button class="btn-xs ${locked ? "" : "btn-accent2"}" ${locked ? "disabled" : ""} onclick="startEventExBattle('${ex.id}')">
              ${locked ? `🔒 ${unlockDate.slice(5)} 解放` : (cleared ? "🔥 再挑戦する（EN 0）" : "💀 EX決戦へ挑む（EN 0）")}
            </button>
          </div>
        </div>
      `;
    }).join("")}
  `;
}

// ---------- 🏆 4. 累計功績Pt報酬（継続ループ付き）＆ 特別任務 ----------
function renderEventRewardsAndMissions(ev, prog) {
  const milestones = getEventPtMilestones(ev);
  const missions = getEventMissions(ev, prog);
  const readyCount = getEventUnclaimedCount(ev);
  const repReady = getEventRepeatReadyCount(prog);
  const claimedRep = prog.claimedRepeatCount || 0;
  const nextRepPt = EV_REPEAT_START_PT + (claimedRep + repReady + 1) * EV_REPEAT_STEP_PT;
  const gemLeft = Math.max(0, EV_REPEAT_GEM_CAP - claimedRep);

  document.getElementById("ev-body").innerHTML = `
    <div class="card" style="padding:10px; margin-bottom:9px;">
      <div class="top-row" style="margin-bottom:7px;">
        <strong style="font-size:13px;">🏆 累計功績Pt報酬（現在 ${prog.points.toLocaleString()} Pt・上限なし）</strong>
        <button class="btn-xs ${readyCount > 0 ? "btn-accent2" : ""}" ${readyCount > 0 ? "" : "disabled"} onclick="claimAllEventRewards()">
          ✨ 一括受取（${readyCount}）
        </button>
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(150px, 1fr)); gap:6px;">
        ${milestones.map(m => {
          const done = prog.claimedPtMilestones.includes(m.pt);
          const ready = !done && prog.points >= m.pt;
          return `
            <div style="background:var(--surface-sub); border:1.5px solid ${ready ? "#ffd13b" : (done ? "#18b88a" : "var(--border)")}; border-radius:10px; padding:7px 8px; opacity:${done ? 0.65 : 1};">
              <div class="top-row" style="font-size:10px; margin-bottom:3px;">
                <strong>${m.pt.toLocaleString()}Pt</strong>
                <span>${done ? "✓済" : (ready ? "✨受取可" : "🔒")}</span>
              </div>
              <div style="font-size:11px; font-weight:900; margin-bottom:5px;">${m.icon} ${escapeHtml(m.label)}</div>
              <button class="btn-xs ${ready ? "btn-primary" : ""}" style="width:100%;" ${ready ? "" : "disabled"} onclick="claimEventPtMilestone(${m.pt})">
                ${done ? "受取済" : (ready ? "受け取る" : `あと${(m.pt - prog.points).toLocaleString()}Pt`)}
              </button>
            </div>
          `;
        }).join("")}
      </div>

      <div style="margin-top:8px; background:linear-gradient(135deg, rgba(24,184,138,0.14), rgba(255,209,59,0.12)); border:1.5px solid ${repReady > 0 ? "#ffd13b" : "var(--border)"}; border-radius:10px; padding:9px 10px;">
        <div class="top-row" style="gap:8px;">
          <div>
            <strong style="font-size:12px;">♾️ 継続功績ボーナス（5,000Pt以降・1,000Ptごとに何度でも）</strong>
            <div style="font-size:10.5px; color:var(--muted); margin-top:2px;">
              ${gemLeft > 0
                ? `1〜${EV_REPEAT_GEM_CAP}回目：💎+30 ／ 🪙+15,000（石枠 残${gemLeft}回）｜11回目〜：🪙+20,000 ／ 💠コア+2`
                : `11回目以降：🪙クレジット+20,000 ／ 💠元素コア+2（石枠10回受取済）`}
              <br>受取済：${claimedRep}回 ／ 次回：${nextRepPt.toLocaleString()}Pt
            </div>
          </div>
          <button class="btn-xs ${repReady > 0 ? "btn-accent2" : ""}" ${repReady > 0 ? "" : "disabled"} onclick="claimEventRepeatRewards()">
            ${repReady > 0 ? `🎁 ${repReady}回分を受取` : "蓄積中"}
          </button>
        </div>
      </div>
    </div>

    <div class="card" style="padding:10px;">
      <strong style="font-size:13px; display:block; margin-bottom:7px;">📋 特別作戦任務</strong>
      ${missions.map(ms => {
        const claimed = prog.claimedMissions.includes(ms.id);
        const ready = !claimed && ms.cur >= ms.max;
        return `
          <div class="top-row" style="background:var(--surface-sub); border:1.5px solid ${ready ? "#ffd13b" : "var(--border)"}; border-radius:9px; padding:8px 9px; margin-bottom:6px; opacity:${claimed ? 0.6 : 1};">
            <div style="flex:1; min-width:0;">
              <strong style="font-size:11.5px;">${escapeHtml(ms.title)}（${Math.min(ms.cur, ms.max)}/${ms.max}）</strong>
              <div style="font-size:10px; color:var(--accent); font-weight:900;">報酬：${ms.rewardText} / 🏆+${ms.pts}Pt</div>
            </div>
            <button class="btn-xs ${ready ? "btn-accent2" : ""}" ${ready ? "" : "disabled"} onclick="claimEventMission('${ms.id}')">
              ${claimed ? "✓済" : (ready ? "受取" : "進行中")}
            </button>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

// ---------- 🎁 5. 特別補給所（交換所） ----------
function renderEventShopList(ev, phase, prog) {
  const allItems = getEnhancedEventShop(ev);
  const groups = [
    { cat: "featured",  title: "👑 特選限定品（限定戦術カード・虹コア・称号）" },
    { cat: "growth",    title: "📦 育成・スカウト支援物資" },
    { cat: "unlimited", title: "♻️ 無制限交換（余剰物資の交換用）" }
  ];

  document.getElementById("ev-body").innerHTML = groups.map(g => {
    const items = allItems.filter(it => it.cat === g.cat);
    if (items.length === 0) return "";
    return `
      <div class="card" style="padding:10px; margin-bottom:9px;">
        <strong style="font-size:12.5px; display:block; margin-bottom:7px;">${g.title}</strong>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:7px;">
          ${items.map(it => {
            const locked = it.phase > phase;
            const bought = prog.boughtCounts[it.id] || 0;
            const unlimited = it.stock >= 9999;
            const remain = unlimited ? 9999 : Math.max(0, it.stock - bought);
            const canBuy = !locked && remain > 0 && prog.medals >= it.price;
            const unlockDate = ev.phases.find(p => p.num === it.phase)?.unlockDate || "";
            return `
              <div style="background:var(--surface-sub); border:1.5px solid ${g.cat === "featured" ? "#ffd13b" : "var(--border)"}; border-radius:10px; padding:8px 9px; opacity:${locked || remain === 0 ? 0.52 : 1};">
                <div class="top-row" style="margin-bottom:4px;">
                  <strong style="font-size:11.5px;">${escapeHtml(it.name)}</strong>
                  <span class="tag">${locked ? `🔒${unlockDate.slice(5)}〜` : (unlimited ? "無制限" : `残 ${remain}/${it.stock}`)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:5px;">
                  <span style="font-size:11px; font-weight:900; color:var(--accent);">${ev.currencyIcon} ${it.price}個</span>
                  <div style="display:flex; gap:4px;">
                    ${it.kind === "card" ? `<button class="btn-xs" onclick="openTacticCardDetail('${it.cardId}')">詳細</button>` : ""}
                    <button class="btn-xs ${canBuy ? "btn-primary" : ""}" ${canBuy ? "" : "disabled"} onclick="buyEventShopItem('${it.id}')">${remain === 0 ? "交換済" : "交換する"}</button>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }).join("");
}

// ---------- 報酬付与・出撃・交換アクション ----------
function applyEventRewardGrant(obj) {
  if (!obj) return;
  if (obj.gems) state.gems = (state.gems || 0) + obj.gems;
  if (obj.credits) state.credits = (state.credits || 0) + obj.credits;
  if (obj.tickets) state.cardTickets = (state.cardTickets || 0) + obj.tickets;
  if (obj.books) state.expBooks = (state.expBooks || 0) + obj.books;
  if (obj.cores) state.cores = (state.cores || 0) + obj.cores;
  if (obj.crests) state.arcCrests = (state.arcCrests || 0) + obj.crests;
  if (obj.gift) state.bondGifts = (state.bondGifts || 0) + obj.gift;
  if (obj.rainbow) state.rainbowCores = (state.rainbowCores || 0) + obj.rainbow;
  if (obj.ore) {
    state.materials = state.materials || {};
    state.materials["アーク結晶鉱"] = (state.materials["アーク結晶鉱"] || 0) + obj.ore;
  }
  if (obj.titleName) {
    state.unlockedTitles = state.unlockedTitles || ["第7小隊・新任隊長"];
    if (!state.unlockedTitles.includes(obj.titleName)) state.unlockedTitles.push(obj.titleName);
  }
}

function claimEventPtMilestone(pt) {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const prog = ensureEventSave(ev.id);
  const m = getEventPtMilestones(ev).find(x => x.pt === pt);
  if (!m || prog.points < m.pt || prog.claimedPtMilestones.includes(m.pt)) return;

  prog.claimedPtMilestones.push(m.pt);
  const g = {};
  g[m.kind] = m.qty;
  if (m.titleName) g.titleName = m.titleName;
  applyEventRewardGrant(g);

  saveGame(); playSfx("gift");
  renderEventView();
  renderHomeEventBanner();
  showToast(`🏆 ${m.pt.toLocaleString()}Pt達成報酬：${m.icon} ${m.label} を獲得！`);
}

function claimEventRepeatRewards() {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const prog = ensureEventSave(ev.id);
  const cnt = getEventRepeatReadyCount(prog);
  if (cnt <= 0) return;

  const prev = prog.claimedRepeatCount || 0;
  const rw = calcRepeatBatchReward(prev, cnt);
  prog.claimedRepeatCount = prev + cnt;
  applyEventRewardGrant(rw);
  saveGame(); playSfx("gift");
  renderEventView();
  renderHomeEventBanner();

  const parts = [];
  if (rw.gems) parts.push(`💎+${rw.gems}`);
  if (rw.credits) parts.push(`🪙+${rw.credits.toLocaleString()}`);
  if (rw.cores) parts.push(`💠コア+${rw.cores}`);
  showToast(`♾️ 継続功績ボーナス ${cnt}回分を受取！${parts.join(" / ")}`);
}

function claimEventMission(missionId) {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const prog = ensureEventSave(ev.id);
  const ms = getEventMissions(ev, prog).find(x => x.id === missionId);
  if (!ms || ms.cur < ms.max || prog.claimedMissions.includes(ms.id)) return;

  prog.claimedMissions.push(ms.id);
  if (ms.medals) prog.medals += ms.medals;
  if (ms.pts) prog.points += ms.pts;
  applyEventRewardGrant(ms);

  saveGame(); playSfx("gift");
  renderEventView();
  renderHomeEventBanner();
  showToast(`📋 特別任務達成！${ms.rewardText} / 🏆+${ms.pts}Pt`);
}

function claimAllEventRewards() {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const prog = ensureEventSave(ev.id);
  let count = 0;

  getEventMissions(ev, prog).forEach(ms => {
    if (ms.cur >= ms.max && !prog.claimedMissions.includes(ms.id)) {
      prog.claimedMissions.push(ms.id);
      if (ms.medals) prog.medals += ms.medals;
      if (ms.pts) prog.points += ms.pts;
      applyEventRewardGrant(ms);
      count++;
    }
  });
  getEventPtMilestones(ev).forEach(m => {
    if (prog.points >= m.pt && !prog.claimedPtMilestones.includes(m.pt)) {
      prog.claimedPtMilestones.push(m.pt);
      const g = {};
      g[m.kind] = m.qty;
      if (m.titleName) g.titleName = m.titleName;
      applyEventRewardGrant(g);
      count++;
    }
  });
  const repCnt = getEventRepeatReadyCount(prog);
  if (repCnt > 0) {
    const prev = prog.claimedRepeatCount || 0;
    const rw = calcRepeatBatchReward(prev, repCnt);
    prog.claimedRepeatCount = prev + repCnt;
    applyEventRewardGrant(rw);
    count += repCnt;
  }

  if (count === 0) return;
  saveGame(); playSfx("win");
  renderEventView();
  renderHomeEventBanner();
  showToast(`✨ 功績報酬・任務をまとめて ${count}件 受取完了！`);
}

function startEventQuest(questId) {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const q = ev.quests.find(x => x.id === questId);
  if (!q || q.phase > getCurrentEventPhase(ev)) return;

  if (state.en < q.enCost) {
    const need = q.enCost - state.en;
    if ((state.reserveEn || 0) >= need) { state.reserveEn -= need; state.en += need; }
    else { showToast(`⚡ ENが足りません（必要 ${q.enCost}）`); return; }
  }
  state.en -= q.enCost;
  saveGame(); renderTopBar();

  const launch = () => {
    switchView("battle");
    startBattle(q.enemyId, {
      returnView: "event",
      hpMult: q.hpMult,
      atkMult: q.atkMult,
      questTitle: q.title,
      onWin: () => {
        const prog = ensureEventSave(ev.id);
        const bonusPct = calcEventPartyBonusPct(ev);
        const mult = 1 + bonusPct / 100;
        const gainedMedals = Math.round(q.medals * mult);
        const gainedPts = Math.round(q.medals * 2 * mult);
        prog.medals += gainedMedals;
        prog.points += gainedPts;
        prog.questWins = (prog.questWins || 0) + 1;
        saveGame();
        showToast(`${ev.currencyIcon}+${gainedMedals} / 🏆+${gainedPts}Pt 獲得！${bonusPct > 0 ? `（適性+${bonusPct}%）` : ""}`);
      }
    });
  };
  if (typeof showLoadingScreen === "function") showLoadingScreen(`${q.title} へ出撃中……`, launch, 560);
  else launch();
}

function startEventExBattle(exId) {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const ex = getEventExChallenges(ev).find(x => x.id === exId);
  if (!ex || ex.phase > getCurrentEventPhase(ev)) return;

  const launch = () => {
    switchView("battle");
    startBattle(ex.enemyId, {
      returnView: "event",
      hpMult: ex.hpMult,
      atkMult: ex.atkMult,
      questTitle: `${ex.title}【EX】`,
      onWin: () => {
        const prog = ensureEventSave(ev.id);
        if (!prog.clearedEx.includes(ex.id)) {
          prog.clearedEx.push(ex.id);
          prog.medals += ex.reward.medals || 0;
          prog.points += ex.reward.pts || 0;
          applyEventRewardGrant(ex.reward);
          saveGame();
          showToast(`💀 ${ex.rank} 初回制覇！！ 💎+${ex.reward.gems} / ${ev.currencyIcon}+${ex.reward.medals} / 🏆+${ex.reward.pts}Pt！`);
        } else {
          showToast(`💀 ${ex.rank} 再挑戦クリア！`);
        }
      }
    });
  };
  if (typeof showLoadingScreen === "function") showLoadingScreen(`${ex.title} へ突入中……`, launch, 620);
  else launch();
}

function buyEventShopItem(itemId) {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const it = getEnhancedEventShop(ev).find(x => x.id === itemId);
  const prog = ensureEventSave(ev.id);
  if (!it || it.phase > getCurrentEventPhase(ev)) return;
  if ((prog.boughtCounts[it.id] || 0) >= it.stock || prog.medals < it.price) return;

  prog.medals -= it.price;
  prog.boughtCounts[it.id] = (prog.boughtCounts[it.id] || 0) + 1;

  if (it.kind === "card") {
    state.ownedCards = state.ownedCards || {};
    state.cardCopies = state.cardCopies || {};
    if (!state.ownedCards[it.cardId]) state.ownedCards[it.cardId] = 1;
    const prevCopies = Number(state.cardCopies[it.cardId] || 0);
    state.cardCopies[it.cardId] = Math.min(3, prevCopies + 1);
  } else {
    const g = {};
    if (it.kind === "title") g.titleName = it.titleName;
    else g[it.kind] = it.qty;
    applyEventRewardGrant(g);
  }

  saveGame(); playSfx("gift");
  renderEventView();
  renderHomeEventBanner();
  showToast(`🎁 ${it.name} を交換しました！`);
}

function openEventStory(storyId) {
  const ev = getCurrentActiveEvent();
  if (!ev) return;
  const st = ev.stories.find(s => s.id === storyId);
  if (!st || st.phase > getCurrentEventPhase(ev)) return;
  activeEventNovel = { ev, st, idx: 0 };
  if (window.MF_AUDIO) window.MF_AUDIO.playBgm("story");
  playSfx("switch");
  renderEventView();
}

function renderEventNovelScene() {
  clearInterval(evTypeTimer);
  const { st, idx } = activeEventNovel;
  const sc = st.scenes[idx];
  const ch = getCharProfile(sc.speaker);

  document.getElementById("ev-novel-title").textContent = `${st.title}（${idx + 1}/${st.scenes.length}）`;
  const stage = document.getElementById("ev-novel-stage");
  stage.className = `novel-stage nbg-${sc.bg || "camp_dusk"}`;
  stage.innerHTML = window.MF_SPRITES.portraitHTML(ch, "contain");
  document.getElementById("ev-novel-speaker").textContent = ch.name;

  const textEl = document.getElementById("ev-novel-text");
  const spd = typeof getTextSpeedObj === "function" ? getTextSpeedObj() : { ms: 40 };
  evFullText = sc.text;
  if (spd.ms === 0) { textEl.textContent = evFullText; evIsTyping = false; return; }
  evIsTyping = true; textEl.textContent = "";
  let pos = 0;
  evTypeTimer = setInterval(() => {
    pos += 1; textEl.textContent = evFullText.slice(0, pos);
    if (pos >= evFullText.length) { clearInterval(evTypeTimer); evIsTyping = false; }
  }, spd.ms);
}

function advanceEventNovel() {
  if (!activeEventNovel) return;
  if (evIsTyping) { clearInterval(evTypeTimer); evIsTyping = false; document.getElementById("ev-novel-text").textContent = evFullText; return; }
  const { ev, st, idx } = activeEventNovel;
  if (idx < st.scenes.length - 1) { activeEventNovel.idx += 1; playSfx("tap"); renderEventNovelScene(); return; }

  activeEventNovel = null;
  const prog = ensureEventSave(ev.id);
  if (!prog.clearedStories.includes(st.id)) {
    prog.clearedStories.push(st.id);
    prog.medals += st.rewardMedals;
    prog.points += st.rewardMedals * 2;
    state.gems += st.rewardGems;
    saveGame(); playSfx("gift");
    showToast(`📖 物語読了！💎+${st.rewardGems} / ${ev.currencyIcon}+${st.rewardMedals} / 🏆+${st.rewardMedals * 2}Pt`);
  }
  if (window.MF_AUDIO) window.MF_AUDIO.playBgm("home");
  renderEventView();
}

function closeEventNovel() {
  clearInterval(evTypeTimer);
  activeEventNovel = null;
  if (window.MF_AUDIO) window.MF_AUDIO.playBgm("home");
  renderEventView();
}

window.claimEventPtMilestone = claimEventPtMilestone;
window.claimEventRepeatRewards = claimEventRepeatRewards;
window.claimEventMission = claimEventMission;
window.claimAllEventRewards = claimAllEventRewards;
window.startEventExBattle = startEventExBattle;

syncEventUnlockedCards();

// =========================================================
// 🎪 特別作戦（イベント）討伐＆高難度EX：新ステータス基準同期
// =========================================================
(function syncEventsToNewBenchmark() {
  function rescaleAllEventQuests() {
    const events = window.MF_EVENTS_DATA?.EVENTS;
    if (!Array.isArray(events)) return;
    events.forEach(ev => {
      if (!Array.isArray(ev.quests)) return;
      ev.quests.forEach((q, idx) => {
        if (q._v2Synced) return;
        const p = q.phase || (idx + 1);
        if (p === 1) {
          q.overrideLv = 12;
          q.recPower = 2200;
          q.hpMult = 0.90;
          q.atkMult = 0.85;
          q.huntTier = 0;
        } else if (p === 2) {
          q.overrideLv = 48;
          q.recPower = 12000;
          q.hpMult = 1.15;
          q.atkMult = 1.05;
          q.huntTier = 1;
        } else {
          q.overrideLv = 78;
          q.recPower = 28000;
          q.hpMult = 1.45;
          q.atkMult = 1.18;
          q.huntTier = 2;
        }
        q._v2Synced = true;
      });
    });
  }

  // 高難度EX討伐3段階を新ステータス基準へ更新（石合計 💎1,000）
  window.getEventExChallenges = function(ev) {
    const defaultBosses = {
      ev_2026_11_pre: ["radiant_behemoth", "radiant_mammoth", "spire_seraph"],
      ev_2026_12:     ["radiant_behemoth", "radiant_mammoth", "spire_seraph"],
      ev_2027_01:     ["radiant_wyvern",   "radiant_salamander", "radiant_zero"],
      ev_2027_02:     ["radiant_salamander", "radiant_kraken", "radiant_zero"]
    }[ev.id] || ["radiant_behemoth", "radiant_mammoth", "spire_seraph"];
    const bosses = (Array.isArray(ev.exBosses) && ev.exBosses.length >= 3) ? ev.exBosses : defaultBosses;

    return [
      {
        id: `${ev.id}_ex1`, phase: 1, rank: "EX-I", title: "【EX-I】精鋭融光・強襲戦",
        enemyId: bosses[0], overrideLv: 84, hpMult: 1.65, atkMult: 1.22, huntTier: 2, recPower: 32000,
        note: "強固な体勢を誇る融光種。元素の連携を重ねて一気に崩せ。",
        reward: { gems: 200, medals: 240, pts: 400, cores: 8 }
      },
      {
        id: `${ev.id}_ex2`, phase: 2, rank: "EX-II", title: "【EX-II】極限災厄・猛攻戦",
        enemyId: bosses[1], overrideLv: 93, hpMult: 2.15, atkMult: 1.32, huntTier: 3, recPower: 43000,
        note: "苛烈な大技を繰り出す強敵。的確な防御と部位破壊が勝利の鍵。",
        reward: { gems: 300, medals: 380, pts: 650, tickets: 5, crests: 15 }
      },
      {
        id: `${ev.id}_ex3`, phase: 3, rank: "EX-FINAL", title: "【EX-FINAL】終焉級・超決戦",
        enemyId: bosses[2], overrideLv: 100, hpMult: 2.60, atkMult: 1.40, huntTier: 4, recPower: 52000,
        note: "極限の脅威が待ち受ける最終試練。鍛え抜いた主力小隊の総力で挑め。",
        reward: { gems: 500, medals: 600, pts: 1100, cores: 20, crests: 30, titleName: `💀${String(ev.title).slice(0, 6)}・極限突破` }
      }
    ];
  };
  try { getEventExChallenges = window.getEventExChallenges; } catch (_) {}

  let pendingEvOpt = null;
  function installEventBattleHooks() {
    rescaleAllEventQuests();

    if (typeof window.renderEventView === "function" && !window.renderEventView._v2EvSynced) {
      const origRender = window.renderEventView;
      window.renderEventView = function() {
        rescaleAllEventQuests();
        return origRender.apply(this, arguments);
      };
      window.renderEventView._v2EvSynced = true;
      try { renderEventView = window.renderEventView; } catch (_) {}
    }

    if (typeof window.startEventQuest === "function" && !window.startEventQuest._v2EvHooked) {
      const origSq = window.startEventQuest;
      window.startEventQuest = function(questId) {
        rescaleAllEventQuests();
        const ev = typeof getCurrentActiveEvent === "function" ? getCurrentActiveEvent() : null;
        const q = ev?.quests?.find(x => x.id === questId);
        pendingEvOpt = q ? { overrideLv: q.overrideLv, hpMult: q.hpMult, atkMult: q.atkMult, huntTier: q.huntTier } : null;
        try { return origSq.apply(this, arguments); }
        finally { setTimeout(() => { pendingEvOpt = null; }, 2500); }
      };
      window.startEventQuest._v2EvHooked = true;
      try { startEventQuest = window.startEventQuest; } catch (_) {}
    }

    if (typeof window.startEventExBattle === "function" && !window.startEventExBattle._v2EvHooked) {
      const origEx = window.startEventExBattle;
      window.startEventExBattle = function(exId) {
        const ev = typeof getCurrentActiveEvent === "function" ? getCurrentActiveEvent() : null;
        const ex = ev ? window.getEventExChallenges(ev).find(x => x.id === exId) : null;
        pendingEvOpt = ex ? { overrideLv: ex.overrideLv, hpMult: ex.hpMult, atkMult: ex.atkMult, huntTier: ex.huntTier } : null;
        try { return origEx.apply(this, arguments); }
        finally { setTimeout(() => { pendingEvOpt = null; }, 2500); }
      };
      window.startEventExBattle._v2EvHooked = true;
      try { startEventExBattle = window.startEventExBattle; } catch (_) {}
    }

    if (typeof window.startBattle === "function" && !window.startBattle._v2EvBtlHooked) {
      const origBtl = window.startBattle;
      window.startBattle = function(enemyId, opts) {
        if (pendingEvOpt && opts?.returnView === "event") {
          const add = pendingEvOpt;
          pendingEvOpt = null;
          return origBtl.call(this, enemyId, { ...opts, ...add });
        }
        return origBtl.apply(this, arguments);
      };
      window.startBattle._v2EvBtlHooked = true;
      try { startBattle = window.startBattle; } catch (_) {}
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(installEventBattleHooks, 120));
  } else {
    setTimeout(installEventBattleHooks, 120);
  }
})();
