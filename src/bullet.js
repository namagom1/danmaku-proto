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
      this.age >= BULLET_CONFIG.maxLifetime ||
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

NS.BULLET_CONFIG = BULLET_CONFIG;
NS.circleIntersects = circleIntersects;
NS.segmentCircleIntersects = segmentCircleIntersects;
NS.Bullet = Bullet;
})(window.DanmakuProto = window.DanmakuProto || {});
