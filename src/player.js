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
  guardDrainPerSec: 13, // 通常防御ホールド中の継続消費 / 秒
  guardBulletCost: 20, // 通常防御で弾を受けた時の消費
  guardMeleeCost: 34, // 通常防御で近接を受けた時の消費
  parryMeleeEnergyGain: 18, // 近接弾き成功時のエネルギー少量回復
  parryBulletEnergyGain: 8, // 弾丸弾き成功時のエネルギー少量回復

  // シールド／弾き（ジャストガード）
  parryWindow: 0.22, // 右クリック押下直後の弾き受付時間（秒）
  parryCooldown: 0.28, // 空振り・解除後の再受付クールダウン（成功時は0へ即時リセット）
  shieldArcAngle: (120 * Math.PI) / 180, // 前方約120度
  shieldDrawRadius: 31,
  guardBreakStagger: 0.65, // エネルギー枯渇時の防御解除硬直（秒）

  // 回避（無敵付きダッシュ）
  dodgeSpeed: 690,
  dodgeDuration: 0.17,
  dodgeInvulnDuration: 0.12, // 短めの回避無敵時間（無敵中は強くグレーアウト）
  dodgeCooldown: 0.34,
  dodgeAfterimageInterval: 0.04,

  // セイバー（近接扇状斬撃）
  saberRange: 100,
  saberArcAngle: (118 * Math.PI) / 180,
  saberDamage: 18,
  saberStartup: 0.045,
  saberActive: 0.11,
  saberRecovery: 0.14,
  saberCooldown: 0.23,

  // 被弾無敵
  hurtInvulnDuration: 0.45,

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
    this.angle = 0;
    this.radius = PLAYER_CONFIG.radius;

    this.levelHpBonus = levelHpBonus || 0;
    this.masterCharges = 0;
    this.championCharges = 0;
    this.championChargeTimer = 0;
    this.ironCharges = 0;
    this.ironDamageAccum = 0;
    this.incineratorStacks = 0;
    this.incineratorTimer = 0;
    this.recentHitRegenTimer = 0;
    this.enemyAilmentTimer = 0;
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
    this.invulnTimer = 0;
    this.afterimageTimer = 0;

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

    // 回復アイテム（CL-21-02: リペア使用回数+1反映）
    this.maxHeals = PLAYER_CONFIG.maxHeals + (this.skillStats?.repairMaxUsesAdd || 0);
    this.healsRemaining = this.maxHeals;
    this.healCooldownTimer = 0;
    this.healFlashTimer = 0;

    // サブ装備（機銃1 & SM-67機銃2）
    this.setEquippedWeapon(equippedWeapon);
    this.setEquippedWeapon2(equippedWeapon2);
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
    this.equippedMainWeapon = config || (NS.SABER_SPEC ? NS.SABER_SPEC : { id: 'saber', isHeatWeapon: false });
    this.beamActive = false;
    this.incineratorStacks = 0;
    this.incineratorTimer = 0;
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
    dps *= (m.attackSpeedMore || 1) * (spec.localSpeedMult || 1);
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
    const modMult = (modStats && modStats.magazineMore) || 1;
    return Math.max(1, Math.round(evalB(eq.magazineSize, this.skillStats?.magazineSize, 1) * modMult));
  }

  getEffectiveReloadTime(eq = this.equippedWeapon, modStats = this.subModStats) {
    if (!eq || !eq.reloadTime) return 1;
    const modMult = (modStats && modStats.reloadSpeedMore) || 1;
    const reloadSpdMult = Math.max(0.25, evalB(1, this.skillStats?.reloadSpeed, 0.25) * modMult);
    return Math.max(0.15, eq.reloadTime / reloadSpdMult);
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
    return Math.max(0.2, allSpd * gunSpd * modSpd * champMore);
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
    return Math.max(0.3, allArea * ironAreaInc * champMore);
  }

  getEffectiveLifeRecoveryMult() {
    const s = this.skillStats;
    const baseRec = Math.max(0.1, evalB(1, s?.lifeRecovery, 0.1));
    const ironRecPct = s?.ironChargeRecoveryMorePct || 5;
    const ironMore = this.ironCharges > 0 ? 1 + (this.ironCharges * ironRecPct) / 100 : 1;
    return Math.max(0.1, baseRec * ironMore);
  }

  getEffectiveMoveSpeed() {
    const s = this.skillStats;
    let spd = evalB(PLAYER_CONFIG.moveSpeed, s?.moveSpeed, 120);
    if (this.championCharges > 0 && s?.championChargeMoveSpeedIncPct > 0) {
      spd *= 1 + (this.championCharges * s.championChargeMoveSpeedIncPct) / 100;
    }
    if (this.enemyAilmentTimer > 0) {
      spd *= 0.82;
    }
    return spd;
  }

  getEffectiveDodgeInvuln() {
    const s = this.skillStats;
    let inv = evalB(PLAYER_CONFIG.dodgeInvulnDuration, s?.dodgeInvuln, 0.03);
    if (this.championCharges > 0 && s?.championChargeDodgeInvulnIncPct > 0) {
      inv *= 1 + (this.championCharges * s.championChargeDodgeInvulnIncPct) / 100;
    }
    return Math.max(0.03, inv);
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
    this.meleeSpeedMult = Math.max(0.25, allSpd * meleeSpd * modSpd * champSpdMore * localSpd);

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
        effects.spawnFloatingText(this.x, this.y - 38, 'INSTANT RELOAD!', '#5cf2ff', 0.95, 0.55);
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

  // ---- チャージ統合制御（SM-68: チャージ共鳴キーストーン対応） ----
  _gainCharge(kind, effects = null, fromSync = false) {
    const s = this.skillStats;
    let gained = false;
    if (kind === 'master') {
      const maxC = s?.masterChargeMax || 3;
      if (this.masterCharges < maxC) {
        this.masterCharges += 1;
        gained = true;
        if (!fromSync && effects) {
          effects.spawnFloatingText(this.x, this.y - 44, `MASTER x${this.masterCharges}`, '#ffe066', 0.95, 0.55);
        }
      }
    } else if (kind === 'champion') {
      const maxC = s?.championChargeMax || 3;
      const prev = this.championCharges;
      this.championCharges = Math.min(maxC, this.championCharges + 1);
      this.championChargeTimer = s?.championChargeDuration || 5.0;
      if (this.championCharges !== prev) {
        gained = true;
        this._refreshDynamicMeleeStats();
        if (!fromSync && effects) {
          effects.spawnFloatingText(this.x, this.y - 52, `CHAMPION x${this.championCharges}`, '#5cf2ff', 0.95, 0.55);
        }
      }
    } else if (kind === 'iron') {
      const maxC = s?.ironChargeMax || 3;
      if (this.ironCharges < maxC) {
        this.ironCharges += 1;
        gained = true;
        this._refreshDynamicMeleeStats();
        if (!fromSync && effects) {
          effects.spawnFloatingText(this.x, this.y - 58, `IRON x${this.ironCharges}`, '#4ade80', 0.95, 0.55);
        }
      }
    }

    // SM-68: チャージを1つ獲得したとき、50%の確率ですべての種類のチャージを1つ獲得する
    if (gained && !fromSync && s && s.chargeSyncKeystone && Math.random() < 0.5) {
      let synced = false;
      for (const other of ['master', 'champion', 'iron']) {
        if (other !== kind) {
          if (this._gainCharge(other, effects, true)) synced = true;
        }
      }
      if (synced && effects) {
        effects.spawnFloatingText(this.x, this.y - 68, 'CHARGE SYNC!!', '#ffe066', 1.05, 0.65);
      }
    }
    return gained;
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

    // SM-68: チャージを1つ失ったとき、すべてのチャージを失う
    if (s && s.chargeSyncKeystone) {
      this.masterCharges = 0;
      this.championCharges = 0;
      this.championChargeTimer = 0;
      this.ironCharges = 0;
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 40, 'ALL CHARGES LOST!', '#ff6b4a', 1.0, 0.6);
      }
    } else if (effects) {
      const label = kind === 'master' ? 'MASTER LOST' : kind === 'iron' ? 'IRON LOST' : 'CHAMPION LOST';
      effects.spawnFloatingText(this.x, this.y - 34, label, '#ff6b4a', 0.9, 0.5);
    }
    this._refreshDynamicMeleeStats();
  }

  onAttackHitEnemy(effects = null) {
    const s = this.skillStats;
    if (!s || !s.championChargeEnabled) return;
    const chance = s.championChargeChancePct || 5;
    if (Math.random() * 100 < chance) {
      this._gainCharge('champion', effects, false);
    }
  }

  onEnemyDefeated(effects = null) {
    const s = this.skillStats;
    if (s && s.repairOnKillChancePct > 0 && this.healsRemaining < this.maxHeals) {
      if (Math.random() * 100 < s.repairOnKillChancePct) {
        this.healsRemaining = Math.min(this.maxHeals, this.healsRemaining + 1);
        if (effects) {
          effects.spawnFloatingText(this.x, this.y - 46, '+1 REPAIR!', '#4ade80', 1.0, 0.65);
        }
      }
    }
  }

  _applySkillStats(skillStats, levelHpBonus = this.levelHpBonus) {
    const s = skillStats || (NS.createEmptySkillStats ? NS.createEmptySkillStats() : null);
    this.skillStats = s;
    this.levelHpBonus = levelHpBonus || 0;

    const baseHp = PLAYER_CONFIG.maxHp + this.levelHpBonus;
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
    this.parryWindow = evalB(PLAYER_CONFIG.parryWindow, s?.parryWindow, 0.05);
    const parryCdEff = Math.max(0.25, evalB(1, s?.parryCooldownEff, 0.25));
    this.parryCooldown = PLAYER_CONFIG.parryCooldown / parryCdEff;
    this.parryEnergyRestorePct = Math.max(0, s?.parryEnergyRestorePct || 0);

    // 防御時の消費エネルギー（パリィとは別管理）
    this.guardBulletCost = evalB(PLAYER_CONFIG.guardBulletCost, s?.guardEnergyCost, 1);
    this.guardMeleeCost = evalB(PLAYER_CONFIG.guardMeleeCost, s?.guardEnergyCost, 1);
    this.guardDrainPerSec = evalB(PLAYER_CONFIG.guardDrainPerSec, s?.guardEnergyCost, 0);
    this.guardBreakStagger = PLAYER_CONFIG.guardBreakStagger;

    // 回避・耐久
    this.dodgeCost = evalB(PLAYER_CONFIG.dodgeCost, s?.dodgeCost, 1);
    const dodgeCdEff = Math.max(0.25, evalB(1, s?.dodgeCooldownEff, 0.25));
    this.dodgeCooldown = evalB(PLAYER_CONFIG.dodgeCooldown, s?.dodgeCooldown, 0.08) / dodgeCdEff;
    this.dodgeInvulnDuration = this.getEffectiveDodgeInvuln();
    this.dodgeSpeed = evalB(PLAYER_CONFIG.dodgeSpeed, s?.dodgeDistance, 180);

    // ダメージ軽減は加算（基本的に上限75% + 最大ダメージ軽減ボーナス）
    this.dmgReductionPct = Math.max(0, s?.dmgReductionPct || 0);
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

    if (!s || (!s.masterChargeEnabled && !s.chargeSyncKeystone)) {
      this.masterCharges = 0;
    } else {
      this.masterCharges = Math.min(this.masterCharges, s.masterChargeMax || 3);
    }

    if (!s || (!s.championChargeEnabled && !s.chargeSyncKeystone)) {
      this.championCharges = 0;
      this.championChargeTimer = 0;
    } else {
      this.championCharges = Math.min(this.championCharges, s.championChargeMax || 3);
    }

    if (!s || (!s.ironChargeEnabled && !s.chargeSyncKeystone)) {
      this.ironCharges = 0;
      this.ironDamageAccum = 0;
    } else {
      this.ironCharges = Math.min(this.ironCharges, s.ironChargeMax || 3);
    }

    if (!this.incineratorKeystone) {
      this.incineratorStacks = 0;
      this.incineratorTimer = 0;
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
        effects.spawnFloatingText(this.x, this.y - 30, 'FREE!', '#8cfaff', 0.85, 0.42);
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

  _onHpLost(lostAmount, effects = null) {
    const s = this.skillStats;
    if (!s || !(lostAmount > 0)) return;
    // CL-27-05: 最大ライフの20%を失うたび鉄人チャージ獲得／現在ライフ40%未満で全消失
    if (s.ironChargeEnabled) {
      const step = Math.max(1, this.maxHp * ((s.ironChargeLossThresholdPct || 20) / 100));
      this.ironDamageAccum += lostAmount;
      while (this.ironDamageAccum >= step) {
        this.ironDamageAccum -= step;
        this._gainCharge('iron', effects, false);
      }
    }
    if (this.ironCharges > 0 && this.hp < this.maxHp * ((s.ironChargeDropBelowHpPct || 40) / 100)) {
      this._loseCharge('iron', effects);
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
      effects.spawnFloatingText(this.x, this.y - 36, 'EN SURGE!', '#5cf2ff', 0.95, 0.6);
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
  }

  tryHeal(effects) {
    if (this.hp <= 0 || this.healsRemaining <= 0 || this.healCooldownTimer > 0) {
      return false;
    }
    if (this.hp >= this.maxHp) {
      effects.spawnFloatingText(this.x, this.y - 28, 'HP FULL', '#93c5fd', 0.9, 0.5);
      return false;
    }
    const baseHeal = this.maxHp * PLAYER_CONFIG.healRatio;
    const repairMult = evalB(1, this.skillStats?.repairHealAmount, 0.2);
    const amount = Math.round(baseHeal * repairMult * this.getEffectiveLifeRecoveryMult());
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.healsRemaining -= 1;
    this.healCooldownTimer = PLAYER_CONFIG.healCooldown;
    this.healFlashTimer = 0.28;
    effects.playHeal(this.x, this.y, this.hp - before);
    return true;
  }

  isParrying() {
    return this.parryTimer > 0 && this.guardBreakTimer <= 0 && this.dodgeTimer <= 0;
  }

  isNormalGuarding() {
    return (
      !this.noNormalBlock &&
      this.isGuarding &&
      this.parryTimer <= 0 &&
      this.guardBreakTimer <= 0 &&
      this.dodgeTimer <= 0
    );
  }

  isShieldActive() {
    return this.isParrying() || this.isNormalGuarding();
  }

  isAngleInShield(sourceAngle) {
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
    this.saberState = 'idle';
    this.beamActive = false;
    this.guardBreakTimer = this.guardBreakStagger;
    this.energyRegenDelayTimer = this.guardBreakStagger;
    effects.playGuardBreak(this.x, this.y);
  }

  /**
   * 敵からの攻撃を受けた時の優先判定
   * パリィ時と通常防御時を明確に区別して効果を適用する
   */
  resolveIncomingAttack(sourceX, sourceY, damage, type, effects) {
    // 回避無敵時間中のみ回避成立（dodgeTimerではなく厳密にinvulnTimerで判定）
    if (this.invulnTimer > 0) {
      if (this.evadeProcCooldown <= 0 && this.skillStats && this.skillStats.ammoOnDodgeEvadePct > 0) {
        this.evadeProcCooldown = 0.14;
        this.generateSubAmmoByRatio(this.skillStats.ammoOnDodgeEvadePct, effects, 'EVADE');
      }
      return { outcome: 'dodged' };
    }

    const attackAngle = Math.atan2(sourceY - this.y, sourceX - this.x);
    const contactX = this.x + Math.cos(attackAngle) * PLAYER_CONFIG.shieldDrawRadius;
    const contactY = this.y + Math.sin(attackAngle) * PLAYER_CONFIG.shieldDrawRadius;
    const inShield = this.isAngleInShield(attackAngle);

    // 1. パリィ（ジャストガード）
    if (inShield && this.isParrying()) {
      this.parryCooldownTimer = 0;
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

    // 2. 通常防御（SM-65: noNormalBlock 時は発動不可）
    if (inShield && this.isNormalGuarding()) {
      const cost = type === 'melee' ? this.guardMeleeCost : this.guardBulletCost;
      this.consumeEnergy(cost, effects, true);

      // CL-45-04: 防御時、爆発を発生させ、周囲の敵に体幹ダメージ
      if (this.guardExplosion) {
        this.pendingActions.push({ kind: 'guard_explosion', x: this.x, y: this.y });
      }

      if (!this.bloodMagic && this.energy <= 0) {
        this.triggerGuardBreak(effects);
        return { outcome: 'guard_break', contactX, contactY, attackAngle };
      }
      return { outcome: 'guard', contactX, contactY, attackAngle };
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
    // CL-20-02: ヒットによるダメージを受けた時、30%の確率でダメージ軽減+50%
    if (!isDot && s && s.hitProcDrChancePct > 0 && Math.random() * 100 < s.hitProcDrChancePct) {
      totalDr += s.hitProcDrBonusPct || 50;
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - 36, 'MITIGATE +50%!', '#4ade80', 0.95, 0.55);
      }
    }
    const effectiveDr = Math.max(0, Math.min(this.maxDmgReductionCap || 75, totalDr));
    const dmgTakenMore = s && s.damageTaken ? evalB(1, s.damageTaken, 0.1) : 1;
    const ailmentVulnMult = this.enemyAilmentTimer > 0 ? 1.2 : 1;
    const finalDamage = Math.max(0, damage * (1 - effectiveDr / 100) * dmgTakenMore * ailmentVulnMult);

    const beforeHp = this.hp;
    this.hp = Math.max(0, this.hp - finalDamage);
    const lostHp = Math.max(0, beforeHp - this.hp);
    this.hurtInvulnTimer = PLAYER_CONFIG.hurtInvulnDuration;
    this.hitFlashTimer = 0.2;

    // ミッションキー補正：敵の状態異常付与確率（プレイヤーの状態異常回避確率も考慮）
    const activeScaling = typeof NS.getActiveDifficultyScaling === 'function' ? NS.getActiveDifficultyScaling() : null;
    const enemyAilChance = activeScaling?.enemyAilmentChancePct || 0;
    if (!isDot && enemyAilChance > 0 && lostHp > 0) {
      const avoidPct = s?.ailmentAvoidChancePct || 0;
      if (Math.random() * 100 < enemyAilChance) {
        if (avoidPct > 0 && Math.random() * 100 < avoidPct) {
          if (effects) effects.spawnFloatingText(this.x, this.y - 44, 'AILMENT AVOIDED', '#5cf2ff', 0.85, 0.45);
        } else {
          this.enemyAilmentTimer = 3.5;
          if (effects) effects.spawnFloatingText(this.x, this.y - 44, '状態異常! (被ダメ+20%/鈍足)', '#f472b6', 0.95, 0.7);
        }
      }
    }

    // CL-38-02: ダメージを受けたあと2秒間、毎秒最大ライフの5%を自動回復
    if (s && s.recentHitRegenPctPerSec > 0 && s.recentHitRegenDuration > 0) {
      this.recentHitRegenTimer = s.recentHitRegenDuration;
    }

    // 達人チャージ喪失（被弾前に持っていた達人チャージを先に喪失 → その後今回の被弾による鉄人チャージ獲得を判定）
    if (this.masterCharges > 0) {
      this._loseCharge('master', effects);
    }

    // 鉄人チャージ蓄積＆40%未満チェック
    this._onHpLost(lostHp, effects);

    return { outcome: 'hit', contactX: this.x, contactY: this.y, attackAngle };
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
    };
    const list = [baseBox];
    const extraAngles = this.getSaberExtraSlashAngles(this.saberAngle);
    for (const a of extraAngles) {
      list.push({ ...baseBox, angle: a });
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
    if (this.dodgeCooldownTimer > 0) this.dodgeCooldownTimer = Math.max(0, this.dodgeCooldownTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.evadeProcCooldown > 0) this.evadeProcCooldown = Math.max(0, this.evadeProcCooldown - dt);
    if (this.hurtInvulnTimer > 0) this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.saberCooldownTimer > 0) this.saberCooldownTimer = Math.max(0, this.saberCooldownTimer - dt);
    if (this.parryCooldownTimer > 0) this.parryCooldownTimer = Math.max(0, this.parryCooldownTimer - dt);
    if (this.parryFlashTimer > 0) this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    if (this.lowEnergyFlashTimer > 0) this.lowEnergyFlashTimer = Math.max(0, this.lowEnergyFlashTimer - dt);
    if (this.energyRegenDelayTimer > 0) this.energyRegenDelayTimer = Math.max(0, this.energyRegenDelayTimer - dt);
    if (this.healCooldownTimer > 0) this.healCooldownTimer = Math.max(0, this.healCooldownTimer - dt);
    if (this.healFlashTimer > 0) this.healFlashTimer = Math.max(0, this.healFlashTimer - dt);
    if (this.recentHitRegenTimer > 0) this.recentHitRegenTimer = Math.max(0, this.recentHitRegenTimer - dt);
    if (this.enemyAilmentTimer > 0) this.enemyAilmentTimer = Math.max(0, this.enemyAilmentTimer - dt);

    // CL-30-05: 覇者チャージ（5秒間獲得がないとすべて失う・SM-68共鳴対応）
    if (this.championCharges > 0) {
      this.championChargeTimer -= dt;
      if (this.championChargeTimer <= 0) {
        this._loseCharge('champion', effects);
      }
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

    // ---- 回避（Space） ----
    if (input.dodgePressed && this.dodgeTimer <= 0 && this.dodgeCooldownTimer <= 0) {
      if (this.canAffordEnergy(this.dodgeCost)) {
        this.consumeEnergy(this.dodgeCost, effects, true);
        this.dodgeTimer = PLAYER_CONFIG.dodgeDuration;
        this.dodgeInvulnDuration = this.getEffectiveDodgeInvuln();
        this.invulnTimer = this.dodgeInvulnDuration;
        this.dodgeCooldownTimer = this.dodgeCooldown;
        this.afterimageTimer = 0;

        this.isGuarding = false;
        this.parryTimer = 0;
        this.saberState = 'idle';
        this.beamActive = false;

        if (moveLen > 0) {
          this.dodgeDirX = moveX;
          this.dodgeDirY = moveY;
        } else {
          this.dodgeDirX = Math.cos(this.angle);
          this.dodgeDirY = Math.sin(this.angle);
        }
        effects.playDodge(this.x, this.y, this.radius, this.angle);
      } else {
        this.triggerLowEnergyFeedback(effects);
      }
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      this.vx = this.dodgeDirX * this.dodgeSpeed;
      this.vy = this.dodgeDirY * this.dodgeSpeed;
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = PLAYER_CONFIG.dodgeAfterimageInterval;
        const afterColor = this.invulnTimer > 0 ? '#9ca3af' : '#5cf2ff';
        effects.spawnAfterimage(this.x, this.y, this.radius, this.angle, afterColor, 0.19);
      }
      this._moveAndClamp(dt, arenaWidth, arenaHeight);
      return;
    }

    // ---- シールド／弾き（右クリック） ----
    if (input.shieldPressed) {
      this.beamActive = false;
      if (this.saberState !== 'active') {
        this.saberState = 'idle';
      }
      if (this.parryCooldownTimer <= 0 && this.saberState === 'idle') {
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

    // 通常防御の継続消費（防御時消費軽減が適用される）
    if (this.isNormalGuarding()) {
      this.consumeEnergy(this.guardDrainPerSec * dt, null, false);
      if (!this.bloodMagic && this.energy <= 0) {
        this.triggerGuardBreak(effects);
        return;
      }
    }

    // ---- メイン攻撃：SM-67（機銃以外装備不可）時は無効 ／ 熱武器 vs セイバー ----
    if (this.dualGunOnly) {
      this.beamActive = false;
      this.saberState = 'idle';
      this.incineratorStacks = 0;
      this.incineratorTimer = 0;
    } else if (this.isHeatWeaponEquipped()) {
      const spec = this.equippedMainWeapon;
      const wantBeam = Boolean(input.saberHeld || input.saberPressed) && !this.isShieldActive();
      if (wantBeam) {
        const modCostMult =
          Math.max(0.1, (this.mainModStats && this.mainModStats.energyCostMore) || 1) *
          Math.max(0.1, (this.mainModStats && this.mainModStats.heatEnergyCostMore) || 1);
        const heatCostPerSec = evalB(spec.energyCostPerSec || 24, this.skillStats?.heatEnergyCost, 0);
        const incinCostMult = this.incineratorStacks > 0 ? 1 + this.incineratorStacks * 0.02 : 1;
        const drainStep = heatCostPerSec * modCostMult * incinCostMult * dt;
        const startCost = evalB(spec.minEnergyToStart || 6, this.skillStats?.heatEnergyCost, 0) * modCostMult * incinCostMult;
        const canStart = this.beamActive
          ? this.canAffordEnergy(Math.max(0.15, drainStep))
          : this.canAffordEnergy(startCost);
        if (canStart) {
          this.isGuarding = false;
          this.beamActive = true;
          this.beamAngle = this.angle;
          this.beamPulse += dt * 26;
          this.consumeEnergy(drainStep, null, false);
          // SM-69 焼却者：熱武器を継続使用すると0.5秒ごとに焼却者スタックを獲得
          if (this.incineratorKeystone) {
            this.incineratorTimer += dt;
            while (this.incineratorTimer >= 0.5) {
              this.incineratorTimer -= 0.5;
              this.incineratorStacks += 1;
            }
          }
          if (effects && effects.audio && typeof effects.audio.playBeamHum === 'function') {
            effects.audio.playBeamHum();
          }
          if ((!this.bloodMagic && this.energy <= 0.1) || (this.bloodMagic && this.hp <= 2)) {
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
          this.incineratorStacks = 0;
          this.incineratorTimer = 0;
        }
      } else {
        this.beamActive = false;
        this.incineratorStacks = 0;
        this.incineratorTimer = 0;
      }
    } else if (
      input.saberPressed &&
      this.saberState === 'idle' &&
      this.saberCooldownTimer <= 0 &&
      !this.isParrying()
    ) {
      if (this.canAffordEnergy(this.saberCost)) {
        // CL-32-03: 近接攻撃時、25%の確率でエネルギーを消費しない
        const meleeFree =
          this.meleeFreeEnergyChancePct > 0 && Math.random() * 100 < this.meleeFreeEnergyChancePct;
        if (meleeFree) {
          if (effects) effects.spawnFloatingText(this.x, this.y - 30, 'FREE!', '#8cfaff', 0.85, 0.42);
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

        if (this.boomerangSaber) {
          // SM-66: ブーメラン投擲セイバー（マルチショットMODで角度ずらし追加投擲）
          this.saberCooldownTimer = Math.max(0.28, this.saberCooldown * 1.45);
          const count = 1 + ((this.mainModStats && this.mainModStats.extraProjectiles) || 0);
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
            });
          }
          effects.audio.playSaberSwing();
        } else {
          this.saberState = 'startup';
          this.saberTimer = this.saberStartup;
          this.saberCooldownTimer = this.saberCooldown;
        }
      } else {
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
        effects.playSaberSwing(
          this.x,
          this.y,
          this.saberAngle,
          this.saberArcAngle,
          this.saberRange,
          this.saberSwingDir
        );
        // CL-53-04: ライフ最大時、セイバーから光波が発射される（セイバーの1/2のダメージ）
        if (this.fullHpLightWave && this.hp >= this.maxHp - 0.5) {
          this.pendingActions.push({
            kind: 'light_wave',
            x: this.x + Math.cos(this.saberAngle) * 24,
            y: this.y + Math.sin(this.saberAngle) * 24,
            angle: this.saberAngle,
            damage: this.getEffectiveSaberDamage() * 0.5,
            range: this.saberRange * 3.6,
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
            '#6ef7ff',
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
    if (this.isNormalGuarding()) {
      speed *= PLAYER_CONFIG.guardMoveMultiplier;
    } else if (this.beamActive) {
      speed *= 0.78;
    } else if (this.saberState === 'active') {
      speed *= 0.72;
    }
    this.vx = moveX * speed;
    this.vy = moveY * speed;
    this._moveAndClamp(dt, arenaWidth, arenaHeight);

    // ---- エネルギー自動回復（血の代償時・ビーム照射中・通常防御中は回復しない）＆ HP自然回復 ----
    if (
      !this.bloodMagic &&
      !this.isNormalGuarding() &&
      !this.beamActive &&
      this.energyRegenDelayTimer <= 0 &&
      this.energy < this.maxEnergy
    ) {
      this.energy = Math.min(this.maxEnergy, this.energy + this.energyRegenRate * dt);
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
  }

  _updateSubWeapon(dt, effects = null) {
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

    if (isSlot2) {
      if (this.sub2FireCooldown > 0) this.sub2FireCooldown = Math.max(0, this.sub2FireCooldown - dt);
      if (this.sub2ReloadTimer > 0) {
        this.sub2ReloadTimer = Math.max(0, this.sub2ReloadTimer - dt);
        if (this.sub2ReloadTimer <= 0 && maxMag > 0) this.sub2Ammo = maxMag;
        return;
      }
    } else {
      if (this.subFireCooldown > 0) this.subFireCooldown = Math.max(0, this.subFireCooldown - dt);
      if (this.subReloadTimer > 0) {
        this.subReloadTimer = Math.max(0, this.subReloadTimer - dt);
        if (this.subReloadTimer <= 0 && maxMag > 0) this.subAmmo = maxMag;
        return;
      }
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

  _moveAndClamp(dt, arenaWidth, arenaHeight) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const pad = this.radius + 14;
    this.x = Math.max(pad, Math.min(arenaWidth - pad, this.x));
    this.y = Math.max(pad, Math.min(arenaHeight - pad, this.y));
  }

  draw(ctx) {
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

    // ---- シールド描画（シールド角度・360°全方向対応） ----
    if (this.isParrying() || this.isNormalGuarding()) {
      const fullCircle = this.fullCircleShield || this.shieldArcAngle >= Math.PI * 1.99;
      const half = this.shieldArcAngle * 0.5;
      const startA = fullCircle ? 0 : this.angle - half;
      const endA = fullCircle ? Math.PI * 2 : this.angle + half;
      const r = PLAYER_CONFIG.shieldDrawRadius;
      const parrying = this.isParrying();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      if (parrying) {
        const pulse = 0.75 + 0.25 * Math.sin(this.parryTimer * 65);
        ctx.strokeStyle = `rgba(110, 247, 255, ${0.42 * pulse})`;
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r, startA, endA);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, startA, endA);
        ctx.stroke();

        ctx.fillStyle = 'rgba(92, 242, 255, 0.14)';
        ctx.beginPath();
        if (!fullCircle) ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, startA, endA);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(66, 153, 255, 0.35)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, r, startA, endA);
        ctx.stroke();

        ctx.strokeStyle = '#66b2ff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, startA, endA);
        ctx.stroke();

        ctx.fillStyle = 'rgba(66, 153, 255, 0.09)';
        ctx.beginPath();
        if (!fullCircle) ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, startA, endA);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.parryFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.parryFlashTimer / 0.18;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (this.healFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.healFlashTimer / 0.28;
      ctx.strokeStyle = '#2ed573';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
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

    // ---- 鉄人チャージオーブ表示（エメラルド系シールドオーブ） ----
    if (this.ironCharges > 0) {
      const t = performance.now() * 0.0032;
      for (let i = 0; i < this.ironCharges; i++) {
        const a = t + (i / this.ironCharges) * Math.PI * 2 + 0.5;
        const ox = Math.cos(a) * (this.radius + 25);
        const oy = Math.sin(a) * (this.radius + 25);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(ox, oy, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    // ---- 熱武器ビーム（熱エリア・マルチショット複数本対応）描画 ----
    if (this.beamActive && this.isHeatWeaponEquipped()) {
      const beams = this.getActiveBeamAreas();
      const pulse = 0.88 + 0.12 * Math.sin(this.beamPulse);
      for (const beam of beams) {
        const startX = this.radius + 8;
        const endX = startX + beam.length;
        ctx.save();
        ctx.rotate(beam.angle);
        ctx.globalCompositeOperation = 'lighter';

        // 1. 熱エリア外郭（赤橙の広がり：ダメージ判定ゾーン）
        ctx.strokeStyle = `rgba(255, 72, 32, ${0.34 * pulse})`;
        ctx.lineWidth = beam.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();

        // 2. 熱エリア境界ライン（ゾーン視認用）
        ctx.strokeStyle = 'rgba(255, 160, 64, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(startX, -beam.halfWidth);
        ctx.lineTo(endX, -beam.halfWidth);
        ctx.moveTo(startX, beam.halfWidth);
        ctx.lineTo(endX, beam.halfWidth);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3. 中間プラズマ層（オレンジ〜黄金）
        ctx.strokeStyle = `rgba(255, 168, 48, ${0.72 * pulse})`;
        ctx.lineWidth = beam.width * 0.52;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();

        // 4. 中心白熱コア
        ctx.strokeStyle = '#fff5d6';
        ctx.lineWidth = Math.max(4, beam.width * 0.22 * pulse);
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.lineTo(endX, 0);
        ctx.stroke();

        // 5. 砲口＆先端熱フレア
        ctx.fillStyle = 'rgba(255, 196, 86, 0.78)';
        ctx.beginPath();
        ctx.arc(startX, 0, beam.halfWidth * 0.7 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 110, 48, 0.55)';
        ctx.beginPath();
        ctx.arc(endX, 0, beam.halfWidth * 0.9 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    // ---- 本体＆セイバー棒（または熱ビームエミッタ）描画 ----
    const dodgeInvuln = this.invulnTimer > 0;
    const dodging = this.dodgeTimer > 0;
    const hurtBlink = this.hurtInvulnTimer > 0 && Math.floor(this.hurtInvulnTimer * 26) % 2 === 0;

    // 回避無敵時間中：フェーズアウトを示す薄い灰色リング
    if (dodgeInvuln) {
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 188, 200, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 7, 0, Math.PI * 2);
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
      ctx.save();
      ctx.rotate(rodWorldAngle);

      if (this.saberState === 'active') {
        for (let i = 1; i <= 3; i++) {
          const offset = -this.saberSwingDir * i * 0.17;
          ctx.save();
          ctx.rotate(offset);
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = dodgeInvuln
            ? `rgba(160, 168, 180, ${(0.3 / i) * rodSwingGlow})`
            : `rgba(92, 242, 255, ${(0.38 / i) * rodSwingGlow})`;
          ctx.lineWidth = 8 - i;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(this.radius * 0.65, 0);
          ctx.lineTo(rodLength, 0);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.strokeStyle = dodgeInvuln ? '#6b7280' : '#94a3b8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.4, 0);
      ctx.lineTo(this.radius + 7, 0);
      ctx.stroke();

      ctx.save();
      if (!dodgeInvuln) ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = dodgeInvuln
        ? '#8b93a0'
        : rodSwingGlow > 0.7
          ? '#6ef7ff'
          : 'rgba(76, 232, 255, 0.85)';
      ctx.lineWidth = 7 + rodSwingGlow * 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.radius + 6, 0);
      ctx.lineTo(rodLength, 0);
      ctx.stroke();

      ctx.strokeStyle = dodgeInvuln ? '#cbd5e1' : '#ffffff';
      ctx.lineWidth = 2.6 + rodSwingGlow * 1.4;
      ctx.beginPath();
      ctx.moveTo(this.radius + 7, 0);
      ctx.lineTo(rodLength - 2, 0);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    ctx.rotate(bodyAngle);

    // 熱武器（ビーム）装備時の前方エミッタノズル
    if (this.isHeatWeaponEquipped()) {
      ctx.save();
      ctx.fillStyle = dodgeInvuln ? '#6b7280' : this.beamActive ? '#ffb347' : '#d97706';
      ctx.strokeStyle = dodgeInvuln ? '#9ca3af' : '#ff6b4a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(this.radius - 4, -6, 13, 12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = dodgeInvuln
      ? '#3f4550'
      : this.hitFlashTimer > 0
        ? '#ff5e6c'
        : this.guardBreakTimer > 0
          ? '#ff8c42'
          : this.bloodMagic
            ? '#321420'
            : '#16273b';
    ctx.strokeStyle = dodgeInvuln
      ? '#9ca3af'
      : this.hitFlashTimer > 0
        ? '#ffffff'
        : dodging
          ? '#8cfaff'
          : this.bloodMagic
            ? '#ff4757'
            : '#4ce8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dodgeInvuln
      ? '#aeb6c2'
      : this.hitFlashTimer > 0
        ? '#ffffff'
        : this.bloodMagic
          ? '#ff6b81'
          : '#6ef7ff';
    ctx.beginPath();
    ctx.moveTo(this.radius + 5, 0);
    ctx.lineTo(4, -8);
    ctx.lineTo(8, 0);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}

NS.PLAYER_CONFIG = PLAYER_CONFIG;
NS.normalizeAngle = normalizeAngle;
NS.Player = Player;
})(window.DanmakuProto = window.DanmakuProto || {});
