// ============================================================
// English Locale: Glossary & Term Tooltips for UNDELIVERED 2232
// ============================================================
(function (NS) {
'use strict';
if (!NS.i18n) return;

NS.i18n.registerLocale('en', 'glossary', {
  maintenanceNote:
    '[MAINTENANCE NOTE] Whenever new mechanics or changes are added to the game (weapons, damage types, ailments, attributes, charges, keystones, combat systems, etc.), this glossary (src/data/glossaryData.js) is updated accordingly. Registered weapon specs, MODs, and keystones are also automatically synced directly from game data.',

  categories: {
    all: 'All',
    damage_calc: 'Damage Calculation & Notation',
    damage_type: 'Damage Types',
    ailment: 'Ailments',
    attribute: 'Attributes (3 Stats)',
    combat: 'Combat, Defense & Dodge',
    charge: 'Charges',
    weapon: 'Weapons, Heat Areas & Auto Guns',
    mod: 'MOD System',
    endgame: 'Endgame',
    resource: 'Resources, Keystones & Progression',
  },

  entries: {
    // ---- Damage Calculation & Notation ----
    calc_inc: {
      term: 'Increased / Reduced (Additive)',
      summary:
        'All "increased", "reduced", and additive duration/mitigation modifiers within the same bucket are summed together additively.',
      details: [
        'Formula: (Base Value + Flat Bonus) x (1 + Sum of Increased% / 100) x More Multipliers.',
        'Example: "15% increased Melee Damage" and "10% increased Physical Damage" add together for 25% increased damage (1.25x).',
      ],
      tags: ['Additive / Multiplicative', 'Calculation', 'Increased', 'Reduced'],
    },
    calc_more: {
      term: 'More / Less (Multiplicative)',
      summary:
        '"More" and "Less" are powerful independent multipliers applied multiplicatively on top of all other modifiers.',
      details: [
        'Example: "50% more Melee Damage" multiplies your total additive damage bucket by 1.50x at the end.',
        'Multiple "More" modifiers multiply with each other (e.g., 15% more and 20% more -> 1.15 x 1.20 = 1.38x).',
        'Numeric modifiers on MODs (Impact, Smooth, Enlarge, Condenser, etc.) are all applied as "More / Less" multipliers.',
      ],
      tags: ['Additive / Multiplicative', 'Calculation', 'More', 'Less'],
    },
    calc_flat: {
      term: 'Flat Bonus (Base Value Addition)',
      summary:
        'Fixed numeric values such as "+5 to Maximum Life" or "+5 to Maximum Energy" added directly to the base stat before percentage scaling.',
      details: [
        'Because Flat Bonuses are added before "increased" (%) and "more" (multiplicative) modifiers, they scale dramatically when paired with percentage passive nodes.',
        'Includes Drive (+5 Maximum Energy per 5), Circulation (+5 Maximum Life per 5), and level-up bonuses (+3 Base Life per level).',
      ],
      tags: ['Flat Bonus', 'Base Value', 'Calculation'],
    },
    calc_bucket_split: {
      term: 'Weapon Categories & Damage Types',
      summary:
        'Weapon categories (Melee / Auto Gun / Heat Weapon) and Damage Types (Physical / Explosive / EM / Thermal) are tracked independently, and all applicable modifiers stack together.',
      details: [
        'Saber: Melee Attack category + Physical Damage.',
        'Rifle: Auto Gun category (Rifle) + Physical Damage.',
        'Missile: Auto Gun category (Missile) + Explosive Damage.',
        'Pulse: Auto Gun category (Pulse) + Electromagnetic (EM) Damage.',
        'Beam: Heat Weapon category + Thermal Damage.',
      ],
      tags: ['Weapon Category', 'Damage Type', 'Calculation'],
    },
    calc_special_dmg: {
      term: 'Special Damage (Unscaled)',
      summary:
        'Special damage that does not scale with generic damage modifiers, More multipliers, Break Multiplier, or Trauma — only with its own dedicated modifiers.',
      details: [
        'Currently applies to Aftershock explosion damage (5% of the target\'s Maximum Life).',
        'Scales only with increased Aftershock Damage; all-damage modifiers, Explosive Damage, Break Multiplier, and Trauma do not multiply it.',
      ],
      tags: ['Aftershock', 'Special Damage', 'Calculation'],
    },

    // ---- Damage Types ----
    dt_physical: {
      term: 'Physical Damage',
      summary:
        'Standard kinetic and slashing damage type. Hits have a chance to build up the "Trauma" Ailment.',
      details: [
        'Primary sources: Saber, Rifle, Light Wave, Thrown Saber, Tornado, and Physical Shrapnel.',
        'Associated Ailment: Trauma (5% base chance + passive bonuses).',
      ],
      tags: ['Physical Damage', 'Trauma', 'Saber', 'Rifle'],
    },
    dt_explosive: {
      term: 'Explosive Damage',
      summary:
        'Blast and shockwave damage type. Hits have a chance to build up the "Aftershock" Ailment.',
      details: [
        'Primary sources: Missiles, split mini-missiles, parried enemy missile detonations, and Explosive Shrapnel.',
        'Associated Ailment: Aftershock (5% base chance + passive bonuses).',
      ],
      tags: ['Explosive Damage', 'Aftershock', 'Missile'],
    },
    dt_em: {
      term: 'Electromagnetic (EM) Damage',
      summary:
        'Electromagnetic pulse damage type. Hits have a chance to build up the "Magnetized" Ailment.',
      details: [
        'Primary sources: Pulse, secondary re-triggered Pulses, and EM Shrapnel.',
        'Associated Ailment: Magnetized (5% base chance + passive bonuses).',
      ],
      tags: ['EM Damage', 'Magnetized', 'Pulse'],
    },
    dt_thermal: {
      term: 'Thermal Damage',
      summary:
        'Superheated beam and reflected energy projectile damage type. Heat Weapons deal continuous Thermal Damage per second to enemies inside a Heat Area.',
      details: [
        'Primary sources: Beam (Heat Weapon) and enemy projectiles reflected via Parry.',
        'Heat Weapon Beams deal no Posture Damage by default, specializing purely in high-density Thermal Damage over Time against Life.',
      ],
      tags: ['Thermal Damage', 'Beam', 'Heat Weapon', 'Reflected Shot'],
    },
    dt_self_damage: {
      term: 'Self Damage (Physical Hit)',
      summary:
        'Self-inflicted damage from your own skill effects such as Mental Scar stacks (CL-62-06) is processed as a Physical Hit.',
      details: [
        'Damage Reduction, Hit Damage Reduction, Maximum Damage Reduction cap, and Damage Taken multipliers all apply.',
        'Counts as taking Hit Damage, triggering effects like "When you take Hit Damage, recover 50% of pre-mitigation damage over 2 seconds" (CL-62-03), Iron Charge buildup, and on-hit Life Regeneration.',
        'Cannot be prevented by Dodge Invulnerability, Shield Guard/Parry, or post-hit invulnerability frames, and does not cause you to lose Master Charges.',
      ],
      tags: ['Self Damage', 'Physical Damage', 'Hit Damage', 'Mental Scar', 'Recovery'],
    },

    // ---- Ailments ----
    ail_buildup: {
      term: 'Ailment Buildup & Threshold',
      summary:
        'When dealing damage of a matching type, hits roll Ailment chance (5% base + passives) to add buildup equal to damage dealt. Reaching 20% of the target\'s Maximum Life triggers the Ailment.',
      details: [
        'Buildup bars appear beneath enemies (Red: Trauma / Blue: Magnetized / Orange: Aftershock).',
        'Includes passives like the notable CL-40-02 that grants "Adrenaline" for 4 seconds on inflicting an Ailment (15% more all Damage; refreshes duration without stacking), as well as a Stargazer allowing all hits to build up Ailments.',
      ],
      tags: ['Ailment Buildup', 'Ailment Threshold', '20%'],
    },
    ail_trauma: {
      term: 'Trauma (Physical Ailment)',
      summary:
        'Built up by Physical Damage. When triggered, the target takes 50% more Damage to Life (multiplicative) for 4 seconds.',
      details: [
        'Trigger: Physical hits roll Trauma chance (5% base + modifiers) to build up Trauma equal to damage dealt. Triggers at 20% of target Maximum Life.',
        'Effect: For 4 seconds (scaled by Trauma Duration), target takes 50% more Damage to Life (scaled by Trauma Effect).',
        'Restriction: Trauma buildup cannot accumulate while Trauma is already active.',
      ],
      tags: ['Physical Damage', 'More Damage Taken', 'Trauma', '4s'],
    },
    ail_magnet: {
      term: 'Magnetized (EM Ailment)',
      summary:
        'Built up by Electromagnetic (EM) Damage. When triggered, the target takes 50% more Posture Damage (multiplicative) for 4 seconds.',
      details: [
        'Trigger: EM hits roll Magnetized chance (5% base + modifiers) to build up Magnetized equal to damage dealt. Triggers at 20% of target Maximum Life.',
        'Effect: For 4 seconds (scaled by Magnetized Duration), target takes 50% more Posture Damage (scaled by Magnetized Effect).',
        'Restriction: Magnetized buildup cannot accumulate while Magnetized is already active.',
      ],
      tags: ['EM Damage', 'Posture Damage', 'Magnetized', '4s'],
    },
    ail_aftershock: {
      term: 'Aftershock (Explosive Ailment)',
      summary:
        'Built up by Explosive Damage. When triggered, deals Special Explosive Damage equal to 5% of the target\'s Maximum Life to the target and nearby enemies.',
      details: [
        'Trigger: Explosive hits roll Aftershock chance (5% base + modifiers) to build up Aftershock equal to damage dealt. Detonates immediately at 20% of target Maximum Life.',
        'Effect: Deals Aftershock damage equal to 5% of the target\'s Maximum Life in an area (110px base radius x Aftershock Area x All Attack Area).',
        'Cooldown: Enters a 1-second cooldown after triggering, during which Aftershock buildup cannot accumulate.',
        'Special Rule: Does not scale with attacker damage modifiers, Break Multiplier, or Trauma (only increased Aftershock Damage), but is still affected by the target\'s Damage Reduction (including Corrosion and Penetration).',
      ],
      tags: ['Explosive Damage', 'Percent Life Damage', 'Special Damage', 'Aftershock', 'Cooldown'],
    },

    // ---- Combat, Defense & Dodge ----
    combat_critical: {
      term: 'Critical Strike (Chance & Multiplier)',
      summary:
        'Hits have a chance to critically strike, amplifying damage by your Critical Strike Multiplier (150% base). Enemy attacks can also critically strike.',
      details: [
        'Base Critical Strike Chance by weapon: Saber 7% / Rifle 6% / Missile 5% / Pulse 9% (Heat Weapon Beams cannot critically strike by default).',
        'Base Critical Strike Multiplier: 150% (1.5x). "Increased" Critical Strike Multiplier is additive (150% + increased%), while "More" Critical Strike Multiplier is multiplicative.',
        'Critical Strike Chance formula: Base Crit Chance x (1 + Increased%) x More Multipliers (capped at 100%).',
        'Enemy Critical Strikes: Regular enemies 5% / Bosses 7% (150% base multiplier). Mission Key modifiers can alter Critical Strike Chance and Multiplier for both enemies and the player.',
        'Critical MODs: Precision (60% more Crit Chance), Deadly Edge (35% more Crit Multiplier), Pinpoint (+2.5% Base Crit Chance / 20% more Crit Multiplier).',
      ],
      tags: ['Critical Strike', 'Critical Strike Chance', 'Critical Strike Multiplier', 'MOD'],
    },
    combat_enemy_dr_pen_corrosion: {
      term: 'Enemy Damage Reduction, Penetration & Corrosion',
      summary:
        'Defense-piercing system that breaks through Enemy Damage Reduction (0% normal, 40% bosses, up to +40% from Mission Key downsides) using Corrosion (divisive) and Penetration (subtractive).',
      details: [
        'Base Enemy Damage Reduction: Regular enemies 0% / Bosses 40% (Boss HP is balanced around this). Mission Key downsides ("Enemies have +X% Damage Reduction", up to +40%) can push it higher.',
        'Corrosion (Divisive): On hit, reduces the target\'s positive Damage Reduction proportionally by your Corrosion% for 4 seconds (e.g., 40% DR with 40% Corrosion -> 40% x (1 - 0.40) = 24%; 80% DR with 40% Corrosion -> 48%. Corrosion alone cannot reduce DR below 0%).',
        'Penetration (Subtractive): Subtracts your Penetration% directly from the target\'s Damage Reduction. Can push DR below 0%, turning negative values into extra damage taken (e.g., -20% DR = 1.20x damage).',
        'Order of Operations: Always calculated in the player-favorable order "Corrosion (divisive) -> Penetration (subtractive)" (e.g., 40% DR -> 40% Corrosion = 24% -> 28% Penetration = -4% final DR -> 1.04x damage).',
        'All damage, including Aftershock, is affected by the target\'s Damage Reduction (after Corrosion and Penetration).',
      ],
      tags: ['Damage Reduction', 'Penetration', 'Corrosion', 'Divisive', 'Subtractive'],
    },
    combat_nearby: {
      term: 'Nearby (Within 200px)',
      summary:
        'In skill and modifier descriptions, "Nearby" refers to targets within a 200px radius of your mech.',
      details: [
        'Distance check: Measured center-to-center from your mech to the target; <= 200px satisfies the "Nearby" condition.',
        'Used consistently across conditional notables and keystones affecting "Nearby enemies".',
      ],
      tags: ['Nearby', 'Distance', '200px'],
    },

    // ---- Attributes (3 Stats) ----
    attr_calc: {
      term: 'Calculation (Upper-Right Sector)',
      summary:
        'Attribute gained from travel nodes in the upper-right sector (Auto Gun / Dodge). Boosts Dodge rotation and Attack Speed.',
      details: [
        'Per 5 Calculation: 1% increased Dodge Cooldown Recovery Rate.',
        'Per 10 Calculation: 1% increased Attack Speed for all weapons.',
      ],
      tags: ['Attribute', 'Calculation', 'Dodge Cooldown', 'Attack Speed'],
    },
    attr_drive: {
      term: 'Drive (Lower Sector)',
      summary:
        'Attribute gained from travel nodes in the lower sector (Melee / Parry). Boosts Energy capacity and Energy recovery.',
      details: [
        'Per 5 Drive: +5 to Maximum Energy (Flat Bonus).',
        'Per 10 Drive: 1% increased Energy Recovery Rate.',
      ],
      tags: ['Attribute', 'Drive', 'Maximum Energy', 'Energy Recovery'],
    },
    attr_circ: {
      term: 'Circulation (Upper-Left Sector)',
      summary:
        'Attribute gained from travel nodes in the upper-left sector (DoT / Defense / Recovery). Boosts Maximum Life and Posture Damage.',
      details: [
        'Per 5 Circulation: +5 to Maximum Life (Flat Bonus).',
        'Per 10 Circulation: 1% increased Posture Damage.',
      ],
      tags: ['Attribute', 'Circulation', 'Maximum Life', 'Posture Damage'],
    },

    // ---- Combat, Defense & Dodge (continued) ----
    combat_posture: {
      term: 'Posture Gauge & Break',
      summary:
        'Depleting an enemy\'s Posture Gauge to 0 inflicts Break, leaving them staggered and vulnerable to a massive damage multiplier.',
      details: [
        'Reduced by successful Parries and attacks with Posture Damage (regenerates automatically if not struck for a period).',
        'Base Boss Break Multiplier: 2.75x (for 3.0 seconds); Regular enemy Stun Multiplier: 2.00x.',
        '"Break Multiplier" modifiers apply to all weapon categories (including the lower-left tradeoff notables CL-44-04 / CL-44-06).',
      ],
      tags: ['Posture', 'Break', 'Break Multiplier'],
    },
    combat_parry: {
      term: 'Parry (Deflect / Just Guard)',
      summary:
        'Taking an attack inside your shield arc during the brief window right after pressing Right-Click (LB/LT) triggers a Parry: 0 damage taken, Energy restored, and a powerful counterattack.',
      details: [
        'Enemy Melee Attacks: Inflicts heavy Posture Damage and shortens the re-parry cooldown.',
        'Enemy Standard Projectiles: Deflects them at high speed toward your cursor/locked target (or the shooter) as Thermal Damage.',
        'Enemy Missiles: Detonates them on the spot, triggering chain explosions across surrounding missiles (Explosive Damage).',
        'Enemy Pulses (Pulse Mines & Expanding Pulse Waves): Triggers an EM arc that chains back into enemies and nearby mines, dealing damage and detonating mines instantly.',
        'Anti-Infinite-Parry Safeguards: Max Parry window is 0.34s and minimum whiff cooldown is 0.18s. Even on a successful Parry, a mandatory 0.10s gap follows the end of the active window; mashing during the window cannot extend it or infinitely chain melee Parries.',
        'Note: "On Parry" effects and "While Guarding" effects are strictly distinct.',
      ],
      tags: ['Parry', 'Deflect', 'Reflected Shot', 'Chain Detonation'],
    },
    combat_guard: {
      term: 'Guard (Guard Rate, 75% Cap) / Shield Diameter / Guard Break',
      summary:
        'Holding Right-Click past the Parry window transitions into Guard. Consumes Energy to heavily reduce frontal attack damage by your Guard Rate (50% base, additive, 75% cap).',
      details: [
        'Guard Rate (Additive): Damage mitigation while Guarding. Adds "+X% Guard Rate" onto the 50% base, capped at 75% by default (e.g., CL-45-04 "+20% Guard Rate" reaches 70%; "+10% Maximum Guard Rate" raises the cap to 85%).',
        'Energy Cost: Low-drain tuning — continuous hold (6.5/s), blocking projectiles (10), blocking melee (17). Running out of Energy triggers a "Guard Break" stagger.',
        'Shield Diameter (CL-05: flat +30 / +70 & gear affixes +6 to +70): Expands shield diameter directly from its 62px base, increasing both radius and thickness to intercept enemy fire over a wider zone.',
      ],
      tags: ['Guard', 'Guard Rate', '75% Cap', 'Shield Diameter', 'Guard Break'],
    },
    combat_dodge: {
      term: 'Dodge & Dodge Invulnerability',
      summary:
        'Press Space (Gamepad A) to dash rapidly. During the brief invulnerability window at startup, your mech grays out strongly and phases through all attacks.',
      details: [
        'Base Dodge duration: 0.17s / Base Dodge Invulnerability: 0.12s (fully invulnerable only during the invulnerability window).',
        'Dodge Action Speed: Shortens total Dodge animation time while preserving distance, letting you act again sooner.',
        'Anti-Infinite-Invulnerability Safeguards: Minimum Dodge cooldown is 0.24s, Dodge Invulnerability is capped at 0.20s and at least 0.08s shorter than your effective Dodge interval, and re-dodging during invulnerability is disabled — guaranteeing at least a 0.08s vulnerable gap between consecutive Dodges.',
        '"When you Dodge an Enemy Attack" effects trigger when an enemy hitbox overlaps your mech during Dodge Invulnerability without dealing damage.',
        'Post-Hit Invulnerability: Taking enemy damage grants 0.20s of invulnerability frames (does not apply to Self Damage).',
        'Dodge Cooldown Recovery Rate reduces cooldown via: Base CD / (1 + Recovery Rate%) (minimum 0.24s).',
      ],
      tags: ['Dodge', 'Dodge Invulnerability', 'Dodge Distance', 'Dodge Cooldown Recovery Rate'],
    },
    combat_focus: {
      term: 'Focus Lock-On',
      summary:
        'Toggle ON/OFF with T (Gamepad R3). Locks aim onto the nearest enemy and keeps facing it as long as it remains alive.',
      details: [
        'Automatically switches to the next nearest enemy when the locked target is destroyed.',
        'Saber, Beam, Rifle, and deflected projectiles automatically track toward the locked target.',
      ],
      tags: ['Focus Lock-On', 'Targeting'],
    },
    combat_graze: {
      term: 'Graze (Bullet Skimming)',
      summary:
        'Slipping closely past an enemy projectile or missile without getting hit triggers a Graze, restoring a small amount of Energy with sparks and a whoosh.',
      details: [
        'Triggers up to once per enemy projectile or missile (passing unscathed within +26px of your mech).',
        'Restores +2.5 Energy on grazing standard bullets and +3.0 Energy on grazing missiles (visual effect only when using Blood Price).',
      ],
      tags: ['Graze', 'Energy Recovery', 'Dodge'],
    },
    combat_tactical_cues: {
      term: 'ACS Critical Reach & Phase Shift Shockwave',
      summary:
        'When a boss drops to 25% Posture or below, an ACS Critical warning cue triggers. At 50% Life, bosses emit a non-damaging phase-transition shockwave.',
      details: [
        'ACS CRITICAL (Break Reach): At <= 25% boss Posture, an amber critical ring and electric sparks appear while hit audio pitches higher.',
        'Phase 2 Shockwave: At <= 50% boss Life, after a brief charge-up, a non-damaging shockwave clears surrounding enemy projectiles before entering the second phase.',
        'FCS Reticle: Displays remaining ammo, reload progress, Dodge cooldown, target distance (m), and optimal engagement range (CQB / LOCK) around your crosshair.',
      ],
      tags: ['Posture', 'Break', 'FCS', 'Reticle', 'Phase Shift'],
    },

    // ---- Charges ----
    charge_master: {
      term: 'Master Charge',
      summary:
        'Stackable buff gained on a successful Parry (max 3). All Master Charges are lost upon taking Hit Damage from enemies.',
      details: [
        'Base Effect (CL-25-06): Per Master Charge, 5% more Break Multiplier and 5% more Posture Damage (multiplicative).',
        'Related passives can add increased Damage and reduced Energy Cost per Master Charge.',
        'Gaining at Max Stacks: Even while at maximum charges, gaining a charge still counts as "gaining a Charge" (preserving the cap while triggering Charge Resonance SM-68, refreshing Champion Charge duration, etc.).',
        'Displayed as golden orbs orbiting your mech while active.',
      ],
      tags: ['Charge', 'Master Charge', 'Parry', 'Posture', 'Break'],
    },
    charge_champion: {
      term: 'Champion Charge',
      summary:
        'Stackable buff with a 5% chance to be gained on Hit (max 3). All Champion Charges expire if none are gained for 5 seconds.',
      details: [
        'Base Effect (CL-30-05): Per Champion Charge, 5% more Attack Speed and 5% more Attack Area for all weapons (multiplicative).',
        'Related passives can add increased Dodge Invulnerability Duration and increased Movement Speed per Champion Charge.',
        'Displayed as cyan diamond orbs orbiting your mech while active.',
      ],
      tags: ['Charge', 'Champion Charge', 'Attack Speed', 'Attack Area'],
    },
    charge_iron: {
      term: 'Iron Charge',
      summary:
        'Defensive stackable buff gained each time you lose 20% of Maximum Life (max 3). All Iron Charges are lost if current Life falls below 40% of Maximum Life.',
      details: [
        'Base Effect (CL-27-05): Per Iron Charge, 5% more Life Recovery (multiplicative) and +2% Damage Reduction (additive).',
        'Related passives can add increased Attack Area and % Maximum Life Regenerated per second per Iron Charge.',
        'Displayed as emerald orbs orbiting your mech while active.',
      ],
      tags: ['Charge', 'Iron Charge', 'Damage Reduction', 'Life Recovery', 'Regeneration'],
    },
    combat_dr: {
      term: 'Damage Reduction (Additive, 75% Cap)',
      summary:
        'Defensive stat that mitigates incoming damage by a percentage. All "+X% Damage Reduction" sources stack additively up to a default 75% cap.',
      details: [
        'Generic Damage Reduction, Hit/DoT-specific reduction, >= 50% Energy reduction, Iron Charges (+2% each), and chance-on-hit +30% mitigation (30% chance) all stack additively.',
        'Default cap is 75%, raisable to 80% with nodes such as "+5% to Maximum Damage Reduction" (CL-52-04).',
        '"More / Less Damage Taken" sits in a separate multiplicative bucket outside Damage Reduction.',
      ],
      tags: ['Damage Reduction', '75% Cap', 'Damage Taken', 'Additive'],
    },

    // ---- Weapons, Heat Areas & Auto Guns ----
    weapon_main_slot: {
      term: 'Main / Melee Weapon Slot',
      summary:
        'Primary weapon slot controlled with Left-Click (X / RB). Swap between Saber and Heat Weapon (Beam) in the Garage.',
      details: [
        'Saber: Fan-shaped Physical Damage slash (36 Base Attack Power, 4.8 Posture Damage, 7% Base Crit Chance). In addition to standard slashes, Thrown Saber, Light Wave, Tornado, and Charge Nova all count as Melee Attacks.',
        'Charge Nova (Star of Fortress): Hold to channel a circular Melee Attack that reaches full power at 2s base (Base Radius 48–260px, 0.8x–12.0x Damage). Channeling speed scales with Melee Attack Speed.',
        'Tornado (3-hit): Remains in place dealing rapid Melee Damage (50% power). Tick rate scales with Melee Attack Speed, and radius scales with Melee Attack Range. Light Wave (50% power) range also scales with Melee Attack Range.',
        'Beam (Heat Weapon): Continuously drains Energy while projecting a Heat Area. Deals no Posture Damage and cannot critically strike by default.',
      ],
      tags: ['Saber', 'Beam', 'Melee Attack', 'Garage'],
    },
    weapon_heat_area: {
      term: 'Heat Weapons & Heat Areas',
      summary:
        'Weapons that drain Energy continuously while holding Attack to project a "Heat Area", dealing Thermal Damage per second to enemies inside.',
      details: [
        'Enemies inside a Heat Area continuously take its Thermal Damage per second (Beam base: 34/sec).',
        'Overlapping Heat Areas (multiple Beams, Mirage Beams, Exhaust Nova, Blackbody Heat Areas, etc.) do not stack damage — only the single highest Thermal DPS overlapping an enemy applies.',
        'Heat Areas created by Exhaust Nova (SM-47) and Blackbody Heat Area (CL-61-04) inherit a percentage of the triggering hit\'s damage (post-Crit, pre-Break/Ailment/Mitigation) and also scale with the originating weapon\'s thermal MODs (Thermal Core, Meltdown, and Inferno: Thermal Damage, Acceleration, Heat Area Width, Meltdown, and Duration). All-damage, Break, Ailments, and DR do not double-dip (only Critical Strikes can double-apply).',
        'Once an enemy leaves a Heat Area, residual Thermal DPS decays rapidly to 0.',
        'Deals no Posture Damage by default. With the upper-left node "Thermal Damage also deals Posture Damage", it inflicts modest Posture Damage scaling with Thermal DPS (base max 12/sec, scaled by Posture Damage and Magnetized).',
      ],
      tags: ['Beam', 'Thermal Damage', 'Heat Weapon', 'Heat Area', 'Decay'],
    },
    weapon_gun_cat: {
      term: 'Auto Gun Category (Automatic Fire)',
      summary:
        'Automatic secondary weapons equipped in the Sub Weapon slot. Three archetypes exist: Rifle (Physical), Missile (Explosive), and Pulse (EM).',
      details: [
        'Rifle (Starter): Fires high-velocity Physical rounds automatically at the nearest enemy regardless of cursor or lock-on (980px/s base velocity, 2.0s base lifespan, 6% Base Crit Chance). Passives enable enemy piercing, screen-edge ricochet (refreshing hit eligibility on bounce), and projectile speed scaling.',
        'Missile: Auto multi-locks enemies in range and fires the entire magazine in one salvo (focusing all missiles onto a single target if alone; 5% Base Crit Chance). Each full-magazine salvo counts as 1 "fire" event. After launch, each missile tracks only enemies inside its forward seeker cone (+/-75 deg, ~78% of range) and flies straight if none are locked. Passives enhance homing and split into 4 mini-missiles on hit.',
        'Pulse: Emits a 360-degree EM shockwave around your mech automatically when enemies enter range (36.0 Base Damage, 9% Base Crit Chance). Passives allow re-triggering and expanded radius.',
      ],
      tags: ['Auto Gun', 'Rifle', 'Missile', 'Pulse', 'Multi-Lock'],
    },
    weapon_ammo_gen: {
      term: 'Magazine, Reload & Ammo Generation',
      summary:
        'Auto Gun ammunition rules. Certain passives generate a percentage of Maximum Magazine ammo directly on Melee Attacks, Parries, or successful Dodges.',
      details: [
        'Increased Magazine Size applies to the maximum capacity of all Auto Guns (Rifle, Missile, and Pulse).',
        'Ammo-free firing, Instant Reload, and ammo generation dramatically cut down reload downtime.',
        'Shrapnel (CL-34-03): On Auto Gun hit, fires 3 shrapnel projectiles outward from the enemy at 100% weapon power.',
      ],
      tags: ['Magazine Size', 'Reload Speed', 'Ammo Generation', 'Shrapnel'],
    },

    // ---- MOD System ----
    mod_overview: {
      term: 'MOD Matrix (Base 2x4 -> Max 3x4 Puzzle Board)',
      summary:
        'Every weapon — including Sabers — has its own 2x4 (8-cell) MOD grid, expandable up to 3x4 (12 cells) via Expand Patches. Duplicate MOD families cannot be equipped on the same weapon even at different sizes.',
      details: [
        'Drops: Very rare drop from normal enemies; 1+ guaranteed drop from bosses and Destruction targets.',
        'Per-Weapon Board: MOD boards belong to each individual weapon instance (UID) rather than weapon type, so equipping two identical Auto Guns with Dual Auto Guns (SM-67) lets you customize each board separately.',
        'No Duplicate Families: Only one MOD of each family can be fitted per weapon (size variants such as Impact S/M/L, Condenser S/M/L, Enlarge S/L, Big Magazine S/L, and Fast Reload S/L count as the same family).',
        'Grid Expansion: Using an Expand Patch at the Patch Terminal has a low chance to unlock a chosen cell in the 3rd row, expanding up to 3x4 (12 cells).',
        'Equipping: Open the MOD screen via the "MOD X/8-12" button in the Garage to place, rotate (R / Right-Click), or remove MODs. Selling a weapon automatically returns all socketed MODs.',
      ],
      tags: ['MOD', 'Garage', 'Puzzle Grid', 'Drops', 'Expand Patch', 'Unique Family'],
    },
    mod_specials: {
      term: 'Key MOD Effects (All Multiplicative More / Less)',
      summary:
        'Numeric MOD bonuses apply as "More / Less" multipliers. Combine different MOD families to multiply your build across multiple axes.',
      details: [
        'Multishot (6 cells): Adds an extra attack (extra Rifle/Missile shot, secondary Beam, rear Saber slash, extra Pulse).',
        'Split (5 cells): On hit, fires mini-projectiles at up to 3 nearby enemies for 25% (1/4) damage.',
        'Enlarge L (4 cells): 75% more Attack Area & Range / Enlarge S (2 cells): 32% more Attack Area & Range / Overclock (4 cells): 28% more Damage & 10% more Attack Speed.',
        'Smooth (3 cells): 20% more Attack Speed / Crusher (3 cells): 40% more Posture Damage & 30% more Break Multiplier / Catalyst (3 cells): 50% more Ailment Chance & 30% more Ailment Buildup Efficiency / Velocity (3 cells): 26% more Damage & 35% more Projectile Speed.',
        'Big Magazine L (2 cells): 45% more Magazine Size / Big Magazine S (1 cell): 20% more Magazine Size / Fast Reload L (2 cells): 45% more Reload Speed / Fast Reload S (1 cell): 20% more Reload Speed.',
        'Impact S/M/L (1-3 cells variable): More Damage (S: 12% / M: 26% / L: 45%) / Condenser S/M/L (1-3 cells variable): Less Energy Cost (S: 12% / M: 26% / L: 45%).',
        'Heat Weapon MODs (4 types): Thermal Core (32% more Thermal Damage, 15% more Width), Inferno (35% more Thermal Damage Acceleration, +0.8s duration), Meltdown (22% more Damage Taken via Meltdown debuff, 18% more Thermal Damage), Heat Sink (28% less Heat Weapon Energy Cost, 12% more Range).',
        'Non-Hit Thermal Behavior: Thermal Damage from Beams and Heat Areas is continuous Damage over Time rather than Hits (does not trigger on-hit effects like Champion Charge or Split).',
        'Ricochet Packet Rounds (CL-13-01): Rifle rounds pierce enemies and bounce off screen edges, refreshing hit eligibility after bouncing until their lifespan (3.0s base) expires.',
        'Free Melee Swing Notable (CL-32-03): Melee Attacks have a 25% chance to cost no Energy.',
      ],
      tags: ['Multishot', 'Split', 'Impact', 'More', 'Less', 'Multiplicative'],
    },
    mod_irregular: {
      term: 'Data Shards & Irregular MODs',
      summary:
        'Selling MODs grants Data Shards alongside Gold. Clearing Rank V Milestones unlocks a Shop tab to corrupt MODs into high-risk, high-reward Irregular MODs.',
      details: [
        'Obtaining Data Shards: Earned alongside Gold whenever you sell MODs — via manual sell, bulk sell, duplicate auto-sell, or Item Filter auto-sell (higher rarity and cell count yield more Data Shards).',
        'Unlock Requirement: Complete the Rank V Full Clear Milestone (M1-M11) to unlock the "Irregular MOD" tab in the Shop.',
        'Irregularization Effect: Multiplies the MOD\'s base stats by 1.1x-1.3x while adding 1 randomly chosen stat from the global MOD pool with its effect inverted (More <-> Less) at 0.5x-0.8x strength. Irregular MODs can be re-rolled repeatedly for the same cost.',
        'Identification & Protection: Irregular MODs carry an "Irregular " prefix with distinct purple styling and are permanently protected from duplicate auto-sell (default keep threshold: 3) and Item Filter auto-sell.',
      ],
      tags: ['MOD', 'Data Shard', 'Irregular MOD', 'Shop', 'Rank V', 'Auto-Sell Protection'],
    },

    // ---- Resources, Keystones & Progression ----
    res_hp_en: {
      term: 'Life & Energy',
      summary:
        'Reaching 0 Life ends the mission in defeat. Energy is your action resource spent on Saber swings, Beam firing, Dodging, and Guarding.',
      details: [
        'Life: +3 base per level-up and +5 base per 5 Circulation. Repair (R / Y) restores 40% of Maximum Life up to 3 times per mission.',
        'Level & Experience: Max Lv 100. Required EXP increases sharply from Lv 80 onward, with Lv 90+ and Lv 95+ balanced for dedicated endgame farming.',
        'Energy: Begins regenerating 0.45s after spending stops (paused while Guarding or firing a Beam). +5 base per 5 Drive.',
      ],
      tags: ['Life', 'Energy', 'Repair', 'Recovery'],
    },
    res_keystones: {
      term: 'Keystone Passives',
      summary:
        'Build-defining passive nodes located along the outer rim of the Skill Tree that fundamentally reshape how your mech plays.',
      details: [
        'Blood Price (SM-64): Maximum/current Energy becomes 0 and cannot recover; all Energy costs are paid with Life instead.',
        'Omnidirectional Parry (SM-65): Cannot Guard, but your shield deploys across a full 360-degree arc.',
        'Thrown Saber (SM-66): 75% less Melee Damage, but hurls your Saber toward the cursor to strike twice on a round trip (Attack Speed scales both throw interval and flight speed).',
        'Dual Auto Guns (SM-67): Cannot equip non-Auto-Gun weapons, but allows equipping Auto Guns in both Weapon 1 and Weapon 2 slots simultaneously.',
        'Charge Resonance (SM-68): Gaining any Charge has a 50% chance to grant +1 of all Charge types. However, losing any Charge removes all Charges of every type.',
        'Incinerator (SM-69): Continuously using a Heat Weapon grants 1 Incinerator stack per second. At n stacks, Thermal Damage scales quadratically by +(15n + 8n^2)% more and Energy Cost by +(12n + 6n^2)% more. Paired with Blood Price (SM-64), Life cost scales proportionally to Maximum Life so the cost penalty remains intact.',
        'Ailment Mastery (SM-142): 50% less Hit Damage, but 400% more Ailment Buildup Efficiency.',
        'Thermal Critical (SM-165): 30% less Thermal Damage, but Thermal Damage can critically strike (5% Base Crit Chance).',
        'Overload (SM-173): Critical Strike Multiplier is fixed at 100%, but scoring a Critical Strike grants "Overload" for 4 seconds (20% more All Damage and Posture Damage).',
      ],
      tags: ['Blood Price', 'Omnidirectional Parry', 'Thrown Saber', 'Dual Auto Guns', 'Charge Resonance', 'Incinerator', 'Overload', 'Thermal Critical'],
    },
    combat_outer_mechanics: {
      term: 'Outer Cluster Mechanics (Fissure, Avenger, Thermal Sustain & Projectile Interception)',
      summary:
        'Specialized buffs, debuffs, and combat mechanics unlocked across the outer clusters of the Skill Tree.',
      details: [
        'Fissure (SM-108): Applies 1 stack to an enemy on Hit (individual 3s duration, max 20 stacks). Each stack causes the target to take 2% more Posture Damage (up to 40% more).',
        'Avenger (SM-76): Triggers for 4 seconds upon taking Hit Damage, granting 30% more Critical Strike Chance.',
        'Thermal Sustain Counter (SM-176 / SM-181): Tracks consecutive seconds each enemy takes Thermal Damage (resets if Thermal DPS stops). Governs burst-decay (SM-176) and ramping +25% more per second up to +250% (SM-181), reflected live on the enemy\'s burning DPS readout.',
        'Auto Gun Projectile Interception (SM-109): Rounds fired directly from Auto Guns destroy enemy bullets and missiles (2 hits for missiles) on collision (derived projectiles like Split or Shrapnel do not intercept).',
        'Elemental Critical Triggers (CL-85): Physical Crit grants +15% Damage Reduction Penetration for 4s (Supermass Armor Break); EM Crit grants 4% Max Energy regen/s & 20% more Posture Damage for 4s (Magnetic Pulse Regeneration); Explosive Crit grants 20% more Reload Speed & Attack Area for 4s (Starquake Blast Diffusion).',
        'Effective DPS & Tree Preview: Garage and Skill Tree DPS readouts simulate sustained combat against a standard boss (40% base DR), factoring in hit counts, Crits, Corrosion/Penetration, Break uptime, Charges, and typical conditional buff uptime (such as 70-85% Energy). Target-Life-based Aftershock is shown separately rather than mixed into fixed DPS.',
        'Empty Loadout Reset: Loading an unused Loadout slot in the Garage prompts to cleanly reset all 5 equipment slots and the Skill Tree to a fresh baseline (keeping all owned gear and SP).',
      ],
      tags: ['Fissure', 'Avenger', 'Overload', 'Thermal Sustain', 'Projectile Interception', 'Loadout'],
    },

    // ---- Endgame & Gear ----
    res_endgame_keys: {
      term: 'Mission Keys (Rank I - XVI)',
      summary:
        'Endgame progression unlocked after clearing M11. Clearing M11 guarantees an "M1 Key I" drop; slotting a key scales that mission\'s difficulty and loot by Rank.',
      details: [
        'Reusable & Per-Mission Slotting: Standard Mission Keys are never consumed on sortie and can be slotted independently for each mission M1-M11.',
        'Quadratic Scaling: From Rank I to XVI, enemy Life (up to ~70x), Attack (up to ~16x), and simultaneous spawns (up to +32 total, 5 concurrent) escalate sharply. Base Rank reward multipliers stay modest (~11.5x max, ~2x base gear rate), making high-roll key modifiers the primary engine of loot scaling.',
        'Higher-Rank Drops & Unclear Priority: Chance to drop a Rank+1 key scales up to 85% based on your completion rate of the current Rank (0/11-11/11), prioritizing missions you have neither cleared nor hold a key for. Capture (M9) guarantees at least 1 key drop per capture.',
        'Key Modifiers (Up to 3 Pairs): Every modifier pairs 1 Downside (enemy buffs, up to +40% Enemy Damage Reduction, enemy Crit buffs, or player debuffs like less damage, more damage taken, reduced Guard Rate/DR/Break Multiplier/Life Recovery/Crit Chance) with 1 Upside (enemy nerfs, player buffs, or massive loot multipliers for MODs, Gear, Gold, EXP, Patches, and Keys).',
      ],
      tags: ['Endgame', 'Mission Key', 'Rank I-XVI', 'Capture'],
    },
    res_equip_affixes: {
      term: '5-Slot Equipment & Affix Tiers (T5 - T0)',
      summary:
        'Keyed missions drop randomized gear across 5 slots (Weapon 1, Weapon 2, Wings, Booster, System Core). Affix count is shown as "Item Name (N)".',
      details: [
        'Starter Gear: You begin with Weapon 1 (Saber) and Weapon 2 (Rifle) only. Wings, Booster, and System Core start empty until dropped.',
        'Affix Count: 1-6 affixes per item; even Rank I drops typically roll 2-3 (6-affix items are ultra-rare across all Ranks). Higher Ranks strongly bias toward higher Tiers (T1) and more affixes.',
        'Affix Tiers (T5-T1 + Exceptional T0): T5-T1 max rolls are anchored to Skill Tree notable values, with even T5 starting around ~30% of max. Starting at Rank XIV (14), drops have a low chance to roll supreme "T0" affixes (1.5x T1 maximum).',
        'T0 & Patch Rules: T0 affixes keep T0 status when modified by Reroll Patches or Tune Patches. However, Upgrade Patches and Augment Patches can never produce T0 (Rank XIV+ drop-only).',
        'Frame Implicit Stats: Wings (Movement Speed + Dodge CD Recovery / Invulnerability), Booster (Max Energy + Energy Recovery), and System Core (Max Life + Life Regeneration/s) carry built-in implicits that scale automatically with equipment Rank (I-XVI).',
        'Auto MOD Transfer: Equipping a new weapon with an empty MOD grid automatically transfers socketed MODs from your previous weapon (manual transfer is also available). "All Equipment" in the Garage lets you search and manage every slot at once, including Dual Auto Guns.',
        'Weapon-Local Affixes: Weapon 1 and Weapon 2 exclusively roll local "Base Attack Power" (T1 max +160% / T0 max +240%) and "Base Attack Speed" (T1 max +25% / T0 max +38%). Check the Affix Reference (affixes.html) for full slot eligibility.',
      ],
      tags: ['Equipment', 'Affixes', 'Tiers', 'T0', 'Wings', 'Booster', 'System Core', 'Base Attack Power'],
    },
    res_weapon_enhance: {
      term: 'Weapon Enhancement (+15% Compounding / Success Rate / Cap Unlocks)',
      summary:
        'Enhance weapons to +1, +2, and beyond in the Shop\'s "Weapon Enhancement" tab. Each enhancement level increases the weapon\'s Base Attack Power by 15% compounded.',
      details: [
        'Success Rates: +1 is 100%, +2 is 90%, +3 is 80%, +4 is 70%, +5 is 60%. From +6 onward, success rate tapers by ~0.78x per step without ever hitting 0% (failed attempts never destroy the weapon).',
        'Gold Cost: Scales progressively from +1 ($250) to +5 ($6,800), then rises steeply via exponential + quadratic scaling from +6 onward.',
        'Cap Unlocks: Rank I full clear unlocks Enhancement (max +1); further Milestones raise the cap through +2 to +5, and Rank XVI full clear removes the cap entirely.',
      ],
      tags: ['Weapon Enhancement', 'Shop', 'Compounding', 'Cap Unlock'],
    },
    res_milestones: {
      term: 'Milestone Unlocks & Progression (17 Tiers)',
      summary:
        'Clearing all M1-M11 missions in Normal plus each Rank I-XVI (17 Milestone tiers total) progressively unlocks endgame facilities, combat events, enhancement caps, Stargazer points, and Loadout slots.',
      details: [
        'Normal Clear (M1-M11): Unlocks Endgame (Mission Keys), MOD Shop, and Loadout Slot 1.',
        'Rank I Clear: Unlocks Weapon Enhancement (max +1) and the in-mission "Overdrive Beacon" event (max 1).',
        'Rank II, VIII & XIII Clears: Awards +1 Stargazer Point each (3 pts total) for Ascendancy trees.',
        'Rank III Clear: Unlocks the "Patch Terminal" and enables drops of all 5 Patch types in missions.',
        'Rank IV & VI Clears: Unlocks Anomaly Frame Intrusions ("BUG-404" at Rank IV; "ERR-500" added at Rank VI).',
        'Rank V Clear: Unlocks "Irregular MOD" in the Shop (corrupt MODs with Data Shards), +1 Loadout slot, and -20% MOD Shop reroll cost.',
        'Rank VII, IX & XII Clears: Expands event caps (Rank VII: up to 2 Beacons with dual activation; Rank IX: up to 2 Intrusions; Rank XII: up to 3 Intrusions).',
        'Other Unlocks: Weapon Enhancement caps (Rank I: +1 / IV: +2 / VII: +3 / X: +4 / XIII: +5 / XVI: Unlimited), up to 6 Loadout slots, and permanent drop-rate bonuses for Gear, MODs, Patches, High-Tier rolls, 6-affix items, and Keys.',
        'ARCHIVE (Records & Compendium): Browse unlocked classified logs, Examiner transmissions (every line seen is auto-logged), fragments, and blueprints via the New tab or category tabs.',
      ],
      tags: ['Endgame', 'Milestones', 'Unlocks', 'Stargazer', 'Loadout', 'Archive'],
    },
    sys_patch_terminal: {
      term: 'Patches (5 Types) & Patch Terminal',
      summary:
        'Unlocked by clearing Rank III Milestones, the base\'s PATCH TERMINAL lets you spend 5 consumable Patch types found in missions to craft equipment affixes and MOD slots.',
      details: [
        'Reroll Patch: Changes 1 selected affix into a different affix type while preserving its Tier (100% success; preserves T0).',
        'Tune Patch: Re-rolls the numeric value of 1 selected affix while preserving its Tier and type (100% success; preserves T0).',
        'Upgrade Patch: Chance to raise 1 selected affix by 1 Tier up to T1; lower tiers succeed more easily (T5->T4: 65% / T4->T3: 40% / T3->T2: 18% / T2->T1: 5%; cannot upgrade to T0; failure preserves the affix).',
        'Augment Patch: Chance to add 1 new affix to an item up to 6 affixes; fewer existing affixes succeed more easily (0->1: 90% / 1->2: 75% / 2->3: 55% / 3->4: 35% / 4->5: 15% / 5->6: 5%; cannot roll T0).',
        'Expand Patch: Chance to unlock 1 chosen cell in a weapon\'s 3rd MOD row, up to 12 total cells (1st cell: 30% / 2nd: 15% / 3rd: 7% / 4th: 3%).',
      ],
      tags: ['Patch', 'Patch Terminal', 'Crafting', 'Reroll Patch', 'Tune Patch', 'Upgrade Patch', 'Augment Patch', 'Expand Patch'],
    },
    sys_uber_bosses: {
      term: 'UBER Keys & UBER Bosses (Beyond Rank XVI)',
      summary:
        'When a Rank XVI boss mission key (M2 / M3 / M5 / M6 / M8 / M10 / M11) drops, it has a 12% chance to mutate into a consumable "UBER Key". Slotting it skips trash waves and throws you directly against an UBER Boss with bespoke attack patterns.',
      details: [
        'Separate Slot & Auto-Reinsert: Managed separately from standard Mission Keys via the "UBER" toggle beside the key slot (disables standard key mods and bathes the card in shimmering purple). Consumes 1 key on sortie and automatically slots the next matching UBER Key if available.',
        'Unified Endurance & Permanent Buffs: All 7 UBER Bosses (M2/M3/M5/M6/M8/M10/M11) share base Life and mission scaling unified to the final examiner (SHOOTING STAR) at 5x normal Rank XVI durability, plus +15% Damage Reduction Penetration and +20% action speed with relentless chaining.',
        'Signature Debuffs & Ailments: UBER attacks inflict Corrosion (-40-45% DR, -25-35% Guard Rate), Cauterize (-75% Life Recovery), Slow (-50-55% Movement Speed), Energy Leak (-80% Energy Recovery / -70% Life Recovery with Blood Price), and heavy Trauma/Magnetized/Aftershock buildup (Ailment Avoidance and Repair immunity help).',
        'UBER Boss Additions & Logs: M2 Afterimage Cross-Slash & 10 Holo-Turrets / M3 Cross Carpet Bombing & 8-Split Core Missiles / M5 4-Way Converging Thermal Beams & Quad Heat Novas / M6 7-Slash Crescent Iai & 5 Orbiting Summoned Blades / M8 Triple Fan Beams, Synchronized Laser Chains & 8-Way Cross Pulses / M10 High-Voltage Tesla Web, Dual Pulse Gravity Wells & Triple Fan Rifles / M11 20-Way Barrage, 6 Sweeping Thermal Beams, 5-Wave Prisms & Triple Laser Starfall. Encounter/clear transmissions are recorded in ARCHIVE "Uber Records".',
      ],
      tags: ['Endgame', 'UBER', 'UBER Key', 'UBER Boss', 'Corrosion', 'Cauterize', 'Slow', 'Energy Leak'],
    },
    sys_stargazer: {
      term: 'Stargazer (Ascendancy Tree) & 3 Exclusive Starts',
      summary:
        'The Skill Tree\'s 3 starting divisions (Calculation / Drive / Circulation) are mutually exclusive, letting you choose 1 Stargazer Ascendancy tree belonging to your chosen division.',
      details: [
        'Nine Protocols across Three Divisions: Calculation ("ALG::2048 / 4096 / 8192"), Drive ("MK-7102/D / MK-7205/D / MK-7309/D"), and Circulation ("Sigma-3104.C / Omega-3208.C / Phi-3316.C") — 3 per division.',
        'Exclusive Start & Respec: Choosing one starting node locks the other two. You can switch starting divisions for a respec fee if your allocated path connects to another start (or with 0 other nodes allocated); your previous Stargazer is refunded in full.',
        'Selection & Points: Earn Stargazer Points (SG Pt) from Milestones (Rank II, VIII, XIII). Opening the Skill Tree with >= 1 SG Pt opens the selection menu and unfolds your chosen Ascendancy in the center of the tree.',
        'Visual Transformation: Selecting a Stargazer alters your mech\'s combat silhouette and back-mounted armament design to match that protocol.',
      ],
      tags: ['Endgame', 'Stargazer', 'Ascendancy', 'Starting Node', 'Calculation', 'Drive', 'Circulation'],
    },
    res_garage_shop_extra: {
      term: 'Training Dummy (DPS Test), Bulk Sell & MOD Shop',
      summary:
        'Test your build against the Training Dummy in the Garage to measure live Life DPS and Posture DPS. After clearing M11, buy and reroll MODs directly in the Shop.',
      details: [
        'Training Dummy: Displays 5-second rolling DPS, peak DPS, total damage, Posture DPS, and Break count. Toggle dummy attacks ON/OFF to verify Parry and Guard builds.',
        'Bulk Sell & Lock Protection: Both Equipment and MOD screens support multi-select and filtered select-all bulk selling (equipped and locked items are protected). Hovering a weapon displays full stats (Attack Power, DPS, Speed, Reload, Magazine, Range) with direct comparisons to your equipped weapon.',
        'Duplicate MOD Auto-Sell & Rule-Based Item Filter: Configure prioritized KEEP / SELL rules for Equipment, Mission Keys, and MODs under "ITEM FILTER" (by slot, rank, affix count, high-tier count, target affixes, blacklisted key downsides, high-reward keys, MOD family/size, early/mid/endgame presets, JSON import/export, and inventory-wide apply; equipped, locked, slotted keys, and your last key are always safe).',
        'Shop Weapons & MOD Market: Clearing M3 unlocks the Shop (Beam, Missile, and Pulse at $500 each). Clearing M11 unlocks 6 random-shape MODs at $1,000 each (auto-rerolls on leaving base; manual Gold rerolls increase cost by +30% each time).',
      ],
      tags: ['Training Dummy', 'DPS', 'Bulk Sell', 'MOD Shop', 'Item Filter', 'Reroll'],
    },
    res_missions: {
      term: 'Mission Types & Farming Specialties (M1 - M11)',
      summary:
        'Each of the 11 missions specializes in a distinct reward focus (EXP / MODs / Gold / Keys / Equipment). Pick your farming target based on what you need.',
      details: [
        '[M1 Extermination: EXP Focus] Rank 0 caps at 6 concurrent enemies; Rank I+ unleashes uncapped swarms. Huge kill counts + clear EXP bonus make it ideal for leveling (individual Gold/MOD/Gear/Patch drop rates are scaled down to balance swarm volume).',
        '[M4 Destruction: MOD Focus] Destroy 5 target structures to clear. Each destroyed target guarantees at least 1 MOD drop.',
        '[M7 Survival: Gold Focus] Survive 30 seconds of omnidirectional barrages and squads. Awards heavy Gold every 5s plus a huge clear payout (1.5x for no-damage clear; no equipment drops).',
        '[M9 Capture: Mission Key Focus] Hold inside 2 circular capture zones for 10s each. In keyed sorties, every completed capture guarantees at least 1 Mission Key drop.',
        '[M2, M3, M5, M6, M8, M10 Boss Hunts: Equipment Focus] Keyed sorties guarantee 2+ equipment drops with a +8% high-tier roll bonus.',
        '[M11 Final Boss "SHOOTING STAR": Premier Equipment Focus] Direct showdown against the final boss. Keyed sorties guarantee 3+ equipment drops with the maximum +15% high-tier roll bonus.',
        'Enemy Roster & Collisions: Rank 0 M1-M3 spawn shooter and saber units only; missile units appear from M4 onward (and in all Rank I+ missions). Enemy body contact deals no damage and causes physical knockback.',
        'Mission Scaling & Unlocks: From M1 (1.00x) to M11, enemy Life (up to 4.80x), Attack (2.80x), Posture (2.60x), and Rewards (3.80x) step up and multiply with Mission Keys. Clearing M1 unlocks Skill Tree & M2; M2 unlocks Garage/MOD & M3; M3 unlocks Shop & M4.',
      ],
      tags: ['Extermination', 'Destruction', 'Survival', 'Capture', 'EXP', 'MODs', 'Gold', 'Keys', 'Equipment', 'SHOOTING STAR'],
    },
    res_random_events: {
      term: 'In-Mission Random Events (Overdrive Beacon & Anomaly Intrusion)',
      summary:
        'High-risk, high-reward events that occur mid-mission at Rank I+. Milestone clears unlock new event types and increase the maximum number of events per sortie.',
      details: [
        'Unlock Progression: Rank I unlocks Overdrive Beacon (max 1) -> Rank IV unlocks BUG-404 (max 1) -> Rank VI adds ERR-500 -> Rank VII increases Beacons to max 2 (dual activation) -> Rank IX increases Intrusions to max 2 -> Rank XII increases Intrusions to max 3.',
        'Overdrive Beacon (Optional, High Return): Stand inside the beacon zone for 0.8s to activate. Enrages all enemies for the rest of the mission (higher HP, attack, Posture, and speed), while boosting Gear drops 4x (+30% high-tier), Patch drops 5x, and Key drops 3.6x (higher-rank promotion rate stays normal; a 2nd Beacon stacks further).',
        'Anomaly Frame Intrusion (20s Time Limit): An elite intruder enters with a distinct high-frequency digital alert. Defeating it within 20 seconds awards guaranteed Patches (3-12 by reward rate), heavy Gold, and multiple high-tier Gear drops (6-15 items, +18% high-tier); retreats after 20s.',
        'GLITCH // BUG-404: Kiting frame that maintains distance while firing an 8-round fan shotgun spread (can be Parried and reflected).',
        'FATAL // ERR-500: Charges up a massive 225px-radius EM pulse before instantly warping to another coordinate (counter with Parry, Dodge, or spacing).',
      ],
      tags: ['Endgame', 'Overdrive Beacon', 'Random Event', 'Intrusion', 'BUG-404', 'ERR-500', 'Anomaly Frame', 'Milestones'],
    },
    sys_unique_equipment: {
      term: 'Unique Equipment (8 Slots x 3 = 24 Total / Fixed Unique Mods + Craftable Slots)',
      summary:
        'Golden-framed special gear guaranteed (1+ random drop) on defeating any UBER Boss. Each Unique has 1-2 locked signature modifiers (cannot be rerolled) plus 4-5 open affix slots (up to 6 total) fully craftable at the Patch Terminal.',
      details: [
        'Acquisition & Presentation: Defeating any UBER Boss guarantees at least 1 drop from the pool of 24 Uniques (permanently protected from Item Filter auto-sell). Drops with a sky-piercing golden beam and fanfare, automatically logging into the ARCHIVE "Unique Compendium".',
        'Golden Visuals: Equipping a Unique transforms the corresponding mech visual effect/part (Saber slash & blade, Rifle shots, Missiles, Pulse waves, Thermal Beam, Wings, Thruster plumes, or System Core glow) into gold.',
        'Patch Terminal & Exclusivity Rules: Signature Unique modifiers display a lock icon and are exempt from Reroll, Tune, and Upgrade Patches. If a signature mod alters Base Attack Power, Base Attack Speed, Magazine Size, or Crit Multiplier, matching standard affixes are excluded from rolling on that item. All remaining 4-5 slots can be crafted freely.',
        'Sabers (3): "Type-0: Solar Plumb" (-90% Attack Speed / +400-600% Base Attack Power; built for Charge Nova), "Kafka\'s Tea Tin" (-40-60% Melee Energy Cost / -90% Base Attack Power; built for Full Data Dump), "Zephalx" (Can be equipped in the Auto Gun slot; Melee Attacks strike strictly twice with Weapon 1 + 2nd Saber; incompatible with Heat Weapons).',
        'Rifles (3): "Cadence Trigger" (+1 Trigger Happy stack gained), "March Hare\'s Shoelaces" (40-60% less Mental Scar Self Damage), "Qualibel" (5-8% more Damage per screen-edge bounce & 40-60% more Projectile Speed).',
        'Missiles (3): "Aftershock Law 04" (0.3-0.5s reduced Aftershock cooldown), "Sunset Mailbox" (+2 Maximum Mirages), "Vulnera" (20-30% chance not to consume ammo).',
        'Pulses (3): "Single-Shot Supercritical" (+400-600% Base Attack Power / Magazine Size fixed to 1), "Glass Goldfish Bowl" (+200-400% Crit Chance / Crit Multiplier fixed at 100%), "Megidron" (200% more Damage with this weapon when 1 ammo remains).',
        'Beams (3): "Hemothermal Reflux Core" (Recover Life equal to 3% of your highest active Thermal DPS), "Soda Water of Oblivion" (100-150% Thermal Damage Acceleration with this weapon / 500% increased Energy Cost), "Sulforia" (Gain an Incinerator stack on Thermal Critical Strike).',
        'Wings (3): "Wings of Void Foresight" (Dodging always counts as Dodging an Enemy Attack), "White Umbrella of May" (Dodging an Enemy Attack emits a 300px base-radius wave that inflicts Break), "Aegis Veil" (U-turning deploys a short-arc Parry barrier for 2s; 3s cooldown).',
        'Boosters (3): "Immovable Core: Infinite Circulation" (Cannot Dodge / Regenerate 80-100% of Max Energy per second), "Flutter of the Pencil Sharpener" (80-100% more Movement Speed), "Baldrga" (50% less Movement Speed / +500-700 Maximum Life).',
        'System Cores (3): "Tripolar Resonance Core" (+2 to Maximum of all Charges), "Memory of Cold Soup" (Unaffected by Ailments / You are always considered Traumatized and Magnetized), "Omnigris" (25-40% more MOD Effect).',
      ],
      tags: [
        'Unique', 'Unique Equipment', 'Golden', 'UBER', 'Patch', 'Crafting', 'Compendium',
        'Type-0: Solar Plumb', 'Kafka\'s Tea Tin', 'Zephalx',
        'Cadence Trigger', 'March Hare\'s Shoelaces', 'Qualibel',
        'Aftershock Law 04', 'Sunset Mailbox', 'Vulnera',
        'Single-Shot Supercritical', 'Glass Goldfish Bowl', 'Megidron',
        'Hemothermal Reflux Core', 'Soda Water of Oblivion', 'Sulforia',
        'Wings of Void Foresight', 'White Umbrella of May', 'Aegis Veil',
        'Immovable Core: Infinite Circulation', 'Flutter of the Pencil Sharpener', 'Baldrga',
        'Tripolar Resonance Core', 'Memory of Cold Soup', 'Omnigris',
      ],
    },
    sys_endless_mode: {
      term: 'M12 Endless Proving (Keyless Endless Mode)',
      summary:
        'Keyless endless boss gauntlet unlocked by clearing all Rank XVI Milestones. Fight without end until your Life reaches 0, earning scaled rewards based on waves cleared.',
      details: [
        'Unlock & Entry: Unlocked by clearing all 11 missions at Rank XVI. Requires no Mission Key and can be entered freely (automatically tracks highest cleared wave and boss kills).',
        'Wave Rules: Begins with 1 random Rank XVI-tier boss. Every 15 seconds — or immediately when all active bosses are defeated — the next wave spawns.',
        'Scaling Milestones: Waves 1-19 spawn 1 standard boss; Waves 20-39 spawn 2 standard bosses simultaneously, reaching UBER-boss-equivalent Life by Wave 39.',
        'Wave 40 & 60 UBER Phases: At Wave 40, wave scaling resets and base UBER Bosses begin spawning 1 at a time (scaling gently per wave); from Wave 60 onward, 2 UBER Bosses spawn simultaneously.',
        'Payouts (Major Boost at Wave 40+): Rewards Gold, EXP, Rank XVI Gear, Patches, MODs, and Mission/UBER Keys based on waves cleared and bosses slain. Waves 1-39 give modest payouts, while entering the UBER Phase at Wave 40+ (and every 20 waves thereafter) sharply boosts reward volume, drop slots, and UBER Key rates. (Note: Unique Equipment does not drop in Endless — only from UBER Bosses fought via UBER Keys.)',
      ],
      tags: ['Endgame', 'M12', 'Endless', 'Endless Proving', 'Waves', 'UBER', 'Rewards'],
    },
  },
});

NS.i18n.registerLocale('en', 'termTooltips', {
  // 1. Calculation & Modifier Rules
  inc_dec: {
    title: 'Increased / Reduced',
    patterns: ['increased', 'reduced', 'increase', 'reduce'],
    desc: 'Additive with other modifiers of the same type.',
  },
  more_less: {
    title: 'More / Less',
    patterns: ['more', 'less'],
    desc: 'Multiplicative and independent of all other modifiers.',
  },
  base_attack: {
    title: 'Base Attack Power',
    patterns: ['Base Attack Power', 'Base Attack Damage', 'Base Damage'],
    desc: 'A local modifier applied directly to that specific equipped weapon\'s base attack power.',
  },
  base_attack_speed: {
    title: 'Base Attack Speed',
    patterns: ['Base Attack Speed'],
    desc: 'A local modifier applied directly to that specific equipped weapon\'s base attack speed.',
  },

  // 2. Weapons & Attack Categories
  melee_attack: {
    title: 'Melee Attack',
    patterns: ['Melee Attacks', 'Melee Attack', 'Melee'],
    desc: 'Attacks performed with a Saber (including Thrown Saber, Light Wave, Tornado, and Charge Nova).',
  },
  saber: {
    title: 'Saber',
    patterns: ['Sabers', 'Saber'],
    desc: 'A melee weapon that delivers fan-shaped Physical Damage slashes.',
  },
  light_wave: {
    title: 'Light Wave',
    patterns: ['Light Waves', 'Light Wave'],
    desc: 'An energy wave launched by a Saber slash that deals 50% less damage.',
  },
  melee_arc: {
    title: 'Melee Attack Arc',
    patterns: ['Melee Attack Arc', 'Melee Sweep Angle', 'Melee Arc'],
    desc: 'The sweep angle covered by a Saber swing.',
  },
  gun: {
    title: 'Auto Gun',
    patterns: ['Auto Guns', 'Auto Gun'],
    desc: 'Automatic secondary weapons equipped in the Weapon 2 slot: Rifle, Missile, and Pulse.',
  },
  heat_weapon: {
    title: 'Heat Weapon',
    patterns: ['Heat Weapons', 'Heat Weapon'],
    desc: 'Weapons that drain Energy while holding Attack to project a Heat Area. Includes the Beam.',
  },
  rifle: {
    title: 'Rifle',
    patterns: ['Rifles', 'Rifle'],
    desc: 'An Auto Gun that rapidly fires straight-line Physical Damage projectiles.',
  },
  missile: {
    title: 'Missile',
    patterns: ['Missiles', 'Missile'],
    desc: 'An Auto Gun that launches homing Explosive Damage ordnance.',
  },
  pulse: {
    title: 'Pulse',
    patterns: ['Pulses', 'Pulse'],
    desc: 'An Auto Gun that emits an Electromagnetic (EM) shockwave around your mech.',
  },
  bullet: {
    title: 'Bullet / Projectile',
    patterns: ['Projectiles', 'Projectile', 'Bullets', 'Bullet'],
    desc: 'Ordnance fired from Rifles or Missiles.',
  },
  magazine_size: {
    title: 'Magazine Size',
    patterns: ['Maximum Magazine Size', 'Max Magazine Size', 'Magazine Size', 'Max Magazine'],
    desc: 'The maximum number of rounds that can be loaded into an Auto Gun.',
  },
  base_radius: {
    title: 'Base Radius',
    patterns: ['Base Radius'],
    desc: 'The baseline size of an area effect, scaled by Attack Area modifiers.',
  },
  hit_damage: {
    title: 'Hit / Hit Damage',
    patterns: ['Hit Damage', 'Hits', 'Hit'],
    desc: 'Direct, instantaneous damage dealt at the moment of impact or slash.',
  },
  dot_damage: {
    title: 'Damage over Time (DoT)',
    patterns: ['Damage over Time', 'DoT'],
    desc: 'Continuous damage dealt over time, such as from a Heat Area. Does not count as a Hit.',
  },
  self_damage: {
    title: 'Self Damage',
    patterns: ['Self-Damage', 'Self Damage'],
    desc: 'Damage inflicted upon yourself by your own skill effects. Processed as a Physical Hit.',
  },
  heat_area: {
    title: 'Heat Area',
    patterns: ['Heat Areas', 'Heat Area'],
    desc: 'A zone dealing continuous Thermal Damage per second to enemies inside. Overlapping areas apply only the highest DPS.',
  },
  heat_accel: {
    title: 'Thermal Damage Acceleration',
    patterns: ['Thermal Damage Acceleration', 'Thermal Acceleration', 'Acceleration', 'Accelerate'],
    desc: 'Causes Thermal Damage to deal its full damage over a shorter duration (higher DPS).',
  },

  // 3. Damage Types
  physical_damage: {
    title: 'Physical Damage',
    patterns: ['Physical Damage'],
    desc: 'Standard damage type of Sabers and Rifles. Hits have a 5% base chance to build up Trauma.',
  },
  explosive_damage: {
    title: 'Explosive Damage',
    patterns: ['Explosive Damage'],
    desc: 'Damage type of Missiles and blasts. Hits have a 5% base chance to build up Aftershock.',
  },
  em_damage: {
    title: 'Electromagnetic (EM) Damage',
    patterns: ['Electromagnetic Damage', 'EM Damage'],
    desc: 'Damage type of Pulses. Hits have a 5% base chance to build up Magnetized.',
  },
  thermal_damage: {
    title: 'Thermal Damage',
    patterns: ['Thermal Damage'],
    desc: 'Damage type of Beams and Heat Areas. Dealt continuously per second as Damage over Time.',
  },

  // 4. Ailments, Debuffs & Defense Piercing
  ailment_threshold: {
    title: 'Ailment Threshold',
    patterns: ['Ailment Threshold'],
    desc: 'The buildup amount required to trigger an Ailment. Base value is 20% of the target\'s Maximum Life.',
  },
  ailment_buildup: {
    title: 'Ailment Buildup Efficiency',
    patterns: ['Ailment Buildup Efficiency', 'Buildup Efficiency'],
    desc: 'Multiplier governing how efficiently damage dealt converts into Ailment buildup.',
  },
  ailment_avoid: {
    title: 'Ailment Avoidance',
    patterns: ['Ailment Avoidance', 'Chance to Avoid Ailments'],
    desc: 'Defensive stat granting a chance to negate incoming Ailment buildup from enemies.',
  },
  ailment: {
    title: 'Ailment',
    patterns: ['Ailment Buildup', 'Ailments', 'Ailment'],
    desc: 'Status effects triggered by filling a target\'s Ailment Threshold with matching damage: Trauma, Magnetized, and Aftershock.',
  },
  trauma: {
    title: 'Trauma',
    patterns: ['Traumatized', 'Trauma'],
    desc: 'Built up by Physical Damage. Causes the target to take 50% more Damage to Life for 4 seconds.',
  },
  magnet: {
    title: 'Magnetized',
    patterns: ['Magnetized', 'Magnetize'],
    desc: 'Built up by EM Damage. Causes the target to take 50% more Posture Damage for 4 seconds.',
  },
  aftershock: {
    title: 'Aftershock',
    patterns: ['Aftershocks', 'Aftershock'],
    desc: 'Built up by Explosive Damage. Triggers a special explosion dealing 5% of the target\'s Maximum Life to the target and nearby enemies.',
  },
  meltdown: {
    title: 'Meltdown',
    patterns: ['Meltdown'],
    desc: 'A 4-second debuff applied while dealing Thermal Damage that causes the target to take more damage.',
  },
  corrosion: {
    title: 'Corrosion',
    patterns: ['Corrosion', 'Corroded', 'Corrode'],
    desc: 'A 4-second debuff applied on Hit that divisively reduces the target\'s positive Damage Reduction by its value.',
  },
  dr_penetration: {
    title: 'Damage Reduction Penetration',
    patterns: ['Damage Reduction Penetration', 'Penetrates', 'Penetration'],
    desc: 'Subtracts its percentage directly from the target\'s Damage Reduction when calculating damage (can go negative).',
  },
  fissure: {
    title: 'Fissure',
    patterns: ['Fissures', 'Fissure'],
    desc: 'Applied on Hit for 3s (max 20 stacks, individual timers). Each stack causes the target to take 2% more Posture Damage.',
  },

  // 5. Combat Actions, Defense & Critical Strikes
  posture: {
    title: 'Posture / Posture Damage',
    patterns: ['Posture Damage', 'Posture Gauge', 'Posture'],
    desc: 'Depletes an enemy\'s yellow stability gauge. Reducing it to 0 inflicts Break.',
  },
  break: {
    title: 'Break / Break Multiplier',
    patterns: ['Break Multiplier', 'Damage vs Broken', 'Broken', 'Break'],
    desc: 'A staggered state when Posture reaches 0, amplifying all incoming damage by your Break Multiplier.',
  },
  parry: {
    title: 'Parry',
    patterns: ['Parrying', 'Parries', 'Parried', 'Parry'],
    desc: 'Blocking an attack during the brief startup window of your shield. Negates all damage, reflects projectiles, and deals heavy Posture Damage.',
  },
  guard: {
    title: 'Guard / Guard Rate',
    patterns: ['Guard Rate', 'Guarding', 'Guard'],
    desc: 'Holding Right-Click to block frontal attacks, reducing damage by your Guard Rate (50% base, 75% cap) at the cost of Energy.',
  },
  shield_diameter: {
    title: 'Shield Diameter',
    patterns: ['Shield Diameter'],
    desc: 'Modifies the physical diameter of your deployed shield.',
  },
  shield_arc: {
    title: 'Shield Angle',
    patterns: ['Shield Angle', 'Shield Arc'],
    desc: 'The angular arc covered by your deployed shield.',
  },
  damage_reduction: {
    title: 'Damage Reduction',
    patterns: ['Damage Reduction'],
    desc: 'Defensive stat that mitigates incoming damage by a percentage (additive, 75% default cap).',
  },
  dodge_invuln: {
    title: 'Dodge Invulnerability',
    patterns: ['Dodge Invulnerability Duration', 'Dodge Invulnerability', 'Invulnerability Duration'],
    desc: 'The brief invulnerable window at the start of a Dodge during which you phase through all attacks.',
  },
  dodge_cd_eff: {
    title: 'Dodge Cooldown Recovery Rate',
    patterns: ['Dodge Cooldown Recovery Rate', 'Dodge Cooldown Efficiency', 'Cooldown Recovery Rate'],
    desc: 'Determines how quickly your Dodge becomes ready to use again.',
  },
  evade_attack: {
    title: 'Dodge an Enemy Attack',
    patterns: ['Dodging an Enemy Attack', 'Dodge an Enemy Attack', 'Evading an Enemy Attack', 'Evade an Enemy Attack'],
    desc: 'Condition met when an enemy attack hitbox overlaps you during Dodge Invulnerability without dealing damage.',
  },
  repair: {
    title: 'Repair',
    patterns: ['Repair'],
    desc: 'Emergency Life recovery action usable up to 3 times per mission.',
  },
  life_leech: {
    title: 'Life Leech',
    patterns: ['Leeched as Life', 'Life Leech', 'Leech'],
    desc: 'Restores your Life equal to a percentage of damage dealt.',
  },
  auto_regen: {
    title: 'Regeneration',
    patterns: ['Life Regeneration', 'Energy Regeneration', 'Regeneration', 'Regenerate'],
    desc: 'Continuously restores Life or Energy over time.',
  },
  reload_speed: {
    title: 'Reload Speed',
    patterns: ['Reload Speed'],
    desc: 'Controls how quickly an Auto Gun completes a reload.',
  },
  instant_reload: {
    title: 'Instant Reload',
    patterns: ['Instantly Reloads', 'Instantly Reload', 'Instant Reload', 'Reload Instantly'],
    desc: 'Immediately refills an Auto Gun\'s magazine without waiting for a reload.',
  },
  channeling: {
    title: 'Channeling',
    patterns: ['Channeling', 'Channeled'],
    desc: 'State of holding down the Melee Attack button to build up power continuously.',
  },
  nearby: {
    title: 'Nearby',
    patterns: ['Nearby'],
    desc: 'Within a 200px radius of your mech.',
  },
  crit_chance: {
    title: 'Critical Strike Chance',
    patterns: ['Base Critical Strike Chance', 'Critical Strike Chance', 'Base Crit Chance', 'Crit Chance'],
    desc: 'Modifies the chance for a Hit to land as a Critical Strike based on the weapon\'s Base Crit Chance.',
  },
  crit_mult: {
    title: 'Critical Strike Multiplier',
    patterns: ['Critical Strike Multiplier', 'Crit Multiplier'],
    desc: 'The damage multiplier applied when a Critical Strike occurs (150% base).',
  },
  critical: {
    title: 'Critical Strike',
    patterns: ['Critical Strikes', 'Critical Strike', 'Critically', 'Critical'],
    desc: 'A Hit that lands critically deals amplified damage based on your Critical Strike Multiplier.',
  },

  // 6. Core Attributes (3 Stats)
  attr_calc: {
    title: 'Calculation',
    patterns: ['Calculation'],
    desc: 'Per 5: 1% increased Dodge Cooldown Recovery Rate. Per 10: 1% increased Attack Speed for all weapons.',
  },
  attr_drive: {
    title: 'Drive',
    patterns: ['Drive'],
    desc: 'Per 5: +5 to Maximum Energy. Per 10: 1% increased Energy Recovery Rate.',
  },
  attr_circ: {
    title: 'Circulation',
    patterns: ['Circulation'],
    desc: 'Per 5: +5 to Maximum Life. Per 10: 1% increased Posture Damage.',
  },

  // 7. Charges, Unique Buffs & Summons
  master_charge: {
    title: 'Master Charge',
    patterns: ['Master Charges', 'Master Charge'],
    desc: 'Grants 5% more Posture Damage and 5% more Break Multiplier per charge (max 3). All charges are lost on taking enemy Hit Damage.',
  },
  champion_charge: {
    title: 'Champion Charge',
    patterns: ['Champion Charges', 'Champion Charge'],
    desc: 'Grants 5% more Attack Speed and 5% more Attack Area per charge (max 3). All charges expire if none are gained for 5 seconds.',
  },
  iron_charge: {
    title: 'Iron Charge',
    patterns: ['Iron Charges', 'Iron Charge'],
    desc: 'Grants 5% more Life Recovery and +2% Damage Reduction per charge (max 3). All charges are lost if Life drops below 40%.',
  },
  charge: {
    title: 'Charge',
    patterns: ['Charges', 'Charge'],
    caseSensitive: true,
    desc: 'Stackable combat buffs that grant distinct bonuses depending on their type.',
  },
  trigger_happy: {
    title: 'Trigger Happy',
    patterns: ['Trigger Happy'],
    desc: 'Gains 1 stack for 4s whenever an Auto Gun fires (individual timers). Each stack grants 1% more Auto Gun Attack Speed and Reload Speed.',
  },
  gale: {
    title: 'Gale',
    patterns: ['Gale'],
    desc: '4-second buff gained on Dodging an Enemy Attack, granting 50% more Movement Speed, Attack Speed, and Reload Speed.',
  },
  mental_scar: {
    title: 'Mental Scar',
    patterns: ['Mental Scars', 'Mental Scar'],
    desc: 'Gains 1 stack on Hit; each stack grants 4% more All Damage. All stacks are lost if Life drops below 40%.',
  },
  incinerator: {
    title: 'Incinerator',
    patterns: ['Incinerator'],
    desc: 'Stacking buff that dramatically increases both Thermal Damage and Energy Cost.',
  },
  overload: {
    title: 'Overload',
    patterns: ['Overload'],
    desc: 'Grants 20% more All Damage and 20% more Posture Damage.',
  },
  adrenaline: {
    title: 'Adrenaline',
    patterns: ['Adrenaline'],
    desc: 'Grants 15% more All Damage.',
  },
  avenger: {
    title: 'Avenger',
    patterns: ['Avenger'],
    desc: 'Grants 30% more Critical Strike Chance.',
  },
  mirage: {
    title: 'Mirage',
    patterns: ['Mirages', 'Mirage'],
    desc: 'An autonomous clone sharing your stats that attacks nearby enemies for 60% less damage.',
  },
  tornado: {
    title: 'Tornado',
    patterns: ['Tornadoes', 'Tornado'],
    desc: 'Remains in place and deals rapid Melee Damage over short intervals.',
  },
  shadow: {
    title: 'Shadow',
    patterns: ['Shadows', 'Shadow'],
    desc: 'An apparition that appears behind an enemy during Melee Attacks and strikes simultaneously with you.',
  },
});
})(window.DanmakuProto = window.DanmakuProto || {});
