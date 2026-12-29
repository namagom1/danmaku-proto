(function (NS) {
'use strict';

const { Bullet, BULLET_CONFIG, Missile, segmentCircleIntersects, normalizeAngle } = NS;
const H = NS.enemyHelpers;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function drawLightningArc(ctx, x1, y1, x2, y2, color = '#5cf2ff', alpha = 1) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  const steps = Math.max(4, Math.min(14, Math.floor(dist / 28)));
  const nx = -dy / dist;
  const ny = dx / dist;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;

  const pts = [{ x: x1, y: y1 }];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jitter = (Math.random() - 0.5) * 26;
    pts.push({
      x: x1 + dx * t + nx * jitter,
      y: y1 + dy * t + ny * jitter,
    });
  }
  pts.push({ x: x2, y: y2 });

  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

function drawBossBeam(ctx, x, y, angle, length, width, isTelegraph, chargeRatio = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalCompositeOperation = 'lighter';

  if (isTelegraph) {
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.03);
    ctx.strokeStyle = `rgba(255, 80, 40, ${0.22 + 0.45 * chargeRatio * pulse})`;
    ctx.lineWidth = Math.max(3, width * (1.15 - chargeRatio * 0.8));
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = `rgba(255, 224, 102, ${0.45 + 0.45 * chargeRatio})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();
  } else {
    const pulse = 0.88 + 0.12 * Math.sin(performance.now() * 0.045);
    ctx.strokeStyle = `rgba(255, 68, 28, ${0.42 * pulse})`;
    ctx.lineWidth = width * 1.15;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 168, 48, ${0.78 * pulse})`;
    ctx.lineWidth = width * 0.58;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();

    ctx.strokeStyle = '#fff8dc';
    ctx.lineWidth = Math.max(5, width * 0.24 * pulse);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================
// 共通ボス基底クラス（HP・体幹・ブレイク・パリィ処理・登場演出）
// ============================================================
class BaseBoss {
  constructor(cfg) {
    this.cfg = cfg;
    this.bossName = cfg.bossName;
    this.radius = cfg.radius;
    this.reset(800, 340);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = Math.PI;
    this.radius = this.cfg.radius;

    const diff = H.getDiffScale();
    this.damageMult = diff.damageMult;
    this.baseDamageReductionPct = H.ENEMY_BASE_DR_BOSS ?? 40;
    const baseHp = this.isUber ? (this.cfg.uberBaseHp || 1440) : this.cfg.maxHp;
    this.maxHp = Math.round(baseHp * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(this.cfg.maxPosture * diff.postureMult);
    this.posture = this.maxPosture;
    this.postureRegenDelayTimer = 0;
    this.uberComboStreak = 0;

    this.isBroken = false;
    this.breakTimer = 0;
    this.currentBreakDuration = this.cfg.breakDuration || 3.0;
    this.hitFlashTimer = 0;
    this.parryStaggerTimer = 0;
    this.lastHitSaberSwingId = -1;

    this.state = 'idle';
    this.phase = 'idle';
    this.stateTimer = 0.7;
    this.phaseTimer = 0;
    this.phaseDuration = 0;
    this.attackAngle = Math.PI;
    this.swingDir = 1;
    this.activeAttackId = 0;
    this.attackHitResolved = false;

    this.entranceStartX = x;
    this.entranceStartY = y;
    this.entranceTargetX = x;
    this.entranceTargetY = y;
    this.entranceTimer = 0;
    this.entranceLanded = false;
    this.animTime = 0;
    this.arcVisuals = [];
    this.ailments = null;
    this.heatBurn = null;
  }

  startEntrance(startX, startY, targetX, targetY) {
    this.reset(targetX, targetY);
    this.x = startX;
    this.y = startY;
    this.entranceStartX = startX;
    this.entranceStartY = startY;
    this.entranceTargetX = targetX;
    this.entranceTargetY = targetY;
    this.entranceTimer = 0.72;
    this.entranceLanded = false;
    this.state = 'entering';
    this.phase = 'fly';
    this.angle = Math.atan2(targetY - startY, targetX - startX);
  }

  _updateEntrance(dt, effects) {
    if (this.phase === 'fly') {
      this.entranceTimer -= dt;
      const p = 1 - Math.max(0, this.entranceTimer) / 0.72;
      const ease = 1 - Math.pow(1 - p, 3);
      this.x = this.entranceStartX + (this.entranceTargetX - this.entranceStartX) * ease;
      this.y = this.entranceStartY + (this.entranceTargetY - this.entranceStartY) * ease;
      if (this.entranceTimer <= 0) {
        this.x = this.entranceTargetX;
        this.y = this.entranceTargetY;
        this.phase = 'land_pause';
        this.entranceTimer = 0.5;
        if (!this.entranceLanded) {
          this.entranceLanded = true;
          effects.playBossLand(this.x, this.y);
        }
      }
    } else {
      this.entranceTimer -= dt;
      if (this.entranceTimer <= 0) {
        this.state = 'neutral';
        this.phase = 'idle';
        this.stateTimer = 0.55;
      }
    }
  }

  _updateCommonTimers(dt) {
    this.animTime += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.parryStaggerTimer > 0) this.parryStaggerTimer = Math.max(0, this.parryStaggerTimer - dt);
    for (let i = this.arcVisuals.length - 1; i >= 0; i--) {
      this.arcVisuals[i].life -= dt;
      if (this.arcVisuals[i].life <= 0) this.arcVisuals.splice(i, 1);
    }
    if (this.isBroken) {
      this.breakTimer -= dt;
      if (this.breakTimer <= 0) {
        this.isBroken = false;
        this.posture = this.maxPosture;
        this.state = 'neutral';
        this.phase = 'idle';
        this.stateTimer = 0.5;
      }
      return true;
    }
    if (this.postureRegenDelayTimer > 0) {
      this.postureRegenDelayTimer = Math.max(0, this.postureRegenDelayTimer - dt);
    } else if (this.posture < this.maxPosture) {
      this.posture = Math.min(this.maxPosture, this.posture + 9 * dt);
    }
    return false;
  }

  _clampArena(arenaW, arenaH, padExtra = 18) {
    const pad = this.radius + padExtra;
    this.x = clamp(this.x, pad, arenaW - pad);
    this.y = clamp(this.y, pad, arenaH - pad);
  }

  /**
   * 画面端張り付き防止用：壁際マージン内に入ると内側へ押し戻す滑らかな反発ベクトルを返す
   */
  _getWallRepulsion(arenaW, arenaH, margin = 150, maxStrength = 280) {
    const pad = this.radius + 18;
    const leftDist = this.x - pad;
    const rightDist = arenaW - pad - this.x;
    const topDist = this.y - pad;
    const bottomDist = arenaH - pad - this.y;

    let rx = 0;
    let ry = 0;
    if (leftDist < margin) rx += Math.pow(1 - Math.max(0, leftDist) / margin, 1.4) * maxStrength;
    if (rightDist < margin) rx -= Math.pow(1 - Math.max(0, rightDist) / margin, 1.4) * maxStrength;
    if (topDist < margin) ry += Math.pow(1 - Math.max(0, topDist) / margin, 1.4) * maxStrength;
    if (bottomDist < margin) ry -= Math.pow(1 - Math.max(0, bottomDist) / margin, 1.4) * maxStrength;
    return { rx, ry };
  }

  getActiveMeleeAttack() {
    return null;
  }

  markMeleeResolved() {
    this.attackHitResolved = true;
  }

  onMeleeParried(playerX, playerY, effects) {
    this.attackHitResolved = true;
    const s = H.getSkillStats();
    const postureMult = H.getPostureDamageMultiplier(true, this);
    const baseParryPosture = this.cfg.parryPostureDamage || 32;
    // CL-45-06 / CL-58-06: パリィ時、敵の現在体幹ゲージのX%に等しい値を体幹ダメージとして与える
    const ratioPosture =
      s && s.parryPostureRatioDmgPct > 0 && this.posture > 0
        ? this.posture * (s.parryPostureRatioDmgPct / 100)
        : 0;
    this.posture = Math.max(0, this.posture - (baseParryPosture + ratioPosture) * postureMult);
    this.postureRegenDelayTimer = 3.5;
    if (ratioPosture > 0 && effects) {
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `体幹 -${Math.round(ratioPosture * postureMult)}`, '#ffe066', 0.95, 0.55);
    }

    const away = Math.atan2(this.y - playerY, this.x - playerX);
    this.vx = Math.cos(away) * 160;
    this.vy = Math.sin(away) * 160;
    this.parryStaggerTimer = 0.2;

    if (this.posture <= 0) {
      this.enterBreak(effects);
      return { broke: true, executed: this.hp <= 0 };
    }
    return { broke: false, executed: false };
  }

  applyPostureDamage(rawPosture, effects) {
    if (this.isBroken || rawPosture <= 0) return { broke: false };
    const postureMult = H.getPostureDamageMultiplier(false, this);
    this.posture = Math.max(0, this.posture - rawPosture * postureMult);
    this.postureRegenDelayTimer = 3.5;
    if (this.posture <= 0) {
      this.enterBreak(effects);
      return { broke: true };
    }
    return { broke: false };
  }

  takeDamage(rawDamage, postureChip, effects, isMelee = false) {
    const isBreakCrit = this.isBroken;
    const baseBreakMult = this.cfg.breakDamageMultiplier || 2.75;
    const multiplier = isBreakCrit ? H.getEffectiveBreakMultiplier(baseBreakMult, isMelee) : 1;
    const finalDamage = H.applyAilmentBonusToDamage(this, rawDamage * multiplier);

    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.13;

    let broke = false;
    if (!this.isBroken && postureChip > 0) {
      const postureMult = H.getPostureDamageMultiplier(false, this);
      this.posture = Math.max(0, this.posture - postureChip * postureMult);
      this.postureRegenDelayTimer = 3.5;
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
    const executed = this.isBroken ? H.tryBreakExecute(this, effects) : false;
    return { finalDamage, isBreakCrit, broke, executed };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage =
      typeof H.applyEnemyDamageReduction === 'function'
        ? H.applyEnemyDamageReduction(this, Math.max(0, rawDamage), true)
        : Math.max(0, rawDamage);
    this.hp = Math.max(0, this.hp - finalDamage);
    this.hitFlashTimer = 0.13;
    effects.playHitEnemy(this.x, this.y, finalDamage, false);
    const executed = this.isBroken ? H.tryBreakExecute(this, effects) : false;
    return { finalDamage, isBreakCrit: false, broke: false, executed };
  }

  enterBreak(effects) {
    this.isBroken = true;
    this.posture = 0;
    this.currentBreakDuration = H.getEffectiveBreakDuration(this.cfg.breakDuration || 3.0);
    this.breakTimer = this.currentBreakDuration;
    this.state = 'broken';
    this.phase = 'idle';
    this.attackHitResolved = true;
    this.vx = 0;
    this.vy = 0;
    effects.playEnemyBreak(this.x, this.y, true);
    H.notifyEnemyBroken(this);
    H.tryBreakExecute(this, effects);
  }

  enableUberMode() {
    this.isUber = true;
    const diff = H.getDiffScale();
    this.damageMult = diff.damageMult;
    this.maxHp = Math.round((this.cfg.uberBaseHp || 1440) * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(this.cfg.maxPosture * diff.postureMult);
    this.posture = this.maxPosture;
    this.uberComboStreak = 0;
    if (this.bossName && !this.bossName.includes('UBER')) {
      this.bossName = `★ UBER ${this.bossName}`;
    }
  }

  _uberNeutralDelay(normalDelay, streakLimit = 4, restDelay = 0.9) {
    if (!this.isUber) return normalDelay;
    this.uberComboStreak = (this.uberComboStreak || 0) + 1;
    if (this.uberComboStreak >= streakLimit) {
      this.uberComboStreak = 0;
      return restDelay;
    }
    return 0.1 + Math.random() * 0.08;
  }

  drawBreakAura(ctx) {
    if (!this.isBroken) {
      if (this.isUber) {
        const pulse = 0.72 + 0.28 * Math.sin(performance.now() * 0.009);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.46 * pulse})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 77, 90, ${0.32 * pulse})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }
    const effDur = this.currentBreakDuration || 3.0;
    const baseMult = (this.cfg && this.cfg.breakDamageMultiplier) || 2.75;
    const effMult = H.getEffectiveBreakMultiplier ? H.getEffectiveBreakMultiplier(baseMult) : baseMult;
    if (NS.mechaDraw && NS.mechaDraw.drawUnifiedBreakAura) {
      NS.mechaDraw.drawUnifiedBreakAura(ctx, this.radius, this.breakTimer, effDur, effMult);
      return;
    }
    const ratio = Math.max(0, this.breakTimer / effDur);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.24)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
    ctx.restore();
  }

  drawArcVisuals(ctx) {
    for (const a of this.arcVisuals) {
      drawLightningArc(ctx, a.x1, a.y1, a.x2, a.y2, a.color || '#5cf2ff', Math.min(1, a.life / a.maxLife));
    }
  }
}

// ============================================================
// BOSS 5: HEATER（ヒーター）
// ・自機と一定距離を保って周回
// ・メイン：チャージ後、自機を追随旋回する太い熱ビームを数秒間照射
// ・サブ（低頻度）：ミサイル、近接薙ぎ払い
// ============================================================
const HEATER_CONFIG = {
  bossName: 'HEATER',
  radius: 48,
  maxHp: 930, // ボス基礎ダメージ軽減40%導入に併せて調整（旧1550 × 0.6）
  maxPosture: 105,
  breakDuration: 3.0,
  breakDamageMultiplier: 2.75,
  parryPostureDamage: 35,
};

class HeaterBoss extends BaseBoss {
  constructor(x, y) {
    super(HEATER_CONFIG);
    this.reset(x, y);
  }

  reset(x, y) {
    super.reset(x, y);
    this.orbitDir = 1;
    this.orbitFlipTimer = 2.6;
    this.beamAngle = Math.PI;
    this.beamTickTimer = 0;
    this.missileShotsLeft = 0;
    this.uberMagmaZones = [];
    this.uberMagmaDropTimer = 0;
    this.uberNovaRings = [];
    this.uberNovaCd = 4.5;
    this.uberBurnAccum = 0;
  }

  getActiveMeleeAttack() {
    if (this.isBroken || this.state !== 'melee' || this.phase !== 'active' || this.attackHitResolved) {
      return null;
    }
    return {
      id: this.activeAttackId,
      x: this.x,
      y: this.y,
      angle: this.attackAngle,
      range: 168,
      arcAngle: (145 * Math.PI) / 180,
      damage: Math.round(22 * this.damageMult),
    };
  }

  update(dt, player, arenaW, arenaH, bullets, effects) {
    if (this.state === 'entering') {
      this._updateEntrance(dt, effects);
      return;
    }
    // UBER: 灼熱マグマ床 ＆ サーマル・ノヴァ二重熱波リングの更新
    if (this.isUber) {
      if (this.uberNovaCd > 0) this.uberNovaCd = Math.max(0, this.uberNovaCd - dt);
      for (let i = this.uberMagmaZones.length - 1; i >= 0; i--) {
        const mz = this.uberMagmaZones[i];
        mz.timer -= dt;
        if (mz.timer <= 0) {
          this.uberMagmaZones.splice(i, 1);
          continue;
        }
        mz.tickTimer -= dt;
        if (mz.tickTimer <= 0 && Math.hypot(player.x - mz.x, player.y - mz.y) <= mz.radius + player.radius * 0.5) {
          mz.tickTimer = 0.28;
          const res = player.resolveIncomingAttack(mz.x, mz.y, Math.round(11 * this.damageMult), 'dot', effects, 'thermal', true);
          if (res.outcome === 'hit' || res.outcome === 'guard') {
            if (typeof player.applyUberDebuff === 'function') {
              player.applyUberDebuff('scorch', { duration: 8.0 }, effects);
            }
          }
        }
      }
      for (let i = this.uberNovaRings.length - 1; i >= 0; i--) {
        const nr = this.uberNovaRings[i];
        nr.radius += nr.vel * dt;
        if (!nr.hitPlayer) {
          const d = Math.hypot(player.x - nr.x, player.y - nr.y);
          if (Math.abs(d - nr.radius) <= player.radius + 15) {
            nr.hitPlayer = true;
            const res = player.resolveIncomingAttack(nr.x, nr.y, Math.round(20 * this.damageMult), 'bullet', effects, 'thermal', true);
            if (res.outcome === 'parry') {
              effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
              this.applyPostureDamage(14, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
            } else if (res.outcome === 'hit') {
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('scorch', { duration: 8.0 }, effects);
              }
              effects.playHitPlayer(player.x, player.y);
            }
          }
        }
        if ((nr.vel > 0 && nr.radius > 720) || (nr.vel < 0 && nr.radius < 28)) {
          this.uberNovaRings.splice(i, 1);
        }
      }
    }
    if (this._updateCommonTimers(dt)) return;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const angleToPlayer = Math.atan2(dy, dx);

    // 周回移動（画面端スタック防止：壁際では周回方向を自動反転＆壁反発ベクトルで中央側へ回り込む）
    const orbitMove = (speedScale = 1) => {
      this.orbitFlipTimer -= dt;
      if (this.orbitFlipTimer <= 0) {
        this.orbitDir *= -1;
        this.orbitFlipTimer = 2.4 + Math.random() * 1.8;
      }

      const wall = this._getWallRepulsion(arenaW, arenaH, 165, 340);
      const nearWall = Math.hypot(wall.rx, wall.ry) > 30;

      // 現在の接線方向が壁へ突っ込む向きなら、自動で周回方向を反転して中央側へ抜ける
      let tangentAngle = angleToPlayer + (Math.PI / 2) * this.orbitDir;
      if (nearWall) {
        const tx = Math.cos(tangentAngle);
        const ty = Math.sin(tangentAngle);
        if (tx * wall.rx + ty * wall.ry < -25) {
          this.orbitDir *= -1;
          this.orbitFlipTimer = 1.6 + Math.random() * 1.2;
          tangentAngle = angleToPlayer + (Math.PI / 2) * this.orbitDir;
        }
      }

      const desiredDist = 330;
      let radialPush = clamp((dist - desiredDist) / 140, -1, 1);
      // 壁際で追い詰められたときは壁方向への後退を抑えて横へ抜ける
      const rvx = (dx / dist) * radialPush;
      const rvy = (dy / dist) * radialPush;
      if (nearWall && rvx * wall.rx + rvy * wall.ry < 0) {
        radialPush *= 0.15;
      }

      const spd = 210 * speedScale;
      let tvx = (dx / dist) * radialPush * spd * 0.7 + Math.cos(tangentAngle) * spd + wall.rx * speedScale;
      let tvy = (dy / dist) * radialPush * spd * 0.7 + Math.sin(tangentAngle) * spd + wall.ry * speedScale;

      // 速度の上限を滑らかに制限して暴走防止
      const mag = Math.hypot(tvx, tvy);
      const maxSpd = 290 * Math.max(0.45, speedScale);
      if (mag > maxSpd) {
        tvx = (tvx / mag) * maxSpd;
        tvy = (tvy / mag) * maxSpd;
      }

      this.vx += (tvx - this.vx) * Math.min(1, dt * 6.5);
      this.vy += (tvy - this.vy) * Math.min(1, dt * 6.5);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this._clampArena(arenaW, arenaH);
    };

    if (this.state === 'neutral') {
      this.angle = angleToPlayer;
      orbitMove(1);
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const r = Math.random();
        if (this.isUber && this.uberNovaCd <= 0 && this.hp <= this.maxHp * 0.85 && r < 0.46) {
          this.uberNovaCd = 4.2;
          this.state = 'uber_thermal_nova';
          this.phase = 'charge';
          this.phaseDuration = 0.88;
          this.phaseTimer = 0.88;
          this.uberNovaWaveStep = 0;
        } else if (dist < 175 && r < 0.28) {
          this.state = 'melee';
          this.phase = 'telegraph';
          this.phaseDuration = 0.5;
          this.phaseTimer = 0.5;
          this.attackAngle = angleToPlayer;
          this.swingDir *= -1;
          this.activeAttackId += 1;
          this.attackHitResolved = false;
        } else if (r < 0.74) {
          // メイン行動：太い追尾熱ビーム
          this.state = 'heat_beam';
          this.phase = 'charge';
          this.phaseDuration = 0.95;
          this.phaseTimer = 0.95;
          this.beamAngle = angleToPlayer;
          this.beamTickTimer = 0;
        } else {
          // サブ行動（低頻度）：ミサイル
          this.state = 'missiles';
          this.phase = 'telegraph';
          this.phaseTimer = 0.45;
          this.missileShotsLeft = 6;
        }
      }
    } else if (this.state === 'heat_beam') {
      if (this.phase === 'charge') {
        orbitMove(0.45);
        // 発射直前の0.28秒間は旋回を止めて射線を固定（回避判断しやすく）
        if (this.phaseTimer > 0.28) {
          const diff = normalizeAngle(angleToPlayer - this.beamAngle);
          this.beamAngle += clamp(diff, -2.2 * dt, 2.2 * dt);
        }
        this.angle = this.beamAngle;
        if (Math.random() < 0.55) {
          effects.spawnGatherParticles(
            this.x + Math.cos(this.beamAngle) * (this.radius + 8),
            this.y + Math.sin(this.beamAngle) * (this.radius + 8),
            2,
            { color: '#ff5a1f', secondaryColor: '#ffe066', radiusMin: 24, radiusMax: 68 }
          );
        }
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'fire';
          this.phaseDuration = 2.8;
          this.phaseTimer = 2.8;
          this.beamTickTimer = 0;
          effects.audio.playBeamHum();
        }
      } else if (this.phase === 'fire') {
        orbitMove(0.28);
        // 自機の動きに追随して旋回
        const diff = normalizeAngle(angleToPlayer - this.beamAngle);
        const maxTurn = 0.88 * dt;
        this.beamAngle += Math.abs(diff) <= maxTurn ? diff : Math.sign(diff) * maxTurn;
        this.angle = this.beamAngle;

        effects.audio.playBeamHum();

        // ビームヒット判定（熱ダメージ・0.15s間隔 / UBER時は4本扇状収束ビーム＋灼熱マグマ床）
        const fireProg = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
        const beamSpread = this.isUber ? 0.62 - 0.34 * fireProg : 0;
        const beamAngles = this.isUber
          ? [
              this.beamAngle - beamSpread,
              this.beamAngle - beamSpread * 0.36,
              this.beamAngle + beamSpread * 0.36,
              this.beamAngle + beamSpread,
            ]
          : [this.beamAngle];

        if (this.isUber) {
          this.uberMagmaDropTimer -= dt;
          if (this.uberMagmaDropTimer <= 0) {
            this.uberMagmaDropTimer = 0.24;
            const dropDist = clamp(dist * (0.68 + Math.random() * 0.42), 130, 580);
            for (const ba of beamAngles) {
              const mx = clamp(this.x + Math.cos(ba) * dropDist, 55, arenaW - 55);
              const my = clamp(this.y + Math.sin(ba) * dropDist, 55, arenaH - 55);
              if (this.uberMagmaZones.length >= 26) this.uberMagmaZones.shift();
              this.uberMagmaZones.push({ x: mx, y: my, radius: 54, timer: 4.8, maxTimer: 4.8, tickTimer: 0.14 });
            }
          }
        }

        this.beamTickTimer -= dt;
        if (this.beamTickTimer <= 0) {
          this.beamTickTimer = 0.15;
          for (const ba of beamAngles) {
            const x1 = this.x + Math.cos(ba) * this.radius;
            const y1 = this.y + Math.sin(ba) * this.radius;
            const x2 = x1 + Math.cos(ba) * 1200;
            const y2 = y1 + Math.sin(ba) * 1200;
            if (segmentCircleIntersects(x1, y1, x2, y2, player.x, player.y, player.radius + 22)) {
              const dmg = Math.round(13 * this.damageMult);
              const res = player.resolveIncomingAttack(this.x, this.y, dmg, 'bullet', effects, 'thermal', true);
              if (res.outcome === 'parry') {
                effects.playParryBullet(res.contactX, res.contactY, ba + Math.PI);
                this.applyPostureDamage(8, effects);
              } else if (res.outcome === 'guard') {
                effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
              } else if (res.outcome === 'hit') {
                if (this.isUber && typeof player.applyUberDebuff === 'function') {
                  player.applyUberDebuff('scorch', { duration: 8.0 }, effects);
                }
                effects.playHitPlayer(player.x, player.y);
              }
              break;
            }
          }
        }

        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'recover';
          this.phaseTimer = this.isUber ? 0.22 : 0.55;
        }
      } else {
        orbitMove(0.5);
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.stateTimer = this._uberNeutralDelay(0.8, 4, 0.9);
        }
      }
    } else if (this.state === 'missiles') {
      orbitMove(0.65);
      this.angle = angleToPlayer;
      this.phaseTimer -= dt;
      if (this.phase === 'telegraph' && this.phaseTimer <= 0) {
        this.phase = 'firing';
        this.phaseTimer = 0;
      } else if (this.phase === 'firing' && this.phaseTimer <= 0) {
        const side = this.missileShotsLeft % 2 === 0 ? 1 : -1;
        const launchA = this.angle + side * (Math.PI * 0.42);
        const mx = this.x + Math.cos(launchA) * (this.radius + 8);
        const my = this.y + Math.sin(launchA) * (this.radius + 8);
        bullets.push(new Missile(mx, my, launchA, { sourceEnemy: this, damage: Math.round(14 * this.damageMult), radius: NS.MISSILE_CONFIG.bossRadius }));
        effects.playMissileLaunch(mx, my, launchA);
        this.missileShotsLeft -= 1;
        this.phaseTimer = 0.14;
        if (this.missileShotsLeft <= 0) {
          this.state = 'neutral';
          this.stateTimer = this._uberNeutralDelay(0.95, 4, 0.9);
        }
      }
    } else if (this.state === 'melee') {
      this.phaseTimer -= dt;
      if (this.phase === 'telegraph') {
        if (this.phaseTimer > 0.16) this.attackAngle = angleToPlayer;
        this.angle = this.attackAngle;
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = 0.13;
          effects.playEnemySwing(this.x, this.y, this.attackAngle, (145 * Math.PI) / 180, 168, this.swingDir, true);
        }
      } else if (this.phase === 'active') {
        if (this.phaseTimer <= 0) {
          this.phase = 'recover';
          this.phaseTimer = this.isUber ? 0.2 : 0.4;
        }
      } else if (this.phaseTimer <= 0) {
        this.state = 'neutral';
        this.stateTimer = this._uberNeutralDelay(0.7, 4, 0.9);
      }
    } else if (this.state === 'uber_thermal_nova') {
      this.angle = angleToPlayer;
      this.phaseTimer -= dt;
      const fireNovaEmbers = (offsetA = 0) => {
        if (!bullets) return;
        for (let k = 0; k < 12; k++) {
          const ea = offsetA + (k / 12) * Math.PI * 2;
          bullets.push(
            new Bullet(this.x + Math.cos(ea) * (this.radius + 6), this.y + Math.sin(ea) * (this.radius + 6), ea, {
              owner: 'enemy',
              sourceEnemy: this,
              speed: 370,
              radius: 8,
              damage: Math.round(14 * this.damageMult),
              color: '#ff6b35',
              onHitDebuff: { kind: 'scorch', duration: 8.0 },
            })
          );
        }
      };
      if (this.phase === 'charge') {
        if (Math.random() < 0.7) {
          effects.spawnGatherParticles(this.x, this.y, 3, {
            color: '#ffe066',
            secondaryColor: '#ff4d5a',
            radiusMin: 40,
            radiusMax: 120,
          });
        }
        if (this.phaseTimer <= 0) {
          this.phase = 'wave2_wait';
          this.uberNovaWaveStep = 1;
          this.phaseTimer = 0.48;
          this.uberNovaRings.push({ x: this.x, y: this.y, radius: this.radius + 10, vel: 480, hitPlayer: false, color: '#ff5a1f' });
          fireNovaEmbers(0);
          effects.spawnRing(this.x, this.y, 20, 140, '#ffe066', 6, 0.28);
          effects.audio.playPulse(true);
        }
      } else if (this.phase === 'wave2_wait') {
        if (this.phaseTimer <= 0) {
          this.uberNovaWaveStep = (this.uberNovaWaveStep || 1) + 1;
          if (this.uberNovaWaveStep === 2) {
            this.uberNovaRings.push({ x: this.x, y: this.y, radius: 660, vel: -460, hitPlayer: false, color: '#ffe066' });
            fireNovaEmbers(Math.PI / 12);
            effects.audio.playPulse(true);
            this.phaseTimer = 0.48;
          } else if (this.uberNovaWaveStep === 3) {
            this.uberNovaRings.push({ x: this.x, y: this.y, radius: this.radius + 10, vel: 510, hitPlayer: false, color: '#ff4d5a' });
            fireNovaEmbers(0);
            effects.audio.playPulse(true);
            this.phaseTimer = 0.48;
          } else {
            this.phase = 'recover';
            this.phaseTimer = 0.3;
            this.uberNovaRings.push({ x: this.x, y: this.y, radius: 660, vel: -480, hitPlayer: false, color: '#ffe066' });
            fireNovaEmbers(Math.PI / 12);
            effects.audio.playPulse(true);
          }
        }
      } else if (this.phaseTimer <= 0) {
        this.state = 'neutral';
        this.stateTimer = this._uberNeutralDelay(0.8, 4, 0.9);
      }
    }
  }

  drawTelegraph(ctx) {
    if (this.isUber) {
      // 灼熱マグマ床
      for (const mz of this.uberMagmaZones) {
        const a = Math.min(1, mz.timer / 0.8);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 72, 24, ${0.22 * a})`;
        ctx.strokeStyle = `rgba(255, 196, 61, ${0.65 * a})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mz.x, mz.y, mz.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // サーマル・ノヴァ二重熱波リング
      for (const nr of this.uberNovaRings) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = nr.color;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(nr.x, nr.y, nr.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(nr.x, nr.y, nr.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (!this.isBroken && this.state === 'uber_thermal_nova' && this.phase === 'charge') {
        const p = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 3 + p * 4;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 16 + (1 - p) * 90, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (this.isBroken) return;
    if (this.state === 'heat_beam' && (this.phase === 'charge' || this.phase === 'fire')) {
      const ratio = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      const spread = this.isUber ? (this.phase === 'charge' ? 0.62 : 0.62 - 0.34 * ratio) : 0;
      const beamAngles = this.isUber
        ? [
            this.beamAngle - spread,
            this.beamAngle - spread * 0.36,
            this.beamAngle + spread * 0.36,
            this.beamAngle + spread,
          ]
        : [this.beamAngle];
      for (const ba of beamAngles) {
        const startX = this.x + Math.cos(ba) * this.radius;
        const startY = this.y + Math.sin(ba) * this.radius;
        drawBossBeam(ctx, startX, startY, ba, 1200, 44, this.phase === 'charge', ratio);
      }
    } else if (this.state === 'melee' && this.phase === 'telegraph') {
      const half = ((145 * Math.PI) / 180) * 0.5;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = this.phaseTimer <= 0.16 ? 'rgba(255, 224, 102, 0.28)' : 'rgba(255, 90, 31, 0.18)';
      ctx.strokeStyle = this.phaseTimer <= 0.16 ? '#ffe066' : '#ff5a1f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 168, this.attackAngle - half, this.attackAngle + half);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    this.drawBreakAura(ctx);

    const isBeamCharge = !this.isBroken && this.state === 'heat_beam' && this.phase === 'charge';
    const isBeamFire = !this.isBroken && this.state === 'heat_beam' && this.phase === 'fire';
    const isMeleeGlint = !this.isBroken && this.state === 'melee' && this.phase === 'telegraph' && this.phaseTimer <= 0.15;
    const chargeRatio = isBeamCharge ? clamp(1 - this.phaseTimer / Math.max(0.01, this.phaseDuration), 0, 1) : 0;

    ctx.save();
    ctx.rotate(this.angle);
    if (NS.mechaDraw && NS.mechaDraw.drawHeaterChassis) {
      NS.mechaDraw.drawHeaterChassis(ctx, {
        r: this.radius,
        isHit: this.hitFlashTimer > 0,
        isBroken: this.isBroken,
        isBeamCharge,
        isBeamFire,
        isMissiles: !this.isBroken && this.state === 'missiles',
        chargeRatio,
        time: this.animTime,
        hpRatio: this.hp / Math.max(1, this.maxHp),
      });
    }
    ctx.restore();

    if (isMeleeGlint && NS.mechaDraw) {
      NS.mechaDraw.drawParryGlint(ctx, 1 - Math.max(0, this.phaseTimer) / 0.15, 1.0);
    }
    ctx.restore();
  }
}

// ============================================================
// BOSS 6: STEEL（スティール）
// ・短距離の高速ステップ移動を繰り返す
// ・メイン：距離を詰める → 振りかぶり近接4連撃 → 離脱＆自機背後に剣を召喚(1秒後に発射)
// ・サブ：単発の近接攻撃
// ============================================================
const STEEL_CONFIG = {
  bossName: 'STEEL',
  radius: 42,
  maxHp: 900, // ボス基礎ダメージ軽減40%導入に併せて調整（旧1500 × 0.6）
  maxPosture: 115,
  breakDuration: 3.0,
  breakDamageMultiplier: 2.75,
  parryPostureDamage: 30,
};

class SteelBoss extends BaseBoss {
  constructor(x, y) {
    super(STEEL_CONFIG);
    this.reset(x, y);
  }

  reset(x, y) {
    super.reset(x, y);
    this.stepTimer = 0.15;
    this.stepBurst = false;
    this.stepAngle = Math.PI;
    this.comboHitsLeft = 0;
    this.summonedSwords = []; // [{ x, y, angle, timer, state:'aim'|'fly'|'reflected', vx, vy, damage, alive }]
    this.uberActionCd = 2.6;
    this._lastPlayerPos = null;
    this._uberCounterTriggered = false;
  }

  getActiveMeleeAttack() {
    if (this.isBroken || this.phase !== 'active' || this.attackHitResolved) return null;
    if (this.state === 'combo4' || this.state === 'single_slash') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: 162,
        arcAngle: (140 * Math.PI) / 180,
        damage: Math.round((this.state === 'combo4' ? 17 : 23) * this.damageMult),
        onHitDebuff: this.isUber ? { kind: 'corrosion', duration: 8.0, drSubPct: 45, guardSubPct: 35 } : null,
        onHitAilment: this.isUber ? { kind: 'trauma', amount: 80 } : null,
      };
    }
    if (this.state === 'uber_iai_wave' || this.state === 'uber_counter_stance') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: 195,
        arcAngle: (165 * Math.PI) / 180,
        damage: Math.round(28 * this.damageMult),
        onHitDebuff: { kind: 'corrosion', duration: 8.0, drSubPct: 45, guardSubPct: 35 },
        onHitAilment: { kind: 'trauma', amount: 95 },
      };
    }
    return null;
  }

  takeDamage(rawDamage, postureDamage, effects, isMelee = false) {
    // UBER見切り構え中：正面攻撃で高速反撃斬り発動／背後攻撃で構え崩し＆大怯み
    if (this.isUber && !this.isBroken && this.state === 'uber_counter_stance' && this.phase === 'stance' && !this._uberCounterTriggered && this.phaseTimer < 1.1) {
      const lp = this._lastPlayerPos;
      if (lp) {
        const atkA = Math.atan2(lp.y - this.y, lp.x - this.x);
        const diff = Math.abs(normalizeAngle(atkA - this.angle));
        if (diff >= 1.35) {
          // 背後からの攻撃：見切り構えを粉砕！
          this._uberCounterTriggered = true;
          this.state = 'neutral';
          this.stateTimer = 0.9;
          this.parryStaggerTimer = 0.5;
          if (effects) {
            effects.spawnRing(this.x, this.y, 14, 110, '#6ef7ff', 5, 0.28);
            effects.spawnFloatingText(this.x, this.y - this.radius - 36, 'BACKSTAB BREAK!!', '#6ef7ff', 1.2, 0.72);
          }
          return super.takeDamage(rawDamage * 1.4, postureDamage + this.maxPosture * 0.14, effects, isMelee);
        } else {
          // 正面から攻撃を受けた：高速反撃斬りへ移行（パリィ返し可能！）
          this._uberCounterTriggered = true;
          this.phase = 'counter_telegraph';
          this.phaseDuration = 0.36;
          this.phaseTimer = 0.36;
          this.attackAngle = atkA;
          this.angle = atkA;
          this.activeAttackId += 1;
          this.attackHitResolved = false;
          if (effects) {
            effects.spawnRing(this.x, this.y, 10, 95, '#ff4d5a', 5, 0.24);
            effects.spawnFloatingText(this.x, this.y - this.radius - 36, 'COUNTER SLASH!!', '#ffe066', 1.15, 0.6);
          }
          return super.takeDamage(rawDamage * 0.35, postureDamage * 0.25, effects, isMelee);
        }
      }
    }
    return super.takeDamage(rawDamage, postureDamage, effects, isMelee);
  }

  onMeleeParried(playerX, playerY, effects) {
    const isCounterParry = this.isUber && this.state === 'uber_counter_stance';
    const res = super.onMeleeParried(playerX, playerY, effects);
    if (isCounterParry && !this.isBroken) {
      this.applyPostureDamage(this.maxPosture * 0.16, effects);
      this.parryStaggerTimer = 0.65;
      this.state = 'neutral';
      this.stateTimer = 1.05;
      if (effects) {
        effects.spawnFloatingText(this.x, this.y - this.radius - 42, 'COUNTER PARRY!!', '#ffe066', 1.25, 0.75);
      }
    }
    return res;
  }

  _spawnBehindSword(player, effects) {
    // 自機の背後に剣を召喚（通常2本 / UBER時は5本包囲召喚）、1.0秒後に自機へ向けて同時発射
    const behindAngle = player.angle + Math.PI;
    const offsets = this.isUber ? [-1.35, -0.68, 0, 0.68, 1.35] : [-0.52, 0.52];
    for (const off of offsets) {
      const a = behindAngle + off;
      const sx = clamp(player.x + Math.cos(a) * (this.isUber ? 168 : 145), 45, 1055);
      const sy = clamp(player.y + Math.sin(a) * (this.isUber ? 168 : 145), 45, 635);
      this.summonedSwords.push({
        x: sx,
        y: sy,
        prevX: sx,
        prevY: sy,
        angle: Math.atan2(player.y - sy, player.x - sx),
        timer: this.isUber ? 0.88 : 1.0,
        state: 'aim',
        vx: 0,
        vy: 0,
        damage: Math.round(22 * this.damageMult),
        alive: true,
      });
      effects.spawnRing(sx, sy, 6, 46, '#93c5fd', 3, 0.3);
    }
    effects.spawnFloatingText(
      player.x,
      player.y - 46,
      this.isUber ? 'FIVE SWORDS SURROUND!' : 'TWIN SWORDS SUMMON!',
      '#cbd5e1',
      0.95,
      0.65
    );
  }

  _updateSummonedSwords(dt, player, arenaW, arenaH, effects) {
    for (let i = this.summonedSwords.length - 1; i >= 0; i--) {
      const sw = this.summonedSwords[i];
      if (!sw.alive) {
        this.summonedSwords.splice(i, 1);
        continue;
      }
      sw.prevX = sw.x;
      sw.prevY = sw.y;
      if (sw.state === 'aim') {
        sw.timer -= dt;
        if (sw.timer > 0.16) {
          sw.angle = Math.atan2(player.y - sw.y, player.x - sw.x);
        }
        if (sw.timer <= 0) {
          sw.state = 'fly';
          const spd = 1120;
          sw.vx = Math.cos(sw.angle) * spd;
          sw.vy = Math.sin(sw.angle) * spd;
          effects.audio.playSaberSwing();
        }
      } else if (sw.state === 'fly') {
        sw.x += sw.vx * dt;
        sw.y += sw.vy * dt;
        if (segmentCircleIntersects(sw.prevX, sw.prevY, sw.x, sw.y, player.x, player.y, player.radius + 14)) {
          const res = player.resolveIncomingAttack(sw.x, sw.y, sw.damage, 'melee', effects, null, true);
          if (res.outcome === 'parry') {
            sw.state = 'reflected';
            sw.angle = Math.atan2(this.y - sw.y, this.x - sw.x);
            sw.vx = Math.cos(sw.angle) * 1250;
            sw.vy = Math.sin(sw.angle) * 1250;
            effects.playParryMelee(res.contactX, res.contactY, sw.angle);
          } else if (res.outcome === 'guard') {
            sw.alive = false;
            effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
          } else if (res.outcome === 'guard_break') {
            sw.alive = false;
          } else if (res.outcome === 'hit') {
            sw.alive = false;
            if (this.isUber) {
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('corrosion', { duration: 8.0, drSubPct: 45, guardSubPct: 35 }, effects);
              }
              if (typeof player.addPlayerAilmentBuildup === 'function') {
                player.addPlayerAilmentBuildup('trauma', 80, effects);
              }
            }
            effects.playHitPlayer(player.x, player.y);
          }
        }
        if (sw.x < -80 || sw.x > arenaW + 80 || sw.y < -80 || sw.y > arenaH + 80) {
          sw.alive = false;
        }
      } else if (sw.state === 'reflected') {
        sw.x += sw.vx * dt;
        sw.y += sw.vy * dt;
        if (segmentCircleIntersects(sw.prevX, sw.prevY, sw.x, sw.y, this.x, this.y, this.radius + 14)) {
          sw.alive = false;
          this.takeDamage(85, 36, effects, false);
        }
        if (sw.x < -80 || sw.x > arenaW + 80 || sw.y < -80 || sw.y > arenaH + 80) {
          sw.alive = false;
        }
      }
      if (!sw.alive) this.summonedSwords.splice(i, 1);
    }
  }

  update(dt, player, arenaW, arenaH, bullets, effects) {
    if (this.state === 'entering') {
      this._updateEntrance(dt, effects);
      return;
    }
    this._lastPlayerPos = { x: player.x, y: player.y };
    if (this.isUber && this.uberActionCd > 0) this.uberActionCd = Math.max(0, this.uberActionCd - dt);
    this._updateSummonedSwords(dt, player, arenaW, arenaH, effects);
    if (this._updateCommonTimers(dt)) return;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const angleToPlayer = Math.atan2(dy, dx);

    if (this.state === 'neutral') {
      this.angle = angleToPlayer;
      // 短距離の素早いステップ移動を繰り返す
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepBurst = !this.stepBurst;
        if (this.stepBurst) {
          this.stepTimer = 0.13;
          const side = (Math.random() < 0.5 ? 1 : -1) * (0.65 + Math.random() * 0.5);
          this.stepAngle = angleToPlayer + (dist > 250 ? side * 0.45 : side);
          const wall = this._getWallRepulsion(arenaW, arenaH, 145, 220);
          if (Math.hypot(wall.rx, wall.ry) > 35) {
            this.stepAngle = Math.atan2(arenaH * 0.5 - this.y, arenaW * 0.5 - this.x) + (Math.random() - 0.5) * 0.9;
          }
          effects.spawnAfterimage(this.x, this.y, this.radius * 0.85, this.angle, '#93c5fd', 0.2);
        } else {
          this.stepTimer = 0.08;
        }
      }
      if (this.stepBurst) {
        this.x += Math.cos(this.stepAngle) * 620 * dt;
        this.y += Math.sin(this.stepAngle) * 620 * dt;
      }
      this._clampArena(arenaW, arenaH);

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (this.isUber && this.uberActionCd <= 0 && Math.random() < 0.56) {
          this.uberActionCd = 2.8;
          if (Math.random() < 0.62) {
            this.state = 'uber_iai_wave';
            this.phase = 'telegraph';
            this.phaseDuration = 0.68;
            this.phaseTimer = 0.68;
            this.attackAngle = angleToPlayer;
            this.swingDir *= -1;
            this.activeAttackId += 1;
            this.attackHitResolved = false;
          } else {
            this.state = 'uber_counter_stance';
            this.phase = 'stance';
            this.phaseDuration = 1.1;
            this.phaseTimer = 1.1;
            this._uberCounterTriggered = false;
            this.angle = angleToPlayer;
            effects.spawnRing(this.x, this.y, 12, 85, '#ff4d5a', 3.5, 0.25);
            effects.spawnFloatingText(this.x, this.y - this.radius - 32, 'COUNTER STANCE', '#ff8b94', 1.0, 0.6);
          }
        } else if (Math.random() < 0.72) {
          // メイン行動：距離詰め → 4連撃 → 離脱＋背後召喚剣
          this.state = 'combo4';
          this.phase = 'approach';
          this.phaseTimer = 0.42;
          this.comboHitsLeft = 4;
        } else {
          this.state = 'single_slash';
          this.phase = 'approach';
          this.phaseTimer = 0.32;
        }
      }
    } else if (this.state === 'combo4') {
      if (this.phase === 'approach') {
        this.angle = angleToPlayer;
        const stepSpd = 680;
        this.x += (dx / dist) * stepSpd * dt;
        this.y += (dy / dist) * stepSpd * dt;
        this._clampArena(arenaW, arenaH);
        this.phaseTimer -= dt;
        if (dist <= 135 || this.phaseTimer <= 0) {
          this.phase = 'telegraph';
          this.phaseTimer = 0.5;
          this.attackAngle = angleToPlayer;
          this.swingDir *= -1;
          this.activeAttackId += 1;
          this.attackHitResolved = false;
        }
      } else if (this.phase === 'telegraph') {
        if (this.phaseTimer > 0.14) this.attackAngle = angleToPlayer;
        this.angle = this.attackAngle;
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = 0.11;
          // 踏み込みながら斬る
          this.x += Math.cos(this.attackAngle) * 34;
          this.y += Math.sin(this.attackAngle) * 34;
          this._clampArena(arenaW, arenaH);
          effects.playEnemySwing(this.x, this.y, this.attackAngle, (140 * Math.PI) / 180, 162, this.swingDir, this.comboHitsLeft === 1);
        }
      } else if (this.phase === 'active') {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.comboHitsLeft -= 1;
          if (this.comboHitsLeft > 0) {
            this.phase = 'telegraph';
            this.phaseTimer = 0.25;
            this.attackAngle = angleToPlayer;
            this.swingDir *= -1;
            this.activeAttackId += 1;
            this.attackHitResolved = false;
          } else {
            // 4連撃完了 → 離脱＋自機背後に剣を召喚
            this.phase = 'retreat';
            this.phaseTimer = 0.26;
            this.stepAngle = angleToPlayer + Math.PI;
            this._spawnBehindSword(player, effects);
          }
        }
      } else if (this.phase === 'retreat') {
        this.x += Math.cos(this.stepAngle) * 760 * dt;
        this.y += Math.sin(this.stepAngle) * 760 * dt;
        this._clampArena(arenaW, arenaH);
        this.angle = angleToPlayer;
        if (Math.random() < 0.45) {
          effects.spawnAfterimage(this.x, this.y, this.radius * 0.85, this.angle, '#e2e8f0', 0.18);
        }
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.stateTimer = this._uberNeutralDelay(0.85, 5, 0.85);
        }
      }
    } else if (this.state === 'single_slash') {
      if (this.phase === 'approach') {
        this.angle = angleToPlayer;
        this.x += (dx / dist) * 600 * dt;
        this.y += (dy / dist) * 600 * dt;
        this._clampArena(arenaW, arenaH);
        this.phaseTimer -= dt;
        if (dist <= 140 || this.phaseTimer <= 0) {
          this.phase = 'telegraph';
          this.phaseTimer = 0.44;
          this.attackAngle = angleToPlayer;
          this.swingDir *= -1;
          this.activeAttackId += 1;
          this.attackHitResolved = false;
        }
      } else if (this.phase === 'telegraph') {
        if (this.phaseTimer > 0.15) this.attackAngle = angleToPlayer;
        this.angle = this.attackAngle;
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = 0.12;
          effects.playEnemySwing(this.x, this.y, this.attackAngle, (140 * Math.PI) / 180, 162, this.swingDir, true);
        }
      } else if (this.phase === 'active') {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'recover';
          this.phaseTimer = this.isUber ? 0.16 : 0.36;
        }
      } else {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.stateTimer = this._uberNeutralDelay(0.55, 5, 0.85);
        }
      }
    } else if (this.state === 'uber_iai_wave') {
      this.phaseTimer -= dt;
      if (this.phase === 'telegraph') {
        if (this.phaseTimer > 0.16) this.attackAngle = angleToPlayer;
        this.angle = this.attackAngle;
        // 居合バックステップ溜め
        if (this.phaseTimer > 0.45) {
          this.x -= Math.cos(this.attackAngle) * 260 * dt;
          this.y -= Math.sin(this.attackAngle) * 260 * dt;
          this._clampArena(arenaW, arenaH);
        }
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = 0.14;
          this.x += Math.cos(this.attackAngle) * 68;
          this.y += Math.sin(this.attackAngle) * 68;
          this._clampArena(arenaW, arenaH);
          effects.playEnemySwing(this.x, this.y, this.attackAngle, (165 * Math.PI) / 180, 195, this.swingDir, true);
          // 白銀の七連三日月波（パリィ反射可能！）
          if (bullets) {
            for (const off of [-0.66, -0.44, -0.22, 0, 0.22, 0.44, 0.66]) {
              const wa = this.attackAngle + off;
              bullets.push(
                new Bullet(this.x + Math.cos(wa) * (this.radius + 10), this.y + Math.sin(wa) * (this.radius + 10), wa, {
                  owner: 'enemy',
                  sourceEnemy: this,
                  speed: 560,
                  radius: 22,
                  damage: Math.round(24 * this.damageMult),
                  style: 'crescent_wave',
                  onHitDebuff: { kind: 'corrosion', duration: 8.0, drSubPct: 45, guardSubPct: 35 },
                  onHitAilment: { kind: 'trauma', amount: 90 },
                })
              );
            }
          }
        }
      } else if (this.phase === 'active') {
        if (this.phaseTimer <= 0) {
          this.phase = 'recover';
          this.phaseTimer = 0.22;
        }
      } else if (this.phaseTimer <= 0) {
        this.state = 'neutral';
        this.stateTimer = this._uberNeutralDelay(0.7, 5, 0.85);
      }
    } else if (this.state === 'uber_counter_stance') {
      this.phaseTimer -= dt;
      if (this.phase === 'stance') {
        // ゆっくり正面を向く（背後へ回り込める緩やかな旋回速度）
        const diff = normalizeAngle(angleToPlayer - this.angle);
        this.angle += clamp(diff, -1.6 * dt, 1.6 * dt);
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.stateTimer = this._uberNeutralDelay(0.55, 5, 0.85);
        }
      } else if (this.phase === 'counter_telegraph') {
        if (this.phaseTimer > 0.16) this.attackAngle = angleToPlayer;
        this.angle = this.attackAngle;
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = 0.14;
          this.x += Math.cos(this.attackAngle) * 85;
          this.y += Math.sin(this.attackAngle) * 85;
          this._clampArena(arenaW, arenaH);
          effects.playEnemySwing(this.x, this.y, this.attackAngle, (165 * Math.PI) / 180, 195, this.swingDir, true);
          if (bullets) {
            for (const off of [-0.46, -0.23, 0, 0.23, 0.46]) {
              const wa = this.attackAngle + off;
              bullets.push(
                new Bullet(this.x + Math.cos(wa) * (this.radius + 10), this.y + Math.sin(wa) * (this.radius + 10), wa, {
                  owner: 'enemy',
                  sourceEnemy: this,
                  speed: 580,
                  radius: 21,
                  damage: Math.round(24 * this.damageMult),
                  style: 'crescent_wave',
                  onHitDebuff: { kind: 'corrosion', duration: 8.0, drSubPct: 45, guardSubPct: 35 },
                  onHitAilment: { kind: 'trauma', amount: 90 },
                })
              );
            }
          }
        }
      } else if (this.phase === 'active') {
        if (this.phaseTimer <= 0) {
          this.phase = 'recover';
          this.phaseTimer = 0.2;
        }
      } else if (this.phaseTimer <= 0) {
        this.state = 'neutral';
        this.stateTimer = this._uberNeutralDelay(0.7, 5, 0.85);
      }
    }
  }

  drawTelegraph(ctx) {
    if (!this.isBroken && this.state === 'uber_counter_stance' && this.phase === 'stance') {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = 'rgba(255, 77, 90, 0.18)';
      ctx.strokeStyle = '#ff4d5a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, this.radius + 32, this.angle - 1.35, this.angle + 1.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (!this.isBroken && ((this.state === 'uber_iai_wave' && this.phase === 'telegraph') || (this.state === 'uber_counter_stance' && this.phase === 'counter_telegraph'))) {
      const half = ((165 * Math.PI) / 180) * 0.5;
      const glint = this.phaseTimer <= 0.18;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = glint ? 'rgba(255, 224, 102, 0.34)' : 'rgba(226, 232, 240, 0.2)';
      ctx.strokeStyle = glint ? '#ffe066' : '#ffffff';
      ctx.lineWidth = glint ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 195, this.attackAngle - half, this.attackAngle + half);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (!this.isBroken && (this.state === 'combo4' || this.state === 'single_slash') && this.phase === 'telegraph') {
      const half = ((140 * Math.PI) / 180) * 0.5;
      const glint = this.phaseTimer <= 0.15;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = glint ? 'rgba(255, 224, 102, 0.3)' : 'rgba(147, 197, 253, 0.18)';
      ctx.strokeStyle = glint ? '#ffe066' : '#93c5fd';
      ctx.lineWidth = glint ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 162, this.attackAngle - half, this.attackAngle + half);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 召喚剣の狙いライン＆本体描画
    for (const sw of this.summonedSwords) {
      ctx.save();
      if (sw.state === 'aim') {
        ctx.strokeStyle = sw.timer <= 0.2 ? 'rgba(255, 224, 102, 0.85)' : 'rgba(147, 197, 253, 0.45)';
        ctx.lineWidth = sw.timer <= 0.2 ? 3 : 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.x + Math.cos(sw.angle) * 520, sw.y + Math.sin(sw.angle) * 520);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.translate(sw.x, sw.y);
      ctx.rotate(sw.angle);
      ctx.fillStyle = sw.state === 'reflected' ? '#6ef7ff' : '#e2e8f0';
      ctx.strokeStyle = sw.state === 'reflected' ? '#ffffff' : '#60a5fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.lineTo(-14, -7);
      ctx.lineTo(-22, 0);
      ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    this.drawBreakAura(ctx);

    const isMeleeGlint =
      !this.isBroken &&
      (this.state === 'combo4' || this.state === 'single_slash') &&
      this.phase === 'telegraph' &&
      this.phaseTimer <= 0.14;

    ctx.save();
    ctx.rotate(this.angle);
    if (NS.mechaDraw && NS.mechaDraw.drawSteelChassis) {
      NS.mechaDraw.drawSteelChassis(ctx, {
        r: this.radius,
        isHit: this.hitFlashTimer > 0,
        isBroken: this.isBroken,
        state: this.state,
        phase: this.phase,
        phaseTimer: this.phaseTimer,
        phaseDuration: this.phaseDuration,
        swingDir: this.swingDir,
        isDashing: this.stepTimer > 0 && this.stepBurst,
        time: this.animTime,
        hpRatio: this.hp / Math.max(1, this.maxHp),
      });
    }
    ctx.restore();

    if (isMeleeGlint && NS.mechaDraw) {
      NS.mechaDraw.drawParryGlint(ctx, 1 - Math.max(0, this.phaseTimer) / 0.14, 0.95);
    }
    ctx.restore();
  }
}

// ============================================================
// BOSS 7: TWIN（ツイン）
// ・2体のボス（各個体が最大ライフ50%ずつ所持、0で撃墜）
// ・通常時は交互に行動（近接＆ビーム）、同時には行動しない
// ・合計HP 50% 到達時：画面外に飛び去り、自機の真上/真下＋左/右の2方向から同時突進
// ============================================================
const TWIN_CONFIG = {
  bossName: 'TWIN // ALPHA & BETA',
  unitHp: 480, // 2体合計 960（各50%、ボス基礎DR40%導入に併せて旧800 × 0.6）
  unitPosture: 75,
  radius: 36,
  breakDuration: 3.0,
  breakDamageMultiplier: 2.75,
};

class TwinUnit extends BaseBoss {
  constructor(label, color, x, y) {
    super({
      bossName: label,
      radius: TWIN_CONFIG.radius,
      maxHp: TWIN_CONFIG.unitHp,
      uberBaseHp: 720, // 2体合計1440（UBER SHOOTING STARと統一）
      maxPosture: TWIN_CONFIG.unitPosture,
      breakDuration: TWIN_CONFIG.breakDuration,
      breakDamageMultiplier: TWIN_CONFIG.breakDamageMultiplier,
      parryPostureDamage: 32,
    });
    this.unitColor = color;
    this.alive = true;
    this.isPhantom = false;
    this.reset(x, y);
  }

  reset(x, y) {
    super.reset(x, y);
    this.alive = true;
    this.isPhantom = false;
    this.beamAngle = Math.PI;
    this.beamTickTimer = 0;
    this.dashStartX = x;
    this.dashStartY = y;
    this.dashEndX = x;
    this.dashEndY = y;
    this.actionDone = false;
  }

  takeDamage(rawDamage, postureChip, effects, isMelee = false) {
    if (!this.alive) return { finalDamage: 0, isBreakCrit: false, broke: false, executed: false };
    const res = super.takeDamage(rawDamage, postureChip, effects, isMelee);
    if (this.hp <= 0) {
      this.alive = false;
      effects.playEnemyBreak(this.x, this.y, true);
      effects.spawnFloatingText(this.x, this.y - 40, `${this.bossName} DOWN!`, this.unitColor, 1.3, 0.9);
    }
    return res;
  }

  takeSpecialDamage(rawDamage, effects) {
    if (!this.alive) return { finalDamage: 0, isBreakCrit: false, broke: false, executed: false };
    const res = super.takeSpecialDamage(rawDamage, effects);
    if (this.hp <= 0) {
      this.alive = false;
      effects.playEnemyBreak(this.x, this.y, true);
      effects.spawnFloatingText(this.x, this.y - 40, `${this.bossName} DOWN!`, this.unitColor, 1.3, 0.9);
    }
    return res;
  }

  getActiveMeleeAttack() {
    if (!this.alive || this.isBroken || this.attackHitResolved) return null;
    if (this.state === 'melee' && this.phase === 'active') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: 148,
        arcAngle: (140 * Math.PI) / 180,
        damage: Math.round(20 * this.damageMult),
      };
    }
    if (this.state === 'dual_dash' && this.phase === 'dash') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: this.radius + 32,
        arcAngle: Math.PI * 2,
        damage: Math.round(26 * this.damageMult),
      };
    }
    return null;
  }

  startTurnAction(player) {
    const angleToPlayer = Math.atan2(player.y - this.y, player.x - this.x);
    this.actionDone = false;
    if (Math.random() < 0.52) {
      this.state = 'melee';
      this.phase = 'approach';
      this.phaseTimer = 0.45;
      this.attackAngle = angleToPlayer;
      this.swingDir *= -1;
      this.activeAttackId += 1;
      this.attackHitResolved = false;
    } else {
      this.state = 'beam';
      this.phase = 'charge';
      this.phaseDuration = 0.65;
      this.phaseTimer = 0.65;
      this.beamAngle = angleToPlayer;
      this.beamTickTimer = 0;
    }
  }

  updateUnit(dt, player, arenaW, arenaH, effects, isActiveTurn, orbitSign, bullets = null) {
    if (!this.alive) return;
    if (this._updateCommonTimers(dt)) {
      this.actionDone = true;
      return;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const angleToPlayer = Math.atan2(dy, dx);

    // 待機モード（相方が攻撃中：距離を保ってゆっくり旋回＋壁反発で画面端張り付き防止）
    if (this.state === 'idle' || this.state === 'neutral' || (!isActiveTurn && this.state !== 'dual_dash')) {
      this.angle = angleToPlayer;
      const wall = this._getWallRepulsion(arenaW, arenaH, 150, 260);
      const desired = 320;
      const push = clamp((dist - desired) / 140, -1, 1);
      const tang = angleToPlayer + (Math.PI / 2) * orbitSign;
      this.x += ((dx / dist) * push * 125 + Math.cos(tang) * 155 + wall.rx) * dt;
      this.y += ((dy / dist) * push * 125 + Math.sin(tang) * 155 + wall.ry) * dt;
      this._clampArena(arenaW, arenaH);
      return;
    }

    if (this.state === 'melee') {
      if (this.phase === 'approach') {
        this.angle = angleToPlayer;
        this.x += (dx / dist) * 560 * dt;
        this.y += (dy / dist) * 560 * dt;
        this._clampArena(arenaW, arenaH);
        this.phaseTimer -= dt;
        if (dist <= 130 || this.phaseTimer <= 0) {
          this.phase = 'telegraph';
          this.phaseTimer = 0.44;
          this.attackAngle = angleToPlayer;
          this.activeAttackId += 1;
          this.attackHitResolved = false;
        }
      } else if (this.phase === 'telegraph') {
        if (this.phaseTimer > 0.14) this.attackAngle = angleToPlayer;
        this.angle = this.attackAngle;
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = 0.12;
          effects.playEnemySwing(this.x, this.y, this.attackAngle, (140 * Math.PI) / 180, 148, this.swingDir, false);
        }
      } else if (this.phase === 'active') {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'recover';
          this.phaseTimer = 0.35;
        }
      } else {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.actionDone = true;
        }
      }
    } else if (this.state === 'beam') {
      if (this.phase === 'charge') {
        // 発射直前の0.24秒間は旋回を止めて射線を固定
        if (this.phaseTimer > 0.24) {
          this.beamAngle = angleToPlayer;
        }
        this.angle = this.beamAngle;
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'fire';
          this.phaseDuration = 1.25;
          this.phaseTimer = 1.25;
          this.beamTickTimer = 0;
          effects.audio.playBeamHum();
        }
      } else if (this.phase === 'fire') {
        const diff = normalizeAngle(angleToPlayer - this.beamAngle);
        const turn = 0.55 * dt;
        this.beamAngle += Math.abs(diff) <= turn ? diff : Math.sign(diff) * turn;
        this.angle = this.beamAngle;
        effects.audio.playBeamHum();

        this.beamTickTimer -= dt;
        if (this.beamTickTimer <= 0) {
          this.beamTickTimer = 0.15;
          const beamAngles = this.isUber ? [this.beamAngle - 0.24, this.beamAngle, this.beamAngle + 0.24] : [this.beamAngle];
          for (const ba of beamAngles) {
            const x1 = this.x + Math.cos(ba) * this.radius;
            const y1 = this.y + Math.sin(ba) * this.radius;
            const x2 = x1 + Math.cos(ba) * 1150;
            const y2 = y1 + Math.sin(ba) * 1150;
            if (segmentCircleIntersects(x1, y1, x2, y2, player.x, player.y, player.radius + 14)) {
              const res = player.resolveIncomingAttack(this.x, this.y, Math.round(12 * this.damageMult), 'bullet', effects, 'thermal', true);
              if (res.outcome === 'parry') {
                effects.playParryBullet(res.contactX, res.contactY, ba + Math.PI);
                this.applyPostureDamage(7, effects);
              } else if (res.outcome === 'guard') {
                effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
              } else if (res.outcome === 'hit') {
                if (this.isUber) {
                  if (typeof player.addPlayerAilmentBuildup === 'function') {
                    player.addPlayerAilmentBuildup('magnet', 75, effects);
                  }
                  if (typeof player.applyUberDebuff === 'function') {
                    player.applyUberDebuff('slow', { duration: 6.0, slowPct: 50 }, effects);
                  }
                }
                effects.playHitPlayer(player.x, player.y);
              }
              break;
            }
          }
        }
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          if (this.isUber && bullets) {
            for (let k = 0; k < 6; k++) {
              const ba = this.beamAngle + (k - 2.5) * 0.24;
              bullets.push(
                new Bullet(this.x + Math.cos(ba) * (this.radius + 6), this.y + Math.sin(ba) * (this.radius + 6), ba, {
                  owner: 'enemy',
                  sourceEnemy: this,
                  speed: 440,
                  radius: 8,
                  damage: Math.round(13 * this.damageMult),
                  color: this.unitColor,
                  onHitDebuff: { kind: 'slow', duration: 6.0, slowPct: 50 },
                  onHitAilment: { kind: 'magnet', amount: 70 },
                })
              );
            }
          }
          this.state = 'neutral';
          this.actionDone = true;
        }
      }
    }
  }

  drawTelegraph(ctx) {
    if (!this.alive || this.isBroken) return;
    if (this.state === 'beam' && (this.phase === 'charge' || this.phase === 'fire')) {
      const ratio = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      const beamAngles = this.isUber ? [this.beamAngle - 0.24, this.beamAngle, this.beamAngle + 0.24] : [this.beamAngle];
      for (const ba of beamAngles) {
        const sx = this.x + Math.cos(ba) * this.radius;
        const sy = this.y + Math.sin(ba) * this.radius;
        drawBossBeam(ctx, sx, sy, ba, 1150, 26, this.phase === 'charge', ratio);
      }
    } else if (this.state === 'melee' && this.phase === 'telegraph') {
      const half = ((140 * Math.PI) / 180) * 0.5;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = this.phaseTimer <= 0.14 ? 'rgba(255, 224, 102, 0.28)' : 'rgba(192, 132, 252, 0.18)';
      ctx.strokeStyle = this.phaseTimer <= 0.14 ? '#ffe066' : this.unitColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 148, this.attackAngle - half, this.attackAngle + half);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (this.state === 'dual_dash' && this.phase === 'aim') {
      ctx.save();
      ctx.strokeStyle = this.phaseTimer <= 0.18 ? '#ffe066' : this.unitColor;
      ctx.lineWidth = this.phaseTimer <= 0.18 ? 6 : 4;
      ctx.setLineDash([14, 8]);
      ctx.beginPath();
      ctx.moveTo(this.dashStartX, this.dashStartY);
      ctx.lineTo(this.dashEndX, this.dashEndY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.isPhantom) ctx.globalAlpha = 0.65;
    this.drawBreakAura(ctx);

    const isMeleeGlint = !this.isBroken && this.state === 'melee' && this.phase === 'telegraph' && this.phaseTimer <= 0.14;

    ctx.save();
    ctx.rotate(this.angle);
    if (NS.mechaDraw && NS.mechaDraw.drawTwinChassis) {
      NS.mechaDraw.drawTwinChassis(ctx, {
        r: this.radius,
        unitId: this.unitId,
        unitColor: this.unitColor,
        isHit: this.hitFlashTimer > 0,
        isBroken: this.isBroken,
        isDashing: this.state === 'dual_dash',
        isBeam: this.state === 'beam' && (this.phase === 'charge' || this.phase === 'fire'),
        isMelee: this.state === 'melee' && (this.phase === 'telegraph' || this.phase === 'active'),
        time: this.animTime,
        hpRatio: this.hp / Math.max(1, this.maxHp),
      });
    }
    ctx.restore();

    if (isMeleeGlint && NS.mechaDraw) {
      NS.mechaDraw.drawParryGlint(ctx, 1 - Math.max(0, this.phaseTimer) / 0.14, 0.85);
    }

    // 個別HPバー（最大ライフの50%ずつを明示）
    if (!this.isPhantom) {
      const barW = 68;
      const barY = -this.radius - 18;
      ctx.fillStyle = 'rgba(5, 9, 16, 0.88)';
      ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, 8);
      ctx.fillStyle = this.unitColor;
      ctx.fillRect(-barW / 2, barY, barW * Math.max(0, this.hp / this.maxHp), 6);
    }
    ctx.restore();
  }
}

class TwinBossController {
  constructor(x, y) {
    this.bossName = TWIN_CONFIG.bossName;
    this.radius = TWIN_CONFIG.radius;
    this.units = [
      new TwinUnit('TWIN ALPHA', '#38d9ff', x, y - 100),
      new TwinUnit('TWIN BETA', '#f472b6', x, y + 100),
    ];
    this.phantomUnit = null;
    this.reset(x, y);
  }

  get hp() {
    return this.units.reduce((s, u) => s + (u.alive ? u.hp : 0), 0);
  }

  get maxHp() {
    return this.units.reduce((s, u) => s + u.maxHp, 0);
  }

  get posture() {
    const u = this._getPrimaryUnit();
    return u ? u.posture : 0;
  }

  get maxPosture() {
    const u = this._getPrimaryUnit();
    return u ? u.maxPosture : TWIN_CONFIG.unitPosture;
  }

  get isBroken() {
    return this.units.some((u) => u.alive && u.isBroken);
  }

  get breakTimer() {
    const b = this.units.find((u) => u.alive && u.isBroken);
    return b ? b.breakTimer : 0;
  }

  get currentBreakDuration() {
    const b = this.units.find((u) => u.alive && u.isBroken);
    return b ? b.currentBreakDuration : TWIN_CONFIG.breakDuration;
  }

  get x() {
    const u = this._getPrimaryUnit();
    return u ? u.x : 800;
  }

  get y() {
    const u = this._getPrimaryUnit();
    return u ? u.y : 340;
  }

  _getPrimaryUnit() {
    const act = this.units[this.activeIndex];
    if (act && act.alive) return act;
    return this.units.find((u) => u.alive) || null;
  }

  getSubEntities() {
    return this.units.filter((u) => u.alive);
  }

  reset(x, y) {
    this.units[0].reset(x, y - 105);
    this.units[1].reset(x, y + 105);
    this.phantomUnit = null;
    this.state = 'neutral';
    this.activeIndex = 0;
    this.turnCooldown = 0.55;
    this.dualDashTriggered = false;
    this.dualDashPhase = 'none'; // 'none' | 'flyout' | 'aim' | 'dash'
    this.dualDashTimer = 0;
    this.entranceTimer = 0;
    this.isUber = Boolean(this.isUber);
    this.uberTetherCd = 5.5;
    this.uberTetherPhase = 'none'; // 'none' | 'setup' | 'sweep'
    this.uberTetherTimer = 0;
    this.uberTetherAngle = 0;
    this.uberTetherTick = 0;
    this.uberDualDash2Triggered = false;
    this.uberCrossX = x;
    this.uberCrossY = y;
    this.uberCrossPulse = null;
    this.uberSyncBroken = false;
  }

  enableUberMode() {
    this.isUber = true;
    this.bossName = '★ UBER TWIN // ALPHA & BETA';
    this.uberComboStreak = 0;
    this.uberTetherShotTimer = 0.4;
    for (const u of this.units) {
      u.enableUberMode();
      const origParry = u.onMeleeParried.bind(u);
      u.onMeleeParried = (px, py, fx) => {
        if (this.state === 'dual_dash') {
          this.uberSyncBroken = true;
        }
        return origParry(px, py, fx);
      };
    }
  }

  startEntrance(startX, startY, targetX, targetY) {
    this.reset(targetX, targetY);
    this.units[0].startEntrance(startX, startY - 120, targetX, targetY - 110);
    this.units[1].startEntrance(startX + 40, startY + 120, targetX, targetY + 110);
    this.state = 'entering';
  }

  getActiveMeleeAttack() {
    const list = this.getActiveMeleeAttacks();
    return list.length > 0 ? list[0] : null;
  }

  getActiveMeleeAttacks() {
    const out = [];
    for (const u of this.units) {
      const m = u.getActiveMeleeAttack();
      if (m) out.push({ attacker: u, melee: m });
    }
    if (this.phantomUnit && this.phantomUnit.alive) {
      const pm = this.phantomUnit.getActiveMeleeAttack();
      if (pm) out.push({ attacker: this.phantomUnit, melee: pm });
    }
    return out;
  }

  _startDualDash(player, effects) {
    this.dualDashTriggered = true;
    this.state = 'dual_dash';
    this.dualDashPhase = 'flyout';
    this.dualDashTimer = 0.45;
    this.phantomUnit = null;
    this.uberSyncBroken = false;
    this.uberCrossPulse = null;

    const aliveUnits = this.units.filter((u) => u.alive);
    if (aliveUnits.length === 1) {
      // 片方撃墜後に50%到達した場合も、相方ファントムと2方向同時突進を実行
      const deadIdx = this.units[0].alive ? 1 : 0;
      const ph = new TwinUnit(this.units[deadIdx].bossName, this.units[deadIdx].unitColor, aliveUnits[0].x, aliveUnits[0].y);
      ph.isPhantom = true;
      ph.isUber = this.isUber;
      this.phantomUnit = ph;
    }

    const actors = this.phantomUnit ? [...aliveUnits, this.phantomUnit] : aliveUnits;
    for (const u of actors) {
      u.isBroken = false;
      u.state = 'dual_dash';
      u.phase = 'flyout';
      u.attackHitResolved = false;
    }
    effects.spawnFloatingText(
      player.x,
      player.y - 60,
      this.isUber ? 'MIRROR SCISSORS CROSS!!' : 'TWIN CROSS DASH!!',
      '#ffe066',
      1.35,
      1.0
    );
    effects.audio.playDodge();
  }

  _startUberTetherSweep(arenaW, arenaH, effects) {
    this.state = 'uber_tether_sweep';
    this.uberTetherPhase = 'setup';
    this.uberTetherTimer = 0.85;
    this.uberTetherAngle = Math.random() * Math.PI * 2;
    this.uberTetherTick = 0;
    this.phantomUnit = null;
    const aliveUnits = this.units.filter((u) => u.alive);
    if (aliveUnits.length === 1) {
      const deadIdx = this.units[0].alive ? 1 : 0;
      const ph = new TwinUnit(this.units[deadIdx].bossName, this.units[deadIdx].unitColor, aliveUnits[0].x, aliveUnits[0].y);
      ph.isPhantom = true;
      ph.isUber = true;
      this.phantomUnit = ph;
    }
    effects.spawnFloatingText(arenaW * 0.5, arenaH * 0.25, 'SYNCHRO LASER CAGE!!', '#38d9ff', 1.25, 0.85);
  }

  update(dt, player, arenaW, arenaH, bullets, effects) {
    if (this.state === 'entering') {
      this.units[0]._updateEntrance(dt, effects);
      this.units[1]._updateEntrance(dt, effects);
      if (this.units[0].state !== 'entering' && this.units[1].state !== 'entering') {
        this.state = 'neutral';
        this.turnCooldown = 0.5;
      }
      return;
    }

    // UBER交差十字電磁衝撃波の更新
    if (this.uberCrossPulse) {
      const cp = this.uberCrossPulse;
      cp.timer -= dt;
      if (!cp.hitPlayer && cp.timer > 0) {
        const hitH = Math.abs(player.y - cp.y) <= 22 + player.radius;
        const hitV = Math.abs(player.x - cp.x) <= 22 + player.radius;
        if (hitH || hitV) {
          cp.hitPlayer = true;
          const res = player.resolveIncomingAttack(cp.x, cp.y, Math.round(22 * (this.units[0]?.damageMult || 1)), 'bullet', effects, null, true);
          if (res.outcome === 'parry') {
            effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
          } else if (res.outcome === 'guard') {
            effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
          } else if (res.outcome === 'hit') {
            if (typeof player.addPlayerAilmentBuildup === 'function') {
              player.addPlayerAilmentBuildup('magnet', 90, effects);
            }
            if (typeof player.applyUberDebuff === 'function') {
              player.applyUberDebuff('slow', { duration: 6.0, slowPct: 55 }, effects);
            }
            effects.playHitPlayer(player.x, player.y);
          }
        }
      }
      if (cp.timer <= 0) this.uberCrossPulse = null;
    }

    // 合計ライフ50%以下（UBER時は65%・30%の2回）になったとき、交差突進！
    if (this.state === 'neutral') {
      if (!this.dualDashTriggered && this.hp > 0 && this.hp <= this.maxHp * (this.isUber ? 0.65 : 0.5)) {
        this._startDualDash(player, effects);
      } else if (this.isUber && this.dualDashTriggered && !this.uberDualDash2Triggered && this.hp > 0 && this.hp <= this.maxHp * 0.3) {
        this.uberDualDash2Triggered = true;
        this._startDualDash(player, effects);
      }
    }

    if (this.state === 'uber_tether_sweep') {
      const actors = this.phantomUnit
        ? [...this.units.filter((u) => u.alive), this.phantomUnit]
        : this.units.filter((u) => u.alive);
      if (actors.length < 2) {
        this.phantomUnit = null;
        this.state = 'neutral';
        return;
      }
      const cx = arenaW * 0.5;
      const cy = arenaH * 0.5;
      const rad = Math.min(arenaW, arenaH) * 0.42;
      const a0 = this.uberTetherAngle;
      const a1 = a0 + Math.PI;
      const t0x = cx + Math.cos(a0) * rad;
      const t0y = cy + Math.sin(a0) * rad;
      const t1x = cx + Math.cos(a1) * rad;
      const t1y = cy + Math.sin(a1) * rad;
      this.uberTetherTimer -= dt;
      if (this.uberTetherPhase === 'setup') {
        actors[0].x += (t0x - actors[0].x) * Math.min(1, dt * 7);
        actors[0].y += (t0y - actors[0].y) * Math.min(1, dt * 7);
        actors[1].x += (t1x - actors[1].x) * Math.min(1, dt * 7);
        actors[1].y += (t1y - actors[1].y) * Math.min(1, dt * 7);
        actors[0].angle = Math.atan2(actors[1].y - actors[0].y, actors[1].x - actors[0].x);
        actors[1].angle = Math.atan2(actors[0].y - actors[1].y, actors[0].x - actors[1].x);
        if (this.uberTetherTimer <= 0) {
          this.uberTetherPhase = 'sweep';
          this.uberTetherTimer = 2.65;
          effects.audio.playBeamHum();
        }
      } else {
        this.uberTetherAngle += 0.62 * dt;
        actors[0].x = cx + Math.cos(this.uberTetherAngle) * rad;
        actors[0].y = cy + Math.sin(this.uberTetherAngle) * rad;
        actors[1].x = cx + Math.cos(this.uberTetherAngle + Math.PI) * rad;
        actors[1].y = cy + Math.sin(this.uberTetherAngle + Math.PI) * rad;
        actors[0].angle = Math.atan2(actors[1].y - actors[0].y, actors[1].x - actors[0].x);
        actors[1].angle = Math.atan2(actors[0].y - actors[1].y, actors[0].x - actors[1].x);
        this.uberTetherTick -= dt;
        if (this.uberTetherTick <= 0) {
          this.uberTetherTick = 0.2;
          if (segmentCircleIntersects(actors[0].x, actors[0].y, actors[1].x, actors[1].y, player.x, player.y, player.radius + 14)) {
            const res = player.resolveIncomingAttack(cx, cy, Math.round(14 * (actors[0].damageMult || 1)), 'bullet', effects, null, true);
            if (res.outcome === 'parry') {
              effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
              actors[0].applyPostureDamage(10, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
            } else if (res.outcome === 'hit') {
              if (typeof player.addPlayerAilmentBuildup === 'function') {
                player.addPlayerAilmentBuildup('magnet', 80, effects);
              }
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('slow', { duration: 6.0, slowPct: 55 }, effects);
              }
              effects.playHitPlayer(player.x, player.y);
            }
          }
        }
        this.uberTetherShotTimer = (this.uberTetherShotTimer || 0) - dt;
        if (this.uberTetherShotTimer <= 0 && bullets) {
          this.uberTetherShotTimer = 0.55;
          for (const actor of actors) {
            const aimP = Math.atan2(player.y - actor.y, player.x - actor.x);
            for (const off of [-0.26, 0, 0.26]) {
              const ba = aimP + off;
              bullets.push(
                new Bullet(actor.x + Math.cos(ba) * (actor.radius + 6), actor.y + Math.sin(ba) * (actor.radius + 6), ba, {
                  owner: 'enemy',
                  sourceEnemy: actor,
                  speed: 410,
                  radius: 7.5,
                  damage: Math.round(13 * (actor.damageMult || 1)),
                  color: actor.unitColor,
                  onHitDebuff: { kind: 'slow', duration: 6.0, slowPct: 50 },
                  onHitAilment: { kind: 'magnet', amount: 70 },
                })
              );
            }
          }
        }
        if (this.uberTetherTimer <= 0) {
          this.phantomUnit = null;
          this.state = 'neutral';
          this.uberTetherPhase = 'none';
          this.turnCooldown = 0.2;
          for (const u of this.units) {
            if (u.alive) {
              u.state = 'neutral';
              u.phase = 'idle';
            }
          }
        }
      }
      return;
    }

    if (this.state === 'dual_dash') {
      const actors = this.phantomUnit
        ? [...this.units.filter((u) => u.alive), this.phantomUnit]
        : this.units.filter((u) => u.alive);

      this.dualDashTimer -= dt;
      if (this.dualDashPhase === 'flyout') {
        for (const u of actors) {
          u.y -= 1300 * dt;
        }
        if (this.dualDashTimer <= 0) {
          this.dualDashPhase = 'aim';
          this.dualDashTimer = 0.78;
          // 1体目：自機の真上または真下 / 2体目：自機の左または右
          const fromTop = Math.random() < 0.5;
          const fromLeft = Math.random() < 0.5;
          const px = clamp(player.x, 120, arenaW - 120);
          const py = clamp(player.y, 120, arenaH - 120);
          this.uberCrossX = px;
          this.uberCrossY = py;

          if (actors[0]) {
            const u0 = actors[0];
            u0.x = px;
            u0.y = fromTop ? -45 : arenaH + 45;
            u0.dashStartX = u0.x;
            u0.dashStartY = u0.y;
            u0.dashEndX = px;
            u0.dashEndY = fromTop ? arenaH + 60 : -60;
            u0.attackAngle = Math.atan2(u0.dashEndY - u0.dashStartY, u0.dashEndX - u0.dashStartX);
            u0.angle = u0.attackAngle;
            u0.phase = 'aim';
            u0.phaseTimer = this.dualDashTimer;
          }
          if (actors[1]) {
            const u1 = actors[1];
            u1.x = fromLeft ? -45 : arenaW + 45;
            u1.y = py;
            u1.dashStartX = u1.x;
            u1.dashStartY = u1.y;
            u1.dashEndX = fromLeft ? arenaW + 60 : -60;
            u1.dashEndY = py;
            u1.attackAngle = Math.atan2(u1.dashEndY - u1.dashStartY, u1.dashEndX - u1.dashStartX);
            u1.angle = u1.attackAngle;
            u1.phase = 'aim';
            u1.phaseTimer = this.dualDashTimer;
          }
        }
      } else if (this.dualDashPhase === 'aim') {
        for (const u of actors) u.phaseTimer = this.dualDashTimer;
        if (this.dualDashTimer <= 0) {
          this.dualDashPhase = 'dash';
          this.dualDashTimer = this.isUber ? 0.72 : 0.42;
          this._uberCrossFired = false;
          for (const u of actors) {
            u.phase = 'dash';
            u.activeAttackId += 1;
            u.attackHitResolved = false;
            effects.audio.playEnemySwing(true);
          }
        }
      } else if (this.dualDashPhase === 'dash') {
        const totalDur = this.isUber ? 0.72 : 0.42;
        const elapsed = totalDur - Math.max(0, this.dualDashTimer);
        if (actors[0]) {
          const p0 = clamp(elapsed / 0.42, 0, 1);
          actors[0].x = actors[0].dashStartX + (actors[0].dashEndX - actors[0].dashStartX) * p0;
          actors[0].y = actors[0].dashStartY + (actors[0].dashEndY - actors[0].dashStartY) * p0;
          if (p0 < 1 && Math.random() < 0.5) {
            effects.spawnAfterimage(actors[0].x, actors[0].y, actors[0].radius * 0.8, actors[0].angle, actors[0].unitColor, 0.2);
          }
        }
        if (actors[1]) {
          const delay1 = this.isUber ? 0.3 : 0;
          const p1 = clamp((elapsed - delay1) / 0.42, 0, 1);
          actors[1].x = actors[1].dashStartX + (actors[1].dashEndX - actors[1].dashStartX) * p1;
          actors[1].y = actors[1].dashStartY + (actors[1].dashEndY - actors[1].dashStartY) * p1;
          if (p1 > 0 && p1 < 1 && Math.random() < 0.5) {
            effects.spawnAfterimage(actors[1].x, actors[1].y, actors[1].radius * 0.8, actors[1].angle, actors[1].unitColor, 0.2);
          }
          if (this.isUber && !this._uberCrossFired && p1 >= 0.45) {
            this._uberCrossFired = true;
            if (this.uberSyncBroken) {
              effects.spawnFloatingText(this.uberCrossX, this.uberCrossY - 30, 'SYNC BROKEN!!', '#6ef7ff', 1.25, 0.8);
              if (actors[1].alive && !actors[1].isPhantom) {
                actors[1].applyPostureDamage(actors[1].maxPosture * 0.14, effects);
              }
            } else {
              this.uberCrossPulse = { x: this.uberCrossX, y: this.uberCrossY, timer: 0.36, maxTimer: 0.36, hitPlayer: false };
              if (bullets) {
                for (let k = 0; k < 8; k++) {
                  const ba = (k / 8) * Math.PI * 2;
                  bullets.push(
                    new Bullet(this.uberCrossX, this.uberCrossY, ba, {
                      owner: 'enemy',
                      sourceEnemy: actors[0],
                      speed: 400,
                      radius: 8,
                      damage: Math.round(14 * (actors[0]?.damageMult || 1)),
                      color: '#c084fc',
                      onHitDebuff: { kind: 'slow', duration: 6.0, slowPct: 55 },
                      onHitAilment: { kind: 'magnet', amount: 75 },
                    })
                  );
                }
              }
              effects.spawnRing(this.uberCrossX, this.uberCrossY, 16, 150, '#c084fc', 6, 0.3);
              effects.audio.playPulse(true);
            }
          }
        }
        if (this.dualDashTimer <= 0) {
          this.phantomUnit = null;
          this.state = 'neutral';
          this.dualDashPhase = 'none';
          this.turnCooldown = 0.7;
          this.units.forEach((u, idx) => {
            if (u.alive) {
              u.x = clamp(u.x, 120, arenaW - 120);
              u.y = clamp(idx === 0 ? 180 : arenaH - 180, 120, arenaH - 120);
              u.state = 'neutral';
              u.phase = 'idle';
            }
          });
        }
      }
      return;
    }

    if (this.isUber) {
      this.uberTetherCd -= dt;
      if (this.uberTetherCd <= 0 && !this.units.some((u) => u.alive && (u.state === 'melee' || u.state === 'beam' || u.isBroken))) {
        this.uberTetherCd = 4.8;
        this._startUberTetherSweep(arenaW, arenaH, effects);
        return;
      }
    }

    // 通常時：2体が交互に行動（同時には行動しない）
    const active = this.units[this.activeIndex];
    if (!active || !active.alive) {
      this.activeIndex = this.activeIndex === 0 ? 1 : 0;
    }
    const curr = this.units[this.activeIndex];
    const isCurrBusy = curr && curr.alive && (curr.state === 'melee' || curr.state === 'beam');

    if (!isCurrBusy) {
      this.turnCooldown -= dt;
      if (this.turnCooldown <= 0 && curr && curr.alive && !curr.isBroken) {
        curr.startTurnAction(player);
      }
    }

    this.units[0].updateUnit(dt, player, arenaW, arenaH, effects, this.activeIndex === 0, 1, bullets);
    this.units[1].updateUnit(dt, player, arenaW, arenaH, effects, this.activeIndex === 1, -1, bullets);

    if (curr && curr.actionDone) {
      curr.actionDone = false;
      const otherIdx = this.activeIndex === 0 ? 1 : 0;
      if (this.units[otherIdx].alive) {
        this.activeIndex = otherIdx;
      }
      if (this.isUber) {
        this.uberComboStreak = (this.uberComboStreak || 0) + 1;
        if (this.uberComboStreak >= 5) {
          this.uberComboStreak = 0;
          this.turnCooldown = 0.85;
        } else {
          this.turnCooldown = 0.08;
        }
      } else {
        this.turnCooldown = 0.48;
      }
    }
  }

  drawTelegraph(ctx) {
    if (this.isUber) {
      if (this.state === 'uber_tether_sweep') {
        const actors = this.phantomUnit
          ? [...this.units.filter((u) => u.alive), this.phantomUnit]
          : this.units.filter((u) => u.alive);
        if (actors.length >= 2) {
          const u0 = actors[0];
          const u1 = actors[1];
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          if (this.uberTetherPhase === 'setup') {
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
            ctx.lineWidth = 4;
            ctx.setLineDash([12, 8]);
            ctx.beginPath();
            ctx.moveTo(u0.x, u0.y);
            ctx.lineTo(u1.x, u1.y);
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            const grad = ctx.createLinearGradient(u0.x, u0.y, u1.x, u1.y);
            grad.addColorStop(0, '#38d9ff');
            grad.addColorStop(0.5, '#f0abfc');
            grad.addColorStop(1, '#f472b6');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 20;
            ctx.lineCap = 'butt';
            ctx.beginPath();
            ctx.moveTo(u0.x, u0.y);
            ctx.lineTo(u1.x, u1.y);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(u0.x, u0.y);
            ctx.lineTo(u1.x, u1.y);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      if (this.uberCrossPulse) {
        const cp = this.uberCrossPulse;
        const a = Math.max(0, cp.timer / Math.max(0.01, cp.maxTimer));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 34 * a;
        ctx.beginPath();
        ctx.moveTo(0, cp.y);
        ctx.lineTo(1400, cp.y);
        ctx.moveTo(cp.x, 0);
        ctx.lineTo(cp.x, 900);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 10 * a;
        ctx.stroke();
        ctx.restore();
      }
    }
    for (const u of this.units) u.drawTelegraph(ctx);
    if (this.phantomUnit) this.phantomUnit.drawTelegraph(ctx);
  }

  draw(ctx) {
    for (const u of this.units) u.draw(ctx);
    if (this.phantomUnit) this.phantomUnit.draw(ctx);
  }
}

// ============================================================
// BOSS 8: COMPRESSOR（コンプレッサー）
// ・直線的に比較的素早く常に移動
// ・メイン：移動しながらパルスマイン設置（範囲侵入1秒後 or 設置5秒後に電磁爆発）
//   パルスをパリィすると電磁アークが発生し、敵やマインへ瞬時に跳ね返り（マインは誘爆！）
// ・サブ（低頻度）：ライフル連射、ミサイル
// ============================================================
const COMPRESSOR_CONFIG = {
  bossName: 'COMPRESSOR',
  radius: 44,
  maxHp: 990, // ボス基礎ダメージ軽減40%導入に併せて調整（旧1650 × 0.6）
  maxPosture: 110,
  breakDuration: 3.0,
  breakDamageMultiplier: 2.75,
  parryPostureDamage: 32,
};

class CompressorBoss extends BaseBoss {
  constructor(x, y) {
    super(COMPRESSOR_CONFIG);
    this.reset(x, y);
  }

  reset(x, y) {
    super.reset(x, y);
    this.moveAngle = Math.PI * 0.75;
    this.turnTimer = 1.4;
    this.mineDropTimer = 1.1;
    this.subAttackTimer = 2.6;
    this.rifleBurstLeft = 0;
    this.rifleTickTimer = 0;
    this.mines = []; // [{ x, y, age, triggered, fuse, triggerRadius, blastRadius, alive }]
    this.expandingPulses = []; // [{ x, y, radius, speed, damage, hitPlayer }]
    this.uberTeslaCd = 4.2;
    this.uberTeslaLinks = [];
    this.uberGravityCd = 6.8;
    this.uberGravityCore = null;
  }

  _detonateMine(mine, player, effects, fromArc = false, bullets = null) {
    if (!mine.alive) return;
    mine.alive = false;
    effects.spawnRing(mine.x, mine.y, 12, mine.blastRadius, fromArc ? '#ffe066' : '#22d3ee', 6, 0.28);
    effects.spawnRing(mine.x, mine.y, 6, mine.blastRadius * 0.72, '#a855f7', 3, 0.22);
    effects.audio.playPulse(false);

    if (fromArc) {
      // アーク誘爆したマインは周囲のボスへダメージを与える
      if (Math.hypot(this.x - mine.x, this.y - mine.y) <= mine.blastRadius + this.radius + 45) {
        this.takeDamage(55, 22, effects, false);
      }
      return;
    }

    // 通常起爆：マイン中心から中程度の範囲（半径270px）まで円形に広がる電磁パルス波を放つ
    this.expandingPulses.push({
      x: mine.x,
      y: mine.y,
      radius: 14,
      maxRadius: this.isUber ? 310 : 270,
      speed: this.isUber ? 440 : 410,
      damage: Math.round(19 * this.damageMult),
      hitPlayer: false,
    });
    if (this.isUber && bullets) {
      const baseA = Math.atan2(player.y - mine.y, player.x - mine.x);
      for (let k = 0; k < 4; k++) {
        const ba = baseA + (k / 4) * Math.PI * 2;
        bullets.push(
          new Bullet(mine.x, mine.y, ba, {
            owner: 'enemy',
            sourceEnemy: this,
            speed: 395,
            radius: 7.5,
            damage: Math.round(13 * this.damageMult),
            color: '#38d9ff',
            onHitDebuff: { kind: 'en_leak', duration: 8.0 },
            onHitAilment: { kind: 'magnet', amount: 75 },
          })
        );
      }
    }
  }

  _updateExpandingPulses(dt, player, effects) {
    for (let i = this.expandingPulses.length - 1; i >= 0; i--) {
      const p = this.expandingPulses[i];
      p.radius += p.speed * dt;
      const maxR = p.maxRadius || 270;
      if (!p.hitPlayer && p.radius <= maxR) {
        const dist = Math.hypot(player.x - p.x, player.y - p.y);
        if (Math.abs(dist - p.radius) <= player.radius + 16) {
          p.hitPlayer = true;
          const res = player.resolveIncomingAttack(p.x, p.y, p.damage, 'bullet', effects, null, true);
          if (res.outcome === 'parry') {
            effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
            this._triggerPulseParryArc(player.x, player.y, player, effects);
          } else if (res.outcome === 'guard') {
            effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
          } else if (res.outcome === 'hit') {
            if (this.isUber) {
              if (typeof player.addPlayerAilmentBuildup === 'function') {
                player.addPlayerAilmentBuildup('magnet', 80, effects);
              }
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('en_leak', { duration: 8.0 }, effects);
              }
            }
            effects.playHitPlayer(player.x, player.y);
          }
        }
      }
      if (p.radius >= maxR) {
        this.expandingPulses.splice(i, 1);
      }
    }
  }

  /**
   * パルスダメージをパリィした際の電磁アーク連鎖！
   * 敵（ボス）や他のパルスマインへ瞬時に跳ね返ってダメージ＆マイン即時誘爆！
   */
  _triggerPulseParryArc(startX, startY, player, effects) {
    effects.spawnFloatingText(startX, startY - 36, 'ARC REFLECT!!', '#5cf2ff', 1.25, 0.8);
    let curX = startX;
    let curY = startY;
    const hitSet = new Set();
    const maxBounces = 6;

    for (let step = 0; step < maxBounces; step++) {
      const candidates = [];
      for (const m of this.mines) {
        if (m.alive && !hitSet.has(m)) {
          candidates.push({ kind: 'mine', obj: m, x: m.x, y: m.y, d: Math.hypot(m.x - curX, m.y - curY) });
        }
      }
      if (!hitSet.has(this) && this.hp > 0) {
        candidates.push({ kind: 'boss', obj: this, x: this.x, y: this.y, d: Math.hypot(this.x - curX, this.y - curY) });
      }
      candidates.sort((a, b) => a.d - b.d);
      const next = candidates.find((c) => c.d <= 520);
      if (!next) break;

      hitSet.add(next.obj);
      this.arcVisuals.push({ x1: curX, y1: curY, x2: next.x, y2: next.y, color: '#38d9ff', life: 0.28, maxLife: 0.28 });

      if (next.kind === 'boss') {
        this.takeDamage(62, 26, effects, false);
        effects.spawnRing(this.x, this.y, 12, this.radius + 38, '#38d9ff', 4, 0.24);
      } else {
        // アークを受けたマインは爆発！
        this._detonateMine(next.obj, player, effects, true);
      }
      curX = next.x;
      curY = next.y;
    }
  }

  update(dt, player, arenaW, arenaH, bullets, effects) {
    if (this.state === 'entering') {
      this._updateEntrance(dt, effects);
      return;
    }

    // 設置済みパルスマイン＆拡大パルス波の更新（ブレイク中でも進行）
    this._updateExpandingPulses(dt, player, effects);
    if (this.isUber) {
      if (this.uberTeslaCd > 0) this.uberTeslaCd = Math.max(0, this.uberTeslaCd - dt);
      if (this.uberGravityCd > 0) this.uberGravityCd = Math.max(0, this.uberGravityCd - dt);
      const aliveMines = this.mines.filter((m) => m.alive);
      if (this.uberTeslaCd <= 0 && aliveMines.length >= 2 && this.uberTeslaLinks.length === 0) {
        this.uberTeslaCd = 2.8;
        const pairs = [];
        for (let a = 0; a < aliveMines.length; a++) {
          for (let b = a + 1; b < aliveMines.length; b++) {
            const d = Math.hypot(aliveMines[a].x - aliveMines[b].x, aliveMines[a].y - aliveMines[b].y);
            if (d <= 480) pairs.push({ m1: aliveMines[a], m2: aliveMines[b], d });
          }
        }
        pairs.sort((p1, p2) => p1.d - p2.d);
        for (const pr of pairs.slice(0, 7)) {
          this.uberTeslaLinks.push({ m1: pr.m1, m2: pr.m2, phase: 'warn', timer: 0.68, maxTimer: 0.68, hitPlayer: false });
        }
      }
      for (let i = this.uberTeslaLinks.length - 1; i >= 0; i--) {
        const lk = this.uberTeslaLinks[i];
        if (!lk.m1.alive || !lk.m2.alive) {
          this.uberTeslaLinks.splice(i, 1);
          continue;
        }
        lk.timer -= dt;
        if (lk.phase === 'warn' && lk.timer <= 0) {
          lk.phase = 'live';
          lk.timer = 0.42;
          lk.maxTimer = 0.42;
          effects.audio.playPulse(false);
        } else if (lk.phase === 'live') {
          if (!lk.hitPlayer && segmentCircleIntersects(lk.m1.x, lk.m1.y, lk.m2.x, lk.m2.y, player.x, player.y, player.radius + 10)) {
            lk.hitPlayer = true;
            const res = player.resolveIncomingAttack(
              (lk.m1.x + lk.m2.x) * 0.5,
              (lk.m1.y + lk.m2.y) * 0.5,
              Math.round(18 * this.damageMult),
              'bullet',
              effects,
              null,
              true
            );
            if (res.outcome === 'parry') {
              effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
              this._triggerPulseParryArc(player.x, player.y, player, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
            } else if (res.outcome === 'hit') {
              if (typeof player.addPlayerAilmentBuildup === 'function') {
                player.addPlayerAilmentBuildup('magnet', 85, effects);
              }
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('en_leak', { duration: 8.0 }, effects);
              }
              effects.playHitPlayer(player.x, player.y);
            }
          }
          if (lk.timer <= 0) this.uberTeslaLinks.splice(i, 1);
        }
      }

      if (!this.uberGravityCore && this.uberGravityCd <= 0 && !this.isBroken) {
        this.uberGravityCd = 4.6;
        const gx = clamp(arenaW * 0.5 + (Math.random() - 0.5) * 260, 180, arenaW - 180);
        const gy = clamp(arenaH * 0.5 + (Math.random() - 0.5) * 180, 150, arenaH - 150);
        this.uberGravityCore = { x: gx, y: gy, timer: 1.75, maxTimer: 1.75, radius: 285 };
        effects.spawnRing(gx, gy, 10, 90, '#a855f7', 4, 0.3);
        effects.spawnFloatingText(gx, gy - 30, 'GRAVITY CORE!', '#c084fc', 1.1, 0.7);
      }
      if (this.uberGravityCore) {
        const gc = this.uberGravityCore;
        gc.timer -= dt;
        const pdx = gc.x - player.x;
        const pdy = gc.y - player.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist > 26 && pdist < gc.radius + 90) {
          const pull = 165 * dt;
          player.x = clamp(player.x + (pdx / pdist) * pull, 24, arenaW - 24);
          player.y = clamp(player.y + (pdy / pdist) * pull, 24, arenaH - 24);
        }
        for (const m of this.mines) {
          if (!m.alive) continue;
          const mdx = gc.x - m.x;
          const mdy = gc.y - m.y;
          const md = Math.hypot(mdx, mdy);
          if (md > 34 && md < gc.radius + 140) {
            m.x += (mdx / md) * 110 * dt;
            m.y += (mdy / md) * 110 * dt;
          }
        }
        if (gc.timer <= 0) {
          for (const spd of [380, 520]) {
            this.expandingPulses.push({
              x: gc.x,
              y: gc.y,
              radius: 18,
              maxRadius: 460,
              speed: spd,
              damage: Math.round(23 * this.damageMult),
              hitPlayer: false,
              fromGravity: true,
            });
          }
          if (bullets) {
            for (let k = 0; k < 8; k++) {
              const ba = (k / 8) * Math.PI * 2;
              bullets.push(
                new Bullet(gc.x, gc.y, ba, {
                  owner: 'enemy',
                  sourceEnemy: this,
                  speed: 420,
                  radius: 8,
                  damage: Math.round(14 * this.damageMult),
                  color: '#c084fc',
                  onHitDebuff: { kind: 'en_leak', duration: 8.0 },
                  onHitAilment: { kind: 'magnet', amount: 80 },
                })
              );
            }
          }
          effects.spawnRing(gc.x, gc.y, 18, 160, '#c084fc', 6, 0.32);
          effects.audio.playPulse(true);
          this.uberGravityCore = null;
        }
      }
    }
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      if (!m.alive) {
        this.mines.splice(i, 1);
        continue;
      }
      m.age += dt;
      const naturalRem = Math.max(0, 5.0 - m.age);
      if (!m.triggered && Math.hypot(player.x - m.x, player.y - m.y) <= m.triggerRadius + player.radius) {
        m.triggered = true;
        // すでに残り1秒未満ならカウントも収縮リングも戻さず、短い残り時間をそのまま維持する
        m.fuse = Math.min(1.0, naturalRem);
        m.ringTotal = naturalRem < 1.0 ? 5.0 : 1.0;
      }
      if (m.triggered) {
        m.fuse -= dt;
        if (m.fuse <= 0) {
          this._detonateMine(m, player, effects, false, bullets);
        }
      } else if (m.age >= 5.0) {
        // 設置から5秒経ったら爆発
        this._detonateMine(m, player, effects, false, bullets);
      }
      if (!m.alive) this.mines.splice(i, 1);
    }

    if (this._updateCommonTimers(dt)) return;

    const angleToPlayer = Math.atan2(player.y - this.y, player.x - this.x);
    this.angle = angleToPlayer;

    // 常に直線的に比較的素早く移動し続ける
    const moveSpd = 295;
    this.x += Math.cos(this.moveAngle) * moveSpd * dt;
    this.y += Math.sin(this.moveAngle) * moveSpd * dt;

    const pad = this.radius + 26;
    if (this.x <= pad || this.x >= arenaW - pad) {
      this.moveAngle = Math.PI - this.moveAngle;
      this.x = clamp(this.x, pad, arenaW - pad);
    }
    if (this.y <= pad || this.y >= arenaH - pad) {
      this.moveAngle = -this.moveAngle;
      this.y = clamp(this.y, pad, arenaH - pad);
    }

    this.turnTimer -= dt;
    if (this.turnTimer <= 0) {
      this.turnTimer = 1.15 + Math.random() * 1.1;
      this.moveAngle = Math.random() * Math.PI * 2;
    }

    // メイン行動：移動しながらパルスマイン設置
    this.mineDropTimer -= dt;
    const maxMines = this.isUber ? 11 : 7;
    if (this.mineDropTimer <= 0 && this.mines.length < maxMines) {
      this.mineDropTimer = this.isUber ? 0.72 : 1.25;
      this.mines.push({
        x: this.x,
        y: this.y,
        age: 0,
        triggered: false,
        fuse: 1.0,
        triggerRadius: 105,
        blastRadius: 118,
        alive: true,
      });
      effects.spawnRing(this.x, this.y, 6, 36, '#a855f7', 3, 0.22);
    }

    // サブ行動（低頻度 / UBER時は高頻度連続射撃）：ライフル連射 or ミサイル
    if (this.rifleBurstLeft > 0) {
      this.rifleTickTimer -= dt;
      if (this.rifleTickTimer <= 0) {
        this.rifleTickTimer = this.isUber ? 0.1 : 0.13;
        this.rifleBurstLeft -= 1;
        const offsets = this.isUber ? [-0.2, 0, 0.2] : [0];
        for (const off of offsets) {
          const ba = this.angle + off + (Math.random() - 0.5) * 0.06;
          const bx = this.x + Math.cos(ba) * (this.radius + 6);
          const by = this.y + Math.sin(ba) * (this.radius + 6);
          bullets.push(
            new Bullet(bx, by, ba, {
              owner: 'enemy',
              sourceEnemy: this,
              speed: 500,
              damage: Math.round(12 * this.damageMult),
              onHitDebuff: this.isUber ? { kind: 'en_leak', duration: 8.0 } : null,
              onHitAilment: this.isUber ? { kind: 'magnet', amount: 65 } : null,
            })
          );
        }
        effects.playEnemyFire(this.x + Math.cos(this.angle) * (this.radius + 6), this.y + Math.sin(this.angle) * (this.radius + 6), this.angle);
      }
    } else {
      this.subAttackTimer -= dt;
      if (this.subAttackTimer <= 0) {
        if (this.isUber) {
          this.uberComboStreak = (this.uberComboStreak || 0) + 1;
          if (this.uberComboStreak >= 4) {
            this.uberComboStreak = 0;
            this.subAttackTimer = 1.9;
          } else {
            this.subAttackTimer = 0.85 + Math.random() * 0.35;
          }
        } else {
          this.subAttackTimer = 3.1 + Math.random() * 1.4;
        }
        if (Math.random() < 0.6) {
          this.rifleBurstLeft = this.isUber ? 8 : 5;
          this.rifleTickTimer = 0.08;
        } else {
          for (let k = 0; k < 4; k++) {
            const a = this.angle + (k - 1.5) * 0.45;
            bullets.push(new Missile(this.x, this.y, a, { sourceEnemy: this, damage: Math.round(13 * this.damageMult), radius: NS.MISSILE_CONFIG.bossRadius }));
          }
          effects.playMissileLaunch(this.x, this.y, this.angle);
        }
      }
    }
  }

  drawTelegraph(ctx) {
    if (this.isUber) {
      if (this.uberGravityCore) {
        const gc = this.uberGravityCore;
        const p = 1 - Math.max(0, gc.timer) / Math.max(0.01, gc.maxTimer);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(168, 85, 247, ${0.1 + p * 0.14})`;
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.55 + p * 0.35})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(gc.x, gc.y, gc.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const pullR = gc.radius * (1 - ((performance.now() * 0.0014) % 1));
        ctx.strokeStyle = 'rgba(233, 213, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gc.x, gc.y, Math.max(10, pullR), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#e9d5ff';
        ctx.beginPath();
        ctx.arc(gc.x, gc.y, 10 + p * 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const lk of this.uberTeslaLinks) {
        if (!lk.m1.alive || !lk.m2.alive) continue;
        if (lk.phase === 'warn') {
          ctx.save();
          ctx.strokeStyle = lk.timer < 0.22 ? '#ffe066' : 'rgba(192, 132, 252, 0.72)';
          ctx.lineWidth = lk.timer < 0.22 ? 3.5 : 2;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(lk.m1.x, lk.m1.y);
          ctx.lineTo(lk.m2.x, lk.m2.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        } else {
          drawLightningArc(ctx, lk.m1.x, lk.m1.y, lk.m2.x, lk.m2.y, '#c084fc', Math.min(1, lk.timer / 0.2));
        }
      }
    }
    // 広がる電磁パルス波描画（中程度の射程・外縁ガイド付き）
    for (const p of this.expandingPulses) {
      const maxR = p.maxRadius || 270;
      const fade = clamp((maxR - p.radius) / 55, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25 * fade;
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, maxR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.globalAlpha = 0.9 * fade;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // パルスマインのセンサー範囲・起爆カウントダウン描画
    for (const m of this.mines) {
      if (!m.alive) continue;
      const rem = m.triggered ? m.fuse : 5.0 - m.age;
      const imminent = rem <= 0.28;
      const flash = 0.5 + 0.5 * Math.sin(performance.now() * (m.triggered ? 0.04 : 0.012));

      ctx.save();
      ctx.translate(m.x, m.y);

      // センサー範囲リング
      ctx.fillStyle = imminent
        ? 'rgba(255, 224, 102, 0.24)'
        : m.triggered
          ? `rgba(168, 85, 247, ${0.14 + 0.12 * flash})`
          : 'rgba(34, 211, 238, 0.07)';
      ctx.strokeStyle = imminent ? '#ffe066' : m.triggered ? '#c084fc' : 'rgba(34, 211, 238, 0.55)';
      ctx.lineWidth = imminent ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.triggerRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 収縮タイマーリング（起爆タイミングの視覚ガイド）
      const totalT = m.triggered ? (m.ringTotal || 1.0) : 5.0;
      const prog = clamp(1 - rem / totalT, 0, 1);
      ctx.strokeStyle = m.triggered ? '#ffe066' : '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, m.triggerRadius * (1 - prog * 0.88), 0, Math.PI * 2);
      ctx.stroke();

      // マイン本体（メカニカルクランプ付き）
      if (NS.mechaDraw && NS.mechaDraw.drawCompressorMine) {
        NS.mechaDraw.drawCompressorMine(ctx, m.triggered, imminent, rem, this.animTime);
      } else {
        ctx.fillStyle = '#131d33';
        ctx.strokeStyle = m.triggered ? '#ffe066' : '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    this.drawArcVisuals(ctx);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    this.drawBreakAura(ctx);
    ctx.rotate(this.angle);

    if (NS.mechaDraw && NS.mechaDraw.drawCompressorChassis) {
      NS.mechaDraw.drawCompressorChassis(ctx, {
        r: this.radius,
        isHit: this.hitFlashTimer > 0,
        isBroken: this.isBroken,
        time: this.animTime,
        hpRatio: this.hp / Math.max(1, this.maxHp),
      });
    }
    ctx.restore();
  }
}

// ============================================================
// BOSS 9: SHOOTING STAR（シューティングスター）
// ・非常に大きな機体・大量の火器・ゆっくり移動＋ときおりワープ
// ・メイン1：以下4パターンからランダム3パターン連続 → 数秒待機して隙を作る
//   (1) 全身から弾丸乱射
//   (2) 大量ミサイル連続発射
//   (3) 4本放射状の熱ビーム＆ゆっくり旋回
//   (4) 中心から画面外まで円形に広がるパルス3連続（パリィでアーク反撃）
// ・メイン2：左右ブーストしながら近接4〜6連撃、最後は派手な360°回転斬り
// ============================================================
const SHOOTING_STAR_CONFIG = {
  bossName: 'FINAL BOSS // SHOOTING STAR',
  radius: 108,
  maxHp: 1440, // ボス基礎ダメージ軽減40%導入に併せて調整（旧2400 × 0.6）
  maxPosture: 165,
  breakDuration: 3.5,
  breakDamageMultiplier: 2.75,
  parryPostureDamage: 34,
};

class ShootingStarBoss extends BaseBoss {
  constructor(x, y) {
    super(SHOOTING_STAR_CONFIG);
    this.reset(x, y);
  }

  reset(x, y) {
    super.reset(x, y);
    this.warpCooldown = 5.5;
    this.warpState = 'none'; // 'none' | 'out' | 'in'
    this.warpTimer = 0;
    this.warpTargetX = x;
    this.warpTargetY = y;

    // メイン1（3連パターン）
    this.patternQueue = [];
    this.currentPattern = -1;
    this.subTimer = 0;
    this.beamRot = 0;
    this.beamTickTimer = 0;
    this.missilesLeft = 0;
    this.pulsesLeft = 0;
    this.expandingPulses = []; // [{ x, y, radius, speed, damage, hitPlayer, alive }]

    // メイン2（4〜6連ブースト近接＋最終回転斬り）
    this.meleeHitsLeft = 0;
    this.isFinisherSlash = false;
    this.boostSide = 1;
    this.spinSlashFxTimer = 0;

    // UBER: メテオ・アポカリプス ＆ オーバーリミット・プリズム
    this.uberMeteor60Done = false;
    this.uberMeteor25Done = false;
    this.uberMeteorPoints = [];
    this.uberMeteorStep = 0;
    this.uberMeteorLasers = [];
    this.uberPrismLeft = 0;
    this.uberPrismTimer = 0;
  }

  getActiveMeleeAttack() {
    if (this.isBroken || this.phase !== 'active' || this.attackHitResolved) {
      return null;
    }
    if (this.state === 'uber_meteor' && this.phase === 'active') {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: 280,
        arcAngle: Math.PI * 2,
        damage: Math.round(32 * this.damageMult),
        onHitDebuff: { kind: 'corrosion', duration: 8.0, drSubPct: 45, guardSubPct: 30 },
        onHitAilment: { kind: 'trauma', amount: 90 },
      };
    }
    if (this.state !== 'main2_combo') return null;
    if (this.isFinisherSlash) {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: 285,
        arcAngle: Math.PI * 2,
        damage: Math.round(32 * this.damageMult),
      };
    }
    return {
      id: this.activeAttackId,
      x: this.x,
      y: this.y,
      angle: this.attackAngle,
      range: 248,
      arcAngle: (145 * Math.PI) / 180,
      damage: Math.round(22 * this.damageMult),
    };
  }

  onMeleeParried(playerX, playerY, effects) {
    const isMeteorFinisher = this.isUber && this.state === 'uber_meteor';
    const res = super.onMeleeParried(playerX, playerY, effects);
    if (isMeteorFinisher && !this.isBroken) {
      this.applyPostureDamage(this.maxPosture * 0.14, effects);
      this.state = 'cooldown_window';
      this.phase = 'wait';
      this.phaseTimer = 4.2;
      if (effects) {
        effects.spawnRing(this.x, this.y, 18, 160, '#ffe066', 6, 0.35);
        effects.spawnFloatingText(this.x, this.y - this.radius - 42, 'OVERHEAT!! (4.2s)', '#ffe066', 1.35, 0.9);
      }
    }
    return res;
  }

  _startUberMeteor(arenaW, arenaH, effects) {
    this.state = 'uber_meteor';
    this.phase = 'warp_seq';
    this.phaseTimer = 0.2;
    this.uberMeteorStep = 0;
    this.uberMeteorPoints = [];
    const padX = 150;
    const padY = 120;
    const corners = [
      { x: padX, y: padY },
      { x: arenaW - padX, y: padY },
      { x: arenaW - padX, y: arenaH - padY },
      { x: padX, y: arenaH - padY },
    ];
    for (let i = corners.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [corners[i], corners[j]] = [corners[j], corners[i]];
    }
    this._uberMeteorTargets = corners;
    effects.spawnFloatingText(this.x, this.y - this.radius - 36, 'METEOR APOCALYPSE!!', '#fef08a', 1.35, 0.9);
  }

  _startNextMain1Pattern(player) {
    if (this.patternQueue.length === 0) {
      if (this.isUber && this.phase !== 'uber_prism') {
        this.phase = 'uber_prism';
        this.uberPrismLeft = 5;
        this.uberPrismTimer = 0.2;
        return;
      }
      this.state = 'cooldown_window';
      this.phase = 'wait';
      this.phaseTimer = this.isUber ? 1.05 : 3.2;
      return;
    }
    this.currentPattern = this.patternQueue.shift();
    if (this.currentPattern === 0) {
      // (1) 全身弾丸乱射
      this.phase = 'barrage';
      this.phaseTimer = 2.1;
      this.subTimer = 0.05;
    } else if (this.currentPattern === 1) {
      // (2) 大量ミサイル連続発射
      this.phase = 'missiles';
      this.missilesLeft = 16;
      this.subTimer = 0.08;
    } else if (this.currentPattern === 2) {
      // (3) 4本放射状旋回熱ビーム
      this.phase = 'beam_charge';
      this.phaseDuration = 0.85;
      this.phaseTimer = 0.85;
      this.beamRot = Math.atan2(player.y - this.y, player.x - this.x) + Math.PI / 4;
      this.beamTickTimer = 0;
    } else {
      // (4) 3連続拡大パルス波（UBER時は5連続）
      this.phase = 'pulses';
      this.pulsesLeft = this.isUber ? 5 : 3;
      this.subTimer = 0.2;
    }
  }

  _updateExpandingPulses(dt, player, effects) {
    for (let i = this.expandingPulses.length - 1; i >= 0; i--) {
      const p = this.expandingPulses[i];
      p.radius += p.speed * dt;
      if (!p.hitPlayer) {
        const dist = Math.hypot(player.x - p.x, player.y - p.y);
        if (Math.abs(dist - p.radius) <= player.radius + 16) {
          p.hitPlayer = true;
          const res = player.resolveIncomingAttack(p.x, p.y, p.damage, 'bullet', effects, null, true);
          if (res.outcome === 'parry') {
            effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
            // パルスをパリィ → 電磁アークがシューティングスターへ跳ね返る！
            this.arcVisuals.push({
              x1: player.x,
              y1: player.y,
              x2: this.x,
              y2: this.y,
              color: '#5cf2ff',
              life: 0.3,
              maxLife: 0.3,
            });
            this.takeDamage(58, 22, effects, false);
            effects.spawnFloatingText(player.x, player.y - 34, 'ARC COUNTER!', '#5cf2ff', 1.15, 0.7);
          } else if (res.outcome === 'guard') {
            effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
          } else if (res.outcome === 'hit') {
            if (p.ailmentKind && typeof player.addPlayerAilmentBuildup === 'function') {
              player.addPlayerAilmentBuildup(p.ailmentKind, 90, effects);
            }
            if (this.isUber && typeof player.applyUberDebuff === 'function') {
              player.applyUberDebuff('en_leak', { duration: 7.0 }, effects);
            }
            effects.playHitPlayer(player.x, player.y);
          }
        }
      }
      if (p.radius > 1420) {
        this.expandingPulses.splice(i, 1);
      }
    }
  }

  update(dt, player, arenaW, arenaH, bullets, effects) {
    if (this.state === 'entering') {
      this._updateEntrance(dt, effects);
      return;
    }
    if (this.spinSlashFxTimer > 0) this.spinSlashFxTimer = Math.max(0, this.spinSlashFxTimer - dt);
    this._updateExpandingPulses(dt, player, effects);
    if (this.isUber && this.uberMeteorLasers.length > 0) {
      for (let i = this.uberMeteorLasers.length - 1; i >= 0; i--) {
        const ls = this.uberMeteorLasers[i];
        ls.timer -= dt;
        if (!ls.fired && ls.timer <= 0) {
          ls.fired = true;
          ls.fade = 0.28;
          effects.audio.playBeamHum();
          const x2 = ls.x1 + Math.cos(ls.angle) * 1400;
          const y2 = ls.y1 + Math.sin(ls.angle) * 1400;
          if (!ls.hitPlayer && segmentCircleIntersects(ls.x1, ls.y1, x2, y2, player.x, player.y, player.radius + 16)) {
            ls.hitPlayer = true;
            const res = player.resolveIncomingAttack(ls.x1, ls.y1, Math.round(22 * this.damageMult), 'bullet', effects, null, true);
            if (res.outcome === 'parry') {
              effects.playParryBullet(res.contactX, res.contactY, ls.angle + Math.PI);
              this.applyPostureDamage(14, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
            } else if (res.outcome === 'hit') {
              if (typeof player.applyUberDebuff === 'function') {
                player.applyUberDebuff('corrosion', { duration: 8.0, drSubPct: 45, guardSubPct: 30 }, effects);
              }
              effects.playHitPlayer(player.x, player.y);
            }
          }
        } else if (ls.fired) {
          ls.fade -= dt;
          if (ls.fade <= 0) this.uberMeteorLasers.splice(i, 1);
        }
      }
    }
    if (this._updateCommonTimers(dt)) return;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const angleToPlayer = Math.atan2(dy, dx);

    // 空間ワープ中
    if (this.warpState !== 'none') {
      this.warpTimer -= dt;
      if (this.warpState === 'out' && this.warpTimer <= 0) {
        this.x = this.warpTargetX;
        this.y = this.warpTargetY;
        this.warpState = 'in';
        this.warpTimer = 0.24;
        effects.spawnRing(this.x, this.y, 14, this.radius * 1.9, '#c084fc', 5, 0.3);
        effects.audio.playEnemyWarp();
      } else if (this.warpState === 'in' && this.warpTimer <= 0) {
        this.warpState = 'none';
      }
      return;
    }

    if (this.state === 'neutral') {
      this.angle = angleToPlayer;
      // ゆっくり移動＋壁反発で画面端張り付き防止
      const slowSpd = 75;
      const dir = dist > 260 ? 1 : -0.4;
      const wall = this._getWallRepulsion(arenaW, arenaH, 160, 180);
      this.x += ((dx / dist) * slowSpd * dir + wall.rx) * dt;
      this.y += ((dy / dist) * slowSpd * dir + wall.ry) * dt;
      this._clampArena(arenaW, arenaH, 24);

      // ときおりワープ
      this.warpCooldown -= dt;
      if (this.warpCooldown <= 0) {
        this.warpCooldown = this.isUber ? 3.2 + Math.random() * 1.6 : 6.5 + Math.random() * 3.5;
        this.warpState = 'out';
        this.warpTimer = 0.22;
        this.warpTargetX = 185 + Math.random() * Math.max(80, arenaW - 370);
        this.warpTargetY = 160 + Math.random() * Math.max(80, arenaH - 320);
        effects.spawnRing(this.x, this.y, this.radius * 1.5, 10, '#c084fc', 4, 0.24);
        return;
      }

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (this.isUber && !this.uberMeteor60Done && this.hp <= this.maxHp * 0.6) {
          this.uberMeteor60Done = true;
          this._startUberMeteor(arenaW, arenaH, effects);
        } else if (this.isUber && !this.uberMeteor25Done && this.hp <= this.maxHp * 0.25) {
          this.uberMeteor25Done = true;
          this._startUberMeteor(arenaW, arenaH, effects);
        } else if (this.isUber && Math.random() < 0.3) {
          this._startUberMeteor(arenaW, arenaH, effects);
        } else if (Math.random() < 0.58) {
          // メイン行動1：4パターンのうちランダムな3パターンを連続実行
          const pool = [0, 1, 2, 3];
          for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          this.patternQueue = pool.slice(0, 3);
          this.state = 'main1_seq';
          this._startNextMain1Pattern(player);
        } else {
          // メイン行動2：左右ブースト近接4〜6連撃（最後は派手な回転斬り）
          this.state = 'main2_combo';
          this.meleeHitsLeft = 4 + Math.floor(Math.random() * 3); // 4〜6回
          this.isFinisherSlash = false;
          this.phase = 'boost';
          this.phaseTimer = 0.28;
          this.boostSide = Math.random() < 0.5 ? 1 : -1;
        }
      }
    } else if (this.state === 'main1_seq') {
      this.angle = angleToPlayer;
      if (this.phase === 'barrage') {
        // (1) 全身弾幕乱射（UBER時は20方向＆高連射）
        this.phaseTimer -= dt;
        this.subTimer -= dt;
        if (this.subTimer <= 0) {
          this.subTimer = this.isUber ? 0.12 : 0.16;
          const baseA = this.animTime * 2.1;
          const spokes = this.isUber ? 20 : 12;
          for (let k = 0; k < spokes; k++) {
            const a = baseA + (k / spokes) * Math.PI * 2;
            const bx = this.x + Math.cos(a) * (this.radius + 4);
            const by = this.y + Math.sin(a) * (this.radius + 4);
            bullets.push(new Bullet(bx, by, a, 355, Math.round(11 * this.damageMult), 'enemy', this));
          }
          effects.audio.playEnemyFire();
        }
        if (this.phaseTimer <= 0) this._startNextMain1Pattern(player);
      } else if (this.phase === 'missiles') {
        // (2) 大量ミサイル連続発射
        this.subTimer -= dt;
        if (this.subTimer <= 0) {
          this.subTimer = 0.095;
          const side = this.missilesLeft % 2 === 0 ? 1 : -1;
          const a = this.angle + side * (Math.PI * 0.48 + (Math.random() - 0.5) * 0.35);
          const mx = this.x + Math.cos(a) * (this.radius + 6);
          const my = this.y + Math.sin(a) * (this.radius + 6);
          bullets.push(new Missile(mx, my, a, { sourceEnemy: this, damage: Math.round(13 * this.damageMult), radius: NS.MISSILE_CONFIG.bossRadius }));
          effects.playMissileLaunch(mx, my, a);
          this.missilesLeft -= 1;
          if (this.missilesLeft <= 0) {
            this.phase = 'pattern_pause';
            this.phaseTimer = 0.45;
          }
        }
      } else if (this.phase === 'beam_charge') {
        // (3) 4本放射状熱ビームチャージ
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'beam_fire';
          this.phaseDuration = 2.6;
          this.phaseTimer = 2.6;
          this.beamTickTimer = 0;
        }
      } else if (this.phase === 'beam_fire') {
        this.beamRot += 0.62 * dt;
        effects.audio.playBeamHum();
        this.beamTickTimer -= dt;
        if (this.beamTickTimer <= 0) {
          this.beamTickTimer = 0.15;
          const beamCount = this.isUber ? 6 : 4;
          for (let b = 0; b < beamCount; b++) {
            const ba = this.beamRot + (b * Math.PI * 2) / beamCount;
            const x1 = this.x + Math.cos(ba) * this.radius;
            const y1 = this.y + Math.sin(ba) * this.radius;
            const x2 = x1 + Math.cos(ba) * 1250;
            const y2 = y1 + Math.sin(ba) * 1250;
            if (segmentCircleIntersects(x1, y1, x2, y2, player.x, player.y, player.radius + 21)) {
              const res = player.resolveIncomingAttack(this.x, this.y, Math.round(13 * this.damageMult), 'bullet', effects, 'thermal', true);
              if (res.outcome === 'parry') {
                effects.playParryBullet(res.contactX, res.contactY, ba + Math.PI);
                this.applyPostureDamage(7, effects);
              } else if (res.outcome === 'guard') {
                effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
              } else if (res.outcome === 'hit') {
                if (this.isUber && typeof player.applyUberDebuff === 'function') {
                  player.applyUberDebuff('scorch', { duration: 7.5 }, effects);
                }
                effects.playHitPlayer(player.x, player.y);
              }
              break;
            }
          }
        }
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) this._startNextMain1Pattern(player);
      } else if (this.phase === 'pulses') {
        // (4) 中心から画面外まで円形に広がる連続パルス
        this.subTimer -= dt;
        if (this.subTimer <= 0) {
          this.subTimer = this.isUber ? 0.52 : 0.68;
          this.expandingPulses.push({
            x: this.x,
            y: this.y,
            radius: this.radius,
            speed: 470,
            damage: Math.round(17 * this.damageMult),
            hitPlayer: false,
          });
          effects.audio.playPulse(false);
          this.pulsesLeft -= 1;
          if (this.pulsesLeft <= 0) {
            this.phase = 'pattern_pause';
            this.phaseTimer = this.isUber ? 0.25 : 0.55;
          }
        }
      } else if (this.phase === 'pattern_pause') {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) this._startNextMain1Pattern(player);
      } else if (this.phase === 'uber_prism') {
        this.uberPrismTimer -= dt;
        if (this.uberPrismTimer <= 0) {
          const idx = (5 - this.uberPrismLeft) % 3;
          const colors = ['#ff4d5a', '#38d9ff', '#ff9f43'];
          const ailments = ['trauma', 'magnet', 'aftershock'];
          this.expandingPulses.push({
            x: this.x,
            y: this.y,
            radius: this.radius,
            speed: 500,
            damage: Math.round(18 * this.damageMult),
            hitPlayer: false,
            color: colors[idx] || '#ffe066',
            ailmentKind: ailments[idx] || 'trauma',
          });
          effects.audio.playPulse(true);
          this.uberPrismLeft -= 1;
          this.uberPrismTimer = 0.42;
          if (this.uberPrismLeft <= 0) {
            this.state = 'cooldown_window';
            this.phase = 'wait';
            this.phaseTimer = 1.05;
          }
        }
      }
    } else if (this.state === 'uber_meteor') {
      this.phaseTimer -= dt;
      if (this.phase === 'warp_seq') {
        if (this.phaseTimer <= 0) {
          if (this.uberMeteorStep < 4) {
            const pt = this._uberMeteorTargets[this.uberMeteorStep];
            effects.spawnRing(this.x, this.y, this.radius * 1.4, 8, '#fde047', 4, 0.24);
            this.x = pt.x;
            this.y = pt.y;
            this.uberMeteorPoints.push({ x: pt.x, y: pt.y });
            const aimA = Math.atan2(player.y - this.y, player.x - this.x);
            this.angle = aimA;
            effects.spawnRing(this.x, this.y, 12, this.radius * 1.9, '#fef08a', 5, 0.28);
            effects.audio.playEnemyWarp();
            for (const lOff of [-0.22, 0, 0.22]) {
              this.uberMeteorLasers.push({
                x1: this.x,
                y1: this.y,
                angle: aimA + lOff,
                timer: 0.68,
                maxTimer: 0.68,
                fired: false,
                fade: 0.28,
                hitPlayer: false,
              });
            }
            const ailPool = ['trauma', 'magnet', 'aftershock'];
            const colPool = ['#ff4d5a', '#38d9ff', '#ff9f43'];
            for (let k = -4; k <= 4; k++) {
              const sa = aimA + k * 0.2;
              const ci = (this.uberMeteorStep + Math.abs(k)) % 3;
              bullets.push(
                new Bullet(this.x + Math.cos(sa) * 32, this.y + Math.sin(sa) * 32, sa, {
                  owner: 'enemy',
                  sourceEnemy: this,
                  speed: 350,
                  radius: 8,
                  damage: Math.round(14 * this.damageMult),
                  style: 'star_shard',
                  color: colPool[ci],
                  onHitAilment: { kind: ailPool[ci], amount: 70 },
                })
              );
            }
            this.uberMeteorStep += 1;
            this.phaseTimer = 0.56;
          } else {
            const fx = clamp(player.x + (Math.random() < 0.5 ? 110 : -110), 140, arenaW - 140);
            const fy = clamp(player.y, 120, arenaH - 120);
            effects.spawnRing(this.x, this.y, this.radius * 1.4, 8, '#fde047', 4, 0.24);
            this.x = fx;
            this.y = fy;
            this.uberMeteorPoints.push({ x: fx, y: fy });
            this.attackAngle = Math.atan2(player.y - this.y, player.x - this.x);
            this.angle = this.attackAngle;
            this.phase = 'telegraph';
            this.phaseTimer = 0.62;
            this.activeAttackId += 1;
            this.attackHitResolved = false;
            effects.spawnRing(this.x, this.y, 16, this.radius * 2.2, '#ffe066', 6, 0.34);
          }
        }
      } else if (this.phase === 'telegraph') {
        if (this.phaseTimer > 0.16) this.attackAngle = Math.atan2(player.y - this.y, player.x - this.x);
        this.angle = this.attackAngle;
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = 0.18;
          this.spinSlashFxTimer = 0.38;
          effects.playEnemySwing(this.x, this.y, this.attackAngle, Math.PI * 1.95, 280, 1, true);
          effects.spawnRing(this.x, this.y, 50, 290, '#ffe066', 10, 0.34);
        }
      } else if (this.phase === 'active') {
        this.angle += 24 * dt;
        if (this.phaseTimer <= 0) {
          this.uberMeteorPoints = [];
          this.state = 'neutral';
          this.stateTimer = this._uberNeutralDelay(1.1, 3, 1.0);
        }
      }
    } else if (this.state === 'cooldown_window') {
      // 3パターン完了後の数秒待機（隙！）
      this.angle = angleToPlayer;
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.state = 'neutral';
        this.stateTimer = this.isUber ? 0.12 : 0.65;
      }
    } else if (this.state === 'main2_combo') {
      // 左右にブーストを繰り返しながら近接4〜6連撃 → 最後は派手な回転斬り
      if (this.phase === 'boost') {
        this.angle = angleToPlayer;
        const desiredAngle = angleToPlayer + this.boostSide * 0.68;
        const approachFactor = dist > 160 ? 1 : 0.35;
        const bx = (dx / dist) * 520 * approachFactor + Math.cos(desiredAngle) * 380;
        const by = (dy / dist) * 520 * approachFactor + Math.sin(desiredAngle) * 380;
        this.x += bx * dt;
        this.y += by * dt;
        this._clampArena(arenaW, arenaH, 20);
        if (Math.random() < 0.45) {
          effects.spawnAfterimage(this.x, this.y, this.radius * 0.85, this.angle, '#ffe066', 0.18);
        }
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.isFinisherSlash = this.meleeHitsLeft === 1;
          this.phase = 'telegraph';
          this.phaseTimer = this.isFinisherSlash ? 0.55 : 0.3;
          this.attackAngle = angleToPlayer;
          this.swingDir *= -1;
          this.activeAttackId += 1;
          this.attackHitResolved = false;
        }
      } else if (this.phase === 'telegraph') {
        if (this.phaseTimer > 0.14) this.attackAngle = angleToPlayer;
        this.angle = this.attackAngle;
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'active';
          this.phaseTimer = this.isFinisherSlash ? 0.18 : 0.11;
          if (this.isFinisherSlash) {
            // 連撃フィニッシュ：超派手な360°回転斬り！
            this.spinSlashFxTimer = 0.38;
            effects.playEnemySwing(this.x, this.y, this.attackAngle, Math.PI * 1.95, 285, 1, true);
            effects.spawnRing(this.x, this.y, 60, 295, '#ffe066', 10, 0.34);
            effects.spawnRing(this.x, this.y, 35, 250, '#ff3b6b', 6, 0.3);
            effects.spawnSparks(this.x, this.y, 38, {
              color: '#ffe066',
              secondaryColor: '#ff3b6b',
              speedMin: 240,
              speedMax: 620,
              spread: Math.PI * 2,
              lifeMin: 0.2,
              lifeMax: 0.4,
              length: 20,
              width: 3.5,
            });
            effects.spawnFloatingText(this.x, this.y - this.radius - 32, 'SPIN FINISHER!!', '#ffe066', 1.4, 0.85);
          } else {
            effects.playEnemySwing(this.x, this.y, this.attackAngle, (145 * Math.PI) / 180, 248, this.swingDir, false);
          }
        }
      } else if (this.phase === 'active') {
        if (this.isFinisherSlash) this.angle += 24 * dt;
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.meleeHitsLeft -= 1;
          if (this.meleeHitsLeft > 0) {
            this.boostSide *= -1; // 左右交互にブースト
            this.phase = 'boost';
            this.phaseTimer = 0.22;
          } else {
            this.state = 'neutral';
            this.isFinisherSlash = false;
            this.stateTimer = this._uberNeutralDelay(1.25, 3, 1.0);
          }
        }
      }
    }
  }

  drawTelegraph(ctx) {
    if (this.isUber) {
      if (this.uberMeteorPoints.length > 1) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.42)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(this.uberMeteorPoints[0].x, this.uberMeteorPoints[0].y);
        for (let i = 1; i < this.uberMeteorPoints.length; i++) {
          ctx.lineTo(this.uberMeteorPoints[i].x, this.uberMeteorPoints[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }
      for (const ls of this.uberMeteorLasers) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const x2 = ls.x1 + Math.cos(ls.angle) * 1400;
        const y2 = ls.y1 + Math.sin(ls.angle) * 1400;
        if (!ls.fired) {
          ctx.strokeStyle = ls.timer < 0.2 ? '#ffe066' : 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = ls.timer < 0.2 ? 4 : 2;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.moveTo(ls.x1, ls.y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const a = Math.max(0, ls.fade / 0.28);
          ctx.globalAlpha = a;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 26 * a;
          ctx.beginPath();
          ctx.moveTo(ls.x1, ls.y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 8 * a;
          ctx.stroke();
        }
        ctx.restore();
      }
      if (!this.isBroken && this.state === 'uber_meteor' && this.phase === 'telegraph') {
        const glint = this.phaseTimer <= 0.18;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.fillStyle = glint ? 'rgba(255, 224, 102, 0.36)' : 'rgba(255, 77, 90, 0.2)';
        ctx.strokeStyle = glint ? '#ffe066' : '#fef08a';
        ctx.lineWidth = glint ? 6 : 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 280, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 拡大パルス波描画（UBERプリズム時は紅・蒼・琥珀の3色対応）
    for (const p of this.expandingPulses) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = p.color || 'rgba(56, 217, 255, 0.8)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 放射状熱ビーム描画（通常4本 / UBER6本）
    if (!this.isBroken && this.state === 'main1_seq' && (this.phase === 'beam_charge' || this.phase === 'beam_fire')) {
      const ratio = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      const beamCount = this.isUber ? 6 : 4;
      for (let b = 0; b < beamCount; b++) {
        const ba = this.beamRot + (b * Math.PI * 2) / beamCount;
        const sx = this.x + Math.cos(ba) * this.radius;
        const sy = this.y + Math.sin(ba) * this.radius;
        drawBossBeam(ctx, sx, sy, ba, 1250, 40, this.phase === 'beam_charge', ratio);
      }
    }

    // 近接連撃＆最終回転斬り予告
    if (!this.isBroken && this.state === 'main2_combo' && this.phase === 'telegraph') {
      const glint = this.phaseTimer <= 0.15;
      ctx.save();
      ctx.translate(this.x, this.y);
      if (this.isFinisherSlash) {
        ctx.fillStyle = glint ? 'rgba(255, 224, 102, 0.34)' : 'rgba(255, 59, 107, 0.2)';
        ctx.strokeStyle = glint ? '#ffe066' : '#ff3b6b';
        ctx.lineWidth = glint ? 6 : 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 285, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const half = ((145 * Math.PI) / 180) * 0.5;
        ctx.fillStyle = glint ? 'rgba(255, 224, 102, 0.28)' : 'rgba(255, 138, 61, 0.18)';
        ctx.strokeStyle = glint ? '#ffe066' : '#ff8a3d';
        ctx.lineWidth = glint ? 4 : 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 248, this.attackAngle - half, this.attackAngle + half);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 回転斬りフィニッシュの派手な残光リング
    if (this.spinSlashFxTimer > 0) {
      const t = this.spinSlashFxTimer / 0.38;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = t;
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 18 * t;
      ctx.beginPath();
      ctx.arc(0, 0, 278, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this.drawArcVisuals(ctx);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.warpState === 'out') {
      const s = Math.max(0.08, this.warpTimer / 0.22);
      ctx.scale(s, s);
      ctx.globalAlpha = s;
    } else if (this.warpState === 'in') {
      const s = 1 - Math.max(0, this.warpTimer / 0.24) * 0.85;
      ctx.scale(s, s);
      ctx.globalAlpha = s;
    }

    this.drawBreakAura(ctx);

    // ラスボス専用：巨大な黄金×真紅の威圧オーラ＆外周リング
    const pulse = 0.72 + 0.28 * Math.sin(this.animTime * 4.2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraGrad = ctx.createRadialGradient(0, 0, this.radius * 0.45, 0, 0, this.radius + 42);
    auraGrad.addColorStop(0, `rgba(255, 224, 102, ${0.14 * pulse})`);
    auraGrad.addColorStop(0.65, `rgba(255, 59, 107, ${0.18 * pulse})`);
    auraGrad.addColorStop(1, 'rgba(255, 59, 107, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 42, 0, Math.PI * 2);
    ctx.fill();

    // 回転する外周コマンドハロー
    ctx.rotate(-this.animTime * 0.75);
    ctx.strokeStyle = `rgba(255, 224, 102, ${0.55 * pulse})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4方向の星芒スパイク
    ctx.strokeStyle = `rgba(255, 110, 140, ${0.75 * pulse})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const sa = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * (this.radius + 10), Math.sin(sa) * (this.radius + 10));
      ctx.lineTo(Math.cos(sa) * (this.radius + 34), Math.sin(sa) * (this.radius + 34));
      ctx.stroke();
    }
    ctx.restore();

    // 待機中の隙表示
    if (this.state === 'cooldown_window') {
      ctx.save();
      ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5cf2ff';
      ctx.fillText(`COOLING... ${this.phaseTimer.toFixed(1)}s`, 0, -this.radius - 26);
      ctx.restore();
    }

    const isMeleeGlint =
      !this.isBroken &&
      this.state === 'main2_combo' &&
      this.phase === 'telegraph' &&
      this.phaseTimer <= 0.16;

    ctx.save();
    ctx.rotate(this.angle);
    if (NS.mechaDraw && NS.mechaDraw.drawShootingStarChassis) {
      NS.mechaDraw.drawShootingStarChassis(ctx, {
        r: this.radius,
        isHit: this.hitFlashTimer > 0,
        isBroken: this.isBroken,
        state: this.state,
        phase: this.phase,
        time: this.animTime,
        hpRatio: this.hp / Math.max(1, this.maxHp),
      });
    }
    ctx.restore();

    if (isMeleeGlint && NS.mechaDraw) {
      NS.mechaDraw.drawParryGlint(ctx, 1 - Math.max(0, this.phaseTimer) / 0.16, 1.45);
    }

    ctx.restore();
  }
}

NS.HEATER_CONFIG = HEATER_CONFIG;
NS.STEEL_CONFIG = STEEL_CONFIG;
NS.TWIN_CONFIG = TWIN_CONFIG;
NS.COMPRESSOR_CONFIG = COMPRESSOR_CONFIG;
NS.SHOOTING_STAR_CONFIG = SHOOTING_STAR_CONFIG;
NS.HeaterBoss = HeaterBoss;
NS.SteelBoss = SteelBoss;
NS.TwinBossController = TwinBossController;
NS.CompressorBoss = CompressorBoss;
NS.ShootingStarBoss = ShootingStarBoss;
})(window.DanmakuProto = window.DanmakuProto || {});
