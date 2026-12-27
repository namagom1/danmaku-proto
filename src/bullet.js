(function (NS) {
'use strict';

// ============================================================
// 弾丸（敵弾・反射弾）設定定数
// ============================================================
const BULLET_CONFIG = {
  radius: 9,
  reflectedRadius: 10,
  enemySpeed: 420,
  reflectedSpeed: 920,
  enemyDamage: 15,
  reflectedDamage: 26,
  maxLifetime: 4.5,
  trailLengthEnemy: 6,
  trailLengthReflected: 10,
};

// ============================================================
// ミサイル（無限加速・ゆる誘導・パリィ誘爆連鎖・画面外一定距離で消失）設定定数
// ============================================================
const MISSILE_CONFIG = {
  radius: 9,
  bossRadius: 108, // 全ボスのミサイルサイズ（シューティングスター準拠）
  initialSpeed: 135, // 発射直後の初速（左右に広がりやすい）
  acceleration: 255, // 時間経過による加速度 (px/s^2) ※上限速度なし
  turnRate: 1.55, // ゆるい誘導の最大旋回角速度 (rad/s)
  homingDelay: 0.16, // 発射直後に左右へ抜ける猶予時間（秒）
  damage: 14,
  offscreenDespawnMargin: 240, // 画面外へ一定距離離れたら消失
  maxLifetime: 14.0, // 安全用フェイルセーフ
  trailLength: 10,

  // 誘爆連鎖パラメータ
  chainRadius: 122, // 周囲のミサイルへ誘爆が伝播する距離
  chainDelay: 0.065, // 連鎖1段ごとの遅延（ドミノ感）
  blastBossRadius: 112, // 誘爆が敵本体へ届く爆発半径
  chainBossHpDamage: 14, // 誘爆1発が敵に与えるライフダメージ
  chainBossPostureDamage: 12, // 誘爆1発が敵に与える体幹ダメージ
};

// ============================================================
// 当たり判定ユーティリティ
// ============================================================
function circleIntersects(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const sum = ar + br;
  return dx * dx + dy * dy <= sum * sum;
}

/**
 * 線分 (x1, y1)-(x2, y2) と円 (cx, cy, r) の交差判定（高速弾のすり抜け防止）
 */
function segmentCircleIntersects(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 0.0001) {
    return circleIntersects(x1, y1, 0, cx, cy, r);
  }
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;
  return circleIntersects(closestX, closestY, 0, cx, cy, r);
}

// ============================================================
// 弾丸クラス
// ============================================================
class Bullet {
  constructor(x, y, angle, options = {}) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.owner = options.owner ?? 'enemy';
    this.sourceEnemy = options.sourceEnemy ?? null;
    this.speed = options.speed ?? BULLET_CONFIG.enemySpeed;
    this.radius = options.radius ?? BULLET_CONFIG.radius;
    this.damage = options.damage ?? BULLET_CONFIG.enemyDamage;
    this.maxLifetime = options.maxLifetime ?? BULLET_CONFIG.maxLifetime;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.age = 0;
    this.alive = true;
    this.trail = [{ x, y }];
  }

  /**
   * 弾き成功時：敵方向へ高速反射弾化（スターウォーズ風）
   */
  reflect(targetX, targetY) {
    this.owner = 'player';
    this.angle = Math.atan2(targetY - this.y, targetX - this.x);
    this.speed = BULLET_CONFIG.reflectedSpeed;
    this.radius = BULLET_CONFIG.reflectedRadius;
    this.damage = BULLET_CONFIG.reflectedDamage;
    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    this.age = 0;
    this.prevX = this.x;
    this.prevY = this.y;
    this.trail = [{ x: this.x, y: this.y }];
  }

  update(dt, arenaWidth, arenaHeight) {
    if (!this.alive) return;

    this.prevX = this.x;
    this.prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.age += dt;

    this.trail.push({ x: this.x, y: this.y });
    const maxTrail =
      this.owner === 'player'
        ? BULLET_CONFIG.trailLengthReflected
        : BULLET_CONFIG.trailLengthEnemy;
    while (this.trail.length > maxTrail) {
      this.trail.shift();
    }

    const margin = 40;
    if (
      this.age >= this.maxLifetime ||
      this.x < -margin ||
      this.x > arenaWidth + margin ||
      this.y < -margin ||
      this.y > arenaHeight + margin
    ) {
      this.alive = false;
    }
  }

  hitsCircle(cx, cy, cr) {
    return segmentCircleIntersects(
      this.prevX,
      this.prevY,
      this.x,
      this.y,
      cx,
      cy,
      cr + this.radius
    );
  }

  draw(ctx) {
    if (!this.alive) return;

    ctx.save();
    if (this.owner === 'enemy') {
      // 敵弾：鮮やかな赤〜クリムゾンの高視認性プラズマ球（赤い収束粒子と統一）
      if (this.trail.length > 1) {
        for (let i = 1; i < this.trail.length; i++) {
          const t = i / this.trail.length;
          ctx.strokeStyle = `rgba(255, 42, 75, ${t * 0.6})`;
          ctx.lineWidth = this.radius * 1.45 * t;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
          ctx.lineTo(this.trail[i].x, this.trail[i].y);
          ctx.stroke();
        }
      }

      // 外側グロー
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 42, 75, 0.5)';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 1.95, 0, Math.PI * 2);
      ctx.fill();

      // 本体
      ctx.fillStyle = '#ff2a4b';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();

      // コア白光
      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 0.52, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 反射弾：シアン＆白の鋭いビームボルト（スターウォーズ風）
      ctx.globalCompositeOperation = 'lighter';
      if (this.trail.length > 1) {
        const tail = this.trail[0];
        ctx.strokeStyle = 'rgba(76, 232, 255, 0.55)';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
      }

      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.fillStyle = '#5cf2ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(2, 0, 11, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ============================================================
// ミサイルクラス（オレンジ色・加速・ゆるい誘導・パリィで誘爆連鎖）
// ============================================================
function normalizeMissileAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

class Missile {
  constructor(x, y, angle, options = {}) {
    this.kind = 'missile';
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.owner = 'enemy';
    this.sourceEnemy = options.sourceEnemy ?? null;

    this.speed = options.initialSpeed ?? MISSILE_CONFIG.initialSpeed;
    this.acceleration = options.acceleration ?? MISSILE_CONFIG.acceleration;
    this.turnRate = options.turnRate ?? MISSILE_CONFIG.turnRate;
    this.radius = options.radius ?? MISSILE_CONFIG.radius;
    this.damage = options.damage ?? MISSILE_CONFIG.damage;

    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.age = 0;
    this.alive = true;
    this.trail = [{ x, y }];

    // 誘爆連鎖状態
    this.detonating = false;
    this.detonateTimer = 0;
    this.chainDepth = 0;
  }

  triggerChainDetonation(delay = 0, chainDepth = 0) {
    if (this.detonating || !this.alive) return false;
    this.detonating = true;
    this.detonateTimer = delay;
    this.chainDepth = chainDepth;
    return true;
  }

  update(dt, targetX, targetY, arenaWidth, arenaHeight) {
    if (!this.alive) return 'dead';

    // 誘爆待機中（連鎖のドミノ間合い）
    if (this.detonating) {
      this.detonateTimer -= dt;
      if (this.detonateTimer <= 0) {
        this.alive = false;
        return 'explode';
      }
      return 'detonating';
    }

    this.prevX = this.x;
    this.prevY = this.y;
    this.age += dt;

    // 上限速度なしで加速し続ける
    this.speed += this.acceleration * dt;

    // ゆるい誘導（発射直後のわずかな猶予後に旋回開始）
    if (this.age >= MISSILE_CONFIG.homingDelay && targetX !== undefined && targetY !== undefined) {
      const desired = Math.atan2(targetY - this.y, targetX - this.x);
      const diff = normalizeMissileAngle(desired - this.angle);
      const maxTurn = this.turnRate * dt;
      if (Math.abs(diff) <= maxTurn) {
        this.angle = desired;
      } else {
        this.angle += Math.sign(diff) * maxTurn;
      }
    }

    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.trail.push({ x: this.x, y: this.y });
    while (this.trail.length > MISSILE_CONFIG.trailLength) {
      this.trail.shift();
    }

    const margin = MISSILE_CONFIG.offscreenDespawnMargin;
    if (
      this.age >= MISSILE_CONFIG.maxLifetime ||
      this.x < -margin ||
      this.x > arenaWidth + margin ||
      this.y < -margin ||
      this.y > arenaHeight + margin
    ) {
      this.alive = false;
      return 'expired';
    }
    return 'flying';
  }

  hitsCircle(cx, cy, cr) {
    if (!this.alive || this.detonating) return false;
    return segmentCircleIntersects(
      this.prevX,
      this.prevY,
      this.x,
      this.y,
      cx,
      cy,
      cr + this.radius
    );
  }

  draw(ctx) {
    if (!this.alive) return;

    ctx.save();
    // オレンジの噴射トレイル
    if (this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const t = i / this.trail.length;
        ctx.strokeStyle = this.detonating
          ? `rgba(255, 240, 166, ${t * 0.85})`
          : `rgba(255, 140, 26, ${t * 0.65})`;
        ctx.lineWidth = (this.radius * 1.15) * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
        ctx.stroke();
      }
    }

    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // 誘爆直前は白金に激しく光る
    if (this.detonating) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255, 224, 102, 0.8)';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 噴射炎
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 165, 38, 0.75)';
    ctx.beginPath();
    ctx.ellipse(-10, 0, 8 + Math.random() * 4, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // オレンジミサイル弾体（先端が尖ったロケット形状）
    ctx.fillStyle = this.detonating ? '#ffffff' : '#ff8c1a';
    ctx.strokeStyle = this.detonating ? '#ffe066' : '#ffd280';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(3, -5.5);
    ctx.lineTo(-9, -4.5);
    ctx.lineTo(-11, -7.5);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-11, 7.5);
    ctx.lineTo(-9, 4.5);
    ctx.lineTo(3, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 弾頭コア
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(4, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ============================================================
// プレイヤー側発射体（機銃弾・誘導ミサイル・光波・ブーメランセイバー・竜巻）
// ============================================================

class PlayerGunBullet {
  constructor(x, y, angle, damage = 6.5, opts = {}) {
    this.kind = 'player_gun';
    this.owner = 'player';
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.speed = opts.speed || 980;
    this.maxAge = opts.maxAge || 1.8;
    this.isSplitChild = Boolean(opts.isSplitChild);
    this.radius = opts.radius || (this.isSplitChild ? 3.8 : opts.isShrapnel ? 4 : 5);
    this.damage = damage;
    this.postureDamage = opts.postureDamage !== undefined ? opts.postureDamage : 0.8;
    this.damageTypes = opts.damageTypes || ['physical'];
    this.ailmentBonusPct = opts.ailmentBonusPct || 0;
    this.modStats = opts.modStats || null;
    this.pierce = Boolean(opts.pierce);
    this.isShrapnel = Boolean(opts.isShrapnel);
    this.hitEntities = new Set();
    if (opts.ignoreEntity) this.hitEntities.add(opts.ignoreEntity);
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
    this.age = 0;
    this.alive = true;
  }

  update(dt, arenaWidth, arenaHeight) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.age += dt;
    if (
      this.age > this.maxAge ||
      this.x < -40 ||
      this.x > arenaWidth + 40 ||
      this.y < -40 ||
      this.y > arenaHeight + 40
    ) {
      this.alive = false;
    }
  }

  hitsCircle(cx, cy, cr) {
    return segmentCircleIntersects(this.prevX, this.prevY, this.x, this.y, cx, cy, cr + this.radius);
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this.isSplitChild
      ? 'rgba(192, 132, 252, 0.8)'
      : this.isShrapnel
        ? 'rgba(255, 138, 61, 0.7)'
        : this.pierce
          ? 'rgba(92, 242, 255, 0.65)'
          : 'rgba(255, 224, 102, 0.55)';
    ctx.lineWidth = this.isSplitChild ? 4.2 : this.isShrapnel ? 4.5 : Math.max(5.5, this.radius * 1.15);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.prevX, this.prevY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    ctx.strokeStyle = this.isSplitChild ? '#f3e8ff' : this.isShrapnel ? '#ffd8a8' : '#fff9db';
    ctx.lineWidth = this.isSplitChild || this.isShrapnel ? 2 : 2.4;
    ctx.beginPath();
    ctx.moveTo(this.prevX, this.prevY);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();
    ctx.restore();
  }
}

class PlayerMissile {
  constructor(x, y, angle, target, damage = 18, opts = {}) {
    this.kind = 'player_missile';
    this.owner = 'player';
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.target = target || null;
    this.isSubMissile = Boolean(opts.isSubMissile);
    const spdMult = opts.speedMult || 1;
    this.speed = (this.isSubMissile ? 280 : 210) * spdMult;
    this.acceleration = (this.isSubMissile ? 520 : 620) * spdMult;
    this.turnRate = opts.turnRate || 6.2;
    this.radius = this.isSubMissile ? 4.5 : 7;
    this.damage = damage;
    this.postureDamage = opts.postureDamage !== undefined ? opts.postureDamage : (this.isSubMissile ? 0.5 : 4.0);
    this.blastRadius = opts.blastRadius || (this.isSubMissile ? 34 : 56);
    this.modStats = opts.modStats || null;
    this.ignoreEntity = opts.ignoreEntity || null;
    this.age = 0;
    this.alive = true;
    this.trail = [{ x, y }];
  }

  update(dt, arenaWidth, arenaHeight, fallbackTarget) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.age += dt;
    this.speed += this.acceleration * dt;

    let tgt = this.target;
    if (tgt && ((tgt.alive === false) || (tgt.hp !== undefined && tgt.hp <= 0))) {
      tgt = fallbackTarget || null;
      this.target = tgt;
    }
    if (tgt && this.age >= (this.isSubMissile ? 0.14 : 0.08)) {
      const desired = Math.atan2(tgt.y - this.y, tgt.x - this.x);
      const diff = normalizeMissileAngle(desired - this.angle);
      const step = this.turnRate * dt;
      this.angle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
    }

    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > (this.isSubMissile ? 5 : 8)) this.trail.shift();

    const m = 220;
    if (this.age > (this.isSubMissile ? 2.8 : 5.0) || this.x < -m || this.x > arenaWidth + m || this.y < -m || this.y > arenaHeight + m) {
      this.alive = false;
    }
  }

  hitsCircle(cx, cy, cr) {
    return segmentCircleIntersects(this.prevX, this.prevY, this.x, this.y, cx, cy, cr + this.radius);
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    const scale = this.isSubMissile ? 0.65 : 1;
    if (this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const t = i / this.trail.length;
        ctx.strokeStyle = this.isSubMissile
          ? `rgba(255, 179, 71, ${t * 0.65})`
          : `rgba(92, 242, 255, ${t * 0.65})`;
        ctx.lineWidth = 6 * scale * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
        ctx.lineTo(this.trail[i].x, this.trail[i].y);
        ctx.stroke();
      }
    }
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = this.isSubMissile ? '#ffb347' : '#38d9ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -4.5);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

class LightWaveProjectile {
  constructor(x, y, angle, damage, range = 260, arcAngle = (118 * Math.PI) / 180) {
    this.kind = 'light_wave';
    this.owner = 'player';
    this.originX = x;
    this.originY = y;
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.arcAngle = Math.max(0.4, Math.min(Math.PI * 1.95, arcAngle));
    this.speed = 640;
    this.damage = damage;
    this.thickness = 22;
    this.traveled = 26;
    this.prevTraveled = 26;
    this.maxDist = Math.max(120, range);
    this.hitEntities = new Set();
    this.alive = true;
  }

  update(dt, arenaWidth, arenaHeight) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.prevTraveled = this.traveled;
    const step = this.speed * dt;
    this.traveled += step;
    this.x = this.originX + Math.cos(this.angle) * this.traveled;
    this.y = this.originY + Math.sin(this.angle) * this.traveled;
    if (
      this.traveled >= this.maxDist ||
      this.x < -180 ||
      this.x > arenaWidth + 180 ||
      this.y < -180 ||
      this.y > arenaHeight + 180
    ) {
      this.alive = false;
    }
  }

  hitsCircle(cx, cy, cr) {
    const dx = cx - this.originX;
    const dy = cy - this.originY;
    const dist = Math.hypot(dx, dy);
    const minBand = Math.max(0, this.prevTraveled - this.thickness - cr);
    const maxBand = this.traveled + this.thickness + cr;
    if (dist < minBand || dist > maxBand) return false;

    const targetAngle = Math.atan2(dy, dx);
    let diff = targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const angAllow = Math.asin(Math.min(1, (cr + this.thickness * 0.4) / Math.max(dist, 1)));
    return Math.abs(diff) <= this.arcAngle * 0.5 + angAllow * 0.75;
  }

  draw(ctx) {
    if (!this.alive) return;
    const fade = Math.max(0, 1 - this.traveled / this.maxDist);
    const halfArc = this.arcAngle * 0.5;
    ctx.save();
    ctx.translate(this.originX, this.originY);
    ctx.rotate(this.angle);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.88 * Math.min(1, fade * 2.4);

    // 外側シアン光波アーク（近接攻撃角度と同一角で拡大）
    ctx.strokeStyle = 'rgba(110, 247, 255, 0.55)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, this.traveled, -halfArc, halfArc);
    ctx.stroke();

    ctx.strokeStyle = '#6ef7ff';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.traveled, -halfArc, halfArc);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.traveled, -halfArc * 0.94, halfArc * 0.94);
    ctx.stroke();
    ctx.restore();
  }
}

class BoomerangSaberProjectile {
  constructor(x, y, angle, damage, maxDist, speedMult = 1) {
    this.kind = 'boomerang_saber';
    this.owner = 'player';
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.spinAngle = angle;
    this.damage = damage;
    this.radius = 26;
    this.maxDist = Math.max(160, maxDist);
    this.outSpeed = 660 * Math.max(0.6, speedMult);
    this.returnSpeed = 760 * Math.max(0.6, speedMult);
    this.traveled = 0;
    this.phase = 'outgoing'; // 'outgoing' | 'returning'
    this.outHits = new Set();
    this.returnHits = new Set();
    this.alive = true;
  }

  hasHit(entity) {
    return this.phase === 'outgoing' ? this.outHits.has(entity) : this.returnHits.has(entity);
  }

  markHit(entity) {
    if (this.phase === 'outgoing') this.outHits.add(entity);
    else this.returnHits.add(entity);
  }

  update(dt, playerX, playerY) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.spinAngle += 24 * dt;

    if (this.phase === 'outgoing') {
      const step = this.outSpeed * dt;
      this.x += Math.cos(this.angle) * step;
      this.y += Math.sin(this.angle) * step;
      this.traveled += step;
      if (this.traveled >= this.maxDist) {
        this.phase = 'returning';
      }
    } else {
      const dx = playerX - this.x;
      const dy = playerY - this.y;
      const dist = Math.hypot(dx, dy);
      const step = this.returnSpeed * dt;
      if (dist <= step + 20) {
        this.alive = false;
        return;
      }
      this.x += (dx / dist) * step;
      this.y += (dy / dist) * step;
    }
  }

  hitsCircle(cx, cy, cr) {
    return segmentCircleIntersects(this.prevX, this.prevY, this.x, this.y, cx, cy, cr + this.radius);
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.spinAngle);
    ctx.globalCompositeOperation = 'lighter';

    // 回転ブレード円環
    ctx.strokeStyle = 'rgba(92, 242, 255, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    // 回転セイバー棒
    ctx.strokeStyle = '#6ef7ff';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-this.radius, 0);
    ctx.lineTo(this.radius, 0);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-this.radius + 2, 0);
    ctx.lineTo(this.radius - 2, 0);
    ctx.stroke();
    ctx.restore();
  }
}

class TornadoHazard {
  constructor(x, y, radius, damagePerTick, tickInterval, duration = 3.2) {
    this.kind = 'tornado';
    this.x = x;
    this.y = y;
    this.radius = Math.max(36, radius);
    this.damage = damagePerTick;
    this.tickInterval = Math.max(0.08, tickInterval);
    this.tickTimer = 0.02;
    this.life = duration;
    this.maxLife = duration;
    this.spin = 0;
    this.alive = true;
  }

  update(dt) {
    this.life -= dt;
    this.spin += 11 * dt;
    if (this.life <= 0) {
      this.alive = false;
      return false;
    }
    this.tickTimer -= dt;
    if (this.tickTimer <= 0) {
      this.tickTimer += this.tickInterval;
      return true; // ダメージ発生タイミング
    }
    return false;
  }

  draw(ctx) {
    if (!this.alive) return;
    const alpha = Math.min(1, this.life / 0.45);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';

    // 毎フレームのRadialGradient生成を避けた軽量な2層発光円＋渦巻きアーク
    ctx.fillStyle = 'rgba(56, 217, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(110, 247, 255, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();

    // 渦巻きアーク
    for (let ring = 0; ring < 3; ring++) {
      const rr = this.radius * (0.35 + ring * 0.28);
      const baseA = this.spin * (1 + ring * 0.25) + ring * 2.1;
      ctx.strokeStyle = ring === 0 ? '#ffffff' : '#6ef7ff';
      ctx.lineWidth = 3 - ring * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, rr, baseA, baseA + Math.PI * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }
}

NS.BULLET_CONFIG = BULLET_CONFIG;
NS.MISSILE_CONFIG = MISSILE_CONFIG;
NS.circleIntersects = circleIntersects;
NS.segmentCircleIntersects = segmentCircleIntersects;
NS.Bullet = Bullet;
NS.Missile = Missile;
NS.PlayerGunBullet = PlayerGunBullet;
NS.PlayerMissile = PlayerMissile;
NS.LightWaveProjectile = LightWaveProjectile;
NS.BoomerangSaberProjectile = BoomerangSaberProjectile;
NS.TornadoHazard = TornadoHazard;
})(window.DanmakuProto = window.DanmakuProto || {});
