// ============================================================
// English Locale Pack — Game Systems (UNDELIVERED 2232)
// Registers under DanmakuProto.i18n.registerLocale('en', 'systems', ...)
// ============================================================
(function (NS) {
'use strict';

if (!NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

// Shared formatters for frame implicits & unique mod fallback lookup
const IMPLICIT_FMTS = {
  moveSpeed: (v) => `${v}% Increased Move Speed`,
  dodgeCooldownEff: (v) => `${v}% Increased Dodge Cooldown Recovery Rate`,
  dodgeInvuln: (v) => `${v}% Increased Dodge Invulnerability`,
  maxEnergy: (v) => `${v}% Increased Max Energy`,
  energyRegen: (v) => `${v}% Increased Energy Recovery`,
  maxHp: (v) => `${v}% Increased Max Life`,
  lifeRegenPctPerSec: (v) => `Regenerate ${v}% of Max Life per second`,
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

NS.i18n.registerLocale('en', 'systems', {
  // ----------------------------------------------------------
  // Skill Tree Themes (SKILL_THEMES)
  // ----------------------------------------------------------
  themes: {
    gun_dodge: 'Auto Gun / Dodge',
    melee_parry: 'Melee / Parry',
    dot_sustain: 'DoT / Sustain / Recovery',
    boundary_12: "Boundary Axis 12 o'clock",
    boundary_4: "Boundary Axis 4 o'clock",
    boundary_8: "Boundary Axis 8 o'clock",
  },

  // ----------------------------------------------------------
  // Damage Types (DAMAGE_TYPES)
  // ----------------------------------------------------------
  damageTypes: {
    physical: 'Physical',
    explosive: 'Explosive',
    em: 'Electromagnetic',
    thermal: 'Thermal',
  },

  // ----------------------------------------------------------
  // Core Attributes (ATTRIBUTE_DEFS)
  // ----------------------------------------------------------
  attributes: {
    calc: {
      label: 'Calculation',
      desc: '1% Increased Dodge Cooldown Recovery Rate per 5 / 1% Increased All Attack Speed per 10',
    },
    drive: {
      label: 'Drive',
      desc: '+5 Max Energy per 5 / 1% Increased Energy Recovery per 10',
    },
    circ: {
      label: 'Circulation',
      desc: '+5 Max Life per 5 / 1% Increased Posture Damage per 10',
    },
  },

  // ----------------------------------------------------------
  // Equipment Slots (EQUIP_SLOTS + main/sub)
  // ----------------------------------------------------------
  slots: {
    weapon1: 'Weapon 1',
    weapon2: 'Weapon 2',
    wing: 'Wing',
    booster: 'Booster',
    core: 'System Core',
    main: 'Main Weapon',
    sub: 'Auto Gun',
  },

  slotShort: {
    weapon1: 'Weapon 1 (Main)',
    weapon2: 'Weapon 2 (Auto Gun)',
    wing: 'Wing',
    booster: 'Booster',
    core: 'System Core',
  },

  // ----------------------------------------------------------
  // Main & Auto Gun Weapons (MAIN_WEAPON_CATALOG + EQUIPMENT_CATALOG)
  // ----------------------------------------------------------
  weapons: {
    saber: {
      name: 'Saber (SABER)',
      shortName: 'Saber',
      categoryLabel: 'Melee (Main)',
      damageTypeLabel: 'Physical Damage',
      desc: '[Melee / Main Slot] Unleashes a wide frontal arc slash. Deals Physical Damage. Inflicts heavy damage to Broken enemies.',
      flavor: '"If the blade chips, swap it out. What matters is the legs that follow through." (Drive Div. Prototype Memo / 4,813,550 days ago)',
    },
    beam: {
      name: 'Beam (BEAM)',
      shortName: 'Beam',
      categoryLabel: 'Heat Weapon (Main Slot)',
      damageTypeLabel: 'Thermal Damage',
      desc: '[Heat Weapon / Main Slot] Hold attack to continuously consume Energy and project a Heat Area beam toward the cursor or locked-on target. Enemies inside take Thermal Damage per second, decaying rapidly upon leaving.',
      flavor: '"Once the sights line up, armor thickness ceases to matter." (Circulation Div. Thermodynamics Team / 4,813,210 days ago)',
    },
    rifle: {
      name: 'Rifle (RIFLE)',
      shortName: 'Rifle',
      categoryLabel: 'Auto Gun',
      damageTypeLabel: 'Physical Damage',
      desc: '[Starter / Auto Gun / Auto-Fire] Automatically fires at the nearest enemy regardless of lock-on or cursor. Deals Physical Damage.',
      flavor: '"The oldest, most reliable kinetic rounds. They will not betray you down to the very last shot." (Maintenance Chief Tanimoto / 4,812,774 days ago)',
    },
    missile_pod: {
      name: 'Missile (MISSILE)',
      shortName: 'Missile',
      categoryLabel: 'Auto Gun',
      damageTypeLabel: 'Explosive Damage',
      desc: '[Auto Gun / Auto-Fire] Automatically multi-locks the entire magazine onto enemies in range and fires a salvo (concentrates all rounds on a single enemy). Deals Explosive Damage.',
      flavor: '"I tuned the guidance chip by hand. Take good care of it." (Junior Mechanic Morita / 4,813,041 days ago)',
    },
    pulse_emitter: {
      name: 'Pulse (PULSE)',
      shortName: 'Pulse',
      categoryLabel: 'Auto Gun',
      damageTypeLabel: 'Electromagnetic Damage',
      desc: '[Auto Gun / Auto-Fire] Automatically discharges a circular shockwave around your unit when enemies enter range. Deals Electromagnetic Damage.',
      flavor: '"Fire it at point-blank range and your vision turns solid blue. Still, it was the only thing that could shut up that steel senior." (3,910,204 days ago)',
    },
  },

  // ----------------------------------------------------------
  // Frame Equipment (FRAME_EQUIPMENT_CATALOG + FRAME_IMPLICIT_DEFS)
  // ----------------------------------------------------------
  frames: {
    wing_std: {
      name: 'Wing Frame',
      shortName: 'Wing',
      slotLabel: 'Wing',
      categoryLabel: 'Wing (Frame)',
      desc: 'Standard wing unit governing attitude control and aerodynamic balance. Enhances mobility and combat performance via equipment affixes.',
      flavor: '"A standard aerodynamic frame milled to cut through unmanned test airspace."',
      implicitLabel: 'Move Speed / Dodge Cooldown Recovery Rate',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeCooldownEff: IMPLICIT_FMTS.dodgeCooldownEff,
      },
    },
    wing_aero: {
      name: 'Aero Blade Wing',
      shortName: 'Aero Wing',
      slotLabel: 'Wing',
      categoryLabel: 'Wing (Frame)',
      desc: 'Swept-angle wing engineered for high-mobility combat. Houses a variety of skill stat bonuses.',
      flavor: '"No wind blows in an orbital facility, yet this swept edge proves someone still remembered the sky." (4,812,600 days ago)',
      implicitLabel: 'Move Speed / Dodge Invulnerability',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeInvuln: IMPLICIT_FMTS.dodgeInvuln,
      },
    },
    booster_std: {
      name: 'Thruster Booster',
      shortName: 'Booster',
      slotLabel: 'Booster',
      categoryLabel: 'Booster (Frame)',
      desc: 'High-output propulsion unit. Houses diverse bonuses for Dodge, Energy circulation, and Attack Speed.',
      flavor: '"Overheat warning lamp? Too bright, so I taped over it." (Maintenance Chief Tanimoto / 4,812,415 days ago)',
      implicitLabel: 'Max Energy / Energy Recovery',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    booster_ion: {
      name: 'Ion Propulsion Unit',
      shortName: 'Ion Booster',
      slotLabel: 'Booster',
      categoryLabel: 'Booster (Frame)',
      desc: 'High-efficiency ion booster. Frame equipment suited for protracted endgame engagements.',
      flavor: '"A high-efficiency thruster built for long-range spaceflight. Output has not dropped even after ****** days."',
      implicitLabel: 'Max Energy / Energy Recovery',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    core_std: {
      name: 'System Core',
      shortName: 'System Core',
      slotLabel: 'System Core',
      categoryLabel: 'System Core (Frame)',
      desc: "Central core integrating the unit's Calculation, Circulation, and Drive. Houses multiple powerful bonuses.",
      flavor: '"A central furnace originally meant to synchronize with a pilot\'s heartbeat. Now it simply pulses in silence."',
      implicitLabel: 'Max Life / Life Regen per Sec',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
    core_quantum: {
      name: 'Quantum Core',
      shortName: 'Quantum Core',
      slotLabel: 'System Core',
      categoryLabel: 'System Core (Frame)',
      desc: 'Next-generation calculation core unit. Core equipment that elevates every capability of the frame.',
      flavor: '"A quantum core salvaged from a former Examiner\'s wreckage. Still faintly warm." (1,408,992 days ago)',
      implicitLabel: 'Max Life / Life Regen per Sec',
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
      name: 'Multishot',
      summary: 'Triggers an additional attack (Auto Gun: +1 shot / Heat Weapon: secondary beam / Saber: extra Melee Attack behind you).',
      flavor: '"If one shot isn\'t enough, fire two at once. Simple, yet the strongest computational answer."',
    },
    split: {
      name: 'Split',
      summary: 'On hit, fires micro-projectiles at up to 3 nearby enemies for 1/4 damage.',
      flavor: '"Shrapnel scattering on impact proved ideal for clearing cramped test sectors."',
    },
    enlarge: {
      name: 'Enlarge L',
      summary: '75% More Attack Area and Range.',
      flavor: '"An expansion unit with its output limiter pin yanked out by pliers." (Maintenance Chief Tanimoto / 4,812,512 days ago)',
    },
    small_enlarge: {
      name: 'Enlarge S',
      summary: '32% More Attack Area and Range.',
      flavor: '"Small, but do not underestimate it. Slip it into a spare slot and your reach becomes unrecognizable."',
    },
    big_magazine: {
      name: 'Big Magazine L',
      summary: '45% More Magazine Size.',
      flavor: '"Feed belt jamming? Give it a whack and it\'ll clear." (4,812,660 days ago)',
    },
    mini_magazine: {
      name: 'Big Magazine S',
      summary: '20% More Magazine Size.',
      flavor: '"A field-modified spare magazine crudely welded on."',
    },
    fast_reload: {
      name: 'Fast Reload L',
      summary: '45% More Reload Speed.',
      flavor: '"Doubled the ejection springs. Get a finger caught in there and it\'ll snap bone."',
    },
    quick_reload: {
      name: 'Fast Reload S',
      summary: '20% More Reload Speed.',
      flavor: '"Even a fraction of a second spent reloading is fatal in high-rank trials."',
    },
    smooth: {
      name: 'Smooth',
      summary: '20% More Attack Speed.',
      flavor: '"A lubrication spec from ****** days ago. Somehow it still glides like brand new."',
    },
    impact: {
      name: 'Impact',
      summary: 'More Damage (S: 12% / M: 26% / L: 45%).',
      flavor: '"Every spare circuit stripped away, leaving a solid block of pure destructive output."',
    },
    crusher: {
      name: 'Crusher',
      summary: '40% More Posture Damage / 30% More Break Multiplier.',
      flavor: '"A breaching module engineered solely to crack Unit 21 (STEEL)\'s guard." (3,420,115 days ago)',
    },
    condenser: {
      name: 'Condenser',
      summary: 'Less Energy Cost (S: 12% / M: 26% / L: 45%).',
      flavor: '"The Circulation Division\'s pride and joy, reclaiming waste heat and surplus current."',
    },
    catalyst: {
      name: 'Catalyst',
      summary: '50% More Ailment Infliction Chance / 30% More Ailment Buildup Efficiency.',
      flavor: '"A hazardous catalyst that accelerates structural fatigue several-fold. Handle with care."',
    },
    overclock: {
      name: 'Overclock',
      summary: '28% More Damage / 10% More Attack Speed.',
      flavor: '"Continuously driven at 140% rated clock. If smoke pours out, you rolled a good one."',
    },
    velocity: {
      name: 'Velocity',
      summary: '26% More Damage / 35% More Projectile Speed.',
      flavor: '"Muzzle velocity is king. Fire fast enough and you pierce them before their dodge algorithm even reacts." (Calculation Div. Firepower Team / 4,813,102 days ago)',
    },
    thermal_core: {
      name: 'Thermal Core',
      summary: '32% More Thermal Damage / 15% More Heat Area Width.',
      flavor: '"A high-heat module adapted from Unit 17 (HEATER)\'s core blueprints."',
    },
    inferno: {
      name: 'Inferno',
      summary: '35% More Thermal Damage Acceleration / +0.8s Thermal Damage Duration.',
      flavor: '"Once lit, the blaze never dies until the target is reduced to ash."',
    },
    meltdown: {
      name: 'Meltdown',
      summary: 'Inflicts Meltdown (22% More Damage Taken) on enemies taking Thermal Damage / 18% More Thermal Damage.',
      flavor: '"A forbidden thermal control element that rewrites armor melting-point data in real time."',
    },
    heatsink: {
      name: 'Heat Sink',
      summary: '28% Less Heat Weapon Energy Cost / 12% More Range.',
      flavor: '"Vent at least the heat at your grip, or the entire frame melts down."',
    },
    precision: {
      name: 'Precision',
      summary: '60% More Critical Chance.',
      flavor: '"A vital-point analysis chip that computes weak-spot coordinates in 0.001 seconds."',
    },
    deadly_edge: {
      name: 'Deadly Edge',
      summary: '35% More Critical Multiplier.',
      flavor: '"A Drive attachment that further amplifies the shockwave the instant a vital point is pierced."',
    },
    pinpoint: {
      name: 'Pinpoint',
      summary: '+2.5% Base Critical Chance / 20% More Critical Multiplier.',
      flavor: '"A precision targeting core extracted from Unit 88 (SHOOTING STAR)\'s mock combat logs." (418,100 days ago)',
    },
  },

  // ----------------------------------------------------------
  // MOD Filter Categories (MOD_FILTER_CATEGORIES)
  // ----------------------------------------------------------
  modCategories: {
    all: 'All',
    damage: 'Offense / Posture',
    speed_area: 'Speed / Area',
    ammo: 'Magazine / Reload / Energy',
    thermal: 'Heat Weapon (Thermal / Meltdown / Accel)',
    special: 'Special (Multishot / Split / Ailment)',
  },

  // ----------------------------------------------------------
  // MOD Effect Labels (MOD_EFFECT_LABELS + IRREGULAR_INVERT_POOL)
  // ----------------------------------------------------------
  modEffectLabels: {
    damageMorePct: 'Damage',
    attackSpeedMorePct: 'Attack Speed',
    areaMorePct: 'Attack Area',
    rangeMorePct: 'Range',
    bulletSpeedMorePct: 'Projectile Speed',
    magazineMorePct: 'Magazine Size',
    reloadSpeedMorePct: 'Reload Speed',
    postureMorePct: 'Posture Damage',
    breakDamageMorePct: 'Break Multiplier',
    energyCostLessPct: 'Energy Cost',
    thermalDamageMorePct: 'Thermal Damage',
    heatWidthMorePct: 'Heat Area Width',
    heatSpeedMorePct: 'Thermal Damage Acceleration',
    heatEnergyCostLessPct: 'Heat Weapon Energy Cost',
    heatDecayBonusSec: 'Thermal Damage Duration',
    meltdownVulnPct: 'Meltdown Damage Taken',
    ailmentChanceMorePct: 'Ailment Infliction Chance',
    ailmentBuildupMorePct: 'Ailment Buildup Efficiency',
    critChanceMorePct: 'Critical Chance',
    critMultMorePct: 'Critical Multiplier',
    baseCritChanceAddPct: 'Base Critical Chance',
  },

  // ----------------------------------------------------------
  // Crafting Patches (PATCH_CATALOG — all 5 entries)
  // ----------------------------------------------------------
  patches: {
    modify: {
      name: 'Reroll Patch',
      shortName: 'Reroll',
      desc: 'Replaces the selected affix with a different affix type while keeping its Tier.',
      detail: 'Keeps the current Tier and rerolls the affix into another eligible type.',
      flavor: '"Don\'t like a trait? Rewrite it. Nobody\'s left to read the spec sheets anyway." (Maintenance Chief Tanimoto / 4,812,110 days ago)',
    },
    adjust: {
      name: 'Tune Patch',
      shortName: 'Tune',
      desc: 'Rerolls the numeric value of the selected affix while keeping its Tier and type.',
      detail: 'Keeps both Tier and affix type, rerolling the value within its Tier range.',
      flavor: '"Same circuit, yet a single dab of solder can bump output by a few percent." (4,812,308 days ago)',
    },
    improve: {
      name: 'Upgrade Patch',
      shortName: 'Upgrade',
      desc: 'Has a chance to raise the selected affix by 1 Tier. Higher chance on lower Tiers. Can upgrade up to Tier 1.',
      detail: 'Upgrades the selected affix by 1 Tier on success (up to Tier 1).',
      flavor: '"An emergency patch to force a circuit up to a higher spec tier. Don\'t cry if it fails." (4,811,940 days ago)',
    },
    add: {
      name: 'Augment Patch',
      shortName: 'Augment',
      desc: 'Has a chance to add 1 new affix to the equipment. Higher chance with fewer affixes. Can add up to 6 affixes.',
      detail: 'Adds 1 new random affix on success (up to 6 total affixes).',
      flavor: '"If there\'s an open terminal, fill it. We never had the luxury of leaving blank space." (4,812,005 days ago)',
    },
    expand: {
      name: 'Expand Patch',
      shortName: 'Expand',
      desc: 'Has a chance to add 1 MOD cell to a weapon. Higher chance with fewer cells. Can expand up to 12 cells.',
      detail: 'Unlocks 1 additional cell on a weapon MOD board on success (up to 12 total cells).',
      flavor: '"Warranty? Expired ages ago. Only bring back frames that survive prying open the third row." (Maintenance Chief Tanimoto / 4,811,880 days ago)',
    },
  },

  // ----------------------------------------------------------
  // Equipment Affixes (EQUIP_AFFIX_POOL — all 48 entries)
  // ----------------------------------------------------------
  affixes: {
    localBaseDamagePct: { label: 'Base Attack Power', fmt: (v) => `+${v}% Base Attack Power` },
    localBaseSpeedPct: { label: 'Base Attack Speed', fmt: (v) => `+${v}% Base Attack Speed` },
    maxHp: { label: 'Max Life', fmt: (v) => `${v}% Increased Max Life` },
    maxEnergy: { label: 'Max Energy', fmt: (v) => `${v}% Increased Max Energy` },
    energyRegen: { label: 'Energy Recovery', fmt: (v) => `${v}% Increased Energy Recovery` },
    allDamage: { label: 'All Damage', fmt: (v) => `${v}% Increased All Damage` },
    meleeDamage: { label: 'Melee Damage', fmt: (v) => `${v}% Increased Melee Damage` },
    gunDamage: { label: 'Auto Gun Damage', fmt: (v) => `${v}% Increased Auto Gun Damage` },
    rifleDamage: { label: 'Rifle Damage', fmt: (v) => `${v}% Increased Rifle Damage` },
    missileDamage: { label: 'Missile Damage', fmt: (v) => `${v}% Increased Missile Damage` },
    pulseDamage: { label: 'Pulse Damage', fmt: (v) => `${v}% Increased Pulse Damage` },
    thermalDamage: { label: 'Thermal Damage', fmt: (v) => `${v}% Increased Thermal Damage` },
    physicalDamage: { label: 'Physical Damage', fmt: (v) => `${v}% Increased Physical Damage` },
    explosiveDamage: { label: 'Explosive Damage', fmt: (v) => `${v}% Increased Explosive Damage` },
    emDamage: { label: 'Electromagnetic Damage', fmt: (v) => `${v}% Increased Electromagnetic Damage` },
    allAttackSpeed: { label: 'All Attack Speed', fmt: (v) => `${v}% Increased All Attack Speed` },
    gunAttackSpeed: { label: 'Auto Gun Attack Speed', fmt: (v) => `${v}% Increased Auto Gun Attack Speed` },
    meleeSpeed: { label: 'Melee Attack Speed', fmt: (v) => `${v}% Increased Melee Attack Speed` },
    allAttackArea: { label: 'All Attack Area', fmt: (v) => `${v}% Increased All Attack Area` },
    meleeRange: { label: 'Melee Range', fmt: (v) => `${v}% Increased Melee Range` },
    meleeArc: { label: 'Melee Arc', fmt: (v) => `${v}% Increased Melee Arc` },
    gunRange: { label: 'Auto Gun Range', fmt: (v) => `${v}% Increased Auto Gun Range` },
    gunArea: { label: 'Auto Gun Attack Area', fmt: (v) => `${v}% Increased Auto Gun Attack Area` },
    allProjectileSpeed: { label: 'All Projectile Speed', fmt: (v) => `${v}% Increased All Projectile Speed` },
    magazineSize: { label: 'Magazine Size', fmt: (v) => `${v}% Increased Magazine Size` },
    reloadSpeed: { label: 'Reload Speed', fmt: (v) => `${v}% Increased Reload Speed` },
    freeAmmoChancePct: { label: 'Free Ammo Chance', fmt: (v) => `${v}% chance not to consume ammo` },
    instantReloadChancePct: { label: 'Instant Reload Chance', fmt: (v) => `${v}% chance to reload instantly` },
    postureDamage: { label: 'Posture Damage', fmt: (v) => `${v}% Increased Posture Damage` },
    breakDamageMult: { label: 'Break Multiplier', fmt: (v) => `${v}% Increased Break Multiplier` },
    dodgeCooldownEff: { label: 'Dodge Cooldown Recovery Rate', fmt: (v) => `${v}% Increased Dodge Cooldown Recovery Rate` },
    dodgeInvuln: { label: 'Dodge Invulnerability', fmt: (v) => `${v}% Increased Dodge Invulnerability` },
    moveSpeed: { label: 'Move Speed', fmt: (v) => `${v}% Increased Move Speed` },
    shieldDiameter: { label: 'Shield Diameter', fmt: (v) => `+${v} Shield Diameter` },
    dmgReductionPct: { label: 'Damage Reduction', fmt: (v) => `+${v}% Damage Reduction` },
    lifeRegenPctPerSec: { label: 'Life Regen per Sec', fmt: (v) => `Regenerate ${v}% of Max Life per second` },
    repairHealAmount: { label: 'Repair Recovery', fmt: (v) => `${v}% Increased Repair Recovery` },
    meleeLeechPct: { label: 'Melee Life Leech', fmt: (v) => `Leech ${v}% of Melee Damage as Life` },
    ailmentAvoidChancePct: { label: 'Ailment Avoidance', fmt: (v) => `+${v}% Ailment Avoidance` },
    ailmentThresholdIncPct: { label: 'Ailment Threshold', fmt: (v) => `${v}% Increased Ailment Threshold` },
    traumaChancePct: { label: 'Trauma Chance', fmt: (v) => `+${v}% Trauma Chance` },
    magnetChancePct: { label: 'Magnetized Chance', fmt: (v) => `+${v}% Magnetized Chance` },
    aftershockChancePct: { label: 'Aftershock Chance', fmt: (v) => `+${v}% Aftershock Chance` },
    critChance: { label: 'Critical Chance', fmt: (v) => `${v}% Increased Critical Chance` },
    critMultiplier: { label: 'Critical Multiplier', fmt: (v) => `${v}% Increased Critical Multiplier` },
    attrCalc: { label: 'Calculation', fmt: (v) => `+${v} Calculation` },
    attrDrive: { label: 'Drive', fmt: (v) => `+${v} Drive` },
    attrCirc: { label: 'Circulation', fmt: (v) => `+${v} Circulation` },
  },

  // ----------------------------------------------------------
  // Mission Key Downsides (KEY_DOWNSIDE_POOL — all 16 entries)
  // ----------------------------------------------------------
  keyDownsides: {
    enemyHpPct: { label: 'Enemy Life', fmt: (v) => `+${v}% Enemy Life` },
    enemyDamagePct: { label: 'Enemy Damage', fmt: (v) => `+${v}% Enemy Damage` },
    enemyPosturePct: { label: 'Enemy Posture', fmt: (v) => `+${v}% Enemy Posture` },
    enemySpawnPct: { label: 'Enemy Spawn Count & Rate', fmt: (v) => `+${v}% Enemy Spawn Count & Rate` },
    enemyAilmentPct: {
      label: 'Enemy Ailment Chance & Buildup Efficiency',
      fmt: (v) => {
        const buildup = Math.min(500, Math.round((Number(v) * 500) / 55));
        return `+${v}% Enemy Ailment Chance / +${buildup}% Buildup Efficiency`;
      },
    },
    enemySpeedPct: { label: 'Enemy Move & Projectile Speed', fmt: (v) => `+${v}% Enemy Move & Projectile Speed` },
    enemyDrAddPct: { label: 'Enemy Damage Reduction', fmt: (v) => `+${v}% Enemy Damage Reduction` },
    enemyCritChancePct: { label: 'Enemy Critical Chance', fmt: (v) => `${v}% Increased Enemy Critical Chance` },
    enemyCritMultAddPct: { label: 'Enemy Critical Multiplier', fmt: (v) => `+${v}% Enemy Critical Multiplier` },
    playerDamageLessPct: { label: 'Less Player Damage', fmt: (v) => `${v}% Less Player Damage` },
    playerDamageTakenMorePct: { label: 'More Player Damage Taken', fmt: (v) => `${v}% More Player Damage Taken` },
    playerGuardRateSubPct: { label: 'Reduced Player Guard Rate', fmt: (v) => `-${v}% Player Guard Rate` },
    playerDrSubPct: { label: 'Reduced Player Damage Reduction', fmt: (v) => `-${v}% Player Damage Reduction` },
    playerBreakMultLessPct: { label: 'Less Player Break Multiplier', fmt: (v) => `${v}% Less Player Break Multiplier` },
    playerRecoveryLessPct: { label: 'Less Player Life Recovery', fmt: (v) => `${v}% Less Player Life Recovery` },
    playerCritChanceLessPct: { label: 'Less Player Critical Chance', fmt: (v) => `${v}% Less Player Critical Chance` },
  },

  // ----------------------------------------------------------
  // Mission Key Upsides (KEY_UPSIDE_POOL — all 17 entries)
  // ----------------------------------------------------------
  keyUpsides: {
    modDropPct: { label: 'MOD Drop Rate', fmt: (v) => `+${v}% MOD Drop Rate` },
    goldGainPct: { label: 'Gold Gain', fmt: (v) => `+${v}% Gold Gain` },
    equipDropPct: { label: 'Equipment Drop Rate', fmt: (v) => `+${v}% Equipment Drop Rate` },
    xpGainPct: { label: 'EXP Gain', fmt: (v) => `+${v}% EXP Gain` },
    patchDropPct: { label: 'Patch Gain', fmt: (v) => `+${v}% Patch Gain` },
    keyDropPct: { label: 'Key Gain', fmt: (v) => `+${v}% Key Gain` },
    playerDamagePct: { label: 'Player Damage', fmt: (v) => `${v}% Increased Player Damage` },
    playerAttackSpeedPct: { label: 'Player Attack Speed', fmt: (v) => `${v}% Increased Player Attack Speed` },
    playerMaxHpPct: { label: 'Player Max Life', fmt: (v) => `${v}% Increased Player Max Life` },
    playerMoveSpeedPct: { label: 'Player Move Speed', fmt: (v) => `${v}% Increased Player Move Speed` },
    playerCritChancePct: { label: 'Player Critical Chance', fmt: (v) => `${v}% Increased Player Critical Chance` },
    playerCritMultAddPct: { label: 'Player Critical Multiplier', fmt: (v) => `+${v}% Player Critical Multiplier` },
    enemyHpLessPct: { label: 'Less Enemy Life', fmt: (v) => `${v}% Less Enemy Life` },
    enemyDamageLessPct: { label: 'Less Enemy Damage', fmt: (v) => `${v}% Less Enemy Damage` },
    enemyPostureLessPct: { label: 'Less Enemy Posture', fmt: (v) => `${v}% Less Enemy Posture` },
    enemySpeedLessPct: { label: 'Less Enemy Move & Projectile Speed', fmt: (v) => `${v}% Less Enemy Move & Projectile Speed` },
    enemyCritChanceLessPct: { label: 'Less Enemy Critical Chance', fmt: (v) => `${v}% Less Enemy Critical Chance` },
  },

  // ----------------------------------------------------------
  // Unique Equipment (UNIQUE_EQUIPMENT_CATALOG — all 24 entries)
  // ----------------------------------------------------------
  uniques: {
    // ---- Saber (3) ----
    uniq_saber_nova: {
      name: 'Type-0 Solar Maul',
      subtitle: 'Unique Saber',
      categoryLabel: 'Saber (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Just raising it makes the elbow hydraulics scream. But under the Star of the Fortress, you don\'t even need to swing—just charge it up and let it drop." (Drive Div. Heavy Armor Team / Prototype Spec, Day 12 of Shipment Delay)',
      mods: {
        localBaseSpeedPct: () => '90% Reduced Base Attack Speed',
        localBaseDamagePct: (v) => `${v}% Increased Base Attack Power`,
      },
    },
    uniq_saber_dump: {
      name: "Kafka's Tea Tin",
      subtitle: 'Unique Saber',
      categoryLabel: 'Saber (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A lightweight hilt machined from a tin left behind in the maintenance lounge. The blade is paper-thin, yet more than enough to pull the trigger on a full-magazine discharge. —Even on that world, the habit of brewing tea at three in the afternoon is probably long gone."',
      mods: {
        meleeEnergyCostRedPct: (v) => `${v}% Reduced Melee Attack Energy Cost`,
        localBaseDamagePct: () => '90% Reduced Base Attack Power',
      },
    },
    uniq_saber_dual: {
      name: 'Zephalx',
      subtitle: 'Unique Saber',
      categoryLabel: 'Saber (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"After watching mock combat logs of Unit 21 (STEEL) strapping blades to both arms, an exasperated engineer drafted this left-arm mount spec. Scrawled in the blueprint margin: \'Impossible for humans, but these machines can cross blades.\'"',
      mods: {
        canEquipInGunSlot: () => 'Can be equipped in the Auto Gun slot',
      },
    },

    // ---- Rifle (3) ----
    uniq_rifle_th: {
      name: 'Cadence Trigger',
      subtitle: 'Unique Rifle',
      categoryLabel: 'Rifle (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Every pull of the trigger makes the recoil control chip pulse twice. \'The sky at the destination is wide—lay down a thick curtain of fire!\' The young Calculation Div. engineer who laughed and said that never made the final evacuation shuttle."',
      mods: {
        triggerHappyGainAdd: (v) => `+${v} Trigger Happy stack gained`,
      },
    },
    uniq_rifle_scar: {
      name: "March Hare's Shoelace",
      subtitle: 'Unique Rifle',
      categoryLabel: 'Rifle (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"An unauthorized buffer barrel that halves the gain on the pain-emulation circuit. After peeking at the Unyielding frame blueprints, mechanic Morita wrote in his log: \'At the very least, I wanted to ease the pain of shooting yourself.\'"',
      mods: {
        mentalScarSelfDmgLessPct: (v) => `${v}% Less Self-Damage from Mental Scar`,
      },
    },
    uniq_rifle_bounce: {
      name: 'Quoribell',
      subtitle: 'Unique Rifle',
      categoryLabel: 'Rifle (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"The bulkheads of the sealed test sector were supposed to absorb ricochets. Watching rounds accelerate with every bounce, Unit 09 (SENTINEL) murmured: \'A box garden with nowhere to run.\'"',
      mods: {
        rifleBounceDmgMorePct: (v) => `${v}% More Damage each time a Rifle bullet bounces off a screen edge`,
        rifleBounceSpeedMorePct: (v) => `${v}% More Projectile Speed each time a Rifle bullet bounces off a screen edge`,
      },
    },

    // ---- Missile (3) ----
    uniq_missile_aftershock: {
      name: 'Aftershock Law-04',
      subtitle: 'Unique Missile',
      categoryLabel: 'Missile (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Before the first shockwave fades, the next detonation signal cuts in. Corrupted packets claimed the \'First Tremor\' that sank the homeworld\'s coastal cities rolled on without pause just like this."',
      mods: {
        aftershockCooldownRedSec: (v) => `-${Number(v).toFixed(1)}s Aftershock Cooldown`,
      },
    },
    uniq_missile_mirage: {
      name: 'Sunset Mailbox',
      subtitle: 'Unique Missile',
      categoryLabel: 'Missile (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A modified pod whose afterimage projector was forcefully doubled in output. Unit 14 (MISSILE MAN) laughed as he snapped the magazine shut: \'Livelier than firing alone—even if they\'re fireworks with no address left to reach.\'"',
      mods: {
        mirageMaxAdd: (v) => `+${v} Max Mirages`,
      },
    },
    uniq_missile_freeammo: {
      name: 'Valnera',
      subtitle: 'Unique Missile',
      categoryLabel: 'Missile (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A molecular reconstruction unit duplicates the warhead the instant a casing ejects. Four million days since the last supply ship, this is one tiny fragment of why Arsenal-2232\'s magazines never run dry."',
      mods: {
        freeAmmoChancePctUnique: (v) => `${v}% chance not to consume ammo`,
      },
    },

    // ---- Pulse (3) ----
    uniq_pulse_one: {
      name: 'Single-Shot Supercritical',
      subtitle: 'Unique Pulse',
      categoryLabel: 'Pulse (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A hazardous pulse emitter wired with every capacitor in series for a single discharge. Scribbled in the blueprint margin: \'End it before the second shot. Back on the homeworld, nobody ever got to fire a second shot.\'"',
      mods: {
        localBaseDamagePct: (v) => `${v}% Increased Base Attack Power`,
        localMagazineFixed1: () => 'Magazine Size is 1',
      },
    },
    uniq_pulse_crit: {
      name: 'Glass Goldfish Bowl',
      subtitle: 'Unique Pulse',
      categoryLabel: 'Pulse (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Its precision for vitals is flawless, yet all excess destructive force bleeds away into electromagnetic interference. \'Light meant to halt, not destroy\'—the relic of a spec once adopted by the homeworld\'s city guard."',
      mods: {
        uniqueCritChanceIncPct: (v) => `${v}% Increased Critical Chance`,
        uniqueCritMultLocked100: () => 'Critical Multiplier is 100%',
      },
    },
    uniq_pulse_lastround: {
      name: 'Megidron',
      subtitle: 'Unique Pulse',
      categoryLabel: 'Pulse (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Built so the safety valve physically burns out on the very last round. Unit 42 (COMPRESSOR) said quietly: \'Stars and weapons alike shine brightest right before they end.\'"',
      mods: {
        localLastRoundDmgMorePct: (v) => `${v}% More Damage with this weapon when 1 round remains`,
      },
    },

    // ---- Beam (3) ----
    uniq_beam_leech: {
      name: 'Sanguine Thermal Furnace',
      subtitle: 'Unique Beam',
      categoryLabel: 'Beam (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A forbidden Circulation Div. core that harvests radiant heat from melting targets and feeds it directly into armor repair. \'If they steal our warmth, we steal it back\'—a last hope meant for a frozen world."',
      mods: {
        uniqueHeatLeechHighestPct: (v) => `Recover Life equal to ${v}% of your highest active Thermal Damage`,
      },
    },
    uniq_beam_accel: {
      name: 'Soda Water of Oblivion',
      subtitle: 'Unique Beam',
      categoryLabel: 'Beam (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A literally disposable emitter that injects high-pressure reactant directly into the core in place of coolant. Unit 17 (HEATER) smiled with satisfaction: \'If you burn out in an instant, that\'s not so bad either.\'"',
      mods: {
        localHeatSpeedMorePct: (v) => `${v}% More Thermal Damage Acceleration with this weapon`,
        localHeatEnergyCostIncPct: (v) => `${v}% Increased Energy Cost`,
      },
    },
    uniq_beam_incin: {
      name: 'Sulforia',
      subtitle: 'Unique Beam',
      categoryLabel: 'Beam (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A heretical lens that feeds quantum core fluctuations back into the incineration circuit. A Circulation Div. engineer closed the log after leaving one remark: \'It matches the exact wavelength of the homeworld\'s final crimson sky.\'"',
      mods: {
        heatCritGrantsIncinerator: () => 'Gain an Incinerator stack when dealing a Critical Hit with Thermal Damage',
      },
    },

    // ---- Wing (3) ----
    uniq_wing_phantom: {
      name: 'Void-Reading Wings',
      subtitle: 'Unique Wing',
      categoryLabel: 'Wing (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Deception wings that project phantom barrages onto local sensors, tricking the frame into logging any dodge as a razor-thin evasion. One half of Unit 33 (TWIN) sneered: \'Turning a whiff into a triumph—how very human.\'"',
      mods: {
        dodgeCountsAsEvade: () => 'Dodging counts as evading an enemy attack',
      },
    },
    uniq_wing_breakwave: {
      name: 'White Umbrella of May',
      subtitle: 'Unique Wing',
      categoryLabel: 'Wing (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Prototype wings that convert the pressure differential of slipping past fire into an electromagnetic shatter wave. The destination world once had a rainy season; in archive footage, people opened white canopies and gazed up at the sky."',
      mods: {
        evadeBreakWave: () => 'On evading an enemy attack, emit a shockwave (300px base radius) around you that Breaks enemies hit',
      },
    },
    uniq_wing_uturn: {
      name: 'Aegis Veil',
      subtitle: 'Unique Wing',
      categoryLabel: 'Wing (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Wings that lock braking inertia into space, etching an unyielding wall for two seconds. Chief Tanimoto offered rare praise: \'Turning a panicked reversal into a counterattack—a coward\'s masterpiece.\'"',
      mods: {
        uTurnParryBarrier: () => 'On U-turn, deploy a short arc barrier with Parry properties for 2s (3s cooldown)',
      },
    },

    // ---- Booster (3) ----
    uniq_booster_no_dodge: {
      name: 'Immovable Core: Eternal Loop',
      subtitle: 'Unique Booster',
      categoryLabel: 'Booster (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A deranged thruster that strips out emergency dodge jets entirely to pack direct-coupled energy recirculation pipes into the void. \'Don\'t dodge—endure and incinerate.\' Desperation from the Fortress Project\'s final days."',
      mods: {
        cannotDodge: () => 'Cannot Dodge',
        uniqueEnergyRegenPctPerSec: (v) => `Regenerate ${v}% of Max Energy per second`,
      },
    },
    uniq_booster_fast: {
      name: 'Whir of the Pencil Sharpener',
      subtitle: 'Unique Booster',
      categoryLabel: 'Booster (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Its limiter seal rusted off four million years ago, leaving it screaming at full throttle forever. Unit 88 (SHOOTING STAR) said: \'At this speed, I felt like I could even catch up to starlight.\'"',
      mods: {
        uniqueMoveSpeedMorePct: (v) => `${v}% More Move Speed`,
      },
    },
    uniq_booster_heavy: {
      name: 'Baldurga',
      subtitle: 'Unique Booster',
      categoryLabel: 'Booster (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"Less a thruster than an iron slab built to haul an armor bulkhead on its back. On the homeworld\'s final defense line, heavy frames stood as shields without yielding a step, and sank into the sea of ash."',
      mods: {
        uniqueMoveSpeedLessPct: (v) => `${v}% Less Move Speed`,
        uniqueMaxHpFlat: (v) => `+${v} Max Life`,
      },
    },

    // ---- System Core (3) ----
    uniq_core_charges: {
      name: 'Tri-Pole Resonance Core',
      subtitle: 'Unique System Core',
      categoryLabel: 'System Core (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"An extreme core forcing Master, Champion, and Iron circuits onto a single coaxial bus. The untested fourth draft exchanged between Calculation Chief Ren and Drive Chief Kei before the end."',
      mods: {
        allChargeMaxAdd: (v) => `+${v} Max to all Charge types`,
      },
    },
    uniq_core_ailment: {
      name: 'Memory of Cold Soup',
      subtitle: 'Unique System Core',
      categoryLabel: 'System Core (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A hollow core that severs pain feedback and overload alarms so the frame keeps moving while broken. Before a dead monitor, the final watch engineer reportedly took just one sip of cold soup."',
      mods: {
        immuneToAilmentEffects: () => 'Unaffected by Ailments',
        selfAlwaysTraumaMagnet: () => 'You are always afflicted with Trauma and Magnetized',
      },
    },
    uniq_core_modboost: {
      name: 'Omniglyph',
      subtitle: 'Unique System Core',
      categoryLabel: 'System Core (Unique)',
      dropSource: 'UBER Examiner Drop',
      flavor: '"A golden quantum core supplying overvoltage across an out-of-spec bus to the weapon MOD board. The single undamaged component recovered from the last relay satellite still operating over the destination world."',
      mods: {
        modEffectMorePct: (v) => `${v}% More MOD Effect`,
      },
    },
  },

  // Flat fallback lookup by modId when uniqueId is omitted
  uniqueMods: {
    localBaseSpeedPct: (v) => (v < 0 ? `${Math.abs(v)}% Reduced Base Attack Speed` : `${v}% Increased Base Attack Speed`),
    localBaseDamagePct: (v) => (v < 0 ? `${Math.abs(v)}% Reduced Base Attack Power` : `${v}% Increased Base Attack Power`),
    meleeEnergyCostRedPct: (v) => `${v}% Reduced Melee Attack Energy Cost`,
    canEquipInGunSlot: () => 'Can be equipped in the Auto Gun slot',
    triggerHappyGainAdd: (v) => `+${v} Trigger Happy stack gained`,
    mentalScarSelfDmgLessPct: (v) => `${v}% Less Self-Damage from Mental Scar`,
    rifleBounceDmgMorePct: (v) => `${v}% More Damage each time a Rifle bullet bounces off a screen edge`,
    rifleBounceSpeedMorePct: (v) => `${v}% More Projectile Speed each time a Rifle bullet bounces off a screen edge`,
    aftershockCooldownRedSec: (v) => `-${Number(v).toFixed(1)}s Aftershock Cooldown`,
    mirageMaxAdd: (v) => `+${v} Max Mirages`,
    freeAmmoChancePctUnique: (v) => `${v}% chance not to consume ammo`,
    localMagazineFixed1: () => 'Magazine Size is 1',
    uniqueCritChanceIncPct: (v) => `${v}% Increased Critical Chance`,
    uniqueCritMultLocked100: () => 'Critical Multiplier is 100%',
    localLastRoundDmgMorePct: (v) => `${v}% More Damage with this weapon when 1 round remains`,
    uniqueHeatLeechHighestPct: (v) => `Recover Life equal to ${v}% of your highest active Thermal Damage`,
    localHeatSpeedMorePct: (v) => `${v}% More Thermal Damage Acceleration with this weapon`,
    localHeatEnergyCostIncPct: (v) => `${v}% Increased Energy Cost`,
    heatCritGrantsIncinerator: () => 'Gain an Incinerator stack when dealing a Critical Hit with Thermal Damage',
    dodgeCountsAsEvade: () => 'Dodging counts as evading an enemy attack',
    evadeBreakWave: () => 'On evading an enemy attack, emit a shockwave (300px base radius) around you that Breaks enemies hit',
    uTurnParryBarrier: () => 'On U-turn, deploy a short arc barrier with Parry properties for 2s (3s cooldown)',
    cannotDodge: () => 'Cannot Dodge',
    uniqueEnergyRegenPctPerSec: (v) => `Regenerate ${v}% of Max Energy per second`,
    uniqueMoveSpeedMorePct: (v) => `${v}% More Move Speed`,
    uniqueMoveSpeedLessPct: (v) => `${v}% Less Move Speed`,
    uniqueMaxHpFlat: (v) => `+${v} Max Life`,
    allChargeMaxAdd: (v) => `+${v} Max to all Charge types`,
    immuneToAilmentEffects: () => 'Unaffected by Ailments',
    selfAlwaysTraumaMagnet: () => 'You are always afflicted with Trauma and Magnetized',
    modEffectMorePct: (v) => `${v}% More MOD Effect`,
  },

  // ----------------------------------------------------------
  // Milestones (MILESTONE_DEFS — stages 0..16, all 17 entries)
  // ----------------------------------------------------------
  milestones: {
    '0': {
      title: 'Normal Missions Complete (M1–M11)',
      shortLabel: 'NORMAL',
      target: 'Clear M1–M11 (Normal)',
      reward: 'Guaranteed M1 Key I Drop / MOD Shop Unlocked / 1 Loadout Slot',
      rewardSummary: 'Guaranteed M1 Key I Drop / MOD Shop Unlocked / 1 Loadout Slot',
      desc: 'Unlocks Endgame (Mission Keys), MOD Shop, and Loadout Slot 1.',
      unlocks: [
        'Endgame Unlocked (Mission Key System)',
        'Shop "MOD Shop" Unlocked',
        'Loadout Slot 1 Unlocked',
      ],
    },
    '1': {
      title: 'Rank I Complete (M1–M11)',
      shortLabel: 'RANK I',
      target: 'Clear M1–M11 (Rank I)',
      reward: 'Weapon Enhance Unlocked (+1) / Overdrive Beacon Unlocked',
      rewardSummary: 'Weapon Enhance Unlocked (+1) / Overdrive Beacon Unlocked',
      desc: 'Unlocks Weapon Enhancement (up to +1) and the Overdrive Beacon random event (max 1).',
      unlocks: [
        'Shop "Weapon Enhance" Unlocked (Max +1)',
        '⚡ Random Event Unlocked: Overdrive Beacon (Max 1)',
      ],
    },
    '2': {
      title: 'Rank II Complete (M1–M11)',
      shortLabel: 'RANK II',
      target: 'Clear M1–M11 (Rank II)',
      reward: '★ Stargazer Pt +1 / Loadout Slot +1 / Permanent: +10% Equipment Drop Rate',
      rewardSummary: '★ Stargazer Pt +1 / Loadout Slot +1 / Permanent: +10% Equipment Drop Rate',
      desc: 'Grants +1 Stargazer Point, +1 Loadout Slot (2 total), and +10% Permanent Equipment Drop Rate.',
      unlocks: [
        '★ Stargazer Point +1 (Advanced Tree, 1 pt total)',
        'Frame Loadout Slot +1 (2 slots total)',
        'Permanent: +10% Equipment Drop Rate',
      ],
    },
    '3': {
      title: 'Rank III Complete (M1–M11)',
      shortLabel: 'RANK III',
      target: 'Clear M1–M11 (Rank III)',
      reward: 'Patch Terminal Unlocked / Patch Drops Enabled',
      rewardSummary: 'Patch Terminal Unlocked / Patch Drops Enabled',
      desc: 'Unlocks the Patch Terminal and enables all 5 crafting Patches to drop in missions.',
      unlocks: [
        '🧩 Patch Terminal Unlocked',
        'Patches (all 5 types) now drop in missions',
      ],
    },
    '4': {
      title: 'Rank IV Complete (M1–M11)',
      shortLabel: 'RANK IV',
      target: 'Clear M1–M11 (Rank IV)',
      reward: 'Weapon Enhance +2 / Anomaly "BUG-404" Unlocked / +10% MOD Drop Rate',
      rewardSummary: 'Weapon Enhance +2 / Anomaly "BUG-404" Unlocked / +10% MOD Drop Rate',
      desc: 'Raises Weapon Enhance cap to +2, unlocks BUG-404 anomaly intrusions, and grants +10% Permanent MOD Drop Rate.',
      unlocks: [
        'Weapon Enhance Cap +2 Unlocked',
        '⚠ Anomaly Frame Intrusion "BUG-404" Unlocked (Max 1)',
        'Permanent: +10% MOD Drop Rate',
      ],
    },
    '5': {
      title: 'Rank V Complete (M1–M11)',
      shortLabel: 'RANK V',
      target: 'Clear M1–M11 (Rank V)',
      reward: 'Irregular MOD Unlocked / Loadout Slot +1 / -20% MOD Shop Reroll Cost',
      rewardSummary: 'Irregular MOD Unlocked / Loadout Slot +1 / -20% MOD Shop Reroll Cost',
      desc: 'Unlocks Irregular MOD conversion with Data Shards, +1 Loadout Slot (3 total), and -20% MOD Shop reroll cost.',
      unlocks: [
        '⚡ Shop "Irregular MOD" Unlocked (Convert MODs with Data Shards)',
        'Frame Loadout Slot +1 (3 slots total)',
        'Permanent: -20% MOD Shop Reroll Cost',
      ],
    },
    '6': {
      title: 'Rank VI Complete (M1–M11)',
      shortLabel: 'RANK VI',
      target: 'Clear M1–M11 (Rank VI)',
      reward: 'Anomaly "ERR-500" Added / +15% Patch Drop Rate / +2 SP',
      rewardSummary: 'Anomaly "ERR-500" Added / +15% Patch Drop Rate / +2 SP',
      desc: 'Unlocks ERR-500 anomaly intrusions (2 types total), +15% Permanent Patch Drop Rate, and +2 Bonus SP.',
      unlocks: [
        '⚠ Anomaly Frame Intrusion "ERR-500" Added (2 types total)',
        'Permanent: +15% Patch Drop Rate',
        'Bonus +2 SP',
      ],
    },
    '7': {
      title: 'Rank VII Complete (M1–M11)',
      shortLabel: 'RANK VII',
      target: 'Clear M1–M11 (Rank VII)',
      reward: 'Weapon Enhance +3 / Overdrive Beacons Expanded to Max 2',
      rewardSummary: 'Weapon Enhance +3 / Overdrive Beacons Expanded to Max 2',
      desc: 'Raises Weapon Enhance cap to +3 and expands Overdrive Beacons to up to 2 per mission (dual activation enabled).',
      unlocks: [
        'Weapon Enhance Cap +3 Unlocked',
        '⚡ Overdrive Beacon Expansion (Max 2 per mission, dual activation)',
      ],
    },
    '8': {
      title: 'Rank VIII Complete (M1–M11)',
      shortLabel: 'RANK VIII',
      target: 'Clear M1–M11 (Rank VIII)',
      reward: '★ Stargazer Pt +1 / Loadout Slot +1 / Permanent: +10% High-Tier Rate',
      rewardSummary: '★ Stargazer Pt +1 / Loadout Slot +1 / Permanent: +10% High-Tier Rate',
      desc: 'Grants +1 Stargazer Point (2 pts total), +1 Loadout Slot (4 total), and +10% Permanent High-Tier Rate.',
      unlocks: [
        'Frame Loadout Slot +1 (4 slots total)',
        '★ Stargazer Point +1 (2 pts total)',
        'Permanent: +10% High-Tier Rate',
      ],
    },
    '9': {
      title: 'Rank IX Complete (M1–M11)',
      shortLabel: 'RANK IX',
      target: 'Clear M1–M11 (Rank IX)',
      reward: 'Max 2 Anomaly Intrusions / +10% Equipment Drop Rate / +2 SP',
      rewardSummary: 'Max 2 Anomaly Intrusions / +10% Equipment Drop Rate / +2 SP',
      desc: 'Expands Anomaly Frame intrusions to up to 2 per mission, +10% Permanent Equipment Drop Rate, and +2 Bonus SP.',
      unlocks: [
        '⚠ Anomaly Frame Intrusion Limit Expanded (Max 2 per mission)',
        'Permanent: +10% Equipment Drop Rate',
        'Bonus +2 SP',
      ],
    },
    '10': {
      title: 'Rank X Complete (M1–M11)',
      shortLabel: 'RANK X',
      target: 'Clear M1–M11 (Rank X)',
      reward: 'Weapon Enhance Cap +4 / Permanent: +15% Equipment Drop Rate',
      rewardSummary: 'Weapon Enhance Cap +4 / Permanent: +15% Equipment Drop Rate',
      desc: 'Raises Weapon Enhance cap to +4 and grants +15% Permanent Equipment Drop Rate.',
      unlocks: [
        'Weapon Enhance Cap +4 Unlocked',
        'Permanent: +15% Equipment Drop Rate',
      ],
    },
    '11': {
      title: 'Rank XI Complete (M1–M11)',
      shortLabel: 'RANK XI',
      target: 'Clear M1–M11 (Rank XI)',
      reward: 'Loadout Slot +1 / Permanent: +15% MOD Drop Rate',
      rewardSummary: 'Loadout Slot +1 / Permanent: +15% MOD Drop Rate',
      desc: 'Grants +1 Loadout Slot (5 total) and +15% Permanent MOD Drop Rate.',
      unlocks: [
        'Frame Loadout Slot +1 (5 slots total)',
        'Permanent: +15% MOD Drop Rate',
      ],
    },
    '12': {
      title: 'Rank XII Complete (M1–M11)',
      shortLabel: 'RANK XII',
      target: 'Clear M1–M11 (Rank XII)',
      reward: 'Max 3 Anomaly Intrusions / +20% Patch Drop Rate / +3 SP',
      rewardSummary: 'Max 3 Anomaly Intrusions / +20% Patch Drop Rate / +3 SP',
      desc: 'Expands Anomaly Frame intrusions to up to 3 per mission, +20% Permanent Patch Drop Rate, and +3 Bonus SP.',
      unlocks: [
        '⚠ Anomaly Frame Intrusion Limit Expanded (Max 3 per mission)',
        'Permanent: +20% Patch Drop Rate',
        'Bonus +3 SP',
      ],
    },
    '13': {
      title: 'Rank XIII Complete (M1–M11)',
      shortLabel: 'RANK XIII',
      target: 'Clear M1–M11 (Rank XIII)',
      reward: '★ Stargazer Pt +1 / Weapon Enhance Cap +5',
      rewardSummary: '★ Stargazer Pt +1 / Weapon Enhance Cap +5',
      desc: 'Raises Weapon Enhance cap to +5 and grants +1 Stargazer Point (3 pts total).',
      unlocks: [
        'Weapon Enhance Cap +5 Unlocked',
        '★ Stargazer Point +1 (3 pts total)',
      ],
    },
    '14': {
      title: 'Rank XIV Complete (M1–M11)',
      shortLabel: 'RANK XIV',
      target: 'Clear M1–M11 (Rank XIV)',
      reward: 'Loadout Slot +1 / Permanent: +20% Bonus Key Drop Rate',
      rewardSummary: 'Loadout Slot +1 / Permanent: +20% Bonus Key Drop Rate',
      desc: 'Grants +1 Loadout Slot (6 total) and +20% Permanent Bonus Key Drop Rate.',
      unlocks: [
        'Frame Loadout Slot +1 (6 slots total)',
        'Permanent: +20% Bonus Key Drop Rate',
      ],
    },
    '15': {
      title: 'Rank XV Complete (M1–M11)',
      shortLabel: 'RANK XV',
      target: 'Clear M1–M11 (Rank XV)',
      reward: 'Permanent: 1.5x 6-Affix Equipment Rate / Bonus +5 SP',
      rewardSummary: 'Permanent: 1.5x 6-Affix Equipment Rate / Bonus +5 SP',
      desc: 'Increases 6-Affix (ultra-rare) equipment appearance rate by 1.5x and grants +5 Bonus SP.',
      unlocks: [
        'Permanent: 1.5x 6-Affix (Ultra-Rare) Equipment Rate',
        'Bonus +5 SP',
      ],
    },
    '16': {
      title: 'Rank XVI Complete (M1–M11)',
      shortLabel: 'RANK XVI',
      target: 'Clear M1–M11 (Rank XVI)',
      reward: 'M12 Endless Proving Unlocked / Unlimited Weapon Enhance / Permanent: +25% Equipment Drop Rate',
      rewardSummary: 'M12 Endless Proving Unlocked / Unlimited Weapon Enhance / Permanent: +25% Equipment Drop Rate',
      desc: 'Unlocks M12 Endless Mode "Endless Proving", removes the Weapon Enhance cap (+6 and beyond unlimited), and grants +25% Permanent Equipment Drop Rate.',
      unlocks: [
        'M12 Endless Mode "Endless Proving" Unlocked',
        'Weapon Enhance Cap Removed (+6 and beyond unlimited)',
        'Permanent: +25% Equipment Drop Rate',
      ],
    },
  },

  // ----------------------------------------------------------
  // Missions (M1..M12)
  // ----------------------------------------------------------
  missions: {
    '1': {
      tag: 'M1 // ANNIHILATION',
      name: 'M1 Annihilation',
      shortName: 'ANNIHILATION',
      desc: 'Annihilate the relentless waves of enemy forces.',
      specialty: 'Swarm Combat',
    },
    '2': {
      tag: 'M2 // BOSS',
      name: 'M2 Sentinel',
      shortName: 'SENTINEL',
      desc: 'Defeat the heavy boss "TEST SENTINEL" (Parry attacks to shred Posture and trigger Break).',
      specialty: 'Examiner No.09 // Heavy Guard',
    },
    '3': {
      tag: 'M3 // BOSS',
      name: 'M3 Missile Man',
      shortName: 'MISSILE MAN',
      desc: 'Defeat "MISSILE MAN" with dual 10-missile salvos and dash slashes (Parry missiles to trigger chain detonations).',
      specialty: 'Examiner No.14 // Salvo & Dash',
    },
    '4': {
      tag: 'M4 // DESTRUCTION',
      name: 'M4 Destruction',
      shortName: 'DESTRUCTION',
      desc: 'Weave through enemy interference and destroy all 5 targets.',
      specialty: 'Target Destruction',
    },
    '5': {
      tag: 'M5 // BOSS',
      name: 'M5 Heater',
      shortName: 'HEATER',
      desc: 'Defeat "HEATER", a boss wielding a sweeping thermal beam.',
      specialty: 'Examiner No.17 // Thermal Beam',
    },
    '6': {
      tag: 'M6 // BOSS',
      name: 'M6 Steel',
      shortName: 'STEEL',
      desc: 'Defeat the swordsman boss "STEEL" with 4-hit melee combos and summoned blades.',
      specialty: 'Examiner No.21 // Blade Master',
    },
    '7': {
      tag: 'M7 // SURVIVAL',
      name: 'M7 Survival',
      shortName: 'SURVIVAL',
      desc: 'Withstand enemy squads and crossfire from all sides for 30 seconds.',
      specialty: '30s Survival',
    },
    '8': {
      tag: 'M8 // DUAL BOSS',
      name: 'M8 Twin',
      shortName: 'TWIN',
      desc: 'Defeat the coordinated dual-unit boss "TWIN".',
      specialty: 'Examiner No.33 // Dual Coordination',
    },
    '9': {
      tag: 'M9 // CAPTURE',
      name: 'M9 Capture',
      shortName: 'CAPTURE',
      desc: 'Hold and capture 2 circular zones while fending off enemy forces.',
      specialty: 'Zone Capture',
    },
    '10': {
      tag: 'M10 // BOSS',
      name: 'M10 Compressor',
      shortName: 'COMPRESSOR',
      desc: 'Defeat "COMPRESSOR", a boss specializing in deployed pulse mines.',
      specialty: 'Examiner No.42 // Pulse Mines',
    },
    '11': {
      tag: 'M11 // FINAL BOSS',
      name: 'M11 Shooting Star',
      shortName: 'SHOOTING STAR',
      desc: 'Direct showdown with the final boss "SHOOTING STAR".',
      specialty: 'Examiner No.88 // Final Examiner',
    },
    '12': {
      tag: 'M12 // ENDLESS PROVING',
      name: 'M12 Endless Proving',
      shortName: '∞ ENDLESS PROVING',
      desc: 'Keyless extreme boss gauntlet (Rank XVI+ scaling). Advances to the next wave after 15s or clearing all bosses. Wave 20+: 2 Normal Bosses; Wave 40: scaling reset & 1 UBER Boss; Wave 60+: 2 UBER Bosses. Major reward boost every 20 waves.',
      specialty: 'Endless Boss Gauntlet',
    },
  },

  // ----------------------------------------------------------
  // Stargazers (All 9 Advanced Classes: CL-51..CL-63)
  // ----------------------------------------------------------
  stargazers: {
    'CL-51': {
      name: 'Star of Barrage',
      title: 'Stargazer Spec: Star of Barrage',
      code: 'ALG::2048',
      division: 'Calculation Div.',
      fullCode: 'ALG::2048 // Calculation Div.',
      concept: 'Auto Gun Suppression / Trigger Happy / Full-Magazine Discharge',
      memo: 'Dual gun-pod suppression frame built around Trigger Happy and full-magazine discharge.',
      desc: 'A Calculation Division suppression frame fitted with dorsal dual gun-pod wings and forearm railguns. Dominates the arena with full-magazine discharge and Trigger Happy.',
      flavor: '"Ammo depot safety factor? Doesn\'t matter if the enemy vanishes before the magazine runs dry." (Calculation Div. Firepower Team)',
      presetLabel: 'ALG::2048 Star of Barrage (Pulse + Dump)',
    },
    'CL-54': {
      name: 'Star of Anomaly',
      title: 'Stargazer Spec: Star of Anomaly',
      code: 'ALG::4096',
      division: 'Calculation Div.',
      fullCode: 'ALG::4096 // Calculation Div.',
      concept: 'All-Ailment Infliction / Trauma, Magnetized & Aftershock',
      memo: 'Experimental frame turning every hit into Trauma, Magnetized, and Aftershock buildup.',
      desc: 'An experimental Calculation Division frame directly plumbed with Trauma, Magnetized, and Aftershock ampoules. Turns every hit into structural corrosion, collapsing heavy armor from within.',
      flavor: '"Don\'t chip the armor—rot the structure itself." (Calculation Div. Anomaly Analysis Team)',
      presetLabel: 'ALG::4096 Star of Anomaly (Trauma / Magnetized / Aftershock)',
    },
    'CL-57': {
      name: 'Star of Gale',
      title: 'Stargazer Spec: Star of Gale',
      code: 'ALG::8192',
      division: 'Calculation Div.',
      fullCode: 'ALG::8192 // Calculation Div.',
      concept: 'High-Mobility Dodge / Mirage / Gale Counterattack',
      memo: 'Ultra-lightweight dodge frame spawning Mirages and triggering Gale on evasion.',
      desc: 'A high-mobility Calculation Division frame stripped of excess armor and fitted with swept blade-wings and a Mirage projector. Converts evasion itself into counterattacks and acceleration.',
      flavor: '"Armor built to take hits is just dead weight. If nothing touches you, your durability is infinite." (Calculation Div. High-Mobility Team)',
      presetLabel: 'ALG::8192 Star of Gale (Dodge / Mirage / Crit)',
    },
    'CL-58': {
      name: 'Star of Shatter',
      title: 'Stargazer Spec: Star of Shatter',
      code: 'MK-7102/D',
      division: 'Drive Div.',
      fullCode: 'MK-7102/D // Drive Div.',
      concept: 'Parry / Chain Break / Break Assault Execution',
      memo: 'Decisive melee frame converting Parry and Break chains into devastating Break Assaults.',
      desc: 'A decisive Drive Division melee spec equipped with a heavy pile bunker and intercept buckler. The instant enemy Posture shatters, it converts all Energy into a blinding chain assault.',
      flavor: '"Parry, shatter, finish it in an instant. The optimal solution to close combat." (Drive Div. Breaching Team)',
      presetLabel: 'MK-7102/D Star of Shatter (Parry / Break Assault)',
    },
    'CL-59': {
      name: 'Star of Fortress',
      title: 'Stargazer Spec: Star of Fortress',
      code: 'MK-7205/D',
      division: 'Drive Div.',
      fullCode: 'MK-7205/D // Drive Div.',
      concept: 'Heavy Guard / Iron Charge / Channeling Charge Nova',
      memo: 'Super-heavy guard frame enduring enemy fire while channeling Charge Nova.',
      desc: 'A super-heavy Drive Division frame sporting hexagonal bastion plating and multi-layer reactive shoulders. Absorbs enemy onslaughts head-on and incinerates the area with a pressurized Charge Nova.',
      flavor: '"Do not yield a single step. Convert their entire barrage into core pressure." (Drive Div. Heavy Armor Team)',
      presetLabel: 'MK-7205/D Star of Fortress (Charge Nova / Guard)',
    },
    'CL-60': {
      name: 'Star of Shadowblade',
      title: 'Stargazer Spec: Star of Shadowblade',
      code: 'MK-7309/D',
      division: 'Drive Div.',
      fullCode: 'MK-7309/D // Drive Div.',
      concept: 'Pure Melee / Blade Parry / Synchronized Shadows & Vortex',
      memo: 'Pure-melee swordsman frame discarding guns and shields for blade parries and shadow strikes.',
      desc: 'A heretical Drive Division swordsman spec discarding both guns and shields, keeping only a waist scabbard and synchronized shadow projector. Deflects incoming fire with a single slash and cuts targets down alongside its shadows.',
      flavor: '"No guns, no shields. Leave only the shadow that cuts everything down in one stroke." (Drive Div. Blade Prototype Team)',
      presetLabel: 'MK-7309/D Star of Shadowblade (Pure Melee / Shadows / Vortex)',
    },
    'CL-61': {
      name: 'Star of Scorch',
      title: 'Stargazer Spec: Star of Scorch',
      code: 'Σ-3104.C',
      division: 'Circulation Div.',
      fullCode: 'Σ-3104.C // Circulation Div.',
      concept: 'Extreme Thermal Output / Blackbody Heat Areas / Thermal Leech',
      memo: 'Extreme thermal frame spreading Heat Areas from all damage and leeching Life from Thermal DPS.',
      desc: 'An extreme thermal-output Circulation Division frame equipped with four solar radiator wings and an exposed core. Converts every strike into a blackbody Heat Area, melting the battlefield itself.',
      flavor: '"Cooling systems removed. Raising the entire battlefield to its melting point." (Circulation Div. Thermodynamics Team)',
      presetLabel: 'Σ-3104.C Star of Scorch (Incinerator / Blackbody Heat / Thermal Crit)',
    },
    'CL-62': {
      name: 'Star of Unyielding',
      title: 'Stargazer Spec: Star of Unyielding',
      code: 'Ω-3208.C',
      division: 'Circulation Div.',
      fullCode: 'Ω-3208.C // Circulation Div.',
      concept: 'Max Life Scaling / Mental Scar / Desperate Recovery',
      memo: 'Colossal sustain frame scaling damage with Max Life and Mental Scar stacks.',
      desc: 'A colossal Circulation Division frame wiring structural cracks directly into its output amplifier. Converts sheer mass and scars into raw firepower, achieving peak regeneration at the brink of collapse.',
      flavor: '"Output spikes the more damage it takes? Yes, that\'s entirely by design." (Circulation Div. Bio-Armor Team)',
      presetLabel: 'Ω-3208.C Star of Unyielding (Max Life / Mass Equivalence / Mental Scar)',
    },
    'CL-63': {
      name: 'Star of Renewal',
      title: 'Stargazer Spec: Star of Renewal',
      code: 'Φ-3316.C',
      division: 'Circulation Div.',
      fullCode: 'Φ-3316.C // Circulation Div.',
      concept: 'Auto Repair / Overheal Heat Area / All-Charge Cycle',
      memo: 'Autonomous repair frame turning surplus Repair healing into giant Heat Areas and all Charges.',
      desc: 'An autonomous Circulation Division repair frame adorned with nano-crystal wings and a rotating dorsal halo. Channels surplus Repair recovery into massive surrounding Heat Areas, perfecting a self-sustaining loop of offense and defense.',
      flavor: '"If you mend faster than you break, it is indistinguishable from immortality." (Circulation Div. Nano-Regeneration Team)',
      presetLabel: 'Φ-3316.C Star of Renewal (Repair Heat Area / All Charges)',
    },
  },
});

})(window.DanmakuProto = window.DanmakuProto || {});
