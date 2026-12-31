// ============================================================
// French Locale: Glossary & Term Tooltips for UNDELIVERED 2232
// ============================================================
(function (NS) {
'use strict';
if (!NS.i18n) return;

NS.i18n.registerLocale('fr', 'glossary', {
  maintenanceNote:
    '[NOTE DE MAINTENANCE] Dès que de nouvelles mécaniques ou modifications sont ajoutées au jeu (armes, types de dégâts, altérations, attributs, charges, clés de voûte, systèmes de combat, etc.), ce glossaire (src/data/glossaryData.js) est mis à jour en conséquence. Les fiches d\'armes, MODs et clés de voûte enregistrés sont également synchronisés automatiquement depuis les données du jeu.',

  categories: {
    all: 'Tout',
    damage_calc: 'Calcul des Dégâts & Notation',
    damage_type: 'Types de Dégâts',
    ailment: 'Altérations',
    attribute: 'Attributs (3 Statistiques)',
    combat: 'Combat, Défense & Esquive',
    charge: 'Charges',
    weapon: 'Armes, Zones Thermiques & Armes Automatiques',
    mod: 'Système de MODs',
    endgame: 'Fin de Jeu',
    resource: 'Ressources, Clés de Voûte & Progression',
  },

  entries: {
    // ---- Damage Calculation & Notation ----
    calc_inc: {
      term: 'Augmenté / Réduit (Additif)',
      summary:
        'Tous les modificateurs « augmenté(s) », « réduit(s) » ainsi que les bonus additifs de durée ou d\'atténuation d\'une même catégorie s\'additionnent entre eux.',
      details: [
        'Formule : (Valeur de base + Bonus fixe) × (1 + Somme des % augmentés / 100) × Multiplicateurs Davantage/En moins.',
        'Exemple : « Dégâts de Mêlée augmentés de 15% » et « Dégâts Physiques augmentés de 10% » s\'additionnent pour donner 25% de dégâts augmentés (×1,25).',
      ],
      tags: ['Additif / Multiplicatif', 'Calcul', 'Augmenté', 'Réduit'],
    },
    calc_more: {
      term: 'Davantage / En moins (Multiplicatif)',
      summary:
        '« Davantage » et « en moins » sont de puissants multiplicateurs indépendants appliqués multiplicativement par-dessus tous les autres modificateurs.',
      details: [
        'Exemple : « 50% davantage de Dégâts de Mêlée » multiplie votre total additif de dégâts par ×1,50 à la fin du calcul.',
        'Plusieurs modificateurs « Davantage » se multiplient entre eux (ex. : 15% davantage et 20% davantage → 1,15 × 1,20 = ×1,38).',
        'Les bonus numériques des MODs (Impact, Fluide, Agrandissement, Condensateur, etc.) sont tous appliqués en tant que multiplicateurs « Davantage / En moins ».',
      ],
      tags: ['Additif / Multiplicatif', 'Calcul', 'Davantage', 'En moins'],
    },
    calc_flat: {
      term: 'Bonus Fixe (Addition à la Valeur de Base)',
      summary:
        'Valeurs numériques fixes telles que « +5 à la Vie Maximale » ou « +5 à l\'Énergie Maximale » ajoutées directement à la statistique de base avant les modificateurs en pourcentage.',
      details: [
        'Comme les Bonus Fixes sont ajoutés avant les modificateurs « augmenté » (%) et « davantage » (multiplicatifs), ils croissent fortement lorsqu\'ils sont combinés à des nœuds passifs en pourcentage.',
        'Inclut Propulsion (+5 Énergie Maximale par tranche de 5), Circulation (+5 Vie Maximale par tranche de 5) et les gains de niveau (+3 Vie de base par niveau).',
      ],
      tags: ['Bonus Fixe', 'Valeur de Base', 'Calcul'],
    },
    calc_bucket_split: {
      term: 'Catégories d\'Armes & Types de Dégâts',
      summary:
        'Les catégories d\'armes (Attaque de Mêlée / Arme Automatique / Arme Thermique) et les Types de Dégâts (Physiques / Explosifs / EM / Thermiques) sont gérés indépendamment, et tous les modificateurs applicables se cumulent.',
      details: [
        'Sabre : catégorie Attaque de Mêlée + Dégâts Physiques.',
        'Fusil : catégorie Arme Automatique (Fusil) + Dégâts Physiques.',
        'Missile : catégorie Arme Automatique (Missile) + Dégâts Explosifs.',
        'Impulsion : catégorie Arme Automatique (Impulsion) + Dégâts Électromagnétiques (EM).',
        'Rayon : catégorie Arme Thermique + Dégâts Thermiques.',
      ],
      tags: ['Catégorie d\'Arme', 'Type de Dégâts', 'Calcul'],
    },
    calc_special_dmg: {
      term: 'Dégâts Spéciaux (Non Scalables)',
      summary:
        'Dégâts spéciaux qui ne bénéficient ni des modificateurs de dégâts génériques, ni des multiplicateurs Davantage, ni du Multiplicateur de Rupture, ni de Trauma — uniquement de leurs modificateurs dédiés.',
      details: [
        'S\'applique actuellement aux dégâts d\'explosion de Réplique (5% de la Vie Maximale de la cible).',
        'Ne progresse qu\'avec les Dégâts de Réplique augmentés ; les modificateurs de dégâts globaux, Dégâts Explosifs, Multiplicateur de Rupture et Trauma ne les multiplient pas.',
      ],
      tags: ['Réplique', 'Dégâts Spéciaux', 'Calcul'],
    },

    // ---- Damage Types ----
    dt_physical: {
      term: 'Dégâts Physiques',
      summary:
        'Type de dégâts cinétiques et tranchants standard. Les Frappes ont une chance d\'accumuler l\'Altération « Trauma ».',
      details: [
        'Sources principales : Sabre, Fusil, Onde Lumineuse, Sabre de Jet, Tornade et Éclats Physiques.',
        'Altération associée : Trauma (5% de chances de base + bonus passifs).',
      ],
      tags: ['Dégâts Physiques', 'Trauma', 'Sabre', 'Fusil'],
    },
    dt_explosive: {
      term: 'Dégâts Explosifs',
      summary:
        'Type de dégâts de souffle et de détonation. Les Frappes ont une chance d\'accumuler l\'Altération « Réplique ».',
      details: [
        'Sources principales : Missiles, mini-Missiles divisés, détonations de Missiles ennemis parés et Éclats Explosifs.',
        'Altération associée : Réplique (5% de chances de base + bonus passifs).',
      ],
      tags: ['Dégâts Explosifs', 'Réplique', 'Missile'],
    },
    dt_em: {
      term: 'Dégâts Électromagnétiques (EM)',
      summary:
        'Type de dégâts d\'impulsion électromagnétique. Les Frappes ont une chance d\'accumuler l\'Altération « Magnétisé ».',
      details: [
        'Sources principales : Impulsion, Impulsions secondaires en écho et Éclats EM.',
        'Altération associée : Magnétisé (5% de chances de base + bonus passifs).',
      ],
      tags: ['Dégâts EM', 'Magnétisé', 'Impulsion'],
    },
    dt_thermal: {
      term: 'Dégâts Thermiques',
      summary:
        'Type de dégâts de rayon surchauffé et de projectiles énergétiques réfléchis. Les Armes Thermiques infligent des Dégâts Thermiques continus par seconde aux ennemis dans une Zone Thermique.',
      details: [
        'Sources principales : Rayon (Arme Thermique) et projectiles ennemis réfléchis par Parade.',
        'Les Rayons d\'Arme Thermique n\'infligent aucun Dégât de Posture par défaut, se spécialisant uniquement en Dégâts Thermiques continus à haute densité contre la Vie.',
      ],
      tags: ['Dégâts Thermiques', 'Rayon', 'Arme Thermique', 'Tir Réfléchi'],
    },
    dt_self_damage: {
      term: 'Auto-Dégâts (Frappe Physique)',
      summary:
        'Les dégâts auto-infligés par vos propres effets de compétence, comme les cumuls de Cicatrice Mentale (CL-62-06), sont traités comme une Frappe Physique.',
      details: [
        'La Réduction des Dégâts, la Réduction des Dégâts contre les Frappes, le plafond de Réduction des Dégâts Maximale et les multiplicateurs de Dégâts subis s\'appliquent tous.',
        'Compte comme subir des Dégâts de Frappe, déclenchant des effets tels que « Récupère en Vie 50% des Dégâts de Frappe subis avant atténuation sur 2 secondes » (CL-62-03), l\'accumulation de Charge de Fer et la Régénération de Vie à l\'impact.',
        'Ne peut être évité par l\'Invulnérabilité d\'Esquive, la Garde/Parade du bouclier ni les frames d\'invulnérabilité après coup, et ne fait pas perdre de Charges de Maître.',
      ],
      tags: ['Auto-Dégâts', 'Dégâts Physiques', 'Dégâts de Frappe', 'Cicatrice Mentale', 'Récupération'],
    },

    // ---- Ailments ----
    ail_buildup: {
      term: 'Accumulation & Seuil d\'Altération',
      summary:
        'Lorsque vous infligez des dégâts du type correspondant, les Frappes testent les chances d\'Altération (5% de base + passifs) pour accumuler une valeur égale aux dégâts infligés. Atteindre 20% de la Vie Maximale de la cible déclenche l\'Altération.',
      details: [
        'Des jauges d\'accumulation apparaissent sous les ennemis (Rouge : Trauma / Bleu : Magnétisé / Orange : Réplique).',
        'Inclut des passifs comme le notable CL-40-02 conférant « Adrénaline » pendant 4 secondes lors de l\'application d\'une Altération (15% davantage de tous les Dégâts ; rafraîchit la durée sans cumul), ainsi qu\'un Astromancien permettant à toutes les Frappes d\'accumuler des Altérations.',
      ],
      tags: ['Accumulation d\'Altération', 'Seuil d\'Altération', '20%'],
    },
    ail_trauma: {
      term: 'Trauma (Altération Physique)',
      summary:
        'Accumulé par les Dégâts Physiques. Une fois déclenché, la cible subit 50% davantage de Dégâts à la Vie (multiplicatif) pendant 4 secondes.',
      details: [
        'Déclenchement : les Frappes Physiques testent les chances de Trauma (5% de base + modificateurs) pour accumuler du Trauma à hauteur des dégâts infligés. Se déclenche à 20% de la Vie Maximale de la cible.',
        'Effet : pendant 4 secondes (modulé par la Durée de Trauma), la cible subit 50% davantage de Dégâts à la Vie (modulé par l\'Effet de Trauma).',
        'Restriction : l\'accumulation de Trauma ne peut pas progresser tant que Trauma est déjà actif.',
      ],
      tags: ['Dégâts Physiques', 'Davantage de Dégâts subis', 'Trauma', '4s'],
    },
    ail_magnet: {
      term: 'Magnétisé (Altération EM)',
      summary:
        'Accumulé par les Dégâts Électromagnétiques (EM). Une fois déclenché, la cible subit 50% davantage de Dégâts de Posture (multiplicatif) pendant 4 secondes.',
      details: [
        'Déclenchement : les Frappes EM testent les chances de Magnétisé (5% de base + modificateurs) pour accumuler Magnétisé à hauteur des dégâts infligés. Se déclenche à 20% de la Vie Maximale de la cible.',
        'Effet : pendant 4 secondes (modulé par la Durée de Magnétisé), la cible subit 50% davantage de Dégâts de Posture (modulé par l\'Effet de Magnétisé).',
        'Restriction : l\'accumulation de Magnétisé ne peut pas progresser tant que Magnétisé est déjà actif.',
      ],
      tags: ['Dégâts EM', 'Dégâts de Posture', 'Magnétisé', '4s'],
    },
    ail_aftershock: {
      term: 'Réplique (Altération Explosive)',
      summary:
        'Accumulée par les Dégâts Explosifs. Une fois déclenchée, inflige des Dégâts Explosifs Spéciaux égaux à 5% de la Vie Maximale de la cible à celle-ci et aux ennemis proches.',
      details: [
        'Déclenchement : les Frappes Explosives testent les chances de Réplique (5% de base + modificateurs) pour accumuler de la Réplique à hauteur des dégâts infligés. Détonne immédiatement à 20% de la Vie Maximale de la cible.',
        'Effet : inflige des dégâts de Réplique égaux à 5% de la Vie Maximale de la cible dans une zone (Rayon de Base 110px × Zone de Réplique × Zone d\'Effet globale).',
        'Temps de recharge : entre dans un temps de recharge d\'1 seconde après déclenchement, durant lequel aucune accumulation de Réplique ne peut avoir lieu.',
        'Règle spéciale : ne profite pas des modificateurs de dégâts de l\'attaquant, du Multiplicateur de Rupture ni de Trauma (uniquement des Dégâts de Réplique augmentés), mais reste affectée par la Réduction des Dégâts de la cible (incluant Corrosion et Pénétration).',
      ],
      tags: ['Dégâts Explosifs', 'Dégâts en % de Vie', 'Dégâts Spéciaux', 'Réplique', 'Temps de Recharge'],
    },

    // ---- Combat, Defense & Dodge ----
    combat_critical: {
      term: 'Coup Critique (Chances & Multiplicateur)',
      summary:
        'Les Frappes ont une chance d\'infliger un Coup Critique, amplifiant les dégâts selon votre Multiplicateur de Coup Critique (150% de base). Les attaques ennemies peuvent aussi être critiques.',
      details: [
        'Chances de Coup Critique de Base par arme : Sabre 7% / Fusil 6% / Missile 5% / Impulsion 9% (les Rayons d\'Arme Thermique ne peuvent pas infliger de Coups Critiques par défaut).',
        'Multiplicateur de Coup Critique de base : 150% (×1,5). Les bonus « augmentés » au Multiplicateur de Coup Critique sont additifs (150% + augmenté%), tandis que « davantage » est multiplicatif.',
        'Formule des Chances de Coup Critique : Chances Critiques de Base × (1 + Augmenté%) × Multiplicateurs Davantage (plafonnées à 100%).',
        'Coups Critiques ennemis : ennemis standards 5% / Boss 7% (multiplicateur de base 150%). Les modificateurs de Clé de Mission peuvent modifier les Chances et le Multiplicateur Critiques des ennemis comme du joueur.',
        'MODs Critiques : Précision (60% davantage de Chances Critiques), Lame Mortelle (35% davantage de Multiplicateur Critique), Point Précis (+2,5% Chances Critiques de Base / 20% davantage de Multiplicateur Critique).',
      ],
      tags: ['Coup Critique', 'Chances de Coup Critique', 'Multiplicateur de Coup Critique', 'MOD'],
    },
    combat_enemy_dr_pen_corrosion: {
      term: 'Réduction des Dégâts Ennemie, Pénétration & Corrosion',
      summary:
        'Système de perforation défensive perçant la Réduction des Dégâts ennemie (0% normal, 40% boss, jusqu\'à +40% via les malus de Clé de Mission) grâce à la Corrosion (divisive) et la Pénétration (soustractive).',
      details: [
        'Réduction des Dégâts ennemie de base : ennemis standards 0% / Boss 40% (les PV des Boss sont équilibrés autour de cette valeur). Les malus de Clé de Mission (« Les ennemis ont +X% de Réduction des Dégâts », jusqu\'à +40%) peuvent l\'augmenter davantage.',
        'Corrosion (Divisive) : à la Frappe, réduit proportionnellement la Réduction des Dégâts positive de la cible selon votre % de Corrosion pendant 4 secondes (ex. : 40% RD avec 40% Corrosion → 40% × (1 − 0,40) = 24% ; 80% RD avec 40% Corrosion → 48%. La Corrosion seule ne peut pas faire passer la RD sous 0%).',
        'Pénétration (Soustractive) : soustrait directement votre % de Pénétration à la Réduction des Dégâts de la cible. Peut faire passer la RD en négatif, convertissant les valeurs négatives en dégâts supplémentaires subis (ex. : −20% RD = ×1,20 dégâts).',
        'Ordre de calcul : toujours évalué dans l\'ordre favorable au joueur « Corrosion (divisive) → Pénétration (soustractive) » (ex. : 40% RD → 40% Corrosion = 24% → 28% Pénétration = −4% RD finale → ×1,04 dégâts).',
        'Tous les dégâts, y compris Réplique, sont affectés par la Réduction des Dégâts de la cible (après Corrosion et Pénétration).',
      ],
      tags: ['Réduction des Dégâts', 'Pénétration', 'Corrosion', 'Divisive', 'Soustractive'],
    },
    combat_nearby: {
      term: 'À Proximité (Dans un Rayon de 200px)',
      summary:
        'Dans les descriptions de compétences et modificateurs, « à proximité » désigne les cibles situées dans un rayon de 200px autour de votre mécha.',
      details: [
        'Vérification de distance : mesurée de centre à centre entre votre mécha et la cible ; ≤ 200px satisfait la condition « à proximité ».',
        'Utilisé de façon cohérente sur tous les notables et clés de voûte conditionnels affectant les « ennemis à proximité ».',
      ],
      tags: ['À Proximité', 'Distance', '200px'],
    },

    // ---- Attributes (3 Stats) ----
    attr_calc: {
      term: 'Calcul (Secteur Supérieur Droit)',
      summary:
        'Attribut obtenu via les nœuds de liaison du secteur supérieur droit (Arme Automatique / Esquive). Améliore la cadence d\'Esquive et la Vitesse d\'Attaque.',
      details: [
        'Par tranche de 5 en Calcul : Récupération du Temps de Recharge d\'Esquive augmentée de 1%.',
        'Par tranche de 10 en Calcul : Vitesse d\'Attaque de toutes les armes augmentée de 1%.',
      ],
      tags: ['Attribut', 'Calcul', 'Temps de Recharge d\'Esquive', 'Vitesse d\'Attaque'],
    },
    attr_drive: {
      term: 'Propulsion (Secteur Inférieur)',
      summary:
        'Attribut obtenu via les nœuds de liaison du secteur inférieur (Mêlée / Parade). Augmente la capacité et la récupération d\'Énergie.',
      details: [
        'Par tranche de 5 en Propulsion : +5 à l\'Énergie Maximale (Bonus Fixe).',
        'Par tranche de 10 en Propulsion : Récupération d\'Énergie augmentée de 1%.',
      ],
      tags: ['Attribut', 'Propulsion', 'Énergie Maximale', 'Récupération d\'Énergie'],
    },
    attr_circ: {
      term: 'Circulation (Secteur Supérieur Gauche)',
      summary:
        'Attribut obtenu via les nœuds de liaison du secteur supérieur gauche (DoT / Défense / Récupération). Augmente la Vie Maximale et les Dégâts de Posture.',
      details: [
        'Par tranche de 5 en Circulation : +5 à la Vie Maximale (Bonus Fixe).',
        'Par tranche de 10 en Circulation : Dégâts de Posture augmentés de 1%.',
      ],
      tags: ['Attribut', 'Circulation', 'Vie Maximale', 'Dégâts de Posture'],
    },

    // ---- Combat, Defense & Dodge (continued) ----
    combat_posture: {
      term: 'Jauge de Posture & Rupture',
      summary:
        'Réduire la Jauge de Posture d\'un ennemi à 0 lui inflige une Rupture, le laissant étourdi et vulnérable à un énorme multiplicateur de dégâts.',
      details: [
        'Réduite par les Parades réussies et les attaques infligeant des Dégâts de Posture (se régénère automatiquement si l\'ennemi n\'est pas touché pendant un moment).',
        'Multiplicateur de Rupture de base sur Boss : ×2,75 (pendant 3,0 secondes) ; Multiplicateur d\'étourdissement sur ennemis standards : ×2,00.',
        'Les modificateurs de « Multiplicateur de Rupture » s\'appliquent à toutes les catégories d\'armes (y compris les notables à compromis du secteur inférieur gauche CL-44-04 / CL-44-06).',
      ],
      tags: ['Posture', 'Rupture', 'Multiplicateur de Rupture'],
    },
    combat_parry: {
      term: 'Parade (Déflexion / Garde Parfaite)',
      summary:
        'Encaisser une attaque dans l\'arc de votre bouclier durant la brève fenêtre suivant un Clic Droit (LB/LT) déclenche une Parade : 0 dégât subi, Énergie restaurée et puissante contre-attaque.',
      details: [
        'Attaques de Mêlée ennemies : inflige de lourds Dégâts de Posture et raccourcit le temps de recharge avant la prochaine Parade.',
        'Projectiles standards ennemis : les renvoie à grande vitesse vers votre curseur/cible verrouillée (ou vers le tireur) en tant que Dégâts Thermiques.',
        'Missiles ennemis : les fait détoner sur place, déclenchant des explosions en chaîne sur les Missiles environnants (Dégâts Explosifs).',
        'Impulsions ennemies (Mines à Impulsion et Ondes d\'Impulsion expansives) : déclenche un arc EM qui se propage vers les ennemis et les mines proches, infligeant des dégâts et faisant exploser les mines instantanément.',
        'Garde-fous anti-Parade infinie : la fenêtre maximale de Parade est de 0,34s et le temps de recharge minimal en cas d\'échec est de 0,18s. Même après une Parade réussie, un intervalle obligatoire de 0,10s suit la fin de la fenêtre active ; marteler la touche pendant la fenêtre ne peut ni la prolonger ni enchaîner les Parades de mêlée à l\'infini.',
        'Remarque : les effets « Lors d\'une Parade » et « En Garde » sont strictement distincts.',
      ],
      tags: ['Parade', 'Déflexion', 'Tir Réfléchi', 'Détonation en Chaîne'],
    },
    combat_guard: {
      term: 'Garde (Taux de Garde, Plafond 75%) / Diamètre du Bouclier / Brise-Garde',
      summary:
        'Maintenir Clic Droit au-delà de la fenêtre de Parade bascule en Garde. Consomme de l\'Énergie pour réduire fortement les dégâts frontaux selon votre Taux de Garde (50% de base, additif, plafond à 75%).',
      details: [
        'Taux de Garde (Additif) : atténuation des dégâts en Garde. Ajoute « +X% au Taux de Garde » à la base de 50%, plafonné à 75% par défaut (ex. : CL-45-04 « +20% au Taux de Garde » atteint 70% ; « +10% au Taux de Garde Maximal » relève le plafond à 85%).',
        'Coût en Énergie : drainage modéré — maintien continu (6,5/s), blocage de projectiles (10), blocage de mêlée (17). Tomber à court d\'Énergie provoque un chancellement « Brise-Garde ».',
        'Diamètre du Bouclier (CL-05 : fixe +30 / +70 et affixes d\'équipement +6 à +70) : agrandit directement le diamètre du bouclier depuis sa base de 62px, augmentant à la fois son rayon et son épaisseur pour intercepter les tirs ennemis sur une zone plus large.',
      ],
      tags: ['Garde', 'Taux de Garde', 'Plafond 75%', 'Diamètre du Bouclier', 'Brise-Garde'],
    },
    combat_dodge: {
      term: 'Esquive & Invulnérabilité d\'Esquive',
      summary:
        'Appuyez sur Espace (Manette A) pour effectuer une ruée rapide. Pendant la brève fenêtre d\'invulnérabilité au démarrage, votre mécha devient fortement grisé et traverse toutes les attaques.',
      details: [
        'Durée d\'Esquive de base : 0,17s / Invulnérabilité d\'Esquive de base : 0,12s (invulnérabilité totale uniquement durant cette fenêtre).',
        'Vitesse d\'Esquive : raccourcit la durée totale de l\'animation d\'Esquive tout en conservant la distance, permettant d\'agir plus vite.',
        'Garde-fous anti-invulnérabilité infinie : le temps de recharge minimal d\'Esquive est de 0,24s, l\'Invulnérabilité d\'Esquive est plafonnée à 0,20s et reste au moins 0,08s plus courte que l\'intervalle effectif d\'Esquive, et relancer une Esquive pendant l\'invulnérabilité est désactivé — garantissant au moins 0,08s de vulnérabilité entre deux Esquives consécutives.',
        'Les effets « Lorsque vous esquivez une attaque ennemie » se déclenchent quand une hitbox ennemie traverse votre mécha durant l\'Invulnérabilité d\'Esquive sans infliger de dégâts.',
        'Invulnérabilité post-impact : subir des dégâts ennemis confère 0,20s de frames d\'invulnérabilité (ne s\'applique pas aux Auto-Dégâts).',
        'La Récupération du Temps de Recharge d\'Esquive réduit le délai selon : Recharge de base / (1 + Taux de Récupération%) (minimum 0,24s).',
      ],
      tags: ['Esquive', 'Invulnérabilité d\'Esquive', 'Distance d\'Esquive', 'Récupération du Temps de Recharge d\'Esquive'],
    },
    combat_focus: {
      term: 'Verrouillage Focus',
      summary:
        'Activé/désactivé avec T (Manette R3). Verrouille la visée sur l\'ennemi le plus proche et reste orienté vers lui tant qu\'il est en vie.',
      details: [
        'Bascule automatiquement sur l\'ennemi le plus proche suivant lorsque la cible verrouillée est détruite.',
        'Le Sabre, le Rayon, le Fusil et les projectiles réfléchis s\'orientent automatiquement vers la cible verrouillée.',
      ],
      tags: ['Verrouillage Focus', 'Ciblage'],
    },
    combat_graze: {
      term: 'Frôlement (Esquive Rasante)',
      summary:
        'Passer au ras d\'un projectile ou d\'un Missile ennemi sans être touché déclenche un Frôlement, restaurant un peu d\'Énergie avec des étincelles et un sifflement.',
      details: [
        'Se déclenche au maximum une fois par projectile ou Missile ennemi (en passant indemne à moins de +26px de votre mécha).',
        'Restaure +2,5 Énergie en frôlant des balles standards et +3,0 Énergie en frôlant des Missiles (effet visuel uniquement avec Prix du Sang).',
      ],
      tags: ['Frôlement', 'Récupération d\'Énergie', 'Esquive'],
    },
    combat_tactical_cues: {
      term: 'Seuil Critique ACS & Onde de Changement de Phase',
      summary:
        'Lorsqu\'un boss descend à 25% de Posture ou moins, une alerte Critique ACS se déclenche. À 50% de Vie, les boss émettent une onde de choc de transition de phase non létale.',
      details: [
        'ACS CRITICAL (Seuil de Rupture) : à ≤ 25% de Posture du boss, un anneau critique ambre et des étincelles électriques apparaissent tandis que le son des impacts devient plus aigu.',
        'Onde de Phase 2 : à ≤ 50% de Vie du boss, après un bref chargement, une onde de choc sans dégâts nettoie les projectiles ennemis environnants avant d\'entrer en seconde phase.',
        'Réticule FCS : affiche les munitions restantes, la progression du rechargement, le temps de recharge d\'Esquive, la distance de la cible (m) et la portée d\'engagement optimale (CQB / LOCK) autour de votre viseur.',
      ],
      tags: ['Posture', 'Rupture', 'FCS', 'Réticule', 'Changement de Phase'],
    },

    // ---- Charges ----
    charge_master: {
      term: 'Charge de Maître',
      summary:
        'Bonus cumulable obtenu lors d\'une Parade réussie (max 3). Toutes les Charges de Maître sont perdues lorsque vous subissez des Dégâts de Frappe d\'ennemis.',
      details: [
        'Effet de base (CL-25-06) : par Charge de Maître, 5% davantage de Multiplicateur de Rupture et 5% davantage de Dégâts de Posture (multiplicatif).',
        'Des passifs dédiés peuvent ajouter des Dégâts augmentés et un Coût en Énergie réduit par Charge de Maître.',
        'Gain au maximum de cumuls : même au plafond de Charges, gagner une Charge compte toujours comme « gagner une Charge » (en conservant le plafond tout en déclenchant Résonance de Charge SM-68, en rafraîchissant la durée des Charges de Champion, etc.).',
        'Affichées sous forme d\'orbes dorés en orbite autour de votre mécha lorsqu\'elles sont actives.',
      ],
      tags: ['Charge', 'Charge de Maître', 'Parade', 'Posture', 'Rupture'],
    },
    charge_champion: {
      term: 'Charge de Champion',
      summary:
        'Bonus cumulable ayant 5% de chances d\'être obtenu à la Frappe (max 3). Toutes les Charges de Champion expirent si aucune n\'est gagnée pendant 5 secondes.',
      details: [
        'Effet de base (CL-30-05) : par Charge de Champion, 5% davantage de Vitesse d\'Attaque et 5% davantage de Zone d\'Effet pour toutes les armes (multiplicatif).',
        'Des passifs dédiés peuvent ajouter une Invulnérabilité d\'Esquive augmentée et une Vitesse de Déplacement augmentée par Charge de Champion.',
        'Affichées sous forme d\'orbes losanges cyan en orbite autour de votre mécha lorsqu\'elles sont actives.',
      ],
      tags: ['Charge', 'Charge de Champion', 'Vitesse d\'Attaque', 'Zone d\'Effet'],
    },
    charge_iron: {
      term: 'Charge de Fer',
      summary:
        'Bonus défensif cumulable obtenu chaque fois que vous perdez 20% de Vie Maximale (max 3). Toutes les Charges de Fer sont perdues si la Vie actuelle passe sous 40% de la Vie Maximale.',
      details: [
        'Effet de base (CL-27-05) : par Charge de Fer, 5% davantage de Récupération de Vie (multiplicatif) et +2% de Réduction des Dégâts (additif).',
        'Des passifs dédiés peuvent ajouter une Zone d\'Effet augmentée et une Régénération de % de Vie Maximale par seconde par Charge de Fer.',
        'Affichées sous forme d\'orbes émeraude en orbite autour de votre mécha lorsqu\'elles sont actives.',
      ],
      tags: ['Charge', 'Charge de Fer', 'Réduction des Dégâts', 'Récupération de Vie', 'Régénération'],
    },
    combat_dr: {
      term: 'Réduction des Dégâts (Additive, Plafond 75%)',
      summary:
        'Statistique défensive qui atténue les dégâts entrants d\'un pourcentage. Toutes les sources de « +X% de Réduction des Dégâts » s\'additionnent jusqu\'à un plafond de 75% par défaut.',
      details: [
        'La Réduction des Dégâts générique, la réduction contre Frappes/DoT, la réduction à ≥ 50% d\'Énergie, les Charges de Fer (+2% chacune) et l\'atténuation déclenchée à la frappe (30% de chance de +30%) s\'additionnent toutes.',
        'Le plafond par défaut est de 75%, relevable à 80% via des nœuds tels que « +5% à la Réduction des Dégâts Maximale » (CL-52-04).',
        '« Davantage / En moins de Dégâts subis » appartient à un palier multiplicatif distinct en dehors de la Réduction des Dégâts.',
      ],
      tags: ['Réduction des Dégâts', 'Plafond 75%', 'Dégâts subis', 'Additif'],
    },

    // ---- Weapons, Heat Areas & Auto Guns ----
    weapon_main_slot: {
      term: 'Emplacement d\'Arme Principale / Mêlée',
      summary:
        'Emplacement d\'arme principal commandé au Clic Gauche (X / RB). Alternez entre Sabre et Arme Thermique (Rayon) dans le Garage.',
      details: [
        'Sabre : entaille en éventail de Dégâts Physiques (Puissance d\'Attaque de Base 36, Dégâts de Posture 4,8, Chances Critiques de Base 7%). En plus des tailles standards, Sabre de Jet, Onde Lumineuse, Tornade et Nova Chargée comptent tous comme des Attaques de Mêlée.',
        'Nova Chargée (Étoile de Forteresse) : maintenez pour canaliser une Attaque de Mêlée circulaire atteignant sa pleine puissance à 2s de base (Rayon de Base 48–260px, Dégâts ×0,8–×12,0). La vitesse de Canalisation s\'adapte à la Vitesse d\'Attaque de Mêlée.',
        'Tornade (3 coups) : reste sur place en infligeant des Dégâts de Mêlée rapides (50% de puissance). La cadence dépend de la Vitesse d\'Attaque de Mêlée et le rayon dépend de la Portée de Mêlée. La portée d\'Onde Lumineuse (50% de puissance) dépend aussi de la Portée de Mêlée.',
        'Rayon (Arme Thermique) : draine l\'Énergie en continu tout en projetant une Zone Thermique. N\'inflige aucun Dégât de Posture et ne peut pas infliger de Coups Critiques par défaut.',
      ],
      tags: ['Sabre', 'Rayon', 'Attaque de Mêlée', 'Garage'],
    },
    weapon_heat_area: {
      term: 'Armes Thermiques & Zones Thermiques',
      summary:
        'Armes qui drainent l\'Énergie en continu en maintenant Attaque pour projeter une « Zone Thermique », infligeant des Dégâts Thermiques par seconde aux ennemis à l\'intérieur.',
      details: [
        'Les ennemis dans une Zone Thermique subissent continuellement ses Dégâts Thermiques par seconde (base du Rayon : 34/s).',
        'Les Zones Thermiques superposées (plusieurs Rayons, Rayons de Mirage, Nova d\'Échappement, Zones Thermiques de Corps Noir, etc.) ne cumulent pas leurs dégâts — seul le DPS Thermique le plus élevé recouvrant un ennemi s\'applique.',
        'Les Zones Thermiques créées par Nova d\'Échappement (SM-47) et Zone Thermique de Corps Noir (CL-61-04) héritent d\'un pourcentage des dégâts de la frappe déclencheuse (après Coup Critique, avant Rupture/Altération/Atténuation) et bénéficient aussi des MODs thermiques de l\'arme d\'origine (Noyau Thermique, Fusion Thermique et Brasier : Dégâts Thermiques, Accélération, Largeur de Zone Thermique, Fusion Thermique et Durée). Les bonus globaux, Rupture, Altérations et RD ne s\'appliquent pas deux fois (seuls les Coups Critiques peuvent s\'appliquer deux fois).',
        'Dès qu\'un ennemi quitte une Zone Thermique, le DPS Thermique résiduel décroît rapidement jusqu\'à 0.',
        'N\'inflige aucun Dégât de Posture par défaut. Avec le nœud supérieur gauche « Les Dégâts Thermiques infligent également des Dégâts de Posture », inflige des Dégâts de Posture modérés indexés sur le DPS Thermique (max de base 12/s, modulés par Dégâts de Posture et Magnétisé).',
      ],
      tags: ['Rayon', 'Dégâts Thermiques', 'Arme Thermique', 'Zone Thermique', 'Décroissance'],
    },
    weapon_gun_cat: {
      term: 'Catégorie Arme Automatique (Tir Automatique)',
      summary:
        'Armes secondaires automatiques équipées dans l\'emplacement d\'Arme Secondaire. Trois archétypes existent : Fusil (Physique), Missile (Explosif) et Impulsion (EM).',
      details: [
        'Fusil (Départ) : tire automatiquement des balles Physiques à haute vélocité sur l\'ennemi le plus proche, indépendamment du curseur ou du verrouillage (vélocité de base 980px/s, durée de vie de base 2,0s, Chances Critiques de Base 6%). Les passifs activent la perforation d\'ennemis, le ricochet sur les bords d\'écran (réinitialisant l\'éligibilité de touche au rebond) et la vitesse des projectiles.',
        'Missile : verrouille automatiquement plusieurs ennemis à portée et tire tout le chargeur en une salve (concentrant tous les Missiles sur une cible unique si elle est seule ; Chances Critiques de Base 5%). Chaque salve complète compte pour 1 événement de « tir ». Après lancement, chaque Missile ne suit que les ennemis dans son cône frontal (±75°, ~78% de portée) et vole droit si aucun n\'est verrouillé. Les passifs améliorent le guidage et divisent en 4 mini-Missiles à la Frappe.',
        'Impulsion : émet automatiquement une onde de choc EM à 360 degrés autour de votre mécha dès qu\'un ennemi entre à portée (Dégâts de base 36,0, Chances Critiques de Base 9%). Les passifs permettent la répercussion en écho et l\'élargissement du rayon.',
      ],
      tags: ['Arme Automatique', 'Fusil', 'Missile', 'Impulsion', 'Verrouillage Multiple'],
    },
    weapon_ammo_gen: {
      term: 'Chargeur, Rechargement & Génération de Munitions',
      summary:
        'Règles de munitions des Armes Automatiques. Certains passifs génèrent un pourcentage de la Taille Maximale du Chargeur directement lors des Attaques de Mêlée, Parades ou Esquives réussies.',
      details: [
        'La Taille du Chargeur augmentée s\'applique à la capacité maximale de toutes les Armes Automatiques (Fusil, Missile et Impulsion).',
        'Les tirs sans consommation, le Rechargement Instantané et la génération de munitions réduisent drastiquement les temps morts de rechargement.',
        'Éclats (CL-34-03) : lors d\'une Frappe d\'Arme Automatique, projette 3 éclats depuis l\'ennemi à 100% de la puissance de l\'arme.',
      ],
      tags: ['Taille du Chargeur', 'Vitesse de Rechargement', 'Génération de Munitions', 'Éclats'],
    },

    // ---- MOD System ----
    mod_overview: {
      term: 'Matrice de MODs (Grille Puzzle 2×4 de base → 3×4 max)',
      summary:
        'Chaque arme — y compris les Sabres — possède sa propre grille de MODs 2×4 (8 cases), extensible jusqu\'à 3×4 (12 cases) via des Patchs d\'Extension. Deux MODs de la même famille ne peuvent pas équiper la même arme, même de tailles différentes.',
      details: [
        'Butin : chute très rare sur les ennemis standards ; 1+ chute garantie sur les boss et cibles de Destruction.',
        'Grille par arme : chaque grille de MODs appartient à une instance d\'arme précise (UID) plutôt qu\'au type d\'arme ; équiper deux Armes Automatiques identiques avec Double Arme Automatique (SM-67) permet donc de personnaliser chaque grille séparément.',
        'Pas de familles en double : un seul MOD de chaque famille peut être installé par arme (les variantes de taille comme Impact S/M/L, Condensateur S/M/L, Agrandissement S/L, Grand Chargeur S/L et Rechargement Rapide S/L comptent comme une même famille).',
        'Extension de grille : utiliser un Patch d\'Extension au Terminal de Patch a une faible chance de débloquer une case choisie de la 3e rangée, jusqu\'à 3×4 (12 cases).',
        'Équipement : ouvrez l\'écran MOD via le bouton « MOD X/8-12 » du Garage pour placer, pivoter (R / Clic Droit) ou retirer des MODs. Vendre une arme restitue automatiquement tous ses MODs enchâssés.',
      ],
      tags: ['MOD', 'Garage', 'Grille Puzzle', 'Butin', 'Patch d\'Extension', 'Famille Unique'],
    },
    mod_specials: {
      term: 'Effets Clés des MODs (Tous Multiplicatifs Davantage / En moins)',
      summary:
        'Les bonus numériques des MODs s\'appliquent en multiplicateurs « Davantage / En moins ». Combinez différentes familles de MODs pour démultiplier votre build sur plusieurs axes.',
      details: [
        'Tir Multiple (6 cases) : ajoute une attaque supplémentaire (tir additionnel de Fusil/Missile, Rayon secondaire, taille de Sabre arrière, Impulsion supplémentaire).',
        'Division (5 cases) : à la Frappe, tire des mini-projectiles vers jusqu\'à 3 ennemis proches pour 25% (1/4) des dégâts.',
        'Agrandissement L (4 cases) : 75% davantage de Zone d\'Effet et Portée / Agrandissement S (2 cases) : 32% davantage de Zone d\'Effet et Portée / Surcadencement (4 cases) : 28% davantage de Dégâts et 10% davantage de Vitesse d\'Attaque.',
        'Fluide (3 cases) : 20% davantage de Vitesse d\'Attaque / Broyeur (3 cases) : 40% davantage de Dégâts de Posture et 30% davantage de Multiplicateur de Rupture / Catalyseur (3 cases) : 50% davantage de Chances d\'Altération et 30% davantage d\'Efficacité d\'Accumulation d\'Altération / Vélocité (3 cases) : 26% davantage de Dégâts et 35% davantage de Vitesse des Projectiles.',
        'Grand Chargeur L (2 cases) : 45% davantage de Taille du Chargeur / Grand Chargeur S (1 case) : 20% davantage de Taille du Chargeur / Rechargement Rapide L (2 cases) : 45% davantage de Vitesse de Rechargement / Rechargement Rapide S (1 case) : 20% davantage de Vitesse de Rechargement.',
        'Impact S/M/L (1-3 cases variables) : Davantage de Dégâts (S : 12% / M : 26% / L : 45%) / Condensateur S/M/L (1-3 cases variables) : Coût en Énergie en moins (S : 12% / M : 26% / L : 45%).',
        'MODs d\'Arme Thermique (4 types) : Noyau Thermique (32% davantage de Dégâts Thermiques, 15% davantage de Largeur), Brasier (35% davantage d\'Accélération des Dégâts Thermiques, +0,8s de durée), Fusion Thermique (22% davantage de Dégâts subis via l\'affaiblissement Fusion Thermique, 18% davantage de Dégâts Thermiques), Dissipateur (28% de Coût en Énergie d\'Arme Thermique en moins, 12% davantage de Portée).',
        'Comportement Thermique hors Frappe : les Dégâts Thermiques des Rayons et Zones Thermiques sont des Dégâts sur la Durée continus et non des Frappes (ils ne déclenchent pas les effets à la Frappe comme Charge de Champion ou Division).',
        'Munitions à Paquets Ricochet (CL-13-01) : les balles de Fusil transpercent les ennemis et rebondissent sur les bords d\'écran, rafraîchissant l\'éligibilité de touche après rebond jusqu\'à la fin de leur durée de vie (3,0s de base).',
        'Notable Frappe de Mêlée Gratuite (CL-32-03) : les Attaques de Mêlée ont 25% de chances de ne pas coûter d\'Énergie.',
      ],
      tags: ['Tir Multiple', 'Division', 'Impact', 'Davantage', 'En moins', 'Multiplicatif'],
    },
    mod_irregular: {
      term: 'Éclats de Données & MODs Irréguliers',
      summary:
        'Vendre des MODs rapporte des Éclats de Données en plus de l\'Or. Terminer les Jalons de Rang V débloque un onglet en Boutique pour corrompre des MODs en MODs Irréguliers à haut risque et haute récompense.',
      details: [
        'Obtenir des Éclats de Données : gagnés en plus de l\'Or chaque fois que vous vendez des MODs — par vente manuelle, vente en masse, vente automatique des doublons ou vente automatique du Filtre d\'Objets (une rareté et un nombre de cases plus élevés donnent plus d\'Éclats de Données).',
        'Condition de déblocage : terminez le Jalon de complétion totale Rang V (M1-M11) pour débloquer l\'onglet « MOD Irrégulier » en Boutique.',
        'Effet d\'Irrégularisation : multiplie les statistiques de base du MOD par ×1,1–×1,3 tout en ajoutant 1 statistique tirée aléatoirement dans le réservoir global des MODs avec son effet inversé (Davantage ↔ En moins) à une intensité de ×0,5–×0,8. Les MODs Irréguliers peuvent être relancés indéfiniment pour le même coût.',
        'Identification & Protection : les MODs Irréguliers portent un préfixe « Irrégulier » avec un style violet distinct et sont protégés en permanence contre la vente auto des doublons (seuil de conservation par défaut : 3) et la vente auto du Filtre d\'Objets.',
      ],
      tags: ['MOD', 'Éclat de Données', 'MOD Irrégulier', 'Boutique', 'Rang V', 'Protection Vente Auto'],
    },

    // ---- Resources, Keystones & Progression ----
    res_hp_en: {
      term: 'Vie & Énergie',
      summary:
        'Atteindre 0 de Vie met fin à la mission par une défaite. L\'Énergie est votre ressource d\'action dépensée pour les coups de Sabre, le tir de Rayon, l\'Esquive et la Garde.',
      details: [
        'Vie : +3 de base par gain de niveau et +5 de base par tranche de 5 en Circulation. Réparation (R / Y) restaure 40% de la Vie Maximale jusqu\'à 3 fois par mission.',
        'Niveau & Expérience : Niv. max 100. L\'EXP requise grimpe fortement à partir du Niv. 80, les Niv. 90+ et 95+ étant équilibrés pour le farm avancé de fin de jeu.',
        'Énergie : commence à se régénérer 0,45s après la fin d\'une dépense (en pause pendant la Garde ou le tir de Rayon). +5 de base par tranche de 5 en Propulsion.',
      ],
      tags: ['Vie', 'Énergie', 'Réparation', 'Récupération'],
    },
    res_keystones: {
      term: 'Passifs Clés de Voûte',
      summary:
        'Nœuds passifs fondateurs de build situés en périphérie de l\'Arbre de Compétences qui transforment radicalement le style de jeu de votre mécha.',
      details: [
        'Prix du Sang (SM-64) : l\'Énergie maximale et actuelle devient 0 et ne peut plus récupérer ; tous les coûts en Énergie sont payés en Vie à la place.',
        'Bouclier Omnidirectionnel (SM-65) : impossible de se mettre en Garde, mais votre bouclier se déploie sur un arc complet de 360 degrés.',
        'Sabre de Jet (SM-66) : 75% de Dégâts de Mêlée en moins, mais lance votre Sabre vers le curseur pour frapper deux fois sur un aller-retour (la Vitesse d\'Attaque fait évoluer la cadence de lancer et la vitesse de vol).',
        'Maîtrise Double Arme Automatique (SM-67) : impossible d\'équiper des armes autres que des Armes Automatiques, mais permet d\'équiper des Armes Automatiques dans les emplacements Arme 1 et Arme 2 simultanément.',
        'Résonance de Charge (SM-68) : gagner n\'importe quelle Charge donne 50% de chances de gagner +1 Charge de chaque type. Toutefois, perdre n\'importe quelle Charge supprime toutes vos Charges de tous types.',
        'Incinérateur (SM-69) : utiliser une Arme Thermique en continu confère 1 cumul d\'Incinérateur par seconde. À n cumuls, les Dégâts Thermiques augmentent de façon quadratique de +(15n + 8n²)% davantage et le Coût en Énergie de +(12n + 6n²)% davantage. Combiné à Prix du Sang (SM-64), le coût en Vie évolue proportionnellement à la Vie Maximale afin de préserver la pénalité de coût.',
        'Érosion Critique (SM-142) : 50% de Dégâts de Frappe en moins, mais 400% davantage d\'Efficacité d\'Accumulation d\'Altération.',
        'Criticité Thermonucléaire (SM-165) : 30% de Dégâts Thermiques en moins, mais les Dégâts Thermiques peuvent infliger des Coups Critiques (5% de Chances Critiques de Base).',
        'Conversion en Surcharge (SM-173) : le Multiplicateur de Coup Critique est fixé à 100%, mais infliger un Coup Critique confère « Surcharge » pendant 4 secondes (20% davantage de tous les Dégâts et Dégâts de Posture).',
      ],
      tags: ['Prix du Sang', 'Bouclier Omnidirectionnel', 'Sabre de Jet', 'Double Arme Automatique', 'Résonance de Charge', 'Incinérateur', 'Surcharge', 'Criticité Thermonucléaire'],
    },
    combat_outer_mechanics: {
      term: 'Mécaniques des Groupes Externes (Fissure, Vengeur, Persistance Thermique & Interception de Projectiles)',
      summary:
        'Bonus, affaiblissements et mécaniques de combat spécialisés débloqués dans les groupes externes de l\'Arbre de Compétences.',
      details: [
        'Fissure (SM-108) : applique 1 cumul à un ennemi à la Frappe (durée individuelle 3s, max 20 cumuls). Chaque cumul fait subir à la cible 2% davantage de Dégâts de Posture (jusqu\'à 40% davantage).',
        'Vengeur (SM-76) : se déclenche pendant 4 secondes lorsque vous subissez des Dégâts de Frappe, conférant 30% davantage de Chances de Coup Critique.',
        'Compteur de Persistance Thermique (SM-176 / SM-181) : suit les secondes consécutives durant lesquelles chaque ennemi subit des Dégâts Thermiques (se réinitialise si le DPS Thermique s\'interrompt). Régit la décroissance explosive (SM-176) et la montée en puissance de +25% davantage par seconde jusqu\'à +250% (SM-181), reflétée en direct sur l\'indicateur de DPS brûlant de l\'ennemi.',
        'Interception de Projectiles d\'Arme Automatique (SM-109) : les balles tirées directement par les Armes Automatiques détruisent les balles et Missiles ennemis (2 coups pour les Missiles) à la collision (les projectiles dérivés comme Division ou Éclats n\'interceptent pas).',
        'Déclencheurs Critiques Élémentaires (CL-85) : un Coup Critique Physique confère +15% de Pénétration de la Réduction des Dégâts pendant 4s (Rupture de Blindage Hyper-Masse) ; un Coup Critique EM confère 4% de Régénération d\'Énergie Max/s et 20% davantage de Dégâts de Posture pendant 4s (Récupération par Impulsion Magnétique) ; un Coup Critique Explosif confère 20% davantage de Vitesse de Rechargement et de Zone d\'Effet pendant 4s (Dispersion de Souffle Sismique Stellaire).',
        'DPS Effectif & Aperçu de l\'Arbre : les affichages DPS du Garage et de l\'Arbre de Compétences simulent un combat soutenu contre un boss standard (40% RD de base), en intégrant le nombre de coups, Coups Critiques, Corrosion/Pénétration, temps de Rupture, Charges et taux d\'activation moyens des bonus conditionnels (comme 70–85% d\'Énergie). Réplique, indexée sur la Vie de la cible, est affichée séparément.',
        'Réinitialisation par Équipement Vide : charger un emplacement d\'Équipement inutilisé au Garage propose de réinitialiser proprement les 5 emplacements d\'équipement et l\'Arbre de Compétences (tout en conservant l\'équipement possédé et les SP).',
      ],
      tags: ['Fissure', 'Vengeur', 'Surcharge', 'Persistance Thermique', 'Interception de Projectiles', 'Configuration'],
    },

    // ---- Endgame & Gear ----
    res_endgame_keys: {
      term: 'Clés de Mission (Rang I – XVI)',
      summary:
        'Progression de fin de jeu débloquée après avoir terminé M11. Terminer M11 garantit la chute d\'une « Clé M1 I » ; insérer une clé fait évoluer la difficulté et le butin de la mission selon le Rang.',
      details: [
        'Réutilisables & Emplacement par Mission : les Clés de Mission standards ne sont jamais consommées en sortie et peuvent être insérées indépendamment pour chaque mission M1–M11.',
        'Progression Quadratique : du Rang I au Rang XVI, la Vie ennemie (jusqu\'à ~×70), l\'Attaque (jusqu\'à ~×16) et les apparitions simultanées (jusqu\'à +32 au total, 5 simultanés) grimpent fortement. Les multiplicateurs de récompense de base par Rang restent modérés (~×11,5 max, ~×2 taux d\'équipement de base), faisant des modificateurs de clé élevés le véritable moteur du butin.',
        'Chutes de Rang Supérieur & Priorité Non Terminé : la chance de lâcher une clé de Rang+1 atteint jusqu\'à 85% selon votre taux de complétion du Rang actuel (0/11–11/11), en priorisant les missions non terminées dont vous ne détenez pas de clé. Capture (M9) garantit au moins 1 chute de clé par capture.',
        'Modificateurs de Clé (Jusqu\'à 3 Paires) : chaque modificateur associe 1 Malus (renforcements ennemis, jusqu\'à +40% de Réduction des Dégâts ennemie, bonus Critiques ennemis, ou pénalités joueur telles que dégâts en moins, davantage de dégâts subis, Taux de Garde/RD/Multiplicateur de Rupture/Récupération de Vie/Chances Critiques réduits) à 1 Bonus (affaiblissements ennemis, bonus joueur ou énormes multiplicateurs de butin pour MODs, Équipement, Or, EXP, Patchs et Clés).',
      ],
      tags: ['Fin de Jeu', 'Clé de Mission', 'Rang I-XVI', 'Capture'],
    },
    res_equip_affixes: {
      term: 'Équipement à 5 Emplacements & Paliers d\'Affixes (T5 – T0)',
      summary:
        'Les missions à clé lâchent de l\'équipement aléatoire sur 5 emplacements (Arme 1, Arme 2, Ailes, Propulseur, Noyau Système). Le nombre d\'affixes est affiché sous la forme « Nom d\'Objet (N) ».',
      details: [
        'Équipement de départ : vous débutez uniquement avec Arme 1 (Sabre) et Arme 2 (Fusil). Ailes, Propulseur et Noyau Système commencent vides jusqu\'à leur obtention.',
        'Nombre d\'affixes : 1 à 6 affixes par objet ; même au Rang I, les chutes en obtiennent généralement 2 à 3 (les objets à 6 affixes sont ultra-rares à tous les Rangs). Les Rangs élevés favorisent nettement les Paliers supérieurs (T1) et davantage d\'affixes.',
        'Paliers d\'Affixes (T5–T1 + T0 Exceptionnel) : les jets maximaux T5–T1 sont calés sur les valeurs des notables de l\'Arbre de Compétences, T5 débutant déjà vers ~30% du max. À partir du Rang XIV (14), les chutes ont une faible chance de générer des affixes suprêmes « T0 » (×1,5 le maximum T1).',
        'Règles T0 & Patchs : les affixes T0 conservent leur statut T0 lorsqu\'ils sont modifiés par des Patchs de Relance ou des Patchs d\'Ajustement. En revanche, les Patchs d\'Amélioration et Patchs d\'Ajout ne peuvent jamais produire de T0 (chute Rang XIV+ uniquement).',
        'Implicites de Châssis : Ailes (Vitesse de Déplacement + Récupération de Recharge d\'Esquive / Invulnérabilité), Propulseur (Énergie Maximale + Récupération d\'Énergie) et Noyau Système (Vie Maximale + Régénération de Vie/s) possèdent des statistiques implicites intégrées qui évoluent automatiquement avec le Rang de l\'équipement (I–XVI).',
        'Transfert Auto de MODs : équiper une nouvelle arme dotée d\'une grille de MODs vide transfère automatiquement les MODs enchâssés de votre arme précédente (le transfert manuel est aussi disponible). « Tout l\'Équipement » au Garage permet de rechercher et gérer tous les emplacements à la fois, y compris Double Arme Automatique.',
        'Affixes Locaux d\'Arme : Arme 1 et Arme 2 génèrent exclusivement les affixes locaux « Puissance d\'Attaque de Base » (max T1 +160% / max T0 +240%) et « Vitesse d\'Attaque de Base » (max T1 +25% / max T0 +38%). Consultez la Référence des Affixes (affixes.html) pour l\'éligibilité complète par emplacement.',
      ],
      tags: ['Équipement', 'Affixes', 'Paliers', 'T0', 'Ailes', 'Propulseur', 'Noyau Système', 'Puissance d\'Attaque de Base'],
    },
    res_weapon_enhance: {
      term: 'Amélioration d\'Arme (+15% Composé / Taux de Réussite / Déblocage de Plafond)',
      summary:
        'Améliorez vos armes à +1, +2 et au-delà dans l\'onglet « Amélioration d\'Arme » de la Boutique. Chaque niveau d\'amélioration augmente la Puissance d\'Attaque de Base de l\'arme de 15% de façon composée.',
      details: [
        'Taux de réussite : +1 est à 100%, +2 à 90%, +3 à 80%, +4 à 70%, +5 à 60%. À partir de +6, le taux décroît d\'environ ×0,78 par palier sans jamais atteindre 0% (les échecs ne détruisent jamais l\'arme).',
        'Coût en Or : progresse graduellement de +1 (250$) à +5 (6 800$), puis augmente fortement via une courbe exponentielle + quadratique à partir de +6.',
        'Déblocage de plafond : terminer le Rang I débloque l\'Amélioration (max +1) ; les Jalons suivants relèvent le plafond de +2 à +5, et terminer le Rang XVI supprime totalement le plafond.',
      ],
      tags: ['Amélioration d\'Arme', 'Boutique', 'Composé', 'Déblocage de Plafond'],
    },
    res_milestones: {
      term: 'Déblocages de Jalons & Progression (17 Paliers)',
      summary:
        'Terminer toutes les missions M1–M11 en Normal puis à chaque Rang I–XVI (17 paliers de Jalons au total) débloque progressivement les installations de fin de jeu, événements de combat, plafonds d\'amélioration, points d\'Astromancien et emplacements de Configuration.',
      details: [
        'Normal Terminé (M1–M11) : débloque la Fin de Jeu (Clés de Mission), la Boutique de MODs et l\'Emplacement de Configuration 1.',
        'Rang I Terminé : débloque l\'Amélioration d\'Arme (max +1) et l\'événement en mission « Balise de Surrégime » (max 1).',
        'Rangs II, VIII & XIII Terminés : octroient +1 Point d\'Astromancien chacun (3 pts au total) pour les arbres d\'Ascendance.',
        'Rang III Terminé : débloque le « Terminal de Patch » et active la chute des 5 types de Patchs en mission.',
        'Rangs IV & VI Terminés : débloque les Intrusions de Châssis Anomalie (« BUG-404 » au Rang IV ; « ERR-500 » ajouté au Rang VI).',
        'Rang V Terminé : débloque « MOD Irrégulier » en Boutique (corrompre des MODs avec des Éclats de Données), +1 emplacement de Configuration et −20% au coût de relance de la Boutique de MODs.',
        'Rangs VII, IX & XII Terminés : augmente les limites d\'événements (Rang VII : jusqu\'à 2 Balises avec double activation ; Rang IX : jusqu\'à 2 Intrusions ; Rang XII : jusqu\'à 3 Intrusions).',
        'Autres déblocages : plafonds d\'Amélioration d\'Arme (Rang I : +1 / IV : +2 / VII : +3 / X : +4 / XIII : +5 / XVI : Illimité), jusqu\'à 6 emplacements de Configuration et bonus permanents de taux de chute pour Équipement, MODs, Patchs, hauts Paliers, objets à 6 affixes et Clés.',
        'ARCHIVE (Registres & Compendium) : consultez les journaux classifiés débloqués, les transmissions de l\'Examinateur (chaque réplique vue est enregistrée automatiquement), les fragments et les plans via l\'onglet Nouveau ou les onglets de catégories.',
      ],
      tags: ['Fin de Jeu', 'Jalons', 'Déblocages', 'Astromancien', 'Configuration', 'Archive'],
    },
    sys_patch_terminal: {
      term: 'Patchs (5 Types) & Terminal de Patch',
      summary:
        'Débloqué en terminant les Jalons de Rang III, le TERMINAL DE PATCH de la base permet de dépenser 5 types de Patchs consommables trouvés en mission pour façonner les affixes d\'équipement et les cases de MODs.',
      details: [
        'Patch de Relance : transforme 1 affixe sélectionné en un autre type d\'affixe tout en conservant son Palier (100% de réussite ; conserve le T0).',
        'Patch d\'Ajustement : relance la valeur numérique d\'1 affixe sélectionné tout en conservant son Palier et son type (100% de réussite ; conserve le T0).',
        'Patch d\'Amélioration : chance d\'élever 1 affixe sélectionné d\'1 Palier jusqu\'à T1 ; les paliers inférieurs réussissent plus aisément (T5→T4 : 65% / T4→T3 : 40% / T3→T2 : 18% / T2→T1 : 5% ; ne peut pas améliorer en T0 ; l\'échec conserve l\'affixe).',
        'Patch d\'Ajout : chance d\'ajouter 1 nouvel affixe à un objet jusqu\'à 6 affixes ; moins l\'objet a d\'affixes, plus la réussite est élevée (0→1 : 90% / 1→2 : 75% / 2→3 : 55% / 3→4 : 35% / 4→5 : 15% / 5→6 : 5% ; ne peut pas générer de T0).',
        'Patch d\'Extension : chance de débloquer 1 case choisie dans la 3e rangée de MODs d\'une arme, jusqu\'à 12 cases au total (1re case : 30% / 2e : 15% / 3e : 7% / 4e : 3%).',
      ],
      tags: ['Patch', 'Terminal de Patch', 'Artisanat', 'Patch de Relance', 'Patch d\'Ajustement', 'Patch d\'Amélioration', 'Patch d\'Ajout', 'Patch d\'Extension'],
    },
    sys_uber_bosses: {
      term: 'Clés UBER & Boss UBER (Au-delà du Rang XVI)',
      summary:
        'Lorsqu\'une clé de mission de boss de Rang XVI (M2 / M3 / M5 / M6 / M8 / M10 / M11) tombe, elle a 12% de chances de muter en « Clé UBER » consommable. L\'insérer saute les vagues d\'ennemis et vous oppose directement à un Boss UBER doté de schémas d\'attaque exclusifs.',
      details: [
        'Emplacement Séparé & Réinsertion Auto : gérée à part des Clés de Mission standards via le bouton « UBER » près de l\'emplacement de clé (désactive les modificateurs de clé standards et pare la carte d\'un éclat violet chatoyant). Consomme 1 clé à la sortie et réinsère automatiquement la Clé UBER correspondante suivante si disponible.',
        'Endurance Unifiée & Bonus Permanents : les 7 Boss UBER (M2/M3/M5/M6/M8/M10/M11) partagent une Vie de base et un calibrage de mission unifiés sur l\'examinateur final (SHOOTING STAR) à 5× la durabilité normale du Rang XVI, plus +15% de Pénétration de la Réduction des Dégâts et +20% de vitesse d\'action avec enchaînements implacables.',
        'Affaiblissements & Altérations Signatures : les attaques UBER infligent Corrosion (−40–45% RD, −25–35% Taux de Garde), Cautérisation (−75% Récupération de Vie), Ralentissement (−50–55% Vitesse de Déplacement), Fuite d\'Énergie (−80% Récupération d\'Énergie / −70% Récupération de Vie avec Prix du Sang) et une forte accumulation de Trauma/Magnétisé/Réplique (l\'Évitement d\'Altération et l\'immunité de Réparation aident).',
        'Ajouts & Journaux des Boss UBER : M2 Taille Croisée d\'Image Rémanente et 10 Holo-Tourelles / M3 Tapis de Bombes en Croix et Missiles-Noyaux à 8 éclats / M5 Rayons Thermiques Convergents à 4 voies et Quadruples Novas Thermiques / M6 Iai Croissant à 7 tailles et 5 Lames Invoquées en Orbite / M8 Rayons en Triple Éventail, Chaînes Laser Synchronisées et Impulsions en Croix à 8 voies / M10 Toile Tesla Haute Tension, Doubles Puits Gravitationnels d\'Impulsion et Fusils en Triple Éventail / M11 Barrage à 20 voies, 6 Rayons Thermiques Balayants, Prismes à 5 vagues et Chute d\'Étoiles Laser Triple. Les transmissions de rencontre/victoire sont consignées dans ARCHIVE « Registres Uber ».',
      ],
      tags: ['Fin de Jeu', 'UBER', 'Clé UBER', 'Boss UBER', 'Corrosion', 'Cautérisation', 'Ralentissement', 'Fuite d\'Énergie'],
    },
    sys_stargazer: {
      term: 'Astromancien (Arbre d\'Ascendance) & 3 Départs Exclusifs',
      summary:
        'Les 3 divisions de départ de l\'Arbre de Compétences (Calcul / Propulsion / Circulation) sont mutuellement exclusives et vous permettent de choisir 1 arbre d\'Ascendance d\'Astromancien appartenant à votre division.',
      details: [
        'Neuf Protocoles sur Trois Divisions : Calcul (« ALG::2048 / 4096 / 8192 »), Propulsion (« MK-7102/D / MK-7205/D / MK-7309/D ») et Circulation (« Sigma-3104.C / Omega-3208.C / Phi-3316.C ») — 3 par division.',
        'Départ Exclusif & Réinitialisation : choisir un nœud de départ verrouille les deux autres. Vous pouvez changer de division de départ moyennant des frais de réinitialisation si votre chemin alloué rejoint un autre départ (ou avec 0 autre nœud alloué) ; votre précédent Astromancien est intégralement remboursé.',
        'Sélection & Points : gagnez des Points d\'Astromancien (Pt SG) via les Jalons (Rang II, VIII, XIII). Ouvrir l\'Arbre de Compétences avec ≥ 1 Pt SG ouvre le menu de sélection et déploie votre Ascendance choisie au centre de l\'arbre.',
        'Transformation Visuelle : sélectionner un Astromancien modifie la silhouette de combat de votre mécha ainsi que l\'armement dorsal selon ce protocole.',
      ],
      tags: ['Fin de Jeu', 'Astromancien', 'Ascendance', 'Nœud de Départ', 'Calcul', 'Propulsion', 'Circulation'],
    },
    res_garage_shop_extra: {
      term: 'Mannequin d\'Entraînement (Test DPS), Vente en Masse & Boutique de MODs',
      summary:
        'Testez votre build sur le Mannequin d\'Entraînement au Garage pour mesurer en direct votre DPS de Vie et votre DPS de Posture. Après M11, achetez et relancez des MODs directement en Boutique.',
      details: [
        'Mannequin d\'Entraînement : affiche le DPS glissant sur 5 secondes, le DPS pic, les dégâts totaux, le DPS de Posture et le nombre de Ruptures. Activez/désactivez les attaques du mannequin pour vérifier vos builds Parade et Garde.',
        'Vente en Masse & Verrouillage : les écrans Équipement et MOD prennent en charge la multi-sélection et la vente en masse filtrée (les objets équipés et verrouillés sont protégés). Survoler une arme affiche ses statistiques complètes (Puissance d\'Attaque, DPS, Vitesse, Rechargement, Chargeur, Portée) avec comparaison directe à votre arme équipée.',
        'Vente Auto des Doublons & Filtre d\'Objets par Règles : configurez des règles priorisées GARDER / VENDRE pour Équipement, Clés de Mission et MODs sous « FILTRE D\'OBJETS » (par emplacement, rang, nombre d\'affixes, nombre de hauts paliers, affixes ciblés, malus de clé bannis, clés à fortes récompenses, famille/taille de MOD, préréglages début/milieu/fin de jeu, import/export JSON et application à tout l\'inventaire ; objets équipés, verrouillés, clés insérées et votre dernière clé restent toujours protégés).',
        'Armes & Marché de MODs en Boutique : terminer M3 débloque la Boutique (Rayon, Missile et Impulsion à 500$ pièce). Terminer M11 débloque 6 MODs à forme aléatoire à 1 000$ pièce (relance auto en quittant la base ; les relances manuelles en Or augmentent le coût de +30% à chaque fois).',
      ],
      tags: ['Mannequin d\'Entraînement', 'DPS', 'Vente en Masse', 'Boutique de MODs', 'Filtre d\'Objets', 'Relance'],
    },
    res_missions: {
      term: 'Types de Missions & Spécialités de Farm (M1 – M11)',
      summary:
        'Chacune des 11 missions privilégie une récompense précise (EXP / MODs / Or / Clés / Équipement). Choisissez votre cible de farm selon vos besoins.',
      details: [
        '[M1 Extermination : Focus EXP] Le Rang 0 limite à 6 ennemis simultanés ; le Rang I+ libère des essaims sans plafond. Les éliminations massives + le bonus d\'EXP de victoire en font l\'idéal pour monter de niveau (les taux individuels d\'Or/MOD/Équipement/Patch sont réduits pour équilibrer le volume de l\'essaim).',
        '[M4 Destruction : Focus MODs] Détruisez 5 structures cibles pour réussir. Chaque cible détruite garantit au moins 1 chute de MOD.',
        '[M7 Survie : Focus Or] Survivez 30 secondes face à des barrages omnidirectionnels et des escouades. Accorde beaucoup d\'Or toutes les 5s plus une énorme prime finale (×1,5 sans subir de dégâts ; aucune chute d\'équipement).',
        '[M9 Capture : Focus Clés de Mission] Maintenez votre position dans 2 zones de capture circulaires pendant 10s chacune. En sortie à clé, chaque capture réussie garantit au moins 1 chute de Clé de Mission.',
        '[M2, M3, M5, M6, M8, M10 Chasses aux Boss : Focus Équipement] Les sorties à clé garantissent 2+ chutes d\'équipement avec un bonus de +8% aux jets de haut palier.',
        '[M11 Boss Final « SHOOTING STAR » : Focus Équipement Suprême] Duel direct contre le boss final. Les sorties à clé garantissent 3+ chutes d\'équipement avec le bonus maximal de +15% aux jets de haut palier.',
        'Effectifs Ennemis & Collisions : au Rang 0, M1–M3 ne font apparaître que des unités tireurs et sabres ; les unités missiles apparaissent dès M4 (et dans toutes les missions Rang I+). Le contact physique avec un ennemi n\'inflige aucun dégât et provoque un recul physique.',
        'Progression & Déblocages de Mission : de M1 (×1,00) à M11, la Vie ennemie (jusqu\'à ×4,80), l\'Attaque (×2,80), la Posture (×2,60) et les Récompenses (×3,80) progressent et se multiplient avec les Clés de Mission. Terminer M1 débloque Arbre de Compétences & M2 ; M2 débloque Garage/MOD & M3 ; M3 débloque Boutique & M4.',
      ],
      tags: ['Extermination', 'Destruction', 'Survie', 'Capture', 'EXP', 'MODs', 'Or', 'Clés', 'Équipement', 'SHOOTING STAR'],
    },
    res_random_events: {
      term: 'Événements Aléatoires en Mission (Balise de Surrégime & Intrusion Anomalie)',
      summary:
        'Événements à haut risque et haute récompense survenant en cours de mission dès le Rang I+. Les Jalons débloquent de nouveaux types d\'événements et augmentent leur nombre maximal par sortie.',
      details: [
        'Progression des déblocages : Rang I débloque Balise de Surrégime (max 1) → Rang IV débloque BUG-404 (max 1) → Rang VI ajoute ERR-500 → Rang VII porte les Balises à max 2 (double activation) → Rang IX porte les Intrusions à max 2 → Rang XII porte les Intrusions à max 3.',
        'Balise de Surrégime (Optionnelle, Haut Rendement) : restez 0,8s dans la zone de la balise pour l\'activer. Enrage tous les ennemis pour le reste de la mission (PV, attaque, Posture et vitesse accrus), tout en multipliant les chutes d\'Équipement par ×4 (+30% haut palier), de Patchs par ×5 et de Clés par ×3,6 (le taux de promotion au rang supérieur reste normal ; une 2e Balise se cumule davantage).',
        'Intrusion de Châssis Anomalie (Limite de 20s) : un intrus d\'élite surgit avec une alerte numérique haute fréquence distincte. Le vaincre en 20 secondes octroie des Patchs garantis (3–12 selon le taux de récompense), beaucoup d\'Or et de multiples chutes d\'Équipement de haut palier (6–15 objets, +18% haut palier) ; se replie après 20s.',
        'GLITCH // BUG-404 : châssis harceleur gardant ses distances tout en tirant une salve de fusil à pompe en éventail de 8 balles (peut être parée et réfléchie).',
        'FATAL // ERR-500 : prépare une immense impulsion EM de 225px de rayon avant de se téléporter instantanément vers d\'autres coordonnées (à contrer par Parade, Esquive ou placement).',
      ],
      tags: ['Fin de Jeu', 'Balise de Surrégime', 'Événement Aléatoire', 'Intrusion', 'BUG-404', 'ERR-500', 'Châssis Anomalie', 'Jalons'],
    },
    sys_unique_equipment: {
      term: 'Équipement Unique (8 Emplacements × 3 = 24 au Total / Mods Uniques Fixes + Emplacements Façonnables)',
      summary:
        'Équipement spécial à cadre doré garanti (1+ chute aléatoire) en terrassant n\'importe quel Boss UBER. Chaque Unique possède 1–2 modificateurs signatures verrouillés (non relançables) plus 4–5 emplacements d\'affixes libres (jusqu\'à 6 au total) entièrement façonnables au Terminal de Patch.',
      details: [
        'Acquisition & Présentation : vaincre n\'importe quel Boss UBER garantit au moins 1 chute dans le réservoir des 24 Uniques (protégés en permanence contre la vente auto du Filtre d\'Objets). Tombe avec un pilier de lumière doré fendant le ciel et une fanfare, puis s\'enregistre automatiquement dans l\'ARCHIVE « Compendium Unique ».',
        'Visuels Dorés : équiper un Unique teinte en or l\'effet visuel ou la pièce correspondante du mécha (taille et lame de Sabre, tirs de Fusil, Missiles, ondes d\'Impulsion, Rayon Thermique, Ailes, panaches de Propulseur ou lueur du Noyau Système).',
        'Terminal de Patch & Règles d\'Exclusivité : les modificateurs Uniques signatures affichent une icône de cadenas et sont exclus des Patchs de Relance, d\'Ajustement et d\'Amélioration. Si un mod signature modifie la Puissance d\'Attaque de Base, la Vitesse d\'Attaque de Base, la Taille du Chargeur ou le Multiplicateur Critique, les affixes standards équivalents ne peuvent pas apparaître sur cet objet. Les 4–5 emplacements restants se façonnent librement.',
        'Sabres (3) : « Type-0 : Fil à Plomb Solaire » (−90% Vitesse d\'Attaque / +400–600% Puissance d\'Attaque de Base ; taillé pour Nova Chargée), « Boîte à Thé de Kafka » (−40–60% Coût en Énergie de Mêlée / −90% Puissance d\'Attaque de Base ; taillé pour Vidage Complet), « Zephalx » (Peut équiper l\'emplacement Arme Automatique ; les Attaques de Mêlée frappent strictement deux fois avec Arme 1 + 2e Sabre ; incompatible avec les Armes Thermiques).',
        'Fusils (3) : « Détente Cadencée » (+1 cumul de Gâchette Folle gagné), « Lacets du Lièvre de Mars » (40–60% d\'Auto-Dégâts de Cicatrice Mentale en moins), « Qualibel » (5–8% davantage de Dégâts par rebond sur bord d\'écran et 40–60% davantage de Vitesse des Projectiles).',
        'Missiles (3) : « Loi de Réplique 04 » (0,3–0,5s de temps de recharge de Réplique réduit), « Boîte aux Lettres du Crépuscule » (+2 Mirages Maximaux), « Vulnera » (20–30% de chances de ne pas consommer de munitions).',
        'Impulsions (3) : « Supercritique Monocoup » (+400–600% Puissance d\'Attaque de Base / Taille du Chargeur fixée à 1), « Bocal à Poisson Rouge en Verre » (+200–400% Chances Critiques / Multiplicateur Critique fixé à 100%), « Megidron » (200% davantage de Dégâts avec cette arme lorsqu\'il reste 1 munition).',
        'Rayons (3) : « Noyau de Reflux Hémothermique » (Récupère de la Vie égale à 3% de votre plus haut DPS Thermique actif), « Eau Gazeuse de l\'Oubli » (100–150% d\'Accélération des Dégâts Thermiques avec cette arme / Coût en Énergie augmenté de 500%), « Sulforia » (Gagne un cumul d\'Incinérateur lors d\'un Coup Critique Thermique).',
        'Ailes (3) : « Ailes de Prescience du Vide » (Esquiver compte toujours comme Esquiver une Attaque Ennemie), « Ombrelle Blanche de Mai » (Esquiver une Attaque Ennemie émet une onde de 300px de Rayon de Base qui inflige Rupture), « Voile d\'Égide » (Faire demi-tour déploie une barrière de Parade à arc court pendant 2s ; recharge 3s).',
        'Propulseurs (3) : « Noyau Immobile : Circulation Infinie » (Impossible d\'Esquiver / Régénère 80–100% de l\'Énergie Maximale par seconde), « Battement du Taille-Crayon » (80–100% davantage de Vitesse de Déplacement), « Baldrga » (50% de Vitesse de Déplacement en moins / +500–700 à la Vie Maximale).',
        'Noyaux Système (3) : « Noyau de Résonance Tripolaire » (+2 au maximum de toutes les Charges), « Souvenir de Soupe Froide » (Non affecté par les Altérations / Vous êtes toujours considéré comme Traumatisé et Magnétisé), « Omnigris » (25–40% davantage d\'Effet des MODs).',
      ],
      tags: [
        'Unique', 'Équipement Unique', 'Doré', 'UBER', 'Patch', 'Artisanat', 'Compendium',
        'Type-0 : Fil à Plomb Solaire', 'Boîte à Thé de Kafka', 'Zephalx',
        'Détente Cadencée', 'Lacets du Lièvre de Mars', 'Qualibel',
        'Loi de Réplique 04', 'Boîte aux Lettres du Crépuscule', 'Vulnera',
        'Supercritique Monocoup', 'Bocal à Poisson Rouge en Verre', 'Megidron',
        'Noyau de Reflux Hémothermique', 'Eau Gazeuse de l\'Oubli', 'Sulforia',
        'Ailes de Prescience du Vide', 'Ombrelle Blanche de Mai', 'Voile d\'Égide',
        'Noyau Immobile : Circulation Infinie', 'Battement du Taille-Crayon', 'Baldrga',
        'Noyau de Résonance Tripolaire', 'Souvenir de Soupe Froide', 'Omnigris',
      ],
    },
    sys_endless_mode: {
      term: 'M12 Épreuve Sans Fin (Mode Infini Sans Clé)',
      summary:
        'Enchaînement infini de boss sans clé débloqué après avoir terminé tous les Jalons de Rang XVI. Combattez sans relâche jusqu\'à 0 de Vie pour remporter des récompenses indexées sur les vagues franchies.',
      details: [
        'Déblocage & Accès : débloqué en terminant les 11 missions au Rang XVI. Ne nécessite aucune Clé de Mission et reste librement accessible (enregistre automatiquement la vague maximale atteinte et les boss vaincus).',
        'Règles des Vagues : débute avec 1 boss aléatoire de niveau Rang XVI. Toutes les 15 secondes — ou immédiatement une fois tous les boss actifs vaincus — la vague suivante apparaît.',
        'Paliers d\'Évolution : les Vagues 1–19 font apparaître 1 boss standard ; les Vagues 20–39 font apparaître 2 boss standards simultanément, atteignant une Vie équivalente à celle d\'un Boss UBER à la Vague 39.',
        'Phases UBER Vague 40 & 60 : à la Vague 40, l\'échelle de vague se réinitialise et des Boss UBER de base apparaissent 1 par 1 (progressant doucement par vague) ; à partir de la Vague 60, 2 Boss UBER apparaissent simultanément.',
        'Récompenses (Saut Majeur dès la Vague 40+) : octroie Or, EXP, Équipement Rang XVI, Patchs, MODs et Clés de Mission/UBER selon les vagues franchies et les boss abattus. Les Vagues 1–39 offrent des gains modestes, tandis que l\'entrée en Phase UBER à la Vague 40+ (puis tous les 20 vagues) augmente nettement le volume de récompenses, les lots de butin et le taux de Clés UBER. (Remarque : l\'Équipement Unique ne tombe pas en mode Infini — uniquement sur les Boss UBER affrontés via Clés UBER.)',
      ],
      tags: ['Fin de Jeu', 'M12', 'Infini', 'Épreuve Sans Fin', 'Vagues', 'UBER', 'Récompenses'],
    },
  },
});

NS.i18n.registerLocale('fr', 'termTooltips', {
  // 1. Calculation & Modifier Rules
  inc_dec: {
    title: 'Augmenté / Réduit',
    patterns: [
      'augmentations',
      'augmentation',
      'réductions',
      'augmentées',
      'augmentée',
      'augmentés',
      'augmenté',
      'réduites',
      'réduite',
      'réduits',
      'réduit',
    ],
    desc: 'Additif avec les autres modificateurs du même type.',
  },
  more_less: {
    title: 'Davantage / En moins',
    patterns: ['davantage', 'en moins'],
    desc: 'Multiplicatif et indépendant de tous les autres modificateurs.',
  },
  base_attack: {
    title: "Puissance d'Attaque de Base",
    patterns: ["Puissance d'Attaque de Base", "Dégâts d'Attaque de Base", 'Dégâts de Base'],
    desc: "Modificateur local appliqué directement à la puissance d'attaque de base de l'arme équipée.",
  },
  base_attack_speed: {
    title: "Vitesse d'Attaque de Base",
    patterns: ["Vitesse d'Attaque de Base"],
    desc: "Modificateur local appliqué directement à la vitesse d'attaque de base de l'arme équipée.",
  },

  // 2. Weapons & Attack Categories
  melee_attack: {
    title: 'Attaque de Mêlée',
    patterns: ['Attaques de Mêlée', 'Attaque de Mêlée', 'Dégâts de Mêlée', 'de Mêlée', 'Mêlée'],
    desc: 'Attaques exécutées avec un Sabre (incluant Sabre de Jet, Onde Lumineuse, Tornade et Nova Chargée).',
  },
  saber: {
    title: 'Sabre',
    patterns: ['Sabres', 'Sabre'],
    desc: 'Arme de mêlée délivrant des entailles en éventail de Dégâts Physiques.',
  },
  light_wave: {
    title: 'Onde Lumineuse',
    patterns: ['Ondes Lumineuses', 'Onde Lumineuse'],
    desc: "Onde énergétique projetée par une entaille de Sabre infligeant 50% de Dégâts en moins.",
  },
  melee_arc: {
    title: "Angle d'Attaque de Mêlée",
    patterns: ['Angle de Balayage de Mêlée', "Angle d'Attaque de Mêlée", 'Angle de Mêlée'],
    desc: "L'angle de balayage couvert par un coup de Sabre.",
  },
  gun: {
    title: 'Arme Automatique',
    patterns: ['Armes Automatiques', 'Arme Automatique'],
    desc: "Armes secondaires automatiques équipées dans l'emplacement Arme 2 : Fusil, Missile et Impulsion.",
  },
  heat_weapon: {
    title: 'Arme Thermique',
    patterns: ['Armes Thermiques', 'Arme Thermique'],
    desc: "Armes drainant l'Énergie en maintenant Attaque pour projeter une Zone Thermique. Inclut le Rayon.",
  },
  rifle: {
    title: 'Fusil',
    patterns: ['Fusils', 'Fusil'],
    desc: 'Arme Automatique tirant rapidement des projectiles en ligne droite de Dégâts Physiques.',
  },
  missile: {
    title: 'Missile',
    patterns: ['Missiles', 'Missile'],
    desc: 'Arme Automatique lançant des projectiles autoguidés de Dégâts Explosifs.',
  },
  pulse: {
    title: 'Impulsion',
    patterns: ['Impulsions', 'Impulsion'],
    desc: 'Arme Automatique émettant une onde de choc Électromagnétique (EM) autour de votre mécha.',
  },
  bullet: {
    title: 'Balle / Projectile',
    patterns: ['Projectiles', 'Projectile', 'Balles', 'Balle'],
    desc: 'Munitions tirées par les Fusils ou les Missiles.',
  },
  magazine_size: {
    title: 'Taille du Chargeur',
    patterns: ['Taille Maximale du Chargeur', 'Taille du Chargeur', 'Chargeur Maximal'],
    desc: 'Nombre maximal de munitions pouvant être chargées dans une Arme Automatique.',
  },
  base_radius: {
    title: 'Rayon de Base',
    patterns: ['Rayon de Base'],
    desc: "Taille de référence d'un effet de zone, modulée par les modificateurs de Zone d'Effet.",
  },
  hit_damage: {
    title: 'Frappe / Dégâts de Frappe',
    patterns: ['Dégâts de Frappe', 'Frappes', 'Frappe'],
    desc: "Dégâts directs et instantanés infligés au moment d'un impact ou d'une entaille.",
  },
  dot_damage: {
    title: 'Dégâts sur la Durée (DoT)',
    patterns: ['Dégâts sur la Durée', 'Dégâts continus', 'DoT'],
    desc: 'Dégâts continus infligés dans le temps, comme ceux d\'une Zone Thermique. Ne compte pas comme une Frappe.',
  },
  self_damage: {
    title: 'Auto-Dégâts',
    patterns: ['Dégâts auto-infligés', 'Auto-Dégâts'],
    desc: 'Dégâts que vous vous infligez par vos propres effets de compétence. Traités comme une Frappe Physique.',
  },
  heat_area: {
    title: 'Zone Thermique',
    patterns: ['Zones Thermiques', 'Zone Thermique'],
    desc: "Zone infligeant des Dégâts Thermiques continus par seconde aux ennemis à l'intérieur. En cas de superposition, seul le DPS le plus élevé s'applique.",
  },
  heat_accel: {
    title: 'Accélération des Dégâts Thermiques',
    patterns: ['Accélération des Dégâts Thermiques', 'Accélération Thermique', 'Accélération'],
    desc: "Permet aux Dégâts Thermiques d'infliger tous leurs dégâts sur une durée plus courte (DPS accru).",
  },

  // 3. Damage Types
  physical_damage: {
    title: 'Dégâts Physiques',
    patterns: ['Dégâts Physiques'],
    desc: 'Type de dégâts standard des Sabres et Fusils. Les Frappes ont 5% de chances de base d\'accumuler du Trauma.',
  },
  explosive_damage: {
    title: 'Dégâts Explosifs',
    patterns: ['Dégâts Explosifs'],
    desc: 'Type de dégâts des Missiles et explosions. Les Frappes ont 5% de chances de base d\'accumuler de la Réplique.',
  },
  em_damage: {
    title: 'Dégâts Électromagnétiques (EM)',
    patterns: ['Dégâts Électromagnétiques', 'Dégâts EM'],
    desc: 'Type de dégâts des Impulsions. Les Frappes ont 5% de chances de base d\'accumuler Magnétisé.',
  },
  thermal_damage: {
    title: 'Dégâts Thermiques',
    patterns: ['Dégâts Thermiques'],
    desc: 'Type de dégâts des Rayons et Zones Thermiques. Infligés continuellement par seconde en tant que Dégâts sur la Durée.',
  },

  // 4. Ailments, Debuffs & Defense Piercing
  ailment_threshold: {
    title: "Seuil d'Altération",
    patterns: ["Seuil d'Altération des Ennemis", "Seuil d'Altération"],
    desc: "Quantité d'accumulation requise pour déclencher une Altération. Valeur de base : 20% de la Vie Maximale de la cible.",
  },
  ailment_buildup: {
    title: "Efficacité d'Accumulation d'Altération",
    patterns: ["Efficacité d'Accumulation d'Altération", "Efficacité d'Accumulation"],
    desc: "Multiplicateur régissant l'efficacité avec laquelle les dégâts infligés se convertissent en accumulation d'Altération.",
  },
  ailment_avoid: {
    title: "Évitement d'Altération",
    patterns: ["Chances d'éviter les Altérations", "Évitement d'Altération"],
    desc: "Statistique défensive offrant une chance d'annuler l'accumulation d'Altération provenant des ennemis.",
  },
  ailment: {
    title: 'Altération',
    patterns: ["Accumulation d'Altération", 'Altérations', 'Altération'],
    desc: "Effets d'état déclenchés en remplissant le Seuil d'Altération d'une cible avec les dégâts correspondants : Trauma, Magnétisé et Réplique.",
  },
  trauma: {
    title: 'Trauma',
    patterns: ['Traumatisés', 'Traumatisée', 'Traumatisé', 'Trauma'],
    desc: 'Accumulé par les Dégâts Physiques. Fait subir à la cible 50% davantage de Dégâts à la Vie pendant 4 secondes.',
  },
  magnet: {
    title: 'Magnétisé',
    patterns: ['Magnétisation', 'Magnétisés', 'Magnétisée', 'Magnétisé'],
    desc: 'Accumulé par les Dégâts EM. Fait subir à la cible 50% davantage de Dégâts de Posture pendant 4 secondes.',
  },
  aftershock: {
    title: 'Réplique',
    patterns: ['Répliques', 'Réplique'],
    desc: 'Accumulée par les Dégâts Explosifs. Déclenche une explosion spéciale infligeant 5% de la Vie Maximale de la cible à celle-ci et aux ennemis proches.',
  },
  meltdown: {
    title: 'Fusion Thermique',
    patterns: ['Fusion Thermique'],
    desc: 'Affaiblissement de 4 secondes appliqué en infligeant des Dégâts Thermiques qui fait subir davantage de dégâts à la cible.',
  },
  corrosion: {
    title: 'Corrosion',
    patterns: ['Corrosion', 'Corrodés', 'Corrodé'],
    desc: 'Affaiblissement de 4 secondes appliqué à la Frappe qui réduit de façon divisive la Réduction des Dégâts positive de la cible.',
  },
  dr_penetration: {
    title: 'Pénétration de la Réduction des Dégâts',
    patterns: ['Pénétration de la Réduction des Dégâts', 'Pénétration'],
    desc: 'Soustrait directement son pourcentage à la Réduction des Dégâts de la cible lors du calcul des dégâts (peut devenir négatif).',
  },
  fissure: {
    title: 'Fissure',
    patterns: ['Fissures', 'Fissure'],
    desc: 'Appliquée à la Frappe pendant 3s (max 20 cumuls, durées individuelles). Chaque cumul fait subir à la cible 2% davantage de Dégâts de Posture.',
  },

  // 5. Combat Actions, Defense & Critical Strikes
  posture: {
    title: 'Posture / Dégâts de Posture',
    patterns: ['Dégâts de Posture', 'Jauge de Posture', 'Posture'],
    desc: 'Vide la jauge jaune de stabilité ennemie. La réduire à 0 inflige une Rupture.',
  },
  break: {
    title: 'Rupture / Multiplicateur de Rupture',
    patterns: ['Multiplicateur de Dégâts de Rupture', 'Multiplicateur de Rupture', 'en Rupture', 'Rupture'],
    desc: 'État de chancellement lorsque la Posture atteint 0, amplifiant tous les dégâts subis par votre Multiplicateur de Rupture.',
  },
  parry: {
    title: 'Parade',
    patterns: ['Parades', 'Parade', 'Parer'],
    desc: "Bloquer une attaque durant la brève fenêtre initiale du bouclier. Annule tous les dégâts, renvoie les projectiles et inflige de lourds Dégâts de Posture.",
  },
  guard: {
    title: 'Garde / Taux de Garde',
    patterns: ['Taux de Garde Maximal', 'Taux de Garde', 'en Garde', 'Garde'],
    desc: "Maintenir Clic Droit pour bloquer les attaques frontales, réduisant les dégâts selon votre Taux de Garde (50% de base, plafond 75%) au prix d'Énergie.",
  },
  shield_diameter: {
    title: 'Diamètre du Bouclier',
    patterns: ['Diamètre du Bouclier'],
    desc: 'Modifie le diamètre physique de votre bouclier déployé.',
  },
  shield_arc: {
    title: 'Angle du Bouclier',
    patterns: ['Angle du Bouclier', 'Arc du Bouclier'],
    desc: "L'arc angulaire couvert par votre bouclier déployé.",
  },
  damage_reduction: {
    title: 'Réduction des Dégâts',
    patterns: ['Réduction des Dégâts Maximale', 'Réduction des Dégâts'],
    desc: "Statistique défensive atténuant les dégâts entrants d'un pourcentage (additive, plafond 75% par défaut).",
  },
  dodge_invuln: {
    title: "Invulnérabilité d'Esquive",
    patterns: ["Durée d'Invulnérabilité d'Esquive", "Invulnérabilité d'Esquive", "Durée d'Invulnérabilité"],
    desc: "Brève fenêtre d'invulnérabilité au début d'une Esquive durant laquelle vous traversez toutes les attaques.",
  },
  dodge_cd_eff: {
    title: "Récupération du Temps de Recharge d'Esquive",
    patterns: [
      "Récupération du Temps de Recharge d'Esquive",
      "Récupération de Recharge d'Esquive",
      'Récupération du Temps de Recharge',
    ],
    desc: 'Détermine la vitesse à laquelle votre Esquive redevient disponible.',
  },
  evade_attack: {
    title: 'Esquiver une Attaque Ennemie',
    patterns: ['esquivez une attaque ennemie', 'Esquiver une Attaque Ennemie'],
    desc: "Condition remplie lorsqu'une hitbox d'attaque ennemie vous traverse pendant l'Invulnérabilité d'Esquive sans infliger de dégâts.",
  },
  repair: {
    title: 'Réparation',
    patterns: ['Réparations', 'Réparation'],
    desc: "Action d'urgence de récupération de Vie utilisable jusqu'à 3 fois par mission.",
  },
  life_leech: {
    title: 'Vol de Vie',
    patterns: ['Volés en Vie', 'Volé en Vie', 'Vol de Vie'],
    desc: 'Restaure votre Vie à hauteur d\'un pourcentage des dégâts infligés.',
  },
  auto_regen: {
    title: 'Régénération',
    patterns: ["Régénération d'Énergie", 'Régénération de Vie', 'Régénération', 'Régénérez', 'Régénère'],
    desc: "Restaure continuellement la Vie ou l'Énergie au fil du temps.",
  },
  reload_speed: {
    title: 'Vitesse de Rechargement',
    patterns: ['Vitesse de Rechargement'],
    desc: 'Détermine la rapidité avec laquelle une Arme Automatique achève un rechargement.',
  },
  instant_reload: {
    title: 'Rechargement Instantané',
    patterns: ['compléter le rechargement instantanément', 'recharger instantanément', 'Rechargement Instantané'],
    desc: "Remplit immédiatement le chargeur d'une Arme Automatique sans attendre le rechargement.",
  },
  channeling: {
    title: 'Canalisation',
    patterns: ['Canalisation', 'canalisant', 'canaliser', 'canalisée'],
    desc: "État consistant à maintenir la touche d'Attaque de Mêlée enfoncée pour accumuler de la puissance en continu.",
  },
  nearby: {
    title: 'À Proximité',
    patterns: ['à proximité'],
    desc: 'Dans un rayon de 200px autour de votre mécha.',
  },
  crit_chance: {
    title: 'Chances de Coup Critique',
    patterns: [
      'Chances de Coup Critique de Base',
      'Chances Critiques de Base',
      'Chances de Coup Critique',
      'Chances Critiques',
    ],
    desc: "Modifie la probabilité qu'une Frappe soit un Coup Critique d'après les Chances Critiques de Base de l'arme.",
  },
  crit_mult: {
    title: 'Multiplicateur de Coup Critique',
    patterns: ['Multiplicateur de Coup Critique', 'Multiplicateur Critique'],
    desc: "Multiplicateur de dégâts appliqué lorsqu'un Coup Critique survient (150% de base).",
  },
  critical: {
    title: 'Coup Critique',
    patterns: ['Coups Critiques', 'Coup Critique'],
    desc: 'Une Frappe critique inflige des dégâts amplifiés selon votre Multiplicateur de Coup Critique.',
  },

  // 6. Core Attributes (3 Stats)
  attr_calc: {
    title: 'Calcul',
    patterns: ['Calcul'],
    desc: "Par tranche de 5 : Récupération du Temps de Recharge d'Esquive augmentée de 1%. Par tranche de 10 : Vitesse d'Attaque de toutes les armes augmentée de 1%.",
  },
  attr_drive: {
    title: 'Propulsion',
    patterns: ['Propulsion'],
    desc: "Par tranche de 5 : +5 à l'Énergie Maximale. Par tranche de 10 : Récupération d'Énergie augmentée de 1%.",
  },
  attr_circ: {
    title: 'Circulation',
    patterns: ['Circulation'],
    desc: 'Par tranche de 5 : +5 à la Vie Maximale. Par tranche de 10 : Dégâts de Posture augmentés de 1%.',
  },

  // 7. Charges, Unique Buffs & Summons
  master_charge: {
    title: 'Charge de Maître',
    patterns: ['Charges de Maître', 'Charge de Maître'],
    desc: 'Confère 5% davantage de Dégâts de Posture et 5% davantage de Multiplicateur de Rupture par Charge (max 3). Toutes les Charges sont perdues en subissant des Dégâts de Frappe ennemis.',
  },
  champion_charge: {
    title: 'Charge de Champion',
    patterns: ['Charges de Champion', 'Charge de Champion'],
    desc: "Confère 5% davantage de Vitesse d'Attaque et 5% davantage de Zone d'Effet par Charge (max 3). Toutes les Charges expirent si aucune n'est gagnée pendant 5 secondes.",
  },
  iron_charge: {
    title: 'Charge de Fer',
    patterns: ['Charges de Fer', 'Charge de Fer'],
    desc: 'Confère 5% davantage de Récupération de Vie et +2% de Réduction des Dégâts par Charge (max 3). Toutes les Charges sont perdues si la Vie passe sous 40%.',
  },
  charge: {
    title: 'Charge',
    patterns: ['Charges', 'Charge'],
    caseSensitive: true,
    desc: 'Bonus de combat cumulables conférant des avantages distincts selon leur type.',
  },
  trigger_happy: {
    title: 'Gâchette Folle',
    patterns: ['Gâchette Folle'],
    desc: "Gagne 1 cumul pendant 4s chaque fois qu'une Arme Automatique tire (durées individuelles). Chaque cumul confère 1% davantage de Vitesse d'Attaque d'Arme Automatique et de Vitesse de Rechargement.",
  },
  gale: {
    title: 'Rafale',
    patterns: ['Rafale'],
    desc: "Bonus de 4 secondes obtenu en esquivant une attaque ennemie, conférant 50% davantage de Vitesse de Déplacement, Vitesse d'Attaque et Vitesse de Rechargement.",
  },
  mental_scar: {
    title: 'Cicatrice Mentale',
    patterns: ['Cicatrices Mentales', 'Cicatrice Mentale'],
    desc: 'Gagne 1 cumul à la Frappe ; chaque cumul confère 4% davantage de tous les Dégâts. Tous les cumuls sont perdus si la Vie passe sous 40%.',
  },
  incinerator: {
    title: 'Incinérateur',
    patterns: ['Incinérateur'],
    desc: 'Bonus cumulable qui augmente considérablement à la fois les Dégâts Thermiques et le Coût en Énergie.',
  },
  overload: {
    title: 'Surcharge',
    patterns: ['Surcharge'],
    desc: 'Confère 20% davantage de tous les Dégâts et 20% davantage de Dégâts de Posture.',
  },
  adrenaline: {
    title: 'Adrénaline',
    patterns: ['Adrénaline'],
    desc: 'Confère 15% davantage de tous les Dégâts.',
  },
  avenger: {
    title: 'Vengeur',
    patterns: ['Vengeur'],
    desc: 'Confère 30% davantage de Chances de Coup Critique.',
  },
  mirage: {
    title: 'Mirage',
    patterns: ['Mirages', 'Mirage'],
    desc: 'Clone autonome partageant vos statistiques qui attaque les ennemis proches pour 60% de Dégâts en moins.',
  },
  tornado: {
    title: 'Tornade',
    patterns: ['Tornades', 'Tornade'],
    desc: 'Reste sur place et inflige rapidement des Dégâts de Mêlée à courts intervalles.',
  },
  shadow: {
    title: 'Ombre',
    patterns: ['Ombres', 'Ombre'],
    desc: "Apparition surgissant derrière un ennemi lors d'une Attaque de Mêlée pour frapper simultanément avec vous.",
  },
});
})(window.DanmakuProto = window.DanmakuProto || {});
