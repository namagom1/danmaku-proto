(function (NS) {
'use strict';

const PROG_SAVE_KEY = 'danmaku_proto_progress_v1';
const MAX_LEVEL = 100;
const HP_PER_LEVEL = 3;
const BASE_CRIT_MULTIPLIER_PCT = 150;
const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 10;

// ============================================================
// 基本スケーリング（旧難易度1〜10は廃止。エンドゲームのミッションキーで管理）
// ============================================================
function getDifficultyScaling() {
  return {
    level: 0,
    rank: 0,
    roman: '',
    hpMult: 1,
    postureMult: 1,
    damageMult: 1,
    extraConcurrentMobs: 0,
    spawnIntervalScale: 1,
    spawnBurstCount: 1,
    rewardMult: 1,
    enemySpeedMult: 1,
    enemyAilmentChancePct: 0,
    modDropMult: 1,
    goldGainMult: 1,
    equipDropMult: 1,
    xpGainMult: 1,
  };
}

// ============================================================
// メイン武装（近接武器スロット：セイバー / 熱武器ビーム）スペック定義
// ============================================================
const SABER_SPEC = {
  id: 'saber',
  slot: 'main',
  name: 'セイバー (SABER)',
  shortName: 'セイバー',
  categoryLabel: '近接 (メイン)',
  price: 0,
  damageTypeLabel: '物理ダメージ',
  damageTypes: ['physical'],
  weaponCategory: 'melee',
  subCategory: null,
  damage: 36,
  postureDamage: 4.8,
  critChance: 7,
  baseCycleTime: 0.295, // startup(0.045) + active(0.11) + recovery(0.14)
  energyCost: 14,
  range: 100,
  arcDeg: 118,
  magazineSize: null,
  reloadTime: null,
  desc: '【近接／近接スロット】前方に扇状の斬撃を放つメイン武装。物理ダメージ。ブレイク中の敵に大ダメージ。',
};

const BEAM_SPEC = {
  id: 'beam',
  slot: 'main',
  name: 'ビーム (BEAM)',
  shortName: 'ビーム',
  categoryLabel: '熱武器 (近接スロット)',
  price: 500,
  damageTypeLabel: '熱ダメージ',
  damageTypes: ['thermal'],
  weaponCategory: 'thermal_weapon',
  subCategory: 'beam',
  isHeatWeapon: true,
  damage: 34, // 毎秒熱ダメージ（DPS）
  postureDamage: 0, // 熱武器は体幹ダメージなし
  critChance: 0, // 熱武器は通常クリティカルしない
  tickInterval: 0.1, // ダメージ判定間隔（秒）
  energyCostPerSec: 26, // 照射中の継続消費エネルギー / 秒
  minEnergyToStart: 6, // 照射開始に必要な最低エネルギー
  range: 460, // ビーム（熱エリア）の長さ
  width: 34, // ビーム（熱エリア）の幅
  decayRate: 6.0, // 熱エリア離脱時の急速減衰係数（exp(-decayRate * dt)）
  magazineSize: null,
  reloadTime: null,
  desc: '【熱武器／近接スロット】攻撃ホールド中、エネルギーを継続消費してカーソルまたはロックオン方向へ熱エリアであるビームを照射。エリア内の敵は毎秒熱ダメージを受け、離れると急速に減衰する。',
};

const MAIN_WEAPON_CATALOG = {
  saber: SABER_SPEC,
  beam: BEAM_SPEC,
};

const MAIN_WEAPON_LIST = Object.values(MAIN_WEAPON_CATALOG);

// ============================================================
// 装備カタログ（すべて「機銃」カテゴリ・自動発射）
// ・ライフル：物理ダメージ
// ・ミサイル：爆破ダメージ（同一ターゲット多重ロック対応）
// ・パルス　：電磁ダメージ
// ============================================================
const EQUIPMENT_CATALOG = {
  rifle: {
    id: 'rifle',
    name: 'ライフル (RIFLE)',
    shortName: 'ライフル',
    categoryLabel: '機銃',
    price: 0,
    damageTypeLabel: '物理ダメージ',
    damageTypes: ['physical'],
    weaponCategory: 'gun',
    subCategory: 'rifle',
    magazineSize: 30,
    reloadTime: 1.5,
    fireInterval: 0.11,
    bulletSpeed: 980,
    bulletLifetime: 1.8,
    damage: 4.4,
    postureDamage: 0.8,
    critChance: 6,
    desc: '【初期装備／機銃／自動発射】ロックオンやカーソルに関係なく最も近い敵を自動狙撃。物理ダメージ。',
  },
  missile_pod: {
    id: 'missile_pod',
    name: 'ミサイル (MISSILE)',
    shortName: 'ミサイル',
    categoryLabel: '機銃',
    price: 500,
    damageTypeLabel: '爆破ダメージ',
    damageTypes: ['explosive'],
    weaponCategory: 'gun',
    subCategory: 'missile',
    magazineSize: 5,
    maxLocks: 5,
    lockRange: 440,
    blastRadius: 56,
    turnRate: 6.2,
    fireInterval: 0.35,
    reloadTime: 2.0,
    damage: 9.2,
    postureDamage: 4.0,
    critChance: 5,
    desc: '【機銃／自動発射】射程内の敵へマガジン全弾を自動多重ロックオンし一斉発射（敵1体なら全弾集中）。爆破ダメージ。',
  },
  pulse_emitter: {
    id: 'pulse_emitter',
    name: 'パルス (PULSE)',
    shortName: 'パルス',
    categoryLabel: '機銃',
    price: 500,
    damageTypeLabel: '電磁ダメージ',
    damageTypes: ['em'],
    weaponCategory: 'gun',
    subCategory: 'pulse',
    magazineSize: 4,
    fireInterval: 0.48,
    radius: 180,
    reloadTime: 1.35,
    damage: 36.0,
    postureDamage: 6.0,
    critChance: 9,
    desc: '【機銃／自動発射】範囲内に敵が入ると自機周辺を円形に自動攻撃。電磁ダメージ。',
  },
};

const EQUIPMENT_LIST = Object.values(EQUIPMENT_CATALOG);

/**
 * 武器の基礎スペック＋スキルツリー補正後の実効スペックを算出（表示用・戦闘用共通基準）
 */
function computeWeaponDisplayStats(spec, skillStats = null, modStats = null) {
  const s = skillStats || (NS.createEmptySkillStats ? NS.createEmptySkillStats() : null);
  const m = modStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
  const evalB = (base, bucket, minVal = 0) =>
    bucket && typeof NS.evalBucket === 'function' ? NS.evalBucket(base, bucket, minVal) : Math.max(minVal, base);

  const isMelee = spec.weaponCategory === 'melee';
  const isHeat = Boolean(spec.isHeatWeapon);
  const baseDamage = spec.damage || 0;
  let effDamage =
    typeof NS.calculateDamage === 'function'
      ? NS.calculateDamage(s, baseDamage, {
          weaponCategory: spec.weaponCategory,
          subCategory: spec.subCategory,
          damageTypes: spec.damageTypes || [],
          isMelee,
        })
      : baseDamage;
  effDamage *= m.damageMore || 1;
  if (isHeat) {
    effDamage *= (m.thermalDamageMore || 1) * (m.heatSpeedMore || 1);
  }

  // 体幹ダメージ
  const basePosture = spec.postureDamage || 0;
  const postureMult = (s && s.postureDamage ? evalB(1, s.postureDamage, 0.1) : 1) * (m.postureMore || 1);
  const effPosture = basePosture * postureMult;

  // 攻撃速度（全攻撃速度 + 近接速度 or 機銃攻撃速度 × MOD攻速乗算）
  const allSpdMult = s && s.allAttackSpeed ? evalB(1, s.allAttackSpeed, 0.2) : 1;
  const specSpdMult = isMelee
    ? s && s.meleeSpeed
      ? evalB(1, s.meleeSpeed, 0.25)
      : 1
    : isHeat
      ? 1
      : s && s.gunAttackSpeed
        ? evalB(1, s.gunAttackSpeed, 0.25)
        : 1;
  const modSpdMult = (m.attackSpeedMore || 1) * (spec.localSpeedMult || 1);
  const totalSpdMult = Math.max(0.2, allSpdMult * specSpdMult * modSpdMult);

  let baseAps = 0;
  let effAps = 0;
  let apsSuffix = '回/秒';
  if (isHeat) {
    baseAps = 1 / (spec.tickInterval || 0.1);
    effAps = baseAps * modSpdMult;
    apsSuffix = '判定/秒(持続)';
    effDamage *= modSpdMult;
  } else if (isMelee) {
    baseAps = 1 / (spec.baseCycleTime || 0.295);
    effAps = baseAps * totalSpdMult;
  } else if (spec.id === 'missile_pod') {
    const baseReload = spec.reloadTime || 2.0;
    const reloadSpdMult =
      (s && s.reloadSpeed ? evalB(1, s.reloadSpeed, 0.25) : 1) * (m.reloadSpeedMore || 1);
    const effReload = baseReload / reloadSpdMult;
    const baseMag = spec.magazineSize || 5;
    const effMag = Math.max(1, Math.round(evalB(baseMag, s?.magazineSize, 1) * (m.magazineMore || 1)));
    baseAps = baseMag / baseReload;
    effAps = effMag / Math.max(0.15, effReload / Math.max(1, totalSpdMult * 0.5 + 0.5));
    apsSuffix = '発/秒(斉射)';
  } else {
    baseAps = 1 / (spec.fireInterval || 0.5);
    effAps = baseAps * totalSpdMult;
    apsSuffix = spec.id === 'rifle' ? '発/秒' : '回/秒';
  }

  // マガジン数
  const baseMag = spec.magazineSize || null;
  const effMag = baseMag
    ? Math.max(1, Math.round(evalB(baseMag, s?.magazineSize, 1) * (m.magazineMore || 1)))
    : null;

  // リロード時間
  const baseReload = spec.reloadTime || null;
  const reloadSpdMult =
    (s && s.reloadSpeed ? evalB(1, s.reloadSpeed, 0.25) : 1) * (m.reloadSpeedMore || 1);
  const effReload = baseReload ? Math.max(0.15, baseReload / reloadSpdMult) : null;

  // 射程・範囲
  const allAreaMult = (s && s.allAttackArea ? evalB(1, s.allAttackArea, 0.3) : 1) * (m.areaMore || 1);
  const modRangeMult = m.rangeMore || 1;
  let rangeText = '—';
  let areaText = '—';
  if (isHeat) {
    const heatAreaMult = s && s.heatArea ? evalB(1, s.heatArea, 0.3) : 1;
    const effRange = Math.round((spec.range || 460) * (s && s.allAttackArea ? evalB(1, s.allAttackArea, 0.3) : 1) * heatAreaMult * modRangeMult);
    const effWidth = Math.round((spec.width || 34) * allAreaMult * heatAreaMult * (m.heatWidthMore || 1));
    rangeText = `${effRange} px`;
    areaText = `熱エリア幅 ${effWidth} px`;
    if (m.heatDecayBonusSec > 0) areaText += ` / 効果時間+${m.heatDecayBonusSec.toFixed(1)}秒`;
    if (m.meltdownVulnPct > 0) areaText += ` / 融解+${m.meltdownVulnPct}%`;
  } else if (isMelee) {
    const effRange = Math.round(evalB(spec.range, s?.meleeRange, 40) * (s && s.allAttackArea ? evalB(1, s.allAttackArea, 0.3) : 1) * modRangeMult);
    const effArc = Math.min(340, Math.round(evalB(spec.arcDeg, s?.meleeArc, 30) * allAreaMult));
    rangeText = `${effRange} px`;
    areaText = `近接攻撃角度 ${effArc}°`;
  } else if (spec.id === 'rifle') {
    const effBulletSpeed = Math.round(
      evalB(spec.bulletSpeed, s?.rifleBulletSpeed, 300) * (m.bulletSpeedMore || 1)
    );
    const gunRangeMult = evalB(1, s?.gunRange, 0.3) * modRangeMult;
    rangeText = `${Math.round(effBulletSpeed * spec.bulletLifetime * gunRangeMult)} px`;
    areaText = `弾速 ${effBulletSpeed} px/秒`;
  } else if (spec.id === 'missile_pod') {
    const effLock = Math.round(evalB(spec.lockRange, s?.gunRange, 150) * modRangeMult);
    const effBlast = Math.round(evalB(spec.blastRadius, s?.gunArea, 20) * allAreaMult);
    rangeText = `ロック ${effLock} px`;
    areaText = `爆風半径 ${effBlast} px`;
  } else if (spec.id === 'pulse_emitter') {
    const gunAreaMult = evalB(1, s?.gunArea, 0.3);
    const pulseAreaMult = evalB(1, s?.pulseArea, 0.3);
    const effRad = Math.round(spec.radius * gunAreaMult * pulseAreaMult * allAreaMult);
    rangeText = `半径 ${effRad} px`;
    areaText = `全周囲 360°`;
  }

  // MOD特殊特性を areaText に追記
  const modTags = [];
  if (m.extraProjectiles > 0) modTags.push(`マルチ+${m.extraProjectiles}`);
  if (m.splitCount > 0) modTags.push(`スプリットx${m.splitCount}`);
  if (m.pierce) modTags.push('貫通');
  if (m.ailmentChanceAddPct > 0) modTags.push(`異常+${m.ailmentChanceAddPct}%`);
  if (modTags.length > 0) {
    areaText += ` [${modTags.join(' / ')}]`;
  }

  // 消費エネルギー（セイバー：1回あたり / ビーム：毎秒）
  const baseEnergy = isHeat ? spec.energyCostPerSec : spec.energyCost || null;
  const modCostMult =
    Math.max(0.1, m.energyCostMore || 1) *
    (isHeat ? Math.max(0.1, m.heatEnergyCostMore || 1) : 1);
  const effEnergy = baseEnergy
    ? (isHeat
        ? evalB(evalB(baseEnergy, s?.heatEnergyCost, 0), s?.energyCost, 0)
        : evalB(evalB(baseEnergy, s?.meleeEnergyCost, 1), s?.energyCost, 0)) * modCostMult
    : null;
  const energyUnit = isHeat ? '/秒' : '';
  const damageUnit = isHeat ? '/秒' : '';
  const postureUnit = isHeat ? '/秒' : '';

  // 実効DPS・体幹DPS算出（リロード・マルチショット考慮）
  const extraProj = Math.max(0, m.extraProjectiles || 0);
  const projMult = isMelee ? 1 : 1 + extraProj;
  let effDps = 0;
  let effPostureDps = 0;
  if (isHeat) {
    effDps = effDamage * projMult;
    effPostureDps = s && s.heatDealsPosture ? effDps : 0;
  } else if (isMelee) {
    const meleeExtra = extraProj > 0 ? 1.5 : 1; // 背後追加攻撃含む目安
    effDps = effDamage * effAps * meleeExtra;
    effPostureDps = effPosture * effAps * meleeExtra;
  } else if (effMag && effReload) {
    if (spec.id === 'missile_pod') {
      const cycle = Math.max(0.2, effReload + (spec.fireInterval || 0.35) / totalSpdMult);
      effDps = (effDamage * (effMag + extraProj)) / cycle;
      effPostureDps = (effPosture * (effMag + extraProj)) / cycle;
    } else {
      const fireTime = effMag / Math.max(0.1, effAps);
      const cycle = fireTime + effReload;
      effDps = (effDamage * effMag * projMult) / Math.max(0.1, cycle);
      effPostureDps = (effPosture * effMag * projMult) / Math.max(0.1, cycle);
    }
  } else {
    effDps = effDamage * effAps * projMult;
    effPostureDps = effPosture * effAps * projMult;
  }

  return {
    baseDamage,
    effDamage,
    damageUnit,
    basePosture,
    effPosture,
    postureUnit,
    effDps,
    effPostureDps,
    baseAps,
    effAps,
    apsSuffix,
    baseMag,
    effMag,
    baseReload,
    effReload,
    rangeText,
    areaText,
    baseEnergy,
    effEnergy,
    energyUnit,
  };
}

// 敵撃破時の基本経験値・報酬($)テーブル
const ENEMY_REWARDS = {
  mob_shooter: { xp: 24, money: 12 },
  mob_saber: { xp: 28, money: 15 },
  mob_missile: { xp: 34, money: 20 },
  destructible_target: { xp: 45, money: 35 },
  capture_zone: { xp: 75, money: 60 },
  boss: { xp: 110, money: 100 },
};

/**
 * 次のレベルまでに必要な経験値テーブル
 * - Lv1〜10: 1ミッション(約240〜320XP)ごとに1レベル上がるペース
 * - Lv11〜79: ゆるやかに必要経験値が増加
 * - Lv80〜89: エンドゲーム帯として大幅増加（合計約96万XP）
 * - Lv90〜94: 高ランク周回前提のはるかに多い必要経験値（合計約660万XP）
 * - Lv95〜99: Lv100到達に向けた超高難易度帯（合計約8,000万XP）
 */
function getXpForNextLevel(level) {
  if (level >= MAX_LEVEL) return 0;
  if (level <= 10) {
    return Math.round(220 + (level - 1) * 14);
  }
  const over = level - 10;
  const base = 346 * Math.pow(1.045, over) + over * 28;
  if (level < 80) {
    return Math.round(base);
  }
  if (level < 90) {
    // Lv80: 約20,000 〜 Lv89: 約250,000
    const d80 = level - 80;
    return Math.round((20000 * Math.pow(1.324, d80)) / 100) * 100;
  }
  if (level < 95) {
    // Lv90: 約550,000 〜 Lv94: 約2,400,000
    const d90 = level - 90;
    return Math.round((550000 * Math.pow(1.445, d90)) / 1000) * 1000;
  }
  // Lv95: 約4,500,000 〜 Lv99→100: 約35,000,000
  const d95 = level - 95;
  return Math.round((4500000 * Math.pow(1.67, d95)) / 10000) * 10000;
}

/**
 * スキルツリーのリスペック（1ノード解除）に必要なゴールド（マイルストーン進行度でスケール）
 * ・マイルストーン未達成（通常M1〜M11攻略中）：序盤は非常に安い $10 〜 $60
 * ・マイルストーン1（通常全制覇）：$110 / Rank III：$380 / Rank VIII：$1,750 / Rank XVI全制覇：$9,440
 */
function getRespecNodeCost(milestoneCount = 0, clearedNormalCount = 0) {
  const m = Math.max(0, Math.floor(Number(milestoneCount) || 0));
  const c = Math.max(0, Math.min(11, Math.floor(Number(clearedNormalCount) || 0)));
  if (m <= 0) {
    return Math.max(10, Math.round((10 + c * 5) / 5) * 5);
  }
  return Math.max(100, Math.round((100 + Math.pow(m, 2.35) * 12) / 10) * 10);
}

class ProgressionManager {
  constructor(skillManager) {
    this.skillManager = skillManager;
    this.level = 1;
    this.xp = 0;
    this.money = 0;
    this.difficulty = 1;
    this.ownedEquipment = new Set(['saber', 'rifle']); // セイバー＆ライフルは初期所持
    this.equippedMainWeapon = 'saber'; // 'saber' | 'beam'（近接武器スロット）
    this.equippedSubWeapon = 'rifle'; // 初期装備：ライフル
    this.equippedSubWeapon2 = null; // SM-67（機銃2枠キーストーン）用2つ目の機銃スロット
    this.clearedMissions = new Set(); // クリア済みミッションID（段階解放用）
    this.unlockAllOverride = false; // テストモード用：全ミッション・全施設一括解放
    this.listeners = new Set();

    this._load();
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) {
      try {
        fn(this);
      } catch (err) {
        console.error(err);
      }
    }
  }

  _migrateEquipId(id) {
    if (id === 'machine_gun') return 'rifle';
    return id;
  }

  _load() {
    try {
      const raw = localStorage.getItem(PROG_SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.level === 'number' && Number.isFinite(d.level)) {
        this.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(d.level)));
      }
      if (typeof d.xp === 'number' && Number.isFinite(d.xp)) {
        this.xp = Math.max(0, Math.floor(d.xp));
      }
      if (typeof d.money === 'number' && Number.isFinite(d.money)) {
        this.money = Math.max(0, Math.floor(d.money));
      }
      if (typeof d.difficulty === 'number' && Number.isFinite(d.difficulty)) {
        this.difficulty = Math.max(MIN_DIFFICULTY, Math.min(MAX_DIFFICULTY, Math.floor(d.difficulty)));
      }
      if (Array.isArray(d.ownedEquipment)) {
        this.ownedEquipment = new Set(
          d.ownedEquipment
            .map((id) => this._migrateEquipId(id))
            .filter((id) => EQUIPMENT_CATALOG[id] || MAIN_WEAPON_CATALOG[id])
        );
      }
      this.ownedEquipment.add('saber');
      this.ownedEquipment.add('rifle');
      if (d.equippedMainWeapon && MAIN_WEAPON_CATALOG[d.equippedMainWeapon] && this.ownedEquipment.has(d.equippedMainWeapon)) {
        this.equippedMainWeapon = d.equippedMainWeapon;
      }
      if ('equippedSubWeapon' in d) {
        const eq = this._migrateEquipId(d.equippedSubWeapon);
        if (eq && this.ownedEquipment.has(eq) && EQUIPMENT_CATALOG[eq]) {
          this.equippedSubWeapon = eq;
        } else {
          this.equippedSubWeapon = null;
        }
      }
      const eq2 = this._migrateEquipId(d.equippedSubWeapon2);
      if (eq2 && this.ownedEquipment.has(eq2) && EQUIPMENT_CATALOG[eq2]) {
        this.equippedSubWeapon2 = eq2;
      }
      if (Array.isArray(d.clearedMissions)) {
        this.clearedMissions = new Set(
          d.clearedMissions.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= 11)
        );
      }
      if (typeof d.unlockAllOverride === 'boolean') {
        this.unlockAllOverride = d.unlockAllOverride;
      }
    } catch {
      // ignore
    }
  }

  _save() {
    try {
      localStorage.setItem(
        PROG_SAVE_KEY,
        JSON.stringify({
          level: this.level,
          xp: this.xp,
          money: this.money,
          difficulty: this.difficulty,
          ownedEquipment: Array.from(this.ownedEquipment),
          equippedMainWeapon: this.equippedMainWeapon,
          equippedSubWeapon: this.equippedSubWeapon,
          equippedSubWeapon2: this.equippedSubWeapon2,
          clearedMissions: Array.from(this.clearedMissions),
          unlockAllOverride: this.unlockAllOverride,
        })
      );
    } catch {
      // ignore
    }
  }

  setDifficulty(diff) {
    const next = Math.max(MIN_DIFFICULTY, Math.min(MAX_DIFFICULTY, Math.floor(Number(diff) || 1)));
    if (next === this.difficulty) return;
    this.difficulty = next;
    this._save();
    this._emit();
  }

  getDifficultyScaling() {
    return getDifficultyScaling(this.difficulty);
  }

  getLevelHpBonus() {
    return Math.max(0, (this.level - 1) * HP_PER_LEVEL);
  }

  getXpToNext() {
    return getXpForNextLevel(this.level);
  }

  getXpRatio() {
    if (this.level >= MAX_LEVEL) return 1;
    const req = this.getXpToNext();
    return req > 0 ? Math.min(1, this.xp / req) : 1;
  }

  getEquippedMainConfig() {
    return MAIN_WEAPON_CATALOG[this.equippedMainWeapon] || SABER_SPEC;
  }

  getEquippedConfig() {
    return this.equippedSubWeapon ? EQUIPMENT_CATALOG[this.equippedSubWeapon] || null : null;
  }

  getEquippedConfig2() {
    return this.equippedSubWeapon2 ? EQUIPMENT_CATALOG[this.equippedSubWeapon2] || null : null;
  }

  addMoney(amount) {
    const add = Math.max(0, Math.floor(Number(amount) || 0));
    if (add <= 0) return;
    this.money += add;
    this._save();
    this._emit();
  }

  spendMoney(amount) {
    const cost = Math.max(0, Math.floor(Number(amount) || 0));
    if (cost <= 0) return true;
    if (this.money < cost) return false;
    this.money -= cost;
    this._save();
    this._emit();
    return true;
  }

  addXp(amount) {
    const add = Math.max(0, Math.floor(Number(amount) || 0));
    if (add <= 0 || this.level >= MAX_LEVEL) {
      return { levelsGained: 0, newLevel: this.level, hpGained: 0, spGained: 0 };
    }

    this.xp += add;
    let levelsGained = 0;

    while (this.level < MAX_LEVEL) {
      const req = this.getXpToNext();
      if (this.xp < req) break;
      this.xp -= req;
      this.level += 1;
      levelsGained += 1;
    }

    if (this.level >= MAX_LEVEL) {
      this.xp = 0;
    }

    if (levelsGained > 0 && this.skillManager) {
      this.skillManager.addSkillPoints(levelsGained);
    }

    this._save();
    this._emit();
    return {
      levelsGained,
      newLevel: this.level,
      hpGained: levelsGained * HP_PER_LEVEL,
      spGained: levelsGained,
    };
  }

  buyEquipment(equipId) {
    const id = this._migrateEquipId(equipId);
    const item = EQUIPMENT_CATALOG[id] || MAIN_WEAPON_CATALOG[id];
    if (!item) return { ok: false, reason: 'not_found' };
    if (this.ownedEquipment.has(id)) return { ok: false, reason: 'owned' };
    if (this.money < item.price) return { ok: false, reason: 'no_money' };

    this.money -= item.price;
    this.ownedEquipment.add(id);
    this._save();
    this._emit();
    return { ok: true, item };
  }

  equipMainWeapon(equipId) {
    if (!MAIN_WEAPON_CATALOG[equipId]) return { ok: false, reason: 'not_found' };
    if (!this.ownedEquipment.has(equipId)) return { ok: false, reason: 'not_owned' };
    this.equippedMainWeapon = equipId;
    this._save();
    this._emit();
    return { ok: true, item: MAIN_WEAPON_CATALOG[equipId] };
  }

  equipSubWeapon(equipId) {
    if (equipId === null || equipId === '') {
      this.equippedSubWeapon = null;
      this._save();
      this._emit();
      return { ok: true };
    }
    const id = this._migrateEquipId(equipId);
    if (!this.ownedEquipment.has(id)) return { ok: false, reason: 'not_owned' };
    this.equippedSubWeapon = id;
    this._save();
    this._emit();
    return { ok: true, item: EQUIPMENT_CATALOG[id] };
  }

  equipSubWeapon2(equipId) {
    if (equipId === null || equipId === '') {
      this.equippedSubWeapon2 = null;
      this._save();
      this._emit();
      return { ok: true };
    }
    const id = this._migrateEquipId(equipId);
    if (!this.ownedEquipment.has(id)) return { ok: false, reason: 'not_owned' };
    this.equippedSubWeapon2 = id;
    this._save();
    this._emit();
    return { ok: true, item: EQUIPMENT_CATALOG[id] };
  }

  isSkillTreeUnlocked() {
    if (this.unlockAllOverride) return true;
    return this.clearedMissions.has(1) || this.level >= 2 || (this.skillManager && (this.skillManager.skillPoints > 0 || this.skillManager.allocatedIds.size > 0));
  }

  isGarageUnlocked(modInventoryCount = 0) {
    if (this.unlockAllOverride) return true;
    return this.clearedMissions.has(2) || modInventoryCount > 0 || this.ownedEquipment.size > 2;
  }

  isShopUnlocked() {
    if (this.unlockAllOverride) return true;
    return this.clearedMissions.has(3) || this.ownedEquipment.size > 2;
  }

  getHighestUnlockedMission() {
    if (this.unlockAllOverride) return 11;
    let maxCleared = 0;
    for (const id of this.clearedMissions) {
      if (id > maxCleared) maxCleared = id;
    }
    return Math.max(1, Math.min(11, maxCleared + 1));
  }

  isMissionUnlocked(missionId) {
    if (this.unlockAllOverride) return true;
    return missionId <= this.getHighestUnlockedMission();
  }

  markMissionCleared(missionId) {
    const id = Math.floor(Number(missionId));
    if (!(id >= 1 && id <= 11)) return { newlyCleared: false, unlockedFacilities: [], unlockedMission: null };
    const prevHighest = this.getHighestUnlockedMission();
    const prevTree = this.isSkillTreeUnlocked();
    const prevGarage = this.isGarageUnlocked();
    const prevShop = this.isShopUnlocked();

    const newlyCleared = !this.clearedMissions.has(id);
    this.clearedMissions.add(id);

    const unlockedFacilities = [];
    if (!prevTree && this.isSkillTreeUnlocked()) unlockedFacilities.push('SKILL TREE（スキルツリー）');
    if (!prevGarage && this.isGarageUnlocked()) unlockedFacilities.push('GARAGE ＆ MOD装着');
    if (!prevShop && this.isShopUnlocked()) unlockedFacilities.push('SHOP（新武器種購入）');
    const newHighest = this.getHighestUnlockedMission();
    const unlockedMission = newHighest > prevHighest ? newHighest : null;

    this._save();
    this._emit();
    return { newlyCleared, unlockedFacilities, unlockedMission };
  }

  unlockAllProgression() {
    this.unlockAllOverride = true;
    this._save();
    this._emit();
  }

  resetAllData() {
    this.level = 1;
    this.xp = 0;
    this.money = 0;
    this.difficulty = 1;
    this.ownedEquipment = new Set(['saber', 'rifle']);
    this.equippedMainWeapon = 'saber';
    this.equippedSubWeapon = 'rifle';
    this.equippedSubWeapon2 = null;
    this.clearedMissions.clear();
    this.unlockAllOverride = false;
    try {
      localStorage.removeItem(PROG_SAVE_KEY);
    } catch {
      // ignore
    }
    this._emit();
  }
}

NS.MAX_LEVEL = MAX_LEVEL;
NS.HP_PER_LEVEL = HP_PER_LEVEL;
NS.BASE_CRIT_MULTIPLIER_PCT = BASE_CRIT_MULTIPLIER_PCT;
NS.MIN_DIFFICULTY = MIN_DIFFICULTY;
NS.MAX_DIFFICULTY = MAX_DIFFICULTY;
NS.getDifficultyScaling = getDifficultyScaling;
NS.SABER_SPEC = SABER_SPEC;
NS.BEAM_SPEC = BEAM_SPEC;
NS.MAIN_WEAPON_CATALOG = MAIN_WEAPON_CATALOG;
NS.MAIN_WEAPON_LIST = MAIN_WEAPON_LIST;
NS.EQUIPMENT_CATALOG = EQUIPMENT_CATALOG;
NS.EQUIPMENT_LIST = EQUIPMENT_LIST;
NS.computeWeaponDisplayStats = computeWeaponDisplayStats;
NS.ENEMY_REWARDS = ENEMY_REWARDS;
NS.getXpForNextLevel = getXpForNextLevel;
NS.getRespecNodeCost = getRespecNodeCost;
NS.ProgressionManager = ProgressionManager;
})(window.DanmakuProto = window.DanmakuProto || {});
