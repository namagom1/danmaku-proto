(function (NS) {
'use strict';

const { Player, PLAYER_CONFIG, normalizeAngle, Enemy, ENEMY_CONFIG, EffectManager } = NS;

// ============================================================
// ゲーム全体・ヒットストップ設定定数（調整用パラメータ）
// ============================================================
const GAME_CONFIG = {
  arenaWidth: 1100,
  arenaHeight: 680,
  maxDeltaTime: 0.05,

  // 初期配置
  playerStartX: 280,
  playerStartY: 340,
  enemyStartX: 800,
  enemyStartY: 340,

  // ヒットストップ時間（秒）
  hitstopParryMelee: 0.115,
  hitstopParryBullet: 0.05,
  hitstopBreak: 0.15,
  hitstopSaberHit: 0.035,
  hitstopSaberBreakHit: 0.055,
  hitstopPlayerHit: 0.065,
  hitstopGuardBreak: 0.075,

  // 勝敗決定後、誤クリックによる即リスタートを防ぐ待機時間（秒）
  endScreenLockDuration: 0.4,
};

// ============================================================
// 扇状 vs 円 の当たり判定
// ============================================================
function sectorIntersectsCircle(sx, sy, sAngle, sArc, sRange, cx, cy, cr) {
  const dx = cx - sx;
  const dy = cy - sy;
  const dist = Math.hypot(dx, dy);
  if (dist > sRange + cr) return false;
  if (dist <= cr * 0.85) return true;

  const angleToTarget = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngle(angleToTarget - sAngle));
  const angularAllowance = Math.asin(Math.min(1, cr / Math.max(dist, 0.001)));
  return diff <= sArc * 0.5 + angularAllowance * 0.65;
}

// ============================================================
// DOM参照
// ============================================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const ui = {
  enemyHpFill: document.getElementById('enemy-hp-fill'),
  enemyHpLag: document.getElementById('enemy-hp-lag'),
  enemyHpText: document.getElementById('enemy-hp-text'),
  enemyPostureFill: document.getElementById('enemy-posture-fill'),
  enemyPostureText: document.getElementById('enemy-posture-text'),
  enemyPostureRow: document.getElementById('enemy-posture-row'),
  enemyBreakBadge: document.getElementById('enemy-break-badge'),

  playerHpFill: document.getElementById('player-hp-fill'),
  playerHpLag: document.getElementById('player-hp-lag'),
  playerHpText: document.getElementById('player-hp-text'),
  playerEnergyFill: document.getElementById('player-energy-fill'),
  playerEnergyText: document.getElementById('player-energy-text'),
  playerEnergyBar: document.getElementById('player-energy-bar'),
  playerStateBadge: document.getElementById('player-state-badge'),

  overlay: document.getElementById('result-overlay'),
  resultTitle: document.getElementById('result-title'),
  resultStats: document.getElementById('result-stats'),
  resultHint: document.getElementById('result-hint'),
};

// ============================================================
// ゲーム状態
// ============================================================
const effects = new EffectManager();
const player = new Player(GAME_CONFIG.playerStartX, GAME_CONFIG.playerStartY);
const enemy = new Enemy(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
let bullets = [];

let gameState = 'playing'; // 'playing' | 'victory' | 'defeat'
let hitstopTimer = 0;
let endScreenTimer = 0;
let elapsedTime = 0;
let enemyHpLagRatio = 1;
let playerHpLagRatio = 1;

const stats = {
  meleeParries: 0,
  bulletDeflects: 0,
  breaks: 0,
};

// 入力状態
const keys = new Set();
const inputState = {
  mouseX: GAME_CONFIG.enemyStartX,
  mouseY: GAME_CONFIG.enemyStartY,
  shieldHeld: false,
  shieldPressed: false,
  saberPressed: false,
  dodgePressed: false,
};

// ============================================================
// Canvasリサイズ（アスペクト比維持 + DPR対応）
// ============================================================
const arenaWrap = document.getElementById('arena-wrap');

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_CONFIG.arenaWidth * dpr;
  canvas.height = GAME_CONFIG.arenaHeight * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (arenaWrap) {
    const availW = Math.max(1, arenaWrap.clientWidth);
    const availH = Math.max(1, arenaWrap.clientHeight);
    const scale = Math.min(availW / GAME_CONFIG.arenaWidth, availH / GAME_CONFIG.arenaHeight);
    canvas.style.width = `${Math.floor(GAME_CONFIG.arenaWidth * scale)}px`;
    canvas.style.height = `${Math.floor(GAME_CONFIG.arenaHeight * scale)}px`;
  }
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function clientToArena(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: inputState.mouseX, y: inputState.mouseY };
  }
  return {
    x: ((clientX - rect.left) / rect.width) * GAME_CONFIG.arenaWidth,
    y: ((clientY - rect.top) / rect.height) * GAME_CONFIG.arenaHeight,
  };
}

// ============================================================
// リスタート初期化
// ============================================================
function restartGame() {
  player.reset(GAME_CONFIG.playerStartX, GAME_CONFIG.playerStartY);
  enemy.reset(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
  bullets = [];
  effects.reset();

  gameState = 'playing';
  hitstopTimer = 0;
  endScreenTimer = 0;
  elapsedTime = 0;
  enemyHpLagRatio = 1;
  playerHpLagRatio = 1;
  stats.meleeParries = 0;
  stats.bulletDeflects = 0;
  stats.breaks = 0;

  inputState.shieldPressed = false;
  inputState.saberPressed = false;
  inputState.dodgePressed = false;

  ui.overlay.classList.add('hidden');
  canvas.classList.add('hide-cursor');
}

function finishGame(result) {
  gameState = result;
  endScreenTimer = 0;
  inputState.shieldHeld = false;
  canvas.classList.remove('hide-cursor');

  ui.overlay.classList.remove('hidden', 'victory', 'defeat');
  ui.overlay.classList.add(result);
  ui.resultTitle.textContent = result === 'victory' ? 'VICTORY' : 'DEFEAT';
  ui.resultStats.textContent =
    `TIME ${elapsedTime.toFixed(1)}s  |  MELEE PARRY ${stats.meleeParries}  |  DEFLECT ${stats.bulletDeflects}  |  BREAK ${stats.breaks}`;
  ui.resultHint.textContent = 'クリック または Enterキー でリスタート';

  if (result === 'victory') {
    effects.playEnemyBreak(enemy.x, enemy.y);
  } else {
    effects.playGuardBreak(player.x, player.y);
  }
}

// ============================================================
// 入力イベント登録（Canvas上の右クリックメニュー完全無効化）
// ============================================================
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.getElementById('arena-wrap').addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mousemove', (e) => {
  const pos = clientToArena(e.clientX, e.clientY);
  inputState.mouseX = pos.x;
  inputState.mouseY = pos.y;
});

window.addEventListener('mousedown', (e) => {
  effects.unlockAudio();

  if (gameState !== 'playing') {
    if (endScreenTimer >= GAME_CONFIG.endScreenLockDuration) {
      restartGame();
    }
    return;
  }

  const pos = clientToArena(e.clientX, e.clientY);
  inputState.mouseX = pos.x;
  inputState.mouseY = pos.y;

  if (e.button === 0) {
    // 左クリック：セイバー近接攻撃
    inputState.saberPressed = true;
  } else if (e.button === 2) {
    // 右クリック：押し始め＝弾き、押し続け＝通常防御
    if (!inputState.shieldHeld) {
      inputState.shieldPressed = true;
    }
    inputState.shieldHeld = true;
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 2) {
    inputState.shieldHeld = false;
  }
});

window.addEventListener('keydown', (e) => {
  effects.unlockAudio();

  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat && gameState === 'playing') {
      inputState.dodgePressed = true;
    }
  }

  if (e.code === 'Enter' && gameState !== 'playing') {
    e.preventDefault();
    if (endScreenTimer >= GAME_CONFIG.endScreenLockDuration) {
      restartGame();
    }
    return;
  }

  keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => {
  keys.clear();
  inputState.shieldHeld = false;
  inputState.shieldPressed = false;
  inputState.saberPressed = false;
  inputState.dodgePressed = false;
});

// ============================================================
// 戦闘ロジック更新
// ============================================================
function triggerHitstop(duration) {
  hitstopTimer = Math.max(hitstopTimer, duration);
}

function resolveBodySeparation() {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy);
  const minDist = player.radius + enemy.radius + 4;
  if (dist > 0.001 && dist < minDist) {
    const overlap = minDist - dist;
    const nx = dx / dist;
    const ny = dy / dist;
    player.x += nx * overlap * 0.65;
    player.y += ny * overlap * 0.65;
    enemy.x -= nx * overlap * 0.35;
    enemy.y -= ny * overlap * 0.35;
  }
}

function updateCombat(dt) {
  elapsedTime += dt;

  // 1. 入力集約
  const moveX = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const moveY = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
  const frameInput = {
    moveX,
    moveY,
    mouseX: inputState.mouseX,
    mouseY: inputState.mouseY,
    dodgePressed: inputState.dodgePressed,
    saberPressed: inputState.saberPressed,
    shieldPressed: inputState.shieldPressed,
    shieldHeld: inputState.shieldHeld,
  };
  // 1フレームエッジ入力を消費
  inputState.dodgePressed = false;
  inputState.saberPressed = false;
  inputState.shieldPressed = false;

  // 2. プレイヤー・敵の更新
  player.update(dt, frameInput, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, effects);
  enemy.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
  resolveBodySeparation();

  // 3. プレイヤー斬撃 vs 敵
  const saber = player.getActiveSaberHitbox();
  if (saber && enemy.lastHitSaberSwingId !== saber.swingId) {
    if (
      sectorIntersectsCircle(
        saber.x,
        saber.y,
        saber.angle,
        saber.arcAngle,
        saber.range,
        enemy.x,
        enemy.y,
        enemy.radius
      )
    ) {
      enemy.lastHitSaberSwingId = saber.swingId;
      const res = enemy.takeDamage(saber.damage, ENEMY_CONFIG.saberPostureChip, effects);
      if (res.broke) {
        stats.breaks += 1;
        triggerHitstop(GAME_CONFIG.hitstopBreak);
      } else {
        triggerHitstop(
          res.isBreakCrit ? GAME_CONFIG.hitstopSaberBreakHit : GAME_CONFIG.hitstopSaberHit
        );
      }
    }
  }

  // 4. 敵近接攻撃 vs プレイヤー
  const enemyMelee = enemy.getActiveMeleeAttack();
  if (enemyMelee) {
    if (
      sectorIntersectsCircle(
        enemyMelee.x,
        enemyMelee.y,
        enemyMelee.angle,
        enemyMelee.arcAngle,
        enemyMelee.range,
        player.x,
        player.y,
        player.radius
      )
    ) {
      const res = player.resolveIncomingAttack(
        enemy.x,
        enemy.y,
        enemyMelee.damage,
        'melee',
        effects
      );

      if (res.outcome === 'parry') {
        const parryRes = enemy.onMeleeParried(player.x, player.y, effects);
        effects.playParryMelee(res.contactX, res.contactY, res.attackAngle);
        stats.meleeParries += 1;
        if (parryRes.broke) {
          stats.breaks += 1;
          triggerHitstop(GAME_CONFIG.hitstopBreak);
        } else {
          triggerHitstop(GAME_CONFIG.hitstopParryMelee);
        }
      } else if (res.outcome === 'guard') {
        enemy.markMeleeResolved();
        effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
      } else if (res.outcome === 'guard_break') {
        enemy.markMeleeResolved();
        triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
      } else if (res.outcome === 'hit') {
        enemy.markMeleeResolved();
        effects.playHitPlayer(player.x, player.y);
        triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
      }
    }
  }

  // 5. 弾丸更新＆当たり判定
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
    if (!b.alive) {
      bullets.splice(i, 1);
      continue;
    }

    if (b.owner === 'enemy') {
      // シールド展開中は前方120度のシールド外周で先に受け止め・反射判定（手触り重視）
      const angleToBullet = Math.atan2(b.y - player.y, b.x - player.x);
      const hitShieldZone =
        player.isShieldActive() &&
        player.isAngleInShield(angleToBullet) &&
        b.hitsCircle(player.x, player.y, PLAYER_CONFIG.shieldDrawRadius);
      const hitBodyZone = b.hitsCircle(player.x, player.y, player.radius);

      if (hitShieldZone || hitBodyZone) {
        const res = player.resolveIncomingAttack(b.x, b.y, b.damage, 'bullet', effects);
        if (res.outcome === 'parry') {
          b.reflect(enemy.x, enemy.y);
          // 反射直後にシールド外へ押し出し
          b.x = res.contactX + Math.cos(b.angle) * 6;
          b.y = res.contactY + Math.sin(b.angle) * 6;
          b.prevX = b.x;
          b.prevY = b.y;
          effects.playParryBullet(res.contactX, res.contactY, b.angle);
          stats.bulletDeflects += 1;
          triggerHitstop(GAME_CONFIG.hitstopParryBullet);
        } else if (res.outcome === 'guard') {
          b.alive = false;
          effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, false);
        } else if (res.outcome === 'guard_break') {
          b.alive = false;
          triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
        } else if (res.outcome === 'hit') {
          b.alive = false;
          effects.playHitPlayer(player.x, player.y);
          triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
        }
      }
    } else if (b.owner === 'player') {
      // 反射弾 vs 敵
      if (b.hitsCircle(enemy.x, enemy.y, enemy.radius)) {
        b.alive = false;
        const res = enemy.takeDamage(b.damage, 0, effects);
        triggerHitstop(
          res.isBreakCrit ? GAME_CONFIG.hitstopSaberBreakHit : GAME_CONFIG.hitstopSaberHit
        );
      }
    }

    if (!b.alive) {
      bullets.splice(i, 1);
    }
  }

  // 6. 勝敗判定
  if (enemy.hp <= 0) {
    finishGame('victory');
  } else if (player.hp <= 0) {
    finishGame('defeat');
  }
}

// ============================================================
// HUD更新
// ============================================================
function updateHUD(dt) {
  const enemyHpRatio = Math.max(0, enemy.hp / enemy.maxHp);
  const playerHpRatio = Math.max(0, player.hp / player.maxHp);
  enemyHpLagRatio += (enemyHpRatio - enemyHpLagRatio) * Math.min(1, dt * 7);
  playerHpLagRatio += (playerHpRatio - playerHpLagRatio) * Math.min(1, dt * 7);

  ui.enemyHpFill.style.width = `${enemyHpRatio * 100}%`;
  ui.enemyHpLag.style.width = `${Math.max(enemyHpRatio, enemyHpLagRatio) * 100}%`;
  ui.enemyHpText.textContent = `${Math.ceil(enemy.hp)} / ${enemy.maxHp}`;

  if (enemy.isBroken) {
    const breakRatio = Math.max(0, enemy.breakTimer / ENEMY_CONFIG.breakDuration);
    ui.enemyPostureFill.style.width = `${breakRatio * 100}%`;
    ui.enemyPostureRow.classList.add('is-broken');
    ui.enemyBreakBadge.classList.remove('hidden');
    ui.enemyPostureText.textContent = `BREAK ${enemy.breakTimer.toFixed(1)}s (x${ENEMY_CONFIG.breakDamageMultiplier})`;
  } else {
    const postureRatio = Math.max(0, enemy.posture / enemy.maxPosture);
    ui.enemyPostureFill.style.width = `${postureRatio * 100}%`;
    ui.enemyPostureRow.classList.remove('is-broken');
    ui.enemyBreakBadge.classList.add('hidden');
    ui.enemyPostureText.textContent = `${Math.ceil(enemy.posture)} / ${enemy.maxPosture}`;
  }

  ui.playerHpFill.style.width = `${playerHpRatio * 100}%`;
  ui.playerHpLag.style.width = `${Math.max(playerHpRatio, playerHpLagRatio) * 100}%`;
  ui.playerHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

  const energyRatio = Math.max(0, player.energy / player.maxEnergy);
  ui.playerEnergyFill.style.width = `${energyRatio * 100}%`;
  ui.playerEnergyText.textContent = `${Math.floor(player.energy)} / ${player.maxEnergy}`;
  ui.playerEnergyBar.classList.toggle('low-flash', player.lowEnergyFlashTimer > 0);
  ui.playerEnergyBar.classList.toggle('guard-broken', player.guardBreakTimer > 0);

  // 状態バッジ
  let badgeText = 'READY';
  let badgeClass = 'ready';
  if (player.guardBreakTimer > 0) {
    badgeText = 'GUARD BREAK';
    badgeClass = 'danger';
  } else if (player.isParrying()) {
    badgeText = 'PARRY WINDOW';
    badgeClass = 'parry';
  } else if (player.isNormalGuarding()) {
    badgeText = 'GUARD';
    badgeClass = 'guard';
  } else if (player.dodgeTimer > 0) {
    badgeText = 'DODGE';
    badgeClass = 'parry';
  }
  ui.playerStateBadge.textContent = badgeText;
  ui.playerStateBadge.className = `state-badge ${badgeClass}`;
}

// ============================================================
// 背景・照準・全体描画
// ============================================================
function drawArenaBackground() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;

  // 暗いベース背景
  ctx.fillStyle = '#0b0f18';
  ctx.fillRect(0, 0, w, h);

  // 微細な幾何学グリッド
  ctx.strokeStyle = 'rgba(72, 110, 155, 0.11)';
  ctx.lineWidth = 1;
  const grid = 55;
  ctx.beginPath();
  for (let x = grid; x < w; x += grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = grid; y < h; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // 中央アリーナサークル装飾
  ctx.strokeStyle = 'rgba(76, 232, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 220, 0, Math.PI * 2);
  ctx.stroke();

  // 外枠グロー
  ctx.strokeStyle = 'rgba(92, 160, 220, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);
}

function drawReticle() {
  if (gameState !== 'playing') return;
  const x = inputState.mouseX;
  const y = inputState.mouseY;

  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = player.isParrying() ? '#ffffff' : 'rgba(110, 247, 255, 0.85)';
  ctx.lineWidth = 1.8;

  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();

  const len = 5;
  const gap = 12;
  ctx.beginPath();
  ctx.moveTo(-gap - len, 0);
  ctx.lineTo(-gap, 0);
  ctx.moveTo(gap, 0);
  ctx.lineTo(gap + len, 0);
  ctx.moveTo(0, -gap - len);
  ctx.lineTo(0, -gap);
  ctx.moveTo(0, gap);
  ctx.lineTo(0, gap + len);
  ctx.stroke();
  ctx.restore();
}

function render() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;

  ctx.save();
  const shake = effects.getShakeOffset();
  ctx.translate(shake.x, shake.y);

  drawArenaBackground();

  // 予備動作は床面レイヤーに描画
  enemy.drawTelegraph(ctx);

  // エンティティ描画
  enemy.draw(ctx);
  player.draw(ctx);

  // 弾丸描画
  for (const b of bullets) {
    b.draw(ctx);
  }

  // 火花・斬撃・衝撃波・フローティングテキスト
  effects.drawWorld(ctx);

  // 照準レティクル
  drawReticle();

  ctx.restore();

  // 画面フラッシュ（揺れの影響外）
  effects.drawOverlay(ctx, w, h);
}

// ============================================================
// メインループ
// ============================================================
let lastTimestamp = performance.now();

function loop(now) {
  const dt = Math.min(GAME_CONFIG.maxDeltaTime, Math.max(0, (now - lastTimestamp) / 1000));
  lastTimestamp = now;

  if (gameState === 'playing') {
    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
      effects.update(dt, true);
    } else {
      updateCombat(dt);
      effects.update(dt, false);
    }
  } else {
    endScreenTimer += dt;
    effects.update(dt, false);
  }

  updateHUD(dt);
  render();
  requestAnimationFrame(loop);
}

// 初期化して開始
NS.GAME_CONFIG = GAME_CONFIG;
NS.sectorIntersectsCircle = sectorIntersectsCircle;
restartGame();
requestAnimationFrame(loop);
})(window.DanmakuProto = window.DanmakuProto || {});
