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

  pauseMenuModal: document.getElementById('pause-menu-modal'),
  pauseMenuKicker: document.getElementById('pause-menu-kicker'),
  pauseMenuTitle: document.getElementById('pause-menu-title'),
  btnPauseClose: document.getElementById('btn-pause-close'),
  btnPauseResume: document.getElementById('btn-pause-resume'),
  btnPauseRetry: document.getElementById('btn-pause-retry'),
  btnPauseBase: document.getElementById('btn-pause-base'),
  btnPauseToggleSe: document.getElementById('btn-pause-toggle-se'),
  btnPauseToggleShake: document.getElementById('btn-pause-toggle-shake'),
  btnPauseToggleAutoSellMod: document.getElementById('btn-pause-toggle-autosell-mod'),
  inputPauseAutoSellModKeep: document.getElementById('input-pause-autosell-mod-keep'),
  btnPauseRunAutoSellMod: document.getElementById('btn-pause-run-autosell-mod'),
  btnPauseOpenTest: document.getElementById('btn-pause-open-test'),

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
let isControlsModalOpen = false;
let pendingKeyTutorialOnBase = false;
let pendingPatchTutorialOnBase = false;
let modSellMode = false;
let modSelectedSellUids = new Set();

const SETTINGS_SAVE_KEY = 'danmaku_proto_settings_v1';
const userSettings = {
  autoSellDupModEnabled: false,
  autoSellDupModKeep: 2,
};
function loadUserSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (typeof s.audioEnabled === 'boolean') effects.audio.enabled = s.audioEnabled;
    if (typeof s.shakeEnabled === 'boolean' && NS.EFFECT_CONFIG) NS.EFFECT_CONFIG.shakeEnabled = s.shakeEnabled;
    if (typeof s.autoSellDupModEnabled === 'boolean') userSettings.autoSellDupModEnabled = s.autoSellDupModEnabled;
    if (Number.isFinite(Number(s.autoSellDupModKeep))) {
      userSettings.autoSellDupModKeep = Math.max(1, Math.min(99, Math.floor(Number(s.autoSellDupModKeep))));
    }
  } catch {
    // ignore
  }
}
function saveUserSettings() {
  try {
    localStorage.setItem(
      SETTINGS_SAVE_KEY,
      JSON.stringify({
        audioEnabled: Boolean(effects.audio.enabled),
        shakeEnabled: Boolean(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.shakeEnabled),
        autoSellDupModEnabled: Boolean(userSettings.autoSellDupModEnabled),
        autoSellDupModKeep: Math.max(1, Math.min(99, Math.floor(Number(userSettings.autoSellDupModKeep) || 2))),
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

  if (isDualGun) {
    if (noGun) return { mainSpec: SABER_SPEC, subSpec1: null, subSpec2: null };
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
    !noGun && w2Item && w2Item.slot === 'weapon2' ? endgame.getEffectiveWeaponSpec(w2Item) : null;
  return { mainSpec, subSpec1, subSpec2: null };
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
    playEnemyBreak(x, y) {
      if (breakFxLeft > 0) {
        breakFxLeft -= 1;
        effects.playEnemyBreak(x, y);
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
  // SM-191: 敵をブレイクさせたとき、その敵に現在与えている熱ダメージの2秒分を即座に爆発ダメージとして与える
  if (
    brokenEntity &&
    activeSkillStats &&
    activeSkillStats.breakHeatDetonateSec > 0 &&
    brokenEntity.heatBurn &&
    brokenEntity.heatBurn.dps > 0.5
  ) {
    const burstDmg = brokenEntity.heatBurn.dps * activeSkillStats.breakHeatDetonateSec;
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
        brokenCount > 0 ? `BREAK WAVE! x${brokenCount}` : 'BREAK WAVE!',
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
let mirages = []; // CL-57-03: 回避ミラージュ（最大2体・4秒持続・ダメージ60%低下）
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
  getPlayerLevel: () => progression.level,
  getMilestoneProgress: () => ({
    milestoneCount: typeof endgame !== 'undefined' && endgame ? endgame.claimedMilestones.size : 0,
    clearedNormalCount: progression && progression.clearedMissions ? progression.clearedMissions.size : 0,
  }),
  getMoney: () => progression.money,
  spendMoney: (amt) => progression.spendMoney(amt),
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

let _syncingDualGun = false;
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
    const { mainSpec, subSpec1, subSpec2 } = getActiveWeaponSpecs();
    player.setEquippedMainWeapon(mainSpec);
    player.setEquippedWeapon(subSpec1);
    player.setEquippedWeapon2(allowDual ? subSpec2 : null);
    player.setWeaponModStats(getMainModStats(), getSubModStats(), getSubModStats2());
    player.hp = Math.min(player.maxHp, Math.max(1, Math.round(player.maxHp * hpRatio)));
    if (!player.bloodMagic) {
      player.energy = Math.min(player.maxEnergy, player.maxEnergy * enRatio);
    }
  }
  refreshBaseProgressionUI();
  if (skillTreeUI.isOpen || skillTreeUI.isTestModalOpen) skillTreeUI.refreshUI();
  if (isGarageOpen && endgameUI) endgameUI.renderGarageModal();
  if (endgameUI && endgameUI.isPatchModalOpen) endgameUI.renderPatchModal();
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
let gameState = 'base'; // 'base' | 'playing' | 'victory' | 'defeat'
let currentMission = 1; // 1 | 2 | 3 | 4
let baseSelection = 1; // 1..4 missions
let stagePhase = 'mobs'; // 'mobs' | 'boss_warning' | 'boss_entering' | 'boss_fight' | 'boss_dying'
let stageProgress = 0; // 0 ~ 100
let mobSpawnTimer = 0;
let bossWarningTimer = 0;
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
    `SURVIVE ${secMark}s! +$${moneyGain.toLocaleString()}`,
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
  effects.spawnFloatingText(x + 14, y - 16, `+$${moneyGain}`, '#ffe066', 0.9, 0.65);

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
      effects.spawnFloatingText(
        x,
        y - 34,
        `+$${pruneRes.totalGold}`,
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
      effects.spawnFloatingText(x, y - 34 - idx * 14, `FILTER +$${modFilterSold.gold}`, '#fcd34d', 0.85, 0.75);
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
      pushEventBanner(`★ MOD: ${dispName} (${mod.cellCount}マス)`, '', '#e879f9');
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
        effects.spawnFloatingText(x, y - 48 - idx * 14, `FILTER +$${eqFilterSold.gold}`, '#fcd34d', 0.85, 0.75);
        return;
      }
      runLoot.equips.push(eq);
      const disp = endgame.getEquipmentDisplayName(eq);
      const isUltra = (eq.affixes?.length || 0) >= 6;
      const col = isUltra ? '#fbbf24' : '#38d9ff';
      effects.spawnRing(x, y, 12, 90, col, 5, 0.45);
      effects.spawnFloatingText(x, y - 56 - idx * 20, `${isUltra ? '★★ ' : ''}EQUIP: ${disp}`, col, 1.15, 1.2);
      pushEventBanner(`${isUltra ? '★★ 6補正 ' : '★ 装備: '}${disp}`, '', col);
      effects.playFocusToggle(true);
    });

    const droppedKeys = endgame.rollKeyDrop(rewardType, currentMission, activeRank);
    droppedKeys.forEach((k, idx) => {
      const keyFilterSold = endgame.tryAutoSellDroppedKey(k, progression);
      if (keyFilterSold.sold) {
        stats.moneyGained += keyFilterSold.gold;
        runLoot.moneyGained += keyFilterSold.gold;
        effects.spawnFloatingText(x, y - 62 - idx * 14, `KEY SELL +$${keyFilterSold.gold}`, '#fcd34d', 0.85, 0.75);
        return;
      }
      runLoot.keys.push(k);
      const disp = endgame.getKeyDisplayName(k);
      effects.spawnRing(x, y, 14, 96, '#c084fc', 5, 0.45);
      effects.spawnFloatingText(x, y - 74 - idx * 20, `🔑 ${disp}`, '#e9d5ff', 1.15, 1.25);
      pushEventBanner(`🔑 KEY: ${disp}`, '', '#c084fc');
      effects.playFocusToggle(true);
    });
  }

  // 3. パッチ（装備クラフト用消費アイテム）ドロップ
  const droppedPatches = endgame.rollPatchDrop(rewardType, activeRank, activeDiffScaling, currentMission);
  droppedPatches.forEach((pId, idx) => {
    runLoot.patches.push(pId);
    const pDef = NS.PATCH_CATALOG && NS.PATCH_CATALOG[pId];
    if (pDef) {
      effects.spawnRing(x, y, 10, 72, pDef.color, 4, 0.36);
      effects.spawnFloatingText(x, y - 48 - idx * 18, `${pDef.icon} ${pDef.name}`, pDef.color, 1.05, 1.05);
      pushEventBanner(`${pDef.icon} ${pDef.name}`, '', pDef.color);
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
      `LEVEL UP! LV.${xpRes.newLevel}`,
      '#ffe066',
      1.3,
      1.3
    );
    pushEventBanner(`★ LEVEL UP!  LV.${xpRes.newLevel}`, `ライフ +${xpRes.hpGained} / +${xpRes.spGained} SP`, '#ffe066');
  }
}

function renderDifficultySelector() {
  if (endgameUI) endgameUI.refreshBaseEndgameUI();
}

const MISSION_ONBOARDING_META = {
  1: {
    unlockLabel: '初回解放: SKILL TREE',
    startTitle: 'M1 // ANNIHILATION',
    startSub: '',
    color: '#d8b4fe',
  },
  2: {
    unlockLabel: '初回解放: GARAGE & MOD',
    startTitle: 'M2 // BOSS: TEST SENTINEL',
    startSub: '',
    color: '#5cf2ff',
  },
  3: {
    unlockLabel: '初回解放: SHOP',
    startTitle: 'M3 // BOSS: MISSILE MAN',
    startSub: '',
    color: '#ffb347',
  },
  4: {
    unlockLabel: '破壊毎にMOD確定',
    startTitle: 'M4 // DESTRUCTION',
    startSub: '',
    color: '#ffe066',
  },
  5: {
    unlockLabel: 'BOSS: HEATER',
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
    btn.classList.toggle('has-inserted-key', Boolean(mKey));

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

    // ミッション別のキー挿入ボタン（大きく＆挿入中がひと目でわかるデザイン）
    const holder = btn.querySelector(`[data-mission-key-holder="${i}"]`);
    if (holder) {
      if (endgameUnlocked) {
        const keyTip = mKey && endgameUI ? escAttr(endgameUI.buildKeyTooltipHtml(mKey)) : 'クリックしてこのミッションにキーを挿入・変更';
        holder.innerHTML = `<span class="mission-key-chip-btn ${mKey ? 'has-key' : ''}" data-open-mission-key="${i}" data-tip-html="${keyTip}">${mKey ? `🔑 Rank ${NS.toRoman(mKey.rank)}` : '＋ キー挿入'}</span>`;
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
          const isInsertedHere = Boolean(mKey && mKey.rank === r);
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
  const totalEquippedModCells = modManager.getTotalEquippedModCells();

  if (!progression.clearedMissions.has(1) && !progression.unlockAllOverride) {
    pill = 'STEP 1';
    text = 'M1：殲滅に出撃しよう（クリアでスキルツリー解放）';
    cta = 'M1出撃 ▶';
    nextActionHandler = () => startMission(1);
  } else if (treeUnlocked && skillManager.shouldShowStargazerSelection()) {
    pill = `★ SG +${skillManager.getAvailableStargazerPoints()}`;
    text = 'スターゲイザー（上級職ツリー）を選択できます！';
    cta = 'STARGAZER ▶';
    accent = 'accent-sp';
    nextActionHandler = () => {
      closeBaseModals();
      skillTreeUI.openSkillTree();
    };
  } else if (treeUnlocked && skillManager.skillPoints > 0) {
    pill = `SP +${skillManager.skillPoints}`;
    text = '未使用のスキルポイントがあります';
    cta = 'SKILL TREE ▶';
    accent = 'accent-sp';
    nextActionHandler = () => {
      closeBaseModals();
      skillTreeUI.openSkillTree();
    };
  } else if (treeUnlocked && skillManager.getAvailableStargazerPoints() > 0) {
    pill = `★ SG +${skillManager.getAvailableStargazerPoints()}`;
    text = '未使用のスターゲイザーポイントがあります';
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
  isPauseMenuOpen = false;
  isControlsModalOpen = false;
  selectedModUid = null;
  selectedModShape = null;
  hoverBoardCell = null;
  modSellMode = false;
  modSelectedSellUids.clear();
  ui.shopModal?.classList.add('hidden');
  ui.garageModal?.classList.add('hidden');
  ui.modModal?.classList.add('hidden');
  ui.pauseMenuModal?.classList.add('hidden');
  ui.controlsModal?.classList.add('hidden');
  endgameUI?.closeModals();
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
}

function renderPauseMenuState() {
  const inCombat = gameState === 'playing';
  if (ui.pauseMenuKicker) ui.pauseMenuKicker.textContent = inCombat ? (isTrainingMode ? 'TRAINING PAUSED' : 'PAUSED') : 'SYSTEM';
  if (ui.pauseMenuTitle) ui.pauseMenuTitle.textContent = inCombat ? 'PAUSED // 一時停止' : 'MENU // システムメニュー';
  if (ui.btnPauseResume) ui.btnPauseResume.textContent = inCombat ? 'ゲームに戻る [Esc]' : '閉じる [Esc]';
  if (ui.btnPauseRetry) {
    ui.btnPauseRetry.classList.toggle('hidden', !inCombat);
    ui.btnPauseRetry.textContent = isTrainingMode ? 'DPS計測をリセット' : 'ミッションをリトライ';
  }
  if (ui.btnPauseBase) {
    ui.btnPauseBase.classList.toggle('hidden', !inCombat);
    ui.btnPauseBase.textContent = isTrainingMode ? 'ガレージへ戻る' : '基地へ帰還';
  }
  if (ui.btnPauseToggleSe) {
    const on = Boolean(effects.audio.enabled);
    ui.btnPauseToggleSe.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleSe.classList.toggle('primary', on);
  }
  if (ui.btnPauseToggleShake) {
    const on = Boolean(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.shakeEnabled);
    ui.btnPauseToggleShake.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleShake.classList.toggle('primary', on);
  }
  if (ui.btnPauseToggleAutoSellMod) {
    const on = Boolean(userSettings.autoSellDupModEnabled);
    ui.btnPauseToggleAutoSellMod.textContent = on ? 'ON' : 'OFF';
    ui.btnPauseToggleAutoSellMod.classList.toggle('primary', on);
  }
  if (ui.inputPauseAutoSellModKeep) {
    ui.inputPauseAutoSellModKeep.value = String(userSettings.autoSellDupModKeep || 2);
  }
}

function togglePauseMenu(forceState = null) {
  const next = forceState === null ? !isPauseMenuOpen : Boolean(forceState);
  isPauseMenuOpen = next;
  if (next) {
    keys.clear();
    inputState.shieldHeld = false;
    inputState.saberHeld = false;
    inputState.subWeaponHeld = false;
    renderPauseMenuState();
    ui.pauseMenuModal?.classList.remove('hidden');
    canvas.classList.remove('hide-cursor');
  } else {
    ui.pauseMenuModal?.classList.add('hidden');
    if (gameState === 'playing') canvas.classList.add('hide-cursor');
  }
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

function openModModal(weaponTarget) {
  closeBaseModals();
  modManager.markAllSeen();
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
  effects.playFocusToggle(true);
  renderModModal();
}

function renderModModal() {
  if (!ui.modModal) return;
  const eqItem = endgame.getEquipmentByUid(modTargetWeaponId);
  const spec = eqItem
    ? endgame.getEffectiveWeaponSpec(eqItem)
    : MAIN_WEAPON_CATALOG[modTargetWeaponId] || EQUIPMENT_CATALOG[modTargetWeaponId] || SABER_SPEC;
  const titleName = eqItem ? endgame.getEquipmentDisplayName(eqItem) : spec.name;
  const used = modManager.getUsedCellCount(modTargetWeaponId);
  const maxCells = modManager.getMaxCellCount(modTargetWeaponId);
  const displayRows = MOD_BOARD_MAX_ROWS;

  if (ui.modModalTitle) {
    ui.modModalTitle.textContent = `MOD BAY // ${titleName}`;
  }
  if (ui.modBoardCaption) {
    ui.modBoardCaption.textContent = `MODスロット（${used}/${maxCells} マス使用・最大3×4=12枠 ／ 3行目は増設パッチで開放）`;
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
        const style = def ? `background:${def.color};border-color:#ffffffbb;` : '';
        const dispName = mod ? getModDisplayName(mod) : '';
        const isAnchor = anchorLabelMap.get(key) === uid;
        const inner = !unlocked
          ? '<span style="font-size:12px;color:#4a6080;">🔒</span>'
          : def
            ? `<span class="mod-cell-name">${isAnchor ? dispName : '●'}</span>`
            : '';
        const title = !unlocked
          ? '未開放スロット（パッチターミナルで増設パッチを使用して開放）'
          : def
            ? `${dispName} (${mod.cellCount}マス) - クリックで取り外し`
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
          if (res.reason === 'duplicate_type') {
            skillTreeUI.showToast('同じ種類のMODは重複装備できません（サイズ違いも同種扱い）', 'error');
          }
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
      `<div style="font-size:10px;font-weight:900;color:#6ef7ff;letter-spacing:0.08em;">WEAPON SPEC // 装着後の実効性能</div>` +
      row('実効DPS', wsBase.effDps, wsNow.effDps, ' /秒', 1) +
      row(spec.isHeatWeapon ? '毎秒熱ダメージ' : '単発ダメージ', wsBase.effDamage, wsNow.effDamage, wsNow.damageUnit, 1) +
      row('攻撃速度', wsBase.effAps, wsNow.effAps, ` ${wsNow.apsSuffix}`, 2) +
      (wsNow.effMag !== null ? row('マガジンサイズ', wsBase.effMag, wsNow.effMag, ' 発', 0) : '') +
      (wsNow.effReload !== null ? row('リロード時間', wsBase.effReload, wsNow.effReload, ' 秒', 2, true) : '') +
      (wsNow.effEnergy !== null ? row('消費エネルギー', wsBase.effEnergy, wsNow.effEnergy, wsNow.energyUnit, 1, true) : '') +
      `<div class="garage-stat-row"><span>射程 / 範囲</span><b>${wsNow.rangeText} / ${wsNow.areaText}</b></div>`;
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
      fmtMore(ms.breakDamageMore, '対ブレイク倍率'),
      fmtMore(ms.energyCostMore, '消費エネルギー'),
      fmtMore(ms.thermalDamageMore, '熱ダメージ'),
      fmtMore(ms.heatWidthMore, '熱エリア幅'),
      fmtMore(ms.heatSpeedMore, '熱ダメージ加速'),
      fmtMore(ms.heatEnergyCostMore, '熱武器エネルギー消費'),
      fmtMore(ms.ailmentChanceMore, '状態異常付与確率'),
      fmtMore(ms.ailmentBuildupMore, '状態異常蓄積効率'),
      fmtMore(ms.critChanceMore, 'クリティカル確率'),
      fmtMore(ms.critMultMore, 'クリティカル倍率'),
    ].filter(Boolean);
    if (ms.baseCritChanceAddPct > 0) lines.push(`基礎クリティカル確率 +${ms.baseCritChanceAddPct}%`);
    if (ms.heatDecayBonusSec > 0) lines.push(`熱ダメージ効果時間 +${ms.heatDecayBonusSec.toFixed(1)}秒`);
    if (ms.meltdownVulnPct > 0) lines.push(`融解：熱ダメージ中敵の被ダメージ ${ms.meltdownVulnPct}%上昇`);
    if (ms.ailmentChanceAddPct > 0) lines.push(`状態異常付与確率 +${ms.ailmentChanceAddPct}%`);
    if (ms.extraProjectiles > 0) lines.push(`マルチショット：追加攻撃 +${ms.extraProjectiles}`);
    if (ms.splitCount > 0) lines.push(`スプリット：着弾時最大${ms.splitCount}体へ1/4威力小弾`);
    if (ms.pierce) lines.push(`ピアース：貫通付与`);

    ui.modActiveSummary.innerHTML =
      `<div style="font-size:10.5px;font-weight:800;color:#8ea6c7;letter-spacing:0.1em;">EQUIPPED MOD EFFECTS (${ms.equippedCount}個・乗算)</div>` +
      (lines.length > 0
        ? lines.map((l) => `<div>・${l}</div>`).join('')
        : '<div class="st-empty-note">MOD未装着です。右の一覧から選択して左のMOD枠へ配置してください。</div>');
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
      const hay = `${getModDisplayName(mod)} ${def.en} ${getModEffectSummary(mod)} ${mod.cellCount}マス`.toLowerCase();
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
        return getModDisplayName(a).localeCompare(getModDisplayName(b), 'ja') || b.cellCount - a.cellCount;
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
          const dispName = getModDisplayName(mod);
          const isSel = !modSellMode && selectedModUid === mod.uid;
          const isSellSel = modSellMode && modSelectedSellUids.has(mod.uid);
          const isDupFamily = !modSellMode && modManager.hasSameFamilyEquipped(modTargetWeaponId, mod.typeId);
          const sellPrice = modManager.getModSellPrice(mod);
          const previewShape = isSel && selectedModShape ? selectedModShape : mod.shape;
          const effText = getModEffectSummary(mod);
          const tipHtml = `<div class='tip-title' style='color:${def.color};'>${dispName} (${mod.cellCount}マス)</div><div>${effText}</div>${isDupFamily ? "<div style='color:#fca5a5;margin-top:4px;'>※ 同じ種類のMODは重複装備不可</div>" : ''}`.replace(/"/g, '&quot;');
          return `
            <div class="mod-inv-item ${isSel ? 'selected' : ''} ${isSellSel ? 'sell-selected' : ''}" style="${isDupFamily ? 'opacity:0.55;' : ''}" data-select-mod="${mod.uid}" data-tip-html="${tipHtml}">
              <div class="mod-inv-top">
                ${buildModShapePreviewHtml(previewShape, def.color)}
                <div class="mod-inv-info">
                  <div class="mod-inv-head">
                    <span class="mod-inv-name" style="color:${def.color};">${dispName}</span>
                    ${mod.isNew ? '<span class="new-item-badge">NEW</span>' : ''}
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    <span class="mod-size-pill">${mod.cellCount}マス</span>
                    ${isDupFamily ? '<span class="mod-size-pill" style="border-color:#f87171;color:#fca5a5;">同種装備中</span>' : ''}
                    ${isSel ? '<span class="mod-size-pill" style="border-color:#ffe066;color:#ffe066;">選択中</span>' : ''}
                    ${modSellMode ? `<span class="mod-size-pill" style="border-color:#ff6b4a;color:#ffb4a2;">${isSellSel ? '✓ 売却' : `$${sellPrice}`}</span>` : ''}
                  </div>
                </div>
              </div>
              <div class="mod-inv-desc">${effText}</div>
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

  if (pendingKeyTutorialOnBase) {
    pendingKeyTutorialOnBase = false;
    endgameUI?.openKeyTutorial();
  } else if (pendingPatchTutorialOnBase) {
    pendingPatchTutorialOnBase = false;
    endgameUI?.openPatchTutorial();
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
  novaHeatAreas = [];
  shadowVisuals = [];
  breakAssaultState = null;
  breakWaveCooldown = 0;
  delayedPulses = [];
  mirages = [];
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
    patches: [],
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
  novaHeatAreas = [];
  shadowVisuals = [];
  breakAssaultState = null;
  breakWaveCooldown = 0;
  delayedPulses = [];
  mirages = [];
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

  // 初期敵配置：M11は即ボス戦、M1殲滅は最初から大量湧き、他ミッション（破壊/占領/耐久/前哨戦）は控えめに開始
  if (currentMission === 11) {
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
  };
  const introAccent = activeMissionKey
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
    code: `SORTIE // MISSION ${currentMission}${activeMissionKey ? `  [RANK ${NS.toRoman(activeMissionKey.rank)}]` : ''}`,
    title: missionSubLabels[currentMission] || 'DEPLOY',
  };
  player.x = missionStartIntro.startX;
  player.y = missionStartIntro.y;
  player.angle = 0;
  player.hurtInvulnTimer = 0.55;
  effects.unlockAudio();
  effects.audio.playMissionStart();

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
                  <div style="font-weight:900;color:${def.color};">${escHtml(getModDisplayName(mod))} <span class="mod-size-pill">${mod.cellCount}マス</span></div>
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
    // 取得パッチ（種類ごとに集計表示）
    if (Array.isArray(runLoot.patches) && runLoot.patches.length > 0) {
      const counts = {};
      for (const pId of runLoot.patches) counts[pId] = (counts[pId] || 0) + 1;
      for (const [pId, cnt] of Object.entries(counts)) {
        const pDef = NS.PATCH_CATALOG && NS.PATCH_CATALOG[pId];
        if (!pDef) continue;
        blocks.push(
          `<div class="result-loot-item" style="border-color:${pDef.color};">
            <strong style="color:${pDef.color};">${pDef.icon} ${escHtml(pDef.name)} ×${cnt}</strong>
            <div style="font-size:10px;color:#b8d0ee;">${escHtml(pDef.desc)}</div>
          </div>`
        );
      }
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
  if (gameState !== 'playing') return;
  gameState = result;
  endScreenTimer = 0;
  endScreenStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  keys.clear();
  inputState.shieldHeld = false;
  inputState.saberHeld = false;
  inputState.subWeaponHeld = false;
  if (player) {
    player.beamActive = false;
    player.chargeNovaChanneling = false;
    player.chargeNovaTime = 0;
    player.saberState = 'idle';
    player.incineratorStacks = 0;
    player.incineratorTimer = 0;
  }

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

    // M1（殲滅）完走クリアEXPボーナス（大群撃破＋完走で安定してEXPを稼げるバランス）
    if (isAnnihilationMission(currentMission)) {
      const rMult = activeDiffScaling ? activeDiffScaling.rewardMult : 1;
      const xpMult = activeDiffScaling?.xpGainMult || 1;
      const clearXp = Math.round(140 * rMult * xpMult);
      runLoot.xpGained += clearXp;
      const xpRes = progression.addXp(clearXp);
      if (xpRes.levelsGained > 0) stats.levelsGained += xpRes.levelsGained;
      unlockSummary.push(`★ 殲滅EXPボーナス (+${clearXp.toLocaleString()} EXP)`);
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
          ? `★ 耐久ノーダメ完走ゴールド (+$${clearGold.toLocaleString()})`
          : `★ 耐久完走ゴールド (+$${clearGold.toLocaleString()})`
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
          } else {
            runLoot.equips.push(eq);
          }
        }
      }
      const clearPatches = endgame.rollPatchDrop('mission_clear', activeRank, activeDiffScaling, currentMission);
      runLoot.patches.push(...clearPatches);
      const clearKeys = endgame.rollKeyDrop('mission_clear', currentMission, activeRank);
      for (const k of clearKeys) {
        const sold = endgame.tryAutoSellDroppedKey(k, progression);
        if (sold.sold) {
          stats.moneyGained += sold.gold;
          runLoot.moneyGained += sold.gold;
        } else {
          runLoot.keys.push(k);
        }
      }
    }

    // マイルストーン進捗記録＆報酬付与
    const msRes = endgame.recordMissionClear(currentMission, activeRank, progression, skillManager);
    if (msRes.newlyAchieved.length > 0) {
      runLoot.milestones.push(...msRes.newlyAchieved);
      unlockSummary.push(`🏆 マイルストーン達成 ×${msRes.newlyAchieved.length}`);
      if (msRes.newlyAchieved.some((m) => m.stage === 3) && !endgame.patchTutorialSeen) {
        pendingPatchTutorialOnBase = true;
      }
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

  try {
    renderMissionResultScreen(result);
  } catch (err) {
    console.error('[renderMissionResultScreen error]', err);
  }

  try {
    if (result === 'victory') {
      effects.playEnemyBreak(boss ? boss.x : player.x, boss ? boss.y : player.y);
    } else {
      effects.playGuardBreak(player.x, player.y);
    }
  } catch (err) {
    console.error('[finishGame audio/fx error]', err);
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
  const startPressed = btnStart && !padState.prevStart;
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
  padState.prevStart = btnStart;
  padState.prevSubWeapon = btnRT;
  padState.prevNavX = navX;
  padState.prevNavY = navY;

  if (dodgePressed || saberPressed || shieldPressed || healPressed || focusPressed || confirmPressed) {
    effects.unlockAudio();
  }

  // 戦闘中のStartボタンでポーズ開閉
  if (gameState === 'playing' && startPressed && !isControlsModalOpen && !skillTreeUI.isOpen && !skillTreeUI.isTestModalOpen) {
    togglePauseMenu();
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

  // スキルツリー画面またはモーダル中はパッドの戦闘入力を無効化
  if (
    skillTreeUI.isOpen ||
    skillTreeUI.isTestModalOpen ||
    isPauseMenuOpen ||
    isControlsModalOpen ||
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
ui.controlsModal?.addEventListener('click', (e) => {
  if (e.target === ui.controlsModal) toggleControlsModal(false);
});
ui.btnPauseClose?.addEventListener('click', () => togglePauseMenu(false));
ui.btnPauseResume?.addEventListener('click', () => togglePauseMenu(false));
ui.pauseMenuModal?.addEventListener('click', (e) => {
  if (e.target === ui.pauseMenuModal) togglePauseMenu(false);
});
ui.btnPauseRetry?.addEventListener('click', () => {
  togglePauseMenu(false);
  if (isTrainingMode && boss instanceof TrainingDummy) {
    boss.resetMetrics();
    effects.playFocusToggle(true);
  } else if (gameState === 'playing') {
    startMission(currentMission);
  }
});
ui.btnPauseBase?.addEventListener('click', () => {
  const reopenGarage = isTrainingMode;
  togglePauseMenu(false);
  goToBase(reopenGarage);
});
ui.btnPauseToggleSe?.addEventListener('click', () => {
  effects.audio.enabled = !effects.audio.enabled;
  if (effects.audio.enabled) {
    effects.unlockAudio();
    effects.playFocusToggle(true);
  }
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseToggleShake?.addEventListener('click', () => {
  if (NS.EFFECT_CONFIG) {
    NS.EFFECT_CONFIG.shakeEnabled = !NS.EFFECT_CONFIG.shakeEnabled;
  }
  effects.unlockAudio();
  effects.playFocusToggle(Boolean(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.shakeEnabled));
  saveUserSettings();
  renderPauseMenuState();
});
ui.btnPauseToggleAutoSellMod?.addEventListener('click', () => {
  userSettings.autoSellDupModEnabled = !userSettings.autoSellDupModEnabled;
  effects.unlockAudio();
  effects.playFocusToggle(userSettings.autoSellDupModEnabled);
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
  const limit = Math.max(1, Math.min(99, Math.floor(Number(ui.inputPauseAutoSellModKeep?.value) || userSettings.autoSellDupModKeep || 2)));
  userSettings.autoSellDupModKeep = limit;
  saveUserSettings();
  const res = modManager.pruneDuplicateMods(limit);
  if (res.soldCount > 0) {
    progression.addMoney(res.totalGold);
    effects.playFocusToggle(true);
    skillTreeUI.showToast(`同種・同形状MOD ${res.soldCount}個を自動売却（+$${res.totalGold.toLocaleString()}）`, 'success');
    syncStatsAndUI();
    if (isModModalOpen) renderModModal();
    if (endgameUI && endgameUI.isGarageOpen) endgameUI.renderGarageModal();
  } else {
    skillTreeUI.showToast(`保持数 ${limit}個を超える重複MODはありません`, 'info');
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

  // 図解操作ガイドが開いている時
  if (isControlsModalOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      toggleControlsModal(false);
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
  corrosionDuration: 4.0, // 腐食の持続時間（敵ダメージ軽減率を1/2に除算）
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

function spawnGroundHeatArea(x, y, radius, dps, duration = 2.0) {
  if (!(dps > 0) || !(radius > 0) || !(duration > 0)) return;
  // 近接位置に既存エリアがある場合は高DPS優先＋時間更新で統合（負荷と過剰重なりを抑制）
  for (const ha of novaHeatAreas) {
    const dx = ha.x - x;
    const dy = ha.y - y;
    if (dx * dx + dy * dy <= 28 * 28 && Math.abs(ha.radius - radius) <= 40) {
      ha.dps = Math.max(ha.dps, dps);
      ha.radius = Math.max(ha.radius, radius);
      ha.life = Math.max(ha.life, duration);
      ha.maxLife = Math.max(ha.maxLife, duration);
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
  novaHeatAreas.push({ x, y, radius, dps, life: duration, maxLife: duration });
}

/**
 * SM-47（排熱ノヴァ）と CL-61-04（黒体熱エリア化）共通の熱エリア生成処理
 * ・元の攻撃ダメージ（クリティカル適用後・ブレイク/状態異常/軽減前）× ratio を毎秒熱ダメージとする
 * ・すべてのダメージ／ブレイク／状態異常／軽減率は二重適用せず、クリティカルのみ2重に乗る設計
 */
function spawnDerivedHeatArea(x, y, radius, postCritPreMitDamage, dpsRatio, duration) {
  if (!(postCritPreMitDamage > 0) || !(dpsRatio > 0) || !(radius > 0) || !(duration > 0)) return;
  const dps = postCritPreMitDamage * dpsRatio;
  spawnGroundHeatArea(x, y, radius, dps, duration);
}

function trySpawnAllDamageHeatArea(target, postCritPreMitDamage) {
  if (!activeSkillStats || !activeSkillStats.allDamageSpawnsHeatArea) return;
  if (!target || !(postCritPreMitDamage > 0)) return;
  const dur = activeSkillStats.allDamageHeatDuration || 2.0;
  const ratio = activeSkillStats.allDamageHeatDpsRatio || 0.8;
  const heatAreaMult = evalBucket(1, activeSkillStats?.heatArea, 0.3);
  const radius = Math.max(150, ((target.radius || 18) + 125) * player.getEffectiveAllAreaMult() * heatAreaMult);
  spawnDerivedHeatArea(target.x, target.y, radius, postCritPreMitDamage, ratio, dur);
}

function tryApplyAilmentsOnHit(target, hitDamage, damageTypes = [], modAilment = null, postCritPreMitDamage = null) {
  if (!target || !(hitDamage > 0) || !Array.isArray(damageTypes) || damageTypes.length === 0) return;
  // CL-61-04: 元の攻撃ダメージ（クリティカル適用後・ブレイク/状態異常/軽減前）の80%を毎秒熱ダメージとする熱エリアを2秒間発生
  trySpawnAllDamageHeatArea(target, postCritPreMitDamage !== null ? postCritPreMitDamage : hitDamage);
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
            refreshed ? '外傷延長' : '外傷!',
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
            refreshed ? '帯磁延長' : '帯磁!',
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
          a.aftershockCooldownTimer = AILMENT_CONFIG.aftershockCooldown;
          player.triggerAilmentDamageBuff(effects);
          triggerAftershockBurst(target, s);
        }
      }
    }
  }

  // 4. 腐食（ヒット時、確率で4秒間敵のダメージ軽減率を1/2に除算）
  if (s && s.corrosionChancePct > 0 && Math.random() * 100 < s.corrosionChancePct) {
    const a = ensureAilments(target);
    const wasActive = a.corrosionTimer > 0;
    a.corrosionTimer = AILMENT_CONFIG.corrosionDuration;
    if (!wasActive) {
      effects.spawnFloatingText(target.x, target.y - target.radius - 42, '腐食!', '#86efac', 0.98, 0.55);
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
    '帯磁!',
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
    return { dmg: baseDmg, isCrit: false, mult: 1 };
  }
  player.onPlayerCriticalHit(damageTypes, effects);
  const dmg = baseDmg * rolled.mult;
  if (target && effects) {
    effects.spawnFloatingText(
      target.x,
      target.y - (target.radius || 18) - 24,
      `CRIT!`,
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
  const registerHeatAreaHit = (t, dps, decayRate, tickInterval, allowSpark) => {
    if (!(dps > 0)) return;
    const prev = bestAreaByTarget.get(t);
    if (!prev || dps > prev.dps) {
      bestAreaByTarget.set(t, { dps, decayRate, tickInterval, allowSpark });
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
        registerHeatAreaHit(t, ha.dps, 6.0, 0.1, false);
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
    if (hb.dps <= best.dps) {
      hb.dps = best.dps;
      hb.holdTimer = Math.max(hb.holdTimer || 0, totalHeatHoldSec);
    }
    hb.decayRate = best.decayRate;
    hb.tickInterval = best.tickInterval;
    hb.maxDpsRef = Math.max(hb.maxDpsRef || 1, best.dps);
    hb.meltdownVulnPct = Math.max(hb.meltdownVulnPct || 0, meltdownVuln);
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
          effects.spawnFloatingText(t.x, t.y - (t.radius || 18) - 24, 'HEAT CRIT!', '#ffe066', 1.0, 0.45);
        }
      }
      if (hb.heatCritActive) heatCritMult = hb.heatCritMult || 1;
    } else {
      hb.heatCritActive = false;
      hb.heatCritMult = 1;
    }

    const effectiveHeatDps = hb.dps * heatDurMult * heatCritMult;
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
        // CL-61-01: 熱ダメージで死亡させたとき、敵の周囲に同DPSの広範囲熱エリアを2秒間発生させる
        if (activeSkillStats && activeSkillStats.thermalKillSpreadsHeatArea && hb.dps > 0) {
          const dur = activeSkillStats.thermalKillHeatDuration || 2.0;
          const heatAreaMult = evalBucket(1, activeSkillStats?.heatArea, 0.3);
          const spreadR = Math.max(210, ((t.radius || 18) + 175) * player.getEffectiveAllAreaMult() * heatAreaMult);
          spawnGroundHeatArea(t.x, t.y, spreadR, hb.dps, dur);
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

  // CL-61-02: 現在与えている最も高い熱ダメージの3%に等しい値を、ライフとして回復する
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
    const heatTxt = `🔥${Math.round(hb.dps)}/s`;
    const nearRight = t.x + t.radius + 54 > GAME_CONFIG.arenaWidth;
    ctx.textAlign = nearRight ? 'right' : 'left';
    ctx.fillStyle = hb.inHeatArea ? '#ffb347' : '#ff7b54';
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
      activeLabels.push({ text: `外傷 ${a.traumaTimer.toFixed(1)}s`, color: '#ff6b6b' });
    }
    if (a.magnetTimer > 0) {
      activeLabels.push({ text: `帯磁 ${a.magnetTimer.toFixed(1)}s`, color: '#5cf2ff' });
    }
    if (a.corrosionTimer > 0) {
      activeLabels.push({ text: `腐食 ${a.corrosionTimer.toFixed(1)}s`, color: '#86efac' });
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
  effects.spawnRing(x, y, 18, rad, isChainPulse ? '#e879f9' : isEcho ? '#c084fc' : '#38d9ff', isEcho ? 4 : 6, 0.28);
  effects.spawnRing(x, y, 10, rad * 0.85, '#c084fc', 3, 0.22);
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
      spawnGunShrapnel(t, dmg, ['em']);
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

function performInstantSaberSlash(ox, oy, atkAngle, baseDmg, dmgMult = 1.0, isMirage = false) {
  const mainMod = getMainModStats();
  const range = player.saberRange;
  const arcAngle = player.saberArcAngle;
  const effPosture = SABER_SPEC.postureDamage * (mainMod.postureMore || 1) * dmgMult;
  const slashDmg = baseDmg * dmgMult;

  effects.spawnSlashArc(ox, oy, atkAngle, arcAngle, range, isMirage ? '#c084fc' : '#6ef7ff', 0.16, 1, false);
  if (!isMirage) effects.audio.playSaberSwing();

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
          m.meleeCd = Math.max(0.32, cycle * 1.4);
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
        const bulletSpeed = evalBucket(eq.bulletSpeed || 980, activeSkillStats?.rifleBulletSpeed, 300) * (subMod.bulletSpeedMore || 1);
        const maxAge = (eq.bulletLifetime || 1.8) * evalBucket(1, activeSkillStats?.gunRange, 0.3) * (subMod.rangeMore || 1);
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
              postureDamage: effPosture,
              ailmentBonusPct: subMod.ailmentChanceAddPct || 0,
              modStats: subMod,
            })
          );
        }
        m[cdKey] = Math.max(0.06, (eq.fireInterval || 0.11) / gunSpd);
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
        for (let k = 0; k < salvo; k++) {
          const fan = (k - (salvo - 1) / 2) * 0.34;
          playerProjectiles.push(
            new PlayerMissile(m.x, m.y, m.angle + fan, target, dmg, {
              turnRate,
              blastRadius,
              postureDamage: effPosture,
              modStats: subMod,
            })
          );
        }
        m[cdKey] = Math.max(0.45, player.getEffectiveReloadTime(eq, subMod) * 0.65);
      } else if (eq.id === 'pulse_emitter') {
        const fired = triggerPulseWave(m.x, m.y, eq, false, subMod, { damageMult: MIRAGE_DMG_MULT });
        if (fired) {
          m[cdKey] = Math.max(0.18, (eq.fireInterval || 0.55) / gunSpd);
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
      effects.spawnFloatingText(t.x, t.y - t.radius - 28, 'BREAK ASSAULT!!', '#ffe066', 1.15, 0.58);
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
  for (const ha of novaHeatAreas) {
    const ratio = Math.max(0, Math.min(1, ha.life / Math.max(0.1, ha.maxLife)));
    const pulse = 0.84 + 0.16 * Math.sin(performance.now() * 0.02);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 84, 32, ${0.22 * ratio * pulse})`;
    ctx.beginPath();
    ctx.arc(ha.x, ha.y, ha.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 178, 64, ${0.75 * ratio})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(ha.x, ha.y, ha.radius, 0, Math.PI * 2);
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
        new BoomerangSaberProjectile(act.x, act.y, act.angle, act.damage, act.maxDist, act.speedMult)
      );
    } else if (act.kind === 'light_wave') {
      playerProjectiles.push(
        new LightWaveProjectile(act.x, act.y, act.angle, act.damage, act.range, act.arcAngle || player.saberArcAngle)
      );
    } else if (act.kind === 'spawn_mirage') {
      // CL-57-03: 回避元位置にミラージュを4秒間出現させる（最大2体）
      if (mirages.length >= 2) mirages.shift();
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
        playerProjectiles.push(
          new BoomerangSaberProjectile(act.x, act.y, atkAngle, dmg, player.saberRange * 2.5, player.meleeSpeedMult)
        );
        effects.audio.playSaberSwing();
      } else {
        performInstantSaberSlash(act.x, act.y, atkAngle, dmg, 1.0, false);
      }
    } else if (act.kind === 'spawn_tornado') {
      const dmgPerTick = player.getEffectiveSaberDamage() * 0.5;
      const tickSpan = 0.28 / Math.max(0.25, player.meleeSpeedMult);
      // 同時竜巻数の上限を設けて高ランク乱戦時の負荷暴走を防止（古い竜巻から置き換え）
      if (hazards.length >= 6) hazards.shift();
      hazards.push(new TornadoHazard(act.x, act.y, player.saberRange * 0.72, dmgPerTick, tickSpan, 3.2));
      effects.spawnFloatingText(act.x, act.y - 32, 'TORNADO!', '#6ef7ff', 1.05, 0.6);
    } else if (act.kind === 'guard_explosion') {
      triggerPostureExplosion(act.x, act.y, 175, 22, '#ff9f43', 'GUARD BLAST!');
    } else if (act.kind === 'parry_explosion') {
      triggerPostureExplosion(act.x, act.y, 195, 30, '#ffe066', 'PARRY BLAST!');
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
      const dmgMult = 0.70 + 7.70 * Math.pow(ratio, 1.35);
      const novaDmg = act.baseDamage * dmgMult;
      const effPosture = SABER_SPEC.postureDamage * (0.4 + 3.1 * ratio) * (mainMod.postureMore || 1);

      effects.spawnRing(act.x, act.y, 14, radius, ratio >= 0.9 ? '#ffe066' : '#ff8a3d', 8, 0.34);
      effects.spawnRing(act.x, act.y, 6, radius * 0.62, '#ffffff', 4, 0.22);
      effects.audio.playSaberSwing();
      if (ratio >= 0.95) {
        effects.spawnFloatingText(act.x, act.y - 44, 'MAX CHARGE NOVA!!', '#ffe066', 1.15, 0.65);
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
        effects.spawnFloatingText(act.x, act.y - 62, 'NOVA CRIT!', '#ffe066', 1.22, 0.62);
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
        player.onMeleeHitTarget(res?.finalDamage ?? finalRaw, t.x, t.y, effects);
        player.onAttackHitEnemy(effects);
        tryApplyAilmentsOnHit(t, res?.finalDamage ?? finalRaw, ['physical'], mainMod, novaPostCritDmg);
        triggerModSplit(t, res?.finalDamage ?? finalRaw, ['physical'], mainMod);
      }
      if (hitAny && ratio >= 0.7) {
        triggerHitstop(GAME_CONFIG.hitstopSaberHit);
      }
      // SM-47: CL-61-04と共通処理で元の攻撃ダメージ（クリティカル適用後・ブレイク/状態異常/軽減前）の50%を毎秒熱ダメージとする熱エリアを生成
      if (activeSkillStats && activeSkillStats.chargeNovaLeavesHeatArea) {
        const heatDur = activeSkillStats.chargeNovaHeatDuration || 2.0;
        const heatRatio = activeSkillStats.chargeNovaHeatDpsRatio || 0.5;
        spawnDerivedHeatArea(act.x, act.y, radius, novaPostCritDmg, heatRatio, heatDur);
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
      }
    } else if (act.kind === 'fire_gun') {
      // ライフル：ロックオンやカーソルに関係なく最も近い敵を自動狙撃！
      const nearest = findNearestEnemy();
      if (!nearest) continue;

      const slot = act.slot || 1;
      player.consumeSubAmmo(1, effects, slot);
      player.onGunFired(1);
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
            modStats: subMod,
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
      // ミサイルは同時発射でも1発ずつ「発射」としてカウントする
      player.onGunFired(totalSalvo);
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

      const allProjSpdMult = evalBucket(1, activeSkillStats?.allProjectileSpeed, 0.3);
      for (let idx = 0; idx < totalSalvo; idx++) {
        // 敵が1体なら全弾（5発＋追加分）同じ敵をロックオン！複数体なら均等割り当て
        const target = candidates[idx % candidates.length].t;
        const fan = (idx - (totalSalvo - 1) / 2) * 0.32;
        playerProjectiles.push(
          new PlayerMissile(player.x, player.y, player.angle + fan, target, dmg, {
            speedMult: allProjSpdMult,
            turnRate,
            blastRadius,
            postureDamage: effPosture,
            modStats: subMod,
          })
        );
      }
      effects.playMissileLaunch(player.x, player.y, player.angle);
    } else if (act.kind === 'fire_pulse') {
      // パルス：機銃カテゴリ + 電磁ダメージ（範囲内に敵がいれば自動発射 + MOD反映・枠1/枠2対応）
      const slot = act.slot || 1;
      const subMod = act.modStats || (slot === 2 ? getSubModStats2() : getSubModStats());
      // SM-164: パルス発射時、現在ENの15%を消費し、消費EN10ごとに機銃ダメ10%上昇（ミサイルは対象外）
      let pulseEnDmgMult = 1;
      if (activeSkillStats && activeSkillStats.gunShotConsumeEnPct > 0 && !player.bloodMagic && player.energy > 0) {
        const previewHit = triggerPulseWave(act.x, act.y, act.config, false, subMod, {
          damageMult: 1 + (((player.energy * (activeSkillStats.gunShotConsumeEnPct / 100)) / 10) * (activeSkillStats.gunShotEnDmgMorePer10 || 10)) / 100,
        });
        if (!previewHit) continue;
        const consumedEn = player.energy * (activeSkillStats.gunShotConsumeEnPct / 100);
        player.energy = Math.max(0, player.energy - consumedEn);
        player.energyRegenDelayTimer = PLAYER_CONFIG.energyRegenDelay;
      } else {
        const fired = triggerPulseWave(act.x, act.y, act.config, false, subMod);
        if (!fired) continue;
      }

      player.consumeSubAmmo(1, effects, slot);
      player.onGunFired(1);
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
        const bulletSpeed =
          evalBucket(cfg.bulletSpeed || 980, activeSkillStats?.rifleBulletSpeed, 300) *
          (subMod.bulletSpeedMore || 1);
        const maxAge =
          (cfg.bulletLifetime || 1.8) *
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
              postureDamage: effPosture,
              ailmentBonusPct: subMod.ailmentChanceAddPct || 0,
              modStats: subMod,
            })
          );
        }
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
        const targets = getTargetableEnemies().sort(
          (a, b) => Math.hypot(a.x - act.x, a.y - act.y) - Math.hypot(b.x - act.x, b.y - act.y)
        );
        const baseA = act.baseAngle || 0;
        for (let k = 0; k < count; k++) {
          const a = baseA + (k / count) * Math.PI * 2;
          const target = targets.length > 0 ? targets[k % targets.length] : null;
          playerProjectiles.push(
            new PlayerMissile(act.x, act.y, a, target, dmg, {
              turnRate,
              blastRadius,
              postureDamage: effPosture,
              modStats: subMod,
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
  if (breakWaveCooldown > 0) breakWaveCooldown = Math.max(0, breakWaveCooldown - dt);
  player.update(dt, frameInput, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, effects);
  processPlayerPendingActions();
  updateBreakAssault(dt);
  for (let i = shadowVisuals.length - 1; i >= 0; i--) {
    shadowVisuals[i].life -= dt;
    if (shadowVisuals[i].life <= 0) shadowVisuals.splice(i, 1);
  }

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
      m.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
      if (m.alive) {
        tickEntityBodyBump(m, dt, false);
        resolveBodySeparationWith(m, false);
      } else {
        mobs.splice(i, 1);
      }
    }
    if (destructibleTarget && destructibleTarget.alive) {
      destructibleTarget.update(dt);
      tickEntityBodyBump(destructibleTarget, dt, true);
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
    for (const bu of getBossUnits()) {
      tickEntityBodyBump(bu, dt, true);
      resolveBodySeparationWith(bu, true);
    }
    if (boss.state !== 'entering') {
      stagePhase = 'boss_fight';
    }
  } else if (stagePhase === 'boss_fight') {
    boss.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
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
          const tgt = destructibleTarget;
          tgt.lastHitSaberSwingId = saber.swingId;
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

  for (let i = playerProjectiles.length - 1; i >= 0; i--) {
    const p = playerProjectiles[i];
    if (p.kind === 'boomerang_saber') {
      p.update(dt, player.x, player.y);
      if (!p.alive) {
        playerProjectiles.splice(i, 1);
        continue;
      }
      const mainMod = getMainModStats();
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (!p.hasHit(t) && p.hitsCircle(t.x, t.y, t.radius)) {
          p.markHit(t);
          applyProjectileHit(t, p.damage, true, SABER_SPEC.postureDamage, true, ['physical'], mainMod);
        }
      }
    } else if (p.kind === 'light_wave') {
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (!p.alive) {
        playerProjectiles.splice(i, 1);
        continue;
      }
      const mainMod = getMainModStats();
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (!p.hitEntities.has(t) && p.hitsCircle(t.x, t.y, t.radius)) {
          p.hitEntities.add(t);
          applyProjectileHit(t, p.damage, true, 1.5, true, ['physical'], mainMod);
        }
      }
    } else if (p.kind === 'player_gun') {
      p.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
      if (!p.alive) {
        playerProjectiles.splice(i, 1);
        continue;
      }
      const subMod = p.modStats || getSubModStats();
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
          if (Math.hypot(p.x - eb.x, p.y - eb.y) <= rSum) {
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
        if (intercepted) {
          playerProjectiles.splice(i, 1);
          continue;
        }
      }
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (p.hitEntities.has(t)) continue;
        if (p.hitsCircle(t.x, t.y, t.radius)) {
          p.hitEntities.add(t);
          const gunDTypes = p.damageTypes || ['physical'];
          const res = applyProjectileHit(t, p.damage, false, p.postureDamage ?? 0.8, false, gunDTypes, subMod);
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
      const subMod = p.modStats || getSubModStats();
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
          if (Math.hypot(p.x - eb.x, p.y - eb.y) <= rSum) {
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
        if (intercepted) {
          playerProjectiles.splice(i, 1);
          continue;
        }
      }
      const targets = getTargetableEnemies();
      for (const t of targets) {
        if (p.ignoreEntity && t === p.ignoreEntity && p.age < 0.18) continue;
        if (p.hitsCircle(t.x, t.y, t.radius)) {
          p.alive = false;
          effects.spawnRing(p.x, p.y, 10, p.blastRadius, p.isSubMissile ? '#ffb347' : '#38d9ff', 4, 0.22);
          effects.audio.playMissileChainExplosion(0);
          for (const st of getTargetableEnemies()) {
            if (Math.hypot(st.x - p.x, st.y - p.y) <= p.blastRadius + st.radius) {
              applyProjectileHit(st, p.damage, false, p.postureDamage ?? 4.0, false, ['explosive'], subMod);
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
            res = applyProjectileHit(t, tickDmg, false, 1.5, true, ['physical'], mainMod, SABER_SPEC.critChance ?? 7);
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

  // 5d. ミラージュ更新 → 熱エリア（ビーム・ノヴァ・ミラージュ統合・重複なし最高値適用）ダメージ、遅延パルス、敵状態異常更新
  updateMirages(dt);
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
    startBossDeathSequence();
  } else if (player.hp <= 0) {
    finishGame('defeat');
  }
}

// ============================================================
// AC6風 ボス撃破スローモーション＆爆発崩壊演出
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
  };

  stagePhase = 'boss_dying';
  hitstopTimer = 0.08;
  effects.playBossKillStart(cx, cy, radius);
}

function updateBossDeathSequence(dt, padInput) {
  if (!bossDeathSeq) return;
  const seq = bossDeathSeq;
  seq.elapsed += dt;

  // AC6風スローモーション（崩壊中は0.16x→0.28xの超低速、最終爆散で0.50xへ開放）
  const p = Math.min(1, seq.elapsed / seq.detonateAt);
  const slowScale = seq.shattered ? 0.5 : 0.16 + p * 0.12;
  const slowDt = dt * slowScale;

  // 自機と自機弾はスローモーションで余韻移動（被弾不可）
  player.hurtInvulnTimer = 0.5;
  player.update(slowDt, {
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
  }, { width: GAME_CONFIG.arenaWidth, height: GAME_CONFIG.arenaHeight }, effects);

  for (let i = playerProjectiles.length - 1; i >= 0; i--) {
    const pr = playerProjectiles[i];
    pr.update(slowDt, [], { width: GAME_CONFIG.arenaWidth, height: GAME_CONFIG.arenaHeight }, effects);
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

  if (gameState === 'base') return;

  // 上部HUD：雑魚進行ゲージ vs ボスHUD
  const showBossHud = stagePhase === 'boss_entering' || stagePhase === 'boss_fight' || stagePhase === 'boss_dying';
  ui.progressHud.classList.toggle('hidden', showBossHud);
  ui.bossHud.classList.toggle('hidden', !showBossHud);

  if (!showBossHud) {
    const pct = Math.min(100, Math.round(stageProgress));
    ui.stageProgressFill.style.width = `${pct}%`;
    ui.stageProgressFill.classList.toggle('full', stagePhase === 'boss_warning');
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

  // 機銃＆バフHUD（戦闘中最小テキスト：0/OFFバフは非表示、数値チップ化）
  if (ui.subweaponHud) {
    const fmtSlot = (eq, ammo, maxAmmo, reloadT) => {
      if (!eq) return '—';
      if (reloadT > 0) return `${eq.shortName} R:${reloadT.toFixed(1)}s`;
      return maxAmmo > 0 ? `${eq.shortName} ${ammo}/${maxAmmo}` : eq.shortName;
    };
    const eq = player.equippedWeapon;
    const eq2 = player.dualGunOnly ? player.equippedWeapon2 : null;
    if (player.dualGunOnly) {
      const s1 = fmtSlot(eq, player.subAmmo, player.subMaxAmmo, player.subReloadTimer);
      const s2 = fmtSlot(eq2, player.sub2Ammo, player.sub2MaxAmmo, player.sub2ReloadTimer);
      ui.subweaponHud.textContent = `${s1} | ${s2}`;
      ui.subweaponHud.className = eq || eq2 ? 'focus-badge active' : 'focus-badge';
    } else if (!eq) {
      ui.subweaponHud.textContent = '機銃: —';
      ui.subweaponHud.className = 'focus-badge';
    } else if (player.subReloadTimer > 0) {
      ui.subweaponHud.textContent = `${eq.shortName} R:${player.subReloadTimer.toFixed(1)}s`;
      ui.subweaponHud.className = 'focus-badge';
    } else if (player.subMaxAmmo > 0) {
      ui.subweaponHud.textContent = `${eq.shortName} ${player.subAmmo}/${player.subMaxAmmo}`;
      ui.subweaponHud.className = 'focus-badge active';
    } else {
      ui.subweaponHud.textContent = eq.shortName;
      ui.subweaponHud.className = 'focus-badge active';
    }
  }

  if (ui.masterChargeHud) {
    const showMC = activeSkillStats && (activeSkillStats.masterChargeEnabled || activeSkillStats.chargeSyncKeystone || activeSkillStats.evadeGrantsMasterCharge || activeSkillStats.repairGrantsAllCharges) && player.masterCharges > 0;
    ui.masterChargeHud.classList.toggle('hidden', !showMC);
    if (showMC) {
      ui.masterChargeHud.textContent = `達 ${player.masterCharges}/${activeSkillStats.masterChargeMax || 3}`;
      ui.masterChargeHud.classList.add('active');
    }
  }

  if (ui.championChargeHud) {
    const showCC = activeSkillStats && (activeSkillStats.championChargeEnabled || activeSkillStats.chargeSyncKeystone || activeSkillStats.repairGrantsAllCharges) && player.championCharges > 0;
    ui.championChargeHud.classList.toggle('hidden', !showCC);
    if (showCC) {
      ui.championChargeHud.textContent = `覇 ${player.championCharges}/${activeSkillStats.championChargeMax || 3} (${player.championChargeTimer.toFixed(1)}s)`;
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
      ui.ironChargeHud.textContent = `鉄 ${player.ironCharges}/${activeSkillStats.ironChargeMax || 3}`;
      ui.ironChargeHud.classList.add('active');
    }
  }

  if (ui.incineratorHud) {
    const showInc = activeSkillStats && activeSkillStats.incineratorKeystone && player.incineratorStacks > 0;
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
      ui.galeHud.textContent = `疾風 ${player.galeTimer.toFixed(1)}s`;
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
      ui.mentalScarHud.textContent = `傷 ${stacks}`;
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
    if (ui.trainingLifeSub) ui.trainingLifeSub.textContent = `Peak ${m.peakLifeDps.toFixed(1)} / 計 ${Math.round(m.totalLifeDamage).toLocaleString()}`;
    if (ui.trainingPostureDps) ui.trainingPostureDps.textContent = m.curPostureDps.toFixed(1);
    if (ui.trainingPostureSub) ui.trainingPostureSub.textContent = `Peak ${m.peakPostureDps.toFixed(1)} / 計 ${Math.round(m.totalPostureDamage).toLocaleString()}`;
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
  const isBossHud = stagePhase === 'boss_entering' || stagePhase === 'boss_fight';
  const baseY = isBossHud ? 104 : 66;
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
  // AC6風ボス撃破スローモーション時のシネマティック微ズーム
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
    ctx.translate(shake.x, shake.y);
  }

  drawArenaBackground();

  // M9（占領）エリア描画
  drawCaptureZone(ctx);

  // 竜巻・ノヴァ熱エリアなどの設置ハザード描画
  for (const h of hazards) {
    h.draw(ctx);
  }
  drawNovaHeatAreas(ctx);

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

  drawEnemyHeatEffects(ctx);
  drawEnemyAilments(ctx);
  drawFocusLockOn(lockedTarget);
  drawMirages(ctx);
  drawShadowVisuals(ctx);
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
  drawMissionStartIntro();
  // AC6風ボス撃破スローモーションの周辺ビネット＆シネマティックレターボックス演出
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

  const padInput = pollGamepad();

  try {
    if (
      gameState === 'playing' &&
      !skillTreeUI.isTestModalOpen &&
      !skillTreeUI.isOpen &&
      !isPauseMenuOpen &&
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
      } else if (stagePhase === 'boss_dying') {
        updateBossDeathSequence(dt, padInput);
      } else if (missionStartIntro && !missionStartIntro.landed) {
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
        updateCombat(dt, padInput);
        effects.update(dt, false);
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
};
skillManager.load('./src/data/skillTree.json');
goToBase();
requestAnimationFrame(loop);
})(window.DanmakuProto = window.DanmakuProto || {});
