(function (NS) {
'use strict';

// ============================================================
// エフェクト・画面揺れ・簡易シンセSE 設定定数
// ============================================================
const EFFECT_CONFIG = {
  // 画面揺れ（一旦オフ）
  shakeEnabled: false,
  cameraMode: 'fixed', // 'fixed'（デフォルト：床固定＆決め所のみ軽い反動） | 'subtle'（控えめ） | 'full'（標準）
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

  // 視認性オプション
  allyEffectAlpha: 1.0, // 0.25 〜 1.0（自機・味方エフェクト透明度）
  highContrastBullets: false, // 敵弾の高コントラスト縁取り強調
  damageNumberMode: 'all', // 'all' | 'crit' | 'off'
  reduceFlash: false, // 画面フラッシュ軽減
};

// ============================================================
// 簡易 Web Audio API シンセSE（外部ファイル不要・上限＆リミッター付き）
// ============================================================
class SynthAudio {
  constructor() {
    this.ctx = null;
    this.masterGainNode = null;
    this.outputNode = null;
    this.sfxGain = null;
    this.impactGain = null;
    this.bgmGain = null;
    this.bgmFilter = null;
    this.enabled = EFFECT_CONFIG.audioEnabled;
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.masterVol = 0.85; // 0.0 - 1.0
    this.sfxVol = 0.85; // 0.0 - 1.0
    this.bgmVol = 0.7; // 0.0 - 1.0
    this.bgmMode = 'silent'; // 'silent' | 'mobs' | 'boss' | 'boss_phase2'
    this.bgmStepAccum = 0;
    this.bgmStepIndex = 0;
    this.bgmMuffled = false;
    this.channelState = new Map();
    this.voiceEnds = [];
  }

  _getSfxBaseGain() {
    if (!this.enabled || !this.sfxEnabled) return 0;
    return Math.max(0, Math.min(1.5, this.sfxVol));
  }

  syncAudioGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      if (this.masterGainNode) {
        this.masterGainNode.gain.setTargetAtTime(this.enabled ? Math.max(0, Math.min(1.5, this.masterVol)) : 0, now, 0.02);
      }
      const sfxBase = this._getSfxBaseGain();
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(sfxBase, now, 0.02);
      }
      if (this.impactGain) {
        this.impactGain.gain.setTargetAtTime(sfxBase, now, 0.02);
      }
      if (this.bgmGain) {
        this.bgmGain.gain.setTargetAtTime(this._getTargetBgmGain(), now, 0.04);
      }
    } catch {
      // ignore
    }
  }

  setMasterVolume(v) {
    this.masterVol = Math.max(0, Math.min(1, Number(v) || 0));
    this.syncAudioGains();
  }

  setSfxVolume(v) {
    this.sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
    this.syncAudioGains();
  }

  setBgmVolume(v) {
    this.bgmVol = Math.max(0, Math.min(1, Number(v) || 0));
    this.syncAudioGains();
  }

  setSfxEnabled(flag) {
    this.sfxEnabled = Boolean(flag);
    this.enabled = this.sfxEnabled || this.bgmEnabled;
    this.syncAudioGains();
  }

  setBgmEnabled(flag) {
    this.bgmEnabled = Boolean(flag);
    this.enabled = this.sfxEnabled || this.bgmEnabled;
    this.syncAudioGains();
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
      masterGain.gain.value = this.enabled ? this.masterVol : 0;

      // 通常SEバス（パリィ・ブレイク時の瞬間ダッキング対象）
      const sfxGain = this.ctx.createGain();
      const sfxInit = this._getSfxBaseGain();
      sfxGain.gain.value = sfxInit;
      sfxGain.connect(masterGain);

      // 決め音専用バス（ダッキングを貫通して鮮明に鳴り響く）
      const impactGain = this.ctx.createGain();
      impactGain.gain.value = sfxInit;
      impactGain.connect(masterGain);

      // 動的低音ビート用バス（低ライフ時のこもり演出ローパス付き）
      const bgmFilter = this.ctx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.value = 2600;
      bgmFilter.Q.value = 0.8;
      const bgmGain = this.ctx.createGain();
      bgmGain.gain.value = 0.0001;
      bgmFilter.connect(bgmGain);
      bgmGain.connect(masterGain);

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
      this.masterGainNode = masterGain;
      this.outputNode = sfxGain;
      this.sfxGain = sfxGain;
      this.impactGain = impactGain;
      this.bgmGain = bgmGain;
      this.bgmFilter = bgmFilter;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncAudioGains();
  }

  /**
   * 瞬間無音（オーディオダッキング）：パリィ／ブレイク瞬間に周囲音をスッと絞ってメリハリを作る
   */
  duckAudio(depth = 0.14, holdSec = 0.08, recoverSec = 0.18) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime;
    try {
      if (this.sfxGain) {
        const base = this._getSfxBaseGain();
        if (base > 0.001) {
          const g = this.sfxGain.gain;
          g.cancelScheduledValues(now);
          g.setValueAtTime(Math.max(0.01, g.value), now);
          g.linearRampToValueAtTime(base * depth, now + 0.008);
          g.setValueAtTime(base * depth, now + 0.008 + holdSec);
          g.linearRampToValueAtTime(base, now + 0.008 + holdSec + recoverSec);
        }
      }
      if (this.bgmGain && this.bgmMode !== 'silent') {
        const bg = this.bgmGain.gain;
        const targetBgm = this._getTargetBgmGain();
        bg.cancelScheduledValues(now);
        bg.setValueAtTime(Math.max(0.0001, bg.value), now);
        bg.linearRampToValueAtTime(Math.max(0.0001, targetBgm * depth * 0.5), now + 0.008);
        bg.setValueAtTime(Math.max(0.0001, targetBgm * depth * 0.5), now + 0.008 + holdSec);
        bg.linearRampToValueAtTime(targetBgm, now + 0.008 + holdSec + recoverSec * 1.2);
      }
    } catch {
      // ignore
    }
  }

  setAudioMuffle(muffled) {
    const flag = Boolean(muffled);
    if (this.bgmMuffled === flag) return;
    this.bgmMuffled = flag;
    if (!this._canPlay() || !this.bgmFilter) return;
    try {
      const now = this.ctx.currentTime;
      this.bgmFilter.frequency.cancelScheduledValues(now);
      this.bgmFilter.frequency.setValueAtTime(this.bgmFilter.frequency.value, now);
      this.bgmFilter.frequency.exponentialRampToValueAtTime(flag ? 520 : 2600, now + 0.24);
    } catch {
      // ignore
    }
  }

  _getTargetBgmGain() {
    if (!this.enabled || !this.bgmEnabled || this.bgmMode === 'silent' || this.bgmVol <= 0.001) return 0.0001;
    const v = Math.max(0, Math.min(1.5, this.bgmVol));
    if (this.bgmMode === 'mobs') return 0.42 * v;
    if (this.bgmMode === 'boss') return 0.62 * v;
    return 0.78 * v; // boss_phase2
  }

  setBgmMode(mode) {
    const next = mode || 'silent';
    if (this.bgmMode === next) return;
    this.bgmMode = next;
    if (!this.ctx || !this.bgmGain) return;
    try {
      const now = this.ctx.currentTime;
      const target = this._getTargetBgmGain();
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setValueAtTime(Math.max(0.0001, this.bgmGain.gain.value), now);
      this.bgmGain.gain.linearRampToValueAtTime(target, now + (next === 'silent' ? 0.25 : 0.45));
    } catch {
      // ignore
    }
  }

  _bgmTone(type, freqStart, freqEnd, duration, gainPeak) {
    if (!this._canPlay() || !this.bgmFilter) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freqStart), now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), now + duration);
      }
      const peak = Math.max(0.0002, gainPeak * EFFECT_CONFIG.masterVolume);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(this.bgmFilter);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore
    }
  }

  _bgmHat(duration, gainPeak, filterFreq = 6200) {
    if (!this._canPlay() || !this.bgmFilter) return;
    try {
      const now = this.ctx.currentTime;
      const sr = this.ctx.sampleRate;
      const sz = Math.max(1, Math.floor(sr * duration));
      const buf = this.ctx.createBuffer(1, sz, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sz; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(filterFreq, now);
      const g = this.ctx.createGain();
      const peak = Math.max(0.0002, gainPeak * EFFECT_CONFIG.masterVolume);
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.bgmFilter);
      src.start(now);
      src.stop(now + duration + 0.015);
    } catch {
      // ignore
    }
  }

  updateBgm(dt) {
    if (!this.ctx || !this.bgmGain) return;
    if (!this.enabled || !this.bgmEnabled || this.bgmMode === 'silent' || this.ctx.state !== 'running') {
      if (this.bgmGain.gain.value > 0.002) {
        try {
          const now = this.ctx.currentTime;
          this.bgmGain.gain.cancelScheduledValues(now);
          this.bgmGain.gain.setTargetAtTime(0.0001, now, 0.08);
        } catch {
          // ignore
        }
      }
      return;
    }

    const bpm = this.bgmMode === 'boss_phase2' ? 142 : this.bgmMode === 'boss' ? 132 : 120;
    const stepDur = 60 / bpm / 4; // 16分音符
    this.bgmStepAccum += Math.min(0.08, dt);
    if (this.bgmStepAccum < stepDur) return;
    this.bgmStepAccum -= stepDur;

    const step = this.bgmStepIndex % 16;
    const bar = Math.floor(this.bgmStepIndex / 16) % 4;
    this.bgmStepIndex = (this.bgmStepIndex + 1) % 64;

    // 陰影あるインダストリアルDフリジアン進行（D1=36.7, Eb1=38.9, F1=43.65, G1=49.0, A1=55.0, C2=65.4）
    const rootNotes = [73.42, 73.42, 77.78, 65.41]; // D2, D2, Eb2, C2
    const root = rootNotes[bar];

    if (this.bgmMode === 'mobs') {
      // 通常戦：控えめな低音パルスで集中力だけを引き上げる
      if (step % 4 === 0) {
        this._bgmTone('triangle', root, root * 0.99, 0.16, 0.22);
      } else if (step === 10 || step === 14) {
        this._bgmTone('sine', root * 1.5, root * 1.48, 0.09, 0.11);
      }
      if (step === 0 || step === 8) {
        this._bgmTone('sine', 96, 40, 0.11, 0.2);
      }
    } else if (this.bgmMode === 'boss') {
      // ボス戦：タイトな低音ドライブ＋ドライなキック＆金属チック
      const bassMult = [1, 0, 1, 0, 1, 0, 1.189, 0, 1, 0, 1, 0, 1.335, 0, 1.059, 0][step];
      if (bassMult > 0) {
        this._bgmTone('sawtooth', root * bassMult, root * bassMult * 0.99, 0.12, 0.19);
      }
      if (step % 4 === 0) {
        this._bgmTone('sine', 112, 38, 0.12, 0.34);
      }
      if (step === 4 || step === 12) {
        this._bgmHat(0.045, 0.11, 3400);
      }
      if (step % 2 === 1) {
        this._bgmHat(0.02, 0.045, 7600);
      }
    } else {
      // ボス佳境（HP50%以下／ブレイク中）：16分駆動＋冷たい高音アルペジオ
      const bassMult = [1, 1, 0, 1, 1, 0, 1.189, 1, 1, 1, 0, 1, 1.335, 0, 1.498, 1.059][step];
      if (bassMult > 0) {
        this._bgmTone('sawtooth', root * bassMult, root * bassMult * 0.99, 0.1, 0.22);
      }
      if (step % 4 === 0 || step === 14) {
        this._bgmTone('sine', 124, 36, 0.11, 0.38);
      }
      if (step === 4 || step === 12) {
        this._bgmHat(0.055, 0.15, 2900);
      }
      this._bgmHat(0.018, step % 2 === 0 ? 0.05 : 0.08, 7200);
      // 緊張感を高める高域パルス（4ステップに1回）
      const arpNotes = [293.66, 311.13, 349.23, 440.0]; // D4, Eb4, F4, A4
      if (step % 2 === 0) {
        const arp = arpNotes[(step / 2 + bar) % arpNotes.length];
        this._bgmTone('triangle', arp, arp, 0.065, 0.075);
      }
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

  _tone(type, freqStart, freqEnd, duration, gainPeak, delay = 0, useImpactBus = false) {
    if (!this._canPlay() || !this.sfxEnabled || this.sfxVol <= 0.001) return;
    try {
      const now = this.ctx.currentTime + delay;
      const scale = this._acquireVoice(now + duration + 0.02);
      if (scale <= 0) return;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
      }
      const peak = Math.max(0.0002, gainPeak * EFFECT_CONFIG.masterVolume * scale);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.006, duration * 0.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      const bus = useImpactBus ? (this.impactGain || this.outputNode) : this.outputNode;
      gain.connect(bus || this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore WebAudio scheduling edge cases
    }
  }

  _noise(duration, gainPeak, filterFreq = 1800, filterType = 'bandpass', delay = 0, useImpactBus = false) {
    if (!this._canPlay() || !this.sfxEnabled || this.sfxVol <= 0.001) return;
    try {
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
      filter.frequency.setValueAtTime(Math.max(20, filterFreq), now);

      const gain = this.ctx.createGain();
      const peak = Math.max(0.0002, gainPeak * EFFECT_CONFIG.masterVolume * scale);
      gain.gain.setValueAtTime(peak, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      source.connect(filter);
      filter.connect(gain);
      const bus = useImpactBus ? (this.impactGain || this.outputNode) : this.outputNode;
      gain.connect(bus || this.ctx.destination);
      source.start(now);
      source.stop(now + duration + 0.02);
    } catch {
      // ignore WebAudio scheduling edge cases
    }
  }

  playParryMelee() {
    if (!this._acquireChannel('parryMelee', 0.05, 2, 0.24)) return;
    // 瞬間ダッキングを貫通して響く鋭い金属弾き音
    this.duckAudio(0.18, 0.06, 0.14);
    this._tone('triangle', 1280, 960, 0.24, 0.92, 0, true);
    this._tone('sine', 2460, 1980, 0.3, 0.65, 0, true);
    this._tone('square', 420, 160, 0.08, 0.44, 0, true);
    this._noise(0.09, 0.5, 3400, 'highpass', 0, true);
  }

  playParryBullet() {
    if (!this._acquireChannel('parryBullet', 0.045, 2, 0.16)) return;
    // スターウォーズ風の鋭い反射レーザー音
    this._tone('sawtooth', 980, 2200, 0.09, 0.52);
    this._tone('sine', 1960, 1180, 0.16, 0.6, 0.02);
    this._noise(0.05, 0.32, 4200, 'highpass');
  }

  /**
   * ミサイルパリィ専用SE（被弾音と明確に区別できる澄んだ金属弾き＋高周波起爆チャイム）
   */
  playParryMissile() {
    if (!this._acquireChannel('parryMissile', 0.05, 2, 0.22)) return;
    this.duckAudio(0.22, 0.05, 0.12);
    this._tone('triangle', 1320, 2480, 0.1, 0.68, 0, true);
    this._tone('sine', 2640, 1980, 0.2, 0.58, 0.015, true);
    this._tone('sine', 980, 1560, 0.11, 0.42, 0.04, true);
    this._noise(0.06, 0.28, 4600, 'highpass', 0, true);
  }

  playGuard(isHeavy) {
    if (!this._acquireChannel('guard', 0.05, 2, 0.11)) return;
    this._tone('triangle', isHeavy ? 240 : 320, 95, 0.11, isHeavy ? 0.75 : 0.55);
    this._noise(0.07, 0.36, 900, 'lowpass');
  }

  playBodyCollision(isBoss) {
    if (!this._acquireChannel('bodyCollision', 0.07, 2, 0.14)) return;
    if (isBoss) {
      // 重厚な金属フレーム衝突音（ボスに弾かれる）
      this._tone('triangle', 175, 58, 0.15, 0.72);
      this._tone('square', 110, 48, 0.1, 0.38);
      this._noise(0.09, 0.38, 750, 'lowpass');
    } else {
      // 軽快な接触弾き音（雑魚を弾き飛ばす）
      this._tone('triangle', 310, 125, 0.09, 0.52);
      this._noise(0.06, 0.24, 1600, 'bandpass');
    }
  }

  playGuardBreak() {
    if (!this._acquireChannel('guardBreak', 0.12, 1, 0.3)) return;
    this._tone('sawtooth', 360, 75, 0.32, 0.85);
    this._tone('square', 190, 55, 0.28, 0.65, 0.04);
    this._noise(0.24, 0.68, 1600, 'bandpass');
  }

  playEnemyBreak() {
    if (!this._acquireChannel('enemyBreak', 0.1, 1, 0.35)) return;
    // 瞬間無音ダッキング＋重厚なブレイク衝撃＋高音の体幹崩壊決まり音
    this.duckAudio(0.1, 0.12, 0.22);
    this._tone('sawtooth', 148, 38, 0.46, 0.92, 0, true);
    this._tone('sine', 96, 32, 0.52, 0.85, 0, true);
    this._tone('triangle', 820, 1640, 0.26, 0.68, 0.025, true);
    this._tone('sine', 1640, 2380, 0.38, 0.54, 0.065, true);
    this._noise(0.22, 0.55, 1400, 'bandpass', 0, true);
  }

  /**
   * 強攻撃・ミサイル直前の「ピピッ！」警告ビープ（視認性・集中力を高める）
   */
  playDangerBeep(urgency = 1) {
    if (!this._acquireChannel('dangerBeep', 0.28, 1, 0.18)) return;
    this._tone('triangle', 1760, 1790, 0.042, 0.52, 0, true);
    this._tone('sine', 2340, 2390, 0.048, 0.58, 0.062, true);
    if (urgency >= 2) {
      this._tone('sine', 2790, 2840, 0.055, 0.62, 0.124, true);
    }
  }

  /**
   * HT-09 無機質コックピット・システムコール音
   */
  playSystemCall(severity = 'info') {
    if (!this._acquireChannel('sysCall', 0.25, 1, 0.18)) return;
    if (severity === 'warn') {
      this._tone('square', 680, 680, 0.045, 0.26, 0, true);
      this._tone('square', 520, 520, 0.065, 0.3, 0.075, true);
    } else if (severity === 'break') {
      this._tone('triangle', 1120, 1680, 0.06, 0.34, 0, true);
      this._tone('sine', 1680, 2240, 0.09, 0.3, 0.06, true);
    } else {
      this._tone('triangle', 920, 1360, 0.055, 0.24, 0, true);
    }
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

  playHitEnemy(isBreakCrit, postureReach = 0) {
    if (!this._acquireChannel('hitEnemy', 0.055, 2, 0.12)) return;
    if (isBreakCrit) {
      this._tone('square', 520, 180, 0.12, 0.65);
      this._tone('triangle', 1120, 760, 0.16, 0.55);
    } else if (postureReach > 0.01) {
      // 体幹リーチ（残25%以下）：金属的な高域倍音が徐々にせり上がる高揚ヒット音
      const boost = Math.min(1, postureReach);
      this._tone('triangle', 360 + boost * 140, 150 + boost * 60, 0.095, 0.54);
      this._tone('sine', 1240 + boost * 520, 1480 + boost * 640, 0.09, 0.24 + boost * 0.16);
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
    if (!this._acquireChannel('dodge', 0.06, 2, 0.13)) return;
    // クイックブースト噴射音（鋭い高周波ジップ＋推進バーニア噴射）
    this._tone('sine', 340, 680, 0.09, 0.3);
    this._tone('sawtooth', 195, 72, 0.12, 0.28);
    this._noise(0.12, 0.32, 2400, 'bandpass');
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
    // 連鎖数に応じて澄んだ高域倍音が駆け上がる爽快な誘爆音（被弾の鈍い低音SEと差別化）
    const pitchBoost = Math.min(12, chainDepth) * 62;
    this._tone('triangle', 420 + pitchBoost * 0.45, 190 + pitchBoost * 0.2, 0.15, 0.42);
    this._tone('sine', 760 + pitchBoost, 1180 + pitchBoost * 0.8, 0.14, 0.36, 0.012);
    this._noise(0.11, 0.26, 2600, 'bandpass');
  }

  playBreakAssaultStrike(isFinal = false) {
    if (!this._acquireChannel('breakAssault', 0.035, 3, 0.14)) return;
    if (isFinal) {
      this._tone('triangle', 1280, 420, 0.14, 0.48);
      this._tone('sawtooth', 320, 110, 0.16, 0.42);
      this._noise(0.11, 0.32, 2400, 'bandpass');
    } else {
      this._tone('triangle', 1420, 680, 0.075, 0.34);
      this._noise(0.055, 0.2, 3200, 'highpass');
    }
  }

  playBossKillImpact() {
    if (!this._acquireChannel('bossKillImpact', 0.2, 1, 0.7)) return;
    // 決着ヒットの金属破断音＋時間減速サブベースドロップ
    this._tone('sawtooth', 210, 34, 0.62, 0.92);
    this._tone('sine', 120, 28, 0.7, 0.85);
    this._tone('triangle', 980, 180, 0.22, 0.55);
    this._noise(0.32, 0.7, 1500, 'bandpass');
  }

  playBossSecondaryBlast(index = 0) {
    if (!this._acquireChannel('bossSecBlast', 0.08, 3, 0.34)) return;
    const pitch = 1 + (index % 4) * 0.12;
    this._tone('sawtooth', 145 * pitch, 38, 0.28, 0.62);
    this._tone('triangle', 420 * pitch, 95, 0.19, 0.44);
    this._noise(0.24, 0.52, 950 * pitch, 'lowpass');
  }

  playBossFinalDetonation() {
    if (!this._acquireChannel('bossFinalBoom', 0.3, 1, 1.1)) return;
    // 炉心完全爆散の超重低音＋多層衝撃波
    this._tone('sawtooth', 160, 26, 0.85, 0.98);
    this._tone('sine', 92, 22, 1.05, 0.95);
    this._tone('triangle', 680, 72, 0.42, 0.64);
    this._noise(0.65, 0.85, 1100, 'lowpass');
    this._noise(0.38, 0.55, 2800, 'bandpass', 0.04);
  }

  playMissionStart() {
    if (!this._acquireChannel('missionStart', 0.25, 1, 0.55)) return;
    // 鋭い出撃システム起動チャイム＋高速ブースター点火音
    this._tone('triangle', 520, 1040, 0.09, 0.38, 0);
    this._tone('triangle', 780, 1560, 0.11, 0.42, 0.08);
    this._tone('sawtooth', 150, 58, 0.28, 0.45, 0.03);
    this._noise(0.22, 0.36, 1900, 'bandpass', 0.03);
  }

  /**
   * 戦闘中リアルタイム無線の「ザッ・ピッ」ノイズ＆送信音
   */
  playRadioChirp(isBoss = true) {
    if (!this._acquireChannel('radioChirp', 0.35, 1, 0.14)) return;
    this._noise(0.042, 0.18, 3200, 'bandpass', 0, true);
    if (isBoss) {
      this._tone('triangle', 1420, 1680, 0.032, 0.18, 0.025, true);
      this._tone('sine', 1980, 1840, 0.035, 0.14, 0.06, true);
    } else {
      this._tone('sine', 1620, 2140, 0.035, 0.16, 0.02, true);
    }
  }

  /**
   * ボス着地後の静寂から戦闘開始する瞬間のロックオン確定「ピピッ！」音
   */
  playLockOnConfirm() {
    if (!this._acquireChannel('lockConfirm', 0.2, 1, 0.22)) return;
    this._tone('triangle', 1560, 1560, 0.038, 0.42, 0, true);
    this._tone('sine', 2340, 2640, 0.085, 0.48, 0.058, true);
  }

  /**
   * ボスHP50%移行時のエネルギー収束吸引音（静→動の溜め）
   */
  playPhaseShiftCharge() {
    if (!this._acquireChannel('phaseCharge', 0.4, 1, 0.36)) return;
    this.duckAudio(0.12, 0.28, 0.28);
    this._tone('sine', 160, 740, 0.32, 0.42, 0, true);
    this._tone('triangle', 320, 1280, 0.3, 0.28, 0.02, true);
    this._noise(0.24, 0.22, 2400, 'bandpass', 0.04, true);
  }

  /**
   * ボスHP50%移行時の非ダメージ衝撃波解放音
   */
  playPhaseShiftWave() {
    if (!this._acquireChannel('phaseWave', 0.4, 1, 0.5)) return;
    this._tone('sawtooth', 165, 38, 0.44, 0.8, 0, true);
    this._tone('sine', 108, 32, 0.5, 0.78, 0, true);
    this._tone('triangle', 980, 320, 0.22, 0.42, 0.02, true);
    this._noise(0.24, 0.48, 1200, 'lowpass', 0, true);
  }

  /**
   * リロード完了時の乾いた金属ボルト音「カチャッ」
   */
  playReloadDone() {
    if (!this._acquireChannel('reloadDone', 0.12, 1, 0.09)) return;
    this._tone('triangle', 1480, 920, 0.024, 0.2);
    this._tone('sine', 2280, 1860, 0.036, 0.22, 0.036);
    this._noise(0.022, 0.14, 4800, 'highpass', 0.03);
  }

  /**
   * 回避CD完了のごく小さな澄んだ準備完了クリック
   */
  playDodgeReady() {
    if (!this._acquireChannel('dodgeReady', 0.14, 1, 0.05)) return;
    this._tone('sine', 1920, 2480, 0.032, 0.11);
  }

  /**
   * EN回復開始時の微細なコンデンサ復帰クリック
   */
  playEnChargeClick() {
    if (!this._acquireChannel('enReady', 0.35, 1, 0.05)) return;
    this._tone('triangle', 1180, 1520, 0.035, 0.09);
  }

  /**
   * 急反転時の姿勢制御バーニア微細噴射音
   */
  playAttitudeJet() {
    if (!this._acquireChannel('attitudeJet', 0.18, 1, 0.07)) return;
    this._noise(0.055, 0.13, 3200, 'bandpass');
    this._tone('sine', 420, 260, 0.045, 0.08);
  }

  /**
   * 弾丸かすり（グレイズ）の風切り＋装甲微細スパーク音
   */
  playGraze() {
    if (!this._acquireChannel('graze', 0.065, 2, 0.07)) return;
    this._tone('sine', 1760, 2860, 0.042, 0.15);
    this._noise(0.045, 0.14, 5200, 'highpass');
  }

  /**
   * オーバードライブ・ビーコン出現時の澄んだ戦術ビーコン信号音
   */
  playBeaconAppear() {
    if (!this._acquireChannel('beaconAppear', 0.3, 1, 0.36)) return;
    this._tone('sine', 740, 1110, 0.12, 0.32, 0, true);
    this._tone('triangle', 1110, 1480, 0.18, 0.28, 0.1, true);
  }

  /**
   * オーバードライブ起動時の重厚なリミッター解除音
   */
  playOverdriveActivate() {
    if (!this._acquireChannel('overdriveOn', 0.3, 1, 0.65)) return;
    this.duckAudio(0.14, 0.16, 0.24);
    this._tone('sawtooth', 180, 520, 0.22, 0.52, 0, true);
    this._tone('sine', 110, 38, 0.55, 0.85, 0.14, true);
    this._tone('triangle', 880, 1760, 0.28, 0.48, 0.14, true);
    this._noise(0.28, 0.45, 1600, 'bandpass', 0.14, true);
  }

  /**
   * 異常フレーム乱入（BUG-404 / ERR-500）専用警告音
   * ボス戦の低音サイレンとは明確に異なる高周波デジタルグリッチ＆データエラー警告
   */
  playAnomalyWarning() {
    if (!this._acquireChannel('anomalyWarn', 0.4, 1, 0.72)) return;
    this._noise(0.055, 0.34, 4800, 'bandpass', 0, true);
    this._tone('square', 1980, 920, 0.055, 0.34, 0.03, true);
    this._tone('square', 2480, 2480, 0.045, 0.36, 0.12, true);
    this._tone('square', 1860, 1860, 0.045, 0.34, 0.19, true);
    this._tone('square', 2780, 2780, 0.065, 0.4, 0.26, true);
    this._noise(0.08, 0.3, 3800, 'highpass', 0.34, true);
    this._tone('triangle', 1420, 2840, 0.14, 0.32, 0.38, true);
  }

  /**
   * ERR-500 大規模パルス発射音
   */
  playAnomalyPulse() {
    if (!this._acquireChannel('anomalyPulse', 0.2, 1, 0.42)) return;
    this._tone('sawtooth', 240, 52, 0.36, 0.72, 0, true);
    this._tone('sine', 680, 1420, 0.18, 0.44, 0.01, true);
    this._noise(0.22, 0.42, 1900, 'bandpass', 0, true);
  }

  /**
   * ERR-500 瞬間ワープ音
   */
  playAnomalyWarp() {
    if (!this._acquireChannel('anomalyWarp', 0.15, 1, 0.22)) return;
    this._tone('sine', 1960, 420, 0.14, 0.36);
    this._tone('triangle', 620, 2240, 0.12, 0.3, 0.06);
    this._noise(0.08, 0.22, 4200, 'highpass', 0.02);
  }

  /**
   * 乱入エリート20秒以内撃破時の浄化＆豪華報酬チャイム
   */
  playAnomalyPurge() {
    if (!this._acquireChannel('anomalyPurge', 0.25, 1, 0.6)) return;
    this.duckAudio(0.16, 0.12, 0.22);
    this._tone('triangle', 587.33, 880, 0.14, 0.54, 0, true);
    this._tone('sine', 880, 1174.66, 0.18, 0.56, 0.09, true);
    this._tone('sine', 1174.66, 1760, 0.32, 0.52, 0.18, true);
    this._noise(0.16, 0.3, 3200, 'bandpass', 0, true);
  }

  /**
   * 乱入エリート時間切れ撤退音
   */
  playAnomalyEscape() {
    if (!this._acquireChannel('anomalyEscape', 0.25, 1, 0.38)) return;
    this._tone('sine', 1320, 320, 0.32, 0.34, 0, true);
    this._noise(0.16, 0.18, 3600, 'highpass', 0.04, true);
  }

  playUniqueDrop() {
    if (!this._acquireChannel('uniqueDrop', 0.15, 2, 0.85)) return;
    this.duckAudio(0.22, 0.15, 0.28);
    // 黄金ユニークドロップ専用：荘厳な上昇ベル＆重低音インパクトファンファーレ
    this._tone('sine', 110, 82, 0.65, 0.52, 0, true);
    this._tone('triangle', 523.25, 523.25, 0.38, 0.42, 0.02, true);
    this._tone('triangle', 659.25, 659.25, 0.42, 0.42, 0.09, true);
    this._tone('triangle', 783.99, 783.99, 0.48, 0.46, 0.16, true);
    this._tone('sine', 1046.5, 1046.5, 0.72, 0.48, 0.24, true);
    this._tone('sine', 1567.98, 1567.98, 0.65, 0.28, 0.28, true);
  }

  // ---- UI操作SE（戦術端末の乾いた電子・メカニカル操作音） ----
  playUiHover() {
    if (!this._acquireChannel('uiHover', 0.035, 1, 0.035)) return;
    this._tone('sine', 1120, 1280, 0.028, 0.11, 0, true);
  }

  playUiClick() {
    if (!this._acquireChannel('uiClick', 0.04, 2, 0.06)) return;
    this._tone('triangle', 780, 1080, 0.045, 0.24, 0, true);
    this._tone('sine', 1560, 1560, 0.032, 0.12, 0.012, true);
  }

  playUiCancel() {
    if (!this._acquireChannel('uiCancel', 0.05, 2, 0.08)) return;
    this._tone('triangle', 560, 340, 0.068, 0.22, 0, true);
  }

  playUiTab() {
    if (!this._acquireChannel('uiTab', 0.045, 2, 0.07)) return;
    this._tone('sine', 640, 960, 0.052, 0.2, 0, true);
    this._noise(0.025, 0.08, 4200, 'highpass', 0, true);
  }

  playUiEquip() {
    if (!this._acquireChannel('uiEquip', 0.05, 2, 0.12)) return;
    this._tone('square', 240, 160, 0.035, 0.22, 0, true);
    this._tone('triangle', 680, 980, 0.075, 0.28, 0.028, true);
    this._noise(0.035, 0.16, 2600, 'bandpass', 0.01, true);
  }

  playUiModRotate() {
    if (!this._acquireChannel('uiModRotate', 0.035, 2, 0.055)) return;
    this._tone('triangle', 920, 620, 0.038, 0.2, 0, true);
    this._noise(0.022, 0.12, 3400, 'bandpass', 0, true);
  }

  playUiPatch() {
    if (!this._acquireChannel('uiPatch', 0.08, 2, 0.24)) return;
    this._tone('sine', 440, 660, 0.09, 0.26, 0, true);
    this._tone('triangle', 660, 990, 0.12, 0.3, 0.06, true);
    this._tone('sine', 1320, 1320, 0.16, 0.24, 0.12, true);
  }

  playUiSkill() {
    if (!this._acquireChannel('uiSkill', 0.05, 2, 0.18)) return;
    this._tone('triangle', 587.33, 880, 0.11, 0.28, 0, true);
    this._tone('sine', 1174.66, 1174.66, 0.14, 0.22, 0.045, true);
  }

  playUiUnlock() {
    if (!this._acquireChannel('uiUnlock', 0.12, 2, 0.42)) return;
    this._tone('triangle', 523.25, 523.25, 0.14, 0.26, 0, true);
    this._tone('triangle', 659.25, 659.25, 0.16, 0.28, 0.07, true);
    this._tone('sine', 1046.5, 1046.5, 0.32, 0.32, 0.14, true);
  }

  playUiError() {
    if (!this._acquireChannel('uiError', 0.08, 1, 0.14)) return;
    this._tone('sawtooth', 210, 160, 0.065, 0.22, 0, true);
    this._tone('sawtooth', 175, 130, 0.075, 0.2, 0.065, true);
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
    this.dashLines = [];
    this.afterimages = [];
    this.boostCones = [];
    this.debris = [];
    this.plumes = [];
    this.casings = [];
    this.smokeTraces = [];
    this.lockWarnings = [];
    this.dropPillars = [];
    this.texts = [];
    this.flashes = [];
    this.shakeIntensity = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    // 指向性キック（ランダム振動ではなく衝撃方向へ1回スッと押されて戻る物理反動）
    this.kickX = 0;
    this.kickY = 0;
    this.kickVx = 0;
    this.kickVy = 0;
  }

  /**
   * 指向性キック：ランダム画面揺れOFF時でも視認性を損なわず物理的な重みだけを与える
   * isMoveRecoil=true（回避始動など移動由来の反動）は cameraMode === 'fixed' ではスキップして酔いを防止
   */
  addDirectionalKick(angle, amount = 5, isMoveRecoil = false) {
    const mode = EFFECT_CONFIG.cameraMode || 'fixed';
    if (isMoveRecoil && mode === 'fixed') return;
    const scale = mode === 'fixed' ? 0.62 : mode === 'subtle' ? 0.8 : 1.0;
    const mag = Math.min(8.5, Math.max(0, amount * scale));
    this.kickX = Math.max(-9, Math.min(9, this.kickX + Math.cos(angle) * mag * 0.45));
    this.kickY = Math.max(-9, Math.min(9, this.kickY + Math.sin(angle) * mag * 0.45));
    this.kickVx += Math.cos(angle) * mag * 14;
    this.kickVy += Math.sin(angle) * mag * 14;
  }

  /**
   * 急反転時の姿勢制御スラスター極小バーニア噴射
   */
  spawnAttitudeJet(x, y, jetAngle, color = '#6ef7ff') {
    if (this.boostCones.length >= 16) this.boostCones.shift();
    this.boostCones.push({
      x: x + Math.cos(jetAngle) * 11,
      y: y + Math.sin(jetAngle) * 11,
      angle: jetAngle,
      length: 26,
      width: 11,
      color,
      life: 0.11,
      maxLife: 0.11,
    });
    this.spawnSparks(x + Math.cos(jetAngle) * 12, y + Math.sin(jetAngle) * 12, 4, {
      color,
      secondaryColor: '#ffffff',
      angle: jetAngle,
      spread: 0.45,
      speedMin: 120,
      speedMax: 260,
      lifeMin: 0.05,
      lifeMax: 0.11,
      length: 9,
      width: 1.8,
      drag: 0.88,
    });
    this.audio.playAttitudeJet();
  }

  /**
   * 弾丸かすり（グレイズ）の極小シアン火花＆風切り音
   */
  spawnGrazeSpark(x, y, bulletAngle) {
    this.spawnSparks(x, y, 5, {
      color: '#6ef7ff',
      secondaryColor: '#ffffff',
      angle: bulletAngle + Math.PI * 0.5 * (Math.random() < 0.5 ? 1 : -1),
      spread: 1.1,
      speedMin: 130,
      speedMax: 300,
      lifeMin: 0.06,
      lifeMax: 0.14,
      length: 11,
      width: 1.9,
      drag: 0.86,
    });
    this.spawnRing(x, y, 4, 22, '#6ef7ff', 1.6, 0.12);
    this.audio.playGraze();
  }

  /**
   * 体幹残25%以下（ブレイク・リーチ）の不安定琥珀スパーク
   */
  spawnBreakReachSpark(x, y, radius = 48) {
    const a = Math.random() * Math.PI * 2;
    const r = radius * (0.55 + Math.random() * 0.45);
    const sx = x + Math.cos(a) * r;
    const sy = y + Math.sin(a) * r;
    this.spawnSparks(sx, sy, 3, {
      color: '#ffe066',
      secondaryColor: '#ffffff',
      angle: a,
      spread: 1.4,
      speedMin: 90,
      speedMax: 250,
      lifeMin: 0.07,
      lifeMax: 0.16,
      length: 10,
      width: 2.0,
      drag: 0.88,
    });
  }

  /**
   * ライフル発射時の極小真鍮薬莢（0.55秒でフェードアウト・背景レイヤー描画）
   */
  spawnShellCasing(x, y, gunAngle) {
    if (this.casings.length >= 42) this.casings.shift();
    const ejectAngle = gunAngle + Math.PI * 0.52 + (Math.random() - 0.5) * 0.42;
    const spd = 65 + Math.random() * 75;
    const life = 0.46 + Math.random() * 0.2;
    this.casings.push({
      x: x + Math.cos(gunAngle) * 10,
      y: y + Math.sin(gunAngle) * 10,
      vx: Math.cos(ejectAngle) * spd,
      vy: Math.sin(ejectAngle) * spd,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() < 0.5 ? 1 : -1) * (10 + Math.random() * 14),
      life,
      maxLife: life,
    });
  }

  /**
   * ミサイル飛行時の薄い白煙トレイル（1.1秒で霧散・背景レイヤー描画）
   */
  spawnMissileSmoke(x, y, angle, isPlayer = false) {
    if (this.smokeTraces.length >= 64) this.smokeTraces.shift();
    const back = angle + Math.PI + (Math.random() - 0.5) * 0.4;
    const life = 0.85 + Math.random() * 0.35;
    this.smokeTraces.push({
      x: x + Math.cos(back) * 6,
      y: y + Math.sin(back) * 6,
      vx: Math.cos(back) * (14 + Math.random() * 18),
      vy: Math.sin(back) * (14 + Math.random() * 18),
      startR: isPlayer ? 3.2 : 4.0,
      endR: isPlayer ? 11 : 14,
      tint: isPlayer ? '140, 175, 198' : '165, 150, 142',
      life,
      maxLife: life,
    });
  }

  /**
   * 強攻撃直前の収束レッド・ロックオン警告枠＋「ピピッ！」警告ビープ
   */
  spawnLockOnWarning(x, y, radius = 58, duration = 0.42, color = '#ff3b5c', playBeep = true, urgency = 1) {
    if (this.lockWarnings.length >= 10) this.lockWarnings.shift();
    this.lockWarnings.push({
      x,
      y,
      radius,
      color,
      life: duration,
      maxLife: duration,
      urgency,
    });
    if (playBeep) {
      this.audio.playDangerBeep(urgency);
    }
  }

  /**
   * ボスHP50%以下の損傷表現（断続的な黒煙＋電気スパーク／床焦げ跡はなし）
   */
  spawnBossDamageSmoke(x, y, radius = 48) {
    const a = Math.random() * Math.PI * 2;
    const dist = Math.random() * radius * 0.72;
    const sx = x + Math.cos(a) * dist;
    const sy = y + Math.sin(a) * dist;
    if (this.plumes.length < 44) {
      const life = 0.48 + Math.random() * 0.34;
      this.plumes.push({
        x: sx,
        y: sy,
        vx: (Math.random() - 0.5) * 32,
        vy: -22 - Math.random() * 28,
        startR: 6 + Math.random() * 5,
        endR: 20 + Math.random() * 14,
        coreColor: '#ff7b3b',
        smokeOnly: true,
        life,
        maxLife: life,
      });
    }
    if (Math.random() < 0.62) {
      this.spawnSparks(sx, sy, 4, {
        color: '#ffe066',
        secondaryColor: '#5cf2ff',
        speedMin: 80,
        speedMax: 240,
        spread: Math.PI * 2,
        lifeMin: 0.08,
        lifeMax: 0.18,
        length: 9,
        width: 2.0,
      });
    }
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
    const sx = EFFECT_CONFIG.shakeEnabled ? this.shakeX : 0;
    const sy = EFFECT_CONFIG.shakeEnabled ? this.shakeY : 0;
    return { x: sx + this.kickX, y: sy + this.kickY };
  }

  addFlash(color, alpha, duration) {
    const scale = EFFECT_CONFIG.reduceFlash ? 0.28 : 1.0;
    const effAlpha = alpha * scale;
    if (effAlpha <= 0.005) return;
    this.flashes.push({
      color,
      alpha: effAlpha,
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

    const MAX_SPARKS = 180;
    const allowed = Math.min(count, Math.max(0, MAX_SPARKS - this.sparks.length + Math.min(count, 30)));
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
    if (this.rings.length >= 22) this.rings.shift();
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
    if (this.slashes.length >= 24) this.slashes.shift();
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

  playBreakAssaultStrike(x1, y1, x2, y2, targetRadius = 24, isFinal = false) {
    if (this.dashLines.length >= 24) this.dashLines.shift();
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const dur = isFinal ? 0.28 : 0.21;
    this.dashLines.push({
      x1,
      y1,
      x2,
      y2,
      angle,
      starSize: Math.max(36, targetRadius * 2.0) * (isFinal ? 1.25 : 1.0),
      isFinal,
      life: dur,
      maxLife: dur,
    });
    this.spawnRing(x2, y2, Math.max(10, targetRadius * 0.5), targetRadius + (isFinal ? 64 : 42), '#ffe066', isFinal ? 5.5 : 3.5, isFinal ? 0.24 : 0.17);
    this.spawnSparks(x2, y2, isFinal ? 14 : 7, {
      color: '#ffe066',
      secondaryColor: '#ffffff',
      angle,
      spread: Math.PI * 0.85,
      speedMin: 220,
      speedMax: 560,
      lifeMin: 0.1,
      lifeMax: 0.22,
      length: 16,
      width: 2.6,
    });
    if (isFinal) {
      this.addFlash('#ffe066', 0.18, 0.14);
    }
    this.audio.playBreakAssaultStrike(isFinal);
  }

  spawnAfterimage(x, y, radius, angle, color = '#4ce8ff', duration = 0.2) {
    if (this.afterimages.length >= 20) this.afterimages.shift();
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
    if (this.texts.length >= 24) this.texts.shift();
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
    if (typeof this.onParrySuccess === 'function') this.onParrySuccess('melee');
    this.addShake(EFFECT_CONFIG.shakeParryMelee);
    this.addDirectionalKick(angle + Math.PI, 5.6);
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
    if (typeof this.onParrySuccess === 'function') this.onParrySuccess('bullet');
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

  playBodyCollision(x, y, angle, isBoss = false) {
    this.addShake(isBoss ? 5.5 : 2.8);
    this.spawnRing(
      x,
      y,
      8,
      isBoss ? 58 : 42,
      isBoss ? '#ffb347' : '#7ee8fa',
      isBoss ? 3.5 : 2.5,
      isBoss ? 0.2 : 0.15
    );
    this.spawnSparks(x, y, isBoss ? 14 : 9, {
      color: isBoss ? '#ffd180' : '#b8f4ff',
      secondaryColor: isBoss ? '#ff8c42' : '#38d9ff',
      speedMin: isBoss ? 140 : 110,
      speedMax: isBoss ? 360 : 280,
      angle,
      spread: Math.PI * 1.35,
      lifeMin: 0.1,
      lifeMax: isBoss ? 0.26 : 0.2,
      length: isBoss ? 11 : 8,
      width: isBoss ? 2.4 : 1.9,
    });
    this.audio.playBodyCollision(isBoss);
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

  playSaberSwing(x, y, angle, arcAngle, radius, swingDir, color = '#5cf2ff') {
    this.spawnSlashArc(x, y, angle, arcAngle, radius, color, 0.16, swingDir, false);
    this.audio.playSaberSwing();
  }

  /**
   * 黄金ユニークドロップ柱演出（天まで貫く光の柱＋魔法陣＋上昇粒子＋専用SE）
   */
  spawnUniqueDropPillar(x, y, label = '★ UNIQUE DROP !!') {
    this.dropPillars.push({
      x,
      y,
      label,
      life: 3.6,
      maxLife: 3.6,
      color: '#fbbf24',
    });
    this.addShake(9);
    this.addFlash('#fbbf24', 0.28, 0.32);
    this.spawnRing(x, y, 14, 185, '#fbbf24', 7, 0.58);
    this.spawnRing(x, y, 8, 125, '#fffbeb', 4, 0.44);
    this.spawnSparks(x, y, 36, {
      color: '#fbbf24',
      secondaryColor: '#fffbeb',
      speedMin: 120,
      speedMax: 460,
      spread: Math.PI * 2,
      lifeMin: 0.28,
      lifeMax: 0.72,
      length: 18,
      width: 3.0,
    });
    this.spawnFloatingText(x, y - 78, label, '#fef08a', 1.38, 1.9);
    if (this.audio && typeof this.audio.playUniqueDrop === 'function') {
      this.audio.playUniqueDrop();
    }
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

  playEnemySweep(x, y, angle, range, arcAngle) {
    this.playEnemySwing(x, y, angle, arcAngle, range, 1, false);
  }

  playHitEnemy(x, y, damage, isBreakCrit = false, postureReach = 0) {
    if (typeof this.onDamageDealt === 'function' && damage > 0) this.onDamageDealt(damage, isBreakCrit);
    this.addShake(isBreakCrit ? EFFECT_CONFIG.shakeHitEnemyBreak : EFFECT_CONFIG.shakeHitEnemy);
    this.spawnSparks(x, y, isBreakCrit ? 20 : EFFECT_CONFIG.hitSparkCount, {
      color: isBreakCrit ? '#ffe066' : postureReach > 0.01 ? '#ffe8a3' : '#ffffff',
      secondaryColor: isBreakCrit ? '#ff9f43' : postureReach > 0.01 ? '#ffb347' : '#5cf2ff',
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
    const dmgMode = EFFECT_CONFIG.damageNumberMode || 'all';
    if (dmgMode === 'all' || (dmgMode === 'crit' && isBreakCrit)) {
      const label = isBreakCrit ? `${Math.round(damage)}!` : `${Math.round(damage)}`;
      this.spawnFloatingText(
        x + (Math.random() - 0.5) * 18,
        y - 24,
        label,
        isBreakCrit ? '#ffe066' : '#e6f7ff',
        isBreakCrit ? 1.25 : 0.95,
        0.55
      );
    }
    this.audio.playHitEnemy(isBreakCrit, postureReach);
  }

  // UI操作SEラッパー
  playUiHover() { this.audio.playUiHover(); }
  playUiClick() { this.audio.playUiClick(); }
  playUiCancel() { this.audio.playUiCancel(); }
  playUiTab() { this.audio.playUiTab(); }
  playUiEquip() { this.audio.playUiEquip(); }
  playUiModRotate() { this.audio.playUiModRotate(); }
  playUiPatch() { this.audio.playUiPatch(); }
  playUiSkill() { this.audio.playUiSkill(); }
  playUiUnlock() { this.audio.playUiUnlock(); }
  playUiError() { this.audio.playUiError(); }

  playHitPlayer(x, y, hitAngle = null) {
    if (typeof this.onPlayerDamaged === 'function') this.onPlayerDamaged();
    this.addShake(EFFECT_CONFIG.shakeHitPlayer);
    this.addDirectionalKick(Number.isFinite(hitAngle) ? hitAngle : Math.PI * 0.5, 5.4);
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

  playDodge(x, y, radius, angle, moveAngle = angle, boostColor = '#5cf2ff') {
    const jetAngle = (Number.isFinite(moveAngle) ? moveAngle : angle) + Math.PI;
    this.addDirectionalKick(jetAngle, 3.8, true);
    this.spawnRing(x, y, radius * 0.65, radius * 2.3, boostColor, 2.8, 0.17);
    this.spawnAfterimage(x, y, radius, angle, boostColor, 0.2);

    // クイックブースト噴射コーン（進行方向と逆向きに強烈なバーニア炎を噴射）
    if (this.boostCones.length >= 16) this.boostCones.shift();
    this.boostCones.push({
      x: x + Math.cos(jetAngle) * (radius * 0.45),
      y: y + Math.sin(jetAngle) * (radius * 0.45),
      angle: jetAngle,
      length: 58,
      width: 24,
      color: boostColor,
      life: 0.19,
      maxLife: 0.19,
    });

    // 高速噴射ジェット火花（後方へ鋭く収束噴射）
    this.spawnSparks(
      x + Math.cos(jetAngle) * (radius * 0.5),
      y + Math.sin(jetAngle) * (radius * 0.5),
      16,
      {
        color: boostColor,
        secondaryColor: '#ffffff',
        angle: jetAngle,
        spread: 0.54,
        speedMin: 220,
        speedMax: 560,
        lifeMin: 0.09,
        lifeMax: 0.2,
        length: 20,
        width: 2.8,
        drag: 0.9,
      }
    );
    this.audio.playDodge();
  }

  spawnDodgeBoostTrail(x, y, moveAngle, boostColor = '#5cf2ff') {
    const jetAngle = moveAngle + Math.PI;
    const perpX = -Math.sin(moveAngle);
    const perpY = Math.cos(moveAngle);
    // 左右バーニアから噴射ストリークを連続生成
    for (const side of [-1, 1]) {
      const ox = x + Math.cos(jetAngle) * 10 + perpX * side * 6;
      const oy = y + Math.sin(jetAngle) * 10 + perpY * side * 6;
      this.spawnSparks(ox, oy, 2, {
        color: boostColor,
        secondaryColor: '#ffffff',
        angle: jetAngle,
        spread: 0.28,
        speedMin: 180,
        speedMax: 380,
        lifeMin: 0.06,
        lifeMax: 0.13,
        length: 16,
        width: 2.3,
        drag: 0.88,
      });
    }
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
    this.addDirectionalKick(Math.PI * 0.5, 6.5);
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

  // ---- ボス撃破スローモーション崩壊エフェクト ----

  spawnDebris(x, y, count, opts = {}) {
    const {
      speedMin = 90,
      speedMax = 380,
      sizeMin = 5,
      sizeMax = 15,
      lifeMin = 0.65,
      lifeMax = 1.45,
      color = '#2b3446',
      hotColor = '#ff7b3b',
      drag = 0.965,
    } = opts;
    const MAX_DEBRIS = 96;
    if (this.debris.length + count > MAX_DEBRIS) {
      this.debris.splice(0, Math.min(this.debris.length, this.debris.length + count - MAX_DEBRIS));
    }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const sz = sizeMin + Math.random() * (sizeMax - sizeMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      const sides = 3 + Math.floor(Math.random() * 3);
      const verts = [];
      for (let k = 0; k < sides; k++) {
        const va = (k / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
        const vr = sz * (0.55 + Math.random() * 0.55);
        verts.push([Math.cos(va) * vr, Math.sin(va) * vr]);
      }
      this.debris.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 24,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
        verts,
        color: Math.random() < 0.72 ? color : '#475569',
        hotColor: Math.random() < 0.6 ? hotColor : '#ffe066',
        drag,
        life,
        maxLife: life,
      });
    }
  }

  spawnFirePlume(x, y, startR, endR, duration = 0.62, coreColor = '#ff9f43') {
    const MAX_PLUMES = 48;
    if (this.plumes.length >= MAX_PLUMES) this.plumes.shift();
    this.plumes.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 42,
      vy: (Math.random() - 0.5) * 42,
      startR,
      endR,
      coreColor,
      life: duration,
      maxLife: duration,
    });
  }

  playBossKillStart(x, y, radius = 38) {
    this.addShake(14);
    this.addFlash('#fff4d6', 0.42, 0.24);
    this.spawnRing(x, y, radius * 0.4, radius * 3.8, '#ffffff', 7, 0.45);
    this.spawnRing(x, y, radius * 0.25, radius * 2.8, '#ff6b35', 5, 0.36);
    this.spawnFirePlume(x, y, radius * 0.3, radius * 1.45, 0.55, '#ffe066');
    this.spawnDebris(x, y, 10, {
      speedMin: 110,
      speedMax: 340,
      sizeMin: 5,
      sizeMax: 12,
      lifeMin: 0.7,
      lifeMax: 1.35,
    });
    this.spawnSparks(x, y, 36, {
      color: '#ffe066',
      secondaryColor: '#ff5e3a',
      speedMin: 150,
      speedMax: 580,
      spread: Math.PI * 2,
      lifeMin: 0.28,
      lifeMax: 0.75,
      length: 20,
      width: 3.4,
    });
    this.audio.playBossKillImpact();
  }

  playBossSecondaryExplosion(x, y, radius = 38, idx = 0) {
    const ox = x + (Math.random() - 0.5) * radius * 1.45;
    const oy = y + (Math.random() - 0.5) * radius * 1.45;
    this.addShake(8.5 + idx * 1.1);
    this.addFlash('#ff7b3b', 0.16, 0.14);
    this.spawnRing(ox, oy, 8, radius * (1.7 + idx * 0.22), idx % 2 === 0 ? '#ff7b3b' : '#ffe066', 4.5, 0.34);
    this.spawnFirePlume(ox, oy, 10, radius * (1.05 + Math.random() * 0.45), 0.58, idx % 2 === 0 ? '#ff7b3b' : '#ffd166');
    this.spawnFirePlume(ox + (Math.random() - 0.5) * 16, oy + (Math.random() - 0.5) * 16, 7, radius * 0.85, 0.68, '#ff4d4d');
    this.spawnDebris(ox, oy, 7, {
      speedMin: 95,
      speedMax: 320,
      sizeMin: 5,
      sizeMax: 13,
      lifeMin: 0.65,
      lifeMax: 1.25,
    });
    this.spawnSparks(ox, oy, 20, {
      color: '#ff9f43',
      secondaryColor: '#ffffff',
      speedMin: 140,
      speedMax: 490,
      spread: Math.PI * 2,
      lifeMin: 0.22,
      lifeMax: 0.58,
      length: 16,
      width: 3,
    });
    this.audio.playBossSecondaryBlast(idx);
  }

  playBossFinalDetonation(x, y, radius = 38) {
    this.addShake(22);
    this.addFlash('#ffffff', 0.62, 0.34);
    this.addFlash('#ff6a2b', 0.34, 0.55);
    this.spawnRing(x, y, radius * 0.3, radius * 6.8, '#ffffff', 10, 0.62);
    this.spawnRing(x, y, radius * 0.2, radius * 5.2, '#ff8c2b', 8, 0.55);
    this.spawnRing(x, y, radius * 0.1, radius * 3.6, '#ffe066', 5, 0.42);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.35;
      const d = radius * (0.2 + Math.random() * 0.95);
      this.spawnFirePlume(
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        14,
        radius * (1.35 + Math.random() * 0.9),
        0.72 + Math.random() * 0.38,
        i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ff9f43' : '#ff4d4d'
      );
    }
    this.spawnDebris(x, y, 28, {
      speedMin: 130,
      speedMax: 520,
      sizeMin: 6,
      sizeMax: 17,
      lifeMin: 0.85,
      lifeMax: 1.65,
      drag: 0.96,
    });
    this.spawnSparks(x, y, 64, {
      color: '#ffe066',
      secondaryColor: '#ff5233',
      speedMin: 180,
      speedMax: 760,
      spread: Math.PI * 2,
      lifeMin: 0.32,
      lifeMax: 0.95,
      length: 24,
      width: 3.8,
    });
    this.audio.playBossFinalDetonation();
  }

  playMissionStart(x, y, accentColor = '#4ce8ff') {
    this.addShake(4.5);
    this.addFlash(accentColor, 0.14, 0.16);
    this.spawnRing(x, y, 10, 95, accentColor, 4.5, 0.28);
    this.spawnRing(x, y, 6, 58, '#ffffff', 2.5, 0.2);
    this.spawnSparks(x, y, 16, {
      color: accentColor,
      secondaryColor: '#ffffff',
      angle: Math.PI,
      spread: 0.95,
      speedMin: 160,
      speedMax: 480,
      lifeMin: 0.12,
      lifeMax: 0.28,
      length: 18,
      width: 2.6,
    });
    this.audio.playMissionStart();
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

    // 指向性キックのバネ減衰更新（ヒットストップ中でも滑らかに収束）
    const kickDt = Math.min(0.05, dt);
    const stiffness = 240;
    const damping = 22;
    this.kickVx += (-stiffness * this.kickX - damping * this.kickVx) * kickDt;
    this.kickVy += (-stiffness * this.kickY - damping * this.kickVy) * kickDt;
    this.kickX += this.kickVx * kickDt;
    this.kickY += this.kickVy * kickDt;
    if (Math.hypot(this.kickX, this.kickY) < 0.04 && Math.hypot(this.kickVx, this.kickVy) < 0.5) {
      this.kickX = 0;
      this.kickY = 0;
      this.kickVx = 0;
      this.kickVy = 0;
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

    for (let i = this.dashLines.length - 1; i >= 0; i--) {
      this.dashLines[i].life -= simDt;
      if (this.dashLines[i].life <= 0) this.dashLines.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= simDt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.boostCones.length - 1; i >= 0; i--) {
      this.boostCones[i].life -= simDt;
      if (this.boostCones[i].life <= 0) this.boostCones.splice(i, 1);
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= simDt;
      if (d.life <= 0) {
        this.debris.splice(i, 1);
        continue;
      }
      const damp = Math.pow(d.drag, simDt * 60);
      d.vx *= damp;
      d.vy *= damp;
      d.x += d.vx * simDt;
      d.y += d.vy * simDt;
      d.rot += d.vRot * simDt;
    }

    for (let i = this.plumes.length - 1; i >= 0; i--) {
      const pl = this.plumes[i];
      pl.life -= simDt;
      if (pl.life <= 0) {
        this.plumes.splice(i, 1);
        continue;
      }
      pl.x += pl.vx * simDt;
      pl.y += pl.vy * simDt;
    }

    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.life -= simDt;
      if (c.life <= 0) {
        this.casings.splice(i, 1);
        continue;
      }
      const damp = Math.pow(0.92, simDt * 60);
      c.vx *= damp;
      c.vy *= damp;
      c.x += c.vx * simDt;
      c.y += c.vy * simDt;
      c.rot += c.vRot * simDt;
    }

    for (let i = this.smokeTraces.length - 1; i >= 0; i--) {
      const sm = this.smokeTraces[i];
      sm.life -= simDt;
      if (sm.life <= 0) {
        this.smokeTraces.splice(i, 1);
        continue;
      }
      sm.x += sm.vx * simDt;
      sm.y += sm.vy * simDt;
      sm.vx *= Math.pow(0.95, simDt * 60);
      sm.vy *= Math.pow(0.95, simDt * 60);
    }

    for (let i = this.lockWarnings.length - 1; i >= 0; i--) {
      this.lockWarnings[i].life -= dt;
      if (this.lockWarnings[i].life <= 0) this.lockWarnings.splice(i, 1);
    }

    for (let i = this.dropPillars.length - 1; i >= 0; i--) {
      this.dropPillars[i].life -= dt;
      if (this.dropPillars[i].life <= 0) this.dropPillars.splice(i, 1);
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

  /**
   * 視認性を汚さない背景レイヤー用の一時的戦場痕跡（極小薬莢・薄いミサイル煙）
   */
  drawBackgroundTraces(ctx) {
    if (this.smokeTraces.length > 0) {
      ctx.save();
      for (const sm of this.smokeTraces) {
        const p = 1 - sm.life / sm.maxLife;
        const rad = sm.startR + (sm.endR - sm.startR) * (1 - Math.pow(1 - p, 2));
        const alpha = Math.max(0, (1 - p) * 0.16);
        ctx.fillStyle = `rgba(${sm.tint}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.casings.length > 0) {
      ctx.save();
      for (const c of this.casings) {
        const t = c.life / c.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 1.4) * 0.55;
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = '#a89060';
        ctx.fillRect(-2.4, -1.0, 4.8, 2.0);
        ctx.fillStyle = '#e5cf99';
        ctx.fillRect(0.6, -0.8, 1.5, 1.6);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  drawWorld(ctx) {
    const allyAlpha = Math.max(0.2, Math.min(1, Number(EFFECT_CONFIG.allyEffectAlpha) || 1));
    ctx.save();
    ctx.globalAlpha = allyAlpha;
    // 回避残像（トップダウン人型シルエット）
    for (const img of this.afterimages) {
      const t = img.life / img.maxLife;
      const sc = (img.radius / 18) * (0.88 + 0.14 * t);
      ctx.save();
      ctx.globalAlpha = t * 0.44 * allyAlpha;
      ctx.translate(img.x, img.y);
      ctx.rotate(img.angle);
      ctx.scale(sc, sc);
      ctx.fillStyle = img.color;
      // 左右肩パイロン
      ctx.beginPath();
      ctx.moveTo(4, -14);
      ctx.lineTo(-15, -18);
      ctx.lineTo(-10, -8);
      ctx.lineTo(5, -7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, 14);
      ctx.lineTo(-15, 18);
      ctx.lineTo(-10, 8);
      ctx.lineTo(5, 7);
      ctx.closePath();
      ctx.fill();
      // 胴体＋頭部シルエット
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(7, -8);
      ctx.lineTo(-12, -6);
      ctx.lineTo(-15, 0);
      ctx.lineTo(-12, 6);
      ctx.lineTo(7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 回避クイックブースト噴射コーン（多層バーニアプラズマ）
    if (this.boostCones.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const bc of this.boostCones) {
        const t = bc.life / bc.maxLife;
        const p = 1 - t;
        const len = bc.length * (0.72 + 0.55 * p);
        const wid = bc.width * (0.55 + 0.45 * t);
        ctx.save();
        ctx.translate(bc.x, bc.y);
        ctx.rotate(bc.angle);

        // 外側プラズマ噴射フレア
        const outerGrad = ctx.createLinearGradient(0, 0, len, 0);
        outerGrad.addColorStop(0, bc.color);
        outerGrad.addColorStop(0.55, bc.color);
        outerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = t * 0.72 * allyAlpha;
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.moveTo(0, -wid * 0.35);
        ctx.lineTo(len, 0);
        ctx.lineTo(0, wid * 0.35);
        ctx.closePath();
        ctx.fill();

        // 中心の白熱ジェットコア
        const innerLen = len * 0.68;
        const innerGrad = ctx.createLinearGradient(0, 0, innerLen, 0);
        innerGrad.addColorStop(0, '#ffffff');
        innerGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.globalAlpha = t * 0.92 * allyAlpha;
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.moveTo(0, -wid * 0.16);
        ctx.lineTo(innerLen, 0);
        ctx.lineTo(0, wid * 0.16);
        ctx.closePath();
        ctx.fill();

        // 噴射口リング閃光
        ctx.globalAlpha = t * 0.8 * allyAlpha;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(2, 0, 5.5 * t + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 煙・火球プルーム（ボス爆散煙＆炎）
    if (this.plumes.length > 0) {
      for (const pl of this.plumes) {
        const p = 1 - pl.life / pl.maxLife;
        const ease = 1 - Math.pow(1 - p, 2.4);
        const rad = pl.startR + (pl.endR - pl.startR) * ease;
        // 外側の黒煙リング
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.58) * allyAlpha;
        ctx.fillStyle = '#14171f';
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 内側の高温火球コア（前半は白熱→オレンジへ減衰／黒煙専用プルームはスキップ）
        if (!pl.smokeOnly && p < 0.72) {
          const coreAlpha = Math.max(0, (1 - p / 0.72) * 0.85);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = coreAlpha * allyAlpha;
          const grad = ctx.createRadialGradient(pl.x, pl.y, 1, pl.x, pl.y, rad * 0.78);
          grad.addColorStop(0, '#fff7dc');
          grad.addColorStop(0.45, pl.coreColor);
          grad.addColorStop(1, 'rgba(255, 68, 24, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pl.x, pl.y, rad * 0.78, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 飛散装甲デブリ（灼熱エッジ付きポリゴン破片）
    if (this.debris.length > 0) {
      for (const d of this.debris) {
        const t = d.life / d.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 1.7) * allyAlpha;
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.beginPath();
        for (let i = 0; i < d.verts.length; i++) {
          const [vx, vy] = d.verts[i];
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fillStyle = d.color;
        ctx.fill();
        ctx.strokeStyle = t > 0.35 ? d.hotColor : '#64748b';
        ctx.lineWidth = t > 0.4 ? 2.2 : 1.2;
        ctx.stroke();
        ctx.restore();
      }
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
      ctx.globalAlpha = alpha * 0.42 * allyAlpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR, startA, endA);
      ctx.arc(s.x, s.y, innerR, endA, startA, true);
      ctx.closePath();
      ctx.fill();

      // 鋭い外縁ブレードライン
      ctx.globalAlpha = alpha * 0.95 * allyAlpha;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (s.isHeavy ? 7 : 5) * (1 - p * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR - 2, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = s.color;
      ctx.lineWidth = (s.isHeavy ? 13 : 10) * (1 - p * 0.4);
      ctx.globalAlpha = alpha * 0.65 * allyAlpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, outerR - 4, startA, endA);
      ctx.stroke();

      ctx.restore();
    }

    // 衝撃波リング（単一コンポジット切替で軽量バッチ描画）
    if (this.rings.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const r of this.rings) {
        const p = 1 - r.life / r.maxLife;
        const easeOut = 1 - Math.pow(1 - p, 3);
        const rad = r.startRadius + (r.endRadius - r.startRadius) * easeOut;
        ctx.globalAlpha = Math.max(0, 1 - p) * allyAlpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1, r.lineWidth * (1 - p * 0.7));
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ブレイク突撃（CL-58-01）専用 黄金閃光ライン＆クロススターバースト
    if (this.dashLines.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const dl of this.dashLines) {
        const p = 1 - dl.life / dl.maxLife;
        const alpha = Math.max(0, 1 - p * p);

        // 突撃軌道閃光（外光＋白芯）
        ctx.globalAlpha = alpha * 0.72 * allyAlpha;
        ctx.strokeStyle = '#ffbe33';
        ctx.lineWidth = (dl.isFinal ? 13 : 9) * (1 - p * 0.55);
        ctx.beginPath();
        ctx.moveTo(dl.x1, dl.y1);
        ctx.lineTo(dl.x2, dl.y2);
        ctx.stroke();

        ctx.globalAlpha = alpha * allyAlpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (dl.isFinal ? 4.5 : 3) * (1 - p * 0.5);
        ctx.beginPath();
        ctx.moveTo(dl.x1, dl.y1);
        ctx.lineTo(dl.x2, dl.y2);
        ctx.stroke();

        // 単体着弾点のクロス閃光スターバースト
        const sz = dl.starSize * (0.65 + 0.55 * (1 - p));
        const a1 = dl.angle + Math.PI * 0.25;
        const a2 = dl.angle - Math.PI * 0.25;
        ctx.globalAlpha = alpha * 0.9 * allyAlpha;
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = (dl.isFinal ? 6 : 4) * (1 - p * 0.5);
        ctx.beginPath();
        ctx.moveTo(dl.x2 - Math.cos(a1) * sz, dl.y2 - Math.sin(a1) * sz);
        ctx.lineTo(dl.x2 + Math.cos(a1) * sz, dl.y2 + Math.sin(a1) * sz);
        ctx.moveTo(dl.x2 - Math.cos(a2) * sz * 0.78, dl.y2 - Math.sin(a2) * sz * 0.78);
        ctx.lineTo(dl.x2 + Math.cos(a2) * sz * 0.78, dl.y2 + Math.sin(a2) * sz * 0.78);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = (dl.isFinal ? 2.6 : 1.8) * (1 - p * 0.5);
        ctx.beginPath();
        ctx.moveTo(dl.x2 - Math.cos(a1) * sz * 0.85, dl.y2 - Math.sin(a1) * sz * 0.85);
        ctx.lineTo(dl.x2 + Math.cos(a1) * sz * 0.85, dl.y2 + Math.sin(a1) * sz * 0.85);
        ctx.moveTo(dl.x2 - Math.cos(a2) * sz * 0.65, dl.y2 - Math.sin(a2) * sz * 0.65);
        ctx.lineTo(dl.x2 + Math.cos(a2) * sz * 0.65, dl.y2 + Math.sin(a2) * sz * 0.65);
        ctx.stroke();
      }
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

        ctx.globalAlpha = Math.min(1, p * 1.8) * (1 - p * 0.25) * allyAlpha;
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

      ctx.globalAlpha = Math.min(1, t * 1.4) * allyAlpha;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = sp.width * (0.4 + 0.6 * t);
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - dirX * len, sp.y - dirY * len);
      ctx.stroke();
    }
    ctx.restore();

    // 強攻撃ロックオン警告枠（四隅ブラケットが目標へ鋭く収束）
    ctx.restore();

    // 警告ロックオンブラケット（常にフル視認性）
    if (this.lockWarnings.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const lw of this.lockWarnings) {
        const p = 1 - lw.life / lw.maxLife;
        const ease = 1 - Math.pow(1 - p, 3);
        const boxR = lw.radius * (1.88 - 0.96 * ease);
        const arm = Math.max(10, lw.radius * 0.34);
        const alpha = p < 0.8 ? 0.92 : Math.max(0, (1 - p) / 0.2) * 0.92;
        const flash = p > 0.72 && Math.floor(p * 32) % 2 === 0;

        ctx.save();
        ctx.translate(lw.x, lw.y);
        ctx.globalAlpha = alpha * allyAlpha;
        ctx.strokeStyle = flash ? '#ffffff' : lw.color;
        ctx.lineWidth = lw.urgency >= 2 ? 3.0 : 2.3;
        ctx.beginPath();
        // 4隅のシャープなロックオンブラケット
        ctx.moveTo(-boxR, -boxR + arm); ctx.lineTo(-boxR, -boxR); ctx.lineTo(-boxR + arm, -boxR);
        ctx.moveTo(boxR - arm, -boxR); ctx.lineTo(boxR, -boxR); ctx.lineTo(boxR, -boxR + arm);
        ctx.moveTo(boxR, boxR - arm); ctx.lineTo(boxR, boxR); ctx.lineTo(boxR - arm, boxR);
        ctx.moveTo(-boxR + arm, boxR); ctx.lineTo(-boxR, boxR); ctx.lineTo(-boxR, boxR - arm);
        ctx.stroke();

        // 収束クロス目盛り
        ctx.globalAlpha = alpha * 0.55;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-boxR - 8, 0); ctx.lineTo(-boxR + 4, 0);
        ctx.moveTo(boxR - 4, 0); ctx.lineTo(boxR + 8, 0);
        ctx.moveTo(0, -boxR - 8); ctx.lineTo(0, -boxR + 4);
        ctx.moveTo(0, boxR - 4); ctx.lineTo(0, boxR + 8);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 黄金ユニークドロップ柱（天まで伸びる光の柱＋底面黄金リング）
    if (this.dropPillars.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const nowT = performance.now() * 0.001;
      for (const dp of this.dropPillars) {
        const p = 1 - dp.life / dp.maxLife;
        const fadeIn = Math.min(1, p / 0.08);
        const fadeOut = dp.life < 0.7 ? dp.life / 0.7 : 1;
        const alpha = fadeIn * fadeOut;
        const pulse = 0.85 + 0.15 * Math.sin(nowT * 14);
        const colW = (54 + 14 * pulse) * fadeIn;

        // 外側黄金光柱
        const grad = ctx.createLinearGradient(dp.x - colW, dp.y, dp.x + colW, dp.y);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0)');
        grad.addColorStop(0.32, `rgba(251, 191, 36, ${0.42 * alpha})`);
        grad.addColorStop(0.5, `rgba(255, 251, 235, ${0.88 * alpha})`);
        grad.addColorStop(0.68, `rgba(251, 191, 36, ${0.42 * alpha})`);
        grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(dp.x - colW, 0, colW * 2, dp.y + 18);

        // 中心白金ビーム軸
        ctx.fillStyle = `rgba(255, 253, 240, ${0.9 * alpha})`;
        ctx.fillRect(dp.x - 4.5, 0, 9, dp.y + 12);

        // 地面の黄金魔法陣楕円リング
        ctx.save();
        ctx.translate(dp.x, dp.y);
        ctx.strokeStyle = `rgba(253, 224, 71, ${0.9 * alpha})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 56 * pulse, 24 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(251, 191, 36, ${0.55 * alpha})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(0, 0, 82, 34, 0, nowT * 3, nowT * 3 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 光柱に沿って上昇する黄金パーティクル
        for (let k = 0; k < 6; k++) {
          const rise = ((nowT * 1.4 + k * 0.17) % 1);
          const py = dp.y - rise * Math.min(dp.y, 440);
          const px = dp.x + Math.sin(nowT * 7 + k * 2.1) * (colW * 0.48);
          ctx.fillStyle = `rgba(254, 240, 138, ${(1 - rise) * alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // フローティングテキスト（共通描画設定をバッチ化）
    if (this.texts.length > 0) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 12, 20, 0.85)';
      const maxW = (ctx.canvas && ctx.canvas.width) ? (ctx.canvas.width / (ctx.getTransform ? Math.max(1, ctx.getTransform().a) : 1)) : 1100;
      const maxH = (ctx.canvas && ctx.canvas.height) ? (ctx.canvas.height / (ctx.getTransform ? Math.max(1, ctx.getTransform().d) : 1)) : 680;
      for (const ft of this.texts) {
        const t = ft.life / ft.maxLife;
        const pop = t > 0.8 ? 1 + (t - 0.8) * 1.8 : 1;
        ctx.globalAlpha = Math.min(1, t * 1.8);
        ctx.font = `900 ${Math.round(17 * ft.scale * pop)}px "Segoe UI", system-ui, sans-serif`;
        const halfW = Math.min(160, ctx.measureText(ft.text).width * 0.5 + 12);
        const drawX = Math.max(halfW, Math.min(maxW - halfW, ft.x));
        const drawY = Math.max(24, Math.min(maxH - 24, ft.y));
        ctx.strokeText(ft.text, drawX, drawY);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, drawX, drawY);
      }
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
