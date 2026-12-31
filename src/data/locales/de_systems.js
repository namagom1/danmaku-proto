// ============================================================
// German Locale Pack — Game Systems (UNDELIVERED 2232)
// Registers under DanmakuProto.i18n.registerLocale('de', 'systems', ...)
// ============================================================
(function (NS) {
'use strict';

if (!NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

// Shared formatters for frame implicits & unique mod fallback lookup
const IMPLICIT_FMTS = {
  moveSpeed: (v) => `${v}% erhöhte Bewegungsgeschwindigkeit`,
  dodgeCooldownEff: (v) => `${v}% erhöhte Ausweich-Abklingzeit-Erholungsrate`,
  dodgeInvuln: (v) => `${v}% erhöhte Ausweich-Unverwundbarkeit`,
  maxEnergy: (v) => `${v}% erhöhte max. Energie`,
  energyRegen: (v) => `${v}% erhöhte Energie-Erholung`,
  maxHp: (v) => `${v}% erhöhtes max. Leben`,
  lifeRegenPctPerSec: (v) => `Regeneriert ${v}% des max. Lebens pro Sekunde`,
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

NS.i18n.registerLocale('de', 'systems', {
  // ----------------------------------------------------------
  // Skill Tree Themes (SKILL_THEMES)
  // ----------------------------------------------------------
  themes: {
    gun_dodge: 'Automatikwaffe / Ausweichen',
    melee_parry: 'Nahkampf / Parieren',
    dot_sustain: 'DoT / Durchhaltevermögen / Erholung',
    boundary_12: 'Grenzachse 12 Uhr',
    boundary_4: 'Grenzachse 4 Uhr',
    boundary_8: 'Grenzachse 8 Uhr',
  },

  // ----------------------------------------------------------
  // Damage Types (DAMAGE_TYPES)
  // ----------------------------------------------------------
  damageTypes: {
    physical: 'Physisch',
    explosive: 'Explosiv',
    em: 'Elektromagnetisch',
    thermal: 'Thermisch',
  },

  // ----------------------------------------------------------
  // Core Attributes (ATTRIBUTE_DEFS)
  // ----------------------------------------------------------
  attributes: {
    calc: {
      label: 'Kalkulation',
      desc: '1% erhöhte Ausweich-Abklingzeit-Erholungsrate pro 5 / 1% erhöhte gesamte Angriffsgeschwindigkeit pro 10',
    },
    drive: {
      label: 'Antrieb',
      desc: '+5 max. Energie pro 5 / 1% erhöhte Energie-Erholung pro 10',
    },
    circ: {
      label: 'Zirkulation',
      desc: '+5 max. Leben pro 5 / 1% erhöhter Haltungsschaden pro 10',
    },
  },

  // ----------------------------------------------------------
  // Equipment Slots (EQUIP_SLOTS + main/sub)
  // ----------------------------------------------------------
  slots: {
    weapon1: 'Waffe 1',
    weapon2: 'Waffe 2',
    wing: 'Flügel',
    booster: 'Booster',
    core: 'Systemkern',
    main: 'Hauptwaffe',
    sub: 'Automatikwaffe',
  },

  slotShort: {
    weapon1: 'Waffe 1 (Haupt)',
    weapon2: 'Waffe 2 (Automatikwaffe)',
    wing: 'Flügel',
    booster: 'Booster',
    core: 'Systemkern',
  },

  // ----------------------------------------------------------
  // Main & Auto Gun Weapons (MAIN_WEAPON_CATALOG + EQUIPMENT_CATALOG)
  // ----------------------------------------------------------
  weapons: {
    saber: {
      name: 'Säbel (SABER)',
      shortName: 'Säbel',
      categoryLabel: 'Nahkampf (Haupt)',
      damageTypeLabel: 'Physischer Schaden',
      desc: '[Nahkampf / Hauptplatz] Entfesselt einen weiten Frontalhieb. Verursacht physischen Schaden. Fügt Gegnern im Bruch schweren Schaden zu.',
      flavor: '„Wenn die Klinge schartig wird, tauscht man sie aus. Entscheidend sind die Beine, die nachsetzen.“ (Antriebsabt. Prototyp-Notiz / vor 4.813.550 Tagen)',
    },
    beam: {
      name: 'Strahl (BEAM)',
      shortName: 'Strahl',
      categoryLabel: 'Hitzewaffe (Hauptplatz)',
      damageTypeLabel: 'Thermischer Schaden',
      desc: '[Hitzewaffe / Hauptplatz] Angriff gedrückt halten, um fortlaufend Energie zu verbrauchen und eine Hitzezone als Strahl in Richtung Mauszeiger oder anvisiertem Ziel zu projizieren. Gegner darin erleiden thermischen Schaden pro Sekunde, der beim Verlassen rasch abklingt.',
      flavor: '„Sobald das Visier sitzt, spielt Panzerungsstärke keine Rolle mehr.“ (Zirkulationsabt. Thermodynamik-Team / vor 4.813.210 Tagen)',
    },
    rifle: {
      name: 'Gewehr (RIFLE)',
      shortName: 'Gewehr',
      categoryLabel: 'Automatikwaffe',
      damageTypeLabel: 'Physischer Schaden',
      desc: '[Startwaffe / Automatikwaffe / Autofeuer] Feuert unabhängig von Zielerfassung oder Mauszeiger automatisch auf den nächsten Gegner. Verursacht physischen Schaden.',
      flavor: '„Die älteste, verlässlichste kinetische Munition. Sie lässt dich bis zum allerletzten Schuss nicht im Stich.“ (Wartungsleiter Tanimoto / vor 4.812.774 Tagen)',
    },
    missile_pod: {
      name: 'Rakete (MISSILE)',
      shortName: 'Rakete',
      categoryLabel: 'Automatikwaffe',
      damageTypeLabel: 'Explosiver Schaden',
      desc: '[Automatikwaffe / Autofeuer] Erfasst automatisch Gegner in Reichweite mit dem gesamten Magazin und feuert eine Salve ab (konzentriert alle Projektile auf einen einzelnen Gegner). Verursacht explosiven Schaden.',
      flavor: '„Den Lenkchip habe ich von Hand justiert. Geh gut damit um.“ (Jungmechaniker Morita / vor 4.813.041 Tagen)',
    },
    pulse_emitter: {
      name: 'Puls (PULSE)',
      shortName: 'Puls',
      categoryLabel: 'Automatikwaffe',
      damageTypeLabel: 'Elektromagnetischer Schaden',
      desc: '[Automatikwaffe / Autofeuer] Entlädt automatisch eine kreisförmige Schockwelle um deine Einheit, sobald Gegner in Reichweite gelangen. Verursacht elektromagnetischen Schaden.',
      flavor: '„Feuert man ihn auf kürzeste Distanz ab, wird das ganze Sichtfeld tiefblau. Trotzdem war er das Einzige, was diesen stählernen Veteranen zum Schweigen bringen konnte.“ (vor 3.910.204 Tagen)',
    },
  },

  // ----------------------------------------------------------
  // Frame Equipment (FRAME_EQUIPMENT_CATALOG + FRAME_IMPLICIT_DEFS)
  // ----------------------------------------------------------
  frames: {
    wing_std: {
      name: 'Flügel-Rahmen',
      shortName: 'Flügel',
      slotLabel: 'Flügel',
      categoryLabel: 'Flügel (Rahmen)',
      desc: 'Standard-Flügeleinheit zur Lageregelung und aerodynamischen Balance. Verbessert Mobilität und Kampfleistung über Ausrüstungs-Affixe.',
      flavor: '„Ein aerodynamischer Standardrahmen, gefräst, um unbemannten Testluftraum zu durchschneiden.“',
      implicitLabel: 'Bewegungsgeschwindigkeit / Ausweich-Abklingzeit-Erholungsrate',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeCooldownEff: IMPLICIT_FMTS.dodgeCooldownEff,
      },
    },
    wing_aero: {
      name: 'Aero-Klingenflügel',
      shortName: 'Aero-Flügel',
      slotLabel: 'Flügel',
      categoryLabel: 'Flügel (Rahmen)',
      desc: 'Gepfeilter Flügel für hochmobile Gefechte. Beinhaltet vielfältige Boni für Fähigkeitswerte.',
      flavor: '„In einer Orbitalanlage weht kein Wind, und doch beweist diese gepfeilte Kante, dass sich jemand noch an den Himmel erinnerte.“ (vor 4.812.600 Tagen)',
      implicitLabel: 'Bewegungsgeschwindigkeit / Ausweich-Unverwundbarkeit',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeInvuln: IMPLICIT_FMTS.dodgeInvuln,
      },
    },
    booster_std: {
      name: 'Schub-Booster',
      shortName: 'Booster',
      slotLabel: 'Booster',
      categoryLabel: 'Booster (Rahmen)',
      desc: 'Hochleistungs-Schubeinheit. Beinhaltet vielseitige Boni für Ausweichen, Energie-Zirkulation und Angriffsgeschwindigkeit.',
      flavor: '„Überhitzungs-Warnlampe? War mir zu hell, also habe ich sie abgeklebt.“ (Wartungsleiter Tanimoto / vor 4.812.415 Tagen)',
      implicitLabel: 'Max. Energie / Energie-Erholung',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    booster_ion: {
      name: 'Ionen-Antriebseinheit',
      shortName: 'Ionen-Booster',
      slotLabel: 'Booster',
      categoryLabel: 'Booster (Rahmen)',
      desc: 'Hocheffizienter Ionen-Booster. Rahmenausrüstung für langwierige Endgame-Gefechte.',
      flavor: '„Ein hocheffizientes Triebwerk für interplanetare Langstreckenflüge. Selbst nach ****** Tagen ist die Leistung nicht abgefallen.“',
      implicitLabel: 'Max. Energie / Energie-Erholung',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    core_std: {
      name: 'Systemkern',
      shortName: 'Systemkern',
      slotLabel: 'Systemkern',
      categoryLabel: 'Systemkern (Rahmen)',
      desc: 'Zentraler Kern, der Kalkulation, Zirkulation und Antrieb der Einheit vereint. Beinhaltet mehrere mächtige Boni.',
      flavor: '„Ein Zentralofen, der ursprünglich mit dem Herzschlag eines Piloten synchronisiert werden sollte. Jetzt pulsiert er einfach in Stille.“',
      implicitLabel: 'Max. Leben / Lebensregeneration pro Sek.',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
    core_quantum: {
      name: 'Quantenkern',
      shortName: 'Quantenkern',
      slotLabel: 'Systemkern',
      categoryLabel: 'Systemkern (Rahmen)',
      desc: 'Kalkulationskern der nächsten Generation. Kernausrüstung, die sämtliche Fähigkeiten des Rahmens anhebt.',
      flavor: '„Ein Quantenkern, geborgen aus dem Wrack eines ehemaligen Prüfers. Noch immer schwach warm.“ (vor 1.408.992 Tagen)',
      implicitLabel: 'Max. Leben / Lebensregeneration pro Sek.',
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
      name: 'Mehrfachschuss',
      summary: 'Löst einen zusätzlichen Angriff aus (Automatikwaffe: +1 Schuss / Hitzewaffe: Sekundärstrahl / Säbel: zusätzlicher Nahkampfangriff hinter dir).',
      flavor: '„Wenn ein Schuss nicht reicht, feuere zwei auf einmal. Simpel, und doch die stärkste rechnerische Antwort.“',
    },
    split: {
      name: 'Aufspaltung',
      summary: 'Feuert bei Treffer Mikroprojektile auf bis zu 3 nahe Gegner für 1/4 Schaden ab.',
      flavor: '„Beim Aufprall streuende Splitter erwiesen sich als ideal zum Säubern enger Testsektoren.“',
    },
    enlarge: {
      name: 'Vergrößerung L',
      summary: '75% mehr Angriffsbereich und Reichweite.',
      flavor: '„Eine Erweiterungseinheit, deren Leistungsbegrenzer-Stift mit der Zange herausgerissen wurde.“ (Wartungsleiter Tanimoto / vor 4.812.512 Tagen)',
    },
    small_enlarge: {
      name: 'Vergrößerung S',
      summary: '32% mehr Angriffsbereich und Reichweite.',
      flavor: '„Klein, aber unterschätze es nicht. Steck es in einen freien Platz, und deine Reichweite ist nicht wiederzuerkennen.“',
    },
    big_magazine: {
      name: 'Großmagazin L',
      summary: '45% mehr Magazingröße.',
      flavor: '„Zuführgurt klemmt? Hau einmal drauf, dann läuft er wieder.“ (vor 4.812.660 Tagen)',
    },
    mini_magazine: {
      name: 'Großmagazin S',
      summary: '20% mehr Magazingröße.',
      flavor: '„Ein im Feld modifiziertes, grob angeschweißtes Ersatzmagazin.“',
    },
    fast_reload: {
      name: 'Schnellladen L',
      summary: '45% mehr Nachladegeschwindigkeit.',
      flavor: '„Auswurffedern verdoppelt. Wenn da ein Finger dazwischenkommt, ist der Knochen durch.“',
    },
    quick_reload: {
      name: 'Schnellladen S',
      summary: '20% mehr Nachladegeschwindigkeit.',
      flavor: '„In Prüfungen hohen Rangs ist selbst ein Sekundenbruchteil beim Nachladen tödlich.“',
    },
    smooth: {
      name: 'Geschmeidig',
      summary: '20% mehr Angriffsgeschwindigkeit.',
      flavor: '„Eine Schmierstoff-Spezifikation von vor ****** Tagen. Irgendwie gleitet sie noch wie fabrikneu.“',
    },
    impact: {
      name: 'Einschlag',
      summary: 'Mehr Schaden (S: 12% / M: 26% / L: 45%).',
      flavor: '„Jeder überflüssige Schaltkreis entfernt, zurück bleibt ein massiver Block reiner Zerstörungskraft.“',
    },
    crusher: {
      name: 'Brecher',
      summary: '40% mehr Haltungsschaden / 30% mehr Bruch-Multiplikator.',
      flavor: '„Ein Durchbruchsmodul, ausschließlich entwickelt, um das Blocken von Einheit 21 (STEEL) zu sprengen.“ (vor 3.420.115 Tagen)',
    },
    condenser: {
      name: 'Kondensator',
      summary: 'Weniger Energiekosten (S: 12% / M: 26% / L: 45%).',
      flavor: '„Der ganze Stolz der Zirkulationsabteilung, der Abwärme und Überschussstrom zurückgewinnt.“',
    },
    catalyst: {
      name: 'Katalysator',
      summary: '50% mehr Statusleiden-Chance / 30% mehr Statusleiden-Aufbaueffizienz.',
      flavor: '„Ein gefährlicher Katalysator, der Strukturermüdung um ein Vielfaches beschleunigt. Mit Vorsicht handhaben.“',
    },
    overclock: {
      name: 'Übertaktung',
      summary: '28% mehr Schaden / 10% mehr Angriffsgeschwindigkeit.',
      flavor: '„Dauerhaft auf 140% Nenntakt betrieben. Wenn Rauch aufsteigt, hast du ein gutes Exemplar erwischt.“',
    },
    velocity: {
      name: 'Geschwindigkeit',
      summary: '26% mehr Schaden / 35% mehr Projektilgeschwindigkeit.',
      flavor: '„Mündungsgeschwindigkeit ist König. Feuert man schnell genug, durchbohrt man sie, noch bevor ihr Ausweichalgorithmus reagiert.“ (Kalkulationsabt. Feuerkraft-Team / vor 4.813.102 Tagen)',
    },
    thermal_core: {
      name: 'Thermalkern',
      summary: '32% mehr thermischer Schaden / 15% mehr Hitzezonen-Breite.',
      flavor: '„Ein Hochtemperatur-Modul, abgeleitet aus den Kern-Bauplänen von Einheit 17 (HEATER).“',
    },
    inferno: {
      name: 'Inferno',
      summary: '35% mehr Beschleunigung des thermischen Schadens / +0,8s Dauer des thermischen Schadens.',
      flavor: '„Einmal entzündet, erlischt die Glut nicht, bis das Ziel zu Asche zerfallen ist.“',
    },
    meltdown: {
      name: 'Kernschmelze',
      summary: 'Verursacht Kernschmelze (22% mehr erlittenen Schaden) bei Gegnern, die thermischen Schaden erleiden / 18% mehr thermischer Schaden.',
      flavor: '„Ein verbotenes Thermalkontrollelement, das Schmelzpunktdaten von Panzerungen in Echtzeit umschreibt.“',
    },
    heatsink: {
      name: 'Kühlkörper',
      summary: '28% weniger Hitzewaffen-Energiekosten / 12% mehr Reichweite.',
      flavor: '„Leite wenigstens die Hitze am Griff ab, sonst schmilzt der gesamte Rahmen.“',
    },
    precision: {
      name: 'Präzision',
      summary: '60% mehr kritische Trefferchance.',
      flavor: '„Ein Schwachstellen-Analysechip, der kritische Zielkoordinaten in 0,001 Sekunden berechnet.“',
    },
    deadly_edge: {
      name: 'Tödliche Klinge',
      summary: '35% mehr kritischer Multiplikator.',
      flavor: '„Ein Antriebs-Aufsatz, der die Schockwelle im Augenblick eines Schwachstellentreffers weiter verstärkt.“',
    },
    pinpoint: {
      name: 'Punktgenau',
      summary: '+2,5% Basis-Kritische Trefferchance / 20% mehr kritischer Multiplikator.',
      flavor: '„Ein Präzisions-Zielkern, extrahiert aus den Gefechtsübungsdaten von Einheit 88 (SHOOTING STAR).“ (vor 418.100 Tagen)',
    },
  },

  // ----------------------------------------------------------
  // MOD Filter Categories (MOD_FILTER_CATEGORIES)
  // ----------------------------------------------------------
  modCategories: {
    all: 'Alle',
    damage: 'Angriff / Haltung',
    speed_area: 'Tempo / Bereich',
    ammo: 'Magazin / Nachladen / Energie',
    thermal: 'Hitzewaffe (Thermisch / Kernschmelze / Beschl.)',
    special: 'Spezial (Mehrfachschuss / Aufspaltung / Statusleiden)',
  },

  // ----------------------------------------------------------
  // MOD Effect Labels (MOD_EFFECT_LABELS + IRREGULAR_INVERT_POOL)
  // ----------------------------------------------------------
  modEffectLabels: {
    damageMorePct: 'Schaden',
    attackSpeedMorePct: 'Angriffsgeschwindigkeit',
    areaMorePct: 'Angriffsbereich',
    rangeMorePct: 'Reichweite',
    bulletSpeedMorePct: 'Projektilgeschwindigkeit',
    magazineMorePct: 'Magazingröße',
    reloadSpeedMorePct: 'Nachladegeschwindigkeit',
    postureMorePct: 'Haltungsschaden',
    breakDamageMorePct: 'Bruch-Multiplikator',
    energyCostLessPct: 'Energiekosten',
    thermalDamageMorePct: 'Thermischer Schaden',
    heatWidthMorePct: 'Hitzezonen-Breite',
    heatSpeedMorePct: 'Beschleunigung des thermischen Schadens',
    heatEnergyCostLessPct: 'Hitzewaffen-Energiekosten',
    heatDecayBonusSec: 'Dauer des thermischen Schadens',
    meltdownVulnPct: 'Erlittener Kernschmelze-Schaden',
    ailmentChanceMorePct: 'Statusleiden-Chance',
    ailmentBuildupMorePct: 'Statusleiden-Aufbaueffizienz',
    critChanceMorePct: 'Kritische Trefferchance',
    critMultMorePct: 'Kritischer Multiplikator',
    baseCritChanceAddPct: 'Basis-Kritische Trefferchance',
  },

  // ----------------------------------------------------------
  // Crafting Patches (PATCH_CATALOG — all 5 entries)
  // ----------------------------------------------------------
  patches: {
    modify: {
      name: 'Neuroll-Patch',
      shortName: 'Neuroll',
      desc: 'Ersetzt das gewählte Affix durch einen anderen Affix-Typ, behält jedoch dessen Rang bei.',
      detail: 'Behält den aktuellen Rang bei und würfelt das Affix auf einen anderen zulässigen Typ neu.',
      flavor: '„Gefällt dir eine Eigenschaft nicht? Schreib sie um. Die Datenblätter liest sowieso niemand mehr.“ (Wartungsleiter Tanimoto / vor 4.812.110 Tagen)',
    },
    adjust: {
      name: 'Justier-Patch',
      shortName: 'Justier',
      desc: 'Würfelt den Zahlenwert des gewählten Affixes neu aus, während Rang und Typ erhalten bleiben.',
      detail: 'Behält Rang und Affix-Typ bei und würfelt den Wert innerhalb der Rangspanne neu.',
      flavor: '„Derselbe Schaltkreis, und doch kann ein einziger Klecks Lötzinn die Leistung um ein paar Prozent steigern.“ (vor 4.812.308 Tagen)',
    },
    improve: {
      name: 'Upgrade-Patch',
      shortName: 'Upgrade',
      desc: 'Hat eine Chance, das gewählte Affix um 1 Rang zu erhöhen. Höhere Chance auf niedrigeren Rängen. Kann bis auf Rang 1 aufwerten.',
      detail: 'Wertet das gewählte Affix bei Erfolg um 1 Rang auf (bis Rang 1).',
      flavor: '„Ein Notfall-Patch, um einen Schaltkreis gewaltsam auf eine höhere Spezifikationsstufe zu heben. Heul nicht, wenn es schiefgeht.“ (vor 4.811.940 Tagen)',
    },
    add: {
      name: 'Zusatz-Patch',
      shortName: 'Zusatz',
      desc: 'Hat eine Chance, der Ausrüstung 1 neues Affix hinzuzufügen. Höhere Chance bei weniger Affixen. Kann bis zu 6 Affixe hinzufügen.',
      detail: 'Fügt bei Erfolg 1 neues zufälliges Affix hinzu (bis zu 6 Affixe insgesamt).',
      flavor: '„Wenn ein Anschluss frei ist, belege ihn. Den Luxus leerer Plätze hatten wir nie.“ (vor 4.812.005 Tagen)',
    },
    expand: {
      name: 'Erweiterungs-Patch',
      shortName: 'Erweiterung',
      desc: 'Hat eine Chance, einer Waffe 1 MOD-Zelle hinzuzufügen. Höhere Chance bei weniger Zellen. Kann bis auf 12 Zellen erweitern.',
      detail: 'Schaltet bei Erfolg 1 zusätzliche Zelle auf einem Waffen-MOD-Brett frei (bis zu 12 Zellen insgesamt).',
      flavor: '„Garantie? Längst abgelaufen. Bring nur Rahmen zurück, die das Aufstemmen der dritten Reihe überleben.“ (Wartungsleiter Tanimoto / vor 4.811.880 Tagen)',
    },
  },

  // ----------------------------------------------------------
  // Equipment Affixes (EQUIP_AFFIX_POOL — all 48 entries)
  // ----------------------------------------------------------
  affixes: {
    localBaseDamagePct: { label: 'Basis-Angriffskraft', fmt: (v) => `+${v}% Basis-Angriffskraft` },
    localBaseSpeedPct: { label: 'Basis-Angriffsgeschwindigkeit', fmt: (v) => `+${v}% Basis-Angriffsgeschwindigkeit` },
    maxHp: { label: 'Max. Leben', fmt: (v) => `${v}% erhöhtes max. Leben` },
    maxEnergy: { label: 'Max. Energie', fmt: (v) => `${v}% erhöhte max. Energie` },
    energyRegen: { label: 'Energie-Erholung', fmt: (v) => `${v}% erhöhte Energie-Erholung` },
    allDamage: { label: 'Gesamtschaden', fmt: (v) => `${v}% erhöhter Gesamtschaden` },
    meleeDamage: { label: 'Nahkampfschaden', fmt: (v) => `${v}% erhöhter Nahkampfschaden` },
    gunDamage: { label: 'Automatikwaffen-Schaden', fmt: (v) => `${v}% erhöhter Automatikwaffen-Schaden` },
    rifleDamage: { label: 'Gewehr-Schaden', fmt: (v) => `${v}% erhöhter Gewehr-Schaden` },
    missileDamage: { label: 'Raketen-Schaden', fmt: (v) => `${v}% erhöhter Raketen-Schaden` },
    pulseDamage: { label: 'Puls-Schaden', fmt: (v) => `${v}% erhöhter Puls-Schaden` },
    thermalDamage: { label: 'Thermischer Schaden', fmt: (v) => `${v}% erhöhter thermischer Schaden` },
    physicalDamage: { label: 'Physischer Schaden', fmt: (v) => `${v}% erhöhter physischer Schaden` },
    explosiveDamage: { label: 'Explosiver Schaden', fmt: (v) => `${v}% erhöhter explosiver Schaden` },
    emDamage: { label: 'Elektromagnetischer Schaden', fmt: (v) => `${v}% erhöhter elektromagnetischer Schaden` },
    allAttackSpeed: { label: 'Gesamte Angriffsgeschwindigkeit', fmt: (v) => `${v}% erhöhte gesamte Angriffsgeschwindigkeit` },
    gunAttackSpeed: { label: 'Automatikwaffen-Angriffsgeschwindigkeit', fmt: (v) => `${v}% erhöhte Automatikwaffen-Angriffsgeschwindigkeit` },
    meleeSpeed: { label: 'Nahkampf-Angriffsgeschwindigkeit', fmt: (v) => `${v}% erhöhte Nahkampf-Angriffsgeschwindigkeit` },
    allAttackArea: { label: 'Gesamter Angriffsbereich', fmt: (v) => `${v}% erhöhter gesamter Angriffsbereich` },
    meleeRange: { label: 'Nahkampf-Reichweite', fmt: (v) => `${v}% erhöhte Nahkampf-Reichweite` },
    meleeArc: { label: 'Nahkampf-Winkel', fmt: (v) => `${v}% erhöhter Nahkampf-Winkel` },
    gunRange: { label: 'Automatikwaffen-Reichweite', fmt: (v) => `${v}% erhöhte Automatikwaffen-Reichweite` },
    gunArea: { label: 'Automatikwaffen-Angriffsbereich', fmt: (v) => `${v}% erhöhter Automatikwaffen-Angriffsbereich` },
    allProjectileSpeed: { label: 'Gesamte Projektilgeschwindigkeit', fmt: (v) => `${v}% erhöhte gesamte Projektilgeschwindigkeit` },
    magazineSize: { label: 'Magazingröße', fmt: (v) => `${v}% erhöhte Magazingröße` },
    reloadSpeed: { label: 'Nachladegeschwindigkeit', fmt: (v) => `${v}% erhöhte Nachladegeschwindigkeit` },
    freeAmmoChancePct: { label: 'Chance auf Munitionsersparnis', fmt: (v) => `${v}% Chance, keine Munition zu verbrauchen` },
    instantReloadChancePct: { label: 'Sofort-Nachladechance', fmt: (v) => `${v}% Chance auf sofortiges Nachladen` },
    postureDamage: { label: 'Haltungsschaden', fmt: (v) => `${v}% erhöhter Haltungsschaden` },
    breakDamageMult: { label: 'Bruch-Multiplikator', fmt: (v) => `${v}% erhöhter Bruch-Multiplikator` },
    dodgeCooldownEff: { label: 'Ausweich-Abklingzeit-Erholungsrate', fmt: (v) => `${v}% erhöhte Ausweich-Abklingzeit-Erholungsrate` },
    dodgeInvuln: { label: 'Ausweich-Unverwundbarkeit', fmt: (v) => `${v}% erhöhte Ausweich-Unverwundbarkeit` },
    moveSpeed: { label: 'Bewegungsgeschwindigkeit', fmt: (v) => `${v}% erhöhte Bewegungsgeschwindigkeit` },
    shieldDiameter: { label: 'Schilddurchmesser', fmt: (v) => `+${v} Schilddurchmesser` },
    dmgReductionPct: { label: 'Schadensreduktion', fmt: (v) => `+${v}% Schadensreduktion` },
    lifeRegenPctPerSec: { label: 'Lebensregeneration pro Sek.', fmt: (v) => `Regeneriert ${v}% des max. Lebens pro Sekunde` },
    repairHealAmount: { label: 'Reparatur-Erholung', fmt: (v) => `${v}% erhöhte Reparatur-Erholung` },
    meleeLeechPct: { label: 'Nahkampf-Lebensraub', fmt: (v) => `Entzieht ${v}% des Nahkampfschadens als Leben` },
    ailmentAvoidChancePct: { label: 'Statusleiden-Vermeidung', fmt: (v) => `+${v}% Statusleiden-Vermeidung` },
    ailmentThresholdIncPct: { label: 'Statusleiden-Schwelle', fmt: (v) => `${v}% erhöhte Statusleiden-Schwelle` },
    traumaChancePct: { label: 'Trauma-Chance', fmt: (v) => `+${v}% Trauma-Chance` },
    magnetChancePct: { label: 'Magnetisiert-Chance', fmt: (v) => `+${v}% Magnetisiert-Chance` },
    aftershockChancePct: { label: 'Nachbeben-Chance', fmt: (v) => `+${v}% Nachbeben-Chance` },
    critChance: { label: 'Kritische Trefferchance', fmt: (v) => `${v}% erhöhte kritische Trefferchance` },
    critMultiplier: { label: 'Kritischer Multiplikator', fmt: (v) => `${v}% erhöhter kritischer Multiplikator` },
    attrCalc: { label: 'Kalkulation', fmt: (v) => `+${v} Kalkulation` },
    attrDrive: { label: 'Antrieb', fmt: (v) => `+${v} Antrieb` },
    attrCirc: { label: 'Zirkulation', fmt: (v) => `+${v} Zirkulation` },
  },

  // ----------------------------------------------------------
  // Mission Key Downsides (KEY_DOWNSIDE_POOL — all 16 entries)
  // ----------------------------------------------------------
  keyDownsides: {
    enemyHpPct: { label: 'Gegner-Leben', fmt: (v) => `+${v}% Gegner-Leben` },
    enemyDamagePct: { label: 'Gegner-Schaden', fmt: (v) => `+${v}% Gegner-Schaden` },
    enemyPosturePct: { label: 'Gegner-Haltung', fmt: (v) => `+${v}% Gegner-Haltung` },
    enemySpawnPct: { label: 'Gegner-Spawnmenge & -Rate', fmt: (v) => `+${v}% Gegner-Spawnmenge & -Rate` },
    enemyAilmentPct: {
      label: 'Gegner-Statusleiden-Chance & Aufbaueffizienz',
      fmt: (v) => {
        const buildup = Math.min(500, Math.round((Number(v) * 500) / 55));
        return `+${v}% Gegner-Statusleiden-Chance / +${buildup}% Aufbaueffizienz`;
      },
    },
    enemySpeedPct: { label: 'Gegner-Bewegungs- & Projektilgeschwindigkeit', fmt: (v) => `+${v}% Gegner-Bewegungs- & Projektilgeschwindigkeit` },
    enemyDrAddPct: { label: 'Gegner-Schadensreduktion', fmt: (v) => `+${v}% Gegner-Schadensreduktion` },
    enemyCritChancePct: { label: 'Gegnerische kritische Trefferchance', fmt: (v) => `${v}% erhöhte gegnerische kritische Trefferchance` },
    enemyCritMultAddPct: { label: 'Gegnerischer kritischer Multiplikator', fmt: (v) => `+${v}% gegnerischer kritischer Multiplikator` },
    playerDamageLessPct: { label: 'Weniger Spielerschaden', fmt: (v) => `${v}% weniger Spielerschaden` },
    playerDamageTakenMorePct: { label: 'Mehr erlittener Spielerschaden', fmt: (v) => `${v}% mehr erlittener Spielerschaden` },
    playerGuardRateSubPct: { label: 'Verringerte Spieler-Blockrate', fmt: (v) => `-${v}% Spieler-Blockrate` },
    playerDrSubPct: { label: 'Verringerte Spieler-Schadensreduktion', fmt: (v) => `-${v}% Spieler-Schadensreduktion` },
    playerBreakMultLessPct: { label: 'Weniger Spieler-Bruch-Multiplikator', fmt: (v) => `${v}% weniger Spieler-Bruch-Multiplikator` },
    playerRecoveryLessPct: { label: 'Weniger Spieler-Lebenserholung', fmt: (v) => `${v}% weniger Spieler-Lebenserholung` },
    playerCritChanceLessPct: { label: 'Weniger kritische Trefferchance (Spieler)', fmt: (v) => `${v}% weniger kritische Trefferchance (Spieler)` },
  },

  // ----------------------------------------------------------
  // Mission Key Upsides (KEY_UPSIDE_POOL — all 17 entries)
  // ----------------------------------------------------------
  keyUpsides: {
    modDropPct: { label: 'MOD-Beuterate', fmt: (v) => `+${v}% MOD-Beuterate` },
    goldGainPct: { label: 'Goldgewinn', fmt: (v) => `+${v}% Goldgewinn` },
    equipDropPct: { label: 'Ausrüstungs-Beuterate', fmt: (v) => `+${v}% Ausrüstungs-Beuterate` },
    xpGainPct: { label: 'EP-Gewinn', fmt: (v) => `+${v}% EP-Gewinn` },
    patchDropPct: { label: 'Patch-Gewinn', fmt: (v) => `+${v}% Patch-Gewinn` },
    keyDropPct: { label: 'Schlüssel-Gewinn', fmt: (v) => `+${v}% Schlüssel-Gewinn` },
    playerDamagePct: { label: 'Spielerschaden', fmt: (v) => `${v}% erhöhter Spielerschaden` },
    playerAttackSpeedPct: { label: 'Spieler-Angriffsgeschwindigkeit', fmt: (v) => `${v}% erhöhte Spieler-Angriffsgeschwindigkeit` },
    playerMaxHpPct: { label: 'Spieler max. Leben', fmt: (v) => `${v}% erhöhtes max. Spieler-Leben` },
    playerMoveSpeedPct: { label: 'Spieler-Bewegungsgeschwindigkeit', fmt: (v) => `${v}% erhöhte Spieler-Bewegungsgeschwindigkeit` },
    playerCritChancePct: { label: 'Kritische Trefferchance (Spieler)', fmt: (v) => `${v}% erhöhte kritische Trefferchance (Spieler)` },
    playerCritMultAddPct: { label: 'Kritischer Multiplikator (Spieler)', fmt: (v) => `+${v}% kritischer Multiplikator (Spieler)` },
    enemyHpLessPct: { label: 'Weniger Gegner-Leben', fmt: (v) => `${v}% weniger Gegner-Leben` },
    enemyDamageLessPct: { label: 'Weniger Gegner-Schaden', fmt: (v) => `${v}% weniger Gegner-Schaden` },
    enemyPostureLessPct: { label: 'Weniger Gegner-Haltung', fmt: (v) => `${v}% weniger Gegner-Haltung` },
    enemySpeedLessPct: { label: 'Weniger Gegner-Bewegungs- & Projektilgeschwindigkeit', fmt: (v) => `${v}% weniger Gegner-Bewegungs- & Projektilgeschwindigkeit` },
    enemyCritChanceLessPct: { label: 'Weniger gegnerische kritische Trefferchance', fmt: (v) => `${v}% weniger gegnerische kritische Trefferchance` },
  },

  // ----------------------------------------------------------
  // Unique Equipment (UNIQUE_EQUIPMENT_CATALOG — all 24 entries)
  // ----------------------------------------------------------
  uniques: {
    // ---- Saber (3) ----
    uniq_saber_nova: {
      name: 'Typ-0 Sonnenhammer',
      subtitle: 'Einzigartiger Säbel',
      categoryLabel: 'Säbel (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Allein beim Anheben kreischt die Ellbogenhydraulik. Aber unter dem Stern der Festung muss man ihn nicht einmal schwingen – einfach aufladen und fallen lassen.“ (Antriebsabt. Schwerpanzer-Team / Prototyp-Spez., Tag 12 der Lieferverzögerung)',
      mods: {
        localBaseSpeedPct: () => '90% verringerte Basis-Angriffsgeschwindigkeit',
        localBaseDamagePct: (v) => `${v}% erhöhte Basis-Angriffskraft`,
      },
    },
    uniq_saber_dump: {
      name: 'Kafkas Teedose',
      subtitle: 'Einzigartiger Säbel',
      categoryLabel: 'Säbel (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein leichter Griff, gefräst aus einer Dose, die im Wartungsaufenthaltsraum liegen geblieben war. Die Klinge ist papierdünn, doch mehr als ausreichend, um den Auslöser für eine Vollmagazin-Entladung zu betätigen. – Selbst auf jener Welt ist die Gewohnheit, um drei Uhr nachmittags Tee aufzugießen, wohl längst verschwunden.“',
      mods: {
        meleeEnergyCostRedPct: (v) => `${v}% verringerte Nahkampfangriff-Energiekosten`,
        localBaseDamagePct: () => '90% verringerte Basis-Angriffskraft',
      },
    },
    uniq_saber_dual: {
      name: 'Zephalx',
      subtitle: 'Einzigartiger Säbel',
      categoryLabel: 'Säbel (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Nachdem ein entnervter Ingenieur Gefechtsübungsdaten sah, in denen Einheit 21 (STEEL) sich an beide Arme Klingen schnallte, entwarf er diese Halterung für den linken Arm. Am Rand des Bauplans steht gekritzelt: ‚Für Menschen unmöglich, aber diese Maschinen können die Klingen kreuzen.‘“',
      mods: {
        canEquipInGunSlot: () => 'Kann im Automatikwaffen-Platz ausgerüstet werden',
      },
    },

    // ---- Rifle (3) ----
    uniq_rifle_th: {
      name: 'Kadenz-Abzug',
      subtitle: 'Einzigartiges Gewehr',
      categoryLabel: 'Gewehr (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Mit jedem Druck auf den Abzug pulsiert der Rückstoßkontrollchip zweimal. ‚Der Himmel am Zielort ist weit – legt einen dichten Feuervorhang!‘ Der junge Ingenieur der Kalkulationsabteilung, der das lachend sagte, erreichte das letzte Evakuierungsshuttle nie.“',
      mods: {
        triggerHappyGainAdd: (v) => `+${v} erhaltener Stapel Schießwut`,
      },
    },
    uniq_rifle_scar: {
      name: 'Schnürsenkel des Märzhasen',
      subtitle: 'Einzigartiges Gewehr',
      categoryLabel: 'Gewehr (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein nicht genehmigter Pufferlauf, der die Verstärkung des Schmerz-Emulationskreises halbiert. Nachdem Mechaniker Morita einen Blick auf die Baupläne des Unbeugsamkeits-Rahmens geworfen hatte, schrieb er in sein Logbuch: ‚Zumindest den Schmerz, auf sich selbst zu schießen, wollte ich lindern.‘“',
      mods: {
        mentalScarSelfDmgLessPct: (v) => `${v}% weniger Selbstschaden durch Seelennarbe`,
      },
    },
    uniq_rifle_bounce: {
      name: 'Quoribell',
      subtitle: 'Einzigartiges Gewehr',
      categoryLabel: 'Gewehr (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Die Schotten des versiegelten Testsektors sollten Querschläger eigentlich absorbieren. Während die Geschosse mit jedem Abpraller schneller wurden, murmelte Einheit 09 (SENTINEL): ‚Ein Kasten-Garten ohne Fluchtweg.‘“',
      mods: {
        rifleBounceDmgMorePct: (v) => `${v}% mehr Schaden jedes Mal, wenn ein Gewehrgeschoss vom Bildschirmrand abprallt`,
        rifleBounceSpeedMorePct: (v) => `${v}% mehr Projektilgeschwindigkeit jedes Mal, wenn ein Gewehrgeschoss vom Bildschirmrand abprallt`,
      },
    },

    // ---- Missile (3) ----
    uniq_missile_aftershock: {
      name: 'Nachbeben-Gesetz-04',
      subtitle: 'Einzigartige Rakete',
      categoryLabel: 'Rakete (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Noch bevor die erste Schockwelle verebbt, greift das nächste Zündsignal ein. Beschädigte Datenpakete behaupteten, das ‚Erste Beben‘, das die Küstenstädte der Heimatwelt versenkte, sei genau so ohne Pause weiter gerollt.“',
      mods: {
        aftershockCooldownRedSec: (v) => `-${Number(v).toFixed(1)}s Nachbeben-Abklingzeit`,
      },
    },
    uniq_missile_mirage: {
      name: 'Briefkasten der Abenddämmerung',
      subtitle: 'Einzigartige Rakete',
      categoryLabel: 'Rakete (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Eine modifizierte Werferkapsel, deren Nachbildprojektor gewaltsam in der Leistung verdoppelt wurde. Einheit 14 (MISSILE MAN) lachte, als er das Magazin einrasten ließ: ‚Lebhafter, als allein zu feuern – selbst wenn es Feuerwerk ohne verbleibende Adresse ist.‘“',
      mods: {
        mirageMaxAdd: (v) => `+${v} max. Trugbilder`,
      },
    },
    uniq_missile_freeammo: {
      name: 'Valnera',
      subtitle: 'Einzigartige Rakete',
      categoryLabel: 'Rakete (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Eine Molekular-Rekonstruktionseinheit dupliziert den Gefechtskopf im Augenblick des Hülsenauswurfs. Vier Millionen Tage seit dem letzten Versorgungsschiff – dies ist ein winziges Fragment dafür, weshalb die Magazine von Arsenal-2232 niemals leerlaufen.“',
      mods: {
        freeAmmoChancePctUnique: (v) => `${v}% Chance, keine Munition zu verbrauchen`,
      },
    },

    // ---- Pulse (3) ----
    uniq_pulse_one: {
      name: 'Einzelschuss-Überkritisch',
      subtitle: 'Einzigartiger Puls',
      categoryLabel: 'Puls (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein gefährlicher Pulsemitter, bei dem sämtliche Kondensatoren für eine einzige Entladung in Reihe geschaltet sind. Am Bauplanrand gekritzelt: ‚Beende es vor dem zweiten Schuss. Auf der Heimatwelt kam niemand je zu einem zweiten Schuss.‘“',
      mods: {
        localBaseDamagePct: (v) => `${v}% erhöhte Basis-Angriffskraft`,
        localMagazineFixed1: () => 'Magazingröße beträgt 1',
      },
    },
    uniq_pulse_crit: {
      name: 'Gläsernes Goldfischbecken',
      subtitle: 'Einzigartiger Puls',
      categoryLabel: 'Puls (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Seine Präzision auf Schwachstellen ist makellos, doch jede überschüssige Zerstörungskraft verpufft in elektromagnetischer Interferenz. ‚Licht zum Aufhalten, nicht zum Vernichten‘ – das Relikt einer Spezifikation der einstigen Stadtwache der Heimatwelt.“',
      mods: {
        uniqueCritChanceIncPct: (v) => `${v}% erhöhte kritische Trefferchance`,
        uniqueCritMultLocked100: () => 'Kritischer Multiplikator beträgt 100%',
      },
    },
    uniq_pulse_lastround: {
      name: 'Megidron',
      subtitle: 'Einzigartiger Puls',
      categoryLabel: 'Puls (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„So gebaut, dass das Sicherheitsventil beim allerletzten Schuss physisch durchbrennt. Einheit 42 (COMPRESSOR) sagte leise: ‚Sterne wie Waffen leuchten am hellsten kurz vor ihrem Ende.‘“',
      mods: {
        localLastRoundDmgMorePct: (v) => `${v}% mehr Schaden mit dieser Waffe, wenn noch 1 Schuss verbleibt`,
      },
    },

    // ---- Beam (3) ----
    uniq_beam_leech: {
      name: 'Blutroter Thermalofen',
      subtitle: 'Einzigartiger Strahl',
      categoryLabel: 'Strahl (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein verbotener Kern der Zirkulationsabteilung, der Strahlungswärme schmelzender Ziele abschöpft und direkt in die Panzerungsreparatur einspeist. ‚Wenn sie unsere Wärme stehlen, stehlen wir sie zurück‘ – eine letzte Hoffnung für eine gefrorene Welt.“',
      mods: {
        uniqueHeatLeechHighestPct: (v) => `Stellt Leben in Höhe von ${v}% deines höchsten aktiven thermischen Schadens wieder her`,
      },
    },
    uniq_beam_accel: {
      name: 'Sodawasser des Vergessens',
      subtitle: 'Einzigartiger Strahl',
      categoryLabel: 'Strahl (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein buchstäblicher Einweg-Emitter, der statt Kühlmittel Hochdruck-Reagenz direkt in den Kern einspritzt. Einheit 17 (HEATER) lächelte zufrieden: ‚In einem Augenblick auszubrennen ist doch auch nicht schlecht.‘“',
      mods: {
        localHeatSpeedMorePct: (v) => `${v}% mehr Beschleunigung des thermischen Schadens mit dieser Waffe`,
        localHeatEnergyCostIncPct: (v) => `${v}% erhöhte Energiekosten`,
      },
    },
    uniq_beam_incin: {
      name: 'Sulforia',
      subtitle: 'Einzigartiger Strahl',
      categoryLabel: 'Strahl (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Eine ketzerische Linse, die Quantenkern-Fluktuationen in den Einäscherungskreis rückkoppelt. Ein Ingenieur der Zirkulationsabteilung schloss das Protokoll mit einer letzten Notiz: ‚Sie trifft exakt die Wellenlänge des letzten karminroten Himmels der Heimatwelt.‘“',
      mods: {
        heatCritGrantsIncinerator: () => 'Erhalte einen Stapel Einäscherer bei einem kritischen Treffer mit thermischem Schaden',
      },
    },

    // ---- Wing (3) ----
    uniq_wing_phantom: {
      name: 'Leere-lesende Flügel',
      subtitle: 'Einzigartige Flügel',
      categoryLabel: 'Flügel (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Täuschungsflügel, die Phantomsperrfeuer auf lokale Sensoren projizieren und dem Rahmen vorgaukeln, jedes Ausweichen sei ein haarscharfes Entkommen. Eine Hälfte von Einheit 33 (TWIN) spottete: ‚Einen Fehlschlag in einen Triumph umzudeuten – wie überaus menschlich.‘“',
      mods: {
        dodgeCountsAsEvade: () => 'Ausweichen zählt als Entgehen eines gegnerischen Angriffs',
      },
    },
    uniq_wing_breakwave: {
      name: 'Weißer Schirm des Mai',
      subtitle: 'Einzigartige Flügel',
      categoryLabel: 'Flügel (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Prototyp-Flügel, die den Druckunterschied beim Hindurchgleiten durch Feindfeuer in eine elektromagnetische Zertrümmerungswelle umwandeln. Die Zielwelt kannte einst eine Regenzeit; auf Archivaufnahmen spannten Menschen weiße Schirme auf und blickten zum Himmel.“',
      mods: {
        evadeBreakWave: () => 'Beim Entgehen eines gegnerischen Angriffs wird eine Schockwelle (300px Basisradius) um dich ausgesandt, die getroffene Gegner in den Bruch versetzt',
      },
    },
    uniq_wing_uturn: {
      name: 'Ägis-Schleier',
      subtitle: 'Einzigartige Flügel',
      categoryLabel: 'Flügel (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Flügel, die Bremsträgheit im Raum verankern und zwei Sekunden lang eine unnachgiebige Wand einätzen. Leiter Tanimoto spendete seltenes Lob: ‚Eine panische Kehrtwende in einen Konter zu verwandeln – das Meisterwerk eines Feiglings.‘“',
      mods: {
        uTurnParryBarrier: () => 'Errichtet bei einer Kehrtwende 2s lang eine kurze Bogenbarriere mit Parieren-Eigenschaften (3s Abklingzeit)',
      },
    },

    // ---- Booster (3) ----
    uniq_booster_no_dodge: {
      name: 'Unbeweglicher Kern: Ewige Schleife',
      subtitle: 'Einzigartiger Booster',
      categoryLabel: 'Booster (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein wahnwitziges Triebwerk, das sämtliche Not-Ausweichdüsen entfernt, um in den Hohlraum direkt gekoppelte Energierückführungsleitungen zu stopfen. ‚Nicht ausweichen – standhalten und einäschern.‘ Verzweiflung aus den letzten Tagen des Festungsprojekts.“',
      mods: {
        cannotDodge: () => 'Kann nicht ausweichen',
        uniqueEnergyRegenPctPerSec: (v) => `Regeneriert ${v}% der max. Energie pro Sekunde`,
      },
    },
    uniq_booster_fast: {
      name: 'Surren des Bleistiftspitzers',
      subtitle: 'Einzigartiger Booster',
      categoryLabel: 'Booster (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Sein Begrenzersiegel ist vor vier Millionen Jahren weggerostet, sodass er für immer unter Volllast kreischt. Einheit 88 (SHOOTING STAR) sagte: ‚Bei diesem Tempo hatte ich das Gefühl, sogar das Sternenlicht einholen zu können.‘“',
      mods: {
        uniqueMoveSpeedMorePct: (v) => `${v}% mehr Bewegungsgeschwindigkeit`,
      },
    },
    uniq_booster_heavy: {
      name: 'Baldurga',
      subtitle: 'Einzigartiger Booster',
      categoryLabel: 'Booster (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Weniger ein Triebwerk als eine Eisenplatte, gebaut, um eine Panzerschottwand auf dem Rücken zu schleppen. An der letzten Verteidigungslinie der Heimatwelt standen schwere Rahmen als Schilde, ohne einen Schritt zu weichen, und versanken im Meer aus Asche.“',
      mods: {
        uniqueMoveSpeedLessPct: (v) => `${v}% weniger Bewegungsgeschwindigkeit`,
        uniqueMaxHpFlat: (v) => `+${v} max. Leben`,
      },
    },

    // ---- System Core (3) ----
    uniq_core_charges: {
      name: 'Dreipol-Resonanzkern',
      subtitle: 'Einzigartiger Systemkern',
      categoryLabel: 'Systemkern (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein Extremkern, der Meister-, Champion- und Eisen-Schaltkreise auf einen einzigen Koaxialbus zwingt. Der ungetestete vierte Entwurf, den Kalkulationsleiter Ren und Antriebsleiter Kei vor dem Ende austauschten.“',
      mods: {
        allChargeMaxAdd: (v) => `+${v} Maximum für alle Ladungstypen`,
      },
    },
    uniq_core_ailment: {
      name: 'Erinnerung an kalte Suppe',
      subtitle: 'Einzigartiger Systemkern',
      categoryLabel: 'Systemkern (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein hohler Kern, der Schmerzrückmeldung und Überlastungsalarme kappt, damit der Rahmen selbst zerbrochen weiterläuft. Vor einem toten Monitor soll der letzte Wach-Ingenieur nur einen einzigen Schluck kalter Suppe genommen haben.“',
      mods: {
        immuneToAilmentEffects: () => 'Unbeeinflusst von Statusleiden',
        selfAlwaysTraumaMagnet: () => 'Du leidest stets unter Trauma und Magnetisiert',
      },
    },
    uniq_core_modboost: {
      name: 'Omniglyphe',
      subtitle: 'Einzigartiger Systemkern',
      categoryLabel: 'Systemkern (Einzigartig)',
      dropSource: 'UBER-Prüfer-Beute',
      flavor: '„Ein goldener Quantenkern, der über einen nicht spezifizierten Bus Überspannung an das Waffen-MOD-Brett liefert. Die einzige unbeschädigte Komponente, geborgen aus dem letzten Relais-Satelliten, der noch über der Zielwelt kreiste.“',
      mods: {
        modEffectMorePct: (v) => `${v}% mehr MOD-Effekt`,
      },
    },
  },

  // Flat fallback lookup by modId when uniqueId is omitted
  uniqueMods: {
    localBaseSpeedPct: (v) => (v < 0 ? `${Math.abs(v)}% verringerte Basis-Angriffsgeschwindigkeit` : `${v}% erhöhte Basis-Angriffsgeschwindigkeit`),
    localBaseDamagePct: (v) => (v < 0 ? `${Math.abs(v)}% verringerte Basis-Angriffskraft` : `${v}% erhöhte Basis-Angriffskraft`),
    meleeEnergyCostRedPct: (v) => `${v}% verringerte Nahkampfangriff-Energiekosten`,
    canEquipInGunSlot: () => 'Kann im Automatikwaffen-Platz ausgerüstet werden',
    triggerHappyGainAdd: (v) => `+${v} erhaltener Stapel Schießwut`,
    mentalScarSelfDmgLessPct: (v) => `${v}% weniger Selbstschaden durch Seelennarbe`,
    rifleBounceDmgMorePct: (v) => `${v}% mehr Schaden jedes Mal, wenn ein Gewehrgeschoss vom Bildschirmrand abprallt`,
    rifleBounceSpeedMorePct: (v) => `${v}% mehr Projektilgeschwindigkeit jedes Mal, wenn ein Gewehrgeschoss vom Bildschirmrand abprallt`,
    aftershockCooldownRedSec: (v) => `-${Number(v).toFixed(1)}s Nachbeben-Abklingzeit`,
    mirageMaxAdd: (v) => `+${v} max. Trugbilder`,
    freeAmmoChancePctUnique: (v) => `${v}% Chance, keine Munition zu verbrauchen`,
    localMagazineFixed1: () => 'Magazingröße beträgt 1',
    uniqueCritChanceIncPct: (v) => `${v}% erhöhte kritische Trefferchance`,
    uniqueCritMultLocked100: () => 'Kritischer Multiplikator beträgt 100%',
    localLastRoundDmgMorePct: (v) => `${v}% mehr Schaden mit dieser Waffe, wenn noch 1 Schuss verbleibt`,
    uniqueHeatLeechHighestPct: (v) => `Stellt Leben in Höhe von ${v}% deines höchsten aktiven thermischen Schadens wieder her`,
    localHeatSpeedMorePct: (v) => `${v}% mehr Beschleunigung des thermischen Schadens mit dieser Waffe`,
    localHeatEnergyCostIncPct: (v) => `${v}% erhöhte Energiekosten`,
    heatCritGrantsIncinerator: () => 'Erhalte einen Stapel Einäscherer bei einem kritischen Treffer mit thermischem Schaden',
    dodgeCountsAsEvade: () => 'Ausweichen zählt als Entgehen eines gegnerischen Angriffs',
    evadeBreakWave: () => 'Beim Entgehen eines gegnerischen Angriffs wird eine Schockwelle (300px Basisradius) um dich ausgesandt, die getroffene Gegner in den Bruch versetzt',
    uTurnParryBarrier: () => 'Errichtet bei einer Kehrtwende 2s lang eine kurze Bogenbarriere mit Parieren-Eigenschaften (3s Abklingzeit)',
    cannotDodge: () => 'Kann nicht ausweichen',
    uniqueEnergyRegenPctPerSec: (v) => `Regeneriert ${v}% der max. Energie pro Sekunde`,
    uniqueMoveSpeedMorePct: (v) => `${v}% mehr Bewegungsgeschwindigkeit`,
    uniqueMoveSpeedLessPct: (v) => `${v}% weniger Bewegungsgeschwindigkeit`,
    uniqueMaxHpFlat: (v) => `+${v} max. Leben`,
    allChargeMaxAdd: (v) => `+${v} Maximum für alle Ladungstypen`,
    immuneToAilmentEffects: () => 'Unbeeinflusst von Statusleiden',
    selfAlwaysTraumaMagnet: () => 'Du leidest stets unter Trauma und Magnetisiert',
    modEffectMorePct: (v) => `${v}% mehr MOD-Effekt`,
  },

  // ----------------------------------------------------------
  // Milestones (MILESTONE_DEFS — stages 0..16, all 17 entries)
  // ----------------------------------------------------------
  milestones: {
    '0': {
      title: 'Normale Missionen abgeschlossen (M1–M11)',
      shortLabel: 'NORMAL',
      target: 'Schließe M1–M11 (Normal) ab',
      reward: 'Garantierter M1-Schlüssel I / MOD-Shop freigeschaltet / 1 Ausrüstungs-Loadout',
      rewardSummary: 'Garantierter M1-Schlüssel I / MOD-Shop freigeschaltet / 1 Ausrüstungs-Loadout',
      desc: 'Schaltet das Endgame (Missionsschlüssel), den MOD-Shop und Loadout-Platz 1 frei.',
      unlocks: [
        'Endgame freigeschaltet (Missionsschlüssel-System)',
        'Shop „MOD-Shop“ freigeschaltet',
        'Loadout-Platz 1 freigeschaltet',
      ],
    },
    '1': {
      title: 'Rang I abgeschlossen (M1–M11)',
      shortLabel: 'RANG I',
      target: 'Schließe M1–M11 (Rang I) ab',
      reward: 'Waffenverstärkung freigeschaltet (+1) / Overdrive-Bake freigeschaltet',
      rewardSummary: 'Waffenverstärkung freigeschaltet (+1) / Overdrive-Bake freigeschaltet',
      desc: 'Schaltet Waffenverstärkung (bis +1) und das Zufallsereignis Overdrive-Bake (max. 1) frei.',
      unlocks: [
        'Shop „Waffenverstärkung“ freigeschaltet (Max. +1)',
        '⚡ Zufallsereignis freigeschaltet: Overdrive-Bake (Max. 1)',
      ],
    },
    '2': {
      title: 'Rang II abgeschlossen (M1–M11)',
      shortLabel: 'RANG II',
      target: 'Schließe M1–M11 (Rang II) ab',
      reward: '★ Sternengucker-Pkt. +1 / Loadout-Platz +1 / Permanent: +10% Ausrüstungs-Beuterate',
      rewardSummary: '★ Sternengucker-Pkt. +1 / Loadout-Platz +1 / Permanent: +10% Ausrüstungs-Beuterate',
      desc: 'Gewährt +1 Sternengucker-Punkt, +1 Loadout-Platz (2 gesamt) und +10% permanente Ausrüstungs-Beuterate.',
      unlocks: [
        '★ Sternengucker-Punkt +1 (Erweiterter Baum, 1 Pkt. gesamt)',
        'Rahmen-Loadout-Platz +1 (2 Plätze gesamt)',
        'Permanent: +10% Ausrüstungs-Beuterate',
      ],
    },
    '3': {
      title: 'Rang III abgeschlossen (M1–M11)',
      shortLabel: 'RANG III',
      target: 'Schließe M1–M11 (Rang III) ab',
      reward: 'Patch-Terminal freigeschaltet / Patch-Beute aktiviert',
      rewardSummary: 'Patch-Terminal freigeschaltet / Patch-Beute aktiviert',
      desc: 'Schaltet das Patch-Terminal frei und ermöglicht das Finden aller 5 Herstellungs-Patches in Missionen.',
      unlocks: [
        '🧩 Patch-Terminal freigeschaltet',
        'Patches (alle 5 Typen) fallen nun in Missionen',
      ],
    },
    '4': {
      title: 'Rang IV abgeschlossen (M1–M11)',
      shortLabel: 'RANG IV',
      target: 'Schließe M1–M11 (Rang IV) ab',
      reward: 'Waffenverstärkung +2 / Anomalie „BUG-404“ freigeschaltet / +10% MOD-Beuterate',
      rewardSummary: 'Waffenverstärkung +2 / Anomalie „BUG-404“ freigeschaltet / +10% MOD-Beuterate',
      desc: 'Erhöht das Waffenverstärkungs-Limit auf +2, schaltet BUG-404-Anomalie-Eindringlinge frei und gewährt +10% permanente MOD-Beuterate.',
      unlocks: [
        'Waffenverstärkungs-Limit +2 freigeschaltet',
        '⚠ Anomalie-Rahmen-Eindringling „BUG-404“ freigeschaltet (Max. 1)',
        'Permanent: +10% MOD-Beuterate',
      ],
    },
    '5': {
      title: 'Rang V abgeschlossen (M1–M11)',
      shortLabel: 'RANG V',
      target: 'Schließe M1–M11 (Rang V) ab',
      reward: 'Irreguläre MOD freigeschaltet / Loadout-Platz +1 / -20% MOD-Shop-Neuroll-Kosten',
      rewardSummary: 'Irreguläre MOD freigeschaltet / Loadout-Platz +1 / -20% MOD-Shop-Neuroll-Kosten',
      desc: 'Schaltet die Umwandlung zu Irregulärer MOD mit Datensplittern, +1 Loadout-Platz (3 gesamt) und -20% MOD-Shop-Neuroll-Kosten frei.',
      unlocks: [
        '⚡ Shop „Irreguläre MOD“ freigeschaltet (MODs mit Datensplittern umwandeln)',
        'Rahmen-Loadout-Platz +1 (3 Plätze gesamt)',
        'Permanent: -20% MOD-Shop-Neuroll-Kosten',
      ],
    },
    '6': {
      title: 'Rang VI abgeschlossen (M1–M11)',
      shortLabel: 'RANG VI',
      target: 'Schließe M1–M11 (Rang VI) ab',
      reward: 'Anomalie „ERR-500“ hinzugefügt / +15% Patch-Beuterate / +2 SP',
      rewardSummary: 'Anomalie „ERR-500“ hinzugefügt / +15% Patch-Beuterate / +2 SP',
      desc: 'Schaltet ERR-500-Anomalie-Eindringlinge (2 Typen gesamt), +15% permanente Patch-Beuterate und +2 Bonus-SP frei.',
      unlocks: [
        '⚠ Anomalie-Rahmen-Eindringling „ERR-500“ hinzugefügt (2 Typen gesamt)',
        'Permanent: +15% Patch-Beuterate',
        'Bonus +2 SP',
      ],
    },
    '7': {
      title: 'Rang VII abgeschlossen (M1–M11)',
      shortLabel: 'RANG VII',
      target: 'Schließe M1–M11 (Rang VII) ab',
      reward: 'Waffenverstärkung +3 / Overdrive-Baken auf max. 2 erweitert',
      rewardSummary: 'Waffenverstärkung +3 / Overdrive-Baken auf max. 2 erweitert',
      desc: 'Erhöht das Waffenverstärkungs-Limit auf +3 und erweitert Overdrive-Baken auf bis zu 2 pro Mission (Doppelaktivierung möglich).',
      unlocks: [
        'Waffenverstärkungs-Limit +3 freigeschaltet',
        '⚡ Overdrive-Baken-Erweiterung (Max. 2 pro Mission, Doppelaktivierung)',
      ],
    },
    '8': {
      title: 'Rang VIII abgeschlossen (M1–M11)',
      shortLabel: 'RANG VIII',
      target: 'Schließe M1–M11 (Rang VIII) ab',
      reward: '★ Sternengucker-Pkt. +1 / Loadout-Platz +1 / Permanent: +10% Hochrang-Rate',
      rewardSummary: '★ Sternengucker-Pkt. +1 / Loadout-Platz +1 / Permanent: +10% Hochrang-Rate',
      desc: 'Gewährt +1 Sternengucker-Punkt (2 Pkt. gesamt), +1 Loadout-Platz (4 gesamt) und +10% permanente Hochrang-Rate.',
      unlocks: [
        'Rahmen-Loadout-Platz +1 (4 Plätze gesamt)',
        '★ Sternengucker-Punkt +1 (2 Pkt. gesamt)',
        'Permanent: +10% Hochrang-Rate',
      ],
    },
    '9': {
      title: 'Rang IX abgeschlossen (M1–M11)',
      shortLabel: 'RANG IX',
      target: 'Schließe M1–M11 (Rang IX) ab',
      reward: 'Max. 2 Anomalie-Eindringlinge / +10% Ausrüstungs-Beuterate / +2 SP',
      rewardSummary: 'Max. 2 Anomalie-Eindringlinge / +10% Ausrüstungs-Beuterate / +2 SP',
      desc: 'Erweitert Anomalie-Rahmen-Eindringlinge auf bis zu 2 pro Mission, +10% permanente Ausrüstungs-Beuterate und +2 Bonus-SP.',
      unlocks: [
        '⚠ Anomalie-Rahmen-Eindringlingslimit erweitert (Max. 2 pro Mission)',
        'Permanent: +10% Ausrüstungs-Beuterate',
        'Bonus +2 SP',
      ],
    },
    '10': {
      title: 'Rang X abgeschlossen (M1–M11)',
      shortLabel: 'RANG X',
      target: 'Schließe M1–M11 (Rang X) ab',
      reward: 'Waffenverstärkungs-Limit +4 / Permanent: +15% Ausrüstungs-Beuterate',
      rewardSummary: 'Waffenverstärkungs-Limit +4 / Permanent: +15% Ausrüstungs-Beuterate',
      desc: 'Erhöht das Waffenverstärkungs-Limit auf +4 und gewährt +15% permanente Ausrüstungs-Beuterate.',
      unlocks: [
        'Waffenverstärkungs-Limit +4 freigeschaltet',
        'Permanent: +15% Ausrüstungs-Beuterate',
      ],
    },
    '11': {
      title: 'Rang XI abgeschlossen (M1–M11)',
      shortLabel: 'RANG XI',
      target: 'Schließe M1–M11 (Rang XI) ab',
      reward: 'Loadout-Platz +1 / Permanent: +15% MOD-Beuterate',
      rewardSummary: 'Loadout-Platz +1 / Permanent: +15% MOD-Beuterate',
      desc: 'Gewährt +1 Loadout-Platz (5 gesamt) und +15% permanente MOD-Beuterate.',
      unlocks: [
        'Rahmen-Loadout-Platz +1 (5 Plätze gesamt)',
        'Permanent: +15% MOD-Beuterate',
      ],
    },
    '12': {
      title: 'Rang XII abgeschlossen (M1–M11)',
      shortLabel: 'RANG XII',
      target: 'Schließe M1–M11 (Rang XII) ab',
      reward: 'Max. 3 Anomalie-Eindringlinge / +20% Patch-Beuterate / +3 SP',
      rewardSummary: 'Max. 3 Anomalie-Eindringlinge / +20% Patch-Beuterate / +3 SP',
      desc: 'Erweitert Anomalie-Rahmen-Eindringlinge auf bis zu 3 pro Mission, +20% permanente Patch-Beuterate und +3 Bonus-SP.',
      unlocks: [
        '⚠ Anomalie-Rahmen-Eindringlingslimit erweitert (Max. 3 pro Mission)',
        'Permanent: +20% Patch-Beuterate',
        'Bonus +3 SP',
      ],
    },
    '13': {
      title: 'Rang XIII abgeschlossen (M1–M11)',
      shortLabel: 'RANG XIII',
      target: 'Schließe M1–M11 (Rang XIII) ab',
      reward: '★ Sternengucker-Pkt. +1 / Waffenverstärkungs-Limit +5',
      rewardSummary: '★ Sternengucker-Pkt. +1 / Waffenverstärkungs-Limit +5',
      desc: 'Erhöht das Waffenverstärkungs-Limit auf +5 und gewährt +1 Sternengucker-Punkt (3 Pkt. gesamt).',
      unlocks: [
        'Waffenverstärkungs-Limit +5 freigeschaltet',
        '★ Sternengucker-Punkt +1 (3 Pkt. gesamt)',
      ],
    },
    '14': {
      title: 'Rang XIV abgeschlossen (M1–M11)',
      shortLabel: 'RANG XIV',
      target: 'Schließe M1–M11 (Rang XIV) ab',
      reward: 'Loadout-Platz +1 / Permanent: +20% Bonus-Schlüssel-Beuterate',
      rewardSummary: 'Loadout-Platz +1 / Permanent: +20% Bonus-Schlüssel-Beuterate',
      desc: 'Gewährt +1 Loadout-Platz (6 gesamt) und +20% permanente Bonus-Schlüssel-Beuterate.',
      unlocks: [
        'Rahmen-Loadout-Platz +1 (6 Plätze gesamt)',
        'Permanent: +20% Bonus-Schlüssel-Beuterate',
      ],
    },
    '15': {
      title: 'Rang XV abgeschlossen (M1–M11)',
      shortLabel: 'RANG XV',
      target: 'Schließe M1–M11 (Rang XV) ab',
      reward: 'Permanent: 1,5x Rate für 6-Affix-Ausrüstung / Bonus +5 SP',
      rewardSummary: 'Permanent: 1,5x Rate für 6-Affix-Ausrüstung / Bonus +5 SP',
      desc: 'Erhöht die Erscheinungsrate von 6-Affix-Ausrüstung (extrem selten) um das 1,5-Fache und gewährt +5 Bonus-SP.',
      unlocks: [
        'Permanent: 1,5x Rate für 6-Affix-Ausrüstung (extrem selten)',
        'Bonus +5 SP',
      ],
    },
    '16': {
      title: 'Rang XVI abgeschlossen (M1–M11)',
      shortLabel: 'RANG XVI',
      target: 'Schließe M1–M11 (Rang XVI) ab',
      reward: 'M12 Endlose Prüfung freigeschaltet / Unbegrenzte Waffenverstärkung / Permanent: +25% Ausrüstungs-Beuterate',
      rewardSummary: 'M12 Endlose Prüfung freigeschaltet / Unbegrenzte Waffenverstärkung / Permanent: +25% Ausrüstungs-Beuterate',
      desc: 'Schaltet den M12-Endlosmodus „Endlose Prüfung“ frei, hebt das Waffenverstärkungs-Limit auf (+6 und darüber unbegrenzt) und gewährt +25% permanente Ausrüstungs-Beuterate.',
      unlocks: [
        'M12-Endlosmodus „Endlose Prüfung“ freigeschaltet',
        'Waffenverstärkungs-Limit aufgehoben (+6 und darüber unbegrenzt)',
        'Permanent: +25% Ausrüstungs-Beuterate',
      ],
    },
  },

  // ----------------------------------------------------------
  // Missions (M1..M12)
  // ----------------------------------------------------------
  missions: {
    '1': {
      tag: 'M1 // VERNICHTUNG',
      name: 'M1 Vernichtung',
      shortName: 'VERNICHTUNG',
      desc: 'Vernichte die unerbittlichen Wellen feindlicher Streitkräfte.',
      specialty: 'Schwarmkampf',
    },
    '2': {
      tag: 'M2 // BOSS',
      name: 'M2 Sentinel',
      shortName: 'SENTINEL',
      desc: 'Besiege den schweren Boss „TEST SENTINEL“ (Pariere Angriffe, um seine Haltung zu zertrümmern und einen Bruch auszulösen).',
      specialty: 'Prüfer Nr. 09 // Schweres Blocken',
    },
    '3': {
      tag: 'M3 // BOSS',
      name: 'M3 Missile Man',
      shortName: 'MISSILE MAN',
      desc: 'Besiege „MISSILE MAN“ mit doppelten 10-Raketen-Salven und Vorstoßhieben (Pariere Raketen, um Kettendetonationen auszulösen).',
      specialty: 'Prüfer Nr. 14 // Salve & Vorstoß',
    },
    '4': {
      tag: 'M4 // ZERSTÖRUNG',
      name: 'M4 Zerstörung',
      shortName: 'ZERSTÖRUNG',
      desc: 'Manövriere durch feindliche Störangriffe und zerstöre alle 5 Ziele.',
      specialty: 'Zielzerstörung',
    },
    '5': {
      tag: 'M5 // BOSS',
      name: 'M5 Heater',
      shortName: 'HEATER',
      desc: 'Besiege „HEATER“, einen Boss mit weit schwenkendem Thermalstrahl.',
      specialty: 'Prüfer Nr. 17 // Thermalstrahl',
    },
    '6': {
      tag: 'M6 // BOSS',
      name: 'M6 Steel',
      shortName: 'STEEL',
      desc: 'Besiege den Schwertkämpfer-Boss „STEEL“ mit 4-Treffer-Nahkampfkombos und beschworenen Klingen.',
      specialty: 'Prüfer Nr. 21 // Klingenmeister',
    },
    '7': {
      tag: 'M7 // ÜBERLEBEN',
      name: 'M7 Überleben',
      shortName: 'ÜBERLEBEN',
      desc: 'Überstehe 30 Sekunden lang feindliche Trupps und Kreuzfeuer von allen Seiten.',
      specialty: '30s Überleben',
    },
    '8': {
      tag: 'M8 // DOPPELBOSS',
      name: 'M8 Twin',
      shortName: 'TWIN',
      desc: 'Besiege den koordinierten Doppel-Boss „TWIN“.',
      specialty: 'Prüfer Nr. 33 // Doppelkoordination',
    },
    '9': {
      tag: 'M9 // EROBERUNG',
      name: 'M9 Eroberung',
      shortName: 'EROBERUNG',
      desc: 'Halte und erobere 2 kreisförmige Zonen, während du feindliche Truppen abwehrst.',
      specialty: 'Zoneneroberung',
    },
    '10': {
      tag: 'M10 // BOSS',
      name: 'M10 Compressor',
      shortName: 'COMPRESSOR',
      desc: 'Besiege „COMPRESSOR“, einen Boss spezialisiert auf ausgelegte Pulsminen.',
      specialty: 'Prüfer Nr. 42 // Pulsminen',
    },
    '11': {
      tag: 'M11 // ENDBOSS',
      name: 'M11 Shooting Star',
      shortName: 'SHOOTING STAR',
      desc: 'Direkte Konfrontation mit dem Endboss „SHOOTING STAR“.',
      specialty: 'Prüfer Nr. 88 // Finaler Prüfer',
    },
    '12': {
      tag: 'M12 // ENDLOSE PRÜFUNG',
      name: 'M12 Endlose Prüfung',
      shortName: '∞ ENDLOSE PRÜFUNG',
      desc: 'Schlüsselloser Extrem-Boss-Spießrutenlauf (Rang-XVI+-Skalierung). Wechselt nach 15s oder nach Besiegen aller Bosse zur nächsten Welle. Welle 20+: 2 normale Bosse; Welle 40: Skalierungs-Reset & 1 UBER-Boss; Welle 60+: 2 UBER-Bosse. Großer Belohnungsschub alle 20 Wellen.',
      specialty: 'Endloser Boss-Spießrutenlauf',
    },
  },

  // ----------------------------------------------------------
  // Stargazers (All 9 Advanced Classes: CL-51..CL-63)
  // ----------------------------------------------------------
  stargazers: {
    'CL-51': {
      name: 'Stern des Sperrfeuers',
      title: 'Sternengucker-Spez.: Stern des Sperrfeuers',
      code: 'ALG::2048',
      division: 'Kalkulationsabt.',
      fullCode: 'ALG::2048 // Kalkulationsabt.',
      concept: 'Automatikwaffen-Niederhaltung / Schießwut / Vollmagazin-Entladung',
      memo: 'Zwillings-Geschütz-Niederhaltungsrahmen rund um Schießwut und Vollmagazin-Entladung.',
      desc: 'Ein Niederhaltungsrahmen der Kalkulationsabteilung mit rückwärtigen Zwillings-Geschützflügeln und Unterarm-Railguns. Dominiert die Arena durch Vollmagazin-Entladung und Schießwut.',
      flavor: '„Sicherheitsfaktor des Munitionsdepots? Egal, wenn der Feind verschwindet, bevor das Magazin leer ist.“ (Kalkulationsabt. Feuerkraft-Team)',
      presetLabel: 'ALG::2048 Stern des Sperrfeuers (Puls + Entladung)',
    },
    'CL-54': {
      name: 'Stern der Anomalie',
      title: 'Sternengucker-Spez.: Stern der Anomalie',
      code: 'ALG::4096',
      division: 'Kalkulationsabt.',
      fullCode: 'ALG::4096 // Kalkulationsabt.',
      concept: 'Alle Statusleiden / Trauma, Magnetisiert & Nachbeben',
      memo: 'Experimentalrahmen, der jeden Treffer in Trauma-, Magnetisiert- und Nachbeben-Aufbau verwandelt.',
      desc: 'Ein Experimentalrahmen der Kalkulationsabteilung, direkt verrohrt mit Trauma-, Magnetisiert- und Nachbeben-Ampullen. Verwandelt jeden Treffer in Strukturkorrosion und lässt schwere Panzerung von innen kollabieren.',
      flavor: '„Kratz nicht die Panzerung an – lass die Struktur selbst verrotten.“ (Kalkulationsabt. Anomalie-Analyse-Team)',
      presetLabel: 'ALG::4096 Stern der Anomalie (Trauma / Magnetisiert / Nachbeben)',
    },
    'CL-57': {
      name: 'Stern des Sturmwinds',
      title: 'Sternengucker-Spez.: Stern des Sturmwinds',
      code: 'ALG::8192',
      division: 'Kalkulationsabt.',
      fullCode: 'ALG::8192 // Kalkulationsabt.',
      concept: 'Hochmobiles Ausweichen / Trugbild / Sturmwind-Konter',
      memo: 'Ultraleichter Ausweichrahmen, der Trugbilder erzeugt und beim Entgehen Sturmwind auslöst.',
      desc: 'Ein hochmobiler Rahmen der Kalkulationsabteilung, befreit von überschüssiger Panzerung und ausgerüstet mit gepfeilten Klingenflügeln sowie einem Trugbild-Projektor. Verwandelt das Ausweichen selbst in Konter und Beschleunigung.',
      flavor: '„Panzerung zum Einstecken ist nur toter Ballast. Wenn dich nichts berührt, ist deine Haltbarkeit unendlich.“ (Kalkulationsabt. Hochmobilitäts-Team)',
      presetLabel: 'ALG::8192 Stern des Sturmwinds (Ausweichen / Trugbild / Krit)',
    },
    'CL-58': {
      name: 'Stern der Zertrümmerung',
      title: 'Sternengucker-Spez.: Stern der Zertrümmerung',
      code: 'MK-7102/D',
      division: 'Antriebsabt.',
      fullCode: 'MK-7102/D // Antriebsabt.',
      concept: 'Parieren / Kettenbruch / Bruch-Ansturm-Hinrichtung',
      memo: 'Entschlossener Nahkampfrahmen, der Parieren- und Bruch-Ketten in verheerende Bruch-Anstürme verwandelt.',
      desc: 'Eine entschlossene Nahkampfspezifikation der Antriebsabteilung mit schwerem Pfahlrammer und Abfangschild. Im Augenblick, da gegnerische Haltung zerbricht, wandelt er die gesamte Energie in einen blendenden Kettenansturm um.',
      flavor: '„Parieren, zertrümmern, im Nu beenden. Die optimale Lösung für den Nahkampf.“ (Antriebsabt. Durchbruch-Team)',
      presetLabel: 'MK-7102/D Stern der Zertrümmerung (Parieren / Bruch-Ansturm)',
    },
    'CL-59': {
      name: 'Stern der Festung',
      title: 'Sternengucker-Spez.: Stern der Festung',
      code: 'MK-7205/D',
      division: 'Antriebsabt.',
      fullCode: 'MK-7205/D // Antriebsabt.',
      concept: 'Schweres Blocken / Eisen-Ladung / Kanalisierte Ladungsnova',
      memo: 'Superschwerer Block-Rahmen, der Feindfeuer standhält und dabei eine Ladungsnova kanalisiert.',
      desc: 'Ein superschwerer Rahmen der Antriebsabteilung mit sechseckiger Bastionspanzerung und mehrschichtigen Reaktivschultern. Fängt feindliche Anstürme frontal ab und äschert die Umgebung mit einer unter Druck stehenden Ladungsnova ein.',
      flavor: '„Weiche keinen einzigen Schritt. Verwandle ihr gesamtes Sperrfeuer in Kerndruck.“ (Antriebsabt. Schwerpanzer-Team)',
      presetLabel: 'MK-7205/D Stern der Festung (Ladungsnova / Blocken)',
    },
    'CL-60': {
      name: 'Stern der Schattenklinge',
      title: 'Sternengucker-Spez.: Stern der Schattenklinge',
      code: 'MK-7309/D',
      division: 'Antriebsabt.',
      fullCode: 'MK-7309/D // Antriebsabt.',
      concept: 'Reiner Nahkampf / Klingen-Parieren / Synchrone Schatten & Wirbel',
      memo: 'Reiner Nahkampf-Schwertkämpferrahmen, der Schusswaffen und Schilde für Klingen-Parieren und Schattenhiebe ablegt.',
      desc: 'Eine ketzerische Schwertkämpfer-Spezifikation der Antriebsabteilung, die Schusswaffen wie Schilde abwirft und nur eine Hüftscheide samt synchronem Schattenprojektor behält. Lenkt eingehendes Feuer mit einem Hieb ab und zerlegt Ziele gemeinsam mit seinen Schatten.',
      flavor: '„Keine Geschütze, keine Schilde. Behalte nur den Schatten, der alles mit einem Streich zerteilt.“ (Antriebsabt. Klingenprototyp-Team)',
      presetLabel: 'MK-7309/D Stern der Schattenklinge (Reiner Nahkampf / Schatten / Wirbel)',
    },
    'CL-61': {
      name: 'Stern der Versengung',
      title: 'Sternengucker-Spez.: Stern der Versengung',
      code: 'Σ-3104.C',
      division: 'Zirkulationsabt.',
      fullCode: 'Σ-3104.C // Zirkulationsabt.',
      concept: 'Extreme Thermalleistung / Schwarzkörper-Hitzezonen / Thermischer Lebensraub',
      memo: 'Extremer Thermalrahmen, der aus jedem Schaden Hitzezonen ausbreitet und Leben aus thermischem DPS entzieht.',
      desc: 'Ein extremer Thermalleistungs-Rahmen der Zirkulationsabteilung mit vier solaren Radiatorflügeln und freiliegendem Kern. Verwandelt jeden Treffer in eine Schwarzkörper-Hitzezone und schmilzt das Schlachtfeld selbst.',
      flavor: '„Kühlsysteme entfernt. Das gesamte Schlachtfeld wird auf seinen Schmelzpunkt gebracht.“ (Zirkulationsabt. Thermodynamik-Team)',
      presetLabel: 'Σ-3104.C Stern der Versengung (Einäscherer / Schwarzkörper-Hitze / Thermischer Krit)',
    },
    'CL-62': {
      name: 'Stern der Unbeugsamkeit',
      title: 'Sternengucker-Spez.: Stern der Unbeugsamkeit',
      code: 'Ω-3208.C',
      division: 'Zirkulationsabt.',
      fullCode: 'Ω-3208.C // Zirkulationsabt.',
      concept: 'Max.-Leben-Skalierung / Seelennarbe / Verzweifelte Erholung',
      memo: 'Kolossaler Durchhalterahmen, der Schaden mit max. Leben und Seelennarbe-Stapeln skaliert.',
      desc: 'Ein kolossaler Rahmen der Zirkulationsabteilung, der Strukturrisse direkt an seinen Leistungsverstärker anschließt. Verwandelt pure Masse und Narben in rohe Feuerkraft und erreicht am Rand des Zusammenbruchs maximale Regeneration.',
      flavor: '„Die Leistung schnellt hoch, je mehr Schaden er nimmt? Ja, genau so war es geplant.“ (Zirkulationsabt. Biopanzer-Team)',
      presetLabel: 'Ω-3208.C Stern der Unbeugsamkeit (Max. Leben / Massenäquivalenz / Seelennarbe)',
    },
    'CL-63': {
      name: 'Stern der Erneuerung',
      title: 'Sternengucker-Spez.: Stern der Erneuerung',
      code: 'Φ-3316.C',
      division: 'Zirkulationsabt.',
      fullCode: 'Φ-3316.C // Zirkulationsabt.',
      concept: 'Auto-Reparatur / Überheilungs-Hitzezone / Alle-Ladungen-Zyklus',
      memo: 'Autonomer Reparaturrahmen, der überschüssige Reparatur-Heilung in gewaltige Hitzezonen und alle Ladungen umwandelt.',
      desc: 'Ein autonomer Reparaturrahmen der Zirkulationsabteilung mit Nanokristall-Flügeln und rotierendem Rücken-Halo. Leitet überschüssige Reparatur-Erholung in gewaltige umgebende Hitzezonen um und vollendet einen selbsterhaltenden Kreislauf aus Angriff und Verteidigung.',
      flavor: '„Wenn du schneller flickst, als du zerbrichst, ist das von Unsterblichkeit nicht zu unterscheiden.“ (Zirkulationsabt. Nano-Regenerations-Team)',
      presetLabel: 'Φ-3316.C Stern der Erneuerung (Reparatur-Hitzezone / Alle Ladungen)',
    },
  },
});

})(window.DanmakuProto = window.DanmakuProto || {});
