(function (NS) {
'use strict';

// ============================================================
// プレイヤー設定定数（調整用パラメータ）
// ============================================================
const PLAYER_CONFIG = {
  radius: 18,
  maxHp: 100,
  maxEnergy: 100,

  // 移動
  moveSpeed: 295,
  guardMoveMultiplier: 0.55, // 通常防御中の移動速度倍率

  // エネルギー管理
  energyRegenRate: 28, // 非消費時の回復量 / 秒
  energyRegenDelay: 0.45, // 消費後に回復開始するまでの待機秒数
  saberCost: 14,
  dodgeCost: 22,
  guardDrainPerSec: 6.5, // 通常防御ホールド中の継続消費 / 秒（半減済）
  guardBulletCost: 10, // 通常防御で弾を受けた時の消費（半減済）
  guardMeleeCost: 17, // 通常防御で近接を受けた時の消費（半減済）
  guardBaseRatePct: 50, // 通常防御の基礎防御率（50%ダメージ低下・上限75%）
  guardMaxRatePct: 75,
  parryMeleeEnergyGain: 18, // 近接弾き成功時のエネルギー少量回復
  parryBulletEnergyGain: 8, // 弾丸弾き成功時のエネルギー少量回復

  // シールド／弾き（ジャストガード・無限パリィ防止下限/上限付き）
  parryWindow: 0.22, // 右クリック押下直後の弾き受付時間（秒）
  parryMaxWindow: 0.34, // パリィ受付時間の絶対上限（秒）
  parryCooldown: 0.28, // 空振り・解除後の再受付クールダウン
  parryMinCooldown: 0.18, // 空振り時のクールダウン下限（無限パリィ防止）
  parrySuccessGap: 0.10, // パリィ成功時でも受付終了後に必ず発生する再受付隙間（秒）
  shieldArcAngle: (120 * Math.PI) / 180, // 前方約120度
  shieldDrawRadius: 31,
  guardBreakStagger: 0.65, // エネルギー枯渇時の防御解除硬直（秒）

  // 回避（無敵付きダッシュ）
  dodgeSpeed: 690,
  dodgeDuration: 0.17,
  dodgeInvulnDuration: 0.12, // 短めの回避無敵時間（無敵中は強くグレーアウト）
  dodgeMaxInvulnDuration: 0.20, // 回避無敵時間の絶対上限（無限無敵ループ防止）
  dodgeMinCooldown: 0.24, // 回避CDの最小下限（回避動作0.17s＋最低隙間を確保）
  dodgeMinVulnerableGap: 0.08, // 連続回避間に必ず確保される無敵切れ隙間（秒）
  dodgeCooldown: 0.34,
  dodgeAfterimageInterval: 0.04,

  // セイバー（近接扇状斬撃）
  saberRange: 100,
  saberArcAngle: (118 * Math.PI) / 180,
  saberDamage: 36,
  saberStartup: 0.045,
  saberActive: 0.11,
  saberRecovery: 0.14,
  saberCooldown: 0.23,

  // 被弾無敵
  hurtInvulnDuration: 0.20,

  // 回復アイテム（Rキー：40%回復・1ステージ3回まで）
  maxHeals: 3,
  healRatio: 0.4,
  healCooldown: 0.35,
};

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function evalB(base, bucket, minVal = 0) {
  if (!bucket || typeof NS.evalBucket !== 'function') return Math.max(minVal, base);
  return NS.evalBucket(base, bucket, minVal);
}

class Player {
  constructor(x, y) {
    this.reset(x, y);
  }

  reset(
    x,
    y,
    skillStats = null,
    levelHpBonus = 0,
    equippedWeapon = null,
    equippedMainWeapon = null,
    mainModStats = null,
    subModStats = null,
    equippedWeapon2 = null,
    subModStats2 = null
  ) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.knockbackVx = 0;
    this.knockbackVy = 0;
    this.angle = 0;
    this.radius = PLAYER_CONFIG.radius;

    this.levelHpBonus = levelHpBonus || 0;
    this.masterCharges = 0;
    this.championCharges = 0;
    this.championChargeTimer = 0;
    this.ironCharges = 0;
    this.ironDamageAccum = 0;
    this.mentalScarStacks = 0;
    this.recoupTicks = [];
    this.thermalImmuneTextCd = 0;
    this.incineratorStacks = 0;
    this.incineratorTimer = 0;
    this.triggerHappyTimers = [];
    this.galeTimer = 0;
    this.ailmentDamageBuffTimer = 0;
    this.avengerTimer = 0; // SM-76: 被弾後4秒間「復讐者」（クリ率+30%上昇）
    this.timeSinceLastCrit = 99; // SM-82/SM-91/SM-92: 最終クリティカルからの経過秒数
    this.overloadTimer = 0; // SM-173: クリ発生時4秒間「過負荷」（全ダメ＆体幹+20%上昇）
    this.physCritPenTimer = 0; // SM-206: 物理クリ時4秒間ダメージ軽減貫通+15%
    this.emCritBuffTimer = 0; // SM-207: 電磁クリ時4秒間毎秒最大EN4%回復＆体幹+20%上昇
    this.expCritBuffTimer = 0; // SM-208: 爆破クリ時4秒間リロード＆全範囲+20%上昇
    this.playerAilmentBuildup = 0;
    this.lastDischargeSwingId = -1;
    this.recentHitRegenTimer = 0;
    this.enemyAilmentTimer = 0;
    // UBERボス特殊デバフ ＆ プレイヤー側状態異常（外傷/帯磁/余波）
    this.uberCorrosionTimer = 0;
    this.uberCorrosionDrSubPct = 0;
    this.uberCorrosionGuardSubPct = 0;
    this.uberScorchTimer = 0;
    this.uberSlowTimer = 0;
    this.uberSlowPct = 0;
    this.uberEnLeakTimer = 0;
    this.playerTraumaTimer = 0;
    this.playerTraumaBuildup = 0;
    this.playerMagnetTimer = 0;
    this.playerMagnetBuildup = 0;
    this.playerAftershockBuildup = 0;
    this.uberDebuffResistCd = 0;
    this.evadeProcCooldown = 0;
    this.ammoFractionAcc = 0;
    this.ammo2FractionAcc = 0;
    this.meleeHitStreak = 0;
    this.lastStreakSwingId = -1;
    this.breakRegenTimer = 0;
    this.breakRegenRate = 0;
    this.pendingActions = [];

    this.mainModStats = mainModStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
    this.subModStats = subModStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
    this.subModStats2 = subModStats2 || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});

    this._applySkillStats(skillStats, this.levelHpBonus);

    this.hp = this.maxHp;
    this.energy = this.bloodMagic ? 0 : this.maxEnergy;
    this.energyRegenDelayTimer = 0;
    this.lowEnergyFlashTimer = 0;

    // 回避
    this.dodgeTimer = 0;
    this.dodgeCooldownTimer = 0;
    this.dodgeDirX = 1;
    this.dodgeDirY = 0;
    this.prevMoveX = 0;
    this.prevMoveY = 0;
    this.attitudeJetCooldown = 0;
    this.uTurnBarrierCooldown = 0;
    this.invulnTimer = 0;
    this.afterimageTimer = 0;
    this.dodgeBoostTrailTimer = 0;

    // 被弾
    this.hurtInvulnTimer = 0;
    this.hitFlashTimer = 0;

    // メイン武装（近接武器スロット：セイバー / 熱武器ビーム）
    this.setEquippedMainWeapon(equippedMainWeapon);
    this.saberState = 'idle'; // 'idle' | 'startup' | 'active' | 'recovery'
    this.saberTimer = 0;
    this.saberCooldownTimer = 0;
    this.saberAngle = 0;
    this.saberSwingDir = 1;
    this.saberSwingId = 0;
    this.currentSwingHitAny = false;

    // 熱武器ビーム照射状態
    this.beamActive = false;
    this.beamAngle = 0;
    this.beamPulse = 0;

    // シールド／弾き
    this.shieldHeld = false;
    this.parryTimer = 0;
    this.parryCooldownTimer = 0;
    this.isGuarding = false;
    this.guardBreakTimer = 0;
    this.parryFlashTimer = 0;

    // 新スターゲイザー専用状態（チャージノヴァ / 近接パリィ / ブレイク突撃溜め）
    this.chargeNovaChanneling = false;
    this.chargeNovaTime = 0;
    this.meleeParryTimer = 0;
    this.meleeParryCooldownTimer = 0;
    this.breakAssaultWindup = 0;

    // 回復アイテム（CL-21-02: リペア使用回数+1反映 / CL-63: 継続回復・自動使用・自動補充）
    this.maxHeals = PLAYER_CONFIG.maxHeals + (this.skillStats?.repairMaxUsesAdd || 0);
    this.healsRemaining = this.maxHeals;
    this.healCooldownTimer = 0;
    this.healFlashTimer = 0;
    this.repairEffectTimer = 0;
    this.repairEffectDuration = 0;
    this.repairHoTBasePerSec = 0;
    this.currentRepairHealPerSec = 0;
    this.repairAutoCooldownTimer = 0;
    this.repairRegenTimer = 0;

    // サブ装備（機銃1 & SM-67機銃2 & ユニーク二刀流セイバー）
    this.setEquippedWeapon(equippedWeapon);
    this.setEquippedWeapon2(equippedWeapon2);
    this.dualSaberSpec = null;
    this.dualSaberModStats = NS.createEmptyModStats ? NS.createEmptyModStats() : {};
  }

  setDualSaberWeapon(spec = null, modStats = null) {
    this.dualSaberSpec = spec && spec.canEquipInGunSlot ? spec : null;
    this.dualSaberModStats = modStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
  }

  hasDualSaber() {
    return Boolean(!this.dualGunOnly && !this.isHeatWeaponEquipped() && this.dualSaberSpec);
  }

  getEffectiveDualSaberDamage() {
    if (!this.dualSaberSpec) return 0;
    const m = this.dualSaberModStats || {};
    const baseDmg = this.dualSaberSpec.damage || PLAYER_CONFIG.saberDamage;
    let dmg =
      typeof NS.calculateDamage === 'function'
        ? NS.calculateDamage(this.skillStats, baseDmg, {
            weaponCategory: 'melee',
            damageTypes: ['physical'],
            masterCharges: this.masterCharges,
          })
        : baseDmg;
    dmg *= m.damageMore || 1;
    return dmg;
  }

  setWeaponModStats(mainModStats, subModStats, subModStats2 = null) {
    this.mainModStats = mainModStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
    this.subModStats = subModStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
    if (subModStats2 !== null) {
      this.subModStats2 = subModStats2 || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
    }
    this._refreshDynamicMeleeStats();
    const s = this.skillStats;
    const modCostMult = Math.max(0.1, this.mainModStats.energyCostMore || 1);
    this.saberCost = evalB(PLAYER_CONFIG.saberCost, s?.meleeEnergyCost, 1) * modCostMult;
    if (this.equippedWeapon) {
      this.subMaxAmmo = this.getEffectiveMaxMagazine(this.equippedWeapon, this.subModStats);
      this.subAmmo = Math.min(this.subAmmo, this.subMaxAmmo);
    }
    if (this.equippedWeapon2) {
      this.sub2MaxAmmo = this.getEffectiveMaxMagazine(this.equippedWeapon2, this.subModStats2);
      this.sub2Ammo = Math.min(this.sub2Ammo, this.sub2MaxAmmo);
    }
  }

  setEquippedMainWeapon(config) {
    const next = config || (NS.SABER_SPEC ? NS.SABER_SPEC : { id: 'saber', isHeatWeapon: false });
    const prev = this.equippedMainWeapon;
    const changed =
      !prev ||
      prev.id !== next.id ||
      (prev.equipUid || null) !== (next.equipUid || null) ||
      Boolean(prev.isHeatWeapon) !== Boolean(next.isHeatWeapon);
    this.equippedMainWeapon = next;
    if (changed) {
      this.beamActive = false;
      this.incineratorStacks = 0;
      this.incineratorTimer = 0;
    }
  }

  isHeatWeaponEquipped() {
    return !this.dualGunOnly && Boolean(this.equippedMainWeapon && this.equippedMainWeapon.isHeatWeapon);
  }

  getEffectiveBeamDps() {
    const spec = this.equippedMainWeapon;
    if (this.dualGunOnly || !spec || !spec.isHeatWeapon) return 0;
    const m = this.mainModStats || {};
    let dps =
      typeof NS.calculateDamage === 'function'
        ? NS.calculateDamage(this.skillStats, spec.damage || 48, {
            weaponCategory: 'thermal_weapon',
            subCategory: 'beam',
            damageTypes: ['thermal'],
            masterCharges: this.masterCharges,
            incineratorStacks: this.incineratorStacks,
            isMelee: false,
          })
        : spec.damage || 48;
    dps *= m.damageMore || 1;
    dps *= m.thermalDamageMore || 1;
    dps *= m.heatSpeedMore || 1;
    if (spec.localHeatSpeedMorePct > 0) {
      dps *= 1 + spec.localHeatSpeedMorePct / 100;
    }
    const modSpd = (m.attackSpeedMore || 1) * (spec.localSpeedMult || 1) * (this.galeTimer > 0 ? 1.5 : 1);
    dps *= modSpd;
    return dps;
  }

  getActiveBeamAreas() {
    if (this.dualGunOnly || !this.beamActive || !this.isHeatWeaponEquipped() || this.hp <= 0) return [];
    const spec = this.equippedMainWeapon;
    const m = this.mainModStats || {};
    const heatAreaMult = Math.max(0.3, evalB(1, this.skillStats?.heatArea, 0.3));
    const areaMult = this.getEffectiveAllAreaMult() * heatAreaMult * (m.areaMore || 1);
    const rangeMult = heatAreaMult * (m.rangeMore || 1);
    const length = (spec.range || 460) * this.getEffectiveAllAreaMult() * rangeMult;
    const width = (spec.width || 34) * areaMult * (m.heatWidthMore || 1);
    const startOffset = this.radius + 8;
    const count = 1 + (m.extraProjectiles || 0);
    const spreadStep = 0.16; // 約9度ずらして副ビーム照射
    const dps = this.getEffectiveBeamDps();

    const areas = [];
    for (let i = 0; i < count; i++) {
      const offsetAngle = count > 1 ? (i - (count - 1) / 2) * spreadStep : 0;
      const a = this.beamAngle + offsetAngle;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      areas.push({
        x1: this.x + cos * startOffset,
        y1: this.y + sin * startOffset,
        x2: this.x + cos * (startOffset + length),
        y2: this.y + sin * (startOffset + length),
        angle: a,
        length,
        width,
        halfWidth: width * 0.5,
        dps,
        decayRate: spec.decayRate || 6.0,
        tickInterval: spec.tickInterval || 0.1,
      });
    }
    return areas;
  }

  getActiveBeamArea() {
    const list = this.getActiveBeamAreas();
    return list.length > 0 ? list[0] : null;
  }

  setEquippedWeapon(config) {
    this.equippedWeapon = config || null;
    this.ammoFractionAcc = 0;
    this.subMaxAmmo = config ? this.getEffectiveMaxMagazine(config, this.subModStats) : 0;
    this.subAmmo = this.subMaxAmmo;
    this.subReloadTimer = 0;
    this.subReloadDuration = config ? this.getEffectiveReloadTime(config, this.subModStats) : 1;
    this.subFireCooldown = 0;
  }

  setEquippedWeapon2(config) {
    this.equippedWeapon2 = config || null;
    this.ammo2FractionAcc = 0;
    this.sub2MaxAmmo = config ? this.getEffectiveMaxMagazine(config, this.subModStats2) : 0;
    this.sub2Ammo = this.sub2MaxAmmo;
    this.sub2ReloadTimer = 0;
    this.sub2ReloadDuration = config ? this.getEffectiveReloadTime(config, this.subModStats2) : 1;
    this.sub2FireCooldown = 0;
  }

  getEffectiveMaxMagazine(eq = this.equippedWeapon, modStats = this.subModStats) {
    if (!eq || !eq.magazineSize) return 0;
    if (eq.fixedMagazineSize) return Math.max(1, Math.floor(eq.fixedMagazineSize));
    const modMult = (modStats && modStats.magazineMore) || 1;
    const s = this.skillStats;
    const magBucket = s?.magazineSize
      ? {
          flat: s.magazineSize.flat,
          inc: s.magazineSize.inc + (this.championCharges > 0 && s.champChargeMagIncPct > 0 ? this.championCharges * s.champChargeMagIncPct : 0),
          more: s.magazineSize.more,
        }
      : null;
    return Math.max(1, Math.round(evalB(eq.magazineSize, magBucket, 1) * modMult));
  }

  getTriggerHappyStacks() {
    return Array.isArray(this.triggerHappyTimers) ? this.triggerHappyTimers.length : 0;
  }

  onGunFired(count = 1) {
    if (!this.skillStats || !this.skillStats.triggerHappyEnabled) return;
    if (!Array.isArray(this.triggerHappyTimers)) this.triggerHappyTimers = [];
    const perShot = 1 + Math.max(0, Math.floor(this.skillStats.triggerHappyGainAdd || 0));
    const total = count * perShot;
    for (let i = 0; i < total; i++) {
      if (this.triggerHappyTimers.length >= 2500) break;
      this.triggerHappyTimers.push(4.0);
    }
  }

  getEffectiveReloadTime(eq = this.equippedWeapon, modStats = this.subModStats) {
    if (!eq || !eq.reloadTime) return 1;
    const s = this.skillStats;
    const modMult = (modStats && modStats.reloadSpeedMore) || 1;
    const thMore = 1 + this.getTriggerHappyStacks() * 0.01;
    const galeMore = this.galeTimer > 0 ? 1.5 : 1;
    const expCritMore =
      this.expCritBuffTimer > 0 && s?.expCritReloadMorePct > 0 ? 1 + s.expCritReloadMorePct / 100 : 1;
    const reloadBucket = s?.reloadSpeed
      ? {
          flat: s.reloadSpeed.flat,
          inc:
            s.reloadSpeed.inc +
            (this.championCharges > 0 && s.champChargeReloadIncPct > 0
              ? this.championCharges * s.champChargeReloadIncPct
              : 0),
          more: s.reloadSpeed.more,
        }
      : null;
    const reloadSpdMult = Math.max(0.25, evalB(1, reloadBucket, 0.25) * modMult * thMore * galeMore * expCritMore);
    return Math.max(0.015, eq.reloadTime / reloadSpdMult);
  }

  getEffectiveGunSpeedMult(modStats = this.subModStats) {
    const s = this.skillStats;
    const allSpd = Math.max(0.2, evalB(1, s?.allAttackSpeed, 0.2));
    const gunSpd = Math.max(0.25, evalB(1, s?.gunAttackSpeed, 0.25));
    const modSpd = (modStats && modStats.attackSpeedMore) || 1;
    const champMore =
      this.championCharges > 0 && s?.championChargeSpeedMorePct > 0
        ? 1 + (this.championCharges * s.championChargeSpeedMorePct) / 100
        : 1;
    const thMore = 1 + this.getTriggerHappyStacks() * 0.01;
    const galeMore = this.galeTimer > 0 ? 1.5 : 1;
    return Math.max(0.2, allSpd * gunSpd * modSpd * champMore * thMore * galeMore);
  }

  getEffectiveAllAreaMult() {
    const s = this.skillStats;
    const allArea = Math.max(0.3, evalB(1, s?.allAttackArea, 0.3));
    const ironAreaInc =
      this.ironCharges > 0 && s?.ironChargeAreaIncPct > 0
        ? 1 + (this.ironCharges * s.ironChargeAreaIncPct) / 100
        : 1;
    const champMore =
      this.championCharges > 0 && s?.championChargeAreaMorePct > 0
        ? 1 + (this.championCharges * s.championChargeAreaMorePct) / 100
        : 1;
    const expCritMore =
      this.expCritBuffTimer > 0 && s?.expCritAreaMorePct > 0 ? 1 + s.expCritAreaMorePct / 100 : 1;
    return Math.max(0.3, allArea * ironAreaInc * champMore * expCritMore);
  }

  onPlayerCriticalHit(damageTypes = [], effects = null) {
    this.timeSinceLastCrit = 0;
    const s = this.skillStats;
    if (!s) return;
    if (s.overloadOnCritEnabled) {
      const wasOff = this.overloadTimer <= 0;
      this.overloadTimer = s.overloadDuration || 4.0;
      if (wasOff && effects) {
        effects.spawnFloatingText(this.x, this.y - 54, 'OVERLOAD', '#ffe066', 0.92, 0.5);
      }
    }
    if (Array.isArray(damageTypes)) {
      if (damageTypes.includes('physical') && s.physCritPenPct > 0) {
        this.physCritPenTimer = s.physCritPenDuration || 4.0;
      }
      if (damageTypes.includes('em') && (s.emCritEnRegenPct > 0 || s.emCritPostureMorePct > 0)) {
        this.emCritBuffTimer = s.emCritDuration || 4.0;
      }
      if (damageTypes.includes('explosive') && (s.expCritReloadMorePct > 0 || s.expCritAreaMorePct > 0)) {
        this.expCritBuffTimer = s.expCritDuration || 4.0;
      }
    }
  }

  getRuntimeCombatState() {
    const hasTrauma = this.playerTraumaTimer > 0 || Boolean(this.selfAlwaysTraumaMagnet);
    const hasMagnet = this.playerMagnetTimer > 0 || Boolean(this.selfAlwaysTraumaMagnet);
    const selfAilmentCount =
      (hasTrauma ? 1 : 0) + (hasMagnet ? 1 : 0) + (this.enemyAilmentTimer > 0 ? 1 : 0);
    return {
      masterCharges: this.masterCharges || 0,
      championCharges: this.championCharges || 0,
      ironCharges: this.ironCharges || 0,
      avengerTimer: this.avengerTimer || 0,
      timeSinceLastCrit: this.timeSinceLastCrit ?? 99,
      overloadTimer: this.overloadTimer || 0,
      physCritPenTimer: this.physCritPenTimer || 0,
      emCritBuffTimer: this.emCritBuffTimer || 0,
      expCritBuffTimer: this.expCritBuffTimer || 0,
      enemyAilmentTimer: this.enemyAilmentTimer || 0,
      selfAilmentCount,
      energyRatioPct: this.maxEnergy > 0 ? (this.energy / this.maxEnergy) * 100 : 0,
    };
  }

  getEffectiveLifeRecoveryMult() {
    const s = this.skillStats;
    const baseRec = Math.max(0.1, evalB(1, s?.lifeRecovery, 0.1));
    const ironRecPct = s?.ironChargeRecoveryMorePct || 5;
    const ironMore = this.ironCharges > 0 ? 1 + (this.ironCharges * ironRecPct) / 100 : 1;
    // CL-62-05: 減少ライフ1%につき、ライフ回復量3%上昇（乗算）
    const missingPct =
      s && s.missingHpRecoveryMorePerPct > 0 && this.maxHp > 0
        ? Math.max(0, Math.min(100, ((this.maxHp - this.hp) / this.maxHp) * 100))
        : 0;
    const missingMore = missingPct > 0 ? 1 + (missingPct * s.missingHpRecoveryMorePerPct) / 100 : 1;
    let mult = baseRec * ironMore * missingMore;
    if (!this.immuneToAilmentEffects) {
      // UBER焼灼（回復阻害）：ライフ回復量 -75%
      if (this.uberScorchTimer > 0) {
        mult *= 0.25;
      }
      // UBER EN漏洩（血の代償時のみ代替効果：ライフ回復 -70%）
      if (this.bloodMagic && this.uberEnLeakTimer > 0) {
        mult *= 0.3;
      }
    }
    return Math.max(0.1, mult);
  }

  getEffectiveMoveSpeed() {
    const s = this.skillStats;
    let spd = evalB(PLAYER_CONFIG.moveSpeed, s?.moveSpeed, 120);
    if (this.championCharges > 0 && s?.championChargeMoveSpeedIncPct > 0) {
      spd *= 1 + (this.championCharges * s.championChargeMoveSpeedIncPct) / 100;
    }
    if (this.galeTimer > 0) {
      spd *= 1.5;
    }
    if (!this.immuneToAilmentEffects) {
      if (this.enemyAilmentTimer > 0) {
        spd *= 0.82;
      }
      if (this.uberSlowTimer > 0 && this.uberSlowPct > 0) {
        spd *= Math.max(0.3, 1 - this.uberSlowPct / 100);
      }
    }
    return spd;
  }

  /**
   * UBERボス由来の特殊デバフを付与（状態異常回避・リペア中免疫が有効）
   */
  applyUberDebuff(kind, opts = {}, effects = null) {
    if (this.hp <= 0 || this.invulnTimer > 0) return false;
    const s = this.skillStats;
    const avoidPct =
      (s?.ailmentAvoidChancePct || 0) +
      (this.ironCharges > 0 && s?.ironChargeAilmentAvoidPct > 0
        ? this.ironCharges * s.ironChargeAilmentAvoidPct
        : 0);
    const repairImmune = this.repairGrantsAilmentImmune && this.repairEffectTimer > 0;
    if (repairImmune || (avoidPct > 0 && Math.random() * 100 < avoidPct)) {
      if (effects && this.uberDebuffResistCd <= 0) {
        this.uberDebuffResistCd = 0.45;
        effects.spawnFloatingText(this.x, this.y - 44, 'RESIST', '#5cf2ff', 0.82, 0.42);
      }
      return false;
    }
    const dur = Math.max(0.5, opts.duration || 5.0);
    if (kind === 'corrosion') {
      const wasOff = this.uberCorrosionTimer <= 0;
      this.uberCorrosionTimer = Math.max(this.uberCorrosionTimer, dur);
      this.uberCorrosionDrSubPct = Math.max(this.uberCorrosionDrSubPct, opts.drSubPct || 40);
      this.uberCorrosionGuardSubPct = Math.max(this.uberCorrosionGuardSubPct, opts.guardSubPct || 0);
      if (wasOff && effects) {
        const gTxt = this.uberCorrosionGuardSubPct > 0
          ? (NS.tr ? NS.tr('/ガード-{0}%', '/Guard -{0}%', [this.uberCorrosionGuardSubPct]) : `/ガード-${this.uberCorrosionGuardSubPct}%`)
          : '';
        const cTxt = NS.tr
          ? NS.tr('腐食 (軽減-{0}%{1})', 'Corrosion (DR -{0}%{1})', [this.uberCorrosionDrSubPct, gTxt])
          : `腐食 (軽減-${this.uberCorrosionDrSubPct}%${gTxt})`;
        effects.spawnFloatingText(this.x, this.y - 46, cTxt, '#f59e0b', 0.94, 0.7);
      }
      return true;
    }
    if (kind === 'scorch') {
      const wasOff = this.uberScorchTimer <= 0;
      this.uberScorchTimer = Math.max(this.uberScorchTimer, dur);
      if (wasOff && effects) {
        effects.spawnFloatingText(this.x, this.y - 46, NS.tr ? NS.tr('焼灼 (回復-75%)', 'Scorch (Recovery -75%)') : '焼灼 (回復-75%)', '#fb7185', 0.94, 0.7);
      }
      return true;
    }
    if (kind === 'slow') {
      const wasOff = this.uberSlowTimer <= 0;
      this.uberSlowTimer = Math.max(this.uberSlowTimer, dur);
      this.uberSlowPct = Math.max(this.uberSlowPct, opts.slowPct || 50);
      if (wasOff && !opts.silent && effects) {
        effects.spawnFloatingText(this.x, this.y - 46, NS.tr ? NS.tr('減速 (-{0}%)', 'Slow (-{0}%)', [this.uberSlowPct]) : `減速 (-${this.uberSlowPct}%)`, '#60a5fa', 0.9, 0.6);
      }
      return true;
    }
    if (kind === 'en_leak') {
      const wasOff = this.uberEnLeakTimer <= 0;
      this.uberEnLeakTimer = Math.max(this.uberEnLeakTimer, dur);
      if (wasOff && effects) {
        effects.spawnFloatingText(
          this.x,
          this.y - 46,
          this.bloodMagic
            ? (NS.tr ? NS.tr('循環漏洩 (回復-70%)', 'Circulation Leak (Recovery -70%)') : '循環漏洩 (回復-70%)')
            : (NS.tr ? NS.tr('EN漏洩 (回復-80%)', 'EN Leak (Recovery -80%)') : 'EN漏洩 (回復-80%)'),
          '#c084fc',
          0.94,
          0.7
        );
      }
      return true;
    }
    return false;
  }

  /**
   * UBERボス由来のプレイヤー側状態異常（外傷 / 帯磁 / 余波）蓄積
   */
  addPlayerAilmentBuildup(kind, amount, effects = null) {
    if (this.hp <= 0 || this.invulnTimer > 0 || !(amount > 0)) return false;
    const s = this.skillStats;
    const avoidPct =
      (s?.ailmentAvoidChancePct || 0) +
      (this.ironCharges > 0 && s?.ironChargeAilmentAvoidPct > 0
        ? this.ironCharges * s.ironChargeAilmentAvoidPct
        : 0);
    const repairImmune = this.repairGrantsAilmentImmune && this.repairEffectTimer > 0;
    if (repairImmune || (avoidPct > 0 && Math.random() * 100 < avoidPct)) {
      if (effects && this.uberDebuffResistCd <= 0) {
        this.uberDebuffResistCd = 0.45;
        effects.spawnFloatingText(this.x, this.y - 44, 'RESIST', '#5cf2ff', 0.82, 0.42);
      }
      return false;
    }
    const threshold = 100 * (1 + (s?.ailmentThresholdIncPct || 0) / 100);
    if (kind === 'trauma') {
      this.playerTraumaBuildup += amount;
      if (this.playerTraumaBuildup >= threshold) {
        this.playerTraumaBuildup = 0;
        this.playerTraumaTimer = 4.5;
        if (effects) {
          effects.spawnRing(this.x, this.y, 10, 56, '#ff4d5a', 3, 0.25);
          effects.spawnFloatingText(this.x, this.y - 52, NS.tr ? NS.tr('外傷 (被ダメ+20%)', 'Trauma (Dmg Taken +20%)') : '外傷 (被ダメ+20%)', '#ff4d5a', 0.98, 0.72);
        }
        return true;
      }
    } else if (kind === 'magnet') {
      this.playerMagnetBuildup += amount;
      if (this.playerMagnetBuildup >= threshold) {
        this.playerMagnetBuildup = 0;
        this.playerMagnetTimer = 4.5;
        if (effects) {
          effects.spawnRing(this.x, this.y, 10, 56, '#38d9ff', 3, 0.25);
          effects.spawnFloatingText(this.x, this.y - 52, NS.tr ? NS.tr('帯磁 (消費+25%)', 'Magnetized (Cost +25%)') : '帯磁 (消費+25%)', '#38d9ff', 0.98, 0.72);
        }
        return true;
      }
    } else if (kind === 'aftershock') {
      this.playerAftershockBuildup += amount;
      if (this.playerAftershockBuildup >= threshold) {
        this.playerAftershockBuildup = 0;
        if (this.immuneToAilmentEffects) {
          if (effects) effects.spawnFloatingText(this.x, this.y - 48, NS.tr ? NS.tr('余波 (無効)', 'Aftershock (Immune)') : '余波 (無効)', '#fbbf24', 0.88, 0.5);
          return true;
        }
        const shockDmg = Math.max(1, this.maxHp * 0.12);
        const before = this.hp;
        this.hp = Math.max(1, this.hp - shockDmg);
        const lost = Math.max(0, before - this.hp);
        if (lost > 0) this._onHpLost(lost, effects);
        this.hitFlashTimer = Math.max(this.hitFlashTimer, 0.24);
        if (effects) {
          effects.spawnRing(this.x, this.y, 14, 96, '#ff9f43', 4.5, 0.3);
          effects.spawnFloatingText(this.x, this.y - 54, NS.tr ? NS.tr('余波 -{0}', 'Aftershock -{0}', [Math.round(lost)]) : `余波 -${Math.round(lost)}`, '#ff9f43', 1.02, 0.75);
        }
        return true;
      }
    }
    return false;
  }

  getActiveDebuffBadges() {
    const out = [];
    const tr = NS.tr || ((ja) => ja);
    if (this.selfAlwaysTraumaMagnet) {
      out.push({ label: tr('外傷(無効)', 'Trauma (Imm)'), t: 99, color: '#fbbf24', permanent: true });
      out.push({ label: tr('帯磁(無効)', 'Magnet (Imm)'), t: 99, color: '#fbbf24', permanent: true });
    } else {
      if (this.playerTraumaTimer > 0) out.push({ label: tr('外傷', 'Trauma'), t: this.playerTraumaTimer, color: '#ff4d5a' });
      if (this.playerMagnetTimer > 0) out.push({ label: tr('帯磁', 'Magnetized'), t: this.playerMagnetTimer, color: '#38d9ff' });
    }
    if (!this.immuneToAilmentEffects) {
      if (this.uberCorrosionTimer > 0) out.push({ label: tr('腐食 -{0}%', 'Corrosion -{0}%', [this.uberCorrosionDrSubPct]), t: this.uberCorrosionTimer, color: '#f59e0b' });
      if (this.uberScorchTimer > 0) out.push({ label: tr('焼灼', 'Scorch'), t: this.uberScorchTimer, color: '#fb7185' });
      if (this.uberSlowTimer > 0) out.push({ label: tr('減速', 'Slow'), t: this.uberSlowTimer, color: '#60a5fa' });
      if (this.uberEnLeakTimer > 0) out.push({ label: this.bloodMagic ? tr('循環漏洩', 'Circ Leak') : tr('EN漏洩', 'EN Leak'), t: this.uberEnLeakTimer, color: '#c084fc' });
      if (this.enemyAilmentTimer > 0) out.push({ label: tr('異常', 'Ailment'), t: this.enemyAilmentTimer, color: '#f472b6' });
    }
    return out;
  }

  getEffectiveDodgeInvuln() {
    const s = this.skillStats;
    let inv = evalB(PLAYER_CONFIG.dodgeInvulnDuration, s?.dodgeInvuln, 0.03);
    if (this.championCharges > 0 && s?.championChargeDodgeInvulnIncPct > 0) {
      inv *= 1 + (this.championCharges * s.championChargeDodgeInvulnIncPct) / 100;
    }
    // 無限無敵ループ防止：連続回避間隔に対して必ず dodgeMinVulnerableGap 以上の隙間を確保する
    const effectiveInterval = Math.max(
      PLAYER_CONFIG.dodgeDuration,
      this.dodgeCooldown || PLAYER_CONFIG.dodgeCooldown
    );
    const maxByGap = Math.max(0.03, effectiveInterval - PLAYER_CONFIG.dodgeMinVulnerableGap);
    const hardCap = Math.min(PLAYER_CONFIG.dodgeMaxInvulnDuration, maxByGap);
    return Math.min(hardCap, Math.max(0.03, inv));
  }

  _refreshDynamicMeleeStats() {
    const s = this.skillStats;
    const m = this.mainModStats || {};
    const allSpd = Math.max(0.2, evalB(1, s?.allAttackSpeed, 0.2));
    const meleeSpd = Math.max(0.25, evalB(1, s?.meleeSpeed, 0.25));
    const modSpd = m.attackSpeedMore || 1;
    const champSpdMore =
      this.championCharges > 0 && s?.championChargeSpeedMorePct > 0
        ? 1 + (this.championCharges * s.championChargeSpeedMorePct) / 100
        : 1;
    const localSpd = (this.equippedMainWeapon && this.equippedMainWeapon.localSpeedMult) || 1;
    const galeMore = this.galeTimer > 0 ? 1.5 : 1;
    this.meleeSpeedMult = Math.max(0.25, allSpd * meleeSpd * modSpd * champSpdMore * localSpd * galeMore);

    const areaMult = this.getEffectiveAllAreaMult() * (m.areaMore || 1);
    const rangeMult = this.getEffectiveAllAreaMult() * (m.rangeMore || 1);
    this.saberRange = evalB(PLAYER_CONFIG.saberRange, s?.meleeRange, 40) * rangeMult;
    this.saberArcAngle = Math.min(
      (340 * Math.PI) / 180,
      evalB(PLAYER_CONFIG.saberArcAngle, s?.meleeArc, 0.4) * areaMult
    );
    this.saberStartup = PLAYER_CONFIG.saberStartup / this.meleeSpeedMult;
    this.saberActive = PLAYER_CONFIG.saberActive / this.meleeSpeedMult;
    this.saberRecovery = PLAYER_CONFIG.saberRecovery / this.meleeSpeedMult;
    this.saberCooldown = PLAYER_CONFIG.saberCooldown / this.meleeSpeedMult;
  }

  startSubReload(effects = null, slot = 1) {
    const isSlot2 = slot === 2;
    const eq = isSlot2 ? this.equippedWeapon2 : this.equippedWeapon;
    const modStats = isSlot2 ? this.subModStats2 : this.subModStats;
    if (!eq || !eq.magazineSize) return;
    const maxMag = this.getEffectiveMaxMagazine(eq, modStats);
    const instantPct = this.skillStats?.instantReloadChancePct || 0;
    if (instantPct > 0 && Math.random() * 100 < instantPct) {
      if (isSlot2) {
        this.sub2MaxAmmo = maxMag;
        this.sub2Ammo = maxMag;
        this.sub2ReloadTimer = 0;
      } else {
        this.subMaxAmmo = maxMag;
        this.subAmmo = maxMag;
        this.subReloadTimer = 0;
      }
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 38, 'INSTANT RELOAD', '#5cf2ff', 0.95, 0.55);
      }
      return;
    }
    const dur = this.getEffectiveReloadTime(eq, modStats);
    if (isSlot2) {
      this.sub2MaxAmmo = maxMag;
      this.sub2ReloadDuration = dur;
      this.sub2ReloadTimer = dur;
    } else {
      this.subMaxAmmo = maxMag;
      this.subReloadDuration = dur;
      this.subReloadTimer = dur;
    }
  }

  consumeSubAmmo(count = 1, effects = null, slot = 1) {
    const isSlot2 = slot === 2;
    const eq = isSlot2 ? this.equippedWeapon2 : this.equippedWeapon;
    if (!eq || !eq.magazineSize) return;
    const freePct = this.skillStats?.freeAmmoChancePct || 0;
    let spent = 0;
    for (let i = 0; i < count; i++) {
      if (freePct > 0 && Math.random() * 100 < freePct) {
        continue;
      }
      spent += 1;
    }
    if (isSlot2) {
      if (spent > 0) this.sub2Ammo = Math.max(0, this.sub2Ammo - spent);
      if (this.sub2Ammo <= 0) this.startSubReload(effects, 2);
    } else {
      if (spent > 0) this.subAmmo = Math.max(0, this.subAmmo - spent);
      if (this.subAmmo <= 0) this.startSubReload(effects, 1);
    }
  }

  generateSubAmmoByRatio(ratioPct, effects = null, tag = '') {
    if (!(ratioPct > 0)) return 0;
    let totalGained = 0;
    const applySlot = (slot) => {
      const isSlot2 = slot === 2;
      const eq = isSlot2 ? (this.dualGunOnly ? this.equippedWeapon2 : null) : this.equippedWeapon;
      const modStats = isSlot2 ? this.subModStats2 : this.subModStats;
      if (!eq || !eq.magazineSize) return;
      const maxMag = this.getEffectiveMaxMagazine(eq, modStats);
      if (isSlot2) {
        this.sub2MaxAmmo = maxMag;
        this.ammo2FractionAcc += (maxMag * ratioPct) / 100;
        const whole = Math.floor(this.ammo2FractionAcc);
        if (whole <= 0) return;
        this.ammo2FractionAcc -= whole;
        const before = this.sub2Ammo;
        this.sub2Ammo = Math.min(maxMag, this.sub2Ammo + whole);
        totalGained += this.sub2Ammo - before;
        if (this.sub2Ammo > 0 && this.sub2ReloadTimer > 0) this.sub2ReloadTimer = 0;
      } else {
        this.subMaxAmmo = maxMag;
        this.ammoFractionAcc += (maxMag * ratioPct) / 100;
        const whole = Math.floor(this.ammoFractionAcc);
        if (whole <= 0) return;
        this.ammoFractionAcc -= whole;
        const before = this.subAmmo;
        this.subAmmo = Math.min(maxMag, this.subAmmo + whole);
        totalGained += this.subAmmo - before;
        if (this.subAmmo > 0 && this.subReloadTimer > 0) this.subReloadTimer = 0;
      }
    };
    applySlot(1);
    applySlot(2);
    if (totalGained > 0 && effects) {
      const prefix = tag ? `${tag} ` : '';
      effects.spawnFloatingText(this.x, this.y - 40, `${prefix}+${totalGained} AMMO`, '#8cfaff', 0.9, 0.5);
    }
    return totalGained;
  }

  _getDodgeBoostColor() {
    if (this.goldVisualParts && (this.goldVisualParts.booster || this.goldVisualParts.wing)) {
      return '#fbbf24';
    }
    const map = {
      'CL-51': '#38d9ff',
      'CL-54': '#f472b6',
      'CL-57': '#5eead4',
      'CL-58': '#fbbf24',
      'CL-59': '#fb923c',
      'CL-60': '#c084fc',
      'CL-61': '#ff7b3b',
      'CL-62': '#ff4d6d',
      'CL-63': '#34d399',
    };
    return (this.stargazerId && map[this.stargazerId]) || '#5cf2ff';
  }

  // ---- チャージ統合制御（SM-68: チャージ共鳴キーストーン対応） ----
  // ※ 最大所持時でも「チャージを獲得した」条件を満たす（上限クランプ・効果時間更新・共鳴トリガー有効）
  _gainCharge(kind, effects = null, fromSync = false) {
    const s = this.skillStats;
    let triggered = false;
    let stackIncreased = false;
    if (kind === 'master') {
      const maxC = Math.max(0, s?.masterChargeMax ?? 3);
      if (maxC > 0) {
        triggered = true;
        if (this.masterCharges < maxC) {
          this.masterCharges += 1;
          stackIncreased = true;
          if (!fromSync && effects) {
            effects.spawnFloatingText(this.x, this.y - 44, `MASTER x${this.masterCharges}`, '#ffe066', 0.95, 0.55);
          }
        }
      }
    } else if (kind === 'champion') {
      const maxC = Math.max(0, s?.championChargeMax ?? 3);
      if (maxC > 0) {
        triggered = true;
        const prev = this.championCharges;
        this.championCharges = Math.min(maxC, this.championCharges + 1);
        this.championChargeTimer = s?.championChargeDuration || 5.0;
        if (this.championCharges !== prev) {
          stackIncreased = true;
          this._refreshDynamicMeleeStats();
          if (!fromSync && effects) {
            effects.spawnFloatingText(this.x, this.y - 52, `CHAMPION x${this.championCharges}`, '#5cf2ff', 0.95, 0.55);
          }
        }
      }
    } else if (kind === 'iron') {
      const maxC = Math.max(0, s?.ironChargeMax ?? 3);
      if (maxC > 0) {
        triggered = true;
        if (this.ironCharges < maxC) {
          this.ironCharges += 1;
          stackIncreased = true;
          this._refreshDynamicMeleeStats();
          if (!fromSync && effects) {
            effects.spawnFloatingText(this.x, this.y - 58, `IRON x${this.ironCharges}`, '#4ade80', 0.95, 0.55);
          }
        }
      }
    }

    // SM-68: チャージを1つ獲得したとき、50%の確率ですべての種類のチャージを1つ獲得する
    // （最大所持時の獲得でも条件を満たし、他チャージ増加＆覇者チャージ時間更新が発動）
    if (triggered && !fromSync && s && s.chargeSyncKeystone && Math.random() < 0.5) {
      const prevM = this.masterCharges;
      const prevC = this.championCharges;
      const prevI = this.ironCharges;
      for (const other of ['master', 'champion', 'iron']) {
        if (other !== kind) {
          this._gainCharge(other, effects, true);
        }
      }
      const anyIncreased =
        this.masterCharges > prevM || this.championCharges > prevC || this.ironCharges > prevI;
      if (anyIncreased && effects) {
        effects.spawnFloatingText(this.x, this.y - 68, 'CHARGE SYNC', '#ffe066', 1.05, 0.65);
      }
    }
    return triggered;
  }

  _loseCharge(kind, effects = null) {
    const s = this.skillStats;
    let lost = false;
    if (kind === 'master' && this.masterCharges > 0) {
      this.masterCharges = 0;
      lost = true;
    } else if (kind === 'champion' && this.championCharges > 0) {
      this.championCharges = 0;
      this.championChargeTimer = 0;
      lost = true;
    } else if (kind === 'iron' && this.ironCharges > 0) {
      this.ironCharges = 0;
      lost = true;
    }
    if (!lost) return;

    // SM-68: チャージを1つ失ったとき、すべての種類のチャージをすべて失う
    if (s && s.chargeSyncKeystone) {
      this.masterCharges = 0;
      this.championCharges = 0;
      this.championChargeTimer = 0;
      this.ironCharges = 0;
      this.ironDamageAccum = 0;
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 40, 'ALL CHARGES LOST', '#ff6b4a', 1.0, 0.6);
      }
    } else if (effects) {
      const label = kind === 'master' ? 'MASTER LOST' : kind === 'iron' ? 'IRON LOST' : 'CHAMPION LOST';
      effects.spawnFloatingText(this.x, this.y - 34, label, '#ff6b4a', 0.9, 0.5);
    }
    this._refreshDynamicMeleeStats();
  }

  onAttackHitEnemy(effects = null) {
    const s = this.skillStats;
    if (!s) return;
    if (s.championChargeEnabled) {
      const chance = s.championChargeChancePct || 5;
      if (Math.random() * 100 < chance) {
        this._gainCharge('champion', effects, false);
      }
    }
    // CL-62-06: 敵に攻撃がヒットしたとき、心の傷スタックを獲得し、既所持スタック1つにつき最大ライフ1%の自傷ダメージ（ヒット扱いの物理ダメージ）
    if (s.mentalScarEnabled && this.hp > 0) {
      const prevStacks = this.mentalScarStacks;
      this.mentalScarStacks += 1;
      if (prevStacks > 0) {
        const scarMult = s.mentalScarSelfDmgMult ?? 1;
        const selfRaw = this.maxHp * ((prevStacks * (s.mentalScarSelfDmgPctPerStack || 1)) / 100) * scarMult;
        this.applySelfHitDamage(selfRaw, effects);
      }
    }
  }

  onEnemyDefeated(effects = null) {
    const s = this.skillStats;
    if (s && s.repairOnKillChancePct > 0 && this.healsRemaining < this.maxHeals) {
      if (Math.random() * 100 < s.repairOnKillChancePct) {
        this.healsRemaining = Math.min(this.maxHeals, this.healsRemaining + 1);
        if (effects) {
          effects.spawnFloatingText(this.x, this.y - 46, '+1 REPAIR', '#4ade80', 1.0, 0.65);
        }
      }
    }
  }

  _applySkillStats(skillStats, levelHpBonus = this.levelHpBonus) {
    const s = skillStats || (NS.createEmptySkillStats ? NS.createEmptySkillStats() : null);
    this.skillStats = s;
    this.stargazerId = s?.selectedStargazerId || null;
    this.levelHpBonus = levelHpBonus || 0;

    // SM-103: 自機のレベル1につき最大ライフ+2
    const approxLevel = Math.max(1, Math.round(this.levelHpBonus / (NS.HP_PER_LEVEL || 3)) + 1);
    const levelExtraHp = s && s.levelFlatHpPerLevel > 0 ? approxLevel * s.levelFlatHpPerLevel : 0;
    const baseHp = PLAYER_CONFIG.maxHp + this.levelHpBonus + levelExtraHp;
    this.bloodMagic = Boolean(s && s.bloodMagic);
    this.noNormalBlock = Boolean(s && s.noNormalBlock);
    this.fullCircleShield = Boolean(s && s.fullCircleShield);
    this.boomerangSaber = Boolean(s && s.boomerangSaber);
    this.dualGunOnly = Boolean(s && s.dualGunOnly);
    this.chargeSyncKeystone = Boolean(s && s.chargeSyncKeystone);
    this.incineratorKeystone = Boolean(s && s.incineratorKeystone);
    this.meleeTornadoOn3Hits = Boolean(s && s.meleeTornadoOn3Hits);
    this.fullHpLightWave = Boolean(s && s.fullHpLightWave);
    this.guardExplosion = Boolean(s && s.guardExplosion);
    this.parryExplosion = Boolean(s && s.parryExplosion);
    this.triggerHappyEnabled = Boolean(s && s.triggerHappyEnabled);
    this.meleeMagazineDischarge = Boolean(s && s.meleeMagazineDischarge);
    this.breakAssaultMelee = Boolean(s && s.breakAssaultMelee);
    this.chargeNovaMelee = Boolean(s && s.chargeNovaMelee);
    this.guardWhileChanneling = Boolean(s && s.guardWhileChanneling);
    this.guardGrantsIronCharge = Boolean(s && s.guardGrantsIronCharge);
    this.noGunAllowed = Boolean(s && s.noGunAllowed);
    this.meleeCanParry = Boolean(s && s.meleeCanParry);
    this.noShieldAllowed = Boolean(s && s.noShieldAllowed);
    this.meleeSpawnsShadows = Boolean(s && s.meleeSpawnsShadows);
    this.immuneToThermalDamage = Boolean(s && s.immuneToThermalDamage);
    this.hitDamageRecoupPct = Math.max(0, s?.hitDamageRecoupPct || 0);
    this.hitDamageRecoupDuration = Math.max(0.2, s?.hitDamageRecoupDuration || 2.0);
    this.mentalScarEnabled = Boolean(s && s.mentalScarEnabled);
    if (!this.mentalScarEnabled) {
      this.mentalScarStacks = 0;
    }
    this.repairAutoUseEnabled = Boolean(s && s.repairAutoUseEnabled);
    this.repairAutoUseCooldown = Math.max(0.2, s?.repairAutoUseCooldown || 2.0);
    this.repairFullHpHeatAreaPct = Math.max(0, s?.repairFullHpHeatAreaPct || 0);
    this.repairGrantsAllCharges = Boolean(s && s.repairGrantsAllCharges);
    this.repairGrantsAilmentImmune = Boolean(s && s.repairGrantsAilmentImmune);
    this.repairAutoGainInterval = Math.max(0, s?.repairAutoGainInterval || 0);
    this.repairHoTDuration = Math.max(0, s?.repairHoTDuration || 0);
    this.repairEffectBuildupMorePct = Math.max(0, s?.repairEffectBuildupMorePct || 0);
    this.repairAllowsFullHpUse = Boolean(
      this.repairAutoUseEnabled ||
      this.repairFullHpHeatAreaPct > 0 ||
      this.repairGrantsAllCharges ||
      this.repairGrantsAilmentImmune ||
      this.repairHoTDuration > 0 ||
      this.repairEffectBuildupMorePct > 0
    );
    this.energyRegenPctPerSec = Math.max(0, s?.energyRegenPctPerSec || 0);
    this.cannotDodge = Boolean(s && s.cannotDodge);
    this.immuneToAilmentEffects = Boolean(s && s.immuneToAilmentEffects);
    this.selfAlwaysTraumaMagnet = Boolean(s && s.selfAlwaysTraumaMagnet);
    this.heatCritGrantsIncinerator = Boolean(s && s.heatCritGrantsIncinerator);
    this.goldVisualParts = (s && s.goldVisualParts) || {};
    if (this.noShieldAllowed) {
      this.isGuarding = false;
      this.parryTimer = 0;
    }

    this.maxHp = Math.max(1, Math.round(evalB(baseHp, s?.maxHp, 1)));
    this.maxEnergy = this.bloodMagic
      ? 0
      : Math.max(1, Math.round(evalB(PLAYER_CONFIG.maxEnergy, s?.maxEnergy, 1)));
    this.energyRegenRate = this.bloodMagic
      ? 0
      : evalB(PLAYER_CONFIG.energyRegenRate, s?.energyRegen, 1);

    if (this.bloodMagic) {
      this.energy = 0;
    }

    // 近接アクション
    this._refreshDynamicMeleeStats();
    const modCostMult = Math.max(0.1, (this.mainModStats && this.mainModStats.energyCostMore) || 1);
    this.saberCost = evalB(PLAYER_CONFIG.saberCost, s?.meleeEnergyCost, 1) * modCostMult;

    this.meleeDoubleChancePct = Math.max(0, Math.min(100, s?.meleeDoubleChancePct || 0));
    this.meleeFreeEnergyChancePct = Math.max(0, Math.min(100, s?.meleeFreeEnergyChancePct || 0));
    this.meleeLeechPct = Math.max(0, s?.meleeLeechPct || 0);

    // シールド・パリィ・防御
    this.shieldArcAngle = this.fullCircleShield
      ? Math.PI * 2
      : Math.min(Math.PI * 2, evalB(PLAYER_CONFIG.shieldArcAngle, s?.shieldArc, 0.4));
    this.shieldDrawRadius = evalB(PLAYER_CONFIG.shieldDrawRadius * 2, s?.shieldDiameter, 40) * 0.5;
    const maxGuardCap = Math.min(
      95,
      PLAYER_CONFIG.guardMaxRatePct + Math.max(0, s?.maxGuardRateBonusPct || 0)
    );
    this.guardRatePct = Math.min(
      maxGuardCap,
      Math.max(0, PLAYER_CONFIG.guardBaseRatePct + (s?.guardRateAddPct || 0))
    );
    this.parryWindow = Math.min(
      PLAYER_CONFIG.parryMaxWindow,
      evalB(PLAYER_CONFIG.parryWindow, s?.parryWindow, 0.05)
    );
    const parryCdEff = Math.max(0.25, evalB(1, s?.parryCooldownEff, 0.25));
    this.parryCooldown = Math.max(
      PLAYER_CONFIG.parryMinCooldown,
      PLAYER_CONFIG.parryCooldown / parryCdEff
    );
    this.parryEnergyRestorePct = Math.max(0, s?.parryEnergyRestorePct || 0);

    // 防御時の消費エネルギー（パリィとは別管理）
    this.guardBulletCost = evalB(PLAYER_CONFIG.guardBulletCost, s?.guardEnergyCost, 1);
    this.guardMeleeCost = evalB(PLAYER_CONFIG.guardMeleeCost, s?.guardEnergyCost, 1);
    this.guardDrainPerSec = evalB(PLAYER_CONFIG.guardDrainPerSec, s?.guardEnergyCost, 0);
    this.guardBreakStagger = PLAYER_CONFIG.guardBreakStagger;

    // 回避・耐久（無限無敵ループ防止のためCD下限と無敵上限を保証）
    this.dodgeCost = evalB(PLAYER_CONFIG.dodgeCost, s?.dodgeCost, 1);
    const dodgeCdEff = Math.max(0.25, evalB(1, s?.dodgeCooldownEff, 0.25));
    const rawDodgeCd = evalB(PLAYER_CONFIG.dodgeCooldown, s?.dodgeCooldown, 0.08) / dodgeCdEff;
    this.dodgeCooldown = Math.max(PLAYER_CONFIG.dodgeMinCooldown, rawDodgeCd);
    // SM-240: 回避動作速度増加＝回避全体動作時間を短縮（同距離を高速移動）
    const dodgeActSpd = Math.max(0.4, evalB(1, s?.dodgeActionSpeed, 0.4));
    this.dodgeDuration = Math.max(0.08, PLAYER_CONFIG.dodgeDuration / dodgeActSpd);
    this.dodgeInvulnDuration = Math.min(this.dodgeDuration, this.getEffectiveDodgeInvuln());
    this.dodgeSpeed = evalB(PLAYER_CONFIG.dodgeSpeed, s?.dodgeDistance, 180) * dodgeActSpd;

    // ダメージ軽減は加算（基本的に上限75% + 最大ダメージ軽減ボーナス / キーデバフによるマイナス補正を許容）
    this.dmgReductionPct = s?.dmgReductionPct || 0;
    this.hitDmgReductionPct = Math.max(0, s?.hitDmgReductionPct || 0);
    this.dotDmgReductionPct = Math.max(0, s?.dotDmgReductionPct || 0);
    this.highEnergyDmgReductionPct = Math.max(0, s?.highEnergyDmgReductionPct || 0);
    this.maxDmgReductionCap = Math.min(90, 75 + Math.max(0, s?.maxDmgReductionBonusPct || 0));
    this.hpRegenPerSec = Math.max(0, s?.hpRegenPerSec || 0);
    this.lifeRegenPctPerSec = Math.max(0, s?.lifeRegenPctPerSec || 0);
    this.healOnParry = Math.max(0, s?.healOnParry || 0);
    this.freeEnergyChancePct = Math.max(0, Math.min(100, s?.freeEnergyChancePct || 0));
    this.energyCostToLifePct = Math.max(0, Math.min(100, s?.energyCostToLifePct || 0));
    this.breakEnergyRegenPct = Math.max(0, s?.breakEnergyRegenPct || 0);
    this.maxHeals = PLAYER_CONFIG.maxHeals + Math.max(0, s?.repairMaxUsesAdd || 0);

    if (!s || (!s.masterChargeEnabled && !s.chargeSyncKeystone && !s.evadeGrantsMasterCharge && !s.repairGrantsAllCharges)) {
      this.masterCharges = 0;
    } else {
      this.masterCharges = Math.min(this.masterCharges, s.masterChargeMax || 3);
    }

    if (!s || (!s.championChargeEnabled && !s.chargeSyncKeystone && !s.repairGrantsAllCharges)) {
      this.championCharges = 0;
      this.championChargeTimer = 0;
    } else {
      this.championCharges = Math.min(this.championCharges, s.championChargeMax || 3);
    }

    if (!s || (!s.ironChargeEnabled && !s.guardGrantsIronCharge && !s.chargeSyncKeystone && !s.repairGrantsAllCharges)) {
      this.ironCharges = 0;
      this.ironDamageAccum = 0;
    } else {
      this.ironCharges = Math.min(this.ironCharges, s.ironChargeMax || 3);
    }

    if (!this.incineratorKeystone && !this.heatCritGrantsIncinerator) {
      this.incineratorStacks = 0;
      this.incineratorTimer = 0;
    }

    if (!this.triggerHappyEnabled) {
      this.triggerHappyTimers = [];
    }

    if (this.equippedWeapon) {
      this.subMaxAmmo = this.getEffectiveMaxMagazine(this.equippedWeapon, this.subModStats);
      this.subAmmo = Math.min(this.subAmmo, this.subMaxAmmo);
    }
    if (this.equippedWeapon2) {
      this.sub2MaxAmmo = this.getEffectiveMaxMagazine(this.equippedWeapon2, this.subModStats2);
      this.sub2Ammo = Math.min(this.sub2Ammo, this.sub2MaxAmmo);
    }
  }

  getEffectiveSaberDamage() {
    const m = this.mainModStats || {};
    const baseDmg =
      this.equippedMainWeapon && !this.equippedMainWeapon.isHeatWeapon && this.equippedMainWeapon.damage
        ? this.equippedMainWeapon.damage
        : PLAYER_CONFIG.saberDamage;
    let dmg =
      typeof NS.calculateDamage === 'function'
        ? NS.calculateDamage(this.skillStats, baseDmg, {
            weaponCategory: 'melee',
            damageTypes: ['physical'],
            masterCharges: this.masterCharges,
          })
        : baseDmg;
    dmg *= m.damageMore || 1;
    return dmg;
  }

  getEffectiveEnergyCost(baseCost) {
    let cost = evalB(baseCost, this.skillStats?.energyCost, 0);
    if (this.masterCharges > 0 && this.skillStats?.masterChargeEnergyCostRedPct > 0) {
      const red = (this.masterCharges * this.skillStats.masterChargeEnergyCostRedPct) / 100;
      cost *= Math.max(0.1, 1 - red);
    }
    if (this.playerMagnetTimer > 0 && !this.immuneToAilmentEffects) {
      cost *= 1.25;
    }
    return Math.max(0, cost);
  }

  canAffordEnergy(baseCost) {
    const cost = this.getEffectiveEnergyCost(baseCost);
    if (this.bloodMagic) {
      return this.hp > cost + 1;
    }
    if (this.energyCostToLifePct > 0) {
      const lifeShare = cost * (this.energyCostToLifePct / 100);
      const enShare = cost - lifeShare;
      return this.energy >= enShare && this.hp > lifeShare + 1;
    }
    return this.energy >= cost;
  }

  consumeEnergy(baseCost, effects = null, allowFreeProc = true) {
    const cost = this.getEffectiveEnergyCost(baseCost);
    if (cost <= 0) return true;

    // CL-16-03: エネルギー消費時、確率で消費しなくなる
    if (allowFreeProc && this.freeEnergyChancePct > 0 && Math.random() * 100 < this.freeEnergyChancePct) {
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 30, 'FREE', '#8cfaff', 0.85, 0.42);
      }
      return true;
    }

    if (this.bloodMagic) {
      this._spendLifeForCost(cost, effects);
      return true;
    }

    // CL-50-04: 消費エネルギーの15%は代わりにライフから消費される
    if (this.energyCostToLifePct > 0) {
      const lifeShare = cost * (this.energyCostToLifePct / 100);
      const enShare = cost - lifeShare;
      if (lifeShare > 0) this._spendLifeForCost(lifeShare, effects);
      this.energy = Math.max(0, this.energy - enShare);
      this.energyRegenDelayTimer = PLAYER_CONFIG.energyRegenDelay;
      return true;
    }

    this.energy = Math.max(0, this.energy - cost);
    this.energyRegenDelayTimer = PLAYER_CONFIG.energyRegenDelay;
    return true;
  }

  _spendLifeForCost(lifeLoss, effects = null) {
    const before = this.hp;
    this.hp = Math.max(1, this.hp - lifeLoss);
    const lost = Math.max(0, before - this.hp);
    if (lost > 0) this._onHpLost(lost, effects);
  }

  _queueHitDamageRecoup(rawPreMitigationDamage) {
    if (!(this.hitDamageRecoupPct > 0) || !(rawPreMitigationDamage > 0)) return;
    const totalHeal = rawPreMitigationDamage * (this.hitDamageRecoupPct / 100);
    const dur = this.hitDamageRecoupDuration || 2.0;
    if (this.recoupTicks.length >= 64) this.recoupTicks.shift();
    this.recoupTicks.push({ ratePerSec: totalHeal / dur, remaining: dur });
  }

  /**
   * 自傷ダメージ（ヒット扱いの物理ダメージ）
   * ・物理ヒットとしてダメージ軽減・被ダメージ乗算・ヒット被弾回収(CL-62-03)・鉄人チャージ・被弾後リジェネが適用される
   * ・回避/シールド/被弾無敵は発動せず、達人チャージも喪失しない
   */
  applySelfHitDamage(rawDamage, effects = null) {
    if (!(rawDamage > 0) || this.hp <= 0) return 0;
    const s = this.skillStats;
    let totalDr = this.dmgReductionPct + this.hitDmgReductionPct;
    if (!this.bloodMagic && this.maxEnergy > 0 && this.energy >= this.maxEnergy * 0.5) {
      totalDr += this.highEnergyDmgReductionPct;
    }
    if (this.ironCharges > 0) {
      totalDr += this.ironCharges * (s?.ironChargeDrPct || 2);
    }
    const selfTotalCharges = (this.masterCharges || 0) + (this.championCharges || 0) + (this.ironCharges || 0);
    if (selfTotalCharges > 0 && s && s.perChargeDrPct > 0) {
      totalDr += selfTotalCharges * s.perChargeDrPct;
    }
    if (s && s.hitProcDrChancePct > 0 && Math.random() * 100 < s.hitProcDrChancePct) {
      totalDr += s.hitProcDrBonusPct || 50;
    }
    const corrDrSubH = !this.immuneToAilmentEffects && this.uberCorrosionTimer > 0 ? this.uberCorrosionDrSubPct : 0;
    const cappedDrH = Math.min(this.maxDmgReductionCap || 75, totalDr);
    const effectiveDr = Math.max(0, cappedDrH - corrDrSubH);
    const dmgTakenMore = s && s.damageTaken ? evalB(1, s.damageTaken, 0.1) : 1;
    const ailmentVulnMult = this.immuneToAilmentEffects
      ? 1
      : (this.enemyAilmentTimer > 0 ? 1.2 : 1) * (this.playerTraumaTimer > 0 ? 1.2 : 1);
    const finalDamage = Math.max(0, rawDamage * (1 - effectiveDr / 100) * dmgTakenMore * ailmentVulnMult);

    // CL-62-03: 軽減前のダメージの50%を2秒かけて回復
    this._queueHitDamageRecoup(rawDamage);

    const beforeHp = this.hp;
    this.hp = Math.max(0, this.hp - finalDamage);
    const lostHp = Math.max(0, beforeHp - this.hp);
    if (s && s.recentHitRegenPctPerSec > 0 && s.recentHitRegenDuration > 0 && lostHp > 0) {
      this.recentHitRegenTimer = s.recentHitRegenDuration;
    }
    if (s && s.avengerOnHitCritMorePct > 0 && lostHp > 0) {
      this.avengerTimer = s.avengerDuration || 4.0;
    }
    if (lostHp > 0) {
      this._onHpLost(lostHp, effects);
    }
    return lostHp;
  }

  _onHpLost(lostAmount, effects = null) {
    const s = this.skillStats;
    if (!s || !(lostAmount > 0)) return;
    // CL-62-06: 現在ライフが最大ライフの40%を下回ったとき、心の傷スタックをすべて失う
    if (this.mentalScarStacks > 0 && this.hp < this.maxHp * ((s.mentalScarDropBelowHpPct || 40) / 100)) {
      this.mentalScarStacks = 0;
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 52, NS.tr ? NS.tr('心の傷 消失', 'Mental Scar Lost') : '心の傷 消失', '#f43f5e', 0.95, 0.6);
      }
    }
    const dropThresholdHp = this.maxHp * ((s.ironChargeDropBelowHpPct || 40) / 100);
    if (this.hp < dropThresholdHp) {
      if (this.ironCharges > 0) {
        this._loseCharge('iron', effects);
      }
      this.ironDamageAccum = 0;
      return;
    }
    // CL-27-05: 最大ライフの20%を失うたび鉄人チャージ獲得／現在ライフ40%未満で全消失
    if (s.ironChargeEnabled) {
      const step = Math.max(1, this.maxHp * ((s.ironChargeLossThresholdPct || 20) / 100));
      this.ironDamageAccum += lostAmount;
      while (this.ironDamageAccum >= step) {
        this.ironDamageAccum -= step;
        this._gainCharge('iron', effects, false);
      }
    }
  }

  restoreEnergy(amount) {
    if (this.bloodMagic || amount <= 0) return;
    this.energy = Math.min(this.maxEnergy, this.energy + amount);
  }

  triggerBreakEnergyRegen(effects) {
    if (this.bloodMagic || this.breakEnergyRegenPct <= 0) return;
    this.breakRegenTimer = 1.0;
    this.breakRegenRate = (this.maxEnergy * (this.breakEnergyRegenPct / 100)) / 1.0;
    if (effects) {
      effects.spawnFloatingText(this.x, this.y - 36, 'EN SURGE', '#5cf2ff', 0.95, 0.6);
    }
  }

  onMeleeHitTarget(finalDamage, targetX, targetY, effects) {
    this.currentSwingHitAny = true;

    // CL-19: 近接ダメージのX%をライフとして吸収（ライフ回復量上昇も適用）
    if (this.meleeLeechPct > 0 && finalDamage > 0 && this.hp > 0 && this.hp < this.maxHp) {
      const leech = finalDamage * (this.meleeLeechPct / 100) * this.getEffectiveLifeRecoveryMult();
      this.hp = Math.min(this.maxHp, this.hp + leech);
    }

    // CL-26-05: 近接攻撃を3回連続でヒットさせたとき竜巻を発生（1回の振りで複数体に当たっても1カウント）
    if (this.meleeTornadoOn3Hits && this.lastStreakSwingId !== this.saberSwingId) {
      this.lastStreakSwingId = this.saberSwingId;
      this.meleeHitStreak += 1;
      if (this.meleeHitStreak >= 3) {
        this.meleeHitStreak = 0;
        this.pendingActions.push({
          kind: 'spawn_tornado',
          x: targetX,
          y: targetY,
        });
      }
    }

    // SM-09 (スターゲイザー): 近接攻撃がヒットしたとき、マガジン内のすべての弾を放射状に放出する（放出は発射ではない）
    if (this.meleeMagazineDischarge) {
      const sameSwingBlocked = this.saberState === 'active' && this.lastDischargeSwingId === this.saberSwingId;
      if (!sameSwingBlocked) {
        let dischargedAny = false;
        const tryDischargeSlot = (slot) => {
          const isSlot2 = slot === 2;
          const eq = isSlot2 ? (this.dualGunOnly ? this.equippedWeapon2 : null) : this.equippedWeapon;
          const modStats = isSlot2 ? this.subModStats2 : this.subModStats;
          if (!eq || !eq.magazineSize) return;
          const reloadTimer = isSlot2 ? this.sub2ReloadTimer : this.subReloadTimer;
          const curAmmo = isSlot2 ? this.sub2Ammo : this.subAmmo;
          if (reloadTimer > 0 || curAmmo <= 0) return;

          const releaseCount = curAmmo;
          if (isSlot2) this.sub2Ammo = 0;
          else this.subAmmo = 0;
          this.startSubReload(effects, slot);
          this.pendingActions.push({
            kind: 'melee_magazine_discharge',
            slot,
            count: releaseCount,
            x: this.x,
            y: this.y,
            baseAngle: this.angle,
            config: eq,
            modStats,
          });
          dischargedAny = true;
        };
        tryDischargeSlot(1);
        tryDischargeSlot(2);
        if (dischargedAny && this.saberState === 'active') {
          this.lastDischargeSwingId = this.saberSwingId;
        }
      }
    }
  }

  tryHeal(effects, allowFullHp = false) {
    if (this.hp <= 0 || this.healsRemaining <= 0 || this.healCooldownTimer > 0) {
      return false;
    }
    const canUseAtFull = Boolean(allowFullHp || this.repairAllowsFullHpUse);
    if (!canUseAtFull && this.hp >= this.maxHp) {
      effects.spawnFloatingText(this.x, this.y - 28, 'HP FULL', '#93c5fd', 0.9, 0.5);
      return false;
    }
    const baseHeal = this.maxHp * PLAYER_CONFIG.healRatio;
    const repairMult = evalB(1, this.skillStats?.repairHealAmount, 0.2);

    this.healsRemaining -= 1;
    this.healCooldownTimer = PLAYER_CONFIG.healCooldown;
    this.healFlashTimer = 0.28;

    // CL-63-03: リペア使用時、すべての種類のチャージを1つ獲得
    if (this.repairGrantsAllCharges) {
      let gainedAny = false;
      if (this._gainCharge('master', effects, true)) gainedAny = true;
      if (this._gainCharge('champion', effects, true)) gainedAny = true;
      if (this._gainCharge('iron', effects, true)) gainedAny = true;
      if (gainedAny && effects) {
        effects.spawnFloatingText(this.x, this.y - 58, 'ALL CHARGES +1', '#ffe066', 0.95, 0.55);
      }
    }

    // CL-63-05: リペアは3秒かけてライフを回復（継続回復中は CL-63-02/04/06 が有効）
    if (this.repairHoTDuration > 0) {
      const dur = this.repairHoTDuration;
      this.repairEffectDuration = dur;
      this.repairEffectTimer = dur;
      this.repairHoTBasePerSec = (baseHeal * repairMult) / dur;
      this.currentRepairHealPerSec = this.repairHoTBasePerSec * this.getEffectiveLifeRecoveryMult();
      if (effects) {
        effects.playHeal(this.x, this.y, 0);
        effects.spawnFloatingText(this.x, this.y - 34, `REPAIR (${dur}s)`, '#4ade80', 0.92, 0.55);
      }
    } else {
      const amount = Math.round(baseHeal * repairMult * this.getEffectiveLifeRecoveryMult());
      const before = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + amount);
      if (this.repairGrantsAilmentImmune || this.repairEffectBuildupMorePct > 0 || this.repairFullHpHeatAreaPct > 0) {
        const dur = 3.0;
        this.repairEffectDuration = dur;
        this.repairEffectTimer = dur;
        this.repairHoTBasePerSec = 0;
        this.currentRepairHealPerSec = amount / dur;
      }
      if (effects) effects.playHeal(this.x, this.y, this.hp - before);
    }
    if (typeof NS.onPlayerHealed === 'function') {
      NS.onPlayerHealed(this.healsRemaining);
    }
    return true;
  }

  // CL-63-02: 現在ライフが最大の時、リペアの秒間回復量のX%を自機周囲の大型熱エリアとして生成
  getActiveRepairHeatArea() {
    if (
      !(this.repairFullHpHeatAreaPct > 0) ||
      this.repairEffectTimer <= 0 ||
      !(this.currentRepairHealPerSec > 0) ||
      this.hp < this.maxHp - 0.5 ||
      this.hp <= 0
    ) {
      return null;
    }
    const baseDps = this.currentRepairHealPerSec * (this.repairFullHpHeatAreaPct / 100);
    const dps =
      typeof NS.calculateDamage === 'function'
        ? NS.calculateDamage(this.skillStats, baseDps, {
            weaponCategory: 'thermal_weapon',
            damageTypes: ['thermal'],
            masterCharges: this.masterCharges,
            isMelee: false,
          })
        : baseDps;
    const heatAreaMult = Math.max(0.3, evalB(1, this.skillStats?.heatArea, 0.3));
    const radius = 260 * this.getEffectiveAllAreaMult() * heatAreaMult;
    return { x: this.x, y: this.y, radius, dps };
  }

  isChanneling() {
    return Boolean(this.chargeNovaChanneling || this.beamActive);
  }

  isParrying() {
    if (this.guardBreakTimer > 0 || this.dodgeTimer > 0) return false;
    if (this.meleeCanParry && this.meleeParryTimer > 0) return true;
    if (this.noShieldAllowed) return false;
    return this.parryTimer > 0;
  }

  isNormalGuarding() {
    if (this.noNormalBlock || this.guardBreakTimer > 0 || this.dodgeTimer > 0) return false;
    if (this.guardWhileChanneling && this.isChanneling()) return true;
    if (this.noShieldAllowed) return false;
    return this.isGuarding && this.parryTimer <= 0;
  }

  isShieldActive() {
    return this.isParrying() || this.isNormalGuarding();
  }

  isAngleInShield(sourceAngle) {
    if (this.meleeCanParry && this.meleeParryTimer > 0) {
      if (this.chargeNovaMelee) return true;
      const diff = Math.abs(normalizeAngle(sourceAngle - this.saberAngle));
      return diff <= this.saberArcAngle * 0.5;
    }
    if (this.guardWhileChanneling && this.isChanneling()) return true;
    if (this.fullCircleShield || this.shieldArcAngle >= Math.PI * 1.99) return true;
    const diff = Math.abs(normalizeAngle(sourceAngle - this.angle));
    return diff <= this.shieldArcAngle * 0.5;
  }

  triggerLowEnergyFeedback(effects) {
    this.lowEnergyFlashTimer = 0.28;
    effects.playLowEnergy();
  }

  triggerGuardBreak(effects) {
    if (!this.bloodMagic) this.energy = 0;
    this.isGuarding = false;
    this.parryTimer = 0;
    this.meleeParryTimer = 0;
    this.meleeParryCooldownTimer = 0;
    this.chargeNovaChanneling = false;
    this.chargeNovaTime = 0;
    this.breakAssaultWindup = 0;
    this.saberState = 'idle';
    this.beamActive = false;
    this.guardBreakTimer = this.guardBreakStagger;
    this.energyRegenDelayTimer = this.guardBreakStagger;
    effects.playGuardBreak(this.x, this.y);
  }

  triggerAilmentDamageBuff(effects = null) {
    const s = this.skillStats;
    if (!s || !(s.onAilmentAllDamageMorePct > 0)) return;
    const dur = s.onAilmentAllDamageDuration || 4.0;
    const wasOff = this.ailmentDamageBuffTimer <= 0;
    this.ailmentDamageBuffTimer = dur;
    if (wasOff && effects) {
      effects.spawnFloatingText(this.x, this.y - 46, 'ADRENALINE', '#f0abfc', 0.9, 0.52);
    }
  }

  _rollEnemyCrit(damage, isDot, isBossAttack, effects) {
    if (isDot || !(damage > 0)) return { dmg: damage, isCrit: false };
    const baseCritPct = isBossAttack ? 7 : 5;
    const activeScaling =
      typeof NS.getActiveDifficultyScaling === 'function' ? NS.getActiveDifficultyScaling() : null;
    const critChanceMult =
      activeScaling && typeof activeScaling.enemyCritChanceMult === 'number'
        ? activeScaling.enemyCritChanceMult
        : 1;
    const critMultAdd = (activeScaling && activeScaling.enemyCritMultAddPct) || 0;
    const effChance = Math.max(0, Math.min(100, baseCritPct * critChanceMult));
    const baseMultPct = typeof NS.BASE_CRIT_MULTIPLIER_PCT === 'number' ? NS.BASE_CRIT_MULTIPLIER_PCT : 150;
    const effMult = Math.max(1.0, (baseMultPct + critMultAdd) / 100);
    if (effChance > 0 && Math.random() * 100 < effChance) {
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 52, 'ENEMY CRIT', '#ff4757', 1.05, 0.58);
      }
      return { dmg: damage * effMult, isCrit: true };
    }
    return { dmg: damage, isCrit: false };
  }

  _triggerOnAttackEvaded(effects = null, bypassCooldown = false) {
    if (!bypassCooldown && this.evadeProcCooldown > 0) return false;
    const s = this.skillStats;
    let triggeredEvade = false;
    if (s && s.ammoOnDodgeEvadePct > 0) {
      this.generateSubAmmoByRatio(s.ammoOnDodgeEvadePct, effects, 'EVADE');
      triggeredEvade = true;
    }
    // CL-57-02: 敵の攻撃を回避したとき、達人チャージを獲得
    if (s && s.evadeGrantsMasterCharge) {
      this._gainCharge('master', effects, false);
      triggeredEvade = true;
    }
    // CL-57-05: 敵の攻撃を回避したとき、4秒間疾風を得る
    if (s && s.evadeGrantsGale) {
      this.galeTimer = 4.0;
      this._refreshDynamicMeleeStats();
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 54, 'GALE', '#7dd3fc', 0.95, 0.55);
      }
      triggeredEvade = true;
    }
    // ユニーク翼「五月の白い傘」: 敵の攻撃を回避した時、自機を中心に波動（基礎半径300px）を発生し敵をブレイク
    if (s && s.evadeBreakWave) {
      this.pendingActions.push({
        kind: 'evade_break_wave',
        x: this.x,
        y: this.y,
      });
      triggeredEvade = true;
    }
    if (triggeredEvade && !bypassCooldown) {
      this.evadeProcCooldown = 0.14;
    }
    return triggeredEvade;
  }

  /**
   * 敵からの攻撃を受けた時の優先判定
   * パリィ時と通常防御時を明確に区別して効果を適用する
   */
  resolveIncomingAttack(sourceX, sourceY, damage, type, effects, damageType = null, isBossAttack = false) {
    // 回避無敵時間中のみ回避成立（dodgeTimerではなく厳密にinvulnTimerで判定）
    if (this.invulnTimer > 0) {
      this._triggerOnAttackEvaded(effects, false);
      return { outcome: 'dodged' };
    }

    const attackAngle = Math.atan2(sourceY - this.y, sourceX - this.x);
    const shieldR = this.shieldDrawRadius || PLAYER_CONFIG.shieldDrawRadius;
    const contactX = this.x + Math.cos(attackAngle) * shieldR;
    const contactY = this.y + Math.sin(attackAngle) * shieldR;
    const inShield = this.isAngleInShield(attackAngle);

    // 1. パリィ（ジャストガード）
    if (inShield && this.isParrying()) {
      // 無限パリィ防止：成功時はクールダウンを短縮するが、現在の受付終了後に必ず parrySuccessGap の隙間を確保する
      if (this.meleeCanParry && this.meleeParryTimer > 0) {
        this.meleeParryCooldownTimer = Math.min(
          this.meleeParryCooldownTimer,
          this.meleeParryTimer + PLAYER_CONFIG.parrySuccessGap
        );
      } else {
        this.parryCooldownTimer = Math.min(
          this.parryCooldownTimer,
          this.parryTimer + PLAYER_CONFIG.parrySuccessGap
        );
      }
      this.parryFlashTimer = 0.18;

      if (!this.bloodMagic) {
        const baseGain =
          type === 'melee'
            ? PLAYER_CONFIG.parryMeleeEnergyGain
            : PLAYER_CONFIG.parryBulletEnergyGain;
        const pctGain =
          this.parryEnergyRestorePct > 0
            ? this.maxEnergy * (this.parryEnergyRestorePct / 100)
            : 0;
        this.restoreEnergy(baseGain + pctGain);
        if (pctGain > 0 && effects) {
          effects.spawnFloatingText(this.x, this.y - 34, `+${Math.round(pctGain)} EN`, '#5cf2ff', 0.9, 0.45);
        }
      }

      if (this.healOnParry > 0 && this.hp > 0 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.healOnParry * this.getEffectiveLifeRecoveryMult());
      }

      // CL-25-06: 達人チャージ獲得（最大3・SM-68共鳴対応）
      if (this.skillStats && this.skillStats.masterChargeEnabled) {
        this._gainCharge('master', effects, false);
      }

      // CL-39-02: パリィ時、最大マガジンのX%に等しい数の弾丸を生成
      if (this.skillStats && this.skillStats.ammoOnParryPct > 0) {
        this.generateSubAmmoByRatio(this.skillStats.ammoOnParryPct, effects, 'PARRY');
      }

      // CL-55-04: パリィ成功時に爆発を発生させ、周囲の敵に体幹ダメージ
      if (this.parryExplosion) {
        this.pendingActions.push({ kind: 'parry_explosion', x: this.x, y: this.y });
      }

      return { outcome: 'parry', contactX, contactY, attackAngle };
    }

    // 1b. CL-61-03: 熱ダメージを受けない
    if (this.immuneToThermalDamage && (damageType === 'thermal' || type === 'thermal')) {
      if (effects && this.thermalImmuneTextCd <= 0) {
        this.thermalImmuneTextCd = 0.45;
        effects.spawnFloatingText(this.x, this.y - 38, 'IMMUNE', '#5cf2ff', 0.85, 0.45);
      }
      return { outcome: 'immune', contactX, contactY, attackAngle };
    }

    // 2. 通常防御（SM-65: noNormalBlock 時は発動不可 / 防御率でダメージ低下、基礎50%・上限75%+最大防御率ボーナス）
    if (inShield && this.isNormalGuarding()) {
      const isChannelAutoGuard = this.guardWhileChanneling && this.isChanneling() && !this.isGuarding;
      if (!isChannelAutoGuard) {
        const cost = type === 'melee' ? this.guardMeleeCost : this.guardBulletCost;
        this.consumeEnergy(cost, effects, true);
      }

      // CL-59-06: 敵の攻撃を防御した時、鉄人チャージを獲得
      if (this.guardGrantsIronCharge) {
        this._gainCharge('iron', effects, false);
      }

      // CL-45-04（レガシー互換）: 防御時爆発
      if (this.guardExplosion) {
        this.pendingActions.push({ kind: 'guard_explosion', x: this.x, y: this.y });
      }

      // 防御率によるダメージ軽減（通常のダメージ軽減・被ダメージ乗算にも掛け合わせる）
      const s = this.skillStats;
      const isDot = type === 'dot';
      let totalDr = this.dmgReductionPct + (isDot ? this.dotDmgReductionPct : this.hitDmgReductionPct);
      if (!this.bloodMagic && this.maxEnergy > 0 && this.energy >= this.maxEnergy * 0.5) {
        totalDr += this.highEnergyDmgReductionPct;
      }
      if (this.ironCharges > 0) {
        totalDr += this.ironCharges * (s?.ironChargeDrPct || 2);
      }
      const activeScalingG = typeof NS.getActiveDifficultyScaling === 'function' ? NS.getActiveDifficultyScaling() : null;
      const enemyDrPenG = isBossAttack ? activeScalingG?.enemyDrPenPct || 0 : 0;
      const corrDrSubG = !this.immuneToAilmentEffects && this.uberCorrosionTimer > 0 ? this.uberCorrosionDrSubPct : 0;
      const corrGuardSubG = !this.immuneToAilmentEffects && this.uberCorrosionTimer > 0 ? this.uberCorrosionGuardSubPct : 0;
      const cappedDrG = Math.min(this.maxDmgReductionCap || 75, totalDr);
      const effectiveDr = Math.max(0, cappedDrG - enemyDrPenG - corrDrSubG);
      const dmgTakenMore = s && s.damageTaken ? evalB(1, s.damageTaken, 0.1) : 1;
      const ailmentVulnMult = this.immuneToAilmentEffects
        ? 1
        : (this.enemyAilmentTimer > 0 ? 1.2 : 1) * (!isDot && this.playerTraumaTimer > 0 ? 1.2 : 1);
      const effGuardRate = Math.max(0, (this.guardRatePct || 50) - corrGuardSubG);
      const guardMult = Math.max(0, 1 - effGuardRate / 100);
      const critRes = this._rollEnemyCrit(damage, isDot, isBossAttack, effects);
      const incomingDmg = critRes.dmg;
      const guardDamage = Math.max(
        0,
        incomingDmg * (1 - effectiveDr / 100) * dmgTakenMore * ailmentVulnMult * guardMult
      );

      const beforeHp = this.hp;
      this.hp = Math.max(0, this.hp - guardDamage);
      const lostHp = Math.max(0, beforeHp - this.hp);
      if (lostHp > 0) {
        if (!isDot) this._queueHitDamageRecoup(incomingDmg);
        if (s && s.recentHitRegenPctPerSec > 0 && s.recentHitRegenDuration > 0) {
          this.recentHitRegenTimer = s.recentHitRegenDuration;
        }
        this._onHpLost(lostHp, effects);
        if (effects) {
          const disp = lostHp >= 1 ? Math.round(lostHp) : lostHp.toFixed(1);
          effects.spawnFloatingText(contactX, contactY - 14, `GUARD -${disp}`, '#7cc4ff', 0.82, 0.42);
        }
      }
      // SM-213: 防御時、軽減前ダメージの5%を2秒かけて回復する
      if (!isDot && incomingDmg > 0 && s && s.guardRecoupPct > 0) {
        const gHeal = incomingDmg * (s.guardRecoupPct / 100);
        const gDur = s.guardRecoupDuration || 2.0;
        if (this.recoupTicks.length >= 64) this.recoupTicks.shift();
        this.recoupTicks.push({ ratePerSec: gHeal / gDur, remaining: gDur });
      }

      if (!isChannelAutoGuard && !this.bloodMagic && this.energy <= 0 && this.hp > 0) {
        this.triggerGuardBreak(effects);
        return { outcome: 'guard_break', contactX, contactY, attackAngle, damageTaken: lostHp };
      }
      return { outcome: 'guard', contactX, contactY, attackAngle, damageTaken: lostHp };
    }

    // 3. 被弾直後の無敵
    if (this.hurtInvulnTimer > 0) {
      return { outcome: 'invuln' };
    }

    // 4. 被弾（ダメージ軽減は加算・上限75%＋最大値ボーナス / すべての被ダメージは乗算）
    const isDot = type === 'dot';
    const s = this.skillStats;
    let totalDr = this.dmgReductionPct + (isDot ? this.dotDmgReductionPct : this.hitDmgReductionPct);
    if (!this.bloodMagic && this.maxEnergy > 0 && this.energy >= this.maxEnergy * 0.5) {
      totalDr += this.highEnergyDmgReductionPct;
    }
    if (this.ironCharges > 0) {
      totalDr += this.ironCharges * (s?.ironChargeDrPct || 2);
    }
    const selfTotalCharges = (this.masterCharges || 0) + (this.championCharges || 0) + (this.ironCharges || 0);
    if (selfTotalCharges > 0 && s && s.perChargeDrPct > 0) {
      totalDr += selfTotalCharges * s.perChargeDrPct;
    }
    // CL-20-02: ヒットによるダメージを受けた時、30%の確率でダメージ軽減+50%
    if (!isDot && s && s.hitProcDrChancePct > 0 && Math.random() * 100 < s.hitProcDrChancePct) {
      totalDr += s.hitProcDrBonusPct || 50;
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 36, 'MITIGATE +50%!', '#4ade80', 0.95, 0.55);
      }
    }
    const activeScalingH = typeof NS.getActiveDifficultyScaling === 'function' ? NS.getActiveDifficultyScaling() : null;
    const enemyDrPenH = isBossAttack ? activeScalingH?.enemyDrPenPct || 0 : 0;
    const corrDrSubH = !this.immuneToAilmentEffects && this.uberCorrosionTimer > 0 ? this.uberCorrosionDrSubPct : 0;
    const cappedDrH = Math.min(this.maxDmgReductionCap || 75, totalDr);
    const effectiveDr = Math.max(0, cappedDrH - enemyDrPenH - corrDrSubH);
    const dmgTakenMore = s && s.damageTaken ? evalB(1, s.damageTaken, 0.1) : 1;
    const ailmentVulnMult = this.immuneToAilmentEffects
      ? 1
      : (this.enemyAilmentTimer > 0 ? 1.2 : 1) * (!isDot && this.playerTraumaTimer > 0 ? 1.2 : 1);
    const critRes = this._rollEnemyCrit(damage, isDot, isBossAttack, effects);
    const incomingDmg = critRes.dmg;
    const finalDamage = Math.max(0, incomingDmg * (1 - effectiveDr / 100) * dmgTakenMore * ailmentVulnMult);

    const beforeHp = this.hp;
    this.hp = Math.max(0, this.hp - finalDamage);
    const lostHp = Math.max(0, beforeHp - this.hp);
    this.hurtInvulnTimer = PLAYER_CONFIG.hurtInvulnDuration;
    this.hitFlashTimer = 0.2;
    if (!isDot && incomingDmg > 0) {
      this._queueHitDamageRecoup(incomingDmg);
    }

    // ミッションキー補正：敵の状態異常付与確率 ＆ 蓄積効率上昇（最大+500%）
    const activeScaling = typeof NS.getActiveDifficultyScaling === 'function' ? NS.getActiveDifficultyScaling() : null;
    const enemyAilChance = activeScaling?.enemyAilmentChancePct || 0;
    const enemyAilBuildupPct = activeScaling?.enemyAilmentBuildupPct || 0;
    if (!isDot && enemyAilChance > 0 && lostHp > 0) {
      const avoidPct =
        (s?.ailmentAvoidChancePct || 0) +
        (this.ironCharges > 0 && s?.ironChargeAilmentAvoidPct > 0
          ? this.ironCharges * s.ironChargeAilmentAvoidPct
          : 0);
      const repairImmune = this.repairGrantsAilmentImmune && this.repairEffectTimer > 0;
      if (Math.random() * 100 < enemyAilChance) {
        if (repairImmune || (avoidPct > 0 && Math.random() * 100 < avoidPct)) {
          if (effects) effects.spawnFloatingText(this.x, this.y - 44, 'RESIST', '#5cf2ff', 0.82, 0.42);
        } else {
          const threshold = Math.max(1, this.maxHp * 0.2 * (1 + (s?.ailmentThresholdIncPct || 0) / 100));
          const buildupGain = lostHp * (1 + enemyAilBuildupPct / 100);
          this.playerAilmentBuildup = (this.playerAilmentBuildup || 0) + buildupGain;
          if (this.playerAilmentBuildup >= threshold) {
            this.playerAilmentBuildup = 0;
            this.enemyAilmentTimer = 3.5;
            if (effects) effects.spawnFloatingText(this.x, this.y - 44, NS.tr ? NS.tr('状態異常', 'AILMENT') : '状態異常', '#f472b6', 0.95, 0.65);
          }
        }
      }
    }

    // CL-38-02: ダメージを受けたあと2秒間、毎秒最大ライフの5%を自動回復
    if (s && s.recentHitRegenPctPerSec > 0 && s.recentHitRegenDuration > 0) {
      this.recentHitRegenTimer = s.recentHitRegenDuration;
    }
    // SM-76: ヒット被弾時4秒間「復讐者」（クリ率+30%上昇）
    if (!isDot && lostHp > 0 && s && s.avengerOnHitCritMorePct > 0) {
      const wasOff = this.avengerTimer <= 0;
      this.avengerTimer = s.avengerDuration || 4.0;
      if (wasOff && effects) {
        effects.spawnFloatingText(this.x, this.y - 46, 'AVENGER', '#fde047', 0.92, 0.52);
      }
    }

    // 達人チャージ喪失（SM-68共鳴時は全種のチャージを全喪失し、同被弾での再獲得も抑止）
    let wipedBySync = false;
    if (this.masterCharges > 0) {
      wipedBySync = Boolean(s && s.chargeSyncKeystone);
      this._loseCharge('master', effects);
    }

    // 鉄人チャージ蓄積＆40%未満チェック
    if (!wipedBySync) {
      this._onHpLost(lostHp, effects);
    }

    // ボスからのヒット被弾時：攻撃の強さ（最大HP比・近接・クリティカル）に応じたヒットストップを通知
    if (!isDot && isBossAttack && lostHp > 0 && typeof NS.onPlayerBossHit === 'function') {
      const hpRatio = lostHp / Math.max(1, this.maxHp);
      const meleeBonus = type === 'melee' ? 0.025 : 0;
      const critBonus = critRes.isCrit ? 0.02 : 0;
      const hitstopSec = Math.max(0.035, Math.min(0.135, 0.032 + hpRatio * 0.24 + meleeBonus + critBonus));
      NS.onPlayerBossHit({
        duration: hitstopSec,
        damageTaken: lostHp,
        incomingDmg,
        hpRatio,
        type,
        isCrit: critRes.isCrit,
      });
    }

    return { outcome: 'hit', contactX: this.x, contactY: this.y, attackAngle, damageTaken: lostHp, isBossAttack };
  }

  getSaberExtraSlashAngles(baseAngle) {
    const extraSlash = (this.mainModStats && this.mainModStats.extraProjectiles) || 0;
    if (extraSlash <= 0) return [];
    const offsets = [Math.PI, Math.PI * 0.5, -Math.PI * 0.5];
    const angles = [];
    for (let k = 0; k < extraSlash; k++) {
      if (k < offsets.length) {
        angles.push(baseAngle + offsets[k]);
      } else {
        angles.push(baseAngle + ((k + 1) * Math.PI * 2) / (extraSlash + 1));
      }
    }
    return angles;
  }

  getActiveSaberHitboxes() {
    if (this.boomerangSaber || this.saberState !== 'active') return [];
    const baseBox = {
      x: this.x,
      y: this.y,
      angle: this.saberAngle,
      range: this.saberRange,
      arcAngle: this.saberArcAngle,
      damage: this.getEffectiveSaberDamage(),
      meleeDoubleChancePct: this.meleeDoubleChancePct,
      swingId: this.saberSwingId,
      isSecondSaber: false,
      modStats: this.mainModStats,
    };
    const list = [baseBox];
    const extraAngles = this.getSaberExtraSlashAngles(this.saberAngle);
    for (const a of extraAngles) {
      list.push({ ...baseBox, angle: a });
    }
    // ユニークセイバー「ゼファルクス」：機銃スロット装備時、2本のセイバーで2ヒット攻撃
    if (this.hasDualSaber()) {
      const offBox = {
        x: this.x,
        y: this.y,
        angle: this.saberAngle,
        range: this.saberRange,
        arcAngle: this.saberArcAngle,
        damage: this.getEffectiveDualSaberDamage(),
        meleeDoubleChancePct: this.meleeDoubleChancePct,
        swingId: `${this.saberSwingId}_dual`,
        isSecondSaber: true,
        modStats: this.dualSaberModStats,
      };
      list.push(offBox);
      for (const a of extraAngles) {
        list.push({ ...offBox, angle: a });
      }
    }
    return list;
  }

  getActiveSaberHitbox() {
    const list = this.getActiveSaberHitboxes();
    return list.length > 0 ? list[0] : null;
  }

  consumePendingActions() {
    if (this.pendingActions.length === 0) return [];
    const list = this.pendingActions;
    this.pendingActions = [];
    return list;
  }

  update(dt, input, arenaWidth, arenaHeight, effects) {
    // タイマー減算
    if (this.dodgeCooldownTimer > 0) {
      this.dodgeCooldownTimer = Math.max(0, this.dodgeCooldownTimer - dt);
    }
    if (this.attitudeJetCooldown > 0) this.attitudeJetCooldown = Math.max(0, this.attitudeJetCooldown - dt);
    if (this.uTurnBarrierCooldown > 0) this.uTurnBarrierCooldown = Math.max(0, this.uTurnBarrierCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.evadeProcCooldown > 0) this.evadeProcCooldown = Math.max(0, this.evadeProcCooldown - dt);
    if (this.hurtInvulnTimer > 0) this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.saberCooldownTimer > 0) this.saberCooldownTimer = Math.max(0, this.saberCooldownTimer - dt);
    if (this.parryCooldownTimer > 0) this.parryCooldownTimer = Math.max(0, this.parryCooldownTimer - dt);
    if (this.parryFlashTimer > 0) this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    if (this.meleeParryTimer > 0) this.meleeParryTimer = Math.max(0, this.meleeParryTimer - dt);
    if (this.meleeParryCooldownTimer > 0) this.meleeParryCooldownTimer = Math.max(0, this.meleeParryCooldownTimer - dt);
    if (this.lowEnergyFlashTimer > 0) this.lowEnergyFlashTimer = Math.max(0, this.lowEnergyFlashTimer - dt);
    if (this.energyRegenDelayTimer > 0) {
      this.energyRegenDelayTimer = Math.max(0, this.energyRegenDelayTimer - dt);
    }
    if (this.healCooldownTimer > 0) this.healCooldownTimer = Math.max(0, this.healCooldownTimer - dt);
    if (this.healFlashTimer > 0) this.healFlashTimer = Math.max(0, this.healFlashTimer - dt);
    if (this.repairAutoCooldownTimer > 0) this.repairAutoCooldownTimer = Math.max(0, this.repairAutoCooldownTimer - dt);

    // CL-63-05: 4秒ごとにリペア使用回数が1増加
    if (this.repairAutoGainInterval > 0 && this.hp > 0) {
      if (this.healsRemaining < this.maxHeals) {
        this.repairRegenTimer += dt;
        while (this.repairRegenTimer >= this.repairAutoGainInterval && this.healsRemaining < this.maxHeals) {
          this.repairRegenTimer -= this.repairAutoGainInterval;
          this.healsRemaining += 1;
        }
      } else {
        this.repairRegenTimer = 0;
      }
    }

    // CL-63-05: リペア継続回復（3秒かけて回復）＆ 効果時間タイマー進行
    if (this.repairEffectTimer > 0) {
      this.repairEffectTimer = Math.max(0, this.repairEffectTimer - dt);
      if (this.repairHoTBasePerSec > 0) {
        const curRate = this.repairHoTBasePerSec * this.getEffectiveLifeRecoveryMult();
        this.currentRepairHealPerSec = curRate;
        if (this.hp > 0 && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + curRate * dt);
        }
      }
      if (this.repairEffectTimer <= 0) {
        this.repairHoTBasePerSec = 0;
        this.currentRepairHealPerSec = 0;
      }
    }

    // CL-63-01: リペア使用回数が最大のとき、または現在ライフが40%未満のとき自動使用（クールダウン2秒）
    if (
      this.repairAutoUseEnabled &&
      this.hp > 0 &&
      this.repairAutoCooldownTimer <= 0 &&
      this.healsRemaining > 0 &&
      this.healCooldownTimer <= 0
    ) {
      if (this.healsRemaining >= this.maxHeals || this.hp < this.maxHp * 0.4) {
        if (this.tryHeal(effects, true)) {
          this.repairAutoCooldownTimer = this.repairAutoUseCooldown || 2.0;
        }
      }
    }
    if (this.recentHitRegenTimer > 0) this.recentHitRegenTimer = Math.max(0, this.recentHitRegenTimer - dt);
    if (this.thermalImmuneTextCd > 0) this.thermalImmuneTextCd = Math.max(0, this.thermalImmuneTextCd - dt);
    if (this.enemyAilmentTimer > 0) this.enemyAilmentTimer = Math.max(0, this.enemyAilmentTimer - dt);
    if (this.uberDebuffResistCd > 0) this.uberDebuffResistCd = Math.max(0, this.uberDebuffResistCd - dt);
    if (this.uberCorrosionTimer > 0) {
      this.uberCorrosionTimer = Math.max(0, this.uberCorrosionTimer - dt);
      if (this.uberCorrosionTimer <= 0) {
        this.uberCorrosionDrSubPct = 0;
        this.uberCorrosionGuardSubPct = 0;
      }
    }
    if (this.uberScorchTimer > 0) this.uberScorchTimer = Math.max(0, this.uberScorchTimer - dt);
    if (this.uberSlowTimer > 0) {
      this.uberSlowTimer = Math.max(0, this.uberSlowTimer - dt);
      if (this.uberSlowTimer <= 0) this.uberSlowPct = 0;
    }
    if (this.uberEnLeakTimer > 0) this.uberEnLeakTimer = Math.max(0, this.uberEnLeakTimer - dt);
    if (this.playerTraumaTimer > 0) this.playerTraumaTimer = Math.max(0, this.playerTraumaTimer - dt);
    if (this.playerMagnetTimer > 0) this.playerMagnetTimer = Math.max(0, this.playerMagnetTimer - dt);
    if (this.playerTraumaBuildup > 0) this.playerTraumaBuildup = Math.max(0, this.playerTraumaBuildup - 12 * dt);
    if (this.playerMagnetBuildup > 0) this.playerMagnetBuildup = Math.max(0, this.playerMagnetBuildup - 12 * dt);
    if (this.playerAftershockBuildup > 0) this.playerAftershockBuildup = Math.max(0, this.playerAftershockBuildup - 12 * dt);
    if (this.ailmentDamageBuffTimer > 0) this.ailmentDamageBuffTimer = Math.max(0, this.ailmentDamageBuffTimer - dt);
    if (this.avengerTimer > 0) this.avengerTimer = Math.max(0, this.avengerTimer - dt);
    if (this.overloadTimer > 0) this.overloadTimer = Math.max(0, this.overloadTimer - dt);
    if (this.physCritPenTimer > 0) this.physCritPenTimer = Math.max(0, this.physCritPenTimer - dt);
    if (this.emCritBuffTimer > 0) this.emCritBuffTimer = Math.max(0, this.emCritBuffTimer - dt);
    if (this.expCritBuffTimer > 0) this.expCritBuffTimer = Math.max(0, this.expCritBuffTimer - dt);
    this.timeSinceLastCrit = Math.min(99, (this.timeSinceLastCrit ?? 99) + dt);
    if (this.galeTimer > 0) {
      this.galeTimer = Math.max(0, this.galeTimer - dt);
      if (this.galeTimer <= 0) this._refreshDynamicMeleeStats();
    }

    // CL-30-05: 覇者チャージ（5秒間獲得がないとすべて失う・SM-68共鳴対応）
    if (this.championCharges > 0) {
      this.championChargeTimer -= dt;
      if (this.championChargeTimer <= 0) {
        this._loseCharge('champion', effects);
      }
    }

    // SM-11 (スターゲイザー): トリガーハッピースタック（持続時間4秒・個別管理）
    if (Array.isArray(this.triggerHappyTimers) && this.triggerHappyTimers.length > 0) {
      let writeIdx = 0;
      for (let i = 0; i < this.triggerHappyTimers.length; i++) {
        const nextT = this.triggerHappyTimers[i] - dt;
        if (nextT > 0) {
          this.triggerHappyTimers[writeIdx++] = nextT;
        }
      }
      this.triggerHappyTimers.length = writeIdx;
    }

    // CL-42-02: ブレイク時1秒エネルギー回復バフ
    if (this.breakRegenTimer > 0) {
      const step = Math.min(dt, this.breakRegenTimer);
      this.breakRegenTimer = Math.max(0, this.breakRegenTimer - dt);
      this.restoreEnergy(this.breakRegenRate * step);
    }

    // サブ装備のリロード＆連射タイマー更新
    this._updateSubWeapon(dt, effects);

    // 回復アイテム使用（Rキー）
    if (input.healPressed) {
      this.tryHeal(effects);
    }

    // 照準
    if (this.dodgeTimer <= 0 && this.guardBreakTimer <= 0) {
      const aimX = input.aimX !== undefined ? input.aimX : input.mouseX;
      const aimY = input.aimY !== undefined ? input.aimY : input.mouseY;
      this.angle = Math.atan2(aimY - this.y, aimX - this.x);
    }

    // ガードブレイク硬直
    if (this.guardBreakTimer > 0) {
      this.guardBreakTimer = Math.max(0, this.guardBreakTimer - dt);
      this.isGuarding = false;
      this.parryTimer = 0;
      this.beamActive = false;
      this.vx *= Math.pow(0.85, dt * 60);
      this.vy *= Math.pow(0.85, dt * 60);
      this._moveAndClamp(dt, arenaWidth, arenaHeight);
      return;
    }

    // 移動入力正規化
    let moveX = input.moveX;
    let moveY = input.moveY;
    const moveLen = Math.hypot(moveX, moveY);
    if (moveLen > 0) {
      moveX /= moveLen;
      moveY /= moveLen;
    }

    // ---- 回避（Space：無敵時間中の重ね掛けは不可にして無限無敵ループを防止 / ユニーク「不動炉心・無限循環」時は回避不可） ----
    if (input.dodgePressed && this.cannotDodge) {
      if (effects && this.lowEnergyFlashTimer <= 0) {
        this.lowEnergyFlashTimer = 0.25;
        effects.spawnFloatingText(this.x, this.y - 34, 'NO DODGE', '#fbbf24', 0.85, 0.42);
      }
    } else if (input.dodgePressed && this.dodgeTimer <= 0 && this.dodgeCooldownTimer <= 0 && this.invulnTimer <= 0) {
      if (this.canAffordEnergy(this.dodgeCost)) {
        this.consumeEnergy(this.dodgeCost, effects, true);
        this.dodgeTimer = this.dodgeDuration || PLAYER_CONFIG.dodgeDuration;
        this.dodgeInvulnDuration = Math.min(this.dodgeTimer, this.getEffectiveDodgeInvuln());
        this.invulnTimer = this.dodgeInvulnDuration;
        this.dodgeCooldownTimer = this.dodgeCooldown;
        this.afterimageTimer = 0;
        this.dodgeBoostTrailTimer = 0;

        this.isGuarding = false;
        this.parryTimer = 0;
        this.saberState = 'idle';
        this.beamActive = false;
        this.chargeNovaChanneling = false;
        this.chargeNovaTime = 0;
        this.breakAssaultWindup = 0;

        if (moveLen > 0) {
          this.dodgeDirX = moveX;
          this.dodgeDirY = moveY;
        } else {
          this.dodgeDirX = Math.cos(this.angle);
          this.dodgeDirY = Math.sin(this.angle);
        }
        // CL-57-04: 回避を行った時、すべての状態異常を解除する
        if (this.skillStats && this.skillStats.dodgeCleansesAilments) {
          const hadAil =
            this.enemyAilmentTimer > 0 ||
            (this.playerAilmentBuildup || 0) > 0 ||
            this.uberCorrosionTimer > 0 ||
            this.uberScorchTimer > 0 ||
            this.uberSlowTimer > 0 ||
            this.uberEnLeakTimer > 0 ||
            this.playerTraumaTimer > 0 ||
            this.playerMagnetTimer > 0 ||
            this.playerTraumaBuildup > 0 ||
            this.playerMagnetBuildup > 0 ||
            this.playerAftershockBuildup > 0;
          this.enemyAilmentTimer = 0;
          this.playerAilmentBuildup = 0;
          this.uberCorrosionTimer = 0;
          this.uberCorrosionDrSubPct = 0;
          this.uberCorrosionGuardSubPct = 0;
          this.uberScorchTimer = 0;
          this.uberSlowTimer = 0;
          this.uberSlowPct = 0;
          this.uberEnLeakTimer = 0;
          this.playerTraumaTimer = 0;
          this.playerTraumaBuildup = 0;
          this.playerMagnetTimer = 0;
          this.playerMagnetBuildup = 0;
          this.playerAftershockBuildup = 0;
          if (hadAil && effects) {
            effects.spawnFloatingText(this.x, this.y - 42, 'CLEANSED', '#34d399', 0.95, 0.55);
          }
        }
        // ユニーク翼「虚空見切りの翼」: 回避時、敵の攻撃を回避したと見なされる
        if (this.skillStats && this.skillStats.dodgeCountsAsEvade) {
          this._triggerOnAttackEvaded(effects, true);
        }
        // CL-57-03: 回避を行った時、元いた場所にミラージュを4秒間出現させる（最大2）
        if (this.skillStats && this.skillStats.dodgeSpawnsMirage) {
          this.pendingActions.push({
            kind: 'spawn_mirage',
            x: this.x,
            y: this.y,
            angle: this.angle,
          });
        }
        // CL-57-01: 回避を行った時、セイバー装備中なら無消費で最も近い敵へ近接攻撃
        if (this.skillStats && this.skillStats.dodgeTriggersSaber && !this.dualGunOnly && !this.isHeatWeaponEquipped()) {
          this.pendingActions.push({
            kind: 'dodge_saber_attack',
            x: this.x,
            y: this.y,
          });
        }
        const dodgeMoveAngle = Math.atan2(this.dodgeDirY, this.dodgeDirX);
        effects.playDodge(this.x, this.y, this.radius, this.angle, dodgeMoveAngle, this._getDodgeBoostColor());
      } else {
        this.triggerLowEnergyFeedback(effects);
      }
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      this.vx = this.dodgeDirX * this.dodgeSpeed;
      this.vy = this.dodgeDirY * this.dodgeSpeed;
      const dodgeMoveAngle = Math.atan2(this.dodgeDirY, this.dodgeDirX);
      const boostCol = this._getDodgeBoostColor();
      this.dodgeBoostTrailTimer -= dt;
      if (this.dodgeBoostTrailTimer <= 0) {
        this.dodgeBoostTrailTimer = 0.022;
        if (typeof effects.spawnDodgeBoostTrail === 'function') {
          effects.spawnDodgeBoostTrail(this.x, this.y, dodgeMoveAngle, boostCol);
        }
      }
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = PLAYER_CONFIG.dodgeAfterimageInterval;
        const afterColor = this.invulnTimer > 0 ? '#9ca3af' : boostCol;
        effects.spawnAfterimage(this.x, this.y, this.radius, this.angle, afterColor, 0.19);
      }
      this._moveAndClamp(dt, arenaWidth, arenaHeight);
      return;
    }

    // ---- CL-58-01: ブレイク突撃溜め進行 ----
    if (this.breakAssaultWindup > 0) {
      this.breakAssaultWindup = Math.max(0, this.breakAssaultWindup - dt);
      if (this.breakAssaultWindup <= 0) {
        if (!this.bloodMagic) {
          this.energy = 0;
          this.energyRegenDelayTimer = PLAYER_CONFIG.energyRegenDelay;
        } else {
          this._spendLifeForCost(this.saberCost, effects);
        }
        this.pendingActions.push({
          kind: 'break_assault',
          x: this.x,
          y: this.y,
          baseDamage: this.getEffectiveSaberDamage(),
        });
      }
    }

    // ---- シールド／弾き（右クリック：CL-60-04 シールド使用不可時は無効） ----
    if (this.noShieldAllowed) {
      this.shieldHeld = false;
      this.parryTimer = 0;
      this.isGuarding = false;
    } else {
      if (input.shieldPressed) {
        if (!this.guardWhileChanneling) {
          this.beamActive = false;
          this.chargeNovaChanneling = false;
          this.chargeNovaTime = 0;
        }
        if (this.saberState !== 'active') {
          this.saberState = 'idle';
        }
        if (this.parryTimer <= 0 && this.parryCooldownTimer <= 0 && this.saberState === 'idle') {
          this.parryTimer = this.parryWindow;
          this.parryCooldownTimer = this.parryWindow + this.parryCooldown;
          this.isGuarding = false;
        }
      }

      this.shieldHeld = input.shieldHeld;

      if (this.parryTimer > 0) {
        this.parryTimer = Math.max(0, this.parryTimer - dt);
        if (
          this.parryTimer <= 0 &&
          this.shieldHeld &&
          !this.noNormalBlock &&
          this.saberState === 'idle' &&
          (this.bloodMagic ? this.hp > 2 : this.energy > 0)
        ) {
          this.isGuarding = true;
        }
      } else if (this.shieldHeld && !this.noNormalBlock && this.saberState === 'idle') {
        if (this.bloodMagic ? this.hp > 2 : this.energy > 0) {
          this.isGuarding = true;
        } else {
          this.isGuarding = false;
        }
      } else {
        this.isGuarding = false;
      }

      // 通常防御の継続消費（手動シールド展開時のみ消費、チャネリング自動防御では継続消費しない）
      if (this.isGuarding && this.isNormalGuarding()) {
        this.consumeEnergy(this.guardDrainPerSec * dt, null, false);
        if (!this.bloodMagic && this.energy <= 0) {
          this.triggerGuardBreak(effects);
          return;
        }
      }
    }

    // ---- メイン攻撃：SM-67（機銃以外装備不可）時は無効 ／ 熱武器 vs チャージノヴァ vs セイバー ----
    if (this.dualGunOnly) {
      this.beamActive = false;
      this.chargeNovaChanneling = false;
      this.chargeNovaTime = 0;
      this.saberState = 'idle';
      this.incineratorStacks = 0;
      this.incineratorTimer = 0;
    } else if (this.isHeatWeaponEquipped()) {
      const spec = this.equippedMainWeapon;
      const wantBeam = Boolean(input.saberHeld || input.saberPressed) && (!this.isShieldActive() || this.guardWhileChanneling);
      if (wantBeam) {
        const modCostMult =
          Math.max(0.1, (this.mainModStats && this.mainModStats.energyCostMore) || 1) *
          Math.max(0.1, (this.mainModStats && this.mainModStats.heatEnergyCostMore) || 1);
        const localCostMult = 1 + (spec.localHeatEnergyCostIncPct || 0) / 100;
        const heatCostPerSec = evalB(spec.energyCostPerSec || 24, this.skillStats?.heatEnergyCost, 0) * localCostMult;
        const incinBonus =
          this.incineratorStacks > 0 && typeof NS.getIncineratorBonus === 'function'
            ? NS.getIncineratorBonus(this.incineratorStacks)
            : { costMult: 1 };
        const incinCostMult = incinBonus.costMult;
        // SM-64(血の代償)＋SM-69(焼却者)同時取得時：高最大ライフでも燃費悪化デメリットが消えないよう最大ライフ比の下限コストを適用
        const effectiveHeatCostPerSec =
          this.bloodMagic && (this.incineratorKeystone || this.heatCritGrantsIncinerator)
            ? Math.max(heatCostPerSec, this.maxHp * (heatCostPerSec / 100) * 0.35)
            : heatCostPerSec;
        const drainStep = effectiveHeatCostPerSec * modCostMult * incinCostMult * dt;
        const startCost =
          evalB(spec.minEnergyToStart || 6, this.skillStats?.heatEnergyCost, 0) *
          localCostMult *
          modCostMult *
          incinCostMult;
        const canStart = this.beamActive
          ? this.canAffordEnergy(Math.max(0.15, drainStep))
          : this.canAffordEnergy(startCost);
        if (canStart) {
          this.isGuarding = false;
          this.beamActive = true;
          this.beamAngle = this.angle;
          this.beamPulse += dt * 26;
          this.consumeEnergy(drainStep, null, false);
          // SM-69 焼却者：熱武器を継続使用すると1.0秒ごとに焼却者スタックを獲得
          if (this.incineratorKeystone) {
            this.incineratorTimer += dt;
            while (this.incineratorTimer >= 1.0) {
              this.incineratorTimer -= 1.0;
              this.incineratorStacks += 1;
            }
          }
          if (effects && effects.audio && typeof effects.audio.playBeamHum === 'function') {
            effects.audio.playBeamHum();
          }
          if ((!this.bloodMagic && this.energy <= 0.1) || (this.bloodMagic && this.hp <= Math.max(2, drainStep + 1))) {
            this.beamActive = false;
            this.incineratorStacks = 0;
            this.incineratorTimer = 0;
            this.triggerLowEnergyFeedback(effects);
          }
        } else {
          if (input.saberPressed && !this.beamActive) {
            this.triggerLowEnergyFeedback(effects);
          }
          this.beamActive = false;
          if (!this.heatCritGrantsIncinerator) {
            this.incineratorStacks = 0;
            this.incineratorTimer = 0;
          }
        }
      } else {
        this.beamActive = false;
        if (!this.heatCritGrantsIncinerator) {
          this.incineratorStacks = 0;
          this.incineratorTimer = 0;
        }
      }
    } else if (this.chargeNovaMelee) {
      // CL-59-01: チャージノヴァ（長押しチャネリング → 離して円形範囲ダメージ、2秒で最大）
      const holding = Boolean(input.saberHeld || input.saberPressed);
      if (holding && (!this.isParrying() || this.meleeCanParry)) {
        if (!this.chargeNovaChanneling) {
          if (this.saberCooldownTimer <= 0 && !this.isGuarding) {
            if (this.canAffordEnergy(this.saberCost)) {
              const meleeFree =
                this.meleeFreeEnergyChancePct > 0 && Math.random() * 100 < this.meleeFreeEnergyChancePct;
              if (meleeFree) {
                if (effects) effects.spawnFloatingText(this.x, this.y - 30, 'FREE', '#8cfaff', 0.85, 0.42);
              } else {
                this.consumeEnergy(this.saberCost, effects, true);
              }
              this.isGuarding = false;
              this.chargeNovaChanneling = true;
              this.chargeNovaTime = 0;
              this.saberSwingId += 1;
              this.currentSwingHitAny = false;
              if (this.skillStats && this.skillStats.ammoOnMeleePct > 0) {
                this.generateSubAmmoByRatio(this.skillStats.ammoOnMeleePct, effects);
              }
            } else if (input.saberPressed) {
              this.triggerLowEnergyFeedback(effects);
            }
          }
        } else {
          this.chargeNovaTime = Math.min(2.0, this.chargeNovaTime + dt * Math.max(0.25, this.meleeSpeedMult || 1));
        }
      } else if (this.chargeNovaChanneling) {
        const ratio = Math.min(1, Math.max(0, this.chargeNovaTime / 2.0));
        const rangeScale = this.saberRange / Math.max(1, PLAYER_CONFIG.saberRange);
        const areaScale = this.getEffectiveAllAreaMult() * ((this.mainModStats && this.mainModStats.areaMore) || 1);
        const radius = (48 + 212 * ratio) * Math.max(0.5, (rangeScale + areaScale) * 0.5);
        this.chargeNovaChanneling = false;
        this.chargeNovaTime = 0;
        this.saberCooldownTimer = Math.max(0.18, this.saberCooldown);
        if (this.meleeCanParry && this.meleeParryTimer <= 0 && this.meleeParryCooldownTimer <= 0) {
          const mpDur = Math.min(this.parryWindow, 0.22);
          this.meleeParryTimer = mpDur;
          this.meleeParryCooldownTimer = mpDur + this.parryCooldown;
        }
        this.pendingActions.push({
          kind: 'charge_nova',
          x: this.x,
          y: this.y,
          ratio,
          radius,
          baseDamage: this.getEffectiveSaberDamage(),
        });
        if (this.meleeSpawnsShadows) {
          this.pendingActions.push({
            kind: 'shadow_slash',
            x: this.x,
            y: this.y,
            damage: this.getEffectiveSaberDamage(),
          });
        }
      }
    } else if (
      (input.saberPressed || (input.saberHeld && !this.isGuarding)) &&
      this.saberState === 'idle' &&
      this.saberCooldownTimer <= 0 &&
      this.breakAssaultWindup <= 0 &&
      (!this.isParrying() || this.meleeCanParry)
    ) {
      if (this.canAffordEnergy(this.saberCost)) {
        // CL-58-01: 画面内にブレイクしている敵がいる場合、わずかな溜めの後に全EN消費して順次突撃（通常近接攻撃は行わない）
        if (this.breakAssaultMelee && typeof NS.hasAnyBrokenEnemy === 'function' && NS.hasAnyBrokenEnemy()) {
          this.isGuarding = false;
          this.saberAngle = this.angle;
          this.saberSwingId += 1;
          this.currentSwingHitAny = false;
          this.breakAssaultWindup = 0.16;
          this.saberCooldownTimer = Math.max(0.4, this.saberCooldown);
          if (this.skillStats && this.skillStats.ammoOnMeleePct > 0) {
            this.generateSubAmmoByRatio(this.skillStats.ammoOnMeleePct, effects);
          }
          if (this.meleeCanParry && this.meleeParryTimer <= 0 && this.meleeParryCooldownTimer <= 0) {
            const mpDur = Math.min(this.parryWindow, 0.22);
            this.meleeParryTimer = mpDur;
            this.meleeParryCooldownTimer = mpDur + this.parryCooldown;
          }
          if (effects) {
            effects.spawnFloatingText(this.x, this.y - 42, 'BREAK CHARGE', '#ffe066', 0.95, 0.28);
          }
        } else {
          // CL-32-03: 近接攻撃時、25%の確率でエネルギーを消費しない
          const meleeFree =
            this.meleeFreeEnergyChancePct > 0 && Math.random() * 100 < this.meleeFreeEnergyChancePct;
          if (meleeFree) {
            if (effects) effects.spawnFloatingText(this.x, this.y - 30, 'FREE', '#8cfaff', 0.85, 0.42);
          } else {
            this.consumeEnergy(this.saberCost, effects, true);
          }
          this.isGuarding = false;
          this.saberAngle = this.angle;
          this.saberSwingDir *= -1;
          this.saberSwingId += 1;
          this.currentSwingHitAny = false;

          // CL-15: 近接攻撃時、最大マガジンのX%に等しい数の弾丸を生成
          if (this.skillStats && this.skillStats.ammoOnMeleePct > 0) {
            this.generateSubAmmoByRatio(this.skillStats.ammoOnMeleePct, effects);
          }

          // CL-60-04: 近接攻撃でパリィ可能（無限近接パリィ防止のためクールダウン適用）
          if (this.meleeCanParry && this.meleeParryTimer <= 0 && this.meleeParryCooldownTimer <= 0) {
            const mpDur = Math.min(this.parryWindow, Math.max(0.10, this.saberStartup + this.saberActive));
            this.meleeParryTimer = mpDur;
            this.meleeParryCooldownTimer = mpDur + this.parryCooldown;
          }

          // CL-60-06: 近接攻撃時、範囲内の敵2体の背後にシャドウが出現し同時近接攻撃
          if (this.meleeSpawnsShadows) {
            this.pendingActions.push({
              kind: 'shadow_slash',
              x: this.x,
              y: this.y,
              damage: this.getEffectiveSaberDamage(),
            });
          }

          if (this.boomerangSaber) {
            // SM-66: ブーメラン投擲セイバー（攻撃速度補正を素直に反映し、高連射へ対応）
            this.saberCooldownTimer = Math.max(0.06, this.saberCooldown * 0.85);
            const count = 1 + ((this.mainModStats && this.mainModStats.extraProjectiles) || 0);
            const isGoldSaber = Boolean(this.goldVisualParts && this.goldVisualParts.saber);
            for (let k = 0; k < count; k++) {
              const fan = count > 1 ? (k - (count - 1) / 2) * 0.22 : 0;
              this.pendingActions.push({
                kind: 'boomerang_saber',
                x: this.x,
                y: this.y,
                angle: this.angle + fan,
                damage: this.getEffectiveSaberDamage(),
                maxDist: this.saberRange * 2.5,
                speedMult: this.meleeSpeedMult,
                isGold: isGoldSaber,
              });
            }
            if (this.hasDualSaber()) {
              const dualDmg = this.getEffectiveDualSaberDamage();
              for (let k = 0; k < count; k++) {
                const fan = count > 1 ? (k - (count - 1) / 2) * 0.22 : 0;
                this.pendingActions.push({
                  kind: 'boomerang_saber',
                  x: this.x,
                  y: this.y,
                  angle: this.angle + fan + 0.08,
                  damage: dualDmg,
                  maxDist: this.saberRange * 2.5,
                  speedMult: this.meleeSpeedMult,
                  isGold: true,
                });
              }
            }
            effects.audio.playSaberSwing();
          } else {
            this.saberState = 'startup';
            this.saberTimer = this.saberStartup;
            this.saberCooldownTimer = this.saberCooldown;
          }
        }
      } else if (input.saberPressed) {
        this.triggerLowEnergyFeedback(effects);
      }
    }

    // セイバーステート進行
    if (this.saberState !== 'idle') {
      this.saberTimer -= dt;
      if (this.saberState === 'startup' && this.saberTimer <= 0) {
        this.saberState = 'active';
        this.saberTimer = this.saberActive;
        this.saberAngle = this.angle;
        const isGoldSaber = Boolean(this.goldVisualParts && this.goldVisualParts.saber);
        const slashCol = isGoldSaber ? '#fbbf24' : '#6ef7ff';
        effects.playSaberSwing(
          this.x,
          this.y,
          this.saberAngle,
          this.saberArcAngle,
          this.saberRange,
          this.saberSwingDir,
          slashCol
        );
        // ゼファルクス二刀流：2本目の逆軌道黄金斬撃アークを重ねて描画！
        if (this.hasDualSaber()) {
          effects.spawnSlashArc(
            this.x,
            this.y,
            this.saberAngle,
            this.saberArcAngle,
            this.saberRange * 1.03,
            '#fde047',
            0.18,
            -this.saberSwingDir,
            false
          );
        }
        // CL-53-04: ライフ最大時、セイバーから光波が発射される（角度=近接攻撃角度・射程=中程度×近接射程スケール）
        if (this.fullHpLightWave && this.hp >= this.maxHp - 0.5) {
          const rangeScale = this.saberRange / Math.max(1, PLAYER_CONFIG.saberRange);
          this.pendingActions.push({
            kind: 'light_wave',
            x: this.x,
            y: this.y,
            angle: this.saberAngle,
            arcAngle: this.saberArcAngle,
            damage: this.getEffectiveSaberDamage() * 0.5,
            range: 260 * rangeScale,
            isGold: isGoldSaber,
          });
        }
        // MODマルチショット：セイバー装備時は背後（複数装着時は全周囲）にもう1つ斬撃を発生
        const extraAngles = this.getSaberExtraSlashAngles(this.saberAngle);
        for (let k = 0; k < extraAngles.length; k++) {
          effects.spawnSlashArc(
            this.x,
            this.y,
            extraAngles[k],
            this.saberArcAngle,
            this.saberRange,
            slashCol,
            0.16,
            k % 2 === 0 ? -this.saberSwingDir : this.saberSwingDir,
            false
          );
        }
      } else if (this.saberState === 'active' && this.saberTimer <= 0) {
        // 空振り時は連続ヒット数をリセット
        if (!this.currentSwingHitAny) {
          this.meleeHitStreak = 0;
        }
        this.saberState = 'recovery';
        this.saberTimer = this.saberRecovery;
      } else if (this.saberState === 'recovery' && this.saberTimer <= 0) {
        this.saberState = 'idle';
      }
    }

    // ---- 移動速度計算 ----
    let speed = this.getEffectiveMoveSpeed();
    if (this.breakAssaultWindup > 0) {
      speed *= 0.25;
    } else if (this.chargeNovaChanneling) {
      speed *= 0.5;
    } else if (this.isNormalGuarding()) {
      speed *= PLAYER_CONFIG.guardMoveMultiplier;
    } else if (this.beamActive) {
      speed *= 0.78;
    } else if (this.saberState === 'active') {
      speed *= 0.72;
    }
    this.vx = moveX * speed;
    this.vy = moveY * speed;
    // 急反転時の姿勢制御スラスター噴射（110度以上の急切り返しを検知）
    if (moveLen > 0) {
      if (this.attitudeJetCooldown <= 0 && (this.prevMoveX !== 0 || this.prevMoveY !== 0)) {
        const dot = moveX * this.prevMoveX + moveY * this.prevMoveY;
        if (dot < -0.35) {
          const jetAngle = Math.atan2(this.prevMoveY, this.prevMoveX);
          if (effects && typeof effects.spawnAttitudeJet === 'function') {
            effects.spawnAttitudeJet(this.x, this.y, jetAngle, this._getDodgeBoostColor());
          }
          // ユニーク翼「アエギスヴェール」：Uターン時、パリィ判定を持つ短い弧のバリアを2秒間設置（CD 3秒）
          if (this.skillStats && this.skillStats.uTurnParryBarrier && this.uTurnBarrierCooldown <= 0) {
            this.uTurnBarrierCooldown = 3.0;
            this.pendingActions.push({
              kind: 'spawn_parry_barrier',
              x: this.x,
              y: this.y,
              angle: this.angle,
              duration: 2.0,
            });
          }
          this.attitudeJetCooldown = 0.26;
        }
      }
      this.prevMoveX = moveX;
      this.prevMoveY = moveY;
    } else {
      this.prevMoveX *= 0.85;
      this.prevMoveY *= 0.85;
      if (Math.hypot(this.prevMoveX, this.prevMoveY) < 0.2) {
        this.prevMoveX = 0;
        this.prevMoveY = 0;
      }
    }
    this._moveAndClamp(dt, arenaWidth, arenaHeight);

    // ---- エネルギー自動回復（血の代償時・ビーム照射中・チャージノヴァ中・手動防御中は通常回復しない）＆ HP自然回復 ----
    const enLeakMult = !this.immuneToAilmentEffects && this.uberEnLeakTimer > 0 ? 0.2 : 1;
    if (
      !this.bloodMagic &&
      !(this.isGuarding && this.isNormalGuarding()) &&
      !this.beamActive &&
      !this.chargeNovaChanneling &&
      this.energyRegenDelayTimer <= 0 &&
      this.energy < this.maxEnergy
    ) {
      this.energy = Math.min(this.maxEnergy, this.energy + this.energyRegenRate * enLeakMult * dt);
    }
    // CL-60-05 / CL-79 / CL-71-03 / CL-72-03 / SM-207: 毎秒最大エネルギーのX%を自動回復
    if (!this.bloodMagic && this.energy < this.maxEnergy) {
      const s = this.skillStats;
      const totalEnPct =
        (this.energyRegenPctPerSec || 0) +
        (this.masterCharges > 0 && s?.masterChargeEnRegenPctPerSec > 0
          ? this.masterCharges * s.masterChargeEnRegenPctPerSec
          : 0) +
        (this.ironCharges > 0 && s?.ironChargeEnRegenPctPerSec > 0
          ? this.ironCharges * s.ironChargeEnRegenPctPerSec
          : 0) +
        (this.emCritBuffTimer > 0 && s?.emCritEnRegenPct > 0 ? s.emCritEnRegenPct : 0);
      if (totalEnPct > 0) {
        this.energy = Math.min(this.maxEnergy, this.energy + this.maxEnergy * (totalEnPct / 100) * enLeakMult * dt);
      }
    }
    // ライフ自動回復（固定回復 + 最大ライフ%自動回復 + 鉄人チャージ回復 + 被弾後回復 × ライフ回復量乗算）
    if (this.hp > 0 && this.hp < this.maxHp) {
      const s = this.skillStats;
      let pctPerSec = this.lifeRegenPctPerSec;
      if (this.ironCharges > 0 && s?.ironChargeRegenPctPerSec > 0) {
        pctPerSec += this.ironCharges * s.ironChargeRegenPctPerSec;
      }
      if (this.recentHitRegenTimer > 0 && s?.recentHitRegenPctPerSec > 0) {
        pctPerSec += s.recentHitRegenPctPerSec;
      }
      const totalRegen = (this.hpRegenPerSec + this.maxHp * (pctPerSec / 100)) * this.getEffectiveLifeRecoveryMult();
      if (totalRegen > 0) {
        this.hp = Math.min(this.maxHp, this.hp + totalRegen * dt);
      }
    }
    // CL-62-03: ヒット被弾時の軽減前ダメージ回収（2秒かけて回復・ライフ回復量乗算反映）
    if (this.recoupTicks.length > 0) {
      let recoupRateSum = 0;
      for (let i = this.recoupTicks.length - 1; i >= 0; i--) {
        const tk = this.recoupTicks[i];
        const step = Math.min(dt, tk.remaining);
        recoupRateSum += tk.ratePerSec * (step / Math.max(0.0001, dt));
        tk.remaining -= dt;
        if (tk.remaining <= 0) this.recoupTicks.splice(i, 1);
      }
      if (recoupRateSum > 0 && this.hp > 0 && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + recoupRateSum * this.getEffectiveLifeRecoveryMult() * dt);
      }
    }
  }

  _updateSubWeapon(dt, effects = null) {
    if (this.noGunAllowed) return;
    this._updateSubWeaponSlot(1, dt, effects);
    if (this.dualGunOnly && this.equippedWeapon2) {
      this._updateSubWeaponSlot(2, dt, effects);
    }
  }

  _updateSubWeaponSlot(slot, dt, effects = null) {
    const isSlot2 = slot === 2;
    const eq = isSlot2 ? this.equippedWeapon2 : this.equippedWeapon;
    const modStats = isSlot2 ? this.subModStats2 : this.subModStats;
    if (!eq || this.hp <= 0) return;

    const maxMag = this.getEffectiveMaxMagazine(eq, modStats);
    if (isSlot2) this.sub2MaxAmmo = maxMag;
    else this.subMaxAmmo = maxMag;

    let remDt = dt;
    if (isSlot2) {
      if (this.sub2ReloadTimer > 0) {
        this.sub2ReloadTimer -= remDt;
        if (this.sub2ReloadTimer > 0) return;
        remDt = Math.min(dt, -this.sub2ReloadTimer);
        this.sub2ReloadTimer = 0;
        if (maxMag > 0) {
          this.sub2Ammo = maxMag;
          if (effects?.audio?.playReloadDone) effects.audio.playReloadDone();
        }
      }
      // クールダウンは余剰時間（負値）を1フレーム分まで持ち越し、60発/秒の壁を撤廃
      this.sub2FireCooldown = Math.max(-dt, this.sub2FireCooldown - remDt);
    } else {
      if (this.subReloadTimer > 0) {
        this.subReloadTimer -= remDt;
        if (this.subReloadTimer > 0) return;
        remDt = Math.min(dt, -this.subReloadTimer);
        this.subReloadTimer = 0;
        if (maxMag > 0) {
          this.subAmmo = maxMag;
          if (effects?.audio?.playReloadDone) effects.audio.playReloadDone();
        }
      }
      this.subFireCooldown = Math.max(-dt, this.subFireCooldown - remDt);
    }

    if (this.guardBreakTimer > 0) return;
    const cd = isSlot2 ? this.sub2FireCooldown : this.subFireCooldown;
    if (cd > 0) return;
    const curAmmo = isSlot2 ? this.sub2Ammo : this.subAmmo;
    if (maxMag > 0 && curAmmo <= 0) {
      this.startSubReload(effects, slot);
      return;
    }

    const gunSpdMult = this.getEffectiveGunSpeedMult(modStats);

    // 機銃カテゴリ（ライフル・ミサイル・パルス）はすべて自動発射
    if (eq.id === 'rifle') {
      // ライフルは最も近い敵を自動狙撃（敵不在時は弾消費しないようmain側で判定）
      this.pendingActions.push({
        kind: 'fire_gun',
        slot,
        x: this.x,
        y: this.y,
        angle: this.angle,
        config: eq,
        modStats,
        fireCooldown: eq.fireInterval / gunSpdMult,
      });
    } else if (eq.id === 'missile_pod') {
      this.pendingActions.push({
        kind: 'fire_missile_pod',
        slot,
        auto: true,
        x: this.x,
        y: this.y,
        angle: this.angle,
        config: eq,
        modStats,
        fireCooldown: (eq.fireInterval || 0.35) / gunSpdMult,
      });
    } else if (eq.id === 'pulse_emitter') {
      this.pendingActions.push({
        kind: 'fire_pulse',
        slot,
        auto: true,
        x: this.x,
        y: this.y,
        config: eq,
        modStats,
        fireCooldown: (eq.fireInterval || 0.55) / gunSpdMult,
      });
    }
  }

  applyKnockback(vx, vy) {
    this.knockbackVx = vx;
    this.knockbackVy = vy;
  }

  _moveAndClamp(dt, arenaWidth, arenaHeight) {
    this.x += (this.vx + this.knockbackVx) * dt;
    this.y += (this.vy + this.knockbackVy) * dt;
    if (this.knockbackVx !== 0 || this.knockbackVy !== 0) {
      const damp = Math.exp(-10.5 * dt);
      this.knockbackVx *= damp;
      this.knockbackVy *= damp;
      if (Math.hypot(this.knockbackVx, this.knockbackVy) < 6) {
        this.knockbackVx = 0;
        this.knockbackVy = 0;
      }
    }
    const pad = this.radius + 14;
    this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
    this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
  }

  draw(ctx, dangerInfo = null) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.guardBreakTimer > 0) {
      const wobble = Math.sin(this.guardBreakTimer * 55) * 3;
      ctx.translate(wobble, 0);
      ctx.strokeStyle = 'rgba(255, 107, 74, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // ---- 達人チャージオーブ表示 ----
    if (this.masterCharges > 0) {
      const t = performance.now() * 0.004;
      for (let i = 0; i < this.masterCharges; i++) {
        const a = t + (i / this.masterCharges) * Math.PI * 2;
        const ox = Math.cos(a) * (this.radius + 13);
        const oy = Math.sin(a) * (this.radius + 13);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#ffe066';
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, oy, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // ---- CL-63-02: リペア大型熱エリア（自機周囲オーラ）描画 ----
    const repairHeatArea = this.getActiveRepairHeatArea();
    if (repairHeatArea) {
      const pulse = 0.85 + 0.15 * Math.sin(performance.now() * 0.015);
      const r = repairHeatArea.radius;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 102, 32, ${0.14 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 184, 64, ${0.72 * pulse})`;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = `rgba(255, 92, 36, ${0.42 * pulse})`;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // ---- チャージノヴァ チャネリング範囲＆ゲージ描画（CL-59-01） ----
    if (this.chargeNovaChanneling) {
      const ratio = Math.min(1, Math.max(0, this.chargeNovaTime / 2.0));
      const rangeScale = this.saberRange / Math.max(1, PLAYER_CONFIG.saberRange);
      const areaScale = this.getEffectiveAllAreaMult() * ((this.mainModStats && this.mainModStats.areaMore) || 1);
      const previewR = (48 + 212 * ratio) * Math.max(0.5, (rangeScale + areaScale) * 0.5);
      const pulse = 0.8 + 0.2 * Math.sin(performance.now() * 0.018);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = ratio >= 0.99 ? `rgba(255, 196, 72, ${0.18 * pulse})` : `rgba(255, 138, 61, ${0.12 * pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, previewR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ratio >= 0.99 ? '#ffe066' : 'rgba(255, 168, 72, 0.85)';
      ctx.lineWidth = ratio >= 0.99 ? 3.5 : 2.2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, previewR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // チャージ進捗リング
      ctx.strokeStyle = ratio >= 0.99 ? '#ffffff' : '#ffaa44';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.restore();
    }

    // ---- ブレイク突撃溜めオーラ（CL-58-01） ----
    if (this.breakAssaultWindup > 0) {
      const p = 1 - Math.min(1, this.breakAssaultWindup / 0.16);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 26 * (1 - p) + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 102, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ---- シールド描画（シールド角度・シールド直径/厚み・360°全方向・チャネリング防御対応） ----
    const showChannelGuard = this.guardWhileChanneling && this.isChanneling() && !this.noNormalBlock;
    const showShieldArc = (!this.noShieldAllowed && (this.isParrying() || this.isNormalGuarding())) || showChannelGuard;
    if (showShieldArc) {
      const fullCircle = showChannelGuard || this.fullCircleShield || this.shieldArcAngle >= Math.PI * 1.99;
      const half = this.shieldArcAngle * 0.5;
      const startA = fullCircle ? 0 : this.angle - half;
      const endA = fullCircle ? Math.PI * 2 : this.angle + half;
      const r = this.shieldDrawRadius || PLAYER_CONFIG.shieldDrawRadius;
      const extraThick = Math.max(0, r - PLAYER_CONFIG.shieldDrawRadius);
      const bandCenterR = r - extraThick * 0.36;
      const innerR = Math.max(this.radius + 5, r - extraThick * 0.72);
      const parrying = this.isParrying();

      // ファセット多角形シールド用パスヘルパー（丸弧ではなく角張った直線パネル）
      const traceFacetArc = (rad, a0, a1, segs = 6, closeToCenter = false) => {
        ctx.beginPath();
        if (closeToCenter) ctx.moveTo(0, 0);
        for (let i = 0; i <= segs; i++) {
          const a = a0 + ((a1 - a0) * i) / segs;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0 && !closeToCenter) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        if (closeToCenter || fullCircle) ctx.closePath();
      };
      const shieldSegs = fullCircle ? 8 : Math.max(4, Math.min(8, Math.round((endA - startA) / 0.42)));

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'miter';

      if (parrying) {
        const pulse = 0.75 + 0.25 * Math.sin(this.parryTimer * 65);
        ctx.strokeStyle = `rgba(110, 247, 255, ${0.42 * pulse})`;
        ctx.lineWidth = 14 + extraThick * 0.72;
        traceFacetArc(bandCenterR, startA, endA, shieldSegs, false);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5.5 + Math.min(6, extraThick * 0.12);
        traceFacetArc(r, startA, endA, shieldSegs, false);
        ctx.stroke();

        if (extraThick > 2) {
          ctx.strokeStyle = `rgba(140, 250, 255, ${0.55 * pulse})`;
          ctx.lineWidth = 2.4;
          traceFacetArc(innerR, startA, endA, shieldSegs, false);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(92, 242, 255, 0.14)';
        traceFacetArc(r, startA, endA, shieldSegs, !fullCircle);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(66, 153, 255, 0.35)';
        ctx.lineWidth = 10 + extraThick * 0.72;
        traceFacetArc(bandCenterR, startA, endA, shieldSegs, false);
        ctx.stroke();

        ctx.strokeStyle = '#66b2ff';
        ctx.lineWidth = 3.5 + Math.min(5, extraThick * 0.12);
        traceFacetArc(r, startA, endA, shieldSegs, false);
        ctx.stroke();

        if (extraThick > 2) {
          ctx.strokeStyle = 'rgba(102, 178, 255, 0.52)';
          ctx.lineWidth = 2.2;
          traceFacetArc(innerR, startA, endA, shieldSegs, false);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(66, 153, 255, 0.09)';
        traceFacetArc(r, startA, endA, shieldSegs, !fullCircle);
        ctx.fill();
      }
      ctx.restore();
    }

    const traceOctFrame = (rad, rot = Math.PI / 8) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = rot + (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    if (this.parryFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.parryFlashTimer / 0.18;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      traceOctFrame(this.radius + 15);
      ctx.stroke();
      ctx.restore();
    }

    if (this.healFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.healFlashTimer / 0.28;
      ctx.strokeStyle = '#2ed573';
      ctx.lineWidth = 5;
      traceOctFrame(this.radius + 13);
      ctx.stroke();
      ctx.restore();
    }

    // ---- UBER特殊デバフ＆状態異常バッジ（自機頭上へコンパクト表示） ----
    const debuffBadges = this.getActiveDebuffBadges();
    if (debuffBadges.length > 0) {
      ctx.save();
      ctx.font = 'bold 10px "Segoe UI", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const totalW = debuffBadges.length * 64 - 4;
      let bx = -totalW / 2 + 30;
      const by = -this.radius - 26;
      for (const db of debuffBadges) {
        const txt = db.permanent ? db.label : `${db.label} ${db.t.toFixed(1)}`;
        const w = Math.max(54, ctx.measureText(txt).width + 10);
        ctx.fillStyle = 'rgba(7, 11, 20, 0.88)';
        ctx.strokeStyle = db.color;
        ctx.lineWidth = 1.2;
        ctx.fillRect(bx - w / 2, by - 8, w, 16);
        ctx.strokeRect(bx - w / 2, by - 8, w, 16);
        ctx.fillStyle = db.color;
        ctx.fillText(txt, bx, by + 0.5);
        bx += w + 4;
      }
      ctx.restore();
    }

    // ---- 覇者チャージオーブ表示（シアン系ダイヤ） ----
    if (this.championCharges > 0) {
      const t = -performance.now() * 0.005;
      for (let i = 0; i < this.championCharges; i++) {
        const a = t + (i / this.championCharges) * Math.PI * 2;
        const ox = Math.cos(a) * (this.radius + 19);
        const oy = Math.sin(a) * (this.radius + 19);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(a + Math.PI / 4);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#38d9ff';
        ctx.fillRect(-3.8, -3.8, 7.6, 7.6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-1.8, -1.8, 3.6, 3.6);
        ctx.restore();
      }
    }

    // ---- 鉄人チャージオーブ表示（エメラルド系六角シールド結晶） ----
    if (this.ironCharges > 0) {
      const t = performance.now() * 0.0032;
      for (let i = 0; i < this.ironCharges; i++) {
        const a = t + (i / this.ironCharges) * Math.PI * 2 + 0.5;
        const ox = Math.cos(a) * (this.radius + 25);
        const oy = Math.sin(a) * (this.radius + 25);
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(a);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#34d399';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ka = (k / 6) * Math.PI * 2;
          const px = Math.cos(ka) * 5.2;
          const py = Math.sin(ka) * 5.2;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // ---- 熱武器ビーム（角張った高出力レールレーザー・マルチショット複数本対応）描画 ----
    if (this.beamActive && this.isHeatWeaponEquipped()) {
      const beams = this.getActiveBeamAreas();
      const pulse = 0.88 + 0.12 * Math.sin(this.beamPulse);
      const isGoldBeam = Boolean(this.goldVisualParts && this.goldVisualParts.beam);
      for (const beam of beams) {
        const startX = this.radius + 8;
        const endX = startX + beam.length;
        ctx.save();
        ctx.rotate(beam.angle);
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'butt';

        // 1. 熱エリア外郭（角型レーザー帯）
        ctx.strokeStyle = isGoldBeam
          ? `rgba(251, 191, 36, ${0.42 * pulse})`
          : `rgba(255, 72, 32, ${0.34 * pulse})`;
        ctx.lineWidth = beam.width;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();

        // 2. 熱エリア境界ライン（ゾーン視認用）
        ctx.strokeStyle = isGoldBeam ? 'rgba(254, 240, 138, 0.72)' : 'rgba(255, 160, 64, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(startX, -beam.halfWidth);
        ctx.lineTo(endX, -beam.halfWidth);
        ctx.moveTo(startX, beam.halfWidth);
        ctx.lineTo(endX, beam.halfWidth);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3. 中間プラズマ層
        ctx.strokeStyle = isGoldBeam
          ? `rgba(253, 224, 71, ${0.82 * pulse})`
          : `rgba(255, 168, 48, ${0.72 * pulse})`;
        ctx.lineWidth = beam.width * 0.52;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();

        // 4. 中心白熱コア
        ctx.strokeStyle = isGoldBeam ? '#ffffff' : '#fff5d6';
        ctx.lineWidth = Math.max(4, beam.width * 0.22 * pulse);
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();

        // 5. 砲口＆先端：鋭角ダイヤ閃光フレア
        const rStart = beam.halfWidth * 0.85 * pulse;
        ctx.fillStyle = isGoldBeam ? 'rgba(254, 240, 138, 0.9)' : 'rgba(255, 196, 86, 0.82)';
        ctx.beginPath();
        ctx.moveTo(startX + rStart * 1.2, 0);
        ctx.lineTo(startX, -rStart);
        ctx.lineTo(startX - rStart * 0.65, 0);
        ctx.lineTo(startX, rStart);
        ctx.closePath();
        ctx.fill();

        const rEnd = beam.halfWidth * 1.05 * pulse;
        ctx.fillStyle = isGoldBeam ? 'rgba(251, 191, 36, 0.72)' : 'rgba(255, 110, 48, 0.62)';
        ctx.beginPath();
        ctx.moveTo(endX + rEnd * 1.3, 0);
        ctx.lineTo(endX, -rEnd);
        ctx.lineTo(endX - rEnd * 0.55, 0);
        ctx.lineTo(endX, rEnd);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
    }

    // ---- 本体＆セイバー棒（または熱ビームエミッタ）描画 ----
    const dodgeInvuln = this.invulnTimer > 0;
    const dodging = this.dodgeTimer > 0;
    const hurtBlink = this.hurtInvulnTimer > 0 && Math.floor(this.hurtInvulnTimer * 26) % 2 === 0;

    // 回避無敵時間中：フェーズアウトを示す薄い灰色六角フレーム
    if (dodgeInvuln) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 188, 200, 0.58)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      const hr = this.radius + 8;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * hr;
        const py = Math.sin(a) * hr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const halfSweep = this.saberArcAngle * 0.6;
    let bodyAngle = this.angle;
    let showSaberRod = !this.dualGunOnly && !this.isHeatWeaponEquipped() && !this.isShieldActive() && this.guardBreakTimer <= 0;
    let rodWorldAngle = this.angle + this.saberSwingDir * 0.78;
    let rodLength = 42;
    let rodSwingGlow = 0;

    if (this.saberState === 'startup') {
      const p = 1 - Math.max(0, this.saberTimer) / Math.max(0.001, this.saberStartup);
      const ease = 1 - Math.pow(1 - p, 2);
      const startAngle = this.saberAngle - this.saberSwingDir * halfSweep;
      rodWorldAngle = startAngle;
      bodyAngle = this.saberAngle - this.saberSwingDir * 0.24 * ease;
      rodLength = 52 + 24 * ease;
      rodSwingGlow = 0.55;
      showSaberRod = true;
    } else if (this.saberState === 'active') {
      const p = 1 - Math.max(0, this.saberTimer) / Math.max(0.001, this.saberActive);
      const ease = 1 - Math.pow(1 - p, 3);
      const startAngle = this.saberAngle - this.saberSwingDir * halfSweep;
      const endAngle = this.saberAngle + this.saberSwingDir * halfSweep;
      rodWorldAngle = startAngle + (endAngle - startAngle) * ease;
      bodyAngle = this.saberAngle + this.saberSwingDir * (-0.24 + 0.52 * ease);
      rodLength = this.saberRange - 4;
      rodSwingGlow = 1;
      showSaberRod = true;
    } else if (this.saberState === 'recovery') {
      const p = 1 - Math.max(0, this.saberTimer) / Math.max(0.001, this.saberRecovery);
      const ease = p * p;
      const followAngle = this.saberAngle + this.saberSwingDir * (halfSweep + 0.14);
      const nextReady = this.angle + this.saberSwingDir * 0.78;
      const diff = normalizeAngle(nextReady - followAngle);
      rodWorldAngle = followAngle + diff * ease;
      bodyAngle = this.angle + this.saberSwingDir * 0.28 * (1 - ease);
      rodLength = (this.saberRange - 4) * (1 - ease) + 42 * ease;
      rodSwingGlow = 0.45 * (1 - ease);
      showSaberRod = !this.isShieldActive() && this.guardBreakTimer <= 0;
    }

    if (dodgeInvuln) ctx.globalAlpha = 0.42;
    else if (dodging) ctx.globalAlpha = 0.78;
    else if (hurtBlink) ctx.globalAlpha = 0.5;

    if (showSaberRod) {
      const isGoldMainSaber = Boolean(this.goldVisualParts && this.goldVisualParts.saber);
      const drawOneSaberRod = (wAngle, sDir, isGold) => {
        ctx.save();
        ctx.rotate(wAngle);

        const baseX = this.radius + 6;
        const tipX = Math.max(baseX + 12, rodLength);
        const shoulderX = tipX - Math.min(14, (tipX - baseX) * 0.28);
        const halfW = 3.8 + rodSwingGlow * 2.2;

        if (this.saberState === 'active') {
          for (let i = 1; i <= 3; i++) {
            const offset = -sDir * i * 0.16;
            const tw = Math.max(1.5, halfW * (1 - i * 0.22));
            ctx.save();
            ctx.rotate(offset);
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = dodgeInvuln
              ? `rgba(160, 168, 180, ${(0.3 / i) * rodSwingGlow})`
              : isGold
                ? `rgba(251, 191, 36, ${(0.5 / i) * rodSwingGlow})`
                : `rgba(92, 242, 255, ${(0.38 / i) * rodSwingGlow})`;
            ctx.beginPath();
            ctx.moveTo(baseX - 2, -tw);
            ctx.lineTo(shoulderX, -tw * 0.85);
            ctx.lineTo(tipX, 0);
            ctx.lineTo(shoulderX, tw * 0.85);
            ctx.lineTo(baseX - 2, tw);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }

        // 角張ったヒルト＆クロスガード（鍔）
        ctx.fillStyle = dodgeInvuln ? '#6b7280' : isGold ? '#b45309' : '#334155';
        ctx.strokeStyle = dodgeInvuln ? '#9ca3af' : isGold ? '#fde047' : '#94a3b8';
        ctx.lineWidth = 1.4;
        ctx.fillRect(this.radius * 0.36, -2.6, this.radius * 0.64 + 6, 5.2);
        ctx.strokeRect(this.radius * 0.36, -2.6, this.radius * 0.64 + 6, 5.2);
        // 鍔ガード
        ctx.fillStyle = dodgeInvuln ? '#9ca3af' : isGold ? '#fde047' : '#cbd5e1';
        ctx.fillRect(baseX - 3, -6.2, 3.6, 12.4);

        // 鋭角先端を持つ多角形エネルギーブレード刀身
        ctx.save();
        if (!dodgeInvuln) ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = dodgeInvuln
          ? '#8b93a0'
          : isGold
            ? rodSwingGlow > 0.7
              ? '#fde047'
              : 'rgba(251, 191, 36, 0.92)'
            : rodSwingGlow > 0.7
              ? '#6ef7ff'
              : 'rgba(76, 232, 255, 0.88)';
        ctx.beginPath();
        ctx.moveTo(baseX, -halfW);
        ctx.lineTo(shoulderX, -halfW * 0.82);
        ctx.lineTo(tipX + 4, 0);
        ctx.lineTo(shoulderX, halfW * 0.82);
        ctx.lineTo(baseX, halfW);
        ctx.closePath();
        ctx.fill();

        // 刀身白芯エッジ（角張り）
        const cw = halfW * 0.42;
        ctx.fillStyle = dodgeInvuln ? '#cbd5e1' : isGold ? '#fffbeb' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(baseX + 1, -cw);
        ctx.lineTo(shoulderX + 2, -cw * 0.72);
        ctx.lineTo(tipX + 1, 0);
        ctx.lineTo(shoulderX + 2, cw * 0.72);
        ctx.lineTo(baseX + 1, cw);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.restore();
      };

      drawOneSaberRod(rodWorldAngle, this.saberSwingDir, isGoldMainSaber);
      // ゼファルクス二刀流装備時：もう一方の手に黄金の2本目セイバーを描画！
      if (this.hasDualSaber()) {
        const mirroredAngle = this.angle - normalizeAngle(rodWorldAngle - this.angle);
        drawOneSaberRod(mirroredAngle, -this.saberSwingDir, true);
      }
    }

    ctx.rotate(bodyAngle);

    // 熱武器（ビーム）装備時の前方エミッタノズル（ユニーク時は黄金）
    if (this.isHeatWeaponEquipped()) {
      const isGoldBeam = Boolean(this.goldVisualParts && this.goldVisualParts.beam);
      ctx.save();
      ctx.fillStyle = dodgeInvuln
        ? '#6b7280'
        : isGoldBeam
          ? this.beamActive
            ? '#fef08a'
            : '#f59e0b'
          : this.beamActive
            ? '#ffb347'
            : '#d97706';
      ctx.strokeStyle = dodgeInvuln ? '#9ca3af' : isGoldBeam ? '#fde047' : '#ff6b4a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(this.radius - 2, -5.5, 12, 11);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // トップダウン人型戦闘フレーム本体（スターゲイザー別9種シルエット変化）
    this.drawMechaBody(ctx, {
      dodgeInvuln,
      dodging,
      hitFlash: this.hitFlashTimer > 0,
      guardBreak: this.guardBreakTimer > 0,
      bloodMagic: this.bloodMagic,
      isSwingingSaber: this.saberState === 'startup' || this.saberState === 'active',
      isShielding: this.isShieldActive(),
    });

    ctx.restore();

    // 自機まわりの極細ダイエジェティック計器（視線を中央から離さずにEN/AP/リロード/危険方向を把握）
    this.drawDiegeticHud(ctx, dangerInfo);
  }

  /**
   * 画面中央に集中し続けるための自機周囲・極細コックピット計器リング
   */
  drawDiegeticHud(ctx, dangerInfo = null) {
    const r = this.radius + 17;
    const now = performance.now() * 0.001;
    const hpRatio = this.maxHp > 0 ? Math.max(0, Math.min(1, this.hp / this.maxHp)) : 0;
    const enRatio = this.maxEnergy > 0 ? Math.max(0, Math.min(1, this.energy / this.maxEnergy)) : 0;
    const lowHp = hpRatio <= 0.3;
    const midHp = !lowHp && hpRatio <= 0.55;
    const lowEn = !this.bloodMagic && (enRatio <= 0.25 || this.lowEnergyFlashTimer > 0 || this.guardBreakTimer > 0);
    const pulse = 0.55 + 0.45 * Math.sin(now * 12);

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';

    const drawHudFacet = (rad, a0, a1, segs = 4) => {
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = a0 + ((a1 - a0) * i) / segs;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    // 1. 左ファセット計器：EN残量（血の代償時は深紅）
    const enStart = Math.PI * 0.72;
    const enSpan = Math.PI * 0.56;
    ctx.strokeStyle = 'rgba(8, 16, 30, 0.46)';
    ctx.lineWidth = 2.8;
    drawHudFacet(r, enStart, enStart + enSpan, 4);

    if (this.bloodMagic) {
      ctx.strokeStyle = `rgba(255, 71, 87, ${0.42 + 0.22 * pulse})`;
      ctx.lineWidth = 2.4;
      drawHudFacet(r, enStart, enStart + enSpan * hpRatio, 4);
    } else if (enRatio > 0.01) {
      ctx.strokeStyle = lowEn
        ? `rgba(255, 112, 72, ${0.58 + 0.4 * pulse})`
        : 'rgba(92, 242, 255, 0.68)';
      ctx.lineWidth = lowEn ? 2.8 : 2.3;
      drawHudFacet(r, enStart, enStart + enSpan * enRatio, 4);
    } else if (lowEn) {
      ctx.strokeStyle = `rgba(255, 59, 92, ${0.45 + 0.5 * pulse})`;
      ctx.lineWidth = 2.8;
      drawHudFacet(r, enStart, enStart + enSpan, 4);
    }

    // 2. 右ファセット計器：AP（HP）残量
    const hpStart = Math.PI * 0.28;
    const hpSpan = Math.PI * 0.56;
    ctx.strokeStyle = lowHp ? `rgba(60, 12, 20, ${0.5 + 0.25 * pulse})` : 'rgba(8, 16, 30, 0.34)';
    ctx.lineWidth = lowHp ? 3.0 : 2.3;
    drawHudFacet(r, hpStart, hpStart - hpSpan, 4);

    if (hpRatio > 0.005) {
      ctx.strokeStyle = lowHp
        ? `rgba(255, 59, 92, ${0.72 + 0.28 * pulse})`
        : midHp
        ? 'rgba(251, 191, 36, 0.62)'
        : 'rgba(52, 211, 153, 0.38)';
      ctx.lineWidth = lowHp ? 3.2 : 2.2;
      drawHudFacet(r, hpStart, hpStart - hpSpan * hpRatio, 4);
    }

    // 3. 上部角型リロード計器
    if (this.subReloadTimer > 0 && this.subReloadDuration > 0) {
      const reloadP = Math.max(0, Math.min(1, 1 - this.subReloadTimer / this.subReloadDuration));
      const relStart = -Math.PI * 0.68;
      const relSpan = Math.PI * 0.36;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.lineWidth = 2.8;
      drawHudFacet(r + 4, relStart, relStart + relSpan, 3);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.8;
      drawHudFacet(r + 4, relStart, relStart + relSpan * reloadP, 3);
    }

    // 4. 外周・危険方向インジケータ（角張ったブラケット＋矢じりシェブロン）
    if (dangerInfo && Number.isFinite(dangerInfo.angle)) {
      const dr = r + 13;
      const a = dangerInfo.angle;
      const urgency = dangerInfo.urgency || 1;
      const col = urgency >= 2 ? `rgba(255, 59, 92, ${0.75 + 0.25 * pulse})` : `rgba(255, 140, 66, ${0.58 + 0.3 * pulse})`;
      ctx.save();
      ctx.rotate(a);
      ctx.strokeStyle = col;
      ctx.lineWidth = urgency >= 2 ? 2.6 : 2.0;
      drawHudFacet(dr, -0.26, 0.26, 2);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(dr + 7, 0);
      ctx.lineTo(dr + 1, -4.5);
      ctx.lineTo(dr + 1, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * 真上から見たスリム人型戦闘フレーム描画
   * ・スターゲイザー（全9種）ごとに明確なシルエット＆装備デザインに変化
   * ・ミラージュ／シャドウ描画からも共有可能
   */
  drawMechaBody(ctx, opts = {}) {
    const {
      dodgeInvuln = false,
      dodging = false,
      hitFlash = false,
      guardBreak = false,
      bloodMagic = false,
      isSwingingSaber = false,
      isShielding = false,
      overridePalette = null,
      scale = 1,
    } = opts;

    const sg = this.stargazerId || null;
    const t = performance.now() * 0.001;
    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);

    // スターゲイザー別カラーパレット
    const PALETTES = {
      default: { body: '#182840', armor: '#233b5c', trim: '#4ce8ff', glow: '#6ef7ff', head: '#2a466b' },
      'CL-51': { body: '#13253d', armor: '#1f3e66', trim: '#38d9ff', glow: '#7ef3ff', head: '#274d7d' }, // 弾幕の星
      'CL-54': { body: '#241130', armor: '#391b4d', trim: '#f472b6', glow: '#ff9ce6', head: '#482261' }, // 異常の星
      'CL-57': { body: '#0e262b', armor: '#153e45', trim: '#5eead4', glow: '#99f6e4', head: '#1c525b' }, // 疾風の星
      'CL-58': { body: '#261e12', armor: '#423219', trim: '#fbbf24', glow: '#fde68a', head: '#543f1e' }, // 破砕の星
      'CL-59': { body: '#291b14', armor: '#472c1e', trim: '#fb923c', glow: '#fed7aa', head: '#593725' }, // 要塞の星
      'CL-60': { body: '#1d1233', armor: '#311d57', trim: '#c084fc', glow: '#f0abfc', head: '#3f2670' }, // 斬影の星
      'CL-61': { body: '#2e1310', armor: '#4f1e18', trim: '#ff6b4a', glow: '#ffe08a', head: '#61251d' }, // 灼熱の星
      'CL-62': { body: '#260e16', armor: '#441624', trim: '#f87171', glow: '#ff4d6d', head: '#571c2e' }, // 不屈の星
      'CL-63': { body: '#122924', armor: '#e2f5ef', trim: '#34d399', glow: '#a7f3d0', head: '#f0fdf9' }, // 再生の星
    };

    let pal = overridePalette || PALETTES[sg] || PALETTES.default;
    if (dodgeInvuln) {
      pal = { body: '#373d47', armor: '#4b5360', trim: '#9ca3af', glow: '#cbd5e1', head: '#565f6d' };
    } else if (hitFlash) {
      pal = { body: '#7f1d1d', armor: '#ef4444', trim: '#ffffff', glow: '#ffffff', head: '#fca5a5' };
    } else if (guardBreak) {
      pal = { body: '#4a210c', armor: '#9a3412', trim: '#fb923c', glow: '#fde047', head: '#c2410c' };
    }

    const trimColor = dodging && !dodgeInvuln && !hitFlash ? '#8cfaff' : pal.trim;
    const bloodRim = bloodMagic && !dodgeInvuln && !hitFlash;

    // 体型パラメータ（スターゲイザーで明確に体格を変える）
    let shoulderSpan = 1.0;
    let torsoW = 1.0;
    let bodyLen = 1.0;
    if (sg === 'CL-57') {
      // 疾風の星：細くて鋭く速そう
      shoulderSpan = 0.80;
      torsoW = 0.78;
      bodyLen = 1.15;
    } else if (sg === 'CL-59') {
      // 要塞の星：太くて分厚く硬そう
      shoulderSpan = 1.28;
      torsoW = 1.32;
      bodyLen = 0.96;
    } else if (sg === 'CL-62') {
      // 不屈の星：巨体・筋骨隆々バーサーカー
      shoulderSpan = 1.20;
      torsoW = 1.22;
      bodyLen = 1.04;
    } else if (sg === 'CL-58') {
      // 破砕の星：肩幅広めの重突撃型
      shoulderSpan = 1.14;
      torsoW = 1.10;
      bodyLen = 1.04;
    } else if (sg === 'CL-60') {
      // 斬影の星：引き締まった剣豪体型
      shoulderSpan = 0.92;
      torsoW = 0.90;
      bodyLen = 1.06;
    }

    ctx.save();
    if (scale !== 1) ctx.scale(scale, scale);

    const speedRatio = Math.min(1, Math.hypot(this.vx || 0, this.vy || 0) / Math.max(1, this.moveSpeed || 295));
    const gvp = !overridePalette && !dodgeInvuln && !hitFlash ? (this.goldVisualParts || {}) : {};
    const goldBooster = Boolean(gvp.booster);
    const goldWing = Boolean(gvp.wing);
    const goldCore = Boolean(gvp.core);

    // ---- 1. 背面スラスター噴射（移動・回避時に伸びる / ユニークブースター装備時は黄金噴射） ----
    if (!overridePalette) {
      const jetLen = (goldBooster ? 10 : 6) + speedRatio * (goldBooster ? 13 : 9) + (dodging ? 10 : 0) + pulse * 2.5;
      ctx.save();
      if (!dodgeInvuln) ctx.globalCompositeOperation = 'lighter';
      for (const side of [-1, 1]) {
        const py = side * 6.5 * torsoW;
        const grad = ctx.createLinearGradient(-11 * bodyLen, py, -11 * bodyLen - jetLen, py);
        grad.addColorStop(0, goldBooster ? '#fffbeb' : pal.glow);
        if (goldBooster) grad.addColorStop(0.45, '#fbbf24');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-10 * bodyLen, py - (goldBooster ? 3.2 : 2.3));
        ctx.lineTo(-11 * bodyLen - jetLen, py);
        ctx.lineTo(-10 * bodyLen, py + (goldBooster ? 3.2 : 2.3));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // ---- 1b. ユニーク翼装備時：黄金エナジー翼フィン（下層） ----
    if (goldWing) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const side of [-1, 1]) {
        ctx.fillStyle = `rgba(251, 191, 36, ${0.28 + pulse * 0.16})`;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(1, side * 11 * shoulderSpan);
        ctx.lineTo(-20 * bodyLen, side * 24 * shoulderSpan);
        ctx.lineTo(-14 * bodyLen, side * 14 * shoulderSpan);
        ctx.lineTo(-22 * bodyLen, side * 15 * shoulderSpan);
        ctx.lineTo(-9 * bodyLen, side * 8 * shoulderSpan);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---- 2. スターゲイザー固有の背面・翼・武装ユニット（下層） ----
    if (sg === 'CL-51') {
      // 弾幕の星：背面ダブルガンポッド翼＋計6門のバレル
      for (const side of [-1, 1]) {
        // 背面ガンポッドアーム
        ctx.fillStyle = pal.body;
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-6, side * 7);
        ctx.lineTo(-14, side * 19);
        ctx.lineTo(-7, side * 22);
        ctx.lineTo(1, side * 13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 背面ツインロングバレル（片側2門×2＝4門）
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.fillRect(-10, side * 17.5 - 2.2, 23, 2.2);
        ctx.strokeRect(-10, side * 17.5 - 2.2, 23, 2.2);
        ctx.fillRect(-7, side * 20.8 - 1.8, 22, 2.0);
        ctx.strokeRect(-7, side * 20.8 - 1.8, 22, 2.0);

        // マズル発光センサー
        ctx.fillStyle = pal.glow;
        ctx.fillRect(12, side * 17.5 - 1.8, 2.8, 1.5);
        ctx.fillRect(14, side * 20.8 - 1.5, 2.8, 1.4);

        // 角張った給弾ベルト（折れ線）
        ctx.strokeStyle = dodgeInvuln ? '#9ca3af' : '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(-11, side * 8);
        ctx.lineTo(-15, side * 12);
        ctx.lineTo(-10, side * 17);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    } else if (sg === 'CL-54') {
      // 異常の星：3属性角型キャニスター＋生体インジェクター棘
      const vials = [
        { y: -9, col: dodgeInvuln ? '#9ca3af' : '#ff4d6d' }, // 外傷
        { y: 0, col: dodgeInvuln ? '#cbd5e1' : '#38d9ff' },  // 帯磁
        { y: 9, col: dodgeInvuln ? '#9ca3af' : '#fb923c' },  // 余波
      ];
      for (const side of [-1, 1]) {
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-7, side * 10);
        ctx.lineTo(-20, side * 17);
        ctx.moveTo(-10, side * 6);
        ctx.lineTo(-22, side * 10);
        ctx.stroke();
      }
      for (const v of vials) {
        ctx.fillStyle = '#140b1c';
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.2;
        ctx.fillRect(-16, v.y - 3, 9, 6);
        ctx.strokeRect(-16, v.y - 3, 9, 6);
        ctx.fillStyle = v.col;
        ctx.fillRect(-13.5, v.y - 2, 4.2, 4);
      }
    } else if (sg === 'CL-57') {
      // 疾風の星：細長い後退ブレードウイング＆光尾スタビライザー
      for (const side of [-1, 1]) {
        ctx.fillStyle = pal.armor;
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(2, side * 9);
        ctx.lineTo(-24, side * 20);
        ctx.lineTo(-17, side * 11);
        ctx.lineTo(-26, side * 13);
        ctx.lineTo(-12, side * 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 光の尾引きリボン
        ctx.save();
        if (!dodgeInvuln) ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = pal.glow;
        ctx.globalAlpha = 0.55 + pulse * 0.35;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-19, side * 17);
        ctx.lineTo(-29 - speedRatio * 7, side * (19 + Math.sin(t * 10 + side) * 2));
        ctx.stroke();
        ctx.restore();
      }
    } else if (sg === 'CL-59') {
      // 要塞の星：分厚い六角バスティオン背面装甲＋巨大シールドタワー
      ctx.fillStyle = pal.body;
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, -18);
      ctx.lineTo(-11, -22);
      ctx.lineTo(-18, -12);
      ctx.lineTo(-18, 12);
      ctx.lineTo(-11, 22);
      ctx.lineTo(4, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // リアクティブ装甲スリット
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 1.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-13, side * 15);
        ctx.lineTo(-3, side * 15);
        ctx.moveTo(-15, side * 10);
        ctx.lineTo(-7, side * 10);
        ctx.stroke();
      }
    } else if (sg === 'CL-60') {
      // 斬影の星：左腰〜背面へ斜めに差した長い刀の鞘（さや）！
      ctx.save();
      ctx.rotate(-0.26);
      // 鞘本体（直線折れの角張りタクティカル鞘）
      ctx.fillStyle = dodgeInvuln ? '#374151' : '#120a21';
      ctx.strokeStyle = dodgeInvuln ? '#cbd5e1' : '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-26, -15.5);
      ctx.lineTo(-5, -17.5);
      ctx.lineTo(11, -13.5);
      ctx.lineTo(10, -10.0);
      ctx.lineTo(-5, -14.0);
      ctx.lineTo(-25.5, -12.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 鯉口・栗形の紫金装飾
      ctx.fillStyle = dodgeInvuln ? '#9ca3af' : '#fbbf24';
      ctx.fillRect(6, -13.6, 3.2, 3.6);
      ctx.fillRect(-16, -15.6, 2.5, 3.1);

      // 下緒（直線折れのエネルギー帯）
      ctx.strokeStyle = pal.glow;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, -16.2);
      ctx.lineTo(-18, -20.5);
      ctx.lineTo(-26 - speedRatio * 4, -19 + Math.sin(t * 8) * 1.8);
      ctx.stroke();

      // 抜刀していないときは柄（つか）と鍔（つば）が鞘口から覗く
      if (!isSwingingSaber) {
        ctx.fillStyle = dodgeInvuln ? '#cbd5e1' : '#f5d0fe';
        ctx.fillRect(10.5, -14.8, 2.2, 6.2); // 鍔
        ctx.fillStyle = dodgeInvuln ? '#6b7280' : '#4c1d95';
        ctx.strokeStyle = pal.glow;
        ctx.lineWidth = 1.1;
        ctx.fillRect(12.5, -13.2, 7.5, 3.0); // 柄
        ctx.strokeRect(12.5, -13.2, 7.5, 3.0);
      }
      ctx.restore();
    } else if (sg === 'CL-61') {
      // 灼熱の星：4枚の放熱ラジエーター太陽翼＋灼熱コロナ
      for (const side of [-1, 1]) {
        for (let f = 0; f < 2; f++) {
          const baseAng = side * (2.15 + f * 0.42);
          ctx.save();
          ctx.rotate(baseAng);
          ctx.fillStyle = pal.armor;
          ctx.strokeStyle = pal.glow;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(6, -2.6);
          ctx.lineTo(22 + f * 3, -4.2);
          ctx.lineTo(25 + f * 3, 0);
          ctx.lineTo(22 + f * 3, 4.2);
          ctx.lineTo(6, 2.6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (sg === 'CL-63') {
      // 再生の星：天使のナノ結晶翼＆回転する背面の再生光輪（ヘイロー）
      ctx.save();
      if (!dodgeInvuln) ctx.globalCompositeOperation = 'lighter';
      for (const side of [-1, 1]) {
        for (let w = 0; w < 3; w++) {
          const ang = side * (1.85 + w * 0.34);
          const len = 24 - w * 3.5;
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = dodgeInvuln ? 'rgba(180,190,200,0.35)' : `rgba(52, 211, 153, ${0.32 + (2 - w) * 0.12})`;
          ctx.strokeStyle = pal.glow;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(len * 0.52, side * 4.8);
          ctx.lineTo(len, 0);
          ctx.lineTo(len * 0.52, -side * 2.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      // 背面の回転ナノ六角光輪
      ctx.save();
      ctx.translate(-8, 0);
      ctx.rotate(t * 2.2);
      ctx.strokeStyle = pal.glow;
      ctx.globalAlpha = 0.55 + pulse * 0.35;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ka = (k / 6) * Math.PI * 2;
        const px = Math.cos(ka) * 13;
        const py = Math.sin(ka) * 13;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // ---- 3. 人型の上腕・前腕（左右で自然な武装ポーズ） ----
    const rightArmFwd = isSwingingSaber ? 4 : 0;
    const leftArmFwd = isShielding ? 5 : 0;
    for (const side of [-1, 1]) {
      const fwd = side > 0 ? rightArmFwd : leftArmFwd;
      const ay = side * 12.2 * shoulderSpan;
      ctx.fillStyle = pal.body;
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, ay - side * 2.5);
      ctx.lineTo(10 + fwd, ay + side * 0.6);
      ctx.lineTo(14 + fwd, ay - side * 2.4);
      ctx.lineTo(5, ay - side * 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 固有の腕部武装
      if (sg === 'CL-51') {
        // 前腕ツインレールバレル
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = pal.glow;
        ctx.lineWidth = 1.1;
        ctx.fillRect(9 + fwd, ay - 1.4, 11, 2.8);
        ctx.strokeRect(9 + fwd, ay - 1.4, 11, 2.8);
      } else if (sg === 'CL-58' && side > 0) {
        // 破砕の星：右腕の巨大パイルバンカーガントレット
        ctx.fillStyle = pal.armor;
        ctx.strokeStyle = pal.glow;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(6, ay + 4);
        ctx.lineTo(23 + fwd, ay - 0.5);
        ctx.lineTo(6, ay - 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (sg === 'CL-58' && side < 0) {
        // 破砕の星：左腕のカウンターバックラー
        ctx.fillStyle = pal.armor;
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(4, ay - 4.5);
        ctx.lineTo(16 + fwd, ay - 2);
        ctx.lineTo(13 + fwd, ay + 4);
        ctx.lineTo(2, ay + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // ---- 4. 胴体（くびれのある人型胸部＋背面神経模倣スパイン） ----
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = bloodRim ? '#ff4757' : trimColor;
    ctx.lineWidth = sg === 'CL-59' ? 2.4 : 1.9;
    ctx.beginPath();
    ctx.moveTo(11 * bodyLen, 0);
    ctx.lineTo(6 * bodyLen, -10.5 * torsoW);
    ctx.lineTo(-6 * bodyLen, -8.5 * torsoW);
    ctx.lineTo(-13 * bodyLen, -4.5 * torsoW);
    ctx.lineTo(-14.5 * bodyLen, 0);
    ctx.lineTo(-13 * bodyLen, 4.5 * torsoW);
    ctx.lineTo(-6 * bodyLen, 8.5 * torsoW);
    ctx.lineTo(6 * bodyLen, 10.5 * torsoW);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 背面脊椎＆神経模倣スパインプレート
    ctx.fillStyle = pal.armor;
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(5 * bodyLen, -3.5 * torsoW);
    ctx.lineTo(-11 * bodyLen, -2.6 * torsoW);
    ctx.lineTo(-13 * bodyLen, 0);
    ctx.lineTo(-11 * bodyLen, 2.6 * torsoW);
    ctx.lineTo(5 * bodyLen, 3.5 * torsoW);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 脊椎発光ノード（3節 / ユニークシステムコア装備時は黄金発光＋中枢コア光輪）
    const spineColor = goldCore ? '#fde047' : sg === 'CL-61' ? '#fff3c4' : bloodRim ? '#ff4757' : pal.glow;
    ctx.fillStyle = spineColor;
    for (let i = 0; i < 3; i++) {
      const sx = 1.5 - i * 4.5 * bodyLen;
      ctx.fillRect(sx - 1.4, -1.3, 2.8, 2.6);
    }
    if (goldCore) {
      ctx.save();
      ctx.translate(-2.5 * bodyLen, 0);
      ctx.rotate(t * 2.4);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(251, 191, 36, ${0.42 + pulse * 0.25})`;
      ctx.beginPath();
      ctx.moveTo(6.2, 0);
      ctx.lineTo(0, -6.2);
      ctx.lineTo(-6.2, 0);
      ctx.lineTo(0, 6.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ka = (k / 6) * Math.PI * 2;
        const px = Math.cos(ka) * 8.6;
        const py = Math.sin(ka) * 8.6;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // 灼熱の星：露出した白熱炉心リブ
    if (sg === 'CL-61' && !dodgeInvuln) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 224, 138, ${0.65 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(2, side * 4.5);
        ctx.lineTo(-8, side * 5.8);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 不屈の星：装甲を走る深紅の傷跡（心の傷スタックで輝度上昇）
    if (sg === 'CL-62' && !dodgeInvuln) {
      const scarBoost = Math.min(1, 0.35 + (this.mentalScarStacks || 0) * 0.08);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 59, 92, ${scarBoost})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(4, -8);
      ctx.lineTo(-1, -4);
      ctx.lineTo(-7, -7);
      ctx.moveTo(3, 7);
      ctx.lineTo(-3, 3);
      ctx.lineTo(-9, 6);
      ctx.stroke();
      ctx.restore();
    }

    // ---- 5. 左右垂直ショルダー・スタビライザー（肩部大型装甲） ----
    for (const side of [-1, 1]) {
      const sY = side * 11.5 * shoulderSpan;
      const outerY = side * (sg === 'CL-59' ? 21.5 : sg === 'CL-57' ? 14.0 : 17.5) * shoulderSpan;
      const frontX = (sg === 'CL-58' ? 8.5 : sg === 'CL-57' ? 5.5 : 6.5) * bodyLen;
      const backX = (sg === 'CL-57' ? -16.5 : sg === 'CL-59' ? -13.5 : -13.0) * bodyLen;

      ctx.fillStyle = goldWing ? '#422c0c' : pal.armor;
      ctx.strokeStyle = goldWing ? '#fbbf24' : trimColor;
      ctx.lineWidth = sg === 'CL-59' ? 2.2 : 1.7;
      ctx.beginPath();
      ctx.moveTo(frontX, sY);
      ctx.lineTo(frontX - 3, outerY);
      ctx.lineTo(backX, outerY * 0.92);
      ctx.lineTo(backX + 4, sY * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // スタビライザー上のアクセントストライプ装飾
      ctx.strokeStyle = goldWing ? '#fef08a' : pal.glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(frontX - 2.5, (sY + outerY) * 0.5);
      ctx.lineTo(backX + 3, (sY * 0.8 + outerY * 0.9) * 0.5);
      ctx.stroke();

      // 弾幕の星：肩上ガトリングポッド
      if (sg === 'CL-51') {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = pal.glow;
        ctx.lineWidth = 1.1;
        ctx.fillRect(1, (sY + outerY) * 0.5 - 1.8, 13, 3.6);
        ctx.strokeRect(1, (sY + outerY) * 0.5 - 1.8, 13, 3.6);
      }

      // 破砕の星：肩前方の黄金ラムスパイク
      if (sg === 'CL-58') {
        ctx.fillStyle = pal.glow;
        ctx.beginPath();
        ctx.moveTo(frontX, (sY + outerY) * 0.5 - 2);
        ctx.lineTo(frontX + 7.5, (sY + outerY) * 0.5);
        ctx.lineTo(frontX, (sY + outerY) * 0.5 + 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    // ---- 6. スリム人型ヘルメット頭部（前方＋X向き） ----
    const headFwd = 6 * bodyLen;
    ctx.fillStyle = pal.head;
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(headFwd + (sg === 'CL-57' ? 14 : 11.5), 0); // 尖った顔先端
    ctx.lineTo(headFwd + 4, -5.2 * (sg === 'CL-59' ? 1.2 : 1));
    ctx.lineTo(headFwd - 3.5, -4.2 * (sg === 'CL-59' ? 1.2 : 1));
    ctx.lineTo(headFwd - 5.5, 0);
    ctx.lineTo(headFwd - 3.5, 4.2 * (sg === 'CL-59' ? 1.2 : 1));
    ctx.lineTo(headFwd + 4, 5.2 * (sg === 'CL-59' ? 1.2 : 1));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 頭部の発光バイザースリット（左右の鋭い目元）
    ctx.fillStyle = hitFlash ? '#ffffff' : bloodRim ? '#ff6b81' : pal.glow;
    ctx.beginPath();
    ctx.moveTo(headFwd + 9.2, 0);
    ctx.lineTo(headFwd + 4.5, -3.4);
    ctx.lineTo(headFwd + 5.6, 0);
    ctx.lineTo(headFwd + 4.5, 3.4);
    ctx.closePath();
    ctx.fill();

    // スターゲイザー固有の頭部クレスト（角・兜飾り）
    if (sg === 'CL-60') {
      // 斬影の星：侍の鍬形V字クレスト
      ctx.strokeStyle = dodgeInvuln ? '#cbd5e1' : '#f5d0fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(headFwd + 6, 0);
      ctx.lineTo(headFwd + 1, -8.5);
      ctx.moveTo(headFwd + 6, 0);
      ctx.lineTo(headFwd + 1, 8.5);
      ctx.stroke();
    } else if (sg === 'CL-62') {
      // 不屈の星：鋭い一本角クレスト
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.moveTo(headFwd + 16, 0);
      ctx.lineTo(headFwd + 5, -2.0);
      ctx.lineTo(headFwd + 5, 2.0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

NS.PLAYER_CONFIG = PLAYER_CONFIG;
NS.normalizeAngle = normalizeAngle;
NS.Player = Player;
})(window.DanmakuProto = window.DanmakuProto || {});
