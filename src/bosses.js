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
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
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
    ctx.lineCap = 'round';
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
    this.maxHp = Math.round(this.cfg.maxHp * diff.hpMult);
    this.hp = this.maxHp;
    this.maxPosture = Math.round(this.cfg.maxPosture * diff.postureMult);
    this.posture = this.maxPosture;
    this.postureRegenDelayTimer = 0;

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
    if (s && s.parryPostureRatioDmgPct > 0 && this.posture > 0) {
      const ratioDmg = this.posture * (s.parryPostureRatioDmgPct / 100);
      this.hp = Math.max(0, this.hp - ratioDmg);
      effects.spawnFloatingText(this.x, this.y - this.radius - 26, `${Math.round(ratioDmg)}`, '#ffe066', 1.1, 0.6);
    }
    const postureMult = H.getPostureDamageMultiplier(true, this);
    const baseParryPosture = this.cfg.parryPostureDamage || 32;
    this.posture = Math.max(0, this.posture - baseParryPosture * postureMult);
    this.postureRegenDelayTimer = 3.5;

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

    effects.playHitEnemy(this.x, this.y, finalDamage, isBreakCrit);
    const executed = this.isBroken ? H.tryBreakExecute(this, effects) : false;
    return { finalDamage, isBreakCrit, broke, executed };
  }

  takeSpecialDamage(rawDamage, effects) {
    const finalDamage = Math.max(0, rawDamage);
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
    effects.playEnemyBreak(this.x, this.y);
    H.notifyEnemyBroken(this);
    H.tryBreakExecute(this, effects);
  }

  drawBreakAura(ctx) {
    if (!this.isBroken) return;
    const effDur = this.currentBreakDuration || 3.0;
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
  maxHp: 1550,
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
        if (dist < 175 && r < 0.28) {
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

        // ビームヒット判定（熱ダメージ・0.15s間隔）
        this.beamTickTimer -= dt;
        if (this.beamTickTimer <= 0) {
          this.beamTickTimer = 0.15;
          const x1 = this.x + Math.cos(this.beamAngle) * this.radius;
          const y1 = this.y + Math.sin(this.beamAngle) * this.radius;
          const x2 = x1 + Math.cos(this.beamAngle) * 1200;
          const y2 = y1 + Math.sin(this.beamAngle) * 1200;
          if (segmentCircleIntersects(x1, y1, x2, y2, player.x, player.y, player.radius + 22)) {
            const dmg = Math.round(13 * this.damageMult);
            const res = player.resolveIncomingAttack(this.x, this.y, dmg, 'bullet', effects);
            if (res.outcome === 'parry') {
              effects.playParryBullet(res.contactX, res.contactY, this.beamAngle + Math.PI);
              this.applyPostureDamage(8, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
            } else if (res.outcome === 'hit') {
              effects.playHitPlayer(player.x, player.y);
            }
          }
        }

        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.phase = 'recover';
          this.phaseTimer = 0.55;
        }
      } else {
        orbitMove(0.5);
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.stateTimer = 0.8;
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
        bullets.push(new Missile(mx, my, launchA, this, Math.round(14 * this.damageMult)));
        effects.playMissileLaunch(mx, my, launchA);
        this.missileShotsLeft -= 1;
        this.phaseTimer = 0.14;
        if (this.missileShotsLeft <= 0) {
          this.state = 'neutral';
          this.stateTimer = 0.95;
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
          this.phaseTimer = 0.4;
        }
      } else if (this.phaseTimer <= 0) {
        this.state = 'neutral';
        this.stateTimer = 0.7;
      }
    }
  }

  drawTelegraph(ctx) {
    if (this.isBroken) return;
    if (this.state === 'heat_beam' && (this.phase === 'charge' || this.phase === 'fire')) {
      const startX = this.x + Math.cos(this.beamAngle) * this.radius;
      const startY = this.y + Math.sin(this.beamAngle) * this.radius;
      const ratio = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      drawBossBeam(ctx, startX, startY, this.beamAngle, 1200, 44, this.phase === 'charge', ratio);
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

    ctx.rotate(this.angle);
    // 外殻リング（熱放熱フィン）
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#2a1210';
    ctx.strokeStyle = this.isBroken ? '#ffe066' : '#ff5a1f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 放熱フィン×6
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + this.animTime * 0.8;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = '#ff8a3d';
      ctx.fillRect(this.radius - 10, -5, 16, 10);
      ctx.restore();
    }

    // 前方大型熱ビーム砲口
    ctx.fillStyle = '#4a1d14';
    ctx.strokeStyle = '#ffe066';
    ctx.lineWidth = 2.5;
    ctx.fillRect(10, -18, this.radius + 6, 36);
    ctx.strokeRect(10, -18, this.radius + 6, 36);

    // 炉心コア
    const glow = 0.7 + 0.3 * Math.sin(this.animTime * 10);
    ctx.fillStyle = `rgba(255, 180, 50, ${glow})`;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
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
  maxHp: 1500,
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
      };
    }
    return null;
  }

  _spawnBehindSword(player, effects) {
    // 自機の背後（左右に少し開いた2箇所）に剣を同時に2本召喚、1.0秒後に自機へ向けて同時発射
    const behindAngle = player.angle + Math.PI;
    const offsets = [-0.52, 0.52];
    for (const off of offsets) {
      const a = behindAngle + off;
      const sx = clamp(player.x + Math.cos(a) * 145, 45, 1055);
      const sy = clamp(player.y + Math.sin(a) * 145, 45, 635);
      this.summonedSwords.push({
        x: sx,
        y: sy,
        prevX: sx,
        prevY: sy,
        angle: Math.atan2(player.y - sy, player.x - sx),
        timer: 1.0,
        state: 'aim',
        vx: 0,
        vy: 0,
        damage: Math.round(22 * this.damageMult),
        alive: true,
      });
      effects.spawnRing(sx, sy, 6, 46, '#93c5fd', 3, 0.3);
    }
    effects.spawnFloatingText(player.x, player.y - 46, 'TWIN SWORDS SUMMON!', '#cbd5e1', 0.95, 0.65);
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
          const res = player.resolveIncomingAttack(sw.x, sw.y, sw.damage, 'melee', effects);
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

  update(dt, player, arenaW, arenaH, _bullets, effects) {
    if (this.state === 'entering') {
      this._updateEntrance(dt, effects);
      return;
    }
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
        if (Math.random() < 0.72) {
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
          this.stateTimer = 0.85;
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
          this.phaseTimer = 0.36;
        }
      } else {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.stateTimer = 0.55;
        }
      }
    }
  }

  drawTelegraph(ctx) {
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
    ctx.rotate(this.angle);

    // 鋭利な白銀ブレード装甲（菱形シルエット）
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#1e293b';
    ctx.strokeStyle = this.isBroken ? '#ffe066' : '#e2e8f0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(this.radius + 8, 0);
    ctx.lineTo(0, -this.radius * 0.88);
    ctx.lineTo(-this.radius * 0.9, 0);
    ctx.lineTo(0, this.radius * 0.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 鋼ブレード（右腕）
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, 22);
    ctx.lineTo(this.radius + 38, 12);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(12, 22);
    ctx.lineTo(this.radius + 36, 12);
    ctx.stroke();

    // コア
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.arc(4, 0, 11, 0, Math.PI * 2);
    ctx.fill();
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
  unitHp: 800, // 2体合計 1600（各50%）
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
      effects.playEnemyBreak(this.x, this.y);
      effects.spawnFloatingText(this.x, this.y - 40, `${this.bossName} DOWN!`, this.unitColor, 1.3, 0.9);
    }
    return res;
  }

  takeSpecialDamage(rawDamage, effects) {
    if (!this.alive) return { finalDamage: 0, isBreakCrit: false, broke: false, executed: false };
    const res = super.takeSpecialDamage(rawDamage, effects);
    if (this.hp <= 0) {
      this.alive = false;
      effects.playEnemyBreak(this.x, this.y);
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

  updateUnit(dt, player, arenaW, arenaH, effects, isActiveTurn, orbitSign) {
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
          const x1 = this.x + Math.cos(this.beamAngle) * this.radius;
          const y1 = this.y + Math.sin(this.beamAngle) * this.radius;
          const x2 = x1 + Math.cos(this.beamAngle) * 1150;
          const y2 = y1 + Math.sin(this.beamAngle) * 1150;
          if (segmentCircleIntersects(x1, y1, x2, y2, player.x, player.y, player.radius + 14)) {
            const res = player.resolveIncomingAttack(this.x, this.y, Math.round(12 * this.damageMult), 'bullet', effects);
            if (res.outcome === 'parry') {
              effects.playParryBullet(res.contactX, res.contactY, this.beamAngle + Math.PI);
              this.applyPostureDamage(7, effects);
            } else if (res.outcome === 'guard') {
              effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
            } else if (res.outcome === 'hit') {
              effects.playHitPlayer(player.x, player.y);
            }
          }
        }
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.state = 'neutral';
          this.actionDone = true;
        }
      }
    }
  }

  drawTelegraph(ctx) {
    if (!this.alive || this.isBroken) return;
    if (this.state === 'beam' && (this.phase === 'charge' || this.phase === 'fire')) {
      const sx = this.x + Math.cos(this.beamAngle) * this.radius;
      const sy = this.y + Math.sin(this.beamAngle) * this.radius;
      const ratio = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      drawBossBeam(ctx, sx, sy, this.beamAngle, 1150, 26, this.phase === 'charge', ratio);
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

    ctx.save();
    ctx.rotate(this.angle);
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#111a2e';
    ctx.strokeStyle = this.isBroken ? '#ffe066' : this.unitColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(this.radius + 6, 0);
    ctx.lineTo(-this.radius * 0.75, -this.radius * 0.85);
    ctx.lineTo(-this.radius * 0.35, 0);
    ctx.lineTo(-this.radius * 0.75, this.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.unitColor;
    ctx.beginPath();
    ctx.arc(2, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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

    const aliveUnits = this.units.filter((u) => u.alive);
    if (aliveUnits.length === 1) {
      // 片方撃墜後に50%到達した場合も、相方ファントムと2方向同時突進を実行
      const deadIdx = this.units[0].alive ? 1 : 0;
      const ph = new TwinUnit(this.units[deadIdx].bossName, this.units[deadIdx].unitColor, aliveUnits[0].x, aliveUnits[0].y);
      ph.isPhantom = true;
      this.phantomUnit = ph;
    }

    const actors = this.phantomUnit ? [...aliveUnits, this.phantomUnit] : aliveUnits;
    for (const u of actors) {
      u.isBroken = false;
      u.state = 'dual_dash';
      u.phase = 'flyout';
      u.attackHitResolved = false;
    }
    effects.spawnFloatingText(player.x, player.y - 60, 'TWIN CROSS DASH!!', '#ffe066', 1.35, 1.0);
    effects.audio.playDodge();
  }

  update(dt, player, arenaW, arenaH, _bullets, effects) {
    if (this.state === 'entering') {
      this.units[0]._updateEntrance(dt, effects);
      this.units[1]._updateEntrance(dt, effects);
      if (this.units[0].state !== 'entering' && this.units[1].state !== 'entering') {
        this.state = 'neutral';
        this.turnCooldown = 0.5;
      }
      return;
    }

    // 合計ライフ50%以下になったとき、画面外に飛び去って縦＋横の2方向から同時突進！
    if (!this.dualDashTriggered && this.hp > 0 && this.hp <= this.maxHp * 0.5) {
      this._startDualDash(player, effects);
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
          this.dualDashTimer = 0.42;
          for (const u of actors) {
            u.phase = 'dash';
            u.activeAttackId += 1;
            u.attackHitResolved = false;
            effects.audio.playEnemySwing(true);
          }
        }
      } else if (this.dualDashPhase === 'dash') {
        const p = 1 - Math.max(0, this.dualDashTimer) / 0.42;
        for (const u of actors) {
          u.x = u.dashStartX + (u.dashEndX - u.dashStartX) * p;
          u.y = u.dashStartY + (u.dashEndY - u.dashStartY) * p;
          if (Math.random() < 0.5) {
            effects.spawnAfterimage(u.x, u.y, u.radius * 0.8, u.angle, u.unitColor, 0.2);
          }
        }
        if (this.dualDashTimer <= 0) {
          this.phantomUnit = null;
          this.state = 'neutral';
          this.dualDashPhase = 'none';
          this.turnCooldown = 0.7;
          // アリーナ内へ着地復帰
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

    this.units[0].updateUnit(dt, player, arenaW, arenaH, effects, this.activeIndex === 0, 1);
    this.units[1].updateUnit(dt, player, arenaW, arenaH, effects, this.activeIndex === 1, -1);

    if (curr && curr.actionDone) {
      curr.actionDone = false;
      const otherIdx = this.activeIndex === 0 ? 1 : 0;
      if (this.units[otherIdx].alive) {
        this.activeIndex = otherIdx;
      }
      this.turnCooldown = 0.48;
    }
  }

  drawTelegraph(ctx) {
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
  maxHp: 1650,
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
  }

  _detonateMine(mine, player, effects, fromArc = false) {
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
      maxRadius: 270,
      speed: 410,
      damage: Math.round(19 * this.damageMult),
      hitPlayer: false,
    });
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
          const res = player.resolveIncomingAttack(p.x, p.y, p.damage, 'bullet', effects);
          if (res.outcome === 'parry') {
            effects.playParryBullet(res.contactX, res.contactY, res.attackAngle);
            this._triggerPulseParryArc(player.x, player.y, player, effects);
          } else if (res.outcome === 'guard') {
            effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
          } else if (res.outcome === 'hit') {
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
          this._detonateMine(m, player, effects, false);
        }
      } else if (m.age >= 5.0) {
        // 設置から5秒経ったら爆発
        this._detonateMine(m, player, effects, false);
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
    if (this.mineDropTimer <= 0 && this.mines.length < 7) {
      this.mineDropTimer = 1.25;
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

    // サブ行動（低頻度）：ライフル連射 or ミサイル
    if (this.rifleBurstLeft > 0) {
      this.rifleTickTimer -= dt;
      if (this.rifleTickTimer <= 0) {
        this.rifleTickTimer = 0.13;
        this.rifleBurstLeft -= 1;
        const bx = this.x + Math.cos(this.angle) * (this.radius + 6);
        const by = this.y + Math.sin(this.angle) * (this.radius + 6);
        bullets.push(new Bullet(bx, by, this.angle + (Math.random() - 0.5) * 0.08, 490, Math.round(12 * this.damageMult), 'enemy', this));
        effects.playEnemyFire(bx, by, this.angle);
      }
    } else {
      this.subAttackTimer -= dt;
      if (this.subAttackTimer <= 0) {
        this.subAttackTimer = 3.1 + Math.random() * 1.4;
        if (Math.random() < 0.55) {
          this.rifleBurstLeft = 5;
          this.rifleTickTimer = 0.1;
        } else {
          for (let k = 0; k < 4; k++) {
            const a = this.angle + (k - 1.5) * 0.45;
            bullets.push(new Missile(this.x, this.y, a, this, Math.round(13 * this.damageMult)));
          }
          effects.playMissileLaunch(this.x, this.y, this.angle);
        }
      }
    }
  }

  drawTelegraph(ctx) {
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

      // マイン本体
      ctx.fillStyle = '#131d33';
      ctx.strokeStyle = m.triggered ? '#ffe066' : '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = m.triggered ? '#ff4d5a' : '#a855f7';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = imminent ? '#ffe066' : '#d8f6ff';
      ctx.fillText(`${Math.max(0, rem).toFixed(1)}s`, 0, -16);
      ctx.restore();
    }

    this.drawArcVisuals(ctx);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    this.drawBreakAura(ctx);
    ctx.rotate(this.angle);

    // 六角装甲＋電磁コイル
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#0f1c2e';
    ctx.strokeStyle = this.isBroken ? '#ffe066' : '#22d3ee';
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

    // 回転電磁リング
    ctx.save();
    ctx.rotate(this.animTime * 4);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.fillStyle = '#38d9ff';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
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
  maxHp: 2400,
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
  }

  getActiveMeleeAttack() {
    if (this.isBroken || this.state !== 'main2_combo' || this.phase !== 'active' || this.attackHitResolved) {
      return null;
    }
    if (this.isFinisherSlash) {
      return {
        id: this.activeAttackId,
        x: this.x,
        y: this.y,
        angle: this.attackAngle,
        range: 285,
        arcAngle: Math.PI * 2, // 360°回転斬り！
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

  _startNextMain1Pattern(player) {
    if (this.patternQueue.length === 0) {
      // 3パターン完了 → 数秒待機して大きな隙を作る！
      this.state = 'cooldown_window';
      this.phase = 'wait';
      this.phaseTimer = 3.2;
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
      // (4) 3連続拡大パルス波
      this.phase = 'pulses';
      this.pulsesLeft = 3;
      this.subTimer = 0.25;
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
          const res = player.resolveIncomingAttack(p.x, p.y, p.damage, 'bullet', effects);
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
        effects.audio.playDodge();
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
        this.warpCooldown = 6.5 + Math.random() * 3.5;
        this.warpState = 'out';
        this.warpTimer = 0.22;
        this.warpTargetX = 185 + Math.random() * Math.max(80, arenaW - 370);
        this.warpTargetY = 160 + Math.random() * Math.max(80, arenaH - 320);
        effects.spawnRing(this.x, this.y, this.radius * 1.5, 10, '#c084fc', 4, 0.24);
        return;
      }

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        if (Math.random() < 0.58) {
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
        // (1) 全身弾幕乱射
        this.phaseTimer -= dt;
        this.subTimer -= dt;
        if (this.subTimer <= 0) {
          this.subTimer = 0.16;
          const baseA = this.animTime * 2.1;
          const spokes = 12;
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
          bullets.push(new Missile(mx, my, a, this, Math.round(13 * this.damageMult)));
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
          for (let b = 0; b < 4; b++) {
            const ba = this.beamRot + (b * Math.PI) / 2;
            const x1 = this.x + Math.cos(ba) * this.radius;
            const y1 = this.y + Math.sin(ba) * this.radius;
            const x2 = x1 + Math.cos(ba) * 1250;
            const y2 = y1 + Math.sin(ba) * 1250;
            if (segmentCircleIntersects(x1, y1, x2, y2, player.x, player.y, player.radius + 21)) {
              const res = player.resolveIncomingAttack(this.x, this.y, Math.round(13 * this.damageMult), 'bullet', effects);
              if (res.outcome === 'parry') {
                effects.playParryBullet(res.contactX, res.contactY, ba + Math.PI);
                this.applyPostureDamage(7, effects);
              } else if (res.outcome === 'guard') {
                effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
              } else if (res.outcome === 'hit') {
                effects.playHitPlayer(player.x, player.y);
              }
              break;
            }
          }
        }
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) this._startNextMain1Pattern(player);
      } else if (this.phase === 'pulses') {
        // (4) 中心から画面外まで円形に広がる3連続パルス
        this.subTimer -= dt;
        if (this.subTimer <= 0) {
          this.subTimer = 0.68;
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
            this.phaseTimer = 0.55;
          }
        }
      } else if (this.phase === 'pattern_pause') {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) this._startNextMain1Pattern(player);
      }
    } else if (this.state === 'cooldown_window') {
      // 3パターン完了後の数秒待機（隙！）
      this.angle = angleToPlayer;
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.state = 'neutral';
        this.stateTimer = 0.65;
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
            this.stateTimer = 1.25;
          }
        }
      }
    }
  }

  drawTelegraph(ctx) {
    // 拡大パルス波描画
    for (const p of this.expandingPulses) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(56, 217, 255, 0.8)';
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

    // 4本放射状熱ビーム描画
    if (!this.isBroken && this.state === 'main1_seq' && (this.phase === 'beam_charge' || this.phase === 'beam_fire')) {
      const ratio = 1 - Math.max(0, this.phaseTimer) / Math.max(0.01, this.phaseDuration);
      for (let b = 0; b < 4; b++) {
        const ba = this.beamRot + (b * Math.PI) / 2;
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

    ctx.rotate(this.angle);

    // 超大型要塞機・外殻ウィング＆12角装甲胴体
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#ffffff' : '#1b0d26';
    ctx.strokeStyle = this.isBroken ? '#ffe066' : '#f59e0b';
    ctx.lineWidth = 5;

    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? this.radius : this.radius * 0.86;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 内側装甲リング（二重要塞構造）
    ctx.fillStyle = this.hitFlashTimer > 0 ? '#fff5cc' : '#2d1442';
    ctx.strokeStyle = '#ff3b6b';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 大量火器ポッド（周囲12門の重砲＆ミサイルポッド）
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      const isHeavy = i % 3 === 0;
      ctx.fillStyle = isHeavy ? '#4c1638' : '#351845';
      ctx.strokeStyle = isHeavy ? '#ffe066' : '#ff3b6b';
      ctx.lineWidth = isHeavy ? 2.4 : 1.8;
      const podLen = isHeavy ? 32 : 24;
      const podW = isHeavy ? 18 : 14;
      ctx.fillRect(this.radius * 0.64, -podW / 2, podLen, podW);
      ctx.strokeRect(this.radius * 0.64, -podW / 2, podLen, podW);

      // 砲口発光
      ctx.fillStyle = isHeavy ? '#ffe066' : '#ff6b8b';
      ctx.fillRect(this.radius * 0.64 + podLen - 4, -podW * 0.25, 5, podW * 0.5);
      ctx.restore();
    }

    // 逆回転する星紋リアクターリング
    ctx.save();
    ctx.rotate(-this.animTime * 1.6);
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 中央の巨大な星型コア（シューティングスターの象徴）
    ctx.save();
    ctx.rotate(this.animTime * 2.1);
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? 44 : 20;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 中心ホワイトノヴァ
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 14 + 3 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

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
