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
  // SM-98: 自機に発生している状態異常1つにつき体幹ダメージ40%上昇
  if (rt && rt.enemyAilmentTimer > 0 && s && s.selfAilmentPostureMorePct > 0) {
    more *= 1 + s.selfAilmentPostureMorePct / 100;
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
const CORROSION_DR_DIVISOR = 2; // 腐食：敵ダメージ軽減率を1/2に除算
const CORROSION_DURATION = 4.0; // 腐食の持続時間（秒）

function getEffectiveEnemyDrPct(entity, isBossFallback = false) {
  const diff = getDiffScale();
  const baseDr =
    typeof entity?.baseDamageReductionPct === 'number'
      ? entity.baseDamageReductionPct
      : isBossFallback
      ? ENEMY_BASE_DR_BOSS
      : ENEMY_BASE_DR_MOB;
  const keyBonusDr = diff && diff.enemyDrAddPct ? diff.enemyDrAddPct : 0;
  let dr = Math.min(90, baseDr + keyBonusDr);

  // 1. 腐食（除算）：貫通より先に適用して有利に軽減率を削る（正の値のみ除算）
  const corrTimer = entity && entity.ailments ? entity.ailments.corrosionTimer || 0 : 0;
  if (corrTimer > 0 && dr > 0) {
    dr = dr / CORROSION_DR_DIVISOR;
  }

  // 2. 貫通（減算）：腐食の後に減算（0を下回る＝マイナス軽減による被ダメージ上昇も可能）
  const s = getSkillStats();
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

function applyEnemyDamageReduction(entity, dmg, isBossFallback = false) {
  if (!(dmg > 0)) return 0;
  const effDr = getEffectiveEnemyDrPct(entity, isBossFallback);
  return Math.max(0, dmg * (1 - effDr / 100));
}

function applyAilmentBonusToDamage(entity, dmg) {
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
  return applyEnemyDamageReduction(entity, out, false);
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
  const finalDamage = applyAilmentBonusToDamage(entity, rawDamage * mult);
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
        effects.playEnemyBreak(entity.x, entity.y);
        effects.spawnFloatingText(entity.x, entity.y - entity.radius - 20, 'TARGET DESTROYED!', '#ffe066', 1.3, 0.9);
      } else {
        effects.playMobDefeat(entity.x, entity.y, '#ff9f43');
      }
    }
  } else if (defeated && isBoss && entity.unitColor) {
    entity.alive = false;
    if (effects) {
      effects.playEnemyBreak(entity.x, entity.y);
      effects.spawnFloatingText(entity.x, entity.y - 40, `${entity.bossName} DOWN!`, entity.unitColor, 1.3, 0.9);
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
      'EXECUTE!!',
      '#ff4757',
      1.55,
      0.95
    );
    effects.spawnRing(entity.x, entity.y, entity.radius * 0.5, entity.radius * 2.5, '#ff4757', 5, 0.34);
    effects.playEnemyBreak(entity.x, entity.y);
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
    this.maxHp = Math.round(ENEMY_CONFIG.maxHp * diff.hpMult);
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
    if (ratioPosture > 0 && effects) {
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `体幹 -${Math.round(ratioPosture * postureMult)}`, '#ffe066', 0.95, 0.55);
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

    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit);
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
    effects.playEnemyBreak(this.x, this.y);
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
    }

    this._clampToArena(arenaWidth, arenaHeight);
  }

  _chooseNextAction(dist, angleToPlayer, player, arenaWidth, arenaHeight) {
    let candidates;
    if (dist <= ENEMY_CONFIG.closeRange) {
      candidates = ['melee_sweep', 'melee_combo'];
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
      this.burstShotsLeft = ENEMY_CONFIG.burstCount;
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
    this.stateTimer =
      ENEMY_CONFIG.actionCooldownMin +
      Math.random() * (ENEMY_CONFIG.actionCooldownMax - ENEMY_CONFIG.actionCooldownMin);
  }

  _fireBullet(angle, speed, bullets, effects) {
    const muzzleDist = this.radius + 12;
    const bx = this.x + Math.cos(angle) * muzzleDist;
    const by = this.y + Math.sin(angle) * muzzleDist;
    const dmg = Math.round(BULLET_CONFIG.enemyDamage * (this.damageMult || 1));
    bullets.push(new Bullet(bx, by, angle, { owner: 'enemy', speed, damage: dmg, sourceEnemy: this }));
    effects.playEnemyFire(bx, by, angle);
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
        this._fireBullet(this.attackAngle, ENEMY_CONFIG.singleShotSpeed, bullets, effects);
        this.phase = 'recover';
        this.phaseDuration = ENEMY_CONFIG.singleShotRecover;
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
        this._fireBullet(this.attackAngle, ENEMY_CONFIG.burstSpeed, bullets, effects);
        this.burstShotsLeft -= 1;
        this.phase = 'between';
        this.phaseDuration = ENEMY_CONFIG.burstInterval;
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
          this._fireBullet(this.attackAngle, ENEMY_CONFIG.burstSpeed, bullets, effects);
          this.burstShotsLeft -= 1;
          if (this.burstShotsLeft > 0) {
            this.phaseTimer = ENEMY_CONFIG.burstInterval;
          } else {
            this.phase = 'recover';
            this.phaseDuration = ENEMY_CONFIG.burstRecover;
            this.phaseTimer = this.phaseDuration;
          }
        } else {
          this.phase = 'recover';
          this.phaseDuration = ENEMY_CONFIG.burstRecover;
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

  // ---- 床面ガイドは使用せず、本体モーションと粒子で予兆を表現 ----
  drawTelegraph(ctx) {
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
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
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
      ctx.strokeStyle = bladeColor;
      ctx.lineWidth = bladeWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.4, 0);
      ctx.lineTo(this.radius + bladeLen, 0);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.5, 0);
      ctx.lineTo(this.radius + bladeLen - 2, 0);
      ctx.stroke();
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
      effects.spawnFloatingText(this.x, this.y - 24, 'BREAK!', '#ffe066', 1.05, 0.6);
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

    // コア
    ctx.fillStyle = charging ? '#ff6b81' : '#ff4d79';
    ctx.beginPath();
    ctx.arc(2, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // 赤いチャージコア
    if (charging) {
      const p = 1 - Math.max(0, this.timer) / MOB_CONFIG.shooterTelegraph;
      const orbR = 3 + p * 6;
      const mx = this.radius + 7;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 42, 75, ${0.45 + p * 0.45})`;
      ctx.beginPath();
      ctx.arc(mx, 0, orbR * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(mx, 0, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.arc(mx, 0, orbR * 0.45, 0, Math.PI * 2);
      ctx.fill();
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
    effects.spawnFloatingText(this.x, this.y - 26, 'BREAK!', '#ffe066', 1.1, 0.65);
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
      effects.spawnFloatingText(this.x, this.y - 26, 'BREAK!', '#ffe066', 1.1, 0.65);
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

    // 画面外から入った後はアリーナ内に収める（画面外スポーン直後は自由侵入）
    const pad = this.radius + 14;
    if (this.x > pad && this.x < arenaWidth - pad && this.y > pad && this.y < arenaHeight - pad) {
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
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '900 11px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066';
      ctx.fillText('BREAK!', 0, -this.radius - 18);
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

    // 敵Bのセイバー棒
    if (!isStunned) {
      ctx.save();
      ctx.rotate(rodAngle);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = isGlint ? '#fff3b0' : '#ff7b3b';
      ctx.lineWidth = isActive ? 8 : 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.4, 0);
      ctx.lineTo(this.radius + rodLen, 0);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.5, 0);
      ctx.lineTo(this.radius + rodLen - 2, 0);
      ctx.stroke();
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
    this.maxHp = Math.round(MISSILE_MAN_CONFIG.maxHp * diff.hpMult);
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
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `体幹 -${Math.round(ratioPosture * postureMult)}`, '#ffe066', 0.95, 0.55);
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

    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit);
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
    effects.playEnemyBreak(this.x, this.y);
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
      this.burstShotsLeft = MISSILE_MAN_CONFIG.shotBurstCount;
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
    this.stateTimer =
      MISSILE_MAN_CONFIG.actionCooldownMin +
      Math.random() * (MISSILE_MAN_CONFIG.actionCooldownMax - MISSILE_MAN_CONFIG.actionCooldownMin);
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
    const mx = this.x + Math.cos(angle) * (this.radius + 12);
    const my = this.y + Math.sin(angle) * (this.radius + 12);
    bullets.push(
      new Bullet(mx, my, angle, {
        owner: 'enemy',
        speed: MISSILE_MAN_CONFIG.shotSpeed,
        damage: Math.round(BULLET_CONFIG.enemyDamage * (this.damageMult || 1)),
        sourceEnemy: this,
      })
    );
    effects.playEnemyFire(mx, my, angle);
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
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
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
      ctx.strokeStyle = bladeColor;
      ctx.lineWidth = bladeWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.4, 0);
      ctx.lineTo(this.radius + bladeLen, 0);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.5, 0);
      ctx.lineTo(this.radius + bladeLen - 2, 0);
      ctx.stroke();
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
      effects.spawnFloatingText(this.x, this.y - 26, 'BREAK!', '#ffe066', 1.1, 0.65);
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

    if (this.state === 'stunned') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'move';
        this.isBroken = false;
        this.timer = 0.8;
      }
      return;
    }

    this.angle = angleToPlayer;
    this.timer -= dt;

    if (this.state === 'move') {
      // 中距離(260〜380px)を保つように移動
      const desiredSpd = dist < 240 ? -90 : dist > 380 ? 120 : 25;
      const strafe = Math.sin(this.swayPhase) * 85;
      const fx = Math.cos(angleToPlayer);
      const fy = Math.sin(angleToPlayer);
      this.x += (fx * desiredSpd - fy * strafe) * dt;
      this.y += (fy * desiredSpd + fx * strafe) * dt;

      if (this.timer <= 0 && this.x > 40 && this.x < arenaWidth - 40 && this.y > 40 && this.y < arenaHeight - 40) {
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

    const pad = this.radius + 16;
    if (this.x > pad && this.x < arenaWidth - pad && this.y > pad && this.y < arenaHeight - pad) {
      this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
      this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
    }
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
      ctx.fillText('BREAK!', 0, -this.radius - 18);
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
      effects.playEnemyBreak(this.x, this.y);
      effects.spawnFloatingText(this.x, this.y - this.radius - 20, 'TARGET DESTROYED!', '#ffe066', 1.3, 0.9);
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
      effects.playEnemyBreak(this.x, this.y);
      effects.spawnFloatingText(this.x, this.y - this.radius - 20, 'TARGET DESTROYED!', '#ffe066', 1.3, 0.9);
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
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `体幹 -${Math.round(ratioPosture * mult)}`, '#ffe066', 0.95, 0.55);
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
      if (effects) effects.playEnemyBreak(this.x, this.y);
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
    const finalDamage = applyAilmentBonusToDamage(this, rawDamage * mult);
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
      this.isBroken ? 'DUMMY [POSTURE BREAK!!]' : `TRAINING DUMMY (${this.attackEnabled ? '攻撃ON' : '攻撃OFF'})`,
      0,
      -this.radius - 16
    );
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
  CORROSION_DR_DIVISOR,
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
})(window.DanmakuProto = window.DanmakuProto || {});
