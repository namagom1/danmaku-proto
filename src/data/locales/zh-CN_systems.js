// ============================================================
// Simplified Chinese Locale Pack — Game Systems (UNDELIVERED 2232)
// Registers under DanmakuProto.i18n.registerLocale('zh-CN', 'systems', ...)
// ============================================================
(function (NS) {
'use strict';

if (!NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

// Shared formatters for frame implicits & unique mod fallback lookup
const IMPLICIT_FMTS = {
  moveSpeed: (v) => `移动速度提高 ${v}%`,
  dodgeCooldownEff: (v) => `闪避冷却回复速度提高 ${v}%`,
  dodgeInvuln: (v) => `闪避无敌时间提高 ${v}%`,
  maxEnergy: (v) => `最大能量提高 ${v}%`,
  energyRegen: (v) => `能量回复提高 ${v}%`,
  maxHp: (v) => `最大生命提高 ${v}%`,
  lifeRegenPctPerSec: (v) => `每秒自动回复最大生命的 ${v}%`,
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

NS.i18n.registerLocale('zh-CN', 'systems', {
  // ----------------------------------------------------------
  // Skill Tree Themes (SKILL_THEMES)
  // ----------------------------------------------------------
  themes: {
    gun_dodge: '机枪 / 闪避',
    melee_parry: '近战 / 弹反',
    dot_sustain: '持续伤害 / 生存 / 回复',
    boundary_12: '边界轴 12点方向',
    boundary_4: '边界轴 4点方向',
    boundary_8: '边界轴 8点方向',
  },

  // ----------------------------------------------------------
  // Damage Types (DAMAGE_TYPES)
  // ----------------------------------------------------------
  damageTypes: {
    physical: '物理',
    explosive: '爆破',
    em: '电磁',
    thermal: '热能',
  },

  // ----------------------------------------------------------
  // Core Attributes (ATTRIBUTE_DEFS)
  // ----------------------------------------------------------
  attributes: {
    calc: {
      label: '运算',
      desc: '每 5 点使闪避冷却回复速度提高 1% / 每 10 点使所有攻击速度提高 1%',
    },
    drive: {
      label: '驱动',
      desc: '每 5 点使最大能量 +5 / 每 10 点使能量回复提高 1%',
    },
    circ: {
      label: '循环',
      desc: '每 5 点使最大生命 +5 / 每 10 点使躯干伤害提高 1%',
    },
  },

  // ----------------------------------------------------------
  // Equipment Slots (EQUIP_SLOTS + main/sub)
  // ----------------------------------------------------------
  slots: {
    weapon1: '武器槽位 1',
    weapon2: '武器槽位 2',
    wing: '翼',
    booster: '推进器',
    core: '系统核心',
    main: '主武器',
    sub: '机枪',
  },

  slotShort: {
    weapon1: '武器1 (主武装)',
    weapon2: '武器2 (机枪)',
    wing: '翼',
    booster: '推进器',
    core: '系统核心',
  },

  // ----------------------------------------------------------
  // Main & Auto Gun Weapons (MAIN_WEAPON_CATALOG + EQUIPMENT_CATALOG)
  // ----------------------------------------------------------
  weapons: {
    saber: {
      name: '光剑 (SABER)',
      shortName: '光剑',
      categoryLabel: '近战 (主武装)',
      damageTypeLabel: '物理伤害',
      desc: '【近战 / 主武器槽】向前方挥出扇形斩击的主武装。造成物理伤害。对破防中的敌人造成巨额伤害。',
      flavor: '“剑刃崩口了换一把就行，真正重要的是能挥斩到底的双腿。”（驱动部门试作备忘录 / 4,813,550日前）',
    },
    beam: {
      name: '光束 (BEAM)',
      shortName: '光束',
      categoryLabel: '热能武器 (主武器槽)',
      damageTypeLabel: '热能伤害',
      desc: '【热能武器 / 主武器槽】按住攻击键持续消耗能量，朝光标或锁定目标方向照射作为热能区域的光束。区域内的敌人每秒承受热能伤害，离开区域后伤害迅速衰减。',
      flavor: '“只要准星套上，装甲多厚都毫无意义。”（循环部门热力学班 / 4,813,210日前）',
    },
    rifle: {
      name: '步枪 (RIFLE)',
      shortName: '步枪',
      categoryLabel: '机枪',
      damageTypeLabel: '物理伤害',
      desc: '【初始装备 / 机枪 / 自动射击】无视锁定与光标，自动狙击最近的敌人。造成物理伤害。',
      flavor: '“最古老、也最可靠的实弹。直到最后一发都不会背叛你。”（整备班长 谷本 / 4,812,774日前）',
    },
    missile_pod: {
      name: '导弹 (MISSILE)',
      shortName: '导弹',
      categoryLabel: '机枪',
      damageTypeLabel: '爆破伤害',
      desc: '【机枪 / 自动射击】对射程内的敌人自动多重锁定并齐射整匣导弹（若仅有1名敌人则全弹集中）。造成爆破伤害。',
      flavor: '“制导芯片是我亲手调校的，好好爱惜它啊。”（年轻整备员 森田 / 4,813,041日前）',
    },
    pulse_emitter: {
      name: '脉冲 (PULSE)',
      shortName: '脉冲',
      categoryLabel: '机枪',
      damageTypeLabel: '电磁伤害',
      desc: '【机枪 / 自动射击】敌人进入范围时，自动向机体周围释放圆形冲击波。造成电磁伤害。',
      flavor: '“贴脸开火会让视野一片惨蓝。不过，要让那位钢铁前辈闭嘴，也就只有这招管用。”（3,910,204日前）',
    },
  },

  // ----------------------------------------------------------
  // Frame Equipment (FRAME_EQUIPMENT_CATALOG + FRAME_IMPLICIT_DEFS)
  // ----------------------------------------------------------
  frames: {
    wing_std: {
      name: '翼型框架',
      shortName: '翼',
      slotLabel: '翼',
      categoryLabel: '翼 (框架)',
      desc: '掌管机体姿态控制与气动平衡的标准翼单元。可通过装备词缀强化机动性与战斗性能。',
      flavor: '“为切开无人试验空域而切削成型的标准气动框架。”',
      implicitLabel: '移动速度 / 闪避冷却回复速度',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeCooldownEff: IMPLICIT_FMTS.dodgeCooldownEff,
      },
    },
    wing_aero: {
      name: '气动刃翼',
      shortName: '气动翼',
      slotLabel: '翼',
      categoryLabel: '翼 (框架)',
      desc: '面向高机动战斗设计的锐角后掠翼。蕴含各类技能属性加成。',
      flavor: '“轨道设施里根本没有风，但这道锐角证明，曾有人依然记得天空。”（4,812,600日前）',
      implicitLabel: '移动速度 / 闪避无敌时间',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeInvuln: IMPLICIT_FMTS.dodgeInvuln,
      },
    },
    booster_std: {
      name: '推力推进器',
      shortName: '推进器',
      slotLabel: '推进器',
      categoryLabel: '推进器 (框架)',
      desc: '高输出推进单元。蕴含闪避、能量循环、攻击速度等多样属性加成。',
      flavor: '“过热警告灯？太刺眼了，我拿胶带贴住了。”（整备班长 谷本 / 4,812,415日前）',
      implicitLabel: '最大能量 / 能量回复',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    booster_ion: {
      name: '离子推进单元',
      shortName: '离子推进器',
      slotLabel: '推进器',
      categoryLabel: '推进器 (框架)',
      desc: '高效率离子推进器。适合终局环境长期缠斗的框架装备。',
      flavor: '“为长距离深空巡航制造的高效推进器。即便过了 ****** 天，输出仍未衰减。”',
      implicitLabel: '最大能量 / 能量回复',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    core_std: {
      name: '系统核心',
      shortName: '系统核心',
      slotLabel: '系统核心',
      categoryLabel: '系统核心 (框架)',
      desc: '统合机体运算、循环与驱动的中枢核心。可承载多项强力属性加成。',
      flavor: '“原本应与驾驶员心跳同步的中枢炉。如今只是在寂静中独自脉动。”',
      implicitLabel: '最大生命 / 每秒生命自动回复',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
    core_quantum: {
      name: '量子核心',
      shortName: '量子核心',
      slotLabel: '系统核心',
      categoryLabel: '系统核心 (框架)',
      desc: '次世代运算中枢单元。全面拔高机体各项性能的核心装备。',
      flavor: '“从旧考官残骸中拔出的量子核心。触感仍带着一丝余温。”（1,408,992日前）',
      implicitLabel: '最大生命 / 每秒生命自动回复',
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
      name: '多重射击',
      summary: '触发额外攻击（机枪：+1发 / 热能武器：副光束 / 光剑：向背后追加1次近战攻击）。',
      flavor: '“一发不够，就同时打出两发。简单粗暴，却是最强的运算解。”',
    },
    split: {
      name: '分裂',
      summary: '命中时，朝附近最多 3 名敌人发射 1/4 威力的小弹。',
      flavor: '“命中后四散的破片，最适合清扫狭窄的试验区画。”',
    },
    enlarge: {
      name: '扩张 L',
      summary: '攻击范围与射程额外提高 75%。',
      flavor: '“用钳子硬生生拔掉了输出限制销的扩张单元。”（整备班长 谷本 / 4,812,512日前）',
    },
    small_enlarge: {
      name: '扩张 S',
      summary: '攻击范围与射程额外提高 32%。',
      flavor: '“别看它小，随手塞进空隙里，你的攻击距离就会判若两机。”',
    },
    big_magazine: {
      name: '大弹匣 L',
      summary: '弹匣容量额外提高 45%。',
      flavor: '“供弹带卡壳了？拍两下就好。”（4,812,660日前）',
    },
    mini_magazine: {
      name: '大弹匣 S',
      summary: '弹匣容量额外提高 20%。',
      flavor: '“把备用弹匣硬焊上去的现场改造品。”',
    },
    fast_reload: {
      name: '快速装填 L',
      summary: '装填速度额外提高 45%。',
      flavor: '“加装了双倍抛壳弹簧。手指夹进去可是会断骨的。”',
    },
    quick_reload: {
      name: '快速装填 S',
      summary: '装填速度额外提高 20%。',
      flavor: '“在高阶试验中，哪怕一瞬的装填破绽都是致命的。”',
    },
    smooth: {
      name: '顺滑',
      summary: '攻击速度额外提高 20%。',
      flavor: '“****** 日前的润滑规格。不知为何至今依然顺滑如新。”',
    },
    impact: {
      name: '冲击',
      summary: '伤害额外提高（S：12% / M：26% / L：45%）。',
      flavor: '“削去一切多余电路，只塞满纯粹破坏力的实心块。”',
    },
    crusher: {
      name: '粉碎者',
      summary: '躯干伤害额外提高 40% / 破防伤害倍率额外提高 30%。',
      flavor: '“专为砸碎 21 号（STEEL）护盾而开发的破甲模块。”（3,420,115日前）',
    },
    condenser: {
      name: '电容器',
      summary: '能量消耗额外降低（S：12% / M：26% / L：45%）。',
      flavor: '“循环部门引以为傲的杰作，能够回收废热与多余电流。”',
    },
    catalyst: {
      name: '催化剂',
      summary: '异常状态施加几率额外提高 50% / 异常状态累积效率额外提高 30%。',
      flavor: '“令结构疲劳成倍加速的危险催化剂，操作务必谨慎。”',
    },
    overclock: {
      name: '超频',
      summary: '伤害额外提高 28% / 攻击速度额外提高 10%。',
      flavor: '“常驻以额定频率的 140% 驱动。冒烟了才算抽到好货。”',
    },
    velocity: {
      name: '高速',
      summary: '伤害额外提高 26% / 弹道速度额外提高 35%。',
      flavor: '“初速即正义。只要子弹够快，就能在闪避算法反应过来之前贯穿目标。”（运算部门 火力班 / 4,813,102日前）',
    },
    thermal_core: {
      name: '热能核心',
      summary: '热能伤害额外提高 32% / 热能区域宽度额外提高 15%。',
      flavor: '“挪用自 17 号（HEATER）炉心蓝图的高热模块。”',
    },
    inferno: {
      name: '炼狱',
      summary: '热能伤害加速额外提高 35% / 热能伤害持续时间 +0.8 秒。',
      flavor: '“烈焰一旦点燃，在目标化作灰烬前绝不熄灭。”',
    },
    meltdown: {
      name: '熔解',
      summary: '对承受热能伤害的敌人施加熔解（承受伤害额外提高 22%）/ 热能伤害额外提高 18%。',
      flavor: '“能够实时改写装甲熔点数据的禁忌热控元件。”',
    },
    heatsink: {
      name: '散热器',
      summary: '热能武器能量消耗额外降低 28% / 射程额外提高 12%。',
      flavor: '“至少得把握柄处的热量排掉，否则整具框架都会跟着熔化。”',
    },
    precision: {
      name: '精准',
      summary: '暴击率额外提高 60%。',
      flavor: '“可在 0.001 秒内算出弱点坐标的要害解析芯片。”',
    },
    deadly_edge: {
      name: '致命之刃',
      summary: '暴击倍率额外提高 35%。',
      flavor: '“在贯穿要害的瞬间进一步放大冲击波的驱动系附件。”',
    },
    pinpoint: {
      name: '定点狙击',
      summary: '基础暴击率 +2.5% / 暴击倍率额外提高 20%。',
      flavor: '“从 88 号（SHOOTING STAR）模拟战记录中提取的精密瞄准核心。”（418,100日前）',
    },
  },

  // ----------------------------------------------------------
  // MOD Filter Categories (MOD_FILTER_CATEGORIES)
  // ----------------------------------------------------------
  modCategories: {
    all: '全部',
    damage: '火力 / 躯干',
    speed_area: '速度 / 范围',
    ammo: '弹匣 / 装填 / 能量',
    thermal: '热能武器 (热能 / 熔解 / 加速)',
    special: '特殊 (多重 / 分裂 / 异常)',
  },

  // ----------------------------------------------------------
  // MOD Effect Labels (MOD_EFFECT_LABELS + IRREGULAR_INVERT_POOL)
  // ----------------------------------------------------------
  modEffectLabels: {
    damageMorePct: '伤害',
    attackSpeedMorePct: '攻击速度',
    areaMorePct: '攻击范围',
    rangeMorePct: '射程',
    bulletSpeedMorePct: '弹道速度',
    magazineMorePct: '弹匣容量',
    reloadSpeedMorePct: '装填速度',
    postureMorePct: '躯干伤害',
    breakDamageMorePct: '破防伤害倍率',
    energyCostLessPct: '能量消耗',
    thermalDamageMorePct: '热能伤害',
    heatWidthMorePct: '热能区域宽度',
    heatSpeedMorePct: '热能伤害加速',
    heatEnergyCostLessPct: '热能武器能量消耗',
    heatDecayBonusSec: '热能伤害持续时间',
    meltdownVulnPct: '熔解承受伤害',
    ailmentChanceMorePct: '异常状态施加几率',
    ailmentBuildupMorePct: '异常状态累积效率',
    critChanceMorePct: '暴击率',
    critMultMorePct: '暴击倍率',
    baseCritChanceAddPct: '基础暴击率',
  },

  // ----------------------------------------------------------
  // Crafting Patches (PATCH_CATALOG — all 5 entries)
  // ----------------------------------------------------------
  patches: {
    modify: {
      name: '修改补丁',
      shortName: '修改',
      desc: '保持所选词缀的阶级不变，将其替换为其他种类的词缀。',
      detail: '保留当前阶级，将所选词缀重铸为其他可选种类。',
      flavor: '“不满意的特性就改写掉。反正已经没人会看规格书了。”（整备班长 谷本 / 4,812,110日前）',
    },
    adjust: {
      name: '调整补丁',
      shortName: '调整',
      desc: '保持所选词缀的阶级与种类不变，重新随机其数值。',
      detail: '保留阶级与词缀种类，在该阶级范围内重新随机数值。',
      flavor: '“同样的电路，哪怕多点一滴焊锡，输出就能往上窜几个百分点。”（4,812,308日前）',
    },
    improve: {
      name: '改进补丁',
      shortName: '改进',
      desc: '有几率使所选词缀提升 1 个阶级。阶级越低越容易成功。最高可提升至 Tier 1。',
      detail: '成功时使所选词缀提升 1 个阶级（最高至 Tier 1）。',
      flavor: '“强行把电路拉升到规格外高阶层的应急补丁。失败了可别哭。”（4,811,940日前）',
    },
    add: {
      name: '追加补丁',
      shortName: '追加',
      desc: '有几率使装备增加 1 条新词缀。已有词缀越少越容易成功。最多可增至 6 条词缀。',
      detail: '成功时随机追加 1 条新词缀（上限共 6 条）。',
      flavor: '“有空端子就全插满。我们从一开始就没余力留白。”（4,812,005日前）',
    },
    expand: {
      name: '扩容补丁',
      shortName: '扩容',
      desc: '有几率使武器的 MOD 面板增加 1 格槽位。槽位越少越容易成功。最多可扩容至 12 格。',
      detail: '成功时解锁武器 MOD 面板的 1 个额外格位（上限共 12 格）。',
      flavor: '“保修？早就过期了。把第3行撬开还没烧毁的机体才配带回来。”（整备班长 谷本 / 4,811,880日前）',
    },
  },

  // ----------------------------------------------------------
  // Equipment Affixes (EQUIP_AFFIX_POOL — all 48 entries)
  // ----------------------------------------------------------
  affixes: {
    localBaseDamagePct: { label: '基础攻击力', fmt: (v) => `基础攻击力 +${v}%` },
    localBaseSpeedPct: { label: '基础攻击速度', fmt: (v) => `基础攻击速度 +${v}%` },
    maxHp: { label: '最大生命', fmt: (v) => `最大生命提高 ${v}%` },
    maxEnergy: { label: '最大能量', fmt: (v) => `最大能量提高 ${v}%` },
    energyRegen: { label: '能量回复', fmt: (v) => `能量回复提高 ${v}%` },
    allDamage: { label: '所有伤害', fmt: (v) => `所有伤害提高 ${v}%` },
    meleeDamage: { label: '近战伤害', fmt: (v) => `近战伤害提高 ${v}%` },
    gunDamage: { label: '机枪伤害', fmt: (v) => `机枪伤害提高 ${v}%` },
    rifleDamage: { label: '步枪伤害', fmt: (v) => `步枪伤害提高 ${v}%` },
    missileDamage: { label: '导弹伤害', fmt: (v) => `导弹伤害提高 ${v}%` },
    pulseDamage: { label: '脉冲伤害', fmt: (v) => `脉冲伤害提高 ${v}%` },
    thermalDamage: { label: '热能伤害', fmt: (v) => `热能伤害提高 ${v}%` },
    physicalDamage: { label: '物理伤害', fmt: (v) => `物理伤害提高 ${v}%` },
    explosiveDamage: { label: '爆破伤害', fmt: (v) => `爆破伤害提高 ${v}%` },
    emDamage: { label: '电磁伤害', fmt: (v) => `电磁伤害提高 ${v}%` },
    allAttackSpeed: { label: '所有攻击速度', fmt: (v) => `所有攻击速度提高 ${v}%` },
    gunAttackSpeed: { label: '机枪攻击速度', fmt: (v) => `机枪攻击速度提高 ${v}%` },
    meleeSpeed: { label: '近战攻击速度', fmt: (v) => `近战攻击速度提高 ${v}%` },
    allAttackArea: { label: '所有攻击范围', fmt: (v) => `所有攻击范围提高 ${v}%` },
    meleeRange: { label: '近战射程', fmt: (v) => `近战射程提高 ${v}%` },
    meleeArc: { label: '近战攻击角度', fmt: (v) => `近战攻击角度提高 ${v}%` },
    gunRange: { label: '机枪射程', fmt: (v) => `机枪射程提高 ${v}%` },
    gunArea: { label: '机枪攻击范围', fmt: (v) => `机枪攻击范围提高 ${v}%` },
    allProjectileSpeed: { label: '所有弹道速度', fmt: (v) => `所有弹道速度提高 ${v}%` },
    magazineSize: { label: '弹匣容量', fmt: (v) => `弹匣容量提高 ${v}%` },
    reloadSpeed: { label: '装填速度', fmt: (v) => `装填速度提高 ${v}%` },
    freeAmmoChancePct: { label: '不消耗弹药几率', fmt: (v) => `${v}% 几率不消耗弹药` },
    instantReloadChancePct: { label: '立即装填几率', fmt: (v) => `${v}% 几率立即完成装填` },
    postureDamage: { label: '躯干伤害', fmt: (v) => `躯干伤害提高 ${v}%` },
    breakDamageMult: { label: '破防伤害倍率', fmt: (v) => `破防伤害倍率提高 ${v}%` },
    dodgeCooldownEff: { label: '闪避冷却回复速度', fmt: (v) => `闪避冷却回复速度提高 ${v}%` },
    dodgeInvuln: { label: '闪避无敌时间', fmt: (v) => `闪避无敌时间提高 ${v}%` },
    moveSpeed: { label: '移动速度', fmt: (v) => `移动速度提高 ${v}%` },
    shieldDiameter: { label: '护盾直径', fmt: (v) => `护盾直径 +${v}` },
    dmgReductionPct: { label: '伤害减免', fmt: (v) => `伤害减免 +${v}%` },
    lifeRegenPctPerSec: { label: '每秒生命自动回复', fmt: (v) => `每秒自动回复最大生命的 ${v}%` },
    repairHealAmount: { label: '修复回复量', fmt: (v) => `修复回复量提高 ${v}%` },
    meleeLeechPct: { label: '近战生命偷取', fmt: (v) => `将近战伤害的 ${v}% 偷取为生命` },
    ailmentAvoidChancePct: { label: '异常状态回避几率', fmt: (v) => `异常状态回避几率 +${v}%` },
    ailmentThresholdIncPct: { label: '异常状态阈值', fmt: (v) => `异常状态阈值提高 ${v}%` },
    traumaChancePct: { label: '外伤几率', fmt: (v) => `外伤几率 +${v}%` },
    magnetChancePct: { label: '磁化几率', fmt: (v) => `磁化几率 +${v}%` },
    aftershockChancePct: { label: '余波几率', fmt: (v) => `余波几率 +${v}%` },
    critChance: { label: '暴击率', fmt: (v) => `暴击率提高 ${v}%` },
    critMultiplier: { label: '暴击倍率', fmt: (v) => `暴击倍率提高 ${v}%` },
    attrCalc: { label: '运算', fmt: (v) => `运算 +${v}` },
    attrDrive: { label: '驱动', fmt: (v) => `驱动 +${v}` },
    attrCirc: { label: '循环', fmt: (v) => `循环 +${v}` },
  },

  // ----------------------------------------------------------
  // Mission Key Downsides (KEY_DOWNSIDE_POOL — all 16 entries)
  // ----------------------------------------------------------
  keyDownsides: {
    enemyHpPct: { label: '敌方生命', fmt: (v) => `敌方生命 +${v}%` },
    enemyDamagePct: { label: '敌方伤害', fmt: (v) => `敌方伤害 +${v}%` },
    enemyPosturePct: { label: '敌方躯干耐久', fmt: (v) => `敌方躯干耐久 +${v}%` },
    enemySpawnPct: { label: '敌方刷新数量与频率', fmt: (v) => `敌方刷新数量与频率 +${v}%` },
    enemyAilmentPct: {
      label: '敌方异常状态施加几率与累积效率',
      fmt: (v) => {
        const buildup = Math.min(500, Math.round((Number(v) * 500) / 55));
        return `敌方异常状态施加几率 +${v}% / 累积效率 +${buildup}%`;
      },
    },
    enemySpeedPct: { label: '敌方移动与弹道速度', fmt: (v) => `敌方移动与弹道速度 +${v}%` },
    enemyDrAddPct: { label: '敌方伤害减免', fmt: (v) => `敌方伤害减免 +${v}%` },
    enemyCritChancePct: { label: '敌方暴击率', fmt: (v) => `敌方暴击率提高 ${v}%` },
    enemyCritMultAddPct: { label: '敌方暴击倍率', fmt: (v) => `敌方暴击倍率 +${v}%` },
    playerDamageLessPct: { label: '自机伤害额外降低', fmt: (v) => `自机伤害额外降低 ${v}%` },
    playerDamageTakenMorePct: { label: '自机承受伤害额外提高', fmt: (v) => `自机承受伤害额外提高 ${v}%` },
    playerGuardRateSubPct: { label: '自机防御率降低', fmt: (v) => `自机防御率 -${v}%` },
    playerDrSubPct: { label: '自机伤害减免降低', fmt: (v) => `自机伤害减免 -${v}%` },
    playerBreakMultLessPct: { label: '自机破防伤害倍率额外降低', fmt: (v) => `自机破防伤害倍率额外降低 ${v}%` },
    playerRecoveryLessPct: { label: '自机生命回复量额外降低', fmt: (v) => `自机生命回复量额外降低 ${v}%` },
    playerCritChanceLessPct: { label: '自机暴击率额外降低', fmt: (v) => `自机暴击率额外降低 ${v}%` },
  },

  // ----------------------------------------------------------
  // Mission Key Upsides (KEY_UPSIDE_POOL — all 17 entries)
  // ----------------------------------------------------------
  keyUpsides: {
    modDropPct: { label: 'MOD 掉落率', fmt: (v) => `MOD 掉落率 +${v}%` },
    goldGainPct: { label: '金币获取量', fmt: (v) => `金币获取量 +${v}%` },
    equipDropPct: { label: '装备掉落率', fmt: (v) => `装备掉落率 +${v}%` },
    xpGainPct: { label: '经验获取量', fmt: (v) => `经验获取量 +${v}%` },
    patchDropPct: { label: '补丁获取量', fmt: (v) => `补丁获取量 +${v}%` },
    keyDropPct: { label: '密钥获取量', fmt: (v) => `密钥获取量 +${v}%` },
    playerDamagePct: { label: '自机伤害', fmt: (v) => `自机伤害提高 ${v}%` },
    playerAttackSpeedPct: { label: '自机攻击速度', fmt: (v) => `自机攻击速度提高 ${v}%` },
    playerMaxHpPct: { label: '自机最大生命', fmt: (v) => `自机最大生命提高 ${v}%` },
    playerMoveSpeedPct: { label: '自机移动速度', fmt: (v) => `自机移动速度提高 ${v}%` },
    playerCritChancePct: { label: '自机暴击率', fmt: (v) => `自机暴击率提高 ${v}%` },
    playerCritMultAddPct: { label: '自机暴击倍率', fmt: (v) => `自机暴击倍率 +${v}%` },
    enemyHpLessPct: { label: '敌方生命额外降低', fmt: (v) => `敌方生命额外降低 ${v}%` },
    enemyDamageLessPct: { label: '敌方伤害额外降低', fmt: (v) => `敌方伤害额外降低 ${v}%` },
    enemyPostureLessPct: { label: '敌方躯干耐久额外降低', fmt: (v) => `敌方躯干耐久额外降低 ${v}%` },
    enemySpeedLessPct: { label: '敌方移动与弹道速度额外降低', fmt: (v) => `敌方移动与弹道速度额外降低 ${v}%` },
    enemyCritChanceLessPct: { label: '敌方暴击率额外降低', fmt: (v) => `敌方暴击率额外降低 ${v}%` },
  },

  // ----------------------------------------------------------
  // Unique Equipment (UNIQUE_EQUIPMENT_CATALOG — all 24 entries)
  // ----------------------------------------------------------
  uniques: {
    // ---- Saber (3) ----
    uniq_saber_nova: {
      name: '零式·太阳锤',
      subtitle: '传奇光剑',
      categoryLabel: '光剑 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“光是举起来，肘部液压就会发出哀鸣。但若是要塞之星，甚至无需挥舞——只需蓄力，然后砸下即可。”（驱动部门重装班 / 出货延迟第12日试作书）',
      mods: {
        localBaseSpeedPct: () => '基础攻击速度降低 90%',
        localBaseDamagePct: (v) => `基础攻击力提高 ${v}%`,
      },
    },
    uniq_saber_dump: {
      name: '卡夫卡的红茶罐',
      subtitle: '传奇光剑',
      categoryLabel: '光剑 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“用遗落在整备班休息室的铁皮罐切削而成的轻量剑柄。刃薄如纸，却足以充当全弹倾泻的扳机。——哪怕在那颗星球上，下午三点泡茶的习惯大概也早已不复存在了吧。”',
      mods: {
        meleeEnergyCostRedPct: (v) => `近战攻击的能量消耗降低 ${v}%`,
        localBaseDamagePct: () => '基础攻击力降低 90%',
      },
    },
    uniq_saber_dual: {
      name: '泽法鲁克斯',
      subtitle: '传奇光剑',
      categoryLabel: '光剑 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“看到把双刃绑在双臂上的 21 号（STEEL）模拟战记录后，一名技师啼笑皆非地拟定了这套左臂挂载规格。图纸边缘写着：‘人类做不到，但这些家伙能双刃交锋。’”',
      mods: {
        canEquipInGunSlot: () => '可装备在机枪槽位中',
      },
    },

    // ---- Rifle (3) ----
    uniq_rifle_th: {
      name: '连律扳机',
      subtitle: '传奇步枪',
      categoryLabel: '步枪 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“每扣动一次扳机，后坐力控制芯片便会双重脉动。‘交付地的天空很辽阔，弹幕可得铺厚一点啊！’——如此笑着的运算部门年轻技师，最终没能赶上末班撤离穿梭机。”',
      mods: {
        triggerHappyGainAdd: (v) => `扳机狂热获得层数 +${v}`,
      },
    },
    uniq_rifle_scar: {
      name: '三月兔的鞋带',
      subtitle: '传奇步枪',
      categoryLabel: '步枪 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“将痛觉模拟电路增益调低一半的非正规缓冲枪管。窥见过不屈框架设计图的整备员森田在日志中写道：‘至少，我想帮它减轻一点亲手射穿自己的痛苦。’”',
      mods: {
        mentalScarSelfDmgLessPct: (v) => `心伤造成的自伤伤害额外降低 ${v}%`,
      },
    },
    uniq_rifle_bounce: {
      name: '奎里贝尔',
      subtitle: '传奇步枪',
      categoryLabel: '步枪 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“封闭试验区画的舱壁本该吸收跳弹。看着子弹越弹越快的异常弹道，09 号（SENTINEL）低语道：‘简直是无处可逃的箱庭啊。’”',
      mods: {
        rifleBounceDmgMorePct: (v) => `步枪子弹每次在屏幕边缘反弹时，伤害额外提高 ${v}%`,
        rifleBounceSpeedMorePct: (v) => `步枪子弹每次在屏幕边缘反弹时，弹道速度额外提高 ${v}%`,
      },
    },

    // ---- Missile (3) ----
    uniq_missile_aftershock: {
      name: '余震律·零四',
      subtitle: '传奇导弹',
      categoryLabel: '导弹 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“第一道冲击波尚未平息，下一次引爆信号便已切入。残缺数据包中记载，昔日令母星沿海都市沉没的‘初震’亦是如此连绵不绝。”',
      mods: {
        aftershockCooldownRedSec: (v) => `余波冷却时间缩短 ${Number(v).toFixed(1)} 秒`,
      },
    },
    uniq_missile_mirage: {
      name: '晚霞邮筒',
      subtitle: '传奇导弹',
      categoryLabel: '导弹 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“强行将残影投影器输出翻倍的改造发射巢。14 号（MISSILE MAN）扣上弹匣笑道：‘比一个人开火热闹多了——哪怕是寄不到任何地址的烟花。’”',
      mods: {
        mirageMaxAdd: (v) => `最大幻影数量 +${v}`,
      },
    },
    uniq_missile_freeammo: {
      name: '瓦尔内拉',
      subtitle: '传奇导弹',
      categoryLabel: '导弹 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“分子重构单元会在抛壳瞬间复制弹头。自补给舰断绝以来四百万日，这便是军械库-2232 弹匣从未枯竭的一枚微小碎片。”',
      mods: {
        freeAmmoChancePctUnique: (v) => `${v}% 几率不消耗弹药`,
      },
    },

    // ---- Pulse (3) ----
    uniq_pulse_one: {
      name: '单发过临界',
      subtitle: '传奇脉冲',
      categoryLabel: '脉冲 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“将所有电容器串联至唯一一击的危险脉冲发射器。‘在第二发之前分出胜负。在母星，已经没人能打出第二发了。’——设计图空白处的潦草字迹。”',
      mods: {
        localBaseDamagePct: (v) => `基础攻击力提高 ${v}%`,
        localMagazineFixed1: () => '弹匣容量固定为 1',
      },
    },
    uniq_pulse_crit: {
      name: '玻璃金鱼缸',
      subtitle: '传奇脉冲',
      categoryLabel: '脉冲 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“贯穿要害的精度堪称完美，但多余的破坏力会全部逸散为电磁干扰。‘不是为了毁灭，而是为了制止的光’——曾为母星都市警备队采用的规格残骸。”',
      mods: {
        uniqueCritChanceIncPct: (v) => `暴击率提高 ${v}%`,
        uniqueCritMultLocked100: () => '暴击倍率固定为 100%',
      },
    },
    uniq_pulse_lastround: {
      name: '梅吉德隆',
      subtitle: '传奇脉冲',
      categoryLabel: '脉冲 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“唯有最后一发会令安全阀从物理层面彻底烧穿。42 号（COMPRESSOR）静静说道：‘终结之前最为耀眼，星辰与兵器皆是如此。’”',
      mods: {
        localLastRoundDmgMorePct: (v) => `此武器仅剩 1 发弹药时，此武器伤害额外提高 ${v}%`,
      },
    },

    // ---- Beam (3) ----
    uniq_beam_leech: {
      name: '血热回流炉',
      subtitle: '传奇光束',
      categoryLabel: '光束 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“循环部门的禁忌炉心，回收目标熔化时的辐射热并直接输送至自机装甲修复。‘既然热量会被夺走，那就夺回来’——本应送往冰封星球的最后希望。”',
      mods: {
        uniqueHeatLeechHighestPct: (v) => `回复相当于当前造成最高热能伤害 ${v}% 的生命`,
      },
    },
    uniq_beam_accel: {
      name: '忘却汽水',
      subtitle: '传奇光束',
      categoryLabel: '光束 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“名副其实的一次性照射器，以高压反应剂替代冷却液直接灌入炉心。17 号（HEATER）心满意足地笑道：‘若能在一瞬燃尽，倒也不坏。’”',
      mods: {
        localHeatSpeedMorePct: (v) => `此武器的热能伤害加速额外提高 ${v}%`,
        localHeatEnergyCostIncPct: (v) => `能量消耗提高 ${v}%`,
      },
    },
    uniq_beam_incin: {
      name: '萨尔福莉亚',
      subtitle: '传奇光束',
      categoryLabel: '光束 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“将量子炉心涨落逆流回焚毁电路的异端透镜。循环部门技师留下一句话便关闭了日志：‘这与母星天空最后烧作绯红的那一刻，波长分毫不差。’”',
      mods: {
        heatCritGrantsIncinerator: () => '热能伤害触发暴击时，获得 1 层焚毁者',
      },
    },

    // ---- Wing (3) ----
    uniq_wing_phantom: {
      name: '虚空看破之翼',
      subtitle: '传奇翼',
      categoryLabel: '翼 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“在传感器上自行投影虚拟弹幕，令机体将任意闪避动作误判为‘极限看破’的欺骗之翼。33 号（TWIN）之一嗤笑道：‘把扑空当成战功，真像人类的主意。’”',
      mods: {
        dodgeCountsAsEvade: () => '进行闪避时，视为成功闪避了敌人攻击',
      },
    },
    uniq_wing_breakwave: {
      name: '五月的白伞',
      subtitle: '传奇翼',
      categoryLabel: '翼 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“将擦身而过瞬间的气压差转化为电磁破碎波的试作翼。交付地星球曾有过落雨的季节；档案馆影像里，人们撑开白色伞面仰望天空。”',
      mods: {
        evadeBreakWave: () => '闪避敌人攻击时，以自身为中心释放波动（基础半径 300px），使命中的敌人破防',
      },
    },
    uniq_wing_uturn: {
      name: '埃癸斯帷幕',
      subtitle: '传奇翼',
      categoryLabel: '翼 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“将急停惯性直接钉死在空间中，刻下持续两秒的绝壁。整备班长谷本难得赞叹道：‘能把狼狈折返变成反击，真是懦夫的杰作。’”',
      mods: {
        uTurnParryBarrier: () => '折返时，展开一道具有弹反判定的短弧形屏障，持续 2 秒（冷却时间 3 秒）',
      },
    },

    // ---- Booster (3) ----
    uniq_booster_no_dodge: {
      name: '不动炉心·无限循环',
      subtitle: '传奇推进器',
      categoryLabel: '推进器 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“彻底拆除紧急闪避喷口，把直连式能量回流管硬塞进腾出空间的疯狂推进器。‘别躲，硬扛下来烧穿一切’——字里行间透着要塞计划末期的焦灼。”',
      mods: {
        cannotDodge: () => '无法闪避',
        uniqueEnergyRegenPctPerSec: (v) => `每秒自动回复最大能量的 ${v}%`,
      },
    },
    uniq_booster_fast: {
      name: '卷笔刀的振翅声',
      subtitle: '传奇推进器',
      categoryLabel: '推进器 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“限制器封印早在四百万年前便已锈落，从此永远全功率轰鸣。88 号（SHOOTING STAR）曾说：‘有了这般速度，我甚至觉得自己能追上星光。’”',
      mods: {
        uniqueMoveSpeedMorePct: (v) => `移动速度额外提高 ${v}%`,
      },
    },
    uniq_booster_heavy: {
      name: '巴尔杜尔加',
      subtitle: '传奇推进器',
      categoryLabel: '推进器 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“与其说是推进器，不如说是用来背负装甲舱壁的铁块。在母星最后的防线上，重装机体一步未退地化作护盾，最终沉入灰海。”',
      mods: {
        uniqueMoveSpeedLessPct: (v) => `移动速度额外降低 ${v}%`,
        uniqueMaxHpFlat: (v) => `最大生命 +${v}`,
      },
    },

    // ---- System Core (3) ----
    uniq_core_charges: {
      name: '三极共鸣核',
      subtitle: '传奇系统核心',
      categoryLabel: '系统核心 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“强行将达人、霸者、铁人三条回路并入同轴总线的极限中枢。运算部门主任莲与驱动部门主任圭最后交换的设计图中，无人测试过的第四方案。”',
      mods: {
        allChargeMaxAdd: (v) => `所有充能上限 +${v}`,
      },
    },
    uniq_core_ailment: {
      name: '凉汤的记忆',
      subtitle: '传奇系统核心',
      categoryLabel: '系统核心 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“切断一切痛觉反馈与过载警报，只为带伤继续运转的虚无中枢。据说最后的值班技师坐在断联的显示器前，只抿了一口早已凉透的汤。”',
      mods: {
        immuneToAilmentEffects: () => '不受异常状态影响',
        selfAlwaysTraumaMagnet: () => '自身始终处于外伤与磁化状态',
      },
    },
    uniq_core_modboost: {
      name: '奥姆尼格里斯',
      subtitle: '传奇系统核心',
      categoryLabel: '系统核心 (传奇)',
      dropSource: 'UBER考官掉落',
      flavor: '“以规格外带宽向武器 MOD 面板输送过电压的黄金量子中枢。那是交付地星球最后仍在运转的中继卫星上，唯一回收到的完好部件。”',
      mods: {
        modEffectMorePct: (v) => `MOD 效果额外提高 ${v}%`,
      },
    },
  },

  // Flat fallback lookup by modId when uniqueId is omitted
  uniqueMods: {
    localBaseSpeedPct: (v) => (v < 0 ? `基础攻击速度降低 ${Math.abs(v)}%` : `基础攻击速度提高 ${v}%`),
    localBaseDamagePct: (v) => (v < 0 ? `基础攻击力降低 ${Math.abs(v)}%` : `基础攻击力提高 ${v}%`),
    meleeEnergyCostRedPct: (v) => `近战攻击的能量消耗降低 ${v}%`,
    canEquipInGunSlot: () => '可装备在机枪槽位中',
    triggerHappyGainAdd: (v) => `扳机狂热获得层数 +${v}`,
    mentalScarSelfDmgLessPct: (v) => `心伤造成的自伤伤害额外降低 ${v}%`,
    rifleBounceDmgMorePct: (v) => `步枪子弹每次在屏幕边缘反弹时，伤害额外提高 ${v}%`,
    rifleBounceSpeedMorePct: (v) => `步枪子弹每次在屏幕边缘反弹时，弹道速度额外提高 ${v}%`,
    aftershockCooldownRedSec: (v) => `余波冷却时间缩短 ${Number(v).toFixed(1)} 秒`,
    mirageMaxAdd: (v) => `最大幻影数量 +${v}`,
    freeAmmoChancePctUnique: (v) => `${v}% 几率不消耗弹药`,
    localMagazineFixed1: () => '弹匣容量固定为 1',
    uniqueCritChanceIncPct: (v) => `暴击率提高 ${v}%`,
    uniqueCritMultLocked100: () => '暴击倍率固定为 100%',
    localLastRoundDmgMorePct: (v) => `此武器仅剩 1 发弹药时，此武器伤害额外提高 ${v}%`,
    uniqueHeatLeechHighestPct: (v) => `回复相当于当前造成最高热能伤害 ${v}% 的生命`,
    localHeatSpeedMorePct: (v) => `此武器的热能伤害加速额外提高 ${v}%`,
    localHeatEnergyCostIncPct: (v) => `能量消耗提高 ${v}%`,
    heatCritGrantsIncinerator: () => '热能伤害触发暴击时，获得 1 层焚毁者',
    dodgeCountsAsEvade: () => '进行闪避时，视为成功闪避了敌人攻击',
    evadeBreakWave: () => '闪避敌人攻击时，以自身为中心释放波动（基础半径 300px），使命中的敌人破防',
    uTurnParryBarrier: () => '折返时，展开一道具有弹反判定的短弧形屏障，持续 2 秒（冷却时间 3 秒）',
    cannotDodge: () => '无法闪避',
    uniqueEnergyRegenPctPerSec: (v) => `每秒自动回复最大能量的 ${v}%`,
    uniqueMoveSpeedMorePct: (v) => `移动速度额外提高 ${v}%`,
    uniqueMoveSpeedLessPct: (v) => `移动速度额外降低 ${v}%`,
    uniqueMaxHpFlat: (v) => `最大生命 +${v}`,
    allChargeMaxAdd: (v) => `所有充能上限 +${v}`,
    immuneToAilmentEffects: () => '不受异常状态影响',
    selfAlwaysTraumaMagnet: () => '自身始终处于外伤与磁化状态',
    modEffectMorePct: (v) => `MOD 效果额外提高 ${v}%`,
  },

  // ----------------------------------------------------------
  // Milestones (MILESTONE_DEFS — stages 0..16, all 17 entries)
  // ----------------------------------------------------------
  milestones: {
    '0': {
      title: '普通任务全制霸（M1–M11）',
      shortLabel: 'NORMAL',
      target: '通关 M1–M11（普通）',
      reward: '必定掉落 M1 密钥 I / 解锁 MOD 商店 / 1 个配置方案槽',
      rewardSummary: '必定掉落 M1 密钥 I / 解锁 MOD 商店 / 1 个配置方案槽',
      desc: '解锁终局玩法（任务密钥系统）、MOD 商店与第 1 个配置方案槽。',
      unlocks: [
        '解锁终局玩法（任务密钥系统）',
        '解锁商店“MOD 商店”',
        '解锁配置方案槽 1',
      ],
    },
    '1': {
      title: '阶位 I 全制霸（M1–M11）',
      shortLabel: 'RANK I',
      target: '通关 M1–M11（阶位 I）',
      reward: '解锁武器强化（+1）/ 解锁超载信标',
      rewardSummary: '解锁武器强化（+1）/ 解锁超载信标',
      desc: '解锁武器强化（最高 +1）与随机事件“超载信标”（最多 1 座）。',
      unlocks: [
        '解锁商店“武器强化”（最高 +1）',
        '⚡ 解锁随机事件：超载信标（最多 1 座）',
      ],
    },
    '2': {
      title: '阶位 II 全制霸（M1–M11）',
      shortLabel: 'RANK II',
      target: '通关 M1–M11（阶位 II）',
      reward: '★ 观星者点数 +1 / 配置方案槽 +1 / 永久：装备掉落率 +10%',
      rewardSummary: '★ 观星者点数 +1 / 配置方案槽 +1 / 永久：装备掉落率 +10%',
      desc: '获得 +1 观星者点数、+1 配置方案槽（共 2 槽）以及永久 +10% 装备掉落率。',
      unlocks: [
        '★ 观星者点数 +1（进阶专精树，共 1 点）',
        '机体配置方案槽 +1（共 2 槽）',
        '永久：装备掉落率 +10%',
      ],
    },
    '3': {
      title: '阶位 III 全制霸（M1–M11）',
      shortLabel: 'RANK III',
      target: '通关 M1–M11（阶位 III）',
      reward: '解锁补丁终端 / 解禁补丁掉落',
      rewardSummary: '解锁补丁终端 / 解禁补丁掉落',
      desc: '解锁补丁终端，并使任务中开始掉落全部 5 种制作补丁。',
      unlocks: [
        '🧩 解锁补丁终端',
        '任务中开始掉落全部 5 种补丁',
      ],
    },
    '4': {
      title: '阶位 IV 全制霸（M1–M11）',
      shortLabel: 'RANK IV',
      target: '通关 M1–M11（阶位 IV）',
      reward: '武器强化 +2 / 解锁异常机体“BUG-404” / MOD 掉落率 +10%',
      rewardSummary: '武器强化 +2 / 解锁异常机体“BUG-404” / MOD 掉落率 +10%',
      desc: '武器强化上限提升至 +2，解锁异常机体“BUG-404”闯入，并获得永久 +10% MOD 掉落率。',
      unlocks: [
        '解锁武器强化上限 +2',
        '⚠ 解锁异常机体闯入“BUG-404”（最多 1 架）',
        '永久：MOD 掉落率 +10%',
      ],
    },
    '5': {
      title: '阶位 V 全制霸（M1–M11）',
      shortLabel: 'RANK V',
      target: '通关 M1–M11（阶位 V）',
      reward: '解锁异变MOD / 配置方案槽 +1 / MOD 商店刷新费用 -20%',
      rewardSummary: '解锁异变MOD / 配置方案槽 +1 / MOD 商店刷新费用 -20%',
      desc: '解锁使用数据碎片转化异变MOD、+1 配置方案槽（共 3 槽）及 MOD 商店刷新费用 -20%。',
      unlocks: [
        '⚡ 解锁商店“异变MOD”（消耗数据碎片将 MOD 转化为异变MOD）',
        '机体配置方案槽 +1（共 3 槽）',
        '永久：MOD 商店刷新费用 -20%',
      ],
    },
    '6': {
      title: '阶位 VI 全制霸（M1–M11）',
      shortLabel: 'RANK VI',
      target: '通关 M1–M11（阶位 VI）',
      reward: '追加异常机体“ERR-500” / 补丁掉落率 +15% / +2 SP',
      rewardSummary: '追加异常机体“ERR-500” / 补丁掉落率 +15% / +2 SP',
      desc: '追加解锁异常机体“ERR-500”闯入（共 2 种）、永久 +15% 补丁掉落率及额外 +2 SP。',
      unlocks: [
        '⚠ 追加异常机体闯入“ERR-500”（共 2 种）',
        '永久：补丁掉落率 +15%',
        '奖励 +2 SP',
      ],
    },
    '7': {
      title: '阶位 VII 全制霸（M1–M11）',
      shortLabel: 'RANK VII',
      target: '通关 M1–M11（阶位 VII）',
      reward: '武器强化 +3 / 超载信标上限扩展至 2 座',
      rewardSummary: '武器强化 +3 / 超载信标上限扩展至 2 座',
      desc: '武器强化上限提升至 +3，并将超载信标扩展至单次任务最多 2 座（支持双重启动）。',
      unlocks: [
        '解锁武器强化上限 +3',
        '⚡ 超载信标扩展（单次任务最多 2 座，支持双重启动）',
      ],
    },
    '8': {
      title: '阶位 VIII 全制霸（M1–M11）',
      shortLabel: 'RANK VIII',
      target: '通关 M1–M11（阶位 VIII）',
      reward: '★ 观星者点数 +1 / 配置方案槽 +1 / 永久：高阶词缀率 +10%',
      rewardSummary: '★ 观星者点数 +1 / 配置方案槽 +1 / 永久：高阶词缀率 +10%',
      desc: '获得 +1 观星者点数（共 2 点）、+1 配置方案槽（共 4 槽）及永久 +10% 高阶词缀率。',
      unlocks: [
        '机体配置方案槽 +1（共 4 槽）',
        '★ 观星者点数 +1（共 2 点）',
        '永久：高阶词缀率 +10%',
      ],
    },
    '9': {
      title: '阶位 IX 全制霸（M1–M11）',
      shortLabel: 'RANK IX',
      target: '通关 M1–M11（阶位 IX）',
      reward: '异常机体闯入上限增至 2 架 / 装备掉落率 +10% / +2 SP',
      rewardSummary: '异常机体闯入上限增至 2 架 / 装备掉落率 +10% / +2 SP',
      desc: '单次任务异常机体闯入上限扩展至 2 架，并获得永久 +10% 装备掉落率与额外 +2 SP。',
      unlocks: [
        '⚠ 异常机体闯入上限扩展（单次任务最多 2 架）',
        '永久：装备掉落率 +10%',
        '奖励 +2 SP',
      ],
    },
    '10': {
      title: '阶位 X 全制霸（M1–M11）',
      shortLabel: 'RANK X',
      target: '通关 M1–M11（阶位 X）',
      reward: '武器强化上限 +4 / 永久：装备掉落率 +15%',
      rewardSummary: '武器强化上限 +4 / 永久：装备掉落率 +15%',
      desc: '武器强化上限提升至 +4，并获得永久 +15% 装备掉落率。',
      unlocks: [
        '解锁武器强化上限 +4',
        '永久：装备掉落率 +15%',
      ],
    },
    '11': {
      title: '阶位 XI 全制霸（M1–M11）',
      shortLabel: 'RANK XI',
      target: '通关 M1–M11（阶位 XI）',
      reward: '配置方案槽 +1 / 永久：MOD 掉落率 +15%',
      rewardSummary: '配置方案槽 +1 / 永久：MOD 掉落率 +15%',
      desc: '获得 +1 配置方案槽（共 5 槽）及永久 +15% MOD 掉落率。',
      unlocks: [
        '机体配置方案槽 +1（共 5 槽）',
        '永久：MOD 掉落率 +15%',
      ],
    },
    '12': {
      title: '阶位 XII 全制霸（M1–M11）',
      shortLabel: 'RANK XII',
      target: '通关 M1–M11（阶位 XII）',
      reward: '异常机体闯入上限增至 3 架 / 补丁掉落率 +20% / +3 SP',
      rewardSummary: '异常机体闯入上限增至 3 架 / 补丁掉落率 +20% / +3 SP',
      desc: '单次任务异常机体闯入上限扩展至 3 架，并获得永久 +20% 补丁掉落率与额外 +3 SP。',
      unlocks: [
        '⚠ 异常机体闯入上限扩展（单次任务最多 3 架）',
        '永久：补丁掉落率 +20%',
        '奖励 +3 SP',
      ],
    },
    '13': {
      title: '阶位 XIII 全制霸（M1–M11）',
      shortLabel: 'RANK XIII',
      target: '通关 M1–M11（阶位 XIII）',
      reward: '★ 观星者点数 +1 / 武器强化上限 +5',
      rewardSummary: '★ 观星者点数 +1 / 武器强化上限 +5',
      desc: '武器强化上限提升至 +5，并获得 +1 观星者点数（共 3 点）。',
      unlocks: [
        '解锁武器强化上限 +5',
        '★ 观星者点数 +1（共 3 点）',
      ],
    },
    '14': {
      title: '阶位 XIV 全制霸（M1–M11）',
      shortLabel: 'RANK XIV',
      target: '通关 M1–M11（阶位 XIV）',
      reward: '配置方案槽 +1 / 永久：额外密钥掉落率 +20%',
      rewardSummary: '配置方案槽 +1 / 永久：额外密钥掉落率 +20%',
      desc: '获得 +1 配置方案槽（共 6 槽）及永久 +20% 额外密钥掉落率。',
      unlocks: [
        '机体配置方案槽 +1（共 6 槽）',
        '永久：额外密钥掉落率 +20%',
      ],
    },
    '15': {
      title: '阶位 XV 全制霸（M1–M11）',
      shortLabel: 'RANK XV',
      target: '通关 M1–M11（阶位 XV）',
      reward: '永久：6 词缀装备出现率 1.5 倍 / 奖励 +5 SP',
      rewardSummary: '永久：6 词缀装备出现率 1.5 倍 / 奖励 +5 SP',
      desc: '使 6 词缀（极稀有）装备出现率变为 1.5 倍，并获得额外 +5 SP。',
      unlocks: [
        '永久：6 词缀（极稀有）装备出现率 1.5 倍',
        '奖励 +5 SP',
      ],
    },
    '16': {
      title: '阶位 XVI 全制霸（M1–M11）',
      shortLabel: 'RANK XVI',
      target: '通关 M1–M11（阶位 XVI）',
      reward: '解锁 M12 无限试验 / 武器强化无上限 / 永久：装备掉落率 +25%',
      rewardSummary: '解锁 M12 无限试验 / 武器强化无上限 / 永久：装备掉落率 +25%',
      desc: '解锁 M12 无尽模式“无限试验”，解除武器强化上限（+6 以上无限制），并获得永久 +25% 装备掉落率。',
      unlocks: [
        '解锁 M12 无尽模式“无限试验”',
        '解除武器强化上限（+6 以上无限制）',
        '永久：装备掉落率 +25%',
      ],
    },
  },

  // ----------------------------------------------------------
  // Missions (M1..M12)
  // ----------------------------------------------------------
  missions: {
    '1': {
      tag: 'M1 // 歼灭',
      name: 'M1 歼灭',
      shortName: 'ANNIHILATION',
      desc: '歼灭源源不断涌来的敌方部队。',
      specialty: '集群作战',
    },
    '2': {
      tag: 'M2 // BOSS',
      name: 'M2 哨兵',
      shortName: 'SENTINEL',
      desc: '讨伐重型首领“TEST SENTINEL”（利用弹反削减躯干以触发破防）。',
      specialty: '考官 No.09 // 重装防御',
    },
    '3': {
      tag: 'M3 // BOSS',
      name: 'M3 导弹人',
      shortName: 'MISSILE MAN',
      desc: '击破兼具左右 10 联导弹齐射与突进斩击的“MISSILE MAN”（弹反导弹可触发连锁殉爆）。',
      specialty: '考官 No.14 // 齐射与突进',
    },
    '4': {
      tag: 'M4 // 破坏',
      name: 'M4 破坏',
      shortName: 'DESTRUCTION',
      desc: '突破敌方阻挠，摧毁全部 5 座破坏目标。',
      specialty: '目标破坏',
    },
    '5': {
      tag: 'M5 // BOSS',
      name: 'M5 炽热者',
      shortName: 'HEATER',
      desc: '讨伐挥舞追踪扫射粗壮热能光束的首领“HEATER”。',
      specialty: '考官 No.17 // 热能光束',
    },
    '6': {
      tag: 'M6 // BOSS',
      name: 'M6 钢铁',
      shortName: 'STEEL',
      desc: '讨伐施展近战 4 连击与召唤剑的剑士首领“STEEL”。',
      specialty: '考官 No.21 // 剑术大师',
    },
    '7': {
      tag: 'M7 // 生存',
      name: 'M7 生存',
      shortName: 'SURVIVAL',
      desc: '抵御来自四面八方的弹幕与敌方部队，存活 30 秒。',
      specialty: '30 秒生存',
    },
    '8': {
      tag: 'M8 // 双重 BOSS',
      name: 'M8 双子',
      shortName: 'TWIN',
      desc: '讨伐双机协同作战的首领“TWIN”。',
      specialty: '考官 No.33 // 双机联动',
    },
    '9': {
      tag: 'M9 // 占领',
      name: 'M9 占领',
      shortName: 'CAPTURE',
      desc: '顶住敌方干扰，占领 2 处圆形区域。',
      specialty: '区域占领',
    },
    '10': {
      tag: 'M10 // BOSS',
      name: 'M10 压缩者',
      shortName: 'COMPRESSOR',
      desc: '讨伐擅长布设脉冲地雷的首领“COMPRESSOR”。',
      specialty: '考官 No.42 // 脉冲地雷',
    },
    '11': {
      tag: 'M11 // 最终 BOSS',
      name: 'M11 流星',
      shortName: 'SHOOTING STAR',
      desc: '与最终首领“SHOOTING STAR”展开正面决战。',
      specialty: '考官 No.88 // 最终考官',
    },
    '12': {
      tag: 'M12 // 无限试验',
      name: 'M12 无限试验',
      shortName: '∞ 无限试验',
      desc: '无需密钥的极限首领连战（阶位 XVI 及以上强度）。经过 15 秒或击败全部首领后进入下一波。第 20 波起为 2 名普通首领；第 40 波重置成长并出现 1 名 UBER 首领；第 60 波起为 2 名 UBER 首领。每 20 波奖励大幅提升。',
      specialty: '无尽首领连战',
    },
  },

  // ----------------------------------------------------------
  // Stargazers (All 9 Advanced Classes: CL-51..CL-63)
  // ----------------------------------------------------------
  stargazers: {
    'CL-51': {
      name: '弹幕之星',
      title: '观星者规格：弹幕之星',
      code: 'ALG::2048',
      division: '运算部门',
      fullCode: 'ALG::2048 // 运算部门',
      concept: '机枪火力压制 / 扳机狂热 / 全弹倾泻',
      memo: '以扳机狂热与全弹倾泻为核心的双枪巢压制机体。',
      desc: '运算部门的制压火力特化框架，增设背部双联机枪荚舱翼与前臂磁轨炮。依靠全弹倾泻与扳机狂热，单机即可织就绝对弹幕空间。',
      flavor: '“弹药库安全系数？在打空弹匣前把敌人清光就没问题了。”（运算部门 火力班）',
      presetLabel: 'ALG::2048 弹幕之星（脉冲 + 全弹倾泻）',
    },
    'CL-54': {
      name: '异常之星',
      title: '观星者规格：异常之星',
      code: 'ALG::4096',
      division: '运算部门',
      fullCode: 'ALG::4096 // 运算部门',
      concept: '全异常状态施加 / 外伤、磁化与余波',
      memo: '将每次命中化作外伤、磁化与余波累积的实验框架。',
      desc: '运算部门的实验机框架，背部直连外伤、磁化、余波三联安瓿。将一切命中转化为结构侵蚀媒介，令重装甲目标从内部瓦解。',
      flavor: '“别去刮装甲，直接把结构本身腐烂掉。”（运算部门 异常解析班）',
      presetLabel: 'ALG::4096 异常之星（外伤 / 磁化 / 余波）',
    },
    'CL-57': {
      name: '疾风之星',
      title: '观星者规格：疾风之星',
      code: 'ALG::8192',
      division: '运算部门',
      fullCode: 'ALG::8192 // 运算部门',
      concept: '高机动闪避 / 幻影 / 疾风反击',
      memo: '借由闪避生成幻影并触发疾风的超轻量闪避框架。',
      desc: '运算部门的高机动框架，将装甲削减至极限并搭载后掠刃翼与残影投影器。将闪避本身化为反击与加速的起点。',
      flavor: '“以挨打为前提的装甲只是累赘。只要打不中，耐久便是无限。”（运算部门 高机动班）',
      presetLabel: 'ALG::8192 疾风之星（闪避 / 幻影 / 暴击）',
    },
    'CL-58': {
      name: '破碎之星',
      title: '观星者规格：破碎之星',
      code: 'MK-7102/D',
      division: '驱动部门',
      fullCode: 'MK-7102/D // 驱动部门',
      concept: '弹反 / 连锁破防 / 破防突击处决',
      memo: '将弹反与连锁破防转化为毁灭性破防突击的决战近战框架。',
      desc: '驱动部门的决战白刃规格，右臂配装重型打桩机，左臂装备拦截圆盾。在击碎敌人躯干的刹那，将全部能量化作耀眼的连锁突击。',
      flavor: '“弹反、击碎、瞬息了结。这便是近身战的最优解。”（驱动部门 破碎班）',
      presetLabel: 'MK-7102/D 破碎之星（弹反 / 破防突击）',
    },
    'CL-59': {
      name: '要塞之星',
      title: '观星者规格：要塞之星',
      code: 'MK-7205/D',
      division: '驱动部门',
      fullCode: 'MK-7205/D // 驱动部门',
      concept: '重装防御 / 铁人充能 / 引导蓄能新星',
      memo: '正面扛住炮火并蓄力释放蓄能新星的超重装防御框架。',
      desc: '驱动部门的超重装框架，身披六边形堡垒背甲与多层反应肩甲。正面硬接敌方猛攻，再以蓄压完成的蓄能新星焚尽四周。',
      flavor: '“一步不退。把敌人的弹幕统统化作炉心压力。”（驱动部门 重装班）',
      presetLabel: 'MK-7205/D 要塞之星（蓄能新星 / 防御）',
    },
    'CL-60': {
      name: '斩影之星',
      title: '观星者规格：斩影之星',
      code: 'MK-7309/D',
      division: '驱动部门',
      fullCode: 'MK-7309/D // 驱动部门',
      concept: '纯近战 / 剑刃弹反 / 同步暗影与旋风',
      memo: '舍弃枪械与护盾，以剑刃弹反与暗影斩击制敌的纯近战剑豪框架。',
      desc: '驱动部门的异端剑豪规格，舍弃枪械与护盾，仅保留左腰剑鞘与同步暗影投影器。一挥斩落来袭弹幕，携影将目标一并斩断。',
      flavor: '“无需枪械，亦无须护盾。只留下能一刀斩断万物的暗影足矣。”（驱动部门 剑装试作班）',
      presetLabel: 'MK-7309/D 斩影之星（纯近战 / 暗影 / 旋风）',
    },
    'CL-61': {
      name: '灼热之星',
      title: '观星者规格：灼热之星',
      code: 'Σ-3104.C',
      division: '循环部门',
      fullCode: 'Σ-3104.C // 循环部门',
      concept: '极限热能输出 / 黑体热能区域 / 热能偷取',
      memo: '令所有伤害扩散热能区域并从热能持续伤害中偷取生命的极限热能框架。',
      desc: '循环部门的极限热输出框架，搭载四片散热太阳翼与外露炉心。将每一击都转化为黑体热能区域，连同整个战场一并熔融。',
      flavor: '“拆除冷却机构。把整个战场都加热到熔点。”（循环部门 热力学班）',
      presetLabel: 'Σ-3104.C 灼热之星（焚毁者 / 黑体热能 / 热能暴击）',
    },
    'CL-62': {
      name: '不屈之星',
      title: '观星者规格：不屈之星',
      code: 'Ω-3208.C',
      division: '循环部门',
      fullCode: 'Ω-3208.C // 循环部门',
      concept: '最大生命成长 / 心伤 / 绝境回复',
      memo: '依据最大生命与心伤层数大幅放大伤害的巨型续航框架。',
      desc: '循环部门的巨体框架规格，将装甲裂痕直接接入输出增幅回路。把庞大质量与伤痕化作纯粹火力，在崩溃边缘迸发极限再生力。',
      flavor: '“伤势越重输出越高？没错，正是刻意如此设计的。”（循环部门 生体装甲班）',
      presetLabel: 'Ω-3208.C 不屈之星（最大生命 / 质量等价 / 心伤）',
    },
    'CL-63': {
      name: '再生之星',
      title: '观星者规格：再生之星',
      code: 'Φ-3316.C',
      division: '循环部门',
      fullCode: 'Φ-3316.C // 循环部门',
      concept: '自动修复 / 溢出治疗热能区域 / 全充能循环',
      memo: '将溢出修复回复量转化为巨型热能区域与全充能的自律修复框架。',
      desc: '循环部门的自律修复特化框架，饰以纳米结晶翼与背部旋转光环。将盈余的修复回复量转为覆盖四周的巨型热能区域，成就攻防一体的自洽循环。',
      flavor: '“只要修得比坏得快，那就与不死无异。”（循环部门 纳米再生班）',
      presetLabel: 'Φ-3316.C 再生之星（修复热能区域 / 全充能）',
    },
  },
});

})(window.DanmakuProto = window.DanmakuProto || {});
