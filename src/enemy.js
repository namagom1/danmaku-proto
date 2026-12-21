(function (NS) {
'use strict';

const { Bullet, BULLET_CONFIG, normalizeAngle } = NS;

// ============================================================
// 敵（テスト用ボス）設定定数（調整用パラメータ）
// ============================================================
const ENEMY_CONFIG = {
  radius: 26,
  maxHp: 320,
  maxPosture: 100,
  moveSpeed: 150,

  // 体幹＆ブレイク
  breakDuration: 3.0, // ブレイク中の無防備時間（秒）
  breakDamageMultiplier: 2.75, // ブレイク中の被ダメージ倍率（2.5〜3倍）
  postureRegenDelay: 3.5, // 非ブレイク時、弾かれずに経過すると回復開始（秒）
  postureRegenRate: 10, // 体幹の自動回復速度 / 秒
  parryMeleePostureDamage: 35, // 近接弾き成功時の体幹ダメージ（3回で確実にブレイク）
  saberPostureChip: 3, // セイバー通常ヒット時の微小体幹ダメージ

  // 機敏なステップ移動（ちょこまか動き回るパラメータ）
  skitterSpeed: 465, // 短いステップ移動の初速
  skitterBurstMin: 0.12, // 1ステップの移動時間（最小）
  skitterBurstMax: 0.2, // 1ステップの移動時間（最大）
  skitterPauseMin: 0.05, // ステップ間の急停止・切り返しタメ（最小）
  skitterPauseMax: 0.11, // ステップ間の急停止・切り返しタメ（最大）

  // AI間合い・行動間隔
  closeRange: 175,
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
  lungePullbackDist: 42, // 突進前に後方へわずかに下がる予備動作距離
  lungeDuration: 0.19,
  lungeMaxDist: 340,
  lungeActive: 0.12,
  lungeSlashRange: 118,
  lungeSlashArc: (130 * Math.PI) / 180,
  lungeDamage: 24,
  lungeRecover: 0.42,

  // 弾丸チャージ粒子
  shotGatherInterval: 0.028,

  // 近距離：薙ぎ払い
  sweepTelegraph: 0.5,
  sweepLockRemaining: 0.18,
  sweepActive: 0.12,
  sweepRange: 132,
  sweepArc: (145 * Math.PI) / 180,
  sweepDamage: 22,
  sweepRecover: 0.36,

  // 近距離：2連撃
  combo1Telegraph: 0.46,
  combo1LockRemaining: 0.16,
  combo1Active: 0.11,
  comboBetweenDelay: 0.13,
  combo2Telegraph: 0.36,
  combo2LockRemaining: 0.14,
  combo2Active: 0.12,
  comboRange: 128,
  comboArc: (138 * Math.PI) / 180,
  comboDamage: 18,
  comboRecover: 0.46,

  // 予備動作の直前フラッシュ（弾きタイミング合図）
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
    const muzzleDist = this.radius + 10;
    const bx = this.x + Math.cos(angle) * muzzleDist;
    const by = this.y + Math.sin(angle) * muzzleDist;
    bullets.push(new Bullet(bx, by, angle, { owner: 'enemy', speed }));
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
    const travel = Math.min(ENEMY_CONFIG.lungeMaxDist, Math.max(90, dist - 48));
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
      ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe066';
      ctx.fillText(`BREAK x${ENEMY_CONFIG.breakDamageMultiplier}`, 0, -this.radius - 22);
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
        bladeAngle = -this.swingDir * (0.8 + 0.55 * ease);
        bladeLen = 46 + 18 * ease;
        bladeColor = isSweepOrComboGlint ? '#fff3b0' : 'rgba(255, 96, 56, 0.92)';
        bladeWidth = isSweepOrComboGlint ? 9 : 6.5;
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
        bladeWidth = 10;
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
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.5, 0);
      ctx.lineTo(this.radius + bladeLen - 2, 0);
      ctx.stroke();
      ctx.restore();
    }

    // 外殻八角形
    ctx.fillStyle = bodyFill;
    ctx.strokeStyle = bodyStroke;
    ctx.lineWidth = 3.5;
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

    // 前方ブレード突起（向きの明示）
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.moveTo(this.radius + 9, 0);
    ctx.lineTo(this.radius - 8, -10);
    ctx.lineTo(this.radius - 3, 0);
    ctx.lineTo(this.radius - 8, 10);
    ctx.closePath();
    ctx.fill();

    // 中心コア
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    // 弾丸チャージ中の赤いエネルギーコア（赤い粒子の収束先）
    if (isShotTelegraph) {
      const p =
        this.phase === 'telegraph'
          ? telegraphProgress
          : 0.65 + 0.35 * (1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration));
      const orbR = 4 + p * 8.5;
      const mx = this.radius + 10;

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
      const size = 26 + t * 24;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-size, 0);
      ctx.lineTo(size, 0);
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 10 + t * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

NS.ENEMY_CONFIG = ENEMY_CONFIG;
NS.Enemy = Enemy;
})(window.DanmakuProto = window.DanmakuProto || {});
