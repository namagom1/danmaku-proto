(function (NS) {
'use strict';

const { Bullet, BULLET_CONFIG, Missile, MISSILE_CONFIG, normalizeAngle } = NS;

function getSkillStats() {
  return typeof NS.getActiveSkillStats === 'function' ? NS.getActiveSkillStats() : null;
}

function getDiffScale() {
  if (typeof NS.getActiveDifficultyScaling === 'function') {
    return NS.getActiveDifficultyScaling();
  }
  return { hpMult: 1, postureMult: 1, damageMult: 1 };
}

function getMasterCharges() {
  return typeof NS.getPlayerMasterCharges === 'function' ? NS.getPlayerMasterCharges() : 0;
}

function notifyEnemyBroken(entity) {
  if (typeof NS.onEnemyBroken === 'function') {
    NS.onEnemyBroken(entity);
  }
}

function getEffectiveBreakMultiplier(baseMult, isMelee = false) {
  const s = getSkillStats();
  if (!s || typeof NS.calculateBreakMultiplier !== 'function') return baseMult;
  return NS.calculateBreakMultiplier(s, baseMult, getMasterCharges(), isMelee);
}

function getEffectiveBreakDuration(baseDur) {
  const s = getSkillStats();
  if (!s || !s.enemyBreakDuration) return baseDur;
  return NS.evalBucket(baseDur, s.enemyBreakDuration, 0.3);
}

function getPostureDamageMultiplier(isParry = false, entity = null) {
  const s = getSkillStats();
  let inc = 0;
  let more = 1;
  if (s && s.postureDamage) {
    inc += s.postureDamage.inc;
    more *= s.postureDamage.more;
  }
  if (isParry && s && s.parryPostureDamage) {
    inc += s.parryPostureDamage.inc;
    more *= s.parryPostureDamage.more;
  }
  const rt = typeof NS.getPlayerRuntimeCombatState === 'function' ? NS.getPlayerRuntimeCombatState() : null;
  const mc = getMasterCharges();
  const cc = rt ? rt.championCharges || 0 : 0;
  const ic = rt ? rt.ironCharges || 0 : 0;
  if (mc > 0 && s && s.masterChargePostureMorePct > 0) {
    more *= 1 + (mc * s.masterChargePostureMorePct) / 100;
  }
  if (cc > 0 && s && s.champChargePostureIncPct > 0) inc += cc * s.champChargePostureIncPct;
  if (mc > 0 && s && s.masterChargePostureIncPct > 0) inc += mc * s.masterChargePostureIncPct;
  if (ic > 0 && s && s.ironChargePostureIncPct > 0) inc += ic * s.ironChargePostureIncPct;

  // 帯磁：体幹ゲージへのダメージが50%（帯磁効果でスケール）上昇
  const a = entity && entity.ailments;
  if (a && a.magnetTimer > 0 && a.magnetPostureVulnPct > 0) {
    more *= 1 + a.magnetPostureVulnPct / 100;
  }
  // SM-93: 敵に発生している状態異常1つにつき体幹ダメージ30%上昇
  if (a && s && s.enemyAilmentPostureMorePct > 0) {
    const enemyAilCount =
      (a.traumaTimer > 0 ? 1 : 0) + (a.magnetTimer > 0 ? 1 : 0) + (a.corrosionTimer > 0 ? 1 : 0);
    if (enemyAilCount > 0) {
      more *= 1 + (enemyAilCount * s.enemyAilmentPostureMorePct) / 100;
    }
  }
  // SM-98: 自機に発生している状態異常1つにつき体幹ダメージ40%上昇（ユニーク「冷めたスープの記憶」の常時外傷・帯磁含む）
  const selfAilCount = rt ? (rt.selfAilmentCount ?? (rt.enemyAilmentTimer > 0 ? 1 : 0)) : 0;
  if (selfAilCount > 0 && s && s.selfAilmentPostureMorePct > 0) {
    more *= 1 + (selfAilCount * s.selfAilmentPostureMorePct) / 100;
  }
  // SM-108: 亀裂（1スタックにつき被体幹ダメージ+2%上昇・最大20スタック）
  if (entity && Array.isArray(entity.fissureTimers) && entity.fissureTimers.length > 0) {
    more *= 1 + (entity.fissureTimers.length * 2) / 100;
  }
  // SM-186: 熱ダメージを受けている敵に対する体幹ダメージ+20%上昇
  if (entity && entity.heatBurn && entity.heatBurn.dps > 0.5 && s && s.burningEnemyPostureMorePct > 0) {
    more *= 1 + s.burningEnemyPostureMorePct / 100;
  }
  // SM-173: 過負荷（体幹ダメージ+20%上昇）
  if (rt && rt.overloadTimer > 0 && s && s.overloadMorePct > 0) {
    more *= 1 + s.overloadMorePct / 100;
  }
  // SM-207: 電磁クリ時4秒間体幹ダメージ+20%上昇
  if (rt && rt.emCritBuffTimer > 0 && s && s.emCritPostureMorePct > 0) {
    more *= 1 + s.emCritPostureMorePct / 100;
  }
  return Math.max(0.1, (1 + inc / 100) * more);
}

function hasAnyAilment(entity) {
  const a = entity && entity.ailments;
  if (!a) return false;
  return a.traumaTimer > 0 || a.magnetTimer > 0;
}

const ENEMY_BASE_DR_BOSS = 40; // ボス基礎ダメージ軽減率 40%
const ENEMY_BASE_DR_MOB = 0; // 雑魚基礎ダメージ軽減率 0%
const CORROSION_DURATION = 4.0; // 腐食の持続時間（秒）

function getEffectiveEnemyDrPct(entity, isBossFallback = false, isHit = false) {
  const diff = getDiffScale();
  const baseDr =
    typeof entity?.baseDamageReductionPct === 'number'
      ? entity.baseDamageReductionPct
      : isBossFallback
      ? ENEMY_BASE_DR_BOSS
      : ENEMY_BASE_DR_MOB;
  const keyBonusDr = diff && diff.enemyDrAddPct ? diff.enemyDrAddPct : 0;
  let dr = Math.min(90, baseDr + keyBonusDr);

  const s = getSkillStats();
  // 1. 腐食（除算）：貫通より先に適用して有利に軽減率を削る（正の値のみ、腐食%分を割合減少）
  const corrTimer = entity && entity.ailments ? entity.ailments.corrosionTimer || 0 : 0;
  const activeCorrPct =
    corrTimer > 0
      ? Math.max(0, Math.min(100, Number(entity.ailments.corrosionPct) || Number(s?.corrosionPct) || 0))
      : 0;
  const hitCorrPct = isHit && s && s.corrosionPct > 0 ? Math.min(100, s.corrosionPct) : 0;
  const effCorrPct = Math.max(activeCorrPct, hitCorrPct);
  if (effCorrPct > 0 && dr > 0) {
    dr = dr * (1 - effCorrPct / 100);
  }

  // 2. 貫通（減算）：腐食の後に減算（0を下回る＝マイナス軽減による被ダメージ上昇も可能）
  const rt = typeof NS.getPlayerRuntimeCombatState === 'function' ? NS.getPlayerRuntimeCombatState() : null;
  let penPct = (s && s.damageReductionPenPct) || 0;
  if (rt && rt.physCritPenTimer > 0 && s && s.physCritPenPct > 0) {
    penPct += s.physCritPenPct;
  }
  const totalCharges = rt ? (rt.masterCharges || 0) + (rt.championCharges || 0) + (rt.ironCharges || 0) : 0;
  if (totalCharges > 0 && s && s.perChargePenPct > 0) {
    penPct += totalCharges * s.perChargePenPct;
  }
  dr -= penPct;

  return Math.max(-100, Math.min(90, dr));
}

function applyEnemyDamageReduction(entity, dmg, isBossFallback = false, isHit = false) {
  if (!(dmg > 0)) return 0;
  const effDr = getEffectiveEnemyDrPct(entity, isBossFallback, isHit);
  return Math.max(0, dmg * (1 - effDr / 100));
}

function applyAilmentBonusToDamage(entity, dmg, isHit = true) {
  let out = dmg;
  const a = entity && entity.ailments;
  // 外傷：ライフへのダメージが20%（外傷効果でスケール）上昇
  if (a && a.traumaTimer > 0 && a.traumaVulnPct > 0) {
    out *= 1 + a.traumaVulnPct / 100;
  }
  // メルトダウンMOD：熱ダメージを受けている敵への融解（被ダメージ上昇）
  const hb = entity && entity.heatBurn;
  if (hb && hb.dps > 0.5 && hb.meltdownVulnPct > 0) {
    out *= 1 + hb.meltdownVulnPct / 100;
  }
  const s = getSkillStats();
  if (hasAnyAilment(entity) && s && s.ailmentTargetDamageMore) {
    out *= Math.max(0.1, 1 + s.ailmentTargetDamageMore.inc / 100) * s.ailmentTargetDamageMore.more;
  }
  return applyEnemyDamageReduction(entity, out, false, isHit);
}

/**
 * 継続ダメージ（熱エリア等・非ヒット扱い）を毎フレーム滑らかに適用する
 * ・ヒットフラッシュ／ヒット音／ヒット時トリガー（覇者チャージ・スプリット等）は一切発生させない
 */
function applySmoothDotDamage(entity, rawDamage, postureChip = 0, effects = null, isBoss = false) {
  if (!entity || !(rawDamage > 0)) return { finalDamage: 0, defeated: false, broke: false };
  if (entity.kind === 'training_dummy' && typeof entity.takeDotDamage === 'function') {
    return entity.takeDotDamage(rawDamage, postureChip, effects);
  }
  if (entity.alive === false || entity.hp <= 0) {
    return { finalDamage: 0, defeated: false, broke: false };
  }

  let mult = 1;
  if (entity.isBroken) {
    const baseMult = isBoss
      ? (entity.cfg && entity.cfg.breakDamageMultiplier) || ENEMY_CONFIG.breakDamageMultiplier
      : MOB_CONFIG.saberStunDamageMult;
    mult = getEffectiveBreakMultiplier(baseMult, false);
  }
  const finalDamage = applyAilmentBonusToDamage(entity, rawDamage * mult, false);
  entity.hp = Math.max(0, entity.hp - finalDamage);

  let broke = false;
  if (postureChip > 0 && !entity.isBroken && typeof entity.applyPostureDamage === 'function') {
    const pr = entity.applyPostureDamage(postureChip, effects);
    if (pr && pr.broke) broke = true;
  }

  if (entity.isBroken && entity.hp > 0) {
    tryBreakExecute(entity, effects);
  }

  const defeated = entity.hp <= 0;
  if (defeated && !isBoss) {
    entity.alive = false;
    if (effects) {
      if (entity.kind === 'destructible_target') {
        effects.playEnemyBreak(entity.x, entity.y, false);
        effects.spawnFloatingText(entity.x, entity.y - entity.radius - 20, 'TARGET DESTROYED', '#ffe066', 1.3, 0.9);
      } else {
        effects.playMobDefeat(entity.x, entity.y, '#ff9f43');
      }
    }
  } else if (defeated && isBoss && entity.unitColor) {
    entity.alive = false;
    if (effects) {
      effects.playEnemyBreak(entity.x, entity.y, true);
      effects.spawnFloatingText(entity.x, entity.y - 40, `${entity.bossName} DOWN`, entity.unitColor, 1.3, 0.9);
    }
  }

  return { finalDamage, defeated, broke };
}

function tryBreakExecute(entity, effects) {
  const s = getSkillStats();
  if (!s || !(s.breakExecuteThresholdPct > 0)) return false;
  if (entity.hp <= 0) return false;
  if (entity.hp <= entity.maxHp * (s.breakExecuteThresholdPct / 100)) {
    entity.hp = 0;
    effects.spawnFloatingText(
      entity.x,
      entity.y - entity.radius - 36,
      'EXECUTE',
      '#ff4757',
      1.55,
      0.95
    );
    effects.spawnRing(entity.x, entity.y, entity.radius * 0.5, entity.radius * 2.5, '#ff4757', 5, 0.34);
    effects.playEnemyBreak(entity.x, entity.y, Boolean(entity.bossName));
    return true;
  }
  return false;
}

// ============================================================
// 敵（テスト用ボス）設定定数（調整用パラメータ）
// ============================================================
const ENEMY_CONFIG = {
  radius: 52, // 従来の約2倍サイズ
  maxHp: 840, // ボス基礎ダメージ軽減40%導入に併せて調整（旧1400 × 0.6）
  maxPosture: 100,
  moveSpeed: 150,

  // ボス飛来演出
  entranceFlyDuration: 0.72,
  entrancePostLandDelay: 0.55,

  // 体幹＆ブレイク
  breakDuration: 3.0, // ブレイク中の無防備時間（秒）
  breakDamageMultiplier: 2.75, // ブレイク中の被ダメージ倍率（2.5〜3倍）
  postureRegenDelay: 3.5, // 非ブレイク時、弾かれずに経過すると回復開始（秒）
  postureRegenRate: 10, // 体幹の自動回復速度 / 秒
  parryMeleePostureDamage: 35, // 近接弾き成功時の体幹ダメージ（3回で確実にブレイク）
  saberPostureChip: 3, // セイバー通常ヒット時の微小体幹ダメージ

  // 機敏なステップ移動（ちょこまか動き回るパラメータ）
  skitterSpeed: 470, // 短いステップ移動の初速
  skitterBurstMin: 0.12, // 1ステップの移動時間（最小）
  skitterBurstMax: 0.2, // 1ステップの移動時間（最大）
  skitterPauseMin: 0.05, // ステップ間の急停止・切り返しタメ（最小）
  skitterPauseMax: 0.11, // ステップ間の急停止・切り返しタメ（最大）

  // AI間合い・行動間隔（2倍サイズに合わせて調整）
  closeRange: 225,
  actionCooldownMin: 0.5,
  actionCooldownMax: 0.85,

  // 遠距離：単発弾
  singleShotTelegraph: 0.38,
  singleShotSpeed: BULLET_CONFIG.enemySpeed,
  singleShotRecover: 0.3,

  // 遠距離：3連射弾
  burstTelegraph: 0.42,
  burstCount: 3,
  burstInterval: 0.24,
  burstSpeed: BULLET_CONFIG.enemySpeed * 1.04,
  burstRecover: 0.38,

  // 遠〜中距離：突進斬り
  lungeTelegraph: 0.54,
  lungeLockRemaining: 0.2, // 予備動作残り0.2sで方向ロック
  lungePullbackDist: 48, // 突進前に後方へわずかに下がる予備動作距離
  lungeDuration: 0.2,
  lungeMaxDist: 360,
  lungeActive: 0.13,
  lungeSlashRange: 170,
  lungeSlashArc: (132 * Math.PI) / 180,
  lungeDamage: 24,
  lungeRecover: 0.42,

  // 弾丸チャージ粒子
  shotGatherInterval: 0.028,

  // 近距離：薙ぎ払い
  sweepTelegraph: 0.5,
  sweepLockRemaining: 0.18,
  sweepActive: 0.13,
  sweepRange: 182,
  sweepArc: (145 * Math.PI) / 180,
  sweepDamage: 22,
  sweepRecover: 0.36,

  // 近距離：2連撃
  combo1Telegraph: 0.46,
  combo1LockRemaining: 0.16,
  combo1Active: 0.12,
  comboBetweenDelay: 0.14,
  combo2Telegraph: 0.36,
  combo2LockRemaining: 0.14,
  combo2Active: 0.13,
  comboRange: 176,
  comboArc: (138 * Math.PI) / 180,
  comboDamage: 18,
  comboRecover: 0.46,

  // 予備動作の直前フラッシュ（弾きタイミング合図）
  parryGlintLeadTime: 0.15,
};

// ============================================================
// Mission 2 ボス：MISSILE MAN 設定定数（調整用パラメータ）
// ============================================================
const MISSILE_MAN_CONFIG = {
  bossName: 'MISSILE MAN',
  radius: 50,
  maxHp: 1020, // ボス基礎ダメージ軽減40%導入に併せて調整（旧1700 × 0.6）
  maxPosture: 110,

  // 飛来演出
  entranceFlyDuration: 0.72,
  entrancePostLandDelay: 0.55,

  // 体幹＆ブレイク
  breakDuration: 3.0,
  breakDamageMultiplier: 2.75,
  postureRegenDelay: 3.6,
  postureRegenRate: 9,
  parryMeleePostureDamage: 35,
  saberPostureChip: 3,

  // ゆらゆらランダム移動（正面にプレイヤーを捉え続ける）
  swaySpeed: 155,
  swayWanderIntervalMin: 0.65,
  swayWanderIntervalMax: 1.35,
  preferredMinDist: 230,
  preferredMaxDist: 420,

  // 行動間隔＆間合い
  closeRange: 220,
  actionCooldownMin: 0.55,
  actionCooldownMax: 0.95,

  // 左右ミサイル連射（各10発・計20発）
  missileTelegraph: 0.44,
  missilePairsCount: 10, // 左右それぞれ10発ずつ
  missileFireInterval: 0.095,
  missileRecover: 0.28,
  missileToDashSlashChance: 0.78, // ミサイル後は高確率でダッシュ斬りへ派生

  // ダッシュ斬り（振りかぶり → 突進しながら斬撃）
  dashSlashTelegraph: 0.52,
  dashSlashLockRemaining: 0.18,
  dashSlashPullbackDist: 40,
  dashSlashDuration: 0.25,
  dashSlashMaxDist: 360,
  dashSlashRange: 174,
  dashSlashArc: (140 * Math.PI) / 180,
  dashSlashDamage: 24,
  dashSlashRecover: 0.48,

  // 遠距離：3連射弾（赤い収束粒子）
  shotTelegraph: 0.42,
  shotBurstCount: 3,
  shotBurstInterval: 0.24,
  shotSpeed: BULLET_CONFIG.enemySpeed,
  shotRecover: 0.4,
  shotGatherInterval: 0.03,

  // 近距離：薙ぎ払い
  sweepTelegraph: 0.48,
  sweepLockRemaining: 0.16,
  sweepActive: 0.13,
  sweepRange: 176,
  sweepArc: (145 * Math.PI) / 180,
  sweepDamage: 22,
  sweepRecover: 0.42,

  parryGlintLeadTime: 0.15,
};

// ============================================================
// 雑魚敵（敵A: 飛来射撃 / 敵B: 漂流セイバー）設定定数
// ============================================================
const MOB_CONFIG = {
  // 敵A：画面外から飛来して静止し、弾丸を撃つ
  shooterRadius: 17,
  shooterMaxHp: 42,
  shooterFlyDuration: 0.68,
  shooterFireCooldownMin: 1.15,
  shooterFireCooldownMax: 1.75,
  shooterTelegraph: 0.46,
  shooterBulletSpeed: 375,
  shooterBulletDamage: 12,
  shooterProgressValue: 7,

  // 敵B：漂うように接近し、セイバーを振る
  saberRadius: 18,
  saberMaxHp: 56,
  saberDriftSpeed: 118,
  saberSwayFreq: 2.8,
  saberSwayAmp: 58,
  saberTriggerRange: 98,
  saberTelegraph: 0.44,
  saberActive: 0.11,
  saberRange: 88,
  saberArc: (125 * Math.PI) / 180,
  saberDamage: 15,
  saberRecover: 0.52,
  saberParryStun: 1.25,
  saberStunDamageMult: 2.0,
  saberProgressValue: 8,
  parryGlintLeadTime: 0.15,
};

class Enemy {
  constructor(x, y) {
    this.bossName = 'TEST SENTINEL';
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.PI;
    this.radius = ENEMY_CONFIG.radius;

    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.baseDamageReductionPct = ENEMY_BASE_DR_BOSS;
    const baseHp = this.isUber ? 1440 : ENEMY_CONFIG.maxHp;
    this.maxHp = Math.round(baseHp * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(ENEMY_CONFIG.maxPosture * diff.postureMult);
    this.posture = this.maxPosture;
    this.postureRegenDelayTimer = 0;

    this.isBroken = false;
    this.breakTimer = 0;
    this.currentBreakDuration = ENEMY_CONFIG.breakDuration;
    this.hitFlashTimer = 0;
    this.parryStaggerTimer = 0;
    this.lastHitSaberSwingId = -1;

    // AIステート
    this.state = 'stalk'; // 'stalk' | 'shot_single' | 'shot_burst' | 'lunge_slash' | 'melee_sweep' | 'melee_combo' | 'broken'
    this.phase = 'idle'; // 'idle' | 'telegraph' | 'lunge' | 'active' | 'between' | 'recover'
    this.stateTimer = 0.85;
    this.phaseTimer = 0;
    this.phaseDuration = 0;

    this.attackAngle = Math.PI;
    this.burstShotsLeft = 0;
    this.comboStep = 0;
    this.swingDir = 1;
    this.activeAttackId = 0;
    this.attackHitResolved = false;

    // 飛来演出用
    this.entranceStartX = x;
    this.entranceStartY = y;
    this.entranceTargetX = x;
    this.entranceTargetY = y;
    this.entranceTimer = 0;
    this.entranceLanded = false;

    // 突進用座標
    this.lungeOriginX = x;
    this.lungeOriginY = y;
    this.lungeStartX = x;
    this.lungeStartY = y;
    this.lungeTargetX = x;
    this.lungeTargetY = y;

    // 予備動作エフェクト用タイマー
    this.chargeParticleTimer = 0;

    // 行動バリエーション・機敏ステップ移動用
    this.lastPattern = '';
    this.repeatCount = 0;
    this.strafeDir = 1;
    this.stepPhase = 'pause'; // 'burst' | 'pause'
    this.stepTimer = 0.08;
    this.stepAngle = Math.PI;
    this.stepAfterimageTimer = 0;

    this.isUber = Boolean(this.isUber);
    this.uberPhantomSlash = null;
    this.uberHoloBits = [];
    this.uberActionCd = 1.2;
    this.uberComboStreak = 0;
  }

  enableUberMode() {
    this.isUber = true;
    this.bossName = '★ UBER TEST SENTINEL';
    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.maxHp = Math.round(1440 * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(ENEMY_CONFIG.maxPosture * diff.postureMult);
    this.posture = this.maxPosture;
    this.uberPhantomSlash = null;
    this.uberHoloBits = [];
    this.uberActionCd = 0.8;
    this.uberComboStreak = 0;
  }

  startEntrance(startX, startY, targetX, targetY) {
    this.reset(targetX, targetY);
    this.x = startX;
    this.y = startY;
    this.entranceStartX = startX;
    this.entranceStartY = startY;
    this.entranceTargetX = targetX;
    this.entranceTargetY = targetY;
    this.entranceTimer = ENEMY_CONFIG.entranceFlyDuration;
    this.entranceLanded = false;
    this.state = 'entering';
    this.phase = 'fly';
    this.angle = Math.atan2(targetY - startY, targetX - startX);
  }

  getActiveMeleeAttack() {
    if (this.isBroken || this.phase !== 'active' || this.attackHitResolved) {
      return null;
    }
    if (this.state === 'melee_sweep') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: ENEMY_CONFIG.sweepRange,
        arcAngle: ENEMY_CONFIG.sweepArc,
        damage: Math.round(ENEMY_CONFIG.sweepDamage * (this.damageMult || 1)),
        onHitDebuff: this.isUber ? { kind: 'corrosion', duration: 8.0, drSubPct: 40, guardSubPct: 25 } : null,
        onHitAilment: this.isUber ? { kind: 'trauma', amount: 85 } : null,
      };
    }
    if (this.state === 'melee_combo') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: ENEMY_CONFIG.comboRange,
        arcAngle: ENEMY_CONFIG.comboArc,
        damage: Math.round(ENEMY_CONFIG.comboDamage * (this.damageMult || 1)),
        onHitDebuff: this.isUber ? { kind: 'corrosion', duration: 8.0, drSubPct: 40, guardSubPct: 25 } : null,
        onHitAilment: this.isUber ? { kind: 'trauma', amount: 80 } : null,
      };
    }
    if (this.state === 'lunge_slash') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: ENEMY_CONFIG.lungeSlashRange,
        arcAngle: ENEMY_CONFIG.lungeSlashArc,
        damage: Math.round(ENEMY_CONFIG.lungeDamage * (this.damageMult || 1)),
        onHitDebuff: this.isUber ? { kind: 'corrosion', duration: 8.0, drSubPct: 45, guardSubPct: 30 } : null,
        onHitAilment: this.isUber ? { kind: 'trauma', amount: 95 } : null,
      };
    }
    return null;
  }

  markMeleeResolved() {
    this.attackHitResolved = true;
  }

  onMeleeParried(playerX, playerY, effects) {
    this.attackHitResolved = true;
    const s = getSkillStats();
    const postureMult = getPostureDamageMultiplier(true, this);
    // CL-45-06 / CL-58-06: パリィ時、敵の現在体幹ゲージのX%に等しい値を体幹ダメージとして与える
    const ratioPosture =
      s && s.parryPostureRatioDmgPct > 0 && this.posture > 0
        ? this.posture * (s.parryPostureRatioDmgPct / 100)
        : 0;
    const totalPostureDmg = (ENEMY_CONFIG.parryMeleePostureDamage + ratioPosture) * postureMult;
    this.posture = Math.max(0, this.posture - totalPostureDmg);
    this.postureRegenDelayTimer = ENEMY_CONFIG.postureRegenDelay;
    this.parryStaggerTimer = 0.14;
    if (this.isUber && this.uberPhantomSlash) {
      this.uberPhantomSlash = null;
      this.posture = Math.max(0, this.posture - totalPostureDmg * 0.45);
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - this.radius - 44, 'PHANTOM INTERRUPT', '#6ef7ff', 1.05, 0.65);
      }
    }
    if (ratioPosture > 0 && effects) {
      const pLbl = NS.tr ? NS.tr('体幹', 'POSTURE') : '体幹';
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `${pLbl} -${Math.round(ratioPosture * postureMult)}`, '#ffe066', 0.95, 0.55);
    }

    // 弾かれた軽いノックバック
    const pushAngle = Math.atan2(this.y - playerY, this.x - playerX);
    this.x += Math.cos(pushAngle) * 14;
    this.y += Math.sin(pushAngle) * 14;

    if (this.posture <= 0 && !this.isBroken) {
      this.enterBreak(effects);
      return { broke: true };
    }
    return { broke: false };
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.isBroken || rawPosture <= 0) return { broke: false };
    const postureMult = getPostureDamageMultiplier(false, this);
    this.posture = Math.max(0, this.posture - rawPosture * postureMult);
    this.postureRegenDelayTimer = ENEMY_CONFIG.postureRegenDelay;
    if (this.posture <= 0) {
      this.enterBreak(effects);
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, postureChip, effects, isMelee = false) {
    const isBreakCrit = this.isBroken;
    const multiplier = isBreakCrit
      ? getEffectiveBreakMultiplier(ENEMY_CONFIG.breakDamageMultiplier, isMelee)
      : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * multiplier);

    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.13;

    let broke = false;
    if (!this.isBroken && postureChip > 0) {
      const postureMult = getPostureDamageMultiplier(false, this);
      this.posture = Math.max(0, this.posture - postureChip * postureMult);
      this.postureRegenDelayTimer = ENEMY_CONFIG.postureRegenDelay;
      if (this.posture <= 0) {
        this.enterBreak(effects);
        broke = true;
      }
    }

    const postureReach =
      !this.isBroken && this.maxPosture > 0 && this.posture > 0 && this.posture / this.maxPosture <= 0.25
        ? 1 - this.posture / (this.maxPosture * 0.25)
        : 0;
    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit, postureReach);
    const executed = this.isBroken ? tryBreakExecute(this, effects) : false;
    return { finalDamage, isBreakCrit, broke, executed };
  }

  // 余波など「他補正で一切スケールされない特殊ダメージ」専用（ただし敵ダメージ軽減率・腐食・貫通は適用）
  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), true);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.13;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.isBroken ? tryBreakExecute(this, effects) : false;
    return { finalDamage, isBreakCrit: false, broke: false, executed };
  }

  enterBreak(effects) {
    this.isBroken = true;
    this.posture = 0;
    this.currentBreakDuration = getEffectiveBreakDuration(ENEMY_CONFIG.breakDuration);
    this.breakTimer = this.currentBreakDuration;
    this.state = 'broken';
    this.phase = 'idle';
    this.attackHitResolved = true;
    this.vx = 0;
    this.vy = 0;
    effects.playEnemyBreak(this.x, this.y, true);
    notifyEnemyBroken(this);
    tryBreakExecute(this, effects);
  }

  update(dt, player, arenaWidth, arenaHeight, bullets, effects) {
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.parryStaggerTimer > 0) this.parryStaggerTimer = Math.max(0, this.parryStaggerTimer - dt);

    // ---- 飛来登場演出 ----
    if (this.state === 'stunned') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'hover';
        this.isBroken = false;
        this.timer = 0.7;
      }
      return;
    } else if (this.state === 'entering') {
      this.entranceTimer -= dt;
      if (this.phase === 'fly') {
        const p = 1 - Math.max(0, this.entranceTimer) / ENEMY_CONFIG.entranceFlyDuration;
        const ease = 1 - Math.pow(1 - p, 3);
        this.x = this.entranceStartX + (this.entranceTargetX - this.entranceStartX) * ease;
        this.y = this.entranceStartY + (this.entranceTargetY - this.entranceStartY) * ease;
        this.angle = Math.atan2(player.y - this.y, player.x - this.x);
        if (Math.random() < 0.75) {
          effects.spawnAfterimage(this.x, this.y, this.radius, this.angle, '#ff4757', 0.22);
        }
        if (this.entranceTimer <= 0) {
          this.x = this.entranceTargetX;
          this.y = this.entranceTargetY;
          this.phase = 'landed';
          this.entranceLanded = true;
          this.entranceTimer = ENEMY_CONFIG.entrancePostLandDelay;
          effects.playBossLand(this.x, this.y);
        }
      } else {
        this.angle = this._turnToward(
          this.angle,
          Math.atan2(player.y - this.y, player.x - this.x),
          8 * dt
        );
        if (this.entranceTimer <= 0) {
          this._returnToStalk();
        }
      }
      return;
    }

    // ---- 体幹ブレイク状態 ----
    if (this.isBroken) {
      this.breakTimer -= dt;
      if (this.breakTimer <= 0) {
        this.isBroken = false;
        this.posture = this.maxPosture;
        this.postureRegenDelayTimer = 0;
        this.state = 'stalk';
        this.phase = 'idle';
        this.stateTimer = 0.55;
        effects.spawnRing(this.x, this.y, this.radius, this.radius + 45, '#ff9f43', 3, 0.25);
      }
      this._clampToArena(arenaWidth, arenaHeight);
      return;
    }

    // ---- 非ブレイク時の体幹自動回復 ----
    if (this.postureRegenDelayTimer > 0) {
      this.postureRegenDelayTimer = Math.max(0, this.postureRegenDelayTimer - dt);
    } else if (this.posture < this.maxPosture) {
      this.posture = Math.min(this.maxPosture, this.posture + ENEMY_CONFIG.postureRegenRate * dt);
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const angleToPlayer = Math.atan2(dy, dx);

    // ---- UBER残像十字斬撃＆ホロビット更新（常時進行） ----
    if (this.isUber) {
      if (this.uberActionCd > 0) this.uberActionCd = Math.max(0, this.uberActionCd - dt);
      if (this.uberPhantomSlash) {
        const ps = this.uberPhantomSlash;
        ps.timer -= dt;
        if (ps.timer <= 0 && !ps.fired) {
          ps.fired = true;
          effects.spawnRing((ps.x1 + ps.x2) * 0.5, (ps.y1 + ps.y2) * 0.5, 10, 72, '#ffffff', 4, 0.22);
          effects.spawnAfterimage(ps.x1, ps.y1, this.radius * 0.85, ps.angle, '#e2e8f0', 0.24);
          effects.spawnAfterimage(ps.x2, ps.y2, this.radius * 0.85, ps.angle, '#ff4d5a', 0.24);
          const hit = NS.segmentCircleIntersects
            ? NS.segmentCircleIntersects(ps.x1, ps.y1, ps.x2, ps.y2, player.x, player.y, player.radius + 24)
            : Math.hypot(player.x - (ps.x1 + ps.x2) * 0.5, player.y - (ps.y1 + ps.y2) * 0.5) <= 130;
          if (hit) {
            const dmg = Math.round(ENEMY_CONFIG.lungeDamage * 0.9 * (this.damageMult || 1));
            const res = player.resolveIncomingAttack(ps.x1, ps.y1, dmg, 'melee', effects, null, true);
            if (res.outcome === 'parry') {
              effects.playParryMelee(res.contactX, res.contactY, res.attackAngle);
              this.applyPostureDamage(24, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
            } else if (res.outcome === 'hit') {
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('corrosion', { duration: 8.0, drSubPct: 45, guardSubPct: 30 }, effects);
              }
              if (typeof player.addPlayerAilmentBuildup === 'function') {
                player.addPlayerAilmentBuildup('trauma', 95, effects);
              }
              effects.playHitPlayer(player.x, player.y, ps.angle);
            }
          }
          ps.fadeTimer = 0.22;
        } else if (ps.fired) {
          ps.fadeTimer -= dt;
          if (ps.fadeTimer <= 0) this.uberPhantomSlash = null;
        }
      }
      if (this.uberHoloBits.length > 0) {
        for (let i = this.uberHoloBits.length - 1; i >= 0; i--) {
          const bit = this.uberHoloBits[i];
          bit.timer -= dt;
          if (!bit.fired) {
            if (bit.timer > 0.2) {
              bit.angle = Math.atan2(player.y - bit.y, player.x - bit.x);
            }
            if (bit.timer <= 0) {
              bit.fired = true;
              bit.fade = 0.25;
              for (const spreadOff of [-0.18, 0, 0.18]) {
                bullets.push(
                  new Bullet(bit.x, bit.y, bit.angle + spreadOff, {
                    owner: 'enemy',
                    sourceEnemy: this,
                    speed: 480,
                    radius: 8,
                    damage: Math.round(BULLET_CONFIG.enemyDamage * 1.15 * (this.damageMult || 1)),
                    style: 'holo_bolt',
                    color: '#38d9ff',
                    onHitDebuff: { kind: 'corrosion', duration: 8.0, drSubPct: 40, guardSubPct: 25 },
                    onHitAilment: { kind: 'trauma', amount: 70 },
                  })
                );
              }
              effects.playEnemyFire(bit.x, bit.y, bit.angle);
            }
          } else {
            bit.fade -= dt;
            if (bit.fade <= 0) this.uberHoloBits.splice(i, 1);
          }
        }
      }
    }

    // ---- 各行動ステート ----
    if (this.state === 'stalk') {
      this._updateAgileStalk(dt, dist, angleToPlayer, arenaWidth, arenaHeight, effects);

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this._chooseNextAction(dist, angleToPlayer, player, arenaWidth, arenaHeight);
      }
    } else if (this.state === 'shot_single') {
      this._updateShotSingle(dt, angleToPlayer, bullets, effects);
    } else if (this.state === 'shot_burst') {
      this._updateShotBurst(dt, angleToPlayer, bullets, effects);
    } else if (this.state === 'lunge_slash') {
      this._updateLungeSlash(dt, player, angleToPlayer, arenaWidth, arenaHeight, effects);
    } else if (this.state === 'melee_sweep') {
      this._updateMeleeSweep(dt, angleToPlayer, effects);
    } else if (this.state === 'melee_combo') {
      this._updateMeleeCombo(dt, angleToPlayer, effects);
    } else if (this.state === 'uber_ring_barrage') {
      this.phaseTimer -= dt;
      this.angle = this._turnToward(this.angle, angleToPlayer, 9 * dt);
      if (this.phaseTimer <= 0) this._returnToStalk();
    }

    this._clampToArena(arenaWidth, arenaHeight);
  }

  _chooseNextAction(dist, angleToPlayer, player, arenaWidth, arenaHeight) {
    if (this.isUber && this.uberActionCd <= 0 && this.uberHoloBits.length === 0 && Math.random() < 0.55) {
      this.uberActionCd = 3.0;
      this.vx = 0;
      this.vy = 0;
      this.state = 'uber_ring_barrage';
      this.phase = 'deploy';
      this.phaseDuration = 0.72;
      this.phaseTimer = 0.72;
      this.attackAngle = angleToPlayer;
      this.angle = angleToPlayer;
      const baseA = Math.random() * Math.PI * 2;
      const ringR = 260;
      const bitCount = 10;
      for (let k = 0; k < bitCount; k++) {
        const a = baseA + (k / bitCount) * Math.PI * 2;
        const bx = Math.max(46, Math.min(arenaWidth - 46, player.x + Math.cos(a) * ringR));
        const by = Math.max(46, Math.min(arenaHeight - 46, player.y + Math.sin(a) * ringR));
        this.uberHoloBits.push({
          x: bx,
          y: by,
          angle: Math.atan2(player.y - by, player.x - bx),
          timer: 0.62 + k * 0.08,
          maxTimer: 0.62 + k * 0.08,
          fired: false,
          fade: 0.25,
        });
      }
      return;
    }

    let candidates;
    if (dist <= ENEMY_CONFIG.closeRange) {
      candidates = this.isUber ? ['melee_sweep', 'melee_combo', 'lunge_slash'] : ['melee_sweep', 'melee_combo'];
    } else {
      candidates = ['shot_single', 'shot_burst', 'lunge_slash'];
    }

    // 同じ行動の連続を抑制
    let choice = candidates[Math.floor(Math.random() * candidates.length)];
    if (choice === this.lastPattern && this.repeatCount >= 1 && candidates.length > 1) {
      const alt = candidates.filter((c) => c !== this.lastPattern);
      choice = alt[Math.floor(Math.random() * alt.length)];
    }

    if (choice === this.lastPattern) {
      this.repeatCount += 1;
    } else {
      this.lastPattern = choice;
      this.repeatCount = 0;
    }

    this.vx = 0;
    this.vy = 0;
    this.state = choice;
    this.attackAngle = angleToPlayer;
    this.angle = angleToPlayer;
    this.attackHitResolved = false;

    if (choice === 'shot_single') {
      this.phase = 'telegraph';
      this.phaseDuration = ENEMY_CONFIG.singleShotTelegraph;
      this.phaseTimer = this.phaseDuration;
      this.chargeParticleTimer = 0;
    } else if (choice === 'shot_burst') {
      this.phase = 'telegraph';
      this.phaseDuration = ENEMY_CONFIG.burstTelegraph;
      this.phaseTimer = this.phaseDuration;
      this.burstShotsLeft = ENEMY_CONFIG.burstCount + (this.isUber ? 2 : 0);
      this.chargeParticleTimer = 0;
    } else if (choice === 'lunge_slash') {
      this.phase = 'telegraph';
      this.phaseDuration = ENEMY_CONFIG.lungeTelegraph;
      this.phaseTimer = this.phaseDuration;
      this.swingDir *= -1;
      this.lungeOriginX = this.x;
      this.lungeOriginY = this.y;
      this.chargeParticleTimer = 0;
      this._computeLungeTarget(player, arenaWidth, arenaHeight);
    } else if (choice === 'melee_sweep') {
      this.phase = 'telegraph';
      this.phaseDuration = ENEMY_CONFIG.sweepTelegraph;
      this.phaseTimer = this.phaseDuration;
      this.swingDir *= -1;
    } else if (choice === 'melee_combo') {
      this.comboStep = 1;
      this.phase = 'telegraph';
      this.phaseDuration = ENEMY_CONFIG.combo1Telegraph;
      this.phaseTimer = this.phaseDuration;
      this.swingDir *= -1;
    }
  }

  _updateAgileStalk(dt, dist, angleToPlayer, arenaWidth, arenaHeight, effects) {
    // 視線は機敏にプレイヤーを追従
    this.angle = this._turnToward(this.angle, angleToPlayer, 15 * dt);
    this.stepTimer -= dt;

    if (this.stepPhase === 'burst') {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      // ステップ終盤で軽く減速してキレを出す
      const drag = Math.pow(0.95, dt * 60);
      this.vx *= drag;
      this.vy *= drag;

      this.stepAfterimageTimer -= dt;
      if (this.stepAfterimageTimer <= 0) {
        this.stepAfterimageTimer = 0.055;
        effects.spawnAfterimage(this.x, this.y, this.radius * 0.92, this.angle, '#ff4757', 0.11);
      }

      if (this.stepTimer <= 0) {
        this.stepPhase = 'pause';
        this.stepTimer =
          ENEMY_CONFIG.skitterPauseMin +
          Math.random() * (ENEMY_CONFIG.skitterPauseMax - ENEMY_CONFIG.skitterPauseMin);
      }
    } else {
      // 急停止してピタッと止まり、次の切り返しに備える
      const stopDrag = Math.pow(0.6, dt * 60);
      this.vx *= stopDrag;
      this.vy *= stopDrag;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      if (this.stepTimer <= 0) {
        this._startAgileStep(dist, angleToPlayer, arenaWidth, arenaHeight, effects);
      }
    }
  }

  _startAgileStep(dist, angleToPlayer, arenaWidth, arenaHeight, effects) {
    // 高頻度で左右切り返しを入れて「ちょこまか」した動きにする
    if (Math.random() < 0.72) {
      this.strafeDir *= -1;
    }

    let offset;
    if (dist < 130) {
      // 近すぎるときは素早い横ステップまたは短いバックステップ
      offset =
        Math.random() < 0.55
          ? this.strafeDir * (1.25 + Math.random() * 0.55)
          : this.strafeDir * (2.2 + Math.random() * 0.6);
    } else if (dist < 300) {
      // 中距離はジグザグに回り込み・フェイントステップ
      offset = this.strafeDir * (0.85 + Math.random() * 0.75);
    } else {
      // 遠距離は斜めに素早く間合いを詰める
      offset = this.strafeDir * (0.45 + Math.random() * 0.5);
    }

    let stepDir = angleToPlayer + offset;

    // 画面端付近では中央寄りへ弾くように補正（壁に詰まらない）
    const edgeMargin = 115;
    if (
      this.x < edgeMargin ||
      this.x > arenaWidth - edgeMargin ||
      this.y < edgeMargin ||
      this.y > arenaHeight - edgeMargin
    ) {
      const toCenter = Math.atan2(arenaHeight * 0.5 - this.y, arenaWidth * 0.5 - this.x);
      stepDir = toCenter + (Math.random() - 0.5) * 0.9;
    }

    this.stepAngle = stepDir;
    const speed = ENEMY_CONFIG.skitterSpeed * (0.9 + Math.random() * 0.2);
    this.vx = Math.cos(stepDir) * speed;
    this.vy = Math.sin(stepDir) * speed;
    this.stepPhase = 'burst';
    this.stepTimer =
      ENEMY_CONFIG.skitterBurstMin +
      Math.random() * (ENEMY_CONFIG.skitterBurstMax - ENEMY_CONFIG.skitterBurstMin);
    this.stepAfterimageTimer = 0.02;

    // 蹴り出しの小さな火花
    effects.spawnSparks(this.x, this.y, 4, {
      color: '#ff8a65',
      secondaryColor: '#ff4757',
      speedMin: 70,
      speedMax: 160,
      angle: stepDir + Math.PI,
      spread: 0.85,
      lifeMin: 0.08,
      lifeMax: 0.14,
      length: 7,
      width: 1.8,
    });
  }

  _returnToStalk() {
    this.state = 'stalk';
    this.phase = 'idle';
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    // 攻撃終了後すぐ機敏に1ステップ蹴り出せるよう pause をごく短くする
    this.stepPhase = 'pause';
    this.stepTimer = 0.02;
    if (this.isUber) {
      this.uberComboStreak = (this.uberComboStreak || 0) + 1;
      if (this.uberComboStreak >= 5) {
        this.uberComboStreak = 0;
        this.stateTimer = 0.85;
      } else {
        this.stateTimer = 0.08 + Math.random() * 0.08;
      }
    } else {
      this.stateTimer =
        ENEMY_CONFIG.actionCooldownMin +
        Math.random() * (ENEMY_CONFIG.actionCooldownMax - ENEMY_CONFIG.actionCooldownMin);
    }
  }

  _fireBullet(angle, speed, bullets, effects, fanCount = 1) {
    const muzzleDist = this.radius + 12;
    const dmg = Math.round(BULLET_CONFIG.enemyDamage * (this.damageMult || 1));
    const count = Math.max(1, fanCount);
    const step = count >= 5 ? 0.16 : 0.19;
    const mid = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const a = angle + (i - mid) * step;
      const bx = this.x + Math.cos(a) * muzzleDist;
      const by = this.y + Math.sin(a) * muzzleDist;
      bullets.push(
        new Bullet(bx, by, a, {
          owner: 'enemy',
          speed,
          damage: dmg,
          sourceEnemy: this,
          onHitDebuff: this.isUber ? { kind: 'corrosion', duration: 8.0, drSubPct: 40, guardSubPct: 25 } : null,
          onHitAilment: this.isUber ? { kind: 'trauma', amount: 65 } : null,
        })
      );
    }
    effects.playEnemyFire(this.x + Math.cos(angle) * muzzleDist, this.y + Math.sin(angle) * muzzleDist, angle);
  }

  _emitShotChargeParticles(dt, effects, intensity = 1) {
    this.chargeParticleTimer -= dt;
    if (this.chargeParticleTimer <= 0) {
      this.chargeParticleTimer = ENEMY_CONFIG.shotGatherInterval;
      const muzzleDist = this.radius + 10;
      const mx = this.x + Math.cos(this.attackAngle) * muzzleDist;
      const my = this.y + Math.sin(this.attackAngle) * muzzleDist;
      effects.spawnGatherParticles(mx, my, Math.max(2, Math.round(3 * intensity)), {
        color: '#ff2a4b',
        secondaryColor: '#ff7b8a',
        radiusMin: 34,
        radiusMax: 84,
        lifeMin: 0.14,
        lifeMax: 0.24,
        size: 3.4,
      });
    }
  }

  _updateShotSingle(dt, angleToPlayer, bullets, effects) {
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 10 * dt);
      this.angle = this.attackAngle;
      const progress = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      this._emitShotChargeParticles(dt, effects, 0.8 + progress * 0.9);
      if (this.phaseTimer <= 0) {
        this._fireBullet(this.attackAngle, ENEMY_CONFIG.singleShotSpeed, bullets, effects, this.isUber ? 5 : 1);
        this.phase = 'recover';
        this.phaseDuration = ENEMY_CONFIG.singleShotRecover * (this.isUber ? 0.45 : 1);
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 4 * dt);
      if (this.phaseTimer <= 0) this._returnToStalk();
    }
  }

  _updateShotBurst(dt, angleToPlayer, bullets, effects) {
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 10 * dt);
      this.angle = this.attackAngle;
      const progress = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      this._emitShotChargeParticles(dt, effects, 1.0 + progress * 1.1);
      if (this.phaseTimer <= 0) {
        this._fireBullet(this.attackAngle, ENEMY_CONFIG.burstSpeed, bullets, effects, this.isUber ? 3 : 1);
        this.burstShotsLeft -= 1;
        this.phase = 'between';
        this.phaseDuration = ENEMY_CONFIG.burstInterval * (this.isUber ? 0.78 : 1);
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'between') {
      this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 8 * dt);
      this.angle = this.attackAngle;
      if (this.burstShotsLeft > 0) {
        this._emitShotChargeParticles(dt, effects, 0.75);
      }
      if (this.phaseTimer <= 0) {
        if (this.burstShotsLeft > 0) {
          this._fireBullet(this.attackAngle, ENEMY_CONFIG.burstSpeed, bullets, effects, this.isUber ? 3 : 1);
          this.burstShotsLeft -= 1;
          if (this.burstShotsLeft > 0) {
            this.phaseTimer = ENEMY_CONFIG.burstInterval * (this.isUber ? 0.78 : 1);
          } else {
            this.phase = 'recover';
            this.phaseDuration = ENEMY_CONFIG.burstRecover * (this.isUber ? 0.45 : 1);
            this.phaseTimer = this.phaseDuration;
          }
        } else {
          this.phase = 'recover';
          this.phaseDuration = ENEMY_CONFIG.burstRecover * (this.isUber ? 0.45 : 1);
          this.phaseTimer = this.phaseDuration;
        }
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 4 * dt);
      if (this.phaseTimer <= 0) this._returnToStalk();
    }
  }

  _computeLungeTarget(player, arenaWidth, arenaHeight, useLockedAngle = false) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const dir = useLockedAngle ? this.attackAngle : Math.atan2(dy, dx);
    const travel = Math.min(ENEMY_CONFIG.lungeMaxDist, Math.max(95, dist - (this.radius + 34)));
    const pad = this.radius + 22;
    this.attackAngle = dir;
    this.angle = dir;
    this.lungeStartX = this.x;
    this.lungeStartY = this.y;
    this.lungeTargetX = Math.max(pad, Math.min(arenaWidth - pad, this.x + Math.cos(dir) * travel));
    this.lungeTargetY = Math.max(pad, Math.min(arenaHeight - pad, this.y + Math.sin(dir) * travel));
  }

  _updateLungeSlash(dt, player, angleToPlayer, arenaWidth, arenaHeight, effects) {
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      const progress = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      if (this.phaseTimer > ENEMY_CONFIG.lungeLockRemaining) {
        this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 11 * dt);
        this.angle = this.attackAngle;
      }

      // 突進予備動作：後方へわずかに下がって身構える（イーズアウト）
      const easePull = 1 - Math.pow(1 - Math.min(1, progress * 1.15), 2);
      const backDist = ENEMY_CONFIG.lungePullbackDist * easePull;
      this.x = this.lungeOriginX - Math.cos(this.attackAngle) * backDist;
      this.y = this.lungeOriginY - Math.sin(this.attackAngle) * backDist;
      this._clampToArena(arenaWidth, arenaHeight);

      // 踏みしめの小さな火花
      this.chargeParticleTimer -= dt;
      if (this.chargeParticleTimer <= 0 && progress < 0.85) {
        this.chargeParticleTimer = 0.08;
        effects.spawnSparks(this.x, this.y, 3, {
          color: '#ffb74d',
          secondaryColor: '#ff6a33',
          speedMin: 60,
          speedMax: 150,
          angle: this.attackAngle,
          spread: 0.9,
          lifeMin: 0.1,
          lifeMax: 0.18,
          length: 7,
          width: 2,
        });
      }

      if (this.phaseTimer <= 0) {
        // 引き切った位置からロック済み方向へ突進開始
        this._computeLungeTarget(player, arenaWidth, arenaHeight, true);
        this.phase = 'lunge';
        this.phaseDuration = ENEMY_CONFIG.lungeDuration;
        this.phaseTimer = this.phaseDuration;
        this.lungeStartX = this.x;
        this.lungeStartY = this.y;
      }
    } else if (this.phase === 'lunge') {
      const p = 1 - Math.max(0, this.phaseTimer) / this.phaseDuration;
      const ease = 1 - Math.pow(1 - p, 2);
      this.x = this.lungeStartX + (this.lungeTargetX - this.lungeStartX) * ease;
      this.y = this.lungeStartY + (this.lungeTargetY - this.lungeStartY) * ease;

      if (Math.random() < 0.6) {
        effects.spawnAfterimage(this.x, this.y, this.radius, this.angle, '#ff6a33', 0.14);
      }

      if (this.phaseTimer <= 0) {
        this.phase = 'active';
        this.phaseDuration = ENEMY_CONFIG.lungeActive;
        this.phaseTimer = this.phaseDuration;
        this.activeAttackId += 1;
        this.attackHitResolved = false;
        effects.playEnemySwing(
          this.x,
          this.y,
          this.attackAngle,
          ENEMY_CONFIG.lungeSlashArc,
          ENEMY_CONFIG.lungeSlashRange,
          this.swingDir,
          true
        );
        if (this.isUber) {
          const crossA = this.attackAngle + Math.PI * 0.5;
          const cx = player.x;
          const cy = player.y;
          const halfLen = 190;
          this.uberPhantomSlash = {
            x1: cx - Math.cos(crossA) * halfLen,
            y1: cy - Math.sin(crossA) * halfLen,
            x2: cx + Math.cos(crossA) * halfLen,
            y2: cy + Math.sin(crossA) * halfLen,
            angle: crossA,
            timer: 0.48,
            maxTimer: 0.48,
            fired: false,
            fadeTimer: 0.22,
          };
        }
      }
    } else if (this.phase === 'active') {
      if (this.phaseTimer <= 0) {
        this.phase = 'recover';
        this.phaseDuration = ENEMY_CONFIG.lungeRecover;
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 4 * dt);
      if (this.phaseTimer <= 0) this._returnToStalk();
    }
  }

  _updateMeleeSweep(dt, angleToPlayer, effects) {
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      if (this.phaseTimer > ENEMY_CONFIG.sweepLockRemaining) {
        this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 9 * dt);
        this.angle = this.attackAngle;
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'active';
        this.phaseDuration = ENEMY_CONFIG.sweepActive;
        this.phaseTimer = this.phaseDuration;
        this.activeAttackId += 1;
        this.attackHitResolved = false;
        effects.playEnemySwing(
          this.x,
          this.y,
          this.attackAngle,
          ENEMY_CONFIG.sweepArc,
          ENEMY_CONFIG.sweepRange,
          this.swingDir,
          true
        );
      }
    } else if (this.phase === 'active') {
      if (this.phaseTimer <= 0) {
        this.phase = 'recover';
        this.phaseDuration = ENEMY_CONFIG.sweepRecover;
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 4 * dt);
      if (this.phaseTimer <= 0) this._returnToStalk();
    }
  }

  _updateMeleeCombo(dt, angleToPlayer, effects) {
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      const lockRem =
        this.comboStep === 1
          ? ENEMY_CONFIG.combo1LockRemaining
          : ENEMY_CONFIG.combo2LockRemaining;
      if (this.phaseTimer > lockRem) {
        this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 10 * dt);
        this.angle = this.attackAngle;
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'active';
        this.phaseDuration =
          this.comboStep === 1 ? ENEMY_CONFIG.combo1Active : ENEMY_CONFIG.combo2Active;
        this.phaseTimer = this.phaseDuration;
        this.activeAttackId += 1;
        this.attackHitResolved = false;
        // 踏み込み感
        this.x += Math.cos(this.attackAngle) * 14;
        this.y += Math.sin(this.attackAngle) * 14;
        effects.playEnemySwing(
          this.x,
          this.y,
          this.attackAngle,
          ENEMY_CONFIG.comboArc,
          ENEMY_CONFIG.comboRange,
          this.swingDir,
          this.comboStep === 2
        );
      }
    } else if (this.phase === 'active') {
      if (this.phaseTimer <= 0) {
        if (this.comboStep === 1) {
          this.phase = 'between';
          this.phaseDuration = ENEMY_CONFIG.comboBetweenDelay;
          this.phaseTimer = this.phaseDuration;
        } else {
          this.phase = 'recover';
          this.phaseDuration = ENEMY_CONFIG.comboRecover;
          this.phaseTimer = this.phaseDuration;
        }
      }
    } else if (this.phase === 'between') {
      this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 11 * dt);
      this.angle = this.attackAngle;
      if (this.phaseTimer <= 0) {
        this.comboStep = 2;
        this.swingDir *= -1;
        this.phase = 'telegraph';
        this.phaseDuration = ENEMY_CONFIG.combo2Telegraph;
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 4 * dt);
      if (this.phaseTimer <= 0) this._returnToStalk();
    }
  }

  _turnToward(current, target, maxStep) {
    const diff = normalizeAngle(target - current);
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  _clampToArena(arenaWidth, arenaHeight) {
    const pad = this.radius + 16;
    this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
    this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
  }

  // ---- 床面ガイドは使用せず、本体モーションと粒子で予兆を表現（UBER専用ギミックのみ鮮明に描画） ----
  drawTelegraph(ctx) {
    if (this.isUber) {
      if (this.uberPhantomSlash) {
        const ps = this.uberPhantomSlash;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (!ps.fired) {
          const p = 1 - Math.max(0, ps.timer) / Math.max(0.01, ps.maxTimer);
          ctx.strokeStyle = p > 0.7 ? 'rgba(255, 224, 102, 0.92)' : 'rgba(226, 232, 240, 0.65)';
          ctx.lineWidth = p > 0.7 ? 5 : 2.5;
          ctx.setLineDash([12, 6]);
          ctx.beginPath();
          ctx.moveTo(ps.x1, ps.y1);
          ctx.lineTo(ps.x2, ps.y2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const a = Math.max(0, ps.fadeTimer / 0.22);
          ctx.globalAlpha = a;
          ctx.strokeStyle = '#ff4d5a';
          ctx.lineWidth = 22 * a;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(ps.x1, ps.y1);
          ctx.lineTo(ps.x2, ps.y2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 7 * a;
          ctx.beginPath();
          ctx.moveTo(ps.x1, ps.y1);
          ctx.lineTo(ps.x2, ps.y2);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (this.uberHoloBits.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const bit of this.uberHoloBits) {
          const alpha = bit.fired ? Math.max(0, bit.fade / 0.25) : 1;
          ctx.globalAlpha = alpha;
          if (!bit.fired) {
            const p = 1 - Math.max(0, bit.timer) / Math.max(0.01, bit.maxTimer);
            ctx.strokeStyle = bit.timer <= 0.2 ? 'rgba(255, 224, 102, 0.85)' : 'rgba(255, 77, 90, 0.45)';
            ctx.lineWidth = bit.timer <= 0.2 ? 2.4 : 1.4;
            ctx.beginPath();
            ctx.moveTo(bit.x, bit.y);
            ctx.lineTo(bit.x + Math.cos(bit.angle) * (160 + p * 340), bit.y + Math.sin(bit.angle) * (160 + p * 340));
            ctx.stroke();
          }
          ctx.save();
          ctx.translate(bit.x, bit.y);
          ctx.rotate(bit.angle);
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = bit.fired ? '#ffffff' : '#38d9ff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-8, -9);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-8, 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    }
    if (this.isBroken || this.state !== 'dash_slash' || this.phase !== 'telegraph') return;
    const progress = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
    const isLocked = this.phaseTimer <= MISSILE_MAN_CONFIG.dashSlashLockRemaining;
    const dist = Math.hypot(this.dashTargetX - this.x, this.dashTargetY - this.y);
    const angle = this.attackAngle;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);

    // 突進進路の警告レーン
    const laneHalfW = this.radius * 0.85;
    const laneAlpha = isLocked ? 0.34 : 0.14 + progress * 0.14;
    const grad = ctx.createLinearGradient(0, 0, dist, 0);
    grad.addColorStop(0, `rgba(255, 140, 26, ${laneAlpha})`);
    grad.addColorStop(0.7, `rgba(255, 42, 75, ${laneAlpha * 1.15})`);
    grad.addColorStop(1, `rgba(255, 224, 102, ${laneAlpha * 0.6})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, -laneHalfW, dist, laneHalfW * 2);

    // レーン外枠の破線
    ctx.strokeStyle = isLocked ? '#fff0a6' : 'rgba(255, 120, 48, 0.85)';
    ctx.lineWidth = isLocked ? 3 : 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(0, -laneHalfW);
    ctx.lineTo(dist, -laneHalfW);
    ctx.moveTo(0, laneHalfW);
    ctx.lineTo(dist, laneHalfW);
    ctx.stroke();
    ctx.setLineDash([]);

    // 進行方向を示すアニメーション矢印（>>>）
    const chevronCount = Math.max(2, Math.floor(dist / 70));
    const shift = (progress * 180) % 70;
    ctx.strokeStyle = isLocked ? '#ffffff' : '#ffe066';
    ctx.lineWidth = 3;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    for (let i = 0; i < chevronCount; i++) {
      const cx = 36 + i * 70 + shift * 0.45;
      if (cx > dist - 14) continue;
      ctx.beginPath();
      ctx.moveTo(cx - 12, -14);
      ctx.lineTo(cx + 4, 0);
      ctx.lineTo(cx - 12, 14);
      ctx.stroke();
    }

    // 収束警告リング
    ctx.strokeStyle = isLocked ? '#ff4757' : '#ffb347';
    ctx.lineWidth = isLocked ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 14 + (1 - progress) * 44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // ---- 敵本体描画 ----
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // 弾かれ時の微小震え
    if (this.parryStaggerTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    }

    if (this.isUber && !this.isBroken) {
      const pulse = 0.72 + 0.28 * Math.sin(performance.now() * 0.009);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // ブレイク状態の残り時間リング＆無防備オーラ
    if (this.isBroken) {
      const effDur = this.currentBreakDuration || ENEMY_CONFIG.breakDuration;
      const ratio = Math.max(0, this.breakTimer / effDur);
      const pulse = 0.6 + 0.4 * Math.sin(this.breakTimer * 18);
      const effMult = getEffectiveBreakMultiplier(ENEMY_CONFIG.breakDamageMultiplier);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 224, 102, ${0.7 + 0.3 * pulse})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        this.radius + 14,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * ratio
      );
      ctx.stroke();

      // 頭上ラベル
      ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066';
      ctx.fillText(`BREAK x${effMult.toFixed(2)}`, 0, -this.radius - 26);
      ctx.restore();
    }

    const isSweepOrComboWindup =
      !this.isBroken &&
      (this.state === 'melee_sweep' || this.state === 'melee_combo') &&
      this.phase === 'telegraph';
    const isLungeWindup =
      !this.isBroken && this.state === 'lunge_slash' && this.phase === 'telegraph';
    const isSweepOrComboGlint =
      isSweepOrComboWindup && this.phaseTimer <= ENEMY_CONFIG.parryGlintLeadTime;
    const isLungeGlint =
      !this.isBroken &&
      this.state === 'lunge_slash' &&
      this.phase === 'lunge' &&
      this.phaseTimer <= ENEMY_CONFIG.parryGlintLeadTime;
    const isMeleeGlint = isSweepOrComboGlint || isLungeGlint;
    const isShotTelegraph =
      !this.isBroken &&
      (this.state === 'shot_single' || this.state === 'shot_burst') &&
      (this.phase === 'telegraph' || (this.phase === 'between' && this.burstShotsLeft > 0));

    const telegraphProgress =
      this.phase === 'telegraph'
        ? 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration)
        : 0;

    // 本体形状（八角形＋コア＋予備動作モーション）
    ctx.save();
    let drawAngle = this.angle;
    let scaleX = 1;
    let scaleY = 1;

    if (isSweepOrComboWindup) {
      // 近接振りかぶり：斬撃方向と逆側へ体をひねり、わずかに後ろへ引く
      const ease = 1 - Math.pow(1 - telegraphProgress, 2);
      drawAngle = this.attackAngle - this.swingDir * 0.62 * ease;
      ctx.translate(
        -Math.cos(this.attackAngle) * 7 * ease,
        -Math.sin(this.attackAngle) * 7 * ease
      );
    } else if (isLungeWindup) {
      // 突進の溜め：進行方向へグッと押し縮めてバネのように身構える
      const ease = 1 - Math.pow(1 - telegraphProgress, 2);
      scaleX = 1 - 0.16 * ease;
      scaleY = 1 + 0.14 * ease;
    } else if (this.state === 'lunge_slash' && this.phase === 'lunge') {
      // 突進中：進行方向へ鋭く伸びる
      scaleX = 1.2;
      scaleY = 0.86;
    } else if (this.state === 'stalk' && this.stepPhase === 'burst') {
      // 機敏なステップ移動中：わずかに前傾ストレッチ
      scaleX = 1.1;
      scaleY = 0.92;
    }

    ctx.rotate(drawAngle);
    ctx.scale(scaleX, scaleY);

    let bodyFill = '#2a1624';
    let bodyStroke = '#ff4757';
    let coreColor = '#ff5e7e';

    if (this.hitFlashTimer > 0) {
      bodyFill = '#ffffff';
      bodyStroke = '#ffe066';
      coreColor = '#ffffff';
    } else if (this.isBroken) {
      const flicker = Math.floor(this.breakTimer * 12) % 2 === 0;
      bodyFill = flicker ? '#4d3b14' : '#33270d';
      bodyStroke = '#ffe066';
      coreColor = '#ffe066';
    } else if (isMeleeGlint) {
      bodyFill = '#5e2c14';
      bodyStroke = '#fff0a6';
      coreColor = '#ffffff';
    } else if (isLungeWindup) {
      bodyFill = '#421d14';
      bodyStroke = '#ff8c42';
      coreColor = '#ffd166';
    } else if (isShotTelegraph) {
      bodyFill = '#42101c';
      bodyStroke = '#ff2a4b';
      coreColor = '#ff6b81';
    }

    // 近接振りかぶり＆スイング中のエネルギー棒（武器を振る見た目）
    const isMeleeActiveSwing =
      !this.isBroken &&
      (this.state === 'melee_sweep' ||
        this.state === 'melee_combo' ||
        this.state === 'lunge_slash') &&
      this.phase === 'active';

    if (isSweepOrComboWindup || isMeleeActiveSwing) {
      let bladeAngle;
      let bladeLen;
      let bladeColor;
      let bladeWidth;

      if (isSweepOrComboWindup) {
        const ease = 1 - Math.pow(1 - telegraphProgress, 2);
        bladeAngle = -this.swingDir * (0.82 + 0.52 * ease);
        bladeLen = this.radius * 1.4 + 26 * ease;
        bladeColor = isSweepOrComboGlint ? '#fff3b0' : 'rgba(255, 96, 56, 0.92)';
        bladeWidth = isSweepOrComboGlint ? 12 : 8.5;
      } else {
        const activeP = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
        const ease = 1 - Math.pow(1 - activeP, 3);
        const halfA = 1.25;
        bladeAngle =
          normalizeAngle(this.attackAngle - drawAngle) +
          this.swingDir * (-halfA + halfA * 2 * ease);
        bladeLen =
          this.state === 'lunge_slash'
            ? ENEMY_CONFIG.lungeSlashRange - this.radius - 4
            : ENEMY_CONFIG.sweepRange - this.radius - 6;
        bladeColor = '#ff5733';
        bladeWidth = 13;
      }

      ctx.save();
      ctx.rotate(bladeAngle);
      ctx.globalCompositeOperation = 'lighter';
      const bStart = this.radius * 0.4;
      const bEnd = this.radius + bladeLen;
      const bShoulder = bEnd - Math.min(22, bladeLen * 0.28);
      const bw = bladeWidth * 0.55;
      // 鋭角先端を持つ角張りエネルギーブレード刀身
      ctx.fillStyle = bladeColor;
      ctx.beginPath();
      ctx.moveTo(bStart, -bw);
      ctx.lineTo(bShoulder, -bw * 0.85);
      ctx.lineTo(bEnd + 6, 0);
      ctx.lineTo(bShoulder, bw * 0.85);
      ctx.lineTo(bStart, bw);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(bStart + 4, -2.2);
      ctx.lineTo(bShoulder + 2, -1.6);
      ctx.lineTo(bEnd + 2, 0);
      ctx.lineTo(bShoulder + 2, 1.6);
      ctx.lineTo(bStart + 4, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 高密度メカ装甲ボディ（TEST SENTINEL）
    const nowSec = typeof performance !== 'undefined' ? performance.now() * 0.001 : 0;
    if (NS.mechaDraw && NS.mechaDraw.drawSentinelChassis) {
      NS.mechaDraw.drawSentinelChassis(ctx, {
        r: this.radius,
        bodyFill,
        bodyStroke,
        coreColor,
        isHit: this.hitFlashTimer > 0,
        isBroken: this.isBroken,
        isShot: isShotTelegraph,
        isDash:
          (this.state === 'lunge_slash' && this.phase === 'lunge') ||
          (this.state === 'stalk' && this.stepPhase === 'burst'),
        time: nowSec,
        hpRatio: this.hp / Math.max(1, this.maxHp),
      });
    } else {
      ctx.fillStyle = bodyFill;
      ctx.strokeStyle = bodyStroke;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 弾丸チャージ中の赤いエネルギーコア（赤い粒子の収束先）
    if (isShotTelegraph) {
      const p =
        this.phase === 'telegraph'
          ? telegraphProgress
          : 0.65 + 0.35 * (1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration));
      const orbR = 6 + p * 11;
      const mx = this.radius + 12;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 42, 75, ${0.45 + p * 0.45})`;
      ctx.beginPath();
      ctx.arc(mx, 0, orbR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(mx, 0, orbR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.arc(mx, 0, orbR * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // 近接攻撃直前の鋭い白黄フラッシュ（パリィの明確な合図）
    if (isMeleeGlint) {
      const t = 1 - Math.max(0, this.phaseTimer) / ENEMY_CONFIG.parryGlintLeadTime;
      const size = 38 + t * 34;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 14 + t * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

// ============================================================
// 雑魚敵A：画面外部から飛来して静止し、弾丸を撃つドローン
// ============================================================
class MobShooter {
  constructor(startX, startY, targetX, targetY) {
    this.kind = 'shooter';
    this.rewardType = 'mob_shooter';
    this.x = startX;
    this.y = startY;
    this.startX = startX;
    this.startY = startY;
    this.targetX = targetX;
    this.targetY = targetY;
    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.radius = MOB_CONFIG.shooterRadius;
    this.maxHp = Math.round(MOB_CONFIG.shooterMaxHp * diff.hpMult);
    this.hp = this.maxHp;
    this.posture = 26;
    this.isBroken = false;
    this.alive = true;
    this.progressValue = MOB_CONFIG.shooterProgressValue;

    this.angle = Math.atan2(targetY - startY, targetX - startX);
    this.state = 'entering'; // 'entering' | 'hover' | 'telegraph' | 'stunned'
    this.timer = MOB_CONFIG.shooterFlyDuration;
    this.chargeParticleTimer = 0;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;
    this.bobPhase = Math.random() * Math.PI * 2;
  }

  getActiveMeleeAttack() {
    return null;
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.state === 'stunned' || rawPosture <= 0) return { broke: false };
    this.posture -= rawPosture * getPostureDamageMultiplier(false, this);
    if (this.posture <= 0) {
      this.posture = 26;
      this.state = 'stunned';
      this.isBroken = true;
      this.timer = getEffectiveBreakDuration(MOB_CONFIG.saberParryStun);
      effects.spawnFloatingText(this.x, this.y - 24, 'BREAK', '#ffe066', 1.05, 0.6);
      effects.spawnRing(this.x, this.y, this.radius, this.radius + 28, '#ffe066', 3, 0.24);
      notifyEnemyBroken(this);
      if (tryBreakExecute(this, effects)) {
        this.alive = false;
        effects.playMobDefeat(this.x, this.y, '#ff4757');
        return { broke: true, executed: true };
      }
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, effects, isMelee = false) {
    const isBreakCrit = this.state === 'stunned';
    const mult = isBreakCrit ? getEffectiveBreakMultiplier(MOB_CONFIG.saberStunDamageMult, isMelee) : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit);
    const executed = isBreakCrit ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, executed ? '#ff4757' : '#ff3b6b');
      return { defeated: true, isStunCrit: isBreakCrit, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: isBreakCrit, executed: false, finalDamage };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), false);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.state === 'stunned' ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, executed ? '#ff4757' : '#ff3b6b');
      return { defeated: true, isStunCrit: false, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: false, executed: false, finalDamage };
  }

  update(dt, player, _arenaWidth, _arenaHeight, bullets, effects) {
    if (!this.alive) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.bobPhase += dt * 4.5;

    const angleToPlayer = Math.atan2(player.y - this.y, player.x - this.x);

    if (this.state === 'stunned') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'hover';
        this.isBroken = false;
        this.timer = 0.7;
      }
      return;
    } else if (this.state === 'entering') {
      this.timer -= dt;
      const p = 1 - Math.max(0, this.timer) / MOB_CONFIG.shooterFlyDuration;
      const ease = 1 - Math.pow(1 - p, 3);
      this.x = this.startX + (this.targetX - this.startX) * ease;
      this.y = this.startY + (this.targetY - this.startY) * ease;
      this.angle = angleToPlayer;
      if (Math.random() < 0.45) {
        effects.spawnAfterimage(this.x, this.y, this.radius * 0.85, this.angle, '#ff3b6b', 0.12);
      }
      if (this.timer <= 0) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.state = 'hover';
        this.timer = 0.45 + Math.random() * 0.55;
      }
    } else if (this.state === 'hover') {
      // 静止ホバリングしつつプレイヤーを狙う
      this.angle = angleToPlayer;
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'telegraph';
        this.timer = MOB_CONFIG.shooterTelegraph;
        this.chargeParticleTimer = 0;
      }
    } else if (this.state === 'telegraph') {
      this.angle = angleToPlayer;
      this.timer -= dt;
      this.chargeParticleTimer -= dt;
      if (this.chargeParticleTimer <= 0) {
        this.chargeParticleTimer = 0.038;
        const mx = this.x + Math.cos(this.angle) * (this.radius + 7);
        const my = this.y + Math.sin(this.angle) * (this.radius + 7);
        effects.spawnGatherParticles(mx, my, 2, {
          color: '#ff2a4b',
          secondaryColor: '#ff7b8a',
          radiusMin: 24,
          radiusMax: 58,
          lifeMin: 0.12,
          lifeMax: 0.2,
          size: 2.8,
        });
      }
      if (this.timer <= 0) {
        const mx = this.x + Math.cos(this.angle) * (this.radius + 8);
        const my = this.y + Math.sin(this.angle) * (this.radius + 8);
        bullets.push(
          new Bullet(mx, my, this.angle, {
            owner: 'enemy',
            speed: MOB_CONFIG.shooterBulletSpeed,
            damage: Math.round(MOB_CONFIG.shooterBulletDamage * (this.damageMult || 1)),
            sourceEnemy: this,
          })
        );
        effects.playEnemyFire(mx, my, this.angle);
        this.state = 'hover';
        this.timer =
          MOB_CONFIG.shooterFireCooldownMin +
          Math.random() * (MOB_CONFIG.shooterFireCooldownMax - MOB_CONFIG.shooterFireCooldownMin);
      }
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y + (this.state !== 'entering' ? Math.sin(this.bobPhase) * 2.2 : 0));

    // 小型HPバー（ダメージを受けているときのみ表示）
    if (this.hp < this.maxHp) {
      const w = 34;
      ctx.fillStyle = 'rgba(8, 12, 20, 0.85)';
      ctx.fillRect(-w / 2, -this.radius - 13, w, 5);
      ctx.fillStyle = '#ff4757';
      ctx.fillRect(-w / 2, -this.radius - 13, w * (this.hp / this.maxHp), 5);
    }

    ctx.rotate(this.angle);

    const charging = this.state === 'telegraph';
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : charging ? '#4a1222' : '#261425';
    ctx.strokeStyle = this.hitFlashTimer > 0 ? '#ffe066' : charging ? '#ff2a4b' : '#ff4d79';
    ctx.lineWidth = 2.6;

    // 射撃ドローンらしい鋭いひし形シルエット
    ctx.beginPath();
    ctx.moveTo(this.radius + 4, 0);
    ctx.lineTo(-2, -this.radius * 0.88);
    ctx.lineTo(-this.radius * 0.85, 0);
    ctx.lineTo(-2, this.radius * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 角張ったダイヤコア
    ctx.fillStyle = charging ? '#ff6b81' : '#ff4d79';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(2, -5.2);
    ctx.lineTo(-4, 0);
    ctx.lineTo(2, 5.2);
    ctx.closePath();
    ctx.fill();

    // 赤いチャージダイヤコア
    if (charging) {
      const p = 1 - Math.max(0, this.timer) / MOB_CONFIG.shooterTelegraph;
      const orbR = 3.5 + p * 6.5;
      const mx = this.radius + 7;
      ctx.save();
      ctx.translate(mx, 0);
      ctx.rotate(p * Math.PI * 1.5);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 42, 75, ${0.45 + p * 0.45})`;
      ctx.beginPath();
      ctx.moveTo(orbR * 2, 0);
      ctx.lineTo(0, -orbR * 2);
      ctx.lineTo(-orbR * 2, 0);
      ctx.lineTo(0, orbR * 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.moveTo(orbR, 0);
      ctx.lineTo(0, -orbR);
      ctx.lineTo(-orbR, 0);
      ctx.lineTo(0, orbR);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff0f3';
      ctx.fillRect(-orbR * 0.36, -orbR * 0.36, orbR * 0.72, orbR * 0.72);
      ctx.restore();
    }

    ctx.restore();
  }
}

// ============================================================
// 雑魚敵B：漂うようにプレイヤーへ接近し、セイバーを振る
// ============================================================
class MobSaber {
  constructor(startX, startY) {
    this.kind = 'saber';
    this.rewardType = 'mob_saber';
    this.x = startX;
    this.y = startY;
    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.radius = MOB_CONFIG.saberRadius;
    this.maxHp = Math.round(MOB_CONFIG.saberMaxHp * diff.hpMult);
    this.hp = this.maxHp;
    this.posture = 30;
    this.isBroken = false;
    this.alive = true;
    this.progressValue = MOB_CONFIG.saberProgressValue;

    this.angle = 0;
    this.attackAngle = 0;
    this.swingDir = Math.random() < 0.5 ? 1 : -1;
    this.state = 'drift'; // 'drift' | 'telegraph' | 'active' | 'recover' | 'stunned'
    this.timer = 0;
    this.swayPhase = Math.random() * Math.PI * 2;
    this.activeAttackId = 0;
    this.attackHitResolved = false;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;
    this.hasEnteredArena = false;
  }

  getActiveMeleeAttack() {
    if (!this.alive || this.state !== 'active' || this.attackHitResolved) {
      return null;
    }
    return {
      id: this.activeAttackId,
      x: this.x,
      y: this.y,
      angle: this.attackAngle,
      range: MOB_CONFIG.saberRange,
      arcAngle: MOB_CONFIG.saberArc,
      damage: Math.round(MOB_CONFIG.saberDamage * (this.damageMult || 1)),
    };
  }

  markMeleeResolved() {
    this.attackHitResolved = true;
  }

  onMeleeParried(playerX, playerY, effects) {
    this.attackHitResolved = true;
    this.state = 'stunned';
    this.isBroken = true;
    this.timer = getEffectiveBreakDuration(MOB_CONFIG.saberParryStun);
    const pushAngle = Math.atan2(this.y - playerY, this.x - playerX);
    this.x += Math.cos(pushAngle) * 28;
    this.y += Math.sin(pushAngle) * 28;
    effects.spawnFloatingText(this.x, this.y - 26, 'BREAK', '#ffe066', 1.1, 0.65);
    effects.spawnRing(this.x, this.y, this.radius, this.radius + 32, '#ffe066', 3, 0.24);
    notifyEnemyBroken(this);
    if (tryBreakExecute(this, effects)) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, '#ff4757');
      return { broke: true, executed: true };
    }
    return { broke: true };
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.state === 'stunned' || rawPosture <= 0) return { broke: false };
    this.posture = (this.posture ?? 30) - rawPosture * getPostureDamageMultiplier(false, this);
    if (this.posture <= 0) {
      this.posture = 30;
      this.state = 'stunned';
      this.isBroken = true;
      this.timer = getEffectiveBreakDuration(MOB_CONFIG.saberParryStun);
      effects.spawnFloatingText(this.x, this.y - 26, 'BREAK', '#ffe066', 1.1, 0.65);
      effects.spawnRing(this.x, this.y, this.radius, this.radius + 32, '#ffe066', 3, 0.24);
      notifyEnemyBroken(this);
      if (tryBreakExecute(this, effects)) {
        this.alive = false;
        effects.playMobDefeat(this.x, this.y, '#ff4757');
        return { broke: true, executed: true };
      }
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, effects, isMelee = false) {
    const isStunCrit = this.state === 'stunned';
    const mult = isStunCrit ? getEffectiveBreakMultiplier(MOB_CONFIG.saberStunDamageMult, isMelee) : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, isStunCrit);
    const executed = isStunCrit ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, executed ? '#ff4757' : '#ff8c42');
      return { defeated: true, isStunCrit, executed, finalDamage };
    }
    return { defeated: false, isStunCrit, executed: false, finalDamage };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), false);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.state === 'stunned' ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, executed ? '#ff4757' : '#ff8c42');
      return { defeated: true, isStunCrit: false, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: false, executed: false, finalDamage };
  }

  update(dt, player, arenaWidth, arenaHeight, _bullets, effects) {
    if (!this.alive) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.swayPhase += dt * MOB_CONFIG.saberSwayFreq;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const angleToPlayer = Math.atan2(dy, dx);

    if (this.state === 'stunned') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'drift';
        this.isBroken = false;
      }
    } else if (this.state === 'drift') {
      // 漂うようにゆるやかな横揺れを伴って接近
      const diff = normalizeAngle(angleToPlayer - this.angle);
      this.angle += Math.sign(diff) * Math.min(Math.abs(diff), 6.5 * dt);

      const perpX = -Math.sin(angleToPlayer);
      const perpY = Math.cos(angleToPlayer);
      const sway = Math.sin(this.swayPhase) * MOB_CONFIG.saberSwayAmp;
      const vx = Math.cos(angleToPlayer) * MOB_CONFIG.saberDriftSpeed + perpX * sway;
      const vy = Math.sin(angleToPlayer) * MOB_CONFIG.saberDriftSpeed + perpY * sway;
      this.x += vx * dt;
      this.y += vy * dt;

      if (dist <= MOB_CONFIG.saberTriggerRange) {
        this.state = 'telegraph';
        this.timer = MOB_CONFIG.saberTelegraph;
        this.attackAngle = angleToPlayer;
        this.angle = angleToPlayer;
        this.swingDir *= -1;
        this.attackHitResolved = false;
      }
    } else if (this.state === 'telegraph') {
      this.timer -= dt;
      if (this.timer > MOB_CONFIG.parryGlintLeadTime) {
        const diff = normalizeAngle(angleToPlayer - this.attackAngle);
        this.attackAngle += Math.sign(diff) * Math.min(Math.abs(diff), 8 * dt);
        this.angle = this.attackAngle;
      }
      if (this.timer <= 0) {
        this.state = 'active';
        this.timer = MOB_CONFIG.saberActive;
        this.activeAttackId += 1;
        this.attackHitResolved = false;
        this.x += Math.cos(this.attackAngle) * 10;
        this.y += Math.sin(this.attackAngle) * 10;
        effects.playEnemySwing(
          this.x,
          this.y,
          this.attackAngle,
          MOB_CONFIG.saberArc,
          MOB_CONFIG.saberRange,
          this.swingDir,
          false
        );
      }
    } else if (this.state === 'active') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'recover';
        this.timer = MOB_CONFIG.saberRecover;
      }
    } else if (this.state === 'recover') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'drift';
      }
    }

    // 画面外から入った後はアリーナ内に収める（一度入ったら画面外へ出ない）
    const pad = this.radius + 16;
    if (!this.hasEnteredArena) {
      if (this.x >= pad && this.x <= arenaWidth - pad && this.y >= pad && this.y <= arenaHeight - pad) {
        this.hasEnteredArena = true;
      }
    }
    if (this.hasEnteredArena) {
      this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
      this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.hp < this.maxHp) {
      const w = 36;
      ctx.fillStyle = 'rgba(8, 12, 20, 0.85)';
      ctx.fillRect(-w / 2, -this.radius - 13, w, 5);
      ctx.fillStyle = '#ff924a';
      ctx.fillRect(-w / 2, -this.radius - 13, w * (this.hp / this.maxHp), 5);
    }

    const isWindup = this.state === 'telegraph';
    const isGlint = isWindup && this.timer <= MOB_CONFIG.parryGlintLeadTime;
    const isActive = this.state === 'active';
    const isStunned = this.state === 'stunned';

    if (isStunned) {
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      const br = this.radius + 10;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(a) * br;
        const py = Math.sin(a) * br;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066';
      ctx.fillText('BREAK', 0, -this.radius - 18);
    }

    let drawAngle = this.angle;
    let rodAngle = this.swingDir * 0.72;
    let rodLen = 36;

    if (isWindup) {
      const p = 1 - Math.max(0, this.timer) / MOB_CONFIG.saberTelegraph;
      const ease = 1 - Math.pow(1 - p, 2);
      drawAngle = this.attackAngle - this.swingDir * 0.45 * ease;
      rodAngle = -this.swingDir * (0.85 + 0.45 * ease);
      rodLen = 46 + 14 * ease;
    } else if (isActive) {
      const p = 1 - Math.max(0, this.timer) / MOB_CONFIG.saberActive;
      const ease = 1 - Math.pow(1 - p, 3);
      rodAngle = this.swingDir * (-1.1 + 2.2 * ease);
      rodLen = MOB_CONFIG.saberRange - this.radius - 2;
    }

    ctx.rotate(drawAngle);

    // 敵Bの角張りエネルギーブレード
    if (!isStunned) {
      ctx.save();
      ctx.rotate(rodAngle);
      ctx.globalCompositeOperation = 'lighter';
      const bStart = this.radius * 0.45;
      const bEnd = this.radius + rodLen;
      const bMid = bEnd - 10;
      const bw = isActive ? 4.4 : 3.2;
      ctx.fillStyle = isGlint ? '#fff3b0' : '#ff7b3b';
      ctx.beginPath();
      ctx.moveTo(bStart, -bw);
      ctx.lineTo(bMid, -bw * 0.8);
      ctx.lineTo(bEnd + 3, 0);
      ctx.lineTo(bMid, bw * 0.8);
      ctx.lineTo(bStart, bw);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(bStart + 2, -1.3);
      ctx.lineTo(bEnd, 0);
      ctx.lineTo(bStart + 2, 1.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 本体（六角形）
    ctx.fillStyle =
      this.hitFlashTimer > 0
        ? '#ffffff'
        : isStunned
          ? '#4a3812'
          : isGlint
            ? '#5e2c14'
            : '#2d1a16';
    ctx.strokeStyle =
      this.hitFlashTimer > 0
        ? '#ffe066'
        : isStunned
          ? '#ffe066'
          : isGlint
            ? '#fff0a6'
            : '#ff8c42';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * this.radius;
      const py = Math.sin(a) * this.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isStunned ? '#ffe066' : '#ff9f43';
    ctx.beginPath();
    ctx.arc(5, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // 直前パリィ閃光
    if (isGlint) {
      const t = 1 - Math.max(0, this.timer) / MOB_CONFIG.parryGlintLeadTime;
      const size = 18 + t * 18;
      ctx.save();
      ctx.rotate(-drawAngle);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }
}

// ============================================================
// Mission 2 ボス：MISSILE MAN
// ・プレイヤーを正面に捉えながらゆらゆらランダム移動
// ・体の左右方向へオレンジ色ミサイルを10発ずつ連射（加速＆ゆる誘導）
// ・ミサイル後は高確率でダッシュ斬り（振りかぶり→突進しながら斬撃）
// ・その他、距離に応じて弾丸発射・近接攻撃
// ============================================================
class MissileMan {
  constructor(x, y) {
    this.bossName = MISSILE_MAN_CONFIG.bossName;
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.PI;
    this.radius = MISSILE_MAN_CONFIG.radius;

    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.baseDamageReductionPct = ENEMY_BASE_DR_BOSS;
    const baseHp = this.isUber ? 1440 : MISSILE_MAN_CONFIG.maxHp;
    this.maxHp = Math.round(baseHp * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(MISSILE_MAN_CONFIG.maxPosture * diff.postureMult);
    this.posture = this.maxPosture;
    this.postureRegenDelayTimer = 0;

    this.isBroken = false;
    this.breakTimer = 0;
    this.currentBreakDuration = ENEMY_CONFIG.breakDuration;
    this.hitFlashTimer = 0;
    this.parryStaggerTimer = 0;
    this.lastHitSaberSwingId = -1;

    // 飛来演出用
    this.entranceStartX = x;
    this.entranceStartY = y;
    this.entranceTargetX = x;
    this.entranceTargetY = y;
    this.entranceTimer = 0;
    this.entranceLanded = false;

    // AIステート
    this.state = 'sway'; // 'entering' | 'sway' | 'missile_barrage' | 'dash_slash' | 'shot_burst' | 'melee_sweep' | 'broken'
    this.phase = 'idle'; // 'idle' | 'telegraph' | 'firing' | 'active' | 'between' | 'recover' | 'fly' | 'landed'
    this.stateTimer = 0.75;
    this.phaseTimer = 0;
    this.phaseDuration = 0;

    // ゆらゆらランダム移動
    this.swayTime = Math.random() * 10;
    this.wanderTimer = 0;
    this.wanderAngle = Math.random() * Math.PI * 2;
    this.desiredVx = 0;
    this.desiredVy = 0;

    // 攻撃用
    this.attackAngle = Math.PI;
    this.swingDir = 1;
    this.activeAttackId = 0;
    this.attackHitResolved = false;
    this.missilePairsLeft = 0;
    this.missileShotIndex = 0;
    this.burstShotsLeft = 0;
    this.chargeParticleTimer = 0;

    // ダッシュ斬り用
    this.dashOriginX = x;
    this.dashOriginY = y;
    this.dashStartX = x;
    this.dashStartY = y;
    this.dashTargetX = x;
    this.dashTargetY = y;
    this.dashSlashEffectFired = false;

    this.lastPattern = '';

    this.isUber = Boolean(this.isUber);
    this.uberBombs = [];
    this.uberSmokeZones = [];
    this.uberBombQueue = [];
    this.uberBombQueueTimer = 0;
    this.uberActionCd = 1.2;
    this.uberComboStreak = 0;
  }

  enableUberMode() {
    this.isUber = true;
    this.bossName = '★ UBER MISSILE MAN';
    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.maxHp = Math.round(1440 * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(MISSILE_MAN_CONFIG.maxPosture * diff.postureMult);
    this.posture = this.maxPosture;
    this.uberBombs = [];
    this.uberSmokeZones = [];
    this.uberBombQueue = [];
    this.uberBombQueueTimer = 0;
    this.uberActionCd = 0.8;
    this.uberComboStreak = 0;
  }

  startEntrance(startX, startY, targetX, targetY) {
    this.reset(targetX, targetY);
    this.x = startX;
    this.y = startY;
    this.entranceStartX = startX;
    this.entranceStartY = startY;
    this.entranceTargetX = targetX;
    this.entranceTargetY = targetY;
    this.entranceTimer = MISSILE_MAN_CONFIG.entranceFlyDuration;
    this.entranceLanded = false;
    this.state = 'entering';
    this.phase = 'fly';
    this.angle = Math.atan2(targetY - startY, targetX - startX);
  }

  getActiveMeleeAttack() {
    if (this.isBroken || this.phase !== 'active' || this.attackHitResolved) {
      return null;
    }
    if (this.state === 'dash_slash') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: MISSILE_MAN_CONFIG.dashSlashRange,
        arcAngle: MISSILE_MAN_CONFIG.dashSlashArc,
        damage: Math.round(MISSILE_MAN_CONFIG.dashSlashDamage * (this.damageMult || 1)),
      };
    }
    if (this.state === 'melee_sweep') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: MISSILE_MAN_CONFIG.sweepRange,
        arcAngle: MISSILE_MAN_CONFIG.sweepArc,
        damage: Math.round(MISSILE_MAN_CONFIG.sweepDamage * (this.damageMult || 1)),
      };
    }
    return null;
  }

  markMeleeResolved() {
    this.attackHitResolved = true;
  }

  onMeleeParried(playerX, playerY, effects) {
    this.attackHitResolved = true;
    const s = getSkillStats();
    const postureMult = getPostureDamageMultiplier(true, this);
    // CL-45-06 / CL-58-06: パリィ時、敵の現在体幹ゲージのX%に等しい値を体幹ダメージとして与える
    const ratioPosture =
      s && s.parryPostureRatioDmgPct > 0 && this.posture > 0
        ? this.posture * (s.parryPostureRatioDmgPct / 100)
        : 0;
    const totalPostureDmg = (MISSILE_MAN_CONFIG.parryMeleePostureDamage + ratioPosture) * postureMult;
    this.posture = Math.max(0, this.posture - totalPostureDmg);
    this.postureRegenDelayTimer = MISSILE_MAN_CONFIG.postureRegenDelay;
    this.parryStaggerTimer = 0.16;
    if (ratioPosture > 0 && effects) {
      const pLbl = NS.tr ? NS.tr('体幹', 'POSTURE') : '体幹';
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `${pLbl} -${Math.round(ratioPosture * postureMult)}`, '#ffe066', 0.95, 0.55);
    }

    // ダッシュ斬りを弾かれたら突進を止めて硬直へ
    if (this.state === 'dash_slash' && this.phase === 'active') {
      this.phase = 'recover';
      this.phaseDuration = MISSILE_MAN_CONFIG.dashSlashRecover;
      this.phaseTimer = this.phaseDuration;
    }

    const pushAngle = Math.atan2(this.y - playerY, this.x - playerX);
    this.x += Math.cos(pushAngle) * 18;
    this.y += Math.sin(pushAngle) * 18;

    if (this.posture <= 0 && !this.isBroken) {
      this.enterBreak(effects);
      return { broke: true };
    }
    return { broke: false };
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.isBroken || rawPosture <= 0) return { broke: false };
    const postureMult = getPostureDamageMultiplier(false, this);
    this.posture = Math.max(0, this.posture - rawPosture * postureMult);
    this.postureRegenDelayTimer = MISSILE_MAN_CONFIG.postureRegenDelay;
    if (this.posture <= 0) {
      this.enterBreak(effects);
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, postureDamage, effects, isMelee = false) {
    const isBreakCrit = this.isBroken;
    const multiplier = isBreakCrit
      ? getEffectiveBreakMultiplier(MISSILE_MAN_CONFIG.breakDamageMultiplier, isMelee)
      : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * multiplier);

    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.13;

    let broke = false;
    if (!this.isBroken && postureDamage > 0) {
      const postureMult = getPostureDamageMultiplier(false, this);
      this.posture = Math.max(0, this.posture - postureDamage * postureMult);
      this.postureRegenDelayTimer = MISSILE_MAN_CONFIG.postureRegenDelay;
      if (this.posture <= 0) {
        this.enterBreak(effects);
        broke = true;
      }
    }

    const postureReach =
      !this.isBroken && this.maxPosture > 0 && this.posture > 0 && this.posture / this.maxPosture <= 0.25
        ? 1 - this.posture / (this.maxPosture * 0.25)
        : 0;
    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit, postureReach);
    const executed = this.isBroken ? tryBreakExecute(this, effects) : false;
    return { finalDamage, isBreakCrit, broke, executed };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), true);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.13;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.isBroken ? tryBreakExecute(this, effects) : false;
    return { finalDamage, isBreakCrit: false, broke: false, executed };
  }

  enterBreak(effects) {
    this.isBroken = true;
    this.posture = 0;
    this.currentBreakDuration = getEffectiveBreakDuration(MISSILE_MAN_CONFIG.breakDuration);
    this.breakTimer = this.currentBreakDuration;
    this.state = 'broken';
    this.phase = 'idle';
    this.attackHitResolved = true;
    this.vx = 0;
    this.vy = 0;
    effects.playEnemyBreak(this.x, this.y, true);
    notifyEnemyBroken(this);
    tryBreakExecute(this, effects);
  }

  update(dt, player, arenaWidth, arenaHeight, bullets, effects) {
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.parryStaggerTimer > 0) this.parryStaggerTimer = Math.max(0, this.parryStaggerTimer - dt);
    this.swayTime += dt;

    // ---- 飛来登場演出 ----
    if (this.state === 'stunned') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'hover';
        this.isBroken = false;
        this.timer = 0.7;
      }
      return;
    } else if (this.state === 'entering') {
      this.entranceTimer -= dt;
      if (this.phase === 'fly') {
        const p = 1 - Math.max(0, this.entranceTimer) / MISSILE_MAN_CONFIG.entranceFlyDuration;
        const ease = 1 - Math.pow(1 - p, 3);
        this.x = this.entranceStartX + (this.entranceTargetX - this.entranceStartX) * ease;
        this.y = this.entranceStartY + (this.entranceTargetY - this.entranceStartY) * ease;
        this.angle = Math.atan2(player.y - this.y, player.x - this.x);
        if (Math.random() < 0.75) {
          effects.spawnAfterimage(this.x, this.y, this.radius, this.angle, '#ff8c1a', 0.22);
        }
        if (this.entranceTimer <= 0) {
          this.x = this.entranceTargetX;
          this.y = this.entranceTargetY;
          this.phase = 'landed';
          this.entranceLanded = true;
          this.entranceTimer = MISSILE_MAN_CONFIG.entrancePostLandDelay;
          effects.playBossLand(this.x, this.y);
        }
      } else {
        this.angle = this._turnToward(
          this.angle,
          Math.atan2(player.y - this.y, player.x - this.x),
          8 * dt
        );
        if (this.entranceTimer <= 0) {
          // 登場直後にまずミサイル連射を見せて個性を際立たせる
          this._startMissileBarrage(Math.atan2(player.y - this.y, player.x - this.x));
        }
      }
      return;
    }

    // ---- 体幹ブレイク状態 ----
    if (this.isBroken) {
      this.breakTimer -= dt;
      if (this.breakTimer <= 0) {
        this.isBroken = false;
        this.posture = this.maxPosture;
        this.postureRegenDelayTimer = 0;
        this._returnToSway();
        effects.spawnRing(this.x, this.y, this.radius, this.radius + 50, '#ff9f43', 3.5, 0.26);
      }
      this._clampToArena(arenaWidth, arenaHeight);
      return;
    }

    // ---- 非ブレイク時の体幹自動回復 ----
    if (this.postureRegenDelayTimer > 0) {
      this.postureRegenDelayTimer = Math.max(0, this.postureRegenDelayTimer - dt);
    } else if (this.posture < this.maxPosture) {
      this.posture = Math.min(this.maxPosture, this.posture + MISSILE_MAN_CONFIG.postureRegenRate * dt);
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const angleToPlayer = Math.atan2(dy, dx);

    // ---- UBER絨毯爆撃＆スモーク帯更新 ----
    if (this.isUber) {
      if (this.uberActionCd > 0) this.uberActionCd = Math.max(0, this.uberActionCd - dt);
      if (this.uberBombQueue.length > 0) {
        this.uberBombQueueTimer -= dt;
        if (this.uberBombQueueTimer <= 0) {
          this.uberBombQueueTimer = 0.16;
          const next = this.uberBombQueue.shift();
          this.uberBombs.push({ x: next.x, y: next.y, radius: 76, timer: 0.85, maxTimer: 0.85 });
        }
      }
      for (let i = this.uberBombs.length - 1; i >= 0; i--) {
        const bm = this.uberBombs[i];
        bm.timer -= dt;
        if (bm.timer <= 0) {
          this.uberBombs.splice(i, 1);
          effects.spawnRing(bm.x, bm.y, 12, bm.radius * 1.15, '#ff9f43', 5, 0.28);
          effects.spawnSparks(bm.x, bm.y, 16, { color: '#ffe066', secondaryColor: '#ff4d5a', speedMin: 90, speedMax: 280, lifeMin: 0.14, lifeMax: 0.3 });
          if (effects.audio?.playMissileChainExplosion) effects.audio.playMissileChainExplosion(0);
          if (Math.hypot(player.x - bm.x, player.y - bm.y) <= bm.radius + player.radius * 0.7) {
            const dmg = Math.round(22 * (this.damageMult || 1));
            const res = player.resolveIncomingAttack(bm.x, bm.y, dmg, 'bullet', effects, 'explosive', true);
            if (res.outcome === 'parry') {
              effects.playParryBullet(res.contactX, res.contactY, Math.atan2(bm.y - player.y, bm.x - player.x));
              this.applyPostureDamage(16, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
            } else if (res.outcome === 'hit') {
              if (typeof player.addPlayerAilmentBuildup === 'function') {
                player.addPlayerAilmentBuildup('aftershock', 95, effects);
              }
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('scorch', { duration: 7.0 }, effects);
              }
              effects.playHitPlayer(player.x, player.y);
            }
          }
          this.uberSmokeZones.push({ x: bm.x, y: bm.y, radius: bm.radius * 0.96, timer: 4.0, maxTimer: 4.0 });
        }
      }
      for (let i = this.uberSmokeZones.length - 1; i >= 0; i--) {
        const sm = this.uberSmokeZones[i];
        sm.timer -= dt;
        if (sm.timer <= 0) {
          this.uberSmokeZones.splice(i, 1);
          continue;
        }
        if (Math.hypot(player.x - sm.x, player.y - sm.y) <= sm.radius + player.radius * 0.5) {
          if (typeof player.applyUberDebuff === 'function') {
            player.applyUberDebuff('slow', { duration: 1.5, slowPct: 52, silent: true }, effects);
          }
        }
      }
    }

    if (this.state === 'sway') {
      this._updateSwayMovement(dt, dist, angleToPlayer, arenaWidth, arenaHeight, 1.0);
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this._chooseNextAction(dist, angleToPlayer, player, arenaWidth, arenaHeight);
      }
    } else if (this.state === 'missile_barrage') {
      this._updateMissileBarrage(dt, dist, angleToPlayer, player, arenaWidth, arenaHeight, bullets, effects);
    } else if (this.state === 'dash_slash') {
      this._updateDashSlash(dt, player, angleToPlayer, arenaWidth, arenaHeight, effects);
    } else if (this.state === 'shot_burst') {
      this._updateShotBurst(dt, angleToPlayer, bullets, effects);
    } else if (this.state === 'melee_sweep') {
      this._updateMeleeSweep(dt, angleToPlayer, effects);
    } else if (this.state === 'uber_carpet_bomb') {
      this._updateSwayMovement(dt, dist, angleToPlayer, arenaWidth, arenaHeight, 0.55);
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this._returnToSway();
    } else if (this.state === 'uber_cluster_core') {
      this._updateSwayMovement(dt, dist, angleToPlayer, arenaWidth, arenaHeight, 0.45);
      this.phaseTimer -= dt;
      if (this.phase === 'telegraph' && this.phaseTimer <= 0) {
        this.phase = 'recover';
        this.phaseTimer = 0.65;
        for (let k = 0; k < 3; k++) {
          const a = angleToPlayer + (k - 1) * 0.52;
          bullets.push(
            new Missile(this.x + Math.cos(a) * 28, this.y + Math.sin(a) * 28, a, {
              sourceEnemy: this,
              damage: Math.round(24 * (this.damageMult || 1)),
              radius: 17,
              initialSpeed: 175,
              acceleration: 150,
              turnRate: 2.3,
              isUberCore: true,
              splitTimer: 1.35 + k * 0.12,
              onHitAilment: { kind: 'aftershock', amount: 100 },
            })
          );
        }
        effects.playMissileLaunch(this.x, this.y, angleToPlayer);
      } else if (this.phase === 'recover' && this.phaseTimer <= 0) {
        this._returnToSway();
      }
    }

    this._clampToArena(arenaWidth, arenaHeight);
  }

  _updateSwayMovement(dt, dist, angleToPlayer, arenaWidth, arenaHeight, speedScale = 1) {
    // 常にプレイヤーを正面に捉える
    this.angle = this._turnToward(this.angle, angleToPlayer, 10 * dt);

    // ゆらゆらとランダムに漂い移動
    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      this.wanderTimer =
        MISSILE_MAN_CONFIG.swayWanderIntervalMin +
        Math.random() *
          (MISSILE_MAN_CONFIG.swayWanderIntervalMax - MISSILE_MAN_CONFIG.swayWanderIntervalMin);

      // 適度な間合いを保ちつつランダム方向へゆらゆら移動
      if (dist < MISSILE_MAN_CONFIG.preferredMinDist) {
        this.wanderAngle = angleToPlayer + Math.PI + (Math.random() - 0.5) * 1.4;
      } else if (dist > MISSILE_MAN_CONFIG.preferredMaxDist) {
        this.wanderAngle = angleToPlayer + (Math.random() - 0.5) * 1.3;
      } else {
        this.wanderAngle = angleToPlayer + (Math.random() < 0.5 ? 1 : -1) * (1.1 + Math.random() * 0.9);
      }

      // 壁際は中央寄りへ穏やかに戻す
      const margin = 135;
      if (
        this.x < margin ||
        this.x > arenaWidth - margin ||
        this.y < margin ||
        this.y > arenaHeight - margin
      ) {
        this.wanderAngle =
          Math.atan2(arenaHeight * 0.5 - this.y, arenaWidth * 0.5 - this.x) +
          (Math.random() - 0.5) * 0.8;
      }
    }

    const baseSpeed = MISSILE_MAN_CONFIG.swaySpeed * speedScale;
    const swayOffset = Math.sin(this.swayTime * 2.4) * 0.55 + Math.cos(this.swayTime * 1.5) * 0.35;
    const moveAngle = this.wanderAngle + swayOffset;

    // 毎フレームの壁反発ベクトル（画面端でのスタック防止）
    const pad = this.radius + 16;
    const margin = 155;
    let wallRx = 0;
    let wallRy = 0;
    if (this.x - pad < margin) wallRx += (1 - Math.max(0, this.x - pad) / margin) * 240;
    if (arenaWidth - pad - this.x < margin) wallRx -= (1 - Math.max(0, arenaWidth - pad - this.x) / margin) * 240;
    if (this.y - pad < margin) wallRy += (1 - Math.max(0, this.y - pad) / margin) * 240;
    if (arenaHeight - pad - this.y < margin) wallRy -= (1 - Math.max(0, arenaHeight - pad - this.y) / margin) * 240;

    this.desiredVx = Math.cos(moveAngle) * baseSpeed + wallRx * speedScale;
    this.desiredVy = Math.sin(moveAngle) * baseSpeed + wallRy * speedScale;

    const blend = Math.min(1, dt * 4.5);
    this.vx += (this.desiredVx - this.vx) * blend;
    this.vy += (this.desiredVy - this.vy) * blend;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  _chooseNextAction(dist, angleToPlayer, player, arenaWidth, arenaHeight) {
    if (this.isUber && this.uberActionCd <= 0 && Math.random() < 0.58) {
      this.uberActionCd = 2.8;
      if (Math.random() < 0.55) {
        this.state = 'uber_carpet_bomb';
        this.phase = 'launch';
        this.phaseDuration = 0.72;
        this.phaseTimer = 0.72;
        this.uberBombQueue = [];
        this.uberBombQueueTimer = 0.06;
        const lineA = angleToPlayer + (Math.random() < 0.5 ? 0.35 : -0.35);
        const crossA = lineA + Math.PI * 0.5;
        for (let k = -2; k <= 3; k++) {
          const bx = Math.max(70, Math.min(arenaWidth - 70, player.x + Math.cos(lineA) * (k * 90) + (Math.random() - 0.5) * 32));
          const by = Math.max(70, Math.min(arenaHeight - 70, player.y + Math.sin(lineA) * (k * 90) + (Math.random() - 0.5) * 32));
          this.uberBombQueue.push({ x: bx, y: by });
        }
        for (let k = -2; k <= 1; k++) {
          const bx = Math.max(70, Math.min(arenaWidth - 70, player.x + Math.cos(crossA) * ((k + 0.5) * 95)));
          const by = Math.max(70, Math.min(arenaHeight - 70, player.y + Math.sin(crossA) * ((k + 0.5) * 95)));
          this.uberBombQueue.push({ x: bx, y: by });
        }
        return;
      } else {
        this.state = 'uber_cluster_core';
        this.phase = 'telegraph';
        this.phaseDuration = 0.48;
        this.phaseTimer = 0.48;
        this.attackAngle = angleToPlayer;
        return;
      }
    }

    let choice;
    if (dist <= MISSILE_MAN_CONFIG.closeRange) {
      // 近距離：近接薙ぎ払い／ダッシュ斬り／たまにミサイル
      const r = Math.random();
      if (r < 0.52) choice = 'melee_sweep';
      else if (r < 0.8) choice = 'dash_slash';
      else choice = 'missile_barrage';
    } else {
      // 中〜遠距離：ミサイル連射を主軸に、弾丸発射やダッシュ斬り
      const r = Math.random();
      if (r < 0.52) choice = 'missile_barrage';
      else if (r < 0.78) choice = 'shot_burst';
      else choice = 'dash_slash';
    }

    if (choice === this.lastPattern && Math.random() < 0.55) {
      choice =
        dist <= MISSILE_MAN_CONFIG.closeRange
          ? choice === 'melee_sweep'
            ? 'dash_slash'
            : 'melee_sweep'
          : choice === 'missile_barrage'
            ? 'shot_burst'
            : 'missile_barrage';
    }
    this.lastPattern = choice;

    if (choice === 'missile_barrage') {
      this._startMissileBarrage(angleToPlayer);
    } else if (choice === 'dash_slash') {
      this._startDashSlash(angleToPlayer, player, arenaWidth, arenaHeight);
    } else if (choice === 'shot_burst') {
      this.state = 'shot_burst';
      this.phase = 'telegraph';
      this.phaseDuration = MISSILE_MAN_CONFIG.shotTelegraph;
      this.phaseTimer = this.phaseDuration;
      this.attackAngle = angleToPlayer;
      this.burstShotsLeft = MISSILE_MAN_CONFIG.shotBurstCount + (this.isUber ? 2 : 0);
      this.chargeParticleTimer = 0;
    } else {
      this.state = 'melee_sweep';
      this.phase = 'telegraph';
      this.phaseDuration = MISSILE_MAN_CONFIG.sweepTelegraph;
      this.phaseTimer = this.phaseDuration;
      this.attackAngle = angleToPlayer;
      this.swingDir *= -1;
      this.attackHitResolved = false;
    }
  }

  _startMissileBarrage(angleToPlayer) {
    this.state = 'missile_barrage';
    this.phase = 'telegraph';
    this.phaseDuration = MISSILE_MAN_CONFIG.missileTelegraph;
    this.phaseTimer = this.phaseDuration;
    this.attackAngle = angleToPlayer;
    this.missilePairsLeft = MISSILE_MAN_CONFIG.missilePairsCount;
    this.missileShotIndex = 0;
    this.chargeParticleTimer = 0;
  }

  _startDashSlash(angleToPlayer, player, arenaWidth, arenaHeight) {
    this.state = 'dash_slash';
    this.phase = 'telegraph';
    this.phaseDuration = MISSILE_MAN_CONFIG.dashSlashTelegraph;
    this.phaseTimer = this.phaseDuration;
    this.attackAngle = angleToPlayer;
    this.angle = angleToPlayer;
    this.swingDir *= -1;
    this.attackHitResolved = false;
    this.dashOriginX = this.x;
    this.dashOriginY = this.y;
    this.dashSlashEffectFired = false;
    this._computeDashTarget(player, arenaWidth, arenaHeight, false);
  }

  _returnToSway() {
    this.state = 'sway';
    this.phase = 'idle';
    if (this.isUber) {
      this.uberComboStreak = (this.uberComboStreak || 0) + 1;
      if (this.uberComboStreak >= 4) {
        this.uberComboStreak = 0;
        this.stateTimer = 0.85;
      } else {
        this.stateTimer = 0.08 + Math.random() * 0.1;
      }
    } else {
      this.stateTimer =
        MISSILE_MAN_CONFIG.actionCooldownMin +
        Math.random() * (MISSILE_MAN_CONFIG.actionCooldownMax - MISSILE_MAN_CONFIG.actionCooldownMin);
    }
  }

  _fireMissilePair(bullets, effects) {
    const idx = this.missileShotIndex;
    const fan = ((idx % 5) - 2) * 0.13; // 少し角度を散らして美しい弾幕弧を描く
    const podSideOffset = this.radius * 0.94;
    const podBackOffset = -6;

    const fwdX = Math.cos(this.angle);
    const fwdY = Math.sin(this.angle);
    const rightX = -fwdY;
    const rightY = fwdX;

    const mDmg = Math.round(MISSILE_CONFIG.damage * (this.damageMult || 1));

    // 左ポッドから左方向へ発射（全ボス共通：シューティングスター準拠サイズ）
    const lx = this.x + fwdX * podBackOffset - rightX * podSideOffset;
    const ly = this.y + fwdY * podBackOffset - rightY * podSideOffset;
    const leftAngle = this.angle - Math.PI * 0.52 + fan;
    bullets.push(new Missile(lx, ly, leftAngle, { sourceEnemy: this, damage: mDmg, radius: MISSILE_CONFIG.bossRadius }));
    effects.playMissileLaunch(lx, ly, leftAngle);

    // 右ポッドから右方向へ発射
    const rx = this.x + fwdX * podBackOffset + rightX * podSideOffset;
    const ry = this.y + fwdY * podBackOffset + rightY * podSideOffset;
    const rightAngle = this.angle + Math.PI * 0.52 - fan;
    bullets.push(new Missile(rx, ry, rightAngle, { sourceEnemy: this, damage: mDmg, radius: MISSILE_CONFIG.bossRadius }));
    effects.playMissileLaunch(rx, ry, rightAngle);

    this.missileShotIndex += 1;
    this.missilePairsLeft -= 1;
  }

  _updateMissileBarrage(dt, dist, angleToPlayer, player, arenaWidth, arenaHeight, bullets, effects) {
    // ミサイル発射中もプレイヤーを正面に捉えながらゆらゆら移動
    this._updateSwayMovement(dt, dist, angleToPlayer, arenaWidth, arenaHeight, 0.85);
    this.phaseTimer -= dt;

    if (this.phase === 'telegraph') {
      this.chargeParticleTimer -= dt;
      if (this.chargeParticleTimer <= 0) {
        this.chargeParticleTimer = 0.07;
        const rightX = -Math.sin(this.angle);
        const rightY = Math.cos(this.angle);
        const side = this.radius * 0.92;
        effects.spawnSparks(this.x - rightX * side, this.y - rightY * side, 2, {
          color: '#ff9f43',
          secondaryColor: '#ffe066',
          speedMin: 40,
          speedMax: 120,
          spread: Math.PI * 2,
          lifeMin: 0.08,
          lifeMax: 0.16,
          length: 7,
          width: 2,
        });
        effects.spawnSparks(this.x + rightX * side, this.y + rightY * side, 2, {
          color: '#ff9f43',
          secondaryColor: '#ffe066',
          speedMin: 40,
          speedMax: 120,
          spread: Math.PI * 2,
          lifeMin: 0.08,
          lifeMax: 0.16,
          length: 7,
          width: 2,
        });
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'firing';
        this._fireMissilePair(bullets, effects);
        this.phaseTimer = MISSILE_MAN_CONFIG.missileFireInterval;
      }
    } else if (this.phase === 'firing') {
      if (this.phaseTimer <= 0) {
        if (this.missilePairsLeft > 0) {
          this._fireMissilePair(bullets, effects);
          this.phaseTimer = MISSILE_MAN_CONFIG.missileFireInterval;
        } else {
          this.phase = 'recover';
          this.phaseDuration = MISSILE_MAN_CONFIG.missileRecover;
          this.phaseTimer = this.phaseDuration;
        }
      }
    } else if (this.phase === 'recover') {
      if (this.phaseTimer <= 0) {
        // ミサイル後は高確率でダッシュ斬りへ派生！
        if (Math.random() < MISSILE_MAN_CONFIG.missileToDashSlashChance) {
          this._startDashSlash(angleToPlayer, player, arenaWidth, arenaHeight);
        } else {
          this._returnToSway();
        }
      }
    }
  }

  _computeDashTarget(player, arenaWidth, arenaHeight, useLockedAngle) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const dir = useLockedAngle ? this.attackAngle : Math.atan2(dy, dx);
    const travel = Math.min(MISSILE_MAN_CONFIG.dashSlashMaxDist, Math.max(120, dist - (this.radius + 18)));
    const pad = this.radius + 22;
    this.attackAngle = dir;
    this.angle = dir;
    this.dashStartX = this.x;
    this.dashStartY = this.y;
    this.dashTargetX = Math.max(pad, Math.min(arenaWidth - pad, this.x + Math.cos(dir) * travel));
    this.dashTargetY = Math.max(pad, Math.min(arenaHeight - pad, this.y + Math.sin(dir) * travel));
  }

  _updateDashSlash(dt, player, angleToPlayer, arenaWidth, arenaHeight, effects) {
    const prevTimer = this.phaseTimer;
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      const progress = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      if (this.phaseTimer > MISSILE_MAN_CONFIG.dashSlashLockRemaining) {
        this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 11 * dt);
        this.angle = this.attackAngle;
        this._computeDashTarget(player, arenaWidth, arenaHeight, true);
      } else if (prevTimer > MISSILE_MAN_CONFIG.dashSlashLockRemaining) {
        // 方向ロック瞬間の明確な警告リング＋閃光スパーク
        effects.spawnRing(this.x, this.y, this.radius + 10, this.radius + 78, '#ff4757', 4.5, 0.22);
        effects.spawnSparks(this.x, this.y, 14, {
          color: '#ffe066',
          secondaryColor: '#ff4757',
          speedMin: 140,
          speedMax: 340,
          angle: this.attackAngle,
          spread: Math.PI * 1.4,
          lifeMin: 0.1,
          lifeMax: 0.22,
          length: 12,
          width: 2.6,
        });
      }

      // 明確な前兆チャージ粒子＆火花を継続放出
      this.chargeParticleTimer -= dt;
      if (this.chargeParticleTimer <= 0) {
        this.chargeParticleTimer = 0.045;
        effects.spawnGatherParticles(this.x, this.y, 3, {
          color: '#ff9f43',
          secondaryColor: '#ff2a4b',
          radiusMin: 48,
          radiusMax: 108,
          lifeMin: 0.14,
          lifeMax: 0.24,
          size: 3.8,
        });
      }

      // 振りかぶり＋わずかに後方へ引く予備動作
      const easePull = 1 - Math.pow(1 - Math.min(1, progress * 1.15), 2);
      const backDist = MISSILE_MAN_CONFIG.dashSlashPullbackDist * easePull;
      this.x = this.dashOriginX - Math.cos(this.attackAngle) * backDist;
      this.y = this.dashOriginY - Math.sin(this.attackAngle) * backDist;
      this._clampToArena(arenaWidth, arenaHeight);

      if (this.phaseTimer <= 0) {
        this._computeDashTarget(player, arenaWidth, arenaHeight, true);
        this.phase = 'active';
        this.phaseDuration = MISSILE_MAN_CONFIG.dashSlashDuration;
        this.phaseTimer = this.phaseDuration;
        this.activeAttackId += 1;
        this.attackHitResolved = false;
        this.dashSlashEffectFired = false;
      }
    } else if (this.phase === 'active') {
      // 突進しながら斬撃を行う！
      const p = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      const ease = 1 - Math.pow(1 - p, 2);
      this.x = this.dashStartX + (this.dashTargetX - this.dashStartX) * ease;
      this.y = this.dashStartY + (this.dashTargetY - this.dashStartY) * ease;

      if (Math.random() < 0.75) {
        effects.spawnAfterimage(this.x, this.y, this.radius, this.angle, '#ff8c1a', 0.15);
      }

      // 突進中盤で斬撃アーク演出を発射
      if (!this.dashSlashEffectFired && p >= 0.35) {
        this.dashSlashEffectFired = true;
        effects.playEnemySwing(
          this.x,
          this.y,
          this.attackAngle,
          MISSILE_MAN_CONFIG.dashSlashArc,
          MISSILE_MAN_CONFIG.dashSlashRange,
          this.swingDir,
          true
        );
      }

      if (this.phaseTimer <= 0) {
        this.phase = 'recover';
        this.phaseDuration = MISSILE_MAN_CONFIG.dashSlashRecover;
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 5 * dt);
      if (this.phaseTimer <= 0) this._returnToSway();
    }
  }

  _emitShotChargeParticles(dt, effects, intensity = 1) {
    this.chargeParticleTimer -= dt;
    if (this.chargeParticleTimer <= 0) {
      this.chargeParticleTimer = MISSILE_MAN_CONFIG.shotGatherInterval;
      const mx = this.x + Math.cos(this.attackAngle) * (this.radius + 12);
      const my = this.y + Math.sin(this.attackAngle) * (this.radius + 12);
      effects.spawnGatherParticles(mx, my, Math.max(2, Math.round(3 * intensity)), {
        color: '#ff2a4b',
        secondaryColor: '#ff7b8a',
        radiusMin: 36,
        radiusMax: 86,
        lifeMin: 0.14,
        lifeMax: 0.24,
        size: 3.4,
      });
    }
  }

  _firePlasmaBullet(angle, bullets, effects) {
    const offsets = this.isUber ? [-0.2, 0, 0.2] : [0];
    for (const off of offsets) {
      const a = angle + off;
      const mx = this.x + Math.cos(a) * (this.radius + 12);
      const my = this.y + Math.sin(a) * (this.radius + 12);
      bullets.push(
        new Bullet(mx, my, a, {
          owner: 'enemy',
          speed: MISSILE_MAN_CONFIG.shotSpeed,
          damage: Math.round(BULLET_CONFIG.enemyDamage * (this.damageMult || 1)),
          sourceEnemy: this,
          onHitAilment: this.isUber ? { kind: 'aftershock', amount: 65 } : null,
        })
      );
    }
    effects.playEnemyFire(this.x + Math.cos(angle) * (this.radius + 12), this.y + Math.sin(angle) * (this.radius + 12), angle);
  }

  _updateShotBurst(dt, angleToPlayer, bullets, effects) {
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 10 * dt);
      this.angle = this.attackAngle;
      const p = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      this._emitShotChargeParticles(dt, effects, 0.9 + p * 0.9);
      if (this.phaseTimer <= 0) {
        this._firePlasmaBullet(this.attackAngle, bullets, effects);
        this.burstShotsLeft -= 1;
        this.phase = 'between';
        this.phaseDuration = MISSILE_MAN_CONFIG.shotBurstInterval;
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'between') {
      this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 8 * dt);
      this.angle = this.attackAngle;
      if (this.burstShotsLeft > 0) {
        this._emitShotChargeParticles(dt, effects, 0.7);
      }
      if (this.phaseTimer <= 0) {
        if (this.burstShotsLeft > 0) {
          this._firePlasmaBullet(this.attackAngle, bullets, effects);
          this.burstShotsLeft -= 1;
          if (this.burstShotsLeft > 0) {
            this.phaseTimer = MISSILE_MAN_CONFIG.shotBurstInterval;
          } else {
            this.phase = 'recover';
            this.phaseDuration = MISSILE_MAN_CONFIG.shotRecover;
            this.phaseTimer = this.phaseDuration;
          }
        } else {
          this.phase = 'recover';
          this.phaseDuration = MISSILE_MAN_CONFIG.shotRecover;
          this.phaseTimer = this.phaseDuration;
        }
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 5 * dt);
      if (this.phaseTimer <= 0) this._returnToSway();
    }
  }

  _updateMeleeSweep(dt, angleToPlayer, effects) {
    this.phaseTimer -= dt;
    if (this.phase === 'telegraph') {
      if (this.phaseTimer > MISSILE_MAN_CONFIG.sweepLockRemaining) {
        this.attackAngle = this._turnToward(this.attackAngle, angleToPlayer, 9 * dt);
        this.angle = this.attackAngle;
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'active';
        this.phaseDuration = MISSILE_MAN_CONFIG.sweepActive;
        this.phaseTimer = this.phaseDuration;
        this.activeAttackId += 1;
        this.attackHitResolved = false;
        effects.playEnemySwing(
          this.x,
          this.y,
          this.attackAngle,
          MISSILE_MAN_CONFIG.sweepArc,
          MISSILE_MAN_CONFIG.sweepRange,
          this.swingDir,
          true
        );
      }
    } else if (this.phase === 'active') {
      if (this.phaseTimer <= 0) {
        this.phase = 'recover';
        this.phaseDuration = MISSILE_MAN_CONFIG.sweepRecover;
        this.phaseTimer = this.phaseDuration;
      }
    } else if (this.phase === 'recover') {
      this.angle = this._turnToward(this.angle, angleToPlayer, 5 * dt);
      if (this.phaseTimer <= 0) this._returnToSway();
    }
  }

  _turnToward(current, target, maxStep) {
    const diff = normalizeAngle(target - current);
    if (Math.abs(diff) <= maxStep) return target;
    return current + Math.sign(diff) * maxStep;
  }

  _clampToArena(arenaWidth, arenaHeight) {
    const pad = this.radius + 16;
    this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
    this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
  }

  drawTelegraph(ctx) {
    if (this.isUber) {
      for (const sm of this.uberSmokeZones) {
        const a = Math.min(1, sm.timer / 0.8) * 0.24;
        ctx.save();
        ctx.fillStyle = `rgba(148, 163, 184, ${a})`;
        ctx.strokeStyle = `rgba(96, 165, 250, ${a * 1.9})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 6]);
        NS.traceDodecagon(ctx, sm.x, sm.y, sm.radius);
        ctx.stroke();
        ctx.fill();
        ctx.setLineDash([]);
        ctx.restore();
      }
      for (const bm of this.uberBombs) {
        const p = 1 - Math.max(0, bm.timer) / Math.max(0.01, bm.maxTimer);
        ctx.save();
        ctx.fillStyle = `rgba(255, 77, 90, ${0.12 + p * 0.18})`;
        ctx.strokeStyle = bm.timer < 0.22 ? '#ffe066' : '#ff6b4a';
        ctx.lineWidth = bm.timer < 0.22 ? 3.5 : 2;
        NS.traceDodecagon(ctx, bm.x, bm.y, bm.radius);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2;
        NS.traceDodecagon(ctx, bm.x, bm.y, Math.max(4, bm.radius * (1 - p)));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bm.x - 10, bm.y);
        ctx.lineTo(bm.x + 10, bm.y);
        ctx.moveTo(bm.x, bm.y - 10);
        ctx.lineTo(bm.x, bm.y + 10);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this.isBroken || this.state !== 'dash_slash' || this.phase !== 'telegraph') return;
    const progress = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
    const isLocked = this.phaseTimer <= MISSILE_MAN_CONFIG.dashSlashLockRemaining;
    const dist = Math.hypot(this.dashTargetX - this.x, this.dashTargetY - this.y);
    const angle = this.attackAngle;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(angle);

    // 突進進路の警告レーン
    const laneHalfW = this.radius * 0.85;
    const laneAlpha = isLocked ? 0.34 : 0.14 + progress * 0.14;
    const grad = ctx.createLinearGradient(0, 0, dist, 0);
    grad.addColorStop(0, `rgba(255, 140, 26, ${laneAlpha})`);
    grad.addColorStop(0.7, `rgba(255, 42, 75, ${laneAlpha * 1.15})`);
    grad.addColorStop(1, `rgba(255, 224, 102, ${laneAlpha * 0.6})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, -laneHalfW, dist, laneHalfW * 2);

    // レーン外枠の破線
    ctx.strokeStyle = isLocked ? '#fff0a6' : 'rgba(255, 120, 48, 0.85)';
    ctx.lineWidth = isLocked ? 3 : 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(0, -laneHalfW);
    ctx.lineTo(dist, -laneHalfW);
    ctx.moveTo(0, laneHalfW);
    ctx.lineTo(dist, laneHalfW);
    ctx.stroke();
    ctx.setLineDash([]);

    // 進行方向を示すアニメーション矢印（>>>）
    const chevronCount = Math.max(2, Math.floor(dist / 70));
    const shift = (progress * 180) % 70;
    ctx.strokeStyle = isLocked ? '#ffffff' : '#ffe066';
    ctx.lineWidth = 3;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    for (let i = 0; i < chevronCount; i++) {
      const cx = 36 + i * 70 + shift * 0.45;
      if (cx > dist - 14) continue;
      ctx.beginPath();
      ctx.moveTo(cx - 12, -14);
      ctx.lineTo(cx + 4, 0);
      ctx.lineTo(cx - 12, 14);
      ctx.stroke();
    }

    // 収束警告リング
    ctx.strokeStyle = isLocked ? '#ff4757' : '#ffb347';
    ctx.lineWidth = isLocked ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 14 + (1 - progress) * 44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.parryStaggerTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    }

    if (this.isUber && !this.isBroken) {
      const pulse = 0.72 + 0.28 * Math.sin(performance.now() * 0.009);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // ブレイク状態の残り時間リング
    if (this.isBroken) {
      const effDur = this.currentBreakDuration || MISSILE_MAN_CONFIG.breakDuration;
      const ratio = Math.max(0, this.breakTimer / effDur);
      const pulse = 0.6 + 0.4 * Math.sin(this.breakTimer * 18);
      const effMult = getEffectiveBreakMultiplier(MISSILE_MAN_CONFIG.breakDamageMultiplier);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.22)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 16, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 224, 102, ${0.7 + 0.3 * pulse})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();

      ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066';
      ctx.fillText(`BREAK x${effMult.toFixed(2)}`, 0, -this.radius - 26);
      ctx.restore();
    }

    const isMeleeWindup =
      !this.isBroken &&
      (this.state === 'melee_sweep' || this.state === 'dash_slash') &&
      this.phase === 'telegraph';
    const isMeleeActive =
      !this.isBroken &&
      (this.state === 'melee_sweep' || this.state === 'dash_slash') &&
      this.phase === 'active';
    const isMeleeGlint =
      isMeleeWindup && this.phaseTimer <= MISSILE_MAN_CONFIG.parryGlintLeadTime;
    const isMissileActive =
      !this.isBroken &&
      this.state === 'missile_barrage' &&
      (this.phase === 'telegraph' || this.phase === 'firing');
    const isShotTelegraph =
      !this.isBroken &&
      this.state === 'shot_burst' &&
      (this.phase === 'telegraph' || (this.phase === 'between' && this.burstShotsLeft > 0));

    const telegraphProgress =
      this.phase === 'telegraph'
        ? 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration)
        : 0;

    ctx.save();
    let drawAngle = this.angle;
    let scaleX = 1;
    let scaleY = 1;

    if (isMeleeWindup) {
      const ease = 1 - Math.pow(1 - telegraphProgress, 2);
      drawAngle = this.attackAngle - this.swingDir * 0.58 * ease;
      if (this.state === 'dash_slash') {
        scaleX = 1 - 0.14 * ease;
        scaleY = 1 + 0.12 * ease;
      }
    } else if (this.state === 'dash_slash' && this.phase === 'active') {
      scaleX = 1.18;
      scaleY = 0.88;
    }

    ctx.rotate(drawAngle);
    ctx.scale(scaleX, scaleY);

    let bodyFill = '#2b1e14';
    let bodyStroke = '#ff8c1a';
    let coreColor = '#ffb347';

    if (this.hitFlashTimer > 0) {
      bodyFill = '#ffffff';
      bodyStroke = '#ffe066';
      coreColor = '#ffffff';
    } else if (this.isBroken) {
      const flicker = Math.floor(this.breakTimer * 12) % 2 === 0;
      bodyFill = flicker ? '#4d3b14' : '#33270d';
      bodyStroke = '#ffe066';
      coreColor = '#ffe066';
    } else if (isMeleeGlint) {
      bodyFill = '#5e2c14';
      bodyStroke = '#fff0a6';
      coreColor = '#ffffff';
    } else if (isShotTelegraph) {
      bodyFill = '#42101c';
      bodyStroke = '#ff2a4b';
      coreColor = '#ff6b81';
    }

    // 振りかぶり＆ダッシュ斬り・薙ぎ払い中の大型エネルギー棒
    if (isMeleeWindup || isMeleeActive) {
      let bladeAngle;
      let bladeLen;
      let bladeColor;
      let bladeWidth;

      if (isMeleeWindup) {
        const ease = 1 - Math.pow(1 - telegraphProgress, 2);
        bladeAngle = -this.swingDir * (0.85 + 0.55 * ease);
        bladeLen = this.radius * 1.45 + 28 * ease;
        bladeColor = isMeleeGlint ? '#fff3b0' : '#ff7b24';
        bladeWidth = isMeleeGlint ? 12 : 9;
      } else {
        const activeP = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
        const ease = 1 - Math.pow(1 - activeP, 2.5);
        const halfA = 1.3;
        bladeAngle =
          normalizeAngle(this.attackAngle - drawAngle) +
          this.swingDir * (-halfA + halfA * 2 * ease);
        bladeLen =
          this.state === 'dash_slash'
            ? MISSILE_MAN_CONFIG.dashSlashRange - this.radius - 4
            : MISSILE_MAN_CONFIG.sweepRange - this.radius - 6;
        bladeColor = '#ff6a1a';
        bladeWidth = 13;
      }

      ctx.save();
      ctx.rotate(bladeAngle);
      ctx.globalCompositeOperation = 'lighter';
      const bStart = this.radius * 0.4;
      const bEnd = this.radius + bladeLen;
      const bShoulder = bEnd - Math.min(22, bladeLen * 0.28);
      const bw = bladeWidth * 0.55;
      // 鋭角先端を持つ角張りエネルギーブレード刀身
      ctx.fillStyle = bladeColor;
      ctx.beginPath();
      ctx.moveTo(bStart, -bw);
      ctx.lineTo(bShoulder, -bw * 0.85);
      ctx.lineTo(bEnd + 6, 0);
      ctx.lineTo(bShoulder, bw * 0.85);
      ctx.lineTo(bStart, bw);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(bStart + 4, -2.2);
      ctx.lineTo(bShoulder + 2, -1.6);
      ctx.lineTo(bEnd + 2, 0);
      ctx.lineTo(bShoulder + 2, 1.6);
      ctx.lineTo(bStart + 4, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 高密度重装メカボディ（MISSILE MAN）
    const nowSecM = typeof performance !== 'undefined' ? performance.now() * 0.001 : 0;
    if (NS.mechaDraw && NS.mechaDraw.drawMissileManChassis) {
      NS.mechaDraw.drawMissileManChassis(ctx, {
        r: this.radius,
        bodyFill,
        bodyStroke,
        coreColor,
        isHit: this.hitFlashTimer > 0,
        isBroken: this.isBroken,
        isMissileActive,
        isDash: this.state === 'dash_slash' && this.phase === 'active',
        time: nowSecM,
        hpRatio: this.hp / Math.max(1, this.maxHp),
      });
    } else {
      ctx.fillStyle = bodyFill;
      ctx.strokeStyle = bodyStroke;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 赤い弾丸チャージコア
    if (isShotTelegraph) {
      const p =
        this.phase === 'telegraph'
          ? telegraphProgress
          : 0.65 + 0.35 * (1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration));
      const orbR = 6 + p * 11;
      const mx = this.radius + 12;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 42, 75, ${0.45 + p * 0.45})`;
      ctx.beginPath();
      ctx.arc(mx, 0, orbR * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(mx, 0, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.arc(mx, 0, orbR * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // 近接／ダッシュ斬り直前の白黄パリィ閃光
    if (isMeleeGlint) {
      const t = 1 - Math.max(0, this.phaseTimer) / MISSILE_MAN_CONFIG.parryGlintLeadTime;
      const size = 38 + t * 34;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 14 + t * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

// ============================================================
// 雑魚敵C：ミサイル型（中距離から加速誘導ミサイルを発射）
// ============================================================
class MobMissile {
  constructor(startX, startY) {
    this.kind = 'missile_mob';
    this.rewardType = 'mob_missile';
    this.x = startX;
    this.y = startY;
    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.radius = 19;
    this.maxHp = Math.round(54 * diff.hpMult);
    this.hp = this.maxHp;
    this.posture = 32;
    this.progressValue = 9;
    this.alive = true;
    this.angle = 0;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;

    this.state = 'move'; // 'move' | 'telegraph' | 'recover' | 'stunned'
    this.timer = 0.9 + Math.random() * 0.5;
    this.swayPhase = Math.random() * Math.PI * 2;
    this.orbitDir = Math.random() < 0.5 ? 1 : -1;
    this.hasEnteredArena = false;
    this.isBroken = false;
  }

  getActiveMeleeAttack() {
    return null;
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.state === 'stunned' || rawPosture <= 0) return { broke: false };
    this.posture -= rawPosture * getPostureDamageMultiplier(false, this);
    if (this.posture <= 0) {
      this.posture = 32;
      this.state = 'stunned';
      this.isBroken = true;
      this.timer = getEffectiveBreakDuration(MOB_CONFIG.saberParryStun);
      effects.spawnFloatingText(this.x, this.y - 26, 'BREAK', '#ffe066', 1.1, 0.65);
      effects.spawnRing(this.x, this.y, this.radius, this.radius + 32, '#ffe066', 3, 0.24);
      notifyEnemyBroken(this);
      if (tryBreakExecute(this, effects)) {
        this.alive = false;
        effects.playMobDefeat(this.x, this.y, '#ff4757');
        return { broke: true, executed: true };
      }
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, effects, isMelee = false) {
    const isBreakCrit = this.state === 'stunned';
    const mult = isBreakCrit ? getEffectiveBreakMultiplier(MOB_CONFIG.saberStunDamageMult, isMelee) : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit);
    const executed = isBreakCrit ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, executed ? '#ff4757' : '#ff8c1a');
      return { defeated: true, isStunCrit: isBreakCrit, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: isBreakCrit, executed: false, finalDamage };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), false);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.state === 'stunned' ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, executed ? '#ff4757' : '#ff8c1a');
      return { defeated: true, isStunCrit: false, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: false, executed: false, finalDamage };
  }

  update(dt, player, arenaWidth, arenaHeight, bullets, effects) {
    if (!this.alive) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.swayPhase += dt * 2.4;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    const angleToPlayer = Math.atan2(dy, dx);
    const pad = this.radius + 22;

    if (!this.hasEnteredArena) {
      if (this.x >= pad + 18 && this.x <= arenaWidth - pad - 18 && this.y >= pad + 18 && this.y <= arenaHeight - pad - 18) {
        this.hasEnteredArena = true;
      }
    }

    if (this.state === 'stunned') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'move';
        this.isBroken = false;
        this.timer = 0.8;
      }
      if (this.hasEnteredArena) {
        this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
        this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
      }
      return;
    }

    this.angle = angleToPlayer;

    // 画面外スポーン直後は、プレイヤー距離に関係なく必ずアリーナ内へ速やかに侵入する
    if (!this.hasEnteredArena) {
      const targetX = Math.max(pad + 60, Math.min(arenaWidth - pad - 60, arenaWidth * 0.5 + (player.x - arenaWidth * 0.5) * 0.35));
      const targetY = Math.max(pad + 60, Math.min(arenaHeight - pad - 60, arenaHeight * 0.5 + (player.y - arenaHeight * 0.5) * 0.35));
      const inA = Math.atan2(targetY - this.y, targetX - this.x);
      this.x += Math.cos(inA) * 230 * dt;
      this.y += Math.sin(inA) * 230 * dt;
      if (this.x >= pad + 18 && this.x <= arenaWidth - pad - 18 && this.y >= pad + 18 && this.y <= arenaHeight - pad - 18) {
        this.hasEnteredArena = true;
      }
      return;
    }

    this.timer -= dt;

    if (this.state === 'move') {
      // 中距離(240〜370px)を保ちつつ、壁際では後退せずアリーナ内側へ回り込む
      const fx = Math.cos(angleToPlayer);
      const fy = Math.sin(angleToPlayer);
      const wallMargin = 135;

      let pushInX = 0;
      let pushInY = 0;
      if (this.x < wallMargin) pushInX = ((wallMargin - this.x) / wallMargin) * 180;
      else if (this.x > arenaWidth - wallMargin) pushInX = -((this.x - (arenaWidth - wallMargin)) / wallMargin) * 180;
      if (this.y < wallMargin) pushInY = ((wallMargin - this.y) / wallMargin) * 180;
      else if (this.y > arenaHeight - wallMargin) pushInY = -((this.y - (arenaHeight - wallMargin)) / wallMargin) * 180;

      let desiredSpd = dist < 230 ? -75 : dist > 370 ? 130 : 20;
      let strafe = Math.sin(this.swayPhase) * 85;

      // 後退方向が画面端に近すぎる場合は後退をやめ、アリーナ中央側へ大きく横旋回する
      const backingIntoWall =
        desiredSpd < 0 &&
        ((this.x < wallMargin && -fx < -0.15) ||
          (this.x > arenaWidth - wallMargin && -fx > 0.15) ||
          (this.y < wallMargin && -fy < -0.15) ||
          (this.y > arenaHeight - wallMargin && -fy > 0.15));
      if (backingIntoWall) {
        desiredSpd = 0;
        const toCenterX = arenaWidth * 0.5 - this.x;
        const toCenterY = arenaHeight * 0.5 - this.y;
        const perpDot = -fy * toCenterX + fx * toCenterY;
        this.orbitDir = perpDot >= 0 ? 1 : -1;
        strafe = this.orbitDir * 140;
      }

      this.x += (fx * desiredSpd - fy * strafe + pushInX) * dt;
      this.y += (fy * desiredSpd + fx * strafe + pushInY) * dt;

      if (this.timer <= 0) {
        this.state = 'telegraph';
        this.timer = 0.55;
      }
    } else if (this.state === 'telegraph') {
      if (Math.random() < 0.45) {
        effects.spawnSparks(this.x, this.y, 1, {
          color: '#ff9f43',
          secondaryColor: '#ffe066',
          speedMin: 40,
          speedMax: 110,
          spread: Math.PI * 2,
          lifeMin: 0.08,
          lifeMax: 0.16,
          length: 7,
          width: 2,
        });
      }
      if (this.timer <= 0) {
        // 左右2発のミサイルを発射
        const rightX = -Math.sin(this.angle);
        const rightY = Math.cos(this.angle);
        const side = this.radius * 0.9;
        const leftA = this.angle - 0.85;
        const rightA = this.angle + 0.85;
        const mDmg = Math.round(12 * (this.damageMult || 1));
        bullets.push(new Missile(this.x - rightX * side, this.y - rightY * side, leftA, { sourceEnemy: this, damage: mDmg }));
        bullets.push(new Missile(this.x + rightX * side, this.y + rightY * side, rightA, { sourceEnemy: this, damage: mDmg }));
        effects.playMissileLaunch(this.x, this.y, this.angle);
        this.state = 'recover';
        this.timer = 1.65 + Math.random() * 0.55;
      }
    } else if (this.state === 'recover') {
      if (this.timer <= 0) {
        this.state = 'move';
        this.timer = 0.7 + Math.random() * 0.4;
      }
    }

    // 一度アリーナ内に入ったら確実に画面内へ固定（画面外逃亡を完全防止）
    this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
    this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.hp < this.maxHp) {
      const w = 38;
      ctx.fillStyle = 'rgba(8, 12, 20, 0.85)';
      ctx.fillRect(-w / 2, -this.radius - 13, w, 5);
      ctx.fillStyle = '#ff9f43';
      ctx.fillRect(-w / 2, -this.radius - 13, w * (this.hp / this.maxHp), 5);
    }

    if (this.state === 'stunned') {
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066';
      ctx.fillText('BREAK', 0, -this.radius - 18);
    }

    ctx.rotate(this.angle);
    const charging = this.state === 'telegraph';

    // 左右ミサイルポッド
    ctx.fillStyle = charging ? '#ffb347' : '#3a2216';
    ctx.strokeStyle = charging ? '#ffe066' : '#ff8c1a';
    ctx.lineWidth = 2;
    ctx.fillRect(-8, -this.radius - 3, 14, 7);
    ctx.strokeRect(-8, -this.radius - 3, 14, 7);
    ctx.fillRect(-8, this.radius - 4, 14, 7);
    ctx.strokeRect(-8, this.radius - 4, 14, 7);

    // 本体（菱形装甲）
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : charging ? '#4d2712' : '#261815';
    ctx.strokeStyle = this.hitFlashTimer > 0 ? '#ffe066' : '#ff8c1a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(this.radius + 4, 0);
    ctx.lineTo(0, -this.radius * 0.85);
    ctx.lineTo(-this.radius * 0.9, 0);
    ctx.lineTo(0, this.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = charging ? '#fff3b0' : '#ff9f43';
    ctx.beginPath();
    ctx.arc(3, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ============================================================
// Mission 4 破壊ターゲット（高耐久・同時1体・破壊後一定時間で再出現）
// ============================================================
class DestructibleTarget {
  constructor(x, y, index = 1) {
    this.kind = 'destructible_target';
    this.rewardType = 'destructible_target';
    this.index = index;
    this.x = x;
    this.y = y;
    const diff = getDiffScale();
    this.radius = 36;
    this.maxHp = Math.round(260 * diff.hpMult);
    this.hp = this.maxHp;
    this.alive = true;
    this.isBroken = false;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;
    this.rot = 0;
    this.pulse = 0;
  }

  getActiveMeleeAttack() {
    return null;
  }

  applyPostureDamage() {
    return { broke: false };
  }

  takeDamage(rawDamage, effects) {
    if (!this.alive) {
      return { defeated: false, isStunCrit: false, executed: false, finalDamage: 0 };
    }
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.11;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    if (this.hp <= 0) {
      this.alive = false;
      effects.playEnemyBreak(this.x, this.y, false);
      effects.spawnFloatingText(this.x, this.y - this.radius - 20, 'TARGET DESTROYED', '#ffe066', 1.3, 0.9);
      return { defeated: true, isStunCrit: false, executed: false, finalDamage };
    }
    return { defeated: false, isStunCrit: false, executed: false, finalDamage };
  }

  takeSpecialDamage(rawDamage, effects) {
    if (!this.alive) {
      return { defeated: false, isStunCrit: false, executed: false, finalDamage: 0 };
    }
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), false);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.11;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    if (this.hp <= 0) {
      this.alive = false;
      effects.playEnemyBreak(this.x, this.y, false);
      effects.spawnFloatingText(this.x, this.y - this.radius - 20, 'TARGET DESTROYED', '#ffe066', 1.3, 0.9);
      return { defeated: true, isStunCrit: false, executed: false, finalDamage };
    }
    return { defeated: false, isStunCrit: false, executed: false, finalDamage };
  }

  update(dt) {
    if (!this.alive) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.rot += 0.9 * dt;
    this.pulse += dt * 4;
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);

    // ターゲット強調マーカー（パルスリング）
    const p = 0.5 + 0.5 * Math.sin(this.pulse);
    ctx.strokeStyle = `rgba(255, 224, 102, ${0.35 + p * 0.45})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 14 + p * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 外殻六角コア
    ctx.save();
    ctx.rotate(this.rot);
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#1b2438';
    ctx.strokeStyle = this.hitFlashTimer > 0 ? '#ffe066' : '#f59f00';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * this.radius;
      const py = Math.sin(a) * this.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 内部発光リアクター
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffe066' : '#ff6b4a';
    ctx.beginPath();
    ctx.arc(0, 0, 15 + p * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 頭上HPバー＆ラベル
    const barW = 76;
    const barY = -this.radius - 22;
    ctx.fillStyle = 'rgba(6, 10, 18, 0.9)';
    ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 10);
    ctx.fillStyle = '#ff6b4a';
    ctx.fillRect(-barW / 2, barY, barW * Math.max(0, this.hp / this.maxHp), 8);

    ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe066';
    ctx.fillText(`TARGET #${this.index} (${Math.ceil(this.hp)}/${this.maxHp})`, 0, barY - 5);

    ctx.restore();
  }
}

// ============================================================
// ガレージ用 機体テストカカシ（DPS / 体幹DPS 計測・攻撃ON/OFF切替）
// ============================================================
class TrainingDummy {
  constructor(x, y) {
    this.kind = 'training_dummy';
    this.bossName = 'TRAINING DUMMY // カカシ';
    this.x = x;
    this.y = y;
    this.radius = 40;
    this.maxHp = 10000;
    this.hp = this.maxHp;
    this.maxPosture = 100;
    this.posture = this.maxPosture;
    this.isBroken = false;
    this.breakTimer = 0;
    this.currentBreakDuration = 3.5;
    this.alive = true;
    this.state = 'idle';
    this.angle = Math.PI;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;
    this.pulse = 0;

    this.attackEnabled = false;
    this.attackCooldown = 1.6;
    this.attackPhase = 0; // 0: bullet burst, 1: melee sweep
    this.meleeWindup = 0;
    this.meleeActive = 0;
    this.meleeResolved = false;
    this.meleeAngle = Math.PI;

    this.resetMetrics();
  }

  resetMetrics() {
    this.sessionTime = 0;
    this.firstHitTime = null;
    this.lastHitTime = null;
    this.totalLifeDamage = 0;
    this.totalPostureDamage = 0;
    this.breakCount = 0;
    this.lifeEvents = []; // { t, v }
    this.postureEvents = []; // { t, v }
    this.peakLifeDps = 0;
    this.peakPostureDps = 0;
    this.posture = this.maxPosture;
    this.isBroken = false;
    this.breakTimer = 0;
    this.heatBurn = null;
  }

  _recordLifeDamage(val) {
    if (!(val > 0)) return;
    if (this.firstHitTime === null) this.firstHitTime = this.sessionTime;
    this.lastHitTime = this.sessionTime;
    this.totalLifeDamage += val;
    this.lifeEvents.push({ t: this.sessionTime, v: val });
  }

  _recordPostureDamage(val) {
    if (!(val > 0)) return;
    if (this.firstHitTime === null) this.firstHitTime = this.sessionTime;
    this.lastHitTime = this.sessionTime;
    this.totalPostureDamage += val;
    this.postureEvents.push({ t: this.sessionTime, v: val });
  }

  getMetrics() {
    const windowSec = 5.0;
    const cutoff = this.sessionTime - windowSec;
    while (this.lifeEvents.length > 0 && this.lifeEvents[0].t < cutoff) this.lifeEvents.shift();
    while (this.postureEvents.length > 0 && this.postureEvents[0].t < cutoff) this.postureEvents.shift();

    const lifeSum = this.lifeEvents.reduce((s, e) => s + e.v, 0);
    const postureSum = this.postureEvents.reduce((s, e) => s + e.v, 0);
    const activeSpan =
      this.firstHitTime === null ? 1 : Math.max(0.5, Math.min(windowSec, this.sessionTime - this.firstHitTime));
    const curLifeDps = this.lifeEvents.length > 0 ? lifeSum / activeSpan : 0;
    const curPostureDps = this.postureEvents.length > 0 ? postureSum / activeSpan : 0;
    if (curLifeDps > this.peakLifeDps) this.peakLifeDps = curLifeDps;
    if (curPostureDps > this.peakPostureDps) this.peakPostureDps = curPostureDps;

    return {
      curLifeDps,
      peakLifeDps: this.peakLifeDps,
      totalLifeDamage: this.totalLifeDamage,
      curPostureDps,
      peakPostureDps: this.peakPostureDps,
      totalPostureDamage: this.totalPostureDamage,
      breakCount: this.breakCount,
    };
  }

  startEntrance(sx, sy, tx, ty) {
    this.x = tx;
    this.y = ty;
    this.state = 'idle';
  }

  markMeleeResolved() {
    this.meleeResolved = true;
  }

  getActiveMeleeAttack() {
    if (!this.attackEnabled || this.meleeActive <= 0 || this.meleeResolved) return null;
    return {
      x: this.x,
      y: this.y,
      angle: this.meleeAngle,
      arcAngle: (115 * Math.PI) / 180,
      range: 130,
      damage: 14,
    };
  }

  onMeleeParried(px, py, effects) {
    this.meleeResolved = true;
    this.meleeActive = 0;
    this.meleeWindup = 0;
    this.attackCooldown = 1.8;
    const s = getSkillStats();
    const baseParryPosture = ENEMY_CONFIG.parryMeleePostureDamage;
    // CL-45-06 / CL-58-06: パリィ時、敵の現在体幹ゲージのX%に等しい値を体幹ダメージとして与える
    const ratioPosture =
      s && s.parryPostureRatioDmgPct > 0 && this.posture > 0
        ? this.posture * (s.parryPostureRatioDmgPct / 100)
        : 0;
    const res = this.applyPostureDamage(baseParryPosture + ratioPosture, effects, true);
    if (ratioPosture > 0 && effects) {
      const mult = getPostureDamageMultiplier(true, this);
      const pLbl = NS.tr ? NS.tr('体幹', 'POSTURE') : '体幹';
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `${pLbl} -${Math.round(ratioPosture * mult)}`, '#ffe066', 0.95, 0.55);
    }
    return { broke: res.broke, executed: false };
  }

  applyPostureDamage(rawPosture, effects, isParry = false) {
    if (!(rawPosture > 0) || this.isBroken) return { broke: false, executed: false };
    const mult = getPostureDamageMultiplier(isParry, this);
    const dealt = rawPosture * mult;
    this._recordPostureDamage(dealt);
    this.posture = Math.max(0, this.posture - dealt);
    if (this.posture <= 0) {
      this.isBroken = true;
      this.currentBreakDuration = getEffectiveBreakDuration(3.5);
      this.breakTimer = this.currentBreakDuration;
      this.breakCount += 1;
      notifyEnemyBroken(this);
      if (effects) effects.playEnemyBreak(this.x, this.y, true);
      return { broke: true, executed: false };
    }
    return { broke: false, executed: false };
  }

  takeDamage(rawDamage, postureChip = 0, effects = null, isMelee = false) {
    const mult = this.isBroken
      ? getEffectiveBreakMultiplier(ENEMY_CONFIG.breakDamageMultiplier, isMelee)
      : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult);
    this._recordLifeDamage(finalDamage);
    this.hitFlashTimer = 0.08;
    if (effects) effects.playHitEnemy(this.x, this.y, finalDamage, this.isBroken);

    let broke = false;
    if (postureChip > 0 && !this.isBroken) {
      const pr = this.applyPostureDamage(postureChip, effects, false);
      broke = pr.broke;
    }
    this.hp = this.maxHp; // カカシは倒れない
    return { finalDamage, isBreakCrit: this.isBroken, broke, executed: false, defeated: false };
  }

  takeDotDamage(rawDamage, postureChip = 0, effects = null) {
    const mult = this.isBroken
      ? getEffectiveBreakMultiplier(ENEMY_CONFIG.breakDamageMultiplier, false)
      : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult, false);
    this._recordLifeDamage(finalDamage);
    let broke = false;
    if (postureChip > 0 && !this.isBroken) {
      const pr = this.applyPostureDamage(postureChip, effects, false);
      broke = pr.broke;
    }
    this.hp = this.maxHp;
    return { finalDamage, isBreakCrit: this.isBroken, broke, executed: false, defeated: false };
  }

  takeSpecialDamage(rawDamage, effects = null) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), false);
    this._recordLifeDamage(finalDamage);
    this.hitFlashTimer = 0.08;
    if (effects) effects.playHitEnemy(this.x, this.y, finalDamage, false);
    this.hp = this.maxHp;
    return { finalDamage, defeated: false };
  }

  update(dt, player, arenaWidth, arenaHeight, bullets, effects) {
    this.sessionTime += dt;
    this.pulse += dt * 3.5;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.angle = Math.atan2(player.y - this.y, player.x - this.x);

    if (this.isBroken) {
      this.breakTimer -= dt;
      if (this.breakTimer <= 0) {
        this.isBroken = false;
        this.posture = this.maxPosture;
      }
      this.meleeWindup = 0;
      this.meleeActive = 0;
      return;
    }

    if (!this.attackEnabled) {
      this.meleeWindup = 0;
      this.meleeActive = 0;
      return;
    }

    if (this.meleeWindup > 0) {
      this.meleeWindup -= dt;
      if (this.meleeWindup <= 0) {
        this.meleeActive = 0.14;
        this.meleeResolved = false;
        if (effects) effects.playEnemySweep(this.x, this.y, this.meleeAngle, 130, (115 * Math.PI) / 180);
      }
      return;
    }

    if (this.meleeActive > 0) {
      this.meleeActive -= dt;
      if (this.meleeActive <= 0) {
        this.attackCooldown = 1.75;
      }
      return;
    }

    this.attackCooldown -= dt;
    if (this.attackCooldown <= 0) {
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist <= 165 && this.attackPhase % 2 === 1) {
        this.meleeAngle = this.angle;
        this.meleeWindup = 0.52;
        this.meleeResolved = false;
      } else {
        // 3発のパリィ可能なテスト弾を発射
        for (let k = -1; k <= 1; k++) {
          bullets.push(
            new NS.Bullet(this.x, this.y, this.angle + k * 0.16, {
              owner: 'enemy',
              speed: 310,
              radius: 7,
              maxLifetime: 4.5,
              damage: 12,
              sourceEnemy: this,
            })
          );
        }
        this.attackCooldown = 1.65;
      }
      this.attackPhase += 1;
    }
  }

  drawTelegraph(ctx) {
    if (!this.attackEnabled || !(this.meleeWindup > 0)) return;
    const progress = 1 - Math.max(0, this.meleeWindup / 0.52);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = `rgba(255, 71, 87, ${0.14 + progress * 0.24})`;
    ctx.strokeStyle = `rgba(255, 190, 92, ${0.5 + progress * 0.5})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 130, this.meleeAngle - ((115 * Math.PI) / 180) / 2, this.meleeAngle + ((115 * Math.PI) / 180) / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // ターゲットリング
    const p = 0.5 + 0.5 * Math.sin(this.pulse);
    ctx.strokeStyle = this.isBroken ? '#ffe066' : `rgba(56, 217, 255, ${0.4 + 0.35 * p})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 本体（カカシ標的デザイン）
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : this.isBroken ? '#3d3012' : '#162236';
    ctx.strokeStyle = this.isBroken ? '#ffe066' : this.attackEnabled ? '#ff6b4a' : '#38d9ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 標的同心円
    ctx.strokeStyle = this.hitFlashTimer > 0 ? '#ffe066' : 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = this.attackEnabled ? '#ff4757' : '#38d9ff';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    // 頭上ラベル
    ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.isBroken ? '#ffe066' : '#8cfaff';
    ctx.fillText(
      this.isBroken ? 'DUMMY [POSTURE BREAK!!]' : `TRAINING DUMMY (${this.attackEnabled ? (NS.tr ? NS.tr('攻撃ON', 'ATK ON') : '攻撃ON') : (NS.tr ? NS.tr('攻撃OFF', 'ATK OFF') : '攻撃OFF')})`,
      0,
      -this.radius - 16
    );
    ctx.restore();
  }
}

// ============================================================
// ランクI以降 乱入エリート機(1)：GLITCH // BUG-404
// ・プレイヤーから一定距離（280〜350px）を保とうとする俊敏な引き撃ちAI
// ・ショットガンのように弾丸（8発）を扇状一斉発射（パリィ反射可）
// ============================================================
class BugElite {
  constructor(x, y) {
    this.kind = 'anomaly_bug';
    this.isAnomalyElite = true;
    this.displayName = 'GLITCH // BUG-404';
    this.accent = '#e879f9';
    this.rewardType = 'anomaly_elite';
    this.x = x;
    this.y = y;
    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.baseDamageReductionPct = 22;
    this.radius = 27;
    this.maxHp = Math.round(MOB_CONFIG.shooterMaxHp * 7.8 * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(62 * (diff.postureMult || 1));
    this.posture = this.maxPosture;
    this.isBroken = false;
    this.breakTimer = 0;
    this.alive = true;
    this.progressValue = 0;

    this.angle = 0;
    this.state = 'kite'; // 'kite' | 'telegraph' | 'stunned'
    this.timer = 0.85;
    this.attackAngle = 0;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.strafeSwapTimer = 1.6;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;
    this.glitchPhase = Math.random() * 10;
  }

  getActiveMeleeAttack() {
    return null;
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.isBroken || rawPosture <= 0) return { broke: false };
    this.posture = Math.max(0, this.posture - rawPosture * getPostureDamageMultiplier(false, this));
    if (this.posture <= 0) {
      this.isBroken = true;
      this.state = 'stunned';
      this.breakTimer = getEffectiveBreakDuration(2.4);
      this.timer = this.breakTimer;
      effects.playEnemyBreak(this.x, this.y, false);
      notifyEnemyBroken(this);
      if (tryBreakExecute(this, effects)) {
        this.alive = false;
        return { broke: true, executed: true };
      }
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, effects, isMelee = false) {
    const isBreakCrit = this.isBroken;
    const mult = isBreakCrit ? getEffectiveBreakMultiplier(2.2, isMelee) : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    const postureReach =
      !this.isBroken && this.maxPosture > 0 && this.posture > 0 && this.posture / this.maxPosture <= 0.25
        ? 1 - this.posture / (this.maxPosture * 0.25)
        : 0;
    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit, postureReach);
    const executed = isBreakCrit ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      return { defeated: true, isStunCrit: isBreakCrit, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: isBreakCrit, executed: false, finalDamage };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), false);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.isBroken ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      return { defeated: true, isStunCrit: false, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: false, executed: false, finalDamage };
  }

  update(dt, player, arenaWidth, arenaHeight, bullets, effects) {
    if (!this.alive) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.glitchPhase += dt * 11;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const angleToPlayer = Math.atan2(dy, dx);

    if (this.isBroken) {
      this.breakTimer -= dt;
      this.timer = this.breakTimer;
      if (this.breakTimer <= 0) {
        this.isBroken = false;
        this.posture = this.maxPosture;
        this.state = 'kite';
        this.timer = 0.55;
      }
      return;
    }

    this.angle = angleToPlayer;
    this.strafeSwapTimer -= dt;
    if (this.strafeSwapTimer <= 0) {
      this.strafeSwapTimer = 1.3 + Math.random() * 1.1;
      this.strafeDir *= -1;
    }

    // プレイヤーから一定距離（285〜355px）を維持しつつ横移動する引き撃ち挙動
    const preferredMin = 285;
    const preferredMax = 355;
    const moveSpd = this.state === 'telegraph' ? 115 : 235;
    let vx = 0;
    let vy = 0;
    const ux = dx / dist;
    const uy = dy / dist;
    const px = -uy * this.strafeDir;
    const py = ux * this.strafeDir;

    if (dist < preferredMin) {
      const push = Math.min(1, (preferredMin - dist) / 110 + 0.45);
      vx = (-ux * push + px * 0.72) * moveSpd;
      vy = (-uy * push + py * 0.72) * moveSpd;
    } else if (dist > preferredMax) {
      vx = (ux * 0.65 + px * 0.65) * moveSpd;
      vy = (uy * 0.65 + py * 0.65) * moveSpd;
    } else {
      vx = px * moveSpd * 0.85;
      vy = py * moveSpd * 0.85;
    }

    // 壁際張り付き防止（内側へ反発）
    const margin = 115;
    if (this.x < margin) vx += (1 - this.x / margin) * 260;
    if (this.x > arenaWidth - margin) vx -= (1 - (arenaWidth - this.x) / margin) * 260;
    if (this.y < margin) vy += (1 - this.y / margin) * 260;
    if (this.y > arenaHeight - margin) vy -= (1 - (arenaHeight - this.y) / margin) * 260;

    this.x = Math.max(this.radius + 14, Math.min(arenaWidth - this.radius - 14, this.x + vx * dt));
    this.y = Math.max(this.radius + 14, Math.min(arenaHeight - this.radius - 14, this.y + vy * dt));

    if (this.state === 'kite') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'telegraph';
        this.timer = 0.56;
        this.attackAngle = angleToPlayer;
        effects.spawnLockOnWarning(this.x, this.y, this.radius + 14, 0.36, '#e879f9', true, 1);
      }
    } else if (this.state === 'telegraph') {
      this.attackAngle = angleToPlayer;
      this.timer -= dt;
      if (this.timer <= 0) {
        // ショットガン一斉散弾（8発、扇状44度、速度にわずかな散らばり）
        const pellets = 8;
        const spreadArc = 0.76;
        const dmg = Math.round(13 * this.damageMult);
        for (let k = 0; k < pellets; k++) {
          const frac = pellets > 1 ? k / (pellets - 1) - 0.5 : 0;
          const a = this.attackAngle + frac * spreadArc + (Math.random() - 0.5) * 0.05;
          const spd = 430 + (k % 3) * 48 + Math.random() * 35;
          const mx = this.x + Math.cos(a) * (this.radius + 6);
          const my = this.y + Math.sin(a) * (this.radius + 6);
          bullets.push(
            new Bullet(mx, my, a, {
              owner: 'enemy',
              speed: spd,
              damage: dmg,
              radius: 6.5,
              sourceEnemy: this,
            })
          );
        }
        effects.playEnemyFire(this.x, this.y, this.attackAngle);
        this.state = 'kite';
        this.timer = 1.15;
      }
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    const jitterX = Math.sin(this.glitchPhase * 3.1) > 0.72 ? (Math.random() - 0.5) * 5 : 0;
    const jitterY = Math.cos(this.glitchPhase * 2.7) > 0.78 ? (Math.random() - 0.5) * 4 : 0;

    ctx.save();
    ctx.translate(this.x, this.y);

    // ショットガン扇状テレグラフ
    if (this.state === 'telegraph') {
      const p = 1 - Math.max(0, this.timer) / 0.56;
      const half = 0.38;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(232, 121, 249, ${0.12 + p * 0.22})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 290, this.attackAngle - half, this.attackAngle + half);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 110, 199, ${0.5 + p * 0.45})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(this.attackAngle - half) * 290, Math.sin(this.attackAngle - half) * 290);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(this.attackAngle + half) * 290, Math.sin(this.attackAngle + half) * 290);
      ctx.stroke();
      ctx.restore();
    }

    // ブレイクオーラ
    if (this.isBroken) {
      const ratio = Math.max(0, this.breakTimer / 2.4);
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    // グリッチ二層シルエット（シアンズレ＋マゼンタズレ）
    ctx.save();
    ctx.rotate(this.angle);
    const drawFrame = (ox, oy, fill, stroke) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(this.radius + 5, 0);
      ctx.lineTo(4, -this.radius * 0.92);
      ctx.lineTo(-this.radius * 0.95, -this.radius * 0.52);
      ctx.lineTo(-this.radius * 0.55, 0);
      ctx.lineTo(-this.radius * 0.95, this.radius * 0.52);
      ctx.lineTo(4, this.radius * 0.92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    drawFrame(jitterX - 2.5, jitterY, 'rgba(56, 217, 255, 0.28)', 'rgba(56, 217, 255, 0.72)');
    drawFrame(jitterX + 2.5, -jitterY, 'rgba(232, 121, 249, 0.34)', 'rgba(232, 121, 249, 0.85)');
    drawFrame(0, 0, this.hitFlashTimer > 0 ? '#ffffff' : '#26143a', this.isBroken ? '#ffe066' : '#f0abfc');

    // コアアイ（鋭角ダイヤ）
    ctx.fillStyle = this.isBroken ? '#ffe066' : '#5cf2ff';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(6, -5.2);
    ctx.lineTo(0, 0);
    ctx.lineTo(6, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 頭上ミニHPバー＆コード名
    const bw = 54;
    const hpR = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
    ctx.fillStyle = 'rgba(8, 12, 22, 0.82)';
    ctx.fillRect(-bw * 0.5, -this.radius - 16, bw, 5);
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(-bw * 0.5, -this.radius - 16, bw * hpR, 5);
    ctx.font = '800 9.5px Consolas, "Segoe UI", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5d0fe';
    ctx.fillText('BUG-404', 0, -this.radius - 21);

    ctx.restore();
  }
}

// ============================================================
// ランクI以降 乱入エリート機(2)：FATAL // ERR-500
// ・溜め動作のあと、大規模な電磁パルス（半径220px）を発射し、別座標へ瞬間ワープ
// ============================================================
class ErrorElite {
  constructor(x, y) {
    this.kind = 'anomaly_error';
    this.isAnomalyElite = true;
    this.displayName = 'FATAL // ERR-500';
    this.accent = '#ff4757';
    this.rewardType = 'anomaly_elite';
    this.x = x;
    this.y = y;
    const diff = getDiffScale();
    this.damageMult = diff.damageMult;
    this.baseDamageReductionPct = 22;
    this.radius = 29;
    this.maxHp = Math.round(MOB_CONFIG.shooterMaxHp * 8.2 * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(66 * (diff.postureMult || 1));
    this.posture = this.maxPosture;
    this.isBroken = false;
    this.breakTimer = 0;
    this.alive = true;
    this.progressValue = 0;

    this.angle = 0;
    this.state = 'idle'; // 'idle' | 'charge' | 'warp_out' | 'warp_in' | 'stunned'
    this.timer = 0.55;
    this.chargeDuration = 1.15;
    this.pulseRadius = 225;
    this.pendingPulse = null;
    this.warpTargetX = x;
    this.warpTargetY = y;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;
    this.rotPhase = 0;
    this.gatherTimer = 0;
  }

  getActiveMeleeAttack() {
    return null;
  }

  consumePendingPulse() {
    const p = this.pendingPulse;
    this.pendingPulse = null;
    return p;
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.isBroken || rawPosture <= 0) return { broke: false };
    this.posture = Math.max(0, this.posture - rawPosture * getPostureDamageMultiplier(false, this));
    if (this.posture <= 0) {
      this.isBroken = true;
      this.state = 'stunned';
      this.breakTimer = getEffectiveBreakDuration(2.6);
      this.timer = this.breakTimer;
      effects.playEnemyBreak(this.x, this.y, false);
      notifyEnemyBroken(this);
      if (tryBreakExecute(this, effects)) {
        this.alive = false;
        return { broke: true, executed: true };
      }
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, effects, isMelee = false) {
    const isBreakCrit = this.isBroken;
    const mult = isBreakCrit ? getEffectiveBreakMultiplier(2.2, isMelee) : 1;
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    const postureReach =
      !this.isBroken && this.maxPosture > 0 && this.posture > 0 && this.posture / this.maxPosture <= 0.25
        ? 1 - this.posture / (this.maxPosture * 0.25)
        : 0;
    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit, postureReach);
    const executed = isBreakCrit ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      return { defeated: true, isStunCrit: isBreakCrit, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: isBreakCrit, executed: false, finalDamage };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = applyEnemyDamageReduction(this, Math.max(0, rawDamage), false);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.isBroken ? tryBreakExecute(this, effects) : false;
    if (this.hp <= 0) {
      this.alive = false;
      return { defeated: true, isStunCrit: false, executed, finalDamage };
    }
    return { defeated: false, isStunCrit: false, executed: false, finalDamage };
  }

  _pickWarpPoint(player, arenaWidth, arenaHeight) {
    const pad = 110;
    let bestX = arenaWidth * 0.5;
    let bestY = arenaHeight * 0.5;
    for (let tries = 0; tries < 14; tries++) {
      const tx = pad + Math.random() * (arenaWidth - pad * 2);
      const ty = pad + Math.random() * (arenaHeight - pad * 2);
      const dSelf = Math.hypot(tx - this.x, ty - this.y);
      const dPlayer = Math.hypot(tx - player.x, ty - player.y);
      if (dSelf >= 250 && dPlayer >= 165 && dPlayer <= 460) {
        return { x: tx, y: ty };
      }
      if (dSelf >= 210 && dPlayer >= 140) {
        bestX = tx;
        bestY = ty;
      }
    }
    return { x: bestX, y: bestY };
  }

  update(dt, player, arenaWidth, arenaHeight, _bullets, effects) {
    if (!this.alive) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.rotPhase += dt * (this.state === 'charge' ? 5.2 : 1.8);
    this.angle = Math.atan2(player.y - this.y, player.x - this.x);

    if (this.isBroken) {
      this.breakTimer -= dt;
      this.timer = this.breakTimer;
      if (this.breakTimer <= 0) {
        this.isBroken = false;
        this.posture = this.maxPosture;
        this.state = 'idle';
        this.timer = 0.45;
      }
      return;
    }

    if (this.state === 'idle') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'charge';
        this.timer = this.chargeDuration;
        this.gatherTimer = 0;
        effects.spawnLockOnWarning(this.x, this.y, this.radius + 16, 0.42, '#ff4757', true, 2);
      }
    } else if (this.state === 'charge') {
      this.timer -= dt;
      this.gatherTimer -= dt;
      if (this.gatherTimer <= 0) {
        this.gatherTimer = 0.14;
        effects.spawnGatherParticles(this.x, this.y, 7, {
          color: '#ff4757',
          secondaryColor: '#ffffff',
          radiusMin: 48,
          radiusMax: this.pulseRadius * 0.85,
          lifeMin: 0.18,
          lifeMax: 0.3,
          size: 3.0,
        });
      }
      if (this.timer <= 0) {
        // 大規模電磁パルス発射！
        const pulseDmg = Math.round(24 * this.damageMult);
        this.pendingPulse = {
          x: this.x,
          y: this.y,
          radius: this.pulseRadius,
          damage: pulseDmg,
        };
        effects.spawnRing(this.x, this.y, 16, this.pulseRadius, '#ff4757', 8, 0.32);
        effects.spawnRing(this.x, this.y, 12, this.pulseRadius * 0.84, '#ffe066', 4, 0.24);
        effects.spawnSparks(this.x, this.y, 26, {
          color: '#ff4757',
          secondaryColor: '#ffffff',
          speedMin: 180,
          speedMax: 520,
          spread: Math.PI * 2,
          lifeMin: 0.14,
          lifeMax: 0.3,
          length: 16,
          width: 2.8,
        });
        if (effects.audio && typeof effects.audio.playAnomalyPulse === 'function') {
          effects.audio.playAnomalyPulse();
        }
        // 直後に別座標へワープ準備
        const dest = this._pickWarpPoint(player, arenaWidth, arenaHeight);
        this.warpTargetX = dest.x;
        this.warpTargetY = dest.y;
        this.state = 'warp_out';
        this.timer = 0.26;
      }
    } else if (this.state === 'warp_out') {
      this.timer -= dt;
      if (this.timer <= 0) {
        // 元の座標に残像スパークを残して別座標へ瞬間ワープ！
        effects.spawnRing(this.x, this.y, this.radius, 8, '#ff4757', 3, 0.2);
        this.x = this.warpTargetX;
        this.y = this.warpTargetY;
        effects.spawnRing(this.x, this.y, 8, this.radius + 36, '#ff4757', 4, 0.24);
        effects.spawnSparks(this.x, this.y, 14, {
          color: '#ff4757',
          secondaryColor: '#ffe066',
          speedMin: 120,
          speedMax: 320,
          spread: Math.PI * 2,
          lifeMin: 0.1,
          lifeMax: 0.22,
          length: 12,
          width: 2.2,
        });
        if (effects.audio && typeof effects.audio.playAnomalyWarp === 'function') {
          effects.audio.playAnomalyWarp();
        }
        this.state = 'warp_in';
        this.timer = 0.32;
      }
    } else if (this.state === 'warp_in') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'idle';
        this.timer = 0.65;
      }
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);

    // 大規模パルス溜め予兆リング（12角形・範囲225px）
    if (this.state === 'charge') {
      const p = 1 - Math.max(0, this.timer) / this.chargeDuration;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 59, 92, ${0.06 + p * 0.14})`;
      NS.traceDodecagon(ctx, 0, 0, this.pulseRadius);
      ctx.fill();

      // 外縁固定リング
      ctx.strokeStyle = `rgba(255, 71, 87, ${0.42 + p * 0.48})`;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([12, 8]);
      NS.traceDodecagon(ctx, 0, 0, this.pulseRadius);
      ctx.stroke();
      ctx.setLineDash([]);

      // 広がっていくチャージ進捗リング（外縁に到達で発動）
      ctx.strokeStyle = `rgba(255, 224, 102, ${0.55 + p * 0.42})`;
      ctx.lineWidth = 3.2;
      NS.traceDodecagon(ctx, 0, 0, Math.max(12, this.pulseRadius * p));
      ctx.stroke();
      ctx.restore();
    }

    // ブレイクオーラ
    if (this.isBroken) {
      const ratio = Math.max(0, this.breakTimer / 2.6);
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    // ワープ直前は収束フェード
    const warpAlpha =
      this.state === 'warp_out'
        ? Math.max(0.2, this.timer / 0.26)
        : this.state === 'warp_in'
          ? 1 - (this.timer / 0.32) * 0.65
          : 1;
    ctx.globalAlpha = warpAlpha;

    // 回転するエラー幾何学外枠
    ctx.save();
    ctx.rotate(this.rotPhase);
    ctx.strokeStyle = this.isBroken ? '#ffe066' : '#ff4757';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-this.radius * 0.78, -this.radius * 0.78, this.radius * 1.56, this.radius * 1.56);
    ctx.restore();

    ctx.save();
    ctx.rotate(-this.rotPhase * 1.3);
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#320d18';
    ctx.strokeStyle = this.isBroken ? '#ffe066' : '#ff9f43';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rx = Math.cos(a) * this.radius * 0.82;
      const ry = Math.sin(a) * this.radius * 0.82;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 中心コア（鋭角ダイヤ）
    const er = this.state === 'charge' ? 10 : 7.5;
    ctx.fillStyle = this.state === 'charge' ? '#ffe066' : '#ff4757';
    ctx.beginPath();
    ctx.moveTo(er, 0);
    ctx.lineTo(0, -er);
    ctx.lineTo(-er, 0);
    ctx.lineTo(0, er);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    // 頭上ミニHPバー＆コード名
    const bw = 56;
    const hpR = Math.max(0, Math.min(1, this.hp / Math.max(1, this.maxHp)));
    ctx.fillStyle = 'rgba(8, 12, 22, 0.82)';
    ctx.fillRect(-bw * 0.5, -this.radius - 16, bw, 5);
    ctx.fillStyle = '#ff4757';
    ctx.fillRect(-bw * 0.5, -this.radius - 16, bw * hpR, 5);
    ctx.font = '800 9.5px Consolas, "Segoe UI", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fecdd3';
    ctx.fillText('ERR-500', 0, -this.radius - 21);

    ctx.restore();
  }
}

NS.ENEMY_CONFIG = ENEMY_CONFIG;
NS.MISSILE_MAN_CONFIG = MISSILE_MAN_CONFIG;
NS.MOB_CONFIG = MOB_CONFIG;
NS.enemyHelpers = {
  getSkillStats,
  getDiffScale,
  getMasterCharges,
  notifyEnemyBroken,
  getEffectiveBreakMultiplier,
  getEffectiveBreakDuration,
  getPostureDamageMultiplier,
  tryBreakExecute,
  hasAnyAilment,
  applyAilmentBonusToDamage,
  applySmoothDotDamage,
  ENEMY_BASE_DR_BOSS,
  ENEMY_BASE_DR_MOB,
  CORROSION_DURATION,
  getEffectiveEnemyDrPct,
  applyEnemyDamageReduction,
};
NS.Enemy = Enemy;
NS.MissileMan = MissileMan;
NS.MobShooter = MobShooter;
NS.MobSaber = MobSaber;
NS.MobMissile = MobMissile;
NS.DestructibleTarget = DestructibleTarget;
NS.TrainingDummy = TrainingDummy;
NS.BugElite = BugElite;
NS.ErrorElite = ErrorElite;
})(window.DanmakuProto = window.DanmakuProto || {});
