// ============================================================
// German Locale: Glossary & Term Tooltips for UNDELIVERED 2232
// ============================================================
(function (NS) {
'use strict';
if (!NS.i18n) return;

NS.i18n.registerLocale('de', 'glossary', {
  maintenanceNote:
    '[WARTUNGSHINWEIS] Wann immer neue Mechaniken oder Änderungen zum Spiel hinzugefügt werden (Waffen, Schadensarten, Statusleiden, Attribute, Ladungen, Schlüsselsteine, Kampfsysteme usw.), wird dieses Glossar (src/data/glossaryData.js) entsprechend aktualisiert. Registrierte Waffenspezifikationen, MODs und Schlüsselsteine werden zudem automatisch direkt aus den Spieldaten synchronisiert.',

  categories: {
    all: 'Alle',
    damage_calc: 'Schadensberechnung & Notation',
    damage_type: 'Schadensarten',
    ailment: 'Statusleiden',
    attribute: 'Attribute (3 Werte)',
    combat: 'Kampf, Blocken & Ausweichen',
    charge: 'Ladungen',
    weapon: 'Waffen, Hitzezonen & Automatikwaffen',
    mod: 'MOD-System',
    endgame: 'Endgame',
    resource: 'Ressourcen, Schlüsselsteine & Fortschritt',
  },

  entries: {
    // ---- Damage Calculation & Notation ----
    calc_inc: {
      term: 'Erhöht / Verringert (Additiv)',
      summary:
        'Alle „erhöht“-, „verringert“- sowie additiven Dauer- und Reduktions-Modifikatoren innerhalb derselben Kategorie werden additiv summiert.',
      details: [
        'Formel: (Basiswert + Flacher Bonus) x (1 + Summe der Erhöhungen% / 100) x Mehr-Multiplikatoren.',
        'Beispiel: „15% erhöhter Nahkampfschaden“ und „10% erhöhter Physischer Schaden“ addieren sich zu 25% erhöhtem Schaden (1,25x).',
      ],
      tags: ['Additiv / Multiplikativ', 'Berechnung', 'Erhöht', 'Verringert'],
    },
    calc_more: {
      term: 'Mehr / Weniger (Multiplikativ)',
      summary:
        '„Mehr“ und „Weniger“ sind mächtige unabhängige Multiplikatoren, die multiplikativ auf alle anderen Modifikatoren angewendet werden.',
      details: [
        'Beispiel: „50% mehr Nahkampfschaden“ multipliziert deine gesamte additive Schadenskategorie am Ende mit 1,50x.',
        'Mehrere „Mehr“-Modifikatoren multiplizieren sich miteinander (z. B. 15% mehr und 20% mehr -> 1,15 x 1,20 = 1,38x).',
        'Numerische Modifikatoren auf MODs (Einschlag, Geschmeidig, Vergrößern, Kondensator usw.) werden alle als „Mehr / Weniger“-Multiplikatoren angewendet.',
      ],
      tags: ['Additiv / Multiplikativ', 'Berechnung', 'Mehr', 'Weniger'],
    },
    calc_flat: {
      term: 'Flacher Bonus (Basiswert-Addition)',
      summary:
        'Feste Zahlenwerte wie „+5 zu maximalem Leben“ oder „+5 zu maximaler Energie“, die vor der prozentualen Skalierung direkt zum Basiswert addiert werden.',
      details: [
        'Da flache Boni vor „erhöht“- (%) und „mehr“-Modifikatoren (multiplikativ) addiert werden, skalieren sie in Kombination mit prozentualen Passivknoten enorm.',
        'Umfasst Antrieb (+5 maximale Energie pro 5), Zirkulation (+5 maximales Leben pro 5) sowie Stufenaufstiegsboni (+3 Basis-Leben pro Stufe).',
      ],
      tags: ['Flacher Bonus', 'Basiswert', 'Berechnung'],
    },
    calc_bucket_split: {
      term: 'Waffenkategorien & Schadensarten',
      summary:
        'Waffenkategorien (Nahkampfangriff / Automatikwaffe / Hitzewaffe) und Schadensarten (Physischer / Explosiver / EM- / Thermischer Schaden) werden getrennt geführt, und alle zutreffenden Modifikatoren stapeln sich.',
      details: [
        'Säbel: Kategorie Nahkampfangriff + Physischer Schaden.',
        'Gewehr: Kategorie Automatikwaffe (Gewehr) + Physischer Schaden.',
        'Rakete: Kategorie Automatikwaffe (Rakete) + Explosiver Schaden.',
        'Puls: Kategorie Automatikwaffe (Puls) + Elektromagnetischer (EM) Schaden.',
        'Strahl: Kategorie Hitzewaffe + Thermischer Schaden.',
      ],
      tags: ['Waffenkategorie', 'Schadensart', 'Berechnung'],
    },
    calc_special_dmg: {
      term: 'Spezialschaden (Unskaliert)',
      summary:
        'Spezialschaden, der nicht mit allgemeinen Schadensmodifikatoren, Mehr-Multiplikatoren, Bruch-Multiplikator oder Trauma skaliert — sondern nur mit seinen eigenen dedizierten Modifikatoren.',
      details: [
        'Gilt derzeit für Explosionsschaden durch Nachbeben (5% des maximalen Lebens des Ziels).',
        'Skaliert ausschließlich mit erhöhtem Nachbeben-Schaden; allgemeine Schadensmodifikatoren, Explosiver Schaden, Bruch-Multiplikator und Trauma multiplizieren ihn nicht.',
      ],
      tags: ['Nachbeben', 'Spezialschaden', 'Berechnung'],
    },

    // ---- Damage Types ----
    dt_physical: {
      term: 'Physischer Schaden',
      summary:
        'Standardmäßige kinetische und Hiebschadensart. Treffer haben eine Chance, das Statusleiden „Trauma“ aufzubauen.',
      details: [
        'Hauptquellen: Säbel, Gewehr, Lichtwelle, Wurfsäbel, Tornado und physische Splitter.',
        'Zugehöriges Statusleiden: Trauma (5% Basischance + Passivboni).',
      ],
      tags: ['Physischer Schaden', 'Trauma', 'Säbel', 'Gewehr'],
    },
    dt_explosive: {
      term: 'Explosiver Schaden',
      summary:
        'Spreng- und Druckwellenschadensart. Treffer haben eine Chance, das Statusleiden „Nachbeben“ aufzubauen.',
      details: [
        'Hauptquellen: Raketen, abgespaltene Mini-Raketen, durch Parieren detonierte gegnerische Raketen und explosive Splitter.',
        'Zugehöriges Statusleiden: Nachbeben (5% Basischance + Passivboni).',
      ],
      tags: ['Explosiver Schaden', 'Nachbeben', 'Rakete'],
    },
    dt_em: {
      term: 'Elektromagnetischer (EM) Schaden',
      summary:
        'Elektromagnetische Pulsschadensart. Treffer haben eine Chance, das Statusleiden „Magnetisiert“ aufzubauen.',
      details: [
        'Hauptquellen: Puls, sekundär erneut ausgelöste Pulse und EM-Splitter.',
        'Zugehöriges Statusleiden: Magnetisiert (5% Basischance + Passivboni).',
      ],
      tags: ['EM-Schaden', 'Magnetisiert', 'Puls'],
    },
    dt_thermal: {
      term: 'Thermischer Schaden',
      summary:
        'Überhitzte Strahlen- und reflektierte Energieprojektil-Schadensart. Hitzewaffen verursachen kontinuierlichen Thermischen Schaden pro Sekunde an Gegnern in einer Hitzezone.',
      details: [
        'Hauptquellen: Strahl (Hitzewaffe) und durch Parieren reflektierte gegnerische Projektile.',
        'Hitzewaffen-Strahlen verursachen standardmäßig keinen Haltungsschaden und sind rein auf hochdichten Thermischen Schaden über Zeit gegen Leben spezialisiert.',
      ],
      tags: ['Thermischer Schaden', 'Strahl', 'Hitzewaffe', 'Reflektierter Schuss'],
    },
    dt_self_damage: {
      term: 'Selbstschaden (Physischer Treffer)',
      summary:
        'Selbst zugefügter Schaden durch eigene Fertigkeitseffekte wie Seelennarbe-Stapel (CL-62-06) wird als Physischer Treffer verarbeitet.',
      details: [
        'Schadensreduktion, Treffer-Schadensreduktion, maximales Schadensreduktions-Limit und Multiplikatoren für erlittenen Schaden greifen vollständig.',
        'Zählt als erlittener Trefferschaden und löst Effekte wie „Stelle bei jedem erlittenen Trefferschaden 50% des ungeminderten Schadens über 2 Sekunden wieder her“ (CL-62-03), Eisen-Ladungsaufbau und Lebensregeneration bei Treffer aus.',
        'Kann nicht durch Ausweich-Unverwundbarkeit, Schild-Blocken/Parieren oder Unverwundbarkeitsfenster nach Treffern verhindert werden und führt nicht zum Verlust von Meister-Ladungen.',
      ],
      tags: ['Selbstschaden', 'Physischer Schaden', 'Trefferschaden', 'Seelennarbe', 'Wiederherstellung'],
    },

    // ---- Ailments ----
    ail_buildup: {
      term: 'Statusleiden-Aufbau & Schwelle',
      summary:
        'Beim Verursachen von Schaden der passenden Art würfeln Treffer auf die Statusleiden-Chance (5% Basis + Passive), um Aufbau in Höhe des verursachten Schadens hinzuzufügen. Bei Erreichen von 20% des maximalen Lebens des Ziels wird das Statusleiden ausgelöst.',
      details: [
        'Aufbauleisten erscheinen unter Gegnern (Rot: Trauma / Blau: Magnetisiert / Orange: Nachbeben).',
        'Umfasst Passive wie das Notable CL-40-02, das beim Verursachen eines Statusleidens 4 Sekunden lang „Adrenalin“ gewährt (15% mehr Schaden; erneuert die Dauer ohne zu stapeln), sowie einen Sternengucker, mit dem alle Treffer Statusleiden aufbauen können.',
      ],
      tags: ['Statusleiden-Aufbau', 'Statusleiden-Schwelle', '20%'],
    },
    ail_trauma: {
      term: 'Trauma (Physisches Statusleiden)',
      summary:
        'Wird durch Physischen Schaden aufgebaut. Bei Auslösung erleidet das Ziel 4 Sekunden lang 50% mehr Schaden am Leben (multiplikativ).',
      details: [
        'Auslösung: Physische Treffer würfeln auf die Trauma-Chance (5% Basis + Modifikatoren), um Trauma in Höhe des verursachten Schadens aufzubauen. Löst bei 20% des maximalen Lebens des Ziels aus.',
        'Effekt: 4 Sekunden lang (skaliert mit Trauma-Dauer) erleidet das Ziel 50% mehr Schaden am Leben (skaliert mit Trauma-Effekt).',
        'Einschränkung: Solange Trauma bereits aktiv ist, kann kein neuer Trauma-Aufbau angesammelt werden.',
      ],
      tags: ['Physischer Schaden', 'Mehr erlittener Schaden', 'Trauma', '4s'],
    },
    ail_magnet: {
      term: 'Magnetisiert (EM-Statusleiden)',
      summary:
        'Wird durch Elektromagnetischen (EM) Schaden aufgebaut. Bei Auslösung erleidet das Ziel 4 Sekunden lang 50% mehr Haltungsschaden (multiplikativ).',
      details: [
        'Auslösung: EM-Treffer würfeln auf die Magnetisiert-Chance (5% Basis + Modifikatoren), um Magnetisiert in Höhe des verursachten Schadens aufzubauen. Löst bei 20% des maximalen Lebens des Ziels aus.',
        'Effekt: 4 Sekunden lang (skaliert mit Magnetisiert-Dauer) erleidet das Ziel 50% mehr Haltungsschaden (skaliert mit Magnetisiert-Effekt).',
        'Einschränkung: Solange Magnetisiert bereits aktiv ist, kann kein neuer Magnetisiert-Aufbau angesammelt werden.',
      ],
      tags: ['EM-Schaden', 'Haltungsschaden', 'Magnetisiert', '4s'],
    },
    ail_aftershock: {
      term: 'Nachbeben (Explosives Statusleiden)',
      summary:
        'Wird durch Explosiven Schaden aufgebaut. Bei Auslösung wird explosiver Spezialschaden in Höhe von 5% des maximalen Lebens des Ziels an dem Ziel und nahen Gegnern verursacht.',
      details: [
        'Auslösung: Explosive Treffer würfeln auf die Nachbeben-Chance (5% Basis + Modifikatoren), um Nachbeben in Höhe des verursachten Schadens aufzubauen. Detoniert sofort bei 20% des maximalen Lebens des Ziels.',
        'Effekt: Verursacht Nachbeben-Schaden in Höhe von 5% des maximalen Lebens des Ziels in einem Bereich (110px Basisradius x Nachbeben-Wirkungsbereich x gesamter Wirkungsbereich).',
        'Abklingzeit: Nach der Auslösung gilt eine 1-sekündige Abklingzeit, während der kein Nachbeben-Aufbau angesammelt werden kann.',
        'Sonderregel: Skaliert nicht mit Schadensmodifikatoren des Angreifers, Bruch-Multiplikator oder Trauma (nur mit erhöhtem Nachbeben-Schaden), wird aber weiterhin von der Schadensreduktion des Ziels (inkl. Korrosion und Durchdringung) beeinflusst.',
      ],
      tags: ['Explosiver Schaden', 'Prozentualer Lebensschaden', 'Spezialschaden', 'Nachbeben', 'Abklingzeit'],
    },

    // ---- Combat, Defense & Dodge ----
    combat_critical: {
      term: 'Kritischer Treffer (Chance & Multiplikator)',
      summary:
        'Treffer haben eine Chance, kritisch zu treffen und den Schaden um deinen Kritischen Treffermultiplikator (150% Basis) zu verstärken. Auch gegnerische Angriffe können kritisch treffen.',
      details: [
        'Basis-Kritische Trefferchance je Waffe: Säbel 7% / Gewehr 6% / Rakete 5% / Puls 9% (Hitzewaffen-Strahlen können standardmäßig nicht kritisch treffen).',
        'Basis-Kritischer Treffermultiplikator: 150% (1,5x). „Erhöhter“ Kritischer Treffermultiplikator ist additiv (150% + erhöht%), während „Mehr“ Kritischer Treffermultiplikator multiplikativ ist.',
        'Formel für Kritische Trefferchance: Basis-Krit-Chance x (1 + Erhöht%) x Mehr-Multiplikatoren (auf 100% begrenzt).',
        'Gegnerische Kritische Treffer: Normale Gegner 5% / Bosse 7% (150% Basismultiplikator). Missionsschlüssel-Modifikatoren können Kritische Trefferchance und Multiplikator für Gegner und Spieler verändern.',
        'Krit-MODs: Präzision (60% mehr Krit-Chance), Tödliche Klinge (35% mehr Krit-Multiplikator), Punktgenau (+2,5% Basis-Krit-Chance / 20% mehr Krit-Multiplikator).',
      ],
      tags: ['Kritischer Treffer', 'Kritische Trefferchance', 'Kritischer Treffermultiplikator', 'MOD'],
    },
    combat_enemy_dr_pen_corrosion: {
      term: 'Gegnerische Schadensreduktion, Durchdringung & Korrosion',
      summary:
        'Verteidigungsdurchdringungssystem, das gegnerische Schadensreduktion (0% normal, 40% Bosse, bis zu +40% durch Missionsschlüssel-Nachteile) mittels Korrosion (divisiv) und Durchdringung (subtraktiv) durchbricht.',
      details: [
        'Basis-Schadensreduktion von Gegnern: Normale Gegner 0% / Bosse 40% (Boss-LP sind darauf abgestimmt). Missionsschlüssel-Nachteile („Gegner haben +X% Schadensreduktion“, bis zu +40%) können sie weiter erhöhen.',
        'Korrosion (Divisiv): Verringert bei Treffer 4 Sekunden lang die positive Schadensreduktion des Ziels proportional um deinen Korrosionswert% (z. B. 40% SR mit 40% Korrosion -> 40% x (1 - 0,40) = 24%; 80% SR mit 40% Korrosion -> 48%. Korrosion allein kann SR nicht unter 0% senken).',
        'Durchdringung (Subtraktiv): Zieht deine Durchdringung% direkt von der Schadensreduktion des Ziels ab. Kann SR unter 0% drücken, sodass negative Werte zu zusätzlichem erlittenem Schaden werden (z. B. -20% SR = 1,20x Schaden).',
        'Berechnungsreihenfolge: Wird immer in der spielerfreundlichen Reihenfolge „Korrosion (divisiv) -> Durchdringung (subtraktiv)“ berechnet (z. B. 40% SR -> 40% Korrosion = 24% -> 28% Durchdringung = -4% finale SR -> 1,04x Schaden).',
        'Jeglicher Schaden, einschließlich Nachbeben, wird von der Schadensreduktion des Ziels (nach Korrosion und Durchdringung) beeinflusst.',
      ],
      tags: ['Schadensreduktion', 'Durchdringung', 'Korrosion', 'Divisiv', 'Subtraktiv'],
    },
    combat_nearby: {
      term: 'In der Nähe (Innerhalb von 200px)',
      summary:
        'In Fertigkeits- und Modifikatorbeschreibungen bezeichnet „in der Nähe“ Ziele innerhalb eines Radius von 200px um deinen Mech.',
      details: [
        'Distanzprüfung: Gemessen von Mittelpunkt zu Mittelpunkt zwischen deinem Mech und dem Ziel; <= 200px erfüllt die Bedingung „in der Nähe“.',
        'Wird einheitlich bei allen bedingten Notables und Schlüsselsteinen verwendet, die „Gegner in der Nähe“ betreffen.',
      ],
      tags: ['In der Nähe', 'Distanz', '200px'],
    },

    // ---- Attributes (3 Stats) ----
    attr_calc: {
      term: 'Kalkulation (Sektor oben rechts)',
      summary:
        'Attribut aus Verbindungsknoten im Sektor oben rechts (Automatikwaffe / Ausweichen). Verbessert Ausweich-Rotation und Angriffsgeschwindigkeit.',
      details: [
        'Pro 5 Kalkulation: 1% erhöhte Ausweich-Abklingzeit-Erholungsrate.',
        'Pro 10 Kalkulation: 1% erhöhte Angriffsgeschwindigkeit für alle Waffen.',
      ],
      tags: ['Attribut', 'Kalkulation', 'Ausweich-Abklingzeit', 'Angriffsgeschwindigkeit'],
    },
    attr_drive: {
      term: 'Antrieb (Unterer Sektor)',
      summary:
        'Attribut aus Verbindungsknoten im unteren Sektor (Nahkampf / Parieren). Steigert Energiekapazität und Energiewiederherstellung.',
      details: [
        'Pro 5 Antrieb: +5 zu maximaler Energie (Flacher Bonus).',
        'Pro 10 Antrieb: 1% erhöhte Energiewiederherstellungsrate.',
      ],
      tags: ['Attribut', 'Antrieb', 'Maximale Energie', 'Energiewiederherstellung'],
    },
    attr_circ: {
      term: 'Zirkulation (Sektor oben links)',
      summary:
        'Attribut aus Verbindungsknoten im Sektor oben links (DoT / Blocken / Wiederherstellung). Steigert maximales Leben und Haltungsschaden.',
      details: [
        'Pro 5 Zirkulation: +5 zu maximalem Leben (Flacher Bonus).',
        'Pro 10 Zirkulation: 1% erhöhter Haltungsschaden.',
      ],
      tags: ['Attribut', 'Zirkulation', 'Maximales Leben', 'Haltungsschaden'],
    },

    // ---- Combat, Defense & Dodge (continued) ----
    combat_posture: {
      term: 'Haltungsanzeige & Bruch',
      summary:
        'Das Leeren der gegnerischen Haltungsanzeige auf 0 löst einen Bruch aus, wodurch Gegner ins Taumeln geraten und für einen massiven Schadensmultiplikator anfällig werden.',
      details: [
        'Wird durch erfolgreiches Parieren und Angriffe mit Haltungsschaden verringert (regeneriert sich automatisch, wenn eine Zeit lang keine Treffer erfolgen).',
        'Basis-Bruch-Multiplikator bei Bossen: 2,75x (für 3,0 Sekunden); Betäubungs-Multiplikator bei normalen Gegnern: 2,00x.',
        '„Bruch-Multiplikator“-Modifikatoren gelten für alle Waffenkategorien (einschließlich der Kompromiss-Notables CL-44-04 / CL-44-06 unten links).',
      ],
      tags: ['Haltung', 'Bruch', 'Bruch-Multiplikator'],
    },
    combat_parry: {
      term: 'Parieren (Ablenken / Just Guard)',
      summary:
        'Das Abfangen eines Angriffs innerhalb deines Schildbogens im kurzen Zeitfenster direkt nach Rechtsklick (LB/LT) löst Parieren aus: 0 erlittener Schaden, Energie wiederhergestellt und ein starker Konter.',
      details: [
        'Gegnerische Nahkampfangriffe: Verursacht hohen Haltungsschaden und verkürzt die Abklingzeit bis zum erneuten Parieren.',
        'Gegnerische Standardprojektile: Lenkt sie mit hoher Geschwindigkeit als Thermischen Schaden in Richtung Cursor/anvisiertem Ziel (oder Schützen) ab.',
        'Gegnerische Raketen: Bringt sie an Ort und Stelle zur Detonation und löst Kettenexplosionen bei umliegenden Raketen aus (Explosiver Schaden).',
        'Gegnerische Pulse (Pulsminen & expandierende Pulswellen): Löst einen EM-Lichtbogen aus, der auf Gegner und nahe Minen überspringt, Schaden verursacht und Minen sofort detoniert.',
        'Schutz vor Endlos-Parieren: Das maximale Parier-Zeitfenster beträgt 0,34s und die minimale Fehlversuchs-Abklingzeit 0,18s. Selbst nach erfolgreichem Parieren folgt nach dem aktiven Fenster eine zwingende Lücke von 0,10s; schnelles Drücken verlängert das Fenster nicht und ermöglicht keine endlosen Nahkampf-Paraden.',
        'Hinweis: „Beim Parieren“-Effekte und „Während des Blockens“-Effekte sind strikt voneinander getrennt.',
      ],
      tags: ['Parieren', 'Ablenken', 'Reflektierter Schuss', 'Kettendetonation'],
    },
    combat_guard: {
      term: 'Blocken (Blockrate, 75%-Limit) / Schilddurchmesser / Blockbruch',
      summary:
        'Gedrückthalten von Rechtsklick über das Parier-Zeitfenster hinaus geht in Blocken über. Verbraucht Energie, um frontalen Schaden stark um deine Blockrate zu mindern (50% Basis, additiv, 75%-Limit).',
      details: [
        'Blockrate (Additiv): Schadensminderung beim Blocken. Addiert „+X% Blockrate“ auf die 50% Basis, standardmäßig auf 75% begrenzt (z. B. erreicht CL-45-04 „+20% Blockrate“ 70%; „+10% zu maximaler Blockrate“ hebt das Limit auf 85%).',
        'Energiekosten: Geringer Verbrauch — Dauerhalten (6,5/s), Projektile blocken (10), Nahkampf blocken (17). Läuft die Energie leer, erleidest du ein „Blockbruch“-Taumeln.',
        'Schilddurchmesser (CL-05: flach +30 / +70 & Ausrüstungs-Affixe +6 bis +70): Erweitert den Schilddurchmesser direkt ab der 62px-Basis und erhöht Radius wie Stärke, um feindliches Feuer großflächiger abzufangen.',
      ],
      tags: ['Blocken', 'Blockrate', '75%-Limit', 'Schilddurchmesser', 'Blockbruch'],
    },
    combat_dodge: {
      term: 'Ausweichen & Ausweich-Unverwundbarkeit',
      summary:
        'Drücke Leertaste (Gamepad A) für einen schnellen Schub. Während des kurzen Unverwundbarkeitsfensters zu Beginn ergraut dein Mech stark und gleitet durch alle Angriffe hindurch.',
      details: [
        'Basis-Ausweichdauer: 0,17s / Basis-Ausweich-Unverwundbarkeit: 0,12s (nur während des Unverwundbarkeitsfensters vollständig unverwundbar).',
        'Ausweichgeschwindigkeit: Verkürzt die gesamte Ausweichanimation bei gleicher Distanz, sodass du schneller wieder handeln kannst.',
        'Schutz vor Endlos-Unverwundbarkeit: Die minimale Ausweich-Abklingzeit beträgt 0,24s, Ausweich-Unverwundbarkeit ist auf 0,20s sowie mindestens 0,08s kürzer als dein effektives Ausweichintervall begrenzt, und erneutes Ausweichen während der Unverwundbarkeit ist deaktiviert — garantiert also mindestens eine 0,08s verwundbare Lücke zwischen zwei Ausweichmanövern.',
        '„Wenn du einem gegnerischen Angriff ausweichst“-Effekte lösen aus, wenn eine gegnerische Trefferbox deinen Mech während der Ausweich-Unverwundbarkeit überlappt, ohne Schaden zu verursachen.',
        'Unverwundbarkeit nach Treffer: Erlittener gegnerischer Schaden gewährt 0,20s Unverwundbarkeitsframes (gilt nicht für Selbstschaden).',
        'Ausweich-Abklingzeit-Erholungsrate verkürzt die Abklingzeit über: Basis-AZ / (1 + Erholungsrate%) (Minimum 0,24s).',
      ],
      tags: ['Ausweichen', 'Ausweich-Unverwundbarkeit', 'Ausweichdistanz', 'Ausweich-Abklingzeit-Erholungsrate'],
    },
    combat_focus: {
      term: 'Fokus-Zielerfassung',
      summary:
        'Mit T (Gamepad R3) ein-/ausschalten. Erfasst den nächsten Gegner und richtet die Ausrichtung dauerhaft auf ihn, solange er aktiv ist.',
      details: [
        'Wechselt automatisch zum nächstgelegenen Gegner, sobald das erfasste Ziel zerstört wird.',
        'Säbel, Strahl, Gewehr und abgelenkte Projektile richten sich automatisch auf das erfasste Ziel aus.',
      ],
      tags: ['Fokus-Zielerfassung', 'Zielerfassung'],
    },
    combat_graze: {
      term: 'Streifen (Geschoss-Streifschuss)',
      summary:
        'Knappes Vorbeigleiten an einem gegnerischen Projektil oder einer Rakete ohne Treffer löst Streifen aus und stellt mit Funken und Zischen etwas Energie wieder her.',
      details: [
        'Löst maximal einmal pro gegnerischem Projektil oder Rakete aus (unbeschadetes Passieren innerhalb von +26px um deinen Mech).',
        'Stellt +2,5 Energie beim Streifen normaler Geschosse und +3,0 Energie beim Streifen von Raketen wieder her (bei Blutpreis nur visueller Effekt).',
      ],
      tags: ['Streifen', 'Energiewiederherstellung', 'Ausweichen'],
    },
    combat_tactical_cues: {
      term: 'ACS-Kritikalität & Phasenwechsel-Schockwelle',
      summary:
        'Sinkt die Haltung eines Bosses auf 25% oder darunter, erscheint ein ACS-Kritisch-Warnsignal. Bei 50% Leben lösen Bosse eine schadenslose Phasenwechsel-Schockwelle aus.',
      details: [
        'ACS KRITISCH (Bruch-Reichweite): Bei <= 25% Boss-Haltung erscheinen ein bernsteinfarbener kritischer Ring und elektrische Funken, während Treffergeräusche höher klingen.',
        'Phase-2-Schockwelle: Bei <= 50% Boss-Leben löscht nach kurzem Aufladen eine schadenslose Schockwelle umliegende gegnerische Projektile vor dem Übergang in Phase 2.',
        'FCS-Fadenkreuz: Zeigt Restmunition, Nachladefortschritt, Ausweich-Abklingzeit, Zieldistanz (m) und optimale Kampfdistanz (CQB / LOCK) um dein Fadenkreuz an.',
      ],
      tags: ['Haltung', 'Bruch', 'FCS', 'Fadenkreuz', 'Phasenwechsel'],
    },

    // ---- Charges ----
    charge_master: {
      term: 'Meister-Ladung',
      summary:
        'Stapelbarer Buff, der bei erfolgreichem Parieren erhalten wird (max. 3). Alle Meister-Ladungen gehen verloren, sobald du Trefferschaden von Gegnern erleidest.',
      details: [
        'Basiseffekt (CL-25-06): Pro Meister-Ladung 5% mehr Bruch-Multiplikator und 5% mehr Haltungsschaden (multiplikativ).',
        'Zugehörige Passive können erhöhten Schaden und verringerte Energiekosten pro Meister-Ladung hinzufügen.',
        'Erhalt bei Maximalstapeln: Selbst bei maximalen Ladungen zählt der Erhalt einer Ladung als „Erhalt einer Ladung“ (wahrt das Limit, löst aber Ladungsresonanz SM-68 aus, erneuert Champion-Ladungsdauer usw.).',
        'Wird aktiv als goldene Kugeln dargestellt, die deinen Mech umkreisen.',
      ],
      tags: ['Ladung', 'Meister-Ladung', 'Parieren', 'Haltung', 'Bruch'],
    },
    charge_champion: {
      term: 'Champion-Ladung',
      summary:
        'Stapelbarer Buff mit einer 5% Chance auf Erhalt bei Treffer (max. 3). Alle Champion-Ladungen verfallen, wenn 5 Sekunden lang keine neue erhalten wird.',
      details: [
        'Basiseffekt (CL-30-05): Pro Champion-Ladung 5% mehr Angriffsgeschwindigkeit und 5% mehr Wirkungsbereich für alle Waffen (multiplikativ).',
        'Zugehörige Passive können erhöhte Ausweich-Unverwundbarkeitsdauer und erhöhte Bewegungsgeschwindigkeit pro Champion-Ladung hinzufügen.',
        'Wird aktiv als cyanfarbene Rautenkugeln dargestellt, die deinen Mech umkreisen.',
      ],
      tags: ['Ladung', 'Champion-Ladung', 'Angriffsgeschwindigkeit', 'Wirkungsbereich'],
    },
    charge_iron: {
      term: 'Eisen-Ladung',
      summary:
        'Defensiver stapelbarer Buff, der jedes Mal erhalten wird, wenn du 20% deines maximalen Lebens verlierst (max. 3). Alle Eisen-Ladungen gehen verloren, wenn das aktuelle Leben unter 40% des maximalen Lebens fällt.',
      details: [
        'Basiseffekt (CL-27-05): Pro Eisen-Ladung 5% mehr Lebenswiederherstellung (multiplikativ) und +2% Schadensreduktion (additiv).',
        'Zugehörige Passive können erhöhten Wirkungsbereich und prozentuale Lebensregeneration pro Sekunde pro Eisen-Ladung hinzufügen.',
        'Wird aktiv als smaragdgrüne Kugeln dargestellt, die deinen Mech umkreisen.',
      ],
      tags: ['Ladung', 'Eisen-Ladung', 'Schadensreduktion', 'Lebenswiederherstellung', 'Regeneration'],
    },
    combat_dr: {
      term: 'Schadensreduktion (Additiv, 75%-Limit)',
      summary:
        'Defensivwert, der eingehenden Schaden prozentual mindert. Alle „+X% Schadensreduktion“-Quellen stapeln sich additiv bis zu einem Standardlimit von 75%.',
      details: [
        'Allgemeine Schadensreduktion, Treffer-/DoT-spezifische Reduktion, Reduktion bei >= 50% Energie, Eisen-Ladungen (je +2%) und Chance-bei-Treffer-Minderung (30% Chance auf +30%) stapeln sich alle additiv.',
        'Standardlimit ist 75%, erhöhbar auf 80% durch Knoten wie „+5% zu maximaler Schadensreduktion“ (CL-52-04).',
        '„Mehr / Weniger erlittener Schaden“ liegt in einer separaten multiplikativen Kategorie außerhalb der Schadensreduktion.',
      ],
      tags: ['Schadensreduktion', '75%-Limit', 'Erlittener Schaden', 'Additiv'],
    },

    // ---- Weapons, Heat Areas & Auto Guns ----
    weapon_main_slot: {
      term: 'Haupt- / Nahkampfwaffen-Slot',
      summary:
        'Primärer Waffenslot, gesteuert mit Linksklick (X / RB). Wechsle in der Garage zwischen Säbel und Hitzewaffe (Strahl).',
      details: [
        'Säbel: Fächerförmiger Hieb mit Physischem Schaden (36 Basis-Angriffskraft, 4,8 Haltungsschaden, 7% Basis-Krit-Chance). Neben normalen Hieben zählen auch Wurfsäbel, Lichtwelle, Tornado und Ladungsnova als Nahkampfangriffe.',
        'Ladungsnova (Stern der Festung): Gedrückt halten zum Kanalisieren eines kreisförmigen Nahkampfangriffs, der bei 2s Basiszeit volle Stärke erreicht (Basisradius 48–260px, 0,8x–12,0x Schaden). Die Kanalisiergeschwindigkeit skaliert mit der Nahkampf-Angriffsgeschwindigkeit.',
        'Tornado (3 Treffer): Bleibt an Ort und Stelle und verursacht schnellen Nahkampfschaden (50% Stärke). Tickrate skaliert mit Nahkampf-Angriffsgeschwindigkeit, Radius mit Nahkampf-Reichweite. Die Reichweite der Lichtwelle (50% Stärke) skaliert ebenfalls mit Nahkampf-Reichweite.',
        'Strahl (Hitzewaffe): Verbraucht kontinuierlich Energie beim Projizieren einer Hitzezone. Verursacht standardmäßig keinen Haltungsschaden und kann nicht kritisch treffen.',
      ],
      tags: ['Säbel', 'Strahl', 'Nahkampfangriff', 'Garage'],
    },
    weapon_heat_area: {
      term: 'Hitzewaffen & Hitzezonen',
      summary:
        'Waffen, die bei gedrücktem Angriff kontinuierlich Energie verbrauchen, um eine „Hitzezone“ zu projizieren, die Gegnern darin Thermischen Schaden pro Sekunde zufügt.',
      details: [
        'Gegner in einer Hitzezone erleiden fortlaufend deren Thermischen Schaden pro Sekunde (Strahl-Basis: 34/Sek.).',
        'Überlappende Hitzezonen (mehrere Strahlen, Trugbild-Strahlen, Abwärme-Nova, Schwarzkörper-Hitzezonen usw.) stapeln keinen Schaden — es wirkt jeweils nur der höchste Thermische DPS, der den Gegner überlappt.',
        'Durch Abwärme-Nova (SM-47) und Schwarzkörper-Hitzezone (CL-61-04) erzeugte Hitzezonen erben einen Prozentsatz des auslösenden Trefferschadens (nach Krit; vor Bruch/Statusleiden/Reduktion) und skalieren zusätzlich mit den thermischen MODs der Ursprungswaffe (Thermalkern, Kernschmelze und Inferno: Thermischer Schaden, Beschleunigung, Hitzezonen-Breite, Kernschmelze und Dauer). Allgemeiner Schaden, Bruch, Statusleiden und SR greifen nicht doppelt (nur Kritische Treffer können doppelt wirken).',
        'Sobald ein Gegner eine Hitzezone verlässt, klingt der verbleibende Thermische DPS rasch auf 0 ab.',
        'Verursacht standardmäßig keinen Haltungsschaden. Mit dem Knoten oben links „Thermischer Schaden verursacht auch Haltungsschaden“ wird moderater Haltungsschaden abhängig vom Thermischen DPS zugefügt (Basis-Max 12/Sek., skaliert mit Haltungsschaden und Magnetisiert).',
      ],
      tags: ['Strahl', 'Thermischer Schaden', 'Hitzewaffe', 'Hitzezone', 'Abklingen'],
    },
    weapon_gun_cat: {
      term: 'Kategorie Automatikwaffe (Automatisches Feuer)',
      summary:
        'Automatische Sekundärwaffen für den Nebenwaffen-Slot. Es gibt drei Archetypen: Gewehr (Physisch), Rakete (Explosiv) und Puls (EM).',
      details: [
        'Gewehr (Startwaffe): Feuert automatisch Hochgeschwindigkeits-Physischgeschosse auf den nächsten Gegner, unabhängig von Cursor oder Zielerfassung (980px/s Basisgeschwindigkeit, 2,0s Basislebensdauer, 6% Basis-Krit-Chance). Passive ermöglichen Gegnerdurchdringung, Bildschirmrand-Abpraller (erneuert Trefferfähigkeit nach Abprall) und Projektilgeschwindigkeitsskalierung.',
        'Rakete: Erfasst automatisch mehrere Gegner in Reichweite und feuert das gesamte Magazin in einer Salve ab (bündelt alle Raketen auf ein Einzelziel; 5% Basis-Krit-Chance). Jede Vollmagazin-Salve zählt als 1 „Abfeuern“-Ereignis. Nach dem Start verfolgt jede Rakete nur Gegner im vorderen Suchkegel (+/-75 Grad, ~78% Reichweite) und fliegt geradeaus, wenn kein Ziel erfasst ist. Passive verbessern die Zielverfolgung und spalten bei Treffer 4 Mini-Raketen ab.',
        'Puls: Sendet automatisch eine 360-Grad-EM-Schockwelle um deinen Mech aus, sobald Gegner in Reichweite kommen (36,0 Basisschaden, 9% Basis-Krit-Chance). Passive ermöglichen erneutes Auslösen und vergrößerten Radius.',
      ],
      tags: ['Automatikwaffe', 'Gewehr', 'Rakete', 'Puls', 'Mehrfach-Zielerfassung'],
    },
    weapon_ammo_gen: {
      term: 'Magazin, Nachladen & Munitionserzeugung',
      summary:
        'Munitionsregeln für Automatikwaffen. Bestimmte Passive erzeugen bei Nahkampfangriffen, Parieren oder erfolgreichem Ausweichen direkt einen Prozentsatz der maximalen Magazingröße als Munition.',
      details: [
        'Erhöhte Magazingröße gilt für die maximale Kapazität aller Automatikwaffen (Gewehr, Rakete und Puls).',
        'Munitionsfreies Feuern, sofortiges Nachladen und Munitionserzeugung verkürzen Nachladepausen drastisch.',
        'Splitter (CL-34-03): Feuert bei Automatikwaffen-Treffer 3 Splittergeschosse vom Gegner nach außen mit 100% Waffenstärke ab.',
      ],
      tags: ['Magazingröße', 'Nachladegeschwindigkeit', 'Munitionserzeugung', 'Splitter'],
    },

    // ---- MOD System ----
    mod_overview: {
      term: 'MOD-Matrix (Basis 2x4 -> Max. 3x4 Puzzle-Raster)',
      summary:
        'Jede Waffe — einschließlich Säbel — besitzt ihr eigenes 2x4-MOD-Raster (8 Felder), erweiterbar auf bis zu 3x4 (12 Felder) per Erweiterungs-Patch. Doppelte MOD-Familien können nicht gleichzeitig auf derselben Waffe ausgerüstet werden, selbst bei unterschiedlichen Größen.',
      details: [
        'Beute: Sehr seltener Drop von normalen Gegnern; 1+ garantierter Drop von Bossen und Zerstörungszielen.',
        'Raster pro Waffe: MOD-Raster gehören zu jeder einzelnen Waffeninstanz (UID) statt zum Waffentyp — mit Doppel-Automatikwaffen (SM-67) kannst du also zwei identische Automatikwaffen getrennt bestücken.',
        'Keine doppelten Familien: Pro Waffe passt nur eine MOD jeder Familie (Größenvarianten wie Einschlag S/M/L, Kondensator S/M/L, Vergrößern S/L, Großes Magazin S/L und Schnellnachladen S/L zählen zur selben Familie).',
        'Raster-Erweiterung: Ein Erweiterungs-Patch am Patch-Terminal hat eine geringe Chance, ein gewähltes Feld in der 3. Reihe freizuschalten (bis zu 3x4 = 12 Felder).',
        'Ausrüsten: Öffne die MOD-Ansicht über die Schaltfläche „MOD X/8-12“ in der Garage zum Platzieren, Drehen (R / Rechtsklick) oder Entfernen. Beim Verkauf einer Waffe werden alle eingesetzten MODs automatisch zurückgegeben.',
      ],
      tags: ['MOD', 'Garage', 'Puzzle-Raster', 'Beute', 'Erweiterungs-Patch', 'Einzigartige Familie'],
    },
    mod_specials: {
      term: 'Wichtige MOD-Effekte (Alle Multiplikativ Mehr / Weniger)',
      summary:
        'Numerische MOD-Boni wirken als „Mehr / Weniger“-Multiplikatoren. Kombiniere verschiedene MOD-Familien, um deinen Build über mehrere Achsen zu multiplizieren.',
      details: [
        'Mehrfachschuss (6 Felder): Fügt einen zusätzlichen Angriff hinzu (extra Gewehr-/Raketenschuss, zweiter Strahl, rückwärtiger Säbelhieb, zusätzlicher Puls).',
        'Spaltung (5 Felder): Feuert bei Treffer Mini-Projektile auf bis zu 3 nahe Gegner für 25% (1/4) Schaden ab.',
        'Vergrößern L (4 Felder): 75% mehr Wirkungsbereich & Reichweite / Vergrößern S (2 Felder): 32% mehr Wirkungsbereich & Reichweite / Übertaktung (4 Felder): 28% mehr Schaden & 10% mehr Angriffsgeschwindigkeit.',
        'Geschmeidig (3 Felder): 20% mehr Angriffsgeschwindigkeit / Brecher (3 Felder): 40% mehr Haltungsschaden & 30% mehr Bruch-Multiplikator / Katalysator (3 Felder): 50% mehr Statusleiden-Chance & 30% mehr Statusleiden-Aufbaueffizienz / Geschwindigkeit (3 Felder): 26% mehr Schaden & 35% mehr Projektilgeschwindigkeit.',
        'Großes Magazin L (2 Felder): 45% mehr Magazingröße / Großes Magazin S (1 Feld): 20% mehr Magazingröße / Schnellnachladen L (2 Felder): 45% mehr Nachladegeschwindigkeit / Schnellnachladen S (1 Feld): 20% mehr Nachladegeschwindigkeit.',
        'Einschlag S/M/L (1–3 Felder variabel): Mehr Schaden (S: 12% / M: 26% / L: 45%) / Kondensator S/M/L (1–3 Felder variabel): Weniger Energiekosten (S: 12% / M: 26% / L: 45%).',
        'Hitzewaffen-MODs (4 Typen): Thermalkern (32% mehr Thermischer Schaden, 15% mehr Breite), Inferno (35% mehr Thermische Schadensbeschleunigung, +0,8s Dauer), Kernschmelze (22% mehr erlittener Schaden durch Kernschmelze-Debuff, 18% mehr Thermischer Schaden), Kühlkörper (28% weniger Hitzewaffen-Energiekosten, 12% mehr Reichweite).',
        'Thermisches Nicht-Treffer-Verhalten: Thermischer Schaden durch Strahlen und Hitzezonen ist kontinuierlicher Schaden über Zeit statt Treffern (löst keine Treffereffekte wie Champion-Ladung oder Spaltung aus).',
        'Querschläger-Paketmunition (CL-13-01): Gewehrgeschosse durchdringen Gegner und prallen an Bildschirmrändern ab, wobei sie nach dem Abprall erneut treffen können, bis ihre Lebensdauer (3,0s Basis) abläuft.',
        'Kostenloser Nahkampfschwung-Notable (CL-32-03): Nahkampfangriffe haben eine 25% Chance, keine Energie zu kosten.',
      ],
      tags: ['Mehrfachschuss', 'Spaltung', 'Einschlag', 'Mehr', 'Weniger', 'Multiplikativ'],
    },
    mod_irregular: {
      term: 'Datensplitter & Irreguläre MODs',
      summary:
        'Der Verkauf von MODs bringt neben Gold auch Datensplitter. Das Abschließen der Rang-V-Meilensteine schaltet einen Shop-Tab frei, um MODs in risikoreiche, extrem starke Irreguläre MODs zu korrumpieren.',
      details: [
        'Datensplitter erhalten: Werden bei jedem MOD-Verkauf zusätzlich zu Gold gewonnen — per Einzelverkauf, Massenverkauf, Duplikat-Autoverkauf oder Gegenstandsfilter-Autoverkauf (höhere Seltenheit und Feldzahl liefern mehr Datensplitter).',
        'Freischaltbedingung: Schließe den Rang-V-Vollabschluss-Meilenstein (M1–M11) ab, um den Tab „Irreguläre MOD“ im Shop freizuschalten.',
        'Irregularisierungs-Effekt: Multipliziert die Basiswerte der MOD mit 1,1x–1,3x und fügt 1 zufälligen Wert aus dem globalen MOD-Pool mit invertiertem Effekt (Mehr <-> Weniger) in 0,5x–0,8x Stärke hinzu. Irreguläre MODs können beliebig oft für dieselben Kosten neu gerollt werden.',
        'Erkennung & Schutz: Irreguläre MODs tragen das Präfix „Irreguläre “ mit violetter Hervorhebung und sind dauerhaft vor Duplikat-Autoverkauf (Standard-Behaltgrenze: 3) sowie Gegenstandsfilter-Autoverkauf geschützt.',
      ],
      tags: ['MOD', 'Datensplitter', 'Irreguläre MOD', 'Shop', 'Rang V', 'Autoverkauf-Schutz'],
    },

    // ---- Resources, Keystones & Progression ----
    res_hp_en: {
      term: 'Leben & Energie',
      summary:
        'Erreicht das Leben 0, endet die Mission in einer Niederlage. Energie ist deine Aktionsressource für Säbelhiebe, Strahlfeuer, Ausweichen und Blocken.',
      details: [
        'Leben: +3 Basis pro Stufenaufstieg und +5 Basis pro 5 Zirkulation. Reparatur (R / Y) stellt bis zu 3-mal pro Mission 40% des maximalen Lebens wieder her.',
        'Stufe & Erfahrung: Max. Stufe 100. Benötigte EP steigen ab Stufe 80 stark an; Stufe 90+ und 95+ sind für dediziertes Endgame-Farmen ausgelegt.',
        'Energie: Beginnt 0,45s nach Ende des Verbrauchs zu regenerieren (pausiert beim Blocken oder Strahlfeuer). +5 Basis pro 5 Antrieb.',
      ],
      tags: ['Leben', 'Energie', 'Reparatur', 'Wiederherstellung'],
    },
    res_keystones: {
      term: 'Schlüsselstein-Passive',
      summary:
        'Build-prägende Passivknoten am äußeren Rand des Fertigkeitsbaums, die die Spielweise deines Mechs grundlegend verändern.',
      details: [
        'Blutpreis (SM-64): Maximale/aktuelle Energie wird 0 und kann nicht wiederhergestellt werden; alle Energiekosten werden stattdessen mit Leben bezahlt.',
        'Omnidirektionales Parieren (SM-65): Kann nicht Blocken, aber dein Schild entfaltet sich in einem vollen 360-Grad-Bogen.',
        'Wurfsäbel (SM-66): 75% weniger Nahkampfschaden, schleudert aber deinen Säbel Richtung Cursor, sodass er auf Hin- und Rückflug doppelt trifft (Angriffsgeschwindigkeit skaliert Wurfintervall und Fluggeschwindigkeit).',
        'Doppel-Automatikwaffen (SM-67): Kann keine Nicht-Automatikwaffen ausrüsten, erlaubt aber das gleichzeitige Ausrüsten von Automatikwaffen in Waffe 1 und Waffe 2.',
        'Ladungsresonanz (SM-68): Der Erhalt einer Ladung hat eine 50% Chance, +1 Ladung jedes Typs zu gewähren. Der Verlust einer Ladung entfernt jedoch alle Ladungen jedes Typs.',
        'Einäscherer (SM-69): Kontinuierliches Verwenden einer Hitzewaffe gewährt 1 Einäscherer-Stapel pro Sekunde. Bei n Stapeln skaliert Thermischer Schaden quadratisch um +(15n + 8n^2)% mehr und Energiekosten um +(12n + 6n^2)% mehr. In Kombination mit Blutpreis (SM-64) skalieren die Lebenskosten proportional zum maximalen Leben, sodass der Kostenmalus erhalten bleibt.',
        'Statusleiden-Meisterschaft (SM-142): 50% weniger Trefferschaden, aber 400% mehr Statusleiden-Aufbaueffizienz.',
        'Thermischer Krit (SM-165): 30% weniger Thermischer Schaden, aber Thermischer Schaden kann kritisch treffen (5% Basis-Krit-Chance).',
        'Überladung (SM-173): Kritischer Treffermultiplikator ist auf 100% festgelegt, aber ein Kritischer Treffer gewährt 4 Sekunden lang „Überladung“ (20% mehr Schaden und Haltungsschaden).',
      ],
      tags: ['Blutpreis', 'Omnidirektionales Parieren', 'Wurfsäbel', 'Doppel-Automatikwaffen', 'Ladungsresonanz', 'Einäscherer', 'Überladung', 'Thermischer Krit'],
    },
    combat_outer_mechanics: {
      term: 'Außencluster-Mechaniken (Riss, Rächer, Thermische Dauer & Projektilabfang)',
      summary:
        'Spezialisierte Buffs, Debuffs und Kampfmechaniken, die in den äußeren Clustern des Fertigkeitsbaums freigeschaltet werden.',
      details: [
        'Riss (SM-108): Fügt einem Gegner bei Treffer 1 Stapel hinzu (individuelle 3s Dauer, max. 20 Stapel). Jeder Stapel lässt das Ziel 2% mehr Haltungsschaden erleiden (bis zu 40% mehr).',
        'Rächer (SM-76): Löst bei erlittenem Trefferschaden für 4 Sekunden aus und gewährt 30% mehr Kritische Trefferchance.',
        'Thermischer Dauerzähler (SM-176 / SM-181): Zählt aufeinanderfolgende Sekunden, die jeder Gegner Thermischen Schaden erleidet (setzt zurück, wenn Thermischer DPS endet). Steuert Burst-Abklingen (SM-176) und ansteigende +25% mehr pro Sekunde bis +250% (SM-181), live in der brennenden DPS-Anzeige des Gegners sichtbar.',
        'Automatikwaffen-Projektilabfang (SM-109): Direkt von Automatikwaffen abgefeuerte Projektile zerstören gegnerische Geschosse und Raketen (2 Treffer für Raketen) bei Kollision (abgeleitete Projektile wie Spaltung oder Splitter fangen nicht ab).',
        'Elementar-Krit-Auslöser (CL-85): Physischer Krit gewährt 4s lang +15% Schadensreduktions-Durchdringung (Hypermassen-Panzerbruch); EM-Krit gewährt 4s lang 4% max. Energieregeneration/s & 20% mehr Haltungsschaden (Magnetpuls-Erholung); Explosiver Krit gewährt 4s lang 20% mehr Nachladegeschwindigkeit & Wirkungsbereich (Sternbeben-Druckwellenstreuung).',
        'Effektiver DPS & Baumvorschau: DPS-Anzeigen in Garage und Fertigkeitsbaum simulieren Dauerkampf gegen einen Standardboss (40% Basis-SR) unter Einbeziehung von Trefferzahl, Krits, Korrosion/Durchdringung, Bruch-Laufzeit, Ladungen und typischer bedingter Buff-Laufzeit (etwa 70–85% Energie). Ziellebensbasiertes Nachbeben wird separat statt im festen DPS angezeigt.',
        'Leerer Loadout-Reset: Das Laden eines ungenutzten Loadout-Slots in der Garage bietet an, alle 5 Ausrüstungsslots und den Fertigkeitsbaum sauber zurückzusetzen (alle besessene Ausrüstung und SP bleiben erhalten).',
      ],
      tags: ['Riss', 'Rächer', 'Überladung', 'Thermische Dauer', 'Projektilabfang', 'Loadout'],
    },

    // ---- Endgame & Gear ----
    res_endgame_keys: {
      term: 'Missionsschlüssel (Rang I – XVI)',
      summary:
        'Endgame-Fortschritt, freigeschaltet nach Abschluss von M11. Der Abschluss von M11 garantiert einen „M1-Schlüssel I“; das Einsetzen eines Schlüssels skaliert Schwierigkeit und Beute dieser Mission nach Rang.',
      details: [
        'Wiederverwendbar & pro Mission einsetzbar: Standard-Missionsschlüssel werden beim Einsatz nicht verbraucht und können für jede Mission M1–M11 unabhängig eingesetzt werden.',
        'Quadratische Skalierung: Von Rang I bis XVI steigen gegnerisches Leben (bis ~70x), Angriff (bis ~16x) und gleichzeitige Spawns (bis +32 gesamt, 5 gleichzeitig) stark an. Basis-Rang-Belohnungsmultiplikatoren bleiben moderat (~11,5x max., ~2x Basis-Ausrüstungsrate), sodass starke Schlüsselmodifikatoren der Hauptmotor der Beuteskalierung sind.',
        'Höhere Ränge & Priorität ungespielter Missionen: Die Chance auf einen Schlüssel von Rang+1 steigt je nach Abschlussrate des aktuellen Rangs (0/11–11/11) auf bis zu 85% und bevorzugt Missionen, die du weder abgeschlossen hast noch für die du einen Schlüssel besitzt. Eroberung (M9) garantiert mindestens 1 Schlüssel pro Eroberung.',
        'Schlüsselmodifikatoren (Bis zu 3 Paare): Jeder Modifikator paart 1 Nachteil (Gegner-Buffs, bis +40% gegnerische Schadensreduktion, Gegner-Krit-Buffs oder Spieler-Debuffs wie weniger Schaden, mehr erlittener Schaden, verringerte Blockrate/SR/Bruch-Multiplikator/Lebenswiederherstellung/Krit-Chance) mit 1 Vorteil (Gegner-Nerfs, Spieler-Buffs oder massive Beutemultiplikatoren für MODs, Ausrüstung, Gold, EP, Patches und Schlüssel).',
      ],
      tags: ['Endgame', 'Missionsschlüssel', 'Rang I-XVI', 'Eroberung'],
    },
    res_equip_affixes: {
      term: '5-Slot-Ausrüstung & Affix-Stufen (T5 – T0)',
      summary:
        'Schlüsselmissionen lassen zufällige Ausrüstung für 5 Slots fallen (Waffe 1, Waffe 2, Flügel, Booster, Systemkern). Die Affix-Anzahl wird als „Gegenstandsname (N)“ angezeigt.',
      details: [
        'Startausrüstung: Du startest nur mit Waffe 1 (Säbel) und Waffe 2 (Gewehr). Flügel, Booster und Systemkern bleiben leer, bis sie erbeutet werden.',
        'Affix-Anzahl: 1–6 Affixe pro Gegenstand; selbst Rang-I-Drops rollen typischerweise 2–3 (6-Affix-Gegenstände sind auf allen Rängen extrem selten). Höhere Ränge begünstigen stark höhere Stufen (T1) und mehr Affixe.',
        'Affix-Stufen (T5–T1 + Außergewöhnliches T0): T5–T1-Maximalwerte orientieren sich an Fertigkeitsbaum-Notables, wobei selbst T5 bei ~30% des Maximums startet. Ab Rang XIV (14) besteht bei Drops eine geringe Chance auf erstklassige „T0“-Affixe (1,5x T1-Maximum).',
        'T0- & Patch-Regeln: T0-Affixe behalten ihren T0-Status bei Neuroll-Patches und Justier-Patches. Upgrade-Patches und Zusatz-Patches können jedoch niemals T0 erzeugen (ausschließlich Drop ab Rang XIV+).',
        'Implizite Rahmenwerte: Flügel (Bewegungsgeschwindigkeit + Ausweich-AZ-Erholung / Unverwundbarkeit), Booster (Maximale Energie + Energiewiederherstellung) und Systemkern (Maximales Leben + Lebensregeneration/s) tragen eingebaute implizite Werte, die automatisch mit dem Ausrüstungsrang (I–XVI) skalieren.',
        'Auto-MOD-Transfer: Beim Ausrüsten einer neuen Waffe mit leerem MOD-Raster werden eingesetzte MODs automatisch von deiner bisherigen Waffe übertragen (manueller Transfer ist ebenfalls verfügbar). Unter „Alle Ausrüstung“ in der Garage kannst du alle Slots gemeinsam durchsuchen und verwalten, einschließlich Doppel-Automatikwaffen.',
        'Waffenlokale Affixe: Waffe 1 und Waffe 2 rollen exklusiv lokale „Basis-Angriffskraft“ (T1 max. +160% / T0 max. +240%) und „Basis-Angriffsgeschwindigkeit“ (T1 max. +25% / T0 max. +38%). Sieh in der Affix-Referenz (affixes.html) alle Slot-Regeln nach.',
      ],
      tags: ['Ausrüstung', 'Affixe', 'Stufen', 'T0', 'Flügel', 'Booster', 'Systemkern', 'Basis-Angriffskraft'],
    },
    res_weapon_enhance: {
      term: 'Waffenverstärkung (+15% Zinseszins / Erfolgsrate / Limit-Freischaltungen)',
      summary:
        'Verstärke Waffen im Tab „Waffenverstärkung“ des Shops auf +1, +2 und höher. Jede Verstärkungsstufe erhöht die Basis-Angriffskraft der Waffe um 15% multiplikativ.',
      details: [
        'Erfolgsraten: +1 ist 100%, +2 ist 90%, +3 ist 80%, +4 ist 70%, +5 ist 60%. Ab +6 sinkt die Erfolgsrate um ~0,78x pro Stufe, ohne jemals 0% zu erreichen (Fehlschläge zerstören die Waffe niemals).',
        'Goldkosten: Steigen progressiv von +1 ($250) bis +5 ($6.800) und wachsen ab +6 über exponentielle + quadratische Skalierung steil an.',
        'Limit-Freischaltungen: Rang-I-Vollabschluss schaltet Verstärkung frei (max. +1); weitere Meilensteine erhöhen das Limit auf +2 bis +5, und der Rang-XVI-Vollabschluss hebt das Limit vollständig auf.',
      ],
      tags: ['Waffenverstärkung', 'Shop', 'Zinseszins', 'Limit-Freischaltung'],
    },
    res_milestones: {
      term: 'Meilenstein-Freischaltungen & Fortschritt (17 Stufen)',
      summary:
        'Der Abschluss aller Missionen M1–M11 auf Normal sowie jedem Rang I–XVI (insgesamt 17 Meilensteinstufen) schaltet schrittweise Endgame-Einrichtungen, Kampfereignisse, Verstärkungslimits, Sternengucker-Punkte und Loadout-Slots frei.',
      details: [
        'Normal-Abschluss (M1–M11): Schaltet Endgame (Missionsschlüssel), MOD-Shop und Loadout-Slot 1 frei.',
        'Rang-I-Abschluss: Schaltet Waffenverstärkung (max. +1) und das Missionsereignis „Overdrive-Bake“ (max. 1) frei.',
        'Rang-II-, VIII- & XIII-Abschluss: Gewährt je +1 Sternengucker-Punkt (3 Pkt. gesamt) für Aszendenz-Bäume.',
        'Rang-III-Abschluss: Schaltet das „Patch-Terminal“ frei und ermöglicht Drops aller 5 Patch-Typen in Missionen.',
        'Rang-IV- & VI-Abschluss: Schaltet Anomalierahmen-Eindringlinge frei („BUG-404“ ab Rang IV; „ERR-500“ zusätzlich ab Rang VI).',
        'Rang-V-Abschluss: Schaltet „Irreguläre MOD“ im Shop (MODs mit Datensplittern korrumpieren), +1 Loadout-Slot und -20% MOD-Shop-Neurollkosten frei.',
        'Rang-VII-, IX- & XII-Abschluss: Erweitert Ereignislimits (Rang VII: bis zu 2 Baken mit Doppelaktivierung; Rang IX: bis zu 2 Eindringlinge; Rang XII: bis zu 3 Eindringlinge).',
        'Weitere Freischaltungen: Waffenverstärkungslimits (Rang I: +1 / IV: +2 / VII: +3 / X: +4 / XIII: +5 / XVI: Unbegrenzt), bis zu 6 Loadout-Slots sowie permanente Dropraten-Boni für Ausrüstung, MODs, Patches, Hochstufen-Rolls, 6-Affix-Gegenstände und Schlüssel.',
        'ARCHIV (Aufzeichnungen & Kompendium): Durchstöbere freigeschaltete Geheimprotokolle, Prüfer-Übertragungen (jede gesehene Zeile wird automatisch protokolliert), Fragmente und Blaupausen über den Neu-Tab oder Kategorietabs.',
      ],
      tags: ['Endgame', 'Meilensteine', 'Freischaltungen', 'Sternengucker', 'Loadout', 'Archiv'],
    },
    sys_patch_terminal: {
      term: 'Patches (5 Typen) & Patch-Terminal',
      summary:
        'Durch Abschluss der Rang-III-Meilensteine freigeschaltet, erlaubt das PATCH-TERMINAL in der Basis den Einsatz von 5 verbrauchbaren Patch-Typen aus Missionen zum Herstellen von Ausrüstungs-Affixen und MOD-Slots.',
      details: [
        'Neuroll-Patch: Ändert 1 gewähltes Affix in einen anderen Affix-Typ bei Erhalt der Stufe (100% Erfolg; behält T0).',
        'Justier-Patch: Würfelt den Zahlenwert von 1 gewähltem Affix neu bei Erhalt von Stufe und Typ (100% Erfolg; behält T0).',
        'Upgrade-Patch: Chance, 1 gewähltes Affix um 1 Stufe bis T1 anzuheben; niedrigere Stufen gelingen leichter (T5->T4: 65% / T4->T3: 40% / T3->T2: 18% / T2->T1: 5%; kann nicht auf T0 aufwerten; Fehlschlag behält das Affix).',
        'Zusatz-Patch: Chance, einem Gegenstand 1 neues Affix bis maximal 6 Affixe hinzuzufügen; weniger vorhandene Affixe gelingen leichter (0->1: 90% / 1->2: 75% / 2->3: 55% / 3->4: 35% / 4->5: 15% / 5->6: 5%; kann kein T0 rollen).',
        'Erweiterungs-Patch: Chance, 1 gewähltes Feld in der 3. MOD-Reihe einer Waffe freizuschalten, bis maximal 12 Felder (1. Feld: 30% / 2.: 15% / 3.: 7% / 4.: 3%).',
      ],
      tags: ['Patch', 'Patch-Terminal', 'Herstellung', 'Neuroll-Patch', 'Justier-Patch', 'Upgrade-Patch', 'Zusatz-Patch', 'Erweiterungs-Patch'],
    },
    sys_uber_bosses: {
      term: 'UBER-Schlüssel & UBER-Bosse (Jenseits von Rang XVI)',
      summary:
        'Wenn ein Rang-XVI-Bossmissionsschlüssel (M2 / M3 / M5 / M6 / M8 / M10 / M11) fällt, besteht eine 12% Chance, dass er zu einem verbrauchbaren „UBER-Schlüssel“ mutiert. Eingesetzt überspringt er normale Wellen und wirft dich direkt gegen einen UBER-Boss mit eigenen Angriffsmustern.',
      details: [
        'Separater Slot & Auto-Nachlegen: Wird getrennt von normalen Missionsschlüsseln über den „UBER“-Schalter neben dem Schlüsselslot verwaltet (deaktiviert Standard-Schlüsselmods und hüllt die Karte in schimmerndes Violett). Verbraucht 1 Schlüssel pro Einsatz und legt automatisch den nächsten passenden UBER-Schlüssel nach.',
        'Einheitliche Zähigkeit & permanente Buffs: Alle 7 UBER-Bosse (M2/M3/M5/M6/M8/M10/M11) teilen Basis-Leben und Missionsskalierung des Endprüfers (SHOOTING STAR) bei 5x normaler Rang-XVI-Haltbarkeit plus +15% Schadensreduktions-Durchdringung und +20% Aktionsgeschwindigkeit mit gnadenloser Verkettung.',
        'Signatur-Debuffs & Statusleiden: UBER-Angriffe verursachen Korrosion (-40–45% SR, -25–35% Blockrate), Kauterisieren (-75% Lebenswiederherstellung), Verlangsamung (-50–55% Bewegungsgeschwindigkeit), Energieleck (-80% Energiewiederherstellung / -70% Lebenswiederherstellung bei Blutpreis) und starken Trauma-/Magnetisiert-/Nachbeben-Aufbau (Statusleiden-Vermeidung und Reparatur-Immunität helfen).',
        'UBER-Boss-Erweiterungen & Protokolle: M2 Nachbild-Kreuzhieb & 10 Holo-Geschütze / M3 Kreuz-Teppichbombardement & 8-fach spaltende Kernraketen / M5 4-Wege-Konvergenz-Thermalstrahlen & Vierfach-Hitzenovas / M6 7-Hieb-Halbmond-Iai & 5 kreisende beschworene Klingen / M8 Dreifach-Fächerstrahlen, synchronisierte Laserketten & 8-Wege-Kreuzpulse / M10 Hochspannungs-Teslanetz, Dual-Puls-Gravitationsbrunnen & Dreifach-Fächergewehre / M11 20-Wege-Sperrfeuer, 6 fegende Thermalstrahlen, 5-Wellen-Prismen & Dreifach-Laser-Sternenfall. Begegnungs-/Abschluss-Übertragungen werden im ARCHIV unter „Uber-Aufzeichnungen“ gespeichert.',
      ],
      tags: ['Endgame', 'UBER', 'UBER-Schlüssel', 'UBER-Boss', 'Korrosion', 'Kauterisieren', 'Verlangsamung', 'Energieleck'],
    },
    sys_stargazer: {
      term: 'Sternengucker (Aszendenz-Baum) & 3 exklusive Starts',
      summary:
        'Die 3 Startabteilungen des Fertigkeitsbaums (Kalkulation / Antrieb / Zirkulation) schließen einander aus und lassen dich 1 Sternengucker-Aszendenz-Baum deiner gewählten Abteilung wählen.',
      details: [
        'Neun Protokolle in drei Abteilungen: Kalkulation („ALG::2048 / 4096 / 8192“), Antrieb („MK-7102/D / MK-7205/D / MK-7309/D“) und Zirkulation („Sigma-3104.C / Omega-3208.C / Phi-3316.C“) — je 3 pro Abteilung.',
        'Exklusiver Start & Zurücksetzen: Das Wählen eines Startknotens sperrt die anderen beiden. Du kannst die Startabteilung gegen eine Rücksetzgebühr wechseln, wenn dein zugewiesener Pfad einen anderen Start verbindet (oder bei 0 anderen Knoten); dein bisheriger Sternengucker wird vollständig erstattet.',
        'Auswahl & Punkte: Verdiene Sternengucker-Punkte (SG-Pkt.) durch Meilensteine (Rang II, VIII, XIII). Öffnest du den Fertigkeitsbaum mit >= 1 SG-Pkt., öffnet sich das Auswahlmenü und entfaltet deine gewählte Aszendenz in der Baummitte.',
        'Visuelle Transformation: Die Wahl eines Sternenguckers verändert die Kampfsilhouette deines Mechs sowie das Design der Rückenbewaffnung passend zum Protokoll.',
      ],
      tags: ['Endgame', 'Sternengucker', 'Aszendenz', 'Startknoten', 'Kalkulation', 'Antrieb', 'Zirkulation'],
    },
    res_garage_shop_extra: {
      term: 'Trainingspuppe (DPS-Test), Massenverkauf & MOD-Shop',
      summary:
        'Teste deinen Build an der Trainingspuppe in der Garage, um Live-Lebens-DPS und Haltungs-DPS zu messen. Nach Abschluss von M11 kannst du MODs direkt im Shop kaufen und neu rollen.',
      details: [
        'Trainingspuppe: Zeigt gleitenden 5-Sekunden-DPS, Spitzen-DPS, Gesamtschaden, Haltungs-DPS und Bruch-Anzahl. Schalte Puppenangriffe EIN/AUS, um Parier- und Block-Builds zu prüfen.',
        'Massenverkauf & Sperrschutz: Sowohl Ausrüstungs- als auch MOD-Ansicht unterstützen Mehrfachauswahl und gefilterte Alles-Auswählen-Massenverkäufe (ausgerüstete und gesperrte Gegenstände sind geschützt). Beim Überfahren einer Waffe werden alle Werte (Angriffskraft, DPS, Geschwindigkeit, Nachladen, Magazin, Reichweite) im Direktvergleich mit deiner ausgerüsteten Waffe angezeigt.',
        'Duplikat-MOD-Autoverkauf & Regelbasierter Gegenstandsfilter: Konfiguriere priorisierte BEHALTEN-/VERKAUFEN-Regeln für Ausrüstung, Missionsschlüssel und MODs unter „GEGENSTANDSFILTER“ (nach Slot, Rang, Affix-Anzahl, Hochstufen-Anzahl, Ziel-Affixen, gesperrten Schlüsselnachteilen, Hochbelohnungs-Schlüsseln, MOD-Familie/-Größe, Früh-/Mittel-/Endgame-Vorlagen, JSON-Import/-Export und Inventaranwendung; ausgerüstete, gesperrte, eingesetzte Schlüssel und dein letzter Schlüssel bleiben stets geschützt).',
        'Shop-Waffen & MOD-Markt: Abschluss von M3 schaltet den Shop frei (Strahl, Rakete und Puls für je $500). Abschluss von M11 schaltet 6 zufällig geformte MODs für je $1.000 frei (rollen beim Verlassen der Basis automatisch neu; manuelles Gold-Neurollen erhöht die Kosten jeweils um +30%).',
      ],
      tags: ['Trainingspuppe', 'DPS', 'Massenverkauf', 'MOD-Shop', 'Gegenstandsfilter', 'Neurollen'],
    },
    res_missions: {
      term: 'Missionstypen & Farm-Spezialisierungen (M1 – M11)',
      summary:
        'Jede der 11 Missionen hat einen eigenen Belohnungsschwerpunkt (EP / MODs / Gold / Schlüssel / Ausrüstung). Wähle dein Farmziel danach aus, was du brauchst.',
      details: [
        '[M1 Auslöschung: EP-Fokus] Rang 0 begrenzt auf 6 gleichzeitige Gegner; ab Rang I entfallen die Grenzen für Schwärme. Hohe Abschusszahlen + Abschluss-EP-Bonus machen sie ideal zum Leveln (einzelne Gold-/MOD-/Ausrüstungs-/Patch-Dropraten sind zum Ausgleich der Schwarmmenge reduziert).',
        '[M4 Zerstörung: MOD-Fokus] Zerstöre 5 Zielstrukturen zum Abschluss. Jedes zerstörte Ziel garantiert mindestens 1 MOD-Drop.',
        '[M7 Überleben: Gold-Fokus] Überlebe 30 Sekunden omnidirektionaler Sperrfeuer und Trupps. Gewährt alle 5s viel Gold plus eine hohe Abschlussprämie (1,5x bei schadensfreiem Abschluss; keine Ausrüstungsdrops).',
        '[M9 Eroberung: Missionsschlüssel-Fokus] Halte dich jeweils 10s in 2 kreisförmigen Eroberungszonen auf. Bei Schlüsseleinsätzen garantiert jede abgeschlossene Eroberung mindestens 1 Missionsschlüssel-Drop.',
        '[M2, M3, M5, M6, M8, M10 Bossjagden: Ausrüstungs-Fokus] Schlüsseleinsätze garantieren 2+ Ausrüstungsdrops mit +8% Hochstufen-Rollbonus.',
        '[M11 Endboss „SHOOTING STAR“: Premium-Ausrüstungs-Fokus] Direktes Duell gegen den Endboss. Schlüsseleinsätze garantieren 3+ Ausrüstungsdrops mit dem maximalen +15% Hochstufen-Rollbonus.',
        'Gegneraufstellung & Kollisionen: Auf Rang 0 spawnen M1–M3 nur Schützen- und Säbeleinheiten; Raketeneinheiten erscheinen ab M4 (und in allen Rang-I+-Missionen). Körperkontakt mit Gegnern verursacht keinen Schaden, sondern physischen Rückstoß.',
        'Missionsskalierung & Freischaltungen: Von M1 (1,00x) bis M11 steigen gegnerisches Leben (bis 4,80x), Angriff (2,80x), Haltung (2,60x) und Belohnungen (3,80x) und multiplizieren sich mit Missionsschlüsseln. M1 schaltet Fertigkeitsbaum & M2 frei; M2 Garage/MOD & M3; M3 Shop & M4.',
      ],
      tags: ['Auslöschung', 'Zerstörung', 'Überleben', 'Eroberung', 'EP', 'MODs', 'Gold', 'Schlüssel', 'Ausrüstung', 'SHOOTING STAR'],
    },
    res_random_events: {
      term: 'Zufallsereignisse in Missionen (Overdrive-Bake & Anomalie-Eindringling)',
      summary:
        'Risikoreiche Ereignisse mit hoher Belohnung, die ab Rang I+ mitten in Missionen auftreten. Meilenstein-Abschlüsse schalten neue Ereignistypen frei und erhöhen die maximale Anzahl pro Einsatz.',
      details: [
        'Freischaltverlauf: Rang I schaltet Overdrive-Bake frei (max. 1) -> Rang IV BUG-404 (max. 1) -> Rang VI fügt ERR-500 hinzu -> Rang VII erhöht Baken auf max. 2 (Doppelaktivierung) -> Rang IX erhöht Eindringlinge auf max. 2 -> Rang XII auf max. 3.',
        'Overdrive-Bake (Optional, hohe Ausbeute): Bleibe 0,8s in der Bakenzone zum Aktivieren. Versetzt alle Gegner für den Rest der Mission in Raserei (höhere LP, Angriff, Haltung und Tempo), steigert aber Ausrüstungsdrops 4x (+30% Hochstufe), Patch-Drops 5x und Schlüsseldrops 3,6x (Aufstiegsrate auf höheren Rang bleibt normal; eine 2. Bake stapelt weiter).',
        'Anomalierahmen-Eindringling (20s Zeitlimit): Ein Elite-Eindringling erscheint mit markantem hochfrequentem Digitalalarm. Wird er innerhalb von 20 Sekunden besiegt, gibt es garantierte Patches (3–12 je nach Belohnungsrate), viel Gold und mehrere Hochstufen-Ausrüstungsdrops (6–15 Gegenstände, +18% Hochstufe); zieht sich nach 20s zurück.',
        'GLITCH // BUG-404: Distanzwahrender Rahmen, der eine 8-Schuss-Fächer-Schrotsalve abfeuert (kann pariert und reflektiert werden).',
        'FATAL // ERR-500: Lädt einen gewaltigen EM-Puls mit 225px Radius auf und warpt anschließend sofort an eine andere Koordinate (kontern mit Parieren, Ausweichen oder Abstand).',
      ],
      tags: ['Endgame', 'Overdrive-Bake', 'Zufallsereignis', 'Eindringling', 'BUG-404', 'ERR-500', 'Anomalierahmen', 'Meilensteine'],
    },
    sys_unique_equipment: {
      term: 'Einzigartige Ausrüstung (8 Slots x 3 = 24 gesamt / Feste Unique-Mods + Herstellbare Slots)',
      summary:
        'Goldgerahmte Spezialausrüstung, die beim Besiegen eines beliebigen UBER-Bosses garantiert (1+ Zufallsdrop) fällt. Jedes Unique besitzt 1–2 gesperrte Signatur-Modifikatoren (nicht neurollbar) plus 4–5 offene Affix-Slots (bis 6 gesamt), die am Patch-Terminal frei bearbeitet werden können.',
      details: [
        'Erhalt & Präsentation: Das Besiegen eines UBER-Bosses garantiert mindestens 1 Drop aus dem Pool von 24 Uniques (dauerhaft vor Gegenstandsfilter-Autoverkauf geschützt). Fällt mit himmelstürmendem goldenem Strahl und Fanfare und wird automatisch im ARCHIV „Unique-Kompendium“ eingetragen.',
        'Goldene Optik: Das Ausrüsten eines Uniques färbt den zugehörigen Mech-Effekt/-Teil (Säbelhieb & Klinge, Gewehrschüsse, Raketen, Pulswellen, Thermalstrahl, Flügel, Schubdüsenflammen oder Systemkern-Leuchten) golden.',
        'Patch-Terminal- & Ausschlussregeln: Signatur-Modifikatoren tragen ein Schlosssymbol und sind von Neuroll-, Justier- und Upgrade-Patches ausgenommen. Ändert ein Signatur-Mod Basis-Angriffskraft, Basis-Angriffsgeschwindigkeit, Magazingröße oder Krit-Multiplikator, können entsprechende Standard-Affixe auf diesem Gegenstand nicht rollen. Alle übrigen 4–5 Slots sind frei herstellbar.',
        'Säbel (3): „Typ-0: Sonnenlot“ (-90% Angriffsgeschwindigkeit / +400–600% Basis-Angriffskraft; gebaut für Ladungsnova), „Kafkas Teedose“ (-40–60% Nahkampf-Energiekosten / -90% Basis-Angriffskraft; gebaut für Vollpuffer-Auswurf), „Zephalx“ (Kann im Automatikwaffen-Slot ausgerüstet werden; Nahkampfangriffe schlagen exakt zweimal mit Waffe 1 + 2. Säbel zu; inkompatibel mit Hitzewaffen).',
        'Gewehre (3): „Kadenz-Abzug“ (+1 erhaltener Dauerfeuerrausch-Stapel), „Schnürsenkel des Märzhasen“ (40–60% weniger Seelennarbe-Selbstschaden), „Qualibel“ (5–8% mehr Schaden pro Bildschirmrand-Abpraller & 40–60% mehr Projektilgeschwindigkeit).',
        'Raketen (3): „Nachbeben-Gesetz 04“ (0,3–0,5s verringerte Nachbeben-Abklingzeit), „Abendrot-Briefkasten“ (+2 maximale Trugbilder), „Vulnera“ (20–30% Chance, keine Munition zu verbrauchen).',
        'Pulse (3): „Einzelschuss-Überkritisch“ (+400–600% Basis-Angriffskraft / Magazingröße auf 1 festgelegt), „Gläsernes Goldfischglas“ (+200–400% Krit-Chance / Krit-Multiplikator auf 100% festgelegt), „Megidron“ (200% mehr Schaden mit dieser Waffe bei 1 verbleibender Munition).',
        'Strahlen (3): „Hämothermaler Rückflusskern“ (Stelle Leben in Höhe von 3% deines höchsten aktiven Thermischen DPS wieder her), „Sodawasser des Vergessens“ (100–150% Thermische Schadensbeschleunigung mit dieser Waffe / 500% erhöhte Energiekosten), „Sulforia“ (Erhalte einen Einäscherer-Stapel bei Thermischem Kritischen Treffer).',
        'Flügel (3): „Flügel der Leerenvoraussicht“ (Ausweichen zählt immer als Ausweichen eines gegnerischen Angriffs), „Weißer Schirm des Mai“ (Ausweichen eines gegnerischen Angriffs entsendet eine Welle mit 300px Basisradius, die Bruch auslöst), „Ägis-Schleier“ (Kehrtwende entfaltet 2s lang eine Kurzbogen-Parierbarriere; 3s Abklingzeit).',
        'Booster (3): „Unbeweglicher Kern: Endlose Zirkulation“ (Kann nicht Ausweichen / Regeneriere 80–100% der maximalen Energie pro Sekunde), „Flattern des Bleistiftspitzers“ (80–100% mehr Bewegungsgeschwindigkeit), „Baldrga“ (50% weniger Bewegungsgeschwindigkeit / +500–700 maximales Leben).',
        'Systemkerne (3): „Tripolarer Resonanzkern“ (+2 zum Maximum aller Ladungen), „Erinnerung an kalte Suppe“ (Unbeeinflusst von Statusleiden / Du giltst immer als Traumatisiert und Magnetisiert), „Omnigris“ (25–40% mehr MOD-Effekt).',
      ],
      tags: [
        'Unique', 'Einzigartige Ausrüstung', 'Golden', 'UBER', 'Patch', 'Herstellung', 'Kompendium',
        'Typ-0: Sonnenlot', 'Kafkas Teedose', 'Zephalx',
        'Kadenz-Abzug', 'Schnürsenkel des Märzhasen', 'Qualibel',
        'Nachbeben-Gesetz 04', 'Abendrot-Briefkasten', 'Vulnera',
        'Einzelschuss-Überkritisch', 'Gläsernes Goldfischglas', 'Megidron',
        'Hämothermaler Rückflusskern', 'Sodawasser des Vergessens', 'Sulforia',
        'Flügel der Leerenvoraussicht', 'Weißer Schirm des Mai', 'Ägis-Schleier',
        'Unbeweglicher Kern: Endlose Zirkulation', 'Flattern des Bleistiftspitzers', 'Baldrga',
        'Tripolarer Resonanzkern', 'Erinnerung an kalte Suppe', 'Omnigris',
      ],
    },
    sys_endless_mode: {
      term: 'M12 Endlose Prüfung (Schlüsselloser Endlosmodus)',
      summary:
        'Schlüsselloser endloser Boss-Spießrutenlauf, freigeschaltet durch Abschluss aller Rang-XVI-Meilensteine. Kämpfe ohne Ende, bis dein Leben 0 erreicht, und verdiene skalierte Belohnungen nach gemeisterten Wellen.',
      details: [
        'Freischaltung & Eintritt: Freigeschaltet durch Abschluss aller 11 Missionen auf Rang XVI. Benötigt keinen Missionsschlüssel und kann frei betreten werden (speichert automatisch höchste abgeschlossene Welle und Boss-Abschüsse).',
        'Wellenregeln: Beginnt mit 1 zufälligen Boss auf Rang-XVI-Niveau. Alle 15 Sekunden — oder sofort, wenn alle aktiven Bosse besiegt sind — spawnt die nächste Welle.',
        'Skalierungs-Meilensteine: Wellen 1–19 spawnen 1 Standardboss; Wellen 20–39 spawnen 2 Standardbosse gleichzeitig und erreichen bis Welle 39 UBER-Boss-äquivalentes Leben.',
        'Welle-40- & 60-UBER-Phasen: Ab Welle 40 setzt die Wellenskalierung zurück und Basis-UBER-Bosse spawnen einzeln (sanfte Skalierung pro Welle); ab Welle 60 spawnen 2 UBER-Bosse gleichzeitig.',
        'Ausschüttung (Großer Schub ab Welle 40+): Belohnt Gold, EP, Rang-XVI-Ausrüstung, Patches, MODs sowie Missions-/UBER-Schlüssel basierend auf abgeschlossenen Wellen und besiegten Bossen. Wellen 1–39 geben moderate Ausbeuten, während der Eintritt in die UBER-Phase ab Welle 40+ (und alle 20 Wellen danach) Belohnungsvolumen, Drop-Slots und UBER-Schlüsselraten stark erhöht. (Hinweis: Einzigartige Ausrüstung fällt nicht im Endlosmodus — nur von UBER-Bossen per UBER-Schlüssel.)',
      ],
      tags: ['Endgame', 'M12', 'Endlos', 'Endlose Prüfung', 'Wellen', 'UBER', 'Belohnungen'],
    },
  },
});

NS.i18n.registerLocale('de', 'termTooltips', {
  // 1. Calculation & Modifier Rules
  inc_dec: {
    title: 'Erhöht / Verringert',
    patterns: [
      'Verringerungen',
      'verringerten',
      'verringertem',
      'verringertes',
      'verringerter',
      'verringerte',
      'Erhöhungen',
      'verringert',
      'erhöhten',
      'erhöhtem',
      'erhöhtes',
      'erhöhter',
      'erhöhte',
      'erhöht',
    ],
    desc: 'Wirkt additiv mit anderen Modifikatoren desselben Typs.',
  },
  more_less: {
    title: 'Mehr / Weniger',
    patterns: ['weniger', 'mehr'],
    desc: 'Wirkt multiplikativ und unabhängig von allen anderen Modifikatoren.',
  },
  base_attack: {
    title: 'Basis-Angriffskraft',
    patterns: ['Basis-Angriffskraft', 'Basisschaden'],
    desc: 'Ein lokaler Modifikator, der direkt auf die Basis-Angriffskraft dieser ausgerüsteten Waffe angewendet wird.',
  },
  base_attack_speed: {
    title: 'Basis-Angriffsgeschwindigkeit',
    patterns: ['Basis-Angriffsgeschwindigkeit'],
    desc: 'Ein lokaler Modifikator, der direkt auf die Basis-Angriffsgeschwindigkeit dieser ausgerüsteten Waffe angewendet wird.',
  },

  // 2. Weapons & Attack Categories
  melee_attack: {
    title: 'Nahkampfangriff',
    patterns: ['Nahkampfangriffen', 'Nahkampfangriffe', 'Nahkampfschadens', 'Nahkampfangriff', 'Nahkampfschaden', 'Nahkampf'],
    desc: 'Angriffe mit einem Säbel (einschließlich Wurfsäbel, Lichtwelle, Tornado und Ladungsnova).',
  },
  saber: {
    title: 'Säbel',
    patterns: ['Säbeln', 'Säbel'],
    desc: 'Eine Nahkampfwaffe, die fächerförmige Hiebe mit Physischem Schaden ausführt.',
  },
  light_wave: {
    title: 'Lichtwelle',
    patterns: ['Lichtwellen', 'Lichtwelle'],
    desc: 'Eine von einem Säbelhieb ausgesandte Energiewelle, die 50% weniger Schaden verursacht.',
  },
  melee_arc: {
    title: 'Nahkampf-Schwungwinkel',
    patterns: ['Nahkampf-Angriffswinkel', 'Nahkampf-Schwungwinkel', 'Schwungwinkel'],
    desc: 'Der von einem Säbelschwung abgedeckte Winkelbereich.',
  },
  gun: {
    title: 'Automatikwaffe',
    patterns: ['Automatikwaffen', 'Automatikwaffe'],
    desc: 'Automatische Sekundärwaffen im Slot Waffe 2: Gewehr, Rakete und Puls.',
  },
  heat_weapon: {
    title: 'Hitzewaffe',
    patterns: ['Hitzewaffen', 'Hitzewaffe'],
    desc: 'Waffen, die bei gedrücktem Angriff Energie verbrauchen, um eine Hitzezone zu projizieren. Umfasst den Strahl.',
  },
  rifle: {
    title: 'Gewehr',
    patterns: ['Gewehr-Projektilgeschwindigkeit', 'Gewehrprojektile', 'Gewehrschaden', 'Gewehre', 'Gewehr'],
    desc: 'Eine Automatikwaffe, die rasch geradlinige Projektile mit Physischem Schaden abfeuert.',
  },
  missile: {
    title: 'Rakete',
    patterns: ['Raketenschaden', 'Raketentreffer', 'Mini-Raketen', 'Raketen', 'Rakete'],
    desc: 'Eine Automatikwaffe, die zielsuchende Sprengkörper mit Explosivem Schaden abfeuert.',
  },
  pulse: {
    title: 'Puls',
    patterns: ['Pulsschaden', 'Pulse', 'Puls'],
    desc: 'Eine Automatikwaffe, die eine elektromagnetische (EM) Schockwelle um deinen Mech aussendet.',
  },
  bullet: {
    title: 'Geschoss / Projektil',
    patterns: ['Projektilen', 'Projektile', 'Geschossen', 'Projektil', 'Geschosse', 'Geschoss'],
    desc: 'Munition, die von Gewehren oder Raketen abgefeuert wird.',
  },
  magazine_size: {
    title: 'Magazingröße',
    patterns: ['Maximalen Magazingröße', 'Maximaler Magazingröße', 'Maximale Magazingröße', 'Magazingröße'],
    desc: 'Die maximale Anzahl an Schüssen, die in eine Automatikwaffe geladen werden können.',
  },
  base_radius: {
    title: 'Basisradius',
    patterns: ['Basisradius'],
    desc: 'Die Grundgröße eines Flächeneffekts, die mit Wirkungsbereichs-Modifikatoren skaliert.',
  },
  hit_damage: {
    title: 'Treffer / Trefferschaden',
    patterns: ['Trefferschadens', 'Trefferschaden', 'Treffern', 'Treffer'],
    desc: 'Direkter, augenblicklicher Schaden im Moment des Einschlags oder Hiebs.',
  },
  dot_damage: {
    title: 'Schaden über Zeit (DoT)',
    patterns: ['Schaden über Zeit', 'DoT'],
    desc: 'Kontinuierlicher Schaden über Zeit, etwa durch eine Hitzezone. Zählt nicht als Treffer.',
  },
  self_damage: {
    title: 'Selbstschaden',
    patterns: ['Selbstschaden'],
    desc: 'Schaden, den du dir selbst durch eigene Fertigkeitseffekte zufügst. Wird als Physischer Treffer verarbeitet.',
  },
  heat_area: {
    title: 'Hitzezone',
    patterns: ['Hitzezonen', 'Hitzezone'],
    desc: 'Ein Bereich, der Gegnern darin kontinuierlich Thermischen Schaden pro Sekunde zufügt. Überlappende Zonen wenden nur den höchsten DPS an.',
  },
  heat_accel: {
    title: 'Thermische Schadensbeschleunigung',
    patterns: [
      'Thermischen Schadensbeschleunigung',
      'Thermischer Schadensbeschleunigung',
      'Thermische Schadensbeschleunigung',
    ],
    desc: 'Bewirkt, dass Thermischer Schaden seinen Gesamtschaden in kürzerer Zeit verursacht (höherer DPS).',
  },

  // 3. Damage Types
  physical_damage: {
    title: 'Physischer Schaden',
    patterns: ['Physischen Schadens', 'Physischem Schaden', 'Physischen Schaden', 'Physischer Schaden', 'Physische Schaden'],
    desc: 'Standard-Schadensart von Säbeln und Gewehren. Treffer haben eine 5% Basischance, Trauma aufzubauen.',
  },
  explosive_damage: {
    title: 'Explosiver Schaden',
    patterns: ['Explosiven Schadens', 'Explosivem Schaden', 'Explosiven Schaden', 'Explosiver Schaden', 'Explosive Schaden'],
    desc: 'Schadensart von Raketen und Explosionen. Treffer haben eine 5% Basischance, Nachbeben aufzubauen.',
  },
  em_damage: {
    title: 'Elektromagnetischer (EM) Schaden',
    patterns: [
      'Elektromagnetischen Schadens',
      'Elektromagnetischem Schaden',
      'Elektromagnetischen Schaden',
      'Elektromagnetischer Schaden',
      'EM-Schadens',
      'EM-Schaden',
    ],
    desc: 'Schadensart von Pulsen. Treffer haben eine 5% Basischance, Magnetisiert aufzubauen.',
  },
  thermal_damage: {
    title: 'Thermischer Schaden',
    patterns: ['Thermischen Schadens', 'Thermischem Schaden', 'Thermischen Schaden', 'Thermischer Schaden', 'Thermische Schaden'],
    desc: 'Schadensart von Strahlen und Hitzezonen. Wird kontinuierlich pro Sekunde als Schaden über Zeit verursacht.',
  },

  // 4. Ailments, Debuffs & Defense Piercing
  ailment_threshold: {
    title: 'Statusleiden-Schwelle',
    patterns: ['Statusleiden-Schwelle'],
    desc: 'Die Aufbaumenge, die zum Auslösen eines Statusleidens erforderlich ist. Basiswert beträgt 20% des maximalen Lebens des Ziels.',
  },
  ailment_buildup: {
    title: 'Statusleiden-Aufbaueffizienz',
    patterns: ['Statusleiden-Aufbaueffizienz', 'Aufbaueffizienz'],
    desc: 'Multiplikator, der bestimmt, wie effizient verursachter Schaden in Statusleiden-Aufbau umgewandelt wird.',
  },
  ailment_avoid: {
    title: 'Statusleiden-Vermeidung',
    patterns: ['Chance, Statusleiden zu vermeiden', 'Statusleiden-Vermeidung'],
    desc: 'Defensivwert mit der Chance, eingehenden Statusleiden-Aufbau von Gegnern abzuwehren.',
  },
  ailment: {
    title: 'Statusleiden',
    patterns: ['Statusleiden-Aufbau', 'Statusleidens', 'Statusleiden'],
    desc: 'Statuseffekte, die durch Füllen der Statusleiden-Schwelle mit passendem Schaden ausgelöst werden: Trauma, Magnetisiert und Nachbeben.',
  },
  trauma: {
    title: 'Trauma',
    patterns: ['Traumatisiert', 'Trauma'],
    desc: 'Aufgebaut durch Physischen Schaden. Lässt das Ziel 4 Sekunden lang 50% mehr Schaden am Leben erleiden.',
  },
  magnet: {
    title: 'Magnetisiert',
    patterns: ['Magnetisiert'],
    desc: 'Aufgebaut durch EM-Schaden. Lässt das Ziel 4 Sekunden lang 50% mehr Haltungsschaden erleiden.',
  },
  aftershock: {
    title: 'Nachbeben',
    patterns: ['Nachbeben'],
    desc: 'Aufgebaut durch Explosiven Schaden. Löst eine Spezialexplosion aus, die dem Ziel und nahen Gegnern 5% des maximalen Lebens des Ziels zufügt.',
  },
  meltdown: {
    title: 'Kernschmelze',
    patterns: ['Kernschmelze'],
    desc: 'Ein 4-sekündiger Debuff beim Verursachen von Thermischem Schaden, durch den das Ziel mehr Schaden erleidet.',
  },
  corrosion: {
    title: 'Korrosion',
    patterns: ['Korrodieren', 'Korrosion'],
    desc: 'Ein 4-sekündiger Debuff bei Treffer, der die positive Schadensreduktion des Ziels divisiv um seinen Wert verringert.',
  },
  dr_penetration: {
    title: 'Schadensreduktions-Durchdringung',
    patterns: ['Schadensreduktions-Durchdringung', 'Durchdringung'],
    desc: 'Zieht ihren Prozentwert bei der Schadensberechnung direkt von der Schadensreduktion des Ziels ab (kann negativ werden).',
  },
  fissure: {
    title: 'Riss',
    patterns: ['Risse', 'Riss'],
    desc: 'Wird bei Treffer für 3s angewendet (max. 20 Stapel, individuelle Timer). Jeder Stapel lässt das Ziel 2% mehr Haltungsschaden erleiden.',
  },

  // 5. Combat Actions, Defense & Critical Strikes
  posture: {
    title: 'Haltung / Haltungsschaden',
    patterns: ['Haltungsschaden', 'Haltungsanzeige', 'Haltung'],
    desc: 'Leert die gelbe Stabilitätsanzeige eines Gegners. Das Senken auf 0 löst einen Bruch aus.',
  },
  break: {
    title: 'Bruch / Bruch-Multiplikator',
    patterns: ['Bruch-Multiplikator', 'Gebrochenen', 'Bruchdauer', 'Gebrochene', 'Gebrochen', 'Bruch'],
    desc: 'Taumelzustand bei 0 Haltung, der allen eingehenden Schaden um deinen Bruch-Multiplikator verstärkt.',
  },
  parry: {
    title: 'Parieren',
    patterns: [
      'Parier-Abklingzeit-Erholungsrate',
      'Parier-Haltungsschaden',
      'Parier-Zeitfenster',
      'Parieren',
      'Parierst',
      'Pariert',
    ],
    desc: 'Blocken eines Angriffs im kurzen Startfenster deines Schildes. Negiert jeglichen Schaden, reflektiert Projektile und verursacht hohen Haltungsschaden.',
  },
  guard: {
    title: 'Blocken / Blockrate',
    patterns: ['Blockrate', 'Blockens', 'Blocken', 'Blockst', 'Blockt'],
    desc: 'Gedrückthalten von Rechtsklick zum Blocken frontaler Angriffe; mindert Schaden um deine Blockrate (50% Basis, 75%-Limit) auf Kosten von Energie.',
  },
  shield_diameter: {
    title: 'Schilddurchmesser',
    patterns: ['Schilddurchmesser'],
    desc: 'Modifiziert den physischen Durchmesser deines entfalteten Schildes.',
  },
  shield_arc: {
    title: 'Schildwinkel',
    patterns: ['Schildwinkel'],
    desc: 'Der von deinem entfalteten Schild abgedeckte Winkelbogen.',
  },
  damage_reduction: {
    title: 'Schadensreduktion',
    patterns: ['Maximaler Schadensreduktion', 'Maximale Schadensreduktion', 'Schadensreduktion'],
    desc: 'Defensivwert, der eingehenden Schaden prozentual mindert (additiv, 75% Standardlimit).',
  },
  dodge_invuln: {
    title: 'Ausweich-Unverwundbarkeit',
    patterns: ['Ausweich-Unverwundbarkeitsdauer', 'Ausweich-Unverwundbarkeit', 'Unverwundbarkeitsdauer'],
    desc: 'Das kurze Unverwundbarkeitsfenster zu Beginn eines Ausweichmanövers, in dem du durch alle Angriffe gleitest.',
  },
  dodge_cd_eff: {
    title: 'Ausweich-Abklingzeit-Erholungsrate',
    patterns: ['Ausweich-Abklingzeit-Erholungsrate', 'Abklingzeit-Erholungsrate'],
    desc: 'Bestimmt, wie schnell dein Ausweichen wieder einsatzbereit ist.',
  },
  evade_attack: {
    title: 'Einem gegnerischen Angriff ausweichen',
    patterns: [
      'Ausweichen eines gegnerischen Angriffs',
      'einem gegnerischen Angriff ausweichst',
      'gegnerischem Angriff ausweichen',
    ],
    desc: 'Bedingung erfüllt, wenn eine gegnerische Angriffs-Trefferbox dich während der Ausweich-Unverwundbarkeit ohne Schaden überlappt.',
  },
  repair: {
    title: 'Reparatur',
    patterns: ['Reparatur'],
    desc: 'Notfall-Lebenswiederherstellung, bis zu 3-mal pro Mission einsetzbar.',
  },
  life_leech: {
    title: 'Lebensraub',
    patterns: ['als Leben geraubt', 'Lebensraub'],
    desc: 'Stellt dein Leben in Höhe eines Prozentsatzes des verursachten Schadens wieder her.',
  },
  auto_regen: {
    title: 'Regeneration',
    patterns: ['Energieregeneration', 'Lebensregeneration', 'Regeneration', 'Regeneriere', 'Regeneriert'],
    desc: 'Stellt Leben oder Energie kontinuierlich über Zeit wieder her.',
  },
  reload_speed: {
    title: 'Nachladegeschwindigkeit',
    patterns: ['Nachladegeschwindigkeit'],
    desc: 'Bestimmt, wie schnell eine Automatikwaffe das Nachladen abschließt.',
  },
  instant_reload: {
    title: 'Sofortiges Nachladen',
    patterns: ['Nachladen sofort abzuschließen', 'Nachladen sofort abschließen', 'Sofortiges Nachladen', 'Sofortnachladen'],
    desc: 'Füllt das Magazin einer Automatikwaffe augenblicklich ohne Wartezeit auf.',
  },
  channeling: {
    title: 'Kanalisieren',
    patterns: ['Kanalisierens', 'Kanalisieren', 'Kanalisierst', 'Kanalisiert'],
    desc: 'Zustand des Gedrückthaltens der Nahkampfangriff-Taste zum kontinuierlichen Aufbau von Energie.',
  },
  nearby: {
    title: 'In der Nähe',
    patterns: ['in der Nähe'],
    desc: 'Innerhalb eines Radius von 200px um deinen Mech.',
  },
  crit_chance: {
    title: 'Kritische Trefferchance',
    patterns: [
      'Basis-Kritische Trefferchance',
      'Kritischen Trefferchance',
      'Kritischer Trefferchance',
      'Kritische Trefferchance',
      'Basis-Krit-Chance',
      'Krit-Chance',
    ],
    desc: 'Modifiziert die Chance, dass ein Treffer basierend auf der Basis-Krit-Chance der Waffe als Kritischer Treffer landet.',
  },
  crit_mult: {
    title: 'Kritischer Treffermultiplikator',
    patterns: [
      'Kritischen Treffermultiplikator',
      'Kritischer Treffermultiplikator',
      'Kritischem Treffermultiplikator',
      'Krit-Multiplikator',
    ],
    desc: 'Der bei einem Kritischen Treffer angewendete Schadensmultiplikator (150% Basis).',
  },
  critical: {
    title: 'Kritischer Treffer',
    patterns: ['Kritischen Treffer', 'Kritischer Treffer', 'Kritischem Treffer', 'Kritische Treffer', 'Kritisch'],
    desc: 'Ein kritisch landender Treffer verursacht um deinen Kritischen Treffermultiplikator verstärkten Schaden.',
  },

  // 6. Core Attributes (3 Stats)
  attr_calc: {
    title: 'Kalkulation',
    patterns: ['Kalkulation'],
    desc: 'Pro 5: 1% erhöhte Ausweich-Abklingzeit-Erholungsrate. Pro 10: 1% erhöhte Angriffsgeschwindigkeit für alle Waffen.',
  },
  attr_drive: {
    title: 'Antrieb',
    patterns: ['Antrieb'],
    desc: 'Pro 5: +5 zu maximaler Energie. Pro 10: 1% erhöhte Energiewiederherstellungsrate.',
  },
  attr_circ: {
    title: 'Zirkulation',
    patterns: ['Zirkulation'],
    desc: 'Pro 5: +5 zu maximalem Leben. Pro 10: 1% erhöhter Haltungsschaden.',
  },

  // 7. Charges, Unique Buffs & Summons
  master_charge: {
    title: 'Meister-Ladung',
    patterns: ['Meister-Ladungen', 'Meister-Ladung'],
    desc: 'Gewährt 5% mehr Haltungsschaden und 5% mehr Bruch-Multiplikator pro Ladung (max. 3). Alle Ladungen gehen bei erlittenem gegnerischem Trefferschaden verloren.',
  },
  champion_charge: {
    title: 'Champion-Ladung',
    patterns: ['Champion-Ladungen', 'Champion-Ladung'],
    desc: 'Gewährt 5% mehr Angriffsgeschwindigkeit und 5% mehr Wirkungsbereich pro Ladung (max. 3). Alle Ladungen verfallen, wenn 5 Sekunden lang keine erhalten wird.',
  },
  iron_charge: {
    title: 'Eisen-Ladung',
    patterns: ['Eisen-Ladungen', 'Eisen-Ladung'],
    desc: 'Gewährt 5% mehr Lebenswiederherstellung und +2% Schadensreduktion pro Ladung (max. 3). Alle Ladungen gehen verloren, wenn das Leben unter 40% fällt.',
  },
  charge: {
    title: 'Ladung',
    patterns: ['Ladungen', 'Ladung'],
    caseSensitive: true,
    desc: 'Stapelbare Kampfbuffs, die je nach Typ unterschiedliche Boni gewähren.',
  },
  trigger_happy: {
    title: 'Dauerfeuerrausch',
    patterns: ['Dauerfeuerrausch'],
    desc: 'Erhält bei jedem Abfeuern einer Automatikwaffe 1 Stapel für 4s (individuelle Timer). Jeder Stapel gewährt 1% mehr Automatikwaffen-Angriffsgeschwindigkeit und Nachladegeschwindigkeit.',
  },
  gale: {
    title: 'Sturmwind',
    patterns: ['Sturmwind'],
    desc: '4-sekündiger Buff beim Ausweichen eines gegnerischen Angriffs; gewährt 50% mehr Bewegungsgeschwindigkeit, Angriffsgeschwindigkeit und Nachladegeschwindigkeit.',
  },
  mental_scar: {
    title: 'Seelennarbe',
    patterns: ['Seelennarben', 'Seelennarbe'],
    desc: 'Erhält 1 Stapel bei Treffer; jeder Stapel gewährt 4% mehr Schaden. Alle Stapel gehen verloren, wenn das Leben unter 40% fällt.',
  },
  incinerator: {
    title: 'Einäscherer',
    patterns: ['Einäscherer'],
    desc: 'Stapelbarer Buff, der sowohl Thermischen Schaden als auch Energiekosten drastisch erhöht.',
  },
  overload: {
    title: 'Überladung',
    patterns: ['Überladung'],
    desc: 'Gewährt 20% mehr Schaden und 20% mehr Haltungsschaden.',
  },
  adrenaline: {
    title: 'Adrenalin',
    patterns: ['Adrenalin'],
    desc: 'Gewährt 15% mehr Schaden.',
  },
  avenger: {
    title: 'Rächer',
    patterns: ['Rächer'],
    desc: 'Gewährt 30% mehr Kritische Trefferchance.',
  },
  mirage: {
    title: 'Trugbild',
    patterns: ['Trugbildern', 'Trugbilder', 'Trugbild'],
    desc: 'Ein autonomer Klon mit deinen Werten, der nahe Gegner für 60% weniger Schaden angreift.',
  },
  tornado: {
    title: 'Tornado',
    patterns: ['Tornados', 'Tornado'],
    desc: 'Bleibt an Ort und Stelle und verursacht in kurzen Intervallen schnellen Nahkampfschaden.',
  },
  shadow: {
    title: 'Schatten',
    patterns: ['Schatten'],
    desc: 'Eine Erscheinung, die bei Nahkampfangriffen hinter einem Gegner auftaucht und gleichzeitig mit dir zuschlägt.',
  },
});
})(window.DanmakuProto = window.DanmakuProto || {});
