(function (NS) {
'use strict';

const {
  Player,
  PLAYER_CONFIG,
  normalizeAngle,
  Enemy,
  ENEMY_CONFIG,
  MobShooter,
  MobSaber,
  EffectManager,
} = NS;

// ============================================================
// ゲーム全体・ステージ進行・ヒットストップ設定定数（調整用パラメータ）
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

  // 雑魚敵ウェーブ・進行ゲージ設定
  maxConcurrentMobs: 4,
  initialMobCount: 2,
  mobSpawnIntervalMin: 1.45,
  mobSpawnIntervalMax: 2.25,
  bossWarningDuration: 0.85,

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
const arenaWrap = document.getElementById('arena-wrap');

const ui = {
  progressHud: document.getElementById('progress-hud'),
  bossHud: document.getElementById('boss-hud'),
  stageProgressFill: document.getElementById('stage-progress-fill'),
  stageProgressText: document.getElementById('stage-progress-text'),
  bossWarningBadge: document.getElementById('boss-warning-badge'),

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
  focusBadge: document.getElementById('focus-badge'),
  healSlots: document.getElementById('heal-slots'),
  healCountText: document.getElementById('heal-count-text'),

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
const boss = new Enemy(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
let mobs = [];
let bullets = [];

let gameState = 'playing'; // 'playing' | 'victory' | 'defeat'
let stagePhase = 'mobs'; // 'mobs' | 'boss_warning' | 'boss_entering' | 'boss_fight'
let stageProgress = 0; // 0 ~ 100
let mobSpawnTimer = 0;
let bossWarningTimer = 0;

let focusMode = false;
let lockedTarget = null;
let focusPulseTime = 0;

let hitstopTimer = 0;
let endScreenTimer = 0;
let elapsedTime = 0;
let enemyHpLagRatio = 1;
let playerHpLagRatio = 1;

const stats = {
  mobsDefeated: 0,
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
  healPressed: false,
};

// ============================================================
// Canvasリサイズ（アスペクト比維持 + DPR対応）
// ============================================================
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
// 雑魚敵スポーン（画面外から飛来／侵入）
// ============================================================
function randomOffscreenPoint() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const margin = 48;
  const edge = Math.floor(Math.random() * 4);
  if (edge === 0) return { x: w + margin, y: 80 + Math.random() * (h - 160) }; // 右
  if (edge === 1) return { x: -margin, y: 80 + Math.random() * (h - 160) }; // 左
  if (edge === 2) return { x: 120 + Math.random() * (w - 240), y: -margin }; // 上
  return { x: 120 + Math.random() * (w - 240), y: h + margin }; // 下
}

function spawnMob(forceKind = null) {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const start = randomOffscreenPoint();
  const kind = forceKind || (Math.random() < 0.52 ? 'shooter' : 'saber');

  if (kind === 'shooter') {
    // 敵A：画面内側の見通しのよい静止ポイントへ飛来
    let tx = 140 + Math.random() * (w - 280);
    let ty = 100 + Math.random() * (h - 200);
    // プレイヤーに近すぎる静止点は避ける
    for (let tries = 0; tries < 6; tries++) {
      if (Math.hypot(tx - player.x, ty - player.y) > 210) break;
      tx = 140 + Math.random() * (w - 280);
      ty = 100 + Math.random() * (h - 200);
    }
    mobs.push(new MobShooter(start.x, start.y, tx, ty));
  } else {
    // 敵B：画面外から漂うように接近
    mobs.push(new MobSaber(start.x, start.y));
  }
}

function getTargetableEnemies() {
  if (stagePhase === 'mobs') {
    return mobs.filter((m) => m.alive);
  }
  if ((stagePhase === 'boss_entering' || stagePhase === 'boss_fight') && boss.hp > 0) {
    return [boss];
  }
  return [];
}

function findNearestEnemy() {
  const list = getTargetableEnemies();
  let best = null;
  let bestDistSq = Infinity;
  for (const e of list) {
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = e;
    }
  }
  return best;
}

// ============================================================
// リスタート＆ステージ終了処理
// ============================================================
function restartGame() {
  player.reset(GAME_CONFIG.playerStartX, GAME_CONFIG.playerStartY);
  boss.reset(GAME_CONFIG.enemyStartX, GAME_CONFIG.enemyStartY);
  mobs = [];
  bullets = [];
  effects.reset();

  gameState = 'playing';
  stagePhase = 'mobs';
  stageProgress = 0;
  mobSpawnTimer = 1.2;
  bossWarningTimer = 0;
  lockedTarget = null;

  hitstopTimer = 0;
  endScreenTimer = 0;
  elapsedTime = 0;
  enemyHpLagRatio = 1;
  playerHpLagRatio = 1;
  stats.mobsDefeated = 0;
  stats.meleeParries = 0;
  stats.bulletDeflects = 0;
  stats.breaks = 0;

  inputState.shieldPressed = false;
  inputState.saberPressed = false;
  inputState.dodgePressed = false;
  inputState.healPressed = false;

  // 初期雑魚敵（敵A・敵Bを1体ずつ投入してすぐ遊び始められるように）
  spawnMob('shooter');
  spawnMob('saber');

  ui.overlay.classList.add('hidden');
  canvas.classList.add('hide-cursor');
}

function triggerBossSequence() {
  stagePhase = 'boss_warning';
  stageProgress = 100;
  bossWarningTimer = GAME_CONFIG.bossWarningDuration;

  // 残存雑魚・敵弾を衝撃波で一掃してボス戦へクリーンに移行
  for (const m of mobs) {
    if (m.alive) {
      effects.playMobDefeat(m.x, m.y, '#ff9f43');
    }
  }
  mobs = [];
  bullets = [];
  effects.playBossWarning();
}

function finishGame(result) {
  gameState = result;
  endScreenTimer = 0;
  inputState.shieldHeld = false;
  canvas.classList.remove('hide-cursor');

  ui.overlay.classList.remove('hidden', 'victory', 'defeat');
  ui.overlay.classList.add(result);
  ui.resultTitle.textContent = result === 'victory' ? 'STAGE CLEAR' : 'DEFEAT';
  ui.resultStats.textContent =
    `TIME ${elapsedTime.toFixed(1)}s  |  MOBS ${stats.mobsDefeated}  |  PARRY ${stats.meleeParries}  |  DEFLECT ${stats.bulletDeflects}  |  BREAK ${stats.breaks}`;
  ui.resultHint.textContent = 'クリック または Enterキー でリスタート';

  if (result === 'victory') {
    effects.playEnemyBreak(boss.x, boss.y);
  } else {
    effects.playGuardBreak(player.x, player.y);
  }
}

// ============================================================
// 入力イベント登録（Canvas上の右クリックメニュー完全無効化）
// ============================================================
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
if (arenaWrap) {
  arenaWrap.addEventListener('contextmenu', (e) => e.preventDefault());
}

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

  if (e.code === 'KeyT' && !e.repeat && gameState === 'playing') {
    focusMode = !focusMode;
    effects.playFocusToggle(focusMode);
  }

  if (e.code === 'KeyR' && !e.repeat && gameState === 'playing') {
    inputState.healPressed = true;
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
  inputState.healPressed = false;
});

// ============================================================
// 戦闘ロジック更新
// ============================================================
function triggerHitstop(duration) {
  hitstopTimer = Math.max(hitstopTimer, duration);
}

function resolveBodySeparationWith(entity, isBoss) {
  const dx = player.x - entity.x;
  const dy = player.y - entity.y;
  const dist = Math.hypot(dx, dy);
  const minDist = player.radius + entity.radius + 4;
  if (dist > 0.001 && dist < minDist) {
    const overlap = minDist - dist;
    const nx = dx / dist;
    const ny = dy / dist;
    const playerShare = isBoss ? 0.72 : 0.45;
    player.x += nx * overlap * playerShare;
    player.y += ny * overlap * playerShare;
    entity.x -= nx * overlap * (1 - playerShare);
    entity.y -= ny * overlap * (1 - playerShare);
  }
}

function handleEnemyMeleeAgainstPlayer(attacker, melee) {
  if (
    !sectorIntersectsCircle(
      melee.x,
      melee.y,
      melee.angle,
      melee.arcAngle,
      melee.range,
      player.x,
      player.y,
      player.radius
    )
  ) {
    return;
  }

  const res = player.resolveIncomingAttack(
    attacker.x,
    attacker.y,
    melee.damage,
    'melee',
    effects
  );

  if (res.outcome === 'parry') {
    const parryRes = attacker.onMeleeParried(player.x, player.y, effects);
    effects.playParryMelee(res.contactX, res.contactY, res.attackAngle);
    stats.meleeParries += 1;
    if (parryRes && parryRes.broke) {
      stats.breaks += 1;
      triggerHitstop(GAME_CONFIG.hitstopBreak);
    } else {
      triggerHitstop(GAME_CONFIG.hitstopParryMelee);
    }
  } else if (res.outcome === 'guard') {
    attacker.markMeleeResolved();
    effects.playGuardBlock(res.contactX, res.contactY, res.attackAngle, true);
  } else if (res.outcome === 'guard_break') {
    attacker.markMeleeResolved();
    triggerHitstop(GAME_CONFIG.hitstopGuardBreak);
  } else if (res.outcome === 'hit') {
    attacker.markMeleeResolved();
    effects.playHitPlayer(player.x, player.y);
    triggerHitstop(GAME_CONFIG.hitstopPlayerHit);
  }
}

function onMobDefeated(mob) {
  stats.mobsDefeated += 1;
  stageProgress = Math.min(100, stageProgress + mob.progressValue);
  if (stageProgress >= 100 && stagePhase === 'mobs') {
    triggerBossSequence();
  }
}

function updateCombat(dt) {
  elapsedTime += dt;
  focusPulseTime += dt;

  // 1. フォーカスモードのターゲット決定（一番近い敵を自動ロックオン）
  lockedTarget = focusMode ? findNearestEnemy() : null;

  // 2. 入力集約
  const moveX = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const moveY = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
  const frameInput = {
    moveX,
    moveY,
    mouseX: inputState.mouseX,
    mouseY: inputState.mouseY,
    aimX: lockedTarget ? lockedTarget.x : inputState.mouseX,
    aimY: lockedTarget ? lockedTarget.y : inputState.mouseY,
    dodgePressed: inputState.dodgePressed,
    saberPressed: inputState.saberPressed,
    shieldPressed: inputState.shieldPressed,
    shieldHeld: inputState.shieldHeld,
    healPressed: inputState.healPressed,
  };
  inputState.dodgePressed = false;
  inputState.saberPressed = false;
  inputState.shieldPressed = false;
  inputState.healPressed = false;

  // 3. プレイヤー更新
  player.update(dt, frameInput, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, effects);

  // 4. ステージフェーズごとの敵更新
  if (stagePhase === 'mobs') {
    // 雑魚敵スポーン管理
    mobSpawnTimer -= dt;
    const aliveCount = mobs.filter((m) => m.alive).length;
    if (
      (aliveCount === 0 || (mobSpawnTimer <= 0 && aliveCount < GAME_CONFIG.maxConcurrentMobs)) &&
      stageProgress < 100
    ) {
      spawnMob();
      mobSpawnTimer =
        GAME_CONFIG.mobSpawnIntervalMin +
        Math.random() * (GAME_CONFIG.mobSpawnIntervalMax - GAME_CONFIG.mobSpawnIntervalMin);
    }

    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      m.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
      if (m.alive) {
        resolveBodySeparationWith(m, false);
      } else {
        mobs.splice(i, 1);
      }
    }
  } else if (stagePhase === 'boss_warning') {
    bossWarningTimer -= dt;
    if (bossWarningTimer <= 0) {
      stagePhase = 'boss_entering';
      boss.startEntrance(
        GAME_CONFIG.arenaWidth + 140,
        GAME_CONFIG.arenaHeight * 0.5,
        GAME_CONFIG.enemyStartX,
        GAME_CONFIG.enemyStartY
      );
    }
  } else if (stagePhase === 'boss_entering') {
    boss.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
    resolveBodySeparationWith(boss, true);
    if (boss.state !== 'entering') {
      stagePhase = 'boss_fight';
    }
  } else if (stagePhase === 'boss_fight') {
    boss.update(dt, player, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight, bullets, effects);
    resolveBodySeparationWith(boss, true);
  }

  // 5. プレイヤー斬撃 vs 全アクティブ敵
  const saber = player.getActiveSaberHitbox();
  if (saber) {
    if (stagePhase === 'mobs') {
      for (let i = mobs.length - 1; i >= 0; i--) {
        const m = mobs[i];
        if (!m.alive || m.lastHitSaberSwingId === saber.swingId) continue;
        if (
          sectorIntersectsCircle(
            saber.x,
            saber.y,
            saber.angle,
            saber.arcAngle,
            saber.range,
            m.x,
            m.y,
            m.radius
          )
        ) {
          m.lastHitSaberSwingId = saber.swingId;
          const res = m.takeDamage(saber.damage, effects);
          triggerHitstop(res.isStunCrit ? GAME_CONFIG.hitstopSaberBreakHit : GAME_CONFIG.hitstopSaberHit);
          if (res.defeated) {
            mobs.splice(i, 1);
            onMobDefeated(m);
            if (stagePhase !== 'mobs') break;
          }
        }
      }
    } else if (stagePhase === 'boss_fight' && boss.lastHitSaberSwingId !== saber.swingId) {
      if (
        sectorIntersectsCircle(
          saber.x,
          saber.y,
          saber.angle,
          saber.arcAngle,
          saber.range,
          boss.x,
          boss.y,
          boss.radius
        )
      ) {
        boss.lastHitSaberSwingId = saber.swingId;
        const res = boss.takeDamage(saber.damage, ENEMY_CONFIG.saberPostureChip, effects);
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
  }

  // 6. 敵近接攻撃 vs プレイヤー
  if (stagePhase === 'mobs') {
    for (const m of mobs) {
      const melee = m.getActiveMeleeAttack();
      if (melee) {
        handleEnemyMeleeAgainstPlayer(m, melee);
      }
    }
  } else if (stagePhase === 'boss_fight') {
    const bossMelee = boss.getActiveMeleeAttack();
    if (bossMelee) {
      handleEnemyMeleeAgainstPlayer(boss, bossMelee);
    }
  }

  // 7. 弾丸更新＆当たり判定
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.update(dt, GAME_CONFIG.arenaWidth, GAME_CONFIG.arenaHeight);
    if (!b.alive) {
      bullets.splice(i, 1);
      continue;
    }

    if (b.owner === 'enemy') {
      const angleToBullet = Math.atan2(b.y - player.y, b.x - player.x);
      const hitShieldZone =
        player.isShieldActive() &&
        player.isAngleInShield(angleToBullet) &&
        b.hitsCircle(player.x, player.y, PLAYER_CONFIG.shieldDrawRadius);
      const hitBodyZone = b.hitsCircle(player.x, player.y, player.radius);

      if (hitShieldZone || hitBodyZone) {
        const res = player.resolveIncomingAttack(b.x, b.y, b.damage, 'bullet', effects);
        if (res.outcome === 'parry') {
          // 反射先：フォーカス対象 ＞ 発射元の敵（生存時） ＞ 一番近い敵 ＞ 進行逆方向
          let reflectTarget = lockedTarget;
          if (!reflectTarget && b.sourceEnemy && (b.sourceEnemy === boss ? boss.hp > 0 : b.sourceEnemy.alive)) {
            reflectTarget = b.sourceEnemy;
          }
          if (!reflectTarget) {
            reflectTarget = findNearestEnemy();
          }

          if (reflectTarget) {
            b.reflect(reflectTarget.x, reflectTarget.y);
          } else {
            b.reflect(b.x - b.vx, b.y - b.vy);
          }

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
      // 反射弾 vs 雑魚敵 または ボス
      if (stagePhase === 'mobs') {
        for (let j = mobs.length - 1; j >= 0; j--) {
          const m = mobs[j];
          if (m.alive && b.hitsCircle(m.x, m.y, m.radius)) {
            b.alive = false;
            const res = m.takeDamage(b.damage, effects);
            triggerHitstop(GAME_CONFIG.hitstopSaberHit);
            if (res.defeated) {
              mobs.splice(j, 1);
              onMobDefeated(m);
            }
            break;
          }
        }
      } else if (stagePhase === 'boss_fight' && b.hitsCircle(boss.x, boss.y, boss.radius)) {
        b.alive = false;
        const res = boss.takeDamage(b.damage, 0, effects);
        triggerHitstop(
          res.isBreakCrit ? GAME_CONFIG.hitstopSaberBreakHit : GAME_CONFIG.hitstopSaberHit
        );
      }
    }

    if (!b.alive) {
      bullets.splice(i, 1);
    }
  }

  // 8. 勝敗判定
  if (stagePhase === 'boss_fight' && boss.hp <= 0) {
    finishGame('victory');
  } else if (player.hp <= 0) {
    finishGame('defeat');
  }
}

// ============================================================
// HUD更新
// ============================================================
function updateHUD(dt) {
  // 上部HUD：雑魚進行ゲージ vs ボスHUD
  const showBossHud = stagePhase === 'boss_entering' || stagePhase === 'boss_fight';
  ui.progressHud.classList.toggle('hidden', showBossHud);
  ui.bossHud.classList.toggle('hidden', !showBossHud);

  if (!showBossHud) {
    const pct = Math.min(100, Math.round(stageProgress));
    ui.stageProgressFill.style.width = `${pct}%`;
    ui.stageProgressFill.classList.toggle('full', stagePhase === 'boss_warning');
    ui.stageProgressText.textContent =
      stagePhase === 'boss_warning' ? '100% - BOSS APPROACHING!' : `${pct}%`;
    ui.bossWarningBadge.classList.toggle('hidden', stagePhase !== 'boss_warning');
  } else {
    const enemyHpRatio = Math.max(0, boss.hp / boss.maxHp);
    enemyHpLagRatio += (enemyHpRatio - enemyHpLagRatio) * Math.min(1, dt * 7);
    ui.enemyHpFill.style.width = `${enemyHpRatio * 100}%`;
    ui.enemyHpLag.style.width = `${Math.max(enemyHpRatio, enemyHpLagRatio) * 100}%`;
    ui.enemyHpText.textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;

    if (boss.isBroken) {
      const breakRatio = Math.max(0, boss.breakTimer / ENEMY_CONFIG.breakDuration);
      ui.enemyPostureFill.style.width = `${breakRatio * 100}%`;
      ui.enemyPostureRow.classList.add('is-broken');
      ui.enemyBreakBadge.classList.remove('hidden');
      ui.enemyPostureText.textContent = `BREAK ${boss.breakTimer.toFixed(1)}s (x${ENEMY_CONFIG.breakDamageMultiplier})`;
    } else {
      const postureRatio = Math.max(0, boss.posture / boss.maxPosture);
      ui.enemyPostureFill.style.width = `${postureRatio * 100}%`;
      ui.enemyPostureRow.classList.remove('is-broken');
      ui.enemyBreakBadge.classList.add('hidden');
      ui.enemyPostureText.textContent = `${Math.ceil(boss.posture)} / ${boss.maxPosture}`;
    }
  }

  // 下部HUD：プレイヤー中央太型ライフ＆エネルギー
  const playerHpRatio = Math.max(0, player.hp / player.maxHp);
  playerHpLagRatio += (playerHpRatio - playerHpLagRatio) * Math.min(1, dt * 7);
  ui.playerHpFill.style.width = `${playerHpRatio * 100}%`;
  ui.playerHpLag.style.width = `${Math.max(playerHpRatio, playerHpLagRatio) * 100}%`;
  ui.playerHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

  const energyRatio = Math.max(0, player.energy / player.maxEnergy);
  ui.playerEnergyFill.style.width = `${energyRatio * 100}%`;
  ui.playerEnergyText.textContent = `${Math.floor(player.energy)} / ${player.maxEnergy}`;
  ui.playerEnergyBar.classList.toggle('low-flash', player.lowEnergyFlashTimer > 0);
  ui.playerEnergyBar.classList.toggle('guard-broken', player.guardBreakTimer > 0);

  // フォーカス表示
  ui.focusBadge.classList.toggle('active', focusMode);
  ui.focusBadge.textContent = focusMode ? 'FOCUS ON [T]' : 'FOCUS [T]';
  canvas.classList.toggle('focus-active', focusMode && gameState === 'playing');

  // 回復アイテム残数表示
  ui.healCountText.textContent = `${player.healsRemaining}/${PLAYER_CONFIG.maxHeals}`;
  if (ui.healSlots && ui.healSlots.children) {
    for (let i = 0; i < ui.healSlots.children.length; i++) {
      ui.healSlots.children[i].classList.toggle('used', i >= player.healsRemaining);
    }
  }

  // プレイヤー状態バッジ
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
// 背景・フォーカス外縁ライトアップ・ロックオン・全体描画
// ============================================================
function drawArenaBackground() {
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;

  ctx.fillStyle = '#0b0f18';
  ctx.fillRect(0, 0, w, h);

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

  ctx.strokeStyle = 'rgba(76, 232, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 220, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(92, 160, 220, 0.32)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);
}

function drawFocusLockOn(target) {
  if (!focusMode || !target || gameState !== 'playing') return;
  const r = target.radius + 16 + Math.sin(focusPulseTime * 7) * 2.5;
  const rot = focusPulseTime * 1.6;

  ctx.save();
  ctx.translate(target.x, target.y);

  // 薄いターゲットリング
  ctx.strokeStyle = 'rgba(110, 247, 255, 0.38)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // 回転する4方向のロックオンコーナー括弧
  ctx.rotate(rot);
  ctx.strokeStyle = '#6ef7ff';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(r + 7, 0);
    ctx.lineTo(r - 4, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFocusEdgeLightUp() {
  if (!focusMode || gameState !== 'playing') return;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const pulse = 0.78 + 0.22 * Math.sin(focusPulseTime * 4.5);
  const edgeSize = 54;
  const alpha = 0.22 * pulse;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 上辺
  let g = ctx.createLinearGradient(0, 0, 0, edgeSize);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, edgeSize);

  // 下辺
  g = ctx.createLinearGradient(0, h, 0, h - edgeSize);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h - edgeSize, w, edgeSize);

  // 左辺
  g = ctx.createLinearGradient(0, 0, edgeSize, 0);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, edgeSize, h);

  // 右辺
  g = ctx.createLinearGradient(w, 0, w - edgeSize, 0);
  g.addColorStop(0, `rgba(92, 242, 255, ${alpha})`);
  g.addColorStop(1, 'rgba(92, 242, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(w - edgeSize, 0, edgeSize, h);

  // 細い発光フレーム
  ctx.strokeStyle = `rgba(110, 247, 255, ${0.42 * pulse})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.restore();
}

function drawBossWarningBanner() {
  if (stagePhase !== 'boss_warning') return;
  const w = GAME_CONFIG.arenaWidth;
  const h = GAME_CONFIG.arenaHeight;
  const flash = 0.65 + 0.35 * Math.sin(elapsedTime * 22);

  ctx.save();
  ctx.fillStyle = `rgba(255, 32, 64, ${0.14 * flash})`;
  ctx.fillRect(0, h * 0.5 - 52, w, 104);

  ctx.strokeStyle = `rgba(255, 71, 87, ${0.85 * flash})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.5 - 52);
  ctx.lineTo(w, h * 0.5 - 52);
  ctx.moveTo(0, h * 0.5 + 52);
  ctx.lineTo(w, h * 0.5 + 52);
  ctx.stroke();

  ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgba(255, 224, 102, ${0.95 * flash})`;
  ctx.fillText('WARNING  //  BOSS APPROACHING', w * 0.5, h * 0.5);
  ctx.restore();
}

function drawReticle() {
  if (gameState !== 'playing') return;
  const x = inputState.mouseX;
  const y = inputState.mouseY;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = focusMode && lockedTarget ? 0.35 : 0.9;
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

  // エンティティ描画
  if (stagePhase === 'mobs') {
    for (const m of mobs) {
      m.draw(ctx);
    }
  } else if (stagePhase === 'boss_entering' || stagePhase === 'boss_fight') {
    boss.drawTelegraph(ctx);
    boss.draw(ctx);
  }

  // フォーカスロックオン表示
  drawFocusLockOn(lockedTarget);

  player.draw(ctx);

  // 弾丸描画
  for (const b of bullets) {
    b.draw(ctx);
  }

  // 火花・斬撃・衝撃波・フローティングテキスト
  effects.drawWorld(ctx);

  // マウス照準レティクル
  drawReticle();

  ctx.restore();

  // フォーカス中の画面外縁ライトアップ（揺れの影響外）
  drawFocusEdgeLightUp();

  // ボス接近警告バナー
  drawBossWarningBanner();

  // 画面フラッシュ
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
