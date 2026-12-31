(function (NS) {
'use strict';

const {
  Player,
  PLAYER_CONFIG,
  normalizeAngle,
  Enemy,
  ENEMY_CONFIG,
  MissileMan,
  MISSILE_MAN_CONFIG,
  HeaterBoss,
  SteelBoss,
  TwinBossController,
  CompressorBoss,
  ShootingStarBoss,
  MobShooter,
  MobSaber,
  MobMissile,
  DestructibleTarget,
  TrainingDummy,
  BugElite,
  ErrorElite,
  Bullet,
  MISSILE_CONFIG,
  PlayerGunBullet,
  PlayerMissile,
  LightWaveProjectile,
  BoomerangSaberProjectile,
  TornadoHazard,
  EffectManager,
  ProgressionManager,
  EndgameManager,
  EndgameUIController,
  ModManager,
  MOD_CATALOG,
  MOD_BOARD_ROWS,
  MOD_BOARD_MAX_ROWS,
  MOD_BOARD_COLS,
  getModFamily,
  getShapeBounds,
  rotateShape90,
  getModDisplayName,
  getModEffectSummary,
  SABER_SPEC,
  BEAM_SPEC,
  MAIN_WEAPON_CATALOG,
  MAIN_WEAPON_LIST,
  EQUIPMENT_CATALOG,
  EQUIPMENT_LIST,
  ENEMY_REWARDS,
  computeWeaponDisplayStats,
  segmentCircleIntersects,
  evalBucket,
  calculateDamage,
  calculateBreakMultiplier,
} = NS;

// ============================================================
// i18n ローカライズヘルパー（日本語 100% 維持 ＋ 英語完全対応）
// ============================================================
const tr = (ja, en, vars) => (NS.tr ? NS.tr(ja, en, vars) : ja);

function getLocalizedMissionName(id) {
  const fb = (NS.MISSION_NAMES && NS.MISSION_NAMES[id]) || `M${id}`;
  return NS.i18n ? NS.i18n.getMissionField(id, 'name', fb) : fb;
}

function getLocalizedMissionTag(id, fallback) {
  return NS.i18n ? NS.i18n.getMissionField(id, 'tag', fallback) : fallback;
}

function getLocalizedMissionDesc(id, fallback) {
  return NS.i18n ? NS.i18n.getMissionField(id, 'desc', fallback) : fallback;
}

function getLocalizedWeaponShortName(spec) {
  if (!spec) return '';
  const fb = spec.shortName || spec.name || '';
  return NS.i18n ? NS.i18n.getWeaponField(spec.id, 'shortName', fb) : fb;
}

function getLocalizedWeaponName(spec) {
  if (!spec) return '';
  const fb = spec.name || spec.shortName || '';
  return NS.i18n ? NS.i18n.getWeaponField(spec.id, 'name', fb) : fb;
}

function getLocalizedPatchName(patchId, fallback) {
  return NS.i18n ? NS.i18n.getPatchField(patchId, 'name', fallback) : fallback;
}

function getLocalizedPatchDesc(patchId, fallback) {
  return NS.i18n ? NS.i18n.getPatchField(patchId, 'desc', fallback) : fallback;
}

function getLocalizedMilestoneField(stage, field, fallback) {
  return NS.i18n ? NS.i18n.getMilestoneField(stage, field, fallback) : fallback;
}

function getLocalizedStargazerName(sg) {
  if (!sg) return '';
  const fb = sg.name || sg.id || '';
  return NS.i18n ? NS.i18n.getStargazerField(sg.id, 'name', fb) : fb;
}

function getLocalizedUniqueField(id, field, fallback) {
  return NS.i18n ? NS.i18n.getUniqueField(id, field, fallback) : fallback;
}

function formatSpeakerShort(speaker, fallback = 'EXAMINER') {
  return String(speaker || fallback)
    .replace(/（[^）]*）/g, '')
    .replace(/\s*\(Uptime:[^)]*\)/gi, '')
    .trim();
}

// ============================================================
// ゲーム全体・ステージ進行・ゲームパッド・ヒットストップ設定定数
// ============================================================
const GAME_CONFIG = {
  arenaWidth: 1100,
  arenaHeight: 680,
  maxDeltaTime: 0.05,

  // 初期配置
  playerStartX: 280,
  playerStartY: 340,
  enemyStartX: 800,
  enemyStartY: 340,

  // 雑魚敵ウェーブ・進行ゲージ設定（同時出現上限：基本4体）
  maxConcurrentMobs: 4,
  mobSpawnIntervalMin: 1.2,
  mobSpawnIntervalMax: 1.8,
  bossWarningDuration: 0.85,

  // ゲームパッド設定
  gamepadMoveDeadzone: 0.18,
  gamepadAimDeadzone: 0.26,
  gamepadTriggerThreshold: 0.35,

  // ヒットストップ時間（秒）
  hitstopParryMelee: 0.115,
  hitstopParryBullet: 0.05,
  hitstopBreak: 0.15,
  hitstopSaberHit: 0.035,
  hitstopSaberBreakHit: 0.055,
  hitstopPlayerHit: 0.065,
  hitstopGuardBreak: 0.075,

  // 勝敗決定後、誤入力による即選択を防ぐ待機時間（秒）
  endScreenLockDuration: 0.4,
};

// ============================================================
// 扇状 vs 円 の当たり判定
// ============================================================
function sectorIntersectsCircle(sx, sy, sAngle, sArc, sRange, cx, cy, cr) {
  const dx = cx - sx;
  const dy = cy - sy;
  const dist = Math.hypot(dx, dy);
  if (dist > sRange + cr) return false;
  if (dist <= cr * 0.85) return true;

  const angleToTarget = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngle(angleToTarget - sAngle));
  const angularAllowance = Math.asin(Math.min(1, cr / Math.max(dist, 0.001)));
  return diff <= sArc * 0.5 + angularAllowance * 0.65;
}

// ============================================================
// DOM参照
// ============================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const arenaWrap = document.getElementById('arena-wrap');

const ui = {
  baseScreen: document.getElementById('base-screen'),
  basePadStatus: document.getElementById('base-pad-status'),
  baseLevelText: document.getElementById('base-level-text'),
  baseMoneyText: document.getElementById('base-money-text'),
  baseEquipBadge: document.getElementById('base-equip-badge'),
  btnMission1: document.getElementById('btn-mission-1'),
  btnMission2: document.getElementById('btn-mission-2'),
  btnMission3: document.getElementById('btn-mission-3'),
  btnMission4: document.getElementById('btn-mission-4'),
  btnMission5: document.getElementById('btn-mission-5'),
  btnMission6: document.getElementById('btn-mission-6'),
  btnMission7: document.getElementById('btn-mission-7'),
  btnMission8: document.getElementById('btn-mission-8'),
  btnMission9: document.getElementById('btn-mission-9'),
  btnMission10: document.getElementById('btn-mission-10'),
  btnMission11: document.getElementById('btn-mission-11'),
  btnMission12: document.getElementById('btn-mission-12'),
  endlessBestWaveBadge: document.getElementById('endless-best-wave-badge'),
  btnOpenSkillTree: document.getElementById('btn-open-skill-tree'),
  btnOpenShop: document.getElementById('btn-open-shop'),
  btnOpenGarage: document.getElementById('btn-open-garage'),
  baseModDot: document.getElementById('base-mod-dot'),
  baseModDotText: document.getElementById('base-mod-dot-text'),
  baseShopDot: document.getElementById('base-shop-dot'),
  baseShopDotText: document.getElementById('base-shop-dot-text'),
  baseNextActionBar: document.getElementById('base-next-action-bar'),
  baseNextActionPill: document.getElementById('base-next-action-pill'),
  baseNextActionText: document.getElementById('base-next-action-text'),
  baseNextActionCta: document.getElementById('base-next-action-cta'),

  shopModal: document.getElementById('shop-modal'),
  shopMoneyText: document.getElementById('shop-money-text'),
  btnShopClose: document.getElementById('btn-shop-close'),

  garageModal: document.getElementById('garage-modal'),
  garageListEl: document.getElementById('garage-list'),
  btnGarageClose: document.getElementById('btn-garage-close'),

  modModal: document.getElementById('mod-modal'),
  modModalTitle: document.getElementById('mod-modal-title'),
  modBoardCaption: document.getElementById('mod-board-caption'),
  modBoardGrid: document.getElementById('mod-board-grid'),
  modActiveSummary: document.getElementById('mod-active-summary'),
  modInvCaption: document.getElementById('mod-inv-caption'),
  modInventoryList: document.getElementById('mod-inventory-list'),
  modFilterSearch: document.getElementById('mod-filter-search'),
  modFilterCategory: document.getElementById('mod-filter-category'),
  modSortSelect: document.getElementById('mod-sort-select'),
  modSizeFilterPills: document.getElementById('mod-size-filter-pills'),
  btnModRotate: document.getElementById('btn-mod-rotate'),
  btnModClearAll: document.getElementById('btn-mod-clear-all'),
  btnModBackGarage: document.getElementById('btn-mod-back-garage'),
  btnModClose: document.getElementById('btn-mod-close'),
  btnModToggleSell: document.getElementById('btn-mod-toggle-sell'),
  btnModClearNew: document.getElementById('btn-mod-clear-new'),
  btnModStripUnequipped: document.getElementById('btn-mod-strip-unequipped'),
  modBulkSellBar: document.getElementById('mod-bulk-sell-bar'),
  modSellCountText: document.getElementById('mod-sell-count-text'),
  btnModSellSelectFiltered: document.getElementById('btn-mod-sell-select-filtered'),
  btnModSellClear: document.getElementById('btn-mod-sell-clear'),
  btnModSellExec: document.getElementById('btn-mod-sell-exec'),

  trainingHud: document.getElementById('training-hud'),
  trainingLifeDps: document.getElementById('training-life-dps'),
  trainingLifeSub: document.getElementById('training-life-sub'),
  trainingPostureDps: document.getElementById('training-posture-dps'),
  trainingPostureSub: document.getElementById('training-posture-sub'),
  trainingBreakCount: document.getElementById('training-break-count'),
  btnDummyToggleAttack: document.getElementById('btn-dummy-toggle-attack'),
  btnDummyReset: document.getElementById('btn-dummy-reset'),
  btnDummyExit: document.getElementById('btn-dummy-exit'),

  resultMissionMeta: document.getElementById('result-mission-meta'),
  resultLevelLabel: document.getElementById('result-level-label'),
  resultXpDelta: document.getElementById('result-xp-delta'),
  resultXpStartFill: document.getElementById('result-xp-start-fill'),
  resultXpEndFill: document.getElementById('result-xp-end-fill'),
  resultModsTitle: document.getElementById('result-mods-title'),
  resultModsList: document.getElementById('result-mods-list'),
  resultEquipsTitle: document.getElementById('result-equips-title'),
  resultEquipsList: document.getElementById('result-equips-list'),
  resultKeysTitle: document.getElementById('result-keys-title'),
  resultKeysList: document.getElementById('result-keys-list'),
  resultPerfRow: document.getElementById('result-perf-row'),

  pauseMenuModal: document.getElementById('pause-menu-modal'),
  pauseMenuKicker: document.getElementById('pause-menu-kicker'),
  pauseMenuTitle: document.getElementById('pause-menu-title'),
  btnPauseClose: document.getElementById('btn-pause-close'),
  btnPauseResume: document.getElementById('btn-pause-resume'),
  btnPauseDummyAttack: document.getElementById('btn-pause-dummy-attack'),
  btnPauseRetry: document.getElementById('btn-pause-retry'),
  btnPauseBase: document.getElementById('btn-pause-base'),
  btnPauseOpenOptions: document.getElementById('btn-pause-open-options'),
  appDialogModal: document.getElementById('app-dialog-modal'),
  appDialogTitle: document.getElementById('app-dialog-title'),
  appDialogMessage: document.getElementById('app-dialog-message'),
  appDialogInput: document.getElementById('app-dialog-input'),
  btnAppDialogCancel: document.getElementById('btn-app-dialog-cancel'),
  btnAppDialogOk: document.getElementById('btn-app-dialog-ok'),
  optionsModal: document.getElementById('options-modal'),
  btnOptionsClose: document.getElementById('btn-options-close'),
  rangePauseMasterVol: document.getElementById('range-pause-master-vol'),
  valPauseMasterVol: document.getElementById('val-pause-master-vol'),
  btnPauseToggleSe: document.getElementById('btn-pause-toggle-se'),
  rangePauseSfxVol: document.getElementById('range-pause-sfx-vol'),
  valPauseSfxVol: document.getElementById('val-pause-sfx-vol'),
  btnPauseToggleBgm: document.getElementById('btn-pause-toggle-bgm'),
  rangePauseBgmVol: document.getElementById('range-pause-bgm-vol'),
  valPauseBgmVol: document.getElementById('val-pause-bgm-vol'),
  rangePauseAllyAlpha: document.getElementById('range-pause-ally-alpha'),
  valPauseAllyAlpha: document.getElementById('val-pause-ally-alpha'),
  btnPauseToggleHcBullets: document.getElementById('btn-pause-toggle-hc-bullets'),
  btnPauseToggleDmgMode: document.getElementById('btn-pause-toggle-dmg-mode'),
  btnPauseToggleReduceFlash: document.getElementById('btn-pause-toggle-reduce-flash'),
  btnPauseToggleShake: document.getElementById('btn-pause-toggle-shake'),
  btnPauseToggleCamera: document.getElementById('btn-pause-toggle-camera'),
  btnPauseToggleAutoProtectUnique: document.getElementById('btn-pause-toggle-auto-protect-unique'),
  btnPauseToggleAutoSellMod: document.getElementById('btn-pause-toggle-autosell-mod'),
  inputPauseAutoSellModKeep: document.getElementById('input-pause-autosell-mod-keep'),
  btnPauseRunAutoSellMod: document.getElementById('btn-pause-run-autosell-mod'),
  btnPauseOpenKeybind: document.getElementById('btn-pause-open-keybind'),
  btnPauseOpenTest: document.getElementById('btn-pause-open-test'),

  btnOpenRecords: document.getElementById('btn-open-records'),
  facilitySubRecords: document.getElementById('facility-sub-records'),
  recordsModal: document.getElementById('records-modal'),
  recordsModalKicker: document.getElementById('records-modal-kicker'),
  recordsModalTitle: document.getElementById('records-modal-title'),
  recordsModalBody: document.getElementById('records-modal-body'),
  btnRecordsClose: document.getElementById('btn-records-close'),
  btnRecordsReplayCredits: document.getElementById('btn-records-replay-credits'),
  btnRcMenuRecords: document.getElementById('btn-rc-menu-records'),
  btnRcMenuCollection: document.getElementById('btn-rc-menu-collection'),
  collectionSubbar: document.getElementById('collection-subbar'),
  collectionProgressText: document.getElementById('collection-progress-text'),
  btnColTabUniques: document.getElementById('btn-col-tab-uniques'),
  btnColTabBosses: document.getElementById('btn-col-tab-bosses'),
  keybindModal: document.getElementById('keybind-modal'),
  keybindList: document.getElementById('keybind-list'),
  btnKeybindClose: document.getElementById('btn-keybind-close'),
  btnKeybindReset: document.getElementById('btn-keybind-reset'),
  btnKbTabKeyboard: document.getElementById('btn-kb-tab-keyboard'),
  btnKbTabGamepad: document.getElementById('btn-kb-tab-gamepad'),
  keybindHintText: document.getElementById('keybind-hint-text'),
  cinematicLogModal: document.getElementById('cinematic-log-modal'),
  cinematicLogKicker: document.getElementById('cinematic-log-kicker'),
  cinematicLogTitle: document.getElementById('cinematic-log-title'),
  cinematicLogBody: document.getElementById('cinematic-log-body'),
  cinematicLogFooter: document.getElementById('cinematic-log-footer'),
  btnCinematicSkip: document.getElementById('btn-cinematic-skip'),
  btnCinematicContinue: document.getElementById('btn-cinematic-continue'),
  creditsModal: document.getElementById('credits-modal'),
  creditsTrack: document.getElementById('credits-track'),
  btnCreditsSpeed: document.getElementById('btn-credits-speed'),
  btnCreditsClose: document.getElementById('btn-credits-close'),

  subweaponHud: document.getElementById('subweapon-hud'),
  masterChargeHud: document.getElementById('master-charge-hud'),
  championChargeHud: document.getElementById('champion-charge-hud'),
  ironChargeHud: document.getElementById('iron-charge-hud'),
  incineratorHud: document.getElementById('incinerator-hud'),
  triggerHappyHud: document.getElementById('trigger-happy-hud'),
  galeHud: document.getElementById('gale-hud'),
  ailmentBuffHud: document.getElementById('ailment-buff-hud'),
  mentalScarHud: document.getElementById('mental-scar-hud'),
  xpBarFill: document.getElementById('xp-bar-fill'),
  xpBarText: document.getElementById('xp-bar-text'),
  hudMoneyText: document.getElementById('hud-money-text'),

  progressHud: document.getElementById('progress-hud'),
  waveHudTitle: document.getElementById('wave-hud-title'),
  bossHud: document.getElementById('boss-hud'),
  bossHudTitle: document.getElementById('boss-hud-title'),
  stageProgressFill: document.getElementById('stage-progress-fill'),
  stageProgressText: document.getElementById('stage-progress-text'),
  bossWarningBadge: document.getElementById('boss-warning-badge'),

  enemyHpFill: document.getElementById('enemy-hp-fill'),
  enemyHpLag: document.getElementById('enemy-hp-lag'),
  enemyHpText: document.getElementById('enemy-hp-text'),
  enemyPostureFill: document.getElementById('enemy-posture-fill'),
  enemyPostureText: document.getElementById('enemy-posture-text'),
  enemyPostureRow: document.getElementById('enemy-posture-row'),
  enemyBreakBadge: document.getElementById('enemy-break-badge'),

  playerHpFill: document.getElementById('player-hp-fill'),
  playerHpLag: document.getElementById('player-hp-lag'),
  playerHpText: document.getElementById('player-hp-text'),
  playerEnergyFill: document.getElementById('player-energy-fill'),
  playerEnergyText: document.getElementById('player-energy-text'),
  playerEnergyBar: document.getElementById('player-energy-bar'),
  playerStateBadge: document.getElementById('player-state-badge'),
  focusBadge: document.getElementById('focus-badge'),
  hudPadBadge: document.getElementById('hud-pad-badge'),
  healSlots: document.getElementById('heal-slots'),
  healCountText: document.getElementById('heal-count-text'),

  overlay: document.getElementById('result-overlay'),
  resultTitle: document.getElementById('result-title'),
  resultStats: document.getElementById('result-stats'),
  resultGains: document.getElementById('result-gains'),
  resultHint: document.getElementById('result-hint'),
  btnRetry: document.getElementById('btn-retry'),
  btnReturnBase: document.getElementById('btn-return-base'),
  btnCombatMenu: document.getElementById('btn-combat-menu'),
  btnOpenControls: document.getElementById('btn-open-controls'),
  btnPauseOpenControls: document.getElementById('btn-pause-open-controls'),
  controlsModal: document.getElementById('controls-modal'),
  btnControlsClose: document.getElementById('btn-controls-close'),
  modWeaponPreview: document.getElementById('mod-weapon-preview'),
};

// ============================================================
// ゲーム状態
// ============================================================
const effects = new EffectManager();
const skillManager = new NS.SkillTreeManager();
const progression = new ProgressionManager(skillManager);
const modManager = new ModManager();
const endgame = new EndgameManager();
skillManager.setStargazerPointsProvider(() => endgame.stargazerPoints);
modManager.setExtraCellsProvider((weaponId) => endgame.getExtraModCells(weaponId));

// 所持済み通常武器があれば装備インベントリにも同期
for (const eqId of progression.ownedEquipment) {
  if (endgame.isWeaponBaseId(eqId)) endgame.ensureBaseWeaponOwned(eqId);
}
// 旧セーブ互換：武器種キーのMODボードを武器インスタンスUIDキーへ移行
modManager.migrateLegacyWeaponKeys(endgame);

let activeMissionKey = null;
let isTrainingMode = false;
let isPauseMenuOpen = false;
let isOptionsModalOpen = false;
let lastPauseClosedAt = -9999;
let isControlsModalOpen = false;
let isRecordsModalOpen = false;
let isKeybindModalOpen = false;
let isCinematicLogOpen = false;
let isCreditsOpen = false;
let recordsActiveMenu = 'records'; // 'records' | 'collection'
let collectionActiveTab = 'uniques';
let keybindActiveTab = 'keyboard';
let keybindListeningAction = null;
let pendingKeyTutorialOnBase = false;
let pendingPatchTutorialOnBase = false;
let modSellMode = false;
let modSelectedSellUids = new Set();

const DEFAULT_KEYBINDS = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  dodge: 'Space',
  heal: 'KeyR',
  subWeapon: 'KeyQ',
  subWeaponAlt: 'KeyF',
  focus: 'KeyT',
  attackKey: '',
  guardKey: '',
};

const DEFAULT_PADBINDS = {
  dodge: 0,
  saber: 2,
  saberAlt: 5,
  shield: 4,
  shieldAlt: 6,
  heal: 3,
  subWeapon: 7,
  focus: 11,
};

const SETTINGS_SAVE_KEY = 'danmaku_proto_settings_v1';
const userSettings = {
  autoProtectUnique: true,
  autoSellDupModEnabled: false,
  autoSellDupModKeep: 3,
  cameraMode: 'fixed', // 'fixed'（固定・酔い軽減デフォルト） | 'subtle'（控えめ） | 'full'（標準）
  masterVolume: 0.85,
  sfxVolume: 0.85,
  bgmVolume: 0.7,
  sfxEnabled: true,
  bgmEnabled: true,
  allyEffectAlpha: 1.0,
  highContrastBullets: false,
  damageNumberMode: 'all', // 'all' | 'crit' | 'off'
  reduceFlash: false,
  keybinds: { ...DEFAULT_KEYBINDS },
  padBinds: { ...DEFAULT_PADBINDS },
};

function applyUserSettingsToRuntime() {
  if (effects && effects.audio) {
    effects.audio.sfxEnabled = Boolean(userSettings.sfxEnabled);
    effects.audio.bgmEnabled = Boolean(userSettings.bgmEnabled);
    effects.audio.enabled = Boolean(userSettings.sfxEnabled || userSettings.bgmEnabled);
    effects.audio.masterVol = Math.max(0, Math.min(1, Number(userSettings.masterVolume) ?? 0.85));
    effects.audio.sfxVol = Math.max(0, Math.min(1, Number(userSettings.sfxVolume) ?? 0.85));
    effects.audio.bgmVol = Math.max(0, Math.min(1, Number(userSettings.bgmVolume) ?? 0.7));
    if (typeof effects.audio.syncAudioGains === 'function') effects.audio.syncAudioGains();
  }
  if (NS.EFFECT_CONFIG) {
    NS.EFFECT_CONFIG.cameraMode = userSettings.cameraMode || 'fixed';
    const rawAllyAlpha = Number(userSettings.allyEffectAlpha);
    NS.EFFECT_CONFIG.allyEffectAlpha = Number.isFinite(rawAllyAlpha) ? Math.max(0, Math.min(1, rawAllyAlpha)) : 1;
    NS.EFFECT_CONFIG.highContrastBullets = Boolean(userSettings.highContrastBullets);
    NS.EFFECT_CONFIG.damageNumberMode = ['all', 'crit', 'off'].includes(userSettings.damageNumberMode)
      ? userSettings.damageNumberMode
      : 'all';
    NS.EFFECT_CONFIG.reduceFlash = Boolean(userSettings.reduceFlash);
  }
  if (typeof endgame !== 'undefined' && endgame) {
    endgame.autoProtectUnique = userSettings.autoProtectUnique !== false;
  }
}

function loadUserSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_SAVE_KEY);
    if (!raw) {
      applyUserSettingsToRuntime();
      return;
    }
    const s = JSON.parse(raw);
    if (typeof s.sfxEnabled === 'boolean') userSettings.sfxEnabled = s.sfxEnabled;
    else if (typeof s.audioEnabled === 'boolean') userSettings.sfxEnabled = s.audioEnabled;
    if (typeof s.bgmEnabled === 'boolean') userSettings.bgmEnabled = s.bgmEnabled;
    else if (typeof s.audioEnabled === 'boolean') userSettings.bgmEnabled = s.audioEnabled;
    if (Number.isFinite(Number(s.masterVolume))) userSettings.masterVolume = Math.max(0, Math.min(1, Number(s.masterVolume)));
    if (Number.isFinite(Number(s.sfxVolume))) userSettings.sfxVolume = Math.max(0, Math.min(1, Number(s.sfxVolume)));
    if (Number.isFinite(Number(s.bgmVolume))) userSettings.bgmVolume = Math.max(0, Math.min(1, Number(s.bgmVolume)));
    if (typeof s.shakeEnabled === 'boolean' && NS.EFFECT_CONFIG) NS.EFFECT_CONFIG.shakeEnabled = s.shakeEnabled;
    if (s.cameraMode === 'fixed' || s.cameraMode === 'subtle' || s.cameraMode === 'full') {
      userSettings.cameraMode = s.cameraMode;
    }
    if (Number.isFinite(Number(s.allyEffectAlpha))) {
      userSettings.allyEffectAlpha = Math.max(0, Math.min(1, Number(s.allyEffectAlpha)));
    }
    if (typeof s.highContrastBullets === 'boolean') userSettings.highContrastBullets = s.highContrastBullets;
    if (s.damageNumberMode === 'all' || s.damageNumberMode === 'crit' || s.damageNumberMode === 'off') {
      userSettings.damageNumberMode = s.damageNumberMode;
    }
    if (typeof s.reduceFlash === 'boolean') userSettings.reduceFlash = s.reduceFlash;
    if (typeof s.autoProtectUnique === 'boolean') userSettings.autoProtectUnique = s.autoProtectUnique;
    if (typeof s.autoSellDupModEnabled === 'boolean') userSettings.autoSellDupModEnabled = s.autoSellDupModEnabled;
    if (Number.isFinite(Number(s.autoSellDupModKeep))) {
      userSettings.autoSellDupModKeep = Math.max(1, Math.min(99, Math.floor(Number(s.autoSellDupModKeep))));
    }
    if (s.keybinds && typeof s.keybinds === 'object') {
      userSettings.keybinds = { ...DEFAULT_KEYBINDS, ...s.keybinds };
    }
    if (s.padBinds && typeof s.padBinds === 'object') {
      userSettings.padBinds = { ...DEFAULT_PADBINDS, ...s.padBinds };
    }
    applyUserSettingsToRuntime();
  } catch {
    applyUserSettingsToRuntime();
  }
}
function saveUserSettings() {
  applyUserSettingsToRuntime();
  try {
    localStorage.setItem(
      SETTINGS_SAVE_KEY,
      JSON.stringify({
        audioEnabled: Boolean(userSettings.sfxEnabled || userSettings.bgmEnabled),
        sfxEnabled: Boolean(userSettings.sfxEnabled),
        bgmEnabled: Boolean(userSettings.bgmEnabled),
        masterVolume: userSettings.masterVolume,
        sfxVolume: userSettings.sfxVolume,
        bgmVolume: userSettings.bgmVolume,
        shakeEnabled: Boolean(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.shakeEnabled),
        cameraMode: userSettings.cameraMode || 'fixed',
        allyEffectAlpha: userSettings.allyEffectAlpha,
        highContrastBullets: Boolean(userSettings.highContrastBullets),
        damageNumberMode: userSettings.damageNumberMode,
        reduceFlash: Boolean(userSettings.reduceFlash),
        autoProtectUnique: userSettings.autoProtectUnique !== false,
        autoSellDupModEnabled: Boolean(userSettings.autoSellDupModEnabled),
        autoSellDupModKeep: Math.max(1, Math.min(99, Math.floor(Number(userSettings.autoSellDupModKeep) || 3))),
        keybinds: userSettings.keybinds,
        padBinds: userSettings.padBinds,
      })
    );
  } catch {
    // ignore
  }
}
loadUserSettings();

function computeCombinedStats(keyObj = activeMissionKey) {
  const s = skillManager.computeStats();
  return endgame.applyEquipmentAndKeyBonusesToStats(s, keyObj);
}

let activeSkillStats = computeCombinedStats(null);
let activeDiffScaling = NS.getKeyRankScaling(0, []);
NS.getActiveSkillStats = () => activeSkillStats;
NS.getActiveDifficultyScaling = () => activeDiffScaling;

function getActiveWeaponSpecs() {
  const isDualGun = Boolean(activeSkillStats && activeSkillStats.dualGunOnly);
  const noGun = Boolean(activeSkillStats && activeSkillStats.noGunAllowed);
  const w1Item = endgame.getEquippedItem('weapon1');
  const w2Item = endgame.getEquippedItem('weapon2');
  const w2IsGunSlotSaber = Boolean(w2Item && typeof NS.isGunSlotSaberItem === 'function' && NS.isGunSlotSaberItem(w2Item));

  if (isDualGun) {
    if (noGun) return { mainSpec: SABER_SPEC, subSpec1: null, subSpec2: null, dualSaberSpec: null };
    const gun1 = w1Item && w1Item.slot === 'weapon2' ? endgame.getEffectiveWeaponSpec(w1Item) : null;
    const gun2 = w2Item && w2Item.slot === 'weapon2' ? endgame.getEffectiveWeaponSpec(w2Item) : null;
    if (gun1 && gun2) return { mainSpec: SABER_SPEC, subSpec1: gun1, subSpec2: gun2, dualSaberSpec: null };
    return { mainSpec: SABER_SPEC, subSpec1: gun1 || gun2 || null, subSpec2: null, dualSaberSpec: null };
  }

  const mainSpec =
    w1Item && w1Item.slot === 'weapon1'
      ? endgame.getEffectiveWeaponSpec(w1Item)
      : endgame.getEffectiveWeaponSpec('saber');
  if (w2IsGunSlotSaber) {
    const dualSaberSpec = endgame.getEffectiveWeaponSpec(w2Item);
    return { mainSpec, subSpec1: null, subSpec2: null, dualSaberSpec };
  }
  const subSpec1 =
    !noGun && w2Item && w2Item.slot === 'weapon2' ? endgame.getEffectiveWeaponSpec(w2Item) : null;
  return { mainSpec, subSpec1, subSpec2: null, dualSaberSpec: null };
}

function getMainModStats() {
  const { mainSpec } = getActiveWeaponSpecs();
  const key = mainSpec ? mainSpec.equipUid || mainSpec.id : 'saber';
  return modManager.computeWeaponModStats(key);
}

function getSubModStats() {
  const { subSpec1 } = getActiveWeaponSpecs();
  return subSpec1 ? modManager.computeWeaponModStats(subSpec1.equipUid || subSpec1.id) : NS.createEmptyModStats();
}

function getSubModStats2() {
  const { subSpec2 } = getActiveWeaponSpecs();
  return subSpec2 ? modManager.computeWeaponModStats(subSpec2.equipUid || subSpec2.id) : NS.createEmptyModStats();
}

function getDualSaberModStats() {
  const { dualSaberSpec } = getActiveWeaponSpecs();
  return dualSaberSpec ? modManager.computeWeaponModStats(dualSaberSpec.equipUid || dualSaberSpec.id) : NS.createEmptyModStats();
}

let runStartLevel = 1;
let runStartXp = 0;
let runStartXpToNext = 220;
let runLoot = {
  xpGained: 0,
  moneyGained: 0,
  mods: [],
  equips: [],
  keys: [],
  patches: [],
  milestones: [],
  facilities: [],
  unlockedMission: null,
  autoSoldCount: 0,
  autoSoldGold: 0,
};

// 1ミッション中の戦闘パフォーマンス計測（平均DPS・瞬間DPS・連続パリィ・被弾）
const runPerf = {
  totalDamage: 0,
  damageSamples: [], // [{ t, dmg }]
  peakDps: 0,
  parryChain: 0,
  maxParryChain: 0,
  hitsTaken: 0,
  lastRecordResult: null,
};

function resetRunPerf() {
  runPerf.totalDamage = 0;
  runPerf.damageSamples = [];
  runPerf.peakDps = 0;
  runPerf.parryChain = 0;
  runPerf.maxParryChain = 0;
  runPerf.hitsTaken = 0;
  runPerf.lastRecordResult = null;
}

effects.onDamageDealt = (dmg) => {
  if (gameState !== 'playing' || isTrainingMode) return;
  const val = Number(dmg) || 0;
  if (val <= 0) return;
  runPerf.totalDamage += val;
  const nowT = elapsedTime;
  runPerf.damageSamples.push({ t: nowT, dmg: val });
  const winSec = 1.5;
  while (runPerf.damageSamples.length > 0 && nowT - runPerf.damageSamples[0].t > winSec) {
    runPerf.damageSamples.shift();
  }
  let sum = 0;
  for (let i = 0; i < runPerf.damageSamples.length; i++) sum += runPerf.damageSamples[i].dmg;
  const span = Math.max(0.5, Math.min(winSec, nowT));
  const instDps = sum / span;
  if (instDps > runPerf.peakDps) runPerf.peakDps = instDps;
};

effects.onParrySuccess = () => {
  if (gameState !== 'playing' || isTrainingMode) return;
  runPerf.parryChain += 1;
  if (runPerf.parryChain > runPerf.maxParryChain) runPerf.maxParryChain = runPerf.parryChain;
};

effects.onPlayerDamaged = () => {
  if (gameState !== 'playing' || isTrainingMode) return;
  runPerf.hitsTaken += 1;
  runPerf.parryChain = 0;
};

const player = new Player(GAME_CONFIG.playerStartX, GAME_CONFIG.playerStartY);
NS.getPlayerMasterCharges = () => player.masterCharges;
NS.getPlayerMentalScarStacks = () => player.mentalScarStacks || 0;
NS.isPlayerAilmentBuffActive = () => player.ailmentDamageBuffTimer > 0;
NS.getPlayerRuntimeCombatState = () => (player ? player.getRuntimeCombatState() : null);
NS.hasAnyBrokenEnemy = () => getTargetableEnemies().some((t) => t.isBroken || t.state === 'stunned');
let _inBreakChainWave = false;
let breakWaveCooldown = 0;

function createThrottledWaveEffects(maxBreakFx = 0, maxDefeatFx = 2) {
  let breakFxLeft = maxBreakFx;
  let defeatFxLeft = maxDefeatFx;
  return {
    audio: effects.audio,
    spawnFloatingText(x, y, text, color, scale, dur) {
      if (breakFxLeft > 0) {
        breakFxLeft -= 1;
        effects.spawnFloatingText(x, y, text, color, scale, dur);
      }
    },
    spawnRing(x, y, r0, r1, color, lw, dur) {
      if (breakFxLeft > 0) {
        effects.spawnRing(x, y, r0, r1, color, lw, dur);
      }
    },
    playEnemyBreak(x, y, isBoss = false) {
      if (breakFxLeft > 0) {
        breakFxLeft -= 1;
        effects.playEnemyBreak(x, y, isBoss);
      }
    },
    playMobDefeat(x, y, color) {
      if (defeatFxLeft > 0) {
        defeatFxLeft -= 1;
        effects.playMobDefeat(x, y, color);
      }
    },
    playHitEnemy() {},
    spawnSparks() {},
  };
}

NS.onEnemyBroken = (brokenEntity = null) => {
  player.triggerBreakEnergyRegen(effects);
  // ボスブレイク瞬間：0.18秒スロー＋極小ズームパンチ＋指向性キック＋HT-09コール＆試験官リアルタイム字幕
  if (brokenEntity && isBossEntity(brokenEntity) && !isTrainingMode) {
    tacticalState.breakSlowTimer = 0.26;
    tacticalState.breakSlowMax = 0.26;
    tacticalState.breakSlowMax = 0.18;
    triggerZoomPunch(0.048, 0.44, brokenEntity.x, brokenEntity.y);
    const kickAngle = Math.atan2(player.y - brokenEntity.y, player.x - brokenEntity.x);
    effects.addDirectionalKick(kickAngle, 6.0);
    pushCockpitCall('HT-09 // POSTURE BROKEN — ENGAGE', '#ffe066', 'break');
    if (!triggerBossCombatRadio('broken', 2, 5.0)) {
      triggerHt09Subtitle('bossBreak', null, 1, 4.6);
    }
  }
  // SM-191: 敵をブレイクさせたとき、その敵に現在与えている熱ダメージの2秒分を即座に爆発ダメージとして与える
  if (
    brokenEntity &&
    activeSkillStats &&
    activeSkillStats.breakHeatDetonateSec > 0 &&
    brokenEntity.heatBurn &&
    (brokenEntity.heatBurn.effectiveDps || brokenEntity.heatBurn.dps) > 0.5
  ) {
    const curHeatDps = brokenEntity.heatBurn.effectiveDps || brokenEntity.heatBurn.dps;
    const burstDmg = curHeatDps * activeSkillStats.breakHeatDetonateSec;
    const isBoss = isBossEntity(brokenEntity);
    const res = NS.enemyHelpers.applySmoothDotDamage(brokenEntity, burstDmg, 0, effects, isBoss);
    effects.spawnRing(brokenEntity.x, brokenEntity.y, 12, (brokenEntity.radius || 24) + 84, '#ff7b3b', 5, 0.28);
    effects.spawnFloatingText(
      brokenEntity.x,
      brokenEntity.y - (brokenEntity.radius || 24) - 38,
      `HEAT BURST ${Math.round(res.finalDamage || burstDmg)}!`,
      '#ff9f43',
      1.18,
      0.7
    );
    effects.audio.playMissileChainExplosion(0);
    if (res.defeated) {
      if (brokenEntity === destructibleTarget) onTargetDestroyed(destructibleTarget);
      else if (!isBoss) {
        const idx = mobs.indexOf(brokenEntity);
        if (idx >= 0) mobs.splice(idx, 1);
        onMobDefeated(brokenEntity);
      }
    }
  }
  // CL-58-02: 敵をブレイクした際、敵を中心に中範囲の波動を発生しヒットした敵をブレイクする（軽量化・多重発火抑制付き）
  if (!_inBreakChainWave && breakWaveCooldown <= 0 && activeSkillStats && activeSkillStats.breakChainWave && brokenEntity) {
    _inBreakChainWave = true;
    breakWaveCooldown = 0.14;
    try {
      const waveRadius = 240 * player.getEffectiveAllAreaMult();
      const waveFx = createThrottledWaveEffects(0, 2);
      const targets = getTargetableEnemies();
      let brokenCount = 0;
      for (let ti = targets.length - 1; ti >= 0; ti--) {
        const t = targets[ti];
        if (t === brokenEntity || t === destructibleTarget) continue;
        if (t.isBroken || t.state === 'stunned') continue;
        const dx = t.x - brokenEntity.x;
        const dy = t.y - brokenEntity.y;
        const reach = waveRadius + (t.radius || 0);
        if (dx * dx + dy * dy <= reach * reach && typeof t.applyPostureDamage === 'function') {
          const r = t.applyPostureDamage(999999, waveFx);
          if (r && r.broke) {
            stats.breaks += 1;
            brokenCount += 1;
          }
          if (r && r.executed && t !== boss && t !== destructibleTarget) {
            const idx = mobs.indexOf(t);
            if (idx >= 0) mobs.splice(idx, 1);
            onMobDefeated(t);
          }
        }
      }
      effects.spawnRing(brokenEntity.x, brokenEntity.y, 18, waveRadius, '#ffe066', 4, 0.22);
      effects.spawnFloatingText(
        brokenEntity.x,
        brokenEntity.y - 42,
        brokenCount > 0 ? `BREAK WAVE x${brokenCount}` : 'BREAK WAVE',
        '#ffe066',
        1.0,
        0.52
      );
    } finally {
      _inBreakChainWave = false;
    }
  }
};

let boss = new Enemy(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
let mobs = [];
let bullets = [];
let playerProjectiles = [];
let hazards = [];
let novaHeatAreas = []; // SM-47: チャージノヴァ熱エリア（2秒間・50%DPS）
let shadowVisuals = []; // CL-60-06: シャドウ同時斬撃ビジュアル
let breakAssaultState = null; // CL-58-01: ブレイク突撃シーケンス状態
let delayedPulses = [];
let mirages = []; // CL-57-03: 回避ミラージュ（最大2体＋ユニーク追加・4秒持続・ダメージ60%低下）
let parryBarriers = []; // ユニーク翼「アエギスヴェール」：Uターン時に2秒間設置されるパリィ判定バリア
let destructibleTarget = null;
let targetsDestroyed = 0;
const TARGETS_GOAL = 5;
let targetRespawnTimer = 0;

// M7 耐久（30秒間・四方画面外弾幕＋雑魚）状態
const SURVIVAL_DURATION = 30.0;
let survivalElapsed = 0;
let survivalBulletTimer = 0;
let survivalWaveStep = 0;
let survivalNextBonusSec = 5;
let survivalTookDamage = false;

// 戦闘中の大型獲得通知バナー（レベルアップ／MODドロップを視認しやすく）
let eventBanners = [];
function pushEventBanner(title, sub, color = '#ffe066') {
  eventBanners.push({ title, sub, color, timer: 2.6, maxTimer: 2.6 });
  if (eventBanners.length > 3) eventBanners.shift();
}

// M9 占領（円内に一定時間留まって占領・2か所でクリア）状態
const CAPTURE_GOAL = 2;
const CAPTURE_DURATION = 10.0;
const CAPTURE_RADIUS = 170;
let captureZone = null;
let zonesCaptured = 0;
let captureRespawnTimer = 0;
let lastCapturePos = null;

let isShopOpen = false;
let isGarageOpen = false;
let isModModalOpen = false;
let modTargetWeaponId = 'saber';
let selectedModUid = null;
let selectedModShape = null;
let hoverBoardCell = null; // { row, col } | null
let modFilterQuery = '';
let modFilterCategory = 'all';
let modFilterSize = 0; // 0 = all, 1..6
let modSortMode = 'newest';

const TOTAL_MISSIONS = 12;
const ENDLESS_MISSION_ID = 12;
const ENDLESS_BOSS_POOL = [2, 3, 5, 6, 8, 10, 11];
const ENDLESS_WAVE_INTERVAL = 15.0;

function isAnnihilationMission(id) {
  return id === 1;
}
function isDestructionMission(id) {
  return id === 4;
}
function isSurvivalMission(id) {
  return id === 7;
}
function isCaptureMission(id) {
  return id === 9;
}
function isEndlessMission(id) {
  return id === ENDLESS_MISSION_ID;
}
function isBossMission(id) {
  return (
    !isAnnihilationMission(id) &&
    !isDestructionMission(id) &&
    !isSurvivalMission(id) &&
    !isCaptureMission(id) &&
    !isEndlessMission(id)
  );
}
function isMissionSelectable(id) {
  if (isEndlessMission(id)) {
    return endgame.isEndlessUnlocked(progression);
  }
  return progression.isMissionUnlocked(id);
}

/**
 * M12 エンドレスモード「無限試験」ボス群コントローラ
 * ・開始時にRank XVI相当のランダムボス1体が飛来
 * ・15秒経過、または場上の全ボスを撃破すると次ウェーブが開始し新たなボスが飛来
 * ・Wave 1〜39：ウェーブごとに強化され、Wave 39でUBERボスと同等の体力水準へ到達
 * ・Wave 20〜：毎ウェーブ2体ずつ飛来
 * ・Wave 40〜：強化を一旦リセットし素のUBERボスが出現（Wave 41+から再度終わりなく強化）
 */
class EndlessBossController {
  constructor() {
    this.isEndless = true;
    this.bossName = 'ENDLESS ARSENAL';
    this.radius = 52;
    this.wave = 0;
    this.clearedWaves = 0;
    this.bossKills = 0;
    this.uberBossKills = 0;
    this.waveTimer = ENDLESS_WAVE_INTERVAL;
    this.clearSpawnDelay = 0;
    this.entries = []; // [{ id, missionId, wave, isUber, boss, alive }]
    this.waveRemainingCount = new Map(); // wave -> remaining bosses count
    this.lastSpawnedMissions = [];
    this.nextEntryId = 1;
    this.isUber = false;
  }

  _applyWaveStatsToBoss(b, cfg) {
    const scaleUnit = (u, isTwinUnit = false) => {
      const unitBaseHp = isTwinUnit
        ? 480
        : (u.cfg && u.cfg.maxHp) ||
          (u instanceof MissileMan ? MISSILE_MAN_CONFIG.maxHp : ENEMY_CONFIG.maxHp);
      const unitBasePosture = isTwinUnit
        ? 75
        : (u.cfg && u.cfg.maxPosture) ||
          (u instanceof MissileMan ? MISSILE_MAN_CONFIG.maxPosture : ENEMY_CONFIG.maxPosture);

      if (cfg.isUber) {
        const targetHp = isTwinUnit ? Math.round(cfg.uberTargetHp * 0.5) : cfg.uberTargetHp;
        u.maxHp = Math.max(1, targetHp);
        u.hp = u.maxHp;
      } else {
        const startHp = Math.round(unitBaseHp * cfg.baseHpMult);
        const targetAt39 = isTwinUnit ? Math.round(cfg.uberTargetHp * 0.5) : cfg.uberTargetHp;
        u.maxHp = Math.max(1, Math.round(startHp + (targetAt39 - startHp) * cfg.hpProgress));
        u.hp = u.maxHp;
      }
      u.maxPosture = Math.max(10, Math.round(unitBasePosture * cfg.postureMult));
      u.posture = u.maxPosture;
      u.damageMult = cfg.damageMult;
    };

    if (Array.isArray(b.units) && b.units.length > 0) {
      for (const u of b.units) scaleUnit(u, true);
    } else {
      scaleUnit(b, false);
    }
  }

  _pickBossMissionIds(count) {
    const picked = [];
    const pool = ENDLESS_BOSS_POOL.slice();
    for (let i = 0; i < count; i++) {
      let cands = pool.filter((m) => !picked.includes(m) && !this.lastSpawnedMissions.includes(m));
      if (cands.length === 0) cands = pool.filter((m) => !picked.includes(m));
      if (cands.length === 0) cands = pool;
      const chosen = cands[Math.floor(Math.random() * cands.length)];
      picked.push(chosen);
    }
    this.lastSpawnedMissions = picked.slice();
    return picked;
  }

  startNextWave(effects, arenaW, arenaH) {
    this.wave += 1;
    const cfg = NS.getEndlessWaveConfig(this.wave);
    this.isUber = Boolean(cfg.isUber);
    this.waveTimer = ENDLESS_WAVE_INTERVAL;
    this.clearSpawnDelay = 0;

    // 戦闘全体の敵速度＆UBER軽減貫通を現在ウェーブ基準へ同期（Wave 40で素のUBER基準へ切替）
    if (activeDiffScaling) {
      activeDiffScaling.enemySpeedMult = cfg.enemySpeedMult;
      activeDiffScaling.enemyDrPenPct = cfg.enemyDrPenPct;
      activeDiffScaling.isUber = Boolean(cfg.isUber);
    }

    const pickedMissions = this._pickBossMissionIds(cfg.spawnCount);
    this.waveRemainingCount.set(this.wave, pickedMissions.length);

    const spawnedNames = [];
    for (let idx = 0; idx < pickedMissions.length; idx++) {
      const mId = pickedMissions[idx];
      const b = createBossForMission(mId, cfg.isUber);
      const entryOff = Math.max(140, (b.radius || 52) + 80);
      const laneY =
        pickedMissions.length === 1
          ? arenaH * (0.38 + Math.random() * 0.24)
          : idx === 0
            ? arenaH * 0.27
            : arenaH * 0.73;
      const targetX = arenaW * (0.68 + (idx % 2) * 0.08 + (Math.random() - 0.5) * 0.06);
      const startFromLeft = pickedMissions.length >= 2 && idx === 1 && Math.random() < 0.35;
      const startX = startFromLeft ? -entryOff : arenaW + entryOff;
      const destX = startFromLeft ? arenaW * 0.26 : targetX;

      b.startEntrance(startX, laneY, destX, laneY);
      if (cfg.isUber && typeof b.enableUberMode === 'function') {
        b.enableUberMode();
      }
      this._applyWaveStatsToBoss(b, cfg);
      b._endlessWave = this.wave;
      b._endlessMissionId = mId;

      this.entries.push({
        id: this.nextEntryId++,
        missionId: mId,
        wave: this.wave,
        isUber: cfg.isUber,
        boss: b,
        alive: true,
      });
      spawnedNames.push(b.bossName || `M${mId}`);
    }

    if (effects) {
      if (this.wave === 60) {
        effects.playBossWarning();
        eventBanners.push({
          title: '★ WAVE 60 // DUAL UBER ASSAULT ★',
          sub: tr(
            'これより毎ウェーブ2体のUBERボスが同時飛来する。報酬ティア最大強化。',
            'From now on, 2 UBER Bosses deploy every wave. Maximum reward tier active.'
          ),
          color: '#fde047',
          timer: 4.8,
          maxTimer: 4.8,
        });
        pushCockpitCall('WAVE 60 // DUAL UBER BOSSES INCOMING', '#fde047', 'warn');
      } else if (this.wave === 40) {
        effects.playBossWarning();
        eventBanners.push({
          title: '★ WAVE 40 // UBER PROTOCOL ENGAGED ★',
          sub: tr(
            'ウェーブ強化リセット ── 素のUBERボス（1体）が出現。',
            'Wave scaling reset — 1 baseline UBER Boss deploys.'
          ),
          color: '#e879f9',
          timer: 4.5,
          maxTimer: 4.5,
        });
        pushCockpitCall('WAVE 40 // UBER BOSS DEPLOYED', '#e879f9', 'warn');
      } else if (this.wave === 20) {
        effects.playBossWarning();
        eventBanners.push({
          title: '⚡ WAVE 20 // DUAL BOSS ASSAULT ⚡',
          sub: tr(
            'これより毎ウェーブ2体の試験官が同時飛来する。',
            'From now on, 2 Examiners deploy every wave.'
          ),
          color: '#fde047',
          timer: 4.2,
          maxTimer: 4.2,
        });
        pushCockpitCall('WAVE 20 // DUAL BOSSES INCOMING', '#fde047', 'warn');
      } else {
        pushCockpitCall(
          `${cfg.isUber ? '★ UBER ' : ''}WAVE ${this.wave} // ${spawnedNames.join(' & ')}`,
          cfg.isUber ? '#c084fc' : '#5cf2ff',
          cfg.isUber ? 'warn' : 'info'
        );
      }
    }
  }

  getAliveBossCount() {
    let n = 0;
    for (const e of this.entries) {
      if (e.alive && e.boss && e.boss.hp > 0) n += 1;
    }
    return n;
  }

  getSubEntities() {
    const out = [];
    for (const e of this.entries) {
      if (!e.alive || !e.boss || e.boss.hp <= 0) continue;
      if (typeof e.boss.getSubEntities === 'function') {
        for (const sub of e.boss.getSubEntities()) {
          if (sub && sub.hp > 0) out.push(sub);
        }
      } else {
        out.push(e.boss);
      }
    }
    return out;
  }

  hasEntity(entity) {
    if (!entity) return false;
    if (entity === this) return true;
    for (const e of this.entries) {
      if (!e.boss) continue;
      if (e.boss === entity) return true;
      if (Array.isArray(e.boss.units) && e.boss.units.includes(entity)) return true;
    }
    return false;
  }

  getAllMines() {
    const out = [];
    for (const e of this.entries) {
      if (e.alive && e.boss && Array.isArray(e.boss.mines)) {
        for (const m of e.boss.mines) out.push(m);
      }
    }
    return out;
  }

  getActiveMeleeAttacks() {
    const out = [];
    for (const e of this.entries) {
      if (!e.alive || !e.boss || e.boss.hp <= 0) continue;
      if (typeof e.boss.getActiveMeleeAttacks === 'function') {
        for (const item of e.boss.getActiveMeleeAttacks()) {
          if (item && item.melee) out.push(item);
        }
      } else if (typeof e.boss.getActiveMeleeAttack === 'function') {
        const m = e.boss.getActiveMeleeAttack();
        if (m) out.push({ attacker: e.boss, melee: m });
      }
    }
    return out;
  }

  _getFocusUnit() {
    const units = this.getSubEntities();
    if (units.length === 0) return null;
    if (lockedTarget && units.includes(lockedTarget)) return lockedTarget;
    let best = units[0];
    let bestD = Infinity;
    for (const u of units) {
      const d = Math.hypot(u.x - player.x, u.y - player.y);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  }

  get hp() {
    let sum = 0;
    for (const e of this.entries) {
      if (e.alive && e.boss && e.boss.hp > 0) sum += e.boss.hp;
    }
    return sum;
  }

  get maxHp() {
    let sum = 0;
    for (const e of this.entries) {
      if (e.alive && e.boss && e.boss.hp > 0) sum += e.boss.maxHp;
    }
    return Math.max(1, sum);
  }

  get posture() {
    const u = this._getFocusUnit();
    return u ? u.posture : 0;
  }

  get maxPosture() {
    const u = this._getFocusUnit();
    return u ? Math.max(1, u.maxPosture) : 100;
  }

  get isBroken() {
    const u = this._getFocusUnit();
    return Boolean(u && u.isBroken);
  }

  get breakTimer() {
    const u = this._getFocusUnit();
    return u ? u.breakTimer || 0 : 0;
  }

  get currentBreakDuration() {
    const u = this._getFocusUnit();
    return u ? u.currentBreakDuration || 3.0 : 3.0;
  }

  get x() {
    const u = this._getFocusUnit();
    return u ? u.x : GAME_CONFIG.enemyStartX;
  }

  get y() {
    const u = this._getFocusUnit();
    return u ? u.y : GAME_CONFIG.enemyStartY;
  }

  update(dt, pl, arenaW, arenaH, bList, fx) {
    // 生存中の全ボスを更新＆撃破チェック
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const e = this.entries[i];
      if (!e.alive || !e.boss) {
        this.entries.splice(i, 1);
        continue;
      }
      e.boss.update(dt, pl, arenaW, arenaH, bList, fx);
      if (e.boss.hp <= 0) {
        e.alive = false;
        this.bossKills += 1;
        if (e.isUber) this.uberBossKills += 1;
        const bx = Number.isFinite(e.boss.x) ? e.boss.x : arenaW * 0.5;
        const by = Number.isFinite(e.boss.y) ? e.boss.y : arenaH * 0.5;
        if (fx) {
          fx.playEnemyBreak(bx, by, true);
          fx.spawnRing(bx, by, 18, (e.boss.radius || 46) * 2.2, e.isUber ? '#e879f9' : '#ffe066', 6, 0.35);
          fx.spawnFloatingText(
            bx,
            by - 36,
            e.isUber ? '★ UBER DOWN ★' : 'BOSS DOWN',
            e.isUber ? '#e879f9' : '#ffe066',
            1.25,
            0.75
          );
        }
        const rem = (this.waveRemainingCount.get(e.wave) || 1) - 1;
        if (rem <= 0) {
          this.waveRemainingCount.delete(e.wave);
          this.clearedWaves += 1;
          if (fx) {
            fx.spawnFloatingText(
              pl.x,
              pl.y - 58,
              tr('WAVE {0} CLEAR (計{1})', 'WAVE {0} CLEAR (Total {1})', [e.wave, this.clearedWaves]),
              '#6ee7b7',
              1.05,
              0.75
            );
          }
        } else {
          this.waveRemainingCount.set(e.wave, rem);
        }
        this.entries.splice(i, 1);
      }
    }

    // 場上の全ボスを倒したら短い間のあとに即次ウェーブ開始
    const aliveCount = this.getAliveBossCount();
    if (aliveCount === 0) {
      if (this.clearSpawnDelay <= 0) {
        this.clearSpawnDelay = 0.45;
      } else {
        this.clearSpawnDelay -= dt;
        if (this.clearSpawnDelay <= 0) {
          this.startNextWave(fx, arenaW, arenaH);
        }
      }
      return;
    }

    // 15秒経過で次のウェーブへ進行し新たなボスが飛来（安全上限8体未満のとき）
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      if (aliveCount < 8) {
        this.startNextWave(fx, arenaW, arenaH);
      } else {
        this.waveTimer = 0;
      }
    }
  }

  drawTelegraph(ctx) {
    for (const e of this.entries) {
      if (e.alive && e.boss && e.boss.hp > 0 && typeof e.boss.drawTelegraph === 'function') {
        e.boss.drawTelegraph(ctx);
      }
    }
  }

  draw(ctx) {
    for (const e of this.entries) {
      if (!e.alive || !e.boss || e.boss.hp <= 0) continue;
      e.boss.draw(ctx);
      // 複数ボス戦でも各ボスの残りライフ＆ウェーブが一目で分かる頭上ミニバー
      if (!Array.isArray(e.boss.units)) {
        const b = e.boss;
        const barW = Math.max(74, (b.radius || 44) * 1.65);
        const barY = b.y - (b.radius || 44) - 24;
        const hpRatio = Math.max(0, Math.min(1, b.hp / Math.max(1, b.maxHp)));
        ctx.save();
        ctx.fillStyle = 'rgba(5, 9, 18, 0.86)';
        ctx.fillRect(b.x - barW / 2 - 1, barY - 1, barW + 2, 8);
        ctx.fillStyle = e.isUber ? '#c084fc' : '#ff4757';
        ctx.fillRect(b.x - barW / 2, barY, barW * hpRatio, 6);
        ctx.strokeStyle = e.isUber ? 'rgba(253, 224, 71, 0.8)' : 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x - barW / 2 - 1, barY - 1, barW + 2, 8);
        ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = e.isUber ? '#fde047' : '#dbeafe';
        ctx.fillText(`W${e.wave} ${b.bossName || ''}`, b.x, barY - 4);
        ctx.restore();
      }
    }
  }
}

function createBossForMission(missionId, isUber = false) {
  const bx = GAME_CONFIG.enemyStartX;
  const by = GAME_CONFIG.enemyStartY;
  let b;
  switch (missionId) {
    case 2:
      b = new Enemy(bx, by);
      break;
    case 3:
      b = new MissileMan(bx, by);
      break;
    case 5:
      b = new HeaterBoss(bx, by);
      break;
    case 6:
      b = new SteelBoss(bx, by);
      break;
    case 8:
      b = new TwinBossController(bx, by);
      break;
    case 10:
      b = new CompressorBoss(bx, by);
      break;
    case 11:
      b = new ShootingStarBoss(bx, by);
      break;
    default:
      b = new Enemy(bx, by);
      break;
  }
  if (isUber && b) {
    if (typeof b.enableUberMode === 'function') {
      b.enableUberMode();
    } else {
      b.isUber = true;
      if (b.bossName && !b.bossName.includes('UBER')) {
        b.bossName = `★ UBER ${b.bossName}`;
      }
    }
  }
  return b;
}

function getBossUnits() {
  if (!boss) return [];
  if (typeof boss.getSubEntities === 'function') {
    return boss.getSubEntities();
  }
  return boss.hp > 0 ? [boss] : [];
}

function isBossEntity(entity) {
  if (!entity || !boss) return false;
  if (typeof boss.hasEntity === 'function') return boss.hasEntity(entity);
  if (entity === boss) return true;
  if (Array.isArray(boss.units) && boss.units.includes(entity)) return true;
  return false;
}

const skillTreeUI = new NS.SkillTreeUI(skillManager, {
  getGameState: () => gameState,
  getLevelHpBonus: () => progression.getLevelHpBonus(),
  getPlayerLevel: () => progression.level,
  getMilestoneProgress: () => ({
    milestoneCount: typeof endgame !== 'undefined' && endgame ? endgame.claimedMilestones.size : 0,
    clearedNormalCount: progression && progression.clearedMissions ? progression.clearedMissions.size : 0,
  }),
  getMoney: () => progression.money,
  spendMoney: (amt) => progression.spendMoney(amt),
  getEffectiveStats: () => computeCombinedStats(gameState === 'playing' ? activeMissionKey : null),
  evaluateNodeDpsDelta: (nodeId) => {
    if (typeof NS.computeBuildEffectiveDps !== 'function' || !nodeId) return null;
    const calcForAlloc = (allocSet, sgOverride) => {
      const raw = skillManager.computeStats(allocSet, sgOverride);
      const combined = endgame.applyEquipmentAndKeyBonusesToStats(raw, null);
      const isDual = Boolean(combined && combined.dualGunOnly);
      const noGun = Boolean(combined && combined.noGunAllowed);
      const w1Item = endgame.getEquippedItem('weapon1');
      const w2Item = endgame.getEquippedItem('weapon2');
      const w1Spec = isDual
        ? w1Item && w1Item.slot === 'weapon2'
          ? endgame.getEffectiveWeaponSpec(w1Item)
          : null
        : w1Item
          ? endgame.getEffectiveWeaponSpec(w1Item)
          : SABER_SPEC;
      const w2Spec = noGun ? null : w2Item ? endgame.getEffectiveWeaponSpec(w2Item) : null;
      const w1Mod = w1Item ? modManager.computeWeaponModStats(w1Item.uid) : null;
      const w2Mod = w2Item ? modManager.computeWeaponModStats(w2Item.uid) : null;
      return NS.computeBuildEffectiveDps({
        skillStats: combined,
        weapon1Spec: w1Spec,
        weapon2Spec: w2Spec,
        weapon1ModStats: w1Mod,
        weapon2ModStats: w2Mod,
        levelHpBonus: progression.getLevelHpBonus(),
      });
    };
    const isAllocated = skillManager.isAllocated(nodeId);
    const baseRes = calcForAlloc(null, undefined);
    const nextSet = new Set(skillManager.allocatedIds);
    if (isAllocated) nextSet.delete(nodeId);
    else nextSet.add(nodeId);
    const nextRes = calcForAlloc(nextSet, undefined);
    const baseDps = baseRes.totalDps || 0;
    const nextDps = nextRes.totalDps || 0;
    const diff = nextDps - baseDps;
    const pct = baseDps > 0.01 ? (diff / baseDps) * 100 : 0;
    return { isAllocated, baseDps, nextDps, diff, pct };
  },
  isSkillTreeUnlocked: () => progression.isSkillTreeUnlocked(),
  shouldShowStartGuide: () =>
    Boolean(typeof endgame !== 'undefined' && endgame && !endgame.skillTreeStartGuideDone && skillManager.allocatedIds.size === 0),
  hasStargazerGuide: () =>
    Boolean(typeof endgame !== 'undefined' && endgame && endgame.hasOnboardingGuide('stargazer')),
  onSkillAllocated: () => {
    if (typeof endgame !== 'undefined' && endgame) {
      endgame.markSkillTreeStartGuideDone();
    }
    refreshBaseProgressionUI();
  },
  onStargazerSelected: () => {
    if (typeof endgame !== 'undefined' && endgame && endgame.hasOnboardingGuide('stargazer')) {
      endgame.setOnboardingGuide('stargazer', false);
    }
    refreshBaseProgressionUI();
  },
  onOpenTestModal: () => {
    if (endgameUI) endgameUI.renderTestEditors();
  },
  onCloseTree: () => {
    updateBaseMissionHighlight();
    refreshBaseProgressionUI();
  },
  onOpenTreeFromTest: () => {
    if (gameState !== 'base') {
      goToBase();
    }
    closeBaseModals();
    skillTreeUI.openSkillTree();
  },
  onUnlockAll: () => {
    progression.unlockAllProgression();
    refreshBaseProgressionUI();
    skillTreeUI.refreshUI();
  },
  onSkipToBoss: () => {
    if (gameState === 'playing' && stagePhase === 'mobs' && isBossMission(currentMission)) {
      triggerBossSequence();
    }
  },
  onFullHeal: () => {
    if (gameState === 'playing') {
      player.hp = player.maxHp;
      player.energy = player.bloodMagic ? 0 : player.maxEnergy;
      player.healsRemaining = PLAYER_CONFIG.maxHeals;
      effects.playHeal(player.x, player.y, player.maxHp);
    }
  },
  onGrantMoney: (amt) => {
    progression.addMoney(amt);
    refreshBaseProgressionUI();
    if (isShopOpen) renderShopModal();
  },
  onGrantLevel: (levels) => {
    for (let i = 0; i < levels; i++) {
      const req = progression.getXpToNext();
      if (req <= 0) break;
      const res = progression.addXp(req);
      if (res.levelsGained > 0 && gameState === 'playing') {
        player._applySkillStats(activeSkillStats, progression.getLevelHpBonus());
        player.hp = Math.min(player.maxHp, player.hp + res.hpGained);
      }
    }
    refreshBaseProgressionUI();
  },
  onGrantMods: (count) => {
    for (let i = 0; i < count; i++) {
      modManager.createModInstance();
    }
    if (isModModalOpen) renderModModal();
    if (isGarageOpen) renderGarageModal();
  },
  onResetAllData: () => {
    skillManager.resetAllData();
    progression.resetAllData();
    modManager.resetAllData();
    endgame.resetAllData();
    activeMissionKey = null;
    pendingKeyTutorialOnBase = false;
    currentMission = 1;
    baseSelection = 1;
    if (skillTreeUI.isOpen) skillTreeUI.closeSkillTree();
  hideOnboardingGuideBubble();
    goToBase();
    refreshBaseProgressionUI();
    skillTreeUI.refreshUI();
  },
  onPlayChime: (kind) => {
    effects.unlockAudio();
    if (kind === 'skill' || kind === true) {
      effects.playUiSkill();
    } else if (kind === 'unlock') {
      effects.playUiUnlock();
    } else if (kind === 'error') {
      effects.playUiError();
    } else if (kind === 'click') {
      effects.playUiClick();
    } else {
      effects.playUiCancel();
    }
  },
});

let endgameUI = null;

let _syncingDualGun = false;
let _combatRewardBatchDepth = 0;
let _baseUiDirty = false;
let _mobRewardTextBurstCount = 0;
let _mobRewardTextBurstUntil = 0;

function flushAllPendingSaves() {
  if (typeof progression.flushSave === 'function') progression.flushSave();
  if (typeof skillManager.flushSave === 'function') skillManager.flushSave();
  if (typeof endgame._flushSave === 'function' && endgame._saveTimer) endgame._flushSave();
  if (typeof modManager._flushSave === 'function' && modManager._saveTimer) modManager._flushSave();
}

function syncStatsAndUI() {
  if (_syncingDualGun) return;
  const rawSkillStats = skillManager.computeStats();
  const allowDual = Boolean(rawSkillStats && rawSkillStats.dualGunOnly);
  _syncingDualGun = true;
  try {
    endgame.enforceDualGunConstraint(allowDual);
  } finally {
    _syncingDualGun = false;
  }

  activeSkillStats = computeCombinedStats(gameState === 'playing' ? activeMissionKey : null);
  if (gameState === 'playing') {
    const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
    const enRatio = player.maxEnergy > 0 ? player.energy / player.maxEnergy : 1;
    player._applySkillStats(activeSkillStats, progression.getLevelHpBonus());
    const { mainSpec, subSpec1, subSpec2, dualSaberSpec } = getActiveWeaponSpecs();
    player.setEquippedMainWeapon(mainSpec);
    player.setEquippedWeapon(subSpec1);
    player.setEquippedWeapon2(allowDual ? subSpec2 : null);
    player.setDualSaberWeapon(dualSaberSpec, getDualSaberModStats());
    player.setWeaponModStats(getMainModStats(), getSubModStats(), getSubModStats2());
    player.hp = Math.min(player.maxHp, Math.max(1, Math.round(player.maxHp * hpRatio)));
    if (!player.bloodMagic) {
      player.energy = Math.min(player.maxEnergy, player.maxEnergy * enRatio);
    }
    _baseUiDirty = true;
  } else {
    _baseUiDirty = false;
    refreshBaseProgressionUI();
  }
  if (skillTreeUI.isOpen || skillTreeUI.isTestModalOpen) skillTreeUI.refreshUI();
  if (isGarageOpen && endgameUI) endgameUI.renderGarageModal();
  if (endgameUI && endgameUI.isPatchModalOpen && !endgameUI._suppressExternalPatchRender) {
    endgameUI.renderPatchModal();
  }
}

let _syncRafId = null;
function scheduleSyncStatsAndUI() {
  if (_combatRewardBatchDepth > 0 && gameState === 'playing') {
    _baseUiDirty = true;
    return;
  }
  if (_syncRafId !== null) return;
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 0);
  _syncRafId = raf(() => {
    _syncRafId = null;
    syncStatsAndUI();
  });
}

skillManager.onChange(() => {
  if (_combatRewardBatchDepth > 0 && gameState === 'playing') {
    _baseUiDirty = true;
    return;
  }
  scheduleSyncStatsAndUI();
  if (gameState !== 'title') {
    const newProtos = endgame.syncSkillArchiveUnlocks(skillManager);
    for (const ent of newProtos) {
      queueArchiveRecordPopup(
        ent.title,
        tr('設計図・星見記録がアーカイブへ追加されました', 'Blueprint / Stargazer record added to ARCHIVE')
      );
    }
  }
});
endgame.onChange(() => {
  if (_combatRewardBatchDepth > 0 && gameState === 'playing') {
    _baseUiDirty = true;
    return;
  }
  scheduleSyncStatsAndUI();
});
progression.onChange((_prog, reason) => {
  if (gameState === 'playing' && (_combatRewardBatchDepth > 0 || reason === 'currency' || reason === 'xp')) {
    _baseUiDirty = true;
    return;
  }
  scheduleSyncStatsAndUI();
});
modManager.onChange(() => {
  if (_combatRewardBatchDepth > 0 && gameState === 'playing') {
    _baseUiDirty = true;
    return;
  }
  if (gameState === 'playing') {
    const { dualSaberSpec } = getActiveWeaponSpecs();
    player.setDualSaberWeapon(dualSaberSpec, getDualSaberModStats());
    player.setWeaponModStats(getMainModStats(), getSubModStats(), getSubModStats2());
  }
  scheduleSyncStatsAndUI();
  if (isModModalOpen) renderModModal();
});
let gameState = 'title'; // 'title' | 'base' | 'playing' | 'victory' | 'defeat'
let titleSelection = 0;
let storyCommState = null; // { timer, maxTimer, eventId, hovered }
const archiveToastQueue = [];
let archiveToastState = null; // { timer }
let ambientTickerIdx = -1;
let ambientTickerTimer = 0;
let currentMission = 1; // 1 | 2 | 3 | 4
let baseSelection = 1; // 1..4 missions
let stagePhase = 'mobs'; // 'mobs' | 'boss_warning' | 'boss_entering' | 'boss_fight' | 'boss_dying'
let stageProgress = 0; // 0 ~ 100
let mobSpawnTimer = 0;
let bossWarningTimer = 0;
let bossWarningAlertDelay = 0;
let bossDeathSeq = null;
let missionStartIntro = null;

// フォーカスモード（ターゲット固定ロックオン）
let focusMode = false;
let lockedTarget = null;
let focusPulseTime = 0;

// リザルト選択（0: リトライ / 1: 基地に帰還）
let resultSelection = 0;

let hitstopTimer = 0;
let endScreenTimer = 0;
let endScreenStartMs = 0;
let elapsedTime = 0;
let enemyHpLagRatio = 1;
let playerHpLagRatio = 1;

// 戦術コックピット緊張演出ステート（カメラG追従・ブレイクスロー・ズームパンチ・警戒照明・HT-09コール）
const tacticalState = {
  camX: 0,
  camY: 0,
  zoomPunchTimer: 0,
  zoomPunchMax: 0.35,
  zoomPunchAmt: 0,
  zoomFocusX: GAME_CONFIG.arenaWidth * 0.5,
  zoomFocusY: GAME_CONFIG.arenaHeight * 0.5,
  breakSlowTimer: 0,
  breakSlowMax: 0.26,
  parrySlowTimer: 0,
  parrySlowMax: 0.24,
  parrySlowMinScale: 0.12,
  arenaAlertLevel: 0,
  bossPhase2Triggered: false,
  phase2ShiftTimer: 0,
  phase2ShiftDone: false,
  bossSmokeTimer: 0,
  breakReachSparkTimer: 0,
  apCriticalActive: false,
  apAlertCooldown: 0,
  enAlertCooldown: 0,
  parryStreak: 0,
  parryStreakTimer: 0,
  cockpitCalls: [],
  // 戦闘中リアルタイム字幕無線（ウィンドウなし・画面下部に文字のみ）
  combatSubtitle: null, // { speaker, text, color, timer, maxTimer, priority }
  radioCooldowns: {},
};

// 極暗パララックス背景用・固定シード軌道ダスト（弾幕視認性を邪魔しない極微細粒子）
const PARALLAX_DUST_SEEDS = Array.from({ length: 38 }, (_, i) => {
  const h1 = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  const h2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const h3 = Math.sin(i * 419.2 + 71.9) * 43758.5453;
  return {
    nx: h1 - Math.floor(h1),
    ny: h2 - Math.floor(h2),
    r: 0.9 + (h3 - Math.floor(h3)) * 1.4,
    speed: 6 + (h3 - Math.floor(h3)) * 12,
    alpha: 0.06 + (h1 - Math.floor(h1)) * 0.1,
  };
});

function resetTacticalTensionState() {
  tacticalState.camX = 0;
  tacticalState.camY = 0;
  tacticalState.zoomPunchTimer = 0;
  tacticalState.zoomPunchAmt = 0;
  tacticalState.breakSlowTimer = 0;
  tacticalState.parrySlowTimer = 0;
  tacticalState.arenaAlertLevel = 0;
  tacticalState.bossPhase2Triggered = false;
  tacticalState.phase2ShiftTimer = 0;
  tacticalState.phase2ShiftDone = false;
  tacticalState.bossSmokeTimer = 0;
  tacticalState.breakReachSparkTimer = 0;
  tacticalState.apCriticalActive = false;
  tacticalState.apAlertCooldown = 0;
  tacticalState.enAlertCooldown = 0;
  tacticalState.parryStreak = 0;
  tacticalState.parryStreakTimer = 0;
  tacticalState.cockpitCalls = [];
  tacticalState.combatSubtitle = null;
  tacticalState.radioCooldowns = {};
  if (effects && effects.audio) {
    effects.audio.setAudioMuffle(false);
  }
}

function pushCombatSubtitle(speaker, text, color = '#6ef7ff', duration = 5.2, priority = 1, isBoss = true) {
  if (!text || isTrainingMode) return false;
  const cur = tacticalState.combatSubtitle;
  if (cur && cur.priority > priority && cur.timer > 1.2) {
    return false;
  }
  tacticalState.combatSubtitle = {
    speaker: speaker || 'HT-09',
    text,
    color,
    timer: duration,
    maxTimer: duration,
    priority,
  };
  return true;
}

function isCurrentFightUber() {
  return Boolean((activeMissionKey && activeMissionKey.isUber) || (boss && boss.isUber));
}

function triggerBossCombatRadio(mode, priority = 1, duration = 5.2) {
  if (isTrainingMode || gameState !== 'playing') return false;
  const isUberFight = isCurrentFightUber();
  const cfg =
    typeof NS.getBossBattleLines === 'function'
      ? NS.getBossBattleLines(currentMission, isUberFight)
      : isUberFight
        ? NS.UBER_BOSS_BATTLE_LINES && NS.UBER_BOSS_BATTLE_LINES[currentMission]
        : NS.BOSS_BATTLE_LINES && NS.BOSS_BATTLE_LINES[currentMission];
  if (!cfg) return false;
  const pool = cfg[mode];
  if (!Array.isArray(pool) || pool.length === 0) return false;

  const cdMap = tacticalState.radioCooldowns;
  const minCd = mode === 'phase2' ? 0 : mode === 'broken' ? 7.5 : mode === 'playerHeal' ? 6.5 : 9.0;
  if (minCd > 0 && (cdMap[`boss_${mode}`] || 0) > 0) return false;

  const picked = pool[Math.floor(Math.random() * pool.length)];
  // 戦闘中に表示された全パターンをアーカイブへ自動保存（既存エントリへのセリフ追記のみならNEW通知なし）
  if (isUberFight) {
    endgame.recordSeenUberBossLine(currentMission, picked);
  } else {
    endgame.recordSeenBossLine(currentMission, picked);
  }
  const shortSpeaker = formatSpeakerShort(cfg.speaker, cfg.name || 'EXAMINER');
  const shown = pushCombatSubtitle(shortSpeaker, picked, cfg.accent || '#5cf2ff', duration, priority, true);
  if (shown && minCd > 0) {
    cdMap[`boss_${mode}`] = minCd;
  }
  return shown;
}

function triggerHt09Subtitle(key, arg = null, priority = 1, duration = 4.8) {
  if (isTrainingMode || gameState !== 'playing') return false;
  const table = typeof NS.getHt09CombatSubtitles === 'function' ? NS.getHt09CombatSubtitles() : NS.HT09_COMBAT_SUBTITLES;
  if (!table || !table[key]) return false;
  const cdMap = tacticalState.radioCooldowns;
  const minCd = key === 'heal' ? 4.5 : key === 'apCritical' ? 12.0 : 8.0;
  if ((cdMap[`ht09_${key}`] || 0) > 0) return false;

  const entry = table[key];
  const text =
    typeof entry === 'function'
      ? entry(arg)
      : Array.isArray(entry)
        ? entry[Math.floor(Math.random() * entry.length)]
        : String(entry);
  const color = key === 'apCritical' ? '#ff6b7a' : key === 'bossBreak' ? '#ffe066' : '#6ef7ff';
  const shown = pushCombatSubtitle(tr('HT-09 // 管制AI', 'HT-09 // Control AI'), text, color, duration, priority, false);
  if (shown) {
    cdMap[`ht09_${key}`] = minCd;
  }
  return shown;
}

NS.onPlayerHealed = (healsRemaining) => {
  if (isTrainingMode || gameState !== 'playing') return;
  // ボス戦中は試験官の反応かHT-09修復コールを画面下部字幕で表示
  if (stagePhase === 'boss_fight' && Math.random() < 0.65) {
    if (triggerBossCombatRadio('playerHeal', 1, 4.8)) return;
  }
  triggerHt09Subtitle('heal', healsRemaining, 1, 4.6);
};

function triggerZoomPunch(amt = 0.03, duration = 0.32, focusX = GAME_CONFIG.arenaWidth * 0.5, focusY = GAME_CONFIG.arenaHeight * 0.5) {
  const mode = userSettings.cameraMode || 'fixed';
  const zoomScale = mode === 'fixed' ? 0.52 : mode === 'subtle' ? 0.72 : 1.0;
  const scaledAmt = amt * zoomScale;
  if (scaledAmt >= tacticalState.zoomPunchAmt || tacticalState.zoomPunchTimer <= 0.04) {
    tacticalState.zoomPunchAmt = scaledAmt;
    tacticalState.zoomPunchMax = Math.max(0.1, duration);
    tacticalState.zoomPunchTimer = tacticalState.zoomPunchMax;
    tacticalState.zoomFocusX = focusX;
    tacticalState.zoomFocusY = focusY;
  }
}

function pushCockpitCall(text, color = '#6ef7ff', severity = 'info') {
  if (!text) return;
  // 直前と同一文言の連発を防止
  if (tacticalState.cockpitCalls.some((c) => c.text === text && c.timer > 0.4)) return;
  if (tacticalState.cockpitCalls.length >= 2) tacticalState.cockpitCalls.shift();
  tacticalState.cockpitCalls.push({
    text,
    color,
    timer: 1.35,
    maxTimer: 1.35,
  });
  if (effects && effects.audio) {
    effects.audio.playSystemCall(severity);
  }
}

function getBossCombinedHpRatio() {
  const units = getBossUnits();
  if (units.length === 0) return 1;
  let cur = 0;
  let max = 0;
  for (const u of units) {
    cur += Math.max(0, u.hp || 0);
    max += Math.max(1, u.maxHp || 1);
  }
  return max > 0 ? cur / max : 1;
}

function isBossUnitHeavyTelegraph(u) {
  if (!u || u.isBroken || u.hp <= 0) return null;
  const st = u.state || '';
  const ph = u.phase || '';
  if (st === 'lunge_slash' && ph === 'telegraph') return { key: 'lunge', urgency: 2, color: '#ff3b5c' };
  if (st === 'dash_slash' && ph === 'telegraph') return { key: 'dash_slash', urgency: 2, color: '#ff3b5c' };
  if (st === 'missile_barrage' && ph === 'telegraph') return { key: 'm_barrage', urgency: 1, color: '#ff9f43' };
  if ((st === 'melee_sweep' || st === 'melee_combo') && ph === 'telegraph') return { key: `${st}_${u.comboStep || 0}`, urgency: 1, color: '#ff3b5c' };
  if (st === 'beam' && (ph === 'telegraph' || ph === 'charge')) return { key: 'beam', urgency: 2, color: '#ff3b5c' };
  if (st === 'melee' && ph === 'telegraph') return { key: `melee_${u.comboStep || 0}`, urgency: 1, color: '#ff3b5c' };
  if (st === 'missiles' && ph === 'telegraph') return { key: 'missiles', urgency: 1, color: '#ff9f43' };
  if (st === 'combo4' && ph === 'telegraph') {
    // STEELの4連撃は初撃のみ警告ビープを鳴らし、2〜4撃目は視覚テレグラフのみにする
    const hitsLeft = typeof u.comboHitsLeft === 'number' ? u.comboHitsLeft : 4;
    return { key: `combo4_${hitsLeft}`, urgency: 1, color: '#ff3b5c', playBeep: hitsLeft >= 4 };
  }
  if (st === 'single_slash' && ph === 'telegraph') return { key: 'single_slash', urgency: 1, color: '#ff3b5c' };
  if (st === 'dual_dash' && ph === 'aim') return { key: 'dual_dash', urgency: 2, color: '#ff3b5c' };
  if (st === 'main1_seq' && (ph === 'beam_charge' || ph === 'missiles' || ph === 'pulses')) return { key: `ss_${ph}`, urgency: ph === 'beam_charge' ? 2 : 1, color: '#ff3b5c' };
  if (st === 'main2_combo' && ph === 'telegraph') {
    const hitsLeft = typeof u.meleeHitsLeft === 'number' ? u.meleeHitsLeft : 1;
    return {
      key: `ss_c_${hitsLeft}`,
      urgency: u.isFinisherSlash ? 2 : 1,
      color: '#ff3b5c',
      playBeep: Boolean(u.isFinisherSlash || !u._main2ComboBeeped),
    };
  }
  return null;
}

function computeNearestDangerInfo() {
  if (gameState !== 'playing') return null;
  let best = null;
  // 1. ボス強攻撃テレグラフ中なら最優先で方向を示す
  if (stagePhase === 'boss_fight' && !isTrainingMode) {
    for (const u of getBossUnits()) {
      const warn = isBossUnitHeavyTelegraph(u);
      if (warn) {
        const d = Math.hypot(u.x - player.x, u.y - player.y);
        if (!best || warn.urgency > best.urgency || (warn.urgency === best.urgency && d < best.dist)) {
          best = { angle: Math.atan2(u.y - player.y, u.x - player.x), urgency: warn.urgency, dist: d };
        }
      }
    }
  }
  if (best) return best;
  // 2. 近接ミサイル（240px以内）を検知して警告シェブロンを表示
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    if (!b || !b.alive || !b.isMissile || b.reflected) continue;
    const d = Math.hypot(b.x - player.x, b.y - player.y);
    if (d <= 240 && (!best || d < best.dist)) {
      best = { angle: Math.atan2(b.y - player.y, b.x - player.x), urgency: d < 125 ? 2 : 1, dist: d };
    }
  }
  return best;
}

const BOSS_BGM_KEYS = {
  2: 'boss_m02_sentinel',
  3: 'boss_m03_missile_man',
  5: 'boss_m05_heater',
  6: 'boss_m06_steel',
  8: 'boss_m08_twin',
  10: 'boss_m10_compressor',
  11: 'boss_m11_shooting_star',
};

function getBossBgmTrackKey() {
  const baseKey = BOSS_BGM_KEYS[currentMission];
  if (baseKey) {
    return isCurrentFightUber() ? `${baseKey}_uber` : baseKey;
  }
  return 'boss';
}

function resolveDesiredBgmTrack() {
  if (isCreditsOpen) return 'credits';
  if (isCinematicLogOpen) return 'story_log';
  if (gameState === 'title') return 'title';
  if (gameState === 'base') return 'base';
  if (gameState === 'victory') return 'result_clear';
  if (gameState === 'defeat') return 'result_fail';
  if (gameState === 'playing') {
    if (isTrainingMode) return 'silent';
    if (stagePhase === 'boss_dying' || stagePhase === 'boss_warning') return 'silent';
    if (isEndlessMission(currentMission)) return 'endless';
    // ボス着地（戦闘開始の約0.5秒前）と同時にボスBGMを先行立ち上げ
    if (stagePhase === 'boss_entering') {
      const landed = getBossUnits().some((u) => u && u.entranceLanded);
      return landed ? getBossBgmTrackKey() : 'silent';
    }
    if (stagePhase === 'boss_fight') {
      return getBossBgmTrackKey();
    }
    return 'mobs';
  }
  return 'silent';
}

function updateTacticalTension(realDt, isCombatRunning) {
  // 1. 動的BGM更新（全シーン対応・各ボス専用通常/UBER・フェーズ2切替なし・未配置曲は自動フォールバック）
  const desiredBgm = resolveDesiredBgmTrack();
  effects.audio.setBgmMode(desiredBgm);
  effects.audio.updateBgm(realDt);

  // HT-09システムコール＆戦闘中リアルタイム字幕タイマー
  for (let i = tacticalState.cockpitCalls.length - 1; i >= 0; i--) {
    tacticalState.cockpitCalls[i].timer -= realDt;
    if (tacticalState.cockpitCalls[i].timer <= 0) {
      tacticalState.cockpitCalls.splice(i, 1);
    }
  }
  if (tacticalState.combatSubtitle) {
    tacticalState.combatSubtitle.timer -= realDt;
    if (tacticalState.combatSubtitle.timer <= 0) {
      tacticalState.combatSubtitle = null;
    }
  }
  for (const k of Object.keys(tacticalState.radioCooldowns)) {
    tacticalState.radioCooldowns[k] = Math.max(0, tacticalState.radioCooldowns[k] - realDt);
  }

  if (!isCombatRunning) {
    effects.audio.setAudioMuffle(false);
    return;
  }

  if (tacticalState.apAlertCooldown > 0) tacticalState.apAlertCooldown = Math.max(0, tacticalState.apAlertCooldown - realDt);
  if (tacticalState.enAlertCooldown > 0) tacticalState.enAlertCooldown = Math.max(0, tacticalState.enAlertCooldown - realDt);
  if (tacticalState.parryStreakTimer > 0) {
    tacticalState.parryStreakTimer = Math.max(0, tacticalState.parryStreakTimer - realDt);
    if (tacticalState.parryStreakTimer <= 0) tacticalState.parryStreak = 0;
  }
  if (tacticalState.zoomPunchTimer > 0) {
    tacticalState.zoomPunchTimer = Math.max(0, tacticalState.zoomPunchTimer - realDt);
  }
  if (tacticalState.breakSlowTimer > 0) {
    tacticalState.breakSlowTimer = Math.max(0, tacticalState.breakSlowTimer - realDt);
  }
  if (tacticalState.parrySlowTimer > 0) {
    tacticalState.parrySlowTimer = Math.max(0, tacticalState.parrySlowTimer - realDt);
  }

  // 2. カメラ追従（fixed: 床完全固定で酔い防止 / subtle: ±3.5px / full: ±14pxのG追従）
  const camMode = userSettings.cameraMode || 'fixed';
  let targetCamX = 0;
  let targetCamY = 0;
  if (camMode !== 'fixed') {
    const maxCam = camMode === 'subtle' ? 3.5 : 14;
    const velScale = camMode === 'subtle' ? 0.007 : player.dodgeTimer > 0 ? 0.022 : 0.026;
    targetCamX = Math.max(-maxCam, Math.min(maxCam, (player.vx || 0) * velScale));
    targetCamY = Math.max(-maxCam, Math.min(maxCam, (player.vy || 0) * velScale));
    if (stagePhase === 'boss_fight' && boss && !isTrainingMode) {
      const bx = boss.x ?? GAME_CONFIG.arenaWidth * 0.5;
      const by = boss.y ?? GAME_CONFIG.arenaHeight * 0.5;
      const bossPull = camMode === 'subtle' ? 1.2 : 4;
      targetCamX += Math.max(-bossPull, Math.min(bossPull, (bx - player.x) * (camMode === 'subtle' ? 0.0025 : 0.008)));
      targetCamY += Math.max(-bossPull, Math.min(bossPull, (by - player.y) * (camMode === 'subtle' ? 0.0025 : 0.008)));
    }
    targetCamX = Math.max(-maxCam, Math.min(maxCam, targetCamX));
    targetCamY = Math.max(-maxCam, Math.min(maxCam, targetCamY));
  }
  const camLerp = 1 - Math.exp(-9 * realDt);
  tacticalState.camX += (targetCamX - tacticalState.camX) * camLerp;
  tacticalState.camY += (targetCamY - tacticalState.camY) * camLerp;
  if (camMode === 'fixed' && Math.hypot(tacticalState.camX, tacticalState.camY) < 0.05) {
    tacticalState.camX = 0;
    tacticalState.camY = 0;
  }

  // 3. 自機AP30%以下・EN枯渇時のコックピット警告＆音のこもり
  const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
  const isApCrit = player.hp > 0 && hpRatio <= 0.3;
  effects.audio.setAudioMuffle(isApCrit);
  if (isApCrit && !tacticalState.apCriticalActive && tacticalState.apAlertCooldown <= 0) {
    tacticalState.apAlertCooldown = 8.0;
    pushCockpitCall('HT-09 // FRAME INTEGRITY < 30%', '#ff3b5c', 'warn');
    triggerHt09Subtitle('apCritical', null, 1, 4.8);
  }
  tacticalState.apCriticalActive = isApCrit;

  if (player.lowEnergyFlashTimer > 0.25 && tacticalState.enAlertCooldown <= 0 && !player.bloodMagic) {
    tacticalState.enAlertCooldown = 5.5;
    pushCockpitCall('HT-09 // EN DEPLETED', '#fbbf24', 'warn');
  }

  // 4. ボス強攻撃の「ピピッ！」警告＋体幹残25%以下リーチスパーク＋HP50%戦局転換の呼吸
  const isBossBattle = stagePhase === 'boss_fight' && !isTrainingMode;
  let targetAlert = 0;
  if (isBossBattle) {
    const units = getBossUnits();
    let anyBreakReach = false;
    for (const u of units) {
      if (u && !u.isBroken && u.hp > 0 && u.maxPosture > 0 && u.posture > 0 && u.posture / u.maxPosture <= 0.25) {
        anyBreakReach = true;
      }
      if (u.state !== 'main2_combo') {
        u._main2ComboBeeped = false;
      }
      const warn = isBossUnitHeavyTelegraph(u);
      const sig = warn ? `${u.state}:${u.phase}:${warn.key}` : '';
      if (warn && u._lastTacticalWarnSig !== sig) {
        u._lastTacticalWarnSig = sig;
        const shouldBeep = warn.playBeep !== false;
        if (u.state === 'main2_combo' && shouldBeep) {
          u._main2ComboBeeped = true;
        }
        effects.spawnLockOnWarning(
          u.x,
          u.y,
          (u.radius || 50) + 16,
          0.42,
          warn.color,
          shouldBeep,
          warn.urgency
        );
      } else if (!warn) {
        u._lastTacticalWarnSig = '';
      }
    }

    // 体幹残25%以下（ブレイク・リーチ）：不安定な琥珀スパークが漏れ続ける
    if (anyBreakReach) {
      tacticalState.breakReachSparkTimer -= realDt;
      if (tacticalState.breakReachSparkTimer <= 0) {
        tacticalState.breakReachSparkTimer = 0.11 + Math.random() * 0.08;
        for (const u of units) {
          if (u && !u.isBroken && u.hp > 0 && u.maxPosture > 0 && u.posture > 0 && u.posture / u.maxPosture <= 0.25) {
            effects.spawnBreakReachSpark(u.x, u.y, u.radius || 48);
          }
        }
      }
    }

    // COMPRESSOR のマイン起爆カウント開始時にも軽い警告ビープ（エンドレス複数体対応）
    const activeMines =
      boss && typeof boss.getAllMines === 'function'
        ? boss.getAllMines()
        : boss && Array.isArray(boss.mines)
          ? boss.mines
          : [];
    for (const m of activeMines) {
      if (m.alive && m.triggered && !m._warnedBeep) {
        m._warnedBeep = true;
        effects.spawnLockOnWarning(m.x, m.y, (m.radius || 22) + 14, 0.36, '#38d9ff', true, 1);
      }
    }

    const bossHpRatio = getBossCombinedHpRatio();
    if (bossHpRatio <= 0.5) {
      targetAlert = tacticalState.phase2ShiftDone ? 1 : 0.45;
      if (!tacticalState.bossPhase2Triggered) {
        // 第1段階：0.32秒の収束の呼吸（静寂ダッキング＋エネルギー吸引）
        tacticalState.bossPhase2Triggered = true;
        tacticalState.phase2ShiftTimer = 0.32;
        tacticalState.phase2ShiftDone = false;
        const focusU = units.find((u) => u && u.hp > 0) || boss;
        if (focusU) {
          effects.spawnGatherParticles(focusU.x, focusU.y, 26, {
            color: '#ff6b4a',
            secondaryColor: '#ffe066',
            radiusMin: 56,
            radiusMax: 145,
            lifeMin: 0.22,
            lifeMax: 0.34,
            size: 3.4,
          });
        }
        effects.audio.playPhaseShiftCharge();
        pushCockpitCall('HT-09 // TARGET OUTPUT SPIKE', '#ff6b4a', 'warn');
      } else if (!tacticalState.phase2ShiftDone) {
        tacticalState.phase2ShiftTimer -= realDt;
        if (tacticalState.phase2ShiftTimer <= 0) {
          // 第2段階：非ダメージ衝撃波で周囲の敵弾を優しく吹き消し、一呼吸置いてフェーズ2へ！
          tacticalState.phase2ShiftDone = true;
          const focusU = units.find((u) => u && u.hp > 0) || boss;
          const fx = focusU ? focusU.x : GAME_CONFIG.arenaWidth * 0.5;
          const fy = focusU ? focusU.y : GAME_CONFIG.arenaHeight * 0.5;
          effects.spawnRing(fx, fy, 18, 290, '#ff6b4a', 6.5, 0.38);
          effects.spawnRing(fx, fy, 12, 210, '#ffe066', 3.5, 0.28);
          effects.addFlash('#ff4757', 0.16, 0.24);
          effects.addDirectionalKick(Math.atan2(player.y - fy, player.x - fx), 6.2);
          triggerZoomPunch(0.036, 0.34, fx, fy);
          effects.audio.playPhaseShiftWave();
          // 敵弾・ミサイルを非ダメージ衝撃波で綺麗に散らす（視認性リセット＆難易度上昇ゼロ）
          for (let bi = bullets.length - 1; bi >= 0; bi--) {
            const eb = bullets[bi];
            if (eb && eb.owner === 'enemy' && eb.alive) {
              effects.spawnSparks(eb.x, eb.y, 3, {
                color: '#ffb347',
                secondaryColor: '#ffffff',
                speedMin: 80,
                speedMax: 200,
                lifeMin: 0.08,
                lifeMax: 0.16,
                length: 8,
                width: 1.8,
              });
              bullets.splice(bi, 1);
            }
          }
          if (!triggerBossCombatRadio('phase2', 3, 5.8)) {
            triggerHt09Subtitle('phase2', null, 2, 5.0);
          }
        }
      }
      // ボスHP50%以下：断続的な黒煙＆電気スパーク（床の焦げ跡はなし）
      tacticalState.bossSmokeTimer -= realDt;
      if (tacticalState.bossSmokeTimer <= 0) {
        tacticalState.bossSmokeTimer = 0.16 + Math.random() * 0.14;
        for (const u of units) {
          if (u && u.hp > 0 && u.hp / Math.max(1, u.maxHp) <= 0.55) {
            effects.spawnBossDamageSmoke(u.x, u.y, u.radius || 48);
          }
        }
      }
    }
  }
  const alertLerp = 1 - Math.exp(-3.2 * realDt);
  tacticalState.arenaAlertLevel += (targetAlert - tacticalState.arenaAlertLevel) * alertLerp;
}

const stats = {
  mobsDefeated: 0,
  meleeParries: 0,
  bulletDeflects: 0,
  breaks: 0,
  levelsGained: 0,
  modsDropped: 0,
  moneyGained: 0,
};

// キーボード＆マウス入力状態
const keys = new Set();
const inputState = {
  mouseX: GAME_CONFIG.enemyStartX,
  mouseY: GAME_CONFIG.enemyStartY,
  useStickAim: false,
  stickAimAngle: 0,
  shieldHeld: false,
  shieldPressed: false,
  saberPressed: false,
  saberHeld: false,
  dodgePressed: false,
  healPressed: false,
  subWeaponPressed: false,
  subWeaponHeld: false,
};

// ゲームパッド入力状態（エッジ検出・UIナビゲーション用）
const padState = {
  connected: false,
  prevDodge: false,
  prevSaber: false,
  prevShield: false,
  prevHeal: false,
  prevFocus: false,
  prevConfirm: false,
  prevStart: false,
  prevSubWeapon: false,
  prevNavX: 0,
  prevNavY: 0,
  prevButtons: [],
  navHoldDirX: 0,
  navHoldDirY: 0,
  navRepeatTimer: 0,
  dpadHoldX: 0,
  dpadHoldY: 0,
  dpadRepeatTimer: 0,
  uiActive: false,
  focusedEl: null,
  focusAnchor: null,
  lastContainerId: '',
};

// ============================================================
// Canvasリサイズ（アスペクト比維持 + DPR対応）
// ============================================================
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_CONFIG.arenaWidth * dpr;
  canvas.height = GAME_CONFIG.arenaHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (arenaWrap) {
    const availW = Math.max(1, arenaWrap.clientWidth);
    const availH = Math.max(1, arenaWrap.clientHeight);
    const scale = Math.min(availW / GAME_CONFIG.arenaWidth, availH / GAME_CONFIG.arenaHeight);
    canvas.style.width = `${Math.floor(GAME_CONFIG.arenaWidth * scale)}px`;
    canvas.style.height = `${Math.floor(GAME_CONFIG.arenaHeight * scale)}px`;
  }
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function clientToArena(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: inputState.mouseX, y: inputState.mouseY };
  }
  return {
    x: ((clientX - rect.left) / rect.width) * GAME_CONFIG.arenaWidth,
    y: ((clientY - rect.top) / rect.height) * GAME_CONFIG.arenaHeight,
  };
}

// ============================================================
// 敵管理・固定ロックオン判定
// ============================================================
function isTargetAlive(target) {
  if (!target) return false;
  if (target.isAnomalyElite) {
    return target === randomEventState.anomalyElite && target.alive === true && target.hp > 0;
  }
  if (isBossEntity(target)) {
    return (stagePhase === 'boss_entering' || stagePhase === 'boss_fight') && target.hp > 0 && target.alive !== false;
  }
  if (target === destructibleTarget) {
    return currentMission === 4 && target.alive === true;
  }
  return stagePhase === 'mobs' && target.alive === true;
}

function getTargetableEnemies() {
  const list = [];
  if (stagePhase === 'mobs') {
    for (const m of mobs) {
      if (m.alive) list.push(m);
    }
    if (currentMission === 4 && destructibleTarget && destructibleTarget.alive) {
      list.push(destructibleTarget);
    }
  } else if (stagePhase === 'boss_entering' || stagePhase === 'boss_fight') {
    for (const bu of getBossUnits()) {
      list.push(bu);
    }
  }
  if (randomEventState.anomalyElite && randomEventState.anomalyElite.alive) {
    list.push(randomEventState.anomalyElite);
  }
  return list;
}

// ============================================================
// ランクI以降 戦闘中ランダムイベント（マイルストーン達成で種類と数が段階解放）
// ============================================================
const randomEventState = {
  overdriveActive: false,
  overdriveStacks: 0,
  beacon: null, // { x, y, radius, charge, chargeTime, life, maxLife, pulse }
  beaconRemainingPlanned: 0,
  beaconNextTime: 8.5,
  beaconNextProgress: 30,
  anomalyElite: null,
  anomalyTimer: 0,
  anomalyMaxTimer: 20.0,
  anomalyRemainingPlanned: 0,
  anomalyNextTime: 11.5,
  anomalyNextProgress: 42,
  anomalyCooldown: 0,
  anomalyAllowedKinds: [],
  anomalyForcedKind: null,
};

function resetRandomEvents(rank = 0) {
  randomEventState.overdriveActive = false;
  randomEventState.overdriveStacks = 0;
  randomEventState.beacon = null;
  randomEventState.beaconRemainingPlanned = 0;
  randomEventState.anomalyElite = null;
  randomEventState.anomalyTimer = 0;
  randomEventState.anomalyRemainingPlanned = 0;
  randomEventState.anomalyCooldown = 0;
  randomEventState.anomalyAllowedKinds = [];
  randomEventState.anomalyForcedKind = null;

  const eligible = rank >= 1 && !isTrainingMode;
  if (!eligible) return;

  // マイルストーン達成度に応じてランダムイベントの種類と出現数を段階解放（低頻度・高リターン：従来の約1/3の出現率）
  const msBonus = endgame.getMilestoneBonuses();
  const maxBeacons = msBonus.overdriveMaxCount || 0;
  if (maxBeacons > 0) {
    let planned = 0;
    for (let i = 0; i < maxBeacons; i++) {
      if (Math.random() < (i === 0 ? 0.21 : 0.16)) planned += 1;
    }
    randomEventState.beaconRemainingPlanned = planned;
  }

  const allowedKinds = [];
  if (msBonus.anomalyBugUnlocked) allowedKinds.push('bug');
  if (msBonus.anomalyErrorUnlocked) allowedKinds.push('error');
  randomEventState.anomalyAllowedKinds = allowedKinds;
  const maxAnomalies = allowedKinds.length > 0 ? Math.max(1, msBonus.anomalyMaxCount || 1) : 0;
  if (maxAnomalies > 0) {
    let planned = 0;
    for (let i = 0; i < maxAnomalies; i++) {
      if (Math.random() < (i === 0 ? 0.21 : i === 1 ? 0.17 : 0.15)) planned += 1;
    }
    randomEventState.anomalyRemainingPlanned = planned;
  }

  randomEventState.beaconNextProgress = 24 + Math.random() * 20;
  randomEventState.beaconNextTime = isSurvivalMission(currentMission) ? 5.5 + Math.random() * 3.5 : 6.5 + Math.random() * 4.5;
  randomEventState.anomalyNextProgress = 34 + Math.random() * 20;
  randomEventState.anomalyNextTime = isSurvivalMission(currentMission) ? 6.0 + Math.random() * 2.5 : 9.0 + Math.random() * 5.0;
  if (randomEventState.beaconRemainingPlanned > 0 && randomEventState.anomalyRemainingPlanned > 0) {
    if (Math.abs(randomEventState.anomalyNextTime - randomEventState.beaconNextTime) < 4.5) {
      randomEventState.anomalyNextTime = randomEventState.beaconNextTime + 5.0;
    }
  }
}

function pickSafeEventPosition(minDistFromPlayer = 200) {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  let tx = 160 + Math.random() * (w - 320);
  let ty = 130 + Math.random() * (h - 260);
  for (let tries = 0; tries < 14; tries++) {
    const cx = 150 + Math.random() * (w - 300);
    const cy = 120 + Math.random() * (h - 240);
    if (Math.hypot(cx - player.x, cy - player.y) >= minDistFromPlayer) {
      tx = cx;
      ty = cy;
      break;
    }
  }
  return { x: tx, y: ty };
}

function spawnOverdriveBeacon() {
  if (randomEventState.beacon || isTrainingMode) return false;
  const pos = pickSafeEventPosition(185);
  randomEventState.beacon = {
    x: pos.x,
    y: pos.y,
    radius: 86,
    charge: 0,
    chargeTime: 0.8,
    life: 24.0,
    maxLife: 24.0,
    pulse: 0,
  };
  effects.spawnRing(pos.x, pos.y, 12, 112, '#f97316', 4.5, 0.34);
  effects.audio.playBeaconAppear();
  pushCockpitCall('HT-09 // OVERDRIVE BEACON DETECTED', '#f97316', 'info');
  pushCombatSubtitle(
    tr('HT-09 // 管制AI', 'HT-09 // Control AI'),
    tr(
      'オーバードライブ・ビーコンを検知。接近・起動で敵機狂暴化と引き換えに装備・パッチ・キードロップ率が大幅に増幅する。',
      'Overdrive Beacon detected. Approach and activate to enrage hostiles in exchange for massively boosted Equipment, Patch, and Key drop rates.'
    ),
    '#fb923c',
    5.6,
    2,
    false
  );
  pushEventBanner(
    tr('⚡ OVERDRIVE BEACON 出現', '⚡ OVERDRIVE BEACON DETECTED'),
    tr('範囲内に0.8秒留まると任意起動', 'Stay inside for 0.8s to activate'),
    '#f97316'
  );
  return true;
}

function activateOverdrive() {
  const bx = randomEventState.beacon ? randomEventState.beacon.x : player.x;
  const by = randomEventState.beacon ? randomEventState.beacon.y : player.y;
  randomEventState.overdriveActive = true;
  randomEventState.overdriveStacks += 1;
  const stacks = randomEventState.overdriveStacks;
  randomEventState.beacon = null;

  // 以降のスポーン＆ドロップ倍率を狂暴化＋高リターンへ更新（出現率1/3に伴い報酬ボーナスを3倍相当へ引き上げ・2基目でさらに重ね掛け）
  const hpMul = stacks === 1 ? 1.3 : 1.24;
  const dmgMul = stacks === 1 ? 1.25 : 1.2;
  const posMul = stacks === 1 ? 1.25 : 1.2;
  const eqMul = stacks === 1 ? 4.0 : 2.0;
  const paMul = stacks === 1 ? 5.0 : 2.2;
  if (activeDiffScaling) {
    activeDiffScaling = {
      ...activeDiffScaling,
      hpMult: (activeDiffScaling.hpMult || 1) * hpMul,
      damageMult: (activeDiffScaling.damageMult || 1) * dmgMul,
      postureMult: (activeDiffScaling.postureMult || 1) * posMul,
      equipDropMult: (activeDiffScaling.equipDropMult || 1) * eqMul,
      patchDropMult: (activeDiffScaling.patchDropMult || 1) * paMul,
      overdriveActive: true,
      overdriveStacks: stacks,
    };
  }

  // すでに場に出現済みの雑魚・ボスにも狂暴化（HP/攻撃/体幹UP）を即座に適用
  const boostUnit = (u) => {
    if (!u || (u._overdriveBoostLevel || 0) >= stacks) return;
    u._overdriveBoostLevel = stacks;
    if (Number.isFinite(u.maxHp) && u.maxHp > 0) {
      u.maxHp = Math.round(u.maxHp * hpMul);
      if (Number.isFinite(u.hp) && u.hp > 0) u.hp = Math.round(u.hp * hpMul);
    }
    if (Number.isFinite(u.damageMult)) {
      u.damageMult *= dmgMul;
    }
    if (Number.isFinite(u.maxPosture) && u.maxPosture > 0) {
      u.maxPosture = Math.round(u.maxPosture * posMul);
      if (Number.isFinite(u.posture) && !u.isBroken) u.posture = Math.round(u.posture * posMul);
    }
  };
  for (const m of mobs) boostUnit(m);
  if (boss) {
    boostUnit(boss);
    for (const bu of getBossUnits()) boostUnit(bu);
  }
  if (randomEventState.anomalyElite) boostUnit(randomEventState.anomalyElite);

  effects.spawnRing(bx, by, 14, 240, '#f97316', 7, 0.42);
  effects.spawnRing(bx, by, 10, 175, '#ffe066', 4, 0.3);
  effects.addFlash('#f97316', 0.2, 0.24);
  effects.addDirectionalKick(Math.atan2(player.y - by, player.x - bx), 5.6);
  effects.audio.playOverdriveActivate();
  const stackTag = stacks > 1 ? ` x${stacks}` : '';
  pushCockpitCall(`HT-09 // OVERDRIVE${stackTag} ACTIVE — HOSTILES ENRAGED`, '#f97316', 'warn');
  pushCombatSubtitle(
    tr('HT-09 // 管制AI', 'HT-09 // Control AI'),
    stacks > 1
      ? tr('オーバードライブ第{0}段階へ突入。敵機の狂暴化がさらに加速――報酬抽出率が極限領域へ到達する。', 'Overdrive Stage {0} engaged. Hostile enrage intensifies — reward extraction reaches extreme levels.', [stacks])
      : tr(
          'オーバードライブ起動。全敵機の出力・速度・耐久が暴走状態へ移行――装備・パッチ・キードロップ抽出率を最大化する。',
          'Overdrive activated. All hostiles enter runaway output, speed, and durability — maximizing Equipment, Patch, and Key extraction.'
        ),
    '#f97316',
    5.4,
    2,
    false
  );
  pushEventBanner(
    `⚡ OVERDRIVE${stackTag} ACTIVE`,
    tr(
      '敵狂暴化（速度・攻撃・耐久UP） ／ 装備・パッチ・キードロップ率大幅UP',
      'Hostiles Enraged (Speed / DMG / HP UP)  |  Equip / Patch / Key Drop Rate UP'
    ),
    '#f97316'
  );
}

function spawnAnomalyElite(forceKind = null) {
  if (randomEventState.anomalyElite || isTrainingMode) return false;
  const pos = pickSafeEventPosition(230);
  const pool =
    randomEventState.anomalyAllowedKinds.length > 0
      ? randomEventState.anomalyAllowedKinds
      : ['bug', 'error'];
  const kind = forceKind || pool[Math.floor(Math.random() * pool.length)];
  const elite = kind === 'error' ? new ErrorElite(pos.x, pos.y) : new BugElite(pos.x, pos.y);
  randomEventState.anomalyElite = elite;
  randomEventState.anomalyTimer = 20.0;
  randomEventState.anomalyMaxTimer = 20.0;

  effects.spawnRing(pos.x, pos.y, 14, 130, elite.accent, 5.5, 0.36);
  effects.spawnSparks(pos.x, pos.y, 24, {
    color: elite.accent,
    secondaryColor: '#ffffff',
    speedMin: 140,
    speedMax: 420,
    spread: Math.PI * 2,
    lifeMin: 0.14,
    lifeMax: 0.32,
    length: 14,
    width: 2.5,
  });
  effects.addFlash(elite.accent, 0.16, 0.22);
  effects.audio.playAnomalyWarning();
  pushCockpitCall(`HT-09 // ANOMALY INTRUSION: ${elite.displayName}`, elite.accent, 'warn');
  pushCombatSubtitle(
    'HT-09 // ANOMALY ALERT',
    kind === 'error'
      ? tr(
          '致命的エラー機「ERR-500」が乱入。20秒以内に排除せよ――大規模パルス後の空間転移に警戒。',
          'Critical error unit "ERR-500" intruding. Eliminate within 20s — watch for spatial warp after its massive pulse.'
        )
      : tr(
          '異常グリッチ機「BUG-404」が乱入。20秒以内に排除せよ――散弾と距離離脱に警戒。',
          'Anomaly glitch unit "BUG-404" intruding. Eliminate within 20s — watch for scatter fire and evasive retreats.'
        ),
    elite.accent,
    5.6,
    3,
    false
  );
  pushEventBanner(
    `⚠ ANOMALY INTRUSION // ${elite.displayName}`,
    tr(
      '20秒以内に撃破でパッチ確定＋高額ゴールド＋高ティア装備複数',
      'Defeat within 20s for guaranteed Patches + Heavy Gold + Multiple High-Tier Equips'
    ),
    elite.accent
  );
  return true;
}

function onAnomalyEliteDefeated(elite) {
  if (!elite || elite._purgedHandled) return;
  elite._purgedHandled = true;
  elite.alive = false;
  if (randomEventState.anomalyElite === elite) {
    randomEventState.anomalyElite = null;
    randomEventState.anomalyCooldown = 6.5;
  }

  const x = elite.x;
  const y = elite.y;
  const activeRank = Math.max(1, activeMissionKey ? activeMissionKey.rank : 1);
  const msBonus = endgame.getMilestoneBonuses();
  const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
  const goldMult = (activeDiffScaling?.goldGainMult || 1) * (1 + (msBonus.goldGainPct || 0) / 100);

  // 高額ゴールド（低頻度・3倍報酬バランス）
  const bonusGold = Math.max(1050, Math.round((1260 + activeRank * 420) * rMult * goldMult));
  progression.addMoney(bonusGold);
  stats.moneyGained += bonusGold;
  runLoot.moneyGained += bonusGold;

  // パッチ確定＋高ティア装備複数（報酬率に応じてスケール・従来の3倍量）
  const dropRes = endgame.rollAnomalyPurgeDrops(activeRank, activeDiffScaling);
  let keptEquips = 0;
  let soldEquipsGold = 0;
  const keptEquipNames = [];
  dropRes.equips.forEach((eq) => {
    const sold = endgame.tryAutoSellDroppedEquipment(eq, progression);
    if (sold.sold) {
      soldEquipsGold += sold.gold;
      stats.moneyGained += sold.gold;
      runLoot.moneyGained += sold.gold;
      runLoot.autoSoldGold += sold.gold;
      runLoot.autoSoldCount += 1;
      return;
    }
    keptEquips += 1;
    runLoot.equips.push(eq);
    keptEquipNames.push(endgame.getEquipmentDisplayName(eq));
  });
  keptEquipNames.slice(0, 4).forEach((disp, idx) => {
    effects.spawnFloatingText(x, y - 52 - idx * 18, `${disp}`, '#fbbf24', 1.08, 1.25);
  });
  if (keptEquipNames.length > 4) {
    effects.spawnFloatingText(
      x,
      y - 52 - 4 * 18,
      tr('ほか高ティア装備 +{0}', '+{0} more High-Tier Equips', [keptEquipNames.length - 4]),
      '#fde047',
      1.08,
      1.25
    );
  }
  const patchCounts = new Map();
  dropRes.patches.forEach((pId) => {
    runLoot.patches.push(pId);
    patchCounts.set(pId, (patchCounts.get(pId) || 0) + 1);
  });
  let pRow = 0;
  patchCounts.forEach((cnt, pId) => {
    const pDef = NS.PATCH_CATALOG && NS.PATCH_CATALOG[pId];
    if (pDef) {
      const pName = getLocalizedPatchName(pId, pDef.name);
      effects.spawnFloatingText(x + 28, y - 34 - pRow * 17, `${pDef.icon} ${pName}${cnt > 1 ? ` ×${cnt}` : ''}`, pDef.color, 1.05, 1.2);
      pRow += 1;
    }
  });

  // 浄化エフェクト＆SE＆バナー
  effects.spawnRing(x, y, 16, 170, '#ffe066', 7, 0.42);
  effects.spawnRing(x, y, 10, 120, elite.accent || '#e879f9', 4.5, 0.3);
  effects.spawnSparks(x, y, 36, {
    color: '#ffe066',
    secondaryColor: elite.accent || '#e879f9',
    speedMin: 160,
    speedMax: 580,
    spread: Math.PI * 2,
    lifeMin: 0.18,
    lifeMax: 0.45,
    length: 18,
    width: 3.0,
  });
  effects.addFlash('#ffe066', 0.22, 0.24);
  effects.addDirectionalKick(Math.atan2(player.y - y, player.x - x), 5.8);
  effects.audio.playAnomalyPurge();
  triggerHitstop(0.085);

  const equipText =
    keptEquips > 0 && soldEquipsGold > 0
      ? tr('高ティア装備×{0}（フィルター売却+${1}）', 'High-Tier Equip ×{0} (Filter Sold +${1})', [keptEquips, soldEquipsGold.toLocaleString()])
      : keptEquips > 0
        ? tr('高ティア装備×{0}', 'High-Tier Equip ×{0}', [keptEquips])
        : tr('高ティア装備（全自動売却 +${0}）', 'High-Tier Equip (All Auto-Sold +${0})', [soldEquipsGold.toLocaleString()]);
  pushEventBanner(
    tr('ANOMALY PURGED // {0} 排除', 'ANOMALY PURGED // {0}', [elite.displayName]),
    tr('+${0} ／ パッチ×{1} ／ {2}', '+${0}  |  Patch ×{1}  |  {2}', [bonusGold.toLocaleString(), dropRes.patches.length, equipText]),
    '#ffe066'
  );
  pushCockpitCall('HT-09 // ANOMALY PURGED — BOUNTY SECURED', '#ffe066', 'break');
}

function updateRandomEvents(dt, enemyDt) {
  if (isTrainingMode || gameState !== 'playing') return;
  // UBERミッションではランダムイベントは発生しない
  if (activeMissionKey && activeMissionKey.isUber) return;
  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
  if (activeRank < 1) return;

  const isFightPhase = stagePhase === 'mobs' || stagePhase === 'boss_fight';
  const progressMet = (thrProgress, thrTime) => {
    if (stagePhase === 'boss_fight' && currentMission === 11) {
      return getBossCombinedHpRatio() <= (thrProgress > 40 ? 0.72 : 0.85) || elapsedTime >= thrTime;
    }
    if (isSurvivalMission(currentMission)) {
      return survivalElapsed >= thrTime;
    }
    if (isDestructionMission(currentMission)) {
      return targetsDestroyed >= 2 || elapsedTime >= thrTime;
    }
    if (isCaptureMission(currentMission)) {
      return zonesCaptured >= 1 || elapsedTime >= thrTime;
    }
    return stageProgress >= thrProgress || elapsedTime >= thrTime;
  };

  // 1. オーバードライブ・ビーコン出現＆起動進行（マイルストーンで最大2基まで段階拡張）
  if (
    isFightPhase &&
    randomEventState.beaconRemainingPlanned > 0 &&
    !randomEventState.beacon &&
    progressMet(randomEventState.beaconNextProgress, randomEventState.beaconNextTime)
  ) {
    if (spawnOverdriveBeacon()) {
      randomEventState.beaconRemainingPlanned -= 1;
      randomEventState.beaconNextTime = elapsedTime + 11.0 + Math.random() * 5.0;
      randomEventState.beaconNextProgress = Math.min(95, stageProgress + 28);
    }
  }

  if (randomEventState.beacon) {
    const b = randomEventState.beacon;
    b.pulse += dt * 4.5;
    const dist = Math.hypot(player.x - b.x, player.y - b.y);
    if (dist <= b.radius) {
      b.charge += dt;
      if (b.charge >= b.chargeTime) {
        activateOverdrive();
      }
    } else {
      b.charge = Math.max(0, b.charge - dt * 0.45);
      b.life -= dt;
      if (b.life <= 0) {
        effects.spawnRing(b.x, b.y, b.radius * 0.5, 6, '#94a3b8', 2.5, 0.24);
        randomEventState.beacon = null;
      }
    }
  }

  // 2. 異常フレーム乱入（BUG-404 / ERR-500）出現＆20秒タイムリミット更新（マイルストーンで種類＆最大3体まで拡張）
  if (randomEventState.anomalyCooldown > 0) {
    randomEventState.anomalyCooldown = Math.max(0, randomEventState.anomalyCooldown - dt);
  }
  if (
    isFightPhase &&
    randomEventState.anomalyRemainingPlanned > 0 &&
    !randomEventState.anomalyElite &&
    randomEventState.anomalyCooldown <= 0 &&
    progressMet(randomEventState.anomalyNextProgress, randomEventState.anomalyNextTime)
  ) {
    if (spawnAnomalyElite(randomEventState.anomalyForcedKind)) {
      randomEventState.anomalyRemainingPlanned -= 1;
      randomEventState.anomalyNextTime = elapsedTime + 12.0 + Math.random() * 5.0;
      randomEventState.anomalyNextProgress = Math.min(95, stageProgress + 24);
    }
  }

  if (randomEventState.anomalyElite) {
    const elite = randomEventState.anomalyElite;
    if (!elite.alive || elite.hp <= 0) {
      onAnomalyEliteDefeated(elite);
      return;
    }
    randomEventState.anomalyTimer -= dt;
    if (randomEventState.anomalyTimer <= 0) {
      // 20秒経過で撤退（ペナルティなし）
      effects.spawnRing(elite.x, elite.y, elite.radius + 18, 6, elite.accent, 3.5, 0.28);
      effects.spawnSparks(elite.x, elite.y, 14, {
        color: elite.accent,
        secondaryColor: '#94a3b8',
        speedMin: 80,
        speedMax: 240,
        spread: Math.PI * 2,
        lifeMin: 0.12,
        lifeMax: 0.26,
        length: 10,
        width: 2.0,
      });
      effects.audio.playAnomalyEscape();
      pushCockpitCall(`HT-09 // ${elite.displayName} SIGNAL LOST`, '#94a3b8', 'info');
      pushEventBanner(
        tr('ANOMALY ESCAPED // {0} 撤退', 'ANOMALY ESCAPED // {0}', [elite.displayName]),
        tr('時間切れにより異常フレームが空間離脱', 'Time expired — anomaly frame warped out'),
        '#94a3b8'
      );
      elite.alive = false;
      randomEventState.anomalyElite = null;
      randomEventState.anomalyCooldown = 6.5;
      return;
    }

    elite.update(enemyDt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
    tickEntityBodyBump(elite, dt, true);
    resolveBodySeparationWith(elite, true);

    // ERR-500 大規模電磁パルス判定（パリィ・ガード・回避無敵・距離離脱で対処可能）
    if (typeof elite.consumePendingPulse === 'function') {
      const pulse = elite.consumePendingPulse();
      if (pulse && player.hp > 0) {
        const d = Math.hypot(player.x - pulse.x, player.y - pulse.y);
        if (d <= pulse.radius + player.radius) {
          const res = player.resolveIncomingAttack(
            pulse.x,
            pulse.y,
            pulse.damage,
            'bullet',
            effects,
            null,
            true
          );
          if (res.outcome === 'parry') {
            effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
            stats.bulletDeflects += 1;
            triggerParrySlow(0.16, 0.20);
            elite.applyPostureDamage(24, effects);
          } else if (res.outcome === 'guard') {
            effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
          } else if (res.outcome === 'guard_break') {
            triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
          } else if (res.outcome === 'hit') {
            effects.playHitPlayer(player.x, player.y, Math.atan2(player.y - pulse.y, player.x - pulse.x));
            triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
          }
        }
      }
    }
  }
}

function drawOverdriveBeacon(ctx) {
  const b = randomEventState.beacon;
  if (!b) return;
  const chargeRatio = Math.max(0, Math.min(1, b.charge / b.chargeTime));
  const inside = Math.hypot(player.x - b.x, player.y - b.y) <= b.radius;
  const pulse = 0.72 + 0.28 * Math.sin(b.pulse);

  ctx.save();
  ctx.translate(b.x, b.y);

  // 起動エリア円
  ctx.fillStyle = inside ? `rgba(249, 115, 22, ${0.14 + chargeRatio * 0.16})` : `rgba(249, 115, 22, ${0.07 * pulse})`;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = inside ? '#fbbf24' : `rgba(249, 115, 22, ${0.65 * pulse})`;
  ctx.lineWidth = inside ? 2.8 : 2.0;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // チャージ進捗リング
  if (chargeRatio > 0.01) {
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * chargeRatio);
    ctx.stroke();
  }

  // 中心の戦術ビーコン端末
  ctx.save();
  ctx.rotate(b.pulse * 0.45);
  ctx.fillStyle = '#2a1208';
  ctx.strokeStyle = inside ? '#ffe066' : '#f97316';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(13, 0);
  ctx.lineTo(0, 15);
  ctx.lineTo(-13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = inside ? '#ffffff' : '#fb923c';
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '900 10px Consolas, "Segoe UI", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = inside ? '#ffe066' : '#fdba74';
  ctx.fillText(
    inside ? `OVERDRIVE CHARGING ${Math.round(chargeRatio * 100)}%` : '⚡ OVERDRIVE BEACON',
    0,
    -b.radius - 10
  );
  ctx.restore();
}

function drawRandomEventHudOverlay() {
  if (gameState !== 'playing') return;
  const w = GAME_CONFIG.arenaWidth;

  // 1. オーバードライブ発動中バッジ（画面右上）
  if (randomEventState.overdriveActive) {
    const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * 7);
    ctx.save();
    const bw = 186;
    const bh = 24;
    const bx = w - bw - 18;
    const by = 40;
    ctx.fillStyle = 'rgba(28, 10, 6, 0.84)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = `rgba(249, 115, 22, ${0.7 + 0.3 * pulse})`;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#fb923c';
    ctx.font = '900 11px Consolas, "Segoe UI", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `⚡ OVERDRIVE${randomEventState.overdriveStacks > 1 ? ` x${randomEventState.overdriveStacks}` : ''} // DROP UP`,
      bx + bw * 0.5,
      by + bh * 0.5 + 0.5
    );
    ctx.restore();
  }

  // 2. 異常フレーム乱入20秒カウントダウン＆HPバー（上部中央）
  const elite = randomEventState.anomalyElite;
  if (elite && elite.alive) {
    const bw = 310;
    const bh = 36;
    const bx = (w - bw) * 0.5;
    const by = stagePhase === 'boss_fight' ? 62 : 20;
    const timeR = Math.max(0, Math.min(1, randomEventState.anomalyTimer / Math.max(1, randomEventState.anomalyMaxTimer)));
    const hpR = Math.max(0, Math.min(1, elite.hp / Math.max(1, elite.maxHp)));
    const urgent = randomEventState.anomalyTimer <= 5.0;

    ctx.save();
    ctx.fillStyle = 'rgba(12, 10, 22, 0.86)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = urgent ? '#ff4757' : elite.accent;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, by, bw, bh);

    ctx.font = '900 11px Consolas, "Segoe UI", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = elite.accent;
    ctx.fillText(`⚠ ${elite.displayName}`, bx + 10, by + 11);

    ctx.textAlign = 'right';
    ctx.fillStyle = urgent ? '#ff6b7a' : '#ffe066';
    ctx.fillText(`${Math.max(0, randomEventState.anomalyTimer).toFixed(1)}s`, bx + bw - 10, by + 11);

    // HPバー
    const barX = bx + 10;
    const barW = bw - 20;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(barX, by + 20, barW, 5);
    ctx.fillStyle = elite.accent;
    ctx.fillRect(barX, by + 20, barW * hpR, 5);

    // 残り時間バー
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(barX, by + 28, barW, 3);
    ctx.fillStyle = urgent ? '#ff4757' : '#ffe066';
    ctx.fillRect(barX, by + 28, barW * timeR, 3);
    ctx.restore();
  }
}

function findNearestEnemy() {
  const list = getTargetableEnemies();
  let best = null;
  let bestDistSq = Infinity;
  for (const e of list) {
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = e;
    }
  }
  return best;
}

function toggleFocusMode() {
  focusMode = !focusMode;
  if (focusMode) {
    // ONにした瞬間に一番近い敵へ固定ロックオン
    lockedTarget = findNearestEnemy();
  } else {
    lockedTarget = null;
  }
  effects.playFocusToggle(focusMode);
}

// ============================================================
// 雑魚敵スポーン（画面外から飛来／侵入・同時最大2体）
// ============================================================
function randomOffscreenPoint() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const margin = 48;
  const edge = Math.floor(Math.random() * 4);
  if (edge === 0) return { x: w + margin, y: 80 + Math.random() * (h - 160) };
  if (edge === 1) return { x: -margin, y: 80 + Math.random() * (h - 160) };
  if (edge === 2) return { x: 120 + Math.random() * (w - 240), y: -margin };
  return { x: 120 + Math.random() * (w - 240), y: h + margin };
}

function getNonAnnihilationMobCap() {
  const extra = activeDiffScaling ? activeDiffScaling.extraConcurrentMobs : 0;
  // M1殲滅以外のミッション（占領・破壊・耐久・ボス前哨戦）は敵数を控えめに抑制
  return Math.max(3, 3 + Math.min(7, Math.floor(extra * 0.3)));
}

function getAnnihilationMobCap() {
  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
  // ランク0は初期装備で戦うため同時上限を6体に制限。ランク1以降は大群戦（上限なし）
  return activeRank >= 1 ? Infinity : 6;
}

function canSpawnMobMissile() {
  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
  // ランク1以降は全ミッションでミサイル雑魚が出現。ランク0はM3(ミサイルマン)以降のM4から解禁
  return activeRank >= 1 || currentMission >= 4;
}

function spawnMob(forceKind = null) {
  // M1（殲滅）はランク0で6体上限、ランク1以降は同時上限なし
  const limit = isAnnihilationMission(currentMission) ? getAnnihilationMobCap() : getNonAnnihilationMobCap();
  if (mobs.filter((m) => m.alive).length >= limit) return;

  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const start = randomOffscreenPoint();
  const allowMissile = canSpawnMobMissile();
  let kind = forceKind;
  if (kind === 'missile' && !allowMissile) {
    kind = Math.random() < 0.5 ? 'shooter' : 'saber';
  }
  if (!kind) {
    const r = Math.random();
    if (!allowMissile) {
      kind = r < 0.52 ? 'shooter' : 'saber';
    } else if (isDestructionMission(currentMission)) {
      kind = r < 0.34 ? 'missile' : r < 0.67 ? 'shooter' : 'saber';
    } else {
      kind = r < 0.37 ? 'shooter' : r < 0.73 ? 'saber' : 'missile';
    }
  }

  let spawned = null;
  if (kind === 'shooter') {
    let tx = 140 + Math.random() * (w - 280);
    let ty = 100 + Math.random() * (h - 200);
    for (let tries = 0; tries < 6; tries++) {
      if (Math.hypot(tx - player.x, ty - player.y) > 210) break;
      tx = 140 + Math.random() * (w - 280);
      ty = 100 + Math.random() * (h - 200);
    }
    spawned = new MobShooter(start.x, start.y, tx, ty);
  } else if (kind === 'missile') {
    spawned = new MobMissile(start.x, start.y);
  } else {
    spawned = new MobSaber(start.x, start.y);
  }

  // M1（殲滅）は出現するすべての敵のライフを半分に調整
  if (isAnnihilationMission(currentMission) && spawned) {
    spawned.maxHp = Math.max(1, Math.round(spawned.maxHp * 0.5));
    spawned.hp = spawned.maxHp;
  }
  if (spawned) mobs.push(spawned);
}

function spawnCaptureZone() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  let zx = 200 + Math.random() * (w - 400);
  let zy = 185 + Math.random() * (h - 370);
  for (let tries = 0; tries < 14; tries++) {
    const farFromPlayer = Math.hypot(zx - player.x, zy - player.y) > 220;
    const farFromPrev = !lastCapturePos || Math.hypot(zx - lastCapturePos.x, zy - lastCapturePos.y) > 280;
    if (farFromPlayer && farFromPrev) break;
    zx = 200 + Math.random() * (w - 400);
    zy = 185 + Math.random() * (h - 370);
  }
  captureZone = {
    x: zx,
    y: zy,
    radius: CAPTURE_RADIUS,
    progress: 0,
    index: zonesCaptured + 1,
    playerInside: false,
    pulseTime: 0,
  };
  lastCapturePos = { x: zx, y: zy };
  effects.spawnRing(zx, zy, 16, CAPTURE_RADIUS + 20, '#34d399', 5, 0.36);
  effects.spawnFloatingText(zx, zy - 44, `ZONE #${zonesCaptured + 1} ACTIVE`, '#34d399', 1.15, 0.9);
  effects.playFocusToggle(true);
}

function grantSurvivalCheckpointBonus(secMark) {
  if (isTrainingMode) return;
  const msBonus = endgame.getMilestoneBonuses();
  const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
  const goldMult = (activeDiffScaling?.goldGainMult || 1) * (1 + (msBonus.goldGainPct || 0) / 100);
  const tierScale = secMark / 5; // 1..5 (終盤ほど大きく増加)
  // M7 耐久はゴールド特化（5秒ごとに高額ゴールドボーナスのみ付与）
  const moneyGain = Math.max(20, Math.round((55 + tierScale * 34) * rMult * goldMult));

  progression.addMoney(moneyGain);
  stats.moneyGained += moneyGain;
  runLoot.moneyGained += moneyGain;
  effects.spawnFloatingText(
    player.x,
    player.y - 44,
    `SURVIVE ${secMark}s +$${moneyGain.toLocaleString()}`,
    '#ffe066',
    1.1,
    0.9
  );
  effects.playFocusToggle(true);
}

function updateSurvivalBarrage(dt) {
  survivalElapsed = Math.min(SURVIVAL_DURATION, survivalElapsed + dt);
  stageProgress = (survivalElapsed / SURVIVAL_DURATION) * 100;

  if (player.hitFlashTimer > 0) {
    survivalTookDamage = true;
  }

  // 5秒ごとに段階的生存ボーナス付与（5s / 10s / 15s / 20s / 25s）
  while (survivalNextBonusSec < SURVIVAL_DURATION && survivalElapsed >= survivalNextBonusSec) {
    grantSurvivalCheckpointBonus(survivalNextBonusSec);
    survivalNextBonusSec += 5;
  }

  if (survivalElapsed >= SURVIVAL_DURATION && gameState === 'playing') {
    finishGame('victory');
    return;
  }

  survivalBulletTimer -= dt;
  if (survivalBulletTimer > 0) return;

  const progressRatio = survivalElapsed / SURVIVAL_DURATION;
  const diffScale = activeDiffScaling ? activeDiffScaling.spawnIntervalScale : 1;
  const dmgMult = activeDiffScaling ? activeDiffScaling.damageMult : 1;
  const bulletDamage = Math.round(7 * dmgMult);
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const edgePad = 20;

  // 時間経過と難易度に応じてわずかに間隔短縮（短無敵でも避けやすいサイズ・速度・ダメージに調整）
  survivalBulletTimer = Math.max(0.52, (0.86 - progressRatio * 0.20) * Math.max(0.72, diffScale));
  survivalWaveStep += 1;

  const speed = 190 + progressRatio * 45;
  const spawnFromEdge = (edge, posT, aimPlayer = false) => {
    let bx = 0;
    let by = 0;
    let angle = 0;
    if (edge === 0) {
      // 上辺から下へ
      bx = 70 + posT * (w - 140);
      by = -edgePad;
      angle = aimPlayer ? Math.atan2(player.y - by, player.x - bx) : Math.PI * 0.5;
    } else if (edge === 1) {
      // 下辺から上へ
      bx = 70 + posT * (w - 140);
      by = h + edgePad;
      angle = aimPlayer ? Math.atan2(player.y - by, player.x - bx) : -Math.PI * 0.5;
    } else if (edge === 2) {
      // 左辺から右へ
      bx = -edgePad;
      by = 60 + posT * (h - 120);
      angle = aimPlayer ? Math.atan2(player.y - by, player.x - bx) : 0;
    } else {
      // 右辺から左へ
      bx = w + edgePad;
      by = 60 + posT * (h - 120);
      angle = aimPlayer ? Math.atan2(player.y - by, player.x - bx) : Math.PI;
    }
    const spread = aimPlayer ? (Math.random() - 0.5) * 0.24 : (Math.random() - 0.5) * 0.12;
    bullets.push(
      new Bullet(bx, by, angle + spread, {
        owner: 'enemy',
        speed,
        radius: 4.0,
        maxLifetime: 7.5,
        damage: bulletDamage,
        sourceEnemy: null,
      })
    );
  };

  if (survivalWaveStep % 3 === 0) {
    // 四方（上下左右）すべてから自機方向＆中央付近へ同時発射
    for (let edge = 0; edge < 4; edge++) {
      spawnFromEdge(edge, 0.15 + Math.random() * 0.7, edge % 2 === survivalWaveStep % 2);
    }
  } else if (survivalWaveStep % 3 === 1) {
    // 上下2辺から横断弾列＋左右ランダム狙い
    const offset = Math.random() * 0.22;
    for (let i = 0; i < 2; i++) {
      spawnFromEdge(0, offset + i * 0.45 + 0.1, false);
      spawnFromEdge(1, 0.9 - (offset + i * 0.45 + 0.1), false);
    }
    spawnFromEdge(2 + (survivalWaveStep % 2), Math.random(), true);
  } else {
    // 左右2辺から横断弾列＋上下ランダム狙い
    const offset = Math.random() * 0.22;
    for (let i = 0; i < 2; i++) {
      spawnFromEdge(2, offset + i * 0.45 + 0.1, false);
      spawnFromEdge(3, 0.9 - (offset + i * 0.45 + 0.1), false);
    }
    spawnFromEdge(survivalWaveStep % 2, Math.random(), true);
  }
}

function updateCaptureMission(dt) {
  if (!captureZone) {
    if (zonesCaptured < CAPTURE_GOAL) {
      captureRespawnTimer -= dt;
      if (captureRespawnTimer <= 0) {
        spawnCaptureZone();
      }
    }
    return;
  }

  captureZone.pulseTime += dt;
  const dist = Math.hypot(player.x - captureZone.x, player.y - captureZone.y);
  captureZone.playerInside = dist <= captureZone.radius;

  if (captureZone.playerInside) {
    captureZone.progress = Math.min(100, captureZone.progress + (100 / CAPTURE_DURATION) * dt);
    if (captureZone.progress >= 100) {
      zonesCaptured += 1;
      const zx = captureZone.x;
      const zy = captureZone.y;
      effects.spawnRing(zx, zy, 20, captureZone.radius * 1.65, '#ffe066', 7, 0.42);
      effects.spawnRing(zx, zy, 10, captureZone.radius * 1.2, '#34d399', 5, 0.34);
      effects.spawnFloatingText(
        zx,
        zy - 32,
        `ZONE #${zonesCaptured} CAPTURED (${zonesCaptured}/${CAPTURE_GOAL})`,
        '#ffe066',
        1.3,
        1.1
      );
      effects.playHeal(zx, zy, 0);
      grantDefeatRewards('capture_zone', zx, zy);
      captureZone = null;

      updateWaveHudTitle();
      stageProgress = Math.min(100, (zonesCaptured / CAPTURE_GOAL) * 100);
      if (zonesCaptured >= CAPTURE_GOAL && gameState === 'playing') {
        finishGame('victory');
      } else {
        captureRespawnTimer = 1.15;
      }
      return;
    }
  }

  stageProgress = Math.min(100, ((zonesCaptured * 100 + captureZone.progress) / (CAPTURE_GOAL * 100)) * 100);
}

function drawCaptureZone(ctx) {
  if (!isCaptureMission(currentMission) || !captureZone || stagePhase !== 'mobs') return;
  const z = captureZone;
  const pulse = 0.72 + 0.28 * Math.sin(z.pulseTime * (z.playerInside ? 8 : 3.5));
  const ratio = Math.max(0, Math.min(1, z.progress / 100));

  ctx.save();
  ctx.translate(z.x, z.y);

  // エリア床の塗り
  ctx.fillStyle = z.playerInside
    ? `rgba(52, 211, 153, ${0.18 + 0.08 * pulse})`
    : `rgba(56, 217, 255, ${0.09 + 0.04 * pulse})`;
  ctx.beginPath();
  ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
  ctx.fill();

  // 占領進行の内部塗り（内側から広がるイメージ）
  if (ratio > 0) {
    ctx.fillStyle = z.playerInside ? 'rgba(255, 224, 102, 0.16)' : 'rgba(52, 211, 153, 0.11)';
    ctx.beginPath();
    ctx.arc(0, 0, z.radius * ratio, 0, Math.PI * 2);
    ctx.fill();
  }

  // 外枠リング
  ctx.strokeStyle = z.playerInside ? '#34d399' : `rgba(56, 217, 255, ${0.75 * pulse})`;
  ctx.lineWidth = z.playerInside ? 4 : 2.8;
  ctx.setLineDash(z.playerInside ? [] : [12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 進捗アークゲージ
  if (ratio > 0) {
    ctx.strokeStyle = z.playerInside ? '#ffe066' : '#34d399';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, z.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
  }

  // ラベル＆進捗%（戦闘中テキスト最小化）
  ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = z.playerInside ? '#ffe066' : '#8cfaff';
  ctx.fillText(
    z.playerInside ? `${Math.floor(z.progress)}%` : `ZONE #${z.index} (${Math.floor(z.progress)}%)`,
    0,
    -z.radius - 18
  );
  ctx.restore();
}

function spawnDestructibleTarget() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  let tx = 180 + Math.random() * (w - 360);
  let ty = 130 + Math.random() * (h - 260);
  for (let tries = 0; tries < 10; tries++) {
    if (Math.hypot(tx - player.x, ty - player.y) > 260) break;
    tx = 180 + Math.random() * (w - 360);
    ty = 130 + Math.random() * (h - 260);
  }
  destructibleTarget = new DestructibleTarget(tx, ty, targetsDestroyed + 1);
  effects.spawnRing(tx, ty, 12, 84, '#ffe066', 4, 0.32);
  effects.spawnFloatingText(tx, ty - 48, `TARGET #${targetsDestroyed + 1} DEPLOYED`, '#ffe066', 1.05, 0.8);
}

// ============================================================
// 経験値・レベルアップ・報酬($)処理 & ショップ／ガレージUI
// ============================================================
function grantDefeatRewards(rewardType, x, y) {
  if (isTrainingMode) return;
  const reward = ENEMY_REWARDS[rewardType];
  if (!reward) return;
  _combatRewardBatchDepth += 1;
  try {
  const msBonus = endgame.getMilestoneBonuses();
  const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
  const goldMult = (activeDiffScaling?.goldGainMult || 1) * (1 + (msBonus.goldGainPct || 0) / 100);
  const xpMult = activeDiffScaling?.xpGainMult || 1;
  const modDropMult = (activeDiffScaling?.modDropMult || 1) * (1 + (msBonus.modDropPct || 0) / 100);
  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;

  // ミッション別の特化ボーナス（M1殲滅＝大群数でEXP特化：高ランク湧き増加倍率でGold/MOD/装備/パッチを抑制し特化ミッションと両立 / M7耐久＝ゴールド特化）
  const m1VolumeDiv =
    isAnnihilationMission(currentMission) && activeRank > 0
      ? 1 + activeRank * 0.55 + activeRank * activeRank * 0.045
      : 1;
  const missionGoldBias = isSurvivalMission(currentMission)
    ? 1.5
    : isAnnihilationMission(currentMission)
      ? 0.4 / m1VolumeDiv
      : 1.0;
  const missionXpBias = isAnnihilationMission(currentMission) ? 0.72 : isSurvivalMission(currentMission) ? 0 : 1.0;
  const missionModBias = isAnnihilationMission(currentMission) ? 0.28 / m1VolumeDiv : 1.0;

  const moneyGain = Math.max(1, Math.round(reward.money * rMult * goldMult * missionGoldBias));
  const xpGain = missionXpBias > 0 ? Math.max(1, Math.round(reward.xp * rMult * xpMult * missionXpBias)) : 0;

  progression.addMoney(moneyGain);
  stats.moneyGained += moneyGain;
  runLoot.moneyGained += moneyGain;
  if (xpGain > 0) runLoot.xpGained += xpGain;
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs > _mobRewardTextBurstUntil) {
    _mobRewardTextBurstCount = 0;
    _mobRewardTextBurstUntil = nowMs + 60;
  }
  _mobRewardTextBurstCount += 1;
  if (_mobRewardTextBurstCount <= 6 || rewardType === 'boss') {
    effects.spawnFloatingText(x + 14, y - 16, `+$${moneyGain}`, '#ffe066', 0.9, 0.65);
  }

  // 1. MODドロップ抽選（M7耐久はゴールド特化のため雑魚MODドロップなし / M1高ランクは湧き数に合わせて抑制）
  const droppedMods = isSurvivalMission(currentMission)
    ? []
    : modManager.rollModDrop(rewardType, activeRank, modDropMult * missionModBias);
  let autoSoldUidSet = new Set();
  if (droppedMods.length > 0 && userSettings.autoSellDupModEnabled && typeof modManager.pruneDuplicateMods === 'function') {
    const pruneRes = modManager.pruneDuplicateMods(userSettings.autoSellDupModKeep);
    if (pruneRes.soldCount > 0) {
      autoSoldUidSet = new Set(pruneRes.soldUids);
      progression.addMoney(pruneRes.totalGold);
      stats.moneyGained += pruneRes.totalGold;
      runLoot.moneyGained += pruneRes.totalGold;
      runLoot.autoSoldCount += pruneRes.soldCount;
      runLoot.autoSoldGold += pruneRes.totalGold;
      effects.spawnFloatingText(
        x,
        y - 34,
        pruneRes.totalShards > 0 ? `+$${pruneRes.totalGold} / +❖${pruneRes.totalShards}` : `+$${pruneRes.totalGold}`,
        '#fcd34d',
        0.95,
        0.85
      );
    }
  }
  droppedMods.forEach((mod, idx) => {
    if (autoSoldUidSet.has(mod.uid)) return;
    // アイテムフィルターによるMOD自動売却チェック
    const modFilterSold = endgame.tryAutoSellDroppedMod(mod, modManager, progression);
    if (modFilterSold.sold) {
      stats.moneyGained += modFilterSold.gold;
      runLoot.moneyGained += modFilterSold.gold;
      runLoot.autoSoldCount += 1;
      runLoot.autoSoldGold += modFilterSold.gold;
      const shardTag = modFilterSold.shards > 0 ? ` +❖${modFilterSold.shards}` : '';
      effects.spawnFloatingText(x, y - 34 - idx * 14, `FILTER +$${modFilterSold.gold}${shardTag}`, '#fcd34d', 0.85, 0.75);
      return;
    }
    const def = MOD_CATALOG[mod.typeId];
    if (def) {
      const dispName = getModDisplayName(mod);
      stats.modsDropped += 1;
      runLoot.mods.push(mod);
      effects.spawnRing(x, y, 10, 78, def.color || '#c084fc', 5, 0.42);
      effects.spawnFloatingText(
        x,
        y - 36 - idx * 20,
        `MOD: ${dispName}`,
        def.color || '#e879f9',
        1.1,
        1.15
      );
      pushEventBanner(`MOD: ${dispName}`, '', '#e879f9');
      effects.playFocusToggle(true);
    }
  });

  // 2. キー挿入ミッション中：補正付き装備ドロップ（ボス特化・M7耐久は装備なし）＆ ミッションキードロップ
  if (activeRank >= 1) {
    const droppedEquips = isSurvivalMission(currentMission)
      ? []
      : endgame.rollEquipmentDrop(rewardType, activeRank, activeDiffScaling, currentMission);
    droppedEquips.forEach((eq, idx) => {
      const eqFilterSold = endgame.tryAutoSellDroppedEquipment(eq, progression);
      if (eqFilterSold.sold) {
        stats.moneyGained += eqFilterSold.gold;
        runLoot.moneyGained += eqFilterSold.gold;
        runLoot.autoSoldCount += 1;
        runLoot.autoSoldGold += eqFilterSold.gold;
        effects.spawnFloatingText(x, y - 48 - idx * 14, `FILTER +$${eqFilterSold.gold}`, '#fcd34d', 0.85, 0.75);
        return;
      }
      runLoot.equips.push(eq);
      const disp = endgame.getEquipmentDisplayName(eq);
      if (eq.isUnique) {
        if (typeof effects.spawnUniqueDropPillar === 'function') {
          effects.spawnUniqueDropPillar(x + (idx % 3 - 1) * 38, y, `★ UNIQUE: ${disp}`);
        } else {
          effects.spawnRing(x, y, 16, 160, '#fbbf24', 7, 0.55);
          effects.spawnFloatingText(x, y - 68 - idx * 22, `★ UNIQUE: ${disp}`, '#fef08a', 1.32, 1.8);
        }
        pushEventBanner(
          `★ UNIQUE DROP: ${disp}`,
          tr('ユニーク装備を獲得（ARCHIVE図鑑へ記録）', 'Unique Equipment acquired (Logged in ARCHIVE)'),
          '#fbbf24'
        );
      } else {
        const isUltra = (eq.affixes?.length || 0) >= 6;
        const col = isUltra ? '#fbbf24' : '#38d9ff';
        effects.spawnRing(x, y, 12, 90, col, 5, 0.45);
        effects.spawnFloatingText(x, y - 56 - idx * 20, `EQUIP: ${disp}`, col, 1.15, 1.2);
        pushEventBanner(
          (isUltra ? tr('6補正 ', '6-AFFIX ') : tr('装備: ', 'EQUIP: ')) + disp,
          '',
          col
        );
        effects.playFocusToggle(true);
      }
    });

    const droppedKeys = endgame.rollKeyDrop(rewardType, currentMission, activeRank, activeDiffScaling);
    droppedKeys.forEach((k, idx) => {
      const keyFilterSold = endgame.tryAutoSellDroppedKey(k, progression);
      if (keyFilterSold.sold) {
        stats.moneyGained += keyFilterSold.gold;
        runLoot.moneyGained += keyFilterSold.gold;
        runLoot.autoSoldCount += 1;
        runLoot.autoSoldGold += keyFilterSold.gold;
        effects.spawnFloatingText(x, y - 62 - idx * 14, `KEY SELL +$${keyFilterSold.gold}`, '#fcd34d', 0.85, 0.75);
        return;
      }
      runLoot.keys.push(k);
      const disp = endgame.getKeyDisplayName(k);
      if (k.isUber) {
        effects.spawnRing(x, y, 16, 150, '#fbbf24', 7, 0.55);
        effects.spawnRing(x, y, 10, 110, '#ff4d5a', 5, 0.45);
        effects.spawnFloatingText(x, y - 78 - idx * 20, `★ ${disp} !!`, '#fef08a', 1.35, 1.6);
        pushEventBanner(
          `★ UBER KEY DROPPED: ${disp}`,
          tr('消費型・雑魚戦省略・UBERボス直行', 'Consumable • Skip Mob Wave • Direct UBER Boss'),
          '#fbbf24'
        );
        effects.playFocusToggle(true);
      } else {
        effects.spawnRing(x, y, 14, 96, '#c084fc', 5, 0.45);
        effects.spawnFloatingText(x, y - 74 - idx * 20, `🔑 ${disp}`, '#e9d5ff', 1.15, 1.25);
        pushEventBanner(`🔑 KEY: ${disp}`, '', '#c084fc');
        effects.playFocusToggle(true);
      }
    });
  }

  // 3. パッチ（装備クラフト用消費アイテム）ドロップ
  const droppedPatches = endgame.rollPatchDrop(rewardType, activeRank, activeDiffScaling, currentMission);
  droppedPatches.forEach((pId, idx) => {
    runLoot.patches.push(pId);
    const pDef = NS.PATCH_CATALOG && NS.PATCH_CATALOG[pId];
    if (pDef) {
      const pName = getLocalizedPatchName(pId, pDef.name);
      effects.spawnRing(x, y, 10, 72, pDef.color, 4, 0.36);
      effects.spawnFloatingText(x, y - 48 - idx * 18, `${pDef.icon} ${pName}`, pDef.color, 1.05, 1.05);
      pushEventBanner(`${pDef.icon} ${pName}`, '', pDef.color);
      effects.playFocusToggle(true);
    }
  });

  const xpRes = progression.addXp(xpGain);
  if (xpRes.levelsGained > 0) {
    stats.levelsGained += xpRes.levelsGained;
    if (gameState === 'playing') {
      player._applySkillStats(activeSkillStats, progression.getLevelHpBonus());
      player.hp = Math.min(player.maxHp, player.hp + xpRes.hpGained);
    }
    effects.playHeal(player.x, player.y, xpRes.hpGained);
    effects.spawnRing(player.x, player.y, 18, 118, '#ffe066', 5, 0.44);
    effects.spawnFloatingText(
      player.x,
      player.y - 54,
      `LEVEL UP LV.${xpRes.newLevel}`,
      '#ffe066',
      1.3,
      1.3
    );
    pushEventBanner(
      `LEVEL UP  LV.${xpRes.newLevel}`,
      tr('ライフ +{0} / +{1} SP', 'Life +{0} / +{1} SP', [xpRes.hpGained, xpRes.spGained]),
      '#ffe066'
    );
  }
  } finally {
    _combatRewardBatchDepth = Math.max(0, _combatRewardBatchDepth - 1);
  }
}

function renderDifficultySelector() {
  if (endgameUI) endgameUI.refreshBaseEndgameUI();
}

const MISSION_ONBOARDING_META = {
  1: {
    unlockLabel: '初回解放: SKILL TREE',
    unlockLabelEn: '1st Clear: SKILL TREE',
    startTitle: 'M1 // ANNIHILATION',
    startSub: '',
    color: '#d8b4fe',
  },
  2: {
    unlockLabel: '初回解放: GARAGE & MOD',
    unlockLabelEn: '1st Clear: GARAGE & MOD',
    startTitle: 'M2 // BOSS: TEST SENTINEL',
    startSub: '',
    color: '#5cf2ff',
  },
  3: {
    unlockLabel: '初回解放: SHOP',
    unlockLabelEn: '1st Clear: SHOP',
    startTitle: 'M3 // BOSS: MISSILE MAN',
    startSub: '',
    color: '#ffb347',
  },
  4: {
    unlockLabel: '破壊毎にMOD確定',
    unlockLabelEn: 'Guaranteed MOD / Target',
    startTitle: 'M4 // DESTRUCTION',
    startSub: '',
    color: '#ffe066',
  },
  5: {
    unlockLabel: 'BOSS: HEATER',
    unlockLabelEn: 'BOSS: HEATER',
    startTitle: 'M5 // BOSS: HEATER',
    startSub: '',
    color: '#ff7b54',
  },
};

let nextActionHandler = null;

function updateBaseUnlocksAndGuide() {
  const treeUnlocked = progression.isSkillTreeUnlocked();
  const garageUnlocked = progression.isGarageUnlocked(modManager.inventory.length);
  const shopUnlocked = progression.isShopUnlocked();
  const endgameUnlocked = endgame.isEndgameUnlocked(progression);

  // 1. 未アンロック施設はグレーアウトではなく完全非表示
  if (ui.btnOpenSkillTree) ui.btnOpenSkillTree.classList.toggle('hidden', !treeUnlocked);
  if (ui.btnOpenGarage) ui.btnOpenGarage.classList.toggle('hidden', !garageUnlocked);
  if (ui.btnOpenShop) ui.btnOpenShop.classList.toggle('hidden', !shopUnlocked);

  // GARAGE 通知
  const modGuideActive = garageUnlocked && endgame.hasOnboardingGuide('mod');
  if (ui.baseModDot) {
    const unseenMods = modManager.unseenCount || 0;
    const unseenEq = endgame.getUnseenEquipmentCount();
    const totalNew = unseenMods + unseenEq;
    const hasNew = (garageUnlocked && totalNew > 0) || modGuideActive;
    ui.baseModDot.classList.toggle('hidden', !hasNew);
    if (ui.baseModDotText && hasNew) {
      ui.baseModDotText.textContent =
        unseenEq > 0 && unseenMods > 0
          ? `NEW +${totalNew}`
          : unseenEq > 0
            ? tr('装備 +{0}', 'EQUIP +{0}', [unseenEq])
            : unseenMods > 0
              ? `MOD +${unseenMods}`
              : tr('MOD装着', 'EQUIP MOD');
    }
    if (ui.btnOpenGarage) {
      ui.btnOpenGarage.classList.toggle('has-notify', hasNew);
    }
  }

  // SHOP 通知
  const shopCandidates = [...MAIN_WEAPON_LIST, ...EQUIPMENT_LIST].filter(
    (w) => w.price > 0 && !progression.ownedEquipment.has(w.id)
  );
  const canBuyNewWeapon = shopUnlocked && shopCandidates.some((w) => progression.money >= w.price);
  const hasShopUnlockNotice = endgame.shopNotifications.length > 0;
  const shopGuideActive =
    shopUnlocked &&
    (endgame.hasOnboardingGuide('shop') ||
      endgame.hasOnboardingGuide('shopEnhance') ||
      endgame.hasOnboardingGuide('shopIrregular'));
  const showShopNotify = hasShopUnlockNotice || canBuyNewWeapon || shopGuideActive;
  if (ui.baseShopDot) {
    ui.baseShopDot.classList.toggle('hidden', !showShopNotify);
    if (ui.baseShopDotText && showShopNotify) {
      ui.baseShopDotText.textContent = hasShopUnlockNotice || shopGuideActive ? tr('新解放', 'UNLOCKED') : 'NEW';
    }
    if (ui.btnOpenShop) {
      ui.btnOpenShop.classList.toggle('has-notify', showShopNotify);
    }
  }

  // 2. ミッションカード：未アンロックは非表示、解放済みはミッションごとにキー挿入＆Rank I表記＋ホバー詳細
  const endlessUnlocked = endgame.isEndlessUnlocked(progression);
  const highestUnlocked = endlessUnlocked ? TOTAL_MISSIONS : progression.getHighestUnlockedMission();
  if (baseSelection > highestUnlocked) {
    baseSelection = highestUnlocked;
  }
  const escAttr = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  for (let i = 1; i <= TOTAL_MISSIONS; i++) {
    const btn = ui[`btnMission${i}`];
    if (!btn) continue;
    const unlocked = isMissionSelectable(i);
    btn.classList.toggle('hidden', !unlocked);
    if (!unlocked) continue;

    // M12 エンドレスモード専用カード（キー不要・最高クリアウェーブ表示）
    if (isEndlessMission(i)) {
      const bestW = endgame.endlessBestWave || 0;
      const bestK = endgame.endlessBestBossKills || 0;
      if (ui.endlessBestWaveBadge) {
        ui.endlessBestWaveBadge.textContent = `BEST WAVE ${bestW}`;
      }
      const baseDesc = getLocalizedMissionDesc(i, btn.dataset.missionDesc || '');
      const tipHtml =
        `<div class="tip-title" style="color:#e9d5ff;">${tr('∞ M12 無限試験 // ENDLESS PROVING', '∞ M12 ENDLESS PROVING')}</div>` +
        `<div class="tip-sub" style="color:#fde047;">${tr('キー不要 / Rank XVI 相当スタート / 最高記録: WAVE {0} (撃破 {1}体)', 'No Key Needed / Starts at Rank XVI / Best: WAVE {0} ({1} Kills)', [bestW, bestK])}</div>` +
        `<div style="font-size:11.5px;line-height:1.55;">${baseDesc}</div>` +
        `<div class="tip-sep"></div>` +
        `<div style="font-size:11px;color:#6ee7b7;">` +
        `${tr(
          '・Wave 1〜19：通常ボス1体 ／ Wave 20〜39：通常ボス2体（W39でUBER同等体力）',
          '• Wave 1–19: 1 Normal Boss  |  Wave 20–39: 2 Normal Bosses (UBER-level HP by W39)'
        )}<br>` +
        `${tr(
          '・Wave 40〜59：強化リセット＆UBERボス1体（少しずつ強化）',
          '• Wave 40–59: Scaling resets & 1 UBER Boss (gradually scales up)'
        )}<br>` +
        `${tr(
          '・Wave 60〜：UBERボス2体同時飛来 ／ Wave 39以下は控えめ・20Wave ごとに報酬大幅UP',
          '• Wave 60+: 2 UBER Bosses simultaneously  |  Modest rewards through Wave 39 • Major boost every 20 Waves'
        )}` +
        `</div>`;
      btn.setAttribute('data-tip-html', tipHtml);
      continue;
    }

    const cleared = progression.clearedMissions.has(i);
    const normalKey = endgame.getInsertedKeyForMission(i);
    const uberKey = endgame.getInsertedUberKeyForMission(i);
    const uberCount = endgame.getUberKeyCountForMission(i);
    const isUberActive = Boolean(uberKey);
    const activeKeyForCard = uberKey || normalKey;
    btn.classList.toggle('has-inserted-key', Boolean(normalKey) && !isUberActive);
    if (normalKey && !isUberActive && Number.isFinite(Number(normalKey.rank))) {
      // ランクI(白) → ランクX(黄) → ランクXVI(赤) へ滑らかに背景色を変化
      const r = Math.max(1, Math.min(16, Number(normalKey.rank)));
      let cR, cG, cB;
      if (r <= 10) {
        const t = (r - 1) / 9;
        cR = Math.round(235 + (250 - 235) * t);
        cG = Math.round(242 + (204 - 242) * t);
        cB = Math.round(252 + (21 - 252) * t);
      } else {
        const t = (r - 10) / 6;
        cR = Math.round(250 + (239 - 250) * t);
        cG = Math.round(204 + (68 - 204) * t);
        cB = Math.round(21 + (68 - 21) * t);
      }
      btn.style.setProperty('--key-rank-rgb', `${cR}, ${cG}, ${cB}`);
    } else {
      btn.style.removeProperty('--key-rank-rgb');
    }

    // ミッションカードのホバーツールチップ（概要＋ミッション段階倍率＋挿入キー詳細）
    const baseDesc = getLocalizedMissionDesc(i, btn.dataset.missionDesc || '');
    const mScale = NS.getMissionProgressionScaling(i);
    let tipHtml =
      `<div class="tip-title">${getLocalizedMissionName(i)}</div>` +
      `<div>${baseDesc}</div>` +
      `<div class="tip-sub" style="margin-top:4px;margin-bottom:0;">${tr('ミッション基礎倍率: HP x{0} / 攻撃 x{1} / 体幹 x{2} / 報酬 x{3}', 'Mission Base Scaling: HP x{0} / DMG x{1} / Posture x{2} / Rewards x{3}', [mScale.hpMult.toFixed(2), mScale.damageMult.toFixed(2), mScale.postureMult.toFixed(2), mScale.rewardMult.toFixed(2)])}</div>`;
    if (activeKeyForCard && endgameUI) {
      tipHtml += `<div class="tip-sep"></div>${endgameUI.buildKeyTooltipHtml(activeKeyForCard)}`;
    }
    btn.setAttribute('data-tip-html', tipHtml);

    btn.classList.toggle('has-uber-key', isUberActive);
    // ミッション名の右側：通常キー補正表示（UBERボタンがONのときはキー補正表示を消して紫色ゆらめきのみにする）
    const modsInlineEl = btn.querySelector(`[data-mission-key-mods="${i}"]`);
    if (modsInlineEl) {
      if (isUberActive) {
        modsInlineEl.innerHTML = '';
        modsInlineEl.classList.add('hidden');
      } else if (normalKey && Array.isArray(normalKey.mods) && normalKey.mods.length > 0) {
        const downChips = [];
        const upChips = [];
        for (const pair of normalKey.mods) {
          if (pair && pair.downside && typeof NS.formatKeyDownside === 'function') {
            downChips.push(`<span class="mkm-chip down">▼ ${escAttr(NS.formatKeyDownside(pair.downside))}</span>`);
          }
          if (pair && pair.upside && typeof NS.formatKeyUpside === 'function') {
            upChips.push(`<span class="mkm-chip up">▲ ${escAttr(NS.formatKeyUpside(pair.upside))}</span>`);
          }
        }
        modsInlineEl.innerHTML =
          `<div class="mkm-col down-col">${downChips.join('')}</div>` +
          `<div class="mkm-col up-col">${upChips.join('')}</div>`;
        modsInlineEl.classList.remove('hidden');
      } else {
        modsInlineEl.innerHTML = '';
        modsInlineEl.classList.add('hidden');
      }
    }

    // ミッション別のキー挿入ボタン（通常キー枠＋左側にUBER別枠トグルボタン）
    const holder = btn.querySelector(`[data-mission-key-holder="${i}"]`);
    if (holder) {
      if (endgameUnlocked) {
        const keyTip =
          normalKey && endgameUI
            ? escAttr(endgameUI.buildKeyTooltipHtml(normalKey))
            : tr('クリックしてこのミッションに通常キーを挿入・変更', 'Click to insert or change a Normal Key for this mission');
        const chipCls = `mission-key-chip-btn ${normalKey ? 'has-key' : ''}`;
        const chipLabel = normalKey ? `🔑 Rank ${NS.toRoman(normalKey.rank)}` : tr('＋ キー挿入', '+ Insert Key');
        const showUberBtn = uberCount > 0 || isUberActive;
        const uberTip =
          uberKey && endgameUI
            ? escAttr(endgameUI.buildKeyTooltipHtml(uberKey))
            : escAttr(
                tr('クリックでUBERキーを別枠挿入/解除（所持: {0}個 / 通常キーは外れません）', 'Click to toggle UBER Key slot (Owned: {0} / Keeps Normal Key inserted)', [uberCount])
              );
        const uberBtnHtml = showUberBtn
          ? `<span class="mission-uber-toggle-btn ${isUberActive ? 'active' : ''}" data-toggle-uber-key="${i}" data-tip-html="${uberTip}">UBER${uberCount > 0 ? ` ×${uberCount}` : ''}</span>`
          : '';
        holder.innerHTML = `<div style="display:flex;align-items:center;gap:6px;">${uberBtnHtml}<span class="${chipCls}" data-open-mission-key="${i}" data-tip-html="${keyTip}">${chipLabel}</span></div>`;
        const uberBtn = holder.querySelector('[data-toggle-uber-key]');
        uberBtn?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          effects.unlockAudio();
          const res = endgame.toggleUberKeyForMission(i);
          if (res && res.active) effects.playUiEquip();
          else effects.playUiCancel();
          refreshBaseProgressionUI();
        });
        const chip = holder.querySelector('[data-open-mission-key]');
        chip?.addEventListener('click', (ev) => {
          ev.stopPropagation();
          effects.unlockAudio();
          endgameUI?.openKeyModal(i);
        });
      } else {
        holder.innerHTML = '';
      }
    }

    // 下部：Rank I〜XVI クリア状況バー（エンドゲーム解放後に表示・クリア済みランクを色付け）
    const rankBar = btn.querySelector(`[data-mission-rank-bar="${i}"]`);
    if (rankBar) {
      rankBar.classList.toggle('hidden', !endgameUnlocked);
      if (endgameUnlocked) {
        let pipsHtml = '';
        for (let r = 1; r <= NS.MAX_KEY_RANK; r++) {
          const isRankCleared = endgame.getRankClearedSet(r).has(i);
          const isInsertedHere = Boolean(normalKey && normalKey.rank === r);
          const cls = [
            'mission-rank-pip',
            isRankCleared ? 'cleared' : '',
            isRankCleared && r === NS.MAX_KEY_RANK ? 'rank-max' : '',
            isInsertedHere ? 'inserted' : '',
          ]
            .filter(Boolean)
            .join(' ');
          pipsHtml += `<span class="${cls}">${NS.toRoman(r)}</span>`;
        }
        rankBar.innerHTML = pipsHtml;
      }
    }

    const tagEl = btn.querySelector('.mission-tag');
    if (tagEl) {
      if (!tagEl.dataset.baseTagJa) tagEl.dataset.baseTagJa = tagEl.dataset.baseTag || tagEl.textContent;
      const baseTag = getLocalizedMissionTag(i, tagEl.dataset.baseTagJa);
      const meta = MISSION_ONBOARDING_META[i];
      let suffix = '';
      if (cleared) {
        suffix += '<span class="mission-clear-mark">✓</span>';
      } else if (meta && meta.unlockLabel) {
        suffix += `<span class="mission-unlock-pill">${tr(meta.unlockLabel, meta.unlockLabelEn || meta.unlockLabel)}</span>`;
      }
      tagEl.innerHTML = `${baseTag}${suffix}`;
    }
  }
  updateBaseMissionHighlight();

  // 3. 基地上部「次のおすすめアクション」1行ガイドバー（文字数をコンパクトに）
  if (!ui.baseNextActionBar || !ui.baseNextActionText) return;
  let pill = 'NEXT';
  let text = '';
  let cta = tr('進む ▶', 'GO ▶');
  let accent = '';
  nextActionHandler = null;

  const firstInsertedKey = endgame.getInsertedKey();
  const totalEquippedModCells = modManager.getTotalEquippedModCells();

  if (!progression.clearedMissions.has(1) && !progression.unlockAllOverride) {
    pill = 'STEP 1';
    text = tr(
      'M1：殲滅に出撃しよう（クリアでスキルツリー解放）',
      'Sortie to M1: Annihilation (Clears to unlock Skill Tree)'
    );
    cta = tr('M1出撃 ▶', 'SORTIE M1 ▶');
    nextActionHandler = () => startMission(1);
  } else if (shopUnlocked && endgame.hasOnboardingGuide('shopIrregular') && endgame.isIrregularModUnlocked()) {
    pill = 'IRREGULAR';
    text = tr(
      'MODのイレギュラー化が解放されました（SHOPで確認）',
      'MOD Irregularization is unlocked (Check SHOP)'
    );
    cta = 'SHOP ▶';
    accent = 'accent-mod';
    nextActionHandler = () => openShopModal();
  } else if (endgame.isPatchSystemUnlocked() && endgame.hasOnboardingGuide('patchTerminal')) {
    pill = tr('PATCH解放', 'PATCHES');
    text = tr(
      'パッチによる装備品の改造が解放されました',
      'Equipment crafting with Patches is now unlocked'
    );
    cta = 'PATCH ▶';
    accent = 'accent-mod';
    nextActionHandler = () => endgameUI?.openPatchModal();
  } else if (treeUnlocked && endgame.hasOnboardingGuide('stargazer')) {
    pill = `★ SG +${Math.max(1, skillManager.getAvailableStargazerPoints())}`;
    text = tr(
      'スターゲイザーポイントを獲得！特別な強化を実行しよう',
      'Earned a Stargazer Point! Unlock special frame upgrades'
    );
    cta = 'SKILL TREE ▶';
    accent = 'accent-sp';
    nextActionHandler = () => openSkillTreeFromBase();
  } else if (shopUnlocked && endgame.hasOnboardingGuide('shopEnhance') && endgame.isEnhanceUnlocked()) {
    pill = tr('武器強化', 'ENHANCE');
    text = tr(
      '武器の強化が解放されました（SHOPで確認）',
      'Weapon Enhancement is unlocked (Check SHOP)'
    );
    cta = 'SHOP ▶';
    accent = 'accent-shop';
    nextActionHandler = () => openShopModal();
  } else if (endgameUnlocked && endgame.hasOnboardingGuide('missionKey')) {
    pill = tr('KEY解放', 'KEYS');
    text = tr(
      'ミッションキーを入手！MISSION KEYSからキーを挿入しよう',
      'Mission Key acquired! Insert it via MISSION KEYS'
    );
    cta = 'MISSION KEYS ▶';
    accent = 'accent-mod';
    nextActionHandler = () => endgameUI?.openKeyModal(0);
  } else if (shopUnlocked && endgame.hasOnboardingGuide('shop')) {
    pill = tr('SHOP解放', 'SHOP');
    text = tr(
      'ショップが解放されました！新しい武器を確認しよう',
      'Shop unlocked! Check out new weapons'
    );
    cta = 'SHOP ▶';
    accent = 'accent-shop';
    nextActionHandler = () => openShopModal();
  } else if (modGuideActive) {
    pill = tr('MOD装着', 'EQUIP MOD');
    text = tr(
      '確定入手した「エンラージ L」をガレージの武器MODスロットへ装着しよう',
      'Equip your guaranteed "Enlarge L" into a weapon MOD slot in GARAGE'
    );
    cta = 'GARAGE ▶';
    accent = 'accent-mod';
    nextActionHandler = () => openGarageModal();
  } else if (treeUnlocked && endgame.hasOnboardingGuide('skillTree')) {
    pill = `SP +${Math.max(1, skillManager.skillPoints || 0)}`;
    text = tr(
      'スキルツリーが解放されました！SPを使ってスキルを取得しよう',
      'Skill Tree unlocked! Spend SP to allocate skills'
    );
    cta = 'SKILL TREE ▶';
    accent = 'accent-sp';
    nextActionHandler = () => openSkillTreeFromBase();
  } else if (treeUnlocked && skillManager.shouldShowStargazerSelection()) {
    pill = `★ SG +${skillManager.getAvailableStargazerPoints()}`;
    text = tr(
      'スターゲイザー（上級職ツリー）を選択できます。',
      'You can choose a Stargazer (advanced ascendancy tree).'
    );
    cta = 'STARGAZER ▶';
    accent = 'accent-sp';
    nextActionHandler = () => openSkillTreeFromBase();
  } else if (treeUnlocked && skillManager.skillPoints > 0) {
    pill = `SP +${skillManager.skillPoints}`;
    text = tr('未使用のスキルポイントがあります', 'You have unspent Skill Points');
    cta = 'SKILL TREE ▶';
    accent = 'accent-sp';
    nextActionHandler = () => openSkillTreeFromBase();
  } else if (treeUnlocked && skillManager.getAvailableStargazerPoints() > 0) {
    pill = `★ SG +${skillManager.getAvailableStargazerPoints()}`;
    text = tr('未使用のスターゲイザーポイントがあります', 'You have unspent Stargazer Points');
    cta = 'SKILL TREE ▶';
    accent = 'accent-sp';
    nextActionHandler = () => openSkillTreeFromBase();
  } else if (garageUnlocked && modManager.unseenCount > 0) {
    pill = `MOD +${modManager.unseenCount}`;
    text = tr('新規MODを獲得しました（ガレージで装着）', 'New MOD acquired (Equip in GARAGE)');
    cta = 'GARAGE ▶';
    accent = 'accent-mod';
    nextActionHandler = () => openGarageModal();
  } else if (canBuyNewWeapon && progression.ownedEquipment.size <= 2) {
    pill = 'SHOP';
    text = tr('新しい武器種を購入できます', 'New weapon types available to purchase');
    cta = 'SHOP ▶';
    accent = 'accent-shop';
    nextActionHandler = () => openShopModal();
  } else if (!progression.clearedMissions.has(2) && progression.isMissionUnlocked(2)) {
    pill = 'STEP 2';
    text = tr(
      'M2：センチネル（右クリックでパリィ＆体幹ブレイク）',
      'M2: Sentinel (Right-click to Parry & Break Posture)'
    );
    cta = tr('M2出撃 ▶', 'SORTIE M2 ▶');
    nextActionHandler = () => startMission(2);
  } else if (!progression.clearedMissions.has(3) && progression.isMissionUnlocked(3)) {
    pill = 'STEP 3';
    text = tr(
      'M3：ミサイルマン（ミサイルパリィで連鎖誘爆）',
      'M3: Missile Man (Parry missiles for chain detonations)'
    );
    cta = tr('M3出撃 ▶', 'SORTIE M3 ▶');
    nextActionHandler = () => startMission(3);
  } else if (garageUnlocked && modManager.inventory.length > 0 && totalEquippedModCells === 0) {
    pill = 'MOD';
    text = tr('所持MODを武器の2×4スロットへ装着しよう', 'Install owned MODs into your weapon 2×4 slots');
    cta = 'GARAGE ▶';
    accent = 'accent-mod';
    nextActionHandler = () => openGarageModal();
  } else if (!progression.clearedMissions.has(11)) {
    const nextM = highestUnlocked;
    pill = `M${nextM}`;
    text = tr('次のミッション：{0}', 'Next Mission: {0}', [getLocalizedMissionName(nextM)]);
    cta = tr('M{0}出撃 ▶', 'SORTIE M{0} ▶', [nextM]);
    nextActionHandler = () => startMission(nextM);
  } else if (firstInsertedKey) {
    pill = `Rank ${NS.toRoman(firstInsertedKey.rank)}`;
    text = tr('キー挿入中：M{0} Rank {1}', 'Key Active: M{0} Rank {1}', [firstInsertedKey.missionId, NS.toRoman(firstInsertedKey.rank)]);
    cta = tr('M{0}出撃 ▶', 'SORTIE M{0} ▶', [firstInsertedKey.missionId]);
    accent = 'accent-mod';
    nextActionHandler = () => startMission(firstInsertedKey.missionId);
  } else {
    pill = 'ENDGAME';
    text = tr(
      '各ミッションにキーを挿入してRank I〜XVI・マイルストーンへ挑戦',
      'Insert Mission Keys to challenge Ranks I–XVI & Milestones'
    );
    cta = tr('キー管理 ▶', 'KEYS ▶');
    accent = 'accent-shop';
    nextActionHandler = () => endgameUI?.openKeyModal(0);
  }

  ui.baseNextActionBar.className = `next-action-bar ${accent}`.trim();
  if (ui.baseNextActionPill) ui.baseNextActionPill.textContent = pill;
  ui.baseNextActionText.textContent = text;
  if (ui.baseNextActionCta) ui.baseNextActionCta.textContent = cta;
  scheduleRefreshOnboardingGuideBubble();
}

// ============================================================
// 初回解放オンボーディング吹き出しガイド（M1: SKILL TREE / M2: GARAGE→MOD / M3: SHOP）
// ============================================================
let _onboardingGuideTargetEl = null;
let _onboardingGuideExtraHighlights = [];
let _onboardingGuideActiveKey = null;
let _onboardingGuideRafId = 0;

function clearOnboardingGuideHighlight() {
  if (_onboardingGuideTargetEl) {
    _onboardingGuideTargetEl.classList.remove('guide-target-highlight', 'guide-skill', 'guide-mod', 'guide-shop', 'guide-key');
    _onboardingGuideTargetEl = null;
  }
  if (_onboardingGuideExtraHighlights.length > 0) {
    for (const el of _onboardingGuideExtraHighlights) {
      el?.classList.remove('guide-target-highlight', 'guide-skill', 'guide-mod', 'guide-shop', 'guide-key');
    }
    _onboardingGuideExtraHighlights = [];
  }
}

function hideModGuideArrows() {
  document.getElementById('mod-guide-arrow-item')?.classList.add('hidden');
  document.getElementById('mod-guide-arrow-slot')?.classList.add('hidden');
}

function hideOnboardingGuideBubble() {
  clearOnboardingGuideHighlight();
  hideModGuideArrows();
  _onboardingGuideActiveKey = null;
  const bubble = document.getElementById('onboarding-guide-bubble');
  if (bubble) bubble.classList.add('hidden');
}

function positionOnboardingGuideBubble(bubble, targetEl) {
  if (!bubble || !targetEl) return;
  const rect = targetEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    bubble.classList.add('hidden');
    return;
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bw = bubble.offsetWidth || 420;
  const bh = bubble.offsetHeight || 150;
  const gap = 16;
  const margin = 12;

  let side = 'right';
  let left = rect.right + gap;
  let top = rect.top + rect.height / 2 - bh / 2;

  if (left + bw <= vw - margin) {
    side = 'right';
    top = Math.max(margin, Math.min(vh - bh - margin, top));
    const arrowY = Math.max(18, Math.min(bh - 18, rect.top + rect.height / 2 - top));
    bubble.style.setProperty('--ogb-arrow-pos', `${Math.round(arrowY)}px`);
  } else if (rect.bottom + gap + bh <= vh - margin) {
    side = 'bottom';
    top = rect.bottom + gap;
    left = Math.max(margin, Math.min(vw - bw - margin, rect.left + rect.width / 2 - bw / 2));
    const arrowX = Math.max(18, Math.min(bw - 18, rect.left + rect.width / 2 - left));
    bubble.style.setProperty('--ogb-arrow-pos', `${Math.round(arrowX)}px`);
  } else {
    side = 'top';
    top = Math.max(margin, rect.top - gap - bh);
    left = Math.max(margin, Math.min(vw - bw - margin, rect.left + rect.width / 2 - bw / 2));
    const arrowX = Math.max(18, Math.min(bw - 18, rect.left + rect.width / 2 - left));
    bubble.style.setProperty('--ogb-arrow-pos', `${Math.round(arrowX)}px`);
  }

  bubble.dataset.side = side;
  bubble.style.left = `${Math.round(left)}px`;
  bubble.style.top = `${Math.round(top)}px`;
}

function refreshOnboardingGuideBubble() {
  const bubble = document.getElementById('onboarding-guide-bubble');
  if (!bubble) return;
  const kickerEl = document.getElementById('ogb-kicker');
  const titleEl = document.getElementById('ogb-title');
  const bodyEl = document.getElementById('ogb-body');

  // すでにスキルを1つでも振っている既存セーブ等はツリー誘導を自動完了扱い
  if (skillManager.allocatedIds.size > 0 && !endgame.skillTreeStartGuideDone) {
    endgame.markSkillTreeStartGuideDone();
  }

  const hasBlockingEndgameModal = Boolean(
    endgameUI &&
    (endgameUI.isAllEquipModalOpen ||
      endgameUI.isKeyTutorialOpen ||
      endgameUI.isPatchTutorialOpen ||
      endgameUI.isMilestoneModalOpen ||
      endgameUI.isPatchModalOpen ||
      endgameUI.isFilterModalOpen ||
      endgameUI.isArchiveModalOpen)
  );

  const blockedByOtherModal =
    gameState !== 'base' ||
    skillTreeUI.isOpen ||
    skillTreeUI.isTestModalOpen ||
    isPauseMenuOpen ||
    isOptionsModalOpen ||
    isControlsModalOpen ||
    isRecordsModalOpen ||
    isKeybindModalOpen ||
    isCinematicLogOpen ||
    isCreditsOpen ||
    hasBlockingEndgameModal;

  if (blockedByOtherModal) {
    hideOnboardingGuideBubble();
    return;
  }

  // SHOP画面中：武器強化／イレギュラーMODタブへのメッセージ無し矢印を表示
  if (isShopOpen) {
    bubble.classList.add('hidden');
    clearOnboardingGuideHighlight();
    hideModGuideArrows();
    const irrActive = endgame.hasOnboardingGuide('shopIrregular') && endgame.isIrregularModUnlocked();
    const enhActive = endgame.hasOnboardingGuide('shopEnhance') && endgame.isEnhanceUnlocked();
    const targetTab = irrActive
      ? document.getElementById('btn-shop-tab-irregular')
      : enhActive
        ? document.getElementById('btn-shop-tab-enhance')
        : null;
    if (!targetTab || targetTab.classList.contains('hidden')) {
      _onboardingGuideActiveKey = null;
      return;
    }
    _onboardingGuideActiveKey = irrActive ? 'shopIrregular' : 'shopEnhance';
    const r = targetTab.getBoundingClientRect();
    const arrowItem = document.getElementById('mod-guide-arrow-item');
    if (arrowItem && r.width > 0 && r.height > 0) {
      targetTab.classList.add('guide-target-highlight', irrActive ? 'guide-mod' : 'guide-shop');
      _onboardingGuideExtraHighlights.push(targetTab);
      arrowItem.dataset.dir = 'down';
      arrowItem.style.left = `${Math.round(r.left + r.width / 2 - 14)}px`;
      arrowItem.style.top = `${Math.max(8, Math.round(r.top - 30))}px`;
      arrowItem.classList.remove('hidden');
    }
    return;
  }

  // MOD画面中：メッセージ無しの矢印2本（エンラージ L と スロット左側）のみ表示
  if (isModModalOpen) {
    bubble.classList.add('hidden');
    clearOnboardingGuideHighlight();
    hideModGuideArrows();
    if (!endgame.hasOnboardingGuide('mod')) {
      _onboardingGuideActiveKey = null;
      return;
    }
    _onboardingGuideActiveKey = 'mod';

    const targetModCard =
      document.querySelector('#mod-inventory-list [data-mod-type="enlarge"]') ||
      document.querySelector('#mod-inventory-list [data-select-mod]');
    const boardEl = ui.modBoardGrid;

    const arrowItem = document.getElementById('mod-guide-arrow-item');
    if (arrowItem && targetModCard) {
      const r = targetModCard.getBoundingClientRect();
      const listRect = ui.modInventoryList ? ui.modInventoryList.getBoundingClientRect() : null;
      const inView =
        r.width > 0 &&
        r.height > 0 &&
        (!listRect || (r.bottom > listRect.top + 8 && r.top < listRect.bottom - 8));
      if (inView) {
        targetModCard.classList.add('guide-target-highlight', 'guide-mod');
        _onboardingGuideExtraHighlights.push(targetModCard);
        arrowItem.dataset.dir = 'down';
        arrowItem.style.left = `${Math.round(r.left + r.width / 2 - 14)}px`;
        arrowItem.style.top = `${Math.max(8, Math.round(r.top - 30))}px`;
        arrowItem.classList.remove('hidden');
      }
    }

    const arrowSlot = document.getElementById('mod-guide-arrow-slot');
    if (arrowSlot && boardEl) {
      const br = boardEl.getBoundingClientRect();
      if (br.width > 0 && br.height > 0) {
        boardEl.classList.add('guide-target-highlight', 'guide-mod');
        _onboardingGuideExtraHighlights.push(boardEl);
        arrowSlot.dataset.dir = 'right';
        arrowSlot.style.left = `${Math.max(6, Math.round(br.left - 34))}px`;
        arrowSlot.style.top = `${Math.round(br.top + br.height * 0.34 - 14)}px`;
        arrowSlot.classList.remove('hidden');
      }
    }
    return;
  }

  hideModGuideArrows();
  let spec = null;

  if (endgameUI && endgameUI.isKeyModalOpen) {
    // M11誘導ステップ2：MISSION KEYSモーダル内の「M1へ挿入」ボタンへ吹き出し誘導
    if (endgame.hasOnboardingGuide('missionKey')) {
      const insertBtn =
        document.querySelector('#key-modal-list [data-insert-key][data-key-mission="1"]') ||
        document.querySelector('#key-modal-list [data-insert-key]');
      if (insertBtn) {
        spec = {
          key: 'missionKey',
          theme: 'key',
          target: insertBtn,
          kicker: 'HT-09',
          title: '',
          body: tr(
            'ミッションキーが挿入されたミッションは難易度が上昇しますが、\n' +
              '他のミッションキーや特別な効果を持った装備品が入手できます。\n' +
              '通常のミッションキーは、使用しても消費されません。\n' +
              'ミッションキーを挿入して、Rank Iのミッションに挑戦しましょう。',
            'Inserting a Mission Key raises mission difficulty,\n' +
              'but unlocks higher-rank keys and equipment with special affixes.\n' +
              'Normal Mission Keys are never consumed on use.\n' +
              'Insert a key and challenge a Rank I mission!'
          ),
        };
      }
    }
  } else if (isGarageOpen) {
    // M2誘導ステップ2：ガレージ内の武器「MOD」ボタンへ誘導
    if (endgame.hasOnboardingGuide('mod')) {
      const equipPane = document.getElementById('garage-equip-pane');
      const isEquipTabVisible = !equipPane || !equipPane.classList.contains('hidden');
      const modBtn = isEquipTabVisible ? document.querySelector('#garage-paperdoll [data-open-mod-weapon]') : null;
      if (modBtn) {
        spec = {
          key: 'mod',
          theme: 'mod',
          target: modBtn,
          kicker: 'HT-09',
          title: '',
          body: tr(
            'MODボタンをクリックし、MODスロットに装着してください。',
            'Click the MOD button and install your MOD into the grid.'
          ),
        };
      }
    }
  } else {
    // 基地画面：直近で解放された施設を優先してボタンから吹き出し誘導
    const treeUnlocked = progression.isSkillTreeUnlocked();
    const garageUnlocked = progression.isGarageUnlocked(modManager.inventory.length);
    const shopUnlocked = progression.isShopUnlocked();
    const endgameUnlocked = endgame.isEndgameUnlocked(progression);
    const patchUnlocked = endgame.isPatchSystemUnlocked();
    const keyBtn = document.getElementById('btn-open-key-modal');
    const patchBtn = document.getElementById('btn-open-patch-terminal');

    if (shopUnlocked && endgame.hasOnboardingGuide('shopIrregular') && endgame.isIrregularModUnlocked() && ui.btnOpenShop && !ui.btnOpenShop.classList.contains('hidden')) {
      spec = {
        key: 'shopIrregular',
        theme: 'mod',
        target: ui.btnOpenShop,
        kicker: 'HT-09',
        title: '',
        body: tr('MODのイレギュラー化が解放されました。', 'MOD Irregularization is now unlocked.'),
      };
    } else if (patchUnlocked && endgame.hasOnboardingGuide('patchTerminal') && patchBtn && !patchBtn.classList.contains('hidden')) {
      spec = {
        key: 'patchTerminal',
        theme: 'mod',
        target: patchBtn,
        kicker: 'HT-09',
        title: '',
        body: tr('パッチによる装備品の改造が解放されました。', 'Equipment crafting with Patches is now unlocked.'),
      };
    } else if (treeUnlocked && endgame.hasOnboardingGuide('stargazer') && ui.btnOpenSkillTree && !ui.btnOpenSkillTree.classList.contains('hidden')) {
      spec = {
        key: 'stargazer',
        theme: 'key',
        target: ui.btnOpenSkillTree,
        kicker: 'HT-09',
        title: '',
        body: tr(
          'スターゲイザーポイントを獲得しました。\n機体の特別な強化が実行できます。',
          'You earned a Stargazer Point.\nSpecial ascendancy upgrades are now available.'
        ),
      };
    } else if (shopUnlocked && endgame.hasOnboardingGuide('shopEnhance') && endgame.isEnhanceUnlocked() && ui.btnOpenShop && !ui.btnOpenShop.classList.contains('hidden')) {
      spec = {
        key: 'shopEnhance',
        theme: 'shop',
        target: ui.btnOpenShop,
        kicker: 'HT-09',
        title: '',
        body: tr('武器の強化が解放されました。', 'Weapon Enhancement is now unlocked.'),
      };
    } else if (endgameUnlocked && endgame.hasOnboardingGuide('missionKey') && keyBtn && !keyBtn.classList.contains('hidden')) {
      spec = {
        key: 'missionKey',
        theme: 'key',
        target: keyBtn,
        kicker: 'HT-09',
        title: '',
        body: tr(
          'ミッションキーを入手しました。\n挿入することでミッションを強化します。\nMISSION KEYSを開いてキーを挿入しましょう。',
          'You obtained a Mission Key.\nInsert it to power up missions and drops.\nOpen MISSION KEYS to insert your key.'
        ),
      };
    } else if (shopUnlocked && endgame.hasOnboardingGuide('shop') && ui.btnOpenShop && !ui.btnOpenShop.classList.contains('hidden')) {
      spec = {
        key: 'shop',
        theme: 'shop',
        target: ui.btnOpenShop,
        kicker: 'HT-09',
        title: '',
        body: tr(
          'ショップが解放されました。\n新しい武器を購入できます。\nSHOPを開いて確認しましょう。',
          'SHOP is now unlocked.\nYou can purchase new weapon types.\nOpen SHOP to inspect your options.'
        ),
      };
    } else if (garageUnlocked && endgame.hasOnboardingGuide('mod') && ui.btnOpenGarage && !ui.btnOpenGarage.classList.contains('hidden')) {
      spec = {
        key: 'mod',
        theme: 'mod',
        target: ui.btnOpenGarage,
        kicker: 'HT-09',
        title: '',
        body: tr(
          'MODを入手しました。\n獲得したMODで武器を強化できます。\nGARAGEを開いて武器にMODを装着しましょう。',
          'You obtained a MOD.\nInstall MODs to customize and power up weapons.\nOpen GARAGE to equip it.'
        ),
      };
    } else if (treeUnlocked && endgame.hasOnboardingGuide('skillTree') && ui.btnOpenSkillTree && !ui.btnOpenSkillTree.classList.contains('hidden')) {
      spec = {
        key: 'skillTree',
        theme: 'skill',
        target: ui.btnOpenSkillTree,
        kicker: 'HT-09',
        title: '',
        body: tr(
          'スキルツリーが解放されました\n獲得したスキルポイントでスキルを獲得できます。\nSKILL TREEを開いて自機を強化しましょう。',
          'SKILL TREE is now unlocked.\nSpend Skill Points to upgrade your frame.\nOpen SKILL TREE to allocate nodes.'
        ),
      };
    }
  }

  if (!spec || !spec.target) {
    hideOnboardingGuideBubble();
    return;
  }

  clearOnboardingGuideHighlight();
  _onboardingGuideTargetEl = spec.target;
  _onboardingGuideActiveKey = spec.key;
  spec.target.classList.add('guide-target-highlight', `guide-${spec.theme}`);

  bubble.className = `theme-${spec.theme}`;
  if (kickerEl) kickerEl.textContent = spec.kicker;
  if (titleEl) {
    titleEl.textContent = spec.title || '';
    titleEl.classList.toggle('hidden', !spec.title);
  }
  if (bodyEl) bodyEl.textContent = spec.body;
  bubble.classList.remove('hidden');

  positionOnboardingGuideBubble(bubble, spec.target);
}

function scheduleRefreshOnboardingGuideBubble() {
  if (_onboardingGuideRafId) cancelAnimationFrame(_onboardingGuideRafId);
  _onboardingGuideRafId = requestAnimationFrame(() => {
    _onboardingGuideRafId = 0;
    refreshOnboardingGuideBubble();
  });
}

function openSkillTreeFromBase() {
  // スキルを実際に1つ取得するか×を押すまでツリー誘導は消さない
  closeBaseModals();
  skillTreeUI.openSkillTree();
  refreshBaseProgressionUI();
}

function refreshBaseProgressionUI() {
  if (ui.baseLevelText) {
    const req = progression.getXpToNext();
    const xpTxt = progression.level >= 100 ? 'MAX' : `${progression.xp}/${req}`;
    ui.baseLevelText.textContent = `LV.${progression.level} (EXP ${xpTxt})`;
  }
  if (ui.baseMoneyText) {
    ui.baseMoneyText.textContent = `$${progression.money.toLocaleString()}`;
  }
  if (ui.baseEquipBadge) {
    const { mainSpec, subSpec1, subSpec2 } = getActiveWeaponSpecs();
    const noneTxt = tr('なし', 'None');
    if (activeSkillStats && activeSkillStats.dualGunOnly) {
      ui.baseEquipBadge.textContent = tr('機銃1: {0} / 機銃2: {1}', 'Gun 1: {0} / Gun 2: {1}', [subSpec1 ? subSpec1.displayName : noneTxt, subSpec2 ? subSpec2.displayName : noneTxt]);
    } else {
      ui.baseEquipBadge.textContent = tr('武器1: {0} / 武器2: {1}', 'Weapon 1: {0} / Weapon 2: {1}', [mainSpec ? mainSpec.displayName : noneTxt, subSpec1 ? subSpec1.displayName : noneTxt]);
    }
  }
  if (ui.facilitySubRecords) {
    const rec = endgame.combatRecords || {};
    const finalLogUnlocked = Boolean(endgame.claimedMilestones && endgame.claimedMilestones.has('MS-16'));
    if (finalLogUnlocked) {
      const uberCnt = endgame.getClearedUberMissionIds ? endgame.getClearedUberMissionIds().length : 0;
      const totalUniq = Array.isArray(NS.UNIQUE_EQUIPMENT_LIST) ? NS.UNIQUE_EQUIPMENT_LIST.length : 0;
      const gotUniq = endgame.discoveredUniqueIds ? endgame.discoveredUniqueIds.size : 0;
      const leftTxt = uberCnt > 0 ? `UBER ${uberCnt}/7` : `CLEAR ${rec.totalClears || 0}`;
      ui.facilitySubRecords.textContent = `${leftTxt} / UNIQ ${gotUniq}/${totalUniq}`;
    } else {
      ui.facilitySubRecords.textContent = `CLEAR ${rec.totalClears || 0}`;
    }
  }
  updateBaseUnlocksAndGuide();
  renderDifficultySelector();
}

function closeBaseModals() {
  isShopOpen = false;
  isGarageOpen = false;
  isModModalOpen = false;
  isPauseMenuOpen = false;
  isOptionsModalOpen = false;
  isControlsModalOpen = false;
  isRecordsModalOpen = false;
  isKeybindModalOpen = false;
  keybindListeningAction = null;
  selectedModUid = null;
  selectedModShape = null;
  hoverBoardCell = null;
  modSellMode = false;
  modSelectedSellUids.clear();
  ui.shopModal?.classList.add('hidden');
  ui.garageModal?.classList.add('hidden');
  ui.modModal?.classList.add('hidden');
  ui.pauseMenuModal?.classList.add('hidden');
  ui.optionsModal?.classList.add('hidden');
  ui.controlsModal?.classList.add('hidden');
  ui.recordsModal?.classList.add('hidden');
  ui.keybindModal?.classList.add('hidden');
  endgameUI?.closeModals();
  scheduleRefreshOnboardingGuideBubble();
}

function toggleControlsModal(forceState = null) {
  const next = forceState === null ? !isControlsModalOpen : Boolean(forceState);
  isControlsModalOpen = next;
  if (next) {
    ui.controlsModal?.classList.remove('hidden');
    canvas.classList.remove('hide-cursor');
  } else {
    ui.controlsModal?.classList.add('hidden');
    if (gameState === 'playing' && !isPauseMenuOpen) canvas.classList.add('hide-cursor');
  }
  scheduleRefreshOnboardingGuideBubble();
}

function renderPauseMenuState() {
  const inCombat = gameState === 'playing';
  if (ui.pauseMenuKicker) ui.pauseMenuKicker.textContent = inCombat ? (isTrainingMode ? 'TRAINING PAUSED' : 'PAUSED') : 'SYSTEM';
  if (ui.pauseMenuTitle) {
    ui.pauseMenuTitle.textContent = inCombat
      ? tr('PAUSED // 一時停止', 'PAUSED')
      : tr('MENU // システムメニュー', 'MENU // SYSTEM');
  }
  if (ui.btnPauseResume) {
    ui.btnPauseResume.textContent = inCombat ? tr('ゲームに戻る [Esc]', 'Resume [Esc]') : tr('閉じる [Esc]', 'Close [Esc]');
  }
  if (ui.btnPauseDummyAttack) {
    const showDummyAtk = inCombat && isTrainingMode && boss instanceof TrainingDummy;
    ui.btnPauseDummyAttack.classList.toggle('hidden', !showDummyAtk);
    if (showDummyAtk) {
      const atkOn = Boolean(boss.attackEnabled);
      ui.btnPauseDummyAttack.textContent = tr('カカシ攻撃: {0}', 'Dummy Atk: {0}', [atkOn ? 'ON' : 'OFF']);
      ui.btnPauseDummyAttack.classList.toggle('danger', atkOn);
    }
  }
  if (ui.btnPauseRetry) {
    ui.btnPauseRetry.classList.toggle('hidden', !inCombat);
    ui.btnPauseRetry.textContent = isTrainingMode
      ? tr('DPS計測をリセット', 'Reset DPS Meter')
      : tr('ミッションをリトライ', 'Retry Mission');
  }
  if (ui.btnPauseBase) {
    ui.btnPauseBase.classList.toggle('hidden', !inCombat);
    ui.btnPauseBase.textContent = isTrainingMode
      ? tr('ガレージへ戻る', 'Back to Garage')
      : tr('基地へ帰還', 'Return to Base');
  }
  if (ui.rangePauseMasterVol) {
    const pct = Math.round((userSettings.masterVolume ?? 0.85) * 100);
    ui.rangePauseMasterVol.value = String(pct);
    if (ui.valPauseMasterVol) ui.valPauseMasterVol.textContent = `${pct}%`;
  }
  if (ui.btnPauseToggleSe) {
    const on = Boolean(userSettings.sfxEnabled);
    ui.btnPauseToggleSe.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleSe.classList.toggle('primary', on);
  }
  if (ui.rangePauseSfxVol) {
    const pct = Math.round((userSettings.sfxVolume ?? 0.85) * 100);
    ui.rangePauseSfxVol.value = String(pct);
    if (ui.valPauseSfxVol) ui.valPauseSfxVol.textContent = `${pct}%`;
  }
  if (ui.btnPauseToggleBgm) {
    const on = Boolean(userSettings.bgmEnabled);
    ui.btnPauseToggleBgm.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleBgm.classList.toggle('primary', on);
  }
  if (ui.rangePauseBgmVol) {
    const pct = Math.round((userSettings.bgmVolume ?? 0.7) * 100);
    ui.rangePauseBgmVol.value = String(pct);
    if (ui.valPauseBgmVol) ui.valPauseBgmVol.textContent = `${pct}%`;
  }
  if (ui.rangePauseAllyAlpha) {
    const pct = Math.round((userSettings.allyEffectAlpha ?? 1.0) * 100);
    ui.rangePauseAllyAlpha.value = String(pct);
    if (ui.valPauseAllyAlpha) ui.valPauseAllyAlpha.textContent = `${pct}%`;
  }
  if (ui.btnPauseToggleHcBullets) {
    const on = Boolean(userSettings.highContrastBullets);
    ui.btnPauseToggleHcBullets.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleHcBullets.classList.toggle('primary', on);
  }
  if (ui.btnPauseToggleDmgMode) {
    const m = userSettings.damageNumberMode || 'all';
    const labels = {
      all: tr('全表示', 'All'),
      crit: tr('クリのみ', 'Crits Only'),
      off: 'OFF',
    };
    ui.btnPauseToggleDmgMode.textContent = labels[m] || labels.all;
    ui.btnPauseToggleDmgMode.classList.toggle('primary', m !== 'off');
  }
  if (ui.btnPauseToggleReduceFlash) {
    const on = Boolean(userSettings.reduceFlash);
    ui.btnPauseToggleReduceFlash.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleReduceFlash.classList.toggle('primary', on);
  }
  if (ui.btnPauseToggleShake) {
    const on = Boolean(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.shakeEnabled);
    ui.btnPauseToggleShake.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleShake.classList.toggle('primary', on);
  }
  if (ui.btnPauseToggleCamera) {
    const mode = userSettings.cameraMode || 'fixed';
    const labelMap = {
      fixed: tr('固定', 'Fixed'),
      subtle: tr('控えめ', 'Subtle'),
      full: tr('標準', 'Standard'),
    };
    ui.btnPauseToggleCamera.textContent = labelMap[mode] || labelMap.fixed;
    ui.btnPauseToggleCamera.classList.toggle('primary', mode !== 'fixed');
  }
  if (ui.btnPauseToggleAutoProtectUnique) {
    const on = userSettings.autoProtectUnique !== false;
    ui.btnPauseToggleAutoProtectUnique.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleAutoProtectUnique.classList.toggle('primary', on);
  }
  if (ui.btnPauseToggleAutoSellMod) {
    const on = Boolean(userSettings.autoSellDupModEnabled);
    ui.btnPauseToggleAutoSellMod.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleAutoSellMod.classList.toggle('primary', on);
  }
  if (ui.inputPauseAutoSellModKeep) {
    ui.inputPauseAutoSellModKeep.value = String(userSettings.autoSellDupModKeep || 3);
  }
}

function toggleOptionsModal(forceState = null) {
  const next = forceState === null ? !isOptionsModalOpen : Boolean(forceState);
  isOptionsModalOpen = next;
  if (next) {
    renderPauseMenuState();
    ui.optionsModal?.classList.remove('hidden');
    canvas.classList.remove('hide-cursor');
  } else {
    ui.optionsModal?.classList.add('hidden');
    if (gameState === 'playing' && !isPauseMenuOpen && !isControlsModalOpen && !isKeybindModalOpen) {
      canvas.classList.add('hide-cursor');
    }
  }
  scheduleRefreshOnboardingGuideBubble();
}

function togglePauseMenu(forceState = null) {
  const next = forceState === null ? !isPauseMenuOpen : Boolean(forceState);
  isPauseMenuOpen = next;
  if (next) {
    flushAllPendingSaves();
    keys.clear();
    inputState.shieldHeld = false;
    inputState.saberHeld = false;
    inputState.subWeaponHeld = false;
    renderPauseMenuState();
    ui.pauseMenuModal?.classList.remove('hidden');
    canvas.classList.remove('hide-cursor');
  } else {
    isOptionsModalOpen = false;
    ui.optionsModal?.classList.add('hidden');
    lastPauseClosedAt = performance.now();
    ui.pauseMenuModal?.classList.add('hidden');
    if (gameState === 'playing') canvas.classList.add('hide-cursor');
  }
  scheduleRefreshOnboardingGuideBubble();
}

function openShopModal() {
  endgame.setOnboardingGuide('shop', false);
  closeBaseModals();
  if (endgameUI) {
    if (endgame.hasOnboardingGuide('shopIrregular') && endgameUI.shopActiveTab === 'irregular') {
      endgameUI.shopActiveTab = 'buy';
    } else if (endgame.hasOnboardingGuide('shopEnhance') && endgameUI.shopActiveTab === 'enhance') {
      endgameUI.shopActiveTab = 'buy';
    }
  }
  isShopOpen = true;
  renderShopModal();
  ui.shopModal?.classList.remove('hidden');
  refreshBaseProgressionUI();
  scheduleRefreshOnboardingGuideBubble();
}

function openGarageModal() {
  closeBaseModals();
  modManager.markAllSeen();
  if (endgame.hasOnboardingGuide('mod') && endgameUI) {
    endgameUI.garageLeftTab = 'equip';
  }
  isGarageOpen = true;
  renderGarageModal();
  ui.garageModal?.classList.remove('hidden');
  scheduleRefreshOnboardingGuideBubble();
}

function openModModal(weaponTarget) {
  // MOD誘導は実際にMODをスロットへ装着するか×を押すまで消さない
  closeBaseModals();
  modManager.markAllSeen();
  if (endgame.hasOnboardingGuide('mod')) {
    modFilterCategory = 'all';
    modFilterSize = 0;
    modFilterQuery = '';
    modSortMode = 'newest';
    if (ui.modFilterSearch) ui.modFilterSearch.value = '';
    if (ui.modSortSelect) ui.modSortSelect.value = 'newest';
  }
  if (weaponTarget && endgame.getEquipmentByUid(weaponTarget)) {
    modTargetWeaponId = weaponTarget;
  } else {
    const fallbackItem =
      (weaponTarget && endgame.equipment.find((it) => it.baseId === weaponTarget)) ||
      endgame.getEquippedItem('weapon1') ||
      endgame.getEquippedItem('weapon2');
    modTargetWeaponId = fallbackItem ? fallbackItem.uid : weaponTarget || 'saber';
  }
  isModModalOpen = true;
  selectedModUid = null;
  selectedModShape = null;
  hoverBoardCell = null;
  modSellMode = false;
  modSelectedSellUids.clear();
  renderModModal();
  ui.modModal?.classList.remove('hidden');
  if (endgame.hasOnboardingGuide('mod')) {
    requestAnimationFrame(() => {
      document.querySelector('#mod-inventory-list [data-mod-type="enlarge"]')?.scrollIntoView({ block: 'nearest' });
      scheduleRefreshOnboardingGuideBubble();
    });
  } else {
    scheduleRefreshOnboardingGuideBubble();
  }
}

const WEAPON_ICON_MAP = {
  saber: '⚔',
  beam: '🔥',
  rifle: '🔫',
  missile_pod: '🚀',
  pulse_emitter: '⚡',
};

function buildWeaponIconButtonHtml(weaponId) {
  const icon = WEAPON_ICON_MAP[weaponId] || '⚙';
  const grid = modManager.getBoardGrid(weaponId);
  const used = modManager.getUsedCellCount(weaponId);
  const total = MOD_BOARD_ROWS * MOD_BOARD_COLS;
  let cellsHtml = '';
  for (let r = 0; r < MOD_BOARD_ROWS; r++) {
    for (let c = 0; c < MOD_BOARD_COLS; c++) {
      const uid = grid[r][c];
      const mod = uid ? modManager.getModByUid(uid) : null;
      const def = mod ? MOD_CATALOG[mod.typeId] : null;
      const bg = def ? `background:${def.color};border-color:#ffffff88;` : '';
      cellsHtml += `<span class="weapon-mini-cell" style="${bg}"></span>`;
    }
  }
  return `
    <button type="button" class="weapon-icon-btn" data-open-mod="${weaponId}" title="${tr('クリックしてMOD装備画面を開く', 'Click to open MOD Bay')}">
      <span class="weapon-icon-symbol">${icon}</span>
      <span class="weapon-mini-board">${cellsHtml}</span>
      <span class="weapon-icon-mod-lbl">MOD ${used}/${total}</span>
    </button>
  `;
}

function buildModShapePreviewHtml(shape, color) {
  if (!Array.isArray(shape) || shape.length === 0) return '';
  const bounds = getShapeBounds(shape);
  const cellSet = new Set(shape.map(([r, c]) => `${r},${c}`));
  let html = '';
  for (let r = 0; r < bounds.rows; r++) {
    for (let c = 0; c < bounds.cols; c++) {
      if (cellSet.has(`${r},${c}`)) {
        html += `<span class="mod-shape-cell" style="background:${color};box-shadow:0 0 6px ${color}88;"></span>`;
      } else {
        html += `<span class="mod-shape-cell empty"></span>`;
      }
    }
  }
  return `<div class="mod-shape-preview" style="grid-template-columns:repeat(${bounds.cols}, 13px);grid-template-rows:repeat(${bounds.rows}, 13px);">${html}</div>`;
}

function rotateSelectedMod() {
  if (!selectedModUid || !selectedModShape) return;
  selectedModShape = rotateShape90(selectedModShape);
  effects.unlockAudio();
  effects.playUiModRotate();
  renderModModal();
}

function renderModModal() {
  if (!ui.modModal) return;
  const eqItem = endgame.getEquipmentByUid(modTargetWeaponId);
  const spec = eqItem
    ? endgame.getEffectiveWeaponSpec(eqItem)
    : MAIN_WEAPON_CATALOG[modTargetWeaponId] || EQUIPMENT_CATALOG[modTargetWeaponId] || SABER_SPEC;
  const titleName = eqItem ? endgame.getEquipmentDisplayName(eqItem) : getLocalizedWeaponName(spec);
  const used = modManager.getUsedCellCount(modTargetWeaponId);
  const maxCells = modManager.getMaxCellCount(modTargetWeaponId);
  const displayRows = MOD_BOARD_MAX_ROWS;

  if (ui.modModalTitle) {
    ui.modModalTitle.textContent = `MOD BAY // ${titleName}`;
  }
  if (ui.modBoardCaption) {
    ui.modBoardCaption.textContent = tr('MODスロット（{0}/{1} マス使用・最大3×4=12枠 ／ 3行目は増設パッチで解放）', 'MOD Slots ({0}/{1} cells used • Max 3×4=12  |  Row 3 unlocked via Expand Patch)', [used, maxCells]);
  }

  // ボードセル描画＋配置プレビュー計算
  const grid = modManager.getBoardGrid(modTargetWeaponId);
  const placements = modManager.getEquippedPlacements(modTargetWeaponId);
  const anchorLabelMap = new Map();
  for (const p of placements) {
    if (p.shape.length > 0) {
      const [dr, dc] = p.shape[0];
      anchorLabelMap.set(`${p.row + dr},${p.col + dc}`, p.uid);
    }
  }

  const selectedModObj = selectedModUid ? modManager.getModByUid(selectedModUid) : null;
  const selectedIsDup = selectedModObj
    ? modManager.hasSameFamilyEquipped(modTargetWeaponId, selectedModObj.typeId, selectedModUid)
    : false;

  const previewCells = new Set();
  let previewValid = false;
  if (selectedModUid && selectedModShape && hoverBoardCell) {
    previewValid =
      !selectedIsDup &&
      modManager.canPlaceMod(
        modTargetWeaponId,
        selectedModShape,
        hoverBoardCell.row,
        hoverBoardCell.col,
        selectedModUid
      );
    for (const [dr, dc] of selectedModShape) {
      const rr = hoverBoardCell.row + dr;
      const cc = hoverBoardCell.col + dc;
      if (rr >= 0 && rr < displayRows && cc >= 0 && cc < MOD_BOARD_COLS) {
        previewCells.add(`${rr},${cc}`);
      }
    }
  }

  if (ui.modBoardGrid) {
    let boardHtml = '';
    for (let r = 0; r < displayRows; r++) {
      for (let c = 0; c < MOD_BOARD_COLS; c++) {
        const key = `${r},${c}`;
        const unlocked = modManager.isCellUnlocked(modTargetWeaponId, r, c);
        const uid = grid[r][c];
        const mod = uid ? modManager.getModByUid(uid) : null;
        const def = mod ? MOD_CATALOG[mod.typeId] : null;
        const isPreview = previewCells.has(key);
        const cls = [
          'mod-cell',
          !unlocked ? 'locked-cell' : '',
          uid ? 'occupied' : '',
          isPreview ? (previewValid ? 'preview-valid' : 'preview-invalid') : '',
        ]
          .filter(Boolean)
          .join(' ');
        const isIrr = Boolean(mod && mod.irregular);
        const style = def
          ? isIrr
            ? 'background:linear-gradient(135deg,#c026d3,#7e22ce);border-color:#f5d0fe;box-shadow:0 0 10px rgba(217,70,239,0.55);'
            : `background:${def.color};border-color:#ffffffbb;`
          : '';
        const dispName = mod ? getModDisplayName(mod) : '';
        const isAnchor = anchorLabelMap.get(key) === uid;
        const inner = !unlocked
          ? '<span style="font-size:12px;color:#4a6080;">🔒</span>'
          : def
            ? `<span class="mod-cell-name">${isAnchor ? dispName : '●'}</span>`
            : '';
        const title = !unlocked
          ? tr('未解放スロット（パッチターミナルで増設パッチを使用して解放）', 'Locked Slot (Unlock at Patch Terminal using Expand Patches)')
          : def
            ? tr('{0}（{1}） - クリックで取り外し', '{0} ({1}) — Click to remove', [dispName, getModEffectSummary(mod)])
            : tr('空きマス（選択中MODをクリックで装着）', 'Empty Cell (Click to install selected MOD)');
        boardHtml += `<div class="${cls}" data-board-r="${r}" data-board-c="${c}" data-occ-uid="${uid || ''}" style="${style}" title="${title}">${inner}</div>`;
      }
    }
    ui.modBoardGrid.innerHTML = boardHtml;

    ui.modBoardGrid.querySelectorAll('.mod-cell').forEach((cell) => {
      const r = Number(cell.dataset.boardR);
      const c = Number(cell.dataset.boardC);
      const occUid = cell.dataset.occUid;

      cell.addEventListener('mouseenter', () => {
        if (!selectedModUid) return;
        if (!hoverBoardCell || hoverBoardCell.row !== r || hoverBoardCell.col !== c) {
          hoverBoardCell = { row: r, col: c };
          renderModModal();
        }
      });

      cell.addEventListener('click', () => {
        effects.unlockAudio();
        if (selectedModUid && selectedModShape) {
          const res = modManager.equipMod(modTargetWeaponId, selectedModUid, r, c, selectedModShape);
          if (res.ok) {
            selectedModUid = null;
            selectedModShape = null;
            hoverBoardCell = null;
            if (endgame.hasOnboardingGuide('mod')) {
              endgame.setOnboardingGuide('mod', false);
            }
            effects.playUiEquip();
            renderModModal();
            refreshBaseProgressionUI();
            return;
          }
          if (res.reason === 'duplicate_type') {
            skillTreeUI.showToast(
              tr(
                '同じ種類のMODは重複装備できません（サイズ違いも同種扱い）',
                'Cannot equip duplicate MODs of the same type (different sizes share a family)'
              ),
              'error'
            );
          }
          effects.playUiError();
          return;
        }
        if (occUid) {
          modManager.unequipMod(modTargetWeaponId, occUid);
          effects.playUiCancel();
          renderModModal();
        }
      });

      cell.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (selectedModUid && selectedModShape) {
          rotateSelectedMod();
        } else if (occUid) {
          modManager.unequipMod(modTargetWeaponId, occUid);
          effects.playUiCancel();
          renderModModal();
        }
      });
    });
  }

  // 武器実効スペック Before -> After プレビュー
  if (ui.modWeaponPreview && typeof computeWeaponDisplayStats === 'function') {
    const msNow = modManager.computeWeaponModStats(modTargetWeaponId);
    const wsBase = computeWeaponDisplayStats(spec, activeSkillStats, null);
    const wsNow = computeWeaponDisplayStats(spec, activeSkillStats, msNow);
    const row = (lbl, a, b, unit = '', dec = 1, lowerBetter = false) => {
      const diff = b - a;
      const changed = Math.abs(diff) >= (dec === 0 ? 0.5 : 0.05);
      const cls = !changed ? '' : (lowerBetter ? diff < 0 : diff > 0) ? 'tip-diff-up' : 'tip-diff-down';
      const valTxt = changed
        ? `${a.toFixed(dec)} → <span class="${cls}">${b.toFixed(dec)}${unit}</span>`
        : `${b.toFixed(dec)}${unit}`;
      return `<div class="garage-stat-row"><span>${lbl}</span><b>${valTxt}</b></div>`;
    };
    ui.modWeaponPreview.innerHTML =
      `<div style="font-size:10px;font-weight:900;color:#6ef7ff;letter-spacing:0.08em;">${tr('WEAPON SPEC // 装着後の実効性能', 'WEAPON SPEC // EFFECTIVE STATS')}</div>` +
      row(tr('実効DPS', 'Effective DPS'), wsBase.effDps, wsNow.effDps, tr(' /秒', ' /s'), 1) +
      row(spec.isHeatWeapon ? tr('毎秒熱ダメージ', 'Thermal DMG / s') : tr('単発ダメージ', 'Damage / Hit'), wsBase.effDamage, wsNow.effDamage, wsNow.damageUnit, 1) +
      row(tr('攻撃速度', 'Attack Speed'), wsBase.effAps, wsNow.effAps, ` ${wsNow.apsSuffix}`, 2) +
      (wsNow.effMag !== null ? row(tr('マガジンサイズ', 'Magazine Size'), wsBase.effMag, wsNow.effMag, tr(' 発', ' rds'), 0) : '') +
      (wsNow.effReload !== null ? row(tr('リロード時間', 'Reload Time'), wsBase.effReload, wsNow.effReload, tr(' 秒', ' s'), 2, true) : '') +
      (wsNow.effEnergy !== null ? row(tr('消費エネルギー', 'Energy Cost'), wsBase.effEnergy, wsNow.effEnergy, wsNow.energyUnit, 1, true) : '') +
      `<div class="garage-stat-row"><span>${tr('射程 / 範囲', 'Range / Area')}</span><b>${wsNow.rangeText} / ${wsNow.areaText}</b></div>`;
  }

  // 発動中のMOD合計効果サマリー
  if (ui.modActiveSummary) {
    const ms = modManager.computeWeaponModStats(modTargetWeaponId);
    const fmtMore = (mult, labelJa, labelEn) => {
      const pct = Math.round((mult - 1) * 100);
      const label = tr(labelJa, labelEn);
      if (pct > 0) return tr('{0} {1}% 上昇', '{1}% More {0}', [label, pct]);
      if (pct < 0) return tr('{0} {1}% 低下', '{1}% Less {0}', [label, Math.abs(pct)]);
      return null;
    };
    const lines = [
      fmtMore(ms.damageMore, 'ダメージ', 'Damage'),
      fmtMore(ms.attackSpeedMore, '攻撃速度', 'Attack Speed'),
      fmtMore(ms.areaMore, '攻撃範囲', 'Attack Area'),
      fmtMore(ms.rangeMore, '射程', 'Range'),
      fmtMore(ms.bulletSpeedMore, '弾速', 'Projectile Speed'),
      fmtMore(ms.magazineMore, 'マガジンサイズ', 'Magazine Size'),
      fmtMore(ms.reloadSpeedMore, 'リロード速度', 'Reload Speed'),
      fmtMore(ms.postureMore, '体幹ダメージ', 'Posture Damage'),
      fmtMore(ms.breakDamageMore, '対ブレイク倍率', 'Break Multiplier'),
      fmtMore(ms.energyCostMore, '消費エネルギー', 'Energy Cost'),
      fmtMore(ms.thermalDamageMore, '熱ダメージ', 'Thermal Damage'),
      fmtMore(ms.heatWidthMore, '熱エリア幅', 'Heat Area Width'),
      fmtMore(ms.heatSpeedMore, '熱ダメージ加速', 'Thermal Ramp Speed'),
      fmtMore(ms.heatEnergyCostMore, '熱武器エネルギー消費', 'Heat Weapon Energy Cost'),
      fmtMore(ms.ailmentChanceMore, '状態異常付与確率', 'Ailment Chance'),
      fmtMore(ms.ailmentBuildupMore, '状態異常蓄積効率', 'Ailment Buildup Efficiency'),
      fmtMore(ms.critChanceMore, 'クリティカル確率', 'Crit Chance'),
      fmtMore(ms.critMultMore, 'クリティカル倍率', 'Crit Multiplier'),
    ].filter(Boolean);
    if (ms.baseCritChanceAddPct > 0) {
      lines.push(tr('ベースクリティカル確率 +{0}%', 'Base Crit Chance +{0}%', [ms.baseCritChanceAddPct]));
    }
    if (ms.heatDecayBonusSec > 0) {
      lines.push(tr('熱ダメージ効果時間 +{0}秒', 'Thermal Damage Duration +{0}s', [ms.heatDecayBonusSec.toFixed(1)]));
    }
    if (ms.meltdownVulnPct > 0) {
      lines.push(tr('融解：熱ダメージ中敵の被ダメージ {0}%上昇', 'Meltdown: Burning enemies take {0}% More Damage', [ms.meltdownVulnPct]));
    }
    if (ms.ailmentChanceAddPct > 0) {
      lines.push(tr('状態異常付与確率 +{0}%', 'Ailment Chance +{0}%', [ms.ailmentChanceAddPct]));
    }
    if (ms.extraProjectiles > 0) {
      lines.push(tr('マルチショット：追加攻撃 +{0}', 'Multishot: +{0} Additional Attack', [ms.extraProjectiles]));
    }
    if (ms.splitCount > 0) {
      lines.push(tr('スプリット：着弾時最大{0}体へ1/4威力小弾', 'Split: Fires 1/4-damage shards at up to {0} targets on hit', [ms.splitCount]));
    }

    const hlTerm = (s) => (typeof NS.highlightTerms === 'function' ? NS.highlightTerms(s, false) : escHtml(s));
    ui.modActiveSummary.innerHTML =
      `<div style="font-size:10.5px;font-weight:800;color:#8ea6c7;letter-spacing:0.1em;">${tr('EQUIPPED MOD EFFECTS ({0}個)', 'EQUIPPED MOD EFFECTS ({0})', [ms.equippedCount])}</div>` +
      (lines.length > 0
        ? lines.map((l) => `<div>${tr('・', '• ')}${hlTerm(l)}</div>`).join('')
        : `<div class="st-empty-note">${tr('MOD未装着です。右の一覧から選択して左のMOD枠へ配置してください。', 'No MODs equipped. Select a MOD on the right and click the grid on the left to install.')}</div>`);
  }

  // 右ペイン：未装着MOD一覧（フィルター＆並べ替え＋広いタイルグリッド）
  const unequippedAll = modManager.getUnequippedMods();
  const terms = modFilterQuery
    .trim()
    .toLowerCase()
    .split(/[\s\u3000]+/)
    .filter(Boolean);

  const filtered = unequippedAll.filter((mod) => {
    const def = MOD_CATALOG[mod.typeId];
    if (!def) return false;
    if (modFilterCategory !== 'all' && def.category !== modFilterCategory) return false;
    if (modFilterSize > 0 && mod.cellCount !== modFilterSize) return false;
    if (terms.length > 0) {
      const hay = `${getModDisplayName(mod)} ${def.name} ${def.en} ${getModEffectSummary(mod)} ${mod.cellCount}`.toLowerCase();
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  const getOrderNum = (m) => m.order || parseInt(String(m.uid || '').replace(/\D/g, ''), 10) || 0;
  filtered.sort((a, b) => {
    const da = MOD_CATALOG[a.typeId];
    const db = MOD_CATALOG[b.typeId];
    switch (modSortMode) {
      case 'oldest':
        return getOrderNum(a) - getOrderNum(b);
      case 'size_desc':
        return b.cellCount - a.cellCount || (db.rarityRank || 0) - (da.rarityRank || 0);
      case 'size_asc':
        return a.cellCount - b.cellCount || (db.rarityRank || 0) - (da.rarityRank || 0);
      case 'rarity_desc':
        return (db.rarityRank || 0) - (da.rarityRank || 0) || b.cellCount - a.cellCount;
      case 'name':
        return getModDisplayName(a).localeCompare(getModDisplayName(b), NS.i18n ? NS.i18n.getLang() : 'ja') || b.cellCount - a.cellCount;
      case 'newest':
      default:
        return getOrderNum(b) - getOrderNum(a);
    }
  });

  if (ui.modInvCaption) {
    const shards = modManager.dataShards || 0;
    ui.modInvCaption.textContent = tr('所持MOD一覧（表示：{0} / 未装着：{1}個 ／ 全所持：{2}個 ／ ❖シャード：{3}）', 'Owned MODs (Shown: {0} / Unused: {1}  |  Total: {2}  |  ❖Shards: {3})', [filtered.length, unequippedAll.length, modManager.inventory.length, shards.toLocaleString()]);
  }
  if (ui.btnModStripUnequipped && typeof modManager.countModsOnUnequipped === 'function') {
    const eqUids = new Set(Object.values(endgame.equippedSlots || {}).filter(Boolean));
    const { modCount } = modManager.countModsOnUnequipped(eqUids);
    ui.btnModStripUnequipped.textContent =
      modCount > 0
        ? tr('未装備MOD回収 ({0})', 'Strip Unused MODs ({0})', [modCount])
        : tr('未装備MOD回収 (0)', 'Strip Unused MODs (0)');
    ui.btnModStripUnequipped.classList.toggle('primary', modCount > 0);
    ui.btnModStripUnequipped.disabled = modCount === 0;
  }
  if (ui.btnModToggleSell) {
    ui.btnModToggleSell.textContent = tr('売却モード: {0}', 'Sell Mode: {0}', [modSellMode ? 'ON' : 'OFF']);
    ui.btnModToggleSell.classList.toggle('danger', modSellMode);
  }
  if (ui.modBulkSellBar) {
    ui.modBulkSellBar.classList.toggle('hidden', !modSellMode);
    let sumGold = 0;
    let sumShards = 0;
    for (const uid of modSelectedSellUids) {
      const mObj = modManager.getModByUid(uid);
      sumGold += modManager.getModSellPrice(mObj);
      sumShards += modManager.getModSellShards ? modManager.getModSellShards(mObj) : 0;
    }
    if (ui.modSellCountText) {
      ui.modSellCountText.textContent = tr('選択中: {0}個 (+${1} / +❖{2} シャード)', 'Selected: {0} (+${1} / +❖{2} Shards)', [modSelectedSellUids.size, sumGold.toLocaleString(), sumShards.toLocaleString()]);
    }
  }

  // フィルタ中を全選択ボタン用に最新フィルタ結果を保持
  window.__lastFilteredMods = filtered;

  if (ui.modInventoryList) {
    if (unequippedAll.length === 0) {
      ui.modInventoryList.innerHTML = `<div class="st-empty-note" style="grid-column:1/-1;">${tr(
        '未装着のMODがありません。敵を倒すとドロップします（ショップのMOD販売でも入手可）。',
        'No unequipped MODs available. Defeat enemies for drops or purchase them in the MOD Shop.'
      )}</div>`;
    } else if (filtered.length === 0) {
      ui.modInventoryList.innerHTML = `<div class="st-empty-note" style="grid-column:1/-1;">${tr(
        '条件に一致するMODがありません。フィルターを緩めてください。',
        'No MODs match your filter criteria. Try loosening the filters.'
      )}</div>`;
    } else {
      ui.modInventoryList.innerHTML = filtered
        .map((mod) => {
          const def = MOD_CATALOG[mod.typeId];
          const dispName = getModDisplayName(mod);
          const isSel = !modSellMode && selectedModUid === mod.uid;
          const isSellSel = modSellMode && modSelectedSellUids.has(mod.uid);
          const isDupFamily = !modSellMode && modManager.hasSameFamilyEquipped(modTargetWeaponId, mod.typeId);
          const sellPrice = modManager.getModSellPrice(mod);
          const sellShards = modManager.getModSellShards ? modManager.getModSellShards(mod) : 0;
          const isIrr = Boolean(mod.irregular);
          const itemColor = isIrr ? '#e879f9' : def.color;
          const previewShape = isSel && selectedModShape ? selectedModShape : mod.shape;
          const effText = getModEffectSummary(mod);
          const effHtml = typeof NS.highlightTerms === 'function' ? NS.highlightTerms(effText, false) : escHtml(effText);
          const modFlavor =
            typeof NS.getModFlavor === 'function'
              ? NS.getModFlavor(mod.typeId)
              : NS.MOD_FLAVORS && NS.MOD_FLAVORS[mod.typeId]
                ? NS.MOD_FLAVORS[mod.typeId]
                : '';
          const tipHtml = `<div class='tip-title' style='color:${itemColor};'>${dispName}</div><div>${effHtml}</div>${isIrr ? `<div style='font-size:10px;color:#f5d0fe;margin-top:4px;'>${tr('⚡ イレギュラーMOD（自動売却保護）', '⚡ Irregular MOD (Auto-Sell Protected)')}</div>` : ''}${modFlavor ? `<div style='font-size:10px;color:#8aa8cc;font-style:italic;margin-top:5px;'>${modFlavor}</div>` : ''}${isDupFamily ? `<div style='color:#fca5a5;margin-top:4px;'>${tr('※ 同じ種類のMODは重複装備不可', '* Same-family MODs cannot be stacked')}</div>` : ''}`.replace(/"/g, '&quot;');
          return `
            <div class="mod-inv-item ${isIrr ? 'is-irregular' : ''} ${isSel ? 'selected' : ''} ${isSellSel ? 'sell-selected' : ''}" style="${isDupFamily ? 'opacity:0.55;' : ''}" data-select-mod="${mod.uid}" data-mod-type="${mod.typeId}" data-mod-cells="${mod.cellCount}" data-tip-html="${tipHtml}">
              <div class="mod-inv-top">
                ${buildModShapePreviewHtml(previewShape, itemColor)}
                <div class="mod-inv-info">
                  <div class="mod-inv-head">
                    <span class="mod-inv-name" style="color:${itemColor};">${dispName}</span>
                    ${isIrr ? `<span class="irregular-badge">${tr('⚡イレギュラー', '⚡Irregular')}</span>` : ''}
                    ${mod.isNew ? '<span class="new-item-badge">NEW</span>' : ''}
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    ${isDupFamily ? `<span class="mod-size-pill" style="border-color:#f87171;color:#fca5a5;">${tr('同種装備中', 'Equipped')}</span>` : ''}
                    ${isSel ? `<span class="mod-size-pill" style="border-color:#ffe066;color:#ffe066;">${tr('選択中', 'Selected')}</span>` : ''}
                    ${modSellMode ? `<span class="mod-size-pill" style="border-color:#ff6b4a;color:#ffb4a2;">${isSellSel ? tr('✓ 売却', '✓ Sell') : `$${sellPrice} / ❖${sellShards}`}</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="mod-inv-desc">${effHtml}</div>
            </div>
          `;
        })
        .join('');

      ui.modInventoryList.querySelectorAll('[data-select-mod]').forEach((el) => {
        el.addEventListener('click', () => {
          const uid = el.dataset.selectMod;
          modManager.markModSeen(uid);
          if (modSellMode) {
            if (modSelectedSellUids.has(uid)) modSelectedSellUids.delete(uid);
            else modSelectedSellUids.add(uid);
            effects.unlockAudio();
            effects.playUiClick();
            renderModModal();
            return;
          }
          if (selectedModUid === uid) {
            selectedModUid = null;
            selectedModShape = null;
            hoverBoardCell = null;
          } else {
            const mod = modManager.getModByUid(uid);
            selectedModUid = uid;
            selectedModShape = mod ? mod.shape.map((pt) => [pt[0], pt[1]]) : null;
          }
          effects.unlockAudio();
          if (selectedModUid) effects.playUiClick();
          else effects.playUiCancel();
          renderModModal();
        });
      });
    }
  }
  if (isModModalOpen) {
    scheduleRefreshOnboardingGuideBubble();
  }
}

function fmtStatVal(base, eff, unit = '', decimals = 1, lowerIsBetter = false) {
  const bStr = Number.isInteger(base) && decimals === 0 ? String(base) : base.toFixed(decimals);
  const eStr = Number.isInteger(eff) && decimals === 0 ? String(eff) : eff.toFixed(decimals);
  const changed = Math.abs(eff - base) > (decimals === 0 ? 0.5 : 0.04);
  if (!changed) {
    return `<span class="weapon-stat-val">${bStr}${unit}</span>`;
  }
  const improved = lowerIsBetter ? eff < base : eff > base;
  return `<span class="weapon-stat-val ${improved ? 'buffed' : ''}">${bStr} → ${eStr}${unit}</span>`;
}

function buildWeaponStatsHtml(spec, includeMods = false) {
  const modStats = includeMods ? modManager.computeWeaponModStats(spec.equipUid || spec.id) : null;
  const ws = computeWeaponDisplayStats(spec, activeSkillStats, modStats);
  const dtKey = (spec.damageTypes && spec.damageTypes[0]) || 'physical';
  const dtClass =
    dtKey === 'explosive'
      ? 'dmg-exp'
      : dtKey === 'em'
        ? 'dmg-em'
        : dtKey === 'thermal'
          ? 'dmg-therm'
          : 'dmg-phys';
  const dtName =
    dtKey === 'explosive'
      ? tr('爆破', 'Explosive')
      : dtKey === 'em'
        ? tr('電磁', 'EM')
        : dtKey === 'thermal'
          ? tr('熱', 'Thermal')
          : tr('物理', 'Physical');

  const magCell =
    ws.baseMag !== null
      ? `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">${tr('マガジン数', 'Magazine')}</span>
          ${fmtStatVal(ws.baseMag, ws.effMag, tr(' 発', ' rds'), 0)}
        </div>
      `
      : `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">${tr('消費エネルギー', 'Energy Cost')}</span>
          ${fmtStatVal(ws.baseEnergy, ws.effEnergy, ws.energyUnit || '', 1, true)}
        </div>
      `;

  const reloadCell =
    ws.baseReload !== null
      ? `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">${tr('リロード時間', 'Reload Time')}</span>
          ${fmtStatVal(ws.baseReload, ws.effReload, tr(' 秒', ' s'), 2, true)}
        </div>
      `
      : `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">${tr('リロード時間', 'Reload Time')}</span>
          <span class="weapon-stat-val">—</span>
        </div>
      `;

  return `
    <div class="weapon-stats-grid">
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${spec.isHeatWeapon ? tr('毎秒熱ダメージ', 'Thermal DMG/s') : tr('ダメージ', 'Damage')}</span>
        ${fmtStatVal(ws.baseDamage, ws.effDamage, ws.damageUnit || '', 1)}
      </div>
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${tr('ダメージタイプ', 'Damage Type')}</span>
        <span class="weapon-stat-val ${dtClass}">${dtName}</span>
      </div>
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${tr('体幹ダメージ', 'Posture DMG')}</span>
        ${ws.basePosture > 0 ? fmtStatVal(ws.basePosture, ws.effPosture, ws.postureUnit || '', 1) : '<span class="weapon-stat-val">—</span>'}
      </div>
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${tr('秒間攻撃速度', 'Attacks / Sec')}</span>
        ${fmtStatVal(ws.baseAps, ws.effAps, ' ' + ws.apsSuffix, 2)}
      </div>
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${tr('ベースクリティカル確率', 'Base Crit Chance')}</span>
        ${spec.isHeatWeapon && !(ws.effBaseCritChance > 0) ? '<span class="weapon-stat-val">0%</span>' : fmtStatVal(ws.baseCritChance ?? 0, ws.effBaseCritChance ?? 0, '%', 1)}
      </div>
      ${magCell}
      ${reloadCell}
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${tr('射程', 'Range')}</span>
        <span class="weapon-stat-val">${ws.rangeText}</span>
      </div>
      <div class="weapon-stat-cell" style="grid-column: span 2;">
        <span class="weapon-stat-lbl">${tr('範囲 / 特性', 'Area / Notes')}</span>
        <span class="weapon-stat-val">${ws.areaText}</span>
      </div>
    </div>
  `;
}

function renderShopModal() {
  if (endgameUI) endgameUI.renderShopModal();
}

function renderGarageModal() {
  if (endgameUI) endgameUI.renderGarageModal();
}

// ============================================================
// 基地画面 ⇔ ミッション（1〜4）画面遷移
// ============================================================
function updateBaseMissionHighlight() {
  for (let i = 1; i <= TOTAL_MISSIONS; i++) {
    const btn = ui[`btnMission${i}`];
    if (btn) btn.classList.toggle('selected', baseSelection === i);
  }
}

function updateResultButtonHighlight() {
  ui.btnRetry.classList.toggle('selected', resultSelection === 0);
  ui.btnReturnBase.classList.toggle('selected', resultSelection === 1);
}

function goToBase(reopenGarage = false) {
  flushAllPendingSaves();
  gameState = 'base';
  _baseUiDirty = false;
  isTrainingMode = false;
  hideStoryComm();
  resetTacticalTensionState();
  activeMissionKey = null;
  activeDiffScaling = NS.getKeyRankScaling(0, []);
  activeSkillStats = computeCombinedStats(null);
  stagePhase = 'mobs';
  bossDeathSeq = null;
  missionStartIntro = null;
  focusMode = false;
  lockedTarget = null;
  mobs = [];
  bullets = [];
  playerProjectiles = [];
  hazards = [];
  novaHeatAreas = [];
  shadowVisuals = [];
  breakAssaultState = null;
  breakWaveCooldown = 0;
  delayedPulses = [];
  mirages = [];
  destructibleTarget = null;
  captureZone = null;
  lastCapturePos = null;
  effects.reset();
  keys.clear();
  inputState.shieldHeld = false;
  inputState.shieldPressed = false;
  inputState.saberPressed = false;
  inputState.saberHeld = false;
  inputState.dodgePressed = false;
  inputState.healPressed = false;
  inputState.subWeaponPressed = false;
  inputState.subWeaponHeld = false;

  closeBaseModals();
  document.getElementById('title-screen')?.classList.add('hidden');
  ui.trainingHud?.classList.add('hidden');
  ui.overlay?.classList.add('hidden');
  ui.baseScreen?.classList.remove('hidden');
  canvas.classList.remove('hide-cursor', 'focus-active');

  try {
    updateBaseMissionHighlight();
    refreshBaseProgressionUI();
    skillTreeUI.refreshUI();
  } catch (err) {
    console.error('[goToBase UI refresh error]', err);
  }

  // 初回基地到着時：HT-09 起動アナウンス（1度きり・操作非阻害）
  if (!endgame.hasSeenStoryEvent('intro_boot')) {
    showStoryComm('intro_boot');
  }
  refreshBaseAmbientTicker(false);

  if (pendingKeyTutorialOnBase) {
    pendingKeyTutorialOnBase = false;
    endgameUI?.openKeyTutorial();
  } else if (pendingPatchTutorialOnBase) {
    pendingPatchTutorialOnBase = false;
    endgameUI?.openPatchTutorial();
  } else if (endgame.claimedMilestones.has('MS-16') && !endgame.hasSeenCinematic('final_log_uber_lead')) {
    openCinematicLog('final_log_uber_lead');
  } else if (reopenGarage) {
    openGarageModal();
  }
}

// ============================================================
// 仮タイトル画面 ＆ 非ブロッキング通信ログ演出 ＆ アーカイブ記録ポップアップ
// ============================================================
function queueArchiveRecordPopup(title, sub = null) {
  if (!title) return;
  const resolvedSub =
    sub !== null && sub !== undefined
      ? sub
      : tr('基地の ARCHIVE からいつでも読み返せます', 'Re-read anytime from ARCHIVE at Base');
  archiveToastQueue.push({ title, sub: resolvedSub });
  if (!archiveToastState) {
    _showNextArchiveRecordPopup();
  }
}

function _showNextArchiveRecordPopup() {
  const el = document.getElementById('archive-record-toast');
  const titleEl = document.getElementById('archive-toast-title');
  const subEl = document.getElementById('archive-toast-sub');
  const cntEl = document.getElementById('archive-toast-count');
  if (!el || archiveToastQueue.length === 0) {
    archiveToastState = null;
    el?.classList.add('hidden');
    return;
  }
  const next = archiveToastQueue.shift();
  const total = endgame.getAllArchiveEntriesList().length;
  const unlocked = endgame.getUnlockedArchiveLogs(progression).length;
  if (titleEl) titleEl.textContent = next.title;
  if (subEl) subEl.textContent = next.sub;
  if (cntEl) cntEl.textContent = `${unlocked} / ${total}`;
  el.classList.remove('hidden');
  archiveToastState = { timer: 3.6 };
}

function showStoryComm(eventId, force = false) {
  const ev =
    typeof NS.getStoryCommEvent === 'function'
      ? NS.getStoryCommEvent(eventId)
      : NS.STORY_COMM_EVENTS && NS.STORY_COMM_EVENTS[eventId];
  if (!ev) return false;
  if (!force && endgame.hasSeenStoryEvent(eventId)) return false;
  const newlyRecorded = endgame.markStoryEventSeen(eventId);

  const bar = document.getElementById('story-comm-bar');
  const spk = document.getElementById('story-comm-speaker');
  const linesEl = document.getElementById('story-comm-lines');
  const fillEl = document.getElementById('story-comm-bar-fill');
  if (!bar || !spk || !linesEl) return false;

  bar.style.setProperty('--comm-accent', ev.accent || '#4ce8ff');
  spk.textContent = ev.speaker || 'HT-09';
  linesEl.innerHTML = '';
  for (const l of ev.lines || []) {
    const row = document.createElement('div');
    row.textContent = l;
    linesEl.appendChild(row);
  }
  const dur = ev.duration || 15.0;
  if (fillEl) fillEl.style.width = '100%';
  bar.classList.remove('hidden');
  storyCommState = { eventId, timer: dur, maxTimer: dur, hovered: false };
  effects.playFocusToggle(true);
  if (newlyRecorded) {
    const isBossClear = String(eventId || '').startsWith('boss_clear_');
    queueArchiveRecordPopup(
      ev.archiveTitle || ev.speaker,
      isBossClear
        ? tr('討伐時通信が ARCHIVE に復号・追記されました', 'Post-battle comm decrypted & logged in ARCHIVE')
        : tr('通信ログが ARCHIVE に記録されました', 'Comm log recorded in ARCHIVE')
    );
  }
  return true;
}

function hideStoryComm() {
  storyCommState = null;
  document.getElementById('story-comm-bar')?.classList.add('hidden');
}

function showTransientRadio(speaker, lines, accent = '#5cf2ff', duration = 7.0) {
  const bar = document.getElementById('story-comm-bar');
  const spk = document.getElementById('story-comm-speaker');
  const linesEl = document.getElementById('story-comm-lines');
  const fillEl = document.getElementById('story-comm-bar-fill');
  if (!bar || !spk || !linesEl) return false;
  const lineArr = Array.isArray(lines) ? lines : [String(lines || '')];
  bar.style.setProperty('--comm-accent', accent);
  spk.textContent = speaker || 'EXAMINER';
  linesEl.innerHTML = '';
  for (const l of lineArr) {
    const row = document.createElement('div');
    row.textContent = l;
    linesEl.appendChild(row);
  }
  if (fillEl) fillEl.style.width = '100%';
  bar.classList.remove('hidden');
  storyCommState = { eventId: 'transient', timer: duration, maxTimer: duration, hovered: false };
  return true;
}

function showBossBattleLine(missionId, mode = 'enter', duration = 7.0, forceUber = null) {
  const isUberFight = forceUber === null ? isCurrentFightUber() : Boolean(forceUber);
  const cfg =
    typeof NS.getBossBattleLines === 'function'
      ? NS.getBossBattleLines(missionId, isUberFight)
      : isUberFight
        ? NS.UBER_BOSS_BATTLE_LINES && NS.UBER_BOSS_BATTLE_LINES[missionId]
        : NS.BOSS_BATTLE_LINES && NS.BOSS_BATTLE_LINES[missionId];
  if (!cfg) return false;
  const pool = cfg[mode];
  if (!Array.isArray(pool) || pool.length === 0) return false;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (mode === 'enter') {
    if (isUberFight) {
      if (endgame.recordUberBossEncounterComm(missionId)) {
        queueArchiveRecordPopup(
          tr('UBER記録：{0}', 'UBER Record: {0}', [cfg.name || `M${missionId}`]),
          tr(
            'UBER開戦時通信が ARCHIVE「UBER記録」に記録されました（撃破で討伐後記録を復号）',
            'UBER engagement comm recorded in ARCHIVE "UBER Logs" (Defeat to decrypt clear log)'
          )
        );
      }
    } else if (endgame.recordBossEncounterComm(missionId)) {
      queueArchiveRecordPopup(
        tr('試験官通信：{0}', 'Examiner Comm: {0}', [cfg.name || `M${missionId}`]),
        tr(
          '開戦時通信が ARCHIVE に記録されました（撃破で討伐後記録を復号）',
          'Engagement comm recorded in ARCHIVE (Defeat to decrypt post-battle log)'
        )
      );
    }
  }
  // 一度表示されたすべてのセリフパターンをアーカイブへ自動保存（追記のみならNEW通知なし）
  if (isUberFight) {
    endgame.recordSeenUberBossLine(missionId, picked);
  } else {
    endgame.recordSeenBossLine(missionId, picked);
  }
  // 戦闘中の無線はウィンドウを出さず、画面下部に文字だけで表示（戦いながら読める十分な時間）
  if (gameState === 'playing') {
    const shortSpeaker = formatSpeakerShort(cfg.speaker, cfg.name || 'EXAMINER');
    return pushCombatSubtitle(shortSpeaker, picked, cfg.accent || '#5cf2ff', Math.max(5.5, duration), 2, true);
  }
  return showTransientRadio(cfg.speaker, [picked], cfg.accent || '#5cf2ff', duration);
}

function refreshBaseAmbientTicker(advance = false) {
  const list =
    typeof NS.getBaseAmbientTickers === 'function'
      ? NS.getBaseAmbientTickers()
      : Array.isArray(NS.BASE_AMBIENT_TICKERS)
        ? NS.BASE_AMBIENT_TICKERS
        : [];
  const el = document.getElementById('base-ambient-ticker-text');
  if (!el || list.length === 0) return;
  if (ambientTickerIdx < 0) {
    ambientTickerIdx = Math.floor(Math.random() * list.length);
  } else if (advance) {
    if (list.length > 1) {
      let nextIdx = Math.floor(Math.random() * list.length);
      if (nextIdx === ambientTickerIdx) nextIdx = (ambientTickerIdx + 1) % list.length;
      ambientTickerIdx = nextIdx;
    }
  } else {
    ambientTickerIdx = ambientTickerIdx % list.length;
  }
  el.textContent = list[ambientTickerIdx];
  ambientTickerTimer = 9.0;
}

document.getElementById('base-ambient-ticker')?.addEventListener('click', () => {
  refreshBaseAmbientTicker(true);
});

function hasExistingSaveProgress() {
  return (
    progression.level > 1 ||
    progression.money > 0 ||
    progression.clearedMissions.size > 0 ||
    skillManager.allocatedIds.size > 0 ||
    endgame.keys.length > 0
  );
}

let appDialogState = null;

function isAppDialogOpen() {
  return Boolean(appDialogState);
}

function closeAppDialog(result) {
  if (!appDialogState) return;
  const st = appDialogState;
  appDialogState = null;
  ui.appDialogModal?.classList.add('hidden');
  if (ui.appDialogInput) {
    ui.appDialogInput.value = '';
    ui.appDialogInput.readOnly = false;
    ui.appDialogInput.classList.add('hidden');
  }
  st.resolve(result);
}

function showConfirmModal(message, opts = {}) {
  if (appDialogState) closeAppDialog(appDialogState.mode === 'prompt' ? null : false);
  return new Promise((resolve) => {
    appDialogState = { mode: 'confirm', resolve };
    if (ui.appDialogTitle) ui.appDialogTitle.textContent = opts.title || tr('確認', 'Confirm');
    if (ui.appDialogMessage) ui.appDialogMessage.textContent = String(message ?? '');
    if (ui.appDialogInput) ui.appDialogInput.classList.add('hidden');
    if (ui.btnAppDialogCancel) {
      ui.btnAppDialogCancel.textContent = opts.cancelLabel || tr('キャンセル', 'Cancel');
      ui.btnAppDialogCancel.classList.remove('hidden');
    }
    if (ui.btnAppDialogOk) {
      ui.btnAppDialogOk.textContent = opts.okLabel || tr('実行', 'Confirm');
      ui.btnAppDialogOk.classList.toggle('danger', Boolean(opts.danger));
      ui.btnAppDialogOk.classList.toggle('primary', !opts.danger);
    }
    ui.appDialogModal?.classList.remove('hidden');
    if (padState.connected && ui.btnAppDialogCancel) {
      setGamepadFocus(ui.btnAppDialogCancel, { scroll: false });
    } else {
      ui.btnAppDialogOk?.focus();
    }
  });
}

function showPromptModal(message, defaultValue = '', opts = {}) {
  if (appDialogState) closeAppDialog(appDialogState.mode === 'prompt' ? null : false);
  return new Promise((resolve) => {
    const readOnly = Boolean(opts.readOnly);
    appDialogState = { mode: 'prompt', readOnly, resolve };
    if (ui.appDialogTitle) {
      ui.appDialogTitle.textContent = opts.title || (readOnly ? tr('出力データ', 'Export Data') : tr('データ入力', 'Input Data'));
    }
    if (ui.appDialogMessage) ui.appDialogMessage.textContent = String(message ?? '');
    if (ui.appDialogInput) {
      ui.appDialogInput.classList.remove('hidden');
      ui.appDialogInput.value = String(defaultValue ?? '');
      ui.appDialogInput.readOnly = readOnly;
    }
    if (ui.btnAppDialogCancel) {
      ui.btnAppDialogCancel.textContent = opts.cancelLabel || tr('閉じる', 'Close');
      ui.btnAppDialogCancel.classList.toggle('hidden', readOnly);
    }
    if (ui.btnAppDialogOk) {
      ui.btnAppDialogOk.textContent = opts.okLabel || (readOnly ? tr('閉じる', 'Close') : tr('決定', 'OK'));
      ui.btnAppDialogOk.classList.remove('danger');
      ui.btnAppDialogOk.classList.add('primary');
    }
    ui.appDialogModal?.classList.remove('hidden');
    if (padState.connected && ui.btnAppDialogOk) {
      setGamepadFocus(ui.btnAppDialogOk, { scroll: false });
    } else if (ui.appDialogInput) {
      ui.appDialogInput.focus();
      if (readOnly) ui.appDialogInput.select();
    }
  });
}

NS.showConfirmModal = showConfirmModal;
NS.showPromptModal = showPromptModal;

ui.btnAppDialogCancel?.addEventListener('click', () => {
  effects.playUiCancel();
  closeAppDialog(appDialogState?.mode === 'prompt' ? null : false);
});
ui.btnAppDialogOk?.addEventListener('click', () => {
  effects.playUiClick();
  if (!appDialogState) return;
  if (appDialogState.mode === 'prompt') {
    closeAppDialog(appDialogState.readOnly ? null : (ui.appDialogInput?.value ?? ''));
  } else {
    closeAppDialog(true);
  }
});
ui.appDialogModal?.addEventListener('click', (ev) => {
  if (ev.target === ui.appDialogModal) {
    effects.playUiCancel();
    closeAppDialog(appDialogState?.mode === 'prompt' ? null : false);
  }
});

function getTitleMenuItems() {
  const hasSave = hasExistingSaveProgress();
  const items = [
    { action: 'start', el: document.getElementById('btn-title-start') },
  ];
  if (hasSave) {
    items.push({ action: 'new', el: document.getElementById('btn-title-new') });
  }
  items.push(
    { action: 'glossary', el: document.getElementById('btn-title-glossary') },
    { action: 'lang', el: document.getElementById('btn-title-lang-row') }
  );
  return items.filter((it) => Boolean(it.el));
}

function cycleTitleLanguage(dir = 1) {
  const sel = document.getElementById('sel-title-lang');
  if (!sel || !sel.options || sel.options.length === 0) return;
  const len = sel.options.length;
  sel.selectedIndex = (sel.selectedIndex + dir + len) % len;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  effects.playUiClick();
}

function updateTitleMenuHighlight() {
  const hasSave = hasExistingSaveProgress();
  const btnStart = document.getElementById('btn-title-start');
  const btnNew = document.getElementById('btn-title-new');
  const statusEl = document.getElementById('title-save-status');
  if (btnStart) {
    btnStart.textContent = hasSave
      ? tr('▶ CONTINUE // 継続出撃', '▶ CONTINUE')
      : tr('▶ BOOT FRAME // 起動', '▶ BOOT FRAME');
  }
  if (btnNew) {
    btnNew.classList.toggle('hidden', !hasSave);
  }
  if (statusEl) {
    const stage = endgame.getProgressionStage ? endgame.getProgressionStage(progression) : 0;
    const doneMs = NS.MILESTONE_DEFS.filter((m) => endgame.isMilestoneCompleted(m.stage)).length;
    const sg = skillManager.getStargazerById(skillManager.selectedStargazerId);
    const sep = tr(' ｜ ', ' | ');
    const sgTxt = sg ? `${sep}★ ${getLocalizedStargazerName(sg)}` : '';
    const uberCnt = endgame.getClearedUberMissionIds ? endgame.getClearedUberMissionIds().length : 0;
    if (hasSave) {
      const stageTag =
        stage >= 3
          ? '★ ALL EXAMINERS LIBERATED // FREE FLIGHT'
          : stage === 2
            ? 'PROTOCOL ENDED // DEEP SIMULATION DETECTED'
            : stage === 1
              ? 'UNDELIVERED // CIPHER VERIFICATION ACTIVE'
              : 'QUALIFICATION IN PROGRESS';
      statusEl.textContent = `${stageTag}  —  LV.${progression.level}${sep}MS ${doneMs}/17${uberCnt > 0 ? `${sep}UBER ${uberCnt}/7` : ''}${sgTxt}`;
      statusEl.style.color = stage >= 3 ? '#fde68a' : stage === 2 ? '#e9d5ff' : stage === 1 ? '#fcd34d' : '';
      statusEl.style.borderColor = stage >= 3 ? 'rgba(251,191,36,0.55)' : stage === 2 ? 'rgba(192,132,252,0.45)' : stage === 1 ? 'rgba(251,191,36,0.35)' : '';
    } else {
      statusEl.textContent = 'FRAME STATUS: READY FOR INITIAL BOOT // ARSENAL-2232';
      statusEl.style.color = '';
      statusEl.style.borderColor = '';
    }
  }

  const items = getTitleMenuItems();
  const maxIdx = Math.max(0, items.length - 1);
  if (titleSelection > maxIdx) titleSelection = 0;
  if (titleSelection < 0) titleSelection = maxIdx;
  const allRows = [
    btnStart,
    btnNew,
    document.getElementById('btn-title-glossary'),
    document.getElementById('btn-title-lang-row'),
  ];
  const activeEl = items[titleSelection]?.el || null;
  for (const row of allRows) {
    if (row) row.classList.toggle('selected', row === activeEl);
  }
}

function goToTitle() {
  gameState = 'title';
  hideStoryComm();
  closeBaseModals();
  if (skillTreeUI.isOpen) skillTreeUI.closeSkillTree();
  hideOnboardingGuideBubble();
  ui.baseScreen?.classList.add('hidden');
  ui.overlay?.classList.add('hidden');
  ui.trainingHud?.classList.add('hidden');
  document.getElementById('title-screen')?.classList.remove('hidden');
  canvas.classList.remove('hide-cursor', 'focus-active');
  // タイトル背景の自機シルエットに現在のスターゲイザーを反映
  activeSkillStats = computeCombinedStats(null);
  player._applySkillStats(activeSkillStats, progression.getLevelHpBonus());
  titleSelection = 0;
  updateTitleMenuHighlight();
}

async function triggerTitleAction(actionOrIdx) {
  effects.unlockAudio();
  let action = actionOrIdx;
  if (typeof actionOrIdx === 'number') {
    const items = getTitleMenuItems();
    action = items[actionOrIdx]?.action || 'start';
  }
  if (action === 'start') {
    effects.playUiClick();
    goToBase();
  } else if (action === 'new' && hasExistingSaveProgress()) {
    const ok = await showConfirmModal(
      tr(
        '現在のセーブデータをすべて初期化し、最初から開始しますか？',
        'Reset all current save data and start a new test from the beginning?'
      ),
      { danger: true }
    );
    if (!ok) return;
    progression.resetAllData();
    modManager.resetAllData();
    skillManager.resetAllData();
    endgame.resetAllData();
    effects.playUiClick();
    goToBase();
  } else if (action === 'glossary') {
    effects.playUiClick();
    document.getElementById('btn-title-glossary')?.click();
  } else if (action === 'lang') {
    cycleTitleLanguage(1);
  }
}

function renderTitleBackground(nowMs) {
  const tCanvas = document.getElementById('title-bg-canvas');
  if (!tCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(320, window.innerWidth);
  const ch = Math.max(240, window.innerHeight);
  const targetW = Math.round(cw * dpr);
  const targetH = Math.round(ch * dpr);
  if (tCanvas.width !== targetW || tCanvas.height !== targetH) {
    tCanvas.width = targetW;
    tCanvas.height = targetH;
  }
  const tctx = tCanvas.getContext('2d');
  if (!tctx) return;

  const t = nowMs * 0.001;
  const stage = endgame.getProgressionStage ? endgame.getProgressionStage(progression) : 0;
  tctx.save();
  tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  tctx.clearRect(0, 0, cw, ch);

  // 進行度ステージに応じた背景オーラ（0:初期シアン / 1:キャンペーン済アンバー / 2:最終ログ済パープル＆星屑 / 3:全UBER制覇白金＆黄金解放）
  if (stage >= 1) {
    const bgGrad = tctx.createRadialGradient(cw * 0.5, ch * 0.46, 30, cw * 0.5, ch * 0.46, Math.max(cw, ch) * 0.7);
    if (stage >= 3) {
      bgGrad.addColorStop(0, 'rgba(253, 224, 71, 0.16)');
      bgGrad.addColorStop(0.42, 'rgba(110, 247, 255, 0.11)');
      bgGrad.addColorStop(1, 'rgba(5, 10, 22, 0)');
    } else if (stage === 2) {
      bgGrad.addColorStop(0, 'rgba(192, 132, 252, 0.15)');
      bgGrad.addColorStop(0.48, 'rgba(251, 191, 36, 0.07)');
      bgGrad.addColorStop(1, 'rgba(5, 10, 22, 0)');
    } else {
      bgGrad.addColorStop(0, 'rgba(251, 191, 36, 0.10)');
      bgGrad.addColorStop(0.55, 'rgba(56, 217, 255, 0.05)');
      bgGrad.addColorStop(1, 'rgba(5, 10, 22, 0)');
    }
    tctx.fillStyle = bgGrad;
    tctx.fillRect(0, 0, cw, ch);
  }

  // 薄い戦術グリッド
  const grid = 48;
  tctx.strokeStyle =
    stage >= 3
      ? 'rgba(253, 224, 71, 0.065)'
      : stage === 2
        ? 'rgba(192, 132, 252, 0.065)'
        : stage === 1
          ? 'rgba(251, 191, 36, 0.055)'
          : 'rgba(76, 232, 255, 0.055)';
  tctx.lineWidth = 1;
  tctx.beginPath();
  for (let x = (t * 8) % grid; x < cw; x += grid) {
    tctx.moveTo(x, 0);
    tctx.lineTo(x, ch);
  }
  for (let y = (t * 4) % grid; y < ch; y += grid) {
    tctx.moveTo(0, y);
    tctx.lineTo(cw, y);
  }
  tctx.stroke();

  // Stage 2以降：深宇宙の星屑＆解放パーティクル
  if (stage >= 2) {
    const count = stage >= 3 ? 68 : 42;
    for (let i = 0; i < count; i++) {
      const seed = (i * 197.37) % 1;
      const sx = ((seed * cw + (stage >= 3 ? Math.sin(t * 0.2 + i) * 18 : 0)) % cw + cw) % cw;
      const sy = (((i * 0.6180339) % 1) * ch - (stage >= 3 ? t * (10 + (i % 4) * 5) : 0) + ch * 10) % ch;
      const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * (1.4 + (i % 5) * 0.4) + i));
      tctx.fillStyle =
        stage >= 3
          ? i % 3 === 0
            ? `rgba(254, 240, 138, ${tw})`
            : `rgba(186, 247, 255, ${tw * 0.85})`
          : i % 4 === 0
            ? `rgba(233, 213, 255, ${tw})`
            : `rgba(203, 213, 225, ${tw * 0.7})`;
      const sz = i % 5 === 0 ? 2.6 : 1.6;
      tctx.fillRect(sx, sy, sz, sz);
    }
  }

  // 中央軌道レーダーリング（進行度に応じてリング数・色・演出が進化）
  const cx = cw * 0.5;
  const cy = ch * 0.48;
  const baseR = Math.min(cw, ch) * 0.32;
  const ringCount = stage >= 3 ? 5 : stage >= 1 ? 4 : 3;
  tctx.save();
  tctx.translate(cx, cy);
  for (let i = 0; i < ringCount; i++) {
    const r = baseR * (0.52 + i * 0.28);
    const colRgb =
      stage >= 3
        ? i % 2 === 0
          ? '253, 224, 71'
          : '110, 247, 255'
        : stage === 2
          ? i === 2
            ? '192, 132, 252'
            : i === 3
              ? '251, 191, 36'
              : '92, 242, 255'
          : stage === 1 && i === 3
            ? '251, 191, 36'
            : '92, 242, 255';
    tctx.strokeStyle = `rgba(${colRgb}, ${Math.max(0.04, 0.16 - i * 0.025)})`;
    tctx.lineWidth = i === 0 ? 1.8 : 1.15;
    tctx.setLineDash(i % 2 === 1 ? [10, 12] : []);
    tctx.save();
    tctx.rotate(t * (i % 2 === 0 ? 0.14 : -0.1) + i);
    tctx.beginPath();
    tctx.arc(0, 0, r, 0, Math.PI * 2);
    tctx.stroke();
    tctx.restore();
  }
  tctx.setLineDash([]);

  // 現在の自機（トップダウン人型フレーム＆スターゲイザー反映）を大きく静かに浮遊表示
  if (typeof player.drawMechaBody === 'function') {
    tctx.save();
    tctx.globalAlpha = stage >= 3 ? 0.34 : 0.24;
    tctx.rotate(-Math.PI * 0.5 + Math.sin(t * 0.55) * 0.14);
    player.drawMechaBody(tctx, { scale: Math.min(cw, ch) / 145 });
    tctx.restore();
  }
  tctx.restore();
  tctx.restore();
}

document.getElementById('btn-title-start')?.addEventListener('click', () => triggerTitleAction('start'));
document.getElementById('btn-title-new')?.addEventListener('click', () => triggerTitleAction('new'));
document.getElementById('btn-back-to-title')?.addEventListener('click', () => {
  effects.unlockAudio();
  goToTitle();
});
const storyCommBarEl = document.getElementById('story-comm-bar');
storyCommBarEl?.addEventListener('click', () => hideStoryComm());
storyCommBarEl?.addEventListener('mouseenter', () => {
  if (storyCommState) storyCommState.hovered = true;
});
storyCommBarEl?.addEventListener('mouseleave', () => {
  if (storyCommState) storyCommState.hovered = false;
});

function startTrainingMode() {
  effects.unlockAudio();
  hideStoryComm();
  if (skillTreeUI.isOpen) skillTreeUI.closeSkillTree();
  hideOnboardingGuideBubble();
  closeBaseModals();

  isTrainingMode = true;
  activeMissionKey = null;
  activeDiffScaling = NS.getKeyRankScaling(0, []);
  activeSkillStats = computeCombinedStats(null);
  const { mainSpec, subSpec1, subSpec2, dualSaberSpec } = getActiveWeaponSpecs();

  player.reset(
    GAME_CONFIG.playerStartX,
    GAME_CONFIG.playerStartY,
    activeSkillStats,
    progression.getLevelHpBonus(),
    subSpec1,
    mainSpec,
    getMainModStats(),
    getSubModStats(),
    subSpec2,
    getSubModStats2()
  );
  player.setDualSaberWeapon(dualSaberSpec, getDualSaberModStats());

  boss = new TrainingDummy(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
  mobs = [];
  bullets = [];
  playerProjectiles = [];
  hazards = [];
  novaHeatAreas = [];
  shadowVisuals = [];
  breakAssaultState = null;
  breakWaveCooldown = 0;
  delayedPulses = [];
  mirages = [];
  parryBarriers = [];
  destructibleTarget = null;
  captureZone = null;
  eventBanners = [];
  effects.reset();

  gameState = 'playing';
  stagePhase = 'boss_fight';
  stageProgress = 100;
  focusMode = false;
  lockedTarget = null;
  hitstopTimer = 0;
  resetTacticalTensionState();
  resetRandomEvents(activeMissionKey ? activeMissionKey.rank : 0);
  endScreenTimer = 0;
  elapsedTime = 0;
  enemyHpLagRatio = 1;
  playerHpLagRatio = 1;

  if (ui.bossHudTitle) {
    ui.bossHudTitle.textContent = tr('TRAINING MODE // カカシDPS計測', 'TRAINING MODE // DUMMY DPS TEST');
  }
  if (ui.btnDummyToggleAttack) {
    ui.btnDummyToggleAttack.textContent = tr('カカシ攻撃: OFF', 'Dummy Atk: OFF');
    ui.btnDummyToggleAttack.classList.remove('danger');
  }
  ui.trainingHud?.classList.remove('hidden');
  ui.baseScreen.classList.add('hidden');
  ui.overlay.classList.add('hidden');
  canvas.classList.add('hide-cursor');
  resizeCanvas();
}

function updateWaveHudTitle() {
  if (!ui.waveHudTitle) return;
  const isUberRun = Boolean(!isEndlessMission(currentMission) && activeMissionKey && activeMissionKey.isUber);
  const diffTag = isUberRun
    ? '[★ UBER]'
    : activeMissionKey
      ? `[Rank ${NS.toRoman(activeMissionKey.rank)}]`
      : '[NORMAL]';
  const titles = {
    1: tr('MISSION 1 {0} // ANNIHILATION (殲滅)', 'MISSION 1 {0} // ANNIHILATION', [diffTag]),
    2: `MISSION 2 ${diffTag} // SENTINEL VANGUARD`,
    3: `MISSION 3 ${diffTag} // MISSILE MAN VANGUARD`,
    4: tr('MISSION 4 {0} // DESTRUCTION (破壊 {1}/{2})', 'MISSION 4 {0} // DESTRUCTION ({1}/{2})', [diffTag, targetsDestroyed, TARGETS_GOAL]),
    5: `MISSION 5 ${diffTag} // HEATER VANGUARD`,
    6: `MISSION 6 ${diffTag} // STEEL VANGUARD`,
    7: tr('MISSION 7 {0} // SURVIVAL (耐久 30s)', 'MISSION 7 {0} // SURVIVAL (30s)', [diffTag]),
    8: `MISSION 8 ${diffTag} // TWIN VANGUARD`,
    9: tr('MISSION 9 {0} // CAPTURE (占領 {1}/{2})', 'MISSION 9 {0} // CAPTURE ({1}/{2})', [diffTag, zonesCaptured, CAPTURE_GOAL]),
    10: `MISSION 10 ${diffTag} // COMPRESSOR VANGUARD`,
    11: `MISSION 11 ${diffTag} // FINAL BOSS VANGUARD`,
    12: tr('MISSION 12 [ENDLESS] // ∞ 無限試験', 'MISSION 12 [ENDLESS] // ∞ ENDLESS PROVING'),
  };
  ui.waveHudTitle.textContent = titles[currentMission] || `MISSION ${currentMission} ${diffTag}`;
}

function startMission(missionId = currentMission) {
  effects.unlockAudio();
  const targetId = missionId >= 1 && missionId <= TOTAL_MISSIONS ? missionId : 1;
  if (!isMissionSelectable(targetId)) {
    effects.playUiError();
    if (isEndlessMission(targetId)) {
      skillTreeUI.showToast(
        tr(
          'M12 無限試験は「ランク XVI マイルストーン全制覇」で解放されます',
          'M12 Endless Proving unlocks after completing all Rank XVI Milestones'
        ),
        'info'
      );
    } else {
      skillTreeUI.showToast(
        tr('M{0} は M{1} をクリアすると解放されます', 'Clear M{1} to unlock M{0}', [targetId, targetId - 1]),
        'info'
      );
    }
    return;
  }
  if (skillTreeUI.isOpen) skillTreeUI.closeSkillTree();
  hideOnboardingGuideBubble();
  hideStoryComm();
  closeBaseModals();
  isTrainingMode = false;
  ui.trainingHud?.classList.add('hidden');

  // 基地を離れたタイミングでMOD販売ショップを自動リロール＆リロール費用リセット
  try {
    if (endgame.isModShopUnlocked(progression)) {
      endgame.rerollModShopFree();
    }
  } catch (err) {
    console.error('[startMission rerollModShop error]', err);
  }

  ui.baseScreen?.classList.add('hidden');
  ui.overlay?.classList.add('hidden');

  currentMission = targetId;
  baseSelection = currentMission;
  updateBaseMissionHighlight();

  // ミッション別の有効キーを取得（M12エンドレスはキー不要、UBER別枠がONならUBERキーを消費して出撃）
  const isEndlessRun = isEndlessMission(targetId);
  const insertedKey = isEndlessRun ? null : endgame.getEffectiveKeyForMission(targetId);
  const isUberRun = Boolean(!isEndlessRun && insertedKey && insertedKey.isUber);
  if (isEndlessRun) {
    activeMissionKey = null;
    activeDiffScaling = NS.getKeyRankScaling(NS.MAX_KEY_RANK, [], 11, false);
  } else if (insertedKey) {
    if (isUberRun) {
      activeMissionKey = endgame.consumeKey(insertedKey.uid) || { ...insertedKey };
      activeDiffScaling = NS.getKeyRankScaling(activeMissionKey.rank, [], targetId, true);
    } else {
      activeMissionKey = insertedKey;
      activeDiffScaling = NS.getKeyRankScaling(insertedKey.rank, insertedKey.mods, targetId, false);
    }
  } else {
    activeMissionKey = null;
    activeDiffScaling = NS.getKeyRankScaling(0, [], targetId, false);
  }

  activeSkillStats = computeCombinedStats(activeMissionKey);
  const { mainSpec, subSpec1, subSpec2, dualSaberSpec } = getActiveWeaponSpecs();

  // リザルト画面のレベル進捗＆戦利品スナップショット初期化
  runStartLevel = progression.level;
  runStartXp = progression.xp;
  runStartXpToNext = progression.getXpToNext();
  runLoot = {
    xpGained: 0,
    moneyGained: 0,
    mods: [],
    equips: [],
    keys: [],
    patches: [],
    milestones: [],
    facilities: [],
    unlockedMission: null,
    autoSoldCount: 0,
    autoSoldGold: 0,
  };
  resetRunPerf();

  player.reset(
    GAME_CONFIG.playerStartX,
    GAME_CONFIG.playerStartY,
    activeSkillStats,
    progression.getLevelHpBonus(),
    subSpec1,
    mainSpec,
    getMainModStats(),
    getSubModStats(),
    subSpec2,
    getSubModStats2()
  );
  player.setDualSaberWeapon(dualSaberSpec, getDualSaberModStats());
  boss = isEndlessRun ? new EndlessBossController() : createBossForMission(currentMission, isUberRun);
  mobs = [];
  bullets = [];
  playerProjectiles = [];
  hazards = [];
  novaHeatAreas = [];
  shadowVisuals = [];
  breakAssaultState = null;
  breakWaveCooldown = 0;
  delayedPulses = [];
  mirages = [];
  parryBarriers = [];
  destructibleTarget = null;
  targetsDestroyed = 0;
  targetRespawnTimer = 0;
  survivalElapsed = 0;
  survivalBulletTimer = 0.7;
  survivalWaveStep = 0;
  survivalNextBonusSec = 5;
  survivalTookDamage = false;
  captureZone = null;
  zonesCaptured = 0;
  captureRespawnTimer = 0;
  lastCapturePos = null;
  eventBanners = [];
  effects.reset();

  gameState = 'playing';
  stagePhase = 'mobs';
  bossDeathSeq = null;
  stageProgress = 0;
  mobSpawnTimer = (isAnnihilationMission(currentMission) ? 1.35 : 1.25) * activeDiffScaling.spawnIntervalScale;
  bossWarningTimer = 0;
  bossWarningAlertDelay = 0;

  focusMode = false;
  lockedTarget = null;

  hitstopTimer = 0;
  resetTacticalTensionState();
  resetRandomEvents(activeMissionKey ? activeMissionKey.rank : 0);
  endScreenTimer = 0;
  elapsedTime = 0;
  enemyHpLagRatio = 1;
  playerHpLagRatio = 1;
  stats.mobsDefeated = 0;
  stats.meleeParries = 0;
  stats.bulletDeflects = 0;
  stats.breaks = 0;
  stats.levelsGained = 0;
  stats.modsDropped = 0;
  stats.moneyGained = 0;

  inputState.shieldHeld = false;
  inputState.shieldPressed = false;
  inputState.saberPressed = false;
  inputState.saberHeld = false;
  inputState.dodgePressed = false;
  inputState.healPressed = false;
  inputState.subWeaponPressed = false;
  inputState.subWeaponHeld = false;

  const diffTag = isUberRun
    ? '[★ UBER]'
    : activeMissionKey
      ? `[Rank ${NS.toRoman(activeMissionKey.rank)}]`
      : '[NORMAL]';
  updateWaveHudTitle();
  if (ui.bossHudTitle) {
    ui.bossHudTitle.textContent = isEndlessRun
      ? '∞ ENDLESS  WAVE 1  │  NEXT 15.0s  │  CLEARED 0'
      : isUberRun
        ? `★ ${boss.bossName} // UBER EXAMINER ★`
        : currentMission === 11
          ? `${boss.bossName} ${diffTag}`
          : `BOSS ${diffTag} // ${boss.bossName}`;
  }

  // 初期敵配置：M12エンドレスは即Wave 1飛来、UBER＆M11は序盤雑魚戦省略で即ボス戦
  if (isEndlessRun) {
    stagePhase = 'boss_fight';
    boss.startNextWave(effects, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
  } else if (isUberRun || currentMission === 11) {
    triggerBossSequence();
  } else if (isAnnihilationMission(currentMission)) {
    const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
    if (activeRank === 0) {
      // ランク0は初期装備向けに適度な初期配置（ミサイル雑魚なし）
      spawnMob('shooter');
      spawnMob('saber');
      spawnMob('shooter');
    } else {
      const bonusInitial = Math.min(9, activeDiffScaling.extraConcurrentMobs);
      spawnMob('shooter');
      spawnMob('saber');
      spawnMob('missile');
      spawnMob();
      for (let i = 0; i < bonusInitial; i++) spawnMob();
    }
  } else {
    const bonusInitial = Math.min(2, Math.floor(activeDiffScaling.extraConcurrentMobs * 0.2));
    if (isDestructionMission(currentMission)) {
      spawnDestructibleTarget();
    } else if (isCaptureMission(currentMission)) {
      spawnCaptureZone();
    }
    spawnMob('shooter');
    spawnMob('saber');
    for (let i = 0; i < bonusInitial; i++) spawnMob();
  }

  // M1〜M5 開始時のワンポイント導線バナー（操作を止めず画面上部に短く表示）
  const onboard = MISSION_ONBOARDING_META[currentMission];
  if (onboard && onboard.startTitle && !activeMissionKey) {
    eventBanners.push({
      title: onboard.startTitle,
      sub: onboard.startSub,
      color: onboard.color || '#5cf2ff',
      timer: 4.2,
      maxTimer: 4.2,
    });
  }

  // ごく短くスタイリッシュな出撃ブースト演出（0.22s高速突入＋0.78s戦術コール・即操作復帰）
  const missionSubLabels = {
    1: 'ANNIHILATION',
    2: 'SENTINEL VANGUARD',
    3: 'MISSILE MAN VANGUARD',
    4: 'DESTRUCTION',
    5: 'HEATER VANGUARD',
    6: 'STEEL VANGUARD',
    7: 'SURVIVAL',
    8: 'TWIN VANGUARD',
    9: 'CAPTURE',
    10: 'COMPRESSOR VANGUARD',
    11: 'FINAL ASSAULT',
    12: 'ENDLESS PROVING',
  };
  const introAccent = isUberRun
    ? '#ff4d5a'
    : activeMissionKey
      ? activeMissionKey.rank >= 12
        ? '#fbbf24'
        : '#c084fc'
      : '#4ce8ff';
  missionStartIntro = {
    elapsed: 0,
    slideDuration: 0.22,
    totalDuration: 0.78,
    startX: Math.max(42, GAME_CONFIG.playerStartX - 210),
    targetX: GAME_CONFIG.playerStartX,
    y: GAME_CONFIG.playerStartY,
    landed: false,
    lastTrailAt: -1,
    accent: introAccent,
    code: isUberRun
      ? `★ UBER SORTIE // MISSION ${currentMission}  [KEY CONSUMED]`
      : `SORTIE // MISSION ${currentMission}${activeMissionKey ? `  [RANK ${NS.toRoman(activeMissionKey.rank)}]` : ''}`,
    title: isUberRun ? `UBER ${missionSubLabels[currentMission] || 'BOSS'}` : (missionSubLabels[currentMission] || 'DEPLOY'),
  };
  player.x = missionStartIntro.startX;
  player.y = missionStartIntro.y;
  player.angle = 0;
  player.hurtInvulnTimer = 0.55;
  effects.unlockAudio();

  ui.baseScreen.classList.add('hidden');
  ui.overlay.classList.add('hidden');
  canvas.classList.add('hide-cursor');
  resizeCanvas();

  // 初回M1開始時のみ操作ガイド画面を自動表示（表示中は戦闘を一時停止）
  if (currentMission === 1 && !isTrainingMode && !endgame.hasSeenCinematic('m1_controls_guide')) {
    endgame.markCinematicSeen('m1_controls_guide');
    toggleControlsModal(true);
  }
}

function startMission1() {
  startMission(1);
}

function triggerBossSequence() {
  stagePhase = 'boss_warning';
  stageProgress = 100;
  // 雑魚戦BGMを急速フェードアウトさせ、消えきった直後にボス出現警告音＆アラートを発火
  bossWarningAlertDelay = 0.22;
  bossWarningTimer = GAME_CONFIG.bossWarningDuration + bossWarningAlertDelay;
  lockedTarget = null;

  for (const m of mobs) {
    if (m.alive) {
      effects.playMobDefeat(m.x, m.y, '#ff9f43');
    }
  }
  mobs = [];
  bullets = [];
  effects.audio.fastFadeOutBgm(0.16);
  // ボス着地と同時に遅延0で鳴らせるよう警告中にボスBGMを先行ロード＆デコード
  effects.audio.preloadBgm(getBossBgmTrackKey());
}

function renderMissionResultScreen(result) {
  const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;

  if (ui.resultMissionMeta) {
    const mName = getLocalizedMissionName(currentMission);
    const keyTag = isEndlessMission(currentMission)
      ? ' // ∞ ENDLESS (KEYLESS)'
      : activeMissionKey
        ? ` // 🔑 ${endgame.getKeyDisplayName(activeMissionKey)}`
        : ' // NORMAL';
    ui.resultMissionMeta.textContent = `${mName}${keyTag}`;
  }

  // レベル進捗ゲージ
  const endLv = progression.level;
  const endXp = progression.xp;
  const endReq = progression.getXpToNext();
  const startRatio = runStartLevel >= 100 ? 100 : Math.min(100, (runStartXp / Math.max(1, runStartXpToNext)) * 100);
  const endRatio = endLv >= 100 ? 100 : Math.min(100, (endXp / Math.max(1, endReq)) * 100);
  if (ui.resultLevelLabel) {
    const lvDiff = endLv - runStartLevel;
    ui.resultLevelLabel.textContent =
      lvDiff > 0
        ? `LV.${runStartLevel} → LV.${endLv}  (LEVEL UP +${lvDiff} / +${lvDiff} SP!)`
        : `LV.${endLv}  (${endLv >= 100 ? 'MAX' : `${endXp} / ${endReq} EXP`})`;
  }
  if (ui.resultXpDelta) {
    ui.resultXpDelta.textContent = `+${runLoot.xpGained.toLocaleString()} EXP  /  +$${runLoot.moneyGained.toLocaleString()}`;
  }
  if (ui.resultXpStartFill) {
    ui.resultXpStartFill.style.width = endLv > runStartLevel ? '0%' : `${startRatio.toFixed(1)}%`;
  }
  if (ui.resultXpEndFill) {
    ui.resultXpEndFill.style.width = `${endRatio.toFixed(1)}%`;
  }

  // 1列目：取得MOD（名称・効果・形状）
  if (ui.resultModsTitle) {
    ui.resultModsTitle.textContent = tr('取得 MOD ({0})', 'LOOTED MODS ({0})', [runLoot.mods.length]);
  }
  if (ui.resultModsList) {
    if (runLoot.mods.length === 0) {
      ui.resultModsList.innerHTML = `<div class="st-empty-note">${tr('今回ドロップしたMODはありません', 'No MODs dropped this sortie')}</div>`;
    } else {
      ui.resultModsList.innerHTML = runLoot.mods
        .map((mod) => {
          const def = MOD_CATALOG[mod.typeId];
          if (!def) return '';
          return `
            <div class="result-loot-item">
              <div style="display:flex;align-items:center;gap:8px;">
                ${buildModShapePreviewHtml(mod.shape, def.color)}
                <div>
                  <div style="font-weight:900;color:${def.color};">${escHtml(getModDisplayName(mod))}</div>
                  <div style="font-size:10.5px;color:#9bb6d9;margin-top:2px;">${escHtml(getModEffectSummary(mod))}</div>
                </div>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  // 2列目：取得装備
  if (ui.resultEquipsTitle) {
    ui.resultEquipsTitle.textContent = tr('取得 装備 ({0})', 'LOOTED EQUIP ({0})', [runLoot.equips.length]);
  }
  if (ui.resultEquipsList) {
    if (runLoot.equips.length === 0) {
      ui.resultEquipsList.innerHTML =
        activeRank >= 1
          ? `<div class="st-empty-note">${tr('今回ドロップした装備はありません', 'No equipment dropped this sortie')}</div>`
          : `<div class="st-empty-note">${tr('ミッションキー挿入時に補正付き装備がドロップします', 'Insert a Mission Key to drop equipment with affixes')}</div>`;
    } else {
      ui.resultEquipsList.innerHTML = runLoot.equips
        .map((eq) => {
          const uniqueModsHtml =
            eq.isUnique && Array.isArray(eq.uniqueMods)
              ? eq.uniqueMods
                  .map(
                    (um) =>
                      `<div class="affix-line unique-locked"><span class="tier-badge unique-lock">${tr('🔒固有', '🔒UNIQUE')}</span><span>${escHtml(NS.formatUniqueMod(um, eq.uniqueId))}</span></div>`
                  )
                  .join('')
              : '';
          const affixesHtml = (eq.affixes || [])
            .map(
              (a) =>
                `<div class="affix-line ${NS.EQUIP_AFFIX_MAP[a.id]?.isLocal ? 'local' : ''}"><span class="tier-badge t${a.tier ?? 5}">T${a.tier ?? 5}</span><span>${escHtml(NS.formatEquipAffix(a))}</span></div>`
            )
            .join('');
          const cardStyle = eq.isUnique
            ? 'border-color:#fbbf24;background:linear-gradient(145deg,rgba(78,52,10,0.85),rgba(28,18,6,0.94));box-shadow:0 0 18px rgba(251,191,36,0.38);'
            : (eq.affixes?.length || 0) >= 6
              ? 'border-color:#fbbf24;'
              : '';
          return `
            <div class="result-loot-item ${eq.isUnique ? 'is-unique-loot' : ''}" style="${cardStyle}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="color:${eq.isUnique ? '#fef08a' : '#f4f9ff'};">${escHtml(endgame.getEquipmentDisplayName(eq))}</strong>
                <span class="mod-size-pill" style="${eq.isUnique ? 'border-color:#fbbf24;color:#fde68a;background:rgba(251,191,36,0.18);' : ''}">${eq.isUnique ? `★ ${escHtml(endgame.getUniqueBadgeLabel(eq))}` : escHtml(eq.slot)}</span>
              </div>
              ${uniqueModsHtml}
              ${affixesHtml}
            </div>
          `;
        })
        .join('');
    }
  }

  // 3列目：取得キー ＆ アンロック／マイルストーン
  if (ui.resultKeysTitle) {
    ui.resultKeysTitle.textContent = tr('取得キー ({0}) ＆ アンロック', 'KEYS ({0}) & UNLOCKS', [runLoot.keys.length]);
  }
  if (ui.resultKeysList) {
    const blocks = [];
    for (const ms of runLoot.milestones) {
      const msTitle = getLocalizedMilestoneField(ms.stage, 'title', ms.title);
      const msReward = getLocalizedMilestoneField(ms.stage, 'rewardSummary', ms.rewardSummary);
      blocks.push(
        `<div class="result-loot-item" style="border-color:#fbbf24;background:rgba(56,40,14,0.85);">
          <strong style="color:#ffe066;">${tr('🏆 マイルストーン達成: {0}', '🏆 Milestone Complete: {0}', [escHtml(msTitle)])}</strong>
          <div style="color:#fef3c7;">${escHtml(msReward)}</div>
        </div>`
      );
    }
    for (const fac of runLoot.facilities) {
      blocks.push(
        `<div class="result-loot-item" style="border-color:#34d399;"><strong style="color:#6ee7b7;">${tr('施設解放: {0}', 'Facility Unlocked: {0}', [escHtml(fac)])}</strong></div>`
      );
    }
    if (runLoot.unlockedMission) {
      blocks.push(
        `<div class="result-loot-item" style="border-color:#38d9ff;"><strong style="color:#8cfaff;">${tr('M{0} 解放', 'M{0} Unlocked', [runLoot.unlockedMission])}</strong></div>`
      );
    }
    // 取得パッチ（種類ごとに集計表示）
    if (Array.isArray(runLoot.patches) && runLoot.patches.length > 0) {
      const counts = {};
      for (const pId of runLoot.patches) counts[pId] = (counts[pId] || 0) + 1;
      for (const [pId, cnt] of Object.entries(counts)) {
        const pDef = NS.PATCH_CATALOG && NS.PATCH_CATALOG[pId];
        if (!pDef) continue;
        const pName = getLocalizedPatchName(pId, pDef.name);
        const pDesc = getLocalizedPatchDesc(pId, pDef.desc);
        blocks.push(
          `<div class="result-loot-item" style="border-color:${pDef.color};">
            <strong style="color:${pDef.color};">${pDef.icon} ${escHtml(pName)} ×${cnt}</strong>
            <div style="font-size:10px;color:#b8d0ee;">${escHtml(pDesc)}</div>
          </div>`
        );
      }
    }
    for (const k of runLoot.keys) {
      if (k.isUber) {
        blocks.push(
          `<div class="result-loot-item" style="border-color:#fbbf24;background:rgba(127,29,29,0.38);">
            <strong style="color:#fef08a;">★ ${escHtml(endgame.getKeyDisplayName(k))}</strong>
            <div style="font-size:10px;color:#fca5a5;">${tr('消費型・補正なし・UBERボス直行キー', 'Consumable • No Modifiers • Direct UBER Boss')}</div>
          </div>`
        );
        continue;
      }
      const modsHtml = (k.mods || [])
        .map(
          (p) =>
            `<div style="font-size:10px;"><span class="key-mod-down">▼ ${escHtml(NS.formatKeyDownside(p.downside))}</span> / <span class="key-mod-up">▲ ${escHtml(NS.formatKeyUpside(p.upside))}</span></div>`
        )
        .join('');
      blocks.push(
        `<div class="result-loot-item" style="border-color:#c084fc;">
          <strong style="color:#f3e8ff;">🔑 ${escHtml(endgame.getKeyDisplayName(k))}</strong>
          ${modsHtml || `<div style="font-size:10px;color:#8aa5c9;">${tr('追加補正なし', 'No extra modifiers')}</div>`}
        </div>`
      );
    }
    ui.resultKeysList.innerHTML =
      blocks.length > 0
        ? blocks.join('')
        : `<div class="st-empty-note">${tr('キー・新規アンロックはありません', 'No keys or new unlocks')}</div>`;
  }
}

function finishGame(result) {
  if (gameState !== 'playing') return;
  flushAllPendingSaves();
  gameState = result;
  endScreenTimer = 0;
  endScreenStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  keys.clear();
  inputState.shieldHeld = false;
  inputState.saberHeld = false;
  inputState.subWeaponHeld = false;
  if (player) {
    player.vx = 0;
    player.vy = 0;
    player.knockbackVx = 0;
    player.knockbackVy = 0;
    player.dodgeTimer = 0;
    player.beamActive = false;
    player.chargeNovaChanneling = false;
    player.chargeNovaTime = 0;
    player.saberState = 'idle';
    player.incineratorStacks = 0;
    player.incineratorTimer = 0;
  }

  focusMode = false;
  lockedTarget = null;

  const isEndlessResult = isEndlessMission(currentMission);
  const isUberResult = Boolean(!isEndlessResult && activeMissionKey && activeMissionKey.isUber);
  let pendingCinematicToShow = null;
  let shouldTriggerAllUberCredits = false;
  let wasAllUberBeforeRun = endgame.isAllUberCleared ? endgame.isAllUberCleared() : false;
  resultSelection = isEndlessResult ? 0 : isUberResult ? 1 : result === 'defeat' ? 0 : 1;
  updateResultButtonHighlight();

  canvas.classList.remove('hide-cursor', 'focus-active');
  ui.overlay.classList.remove('hidden', 'victory', 'defeat');
  ui.overlay.classList.add(isEndlessResult ? (boss && boss.clearedWaves > 0 ? 'victory' : 'defeat') : result);
  ui.resultTitle.textContent = isEndlessResult
    ? `∞ ENDLESS COMPLETE — WAVE ${boss ? boss.clearedWaves : 0} ∞`
    : isUberResult
      ? result === 'victory'
        ? '★ UBER CLEAR ★'
        : 'UBER DEFEAT'
      : result === 'victory'
        ? 'STAGE CLEAR'
        : 'DEFEAT';

  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
  let unlockSummary = [];

  if (isEndlessResult) {
    const clearedW = boss ? boss.clearedWaves : 0;
    const reachedW = boss ? boss.wave : 1;
    const bKills = boss ? boss.bossKills : 0;
    const uKills = boss ? boss.uberBossKills : 0;
    const rec = endgame.recordEndlessRun(clearedW, bKills);
    if (rec.isNewRecord && clearedW > 0) {
      ui.resultTitle.textContent = `★ ENDLESS NEW RECORD — WAVE ${clearedW} ★`;
      unlockSummary.push(
        tr('🏆 新記録達成：BEST WAVE {0}（前回 {1}）', '🏆 New Record: BEST WAVE {0} (Prev {1})', [rec.bestWave, rec.prevBestWave])
      );
    } else {
      unlockSummary.push(
        tr('∞ クリアウェーブ: {0}（到達 W{1} / 最高記録 W{2}）', '∞ Waves Cleared: {0} (Reached W{1} / Best W{2})', [clearedW, reachedW, rec.bestWave])
      );
    }
    const rew = endgame.grantEndlessRewards(clearedW, bKills, uKills, progression, modManager);
    if (rew.tierStep > 0) {
      unlockSummary.push(
        tr('WAVE {0} 節目報酬ボーナス (x{1})', 'WAVE {0} Milestone Reward Bonus (x{1})', [rew.tierStep * 20, rew.tierMult.toFixed(1)])
      );
    }
    runLoot.moneyGained += rew.gold + rew.autoSoldGold;
    if (rew.autoSoldGold > 0 || rew.autoSoldCount > 0) {
      runLoot.autoSoldGold += rew.autoSoldGold;
      runLoot.autoSoldCount += rew.autoSoldCount || 0;
    }
    stats.moneyGained += rew.gold + rew.autoSoldGold;
    runLoot.xpGained += rew.xp;
    if (rew.levelsGained > 0) stats.levelsGained += rew.levelsGained;
    if (rew.equips.length > 0) runLoot.equips.push(...rew.equips);
    if (rew.patches.length > 0) runLoot.patches.push(...rew.patches);
    if (rew.mods.length > 0) {
      runLoot.mods.push(...rew.mods);
      stats.modsDropped += rew.mods.length;
    }
    if (rew.keys.length > 0) runLoot.keys.push(...rew.keys);
    if (rew.uniques.length > 0) {
      unlockSummary.push(tr('★ ユニーク装備 ×{0} 獲得', '★ Unique Equipment ×{0} Acquired', [rew.uniques.length]));
      if (typeof effects.playUniqueDrop === 'function') effects.playUniqueDrop();
    }
  } else if (result === 'victory') {
    if (currentMission === 1 && progression.level === 1) {
      const remXp = Math.max(0, progression.getXpToNext() - progression.xp);
      if (remXp > 0) {
        const res = progression.addXp(remXp);
        runLoot.xpGained += remXp;
        if (res.levelsGained > 0) stats.levelsGained += res.levelsGained;
      }
    }
    const clearInfo = progression.markMissionCleared(currentMission);
    if (clearInfo.unlockedFacilities.length > 0) {
      runLoot.facilities.push(...clearInfo.unlockedFacilities);
      unlockSummary.push(
        tr('施設解放：{0}', 'Facility Unlocked: {0}', [clearInfo.unlockedFacilities.join(NS.i18n.getLang() === 'ja' ? ' ＆ ' : ' & ')])
      );
    }
    if (clearInfo.unlockedMission) {
      runLoot.unlockedMission = clearInfo.unlockedMission;
      unlockSummary.push(tr('M{0} 解放', 'M{0} Unlocked', [clearInfo.unlockedMission]));
    }

    // M1〜M3 初回クリア時の機能誘導＆M2初回確定「エンラージ L」ドロップ
    if (clearInfo.newlyCleared) {
      if (currentMission === 1) {
        endgame.setOnboardingGuide('skillTree', true);
      } else if (currentMission === 2) {
        const enlargeL = modManager.addPrebuiltMod('enlarge', [[0, 0], [0, 1], [1, 0], [1, 1]]);
        if (enlargeL) {
          stats.modsDropped += 1;
          runLoot.mods.push(enlargeL);
          unlockSummary.push(
            tr('初回確定ドロップ：{0}（攻撃範囲・射程+75%）', '1st Clear Drop: {0} (75% More Area & Range)', [getModDisplayName(enlargeL)])
          );
        }
        endgame.setOnboardingGuide('mod', true);
      } else if (currentMission === 3) {
        endgame.setOnboardingGuide('shop', true);
      }
    }

    // M11クリア時：M1キーI 確定ドロップ ＆ 初回キー吹き出し誘導（解説画面は自動表示せず「? キー解説」から閲覧可能）＆キャンペーンクリア節目ログ
    if (currentMission === 11 && activeRank === 0) {
      const m1Key = endgame.createMissionKey(1, 1);
      runLoot.keys.push(m1Key);
      unlockSummary.push(
        tr('🔑 確定ドロップ：{0}', '🔑 Guaranteed Drop: {0}', [endgame.getKeyDisplayName(m1Key)])
      );
      if (!endgame.keyTutorialSeen) {
        endgame.keyTutorialSeen = true;
        endgame.setOnboardingGuide('missionKey', true);
      }
      if (!endgame.hasSeenCinematic('campaign_clear')) {
        pendingCinematicToShow = 'campaign_clear';
      }
    }

    // M1（殲滅）完走クリアEXPボーナス（大群撃破＋完走で安定してEXPを稼げるバランス）
    if (isAnnihilationMission(currentMission)) {
      const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
      const xpMult = activeDiffScaling?.xpGainMult || 1;
      const clearXp = Math.round(140 * rMult * xpMult);
      runLoot.xpGained += clearXp;
      const xpRes = progression.addXp(clearXp);
      if (xpRes.levelsGained > 0) stats.levelsGained += xpRes.levelsGained;
      unlockSummary.push(tr('殲滅EXPボーナス (+{0} EXP)', 'Annihilation EXP Bonus (+{0} EXP)', [clearXp.toLocaleString()]));
    }

    // M7（耐久）完走クリア特大ゴールドボーナス（ゴールドのみ特化・ノーダメで1.5倍）
    if (isSurvivalMission(currentMission)) {
      const msBonus = endgame.getMilestoneBonuses();
      const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
      const goldMult = (activeDiffScaling?.goldGainMult || 1) * (1 + (msBonus.goldGainPct || 0) / 100);
      const noDmgMult = !survivalTookDamage ? 1.5 : 1.0;

      const clearGold = Math.round(650 * rMult * goldMult * noDmgMult);
      progression.addMoney(clearGold);
      stats.moneyGained += clearGold;
      runLoot.moneyGained += clearGold;
      unlockSummary.push(
        !survivalTookDamage
          ? tr('耐久ノーダメ完走ゴールド (+${0})', 'Survival No-Damage Gold (+${0})', [clearGold.toLocaleString()])
          : tr('耐久完走ゴールド (+${0})', 'Survival Clear Gold (+${0})', [clearGold.toLocaleString()])
      );
    }

    // キー付き非ボスミッション（M1/M4/M7/M9）クリア時の追加ドロップ抽選（装備はM7除外＆非ボスはおまけ枠）
    if (activeRank >= 1 && !isBossMission(currentMission)) {
      if (!isSurvivalMission(currentMission)) {
        const clearEqs = endgame.rollEquipmentDrop('mission_clear', activeRank, activeDiffScaling, currentMission);
        for (const eq of clearEqs) {
          const sold = endgame.tryAutoSellDroppedEquipment(eq, progression);
          if (sold.sold) {
            stats.moneyGained += sold.gold;
            runLoot.moneyGained += sold.gold;
            runLoot.autoSoldGold += sold.gold;
            runLoot.autoSoldCount += 1;
          } else {
            runLoot.equips.push(eq);
          }
        }
      }
      const clearPatches = endgame.rollPatchDrop('mission_clear', activeRank, activeDiffScaling, currentMission);
      runLoot.patches.push(...clearPatches);
      const clearKeys = endgame.rollKeyDrop('mission_clear', currentMission, activeRank, activeDiffScaling);
      for (const k of clearKeys) {
        const sold = endgame.tryAutoSellDroppedKey(k, progression);
        if (sold.sold) {
          stats.moneyGained += sold.gold;
          runLoot.moneyGained += sold.gold;
          runLoot.autoSoldGold += sold.gold;
          runLoot.autoSoldCount += 1;
        } else {
          runLoot.keys.push(k);
        }
      }
    }

    // マイルストーン進捗記録＆報酬付与
    const msRes = endgame.recordMissionClear(currentMission, activeRank, progression, skillManager);
    if (msRes.newlyAchieved.length > 0) {
      runLoot.milestones.push(...msRes.newlyAchieved);
      unlockSummary.push(
        tr('🏆 マイルストーン達成 ×{0}（📁 ARCHIVEログ復号）', '🏆 Milestone Complete ×{0} (📁 ARCHIVE Log Decrypted)', [msRes.newlyAchieved.length])
      );
      const allArchiveEntries =
        typeof NS.getAllArchiveEntries === 'function' ? NS.getAllArchiveEntries() : NS.ARCHIVE_LOGS || [];
      for (const msDef of msRes.newlyAchieved) {
        const logEnt = allArchiveEntries.find((l) => l.stage === msDef.stage && (!l.category || l.category === 'main'));
        if (logEnt) {
          queueArchiveRecordPopup(
            logEnt.title,
            tr('機密ログが復号され ARCHIVE に記録されました', 'Classified log decrypted and recorded in ARCHIVE')
          );
        }
      }
      if (msRes.newlyAchieved.some((m) => m.stage === 16) && !endgame.hasSeenCinematic('final_log_uber_lead')) {
        pendingCinematicToShow = 'final_log_uber_lead';
      }
    }

    // 初回ボス撃破時：試験官の短い断片ログ＆M11エンドゲーム移行通信（1回限り・自動ARCHIVE記録）
    // UBERボス撃破時は専用のUBER討伐通信＆ARCHIVE「Uber記録」復号を実行
    if (isUberResult && isBossMission(currentMission)) {
      const uCfg =
        typeof NS.getBossBattleLines === 'function'
          ? NS.getBossBattleLines(currentMission, true)
          : NS.UBER_BOSS_BATTLE_LINES && NS.UBER_BOSS_BATTLE_LINES[currentMission];
      const newlyUberClear = endgame.markUberBossCleared(currentMission);
      if (uCfg) {
        if (newlyUberClear && Array.isArray(uCfg.clearLines) && uCfg.clearLines.length > 0) {
          showTransientRadio(uCfg.speaker, uCfg.clearLines, uCfg.accent || '#c084fc', 18.0);
          queueArchiveRecordPopup(
            tr('UBER記録：{0}', 'UBER Record: {0}', [uCfg.name || `M${currentMission}`]),
            tr(
              'UBER討伐時通信が ARCHIVE「UBER記録」に復号・追記されました',
              'UBER post-battle comm decrypted and added to ARCHIVE "UBER Logs"'
            )
          );
        } else if (Math.random() < 0.75) {
          showBossBattleLine(currentMission, 'victoryRepeat', 11.0, true);
        }
      }
    } else {
      const commKey = `boss_clear_${currentMission}`;
      const commEv =
        typeof NS.getStoryCommEvent === 'function'
          ? NS.getStoryCommEvent(commKey)
          : NS.STORY_COMM_EVENTS && NS.STORY_COMM_EVENTS[commKey];
      if (commEv) {
        const showedFirst = showStoryComm(commKey);
        if (!showedFirst && Math.random() < 0.65) {
          showBossBattleLine(currentMission, 'victoryRepeat', 11.0, false);
        }
      }
    }

    // クリア時の断片記録（SCRAP）を100%確定回収（周回・確率抽選なし）
    const clearedScraps = endgame.unlockDeterministicScrapsForClear(currentMission, activeRank);
    for (const sc of clearedScraps) {
      unlockSummary.push(tr('📁 断片記録回収：{0}', '📁 Data Fragment Recovered: {0}', [sc.title]));
      queueArchiveRecordPopup(
        sc.title,
        tr('断片記録が ARCHIVE に記録されました（{0}）', 'Data fragment logged in ARCHIVE ({0})', [sc.date])
      );
    }
  } else if (result === 'defeat' && isBossMission(currentMission) && (stagePhase === 'boss_fight' || stagePhase === 'boss_entering')) {
    // ボス戦で敗北したときの試験官からのひと言（UBER時は専用セリフ）
    showBossBattleLine(currentMission, 'defeat', 13.0, isUberResult);
  }

  // 戦績レコード更新（最速タイム・ノーダメ・DPS・連続パリィ・スターゲイザー制覇）
  const noDamageAchieved = runPerf.hitsTaken === 0 && !survivalTookDamage;
  const avgDps = elapsedTime > 0.2 ? runPerf.totalDamage / elapsedTime : 0;
  const recSummary = endgame.recordCombatSummary({
    missionId: currentMission,
    isVictory: result === 'victory',
    isEndless: isEndlessResult,
    isUber: isUberResult,
    rank: activeRank,
    clearTimeSec: elapsedTime,
    noDamage: result === 'victory' && noDamageAchieved,
    kills: stats.mobsDefeated + (result === 'victory' && isBossMission(currentMission) ? 1 : 0),
    parries: stats.meleeParries + stats.bulletDeflects,
    maxParryChain: runPerf.maxParryChain,
    peakDps: runPerf.peakDps,
    stargazerId: skillManager.selectedStargazerId || null,
  });
  runPerf.lastRecordResult = { ...recSummary, avgDps, noDamageAchieved };

  if (result === 'victory' && isUberResult && recSummary.isAllUberNow && (!wasAllUberBeforeRun || !endgame.hasSeenCinematic('all_uber_credits'))) {
    shouldTriggerAllUberCredits = true;
  }

  // リザルト戦果バッジ行（NEW RECORD / NO DAMAGE / 平均＆瞬間DPS / 最大連続パリィ / 自動売却サマリー）
  if (ui.resultPerfRow) {
    const chips = [];
    if (result === 'victory' && !isEndlessResult && recSummary.isNewBestTime) {
      const prevTxt =
        recSummary.prevBestTime !== null
          ? tr(' (前回 {0}s)', ' (Prev {0}s)', [recSummary.prevBestTime.toFixed(1)])
          : '';
      chips.push(`<span class="result-perf-chip record">🏆 NEW RECORD ${elapsedTime.toFixed(1)}s${prevTxt}</span>`);
    }
    if (result === 'victory' && !isEndlessResult && noDamageAchieved) {
      chips.push(`<span class="result-perf-chip nodmg">✦ NO DAMAGE</span>`);
    }
    if (avgDps > 0) {
      chips.push(`<span class="result-perf-chip">AVG DPS ${Math.round(avgDps).toLocaleString()}</span>`);
    }
    if (runPerf.peakDps > 0) {
      chips.push(`<span class="result-perf-chip">PEAK DPS ${Math.round(runPerf.peakDps).toLocaleString()}</span>`);
    }
    if (runPerf.maxParryChain >= 2) {
      chips.push(`<span class="result-perf-chip">MAX PARRY CHAIN ×${runPerf.maxParryChain}</span>`);
    }
    if (runLoot.autoSoldCount > 0 || runLoot.autoSoldGold > 0) {
      chips.push(
        `<span class="result-perf-chip autosell">${tr('FILTER自動売却 {0}件 (+${1})', 'FILTER AUTO-SOLD {0} (+${1})', [runLoot.autoSoldCount, runLoot.autoSoldGold.toLocaleString()])}</span>`
      );
    }
    if (chips.length > 0) {
      ui.resultPerfRow.innerHTML = chips.join('');
      ui.resultPerfRow.classList.remove('hidden');
    } else {
      ui.resultPerfRow.innerHTML = '';
      ui.resultPerfRow.classList.add('hidden');
    }
  }

  ui.resultStats.textContent = isEndlessResult
    ? `WAVE ${boss ? boss.wave : 1} (CLEAR ${boss ? boss.clearedWaves : 0})  |  BOSS ${boss ? boss.bossKills : 0}${boss && boss.uberBossKills > 0 ? ` (UBER ${boss.uberBossKills})` : ''}  |  TIME ${elapsedTime.toFixed(1)}s  |  PARRY ${stats.meleeParries}  |  BREAK ${stats.breaks}`
    : `TIME ${elapsedTime.toFixed(1)}s  |  MOBS ${stats.mobsDefeated}  |  PARRY ${stats.meleeParries}  |  DEFLECT ${stats.bulletDeflects}  |  BREAK ${stats.breaks}`;

  if (ui.resultGains) {
    const gainParts = [];
    if (unlockSummary.length > 0) gainParts.push(...unlockSummary);
    if (stats.levelsGained > 0) gainParts.push(`LEVEL UP +${stats.levelsGained} (SP +${stats.levelsGained})`);
    if (gainParts.length > 0) {
      ui.resultGains.textContent = gainParts.join('   /   ');
      ui.resultGains.classList.remove('hidden');
    } else {
      ui.resultGains.classList.add('hidden');
    }
  }

  try {
    renderMissionResultScreen(result);
  } catch (err) {
    console.error('[renderMissionResultScreen error]', err);
  }

  try {
    if (result === 'victory') {
      effects.playEnemyBreak(boss ? boss.x : player.x, boss ? boss.y : player.y, isBossMission(currentMission));
    } else {
      effects.playGuardBreak(player.x, player.y);
    }
  } catch (err) {
    console.error('[finishGame audio/fx error]', err);
  }

  // 節目ログ演出・全UBER制覇スタッフロールの自動再生
  if (shouldTriggerAllUberCredits) {
    setTimeout(() => openCreditsModal(true), 700);
  } else if (pendingCinematicToShow) {
    setTimeout(() => openCinematicLog(pendingCinematicToShow), 550);
  }
}

function confirmResultSelection(fromPointerClick = false) {
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const elapsedSec = endScreenStartMs > 0 ? (nowMs - endScreenStartMs) / 1000 : endScreenTimer;
  if (!fromPointerClick && Math.max(endScreenTimer, elapsedSec) < GAME_CONFIG.endScreenLockDuration) return;
  if (resultSelection === 0) {
    startMission(currentMission);
  } else {
    goToBase();
  }
}

// ============================================================
// ゲームパッド読み取り＆全画面UIナビゲーション（標準マッピング：Xbox / DualSense 等）
// ============================================================
const GP_FOCUSABLE_SELECTOR = [
  'button:not(:disabled)',
  'a[href]',
  'input:not(:disabled):not([type="hidden"]):not([type="file"])',
  'select:not(:disabled)',
  '.mod-cell:not(.locked-cell)',
  '.mod-inv-item',
  '.archive-row',
  '.sg-choice-card:not(.locked)',
  '[data-select-slot]',
  '[data-pick-irr-mod]',
  '[data-select-patch]',
  '[data-patch-equip]',
  '[data-patch-affix-idx]',
  '[data-expand-cell]',
  '[data-if-select-rule]',
  '[data-archive-id]',
  '[data-toggle-sell-uid]',
  '[data-alleq-toggle-sell]',
  '[role="button"]',
].join(', ');

function clearGamepadFocus() {
  if (padState.focusedEl && padState.focusedEl.classList) {
    padState.focusedEl.classList.remove('gp-focus');
  }
  padState.focusedEl = null;
  if (typeof NS.hideGamepadHoverTooltip === 'function') {
    NS.hideGamepadHoverTooltip();
  }
}

window.addEventListener(
  'pointermove',
  (ev) => {
    if (ev.pointerType === 'mouse' && padState.uiActive) {
      padState.uiActive = false;
      clearGamepadFocus();
    }
  },
  { passive: true }
);

function isElementVisibleForGamepad(el) {
  if (!el || !el.isConnected) return false;
  if (el.disabled) return false;
  if (el.classList.contains('hidden')) return false;
  if (el.parentElement && el.parentElement.closest('button, a[href]')) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 2 && rect.height > 2;
}

function getFocusableElementsIn(container) {
  if (!container) return [];
  const raw = container.querySelectorAll(GP_FOCUSABLE_SELECTOR);
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const el = raw[i];
    if (isElementVisibleForGamepad(el)) out.push(el);
  }
  return out;
}

function buildFocusAnchor(el) {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const dataKey =
    el.dataset?.boardR !== undefined
      ? `modcell:${el.dataset.boardR},${el.dataset.boardC}`
      : el.dataset?.modUid
        ? `mod:${el.dataset.modUid}`
        : el.dataset?.uid
          ? `uid:${el.dataset.uid}`
          : el.dataset?.slot
            ? `slot:${el.dataset.slot}`
            : el.dataset?.equipUid
              ? `eq:${el.dataset.equipUid}`
              : el.dataset?.archiveId
                ? `arch:${el.dataset.archiveId}`
                : el.dataset?.sgId
                  ? `sg:${el.dataset.sgId}`
                  : '';
  return {
    id: el.id || '',
    dataKey,
    cx: rect.left + rect.width * 0.5,
    cy: rect.top + rect.height * 0.5,
  };
}

function setGamepadFocus(el, opts = {}) {
  const { scroll = true, showTip = true } = opts;
  if (padState.focusedEl && padState.focusedEl !== el && padState.focusedEl.classList) {
    padState.focusedEl.classList.remove('gp-focus');
  }
  padState.focusedEl = el || null;
  if (!el) {
    if (typeof NS.hideGamepadHoverTooltip === 'function') NS.hideGamepadHoverTooltip();
    return;
  }
  el.classList.add('gp-focus');
  padState.focusAnchor = buildFocusAnchor(el);
  if (scroll && typeof el.scrollIntoView === 'function') {
    try {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch {
      // ignore
    }
  }
  // 基地のミッションカードにフォーカスした場合は選択枠も同期
  if (el.id && el.id.startsWith('btn-mission-')) {
    const mNum = Number(el.id.slice('btn-mission-'.length));
    if (Number.isFinite(mNum) && mNum >= 1 && mNum <= TOTAL_MISSIONS) {
      baseSelection = mNum;
      updateBaseMissionHighlight();
    }
  }
  // MODボードのセルにフォーカスした場合は配置プレビューをリアルタイム更新
  if (isModModalOpen && el.classList.contains('mod-cell') && selectedModUid && selectedModShape) {
    const r = Number(el.dataset.boardR);
    const c = Number(el.dataset.boardC);
    if (Number.isFinite(r) && Number.isFinite(c)) {
      if (!hoverBoardCell || hoverBoardCell.row !== r || hoverBoardCell.col !== c) {
        hoverBoardCell = { row: r, col: c };
        renderModModal();
        const freshCell = ui.modBoardGrid?.querySelector(`.mod-cell[data-board-r="${r}"][data-board-c="${c}"]`);
        if (freshCell) {
          padState.focusedEl = freshCell;
          freshCell.classList.add('gp-focus');
          padState.focusAnchor = buildFocusAnchor(freshCell);
        }
      }
    }
  }
  if (showTip && typeof NS.showGamepadHoverTooltipForElement === 'function') {
    NS.showGamepadHoverTooltipForElement(padState.focusedEl);
  }
}

function restoreOrPickGamepadFocus(container, candidates) {
  if (!candidates || candidates.length === 0) {
    setGamepadFocus(null);
    return null;
  }
  if (padState.focusedEl && padState.focusedEl.isConnected && container.contains(padState.focusedEl) && isElementVisibleForGamepad(padState.focusedEl)) {
    return padState.focusedEl;
  }
  // 1. 前回と同じID/データキーで復元
  const anchor = padState.focusAnchor;
  if (anchor && padState.lastContainerId === (container.id || container.className)) {
    if (anchor.id) {
      const byId = candidates.find((c) => c.id === anchor.id);
      if (byId) {
        setGamepadFocus(byId, { scroll: false });
        return byId;
      }
    }
    if (anchor.dataKey) {
      const byData = candidates.find((c) => buildFocusAnchor(c)?.dataKey === anchor.dataKey);
      if (byData) {
        setGamepadFocus(byData, { scroll: false });
        return byData;
      }
    }
    // 2. 前回座標に最も近い要素へ復元（再描画でアイテムが消えた後など）
    let nearest = null;
    let bestD = Infinity;
    for (const c of candidates) {
      const r = c.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width * 0.5 - anchor.cx, r.top + r.height * 0.5 - anchor.cy);
      if (d < bestD) {
        bestD = d;
        nearest = c;
      }
    }
    if (nearest) {
      setGamepadFocus(nearest, { scroll: false });
      return nearest;
    }
  }
  // 3. 新しい画面・モーダルを開いた直後の初期フォーカス選定
  const preferred =
    (container.id === 'base-screen' ? candidates.find((c) => c.id === `btn-mission-${baseSelection}`) : null) ||
    candidates.find((c) => c.classList.contains('selected')) ||
    candidates.find((c) => c.classList.contains('primary') && !c.id.includes('close')) ||
    candidates.find((c) => !c.id.includes('close')) ||
    candidates[0];
  setGamepadFocus(preferred, { scroll: true });
  return preferred;
}

function findSpatialNeighbor(curEl, candidates, dirX, dirY) {
  if (!curEl || !candidates || candidates.length <= 1) return null;
  const cur = curEl.getBoundingClientRect();
  const cx = cur.left + cur.width * 0.5;
  const cy = cur.top + cur.height * 0.5;

  let best = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === curEl) continue;
    const r = el.getBoundingClientRect();
    const tx = r.left + r.width * 0.5;
    const ty = r.top + r.height * 0.5;
    const dx = tx - cx;
    const dy = ty - cy;

    if (dirX > 0 && dx <= 4) continue;
    if (dirX < 0 && dx >= -4) continue;
    if (dirY > 0 && dy <= 4) continue;
    if (dirY < 0 && dy >= -4) continue;

    let primary;
    let secondary;
    let perpOverlap = false;
    if (dirX !== 0) {
      primary = Math.abs(dx);
      secondary = Math.abs(dy);
      perpOverlap = r.bottom > cur.top + 2 && r.top < cur.bottom - 2;
    } else {
      primary = Math.abs(dy);
      secondary = Math.abs(dx);
      perpOverlap = r.right > cur.left + 2 && r.left < cur.right - 2;
    }

    const score = primary + secondary * (perpOverlap ? 0.35 : 2.3);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  // 単一縦リスト（ポーズメニュー等）では上下端でループ
  if (!best && dirY !== 0) {
    let minX = Infinity;
    let maxX = -Infinity;
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      const tx = r.left + r.width * 0.5;
      if (tx < minX) minX = tx;
      if (tx > maxX) maxX = tx;
    }
    if (maxX - minX < 140) {
      const sorted = candidates.slice().sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      return dirY > 0 ? sorted[0] : sorted[sorted.length - 1];
    }
  }

  return best;
}

function adjustGamepadFocusedControl(el, dirX) {
  if (!el || dirX === 0) return false;
  if (el.tagName === 'INPUT' && el.type === 'range') {
    const min = el.min !== '' ? Number(el.min) : 0;
    const max = el.max !== '' ? Number(el.max) : 100;
    const step = el.step && el.step !== 'any' ? Number(el.step) : 5;
    const cur = Number(el.value) || 0;
    const next = Math.max(min, Math.min(max, cur + dirX * step));
    if (next !== cur) {
      el.value = String(next);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      effects.playUiClick();
    }
    return true;
  }
  if (el.tagName === 'INPUT' && el.type === 'number') {
    const hasMin = el.min !== '';
    const min = hasMin ? Number(el.min) : -9999;
    const max = el.max !== '' ? Number(el.max) : 9999;
    const step = el.step && el.step !== 'any' ? Number(el.step) : 1;
    const isNullable = el.classList.contains('if-num-input') && el.hasAttribute('placeholder');
    const isEmpty = el.value === '';
    let nextStr = null;
    if (isEmpty) {
      if (dirX > 0 || !isNullable) {
        nextStr = String(hasMin ? min : 0);
      }
    } else {
      const cur = Number(el.value);
      const floorVal = hasMin ? min : 0;
      if (isNullable && dirX < 0 && cur <= floorVal) {
        nextStr = '';
      } else {
        const next = Math.max(min, Math.min(max, cur + dirX * step));
        if (next !== cur) nextStr = String(next);
      }
    }
    if (nextStr !== null && nextStr !== el.value) {
      el.value = nextStr;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      effects.playUiClick();
    }
    return true;
  }
  if (el.tagName === 'SELECT' && el.options && el.options.length > 0) {
    const len = el.options.length;
    el.selectedIndex = (el.selectedIndex + dirX + len) % len;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    effects.playUiClick();
    return true;
  }
  return false;
}

function activateGamepadElement(el) {
  if (!el || !el.isConnected) return;
  if (el.tagName === 'SELECT' && el.options && el.options.length > 0) {
    el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    effects.playUiClick();
    return;
  }
  if (el.tagName === 'INPUT' && el.type === 'checkbox') {
    el.checked = !el.checked;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    effects.playUiClick();
    return;
  }
  if (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'search')) {
    el.focus();
    return;
  }
  const wasModInvItem = isModModalOpen && el.classList.contains('mod-inv-item') && !modSellMode;
  el.click();
  // MOD一覧からMODを選択した直後は、すぐ装着できるよう3×4ボードへ自動フォーカス移動
  if (wasModInvItem && selectedModUid && ui.modBoardGrid) {
    const firstUnlocked = ui.modBoardGrid.querySelector('.mod-cell:not(.locked-cell)');
    if (firstUnlocked) {
      setGamepadFocus(firstUnlocked, { scroll: true });
    }
  }
}

function cycleModalTabsByGamepad(container, dir) {
  if (!container || dir === 0) return false;
  // RECORDS / COLLECTION モーダル：戦績 ⇔ ユニーク図鑑 ⇔ 試験官ファイル を1本のサイクルで切替
  if (container.id === 'records-modal') {
    const finalLogUnlocked = endgame.isFinalLogUnlocked ? endgame.isFinalLogUnlocked() : false;
    const views = [{ menu: 'records', sub: null }];
    if (finalLogUnlocked) views.push({ menu: 'collection', sub: 'uniques' });
    views.push({ menu: 'collection', sub: 'bosses' });
    let curIdx = 0;
    if (recordsActiveMenu === 'collection') {
      curIdx = views.findIndex((v) => v.menu === 'collection' && v.sub === collectionActiveTab);
      if (curIdx < 0) curIdx = 1;
    }
    const target = views[(curIdx + dir + views.length) % views.length];
    if (target.menu === 'records') {
      ui.btnRcMenuRecords?.click();
    } else {
      recordsActiveMenu = 'collection';
      collectionActiveTab = target.sub;
      renderRecordsModal();
    }
    effects.playUiTab();
    return true;
  }
  const tabBtns = Array.from(
    container.querySelectorAll('.shop-tab-btn, [data-shop-tab], [data-garage-left-tab], [data-archive-cat]')
  ).filter((b) => isElementVisibleForGamepad(b));
  if (tabBtns.length < 2) return false;
  let idx = tabBtns.findIndex(
    (b) => b.classList.contains('active') || (b.hasAttribute('data-archive-cat') && b.classList.contains('primary'))
  );
  if (idx < 0) idx = 0;
  const next = tabBtns[(idx + dir + tabBtns.length) % tabBtns.length];
  if (next) {
    next.click();
    effects.playUiTab();
    return true;
  }
  return false;
}

function scrollGamepadContainer(container, rightY, dt) {
  if (!container || Math.abs(rightY) < 0.25) return;
  const speed = 560 * rightY * dt;
  let target = padState.focusedEl ? padState.focusedEl.parentElement : null;
  while (target && target !== document.body) {
    if (target.scrollHeight > target.clientHeight + 8) {
      const ov = window.getComputedStyle(target).overflowY;
      if (ov === 'auto' || ov === 'scroll') {
        target.scrollTop += speed;
        return;
      }
    }
    target = target.parentElement;
  }
  const scrollables = container.querySelectorAll(
    '.base-modal-card, .mod-inv-list, .records-scroll-body, .archive-detail-body, .result-loot-grid, .sg-detail-nodes, .base-left-col, .base-right-col, [style*="overflow"]'
  );
  for (const s of scrollables) {
    if (s.scrollHeight > s.clientHeight + 8 && isElementVisibleForGamepad(s)) {
      s.scrollTop += speed;
      return;
    }
  }
  if (container.scrollHeight > container.clientHeight + 8) {
    container.scrollTop += speed;
  }
}

function isOnboardingGuideBubbleVisible() {
  const bubble = document.getElementById('onboarding-guide-bubble');
  return Boolean(bubble && !bubble.classList.contains('hidden'));
}

function dismissOnboardingGuideBubbleByGamepad() {
  if (!isOnboardingGuideBubbleVisible()) return false;
  effects.unlockAudio();
  effects.playUiCancel();
  if (_onboardingGuideActiveKey) {
    endgame.setOnboardingGuide(_onboardingGuideActiveKey, false);
    refreshBaseProgressionUI();
  } else {
    hideOnboardingGuideBubble();
  }
  return true;
}

function getActiveGamepadUiContext() {
  if (isAppDialogOpen()) return { kind: 'modal', container: ui.appDialogModal };
  if (isCreditsOpen) return { kind: 'credits', container: ui.creditsModal };
  if (isCinematicLogOpen) return { kind: 'cinematic', container: ui.cinematicLogModal };
  if (skillTreeUI.isTestModalOpen) return { kind: 'modal', container: document.getElementById('test-mode-modal') };
  if (isKeybindModalOpen) return { kind: 'modal', container: ui.keybindModal };
  if (isControlsModalOpen) return { kind: 'controls', container: ui.controlsModal };
  if (isOptionsModalOpen) return { kind: 'modal', container: ui.optionsModal };
  if (isPauseMenuOpen) return { kind: 'modal', container: ui.pauseMenuModal };
  if (endgameUI?.isKeyTutorialOpen) return { kind: 'tutorial', container: document.getElementById('key-tutorial-modal') };
  if (endgameUI?.isPatchTutorialOpen) return { kind: 'tutorial', container: document.getElementById('patch-tutorial-modal') };
  if (skillTreeUI.isOpen) {
    if (skillTreeUI.isStargazerModalOpen) {
      return { kind: 'modal', container: document.getElementById('stargazer-select-modal') };
    }
    if (skillTreeUI.gpToolbarMode) {
      return { kind: 'skilltree_toolbar', container: document.querySelector('#skill-tree-screen .st-topbar') };
    }
    return { kind: 'skilltree_canvas', container: document.getElementById('skill-tree-screen') };
  }
  if (isRecordsModalOpen) return { kind: 'modal', container: ui.recordsModal };
  if (endgameUI?.isAllEquipModalOpen) return { kind: 'modal', container: document.getElementById('all-equip-modal') };
  if (isModModalOpen) return { kind: 'mod', container: ui.modModal };
  if (isGarageOpen) return { kind: 'modal', container: ui.garageModal };
  if (isShopOpen) return { kind: 'modal', container: ui.shopModal };
  if (endgameUI?.isKeyModalOpen) return { kind: 'modal', container: document.getElementById('key-modal') };
  if (endgameUI?.isPatchModalOpen) return { kind: 'modal', container: document.getElementById('patch-terminal-modal') };
  if (endgameUI?.isMilestoneModalOpen) return { kind: 'modal', container: document.getElementById('milestone-modal') };
  if (endgameUI?.isFilterModalOpen) return { kind: 'modal', container: document.getElementById('item-filter-modal') };
  if (endgameUI?.isArchiveModalOpen) return { kind: 'modal', container: document.getElementById('archive-modal') };
  if (gameState === 'title') return { kind: 'title', container: document.getElementById('title-screen') };
  if (gameState === 'victory' || gameState === 'defeat') return { kind: 'result', container: ui.overlay };
  if (gameState === 'base') return { kind: 'base', container: ui.baseScreen };
  return { kind: 'combat', container: null };
}

function triggerGamepadBackAction(ctxInfo) {
  if (isAppDialogOpen()) {
    closeAppDialog(appDialogState?.mode === 'prompt' ? null : false);
    effects.playUiCancel();
    return true;
  }
  if (dismissOnboardingGuideBubbleByGamepad()) return true;
  if (isCreditsOpen) {
    closeCreditsModal();
    effects.playUiCancel();
    return true;
  }
  if (isCinematicLogOpen) {
    closeCinematicLogModal();
    effects.playUiCancel();
    return true;
  }
  if (skillTreeUI.isTestModalOpen) {
    skillTreeUI.toggleTestModal(false);
    effects.playUiCancel();
    return true;
  }
  if (isKeybindModalOpen) {
    if (keybindListeningAction) {
      keybindListeningAction = null;
      renderKeybindModal();
    } else {
      closeKeybindModal();
    }
    effects.playUiCancel();
    return true;
  }
  if (isControlsModalOpen) {
    toggleControlsModal(false);
    effects.playUiCancel();
    return true;
  }
  if (isOptionsModalOpen) {
    toggleOptionsModal(false);
    effects.playUiCancel();
    return true;
  }
  if (isPauseMenuOpen) {
    togglePauseMenu(false);
    effects.playUiCancel();
    return true;
  }
  if (isRecordsModalOpen) {
    closeBaseModals();
    effects.playUiCancel();
    return true;
  }
  if (endgameUI?.isKeyTutorialOpen || endgameUI?.isPatchTutorialOpen) {
    endgameUI.closeTutorialModal();
    scheduleRefreshOnboardingGuideBubble();
    effects.playUiCancel();
    return true;
  }
  if (skillTreeUI.isOpen && skillTreeUI.isStargazerModalOpen) {
    skillTreeUI.closeStargazerModal();
    effects.playUiCancel();
    return true;
  }
  if (isModModalOpen) {
    if (selectedModUid) {
      selectedModUid = null;
      selectedModShape = null;
      hoverBoardCell = null;
      effects.playUiCancel();
      renderModModal();
      const firstInv = ui.modInventoryList?.querySelector('.mod-inv-item');
      if (firstInv) setGamepadFocus(firstInv, { scroll: true });
      return true;
    }
    effects.playUiCancel();
    openGarageModal();
    return true;
  }
  if (endgameUI?.isAllEquipModalOpen) {
    endgameUI.closeAllEquipModal();
    effects.playUiCancel();
    return true;
  }
  if (isShopOpen || isGarageOpen || endgameUI?.hasAnyOpenModal()) {
    if (isShopOpen) endgame.clearShopNotifications();
    closeBaseModals();
    refreshBaseProgressionUI();
    effects.playUiCancel();
    return true;
  }
  if (gameState === 'victory' || gameState === 'defeat') {
    resultSelection = 1;
    updateResultButtonHighlight();
    confirmResultSelection();
    return true;
  }
  return false;
}

function updateGamepadNavHint(ctxInfo) {
  const hintEl = document.getElementById('gp-nav-hint');
  if (!hintEl) return;
  if (!padState.connected || !ctxInfo || ctxInfo.kind === 'combat') {
    hintEl.classList.add('hidden');
    return;
  }
  const guideTag = isOnboardingGuideBubbleVisible()
    ? tr('[B] ガイドを閉じる  |  ', '[B] Dismiss Guide  |  ')
    : '';
  let text = '';
  if (ctxInfo.kind === 'title') {
    text = tr('[L/十字] 選択  [A] 決定', '[L/D-Pad] Select  [A] Confirm');
  } else if (ctxInfo.kind === 'base') {
    text =
      guideTag +
      tr(
        '[L/十字] 左メニュー⇔ミッション  [A] 決定  [X] キー  [Y] UBER  [Start] メニュー',
        '[L/D-Pad] Menu ⇔ Missions  [A] Confirm  [X] Keys  [Y] UBER  [Start] Menu'
      );
  } else if (ctxInfo.kind === 'skilltree_canvas') {
    text = tr(
      '[L] 移動  [十字] ノード  [LT/RT] ズーム  [A] 取得  [X] 解除  [Y] 中央  [LB] ツールバー  [B] 閉じる',
      '[L] Pan  [D-Pad] Node  [LT/RT] Zoom  [A] Allocate  [X] Refund  [Y] Center  [LB] Toolbar  [B] Close'
    );
  } else if (ctxInfo.kind === 'skilltree_toolbar') {
    text = tr(
      '[L/十字] 選択  [A] 決定  [LB / B] ツリーに戻る',
      '[L/D-Pad] Select  [A] Confirm  [LB / B] Back to Tree'
    );
  } else if (ctxInfo.kind === 'mod') {
    text =
      guideTag +
      tr(
        '[L/十字] 移動  [A] 選択/装着  [X/RB] 90°回転  [R] スクロール  [B] 解除/戻る',
        '[L/D-Pad] Move  [A] Select/Install  [X/RB] Rotate 90°  [R] Scroll  [B] Cancel/Back'
      );
  } else if (ctxInfo.kind === 'result') {
    text = tr(
      '[L/十字] 選択  [A] 決定  [R] スクロール  [B] 基地へ帰還',
      '[L/D-Pad] Select  [A] Confirm  [R] Scroll  [B] Return to Base'
    );
  } else if (ctxInfo.kind === 'controls' || ctxInfo.kind === 'tutorial') {
    text = tr('[R] スクロール  [A / B / Start] 閉じる', '[R] Scroll  [A / B / Start] Close');
  } else if (ctxInfo.kind === 'cinematic') {
    text = tr('[A] 続ける  [B / Start] スキップ', '[A] Continue  [B / Start] Skip');
  } else if (ctxInfo.kind === 'credits') {
    text = tr('[A] 速度切替  [B / Start] 閉じる', '[A] Speed  [B / Start] Close');
  } else {
    text =
      guideTag +
      tr(
        '[L/十字] 移動/調整  [A] 決定  [LB/RB] タブ  [R] スクロール  [B] 戻る',
        '[L/D-Pad] Move/Adjust  [A] Confirm  [LB/RB] Tabs  [R] Scroll  [B] Back'
      );
  }
  hintEl.textContent = `🎮 ${text}`;
  hintEl.classList.remove('hidden');
}

function readButton(gp, index) {
  const b = gp.buttons && gp.buttons[index];
  if (!b) return false;
  return Boolean(b.pressed || b.value >= GAME_CONFIG.gamepadTriggerThreshold);
}

function getActiveGamepad() {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  if (!pads) return null;
  for (let i = 0; i < pads.length; i++) {
    if (pads[i] && pads[i].connected) return pads[i];
  }
  return null;
}

const EMPTY_PAD_INPUT = {
  moveX: 0,
  moveY: 0,
  dodgePressed: false,
  saberPressed: false,
  saberHeld: false,
  shieldPressed: false,
  shieldHeld: false,
  healPressed: false,
  subWeaponPressed: false,
  subWeaponHeld: false,
};

function autoPauseCombatOnGamepadDisconnect() {
  if (
    gameState === 'playing' &&
    !isPauseMenuOpen &&
    !isOptionsModalOpen &&
    !isControlsModalOpen &&
    !isKeybindModalOpen &&
    !isAppDialogOpen() &&
    !skillTreeUI.isOpen &&
    !skillTreeUI.isTestModalOpen &&
    !isShopOpen &&
    !isGarageOpen &&
    !isModModalOpen &&
    !endgameUI?.hasAnyOpenModal()
  ) {
    togglePauseMenu(true);
    skillTreeUI?.showToast(
      tr('コントローラーの接続が切れました（自動一時停止）', 'Controller disconnected (Auto-paused)'),
      'info'
    );
  }
}

window.addEventListener('gamepaddisconnected', () => {
  if (!getActiveGamepad()) {
    autoPauseCombatOnGamepadDisconnect();
  }
});

function pollGamepad(dt = 0.016) {
  const wasConnected = padState.connected;
  const gp = getActiveGamepad();
  padState.connected = Boolean(gp);
  document.body?.classList.toggle('gamepad-connected', padState.connected);

  if (!gp) {
    if (wasConnected) {
      autoPauseCombatOnGamepadDisconnect();
    }
    padState.prevDodge = false;
    padState.prevSaber = false;
    padState.prevShield = false;
    padState.prevHeal = false;
    padState.prevFocus = false;
    padState.prevConfirm = false;
    padState.prevStart = false;
    padState.prevSubWeapon = false;
    padState.prevNavX = 0;
    padState.prevNavY = 0;
    padState.prevButtons = [];
    if (padState.focusedEl) clearGamepadFocus();
    updateGamepadNavHint(null);
    return EMPTY_PAD_INPUT;
  }

  // 全ボタンのエッジ検出
  const btnCount = gp.buttons ? gp.buttons.length : 0;
  const curButtons = new Array(btnCount);
  const pressedButtons = new Array(btnCount);
  for (let i = 0; i < btnCount; i++) {
    const down = readButton(gp, i);
    curButtons[i] = down;
    pressedButtons[i] = down && !padState.prevButtons[i];
  }
  padState.prevButtons = curButtons;

  // 左スティック＋十字キー移動
  let lx = gp.axes[0] || 0;
  let ly = gp.axes[1] || 0;
  if (Math.hypot(lx, ly) < GAME_CONFIG.gamepadMoveDeadzone) {
    lx = 0;
    ly = 0;
  }
  const dpadX = (curButtons[15] ? 1 : 0) - (curButtons[14] ? 1 : 0);
  const dpadY = (curButtons[13] ? 1 : 0) - (curButtons[12] ? 1 : 0);
  const moveX = dpadX !== 0 ? dpadX : lx;
  const moveY = dpadY !== 0 ? dpadY : ly;

  // 右スティック照準／UIスクロール
  const rx = gp.axes[2] || 0;
  const ry = gp.axes[3] || 0;
  if (Math.hypot(rx, ry) >= GAME_CONFIG.gamepadAimDeadzone) {
    inputState.useStickAim = true;
    inputState.stickAimAngle = Math.atan2(ry, rx);
  }

  // ゲームパッドのキーコンフィグ入力待ち中なら、新しく押されたボタンを即リマップ
  if (isKeybindModalOpen && keybindListeningAction && keybindActiveTab === 'gamepad') {
    for (let bi = 0; bi < btnCount; bi++) {
      if (pressedButtons[bi]) {
        if (bi === 8 || bi === 9) {
          // Start(9) / Back(8) はポーズ予約のため割り当て不可・入力待ちキャンセル扱い
          keybindListeningAction = null;
          effects.playUiCancel();
          renderKeybindModal();
          break;
        }
        const conflictItem = KEYBIND_PAD_ITEMS.find(
          (it) => it.key !== keybindListeningAction && userSettings.padBinds[it.key] === bi
        );
        userSettings.padBinds[keybindListeningAction] = bi;
        keybindListeningAction = null;
        saveUserSettings();
        effects.playUiEquip();
        renderKeybindModal();
        if (conflictItem) {
          skillTreeUI?.showToast(
            tr(
              '注意: {0} は「{1}」と同じボタンに割り当てられています',
              'Warning: {0} is also assigned to "{1}"',
              [formatPadButtonLabel(bi), tr(conflictItem.label, conflictItem.labelEn)]
            ),
            'info'
          );
        }
        break;
      }
    }
    return EMPTY_PAD_INPUT;
  }

  // 戦闘ボタン読み取り（キーコンフィグ反映）
  const pb = userSettings.padBinds || DEFAULT_PADBINDS;
  const btnA = readButton(gp, pb.dodge ?? 0);
  const btnX = readButton(gp, pb.saber ?? 2);
  const btnY = readButton(gp, pb.heal ?? 3);
  const btnLB = readButton(gp, pb.shield ?? 4);
  const btnRB = pb.saberAlt >= 0 ? readButton(gp, pb.saberAlt) : false;
  const btnLT = pb.shieldAlt >= 0 ? readButton(gp, pb.shieldAlt) : false;
  const btnRT = readButton(gp, pb.subWeapon ?? 7);
  const btnStart = Boolean(curButtons[9]);
  const btnR3 = readButton(gp, pb.focus ?? 11);

  const saberNow = btnX || btnRB;
  const shieldNow = btnLB || btnLT;
  const confirmNow = btnA || btnStart;

  const dodgePressed = btnA && !padState.prevDodge;
  const saberPressed = saberNow && !padState.prevSaber;
  const shieldPressed = shieldNow && !padState.prevShield;
  const healPressed = btnY && !padState.prevHeal;
  const focusPressed = btnR3 && !padState.prevFocus;
  const confirmPressed = confirmNow && !padState.prevConfirm;
  const startPressed = Boolean(pressedButtons[9]);
  const subWeaponPressed = btnRT && !padState.prevSubWeapon;

  padState.prevDodge = btnA;
  padState.prevSaber = saberNow;
  padState.prevShield = shieldNow;
  padState.prevHeal = btnY;
  padState.prevFocus = btnR3;
  padState.prevConfirm = confirmNow;
  padState.prevStart = btnStart;
  padState.prevSubWeapon = btnRT;

  // UIナビゲーション用リピート入力（十字キー＋左スティック統合）
  let rawNavX = 0;
  let rawNavY = 0;
  if (dpadX !== 0 || dpadY !== 0) {
    rawNavX = dpadX;
    rawNavY = dpadY;
  } else if (Math.abs(lx) > 0.5 || Math.abs(ly) > 0.5) {
    if (Math.abs(lx) >= Math.abs(ly)) rawNavX = lx > 0 ? 1 : -1;
    else rawNavY = ly > 0 ? 1 : -1;
  }

  let uiNavX = 0;
  let uiNavY = 0;
  if (rawNavX === 0 && rawNavY === 0) {
    padState.navHoldDirX = 0;
    padState.navHoldDirY = 0;
    padState.navRepeatTimer = 0;
  } else if (rawNavX !== padState.navHoldDirX || rawNavY !== padState.navHoldDirY) {
    padState.navHoldDirX = rawNavX;
    padState.navHoldDirY = rawNavY;
    padState.navRepeatTimer = 0.34;
    uiNavX = rawNavX;
    uiNavY = rawNavY;
  } else {
    padState.navRepeatTimer -= dt;
    if (padState.navRepeatTimer <= 0) {
      padState.navRepeatTimer = 0.105;
      uiNavX = rawNavX;
      uiNavY = rawNavY;
    }
  }

  // スキルツリー用 十字キー専用リピート
  let dpadNavX = 0;
  let dpadNavY = 0;
  if (dpadX === 0 && dpadY === 0) {
    padState.dpadHoldX = 0;
    padState.dpadHoldY = 0;
    padState.dpadRepeatTimer = 0;
  } else if (dpadX !== padState.dpadHoldX || dpadY !== padState.dpadHoldY) {
    padState.dpadHoldX = dpadX;
    padState.dpadHoldY = dpadY;
    padState.dpadRepeatTimer = 0.3;
    dpadNavX = dpadX;
    dpadNavY = dpadY;
  } else {
    padState.dpadRepeatTimer -= dt;
    if (padState.dpadRepeatTimer <= 0) {
      padState.dpadRepeatTimer = 0.11;
      dpadNavX = dpadX;
      dpadNavY = dpadY;
    }
  }

  const uiPad = {
    aPressed: Boolean(pressedButtons[0]),
    bPressed: Boolean(pressedButtons[1]),
    xPressed: Boolean(pressedButtons[2]),
    yPressed: Boolean(pressedButtons[3]),
    lbPressed: Boolean(pressedButtons[4]),
    rbPressed: Boolean(pressedButtons[5]),
    ltHeld: Boolean(curButtons[6]),
    rtHeld: Boolean(curButtons[7]),
    backPressed: Boolean(pressedButtons[8]),
    startPressed,
    navX: uiNavX,
    navY: uiNavY,
    dpadNavX,
    dpadNavY,
    stickX: lx,
    stickY: ly,
    rightX: rx,
    rightY: ry,
  };

  const anyPadAction =
    uiPad.aPressed ||
    uiPad.bPressed ||
    uiPad.xPressed ||
    uiPad.yPressed ||
    uiPad.lbPressed ||
    uiPad.rbPressed ||
    uiPad.backPressed ||
    uiPad.startPressed ||
    uiPad.navX !== 0 ||
    uiPad.navY !== 0;

  if (anyPadAction || dodgePressed || saberPressed || shieldPressed || healPressed || focusPressed) {
    effects.unlockAudio();
  }

  const ctxInfo = getActiveGamepadUiContext();
  updateGamepadNavHint(ctxInfo);

  // 戦闘中の通常プレイ
  if (ctxInfo.kind === 'combat') {
    if (padState.focusedEl) clearGamepadFocus();
    if (startPressed) {
      togglePauseMenu(true);
      return EMPTY_PAD_INPUT;
    }
    if (focusPressed) {
      toggleFocusMode();
    }
    return {
      moveX,
      moveY,
      dodgePressed,
      saberPressed,
      saberHeld: saberNow,
      shieldPressed,
      shieldHeld: shieldNow,
      healPressed,
      subWeaponPressed,
      subWeaponHeld: btnRT,
    };
  }

  // ---- これ以降はすべてUI画面・モーダル・スキルツリー操作 ----
  if (anyPadAction || Math.hypot(lx, ly) > 0.25 || Math.hypot(rx, ry) > 0.25) {
    padState.uiActive = true;
  }

  // Back/Selectボタン：誘導ポップアップが開いていれば即座に閉じる
  if (uiPad.backPressed) {
    if (dismissOnboardingGuideBubbleByGamepad()) return EMPTY_PAD_INPUT;
  }

  // クレジット画面
  if (ctxInfo.kind === 'credits') {
    if (uiPad.aPressed) ui.btnCreditsSpeed?.click();
    else if (uiPad.bPressed || uiPad.startPressed) triggerGamepadBackAction(ctxInfo);
    return EMPTY_PAD_INPUT;
  }

  // 節目ログ演出画面
  if (ctxInfo.kind === 'cinematic') {
    if (uiPad.aPressed) ui.btnCinematicContinue?.click();
    else if (uiPad.bPressed || uiPad.startPressed) ui.btnCinematicSkip?.click();
    return EMPTY_PAD_INPUT;
  }

  // 操作ガイド／チュートリアルモーダル
  if (ctxInfo.kind === 'controls' || ctxInfo.kind === 'tutorial') {
    scrollGamepadContainer(ctxInfo.container, uiPad.rightY, dt);
    if (uiPad.aPressed || uiPad.bPressed || uiPad.startPressed) {
      triggerGamepadBackAction(ctxInfo);
    }
    return EMPTY_PAD_INPUT;
  }

  // スキルツリー画面（キャンバスモード）
  if (ctxInfo.kind === 'skilltree_canvas') {
    if (padState.focusedEl) clearGamepadFocus();
    skillTreeUI.handleGamepadInput(uiPad, dt);
    return EMPTY_PAD_INPUT;
  }

  // スキルツリー画面（ツールバーモード）
  if (ctxInfo.kind === 'skilltree_toolbar') {
    if (skillTreeUI.handleGamepadInput(uiPad, dt)) {
      if (!skillTreeUI.gpToolbarMode && padState.focusedEl) clearGamepadFocus();
      return EMPTY_PAD_INPUT;
    }
  }

  // タイトル画面
  if (ctxInfo.kind === 'title') {
    const items = getTitleMenuItems();
    const count = Math.max(1, items.length);
    if (uiPad.navY !== 0) {
      titleSelection = (titleSelection + uiPad.navY + count) % count;
      updateTitleMenuHighlight();
      effects.playUiClick();
    }
    const curItem = items[titleSelection];
    if (uiPad.navX !== 0 && curItem && curItem.action === 'lang') {
      cycleTitleLanguage(uiPad.navX);
    }
    if (uiPad.aPressed) {
      triggerTitleAction(titleSelection);
    } else if (uiPad.startPressed) {
      triggerTitleAction('start');
    }
    return EMPTY_PAD_INPUT;
  }

  // リザルト画面
  if (ctxInfo.kind === 'result') {
    scrollGamepadContainer(ctxInfo.container, uiPad.rightY, dt);
    if (uiPad.navX !== 0) {
      resultSelection = resultSelection === 0 ? 1 : 0;
      updateResultButtonHighlight();
      effects.playUiClick();
    }
    if (uiPad.aPressed || uiPad.startPressed) {
      confirmResultSelection();
    } else if (uiPad.bPressed) {
      triggerGamepadBackAction(ctxInfo);
    }
    return EMPTY_PAD_INPUT;
  }

  // 汎用DOM空間ナビゲーション（基地画面・全モーダル・MODボード・オプション・ポーズ・ショップ・ガレージ・キー・パッチ等）
  const container = ctxInfo.container;
  if (!container) return EMPTY_PAD_INPUT;

  // Startボタン：基地画面ではポーズメニューを開く、ポーズ／オプション内では閉じる
  if (uiPad.startPressed) {
    if (ctxInfo.kind === 'base') {
      togglePauseMenu(true);
      return EMPTY_PAD_INPUT;
    }
    if (isPauseMenuOpen || isOptionsModalOpen) {
      triggerGamepadBackAction(ctxInfo);
      return EMPTY_PAD_INPUT;
    }
  }

  // Bボタン：誘導ポップアップ解除 or 戻る／閉じる
  if (uiPad.bPressed) {
    triggerGamepadBackAction(ctxInfo);
    return EMPTY_PAD_INPUT;
  }

  // コンテナ切り替え検知
  const containerKey = container.id || container.className || ctxInfo.kind;
  const containerChanged = containerKey !== padState.lastContainerId;
  if (containerChanged) {
    padState.lastContainerId = containerKey;
    padState.focusAnchor = null;
    if (padState.focusedEl && !container.contains(padState.focusedEl)) {
      clearGamepadFocus();
    }
  }

  // 右スティックでスクロール
  scrollGamepadContainer(container, uiPad.rightY, dt);

  // MOD画面専用ショートカット：X / RB で選択中MODを90°回転
  if (ctxInfo.kind === 'mod' && selectedModUid && (uiPad.xPressed || uiPad.rbPressed)) {
    rotateSelectedMod();
    return EMPTY_PAD_INPUT;
  }

  // タブ切り替え（LB / RB）
  if (ctxInfo.kind === 'modal' && (uiPad.lbPressed || uiPad.rbPressed)) {
    if (cycleModalTabsByGamepad(container, uiPad.rbPressed ? 1 : -1)) {
      return EMPTY_PAD_INPUT;
    }
  }

  // フォーカス候補リスト取得＆復元
  const candidates = getFocusableElementsIn(container);
  let curFocus = padState.uiActive ? restoreOrPickGamepadFocus(container, candidates) : null;

  // 基地のミッションカード専用ショートカット（X=キー挿入モーダル / Y=UBERキー切替）
  if (ctxInfo.kind === 'base' && curFocus && curFocus.id && curFocus.id.startsWith('btn-mission-')) {
    const mId = Number(curFocus.id.slice('btn-mission-'.length));
    if (uiPad.xPressed && Number.isFinite(mId) && mId >= 1 && mId <= 11) {
      const keyChip = curFocus.querySelector(`[data-open-mission-key="${mId}"]`);
      if (keyChip) {
        keyChip.click();
        return EMPTY_PAD_INPUT;
      }
    }
    if (uiPad.yPressed && Number.isFinite(mId) && mId >= 1 && mId <= 11) {
      const uberBtn = curFocus.querySelector(`[data-toggle-uber-key="${mId}"]`);
      if (uberBtn) {
        uberBtn.click();
        return EMPTY_PAD_INPUT;
      }
    }
  }

  // 方向入力による移動（スライダー・数値・セレクトは左右で値変更）
  if (uiPad.navX !== 0 || uiPad.navY !== 0) {
    if (!curFocus) {
      curFocus = restoreOrPickGamepadFocus(container, candidates);
    } else if (uiPad.navX !== 0 && adjustGamepadFocusedControl(curFocus, uiPad.navX)) {
      // 値調整で消費済み
    } else {
      const nextEl = findSpatialNeighbor(curFocus, candidates, uiPad.navX, uiPad.navY);
      if (nextEl) {
        setGamepadFocus(nextEl, { scroll: true });
        effects.playUiClick();
      }
    }
  }

  // Aボタン：フォーカス中要素を実行
  if (uiPad.aPressed) {
    if (!curFocus) {
      curFocus = restoreOrPickGamepadFocus(container, candidates);
    }
    if (curFocus) {
      activateGamepadElement(curFocus);
    }
  }

  return EMPTY_PAD_INPUT;
}

// ============================================================
// UIボタン＆入力イベント登録
// ============================================================
for (let mId = 1; mId <= TOTAL_MISSIONS; mId++) {
  const btn = ui[`btnMission${mId}`];
  if (btn) {
    btn.addEventListener('mouseenter', () => {
      if (!isMissionSelectable(mId)) return;
      baseSelection = mId;
      updateBaseMissionHighlight();
    });
    btn.addEventListener('click', () => {
      if (gameState === 'base') startMission(mId);
    });
  }
}

ui.baseNextActionBar?.addEventListener('click', () => {
  if (gameState !== 'base') return;
  effects.unlockAudio();
  if (typeof nextActionHandler === 'function') {
    nextActionHandler();
  }
});

if (ui.btnOpenSkillTree) {
  ui.btnOpenSkillTree.addEventListener('click', () => {
    if (gameState === 'base') {
      effects.unlockAudio();
      if (!progression.isSkillTreeUnlocked()) {
        effects.playUiError();
        skillTreeUI.showToast(
          tr('SKILL TREE は M1（殲滅）をクリアすると解放されます', 'Clear M1 (Annihilation) to unlock SKILL TREE'),
          'info'
        );
        return;
      }
      effects.playUiClick();
      openSkillTreeFromBase();
    }
  });
}

ui.btnOpenShop?.addEventListener('click', () => {
  if (gameState === 'base') {
    effects.unlockAudio();
    if (!progression.isShopUnlocked()) {
      effects.playUiError();
      skillTreeUI.showToast(
        tr('SHOP は M3（ミサイルマン破壊）をクリアすると解放されます', 'Clear M3 (Missile Man) to unlock SHOP'),
        'info'
      );
      return;
    }
    effects.playUiClick();
    openShopModal();
  }
});
ui.btnShopClose?.addEventListener('click', () => {
  endgame.clearShopNotifications();
  closeBaseModals();
  refreshBaseProgressionUI();
});
ui.shopModal?.addEventListener('click', (e) => {
  if (e.target === ui.shopModal) {
    endgame.clearShopNotifications();
    closeBaseModals();
    refreshBaseProgressionUI();
  }
});

ui.btnOpenGarage?.addEventListener('click', () => {
  if (gameState === 'base') {
    effects.unlockAudio();
    if (!progression.isGarageUnlocked(modManager.inventory.length)) {
      effects.playUiError();
      skillTreeUI.showToast(
        tr('GARAGE ＆ MOD は M2（センチネル）をクリアすると解放されます', 'Clear M2 (Sentinel) to unlock GARAGE & MOD'),
        'info'
      );
      return;
    }
    effects.playUiClick();
    openGarageModal();
  }
});
ui.btnGarageClose?.addEventListener('click', closeBaseModals);
ui.garageModal?.addEventListener('click', (e) => {
  if (e.target === ui.garageModal) closeBaseModals();
});

ui.btnModClose?.addEventListener('click', closeBaseModals);
ui.btnModBackGarage?.addEventListener('click', () => {
  effects.unlockAudio();
  openGarageModal();
});
ui.modModal?.addEventListener('click', (e) => {
  if (e.target === ui.modModal) closeBaseModals();
});
ui.btnModRotate?.addEventListener('click', rotateSelectedMod);
ui.btnModClearAll?.addEventListener('click', () => {
  const removed = modManager.unequipAllForWeapon(modTargetWeaponId);
  effects.unlockAudio();
  if (removed > 0) {
    effects.playUiCancel();
    renderModModal();
  } else {
    effects.playUiClick();
  }
});
ui.modBoardGrid?.addEventListener('mouseleave', () => {
  if (hoverBoardCell) {
    hoverBoardCell = null;
    renderModModal();
  }
});

ui.modFilterSearch?.addEventListener('input', () => {
  modFilterQuery = ui.modFilterSearch.value || '';
  renderModModal();
});
ui.modFilterCategory?.addEventListener('change', () => {
  modFilterCategory = ui.modFilterCategory.value || 'all';
  renderModModal();
});
ui.modSortSelect?.addEventListener('change', () => {
  modSortMode = ui.modSortSelect.value || 'newest';
  renderModModal();
});
ui.modSizeFilterPills?.querySelectorAll('[data-mod-size]').forEach((btn) => {
  btn.addEventListener('click', () => {
    modFilterSize = Number(btn.dataset.modSize) || 0;
    ui.modSizeFilterPills.querySelectorAll('[data-mod-size]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.modSize) === modFilterSize);
    });
    renderModModal();
  });
});

ui.btnModStripUnequipped?.addEventListener('click', () => {
  if (typeof modManager.stripModsFromUnequipped !== 'function') return;
  const eqUids = new Set(Object.values(endgame.equippedSlots || {}).filter(Boolean));
  const res = modManager.stripModsFromUnequipped(eqUids);
  effects.unlockAudio();
  if (res.removedMods > 0) {
    effects.playUiCancel();
    endgameUI?.showToast(
      tr('未装備の装備品 {0}個から MOD {1}個を回収しました', 'Recovered {1} MODs from {0} unequipped item(s)', [res.affectedWeapons, res.removedMods]),
      'success'
    );
    renderModModal();
    scheduleSyncStatsAndUI();
  } else {
    effects.playUiClick();
    endgameUI?.showToast(
      tr('未装備の装備品に装着中のMODはありません', 'No MODs installed on unequipped items'),
      'info'
    );
  }
});
ui.btnModToggleSell?.addEventListener('click', () => {
  modSellMode = !modSellMode;
  modSelectedSellUids.clear();
  selectedModUid = null;
  selectedModShape = null;
  renderModModal();
});
ui.btnModClearNew?.addEventListener('click', () => {
  modManager.clearAllNewBadges();
  renderModModal();
});
ui.btnModSellSelectFiltered?.addEventListener('click', () => {
  const list = Array.isArray(window.__lastFilteredMods) ? window.__lastFilteredMods : [];
  for (const m of list) {
    if (m.irregular) continue; // イレギュラーMODは一括全選択から除外して保護
    modSelectedSellUids.add(m.uid);
  }
  renderModModal();
});
ui.btnModSellClear?.addEventListener('click', () => {
  modSelectedSellUids.clear();
  renderModModal();
});
ui.btnModSellExec?.addEventListener('click', async () => {
  if (modSelectedSellUids.size === 0) return;
  const uids = Array.from(modSelectedSellUids);
  let estCount = 0;
  let estGold = 0;
  let estShards = 0;
  for (const uid of uids) {
    const m = modManager.getModByUid(uid);
    if (m && !m.equippedWeaponId) {
      estCount += 1;
      estGold += modManager.getModSellPrice(m);
      estShards += modManager.getModSellShards ? modManager.getModSellShards(m) : 0;
    }
  }
  if (estCount === 0) return;
  const estShardTxt =
    estShards > 0
      ? tr(' / +❖{0} データシャード', ' / +❖{0} Data Shards', [estShards.toLocaleString()])
      : '';
  const msg = tr(
    '選択中のMOD {0}個を売却しますか？（売却額: +${1}{2}）',
    'Sell {0} selected MOD(s)? (Value: +${1}{2})',
    [estCount, estGold.toLocaleString(), estShardTxt]
  );
  const ok = await showConfirmModal(msg, { danger: true });
  if (!ok) return;
  const res = modManager.sellMods(uids);
  if (res.soldCount > 0) {
    progression.addMoney(res.totalGold);
    modSelectedSellUids.clear();
    const shardTxt =
      res.totalShards > 0
        ? tr(' / +❖{0} データシャード', ' / +❖{0} Data Shards', [res.totalShards.toLocaleString()])
        : '';
    skillTreeUI.showToast(
      tr('MOD {0}個を売却（+${1}{2}）', 'Sold {0} MOD(s) (+${1}{2})', [res.soldCount, res.totalGold.toLocaleString(), shardTxt]),
      'success'
    );
    renderModModal();
    refreshBaseProgressionUI();
  }
});

// カカシ機体テストHUDボタン
ui.btnDummyToggleAttack?.addEventListener('click', () => {
  if (!isTrainingMode || !(boss instanceof TrainingDummy)) return;
  boss.attackEnabled = !boss.attackEnabled;
  ui.btnDummyToggleAttack.textContent = tr('カカシ攻撃: {0}', 'Dummy Atk: {0}', [boss.attackEnabled ? 'ON' : 'OFF']);
  ui.btnDummyToggleAttack.classList.toggle('danger', boss.attackEnabled);
});
ui.btnDummyReset?.addEventListener('click', () => {
  if (!isTrainingMode || !(boss instanceof TrainingDummy)) return;
  boss.resetMetrics();
});
ui.btnDummyExit?.addEventListener('click', () => {
  if (isTrainingMode) goToBase(true);
});

// Esc ポーズ／システムメニュー ＆ 図解操作ガイドイベント
ui.btnCombatMenu?.addEventListener('click', () => {
  effects.unlockAudio();
  togglePauseMenu(true);
});
ui.btnOpenControls?.addEventListener('click', () => {
  effects.unlockAudio();
  toggleControlsModal(true);
});
ui.btnPauseOpenControls?.addEventListener('click', () => {
  effects.unlockAudio();
  toggleControlsModal(true);
});
ui.btnControlsClose?.addEventListener('click', () => toggleControlsModal(false));
ui.btnPauseClose?.addEventListener('click', () => togglePauseMenu(false));
ui.btnPauseResume?.addEventListener('click', () => togglePauseMenu(false));
ui.btnPauseOpenOptions?.addEventListener('click', () => {
  effects.unlockAudio();
  effects.playUiClick();
  toggleOptionsModal(true);
});
ui.btnOptionsClose?.addEventListener('click', () => {
  effects.playUiCancel();
  toggleOptionsModal(false);
});
ui.optionsModal?.addEventListener('click', (e) => {
  if (e.target === ui.optionsModal) {
    effects.playUiCancel();
    toggleOptionsModal(false);
  }
});
ui.pauseMenuModal?.addEventListener('click', (e) => {
  if (e.target === ui.pauseMenuModal) togglePauseMenu(false);
});
ui.btnPauseDummyAttack?.addEventListener('click', () => {
  if (!isTrainingMode || !(boss instanceof TrainingDummy)) return;
  ui.btnDummyToggleAttack?.click();
  renderPauseMenuState();
});
ui.btnPauseRetry?.addEventListener('click', () => {
  togglePauseMenu(false);
  if (isTrainingMode && boss instanceof TrainingDummy) {
    boss.resetMetrics();
  } else if (gameState === 'playing') {
    startMission(currentMission);
  }
});
ui.btnPauseBase?.addEventListener('click', () => {
  const reopenGarage = isTrainingMode;
  togglePauseMenu(false);
  goToBase(reopenGarage);
});
ui.rangePauseMasterVol?.addEventListener('input', () => {
  const pct = Math.max(0, Math.min(100, Number(ui.rangePauseMasterVol.value) || 0));
  userSettings.masterVolume = pct / 100;
  if (ui.valPauseMasterVol) ui.valPauseMasterVol.textContent = `${pct}%`;
  effects.unlockAudio();
  saveUserSettings();
});
ui.btnPauseToggleSe?.addEventListener('click', () => {
  userSettings.sfxEnabled = !userSettings.sfxEnabled;
  saveUserSettings();
  if (userSettings.sfxEnabled) {
    effects.unlockAudio();
    effects.playUiClick();
  }
  renderPauseMenuState();
});
ui.rangePauseSfxVol?.addEventListener('input', () => {
  const pct = Math.max(0, Math.min(100, Number(ui.rangePauseSfxVol.value) || 0));
  userSettings.sfxVolume = pct / 100;
  if (ui.valPauseSfxVol) ui.valPauseSfxVol.textContent = `${pct}%`;
  effects.unlockAudio();
  saveUserSettings();
});
ui.rangePauseSfxVol?.addEventListener('change', () => {
  effects.unlockAudio();
  effects.playUiClick();
});
ui.btnPauseToggleBgm?.addEventListener('click', () => {
  userSettings.bgmEnabled = !userSettings.bgmEnabled;
  effects.unlockAudio();
  saveUserSettings();
  renderPauseMenuState();
});
ui.rangePauseBgmVol?.addEventListener('input', () => {
  const pct = Math.max(0, Math.min(100, Number(ui.rangePauseBgmVol.value) || 0));
  userSettings.bgmVolume = pct / 100;
  if (ui.valPauseBgmVol) ui.valPauseBgmVol.textContent = `${pct}%`;
  effects.unlockAudio();
  saveUserSettings();
});
ui.rangePauseAllyAlpha?.addEventListener('input', () => {
  const rawPct = Number(ui.rangePauseAllyAlpha.value);
  const pct = Math.max(0, Math.min(100, Number.isFinite(rawPct) ? rawPct : 100));
  userSettings.allyEffectAlpha = pct / 100;
  if (ui.valPauseAllyAlpha) ui.valPauseAllyAlpha.textContent = `${pct}%`;
  saveUserSettings();
});
ui.btnPauseToggleHcBullets?.addEventListener('click', () => {
  userSettings.highContrastBullets = !userSettings.highContrastBullets;
  effects.unlockAudio();
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseToggleDmgMode?.addEventListener('click', () => {
  const order = ['all', 'crit', 'off'];
  const idx = order.indexOf(userSettings.damageNumberMode || 'all');
  userSettings.damageNumberMode = order[(idx + 1) % order.length];
  effects.unlockAudio();
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseToggleReduceFlash?.addEventListener('click', () => {
  userSettings.reduceFlash = !userSettings.reduceFlash;
  effects.unlockAudio();
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseOpenKeybind?.addEventListener('click', () => {
  effects.unlockAudio();
  openKeybindModal();
});
ui.btnPauseToggleShake?.addEventListener('click', () => {
  if (NS.EFFECT_CONFIG) {
    NS.EFFECT_CONFIG.shakeEnabled = !NS.EFFECT_CONFIG.shakeEnabled;
  }
  effects.unlockAudio();
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseToggleCamera?.addEventListener('click', () => {
  const order = ['fixed', 'subtle', 'full'];
  const curIdx = order.indexOf(userSettings.cameraMode || 'fixed');
  userSettings.cameraMode = order[(curIdx + 1) % order.length];
  if (NS.EFFECT_CONFIG) NS.EFFECT_CONFIG.cameraMode = userSettings.cameraMode;
  if (userSettings.cameraMode === 'fixed') {
    tacticalState.camX = 0;
    tacticalState.camY = 0;
  }
  effects.unlockAudio();
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseToggleAutoProtectUnique?.addEventListener('click', () => {
  userSettings.autoProtectUnique = !(userSettings.autoProtectUnique !== false);
  effects.unlockAudio();
  effects.playUiClick();
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseToggleAutoSellMod?.addEventListener('click', () => {
  userSettings.autoSellDupModEnabled = !userSettings.autoSellDupModEnabled;
  effects.unlockAudio();
  saveUserSettings();
  renderPauseMenuState();
});
ui.inputPauseAutoSellModKeep?.addEventListener('change', () => {
  const v = Math.max(1, Math.min(99, Math.floor(Number(ui.inputPauseAutoSellModKeep.value) || 1)));
  userSettings.autoSellDupModKeep = v;
  ui.inputPauseAutoSellModKeep.value = String(v);
  saveUserSettings();
});
ui.btnPauseRunAutoSellMod?.addEventListener('click', () => {
  effects.unlockAudio();
  const limit = Math.max(1, Math.min(99, Math.floor(Number(ui.inputPauseAutoSellModKeep?.value) || userSettings.autoSellDupModKeep || 3)));
  userSettings.autoSellDupModKeep = limit;
  saveUserSettings();
  const res = modManager.pruneDuplicateMods(limit);
  if (res.soldCount > 0) {
    progression.addMoney(res.totalGold);
    const shardTxt =
      res.totalShards > 0
        ? tr(' / +❖{0} シャード', ' / +❖{0} Shards', [res.totalShards.toLocaleString()])
        : '';
    skillTreeUI.showToast(
      tr('同種・同形状MOD {0}個を自動売却（+${1}{2}）', 'Auto-sold {0} duplicate MOD(s) (+${1}{2})', [res.soldCount, res.totalGold.toLocaleString(), shardTxt]),
      'success'
    );
    syncStatsAndUI();
    if (isModModalOpen) renderModModal();
    if (endgameUI && endgameUI.isGarageOpen) endgameUI.renderGarageModal();
  } else {
    skillTreeUI.showToast(
      tr('保持数 {0}個を超える重複MODはありません', 'No duplicate MODs exceed the keep limit of {0}', [limit]),
      'info'
    );
  }
});
ui.btnPauseOpenTest?.addEventListener('click', () => {
  togglePauseMenu(false);
  skillTreeUI.toggleTestModal(true);
});

// エンドゲームUIコントローラー初期化
endgameUI = new EndgameUIController({
  endgame,
  progression,
  modManager,
  skillManager,
  effects,
  getSkillStats: () => activeSkillStats,
  showToast: (msg, type) => skillTreeUI.showToast(msg, type),
  buildModShapePreviewHtml,
  buildWeaponStatsHtml,
  openModModal,
  startTrainingMode,
  startMission,
  closeAllModals: closeBaseModals,
  onDataChanged: () => {
    scheduleSyncStatsAndUI();
    if (isModModalOpen) renderModModal();
    if (endgameUI && endgameUI.isAllEquipModalOpen) endgameUI.renderAllEquipModal();
  },
  onGarageRendered: () => {
    scheduleRefreshOnboardingGuideBubble();
  },
});

document.getElementById('ogb-close')?.addEventListener('click', (ev) => {
  ev.stopPropagation();
  if (_onboardingGuideActiveKey) {
    effects.unlockAudio();
    effects.playUiCancel();
    endgame.setOnboardingGuide(_onboardingGuideActiveKey, false);
    refreshBaseProgressionUI();
  } else {
    hideOnboardingGuideBubble();
  }
});

document.querySelector('.base-left-col')?.addEventListener('scroll', () => {
  if (_onboardingGuideTargetEl) scheduleRefreshOnboardingGuideBubble();
}, { passive: true });
ui.garageModal?.addEventListener('scroll', () => {
  if (_onboardingGuideTargetEl) scheduleRefreshOnboardingGuideBubble();
}, { passive: true });
ui.modInventoryList?.addEventListener('scroll', () => {
  if (isModModalOpen && endgame.hasOnboardingGuide('mod')) scheduleRefreshOnboardingGuideBubble();
}, { passive: true });
document.getElementById('key-modal-list')?.addEventListener('scroll', () => {
  if (endgameUI?.isKeyModalOpen && endgame.hasOnboardingGuide('missionKey')) scheduleRefreshOnboardingGuideBubble();
}, { passive: true });
window.addEventListener('resize', () => {
  if (
    _onboardingGuideTargetEl ||
    (isModModalOpen && endgame.hasOnboardingGuide('mod')) ||
    (isShopOpen && (endgame.hasOnboardingGuide('shopEnhance') || endgame.hasOnboardingGuide('shopIrregular'))) ||
    (endgameUI?.isKeyModalOpen && endgame.hasOnboardingGuide('missionKey'))
  ) {
    scheduleRefreshOnboardingGuideBubble();
  }
});

ui.btnRetry.addEventListener('mouseenter', () => {
  resultSelection = 0;
  updateResultButtonHighlight();
});
ui.btnReturnBase.addEventListener('mouseenter', () => {
  resultSelection = 1;
  updateResultButtonHighlight();
});

const triggerResultAction = (selection) => {
  if (!ui.overlay || ui.overlay.classList.contains('hidden')) return;
  resultSelection = selection;
  confirmResultSelection(true);
};

ui.btnRetry.addEventListener('click', (e) => {
  e.stopPropagation();
  triggerResultAction(0);
});

ui.btnReturnBase.addEventListener('click', (e) => {
  e.stopPropagation();
  triggerResultAction(1);
});

ui.overlay?.addEventListener('click', (e) => {
  const target = e.target && e.target.closest ? e.target.closest('#btn-retry, #btn-return-base') : null;
  if (!target) return;
  triggerResultAction(target.id === 'btn-retry' ? 0 : 1);
});

// ゲーム全体（タイトル・基地・ガレージ・モーダル含む）でブラウザの右クリックメニューを抑止
// ※ MODグリッドの右クリック回転／解除などの個別ハンドラはバブリング前に通常通り動作する
window.addEventListener('contextmenu', (e) => {
  const el = e.target;
  if (
    el &&
    (el.tagName === 'TEXTAREA' ||
      (el.tagName === 'INPUT' && /^(text|search|number)$/i.test(el.type || '')) ||
      el.isContentEditable)
  ) {
    return;
  }
  e.preventDefault();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
if (arenaWrap) {
  arenaWrap.addEventListener('contextmenu', (e) => e.preventDefault());
}

window.addEventListener('mousemove', (e) => {
  const pos = clientToArena(e.clientX, e.clientY);
  if (Math.hypot(pos.x - inputState.mouseX, pos.y - inputState.mouseY) > 2) {
    inputState.useStickAim = false;
  }
  inputState.mouseX = pos.x;
  inputState.mouseY = pos.y;
});

window.addEventListener('pointerdown', () => {
  effects.unlockAudio();
}, { capture: true, passive: true });

window.addEventListener('mousedown', (e) => {
  effects.unlockAudio();
  if (gameState !== 'playing' || skillTreeUI.isOpen || skillTreeUI.isTestModalOpen) return;

  const pos = clientToArena(e.clientX, e.clientY);
  inputState.useStickAim = false;
  inputState.mouseX = pos.x;
  inputState.mouseY = pos.y;

  if (e.button === 0) {
    inputState.saberPressed = true;
    inputState.saberHeld = true;
  } else if (e.button === 2) {
    if (!inputState.shieldHeld) {
      inputState.shieldPressed = true;
    }
    inputState.shieldHeld = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    inputState.saberHeld = false;
  } else if (e.button === 2) {
    inputState.shieldHeld = false;
  }
});

window.addEventListener('keydown', (e) => {
  effects.unlockAudio();

  // ゲーム内確認／入力ダイアログが開いている時
  if (isAppDialogOpen()) {
    if (e.code === 'Escape') {
      e.preventDefault();
      effects.playUiCancel();
      closeAppDialog(appDialogState?.mode === 'prompt' ? null : false);
    } else if (e.code === 'Enter' && !e.repeat) {
      if (appDialogState.mode === 'confirm' || e.ctrlKey || appDialogState.readOnly) {
        e.preventDefault();
        ui.btnAppDialogOk?.click();
      }
    }
    return;
  }

  // 検索欄などのテキスト入力中はグローバルショートカットを抑止
  const activeTag = document.activeElement?.tagName;
  if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
    if (e.code === 'Escape') {
      document.activeElement.blur();
    }
    return;
  }

  // Shift + D でどこからでもテストモード開閉
  if (e.shiftKey && e.code === 'KeyD' && !e.repeat) {
    e.preventDefault();
    keys.clear();
    inputState.shieldHeld = false;
    inputState.subWeaponHeld = false;
    skillTreeUI.toggleTestModal();
    return;
  }

  // テストモードモーダルが開いている時
  if (skillTreeUI.isTestModalOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      skillTreeUI.toggleTestModal(false);
    }
    return;
  }

  // スタッフロールが開いている時
  if (isCreditsOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeCreditsModal();
    } else if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      toggleCreditsSpeed();
    }
    return;
  }

  // 節目ログ演出モーダルが開いている時
  if (isCinematicLogOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeCinematicLog();
    } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      advanceOrCloseCinematicLog();
    }
    return;
  }

  // キーコンフィグモーダルが開いている時
  if (isKeybindModalOpen) {
    e.preventDefault();
    if (keybindListeningAction && keybindActiveTab === 'keyboard') {
      if (e.code === 'Escape') {
        keybindListeningAction = null;
        effects.playUiCancel();
        renderKeybindModal();
      } else if (e.code === 'Backspace' && (keybindListeningAction === 'attackKey' || keybindListeningAction === 'guardKey' || keybindListeningAction === 'subWeaponAlt')) {
        userSettings.keybinds[keybindListeningAction] = '';
        keybindListeningAction = null;
        saveUserSettings();
        effects.playUiEquip();
        renderKeybindModal();
      } else {
        const conflictItem = KEYBIND_KB_ITEMS.find(
          (it) => it.key !== keybindListeningAction && userSettings.keybinds[it.key] === e.code
        );
        userSettings.keybinds[keybindListeningAction] = e.code;
        keybindListeningAction = null;
        saveUserSettings();
        effects.playUiEquip();
        renderKeybindModal();
        if (conflictItem) {
          skillTreeUI?.showToast(
            tr(
              '注意: {0} は「{1}」と同じキーに割り当てられています',
              'Warning: {0} is also assigned to "{1}"',
              [formatKeyCodeLabel(e.code), tr(conflictItem.label, conflictItem.labelEn)]
            ),
            'info'
          );
        }
      }
      return;
    }
    if (e.code === 'Escape') {
      closeKeybindModal();
    }
    return;
  }

  // 戦績レコード・コレクションモーダルが開いている時
  if (isRecordsModalOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeBaseModals();
      effects.playUiCancel();
    }
    return;
  }

  // 図解操作ガイドが開いている時
  if (isControlsModalOpen) {
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      toggleControlsModal(false);
    }
    return;
  }

  // オプション設定モーダルが開いている時（Esc でポーズメニューへ戻る）
  if (isOptionsModalOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      effects.playUiCancel();
      toggleOptionsModal(false);
    }
    return;
  }

  // Esc ポーズ／システムメニューが開いている時
  if (isPauseMenuOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      togglePauseMenu(false);
    }
    return;
  }

  // 解説チュートリアルモーダルが開いている時（Esc / Enter / Space で閉じる）
  if (endgameUI?.isKeyTutorialOpen || endgameUI?.isPatchTutorialOpen) {
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      endgameUI.closeTutorialModal();
      scheduleRefreshOnboardingGuideBubble();
      effects.playUiCancel();
    }
    return;
  }

  // ショップ・ガレージ・MOD・エンドゲームモーダルが開いている時
  if (isShopOpen || isGarageOpen || isModModalOpen || endgameUI?.hasAnyOpenModal()) {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (isModModalOpen) {
        openGarageModal();
      } else if (endgameUI?.isAllEquipModalOpen) {
        endgameUI.closeAllEquipModal();
      } else {
        if (isShopOpen) endgame.clearShopNotifications();
        closeBaseModals();
        refreshBaseProgressionUI();
      }
    } else if (isModModalOpen && e.code === 'KeyR' && !e.repeat) {
      e.preventDefault();
      rotateSelectedMod();
    }
    return;
  }

  // スキルツリー画面が開いている時
  if (skillTreeUI.isOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (skillTreeUI.isStargazerModalOpen) {
        skillTreeUI.closeStargazerModal();
      } else {
        skillTreeUI.closeSkillTree();
      }
    }
    return;
  }

  // 戦闘中（通常ミッション／カカシテスト）または基地画面で Esc → メニュー表示
  if (e.code === 'Escape' && !e.repeat && (gameState === 'playing' || gameState === 'base')) {
    e.preventDefault();
    togglePauseMenu(true);
    return;
  }

  if (gameState === 'title') {
    const items = getTitleMenuItems();
    const count = Math.max(1, items.length);
    const curItem = items[titleSelection];
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      titleSelection = (titleSelection - 1 + count) % count;
      updateTitleMenuHighlight();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Tab') {
      e.preventDefault();
      titleSelection = (titleSelection + 1) % count;
      updateTitleMenuHighlight();
    } else if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && curItem?.action === 'lang') {
      e.preventDefault();
      cycleTitleLanguage(-1);
    } else if ((e.code === 'ArrowRight' || e.code === 'KeyD') && curItem?.action === 'lang') {
      e.preventDefault();
      cycleTitleLanguage(1);
    } else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) {
      e.preventDefault();
      triggerTitleAction(titleSelection);
    }
    return;
  }

  if (gameState === 'base') {
    const maxUnlocked = endgame.isEndlessUnlocked(progression) ? TOTAL_MISSIONS : progression.getHighestUnlockedMission();
    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      baseSelection = ((baseSelection - 2 + maxUnlocked) % maxUnlocked) + 1;
      updateBaseMissionHighlight();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'Tab') {
      e.preventDefault();
      baseSelection = (baseSelection % maxUnlocked) + 1;
      updateBaseMissionHighlight();
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      startMission(baseSelection);
    }
    return;
  }

  if (gameState === 'victory' || gameState === 'defeat') {
    if (
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'KeyA' ||
      e.code === 'KeyD' ||
      e.code === 'Tab'
    ) {
      e.preventDefault();
      resultSelection = resultSelection === 0 ? 1 : 0;
      updateResultButtonHighlight();
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      confirmResultSelection();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      resultSelection = 1;
      confirmResultSelection();
    }
    return;
  }

  const kb = userSettings.keybinds || DEFAULT_KEYBINDS;
  if (e.code === kb.dodge) {
    e.preventDefault();
    if (!e.repeat) {
      inputState.dodgePressed = true;
    }
  }

  if (e.code === kb.focus && !e.repeat) {
    toggleFocusMode();
  }

  if (e.code === kb.heal && !e.repeat) {
    inputState.healPressed = true;
  }

  if ((e.code === kb.subWeapon || (kb.subWeaponAlt && e.code === kb.subWeaponAlt)) && !e.repeat) {
    inputState.subWeaponPressed = true;
  }

  if (kb.attackKey && e.code === kb.attackKey && !e.repeat) {
    inputState.saberPressed = true;
  }

  if (kb.guardKey && e.code === kb.guardKey && !e.repeat) {
    inputState.shieldPressed = true;
  }

  keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => {
  keys.clear();
  inputState.shieldHeld = false;
  inputState.shieldPressed = false;
  inputState.saberPressed = false;
  inputState.saberHeld = false;
  inputState.dodgePressed = false;
  inputState.healPressed = false;
});

// フルスクリーン解除時の戦闘自動ポーズ（直接フルスクリーン & itch.io 親iframeフルスクリーン両対応）
let wasDirectFullscreen = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
const isViewportFullscreenLike = () => {
  const sw = window.screen ? window.screen.width : 0;
  const sh = window.screen ? window.screen.height : 0;
  if (sw < 320 || sh < 240) return false;
  return window.innerWidth >= sw * 0.96 && window.innerHeight >= sh * 0.96;
};
let wasViewportFullscreen = isViewportFullscreenLike();

function autoPauseCombatOnFullscreenExit() {
  if (performance.now() - lastPauseClosedAt < 250) return;
  if (
    gameState !== 'playing' ||
    isPauseMenuOpen ||
    skillTreeUI.isOpen ||
    skillTreeUI.isTestModalOpen ||
    isControlsModalOpen ||
    isRecordsModalOpen ||
    isKeybindModalOpen ||
    isCinematicLogOpen ||
    isCreditsOpen ||
    isShopOpen ||
    isGarageOpen ||
    isModModalOpen ||
    endgameUI?.hasAnyOpenModal()
  ) {
    return;
  }
  togglePauseMenu(true);
}

const handleDirectFullscreenChange = () => {
  const nowFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  if (wasDirectFullscreen && !nowFs) {
    autoPauseCombatOnFullscreenExit();
  }
  wasDirectFullscreen = nowFs;
  wasViewportFullscreen = isViewportFullscreenLike();
};
document.addEventListener('fullscreenchange', handleDirectFullscreenChange);
document.addEventListener('webkitfullscreenchange', handleDirectFullscreenChange);

window.addEventListener('resize', () => {
  const nowViewportFs = isViewportFullscreenLike();
  if (wasViewportFullscreen && !nowViewportFs) {
    autoPauseCombatOnFullscreenExit();
  }
  wasViewportFullscreen = nowViewportFs;
});

// ============================================================
// 戦闘ロジック更新
// ============================================================
function triggerHitstop(duration) {
  hitstopTimer = Math.max(hitstopTimer, duration);
}

function triggerParrySlow(duration = 0.24, minScale = 0.12) {
  const dur = Math.max(0.06, Number(duration) || 0.24);
  const scale = Math.max(0.08, Math.min(0.75, Number(minScale) || 0.12));
  if (dur > tacticalState.parrySlowTimer) {
    tacticalState.parrySlowTimer = dur;
    tacticalState.parrySlowMax = dur;
    tacticalState.parrySlowMinScale = scale;
  } else {
    tacticalState.parrySlowMinScale = Math.min(tacticalState.parrySlowMinScale, scale);
  }
}

// ボス攻撃被弾時：攻撃の強さに応じたヒットストップを自動適用
NS.onPlayerBossHit = (info) => {
  if (info && info.duration > 0) {
    triggerHitstop(info.duration);
  }
};

function tickEntityBodyBump(entity, dt, isBoss) {
  if (!entity) return;
  if (entity._bodyBumpCooldown > 0) {
    entity._bodyBumpCooldown = Math.max(0, entity._bodyBumpCooldown - dt);
  }
  if (!isBoss && (entity._bumpVx || entity._bumpVy)) {
    entity.x += (entity._bumpVx || 0) * dt;
    entity.y += (entity._bumpVy || 0) * dt;
    const damp = Math.exp(-10 * dt);
    entity._bumpVx = (entity._bumpVx || 0) * damp;
    entity._bumpVy = (entity._bumpVy || 0) * damp;
    if (Math.hypot(entity._bumpVx, entity._bumpVy) < 8) {
      entity._bumpVx = 0;
      entity._bumpVy = 0;
    }
    const pad = (entity.radius || 18) + 14;
    entity.x = Math.max(pad, Math.min(GAME_CONFIG.arenaWidth - pad, entity.x));
    entity.y = Math.max(pad, Math.min(GAME_CONFIG.arenaHeight - pad, entity.y));
  }
}

function resolveBodySeparationWith(entity, isBoss) {
  if (!entity || breakAssaultState) return;
  const dx = player.x - entity.x;
  const dy = player.y - entity.y;
  const dist = Math.hypot(dx, dy);
  const minDist = player.radius + entity.radius + 4;
  if (dist < minDist) {
    const nx = dist > 0.001 ? dx / dist : 1;
    const ny = dist > 0.001 ? dy / dist : 0;
    const overlap = minDist - dist;
    // 雑魚とは自機優勢で弾き、ボス・大型目標とは相手優勢で自機が弾かれる（接触ダメージなし）
    const playerShare = isBoss ? 0.92 : 0.15;
    player.x += nx * overlap * playerShare;
    player.y += ny * overlap * playerShare;
    entity.x -= nx * overlap * (1 - playerShare);
    entity.y -= ny * overlap * (1 - playerShare);

    const pPad = player.radius + 14;
    player.x = Math.max(pPad, Math.min(GAME_CONFIG.arenaWidth - pPad, player.x));
    player.y = Math.max(pPad, Math.min(GAME_CONFIG.arenaHeight - pPad, player.y));
    if (!isBoss) {
      const ePad = (entity.radius || 18) + 14;
      entity.x = Math.max(ePad, Math.min(GAME_CONFIG.arenaWidth - ePad, entity.x));
      entity.y = Math.max(ePad, Math.min(GAME_CONFIG.arenaHeight - ePad, entity.y));
    }

    if (!(entity._bodyBumpCooldown > 0)) {
      const cx = entity.x + nx * entity.radius;
      const cy = entity.y + ny * entity.radius;
      const hitAngle = Math.atan2(ny, nx);
      if (isBoss) {
        player.applyKnockback(nx * 540, ny * 540);
        effects.playBodyCollision(cx, cy, hitAngle, true);
      } else {
        const mobPush = player.dodgeTimer > 0 ? 680 : 540;
        entity._bumpVx = -nx * mobPush;
        entity._bumpVy = -ny * mobPush;
        player.applyKnockback(nx * 95, ny * 95);
        effects.playBodyCollision(cx, cy, hitAngle + Math.PI, false);
      }
      entity._bodyBumpCooldown = 0.24;
    }
  }
}

function triggerBarrierParryRewards(barrier, type = 'bullet') {
  if (!player || player.hp <= 0) return;
  player.parryFlashTimer = 0.18;
  if (!player.bloodMagic) {
    const baseGain =
      type === 'melee'
        ? PLAYER_CONFIG.parryMeleeEnergyGain
        : PLAYER_CONFIG.parryBulletEnergyGain;
    const pctGain =
      player.parryEnergyRestorePct > 0
        ? player.maxEnergy * (player.parryEnergyRestorePct / 100)
        : 0;
    player.restoreEnergy(baseGain + pctGain);
  }
  if (player.healOnParry > 0 && player.hp < player.maxHp) {
    player.hp = Math.min(player.maxHp, player.hp + player.healOnParry * player.getEffectiveLifeRecoveryMult());
  }
  if (player.skillStats && player.skillStats.masterChargeEnabled) {
    player._gainCharge('master', effects, false);
  }
  if (player.skillStats && player.skillStats.ammoOnParryPct > 0) {
    player.generateSubAmmoByRatio(player.skillStats.ammoOnParryPct, effects, 'PARRY');
  }
  if (player.parryExplosion) {
    triggerPostureExplosion(barrier.x, barrier.y, 195, 30, '#ffe066', 'PARRY BLAST');
  }
}

function normalizeBarrierAngleDiff(diff) {
  let d = diff;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function pointHitsArcBarrier(pb, px, py, objRadius = 0) {
  const dx = px - pb.x;
  const dy = py - pb.y;
  const dist = Math.hypot(dx, dy);
  const thick = pb.thickness || 13;
  if (Math.abs(dist - pb.radius) > thick + objRadius) return false;
  const ang = Math.atan2(dy, dx);
  const halfArc = (pb.arcAngle || Math.PI * 0.5) * 0.5;
  const angPad = Math.atan2(objRadius + 4, Math.max(12, pb.radius));
  return Math.abs(normalizeBarrierAngleDiff(ang - pb.angle)) <= halfArc + angPad;
}

function projectileHitsArcBarrier(pb, proj) {
  const r = proj.radius || 6;
  if (pointHitsArcBarrier(pb, proj.x, proj.y, r)) return true;
  if (proj.prevX !== undefined && proj.prevY !== undefined) {
    const mx = (proj.prevX + proj.x) * 0.5;
    const my = (proj.prevY + proj.y) * 0.5;
    if (pointHitsArcBarrier(pb, mx, my, r)) return true;
    if (pointHitsArcBarrier(pb, proj.prevX, proj.prevY, r)) return true;
  }
  return false;
}

function meleeHitsArcBarrier(pb, melee) {
  const halfArc = (pb.arcAngle || Math.PI * 0.5) * 0.5;
  const thick = pb.thickness || 13;
  // 短い弧のバリア上の5点をサンプリングし、弧の面が近接攻撃範囲に触れたときだけパリィ成立
  for (let s = -2; s <= 2; s++) {
    const a = pb.angle + (s / 2) * halfArc;
    const bx = pb.x + Math.cos(a) * pb.radius;
    const by = pb.y + Math.sin(a) * pb.radius;
    if (sectorIntersectsCircle(melee.x, melee.y, melee.angle, melee.arcAngle, melee.range, bx, by, thick)) {
      return { hit: true, contactX: bx, contactY: by };
    }
  }
  return { hit: false, contactX: pb.x, contactY: pb.y };
}

function handleEnemyMeleeAgainstPlayer(attacker, melee) {
  // ユニーク翼「アエギスヴェール」：Uターン設置の短い弧パリィバリアが敵の近接攻撃をパリィ
  if (parryBarriers.length > 0) {
    for (const pb of parryBarriers) {
      if (pb.parriedMeleeIds.has(attacker)) continue;
      const mHit = meleeHitsArcBarrier(pb, melee);
      if (mHit.hit) {
        pb.parriedMeleeIds.add(attacker);
        const attackAngle = Math.atan2(attacker.y - mHit.contactY, attacker.x - mHit.contactX);
        const cx = mHit.contactX;
        const cy = mHit.contactY;
        triggerBarrierParryRewards(pb, 'melee');
        if (activeSkillStats && activeSkillStats.parryInflictsMagnet) {
          inflictMagnetAilment(attacker);
        }
        const parryRes = attacker.onMeleeParried(cx, cy, effects);
        effects.playParryMelee(cx, cy, attackAngle);
        effects.spawnFloatingText(cx, cy - 22, 'BARRIER PARRY', '#fde047', 1.0, 0.55);
        stats.meleeParries += 1;
        triggerParrySlow(0.24, 0.12);
        if (parryRes && parryRes.executed && stagePhase === 'mobs') {
          const idx = mobs.indexOf(attacker);
          if (idx >= 0) mobs.splice(idx, 1);
          onMobDefeated(attacker);
          triggerHitstop(GAME_CONFIG.hitstopBreak);
        } else if (parryRes && parryRes.broke) {
          stats.breaks += 1;
          triggerHitstop(GAME_CONFIG.hitstopBreak);
        }
        return;
      }
    }
  }

  if (
    !sectorIntersectsCircle(
      melee.x,
      melee.y,
      melee.angle,
      melee.arcAngle,
      melee.range,
      player.x,
      player.y,
      player.radius
    )
  ) {
    return;
  }

  const res = player.resolveIncomingAttack(
    attacker.x,
    attacker.y,
    melee.damage,
    'melee',
    effects,
    null,
    isBossEntity(attacker)
  );

  if (res.outcome === 'parry') {
    if (activeSkillStats && activeSkillStats.parryInflictsMagnet) {
      inflictMagnetAilment(attacker);
    }
    const parryRes = attacker.onMeleeParried(player.x, player.y, effects);
    effects.playParryMelee(res.contactX, res.contactY, res.attackAngle);
    stats.meleeParries += 1;
    // パリィ瞬間の一拍のキレ（濃いめの短時間スロー＋微ズームパンチ＋連続弾きコール）
    triggerParrySlow(0.24, 0.12);
    triggerZoomPunch(0.022, 0.22, res.contactX, res.contactY);
    tacticalState.parryStreak += 1;
    tacticalState.parryStreakTimer = 4.2;
    if (tacticalState.parryStreak >= 2) {
      pushCockpitCall(`HT-09 // DEFLECTION SYNC x${tacticalState.parryStreak}`, '#6ef7ff', 'info');
      if (stagePhase === 'boss_fight' && !isTrainingMode) {
        if (!triggerBossCombatRadio('parry', 1, 5.0)) {
          triggerHt09Subtitle('parryStreak', null, 1, 4.5);
        }
      }
    } else if (stagePhase === 'boss_fight' && !isTrainingMode && isBossEntity(attacker) && !(parryRes && parryRes.broke)) {
      triggerBossCombatRadio('parry', 1, 4.8);
    }
    if (parryRes && parryRes.executed && stagePhase === 'mobs') {
      const idx = mobs.indexOf(attacker);
      if (idx >= 0) mobs.splice(idx, 1);
      onMobDefeated(attacker);
      triggerHitstop(GAME_CONFIG.hitstopBreak);
    } else if (parryRes && parryRes.broke) {
      stats.breaks += 1;
      triggerHitstop(GAME_CONFIG.hitstopBreak);
    }
  } else if (res.outcome === 'guard') {
    attacker.markMeleeResolved();
    effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
  } else if (res.outcome === 'guard_break') {
    attacker.markMeleeResolved();
    triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
  } else if (res.outcome === 'hit') {
    attacker.markMeleeResolved();
    if (melee.onHitDebuff && typeof player.applyUberDebuff === 'function') {
      player.applyUberDebuff(melee.onHitDebuff.kind, melee.onHitDebuff, effects);
    }
    if (melee.onHitAilment && typeof player.addPlayerAilmentBuildup === 'function') {
      player.addPlayerAilmentBuildup(melee.onHitAilment.kind, melee.onHitAilment.amount || 45, effects);
    }
    effects.playHitPlayer(player.x, player.y, Math.atan2(player.y - attacker.y, player.x - attacker.x));
    if (!isBossEntity(attacker)) {
      triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
    }
  }
}

function onMobDefeated(mob) {
  if (mob && mob.isAnomalyElite) {
    onAnomalyEliteDefeated(mob);
    return;
  }
  stats.mobsDefeated += 1;
  player.onEnemyDefeated(effects);
  grantDefeatRewards(mob.rewardType || 'mob_shooter', mob.x, mob.y);

  if (isAnnihilationMission(currentMission)) {
    // M1: 殲滅ミッション（大群湧き強化に合わせて1体あたり進行量を抑え、ランク上昇時も一瞬で終わらないように調整）
    const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
    const annihDiv = activeRank > 0 ? 1 + activeRank * 0.55 + activeRank * activeRank * 0.045 : 1;
    stageProgress = Math.min(100, stageProgress + (mob.progressValue * 0.3) / annihDiv);
    if (stageProgress >= 100 && gameState === 'playing') {
      finishGame('victory');
    }
  } else if (isBossMission(currentMission)) {
    const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
    const vanguardDiv = activeRank > 0 ? 1 + activeRank * 0.14 : 1;
    stageProgress = Math.min(100, stageProgress + mob.progressValue / vanguardDiv);
    if (stageProgress >= 100 && stagePhase === 'mobs') {
      triggerBossSequence();
    }
  }
}

function onTargetDestroyed(target) {
  if (!target || target._destroyedHandled) return;
  target._destroyedHandled = true;
  targetsDestroyed += 1;
  player.onEnemyDefeated(effects);
  grantDefeatRewards('destructible_target', target.x, target.y);
  if (destructibleTarget === target) destructibleTarget = null;
  stageProgress = Math.min(100, (targetsDestroyed / TARGETS_GOAL) * 100);
  updateWaveHudTitle();
  if (targetsDestroyed >= TARGETS_GOAL) {
    finishGame('victory');
  } else {
    targetRespawnTimer = 2.0;
  }
}

function triggerPostureExplosion(x, y, radius, postureDmg, color, label) {
  effects.spawnRing(x, y, 16, radius, color, 4.5, 0.24);
  effects.spawnSparks(x, y, 12, {
    color,
    secondaryColor: '#ffffff',
    speedMin: 180,
    speedMax: 420,
    spread: Math.PI * 2,
    lifeMin: 0.12,
    lifeMax: 0.24,
    length: 12,
    width: 2.3,
  });
  effects.spawnFloatingText(x, y - 34, label, color, 0.95, 0.5);
  effects.audio.playMissileChainExplosion(1);

  const waveFx = createThrottledWaveEffects(2, 2);
  const targets = getTargetableEnemies();
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    const dx = t.x - x;
    const dy = t.y - y;
    const reach = radius + t.radius;
    if (dx * dx + dy * dy <= reach * reach) {
      if (typeof t.applyPostureDamage === 'function') {
        const res = t.applyPostureDamage(postureDmg, waveFx);
        if (res.broke) stats.breaks += 1;
        if (res.executed && t !== boss && t !== destructibleTarget) {
          const idx = mobs.indexOf(t);
          if (idx >= 0) mobs.splice(idx, 1);
          onMobDefeated(t);
        }
      }
    }
  }
}

const AILMENT_CONFIG = {
  baseChancePct: 5, // 外傷・帯磁・余波 すべてベース5%
  thresholdHpRatio: 0.2, // 発動閾値：最大ライフの20%
  traumaBaseDuration: 4.0,
  traumaBaseVulnPct: 50, // ライフへのダメージ +50%上昇（外傷効果でスケール）
  magnetBaseDuration: 4.0,
  magnetBasePostureVulnPct: 50, // 体幹ゲージへのダメージ +50%上昇（帯磁効果でスケール）
  aftershockHpRatio: 0.05, // 自身最大ライフの5%（余波ダメージ増加のみでスケール・敵DRの影響を受ける）
  aftershockBaseRadius: 110,
  aftershockCooldown: 1.0, // 余波発動後のクールダウン（1秒間は蓄積不可）
  corrosionDuration: 4.0, // 腐食の持続時間（ヒット時、腐食%分だけ敵ダメージ軽減率を除算）
};

function ensureAilments(entity) {
  if (!entity.ailments) {
    entity.ailments = {
      traumaBuildup: 0,
      traumaTimer: 0,
      traumaDuration: AILMENT_CONFIG.traumaBaseDuration,
      traumaVulnPct: 0,
      magnetBuildup: 0,
      magnetTimer: 0,
      magnetDuration: AILMENT_CONFIG.magnetBaseDuration,
      magnetPostureVulnPct: 0,
      aftershockBuildup: 0,
      aftershockCooldownTimer: 0,
      corrosionTimer: 0,
      corrosionPct: 0,
    };
  }
  return entity.ailments;
}

function triggerAftershockBurst(sourceTarget, s) {
  // 余波：自身とその周囲に、自身の最大ライフの5%（余波ダメージ増加のみでスケールする特殊ダメージ）
  const dmgMult = evalBucket(1.0, s?.aftershockDamage, 0.1);
  const specialDmg = (sourceTarget.maxHp || 100) * AILMENT_CONFIG.aftershockHpRatio * dmgMult;
  const radius =
    AILMENT_CONFIG.aftershockBaseRadius *
    evalBucket(1.0, s?.aftershockArea, 0.3) *
    player.getEffectiveAllAreaMult();

  const ex = sourceTarget.x;
  const ey = sourceTarget.y;
  effects.spawnRing(ex, ey, 14, radius, '#ff8c1a', 6, 0.3);
  effects.spawnRing(ex, ey, 8, radius * 0.72, '#ffe066', 3, 0.24);
  effects.spawnSparks(ex, ey, 18, {
    color: '#ff8c1a',
    secondaryColor: '#ffe066',
    speedMin: 160,
    speedMax: 420,
    spread: Math.PI * 2,
    lifeMin: 0.15,
    lifeMax: 0.3,
    length: 14,
    width: 2.6,
  });
  effects.spawnFloatingText(
    ex,
    ey - sourceTarget.radius - 30,
    tr('余波 {0}', 'Aftershock {0}', [Math.round(specialDmg)]),
    '#ffb347',
    1.2,
    0.75
  );
  effects.audio.playMissileChainExplosion(1);

  // 自身とその周囲に特殊ダメージ（余波ダメージ増加以外で一切スケールしない）
  const targets = getTargetableEnemies();
  for (let i = targets.length - 1; i >= 0; i--) {
    const st = targets[i];
    if (st === sourceTarget || Math.hypot(st.x - ex, st.y - ey) <= radius + st.radius) {
      if (isBossEntity(st)) {
        st.takeSpecialDamage(specialDmg, effects);
        trySpawnAllDamageHeatArea(st, specialDmg);
      } else if (st === destructibleTarget) {
        const res = destructibleTarget.takeSpecialDamage(specialDmg, effects);
        trySpawnAllDamageHeatArea(st, specialDmg);
        if (res.defeated) onTargetDestroyed(destructibleTarget);
      } else {
        const res = st.takeSpecialDamage(specialDmg, effects);
        trySpawnAllDamageHeatArea(st, specialDmg);
        if (res.defeated) {
          const idx = mobs.indexOf(st);
          if (idx >= 0) mobs.splice(idx, 1);
          onMobDefeated(st);
        }
      }
    }
  }
}

function spawnGroundHeatArea(x, y, radius, dps, duration = 2.0, extra = null) {
  if (!(dps > 0) || !(radius > 0) || !(duration > 0)) return;
  const meltdownVulnPct = (extra && extra.meltdownVulnPct) || 0;
  const heatDecayBonusSec = (extra && extra.heatDecayBonusSec) || 0;
  // 近接位置に既存エリアがある場合は高DPS優先＋時間更新で統合（負荷と過剰重なりを抑制）
  for (const ha of novaHeatAreas) {
    const dx = ha.x - x;
    const dy = ha.y - y;
    if (dx * dx + dy * dy <= 28 * 28 && Math.abs(ha.radius - radius) <= 40) {
      ha.dps = Math.max(ha.dps, dps);
      ha.radius = Math.max(ha.radius, radius);
      ha.life = Math.max(ha.life, duration);
      ha.maxLife = Math.max(ha.maxLife, duration);
      ha.meltdownVulnPct = Math.max(ha.meltdownVulnPct || 0, meltdownVulnPct);
      ha.heatDecayBonusSec = Math.max(ha.heatDecayBonusSec || 0, heatDecayBonusSec);
      return;
    }
  }
  const MAX_GROUND_HEAT_AREAS = 18;
  if (novaHeatAreas.length >= MAX_GROUND_HEAT_AREAS) {
    let worstIdx = 0;
    let worstScore = Infinity;
    for (let i = 0; i < novaHeatAreas.length; i++) {
      const sc = novaHeatAreas[i].dps * novaHeatAreas[i].life;
      if (sc < worstScore) {
        worstScore = sc;
        worstIdx = i;
      }
    }
    novaHeatAreas.splice(worstIdx, 1);
  }
  novaHeatAreas.push({ x, y, radius, dps, life: duration, maxLife: duration, meltdownVulnPct, heatDecayBonusSec });
}

/**
 * SM-47（排熱ノヴァ）と CL-61-04（黒体熱エリア化）共通の熱エリア生成処理
 * ・元の攻撃ダメージ（クリティカル適用後・ブレイク/状態異常/軽減前）× ratio を毎秒熱ダメージとする
 * ・すべてのダメージ／ブレイク／状態異常／軽減率は二重適用せず、クリティカルのみ2重に乗る設計
 * ・発生源武器の熱系MOD（サーマルコア・メルトダウン・インフェルノ）の熱ダメージ上昇・加速・熱エリア幅・融解・効果時間を適用
 */
function spawnDerivedHeatArea(x, y, radius, postCritPreMitDamage, dpsRatio, duration, modStats = null) {
  if (!(postCritPreMitDamage > 0) || !(dpsRatio > 0) || !(radius > 0) || !(duration > 0)) return;
  const m = modStats || null;
  const thermalMore = (m && m.thermalDamageMore) || 1;
  const heatSpeedMore = (m && m.heatSpeedMore) || 1;
  const widthMore = (m && m.heatWidthMore) || 1;
  const dps = postCritPreMitDamage * dpsRatio * thermalMore * heatSpeedMore;
  const effRadius = radius * widthMore;
  const extra = m
    ? {
        meltdownVulnPct: m.meltdownVulnPct || 0,
        heatDecayBonusSec: m.heatDecayBonusSec || 0,
      }
    : null;
  spawnGroundHeatArea(x, y, effRadius, dps, duration, extra);
}

function trySpawnAllDamageHeatArea(target, postCritPreMitDamage, modStats = null) {
  if (!activeSkillStats || !activeSkillStats.allDamageSpawnsHeatArea) return;
  if (!target || !(postCritPreMitDamage > 0)) return;
  const dur = activeSkillStats.allDamageHeatDuration || 2.0;
  const ratio = activeSkillStats.allDamageHeatDpsRatio || 0.8;
  const heatAreaMult = evalBucket(1, activeSkillStats?.heatArea, 0.3);
  const radius = Math.max(150, ((target.radius || 18) + 125) * player.getEffectiveAllAreaMult() * heatAreaMult);
  spawnDerivedHeatArea(target.x, target.y, radius, postCritPreMitDamage, ratio, dur, modStats);
}

function tryApplyAilmentsOnHit(target, hitDamage, damageTypes = [], modAilment = null, postCritPreMitDamage = null) {
  if (!target || !(hitDamage > 0) || !Array.isArray(damageTypes) || damageTypes.length === 0) return;
  // CL-61-04: 元の攻撃ダメージ（クリティカル適用後・ブレイク/状態異常/軽減前）の80%を毎秒熱ダメージとする熱エリアを2秒間発生
  trySpawnAllDamageHeatArea(target, postCritPreMitDamage !== null ? postCritPreMitDamage : hitDamage, modAilment);
  if ((target.hp !== undefined && target.hp <= 0) || target.alive === false) return;

  const s = activeSkillStats;
  const threshLess = Math.max(0.2, 1 - (s?.enemyAilmentThresholdLessPct || 0) / 100);
  const threshold = Math.max(1, (target.maxHp || 100) * AILMENT_CONFIG.thresholdHpRatio * threshLess);
  let builtAnyAilment = false;

  // SM-108: 攻撃がヒットする度、敵に亀裂を1スタック付与（個別3秒持続・最大20スタック・被体幹+2%/個）
  if (s && s.fissureOnHitEnabled) {
    if (!Array.isArray(target.fissureTimers)) target.fissureTimers = [];
    if (target.fissureTimers.length >= 20) {
      let minIdx = 0;
      for (let fi = 1; fi < target.fissureTimers.length; fi++) {
        if (target.fissureTimers[fi] < target.fissureTimers[minIdx]) minIdx = fi;
      }
      target.fissureTimers[minIdx] = 3.0;
    } else {
      target.fissureTimers.push(3.0);
    }
  }
  const bonusChancePct =
    typeof modAilment === 'number'
      ? modAilment
      : (modAilment && modAilment.ailmentChanceAddPct) || 0;
  const modChanceMore =
    modAilment && typeof modAilment === 'object' && modAilment.ailmentChanceMore
      ? modAilment.ailmentChanceMore
      : 1;
  const skillChanceMore = s && s.ailmentChanceMult ? evalBucket(1, s.ailmentChanceMult, 0.1) : 1;
  const chanceMore = modChanceMore * skillChanceMore;

  const modBuildupMore =
    modAilment && typeof modAilment === 'object' && modAilment.ailmentBuildupMore
      ? modAilment.ailmentBuildupMore
      : 1;
  const baseSkillBuildupMore = s && s.ailmentBuildupEff ? evalBucket(1, s.ailmentBuildupEff, 0.05) : 1;
  // CL-63-06: リペア効果時間中、蓄積効率+500%上昇（乗算）
  const repairBuildupMore =
    s && s.repairEffectBuildupMorePct > 0 && player.repairEffectTimer > 0
      ? 1 + s.repairEffectBuildupMorePct / 100
      : 1;
  const baseBuildupGain = hitDamage * modBuildupMore * baseSkillBuildupMore * repairBuildupMore;

  // 1. 外傷（物理ダメージ or CL-54-02 全ヒット蓄積 / CL-54-06 外傷中でも再蓄積し時間更新）
  if (damageTypes.includes('physical') || (s && s.allHitsBuildTrauma)) {
    const a = ensureAilments(target);
    if (a.traumaTimer <= 0 || (s && s.traumaBuildWhileActive)) {
      const chance =
        (AILMENT_CONFIG.baseChancePct + (s?.traumaChancePct || 0) + bonusChancePct) * chanceMore;
      if (chance > 0 && Math.random() * 100 < chance) {
        builtAnyAilment = true;
        const tEff = s && s.traumaBuildupEff ? evalBucket(1, s.traumaBuildupEff, 0.05) : 1;
        a.traumaBuildup += baseBuildupGain * tEff;
        if (a.traumaBuildup >= threshold) {
          const refreshed = a.traumaTimer > 0;
          a.traumaBuildup = 0;
          a.traumaDuration = evalBucket(AILMENT_CONFIG.traumaBaseDuration, s?.traumaDuration, 0.5);
          a.traumaTimer = a.traumaDuration;
          a.traumaVulnPct = AILMENT_CONFIG.traumaBaseVulnPct * evalBucket(1.0, s?.traumaEffect, 0.2);
          player.triggerAilmentDamageBuff(effects);
          effects.spawnRing(target.x, target.y, target.radius * 0.6, target.radius + 32, '#ff4d5a', 4, 0.28);
          effects.spawnFloatingText(
            target.x,
            target.y - target.radius - 26,
            refreshed ? tr('外傷延長', 'Trauma Refresh') : tr('外傷', 'Trauma'),
            '#ff6b6b',
            1.05,
            0.65
          );
        }
      }
    }
  }

  // 2. 帯磁（電磁ダメージ or CL-54-02 全ヒット蓄積 / CL-54-05 帯磁中でも再蓄積し時間更新）
  if (damageTypes.includes('em') || (s && s.allHitsBuildMagnet)) {
    const a = ensureAilments(target);
    if (a.magnetTimer <= 0 || (s && s.magnetBuildWhileActive)) {
      const chance =
        (AILMENT_CONFIG.baseChancePct + (s?.magnetChancePct || 0) + bonusChancePct) * chanceMore;
      if (chance > 0 && Math.random() * 100 < chance) {
        builtAnyAilment = true;
        const mEff = s && s.magnetBuildupEff ? evalBucket(1, s.magnetBuildupEff, 0.05) : 1;
        a.magnetBuildup += baseBuildupGain * mEff;
        if (a.magnetBuildup >= threshold) {
          const refreshed = a.magnetTimer > 0;
          a.magnetBuildup = 0;
          a.magnetDuration = evalBucket(AILMENT_CONFIG.magnetBaseDuration, s?.magnetDuration, 0.5);
          a.magnetTimer = a.magnetDuration;
          a.magnetPostureVulnPct =
            AILMENT_CONFIG.magnetBasePostureVulnPct * evalBucket(1.0, s?.magnetEffect, 0.2);
          player.triggerAilmentDamageBuff(effects);
          effects.spawnRing(target.x, target.y, target.radius * 0.6, target.radius + 32, '#38d9ff', 4, 0.28);
          effects.spawnFloatingText(
            target.x,
            target.y - target.radius - 34,
            refreshed ? tr('帯磁延長', 'Magnetized Refresh') : tr('帯磁', 'Magnetized'),
            '#5cf2ff',
            1.05,
            0.65
          );
        }
      }
    }
  }

  // 3. 余波（爆破ダメージ or CL-54-02 全ヒット蓄積 / 発動後1秒間はクールダウン中で蓄積不可）
  if (damageTypes.includes('explosive') || (s && s.allHitsBuildAftershock)) {
    const a = ensureAilments(target);
    if (!(a.aftershockCooldownTimer > 0)) {
      const chance =
        (AILMENT_CONFIG.baseChancePct + (s?.aftershockChancePct || 0) + bonusChancePct) * chanceMore;
      if (chance > 0 && Math.random() * 100 < chance) {
        builtAnyAilment = true;
        const aEff = s && s.aftershockBuildupEff ? evalBucket(1, s.aftershockBuildupEff, 0.05) : 1;
        a.aftershockBuildup += baseBuildupGain * aEff;
        if (a.aftershockBuildup >= threshold) {
          a.aftershockBuildup = 0;
          const cdRed = Math.max(0, Number(s?.aftershockCooldownRedSec) || 0);
          a.aftershockCooldownTimer = Math.max(0.1, AILMENT_CONFIG.aftershockCooldown - cdRed);
          player.triggerAilmentDamageBuff(effects);
          triggerAftershockBurst(target, s);
        }
      }
    }
  }

  // 4. 腐食（ヒット時、腐食%分だけ4秒間敵の正のダメージ軽減率を除算）
  if (s && s.corrosionPct > 0) {
    const a = ensureAilments(target);
    const wasActive = a.corrosionTimer > 0;
    const pct = Math.min(100, s.corrosionPct);
    a.corrosionTimer = AILMENT_CONFIG.corrosionDuration;
    a.corrosionPct = Math.max(wasActive ? (a.corrosionPct || 0) : 0, pct);
    if (!wasActive) {
      effects.spawnFloatingText(
        target.x,
        target.y - target.radius - 42,
        tr('腐食 -{0}%', 'Corrosion -{0}%', [Math.round(pct)]),
        '#86efac',
        0.98,
        0.55
      );
    }
  }

  // SM-141: 状態異常値を蓄積したヒットのダメージ15%上昇（追加分を即時適用）
  if (builtAnyAilment && s && s.ailmentBuildupHitDmgMorePct > 0 && target.hp > 0 && target.alive !== false) {
    const bonusDmg = hitDamage * (s.ailmentBuildupHitDmgMorePct / 100);
    if (bonusDmg > 0) {
      const isBoss = isBossEntity(target);
      if (target.kind === 'training_dummy' && typeof target.takeSpecialDamage === 'function') {
        target.takeSpecialDamage(bonusDmg, null);
      } else {
        target.hp = Math.max(0, target.hp - bonusDmg);
        if (target.hp <= 0 && !isBoss) {
          target.alive = false;
          if (target === destructibleTarget) onTargetDestroyed(destructibleTarget);
          else {
            const idx = mobs.indexOf(target);
            if (idx >= 0) mobs.splice(idx, 1);
            onMobDefeated(target);
          }
        }
      }
    }
  }
}

/**
 * CL-45-06 / CL-58-06: パリィ時、敵の現在体幹ゲージのX%に等しい値を体幹ダメージとして与える（弾・ミサイルパリィ用）
 */
function applyParryRatioPostureDamage(target) {
  if (!activeSkillStats || !(activeSkillStats.parryPostureRatioDmgPct > 0)) return;
  if (!target || target === destructibleTarget || !isTargetAlive(target)) return;
  if (target.isBroken || target.state === 'stunned' || !(target.posture > 0)) return;
  if (typeof target.applyPostureDamage !== 'function') return;
  const ratioPosture = target.posture * (activeSkillStats.parryPostureRatioDmgPct / 100);
  if (!(ratioPosture > 0)) return;
  const r = target.applyPostureDamage(ratioPosture, effects, true);
  if (r && r.broke) stats.breaks += 1;
  if (r && r.executed && target !== boss && target !== destructibleTarget) {
    const idx = mobs.indexOf(target);
    if (idx >= 0) mobs.splice(idx, 1);
    onMobDefeated(target);
  }
}

/**
 * CL-58-06: パリィ時、敵を直接帯磁状態にする
 */
function inflictMagnetAilment(target) {
  if (!target || target === destructibleTarget || !isTargetAlive(target)) return;
  const s = activeSkillStats;
  const a = ensureAilments(target);
  const refreshed = a.magnetTimer > 0;
  a.magnetBuildup = 0;
  a.magnetDuration = evalBucket(AILMENT_CONFIG.magnetBaseDuration, s?.magnetDuration, 0.5);
  a.magnetTimer = a.magnetDuration;
  a.magnetPostureVulnPct =
    AILMENT_CONFIG.magnetBasePostureVulnPct * evalBucket(1.0, s?.magnetEffect, 0.2);
  player.triggerAilmentDamageBuff(effects);
  effects.spawnRing(target.x, target.y, target.radius * 0.6, target.radius + 32, '#38d9ff', 4, 0.28);
  effects.spawnFloatingText(
    target.x,
    target.y - target.radius - 34,
    tr('帯磁', 'Magnetized'),
    '#5cf2ff',
    1.05,
    0.65
  );
}

/**
 * MOD「スプリット」：着弾時、最大3体（重複装備で加算）の近くの敵に向けて1/4威力の小弾を発射
 */
function triggerModSplit(sourceTarget, hitDamage, damageTypes, modStats) {
  if (!sourceTarget || !modStats || !(modStats.splitCount > 0) || !(hitDamage > 0)) return;
  const maxTargets = modStats.splitCount;
  const childDmg = hitDamage * (modStats.splitRatio || 0.25);
  const nearby = getTargetableEnemies()
    .filter((t) => t !== sourceTarget && (t.hp === undefined || t.hp > 0))
    .map((t) => ({ t, d: Math.hypot(t.x - sourceTarget.x, t.y - sourceTarget.y) }))
    .filter((item) => item.d <= 360)
    .sort((a, b) => a.d - b.d)
    .slice(0, maxTargets);

  if (nearby.length === 0) return;
  for (const item of nearby) {
    const a = Math.atan2(item.t.y - sourceTarget.y, item.t.x - sourceTarget.x);
    playerProjectiles.push(
      new PlayerGunBullet(sourceTarget.x, sourceTarget.y, a, childDmg, {
        speed: 820,
        maxAge: 0.65,
        isSplitChild: true,
        ignoreEntity: sourceTarget,
        damageTypes: damageTypes && damageTypes.length > 0 ? damageTypes : ['physical'],
        postureDamage: 0,
        ailmentBonusPct: modStats.ailmentChanceAddPct || 0,
        modStats,
      })
    );
  }
}

function ensureHeatBurn(entity) {
  if (!entity.heatBurn) {
    entity.heatBurn = {
      dps: 0,
      effectiveDps: 0,
      decayRate: 6.0,
      tickInterval: 0.1,
      tickTimer: 0,
      inHeatArea: false,
      maxDpsRef: 34,
      holdTimer: 0,
      burnDuration: 0, // 熱ダメージ持続秒数（消火でリセット）
      heatCritTimer: 0,
      heatCritActive: false,
      heatCritMult: 1,
      meltdownVulnPct: 0,
      displayAccum: 0,
      displayTimer: 0,
    };
  }
  return entity.heatBurn;
}

function applyModBreakBonus(dmg, target, modStats) {
  if (!modStats || !(modStats.breakDamageMore > 1) || !target) return dmg;
  if (target.isBroken || target.state === 'stunned') {
    return dmg * modStats.breakDamageMore;
  }
  return dmg;
}

function rollHitCrit(baseDmg, baseCritChance, target, hitAngle, modStats = null, isMelee = false, damageTypes = []) {
  if (!(baseDmg > 0) || typeof NS.rollCriticalHit !== 'function') {
    return { dmg: baseDmg, isCrit: false, mult: 1 };
  }
  const isNearby = target ? Math.hypot(target.x - player.x, target.y - player.y) <= 200 : false;
  const rolled = NS.rollCriticalHit(activeSkillStats, baseCritChance, { isMelee, modStats, isNearby });
  if (!rolled.isCrit) {
    if (effects && effects.audio && typeof effects.audio.markNextHitCrit === 'function') {
      effects.audio.markNextHitCrit(false);
    }
    return { dmg: baseDmg, isCrit: false, mult: 1 };
  }
  if (effects && effects.audio && typeof effects.audio.markNextHitCrit === 'function') {
    effects.audio.markNextHitCrit(true);
  }
  player.onPlayerCriticalHit(damageTypes, effects);
  const dmg = baseDmg * rolled.mult;
  if (target && effects) {
    effects.spawnFloatingText(
      target.x,
      target.y - (target.radius || 18) - 24,
      `CRIT`,
      '#ffe066',
      1.18,
      0.56
    );
    effects.spawnSparks(target.x, target.y, 10, {
      color: '#ffe066',
      secondaryColor: '#ffffff',
      speedMin: 150,
      speedMax: 380,
      angle: hitAngle,
      spread: Math.PI * 1.4,
      lifeMin: 0.12,
      lifeMax: 0.24,
      length: 12,
      width: 2.4,
    });
  }
  return { dmg, isCrit: true, mult: rolled.mult };
}

function updateHeatAreasAndDamage(dt) {
  const targets = getTargetableEnemies();
  for (const t of targets) {
    if (t.heatBurn) t.heatBurn.inHeatArea = false;
  }

  const mainMod = getMainModStats();
  const totalHeatHoldSec = (activeSkillStats?.heatDecayBonusSec || 0) + (mainMod.heatDecayBonusSec || 0);
  const meltdownVuln = mainMod.meltdownVulnPct || 0;

  // 熱エリアによる熱ダメージは重複させず、対象に重なっている熱エリアのうち最も高いDPSのみを有効にする
  const bestAreaByTarget = new Map();
  const registerHeatAreaHit = (t, dps, decayRate, tickInterval, allowSpark, extraMeltdown = 0, extraHoldSec = 0) => {
    if (!(dps > 0)) return;
    const prev = bestAreaByTarget.get(t);
    if (!prev || dps > prev.dps) {
      bestAreaByTarget.set(t, {
        dps,
        decayRate,
        tickInterval,
        allowSpark,
        meltdownVulnPct: Math.max(prev?.meltdownVulnPct || 0, extraMeltdown || 0),
        heatDecayBonusSec: Math.max(prev?.heatDecayBonusSec || 0, extraHoldSec || 0),
      });
    } else if (extraMeltdown > (prev.meltdownVulnPct || 0) || extraHoldSec > (prev.heatDecayBonusSec || 0)) {
      prev.meltdownVulnPct = Math.max(prev.meltdownVulnPct || 0, extraMeltdown || 0);
      prev.heatDecayBonusSec = Math.max(prev.heatDecayBonusSec || 0, extraHoldSec || 0);
    }
  };

  // 1a. プレイヤーのビーム（マルチショット複数本含む）
  const beams = player.getActiveBeamAreas();
  if (beams.length > 0) {
    for (const beam of beams) {
      for (const t of targets) {
        if (
          segmentCircleIntersects(
            beam.x1,
            beam.y1,
            beam.x2,
            beam.y2,
            t.x,
            t.y,
            t.radius + beam.halfWidth
          )
        ) {
          registerHeatAreaHit(t, beam.dps, beam.decayRate, beam.tickInterval, true);
        }
      }
    }
  }

  // 1b. ミラージュの熱ビーム（プレイヤービーム等と重複させず最高値比較へ統合）
  for (const m of mirages) {
    if (!m.beamActive || !m.beamInfo) continue;
    const mb = m.beamInfo;
    for (const t of targets) {
      if (segmentCircleIntersects(mb.x1, mb.y1, mb.x2, mb.y2, t.x, t.y, t.radius + mb.halfWidth)) {
        registerHeatAreaHit(t, mb.dps, 6.0, 0.1, false);
      }
    }
  }

  // 1c. SM-47: チャージノヴァ生成熱エリアの更新＆最高値比較へ統合
  for (let i = novaHeatAreas.length - 1; i >= 0; i--) {
    const ha = novaHeatAreas[i];
    ha.life -= dt;
    if (ha.life <= 0) {
      novaHeatAreas.splice(i, 1);
      continue;
    }
    for (const t of targets) {
      const dx = t.x - ha.x;
      const dy = t.y - ha.y;
      const reach = ha.radius + t.radius;
      if (dx * dx + dy * dy <= reach * reach) {
        registerHeatAreaHit(t, ha.dps, 6.0, 0.1, false, ha.meltdownVulnPct || 0, ha.heatDecayBonusSec || 0);
      }
    }
  }

  // 1d. CL-63-02: リペア継続回復中のHP最大時大型熱エリア（自機周囲オーラ）
  const repairHeat = typeof player.getActiveRepairHeatArea === 'function' ? player.getActiveRepairHeatArea() : null;
  if (repairHeat && repairHeat.dps > 0) {
    for (const t of targets) {
      const dx = t.x - repairHeat.x;
      const dy = t.y - repairHeat.y;
      const reach = repairHeat.radius + t.radius;
      if (dx * dx + dy * dy <= reach * reach) {
        registerHeatAreaHit(t, repairHeat.dps, 6.0, 0.1, true);
      }
    }
  }

  // 各ターゲットに最も高い熱エリアDPSのみを反映（重複加算しない）
  for (const [t, best] of bestAreaByTarget.entries()) {
    const hb = ensureHeatBurn(t);
    hb.inHeatArea = true;
    hb.activeAreaDps = best.dps;
    const areaHoldSec = (activeSkillStats?.heatDecayBonusSec || 0) + Math.max(mainMod.heatDecayBonusSec || 0, best.heatDecayBonusSec || 0);
    const areaMeltdown = Math.max(meltdownVuln, best.meltdownVulnPct || 0);
    if (hb.dps <= best.dps) {
      hb.dps = best.dps;
      hb.holdTimer = Math.max(hb.holdTimer || 0, areaHoldSec);
    }
    hb.decayRate = best.decayRate;
    hb.tickInterval = best.tickInterval;
    hb.maxDpsRef = Math.max(hb.maxDpsRef || 1, best.dps);
    hb.meltdownVulnPct = Math.max(hb.meltdownVulnPct || 0, areaMeltdown);
    if (best.allowSpark && Math.random() < 0.22) {
      effects.spawnSparks(t.x, t.y, 1, {
        color: '#ff9f43',
        secondaryColor: '#fff3b0',
        speedMin: 70,
        speedMax: 210,
        spread: Math.PI * 2,
        lifeMin: 0.08,
        lifeMax: 0.18,
        length: 8,
        width: 2,
      });
    }
  }

  const heatDealsPosture = Boolean(activeSkillStats && activeSkillStats.heatDealsPosture);
  let highestActiveHeatDps = 0;

  // 2. 熱ダメージは「非ヒット（継続DoT）」として毎フレーム滑らかにライフを減少させる
  //    ※ ヒット扱いにならないため、ヒット時トリガー（覇者チャージ・スプリット等）は発動しない
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    const hb = t.heatBurn;
    if (!hb || hb.dps <= 0) continue;

    if (!hb.inHeatArea) {
      hb.activeAreaDps = 0;
      if (hb.holdTimer > 0) {
        hb.holdTimer = Math.max(0, hb.holdTimer - dt);
      } else {
        const decay = Math.exp(-hb.decayRate * dt);
        hb.dps *= decay;
        if (hb.dps < 1.0) {
          hb.dps = 0;
          hb.effectiveDps = 0;
          hb.burnDuration = 0;
          hb.heatCritActive = false;
          hb.heatCritTimer = 0;
          hb.heatCritMult = 1;
          hb.meltdownVulnPct = 0;
          hb.displayAccum = 0;
          continue;
        }
      }
    } else if (hb.activeAreaDps > 0 && hb.dps > hb.activeAreaDps) {
      // より高い熱エリアが終了して低い熱エリアのみ残った場合、低い熱エリアのDPSまで減衰
      if (hb.holdTimer > 0) {
        hb.holdTimer = Math.max(0, hb.holdTimer - dt);
      } else {
        hb.dps = Math.max(hb.activeAreaDps, hb.dps * Math.exp(-hb.decayRate * dt));
      }
    }

    // 熱ダメージ持続秒数カウント（消火まで増加し続ける）
    hb.burnDuration = (hb.burnDuration || 0) + dt;

    // SM-176（持続で急速減衰）＆ SM-181（持続1秒ごとに+25%上昇・最大+250%上昇）
    let heatDurMult = 1;
    if (activeSkillStats && activeSkillStats.heatBurstDecayEnabled) {
      heatDurMult *= Math.max(0.25, Math.exp(-0.55 * hb.burnDuration));
    }
    if (activeSkillStats && activeSkillStats.heatRampUpEnabled) {
      const rampPct = Math.min(
        activeSkillStats.heatRampMaxPct || 250,
        hb.burnDuration * (activeSkillStats.heatRampPerSecPct || 25)
      );
      heatDurMult *= 1 + rampPct / 100;
    }

    // SM-165: 熱ダメージもクリティカル発生（ベース5%・0.5秒ごとに判定）
    let heatCritMult = 1;
    if (activeSkillStats && activeSkillStats.heatCanCrit && typeof NS.rollCriticalHit === 'function') {
      hb.heatCritTimer = (hb.heatCritTimer || 0) - dt;
      if (hb.heatCritTimer <= 0) {
        hb.heatCritTimer = 0.5;
        const isNearby = Math.hypot(t.x - player.x, t.y - player.y) <= 200;
        const hc = NS.rollCriticalHit(activeSkillStats, activeSkillStats.heatBaseCritChancePct || 5, {
          isMelee: false,
          modStats: mainMod,
          isNearby,
        });
        hb.heatCritActive = hc.isCrit;
        hb.heatCritMult = hc.isCrit ? hc.mult : 1;
        if (hc.isCrit) {
          player.onPlayerCriticalHit(['thermal'], effects);
          effects.spawnFloatingText(t.x, t.y - (t.radius || 18) - 24, 'HEAT CRIT', '#ffe066', 1.0, 0.45);
          // ユニークビーム「サルフォリア」：熱ダメージでクリティカル発生時、焼却者スタックを得る
          if (activeSkillStats && activeSkillStats.heatCritGrantsIncinerator) {
            player.incineratorStacks = (player.incineratorStacks || 0) + 1;
            effects.spawnFloatingText(
              player.x,
              player.y - 54,
              tr('焼却者 x{0}', 'INC x{0}', [player.incineratorStacks]),
              '#fbbf24',
              0.95,
              0.55
            );
          }
        }
      }
      if (hb.heatCritActive) heatCritMult = hb.heatCritMult || 1;
    } else {
      hb.heatCritActive = false;
      hb.heatCritMult = 1;
    }

    const effectiveHeatDps = hb.dps * heatDurMult * heatCritMult;
    hb.effectiveDps = effectiveHeatDps;
    if (effectiveHeatDps > highestActiveHeatDps) highestActiveHeatDps = effectiveHeatDps;
    const frameDmg = applyModBreakBonus(effectiveHeatDps * dt, t, mainMod);
    // 熱ダメージ体幹付与：高火力ビルドで体幹削りが暴走しないよう緩やかなスケール＋毎秒基礎上限(12/s)を設定
    const heatPostureRate = heatDealsPosture
      ? Math.min(hb.dps * 0.14, 12, 4.5 * Math.pow(hb.dps / 34, 0.35))
      : 0;
    const heatPostureChip = heatPostureRate * dt * (mainMod.postureMore || 1);
    if (frameDmg > 0) {
      const isBoss = isBossEntity(t);
      const res = NS.enemyHelpers.applySmoothDotDamage(t, frameDmg, heatPostureChip, effects, isBoss);
      if (res.broke) stats.breaks += 1;

      // ライフ減少自体は毎フレーム滑らかに行い、数値ポップアップのみ一定間隔でまとめて視認表示
      hb.displayAccum = (hb.displayAccum || 0) + (res.finalDamage || frameDmg);
      hb.displayTimer = (hb.displayTimer || 0) + dt;
      if (hb.displayTimer >= 0.36 && hb.displayAccum >= 1) {
        effects.spawnFloatingText(
          t.x + (Math.random() - 0.5) * 18,
          t.y - t.radius - 10,
          `${Math.round(hb.displayAccum)}`,
          '#ff944d',
          0.86,
          0.42
        );
        hb.displayAccum = 0;
        hb.displayTimer = 0;
      }

      if (res.defeated) {
        // CL-61-01: 熱ダメージで死亡させたとき、敵の周囲に同DPSの熱エリア（基礎半径210px）を2秒間発生させる
        if (activeSkillStats && activeSkillStats.thermalKillSpreadsHeatArea && (hb.effectiveDps || hb.dps) > 0) {
          const dur = activeSkillStats.thermalKillHeatDuration || 2.0;
          const heatAreaMult = evalBucket(1, activeSkillStats?.heatArea, 0.3);
          const spreadR = Math.max(210, ((t.radius || 18) + 175) * player.getEffectiveAllAreaMult() * heatAreaMult);
          spawnGroundHeatArea(t.x, t.y, spreadR, hb.effectiveDps || hb.dps, dur);
          effects.spawnRing(t.x, t.y, 12, spreadR, '#ff6b35', 4.5, 0.28);
        }
        if (t === destructibleTarget) {
          onTargetDestroyed(destructibleTarget);
        } else if (!isBoss) {
          const idx = mobs.indexOf(t);
          if (idx >= 0) mobs.splice(idx, 1);
          onMobDefeated(t);
        }
        if (gameState !== 'playing') break;
      }
    }
  }

  if (gameState !== 'playing') return;

  // CL-61-02 / ユニークビーム「血熱還流炉」: 現在与えている最も高い熱ダメージのX%に等しい値を、ライフとして回復する
  if (
    activeSkillStats &&
    activeSkillStats.heatLeechHighestPct > 0 &&
    highestActiveHeatDps > 0 &&
    player.hp > 0 &&
    player.hp < player.maxHp
  ) {
    const leechRate =
      highestActiveHeatDps * (activeSkillStats.heatLeechHighestPct / 100) * player.getEffectiveLifeRecoveryMult();
    player.hp = Math.min(player.maxHp, player.hp + leechRate * dt);
  }
  // ユニークビーム「サルフォリア」単独時（SM-69未取得）：ビーム非照射かつ全敵鎮火時に焼却者スタックを安全リセット
  if (
    activeSkillStats &&
    activeSkillStats.heatCritGrantsIncinerator &&
    !player.incineratorKeystone &&
    !player.beamActive &&
    highestActiveHeatDps <= 0.5 &&
    player.incineratorStacks > 0
  ) {
    player.incineratorStacks = 0;
  }
}

function drawEnemyHeatEffects(ctx) {
  const targets = getTargetableEnemies();
  for (const t of targets) {
    const hb = t.heatBurn;
    const dispDps = hb ? (hb.effectiveDps > 0 ? hb.effectiveDps : hb.dps) : 0;
    if (!hb || dispDps <= 0.5) continue;
    const intensity = Math.max(0.15, Math.min(1.25, dispDps / Math.max(1, hb.maxDpsRef)));
    const clampedInt = Math.min(1, intensity);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, ${Math.round(90 + 95 * clampedInt)}, 36, ${0.75 * clampedInt})`;
    ctx.lineWidth = 2.5 + 3 * clampedInt;
    ctx.beginPath();
    ctx.arc(0, 0, t.radius + 3 + Math.sin(elapsedTime * 28) * 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalCompositeOperation = 'source-over';
    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    const heatTxt = `🔥${Math.round(dispDps)}/s`;
    const nearRight = t.x + t.radius + 54 > GAME_CONFIG.arenaWidth;
    ctx.textAlign = nearRight ? 'right' : 'left';
    const isRamped = hb.dps > 0 && dispDps >= hb.dps * 1.2;
    const isDecayed = hb.dps > 0 && dispDps <= hb.dps * 0.72;
    ctx.fillStyle = isRamped ? '#ffe066' : isDecayed ? '#fb923c' : hb.inHeatArea ? '#ffb347' : '#ff7b54';
    ctx.fillText(heatTxt, nearRight ? -t.radius - 8 : t.radius + 8, -4);
    ctx.restore();
  }
}

function updateEnemyAilments(dt) {
  const targets = getTargetableEnemies();
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    const a = t.ailments;
    if (!a) continue;

    if (a.traumaTimer > 0) {
      a.traumaTimer = Math.max(0, a.traumaTimer - dt);
      if (a.traumaTimer <= 0) a.traumaVulnPct = 0;
    }

    if (a.magnetTimer > 0) {
      a.magnetTimer = Math.max(0, a.magnetTimer - dt);
      if (a.magnetTimer <= 0) a.magnetPostureVulnPct = 0;
    }

    if (a.aftershockCooldownTimer > 0) {
      a.aftershockCooldownTimer = Math.max(0, a.aftershockCooldownTimer - dt);
    }

    if (a.corrosionTimer > 0) {
      a.corrosionTimer = Math.max(0, a.corrosionTimer - dt);
      if (a.corrosionTimer <= 0) a.corrosionPct = 0;
    }

    // SM-108: 亀裂スタック（個別3秒持続）
    if (Array.isArray(t.fissureTimers) && t.fissureTimers.length > 0) {
      let w = 0;
      for (let fi = 0; fi < t.fissureTimers.length; fi++) {
        const nextF = t.fissureTimers[fi] - dt;
        if (nextF > 0) t.fissureTimers[w++] = nextF;
      }
      t.fissureTimers.length = w;
    }
  }
}

function drawEnemyAilments(ctx) {
  const targets = getTargetableEnemies();
  for (const t of targets) {
    const a = t.ailments;
    if (!a) continue;
    const threshLess = Math.max(0.2, 1 - (activeSkillStats?.enemyAilmentThresholdLessPct || 0) / 100);
    const threshold = Math.max(1, (t.maxHp || 100) * AILMENT_CONFIG.thresholdHpRatio * threshLess);

    ctx.save();
    ctx.translate(t.x, t.y);

    // 発動中の外傷オーラ（赤）＆帯磁オーラ（シアン）
    if (a.traumaTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 77, 90, 0.82)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, t.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (a.magnetTimer > 0) {
      ctx.strokeStyle = 'rgba(56, 217, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, t.radius + 11, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (a.corrosionTimer > 0) {
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.82)';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, t.radius + 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 頭上ステータスラベル（BREAK / COOLING 等と重ならない位置に配置）
    const activeLabels = [];
    if (a.traumaTimer > 0) {
      activeLabels.push({
        text: tr('外傷 {0}s', 'Trauma {0}s', [a.traumaTimer.toFixed(1)]),
        color: '#ff6b6b',
      });
    }
    if (a.magnetTimer > 0) {
      activeLabels.push({
        text: tr('帯磁 {0}s', 'Magnetized {0}s', [a.magnetTimer.toFixed(1)]),
        color: '#5cf2ff',
      });
    }
    if (a.corrosionTimer > 0) {
      const cPct = Math.round(a.corrosionPct || activeSkillStats?.corrosionPct || 0);
      activeLabels.push({
        text: tr('腐食 -{0}% {1}s', 'Corrosion -{0}% {1}s', [cPct, a.corrosionTimer.toFixed(1)]),
        color: '#86efac',
      });
    }
    if (activeLabels.length > 0) {
      const hasTopStatus = Boolean(t.isBroken || t.state === 'cooldown_window');
      const baseOffset = hasTopStatus ? -t.radius - 40 : -t.radius - 14;
      ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      activeLabels.forEach((lbl, idx) => {
        const ly = Math.max(-t.y + 16, baseOffset - idx * 13);
        ctx.fillStyle = lbl.color;
        ctx.fillText(lbl.text, 0, ly);
      });
    }

    // 足元の状態異常蓄積バー（蓄積中または発動中のものを表示）
    const bars = [];
    if (a.traumaTimer > 0) {
      bars.push({ ratio: a.traumaTimer / Math.max(0.1, a.traumaDuration), color: '#ff4d5a' });
    } else if (a.traumaBuildup > 0) {
      bars.push({ ratio: Math.min(1, a.traumaBuildup / threshold), color: '#ff8787' });
    }
    if (a.magnetTimer > 0) {
      bars.push({ ratio: a.magnetTimer / Math.max(0.1, a.magnetDuration), color: '#38d9ff' });
    } else if (a.magnetBuildup > 0) {
      bars.push({ ratio: Math.min(1, a.magnetBuildup / threshold), color: '#8cfaff' });
    }
    if (a.aftershockBuildup > 0) {
      bars.push({ ratio: Math.min(1, a.aftershockBuildup / threshold), color: '#ff9f43' });
    }

    if (bars.length > 0) {
      const barW = Math.max(32, t.radius * 1.4);
      const barH = 4;
      const startY = t.radius + 10;
      bars.forEach((b, idx) => {
        const by = startY + idx * 6;
        ctx.fillStyle = 'rgba(5, 9, 16, 0.8)';
        ctx.fillRect(-barW * 0.5, by, barW, barH);
        ctx.fillStyle = b.color;
        ctx.fillRect(-barW * 0.5, by, barW * Math.max(0, Math.min(1, b.ratio)), barH);
      });
    }

    ctx.restore();
  }
}

const MAX_ACTIVE_SHRAPNEL = 120;

function spawnGunShrapnel(target, baseWeaponDmg, damageTypes = ['physical'], modStats = null) {
  if (!activeSkillStats || !activeSkillStats.gunShrapnelOnHit) return;
  let activeShrapnel = 0;
  for (let i = 0; i < playerProjectiles.length; i++) {
    const pr = playerProjectiles[i];
    if (pr && pr.isShrapnel && pr.alive) {
      activeShrapnel += 1;
      if (activeShrapnel >= MAX_ACTIVE_SHRAPNEL) return;
    }
  }
  const resolvedMod = modStats || getSubModStats();
  const baseAngle = Math.random() * Math.PI * 2;
  for (let k = 0; k < 3; k++) {
    const a = baseAngle + (k * Math.PI * 2) / 3;
    playerProjectiles.push(
      new PlayerGunBullet(target.x, target.y, a, baseWeaponDmg, {
        speed: 740,
        maxAge: 0.7,
        isShrapnel: true,
        ignoreEntity: target,
        postureDamage: 0.5,
        damageTypes,
        modStats: resolvedMod,
      })
    );
  }
}

function triggerPulseWave(x, y, config, isEcho = false, modStatsOverride = null, opts = null) {
  const subMod = modStatsOverride || getSubModStats();
  const gunAreaMult = evalBucket(1, activeSkillStats?.gunArea, 0.3);
  const pulseAreaMult = evalBucket(1, activeSkillStats?.pulseArea, 0.3);
  const modAreaMult = subMod.areaMore || 1;
  const rad = config.radius * gunAreaMult * pulseAreaMult * player.getEffectiveAllAreaMult() * modAreaMult;
  const excludeEntity = opts && opts.excludeEntity ? opts.excludeEntity : null;
  const inRange = getTargetableEnemies().filter(
    (t) => t !== excludeEntity && Math.hypot(t.x - x, t.y - y) <= rad + t.radius
  );
  if (!isEcho && inRange.length === 0) {
    return false;
  }

  let dmg = calculateDamage(activeSkillStats, config.damage, {
    weaponCategory: 'gun',
    subCategory: 'pulse',
    damageTypes: ['em'],
    masterCharges: player.masterCharges,
  });
  dmg *= (subMod.damageMore || 1) * (opts && opts.damageMult !== undefined ? opts.damageMult : 1);
  const effPosture = config.postureDamage * (subMod.postureMore || 1);

  const isChainPulse = Boolean(opts && opts.chainState && (opts.depth || 0) > 0);
  const isGoldPulse = Boolean((activeSkillStats?.goldVisualParts?.pulse) || (opts && opts.isGold));
  const ringMainCol = isGoldPulse ? '#fbbf24' : isChainPulse ? '#e879f9' : isEcho ? '#c084fc' : '#38d9ff';
  const ringSubCol = isGoldPulse ? '#fef08a' : '#c084fc';
  effects.spawnRing(x, y, 18, rad, ringMainCol, isGoldPulse ? 7.5 : isEcho ? 4 : 6, 0.3);
  effects.spawnRing(x, y, 10, rad * 0.85, ringSubCol, isGoldPulse ? 4 : 3, 0.24);
  effects.audio.playPulse(isEcho);

  // SM-04 (スターゲイザー): パルスがヒットした敵を中心にパルス再発生（発生源自身は除外・再連鎖可能・無限ループ防止付）
  const chainEnabled = Boolean(activeSkillStats && activeSkillStats.pulseChainOnHit);
  const chainState = chainEnabled ? ((opts && opts.chainState) || { emittedBy: new Set(), count: 0 }) : null;
  const curDepth = (opts && opts.depth) || 0;

  for (let i = inRange.length - 1; i >= 0; i--) {
    const t = inRange[i];
    const hitX = t.x;
    const hitY = t.y;
    const critRoll = rollHitCrit(dmg, config.critChance ?? 9, t, Math.atan2(hitY - y, hitX - x), subMod, false, ['em']);
    const postCritPreMit = critRoll.dmg;
    const hitDmg = applyModBreakBonus(postCritPreMit, t, subMod);
    let res;
    if (isBossEntity(t)) {
      res = t.takeDamage(hitDmg, effPosture, effects, false);
      if (res.broke) stats.breaks += 1;
    } else if (t === destructibleTarget) {
      res = destructibleTarget.takeDamage(hitDmg, effects);
      if (res.defeated) onTargetDestroyed(destructibleTarget);
    } else {
      res = t.takeDamage(hitDmg, effects, false);
      if (res.defeated) {
        const idx = mobs.indexOf(t);
        if (idx >= 0) mobs.splice(idx, 1);
        onMobDefeated(t);
      } else if (typeof t.applyPostureDamage === 'function') {
        t.applyPostureDamage(effPosture, effects);
      }
    }
    player.onAttackHitEnemy(effects);
    tryApplyAilmentsOnHit(t, res?.finalDamage ?? hitDmg, ['em'], subMod, postCritPreMit);
    if (!isEcho) {
      spawnGunShrapnel(t, dmg, ['em'], subMod);
      triggerModSplit(t, res?.finalDamage ?? dmg, ['em'], subMod);
    }
    if (chainState && !chainState.emittedBy.has(t) && chainState.count < 28 && curDepth < 10) {
      chainState.emittedBy.add(t);
      chainState.count += 1;
      delayedPulses.push({
        timer: 0.065,
        x: hitX,
        y: hitY,
        config,
        modStats: subMod,
        excludeEntity: t,
        chainState,
        depth: curDepth + 1,
      });
    }
  }
  return true;
}

function performInstantSaberSlash(ox, oy, atkAngle, baseDmg, dmgMult = 1.0, isMirage = false, modOverride = null, forceGold = false) {
  const mainMod = modOverride || getMainModStats();
  const range = player.saberRange;
  const arcAngle = player.saberArcAngle;
  const effPosture = SABER_SPEC.postureDamage * (mainMod.postureMore || 1) * dmgMult;
  const slashDmg = baseDmg * dmgMult;
  const isGoldSaber = forceGold || Boolean(activeSkillStats?.goldVisualParts?.saber);

  effects.spawnSlashArc(
    ox,
    oy,
    atkAngle,
    arcAngle,
    range,
    isMirage ? (isGoldSaber ? '#fde047' : '#c084fc') : isGoldSaber ? '#fbbf24' : '#6ef7ff',
    0.16,
    forceGold ? -1 : 1,
    false
  );
  if (!isMirage && !forceGold) effects.audio.playSaberSwing();

  const targets = getTargetableEnemies();
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    if (!sectorIntersectsCircle(ox, oy, atkAngle, arcAngle, range, t.x, t.y, t.radius)) continue;
    const isDouble = player.meleeDoubleChancePct > 0 && Math.random() * 100 < player.meleeDoubleChancePct;
    const critRoll = rollHitCrit(slashDmg * (isDouble ? 2 : 1), SABER_SPEC.critChance ?? 7, t, atkAngle, mainMod, true, ['physical']);
    const postCritPreMit = critRoll.dmg;
    const finalRaw = applyModBreakBonus(postCritPreMit, t, mainMod);
    let res;
    if (isBossEntity(t)) {
      res = t.takeDamage(finalRaw, effPosture, effects, true);
      if (res.broke) stats.breaks += 1;
    } else if (t === destructibleTarget) {
      res = destructibleTarget.takeDamage(finalRaw, effects);
      if (res.defeated) onTargetDestroyed(destructibleTarget);
    } else {
      res = t.takeDamage(finalRaw, effects, true);
      if (res.defeated) {
        const idx = mobs.indexOf(t);
        if (idx >= 0) mobs.splice(idx, 1);
        onMobDefeated(t);
      }
    }
    if (!isMirage) {
      player.onMeleeHitTarget(res?.finalDamage ?? finalRaw, t.x, t.y, effects);
    }
    player.onAttackHitEnemy(effects);
    tryApplyAilmentsOnHit(t, res?.finalDamage ?? finalRaw, ['physical'], mainMod, postCritPreMit);
    triggerModSplit(t, res?.finalDamage ?? finalRaw, ['physical'], mainMod);
  }

  // ライフ最大時光波も発動（ミラージュ時は60%低下を反映）
  if (player.fullHpLightWave && player.hp >= player.maxHp - 0.5) {
    const rangeScale = player.saberRange / Math.max(1, PLAYER_CONFIG.saberRange);
    playerProjectiles.push(
      new LightWaveProjectile(ox, oy, atkAngle, slashDmg * 0.5, 260 * rangeScale, arcAngle)
    );
  }
}

function findHighestMaxHpEnemy(ox, oy) {
  const targets = getTargetableEnemies();
  if (targets.length === 0) return null;
  let best = targets[0];
  let bestHp = best.maxHp || 0;
  let bestDist = Math.hypot(best.x - ox, best.y - oy);
  for (let i = 1; i < targets.length; i++) {
    const t = targets[i];
    const thp = t.maxHp || 0;
    const td = Math.hypot(t.x - ox, t.y - oy);
    if (thp > bestHp || (thp === bestHp && td < bestDist)) {
      best = t;
      bestHp = thp;
      bestDist = td;
    }
  }
  return best;
}

function updateMirages(dt) {
  if (mirages.length === 0) return;
  const MIRAGE_DMG_MULT = 0.4; // 60%低下（乗算 x0.40）

  for (let i = mirages.length - 1; i >= 0; i--) {
    const m = mirages[i];
    m.life -= dt;
    if (m.life <= 0) {
      mirages.splice(i, 1);
      continue;
    }
    if (m.meleeCd > 0) m.meleeCd -= dt;
    if (m.gun1Cd > 0) m.gun1Cd -= dt;
    if (m.gun2Cd > 0) m.gun2Cd -= dt;
    m.beamActive = false;
    m.beamInfo = null;

    const target = findHighestMaxHpEnemy(m.x, m.y);
    if (!target) continue;
    m.angle = Math.atan2(target.y - m.y, target.x - m.x);
    const dist = Math.hypot(target.x - m.x, target.y - m.y);

    // 1. メイン武装（SM-67二丁機銃時は無効）
    if (!player.dualGunOnly) {
      if (player.isHeatWeaponEquipped()) {
        const spec = player.equippedMainWeapon;
        const mainMod = getMainModStats();
        const heatAreaMult = Math.max(0.3, evalBucket(1, activeSkillStats?.heatArea, 0.3));
        const length = (spec.range || 460) * player.getEffectiveAllAreaMult() * heatAreaMult * (mainMod.rangeMore || 1);
        const width = (spec.width || 34) * player.getEffectiveAllAreaMult() * heatAreaMult * (mainMod.areaMore || 1) * (mainMod.heatWidthMore || 1);
        const sx = m.x + Math.cos(m.angle) * (player.radius + 8);
        const sy = m.y + Math.sin(m.angle) * (player.radius + 8);
        const ex = sx + Math.cos(m.angle) * length;
        const ey = sy + Math.sin(m.angle) * length;
        m.beamActive = true;
        m.beamStartX = sx;
        m.beamStartY = sy;
        m.beamEndX = ex;
        m.beamEndY = ey;
        m.beamWidth = width;
        const dps = player.getEffectiveBeamDps() * MIRAGE_DMG_MULT;
        // ミラージュの熱ビームも updateHeatAreasAndDamage の最高DPS比較へ統合（重複ダメージ防止）
        m.beamInfo = {
          x1: sx,
          y1: sy,
          x2: ex,
          y2: ey,
          halfWidth: width * 0.5,
          dps,
        };
      } else if (m.meleeCd <= 0) {
        const cycle = Math.max(0.18, (PLAYER_CONFIG.saberStartup + PLAYER_CONFIG.saberActive + PLAYER_CONFIG.saberRecovery) / Math.max(0.25, player.meleeSpeedMult));
        if (player.boomerangSaber) {
          const dmg = player.getEffectiveSaberDamage() * MIRAGE_DMG_MULT;
          playerProjectiles.push(
            new BoomerangSaberProjectile(m.x, m.y, m.angle, dmg, player.saberRange * 2.5, player.meleeSpeedMult)
          );
          m.meleeCd = Math.max(0.08, cycle * 0.85);
        } else if (dist <= player.saberRange + target.radius + 20 || player.fullHpLightWave) {
          performInstantSaberSlash(m.x, m.y, m.angle, player.getEffectiveSaberDamage(), MIRAGE_DMG_MULT, true);
          m.meleeCd = cycle;
        }
      }
    }

    // 2. 機銃スロット1 ＆（二丁機銃時）スロット2
    const fireMirageGun = (slot, eq, subMod) => {
      if (!eq) return;
      const cdKey = slot === 2 ? 'gun2Cd' : 'gun1Cd';
      if (m[cdKey] > 0) return;
      const gunSpd = player.getEffectiveGunSpeedMult(subMod);
      if (eq.id === 'rifle') {
        let dmg = calculateDamage(activeSkillStats, eq.damage, {
          weaponCategory: 'gun',
          subCategory: 'rifle',
          damageTypes: ['physical'],
          masterCharges: player.masterCharges,
        });
        dmg *= (subMod.damageMore || 1) * MIRAGE_DMG_MULT;
        const allProjSpdMult = evalBucket(1, activeSkillStats?.allProjectileSpeed, 0.3);
        const bulletSpeed =
          evalBucket(eq.bulletSpeed || 980, activeSkillStats?.rifleBulletSpeed, 300) *
          allProjSpdMult *
          (subMod.bulletSpeedMore || 1);
        const maxAge = (eq.bulletLifetime || 2.0) * evalBucket(1, activeSkillStats?.gunRange, 0.3) * (subMod.rangeMore || 1);
        const effPosture = (eq.postureDamage ?? 0.8) * (subMod.postureMore || 1) * MIRAGE_DMG_MULT;
        const count = 1 + (subMod.extraProjectiles || 0);
        for (let k = 0; k < count; k++) {
          const fan = count > 1 ? (k - (count - 1) / 2) * 0.085 : 0;
          playerProjectiles.push(
            new PlayerGunBullet(m.x + Math.cos(m.angle) * 18, m.y + Math.sin(m.angle) * 18, m.angle + fan, dmg, {
              speed: bulletSpeed,
              maxAge,
              radius: 4.5 * (subMod.areaMore || 1),
              pierce: Boolean((activeSkillStats && activeSkillStats.riflePierce) || subMod.pierce),
              wallBounce: Boolean(activeSkillStats && activeSkillStats.rifleWallBounce),
              bounceDmgMorePct: activeSkillStats?.rifleBounceDmgMorePct || 0,
              bounceSpeedMorePct: activeSkillStats?.rifleBounceSpeedMorePct || 0,
              isGold: Boolean(activeSkillStats?.goldVisualParts?.rifle),
              postureDamage: effPosture,
              ailmentBonusPct: subMod.ailmentChanceAddPct || 0,
              modStats: subMod,
            })
          );
        }
        m[cdKey] = Math.max(0.025, (eq.fireInterval || 0.11) / gunSpd);
      } else if (eq.id === 'missile_pod') {
        const effLockRange = evalBucket(eq.lockRange, activeSkillStats?.gunRange, 150) * (subMod.rangeMore || 1);
        if (dist > effLockRange) return;
        let dmg = calculateDamage(activeSkillStats, eq.damage, {
          weaponCategory: 'gun',
          subCategory: 'missile',
          damageTypes: ['explosive'],
          masterCharges: player.masterCharges,
        });
        dmg *= (subMod.damageMore || 1) * MIRAGE_DMG_MULT;
        const turnRate = evalBucket(eq.turnRate || 6.2, activeSkillStats?.missileHoming, 2.0);
        const blastRadius = evalBucket(eq.blastRadius || 56, activeSkillStats?.gunArea, 20) * player.getEffectiveAllAreaMult() * (subMod.areaMore || 1);
        const effPosture = (eq.postureDamage ?? 4.0) * (subMod.postureMore || 1) * MIRAGE_DMG_MULT;
        const salvo = Math.min(3, Math.max(1, Math.round(player.getEffectiveMaxMagazine(eq, subMod) * 0.5)));
        const seekRange = Math.round(effLockRange * 0.78);
        const allProjSpdMult = evalBucket(1, activeSkillStats?.allProjectileSpeed, 0.3) * (subMod.bulletSpeedMore || 1);
        const baseLaunchA = Math.atan2(target.y - m.y, target.x - m.x);
        const halfSpread = salvo > 1 ? Math.min(0.85, ((salvo - 1) / 2) * 0.28) : 0;
        for (let k = 0; k < salvo; k++) {
          const fan = salvo > 1 ? -halfSpread + (k / (salvo - 1)) * (halfSpread * 2) : 0;
          playerProjectiles.push(
            new PlayerMissile(m.x, m.y, baseLaunchA + fan, target, dmg, {
              speedMult: allProjSpdMult,
              turnRate,
              seekRange,
              blastRadius,
              postureDamage: effPosture,
              modStats: subMod,
              isGold: Boolean(activeSkillStats?.goldVisualParts?.missile),
            })
          );
        }
        m[cdKey] = Math.max(0.45, player.getEffectiveReloadTime(eq, subMod) * 0.65);
      } else if (eq.id === 'pulse_emitter') {
        const fired = triggerPulseWave(m.x, m.y, eq, false, subMod, { damageMult: MIRAGE_DMG_MULT });
        if (fired) {
          m[cdKey] = Math.max(0.08, (eq.fireInterval || 0.55) / gunSpd);
        }
      }
    };

    fireMirageGun(1, player.equippedWeapon, getSubModStats());
    if (player.dualGunOnly && player.equippedWeapon2) {
      fireMirageGun(2, player.equippedWeapon2, getSubModStats2());
    }
  }
}

function drawMirages(ctx) {
  if (mirages.length === 0) return;
  for (const m of mirages) {
    const ratio = Math.max(0, Math.min(1, m.life / m.maxLife));
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.55 * Math.min(1, ratio * 2.5);

    if (m.beamActive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.36)';
      ctx.lineWidth = m.beamWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.beamStartX, m.beamStartY);
      ctx.lineTo(m.beamEndX, m.beamEndY);
      ctx.stroke();
      ctx.strokeStyle = '#f5d0fe';
      ctx.lineWidth = Math.max(3, m.beamWidth * 0.28);
      ctx.beginPath();
      ctx.moveTo(m.beamStartX, m.beamStartY);
      ctx.lineTo(m.beamEndX, m.beamEndY);
      ctx.stroke();
      ctx.restore();
    }

    ctx.translate(m.x, m.y);
    // 残存時間リング
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();

    ctx.rotate(m.angle);
    if (typeof player.drawMechaBody === 'function') {
      player.drawMechaBody(ctx, {
        overridePalette: {
          body: 'rgba(62, 22, 108, 0.72)',
          armor: 'rgba(107, 33, 168, 0.78)',
          trim: '#e879f9',
          glow: '#f5d0fe',
          head: 'rgba(126, 34, 206, 0.85)',
        },
        scale: 0.94,
      });
    } else {
      ctx.fillStyle = 'rgba(88, 28, 135, 0.55)';
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function isEntityStillBroken(t) {
  return Boolean(t && isTargetAlive(t) && (t.isBroken || t.state === 'stunned'));
}

function updateBreakAssault(dt) {
  if (!breakAssaultState) return;
  const st = breakAssaultState;
  const pad = player.radius + 14;

  // 最後の対象への突撃後の後ろ向き跳ね返り（素早く終了）
  if (st.recoilTimer > 0) {
    st.recoilTimer -= dt;
    player.invulnTimer = Math.max(player.invulnTimer, 0.06);
    player.x = Math.max(pad, Math.min(GAME_CONFIG.arenaWidth - pad, player.x + st.recoilVx * dt));
    player.y = Math.max(pad, Math.min(GAME_CONFIG.arenaHeight - pad, player.y + st.recoilVy * dt));
    if (st.recoilTimer <= 0) {
      breakAssaultState = null;
    }
    return;
  }

  player.invulnTimer = Math.max(player.invulnTimer, 0.1);

  // 複数敵でもごく短時間（約0.18〜0.22秒）で終わるよう、必要に応じて1フレーム内で連続処理
  let remDt = dt;
  let strikesThisFrame = 0;
  const MAX_STRIKES_PER_FRAME = 4;

  while (remDt >= 0 && strikesThisFrame < MAX_STRIKES_PER_FRAME) {
    // 対象が死亡またはブレイクから復帰していたら攻撃せずスキップ
    if (!isEntityStillBroken(st.currentTarget)) {
      st.currentTarget = null;
      let next = null;
      while (st.queue.length > 0 && !next) {
        const cand = st.queue.shift();
        if (isEntityStillBroken(cand)) next = cand;
      }
      if (!next) {
        if (st.hitCount > 0) {
          st.recoilTimer = 0.11;
          st.recoilVx = -st.lastDirX * 980;
          st.recoilVy = -st.lastDirY * 980;
          effects.spawnRing(player.x, player.y, 10, 44, '#ffe066', 3.5, 0.16);
        } else {
          breakAssaultState = null;
        }
        return;
      }
      st.currentTarget = next;
      st.startX = player.x;
      st.startY = player.y;
      st.stepTimer = st.stepDuration;
      effects.spawnAfterimage(player.x, player.y, player.radius, player.angle, '#ffe066', 0.14);
    }

    const t = st.currentTarget;
    const dx = t.x - st.startX;
    const dy = t.y - st.startY;
    const dist = Math.hypot(dx, dy) || 1;
    st.lastDirX = dx / dist;
    st.lastDirY = dy / dist;
    player.angle = Math.atan2(st.lastDirY, st.lastDirX);

    const consume = Math.min(remDt, st.stepTimer);
    st.stepTimer -= consume;
    remDt -= consume;

    const p = Math.min(1, 1 - Math.max(0, st.stepTimer) / Math.max(0.005, st.stepDuration));
    const stopOff = t.radius + player.radius * 0.65;
    const destX = Math.max(pad, Math.min(GAME_CONFIG.arenaWidth - pad, t.x - st.lastDirX * stopOff));
    const destY = Math.max(pad, Math.min(GAME_CONFIG.arenaHeight - pad, t.y - st.lastDirY * stopOff));
    player.x = st.startX + (destX - st.startX) * p;
    player.y = st.startY + (destY - st.startY) * p;

    if (st.stepTimer > 0) {
      break;
    }

    // ダメージ発生直前にもう一度ブレイク状態を確認（復帰していたら攻撃しない）
    if (!isEntityStillBroken(t)) {
      st.currentTarget = null;
      continue;
    }

    // 通常の近接攻撃は行わず、単体に「対ブレイク倍率4倍×近接4倍ダメージ」＋専用黄金閃光エフェクトのみ発生
    const hasMoreBroken = st.queue.some((q) => isEntityStillBroken(q));
    const isFinal = !hasMoreBroken;
    const mainMod = getMainModStats();
    const isDouble = player.meleeDoubleChancePct > 0 && Math.random() * 100 < player.meleeDoubleChancePct;
    const critRoll = rollHitCrit(st.baseDamage * 16 * (isDouble ? 2 : 1), SABER_SPEC.critChance ?? 7, t, Math.atan2(t.y - st.startY, t.x - st.startX), mainMod, true, ['physical']);
    const postCritPreMit = critRoll.dmg;
    const rawDmg = applyModBreakBonus(postCritPreMit, t, mainMod);

    effects.playBreakAssaultStrike(st.startX, st.startY, t.x, t.y, t.radius, isFinal);
    if (isFinal) {
      effects.spawnFloatingText(t.x, t.y - t.radius - 28, 'BREAK ASSAULT', '#ffe066', 1.15, 0.58);
    }

    let res;
    if (isBossEntity(t)) {
      res = t.takeDamage(rawDmg, 0, effects, true);
    } else if (t === destructibleTarget) {
      res = destructibleTarget.takeDamage(rawDmg, effects);
      if (res.defeated) onTargetDestroyed(destructibleTarget);
    } else {
      res = t.takeDamage(rawDmg, effects, true);
      if (res.defeated) {
        const idx = mobs.indexOf(t);
        if (idx >= 0) mobs.splice(idx, 1);
        onMobDefeated(t);
      }
    }
    player.onMeleeHitTarget(res?.finalDamage ?? rawDmg, t.x, t.y, effects);
    player.onAttackHitEnemy(effects);
    tryApplyAilmentsOnHit(t, res?.finalDamage ?? rawDmg, ['physical'], mainMod, postCritPreMit);
    triggerModSplit(t, res?.finalDamage ?? rawDmg, ['physical'], mainMod);
    st.hitCount += 1;
    strikesThisFrame += 1;
    st.currentTarget = null;

    if (isFinal) {
      triggerHitstop(GAME_CONFIG.hitstopSaberBreakHit);
      st.recoilTimer = 0.11;
      st.recoilVx = -st.lastDirX * 980;
      st.recoilVy = -st.lastDirY * 980;
      effects.spawnRing(player.x, player.y, 10, 44, '#ffe066', 3.5, 0.16);
      return;
    }
  }
}

function drawShadowVisuals(ctx) {
  for (const sh of shadowVisuals) {
    const alpha = Math.max(0, Math.min(1, sh.life / Math.max(0.05, sh.maxLife)));
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.angle);
    ctx.globalAlpha = 0.72 * alpha;
    if (typeof player.drawMechaBody === 'function') {
      player.drawMechaBody(ctx, {
        isSwingingSaber: true,
        overridePalette: {
          body: '#160b2e',
          armor: '#2e1065',
          trim: '#c084fc',
          glow: '#e9d5ff',
          head: '#3b0764',
        },
        scale: 0.92,
      });
    } else {
      ctx.fillStyle = '#1e1038';
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawNovaHeatAreas(ctx) {
  const rawAlly = Number(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.allyEffectAlpha);
  const allyAlpha = Number.isFinite(rawAlly) ? Math.max(0, Math.min(1, rawAlly)) : 1;
  if (allyAlpha <= 0.001) return;
  for (const ha of novaHeatAreas) {
    const ratio = Math.max(0, Math.min(1, ha.life / Math.max(0.1, ha.maxLife)));
    const pulse = 0.84 + 0.16 * Math.sin(performance.now() * 0.02);
    ctx.save();
    ctx.globalAlpha = allyAlpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 84, 32, ${0.22 * ratio * pulse})`;
    NS.traceDodecagon(ctx, ha.x, ha.y, ha.radius);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 178, 64, ${0.75 * ratio})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    NS.traceDodecagon(ctx, ha.x, ha.y, ha.radius);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function processPlayerPendingActions() {
  const actions = player.consumePendingActions();
  for (const act of actions) {
    if (act.kind === 'boomerang_saber') {
      playerProjectiles.push(
        new BoomerangSaberProjectile(
          act.x,
          act.y,
          act.angle,
          act.damage,
          act.maxDist,
          act.speedMult,
          Boolean(act.isGold || activeSkillStats?.goldVisualParts?.saber)
        )
      );
    } else if (act.kind === 'light_wave') {
      playerProjectiles.push(
        new LightWaveProjectile(
          act.x,
          act.y,
          act.angle,
          act.damage,
          act.range,
          act.arcAngle || player.saberArcAngle,
          Boolean(act.isGold || activeSkillStats?.goldVisualParts?.saber)
        )
      );
    } else if (act.kind === 'evade_break_wave') {
      // ユニーク翼「五月の白い傘」：敵の攻撃を回避した時、基礎半径300pxの波動を発生しヒットした敵をブレイク
      const rad = 300 * player.getEffectiveAllAreaMult();
      effects.spawnRing(act.x, act.y, 16, rad, '#fbbf24', 7.5, 0.36);
      effects.spawnRing(act.x, act.y, 8, rad * 0.72, '#fffbeb', 4, 0.26);
      effects.spawnFloatingText(act.x, act.y - 52, 'BREAK WAVE', '#fde047', 1.15, 0.65);
      effects.audio.playPulse(false);
      const targets = getTargetableEnemies();
      const waveFx = createThrottledWaveEffects(3, 3);
      for (let ti = targets.length - 1; ti >= 0; ti--) {
        const t = targets[ti];
        if (!t || t === destructibleTarget || t.isBroken || t.state === 'stunned') continue;
        const dx = t.x - act.x;
        const dy = t.y - act.y;
        const reach = rad + (t.radius || 20);
        if (dx * dx + dy * dy <= reach * reach && typeof t.applyPostureDamage === 'function') {
          const br = t.applyPostureDamage(999999, waveFx, false);
          if (br && br.broke) stats.breaks += 1;
          if (br && br.executed && !isBossEntity(t) && t !== destructibleTarget) {
            const idx = mobs.indexOf(t);
            if (idx >= 0) mobs.splice(idx, 1);
            onMobDefeated(t);
          }
        }
      }
    } else if (act.kind === 'spawn_parry_barrier') {
      // ユニーク翼「アエギスヴェール」：Uターン時、パリィ判定を持つ短い弧の黄金バリアを2秒間設置（CD 3秒・最大1基）
      parryBarriers.length = 0;
      const dur = Math.max(0.5, act.duration || 2.0);
      const rad = Math.max(48, (player.shieldDrawRadius || 40) * 1.18);
      const bAngle = Number.isFinite(act.angle) ? act.angle : player.angle;
      const arcAngle = Math.PI * 0.48; // 約86°の短い弧状バリア
      parryBarriers.push({
        x: act.x,
        y: act.y,
        angle: bAngle,
        arcAngle,
        radius: rad,
        thickness: 13,
        life: dur,
        maxLife: dur,
        parriedMeleeIds: new Set(),
      });
      const fxX = act.x + Math.cos(bAngle) * rad;
      const fxY = act.y + Math.sin(bAngle) * rad;
      effects.spawnSparks(fxX, fxY, 10, {
        color: '#fde047',
        secondaryColor: '#fbbf24',
        speedMin: 80,
        speedMax: 220,
        angle: bAngle,
        spread: Math.PI * 0.9,
        lifeMin: 0.1,
        lifeMax: 0.22,
        length: 11,
        width: 2.4,
      });
      effects.spawnFloatingText(fxX, fxY - 26, 'AEGIS ARC', '#fde047', 0.88, 0.45);
    } else if (act.kind === 'spawn_mirage') {
      // CL-57-03 + ユニークミサイル「夕焼けの郵便受け」: 回避元位置にミラージュを4秒間出現（最大2 + mirageMaxAdd）
      const maxMirages = 2 + Math.max(0, Math.floor(activeSkillStats?.mirageMaxAdd || 0));
      while (mirages.length >= maxMirages) mirages.shift();
      mirages.push({
        x: act.x,
        y: act.y,
        angle: act.angle || player.angle,
        life: 4.0,
        maxLife: 4.0,
        meleeCd: 0.08,
        gun1Cd: 0.1,
        gun2Cd: 0.14,
        beamActive: false,
        beamEndX: act.x,
        beamEndY: act.y,
        beamWidth: 28,
        swingDir: 1,
      });
      effects.spawnRing(act.x, act.y, 12, 46, '#c084fc', 3, 0.24);
    } else if (act.kind === 'dodge_saber_attack') {
      // CL-57-01: 回避時セイバー装備中なら無消費で最も近い敵へ近接攻撃
      const nearest = findNearestEnemy();
      const atkAngle = nearest ? Math.atan2(nearest.y - act.y, nearest.x - act.x) : player.angle;
      const dmg = player.getEffectiveSaberDamage();
      if (player.boomerangSaber) {
        const isGoldSaber = Boolean(activeSkillStats?.goldVisualParts?.saber);
        playerProjectiles.push(
          new BoomerangSaberProjectile(act.x, act.y, atkAngle, dmg, player.saberRange * 2.5, player.meleeSpeedMult, isGoldSaber)
        );
        if (player.hasDualSaber()) {
          playerProjectiles.push(
            new BoomerangSaberProjectile(act.x, act.y, atkAngle + 0.08, player.getEffectiveDualSaberDamage(), player.saberRange * 2.5, player.meleeSpeedMult, true)
          );
        }
        effects.audio.playSaberSwing();
      } else {
        performInstantSaberSlash(act.x, act.y, atkAngle, dmg, 1.0, false);
        if (player.hasDualSaber()) {
          performInstantSaberSlash(act.x, act.y, atkAngle, player.getEffectiveDualSaberDamage(), 1.0, false, getDualSaberModStats(), true);
        }
      }
    } else if (act.kind === 'spawn_tornado') {
      const dmgPerTick = player.getEffectiveSaberDamage() * 0.5;
      const tickSpan = 0.28 / Math.max(0.25, player.meleeSpeedMult);
      // 同時竜巻数の上限を設けて高ランク乱戦時の負荷暴走を防止（古い竜巻から置き換え）
      if (hazards.length >= 6) hazards.shift();
      hazards.push(
        new TornadoHazard(
          act.x,
          act.y,
          player.saberRange * 0.72,
          dmgPerTick,
          tickSpan,
          3.2,
          Boolean(activeSkillStats?.goldVisualParts?.saber)
        )
      );
      effects.spawnFloatingText(act.x, act.y - 32, 'TORNADO', '#6ef7ff', 1.05, 0.6);
    } else if (act.kind === 'guard_explosion') {
      triggerPostureExplosion(act.x, act.y, 175, 22, '#ff9f43', 'GUARD BLAST');
    } else if (act.kind === 'parry_explosion') {
      triggerPostureExplosion(act.x, act.y, 195, 30, '#ffe066', 'PARRY BLAST');
    } else if (act.kind === 'break_assault') {
      // CL-58-01: 画面内のブレイクしているすべての敵へ超高速で順番に突撃（全体が約0.2秒以内で完了）
      const brokenTargets = getTargetableEnemies()
        .filter((t) => t.isBroken || t.state === 'stunned')
        .sort((a, b) => Math.hypot(a.x - act.x, a.y - act.y) - Math.hypot(b.x - act.x, b.y - act.y));
      if (brokenTargets.length > 0) {
        const stepDuration = Math.max(0.014, Math.min(0.036, 0.2 / brokenTargets.length));
        breakAssaultState = {
          queue: brokenTargets,
          baseDamage: act.baseDamage,
          currentTarget: null,
          startX: player.x,
          startY: player.y,
          stepTimer: 0,
          stepDuration,
          hitCount: 0,
          lastDirX: Math.cos(player.angle),
          lastDirY: Math.sin(player.angle),
          recoilTimer: 0,
          recoilVx: 0,
          recoilVy: 0,
        };
      }
    } else if (act.kind === 'charge_nova') {
      // CL-59-01: チャージノヴァ（チャネリング時間に応じた範囲・ダメージの円形近接攻撃）
      const mainMod = getMainModStats();
      const ratio = Math.max(0, Math.min(1, act.ratio || 0));
      const radius = act.radius || 80;
      const dmgMult = 0.80 + 11.20 * Math.pow(ratio, 1.35);
      const novaDmg = act.baseDamage * dmgMult;
      const effPosture = SABER_SPEC.postureDamage * (0.4 + 3.1 * ratio) * (mainMod.postureMore || 1);

      const isGoldNova = Boolean(activeSkillStats?.goldVisualParts?.saber);
      effects.spawnRing(act.x, act.y, 14, radius, isGoldNova || ratio >= 0.9 ? '#fbbf24' : '#ff8a3d', 8, 0.34);
      effects.spawnRing(act.x, act.y, 6, radius * 0.62, isGoldNova ? '#fef08a' : '#ffffff', 4, 0.22);
      effects.audio.playSaberSwing();
      if (ratio >= 0.95) {
        effects.spawnFloatingText(act.x, act.y - 44, 'MAX CHARGE NOVA', '#ffe066', 1.15, 0.65);
      }

      const novaDouble = player.meleeDoubleChancePct > 0 && Math.random() * 100 < player.meleeDoubleChancePct;
      const novaCritInfo =
        typeof NS.rollCriticalHit === 'function'
          ? NS.rollCriticalHit(activeSkillStats, SABER_SPEC.critChance ?? 7, { isMelee: true, modStats: mainMod })
          : { isCrit: false, mult: 1 };
      if (novaCritInfo.isCrit) {
        player.onPlayerCriticalHit(['physical'], effects);
      }
      const novaPostCritDmg = novaDmg * (novaDouble ? 2 : 1) * (novaCritInfo.isCrit ? novaCritInfo.mult : 1);
      if (novaCritInfo.isCrit) {
        effects.spawnFloatingText(act.x, act.y - 62, 'NOVA CRIT', '#ffe066', 1.22, 0.62);
      }

      const targets = getTargetableEnemies();
      let hitAny = false;
      for (let ti = targets.length - 1; ti >= 0; ti--) {
        const t = targets[ti];
        const dx = t.x - act.x;
        const dy = t.y - act.y;
        const reach = radius + t.radius;
        if (dx * dx + dy * dy > reach * reach) continue;
        hitAny = true;
        const finalRaw = applyModBreakBonus(novaPostCritDmg, t, mainMod);
        effects.audio.markNextHitCrit(Boolean(novaCritInfo.isCrit));
        let res;
        if (isBossEntity(t)) {
          res = t.takeDamage(finalRaw, effPosture, effects, true);
          if (res.broke) stats.breaks += 1;
        } else if (t === destructibleTarget) {
          res = destructibleTarget.takeDamage(finalRaw, effects);
          if (res.defeated) onTargetDestroyed(destructibleTarget);
        } else {
          res = t.takeDamage(finalRaw, effects, true);
          if (res.defeated) {
            const idx = mobs.indexOf(t);
            if (idx >= 0) mobs.splice(idx, 1);
            onMobDefeated(t);
          }
        }
        effects.audio.markNextHitCrit(false);
        player.onMeleeHitTarget(res?.finalDamage ?? finalRaw, t.x, t.y, effects);
        player.onAttackHitEnemy(effects);
        tryApplyAilmentsOnHit(t, res?.finalDamage ?? finalRaw, ['physical'], mainMod, novaPostCritDmg);
        triggerModSplit(t, res?.finalDamage ?? finalRaw, ['physical'], mainMod);
      }
      if (hitAny && ratio >= 0.7) {
        triggerHitstop(GAME_CONFIG.hitstopSaberHit);
      }
      // ゼファルクス二刀流：2本目の黄金チャージノヴァによる2ヒット目
      if (player.hasDualSaber()) {
        const dualMod = getDualSaberModStats();
        const dualBase = player.getEffectiveDualSaberDamage() * dmgMult;
        const dualDouble = player.meleeDoubleChancePct > 0 && Math.random() * 100 < player.meleeDoubleChancePct;
        const dualCrit =
          typeof NS.rollCriticalHit === 'function'
            ? NS.rollCriticalHit(activeSkillStats, SABER_SPEC.critChance ?? 7, { isMelee: true, modStats: dualMod })
            : { isCrit: false, mult: 1 };
        if (dualCrit.isCrit) player.onPlayerCriticalHit(['physical'], effects);
        const dualPostCrit = dualBase * (dualDouble ? 2 : 1) * (dualCrit.isCrit ? dualCrit.mult : 1);
        const dualPosture = SABER_SPEC.postureDamage * (0.4 + 3.1 * ratio) * (dualMod.postureMore || 1);
        effects.spawnRing(act.x, act.y, 10, radius * 1.06, '#fde047', 6, 0.36);
        const dualTargets = getTargetableEnemies();
        for (let ti = dualTargets.length - 1; ti >= 0; ti--) {
          const t = dualTargets[ti];
          const dx = t.x - act.x;
          const dy = t.y - act.y;
          const reach = radius + t.radius;
          if (dx * dx + dy * dy > reach * reach) continue;
          const finalRaw = applyModBreakBonus(dualPostCrit, t, dualMod);
          effects.audio.markNextHitCrit(Boolean(dualCrit.isCrit));
          let res;
          if (isBossEntity(t)) {
            res = t.takeDamage(finalRaw, dualPosture, effects, true);
            if (res.broke) stats.breaks += 1;
          } else if (t === destructibleTarget) {
            res = destructibleTarget.takeDamage(finalRaw, effects);
            if (res.defeated) onTargetDestroyed(destructibleTarget);
          } else {
            res = t.takeDamage(finalRaw, effects, true);
            if (res.defeated) {
              const idx = mobs.indexOf(t);
              if (idx >= 0) mobs.splice(idx, 1);
              onMobDefeated(t);
            }
          }
          effects.audio.markNextHitCrit(false);
          player.onMeleeHitTarget(res?.finalDamage ?? finalRaw, t.x, t.y, effects);
          player.onAttackHitEnemy(effects);
          tryApplyAilmentsOnHit(t, res?.finalDamage ?? finalRaw, ['physical'], dualMod, dualPostCrit);
          triggerModSplit(t, res?.finalDamage ?? finalRaw, ['physical'], dualMod);
        }
        if (activeSkillStats && activeSkillStats.chargeNovaLeavesHeatArea) {
          const heatDur = activeSkillStats.chargeNovaHeatDuration || 2.0;
          const heatRatio = activeSkillStats.chargeNovaHeatDpsRatio || 0.5;
          spawnDerivedHeatArea(act.x, act.y, radius, dualPostCrit, heatRatio, heatDur, dualMod);
        }
      }
      // SM-47: CL-61-04と共通処理で元の攻撃ダメージ（クリティカル適用後・ブレイク/状態異常/軽減前）の50%を毎秒熱ダメージとする熱エリアを生成
      if (activeSkillStats && activeSkillStats.chargeNovaLeavesHeatArea) {
        const heatDur = activeSkillStats.chargeNovaHeatDuration || 2.0;
        const heatRatio = activeSkillStats.chargeNovaHeatDpsRatio || 0.5;
        spawnDerivedHeatArea(act.x, act.y, radius, novaPostCritDmg, heatRatio, heatDur, mainMod);
      }
    } else if (act.kind === 'shadow_slash') {
      // CL-60-06: 範囲内の敵2体の背後にシャドウを出現させ、自機と同時に近接攻撃を行う（50%低下ダメージ）
      const shadowDmgMult = Math.max(0.1, 1 - (activeSkillStats?.shadowDamageLessPct || 0) / 100);
      const searchRange = Math.max(280, player.saberRange * 2.6);
      const targets = getTargetableEnemies()
        .map((t) => ({ t, d: Math.hypot(t.x - act.x, t.y - act.y) }))
        .filter((item) => item.d <= searchRange)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2);
      const pad = 28;
      for (const item of targets) {
        const t = item.t;
        const dirA = Math.atan2(t.y - act.y, t.x - act.x);
        const behindDist = t.radius + player.radius + 14;
        const sx = Math.max(pad, Math.min(GAME_CONFIG.arenaWidth - pad, t.x + Math.cos(dirA) * behindDist));
        const sy = Math.max(pad, Math.min(GAME_CONFIG.arenaHeight - pad, t.y + Math.sin(dirA) * behindDist));
        const slashAngle = Math.atan2(t.y - sy, t.x - sx);
        shadowVisuals.push({ x: sx, y: sy, angle: slashAngle, life: 0.32, maxLife: 0.32 });
        performInstantSaberSlash(sx, sy, slashAngle, act.damage, shadowDmgMult, true);
        if (player.hasDualSaber()) {
          performInstantSaberSlash(sx, sy, slashAngle, player.getEffectiveDualSaberDamage(), shadowDmgMult, true, getDualSaberModStats(), true);
        }
      }
    } else if (act.kind === 'fire_gun') {
      // ライフル：ロックオンやカーソルに関係なく最も近い敵を自動狙撃！
      // 余剰時間持ち越し＋1フレーム複数発射対応（60発/秒のフレーム上限を撤廃）
      const slot = act.slot || 1;
      const nearest = findNearestEnemy();
      if (!nearest) {
        if (slot === 2) player.sub2FireCooldown = 0;
        else player.subFireCooldown = 0;
        continue;
      }

      const subMod = act.modStats || (slot === 2 ? getSubModStats2() : getSubModStats());
      let curCd = slot === 2 ? player.sub2FireCooldown : player.subFireCooldown;
      let shotsThisFrame = 0;
      const maxShotsPerFrame = 12;

      while (curCd <= 0 && shotsThisFrame < maxShotsPerFrame) {
        const reloadRem = slot === 2 ? player.sub2ReloadTimer : player.subReloadTimer;
        if (reloadRem > 0) break;

        const targetNow = shotsThisFrame === 0 ? nearest : findNearestEnemy();
        if (!targetNow) {
          curCd = 0;
          break;
        }

        const aimAngle = Math.atan2(targetNow.y - player.y, targetNow.x - player.x);
        const sideOff = slot === 2 ? 0.22 : 0;

        let dmg = calculateDamage(activeSkillStats, act.config.damage, {
          weaponCategory: 'gun',
          subCategory: 'rifle',
          damageTypes: ['physical'],
          masterCharges: player.masterCharges,
        });
        // SM-164: 機銃発射時(ミサイル除く)現在EN15%消費→消費EN10ごとに機銃ダメ+10%上昇
        if (activeSkillStats && activeSkillStats.gunShotConsumeEnPct > 0 && !player.bloodMagic && player.energy > 0) {
          const consumedEn = player.energy * (activeSkillStats.gunShotConsumeEnPct / 100);
          player.energy = Math.max(0, player.energy - consumedEn);
          player.energyRegenDelayTimer = PLAYER_CONFIG.energyRegenDelay;
          dmg *= 1 + ((consumedEn / 10) * (activeSkillStats.gunShotEnDmgMorePer10 || 10)) / 100;
        }
        dmg *= subMod.damageMore || 1;

        const allProjSpdMult = evalBucket(1, activeSkillStats?.allProjectileSpeed, 0.3);
        const bulletSpeed =
          evalBucket(act.config.bulletSpeed || 980, activeSkillStats?.rifleBulletSpeed, 300) *
          allProjSpdMult *
          (subMod.bulletSpeedMore || 1);
        const maxAge =
          (act.config.bulletLifetime || 2.0) *
          evalBucket(1, activeSkillStats?.gunRange, 0.3) *
          (subMod.rangeMore || 1);
        const extraSkillProj =
          activeSkillStats &&
          activeSkillStats.gunExtraProjectileChancePct > 0 &&
          Math.random() * 100 < activeSkillStats.gunExtraProjectileChancePct
            ? 1
            : 0;
        const count = 1 + extraSkillProj + (subMod.extraProjectiles || 0);
        const effPosture = (act.config.postureDamage ?? 0.8) * (subMod.postureMore || 1);
        const bulletRad = 5 * (subMod.areaMore || 1);

        // 1フレーム内の複数発射時、発射時刻の超過分だけ前方に配置して途切れない弾列にする
        const leadDist = Math.min(80, Math.max(0, -curCd) * bulletSpeed);
        const muzzleX = player.x + Math.cos(aimAngle + sideOff) * (player.radius + 8) + Math.cos(aimAngle) * leadDist;
        const muzzleY = player.y + Math.sin(aimAngle + sideOff) * (player.radius + 8) + Math.sin(aimAngle) * leadDist;

        for (let k = 0; k < count; k++) {
          const fan = count > 1 ? (k - (count - 1) / 2) * 0.085 : 0;
          const spread = (Math.random() - 0.5) * 0.04;
          playerProjectiles.push(
            new PlayerGunBullet(muzzleX, muzzleY, aimAngle + spread + fan, dmg, {
              speed: bulletSpeed,
              maxAge,
              radius: bulletRad,
              pierce: Boolean((activeSkillStats && activeSkillStats.riflePierce) || subMod.pierce),
              wallBounce: Boolean(activeSkillStats && activeSkillStats.rifleWallBounce),
              bounceDmgMorePct: activeSkillStats?.rifleBounceDmgMorePct || 0,
              bounceSpeedMorePct: activeSkillStats?.rifleBounceSpeedMorePct || 0,
              isGold: Boolean(activeSkillStats?.goldVisualParts?.rifle),
              postureDamage: effPosture,
              ailmentBonusPct: subMod.ailmentChanceAddPct || 0,
              modStats: subMod,
            })
          );
        }

        if (shotsThisFrame === 0) {
          effects.spawnShellCasing(muzzleX, muzzleY, aimAngle);
          effects.audio.playGunFire();
        }

        player.consumeSubAmmo(1, effects, slot);
        player.onGunFired(1);
        const stepCd = Math.max(
          0.0014,
          (act.config.fireInterval || 0.11) / player.getEffectiveGunSpeedMult(subMod)
        );
        curCd += stepCd;
        shotsThisFrame += 1;
      }

      if (slot === 2) player.sub2FireCooldown = Math.max(0, curCd);
      else player.subFireCooldown = Math.max(0, curCd);
    } else if (act.kind === 'fire_missile_pod') {
      // ミサイル：機銃カテゴリ + 爆破ダメージ（多重ロックオン + 装着MOD乗算反映・枠1/枠2対応）
      const slot = act.slot || 1;
      const subMod = act.modStats || (slot === 2 ? getSubModStats2() : getSubModStats());
      const effLockRange =
        evalBucket(act.config.lockRange, activeSkillStats?.gunRange, 150) *
        (subMod.rangeMore || 1);
      const candidates = getTargetableEnemies()
        .map((t) => ({ t, d: Math.hypot(t.x - player.x, t.y - player.y) }))
        .filter((item) => item.d <= effLockRange)
        .sort((a, b) => a.d - b.d);
      if (candidates.length === 0) {
        continue;
      }

      const curAmmo = slot === 2 ? player.sub2Ammo : player.subAmmo;
      const baseSalvo = Math.max(1, curAmmo);
      const extraSkillProj =
        activeSkillStats &&
        activeSkillStats.gunExtraProjectileChancePct > 0 &&
        Math.random() * 100 < activeSkillStats.gunExtraProjectileChancePct
          ? 1
          : 0;
      const totalSalvo = baseSalvo + extraSkillProj + (subMod.extraProjectiles || 0);

      player.consumeSubAmmo(baseSalvo, effects, slot);
      // ミサイルはマガジン一斉発射ごとに発射1回としてカウントする
      player.onGunFired(1);
      const mStepCd = Math.max(0.015, (act.config.fireInterval || 0.35) / player.getEffectiveGunSpeedMult(subMod));
      if (slot === 2) player.sub2FireCooldown = Math.max(0, player.sub2FireCooldown + mStepCd);
      else player.subFireCooldown = Math.max(0, player.subFireCooldown + mStepCd);

      let dmg = calculateDamage(activeSkillStats, act.config.damage, {
        weaponCategory: 'gun',
        subCategory: 'missile',
        damageTypes: ['explosive'],
        masterCharges: player.masterCharges,
      });
      dmg *= subMod.damageMore || 1;

      const turnRate = evalBucket(act.config.turnRate || 6.2, activeSkillStats?.missileHoming, 2.0);
      const blastRadius =
        evalBucket(act.config.blastRadius || 56, activeSkillStats?.gunArea, 20) *
        player.getEffectiveAllAreaMult() *
        (subMod.areaMore || 1);
      const effPosture = (act.config.postureDamage ?? 4.0) * (subMod.postureMore || 1);

      const allProjSpdMult = evalBucket(1, activeSkillStats?.allProjectileSpeed, 0.3) * (subMod.bulletSpeedMore || 1);
      const seekRange = Math.round(effLockRange * 0.78);
      // マガジン増加時も発射扇角の上限を前方 ±0.85 rad (約±49°) に収め、全弾が前方索敵角(±75°)内から目標を捕捉できるようにする
      const halfSpread = totalSalvo > 1 ? Math.min(0.85, ((totalSalvo - 1) / 2) * 0.28) : 0;
      for (let idx = 0; idx < totalSalvo; idx++) {
        // 敵が1体なら全弾（5発＋追加分）同じ敵をロックオン！複数体なら均等割り当て
        const target = candidates[idx % candidates.length].t;
        const aimToTarget = Math.atan2(target.y - player.y, target.x - player.x);
        const fan = totalSalvo > 1 ? -halfSpread + (idx / (totalSalvo - 1)) * (halfSpread * 2) : 0;
        playerProjectiles.push(
          new PlayerMissile(player.x, player.y, aimToTarget + fan, target, dmg, {
            speedMult: allProjSpdMult,
            turnRate,
            seekRange,
            blastRadius,
            postureDamage: effPosture,
            modStats: subMod,
            isGold: Boolean(activeSkillStats?.goldVisualParts?.missile),
          })
        );
      }
      effects.playMissileLaunch(player.x, player.y, player.angle);
    } else if (act.kind === 'fire_pulse') {
      // パルス：機銃カテゴリ + 電磁ダメージ（範囲内に敵がいれば自動発射 + 余剰時間持ち越し＆複数発射対応）
      const slot = act.slot || 1;
      const subMod = act.modStats || (slot === 2 ? getSubModStats2() : getSubModStats());
      let curCd = slot === 2 ? player.sub2FireCooldown : player.subFireCooldown;
      let shotsThisFrame = 0;
      const maxPulsePerFrame = 6;

      while (curCd <= 0 && shotsThisFrame < maxPulsePerFrame) {
        const reloadRem = slot === 2 ? player.sub2ReloadTimer : player.subReloadTimer;
        if (reloadRem > 0) break;

        // ユニークパルス「メギドロン」：この武器の弾丸が残り1の時、この武器のダメージ200%上昇
        const curAmmoBeforeFire = slot === 2 ? player.sub2Ammo : player.subAmmo;
        const isLastRoundProc = Boolean(act.config.lastRoundDmgMorePct > 0 && curAmmoBeforeFire === 1);
        const lastRoundMult = isLastRoundProc ? 1 + act.config.lastRoundDmgMorePct / 100 : 1;
        // SM-164: パルス発射時、現在ENの15%を消費し、消費EN10ごとに機銃ダメ10%上昇（ミサイルは対象外）
        if (activeSkillStats && activeSkillStats.gunShotConsumeEnPct > 0 && !player.bloodMagic && player.energy > 0) {
          const enMult = 1 + (((player.energy * (activeSkillStats.gunShotConsumeEnPct / 100)) / 10) * (activeSkillStats.gunShotEnDmgMorePer10 || 10)) / 100;
          const previewHit = triggerPulseWave(act.x, act.y, act.config, false, subMod, {
            damageMult: enMult * lastRoundMult,
            isGold: isLastRoundProc,
          });
          if (!previewHit) {
            curCd = 0;
            break;
          }
          const consumedEn = player.energy * (activeSkillStats.gunShotConsumeEnPct / 100);
          player.energy = Math.max(0, player.energy - consumedEn);
          player.energyRegenDelayTimer = PLAYER_CONFIG.energyRegenDelay;
        } else {
          const fired = triggerPulseWave(act.x, act.y, act.config, false, subMod, {
            damageMult: lastRoundMult,
            isGold: isLastRoundProc,
          });
          if (!fired) {
            curCd = 0;
            break;
          }
        }
        if (isLastRoundProc && shotsThisFrame === 0) {
          effects.spawnFloatingText(act.x, act.y - 46, 'FINAL PULSE +200%!', '#fde047', 1.05, 0.6);
        }

        player.consumeSubAmmo(1, effects, slot);
        player.onGunFired(1);
        const pStepCd = Math.max(
          0.004,
          (act.config.fireInterval || 0.55) / player.getEffectiveGunSpeedMult(subMod)
        );
        curCd += pStepCd;
        shotsThisFrame += 1;

        // MODマルチショット：追加パルスをわずかな遅延で発生
        for (let m = 0; m < (subMod.extraProjectiles || 0); m++) {
          delayedPulses.push({ timer: 0.1 + m * 0.08, config: act.config, modStats: subMod });
        }
        // CL-28-05: 追加弾確率 → 短い遅延で追加パルス
        if (
          activeSkillStats &&
          activeSkillStats.gunExtraProjectileChancePct > 0 &&
          Math.random() * 100 < activeSkillStats.gunExtraProjectileChancePct
        ) {
          delayedPulses.push({ timer: 0.12, config: act.config, modStats: subMod });
        }
        // CL-23-01: 20%の確率でパルスが再発生
        if (
          activeSkillStats &&
          activeSkillStats.pulseEchoChancePct > 0 &&
          Math.random() * 100 < activeSkillStats.pulseEchoChancePct
        ) {
          delayedPulses.push({ timer: 0.28, config: act.config, modStats: subMod });
        }
      }

      if (slot === 2) player.sub2FireCooldown = Math.max(0, curCd);
      else player.subFireCooldown = Math.max(0, curCd);
    } else if (act.kind === 'melee_magazine_discharge') {
      // SM-09 (スターゲイザー): 近接攻撃ヒット時、マガジン内のすべての弾を放射状に放出する（放出は発射ではない）
      const count = Math.max(0, Math.floor(act.count || 0));
      const cfg = act.config;
      const subMod = act.modStats || (act.slot === 2 ? getSubModStats2() : getSubModStats());
      if (count <= 0 || !cfg) continue;

      effects.spawnRing(act.x, act.y, 14, 90, '#ffe066', 4, 0.22);
      effects.spawnFloatingText(act.x, act.y - 42, `DISCHARGE x${count}!`, '#ffe066', 0.95, 0.6);

      if (cfg.id === 'rifle') {
        let dmg = calculateDamage(activeSkillStats, cfg.damage, {
          weaponCategory: 'gun',
          subCategory: 'rifle',
          damageTypes: ['physical'],
          masterCharges: player.masterCharges,
        });
        dmg *= subMod.damageMore || 1;
        const allProjSpdMult = evalBucket(1, activeSkillStats?.allProjectileSpeed, 0.3);
        const bulletSpeed =
          evalBucket(cfg.bulletSpeed || 980, activeSkillStats?.rifleBulletSpeed, 300) *
          allProjSpdMult *
          (subMod.bulletSpeedMore || 1);
        const maxAge =
          (cfg.bulletLifetime || 2.0) *
          evalBucket(1, activeSkillStats?.gunRange, 0.3) *
          (subMod.rangeMore || 1);
        const effPosture = (cfg.postureDamage ?? 0.8) * (subMod.postureMore || 1);
        const bulletRad = 5 * (subMod.areaMore || 1);
        const baseA = act.baseAngle || 0;
        for (let k = 0; k < count; k++) {
          const a = baseA + (k / count) * Math.PI * 2;
          const mx = act.x + Math.cos(a) * (player.radius + 6);
          const my = act.y + Math.sin(a) * (player.radius + 6);
          playerProjectiles.push(
            new PlayerGunBullet(mx, my, a, dmg, {
              speed: bulletSpeed,
              maxAge,
              radius: bulletRad,
              pierce: Boolean((activeSkillStats && activeSkillStats.riflePierce) || subMod.pierce),
              wallBounce: Boolean(activeSkillStats && activeSkillStats.rifleWallBounce),
              bounceDmgMorePct: activeSkillStats?.rifleBounceDmgMorePct || 0,
              bounceSpeedMorePct: activeSkillStats?.rifleBounceSpeedMorePct || 0,
              isGold: Boolean(activeSkillStats?.goldVisualParts?.rifle),
              postureDamage: effPosture,
              ailmentBonusPct: subMod.ailmentChanceAddPct || 0,
              modStats: subMod,
            })
          );
        }
        effects.spawnShellCasing(act.x, act.y, baseA);
        effects.spawnShellCasing(act.x, act.y, baseA + 2.1);
        effects.audio.playGunFire();
      } else if (cfg.id === 'missile_pod') {
        let dmg = calculateDamage(activeSkillStats, cfg.damage, {
          weaponCategory: 'gun',
          subCategory: 'missile',
          damageTypes: ['explosive'],
          masterCharges: player.masterCharges,
        });
        dmg *= subMod.damageMore || 1;
        const turnRate = evalBucket(cfg.turnRate || 6.2, activeSkillStats?.missileHoming, 2.0);
        const blastRadius =
          evalBucket(cfg.blastRadius || 56, activeSkillStats?.gunArea, 20) *
          player.getEffectiveAllAreaMult() *
          (subMod.areaMore || 1);
        const effPosture = (cfg.postureDamage ?? 4.0) * (subMod.postureMore || 1);
        const effLockRange =
          evalBucket(cfg.lockRange || 440, activeSkillStats?.gunRange, 150) *
          (subMod.rangeMore || 1);
        const seekRange = Math.round(effLockRange * 0.78);
        const allProjSpdMult = evalBucket(1, activeSkillStats?.allProjectileSpeed, 0.3) * (subMod.bulletSpeedMore || 1);
        const baseA = act.baseAngle || 0;
        for (let k = 0; k < count; k++) {
          const a = baseA + (k / count) * Math.PI * 2;
          playerProjectiles.push(
            new PlayerMissile(act.x, act.y, a, null, dmg, {
              speedMult: allProjSpdMult,
              turnRate,
              seekRange,
              blastRadius,
              postureDamage: effPosture,
              modStats: subMod,
              isGold: Boolean(activeSkillStats?.goldVisualParts?.missile),
            })
          );
        }
        effects.playMissileLaunch(act.x, act.y, act.baseAngle || 0);
      } else if (cfg.id === 'pulse_emitter') {
        // パルスマガジン残弾分を高速連続放出（発射扱いではないためトリガーハッピー非発動）
        const capped = Math.min(count, 20);
        triggerPulseWave(act.x, act.y, cfg, true, subMod);
        for (let k = 1; k < capped; k++) {
          delayedPulses.push({
            timer: k * 0.055,
            config: cfg,
            modStats: subMod,
          });
        }
      }
    }
  }
}

/**
 * パリィされたミサイルの誘爆処理：
 * ・周囲のミサイルへ遅延付きで連鎖誘爆を伝播
 * ・爆発範囲にボス本体がいればライフ＆体幹にダメージ
 */
function detonateMissile(missile) {
  missile.alive = false;
  const isUberCore = Boolean(missile.isUberCore);
  const blastRad = isUberCore ? 270 : MISSILE_CONFIG.blastBossRadius;
  effects.playMissileChainExplosion(
    missile.x,
    missile.y,
    missile.chainDepth,
    blastRad
  );
  if (isUberCore) {
    effects.spawnRing(missile.x, missile.y, 18, blastRad, '#ffe066', 6, 0.34);
    effects.spawnFloatingText(missile.x, missile.y - 36, 'CORE DETONATION', '#fef08a', 1.2, 0.72);
    // UBERコアミサイルパリィ誘爆：周囲の敵弾も一掃し、周囲のミサイルへ広域連鎖
    for (const other of bullets) {
      if (other === missile || !other.alive) continue;
      const d = Math.hypot(other.x - missile.x, other.y - missile.y);
      if (d <= blastRad) {
        if (other.kind === 'missile' && !other.detonating) {
          other.triggerChainDetonation(0.04, missile.chainDepth + 1);
        } else if (other.owner === 'enemy') {
          other.alive = false;
          effects.spawnSparks(other.x, other.y, 4, { color: '#ffe066', speedMin: 60, speedMax: 160, lifeMin: 0.08, lifeMax: 0.18 });
        }
      }
    }
  }

  // 周囲のミサイルへ連鎖伝播
  const chainRadSq = MISSILE_CONFIG.chainRadius * MISSILE_CONFIG.chainRadius;
  for (const other of bullets) {
    if (other === missile || !other.alive || other.kind !== 'missile' || other.detonating) {
      continue;
    }
    const dx = other.x - missile.x;
    const dy = other.y - missile.y;
    if (dx * dx + dy * dy <= chainRadSq) {
      other.triggerChainDetonation(MISSILE_CONFIG.chainDelay, missile.chainDepth + 1);
    }
  }

  // 誘爆が敵・ターゲット・ボス本体に当たればダメージ
  const detonateDmg =
    calculateDamage(activeSkillStats, MISSILE_CONFIG.chainBossHpDamage, {
      weaponCategory: 'detonatedMissile',
      damageTypes: ['explosive'],
      masterCharges: player.masterCharges,
    }) * (isUberCore ? 2.6 : 1);
  const detonatePosture = MISSILE_CONFIG.chainBossPostureDamage * (isUberCore ? 4.2 : 1);
  const bossHitRad = isUberCore ? 360 : MISSILE_CONFIG.blastBossRadius;

  if (stagePhase === 'boss_fight' && boss.hp > 0) {
    for (const bu of getBossUnits()) {
      const distToBoss = Math.hypot(bu.x - missile.x, bu.y - missile.y);
      if (distToBoss <= bossHitRad + bu.radius) {
        const res = bu.takeDamage(
          detonateDmg,
          detonatePosture,
          effects,
          false
        );
        tryApplyAilmentsOnHit(bu, res.finalDamage ?? detonateDmg, ['explosive'], null, detonateDmg);
        if (res.broke || res.executed) {
          if (res.broke) stats.breaks += 1;
          triggerHitstop(GAME_CONFIG.hitstopBreak);
        } else {
          triggerHitstop(GAME_CONFIG.hitstopSaberHit);
        }
      }
    }
  } else if (stagePhase === 'mobs') {
    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      if (m.alive && Math.hypot(m.x - missile.x, m.y - missile.y) <= MISSILE_CONFIG.blastBossRadius + m.radius) {
        const res = m.takeDamage(detonateDmg, effects, false);
        if (res.defeated) {
          mobs.splice(i, 1);
          onMobDefeated(m);
        } else {
          tryApplyAilmentsOnHit(m, res.finalDamage ?? detonateDmg, ['explosive'], null, detonateDmg);
        }
      }
    }
    if (
      destructibleTarget &&
      destructibleTarget.alive &&
      Math.hypot(destructibleTarget.x - missile.x, destructibleTarget.y - missile.y) <=
        MISSILE_CONFIG.blastBossRadius + destructibleTarget.radius
    ) {
      const res = destructibleTarget.takeDamage(detonateDmg, effects);
      if (res.defeated) onTargetDestroyed(destructibleTarget);
      else tryApplyAilmentsOnHit(destructibleTarget, res.finalDamage ?? detonateDmg, ['explosive'], null, detonateDmg);
    }
  }
  if (
    randomEventState.anomalyElite &&
    randomEventState.anomalyElite.alive &&
    Math.hypot(randomEventState.anomalyElite.x - missile.x, randomEventState.anomalyElite.y - missile.y) <=
      MISSILE_CONFIG.blastBossRadius + randomEventState.anomalyElite.radius
  ) {
    const elite = randomEventState.anomalyElite;
    const res = elite.takeDamage(detonateDmg, effects, false);
    if (res.defeated) onAnomalyEliteDefeated(elite);
    else tryApplyAilmentsOnHit(elite, res.finalDamage ?? detonateDmg, ['explosive'], null, detonateDmg);
  }
}

function updateCombat(dt, padInput) {
  elapsedTime += dt;
  focusPulseTime += dt;

  // 1. フォーカスモード：一度ロックしたターゲットは生存中は絶対に切り替えない
  if (focusMode) {
    if (!isTargetAlive(lockedTarget)) {
      lockedTarget = findNearestEnemy();
    }
  } else {
    lockedTarget = null;
  }

  // 2. キーボード・マウス ＋ ゲームパッド入力の統合（キーコンフィグ対応）
  const kb = userSettings.keybinds || DEFAULT_KEYBINDS;
  const keyMoveX = (keys.has(kb.moveRight) ? 1 : 0) - (keys.has(kb.moveLeft) ? 1 : 0);
  const keyMoveY = (keys.has(kb.moveDown) ? 1 : 0) - (keys.has(kb.moveUp) ? 1 : 0);
  const moveX = Math.abs(padInput.moveX) > 0.01 ? padInput.moveX : keyMoveX;
  const moveY = Math.abs(padInput.moveY) > 0.01 ? padInput.moveY : keyMoveY;

  let aimX = inputState.mouseX;
  let aimY = inputState.mouseY;
  if (lockedTarget) {
    aimX = lockedTarget.x;
    aimY = lockedTarget.y;
  } else if (inputState.useStickAim) {
    aimX = player.x + Math.cos(inputState.stickAimAngle) * 180;
    aimY = player.y + Math.sin(inputState.stickAimAngle) * 180;
  }

  const keySubHeld = keys.has(kb.subWeapon) || (kb.subWeaponAlt ? keys.has(kb.subWeaponAlt) : false);
  const keyAttackHeld = kb.attackKey ? keys.has(kb.attackKey) : false;
  const keyGuardHeld = kb.guardKey ? keys.has(kb.guardKey) : false;
  const frameInput = {
    moveX,
    moveY,
    mouseX: inputState.mouseX,
    mouseY: inputState.mouseY,
    aimX,
    aimY,
    dodgePressed: inputState.dodgePressed || padInput.dodgePressed,
    saberPressed: inputState.saberPressed || padInput.saberPressed,
    saberHeld: inputState.saberHeld || padInput.saberHeld || keyAttackHeld,
    shieldPressed: inputState.shieldPressed || padInput.shieldPressed,
    shieldHeld: inputState.shieldHeld || padInput.shieldHeld || keyGuardHeld,
    healPressed: inputState.healPressed || padInput.healPressed,
    subWeaponPressed: inputState.subWeaponPressed || padInput.subWeaponPressed,
    subWeaponHeld: keySubHeld || padInput.subWeaponHeld,
  };
  inputState.dodgePressed = false;
  inputState.saberPressed = false;
  inputState.shieldPressed = false;
  inputState.healPressed = false;
  inputState.subWeaponPressed = false;

  // 3. プレイヤー更新＆スキル・サブ装備アクション処理
  if (breakWaveCooldown > 0) breakWaveCooldown = Math.max(0, breakWaveCooldown - dt);
  player.update(dt, frameInput, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, effects);
  processPlayerPendingActions();
  updateBreakAssault(dt);
  for (let i = shadowVisuals.length - 1; i >= 0; i--) {
    shadowVisuals[i].life -= dt;
    if (shadowVisuals[i].life <= 0) shadowVisuals.splice(i, 1);
  }

  // 4. ステージフェーズごとの敵更新（オーバードライブ発動中は敵の行動速度が段階的に狂暴化）
  const odSpeedMult =
    randomEventState.overdriveStacks >= 2 ? 1.38 : randomEventState.overdriveActive ? 1.22 : 1.0;
  const keySpeedMult = activeDiffScaling ? activeDiffScaling.enemySpeedMult || 1.0 : 1.0;
  const enemyDt = dt * odSpeedMult * keySpeedMult;
  updateRandomEvents(dt, enemyDt);

  if (stagePhase === 'mobs') {
    mobSpawnTimer -= enemyDt;
    const aliveCount = mobs.filter((m) => m.alive).length;
    const extra = activeDiffScaling ? activeDiffScaling.extraConcurrentMobs : 0;
    const intervalScale = activeDiffScaling ? activeDiffScaling.spawnIntervalScale : 1;
    const burst = activeDiffScaling ? activeDiffScaling.spawnBurstCount : 1;

    const spawnBurst = (count) => {
      for (let k = 0; k < count; k++) spawnMob();
    };

    if (isAnnihilationMission(currentMission)) {
      const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
      const cap = getAnnihilationMobCap();
      if (activeRank === 0) {
        // ランク0（通常）：初期装備で戦いやすい控えめな湧き＆上限6体
        if (aliveCount < 2) mobSpawnTimer = Math.min(mobSpawnTimer, 0.35);
        if (mobSpawnTimer <= 0 && aliveCount < cap && stageProgress < 100) {
          spawnBurst(aliveCount <= 3 ? 2 : 1);
          mobSpawnTimer = 1.35;
        }
      } else {
        // ランク1以降：全ミッション中もっとも多く湧く大群戦！少ない時は即補充
        if (aliveCount < 4) mobSpawnTimer = Math.min(mobSpawnTimer, 0.22);
        if (mobSpawnTimer <= 0 && stageProgress < 100) {
          const annihBurst = Math.max(2, Math.round(burst * 1.6));
          spawnBurst(annihBurst);
          mobSpawnTimer = Math.max(0.22, 0.9 * intervalScale);
        }
      }
    } else if (isDestructionMission(currentMission)) {
      // M4（破壊）：雑魚は控えめ（ターゲット破壊に集中できる密度）
      const m4Cap = getNonAnnihilationMobCap();
      if ((aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < m4Cap)) && targetsDestroyed < TARGETS_GOAL) {
        spawnBurst(Math.min(2, burst));
        mobSpawnTimer = Math.max(0.75, 2.05 * Math.max(0.45, intervalScale));
      }
      if (!destructibleTarget && targetsDestroyed < TARGETS_GOAL) {
        targetRespawnTimer -= dt;
        if (targetRespawnTimer <= 0) {
          spawnDestructibleTarget();
        }
      }
    } else if (isSurvivalMission(currentMission)) {
      // M7（耐久）：四方弾幕が主役のため雑魚上限と湧き頻度をさらに抑制
      updateSurvivalBarrage(dt);
      const m7Cap = Math.min(4, getNonAnnihilationMobCap());
      if (aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < m7Cap)) {
        spawnBurst(1);
        mobSpawnTimer = Math.max(1.2, 2.5 * Math.max(0.55, intervalScale));
      }
    } else if (isCaptureMission(currentMission)) {
      // M9（占領）：円内の攻防に集中できるよう雑魚上限と湧き頻度をさらに抑制
      updateCaptureMission(dt);
      const m9Cap = Math.min(5, getNonAnnihilationMobCap());
      if ((aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < m9Cap)) && zonesCaptured < CAPTURE_GOAL) {
        spawnBurst(1);
        mobSpawnTimer = Math.max(1.15, 2.4 * Math.max(0.55, intervalScale));
      }
    } else {
      // ボス前哨戦ウェーブ：控えめな密度
      const waveCap = getNonAnnihilationMobCap();
      if ((aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < waveCap)) && stageProgress < 100) {
        spawnBurst(Math.min(2, burst));
        mobSpawnTimer = Math.max(0.7, 1.85 * Math.max(0.45, intervalScale));
      }
    }

    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      m.update(enemyDt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
      if (m.alive) {
        tickEntityBodyBump(m, dt, false);
        resolveBodySeparationWith(m, false);
      } else {
        mobs.splice(i, 1);
      }
    }
    if (destructibleTarget && destructibleTarget.alive) {
      destructibleTarget.update(enemyDt);
      tickEntityBodyBump(destructibleTarget, dt, true);
      resolveBodySeparationWith(destructibleTarget, true);
    }
  } else if (stagePhase === 'boss_warning') {
    if (bossWarningAlertDelay > 0) {
      bossWarningAlertDelay -= dt;
      if (bossWarningAlertDelay <= 0) {
        bossWarningAlertDelay = 0;
        effects.playBossWarning();
      }
    }
    bossWarningTimer -= dt;
    if (bossWarningTimer <= 0) {
      stagePhase = 'boss_entering';
      pushCockpitCall('HT-09 // HOSTILE DETECTED', '#ff6b4a', 'warn');
      const entryOff = Math.max(140, (boss.radius || 52) + 80);
      boss.startEntrance(
        GAME_CONFIG.arenaWidth + entryOff,
        GAME_CONFIG.arenaHeight * 0.5,
        GAME_CONFIG.enemyStartX,
        GAME_CONFIG.enemyStartY
      );
    }
  } else if (stagePhase === 'boss_entering') {
    boss.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
    for (const bu of getBossUnits()) {
      tickEntityBodyBump(bu, dt, true);
      resolveBodySeparationWith(bu, true);
    }
    if (boss.state !== 'entering') {
      stagePhase = 'boss_fight';
      if (!isTrainingMode) {
        if (!showBossBattleLine(currentMission, 'enter', 6.2)) {
          triggerHt09Subtitle('bossEngage', null, 1, 4.8);
        }
      }
    }
  } else if (stagePhase === 'boss_fight') {
    boss.update(enemyDt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
    for (const bu of getBossUnits()) {
      tickEntityBodyBump(bu, dt, true);
      resolveBodySeparationWith(bu, true);
    }
  }

  // 5. プレイヤー斬撃 vs 全アクティブ敵
  const rollMeleeCrit = (baseDmg, target, hitAngle, modStats = null) => {
    let dmg = baseDmg;
    let isCrit = false;
    if (player.meleeDoubleChancePct > 0 && Math.random() * 100 < player.meleeDoubleChancePct) {
      dmg *= 2;
      isCrit = true;
    }
    const rolled = rollHitCrit(dmg, SABER_SPEC.critChance ?? 7, target, hitAngle, modStats, true, ['physical']);
    return { dmg: rolled.dmg, isCrit: isCrit || rolled.isCrit };
  };

  const saberBoxes = player.getActiveSaberHitboxes();
  if (saberBoxes.length > 0) {
    const defaultMainMod = getMainModStats();
    for (const saber of saberBoxes) {
      const mainMod = saber.modStats || defaultMainMod;
      const effSaberPosture = SABER_SPEC.postureDamage * (mainMod.postureMore || 1);
      // ゼファルクス二刀流で1本目と2本目が互いにヒット済みIDを上書きしないよう記録フィールドを分離（厳密に2ヒット）
      const swingHitKey = saber.isSecondSaber ? 'lastHitDualSaberSwingId' : 'lastHitSaberSwingId';
      if (stagePhase === 'mobs') {
        for (let i = mobs.length - 1; i >= 0; i--) {
          const m = mobs[i];
          if (!m.alive || m[swingHitKey] === saber.swingId) continue;
          if (
            sectorIntersectsCircle(
              saber.x,
              saber.y,
              saber.angle,
              saber.arcAngle,
              saber.range,
              m.x,
              m.y,
              m.radius
            )
          ) {
            m[swingHitKey] = saber.swingId;
            const rolled = rollMeleeCrit(saber.damage, m, saber.angle, mainMod);
            const hitDmg = applyModBreakBonus(rolled.dmg, m, mainMod);
            const res = m.takeDamage(hitDmg, effects, true);
            player.onMeleeHitTarget(res.finalDamage ?? hitDmg, m.x, m.y, effects);
            player.onAttackHitEnemy(effects);
            tryApplyAilmentsOnHit(m, res.finalDamage ?? hitDmg, ['physical'], mainMod, rolled.dmg);
            triggerModSplit(m, res.finalDamage ?? hitDmg, ['physical'], mainMod);
            triggerHitstop(
              res.isStunCrit || res.executed || rolled.isCrit
                ? GAME_CONFIG.hitstopSaberBreakHit
                : GAME_CONFIG.hitstopSaberHit
            );
            if (res.defeated) {
              mobs.splice(i, 1);
              onMobDefeated(m);
              if (stagePhase !== 'mobs' || gameState !== 'playing') break;
            }
          }
        }
        if (
          destructibleTarget &&
          destructibleTarget.alive &&
          destructibleTarget[swingHitKey] !== saber.swingId &&
          sectorIntersectsCircle(
            saber.x,
            saber.y,
            saber.angle,
            saber.arcAngle,
            saber.range,
            destructibleTarget.x,
            destructibleTarget.y,
            destructibleTarget.radius
          )
        ) {
          const tgt = destructibleTarget;
          tgt[swingHitKey] = saber.swingId;
          const rolled = rollMeleeCrit(saber.damage, tgt, saber.angle, mainMod);
          const res = tgt.takeDamage(rolled.dmg, effects);
          player.onMeleeHitTarget(res.finalDamage ?? rolled.dmg, tgt.x, tgt.y, effects);
          player.onAttackHitEnemy(effects);
          tryApplyAilmentsOnHit(tgt, res.finalDamage ?? rolled.dmg, ['physical'], mainMod, rolled.dmg);
          triggerModSplit(tgt, res.finalDamage ?? rolled.dmg, ['physical'], mainMod);
          triggerHitstop(GAME_CONFIG.hitstopSaberHit);
          if (res.defeated) onTargetDestroyed(tgt);
        }
      } else if (stagePhase === 'boss_fight') {
        for (const bu of getBossUnits()) {
          if (bu[swingHitKey] === saber.swingId) continue;
          if (
            sectorIntersectsCircle(
              saber.x,
              saber.y,
              saber.angle,
              saber.arcAngle,
              saber.range,
              bu.x,
              bu.y,
              bu.radius
            )
          ) {
            bu[swingHitKey] = saber.swingId;
            const rolled = rollMeleeCrit(saber.damage, bu, saber.angle, mainMod);
            const hitDmg = applyModBreakBonus(rolled.dmg, bu, mainMod);
            const res = bu.takeDamage(hitDmg, effSaberPosture, effects, true);
            player.onMeleeHitTarget(res.finalDamage ?? hitDmg, bu.x, bu.y, effects);
            player.onAttackHitEnemy(effects);
            tryApplyAilmentsOnHit(bu, res.finalDamage ?? hitDmg, ['physical'], mainMod, rolled.dmg);
            triggerModSplit(bu, res.finalDamage ?? hitDmg, ['physical'], mainMod);
            if (res.broke || res.executed) {
              if (res.broke) stats.breaks += 1;
              triggerHitstop(GAME_CONFIG.hitstopBreak);
            } else {
              triggerHitstop(
                res.isBreakCrit || rolled.isCrit
                  ? GAME_CONFIG.hitstopSaberBreakHit
                  : GAME_CONFIG.hitstopSaberHit
              );
            }
          }
        }
      }
      // 乱入エリート機へのセイバー斬撃判定
      if (
        randomEventState.anomalyElite &&
        randomEventState.anomalyElite.alive &&
        randomEventState.anomalyElite[swingHitKey] !== saber.swingId &&
        sectorIntersectsCircle(
          saber.x,
          saber.y,
          saber.angle,
          saber.arcAngle,
          saber.range,
          randomEventState.anomalyElite.x,
          randomEventState.anomalyElite.y,
          randomEventState.anomalyElite.radius
        )
      ) {
        const elite = randomEventState.anomalyElite;
        elite[swingHitKey] = saber.swingId;
        const rolled = rollMeleeCrit(saber.damage, elite, saber.angle, mainMod);
        const hitDmg = applyModBreakBonus(rolled.dmg, elite, mainMod);
        const res = elite.takeDamage(hitDmg, effects, true);
        if (!res.defeated) elite.applyPostureDamage(effSaberPosture, effects);
        player.onMeleeHitTarget(res.finalDamage ?? hitDmg, elite.x, elite.y, effects);
        player.onAttackHitEnemy(effects);
        if (res.defeated) {
          onAnomalyEliteDefeated(elite);
          triggerHitstop(GAME_CONFIG.hitstopBreak);
        } else {
          tryApplyAilmentsOnHit(elite, res.finalDamage ?? hitDmg, ['physical'], mainMod, rolled.dmg);
          triggerModSplit(elite, res.finalDamage ?? hitDmg, ['physical'], mainMod);
          triggerHitstop(
            res.isStunCrit || rolled.isCrit ? GAME_CONFIG.hitstopSaberBreakHit : GAME_CONFIG.hitstopSaberHit
          );
        }
      }
    }
    processPlayerPendingActions();
  }

  // 5b. プレイヤー発射体（機銃・ミサイル・光波・ブーメランセイバー）更新＆当たり判定
  const applyProjectileHit = (
    target,
    dmg,
    isMelee,
    postureChip = 0,
    isMeleeBreak = isMelee,
    damageTypes = ['physical'],
    modStatsForHit = null,
    baseCritChance = null
  ) => {
    const critBase =
      baseCritChance !== null
        ? baseCritChance
        : isMelee
        ? SABER_SPEC.critChance ?? 7
        : damageTypes.includes('explosive')
        ? EQUIPMENT_CATALOG.missile_pod.critChance ?? 5
        : damageTypes.includes('em')
        ? EQUIPMENT_CATALOG.pulse_emitter.critChance ?? 9
        : EQUIPMENT_CATALOG.rifle.critChance ?? 6;
    const rolled = isMelee
      ? rollMeleeCrit(dmg, target, player.angle, modStatsForHit)
      : rollHitCrit(dmg, critBase, target, player.angle, modStatsForHit, false, damageTypes);
    const postCritPreMit = rolled.dmg;
    const hitDmg = applyModBreakBonus(postCritPreMit, target, modStatsForHit);
    let res;
    if (isBossEntity(target)) {
      res = target.takeDamage(hitDmg, postureChip, effects, isMeleeBreak);
      if (res.broke) stats.breaks += 1;
    } else if (target === destructibleTarget) {
      res = destructibleTarget.takeDamage(hitDmg, effects);
      if (res.defeated) onTargetDestroyed(destructibleTarget);
    } else {
      res = target.takeDamage(hitDmg, effects, isMeleeBreak);
      if (res.defeated) {
        const idx = mobs.indexOf(target);
        if (idx >= 0) mobs.splice(idx, 1);
        onMobDefeated(target);
      }
    }
    if (isMelee) {
      player.onMeleeHitTarget(res.finalDamage ?? hitDmg, target.x, target.y, effects);
    }
    player.onAttackHitEnemy(effects);
    tryApplyAilmentsOnHit(target, res.finalDamage ?? hitDmg, damageTypes, modStatsForHit, postCritPreMit);
    return res;
  };

  const cachedMainMod = playerProjectiles.length > 0 ? getMainModStats() : null;
  const cachedSubMod = playerProjectiles.length > 0 ? getSubModStats() : null;
  const frameTargets = playerProjectiles.length > 0 ? getTargetableEnemies() : [];

  for (let i = playerProjectiles.length - 1; i >= 0; i--) {
    const p = playerProjectiles[i];
    if (!p || !p.alive) continue;
    if (p.kind === 'boomerang_saber') {
      p.update(dt, player.x, player.y);
      if (!p.alive) continue;
      for (let ti = 0; ti < frameTargets.length; ti++) {
        const t = frameTargets[ti];
        if (!t || t.alive === false || t.hp <= 0) continue;
        if (!p.hasHit(t) && p.hitsCircle(t.x, t.y, t.radius)) {
          p.markHit(t);
          applyProjectileHit(t, p.damage, true, SABER_SPEC.postureDamage, true, ['physical'], cachedMainMod);
        }
      }
    } else if (p.kind === 'light_wave') {
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (!p.alive) continue;
      for (let ti = 0; ti < frameTargets.length; ti++) {
        const t = frameTargets[ti];
        if (!t || t.alive === false || t.hp <= 0) continue;
        if (!p.hitEntities.has(t) && p.hitsCircle(t.x, t.y, t.radius)) {
          p.hitEntities.add(t);
          applyProjectileHit(t, p.damage, true, 1.5, true, ['physical'], cachedMainMod);
        }
      }
    } else if (p.kind === 'player_gun') {
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (!p.alive) continue;
      const subMod = p.modStats || cachedSubMod;
      // SM-109: 機銃から発射された弾丸が、敵の弾丸やミサイルと相殺する（派生弾は除外）
      if (
        activeSkillStats &&
        activeSkillStats.gunBulletInterceptEnabled &&
        !p.isShrapnel &&
        !p.isSplitChild
      ) {
        let intercepted = false;
        for (let bi = bullets.length - 1; bi >= 0; bi--) {
          const eb = bullets[bi];
          if (!eb.alive || (eb.owner !== 'enemy' && eb.kind !== 'missile') || eb.detonating) continue;
          const rSum = (p.radius || 5) + (eb.radius || 8) + 2;
          const dx = p.x - eb.x;
          const dy = p.y - eb.y;
          if (dx * dx + dy * dy <= rSum * rSum) {
            p.alive = false;
            intercepted = true;
            if (eb.kind === 'missile') {
              eb._interceptHits = (eb._interceptHits || 0) + 1;
              if (eb._interceptHits >= 2) {
                eb.alive = false;
                effects.spawnRing(eb.x, eb.y, 6, 32, '#7ee8fa', 2.5, 0.16);
              }
            } else {
              eb.alive = false;
            }
            effects.spawnSparks(p.x, p.y, 6, {
              color: '#8cfaff',
              secondaryColor: '#ffffff',
              speedMin: 90,
              speedMax: 240,
              spread: Math.PI * 2,
              lifeMin: 0.08,
              lifeMax: 0.16,
              length: 8,
              width: 1.8,
            });
            break;
          }
        }
        if (intercepted) continue;
      }
      for (let ti = 0; ti < frameTargets.length; ti++) {
        const t = frameTargets[ti];
        if (!t || t.alive === false || t.hp <= 0) continue;
        if (p.hitEntities.has(t)) continue;
        if (p.hitsCircle(t.x, t.y, t.radius)) {
          p.hitEntities.add(t);
          const gunDTypes = p.damageTypes || ['physical'];
          const res = applyProjectileHit(t, p.damage, false, p.postureDamage ?? 0.8, false, gunDTypes, subMod);
          if (!p.isShrapnel && !p.isSplitChild) {
            spawnGunShrapnel(t, p.damage, gunDTypes, subMod);
            // CL-13-01 ライフルスプリット（MODスプリットと合算）
            const effectiveSplitMod =
              activeSkillStats && activeSkillStats.rifleSplit
                ? {
                    ...subMod,
                    splitCount: (subMod.splitCount || 0) + 3,
                    splitRatio: Math.max(subMod.splitRatio || 0, 0.25),
                  }
                : subMod;
            triggerModSplit(t, res?.finalDamage ?? p.damage, gunDTypes, effectiveSplitMod);
          }
          if (!p.pierce) {
            p.alive = false;
            break;
          }
        }
      }
    } else if (p.kind === 'player_missile') {
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, frameTargets);
      if (!p.alive) continue;
      p._smokeTimer = (p._smokeTimer || 0) - dt;
      if (p._smokeTimer <= 0) {
        p._smokeTimer = 0.045;
        effects.spawnMissileSmoke(p.x, p.y, p.angle, true);
      }
      const subMod = p.modStats || cachedSubMod;
      // SM-109: 機銃から発射された弾丸が、敵の弾丸やミサイルと相殺する（派生弾は除外）
      if (
        activeSkillStats &&
        activeSkillStats.gunBulletInterceptEnabled &&
        !p.isShrapnel &&
        !p.isSplitChild
      ) {
        let intercepted = false;
        for (let bi = bullets.length - 1; bi >= 0; bi--) {
          const eb = bullets[bi];
          if (!eb.alive || (eb.owner !== 'enemy' && eb.kind !== 'missile') || eb.detonating) continue;
          const rSum = (p.radius || 5) + (eb.radius || 8) + 2;
          const dx = p.x - eb.x;
          const dy = p.y - eb.y;
          if (dx * dx + dy * dy <= rSum * rSum) {
            p.alive = false;
            intercepted = true;
            if (eb.kind === 'missile') {
              eb._interceptHits = (eb._interceptHits || 0) + 1;
              if (eb._interceptHits >= 2) {
                eb.alive = false;
                effects.spawnRing(eb.x, eb.y, 6, 32, '#7ee8fa', 2.5, 0.16);
              }
            } else {
              eb.alive = false;
            }
            effects.spawnSparks(p.x, p.y, 6, {
              color: '#8cfaff',
              secondaryColor: '#ffffff',
              speedMin: 90,
              speedMax: 240,
              spread: Math.PI * 2,
              lifeMin: 0.08,
              lifeMax: 0.16,
              length: 8,
              width: 1.8,
            });
            break;
          }
        }
        if (intercepted) continue;
      }
      for (let ti = 0; ti < frameTargets.length; ti++) {
        const t = frameTargets[ti];
        if (!t || t.alive === false || t.hp <= 0) continue;
        if (p.ignoreEntity && t === p.ignoreEntity && p.age < 0.18) continue;
        if (p.hitsCircle(t.x, t.y, t.radius)) {
          p.alive = false;
          effects.spawnRing(p.x, p.y, 10, p.blastRadius, p.isSubMissile ? '#ffb347' : '#38d9ff', 4, 0.22);
          effects.audio.playMissileChainExplosion(0);
          for (let si = 0; si < frameTargets.length; si++) {
            const st = frameTargets[si];
            if (!st || st.alive === false || st.hp <= 0) continue;
            const bRad = p.blastRadius + st.radius;
            const dx = st.x - p.x;
            const dy = st.y - p.y;
            if (dx * dx + dy * dy <= bRad * bRad) {
              applyProjectileHit(st, p.damage, false, p.postureDamage ?? 4.0, false, ['explosive'], subMod);
            }
          }
          if (!p.isSubMissile) {
            spawnGunShrapnel(t, p.damage, ['explosive'], subMod);
            triggerModSplit(t, p.damage, ['explosive'], subMod);
            // CL-14-03: ミサイルヒット時、元のミサイルの5%ダメージの小ミサイル4発発射
            if (activeSkillStats && activeSkillStats.missileClusterSplit) {
              const subDmg = p.damage * 0.05;
              const subTurn = evalBucket(6.2, activeSkillStats?.missileHoming, 2.0);
              for (let k = 0; k < 4; k++) {
                const a = p.angle + Math.PI * 0.25 + (k * Math.PI) / 2;
                playerProjectiles.push(
                  new PlayerMissile(p.x, p.y, a, null, subDmg, {
                    isSubMissile: true,
                    turnRate: subTurn,
                    seekRange: 220,
                    ignoreEntity: t,
                  })
                );
              }
            }
          }
          break;
        }
      }
    }
  }
  if (playerProjectiles.length > 0) {
    let writeIdx = 0;
    for (let i = 0; i < playerProjectiles.length; i++) {
      const p = playerProjectiles[i];
      if (p && p.alive) playerProjectiles[writeIdx++] = p;
    }
    playerProjectiles.length = writeIdx;
  }

  // 5c. 竜巻ハザード（CL-26-05 / CL-60-03 引き寄せ）更新
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    const shouldTick = h.update(dt);
    if (!h.alive) {
      hazards.splice(i, 1);
      continue;
    }
    // CL-60-03: 竜巻が周囲の敵を引き寄せる
    if (activeSkillStats && activeSkillStats.tornadoPullsEnemies) {
      const pullRange = h.radius * 2.4;
      const pullTargets = getTargetableEnemies();
      for (const t of pullTargets) {
        if (t === destructibleTarget || (isTrainingMode && t === boss)) continue;
        const dx = h.x - t.x;
        const dy = h.y - t.y;
        const d = Math.hypot(dx, dy);
        if (d > 14 && d <= pullRange) {
          const pullSpd = (isBossEntity(t) ? 105 : 220) * Math.max(0.25, 1 - d / (pullRange * 1.15));
          const pad = (t.radius || 18) + 16;
          t.x = Math.max(pad, Math.min(GAME_CONFIG.arenaWidth - pad, t.x + (dx / d) * pullSpd * dt));
          t.y = Math.max(pad, Math.min(GAME_CONFIG.arenaHeight - pad, t.y + (dy / d) * pullSpd * dt));
        }
      }
    }
    if (shouldTick) {
      const targets = getTargetableEnemies();
      let fxBudget = 3; // 1ティックあたり最大3体までフルヒットFX、残りは軽量処理（ダメージ・吸収・状態異常は全敵フル適用）
      for (let ti = targets.length - 1; ti >= 0; ti--) {
        const t = targets[ti];
        const dx = t.x - h.x;
        const dy = t.y - h.y;
        const reach = h.radius + t.radius;
        if (dx * dx + dy * dy <= reach * reach) {
          const mainMod = getMainModStats();
          const doubleMult =
            player.meleeDoubleChancePct > 0 && Math.random() * 100 < player.meleeDoubleChancePct ? 2 : 1;
          const tickDmg = h.damage * doubleMult;
          let res;
          if (fxBudget > 0) {
            fxBudget -= 1;
            effects.audio.setHitSeMode('tornado');
            try {
              res = applyProjectileHit(t, tickDmg, false, 1.5, true, ['physical'], mainMod, SABER_SPEC.critChance ?? 7);
            } finally {
              effects.audio.setHitSeMode('normal');
            }
          } else {
            const isBoss = isBossEntity(t);
            const critInfo =
              typeof NS.rollCriticalHit === 'function'
                ? NS.rollCriticalHit(activeSkillStats, SABER_SPEC.critChance ?? 7, { isMelee: true, modStats: mainMod })
                : { isCrit: false, mult: 1 };
            const postCritTick = tickDmg * (critInfo.isCrit ? critInfo.mult : 1);
            const tDmg = applyModBreakBonus(postCritTick, t, mainMod);
            res = NS.enemyHelpers.applySmoothDotDamage(t, tDmg, 1.5, effects, isBoss);
            if (res.broke) stats.breaks += 1;
            if (res.defeated) {
              if (t === destructibleTarget) onTargetDestroyed(destructibleTarget);
              else if (!isBoss) {
                const idx = mobs.indexOf(t);
                if (idx >= 0) mobs.splice(idx, 1);
                onMobDefeated(t);
              }
            }
            player.onAttackHitEnemy(effects);
            tryApplyAilmentsOnHit(t, res.finalDamage ?? tDmg, ['physical'], mainMod, postCritTick);
          }
          // 竜巻は近接ダメージなのでライフ吸収は適用（3連カウントの無限連鎖は防ぐ）
          if (player.meleeLeechPct > 0 && res && res.finalDamage > 0 && player.hp > 0) {
            player.hp = Math.min(player.maxHp, player.hp + res.finalDamage * (player.meleeLeechPct / 100));
          }
        }
      }
    }
  }

  // 5d. ミラージュ更新 → Uターンパリィバリア更新 → 熱エリア（ビーム・ノヴァ・ミラージュ統合・重複なし最高値適用）ダメージ、遅延パルス、敵状態異常更新
  updateMirages(dt);
  for (let pbi = parryBarriers.length - 1; pbi >= 0; pbi--) {
    parryBarriers[pbi].life -= dt;
    if (parryBarriers[pbi].life <= 0) parryBarriers.splice(pbi, 1);
  }
  if (gameState !== 'playing') return;
  updateHeatAreasAndDamage(dt);
  if (gameState !== 'playing') return;
  for (let i = delayedPulses.length - 1; i >= 0; i--) {
    delayedPulses[i].timer -= dt;
    if (delayedPulses[i].timer <= 0) {
      const dp = delayedPulses.splice(i, 1)[0];
      const px = dp.x !== undefined ? dp.x : player.x;
      const py = dp.y !== undefined ? dp.y : player.y;
      triggerPulseWave(px, py, dp.config, true, dp.modStats || null, {
        excludeEntity: dp.excludeEntity || null,
        chainState: dp.chainState || null,
        depth: dp.depth || 0,
      });
      if (gameState !== 'playing') return;
    }
  }
  updateEnemyAilments(dt);
  processPlayerPendingActions();
  if (gameState !== 'playing') return;

  // 6. 敵近接攻撃 vs プレイヤー
  if (stagePhase === 'mobs') {
    for (const m of mobs) {
      const melee = m.getActiveMeleeAttack();
      if (melee) {
        handleEnemyMeleeAgainstPlayer(m, melee);
      }
    }
  } else if (stagePhase === 'boss_fight') {
    if (typeof boss.getActiveMeleeAttacks === 'function') {
      for (const item of boss.getActiveMeleeAttacks()) {
        handleEnemyMeleeAgainstPlayer(item.attacker, item.melee);
      }
    } else {
      const bossMelee = boss.getActiveMeleeAttack();
      if (bossMelee) {
        handleEnemyMeleeAgainstPlayer(boss, bossMelee);
      }
    }
  }

  // 7. 弾丸・ミサイル更新＆当たり判定（UBER/キー速度倍率を敵弾・ミサイルへ反映）
  const enemyProjDt = dt * keySpeedMult;
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (b.kind === 'missile') {
      const mStatus = b.update(enemyProjDt, player.x, player.y, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (mStatus === 'explode') {
        detonateMissile(b);
      } else if (mStatus === 'split') {
        // UBERコアミサイル未パリィ時：小型弾8発へ全方位四散分裂（余波蓄積大幅増）
        effects.spawnRing(b.x, b.y, 8, 64, '#ff9f43', 3.5, 0.24);
        const baseA = b.angle;
        for (let k = 0; k < 8; k++) {
          const a = baseA + (k / 8) * Math.PI * 2;
          bullets.push(
            new Bullet(b.x, b.y, a, {
              owner: 'enemy',
              sourceEnemy: b.sourceEnemy,
              speed: 430,
              radius: 7.5,
              damage: Math.max(8, Math.round((b.damage || 18) * 0.72)),
              color: '#ff9f43',
              onHitAilment: { kind: 'aftershock', amount: 75 },
            })
          );
        }
      }
      if (!b.alive) {
        bullets.splice(i, 1);
        continue;
      }
      if (b.detonating) {
        continue;
      }
      b._smokeTimer = (b._smokeTimer || 0) - dt;
      if (b._smokeTimer <= 0) {
        b._smokeTimer = 0.05;
        effects.spawnMissileSmoke(b.x, b.y, b.angle, false);
      }

      // ユニーク翼「アエギスヴェール」：Uターン設置の短い弧パリィバリアによる敵ミサイルパリィ誘爆
      if (parryBarriers.length > 0) {
        let barrierHit = null;
        for (const pb of parryBarriers) {
          if (projectileHitsArcBarrier(pb, b)) {
            barrierHit = pb;
            break;
          }
        }
        if (barrierHit) {
          const attackAngle = Math.atan2(b.y - barrierHit.y, b.x - barrierHit.x);
          triggerBarrierParryRewards(barrierHit, 'bullet');
          const parrySrc = isTargetAlive(b.sourceEnemy) ? b.sourceEnemy : findNearestEnemy();
          if (activeSkillStats && activeSkillStats.parryInflictsMagnet) inflictMagnetAilment(parrySrc);
          if (isTargetAlive(b.sourceEnemy)) applyParryRatioPostureDamage(b.sourceEnemy);
          effects.audio.playParryMissile();
          effects.spawnSparks(b.x, b.y, 12, {
            color: '#fde047',
            secondaryColor: '#ffffff',
            speedMin: 180,
            speedMax: 460,
            angle: attackAngle,
            spread: Math.PI,
            lifeMin: 0.1,
            lifeMax: 0.22,
            length: 13,
            width: 2.5,
          });
          stats.bulletDeflects += 1;
          b.chainDepth = 0;
          detonateMissile(b);
          if (!b.alive) bullets.splice(i, 1);
          continue;
        }
      }

      const angleToMissile = Math.atan2(b.y - player.y, b.x - player.x);
      const parryZoneR =
        player.meleeCanParry && player.meleeParryTimer > 0 ? player.saberRange : player.shieldDrawRadius;
      const hitShieldZone =
        player.isShieldActive() &&
        player.isAngleInShield(angleToMissile) &&
        b.hitsCircle(player.x, player.y, parryZoneR);
      const hitBodyZone = b.hitsCircle(player.x, player.y, player.radius);

      if (hitShieldZone || hitBodyZone) {
        const res = player.resolveIncomingAttack(
          b.x,
          b.y,
          b.damage,
          'bullet',
          effects,
          null,
          Boolean(b.sourceEnemy && isBossEntity(b.sourceEnemy))
        );
        if (res.outcome === 'parry') {
          const parrySrc = isTargetAlive(b.sourceEnemy) ? b.sourceEnemy : findNearestEnemy();
          if (activeSkillStats && activeSkillStats.parryInflictsMagnet) {
            inflictMagnetAilment(parrySrc);
          }
          if (isTargetAlive(b.sourceEnemy)) {
            applyParryRatioPostureDamage(b.sourceEnemy);
          }
          // ミサイルをパリィ → 専用の高音弾きSE＋即座に誘爆し、周囲のミサイルへ連鎖爆発！
          effects.audio.playParryMissile();
          effects.addDirectionalKick(res.attackAngle + Math.PI, 4.5);
          effects.spawnSparks(res.contactX, res.contactY, 12, {
            color: '#ffffff',
            secondaryColor: '#6ef7ff',
            speedMin: 180,
            speedMax: 480,
            angle: res.attackAngle,
            spread: Math.PI,
            lifeMin: 0.1,
            lifeMax: 0.22,
            length: 13,
            width: 2.5,
          });
          stats.bulletDeflects += 1;
          triggerParrySlow(0.16, 0.20);
          b.chainDepth = 0;
          detonateMissile(b);
        } else if (res.outcome === 'guard') {
          b.alive = false;
          effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
        } else if (res.outcome === 'guard_break') {
          b.alive = false;
          triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
        } else if (res.outcome === 'hit') {
          b.alive = false;
          if (b.onHitDebuff && typeof player.applyUberDebuff === 'function') {
            player.applyUberDebuff(b.onHitDebuff.kind, b.onHitDebuff, effects);
          }
          if (b.onHitAilment && typeof player.addPlayerAilmentBuildup === 'function') {
            player.addPlayerAilmentBuildup(b.onHitAilment.kind, b.onHitAilment.amount || 40, effects);
          }
          effects.playHitPlayer(player.x, player.y, b.angle);
          if (!(b.sourceEnemy && isBossEntity(b.sourceEnemy))) {
            triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
          }
        }
      } else if (!b._grazed && player.hp > 0 && b.hitsCircle(player.x, player.y, player.radius + 26)) {
        // 敵ミサイルかすり（グレイズ）：極小火花＋風切り音＋微量EN回復
        b._grazed = true;
        effects.spawnGrazeSpark((player.x + b.x) * 0.5, (player.y + b.y) * 0.5, b.angle);
        if (!player.bloodMagic && player.energy < player.maxEnergy) {
          player.energy = Math.min(player.maxEnergy, player.energy + 3.0);
        }
      }

      if (!b.alive) {
        bullets.splice(i, 1);
      }
      continue;
    }

    const bStepDt = b.owner === 'enemy' ? enemyProjDt : dt;
    b.update(bStepDt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
    if (!b.alive) {
      bullets.splice(i, 1);
      continue;
    }

    if (b.owner === 'enemy') {
      // ユニーク翼「アエギスヴェール」：Uターン設置の短い弧パリィバリアによる敵弾パリィ反射
      if (parryBarriers.length > 0) {
        let barrierHit = null;
        for (const pb of parryBarriers) {
          if (projectileHitsArcBarrier(pb, b)) {
            barrierHit = pb;
            break;
          }
        }
        if (barrierHit) {
          triggerBarrierParryRewards(barrierHit, 'bullet');
          const parrySrc = isTargetAlive(b.sourceEnemy) ? b.sourceEnemy : findNearestEnemy();
          if (activeSkillStats && activeSkillStats.parryInflictsMagnet) inflictMagnetAilment(parrySrc);
          if (isTargetAlive(b.sourceEnemy)) applyParryRatioPostureDamage(b.sourceEnemy);
          let reflectTarget = isTargetAlive(lockedTarget) ? lockedTarget : null;
          if (!reflectTarget && isTargetAlive(b.sourceEnemy)) reflectTarget = b.sourceEnemy;
          if (!reflectTarget) reflectTarget = findNearestEnemy();
          if (reflectTarget) b.reflect(reflectTarget.x, reflectTarget.y);
          else b.reflect(b.x - b.vx, b.y - b.vy);
          effects.playParryBullet(b.x, b.y, b.angle);
          stats.bulletDeflects += 1;
          continue;
        }
      }

      const angleToBullet = Math.atan2(b.y - player.y, b.x - player.x);
      const parryZoneR =
        player.meleeCanParry && player.meleeParryTimer > 0 ? player.saberRange : player.shieldDrawRadius;
      const hitShieldZone =
        player.isShieldActive() &&
        player.isAngleInShield(angleToBullet) &&
        b.hitsCircle(player.x, player.y, parryZoneR);
      const hitBodyZone = b.hitsCircle(player.x, player.y, player.radius);

      if (hitShieldZone || hitBodyZone) {
        const res = player.resolveIncomingAttack(
          b.x,
          b.y,
          b.damage,
          'bullet',
          effects,
          null,
          Boolean(b.sourceEnemy && isBossEntity(b.sourceEnemy))
        );
        if (res.outcome === 'parry') {
          const parrySrc = isTargetAlive(b.sourceEnemy) ? b.sourceEnemy : findNearestEnemy();
          if (activeSkillStats && activeSkillStats.parryInflictsMagnet) {
            inflictMagnetAilment(parrySrc);
          }
          if (isTargetAlive(b.sourceEnemy)) {
            applyParryRatioPostureDamage(b.sourceEnemy);
          }
          let reflectTarget = isTargetAlive(lockedTarget) ? lockedTarget : null;
          if (!reflectTarget && isTargetAlive(b.sourceEnemy)) {
            reflectTarget = b.sourceEnemy;
          }
          if (!reflectTarget) {
            reflectTarget = findNearestEnemy();
          }

          if (reflectTarget) {
            b.reflect(reflectTarget.x, reflectTarget.y);
          } else {
            b.reflect(b.x - b.vx, b.y - b.vy);
          }

          b.x = res.contactX + Math.cos(b.angle) * 6;
          b.y = res.contactY + Math.sin(b.angle) * 6;
          b.prevX = b.x;
          b.prevY = b.y;
          effects.playParryBullet(res.contactX, res.contactY, b.angle);
          stats.bulletDeflects += 1;
          triggerParrySlow(0.16, 0.20);
        } else if (res.outcome === 'guard') {
          b.alive = false;
          effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
        } else if (res.outcome === 'guard_break') {
          b.alive = false;
          triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
        } else if (res.outcome === 'hit') {
          b.alive = false;
          if (b.onHitDebuff && typeof player.applyUberDebuff === 'function') {
            player.applyUberDebuff(b.onHitDebuff.kind, b.onHitDebuff, effects);
          }
          if (b.onHitAilment && typeof player.addPlayerAilmentBuildup === 'function') {
            player.addPlayerAilmentBuildup(b.onHitAilment.kind, b.onHitAilment.amount || 40, effects);
          }
          effects.playHitPlayer(player.x, player.y, b.angle);
          if (!(b.sourceEnemy && isBossEntity(b.sourceEnemy))) {
            triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
          }
        }
      } else if (!b._grazed && player.hp > 0 && b.hitsCircle(player.x, player.y, player.radius + 26)) {
        // 敵弾かすり（グレイズ）：極小火花＋風切り音＋微量EN回復
        b._grazed = true;
        effects.spawnGrazeSpark((player.x + b.x) * 0.5, (player.y + b.y) * 0.5, b.angle);
        if (!player.bloodMagic && player.energy < player.maxEnergy) {
          player.energy = Math.min(player.maxEnergy, player.energy + 2.5);
        }
      }
    } else if (b.owner === 'player') {
      const bulletDmg = calculateDamage(activeSkillStats, b.damage, {
        weaponCategory: 'reflect',
        damageTypes: ['thermal'],
        masterCharges: player.masterCharges,
      });
      if (stagePhase === 'mobs') {
        let hitSomething = false;
        for (let j = mobs.length - 1; j >= 0; j--) {
          const m = mobs[j];
          if (m.alive && b.hitsCircle(m.x, m.y, m.radius)) {
            b.alive = false;
            hitSomething = true;
            const res = m.takeDamage(bulletDmg, effects);
            trySpawnAllDamageHeatArea(m, bulletDmg);
            triggerHitstop(GAME_CONFIG.hitstopSaberHit);
            if (res.defeated) {
              if (activeSkillStats && activeSkillStats.thermalKillSpreadsHeatArea) {
                const dur = activeSkillStats.thermalKillHeatDuration || 2.0;
                const heatAreaMult = evalBucket(1, activeSkillStats?.heatArea, 0.3);
                const spreadR = Math.max(210, ((m.radius || 18) + 175) * player.getEffectiveAllAreaMult() * heatAreaMult);
                spawnGroundHeatArea(m.x, m.y, spreadR, res?.finalDamage ?? bulletDmg, dur);
              }
              mobs.splice(j, 1);
              onMobDefeated(m);
            }
            break;
          }
        }
        if (
          !hitSomething &&
          destructibleTarget &&
          destructibleTarget.alive &&
          b.hitsCircle(destructibleTarget.x, destructibleTarget.y, destructibleTarget.radius)
        ) {
          b.alive = false;
          const res = destructibleTarget.takeDamage(bulletDmg, effects);
          triggerHitstop(GAME_CONFIG.hitstopSaberHit);
          if (res.defeated) onTargetDestroyed(destructibleTarget);
        }
      } else if (stagePhase === 'boss_fight') {
        for (const bu of getBossUnits()) {
          if (b.hitsCircle(bu.x, bu.y, bu.radius)) {
            b.alive = false;
            const res = bu.takeDamage(bulletDmg, 0, effects, false);
            trySpawnAllDamageHeatArea(bu, bulletDmg);
            triggerHitstop(
              res.isBreakCrit || res.executed ? GAME_CONFIG.hitstopSaberBreakHit : GAME_CONFIG.hitstopSaberHit
            );
            break;
          }
        }
      }
      if (
        b.alive &&
        randomEventState.anomalyElite &&
        randomEventState.anomalyElite.alive &&
        b.hitsCircle(
          randomEventState.anomalyElite.x,
          randomEventState.anomalyElite.y,
          randomEventState.anomalyElite.radius
        )
      ) {
        const elite = randomEventState.anomalyElite;
        b.alive = false;
        const res = elite.takeDamage(bulletDmg, effects, false);
        trySpawnAllDamageHeatArea(elite, bulletDmg);
        triggerHitstop(GAME_CONFIG.hitstopSaberHit);
        if (res.defeated) onAnomalyEliteDefeated(elite);
      }
    }

    if (!b.alive) {
      bullets.splice(i, 1);
    }
  }

  // 防御爆発・パリィ爆発などの保留アクションを即実行
  processPlayerPendingActions();

  // 8. 勝敗判定（カカシ機体テスト中は倒れず自動復帰／M12エンドレスは自機HP 0まで終わりなく継続）
  if (isTrainingMode) {
    if (player.hp <= 0) {
      player.hp = player.maxHp;
      effects.playHeal(player.x, player.y, player.maxHp);
      effects.spawnFloatingText(player.x, player.y - 40, 'TRAINING REVIVE', '#4ade80', 1.1, 0.8);
    }
  } else if (isEndlessMission(currentMission)) {
    if (player.hp <= 0) {
      finishGame('endless');
    }
  } else if (stagePhase === 'boss_fight' && boss.hp <= 0) {
    startBossDeathSequence();
  } else if (player.hp <= 0) {
    finishGame('defeat');
  }
}

// ============================================================
// ボス撃破スローモーション＆爆発崩壊演出
// ============================================================
function startBossDeathSequence() {
  if (!boss) {
    finishGame('victory');
    return;
  }

  let target = boss;
  if (Array.isArray(boss.units) && boss.units.length > 0) {
    // ツインボス：最後に撃破された機体を中心にする
    target =
      boss.units.find((u) => u.hitFlashTimer > 0) ||
      boss.units[boss.activeIndex] ||
      boss.units[boss.units.length - 1];
  }

  const cx = Number.isFinite(target.x) ? target.x : GAME_CONFIG.enemyStartX;
  const cy = Number.isFinite(target.y) ? target.y : GAME_CONFIG.enemyStartY;
  const radius = Math.max(28, target.radius || boss.radius || 36);

  // 残存する敵弾は火花化して消去（演出中の理不尽被弾を防止）
  for (const b of bullets) {
    if (b.alive && b.owner === 'enemy') {
      effects.spawnSparks(b.x, b.y, 3, {
        color: '#ff9f43',
        secondaryColor: '#ffffff',
        speedMin: 40,
        speedMax: 150,
        spread: Math.PI * 2,
        lifeMin: 0.14,
        lifeMax: 0.3,
        length: 8,
        width: 2,
      });
    }
  }
  bullets = bullets.filter((b) => b.owner !== 'enemy');
  player.hurtInvulnTimer = Math.max(player.hurtInvulnTimer, 2.0);
  lockedTarget = null;

  // 装甲亀裂ラインを事前生成
  const fissures = [];
  const fissureCount = 8;
  for (let i = 0; i < fissureCount; i++) {
    const baseA = (i / fissureCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.38;
    const pts = [[0, 0]];
    const segs = 3;
    for (let s = 1; s <= segs; s++) {
      const dist = (radius * 1.15 * s) / segs;
      const jitterA = baseA + (Math.random() - 0.5) * 0.32;
      pts.push([Math.cos(jitterA) * dist, Math.sin(jitterA) * dist]);
    }
    fissures.push(pts);
  }

  // 撃破直前に自機が動いていた速度ベクトルを保持（スロー演出中もその方向へ滑空継続）
  let driftVx = 0;
  let driftVy = 0;
  if (player) {
    let rawVx = Number.isFinite(player.vx) ? player.vx : 0;
    let rawVy = Number.isFinite(player.vy) ? player.vy : 0;
    if (player.dodgeTimer > 0 && (player.dodgeDirX || player.dodgeDirY)) {
      const dSpd = Math.min(460, Math.max(240, player.dodgeSpeed || 420));
      rawVx = player.dodgeDirX * dSpd;
      rawVy = player.dodgeDirY * dSpd;
    }
    const rawSpd = Math.hypot(rawVx, rawVy);
    if (rawSpd > 8) {
      const capped = Math.min(480, rawSpd);
      driftVx = (rawVx / rawSpd) * capped;
      driftVy = (rawVy / rawSpd) * capped;
    }
  }

  bossDeathSeq = {
    elapsed: 0,
    detonateAt: 0.96,
    duration: 1.28,
    x: cx,
    y: cy,
    radius,
    targetUnit: target !== boss ? target : null,
    shattered: false,
    nextBlastIdx: 0,
    blastTimes: [0.15, 0.31, 0.48, 0.65, 0.81],
    fissures,
    playerDriftVx: driftVx,
    playerDriftVy: driftVy,
  };

  stagePhase = 'boss_dying';
  hitstopTimer = 0.08;
  // ボス撃破時は未起動ビーコンや残存乱入エリートを静かに収束
  randomEventState.beacon = null;
  if (randomEventState.anomalyElite) {
    randomEventState.anomalyElite.alive = false;
    randomEventState.anomalyElite = null;
  }
  // 攻撃・ノックバック・回避のみ停止し、最後に動いていた方向への慣性速度はスロー移動用に保持
  if (player) {
    player.vx = driftVx;
    player.vy = driftVy;
    player.knockbackVx = 0;
    player.knockbackVy = 0;
    player.dodgeTimer = 0;
    player.beamActive = false;
    player.chargeNovaChanneling = false;
  }
  effects.playBossKillStart(cx, cy, radius);
}

function updateBossDeathSequence(dt, padInput) {
  if (!bossDeathSeq) return;
  const seq = bossDeathSeq;
  seq.elapsed += dt;

  // スローモーション（崩壊中は0.16x→0.28xの超低速、最終爆散で0.50xへ開放）
  const p = Math.min(1, seq.elapsed / seq.detonateAt);
  const slowScale = seq.shattered ? 0.5 : 0.16 + p * 0.12;
  const slowDt = dt * slowScale;

  // 自機は最後に動いていた方向へスローモーションのまま慣性滑空を続ける
  const prevX = player.x;
  const prevY = player.y;
  player.hurtInvulnTimer = 0.5;
  player.knockbackVx = 0;
  player.knockbackVy = 0;
  player.dodgeTimer = 0;
  player.update(
    slowDt,
    {
      moveX: 0,
      moveY: 0,
      aimX: inputState.mouseX,
      aimY: inputState.mouseY,
      useStickAim: false,
      stickAimAngle: player.angle,
      lockedTarget: null,
      shieldHeld: false,
      shieldPressed: false,
      saberPressed: false,
      saberHeld: false,
      dodgePressed: false,
      healPressed: false,
      subWeaponPressed: false,
      subWeaponHeld: false,
    },
    GAME_CONFIG.arenaWidth,
    GAME_CONFIG.arenaHeight,
    effects
  );
  const margin = (player.radius || 18) + 8;
  player.x = Math.max(margin, Math.min(GAME_CONFIG.arenaWidth - margin, prevX + seq.playerDriftVx * slowDt));
  player.y = Math.max(margin, Math.min(GAME_CONFIG.arenaHeight - margin, prevY + seq.playerDriftVy * slowDt));
  player.vx = seq.playerDriftVx;
  player.vy = seq.playerDriftVy;

  for (let i = playerProjectiles.length - 1; i >= 0; i--) {
    const pr = playerProjectiles[i];
    if (pr.kind === 'boomerang_saber') {
      pr.update(slowDt, player.x, player.y);
    } else if (pr.kind === 'player_missile') {
      pr.update(slowDt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, null);
    } else {
      pr.update(slowDt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
    }
    if (!pr.alive) playerProjectiles.splice(i, 1);
  }

  // エフェクト（デブリ・火球・衝撃波・火花）をスローモーション速度で滑らかに更新
  const fxDt = dt * (seq.shattered ? 0.68 : 0.36 + p * 0.12);
  effects.update(fxDt, false);

  // 段階的な装甲誘爆＆崩壊破片の飛散
  while (seq.nextBlastIdx < seq.blastTimes.length && seq.elapsed >= seq.blastTimes[seq.nextBlastIdx]) {
    effects.playBossSecondaryExplosion(seq.x, seq.y, seq.radius, seq.nextBlastIdx);
    seq.nextBlastIdx += 1;
  }

  // 約1秒後：炉心完全爆散（ボス機体が完全に砕け散る）
  if (!seq.shattered && seq.elapsed >= seq.detonateAt) {
    seq.shattered = true;
    effects.playBossFinalDetonation(seq.x, seq.y, seq.radius);
  }

  // 余韻ののちリザルト（STAGE CLEAR）へ遷移
  if (seq.elapsed >= seq.duration) {
    const rx = seq.x;
    const ry = seq.y;
    bossDeathSeq = null;
    grantDefeatRewards('boss', rx, ry);
    finishGame('victory');
  }
}

function drawBossCollapsing(ctx) {
  if (!bossDeathSeq || bossDeathSeq.shattered) return;
  const seq = bossDeathSeq;
  const p = Math.min(1, seq.elapsed / seq.detonateAt);
  const jitter = 1.5 + p * 7.5;
  const jx = (Math.random() - 0.5) * jitter * 2;
  const jy = (Math.random() - 0.5) * jitter * 2;

  ctx.save();
  ctx.translate(jx, jy);

  // 元のボス機体を描画（崩壊進行に伴いわずかに軋んで黒焦げ化）
  if (seq.targetUnit) {
    const prevAlive = seq.targetUnit.alive;
    seq.targetUnit.alive = true;
    seq.targetUnit.draw(ctx);
    seq.targetUnit.alive = prevAlive;
  } else if (boss) {
    boss.draw(ctx);
  }

  // 装甲黒焦げ・崩壊亀裂・内部炉心漏光オーバーレイ
  ctx.save();
  ctx.translate(seq.x, seq.y);

  // 黒焦げシャドウ層
  ctx.fillStyle = `rgba(12, 10, 14, ${0.22 + p * 0.42})`;
  ctx.beginPath();
  ctx.arc(0, 0, seq.radius * (1.02 - p * 0.08), 0, Math.PI * 2);
  ctx.fill();

  // 灼熱の装甲亀裂（外へ広がるクラック）
  ctx.globalCompositeOperation = 'lighter';
  const crackProg = Math.min(1, p * 1.15);
  for (const pts of seq.fissures) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const segP = Math.max(0, Math.min(1, crackProg * pts.length - (i - 1)));
      if (segP <= 0) break;
      const px = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * segP;
      const py = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * segP;
      ctx.lineTo(px, py);
    }
    ctx.strokeStyle = `rgba(255, 110, 40, ${0.55 + p * 0.45})`;
    ctx.lineWidth = 3.5 + p * 4.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 248, 210, ${0.4 + p * 0.6})`;
    ctx.lineWidth = 1.4 + p * 2.2;
    ctx.stroke();
  }

  // 炉心暴走の膨張フレア（爆散直前に白熱）
  const coreR = seq.radius * (0.35 + p * 1.15);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR);
  grad.addColorStop(0, `rgba(255, 255, 245, ${0.45 + p * 0.55})`);
  grad.addColorStop(0.45, `rgba(255, 150, 48, ${0.35 + p * 0.5})`);
  grad.addColorStop(1, 'rgba(255, 60, 20, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, coreR, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

// ============================================================
// HUD更新
// ============================================================
function updateHUD(dt) {
  // パッド接続状態表示（基地＆戦闘HUD）
  if (ui.basePadStatus) {
    ui.basePadStatus.textContent = padState.connected ? 'GAMEPAD: CONNECTED' : 'GAMEPAD: OFF';
    ui.basePadStatus.classList.toggle('connected', padState.connected);
  }
  if (ui.hudPadBadge) {
    ui.hudPadBadge.classList.toggle('hidden', !padState.connected);
    ui.hudPadBadge.classList.toggle('active', padState.connected);
  }

  if (gameState === 'base' || gameState === 'title') return;

  // 上部HUD：雑魚進行ゲージ vs ボスHUD
  const showBossHud = stagePhase === 'boss_entering' || stagePhase === 'boss_fight' || stagePhase === 'boss_dying';
  ui.progressHud.classList.toggle('hidden', showBossHud);
  ui.bossHud.classList.toggle('hidden', !showBossHud);

  if (!showBossHud) {
    const pct = Math.min(100, Math.round(stageProgress));
    ui.stageProgressFill.style.width = `${pct}%`;
    const isBossAlertActive = stagePhase === 'boss_warning' && bossWarningAlertDelay <= 0;
    ui.stageProgressFill.classList.toggle('full', isBossAlertActive);
    if (stagePhase === 'boss_warning') {
      ui.stageProgressText.textContent = '100%';
    } else if (isSurvivalMission(currentMission)) {
      const rem = Math.max(0, SURVIVAL_DURATION - survivalElapsed);
      ui.stageProgressText.textContent = `${rem.toFixed(1)}s`;
    } else if (isCaptureMission(currentMission)) {
      ui.stageProgressText.textContent = `${zonesCaptured}/${CAPTURE_GOAL}`;
    } else if (isDestructionMission(currentMission)) {
      ui.stageProgressText.textContent = `${targetsDestroyed}/${TARGETS_GOAL}`;
    } else {
      ui.stageProgressText.textContent = `${pct}%`;
    }
    ui.bossWarningBadge.classList.toggle('hidden', !isBossAlertActive);
  } else {
    if (!isTrainingMode && isEndlessMission(currentMission) && boss && ui.bossHudTitle) {
      const wNum = boss.wave || 1;
      const aliveN = typeof boss.getAliveBossCount === 'function' ? boss.getAliveBossCount() : 0;
      const nextSec = Math.max(0, boss.waveTimer || 0).toFixed(1);
      ui.bossHudTitle.textContent =
        wNum >= 40
          ? `★ UBER ENDLESS  WAVE ${wNum}  │  NEXT ${nextSec}s  │  CLEARED ${boss.clearedWaves}  │  BOSS ×${aliveN} ★`
          : `∞ ENDLESS  WAVE ${wNum}  │  NEXT ${nextSec}s  │  CLEARED ${boss.clearedWaves}  │  BOSS ×${aliveN}`;
    }
    const enemyHpRatio = Math.max(0, boss.hp / Math.max(1, boss.maxHp));
    enemyHpLagRatio += (enemyHpRatio - enemyHpLagRatio) * Math.min(1, dt * 7);
    ui.enemyHpFill.style.width = `${enemyHpRatio * 100}%`;
    ui.enemyHpLag.style.width = `${Math.max(enemyHpRatio, enemyHpLagRatio) * 100}%`;
    ui.enemyHpText.textContent = `${Math.ceil(boss.hp).toLocaleString()} / ${Math.ceil(boss.maxHp).toLocaleString()}`;

    const baseBossBreakMult =
      (boss.cfg && boss.cfg.breakDamageMultiplier) ||
      (currentMission === 3
        ? MISSILE_MAN_CONFIG.breakDamageMultiplier
        : ENEMY_CONFIG.breakDamageMultiplier);
    const bossBreakMult = calculateBreakMultiplier(
      activeSkillStats,
      baseBossBreakMult,
      player.masterCharges
    );
    const bossBreakDur =
      boss.currentBreakDuration ||
      (boss.cfg && boss.cfg.breakDuration) ||
      (currentMission === 3
        ? MISSILE_MAN_CONFIG.breakDuration
        : ENEMY_CONFIG.breakDuration);

    if (boss.isBroken) {
      const breakRatio = Math.max(0, boss.breakTimer / bossBreakDur);
      ui.enemyPostureFill.style.width = `${breakRatio * 100}%`;
      ui.enemyPostureRow.classList.add('is-broken');
      ui.enemyBreakBadge.classList.remove('hidden');
      ui.enemyPostureText.textContent = `BREAK ${boss.breakTimer.toFixed(1)}s (x${bossBreakMult.toFixed(2)})`;
    } else {
      const postureRatio = Math.max(0, boss.posture / boss.maxPosture);
      ui.enemyPostureFill.style.width = `${postureRatio * 100}%`;
      ui.enemyPostureRow.classList.remove('is-broken');
      ui.enemyBreakBadge.classList.add('hidden');
      ui.enemyPostureText.textContent = `${Math.ceil(boss.posture)} / ${boss.maxPosture}`;
    }
  }

  // 下部HUD：プレイヤー中央太型ライフ＆エネルギー
  const playerHpRatio = Math.max(0, player.hp / player.maxHp);
  playerHpLagRatio += (playerHpRatio - playerHpLagRatio) * Math.min(1, dt * 7);
  ui.playerHpFill.style.width = `${playerHpRatio * 100}%`;
  ui.playerHpLag.style.width = `${Math.max(playerHpRatio, playerHpLagRatio) * 100}%`;
  ui.playerHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

  if (player.bloodMagic) {
    ui.playerEnergyFill.style.width = '0%';
    ui.playerEnergyText.textContent = '0 / 0 (BLOOD PRICE)';
  } else {
    const energyRatio = player.maxEnergy > 0 ? Math.max(0, player.energy / player.maxEnergy) : 0;
    ui.playerEnergyFill.style.width = `${energyRatio * 100}%`;
    ui.playerEnergyText.textContent = `${Math.floor(player.energy)} / ${player.maxEnergy}`;
  }
  ui.playerEnergyBar.classList.toggle('low-flash', player.lowEnergyFlashTimer > 0);
  ui.playerEnergyBar.classList.toggle('guard-broken', player.guardBreakTimer > 0);

  // 機銃＆バフHUD（戦闘中最小テキスト：0/OFFバフは非表示、数値チップ化）
  if (ui.subweaponHud) {
    const fmtSlot = (eq, ammo, maxAmmo, reloadT) => {
      if (!eq) return '—';
      const sn = getLocalizedWeaponShortName(eq);
      if (reloadT > 0) return `${sn} R:${reloadT.toFixed(1)}s`;
      return maxAmmo > 0 ? `${sn} ${ammo}/${maxAmmo}` : sn;
    };
    const eq = player.equippedWeapon;
    const eq2 = player.dualGunOnly ? player.equippedWeapon2 : null;
    if (player.dualGunOnly) {
      const s1 = fmtSlot(eq, player.subAmmo, player.subMaxAmmo, player.subReloadTimer);
      const s2 = fmtSlot(eq2, player.sub2Ammo, player.sub2MaxAmmo, player.sub2ReloadTimer);
      ui.subweaponHud.textContent = `${s1} | ${s2}`;
      ui.subweaponHud.className = eq || eq2 ? 'focus-badge active' : 'focus-badge';
    } else if (!eq) {
      ui.subweaponHud.textContent = tr('機銃: —', 'GUN: —');
      ui.subweaponHud.className = 'focus-badge';
    } else if (player.subReloadTimer > 0) {
      ui.subweaponHud.textContent = `${getLocalizedWeaponShortName(eq)} R:${player.subReloadTimer.toFixed(1)}s`;
      ui.subweaponHud.className = 'focus-badge';
    } else if (player.subMaxAmmo > 0) {
      ui.subweaponHud.textContent = `${getLocalizedWeaponShortName(eq)} ${player.subAmmo}/${player.subMaxAmmo}`;
      ui.subweaponHud.className = 'focus-badge active';
    } else {
      ui.subweaponHud.textContent = getLocalizedWeaponShortName(eq);
      ui.subweaponHud.className = 'focus-badge active';
    }
  }

  if (ui.masterChargeHud) {
    const showMC = activeSkillStats && (activeSkillStats.masterChargeEnabled || activeSkillStats.chargeSyncKeystone || activeSkillStats.evadeGrantsMasterCharge || activeSkillStats.repairGrantsAllCharges) && player.masterCharges > 0;
    ui.masterChargeHud.classList.toggle('hidden', !showMC);
    if (showMC) {
      ui.masterChargeHud.textContent = tr('達 {0}/{1}', 'MST {0}/{1}', [player.masterCharges, activeSkillStats.masterChargeMax || 3]);
      ui.masterChargeHud.classList.add('active');
    }
  }

  if (ui.championChargeHud) {
    const showCC = activeSkillStats && (activeSkillStats.championChargeEnabled || activeSkillStats.chargeSyncKeystone || activeSkillStats.repairGrantsAllCharges) && player.championCharges > 0;
    ui.championChargeHud.classList.toggle('hidden', !showCC);
    if (showCC) {
      ui.championChargeHud.textContent = tr('覇 {0}/{1} ({2}s)', 'CHP {0}/{1} ({2}s)', [player.championCharges, activeSkillStats.championChargeMax || 3, player.championChargeTimer.toFixed(1)]);
      ui.championChargeHud.classList.add('active');
    }
  }

  if (ui.ironChargeHud) {
    const showIC =
      activeSkillStats &&
      (activeSkillStats.ironChargeEnabled || activeSkillStats.guardGrantsIronCharge || activeSkillStats.chargeSyncKeystone || activeSkillStats.repairGrantsAllCharges) &&
      player.ironCharges > 0;
    ui.ironChargeHud.classList.toggle('hidden', !showIC);
    if (showIC) {
      ui.ironChargeHud.textContent = tr('鉄 {0}/{1}', 'IRN {0}/{1}', [player.ironCharges, activeSkillStats.ironChargeMax || 3]);
      ui.ironChargeHud.classList.add('active');
    }
  }

  if (ui.incineratorHud) {
    const showInc =
      activeSkillStats &&
      (activeSkillStats.incineratorKeystone || activeSkillStats.heatCritGrantsIncinerator) &&
      player.incineratorStacks > 0;
    ui.incineratorHud.classList.toggle('hidden', !showInc);
    if (showInc) {
      ui.incineratorHud.textContent = `🔥${player.incineratorStacks}`;
      ui.incineratorHud.classList.add('active');
    }
  }

  if (ui.triggerHappyHud) {
    const stacks = activeSkillStats && activeSkillStats.triggerHappyEnabled ? player.getTriggerHappyStacks() : 0;
    ui.triggerHappyHud.classList.toggle('hidden', stacks <= 0);
    if (stacks > 0) {
      ui.triggerHappyHud.textContent = `TH ${stacks}`;
      ui.triggerHappyHud.classList.add('active');
    }
  }

  if (ui.galeHud) {
    const showGale = activeSkillStats && activeSkillStats.evadeGrantsGale && player.galeTimer > 0;
    ui.galeHud.classList.toggle('hidden', !showGale);
    if (showGale) {
      ui.galeHud.textContent = tr('疾風 {0}s', 'GALE {0}s', [player.galeTimer.toFixed(1)]);
      ui.galeHud.classList.add('active');
    }
  }

  if (ui.ailmentBuffHud) {
    const showAb = activeSkillStats && activeSkillStats.onAilmentAllDamageMorePct > 0 && player.ailmentDamageBuffTimer > 0;
    ui.ailmentBuffHud.classList.toggle('hidden', !showAb);
    if (showAb) {
      ui.ailmentBuffHud.textContent = `ADR ${player.ailmentDamageBuffTimer.toFixed(1)}s`;
      ui.ailmentBuffHud.classList.add('active');
    }
  }

  if (ui.mentalScarHud) {
    const stacks = activeSkillStats && activeSkillStats.mentalScarEnabled ? player.mentalScarStacks || 0 : 0;
    ui.mentalScarHud.classList.toggle('hidden', stacks <= 0);
    if (stacks > 0) {
      ui.mentalScarHud.textContent = tr('傷 {0}', 'SCAR {0}', [stacks]);
      ui.mentalScarHud.classList.add('active');
    }
  }

  if (ui.xpBarFill && ui.xpBarText) {
    const xpPct = Math.round(progression.getXpRatio() * 100);
    ui.xpBarFill.style.width = `${xpPct}%`;
    ui.xpBarText.textContent = progression.level >= 100 ? `LV.${progression.level} MAX` : `LV.${progression.level} (${xpPct}%)`;
  }
  if (ui.hudMoneyText) {
    ui.hudMoneyText.textContent = `$${progression.money.toLocaleString()}`;
  }

  // カカシ機体テストHUDのDPS数値リアルタイム更新
  if (isTrainingMode && boss instanceof TrainingDummy) {
    const m = boss.getMetrics();
    if (ui.trainingLifeDps) ui.trainingLifeDps.textContent = m.curLifeDps.toFixed(1);
    if (ui.trainingLifeSub) {
      ui.trainingLifeSub.textContent = tr('Peak {0} / 計 {1}', 'Peak {0} / Total {1}', [m.peakLifeDps.toFixed(1), Math.round(m.totalLifeDamage).toLocaleString()]);
    }
    if (ui.trainingPostureDps) ui.trainingPostureDps.textContent = m.curPostureDps.toFixed(1);
    if (ui.trainingPostureSub) {
      ui.trainingPostureSub.textContent = tr('Peak {0} / 計 {1}', 'Peak {0} / Total {1}', [m.peakPostureDps.toFixed(1), Math.round(m.totalPostureDamage).toLocaleString()]);
    }
    if (ui.trainingBreakCount) ui.trainingBreakCount.textContent = `BREAK: ${m.breakCount}`;
  }

  // フォーカス表示
  ui.focusBadge.classList.toggle('active', focusMode);
  ui.focusBadge.textContent = focusMode ? 'LOCK ON' : 'LOCK';
  canvas.classList.toggle('focus-active', focusMode && gameState === 'playing');

  // 回復アイテム残数表示（リペア使用回数+1対応）
  const maxHeals = player.maxHeals || PLAYER_CONFIG.maxHeals;
  ui.healCountText.textContent = `${player.healsRemaining}/${maxHeals}`;
  if (ui.healSlots) {
    if (ui.healSlots.children.length !== maxHeals) {
      ui.healSlots.innerHTML = Array.from({ length: maxHeals }, () => '<span class="heal-pip"></span>').join('');
    }
    for (let i = 0; i < ui.healSlots.children.length; i++) {
      ui.healSlots.children[i].classList.toggle('used', i >= player.healsRemaining);
    }
  }

  // プレイヤー状態バッジ
  let badgeText = 'READY';
  let badgeClass = 'ready';
  if (player.guardBreakTimer > 0) {
    badgeText = 'GUARD BREAK';
    badgeClass = 'danger';
  } else if (player.isParrying()) {
    badgeText = 'PARRY WINDOW';
    badgeClass = 'parry';
  } else if (player.isNormalGuarding()) {
    badgeText = 'GUARD';
    badgeClass = 'guard';
  } else if (player.beamActive) {
    badgeText = 'BEAM';
    badgeClass = 'parry';
  } else if (player.dodgeTimer > 0) {
    badgeText = 'DODGE';
    badgeClass = 'parry';
  }
  ui.playerStateBadge.textContent = badgeText;
  ui.playerStateBadge.className = `state-badge ${badgeClass}`;
}

// ============================================================
// 背景・フォーカス外縁ライトアップ・ロックオン・全体描画
// ============================================================
// ミッション別の背景テーマ（弾幕視認性を最優先した極暗ベクターパレット）
const MISSION_BG_THEMES = {
  0:  { code: 'SIM-00', name: 'CALIBRATION ROOM',    bg: '#081014', truss: '#0c1820', grid: [54, 138, 152],  accent: [56, 217, 255],  dust: [130, 218, 232], motif: 'calibration' },
  1:  { code: 'SEC-01', name: 'PROVING DECK',        bg: '#090d16', truss: '#0d1320', grid: [72, 110, 155],  accent: [76, 232, 255],  dust: [148, 198, 232], motif: 'standard' },
  2:  { code: 'SEC-02', name: 'SENTINEL BAY',        bg: '#090f1a', truss: '#0f1828', grid: [90, 128, 178],  accent: [125, 211, 252], dust: [176, 214, 248], motif: 'sentinel' },
  3:  { code: 'SEC-03', name: 'ORDNANCE SILO',       bg: '#100e09', truss: '#18140d', grid: [146, 114, 62],  accent: [251, 191, 36],  dust: [232, 196, 132], motif: 'silo' },
  4:  { code: 'SEC-04', name: 'DEMOLITION YARD',     bg: '#110d0b', truss: '#1a1310', grid: [158, 98, 62],   accent: [251, 146, 60],  dust: [240, 176, 132], motif: 'yard' },
  5:  { code: 'SEC-05', name: 'THERMAL FURNACE',     bg: '#14090a', truss: '#1e0e10', grid: [168, 72, 62],   accent: [255, 107, 74],  dust: [255, 148, 108], motif: 'furnace' },
  6:  { code: 'SEC-06', name: 'FORGE CHAMBER',       bg: '#0c0f14', truss: '#141922', grid: [118, 132, 152], accent: [203, 213, 225], dust: [200, 210, 225], motif: 'forge' },
  7:  { code: 'SEC-07', name: 'CONTAINMENT PIT',     bg: '#0a0e12', truss: '#101820', grid: [68, 138, 128],  accent: [52, 211, 153],  dust: [130, 224, 196], motif: 'pit' },
  8:  { code: 'SEC-08', name: 'DUAL SYNC HALL',      bg: '#100a15', truss: '#180f20', grid: [136, 86, 158],  accent: [244, 114, 182], dust: [224, 156, 232], motif: 'twin' },
  9:  { code: 'SEC-09', name: 'RELAY ARRAY',         bg: '#071112', truss: '#0d1b1d', grid: [54, 142, 138],  accent: [45, 212, 191],  dust: [134, 232, 222], motif: 'relay' },
  10: { code: 'SEC-10', name: 'GRAVITY PRESS',       bg: '#080b18', truss: '#0e1326', grid: [78, 98, 176],   accent: [96, 165, 250],  dust: [152, 180, 246], motif: 'gravity' },
  11: { code: 'SEC-11', name: 'ORBITAL LAUNCH GATE', bg: '#070914', truss: '#0e1224', grid: [112, 118, 168], accent: [253, 224, 71],  dust: [236, 232, 200], motif: 'launch' },
  12: { code: 'SEC-∞',  name: 'DEEP SIMULATION',     bg: '#0b0816', truss: '#130e24', grid: [122, 86, 186],  accent: [192, 132, 252], dust: [198, 168, 252], motif: 'endless' },
};

function drawArenaBackground() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const alert = Math.max(0, Math.min(1, tacticalState.arenaAlertLevel || 0));
  const alertPulse = 0.72 + 0.28 * Math.sin(elapsedTime * 5.4);
  const themeKey = isTrainingMode ? 0 : (currentMission || 1);
  const theme = MISSION_BG_THEMES[themeKey] || MISSION_BG_THEMES[1];
  const isUberBg = Boolean(activeMissionKey && activeMissionKey.isUber);

  // 極小カメラG追従・ズーム時にも端が見切れないオーバースキャン背景塗り
  ctx.fillStyle = isUberBg ? '#13060d' : theme.bg;
  ctx.fillRect(-70, -70, w + 140, h + 140);

  // テーマ固有の微細な環境アンビエントグラデーション
  if (isUberBg) {
    const uberGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 60, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    uberGrad.addColorStop(0, 'rgba(185, 28, 28, 0.16)');
    uberGrad.addColorStop(0.55, 'rgba(126, 34, 206, 0.09)');
    uberGrad.addColorStop(1, 'rgba(251, 191, 36, 0.06)');
    ctx.fillStyle = uberGrad;
    ctx.fillRect(0, 0, w, h);
  } else {
    const [ar, ag, ab] = theme.accent;
    const ambGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    ambGrad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, 0.065)`);
    ambGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ambGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // ---- 背景奥行き層：無人兵器廠 ARSENAL-2232 の区画別構造トラス＆ダクト ----
  const camMode = userSettings.cameraMode || 'fixed';
  const pDeepX = camMode === 'full' ? (tacticalState.camX || 0) * 0.72 : 0;
  const pDeepY = camMode === 'full' ? (tacticalState.camY || 0) * 0.72 : 0;
  const [gr0, gg0, gb0] = theme.grid;
  const [ar0, ag0, ab0] = theme.accent;
  const cr = Math.round(ar0 + (255 - ar0) * alert);
  const cg = Math.round(ag0 + (82 - ag0) * alert);
  const cb = Math.round(ab0 + (68 - ab0) * alert);

  ctx.save();
  ctx.translate(pDeepX, pDeepY);
  // 巨大主桁ビーム（極暗スレート：弾幕視認性を1%も落とさない輝度）
  ctx.fillStyle = theme.truss;
  ctx.fillRect(-40, h * 0.16, w + 80, 18);
  ctx.fillRect(-40, h * 0.82, w + 80, 18);
  ctx.fillRect(w * 0.18, -40, 16, h + 80);
  ctx.fillRect(w * 0.81, -40, 16, h + 80);

  // 斜めトラス筋交い
  ctx.strokeStyle = `rgba(${Math.round(gr0 + 70 * alert)}, ${Math.round(gg0 - 20 * alert)}, ${Math.round(gb0 - 30 * alert)}, 0.14)`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = -60; x < w + 80; x += 110) {
    ctx.moveTo(x, h * 0.16);
    ctx.lineTo(x + 55, h * 0.16 + 18);
    ctx.lineTo(x + 110, h * 0.16);
    ctx.moveTo(x, h * 0.82);
    ctx.lineTo(x + 55, h * 0.82 + 18);
    ctx.lineTo(x + 110, h * 0.82);
  }
  ctx.stroke();

  // 床下の淡いダクトスリット
  ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.048 + alert * 0.035 * alertPulse})`;
  ctx.fillRect(w * 0.24, h * 0.16 + 7, w * 0.52, 4);
  ctx.fillRect(w * 0.24, h * 0.82 + 7, w * 0.52, 4);

  // 区画ごとの固有アーキテクチャ・床モチーフ（極低不透明度）
  ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.095 + alert * 0.06 * alertPulse})`;
  ctx.lineWidth = 1.6;
  const cx = w * 0.5;
  const cy = h * 0.5;
  if (theme.motif === 'calibration') {
    // キャリブレーション：距離目盛り軸＋同心スケール
    for (let r = 100; r <= 300; r += 100) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(40, cy); ctx.lineTo(w - 40, cy);
    ctx.moveTo(cx, 40); ctx.lineTo(cx, h - 40);
    ctx.stroke();
  } else if (theme.motif === 'sentinel') {
    // M2 試験場：二重試験リング＋対角照準線
    ctx.beginPath();
    ctx.arc(cx, cy, 180, 0, Math.PI * 2);
    ctx.arc(cx, cy, 245, 0, Math.PI * 2);
    ctx.moveTo(cx - 280, cy - 160); ctx.lineTo(cx + 280, cy + 160);
    ctx.moveTo(cx + 280, cy - 160); ctx.lineTo(cx - 280, cy + 160);
    ctx.stroke();
  } else if (theme.motif === 'silo') {
    // M3 弾薬サイロ：六角サイロハッチ群
    const drawHex = (hx, hy, hr) => {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3 + Math.PI / 6;
        const px = hx + Math.cos(a) * hr;
        const py = hy + Math.sin(a) * hr;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    };
    drawHex(cx, cy, 130);
    drawHex(cx - 260, cy - 120, 74);
    drawHex(cx + 260, cy - 120, 74);
    drawHex(cx - 260, cy + 120, 74);
    drawHex(cx + 260, cy + 120, 74);
  } else if (theme.motif === 'yard') {
    // M4 解体場：大型コンベア＆目標枠
    ctx.strokeRect(cx - 320, cy - 180, 640, 360);
    ctx.beginPath();
    for (let x = cx - 280; x <= cx + 280; x += 70) {
      ctx.moveTo(x, cy - 180); ctx.lineTo(x + 28, cy - 160);
      ctx.moveTo(x, cy + 180); ctx.lineTo(x + 28, cy + 160);
    }
    ctx.stroke();
  } else if (theme.motif === 'furnace') {
    // M5 灼熱炉心：排熱スリット格子＋炉心同心円
    ctx.fillStyle = `rgba(255, 92, 48, ${0.04 + 0.025 * Math.sin(elapsedTime * 2.8)})`;
    for (let y = h * 0.28; y <= h * 0.72; y += 64) {
      ctx.fillRect(w * 0.26, y, w * 0.48, 8);
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 150, 0, Math.PI * 2);
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme.motif === 'forge') {
    // M6 鍛造室：鋭角ダイアモンド紋＆精密プレート分割
    ctx.beginPath();
    ctx.moveTo(cx, cy - 220); ctx.lineTo(cx + 260, cy); ctx.lineTo(cx, cy + 220); ctx.lineTo(cx - 260, cy); ctx.closePath();
    ctx.moveTo(cx, cy - 140); ctx.lineTo(cx + 165, cy); ctx.lineTo(cx, cy + 140); ctx.lineTo(cx - 165, cy); ctx.closePath();
    ctx.stroke();
  } else if (theme.motif === 'pit') {
    // M7 封鎖ピット：多重隔離円＋回転レーダースイープ
    for (let r = 110; r <= 270; r += 80) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const sweepA = elapsedTime * 0.45;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepA) * 270, cy + Math.sin(sweepA) * 270);
    ctx.stroke();
  } else if (theme.motif === 'twin') {
    // M8 ツイン同期ホール：左右対称ツインサークル＋シアン／マゼンタ分割
    ctx.beginPath();
    ctx.moveTo(cx, 24); ctx.lineTo(cx, h - 24);
    ctx.stroke();
    ctx.strokeStyle = `rgba(56, 217, 255, ${0.11 + alert * 0.05})`;
    ctx.beginPath();
    ctx.arc(w * 0.32, cy, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(244, 114, 182, ${0.11 + alert * 0.05})`;
    ctx.beginPath();
    ctx.arc(w * 0.68, cy, 145, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme.motif === 'relay') {
    // M9 中継アレイ：通信ノード結線＋パルス環
    const nodes = [[w * 0.25, h * 0.3], [w * 0.75, h * 0.3], [w * 0.25, h * 0.7], [w * 0.75, h * 0.7], [cx, cy]];
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(cx, cy); ctx.lineTo(nodes[i][0], nodes[i][1]);
    }
    ctx.stroke();
    for (const [nx, ny] of nodes) {
      ctx.beginPath();
      ctx.arc(nx, ny, 34, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (theme.motif === 'gravity') {
    // M10 高圧圧縮室：八角形プレッシャー枠＋内向き収束線
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4 + Math.PI / 8;
      const ox = cx + Math.cos(a) * 255;
      const oy = cy + Math.sin(a) * 230;
      if (k === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
    }
    ctx.closePath();
    ctx.stroke();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 260, cy + Math.sin(a) * 210);
      ctx.lineTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 95);
      ctx.stroke();
    }
  } else if (theme.motif === 'launch') {
    // M11 軌道出荷ゲート：封印された巨大円形ハッチ＋黄金軌道アーク
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 200, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // 封印ハッチの放射ロックライン
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + elapsedTime * 0.03;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 90, Math.sin(a) * 90);
      ctx.lineTo(Math.cos(a) * 260, Math.sin(a) * 260);
      ctx.stroke();
    }
    ctx.restore();
  } else if (theme.motif === 'endless') {
    // M12 無限試験：ゆっくり回転する量子六角フレーム
    ctx.save();
    ctx.translate(cx, cy);
    for (let layer = 0; layer < 2; layer++) {
      ctx.save();
      ctx.rotate(elapsedTime * (layer === 0 ? 0.08 : -0.06));
      const r = layer === 0 ? 235 : 155;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else {
    // M1 標準戦術リング
    ctx.beginPath();
    ctx.arc(cx, cy, 220, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 床中央の極薄区画ステンシル表記
  ctx.font = '900 42px Consolas, "Segoe UI", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.042)`;
  ctx.fillText(theme.code, cx, cy - 10);
  ctx.font = '800 13px Consolas, "Segoe UI", monospace';
  ctx.fillText(theme.name, cx, cy + 26);
  ctx.restore();

  // ---- 軌道ダスト／区画パーティクル層 ----
  const dustParallax = camMode === 'full' ? 0.45 : camMode === 'subtle' ? 0.25 : 0;
  const pMidX = (tacticalState.camX || 0) * dustParallax;
  const pMidY = (tacticalState.camY || 0) * dustParallax;
  ctx.save();
  ctx.translate(pMidX, pMidY);
  const [dr0, dg0, db0] = theme.dust;
  const dustColorBase = alert > 0.3
    ? `${Math.round(dr0 + (245 - dr0) * alert)}, ${Math.round(dg0 - 70 * alert)}, ${Math.round(db0 - 95 * alert)}`
    : `${dr0}, ${dg0}, ${db0}`;
  const isFurnace = theme.motif === 'furnace';
  const isLaunch = theme.motif === 'launch';
  for (let i = 0; i < PARALLAX_DUST_SEEDS.length; i++) {
    const d = PARALLAX_DUST_SEEDS[i];
    let dx, dy;
    if (isFurnace) {
      // 灼熱炉心：下から上へ漂う極微細な火の粉
      dx = ((d.nx * w + Math.sin(elapsedTime * 1.1 + i) * 16) % w + w) % w;
      dy = ((d.ny * h - elapsedTime * (d.speed * 1.15)) % h + h) % h;
    } else if (isLaunch) {
      // 出荷ゲート：深宇宙の星屑のように静かに瞬く
      dx = d.nx * w;
      dy = d.ny * h;
    } else {
      dx = ((d.nx * w - elapsedTime * d.speed) % w + w) % w;
      dy = ((d.ny * h + elapsedTime * d.speed * 0.24) % h + h) % h;
    }
    const alpha = isLaunch ? d.alpha * (0.7 + 0.55 * Math.sin(elapsedTime * 2.1 + i * 1.7)) : d.alpha;
    ctx.fillStyle = `rgba(${dustColorBase}, ${Math.min(0.45, alpha)})`;
    ctx.fillRect(dx, dy, d.r, d.r);
  }
  ctx.restore();

  // グリッド線（テーマ色→警戒時クリムゾンへシフト）
  const gr = Math.round(gr0 + (220 - gr0) * alert);
  const gg = Math.round(gg0 + (62 - gg0) * alert);
  const gb = Math.round(gb0 + (76 - gb0) * alert);
  ctx.strokeStyle = `rgba(${gr}, ${gg}, ${gb}, ${0.11 + alert * 0.045 * alertPulse})`;
  ctx.lineWidth = 1;
  const grid = 55;
  ctx.beginPath();
  for (let x = grid; x < w; x += grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = grid; y < h; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // 四隅の極薄戦術区画テレメトリ
  ctx.save();
  ctx.font = '700 9.5px Consolas, "Segoe UI", monospace';
  ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.19 + alert * 0.08})`;
  ctx.textAlign = 'left';
  ctx.fillText(`ARSENAL-2232 // ${theme.code} ${theme.name}`, 18, 22);
  ctx.textAlign = 'right';
  ctx.fillText(isUberBg ? 'DEEP-SIM // UBER OVERRIDE' : alert > 0.35 ? 'THERMAL / OUTPUT ALERT' : 'SIM-GRID ACTIVE', w - 18, 22);
  ctx.restore();

  ctx.strokeStyle = `rgba(${Math.round(ar0 + (255 - ar0) * alert)}, ${Math.round(ag0 + (66 - ag0) * alert)}, ${Math.round(ab0 + (76 - ab0) * alert)}, ${0.32 + alert * 0.28 * alertPulse})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // ボスHP50%以下時の外周アンバー／クリムゾン警戒照明グロー
  if (alert > 0.02) {
    const rim = 44;
    const a = 0.16 * alert * alertPulse;
    ctx.save();
    let g = ctx.createLinearGradient(0, 0, 0, rim);
    g.addColorStop(0, `rgba(255, 68, 56, ${a})`);
    g.addColorStop(1, 'rgba(255, 68, 56, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, rim);
    g = ctx.createLinearGradient(0, h, 0, h - rim);
    g.addColorStop(0, `rgba(255, 68, 56, ${a})`);
    g.addColorStop(1, 'rgba(255, 68, 56, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, h - rim, w, rim);
    ctx.restore();
  }
}

/**
 * ボスブレイク中および体幹残25%以下（リーチ）のターゲットロックオン演出
 */
function drawBrokenBossTargetLock() {
  if (stagePhase !== 'boss_fight' || isTrainingMode) return;
  const units = getBossUnits();
  const t = performance.now() * 0.001;
  for (const u of units) {
    if (!u || u.hp <= 0) continue;

    // 1. 体幹残25%以下（ブレイク・リーチ）：不安定に脈打つ琥珀の臨界リング＋[ ACS CRITICAL ]
    if (!u.isBroken && u.maxPosture > 0 && u.posture > 0 && u.posture / u.maxPosture <= 0.25) {
      const reachRatio = 1 - u.posture / (u.maxPosture * 0.25); // 0..1
      const pulse = 0.55 + 0.45 * Math.sin(t * (10 + reachRatio * 10));
      const r = (u.radius || 50) + 17;
      ctx.save();
      ctx.translate(u.x, u.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.save();
      ctx.rotate(-t * (1.8 + reachRatio * 2.2));
      ctx.strokeStyle = `rgba(255, 196, 72, ${(0.36 + reachRatio * 0.42) * pulse})`;
      ctx.lineWidth = 2.0 + reachRatio * 1.1;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.font = '800 9.5px Consolas, "Segoe UI", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255, 212, 102, ${(0.58 + reachRatio * 0.36) * pulse})`;
      ctx.fillText('[ ACS CRITICAL ]', 0, r + 18);
      ctx.restore();
      continue;
    }

    if (!u.isBroken) continue;
    const pulse = 0.78 + 0.22 * Math.sin(t * 14);
    const r = (u.radius || 50) + 22 + Math.sin(t * 10) * 3;
    const arm = 16;

    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.globalCompositeOperation = 'lighter';

    // 回転する琥珀色の外周点線リング
    ctx.save();
    ctx.rotate(t * 2.4);
    ctx.strokeStyle = `rgba(255, 224, 102, ${0.55 * pulse})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 四隅ロックオンブラケット
    ctx.strokeStyle = `rgba(255, 224, 102, ${0.95 * pulse})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r, -r + arm); ctx.lineTo(-r, -r); ctx.lineTo(-r + arm, -r);
    ctx.moveTo(r - arm, -r); ctx.lineTo(r, -r); ctx.lineTo(r, -r + arm);
    ctx.moveTo(r, r - arm); ctx.lineTo(r, r); ctx.lineTo(r - arm, r);
    ctx.moveTo(-r + arm, r); ctx.lineTo(-r, r); ctx.lineTo(-r, r - arm);
    ctx.stroke();

    // 下部タグ
    ctx.font = '900 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe066';
    ctx.fillText('[ POSTURE BROKEN // LOCK ]', 0, r + 24);
    ctx.restore();
  }
}

/**
 * 戦闘中リアルタイム無線（ウィンドウなし・画面下部に文字のみ表示）
 */
function drawCombatSubtitle() {
  if (gameState !== 'playing') return;
  const sub = tacticalState.combatSubtitle;
  if (!sub || sub.timer <= 0) return;

  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const inP = Math.min(1, (sub.maxTimer - sub.timer) / 0.18);
  const outP = Math.min(1, sub.timer / 0.6);
  const alpha = inP * outP;
  if (alpha <= 0.01) return;

  const slideY = -(1 - inP) * 6;
  const cx = w * 0.5;
  const speakerY = 108 + slideY;
  const textY = 128 + slideY;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.94)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1.5;

  // 話者ラベル（極小・アクセントカラー）
  ctx.font = '800 10.5px Consolas, "Segoe UI", monospace';
  ctx.strokeStyle = 'rgba(4, 8, 16, 0.88)';
  ctx.lineWidth = 3.0;
  ctx.strokeText(sub.speaker, cx, speakerY, w - 64);
  ctx.fillStyle = sub.color || '#6ef7ff';
  ctx.fillText(sub.speaker, cx, speakerY, w - 64);

  // 本文1行（ウィンドウ・枠なし、高コントラスト文字のみ）
  ctx.font = '700 14.5px "Segoe UI", "Hiragino Kaku Gothic ProN", "Yu Gothic UI", sans-serif';
  ctx.strokeStyle = 'rgba(4, 8, 16, 0.92)';
  ctx.lineWidth = 3.8;
  ctx.strokeText(sub.text, cx, textY, w - 64);
  ctx.fillStyle = '#f4f9ff';
  ctx.fillText(sub.text, cx, textY, w - 64);
  ctx.restore();
}

/**
 * AP30%以下のコックピット赤ビネット＋HT-09 0.8秒無機質システムコール
 */
function drawCockpitOverlay() {
  if (gameState !== 'playing') return;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;

  // 1. AP 30%以下：画面外縁のみに呼吸する赤ビネット（中央の視界は一切妨げない）
  const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
  if (player.hp > 0 && hpRatio <= 0.3) {
    const severity = 1 - hpRatio / 0.3; // 0〜1
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 8.5);
    const alpha = (0.16 + severity * 0.16) * pulse;
    ctx.save();
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.36,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.68
    );
    vig.addColorStop(0, 'rgba(255, 24, 48, 0)');
    vig.addColorStop(1, `rgba(220, 20, 48, ${alpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // 2. HT-09 無機質システムコール（画面左上に短く鋭く表示）
  if (tacticalState.cockpitCalls.length > 0) {
    let curY = 56;
    for (const c of tacticalState.cockpitCalls) {
      const inP = Math.min(1, (c.maxTimer - c.timer) / 0.08);
      const outP = Math.min(1, c.timer / 0.28);
      const alpha = inP * outP;
      const slideX = (1 - inP) * -18;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 11.5px Consolas, "Segoe UI", monospace';
      const tw = ctx.measureText(c.text).width;
      const bx = 18 + slideX;
      const bw = tw + 24;
      const bh = 24;
      ctx.fillStyle = 'rgba(6, 12, 22, 0.82)';
      ctx.fillRect(bx, curY, bw, bh);
      ctx.fillStyle = c.color;
      ctx.fillRect(bx, curY, 3.5, bh);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, curY, bw, bh);
      ctx.fillStyle = c.color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, bx + 11, curY + bh * 0.5 + 0.5);
      ctx.restore();
      curY += bh + 6;
    }
  }
}

function drawFocusLockOn(target) {
  if (!focusMode || !isTargetAlive(target) || gameState !== 'playing') return;
  const r = target.radius + 16 + Math.sin(focusPulseTime * 7) * 2.5;
  const rot = focusPulseTime * 1.6;

  ctx.save();
  ctx.translate(target.x, target.y);

  ctx.strokeStyle = 'rgba(110, 247, 255, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(rot);
  ctx.strokeStyle = '#6ef7ff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(r + 8, 0);
    ctx.lineTo(r - 4, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFocusEdgeLightUp() {
  if (!focusMode || gameState !== 'playing') return;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const pulse = 0.78 + 0.22 * Math.sin(focusPulseTime * 4.5);
  const edgeSize = 54;
  const alpha = 0.22 * pulse;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  let g = ctx.createLinearGradient(0, 0, 0, edgeSize);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, edgeSize);

  g = ctx.createLinearGradient(0, h, 0, h - edgeSize);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h - edgeSize, w, edgeSize);

  g = ctx.createLinearGradient(0, 0, edgeSize, 0);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, edgeSize, h);

  g = ctx.createLinearGradient(w, 0, w - edgeSize, 0);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(w - edgeSize, 0, edgeSize, h);

  ctx.strokeStyle = `rgba(110, 247, 255, ${0.42 * pulse})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.restore();
}

function drawEventBanners() {
  if (eventBanners.length === 0 || gameState !== 'playing') return;
  const w = GAME_CONFIG.arenaWidth;
  const isBossHud = stagePhase === 'boss_entering' || stagePhase === 'boss_fight';
  const hasCombatSubtitle = Boolean(tacticalState.combatSubtitle && tacticalState.combatSubtitle.timer > 0);
  const baseY = hasCombatSubtitle ? 148 : isBossHud ? 104 : 66;
  let curY = baseY;
  eventBanners.forEach((b) => {
    const fadeIn = Math.min(1, (b.maxTimer - b.timer) / 0.16);
    const fadeOut = Math.min(1, b.timer / 0.4);
    const alpha = fadeIn * fadeOut;
    const hasSub = Boolean(b.sub && b.sub.trim());
    const bh = hasSub ? 40 : 28;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(b.title).width;
    ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
    const sw = hasSub ? ctx.measureText(b.sub).width : 0;
    const bw = Math.min(w - 80, Math.max(220, Math.max(tw, sw) + 34));
    const bx = (w - bw) * 0.5;
    ctx.fillStyle = 'rgba(10, 16, 28, 0.86)';
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx, curY, bw, bh, 7) : ctx.rect(bx, curY, bw, bh);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = b.color;
    ctx.fillText(b.title, w * 0.5, hasSub ? curY + 13 : curY + bh * 0.5, bw - 18);
    if (hasSub) {
      ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#e2f1ff';
      ctx.fillText(b.sub, w * 0.5, curY + 29, bw - 18);
    }
    ctx.restore();
    curY += bh + 6;
  });
}

function drawBossWarningBanner() {
  if (stagePhase !== 'boss_warning' || bossWarningAlertDelay > 0) return;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const flash = 0.65 + 0.35 * Math.sin(elapsedTime * 22);

  ctx.save();
  ctx.fillStyle = `rgba(255, 32, 64, ${0.14 * flash})`;
  ctx.fillRect(0, h * 0.5 - 52, w, 104);

  ctx.strokeStyle = `rgba(255, 71, 87, ${0.85 * flash})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.5 - 52);
  ctx.lineTo(w, h * 0.5 - 52);
  ctx.moveTo(0, h * 0.5 + 52);
  ctx.lineTo(w, h * 0.5 + 52);
  ctx.stroke();

  ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgba(255, 224, 102, ${0.95 * flash})`;
  ctx.fillText(
    activeMissionKey && activeMissionKey.isUber
      ? `WARNING  //  ★ UBER ${boss.bossName.replace(/^★\s*UBER\s*/i, '')} DETECTED ★`
      : currentMission === 11
        ? 'WARNING  //  FINAL BOSS APPROACHING'
        : 'WARNING  //  BOSS APPROACHING',
    w * 0.5,
    h * 0.5
  );
  ctx.restore();
}

function drawMissionStartIntro() {
  if (!missionStartIntro) return;
  const intro = missionStartIntro;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const t = intro.elapsed;
  const dur = intro.totalDuration;
  const inP = Math.min(1, t / 0.14);
  const outP = t > dur - 0.18 ? Math.max(0, (dur - t) / 0.18) : 1;
  const alpha = inP * outP;
  if (alpha <= 0.01) return;

  const easeIn = 1 - Math.pow(1 - inP, 3);
  const cy = h * 0.29;
  const bandH = 62 * (0.4 + 0.6 * easeIn);

  ctx.save();
  ctx.globalAlpha = alpha;

  // 薄い戦術スキャン帯（画面横幅いっぱいにサッと展開）
  const grad = ctx.createLinearGradient(0, cy, w, cy);
  grad.addColorStop(0, 'rgba(6, 12, 24, 0)');
  grad.addColorStop(0.22, 'rgba(6, 12, 24, 0.72)');
  grad.addColorStop(0.78, 'rgba(6, 12, 24, 0.72)');
  grad.addColorStop(1, 'rgba(6, 12, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, cy - bandH * 0.5, w, bandH);

  // 上下のシャープなシアン／パープル・アクセントライン
  const lineHalf = w * 0.42 * easeIn;
  ctx.strokeStyle = intro.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - lineHalf, cy - bandH * 0.5);
  ctx.lineTo(w * 0.5 + lineHalf, cy - bandH * 0.5);
  ctx.moveTo(w * 0.5 - lineHalf, cy + bandH * 0.5);
  ctx.lineTo(w * 0.5 + lineHalf, cy + bandH * 0.5);
  ctx.stroke();

  // 左右からスライドインする戦術テキスト
  const slideShift = (1 - easeIn) * 34;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = intro.accent;
  ctx.fillText(intro.code, w * 0.5 - slideShift, cy - 12);

  ctx.font = '900 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(intro.title, w * 0.5 + slideShift, cy + 12);

  ctx.restore();
}

/**
 * フォーカス中／ボス戦中の自機⇔対象間の極薄戦術距離ライン（FCS空間レンジ演出）
 */
function drawTacticalRangeLink() {
  if (gameState !== 'playing') return;
  let target = isTargetAlive(lockedTarget) ? lockedTarget : null;
  if (!target && stagePhase === 'boss_fight' && !isTrainingMode) {
    const units = getBossUnits().filter((u) => u && u.hp > 0);
    if (units.length > 0) {
      target = units.reduce((best, u) => {
        const d = Math.hypot(u.x - player.x, u.y - player.y);
        return !best || d < best.d ? { u, d } : best;
      }, null)?.u;
    }
  }
  if (!target) return;

  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < (target.radius || 24) + player.radius + 24) return;

  const ux = dx / dist;
  const uy = dy / dist;
  const sx = player.x + ux * (player.radius + 24);
  const sy = player.y + uy * (player.radius + 24);
  const ex = target.x - ux * ((target.radius || 28) + 20);
  const ey = target.y - uy * ((target.radius || 28) + 20);
  const isBroken = Boolean(target.isBroken);
  const inMelee = dist <= (player.saberRange || 100) + (target.radius || 28) + 12;

  ctx.save();
  ctx.strokeStyle = isBroken
    ? 'rgba(255, 224, 102, 0.22)'
    : inMelee
      ? 'rgba(110, 247, 255, 0.22)'
      : 'rgba(110, 247, 255, 0.11)';
  ctx.lineWidth = 1.1;
  ctx.setLineDash([5, 9]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  ctx.setLineDash([]);

  // 距離目盛（中点から少しオフセット）
  const mx = (sx + ex) * 0.5;
  const my = (sy + ey) * 0.5;
  const nx = -uy;
  const ny = ux;
  const meters = Math.round(dist * 0.5);
  ctx.font = '700 9.5px Consolas, "Segoe UI", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isBroken
    ? 'rgba(255, 224, 102, 0.65)'
    : inMelee
      ? 'rgba(110, 247, 255, 0.62)'
      : 'rgba(148, 210, 240, 0.36)';
  ctx.fillText(`${meters}m`, mx + nx * 11, my + ny * 11);
  ctx.restore();
}

function drawReticle() {
  if (gameState !== 'playing') return;
  let x = inputState.mouseX;
  let y = inputState.mouseY;
  if (inputState.useStickAim && !lockedTarget) {
    x = player.x + Math.cos(inputState.stickAimAngle) * 115;
    y = player.y + Math.sin(inputState.stickAimAngle) * 115;
  }

  // FCS照準対象（フォーカス対象 > 最寄りターゲット）
  const fcsTarget = isTargetAlive(lockedTarget) ? lockedTarget : findNearestEnemy();
  const targetDist = fcsTarget ? Math.hypot(fcsTarget.x - player.x, fcsTarget.y - player.y) : null;
  const targetRad = fcsTarget ? fcsTarget.radius || 24 : 0;
  const inMeleeRange = targetDist !== null && !player.dualGunOnly && targetDist <= (player.saberRange || 100) + targetRad + 16;
  const inOptimalRange =
    targetDist !== null &&
    (inMeleeRange ||
      (player.isHeatWeaponEquipped() && targetDist <= ((player.equippedMainWeapon?.range || 460) + targetRad)) ||
      (player.equippedWeapon && targetDist <= 420 + targetRad));
  const targetBroken = Boolean(fcsTarget && fcsTarget.isBroken);
  const now = performance.now() * 0.001;

  const mainColor = player.isParrying()
    ? '#ffffff'
    : targetBroken
      ? '#ffe066'
      : inMeleeRange
        ? '#7df9ff'
        : inOptimalRange
          ? 'rgba(110, 247, 255, 0.92)'
          : 'rgba(110, 247, 255, 0.62)';

  const ringR = inOptimalRange ? 10 : 12.5;
  const bracketR = inMeleeRange ? 15 : inOptimalRange ? 17.5 : 20.5;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = focusMode && lockedTarget ? 0.48 : 0.92;

  // 中心リング＆精密十字
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = inOptimalRange ? 1.8 : 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.stroke();

  const len = 4.5;
  const gap = ringR + 2.5;
  ctx.beginPath();
  ctx.moveTo(-gap - len, 0);
  ctx.lineTo(-gap, 0);
  ctx.moveTo(gap, 0);
  ctx.lineTo(gap + len, 0);
  ctx.moveTo(0, -gap - len);
  ctx.lineTo(0, -gap);
  ctx.moveTo(0, gap);
  ctx.lineTo(0, gap + len);
  ctx.stroke();

  // FCS四隅コンバージェンス・ブラケット（有効射程内でキュッと内側に締まる）
  const arm = 4.5;
  ctx.strokeStyle = targetBroken
    ? 'rgba(255, 224, 102, 0.9)'
    : inOptimalRange
      ? 'rgba(110, 247, 255, 0.78)'
      : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-bracketR, -bracketR + arm); ctx.lineTo(-bracketR, -bracketR); ctx.lineTo(-bracketR + arm, -bracketR);
  ctx.moveTo(bracketR - arm, -bracketR); ctx.lineTo(bracketR, -bracketR); ctx.lineTo(bracketR, -bracketR + arm);
  ctx.moveTo(bracketR, bracketR - arm); ctx.lineTo(bracketR, bracketR); ctx.lineTo(bracketR - arm, bracketR);
  ctx.moveTo(-bracketR + arm, bracketR); ctx.lineTo(-bracketR, bracketR); ctx.lineTo(-bracketR, bracketR - arm);
  ctx.stroke();

  // 右アーク：サブ武装 残弾 / リロード進捗（画面端を見ずに手元で把握）
  const arcR = 23;
  ctx.lineCap = 'round';
  if (player.equippedWeapon && !player.noGunAllowed && player.subMaxAmmo > 0) {
    const startA = -Math.PI * 0.32;
    const spanA = Math.PI * 0.64;
    ctx.strokeStyle = 'rgba(10, 18, 32, 0.48)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, arcR, startA, startA + spanA);
    ctx.stroke();

    if (player.subReloadTimer > 0 && player.subReloadDuration > 0) {
      const rp = Math.max(0, Math.min(1, 1 - player.subReloadTimer / player.subReloadDuration));
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, arcR, startA + spanA * (1 - rp), startA + spanA);
      ctx.stroke();
      // 回転リロードティック
      const tickA = now * 8;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, ringR - 3.5, tickA, tickA + Math.PI * 0.9);
      ctx.stroke();
    } else {
      const ammoR = Math.max(0, Math.min(1, player.subAmmo / player.subMaxAmmo));
      if (ammoR > 0.01) {
        ctx.strokeStyle = ammoR <= 0.25 ? '#fbbf24' : '#5cf2ff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, startA + spanA * (1 - ammoR), startA + spanA);
        ctx.stroke();
      }
    }
  }

  // 左アーク：二丁時は2枠目残弾、通常時は回避CDステータス
  const leftStart = Math.PI * 0.68;
  const leftSpan = Math.PI * 0.64;
  if (player.dualGunOnly && player.equippedWeapon2 && player.sub2MaxAmmo > 0) {
    ctx.strokeStyle = 'rgba(10, 18, 32, 0.48)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, arcR, leftStart, leftStart + leftSpan);
    ctx.stroke();
    if (player.sub2ReloadTimer > 0 && player.sub2ReloadDuration > 0) {
      const rp2 = Math.max(0, Math.min(1, 1 - player.sub2ReloadTimer / player.sub2ReloadDuration));
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, arcR, leftStart, leftStart + leftSpan * rp2);
      ctx.stroke();
    } else {
      const ammo2R = Math.max(0, Math.min(1, player.sub2Ammo / player.sub2MaxAmmo));
      if (ammo2R > 0.01) {
        ctx.strokeStyle = ammo2R <= 0.25 ? '#fbbf24' : '#c084fc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, leftStart, leftStart + leftSpan * ammo2R);
        ctx.stroke();
      }
    }
  } else if (player.dodgeCooldownTimer > 0 && player.dodgeCooldown > 0) {
    const cdReady = Math.max(0, Math.min(1, 1 - player.dodgeCooldownTimer / player.dodgeCooldown));
    ctx.strokeStyle = 'rgba(10, 18, 32, 0.42)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, arcR, leftStart, leftStart + leftSpan);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, arcR, leftStart, leftStart + leftSpan * cdReady);
    ctx.stroke();
  }

  // 下部極小FCSテレメトリ（距離m / 状態タグ）
  if (targetDist !== null) {
    const meters = Math.round(targetDist * 0.5);
    const tag = player.subReloadTimer > 0
      ? 'RLD'
      : targetBroken
        ? 'LOCK'
        : inMeleeRange
          ? 'CQB'
          : `${meters}m`;
    ctx.font = '800 9px Consolas, "Segoe UI", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = player.subReloadTimer > 0
      ? '#fbbf24'
      : targetBroken
        ? '#ffe066'
        : inMeleeRange
          ? '#7df9ff'
          : 'rgba(186, 230, 253, 0.68)';
    ctx.fillText(tag, 0, bracketR + 5);
  }
  ctx.restore();
}

function render() {
  if (gameState === 'base' || gameState === 'title') return;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;

  ctx.save();
  const shake = effects.getShakeOffset();
  // ボス撃破スローモーション時のシネマティック微ズーム
  if (stagePhase === 'boss_dying' && bossDeathSeq) {
    const p = Math.min(1, bossDeathSeq.elapsed / bossDeathSeq.detonateAt);
    const zoom = bossDeathSeq.shattered
      ? 1 + 0.055 * Math.max(0, 1 - (bossDeathSeq.elapsed - bossDeathSeq.detonateAt) / 0.32)
      : 1 + 0.055 * (1 - Math.pow(1 - p, 2));
    const focusX = w * 0.5 + (bossDeathSeq.x - w * 0.5) * 0.35;
    const focusY = h * 0.5 + (bossDeathSeq.y - h * 0.5) * 0.35;
    ctx.translate(focusX + shake.x, focusY + shake.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-focusX, -focusY);
  } else {
    // 通常戦闘時の極小カメラG追従＋ブレイク／パリィ時の極小ズームパンチ
    const cx = shake.x - tacticalState.camX;
    const cy = shake.y - tacticalState.camY;
    if (tacticalState.zoomPunchTimer > 0 && tacticalState.zoomPunchAmt > 0.001) {
      const zp = tacticalState.zoomPunchTimer / Math.max(0.01, tacticalState.zoomPunchMax);
      const easeOut = zp * zp;
      const zoom = 1 + tacticalState.zoomPunchAmt * easeOut;
      const fx = w * 0.5 + (tacticalState.zoomFocusX - w * 0.5) * 0.25;
      const fy = h * 0.5 + (tacticalState.zoomFocusY - h * 0.5) * 0.25;
      ctx.translate(fx + cx, fy + cy);
      ctx.scale(zoom, zoom);
      ctx.translate(-fx, -fy);
    } else {
      ctx.translate(cx, cy);
    }
  }

  drawArenaBackground();

  // M9（占領）エリア描画 ＋ ランクI以降 オーバードライブ・ビーコン描画
  drawCaptureZone(ctx);
  drawOverdriveBeacon(ctx);

  // 竜巻・ノヴァ熱エリアなどの設置ハザード描画
  for (const h of hazards) {
    h.draw(ctx);
  }
  drawNovaHeatAreas(ctx);
  effects.drawBackgroundTraces(ctx);
  drawTacticalRangeLink();

  // ミサイル装備時の多重ロックオン候補インジケータ
  if (
    gameState === 'playing' &&
    player.equippedWeapon &&
    player.equippedWeapon.id === 'missile_pod' &&
    player.subReloadTimer <= 0 &&
    player.subAmmo > 0
  ) {
    const lockRange = evalBucket(player.equippedWeapon.lockRange, activeSkillStats?.gunRange, 150);
    const candidates = getTargetableEnemies()
      .map((t) => ({ t, d: Math.hypot(t.x - player.x, t.y - player.y) }))
      .filter((item) => item.d <= lockRange)
      .sort((a, b) => a.d - b.d);
    if (candidates.length > 0) {
      const lockCounts = new Map();
      const totalSalvo = Math.max(1, player.subAmmo);
      for (let i = 0; i < totalSalvo; i++) {
        const tgt = candidates[i % candidates.length].t;
        lockCounts.set(tgt, (lockCounts.get(tgt) || 0) + 1);
      }
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 217, 255, 0.78)';
      ctx.fillStyle = '#8cfaff';
      ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 2;
      for (const [tgt, count] of lockCounts.entries()) {
        const r = tgt.radius + 10;
        ctx.beginPath();
        ctx.moveTo(tgt.x, tgt.y - r);
        ctx.lineTo(tgt.x + r, tgt.y);
        ctx.lineTo(tgt.x, tgt.y + r);
        ctx.lineTo(tgt.x - r, tgt.y);
        ctx.closePath();
        ctx.stroke();
        if (count > 1) {
          ctx.fillText(`x${count}`, tgt.x + r * 0.72, tgt.y - r * 0.72);
        }
      }
      ctx.restore();
    }
  }

  if (stagePhase === 'mobs') {
    if (destructibleTarget && destructibleTarget.alive) {
      destructibleTarget.draw(ctx);
    }
    for (const m of mobs) {
      m.draw(ctx);
    }
  } else if (stagePhase === 'boss_entering' || stagePhase === 'boss_fight') {
    boss.drawTelegraph(ctx);
    boss.draw(ctx);
  } else if (stagePhase === 'boss_dying') {
    drawBossCollapsing(ctx);
  }
  if (randomEventState.anomalyElite && randomEventState.anomalyElite.alive) {
    randomEventState.anomalyElite.draw(ctx);
  }
  // オーバードライブ発動中：敵機に淡い紅蓮の狂暴化オーラを重ね描画
  if (randomEventState.overdriveActive && gameState === 'playing') {
    const odPulse = 0.65 + 0.35 * Math.sin(elapsedTime * 9);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(249, 115, 22, ${0.38 * odPulse})`;
    ctx.lineWidth = 2.4;
    for (const t of getTargetableEnemies()) {
      if (!t || t === destructibleTarget) continue;
      ctx.beginPath();
      ctx.arc(t.x, t.y, (t.radius || 22) + 5 + odPulse * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawEnemyHeatEffects(ctx);
  drawEnemyAilments(ctx);
  drawBrokenBossTargetLock();
  drawFocusLockOn(lockedTarget);
  drawMirages(ctx);
  // Uターンパリィバリア描画（短い黄金の弧状エネルギー障壁）
  if (parryBarriers.length > 0) {
    const nowT = performance.now() * 0.001;
    for (const pb of parryBarriers) {
      const ratio = Math.max(0, Math.min(1, pb.life / Math.max(0.1, pb.maxLife)));
      const pulse = 0.85 + 0.15 * Math.sin(nowT * 20);
      const halfArc = (pb.arcAngle || Math.PI * 0.48) * 0.5;
      const startA = pb.angle - halfArc;
      const endA = pb.angle + halfArc;
      const gaugeHalf = halfArc * ratio;

      ctx.save();
      ctx.translate(pb.x, pb.y);
      ctx.globalCompositeOperation = 'lighter';

      // 外側グロー帯（短い弧）
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.28 * ratio * pulse})`;
      ctx.lineWidth = (pb.thickness || 13) * 1.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, pb.radius, startA, endA);
      ctx.stroke();

      // メイン黄金アーク（全体枠）
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 * ratio})`;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, pb.radius, startA, endA);
      ctx.stroke();

      // 残り時間に応じた白金コアゲージ（中央から両端へ収縮）
      ctx.strokeStyle = `rgba(255, 251, 235, ${0.95 * pulse})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, pb.radius, pb.angle - gaugeHalf, pb.angle + gaugeHalf);
      ctx.stroke();

      // 弧の両端エミッタキャップ
      for (const ea of [startA, endA]) {
        const ex = Math.cos(ea) * pb.radius;
        const ey = Math.sin(ea) * pb.radius;
        ctx.fillStyle = `rgba(254, 240, 138, ${0.9 * ratio})`;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  drawShadowVisuals(ctx);
  player.draw(ctx, computeNearestDangerInfo());

  for (const b of bullets) {
    b.draw(ctx);
  }
  let hasShrapnelToDraw = false;
  for (let i = 0; i < playerProjectiles.length; i++) {
    const p = playerProjectiles[i];
    if (p.kind === 'player_gun' && p.isShrapnel) {
      if (p.alive) hasShrapnelToDraw = true;
      continue;
    }
    p.draw(ctx);
  }
  if (hasShrapnelToDraw) {
    const rawAlly = Number(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.allyEffectAlpha);
    const allyAlpha = Number.isFinite(rawAlly) ? Math.max(0, Math.min(1, rawAlly)) : 1;
    if (allyAlpha > 0.001) {
      ctx.save();
      ctx.globalAlpha *= allyAlpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'butt';
      ctx.strokeStyle = 'rgba(255, 138, 61, 0.7)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (let i = 0; i < playerProjectiles.length; i++) {
        const p = playerProjectiles[i];
        if (p.kind === 'player_gun' && p.isShrapnel && p.alive) {
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();

      ctx.strokeStyle = '#ffd8a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < playerProjectiles.length; i++) {
        const p = playerProjectiles[i];
        if (p.kind === 'player_gun' && p.isShrapnel && p.alive) {
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  effects.drawWorld(ctx);
  drawReticle();
  ctx.restore();

  drawFocusEdgeLightUp();
  drawCockpitOverlay();
  drawRandomEventHudOverlay();
  drawCombatSubtitle();
  drawEventBanners();
  drawBossWarningBanner();
  drawMissionStartIntro();
  // ボス撃破スローモーションの周辺ビネット＆シネマティックレターボックス演出
  if (stagePhase === 'boss_dying' && bossDeathSeq) {
    const p = Math.min(1, bossDeathSeq.elapsed / bossDeathSeq.detonateAt);
    const fadeOut = bossDeathSeq.shattered
      ? Math.max(0, 1 - (bossDeathSeq.elapsed - bossDeathSeq.detonateAt) / 0.32)
      : 1;
    const vigAlpha = (0.32 + p * 0.22) * fadeOut;
    ctx.save();
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, `rgba(6, 4, 10, ${vigAlpha})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    const barH = Math.round(28 * fadeOut * (0.65 + p * 0.35));
    if (barH > 1) {
      ctx.fillStyle = `rgba(4, 6, 12, ${0.75 * fadeOut})`;
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
    }
    ctx.restore();
  }
  effects.drawOverlay(ctx, w, h);
}

// ============================================================
// メインループ
// ============================================================
let lastTimestamp = performance.now();

function loop(now) {
  const dt = Math.min(GAME_CONFIG.maxDeltaTime, Math.max(0, (now - lastTimestamp) / 1000));
  lastTimestamp = now;

  const padInput = pollGamepad(dt);

  try {
    if (storyCommState) {
      if (!storyCommState.hovered) {
        storyCommState.timer -= dt;
      }
      const fillEl = document.getElementById('story-comm-bar-fill');
      if (fillEl && storyCommState.maxTimer > 0) {
        fillEl.style.width = `${Math.max(0, Math.min(100, (storyCommState.timer / storyCommState.maxTimer) * 100))}%`;
      }
      if (storyCommState.timer <= 0) hideStoryComm();
    }
    if (archiveToastState) {
      archiveToastState.timer -= dt;
      if (archiveToastState.timer <= 0) _showNextArchiveRecordPopup();
    }
    if (gameState === 'base') {
      ambientTickerTimer -= dt;
      if (ambientTickerTimer <= 0) refreshBaseAmbientTicker(true);
    }
    if (
      (_onboardingGuideTargetEl || _onboardingGuideActiveKey) &&
      (gameState !== 'base' ||
        (endgameUI &&
          (endgameUI.isAllEquipModalOpen ||
            endgameUI.isKeyTutorialOpen ||
            endgameUI.isPatchTutorialOpen ||
            endgameUI.isMilestoneModalOpen ||
            endgameUI.isPatchModalOpen ||
            endgameUI.isFilterModalOpen ||
            endgameUI.isArchiveModalOpen)) ||
        skillTreeUI.isOpen ||
        skillTreeUI.isTestModalOpen ||
        isPauseMenuOpen ||
        isControlsModalOpen ||
        isRecordsModalOpen ||
        isKeybindModalOpen ||
        isCinematicLogOpen ||
        isCreditsOpen)
    ) {
      hideOnboardingGuideBubble();
    }
    const isCombatRunning =
      gameState === 'playing' &&
      !skillTreeUI.isTestModalOpen &&
      !skillTreeUI.isOpen &&
      !isPauseMenuOpen &&
      !isOptionsModalOpen &&
      !isControlsModalOpen &&
      !isAppDialogOpen() &&
      !isShopOpen &&
      !isGarageOpen &&
      !isModModalOpen &&
      !endgameUI?.hasAnyOpenModal();

    updateTacticalTension(dt, isCombatRunning);

    if (gameState === 'title') {
      renderTitleBackground(now);
    } else if (isCombatRunning) {
      for (let i = eventBanners.length - 1; i >= 0; i--) {
        eventBanners[i].timer -= dt;
        if (eventBanners[i].timer <= 0) eventBanners.splice(i, 1);
      }
      if (hitstopTimer > 0) {
        if (padInput.dodgePressed) inputState.dodgePressed = true;
        if (padInput.saberPressed) inputState.saberPressed = true;
        if (padInput.shieldPressed) inputState.shieldPressed = true;
        if (padInput.healPressed) inputState.healPressed = true;
        if (padInput.subWeaponPressed) inputState.subWeaponPressed = true;
        hitstopTimer = Math.max(0, hitstopTimer - dt);
        effects.update(dt, true);
      } else if (stagePhase === 'boss_dying') {
        updateBossDeathSequence(dt, padInput);
      } else if (missionStartIntro && !missionStartIntro.landed) {
        if (padInput.dodgePressed) inputState.dodgePressed = true;
        if (padInput.saberPressed) inputState.saberPressed = true;
        if (padInput.shieldPressed) inputState.shieldPressed = true;
        if (padInput.healPressed) inputState.healPressed = true;
        if (padInput.subWeaponPressed) inputState.subWeaponPressed = true;
        // 0.22秒の超高速ブースト突入（残像＆逆噴射衝撃波のあと即通常戦闘へ）
        missionStartIntro.elapsed += dt;
        const p = Math.min(1, missionStartIntro.elapsed / missionStartIntro.slideDuration);
        const ease = 1 - Math.pow(1 - p, 3);
        player.x = missionStartIntro.startX + (missionStartIntro.targetX - missionStartIntro.startX) * ease;
        player.y = missionStartIntro.y;
        player.angle = 0;
        player.vx = (missionStartIntro.targetX - missionStartIntro.startX) * 3 * Math.pow(1 - p, 2);
        player.vy = 0;
        if (missionStartIntro.elapsed - missionStartIntro.lastTrailAt >= 0.045) {
          missionStartIntro.lastTrailAt = missionStartIntro.elapsed;
          effects.spawnAfterimage(player.x, player.y, player.radius, 0, missionStartIntro.accent, 0.24);
        }
        if (p >= 1) {
          missionStartIntro.landed = true;
          player.vx = 0;
          effects.addShake(4.2);
          effects.addFlash(missionStartIntro.accent, 0.13, 0.14);
          effects.spawnRing(player.x, player.y, 10, 92, missionStartIntro.accent, 4.5, 0.26);
          effects.spawnRing(player.x, player.y, 6, 54, '#ffffff', 2.4, 0.18);
          effects.spawnSparks(player.x, player.y, 14, {
            color: missionStartIntro.accent,
            secondaryColor: '#ffffff',
            angle: Math.PI,
            spread: 0.9,
            speedMin: 160,
            speedMax: 460,
            lifeMin: 0.12,
            lifeMax: 0.26,
            length: 18,
            width: 2.5,
          });
        }
        effects.update(dt, false);
      } else {
        if (missionStartIntro) {
          missionStartIntro.elapsed += dt;
          if (missionStartIntro.elapsed >= missionStartIntro.totalDuration) {
            missionStartIntro = null;
          }
        }
        // ブレイク・パリィ瞬間の濃密スローモーション（前半グッと溜めて後半スッと通常速度へ復帰）
        let slowMult = 1;
        if (tacticalState.breakSlowTimer > 0) {
          const sp = Math.pow(Math.max(0, Math.min(1, tacticalState.breakSlowTimer / Math.max(0.01, tacticalState.breakSlowMax))), 0.72);
          slowMult = Math.min(slowMult, 1 - 0.86 * sp);
        }
        if (tacticalState.parrySlowTimer > 0) {
          const pp = Math.pow(Math.max(0, Math.min(1, tacticalState.parrySlowTimer / Math.max(0.01, tacticalState.parrySlowMax))), 0.72);
          const pMin = tacticalState.parrySlowMinScale || 0.12;
          slowMult = Math.min(slowMult, 1 - (1 - pMin) * pp);
        }
        const combatDt = dt * slowMult;
        updateCombat(combatDt, padInput);
        effects.update(combatDt, false);
      }
    } else if (gameState === 'victory' || gameState === 'defeat') {
      endScreenTimer += dt;
      effects.update(dt, false);
    }

    updateHUD(dt);
    render();
  } catch (err) {
    console.error('[Loop Error]', err);
  }
  requestAnimationFrame(loop);
}

// ============================================================
// RECORDS / COLLECTION / KEY CONFIG / 節目ログ / スタッフロール / UI SE
// ============================================================
function formatKeyCodeLabel(code) {
  if (!code) return tr('未設定', 'Unbound');
  if (code === 'Space') return 'SPACE';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Arrow')) return code.replace('Arrow', '↑↓←→ '.includes(code) ? '' : 'ARROW ');
  return code.toUpperCase();
}

function formatPadButtonLabel(idx) {
  const map = {
    0: 'A / × (Btn 0)',
    1: 'B / ○ (Btn 1)',
    2: 'X / □ (Btn 2)',
    3: 'Y / △ (Btn 3)',
    4: 'LB / L1 (Btn 4)',
    5: 'RB / R1 (Btn 5)',
    6: 'LT / L2 (Btn 6)',
    7: 'RT / R2 (Btn 7)',
    8: 'BACK / SHARE',
    9: 'START / OPTIONS',
    10: 'L3 (Btn 10)',
    11: 'R3 (Btn 11)',
    12: 'D-PAD UP',
    13: 'D-PAD DOWN',
    14: 'D-PAD LEFT',
    15: 'D-PAD RIGHT',
  };
  if (idx === null || idx === undefined || idx < 0) return tr('未設定', 'Unbound');
  return map[idx] || `BUTTON ${idx}`;
}

function formatDurationClock(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}m ${String(rem).padStart(2, '0')}s`;
}

function openRecordsModal(initialMenu = 'records') {
  closeBaseModals();
  recordsActiveMenu = initialMenu === 'collection' ? 'collection' : 'records';
  isRecordsModalOpen = true;
  renderRecordsModal();
  ui.recordsModal?.classList.remove('hidden');
}

function renderRecordsModal() {
  if (!ui.recordsModalBody) return;
  const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const isCollectionView = recordsActiveMenu === 'collection';
  const finalLogUnlocked = Boolean(endgame.claimedMilestones && endgame.claimedMilestones.has('MS-16'));
  const allUberCleared = finalLogUnlocked && (endgame.isAllUberCleared ? endgame.isAllUberCleared() : false);

  ui.btnRcMenuRecords?.classList.toggle('active', !isCollectionView);
  ui.btnRcMenuCollection?.classList.toggle('active', isCollectionView);
  ui.collectionSubbar?.classList.toggle('hidden', !isCollectionView);
  if (ui.recordsModalKicker) {
    ui.recordsModalKicker.textContent = isCollectionView
      ? 'ARSENAL-2232 // COMPENDIUM'
      : 'ARSENAL-2232 // COMBAT TELEMETRY';
    ui.recordsModalKicker.style.color = isCollectionView ? '#fbbf24' : '#38d9ff';
  }
  if (ui.recordsModalTitle) {
    ui.recordsModalTitle.textContent = isCollectionView
      ? tr('COLLECTION // コレクション', 'COLLECTION')
      : tr('RECORDS // 戦績レコード', 'RECORDS');
  }
  if (ui.btnRecordsReplayCredits) {
    ui.btnRecordsReplayCredits.classList.toggle('hidden', isCollectionView || !allUberCleared);
  }

  if (isCollectionView) {
    renderCollectionContent(finalLogUnlocked);
    return;
  }

  const rec = endgame.combatRecords || {};
  const uberClearedIds = endgame.getClearedUberMissionIds ? endgame.getClearedUberMissionIds() : [];

  const totalUniq = Array.isArray(NS.UNIQUE_EQUIPMENT_LIST) ? NS.UNIQUE_EQUIPMENT_LIST.length : 0;
  const gotUniq = endgame.discoveredUniqueIds ? endgame.discoveredUniqueIds.size : 0;

  // 1. 総合KPIカード（最終ログ復号前はネタバレ項目を非表示）
  const kpiCards = [
    `<div class="records-kpi-card"><span class="records-kpi-label">${tr('総出撃 / クリア', 'Sorties / Clears')}</span><span class="records-kpi-val">${(rec.totalRuns || 0).toLocaleString()} / ${(rec.totalClears || 0).toLocaleString()}</span></div>`,
    `<div class="records-kpi-card"><span class="records-kpi-label">${tr('総撃破数', 'Total Kills')}</span><span class="records-kpi-val">${(rec.totalKills || 0).toLocaleString()}</span></div>`,
    `<div class="records-kpi-card"><span class="records-kpi-label">${tr('総パリィ / 最大連続', 'Total Parries / Max Chain')}</span><span class="records-kpi-val">${(rec.totalParries || 0).toLocaleString()} / ×${rec.bestParryChain || 0}</span></div>`,
    `<div class="records-kpi-card"><span class="records-kpi-label">${tr('最大瞬間DPS', 'Best Peak DPS')}</span><span class="records-kpi-val" style="color:#fde047;">${(rec.bestPeakDps || 0).toLocaleString()}</span></div>`,
  ];
  if (finalLogUnlocked) {
    kpiCards.push(
      `<div class="records-kpi-card"><span class="records-kpi-label">${tr('UBER試験官制覇', 'UBER Examiners Cleared')}</span><span class="records-kpi-val" style="color:${allUberCleared ? '#fde047' : '#e9d5ff'};">${uberClearedIds.length} / 7</span></div>`,
      `<div class="records-kpi-card"><span class="records-kpi-label">${tr('ENDLESS 最高WAVE', 'ENDLESS Best Wave')}</span><span class="records-kpi-val" style="color:#6ef7ff;">W${endgame.endlessBestWave || 0}</span></div>`,
      `<div class="records-kpi-card"><span class="records-kpi-label">${tr('ユニーク収集', 'Uniques Collected')}</span><span class="records-kpi-val" style="color:#fbbf24;">${gotUniq} / ${totalUniq}</span></div>`
    );
  }
  kpiCards.push(
    `<div class="records-kpi-card"><span class="records-kpi-label">${tr('総戦闘時間', 'Total Combat Time')}</span><span class="records-kpi-val">${formatDurationClock(rec.totalPlaySeconds || 0)}</span></div>`
  );
  const kpiHtml = `<div class="records-kpi-grid">${kpiCards.join('')}</div>`;

  // 2. ミッション・ボス別レコード表（最終ログ復号前は最高ランク・UBER討伐列を非表示）
  const missionRows = [];
  for (let m = 1; m <= 11; m++) {
    const mr = rec.missions?.[String(m)] || {};
    const mName = getLocalizedMissionName(m);
    const isBoss = NS.UBER_BOSS_MISSIONS && NS.UBER_BOSS_MISSIONS.has(m);
    const bestTxt = mr.bestTimeSec !== null && mr.bestTimeSec !== undefined ? `${Number(mr.bestTimeSec).toFixed(1)}s` : '—';
    const rankTxt = mr.highestRank > 0 ? `Rank ${NS.toRoman(mr.highestRank)}` : mr.clears > 0 ? 'NORMAL' : '—';
    const noDmgBadge = mr.noDamage
      ? `<span style="color:#34d399;font-weight:900;">${tr('✦ 達成', '✦ Clear')}</span>`
      : '<span style="color:#526a8a;">—</span>';
    let uberCell = `<span style="color:#455b78;">${tr('対象外', 'N/A')}</span>`;
    if (isBoss) {
      const uDone = uberClearedIds.includes(m);
      const uBest = mr.uberBestTimeSec !== null && mr.uberBestTimeSec !== undefined ? `${Number(mr.uberBestTimeSec).toFixed(1)}s` : '';
      const uNoDmg = mr.uberNoDamage ? ' ✦ND' : '';
      uberCell = uDone
        ? `<span style="color:#fde68a;font-weight:900;">${tr('★ 撃破 ({0}回{1}{2})', '★ Cleared ({0}x{1}{2})', [mr.uberClears || 1, uBest ? ` / ${uBest}` : '', uNoDmg])}</span>`
        : `<span style="color:#6d84a6;">${tr('未撃破', 'Undefeated')}</span>`;
    }
    missionRows.push(`
      <tr>
        <td style="font-weight:800;color:#e2f0ff;">${escHtml(mName)}</td>
        <td>${mr.clears || 0}</td>
        <td style="font-family:Consolas,monospace;color:#8cfaff;">${bestTxt}</td>
        ${finalLogUnlocked ? `<td>${rankTxt}</td>` : ''}
        <td>${noDmgBadge}</td>
        ${finalLogUnlocked ? `<td>${uberCell}</td>` : ''}
      </tr>
    `);
  }

  // 3. 全9スターゲイザー制覇マトリクス（最終ログ復号後のみ表示）
  let stargazerSectionHtml = '';
  if (finalLogUnlocked) {
    const allSgs = (skillManager.stargazers || skillManager.data?.stargazers || []);
    const sgCards = allSgs.map((sg) => {
      const sRec = rec.stargazerClears?.[sg.id] || { rank16: false, uberMissions: [] };
      const uCnt = Array.isArray(sRec.uberMissions) ? sRec.uberMissions.length : 0;
      const isAllU = uCnt >= 7;
      const cls = isAllU ? 'records-sg-card all-uber' : sRec.rank16 ? 'records-sg-card cleared' : 'records-sg-card';
      return `
        <div class="${cls}">
          <div style="font-size:12px;font-weight:900;color:${isAllU ? '#fde68a' : '#eaf4ff'};">★ ${escHtml(getLocalizedStargazerName(sg))}</div>
          <div style="font-size:10.5px;color:#9bb6d9;display:flex;justify-content:space-between;">
            <span>Rank XVI: <b style="color:${sRec.rank16 ? '#38d9ff' : '#64748b'};">${sRec.rank16 ? tr('済', 'Done') : tr('未', '—')}</b></span>
            <span>UBER: <b style="color:${isAllU ? '#fbbf24' : '#e9d5ff'};">${uCnt}/7</b></span>
          </div>
        </div>
      `;
    }).join('');
    stargazerSectionHtml = `
      <div>
        <div class="tm-section-title" style="margin-bottom:6px;">${tr('STARGAZER MASTERY // 全9スターゲイザー制覇表', 'STARGAZER MASTERY // ALL 9 STARGAZERS')}</div>
        <div class="records-sg-grid">${sgCards || `<div class="st-empty-note">${tr('スターゲイザーデータ読込中', 'Loading Stargazer data...')}</div>`}</div>
      </div>
    `;
  }

  ui.recordsModalBody.innerHTML = `
    ${kpiHtml}
    <div>
      <div class="tm-section-title" style="margin-bottom:6px;">${tr('MISSIONS &amp; EXAMINERS // ミッション別レコード', 'MISSIONS &amp; EXAMINERS // RECORDS')}</div>
      <div style="overflow-x:auto;border:1px solid #1e3354;border-radius:10px;background:rgba(8,15,28,0.85);">
        <table class="records-table">
          <thead>
            <tr>
              <th>${tr('ミッション', 'Mission')}</th><th>${tr('クリア数', 'Clears')}</th><th>${tr('最速タイム', 'Best Time')}</th>${finalLogUnlocked ? `<th>${tr('最高ランク', 'Best Rank')}</th>` : ''}<th>${tr('ノーダメ', 'No DMG')}</th>${finalLogUnlocked ? `<th>${tr('UBER討伐', 'UBER Clear')}</th>` : ''}
            </tr>
          </thead>
          <tbody>${missionRows.join('')}</tbody>
        </table>
      </div>
    </div>
    ${stargazerSectionHtml}
  `;
}

function renderCollectionContent(finalLogUnlocked = false) {
  if (!ui.recordsModalBody) return;
  const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // 最終ログ復号前はユニーク図鑑タブを隠し、試験官ファイルのみ表示
  if (ui.btnColTabUniques) {
    ui.btnColTabUniques.classList.toggle('hidden', !finalLogUnlocked);
  }
  if (!finalLogUnlocked && collectionActiveTab === 'uniques') {
    collectionActiveTab = 'bosses';
  }
  ui.btnColTabUniques?.classList.toggle('active', collectionActiveTab === 'uniques');
  ui.btnColTabBosses?.classList.toggle('active', collectionActiveTab === 'bosses');

  if (collectionActiveTab === 'uniques' && finalLogUnlocked) {
    const list = Array.isArray(NS.UNIQUE_EQUIPMENT_LIST) ? NS.UNIQUE_EQUIPMENT_LIST : [];
    const discovered = endgame.discoveredUniqueIds || new Set();
    let gotCount = 0;
    const cards = list.map((u) => {
      const hasIt = discovered.has(u.id);
      if (hasIt) gotCount++;
      const catLbl = getLocalizedUniqueField(u.id, 'categoryLabel', u.categoryLabel || 'UNIQUE');
      const uName = getLocalizedUniqueField(u.id, 'name', u.name);
      const uFlavor = getLocalizedUniqueField(u.id, 'flavor', u.flavor || '');
      const modLines = (u.uniqueModDefs || []).map((d) => {
        const minTxt =
          typeof NS.formatUniqueMod === 'function'
            ? NS.formatUniqueMod({ id: d.id, value: d.min }, u.id)
            : d.fmt(d.min);
        const txt =
          d.min === d.max
            ? minTxt
            : tr('{0} ({1}〜{2})', '{0} ({1}–{2})', [minTxt, d.min, d.max]);
        return `<div style="font-size:11px;color:#fde68a;">🔒 ${escHtml(txt)}</div>`;
      }).join('');
      if (hasIt) {
        return `
          <div class="collection-card owned">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-size:10px;font-weight:900;color:#fbbf24;">${escHtml(catLbl)}</span>
              <span style="font-size:10px;font-weight:900;color:#34d399;">${tr('✓ 登録済', '✓ Logged')}</span>
            </div>
            <div style="font-size:14.5px;font-weight:900;color:#fffbeb;">★ ${escHtml(uName)}</div>
            <div style="display:flex;flex-direction:column;gap:3px;">${modLines}</div>
            <div style="font-size:11px;color:#cbd5e1;line-height:1.5;margin-top:4px;border-top:1px solid rgba(251,191,36,0.2);padding-top:6px;">${escHtml(uFlavor)}</div>
          </div>
        `;
      }
      return `
        <div class="collection-card locked">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span style="font-size:10px;font-weight:800;color:#7ea1cc;">${escHtml(catLbl)}</span>
            <span style="font-size:10px;font-weight:800;color:#64748b;">${tr('未入手', 'Unacquired')}</span>
          </div>
          <div style="font-size:14px;font-weight:900;color:#94a3b8;">${tr('？？？', '???')}</div>
          <div style="font-size:11px;color:#7c96b8;line-height:1.5;">
            ${tr(
              '入手ヒント：UBERボス撃破（全7種いずれかのUBERキー戦闘、またはENDLESS Wave 40+）でランダム確定ドロップ。',
              'Acquisition Hint: Guaranteed random drop upon defeating any UBER Boss (via any of the 7 UBER Keys or ENDLESS Wave 40+).'
            )}
          </div>
        </div>
      `;
    });
    if (ui.collectionProgressText) {
      const pct = list.length > 0 ? Math.round((gotCount / list.length) * 100) : 0;
      ui.collectionProgressText.textContent = tr('ユニーク収集: {0} / {1} ({2}%)', 'Uniques Collected: {0} / {1} ({2}%)', [gotCount, list.length, pct]);
    }
    ui.recordsModalBody.innerHTML = `<div class="collection-grid">${cards.join('')}</div>`;
  } else {
    const bossIds = [2, 3, 5, 6, 8, 10, 11];
    const uberClearedIds = endgame.getClearedUberMissionIds ? endgame.getClearedUberMissionIds() : [];
    let normalClearedCount = 0;
    const cards = bossIds.map((mId) => {
      const bLine =
        typeof NS.getBossBattleLines === 'function'
          ? NS.getBossBattleLines(mId, false)
          : NS.BOSS_BATTLE_LINES && NS.BOSS_BATTLE_LINES[mId];
      const uLine =
        typeof NS.getBossBattleLines === 'function'
          ? NS.getBossBattleLines(mId, true)
          : NS.UBER_BOSS_BATTLE_LINES && NS.UBER_BOSS_BATTLE_LINES[mId];
      const mr = endgame.combatRecords?.missions?.[String(mId)] || {};
      const clearedNormal = progression.clearedMissions.has(mId) || (mr.clears || 0) > 0;
      const clearedUber = finalLogUnlocked && uberClearedIds.includes(mId);
      if (clearedNormal) normalClearedCount++;
      const name = (bLine && bLine.name) || getLocalizedMissionName(mId) || `M${mId} BOSS`;
      const accent = (bLine && bLine.accent) || '#38d9ff';
      const quote = clearedUber && uLine?.clearLines?.[0]
        ? uLine.clearLines[0]
        : clearedNormal && bLine?.enter?.[0]
          ? bLine.enter[0]
          : tr('未交戦のため戦術プロファイルは未登録。', 'Tactical profile unlogged — Examiner not yet engaged.');
      const statusBadge = clearedUber
        ? tr('★ UBER撃破済', '★ UBER Cleared')
        : clearedNormal
          ? finalLogUnlocked
            ? tr('✓ 通常撃破済', '✓ Normal Cleared')
            : tr('✓ 撃破済', '✓ Defeated')
          : tr('未撃破', 'Undefeated');
      return `
        <div class="collection-card ${clearedUber ? 'owned' : clearedNormal ? '' : 'locked'}" style="${clearedNormal && !clearedUber ? `border-color:${accent};` : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span style="font-size:10px;font-weight:900;color:${accent};">M${mId} // EXAMINER</span>
            <span style="font-size:10px;font-weight:900;color:${clearedUber ? '#fde047' : clearedNormal ? '#38d9ff' : '#64748b'};">${statusBadge}</span>
          </div>
          <div style="font-size:14.5px;font-weight:900;color:#f8fafc;">${clearedNormal ? escHtml(name) : tr('？？？', '???')}</div>
          <div style="font-size:11px;color:#9bb6d9;display:flex;gap:12px;">
            <span>${finalLogUnlocked ? tr('通常撃破', 'Normal Clears') : tr('撃破数', 'Defeats')}: <b>${mr.clears || (clearedNormal ? 1 : 0)}</b></span>
            ${finalLogUnlocked ? `<span>${tr('UBER撃破', 'UBER Clears')}: <b style="color:#fde68a;">${mr.uberClears || (clearedUber ? 1 : 0)}</b></span>` : ''}
          </div>
          <div style="font-size:11px;color:#cbd5e1;line-height:1.55;margin-top:3px;border-top:1px solid rgba(148,163,184,0.18);padding-top:6px;">
            ${escHtml(quote)}
          </div>
        </div>
      `;
    });
    if (ui.collectionProgressText) {
      ui.collectionProgressText.textContent = finalLogUnlocked
        ? tr('試験官撃破: 通常 {0}/7 ｜ UBER {1}/7', 'Examiners Defeated: Normal {0}/7 | UBER {1}/7', [normalClearedCount, uberClearedIds.length])
        : tr('試験官撃破: {0}/7', 'Examiners Defeated: {0}/7', [normalClearedCount]);
    }
    ui.recordsModalBody.innerHTML = `<div class="collection-grid">${cards.join('')}</div>`;
  }
}

// ---- キーコンフィグモーダル ----
const KEYBIND_KB_ITEMS = [
  { key: 'moveUp', label: '上移動', labelEn: 'Move Up' },
  { key: 'moveDown', label: '下移動', labelEn: 'Move Down' },
  { key: 'moveLeft', label: '左移動', labelEn: 'Move Left' },
  { key: 'moveRight', label: '右移動', labelEn: 'Move Right' },
  { key: 'dodge', label: '回避ブースト', labelEn: 'Dodge Boost' },
  { key: 'heal', label: 'ライフ回復', labelEn: 'Repair / Heal' },
  { key: 'subWeapon', label: 'サブ武器（メイン）', labelEn: 'Auto Gun (Primary)' },
  { key: 'subWeaponAlt', label: 'サブ武器（予備 / Backspaceで解除）', labelEn: 'Auto Gun (Alt / Backspace to Clear)' },
  { key: 'focus', label: 'ロックオン切替', labelEn: 'Toggle Lock-On' },
  { key: 'attackKey', label: '攻撃（キー補助 / Backspaceで解除）', labelEn: 'Attack (Key Alt / Backspace to Clear)' },
  { key: 'guardKey', label: '防御・パリィ（キー補助 / Backspaceで解除）', labelEn: 'Guard / Parry (Key Alt / Backspace to Clear)' },
];

const KEYBIND_PAD_ITEMS = [
  { key: 'dodge', label: '回避ブースト', labelEn: 'Dodge Boost' },
  { key: 'saber', label: '攻撃（メイン）', labelEn: 'Attack (Primary)' },
  { key: 'saberAlt', label: '攻撃（予備）', labelEn: 'Attack (Alt)' },
  { key: 'shield', label: '防御・パリィ（メイン）', labelEn: 'Guard / Parry (Primary)' },
  { key: 'shieldAlt', label: '防御・パリィ（予備）', labelEn: 'Guard / Parry (Alt)' },
  { key: 'heal', label: 'ライフ回復', labelEn: 'Repair / Heal' },
  { key: 'subWeapon', label: 'サブ武器', labelEn: 'Auto Gun' },
  { key: 'focus', label: 'ロックオン切替', labelEn: 'Toggle Lock-On' },
];

function openKeybindModal() {
  isKeybindModalOpen = true;
  keybindListeningAction = null;
  renderKeybindModal();
  ui.keybindModal?.classList.remove('hidden');
}

function closeKeybindModal() {
  isKeybindModalOpen = false;
  keybindListeningAction = null;
  ui.keybindModal?.classList.add('hidden');
}

function renderKeybindModal() {
  if (!ui.keybindList) return;
  ui.btnKbTabKeyboard?.classList.toggle('active', keybindActiveTab === 'keyboard');
  ui.btnKbTabGamepad?.classList.toggle('active', keybindActiveTab === 'gamepad');
  const items = keybindActiveTab === 'keyboard' ? KEYBIND_KB_ITEMS : KEYBIND_PAD_ITEMS;
  const mapObj = keybindActiveTab === 'keyboard' ? userSettings.keybinds : userSettings.padBinds;
  ui.keybindList.innerHTML = items.map((it) => {
    const isListening = keybindListeningAction === it.key;
    const valTxt = isListening
      ? keybindActiveTab === 'keyboard'
        ? tr('キーを押してください...', 'Press any key...')
        : tr('パッドボタンを押す...', 'Press pad button...')
      : keybindActiveTab === 'keyboard'
        ? formatKeyCodeLabel(mapObj[it.key])
        : formatPadButtonLabel(mapObj[it.key]);
    return `
      <div class="keybind-row">
        <span>${tr(it.label, it.labelEn)}</span>
        <button type="button" class="st-btn keybind-btn ${isListening ? 'listening' : ''}" data-kb-action="${it.key}">${valTxt}</button>
      </div>
    `;
  }).join('');
  if (ui.keybindHintText) {
    ui.keybindHintText.textContent = keybindListeningAction
      ? keybindActiveTab === 'gamepad'
        ? tr('割り当てたいボタンを押してください（Esc / Start / Back でキャンセル）', 'Press a button to assign (Esc / Start / Back to cancel)')
        : tr('割り当てたい入力を押してください（Esc でキャンセル）', 'Press the input you want to assign (Esc to cancel)')
      : tr('変更したいボタンをクリックしてください', 'Click a button to rebind');
  }
}

// ---- 節目ログ演出モーダル（キャンペーンクリア / 最終ログ後UBER導線） ----
let cinematicState = null;

function openCinematicLog(cinematicId) {
  const data =
    typeof NS.getCinematicLog === 'function'
      ? NS.getCinematicLog(cinematicId)
      : NS.CINEMATIC_LOGS && NS.CINEMATIC_LOGS[cinematicId];
  if (!data || !ui.cinematicLogModal) return;
  endgame.markCinematicSeen(cinematicId);
  isCinematicLogOpen = true;
  if (ui.cinematicLogKicker) {
    ui.cinematicLogKicker.textContent = data.kicker || 'ARSENAL-2232 // LOG';
    ui.cinematicLogKicker.style.color = data.accent || '#fbbf24';
  }
  if (ui.cinematicLogTitle) ui.cinematicLogTitle.textContent = data.title || '';
  if (ui.cinematicLogFooter) ui.cinematicLogFooter.textContent = data.footerNote || 'ARSENAL-2232';

  const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (ui.cinematicLogBody) {
    ui.cinematicLogBody.innerHTML = (data.lines || []).map((ln, idx) => {
      const cls = ln.isAlert ? 'cinematic-line alert' : ln.isHighlight ? 'cinematic-line highlight' : 'cinematic-line';
      return `<div class="${cls}" data-cin-idx="${idx}"><span class="cinematic-speaker">[${escHtml(ln.speaker || 'SYS')}]</span>${escHtml(ln.text || '')}</div>`;
    }).join('');
  }
  ui.cinematicLogModal.classList.remove('hidden');
  effects.unlockAudio();
  effects.playUiUnlock();

  if (cinematicState && cinematicState.timer) clearInterval(cinematicState.timer);
  const total = (data.lines || []).length;
  cinematicState = { shown: 0, total, timer: null };
  const revealNext = () => {
    if (!cinematicState) return;
    const el = ui.cinematicLogBody?.querySelector(`[data-cin-idx="${cinematicState.shown}"]`);
    if (el) {
      el.classList.add('visible');
      if (ui.cinematicLogBody) ui.cinematicLogBody.scrollTop = ui.cinematicLogBody.scrollHeight;
    }
    cinematicState.shown += 1;
    if (cinematicState.shown >= cinematicState.total) {
      if (cinematicState.timer) {
        clearInterval(cinematicState.timer);
        cinematicState.timer = null;
      }
    }
  };
  revealNext();
  cinematicState.timer = setInterval(revealNext, 950);
}

function revealAllCinematicLines() {
  if (!cinematicState) return;
  if (cinematicState.timer) {
    clearInterval(cinematicState.timer);
    cinematicState.timer = null;
  }
  ui.cinematicLogBody?.querySelectorAll('.cinematic-line').forEach((el) => el.classList.add('visible'));
  cinematicState.shown = cinematicState.total;
}

function advanceOrCloseCinematicLog() {
  if (cinematicState && cinematicState.shown < cinematicState.total) {
    revealAllCinematicLines();
    effects.playUiClick();
  } else {
    closeCinematicLog();
  }
}

function closeCinematicLog() {
  if (cinematicState && cinematicState.timer) clearInterval(cinematicState.timer);
  cinematicState = null;
  isCinematicLogOpen = false;
  ui.cinematicLogModal?.classList.add('hidden');
  effects.playUiCancel();
}

// ---- 全UBER制覇スタッフロール（人名欄空白） ----
let creditsRafId = null;
let creditsOffsetY = 0;
let creditsSpeedMult = 1;
let creditsLastTs = 0;

function openCreditsModal(markSeen = false) {
  const data = typeof NS.getStaffCredits === 'function' ? NS.getStaffCredits() : NS.STAFF_CREDITS;
  if (!data || !ui.creditsModal || !ui.creditsTrack) return;
  if (markSeen) endgame.markCinematicSeen('all_uber_credits');
  closeBaseModals();
  isCreditsOpen = true;
  creditsOffsetY = 0;
  creditsSpeedMult = 1;
  creditsLastTs = 0;
  if (ui.btnCreditsSpeed) ui.btnCreditsSpeed.textContent = tr('速度: 1x', 'Speed: 1x');

  const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const prologueHtml = `<div class="credits-prologue">${(data.prologueLines || []).map((l) => `<div>${escHtml(l)}</div>`).join('')}</div>`;
  const headerHtml = `
    <div style="margin:24px 0 36px;">
      <div style="font-size:11px;letter-spacing:0.3em;color:#6ef7ff;font-weight:900;">ARSENAL-2232 // COMPLETE</div>
      <div style="font-size:38px;font-weight:900;letter-spacing:0.2em;color:#f8fafc;margin-top:8px;">${escHtml(data.title)}</div>
      <div style="font-size:12px;letter-spacing:0.22em;color:#94a3b8;margin-top:6px;">${escHtml(data.subtitle)}</div>
    </div>
  `;
  const rolesHtml = (data.sections || []).map((sec) => {
    const slots = (sec.names && sec.names.length > 0 ? sec.names : ['']).map((nm) => `<div class="credits-name-slot">${escHtml(nm)}</div>`).join('');
    return `<div class="credits-role-block"><div class="credits-role">${escHtml(sec.role)}</div>${slots}</div>`;
  }).join('');
  const epilogueHtml = `
    <div style="margin-top:48px;font-size:14px;font-weight:900;letter-spacing:0.22em;color:#fde68a;">
      ${escHtml(data.epilogue || 'THANK YOU FOR PLAYING')}
    </div>
  `;

  ui.creditsTrack.innerHTML = prologueHtml + headerHtml + rolesHtml + epilogueHtml;
  ui.creditsTrack.style.transform = 'translateY(0px)';
  ui.creditsModal.classList.remove('hidden');
  effects.unlockAudio();
  effects.playUiUnlock();

  const stepCredits = (ts) => {
    if (!isCreditsOpen) return;
    if (!creditsLastTs) creditsLastTs = ts;
    const dt = Math.min(0.05, (ts - creditsLastTs) * 0.001);
    creditsLastTs = ts;
    creditsOffsetY += 42 * creditsSpeedMult * dt;
    const maxScroll = Math.max(600, (ui.creditsTrack?.scrollHeight || 1600) - window.innerHeight * 0.65);
    if (creditsOffsetY >= maxScroll) {
      creditsOffsetY = maxScroll;
      ui.creditsTrack.style.transform = `translateY(-${creditsOffsetY.toFixed(1)}px)`;
      return;
    }
    ui.creditsTrack.style.transform = `translateY(-${creditsOffsetY.toFixed(1)}px)`;
    creditsRafId = requestAnimationFrame(stepCredits);
  };
  if (creditsRafId) cancelAnimationFrame(creditsRafId);
  creditsRafId = requestAnimationFrame(stepCredits);
}

function toggleCreditsSpeed() {
  creditsSpeedMult = creditsSpeedMult === 1 ? 2.5 : creditsSpeedMult === 2.5 ? 5 : 1;
  if (ui.btnCreditsSpeed) ui.btnCreditsSpeed.textContent = tr('速度: {0}x', 'Speed: {0}x', [creditsSpeedMult]);
  effects.playUiClick();
}

function closeCreditsModal() {
  if (creditsRafId) {
    cancelAnimationFrame(creditsRafId);
    creditsRafId = null;
  }
  isCreditsOpen = false;
  ui.creditsModal?.classList.add('hidden');
  effects.playUiCancel();
}

// ---- 新規モーダルイベント配線 ----
ui.btnOpenRecords?.addEventListener('click', () => {
  effects.unlockAudio();
  openRecordsModal('records');
});
ui.btnRecordsClose?.addEventListener('click', () => {
  closeBaseModals();
});
ui.recordsModal?.addEventListener('click', (e) => {
  if (e.target === ui.recordsModal) {
    closeBaseModals();
    effects.playUiCancel();
  }
});
ui.btnRecordsReplayCredits?.addEventListener('click', () => {
  openCreditsModal(false);
});
ui.btnRcMenuRecords?.addEventListener('click', () => {
  recordsActiveMenu = 'records';
  renderRecordsModal();
});
ui.btnRcMenuCollection?.addEventListener('click', () => {
  recordsActiveMenu = 'collection';
  renderRecordsModal();
});
ui.btnColTabUniques?.addEventListener('click', () => {
  collectionActiveTab = 'uniques';
  renderRecordsModal();
});
ui.btnColTabBosses?.addEventListener('click', () => {
  collectionActiveTab = 'bosses';
  renderRecordsModal();
});

ui.btnKeybindClose?.addEventListener('click', () => {
  closeKeybindModal();
});
ui.keybindModal?.addEventListener('click', (e) => {
  if (e.target === ui.keybindModal) {
    closeKeybindModal();
    effects.playUiCancel();
  }
});
ui.btnKbTabKeyboard?.addEventListener('click', () => {
  keybindActiveTab = 'keyboard';
  keybindListeningAction = null;
  renderKeybindModal();
});
ui.btnKbTabGamepad?.addEventListener('click', () => {
  keybindActiveTab = 'gamepad';
  keybindListeningAction = null;
  renderKeybindModal();
});
ui.keybindList?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-kb-action]');
  if (!btn) return;
  const act = btn.getAttribute('data-kb-action');
  keybindListeningAction = keybindListeningAction === act ? null : act;
  effects.unlockAudio();
  renderKeybindModal();
});
ui.btnKeybindReset?.addEventListener('click', () => {
  userSettings.keybinds = { ...DEFAULT_KEYBINDS };
  userSettings.padBinds = { ...DEFAULT_PADBINDS };
  keybindListeningAction = null;
  saveUserSettings();
  effects.playUiEquip();
  renderKeybindModal();
});

ui.btnCinematicSkip?.addEventListener('click', () => advanceOrCloseCinematicLog());
ui.btnCinematicContinue?.addEventListener('click', () => advanceOrCloseCinematicLog());
ui.btnCreditsSpeed?.addEventListener('click', () => toggleCreditsSpeed());
ui.btnCreditsClose?.addEventListener('click', () => closeCreditsModal());

// ---- UI操作SEのグローバル自動配線（ボタン・タブ・装備・パッチ・MOD回転） ----
const SELF_MANAGED_UI_SE_IDS = new Set([
  'btn-patch-apply',
  'btn-mod-rotate',
  'btn-exec-irregularize',
  'btn-garage-strip-mods',
  'btn-mod-clear-all',
  'btn-mod-strip-unequipped',
  'btn-open-skill-tree',
  'btn-open-shop',
  'btn-open-garage',
  'btn-st-reset',
  'btn-sg-confirm',
  'btn-keybind-reset',
  'btn-records-replay-credits',
  'btn-cinematic-skip',
  'btn-cinematic-continue',
  'btn-credits-speed',
  'btn-credits-close',
  'btn-title-start',
  'btn-title-new',
  'btn-pause-toggle-se',
]);
document.addEventListener('click', (e) => {
  if (e.target && e.target.closest && e.target.closest('[data-toggle-uber-key]')) {
    return;
  }
  const btn = e.target && e.target.closest ? e.target.closest('button, a.facility-btn, a.st-btn, a.title-menu-btn') : null;
  if (!btn || btn.disabled) return;
  effects.unlockAudio();
  const id = (btn.id || '').toLowerCase();
  const cls = String(btn.className || '').toLowerCase();
  if (
    SELF_MANAGED_UI_SE_IDS.has(id) ||
    btn.classList.contains('locked') ||
    btn.hasAttribute('data-equip-uid') ||
    btn.hasAttribute('data-enhance-uid') ||
    btn.hasAttribute('data-insert-key') ||
    btn.hasAttribute('data-save-loadout') ||
    btn.hasAttribute('data-load-loadout') ||
    btn.hasAttribute('data-rename-commit') ||
    btn.hasAttribute('data-archive-cat') ||
    btn.hasAttribute('data-transfer-mod-from')
  ) {
    // 成否や専用処理側で適切な se_ui_* を直接鳴らすため重複抑止
    return;
  } else if (id.includes('rotate') || cls.includes('rotate')) {
    effects.playUiModRotate();
  } else if (id.includes('patch') && !id.includes('open') && !id.includes('close') && !id.includes('tutorial')) {
    effects.playUiPatch();
  } else if (id.includes('equip') || id.includes('loadout') || cls.includes('equip-btn')) {
    effects.playUiEquip();
  } else if (cls.includes('tab') || id.includes('tab') || id.includes('rc-menu') || btn.hasAttribute('data-garage-left-tab')) {
    effects.playUiTab();
  } else if (id.includes('close') || id.includes('cancel') || id.includes('back') || id.includes('eject')) {
    effects.playUiCancel();
  } else {
    effects.playUiClick();
  }
}, true);

// テスト・外部参照用に公開して基地画面から開始
NS.GAME_CONFIG = GAME_CONFIG;
NS.sectorIntersectsCircle = sectorIntersectsCircle;
NS._debug = {
  getState: () => ({
    gameState,
    currentMission,
    baseSelection,
    stagePhase,
    focusMode,
    lockedTarget,
    mobs,
    bullets,
    player,
    boss,
    destructibleTarget,
    resultSelection,
    skillManager,
    activeSkillStats,
  }),
  startMission,
  startMission1,
  goToBase,
  triggerBossSequence,
  finishGame,
  skillManager,
  skillTreeUI,
  modManager,
  endgame,
  endgameUI,
  startTrainingMode,
  spawnOverdriveBeacon,
  spawnAnomalyElite,
  openCinematicLog,
  openCreditsModal,
  openRecordsModal,
  openCollectionModal: () => openRecordsModal('collection'),
  openKeybindModal,
};
skillManager.load('./src/data/skillTree.json');

// ---- i18n 初期化 ＆ ライブ言語切替フック ----
if (NS.i18n) {
  // 静的DOM変換前に各ミッションカードの日本語オリジナルタグを退避（EN→JA復帰時に完全再現）
  for (let i = 1; i <= TOTAL_MISSIONS; i++) {
    const btn = ui[`btnMission${i}`];
    const tagEl = btn?.querySelector('.mission-tag');
    if (tagEl && !tagEl.dataset.baseTagJa) {
      tagEl.dataset.baseTagJa = tagEl.textContent;
    }
  }
  NS.i18n.bindLanguageSwitchers(document);
  NS.i18n.applyDom(document);
  NS.i18n.onChange(() => {
    updateTitleMenuHighlight();
    refreshBaseProgressionUI();
    refreshBaseAmbientTicker(false);
    if (isPauseMenuOpen) renderPauseMenuState();
    if (isKeybindModalOpen) renderKeybindModal();
    if (isRecordsModalOpen) renderRecordsModal();
    if (isModModalOpen) renderModModal();
    if (isCreditsOpen && ui.btnCreditsSpeed) {
      ui.btnCreditsSpeed.textContent = tr('速度: {0}x', 'Speed: {0}x', [creditsSpeedMult]);
    }
    if (gameState === 'playing') {
      if (isTrainingMode) {
        if (ui.bossHudTitle) {
          ui.bossHudTitle.textContent = tr('TRAINING MODE // カカシDPS計測', 'TRAINING MODE // DUMMY DPS TEST');
        }
        if (ui.btnDummyToggleAttack && boss instanceof TrainingDummy) {
          ui.btnDummyToggleAttack.textContent = tr('カカシ攻撃: {0}', 'Dummy Atk: {0}', [boss.attackEnabled ? 'ON' : 'OFF']);
        }
      } else {
        updateWaveHudTitle();
      }
      updateHUD(0);
    } else if (gameState === 'victory' || gameState === 'defeat') {
      renderMissionResultScreen(gameState);
    }
    if (skillTreeUI && (skillTreeUI.isOpen || skillTreeUI.isTestModalOpen)) {
      skillTreeUI.refreshUI();
    }
    if (endgameUI) {
      if (isGarageOpen) endgameUI.renderGarageModal();
      if (isShopOpen) endgameUI.renderShopModal();
      if (endgameUI.isKeyModalOpen) endgameUI.renderKeyModal();
      if (endgameUI.isMilestoneModalOpen) endgameUI.renderMilestoneModal();
      if (endgameUI.isPatchModalOpen) endgameUI.renderPatchModal();
      if (endgameUI.isAllEquipModalOpen) endgameUI.renderAllEquipModal();
      if (endgameUI.isFilterModalOpen) endgameUI.renderItemFilterModal();
      if (endgameUI.isArchiveModalOpen) endgameUI.renderArchiveModal();
    }
    scheduleRefreshOnboardingGuideBubble();
  });
}

goToTitle();
requestAnimationFrame(loop);
})(window.DanmakuProto = window.DanmakuProto || {});
