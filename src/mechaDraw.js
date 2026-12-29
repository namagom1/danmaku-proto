(function (NS) {
'use strict';

// ============================================================
// 高密度メカ造形・共通描画ユーティリティ（全7ボス共有）
// ・2D Canvas 60fps 最適化（shadowBlur不使用・高コントラスト装甲＋発光 accent）
// ・被弾フラッシュ／体幹ブレイク／パリィ閃光の視認性を最優先に設計
// ============================================================

function polyPath(ctx, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i === 0) ctx.moveTo(p[0], p[1]);
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
}

function drawPlate(ctx, pts, fill, stroke, lw = 2) {
  polyPath(ctx, pts);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

function drawSeam(ctx, x1, y1, x2, y2, color = 'rgba(0,0,0,0.55)', lw = 1.6) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawPolygon(ctx, cx, cy, r, sides, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawRivets(ctx, pts, r = 1.7, color = 'rgba(220,238,255,0.45)') {
  ctx.fillStyle = color;
  const s = r * 1.85;
  for (let i = 0; i < pts.length; i++) {
    ctx.fillRect(pts[i][0] - s * 0.5, pts[i][1] - s * 0.5, s, s);
  }
}

function drawCautionStrip(ctx, x, y, w, h, stripeCol = '#f59e0b', bgCol = '#14110c') {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = bgCol;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = stripeCol;
  const step = Math.max(4, h * 0.9);
  for (let sx = x - h; sx < x + w + h; sx += step * 2) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + step, y + h);
    ctx.lineTo(sx + step + h, y);
    ctx.lineTo(sx + h, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawThruster(ctx, x, y, angle, scale, intensity, outerCol, innerCol, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // 噴射炎（後ろ -X 方向へ）
  if (intensity > 0.05) {
    const flick = 0.82 + 0.34 * Math.sin(time * 42 + x * 0.3 + y * 0.5);
    const len = (14 + 26 * intensity) * flick;
    const hw = 4.5 + 3.2 * intensity;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = outerCol;
    ctx.globalAlpha = Math.min(0.95, 0.45 + 0.5 * intensity);
    ctx.beginPath();
    ctx.moveTo(-4, -hw);
    ctx.lineTo(-4 - len, 0);
    ctx.lineTo(-4, hw);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = innerCol;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.moveTo(-4, -hw * 0.48);
    ctx.lineTo(-4 - len * 0.62, 0);
    ctx.lineTo(-4, hw * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // バーニアノズル外殻
  drawPlate(
    ctx,
    [
      [4, -5.5],
      [-5, -7.2],
      [-7.5, -5],
      [-7.5, 5],
      [-5, 7.2],
      [4, 5.5],
    ],
    '#141b29',
    '#647b9e',
    1.5
  );
  // ノズル内リング
  ctx.fillStyle = '#070a12';
  ctx.fillRect(-7, -4.5, 3, 9);
  ctx.restore();
}

function drawVentGrille(ctx, x, y, w, h, slats, glowCol, glowAlpha) {
  ctx.save();
  ctx.fillStyle = '#070a12';
  ctx.strokeStyle = 'rgba(148, 178, 214, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.fillRect(x, y, w, h);
  if (glowAlpha > 0.04) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glowCol;
    ctx.globalAlpha = Math.min(0.9, glowAlpha);
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.restore();
  }
  ctx.fillStyle = '#1b2638';
  const gap = w / (slats + 1);
  for (let i = 1; i <= slats; i++) {
    ctx.fillRect(x + gap * i - 1.1, y, 2.2, h);
  }
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawHydraulicStrut(ctx, x1, y1, x2, y2, width = 5, sleeveCol = '#2a374d', rodCol = '#94a3b8') {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);
  // 内側ピストンロッド
  ctx.fillStyle = rodCol;
  ctx.fillRect(0, -width * 0.28, len, width * 0.56);
  // 外側シリンダー
  ctx.fillStyle = sleeveCol;
  ctx.strokeStyle = 'rgba(200, 222, 248, 0.32)';
  ctx.lineWidth = 1;
  ctx.fillRect(len * 0.14, -width * 0.52, len * 0.52, width * 1.04);
  ctx.strokeRect(len * 0.14, -width * 0.52, len * 0.52, width * 1.04);
  // 角張った六角関節ボルト
  ctx.fillStyle = '#475569';
  drawPolygon(ctx, 0, 0, width * 0.58, 6, Math.PI / 6);
  ctx.fill();
  drawPolygon(ctx, len, 0, width * 0.58, 6, Math.PI / 6);
  ctx.fill();
  ctx.restore();
}

function drawSensorVisor(ctx, x, y, len, halfH, color, flash = false) {
  ctx.save();
  ctx.translate(x, y);
  // バイザー凹みハウジング
  drawPlate(
    ctx,
    [
      [len * 0.55, 0],
      [-len * 0.35, -halfH * 1.25],
      [-len * 0.65, -halfH * 0.72],
      [-len * 0.22, 0],
      [-len * 0.65, halfH * 0.72],
      [-len * 0.35, halfH * 1.25],
    ],
    '#070b14',
    'rgba(180,210,245,0.45)',
    1.2
  );
  // 発光光学スリット
  drawPlate(
    ctx,
    [
      [len * 0.38, 0],
      [-len * 0.24, -halfH * 0.85],
      [-len * 0.44, -halfH * 0.45],
      [-len * 0.08, 0],
      [-len * 0.44, halfH * 0.45],
      [-len * 0.24, halfH * 0.85],
    ],
    flash ? '#ffffff' : color,
    null,
    0
  );
  // 鋭角ハイライトスリット
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  const hs = Math.max(2.2, halfH * 0.24);
  drawPlate(
    ctx,
    [
      [len * 0.16, -halfH * 0.16],
      [len * 0.04, -halfH * 0.16 - hs * 0.6],
      [-len * 0.04, -halfH * 0.16],
      [len * 0.04, -halfH * 0.16 + hs * 0.6],
    ],
    'rgba(255,255,255,0.88)',
    null,
    0
  );
  ctx.restore();
}

function drawReactorCore(ctx, x, y, r, outerCol, innerCol, time, heat = 0.6) {
  ctx.save();
  ctx.translate(x, y);
  // 外装八角ハウジング
  ctx.fillStyle = '#090e18';
  ctx.strokeStyle = '#475e80';
  ctx.lineWidth = 2;
  drawPolygon(ctx, 0, 0, r + 4, 8, Math.PI / 8);
  ctx.fill();
  ctx.stroke();

  // 回転六角ジンバルフレーム
  ctx.save();
  ctx.rotate(time * 2.2);
  ctx.strokeStyle = outerCol;
  ctx.lineWidth = 2;
  drawPolygon(ctx, 0, 0, r + 0.8, 6, 0);
  ctx.stroke();
  ctx.restore();

  // 発光角型炉心（八角外核＋菱形白熱コア）
  const pulse = 0.82 + 0.18 * Math.sin(time * 10);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = outerCol;
  ctx.globalAlpha = Math.min(0.95, (0.45 + 0.45 * heat) * pulse);
  drawPolygon(ctx, 0, 0, r * 0.92, 8, Math.PI / 8);
  ctx.fill();
  ctx.fillStyle = innerCol;
  ctx.globalAlpha = 0.96;
  drawPolygon(ctx, 0, 0, r * (0.5 + 0.1 * pulse), 4, 0);
  ctx.fill();
  ctx.restore();

  // 拘束クロスストラット（メカ感の決め手）
  ctx.strokeStyle = 'rgba(18, 28, 46, 0.85)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r * 0.52), Math.sin(a) * (r * 0.52));
    ctx.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4));
    ctx.stroke();
  }
  ctx.restore();
}

function drawParryGlint(ctx, t, scale = 1) {
  const size = (38 + t * 34) * scale;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.95;
  // 鋭利な4芒クロスブレード閃光
  const w = 5.5 * scale;
  ctx.fillStyle = '#fff3b0';
  drawPlate(ctx, [[size, 0], [w, -w], [0, -size], [-w, -w], [-size, 0], [-w, w], [0, size], [w, w]], '#fff3b0', null, 0);

  const dSize = size * 0.58;
  ctx.strokeStyle = '#ffe066';
  ctx.lineWidth = 2.6 * scale;
  ctx.beginPath();
  ctx.moveTo(-dSize, -dSize);
  ctx.lineTo(dSize, dSize);
  ctx.moveTo(dSize, -dSize);
  ctx.lineTo(-dSize, dSize);
  ctx.stroke();

  // 中央ダイヤ閃光核
  const cr = (13 + t * 7) * scale;
  drawPolygon(ctx, 0, 0, cr, 4, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawDamagedSparks(ctx, r, hpRatio, isBroken, time) {
  if (!isBroken && hpRatio > 0.42) return;
  const count = isBroken ? 4 : 2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const phase = (time * (3.8 + i * 1.3) + i * 2.17) % 1;
    if (phase > 0.35) continue;
    const a = i * 1.9 + Math.floor(time * 5 + i) * 1.1;
    const dist = r * (0.45 + 0.35 * ((i * 37) % 10) / 10);
    const sx = Math.cos(a) * dist;
    const sy = Math.sin(a) * dist;
    const sz = (1 - phase / 0.35) * 9;
    ctx.strokeStyle = isBroken ? '#ffe066' : '#ff9f43';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx - sz, sy - sz * 0.4);
    ctx.lineTo(sx, sy);
    ctx.lineTo(sx + sz * 0.7, sy + sz * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawUnifiedBreakAura(ctx, r, breakTimer, effDur, multVal) {
  const ratio = Math.max(0, Math.min(1, breakTimer / Math.max(0.1, effDur)));
  const pulse = 0.65 + 0.35 * Math.sin(breakTimer * 18);
  const rad = r + 16;
  const sides = 8;
  ctx.save();
  // 背景八角ブレイクフレーム
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.22)';
  ctx.lineWidth = 5.5;
  drawPolygon(ctx, 0, 0, rad, sides, -Math.PI / 2);
  ctx.stroke();

  // 残り時間に応じた八角折れ線プログレス
  const totalSegs = sides * ratio;
  if (totalSegs > 0.01) {
    ctx.strokeStyle = `rgba(255, 224, 102, ${0.75 + 0.25 * pulse})`;
    ctx.lineWidth = 5.5;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    const full = Math.floor(totalSegs);
    const frac = totalSegs - full;
    for (let i = 0; i <= full; i++) {
      const a = -Math.PI / 2 + (i / sides) * Math.PI * 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (frac > 0.001 && full < sides) {
      const a0 = -Math.PI / 2 + (full / sides) * Math.PI * 2;
      const a1 = -Math.PI / 2 + ((full + 1) / sides) * Math.PI * 2;
      const x0 = Math.cos(a0) * rad;
      const y0 = Math.sin(a0) * rad;
      const x1 = Math.cos(a1) * rad;
      const y1 = Math.sin(a1) * rad;
      ctx.lineTo(x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac);
    }
    ctx.stroke();
  }

  ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.fillText(multVal ? `BREAK x${multVal.toFixed(2)}` : 'BREAK!!', 0, -r - 24);
  ctx.restore();
}

// ============================================================
// BOSS 1 (M2): TEST SENTINEL — 高機動戦術ヴァンガード・メカ
// ============================================================
function drawSentinelChassis(ctx, opts) {
  const { r, bodyFill, bodyStroke, coreColor, isHit, isBroken, isShot, isDash, time, hpRatio } = opts;
  const darkFrame = isHit ? '#e2e8f0' : '#120b14';
  const plateMid = isHit ? '#ffffff' : isBroken ? '#403112' : bodyFill;
  const plateHi = isHit ? '#ffffff' : isBroken ? '#5a451a' : '#3a2034';
  const edgeCol = isHit ? '#ffe066' : bodyStroke;

  // 後部ツイン・バーニアスラスター
  const thrust = isDash ? 1.0 : 0.4;
  drawThruster(ctx, -r * 0.88, -r * 0.34, 0, 1.05, thrust, '#ff5e7e', '#fff0a6', time);
  drawThruster(ctx, -r * 0.88, r * 0.34, 0, 1.05, thrust, '#ff5e7e', '#fff0a6', time);

  // ダーク内部フレーム（8角ベース）
  const framePts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rad = i % 2 === 0 ? r * 0.95 : r * 0.88;
    framePts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  drawPlate(ctx, framePts, darkFrame, edgeCol, 2.6);

  // 左右大型ショルダー・ポールドロン装甲（後退角）
  for (const s of [-1, 1]) {
    drawHydraulicStrut(ctx, -4, s * r * 0.38, -10, s * r * 0.72, 4.5);
    drawPlate(
      ctx,
      [
        [r * 0.42, s * r * 0.44],
        [r * 0.16, s * r * 0.94],
        [-r * 0.56, s * r * 0.96],
        [-r * 0.86, s * r * 0.54],
        [-r * 0.54, s * r * 0.34],
      ],
      plateMid,
      edgeCol,
      2.4
    );
    // 肩装甲のサブパネル＆スリット
    drawPlate(
      ctx,
      [
        [r * 0.2, s * r * 0.56],
        [-r * 0.4, s * r * 0.82],
        [-r * 0.62, s * r * 0.56],
        [-r * 0.22, s * r * 0.42],
      ],
      plateHi,
      'rgba(255,255,255,0.2)',
      1.1
    );
    drawVentGrille(ctx, -r * 0.48, s > 0 ? r * 0.58 : -r * 0.74, 16, 8, 3, coreColor, isDash ? 0.75 : 0.28);
    drawRivets(ctx, [[r * 0.1, s * r * 0.82], [-r * 0.46, s * r * 0.84]], 1.7);
  }

  // 背部左：プラズマライフル砲塔
  ctx.save();
  ctx.translate(r * 0.18, -r * 0.42);
  drawPlate(
    ctx,
    [
      [-14, -6],
      [r * 0.72, -4.5],
      [r * 0.78, -2],
      [r * 0.78, 2],
      [r * 0.72, 4.5],
      [-14, 6],
    ],
    isHit ? '#ffffff' : '#1d1424',
    isShot ? '#ff2a4b' : '#8da2c0',
    1.8
  );
  drawSeam(ctx, -4, 0, r * 0.68, 0, isShot ? '#ff5e7e' : 'rgba(255,94,126,0.45)', 2);
  ctx.restore();

  // 右腕：エネルギーブレード発振ユニット
  ctx.save();
  ctx.translate(r * 0.18, r * 0.44);
  drawPlate(
    ctx,
    [
      [-12, -6],
      [r * 0.56, -6],
      [r * 0.66, 0],
      [r * 0.56, 6],
      [-12, 6],
    ],
    isHit ? '#ffffff' : '#261420',
    edgeCol,
    1.8
  );
  ctx.fillStyle = coreColor;
  ctx.fillRect(r * 0.44, -2.5, 9, 5);
  ctx.restore();

  // 中央コア装甲カウル（前傾ノーズ）
  drawPlate(
    ctx,
    [
      [r * 1.08, 0],
      [r * 0.55, -r * 0.46],
      [-r * 0.55, -r * 0.44],
      [-r * 0.78, 0],
      [-r * 0.55, r * 0.44],
      [r * 0.55, r * 0.46],
    ],
    plateHi,
    edgeCol,
    2.6
  );
  // パネルライン＆コーション
  drawSeam(ctx, r * 0.45, -r * 0.42, -r * 0.25, -r * 0.25);
  drawSeam(ctx, r * 0.45, r * 0.42, -r * 0.25, r * 0.25);
  drawSeam(ctx, -r * 0.25, -r * 0.25, -r * 0.25, r * 0.25);
  drawCautionStrip(ctx, -r * 0.64, -10, 8, 20, '#ff5e7e', '#140c14');

  // 前方光学センサーバイザー
  drawSensorVisor(ctx, r * 0.66, 0, 22, 11, coreColor, isHit);

  // 中央拘束リアクターコア
  drawReactorCore(ctx, -2, 0, 12.5, coreColor, '#fff5f7', time, isShot || isDash ? 0.95 : 0.6);

  drawDamagedSparks(ctx, r, hpRatio, isBroken, time);
}

// ============================================================
// BOSS 2 (M3): MISSILE MAN — 重装ミサイル強襲メカ
// ============================================================
function drawMissileManChassis(ctx, opts) {
  const { r, bodyFill, bodyStroke, coreColor, isHit, isBroken, isMissileActive, isDash, time, hpRatio } = opts;
  const darkFrame = isHit ? '#e2e8f0' : '#160f0a';
  const plateMid = isHit ? '#ffffff' : isBroken ? '#463410' : bodyFill;
  const plateHi = isHit ? '#ffffff' : isBroken ? '#5e4618' : '#3d2a1c';
  const edgeCol = isHit ? '#ffe066' : bodyStroke;

  // 後部ヘビーブースター×2（太いベル型）
  const thrust = isDash ? 1.15 : 0.5;
  drawThruster(ctx, -r * 0.88, -r * 0.36, 0, 1.35, thrust, '#ff8c1a', '#fff4b8', time);
  drawThruster(ctx, -r * 0.88, r * 0.36, 0, 1.35, thrust, '#ff8c1a', '#fff4b8', time);

  // 左右油圧ストラット＋6連重装ミサイルポッド
  const podBorder = isHit ? '#ffe066' : isMissileActive ? '#ffe066' : '#e07a1f';
  const podFill = isHit ? '#ffffff' : isMissileActive ? '#4d2508' : '#1c120b';
  for (const s of [-1, 1]) {
    drawHydraulicStrut(ctx, -8, s * r * 0.42, -10, s * r * 0.88, 6, '#3b281a', '#cbd5e1');
    drawHydraulicStrut(ctx, 8, s * r * 0.42, 6, s * r * 0.84, 4.5, '#3b281a', '#94a3b8');

    ctx.save();
    ctx.translate(-4, s * r * 0.94);
    // ポッド装甲ケース（面取り）
    drawPlate(
      ctx,
      [
        [24, -12],
        [28, -7],
        [28, 7],
        [24, 12],
        [-22, 14],
        [-26, 8],
        [-26, -8],
        [-22, -14],
      ],
      podFill,
      podBorder,
      isMissileActive ? 2.8 : 2.2
    );
    // コーション帯
    drawCautionStrip(ctx, -23, -10, 6, 20, '#f59e0b', '#17100a');
    // 6連角型ミサイルサイロ（2行×3列）
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const cx = -10 + col * 11;
        const cy = (row === 0 ? -5 : 5);
        ctx.fillStyle = '#090604';
        ctx.fillRect(cx - 4.2, cy - 3.8, 8.4, 7.6);
        const lit = isMissileActive && ((Math.floor(time * 18) + col + row) % 3 === 0);
        ctx.fillStyle = lit ? '#ffffff' : isMissileActive ? '#ffe066' : '#ff6b1a';
        const hs = lit ? 5.6 : 4.2;
        ctx.fillRect(cx - hs * 0.5, cy - hs * 0.5, hs, hs);
      }
    }
    drawRivets(ctx, [[22, -9], [22, 9], [-20, -11], [-20, 11]], 1.5);
    ctx.restore();
  }

  // 重装甲六角アンダーフレーム
  const hexPts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rad = i === 0 || i === 3 ? r * 1.02 : r * 0.9;
    hexPts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  drawPlate(ctx, hexPts, darkFrame, edgeCol, 3);

  // 分割胸部装甲プレート（左右）
  for (const s of [-1, 1]) {
    drawPlate(
      ctx,
      [
        [r * 0.92, s * 6],
        [r * 0.45, s * r * 0.72],
        [-r * 0.45, s * r * 0.72],
        [-r * 0.82, s * r * 0.3],
        [-r * 0.5, s * 6],
      ],
      plateMid,
      'rgba(255, 179, 71, 0.55)',
      1.8
    );
    drawVentGrille(ctx, -r * 0.42, s > 0 ? r * 0.34 : -r * 0.52, 22, 9, 4, '#ff8c1a', isMissileActive ? 0.8 : 0.25);
  }

  // 中央ヘビー装甲キャノピー＋ブレード発振ガード
  drawPlate(
    ctx,
    [
      [r * 1.06, 0],
      [r * 0.64, -r * 0.36],
      [-r * 0.62, -r * 0.34],
      [-r * 0.86, 0],
      [-r * 0.62, r * 0.34],
      [r * 0.64, r * 0.36],
    ],
    plateHi,
    edgeCol,
    2.4
  );
  drawCautionStrip(ctx, -r * 0.68, -11, 9, 22, '#fbbf24', '#1a1108');
  drawRivets(ctx, [[r * 0.5, -r * 0.28], [r * 0.5, r * 0.28], [-r * 0.45, -r * 0.26], [-r * 0.45, r * 0.26]], 1.8);

  // 前方重装モノアイ・バイザー
  drawSensorVisor(ctx, r * 0.66, 0, 20, 10, coreColor, isHit);
  // 中央リアクターコア
  drawReactorCore(ctx, -2, 0, 13, coreColor, '#fff8e1', time, isMissileActive || isDash ? 0.95 : 0.6);

  drawDamagedSparks(ctx, r, hpRatio, isBroken, time);
}

// ============================================================
// BOSS 3 (M5): HEATER — 工業炉心・熱ビームジャガーノート
// ============================================================
function drawHeaterChassis(ctx, opts) {
  const { r, isHit, isBroken, isBeamCharge, isBeamFire, isMissiles, chargeRatio, time, hpRatio } = opts;
  const darkFrame = isHit ? '#e2e8f0' : '#180a08';
  const plateMid = isHit ? '#ffffff' : isBroken ? '#4a3512' : '#2d1410';
  const plateHi = isHit ? '#ffffff' : isBroken ? '#624719' : '#451d14';
  const edgeCol = isHit ? '#ffe066' : isBroken ? '#ffe066' : '#ff5a1f';
  const heatLevel = isBeamFire ? 1.0 : isBeamCharge ? 0.45 + 0.55 * chargeRatio : 0.35;

  // 後部姿勢制御スラスター×3
  drawThruster(ctx, -r * 0.92, 0, 0, 1.15, 0.55, '#ff5a1f', '#fff3b0', time);
  drawThruster(ctx, -r * 0.72, -r * 0.64, -0.35, 0.85, 0.4, '#ff8a3d', '#fff3b0', time);
  drawThruster(ctx, -r * 0.72, r * 0.64, 0.35, 0.85, 0.4, '#ff8a3d', '#fff3b0', time);

  // 回転ジャイロ放熱フィン×6（ブラケット付き）
  const finSpin = time * (isBeamFire ? 3.2 : isBeamCharge ? 2.0 : 0.85);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + finSpin;
    ctx.save();
    ctx.rotate(a);
    drawPlate(
      ctx,
      [
        [r - 8, -7],
        [r + 10, -5],
        [r + 12, 0],
        [r + 10, 5],
        [r - 8, 7],
      ],
      isHit ? '#ffffff' : '#2b130e',
      edgeCol,
      1.6
    );
    ctx.fillStyle = isBeamFire || isBeamCharge ? '#ffe066' : '#ff8a3d';
    ctx.fillRect(r - 3, -2.6, 11, 5.2);
    ctx.restore();
  }

  // 側面マイクロミサイルハッチ×2
  for (const s of [-1, 1]) {
    drawPlate(
      ctx,
      [
        [14, s * (r * 0.72)],
        [18, s * (r * 1.02)],
        [-14, s * (r * 1.02)],
        [-18, s * (r * 0.72)],
      ],
      isHit ? '#ffffff' : '#24100c',
      isMissiles ? '#ffe066' : '#d96b27',
      1.8
    );
    for (const ox of [-8, 0, 8]) {
      ctx.fillStyle = isMissiles ? '#fff3b0' : '#ff7b3b';
      ctx.fillRect(ox - 2.5, s * (r * 0.88) - 2.5, 5, 5);
    }
  }

  // 主円筒リアクター外殻（8角面取り）
  const hullPts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    hullPts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  drawPlate(ctx, hullPts, darkFrame, edgeCol, 3.2);

  // 4象限装甲カウリング＋放熱ルーバー
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.save();
    ctx.rotate(a);
    drawPlate(
      ctx,
      [
        [r * 0.44, -14],
        [r * 0.88, -11],
        [r * 0.88, 11],
        [r * 0.44, 14],
      ],
      plateMid,
      'rgba(255, 160, 80, 0.5)',
      1.5
    );
    drawVentGrille(ctx, r * 0.52, -7, 15, 14, 3, '#ff9f43', heatLevel * 0.9);
    ctx.restore();
  }

  // 前方大型スプリット式デュアルレール熱ビーム砲（チャージ＆照射中に上下に開いて白熱！）
  const spread = isBeamFire ? 9 : isBeamCharge ? 2 + 7 * chargeRatio : 0;
  // 内側エネルギーバレル（白熱コア）
  ctx.fillStyle = '#0d0605';
  ctx.fillRect(10, -10 - spread * 0.5, r + 6, 20 + spread);
  if (isBeamCharge || isBeamFire) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = isBeamFire ? '#fff5c0' : '#ff8a3d';
    ctx.globalAlpha = isBeamFire ? 0.95 : 0.4 + 0.55 * chargeRatio;
    ctx.fillRect(14, -6 - spread * 0.35, r + 4, 12 + spread * 0.7);
    ctx.restore();
  }
  // 上下スライド装甲レール
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(0, s * spread);
    drawPlate(
      ctx,
      [
        [8, s * 6],
        [r + 16, s * 6],
        [r + 20, s * 13],
        [r + 12, s * 20],
        [4, s * 20],
      ],
      plateHi,
      isBeamFire ? '#fff3b0' : '#ffe066',
      2.2
    );
    drawCautionStrip(ctx, 12, s > 0 ? 11 : -17, 18, 6, '#fbbf24', '#1a0b08');
    drawRivets(ctx, [[r + 8, s * 13], [36, s * 13]], 1.6);
    ctx.restore();
  }

  // 中央ケージ炉心コア
  drawReactorCore(ctx, -4, 0, 17, '#ff7b24', '#fff7d6', time, heatLevel);
  drawDamagedSparks(ctx, r, hpRatio, isBroken, time);
}

// ============================================================
// BOSS 4 (M6): STEEL — 高機動白銀ナイトブレード・メカ
// ============================================================
function drawSteelChassis(ctx, opts) {
  const { r, isHit, isBroken, state, phase, phaseTimer, phaseDuration, swingDir, isDashing, time, hpRatio } = opts;
  const darkFrame = isHit ? '#f1f5f9' : '#0f172a';
  const plateMid = isHit ? '#ffffff' : isBroken ? '#4d3b14' : '#1e293b';
  const plateSilver = isHit ? '#ffffff' : isBroken ? '#785a1c' : '#cbd5e1';
  const edgeCol = isHit ? '#ffe066' : isBroken ? '#ffe066' : '#e2e8f0';
  const accent = isHit ? '#ffffff' : '#38bdf8';

  // 後部高速ツインバーニア
  const thrust = isDashing || phase === 'approach' || phase === 'retreat' ? 1.2 : 0.45;
  drawThruster(ctx, -r * 0.85, -11, -0.08, 1.0, thrust, '#38bdf8', '#ffffff', time);
  drawThruster(ctx, -r * 0.85, 11, 0.08, 1.0, thrust, '#38bdf8', '#ffffff', time);

  // 可変スウィープ・ウイングバインダー（左右）＋背部召喚剣パイロン
  for (const s of [-1, 1]) {
    drawHydraulicStrut(ctx, -4, s * 14, -14, s * 28, 3.8, '#334155', '#e2e8f0');
    drawPlate(
      ctx,
      [
        [r * 0.25, s * r * 0.42],
        [-r * 0.35, s * r * 1.12],
        [-r * 1.05, s * r * 0.92],
        [-r * 0.62, s * r * 0.35],
      ],
      plateMid,
      edgeCol,
      2
    );
    // ウイング白銀エッジ
    drawPlate(
      ctx,
      [
        [r * 0.14, s * r * 0.48],
        [-r * 0.36, s * r * 1.02],
        [-r * 0.56, s * r * 0.92],
        [-r * 0.18, s * r * 0.44],
      ],
      plateSilver,
      null,
      0
    );
    // 背部ドローン剣ラック発光スリット
    ctx.fillStyle = accent;
    ctx.fillRect(-r * 0.72, s > 0 ? r * 0.52 : -r * 0.62, 16, 3.2);
  }

  // 可動右腕＆高周波メカブレード（振りかぶり・斬撃に連動！）
  const isWindup = (state === 'combo4' || state === 'single_slash') && phase === 'telegraph';
  const isActive = (state === 'combo4' || state === 'single_slash') && phase === 'active';
  const prog = phaseDuration > 0 ? 1 - Math.max(0, phaseTimer) / phaseDuration : 0;
  let armAngle = 0.22;
  if (isWindup) {
    armAngle = -swingDir * (0.9 + 0.55 * prog);
  } else if (isActive) {
    armAngle = swingDir * (-1.2 + 2.4 * prog);
  }
  ctx.save();
  ctx.translate(4, 16);
  ctx.rotate(armAngle);
  // 肩ポールドロン＋前腕
  drawPlate(ctx, [[-8, -7], [16, -6], [20, 0], [16, 6], [-8, 7]], plateMid, edgeCol, 1.8);
  // 鍔（ガード）
  drawPlate(ctx, [[16, -11], [23, -11], [23, 11], [16, 11]], plateSilver, '#334155', 1.4);
  // 高周波ブレード刀身
  drawPlate(
    ctx,
    [
      [23, -4.5],
      [r + 44, -2.2],
      [r + 54, 0],
      [r + 44, 2.2],
      [23, 4.5],
    ],
    isWindup && phaseTimer <= 0.14 ? '#fff3b0' : '#93c5fd',
    '#ffffff',
    1.6
  );
  drawSeam(ctx, 26, 0, r + 42, 0, '#ffffff', 1.6);
  ctx.restore();

  // 左腕スタビライザー・シース
  drawPlate(
    ctx,
    [
      [24, -14],
      [34, -22],
      [-12, -26],
      [-18, -16],
    ],
    plateMid,
    edgeCol,
    1.8
  );

  // シャープな白銀ナイト装甲胴体
  drawPlate(
    ctx,
    [
      [r * 1.18, 0],
      [r * 0.42, -r * 0.56],
      [-r * 0.52, -r * 0.54],
      [-r * 0.88, 0],
      [-r * 0.52, r * 0.54],
      [r * 0.42, r * 0.56],
    ],
    darkFrame,
    edgeCol,
    2.6
  );
  drawPlate(
    ctx,
    [
      [r * 1.02, 0],
      [r * 0.3, -r * 0.38],
      [-r * 0.45, -r * 0.3],
      [-r * 0.62, 0],
      [-r * 0.45, r * 0.3],
      [r * 0.3, r * 0.38],
    ],
    plateMid,
    plateSilver,
    1.6
  );
  // 白銀チェストクレスト
  drawPlate(ctx, [[r * 0.48, 0], [4, -10], [-14, 0], [4, 10]], plateSilver, '#475569', 1.2);

  // 鋭利なナイト・バイザー＆コア
  drawSensorVisor(ctx, r * 0.62, 0, 20, 9, accent, isHit);
  drawReactorCore(ctx, -6, 0, 9.5, accent, '#ffffff', time, isWindup || isActive ? 1.0 : 0.65);

  drawDamagedSparks(ctx, r, hpRatio, isBroken, time);
}

// ============================================================
// BOSS 5 (M8): TWIN // ALPHA (前進翼ビーム) & BETA (後退翼ブレード)
// ============================================================
function drawTwinChassis(ctx, opts) {
  const { r, unitId, unitColor, isHit, isBroken, isDashing, isBeam, isMelee, time, hpRatio } = opts;
  const isAlpha = unitId === 'A';
  const darkFrame = isHit ? '#e2e8f0' : '#0b1222';
  const plateMid = isHit ? '#ffffff' : isBroken ? '#4a3814' : '#15223b';
  const edgeCol = isHit ? '#ffe066' : isBroken ? '#ffe066' : unitColor;
  const thrust = isDashing ? 1.45 : 0.55;

  // ツインアフターバーナー
  drawThruster(ctx, -r * 0.78, -9, 0, 0.9, thrust, unitColor, '#ffffff', time);
  drawThruster(ctx, -r * 0.78, 9, 0, 0.9, thrust, unitColor, '#ffffff', time);

  if (isAlpha) {
    // ALPHA: 前進翼インターセプター＋ツインビームプロング
    for (const s of [-1, 1]) {
      drawPlate(
        ctx,
        [
          [r * 0.75, s * r * 0.95],
          [r * 0.2, s * r * 0.98],
          [-r * 0.72, s * r * 0.48],
          [-r * 0.42, s * r * 0.24],
          [r * 0.32, s * r * 0.66],
        ],
        plateMid,
        edgeCol,
        2.0
      );
      // 翼端ビームエミッター
      ctx.fillStyle = isBeam ? '#ffffff' : unitColor;
      ctx.fillRect(r * 0.48, s > 0 ? r * 0.84 : -r * 0.94, 12, 3.6);
      drawSeam(ctx, -r * 0.4, s * r * 0.38, r * 0.4, s * r * 0.82, 'rgba(255,255,255,0.28)', 1.1);
    }
  } else {
    // BETA: 後退ツインブレード翼＋エッジエミッター
    for (const s of [-1, 1]) {
      drawPlate(
        ctx,
        [
          [r * 0.48, s * r * 0.3],
          [-r * 0.15, s * r * 1.05],
          [-r * 1.02, s * r * 0.96],
          [-r * 0.58, s * r * 0.46],
          [-r * 0.74, s * r * 0.24],
        ],
        plateMid,
        edgeCol,
        2.0
      );
      // 翼前縁プラズマエッジ
      drawSeam(ctx, r * 0.42, s * r * 0.34, -r * 0.15, s * r * 1.0, isMelee ? '#ffffff' : unitColor, 2.5);
    }
  }

  // 中央フューゼラージュ（流線型機首）
  drawPlate(
    ctx,
    [
      [r * 1.2, 0],
      [r * 0.35, -r * 0.45],
      [-r * 0.62, -r * 0.38],
      [-r * 0.82, 0],
      [-r * 0.62, r * 0.38],
      [r * 0.35, r * 0.45],
    ],
    darkFrame,
    edgeCol,
    2.4
  );
  drawPlate(
    ctx,
    [
      [r * 0.88, 0],
      [r * 0.18, -r * 0.28],
      [-r * 0.48, -r * 0.22],
      [-r * 0.48, r * 0.22],
      [r * 0.18, r * 0.28],
    ],
    plateMid,
    'rgba(255,255,255,0.22)',
    1.1
  );

  // バイザー（Alpha単眼スリット / Beta複眼）
  if (isAlpha) {
    drawSensorVisor(ctx, r * 0.54, 0, 16, 7.5, unitColor, isHit);
  } else {
    drawSensorVisor(ctx, r * 0.56, -5.5, 11, 4.2, unitColor, isHit);
    drawSensorVisor(ctx, r * 0.56, 5.5, 11, 4.2, unitColor, isHit);
  }

  drawReactorCore(ctx, -4, 0, 8.5, unitColor, '#ffffff', time, isDashing || isBeam ? 1.0 : 0.65);
  drawDamagedSparks(ctx, r, hpRatio, isBroken, time);
}

// ============================================================
// BOSS 6 (M10): COMPRESSOR — 高速電磁ディスラプター・機雷敷設メカ
// ============================================================
function drawCompressorChassis(ctx, opts) {
  const { r, isHit, isBroken, time, hpRatio } = opts;
  const darkFrame = isHit ? '#e2e8f0' : '#091220';
  const plateMid = isHit ? '#ffffff' : isBroken ? '#4a3814' : '#112238';
  const edgeCol = isHit ? '#ffe066' : isBroken ? '#ffe066' : '#22d3ee';
  const coilCol = isHit ? '#ffffff' : '#a855f7';

  // 後部ベクタースラスター×2＋機雷投下ベイ
  drawThruster(ctx, -r * 0.84, -r * 0.42, -0.1, 1.05, 0.8, '#22d3ee', '#ffffff', time);
  drawThruster(ctx, -r * 0.84, r * 0.42, 0.1, 1.05, 0.8, '#22d3ee', '#ffffff', time);
  // 中央機雷投下シュート
  drawPlate(ctx, [[-r * 0.55, -10], [-r * 1.04, -8], [-r * 1.04, 8], [-r * 0.55, 10]], '#160f28', coilCol, 1.8);
  ctx.fillStyle = `rgba(168, 85, 247, ${0.45 + 0.45 * Math.sin(time * 9)})`;
  ctx.fillRect(-r * 0.98, -5, 10, 10);

  // 左右武装ナセル（左：5連レールライフル / 右：4連ミサイルポッド）
  // 左ナセル（レールライフル）
  drawHydraulicStrut(ctx, 0, -r * 0.5, 4, -r * 0.84, 4.5);
  drawPlate(ctx, [[-18, -r * 0.72], [r * 0.78, -r * 0.72], [r * 0.88, -r * 0.86], [-18, -r * 0.98]], plateMid, edgeCol, 1.8);
  drawSeam(ctx, -4, -r * 0.85, r * 0.82, -r * 0.85, '#38d9ff', 2);
  // 右ナセル（4連ミサイルラック）
  drawHydraulicStrut(ctx, 0, r * 0.5, 4, r * 0.84, 4.5);
  drawPlate(ctx, [[-18, r * 0.72], [r * 0.48, r * 0.72], [r * 0.48, r * 1.02], [-18, r * 1.02]], plateMid, '#f59e0b', 1.8);
  for (const ox of [-10, -2, 6, 14]) {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(ox - 2.4, r * 0.87 - 2.4, 4.8, 4.8);
  }

  // 六角主フレーム＋前方指向プロウ装甲
  const hexPts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rad = i === 0 ? r * 1.12 : r * 0.94;
    hexPts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  drawPlate(ctx, hexPts, darkFrame, edgeCol, 2.8);

  // 露出テスラ・キャパシタコイル（回転八角フレーム＋角型パイロン）
  ctx.save();
  ctx.rotate(time * 3.6);
  ctx.strokeStyle = coilCol;
  ctx.lineWidth = 2.6;
  ctx.setLineDash([9, 7]);
  drawPolygon(ctx, 0, 0, r * 0.68, 8, Math.PI / 8);
  ctx.stroke();
  ctx.setLineDash([]);
  // 4基の角型テスラパイロン
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const px = Math.cos(a) * (r * 0.68);
    const py = Math.sin(a) * (r * 0.68);
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    drawPolygon(ctx, px, py, 5.8, 4, a);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 前方センサープロウ
  drawPlate(
    ctx,
    [
      [r * 1.1, 0],
      [r * 0.45, -r * 0.44],
      [r * 0.08, -r * 0.34],
      [r * 0.08, r * 0.34],
      [r * 0.45, r * 0.44],
    ],
    plateMid,
    edgeCol,
    2.0
  );
  drawSensorVisor(ctx, r * 0.64, 0, 18, 9, '#38d9ff', isHit);

  // 中央電磁リアクターコア
  drawReactorCore(ctx, -2, 0, 12.5, '#38d9ff', '#f3e8ff', time, 0.85);
  drawDamagedSparks(ctx, r, hpRatio, isBroken, time);
}

function drawCompressorMine(ctx, triggered, imminent, rem, time) {
  // 4本メカニカルクランプ付きパルスマイン
  ctx.save();
  ctx.rotate(time * (triggered ? 4.5 : 1.2));
  const rimCol = triggered ? '#ffe066' : '#22d3ee';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    drawPlate(ctx, [[10, -3], [17, -2], [17, 2], [10, 3]], '#1e293b', rimCol, 1.3);
    ctx.restore();
  }
  const hex = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    hex.push([Math.cos(a) * 12.5, Math.sin(a) * 12.5]);
  }
  drawPlate(ctx, hex, '#0f172a', rimCol, 2.2);
  ctx.fillStyle = triggered ? '#ff4d5a' : '#a855f7';
  drawPolygon(ctx, 0, 0, 5.8, 4, 0);
  ctx.fill();
  ctx.restore();

  ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = imminent ? '#ffe066' : '#d8f6ff';
  ctx.fillText(`${Math.max(0, rem).toFixed(1)}s`, 0, -18);
}

// ============================================================
// BOSS 7 (M11): FINAL BOSS // SHOOTING STAR — 超大型機動要塞ドレッドノート
// ============================================================
function drawShootingStarChassis(ctx, opts) {
  const { r, isHit, isBroken, state, phase, time, hpRatio } = opts;
  const darkHull = isHit ? '#f8fafc' : '#13081d';
  const deckMid = isHit ? '#ffffff' : isBroken ? '#4a3512' : '#241036';
  const deckHi = isHit ? '#ffffff' : isBroken ? '#644818' : '#381952';
  const gold = isHit ? '#ffffff' : '#f59e0b';
  const goldBright = isHit ? '#ffffff' : '#ffe066';
  const crimson = isHit ? '#ffffff' : '#ff3b6b';
  const isCooling = state === 'cooldown_window';
  const isBeam = state === 'main1_seq' && (phase === 'beam_charge' || phase === 'beam_fire');
  const isMelee = state === 'main2_combo';

  // 後部大型スタビライザー翼＆メインスラスター×2
  drawThruster(ctx, -r * 0.96, -r * 0.34, 0, 1.55, isMelee ? 1.4 : 0.65, '#ff3b6b', '#ffe066', time);
  drawThruster(ctx, -r * 0.96, r * 0.34, 0, 1.55, isMelee ? 1.4 : 0.65, '#ff3b6b', '#ffe066', time);
  for (const s of [-1, 1]) {
    drawPlate(
      ctx,
      [
        [-r * 0.25, s * r * 0.72],
        [-r * 0.82, s * r * 1.12],
        [-r * 1.12, s * r * 0.82],
        [-r * 0.78, s * r * 0.42],
      ],
      deckMid,
      gold,
      2.4
    );
    drawSeam(ctx, -r * 0.42, s * r * 0.72, -r * 0.96, s * r * 0.94, crimson, 1.8);
  }

  // 主12角ドレッドノート外殻（段差装甲）
  const outerPts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.87;
    outerPts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  drawPlate(ctx, outerPts, darkHull, isBroken ? '#ffe066' : gold, 4);

  // 放射状バルクヘッド・パネルライン（12分割）
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    drawSeam(
      ctx,
      Math.cos(a) * (r * 0.46),
      Math.sin(a) * (r * 0.46),
      Math.cos(a) * (r * 0.88),
      Math.sin(a) * (r * 0.88),
      'rgba(245, 158, 11, 0.28)',
      1.6
    );
  }

  // 第2装甲デッキ（8角バルクヘッド）
  const midPts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    midPts.push([Math.cos(a) * (r * 0.72), Math.sin(a) * (r * 0.72)]);
  }
  drawPlate(ctx, midPts, deckMid, crimson, 2.6);

  // 放熱シャッター×4（COOLING中に大きく開いてシアン発光！）
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.save();
    ctx.rotate(a);
    drawVentGrille(
      ctx,
      r * 0.48,
      -13,
      24,
      26,
      4,
      isCooling ? '#5cf2ff' : '#ff3b6b',
      isCooling ? 0.95 : isBeam ? 0.8 : 0.3
    );
    ctx.restore();
  }

  // 4基の主十字大型ビーム砲塔（0°/90°/180°/270° — 4方向放射ビームと一致！）
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.save();
    ctx.rotate(a);
    // 砲塔基部
    drawPlate(
      ctx,
      [
        [r * 0.56, -14],
        [r * 0.86, -12],
        [r * 0.86, 12],
        [r * 0.56, 14],
      ],
      deckHi,
      goldBright,
      2.2
    );
    // 2連レールバレル
    for (const bs of [-1, 1]) {
      drawPlate(
        ctx,
        [
          [r * 0.74, bs * 4],
          [r * 1.08, bs * 4],
          [r * 1.12, bs * 9.5],
          [r * 0.74, bs * 10.5],
        ],
        '#2d1138',
        isBeam ? '#ffffff' : goldBright,
        1.8
      );
    }
    // 砲口コンデンサー発光
    ctx.fillStyle = isBeam ? '#ffffff' : goldBright;
    ctx.fillRect(r * 0.82, -3.5, r * 0.24, 7);
    drawRivets(ctx, [[r * 0.64, -9], [r * 0.64, 9]], 1.8);
    ctx.restore();
  }

  // 8基の中間ガトリング＆ミサイル火器ポッド
  for (let i = 0; i < 12; i++) {
    if (i % 3 === 0) continue;
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    drawPlate(
      ctx,
      [
        [r * 0.68, -8],
        [r * 0.96, -7],
        [r * 0.99, 0],
        [r * 0.96, 7],
        [r * 0.68, 8],
      ],
      '#2c123c',
      crimson,
      1.7
    );
    // 3連銃口
    ctx.fillStyle = '#ff6b8b';
    for (const my of [-4, 0, 4]) {
      ctx.fillRect(r * 0.92, my - 1.2, 6, 2.4);
    }
    ctx.restore();
  }

  // 左右大型近接セイバー発振アーム（main2_combo 時に発光拡張）
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * (isMelee ? 0.55 : 0.78));
    drawHydraulicStrut(ctx, r * 0.42, 0, r * 0.74, 0, 5.5, '#3b1548', '#fbbf24');
    drawPlate(
      ctx,
      [
        [r * 0.7, -8],
        [r * 1.06, -5],
        [r * 1.14, 0],
        [r * 1.06, 5],
        [r * 0.7, 8],
      ],
      '#3a1134',
      isMelee ? '#ffe066' : crimson,
      2.0
    );
    ctx.restore();
  }

  // 前方コマンドクレスト＆光学バイザー（正面方向の明示）
  drawPlate(
    ctx,
    [
      [r * 0.58, 0],
      [r * 0.34, -22],
      [r * 0.14, -14],
      [r * 0.14, 14],
      [r * 0.34, 22],
    ],
    deckHi,
    goldBright,
    2.2
  );
  drawSensorVisor(ctx, r * 0.42, 0, 18, 11, isCooling ? '#5cf2ff' : '#ffe066', isHit);

  // 二重逆回転八角ジンバルフレーム
  ctx.save();
  ctx.rotate(-time * 1.5);
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.78)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 8]);
  drawPolygon(ctx, 0, 0, r * 0.44, 8, Math.PI / 8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // 中央スターリアクター（拘束ケージ付き12芒星炉心）
  ctx.save();
  ctx.rotate(time * 1.8);
  const starPts = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sr = i % 2 === 0 ? 34 : 17;
    starPts.push([Math.cos(a) * sr, Math.sin(a) * sr]);
  }
  drawPlate(ctx, starPts, isCooling ? '#38d9ff' : '#ffe066', '#ffffff', 2.0);
  ctx.restore();
  drawReactorCore(ctx, 0, 0, 16, isCooling ? '#5cf2ff' : '#ff3b6b', '#ffffff', time, isBeam || isMelee ? 1.0 : 0.75);

  drawDamagedSparks(ctx, r, hpRatio, isBroken, time);
}

NS.mechaDraw = {
  drawPlate,
  drawSeam,
  drawRivets,
  drawCautionStrip,
  drawThruster,
  drawVentGrille,
  drawHydraulicStrut,
  drawSensorVisor,
  drawReactorCore,
  drawParryGlint,
  drawDamagedSparks,
  drawUnifiedBreakAura,
  drawSentinelChassis,
  drawMissileManChassis,
  drawHeaterChassis,
  drawSteelChassis,
  drawTwinChassis,
  drawCompressorChassis,
  drawCompressorMine,
  drawShootingStarChassis,
};
})(window.DanmakuProto = window.DanmakuProto || {});
