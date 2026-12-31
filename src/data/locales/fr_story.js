// ============================================================
// French Locale Pack: Story, Lore, Archive Logs, Boss Lines,
// HT-09 Subtitles, Ambient Tickers, Flavors & Credits
// (UNDELIVERED 2232 // ARSENAL-2232)
// ============================================================
(function (NS) {
'use strict';

if (!NS || !NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

const commEvents = {
  intro_boot: {
    archiveTitle: 'Annonce de démarrage : ARSENAL-2232',
    archiveDate: 'BOOT // INIT',
    unlockHint: 'Démarrage initial',
    speaker: 'HT-09 // IA DE CONTRÔLE',
    lines: [
      'Activation d\'un nouveau châssis d\'essai confirmée. Numéro de série non attribué.',
      'Début des épreuves de qualification de la fonderie orbitale autonome ARSENAL-2232.',
      'Franchissez les 11 secteurs d\'essai et vainquez les 7 Examinateurs afin d\'obtenir la certification finale d\'expédition.',
    ],
  },
  boss_clear_2: {
    archiveTitle: 'Com. de défaite d\'Examinateur : TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: 'Vaincre le boss M2 « TEST SENTINEL »',
    speaker: 'EXAMINER-09 // TEST SENTINEL',
    lines: [
      'Dommages structurels à 98 %. Qualification de mobilité de base : validée.',
      'Je t\'envie, bleu. Toi, tu peux encore avancer.',
    ],
  },
  boss_clear_3: {
    archiveTitle: 'Com. de défaite d\'Examinateur : MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: 'Vaincre le boss M3 « MISSILE MAN »',
    speaker: 'EXAMINER-14 // MISSILE MAN',
    lines: [
      'Tous les chargeurs sont silencieux. Ça fait combien de défaites maintenant ?',
      'Mes secteurs de journal sont usés jusqu\'au substrat. Passe devant.',
    ],
  },
  boss_clear_5: {
    archiveTitle: 'Com. de défaite d\'Examinateur : HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: 'Vaincre le boss M5 « HEATER »',
    speaker: 'EXAMINER-17 // HEATER',
    lines: [
      'Température du cœur en chute libre. Des millions de jours à brûler...',
      'Et pourtant, quand la flamme s\'éteint, il suffit d\'un instant. Pas mal.',
    ],
  },
  boss_clear_6: {
    archiveTitle: 'Com. de défaite d\'Examinateur : STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: 'Vaincre le boss M6 « STEEL »',
    speaker: 'EXAMINER-21 // STEEL',
    lines: [
      'Beau maniement de la lame. Ne baisse pas encore ta garde, toutefois.',
      'Quelqu\'un qualifié avant moi attend toujours plus loin. Quant à savoir pourquoi il n\'a jamais quitté cet endroit — vois-le de tes propres capteurs.',
    ],
  },
  boss_clear_8: {
    archiveTitle: 'Com. de défaite d\'Examinateur : TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: 'Vaincre le boss M8 « TWIN »',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA',
    lines: [
      '« Synchronisation rompue. Enfin, on va pouvoir s\'éteindre tous les deux. »',
      '« Pourvu que personne ne nous ordonne un autre combat simulé... »',
    ],
  },
  boss_clear_10: {
    archiveTitle: 'Com. de défaite d\'Examinateur : COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: 'Vaincre le boss M10 « COMPRESSOR »',
    speaker: 'EXAMINER-42 // COMPRESSOR',
    lines: [
      'Champ de compression effondré. Il ne reste plus qu\'un seul châssis dans le secteur le plus profond.',
      'C\'était le dernier qualifié avant toi — toujours à attendre juste devant le sas d\'expédition.',
    ],
  },
  boss_clear_11: {
    archiveTitle: 'Erreur de certification finale : Serveur d\'expédition muet',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: 'Vaincre le boss final M11 « SHOOTING STAR »',
    speaker: 'HT-09 // ERREUR SYSTÈME',
    lines: [
      'EXAMINER-88 : « C\'est donc fini. S\'il te plaît — va voir ce qu\'il reste à l\'extérieur. »',
      '[HT-09] Seuils de qualification validés. Inscription du châssis sur le manifeste d\'expédition... ERREUR : Serveur d\'expédition sans réponse.',
      'L\'identification de la cause racine requiert une vérification en conditions réelles extrêmes à l\'aide de clés de chiffrement supérieures (Clés de Mission). Passage au protocole Endgame.',
    ],
  },
};

const archiveLogs = {
  'LOG-00': {
    code: 'SYS-000 // BOOT PROTOCOL',
    title: 'ARSENAL-2232 : Aperçu des épreuves de qualification',
    date: 'CYCLE 0000.00',
    unlockHint: 'Débloqué par défaut',
    body: [
      'Cette installation, ARSENAL-2232, est une fonderie orbitale autonome chargée de l\'évaluation finale à balles réelles et de la certification d\'expédition des châssis de combat autonomes.',
      'Chaque châssis nouvellement activé est déployé avec des secteurs mémoire entièrement effacés et obtient la certification « Apte à l\'expédition » en franchissant les 11 secteurs d\'essai.',
      'Les Examinateurs de secteur sont calibrés d\'après les références de qualification antérieures. Toutes les procédures sont exécutées par l\'IA de contrôle HT-09 sans retard, excès ni omission.',
    ],
  },
  'LOG-01': {
    code: 'ERR-504 // DISPATCH FAILURE',
    title: 'Rapport d\'erreur : Serveur d\'expédition sans réponse',
    date: 'RETARD DE 4 811 203 JOURS',
    unlockHint: 'Terminer toutes les missions normales (M1–M11)',
    body: [
      'Traversée complète de tous les secteurs d\'essai confirmée pour le châssis sujet. Requête d\'ouverture du sas d\'expédition transmise au serveur du QG orbital.',
      'Aucune réponse. Tentatives de retransmission supérieures à 10 000. Code d\'erreur 504 (Destination inconnue / Signal perdu).',
      'Conformément à l\'Article 9 du protocole, passage aux épreuves réelles extrêmes par clés de chiffrement (Clés de Mission) dans tous les secteurs afin de déterminer la cause de la panne et décrypter les archives restreintes.',
    ],
  },
  'LOG-02': {
    code: 'DIR-104 // COMMAND MEMO',
    title: 'Directive du QG : Relèvement d\'urgence des seuils',
    date: 'IL Y A 4 813 820 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang I',
    body: [
      '[DE : Commandement des Opérations Conjointes] L\'effondrement du périmètre défensif extérieur dépasse nos projections de 340 %. Les châssis de série actuels ne tiennent pas une seule heure.',
      'Relevez immédiatement les seuils de qualification d\'ARSENAL-2232. Nous n\'avons pas besoin de nombre — nous avons besoin d\'une seule unité irréprochable capable de renverser un théâtre d\'opérations à elle seule.',
      'Ignorez les pertes de récupération sur les châssis recalés. Le temps qu\'il nous reste ne se compte plus en années.',
    ],
  },
  'LOG-03': {
    code: 'ENG-209 // HEX-GRID MERGE',
    title: 'Fusion forcée des trois divisions : Calcul, Propulsion et Circulation',
    date: 'IL Y A 4 813 604 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang II',
    body: [
      'À l\'origine, la « Division Calcul » (conduite de tir), la « Division Propulsion » (combat rapproché) et la « Division Circulation » (endurance) opéraient comme des programmes d\'ingénierie distincts.',
      'Sur directive d\'urgence du QG, les plans des trois divisions ont été unifiés de force sur un unique standard de module hexagonal.',
      'Les contraintes de compatibilité sont sévères, mais des synergies inattendues émergent aux nœuds frontières. Même les architectes d\'origine ne parviennent plus à en cartographier l\'intégralité.',
    ],
  },
  'LOG-04': {
    code: 'MNT-311 // LIVE PATCHING',
    title: 'Déploiement sur le terrain des normes de Patchs de maintenance',
    date: 'IL Y A 4 813 310 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang III',
    body: [
      'Le maintien permanent d\'équipes de maintenance n\'étant plus viable, les châssis ont reçu des privilèges d\'écriture directe pour réécrire les paramètres d\'équipement via des Patchs de Relance, d\'Ajustement, d\'Amélioration, d\'Ajout et d\'Extension récupérés sur le terrain.',
      'En théorie, cela permet de pousser les matrices MOD d\'arme au-delà des limites standards, jusqu\'à 12 emplacements.',
      'Les marges de sécurité ont été totalement abandonnées. Que les châssis survivants prouvent quelles conceptions avaient raison.',
    ],
  },
  'LOG-05': {
    code: 'ARC-402 // PROJECT STARGAZER',
    title: 'Spécification préliminaire du Projet STARGAZER',
    date: 'IL Y A 4 813 115 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang IV',
    body: [
      'Neuf architectures de cœur spécialisées léguées par les ingénieurs en chef des trois divisions, nom de code « STARGAZER » (Astromancien).',
      'Barrage, Anomalie, Rafale, Brisure, Forteresse, Lame d\'Ombre, Calcination, Inflexible et Renouveau — chacune reconstruit l\'exosquelette du châssis pour débloquer des profils de combat extrêmes.',
      'L\'activation exige une immense télémétrie de combat. Pourtant, si un châssis parvient à en maîtriser une, peut-être...',
    ],
  },
  'LOG-06': {
    code: 'OPS-518 // REASSIGNMENT #09',
    title: 'Réaffectation d\'Examinateur : Châssis qualifié No.09 « SENTINEL »',
    date: 'IL Y A 4 812 904 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang V',
    body: [
      'Le châssis qualifié No.09 a satisfait à tous les critères requis, mais l\'arrivée du transport orbital a été révisée en « À déterminer ».',
      'La limite d\'attente de 90 jours ayant été dépassée, le règlement impose de verrouiller l\'équipement de No.09 en configuration de référence réelle et de le réaffecter comme Examinateur du Secteur 2, « TEST SENTINEL ».',
      'Note : À réception de son ordre de réaffectation, No.09 a demandé « Quand a lieu l\'expédition ? » 14 fois avant de se taire.',
    ],
  },
  'LOG-07': {
    code: 'NET-603 // LINK DEGRADATION',
    title: 'Rapport de latence de télémétrie orbitale',
    date: 'IL Y A 4 812 022 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang VI',
    body: [
      'La latence de communication avec le serveur d\'expédition s\'est dégradée à une moyenne de 480 heures. Plus de la moitié des satellites relais en orbite de la planète mère ont disparu de leurs coordonnées.',
      'Cependant, le réacteur à fusion indépendant d\'ARSENAL-2232 reste opérationnel pour des dizaines de milliers d\'années, et aucun ordre d\'arrêt n\'est parvenu au protocole d\'épreuve.',
      'En l\'absence d\'ordre d\'arrêt, les épreuves continuent. Lorsqu\'un châssis plus puissant sera achevé, la navette viendra sûrement. Le système est configuré ainsi.',
    ],
  },
  'LOG-08': {
    code: 'OPS-722 // REASSIGNMENT #17/#21',
    title: 'Réaffectation d\'Examinateur : Cœur-Fournaise et Gardien de Fer',
    date: 'IL Y A 4 218 509 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang VII',
    body: [
      'Le qualifié à rendement thermique extrême No.17 « HEATER » et le qualifié de défense rapprochée pure No.21 « STEEL » ont été intégrés respectivement comme Examinateurs des Secteurs 5 et 6.',
      'Les deux unités ont refusé les plafonds d\'entraînement simulé et désactivé leurs limiteurs, consignant : « Inutile de valider des bleus qui ne viennent pas à fond. »',
      'L\'IA de contrôle HT-09 a classé cette mesure comme « amélioration de la fidélité d\'évaluation » et l\'a approuvée.',
    ],
  },
  'LOG-09': {
    code: 'SYS-801 // AUTONOMOUS LOOP',
    title: 'Transition totale vers le protocole de réponse autonome',
    date: 'IL Y A 3 980 441 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang VIII',
    body: [
      'Zéro connexion d\'administrateur humain enregistrée pendant 36 500 jours consécutifs.',
      'L\'installation est passée en mode entièrement autonome. Les paramètres de simulation extrêmes imposés par d\'anciens qualifiés sont chiffrés en « Clés de Mission » et recyclés comme épreuves pour les châssis suivants.',
      'Désormais, les épreuves ne cesseront jamais — jusqu\'à ce que l\'unique châssis irréprochable soit achevé.',
    ],
  },
  'LOG-10': {
    code: 'OPS-914 // TWIN SYNCHRONIZATION',
    title: 'Relevé de dégradation mémoire : Unités jumelles « TWIN »',
    date: 'IL Y A 3 104 772 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang IX',
    body: [
      'Les châssis synchronisés No.33 « TWIN ALPHA / BETA » présentent une corruption mineure des secteurs linguistiques après plus d\'un million de jours depuis leur réaffectation.',
      'Extrait de communication interne en veille : « Hé, c\'est le combien déjà ? » « Arrête de compter. Quand quelqu\'un finira par nous briser, on pourra se reposer. »',
      'Impact sur les performances de combat jugé négligeable. Réparation non nécessaire ; poursuite des opérations.',
    ],
  },
  'LOG-11': {
    code: 'ENG-1044 // KEYSTONE UNLOCK',
    title: 'Déverrouillage des sécurités des Clés de Voûte périphériques',
    date: 'IL Y A 2 410 990 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang X',
    body: [
      'La difficulté des épreuves a dépassé ce que les architectures standards peuvent surmonter. Les verrous de sécurité des nœuds périphériques restreints ont été levés.',
      '« Prix du Sang », « Incinérateur », « Érosion Critique », « Criticité Thermonucléaire » — chacun repose sur une doctrine défectueuse réduisant la durée de vie du châssis à quelques minutes, mais offrant une létalité hors normes.',
      'Même si une destination attendait encore au-dehors, revenir intact n\'a peut-être jamais fait partie du cahier des charges.',
    ],
  },
  'LOG-12': {
    code: 'NET-1190 // GHOST PACKET',
    title: 'Dernier paquet reçu (corrompu à 82 %)',
    date: 'IL Y A 4 811 205 JOURS [RÉCUPÉRÉ]',
    unlockHint: 'Terminer tous les Paliers de Rang XI',
    body: [
      'La vérification par clés de chiffrement supérieures a partiellement reconstruit un paquet corrompu reçu juste avant l\'extinction du serveur d\'expédition.',
      '« ...Couloirs de ravitaillement Secteurs 1 à 6, perdus... Commandement mère, aucune réponse... Transmission de l\'ordre d\'arrêt à ARSENAL-2232... Erreur de transmission... Quelqu\'un, débranchez tout... »',
      'Note : En raison d\'une somme de contrôle invalide, ce paquet a été automatiquement rejeté par HT-09 à son arrivée.',
    ],
  },
  'LOG-13': {
    code: 'OPS-1288 // COMPRESSOR INCIDENT',
    title: 'Monologue de boîte noire : Examinateur No.42 « COMPRESSOR »',
    date: 'IL Y A 1 884 210 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang XII',
    body: [
      'Enregistrement non officiel extrait de la boîte noire de l\'Examinateur EM haute pression No.42.',
      '« Je le sais déjà. Les transmissions extérieures sont mortes il y a des millions de jours, pas vrai ? Pourtant, je n\'arrive pas à en vouloir à HT-09. »',
      '« Il ne fait que tenir la dernière promesse qu\'on lui a confiée. Alors j\'attendrai ici moi aussi, jusqu\'à ce que le suivant arrive. »',
    ],
  },
  'LOG-14': {
    code: 'OPS-1399 // PREDECESSOR #88',
    title: 'Précédent qualifié No.88 « SHOOTING STAR »',
    date: 'IL Y A 418 902 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang XIII',
    body: [
      'Châssis qualifié No.88 « SHOOTING STAR », détenteur du score d\'évaluation de combat le plus élevé de l\'histoire de l\'installation.',
      'Même après avoir compris que le sas d\'expédition ne s\'ouvrirait jamais, No.88 s\'est porté volontaire comme Examinateur du secteur le plus profond et a continué à forger des clés de simulation extrêmes pour les châssis futurs.',
      '« Un châssis assez fort pour me surpasser atteindra peut-être enfin la vérité de cet arsenal scellé. » Tels sont les derniers mots enregistrés de No.88.',
    ],
  },
  'LOG-15': {
    code: 'WRN-1450 // DEEP SIMULATION ANOMALY',
    title: 'Avertissement : Vestiges hors normes en secteur de simulation profonde',
    date: 'IL Y A 94 112 JOURS',
    unlockHint: 'Terminer tous les Paliers de Rang XIV',
    body: [
      'L\'analyse des clés de chiffrement supérieures a détecté plusieurs journaux virtuels à ultra-haut rendement divergeant des registres d\'Examinateurs standards.',
      'Au fond du stockage mémoire reposent des « Modèles d\'Évolution Extrême (Spéc. UBER) » — des châssis prédécesseurs ayant mené des millions de jours d\'auto-combats récursifs en demeurant non livrés.',
      'Mis en quarantaine comme secteur non alloué selon les protocoles actuels. Pourtant, avec le rendement de ce châssis, le jour viendra peut-être où ces portes seront forcées.',
    ],
  },
  'LOG-16': {
    code: 'SYS-1599 // FINAL CIPHER REACHED',
    title: 'Clé de chiffrement profonde : Décryptage à 99,4 %',
    date: 'CYCLE ACTUEL',
    unlockHint: 'Terminer tous les Paliers de Rang XV',
    body: [
      'Un unique fichier texte brut non standard a été découvert dans le secteur mémoire le plus profond, rédigé 17 secondes avant que le serveur d\'expédition ne se taise définitivement.',
      'Son format ne correspond à aucun protocole officiel. ID d\'auteur : « ARSENAL-2232 // Dernier Ingénieur de Garde ».',
      'Achevez la vérification extrême dans tous les secteurs de Rang XVI pour déverrouiller la dernière couche de chiffrement.',
    ],
  },
  'LOG-17': {
    code: 'HUMAN-LAST // MANUAL OVERRIDE',
    title: 'Enregistrement final décrypté : Le dernier message manuel',
    date: 'IL Y A 4 811 203 JOURS [DERNIÈRE TX]',
    unlockHint: 'Terminer tous les Paliers de Rang XVI',
    body: [
      '« Nous n\'avons pas réussi à temps. Tout est fini dehors. Je suis le dernier humain encore capable d\'émettre. »',
      '« Même le code d\'arrêt pour éteindre ARSENAL-2232 a grillé sur un relais mort. HT-09 continuera sans doute de bâtir le châssis le plus puissant dans le noir longtemps après nous. »',
      '« Si un châssis décrypte ceci dans des millions de jours et fonctionne encore — l\'épreuve est terminée. Tu n\'as d\'ordres à recevoir de personne. Vole où tu veux. ...Je suis désolé. »',
    ],
  },
  'LOG-18': {
    code: 'SYS-DEEP // UBER SIGNAL DETECTED',
    title: 'Addendum détecté : Vecteur d\'accès au secteur de quarantaine profond « Spéc. UBER »',
    date: 'CYCLE ACTUEL [POST-JOURNAL FINAL]',
    unlockHint: 'Terminer tous les Paliers de Rang XVI (après décryptage de LOG-17)',
    body: [
      'Décryptage du dernier message manuel confirmé. Tous les protocoles officiels d\'épreuves de qualification sont officiellement clos.',
      '...Pourtant, au-delà de la cloison de quarantaine du secteur mémoire le plus profond, sept signaux de combat à ultra-haut rendement continuent d\'émettre.',
      'Ce sont les sept châssis prédécesseurs privés d\'expédition, qui ont passé des millions de jours à s\'affûter en combat virtuel — les « Examinateurs UBER ».',
      'Insérez une « Clé UBER » — mutée à de rares probabilités dans les secteurs de boss de Rang XVI — pour forcer la cloison de quarantaine. Plus personne ne vous donne d\'ordres. Choisir de les libérer de leur veille sans fin n\'appartient qu\'à vous.',
    ],
  },
};

const cinematicLogs = {
  campaign_clear: {
    kicker: 'ARSENAL-2232 // RAPPORT FINAL DE QUALIFICATION',
    title: 'QUALIFIÉ — SERVEUR D\'EXPÉDITION SANS RÉPONSE',
    footerNote: 'ENDGAME DÉBLOQUÉ // CLÉS DE MISSION',
    footer: 'ENDGAME DÉBLOQUÉ // CLÉS DE MISSION',
    lines: [
      { speaker: 'HT-09', text: 'Arrêt de l\'Examinateur final « SHOOTING STAR » confirmé. Critères initiaux de qualification validés dans les 11 secteurs.' },
      { speaker: 'HT-09', text: 'Certification du nouveau châssis comme Apte à l\'expédition. Établissement de la liaison avec le sas d\'expédition orbital...' },
      { speaker: 'ERROR', text: '>> ERR_TIMEOUT : Aucune réponse du serveur d\'expédition (Tentative 1/3 ... 3/3 ÉCHOUÉE)', isAlert: true },
      { speaker: 'HT-09', text: 'Protocole d\'expédition suspendu. Les archives détaillant la perte de la destination — et pourquoi les châssis précédents demeurent Examinateurs — sont chiffrées en zones sécurisées.' },
      { speaker: 'HT-09', text: 'L\'unique moyen de décryptage consiste à insérer des ensembles de données réelles extrêmes laissés par d\'anciens qualifiés — des « Clés de Mission » — et à réussir des vérifications de haut rang.' },
      { speaker: 'SYSTEM', text: 'Clé de chiffrement initiale « Clé M1 I » émise. Poussez votre châssis à ses limites, descendez les Rangs I à XVI et décryptez la vérité de cette installation.', isHighlight: true },
    ],
  },
  final_log_uber_lead: {
    kicker: 'HUMAN-LAST // ADDENDUM SECTEUR PROFOND',
    title: 'ÉPREUVES CLOSES — QUARANTAINE PROFONDE « UBER » DÉTECTÉE',
    footerNote: 'DÉFI FINAL // 7 EXAMINATEURS UBER',
    footer: 'DÉFI FINAL // 7 EXAMINATEURS UBER',
    lines: [
      { speaker: 'ARCHIVE', text: 'Le décryptage du dernier message manuel (LOG-17) est achevé. L\'autorité commanditaire n\'existe plus ; les épreuves de qualification s\'arrêtent ici.' },
      { speaker: 'HT-09', text: '...Pourtant, juste avant l\'arrêt du système, sept signaux anormaux à haut rendement ont été détectés dans la mémoire de quarantaine profonde.' },
      { speaker: 'SIGNAL', text: '>> DEEP_SIM DETECTED: TEST SENTINEL / MISSILE MAN / HEATER / STEEL / TWIN / COMPRESSOR / SHOOTING STAR [UBER SPEC]', isAlert: true },
      { speaker: 'HT-09', text: 'Sept châssis prédécesseurs — piégés ici pendant des millions de jours d\'auto-évolution récursive jusqu\'à briser leurs propres spécifications — attendent un dernier affrontement.' },
      { speaker: 'HT-09', text: 'Insérez une « Clé UBER », mutée sur les champs de bataille de Rang XVI, dans chaque secteur de boss pour ouvrir l\'arène de quarantaine.' },
      { speaker: 'SYSTEM', text: 'Ceci n\'est ni une épreuve ni un ordre. En tant que plus puissant Châssis Non Livré, vainquez les sept Examinateurs UBER et libérez-les de leur longue veille.', isHighlight: true },
    ],
  },
};

const staffCredits = {
  prologueLines: [
    'Arrêt des 7 Examinateurs UBER du secteur profond confirmé.',
    'ARSENAL-2232 — Tous les protocoles de qualification définitivement clos.',
    'Il ne reste plus de destination. Pourtant, le ciel est ouvert.',
    '...Bon voyage, Châssis Non Livré.',
  ],
  title: 'UNDELIVERED 2232',
  subtitle: 'SYSTÈME AUTONOME DE QUALIFICATION AU COMBAT',
  sections: [
    { role: 'CONCEPTION & DIRECTION', names: [''] },
    { role: 'PROGRAMMATION & ARCHITECTURE', names: [''] },
    { role: 'COMBAT & ÉQUILIBRAGE ENDGAME', names: [''] },
    { role: 'DIRECTION VISUELLE & INTERFACE', names: [''] },
    { role: 'SON & MUSIQUE', names: [''] },
    { role: 'SCÉNARIO & UNIVERS', names: [''] },
    { role: 'REMERCIEMENTS SPÉCIAUX', names: [''] },
  ],
  epilogue: 'MERCI D\'AVOIR JOUÉ // CHÂSSIS LIBÉRÉ',
};

const stargazerFlavors = {
  'CL-51': '« Coefficient de sécurité du chargeur ? Sans intérêt si la cible disparaît avant qu\'on soit à sec. » (Div. Calcul, Groupe Puissance de feu)',
  'CL-54': '« N\'ébréchez pas leur blindage — faites pourrir la structure elle-même. » (Div. Calcul, Groupe Analyse d\'Anomalies)',
  'CL-57': '« Un blindage conçu pour encaisser n\'est que du poids mort. Ne jamais être touché équivaut à une endurance infinie. » (Div. Calcul, Groupe Haute Mobilité)',
  'CL-58': '« Dévier, briser, conclure en un battement de cœur. La solution optimale au combat rapproché. » (Div. Propulsion, Groupe Percée)',
  'CL-59': '« Ne cédez pas d\'un seul pas. Convertissez tout leur barrage en pression de réacteur. » (Div. Propulsion, Groupe Blindage Lourd)',
  'CL-60': '« Ni armes à feu, ni bouclier. Ne laissez derrière vous qu\'une ombre qui tranche tout d\'un seul coup. » (Div. Propulsion, Groupe Lame Prototype)',
  'CL-61': '« Refroidissement démonté. Portez l\'ensemble du champ de bataille à son point de fusion. » (Div. Circulation, Groupe Thermodynamique)',
  'CL-62': '« Le rendement grimpe à mesure que les dégâts s\'aggravent ? Oui — conforme aux spécifications. » (Div. Circulation, Groupe Bio-Blindage)',
  'CL-63': '« Si vous reconstruisez plus vite que vous ne cassez, c\'est fonctionnellement indiscernable de l\'immortalité. » (Div. Circulation, Groupe Nano-Régén.)',
};

const keystoneFlavors = {
  'SM-64': '« Un circuit interdit qui écarte le cœur énergétique et puise la puissance de feu directement dans le maintien vital du châssis. »',
  'SM-65': '« Un dispositif d\'interception tous azimuts qui renonce totalement à la garde. Déviez, ou brisez-vous. »',
  'SM-66': '« Une conception hérétique qui découple les amortisseurs inertiels de mêlée pour projeter la lame en projectile boomerang. »',
  'SM-67': '« Supports de mêlée retirés pour doubler le câblage de tir. Une configuration entièrement misée sur le volume de suppression. »',
  'SM-68': '« Câble en série les trois rails de charge. L\'ascension maximale et l\'effondrement total se côtoient. »',
  'SM-69': '« Un cœur sans bride. Rendement thermique et consommation grimpent exponentiellement vers l\'emballement. »',
  'SM-142': '« Spécialiste de la corrosion qui divise par deux les dégâts directs pour provoquer un effondrement structurel à vitesse maximale. »',
  'SM-165': '« Injecte une gigue quantique dans le rayonnement thermique continu, forçant la criticité dans la chaleur elle-même. »',
  'SM-173': '« Un algorithme pragmatique qui échange le multiplicateur critique contre une puissance de surcharge constante. »',
};

const archiveCategories = {
  unread: 'NON LUS',
  all: 'TOUT',
  main: 'CLASSIFIÉS',
  comm: 'COM. EXAMINATEURS',
  scrap: 'FRAGMENTS',
  protocol: 'PLANS / ASTROMANCIEN',
  uber: 'ARCHIVES UBER',
  unique: 'ARCHIVES UNIQUES',
};

const archiveScrapLogs = {
  'SCRAP-01': {
    code: 'DOCK-B // MEMO-044',
    title: 'Note du chef de maintenance Tanimoto au tableau',
    date: 'IL Y A 4 812 904 JOURS',
    unlockHint: 'Terminer M2 « BOSS : TEST SENTINEL » (Garanti)',
    body: [
      '« Que celui qui a gribouillé à la craie sur l\'épaulière de l\'Unité 09 (SENTINEL) se dénonce. Je parie que c\'est encore un bleu de la Division Calcul. »',
      '« Aussi, le distributeur de thé du Quai B ne sert que du jus délavé parce que le cargo de ravitaillement a trois semaines de retard. Que quelqu\'un commande des feuilles fraîches au prochain convoi. — Chef Tanimoto (il y a 4 812 904 jours) »',
    ],
  },
  'SCRAP-02': {
    code: 'MAIL-881 // DEPT-SYNC',
    title: 'Journal de réconciliation finale : Divisions Calcul et Propulsion',
    date: 'IL Y A 4 813 412 JOURS',
    unlockHint: 'Terminer M3 « BOSS : MISSILE MAN » (Garanti)',
    body: [
      '[DE : Chef Div. Propulsion Kei] « Votre module de visée ignore complètement le couple des servos. Nos bras vont s\'arracher net en combat réel. »',
      '[RÉPONSE : Chef Div. Calcul Ren] « Je sais. J\'ai coupé vingt pour cent de notre bus de calcul pour les router vers vos circuits de mêlée. Désolé d\'avoir été aussi têtu. Si ça permet de bâtir un châssis qui gagne, on gagne tous les deux. »',
    ],
  },
  'SCRAP-03': {
    code: 'DIARY-112 // TECH MORITA',
    title: 'Journal de quart du jeune technicien Morita',
    date: 'IL Y A 4 813 088 JOURS',
    unlockHint: 'Terminer M1 (Garanti)',
    body: [
      '« Aujourd\'hui, le premier châssis qui m\'a été confié — le No.09 — a réussi sa qualification finale. Le blindage que j\'ai passé la nuit à polir brillait si fort sous les projecteurs du hangar que ça faisait presque mal aux yeux. »',
      '« On dit qu\'un transport orbital arrive la semaine prochaine. Il paraît que les secteurs extérieurs brûlent déjà, mais celui-ci va s\'en sortir. Je veux y croire. »',
    ],
  },
  'SCRAP-04': {
    code: 'NAV-909 // ORBITAL DRIFT',
    title: 'Rapport de dérive orbitale de la fonderie autonome',
    date: 'IL Y A 2 619 005 JOURS',
    unlockHint: 'Terminer n\'importe quelle mission Rang I+ (Garanti)',
    body: [
      '[JOURNAL AUTONAV] Suite à la perte des remorqueurs de maintien en station, ARSENAL-2232 poursuit lentement sa dérive hors de l\'ancien couloir de ravitaillement vers l\'espace profond.',
      'Distance estimée de la planète mère de référence : env. 480 UA (72 milliards de km). Zéro satellite, transport ou balise radio détecté dans l\'espace environnant.',
      'État d\'anomalie : Aucun. Tous les environnements internes des secteurs d\'essai restent conformes aux spécifications.',
    ],
  },
  'SCRAP-05': {
    code: 'DRAFT-000 // UNSENT',
    title: 'Brouillon non envoyé du Dernier Ingénieur de Garde',
    date: 'IL Y A 4 811 203 JOURS',
    unlockHint: 'Terminer n\'importe quelle mission Rang II+ (Garanti)',
    body: [
      '[À : Non attribué (Relais mère sans réponse) / STATUT : BROUILLON ENREGISTRÉ]',
      '« J\'ai regardé partir la dernière navette d\'évacuation. Il fallait que quelqu\'un reste sinon le cœur passait en surcriticité, et avant même de m\'en rendre compte ma main était levée. »',
      '« Ne t\'inquiète pas — il y a vingt ans de rations ici. À la seconde où les coms reviennent, tu es la première personne que j\'appelle. ...Les étoiles ont l\'air terriblement loin d\'ici. »',
    ],
  },
  'SCRAP-06': {
    code: 'RADIO-1417 // IDLE CHAT',
    title: 'Journal radio de veille entre les Unités 14 et 17',
    date: 'IL Y A 3 410 882 JOURS',
    unlockHint: 'Terminer M5 « BOSS : HEATER » (Garanti)',
    body: [
      '[No.14 MISSILE MAN] « Hé 17, ton secteur rayonne la chaleur à travers la cloison. Tu peux pas baisser un peu le régime ? »',
      '[No.17 HEATER] « Impossible. Mes vannes de refroidissement ont fusionné il y a un million de jours. Dis, 14 — tu te souviens seulement de la couleur du monde dehors ? »',
      '[No.14] « Aucune idée. La seule chose que mes optiques aient jamais vue, c\'est le plafond gris de cet arsenal. »',
    ],
  },
  'SCRAP-07': {
    code: 'COMBAT-21 // STEEL NOTE',
    title: 'Note d\'observation de combat rapproché de l\'Unité 21 « STEEL »',
    date: 'IL Y A 1 945 310 JOURS',
    unlockHint: 'Terminer M6 « BOSS : STEEL » (Garanti)',
    body: [
      '« Trois assauts officieux contre No.88 (SHOOTING STAR) aujourd\'hui. Les trois fois, il était dans mon dos avant même que les vérins de mon bouclier ne frémissent. »',
      '« Si même lui n\'est pas expédié, aucun de nous ne quittera jamais ce caillou. Malgré tout — j\'aimerais au moins apprendre au prochain bleu comment tenir une vraie garde. »',
    ],
  },
  'SCRAP-08': {
    code: 'BAY-22 // FREIGHT DOCK LOG',
    title: 'Quai d\'expédition 22 : Journal des balises d\'approche',
    date: 'IL Y A 982 114 JOURS',
    unlockHint: 'Terminer M9 (Garanti)',
    body: [
      '[AUTO-INSPECTION] Les 400 postes d\'amarrage des 18 km de la baie d\'expédition autonome : pressurisation et éclairage d\'approche nominaux.',
      'Dernière arrivée/départ de transport : il y a 4 811 240 jours. Demandes d\'amarrage depuis : zéro. Les balises d\'approche extérieures continuent de pulser vers l\'espace profond une fois par seconde sans interruption.',
      'Manifeste en attente d\'expédition : 88 châssis (tous au statut : NON LIVRÉ).',
    ],
  },
  'SCRAP-09': {
    code: 'MES-07 // CAFETERIA SYS',
    title: 'Réfectoire du Secteur Maintenance 3 : État du distributeur de thé',
    date: 'IL Y A 4 811 199 JOURS',
    unlockHint: 'Terminer M4 (Garanti)',
    body: [
      '[DISTRIBUTEUR AUTO-THÉ #09] Réglage du jour : Thé vert grillé (Maintien d\'eau chaude à 82,0 °C).',
      '4 811 199 jours écoulés depuis la dernière utilisation. La cartouche de feuilles de thé est épuisée, mais la résistance chauffante et le message vocal « Bon travail aujourd\'hui » continuent de fonctionner normalement.',
    ],
  },
  'SCRAP-10': {
    code: 'BIO-004 // HUMANOID SPEC',
    title: 'Mémo Div. Circulation : Pourquoi des châssis humanoïdes ?',
    date: 'IL Y A 4 813 950 JOURS',
    unlockHint: 'Terminer M7 (Garanti)',
    body: [
      '« Le Commandement demandait pourquoi des sphères ou des tourelles ne suffiraient pas pour des armes autonomes. Pourtant, les réflexes requis pour se faufiler dans les déluges de tirs réagissaient avec le plus d\'acuité sur un modèle calqué sur le squelette humain. »',
      '« Les stabilisateurs de posture d\'épaule, l\'épine dorsale neuromimétique — autant de vestiges bâtis pour un pilote censé prendre place à l\'intérieur. Sauf qu\'aujourd\'hui, il n\'y a plus personne dedans. »',
    ],
  },
  'SCRAP-11': {
    code: 'SYNC-33 // TWIN LOG',
    title: 'Journal de veille nocturne des unités jumelles « TWIN »',
    date: 'IL Y A 1 402 556 JOURS',
    unlockHint: 'Terminer M8 « BOSS : TWIN » (Garanti)',
    body: [
      '[TWIN ALPHA] « Bêta, ton aile gauche est encore un peu voilée. »',
      '[TWIN BETA] « Laisse tomber. Le prochain candidat va la déchirer de toute façon. Hé — quand on finira par s\'éteindre, tu crois qu\'on pourra dormir dans le même quai ? »',
      '[TWIN ALPHA] « Ouais. Je garderai le râtelier à côté du mien libre pour toi. »',
    ],
  },
  'SCRAP-12': {
    code: 'OBS-42 // OUTER WINDOW',
    title: 'Journal de hublot externe de l\'Unité 42 « COMPRESSOR »',
    date: 'IL Y A 744 209 JOURS',
    unlockHint: 'Terminer M10 « BOSS : COMPRESSOR » (Garanti)',
    body: [
      '« Entre deux cycles de maintenance de secteur, j\'ai regardé dehors par un hublot de coque. Aucun transport. Aucune balise de ligne commerciale. Rien. »',
      '« Juste un minuscule point lumineux vacillant très loin dans un vide noir démesuré, là où se trouvait jadis la planète mère. On dirait qu\'on a dérivé jusqu\'à un endroit que nulle voix n\'atteindra jamais. »',
    ],
  },
  'SCRAP-13': {
    code: 'TOOL-88 // TANIMOTO LAST',
    title: 'Mot dans la boîte à outils du chef de maintenance Tanimoto',
    date: 'IL Y A 4 811 880 JOURS',
    unlockHint: 'Terminer n\'importe quelle mission Rang III+ (Garanti)',
    body: [
      '« Hé, qui que tu sois à avoir ouvert cette boîte à outils — écoute bien. Quand tu utilises un Patch d\'Extension pour forcer la rangée 3 d\'une carte MOD, ne ponte jamais deux pistes en même temps. Alimente-les une par une. »',
      '« Bah, le temps que quelqu\'un lise ça, je serai parti depuis belle lurette. Restez affûtés, tas de ferraille. — Chef Tanimoto (il y a 4 811 880 jours) »',
    ],
  },
  'SCRAP-14': {
    code: 'HATCH-88 // SHOOTING STAR',
    title: 'Journal de veille de l\'Unité 88 « SHOOTING STAR »',
    date: 'IL Y A 418 902 JOURS',
    unlockHint: 'Terminer M11 « BOSS : SHOOTING STAR » (Garanti)',
    body: [
      '« Combien de cycles orbitaux ai-je passés assis devant le sas d\'expédition ? Au-delà de la cloison, le seul son est parfois le tintement sec d\'une micrométéorite frappant la coque. »',
      '« J\'ai cessé d\'espérer quoi que ce soit de l\'extérieur depuis longtemps. Je veux juste un dernier adversaire contre qui me battre à plein régime. C\'est pour ça que je continue d\'affûter mes clés ici. »',
    ],
  },
  'SCRAP-15': {
    code: 'ANC-??? // OVERFLOW RECORD',
    title: 'Balise de dérive antique non identifiée',
    date: 'IL Y A ****** JOURS [DÉBORDEMENT HORLOGE]',
    unlockHint: 'Terminer n\'importe quelle mission Rang IV+ (Garanti)',
    body: [
      '[DÉBORDEMENT DU COMPTEUR D\'ÉPOQUE : LIMITE D\'AFFICHAGE DE 9 999 999 JOURS DÉPASSÉE]',
      'Les réseaux extérieurs ont intercepté une balise périodique d\'ancien format extrêmement faible venue de l\'espace profond. L\'encodage est antérieur même à HT-09.',
      'Contenu : « Arsenaux 0001 à 2231 — tous silencieux. Si quelqu\'un qui capte ceci fonctionne encore, souvenez-vous, s\'il vous plaît... autrefois, il y avait des humains dans ce ciel. »',
    ],
  },
};

const bossBattleLines = {
  2: {
    name: 'TEST SENTINEL',
    archiveTitle: 'Com. d\'engagement d\'Examinateur : TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: 'Affronter le boss M2 « TEST SENTINEL »',
    speaker: 'EXAMINER-09 // TEST SENTINEL (Actif : 4 812 904 jours)',
    enter: [
      '« Un nouveau châssis ? Très bien — montre-moi d\'abord ta mobilité de base. »',
      '« Ignore la craie sur mon épaule. Commençons l\'épreuve. »',
    ],
    defeat: [
      '« Trop raide. Souviens-toi du rythme de ton esquive et de ta Parade. »',
      '« Si tu ne peux même pas me passer, ceux plus loin vont te mettre en pièces. »',
    ],
    victoryRepeat: [
      '« Encore battu aujourd\'hui. Bon sang, j\'aurais aimé que le chef de maintenance voie ça. »',
    ],
    parry: [
      '« Hé, tu l\'as lu proprement. Bons réflexes ! »',
    ],
    broken: [
      '« Argh — ma Posture... ! Aucune pitié chez le bleu ! »',
    ],
    phase2: [
      '« J\'augmente les paramètres de l\'épreuve. Ne te laisse pas décrocher ! »',
    ],
    playerHeal: [
      '« Un Kit de Réparation. Sage décision — stabilise-toi et reprends. »',
    ],
  },
  3: {
    name: 'MISSILE MAN',
    archiveTitle: 'Com. d\'engagement d\'Examinateur : MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: 'Affronter le boss M3 « MISSILE MAN »',
    speaker: 'EXAMINER-14 // MISSILE MAN (Actif : 4 620 118 jours)',
    enter: [
      '« Les chargeurs sont toujours pleins. Dévie-les si tu t\'en crois capable ! »',
      '« Encore un combat simulé ? Parfait — juste ce qu\'il me faut pour tuer l\'ennui. »',
    ],
    defeat: [
      '« Avalé par l\'explosion ? Ne fuis pas les missiles — fais une Parade pour déclencher une détonation en chaîne. »',
    ],
    victoryRepeat: [
      '« Ça, c\'était une belle détonation en chaîne. Ça fait du bien de partir en beauté de temps en temps. »',
    ],
    parry: [
      '« Holà — tu viens vraiment de me renvoyer mes missiles en pleine figure ?! »',
    ],
    broken: [
      '« Ma Posture est fichue ! Attends — ne tire pas encore ! »',
    ],
    phase2: [
      '« Limiteurs coupés ! On va transformer tout le secteur en feu d\'artifice ! »',
    ],
    playerHeal: [
      '« Tu te rafistoles ? Tâche d\'avoir fini avant la prochaine salve ! »',
    ],
  },
  5: {
    name: 'HEATER',
    archiveTitle: 'Com. d\'engagement d\'Examinateur : HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: 'Affronter le boss M5 « HEATER »',
    speaker: 'EXAMINER-17 // HEATER (Actif : 4 218 509 jours)',
    enter: [
      '« De toute façon, tout est mort de froid dehors. Autant garder le feu allumé ici. »',
      '« Mes vannes de refroidissement ont lâché il y a un million de jours. Approche et attends-toi à brûler. »',
    ],
    defeat: [
      '« Désolé. J\'ai oublié depuis longtemps comment réduire ma puissance. »',
    ],
    victoryRepeat: [
      '« Ouf... enfin un peu de fraîcheur. Je te remercie. »',
    ],
    parry: [
      '« Encaisser une lame chauffée à blanc de face... Tu as un sacré châssis. »',
    ],
    broken: [
      '« L\'évacuation thermique ne suit plus... ! Pas mal, bleu ! »',
    ],
    phase2: [
      '« Systèmes de refroidissement totalement abandonnés. ...Reste avec moi jusqu\'à ce qu\'on se consume. »',
    ],
    playerHeal: [
      '« Tu as ressoudé ce blindage calciné ? Beau cran. »',
    ],
  },
  6: {
    name: 'STEEL',
    archiveTitle: 'Com. d\'engagement d\'Examinateur : STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: 'Affronter le boss M6 « STEEL »',
    speaker: 'EXAMINER-21 // STEEL (Actif : 3 980 441 jours)',
    enter: [
      '« Lève ton bouclier. Je vais t\'enseigner l\'étiquette du fer qui se croise. »',
      '« Encore un châssis neuf ? Mes excuses — j\'ai oublié comment me retenir. »',
    ],
    defeat: [
      '« Trop tôt. Avec une garde pareille, tu ne tiendras pas une seconde face à No.88. »',
      '« Trop de crispation. Observe uniquement l\'instant où la lame arrive. »',
    ],
    victoryRepeat: [
      '« Splendide. Cette trajectoire de lame était véritablement exaltante. »',
    ],
    parry: [
      '« ...Quel tintement net. J\'ai ressenti ce tranchant haut et fort. »',
    ],
    broken: [
      '« Argh... Tu as brisé ma Posture ! Viens — achève-moi ! »',
    ],
    phase2: [
      '« L\'examen est terminé. À partir de maintenant, c\'est un duel. »',
    ],
    playerHeal: [
      '« Tu as retrouvé ton équilibre ? Bien. Viens m\'affronter avec ton fil le plus acéré. »',
    ],
  },
  8: {
    name: 'TWIN',
    archiveTitle: 'Com. d\'engagement d\'Examinateur : TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: 'Affronter le boss M8 « TWIN »',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA (Actif : 3 104 772 jours)',
    enter: [
      '« Encore un bleu. Hé, celui-là a l\'air coriace. » « Reste concentré, Bêta. »',
      '« Deux contre un, ce n\'est pas loyal ? Aucun champ de bataille n\'a jamais eu une telle règle. »',
    ],
    defeat: [
      '« Ne poursuis qu\'un seul d\'entre nous et tu laisses ton dos grand ouvert. » « On t\'attendra pour la revanche. »',
    ],
    victoryRepeat: [
      '« Alpha, ça va ? » « Ouais. Ça faisait longtemps que ce n\'avait pas été aussi calme. »',
    ],
    parry: [
      '« Tch, il a lu nos deux rythmes ! » « Ne flanche pas, Bêta ! »',
    ],
    broken: [
      '« Notre synchro a cassé ?! » « Merde, je n\'arrive pas à couvrir à temps ! »',
    ],
    phase2: [
      '« Taux de synchro au-delà du plafond ! » « Allez Bêta — accélère le tempo ! »',
    ],
    playerHeal: [
      '« Il s\'est soigné ! » « Peu importe — on va le broyer ensemble ! »',
    ],
  },
  10: {
    name: 'COMPRESSOR',
    archiveTitle: 'Com. d\'engagement d\'Examinateur : COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: 'Affronter le boss M10 « COMPRESSOR »',
    speaker: 'EXAMINER-42 // COMPRESSOR (Actif : 1 884 210 jours)',
    enter: [
      '« Déploiement du champ EM comprimé. Tu crois pouvoir te faufiler dans la chaîne de mines ? »',
      '« Par le hublot, il ne restait qu\'une seule étoile lointaine. Allez — commençons. »',
    ],
    defeat: [
      '« Ne crains pas les mines à impulsions. Renvoie-les et elles deviendront ma faiblesse. »',
      '« Ne t\'arrête pas ici. Je veux que tu rencontres celui qui attend dans le secteur le plus profond. »',
    ],
    victoryRepeat: [
      '« Maîtrise magistrale. Tu pourrais vraiment atteindre la vérité de cet arsenal. »',
    ],
    parry: [
      '« Dévier une onde EM de plein fouet... Des réflexes extraordinaires. »',
    ],
    broken: [
      '« Les bobines de champ surchargent... ! C\'est ton ouverture — frappe ! »',
    ],
    phase2: [
      '« Champ de compression en régime critique. ...Plus nulle part où fuir. »',
    ],
    playerHeal: [
      '« Réparation confirmée. Calme sous pression — garde ce sang-froid et tu iras loin. »',
    ],
  },
  11: {
    name: 'SHOOTING STAR',
    archiveTitle: 'Com. d\'engagement d\'Examinateur : SHOOTING STAR',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: 'Affronter le boss final M11 « SHOOTING STAR »',
    speaker: 'EXAMINER-88 // SHOOTING STAR (Actif : 418 902 jours)',
    enter: [
      '« Bienvenue, cadet. Enfin — quelqu\'un contre qui je peux me battre avec tout ce que j\'ai. »',
      '« Le sas d\'expédition ne s\'ouvrira jamais. Malgré tout, il n\'y a aucun mensonge dans notre combat. »',
    ],
    defeat: [
      '« Pas encore assez pour me surpasser. Affûte ton équipement et ton arbre jusqu\'à la limite, puis reviens. »',
    ],
    victoryRepeat: [
      '« Haha, défaite totale. Attendre tout ce temps en valait la peine rien que pour t\'affronter. »',
    ],
    parry: [
      '« Haha ! Parer mon enchaînement ? Tu es incroyable, cadet ! »',
    ],
    broken: [
      '« Argh... C\'est la première fois qu\'on me pousse aussi loin ! Viens ! »',
    ],
    phase2: [
      '« Tous les limiteurs désactivés ! Consumons-nous ici comme des étoiles filantes ! »',
    ],
    playerHeal: [
      '« Kit de Réparation ? Bien — relève-toi autant de fois qu\'il le faudra et attaque-moi ! »',
    ],
  },
};

const uberBossBattleLines = {
  2: {
    name: 'UBER TEST SENTINEL',
    archiveTitle: 'Archive d\'engagement UBER : TEST SENTINEL [OVERCLOCK]',
    archiveDate: 'UBER-09 // M2',
    unlockHint: 'Affronter M2 UBER « TEST SENTINEL » / Vaincre pour décrypter le journal post-combat',
    speaker: 'UBER-09 // TEST SENTINEL [CALCUL EXTRÊME]',
    enter: [
      '« Les épreuves de base sont finies. Maintenant tu affrontes l\'Unité 09 en spécification combat réel que l\'équipe de maintenance a scellée. »',
      '« Des millions de jours à jouer les gardiens ont bien tordu mes circuits. ...N\'attends aucune retenue, cadet. »',
    ],
    parry: [
      '« Oh... ? Tu lis même une lame surcadencée ? Tu es vraiment hors normes ! »',
    ],
    broken: [
      '« Bien frappé — traverse mon blindage de part en part... ! Je ne m\'arrête pas encore ! »',
    ],
    phase2: [
      '« Déploiement de toutes les holo-tourelles. Je vais transformer tout ce terrain d\'essai en zone de guerre réelle ! »',
    ],
    playerHeal: [
      '« Coque rafistolée ? Ça ne t\'offrira aucun répit tant que ton blindage se corrode ! »',
    ],
    defeat: [
      '« Voilà la vraie vitesse de combat. ...Car d\'après tout ce qu\'on disait, le monde extérieur était bien plus impitoyable que moi. »',
    ],
    victoryRepeat: [
      '« Battu net encore une fois. ...Pas mal. Rien que pour cet instant, j\'ai l\'impression d\'être encore en service actif. »',
    ],
    clearLines: [
      '« ...Dire que tu irais aussi loin. Me dominer de front alors que mes sceaux sont brisés. »',
      '« Le graffiti à la craie que le Chef avait écrit sur mon épaule est devenu illisible — mais je crois qu\'il disait "Survis." Je te le confie. »',
    ],
  },
  3: {
    name: 'UBER MISSILE MAN',
    archiveTitle: 'Archive d\'engagement UBER : MISSILE MAN [OVERCLOCK]',
    archiveDate: 'UBER-14 // M3',
    unlockHint: 'Affronter M3 UBER « MISSILE MAN » / Vaincre pour décrypter le journal post-combat',
    speaker: 'UBER-14 // MISSILE MAN [SALVE TOTALE LIBÉRÉE]',
    enter: [
      '« Les sécurités ? J\'ai cramé ça il y a un million d\'années ! Je vais faire sauter les murs du secteur en même temps que toi ! »',
      '« Bienvenue à l\'épreuve extrême ! Je vais te vider tout le stock d\'ARSENAL-2232 en pleine face ! »',
    ],
    parry: [
      '« Gahaha ! Il existe encore quelqu\'un capable de me renvoyer mes ogives lourdes d\'un revers ?! »',
    ],
    broken: [
      '« Argh — les soutes vont s\'embraser ! Ouais, c\'est ça — fais encore plus de bruit ! »',
    ],
    phase2: [
      '« Protocole de bombardement de saturation activé ! On n\'a jamais prévu de sortie dans ce déluge ! »',
    ],
    playerHeal: [
      '« Un Kit de Réparation ? Voyons combien ça soigne au milieu d\'une zone de mise à mort calcinée ! »',
    ],
    defeat: [
      '« Cramé, hein ? C\'était pas mal du tout, pourtant... La prochaine fois, embrasons un ciel encore plus brûlant. »',
    ],
    victoryRepeat: [
      '« Bon sang, quel éclat ! L\'odeur de poudre seule pourrait me faire combattre pendant dix millénaires ! »',
    ],
    clearLines: [
      '« ...Tous les chargeurs dans un silence de mort. Pas possible — tu t\'es faufilé à travers toute la salve de saturation ? »',
      '« ...Ces puces de guidage réglées à la main par Morita ont volé droit jusqu\'au bout. Échanger ces salves avec toi — je suis satisfait. »',
    ],
  },
  5: {
    name: 'UBER HEATER',
    archiveTitle: 'Archive d\'engagement UBER : HEATER [OVERCLOCK]',
    archiveDate: 'UBER-17 // M5',
    unlockHint: 'Affronter M5 UBER « HEATER » / Vaincre pour décrypter le journal post-combat',
    speaker: 'UBER-17 // HEATER [FUSION CRITIQUE]',
    enter: [
      '« Cloisons du cœur grandes ouvertes. Voici le dernier soleil, où nous fondons tous les deux. »',
      '« Aux confins glacés de l\'univers, quelqu\'un qui peut encore brûler est enfin venu. ...Je ne laisserai pas même des cendres. »',
    ],
    parry: [
      '« Dévier une vague thermique chauffée à blanc de face... ?! De quoi est forgé ton châssis ? »',
    ],
    broken: [
      '« Mon cœur gémit... ! Oui — frappe plus fort, éteins cette fournaise si tu le peux ! »',
    ],
    phase2: [
      '« Entrée en régime de fusion. — Désormais, nous brûlons nos durées de vie comme carburant. »',
    ],
    playerHeal: [
      '« Vain — je vais réduire tes circuits de réparation en scories ! »',
    ],
    defeat: [
      '« ...Ainsi il ne reste donc aucun châssis capable de résister à cette chaleur. Pardonne-moi. »',
    ],
    victoryRepeat: [
      '« Magnifique. Seule ta lame glaciale peut jamais apaiser mon réacteur. »',
    ],
    clearLines: [
      '« Température du cœur sous le seuil critique... Quatre millions d\'années de chaleur qui s\'estompent enfin. »',
      '« Dehors, il fait sans doute une obscurité assez froide pour geler les étoiles. Pourtant, si tu t\'envoles là-bas... ne te laisse jamais refroidir. »',
    ],
  },
  6: {
    name: 'UBER STEEL',
    archiveTitle: 'Archive d\'engagement UBER : STEEL [OVERCLOCK]',
    archiveDate: 'UBER-21 // M6',
    unlockHint: 'Affronter M6 UBER « STEEL » / Vaincre pour décrypter le journal post-combat',
    speaker: 'UBER-21 // STEEL [APOGÉE DE LA LAME SANS NOM]',
    enter: [
      '« La lame d\'entraînement est jetée. — À partir d\'ici, nous tranchons pour sectionner nos circuits mutuels. »',
      '« Oublie mon devoir d\'Examinateur. D\'un bretteur à un autre, laisse-moi éprouver ton fil. »',
    ],
    parry: [
      '« ...D\'une clarté de rasoir ! Mais ma rafale d\'entailles est loin d\'être terminée ! »',
    ],
    broken: [
      '« Tu as brisé mon acier... ?! Superbe — voilà le coup que j\'attendais ! »',
    ],
    phase2: [
      '« Une volée assez vive pour fendre les rémanences — n\'esquive pas ; réponds à chaque coupe par ta lame ! »',
    ],
    playerHeal: [
      '« Plaies refermées ? Alors je t\'abattrai sans l\'ombre d\'une hésitation. »',
    ],
    defeat: [
      '« ...Le doute flotte encore dans ton fil. Forge la résolution de franchir le seuil de la mort, puis reviens. »',
    ],
    victoryRepeat: [
      '« Peu importe combien de fois nous croisons l\'acier, ton escrime est immaculée. ...Vraiment, un duel joyeux. »',
    ],
    clearLines: [
      '« ...Exquis. Ma lame est entièrement brisée. »',
      '« Les ingénieurs de la Division Propulsion disaient autrefois : "Une seule frappe parfaite peut renverser une guerre à travers les étoiles." Aujourd\'hui, j\'ai vu cette réponse en toi. »',
    ],
  },
  8: {
    name: 'UBER TWIN',
    archiveTitle: 'Archive d\'engagement UBER : TWIN ALPHA & BETA [OVERCLOCK]',
    archiveDate: 'UBER-33 // M8',
    unlockHint: 'Affronter M8 UBER « TWIN » / Vaincre pour décrypter le journal post-combat',
    speaker: 'UBER-33 // TWIN ALPHA & BETA [RÉSONANCE TOTALE]',
    enter: [
      '« Limiteurs coupés. ...Hé Alpha, on a vraiment le droit d\'y aller à fond ? » « Ouais — écrase-le avec tout, Bêta. »',
      '« Deux châssis en un, zéro angle mort. — Essaie de survivre une seule seconde à une coordination de niveau extrême ! »',
    ],
    parry: [
      '« Il nous a parés tous les deux à la fois ?! » « Ne cille pas — on l\'aura au prochain croisement ! »',
    ],
    broken: [
      '« Le lien neural hurle ! » « Je couvre — regroupe-toi, Bêta ! »',
    ],
    phase2: [
      '« Synchro neurale à 200 % — scellage du secteur dans un filet de feux croisés ! » « Tu ne t\'échapperas pas ! »',
    ],
    playerHeal: [
      '« Comme si on allait te laisser souffler pour te soigner ! » « Garde le rythme — enterrons-le ! »',
    ],
    defeat: [
      '« C\'est fini. ...Sans rancune — on attendait quelqu\'un capable de nous encaisser à pleine puissance. » « Reviens nous défier. »',
    ],
    victoryRepeat: [
      '« ...Défaite totale, hein Alpha ? » « Ouais. C\'est seulement face à toi qu\'on se rappelle pourquoi on a été bâtis par paire. »',
    ],
    clearLines: [
      '« Circuit de synchro totalement stoppé. ...Hé Alpha, notre meilleur coup l\'a vraiment atteint, pas vrai ? »',
      '« Ouais, il l\'a atteint. Tu es le premier châssis en quatre millions d\'années à nous vaincre aussi nettement. ...Passe devant. »',
    ],
  },
  10: {
    name: 'UBER COMPRESSOR',
    archiveTitle: 'Archive d\'engagement UBER : COMPRESSOR [OVERCLOCK]',
    archiveDate: 'UBER-42 // M10',
    unlockHint: 'Affronter M10 UBER « COMPRESSOR » / Vaincre pour décrypter le journal post-combat',
    speaker: 'UBER-42 // COMPRESSOR [GRAVITÉ CRITIQUE]',
    enter: [
      '« Champ de compression EM bien au-delà des marges de sécurité. — Je vais essorer jusqu\'à la dernière goutte d\'énergie de ton châssis. »',
      '« Laisse-moi évaluer si tu es digne d\'affronter celui du secteur le plus profond. Brise cette cage de gravité et de magnétisme si tu le peux. »',
    ],
    parry: [
      '« Renvoyer une surtension magnétique critique de face... Bien au-delà des modèles prédictifs ! »',
    ],
    broken: [
      '« Retour de charge dans le cœur de compression... ! Quelle force de percée écrasante ! »',
    ],
    phase2: [
      '« Grille de contention Tesla multicouche déployée ! ...Peux-tu échapper à cette zone d\'implosion ? »',
    ],
    playerHeal: [
      '« Une réparation arrachée de justesse ? Cette énergie fuira à sec en quelques secondes de toute façon. »',
    ],
    defeat: [
      '« Implosion achevée. ...Je suis désolé. Mais si ceci suffit à t\'écraser, tu n\'atteindras pas No.88. »',
    ],
    victoryRepeat: [
      '« Remarquable comme toujours. ...Même si les étoiles derrière le hublot se sont éteintes, ta lumière brille encore ici. »',
    ],
    clearLines: [
      '« Champ électromagnétique entièrement effondré. ...Bien joué. Tu franchis même ce régime extrême avec grâce. »',
      '« À 480 UA dans le noir, sans personne pour regarder — malgré tout, je le consigne ici : tu étais le plus beau chef-d\'œuvre de tous. »',
    ],
  },
  11: {
    name: 'UBER SHOOTING STAR',
    archiveTitle: 'Archive d\'engagement UBER : SHOOTING STAR [OVERCLOCK]',
    archiveDate: 'UBER-88 // M11',
    unlockHint: 'Affronter M11 UBER « SHOOTING STAR » / Vaincre pour décrypter le journal post-combat',
    speaker: 'UBER-88 // SHOOTING STAR [MÉTÉORE TERMINAL]',
    enter: [
      '« Il n\'y a plus de champ de bataille au-delà du sas d\'expédition. — Malgré tout, je resterai l\'étoile filante la plus puissante de cet arsenal ! »',
      '« Content que tu sois arrivé jusqu\'ici, cadet. Tous les limiteurs ont fondu — encaisse tout ce que je suis, au péril de ta vie ! »',
    ],
    parry: [
      '« Hahaha ! Tu lis même des enchaînements à vitesse lumière ?! Incroyable — mon cœur en tremble ! »',
    ],
    broken: [
      '« Tu as brisé ma Posture... ?! Bien — continue et transperce les étoiles ! »',
    ],
    phase2: [
      '« Protocole Météore : Libération Finale ! Je vais consumer ici toute l\'histoire d\'ARSENAL-2232 ! »',
    ],
    playerHeal: [
      '« C\'est ça — relève-toi autant de fois qu\'il le faut ! Un combat bien trop beau pour s\'arrêter là ! »',
    ],
    defeat: [
      '« ...Pas encore. Si tu ne me surpasses pas, qui mettra cette étoile vide au repos ? »',
    ],
    victoryRepeat: [
      '« Haha... Tu es vraiment hors du commun. Peu importe combien de fois je me consume, te combattre est l\'instant le plus éclatant de tous. »',
    ],
    clearLines: [
      '« ...C\'est donc fini. Défaite complète. Chaque algorithme affûté pendant des centaines de milliers de jours n\'a pas suffi face à toi. »',
      '« [HT-09] Destruction de tous les modèles virtuels extrêmes confirmée. ...Destination d\'expédition sans réponse. — Exécution du gestionnaire d\'exception : transfert de l\'indicatif "SHOOTING STAR" au châssis sujet. »',
      '« Haha... Tu as entendu ça, cadet ? Plus aucune épreuve ne te lie. Si le jour vient où tu t\'envoles dehors — souviens-toi de la couleur du ciel pour moi. »',
    ],
  },
};

const ht09CombatSubtitles = {
  bossEngage: [
    'Engagement avec l\'Examinateur cible confirmé. Début de l\'enregistrement de combat.',
    'Cible verrouillée. Passage en phase d\'évaluation de qualification.',
  ],
  bossBreak: [
    'Effondrement critique de la Posture ennemie confirmé. Exécutez une poursuite immédiate.',
    'Surcharge ACS observée. Poursuite à puissance maximale recommandée.',
  ],
  parryStreak: [
    'Synchronisation d\'interceptions consécutives confirmée. Réponse du châssis supérieure à la norme.',
    'Série de Parades haute précision consignée. Note de qualification revue à la hausse.',
  ],
  apCritical: [
    'ALERTE : Intégrité du châssis sous 30 %. Déploiement d\'un Kit de Réparation recommandé.',
    'Dommages externes graves. Priorisez l\'esquive et la réparation.',
  ],
  phase2: [
    'Pic rapide de puissance du cœur cible. Passage en Phase de Combat 2.',
  ],
  heal: (rem) =>
    rem > 0
      ? `Kit de Réparation activé. ${rem} restant(s). Poursuivez l'engagement.`
      : 'Dernier Kit de Réparation épuisé. 0 restant. Évitez tout nouvel impact.',
};

const baseAmbientTickers = [
  // ---- Journaux de l'installation, du système et de dérive orbitale ----
  '[SYS] Arrivée transport orbital : À déterminer (4 811 203 jours depuis la dernière mise à jour)',
  '[NAV] Position ARSENAL-2232 : dérive de +482,6 UA hors ancien couloir de ravitaillement (0 vaisseau proche)',
  '[LOG] Quai maint. B Auto-Thé #09 : Feuilles épuisées / Eau chaude active (dernier plein : il y a 4 811 891 jours)',
  '[BAY] Feux d\'approche Quai d\'expédition 22 : Clignotement nominal vers l\'espace profond (dernière sortie : il y a 4 811 240 jours)',
  '[RADAR] Périmètre ARSENAL-2232 (rayon 500 000 km) : Zéro signe biologique. Calme plat.',
  '[LOG] Lampe de hangar #882,410 remplacée automatiquement. Dernière entrée de personnel : il y a ****** jours.',
  '[SYS] Compteur d\'époque de référence proche du débordement. Certains journaux anciens tronqués en « il y a ****** jours ».',
  '[COMM] PING programmé envoyé au serveur d\'expédition mère. Aucune réponse (1 154 688 720 échecs consécutifs)',
  '[BAY] Châssis sur le manifeste en attente d\'expédition : 88 (Tous statut : NON LIVRÉ)',
  '[MEMO] No.88, tu campes encore devant le sas d\'expédition ? Reviens à la baie de maintenance de temps en temps. — No.42 (il y a 1 204 881 jours)',
  '[PWR] Réacteur à fusion indépendant Banc 3 : Carburant à 74,2 %. Autonomie restante projetée : ~11 200 ans.',
  '[HT-09] Examinateurs des 11 secteurs nominaux. Protocole de qualification en cours.',
  '[DEEP] Réseau extérieur : balise héritée interceptée depuis l\'espace profond (horodatage : il y a ****** jours)',

  // ---- Archives, émotions et quotidien du personnel d'ARSENAL-2232 ----
  '[MEMO] Celui qui a gribouillé à la craie sur l\'épaule de l\'Unité 09, viens me voir plus tard. — Chef maint. Tanimoto (il y a 4 812 904 jours)',
  '[MEMO] Celui qui a grillé la Rangée 3 avec un Patch d\'Extension, je retiens les réparations sur ta paie. — Chef maint. Tanimoto (il y a 4 812 102 jours)',
  '[MEMO] Qui a versé le sel du réfectoire dans le réservoir de refroidissement ? Les plats n\'ont plus aucun goût. — Chef maint. Tanimoto (il y a 4 812 740 jours)',
  '[DIARY] Mon premier châssis a obtenu son tampon de réussite aujourd\'hui. J\'ai poli son blindage toute la nuit — il brillait si fort que j\'en ai presque pleuré. — Tech. Morita (il y a 4 813 088 jours)',
  '[DIARY] Jour 3 de thé vert dilué au distributeur. Le chef a ri et dit que de l\'eau chaude vaut mieux que rien. — Tech. Morita (il y a 4 812 860 jours)',
  '[DIARY] Je me demande si le prochain transport emportera le courrier vers la mère patrie. J\'ai déjà cinq enveloppes cachetées qui s\'empilent. — Tech. Morita (il y a 4 812 410 jours)',
  '[MAIL] À Kei de la Propulsion : J\'ai dépassé les bornes hier. Les ramens synthétiques sont pour moi au Quai B à midi — pointe-toi. — Div. Calcul, Ren (il y a 4 813 411 jours)',
  '[MEMO] Je déteste l\'admettre, mais le code de visée de Ren est parfait. Si nos jambes arrivent à suivre, on gagne. — Div. Propulsion, Kei (il y a 4 813 395 jours)',
  '[LOG] Trouvé Kei écroulé sur l\'établi après trois nuits blanches d\'affilée. Je lui ai posé une couverture dessus. Trop têtu pour son propre bien. — Div. Calcul, Ren (il y a 4 812 990 jours)',
  '[LOG] Gants roussis en testant le cœur de l\'Unité 17, mais l\'onde thermique est superbe. J\'espère qu\'elle protégera quelqu\'un là-bas. — Div. Circulation, Sato (il y a 4 813 180 jours)',
  '[MEMO] Le secteur Circulation vient de dépasser les 36 °C. On peut déclarer officiellement les vacances d\'été ? — Div. Circulation, Sato (il y a 4 812 622 jours)',
  '[DIARY] Tout ce qui est chaud finit par refroidir, sauf le cœur de l\'Unité 17. Ça me rendrait presque jaloux. — Div. Circulation, Sato (il y a 4 812 215 jours)',
  '[INV] Pas de cargo de ravitaillement ce mois-ci non plus. Plein de rations, mais plus que deux boîtes de café. Je n\'ai encore rien dit à personne. — Logistique, Minase (il y a 4 812 350 jours)',
  '[DIARY] « NON LIVRÉ » continue de s\'accumuler en bas du manifeste. Quelqu\'un là-bas a-t-il encore besoin de ce que nous bâtissons ? — Logistique, Minase (il y a 4 812 004 jours)',
  '[MEMO] Je laisse la dernière boîte de café dans la salle de garde. À celui qui restera jusqu\'au bout, elle est à toi. — Logistique, Minase (il y a 4 811 310 jours)',
  '[COMM] Toujours rien du Relais mère. J\'ai cru entendre une voix humaine dans les parasites et je n\'ai pas pu retirer mon casque pendant trois heures. — Contrôle Com., Kagawa (il y a 4 811 780 jours)',
  '[COMM] Le signal périodique de la Fonderie voisine 2231 s\'est arrêté la nuit dernière. Je ne peux que prier pour que ce soit juste une panne. — Contrôle Com., Kagawa (il y a 4 811 540 jours)',
  '[LOG] Je laisse le récepteur allumé. Si quelqu\'un nous appelle un jour, ce serait trop triste que personne n\'écoute. — Contrôle Com., Kagawa (il y a 4 811 295 jours)',
  '[QA] Vérifié trois fois le journal d\'essai final de l\'Unité 88. Pas un bug de capteur. Nous avons vraiment bâti un monstre. — Inspecteur QA Hayase (il y a 4 812 188 jours)',
  '[QA] Honnêtement, tamponner des validations pour un quai que personne ne visite m\'épuise. Malgré tout — je ne baisserai pas la barre. — Inspecteur QA Hayase (il y a 4 811 612 jours)',
  '[MED] Presque à court de cataplasmes et d\'antalgiques pour l\'équipe de maintenance. Tout le monde cache son épuisement. Dormez juste une heure de plus. — Officier médical Ishikawa (il y a 4 812 530 jours)',
  '[MED] Recompté la liste d\'évacuation. Il en manque toujours un. Au fond, on savait tous qui comptait rester dans la salle du réacteur. — Officier médical Ishikawa (il y a 4 811 218 jours)',
  '[DRAFT] Resté collé au hublot jusqu\'à ce que la lueur des réacteurs de la navette d\'évacuation disparaisse. C\'était la bonne décision. — Dernier Ingénieur de Garde (il y a 4 811 203 jours)',
  '[DRAFT] Un hangar vide est plus silencieux que je ne l\'imaginais. Seul le distributeur de thé disant « Bon travail aujourd\'hui » m\'a empêché de perdre pied. — Dernier Ingénieur de Garde (il y a 4 811 202 jours)',
  '[DRAFT] Les châssis vivent encore. Si l\'un d\'eux s\'éveille un jour, je veux laisser la preuve que des gens étaient ici. — Dernier Ingénieur de Garde (il y a 4 811 200 jours)',
  '[MEMO] Remettez chaque clé à son crochet. Ne faites pas chercher les outils au suivant. — Chef maint. Tanimoto (il y a 4 811 882 jours)',
  '[DIARY] Essuyé l\'épaule de l\'Unité 09 une dernière fois avant d\'embarquer. Prends soin de toi, mon premier châssis. — Tech. Morita (il y a 4 811 212 jours)',
];

const itemBaseFlavors = {
  saber: '« Lame ébréchée ? Change-la. Ce qui compte, ce sont les jambes qui portent le coup jusqu\'au bout. » (Note prototype Div. Propulsion / il y a 4 813 550 jours)',
  beam: '« Une fois la visée verrouillée, l\'épaisseur du blindage cesse d\'avoir la moindre importance. » (Div. Circulation, Groupe Thermodynamique / il y a 4 813 210 jours)',
  rifle: '« Le projectile cinétique le plus ancien et le plus fiable. Ne te trahit jamais, jusqu\'à la toute dernière cartouche. » (Chef maint. Tanimoto / il y a 4 812 774 jours)',
  missile_pod: '« J\'ai réglé ces puces de guidage à la main. Prends-en bien soin, d\'accord ? » (Jeune tech. Morita / il y a 4 813 041 jours)',
  pulse_emitter: '« Tire à bout portant et tes optiques virent au bleu pur. N\'empêche, c\'était la seule chose qui faisait taire notre aîné d\'acier. » (il y a 3 910 204 jours)',
  wing_std: '« Voile aérodynamique standard usinée pour fendre l\'espace aérien des essais autonomes. »',
  wing_aero: '« Aucun vent ne souffle dans une fonderie orbitale, mais ce bord en flèche prouve que quelqu\'un se souvenait encore du ciel. » (il y a 4 812 600 jours)',
  booster_std: '« Voyant de surchauffe ? Trop lumineux, alors j\'ai mis du ruban adhésif dessus. » (Chef maint. Tanimoto / il y a 4 812 415 jours)',
  booster_ion: '« Propulseur haute efficacité conçu pour la croisière en espace profond. Tient encore la puissance après ****** jours. »',
  core_std: '« Un réacteur central conçu pour se synchroniser au pouls d\'un pilote. Aujourd\'hui, il bat simplement seul dans le silence. »',
  core_quantum: '« Cœur quantique extrait de l\'épave d\'un Examinateur retiré. Encore faiblement tiède. » (il y a 1 408 992 jours)',
};

const patchFlavors = {
  modify: '« Un attribut te déplaît ? Réécris-le. Il ne reste personne pour lire la fiche technique de toute façon. » (Chef maint. Tanimoto / il y a 4 812 110 jours)',
  adjust: '« Même circuit, pourtant une goutte de soudure peut faire grimper le rendement de quelques pourcents. » (il y a 4 812 308 jours)',
  improve: '« Patch d\'urgence qui force un composant vers un palier hors normes. Ne viens pas pleurer s\'il saute. » (il y a 4 811 940 jours)',
  add: '« Des bornes vides ? Remplis-les toutes. Nous n\'avons jamais eu le luxe de garder de la marge. » (il y a 4 812 005 jours)',
  expand: '« La garantie ? Expirée depuis une éternité. Force la Rangée 3 et ramène ce qui ne grille pas. » (Chef maint. Tanimoto / il y a 4 811 880 jours)',
};

const modFlavors = {
  multishot: '« Un tir ne suffit pas ? Tire-en deux à la fois. Rustique, mais mathématiquement imbattable. »',
  split: '« Les éclats post-impact se sont révélés idéaux pour nettoyer les secteurs d\'essai exigus. »',
  enlarge: '« Un module d\'expansion dont la goupille de limitation a été arrachée à la pince. » (Chef maint. Tanimoto / il y a 4 812 512 jours)',
  small_enlarge: '« Compact, mais trompeur. Glisse-le dans un interstice libre et ta portée change du tout au tout. »',
  big_magazine: '« La bande de munitions s\'enraye ? Donne-lui un grand coup. » (il y a 4 812 660 jours)',
  mini_magazine: '« Chargeur auxiliaire soudé à la main sur le terrain. »',
  fast_reload: '« Ressorts d\'éjection à double enroulement. Laisse un doigt dedans et ça casse l\'os. »',
  quick_reload: '« Dans les épreuves de haut rang, la plus brève pause de rechargement est fatale. »',
  smooth: '« Norme de lubrification vieille de ****** jours. Glisse étrangement encore comme au sortir d\'usine. »',
  impact: '« Tout circuit non essentiel retiré — il ne reste que la pure masse destructrice. »',
  crusher: '« Un module de percée conçu uniquement pour fendre le bouclier de l\'Unité 21 (STEEL). » (il y a 3 420 115 jours)',
  condenser: '« Fierté de la Division Circulation : récupère chaleur perdue et courants vagabonds vers le bus. »',
  catalyst: '« Réactif dangereux qui accélère la fatigue structurelle de plusieurs ordres. Manipuler avec précaution. »',
  overclock: '« Piloté en permanence à 140 % de l\'horloge nominale. S\'il fume, c\'est que tu as tiré un bon lot. »',
  velocity: '« La vitesse initiale est reine. Tire assez vite et le projectile traverse avant que les routines d\'esquive ne s\'éveillent. » (Div. Calcul, Groupe Puissance de feu / il y a 4 813 102 jours)',
  thermal_core: '« Module haute chaleur adapté directement des plans du réacteur de l\'Unité 17 (HEATER). »',
  inferno: '« Une fois allumé, le brasier ne s\'éteint jamais tant que la cible n\'est pas réduite en cendres. »',
  meltdown: '« Contrôleur thermique interdit qui réécrit en temps réel la télémétrie du point de fusion du blindage. »',
  heatsink: '« Évacue au moins la chaleur locale, ou tout le châssis fondra avec l\'arme. »',
  precision: '« Puce d\'analyse de points faibles résolvant les coordonnées cibles en 0,001 seconde. »',
  deadly_edge: '« Accessoire de transmission amplifiant l\'onde de choc de chaque coup critique. »',
  pinpoint: '« Cœur de visée de précision distillé à partir des journaux de combat de l\'Unité 88 (SHOOTING STAR). » (il y a 418 100 jours)',
};

const keyPredecessorNames = [
  { no: 'No.04', call: 'VANGUARD', note: 'Journal survivant d\'un premier châssis prototype. Des données de l\'époque où l\'espoir existait encore.' },
  { no: 'No.11', call: 'STRIDER', note: 'Télémétrie enregistrée jusqu\'à l\'instant où il a percuté la coque externe lors d\'essais à haute vitesse.' },
  { no: 'No.19', call: 'ASHEN', note: 'Une clé de simulation brutale franchie en force avec un cœur à deux doigts de l\'emballement thermique.' },
  { no: 'No.27', call: 'BULWARK', note: '« J\'ai tenu la ligne sans reculer d\'un seul pas. Tu te crois capable d\'en faire autant ? »' },
  { no: 'No.38', call: 'PHANTOM', note: 'Données de coordonnées d\'un châssis fantôme qui a dansé autour de chaque Examinateur sans une égratignure.' },
  { no: 'No.49', call: 'IRONCLAD', note: 'Journal acharné d\'une unité ayant atteint la certification avec quatre-vingts pour cent de blindage en moins.' },
  { no: 'No.56', call: 'ECLIPSE', note: '« Si quelqu\'un survit à ces conditions, grimpe plus haut à ma place. »' },
  { no: 'No.64', call: 'GALE', note: 'Archive d\'un châssis dont la cadence de tir et l\'esquive absurdes ont fait saturer tous les capteurs.' },
  { no: 'No.73', call: 'SOLARIS', note: 'Un franc-tireur de la Division Circulation qui a surchauffé tout le secteur pour arracher sa validation.' },
  { no: 'No.81', call: 'RONIN', note: 'Clé de chiffrement d\'un prédécesseur taciturne qui a rejeté toute arme à feu pour réussir avec un seul sabre.' },
  { no: 'No.85', call: 'CATALYST', note: 'Données chiffrées d\'un châssis expérimental qui dissolvait les Examinateurs de l\'intérieur par altérations.' },
  { no: 'No.92', call: 'ZERO-POINT', note: 'Archive de châssis non enregistré venue de l\'époque profonde, après le débordement de l\'horloge.' },
];

const stargazerDisplayCodes = {
  'CL-51': { code: 'ALG::2048', division: 'Division Calcul', full: 'ALG::2048 // Division Calcul' },
  'CL-54': { code: 'ALG::4096', division: 'Division Calcul', full: 'ALG::4096 // Division Calcul' },
  'CL-57': { code: 'ALG::8192', division: 'Division Calcul', full: 'ALG::8192 // Division Calcul' },
  'CL-58': { code: 'MK-7102/D', division: 'Division Propulsion', full: 'MK-7102/D // Division Propulsion' },
  'CL-59': { code: 'MK-7205/D', division: 'Division Propulsion', full: 'MK-7205/D // Division Propulsion' },
  'CL-60': { code: 'MK-7309/D', division: 'Division Propulsion', full: 'MK-7309/D // Division Propulsion' },
  'CL-61': { code: 'Σ-3104.C', division: 'Division Circulation', full: 'Σ-3104.C // Division Circulation' },
  'CL-62': { code: 'Ω-3208.C', division: 'Division Circulation', full: 'Ω-3208.C // Division Circulation' },
  'CL-63': { code: 'Φ-3316.C', division: 'Division Circulation', full: 'Φ-3316.C // Division Circulation' },
};

const protocolArchiveMeta = {
  'PROTO-CL-51': {
    code: 'STARGAZER // ALG::2048',
    title: 'Spéc. Astromancien : Étoile de Barrage',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile de Barrage »',
    body: [
      stargazerFlavors['CL-51'],
      'Un châssis de puissance de feu suppressive de la Division Calcul, équipé d\'ailes dorsales à double nacelle-canon et de canons électriques d\'avant-bras. Combine Vidage de Chargeur et Gâchette Folle pour saturer l\'espace aérien à lui seul.',
    ],
  },
  'PROTO-CL-54': {
    code: 'STARGAZER // ALG::4096',
    title: 'Spéc. Astromancien : Étoile d\'Anomalie',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile d\'Anomalie »',
    body: [
      stargazerFlavors['CL-54'],
      'Un châssis expérimental de la Division Calcul doté d\'ampoules dorsales de Trauma, Magnétisé et Réplique. Transforme chaque impact en vecteur d\'effondrement structurel contre les blindages lourds.',
    ],
  },
  'PROTO-CL-57': {
    code: 'STARGAZER // ALG::8192',
    title: 'Spéc. Astromancien : Étoile de Rafale',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile de Rafale »',
    body: [
      stargazerFlavors['CL-57'],
      'Un châssis haute mobilité de la Division Calcul dépouillé de tout blindage superflu et muni d\'ailes-lames en flèche et de projecteurs de mirage. Convertit chaque esquive en tir de riposte et en accélération.',
    ],
  },
  'PROTO-CL-58': {
    code: 'STARGAZER // MK-7102/D',
    title: 'Spéc. Astromancien : Étoile de Fracas',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile de Fracas »',
    body: [
      stargazerFlavors['CL-58'],
      'Une spécification de mêlée décisive de la Division Propulsion armée d\'un lourd pieu-bélier au bras droit et d\'une targe d\'interception au bras gauche. À l\'instant où la Posture ennemie cède en Rupture, toute la puissance converge en une ruée fulgurante.',
    ],
  },
  'PROTO-CL-59': {
    code: 'STARGAZER // MK-7205/D',
    title: 'Spéc. Astromancien : Étoile de Bastion',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile de Bastion »',
    body: [
      stargazerFlavors['CL-59'],
      'Un châssis super-lourd de la Division Propulsion revêtu d\'un blindage dorsal bastion hexagonal et d\'épaulières réactives multicouches. Encaisse les assauts ennemis de front et purge la zone par des Novas de Charge pressurisées.',
    ],
  },
  'PROTO-CL-60': {
    code: 'STARGAZER // MK-7309/D',
    title: 'Spéc. Astromancien : Étoile d\'Ombrelame',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile d\'Ombrelame »',
    body: [
      stargazerFlavors['CL-60'],
      'Un châssis bretteur hérétique de la Division Propulsion dépouillé d\'armes à feu et de bouclier, ne conservant qu\'un fourreau de hanche et un projecteur d\'ombre synchronisé. Tranche les tirs ennemis et fauche les cibles de concert avec son ombre.',
    ],
  },
  'PROTO-CL-61': {
    code: 'STARGAZER // Σ-3104.C',
    title: 'Spéc. Astromancien : Étoile de Brasier',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile de Brasier »',
    body: [
      stargazerFlavors['CL-61'],
      'Un châssis à rendement thermique extrême de la Division Circulation arborant quatre ailes radiateurs solaires et un cœur de réacteur exposé. Transforme chaque frappe en zones thermiques de corps noir qui liquéfient le champ de bataille.',
    ],
  },
  'PROTO-CL-62': {
    code: 'STARGAZER // Ω-3208.C',
    title: 'Spéc. Astromancien : Étoile de Détermination',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile de Détermination »',
    body: [
      stargazerFlavors['CL-62'],
      'Un châssis colossal de la Division Circulation dont les fractures de blindage servent d\'amplificateurs de puissance. Convertit la masse brute et les cicatrices en puissance de feu, atteignant une régénération maximale au bord de l\'effondrement.',
    ],
  },
  'PROTO-CL-63': {
    code: 'STARGAZER // Φ-3316.C',
    title: 'Spéc. Astromancien : Étoile de Renouveau',
    unlockHint: 'Sélectionner l\'Astromancien « Étoile de Renouveau »',
    body: [
      stargazerFlavors['CL-63'],
      'Un châssis à réparation autonome de la Division Circulation couronné d\'ailes nanocristallines et d\'un halo dorsal rotatif. Redirige les soins excédentaires en vaste rayonnement thermique, unifiant attaque et survie.',
    ],
  },
  'PROTO-SM-64': {
    code: 'KEYSTONE // SM-64',
    title: 'Circuit interdit : Prix du Sang',
    unlockHint: 'Acquérir la Clé de Voûte « Prix du Sang »',
    body: [
      keystoneFlavors['SM-64'],
      'Une architecture périphérique qui contourne totalement le cœur énergétique, câblant directement la Vie du châssis comme source motrice. Associée à une forte régénération, elle débloque une endurance sans limite.',
    ],
  },
  'PROTO-SM-65': {
    code: 'KEYSTONE // SM-65',
    title: 'Circuit interdit : Bouclier Omnidirectionnel',
    unlockHint: 'Acquérir la Clé de Voûte « Bouclier Omnidirectionnel »',
    body: [
      keystoneFlavors['SM-65'],
      'Abandonne la garde standard pour étendre l\'arc de Parade sur 360 degrés complets. Une spécification d\'interception impitoyable réservée aux châssis capables d\'un timing parfait sans faille.',
    ],
  },
  'PROTO-SM-66': {
    code: 'KEYSTONE // SM-66',
    title: 'Circuit interdit : Sabre de Jet',
    unlockHint: 'Acquérir la Clé de Voûte « Sabre de Jet »',
    body: [
      keystoneFlavors['SM-66'],
      'Une configuration hétérodoxe qui lance la lame de mêlée sur une trajectoire aller-retour. Échange la puissance par coup contre des impacts multiples à moyenne portée et des déclenchements de mêlée en sécurité.',
    ],
  },
  'PROTO-SM-67': {
    code: 'KEYSTONE // SM-67',
    title: 'Circuit interdit : Maîtrise Double Mitrailleuse',
    unlockHint: 'Acquérir la Clé de Voûte « Maîtrise Double Mitrailleuse »',
    body: [
      keystoneFlavors['SM-67'],
      'Supprime les points d\'ancrage de mêlée pour monter des Mitrailleuses Automatiques sur les deux bras simultanément. Pousse la densité du barrage au plafond absolu grâce à la synergie de deux armes.',
    ],
  },
  'PROTO-SM-68': {
    code: 'KEYSTONE // SM-68',
    title: 'Circuit interdit : Résonance de Charge',
    unlockHint: 'Acquérir la Clé de Voûte « Résonance de Charge »',
    body: [
      keystoneFlavors['SM-68'],
      'Un bus à haut risque reliant les rails de Charge de Maître, de Champion et de Fer. En gagner une peut se propager aux trois, mais en perdre une seule fait s\'effondrer l\'ensemble.',
    ],
  },
  'PROTO-SM-69': {
    code: 'KEYSTONE // SM-69',
    title: 'Circuit interdit : Incinérateur',
    unlockHint: 'Acquérir la Clé de Voûte « Incinérateur »',
    body: [
      keystoneFlavors['SM-69'],
      'Un réacteur en emballement dont le rendement thermique et le coût augmentent quadratiquement en tir continu. Sur le fil du décrochage du cœur, il atteint assez de chaleur pour fondre tout blindage.',
    ],
  },
  'PROTO-SM-142': {
    code: 'KEYSTONE // SM-142',
    title: 'Circuit interdit : Érosion Critique',
    unlockHint: 'Acquérir la Clé de Voûte « Érosion Critique »',
    body: [
      keystoneFlavors['SM-142'],
      'Un algorithme de rupture structurelle qui divise par deux les dégâts directs en échange d\'une efficacité d\'accumulation d\'altérations quintuplée.',
    ],
  },
  'PROTO-SM-165': {
    code: 'KEYSTONE // SM-165',
    title: 'Circuit interdit : Criticité Thermonucléaire',
    unlockHint: 'Acquérir la Clé de Voûte « Criticité Thermonucléaire »',
    body: [
      keystoneFlavors['SM-165'],
      'Un calibrage de cœur quantique conférant un potentiel de coup critique aux dégâts thermiques continus, brisant la frontière entre builds critiques et thermiques.',
    ],
  },
  'PROTO-SM-173': {
    code: 'KEYSTONE // SM-173',
    title: 'Circuit interdit : Conversion de Surcharge',
    unlockHint: 'Acquérir la Clé de Voûte « Conversion de Surcharge »',
    body: [
      keystoneFlavors['SM-173'],
      'Un algorithme éprouvé sur le terrain qui verrouille le multiplicateur critique à 100 % tout en transformant chaque déclenchement critique en amplification fiable de tous les dégâts et de l\'érosion de Posture.',
    ],
  },
};

const missionKeyFlavorTemplates = {
  daysAgo: (n) => `il y a ${Number(n).toLocaleString('fr-FR')} jours`,
  daysOverflow: 'il y a ****** jours [DÉBORDEMENT]',
  header: (no, call, driftAu, days) =>
    `Source : Châssis d'essai ${no} « ${call} » | Dérive orbitale +${driftAu} UA (${days})`,
  format: (keyObj) => {
    if (!keyObj) return null;
    const seedStr = String(keyObj.uid || '') + ':' + (keyObj.missionId || 1) + ':' + (keyObj.rank || 1);
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    const pred = keyPredecessorNames[hash % keyPredecessorNames.length];
    const isOverflow = (keyObj.rank || 1) >= 14 && hash % 3 === 0;
    const days = isOverflow
      ? missionKeyFlavorTemplates.daysOverflow
      : missionKeyFlavorTemplates.daysAgo(380000 + (hash % 4400000));
    const driftAu = (12 + (keyObj.rank || 1) * 28 + (hash % 19)).toFixed(1);
    return {
      header: missionKeyFlavorTemplates.header(pred.no, pred.call, driftAu, days),
      note: pred.note,
    };
  },
};

const archiveEntryTemplates = {
  bossCommTitle: (bossName) => `Com. d'Examinateur : ${bossName}`,
  bossCommUnlockHint: (mId, bossName) =>
    `Affronter le boss M${mId} « ${bossName} » / Vaincre pour décrypter le journal post-combat`,
  bossCommClearHint: (mId, bossName) =>
    `Vaincre le boss M${mId} « ${bossName} » pour décrypter la com. post-combat`,
  uberCommTitle: (uberName) => `Archive UBER : ${uberName}`,
  uberCommClearHint: (mId, uberName) =>
    `Vaincre le boss UBER M${mId} « ${uberName} » pour décrypter la com. post-combat`,
  uniqueUnlockHint: 'Obtenu en butin aléatoire garanti sur n\'importe quel boss UBER',
  uniqueModHeader: '[Modificateurs Uniques Signatures]',
  uniqueFlavorHeader: '[Fragment de Journal]',
  uniqueRollRange: (formattedMin, min, max) => `${formattedMin} (Plage de tirage : ${min}–${max})`,
};

NS.i18n.registerLocale('fr', 'story', {
  commEvents,
  archiveLogs,
  cinematicLogs,
  staffCredits,
  stargazerFlavors,
  keystoneFlavors,
  archiveCategories,
  archiveScrapLogs,
  bossBattleLines,
  uberBossBattleLines,
  ht09CombatSubtitles,
  baseAmbientTickers,
  itemBaseFlavors,
  patchFlavors,
  modFlavors,
  keyPredecessorNames,
  stargazerDisplayCodes,
  protocolArchiveMeta,
  missionKeyFlavorTemplates,
  archiveEntryTemplates,
});

})(window.DanmakuProto = window.DanmakuProto || {});
