(function (NS) {
'use strict';

// ============================================================
// 弾丸（敵弾・反射弾）設定定数
// ============================================================
function getAllyEffectAlpha() {
  const raw = Number(NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.allyEffectAlpha);
  return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 1;
}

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
  if (cx < (x1 < x2 ? x1 : x2) - r || cx > (x1 > x2 ? x1 : x2) + r) return false;
  if (cy < (y1 < y2 ? y1 : y2) - r || cy > (y1 > y2 ? y1 : y2) + r) return false;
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
    this.style = options.style ?? 'default'; // 'default' | 'crescent_wave' | 'star_shard' | 'holo_bolt'
    this.color = options.color ?? null;
    this.onHitDebuff = options.onHitDebuff ?? null;
    this.onHitAilment = options.onHitAilment ?? null;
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
      if (this.style === 'crescent_wave') {
        // UBER STEEL: 角張った白銀のV字シェブロン斬撃波（パリィ反射可能）
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.globalCompositeOperation = 'lighter';
        const sr = this.radius * 1.65;
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.58)';
        ctx.lineWidth = 13;
        ctx.lineCap = 'butt';
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        ctx.moveTo(-sr * 0.65, -sr * 1.05);
        ctx.lineTo(sr * 0.45, -sr * 0.48);
        ctx.lineTo(sr * 0.85, 0);
        ctx.lineTo(sr * 0.45, sr * 0.48);
        ctx.lineTo(-sr * 0.65, sr * 1.05);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(-sr * 0.55, -sr * 0.96);
        ctx.lineTo(sr * 0.48, -sr * 0.44);
        ctx.lineTo(sr * 0.88, 0);
        ctx.lineTo(sr * 0.48, sr * 0.44);
        ctx.lineTo(-sr * 0.55, sr * 0.96);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (this.style === 'star_shard') {
        // UBER SHOOTING STAR: 角張った星屑ダイヤ弾
        const col = this.color || '#fde047';
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + this.age * 4);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        const rG = this.radius * 2.15;
        ctx.moveTo(rG, 0);
        ctx.lineTo(0, -rG);
        ctx.lineTo(-rG, 0);
        ctx.lineTo(0, rG);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = col;
        ctx.beginPath();
        const rOut = this.radius * 1.5;
        const rIn = this.radius * 0.52;
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const r = k % 2 === 0 ? rOut : rIn;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        const rC = this.radius * 0.52;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(rC, 0);
        ctx.lineTo(0, -rC);
        ctx.lineTo(-rC, 0);
        ctx.lineTo(0, rC);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        return;
      }

      // 敵弾：角張った高視認性ダイヤモンド・プリズム弾（進行方向を向く鋭角シルエット）
      const mainCol = this.color || '#ff2a4b';
      const glowCol = this.style === 'holo_bolt' ? 'rgba(56, 217, 255, 0.52)' : 'rgba(255, 42, 75, 0.48)';
      if (this.trail.length > 1) {
        ctx.lineCap = 'butt';
        for (let i = 1; i < this.trail.length; i++) {
          const t = i / this.trail.length;
          ctx.strokeStyle =
            this.style === 'holo_bolt'
              ? `rgba(56, 217, 255, ${t * 0.65})`
              : `rgba(255, 42, 75, ${t * 0.6})`;
          ctx.lineWidth = this.radius * 1.3 * t;
          ctx.beginPath();
          ctx.moveTo(this.trail[i - 1].x, this.trail[i - 1].y);
          ctx.lineTo(this.trail[i].x, this.trail[i].y);
          ctx.stroke();
        }
      }

      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      const rr = this.radius;

      // 外側角型グロー
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = glowCol;
      ctx.beginPath();
      ctx.moveTo(rr * 2.25, 0);
      ctx.lineTo(0, -rr * 1.75);
      ctx.lineTo(-rr * 1.85, 0);
      ctx.lineTo(0, rr * 1.75);
      ctx.closePath();
      ctx.fill();

      // 鋭角六角ダイヤ本体
      ctx.fillStyle = mainCol;
      ctx.beginPath();
      ctx.moveTo(rr * 1.4, 0);
      ctx.lineTo(rr * 0.25, -rr * 0.96);
      ctx.lineTo(-rr * 0.95, -rr * 0.72);
      ctx.lineTo(-rr * 1.25, 0);
      ctx.lineTo(-rr * 0.95, rr * 0.72);
      ctx.lineTo(rr * 0.25, rr * 0.96);
      ctx.closePath();
      ctx.fill();

      // 高コントラスト敵弾強調（視認性オプション）
      if (NS.EFFECT_CONFIG && NS.EFFECT_CONFIG.highContrastBullets) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#050810';
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // コア白光ダイヤ
      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.moveTo(rr * 0.78, 0);
      ctx.lineTo(0, -rr * 0.48);
      ctx.lineTo(-rr * 0.62, 0);
      ctx.lineTo(0, rr * 0.48);
      ctx.closePath();
      ctx.fill();
    } else {
      // 反射弾：シアン＆白の鋭利なスピア型角張りレーザーボルト
      const allyAlpha = getAllyEffectAlpha();
      ctx.globalAlpha *= allyAlpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'butt';
      if (this.trail.length > 1) {
        const tail = this.trail[0];
        ctx.strokeStyle = 'rgba(76, 232, 255, 0.55)';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
      }

      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.fillStyle = '#5cf2ff';
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(2, -6.5);
      ctx.lineTo(-18, -3.2);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-18, 3.2);
      ctx.lineTo(2, 6.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(2, -3);
      ctx.lineTo(-10, 0);
      ctx.lineTo(2, 3);
      ctx.closePath();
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

    // UBER MISSILE MAN: 大型クラスター・コアミサイル（時間経過で4分裂／分裂前パリィで特大誘爆）
    this.isUberCore = Boolean(options.isUberCore);
    this.splitTimer = this.isUberCore ? (options.splitTimer ?? 1.25) : 0;
    this.splitTimerMax = this.splitTimer || 1.25;
    this.onHitDebuff = options.onHitDebuff ?? null;
    this.onHitAilment = options.onHitAilment ?? null;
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

    // UBERコアミサイル：未パリィのまま一定時間経過で4発の小型弾へ分裂
    if (this.isUberCore && this.splitTimer > 0) {
      this.splitTimer -= dt;
      if (this.splitTimer <= 0) {
        this.alive = false;
        return 'split';
      }
    }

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

    // 誘爆直前は白金に激しく光る（12角形爆破フラッシュ）
    if (this.detonating) {
      ctx.globalCompositeOperation = 'lighter';
      const dr = this.radius * 2.5;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.8)';
      if (NS.traceDodecagon) {
        NS.traceDodecagon(ctx, 0, 0, dr);
      } else {
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = Math.PI / 12 + (k / 12) * Math.PI * 2;
          const px = Math.cos(a) * dr;
          const py = Math.sin(a) * dr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
      ctx.fill();
    } else if (this.isUberCore) {
      // UBERコアミサイル：黄金の六角カウントダウン枠
      const ratio = Math.max(0, Math.min(1, this.splitTimer / Math.max(0.01, this.splitTimerMax)));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = ratio < 0.35 ? '#ffffff' : '#ffe066';
      ctx.lineWidth = 2.4;
      const hr = this.radius * (1.35 + ratio * 1.45);
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const px = Math.cos(a) * hr;
        const py = Math.sin(a) * hr;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
      ctx.fill();
      ctx.restore();
    }

    // 鋭角トライアングル噴射炎
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flameLen = 11 + Math.random() * 6;
    ctx.fillStyle = 'rgba(255, 165, 38, 0.8)';
    ctx.beginPath();
    ctx.moveTo(-7, -4.5);
    ctx.lineTo(-7 - flameLen, 0);
    ctx.lineTo(-7, 4.5);
    ctx.closePath();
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

    // 弾頭ダイヤコア
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(4, -2.6);
    ctx.lineTo(1, 0);
    ctx.lineTo(4, 2.6);
    ctx.closePath();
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
    this.maxAge = opts.maxAge || 2.0;
    this.isSplitChild = Boolean(opts.isSplitChild);
    this.radius = opts.radius || (this.isSplitChild ? 3.8 : opts.isShrapnel ? 4 : 5);
    this.damage = damage;
    this.postureDamage = opts.postureDamage !== undefined ? opts.postureDamage : 0.8;
    this.damageTypes = opts.damageTypes || ['physical'];
    this.ailmentBonusPct = opts.ailmentBonusPct || 0;
    this.modStats = opts.modStats || null;
    this.pierce = Boolean(opts.pierce);
    this.wallBounce = Boolean(opts.wallBounce);
    this.bounceDmgMorePct = Number(opts.bounceDmgMorePct) || 0;
    this.bounceSpeedMorePct = Number(opts.bounceSpeedMorePct) || 0;
    this.isGold = Boolean(opts.isGold);
    this.bouncedCount = 0;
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
    if (this.age > this.maxAge) {
      this.alive = false;
      return;
    }

    if (this.wallBounce) {
      const pad = Math.max(4, this.radius);
      let bounced = false;
      if (this.x < pad) {
        this.x = pad + (pad - this.x);
        this.vx = Math.abs(this.vx);
        bounced = true;
      } else if (this.x > arenaWidth - pad) {
        this.x = (arenaWidth - pad) - (this.x - (arenaWidth - pad));
        this.vx = -Math.abs(this.vx);
        bounced = true;
      }
      if (this.y < pad) {
        this.y = pad + (pad - this.y);
        this.vy = Math.abs(this.vy);
        bounced = true;
      } else if (this.y > arenaHeight - pad) {
        this.y = (arenaHeight - pad) - (this.y - (arenaHeight - pad));
        this.vy = -Math.abs(this.vy);
        bounced = true;
      }
      if (bounced) {
        this.angle = Math.atan2(this.vy, this.vx);
        this.bouncedCount += 1;
        // ユニークライフル「クォリベル」：画面端反射ごとにダメージ＆弾速上昇
        if (this.bounceDmgMorePct > 0) {
          this.damage *= 1 + this.bounceDmgMorePct / 100;
        }
        if (this.bounceSpeedMorePct > 0) {
          this.speed = Math.min(4200, this.speed * (1 + this.bounceSpeedMorePct / 100));
          this.vx = Math.cos(this.angle) * this.speed;
          this.vy = Math.sin(this.angle) * this.speed;
        }
        // 画面端で一度反射するとヒット判定が復活する（貫通済みの敵にも再ヒット可能）
        this.hitEntities.clear();
        this.prevX = this.x;
        this.prevY = this.y;
      }
      return;
    }

    if (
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
    const allyAlpha = getAllyEffectAlpha();
    ctx.globalAlpha *= allyAlpha;
    ctx.globalCompositeOperation = 'lighter';
    if (this.isGold && !this.isSplitChild && !this.isShrapnel) {
      const boostW = Math.min(8, this.bouncedCount * 1.4);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = Math.max(7, this.radius * 1.45) + boostW;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(this.prevX, this.prevY);
      ctx.lineTo(this.x, this.y);
      ctx.stroke();

      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 3.0 + boostW * 0.35;
      ctx.beginPath();
      ctx.moveTo(this.prevX, this.prevY);
      ctx.lineTo(this.x, this.y);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.lineCap = 'butt';
    ctx.strokeStyle = this.isSplitChild
      ? 'rgba(192, 132, 252, 0.8)'
      : this.isShrapnel
        ? 'rgba(255, 138, 61, 0.7)'
        : this.pierce
          ? 'rgba(92, 242, 255, 0.65)'
          : 'rgba(255, 224, 102, 0.55)';
    ctx.lineWidth = this.isSplitChild ? 4.2 : this.isShrapnel ? 4.5 : Math.max(5.5, this.radius * 1.15);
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
    // 鋭角ダイヤ先端チップ
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.fillStyle = this.isSplitChild ? '#f3e8ff' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(0, -2.4);
    ctx.lineTo(-3.5, 0);
    ctx.lineTo(0, 2.4);
    ctx.closePath();
    ctx.fill();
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
    this.seekRange = Math.max(120, Number(opts.seekRange) || (this.isSubMissile ? 220 : 340));
    this.seekHalfAngle = opts.seekHalfAngle !== undefined ? opts.seekHalfAngle : (75 * Math.PI) / 180;
    this.radius = this.isSubMissile ? 4.5 : 7;
    this.damage = damage;
    this.postureDamage = opts.postureDamage !== undefined ? opts.postureDamage : (this.isSubMissile ? 0.5 : 4.0);
    this.blastRadius = opts.blastRadius || (this.isSubMissile ? 34 : 56);
    this.modStats = opts.modStats || null;
    this.ignoreEntity = opts.ignoreEntity || null;
    this.isGold = Boolean(opts.isGold);
    this.age = 0;
    this.alive = true;
    this.trail = [{ x, y }];
  }

  _isTargetInSeeker(tgt) {
    if (!tgt || tgt === this.ignoreEntity) return false;
    if (tgt.alive === false || (tgt.hp !== undefined && tgt.hp <= 0)) return false;
    const dx = tgt.x - this.x;
    const dy = tgt.y - this.y;
    const distSq = dx * dx + dy * dy;
    if (distSq > this.seekRange * this.seekRange) return false;
    const desired = Math.atan2(dy, dx);
    const diff = Math.abs(normalizeMissileAngle(desired - this.angle));
    return diff <= this.seekHalfAngle;
  }

  _acquireTargetInSeeker(candidates) {
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    let best = null;
    let bestDistSq = this.seekRange * this.seekRange;
    for (const c of candidates) {
      if (!c || c === this.ignoreEntity) continue;
      if (c.alive === false || (c.hp !== undefined && c.hp <= 0)) continue;
      const dx = c.x - this.x;
      const dy = c.y - this.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > bestDistSq) continue;
      const diff = Math.abs(normalizeMissileAngle(Math.atan2(dy, dx) - this.angle));
      if (diff <= this.seekHalfAngle) {
        bestDistSq = dSq;
        best = c;
      }
    }
    return best;
  }

  update(dt, arenaWidth, arenaHeight, targetCandidates = null) {
    this.prevX = this.x;
    this.prevY = this.y;
    this.age += dt;

    // UBERコアミサイル：未パリィのまま一定時間経過で4発の小型弾へ分裂
    if (this.isUberCore && this.splitTimer > 0) {
      this.splitTimer -= dt;
      if (this.splitTimer <= 0) {
        this.alive = false;
        return 'split';
      }
    }
    this.speed += this.acceleration * dt;

    const homingDelay = this.isSubMissile ? 0.14 : 0.08;
    if (this.age >= homingDelay) {
      let tgt = this.target;
      if (!this._isTargetInSeeker(tgt)) {
        const list = Array.isArray(targetCandidates)
          ? targetCandidates
          : targetCandidates
            ? [targetCandidates]
            : [];
        tgt = this._acquireTargetInSeeker(list);
        this.target = tgt;
      }
      if (tgt) {
        const desired = Math.atan2(tgt.y - this.y, tgt.x - this.x);
        const diff = normalizeMissileAngle(desired - this.angle);
        const step = this.turnRate * dt;
        this.angle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
      }
      // 索敵範囲内に敵がいない場合は角度を変えずそのまま直進する
    }

    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > (this.isSubMissile ? 5 : 8)) this.trail.shift();

    const m = 120;
    if (this.age > (this.isSubMissile ? 2.0 : 3.2) || this.x < -m || this.x > arenaWidth + m || this.y < -m || this.y > arenaHeight + m) {
      this.alive = false;
    }
  }

  hitsCircle(cx, cy, cr) {
    return segmentCircleIntersects(this.prevX, this.prevY, this.x, this.y, cx, cy, cr + this.radius);
  }

  draw(ctx) {
    if (!this.alive) return;
    ctx.save();
    const allyAlpha = getAllyEffectAlpha();
    ctx.globalAlpha *= allyAlpha;
    const scale = this.isSubMissile ? 0.65 : 1;
    if (this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const t = i / this.trail.length;
        ctx.strokeStyle = this.isGold
          ? `rgba(251, 191, 36, ${t * 0.82})`
          : this.isSubMissile
            ? `rgba(255, 179, 71, ${t * 0.65})`
            : `rgba(92, 242, 255, ${t * 0.65})`;
        ctx.lineWidth = (this.isGold ? 7.5 : 6) * scale * t;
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
    if (this.isGold) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.42)';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = this.isGold ? '#fbbf24' : this.isSubMissile ? '#ffb347' : '#38d9ff';
    ctx.strokeStyle = this.isGold ? '#fffbeb' : '#ffffff';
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
  constructor(x, y, angle, damage, range = 260, arcAngle = (118 * Math.PI) / 180, isGold = false) {
    this.kind = 'light_wave';
    this.owner = 'player';
    this.isGold = Boolean(isGold);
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
    const allyAlpha = getAllyEffectAlpha();
    ctx.globalAlpha = 0.88 * Math.min(1, fade * 2.4) * allyAlpha;

    // 外側シアン（ユニーク時は黄金）多角形ファセット光波（角張った斬撃波）
    const traceWave = (rad, ha, segs = 6) => {
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = -ha + (ha * 2 * i) / segs;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = this.isGold ? 'rgba(251, 191, 36, 0.65)' : 'rgba(110, 247, 255, 0.55)';
    ctx.lineWidth = 14;
    traceWave(this.traveled, halfArc, 6);

    ctx.strokeStyle = this.isGold ? '#fde047' : '#6ef7ff';
    ctx.lineWidth = 7.5;
    traceWave(this.traveled, halfArc, 6);

    ctx.strokeStyle = this.isGold ? '#fffbeb' : '#ffffff';
    ctx.lineWidth = 3;
    traceWave(this.traveled, halfArc * 0.94, 6);
    ctx.restore();
  }
}

class BoomerangSaberProjectile {
  constructor(x, y, angle, damage, maxDist, speedMult = 1, isGold = false) {
    this.kind = 'boomerang_saber';
    this.owner = 'player';
    this.isGold = Boolean(isGold);
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.spinAngle = angle;
    this.damage = damage;
    this.radius = 26;
    this.maxDist = Math.max(160, maxDist);
    this.outSpeed = 760 * Math.max(0.6, speedMult);
    this.returnSpeed = 900 * Math.max(0.6, speedMult);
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
    const allyAlpha = getAllyEffectAlpha();
    ctx.globalAlpha *= allyAlpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.spinAngle);
    ctx.globalCompositeOperation = 'lighter';

    // 回転八角ブレードフレーム
    ctx.strokeStyle = this.isGold ? 'rgba(251, 191, 36, 0.6)' : 'rgba(92, 242, 255, 0.48)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const px = Math.cos(a) * this.radius;
      const py = Math.sin(a) * this.radius;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // 回転する鋭角両刃エネルギーブレード
    ctx.fillStyle = this.isGold ? '#fde047' : '#6ef7ff';
    ctx.beginPath();
    ctx.moveTo(this.radius + 3, 0);
    ctx.lineTo(this.radius * 0.55, -5.2);
    ctx.lineTo(-this.radius * 0.55, -5.2);
    ctx.lineTo(-this.radius - 3, 0);
    ctx.lineTo(-this.radius * 0.55, 5.2);
    ctx.lineTo(this.radius * 0.55, 5.2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = this.isGold ? '#fffbeb' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(this.radius, 0);
    ctx.lineTo(0, -2.4);
    ctx.lineTo(-this.radius, 0);
    ctx.lineTo(0, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

class TornadoHazard {
  constructor(x, y, radius, damagePerTick, tickInterval, duration = 3.2, isGold = false) {
    this.kind = 'tornado';
    this.isGold = Boolean(isGold);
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
    const allyAlpha = getAllyEffectAlpha();
    if (allyAlpha <= 0.001) return;
    const alpha = Math.min(1, this.life / 0.45) * allyAlpha;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';

    const tracePoly = (rad, sides, rot) => {
      ctx.beginPath();
      for (let k = 0; k < sides; k++) {
        const a = rot + (k / sides) * Math.PI * 2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    ctx.fillStyle = this.isGold ? 'rgba(251, 191, 36, 0.14)' : 'rgba(56, 217, 255, 0.12)';
    tracePoly(this.radius, 12, this.spin * 0.4);
    ctx.fill();

    ctx.fillStyle = this.isGold ? 'rgba(253, 224, 71, 0.22)' : 'rgba(110, 247, 255, 0.18)';
    tracePoly(this.radius * 0.54, 12, -this.spin * 0.65);
    ctx.fill();

    // 多重回転ポリゴン・サイクロンフレーム
    for (let ring = 0; ring < 3; ring++) {
      const rr = this.radius * (0.36 + ring * 0.28);
      const baseA = this.spin * (1 + ring * 0.25) + ring * 2.1;
      ctx.strokeStyle = ring === 0 ? '#fffbeb' : this.isGold ? '#fbbf24' : '#6ef7ff';
      ctx.lineWidth = 3 - ring * 0.6;
      ctx.beginPath();
      for (let s = 0; s <= 4; s++) {
        const a = baseA + (s / 4) * Math.PI * 1.15;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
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
