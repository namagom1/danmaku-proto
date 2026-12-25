(function (NS) {
'use strict';

// ============================================================
// エフェクト・画面揺れ・簡易シンセSE 設定定数
// ============================================================
const EFFECT_CONFIG = {
  // 画面揺れ（一旦オフ）
  shakeEnabled: false,
  shakeDecay: 28,
  shakeMaxOffset: 18,
  shakeParryMelee: 13,
  shakeParryBullet: 6.5,
  shakeGuard: 4,
  shakeGuardHeavy: 6,
  shakeGuardBreak: 12,
  shakeEnemyBreak: 16,
  shakeHitEnemy: 4.5,
  shakeHitEnemyBreak: 8,
  shakeHitPlayer: 11,

  // スパーク
  parryMeleeSparkCount: 28,
  parryBulletSparkCount: 16,
  guardSparkCount: 10,
  hitSparkCount: 12,
  breakSparkCount: 40,

  // 簡易シンセSE (Web Audio API)
  audioEnabled: true,
  masterVolume: 0.22,
  maxConcurrentVoices: 14, // 同時発音ボイス数上限（爆音・音割れ防止）
};

// ============================================================
// 簡易 Web Audio API シンセSE（外部ファイル不要・上限＆リミッター付き）
// ============================================================
class SynthAudio {
  constructor() {
    this.ctx = null;
    this.outputNode = null;
    this.enabled = EFFECT_CONFIG.audioEnabled;
    this.channelState = new Map();
    this.voiceEnds = [];
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        this.enabled = false;
        return;
      }
      this.ctx = new AudioCtx();
      // マスターバスにコンプレッサー（リミッター）を挟み、同時再生時の爆音・音割れを物理的に防止
      const masterGain = this.ctx.createGain();
      masterGain.gain.value = 1.0;
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 10;
        comp.ratio.value = 12;
        comp.attack.value = 0.002;
        comp.release.value = 0.12;
        masterGain.connect(comp);
        comp.connect(this.ctx.destination);
      } else {
        masterGain.connect(this.ctx.destination);
      }
      this.outputNode = masterGain;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _canPlay() {
    return this.enabled && this.ctx && this.ctx.state === 'running';
  }

  /**
   * カテゴリ別の最小再生間隔＆同時発音数上限チェック（ミサイル一斉着弾・多段ヒット等の爆音対策）
   */
  _acquireChannel(name, minInterval = 0.05, maxConcurrent = 2, duration = 0.15) {
    if (!this._canPlay()) return false;
    const now = this.ctx.currentTime;
    let st = this.channelState.get(name);
    if (!st) {
      st = { lastPlayedAt: -999, activeUntil: [] };
      this.channelState.set(name, st);
    }
    // 再生終了済みの枠を解放
    if (st.activeUntil.length > 0) {
      st.activeUntil = st.activeUntil.filter((t) => t > now);
    }
    if (now - st.lastPlayedAt < minInterval) {
      return false;
    }
    if (st.activeUntil.length >= maxConcurrent) {
      return false;
    }
    st.lastPlayedAt = now;
    st.activeUntil.push(now + duration);
    return true;
  }

  /**
   * 全体の同時発音ボイス数をチェック＆混雑時のゲイン減衰係数を返す
   */
  _acquireVoice(endTime) {
    if (!this._canPlay()) return 0;
    const now = this.ctx.currentTime;
    if (this.voiceEnds.length > 0) {
      this.voiceEnds = this.voiceEnds.filter((t) => t > now);
    }
    if (this.voiceEnds.length >= EFFECT_CONFIG.maxConcurrentVoices) {
      return 0;
    }
    this.voiceEnds.push(endTime);
    const active = this.voiceEnds.length;
    // 同時発音が増えるほど穏やかにゲインを抑えて音圧爆発を防止
    return active <= 3 ? 1 : 1 / Math.sqrt(active / 3);
  }

  _tone(type, freqStart, freqEnd, duration, gainPeak, delay = 0) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime + delay;
    const scale = this._acquireVoice(now + duration + 0.02);
    if (scale <= 0) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    const peak = Math.max(0.0002, gainPeak * EFFECT_CONFIG.masterVolume * scale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.outputNode || this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, gainPeak, filterFreq = 1800, filterType = 'bandpass', delay = 0) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime + delay;
    const scale = this._acquireVoice(now + duration + 0.02);
    if (scale <= 0) return;

    const sampleRate = this.ctx.sampleRate;
    const bufferSize = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    const peak = Math.max(0.0002, gainPeak * EFFECT_CONFIG.masterVolume * scale);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.outputNode || this.ctx.destination);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  playParryMelee() {
    if (!this._acquireChannel('parryMelee', 0.05, 2, 0.24)) return;
    // 鋭く澄んだ金属弾き音（倍音重ね）
    this._tone('triangle', 1280, 960, 0.22, 0.9);
    this._tone('sine', 2460, 1980, 0.28, 0.6);
    this._tone('square', 420, 160, 0.08, 0.42);
    this._noise(0.09, 0.5, 3400, 'highpass');
  }

  playParryBullet() {
    if (!this._acquireChannel('parryBullet', 0.045, 2, 0.16)) return;
    // スターウォーズ風の鋭い反射レーザー音
    this._tone('sawtooth', 980, 2200, 0.09, 0.52);
    this._tone('sine', 1960, 1180, 0.16, 0.6, 0.02);
    this._noise(0.05, 0.32, 4200, 'highpass');
  }

  playGuard(isHeavy) {
    if (!this._acquireChannel('guard', 0.05, 2, 0.11)) return;
    this._tone('triangle', isHeavy ? 240 : 320, 95, 0.11, isHeavy ? 0.75 : 0.55);
    this._noise(0.07, 0.36, 900, 'lowpass');
  }

  playGuardBreak() {
    if (!this._acquireChannel('guardBreak', 0.12, 1, 0.3)) return;
    this._tone('sawtooth', 360, 75, 0.32, 0.85);
    this._tone('square', 190, 55, 0.28, 0.65, 0.04);
    this._noise(0.24, 0.68, 1600, 'bandpass');
  }

  playEnemyBreak() {
    if (!this._acquireChannel('enemyBreak', 0.1, 1, 0.35)) return;
    // 重厚なブレイク衝撃＋高音の決まり音
    this._tone('sawtooth', 160, 48, 0.42, 0.85);
    this._tone('triangle', 740, 1480, 0.26, 0.65, 0.03);
    this._tone('sine', 1480, 2220, 0.36, 0.5, 0.07);
    this._noise(0.22, 0.55, 1400, 'bandpass');
  }

  playSaberSwing() {
    if (!this._acquireChannel('saberSwing', 0.05, 2, 0.11)) return;
    this._tone('sine', 420, 180, 0.1, 0.35);
    this._noise(0.11, 0.3, 2200, 'bandpass');
  }

  playEnemySwing(isHeavy) {
    if (!this._acquireChannel('enemySwing', 0.06, 2, 0.15)) return;
    this._tone('sawtooth', isHeavy ? 210 : 260, 85, 0.15, 0.38);
    this._noise(0.14, 0.36, isHeavy ? 1100 : 1600, 'bandpass');
  }

  playHitEnemy(isBreakCrit) {
    if (!this._acquireChannel('hitEnemy', 0.055, 2, 0.12)) return;
    if (isBreakCrit) {
      this._tone('square', 520, 180, 0.12, 0.65);
      this._tone('triangle', 1120, 760, 0.16, 0.55);
    } else {
      this._tone('triangle', 340, 130, 0.09, 0.52);
    }
    this._noise(0.06, 0.35, 2000, 'bandpass');
  }

  playHitPlayer() {
    if (!this._acquireChannel('hitPlayer', 0.08, 1, 0.2)) return;
    this._tone('sawtooth', 190, 62, 0.2, 0.85);
    this._noise(0.14, 0.55, 800, 'lowpass');
  }

  playDodge() {
    if (!this._acquireChannel('dodge', 0.06, 2, 0.09)) return;
    this._tone('sine', 340, 620, 0.09, 0.3);
    this._noise(0.09, 0.26, 2800, 'highpass');
  }

  playEnemyFire() {
    if (!this._acquireChannel('enemyFire', 0.06, 2, 0.11)) return;
    this._tone('sawtooth', 620, 260, 0.11, 0.32);
  }

  playGunFire() {
    if (!this._acquireChannel('gunFire', 0.055, 2, 0.05)) return;
    this._tone('square', 720, 260, 0.035, 0.14);
  }

  playPulse(isEcho = false) {
    if (!this._acquireChannel('pulse', 0.07, 2, 0.15)) return;
    this._tone('sine', isEcho ? 520 : 420, isEcho ? 1480 : 1280, 0.14, isEcho ? 0.28 : 0.38);
    this._noise(0.1, 0.24, 2200, 'bandpass');
  }

  playBeamHum() {
    if (!this._acquireChannel('beamHum', 0.11, 2, 0.14)) return;
    this._tone('sawtooth', 165, 185, 0.12, 0.18);
    this._tone('triangle', 520, 480, 0.11, 0.12);
    this._noise(0.1, 0.12, 1600, 'bandpass');
  }

  playLowEnergy() {
    if (!this._acquireChannel('lowEnergy', 0.12, 1, 0.09)) return;
    this._tone('square', 165, 140, 0.08, 0.32);
  }

  playHeal() {
    if (!this._acquireChannel('heal', 0.12, 1, 0.3)) return;
    // 澄んだ回復チャイム（上昇アルペジオ）
    this._tone('sine', 523.25, 659.25, 0.14, 0.55, 0);
    this._tone('sine', 659.25, 783.99, 0.16, 0.55, 0.06);
    this._tone('triangle', 1046.5, 1318.5, 0.24, 0.45, 0.12);
  }

  playFocusToggle(enabled) {
    if (!this._acquireChannel('focus', 0.04, 1, 0.09)) return;
    if (enabled) {
      this._tone('sine', 660, 1180, 0.09, 0.38);
    } else {
      this._tone('sine', 780, 440, 0.08, 0.32);
    }
  }

  playBossWarning() {
    if (!this._acquireChannel('bossWarn', 0.4, 1, 0.9)) return;
    this._tone('sawtooth', 220, 180, 0.22, 0.55, 0);
    this._tone('sawtooth', 220, 180, 0.22, 0.55, 0.28);
    this._tone('square', 110, 82, 0.45, 0.45, 0.55);
  }

  playBossLand() {
    if (!this._acquireChannel('bossLand', 0.2, 1, 0.45)) return;
    this._tone('sawtooth', 140, 38, 0.45, 0.85);
    this._tone('triangle', 260, 62, 0.38, 0.65);
    this._noise(0.3, 0.65, 900, 'lowpass');
  }

  playMobDefeat() {
    if (!this._acquireChannel('mobDefeat', 0.065, 2, 0.16)) return;
    this._tone('triangle', 480, 140, 0.16, 0.5);
    this._noise(0.12, 0.38, 1600, 'bandpass');
  }

  playMissileLaunch() {
    if (!this._acquireChannel('missileLaunch', 0.06, 2, 0.08)) return;
    this._tone('sawtooth', 360, 160, 0.07, 0.2);
    this._noise(0.06, 0.18, 2400, 'highpass');
  }

  playMissileChainExplosion(chainDepth = 0) {
    if (!this._acquireChannel('missileExplosion', 0.065, 2, 0.22)) return;
    // 連鎖数に応じて倍音ピッチが上がる気持ちいい誘爆音（同時多発時の音圧抑制込み）
    const pitchBoost = Math.min(12, chainDepth) * 48;
    this._tone('sawtooth', 165 + pitchBoost * 0.2, 46, 0.22, 0.5);
    this._tone('triangle', 520 + pitchBoost, 280 + pitchBoost * 0.5, 0.15, 0.34);
    this._noise(0.16, 0.4, 1100, 'lowpass');
  }
}

// ============================================================
// エフェクトマネージャー
// ============================================================
class EffectManager {
  constructor() {
    this.audio = new SynthAudio();
    this.reset();
  }

  reset() {
    this.sparks = [];
    this.gatherParticles = [];
    this.rings = [];
    this.slashes = [];
    this.afterimages = [];
    this.texts = [];
    this.flashes = [];
    this.shakeIntensity = 0;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  unlockAudio() {
    this.audio.unlock();
  }

  addShake(amount) {
    if (!EFFECT_CONFIG.shakeEnabled) return;
    this.shakeIntensity = Math.min(
      EFFECT_CONFIG.shakeMaxOffset,
      Math.max(this.shakeIntensity, amount) + amount * 0.25
    );
  }

  getShakeOffset() {
    if (!EFFECT_CONFIG.shakeEnabled) return { x: 0, y: 0 };
    return { x: this.shakeX, y: this.shakeY };
  }

  addFlash(color, alpha, duration) {
    this.flashes.push({
      color,
      alpha,
      life: duration,
      maxLife: duration,
    });
  }

  spawnSparks(x, y, count, opts = {}) {
    const {
      color = '#ffffff',
      secondaryColor = '#ffd166',
      speedMin = 140,
      speedMax = 460,
      angle = 0,
      spread = Math.PI * 2,
      lifeMin = 0.14,
      lifeMax = 0.34,
      length = 12,
      width = 2.5,
      drag = 0.9,
    } = opts;

    const MAX_SPARKS = 260;
    const allowed = Math.min(count, Math.max(0, MAX_SPARKS - this.sparks.length + Math.min(count, 40)));
    if (this.sparks.length + allowed > MAX_SPARKS) {
      this.sparks.splice(0, this.sparks.length + allowed - MAX_SPARKS);
    }
    for (let i = 0; i < allowed; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life,
        maxLife: life,
        color: Math.random() < 0.55 ? color : secondaryColor,
        length: length * (0.65 + Math.random() * 0.7),
        width: width * (0.7 + Math.random() * 0.6),
        drag,
      });
    }
  }

  spawnGatherParticles(targetX, targetY, count, opts = {}) {
    const {
      color = '#ff2a4b',
      secondaryColor = '#ff7b8a',
      radiusMin = 38,
      radiusMax = 88,
      lifeMin = 0.16,
      lifeMax = 0.3,
      size = 3.2,
    } = opts;

    const MAX_GATHER = 120;
    if (this.gatherParticles.length + count > MAX_GATHER) {
      this.gatherParticles.splice(0, Math.min(this.gatherParticles.length, this.gatherParticles.length + count - MAX_GATHER));
    }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = radiusMin + Math.random() * (radiusMax - radiusMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.gatherParticles.push({
        startX: targetX + Math.cos(a) * dist,
        startY: targetY + Math.sin(a) * dist,
        targetX,
        targetY,
        life,
        maxLife: life,
        color: Math.random() < 0.65 ? color : secondaryColor,
        size: size * (0.7 + Math.random() * 0.6),
      });
    }
  }

  spawnRing(x, y, startRadius, endRadius, color, lineWidth = 4, duration = 0.24) {
    if (this.rings.length >= 48) this.rings.shift();
    this.rings.push({
      x,
      y,
      startRadius,
      endRadius,
      color,
      lineWidth,
      life: duration,
      maxLife: duration,
    });
  }

  spawnSlashArc(x, y, angle, arcAngle, radius, color, duration = 0.16, swingDir = 1, isHeavy = false) {
    if (this.slashes.length >= 32) this.slashes.shift();
    this.slashes.push({
      x,
      y,
      angle,
      arcAngle,
      radius,
      color,
      life: duration,
      maxLife: duration,
      swingDir,
      isHeavy,
    });
  }

  spawnAfterimage(x, y, radius, angle, color = '#4ce8ff', duration = 0.2) {
    this.afterimages.push({
      x,
      y,
      radius,
      angle,
      color,
      life: duration,
      maxLife: duration,
    });
  }

  spawnFloatingText(x, y, text, color = '#ffffff', scale = 1, duration = 0.65) {
    if (this.texts.length >= 45) this.texts.shift();
    this.texts.push({
      x,
      y,
      vy: -54,
      text,
      color,
      scale,
      life: duration,
      maxLife: duration,
    });
  }

  // ---- 戦闘イベント用プリセット演出 ----

  playParryMelee(x, y, angle) {
    this.addShake(EFFECT_CONFIG.shakeParryMelee);
    this.addFlash('#a6f6ff', 0.24, 0.14);
    this.spawnRing(x, y, 12, 95, '#ffffff', 6, 0.22);
    this.spawnRing(x, y, 8, 130, '#4ce8ff', 3, 0.3);
    this.spawnSparks(x, y, EFFECT_CONFIG.parryMeleeSparkCount, {
      color: '#ffffff',
      secondaryColor: '#ffe066',
      speedMin: 220,
      speedMax: 680,
      angle: angle + Math.PI,
      spread: Math.PI * 1.4,
      lifeMin: 0.16,
      lifeMax: 0.36,
      length: 18,
      width: 3,
    });
    this.spawnSparks(x, y, 12, {
      color: '#5cf2ff',
      secondaryColor: '#ffffff',
      speedMin: 120,
      speedMax: 340,
      spread: Math.PI * 2,
      lifeMin: 0.12,
      lifeMax: 0.26,
      length: 12,
      width: 2.5,
    });
    this.spawnFloatingText(x, y - 28, 'PARRY!', '#6ef7ff', 1.25, 0.7);
    this.audio.playParryMelee();
  }

  playParryBullet(x, y, angle) {
    this.addShake(EFFECT_CONFIG.shakeParryBullet);
    this.addFlash('#7cf5ff', 0.14, 0.09);
    this.spawnRing(x, y, 8, 62, '#6ef7ff', 4.5, 0.18);
    this.spawnSparks(x, y, EFFECT_CONFIG.parryBulletSparkCount, {
      color: '#ffffff',
      secondaryColor: '#5cf2ff',
      speedMin: 180,
      speedMax: 520,
      angle,
      spread: Math.PI * 1.1,
      lifeMin: 0.12,
      lifeMax: 0.26,
      length: 14,
      width: 2.5,
    });
    this.spawnFloatingText(x, y - 22, 'DEFLECT!', '#8cfaff', 1.0, 0.55);
    this.audio.playParryBullet();
  }

  playGuardBlock(x, y, angle, isHeavy = false) {
    this.addShake(isHeavy ? EFFECT_CONFIG.shakeGuardHeavy : EFFECT_CONFIG.shakeGuard);
    this.spawnRing(x, y, 10, isHeavy ? 52 : 38, '#4a90ff', 3, 0.16);
    this.spawnSparks(x, y, EFFECT_CONFIG.guardSparkCount, {
      color: '#9ec5ff',
      secondaryColor: '#4a90ff',
      speedMin: 110,
      speedMax: 300,
      angle: angle + Math.PI,
      spread: Math.PI * 1.2,
      lifeMin: 0.1,
      lifeMax: 0.22,
      length: 9,
      width: 2,
    });
    this.audio.playGuard(isHeavy);
  }

  playGuardBreak(x, y) {
    this.addShake(EFFECT_CONFIG.shakeGuardBreak);
    this.addFlash('#ff4d4d', 0.25, 0.22);
    this.spawnRing(x, y, 12, 92, '#ff6b4a', 5, 0.28);
    this.spawnSparks(x, y, 22, {
      color: '#ff924a',
      secondaryColor: '#66a8ff',
      speedMin: 160,
      speedMax: 480,
      spread: Math.PI * 2,
      lifeMin: 0.2,
      lifeMax: 0.42,
      length: 14,
      width: 3,
    });
    this.spawnFloatingText(x, y - 30, 'GUARD BREAK!', '#ff7052', 1.15, 0.85);
    this.audio.playGuardBreak();
  }

  playEnemyBreak(x, y) {
    this.addShake(EFFECT_CONFIG.shakeEnemyBreak);
    this.addFlash('#ffe066', 0.28, 0.24);
    this.spawnRing(x, y, 16, 155, '#ffe066', 7, 0.36);
    this.spawnRing(x, y, 10, 110, '#ffffff', 4, 0.26);
    this.spawnSparks(x, y, EFFECT_CONFIG.breakSparkCount, {
      color: '#ffe066',
      secondaryColor: '#ffffff',
      speedMin: 180,
      speedMax: 660,
      spread: Math.PI * 2,
      lifeMin: 0.22,
      lifeMax: 0.5,
      length: 20,
      width: 3.5,
    });
    this.spawnFloatingText(x, y - 42, 'BREAK!!', '#ffe066', 1.5, 1.0);
    this.audio.playEnemyBreak();
  }

  playSaberSwing(x, y, angle, arcAngle, radius, swingDir) {
    this.spawnSlashArc(x, y, angle, arcAngle, radius, '#5cf2ff', 0.16, swingDir, false);
    this.audio.playSaberSwing();
  }

  playEnemySwing(x, y, angle, arcAngle, radius, swingDir, isHeavy = false) {
    this.spawnSlashArc(
      x,
      y,
      angle,
      arcAngle,
      radius,
      isHeavy ? '#ff6a33' : '#ff4757',
      0.19,
      swingDir,
      isHeavy
    );
    this.audio.playEnemySwing(isHeavy);
  }

  playHitEnemy(x, y, damage, isBreakCrit = false) {
    this.addShake(isBreakCrit ? EFFECT_CONFIG.shakeHitEnemyBreak : EFFECT_CONFIG.shakeHitEnemy);
    this.spawnSparks(x, y, isBreakCrit ? 20 : EFFECT_CONFIG.hitSparkCount, {
      color: isBreakCrit ? '#ffe066' : '#ffffff',
      secondaryColor: isBreakCrit ? '#ff9f43' : '#5cf2ff',
      speedMin: 140,
      speedMax: isBreakCrit ? 520 : 380,
      spread: Math.PI * 2,
      lifeMin: 0.12,
      lifeMax: 0.28,
      length: isBreakCrit ? 15 : 10,
      width: isBreakCrit ? 3 : 2.2,
    });
    if (isBreakCrit) {
      this.spawnRing(x, y, 8, 56, '#ffe066', 3.5, 0.18);
    }
    const label = isBreakCrit ? `${Math.round(damage)}!` : `${Math.round(damage)}`;
    this.spawnFloatingText(
      x + (Math.random() - 0.5) * 18,
      y - 24,
      label,
      isBreakCrit ? '#ffe066' : '#e6f7ff',
      isBreakCrit ? 1.25 : 0.95,
      0.55
    );
    this.audio.playHitEnemy(isBreakCrit);
  }

  playHitPlayer(x, y) {
    this.addShake(EFFECT_CONFIG.shakeHitPlayer);
    this.addFlash('#ff2e4c', 0.28, 0.18);
    this.spawnSparks(x, y, 16, {
      color: '#ff4757',
      secondaryColor: '#ffb8b8',
      speedMin: 140,
      speedMax: 420,
      spread: Math.PI * 2,
      lifeMin: 0.15,
      lifeMax: 0.3,
      length: 12,
      width: 2.6,
    });
    this.audio.playHitPlayer();
  }

  playDodge(x, y, radius, angle) {
    this.spawnRing(x, y, radius * 0.7, radius * 2.1, 'rgba(92, 242, 255, 0.7)', 2.5, 0.16);
    this.spawnAfterimage(x, y, radius, angle, '#5cf2ff', 0.2);
    this.audio.playDodge();
  }

  playEnemyFire(x, y, angle) {
    this.spawnRing(x, y, 4, 26, '#ff3355', 2.5, 0.13);
    this.spawnSparks(x, y, 7, {
      color: '#ff4757',
      secondaryColor: '#ffd6dc',
      speedMin: 90,
      speedMax: 240,
      angle,
      spread: 0.75,
      lifeMin: 0.08,
      lifeMax: 0.16,
      length: 9,
      width: 2.2,
    });
    this.audio.playEnemyFire();
  }

  playLowEnergy() {
    this.audio.playLowEnergy();
  }

  playHeal(x, y, amount) {
    this.addFlash('#2ed573', 0.16, 0.18);
    this.spawnRing(x, y, 10, 74, '#2ed573', 4, 0.28);
    this.spawnRing(x, y, 6, 48, '#a8ffcb', 2.5, 0.2);
    this.spawnSparks(x, y, 18, {
      color: '#2ed573',
      secondaryColor: '#c3ffe0',
      speedMin: 80,
      speedMax: 240,
      spread: Math.PI * 2,
      lifeMin: 0.22,
      lifeMax: 0.45,
      length: 10,
      width: 2.8,
      drag: 0.92,
    });
    this.spawnFloatingText(x, y - 30, `+${Math.round(amount)} HP`, '#5dff9e', 1.2, 0.8);
    this.audio.playHeal();
  }

  playFocusToggle(enabled) {
    this.audio.playFocusToggle(enabled);
  }

  playBossWarning() {
    this.addFlash('#ff2a4b', 0.18, 0.28);
    this.addShake(7);
    this.audio.playBossWarning();
  }

  playBossLand(x, y) {
    this.addShake(EFFECT_CONFIG.shakeEnemyBreak);
    this.addFlash('#ff6a33', 0.26, 0.24);
    this.spawnRing(x, y, 24, 210, '#ff4757', 8, 0.42);
    this.spawnRing(x, y, 16, 150, '#ffe066', 4.5, 0.3);
    this.spawnSparks(x, y, 36, {
      color: '#ff6a33',
      secondaryColor: '#ffe066',
      speedMin: 180,
      speedMax: 620,
      spread: Math.PI * 2,
      lifeMin: 0.2,
      lifeMax: 0.46,
      length: 18,
      width: 3.4,
    });
    this.audio.playBossLand();
  }

  playMobDefeat(x, y, color = '#ff5e7e') {
    this.addShake(5.5);
    this.spawnRing(x, y, 8, 64, color, 3.5, 0.22);
    this.spawnSparks(x, y, 18, {
      color,
      secondaryColor: '#ffe066',
      speedMin: 120,
      speedMax: 420,
      spread: Math.PI * 2,
      lifeMin: 0.14,
      lifeMax: 0.34,
      length: 12,
      width: 2.6,
    });
    this.audio.playMobDefeat();
  }

  playMissileLaunch(x, y, angle) {
    this.spawnSparks(x, y, 4, {
      color: '#ff9f43',
      secondaryColor: '#ffe066',
      speedMin: 55,
      speedMax: 150,
      angle: angle + Math.PI,
      spread: 0.8,
      lifeMin: 0.08,
      lifeMax: 0.16,
      length: 8,
      width: 2.2,
    });
    this.audio.playMissileLaunch();
  }

  playMissileChainExplosion(x, y, chainDepth = 0, radius = 112) {
    this.addShake(Math.min(11, 5.5 + chainDepth * 0.65));
    if (chainDepth === 0) {
      this.addFlash('#ff9f43', 0.18, 0.12);
    }
    this.spawnRing(x, y, 12, radius, '#ff8c1a', 6, 0.28);
    this.spawnRing(x, y, 8, radius * 0.72, '#fff0a6', 3.5, 0.2);
    this.spawnSparks(x, y, 18, {
      color: '#ff8c1a',
      secondaryColor: '#fff3b0',
      speedMin: 140,
      speedMax: 480,
      spread: Math.PI * 2,
      lifeMin: 0.14,
      lifeMax: 0.32,
      length: 14,
      width: 3,
    });
    if (chainDepth === 0) {
      this.spawnFloatingText(x, y - 26, 'CHAIN!!', '#ffb347', 1.2, 0.65);
    } else if (chainDepth >= 2 && chainDepth % 2 === 0) {
      this.spawnFloatingText(x, y - 24, `x${chainDepth + 1}`, '#ffe066', 1.05, 0.45);
    }
    this.audio.playMissileChainExplosion(chainDepth);
  }

  // ---- 更新・描画 ----

  update(dt, isHitstop = false) {
    // 画面揺れはヒットストップ中も微振動させてインパクトを強調
    if (this.shakeIntensity > 0.05) {
      const a = Math.random() * Math.PI * 2;
      const mag = this.shakeIntensity * (0.65 + Math.random() * 0.35);
      this.shakeX = Math.cos(a) * mag;
      this.shakeY = Math.sin(a) * mag;
      if (!isHitstop) {
        this.shakeIntensity = Math.max(0, this.shakeIntensity - EFFECT_CONFIG.shakeDecay * dt);
      }
    } else {
      this.shakeIntensity = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    // フラッシュはヒットストップ中でも少し進める
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= dt * (isHitstop ? 0.35 : 1);
      if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
    }

    // パーティクル類はヒットストップ中ごく低速で余韻を出す
    const simDt = isHitstop ? dt * 0.12 : dt;

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= simDt;
      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }
      const damp = Math.pow(s.drag, simDt * 60);
      s.vx *= damp;
      s.vy *= damp;
      s.x += s.vx * simDt;
      s.y += s.vy * simDt;
    }

    for (let i = this.gatherParticles.length - 1; i >= 0; i--) {
      this.gatherParticles[i].life -= simDt;
      if (this.gatherParticles[i].life <= 0) {
        this.gatherParticles.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= simDt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= simDt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= simDt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= simDt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * simDt;
      t.vy *= Math.pow(0.92, simDt * 60);
    }
  }

  drawWorld(ctx) {
    // 回避残像
    for (const img of this.afterimages) {
      const t = img.life / img.maxLife;
      ctx.save();
      ctx.globalAlpha = t * 0.45;
      ctx.translate(img.x, img.y);
      ctx.rotate(img.angle);
      ctx.fillStyle = img.color;
      ctx.beginPath();
      ctx.arc(0, 0, img.radius * (0.85 + 0.15 * t), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 斬撃アーク
    for (const s of this.slashes) {
      const p = 1 - s.life / s.maxLife;
      const alpha = Math.max(0, 1 - p * p);
      const half = s.arcAngle * 0.5;
      const startA = s.angle - half;
      const endA = s.angle + half;
      const outerR = s.radius * (0.96 + p * 0.08);
      const innerR = s.radius * (s.isHeavy ? 0.35 : 0.45);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // 外側の淡い扇光
      ctx.globalAlpha = alpha * 0.42;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR, startA, endA);
      ctx.arc(s.x, s.y, innerR, endA, startA, true);
      ctx.closePath();
      ctx.fill();

      // 鋭い外縁ブレードライン
      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (s.isHeavy ? 7 : 5) * (1 - p * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR - 2, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = s.color;
      ctx.lineWidth = (s.isHeavy ? 13 : 10) * (1 - p * 0.4);
      ctx.globalAlpha = alpha * 0.65;
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR - 4, startA, endA);
      ctx.stroke();

      ctx.restore();
    }

    // 衝撃波リング
    for (const r of this.rings) {
      const p = 1 - r.life / r.maxLife;
      const easeOut = 1 - Math.pow(1 - p, 3);
      const rad = r.startRadius + (r.endRadius - r.startRadius) * easeOut;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, 1 - p);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1, r.lineWidth * (1 - p * 0.7));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 収束粒子（弾丸チャージ等の吸い込みエフェクト）
    if (this.gatherParticles.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const gp of this.gatherParticles) {
        const p = 1 - gp.life / gp.maxLife;
        const ease = p * p;
        const prevEase = Math.max(0, (p - 0.16) * (p - 0.16));
        const x = gp.startX + (gp.targetX - gp.startX) * ease;
        const y = gp.startY + (gp.targetY - gp.startY) * ease;
        const px = gp.startX + (gp.targetX - gp.startX) * prevEase;
        const py = gp.startY + (gp.targetY - gp.startY) * prevEase;

        ctx.globalAlpha = Math.min(1, p * 1.8) * (1 - p * 0.25);
        ctx.strokeStyle = gp.color;
        ctx.lineWidth = gp.size * (0.65 + 0.55 * (1 - p));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y, gp.size * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 火花
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const sp of this.sparks) {
      const t = sp.life / sp.maxLife;
      const speed = Math.hypot(sp.vx, sp.vy);
      const dirX = speed > 0.001 ? sp.vx / speed : 1;
      const dirY = speed > 0.001 ? sp.vy / speed : 0;
      const len = sp.length * (0.4 + 0.6 * t);

      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = sp.width * (0.4 + 0.6 * t);
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - dirX * len, sp.y - dirY * len);
      ctx.stroke();
    }
    ctx.restore();

    // フローティングテキスト
    for (const ft of this.texts) {
      const t = ft.life / ft.maxLife;
      const pop = t > 0.8 ? 1 + (t - 0.8) * 1.8 : 1;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 1.8);
      ctx.font = `900 ${Math.round(18 * ft.scale * pop)}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 12, 20, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  drawOverlay(ctx, width, height) {
    for (const f of this.flashes) {
      const t = f.life / f.maxLife;
      ctx.save();
      ctx.globalAlpha = f.alpha * t;
      ctx.fillStyle = f.color;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  }
}

NS.EFFECT_CONFIG = EFFECT_CONFIG;
NS.EffectManager = EffectManager;
})(window.DanmakuProto = window.DanmakuProto || {});
