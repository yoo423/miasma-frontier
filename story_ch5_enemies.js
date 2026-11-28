// =========================================================
// 🌊 第5章『水没ネオン街・アクア・メトロポリス』敵データ＆画像登録
//   ※ assets/ に画像ファイルがある場合は自動表示、未配置時は絵文字フォールバック
// =========================================================
(function registerChapter5Enemies() {
  const CH5_ENEMIES = [
    {
      id: "abyss_tentacle",
      name: "深海触手・アビス・テンタクル",
      rank: "RANK B",
      emoji: "🐙",
      image: "assets/abyss_tentacle.jpg",
      isBoss: false,
      isRadiant: false,
      maxHp: 2200,
      atk: 190,
      maxStagger: 85,
      recPower: 1450,
      parts: [
        { name: "発光吸盤", hpRatio: 0.22, drop: "深海結晶" }
      ],
      rewards: {
        gems: 55,
        credits: 8500,
        books: 14,
        cores: 3,
        tickets: 1,
        rankExp: 35,
        activityPt: 15
      }
    },
    {
      id: "abyss_kraken",
      name: "主霧獣『アビス・クラーケン』",
      rank: "BOSS",
      emoji: "🦑",
      image: "assets/abyss_kraken.jpg",
      isBoss: true,
      isRadiant: false,
      maxHp: 7800,
      atk: 310,
      maxStagger: 160,
      recPower: 2600,
      parts: [
        { name: "深淵の巨腕", hpRatio: 0.24, drop: "深海結晶" },
        { name: "発光コア",   hpRatio: 0.20, drop: "純度100%アーク・プリズム" }
      ],
      rewards: {
        gems: 140,
        credits: 18000,
        books: 26,
        cores: 7,
        tickets: 2,
        rankExp: 70,
        activityPt: 25
      }
    },
    {
      id: "radiant_kraken",
      name: "【融光種】深淵の融光海王",
      rank: "RADIANT",
      emoji: "👑",
      image: "assets/radiant_kraken.jpg",
      isBoss: true,
      isRadiant: true,
      maxHp: 14500,
      atk: 430,
      maxStagger: 220,
      recPower: 3800,
      parts: [
        { name: "融光触手冠", hpRatio: 0.25, drop: "純度100%アーク・プリズム" },
        { name: "深層炉心核", hpRatio: 0.22, drop: "深海結晶" }
      ],
      rewards: {
        gems: 260,
        credits: 32000,
        books: 42,
        cores: 12,
        tickets: 3,
        rankExp: 120,
        activityPt: 40
      }
    }
  ];

  function applyCh5Enemies() {
    if (!window.MF_DATA) return;
    window.MF_DATA.ENEMIES = window.MF_DATA.ENEMIES || [];
    CH5_ENEMIES.forEach(en => {
      const idx = window.MF_DATA.ENEMIES.findIndex(x => x && x.id === en.id);
      if (idx >= 0) {
        window.MF_DATA.ENEMIES[idx] = { ...window.MF_DATA.ENEMIES[idx], ...en };
      } else {
        window.MF_DATA.ENEMIES.push(en);
      }
    });

    // MF_SPRITES.enemyHTML が未定義または画像非対応の場合の安全な補完
    window.MF_SPRITES = window.MF_SPRITES || {};
    if (typeof window.MF_SPRITES.enemyHTML !== "function") {
      window.MF_SPRITES.enemyHTML = function(en, mode = "stage") {
        const safeName = typeof escapeHtml === "function" ? escapeHtml(en.name || "") : (en.name || "");
        const emo = en.emoji || "👾";
        const src = en.image || `assets/${en.id}.jpg`;
        const sizeStyle = mode === "thumb"
          ? "width:52px; height:52px; border-radius:10px; overflow:hidden; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.25); flex-shrink:0;"
          : "width:100%; height:100%; display:flex; align-items:center; justify-content:center;";
        const fontSz = mode === "thumb" ? "26px" : "64px";
        return `
          <div style="${sizeStyle}">
            <img src="${src}" alt="${safeName}"
                 style="width:100%; height:100%; object-fit:contain;"
                 onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
            <span style="display:none; font-size:${fontSz}; line-height:1;">${emo}</span>
          </div>
        `;
      };
    }
  }

  applyCh5Enemies();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyCh5Enemies);
  }
})();
