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
  saberCost: 16,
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
  dodgeInvulnDuration: 0.2,
  dodgeCooldown: 0.34,
  dodgeAfterimageInterval: 0.04,

  // セイバー（近接扇状斬撃）
  saberRange: 100,
  saberArcAngle: (118 * Math.PI) / 180,
  saberDamage: 15,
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

class Player {
  constructor(x, y) {
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.radius = PLAYER_CONFIG.radius;

    this.hp = PLAYER_CONFIG.maxHp;
    this.maxHp = PLAYER_CONFIG.maxHp;
    this.energy = PLAYER_CONFIG.maxEnergy;
    this.maxEnergy = PLAYER_CONFIG.maxEnergy;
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

    // セイバー
    this.saberState = 'idle'; // 'idle' | 'startup' | 'active' | 'recovery'
    this.saberTimer = 0;
    this.saberCooldownTimer = 0;
    this.saberAngle = 0;
    this.saberSwingDir = 1;
    this.saberSwingId = 0;

    // シールド／弾き
    this.shieldHeld = false;
    this.parryTimer = 0;
    this.parryCooldownTimer = 0;
    this.isGuarding = false;
    this.guardBreakTimer = 0;
    this.parryFlashTimer = 0;

    // 回復アイテム
    this.healsRemaining = PLAYER_CONFIG.maxHeals;
    this.healCooldownTimer = 0;
    this.healFlashTimer = 0;
  }

  tryHeal(effects) {
    if (this.hp <= 0 || this.healsRemaining <= 0 || this.healCooldownTimer > 0) {
      return false;
    }
    if (this.hp >= this.maxHp) {
      effects.spawnFloatingText(this.x, this.y - 28, 'HP FULL', '#93c5fd', 0.9, 0.5);
      return false;
    }
    const amount = Math.round(this.maxHp * PLAYER_CONFIG.healRatio);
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
    return this.isGuarding && this.parryTimer <= 0 && this.guardBreakTimer <= 0 && this.dodgeTimer <= 0;
  }

  isShieldActive() {
    return this.isParrying() || this.isNormalGuarding();
  }

  isAngleInShield(sourceAngle) {
    const diff = Math.abs(normalizeAngle(sourceAngle - this.angle));
    return diff <= PLAYER_CONFIG.shieldArcAngle * 0.5;
  }

  consumeEnergy(amount) {
    this.energy = Math.max(0, this.energy - amount);
    this.energyRegenDelayTimer = PLAYER_CONFIG.energyRegenDelay;
  }

  restoreEnergy(amount) {
    this.energy = Math.min(this.maxEnergy, this.energy + amount);
  }

  triggerLowEnergyFeedback(effects) {
    this.lowEnergyFlashTimer = 0.28;
    effects.playLowEnergy();
  }

  triggerGuardBreak(effects) {
    this.energy = 0;
    this.isGuarding = false;
    this.parryTimer = 0;
    this.saberState = 'idle';
    this.guardBreakTimer = PLAYER_CONFIG.guardBreakStagger;
    this.energyRegenDelayTimer = PLAYER_CONFIG.guardBreakStagger;
    effects.playGuardBreak(this.x, this.y);
  }

  /**
   * 敵からの攻撃（弾丸または近接）を受けた時の優先判定
   * 優先順: 無敵回避 > 前方120度弾き > 前方120度通常防御 > 被弾無敵 > 被弾
   */
  resolveIncomingAttack(sourceX, sourceY, damage, type, effects) {
    if (this.dodgeTimer > 0 || this.invulnTimer > 0) {
      return { outcome: 'dodged' };
    }

    const attackAngle = Math.atan2(sourceY - this.y, sourceX - this.x);
    const contactX = this.x + Math.cos(attackAngle) * PLAYER_CONFIG.shieldDrawRadius;
    const contactY = this.y + Math.sin(attackAngle) * PLAYER_CONFIG.shieldDrawRadius;
    const inShield = this.isAngleInShield(attackAngle);

    // 1. 弾き（ジャストガード）
    if (inShield && this.isParrying()) {
      // 成功時はクールダウンを即時リセット（3連射弾・2連撃の連続パリィ対応）
      this.parryCooldownTimer = 0;
      this.parryFlashTimer = 0.18;
      const gain =
        type === 'melee'
          ? PLAYER_CONFIG.parryMeleeEnergyGain
          : PLAYER_CONFIG.parryBulletEnergyGain;
      this.restoreEnergy(gain);
      return { outcome: 'parry', contactX, contactY, attackAngle };
    }

    // 2. 通常防御
    if (inShield && this.isNormalGuarding()) {
      const cost =
        type === 'melee'
          ? PLAYER_CONFIG.guardMeleeCost
          : PLAYER_CONFIG.guardBulletCost;
      this.consumeEnergy(cost);
      if (this.energy <= 0) {
        this.triggerGuardBreak(effects);
        return { outcome: 'guard_break', contactX, contactY, attackAngle };
      }
      return { outcome: 'guard', contactX, contactY, attackAngle };
    }

    // 3. 被弾直後の無敵
    if (this.hurtInvulnTimer > 0) {
      return { outcome: 'invuln' };
    }

    // 4. 被弾
    this.hp = Math.max(0, this.hp - damage);
    this.hurtInvulnTimer = PLAYER_CONFIG.hurtInvulnDuration;
    this.hitFlashTimer = 0.2;
    return { outcome: 'hit', contactX: this.x, contactY: this.y, attackAngle };
  }

  getActiveSaberHitbox() {
    if (this.saberState !== 'active') return null;
    return {
      x: this.x,
      y: this.y,
      angle: this.saberAngle,
      range: PLAYER_CONFIG.saberRange,
      arcAngle: PLAYER_CONFIG.saberArcAngle,
      damage: PLAYER_CONFIG.saberDamage,
      swingId: this.saberSwingId,
    };
  }

  update(dt, input, arenaWidth, arenaHeight, effects) {
    // タイマー減算
    if (this.dodgeCooldownTimer > 0) this.dodgeCooldownTimer = Math.max(0, this.dodgeCooldownTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtInvulnTimer > 0) this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.saberCooldownTimer > 0) this.saberCooldownTimer = Math.max(0, this.saberCooldownTimer - dt);
    if (this.parryCooldownTimer > 0) this.parryCooldownTimer = Math.max(0, this.parryCooldownTimer - dt);
    if (this.parryFlashTimer > 0) this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    if (this.lowEnergyFlashTimer > 0) this.lowEnergyFlashTimer = Math.max(0, this.lowEnergyFlashTimer - dt);
    if (this.energyRegenDelayTimer > 0) this.energyRegenDelayTimer = Math.max(0, this.energyRegenDelayTimer - dt);
    if (this.healCooldownTimer > 0) this.healCooldownTimer = Math.max(0, this.healCooldownTimer - dt);
    if (this.healFlashTimer > 0) this.healFlashTimer = Math.max(0, this.healFlashTimer - dt);

    // 回復アイテム使用（Rキー）
    if (input.healPressed) {
      this.tryHeal(effects);
    }

    // 照準（フォーカスモード時はロックオン対象方向、通常時はマウス方向）
    if (this.dodgeTimer <= 0 && this.guardBreakTimer <= 0) {
      const aimX = input.aimX !== undefined ? input.aimX : input.mouseX;
      const aimY = input.aimY !== undefined ? input.aimY : input.mouseY;
      this.angle = Math.atan2(aimY - this.y, aimX - this.x);
    }

    // ガードブレイク硬直処理
    if (this.guardBreakTimer > 0) {
      this.guardBreakTimer = Math.max(0, this.guardBreakTimer - dt);
      this.isGuarding = false;
      this.parryTimer = 0;
      this.vx *= Math.pow(0.85, dt * 60);
      this.vy *= Math.pow(0.85, dt * 60);
      this._moveAndClamp(dt, arenaWidth, arenaHeight);
      return;
    }

    // 入力正規化
    let moveX = input.moveX;
    let moveY = input.moveY;
    const moveLen = Math.hypot(moveX, moveY);
    if (moveLen > 0) {
      moveX /= moveLen;
      moveY /= moveLen;
    }

    // ---- 回避（Space）：斬撃硬直やガードからも素早くキャンセル可能 ----
    if (input.dodgePressed && this.dodgeTimer <= 0 && this.dodgeCooldownTimer <= 0) {
      if (this.energy >= PLAYER_CONFIG.dodgeCost) {
        this.consumeEnergy(PLAYER_CONFIG.dodgeCost);
        this.dodgeTimer = PLAYER_CONFIG.dodgeDuration;
        this.invulnTimer = PLAYER_CONFIG.dodgeInvulnDuration;
        this.dodgeCooldownTimer = PLAYER_CONFIG.dodgeCooldown;
        this.afterimageTimer = 0;

        // ガードや斬撃をキャンセルして回避
        this.isGuarding = false;
        this.parryTimer = 0;
        this.saberState = 'idle';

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

    // ---- 回避実行中 ----
    if (this.dodgeTimer > 0) {
      this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
      this.vx = this.dodgeDirX * PLAYER_CONFIG.dodgeSpeed;
      this.vy = this.dodgeDirY * PLAYER_CONFIG.dodgeSpeed;
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = PLAYER_CONFIG.dodgeAfterimageInterval;
        effects.spawnAfterimage(this.x, this.y, this.radius, this.angle, '#5cf2ff', 0.19);
      }
      this._moveAndClamp(dt, arenaWidth, arenaHeight);
      return;
    }

    // ---- シールド／弾き（右クリック） ----
    // 斬撃リカバリ中や開始直後でも右クリックで弾きへキャンセル可能にして応答性を高める
    if (input.shieldPressed) {
      if (this.saberState !== 'active') {
        this.saberState = 'idle';
      }
      if (this.parryCooldownTimer <= 0 && this.saberState === 'idle') {
        this.parryTimer = PLAYER_CONFIG.parryWindow;
        this.parryCooldownTimer = PLAYER_CONFIG.parryWindow + PLAYER_CONFIG.parryCooldown;
        this.isGuarding = false;
      }
    }

    this.shieldHeld = input.shieldHeld;

    if (this.parryTimer > 0) {
      this.parryTimer = Math.max(0, this.parryTimer - dt);
      // 弾き受付終了後も押し続けていてエネルギーがあれば通常防御へ移行
      if (this.parryTimer <= 0 && this.shieldHeld && this.saberState === 'idle' && this.energy > 0) {
        this.isGuarding = true;
      }
    } else if (this.shieldHeld && this.saberState === 'idle') {
      if (this.energy > 0) {
        this.isGuarding = true;
      } else {
        this.isGuarding = false;
      }
    } else {
      this.isGuarding = false;
    }

    // 通常防御の継続エネルギー消費
    if (this.isNormalGuarding()) {
      this.consumeEnergy(PLAYER_CONFIG.guardDrainPerSec * dt);
      if (this.energy <= 0) {
        this.triggerGuardBreak(effects);
        return;
      }
    }

    // ---- セイバー（左クリック） ----
    if (
      input.saberPressed &&
      this.saberState === 'idle' &&
      this.saberCooldownTimer <= 0 &&
      !this.isParrying()
    ) {
      if (this.energy >= PLAYER_CONFIG.saberCost) {
        this.consumeEnergy(PLAYER_CONFIG.saberCost);
        this.isGuarding = false;
        this.saberState = 'startup';
        this.saberTimer = PLAYER_CONFIG.saberStartup;
        this.saberCooldownTimer = PLAYER_CONFIG.saberCooldown;
        this.saberAngle = this.angle;
        this.saberSwingDir *= -1;
        this.saberSwingId += 1;
      } else {
        this.triggerLowEnergyFeedback(effects);
      }
    }

    // セイバーステート進行
    if (this.saberState !== 'idle') {
      this.saberTimer -= dt;
      if (this.saberState === 'startup' && this.saberTimer <= 0) {
        this.saberState = 'active';
        this.saberTimer = PLAYER_CONFIG.saberActive;
        this.saberAngle = this.angle;
        effects.playSaberSwing(
          this.x,
          this.y,
          this.saberAngle,
          PLAYER_CONFIG.saberArcAngle,
          PLAYER_CONFIG.saberRange,
          this.saberSwingDir
        );
      } else if (this.saberState === 'active' && this.saberTimer <= 0) {
        this.saberState = 'recovery';
        this.saberTimer = PLAYER_CONFIG.saberRecovery;
      } else if (this.saberState === 'recovery' && this.saberTimer <= 0) {
        this.saberState = 'idle';
      }
    }

    // ---- 移動速度計算 ----
    let speed = PLAYER_CONFIG.moveSpeed;
    if (this.isNormalGuarding()) {
      speed *= PLAYER_CONFIG.guardMoveMultiplier;
    } else if (this.saberState === 'active') {
      speed *= 0.72;
    }
    this.vx = moveX * speed;
    this.vy = moveY * speed;
    this._moveAndClamp(dt, arenaWidth, arenaHeight);

    // ---- エネルギー自動回復（非消費時） ----
    if (!this.isNormalGuarding() && this.energyRegenDelayTimer <= 0 && this.energy < this.maxEnergy) {
      this.energy = Math.min(this.maxEnergy, this.energy + PLAYER_CONFIG.energyRegenRate * dt);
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

    // ガードブレイク硬直の視覚表現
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

    // ---- シールド描画（前方120度） ----
    if (this.isParrying() || this.isNormalGuarding()) {
      const half = PLAYER_CONFIG.shieldArcAngle * 0.5;
      const startA = this.angle - half;
      const endA = this.angle + half;
      const r = PLAYER_CONFIG.shieldDrawRadius;
      const parrying = this.isParrying();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      if (parrying) {
        // 弾き受付中：高輝度シアン〜白のエネルギーシールド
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

        // 120度境界を示す薄いガイド扇
        ctx.fillStyle = 'rgba(92, 242, 255, 0.14)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, startA, endA);
        ctx.closePath();
        ctx.fill();
      } else {
        // 通常防御中：青の半透明シールド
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
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, startA, endA);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 弾き成功直後のオーラフラッシュ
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

    // 回復直後のグリーンオーラ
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

    // ---- プレイヤー本体＆セイバー棒描画 ----
    const dodging = this.dodgeTimer > 0 || this.invulnTimer > 0;
    const hurtBlink = this.hurtInvulnTimer > 0 && Math.floor(this.hurtInvulnTimer * 26) % 2 === 0;

    // 振り動作に応じたセイバー棒の角度・長さ・本体のわずかなひねりを計算
    const halfSweep = PLAYER_CONFIG.saberArcAngle * 0.6;
    let bodyAngle = this.angle;
    let showSaberRod = !this.isShieldActive() && this.guardBreakTimer <= 0;
    let rodWorldAngle = this.angle + this.saberSwingDir * 0.78;
    let rodLength = 42;
    let rodSwingGlow = 0;

    if (this.saberState === 'startup') {
      const p = 1 - Math.max(0, this.saberTimer) / PLAYER_CONFIG.saberStartup;
      const ease = 1 - Math.pow(1 - p, 2);
      const startAngle = this.saberAngle - this.saberSwingDir * halfSweep;
      rodWorldAngle = startAngle;
      bodyAngle = this.saberAngle - this.saberSwingDir * 0.24 * ease;
      rodLength = 52 + 24 * ease;
      rodSwingGlow = 0.55;
      showSaberRod = true;
    } else if (this.saberState === 'active') {
      const p = 1 - Math.max(0, this.saberTimer) / PLAYER_CONFIG.saberActive;
      const ease = 1 - Math.pow(1 - p, 3);
      const startAngle = this.saberAngle - this.saberSwingDir * halfSweep;
      const endAngle = this.saberAngle + this.saberSwingDir * halfSweep;
      rodWorldAngle = startAngle + (endAngle - startAngle) * ease;
      bodyAngle = this.saberAngle + this.saberSwingDir * (-0.24 + 0.52 * ease);
      rodLength = PLAYER_CONFIG.saberRange - 4;
      rodSwingGlow = 1;
      showSaberRod = true;
    } else if (this.saberState === 'recovery') {
      const p = 1 - Math.max(0, this.saberTimer) / PLAYER_CONFIG.saberRecovery;
      const ease = p * p;
      const followAngle = this.saberAngle + this.saberSwingDir * (halfSweep + 0.14);
      const nextReady = this.angle + this.saberSwingDir * 0.78;
      const diff = normalizeAngle(nextReady - followAngle);
      rodWorldAngle = followAngle + diff * ease;
      bodyAngle = this.angle + this.saberSwingDir * 0.28 * (1 - ease);
      rodLength = (PLAYER_CONFIG.saberRange - 4) * (1 - ease) + 42 * ease;
      rodSwingGlow = 0.45 * (1 - ease);
      showSaberRod = !this.isShieldActive() && this.guardBreakTimer <= 0;
    }

    if (dodging) {
      ctx.globalAlpha = 0.65;
    } else if (hurtBlink) {
      ctx.globalAlpha = 0.5;
    }

    // 棒（セイバー）の描画（敵のブレードと同様のエネルギー棒表現）
    if (showSaberRod) {
      ctx.save();
      ctx.rotate(rodWorldAngle);

      // スイング中の残像ブレード（棒を勢いよく振っている軌跡）
      if (this.saberState === 'active') {
        const trailSteps = 3;
        for (let i = 1; i <= trailSteps; i++) {
          const offset = -this.saberSwingDir * i * 0.17;
          ctx.save();
          ctx.rotate(offset);
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(92, 242, 255, ${(0.38 / i) * rodSwingGlow})`;
          ctx.lineWidth = 8 - i;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(this.radius * 0.65, 0);
          ctx.lineTo(rodLength, 0);
          ctx.stroke();
          ctx.restore();
        }
      }

      // グリップ（柄）
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.4, 0);
      ctx.lineTo(this.radius + 7, 0);
      ctx.stroke();

      // エネルギー棒本体（外光＋白芯）
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rodSwingGlow > 0.7 ? '#6ef7ff' : 'rgba(76, 232, 255, 0.85)';
      ctx.lineWidth = 7 + rodSwingGlow * 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.radius + 6, 0);
      ctx.lineTo(rodLength, 0);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6 + rodSwingGlow * 1.4;
      ctx.beginPath();
      ctx.moveTo(this.radius + 7, 0);
      ctx.lineTo(rodLength - 2, 0);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    ctx.rotate(bodyAngle);

    // ベース円
    ctx.fillStyle =
      this.hitFlashTimer > 0
        ? '#ff5e6c'
        : this.guardBreakTimer > 0
          ? '#ff8c42'
          : '#16273b';
    ctx.strokeStyle =
      this.hitFlashTimer > 0
        ? '#ffffff'
        : dodging
          ? '#8cfaff'
          : '#4ce8ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 向きを示す前方の尖ったバイザー／コア
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#6ef7ff';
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
