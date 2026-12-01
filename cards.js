window.MF_CARDS = window.MF_CARDS || {};

const BASE_FALLBACK_CARDS = {
  counter_stance: { id: "counter_stance", rarity: "R", name: "見切りカウンター", type: "guard", element: "arc", cost: 1, icon: "🪞", shield: 0.45, counterMult: 2.2, summary: "🛡️軽減＋🪞220%反撃", desc: "敵の攻撃を受け流し、受けた瞬間に攻撃力220%でカウンター反撃する。" },
  aegis_wall: { id: "aegis_wall", rarity: "R", name: "イージス防壁", type: "guard", element: "arc", cost: 1, icon: "🛡️", shield: 0.95, summary: "🛡️強固バリア展開", desc: "小隊全体に厚い結晶バリアを張る。ボスの大技を耐える基本防御札。" },
  shield_breaker: { id: "shield_breaker", rarity: "R", name: "アーマーブレイク", type: "break", element: "fire", cost: 1, icon: "🔨", power: 1.25, stagger: 36, guardBreakMult: 2.4, summary: "💥崩し / 装甲2.4倍", desc: "敵が『装甲硬化』または『チャージ中』なら威力2.4倍＆強制中断！" },
  shock_trap: { id: "shock_trap", rarity: "R", name: "電磁ショック罠", type: "break", element: "volt", cost: 2, icon: "⚡", power: 1.55, stagger: 48, guardBreakMult: 2.1, summary: "💥雷崩し / 大体勢削り", desc: "高圧電撃で体勢ゲージを大きく削る。水属性の直後なら感電も発動。" },
  element_boost: { id: "element_boost", rarity: "R", name: "元素オーバーロード", type: "buff", element: "fire", cost: 1, icon: "🔥", nextAtkMult: 1.65, summary: "🔥次撃 1.65倍", desc: "このターン次に発動する攻撃カードの威力を1.65倍に増幅する。" },
  tactical_draw: { id: "tactical_draw", rarity: "N", name: "戦術リロード", type: "buff", element: "wind", cost: 0, icon: "🃏", draw: 2, apGain: 1, summary: "🃏2枚ドロー / AP+1", desc: "コスト0で山札から2枚引き、APも+1回復する万能の潤滑油カード。" },
  weak_scan: { id: "weak_scan", rarity: "N", name: "弱点部位スキャン", type: "buff", element: "wind", cost: 1, icon: "🎯", shredTurns: 2, summary: "🎯2T防御DOWN", desc: "2ターン敵の防御力を下げ、破壊可能部位へのダメージを大幅に伸ばす。" },
  repair_kit: { id: "repair_kit", rarity: "N", name: "救急ナノミスト", type: "heal", element: "water", cost: 1, icon: "💚", healRatio: 0.28, summary: "💚HP28%回復", desc: "小隊HPを28%回復する携帯ナノマシン。長期戦の要。" },
  hydro_splash: { id: "hydro_splash", rarity: "N", name: "高圧ハイドロ弾", type: "attack", element: "water", cost: 1, icon: "💧", power: 1.15, stagger: 14, summary: "💧水115% / 反応起点", desc: "水属性を付着させる起点札。炎なら蒸発、氷なら凍結へ繋げられる。" },
  camp_ration: { id: "camp_ration", rarity: "N", name: "特製スタミナ飯", type: "heal", element: "fire", cost: 1, icon: "🍖", healRatio: 0.18, nextAtkMult: 1.35, summary: "💚18%回復＋次撃1.35倍", desc: "HPを回復しつつ次の攻撃威力も上げる一石二鳥のキャンプ飯カード。" },
  ember_jab: { id: "ember_jab", rarity: "N", name: "種火の連撃", type: "attack", element: "fire", cost: 0, icon: "🧨", power: 0.78, stagger: 10, exGain: 12, summary: "🔥0コス炎 / 反応起点", desc: "コスト0で炎属性を付着できる軽快な攻撃札。" },
  spark_jab: { id: "spark_jab", rarity: "N", name: "スタン・スパーク", type: "attack", element: "volt", cost: 0, icon: "⚡", power: 0.75, stagger: 12, exGain: 16, summary: "⚡0コス雷 / EX+16%", desc: "コスト0で出せる雷の牽制札。" },
  frost_shard: { id: "frost_shard", rarity: "N", name: "氷晶スロー", type: "attack", element: "ice", cost: 0, icon: "❄️", power: 0.75, stagger: 10, summary: "❄️0コス氷 / 凍結・融解起点", desc: "コスト0で氷属性を付着できる軽快な攻撃札。" },
  arc_bolt: { id: "arc_bolt", rarity: "N", name: "アーク・ボルト", type: "attack", element: "arc", cost: 0, icon: "✨", power: 0.72, shield: 0.3, stagger: 12, summary: "✨0コス煌＋🛡️小防壁", desc: "コスト0で攻撃と小バリアを同時展開。" }
};
// =========================================================
// ⚔️ 対人戦特化・戦術カード追加パック（UR2 / SSR4 / SR4 / R2）
// =========================================================
const PVP_TACTIC_CARDS = {
  // 🌈 UR（パック排出互換のため rarity:"SSR" + isUr:true + 【極】表記）
  pvp_ur_aegis_breaker: {
    id: "pvp_ur_aegis_breaker", rarity: "SSR", isUr: true,
    name: "【極】零式・絶対防壁粉砕", type: "break", element: "arc", cost: 1, icon: "💠",
    power: 1.55, stagger: 56, guardBreakMult: 3.2, exGain: 24,
    summary: "💥煌崩し3.2倍 / AP1防壁粉砕",
    desc: "対人戦の防壁環境をAP1で叩き割る極限ブレイカー。防壁粉砕による体勢崩しと3連チェインを同時に狙える。"
  },
  pvp_ur_chrono_tempo: {
    id: "pvp_ur_chrono_tempo", rarity: "SSR", isUr: true,
    name: "【極】クロノ・チェインシフト", type: "buff", element: "wind", cost: 0, icon: "⏳",
    apGain: 2, draw: 2, nextAtkMult: 1.48, exGain: 24,
    summary: "⚡0コス AP+2 / 次撃1.48倍 / 2ドロー",
    desc: "コスト0でAPを+2供給しつつ次の攻撃を1.48倍に強化。3連チェインと大技の同時展開を実現するテンポ最強札。"
  },

  // ✨ SSR
  pvp_ssr_freeze_lock: {
    id: "pvp_ssr_freeze_lock", rarity: "SSR",
    name: "絶対氷結・APロック", type: "attack", element: "ice", cost: 1, icon: "🧊",
    power: 1.50, stagger: 22, exGain: 20,
    summary: "❄️氷150% / 凍結で次Tの相手AP妨害",
    desc: "水属性の直後に出すことで凍結反応を起こし、対人相手の次ターンAP回復を削るコントロール札。"
  },
  pvp_ssr_mirror_aegis: {
    id: "pvp_ssr_mirror_aegis", rarity: "SSR",
    name: "迎撃ミラー・フォートレス", type: "guard", element: "arc", cost: 2, icon: "🛡️",
    shield: 1.35, counterMult: 2.5, nextAtkMult: 1.42, exGain: 18,
    summary: "🛡️厚防壁＋🔥次撃1.42倍＋🪞反撃",
    desc: "厚い結晶防壁と同時に次撃強化を仕込む攻防一体札。相手の攻めを凌ぎながら反撃の火力を跳ね上げる。"
  },
  pvp_ssr_volt_pierce: {
    id: "pvp_ssr_volt_pierce", rarity: "SSR",
    name: "紫電ガードクラッシュ", type: "break", element: "volt", cost: 2, icon: "⚡",
    power: 1.95, stagger: 56, guardBreakMult: 2.95, exGain: 22,
    summary: "💥雷崩し2.95倍 / 高火力防壁割り",
    desc: "重厚な防壁ごと相手を打ち砕き体勢崩しを狙う高火力ブレイカー。水・炎と組めば感電・過負荷も狙える。"
  },
  pvp_ssr_crimson_finisher: {
    id: "pvp_ssr_crimson_finisher", rarity: "SSR",
    name: "紅蓮3連フィニッシャー", type: "attack", element: "fire", cost: 2, icon: "🔥",
    power: 2.55, stagger: 24, exGain: 22,
    summary: "🔥炎255% / 3連チェイン決着札",
    desc: "3連チェインの3枚目（+25%）や蒸発・融解コンボに合わせて相手のHPを一気に刈り取る決定打。"
  },

  // 🔷 SR
  pvp_sr_feint_break: {
    id: "pvp_sr_feint_break", rarity: "SR",
    name: "フェイント・ブレイク", type: "break", element: "fire", cost: 1, icon: "🔨",
    power: 1.18, stagger: 38, guardBreakMult: 2.75, exGain: 18,
    summary: "💥炎崩し2.75倍 / AP1読み合い札",
    desc: "AP1の軽さで防壁読みの崩しを差し込める軽量メタ札。外しても炎起点とチェイン稼ぎとして無駄にならない。"
  },
  pvp_sr_hydro_tempo: {
    id: "pvp_sr_hydro_tempo", rarity: "SR",
    name: "潮流ゼロ・スプラッシュ", type: "attack", element: "water", cost: 0, icon: "🌊",
    power: 0.92, stagger: 14, draw: 1, exGain: 18,
    summary: "💧0コス水92%＋1ドロー / 反応起点",
    desc: "コスト0で水属性を付着させつつ手札を回せる軽量起点。凍結・蒸発コンボと3連チェインの要。"
  },
  pvp_sr_tactical_guard: {
    id: "pvp_sr_tactical_guard", rarity: "SR",
    name: "即応タクティカルガード", type: "guard", element: "ice", cost: 1, icon: "❄️",
    shield: 0.85, healRatio: 0.14, exGain: 16,
    summary: "🛡️AP1防壁＋💚14%回復",
    desc: "AP1で防壁と小回復を同時に展開する軽量防御札。崩しを読まれにくくしながら堅実に耐久できる。"
  },
  pvp_sr_ap_overdrive: {
    id: "pvp_sr_ap_overdrive", rarity: "SR",
    name: "戦術オーバードライブ", type: "buff", element: "volt", cost: 0, icon: "🔋",
    apGain: 1, nextAtkMult: 1.38, exGain: 22,
    summary: "⚡0コス AP+1 / 次撃1.38倍",
    desc: "コスト0でAP+1と次撃強化を同時に得る加速札。高コストの大技と3連チェインを両立させる。"
  },

  // 🔹 R
  pvp_r_quick_bash: {
    id: "pvp_r_quick_bash", rarity: "R",
    name: "クイック・バッシュ", type: "break", element: "wind", cost: 0, icon: "🌪️",
    power: 0.72, stagger: 28, guardBreakMult: 2.35, exGain: 14,
    summary: "💥0コス風崩し2.35倍 / チェイン繋ぎ",
    desc: "コスト0で撃てる超軽量ブレイク札。防壁への牽制と3連チェインの枚数稼ぎを同時にこなす。"
  },
  pvp_r_med_barrier: {
    id: "pvp_r_med_barrier", rarity: "R",
    name: "前線応急バリア", type: "heal", element: "water", cost: 1, icon: "💧",
    healRatio: 0.22, shield: 0.55, exGain: 15,
    summary: "💚22%回復＋🛡️小防壁",
    desc: "AP1でHP回復と防壁を両立する安定札。防壁が崩しで割られても回復分が確実に残る。"
  }
};

function mergeAllTacticCards() {
  const merged = {
    ...BASE_FALLBACK_CARDS,
    ...(window.MF_CARDS_PART1 || {}),
    ...(window.MF_CARDS_PART2 || {}),
    ...PVP_TACTIC_CARDS
  };
  if (window.MF_EVENTS_DATA?.SEASONAL_CARDS && typeof getEventTodayStr === "function") {
    const today = getEventTodayStr();
    window.MF_EVENTS_DATA.SEASONAL_CARDS.forEach(c => {
      if (today >= c.releaseDate) merged[c.id] = { ...c };
    });
  }
  return merged;
}


function mergeAllTacticCards() {
  const merged = {
    ...BASE_FALLBACK_CARDS,
    ...(window.MF_CARDS_PART1 || {}),
    ...(window.MF_CARDS_PART2 || {})
  };
  if (window.MF_EVENTS_DATA?.SEASONAL_CARDS && typeof getEventTodayStr === "function") {
    const today = getEventTodayStr();
    window.MF_EVENTS_DATA.SEASONAL_CARDS.forEach(c => {
      if (today >= c.releaseDate) merged[c.id] = { ...c };
    });
  }
  return merged;
}

Object.assign(window.MF_CARDS, {
  TACTIC_CARDS: mergeAllTacticCards(),

  STARTER_OWNED_CARDS: {
    counter_stance: 1, aegis_wall: 1, shield_breaker: 1, shock_trap: 1,
    element_boost: 1, tactical_draw: 1, weak_scan: 1, repair_kit: 1,
    hydro_splash: 1, camp_ration: 1, ember_jab: 1, spark_jab: 1,
    frost_shard: 1, arc_bolt: 1
  },

  DEFAULT_TACTIC_DECK: [
    "counter_stance", "aegis_wall", "shield_breaker", "shock_trap",
    "element_boost", "tactical_draw", "repair_kit", "hydro_splash"
  ],

  MIN_TACTIC_SIZE: 8,
  MAX_TACTIC_SIZE: 28,
  MAX_COPIES: 3,
  MAX_DECK_SLOTS: 5,

  DEX_MILESTONES: [
    { count: 15,  gems: 320,  label: "15種収集ボーナス" },
    { count: 25,  gems: 480,  label: "25種収集ボーナス" },
    { count: 40,  gems: 640,  label: "40種収集ボーナス" },
    { count: 60,  gems: 960,  label: "60種収集ボーナス" },
    { count: 80,  gems: 1280, label: "80種収集ボーナス" },
    { count: 102, gems: 2400, label: "102種達成ボーナス！" }
  ],

  ensurePool() {
    const fresh = mergeAllTacticCards();
    this.TACTIC_CARDS = Object.assign(this.TACTIC_CARDS || {}, fresh);
    return this.TACTIC_CARDS;
  },

  LIMITED_CHAR_CARDS: {
    mikoto: [
      { id: "mikoto_c1", name: "氷符・白狐連弾", type: "attack", element: "ice", cost: 0, icon: "❄️", power: 1.45, stagger: 20, exGain: 22, draw: 1, summary: "👑0コス氷145%＋1ドロー", desc: "コスト0で高火力の氷結晶を放ちながら手札を1枚補充。凍結・融解の最強起点。" },
      { id: "mikoto_c2", name: "絶対零度・氷華陣", type: "guard", element: "ice", cost: 2, icon: "🦊", power: 2.85, shield: 1.15, healRatio: 0.28, counterMult: 2.4, stagger: 36, exGain: 30, summary: "👑氷285%＋大防壁＋28%回復＋反撃", desc: "極大の氷華で敵を貫きつつ、特大バリア・小隊28%回復・240%反撃を同時に展開する規格外戦技。" },
      { id: "mikoto_c3", name: "白狐の氷柱砕き", type: "break", element: "ice", cost: 1, icon: "💥", power: 1.75, stagger: 56, guardBreakMult: 2.9, shredTurns: 2, exGain: 24, summary: "👑氷崩し2.9倍＋2T防御DOWN", desc: "敵の装甲と必殺チャージを2.9倍威力で粉砕し、さらに2ターン防御力を大幅に下げる。" }
    ],
    celestia: [
      { id: "celestia_c1", name: "零式レールショット", type: "attack", element: "volt", cost: 1, icon: "⚡", power: 1.95, stagger: 24, shredTurns: 2, exGain: 28, summary: "👑雷195%＋2T防御DOWN＋EX28", desc: "超音速の雷撃弾で敵の弱点を撃ち抜き、2ターン防御DOWNとEX+28%を同時に得る。" },
      { id: "celestia_c2", name: "オーバークロック狙撃", type: "attack", element: "volt", cost: 2, icon: "🎯", power: 3.45, stagger: 38, guardBreakMult: 2.3, exGain: 35, summary: "👑雷345%＋装甲貫通＋EX35", desc: "破壊可能部位を自動ロックする超高火力狙撃。装甲硬化も貫通しEXゲージを爆速回収。" },
      { id: "celestia_c3", name: "電磁ロックブレイカー", type: "break", element: "volt", cost: 1, icon: "💥", power: 1.85, stagger: 62, guardBreakMult: 3.1, nextAtkMult: 1.45, exGain: 24, summary: "👑雷崩し3.1倍＋次撃1.45倍", desc: "敵の防御・チャージを3.1倍で完全粉砕しつつ、次の攻撃カード威力を1.45倍へ増幅する。" }
    ],
    sylphy: [
      { id: "sylphy_c1", name: "ゲイル・ファング", type: "attack", element: "wind", cost: 0, icon: "🐺", power: 1.5, stagger: 20, apGain: 1, draw: 1, exGain: 20, summary: "👑0コス風150%＋AP+1＋1ドロー", desc: "コスト0で風拡散を叩き込み、さらにAP+1と1ドローをもたらす最速のコンボエンジン。" },
      { id: "sylphy_c2", name: "テンペスト・ラッシュ", type: "attack", element: "wind", cost: 1, icon: "🌪️", power: 2.75, stagger: 30, apGain: 1, shield: 0.7, exGain: 30, summary: "👑実質0コス風275%＋🛡️防壁", desc: "APを1還元しながら275%の嵐乱舞を叩き込み、回避バリアまで張る無法の強襲札。" },
      { id: "sylphy_c3", name: "蒼狼の牙砕き", type: "break", element: "wind", cost: 1, icon: "💥", power: 1.8, stagger: 58, guardBreakMult: 2.85, draw: 1, exGain: 25, summary: "👑風崩し2.85倍＋1ドロー", desc: "暴風の連撃で敵の体勢とチャージを吹き飛ばし、手札を1枚引き込む。" }
    ],
    serina: [
      { id: "serina_c1", name: "ブルーム・ノート", type: "buff", element: "wind", cost: 0, icon: "🌸", power: 1.25, healRatio: 0.16, draw: 2, apGain: 1, exGain: 20, summary: "👑0コス風125%＋回復＋2ドロー＋AP+1", desc: "春風の歌声で攻撃・16%回復・2枚ドロー・AP+1を同時に行う最強クラスのサポート札。" },
      { id: "serina_c2", name: "桜風シンフォニー", type: "heal", element: "wind", cost: 2, icon: "🎵", power: 2.35, healRatio: 0.48, nextAtkMult: 1.75, exGain: 30, summary: "👑風235%＋48%大回復＋次撃1.75倍", desc: "小隊HPをほぼ半減から立て直しつつ、次の攻撃威力を1.75倍へ跳ね上げる奇跡の歌。" },
      { id: "serina_c3", name: "共鳴ソナタ・ブレイク", type: "break", element: "wind", cost: 1, icon: "💥", power: 1.65, stagger: 54, guardBreakMult: 2.8, healRatio: 0.18, exGain: 22, summary: "👑風崩し2.8倍＋18%回復", desc: "音波の衝撃で装甲とチャージを割りながら小隊HPも18%回復する。" }
    ],
    lily: [
      { id: "lily_c1", name: "プリズム・バースト", type: "attack", element: "arc", cost: 1, icon: "🤍", power: 1.85, shield: 0.85, stagger: 24, exGain: 24, summary: "👑煌185%＋🛡️厚バリア＋EX24", desc: "3連結晶弾で攻撃しながら厚い結晶バリアを張る。結晶化反応と合わせればまさに鉄壁。" },
      { id: "lily_c2", name: "ホーリー・クリスタル", type: "guard", element: "arc", cost: 1, icon: "🛡️", power: 2.25, shield: 1.65, healRatio: 0.28, counterMult: 2.75, stagger: 32, summary: "👑極大防壁＋28%回復＋275%反撃", desc: "コスト1で極大バリア・28%回復・275%反撃・225%攻撃を同時発動する無敵の守護姫戦技。" },
      { id: "lily_c3", name: "聖晶パニッシュブレイク", type: "break", element: "arc", cost: 1, icon: "💥", power: 1.9, stagger: 64, guardBreakMult: 3.1, shield: 0.65, exGain: 24, summary: "👑煌崩し3.1倍＋🛡️防壁", desc: "聖なる結晶衝撃でボスの装甲とチャージを3.1倍威力で粉砕し、さらにバリアを展開する。" }
    ],
    marina: [
      { id: "marina_c1", name: "スプラッシュ・スナイプ", type: "attack", element: "water", cost: 0, icon: "🐚", power: 1.55, stagger: 22, shredTurns: 2, exGain: 22, summary: "👑0コス水155%＋2T防御DOWN", desc: "コスト0で水付着と2ターン防御DOWNを同時に付与。蒸発・凍結コンボの最強起点。" },
      { id: "marina_c2", name: "タイダル・ロックオン", type: "attack", element: "water", cost: 2, icon: "🌊", power: 3.35, healRatio: 0.24, nextAtkMult: 1.5, stagger: 34, exGain: 32, summary: "👑水335%＋24%回復＋次撃1.5倍", desc: "高圧水流の精密狙撃。大火力・小隊回復・次撃1.5倍バフを1枚でこなすエース戦技。" },
      { id: "marina_c3", name: "深海ピアース・ブレイク", type: "break", element: "water", cost: 1, icon: "💥", power: 1.85, stagger: 60, guardBreakMult: 3.0, healRatio: 0.14, exGain: 24, summary: "👑水崩し3.0倍＋14%回復", desc: "水圧貫通弾で装甲とチャージを3.0倍威力で撃ち抜き、小隊を14%回復する。" }
    ],
    iris: [
      { id: "iris_c1", name: "クリムゾン・ワルツ", type: "attack", element: "fire", cost: 0, icon: "🌹", power: 1.65, stagger: 22, exGain: 30, draw: 1, summary: "👑0コス炎165%＋EX30＋1ドロー", desc: "コスト0で驚異の165%炎連撃＆EX+30%＆1ドロー。毎ターン必殺札へ繋ぐ真紅の舞。" },
      { id: "iris_c2", name: "スカーレット・ダンス", type: "attack", element: "fire", cost: 2, icon: "🔥", power: 3.65, stagger: 36, apGain: 1, nextAtkMult: 1.55, exGain: 36, summary: "👑炎365%＋AP+1＋次撃1.55倍", desc: "圧巻の365%紅蓮乱舞に加えAP還元と次撃1.55倍まで付く最強クラスの炎フィニッシャー。" },
      { id: "iris_c3", name: "紅蓮ローズ・ブレイク", type: "break", element: "fire", cost: 1, icon: "💥", power: 1.95, stagger: 60, guardBreakMult: 3.0, shredTurns: 2, exGain: 28, summary: "👑炎崩し3.0倍＋2T防御DOWN", desc: "紅蓮の双刃で敵の装甲とチャージを3.0倍威力で切り裂き、2ターン防御を下げる。" }
    ]
  },

  LIMITED_ULT_BONUS: {
    mikoto:   { power: 4.9, healRatio: 0.35, shield: 1.2,  shredTurns: 3, extraSummary: "＋35%回復＋大防壁＋3T防御DOWN" },
    celestia: { power: 5.5, shredTurns: 3,   guardBreakMult: 3.2, nextAtkMult: 1.6, extraSummary: "＋3T防御DOWN＋装甲3.2倍＋次撃1.6倍" },
    sylphy:   { power: 4.8, apGain: 3,       draw: 3,      shield: 0.9, extraSummary: "＋AP+3＋3ドロー＋防壁" },
    serina:   { power: 4.5, healRatio: 0.65, nextAtkMult: 2.0, draw: 2, extraSummary: "＋65%超回復＋次撃2.0倍＋2ドロー" },
    lily:     { power: 4.9, shield: 2.0,     healRatio: 0.4, counterMult: 3.0, extraSummary: "＋極大聖壁＋40%回復＋300%反撃" },
    marina:   { power: 5.3, healRatio: 0.32, shredTurns: 3, guardBreakMult: 3.0, extraSummary: "＋32%回復＋3T防御DOWN＋装甲3倍" },
    iris:     { power: 5.8, apGain: 2,       nextAtkMult: 1.8, draw: 2, extraSummary: "＋極大580%＋AP+2＋次撃1.8倍" }
  },

  ensureDeckSlots() {
    if (!Array.isArray(state.deckSlots) || state.deckSlots.length < this.MAX_DECK_SLOTS) {
      const firstCards = (Array.isArray(state.tacticDeck) && state.tacticDeck.length >= this.MIN_TACTIC_SIZE)
        ? [...state.tacticDeck] : [...this.DEFAULT_TACTIC_DECK];
      state.deckSlots = [
        { name: "バランス主力", cards: firstCards },
        { name: "対ボス攻略",   cards: [...this.DEFAULT_TACTIC_DECK] },
        { name: "元素コンボ",   cards: [...this.DEFAULT_TACTIC_DECK] },
        { name: "対人読み合い", cards: [...this.DEFAULT_TACTIC_DECK] },
        { name: "自由デッキ5",  cards: [...this.DEFAULT_TACTIC_DECK] }
      ];
      state.activeDeckIdx = 0;
    }
    if (typeof state.activeDeckIdx !== "number" || state.activeDeckIdx < 0 || state.activeDeckIdx >= this.MAX_DECK_SLOTS) {
      state.activeDeckIdx = 0;
    }
    state.tacticDeck = state.deckSlots[state.activeDeckIdx].cards;
    return state.deckSlots[state.activeDeckIdx];
  },

  getCardLevel(cardId) {
    state.ownedCards = state.ownedCards || { ...this.STARTER_OWNED_CARDS };
    return state.ownedCards[cardId] || 0;
  },

  getLeveledTacticCard(tid) {
    const pool = this.ensurePool();
    const base = pool[tid];
    if (!base) return null;
    const lv = Math.max(1, this.getCardLevel(tid));
    const baseBoost = { N: 1.0, R: 1.04, SR: 1.12, SSR: 1.24 }[base.rarity] || 1.0;
    const lvStep = { N: 0.12, R: 0.15, SR: 0.18, SSR: 0.22 }[base.rarity] || 0.12;
    const mult = baseBoost * (1 + (lv - 1) * lvStep);
    return {
      ...base, cardLv: lv,
      power: base.power ? Number((base.power * mult).toFixed(2)) : undefined,
      shield: base.shield ? Number((base.shield * mult).toFixed(2)) : undefined,
      healRatio: base.healRatio ? Number(Math.min(0.85, base.healRatio * mult).toFixed(2)) : undefined,
      counterMult: base.counterMult ? Number((base.counterMult * mult).toFixed(2)) : undefined,
      charId: state.party[0] || "protagonist",
      ownerName: `戦術札 Lv.${lv}`
    };
  },

  getCharCards(charId) {
    const ch = getCharProfile(charId);
    const treeLv = typeof getSkillTreeStage === "function" ? getSkillTreeStage(charId) : 0;
    const treeMult = 1 + treeLv * 0.1;

    if (ch.limited && this.LIMITED_CHAR_CARDS[charId]) {
      return this.LIMITED_CHAR_CARDS[charId].map(c => ({
        ...c, charId, ownerName: `👑${ch.name}`, rarity: "SSR", isLimitedCard: true,
        power: c.power ? Number((c.power * treeMult).toFixed(2)) : undefined,
        shield: c.shield ? Number((c.shield * treeMult).toFixed(2)) : undefined,
        healRatio: c.healRatio ? Number(Math.min(0.85, c.healRatio * (1 + treeLv * 0.06)).toFixed(2)) : undefined,
        counterMult: c.counterMult ? Number((c.counterMult * treeMult).toFixed(2)) : undefined
      }));
    }

    const el = ch.element;
    const wp = ch.weapon || "sword";
    const sk = ch.skills || { normal: "通常攻撃", active: "固有戦技", ult: "必殺連携" };
    const rarMult = { N: 1.0, R: 1.1, SR: 1.22, SSR: 1.38 }[ch.rarity] || 1.0;
    const mult = rarMult * treeMult;
    const shortName = (txt, fb) => (txt ? txt.split("：")[0] : fb);
    const isHealer = wp === "staff" || charId === "fiona" || charId === "medibot";
    const isShielder = charId === "chloe" || charId === "ran" || charId === "guardko" || charId === "rikka";

    const c1Power = Number(((wp === "greatsword" ? 1.42 : wp === "dual" ? 1.05 : 1.2) * mult).toFixed(2));
    const c1Cost = wp === "dual" ? 0 : 1;
    const c1Draw = (wp === "assault" || wp === "staff") ? 1 : 0;
    const c1Shred = wp === "sniper" ? 2 : 0;
    const c1Shield = (wp === "spear" || isShielder) ? Number((0.45 * rarMult).toFixed(2)) : 0;
    const c1Ex = wp === "dual" ? 22 : (wp === "sword" ? 20 : 16);
    const c1Extra = c1Draw ? "＋1ドロー" : (c1Shred ? "＋2T防御DOWN" : (c1Shield ? "＋🛡️防壁" : (wp === "dual" ? " / 0コス速攻" : "")));

    const c2Power = Number(((wp === "greatsword" ? 2.65 : wp === "sniper" ? 2.45 : 2.3) * mult).toFixed(2));
    const c2Heal = isHealer ? Number(Math.min(0.5, 0.26 * rarMult).toFixed(2)) : 0;
    const c2Shield = isShielder ? Number((0.98 * rarMult).toFixed(2)) : 0;
    const c2Counter = (isShielder || wp === "spear") ? Number((2.05 * rarMult).toFixed(2)) : 0;
    const c2Ap = wp === "dual" ? 1 : 0;
    const c2Summary = isShielder
      ? `🛡️大防壁＋${Math.round(c2Power * 100)}%＋🪞反撃`
      : (isHealer ? `💚${Math.round(c2Heal * 100)}%回復＋${Math.round(c2Power * 100)}%` : `🔥${Math.round(c2Power * 100)}%${c2Ap ? "＋AP+1" : ""}`);

    const c3Power = Number(((wp === "hammer" ? 1.45 : 1.15) * mult).toFixed(2));
    const c3Stag = wp === "hammer" ? 50 : (wp === "greatsword" ? 42 : 36);
    const c3BreakMult = wp === "hammer" ? 2.8 : (ch.rarity === "SSR" ? 2.55 : 2.3);

    return [
      { id: `${charId}_c1`, charId, ownerName: ch.name, rarity: ch.rarity, name: shortName(sk.normal, "通常連撃"), type: "attack", element: el, cost: c1Cost, icon: "⚔️", power: c1Power, stagger: wp === "hammer" ? 24 : 16, exGain: c1Ex, draw: c1Draw || undefined, shredTurns: c1Shred || undefined, shield: c1Shield || undefined, summary: `⚔️${Math.round(c1Power * 100)}%${c1Extra}`, desc: `${ch.name}の基本攻撃。武器特性を活かした元素反応の起点。` },
      { id: `${charId}_c2`, charId, ownerName: ch.name, rarity: ch.rarity, name: shortName(sk.active, "固有戦技"), type: isShielder ? "guard" : (isHealer ? "heal" : "attack"), element: el, cost: 2, icon: isShielder ? "🛡️" : (isHealer ? "💚" : "🔥"), power: c2Power, stagger: wp === "hammer" ? 36 : 26, exGain: 26, healRatio: c2Heal || undefined, shield: c2Shield || undefined, counterMult: c2Counter || undefined, apGain: c2Ap || undefined, summary: c2Summary, desc: sk.active },
      { id: `${charId}_c3`, charId, ownerName: ch.name, rarity: ch.rarity, name: `${ch.name}・体勢崩し`, type: "break", element: el, cost: 1, icon: "💥", power: c3Power, stagger: c3Stag, guardBreakMult: c3BreakMult, shredTurns: wp === "sniper" ? 2 : undefined, exGain: 20, summary: `💥崩し${c3BreakMult}倍 / 体勢-${c3Stag}`, desc: `敵の『装甲硬化』や『必殺チャージ』に当てると${c3BreakMult}倍ダメージ＆強制中断！` }
    ];
  },

  getUltCard(charId) {
    const ch = getCharProfile(charId);
    const sk = ch.skills || { ult: "必殺連携" };
    const treeLv = typeof getSkillTreeStage === "function" ? getSkillTreeStage(charId) : 0;

    if (ch.limited && this.LIMITED_ULT_BONUS[charId]) {
      const b = this.LIMITED_ULT_BONUS[charId];
      const pwr = Number((b.power + treeLv * 0.35).toFixed(2));
      return {
        id: `${charId}_ult`, charId, ownerName: `👑${ch.name}`, rarity: "SSR",
        name: `【限定EX】${(sk.ult || "必殺連携").split("：")[0]}`,
        type: "ult", element: ch.element, cost: 0, icon: "👑",
        power: pwr, stagger: 68, guardBreakMult: b.guardBreakMult || 2.5,
        healRatio: b.healRatio, shield: b.shield, shredTurns: b.shredTurns,
        nextAtkMult: b.nextAtkMult, apGain: b.apGain, draw: b.draw, counterMult: b.counterMult,
        isUlt: true, isLimitedCard: true,
        summary: `👑0コス超必殺${Math.round(pwr * 100)}%${b.extraSummary}`,
        desc: sk.ult
      };
    }

    const rarBase = { N: 3.4, R: 3.65, SR: 3.95, SSR: 4.35 }[ch.rarity] || 3.6;
    const pwr = Number((rarBase + treeLv * 0.28).toFixed(2));
    return {
      id: `${charId}_ult`, charId, ownerName: ch.name, rarity: "SSR",
      name: `【EX】${(sk.ult || "必殺連携").split("：")[0]}`,
      type: "ult", element: ch.element, cost: 0, icon: "🌟",
      power: pwr, stagger: 48, guardBreakMult: 2.0, isUlt: true,
      summary: `🌟 0コスト超必殺 ${Math.round(pwr * 100)}%`,
      desc: sk.ult
    };
  },

  buildActiveDeck() {
    this.ensurePool();
    const slot = this.ensureDeckSlots();
    const charCards = [];
    (state.party || []).forEach(id => charCards.push(...this.getCharCards(id)));
    const valid = Array.isArray(slot.cards) && slot.cards.length >= this.MIN_TACTIC_SIZE;
    const tacticIds = (valid ? slot.cards : [...this.DEFAULT_TACTIC_DECK]).slice(0, this.MAX_TACTIC_SIZE);
    return [...charCards, ...tacticIds.map(tid => this.getLeveledTacticCard(tid)).filter(Boolean)];
  }
});

let deckElFilter = "ALL";
let deckTypeFilter = "ALL";
let deckShowCharCards = false;
let dexRarityFilter = "ALL";
let dexElFilter = "ALL";

function switchDeckSlot(idx) {
  window.MF_CARDS.ensureDeckSlots();
  if (idx < 0 || idx >= window.MF_CARDS.MAX_DECK_SLOTS) return;
  state.activeDeckIdx = idx;
  state.tacticDeck = state.deckSlots[idx].cards;
  saveGame(); playSfx("switch"); renderDeckView();
  showToast(`🃏 デッキ『${state.deckSlots[idx].name}』に切り替えました`);
}

function renameCurrentDeck() {
  const slot = window.MF_CARDS.ensureDeckSlots();
  const next = prompt("このデッキの名前を入力してください（最大12文字）：", slot.name);
  if (!next || !next.trim()) return;
  slot.name = next.trim().slice(0, 12);
  saveGame(); playSfx("tap"); renderDeckView();
  showToast(`✏️ デッキ名を『${slot.name}』に変更しました`);
}

function toggleDeckCharFold() {
  deckShowCharCards = !deckShowCharCards;
  playSfx("tap");
  renderDeckView();
}

function getCardEffectiveRarity(card) {
  if (!card) return "N";
  if ((typeof window.isUrCard === "function" && window.isUrCard(card)) || card.isUr || String(card.rarity || "").toUpperCase() === "UR") {
    return "UR";
  }
  const r = String(card.rarity || "N").toUpperCase();
  return ["SSR", "SR", "R", "N"].includes(r) ? r : "N";
}

function openCardDetailModal(card) {
  if (!card) return;
  const el = (window.MF_DATA?.ELEMENTS?.[card.element]) || { icon: "✨", name: "煌" };
  const effRar = getCardEffectiveRarity(card);
  const isUlt = !!(card.isUlt || card.type === "ult");
  const typeLabel = { attack: "⚔️ 攻撃", break: "💥 崩し", guard: "🛡️ 防御・反撃", buff: "✨ 戦術・支援", heal: "💚 回復", ult: "🌟 EX必殺" }[card.type] || "";
  const tipMap = {
    break: "💡 コツ：敵の予兆が『🛡️装甲硬化』か『⚡チャージ中』の時に出すと特効＋行動キャンセル！",
    guard: "💡 コツ：敵の予兆が『💢強攻撃』か『☄️大技』の時に出すと被ダメージ激減・反撃できます！",
    attack: `💡 コツ：他の属性カードの直後に出すと『元素反応』が炸裂します！（${el.icon}${el.name}属性）`,
    buff: "💡 コツ：3枚チェインの『1枚目』に置くと後続のカードを大幅に強化できます！",
    heal: "💡 コツ：ピンチの立て直しや長期戦のボス攻略で安定感が上がります！",
    ult: "💡 ソロ／対人戦ともにEX100%で手札にAP0で降臨！\n【ソロ】限定隊員（未編成時は先頭）の専用EX効果・追加バフが発動。\n【対人戦】先頭隊員のEX必殺札として発動（ATK×245%・防壁50%貫通・共鳴相性反映・3連チェイン3枚目で1.15倍／最大HP42%上限）。"
  };
  document.getElementById("cdm-title").textContent = `${card.icon || "🃏"} ${card.name}`;
  document.getElementById("cdm-meta").innerHTML = `
    <span class="tag" ${effRar === "UR" || isUlt ? 'style="background:linear-gradient(90deg,#f59e0b,#ec4899); color:#fff;"' : ""}>${isUlt ? "🌟EX必殺" : (card.isLimitedCard ? "👑限定SSR" : effRar)}</span>
    <span class="tag">AP ${card.cost ?? 1}</span>
    <span class="tag">${el.icon}${el.name}</span><span class="tag">${typeLabel}</span>
    ${card.cardLv ? `<span class="tag" style="background:#ffd13b;">Lv.${card.cardLv}</span>` : ""}
  `;
  document.getElementById("cdm-summary").textContent = card.summary || "";
  document.getElementById("cdm-desc").textContent = card.desc || "";
  const tipEl = document.getElementById("cdm-tip");
  tipEl.style.whiteSpace = "pre-line";
  tipEl.textContent = tipMap[card.type] || "";
  document.getElementById("modal-card-detail").classList.add("active");
  playSfx("tap");
}
function closeCardDetailModal() { document.getElementById("modal-card-detail").classList.remove("active"); }
function openTacticCardDetail(tid) {
  const pool = window.MF_CARDS.ensurePool();
  openCardDetailModal(window.MF_CARDS.getLeveledTacticCard(tid) || pool[tid]);
}
function openCharCardDetail(charId, cardIdx) {
  const list = window.MF_CARDS.getCharCards(charId);
  if (list[cardIdx]) openCardDetailModal(list[cardIdx]);
}
function openCharUltCardDetail(charId) {
  const ult = window.MF_CARDS.getUltCard(charId);
  if (ult) openCardDetailModal(ult);
}


function renderDeckView() {
  renderTopBar();
  const pool = window.MF_CARDS.ensurePool();
  state.ownedCards = state.ownedCards || { ...window.MF_CARDS.STARTER_OWNED_CARDS };
  const activeSlot = window.MF_CARDS.ensureDeckSlots();

  // デッキスロット5枠タブ
  const slotBar = document.getElementById("deck-slot-tabs");
  if (slotBar) {
    slotBar.innerHTML = state.deckSlots.map((sl, i) => `
      <button class="btn-xs ${i === state.activeDeckIdx ? "btn-primary" : ""}" style="flex:1; min-width:58px;" onclick="switchDeckSlot(${i})">
        #${i + 1} ${escapeHtml(sl.name.slice(0, 5))}
      </button>
    `).join("");
  }
  const slotTitle = document.getElementById("deck-active-name");
  if (slotTitle) slotTitle.textContent = `選択中：#${state.activeDeckIdx + 1}『${activeSlot.name}』`;

  // 小隊4人の自動固有カード12枚（折りたたみ切替でスッキリ見やすく）
  const charCardsAll = [];
  state.party.forEach(id => charCardsAll.push(...window.MF_CARDS.getCharCards(id)));

  const charFoldHeader = `
    <div class="top-row" style="background:var(--surface-sub); padding:7px 9px; border-radius:10px; cursor:pointer;" onclick="toggleDeckCharFold()">
      <strong style="font-size:11.5px;">🛡️ 編成隊員の固定カード（自動12枚）</strong>
      <span class="btn-xs">${deckShowCharCards ? "▲ 閉じる" : "▼ 中身を見る"}</span>
    </div>
  `;
    const charDetailHtml = deckShowCharCards ? `<div style="margin-top:6px;">
    <div style="font-size:10px; color:var(--muted); background:var(--surface-sub); border:1px dashed var(--border); border-radius:8px; padding:6px 8px; margin-bottom:6px; line-height:1.45;">
      🌟 <strong>EX必殺札（AP0）</strong>：EX100%で手札に自動降臨。<br>
      ・<strong>ソロ</strong>：限定隊員（未編成時は先頭）の専用EX効果を発動<br>
      ・<strong>対人戦</strong>：先頭隊員のEX札が対人統一倍率（245%＋防壁50%貫通）で発動
    </div>
    ${state.party.map((id, pIdx) => {
      const ch = getCharProfile(id);
      const el = window.MF_DATA.ELEMENTS[ch.element] || { icon: "✨", name: "煌" };
      const cards = window.MF_CARDS.getCharCards(id);
      const ult = window.MF_CARDS.getUltCard(id);
      const limBadge = ch.limited ? `<span class="tag" style="background:#ffd13b; color:#121318;">👑限定</span>` : "";
      const leadBadge = pIdx === 0 ? `<span class="tag" style="background:#38bdf8; color:#111;">先頭・対人EX対象</span>` : "";
      return `
        <div style="background:var(--surface-sub); border:1.5px solid ${ch.limited ? "#ffd000" : "var(--border)"}; border-radius:10px; padding:7px; margin-bottom:5px;">
          <div style="display:flex; align-items:center; gap:7px; margin-bottom:5px; flex-wrap:wrap;">
            ${window.MF_SPRITES.portraitHTML(ch, "icon")}
            <strong style="font-size:11.5px;">${escapeHtml(ch.name)} ${el.icon}</strong> ${limBadge} ${leadBadge}
          </div>
          <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-bottom:4px;">
            ${cards.map((c, idx) => `
              <button class="deck-mini-pill el-pat-${c.element}" onclick="openCharCardDetail('${id}', ${idx})">
                <span>${c.icon} AP${c.cost}</span>
                <strong>${escapeHtml(c.name)}</strong>
              </button>
            `).join("")}
          </div>
          <button class="deck-mini-pill el-pat-${ult.element}" style="width:100%; border:1.5px solid #fde047; background:linear-gradient(90deg, rgba(124,58,237,0.35), rgba(245,158,11,0.3)); text-align:left; padding:5px 8px;" onclick="openCharUltCardDetail('${id}')">
            <span style="color:#fde047; font-weight:900;">🌟 EX必殺（AP0） ${escapeHtml(ult.name)}</span>
            <strong style="font-size:10px; opacity:0.95;">${escapeHtml(ult.summary)}（タップでソロ／対人差を確認）</strong>
          </button>
        </div>
      `;
    }).join("")}</div>` : "";
  document.getElementById("deck-char-cards").innerHTML = charFoldHeader + charDetailHtml;

  // デッキ全体の直感ステータス集計（合計枚数・平均AP・役割バランス）
  const tCards = activeSlot.cards.map(tid => pool[tid]).filter(Boolean);
  const fullDeck = [...charCardsAll, ...tCards];
  const tLen = tCards.length;
  const totalDeck = 12 + tLen;
  const avgAp = (fullDeck.reduce((s, c) => s + (Number(c.cost) || 0), 0) / Math.max(1, fullDeck.length)).toFixed(2);
  const cntAtk = fullDeck.filter(c => c.type === "attack").length;
  const cntBrk = fullDeck.filter(c => c.type === "break").length;
  const cntGrd = fullDeck.filter(c => c.type === "guard").length;
  const cntSup = fullDeck.filter(c => c.type === "buff" || c.type === "heal").length;
  const pctFill = Math.min(100, Math.round((totalDeck / 40) * 100));

  const validNote = tLen < 8
    ? `<span style="color:#ff4d5a;">⚠️ あと${8 - tLen}枚追加で出撃OK</span>`
    : `<span style="color:#18b88a;">✅ 出撃OK</span>`;
  document.getElementById("deck-tactic-count").innerHTML = `合計 ${totalDeck} / 40枚 ${validNote}`;

  // 採用中の戦術カードを属性色付きビジュアルチップ＋バランスゲージで表示
  const grouped = {};
  activeSlot.cards.forEach(tid => { grouped[tid] = (grouped[tid] || 0) + 1; });

  const statsHtml = `
    <div style="width:100%; background:var(--surface-sub); border-radius:10px; padding:7px 9px; margin-bottom:6px;">
      <div class="gauge-bar" style="height:7px; margin-bottom:5px;">
        <div style="background:${tLen < 8 ? "#ff4d5a" : "linear-gradient(90deg,#18b88a,#ffd000)"}; width:${pctFill}%;"></div>
      </div>
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:4px; font-size:10px; font-weight:900;">
        <span>⚔️攻撃:${cntAtk}</span>
        <span>💥崩し:${cntBrk}</span>
        <span>🛡️防御:${cntGrd}</span>
        <span>💚支援:${cntSup}</span>
        <span style="color:var(--accent);">平均AP ${avgAp}</span>
      </div>
    </div>
  `;

  const chipsHtml = Object.keys(grouped).length === 0
    ? `<div style="width:100%; text-align:center; font-size:11px; color:var(--muted); padding:8px;">下のカード一覧の「＋」ボタンから戦術カードを選んでください</div>`
    : Object.entries(grouped).map(([tid, cnt]) => {
        const c = pool[tid];
        if (!c) return "";
        return `
          <button class="deck-chip el-pat-${c.element}" onclick="removeTacticCardById('${tid}')">
            <span class="deck-chip-cnt">×${cnt}</span>
            <span style="font-size:15px;">${c.icon}</span>
            <span class="deck-chip-name">${escapeHtml(c.name)}</span>
            <span class="deck-chip-del">－外す</span>
          </button>
        `;
      }).join("");

  document.getElementById("deck-current-tactics").innerHTML = statsHtml + chipsHtml;

  // 役割フィルター ＋ 属性フィルター
  const typeBtns = [
    { id: "ALL", label: "全役割" },
    { id: "attack", label: "⚔️攻撃" },
    { id: "break", label: "💥崩し" },
    { id: "guard", label: "🛡️防御" },
    { id: "support", label: "💚回復/支援" }
  ];
  const elButtons = [{ id: "ALL", label: "全属性" }, ...Object.values(window.MF_DATA.ELEMENTS || {}).map(e => ({ id: e.id, label: e.icon }))];

  document.getElementById("deck-el-filters").innerHTML = `
    <div style="width:100%; display:flex; gap:4px; flex-wrap:wrap; margin-bottom:4px;">
      ${typeBtns.map(b => `<button class="btn-xs ${deckTypeFilter === b.id ? "btn-accent2" : ""}" onclick="deckTypeFilter='${b.id}'; playSfx('tap'); renderDeckView();">${b.label}</button>`).join("")}
    </div>
    <div style="width:100%; display:flex; gap:4px; flex-wrap:wrap;">
      ${elButtons.map(b => `<button class="btn-xs ${deckElFilter === b.id ? "btn-primary" : ""}" onclick="deckElFilter='${b.id}'; playSfx('tap'); renderDeckView();">${b.label}</button>`).join("")}
    </div>
  `;

  // 所持カードプールを「バトルと同じ属性カラーの2列ビジュアルカード＋『− / 枚数 / ＋』ステッパー」で描画
  const rarOrd = { SSR: 0, SR: 1, R: 2, N: 3 };
    const rarOrd = { UR: 0, SSR: 1, SR: 2, R: 3, N: 4 };
  const ownedList = Object.values(pool)
    .filter(c => {
      if (window.MF_CARDS.getCardLevel(c.id) <= 0) return false;
      if (deckElFilter !== "ALL" && c.element !== deckElFilter) return false;
      if (deckTypeFilter === "support") return c.type === "buff" || c.type === "heal";
      if (deckTypeFilter !== "ALL" && c.type !== deckTypeFilter) return false;
      return true;
    })
    .sort((a, b) => {
      const inA = activeSlot.cards.includes(a.id) ? 0 : 1;
      const inB = activeSlot.cards.includes(b.id) ? 0 : 1;
      return (rarOrd[getCardEffectiveRarity(a)] ?? 9) - (rarOrd[getCardEffectiveRarity(b)] ?? 9) || inA - inB;
    });

  const poolEl = document.getElementById("deck-tactic-pool");
  if (ownedList.length === 0) {
    poolEl.innerHTML = `<div style="text-align:center; padding:14px; font-size:11.5px; color:var(--muted);">条件に合う所持カードがありません</div>`;
    return;
  }

  poolEl.innerHTML = `<div class="deck-card-grid">${ownedList.map(c => {
    const el = window.MF_DATA.ELEMENTS[c.element] || { icon: "✨", name: "煌" };
    const lv = window.MF_CARDS.getCardLevel(c.id);
    const effRar = getCardEffectiveRarity(c);
    const isUr = effRar === "UR";
    const inDeck = activeSlot.cards.filter(id => id === c.id).length;
    const canAdd = activeSlot.cards.length < window.MF_CARDS.MAX_TACTIC_SIZE && inDeck < window.MF_CARDS.MAX_COPIES;
    const canRem = inDeck > 0;
    const typeLabel = { attack: "攻撃", break: "崩し", guard: "防御", buff: "戦術", heal: "回復" }[c.type] || "";

    return `
      <div class="deck-visual-card el-pat-${c.element} ${inDeck > 0 ? "in-deck" : ""} ${isUr ? "is-ur" : ""}" ${isUr ? 'style="border-color:#fde047;"' : ""}>
        <div class="dvc-top" onclick="openTacticCardDetail('${c.id}')">
          <span class="dvc-rar" ${isUr ? 'style="background:linear-gradient(90deg,#f59e0b,#ec4899); color:#fff; padding:1px 6px; border-radius:999px;"' : ""}>${effRar} Lv.${lv}</span>
          <span class="tcg-cost">${c.cost}</span>
        </div>
        <div class="dvc-mid" onclick="openTacticCardDetail('${c.id}')">
          <div class="dvc-ico">${c.icon}</div>
          <div class="dvc-name">${escapeHtml(c.name)}</div>
          <div class="dvc-meta">${el.icon}${typeLabel}</div>
          <div class="dvc-sum">${escapeHtml(c.summary)}</div>
        </div>
        <div class="dvc-ctrl">
          <button class="dvc-step-btn" ${canRem ? "" : "disabled"} onclick="removeTacticCardById('${c.id}')">－</button>
          <span class="dvc-count">${inDeck} / 3</span>
          <button class="dvc-step-btn add" ${canAdd ? "" : "disabled"} onclick="addTacticCard('${c.id}')">＋</button>
        </div>
      </div>
    `;
  }).join("")}</div>`;
}

function addTacticCard(tid) {
  const slot = window.MF_CARDS.ensureDeckSlots();
  if (slot.cards.length >= window.MF_CARDS.MAX_TACTIC_SIZE) { showToast("戦術枠は最大28枚（合計40枚）までです"); return; }
  if (slot.cards.filter(id => id === tid).length >= window.MF_CARDS.MAX_COPIES) { showToast("同名カードは3枚までです"); return; }
  slot.cards.push(tid); state.tacticDeck = slot.cards;
  saveGame(); playSfx("tap"); renderDeckView();
}

function removeTacticCardById(tid) {
  const slot = window.MF_CARDS.ensureDeckSlots();
  const idx = slot.cards.lastIndexOf(tid);
  if (idx < 0) return;
  slot.cards.splice(idx, 1); state.tacticDeck = slot.cards;
  saveGame(); playSfx("tap"); renderDeckView();
}

function autoFillDeck40() {
  const pool = window.MF_CARDS.ensurePool();
  const slot = window.MF_CARDS.ensureDeckSlots();
  const rarScore = { UR: 50, SSR: 40, SR: 30, R: 20, N: 10 };
  const owned = Object.values(pool)
    .filter(c => window.MF_CARDS.getCardLevel(c.id) > 0)
    .sort((a, b) => (rarScore[getCardEffectiveRarity(b)] + window.MF_CARDS.getCardLevel(b.id) * 2) - (rarScore[getCardEffectiveRarity(a)] + window.MF_CARDS.getCardLevel(a.id) * 2));

  const next = [];
  for (let copy = 1; copy <= 3; copy++) {
    for (const c of owned) {
      if (next.length >= window.MF_CARDS.MAX_TACTIC_SIZE) break;
      if (next.filter(x => x === c.id).length < copy) next.push(c.id);
    }
    if (next.length >= window.MF_CARDS.MAX_TACTIC_SIZE) break;
  }
  slot.cards = next; state.tacticDeck = slot.cards;
  saveGame(); playSfx("gift"); renderDeckView();
  showToast(`✨『${slot.name}』を合計 ${12 + next.length}枚で自動編成しました！`);
}

function resetDeckTo20() {
  const slot = window.MF_CARDS.ensureDeckSlots();
  slot.cards = [...window.MF_CARDS.DEFAULT_TACTIC_DECK]; state.tacticDeck = slot.cards;
  saveGame(); playSfx("switch"); renderDeckView();
  showToast(`⚖️『${slot.name}』を基本20枚に戻しました`);
}

function getOwnedCardCount() {
  const pool = window.MF_CARDS.ensurePool();
  return Object.keys(pool).filter(id => window.MF_CARDS.getCardLevel(id) > 0).length;
}
function getUnclaimedDexCount() {
  const owned = getOwnedCardCount();
  const claimed = state.claimedDexMilestones || [];
  return window.MF_CARDS.DEX_MILESTONES.filter(m => owned >= m.count && !claimed.includes(m.count)).length;
}

function resetDexFilters() {
  dexRarityFilter = "ALL";
  dexElFilter = "ALL";
  playSfx("tap");
  renderCardDexView();
}

 function renderCardDexView() {
  renderTopBar();
  const pool = window.MF_CARDS.ensurePool();
  const all = Object.values(pool);
  const ownedCnt = getOwnedCardCount();
  const claimed = state.claimedDexMilestones || [];
  const pct = Math.min(100, Math.round((ownedCnt / Math.max(1, all.length)) * 100));

  document.getElementById("dex-progress-bar").innerHTML = `
    <div class="top-row" style="margin-bottom:4px;">
      <strong>📚 カード収集率：${ownedCnt} / ${all.length}種（${pct}%）</strong>
      <button class="btn-xs btn-accent2" onclick="activeBannerId='card_pack'; switchView('gacha');">🃏 カードを引く</button>
    </div>
    <div class="gauge-bar"><div style="background:var(--accent); width:${pct}%;"></div></div>
    <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:7px;">
      ${window.MF_CARDS.DEX_MILESTONES.map(m => {
        const done = claimed.includes(m.count);
        const ready = ownedCnt >= m.count && !done;
        if (done) return `<span class="tag" style="background:#18b88a; color:#fff;">✓ ${m.count}種済</span>`;
        if (ready) return `<button class="btn-xs btn-accent2" onclick="claimDexMilestone(${m.count})">🎁 ${m.count}種達成 💎+${m.gems}</button>`;
        return `<span class="tag" style="opacity:0.65;">${m.count}種で💎+${m.gems}</span>`;
      }).join("")}
    </div>
  `;

  document.getElementById("dex-filter-tabs").innerHTML = ["ALL", "UR", "SSR", "SR", "R", "N"].map(r => {
    const isSel = dexRarityFilter === r;
    const urStyle = r === "UR" ? (isSel ? 'style="background:linear-gradient(90deg,#f59e0b,#ec4899); color:#fff; border-color:#fde047;"' : 'style="border-color:#f59e0b; color:#d97706;"') : "";
    return `
      <button class="btn-xs ${isSel ? "btn-primary" : ""}" ${urStyle} onclick="dexRarityFilter='${r}'; playSfx('tap'); renderCardDexView();">${r === "ALL" ? "全レア" : (r === "UR" ? "🌈 UR" : r)}</button>
    `;
  }).join("");

  const elBtns = [{ id: "ALL", label: "全属性" }, ...Object.values(window.MF_DATA?.ELEMENTS || {}).map(e => ({ id: e.id, label: e.icon }))];
  document.getElementById("dex-el-tabs").innerHTML = elBtns.map(b => `
    <button class="btn-xs ${dexElFilter === b.id ? "btn-accent2" : ""}" onclick="dexElFilter='${b.id}'; playSfx('tap'); renderCardDexView();">${b.label}</button>
  `).join("");

  const rarOrd = { UR: 0, SSR: 1, SR: 2, R: 3, N: 4 };
  const filtered = all
    .filter(c => {
      const effRar = getCardEffectiveRarity(c);
      return (dexRarityFilter === "ALL" || effRar === dexRarityFilter) && (dexElFilter === "ALL" || c.element === dexElFilter);
    })
    .sort((a, b) => (rarOrd[getCardEffectiveRarity(a)] ?? 9) - (rarOrd[getCardEffectiveRarity(b)] ?? 9));

  const gridEl = document.getElementById("dex-card-grid");
  if (filtered.length === 0) {
    gridEl.innerHTML = `
      <div class="card" style="grid-column:1 / -1; text-align:center; padding:16px; background:var(--surface-sub);">
        <div style="font-size:12px; font-weight:900; margin-bottom:8px;">該当するカードがありません</div>
        <button class="btn-xs btn-primary" onclick="resetDexFilters()">全条件リセットして表示</button>
      </div>
    `;
    return;
  }

  gridEl.innerHTML = filtered.map(c => {
    const lv = window.MF_CARDS.getCardLevel(c.id);
    const owned = lv > 0;
    const effRar = getCardEffectiveRarity(c);
    const isUr = effRar === "UR";
    const el = (window.MF_DATA?.ELEMENTS?.[c.element]) || { icon: "✨", name: "煌" };
    const urBadgeStyle = isUr ? 'style="background:linear-gradient(90deg,#f59e0b,#ec4899); color:#fff;"' : "";
    if (!owned) {
      return `
        <div class="dex-card locked ${isUr ? "is-ur" : ""}" ${isUr ? 'style="border-color:#f59e0b;"' : ""} onclick="openTacticCardDetail('${c.id}')">
          <div class="hc-top"><span class="tag" ${urBadgeStyle}>${effRar}</span><span>${el.icon} AP${c.cost}</span></div>
          <div style="font-size:26px; filter:grayscale(1) opacity(0.5); margin:5px 0;">${c.icon}</div>
          <div style="font-size:11px; font-weight:900;">🔒 ${escapeHtml(c.name)}</div>
          <div style="font-size:9px; color:var(--muted);">タップで性能確認</div>
        </div>
      `;
    }
    return `
      <div class="dex-card el-pat-${c.element} ${isUr ? "is-ur" : ""}" ${isUr ? 'style="border-color:#fde047; box-shadow:0 0 10px rgba(250,204,21,0.45);"' : ""} onclick="openTacticCardDetail('${c.id}')">
        <div class="hc-top"><span class="hc-cost">${c.cost}</span><span class="hc-type-pill" ${urBadgeStyle}>${effRar} Lv.${lv}</span></div>
        <div style="font-size:26px; margin:4px 0;">${c.icon}</div>
        <div class="hc-title">${escapeHtml(c.name)}</div>
        <div style="font-size:9.5px; color:#f2f4ff; margin-top:2px;">${escapeHtml(c.summary)}</div>
      </div>
    `;
  }).join("");
}


function claimDexMilestone(targetCount) {
  const m = window.MF_CARDS.DEX_MILESTONES.find(x => x.count === targetCount);
  if (!m || getOwnedCardCount() < m.count) return;
  state.claimedDexMilestones = state.claimedDexMilestones || [];
  if (state.claimedDexMilestones.includes(m.count)) return;
  state.claimedDexMilestones.push(m.count);
  state.gems += m.gems;
  saveGame(); playSfx("gift");
  if (typeof updateTabletBadge === "function") updateTabletBadge();
  renderCardDexView();
  showToast(`🎉 ${m.label}受取！💎結晶石+${m.gems}！`);
    }

// =========================================================
// ✨ 戦術カード全効果レベル強化エンジン（攻撃・回復・防壁・反撃・バフ・崩し・EX・弱体すべて同期）
// =========================================================
(function installFullCardLevelScaling() {
  if (!window.MF_CARDS) return;

  function getCardGrowthRates(card) {
    const isUr = typeof window.isUrCard === "function" ? window.isUrCard(card) : card?.rarity === "UR";
    if (isUr) return { main: 0.22, heal: 0.16, buff: 0.24, ex: 0.18, stag: 0.16, brk: 0.14 };
    const r = card?.rarity || "R";
    if (r === "SSR") return { main: 0.18, heal: 0.14, buff: 0.20, ex: 0.15, stag: 0.14, brk: 0.12 };
    if (r === "SR")  return { main: 0.15, heal: 0.12, buff: 0.17, ex: 0.12, stag: 0.12, brk: 0.10 };
    if (r === "R")   return { main: 0.12, heal: 0.10, buff: 0.14, ex: 0.10, stag: 0.10, brk: 0.08 };
    return { main: 0.10, heal: 0.08, buff: 0.12, ex: 0.08, stag: 0.08, brk: 0.06 };
  }

  function buildScaledSummary(base, sc, lv) {
    if (lv <= 1) return base.summary || "";
    const el = window.MF_DATA?.ELEMENTS?.[sc.element] || { icon: "✨", name: "" };
    const parts = [];

    if (sc.power) {
      const pct = Math.round(sc.power * 100);
      if (sc.guardBreakMult) {
        parts.push(`💥${el.name}崩し${sc.guardBreakMult.toFixed(2)}倍(${pct}%)`);
      } else {
        parts.push(`${el.icon}${el.name}${pct}%`);
      }
    }
    if (sc.healRatio) parts.push(`💚${Math.round(sc.healRatio * 100)}%回復`);
    if (sc.shield) parts.push(`🛡️防壁(${Math.round(sc.shield * 100)}%)`);
    if (sc.counterMult) parts.push(`🪞${Math.round(sc.counterMult * 100)}%反撃`);
    if (sc.nextAtkMult && sc.nextAtkMult > 1) parts.push(`🔥次撃${sc.nextAtkMult.toFixed(2)}倍`);
    if (sc.apGain) parts.push(`⚡AP+${sc.apGain}`);
    if (sc.draw) parts.push(`🃏${sc.draw}ドロー`);
    if (sc.shredTurns) parts.push(`🎯防御DOWN(${sc.shredTurns}T)`);
    if (sc.exGain) parts.push(`🌟EX+${sc.exGain}%`);

    return parts.join(" / ") || base.summary || "";
  }

  function computeScaledTacticCard(baseCard, lvInput) {
    if (!baseCard) return null;
    const lv = Math.max(1, Math.min(5, Number(lvInput || 1)));
    const step = lv - 1;
    const sc = { ...baseCard, level: lv };
    if (step === 0) return sc;

    const g = getCardGrowthRates(baseCard);

    if (baseCard.power) {
      sc.power = Number((baseCard.power * (1 + step * g.main)).toFixed(2));
    }
    if (baseCard.healRatio) {
      sc.healRatio = Math.min(1.0, Number((baseCard.healRatio * (1 + step * g.heal)).toFixed(2)));
    }
    if (baseCard.shield) {
      sc.shield = Number((baseCard.shield * (1 + step * g.main)).toFixed(2));
    }
    if (baseCard.counterMult) {
      sc.counterMult = Number((baseCard.counterMult * (1 + step * g.main)).toFixed(2));
    }
    if (baseCard.nextAtkMult && baseCard.nextAtkMult > 1) {
      const bonus = (baseCard.nextAtkMult - 1) * (1 + step * g.buff);
      sc.nextAtkMult = Number((1 + bonus).toFixed(2));
    }
    if (baseCard.stagger) {
      sc.stagger = Math.round(baseCard.stagger * (1 + step * g.stag));
    }
    if (baseCard.guardBreakMult) {
      sc.guardBreakMult = Number((baseCard.guardBreakMult * (1 + step * g.brk)).toFixed(2));
    }
    if (baseCard.exGain) {
      sc.exGain = Math.round(baseCard.exGain * (1 + step * g.ex));
    }
    if (baseCard.shredTurns && lv >= 4) {
      sc.shredTurns = baseCard.shredTurns + 1;
    }

    // AP回復・ドローのみの純粋支援札も強化で確実に恩恵が出るようEX加速を付与
    if (!baseCard.power && !baseCard.healRatio && !baseCard.shield && !baseCard.counterMult && !(baseCard.nextAtkMult > 1) && !baseCard.exGain) {
      sc.exGain = step * 8;
    }

    sc.summary = buildScaledSummary(baseCard, sc, lv);
    return sc;
  }

  function getLevelSafe(cardId) {
    if (typeof window.MF_CARDS.getCardLevel === "function") {
      return Math.max(1, Number(window.MF_CARDS.getCardLevel(cardId) || 1));
    }
    if (typeof state !== "undefined" && state) {
      const lv = state.cardLevels?.[cardId] ?? state.ownedCards?.[cardId] ?? 1;
      return Math.max(1, Math.min(5, Number(lv || 1)));
    }
    return 1;
  }

  // 1. getLeveledTacticCard を全効果強化版へ統一
  window.MF_CARDS.getLeveledTacticCard = function(cardId, overrideLv) {
    const pool = typeof window.MF_CARDS.ensurePool === "function"
      ? window.MF_CARDS.ensurePool()
      : (window.MF_CARDS.TACTIC_CARDS || {});
    const base = typeof cardId === "object" ? cardId : pool[cardId];
    if (!base) return null;
    const lv = overrideLv != null ? overrideLv : getLevelSafe(base.id);
    return computeScaledTacticCard(base, lv);
  };
  window.MF_CARDS.computeScaledTacticCard = computeScaledTacticCard;

  // 2. バトル出撃デッキ（buildActiveDeck）の全戦術カードへ全効果強化を確実に反映
  if (typeof window.MF_CARDS.buildActiveDeck === "function" && !window.MF_CARDS.buildActiveDeck._fullScaleHooked) {
    const origBuild = window.MF_CARDS.buildActiveDeck;
    window.MF_CARDS.buildActiveDeck = function() {
      const deck = origBuild.apply(this, arguments);
      if (!Array.isArray(deck)) return deck;
      const pool = window.MF_CARDS.TACTIC_CARDS || {};
      return deck.map(c => {
        if (!c || !c.id || !pool[c.id]) return c;
        if (c.isUlt || (c.charId && !String(c.ownerName || "").startsWith("戦術札"))) return c;
        const scaled = window.MF_CARDS.getLeveledTacticCard(c.id);
        return scaled ? { ...c, ...scaled } : c;
      });
    };
    window.MF_CARDS.buildActiveDeck._fullScaleHooked = true;
  }

  // 3. デッキ画面・図鑑のカードサマリー表記を強化後の実数値へリアルタイム同期
  function syncScaledSummariesInRoot(rootEl) {
    if (!rootEl) return;
    const pool = window.MF_CARDS.TACTIC_CARDS || {};
    rootEl.querySelectorAll(".deck-visual-card, .dex-card, [data-card-id]").forEach(tile => {
      let cid = tile.dataset?.cardId || "";
      if (!cid) {
        const trigger = tile.querySelector("[onclick*='openTacticCardDetail'], [onclick*='toggleDeckCard'], [onclick*='addCardToDeck']") || tile;
        const m = (trigger.getAttribute?.("onclick") || "").match(/['"]([a-zA-Z0-9_-]+)['"]/);
        if (m) cid = m[1];
      }
      if (!cid || !pool[cid]) return;

      const lv = getLevelSafe(cid);
      if (lv <= 1) return;
      const base = pool[cid];
      const scaled = window.MF_CARDS.getLeveledTacticCard(cid, lv);
      if (!scaled || !scaled.summary) return;

      const sumEl = tile.querySelector(".dvc-sum, .dex-sum, .tcg-sum");
      if (sumEl) {
        sumEl.textContent = scaled.summary;
        return;
      }
      // クラス名がない場合、元サマリー文字列と一致する要素を差し替え
      if (base.summary) {
        tile.querySelectorAll("div, span").forEach(el => {
          if (el.children.length === 0 && el.textContent.trim() === base.summary.trim()) {
            el.textContent = scaled.summary;
          }
        });
      }
    });
  }

  // 4. カード詳細モーダルに「現在Lvの全効果 ＆ 次Lvへの伸び幅」パネルを自動表示
  function buildStatComparisonHtml(cardId) {
    const pool = window.MF_CARDS.TACTIC_CARDS || {};
    const base = typeof cardId === "object" ? cardId : pool[cardId];
    if (!base) return "";

    const lv = getLevelSafe(base.id);
    const cur = computeScaledTacticCard(base, lv);
    const next = lv < 5 ? computeScaledTacticCard(base, lv + 1) : null;
    const rows = [];

    const pushRow = (icon, label, curVal, nextVal) => {
      rows.push(`
        <div style="display:flex; justify-content:space-between; align-items:center; padding:3px 0; border-bottom:1px dashed rgba(255,255,255,0.1); font-size:11px;">
          <span>${icon} ${label}</span>
          <strong>
            <span style="color:var(--accent);">${curVal}</span>
            ${nextVal && nextVal !== curVal ? ` <span style="color:#ffd13b;">▶ ${nextVal}</span>` : ""}
          </strong>
        </div>
      `);
    };

    if (cur.power) pushRow("⚔️", "攻撃倍率", `${Math.round(cur.power * 100)}%`, next ? `${Math.round(next.power * 100)}%` : null);
    if (cur.healRatio) pushRow("💚", "HP回復量", `${Math.round(cur.healRatio * 100)}%`, next ? `${Math.round(next.healRatio * 100)}%` : null);
    if (cur.shield) pushRow("🛡️", "結晶防壁強度", `${Math.round(cur.shield * 100)}%`, next ? `${Math.round(next.shield * 100)}%` : null);
    if (cur.counterMult) pushRow("🪞", "反撃倍率", `${Math.round(cur.counterMult * 100)}%`, next ? `${Math.round(next.counterMult * 100)}%` : null);
    if (cur.nextAtkMult > 1) pushRow("🔥", "次撃バフ倍率", `${cur.nextAtkMult.toFixed(2)}倍`, next ? `${next.nextAtkMult.toFixed(2)}倍` : null);
    if (cur.stagger) pushRow("💫", "体勢崩し値", `${cur.stagger}`, next ? `${next.stagger}` : null);
    if (cur.guardBreakMult) pushRow("💥", "装甲貫通倍率", `${cur.guardBreakMult.toFixed(2)}倍`, next ? `${next.guardBreakMult.toFixed(2)}倍` : null);
    if (cur.exGain || next?.exGain) pushRow("🌟", "EXゲージ獲得", `+${cur.exGain || 0}%`, next ? `+${next.exGain || 0}%` : null);
    if (cur.shredTurns) pushRow("🎯", "防御DOWN持続", `${cur.shredTurns}ターン`, next ? `${next.shredTurns}ターン` : null);
    if (cur.apGain) pushRow("⚡", "AP即時還元", `+${cur.apGain}`, null);
    if (cur.draw) pushRow("🃏", "手札ドロー", `${cur.draw}枚`, null);

    if (rows.length === 0) return "";
    return `
      <div class="mf-card-scale-box" style="background:var(--surface-sub); border:1.5px solid var(--border); border-radius:10px; padding:8px 10px; margin:8px 0; text-align:left;">
        <div style="font-size:11px; font-weight:900; margin-bottom:4px; color:#ffd13b;">
          📊 強化ステータス詳細（現在 Lv.${lv}${next ? ` ▶ 次 Lv.${lv + 1}` : "・MAX"}）
        </div>
        ${rows.join("")}
      </div>
    `;
  }

  function injectCardModalScaling(cardOrId) {
    const modal = document.querySelector(".modal-overlay.active");
    if (!modal) return;
    const pool = window.MF_CARDS.TACTIC_CARDS || {};
    const base = typeof cardOrId === "object" ? cardOrId : pool[cardOrId];
    if (!base || !base.id || !pool[base.id]) return;

    const lv = getLevelSafe(base.id);
    const scaled = computeScaledTacticCard(base, lv);

    // モーダル内の元サマリー表記を強化後へ置換
    if (lv > 1 && base.summary && scaled.summary) {
      modal.querySelectorAll("div, span, strong").forEach(el => {
        if (el.children.length === 0 && el.textContent.includes(base.summary)) {
          el.textContent = el.textContent.replace(base.summary, scaled.summary);
        }
      });
    }

    const box = modal.querySelector(".modal-box");
    if (!box) return;
    box.querySelectorAll(".mf-card-scale-box").forEach(el => el.remove());

    const html = buildStatComparisonHtml(base);
    if (!html) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    const panel = wrap.firstElementChild;

    // 強化ボタンの直前（なければ末尾）に差し込む
    const upgBtn = Array.from(box.querySelectorAll("button")).find(b => /強化|レベルアップ|Lv\./.test(b.textContent || ""));
    if (upgBtn && upgBtn.parentNode) upgBtn.parentNode.insertBefore(panel, upgBtn);
    else box.appendChild(panel);
  }

  function attachDisplayHooks() {
    [
      { fn: "renderDeckView",    root: () => document.getElementById("view-deck") },
      { fn: "renderCardDexView", root: () => document.getElementById("view-card_dex") }
    ].forEach(({ fn, root }) => {
      if (typeof window[fn] === "function" && !window[fn]._scaleSyncHooked) {
        const orig = window[fn];
        window[fn] = function() {
          const r = orig.apply(this, arguments);
          setTimeout(() => syncScaledSummariesInRoot(root()), 0);
          return r;
        };
        window[fn]._scaleSyncHooked = true;
      }
    });

    ["openTacticCardDetail", "openCardDetailModal"].forEach(fn => {
      if (typeof window[fn] === "function" && !window[fn]._scaleModalHooked) {
        const orig = window[fn];
        window[fn] = function(cardOrId) {
          const r = orig.apply(this, arguments);
          setTimeout(() => injectCardModalScaling(cardOrId), 0);
          return r;
        };
        window[fn]._scaleModalHooked = true;
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(attachDisplayHooks, 90));
  } else {
    setTimeout(attachDisplayHooks, 90);
  }
})();
