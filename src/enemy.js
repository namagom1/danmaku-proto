(function (NS) {
'use strict';

const { Bullet, BULLET_CONFIG, normalizeAngle } = NS;

// ============================================================
// 敵（テスト用ボス）設定定数（調整用パラメータ）
// ============================================================
const ENEMY_CONFIG = {
  radius: 52, // 従来の約2倍サイズ
  maxHp: 360,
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
  shooterProgressValue: 13,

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
  saberProgressValue: 15,
  parryGlintLeadTime: 0.15,
};

class Enemy {
  constructor(x, y) {
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.PI;
    this.radius = ENEMY_CONFIG.radius;

    this.hp = ENEMY_CONFIG.maxHp;
    this.maxHp = ENEMY_CONFIG.maxHp;
    this.posture = ENEMY_CONFIG.maxPosture;
    this.maxPosture = ENEMY_CONFIG.maxPosture;
    this.postureRegenDelayTimer = 0;

    this.isBroken = false;
    this.breakTimer = 0;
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
        damage: ENEMY_CONFIG.sweepDamage,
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
        damage: ENEMY_CONFIG.comboDamage,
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
        damage: ENEMY_CONFIG.lungeDamage,
      };
    }
    return null;
  }

  markMeleeResolved() {
    this.attackHitResolved = true;
  }

  onMeleeParried(playerX, playerY, effects) {
    this.attackHitResolved = true;
    this.posture = Math.max(0, this.posture - ENEMY_CONFIG.parryMeleePostureDamage);
    this.postureRegenDelayTimer = ENEMY_CONFIG.postureRegenDelay;
    this.parryStaggerTimer = 0.14;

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

  takeDamage(rawDamage, postureChip, effects) {
    const isBreakCrit = this.isBroken;
    const multiplier = isBreakCrit ? ENEMY_CONFIG.breakDamageMultiplier : 1;
    const finalDamage = rawDamage * multiplier;

    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.13;

    let broke = false;
    if (!this.isBroken && postureChip > 0) {
      this.posture = Math.max(0, this.posture - postureChip);
      this.postureRegenDelayTimer = ENEMY_CONFIG.postureRegenDelay;
      if (this.posture <= 0) {
        this.enterBreak(effects);
        broke = true;
      }
    }

    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit);
    return { finalDamage, isBreakCrit, broke };
  }

  enterBreak(effects) {
    this.isBroken = true;
    this.posture = 0;
    this.breakTimer = ENEMY_CONFIG.breakDuration;
    this.state = 'broken';
    this.phase = 'idle';
    this.attackHitResolved = true;
    this.vx = 0;
    this.vy = 0;
    effects.playEnemyBreak(this.x, this.y);
  }

  update(dt, player, arenaWidth, arenaHeight, bullets, effects) {
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.parryStaggerTimer > 0) this.parryStaggerTimer = Math.max(0, this.parryStaggerTimer - dt);

    // ---- 飛来登場演出 ----
    if (this.state === 'entering') {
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
    bullets.push(new Bullet(bx, by, angle, { owner: 'enemy', speed, sourceEnemy: this }));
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
  drawTelegraph() {}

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
      const ratio = Math.max(0, this.breakTimer / ENEMY_CONFIG.breakDuration);
      const pulse = 0.6 + 0.4 * Math.sin(this.breakTimer * 18);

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
      ctx.fillText(`BREAK x${ENEMY_CONFIG.breakDamageMultiplier}`, 0, -this.radius - 26);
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

    // 外殻八角形（2倍サイズに合わせた重厚なシルエット）
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = bodyStroke;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
      const r = i % 2 === 0 ? this.radius : this.radius * 0.92;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 内側装甲リング
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // 前方ブレード突起（向きの明示）
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(this.radius + 14, 0);
    ctx.lineTo(this.radius - 14, -17);
    ctx.lineTo(this.radius - 4, 0);
    ctx.lineTo(this.radius - 14, 17);
    ctx.closePath();
    ctx.fill();

    // 中心コア
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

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
    this.x = startX;
    this.y = startY;
    this.startX = startX;
    this.startY = startY;
    this.targetX = targetX;
    this.targetY = targetY;
    this.radius = MOB_CONFIG.shooterRadius;
    this.hp = MOB_CONFIG.shooterMaxHp;
    this.maxHp = MOB_CONFIG.shooterMaxHp;
    this.alive = true;
    this.progressValue = MOB_CONFIG.shooterProgressValue;

    this.angle = Math.atan2(targetY - startY, targetX - startX);
    this.state = 'entering'; // 'entering' | 'hover' | 'telegraph'
    this.timer = MOB_CONFIG.shooterFlyDuration;
    this.chargeParticleTimer = 0;
    this.hitFlashTimer = 0;
    this.lastHitSaberSwingId = -1;
    this.bobPhase = Math.random() * Math.PI * 2;
  }

  getActiveMeleeAttack() {
    return null;
  }

  takeDamage(rawDamage, effects) {
    this.hp = Math.max(0, this.hp - rawDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, rawDamage, false);
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, '#ff3b6b');
      return { defeated: true };
    }
    return { defeated: false };
  }

  update(dt, player, _arenaWidth, _arenaHeight, bullets, effects) {
    if (!this.alive) return;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    this.bobPhase += dt * 4.5;

    const angleToPlayer = Math.atan2(player.y - this.y, player.x - this.x);

    if (this.state === 'entering') {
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
            damage: MOB_CONFIG.shooterBulletDamage,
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
    this.x = startX;
    this.y = startY;
    this.radius = MOB_CONFIG.saberRadius;
    this.hp = MOB_CONFIG.saberMaxHp;
    this.maxHp = MOB_CONFIG.saberMaxHp;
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
      damage: MOB_CONFIG.saberDamage,
    };
  }

  markMeleeResolved() {
    this.attackHitResolved = true;
  }

  onMeleeParried(playerX, playerY, effects) {
    this.attackHitResolved = true;
    this.state = 'stunned';
    this.timer = MOB_CONFIG.saberParryStun;
    const pushAngle = Math.atan2(this.y - playerY, this.x - playerX);
    this.x += Math.cos(pushAngle) * 28;
    this.y += Math.sin(pushAngle) * 28;
    effects.spawnFloatingText(this.x, this.y - 26, 'STUN!', '#ffe066', 1.0, 0.6);
    return { broke: false };
  }

  takeDamage(rawDamage, effects) {
    const isStunCrit = this.state === 'stunned';
    const finalDamage = rawDamage * (isStunCrit ? MOB_CONFIG.saberStunDamageMult : 1);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.12;
    effects.playHitEnemy(this.x, this.y, finalDamage, isStunCrit);
    if (this.hp <= 0) {
      this.alive = false;
      effects.playMobDefeat(this.x, this.y, '#ff8c42');
      return { defeated: true, isStunCrit };
    }
    return { defeated: false, isStunCrit };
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

NS.ENEMY_CONFIG = ENEMY_CONFIG;
NS.MOB_CONFIG = MOB_CONFIG;
NS.Enemy = Enemy;
NS.MobShooter = MobShooter;
NS.MobSaber = MobSaber;
})(window.DanmakuProto = window.DanmakuProto || {});
