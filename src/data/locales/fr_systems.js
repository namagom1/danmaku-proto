// ============================================================
// French Locale Pack — Game Systems (UNDELIVERED 2232)
// Registers under DanmakuProto.i18n.registerLocale('fr', 'systems', ...)
// ============================================================
(function (NS) {
'use strict';

if (!NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

// Shared formatters for frame implicits & unique mod fallback lookup
const IMPLICIT_FMTS = {
  moveSpeed: (v) => `Vitesse de Déplacement augmentée de ${v}%`,
  dodgeCooldownEff: (v) => `Vitesse de récupération du temps de recharge d'Esquive augmentée de ${v}%`,
  dodgeInvuln: (v) => `Durée d'invulnérabilité d'Esquive augmentée de ${v}%`,
  maxEnergy: (v) => `Énergie maximale augmentée de ${v}%`,
  energyRegen: (v) => `Récupération d'Énergie augmentée de ${v}%`,
  maxHp: (v) => `Vie maximale augmentée de ${v}%`,
  lifeRegenPctPerSec: (v) => `Régénère ${v}% de la Vie maximale par seconde`,
};

function formatFrameImplicit(defaultId, v) {
  if (v && typeof v === 'object' && v.id) {
    const fn = IMPLICIT_FMTS[v.id];
    if (fn) return fn(v.value);
    return `${v.id} : ${v.value}`;
  }
  const fn = IMPLICIT_FMTS[defaultId];
  return fn ? fn(v) : String(v);
}

NS.i18n.registerLocale('fr', 'systems', {
  // ----------------------------------------------------------
  // Skill Tree Themes (SKILL_THEMES)
  // ----------------------------------------------------------
  themes: {
    gun_dodge: 'Arme Automatique / Esquive',
    melee_parry: 'Attaque de Mêlée / Parade',
    dot_sustain: 'Dégâts sur la durée / Survie / Récupération',
    boundary_12: 'Axe Frontière 12 heures',
    boundary_4: 'Axe Frontière 4 heures',
    boundary_8: 'Axe Frontière 8 heures',
  },

  // ----------------------------------------------------------
  // Damage Types (DAMAGE_TYPES)
  // ----------------------------------------------------------
  damageTypes: {
    physical: 'Physique',
    explosive: 'Explosif',
    em: 'Électromagnétique',
    thermal: 'Thermique',
  },

  // ----------------------------------------------------------
  // Core Attributes (ATTRIBUTE_DEFS)
  // ----------------------------------------------------------
  attributes: {
    calc: {
      label: 'Calcul',
      desc: "Vitesse de récupération du temps de recharge d'Esquive augmentée de 1% tous les 5 pts / Vitesse de toutes les attaques augmentée de 1% tous les 10 pts",
    },
    drive: {
      label: 'Propulsion',
      desc: "+5 Énergie maximale tous les 5 pts / Récupération d'Énergie augmentée de 1% tous les 10 pts",
    },
    circ: {
      label: 'Circulation',
      desc: '+5 Vie maximale tous les 5 pts / Dégâts de Posture augmentés de 1% tous les 10 pts',
    },
  },

  // ----------------------------------------------------------
  // Equipment Slots (EQUIP_SLOTS + main/sub)
  // ----------------------------------------------------------
  slots: {
    weapon1: 'Arme 1',
    weapon2: 'Arme 2',
    wing: 'Ailes',
    booster: 'Propulseur',
    core: 'Cœur Système',
    main: 'Arme Principale',
    sub: 'Arme Automatique',
  },

  slotShort: {
    weapon1: 'Arme 1 (Principale)',
    weapon2: 'Arme 2 (Arme Automatique)',
    wing: 'Ailes',
    booster: 'Propulseur',
    core: 'Cœur Système',
  },

  // ----------------------------------------------------------
  // Main & Auto Gun Weapons (MAIN_WEAPON_CATALOG + EQUIPMENT_CATALOG)
  // ----------------------------------------------------------
  weapons: {
    saber: {
      name: 'Sabre (SABER)',
      shortName: 'Sabre',
      categoryLabel: 'Attaque de Mêlée (Principale)',
      damageTypeLabel: 'Dégâts Physiques',
      desc: "[Attaque de Mêlée / Emplacement Principal] Déclenche une large entaille frontale en arc. Inflige des Dégâts Physiques. Inflige de lourds dégâts aux ennemis en Rupture.",
      flavor: "« Si la lame s'ébrèche, change-la. Ce qui compte, ce sont les jambes qui poursuivent l'élan. » (Div. Propulsion, Mémo de prototype / il y a 4 813 550 jours)",
    },
    beam: {
      name: 'Rayon (BEAM)',
      shortName: 'Rayon',
      categoryLabel: 'Arme Thermique (Emplacement Principal)',
      damageTypeLabel: 'Dégâts Thermiques',
      desc: "[Arme Thermique / Emplacement Principal] Maintenez l'attaque pour consommer de l'Énergie en continu et projeter un rayon de Zone Thermique vers le curseur ou la cible verrouillée. Les ennemis à l'intérieur subissent des Dégâts Thermiques par seconde, qui décroissent rapidement dès qu'ils en sortent.",
      flavor: "« Une fois la visée alignée, l'épaisseur du blindage n'a plus aucune importance. » (Div. Circulation, Équipe Thermodynamique / il y a 4 813 210 jours)",
    },
    rifle: {
      name: 'Fusil (RIFLE)',
      shortName: 'Fusil',
      categoryLabel: 'Arme Automatique',
      damageTypeLabel: 'Dégâts Physiques',
      desc: "[Départ / Arme Automatique / Tir Auto] Tire automatiquement sur l'ennemi le plus proche, indépendamment du verrouillage ou du curseur. Inflige des Dégâts Physiques.",
      flavor: "« Les plus vieilles et plus fiables munitions cinétiques. Elles ne te trahiront pas, jusqu'à la toute dernière cartouche. » (Chef mécanicien Tanimoto / il y a 4 812 774 jours)",
    },
    missile_pod: {
      name: 'Missile (MISSILE)',
      shortName: 'Missile',
      categoryLabel: 'Arme Automatique',
      damageTypeLabel: 'Dégâts Explosifs',
      desc: "[Arme Automatique / Tir Auto] Verrouille automatiquement tout le chargeur sur les ennemis à portée et tire une salve (concentre tous les missiles sur un seul ennemi s'il est isolé). Inflige des Dégâts Explosifs.",
      flavor: "« J'ai réglé la puce de guidage à la main. Prends-en bien soin. » (Mécanicien junior Morita / il y a 4 813 041 jours)",
    },
    pulse_emitter: {
      name: 'Impulsion (PULSE)',
      shortName: 'Impulsion',
      categoryLabel: 'Arme Automatique',
      damageTypeLabel: 'Dégâts Électromagnétiques',
      desc: "[Arme Automatique / Tir Auto] Libère automatiquement une onde de choc circulaire autour de votre unité lorsque des ennemis entrent à portée. Inflige des Dégâts Électromagnétiques.",
      flavor: "« Tire à bout portant et ta vision devient toute bleue. Pourtant, c'était la seule chose capable de faire taire ce vieux blindé. » (il y a 3 910 204 jours)",
    },
  },

  // ----------------------------------------------------------
  // Frame Equipment (FRAME_EQUIPMENT_CATALOG + FRAME_IMPLICIT_DEFS)
  // ----------------------------------------------------------
  frames: {
    wing_std: {
      name: "Châssis d'Ailes",
      shortName: 'Ailes',
      slotLabel: 'Ailes',
      categoryLabel: 'Ailes (Châssis)',
      desc: "Unité d'ailes standard régissant le contrôle d'attitude et l'équilibre aérodynamique. Améliore la mobilité et les performances de combat via les affixes d'équipement.",
      flavor: "« Un châssis aérodynamique standard usiné pour fendre l'espace aérien des zones d'essai sans pilote. »",
      implicitLabel: "Vitesse de Déplacement / Récupération de recharge d'Esquive",
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeCooldownEff: IMPLICIT_FMTS.dodgeCooldownEff,
      },
    },
    wing_aero: {
      name: 'Ailes Aéro-Lames',
      shortName: 'Ailes Aéro',
      slotLabel: 'Ailes',
      categoryLabel: 'Ailes (Châssis)',
      desc: "Ailes en flèche conçues pour le combat à haute mobilité. Renferment divers bonus de statistiques de compétence.",
      flavor: "« Aucun vent ne souffle dans une installation orbitale, pourtant ce bord en flèche prouve que quelqu'un se souvenait encore du ciel. » (il y a 4 812 600 jours)",
      implicitLabel: "Vitesse de Déplacement / Invulnérabilité d'Esquive",
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeInvuln: IMPLICIT_FMTS.dodgeInvuln,
      },
    },
    booster_std: {
      name: 'Propulseur à Poussée',
      shortName: 'Propulseur',
      slotLabel: 'Propulseur',
      categoryLabel: 'Propulseur (Châssis)',
      desc: "Unité de propulsion à haut rendement. Renferme divers bonus pour l'Esquive, la circulation d'Énergie et la Vitesse d'Attaque.",
      flavor: "« Le voyant de surchauffe ? Trop aveuglant, j'ai mis du ruban adhésif dessus. » (Chef mécanicien Tanimoto / il y a 4 812 415 jours)",
      implicitLabel: "Énergie maximale / Récupération d'Énergie",
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    booster_ion: {
      name: 'Unité de Propulsion Ionique',
      shortName: 'Propulseur Ionique',
      slotLabel: 'Propulseur',
      categoryLabel: 'Propulseur (Châssis)',
      desc: "Propulseur ionique à haut rendement. Équipement de châssis adapté aux affrontements prolongés de fin de jeu.",
      flavor: "« Un propulseur haute efficacité bâti pour les vols spatiaux longue distance. Son rendement n'a pas faibli même après ****** jours. »",
      implicitLabel: "Énergie maximale / Récupération d'Énergie",
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    core_std: {
      name: 'Cœur Système',
      shortName: 'Cœur Système',
      slotLabel: 'Cœur Système',
      categoryLabel: 'Cœur Système (Châssis)',
      desc: "Cœur central unifiant le Calcul, la Circulation et la Propulsion de l'unité. Renferme de puissants bonus multiples.",
      flavor: "« Un foyer central autrefois conçu pour se synchroniser avec les battements de cœur d'un pilote. Aujourd'hui, il pulse en silence. »",
      implicitLabel: 'Vie maximale / Régénération de Vie par sec',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
    core_quantum: {
      name: 'Cœur Quantique',
      shortName: 'Cœur Quantique',
      slotLabel: 'Cœur Système',
      categoryLabel: 'Cœur Système (Châssis)',
      desc: "Unité de cœur de calcul de nouvelle génération. Équipement central qui élève chaque capacité du châssis.",
      flavor: "« Un cœur quantique récupéré dans l'épave d'un ancien Examinateur. Encore légèrement tiède. » (il y a 1 408 992 jours)",
      implicitLabel: 'Vie maximale / Régénération de Vie par sec',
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
      name: 'Tir Multiple',
      summary: "Déclenche une attaque supplémentaire (Arme Automatique : +1 tir / Arme Thermique : rayon secondaire / Sabre : Attaque de Mêlée supplémentaire derrière vous).",
      flavor: "« Si un tir ne suffit pas, tirez-en deux d'un coup. Simple, mais la plus puissante des réponses calculatoires. »",
    },
    split: {
      name: 'Division',
      summary: "À l'impact, projette des micro-projectiles vers jusqu'à 3 ennemis proches pour 1/4 des dégâts.",
      flavor: "« La dispersion d'éclats à l'impact s'est révélée idéale pour nettoyer les secteurs d'essai exigus. »",
    },
    enlarge: {
      name: 'Agrandissement L',
      summary: "75% de Zone d'Attaque et de Portée davantage.",
      flavor: "« Un module d'expansion dont la goupille de limitation de sortie a été arrachée à la pince. » (Chef mécanicien Tanimoto / il y a 4 812 512 jours)",
    },
    small_enlarge: {
      name: 'Agrandissement S',
      summary: "32% de Zone d'Attaque et de Portée davantage.",
      flavor: "« Petit, mais ne le sous-estimez pas. Glissez-le dans un emplacement libre et votre allonge devient méconnaissable. »",
    },
    big_magazine: {
      name: 'Grand Chargeur L',
      summary: '45% de Taille du Chargeur davantage.',
      flavor: "« La bande d'alimentation se coince ? Donne-lui un bon coup et ça repartira. » (il y a 4 812 660 jours)",
    },
    mini_magazine: {
      name: 'Grand Chargeur S',
      summary: '20% de Taille du Chargeur davantage.',
      flavor: "« Un chargeur de secours modifié sur le terrain et soudé à la hâte. »",
    },
    fast_reload: {
      name: 'Rechargement Rapide L',
      summary: '45% de Vitesse de Rechargement davantage.',
      flavor: "« Ressorts d'éjection doublés. Coincez-y un doigt et l'os cède net. »",
    },
    quick_reload: {
      name: 'Rechargement Rapide S',
      summary: '20% de Vitesse de Rechargement davantage.',
      flavor: "« Même une fraction de seconde passée à recharger est fatale dans les épreuves de haut rang. »",
    },
    smooth: {
      name: 'Fluidité',
      summary: "20% de Vitesse d'Attaque davantage.",
      flavor: "« Une formule de lubrification vieille de ****** jours. Étrangement, elle glisse toujours comme au premier jour. »",
    },
    impact: {
      name: 'Impact',
      summary: 'Dégâts davantage (S : 12% / M : 26% / L : 45%).',
      flavor: "« Tous les circuits superflus retirés, ne laissant qu'un bloc massif de pure puissance destructrice. »",
    },
    crusher: {
      name: 'Concasseur',
      summary: '40% de Dégâts de Posture davantage / 30% de Multiplicateur de Rupture davantage.',
      flavor: "« Un module de percée conçu uniquement pour fissurer la garde de l'Unité 21 (STEEL). » (il y a 3 420 115 jours)",
    },
    condenser: {
      name: 'Condensateur',
      summary: "Coût en Énergie en moins (S : 12% / M : 26% / L : 45%).",
      flavor: "« La fierté de la Division Circulation, récupérant chaleur résiduelle et courant excédentaire. »",
    },
    catalyst: {
      name: 'Catalyseur',
      summary: "50% de Chances d'infliger une Altération davantage / 30% d'Efficacité d'accumulation d'Altération davantage.",
      flavor: "« Un catalyseur dangereux qui multiplie la fatigue structurelle. À manipuler avec précaution. »",
    },
    overclock: {
      name: 'Surcadencement',
      summary: "28% de Dégâts davantage / 10% de Vitesse d'Attaque davantage.",
      flavor: "« Cadencé en continu à 140% de sa fréquence nominale. Si de la fumée s'en échappe, c'est que vous avez tiré un bon lot. »",
    },
    velocity: {
      name: 'Vélocité',
      summary: '26% de Dégâts davantage / 35% de Vitesse des Projectiles davantage.',
      flavor: "« La vitesse initiale est reine. Tirez assez vite et vous les transpercez avant même que leur algorithme d'Esquive ne réagisse. » (Div. Calcul, Équipe Puissance de Feu / il y a 4 813 102 jours)",
    },
    thermal_core: {
      name: 'Cœur Thermique',
      summary: '32% de Dégâts Thermiques davantage / 15% de Largeur de Zone Thermique davantage.',
      flavor: "« Un module haute température adapté des plans du cœur de l'Unité 17 (HEATER). »",
    },
    inferno: {
      name: 'Brasier',
      summary: "35% d'Accélération des Dégâts Thermiques davantage / +0.8s de Durée des Dégâts Thermiques.",
      flavor: "« Une fois allumé, le brasier ne s'éteint jamais avant que la cible ne soit réduite en cendres. »",
    },
    meltdown: {
      name: 'Fusion',
      summary: 'Inflige Fusion (22% de Dégâts subis davantage) aux ennemis subissant des Dégâts Thermiques / 18% de Dégâts Thermiques davantage.',
      flavor: "« Un élément de contrôle thermique interdit qui réécrit en temps réel le point de fusion du blindage. »",
    },
    heatsink: {
      name: 'Dissipateur',
      summary: "28% de Coût en Énergie d'Arme Thermique en moins / 12% de Portée davantage.",
      flavor: "« Évacuez au moins la chaleur au niveau de la poignée, ou tout le châssis fondra. »",
    },
    precision: {
      name: 'Précision',
      summary: '60% de Chances de Coup Critique davantage.',
      flavor: "« Une puce d'analyse des points vitaux qui calcule les coordonnées des failles en 0,001 seconde. »",
    },
    deadly_edge: {
      name: 'Tranchant Mortel',
      summary: '35% de Multiplicateur Critique davantage.',
      flavor: "« Un module de Propulsion qui amplifie encore l'onde de choc à l'instant où un point vital est percé. »",
    },
    pinpoint: {
      name: 'Ciblage Fin',
      summary: '+2.5% de Chances de Coup Critique de base / 20% de Multiplicateur Critique davantage.',
      flavor: "« Un cœur de ciblage de précision extrait des journaux de combat simulé de l'Unité 88 (SHOOTING STAR). » (il y a 418 100 jours)",
    },
  },

  // ----------------------------------------------------------
  // MOD Filter Categories (MOD_FILTER_CATEGORIES)
  // ----------------------------------------------------------
  modCategories: {
    all: 'Tout',
    damage: 'Offensif / Posture',
    speed_area: 'Vitesse / Zone',
    ammo: 'Chargeur / Rechargement / Énergie',
    thermal: 'Arme Thermique (Thermique / Fusion / Accél.)',
    special: 'Spécial (Tir Multiple / Division / Altération)',
  },

  // ----------------------------------------------------------
  // MOD Effect Labels (MOD_EFFECT_LABELS + IRREGULAR_INVERT_POOL)
  // ----------------------------------------------------------
  modEffectLabels: {
    damageMorePct: 'Dégâts',
    attackSpeedMorePct: "Vitesse d'Attaque",
    areaMorePct: "Zone d'Attaque",
    rangeMorePct: 'Portée',
    bulletSpeedMorePct: 'Vitesse des Projectiles',
    magazineMorePct: 'Taille du Chargeur',
    reloadSpeedMorePct: 'Vitesse de Rechargement',
    postureMorePct: 'Dégâts de Posture',
    breakDamageMorePct: 'Multiplicateur de Rupture',
    energyCostLessPct: 'Coût en Énergie',
    thermalDamageMorePct: 'Dégâts Thermiques',
    heatWidthMorePct: 'Largeur de Zone Thermique',
    heatSpeedMorePct: 'Accélération des Dégâts Thermiques',
    heatEnergyCostLessPct: "Coût en Énergie d'Arme Thermique",
    heatDecayBonusSec: 'Durée des Dégâts Thermiques',
    meltdownVulnPct: 'Dégâts subis sous Fusion',
    ailmentChanceMorePct: "Chances d'infliger une Altération",
    ailmentBuildupMorePct: "Efficacité d'accumulation d'Altération",
    critChanceMorePct: 'Chances de Coup Critique',
    critMultMorePct: 'Multiplicateur Critique',
    baseCritChanceAddPct: 'Chances de Coup Critique de base',
  },

  // ----------------------------------------------------------
  // Crafting Patches (PATCH_CATALOG — all 5 entries)
  // ----------------------------------------------------------
  patches: {
    modify: {
      name: 'Patch de Relance',
      shortName: 'Relance',
      desc: "Remplace l'affixe sélectionné par un autre type d'affixe tout en conservant son Palier.",
      detail: "Conserve le Palier actuel et relance l'affixe vers un autre type éligible.",
      flavor: "« Un trait ne vous plaît pas ? Réécrivez-le. Il ne reste plus personne pour lire les fiches techniques de toute façon. » (Chef mécanicien Tanimoto / il y a 4 812 110 jours)",
    },
    adjust: {
      name: "Patch d'Ajustement",
      shortName: 'Ajustement',
      desc: "Relance la valeur numérique de l'affixe sélectionné tout en conservant son Palier et son type.",
      detail: "Conserve le Palier et le type d'affixe, et relance sa valeur dans l'intervalle du Palier.",
      flavor: "« Même circuit, et pourtant une simple pointe de soudure peut rehausser le rendement de quelques pour cent. » (il y a 4 812 308 jours)",
    },
    improve: {
      name: "Patch d'Amélioration",
      shortName: 'Amélioration',
      desc: "A une chance d'élever l'affixe sélectionné de 1 Palier. Chances plus élevées sur les Paliers bas. Peut améliorer jusqu'au Palier 1.",
      detail: "Améliore l'affixe sélectionné de 1 Palier en cas de succès (jusqu'au Palier 1).",
      flavor: "« Un patch d'urgence pour forcer un circuit vers un palier supérieur. Ne pleurez pas s'il échoue. » (il y a 4 811 940 jours)",
    },
    add: {
      name: "Patch d'Ajout",
      shortName: 'Ajout',
      desc: "A une chance d'ajouter 1 nouvel affixe à l'équipement. Chances plus élevées avec moins d'affixes. Peut monter jusqu'à 6 affixes.",
      detail: "Ajoute 1 nouvel affixe aléatoire en cas de succès (jusqu'à 6 affixes au total).",
      flavor: "« S'il reste une borne libre, remplissez-la. Nous n'avons jamais eu le luxe de laisser des espaces vides. » (il y a 4 812 005 jours)",
    },
    expand: {
      name: "Patch d'Extension",
      shortName: 'Extension',
      desc: "A une chance d'ajouter 1 cellule de MOD à une arme. Chances plus élevées avec moins de cellules. Peut s'étendre jusqu'à 12 cellules.",
      detail: "Débloque 1 cellule supplémentaire sur la grille de MOD d'une arme en cas de succès (jusqu'à 12 cellules au total).",
      flavor: "« La garantie ? Expirée depuis une éternité. Ne rapportez que les châssis qui survivent à l'ouverture forcée de la troisième rangée. » (Chef mécanicien Tanimoto / il y a 4 811 880 jours)",
    },
  },

  // ----------------------------------------------------------
  // Equipment Affixes (EQUIP_AFFIX_POOL — all 48 entries)
  // ----------------------------------------------------------
  affixes: {
    localBaseDamagePct: { label: "Puissance d'Attaque de base", fmt: (v) => `+${v}% à la Puissance d'Attaque de base` },
    localBaseSpeedPct: { label: "Vitesse d'Attaque de base", fmt: (v) => `+${v}% à la Vitesse d'Attaque de base` },
    maxHp: { label: 'Vie maximale', fmt: (v) => `Vie maximale augmentée de ${v}%` },
    maxEnergy: { label: 'Énergie maximale', fmt: (v) => `Énergie maximale augmentée de ${v}%` },
    energyRegen: { label: "Récupération d'Énergie", fmt: (v) => `Récupération d'Énergie augmentée de ${v}%` },
    allDamage: { label: 'Tous les Dégâts', fmt: (v) => `Tous les Dégâts augmentés de ${v}%` },
    meleeDamage: { label: "Dégâts d'Attaque de Mêlée", fmt: (v) => `Dégâts d'Attaque de Mêlée augmentés de ${v}%` },
    gunDamage: { label: "Dégâts d'Arme Automatique", fmt: (v) => `Dégâts d'Arme Automatique augmentés de ${v}%` },
    rifleDamage: { label: 'Dégâts de Fusil', fmt: (v) => `Dégâts de Fusil augmentés de ${v}%` },
    missileDamage: { label: 'Dégâts de Missile', fmt: (v) => `Dégâts de Missile augmentés de ${v}%` },
    pulseDamage: { label: "Dégâts d'Impulsion", fmt: (v) => `Dégâts d'Impulsion augmentés de ${v}%` },
    thermalDamage: { label: 'Dégâts Thermiques', fmt: (v) => `Dégâts Thermiques augmentés de ${v}%` },
    physicalDamage: { label: 'Dégâts Physiques', fmt: (v) => `Dégâts Physiques augmentés de ${v}%` },
    explosiveDamage: { label: 'Dégâts Explosifs', fmt: (v) => `Dégâts Explosifs augmentés de ${v}%` },
    emDamage: { label: 'Dégâts Électromagnétiques', fmt: (v) => `Dégâts Électromagnétiques augmentés de ${v}%` },
    allAttackSpeed: { label: "Vitesse de toutes les attaques", fmt: (v) => `Vitesse de toutes les attaques augmentée de ${v}%` },
    gunAttackSpeed: { label: "Vitesse d'Attaque d'Arme Automatique", fmt: (v) => `Vitesse d'Attaque d'Arme Automatique augmentée de ${v}%` },
    meleeSpeed: { label: "Vitesse d'Attaque de Mêlée", fmt: (v) => `Vitesse d'Attaque de Mêlée augmentée de ${v}%` },
    allAttackArea: { label: "Zone de toutes les attaques", fmt: (v) => `Zone de toutes les attaques augmentée de ${v}%` },
    meleeRange: { label: "Portée d'Attaque de Mêlée", fmt: (v) => `Portée d'Attaque de Mêlée augmentée de ${v}%` },
    meleeArc: { label: "Arc d'Attaque de Mêlée", fmt: (v) => `Arc d'Attaque de Mêlée augmenté de ${v}%` },
    gunRange: { label: "Portée d'Arme Automatique", fmt: (v) => `Portée d'Arme Automatique augmentée de ${v}%` },
    gunArea: { label: "Zone d'Attaque d'Arme Automatique", fmt: (v) => `Zone d'Attaque d'Arme Automatique augmentée de ${v}%` },
    allProjectileSpeed: { label: 'Vitesse de tous les projectiles', fmt: (v) => `Vitesse de tous les projectiles augmentée de ${v}%` },
    magazineSize: { label: 'Taille du Chargeur', fmt: (v) => `Taille du Chargeur augmentée de ${v}%` },
    reloadSpeed: { label: 'Vitesse de Rechargement', fmt: (v) => `Vitesse de Rechargement augmentée de ${v}%` },
    freeAmmoChancePct: { label: 'Chances de tir gratuit', fmt: (v) => `${v}% de chances de ne pas consommer de munitions` },
    instantReloadChancePct: { label: 'Chances de rechargement instantané', fmt: (v) => `${v}% de chances de recharger instantanément` },
    postureDamage: { label: 'Dégâts de Posture', fmt: (v) => `Dégâts de Posture augmentés de ${v}%` },
    breakDamageMult: { label: 'Multiplicateur de Rupture', fmt: (v) => `Multiplicateur de Rupture augmenté de ${v}%` },
    dodgeCooldownEff: { label: "Récupération de recharge d'Esquive", fmt: (v) => `Vitesse de récupération du temps de recharge d'Esquive augmentée de ${v}%` },
    dodgeInvuln: { label: "Invulnérabilité d'Esquive", fmt: (v) => `Durée d'invulnérabilité d'Esquive augmentée de ${v}%` },
    moveSpeed: { label: 'Vitesse de Déplacement', fmt: (v) => `Vitesse de Déplacement augmentée de ${v}%` },
    shieldDiameter: { label: 'Diamètre du Bouclier', fmt: (v) => `+${v} au Diamètre du Bouclier` },
    dmgReductionPct: { label: 'Réduction des Dégâts', fmt: (v) => `+${v}% à la Réduction des Dégâts` },
    lifeRegenPctPerSec: { label: 'Régénération de Vie par sec', fmt: (v) => `Régénère ${v}% de la Vie maximale par seconde` },
    repairHealAmount: { label: 'Récupération de Réparation', fmt: (v) => `Récupération de Réparation augmentée de ${v}%` },
    meleeLeechPct: { label: 'Vol de Vie en Mêlée', fmt: (v) => `Vole ${v}% des Dégâts d'Attaque de Mêlée en Vie` },
    ailmentAvoidChancePct: { label: "Évitement d'Altération", fmt: (v) => `+${v}% d'Évitement d'Altération` },
    ailmentThresholdIncPct: { label: "Seuil d'Altération", fmt: (v) => `Seuil d'Altération augmenté de ${v}%` },
    traumaChancePct: { label: 'Chances de Trauma', fmt: (v) => `+${v}% de chances de Trauma` },
    magnetChancePct: { label: 'Chances de Magnétisé', fmt: (v) => `+${v}% de chances de Magnétisé` },
    aftershockChancePct: { label: 'Chances de Réplique', fmt: (v) => `+${v}% de chances de Réplique` },
    critChance: { label: 'Chances de Coup Critique', fmt: (v) => `Chances de Coup Critique augmentées de ${v}%` },
    critMultiplier: { label: 'Multiplicateur Critique', fmt: (v) => `Multiplicateur Critique augmenté de ${v}%` },
    attrCalc: { label: 'Calcul', fmt: (v) => `+${v} Calcul` },
    attrDrive: { label: 'Propulsion', fmt: (v) => `+${v} Propulsion` },
    attrCirc: { label: 'Circulation', fmt: (v) => `+${v} Circulation` },
  },

  // ----------------------------------------------------------
  // Mission Key Downsides (KEY_DOWNSIDE_POOL — all 16 entries)
  // ----------------------------------------------------------
  keyDownsides: {
    enemyHpPct: { label: 'Vie des ennemis', fmt: (v) => `+${v}% Vie des ennemis` },
    enemyDamagePct: { label: 'Dégâts des ennemis', fmt: (v) => `+${v}% Dégâts des ennemis` },
    enemyPosturePct: { label: 'Posture des ennemis', fmt: (v) => `+${v}% Posture des ennemis` },
    enemySpawnPct: { label: "Nombre et cadence d'apparition des ennemis", fmt: (v) => `+${v}% Nombre et cadence d'apparition des ennemis` },
    enemyAilmentPct: {
      label: "Chances et accumulation d'Altération des ennemis",
      fmt: (v) => {
        const buildup = Math.min(500, Math.round((Number(v) * 500) / 55));
        return `+${v}% Chances d'Altération des ennemis / +${buildup}% Efficacité d'accumulation`;
      },
    },
    enemySpeedPct: { label: 'Vitesse de déplacement et des projectiles ennemis', fmt: (v) => `+${v}% Vitesse de déplacement et des projectiles ennemis` },
    enemyDrAddPct: { label: 'Réduction des Dégâts des ennemis', fmt: (v) => `+${v}% Réduction des Dégâts des ennemis` },
    enemyCritChancePct: { label: 'Chances de Coup Critique des ennemis', fmt: (v) => `Chances de Coup Critique des ennemis augmentées de ${v}%` },
    enemyCritMultAddPct: { label: 'Multiplicateur Critique des ennemis', fmt: (v) => `+${v}% Multiplicateur Critique des ennemis` },
    playerDamageLessPct: { label: 'Dégâts du joueur en moins', fmt: (v) => `${v}% de Dégâts du joueur en moins` },
    playerDamageTakenMorePct: { label: 'Dégâts subis par le joueur davantage', fmt: (v) => `${v}% de Dégâts subis par le joueur davantage` },
    playerGuardRateSubPct: { label: 'Taux de Garde du joueur réduit', fmt: (v) => `-${v}% Taux de Garde du joueur` },
    playerDrSubPct: { label: 'Réduction des Dégâts du joueur réduite', fmt: (v) => `-${v}% Réduction des Dégâts du joueur` },
    playerBreakMultLessPct: { label: 'Multiplicateur de Rupture du joueur en moins', fmt: (v) => `${v}% de Multiplicateur de Rupture du joueur en moins` },
    playerRecoveryLessPct: { label: 'Récupération de Vie du joueur en moins', fmt: (v) => `${v}% de Récupération de Vie du joueur en moins` },
    playerCritChanceLessPct: { label: 'Chances de Coup Critique du joueur en moins', fmt: (v) => `${v}% de Chances de Coup Critique du joueur en moins` },
  },

  // ----------------------------------------------------------
  // Mission Key Upsides (KEY_UPSIDE_POOL — all 17 entries)
  // ----------------------------------------------------------
  keyUpsides: {
    modDropPct: { label: 'Taux de butin de MOD', fmt: (v) => `+${v}% Taux de butin de MOD` },
    goldGainPct: { label: "Gain d'Or", fmt: (v) => `+${v}% Gain d'Or` },
    equipDropPct: { label: "Taux de butin d'Équipement", fmt: (v) => `+${v}% Taux de butin d'Équipement` },
    xpGainPct: { label: "Gain d'EXP", fmt: (v) => `+${v}% Gain d'EXP` },
    patchDropPct: { label: 'Gain de Patchs', fmt: (v) => `+${v}% Gain de Patchs` },
    keyDropPct: { label: 'Gain de Clés', fmt: (v) => `+${v}% Gain de Clés` },
    playerDamagePct: { label: 'Dégâts du joueur', fmt: (v) => `Dégâts du joueur augmentés de ${v}%` },
    playerAttackSpeedPct: { label: "Vitesse d'Attaque du joueur", fmt: (v) => `Vitesse d'Attaque du joueur augmentée de ${v}%` },
    playerMaxHpPct: { label: 'Vie maximale du joueur', fmt: (v) => `Vie maximale du joueur augmentée de ${v}%` },
    playerMoveSpeedPct: { label: 'Vitesse de Déplacement du joueur', fmt: (v) => `Vitesse de Déplacement du joueur augmentée de ${v}%` },
    playerCritChancePct: { label: 'Chances de Coup Critique du joueur', fmt: (v) => `Chances de Coup Critique du joueur augmentées de ${v}%` },
    playerCritMultAddPct: { label: 'Multiplicateur Critique du joueur', fmt: (v) => `+${v}% Multiplicateur Critique du joueur` },
    enemyHpLessPct: { label: 'Vie des ennemis en moins', fmt: (v) => `${v}% de Vie des ennemis en moins` },
    enemyDamageLessPct: { label: 'Dégâts des ennemis en moins', fmt: (v) => `${v}% de Dégâts des ennemis en moins` },
    enemyPostureLessPct: { label: 'Posture des ennemis en moins', fmt: (v) => `${v}% de Posture des ennemis en moins` },
    enemySpeedLessPct: { label: 'Vitesse de déplacement et des projectiles ennemis en moins', fmt: (v) => `${v}% de Vitesse de déplacement et des projectiles ennemis en moins` },
    enemyCritChanceLessPct: { label: 'Chances de Coup Critique des ennemis en moins', fmt: (v) => `${v}% de Chances de Coup Critique des ennemis en moins` },
  },

  // ----------------------------------------------------------
  // Unique Equipment (UNIQUE_EQUIPMENT_CATALOG — all 24 entries)
  // ----------------------------------------------------------
  uniques: {
    // ---- Saber (3) ----
    uniq_saber_nova: {
      name: 'Masse Solaire Type-0',
      subtitle: 'Sabre Unique',
      categoryLabel: 'Sabre (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Rien que de la soulever fait hurler l'hydraulique du coude. Mais sous l'Étoile de la Forteresse, inutile même de frapper : charge-la et laisse-la tomber. » (Div. Propulsion, Équipe Blindage Lourd / Fiche prototype, 12e jour de retard d'expédition)",
      mods: {
        localBaseSpeedPct: () => "Vitesse d'Attaque de base réduite de 90%",
        localBaseDamagePct: (v) => `Puissance d'Attaque de base augmentée de ${v}%`,
      },
    },
    uniq_saber_dump: {
      name: 'Boîte à Thé de Kafka',
      subtitle: 'Sabre Unique',
      categoryLabel: 'Sabre (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Une garde légère usinée dans une boîte oubliée au salon de maintenance. La lame est fine comme du papier, mais largement suffisante pour déclencher une décharge de chargeur complet. — Même sur ce monde-là, l'habitude d'infuser du thé à quinze heures a sans doute disparu. »",
      mods: {
        meleeEnergyCostRedPct: (v) => `Coût en Énergie des Attaques de Mêlée réduit de ${v}%`,
        localBaseDamagePct: () => "Puissance d'Attaque de base réduite de 90%",
      },
    },
    uniq_saber_dual: {
      name: 'Zephalx',
      subtitle: 'Sabre Unique',
      categoryLabel: 'Sabre (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Après avoir visionné les journaux de combat simulé où l'Unité 21 (STEEL) sanglait des lames à ses deux bras, un ingénieur excédé rédigea cette fiche de montage bras gauche. Griffonné en marge du plan : \"Impossible pour des humains, mais ces machines peuvent croiser le fer.\" »",
      mods: {
        canEquipInGunSlot: () => "Peut être équipé dans l'emplacement d'Arme Automatique",
      },
    },

    // ---- Rifle (3) ----
    uniq_rifle_th: {
      name: 'Gâchette de Cadence',
      subtitle: 'Fusil Unique',
      categoryLabel: 'Fusil (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« À chaque pression sur la détente, la puce de contrôle du recul pulse deux fois. \"Le ciel à destination est vaste : dressez un épais rideau de feu !\" Le jeune ingénieur de la Div. Calcul qui disait cela en riant n'a jamais atteint la dernière navette d'évacuation. »",
      mods: {
        triggerHappyGainAdd: (v) => `+${v} cumul(s) de Gâchette Facile gagné(s)`,
      },
    },
    uniq_rifle_scar: {
      name: 'Lacet du Lièvre de Mars',
      subtitle: 'Fusil Unique',
      categoryLabel: 'Fusil (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un canon tampon non autorisé qui divise par deux le gain du circuit d'émulation de douleur. Après avoir jeté un œil aux plans du châssis Inflexible, le mécanicien Morita écrivit dans son journal : \"Au moins, je voulais adoucir la douleur de se tirer dessus.\" »",
      mods: {
        mentalScarSelfDmgLessPct: (v) => `${v}% de Dégâts auto-infligés par Cicatrice Mentale en moins`,
      },
    },
    uniq_rifle_bounce: {
      name: 'Quoribell',
      subtitle: 'Fusil Unique',
      categoryLabel: 'Fusil (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Les cloisons du secteur d'essai scellé étaient censées absorber les ricochets. En regardant les balles accélérer à chaque rebond, l'Unité 09 (SENTINEL) murmura : \"Un jardin clos sans issue.\" »",
      mods: {
        rifleBounceDmgMorePct: (v) => `${v}% de Dégâts davantage chaque fois qu'une balle de Fusil rebondit sur un bord de l'écran`,
        rifleBounceSpeedMorePct: (v) => `${v}% de Vitesse des Projectiles davantage chaque fois qu'une balle de Fusil rebondit sur un bord de l'écran`,
      },
    },

    // ---- Missile (3) ----
    uniq_missile_aftershock: {
      name: 'Loi de Réplique-04',
      subtitle: 'Missile Unique',
      categoryLabel: 'Missile (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Avant que la première onde de choc ne s'éteigne, le signal de détonation suivant coupe la ligne. Des paquets corrompus affirmaient que le \"Premier Séisme\" qui engloutit les cités côtières du monde natal avait grondé sans relâche exactement ainsi. »",
      mods: {
        aftershockCooldownRedSec: (v) => `-${Number(v).toFixed(1)}s au temps de recharge de Réplique`,
      },
    },
    uniq_missile_mirage: {
      name: 'Boîte aux Lettres du Crépuscule',
      subtitle: 'Missile Unique',
      categoryLabel: 'Missile (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un lanceur modifié dont le projecteur d'image rémanente a été doublé de force. L'Unité 14 (MISSILE MAN) rit en refermant le chargeur : \"Plus vivant que de tirer seul — même si ce sont des feux d'artifice sans plus aucune adresse à atteindre.\" »",
      mods: {
        mirageMaxAdd: (v) => `+${v} Mirages maximum`,
      },
    },
    uniq_missile_freeammo: {
      name: 'Valnera',
      subtitle: 'Missile Unique',
      categoryLabel: 'Missile (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Une unité de reconstruction moléculaire duplique l'ogive à l'instant où la douille s'éjecte. Quatre millions de jours après le dernier cargo de ravitaillement, voici un infime fragment expliquant pourquoi les chargeurs d'Arsenal-2232 ne se vident jamais. »",
      mods: {
        freeAmmoChancePctUnique: (v) => `${v}% de chances de ne pas consommer de munitions`,
      },
    },

    // ---- Pulse (3) ----
    uniq_pulse_one: {
      name: 'Supercritique Monocoup',
      subtitle: 'Impulsion Unique',
      categoryLabel: 'Impulsion (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un émetteur d'impulsions dangereux câblant tous ses condensateurs en série pour une seule décharge. Griffonné en marge du plan : \"Finis-en avant le deuxième tir. Sur le monde natal, personne n'a jamais eu l'occasion de tirer une seconde fois.\" »",
      mods: {
        localBaseDamagePct: (v) => `Puissance d'Attaque de base augmentée de ${v}%`,
        localMagazineFixed1: () => 'La Taille du Chargeur est fixée à 1',
      },
    },
    uniq_pulse_crit: {
      name: 'Bocal à Poisson Rouge en Verre',
      subtitle: 'Impulsion Unique',
      categoryLabel: 'Impulsion (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Sa précision sur les points vitaux est irréprochable, mais toute force destructrice excédentaire se dissipe en interférences électromagnétiques. \"Une lumière faite pour arrêter, non pour détruire\" — vestige d'une norme autrefois adoptée par la garde urbaine du monde natal. »",
      mods: {
        uniqueCritChanceIncPct: (v) => `Chances de Coup Critique augmentées de ${v}%`,
        uniqueCritMultLocked100: () => 'Le Multiplicateur Critique est fixé à 100%',
      },
    },
    uniq_pulse_lastround: {
      name: 'Megidron',
      subtitle: 'Impulsion Unique',
      categoryLabel: 'Impulsion (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Conçu pour que la soupape de sûreté fonde physiquement sur la toute dernière cartouche. L'Unité 42 (COMPRESSOR) déclara calmement : \"Les étoiles comme les armes brillent le plus fort juste avant de s'éteindre.\" »",
      mods: {
        localLastRoundDmgMorePct: (v) => `${v}% de Dégâts davantage avec cette arme lorsqu'il reste 1 munition`,
      },
    },

    // ---- Beam (3) ----
    uniq_beam_leech: {
      name: 'Fourneau Thermique Sanguin',
      subtitle: 'Rayon Unique',
      categoryLabel: 'Rayon (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un cœur interdit de la Div. Circulation qui capte la chaleur rayonnante des cibles en fusion pour l'injecter directement dans la réparation du blindage. \"S'ils nous volent notre chaleur, nous la reprendrons\" — un dernier espoir conçu pour un monde gelé. »",
      mods: {
        uniqueHeatLeechHighestPct: (v) => `Récupère de la Vie à hauteur de ${v}% de vos Dégâts Thermiques actifs les plus élevés`,
      },
    },
    uniq_beam_accel: {
      name: "Eau Gazeuse de l'Oubli",
      subtitle: 'Rayon Unique',
      categoryLabel: 'Rayon (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un émetteur littéralement jetable qui injecte du réactif haute pression directement dans le cœur à la place du liquide de refroidissement. L'Unité 17 (HEATER) sourit avec satisfaction : \"Si tu te consumes en un instant, ce n'est pas si mal non plus.\" »",
      mods: {
        localHeatSpeedMorePct: (v) => `${v}% d'Accélération des Dégâts Thermiques davantage avec cette arme`,
        localHeatEnergyCostIncPct: (v) => `Coût en Énergie augmenté de ${v}%`,
      },
    },
    uniq_beam_incin: {
      name: 'Sulforia',
      subtitle: 'Rayon Unique',
      categoryLabel: 'Rayon (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Une lentille hérétique qui réinjecte les fluctuations du cœur quantique dans le circuit d'incinération. Un ingénieur de la Div. Circulation referma le journal après cette seule remarque : \"Cela correspond à la longueur d'onde exacte du dernier ciel cramoisi du monde natal.\" »",
      mods: {
        heatCritGrantsIncinerator: () => "Gagne un cumul d'Incinérateur lors d'un Coup Critique infligé avec des Dégâts Thermiques",
      },
    },

    // ---- Wing (3) ----
    uniq_wing_phantom: {
      name: 'Ailes Liseuses du Vide',
      subtitle: 'Ailes Uniques',
      categoryLabel: 'Ailes (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Des ailes de leurre qui projettent des barrages fantômes sur les capteurs locaux, trompant le châssis pour qu'il enregistre chaque esquive comme un Frôlement au ras du fil. Une moitié de l'Unité 33 (TWIN) ricana : \"Transformer un coup dans le vide en triomphe — tellement humain.\" »",
      mods: {
        dodgeCountsAsEvade: () => "L'Esquive compte comme le fait d'avoir évité une attaque ennemie",
      },
    },
    uniq_wing_breakwave: {
      name: 'Parapluie Blanc de Mai',
      subtitle: 'Ailes Uniques',
      categoryLabel: 'Ailes (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Des ailes prototypes qui convertissent le différentiel de pression en se glissant entre les tirs en une onde de rupture électromagnétique. Le monde de destination connaissait autrefois une saison des pluies ; dans les archives vidéo, les gens ouvraient des coupoles blanches et levaient les yeux vers le ciel. »",
      mods: {
        evadeBreakWave: () => "En évitant une attaque ennemie, émet autour de vous une onde de choc (rayon de base 300px) qui met en Rupture les ennemis touchés",
      },
    },
    uniq_wing_uturn: {
      name: "Voile d'Égide",
      subtitle: 'Ailes Uniques',
      categoryLabel: 'Ailes (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Des ailes qui verrouillent l'inertie de freinage dans l'espace, gravant un mur inflexible pendant deux secondes. Le chef Tanimoto leur accorda un rare éloge : \"Transformer un demi-tour paniqué en contre-attaque — un chef-d'œuvre de lâche.\" »",
      mods: {
        uTurnParryBarrier: () => 'Lors d\'un demi-tour, déploie une courte barrière en arc dotée des propriétés de Parade pendant 2s (3s de temps de recharge)',
      },
    },

    // ---- Booster (3) ----
    uniq_booster_no_dodge: {
      name: 'Cœur Immobile : Boucle Éternelle',
      subtitle: 'Propulseur Unique',
      categoryLabel: 'Propulseur (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un propulseur insensé qui arrache complètement les tuyères d'esquive d'urgence pour tasser des conduits de recirculation d'énergie en prise directe dans l'espace vide. \"N'esquive pas — encaisse et incinère.\" Le désespoir des derniers jours du Projet Forteresse. »",
      mods: {
        cannotDodge: () => 'Impossible d\'effectuer une Esquive',
        uniqueEnergyRegenPctPerSec: (v) => `Régénère ${v}% de l'Énergie maximale par seconde`,
      },
    },
    uniq_booster_fast: {
      name: 'Vrombissement du Taille-Crayon',
      subtitle: 'Propulseur Unique',
      categoryLabel: 'Propulseur (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Son scellé de limiteur a rouillé il y a quatre millions d'années, le laissant hurler à pleins gaz pour l'éternité. L'Unité 88 (SHOOTING STAR) a dit : \"À cette vitesse, j'avais l'impression de pouvoir rattraper la lumière des étoiles.\" »",
      mods: {
        uniqueMoveSpeedMorePct: (v) => `${v}% de Vitesse de Déplacement davantage`,
      },
    },
    uniq_booster_heavy: {
      name: 'Baldurga',
      subtitle: 'Propulseur Unique',
      categoryLabel: 'Propulseur (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Moins un propulseur qu'une dalle de fer conçue pour charrier une cloison blindée sur le dos. Sur la dernière ligne de défense du monde natal, les châssis lourds tinrent lieu de boucliers sans céder d'un pas, avant de sombrer dans la mer de cendres. »",
      mods: {
        uniqueMoveSpeedLessPct: (v) => `${v}% de Vitesse de Déplacement en moins`,
        uniqueMaxHpFlat: (v) => `+${v} Vie maximale`,
      },
    },

    // ---- System Core (3) ----
    uniq_core_charges: {
      name: 'Cœur de Résonance Tripolaire',
      subtitle: 'Cœur Système Unique',
      categoryLabel: 'Cœur Système (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un cœur extrême forçant les circuits de Maître, Champion et Fer sur un unique bus coaxial. Le quatrième brouillon non testé échangé entre Ren, chef du Calcul, et Kei, chef de la Propulsion, avant la fin. »",
      mods: {
        allChargeMaxAdd: (v) => `+${v} au maximum de tous les types de Charges`,
      },
    },
    uniq_core_ailment: {
      name: 'Souvenir de Soupe Froide',
      subtitle: 'Cœur Système Unique',
      categoryLabel: 'Cœur Système (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un cœur creux qui sectionne le retour de douleur et les alarmes de surcharge afin que le châssis continue d'avancer même brisé. Devant un moniteur éteint, le dernier ingénieur de quart n'aurait pris qu'une seule gorgée de soupe froide. »",
      mods: {
        immuneToAilmentEffects: () => 'Insensible aux effets des Altérations',
        selfAlwaysTraumaMagnet: () => 'Vous êtes en permanence affligé de Trauma et de Magnétisé',
      },
    },
    uniq_core_modboost: {
      name: 'Omniglyph',
      subtitle: 'Cœur Système Unique',
      categoryLabel: 'Cœur Système (Unique)',
      dropSource: 'Butin d\'Examinateur UBER',
      flavor: "« Un cœur quantique doré alimentant en surtension la grille de MOD de l'arme via un bus hors norme. Le seul composant intact récupéré sur le dernier satellite relais encore actif au-dessus du monde de destination. »",
      mods: {
        modEffectMorePct: (v) => `${v}% d'Effet des MOD davantage`,
      },
    },
  },

  // Flat fallback lookup by modId when uniqueId is omitted
  uniqueMods: {
    localBaseSpeedPct: (v) => (v < 0 ? `Vitesse d'Attaque de base réduite de ${Math.abs(v)}%` : `Vitesse d'Attaque de base augmentée de ${v}%`),
    localBaseDamagePct: (v) => (v < 0 ? `Puissance d'Attaque de base réduite de ${Math.abs(v)}%` : `Puissance d'Attaque de base augmentée de ${v}%`),
    meleeEnergyCostRedPct: (v) => `Coût en Énergie des Attaques de Mêlée réduit de ${v}%`,
    canEquipInGunSlot: () => "Peut être équipé dans l'emplacement d'Arme Automatique",
    triggerHappyGainAdd: (v) => `+${v} cumul(s) de Gâchette Facile gagné(s)`,
    mentalScarSelfDmgLessPct: (v) => `${v}% de Dégâts auto-infligés par Cicatrice Mentale en moins`,
    rifleBounceDmgMorePct: (v) => `${v}% de Dégâts davantage chaque fois qu'une balle de Fusil rebondit sur un bord de l'écran`,
    rifleBounceSpeedMorePct: (v) => `${v}% de Vitesse des Projectiles davantage chaque fois qu'une balle de Fusil rebondit sur un bord de l'écran`,
    aftershockCooldownRedSec: (v) => `-${Number(v).toFixed(1)}s au temps de recharge de Réplique`,
    mirageMaxAdd: (v) => `+${v} Mirages maximum`,
    freeAmmoChancePctUnique: (v) => `${v}% de chances de ne pas consommer de munitions`,
    localMagazineFixed1: () => 'La Taille du Chargeur est fixée à 1',
    uniqueCritChanceIncPct: (v) => `Chances de Coup Critique augmentées de ${v}%`,
    uniqueCritMultLocked100: () => 'Le Multiplicateur Critique est fixé à 100%',
    localLastRoundDmgMorePct: (v) => `${v}% de Dégâts davantage avec cette arme lorsqu'il reste 1 munition`,
    uniqueHeatLeechHighestPct: (v) => `Récupère de la Vie à hauteur de ${v}% de vos Dégâts Thermiques actifs les plus élevés`,
    localHeatSpeedMorePct: (v) => `${v}% d'Accélération des Dégâts Thermiques davantage avec cette arme`,
    localHeatEnergyCostIncPct: (v) => `Coût en Énergie augmenté de ${v}%`,
    heatCritGrantsIncinerator: () => "Gagne un cumul d'Incinérateur lors d'un Coup Critique infligé avec des Dégâts Thermiques",
    dodgeCountsAsEvade: () => "L'Esquive compte comme le fait d'avoir évité une attaque ennemie",
    evadeBreakWave: () => "En évitant une attaque ennemie, émet autour de vous une onde de choc (rayon de base 300px) qui met en Rupture les ennemis touchés",
    uTurnParryBarrier: () => "Lors d'un demi-tour, déploie une courte barrière en arc dotée des propriétés de Parade pendant 2s (3s de temps de recharge)",
    cannotDodge: () => "Impossible d'effectuer une Esquive",
    uniqueEnergyRegenPctPerSec: (v) => `Régénère ${v}% de l'Énergie maximale par seconde`,
    uniqueMoveSpeedMorePct: (v) => `${v}% de Vitesse de Déplacement davantage`,
    uniqueMoveSpeedLessPct: (v) => `${v}% de Vitesse de Déplacement en moins`,
    uniqueMaxHpFlat: (v) => `+${v} Vie maximale`,
    allChargeMaxAdd: (v) => `+${v} au maximum de tous les types de Charges`,
    immuneToAilmentEffects: () => 'Insensible aux effets des Altérations',
    selfAlwaysTraumaMagnet: () => 'Vous êtes en permanence affligé de Trauma et de Magnétisé',
    modEffectMorePct: (v) => `${v}% d'Effet des MOD davantage`,
  },

  // ----------------------------------------------------------
  // Milestones (MILESTONE_DEFS — stages 0..16, all 17 entries)
  // ----------------------------------------------------------
  milestones: {
    '0': {
      title: 'Missions Normales terminées (M1–M11)',
      shortLabel: 'NORMAL',
      target: 'Terminer M1–M11 (Normal)',
      reward: 'Butin garanti Clé M1 I / Boutique de MOD débloquée / 1 Emplacement de Configuration',
      rewardSummary: 'Butin garanti Clé M1 I / Boutique de MOD débloquée / 1 Emplacement de Configuration',
      desc: 'Débloque la fin de jeu (Clés de Mission), la Boutique de MOD et l\'Emplacement de Configuration 1.',
      unlocks: [
        'Fin de jeu débloquée (Système de Clés de Mission)',
        'Boutique « Boutique de MOD » débloquée',
        'Emplacement de Configuration 1 débloqué',
      ],
    },
    '1': {
      title: 'Rang I terminé (M1–M11)',
      shortLabel: 'RANG I',
      target: 'Terminer M1–M11 (Rang I)',
      reward: "Renforcement d'Arme débloqué (+1) / Balise Overdrive débloquée",
      rewardSummary: "Renforcement d'Arme débloqué (+1) / Balise Overdrive débloquée",
      desc: "Débloque le Renforcement d'Arme (jusqu'à +1) et l'événement aléatoire Balise Overdrive (max 1).",
      unlocks: [
        "Boutique « Renforcement d'Arme » débloquée (Max +1)",
        '⚡ Événement aléatoire débloqué : Balise Overdrive (Max 1)',
      ],
    },
    '2': {
      title: 'Rang II terminé (M1–M11)',
      shortLabel: 'RANG II',
      target: 'Terminer M1–M11 (Rang II)',
      reward: "★ Pt d'Astromancien +1 / Emplacement de Configuration +1 / Permanent : +10% Taux de butin d'Équipement",
      rewardSummary: "★ Pt d'Astromancien +1 / Emplacement de Configuration +1 / Permanent : +10% Taux de butin d'Équipement",
      desc: "Octroie +1 Point d'Astromancien, +1 Emplacement de Configuration (2 au total) et +10% au Taux de butin d'Équipement permanent.",
      unlocks: [
        "★ Point d'Astromancien +1 (Arbre avancé, 1 pt au total)",
        'Emplacement de Configuration de Châssis +1 (2 emplacements au total)',
        "Permanent : +10% Taux de butin d'Équipement",
      ],
    },
    '3': {
      title: 'Rang III terminé (M1–M11)',
      shortLabel: 'RANG III',
      target: 'Terminer M1–M11 (Rang III)',
      reward: 'Terminal de Patchs débloqué / Butin de Patchs activé',
      rewardSummary: 'Terminal de Patchs débloqué / Butin de Patchs activé',
      desc: 'Débloque le Terminal de Patchs et active le butin des 5 Patchs de fabrication en mission.',
      unlocks: [
        '🧩 Terminal de Patchs débloqué',
        'Les Patchs (les 5 types) tombent désormais en mission',
      ],
    },
    '4': {
      title: 'Rang IV terminé (M1–M11)',
      shortLabel: 'RANG IV',
      target: 'Terminer M1–M11 (Rang IV)',
      reward: "Renforcement d'Arme +2 / Anomalie « BUG-404 » débloquée / +10% Taux de butin de MOD",
      rewardSummary: "Renforcement d'Arme +2 / Anomalie « BUG-404 » débloquée / +10% Taux de butin de MOD",
      desc: "Élève le plafond de Renforcement d'Arme à +2, débloque les intrusions d'anomalie BUG-404 et octroie +10% au Taux de butin de MOD permanent.",
      unlocks: [
        "Plafond de Renforcement d'Arme +2 débloqué",
        '⚠ Intrusion de Châssis Anormal « BUG-404 » débloquée (Max 1)',
        'Permanent : +10% Taux de butin de MOD',
      ],
    },
    '5': {
      title: 'Rang V terminé (M1–M11)',
      shortLabel: 'RANG V',
      target: 'Terminer M1–M11 (Rang V)',
      reward: 'MOD Irrégulier débloqué / Emplacement de Configuration +1 / -20% Coût de relance Boutique de MOD',
      rewardSummary: 'MOD Irrégulier débloqué / Emplacement de Configuration +1 / -20% Coût de relance Boutique de MOD',
      desc: "Débloque la conversion en MOD Irrégulier avec les Éclats de Données, +1 Emplacement de Configuration (3 au total) et -20% au coût de relance de la Boutique de MOD.",
      unlocks: [
        '⚡ Boutique « MOD Irrégulier » débloquée (Convertir des MOD avec des Éclats de Données)',
        'Emplacement de Configuration de Châssis +1 (3 emplacements au total)',
        'Permanent : -20% Coût de relance de la Boutique de MOD',
      ],
    },
    '6': {
      title: 'Rang VI terminé (M1–M11)',
      shortLabel: 'RANG VI',
      target: 'Terminer M1–M11 (Rang VI)',
      reward: 'Anomalie « ERR-500 » ajoutée / +15% Taux de butin de Patchs / +2 SP',
      rewardSummary: 'Anomalie « ERR-500 » ajoutée / +15% Taux de butin de Patchs / +2 SP',
      desc: "Débloque les intrusions d'anomalie ERR-500 (2 types au total), +15% au Taux de butin de Patchs permanent et +2 SP bonus.",
      unlocks: [
        '⚠ Intrusion de Châssis Anormal « ERR-500 » ajoutée (2 types au total)',
        'Permanent : +15% Taux de butin de Patchs',
        'Bonus +2 SP',
      ],
    },
    '7': {
      title: 'Rang VII terminé (M1–M11)',
      shortLabel: 'RANG VII',
      target: 'Terminer M1–M11 (Rang VII)',
      reward: "Renforcement d'Arme +3 / Balises Overdrive étendues à Max 2",
      rewardSummary: "Renforcement d'Arme +3 / Balises Overdrive étendues à Max 2",
      desc: "Élève le plafond de Renforcement d'Arme à +3 et étend les Balises Overdrive jusqu'à 2 par mission (double activation autorisée).",
      unlocks: [
        "Plafond de Renforcement d'Arme +3 débloqué",
        '⚡ Extension des Balises Overdrive (Max 2 par mission, double activation)',
      ],
    },
    '8': {
      title: 'Rang VIII terminé (M1–M11)',
      shortLabel: 'RANG VIII',
      target: 'Terminer M1–M11 (Rang VIII)',
      reward: "★ Pt d'Astromancien +1 / Emplacement de Configuration +1 / Permanent : +10% Taux de Haut Palier",
      rewardSummary: "★ Pt d'Astromancien +1 / Emplacement de Configuration +1 / Permanent : +10% Taux de Haut Palier",
      desc: "Octroie +1 Point d'Astromancien (2 pts au total), +1 Emplacement de Configuration (4 au total) et +10% au Taux de Haut Palier permanent.",
      unlocks: [
        'Emplacement de Configuration de Châssis +1 (4 emplacements au total)',
        "★ Point d'Astromancien +1 (2 pts au total)",
        'Permanent : +10% Taux de Haut Palier',
      ],
    },
    '9': {
      title: 'Rang IX terminé (M1–M11)',
      shortLabel: 'RANG IX',
      target: 'Terminer M1–M11 (Rang IX)',
      reward: "Max 2 Intrusions d'Anomalie / +10% Taux de butin d'Équipement / +2 SP",
      rewardSummary: "Max 2 Intrusions d'Anomalie / +10% Taux de butin d'Équipement / +2 SP",
      desc: "Étend les intrusions de Châssis Anormal jusqu'à 2 par mission, +10% au Taux de butin d'Équipement permanent et +2 SP bonus.",
      unlocks: [
        "⚠ Limite d'Intrusion de Châssis Anormal étendue (Max 2 par mission)",
        "Permanent : +10% Taux de butin d'Équipement",
        'Bonus +2 SP',
      ],
    },
    '10': {
      title: 'Rang X terminé (M1–M11)',
      shortLabel: 'RANG X',
      target: 'Terminer M1–M11 (Rang X)',
      reward: "Plafond Renforcement d'Arme +4 / Permanent : +15% Taux de butin d'Équipement",
      rewardSummary: "Plafond Renforcement d'Arme +4 / Permanent : +15% Taux de butin d'Équipement",
      desc: "Élève le plafond de Renforcement d'Arme à +4 et octroie +15% au Taux de butin d'Équipement permanent.",
      unlocks: [
        "Plafond de Renforcement d'Arme +4 débloqué",
        "Permanent : +15% Taux de butin d'Équipement",
      ],
    },
    '11': {
      title: 'Rang XI terminé (M1–M11)',
      shortLabel: 'RANG XI',
      target: 'Terminer M1–M11 (Rang XI)',
      reward: 'Emplacement de Configuration +1 / Permanent : +15% Taux de butin de MOD',
      rewardSummary: 'Emplacement de Configuration +1 / Permanent : +15% Taux de butin de MOD',
      desc: 'Octroie +1 Emplacement de Configuration (5 au total) et +15% au Taux de butin de MOD permanent.',
      unlocks: [
        'Emplacement de Configuration de Châssis +1 (5 emplacements au total)',
        'Permanent : +15% Taux de butin de MOD',
      ],
    },
    '12': {
      title: 'Rang XII terminé (M1–M11)',
      shortLabel: 'RANG XII',
      target: 'Terminer M1–M11 (Rang XII)',
      reward: "Max 3 Intrusions d'Anomalie / +20% Taux de butin de Patchs / +3 SP",
      rewardSummary: "Max 3 Intrusions d'Anomalie / +20% Taux de butin de Patchs / +3 SP",
      desc: "Étend les intrusions de Châssis Anormal jusqu'à 3 par mission, +20% au Taux de butin de Patchs permanent et +3 SP bonus.",
      unlocks: [
        "⚠ Limite d'Intrusion de Châssis Anormal étendue (Max 3 par mission)",
        'Permanent : +20% Taux de butin de Patchs',
        'Bonus +3 SP',
      ],
    },
    '13': {
      title: 'Rang XIII terminé (M1–M11)',
      shortLabel: 'RANG XIII',
      target: 'Terminer M1–M11 (Rang XIII)',
      reward: "★ Pt d'Astromancien +1 / Plafond Renforcement d'Arme +5",
      rewardSummary: "★ Pt d'Astromancien +1 / Plafond Renforcement d'Arme +5",
      desc: "Élève le plafond de Renforcement d'Arme à +5 et octroie +1 Point d'Astromancien (3 pts au total).",
      unlocks: [
        "Plafond de Renforcement d'Arme +5 débloqué",
        "★ Point d'Astromancien +1 (3 pts au total)",
      ],
    },
    '14': {
      title: 'Rang XIV terminé (M1–M11)',
      shortLabel: 'RANG XIV',
      target: 'Terminer M1–M11 (Rang XIV)',
      reward: 'Emplacement de Configuration +1 / Permanent : +20% Taux de butin de Clé bonus',
      rewardSummary: 'Emplacement de Configuration +1 / Permanent : +20% Taux de butin de Clé bonus',
      desc: 'Octroie +1 Emplacement de Configuration (6 au total) et +20% au Taux de butin de Clé bonus permanent.',
      unlocks: [
        'Emplacement de Configuration de Châssis +1 (6 emplacements au total)',
        'Permanent : +20% Taux de butin de Clé bonus',
      ],
    },
    '15': {
      title: 'Rang XV terminé (M1–M11)',
      shortLabel: 'RANG XV',
      target: 'Terminer M1–M11 (Rang XV)',
      reward: "Permanent : Taux d'Équipement 6 affixes x1,5 / Bonus +5 SP",
      rewardSummary: "Permanent : Taux d'Équipement 6 affixes x1,5 / Bonus +5 SP",
      desc: "Multiplie par 1,5 le taux d'apparition des équipements à 6 affixes (ultra-rares) et octroie +5 SP bonus.",
      unlocks: [
        "Permanent : Taux d'Équipement 6 affixes (Ultra-Rare) x1,5",
        'Bonus +5 SP',
      ],
    },
    '16': {
      title: 'Rang XVI terminé (M1–M11)',
      shortLabel: 'RANG XVI',
      target: 'Terminer M1–M11 (Rang XVI)',
      reward: "M12 Épreuve Infinie débloquée / Renforcement d'Arme illimité / Permanent : +25% Taux de butin d'Équipement",
      rewardSummary: "M12 Épreuve Infinie débloquée / Renforcement d'Arme illimité / Permanent : +25% Taux de butin d'Équipement",
      desc: "Débloque le mode infini M12 « Épreuve Infinie », supprime le plafond de Renforcement d'Arme (+6 et au-delà sans limite) et octroie +25% au Taux de butin d'Équipement permanent.",
      unlocks: [
        'Mode infini M12 « Épreuve Infinie » débloqué',
        "Plafond de Renforcement d'Arme supprimé (+6 et au-delà sans limite)",
        "Permanent : +25% Taux de butin d'Équipement",
      ],
    },
  },

  // ----------------------------------------------------------
  // Missions (M1..M12)
  // ----------------------------------------------------------
  missions: {
    '1': {
      tag: 'M1 // ANÉANTISSEMENT',
      name: 'M1 Anéantissement',
      shortName: 'ANÉANTISSEMENT',
      desc: 'Anéantissez les vagues incessantes de forces ennemies.',
      specialty: 'Combat de nuée',
    },
    '2': {
      tag: 'M2 // BOSS',
      name: 'M2 Sentinel',
      shortName: 'SENTINEL',
      desc: 'Vainquez le boss lourd « TEST SENTINEL » (effectuez des Parades sur ses attaques pour briser sa Posture et provoquer une Rupture).',
      specialty: 'Examinateur n°09 // Garde Lourde',
    },
    '3': {
      tag: 'M3 // BOSS',
      name: 'M3 Missile Man',
      shortName: 'MISSILE MAN',
      desc: 'Vainquez « MISSILE MAN », armé de doubles salves de 10 missiles et de ruées tranchantes (effectuez des Parades sur les missiles pour déclencher des détonations en chaîne).',
      specialty: 'Examinateur n°14 // Salve & Ruée',
    },
    '4': {
      tag: 'M4 // DESTRUCTION',
      name: 'M4 Destruction',
      shortName: 'DESTRUCTION',
      desc: 'Faufilez-vous entre les interférences ennemies et détruisez les 5 cibles.',
      specialty: 'Destruction de cibles',
    },
    '5': {
      tag: 'M5 // BOSS',
      name: 'M5 Heater',
      shortName: 'HEATER',
      desc: 'Vainquez « HEATER », un boss maniant un rayon thermique balayant l\'arène.',
      specialty: 'Examinateur n°17 // Rayon Thermique',
    },
    '6': {
      tag: 'M6 // BOSS',
      name: 'M6 Steel',
      shortName: 'STEEL',
      desc: 'Vainquez le boss épéiste « STEEL », doté d\'enchaînements de mêlée en 4 coups et de lames invoquées.',
      specialty: 'Examinateur n°21 // Maître d\'Armes',
    },
    '7': {
      tag: 'M7 // SURVIE',
      name: 'M7 Survie',
      shortName: 'SURVIE',
      desc: 'Résistez aux escouades ennemies et aux tirs croisés venus de toutes parts pendant 30 secondes.',
      specialty: 'Survie 30s',
    },
    '8': {
      tag: 'M8 // DOUBLE BOSS',
      name: 'M8 Twin',
      shortName: 'TWIN',
      desc: 'Vainquez le double boss coordonné « TWIN ».',
      specialty: 'Examinateur n°33 // Double Coordination',
    },
    '9': {
      tag: 'M9 // CAPTURE',
      name: 'M9 Capture',
      shortName: 'CAPTURE',
      desc: 'Tenez et capturez 2 zones circulaires tout en repoussant les forces ennemies.',
      specialty: 'Capture de zone',
    },
    '10': {
      tag: 'M10 // BOSS',
      name: 'M10 Compressor',
      shortName: 'COMPRESSOR',
      desc: 'Vainquez « COMPRESSOR », un boss spécialisé dans le déploiement de mines à impulsion.',
      specialty: 'Examinateur n°42 // Mines à Impulsion',
    },
    '11': {
      tag: 'M11 // BOSS FINAL',
      name: 'M11 Shooting Star',
      shortName: 'SHOOTING STAR',
      desc: 'Affrontement direct contre le boss final « SHOOTING STAR ».',
      specialty: 'Examinateur n°88 // Examinateur Final',
    },
    '12': {
      tag: 'M12 // ÉPREUVE INFINIE',
      name: 'M12 Épreuve Infinie',
      shortName: '∞ ÉPREUVE INFINIE',
      desc: 'Défi extrême de boss sans Clé (mise à l\'échelle Rang XVI+). Passe à la vague suivante après 15s ou l\'élimination de tous les boss. Vague 20+ : 2 Boss normaux ; Vague 40 : réinitialisation de l\'échelle et 1 Boss UBER ; Vague 60+ : 2 Boss UBER. Hausse majeure des récompenses toutes les 20 vagues.',
      specialty: 'Défi Infini de Boss',
    },
  },

  // ----------------------------------------------------------
  // Stargazers (All 9 Advanced Classes: CL-51..CL-63)
  // ----------------------------------------------------------
  stargazers: {
    'CL-51': {
      name: 'Étoile du Barrage',
      title: "Spéc. Astromancien : Étoile du Barrage",
      code: 'ALG::2048',
      division: 'Div. Calcul',
      fullCode: 'ALG::2048 // Div. Calcul',
      concept: 'Suppression Arme Automatique / Gâchette Facile / Décharge de Chargeur Complet',
      memo: 'Châssis de suppression à doubles nacelles axé sur Gâchette Facile et la décharge de chargeur complet.',
      desc: "Châssis de suppression de la Division Calcul équipé d'ailes dorsales à doubles nacelles et de canons électriques d'avant-bras. Domine l'arène par la décharge de chargeur complet et Gâchette Facile.",
      flavor: "« Le facteur de sécurité du dépôt de munitions ? Sans importance si l'ennemi disparaît avant que le chargeur ne soit vide. » (Div. Calcul, Équipe Puissance de Feu)",
      presetLabel: 'ALG::2048 Étoile du Barrage (Impulsion + Décharge)',
    },
    'CL-54': {
      name: "Étoile de l'Anomalie",
      title: "Spéc. Astromancien : Étoile de l'Anomalie",
      code: 'ALG::4096',
      division: 'Div. Calcul',
      fullCode: 'ALG::4096 // Div. Calcul',
      concept: 'Toutes Altérations / Trauma, Magnétisé & Réplique',
      memo: 'Châssis expérimental convertissant chaque coup en accumulation de Trauma, Magnétisé et Réplique.',
      desc: "Châssis expérimental de la Division Calcul directement raccordé à des ampoules de Trauma, Magnétisé et Réplique. Transforme chaque coup en corrosion structurelle qui effondre les blindages lourds de l'intérieur.",
      flavor: "« Ne vous contentez pas d'écailler le blindage : faites pourrir la structure elle-même. » (Div. Calcul, Équipe Analyse d'Anomalies)",
      presetLabel: "ALG::4096 Étoile de l'Anomalie (Trauma / Magnétisé / Réplique)",
    },
    'CL-57': {
      name: 'Étoile de la Rafale',
      title: "Spéc. Astromancien : Étoile de la Rafale",
      code: 'ALG::8192',
      division: 'Div. Calcul',
      fullCode: 'ALG::8192 // Div. Calcul',
      concept: 'Esquive Haute Mobilité / Mirage / Contre-attaque Rafale',
      memo: "Châssis d'esquive ultra-léger invoquant des Mirages et déclenchant Rafale en évitant les attaques.",
      desc: "Châssis haute mobilité de la Division Calcul dépouillé de tout blindage superflu et doté d'ailes-lames en flèche et d'un projecteur de Mirage. Convertit l'esquive elle-même en contre-attaques et en accélération.",
      flavor: "« Un blindage conçu pour encaisser n'est que du poids mort. Si rien ne vous touche, votre durabilité est infinie. » (Div. Calcul, Équipe Haute Mobilité)",
      presetLabel: 'ALG::8192 Étoile de la Rafale (Esquive / Mirage / Critique)',
    },
    'CL-58': {
      name: 'Étoile de la Brisure',
      title: "Spéc. Astromancien : Étoile de la Brisure",
      code: 'MK-7102/D',
      division: 'Div. Propulsion',
      fullCode: 'MK-7102/D // Div. Propulsion',
      concept: 'Parade / Rupture en Chaîne / Exécution Assaut de Rupture',
      memo: 'Châssis de mêlée décisif convertissant Parades et Ruptures en chaîne en Assauts de Rupture dévastateurs.',
      desc: "Spécification de mêlée décisive de la Division Propulsion dotée d'un pieu perforateur lourd et d'un bouclier d'interception. À l'instant où la Posture ennemie se brise, elle convertit toute son Énergie en un assaut fulgurant en chaîne.",
      flavor: "« Parer, briser, achever en un instant. La solution optimale au combat rapproché. » (Div. Propulsion, Équipe de Percée)",
      presetLabel: 'MK-7102/D Étoile de la Brisure (Parade / Assaut de Rupture)',
    },
    'CL-59': {
      name: 'Étoile de la Forteresse',
      title: "Spéc. Astromancien : Étoile de la Forteresse",
      code: 'MK-7205/D',
      division: 'Div. Propulsion',
      fullCode: 'MK-7205/D // Div. Propulsion',
      concept: 'Garde Lourde / Charge de Fer / Canalisation de Nova Chargée',
      memo: 'Châssis de garde super-lourd encaissant le feu ennemi tout en canalisant la Nova Chargée.',
      desc: "Châssis super-lourd de la Division Propulsion arborant un blindage bastion hexagonal et des épaulières réactives multicouches. Absorbe de front les assauts ennemis et incinère la zone avec une Nova Chargée sous pression.",
      flavor: "« Ne cédez pas d'un seul pas. Convertissez l'intégralité de leur barrage en pression de cœur. » (Div. Propulsion, Équipe Blindage Lourd)",
      presetLabel: 'MK-7205/D Étoile de la Forteresse (Nova Chargée / Garde)',
    },
    'CL-60': {
      name: "Étoile de la Lame d'Ombre",
      title: "Spéc. Astromancien : Étoile de la Lame d'Ombre",
      code: 'MK-7309/D',
      division: 'Div. Propulsion',
      fullCode: 'MK-7309/D // Div. Propulsion',
      concept: 'Mêlée Pure / Parade à la Lame / Ombres Synchronisées & Vortex',
      memo: "Châssis d'épéiste pur abandonnant fusils et boucliers au profit des parades à la lame et des frappes d'ombre.",
      desc: "Spécification d'épéiste hérétique de la Division Propulsion rejetant fusils et boucliers pour ne garder qu'un fourreau à la taille et un projecteur d'ombres synchronisées. Dévie les tirs d'une seule taille et fauche ses cibles de concert avec ses ombres.",
      flavor: "« Ni fusils, ni boucliers. Ne laissez que l'ombre qui tranche tout d'un seul coup. » (Div. Propulsion, Équipe Prototype Lame)",
      presetLabel: "MK-7309/D Étoile de la Lame d'Ombre (Mêlée Pure / Ombres / Vortex)",
    },
    'CL-61': {
      name: 'Étoile de la Calcination',
      title: "Spéc. Astromancien : Étoile de la Calcination",
      code: 'Σ-3104.C',
      division: 'Div. Circulation',
      fullCode: 'Σ-3104.C // Div. Circulation',
      concept: 'Sortie Thermique Extrême / Zones Thermiques de Corps Noir / Vol Thermique',
      memo: 'Châssis thermique extrême déployant des Zones Thermiques sur chaque dégât et volant de la Vie via les DPS Thermiques.',
      desc: "Châssis à sortie thermique extrême de la Division Circulation doté de quatre ailes radiateurs solaires et d'un cœur exposé. Convertit chaque frappe en Zone Thermique de corps noir, faisant fondre le champ de bataille lui-même.",
      flavor: "« Systèmes de refroidissement retirés. Élévation de tout le champ de bataille jusqu'à son point de fusion. » (Div. Circulation, Équipe Thermodynamique)",
      presetLabel: 'Σ-3104.C Étoile de la Calcination (Incinérateur / Corps Noir / Critique Thermique)',
    },
    'CL-62': {
      name: "Étoile de l'Inflexible",
      title: "Spéc. Astromancien : Étoile de l'Inflexible",
      code: 'Ω-3208.C',
      division: 'Div. Circulation',
      fullCode: 'Ω-3208.C // Div. Circulation',
      concept: 'Mise à l\'échelle Vie maximale / Cicatrice Mentale / Récupération Désespérée',
      memo: 'Châssis de survie colossal indexant ses dégâts sur sa Vie maximale et ses cumuls de Cicatrice Mentale.',
      desc: "Châssis colossal de la Division Circulation raccordant directement ses fissures structurelles à son amplificateur de sortie. Convertit sa masse brute et ses cicatrices en puissance de feu, atteignant sa régénération maximale au bord de l'effondrement.",
      flavor: "« La puissance grimpe plus il subit de dégâts ? Oui, c'est entièrement voulu. » (Div. Circulation, Équipe Bio-Blindage)",
      presetLabel: "Ω-3208.C Étoile de l'Inflexible (Vie maximale / Équivalence de Masse / Cicatrice Mentale)",
    },
    'CL-63': {
      name: 'Étoile du Renouveau',
      title: "Spéc. Astromancien : Étoile du Renouveau",
      code: 'Φ-3316.C',
      division: 'Div. Circulation',
      fullCode: 'Φ-3316.C // Div. Circulation',
      concept: 'Réparation Automatique / Zone Thermique de Sursoin / Cycle Toutes Charges',
      memo: 'Châssis de réparation autonome transformant le surplus de Réparation en immenses Zones Thermiques et en toutes les Charges.',
      desc: "Châssis de réparation autonome de la Division Circulation paré d'ailes nanocristallines et d'un halo dorsal rotatif. Canalise le surplus de récupération de Réparation en vastes Zones Thermiques environnantes, parachevant une boucle autonome d'attaque et de défense.",
      flavor: "« Si vous vous réparez plus vite que vous ne vous brisez, cela ne se distingue plus de l'immortalité. » (Div. Circulation, Équipe Nano-Régénération)",
      presetLabel: 'Φ-3316.C Étoile du Renouveau (Zone Thermique de Réparation / Toutes Charges)',
    },
  },
});

})(window.DanmakuProto = window.DanmakuProto || {});
