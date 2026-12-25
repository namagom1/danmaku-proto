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
  MOD_BOARD_COLS,
  getShapeBounds,
  rotateShape90,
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

  subweaponHud: document.getElementById('subweapon-hud'),
  masterChargeHud: document.getElementById('master-charge-hud'),
  championChargeHud: document.getElementById('champion-charge-hud'),
  ironChargeHud: document.getElementById('iron-charge-hud'),
  incineratorHud: document.getElementById('incinerator-hud'),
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
};

// ============================================================
// ゲーム状態
// ============================================================
const effects = new EffectManager();
const skillManager = new NS.SkillTreeManager();
const progression = new ProgressionManager(skillManager);
const modManager = new ModManager();
const endgame = new EndgameManager();

// 所持済み通常武器があれば装備インベントリにも同期
for (const eqId of progression.ownedEquipment) {
  if (endgame.isWeaponBaseId(eqId)) endgame.ensureBaseWeaponOwned(eqId);
}

let activeMissionKey = null;
let isTrainingMode = false;
let pendingKeyTutorialOnBase = false;
let modSellMode = false;
let modSelectedSellUids = new Set();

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
  const w1Item = endgame.getEquippedItem('weapon1');
  const w2Item = endgame.getEquippedItem('weapon2');

  if (isDualGun) {
    const gun1 = w1Item && w1Item.slot === 'weapon2' ? endgame.getEffectiveWeaponSpec(w1Item) : null;
    const gun2 = w2Item && w2Item.slot === 'weapon2' ? endgame.getEffectiveWeaponSpec(w2Item) : null;
    if (gun1 && gun2) return { mainSpec: SABER_SPEC, subSpec1: gun1, subSpec2: gun2 };
    return { mainSpec: SABER_SPEC, subSpec1: gun1 || gun2 || null, subSpec2: null };
  }

  const mainSpec =
    w1Item && w1Item.slot === 'weapon1'
      ? endgame.getEffectiveWeaponSpec(w1Item)
      : endgame.getEffectiveWeaponSpec('saber');
  const subSpec1 =
    w2Item && w2Item.slot === 'weapon2' ? endgame.getEffectiveWeaponSpec(w2Item) : null;
  return { mainSpec, subSpec1, subSpec2: null };
}

function getMainModStats() {
  const { mainSpec } = getActiveWeaponSpecs();
  return modManager.computeWeaponModStats(mainSpec ? mainSpec.id : 'saber');
}

function getSubModStats() {
  const { subSpec1 } = getActiveWeaponSpecs();
  return subSpec1 ? modManager.computeWeaponModStats(subSpec1.id) : NS.createEmptyModStats();
}

function getSubModStats2() {
  const { subSpec2 } = getActiveWeaponSpecs();
  return subSpec2 ? modManager.computeWeaponModStats(subSpec2.id) : NS.createEmptyModStats();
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
  milestones: [],
  facilities: [],
  unlockedMission: null,
};

const player = new Player(GAME_CONFIG.playerStartX, GAME_CONFIG.playerStartY);
NS.getPlayerMasterCharges = () => player.masterCharges;
NS.onEnemyBroken = () => player.triggerBreakEnergyRegen(effects);

let boss = new Enemy(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
let mobs = [];
let bullets = [];
let playerProjectiles = [];
let hazards = [];
let delayedPulses = [];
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
const CAPTURE_DURATION = 12.0;
const CAPTURE_RADIUS = 108;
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

const TOTAL_MISSIONS = 11;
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
function isBossMission(id) {
  return !isAnnihilationMission(id) && !isDestructionMission(id) && !isSurvivalMission(id) && !isCaptureMission(id);
}

function createBossForMission(missionId) {
  const bx = GAME_CONFIG.enemyStartX;
  const by = GAME_CONFIG.enemyStartY;
  switch (missionId) {
    case 2:
      return new Enemy(bx, by);
    case 3:
      return new MissileMan(bx, by);
    case 5:
      return new HeaterBoss(bx, by);
    case 6:
      return new SteelBoss(bx, by);
    case 8:
      return new TwinBossController(bx, by);
    case 10:
      return new CompressorBoss(bx, by);
    case 11:
      return new ShootingStarBoss(bx, by);
    default:
      return new Enemy(bx, by);
  }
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
  if (entity === boss) return true;
  if (Array.isArray(boss.units) && boss.units.includes(entity)) return true;
  return false;
}

const skillTreeUI = new NS.SkillTreeUI(skillManager, {
  getGameState: () => gameState,
  getLevelHpBonus: () => progression.getLevelHpBonus(),
  getEffectiveStats: () => computeCombinedStats(gameState === 'playing' ? activeMissionKey : null),
  isSkillTreeUnlocked: () => progression.isSkillTreeUnlocked(),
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
    goToBase();
    refreshBaseProgressionUI();
    skillTreeUI.refreshUI();
  },
  onPlayChime: (positive) => {
    effects.unlockAudio();
    effects.playFocusToggle(positive);
  },
});

let endgameUI = null;

function syncStatsAndUI() {
  activeSkillStats = computeCombinedStats(gameState === 'playing' ? activeMissionKey : null);
  if (gameState === 'playing') {
    const hpRatio = player.maxHp > 0 ? player.hp / player.maxHp : 1;
    const enRatio = player.maxEnergy > 0 ? player.energy / player.maxEnergy : 1;
    player._applySkillStats(activeSkillStats, progression.getLevelHpBonus());
    player.hp = Math.min(player.maxHp, Math.max(1, Math.round(player.maxHp * hpRatio)));
    if (!player.bloodMagic) {
      player.energy = Math.min(player.maxEnergy, player.maxEnergy * enRatio);
    }
  }
  refreshBaseProgressionUI();
  if (skillTreeUI.isOpen || skillTreeUI.isTestModalOpen) skillTreeUI.refreshUI();
}

skillManager.onChange(() => syncStatsAndUI());
endgame.onChange(() => syncStatsAndUI());
progression.onChange(() => {
  refreshBaseProgressionUI();
});
modManager.onChange(() => {
  if (gameState === 'playing') {
    player.setWeaponModStats(getMainModStats(), getSubModStats(), getSubModStats2());
  }
  refreshBaseProgressionUI();
  if (isModModalOpen) renderModModal();
  if (isGarageOpen) renderGarageModal();
});
skillManager.load('./src/data/skillTree.json');

let gameState = 'base'; // 'base' | 'playing' | 'victory' | 'defeat'
let currentMission = 1; // 1 | 2 | 3 | 4
let baseSelection = 1; // 1..4 missions
let stagePhase = 'mobs'; // 'mobs' | 'boss_warning' | 'boss_entering' | 'boss_fight'
let stageProgress = 0; // 0 ~ 100
let mobSpawnTimer = 0;
let bossWarningTimer = 0;

// フォーカスモード（ターゲット固定ロックオン）
let focusMode = false;
let lockedTarget = null;
let focusPulseTime = 0;

// リザルト選択（0: リトライ / 1: 基地に帰還）
let resultSelection = 0;

let hitstopTimer = 0;
let endScreenTimer = 0;
let elapsedTime = 0;
let enemyHpLagRatio = 1;
let playerHpLagRatio = 1;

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

// ゲームパッド入力状態（エッジ検出用）
const padState = {
  connected: false,
  prevDodge: false,
  prevSaber: false,
  prevShield: false,
  prevHeal: false,
  prevFocus: false,
  prevConfirm: false,
  prevSubWeapon: false,
  prevNavX: 0,
  prevNavY: 0,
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
  if (isBossEntity(target)) {
    return (stagePhase === 'boss_entering' || stagePhase === 'boss_fight') && target.hp > 0 && target.alive !== false;
  }
  if (target === destructibleTarget) {
    return currentMission === 4 && target.alive === true;
  }
  return stagePhase === 'mobs' && target.alive === true;
}

function getTargetableEnemies() {
  if (stagePhase === 'mobs') {
    const list = mobs.filter((m) => m.alive);
    if (currentMission === 4 && destructibleTarget && destructibleTarget.alive) {
      list.push(destructibleTarget);
    }
    return list;
  }
  if (stagePhase === 'boss_entering' || stagePhase === 'boss_fight') {
    return getBossUnits();
  }
  return [];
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

function spawnMob(forceKind = null) {
  // M1（殲滅）は同時出現上限なし！他ミッションは基本同時上限(4体)＋難易度補正
  const extra = activeDiffScaling ? activeDiffScaling.extraConcurrentMobs : 0;
  const limit = isAnnihilationMission(currentMission)
    ? Infinity
    : GAME_CONFIG.maxConcurrentMobs + extra;
  if (mobs.filter((m) => m.alive).length >= limit) return;

  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const start = randomOffscreenPoint();
  let kind = forceKind;
  if (!kind) {
    // すべてのミッションで雑魚A（射撃）・雑魚B（セイバー）・雑魚C（ミサイル）を全種出現させる
    const r = Math.random();
    if (isDestructionMission(currentMission)) {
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
  let zy = 150 + Math.random() * (h - 300);
  for (let tries = 0; tries < 14; tries++) {
    const farFromPlayer = Math.hypot(zx - player.x, zy - player.y) > 220;
    const farFromPrev = !lastCapturePos || Math.hypot(zx - lastCapturePos.x, zy - lastCapturePos.y) > 280;
    if (farFromPlayer && farFromPrev) break;
    zx = 200 + Math.random() * (w - 400);
    zy = 150 + Math.random() * (h - 300);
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
  const xpMult = activeDiffScaling?.xpGainMult || 1;
  const tierScale = secMark / 5; // 1..5 (終盤ほど大きく増加)
  const moneyGain = Math.max(10, Math.round((30 + tierScale * 18) * rMult * goldMult));
  const xpGain = Math.max(10, Math.round((28 + tierScale * 16) * rMult * xpMult));

  progression.addMoney(moneyGain);
  stats.moneyGained += moneyGain;
  runLoot.moneyGained += moneyGain;
  runLoot.xpGained += xpGain;
  const xpRes = progression.addXp(xpGain);
  if (xpRes.levelsGained > 0) {
    stats.levelsGained += xpRes.levelsGained;
    player._applySkillStats(activeSkillStats, progression.getLevelHpBonus());
    player.hp = Math.min(player.maxHp, player.hp + xpRes.hpGained);
  }
  effects.spawnFloatingText(
    player.x,
    player.y - 44,
    `SURVIVE ${secMark}s! +$${moneyGain} / +${xpGain}EXP`,
    '#ffe066',
    1.05,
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
  const bulletDamage = Math.round(13 * dmgMult);
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const edgePad = 20;

  // 時間経過と難易度に応じてわずかに間隔短縮（弾サイズ小・弾速控えめで回避しやすく調整）
  survivalBulletTimer = Math.max(0.42, (0.78 - progressRatio * 0.22) * Math.max(0.65, diffScale));
  survivalWaveStep += 1;

  const speed = 205 + progressRatio * 55;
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
        radius: 6,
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
        `ZONE #${zonesCaptured} CAPTURED! (${zonesCaptured}/${CAPTURE_GOAL})`,
        '#ffe066',
        1.3,
        1.1
      );
      effects.playHeal(zx, zy, 0);
      grantDefeatRewards('capture_zone', zx, zy);
      captureZone = null;

      if (ui.waveHudTitle) {
        const diffTag = activeMissionKey ? `[Rank ${NS.toRoman(activeMissionKey.rank)}]` : '[NORMAL]';
        ui.waveHudTitle.textContent = `MISSION 9 ${diffTag} // CAPTURE (占領 ${zonesCaptured}/${CAPTURE_GOAL})`;
      }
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

  // ラベル＆進捗%
  ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = z.playerInside ? '#ffe066' : '#8cfaff';
  ctx.fillText(
    z.playerInside ? `CAPTURING  ${Math.floor(z.progress)}%` : `ZONE #${z.index}  (${Math.floor(z.progress)}%)`,
    0,
    -z.radius - 20
  );
  if (!z.playerInside) {
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.fillText('円内に留まって占領', 0, 0);
  }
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
  const msBonus = endgame.getMilestoneBonuses();
  const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
  const goldMult = (activeDiffScaling?.goldGainMult || 1) * (1 + (msBonus.goldGainPct || 0) / 100);
  const xpMult = activeDiffScaling?.xpGainMult || 1;
  const modDropMult = (activeDiffScaling?.modDropMult || 1) * (1 + (msBonus.modDropPct || 0) / 100);
  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;

  const moneyGain = Math.max(1, Math.round(reward.money * rMult * goldMult));
  const xpGain = Math.max(1, Math.round(reward.xp * rMult * xpMult));

  progression.addMoney(moneyGain);
  stats.moneyGained += moneyGain;
  runLoot.moneyGained += moneyGain;
  runLoot.xpGained += xpGain;
  effects.spawnFloatingText(x + 14, y - 16, `+$${moneyGain}`, '#ffe066', 0.9, 0.65);

  // 1. MODドロップ抽選
  const droppedMods = modManager.rollModDrop(rewardType, activeRank, modDropMult);
  droppedMods.forEach((mod, idx) => {
    const def = MOD_CATALOG[mod.typeId];
    if (def) {
      stats.modsDropped += 1;
      runLoot.mods.push(mod);
      effects.spawnRing(x, y, 10, 78, def.color || '#c084fc', 5, 0.42);
      effects.spawnFloatingText(
        x,
        y - 36 - idx * 20,
        `★ MOD DROP! [${def.name} ${mod.cellCount}マス]`,
        def.color || '#e879f9',
        1.25,
        1.3
      );
      pushEventBanner(`★ MOD 獲得！ [${def.name} / ${mod.cellCount}マス]`, '基地の GARAGE から武器へ装着可能', '#e879f9');
      effects.playFocusToggle(true);
    }
  });

  // 2. キー挿入ミッション中：補正付き装備ドロップ ＆ 別ミッション／上位ランクのミッションキードロップ
  if (activeRank >= 1) {
    const droppedEquips = endgame.rollEquipmentDrop(rewardType, activeRank, activeDiffScaling);
    droppedEquips.forEach((eq, idx) => {
      runLoot.equips.push(eq);
      const disp = endgame.getEquipmentDisplayName(eq);
      const isUltra = (eq.affixes?.length || 0) >= 6;
      const col = isUltra ? '#fbbf24' : '#38d9ff';
      effects.spawnRing(x, y, 12, 90, col, 5, 0.45);
      effects.spawnFloatingText(x, y - 58 - idx * 20, `★ 装備獲得! ${disp}`, col, 1.28, 1.35);
      pushEventBanner(
        `${isUltra ? '★★ 激レア6補正!! ' : '★ 装備ドロップ! '}${disp}`,
        `ガレージの装備スロットから装備可能（Rank ${NS.toRoman(activeRank)}）`,
        col
      );
      effects.playFocusToggle(true);
    });

    const droppedKeys = endgame.rollKeyDrop(rewardType, currentMission, activeRank);
    droppedKeys.forEach((k, idx) => {
      runLoot.keys.push(k);
      const disp = endgame.getKeyDisplayName(k);
      effects.spawnRing(x, y, 14, 96, '#c084fc', 5, 0.45);
      effects.spawnFloatingText(x, y - 78 - idx * 20, `🔑 KEY DROP! ${disp}`, '#e9d5ff', 1.3, 1.4);
      pushEventBanner(`🔑 ミッションキー獲得！ [${disp}]`, '基地のキー挿入スロットから使用可能（消費なし）', '#c084fc');
      effects.playFocusToggle(true);
    });
  }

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
      `★ LEVEL UP! LV.${xpRes.newLevel} (+${xpRes.spGained} SP)`,
      '#ffe066',
      1.38,
      1.4
    );
    pushEventBanner(
      `★ LEVEL UP!  LV.${xpRes.newLevel}`,
      `最大ライフ +${xpRes.hpGained}  ／  スキルポイント +${xpRes.spGained} SP 獲得！`,
      '#ffe066'
    );
  }
}

function renderDifficultySelector() {
  if (endgameUI) endgameUI.refreshBaseEndgameUI();
}

const MISSION_ONBOARDING_META = {
  1: {
    unlockLabel: '初回解放: SKILL TREE',
    startTitle: 'M1 // 基本操作を体感しよう',
    startSub: '左クリック:セイバー斬撃 ／ ライフルは最寄り敵へ自動射撃 ／ Space:回避 ／ R:リペア',
    color: '#d8b4fe',
  },
  2: {
    unlockLabel: '初回解放: GARAGE & MOD',
    startTitle: 'M2 // パリィ＆体幹ブレイク',
    startSub: '敵の攻撃直前に右クリックで弾き！体幹を削りブレイク中に大ダメージ（ボス撃破でMOD確定）',
    color: '#5cf2ff',
  },
  3: {
    unlockLabel: '初回解放: SHOP（新武器種）',
    startTitle: 'M3 // ミサイル連鎖誘爆パリィ',
    startSub: '飛来するミサイルを右クリックで弾くと周囲も連鎖爆発！クリアでSHOP解放',
    color: '#ffb347',
  },
  4: {
    unlockLabel: 'MOD実践・破壊毎にMOD確定',
    startTitle: 'M4 // 武器種＆MODビルド実践',
    startSub: 'SHOPの新武器やGARAGEのMODを試そう！ターゲット破壊ごとにMODが1個以上確定ドロップ',
    color: '#ffe066',
  },
  5: {
    unlockLabel: '実戦：熱ビーム攻略',
    startTitle: 'M5 // ヒーター攻略',
    startSub: '追尾する極太熱ビームは回避無敵(Space)や背後回り込みで対処しよう！',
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
  if (ui.baseModDot) {
    const unseenMods = modManager.unseenCount || 0;
    const unseenEq = endgame.getUnseenEquipmentCount();
    const totalNew = unseenMods + unseenEq;
    const hasNew = garageUnlocked && totalNew > 0;
    ui.baseModDot.classList.toggle('hidden', !hasNew);
    if (ui.baseModDotText && hasNew) {
      ui.baseModDotText.textContent = unseenEq > 0 && unseenMods > 0 ? `NEW +${totalNew}` : unseenEq > 0 ? `装備 +${unseenEq}` : `MOD +${unseenMods}`;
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
  const showShopNotify = hasShopUnlockNotice || canBuyNewWeapon;
  if (ui.baseShopDot) {
    ui.baseShopDot.classList.toggle('hidden', !showShopNotify);
    if (ui.baseShopDotText && showShopNotify) {
      ui.baseShopDotText.textContent = hasShopUnlockNotice ? '★ 新解放' : 'NEW';
    }
    if (ui.btnOpenShop) {
      ui.btnOpenShop.classList.toggle('has-notify', showShopNotify);
    }
  }

  // 2. ミッションカード：未アンロックは非表示、解放済みはミッションごとにキー挿入＆Rank I表記＋ホバー詳細
  const highestUnlocked = progression.getHighestUnlockedMission();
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
    const unlocked = progression.isMissionUnlocked(i);
    btn.classList.toggle('hidden', !unlocked);
    if (!unlocked) continue;

    const cleared = progression.clearedMissions.has(i);
    const mKey = endgame.getInsertedKeyForMission(i);

    // ミッションカードのホバーツールチップ（概要＋ミッション段階倍率＋挿入キー詳細）
    const baseDesc = btn.dataset.missionDesc || '';
    const mScale = NS.getMissionProgressionScaling(i);
    let tipHtml =
      `<div class="tip-title">${(NS.MISSION_NAMES && NS.MISSION_NAMES[i]) || `M${i}`}</div>` +
      `<div>${baseDesc}</div>` +
      `<div class="tip-sub" style="margin-top:4px;margin-bottom:0;">ミッション基礎倍率: HP x${mScale.hpMult.toFixed(2)} / 攻撃 x${mScale.damageMult.toFixed(2)} / 体幹 x${mScale.postureMult.toFixed(2)} / 報酬 x${mScale.rewardMult.toFixed(2)}</div>`;
    if (mKey && endgameUI) {
      tipHtml += `<div class="tip-sep"></div>${endgameUI.buildKeyTooltipHtml(mKey)}`;
    }
    btn.setAttribute('data-tip-html', tipHtml);

    const launchEl = btn.querySelector('.mission-launch');
    if (launchEl) {
      if (mKey) launchEl.textContent = `Rank ${NS.toRoman(mKey.rank)} 出撃`;
      else launchEl.textContent = i === 11 ? '最終出撃' : '出撃';
    }

    // ミッション別のキー挿入チップボタン（エンドゲーム解放後のみ表示）
    const holder = btn.querySelector(`[data-mission-key-holder="${i}"]`);
    if (holder) {
      if (endgameUnlocked) {
        const keyTip = mKey && endgameUI ? escAttr(endgameUI.buildKeyTooltipHtml(mKey)) : 'クリックしてこのミッションのキーを挿入・変更';
        holder.innerHTML = `<span class="mission-key-chip-btn ${mKey ? 'has-key' : ''}" data-open-mission-key="${i}" data-tip-html="${keyTip}">${mKey ? `Rank ${NS.toRoman(mKey.rank)}` : '+キー'}</span>`;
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

    const tagEl = btn.querySelector('.mission-tag');
    if (tagEl) {
      if (!tagEl.dataset.baseTag) tagEl.dataset.baseTag = tagEl.textContent;
      const meta = MISSION_ONBOARDING_META[i];
      let suffix = '';
      if (cleared) {
        suffix += '<span class="mission-clear-mark">✓</span>';
      } else if (meta && meta.unlockLabel) {
        suffix += `<span class="mission-unlock-pill">${meta.unlockLabel}</span>`;
      }
      tagEl.innerHTML = `${tagEl.dataset.baseTag}${suffix}`;
    }
  }
  updateBaseMissionHighlight();

  // 3. 基地上部「次のおすすめアクション」1行ガイドバー（文字数をコンパクトに）
  if (!ui.baseNextActionBar || !ui.baseNextActionText) return;
  let pill = 'NEXT';
  let text = '';
  let cta = '進む ▶';
  let accent = '';
  nextActionHandler = null;

  const firstInsertedKey = endgame.getInsertedKey();
  const totalEquippedModCells = [...MAIN_WEAPON_LIST, ...EQUIPMENT_LIST].reduce(
    (sum, w) => sum + modManager.getUsedCellCount(w.id),
    0
  );

  if (!progression.clearedMissions.has(1) && !progression.unlockAllOverride) {
    pill = 'STEP 1';
    text = 'M1：殲滅に出撃しよう（クリアでスキルツリー解放）';
    cta = 'M1出撃 ▶';
    nextActionHandler = () => startMission(1);
  } else if (treeUnlocked && skillManager.skillPoints > 0) {
    pill = `SP +${skillManager.skillPoints}`;
    text = '未使用のスキルポイントがあります';
    cta = 'SKILL TREE ▶';
    accent = 'accent-sp';
    nextActionHandler = () => {
      closeBaseModals();
      skillTreeUI.openSkillTree();
    };
  } else if (garageUnlocked && modManager.unseenCount > 0) {
    pill = `MOD +${modManager.unseenCount}`;
    text = '新規MODを獲得しました（ガレージで装着）';
    cta = 'GARAGE ▶';
    accent = 'accent-mod';
    nextActionHandler = () => openGarageModal();
  } else if (canBuyNewWeapon && progression.ownedEquipment.size <= 2) {
    pill = 'SHOP';
    text = '新しい武器種を購入できます';
    cta = 'SHOP ▶';
    accent = 'accent-shop';
    nextActionHandler = () => openShopModal();
  } else if (!progression.clearedMissions.has(2) && progression.isMissionUnlocked(2)) {
    pill = 'STEP 2';
    text = 'M2：センチネル（右クリックでパリィ＆体幹ブレイク）';
    cta = 'M2出撃 ▶';
    nextActionHandler = () => startMission(2);
  } else if (!progression.clearedMissions.has(3) && progression.isMissionUnlocked(3)) {
    pill = 'STEP 3';
    text = 'M3：ミサイルマン（ミサイルパリィで連鎖誘爆）';
    cta = 'M3出撃 ▶';
    nextActionHandler = () => startMission(3);
  } else if (garageUnlocked && modManager.inventory.length > 0 && totalEquippedModCells === 0) {
    pill = 'MOD';
    text = '所持MODを武器の2×4スロットへ装着しよう';
    cta = 'GARAGE ▶';
    accent = 'accent-mod';
    nextActionHandler = () => openGarageModal();
  } else if (!progression.clearedMissions.has(11)) {
    const nextM = highestUnlocked;
    pill = `M${nextM}`;
    text = `次のミッション：${(NS.MISSION_NAMES && NS.MISSION_NAMES[nextM]) || `M${nextM}`}`;
    cta = `M${nextM}出撃 ▶`;
    nextActionHandler = () => startMission(nextM);
  } else if (firstInsertedKey) {
    pill = `Rank ${NS.toRoman(firstInsertedKey.rank)}`;
    text = `キー挿入中：M${firstInsertedKey.missionId} Rank ${NS.toRoman(firstInsertedKey.rank)}`;
    cta = `M${firstInsertedKey.missionId}出撃 ▶`;
    accent = 'accent-mod';
    nextActionHandler = () => startMission(firstInsertedKey.missionId);
  } else {
    pill = 'ENDGAME';
    text = '各ミッションにキーを挿入してRank I〜XVI・マイルストーンへ挑戦';
    cta = 'キー管理 ▶';
    accent = 'accent-shop';
    nextActionHandler = () => endgameUI?.openKeyModal(0);
  }

  ui.baseNextActionBar.className = `next-action-bar ${accent}`.trim();
  if (ui.baseNextActionPill) ui.baseNextActionPill.textContent = pill;
  ui.baseNextActionText.textContent = text;
  if (ui.baseNextActionCta) ui.baseNextActionCta.textContent = cta;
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
    if (activeSkillStats && activeSkillStats.dualGunOnly) {
      ui.baseEquipBadge.textContent = `機銃1: ${subSpec1 ? subSpec1.displayName : 'なし'} / 機銃2: ${subSpec2 ? subSpec2.displayName : 'なし'}`;
    } else {
      ui.baseEquipBadge.textContent = `武器1: ${mainSpec ? mainSpec.displayName : 'なし'} / 武器2: ${subSpec1 ? subSpec1.displayName : 'なし'}`;
    }
  }
  updateBaseUnlocksAndGuide();
  renderDifficultySelector();
}

function closeBaseModals() {
  isShopOpen = false;
  isGarageOpen = false;
  isModModalOpen = false;
  selectedModUid = null;
  selectedModShape = null;
  hoverBoardCell = null;
  modSellMode = false;
  modSelectedSellUids.clear();
  ui.shopModal?.classList.add('hidden');
  ui.garageModal?.classList.add('hidden');
  ui.modModal?.classList.add('hidden');
  endgameUI?.closeModals();
}

function openShopModal() {
  closeBaseModals();
  isShopOpen = true;
  renderShopModal();
  ui.shopModal?.classList.remove('hidden');
}

function openGarageModal() {
  closeBaseModals();
  modManager.markAllSeen();
  isGarageOpen = true;
  renderGarageModal();
  ui.garageModal?.classList.remove('hidden');
}

function openModModal(weaponId) {
  closeBaseModals();
  modManager.markAllSeen();
  modTargetWeaponId = weaponId || 'saber';
  isModModalOpen = true;
  selectedModUid = null;
  selectedModShape = null;
  hoverBoardCell = null;
  modSellMode = false;
  modSelectedSellUids.clear();
  renderModModal();
  ui.modModal?.classList.remove('hidden');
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
    <button type="button" class="weapon-icon-btn" data-open-mod="${weaponId}" title="クリックしてMOD装備画面を開く">
      <span class="weapon-icon-symbol">${icon}</span>
      <span class="weapon-mini-board">${cellsHtml}</span>
      <span class="weapon-icon-mod-lbl">MOD ${used}/${total}</span>
    </button>
  `;
}

function buildModShapePreviewHtml(shape, color) {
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
  effects.playFocusToggle(true);
  renderModModal();
}

function renderModModal() {
  if (!ui.modModal) return;
  const spec =
    MAIN_WEAPON_CATALOG[modTargetWeaponId] || EQUIPMENT_CATALOG[modTargetWeaponId] || SABER_SPEC;
  const used = modManager.getUsedCellCount(modTargetWeaponId);
  const total = MOD_BOARD_ROWS * MOD_BOARD_COLS;

  if (ui.modModalTitle) {
    ui.modModalTitle.textContent = `MOD BAY // ${spec.name}`;
  }
  if (ui.modBoardCaption) {
    ui.modBoardCaption.textContent = `MODスロット（縦${MOD_BOARD_ROWS} × 横${MOD_BOARD_COLS} / ${used}/${total} マス使用）`;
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

  const previewCells = new Set();
  let previewValid = false;
  if (selectedModUid && selectedModShape && hoverBoardCell) {
    previewValid = modManager.canPlaceMod(
      modTargetWeaponId,
      selectedModShape,
      hoverBoardCell.row,
      hoverBoardCell.col,
      selectedModUid
    );
    for (const [dr, dc] of selectedModShape) {
      const rr = hoverBoardCell.row + dr;
      const cc = hoverBoardCell.col + dc;
      if (rr >= 0 && rr < MOD_BOARD_ROWS && cc >= 0 && cc < MOD_BOARD_COLS) {
        previewCells.add(`${rr},${cc}`);
      }
    }
  }

  if (ui.modBoardGrid) {
    let boardHtml = '';
    for (let r = 0; r < MOD_BOARD_ROWS; r++) {
      for (let c = 0; c < MOD_BOARD_COLS; c++) {
        const key = `${r},${c}`;
        const uid = grid[r][c];
        const mod = uid ? modManager.getModByUid(uid) : null;
        const def = mod ? MOD_CATALOG[mod.typeId] : null;
        const isPreview = previewCells.has(key);
        const cls = [
          'mod-cell',
          uid ? 'occupied' : '',
          isPreview ? (previewValid ? 'preview-valid' : 'preview-invalid') : '',
        ]
          .filter(Boolean)
          .join(' ');
        const style = def ? `background:${def.color};border-color:#ffffffbb;` : '';
        const isAnchor = anchorLabelMap.get(key) === uid;
        const inner = def
          ? `<span class="mod-cell-name">${isAnchor ? def.name : '●'}</span>`
          : '';
        const title = def
          ? `${def.name} (${mod.cellCount}マス) - クリックで取り外し`
          : '空きマス（選択中MODをクリックで装着）';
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
            effects.playFocusToggle(true);
            renderModModal();
            return;
          }
          // 既に置いてあるMODを別枠選択なしでクリックした場合は、置けなければ警告音
          effects.playLowEnergy();
          return;
        }
        if (occUid) {
          modManager.unequipMod(modTargetWeaponId, occUid);
          effects.playFocusToggle(false);
          renderModModal();
        }
      });

      cell.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (selectedModUid && selectedModShape) {
          rotateSelectedMod();
        } else if (occUid) {
          modManager.unequipMod(modTargetWeaponId, occUid);
          effects.playFocusToggle(false);
          renderModModal();
        }
      });
    });
  }

  // 発動中のMOD合計効果サマリー（乗算：上昇 / 低下 表記）
  if (ui.modActiveSummary) {
    const ms = modManager.computeWeaponModStats(modTargetWeaponId);
    const fmtMore = (mult, label) => {
      const pct = Math.round((mult - 1) * 100);
      if (pct > 0) return `${label} ${pct}% 上昇 (x${mult.toFixed(2)})`;
      if (pct < 0) return `${label} ${Math.abs(pct)}% 低下 (x${mult.toFixed(2)})`;
      return null;
    };
    const lines = [
      fmtMore(ms.damageMore, 'ダメージ'),
      fmtMore(ms.attackSpeedMore, '攻撃速度'),
      fmtMore(ms.areaMore, '攻撃範囲'),
      fmtMore(ms.rangeMore, '射程'),
      fmtMore(ms.bulletSpeedMore, '弾速'),
      fmtMore(ms.magazineMore, 'マガジンサイズ'),
      fmtMore(ms.reloadSpeedMore, 'リロード速度'),
      fmtMore(ms.postureMore, '体幹ダメージ'),
      fmtMore(ms.energyCostMore, '消費エネルギー'),
      fmtMore(ms.thermalDamageMore, '熱ダメージ'),
      fmtMore(ms.heatWidthMore, '熱エリア幅'),
      fmtMore(ms.heatSpeedMore, '熱ダメージ加速'),
      fmtMore(ms.heatEnergyCostMore, '熱武器消費EN'),
    ].filter(Boolean);
    if (ms.heatDecayBonusSec > 0) lines.push(`熱ダメージ継続時間 +${ms.heatDecayBonusSec.toFixed(1)}秒`);
    if (ms.meltdownVulnPct > 0) lines.push(`融解：熱ダメ中敵の被ダメ +${ms.meltdownVulnPct}%上昇`);
    if (ms.ailmentChanceAddPct > 0) lines.push(`状態異常付与確率 +${ms.ailmentChanceAddPct}%`);
    if (ms.extraProjectiles > 0) lines.push(`マルチショット：追加弾 +${ms.extraProjectiles}`);
    if (ms.splitCount > 0) lines.push(`スプリット：着弾時最大${ms.splitCount}体へ1/4威力小弾`);
    if (ms.pierce) lines.push(`ピアース：貫通付与`);

    ui.modActiveSummary.innerHTML =
      `<div style="font-size:10.5px;font-weight:800;color:#8ea6c7;letter-spacing:0.1em;">EQUIPPED MOD EFFECTS (${ms.equippedCount}個・乗算)</div>` +
      (lines.length > 0
        ? lines.map((l) => `<div>・${l}</div>`).join('')
        : '<div class="st-empty-note">MOD未装着です。右の一覧から選択して2×4枠へ配置してください。</div>');
  }

  // 右ペイン：未装着MOD一覧（フィルター＆並べ替え＋広いタイルグリッド）
  const unequippedAll = modManager.getUnequippedMods();
  const terms = modFilterQuery
    .trim()
    .toLowerCase()
    .split(/[\s　]+/)
    .filter(Boolean);

  const filtered = unequippedAll.filter((mod) => {
    const def = MOD_CATALOG[mod.typeId];
    if (!def) return false;
    if (modFilterCategory !== 'all' && def.category !== modFilterCategory) return false;
    if (modFilterSize > 0 && mod.cellCount !== modFilterSize) return false;
    if (terms.length > 0) {
      const hay = `${def.name} ${def.en} ${getModEffectSummary(mod)} ${mod.cellCount}マス`.toLowerCase();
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
        return da.name.localeCompare(db.name, 'ja') || b.cellCount - a.cellCount;
      case 'newest':
      default:
        return getOrderNum(b) - getOrderNum(a);
    }
  });

  if (ui.modInvCaption) {
    ui.modInvCaption.textContent = `所持MOD一覧（表示：${filtered.length} / 未装着：${unequippedAll.length}個 ／ 全所持：${modManager.inventory.length}個）`;
  }
  if (ui.btnModToggleSell) {
    ui.btnModToggleSell.textContent = `売却モード: ${modSellMode ? 'ON' : 'OFF'}`;
    ui.btnModToggleSell.classList.toggle('danger', modSellMode);
  }
  if (ui.modBulkSellBar) {
    ui.modBulkSellBar.classList.toggle('hidden', !modSellMode);
    let sumGold = 0;
    for (const uid of modSelectedSellUids) {
      sumGold += modManager.getModSellPrice(modManager.getModByUid(uid));
    }
    if (ui.modSellCountText) {
      ui.modSellCountText.textContent = `選択中: ${modSelectedSellUids.size}個 (売却額 +$${sumGold.toLocaleString()})`;
    }
  }

  // フィルタ中を全選択ボタン用に最新フィルタ結果を保持
  window.__lastFilteredMods = filtered;

  if (ui.modInventoryList) {
    if (unequippedAll.length === 0) {
      ui.modInventoryList.innerHTML =
        '<div class="st-empty-note" style="grid-column:1/-1;">未装着のMODがありません。敵を倒すとドロップします（Shift+D テストモード・ショップMOD販売でも入手可）。</div>';
    } else if (filtered.length === 0) {
      ui.modInventoryList.innerHTML =
        '<div class="st-empty-note" style="grid-column:1/-1;">条件に一致するMODがありません。フィルターを緩めてください。</div>';
    } else {
      ui.modInventoryList.innerHTML = filtered
        .map((mod) => {
          const def = MOD_CATALOG[mod.typeId];
          const isSel = !modSellMode && selectedModUid === mod.uid;
          const isSellSel = modSellMode && modSelectedSellUids.has(mod.uid);
          const sellPrice = modManager.getModSellPrice(mod);
          const previewShape = isSel && selectedModShape ? selectedModShape : mod.shape;
          const tipHtml = `<div class='tip-title' style='color:${def.color};'>${def.name} (${mod.cellCount}マス)</div><div>${getModEffectSummary(mod)}</div>`.replace(/"/g, '&quot;');
          return `
            <div class="mod-inv-item ${isSel ? 'selected' : ''} ${isSellSel ? 'sell-selected' : ''}" data-select-mod="${mod.uid}" data-tip-html="${tipHtml}">
              <div class="mod-inv-top">
                ${buildModShapePreviewHtml(previewShape, def.color)}
                <div class="mod-inv-info">
                  <div class="mod-inv-head">
                    <span class="mod-inv-name" style="color:${def.color};">${def.name}</span>
                    ${mod.isNew ? '<span class="new-item-badge">NEW</span>' : ''}
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    <span class="mod-size-pill">${mod.cellCount}マス</span>
                    ${isSel ? '<span class="mod-size-pill" style="border-color:#ffe066;color:#ffe066;">選択中</span>' : ''}
                    ${modSellMode ? `<span class="mod-size-pill" style="border-color:#ff6b4a;color:#ffb4a2;">${isSellSel ? '✓ 売却' : `$${sellPrice}`}</span>` : ''}
                  </div>
                </div>
              </div>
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
            effects.playFocusToggle(modSelectedSellUids.has(uid));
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
          effects.playFocusToggle(Boolean(selectedModUid));
          renderModModal();
        });
      });
    }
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
  const modStats = includeMods ? modManager.computeWeaponModStats(spec.id) : null;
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
    dtKey === 'explosive' ? '爆破' : dtKey === 'em' ? '電磁' : dtKey === 'thermal' ? '熱' : '物理';

  const magCell =
    ws.baseMag !== null
      ? `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">マガジン数</span>
          ${fmtStatVal(ws.baseMag, ws.effMag, ' 発', 0)}
        </div>
      `
      : `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">消費エネルギー</span>
          ${fmtStatVal(ws.baseEnergy, ws.effEnergy, ws.energyUnit || '', 1, true)}
        </div>
      `;

  const reloadCell =
    ws.baseReload !== null
      ? `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">リロード時間</span>
          ${fmtStatVal(ws.baseReload, ws.effReload, ' 秒', 2, true)}
        </div>
      `
      : `
        <div class="weapon-stat-cell">
          <span class="weapon-stat-lbl">リロード時間</span>
          <span class="weapon-stat-val">—</span>
        </div>
      `;

  return `
    <div class="weapon-stats-grid">
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${spec.isHeatWeapon ? '毎秒熱ダメージ' : 'ダメージ'}</span>
        ${fmtStatVal(ws.baseDamage, ws.effDamage, ws.damageUnit || '', 1)}
      </div>
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">ダメージタイプ</span>
        <span class="weapon-stat-val ${dtClass}">${dtName}</span>
      </div>
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">${spec.isHeatWeapon ? '体幹ダメージ' : '体幹ダメージ'}</span>
        ${ws.basePosture > 0 ? fmtStatVal(ws.basePosture, ws.effPosture, ws.postureUnit || '', 1) : '<span class="weapon-stat-val">—</span>'}
      </div>
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">秒間攻撃速度</span>
        ${fmtStatVal(ws.baseAps, ws.effAps, ' ' + ws.apsSuffix, 2)}
      </div>
      ${magCell}
      ${reloadCell}
      <div class="weapon-stat-cell">
        <span class="weapon-stat-lbl">射程</span>
        <span class="weapon-stat-val">${ws.rangeText}</span>
      </div>
      <div class="weapon-stat-cell" style="grid-column: span 2;">
        <span class="weapon-stat-lbl">範囲 / 特性</span>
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
  gameState = 'base';
  isTrainingMode = false;
  activeMissionKey = null;
  activeDiffScaling = NS.getKeyRankScaling(0, []);
  activeSkillStats = computeCombinedStats(null);
  stagePhase = 'mobs';
  focusMode = false;
  lockedTarget = null;
  mobs = [];
  bullets = [];
  playerProjectiles = [];
  hazards = [];
  delayedPulses = [];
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
  updateBaseMissionHighlight();
  refreshBaseProgressionUI();
  skillTreeUI.refreshUI();
  ui.trainingHud?.classList.add('hidden');
  ui.overlay.classList.add('hidden');
  ui.baseScreen.classList.remove('hidden');
  canvas.classList.remove('hide-cursor', 'focus-active');

  if (pendingKeyTutorialOnBase) {
    pendingKeyTutorialOnBase = false;
    endgameUI?.openKeyTutorial();
  } else if (reopenGarage) {
    openGarageModal();
  }
}

function startTrainingMode() {
  effects.unlockAudio();
  if (skillTreeUI.isOpen) skillTreeUI.closeSkillTree();
  closeBaseModals();

  isTrainingMode = true;
  activeMissionKey = null;
  activeDiffScaling = NS.getKeyRankScaling(0, []);
  activeSkillStats = computeCombinedStats(null);
  const { mainSpec, subSpec1, subSpec2 } = getActiveWeaponSpecs();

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

  boss = new TrainingDummy(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
  mobs = [];
  bullets = [];
  playerProjectiles = [];
  hazards = [];
  delayedPulses = [];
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
  endScreenTimer = 0;
  elapsedTime = 0;
  enemyHpLagRatio = 1;
  playerHpLagRatio = 1;

  if (ui.bossHudTitle) ui.bossHudTitle.textContent = 'TRAINING MODE // カカシDPS計測';
  if (ui.btnDummyToggleAttack) {
    ui.btnDummyToggleAttack.textContent = 'カカシ攻撃: OFF';
    ui.btnDummyToggleAttack.classList.remove('danger');
  }
  ui.trainingHud?.classList.remove('hidden');
  ui.baseScreen.classList.add('hidden');
  ui.overlay.classList.add('hidden');
  canvas.classList.add('hide-cursor');
  resizeCanvas();
}

function startMission(missionId = currentMission) {
  effects.unlockAudio();
  const targetId = missionId >= 1 && missionId <= TOTAL_MISSIONS ? missionId : 1;
  if (!progression.isMissionUnlocked(targetId)) {
    effects.playLowEnergy();
    skillTreeUI.showToast(`M${targetId} は M${targetId - 1} をクリアすると解放されます（Shift+Dで一括解放可）`, 'info');
    return;
  }
  if (skillTreeUI.isOpen) skillTreeUI.closeSkillTree();
  closeBaseModals();
  isTrainingMode = false;
  ui.trainingHud?.classList.add('hidden');

  // 基地を離れたタイミングでMOD販売ショップを自動リロール＆リロール費用リセット
  if (endgame.isModShopUnlocked(progression)) {
    endgame.rerollModShopFree();
  }

  currentMission = targetId;
  baseSelection = currentMission;
  updateBaseMissionHighlight();

  // ミッション別の挿入中キーを取得（キーは消費されない・ミッション段階倍率と乗算）
  const insertedKey = endgame.getInsertedKeyForMission(targetId);
  if (insertedKey) {
    activeMissionKey = insertedKey;
    activeDiffScaling = NS.getKeyRankScaling(insertedKey.rank, insertedKey.mods, targetId);
  } else {
    activeMissionKey = null;
    activeDiffScaling = NS.getKeyRankScaling(0, [], targetId);
  }

  activeSkillStats = computeCombinedStats(activeMissionKey);
  const { mainSpec, subSpec1, subSpec2 } = getActiveWeaponSpecs();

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
    milestones: [],
    facilities: [],
    unlockedMission: null,
  };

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
  boss = createBossForMission(currentMission);
  mobs = [];
  bullets = [];
  playerProjectiles = [];
  hazards = [];
  delayedPulses = [];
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
  stageProgress = 0;
  mobSpawnTimer = (isAnnihilationMission(currentMission) ? 1.35 : 1.25) * activeDiffScaling.spawnIntervalScale;
  bossWarningTimer = 0;

  focusMode = false;
  lockedTarget = null;

  hitstopTimer = 0;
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

  const diffTag = activeMissionKey ? `[Rank ${NS.toRoman(activeMissionKey.rank)}]` : '[NORMAL]';
  if (ui.waveHudTitle) {
    const titles = {
      1: `MISSION 1 ${diffTag} // ANNIHILATION (殲滅)`,
      2: `MISSION 2 ${diffTag} // SENTINEL VANGUARD`,
      3: `MISSION 3 ${diffTag} // MISSILE MAN VANGUARD`,
      4: `MISSION 4 ${diffTag} // DESTRUCTION (破壊 0/${TARGETS_GOAL})`,
      5: `MISSION 5 ${diffTag} // HEATER VANGUARD`,
      6: `MISSION 6 ${diffTag} // STEEL VANGUARD`,
      7: `MISSION 7 ${diffTag} // SURVIVAL (耐久 30s)`,
      8: `MISSION 8 ${diffTag} // TWIN VANGUARD`,
      9: `MISSION 9 ${diffTag} // CAPTURE (占領 0/${CAPTURE_GOAL})`,
      10: `MISSION 10 ${diffTag} // COMPRESSOR VANGUARD`,
      11: `MISSION 11 ${diffTag} // ★ FINAL BOSS VANGUARD`,
    };
    ui.waveHudTitle.textContent = titles[currentMission] || `MISSION ${currentMission} ${diffTag}`;
  }
  if (ui.bossHudTitle) {
    ui.bossHudTitle.textContent =
      currentMission === 11
        ? `★ ${boss.bossName} ${diffTag} ★`
        : `BOSS ${diffTag} // ${boss.bossName}`;
  }

  // 初期敵配置：M11（シューティングスター）は雑魚無しで即ボス戦へ！それ以外は雑魚A・B・C全種が出現
  if (currentMission === 11) {
    triggerBossSequence();
  } else {
    const bonusInitial = Math.min(8, activeDiffScaling.extraConcurrentMobs);
    if (isDestructionMission(currentMission)) {
      spawnDestructibleTarget();
    } else if (isCaptureMission(currentMission)) {
      spawnCaptureZone();
    }
    spawnMob('shooter');
    spawnMob('saber');
    spawnMob('missile');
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

  ui.baseScreen.classList.add('hidden');
  ui.overlay.classList.add('hidden');
  canvas.classList.add('hide-cursor');
  resizeCanvas();
}

function startMission1() {
  startMission(1);
}

function triggerBossSequence() {
  stagePhase = 'boss_warning';
  stageProgress = 100;
  bossWarningTimer = GAME_CONFIG.bossWarningDuration;
  lockedTarget = null;

  for (const m of mobs) {
    if (m.alive) {
      effects.playMobDefeat(m.x, m.y, '#ff9f43');
    }
  }
  mobs = [];
  bullets = [];
  effects.playBossWarning();
}

function renderMissionResultScreen(result) {
  const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;

  if (ui.resultMissionMeta) {
    const mName = (NS.MISSION_NAMES && NS.MISSION_NAMES[currentMission]) || `M${currentMission}`;
    const keyTag = activeMissionKey ? ` // 🔑 ${endgame.getKeyDisplayName(activeMissionKey)}` : ' // NORMAL';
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
        ? `LV.${runStartLevel} → LV.${endLv}  (★ LEVEL UP +${lvDiff} / +${lvDiff} SP!)`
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
  if (ui.resultModsTitle) ui.resultModsTitle.textContent = `取得 MOD (${runLoot.mods.length})`;
  if (ui.resultModsList) {
    if (runLoot.mods.length === 0) {
      ui.resultModsList.innerHTML = '<div class="st-empty-note">今回ドロップしたMODはありません</div>';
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
                  <div style="font-weight:900;color:${def.color};">${escHtml(def.name)} <span class="mod-size-pill">${mod.cellCount}マス</span></div>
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
  if (ui.resultEquipsTitle) ui.resultEquipsTitle.textContent = `取得 装備 (${runLoot.equips.length})`;
  if (ui.resultEquipsList) {
    if (runLoot.equips.length === 0) {
      ui.resultEquipsList.innerHTML =
        activeRank >= 1
          ? '<div class="st-empty-note">今回ドロップした装備はありません</div>'
          : '<div class="st-empty-note">ミッションキー挿入時に補正付き装備がドロップします</div>';
    } else {
      ui.resultEquipsList.innerHTML = runLoot.equips
        .map((eq) => {
          const affixesHtml = (eq.affixes || [])
            .map(
              (a) =>
                `<div class="affix-line ${NS.EQUIP_AFFIX_MAP[a.id]?.isLocal ? 'local' : ''}"><span class="tier-badge t${a.tier || 5}">T${a.tier || 5}</span><span>${escHtml(NS.formatEquipAffix(a))}</span></div>`
            )
            .join('');
          return `
            <div class="result-loot-item" style="${(eq.affixes?.length || 0) >= 6 ? 'border-color:#fbbf24;' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="color:#f4f9ff;">${escHtml(endgame.getEquipmentDisplayName(eq))}</strong>
                <span class="mod-size-pill">${escHtml(eq.slot)}</span>
              </div>
              ${affixesHtml}
            </div>
          `;
        })
        .join('');
    }
  }

  // 3列目：取得キー ＆ アンロック／マイルストーン
  if (ui.resultKeysTitle) ui.resultKeysTitle.textContent = `取得キー (${runLoot.keys.length}) ＆ アンロック`;
  if (ui.resultKeysList) {
    const blocks = [];
    for (const ms of runLoot.milestones) {
      blocks.push(
        `<div class="result-loot-item" style="border-color:#fbbf24;background:rgba(56,40,14,0.85);">
          <strong style="color:#ffe066;">🏆 マイルストーン達成: ${escHtml(ms.title)}</strong>
          <div style="color:#fef3c7;">${escHtml(ms.rewardSummary)}</div>
        </div>`
      );
    }
    for (const fac of runLoot.facilities) {
      blocks.push(`<div class="result-loot-item" style="border-color:#34d399;"><strong style="color:#6ee7b7;">★ 施設解放: ${escHtml(fac)}</strong></div>`);
    }
    if (runLoot.unlockedMission) {
      blocks.push(`<div class="result-loot-item" style="border-color:#38d9ff;"><strong style="color:#8cfaff;">★ M${runLoot.unlockedMission} 解放！</strong></div>`);
    }
    for (const k of runLoot.keys) {
      const modsHtml = (k.mods || [])
        .map(
          (p) =>
            `<div style="font-size:10px;"><span class="key-mod-down">▼ ${escHtml(NS.formatKeyDownside(p.downside))}</span> / <span class="key-mod-up">▲ ${escHtml(NS.formatKeyUpside(p.upside))}</span></div>`
        )
        .join('');
      blocks.push(
        `<div class="result-loot-item" style="border-color:#c084fc;">
          <strong style="color:#f3e8ff;">🔑 ${escHtml(endgame.getKeyDisplayName(k))}</strong>
          ${modsHtml || '<div style="font-size:10px;color:#8aa5c9;">追加補正なし</div>'}
        </div>`
      );
    }
    ui.resultKeysList.innerHTML =
      blocks.length > 0 ? blocks.join('') : '<div class="st-empty-note">キー・新規アンロックはありません</div>';
  }
}

function finishGame(result) {
  gameState = result;
  endScreenTimer = 0;
  inputState.shieldHeld = false;
  inputState.saberHeld = false;

  focusMode = false;
  lockedTarget = null;

  resultSelection = result === 'defeat' ? 0 : 1;
  updateResultButtonHighlight();

  canvas.classList.remove('hide-cursor', 'focus-active');
  ui.overlay.classList.remove('hidden', 'victory', 'defeat');
  ui.overlay.classList.add(result);
  ui.resultTitle.textContent = result === 'victory' ? 'STAGE CLEAR' : 'DEFEAT';

  const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
  let unlockSummary = [];

  if (result === 'victory') {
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
      unlockSummary.push(`★ 施設解放：${clearInfo.unlockedFacilities.join(' ＆ ')}`);
    }
    if (clearInfo.unlockedMission) {
      runLoot.unlockedMission = clearInfo.unlockedMission;
      unlockSummary.push(`★ M${clearInfo.unlockedMission} 解放！`);
    }

    // M11クリア時：M1キーI 確定ドロップ ＆ 初回キーチュートリアル予約
    if (currentMission === 11 && activeRank === 0) {
      const m1Key = endgame.createMissionKey(1, 1);
      runLoot.keys.push(m1Key);
      unlockSummary.push(`🔑 確定ドロップ：${endgame.getKeyDisplayName(m1Key)}`);
      if (!endgame.keyTutorialSeen) {
        pendingKeyTutorialOnBase = true;
      }
    }

    // M7（耐久）完走クリア大型報酬：大量ゴールド・大量EXP・MOD確定・キー付きなら装備2個確定（ノーダメで金/EXP +50%）
    if (isSurvivalMission(currentMission)) {
      const msBonus = endgame.getMilestoneBonuses();
      const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
      const goldMult = (activeDiffScaling?.goldGainMult || 1) * (1 + (msBonus.goldGainPct || 0) / 100);
      const xpMult = activeDiffScaling?.xpGainMult || 1;
      const noDmgMult = !survivalTookDamage ? 1.5 : 1.0;

      const clearGold = Math.round(260 * rMult * goldMult * noDmgMult);
      const clearXp = Math.round(260 * rMult * xpMult * noDmgMult);
      progression.addMoney(clearGold);
      stats.moneyGained += clearGold;
      runLoot.moneyGained += clearGold;
      runLoot.xpGained += clearXp;
      const xpRes = progression.addXp(clearXp);
      if (xpRes.levelsGained > 0) stats.levelsGained += xpRes.levelsGained;

      const survMod = modManager.createModInstance();
      if (survMod) {
        stats.modsDropped += 1;
        runLoot.mods.push(survMod);
      }
      if (activeRank >= 1) {
        // 耐久クリア時は装備2個確定ドロップ（＋追加の通常クリア抽選）
        runLoot.equips.push(endgame.generateEquipmentDrop(activeRank));
        runLoot.equips.push(endgame.generateEquipmentDrop(activeRank));
      }
      unlockSummary.push(
        !survivalTookDamage
          ? `★ 耐久ノーダメ完走ボーナス (+$${clearGold.toLocaleString()} / +${clearXp.toLocaleString()}EXP)`
          : `★ 耐久完走キャッシュ (+$${clearGold.toLocaleString()} / +${clearXp.toLocaleString()}EXP)`
      );
    }

    // キー付き非ボスミッション（M1/M4/M7/M9）クリア時の追加ドロップ抽選
    if (activeRank >= 1 && !isBossMission(currentMission)) {
      const clearEqs = endgame.rollEquipmentDrop('mission_clear', activeRank, activeDiffScaling);
      runLoot.equips.push(...clearEqs);
      const clearKeys = endgame.rollKeyDrop('mission_clear', currentMission, activeRank);
      runLoot.keys.push(...clearKeys);
    }

    // マイルストーン進捗記録＆報酬付与
    const msRes = endgame.recordMissionClear(currentMission, activeRank, progression, skillManager);
    if (msRes.newlyAchieved.length > 0) {
      runLoot.milestones.push(...msRes.newlyAchieved);
      unlockSummary.push(`🏆 マイルストーン達成 ×${msRes.newlyAchieved.length}`);
    }
  }

  ui.resultStats.textContent =
    `TIME ${elapsedTime.toFixed(1)}s  |  MOBS ${stats.mobsDefeated}  |  PARRY ${stats.meleeParries}  |  DEFLECT ${stats.bulletDeflects}  |  BREAK ${stats.breaks}`;

  if (ui.resultGains) {
    const gainParts = [];
    if (unlockSummary.length > 0) gainParts.push(...unlockSummary);
    if (stats.levelsGained > 0) gainParts.push(`★ LEVEL UP +${stats.levelsGained} (SP +${stats.levelsGained})`);
    if (gainParts.length > 0) {
      ui.resultGains.textContent = gainParts.join('   /   ');
      ui.resultGains.classList.remove('hidden');
    } else {
      ui.resultGains.classList.add('hidden');
    }
  }

  renderMissionResultScreen(result);

  if (result === 'victory') {
    effects.playEnemyBreak(boss.x, boss.y);
  } else {
    effects.playGuardBreak(player.x, player.y);
  }
}

function confirmResultSelection() {
  if (endScreenTimer < GAME_CONFIG.endScreenLockDuration) return;
  if (resultSelection === 0) {
    startMission(currentMission);
  } else {
    goToBase();
  }
}

// ============================================================
// ゲームパッド読み取り（標準マッピング：Xbox / DualSense 等）
// ============================================================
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

function pollGamepad() {
  const gp = getActiveGamepad();
  padState.connected = Boolean(gp);

  if (!gp) {
    padState.prevDodge = false;
    padState.prevSaber = false;
    padState.prevShield = false;
    padState.prevHeal = false;
    padState.prevFocus = false;
    padState.prevConfirm = false;
    padState.prevNavX = 0;
    return {
      moveX: 0,
      moveY: 0,
      dodgePressed: false,
      saberPressed: false,
      shieldPressed: false,
      shieldHeld: false,
      healPressed: false,
    };
  }

  // 左スティック＋十字キー移動
  let lx = gp.axes[0] || 0;
  let ly = gp.axes[1] || 0;
  if (Math.hypot(lx, ly) < GAME_CONFIG.gamepadMoveDeadzone) {
    lx = 0;
    ly = 0;
  }
  const dpadX = (readButton(gp, 15) ? 1 : 0) - (readButton(gp, 14) ? 1 : 0);
  const dpadY = (readButton(gp, 13) ? 1 : 0) - (readButton(gp, 12) ? 1 : 0);
  const moveX = dpadX !== 0 ? dpadX : lx;
  const moveY = dpadY !== 0 ? dpadY : ly;

  // 右スティック照準
  const rx = gp.axes[2] || 0;
  const ry = gp.axes[3] || 0;
  if (Math.hypot(rx, ry) >= GAME_CONFIG.gamepadAimDeadzone) {
    inputState.useStickAim = true;
    inputState.stickAimAngle = Math.atan2(ry, rx);
  }

  // ボタン読み取り
  const btnA = readButton(gp, 0); // 回避 / メニュー決定
  const btnX = readButton(gp, 2); // セイバー
  const btnY = readButton(gp, 3); // 回復
  const btnLB = readButton(gp, 4); // シールド（弾き・防御）
  const btnRB = readButton(gp, 5); // セイバー
  const btnLT = readButton(gp, 6); // シールド（弾き・防御）
  const btnRT = readButton(gp, 7); // サブ装備
  const btnStart = readButton(gp, 9); // メニュー決定
  const btnR3 = readButton(gp, 11); // ロックオン切替

  const saberNow = btnX || btnRB;
  const shieldNow = btnLB || btnLT;
  const confirmNow = btnA || btnStart;

  const dodgePressed = btnA && !padState.prevDodge;
  const saberPressed = saberNow && !padState.prevSaber;
  const shieldPressed = shieldNow && !padState.prevShield;
  const healPressed = btnY && !padState.prevHeal;
  const focusPressed = btnR3 && !padState.prevFocus;
  const confirmPressed = confirmNow && !padState.prevConfirm;
  const subWeaponPressed = btnRT && !padState.prevSubWeapon;

  const navX = moveX > 0.5 ? 1 : moveX < -0.5 ? -1 : 0;
  const navY = moveY > 0.5 ? 1 : moveY < -0.5 ? -1 : 0;
  const navChanged = navX !== 0 && navX !== padState.prevNavX;
  const navYChanged = navY !== 0 && navY !== padState.prevNavY;

  padState.prevDodge = btnA;
  padState.prevSaber = saberNow;
  padState.prevShield = shieldNow;
  padState.prevHeal = btnY;
  padState.prevFocus = btnR3;
  padState.prevConfirm = confirmNow;
  padState.prevSubWeapon = btnRT;
  padState.prevNavX = navX;
  padState.prevNavY = navY;

  if (dodgePressed || saberPressed || shieldPressed || healPressed || focusPressed || confirmPressed) {
    effects.unlockAudio();
  }

  // スキルツリー画面またはモーダル中はパッドの戦闘入力を無効化
  if (
    skillTreeUI.isOpen ||
    skillTreeUI.isTestModalOpen ||
    isShopOpen ||
    isGarageOpen ||
    isModModalOpen ||
    endgameUI?.hasAnyOpenModal()
  ) {
    return {
      moveX: 0,
      moveY: 0,
      dodgePressed: false,
      saberPressed: false,
      shieldPressed: false,
      shieldHeld: false,
      healPressed: false,
      subWeaponPressed: false,
      subWeaponHeld: false,
    };
  }

  // 基地画面・リザルト画面でのパッド操作
  if (gameState === 'base') {
    if (navYChanged) {
      const maxUnlocked = progression.getHighestUnlockedMission();
      baseSelection = ((baseSelection - 1 + navY + maxUnlocked) % maxUnlocked) + 1;
      updateBaseMissionHighlight();
    }
    if (confirmPressed) {
      startMission(baseSelection);
    }
    return {
      moveX: 0,
      moveY: 0,
      dodgePressed: false,
      saberPressed: false,
      shieldPressed: false,
      shieldHeld: false,
      healPressed: false,
      subWeaponPressed: false,
      subWeaponHeld: false,
    };
  }
  if (gameState === 'victory' || gameState === 'defeat') {
    if (navChanged) {
      resultSelection = resultSelection === 0 ? 1 : 0;
      updateResultButtonHighlight();
    }
    if (confirmPressed) {
      confirmResultSelection();
    }
    return {
      moveX: 0,
      moveY: 0,
      dodgePressed: false,
      saberPressed: false,
      shieldPressed: false,
      shieldHeld: false,
      healPressed: false,
    };
  }
  if (gameState === 'playing' && focusPressed) {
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

// ============================================================
// UIボタン＆入力イベント登録
// ============================================================
for (let mId = 1; mId <= TOTAL_MISSIONS; mId++) {
  const btn = ui[`btnMission${mId}`];
  if (btn) {
    btn.addEventListener('mouseenter', () => {
      if (!progression.isMissionUnlocked(mId)) return;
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
        effects.playLowEnergy();
        skillTreeUI.showToast('SKILL TREE は M1（殲滅）をクリアすると解放されます（Shift+Dで一括解放可）', 'info');
        return;
      }
      closeBaseModals();
      skillTreeUI.openSkillTree();
    }
  });
}

ui.btnOpenShop?.addEventListener('click', () => {
  if (gameState === 'base') {
    effects.unlockAudio();
    if (!progression.isShopUnlocked()) {
      effects.playLowEnergy();
      skillTreeUI.showToast('SHOP は M3（ミサイルマン破壊）をクリアすると解放されます（Shift+Dで一括解放可）', 'info');
      return;
    }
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
      effects.playLowEnergy();
      skillTreeUI.showToast('GARAGE ＆ MOD は M2（センチネル）をクリアすると解放されます（Shift+Dで一括解放可）', 'info');
      return;
    }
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
  if (removed > 0) {
    effects.unlockAudio();
    effects.playFocusToggle(false);
    renderModModal();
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
  for (const m of list) modSelectedSellUids.add(m.uid);
  renderModModal();
});
ui.btnModSellClear?.addEventListener('click', () => {
  modSelectedSellUids.clear();
  renderModModal();
});
ui.btnModSellExec?.addEventListener('click', () => {
  if (modSelectedSellUids.size === 0) return;
  const res = modManager.sellMods(Array.from(modSelectedSellUids));
  if (res.soldCount > 0) {
    progression.addMoney(res.totalGold);
    modSelectedSellUids.clear();
    effects.playFocusToggle(true);
    skillTreeUI.showToast(`MOD ${res.soldCount}個を売却（+$${res.totalGold.toLocaleString()}）`, 'success');
    renderModModal();
    refreshBaseProgressionUI();
  }
});

// カカシ機体テストHUDボタン
ui.btnDummyToggleAttack?.addEventListener('click', () => {
  if (!isTrainingMode || !(boss instanceof TrainingDummy)) return;
  boss.attackEnabled = !boss.attackEnabled;
  ui.btnDummyToggleAttack.textContent = `カカシ攻撃: ${boss.attackEnabled ? 'ON' : 'OFF'}`;
  ui.btnDummyToggleAttack.classList.toggle('danger', boss.attackEnabled);
  effects.playFocusToggle(boss.attackEnabled);
});
ui.btnDummyReset?.addEventListener('click', () => {
  if (!isTrainingMode || !(boss instanceof TrainingDummy)) return;
  boss.resetMetrics();
  effects.playFocusToggle(true);
});
ui.btnDummyExit?.addEventListener('click', () => {
  if (isTrainingMode) goToBase(true);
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
    syncStatsAndUI();
    if (isShopOpen) renderShopModal();
    if (isGarageOpen) renderGarageModal();
    if (isModModalOpen) renderModModal();
  },
});

ui.btnRetry.addEventListener('mouseenter', () => {
  resultSelection = 0;
  updateResultButtonHighlight();
});
ui.btnReturnBase.addEventListener('mouseenter', () => {
  resultSelection = 1;
  updateResultButtonHighlight();
});

ui.btnRetry.addEventListener('click', () => {
  if (gameState === 'victory' || gameState === 'defeat') {
    resultSelection = 0;
    confirmResultSelection();
  }
});

ui.btnReturnBase.addEventListener('click', () => {
  if (gameState === 'victory' || gameState === 'defeat') {
    resultSelection = 1;
    confirmResultSelection();
  }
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

  // ショップ・ガレージ・MOD・エンドゲームモーダルが開いている時
  if (isShopOpen || isGarageOpen || isModModalOpen || endgameUI?.hasAnyOpenModal()) {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (isModModalOpen) {
        openGarageModal();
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

  // カカシ機体テスト中に Esc でガレージへ帰還
  if (gameState === 'playing' && isTrainingMode && e.code === 'Escape') {
    e.preventDefault();
    goToBase(true);
    return;
  }

  // スキルツリー画面が開いている時
  if (skillTreeUI.isOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      skillTreeUI.closeSkillTree();
    }
    return;
  }

  if (gameState === 'base') {
    const maxUnlocked = progression.getHighestUnlockedMission();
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

  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) {
      inputState.dodgePressed = true;
    }
  }

  if (e.code === 'KeyT' && !e.repeat) {
    toggleFocusMode();
  }

  if (e.code === 'KeyR' && !e.repeat) {
    inputState.healPressed = true;
  }

  if ((e.code === 'KeyQ' || e.code === 'KeyF') && !e.repeat) {
    inputState.subWeaponPressed = true;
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

// ============================================================
// 戦闘ロジック更新
// ============================================================
function triggerHitstop(duration) {
  hitstopTimer = Math.max(hitstopTimer, duration);
}

function resolveBodySeparationWith(entity, isBoss) {
  const dx = player.x - entity.x;
  const dy = player.y - entity.y;
  const dist = Math.hypot(dx, dy);
  const minDist = player.radius + entity.radius + 4;
  if (dist > 0.001 && dist < minDist) {
    const overlap = minDist - dist;
    const nx = dx / dist;
    const ny = dy / dist;
    const playerShare = isBoss ? 0.72 : 0.45;
    player.x += nx * overlap * playerShare;
    player.y += ny * overlap * playerShare;
    entity.x -= nx * overlap * (1 - playerShare);
    entity.y -= ny * overlap * (1 - playerShare);
  }
}

function handleEnemyMeleeAgainstPlayer(attacker, melee) {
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
    effects
  );

  if (res.outcome === 'parry') {
    const parryRes = attacker.onMeleeParried(player.x, player.y, effects);
    effects.playParryMelee(res.contactX, res.contactY, res.attackAngle);
    stats.meleeParries += 1;
    if (parryRes && parryRes.executed && stagePhase === 'mobs') {
      const idx = mobs.indexOf(attacker);
      if (idx >= 0) mobs.splice(idx, 1);
      onMobDefeated(attacker);
      triggerHitstop(GAME_CONFIG.hitstopBreak);
    } else if (parryRes && parryRes.broke) {
      stats.breaks += 1;
      triggerHitstop(GAME_CONFIG.hitstopBreak);
    } else {
      triggerHitstop(GAME_CONFIG.hitstopParryMelee);
    }
  } else if (res.outcome === 'guard') {
    attacker.markMeleeResolved();
    effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
  } else if (res.outcome === 'guard_break') {
    attacker.markMeleeResolved();
    triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
  } else if (res.outcome === 'hit') {
    attacker.markMeleeResolved();
    effects.playHitPlayer(player.x, player.y);
    triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
  }
}

function onMobDefeated(mob) {
  stats.mobsDefeated += 1;
  player.onEnemyDefeated(effects);
  grantDefeatRewards(mob.rewardType || 'mob_shooter', mob.x, mob.y);

  if (isAnnihilationMission(currentMission)) {
    // M1: 殲滅ミッション（高ランクでは同時湧き数が増えるため、ランクに応じて必要撃破数を引き上げ）
    const activeRank = activeMissionKey ? activeMissionKey.rank : 0;
    const annihDiv = activeRank > 0 ? 1 + activeRank * 0.34 + activeRank * activeRank * 0.024 : 1;
    stageProgress = Math.min(100, stageProgress + (mob.progressValue * 0.68) / annihDiv);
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
  targetsDestroyed += 1;
  player.onEnemyDefeated(effects);
  grantDefeatRewards('destructible_target', target.x, target.y);
  destructibleTarget = null;
  stageProgress = Math.min(100, (targetsDestroyed / TARGETS_GOAL) * 100);
  if (ui.waveHudTitle) {
    const diffTag = activeMissionKey ? `[Rank ${NS.toRoman(activeMissionKey.rank)}]` : '[NORMAL]';
    ui.waveHudTitle.textContent = `MISSION 4 ${diffTag} // DESTRUCTION (破壊 ${targetsDestroyed}/${TARGETS_GOAL})`;
  }
  if (targetsDestroyed >= TARGETS_GOAL) {
    finishGame('victory');
  } else {
    targetRespawnTimer = 2.0;
  }
}

function triggerPostureExplosion(x, y, radius, postureDmg, color, label) {
  effects.spawnRing(x, y, 16, radius, color, 5, 0.28);
  effects.spawnSparks(x, y, 18, {
    color,
    secondaryColor: '#ffffff',
    speedMin: 180,
    speedMax: 440,
    spread: Math.PI * 2,
    lifeMin: 0.14,
    lifeMax: 0.28,
    length: 13,
    width: 2.5,
  });
  effects.spawnFloatingText(x, y - 34, label, color, 0.95, 0.55);
  effects.audio.playMissileChainExplosion(1);

  const targets = getTargetableEnemies();
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    if (Math.hypot(t.x - x, t.y - y) <= radius + t.radius) {
      if (typeof t.applyPostureDamage === 'function') {
        const res = t.applyPostureDamage(postureDmg, effects);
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
  traumaBaseVulnPct: 20, // ライフへのダメージ +20%上昇（外傷効果でスケール）
  magnetBaseDuration: 4.0,
  magnetBasePostureVulnPct: 20, // 体幹ゲージへのダメージ +20%上昇（帯磁効果でスケール）
  aftershockHpRatio: 0.05, // 自身最大ライフの5%（余波ダメージ増加のみでスケール）
  aftershockBaseRadius: 110,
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
  effects.spawnFloatingText(ex, ey - sourceTarget.radius - 30, `余波!! ${Math.round(specialDmg)}`, '#ffb347', 1.2, 0.75);
  effects.audio.playMissileChainExplosion(1);

  // 自身とその周囲に特殊ダメージ（余波ダメージ増加以外で一切スケールしない）
  const targets = getTargetableEnemies();
  for (let i = targets.length - 1; i >= 0; i--) {
    const st = targets[i];
    if (st === sourceTarget || Math.hypot(st.x - ex, st.y - ey) <= radius + st.radius) {
      if (isBossEntity(st)) {
        st.takeSpecialDamage(specialDmg, effects);
      } else if (st === destructibleTarget) {
        const res = destructibleTarget.takeSpecialDamage(specialDmg, effects);
        if (res.defeated) onTargetDestroyed(destructibleTarget);
      } else {
        const res = st.takeSpecialDamage(specialDmg, effects);
        if (res.defeated) {
          const idx = mobs.indexOf(st);
          if (idx >= 0) mobs.splice(idx, 1);
          onMobDefeated(st);
        }
      }
    }
  }
}

function tryApplyAilmentsOnHit(target, hitDamage, damageTypes = [], bonusChancePct = 0) {
  if (!target || !(hitDamage > 0) || !Array.isArray(damageTypes) || damageTypes.length === 0) return;
  if ((target.hp !== undefined && target.hp <= 0) || target.alive === false) return;

  const s = activeSkillStats;
  const threshold = Math.max(1, (target.maxHp || 100) * AILMENT_CONFIG.thresholdHpRatio);

  // 1. 外傷（物理ダメージで判定・外傷期間中は蓄積されない）
  if (damageTypes.includes('physical')) {
    const a = ensureAilments(target);
    if (a.traumaTimer <= 0) {
      const chance = AILMENT_CONFIG.baseChancePct + (s?.traumaChancePct || 0) + (bonusChancePct || 0);
      if (chance > 0 && Math.random() * 100 < chance) {
        a.traumaBuildup += hitDamage;
        if (a.traumaBuildup >= threshold) {
          a.traumaBuildup = 0;
          a.traumaDuration = evalBucket(AILMENT_CONFIG.traumaBaseDuration, s?.traumaDuration, 0.5);
          a.traumaTimer = a.traumaDuration;
          a.traumaVulnPct = AILMENT_CONFIG.traumaBaseVulnPct * evalBucket(1.0, s?.traumaEffect, 0.2);
          effects.spawnRing(target.x, target.y, target.radius * 0.6, target.radius + 32, '#ff4d5a', 4, 0.28);
          effects.spawnFloatingText(
            target.x,
            target.y - target.radius - 26,
            `外傷発生! (+${Math.round(a.traumaVulnPct)}%被ダメ)`,
            '#ff6b6b',
            1.1,
            0.75
          );
        }
      }
    }
  }

  // 2. 帯磁（電磁ダメージで判定・帯磁期間中は蓄積されない）
  if (damageTypes.includes('em')) {
    const a = ensureAilments(target);
    if (a.magnetTimer <= 0) {
      const chance = AILMENT_CONFIG.baseChancePct + (s?.magnetChancePct || 0) + (bonusChancePct || 0);
      if (chance > 0 && Math.random() * 100 < chance) {
        a.magnetBuildup += hitDamage;
        if (a.magnetBuildup >= threshold) {
          a.magnetBuildup = 0;
          a.magnetDuration = evalBucket(AILMENT_CONFIG.magnetBaseDuration, s?.magnetDuration, 0.5);
          a.magnetTimer = a.magnetDuration;
          a.magnetPostureVulnPct =
            AILMENT_CONFIG.magnetBasePostureVulnPct * evalBucket(1.0, s?.magnetEffect, 0.2);
          effects.spawnRing(target.x, target.y, target.radius * 0.6, target.radius + 32, '#38d9ff', 4, 0.28);
          effects.spawnFloatingText(
            target.x,
            target.y - target.radius - 34,
            `帯磁発生! (+${Math.round(a.magnetPostureVulnPct)}%体幹)`,
            '#5cf2ff',
            1.1,
            0.75
          );
        }
      }
    }
  }

  // 3. 余波（爆破ダメージで判定・閾値到達で自身と周囲に最大ライフ5%の特殊ダメージ）
  if (damageTypes.includes('explosive')) {
    const a = ensureAilments(target);
    const chance = AILMENT_CONFIG.baseChancePct + (s?.aftershockChancePct || 0) + (bonusChancePct || 0);
    if (chance > 0 && Math.random() * 100 < chance) {
      a.aftershockBuildup += hitDamage;
      if (a.aftershockBuildup >= threshold) {
        a.aftershockBuildup = 0;
        triggerAftershockBurst(target, s);
      }
    }
  }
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
      })
    );
  }
}

function ensureHeatBurn(entity) {
  if (!entity.heatBurn) {
    entity.heatBurn = {
      dps: 0,
      decayRate: 6.0,
      tickInterval: 0.1,
      tickTimer: 0,
      inHeatArea: false,
      maxDpsRef: 34,
      holdTimer: 0,
      meltdownVulnPct: 0,
      displayAccum: 0,
      displayTimer: 0,
    };
  }
  return entity.heatBurn;
}

function updateHeatAreasAndDamage(dt) {
  const targets = getTargetableEnemies();
  for (const t of targets) {
    if (t.heatBurn) t.heatBurn.inHeatArea = false;
  }

  const mainMod = getMainModStats();
  const totalHeatHoldSec = (activeSkillStats?.heatDecayBonusSec || 0) + (mainMod.heatDecayBonusSec || 0);
  const meltdownVuln = mainMod.meltdownVulnPct || 0;

  // 1. プレイヤーのビーム（熱エリア・マルチショット複数本対応）重なり判定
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
          const hb = ensureHeatBurn(t);
          hb.inHeatArea = true;
          hb.dps = beam.dps;
          hb.decayRate = beam.decayRate;
          hb.tickInterval = beam.tickInterval;
          hb.maxDpsRef = Math.max(1, beam.dps);
          hb.holdTimer = totalHeatHoldSec;
          hb.meltdownVulnPct = Math.max(hb.meltdownVulnPct || 0, meltdownVuln);
          if (Math.random() < 0.22) {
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
      }
    }
  }

  const heatDealsPosture = Boolean(activeSkillStats && activeSkillStats.heatDealsPosture);

  // 2. 熱ダメージは「非ヒット（継続DoT）」として毎フレーム滑らかにライフを減少させる
  //    ※ ヒット扱いにならないため、ヒット時トリガー（覇者チャージ・スプリット等）は発動しない
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    const hb = t.heatBurn;
    if (!hb || hb.dps <= 0) continue;

    if (!hb.inHeatArea) {
      if (hb.holdTimer > 0) {
        hb.holdTimer = Math.max(0, hb.holdTimer - dt);
      } else {
        const decay = Math.exp(-hb.decayRate * dt);
        hb.dps *= decay;
        if (hb.dps < 1.0) {
          hb.dps = 0;
          hb.meltdownVulnPct = 0;
          hb.displayAccum = 0;
          continue;
        }
      }
    }

    const frameDmg = hb.dps * dt;
    const heatPostureChip = heatDealsPosture ? frameDmg * 0.22 * (mainMod.postureMore || 1) : 0;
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
        if (t === destructibleTarget) {
          onTargetDestroyed(destructibleTarget);
        } else if (!isBoss) {
          const idx = mobs.indexOf(t);
          if (idx >= 0) mobs.splice(idx, 1);
          onMobDefeated(t);
        }
      }
    }
  }
}

function drawEnemyHeatEffects(ctx) {
  const targets = getTargetableEnemies();
  for (const t of targets) {
    const hb = t.heatBurn;
    if (!hb || hb.dps <= 0.5) continue;
    const intensity = Math.max(0.15, Math.min(1, hb.dps / Math.max(1, hb.maxDpsRef)));
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, ${Math.round(90 + 95 * intensity)}, 36, ${0.75 * intensity})`;
    ctx.lineWidth = 2.5 + 3 * intensity;
    ctx.beginPath();
    ctx.arc(0, 0, t.radius + 3 + Math.sin(elapsedTime * 28) * 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalCompositeOperation = 'source-over';
    ctx.font = '800 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = hb.inHeatArea ? '#ffb347' : '#ff7b54';
    ctx.fillText(`HEAT ${Math.round(hb.dps)}/s`, t.radius + 10, -4);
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
  }
}

function drawEnemyAilments(ctx) {
  const targets = getTargetableEnemies();
  for (const t of targets) {
    const a = t.ailments;
    if (!a) continue;
    const threshold = Math.max(1, (t.maxHp || 100) * AILMENT_CONFIG.thresholdHpRatio);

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

    // 頭上ステータスラベル（発動中）
    const activeLabels = [];
    if (a.traumaTimer > 0) {
      activeLabels.push({ text: `外傷 ${a.traumaTimer.toFixed(1)}s`, color: '#ff6b6b' });
    }
    if (a.magnetTimer > 0) {
      activeLabels.push({ text: `帯磁 ${a.magnetTimer.toFixed(1)}s`, color: '#5cf2ff' });
    }
    if (activeLabels.length > 0) {
      ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      activeLabels.forEach((lbl, idx) => {
        ctx.fillStyle = lbl.color;
        ctx.fillText(lbl.text, 0, -t.radius - 12 - idx * 14);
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

function spawnGunShrapnel(target, baseWeaponDmg, damageTypes = ['physical']) {
  if (!activeSkillStats || !activeSkillStats.gunShrapnelOnHit) return;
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
      })
    );
  }
}

function triggerPulseWave(x, y, config, isEcho = false, modStatsOverride = null) {
  const subMod = modStatsOverride || getSubModStats();
  const gunAreaMult = evalBucket(1, activeSkillStats?.gunArea, 0.3);
  const pulseAreaMult = evalBucket(1, activeSkillStats?.pulseArea, 0.3);
  const modAreaMult = subMod.areaMore || 1;
  const rad = config.radius * gunAreaMult * pulseAreaMult * player.getEffectiveAllAreaMult() * modAreaMult;
  const inRange = getTargetableEnemies().filter(
    (t) => Math.hypot(t.x - x, t.y - y) <= rad + t.radius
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
  dmg *= subMod.damageMore || 1;
  const effPosture = config.postureDamage * (subMod.postureMore || 1);

  effects.spawnRing(x, y, 18, rad, isEcho ? '#c084fc' : '#38d9ff', isEcho ? 4 : 6, 0.28);
  effects.spawnRing(x, y, 10, rad * 0.85, '#c084fc', 3, 0.22);
  effects.audio.playPulse(isEcho);

  for (let i = inRange.length - 1; i >= 0; i--) {
    const t = inRange[i];
    let res;
    if (isBossEntity(t)) {
      res = t.takeDamage(dmg, effPosture, effects, false);
      if (res.broke) stats.breaks += 1;
    } else if (t === destructibleTarget) {
      res = destructibleTarget.takeDamage(dmg, effects);
      if (res.defeated) onTargetDestroyed(destructibleTarget);
    } else {
      res = t.takeDamage(dmg, effects, false);
      if (res.defeated) {
        const idx = mobs.indexOf(t);
        if (idx >= 0) mobs.splice(idx, 1);
        onMobDefeated(t);
      } else if (typeof t.applyPostureDamage === 'function') {
        t.applyPostureDamage(effPosture, effects);
      }
    }
    player.onAttackHitEnemy(effects);
    tryApplyAilmentsOnHit(t, res?.finalDamage ?? dmg, ['em'], subMod.ailmentChanceAddPct || 0);
    if (!isEcho) {
      spawnGunShrapnel(t, dmg, ['em']);
      triggerModSplit(t, res?.finalDamage ?? dmg, ['em'], subMod);
    }
  }
  return true;
}

function processPlayerPendingActions() {
  const actions = player.consumePendingActions();
  for (const act of actions) {
    if (act.kind === 'boomerang_saber') {
      playerProjectiles.push(
        new BoomerangSaberProjectile(act.x, act.y, act.angle, act.damage, act.maxDist, act.speedMult)
      );
    } else if (act.kind === 'light_wave') {
      playerProjectiles.push(
        new LightWaveProjectile(act.x, act.y, act.angle, act.damage, act.range)
      );
    } else if (act.kind === 'spawn_tornado') {
      const dmgPerTick = player.getEffectiveSaberDamage() * 0.42;
      const tickSpan = 0.28 / Math.max(0.25, player.meleeSpeedMult);
      // 同時竜巻数の上限を設けて高ランク乱戦時の負荷暴走を防止（古い竜巻から置き換え）
      if (hazards.length >= 6) hazards.shift();
      hazards.push(new TornadoHazard(act.x, act.y, player.saberRange * 0.72, dmgPerTick, tickSpan, 3.2));
      effects.spawnFloatingText(act.x, act.y - 32, 'TORNADO!', '#6ef7ff', 1.05, 0.6);
    } else if (act.kind === 'guard_explosion') {
      triggerPostureExplosion(act.x, act.y, 175, 22, '#ff9f43', 'GUARD BLAST!');
    } else if (act.kind === 'parry_explosion') {
      triggerPostureExplosion(act.x, act.y, 195, 30, '#ffe066', 'PARRY BLAST!');
    } else if (act.kind === 'fire_gun') {
      // ライフル：ロックオンやカーソルに関係なく最も近い敵を自動狙撃！
      const nearest = findNearestEnemy();
      if (!nearest) continue;

      const slot = act.slot || 1;
      player.consumeSubAmmo(1, effects, slot);
      if (slot === 2) player.sub2FireCooldown = act.fireCooldown || 0.11;
      else player.subFireCooldown = act.fireCooldown || 0.11;

      const aimAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
      const sideOff = slot === 2 ? 0.22 : 0;
      const muzzleX = player.x + Math.cos(aimAngle + sideOff) * (player.radius + 8);
      const muzzleY = player.y + Math.sin(aimAngle + sideOff) * (player.radius + 8);

      const subMod = act.modStats || (slot === 2 ? getSubModStats2() : getSubModStats());
      let dmg = calculateDamage(activeSkillStats, act.config.damage, {
        weaponCategory: 'gun',
        subCategory: 'rifle',
        damageTypes: ['physical'],
        masterCharges: player.masterCharges,
      });
      dmg *= subMod.damageMore || 1;

      const bulletSpeed =
        evalBucket(act.config.bulletSpeed || 980, activeSkillStats?.rifleBulletSpeed, 300) *
        (subMod.bulletSpeedMore || 1);
      const maxAge =
        (act.config.bulletLifetime || 1.8) *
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

      for (let k = 0; k < count; k++) {
        const fan = count > 1 ? (k - (count - 1) / 2) * 0.085 : 0;
        const spread = (Math.random() - 0.5) * 0.04;
        playerProjectiles.push(
          new PlayerGunBullet(muzzleX, muzzleY, aimAngle + spread + fan, dmg, {
            speed: bulletSpeed,
            maxAge,
            radius: bulletRad,
            pierce: Boolean((activeSkillStats && activeSkillStats.riflePierce) || subMod.pierce),
            postureDamage: effPosture,
            ailmentBonusPct: subMod.ailmentChanceAddPct || 0,
          })
        );
      }
      effects.audio.playGunFire();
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
      if (slot === 2) player.sub2FireCooldown = act.fireCooldown || 0.35;
      else player.subFireCooldown = act.fireCooldown || 0.35;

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

      for (let idx = 0; idx < totalSalvo; idx++) {
        // 敵が1体なら全弾（5発＋追加分）同じ敵をロックオン！複数体なら均等割り当て
        const target = candidates[idx % candidates.length].t;
        const fan = (idx - (totalSalvo - 1) / 2) * 0.32;
        playerProjectiles.push(
          new PlayerMissile(player.x, player.y, player.angle + fan, target, dmg, {
            turnRate,
            blastRadius,
            postureDamage: effPosture,
          })
        );
      }
      effects.playMissileLaunch(player.x, player.y, player.angle);
    } else if (act.kind === 'fire_pulse') {
      // パルス：機銃カテゴリ + 電磁ダメージ（範囲内に敵がいれば自動発射 + MOD反映・枠1/枠2対応）
      const slot = act.slot || 1;
      const subMod = act.modStats || (slot === 2 ? getSubModStats2() : getSubModStats());
      const fired = triggerPulseWave(act.x, act.y, act.config, false, subMod);
      if (!fired) continue;

      player.consumeSubAmmo(1, effects, slot);
      if (slot === 2) player.sub2FireCooldown = act.fireCooldown || 0.55;
      else player.subFireCooldown = act.fireCooldown || 0.55;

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
  }
}

/**
 * パリィされたミサイルの誘爆処理：
 * ・周囲のミサイルへ遅延付きで連鎖誘爆を伝播
 * ・爆発範囲にボス本体がいればライフ＆体幹にダメージ
 */
function detonateMissile(missile) {
  missile.alive = false;
  effects.playMissileChainExplosion(
    missile.x,
    missile.y,
    missile.chainDepth,
    MISSILE_CONFIG.blastBossRadius
  );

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
  const detonateDmg = calculateDamage(activeSkillStats, MISSILE_CONFIG.chainBossHpDamage, {
    weaponCategory: 'detonatedMissile',
    damageTypes: ['explosive'],
    masterCharges: player.masterCharges,
  });

  if (stagePhase === 'boss_fight' && boss.hp > 0) {
    for (const bu of getBossUnits()) {
      const distToBoss = Math.hypot(bu.x - missile.x, bu.y - missile.y);
      if (distToBoss <= MISSILE_CONFIG.blastBossRadius + bu.radius) {
        const res = bu.takeDamage(
          detonateDmg,
          MISSILE_CONFIG.chainBossPostureDamage,
          effects,
          false
        );
        tryApplyAilmentsOnHit(bu, res.finalDamage ?? detonateDmg, ['explosive']);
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
          tryApplyAilmentsOnHit(m, res.finalDamage ?? detonateDmg, ['explosive']);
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
      else tryApplyAilmentsOnHit(destructibleTarget, res.finalDamage ?? detonateDmg, ['explosive']);
    }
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

  // 2. キーボード・マウス ＋ ゲームパッド入力の統合
  const keyMoveX = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const keyMoveY = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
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

  const keySubHeld = keys.has('KeyQ') || keys.has('KeyF');
  const frameInput = {
    moveX,
    moveY,
    mouseX: inputState.mouseX,
    mouseY: inputState.mouseY,
    aimX,
    aimY,
    dodgePressed: inputState.dodgePressed || padInput.dodgePressed,
    saberPressed: inputState.saberPressed || padInput.saberPressed,
    saberHeld: inputState.saberHeld || padInput.saberHeld,
    shieldPressed: inputState.shieldPressed || padInput.shieldPressed,
    shieldHeld: inputState.shieldHeld || padInput.shieldHeld,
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
  player.update(dt, frameInput, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, effects);
  processPlayerPendingActions();

  // 4. ステージフェーズごとの敵更新
  if (stagePhase === 'mobs') {
    mobSpawnTimer -= dt;
    const aliveCount = mobs.filter((m) => m.alive).length;
    const extra = activeDiffScaling ? activeDiffScaling.extraConcurrentMobs : 0;
    const intervalScale = activeDiffScaling ? activeDiffScaling.spawnIntervalScale : 1;
    const burst = activeDiffScaling ? activeDiffScaling.spawnBurstCount : 1;

    const spawnBurst = (count) => {
      for (let k = 0; k < count; k++) spawnMob();
    };

    if (isAnnihilationMission(currentMission)) {
      // M1（殲滅）：同時湧き上限なし・ランクに応じて湧き頻度＆同時数大幅アップ
      if (mobSpawnTimer <= 0 && stageProgress < 100) {
        spawnBurst(burst);
        mobSpawnTimer = Math.max(0.28, 1.55 * intervalScale);
      }
    } else if (isDestructionMission(currentMission)) {
      // M4（破壊）：雑魚A〜C妨害スポーン＋破壊ターゲット5基
      const m4Cap = GAME_CONFIG.maxConcurrentMobs + extra;
      if ((aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < m4Cap)) && targetsDestroyed < TARGETS_GOAL) {
        spawnBurst(burst);
        mobSpawnTimer = Math.max(0.32, (1.6 + Math.random() * 0.7) * intervalScale);
      }
      if (!destructibleTarget && targetsDestroyed < TARGETS_GOAL) {
        targetRespawnTimer -= dt;
        if (targetRespawnTimer <= 0) {
          spawnDestructibleTarget();
        }
      }
    } else if (isSurvivalMission(currentMission)) {
      // M7（耐久）：四方画面外から弾丸＋雑魚A〜Cが出現する中で30秒間耐久
      updateSurvivalBarrage(dt);
      const m7Cap = GAME_CONFIG.maxConcurrentMobs + extra;
      if (aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < m7Cap)) {
        spawnBurst(burst);
        mobSpawnTimer = Math.max(0.32, (1.65 + Math.random() * 0.65) * intervalScale);
      }
    } else if (isCaptureMission(currentMission)) {
      // M9（占領）：円形エリア内を一定時間占領（2か所）＋雑魚A〜C妨害スポーン
      updateCaptureMission(dt);
      const m9Cap = GAME_CONFIG.maxConcurrentMobs + extra;
      if ((aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < m9Cap)) && zonesCaptured < CAPTURE_GOAL) {
        spawnBurst(burst);
        mobSpawnTimer = Math.max(0.32, (1.6 + Math.random() * 0.7) * intervalScale);
      }
    } else {
      const waveCap = GAME_CONFIG.maxConcurrentMobs + extra;
      if ((aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < waveCap)) && stageProgress < 100) {
        spawnBurst(burst);
        mobSpawnTimer = Math.max(
          0.3,
          (GAME_CONFIG.mobSpawnIntervalMin +
            Math.random() * (GAME_CONFIG.mobSpawnIntervalMax - GAME_CONFIG.mobSpawnIntervalMin)) *
            intervalScale
        );
      }
    }

    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      m.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
      if (m.alive) {
        resolveBodySeparationWith(m, false);
      } else {
        mobs.splice(i, 1);
      }
    }
    if (destructibleTarget && destructibleTarget.alive) {
      destructibleTarget.update(dt);
      resolveBodySeparationWith(destructibleTarget, true);
    }
  } else if (stagePhase === 'boss_warning') {
    bossWarningTimer -= dt;
    if (bossWarningTimer <= 0) {
      stagePhase = 'boss_entering';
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
    for (const bu of getBossUnits()) resolveBodySeparationWith(bu, true);
    if (boss.state !== 'entering') {
      stagePhase = 'boss_fight';
    }
  } else if (stagePhase === 'boss_fight') {
    boss.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
    for (const bu of getBossUnits()) resolveBodySeparationWith(bu, true);
  }

  // 5. プレイヤー斬撃 vs 全アクティブ敵
  const rollMeleeCrit = (baseDmg, target, hitAngle) => {
    let dmg = baseDmg;
    let isCrit = false;
    if (player.meleeDoubleChancePct > 0 && Math.random() * 100 < player.meleeDoubleChancePct) {
      dmg *= 2;
      isCrit = true;
      effects.spawnFloatingText(target.x, target.y - target.radius - 22, 'CRIT x2!', '#ffe066', 1.25, 0.7);
      effects.spawnSparks(target.x, target.y, 12, {
        color: '#ffe066',
        secondaryColor: '#ffffff',
        speedMin: 160,
        speedMax: 420,
        angle: hitAngle,
        spread: Math.PI * 1.4,
        lifeMin: 0.14,
        lifeMax: 0.28,
        length: 14,
        width: 2.6,
      });
    }
    return { dmg, isCrit };
  };

  const saberBoxes = player.getActiveSaberHitboxes();
  if (saberBoxes.length > 0) {
    const mainMod = getMainModStats();
    const effSaberPosture = SABER_SPEC.postureDamage * (mainMod.postureMore || 1);
    for (const saber of saberBoxes) {
      if (stagePhase === 'mobs') {
        for (let i = mobs.length - 1; i >= 0; i--) {
          const m = mobs[i];
          if (!m.alive || m.lastHitSaberSwingId === saber.swingId) continue;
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
            m.lastHitSaberSwingId = saber.swingId;
            const rolled = rollMeleeCrit(saber.damage, m, saber.angle);
            const res = m.takeDamage(rolled.dmg, effects, true);
            player.onMeleeHitTarget(res.finalDamage ?? rolled.dmg, m.x, m.y, effects);
            player.onAttackHitEnemy(effects);
            tryApplyAilmentsOnHit(m, res.finalDamage ?? rolled.dmg, ['physical'], mainMod.ailmentChanceAddPct || 0);
            triggerModSplit(m, res.finalDamage ?? rolled.dmg, ['physical'], mainMod);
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
          destructibleTarget.lastHitSaberSwingId !== saber.swingId &&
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
          destructibleTarget.lastHitSaberSwingId = saber.swingId;
          const rolled = rollMeleeCrit(saber.damage, destructibleTarget, saber.angle);
          const res = destructibleTarget.takeDamage(rolled.dmg, effects);
          player.onMeleeHitTarget(res.finalDamage ?? rolled.dmg, destructibleTarget.x, destructibleTarget.y, effects);
          player.onAttackHitEnemy(effects);
          tryApplyAilmentsOnHit(destructibleTarget, res.finalDamage ?? rolled.dmg, ['physical'], mainMod.ailmentChanceAddPct || 0);
          triggerModSplit(destructibleTarget, res.finalDamage ?? rolled.dmg, ['physical'], mainMod);
          triggerHitstop(GAME_CONFIG.hitstopSaberHit);
          if (res.defeated) onTargetDestroyed(destructibleTarget);
        }
      } else if (stagePhase === 'boss_fight') {
        for (const bu of getBossUnits()) {
          if (bu.lastHitSaberSwingId === saber.swingId) continue;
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
            bu.lastHitSaberSwingId = saber.swingId;
            const rolled = rollMeleeCrit(saber.damage, bu, saber.angle);
            const res = bu.takeDamage(rolled.dmg, effSaberPosture, effects, true);
            player.onMeleeHitTarget(res.finalDamage ?? rolled.dmg, bu.x, bu.y, effects);
            player.onAttackHitEnemy(effects);
            tryApplyAilmentsOnHit(bu, res.finalDamage ?? rolled.dmg, ['physical'], mainMod.ailmentChanceAddPct || 0);
            triggerModSplit(bu, res.finalDamage ?? rolled.dmg, ['physical'], mainMod);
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
    damageTypes = ['physical']
  ) => {
    const rolled = isMelee ? rollMeleeCrit(dmg, target, player.angle) : { dmg, isCrit: false };
    let res;
    if (isBossEntity(target)) {
      res = target.takeDamage(rolled.dmg, postureChip, effects, isMeleeBreak);
      if (res.broke) stats.breaks += 1;
    } else if (target === destructibleTarget) {
      res = destructibleTarget.takeDamage(rolled.dmg, effects);
      if (res.defeated) onTargetDestroyed(destructibleTarget);
    } else {
      res = target.takeDamage(rolled.dmg, effects, isMeleeBreak);
      if (res.defeated) {
        const idx = mobs.indexOf(target);
        if (idx >= 0) mobs.splice(idx, 1);
        onMobDefeated(target);
      }
    }
    if (isMelee) {
      player.onMeleeHitTarget(res.finalDamage ?? rolled.dmg, target.x, target.y, effects);
    }
    player.onAttackHitEnemy(effects);
    tryApplyAilmentsOnHit(target, res.finalDamage ?? rolled.dmg, damageTypes);
    return res;
  };

  for (let i = playerProjectiles.length - 1; i >= 0; i--) {
    const p = playerProjectiles[i];
    if (p.kind === 'boomerang_saber') {
      p.update(dt, player.x, player.y);
      if (!p.alive) {
        playerProjectiles.splice(i, 1);
        continue;
      }
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (!p.hasHit(t) && p.hitsCircle(t.x, t.y, t.radius)) {
          p.markHit(t);
          applyProjectileHit(t, p.damage, true, SABER_SPEC.postureDamage, true, ['physical']);
        }
      }
    } else if (p.kind === 'light_wave') {
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (!p.alive) {
        playerProjectiles.splice(i, 1);
        continue;
      }
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (!p.hitEntities.has(t) && p.hitsCircle(t.x, t.y, t.radius)) {
          p.hitEntities.add(t);
          applyProjectileHit(t, p.damage, true, 1.5, true, ['physical']);
        }
      }
    } else if (p.kind === 'player_gun') {
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (!p.alive) {
        playerProjectiles.splice(i, 1);
        continue;
      }
      const subMod = getSubModStats();
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (p.hitEntities.has(t)) continue;
        if (p.hitsCircle(t.x, t.y, t.radius)) {
          p.hitEntities.add(t);
          const gunDTypes = p.damageTypes || ['physical'];
          const res = applyProjectileHit(t, p.damage, false, p.postureDamage ?? 0.8, false, gunDTypes);
          if (!p.isShrapnel && !p.isSplitChild) {
            spawnGunShrapnel(t, p.damage, gunDTypes);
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
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, findNearestEnemy());
      if (!p.alive) {
        playerProjectiles.splice(i, 1);
        continue;
      }
      const subMod = getSubModStats();
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (p.ignoreEntity && t === p.ignoreEntity && p.age < 0.18) continue;
        if (p.hitsCircle(t.x, t.y, t.radius)) {
          p.alive = false;
          effects.spawnRing(p.x, p.y, 10, p.blastRadius, p.isSubMissile ? '#ffb347' : '#38d9ff', 4, 0.22);
          effects.audio.playMissileChainExplosion(0);
          for (const st of getTargetableEnemies()) {
            if (Math.hypot(st.x - p.x, st.y - p.y) <= p.blastRadius + st.radius) {
              applyProjectileHit(st, p.damage, false, p.postureDamage ?? 4.0, false, ['explosive']);
            }
          }
          if (!p.isSubMissile) {
            spawnGunShrapnel(t, p.damage, ['explosive']);
            triggerModSplit(t, p.damage, ['explosive'], subMod);
            // CL-14-03: ミサイルヒット時、元のミサイルの5%ダメージの小ミサイル4発発射
            if (activeSkillStats && activeSkillStats.missileClusterSplit) {
              const subDmg = p.damage * 0.05;
              const subTurn = evalBucket(6.2, activeSkillStats?.missileHoming, 2.0);
              for (let k = 0; k < 4; k++) {
                const a = p.angle + Math.PI * 0.25 + (k * Math.PI) / 2;
                playerProjectiles.push(
                  new PlayerMissile(p.x, p.y, a, findNearestEnemy(), subDmg, {
                    isSubMissile: true,
                    turnRate: subTurn,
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
    if (!p.alive) playerProjectiles.splice(i, 1);
  }

  // 5c. 竜巻ハザード（CL-26-05）更新（高ランク乱戦時の負荷を抑えるため大量同時ヒット時の過剰FXを間引き）
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    const shouldTick = h.update(dt);
    if (!h.alive) {
      hazards.splice(i, 1);
      continue;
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
          let res;
          if (fxBudget > 0) {
            fxBudget -= 1;
            res = applyProjectileHit(t, h.damage, false, 1.5, true);
          } else {
            const isBoss = isBossEntity(t);
            res = NS.enemyHelpers.applySmoothDotDamage(t, h.damage, 1.5, effects, isBoss);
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
            tryApplyAilmentsOnHit(t, res.finalDamage ?? h.damage, ['physical']);
          }
          // 竜巻は近接ダメージなのでライフ吸収は適用（3連カウントの無限連鎖は防ぐ）
          if (player.meleeLeechPct > 0 && res && res.finalDamage > 0 && player.hp > 0) {
            player.hp = Math.min(player.maxHp, player.hp + res.finalDamage * (player.meleeLeechPct / 100));
          }
        }
      }
    }
  }

  // 5d. 熱エリア（ビーム）ダメージ＆急速減衰、パルス遅延再発生、敵状態異常更新
  updateHeatAreasAndDamage(dt);
  for (let i = delayedPulses.length - 1; i >= 0; i--) {
    delayedPulses[i].timer -= dt;
    if (delayedPulses[i].timer <= 0) {
      const dp = delayedPulses.splice(i, 1)[0];
      triggerPulseWave(player.x, player.y, dp.config, true, dp.modStats || null);
    }
  }
  updateEnemyAilments(dt);
  processPlayerPendingActions();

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

  // 7. 弾丸・ミサイル更新＆当たり判定
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (b.kind === 'missile') {
      const mStatus = b.update(dt, player.x, player.y, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (mStatus === 'explode') {
        detonateMissile(b);
      }
      if (!b.alive) {
        bullets.splice(i, 1);
        continue;
      }
      if (b.detonating) {
        continue;
      }

      const angleToMissile = Math.atan2(b.y - player.y, b.x - player.x);
      const hitShieldZone =
        player.isShieldActive() &&
        player.isAngleInShield(angleToMissile) &&
        b.hitsCircle(player.x, player.y, PLAYER_CONFIG.shieldDrawRadius);
      const hitBodyZone = b.hitsCircle(player.x, player.y, player.radius);

      if (hitShieldZone || hitBodyZone) {
        const res = player.resolveIncomingAttack(b.x, b.y, b.damage, 'bullet', effects);
        if (res.outcome === 'parry') {
          // ミサイルをパリィ → 即座に誘爆し、周囲のミサイルへ連鎖爆発！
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
          triggerHitstop(GAME_CONFIG.hitstopParryBullet);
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
          effects.playHitPlayer(player.x, player.y);
          triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
        }
      }

      if (!b.alive) {
        bullets.splice(i, 1);
      }
      continue;
    }

    b.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
    if (!b.alive) {
      bullets.splice(i, 1);
      continue;
    }

    if (b.owner === 'enemy') {
      const angleToBullet = Math.atan2(b.y - player.y, b.x - player.x);
      const hitShieldZone =
        player.isShieldActive() &&
        player.isAngleInShield(angleToBullet) &&
        b.hitsCircle(player.x, player.y, PLAYER_CONFIG.shieldDrawRadius);
      const hitBodyZone = b.hitsCircle(player.x, player.y, player.radius);

      if (hitShieldZone || hitBodyZone) {
        const res = player.resolveIncomingAttack(b.x, b.y, b.damage, 'bullet', effects);
        if (res.outcome === 'parry') {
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
          triggerHitstop(GAME_CONFIG.hitstopParryBullet);
        } else if (res.outcome === 'guard') {
          b.alive = false;
          effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
        } else if (res.outcome === 'guard_break') {
          b.alive = false;
          triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
        } else if (res.outcome === 'hit') {
          b.alive = false;
          effects.playHitPlayer(player.x, player.y);
          triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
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
            triggerHitstop(GAME_CONFIG.hitstopSaberHit);
            if (res.defeated) {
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
            triggerHitstop(
              res.isBreakCrit || res.executed ? GAME_CONFIG.hitstopSaberBreakHit : GAME_CONFIG.hitstopSaberHit
            );
            break;
          }
        }
      }
    }

    if (!b.alive) {
      bullets.splice(i, 1);
    }
  }

  // 防御爆発・パリィ爆発などの保留アクションを即実行
  processPlayerPendingActions();

  // 8. 勝敗判定（カカシ機体テスト中は倒れず自動復帰）
  if (isTrainingMode) {
    if (player.hp <= 0) {
      player.hp = player.maxHp;
      effects.playHeal(player.x, player.y, player.maxHp);
      effects.spawnFloatingText(player.x, player.y - 40, 'TRAINING REVIVE', '#4ade80', 1.1, 0.8);
    }
  } else if (stagePhase === 'boss_fight' && boss.hp <= 0) {
    grantDefeatRewards('boss', boss.x, boss.y);
    finishGame('victory');
  } else if (player.hp <= 0) {
    finishGame('defeat');
  }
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

  if (gameState === 'base') return;

  // 上部HUD：雑魚進行ゲージ vs ボスHUD
  const showBossHud = stagePhase === 'boss_entering' || stagePhase === 'boss_fight';
  ui.progressHud.classList.toggle('hidden', showBossHud);
  ui.bossHud.classList.toggle('hidden', !showBossHud);

  if (!showBossHud) {
    const pct = Math.min(100, Math.round(stageProgress));
    ui.stageProgressFill.style.width = `${pct}%`;
    ui.stageProgressFill.classList.toggle('full', stagePhase === 'boss_warning');
    if (stagePhase === 'boss_warning') {
      ui.stageProgressText.textContent =
        currentMission === 11 ? '100% - ★ FINAL BOSS APPROACHING! ★' : '100% - BOSS APPROACHING!';
    } else if (isSurvivalMission(currentMission)) {
      const rem = Math.max(0, SURVIVAL_DURATION - survivalElapsed);
      ui.stageProgressText.textContent = `残り ${rem.toFixed(1)}s / 30s (${pct}%)`;
    } else if (isCaptureMission(currentMission)) {
      ui.stageProgressText.textContent = `占領 ${zonesCaptured}/${CAPTURE_GOAL} (${pct}%)`;
    } else if (isDestructionMission(currentMission)) {
      ui.stageProgressText.textContent = `破壊 ${targetsDestroyed}/${TARGETS_GOAL} (${pct}%)`;
    } else {
      ui.stageProgressText.textContent = `${pct}%`;
    }
    ui.bossWarningBadge.classList.toggle('hidden', stagePhase !== 'boss_warning');
  } else {
    const enemyHpRatio = Math.max(0, boss.hp / boss.maxHp);
    enemyHpLagRatio += (enemyHpRatio - enemyHpLagRatio) * Math.min(1, dt * 7);
    ui.enemyHpFill.style.width = `${enemyHpRatio * 100}%`;
    ui.enemyHpLag.style.width = `${Math.max(enemyHpRatio, enemyHpLagRatio) * 100}%`;
    ui.enemyHpText.textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;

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
    ui.playerEnergyText.textContent = '0 / 0 (BLOOD MAGIC)';
  } else {
    const energyRatio = player.maxEnergy > 0 ? Math.max(0, player.energy / player.maxEnergy) : 0;
    ui.playerEnergyFill.style.width = `${energyRatio * 100}%`;
    ui.playerEnergyText.textContent = `${Math.floor(player.energy)} / ${player.maxEnergy}`;
  }
  ui.playerEnergyBar.classList.toggle('low-flash', player.lowEnergyFlashTimer > 0);
  ui.playerEnergyBar.classList.toggle('guard-broken', player.guardBreakTimer > 0);

  // 機銃（自動発射・SM-67二丁対応）HUD＆達人/覇者/鉄人/焼却者チャージHUD＆経験値バー
  if (ui.subweaponHud) {
    const fmtSlot = (eq, ammo, maxAmmo, reloadT) => {
      if (!eq) return 'なし';
      if (reloadT > 0) return `${eq.shortName} R:${reloadT.toFixed(1)}s`;
      return maxAmmo > 0 ? `${eq.shortName} ${ammo}/${maxAmmo}` : `${eq.shortName} RDY`;
    };
    const eq = player.equippedWeapon;
    const eq2 = player.dualGunOnly ? player.equippedWeapon2 : null;
    if (player.dualGunOnly) {
      const s1 = fmtSlot(eq, player.subAmmo, player.subMaxAmmo, player.subReloadTimer);
      const s2 = fmtSlot(eq2, player.sub2Ammo, player.sub2MaxAmmo, player.sub2ReloadTimer);
      ui.subweaponHud.textContent = `機銃1: ${s1} | 機銃2: ${s2}`;
      ui.subweaponHud.className = eq || eq2 ? 'focus-badge active' : 'focus-badge';
    } else if (!eq) {
      ui.subweaponHud.textContent = '機銃(自動): なし';
      ui.subweaponHud.className = 'focus-badge';
    } else if (player.subReloadTimer > 0) {
      ui.subweaponHud.textContent = `機銃: ${eq.shortName} RELOAD ${player.subReloadTimer.toFixed(1)}s`;
      ui.subweaponHud.className = 'focus-badge';
    } else if (player.subMaxAmmo > 0) {
      ui.subweaponHud.textContent = `機銃(自動): ${eq.shortName} ${player.subAmmo}/${player.subMaxAmmo}`;
      ui.subweaponHud.className = 'focus-badge active';
    } else {
      ui.subweaponHud.textContent = `機銃(自動): ${eq.shortName} READY`;
      ui.subweaponHud.className = 'focus-badge active';
    }
  }

  if (ui.masterChargeHud) {
    const showMC = activeSkillStats && (activeSkillStats.masterChargeEnabled || activeSkillStats.chargeSyncKeystone);
    ui.masterChargeHud.classList.toggle('hidden', !showMC);
    if (showMC) {
      ui.masterChargeHud.textContent = `達人: ${player.masterCharges}/${activeSkillStats.masterChargeMax || 3}`;
      ui.masterChargeHud.classList.toggle('active', player.masterCharges > 0);
    }
  }

  if (ui.championChargeHud) {
    const showCC = activeSkillStats && (activeSkillStats.championChargeEnabled || activeSkillStats.chargeSyncKeystone);
    ui.championChargeHud.classList.toggle('hidden', !showCC);
    if (showCC) {
      const rem = player.championCharges > 0 ? ` (${player.championChargeTimer.toFixed(1)}s)` : '';
      ui.championChargeHud.textContent = `覇者: ${player.championCharges}/${activeSkillStats.championChargeMax || 3}${rem}`;
      ui.championChargeHud.classList.toggle('active', player.championCharges > 0);
    }
  }

  if (ui.ironChargeHud) {
    const showIC = activeSkillStats && (activeSkillStats.ironChargeEnabled || activeSkillStats.chargeSyncKeystone);
    ui.ironChargeHud.classList.toggle('hidden', !showIC);
    if (showIC) {
      ui.ironChargeHud.textContent = `鉄人: ${player.ironCharges}/${activeSkillStats.ironChargeMax || 3}`;
      ui.ironChargeHud.classList.toggle('active', player.ironCharges > 0);
    }
  }

  if (ui.incineratorHud) {
    const showInc = activeSkillStats && activeSkillStats.incineratorKeystone;
    ui.incineratorHud.classList.toggle('hidden', !showInc);
    if (showInc) {
      const bonus = player.incineratorStacks * 2;
      ui.incineratorHud.textContent = `焼却者: ${player.incineratorStacks} (+${bonus}%)`;
      ui.incineratorHud.classList.toggle('active', player.incineratorStacks > 0);
    }
  }

  if (ui.xpBarFill && ui.xpBarText) {
    const xpPct = Math.round(progression.getXpRatio() * 100);
    ui.xpBarFill.style.width = `${xpPct}%`;
    const req = progression.getXpToNext();
    const xpStr = progression.level >= 100 ? 'MAX LEVEL' : `${progression.xp} / ${req} (${xpPct}%)`;
    ui.xpBarText.textContent = `LV.${progression.level}  |  EXP ${xpStr}`;
  }
  if (ui.hudMoneyText) {
    ui.hudMoneyText.textContent = `$${progression.money.toLocaleString()}`;
  }

  // カカシ機体テストHUDのDPS数値リアルタイム更新
  if (isTrainingMode && boss instanceof TrainingDummy) {
    const m = boss.getMetrics();
    if (ui.trainingLifeDps) ui.trainingLifeDps.textContent = m.curLifeDps.toFixed(1);
    if (ui.trainingLifeSub) ui.trainingLifeSub.textContent = `Peak ${m.peakLifeDps.toFixed(1)} / 計 ${Math.round(m.totalLifeDamage).toLocaleString()}`;
    if (ui.trainingPostureDps) ui.trainingPostureDps.textContent = m.curPostureDps.toFixed(1);
    if (ui.trainingPostureSub) ui.trainingPostureSub.textContent = `Peak ${m.peakPostureDps.toFixed(1)} / 計 ${Math.round(m.totalPostureDamage).toLocaleString()}`;
    if (ui.trainingBreakCount) ui.trainingBreakCount.textContent = `BREAK: ${m.breakCount}`;
  }

  // フォーカス表示
  ui.focusBadge.classList.toggle('active', focusMode);
  ui.focusBadge.textContent = focusMode ? 'FOCUS LOCK [T / R3]' : 'FOCUS [T / R3]';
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
function drawArenaBackground() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;

  ctx.fillStyle = '#0b0f18';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(72, 110, 155, 0.11)';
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

  ctx.strokeStyle = 'rgba(76, 232, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 220, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(92, 160, 220, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);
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
  eventBanners.forEach((b, idx) => {
    const fadeIn = Math.min(1, (b.maxTimer - b.timer) / 0.18);
    const fadeOut = Math.min(1, b.timer / 0.45);
    const alpha = fadeIn * fadeOut;
    const y = 34 + idx * 54;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 420;
    const bh = 44;
    const bx = (w - bw) * 0.5;
    ctx.fillStyle = 'rgba(10, 16, 28, 0.88)';
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx, y, bw, bh, 9) : ctx.rect(bx, y, bw, bh);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = b.color;
    ctx.fillText(b.title, w * 0.5, y + 15);
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#e2f1ff';
    ctx.fillText(b.sub, w * 0.5, y + 32);
    ctx.restore();
  });
}

function drawBossWarningBanner() {
  if (stagePhase !== 'boss_warning') return;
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
    currentMission === 11
      ? 'WARNING  //  ★ FINAL BOSS APPROACHING ★'
      : 'WARNING  //  BOSS APPROACHING',
    w * 0.5,
    h * 0.5
  );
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

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = focusMode && lockedTarget ? 0.3 : 0.9;
  ctx.strokeStyle = player.isParrying() ? '#ffffff' : 'rgba(110, 247, 255, 0.85)';
  ctx.lineWidth = 1.8;

  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();

  const len = 5;
  const gap = 12;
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
  ctx.restore();
}

function render() {
  if (gameState === 'base') return;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;

  ctx.save();
  const shake = effects.getShakeOffset();
  ctx.translate(shake.x, shake.y);

  drawArenaBackground();

  // M9（占領）エリア描画
  drawCaptureZone(ctx);

  // 竜巻などの設置ハザード描画
  for (const h of hazards) {
    h.draw(ctx);
  }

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
          ctx.fillText(`x${count}`, tgt.x, tgt.y - r - 6);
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
  }

  drawEnemyHeatEffects(ctx);
  drawEnemyAilments(ctx);
  drawFocusLockOn(lockedTarget);
  player.draw(ctx);

  for (const b of bullets) {
    b.draw(ctx);
  }
  for (const p of playerProjectiles) {
    p.draw(ctx);
  }

  effects.drawWorld(ctx);
  drawReticle();
  ctx.restore();

  drawFocusEdgeLightUp();
  drawEventBanners();
  drawBossWarningBanner();
  effects.drawOverlay(ctx, w, h);
}

// ============================================================
// メインループ
// ============================================================
let lastTimestamp = performance.now();

function loop(now) {
  const dt = Math.min(GAME_CONFIG.maxDeltaTime, Math.max(0, (now - lastTimestamp) / 1000));
  lastTimestamp = now;

  const padInput = pollGamepad();

  if (
    gameState === 'playing' &&
    !skillTreeUI.isTestModalOpen &&
    !skillTreeUI.isOpen &&
    !isShopOpen &&
    !isGarageOpen &&
    !isModModalOpen &&
    !endgameUI?.hasAnyOpenModal()
  ) {
    for (let i = eventBanners.length - 1; i >= 0; i--) {
      eventBanners[i].timer -= dt;
      if (eventBanners[i].timer <= 0) eventBanners.splice(i, 1);
    }
    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
      effects.update(dt, true);
    } else {
      updateCombat(dt, padInput);
      effects.update(dt, false);
    }
  } else if (gameState === 'victory' || gameState === 'defeat') {
    endScreenTimer += dt;
    effects.update(dt, false);
  }

  updateHUD(dt);
  render();
  requestAnimationFrame(loop);
}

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
};
goToBase();
requestAnimationFrame(loop);
})(window.DanmakuProto = window.DanmakuProto || {});
