// ============================================================
// Traditional Chinese (zh-TW) Locale Pack — Game Systems (UNDELIVERED 2232)
// Registers under DanmakuProto.i18n.registerLocale('zh-TW', 'systems', ...)
// ============================================================
(function (NS) {
'use strict';

if (!NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

// Shared formatters for frame implicits & unique mod fallback lookup
const IMPLICIT_FMTS = {
  moveSpeed: (v) => `移動速度增加 ${v}%`,
  dodgeCooldownEff: (v) => `閃避冷卻回復速度增加 ${v}%`,
  dodgeInvuln: (v) => `閃避無敵時間增加 ${v}%`,
  maxEnergy: (v) => `最大能量增加 ${v}%`,
  energyRegen: (v) => `能量回復增加 ${v}%`,
  maxHp: (v) => `最大生命增加 ${v}%`,
  lifeRegenPctPerSec: (v) => `每秒回復 ${v}% 最大生命`,
};

function formatFrameImplicit(defaultId, v) {
  if (v && typeof v === 'object' && v.id) {
    const fn = IMPLICIT_FMTS[v.id];
    if (fn) return fn(v.value);
    return `${v.id}: ${v.value}`;
  }
  const fn = IMPLICIT_FMTS[defaultId];
  return fn ? fn(v) : String(v);
}

NS.i18n.registerLocale('zh-TW', 'systems', {
  // ----------------------------------------------------------
  // Skill Tree Themes (SKILL_THEMES)
  // ----------------------------------------------------------
  themes: {
    gun_dodge: '機槍 / 閃避',
    melee_parry: '近戰 / 彈反',
    dot_sustain: '持續傷害 / 續戰 / 回復',
    boundary_12: '邊界軸 12 點鐘方向',
    boundary_4: '邊界軸 4 點鐘方向',
    boundary_8: '邊界軸 8 點鐘方向',
  },

  // ----------------------------------------------------------
  // Damage Types (DAMAGE_TYPES)
  // ----------------------------------------------------------
  damageTypes: {
    physical: '物理',
    explosive: '爆破',
    em: '電磁',
    thermal: '熱能',
  },

  // ----------------------------------------------------------
  // Core Attributes (ATTRIBUTE_DEFS)
  // ----------------------------------------------------------
  attributes: {
    calc: {
      label: '運算',
      desc: '每 5 點使閃避冷卻回復速度增加 1% / 每 10 點使所有攻擊速度增加 1%',
    },
    drive: {
      label: '驅動',
      desc: '每 5 點使最大能量 +5 / 每 10 點使能量回復增加 1%',
    },
    circ: {
      label: '循環',
      desc: '每 5 點使最大生命 +5 / 每 10 點使軀幹傷害增加 1%',
    },
  },

  // ----------------------------------------------------------
  // Equipment Slots (EQUIP_SLOTS + main/sub)
  // ----------------------------------------------------------
  slots: {
    weapon1: '武器 1',
    weapon2: '武器 2',
    wing: '翼',
    booster: '推進器',
    core: '系統核心',
    main: '主武器',
    sub: '機槍',
  },

  slotShort: {
    weapon1: '武器 1（主武器）',
    weapon2: '武器 2（機槍）',
    wing: '翼',
    booster: '推進器',
    core: '系統核心',
  },

  // ----------------------------------------------------------
  // Main & Auto Gun Weapons (MAIN_WEAPON_CATALOG + EQUIPMENT_CATALOG)
  // ----------------------------------------------------------
  weapons: {
    saber: {
      name: '光劍 (SABER)',
      shortName: '光劍',
      categoryLabel: '近戰攻擊（主武器）',
      damageTypeLabel: '物理傷害',
      desc: '【近戰攻擊 / 主武器欄位】向前方揮出廣範圍弧形斬擊，造成物理傷害。對破防狀態的敵人造成巨額傷害。',
      flavor: '「刀刃崩口就換一把。真正重要的是能踏步追擊的雙腿。」（驅動部門試作備忘 / 4,813,550 天前）',
    },
    beam: {
      name: '光束 (BEAM)',
      shortName: '光束',
      categoryLabel: '熱能武器（主武器欄位）',
      damageTypeLabel: '熱能傷害',
      desc: '【熱能武器 / 主武器欄位】按住攻擊鍵持續消耗能量，朝游標或鎖定目標投射熱能區域光束。區域內的敵人每秒承受熱能傷害，離開後迅速衰減。',
      flavor: '「只要照門對準了，裝甲厚度就毫無意義。」（循環部門熱力學班 / 4,813,210 天前）',
    },
    rifle: {
      name: '步槍 (RIFLE)',
      shortName: '步槍',
      categoryLabel: '機槍',
      damageTypeLabel: '物理傷害',
      desc: '【初始裝備 / 機槍 / 自動射擊】無論鎖定或游標位置，自動朝最近的敵人射擊，造成物理傷害。',
      flavor: '「最古老、最可靠的實彈武器。直到最後一發都不會背叛你。」（整備班長谷本 / 4,812,774 天前）',
    },
    missile_pod: {
      name: '飛彈 (MISSILE)',
      shortName: '飛彈',
      categoryLabel: '機槍',
      damageTypeLabel: '爆破傷害',
      desc: '【機槍 / 自動射擊】自動將整個彈匣多重鎖定範圍內的敵人並齊射（僅有單一敵人時集中全數彈頭），造成爆破傷害。',
      flavor: '「這顆導引晶片是我親手調校的，要好好愛惜喔。」（年輕整備員森田 / 4,813,041 天前）',
    },
    pulse_emitter: {
      name: '脈衝 (PULSE)',
      shortName: '脈衝',
      categoryLabel: '機槍',
      damageTypeLabel: '電磁傷害',
      desc: '【機槍 / 自動射擊】當敵人進入射程時，自動於機體周圍釋放圓形衝擊波，造成電磁傷害。',
      flavor: '「在零距離擊發的話，視野會瞬間染成一片蔚藍。不過，也只有這玩意能讓那位鋼鐵前輩閉嘴。」（3,910,204 天前）',
    },
  },

  // ----------------------------------------------------------
  // Frame Equipment (FRAME_EQUIPMENT_CATALOG + FRAME_IMPLICIT_DEFS)
  // ----------------------------------------------------------
  frames: {
    wing_std: {
      name: '翼裝機架',
      shortName: '翼',
      slotLabel: '翼',
      categoryLabel: '翼（機架）',
      desc: '掌管機體姿態控制與氣動平衡的標準翼部組件。透過裝備詞綴強化機動力與戰鬥性能。',
      flavor: '「為了劃破無人試驗空域而切削成形的標準氣動機架。」',
      implicitLabel: '移動速度 / 閃避冷卻回復速度',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeCooldownEff: IMPLICIT_FMTS.dodgeCooldownEff,
      },
    },
    wing_aero: {
      name: '氣動刃翼',
      shortName: '氣動翼',
      slotLabel: '翼',
      categoryLabel: '翼（機架）',
      desc: '專為高機動戰鬥設計的銳角後掠翼，蘊含多樣化的技能屬性加成。',
      flavor: '「軌道設施裡並沒有風，但這道後掠翼緣證明了還有人記得天空。」（4,812,600 天前）',
      implicitLabel: '移動速度 / 閃避無敵時間',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeInvuln: IMPLICIT_FMTS.dodgeInvuln,
      },
    },
    booster_std: {
      name: '推力推進器',
      shortName: '推進器',
      slotLabel: '推進器',
      categoryLabel: '推進器（機架）',
      desc: '高輸出推進組件，蘊含閃避、能量循環與攻擊速度等多種加成。',
      flavor: '「過熱警示燈？太刺眼了，所以我拿膠帶貼起來了。」（整備班長谷本 / 4,812,415 天前）',
      implicitLabel: '最大能量 / 能量回復',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    booster_ion: {
      name: '離子推進組件',
      shortName: '離子推進器',
      slotLabel: '推進器',
      categoryLabel: '推進器（機架）',
      desc: '高效率離子推進器，適合應對後期持久戰的機架裝備。',
      flavor: '「專為長距離宇宙航行打造的高效率推進器。即使歷經 ****** 天，輸出依然分毫不減。」',
      implicitLabel: '最大能量 / 能量回復',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    core_std: {
      name: '系統核心',
      shortName: '系統核心',
      slotLabel: '系統核心',
      categoryLabel: '系統核心（機架）',
      desc: '統合機體運算、循環與驅動的中樞核心，蘊含多項強力加成。',
      flavor: '「原本是為了與駕駛員心跳同步而造的中央爐心，如今只在寂靜中規律脈動。」',
      implicitLabel: '最大生命 / 每秒生命回復',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
    core_quantum: {
      name: '量子核心',
      shortName: '量子核心',
      slotLabel: '系統核心',
      categoryLabel: '系統核心（機架）',
      desc: '次世代運算核心組件，能全面拔升機架各項性能的核心裝備。',
      flavor: '「從前任考官殘骸中回收的量子核心，至今仍帶著微弱餘溫。」（1,408,992 天前）',
      implicitLabel: '最大生命 / 每秒生命回復',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
  },

  // ----------------------------------------------------------
  // Weapon MOD Catalog (MOD_CATALOG — all 22 entries)
  // ----------------------------------------------------------
  mods: {
    multishot: {
      name: '多重射擊',
      summary: '觸發額外攻擊（機槍：額外 +1 發 / 熱能武器：副光束 / 光劍：於背後追加一次近戰攻擊）。',
      flavor: '「一發不夠的話，就同時打兩發。簡單粗暴，卻是最強的運算解。」',
    },
    split: {
      name: '分裂',
      summary: '命中時，朝周圍最多 3 名敵人射出 1/4 威力的微型彈頭。',
      flavor: '「撞擊後四散的破片，在掃蕩狹窄試驗區段時表現堪稱完美。」',
    },
    enlarge: {
      name: '範圍擴大 L',
      summary: '攻擊範圍與射程更多 75%。',
      flavor: '「用老虎鉗硬把輸出限位銷拔掉的擴張模組。」（整備班長谷本 / 4,812,512 天前）',
    },
    small_enlarge: {
      name: '範圍擴大 S',
      summary: '攻擊範圍與射程更多 32%。',
      flavor: '「體積雖小卻不容小覷，塞進空餘槽位就能讓攻擊距離截然不同。」',
    },
    big_magazine: {
      name: '大型彈匣 L',
      summary: '彈匣容量更多 45%。',
      flavor: '「供彈鏈卡住了？敲兩下就會順了。」（4,812,660 天前）',
    },
    mini_magazine: {
      name: '大型彈匣 S',
      summary: '彈匣容量更多 20%。',
      flavor: '「在現場粗暴焊接上去的改裝備用彈匣。」',
    },
    fast_reload: {
      name: '快速裝填 L',
      summary: '裝填速度更多 45%。',
      flavor: '「把退彈簧加倍強化過。手指要是被夾進去，骨頭會當場斷掉。」',
    },
    quick_reload: {
      name: '快速裝填 S',
      summary: '裝填速度更多 20%。',
      flavor: '「在高階試煉中，哪怕零點幾秒的裝填破綻都足以致命。」',
    },
    smooth: {
      name: '流暢運作',
      summary: '攻擊速度更多 20%。',
      flavor: '「來自 ****** 天前的潤滑規格，不知為何至今依然滑順如新。」',
    },
    impact: {
      name: '重擊',
      summary: '傷害更多（S：12% / M：26% / L：45%）。',
      flavor: '「剃除一切多餘迴路，只剩下純粹破壞輸出的高密度鐵塊。」',
    },
    crusher: {
      name: '粉碎者',
      summary: '軀幹傷害更多 40% / 破防倍率更多 30%。',
      flavor: '「專為轟開 21 號（STEEL）防禦而打造的破陣模組。」（3,420,115 天前）',
    },
    condenser: {
      name: '電容器',
      summary: '能量消耗更少（S：12% / M：26% / L：45%）。',
      flavor: '「循環部門引以為傲的傑作，能回收廢熱與多餘電流。」',
    },
    catalyst: {
      name: '催化劑',
      summary: '異常狀態賦予機率更多 50% / 異常狀態累積效率更多 30%。',
      flavor: '「能將結構疲勞加速數倍的危險觸媒，務必謹慎操作。」',
    },
    overclock: {
      name: '超頻',
      summary: '傷害更多 28% / 攻擊速度更多 10%。',
      flavor: '「持續以額定時脈 140% 驅動。要是開始冒煙，代表你抽到特挑品了。」',
    },
    velocity: {
      name: '高速彈道',
      summary: '傷害更多 26% / 彈速更多 35%。',
      flavor: '「初速即是王道。只要打得夠快，就能在敵方閃避演算法反應前貫穿目標。」（運算部門火力班 / 4,813,102 天前）',
    },
    thermal_core: {
      name: '熱能核心',
      summary: '熱能傷害更多 32% / 熱能區域寬度更多 15%。',
      flavor: '「改裝自 17 號（HEATER）核心藍圖的高溫模組。」',
    },
    inferno: {
      name: '煉獄',
      summary: '熱能傷害加速更多 35% / 熱能傷害持續時間 +0.8 秒。',
      flavor: '「一旦點燃，在目標化為灰燼之前，烈焰絕不熄滅。」',
    },
    meltdown: {
      name: '熔毀',
      summary: '對承受熱能傷害的敵人賦予熔毀（承受傷害更多 22%）/ 熱能傷害更多 18%。',
      flavor: '「能即時改寫裝甲熔點數據的禁忌溫控元件。」',
    },
    heatsink: {
      name: '散熱器',
      summary: '熱能武器能量消耗更少 28% / 射程更多 12%。',
      flavor: '「至少把握柄周圍的廢熱排掉，否則整台機體都會熔毀。」',
    },
    precision: {
      name: '精準',
      summary: '暴擊率更多 60%。',
      flavor: '「能在 0.001 秒內算出弱點座標的要害解析晶片。」',
    },
    deadly_edge: {
      name: '致命鋒刃',
      summary: '暴擊倍率更多 35%。',
      flavor: '「在貫穿要害的瞬間進一步放大衝擊波的驅動組件。」',
    },
    pinpoint: {
      name: '要害鎖定',
      summary: '基礎暴擊率 +2.5% / 暴擊倍率更多 20%。',
      flavor: '「從 88 號（SHOOTING STAR）模擬戰紀錄中萃取出的精密瞄準核心。」（418,100 天前）',
    },
  },

  // ----------------------------------------------------------
  // MOD Filter Categories (MOD_FILTER_CATEGORIES)
  // ----------------------------------------------------------
  modCategories: {
    all: '全部',
    damage: '火力 / 軀幹',
    speed_area: '速度 / 範圍',
    ammo: '彈匣 / 裝填 / 能量',
    thermal: '熱能武器（熱能 / 熔毀 / 加速）',
    special: '特殊（多重射擊 / 分裂 / 異常狀態）',
  },

  // ----------------------------------------------------------
  // MOD Effect Labels (MOD_EFFECT_LABELS + IRREGULAR_INVERT_POOL)
  // ----------------------------------------------------------
  modEffectLabels: {
    damageMorePct: '傷害',
    attackSpeedMorePct: '攻擊速度',
    areaMorePct: '攻擊範圍',
    rangeMorePct: '射程',
    bulletSpeedMorePct: '彈速',
    magazineMorePct: '彈匣容量',
    reloadSpeedMorePct: '裝填速度',
    postureMorePct: '軀幹傷害',
    breakDamageMorePct: '破防倍率',
    energyCostLessPct: '能量消耗',
    thermalDamageMorePct: '熱能傷害',
    heatWidthMorePct: '熱能區域寬度',
    heatSpeedMorePct: '熱能傷害加速',
    heatEnergyCostLessPct: '熱能武器能量消耗',
    heatDecayBonusSec: '熱能傷害持續時間',
    meltdownVulnPct: '熔毀承受傷害',
    ailmentChanceMorePct: '異常狀態賦予機率',
    ailmentBuildupMorePct: '異常狀態累積效率',
    critChanceMorePct: '暴擊率',
    critMultMorePct: '暴擊倍率',
    baseCritChanceAddPct: '基礎暴擊率',
  },

  // ----------------------------------------------------------
  // Crafting Patches (PATCH_CATALOG — all 5 entries)
  // ----------------------------------------------------------
  patches: {
    modify: {
      name: '修改補丁',
      shortName: '修改',
      desc: '保留所選詞綴的階級，將其替換為另一種詞綴類型。',
      detail: '維持當前階級，將所選詞綴重擲為其他可用類型。',
      flavor: '「不喜歡這條特性？改寫掉就是了。反正也沒人會再看規格書了。」（整備班長谷本 / 4,812,110 天前）',
    },
    adjust: {
      name: '調整補丁',
      shortName: '調整',
      desc: '保留所選詞綴的階級與類型，重新擲骰該詞綴的數值。',
      detail: '維持階級與詞綴類型，於該階級區間內重擲數值。',
      flavor: '「明明是同一條迴路，只點上一小滴焊錫，輸出就能多擠出幾個百分點。」（4,812,308 天前）',
    },
    improve: {
      name: '改善補丁',
      shortName: '改善',
      desc: '有機率使所選詞綴提升 1 個階級。階級越低成功率越高，最高可提升至階級 1。',
      detail: '成功時將所選詞綴提升 1 個階級（最高階級 1）。',
      flavor: '「強行把迴路拉升至高階規格的應急補丁。失敗了可別哭鼻子。」（4,811,940 天前）',
    },
    add: {
      name: '追加補丁',
      shortName: '追加',
      desc: '有機率為裝備追加 1 條新詞綴。既有詞綴越少成功率越高，最多可追加至 6 條詞綴。',
      detail: '成功時隨機新增 1 條詞綴（總計最多 6 條詞綴）。',
      flavor: '「有空端子就給它塞滿。我們從來沒有餘裕把空間留白。」（4,812,005 天前）',
    },
    expand: {
      name: '擴容補丁',
      shortName: '擴容',
      desc: '有機率為武器增加 1 格 MOD 插槽。格數越少成功率越高，最多可擴容至 12 格。',
      detail: '成功時於武器 MOD 盤面解鎖額外 1 格（總計最多 12 格）。',
      flavor: '「保固？早就過期幾百萬年了。只有撬開第三排還能活下來的機架才准帶回來。」（整備班長谷本 / 4,811,880 天前）',
    },
  },

  // ----------------------------------------------------------
  // Equipment Affixes (EQUIP_AFFIX_POOL — all 48 entries)
  // ----------------------------------------------------------
  affixes: {
    localBaseDamagePct: { label: '基礎攻擊力', fmt: (v) => `基礎攻擊力 +${v}%` },
    localBaseSpeedPct: { label: '基礎攻擊速度', fmt: (v) => `基礎攻擊速度 +${v}%` },
    maxHp: { label: '最大生命', fmt: (v) => `最大生命增加 ${v}%` },
    maxEnergy: { label: '最大能量', fmt: (v) => `最大能量增加 ${v}%` },
    energyRegen: { label: '能量回復', fmt: (v) => `能量回復增加 ${v}%` },
    allDamage: { label: '所有傷害', fmt: (v) => `所有傷害增加 ${v}%` },
    meleeDamage: { label: '近戰傷害', fmt: (v) => `近戰傷害增加 ${v}%` },
    gunDamage: { label: '機槍傷害', fmt: (v) => `機槍傷害增加 ${v}%` },
    rifleDamage: { label: '步槍傷害', fmt: (v) => `步槍傷害增加 ${v}%` },
    missileDamage: { label: '飛彈傷害', fmt: (v) => `飛彈傷害增加 ${v}%` },
    pulseDamage: { label: '脈衝傷害', fmt: (v) => `脈衝傷害增加 ${v}%` },
    thermalDamage: { label: '熱能傷害', fmt: (v) => `熱能傷害增加 ${v}%` },
    physicalDamage: { label: '物理傷害', fmt: (v) => `物理傷害增加 ${v}%` },
    explosiveDamage: { label: '爆破傷害', fmt: (v) => `爆破傷害增加 ${v}%` },
    emDamage: { label: '電磁傷害', fmt: (v) => `電磁傷害增加 ${v}%` },
    allAttackSpeed: { label: '所有攻擊速度', fmt: (v) => `所有攻擊速度增加 ${v}%` },
    gunAttackSpeed: { label: '機槍攻擊速度', fmt: (v) => `機槍攻擊速度增加 ${v}%` },
    meleeSpeed: { label: '近戰攻擊速度', fmt: (v) => `近戰攻擊速度增加 ${v}%` },
    allAttackArea: { label: '所有攻擊範圍', fmt: (v) => `所有攻擊範圍增加 ${v}%` },
    meleeRange: { label: '近戰射程', fmt: (v) => `近戰射程增加 ${v}%` },
    meleeArc: { label: '近戰斬擊角度', fmt: (v) => `近戰斬擊角度增加 ${v}%` },
    gunRange: { label: '機槍射程', fmt: (v) => `機槍射程增加 ${v}%` },
    gunArea: { label: '機槍攻擊範圍', fmt: (v) => `機槍攻擊範圍增加 ${v}%` },
    allProjectileSpeed: { label: '所有彈速', fmt: (v) => `所有彈速增加 ${v}%` },
    magazineSize: { label: '彈匣容量', fmt: (v) => `彈匣容量增加 ${v}%` },
    reloadSpeed: { label: '裝填速度', fmt: (v) => `裝填速度增加 ${v}%` },
    freeAmmoChancePct: { label: '免耗彈機率', fmt: (v) => `${v}% 機率不消耗彈藥` },
    instantReloadChancePct: { label: '即時裝填機率', fmt: (v) => `${v}% 機率立即裝填` },
    postureDamage: { label: '軀幹傷害', fmt: (v) => `軀幹傷害增加 ${v}%` },
    breakDamageMult: { label: '破防倍率', fmt: (v) => `破防倍率增加 ${v}%` },
    dodgeCooldownEff: { label: '閃避冷卻回復速度', fmt: (v) => `閃避冷卻回復速度增加 ${v}%` },
    dodgeInvuln: { label: '閃避無敵時間', fmt: (v) => `閃避無敵時間增加 ${v}%` },
    moveSpeed: { label: '移動速度', fmt: (v) => `移動速度增加 ${v}%` },
    shieldDiameter: { label: '護盾直徑', fmt: (v) => `護盾直徑 +${v}` },
    dmgReductionPct: { label: '傷害減免', fmt: (v) => `傷害減免 +${v}%` },
    lifeRegenPctPerSec: { label: '每秒生命回復', fmt: (v) => `每秒回復 ${v}% 最大生命` },
    repairHealAmount: { label: '修復回復量', fmt: (v) => `修復回復量增加 ${v}%` },
    meleeLeechPct: { label: '近戰生命偷取', fmt: (v) => `將 ${v}% 近戰傷害偷取為生命` },
    ailmentAvoidChancePct: { label: '異常狀態迴避率', fmt: (v) => `異常狀態迴避率 +${v}%` },
    ailmentThresholdIncPct: { label: '異常狀態門檻', fmt: (v) => `異常狀態門檻增加 ${v}%` },
    traumaChancePct: { label: '外傷機率', fmt: (v) => `外傷機率 +${v}%` },
    magnetChancePct: { label: '磁化機率', fmt: (v) => `磁化機率 +${v}%` },
    aftershockChancePct: { label: '餘波機率', fmt: (v) => `餘波機率 +${v}%` },
    critChance: { label: '暴擊率', fmt: (v) => `暴擊率增加 ${v}%` },
    critMultiplier: { label: '暴擊倍率', fmt: (v) => `暴擊倍率增加 ${v}%` },
    attrCalc: { label: '運算', fmt: (v) => `運算 +${v}` },
    attrDrive: { label: '驅動', fmt: (v) => `驅動 +${v}` },
    attrCirc: { label: '循環', fmt: (v) => `循環 +${v}` },
  },

  // ----------------------------------------------------------
  // Mission Key Downsides (KEY_DOWNSIDE_POOL — all 16 entries)
  // ----------------------------------------------------------
  keyDownsides: {
    enemyHpPct: { label: '敵人生命', fmt: (v) => `敵人生命 +${v}%` },
    enemyDamagePct: { label: '敵人傷害', fmt: (v) => `敵人傷害 +${v}%` },
    enemyPosturePct: { label: '敵人軀幹值', fmt: (v) => `敵人軀幹值 +${v}%` },
    enemySpawnPct: { label: '敵人生成數量與頻率', fmt: (v) => `敵人生成數量與頻率 +${v}%` },
    enemyAilmentPct: {
      label: '敵人異常狀態機率與累積效率',
      fmt: (v) => {
        const buildup = Math.min(500, Math.round((Number(v) * 500) / 55));
        return `敵人異常狀態機率 +${v}% / 累積效率 +${buildup}%`;
      },
    },
    enemySpeedPct: { label: '敵人移動與彈速', fmt: (v) => `敵人移動與彈速 +${v}%` },
    enemyDrAddPct: { label: '敵人傷害減免', fmt: (v) => `敵人傷害減免 +${v}%` },
    enemyCritChancePct: { label: '敵人暴擊率', fmt: (v) => `敵人暴擊率增加 ${v}%` },
    enemyCritMultAddPct: { label: '敵人暴擊倍率', fmt: (v) => `敵人暴擊倍率 +${v}%` },
    playerDamageLessPct: { label: '玩家傷害更少', fmt: (v) => `玩家傷害更少 ${v}%` },
    playerDamageTakenMorePct: { label: '玩家承受傷害更多', fmt: (v) => `玩家承受傷害更多 ${v}%` },
    playerGuardRateSubPct: { label: '玩家防禦減傷率降低', fmt: (v) => `玩家防禦減傷率 -${v}%` },
    playerDrSubPct: { label: '玩家傷害減免降低', fmt: (v) => `玩家傷害減免 -${v}%` },
    playerBreakMultLessPct: { label: '玩家破防倍率更少', fmt: (v) => `玩家破防倍率更少 ${v}%` },
    playerRecoveryLessPct: { label: '玩家生命回復更少', fmt: (v) => `玩家生命回復更少 ${v}%` },
    playerCritChanceLessPct: { label: '玩家暴擊率更少', fmt: (v) => `玩家暴擊率更少 ${v}%` },
  },

  // ----------------------------------------------------------
  // Mission Key Upsides (KEY_UPSIDE_POOL — all 17 entries)
  // ----------------------------------------------------------
  keyUpsides: {
    modDropPct: { label: 'MOD 掉落率', fmt: (v) => `MOD 掉落率 +${v}%` },
    goldGainPct: { label: '金幣獲得量', fmt: (v) => `金幣獲得量 +${v}%` },
    equipDropPct: { label: '裝備掉落率', fmt: (v) => `裝備掉落率 +${v}%` },
    xpGainPct: { label: '經驗值獲得量', fmt: (v) => `經驗值獲得量 +${v}%` },
    patchDropPct: { label: '補丁獲得量', fmt: (v) => `補丁獲得量 +${v}%` },
    keyDropPct: { label: '金鑰獲得量', fmt: (v) => `金鑰獲得量 +${v}%` },
    playerDamagePct: { label: '玩家傷害', fmt: (v) => `玩家傷害增加 ${v}%` },
    playerAttackSpeedPct: { label: '玩家攻擊速度', fmt: (v) => `玩家攻擊速度增加 ${v}%` },
    playerMaxHpPct: { label: '玩家最大生命', fmt: (v) => `玩家最大生命增加 ${v}%` },
    playerMoveSpeedPct: { label: '玩家移動速度', fmt: (v) => `玩家移動速度增加 ${v}%` },
    playerCritChancePct: { label: '玩家暴擊率', fmt: (v) => `玩家暴擊率增加 ${v}%` },
    playerCritMultAddPct: { label: '玩家暴擊倍率', fmt: (v) => `玩家暴擊倍率 +${v}%` },
    enemyHpLessPct: { label: '敵人生命更少', fmt: (v) => `敵人生命更少 ${v}%` },
    enemyDamageLessPct: { label: '敵人傷害更少', fmt: (v) => `敵人傷害更少 ${v}%` },
    enemyPostureLessPct: { label: '敵人軀幹值更少', fmt: (v) => `敵人軀幹值更少 ${v}%` },
    enemySpeedLessPct: { label: '敵人移動與彈速更少', fmt: (v) => `敵人移動與彈速更少 ${v}%` },
    enemyCritChanceLessPct: { label: '敵人暴擊率更少', fmt: (v) => `敵人暴擊率更少 ${v}%` },
  },

  // ----------------------------------------------------------
  // Unique Equipment (UNIQUE_EQUIPMENT_CATALOG — all 24 entries)
  // ----------------------------------------------------------
  uniques: {
    // ---- Saber (3) ----
    uniq_saber_nova: {
      name: '零式·太陽錘',
      subtitle: '傳奇光劍',
      categoryLabel: '光劍（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「光是舉起來，肘部液壓管就在哀號。但在要塞之星手裡根本不必揮舞——只要蓄能，然後砸下去就好。」（驅動部門重裝班 / 出貨延遲第 12 天試作書）',
      mods: {
        localBaseSpeedPct: () => '基礎攻擊速度減少 90%',
        localBaseDamagePct: (v) => `基礎攻擊力增加 ${v}%`,
      },
    },
    uniq_saber_dump: {
      name: '卡夫卡的紅茶罐',
      subtitle: '傳奇光劍',
      categoryLabel: '光劍（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「以遺留在整備班休息室裡的馬口鐵罐切削而成的輕量劍柄。刀刃薄如蟬翼，但作為全彈傾瀉的扳機已經綽綽有餘。——在那個星球上，下午三點泡紅茶的習慣恐怕也早已消逝了吧。」',
      mods: {
        meleeEnergyCostRedPct: (v) => `近戰攻擊能量消耗減少 ${v}%`,
        localBaseDamagePct: () => '基礎攻擊力減少 90%',
      },
    },
    uniq_saber_dual: {
      name: '澤法爾克斯',
      subtitle: '傳奇光劍',
      categoryLabel: '光劍（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「看到 21 號（STEEL）把刀刃綁在雙臂上的模擬戰紀錄後，一名哭笑不得的技師起草了這套左臂掛載規格。藍圖邊緣寫著：『人類辦不到，但這群傢伙能雙刃交鋒。』」',
      mods: {
        canEquipInGunSlot: () => '可裝備於機槍欄位',
      },
    },

    // ---- Rifle (3) ----
    uniq_rifle_th: {
      name: '連律扳機',
      subtitle: '傳奇步槍',
      categoryLabel: '步槍（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「每扣一次扳機，後座力控制晶片就會雙重脈動。『交付地的天空很寬廣，彈幕就鋪厚一點吧！』——笑著說出這句話的運算部門年輕技師，最終沒能搭上最後一班撤離穿梭機。」',
      mods: {
        triggerHappyGainAdd: (v) => `扳機狂熱獲得層數 +${v}`,
      },
    },
    uniq_rifle_scar: {
      name: '三月兔的鞋帶',
      subtitle: '傳奇步槍',
      categoryLabel: '步槍（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「將痛覺模擬迴路增益調降一半的非正規緩衝槍管。偷看過不屈機架設計圖的整備員森田在日誌中寫道：『至少，我想減輕一點開槍射穿自己的痛楚。』」',
      mods: {
        mentalScarSelfDmgLessPct: (v) => `心傷造成的自傷傷害更少 ${v}%`,
      },
    },
    uniq_rifle_bounce: {
      name: '庫歐里貝爾',
      subtitle: '傳奇步槍',
      categoryLabel: '步槍（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「封閉試驗區段的艙壁原本應該能吸收跳彈。然而看著越反彈越加速的異常彈道，09 號（SENTINEL）低語道：『簡直像無處可逃的箱庭呢。』」',
      mods: {
        rifleBounceDmgMorePct: (v) => `步槍子彈每次於畫面邊緣反彈時，傷害更多 ${v}%`,
        rifleBounceSpeedMorePct: (v) => `步槍子彈每次於畫面邊緣反彈時，彈速更多 ${v}%`,
      },
    },

    // ---- Missile (3) ----
    uniq_missile_aftershock: {
      name: '餘震律·零四',
      subtitle: '傳奇飛彈',
      categoryLabel: '飛彈（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「第一波衝擊波尚未平息，下一次引爆訊號便已強行介入。破損封包記載著，當年令母星沿岸都市沉沒的『初次地鳴』，也正是如此毫無間歇地連綿不絕。」',
      mods: {
        aftershockCooldownRedSec: (v) => `餘波冷卻時間 -${Number(v).toFixed(1)} 秒`,
      },
    },
    uniq_missile_mirage: {
      name: '夕陽郵筒',
      subtitle: '傳奇飛彈',
      categoryLabel: '飛彈（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「硬把殘影投影機輸出加倍的改裝發射巢。14 號（MISSILE MAN）一邊扣上彈匣一邊笑著說：『總比一個人打熱鬧多了——就算它們只是再無收件人的煙火。』」',
      mods: {
        mirageMaxAdd: (v) => `最大幻影數 +${v}`,
      },
    },
    uniq_missile_freeammo: {
      name: '瓦爾內拉',
      subtitle: '傳奇飛彈',
      categoryLabel: '飛彈（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「分子重構組件會在退殼的瞬間複製出全新彈頭。補給艦斷絕四百萬天以來，軍火庫-2232 的彈匣始終未曾見底，這正是其中的一小片緣由。」',
      mods: {
        freeAmmoChancePctUnique: (v) => `${v}% 機率不消耗彈藥`,
      },
    },

    // ---- Pulse (3) ----
    uniq_pulse_one: {
      name: '單發超臨界',
      subtitle: '傳奇脈衝',
      categoryLabel: '脈衝（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「將所有電容器串聯起來孤注一擲的危險脈衝發射器。『在打出第二發前分出勝負。在母星上，沒人有機會打出第二發。』——設計圖餘白處的潦草筆記。」',
      mods: {
        localBaseDamagePct: (v) => `基礎攻擊力增加 ${v}%`,
        localMagazineFixed1: () => '彈匣容量固定為 1',
      },
    },
    uniq_pulse_crit: {
      name: '玻璃金魚缸',
      subtitle: '傳奇脈衝',
      categoryLabel: '脈衝（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「貫穿要害的精準度無懈可擊，卻將多餘的破壞力全數逸散為電磁干擾。『不是為了破壞，而是為了制止的光』——曾被母星都市警備隊採用的規格遺跡。」',
      mods: {
        uniqueCritChanceIncPct: (v) => `暴擊率增加 ${v}%`,
        uniqueCritMultLocked100: () => '暴擊倍率固定為 100%',
      },
    },
    uniq_pulse_lastround: {
      name: '梅吉多隆',
      subtitle: '傳奇脈衝',
      categoryLabel: '脈衝（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「唯有最後一發時，安全閥會產生物理性燒毀的特殊結構。42 號（COMPRESSOR）平靜地說：『在終結前夕綻放最耀眼的光芒，星辰與兵器皆是如此。』」',
      mods: {
        localLastRoundDmgMorePct: (v) => `剩餘 1 發彈藥時，此武器傷害更多 ${v}%`,
      },
    },

    // ---- Beam (3) ----
    uniq_beam_leech: {
      name: '血熱還流爐',
      subtitle: '傳奇光束',
      categoryLabel: '光束（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「回收目標熔解時的輻射熱，並直接導回自機裝甲修復的循環部門禁忌爐心。『既然他們奪走了溫暖，我們就親手奪回來』——原本要送往冰封星球的最後希望。」',
      mods: {
        uniqueHeatLeechHighestPct: (v) => `回復等同於當前最高熱能傷害 ${v}% 的生命`,
      },
    },
    uniq_beam_accel: {
      name: '遺忘汽水',
      subtitle: '傳奇光束',
      categoryLabel: '光束（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「以高壓反應劑取代冷卻液直接注入爐心的名副其實拋棄式照射器。17 號（HEATER）滿足地笑了：『能在剎那間燃燒殆盡的話，倒也不壞嘛。』」',
      mods: {
        localHeatSpeedMorePct: (v) => `此武器的熱能傷害加速更多 ${v}%`,
        localHeatEnergyCostIncPct: (v) => `能量消耗增加 ${v}%`,
      },
    },
    uniq_beam_incin: {
      name: '薩爾弗利亞',
      subtitle: '傳奇光束',
      categoryLabel: '光束（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「將量子爐心的波動逆流回焚化迴路的異端透鏡。循環部門技師留下一句話後便關閉了日誌：『與母星天空最後燒得通紅的那一刻，是完全相同的波長。』」',
      mods: {
        heatCritGrantsIncinerator: () => '熱能傷害造成暴擊時，獲得 1 層焚化者',
      },
    },

    // ---- Wing (3) ----
    uniq_wing_phantom: {
      name: '虛空看破之翼',
      subtitle: '傳奇翼',
      categoryLabel: '翼（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「自行向感測器投射虛擬彈幕，讓機體將任何閃避動作都誤判為千鈞一髮迴避的欺瞞之翼。33 號（TWIN）的其中一機嗤笑道：『把揮空說成戰功，真是充滿人性的發想呢。』」',
      mods: {
        dodgeCountsAsEvade: () => '閃避時視為成功閃避敵人攻擊',
      },
    },
    uniq_wing_breakwave: {
      name: '五月的白傘',
      subtitle: '傳奇翼',
      categoryLabel: '翼（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「將擦過彈火瞬間的氣壓差轉化為電磁破碎波的試作翼。目標星球似乎曾有雨季；在檔案庫的影像裡，人們撐開白色的傘布仰望天空。」',
      mods: {
        evadeBreakWave: () => '成功閃避敵人攻擊時，於自身周圍釋放衝擊波（基礎半徑 300px），使命中的敵人破防',
      },
    },
    uniq_wing_uturn: {
      name: '神盾帷幕',
      subtitle: '傳奇翼',
      categoryLabel: '翼（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「將急停折返的慣性直接鎖定在空間中，刻劃出維持兩秒不搖之壁的翼裝。班長谷本難得開口稱讚：『把落荒而逃的折返變成反擊，真是膽小鬼的傑作。』」',
      mods: {
        uTurnParryBarrier: () => '急轉折返（U-turn）時，部署一道具備彈反判定的短弧形屏障，持續 2 秒（冷卻 3 秒）',
      },
    },

    // ---- Booster (3) ----
    uniq_booster_no_dodge: {
      name: '不動核心·無限循環',
      subtitle: '傳奇推進器',
      categoryLabel: '推進器（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「將緊急閃避噴嘴全數拆除，把直連式能量還流管硬塞進空腔的瘋狂推進器。『別躲，硬扛下來再燒光他們』——滲透著要塞計畫末期的焦躁。」',
      mods: {
        cannotDodge: () => '無法閃避',
        uniqueEnergyRegenPctPerSec: (v) => `每秒回復 ${v}% 最大能量`,
      },
    },
    uniq_booster_fast: {
      name: '削鉛筆機的振翅聲',
      subtitle: '傳奇推進器',
      categoryLabel: '推進器（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「限速器封印早在四百萬年前就鏽蝕脫落，從此永遠全速咆哮的推進器。88 號（SHOOTING STAR）曾說：『只要有這種速度，我覺得自己連星光都追得上。』」',
      mods: {
        uniqueMoveSpeedMorePct: (v) => `移動速度更多 ${v}%`,
      },
    },
    uniq_booster_heavy: {
      name: '巴爾杜爾加',
      subtitle: '傳奇推進器',
      categoryLabel: '推進器（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「與其說是推進器，更像為了把裝甲艙壁背在身後的巨型鐵塊。在母星最後的防線上，重裝機群寸步不讓地化作盾牌，就這樣沉沒於灰燼之海。」',
      mods: {
        uniqueMoveSpeedLessPct: (v) => `移動速度更少 ${v}%`,
        uniqueMaxHpFlat: (v) => `最大生命 +${v}`,
      },
    },

    // ---- System Core (3) ----
    uniq_core_charges: {
      name: '三極共鳴核',
      subtitle: '傳奇系統核心',
      categoryLabel: '系統核心（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「將達人、霸者、鐵人三條迴路強行綁定在單一同軸匯流排上的極限中樞。運算部門主任蓮與驅動部門主任圭在最後交換的設計圖中，未曾接受測試的第四方案。」',
      mods: {
        allChargeMaxAdd: (v) => `所有充能類型上限 +${v}`,
      },
    },
    uniq_core_ailment: {
      name: '冷湯的記憶',
      subtitle: '傳奇系統核心',
      categoryLabel: '系統核心（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「切斷所有痛覺回饋與過載警告，讓殘破機體持續運轉的虛無中樞。據說最後一名值班技師在斷訊的螢幕前，只喝了一口早已冷掉的湯。」',
      mods: {
        immuneToAilmentEffects: () => '不受異常狀態效果影響',
        selfAlwaysTraumaMagnet: () => '自身永遠處於外傷與磁化狀態',
      },
    },
    uniq_core_modboost: {
      name: '萬象銘印',
      subtitle: '傳奇系統核心',
      categoryLabel: '系統核心（傳奇）',
      dropSource: 'UBER 考官掉落',
      flavor: '「透過超規格匯流排向武器 MOD 盤面輸送過壓電力的黃金量子中樞。從仍在目標星球上空運作的最後一顆中繼衛星中，回收到的唯一無損零件。」',
      mods: {
        modEffectMorePct: (v) => `MOD 效果更多 ${v}%`,
      },
    },
  },

  // Flat fallback lookup by modId when uniqueId is omitted
  uniqueMods: {
    localBaseSpeedPct: (v) => (v < 0 ? `基礎攻擊速度減少 ${Math.abs(v)}%` : `基礎攻擊速度增加 ${v}%`),
    localBaseDamagePct: (v) => (v < 0 ? `基礎攻擊力減少 ${Math.abs(v)}%` : `基礎攻擊力增加 ${v}%`),
    meleeEnergyCostRedPct: (v) => `近戰攻擊能量消耗減少 ${v}%`,
    canEquipInGunSlot: () => '可裝備於機槍欄位',
    triggerHappyGainAdd: (v) => `扳機狂熱獲得層數 +${v}`,
    mentalScarSelfDmgLessPct: (v) => `心傷造成的自傷傷害更少 ${v}%`,
    rifleBounceDmgMorePct: (v) => `步槍子彈每次於畫面邊緣反彈時，傷害更多 ${v}%`,
    rifleBounceSpeedMorePct: (v) => `步槍子彈每次於畫面邊緣反彈時，彈速更多 ${v}%`,
    aftershockCooldownRedSec: (v) => `餘波冷卻時間 -${Number(v).toFixed(1)} 秒`,
    mirageMaxAdd: (v) => `最大幻影數 +${v}`,
    freeAmmoChancePctUnique: (v) => `${v}% 機率不消耗彈藥`,
    localMagazineFixed1: () => '彈匣容量固定為 1',
    uniqueCritChanceIncPct: (v) => `暴擊率增加 ${v}%`,
    uniqueCritMultLocked100: () => '暴擊倍率固定為 100%',
    localLastRoundDmgMorePct: (v) => `剩餘 1 發彈藥時，此武器傷害更多 ${v}%`,
    uniqueHeatLeechHighestPct: (v) => `回復等同於當前最高熱能傷害 ${v}% 的生命`,
    localHeatSpeedMorePct: (v) => `此武器的熱能傷害加速更多 ${v}%`,
    localHeatEnergyCostIncPct: (v) => `能量消耗增加 ${v}%`,
    heatCritGrantsIncinerator: () => '熱能傷害造成暴擊時，獲得 1 層焚化者',
    dodgeCountsAsEvade: () => '閃避時視為成功閃避敵人攻擊',
    evadeBreakWave: () => '成功閃避敵人攻擊時，於自身周圍釋放衝擊波（基礎半徑 300px），使命中的敵人破防',
    uTurnParryBarrier: () => '急轉折返（U-turn）時，部署一道具備彈反判定的短弧形屏障，持續 2 秒（冷卻 3 秒）',
    cannotDodge: () => '無法閃避',
    uniqueEnergyRegenPctPerSec: (v) => `每秒回復 ${v}% 最大能量`,
    uniqueMoveSpeedMorePct: (v) => `移動速度更多 ${v}%`,
    uniqueMoveSpeedLessPct: (v) => `移動速度更少 ${v}%`,
    uniqueMaxHpFlat: (v) => `最大生命 +${v}`,
    allChargeMaxAdd: (v) => `所有充能類型上限 +${v}`,
    immuneToAilmentEffects: () => '不受異常狀態效果影響',
    selfAlwaysTraumaMagnet: () => '自身永遠處於外傷與磁化狀態',
    modEffectMorePct: (v) => `MOD 效果更多 ${v}%`,
  },

  // ----------------------------------------------------------
  // Milestones (MILESTONE_DEFS — stages 0..16, all 17 entries)
  // ----------------------------------------------------------
  milestones: {
    '0': {
      title: '一般任務制霸（M1–M11）',
      shortLabel: 'NORMAL',
      target: '通關 M1–M11（一般）',
      reward: '保證掉落 M1 任務金鑰 I / 解鎖 MOD 商店 / 機體配置欄位 +1',
      rewardSummary: '保證掉落 M1 任務金鑰 I / 解鎖 MOD 商店 / 機體配置欄位 +1',
      desc: '解鎖終局內容（任務金鑰系統）、MOD 商店以及機體配置欄位 1。',
      unlocks: [
        '解鎖終局內容（任務金鑰系統）',
        '解鎖商店「MOD 商店」',
        '解鎖機體配置欄位 1',
      ],
    },
    '1': {
      title: '階級 I 制霸（M1–M11）',
      shortLabel: 'RANK I',
      target: '通關 M1–M11（階級 I）',
      reward: '解鎖武器強化（+1）/ 解鎖超載信標',
      rewardSummary: '解鎖武器強化（+1）/ 解鎖超載信標',
      desc: '解鎖武器強化功能（上限 +1）與隨機事件「超載信標」（最多 1 座）。',
      unlocks: [
        '解鎖商店「武器強化」（上限 +1）',
        '⚡ 解鎖隨機事件：超載信標（最多 1 座）',
      ],
    },
    '2': {
      title: '階級 II 制霸（M1–M11）',
      shortLabel: 'RANK II',
      target: '通關 M1–M11（階級 II）',
      reward: '★ 觀星者點數 +1 / 機體配置欄位 +1 / 永久：裝備掉落率 +10%',
      rewardSummary: '★ 觀星者點數 +1 / 機體配置欄位 +1 / 永久：裝備掉落率 +10%',
      desc: '獲得觀星者點數 +1、機體配置欄位 +1（共 2 欄），以及永久裝備掉落率 +10%。',
      unlocks: [
        '★ 觀星者點數 +1（進階天賦樹，累計 1 點）',
        '機體配置欄位 +1（共 2 欄）',
        '永久：裝備掉落率 +10%',
      ],
    },
    '3': {
      title: '階級 III 制霸（M1–M11）',
      shortLabel: 'RANK III',
      target: '通關 M1–M11（階級 III）',
      reward: '解鎖補丁終端 / 開放補丁掉落',
      rewardSummary: '解鎖補丁終端 / 開放補丁掉落',
      desc: '解鎖補丁終端，並於任務中開放掉落全部 5 種製作補丁。',
      unlocks: [
        '🧩 解鎖補丁終端',
        '任務中開始掉落補丁（全 5 種）',
      ],
    },
    '4': {
      title: '階級 IV 制霸（M1–M11）',
      shortLabel: 'RANK IV',
      target: '通關 M1–M11（階級 IV）',
      reward: '武器強化上限 +2 / 解鎖異常機體「BUG-404」/ MOD 掉落率 +10%',
      rewardSummary: '武器強化上限 +2 / 解鎖異常機體「BUG-404」/ MOD 掉落率 +10%',
      desc: '武器強化上限提升至 +2，解鎖異常機體 BUG-404 入侵，並獲得永久 MOD 掉落率 +10%。',
      unlocks: [
        '解鎖武器強化上限 +2',
        '⚠ 解鎖異常機體入侵「BUG-404」（最多 1 次）',
        '永久：MOD 掉落率 +10%',
      ],
    },
    '5': {
      title: '階級 V 制霸（M1–M11）',
      shortLabel: 'RANK V',
      target: '通關 M1–M11（階級 V）',
      reward: '解鎖異變MOD / 機體配置欄位 +1 / MOD 商店刷新費用 -20%',
      rewardSummary: '解鎖異變MOD / 機體配置欄位 +1 / MOD 商店刷新費用 -20%',
      desc: '解鎖使用數據碎片進行異變MOD轉換、機體配置欄位 +1（共 3 欄），以及 MOD 商店刷新費用 -20%。',
      unlocks: [
        '⚡ 解鎖商店「異變MOD」（消耗數據碎片轉換 MOD）',
        '機體配置欄位 +1（共 3 欄）',
        '永久：MOD 商店刷新費用 -20%',
      ],
    },
    '6': {
      title: '階級 VI 制霸（M1–M11）',
      shortLabel: 'RANK VI',
      target: '通關 M1–M11（階級 VI）',
      reward: '新增異常機體「ERR-500」/ 補丁掉落率 +15% / 獎勵 +2 SP',
      rewardSummary: '新增異常機體「ERR-500」/ 補丁掉落率 +15% / 獎勵 +2 SP',
      desc: '解鎖異常機體 ERR-500 入侵（共 2 種）、永久補丁掉落率 +15%，以及額外 +2 SP。',
      unlocks: [
        '⚠ 新增異常機體入侵「ERR-500」（共 2 種）',
        '永久：補丁掉落率 +15%',
        '獎勵 +2 SP',
      ],
    },
    '7': {
      title: '階級 VII 制霸（M1–M11）',
      shortLabel: 'RANK VII',
      target: '通關 M1–M11（階級 VII）',
      reward: '武器強化上限 +3 / 超載信標上限擴增至 2 座',
      rewardSummary: '武器強化上限 +3 / 超載信標上限擴增至 2 座',
      desc: '武器強化上限提升至 +3，且單場任務的超載信標上限擴增至 2 座（可同時啟動）。',
      unlocks: [
        '解鎖武器強化上限 +3',
        '⚡ 超載信標擴增（單場最多 2 座，支援雙重啟動）',
      ],
    },
    '8': {
      title: '階級 VIII 制霸（M1–M11）',
      shortLabel: 'RANK VIII',
      target: '通關 M1–M11（階級 VIII）',
      reward: '★ 觀星者點數 +1 / 機體配置欄位 +1 / 永久：高階詞綴機率 +10%',
      rewardSummary: '★ 觀星者點數 +1 / 機體配置欄位 +1 / 永久：高階詞綴機率 +10%',
      desc: '獲得觀星者點數 +1（累計 2 點）、機體配置欄位 +1（共 4 欄），以及永久高階詞綴機率 +10%。',
      unlocks: [
        '機體配置欄位 +1（共 4 欄）',
        '★ 觀星者點數 +1（累計 2 點）',
        '永久：高階詞綴機率 +10%',
      ],
    },
    '9': {
      title: '階級 IX 制霸（M1–M11）',
      shortLabel: 'RANK IX',
      target: '通關 M1–M11（階級 IX）',
      reward: '異常機體入侵上限擴增至 2 次 / 裝備掉落率 +10% / 獎勵 +2 SP',
      rewardSummary: '異常機體入侵上限擴增至 2 次 / 裝備掉落率 +10% / 獎勵 +2 SP',
      desc: '單場任務異常機體入侵上限擴增至 2 次，獲得永久裝備掉落率 +10% 與額外 +2 SP。',
      unlocks: [
        '⚠ 異常機體入侵上限擴增（單場最多 2 次）',
        '永久：裝備掉落率 +10%',
        '獎勵 +2 SP',
      ],
    },
    '10': {
      title: '階級 X 制霸（M1–M11）',
      shortLabel: 'RANK X',
      target: '通關 M1–M11（階級 X）',
      reward: '武器強化上限 +4 / 永久：裝備掉落率 +15%',
      rewardSummary: '武器強化上限 +4 / 永久：裝備掉落率 +15%',
      desc: '武器強化上限提升至 +4，並獲得永久裝備掉落率 +15%。',
      unlocks: [
        '解鎖武器強化上限 +4',
        '永久：裝備掉落率 +15%',
      ],
    },
    '11': {
      title: '階級 XI 制霸（M1–M11）',
      shortLabel: 'RANK XI',
      target: '通關 M1–M11（階級 XI）',
      reward: '機體配置欄位 +1 / 永久：MOD 掉落率 +15%',
      rewardSummary: '機體配置欄位 +1 / 永久：MOD 掉落率 +15%',
      desc: '獲得機體配置欄位 +1（共 5 欄）與永久 MOD 掉落率 +15%。',
      unlocks: [
        '機體配置欄位 +1（共 5 欄）',
        '永久：MOD 掉落率 +15%',
      ],
    },
    '12': {
      title: '階級 XII 制霸（M1–M11）',
      shortLabel: 'RANK XII',
      target: '通關 M1–M11（階級 XII）',
      reward: '異常機體入侵上限擴增至 3 次 / 補丁掉落率 +20% / 獎勵 +3 SP',
      rewardSummary: '異常機體入侵上限擴增至 3 次 / 補丁掉落率 +20% / 獎勵 +3 SP',
      desc: '單場任務異常機體入侵上限擴增至 3 次，獲得永久補丁掉落率 +20% 與額外 +3 SP。',
      unlocks: [
        '⚠ 異常機體入侵上限擴增（單場最多 3 次）',
        '永久：補丁掉落率 +20%',
        '獎勵 +3 SP',
      ],
    },
    '13': {
      title: '階級 XIII 制霸（M1–M11）',
      shortLabel: 'RANK XIII',
      target: '通關 M1–M11（階級 XIII）',
      reward: '★ 觀星者點數 +1 / 武器強化上限 +5',
      rewardSummary: '★ 觀星者點數 +1 / 武器強化上限 +5',
      desc: '武器強化上限提升至 +5，並獲得觀星者點數 +1（累計 3 點）。',
      unlocks: [
        '解鎖武器強化上限 +5',
        '★ 觀星者點數 +1（累計 3 點）',
      ],
    },
    '14': {
      title: '階級 XIV 制霸（M1–M11）',
      shortLabel: 'RANK XIV',
      target: '通關 M1–M11（階級 XIV）',
      reward: '機體配置欄位 +1 / 永久：額外金鑰掉落率 +20%',
      rewardSummary: '機體配置欄位 +1 / 永久：額外金鑰掉落率 +20%',
      desc: '獲得機體配置欄位 +1（共 6 欄）與永久額外金鑰掉落率 +20%。',
      unlocks: [
        '機體配置欄位 +1（共 6 欄）',
        '永久：額外金鑰掉落率 +20%',
      ],
    },
    '15': {
      title: '階級 XV 制霸（M1–M11）',
      shortLabel: 'RANK XV',
      target: '通關 M1–M11（階級 XV）',
      reward: '永久：6 詞綴裝備出現率 1.5 倍 / 獎勵 +5 SP',
      rewardSummary: '永久：6 詞綴裝備出現率 1.5 倍 / 獎勵 +5 SP',
      desc: '使 6 詞綴（超稀有）裝備的出現率提升至 1.5 倍，並獲得額外 +5 SP。',
      unlocks: [
        '永久：6 詞綴（超稀有）裝備出現率 1.5 倍',
        '獎勵 +5 SP',
      ],
    },
    '16': {
      title: '階級 XVI 制霸（M1–M11）',
      shortLabel: 'RANK XVI',
      target: '通關 M1–M11（階級 XVI）',
      reward: '解鎖 M12 無限試煉 / 解除武器強化上限 / 永久：裝備掉落率 +25%',
      rewardSummary: '解鎖 M12 無限試煉 / 解除武器強化上限 / 永久：裝備掉落率 +25%',
      desc: '解鎖 M12 無盡模式「無限試煉」、解除武器強化上限（+6 以上無限制），並獲得永久裝備掉落率 +25%。',
      unlocks: [
        '解鎖 M12 無盡模式「無限試煉」',
        '解除武器強化上限（+6 以上無限制）',
        '永久：裝備掉落率 +25%',
      ],
    },
  },

  // ----------------------------------------------------------
  // Missions (M1..M12)
  // ----------------------------------------------------------
  missions: {
    '1': {
      tag: 'M1 // 殲滅戰',
      name: 'M1 殲滅',
      shortName: '殲滅戰',
      desc: '殲滅接連湧現的敵軍部隊。',
      specialty: '群敵交戰',
    },
    '2': {
      tag: 'M2 // 頭目戰',
      name: 'M2 哨兵',
      shortName: 'SENTINEL',
      desc: '擊破重裝頭目「TEST SENTINEL」（透過彈反削弱軀幹值並觸發破防）。',
      specialty: '考官 No.09 // 重裝防禦',
    },
    '3': {
      tag: 'M3 // 頭目戰',
      name: 'M3 飛彈狂人',
      shortName: 'MISSILE MAN',
      desc: '擊破施展雙重 10 連發飛彈齊射與衝刺斬擊的「MISSILE MAN」（彈反飛彈可引發連鎖引爆）。',
      specialty: '考官 No.14 // 齊射與衝刺',
    },
    '4': {
      tag: 'M4 // 破壞戰',
      name: 'M4 破壞',
      shortName: '破壞戰',
      desc: '穿梭於敵軍干擾火力之間，摧毀全部 5 個目標。',
      specialty: '目標破壞',
    },
    '5': {
      tag: 'M5 // 頭目戰',
      name: 'M5 加熱者',
      shortName: 'HEATER',
      desc: '擊破揮舞橫掃熱能光束的頭目「HEATER」。',
      specialty: '考官 No.17 // 熱能光束',
    },
    '6': {
      tag: 'M6 // 頭目戰',
      name: 'M6 鋼鐵',
      shortName: 'STEEL',
      desc: '擊破施展 4 段近戰連擊與召喚光刃的劍士頭目「STEEL」。',
      specialty: '考官 No.21 // 劍術大師',
    },
    '7': {
      tag: 'M7 // 生存戰',
      name: 'M7 生存',
      shortName: '生存戰',
      desc: '在四面八方湧來的敵方小隊與交叉火力下堅持 30 秒。',
      specialty: '30 秒生存',
    },
    '8': {
      tag: 'M8 // 雙頭目戰',
      name: 'M8 雙子',
      shortName: 'TWIN',
      desc: '擊破相互協同作戰的雙機頭目「TWIN」。',
      specialty: '考官 No.33 // 雙機協同',
    },
    '9': {
      tag: 'M9 // 佔領戰',
      name: 'M9 佔領',
      shortName: '佔領戰',
      desc: '在擊退敵軍攻勢的同時，守住並佔領 2 處圓形區域。',
      specialty: '區域佔領',
    },
    '10': {
      tag: 'M10 // 頭目戰',
      name: 'M10 壓縮機',
      shortName: 'COMPRESSOR',
      desc: '擊破擅長佈設脈衝地雷的頭目「COMPRESSOR」。',
      specialty: '考官 No.42 // 脈衝地雷',
    },
    '11': {
      tag: 'M11 // 最終頭目',
      name: 'M11 流星',
      shortName: 'SHOOTING STAR',
      desc: '與最終頭目「SHOOTING STAR」展開正面決戰。',
      specialty: '考官 No.88 // 最終考官',
    },
    '12': {
      tag: 'M12 // 無限試煉',
      name: 'M12 無限試煉',
      shortName: '∞ 無限試煉',
      desc: '無須金鑰的極限頭目車輪戰（階級 XVI 以上倍率）。經過 15 秒或清空當前所有頭目即進入下一波。第 20 波起：2 名一般頭目；第 40 波：倍率重置並出現 1 名 UBER 頭目；第 60 波起：2 名 UBER 頭目。每 20 波大幅提升獎勵。',
      specialty: '無盡頭目車輪戰',
    },
  },

  // ----------------------------------------------------------
  // Stargazers (All 9 Advanced Classes: CL-51..CL-63)
  // ----------------------------------------------------------
  stargazers: {
    'CL-51': {
      name: '彈幕之星',
      title: '觀星者規格：彈幕之星',
      code: 'ALG::2048',
      division: '運算部門',
      fullCode: 'ALG::2048 // 運算部門',
      concept: '機槍壓制 / 扳機狂熱 / 全彈傾瀉',
      memo: '以扳機狂熱與全彈傾瀉為核心的雙聯機槍莢艙壓制機體。',
      desc: '於背部搭載雙聯機槍莢艙翼並於前臂配備磁軌砲的運算部門壓制機體。以全彈傾瀉與扳機狂熱主宰整個戰場。',
      flavor: '「彈藥庫安全係數？只要在彈匣打空前把敵人轟到蒸發，那就無所謂吧。」（運算部門火力班）',
      presetLabel: 'ALG::2048 彈幕之星（脈衝 + 全彈傾瀉）',
    },
    'CL-54': {
      name: '異常之星',
      title: '觀星者規格：異常之星',
      code: 'ALG::4096',
      division: '運算部門',
      fullCode: 'ALG::4096 // 運算部門',
      concept: '全異常狀態賦予 / 外傷、磁化與餘波',
      memo: '將每一擊轉化為外傷、磁化與餘波累積的實驗機體。',
      desc: '直接接通外傷、磁化與餘波安瓿的運算部門實驗機體。將每一次命中化為結構腐蝕，從內部瓦解重型裝甲。',
      flavor: '「別去削刮裝甲——直接讓結構本身腐爛崩解。」（運算部門異常解析班）',
      presetLabel: 'ALG::4096 異常之星（外傷 / 磁化 / 餘波）',
    },
    'CL-57': {
      name: '疾風之星',
      title: '觀星者規格：疾風之星',
      code: 'ALG::8192',
      division: '運算部門',
      fullCode: 'ALG::8192 // 運算部門',
      concept: '高機動閃避 / 幻影 / 疾風反擊',
      memo: '於閃避時生成幻影並觸發疾風的超輕量閃避機體。',
      desc: '剝除多餘裝甲並換裝後掠刃翼與幻影投影機的運算部門高機動型機體。將閃避動作本身轉化為反擊與加速的契機。',
      flavor: '「為了挨打而裝的裝甲只是累贅。只要不被打中，耐久力就是無限。」（運算部門高機動班）',
      presetLabel: 'ALG::8192 疾風之星（閃避 / 幻影 / 暴擊）',
    },
    'CL-58': {
      name: '破碎之星',
      title: '觀星者規格：破碎之星',
      code: 'MK-7102/D',
      division: '驅動部門',
      fullCode: 'MK-7102/D // 驅動部門',
      concept: '彈反 / 連鎖破防 / 破防突擊處決',
      memo: '將彈反與連鎖破防轉化為毀滅性破防突擊的決戰近戰機體。',
      desc: '配備重型打樁機與攔截圓盾的驅動部門決戰近戰規格。在敵人軀幹瓦解的瞬間，將全部能量化為疾電般的連鎖突擊。',
      flavor: '「彈反、擊碎、一擊了斷。這就是近身戰的最優解。」（驅動部門突擊破陣班）',
      presetLabel: 'MK-7102/D 破碎之星（彈反 / 破防突擊）',
    },
    'CL-59': {
      name: '要塞之星',
      title: '觀星者規格：要塞之星',
      code: 'MK-7205/D',
      division: '驅動部門',
      fullCode: 'MK-7205/D // 驅動部門',
      concept: '重裝防禦 / 鐵人充能 / 引導蓄能新星',
      memo: '硬扛敵方砲火同時引導蓄能新星的超重裝防禦機體。',
      desc: '身披六角堡壘裝甲與多層反應肩甲的驅動部門超重裝機體。正面承受敵軍猛攻，並以高壓蓄能新星將周遭焚燒殆盡。',
      flavor: '「寸步不退。把對方的全數彈幕都轉化為爐心壓力。」（驅動部門重裝班）',
      presetLabel: 'MK-7205/D 要塞之星（蓄能新星 / 防禦）',
    },
    'CL-60': {
      name: '斬影之星',
      title: '觀星者規格：斬影之星',
      code: 'MK-7309/D',
      division: '驅動部門',
      fullCode: 'MK-7309/D // 驅動部門',
      concept: '純近戰 / 劍刃彈反 / 同步斬影與漩渦',
      memo: '捨棄槍械與護盾，以劍刃彈反與斬影連擊作戰的純近戰劍士機體。',
      desc: '捨棄槍械與護盾，僅留腰際劍鞘與同步斬影投影機的驅動部門異端劍士規格。以一記揮斬撥開來襲彈火，並與斬影聯手將目標一刀兩斷。',
      flavor: '「無槍、無盾。唯留一刀斬斷萬物的殘影。」（驅動部門刀劍試作班）',
      presetLabel: 'MK-7309/D 斬影之星（純近戰 / 斬影 / 漩渦）',
    },
    'CL-61': {
      name: '灼熱之星',
      title: '觀星者規格：灼熱之星',
      code: 'Σ-3104.C',
      division: '循環部門',
      fullCode: 'Σ-3104.C // 循環部門',
      concept: '極限熱能輸出 / 黑體熱能區域 / 熱能偷取',
      memo: '透過一切傷害擴散熱能區域，並從熱能持續傷害中偷取生命的極限熱能機體。',
      desc: '裝配四片太陽散熱翼與外露爐心的循環部門極限熱能機體。將每一擊都化為黑體熱能區域，連同戰場本身一併熔解。',
      flavor: '「已拆除冷卻系統。正將整片戰場升溫至熔點。」（循環部門熱力學班）',
      presetLabel: 'Σ-3104.C 灼熱之星（焚化者 / 黑體熱能 / 熱能暴擊）',
    },
    'CL-62': {
      name: '不屈之星',
      title: '觀星者規格：不屈之星',
      code: 'Ω-3208.C',
      division: '循環部門',
      fullCode: 'Ω-3208.C // 循環部門',
      concept: '最大生命轉傷 / 心傷 / 絕境回復',
      memo: '依據最大生命與心傷層數大幅放大傷害的巨型續戰機體。',
      desc: '將結構裂痕直接接入輸出增幅器的循環部門巨型機體。把龐大質量與滿身傷痕轉化為純粹火力，並於瀕臨崩毀之際發揮極限再生力。',
      flavor: '「受創越重輸出反而飆升？沒錯，完全在設計預期之內。」（循環部門生體裝甲班）',
      presetLabel: 'Ω-3208.C 不屈之星（最大生命 / 質量等價 / 心傷）',
    },
    'CL-63': {
      name: '再生之星',
      title: '觀星者規格：再生之星',
      code: 'Φ-3316.C',
      division: '循環部門',
      fullCode: 'Φ-3316.C // 循環部門',
      concept: '自動修復 / 過量治療熱能區域 / 全充能循環',
      memo: '將溢出修復回復轉化為巨大熱能區域與各類充能的自律修復機體。',
      desc: '飾有奈米結晶翼與背部旋轉光環的循環部門自律修復機體。將過量的修復回復量導向周圍化為龐大熱能區域，構築攻防一體的自給循環。',
      flavor: '「只要修補得比損毀更快，那就與不朽無異。」（循環部門奈米再生班）',
      presetLabel: 'Φ-3316.C 再生之星（修復熱能區域 / 全充能）',
    },
  },
});

})(window.DanmakuProto = window.DanmakuProto || {});
