(function (NS) {
'use strict';

const SAVE_KEY = 'danmaku_proto_skill_save_v1';

// ============================================================
// テーマ配色・ダメージタイプ定義
// ============================================================
const SKILL_THEMES = {
  gun_dodge: { label: '機銃 / 回避', primary: '#38d9ff', fill: '#0b2336', dual: null },
  melee_parry: { label: '近接 / パリィ', primary: '#ff8a3d', fill: '#331713', dual: null },
  dot_sustain: { label: 'DoT / 耐久 / 回復', primary: '#34d399', fill: '#132a27', dual: null },
  boundary_12: { label: '境界軸 12時', primary: '#5eead4', fill: '#112633', dual: ['#38d9ff', '#a855f7'] },
  boundary_4: { label: '境界軸 4時', primary: '#fbbf24', fill: '#262128', dual: ['#38d9ff', '#ff6b4a'] },
  boundary_8: { label: '境界軸 8時', primary: '#c084fc', fill: '#291a2d', dual: ['#ff6b4a', '#34d399'] },
};

const NODE_RADII = {
  start: 22,
  intro: 14,
  small: 16,
  notable: 24,
  keystone: 34,
};

// ダメージタイプ（近接/機銃などの攻撃カテゴリとは別枠管理）
const DAMAGE_TYPES = {
  physical: { key: 'physical', label: '物理' },
  explosive: { key: 'explosive', label: '爆破' },
  em: { key: 'em', label: '電磁' },
  thermal: { key: 'thermal', label: '熱' },
};

// 3能力値定義（演算・駆動・循環）
const ATTRIBUTE_DEFS = {
  calc: {
    key: 'calc',
    label: '演算',
    desc: '5ごとに回避CD効率+1% / 10ごとに全攻撃速度+1%',
  },
  drive: {
    key: 'drive',
    label: '駆動',
    desc: '5ごとに最大エネルギー+5 / 10ごとにエネ回復速度+1%',
  },
  circ: {
    key: 'circ',
    label: '循環',
    desc: '5ごとに最大ライフ+5 / 10ごとに体幹ダメージ+1%',
  },
};

function toHalfWidth(str) {
  return String(str || '')
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/％/g, '%')
    .replace(/＋/g, '+')
    .replace(/－/g, '-')
    .replace(/．/g, '.')
    .replace(/　/g, ' ');
}

// ============================================================
// Path of Exile 式バケット計算
// 増加/減少 = 加算 (inc), 上昇/低下 = 乗算 (more)
// ============================================================
function createBucket() {
  return { flat: 0, inc: 0, more: 1 };
}

function applyToBucket(bucket, kind, value) {
  const v = Number(value) || 0;
  if (kind === 'flat') {
    bucket.flat += v;
  } else if (kind === 'inc') {
    bucket.inc += v;
  } else if (kind === 'more') {
    bucket.more *= Math.max(0, 1 + v / 100);
  }
}

function evalBucket(base, bucket, minVal = 0) {
  const raw = (base + bucket.flat) * Math.max(0, 1 + bucket.inc / 100) * bucket.more;
  return Math.max(minVal, raw);
}

/**
 * 動詞からPoE演算種別・符号を判定
 * 増加/延長 -> inc (+)
 * 減少/軽減/短縮 -> inc (-)
 * 上昇 -> more (+)
 * 低下 -> more (-)
 */
function verbToOp(verb) {
  if (verb === '上昇') return { kind: 'more', sign: 1 };
  if (verb === '低下') return { kind: 'more', sign: -1 };
  if (verb === '減少' || verb === '軽減' || verb === '短縮') return { kind: 'inc', sign: -1 };
  return { kind: 'inc', sign: 1 }; // 増加, 延長
}

// ============================================================
// ステータス集計オブジェクト（PoEバケット + 能力値 + 特殊機構）
// ============================================================
function createEmptySkillStats() {
  return {
    // 3能力値（演算・駆動・循環）
    attributes: {
      calc: 0, // 演算（右上）
      drive: 0, // 駆動（下）
      circ: 0, // 循環（左上）
    },

    // 攻撃カテゴリ別ダメージバケット
    allDamage: createBucket(),
    meleeDamage: createBucket(),
    gunDamage: createBucket(), // 機銃カテゴリ全体（ライフル・ミサイル・パルス共通）
    rifleDamage: createBucket(),
    missileDamage: createBucket(),
    pulseDamage: createBucket(),
    reflectedBulletDamage: createBucket(),
    detonatedMissileDamage: createBucket(),

    // ダメージタイプ別バケット（物理・爆破・電磁・熱：武器カテゴリとは別枠管理）
    damageTypes: {
      physical: createBucket(),
      explosive: createBucket(),
      em: createBucket(),
      thermal: createBucket(),
    },

    // 全般の速度・範囲・移動
    allAttackSpeed: createBucket(),
    allAttackArea: createBucket(),
    moveSpeed: createBucket(),

    // 近接アクション系
    meleeSpeed: createBucket(),
    meleeRange: createBucket(),
    meleeArc: createBucket(),
    meleeEnergyCost: createBucket(),
    meleeFreeEnergyChancePct: 0,
    meleeDoubleChancePct: 0,
    meleeLeechPct: 0, // 近接ダメージのX%をライフとして吸収

    // 機銃アクション・マガジン・リロード系
    gunAttackSpeed: createBucket(),
    gunRange: createBucket(),
    gunArea: createBucket(),
    pulseArea: createBucket(),
    rifleBulletSpeed: createBucket(),
    missileHoming: createBucket(),
    magazineSize: createBucket(),
    reloadSpeed: createBucket(),
    freeAmmoChancePct: 0,
    instantReloadChancePct: 0,
    ammoOnMeleePct: 0,
    ammoOnParryPct: 0,
    ammoOnDodgeEvadePct: 0,
    gunExtraProjectileChancePct: 0,
    pulseEchoChancePct: 0,
    riflePierce: false,
    rifleSplit: false,
    missileClusterSplit: false,
    gunShrapnelOnHit: false,

    // ライフ・耐久・回復（ダメージ軽減は加算、基本上限75%＋最大ダメージ軽減ボーナス）
    maxHp: createBucket(),
    dmgReductionPct: 0,
    hitDmgReductionPct: 0,
    dotDmgReductionPct: 0,
    highEnergyDmgReductionPct: 0, // エネルギー50%以上の時、ダメージ軽減（加算）
    hitProcDrChancePct: 0, // CL-20-02: ヒット被弾時、確率でダメージ軽減+50%
    hitProcDrBonusPct: 0,
    maxDmgReductionBonusPct: 0, // CL-52-04: 最大ダメージ軽減+5%（75%→80%）
    damageTaken: createBucket(), // すべての被ダメージ上昇/低下（乗算）
    hpRegenPerSec: 0,
    lifeRegenPctPerSec: 0, // 毎秒最大ライフのX%を自動回復
    recentHitRegenPctPerSec: 0, // CL-38-02: 被弾後2秒間の自動回復
    recentHitRegenDuration: 0,
    lifeRecovery: createBucket(), // ライフ回復量上昇（全回復に乗算）
    repairHealAmount: createBucket(), // リペア回復量増加
    repairMaxUsesAdd: 0, // リペア使用回数+1
    repairOnKillChancePct: 0, // 敵撃破時リペア回数回復確率
    healOnParry: 0,
    circBonusHpPer5: 0, // CL-22-01: 循環5ごとに追加で最大ライフ+5
    maxHpToAreaRatioPct: 0, // CL-35-03: 最大ライフの増減が30%の割合で全攻撃範囲へ影響
    ailmentAvoidChancePct: 0, // 状態異常回避確率
    ailmentThresholdIncPct: 0, // 状態異常閾値増加

    // 熱武器専用強化
    heatEnergyCost: createBucket(), // 熱武器のエネルギー消費減少
    heatArea: createBucket(), // 熱武器の攻撃範囲増加
    heatDecayBonusSec: 0, // 熱ダメージの継続時間+1秒
    heatSpeed: createBucket(), // 熱ダメージ加速
    heatDealsPosture: false, // 熱ダメージが体幹ゲージにもダメージ

    // エネルギー系
    maxEnergy: createBucket(),
    energyRegen: createBucket(),
    energyCost: createBucket(), // 全エネルギー消費
    freeEnergyChancePct: 0, // エネルギー消費時、確率で消費しない
    energyCostToLifePct: 0, // CL-50-04: 消費エネルギーの15%を代わりにライフから消費
    breakEnergyRegenPct: 0, // 敵をブレイクさせた時、最大エネルギーのX%を1秒かけて回復

    // シールド・防御・パリィ系（防御時とパリィ時を明確に区別）
    shieldArc: createBucket(),
    guardEnergyCost: createBucket(), // 防御時の消費エネルギー
    parryWindow: createBucket(), // パリィ受付時間
    parryCooldownEff: createBucket(), // パリィクールダウン効率
    parryEnergyRestorePct: 0, // パリィ時、エネルギーをX%回復
    parryPostureRatioDmgPct: 0, // パリィ時、敵の現在体幹ゲージのX%をダメージとして与える

    // 体幹・ブレイク系
    postureDamage: createBucket(), // 全般の体幹ダメージ
    parryPostureDamage: createBucket(), // パリィ時の体幹ダメージ
    breakDamageMult: createBucket(), // 全般の対ブレイク倍率
    meleeBreakDamageMult: createBucket(), // 近接限定の対ブレイク倍率（CL-44-04 / CL-44-06）
    enemyBreakDuration: createBucket(), // 敵のブレイク時間
    breakExecuteThresholdPct: 0, // ブレイク中の敵HPがX%以下なら即死

    // 達人チャージ系（パリィ成功で最大3スタック、被弾で全消失）
    // 1つごとに対ブレイクダメージ+5%上昇・体幹ダメージ+5%上昇
    masterChargeEnabled: false,
    masterChargeMax: 3,
    masterChargeBreakMorePct: 0, // 1つごとに対ブレイクダメージX%上昇
    masterChargePostureMorePct: 0, // 1つごとに体幹ダメージX%上昇
    masterChargeDamageIncPct: 0, // 1つにつきダメージX%増加
    masterChargeEnergyCostRedPct: 0, // 1つごとにエネルギー消費X%減少

    // 覇者チャージ系（攻撃ヒット時5%で獲得、最大3スタック、5秒間獲得がないと消失）
    // 1つごとにすべての攻撃速度とすべての攻撃範囲が5%上昇
    championChargeEnabled: false,
    championChargeChancePct: 0,
    championChargeMax: 3,
    championChargeDuration: 5.0,
    championChargeSpeedMorePct: 0,
    championChargeAreaMorePct: 0,
    championChargeDodgeInvulnIncPct: 0,
    championChargeMoveSpeedIncPct: 0,

    // 鉄人チャージ系（最大ライフ20%喪失ごとに獲得、最大3、現在ライフ40%未満で全消失）
    // 1つごとに全ライフ回復量+5%上昇・ダメージ軽減+2%
    ironChargeEnabled: false,
    ironChargeMax: 3,
    ironChargeLossThresholdPct: 20,
    ironChargeDropBelowHpPct: 40,
    ironChargeRecoveryMorePct: 0,
    ironChargeDrPct: 0,
    ironChargeAreaIncPct: 0,
    ironChargeRegenPctPerSec: 0,

    // 回避系
    dodgeCost: createBucket(),
    dodgeCooldown: createBucket(),
    dodgeCooldownEff: createBucket(),
    dodgeInvuln: createBucket(),
    dodgeDistance: createBucket(),

    // 状態異常系（外傷・帯磁・余波）
    traumaChancePct: 0,
    traumaDuration: createBucket(),
    traumaEffect: createBucket(),
    magnetChancePct: 0,
    magnetDuration: createBucket(),
    magnetEffect: createBucket(),
    aftershockChancePct: 0,
    aftershockArea: createBucket(),
    aftershockDamage: createBucket(),
    ailmentTargetDamageMore: createBucket(),

    // キーストーン・特殊ノータブルフラグ
    bloodMagic: false, // SM-64: 現在エネルギー0・回復なし・ライフ消費
    noNormalBlock: false, // SM-65: 防御できない
    fullCircleShield: false, // SM-65: シールドが全方向(360°)
    boomerangSaber: false, // SM-66: セイバー投擲往復
    dualGunOnly: false, // SM-67: 機銃以外の武器を装備できない・機銃を2つ装備できる
    chargeSyncKeystone: false, // SM-68: チャージ獲得時50%で全種+1 / 1つ喪失で全喪失
    incineratorKeystone: false, // SM-69: 熱武器継続使用0.5秒ごとに焼却者スタック（熱ダメ＆消費エネ+2%上昇）
    meleeTornadoOn3Hits: false, // CL-26-05: 近接3連続ヒットで竜巻
    guardExplosion: false, // CL-45-04: 防御時爆発（周囲に体幹ダメージ）
    parryExplosion: false, // CL-55-04: パリィ成功時爆発（周囲に体幹ダメージ）
    fullHpLightWave: false, // CL-53-04: ライフ最大時セイバー光波(1/2ダメージ)

    flags: new Set(),
    allocatedCount: 0,
    activeEffectCount: 0,
  };
}

/**
 * PoE式ダメージ計算（武器カテゴリ + ダメージタイプ別枠 + 達人チャージ + 状態異常特効 + ブレイク倍率）
 */
function calculateDamage(stats, baseDamage, opts = {}) {
  const s = stats || createEmptySkillStats();
  const {
    weaponCategory = null, // 'melee' | 'gun' | 'rifle' | 'missile' | 'pulse' | 'reflect' | 'detonatedMissile'
    subCategory = null, // 'rifle' | 'missile' | 'pulse'（機銃カテゴリ内の個別武器）
    damageTypes = [], // ['physical' | 'explosive' | 'em' | 'thermal']
    masterCharges = 0,
    isBreak = false,
    baseBreakMult = 1,
    isMelee = weaponCategory === 'melee',
    targetHasAilment = false,
    incineratorStacks = 0,
  } = opts;

  let totalInc = s.allDamage.inc;
  let totalMore = s.allDamage.more;

  if (masterCharges > 0 && s.masterChargeDamageIncPct > 0) {
    totalInc += masterCharges * s.masterChargeDamageIncPct;
  }

  const catMap = {
    melee: s.meleeDamage,
    gun: s.gunDamage,
    rifle: s.rifleDamage,
    missile: s.missileDamage,
    pulse: s.pulseDamage,
    reflect: s.reflectedBulletDamage,
    detonatedMissile: s.detonatedMissileDamage,
  };
  if (weaponCategory && catMap[weaponCategory]) {
    totalInc += catMap[weaponCategory].inc;
    totalMore *= catMap[weaponCategory].more;
  }
  if (subCategory && subCategory !== weaponCategory && catMap[subCategory]) {
    totalInc += catMap[subCategory].inc;
    totalMore *= catMap[subCategory].more;
  }

  if (Array.isArray(damageTypes)) {
    for (const dt of damageTypes) {
      const b = s.damageTypes && s.damageTypes[dt];
      if (b) {
        totalInc += b.inc;
        totalMore *= b.more;
      }
    }
  }

  if (targetHasAilment && s.ailmentTargetDamageMore) {
    totalInc += s.ailmentTargetDamageMore.inc;
    totalMore *= s.ailmentTargetDamageMore.more;
  }

  // SM-69 焼却者スタック：スタックごとに与える熱ダメージ+2%上昇（乗算）
  if (incineratorStacks > 0 && Array.isArray(damageTypes) && damageTypes.includes('thermal')) {
    totalMore *= 1 + incineratorStacks * 0.02;
  }

  // CL-48-04 熱ダメージ加速（熱武器の毎秒ダメージ速度アップ）
  if (weaponCategory === 'thermal_weapon' && s.heatSpeed) {
    totalMore *= evalBucket(1, s.heatSpeed, 0.2);
  }

  let dmg = baseDamage * Math.max(0, 1 + totalInc / 100) * totalMore;

  if (isBreak && baseBreakMult > 1) {
    const effBreak = calculateBreakMultiplier(s, baseBreakMult, masterCharges, isMelee);
    dmg *= effBreak;
  }

  return Math.max(0, dmg);
}

function calculateBreakMultiplier(stats, baseBreakMult, masterCharges = 0, isMelee = false) {
  const s = stats || createEmptySkillStats();
  const b = s.breakDamageMult;
  let totalFlat = b.flat;
  let totalInc = b.inc;
  let totalMore = b.more;

  // 近接限定の対ブレイク倍率（CL-44-04 / CL-44-06）
  if (isMelee && s.meleeBreakDamageMult) {
    totalFlat += s.meleeBreakDamageMult.flat;
    totalInc += s.meleeBreakDamageMult.inc;
    totalMore *= s.meleeBreakDamageMult.more;
  }

  let mult = (baseBreakMult + totalFlat) * Math.max(0.1, 1 + totalInc / 100) * totalMore;
  if (masterCharges > 0 && s.masterChargeBreakMorePct > 0) {
    // 達人チャージ1つごとに対ブレイクダメージX%上昇（乗算）
    mult *= 1 + (masterCharges * s.masterChargeBreakMorePct) / 100;
  }
  return Math.max(1, mult);
}

// ============================================================
// 日本語スキル説明（merit）→ モディファイア自動パーサー
// ============================================================
function parseMeritTextToModifiers(meritText) {
  const mods = [];
  if (!meritText || !meritText.trim()) return mods;

  const lines = toHalfWidth(meritText)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    // 補足説明のみの括弧行（途中で閉じ括弧が切れているものも含む）はスキップ
    if (/^[（(]/.test(line)) {
      continue;
    }

    // ---- 3能力値（演算・駆動・循環） ----
    let m = line.match(/^(演算|駆動|循環)\s*\+\s*(\d+(?:\.\d+)?)$/);
    if (m) {
      const attrMap = { 演算: 'calc', 駆動: 'drive', 循環: 'circ' };
      const key = attrMap[m[1]];
      const val = Number(m[2]);
      mods.push({
        attribute: key,
        value: val,
        label: `${m[1]} +${val} (${ATTRIBUTE_DEFS[key].desc})`,
      });
      continue;
    }

    // ---- キーストーン・特殊効果 ----
    if (/現在エネルギーは\s*0/.test(line) || /エネルギーの代わりにライフを消費/.test(line)) {
      mods.push({ special: 'bloodMagic', label: line });
      continue;
    }
    if (/エネルギーは回復しない/.test(line)) {
      mods.push({ special: 'bloodMagic', label: line });
      continue;
    }
    if (/^防御できない/.test(line)) {
      mods.push({ special: 'noNormalBlock', label: line });
      continue;
    }
    if (/シールドが全方向に展開/.test(line)) {
      mods.push({ special: 'fullCircleShield', label: line });
      continue;
    }
    if (/セイバーを投げて攻撃/.test(line)) {
      mods.push({ special: 'boomerangSaber', label: line });
      continue;
    }
    if (/機銃以外の武器を装備できない/.test(line) || /機銃を\s*2\s*つ装備できる/.test(line)) {
      mods.push({ special: 'dualGunOnly', label: line });
      continue;
    }
    if (/チャージを1つ獲得したとき.*すべての種類のチャージ/.test(line) || /チャージを1つ失ったとき.*すべてのチャージを失う/.test(line)) {
      mods.push({ special: 'chargeSyncKeystone', label: line });
      continue;
    }
    if (/焼却者スタック/.test(line)) {
      mods.push({ special: 'incineratorKeystone', label: line });
      continue;
    }
    if (/最大ライフの\s*20\s*%.*鉄人チャージを獲得/.test(line)) {
      mods.push({ special: 'ironChargeEnabled', label: line });
      continue;
    }
    if (/熱ダメージが体幹ゲージにもダメージ/.test(line)) {
      mods.push({ special: 'heatDealsPosture', label: line });
      continue;
    }
    if (/近接攻撃を\s*3\s*回連続でヒット.*竜巻/.test(line)) {
      mods.push({ special: 'meleeTornadoOn3Hits', label: line });
      continue;
    }
    if (/ライフ最大時.*光波/.test(line)) {
      mods.push({ special: 'fullHpLightWave', label: line });
      continue;
    }
    if (/防御時.*爆発.*体幹ダメージ/.test(line)) {
      mods.push({ special: 'guardExplosion', label: line });
      continue;
    }
    if (/パリィ成功時.*爆発.*体幹ダメージ/.test(line)) {
      mods.push({ special: 'parryExplosion', label: line });
      continue;
    }
    if (/パリィを成功させると.*達人チャージを獲得/.test(line)) {
      mods.push({ special: 'masterChargeEnabled', value: 5, label: line });
      continue;
    }
    if (/敵に攻撃がヒットしたとき.*覇者チャージを獲得/.test(line)) {
      const ch = line.match(/(\d+(?:\.\d+)?)\s*%\s*の確率/);
      mods.push({ special: 'championChargeEnabled', value: ch ? Number(ch[1]) : 5, label: line });
      continue;
    }
    if (/ライフルの弾丸は敵を貫通する/.test(line)) {
      mods.push({ special: 'riflePierce', label: line });
      continue;
    }
    if (/ライフルがヒットしたとき.*スプリット/.test(line)) {
      mods.push({ special: 'rifleSplit', label: line });
      continue;
    }
    if (/ミサイルがヒットしたとき.*小ミサイル/.test(line)) {
      mods.push({ special: 'missileClusterSplit', label: line });
      continue;
    }
    if (/機銃がヒットした敵から\s*3\s*つの破片が発生/.test(line)) {
      mods.push({ special: 'gunShrapnelOnHit', label: line });
      continue;
    }

    // ---- 条件付き・確率・割合トリガー効果 ----
    m = line.match(/ブレイク中の敵のライフが\s*(\d+(?:\.\d+)?)\s*%\s*以下.*即死/);
    if (m) {
      mods.push({ prop: 'breakExecuteThresholdPct', mode: 'max', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/近接ダメージは\s*(\d+(?:\.\d+)?)\s*%\s*の確率で2倍/);
    if (m) {
      mods.push({ prop: 'meleeDoubleChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/近接ダメージの\s*(\d+(?:\.\d+)?)\s*%\s*をライフとして吸収/);
    if (m) {
      mods.push({ prop: 'meleeLeechPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/近接攻撃時[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の確率でエネルギーを消費しない/);
    if (m) {
      mods.push({ prop: 'meleeFreeEnergyChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/エネルギー消費時[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の確率で消費しなくなる/);
    if (m) {
      mods.push({ prop: 'freeEnergyChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/(\d+(?:\.\d+)?)\s*%\s*の確率で弾薬を消費しない/);
    if (m) {
      mods.push({ prop: 'freeAmmoChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/(\d+(?:\.\d+)?)\s*%\s*の確率でリロードが即時完了/);
    if (m) {
      mods.push({ prop: 'instantReloadChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/近接攻撃時[、,\s]*最大マガジンの\s*(\d+(?:\.\d+)?)\s*%\s*に等しい数の弾丸を生成/);
    if (m) {
      mods.push({ prop: 'ammoOnMeleePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/パリィ時[、,\s]*最大マガジンの\s*(\d+(?:\.\d+)?)\s*%\s*に等しい数の弾丸を生成/);
    if (m) {
      mods.push({ prop: 'ammoOnParryPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/敵の攻撃を回避したとき[、,\s]*最大マガジンの\s*(\d+(?:\.\d+)?)\s*%\s*に等しい数の弾丸を生成/);
    if (m) {
      mods.push({ prop: 'ammoOnDodgeEvadePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/機銃は\s*(\d+(?:\.\d+)?)\s*%\s*の確率で追加の弾丸を発射/);
    if (m) {
      mods.push({ prop: 'gunExtraProjectileChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/(\d+(?:\.\d+)?)\s*%\s*の確率でパルスが再発生/);
    if (m) {
      mods.push({ prop: 'pulseEchoChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/敵をブレイクさせた時[、,\s]*最大エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*を/);
    if (m) {
      mods.push({ prop: 'breakEnergyRegenPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/パリィ時[、,\s]*敵の現在体幹ゲージの\s*(\d+(?:\.\d+)?)\s*%\s*に等しい値をダメージ/);
    if (m) {
      mods.push({ prop: 'parryPostureRatioDmgPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/パリィ時[、,\s]*エネルギーを\s*(\d+(?:\.\d+)?)\s*%\s*回復/);
    if (m) {
      mods.push({ prop: 'parryEnergyRestorePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/エネルギーが\s*50\s*%\s*以上の時[、,\s]*(?:被)?ダメージ(?:軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%|(\d+(?:\.\d+)?)\s*%\s*(?:軽減|減少))/);
    if (m) {
      mods.push({ prop: 'highEnergyDmgReductionPct', mode: 'add', value: Number(m[1] || m[2]), label: line });
      continue;
    }

    // ---- ダメージ軽減系（加算・上限75%＋最大ダメージ軽減ボーナス） ----
    m = line.match(/^最大ダメージ軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'maxDmgReductionBonusPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^ヒットによるダメージを受けた時[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の確率でダメージ軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'hitProcDrChancePct', mode: 'add', value: Number(m[1]), label: line });
      mods.push({ prop: 'hitProcDrBonusPct', mode: 'max', value: Number(m[2]), label: `被弾時軽減ボーナス +${m[2]}%` });
      continue;
    }
    m = line.match(/^DoTによるダメージ軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%/i);
    if (m) {
      mods.push({ prop: 'dotDmgReductionPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^ヒットによるダメージ軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'hitDmgReductionPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^(?:被)?ダメージ軽減\s*\+?\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'dmgReductionPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    // ---- ライフ自動回復・リペア・循環・最大ライフ連動・状態異常防御 ----
    m = line.match(/^ダメージを受けたあと\s*(\d+(?:\.\d+)?)\s*秒間[、,\s]*毎秒最大ライフの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復/);
    if (m) {
      mods.push({ prop: 'recentHitRegenDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'recentHitRegenPctPerSec', mode: 'add', value: Number(m[2]), label: `被弾後自動回復 +${m[2]}%/s` });
      continue;
    }
    m = line.match(/^毎秒最大ライフの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復/);
    if (m) {
      mods.push({ prop: 'lifeRegenPctPerSec', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^リペア使用回数\s*\+\s*(\d+(?:\.\d+)?)/);
    if (m) {
      mods.push({ prop: 'repairMaxUsesAdd', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/敵を倒したとき[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の確率でリペア使用回数が\s*1\s*増加/);
    if (m) {
      mods.push({ prop: 'repairOnKillChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^循環\s*5\s*ごとに追加で最大ライフ\s*\+\s*(\d+(?:\.\d+)?)/);
    if (m) {
      mods.push({ prop: 'circBonusHpPer5', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/最大ライフに対する増減が[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の割合ですべての攻撃範囲にも影響/);
    if (m) {
      mods.push({ prop: 'maxHpToAreaRatioPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^(\d+(?:\.\d+)?)\s*%\s*の確率で状態異常を回避/);
    if (m) {
      mods.push({ prop: 'ailmentAvoidChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^状態異常閾値\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'ailmentThresholdIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^消費エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*は代わりにライフから消費/);
    if (m) {
      mods.push({ prop: 'energyCostToLifePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^熱ダメージの継続時間\s*\+\s*(\d+(?:\.\d+)?)\s*秒/);
    if (m) {
      mods.push({ prop: 'heatDecayBonusSec', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^熱ダメージが\s*(\d+(?:\.\d+)?)\s*%\s*加速/);
    if (m) {
      mods.push({ bucket: 'heatSpeed', kind: 'inc', value: Number(m[1]), label: line });
      continue;
    }

    // ---- 鉄人チャージ派生 ----
    m = line.match(/鉄人チャージ1つ(?:につき|ごとに)[、,\s]*すべての攻撃範囲\s*(\d+(?:\.\d+)?)\s*%\s*(増加|上昇)/);
    if (m) {
      mods.push({ prop: 'ironChargeAreaIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/鉄人チャージ1つ(?:につき|ごとに)[、,\s]*毎秒最大ライフの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復/);
    if (m) {
      mods.push({ prop: 'ironChargeRegenPctPerSec', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/達人チャージ1つ(?:につき|ごとに)[、,\s]*ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*(増加|上昇)/);
    if (m) {
      mods.push({ prop: 'masterChargeDamageIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/達人チャージ1つ(?:につき|ごとに)[、,\s]*エネルギー消費\s*(\d+(?:\.\d+)?)\s*%\s*(減少|軽減)/);
    if (m) {
      mods.push({ prop: 'masterChargeEnergyCostRedPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/覇者チャージ1つ(?:につき|ごとに)[、,\s]*回避無敵時間\s*(\d+(?:\.\d+)?)\s*%\s*(増加|上昇)/);
    if (m) {
      mods.push({ prop: 'championChargeDodgeInvulnIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/覇者チャージ1つ(?:につき|ごとに)[、,\s]*移動速度\s*(\d+(?:\.\d+)?)\s*%\s*(増加|上昇)/);
    if (m) {
      mods.push({ prop: 'championChargeMoveSpeedIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    // ---- 状態異常確率（外傷・帯磁・余波） ----
    m = line.match(/^(外傷|帯磁|余波)確率\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      const pMap = { 外傷: 'traumaChancePct', 帯磁: 'magnetChancePct', 余波: 'aftershockChancePct' };
      mods.push({ prop: pMap[m[1]], mode: 'add', value: Number(m[2]), label: line });
      continue;
    }

    // ---- PoE式バケット（増加/減少=加算, 上昇/低下=乗算） ----
    const VERB = '(増加|減少|軽減|延長|短縮|上昇|低下)';

    // 状態異常対象へのダメージ
    m = line.match(new RegExp(`状態異常に陥ってる敵に対するダメージが?\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'ailmentTargetDamageMore', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 状態異常の時間・効果・範囲・ダメージ
    m = line.match(new RegExp(`^外傷時間\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'traumaDuration', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^外傷効果\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'traumaEffect', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^帯磁時間\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'magnetDuration', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^帯磁効果\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'magnetEffect', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^余波爆発範囲\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'aftershockArea', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^余波ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'aftershockDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 防御時の消費エネルギー（パリィとは明確に区別）
    m = line.match(new RegExp(`防御時の?消費エネルギー\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'guardEnergyCost', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 回避系（消費エネルギー・CD効率・無敵時間・距離）
    m = line.match(new RegExp(`回避消費エネルギー\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'dodgeCost', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`回避クールダウン効率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'dodgeCooldownEff', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`回避無敵時間\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'dodgeInvuln', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`回避距離\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'dodgeDistance', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 熱武器のエネルギー消費・攻撃範囲
    m = line.match(new RegExp(`^熱武器のエネルギー消費\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'heatEnergyCost', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^熱武器の攻撃範囲\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'heatArea', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // ライフ回復量・リペア回復量
    m = line.match(new RegExp(`^ライフ回復量\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'lifeRecovery', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^リペア回復量\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'repairHealAmount', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // すべての被ダメージ（乗算：上昇/低下）
    m = line.match(new RegExp(`^すべての被ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'damageTaken', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // すべてのダメージ（全般）
    m = line.match(new RegExp(`^すべてのダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'allDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 近接攻撃時のエネルギー消費
    m = line.match(new RegExp(`近接(?:攻撃)?時の?エネルギー消費\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'meleeEnergyCost', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 全エネルギー消費
    m = line.match(new RegExp(`^エネルギー消費\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'energyCost', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // パリィ時の体幹ダメージ
    m = line.match(new RegExp(`パリィ時の?体幹ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'parryPostureDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // パリィクールダウン効率
    m = line.match(new RegExp(`パリィクールダウン効率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'parryCooldownEff', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // パリィ受付時間 / 効果時間
    m = line.match(new RegExp(`パリィ(?:効果|受付)時間\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'parryWindow', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // シールド角度
    m = line.match(new RegExp(`シールド角度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'shieldArc', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 敵のブレイク時間
    m = line.match(new RegExp(`(?:敵の)?ブレイク時間\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'enemyBreakDuration', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 近接対ブレイク倍率（近接限定：CL-44-04 / CL-44-06）
    m = line.match(new RegExp(`^近接対?ブレイク倍率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'meleeBreakDamageMult', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 対ブレイク倍率（全般）
    m = line.match(new RegExp(`^対?ブレイク倍率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'breakDamageMult', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 体幹ダメージ（全般）
    m = line.match(new RegExp(`^体幹ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'postureDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 誘爆したミサイルのダメージ
    m = line.match(new RegExp(`誘爆したミサイルのダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'detonatedMissileDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 反射した弾のダメージ
    m = line.match(new RegExp(`反射した弾のダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'reflectedBulletDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // ダメージタイプ別（物理・爆破/爆発・電磁・熱）
    m = line.match(new RegExp(`^(物理|爆破|爆発|電磁|熱)ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const dtMap = { 物理: 'physical', 爆破: 'explosive', 爆発: 'explosive', 電磁: 'em', 熱: 'thermal' };
      const op = verbToOp(m[3]);
      mods.push({ damageType: dtMap[m[1]], kind: op.kind, value: op.sign * Number(m[2]), label: line });
      continue;
    }

    // すべての攻撃速度・すべての攻撃範囲
    m = line.match(new RegExp(`^すべての攻撃速度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'allAttackSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^すべての攻撃範囲\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'allAttackArea', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 機銃・ライフル・ミサイル・パルスの攻撃速度・射程・範囲・弾速・誘導・マガジン・リロード
    m = line.match(new RegExp(`^機銃攻撃速度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'gunAttackSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^機銃射程\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'gunRange', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^機銃攻撃範囲\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'gunArea', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^パルス攻撃範囲\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'pulseArea', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^ライフル弾速\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'rifleBulletSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^ミサイル誘導性能\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'missileHoming', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^マガジンサイズ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'magazineSize', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^リロード速度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'reloadSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 機銃・ライフル・ミサイル・パルスダメージ
    m = line.match(new RegExp(`^(機銃|ライフル|ミサイル|パルス)ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const wMap = { 機銃: 'gunDamage', ライフル: 'rifleDamage', ミサイル: 'missileDamage', パルス: 'pulseDamage' };
      const op = verbToOp(m[3]);
      mods.push({ bucket: wMap[m[1]], kind: op.kind, value: op.sign * Number(m[2]), label: line });
      continue;
    }

    // 近接範囲（射程＋角度）
    m = line.match(new RegExp(`近接範囲\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      const val = op.sign * Number(m[1]);
      mods.push({ bucket: 'meleeRange', kind: op.kind, value: val, label: `近接射程 ${val >= 0 ? '+' : ''}${val}%` });
      mods.push({ bucket: 'meleeArc', kind: op.kind, value: val, label: `近接角度 ${val >= 0 ? '+' : ''}${val}%` });
      continue;
    }

    // 近接攻撃射程
    m = line.match(new RegExp(`近接(?:攻撃)?(?:射程|リーチ)\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'meleeRange', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 近接攻撃角度
    m = line.match(new RegExp(`(?:近接(?:攻撃)?|斬撃)角度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'meleeArc', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 近接攻撃速度
    m = line.match(new RegExp(`近接(?:攻撃)?速度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'meleeSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 近接ダメージ
    m = line.match(new RegExp(`近接(?:攻撃)?ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'meleeDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // エネルギー回復効率
    m = line.match(new RegExp(`エネルギー回復(?:効率|速度)\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'energyRegen', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 最大エネルギー
    m = line.match(new RegExp(`(?:最大)?エネルギー\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}?$`));
    if (m) {
      const op = verbToOp(m[2] || '増加');
      mods.push({ bucket: 'maxEnergy', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 最大ライフ（動詞省略も許容）
    m = line.match(new RegExp(`(?:最大)?(?:ライフ|HP)\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}?$`));
    if (m) {
      const op = verbToOp(m[2] || '増加');
      mods.push({ bucket: 'maxHp', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // 移動速度
    m = line.match(new RegExp(`^移動速度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'moveSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // ダメージ（全般）
    m = line.match(new RegExp(`^ダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'allDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
  }

  return mods;
}

function applyStructuredEffect(stats, eff) {
  const val = Number(eff.value) || 0;
  const isMul = eff.op === 'mul' || eff.op === '%';
  const kind = isMul ? 'inc' : 'flat';

  switch (eff.param) {
    case 'meleeDamage':
      applyToBucket(stats.meleeDamage, kind, val);
      break;
    case 'gunDamage':
      applyToBucket(stats.gunDamage, kind, val);
      break;
    case 'meleeRange':
      applyToBucket(stats.meleeRange, kind, val);
      break;
    case 'meleeArc':
      applyToBucket(stats.meleeArc, kind, val);
      break;
    case 'meleeCooldown':
      if (isMul) applyToBucket(stats.meleeSpeed, 'inc', -val);
      break;
    case 'meleeCost':
      applyToBucket(stats.meleeEnergyCost, kind, val);
      break;
    case 'breakDamageMult':
      applyToBucket(stats.breakDamageMult, kind, val);
      break;
    case 'parryWindow':
      applyToBucket(stats.parryWindow, kind, val);
      break;
    case 'parryPostureDmg':
      applyToBucket(stats.parryPostureDamage, kind, val);
      break;
    case 'reflectDamageMult':
      applyToBucket(stats.reflectedBulletDamage, kind, val);
      break;
    case 'blockCost':
      applyToBucket(stats.guardEnergyCost, kind, val);
      break;
    case 'maxHp':
      applyToBucket(stats.maxHp, kind, val);
      break;
    case 'dmgReduction':
      stats.dmgReductionPct += val;
      break;
    case 'hpRegen':
      stats.hpRegenPerSec += val;
      break;
    case 'healOnParry':
      stats.healOnParry += val;
      break;
    case 'maxEnergy':
      applyToBucket(stats.maxEnergy, kind, val);
      break;
    case 'energyRegen':
      applyToBucket(stats.energyRegen, kind, val);
      break;
    case 'dodgeCost':
      applyToBucket(stats.dodgeCost, kind, val);
      break;
    case 'dodgeCooldown':
      applyToBucket(stats.dodgeCooldown, kind, val);
      break;
    case 'dodgeInvuln':
      applyToBucket(stats.dodgeInvuln, kind, val);
      break;
    case 'dodgeDistance':
      applyToBucket(stats.dodgeDistance, kind, val);
      break;
    default:
      break;
  }
}

function getNodeParsedModifiers(node) {
  if (!node) return [];
  if (Array.isArray(node.effects) && node.effects.length > 0) {
    return node.effects.map((e) => ({
      structured: true,
      effect: e,
      label: `${e.param} ${Number(e.value) >= 0 ? '+' : ''}${e.value}${e.op === 'mul' ? '%' : ''}`,
    }));
  }
  return parseMeritTextToModifiers(node.merit);
}

// ============================================================
// SkillTreeManager
// ============================================================
class SkillTreeManager {
  constructor() {
    this.tree = { version: 1, meta: {}, clusters: [], nodes: [], edges: [] };
    this.nodeMap = new Map();
    this.adjacency = new Map();
    this.rootNodeIds = new Set();

    this.allocatedIds = new Set();
    this.skillPoints = 0;
    this.loaded = false;
    this.listeners = new Set();

    if (NS.EMBEDDED_SKILL_TREE && Array.isArray(NS.EMBEDDED_SKILL_TREE.nodes)) {
      this.setTreeData(NS.EMBEDDED_SKILL_TREE);
      this._loadSave();
      this.loaded = true;
    }
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emitChange() {
    for (const fn of this.listeners) {
      try {
        fn(this);
      } catch (err) {
        console.error(err);
      }
    }
  }

  async load(url = './src/data/skillTree.json') {
    const isFileProtocol =
      typeof window !== 'undefined' &&
      window.location &&
      window.location.protocol === 'file:';

    if (!isFileProtocol) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        this.setTreeData(data);
        this._loadSave();
        this.loaded = true;
        this._emitChange();
        return true;
      } catch (err) {
        console.warn('skillTree.json fetch failed, using embedded data:', err);
      }
    }

    if (NS.EMBEDDED_SKILL_TREE && Array.isArray(NS.EMBEDDED_SKILL_TREE.nodes)) {
      this.setTreeData(NS.EMBEDDED_SKILL_TREE);
      this._loadSave();
      this.loaded = true;
      this._emitChange();
      return true;
    }

    this.loaded = false;
    this._emitChange();
    return false;
  }

  loadFromObject(data) {
    if (!data || !Array.isArray(data.nodes)) return false;
    this.setTreeData(data);
    for (const id of Array.from(this.allocatedIds)) {
      if (!this.nodeMap.has(id)) {
        this.allocatedIds.delete(id);
        this.skillPoints += 1;
      }
    }
    this.loaded = true;
    this._save();
    this._emitChange();
    return true;
  }

  setTreeData(data) {
    const nodes = Array.isArray(data?.nodes) ? data.nodes : [];
    const edges = Array.isArray(data?.edges) ? data.edges : [];
    const clusters = Array.isArray(data?.clusters) ? data.clusters : [];

    this.tree = {
      version: data?.version || 1,
      meta: data?.meta || {},
      clusters,
      nodes,
      edges,
    };

    this.nodeMap.clear();
    this.adjacency.clear();
    for (const n of nodes) {
      this.nodeMap.set(n.id, n);
      this.adjacency.set(n.id, new Set());
    }
    for (const e of edges) {
      if (this.adjacency.has(e.from) && this.adjacency.has(e.to)) {
        this.adjacency.get(e.from).add(e.to);
        this.adjacency.get(e.to).add(e.from);
      }
    }

    this._detectRootNodes();
  }

  _detectRootNodes() {
    this.rootNodeIds.clear();
    const explicitStarts = this.tree.nodes.filter((n) => n.type === 'start');
    if (explicitStarts.length > 0) {
      explicitStarts.forEach((n) => this.rootNodeIds.add(n.id));
      return;
    }

    const smTri = ['SM-01', 'SM-02', 'SM-03'];
    if (
      smTri.every((id) => this.nodeMap.has(id)) &&
      this.adjacency.get('SM-01').has('SM-02') &&
      this.adjacency.get('SM-02').has('SM-03') &&
      this.adjacency.get('SM-03').has('SM-01')
    ) {
      smTri.forEach((id) => this.rootNodeIds.add(id));
      return;
    }

    const sorted = this.tree.nodes
      .slice()
      .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    sorted.slice(0, 3).forEach((n) => this.rootNodeIds.add(n.id));
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.skillPoints === 'number' && Number.isFinite(saved.skillPoints)) {
        this.skillPoints = Math.max(0, Math.floor(saved.skillPoints));
      }
      if (Array.isArray(saved.allocatedIds)) {
        this.allocatedIds.clear();
        for (const id of saved.allocatedIds) {
          if (this.nodeMap.has(id)) this.allocatedIds.add(id);
        }
      }
    } catch {
      // ignore
    }
  }

  _save() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          skillPoints: this.skillPoints,
          allocatedIds: Array.from(this.allocatedIds),
        })
      );
    } catch {
      // ignore
    }
  }

  isRoot(nodeId) {
    return this.rootNodeIds.has(nodeId);
  }

  isAllocated(nodeId) {
    return this.allocatedIds.has(nodeId);
  }

  isReachable(nodeId) {
    if (!this.nodeMap.has(nodeId) || this.allocatedIds.has(nodeId)) return false;
    if (this.rootNodeIds.has(nodeId)) return true;
    const neighbors = this.adjacency.get(nodeId);
    if (!neighbors) return false;
    for (const nb of neighbors) {
      if (this.allocatedIds.has(nb)) return true;
    }
    return false;
  }

  canAllocate(nodeId) {
    return this.skillPoints > 0 && this.isReachable(nodeId);
  }

  canDeallocate(nodeId) {
    if (!this.allocatedIds.has(nodeId)) return false;
    const remaining = new Set(this.allocatedIds);
    remaining.delete(nodeId);
    if (remaining.size === 0) return true;

    const queue = [];
    const visited = new Set();
    for (const rId of this.rootNodeIds) {
      if (remaining.has(rId)) {
        queue.push(rId);
        visited.add(rId);
      }
    }
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const nb of this.adjacency.get(curr) || []) {
        if (remaining.has(nb) && !visited.has(nb)) {
          visited.add(nb);
          queue.push(nb);
        }
      }
    }
    return visited.size === remaining.size;
  }

  allocate(nodeId) {
    if (!this.canAllocate(nodeId)) {
      if (this.isReachable(nodeId) && this.skillPoints <= 0) {
        return { ok: false, reason: 'no_sp' };
      }
      return { ok: false, reason: 'locked' };
    }
    this.allocatedIds.add(nodeId);
    this.skillPoints -= 1;
    this._save();
    this._emitChange();
    return { ok: true };
  }

  deallocate(nodeId) {
    if (!this.allocatedIds.has(nodeId)) return { ok: false, reason: 'not_allocated' };
    if (!this.canDeallocate(nodeId)) return { ok: false, reason: 'breaks_connectivity' };
    this.allocatedIds.delete(nodeId);
    this.skillPoints += 1;
    this._save();
    this._emitChange();
    return { ok: true };
  }

  resetAllAllocations() {
    const refunded = this.allocatedIds.size;
    if (refunded === 0) return 0;
    this.allocatedIds.clear();
    this.skillPoints += refunded;
    this._save();
    this._emitChange();
    return refunded;
  }

  addSkillPoints(amount) {
    const add = Math.max(0, Math.floor(Number(amount) || 0));
    if (add <= 0) return;
    this.skillPoints += add;
    this._save();
    this._emitChange();
  }

  resetAllData() {
    this.allocatedIds.clear();
    this.skillPoints = 0;
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    this._emitChange();
  }

  allocateAllDescribedNodes() {
    const targets = this.tree.nodes.filter((n) => getNodeParsedModifiers(n).length > 0);
    if (targets.length === 0) return 0;

    const parent = new Map();
    const queue = [];
    for (const rId of this.rootNodeIds) {
      parent.set(rId, null);
      queue.push(rId);
    }
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const nb of this.adjacency.get(curr) || []) {
        if (!parent.has(nb)) {
          parent.set(nb, curr);
          queue.push(nb);
        }
      }
    }

    const needed = new Set();
    for (const t of targets) {
      if (!parent.has(t.id)) continue;
      let cur = t.id;
      while (cur !== null && cur !== undefined) {
        if (!this.allocatedIds.has(cur)) needed.add(cur);
        cur = parent.get(cur);
      }
    }

    if (needed.size === 0) return 0;
    if (this.skillPoints < needed.size) this.skillPoints = needed.size;
    for (const id of needed) {
      this.allocatedIds.add(id);
      this.skillPoints -= 1;
    }
    this._save();
    this._emitChange();
    return needed.size;
  }

  computeStats() {
    const stats = createEmptySkillStats();
    stats.allocatedCount = this.allocatedIds.size;

    for (const id of this.allocatedIds) {
      const node = this.nodeMap.get(id);
      if (!node) continue;

      if (Array.isArray(node.flags)) {
        for (const f of node.flags) {
          stats.flags.add(f);
          if (f === 'no_normal_block') stats.noNormalBlock = true;
        }
      }

      const mods = getNodeParsedModifiers(node);
      if (mods.length > 0) stats.activeEffectCount += 1;

      for (const mod of mods) {
        if (mod.structured) {
          applyStructuredEffect(stats, mod.effect);
        } else if (mod.attribute && stats.attributes[mod.attribute] !== undefined) {
          stats.attributes[mod.attribute] += mod.value;
        } else if (mod.special) {
          if (mod.special === 'masterChargeEnabled') {
            stats.masterChargeEnabled = true;
            stats.masterChargeBreakMorePct = Math.max(stats.masterChargeBreakMorePct, mod.value || 5);
            stats.masterChargePostureMorePct = Math.max(stats.masterChargePostureMorePct, mod.value || 5);
          } else if (mod.special === 'championChargeEnabled') {
            stats.championChargeEnabled = true;
            stats.championChargeChancePct = Math.max(stats.championChargeChancePct, mod.value || 5);
            stats.championChargeSpeedMorePct = Math.max(stats.championChargeSpeedMorePct, 5);
            stats.championChargeAreaMorePct = Math.max(stats.championChargeAreaMorePct, 5);
          } else if (mod.special === 'ironChargeEnabled') {
            stats.ironChargeEnabled = true;
            stats.ironChargeRecoveryMorePct = Math.max(stats.ironChargeRecoveryMorePct, 5);
            stats.ironChargeDrPct = Math.max(stats.ironChargeDrPct, 2);
          } else {
            stats[mod.special] = true;
          }
        } else if (mod.bucket && stats[mod.bucket]) {
          applyToBucket(stats[mod.bucket], mod.kind, mod.value);
        } else if (mod.damageType && stats.damageTypes[mod.damageType]) {
          applyToBucket(stats.damageTypes[mod.damageType], mod.kind, mod.value);
        } else if (mod.prop) {
          if (mod.mode === 'max') {
            stats[mod.prop] = Math.max(stats[mod.prop] || 0, mod.value);
          } else {
            stats[mod.prop] = (stats[mod.prop] || 0) + mod.value;
          }
        }
      }
    }

    // 3能力値（演算・駆動・循環）からの派生ボーナスを各バケットに適用
    const calc = stats.attributes.calc;
    const drive = stats.attributes.drive;
    const circ = stats.attributes.circ;

    // 演算：5ごとに回避CD効率+1%、10ごとにすべての攻撃速度+1%
    const calcDodgeCd = Math.floor(calc / 5) * 1;
    const calcAllAtkSpd = Math.floor(calc / 10) * 1;
    if (calcDodgeCd > 0) applyToBucket(stats.dodgeCooldownEff, 'inc', calcDodgeCd);
    if (calcAllAtkSpd > 0) applyToBucket(stats.allAttackSpeed, 'inc', calcAllAtkSpd);

    // 駆動：5ごとに最大エネルギー+5、10ごとにエネルギー回復速度+1%
    const driveMaxEn = Math.floor(drive / 5) * 5;
    const driveEnRegen = Math.floor(drive / 10) * 1;
    if (driveMaxEn > 0) applyToBucket(stats.maxEnergy, 'flat', driveMaxEn);
    if (driveEnRegen > 0) applyToBucket(stats.energyRegen, 'inc', driveEnRegen);

    // 循環：5ごとに最大ライフ+5（CL-22-01で+5追加）、10ごとに体幹ダメージ+1%
    const circMaxHp = Math.floor(circ / 5) * (5 + (stats.circBonusHpPer5 || 0));
    const circPosture = Math.floor(circ / 10) * 1;
    if (circMaxHp > 0) applyToBucket(stats.maxHp, 'flat', circMaxHp);
    if (circPosture > 0) applyToBucket(stats.postureDamage, 'inc', circPosture);

    // CL-35-03: 最大ライフに対する増減が、指定割合（30%）ですべての攻撃範囲にも影響
    if (stats.maxHpToAreaRatioPct > 0) {
      const ratio = stats.maxHpToAreaRatioPct / 100;
      if (stats.maxHp.inc !== 0) {
        applyToBucket(stats.allAttackArea, 'inc', stats.maxHp.inc * ratio);
      }
      if (Math.abs(stats.maxHp.more - 1) > 0.0001) {
        const moreDeltaPct = (stats.maxHp.more - 1) * 100 * ratio;
        applyToBucket(stats.allAttackArea, 'more', moreDeltaPct);
      }
    }

    return stats;
  }

  getActiveSummaryLines(stats = this.computeStats(), levelHpBonus = 0) {
    const lines = [];
    const pushIf = (cond, label, value, accent = 'cyan') => {
      if (cond) lines.push({ label, value, accent });
    };
    const fmtBucket = (b) => {
      const parts = [];
      if (b.flat !== 0) parts.push(`${b.flat > 0 ? '+' : ''}${b.flat}`);
      if (b.inc !== 0) parts.push(`${b.inc > 0 ? '+' : ''}${b.inc}% 加算`);
      if (Math.abs(b.more - 1) > 0.0001) parts.push(`x${b.more.toFixed(2)} 乗算`);
      return parts.join(' / ');
    };
    const hasBucket = (b) => b && (b.flat !== 0 || b.inc !== 0 || Math.abs(b.more - 1) > 0.0001);

    // 3能力値サマリー
    const { calc, drive, circ } = stats.attributes;
    pushIf(
      calc > 0,
      '演算 (右上)',
      `${calc} (回避CD効率+${Math.floor(calc / 5)}% / 全攻速+${Math.floor(calc / 10)}%)`,
      'cyan'
    );
    pushIf(
      drive > 0,
      '駆動 (下)',
      `${drive} (最大EN+${Math.floor(drive / 5) * 5} / EN回復+${Math.floor(drive / 10)}%)`,
      'amber'
    );
    pushIf(
      circ > 0,
      '循環 (左上)',
      `${circ} (最大HP+${Math.floor(circ / 5) * 5} / 体幹ダメ+${Math.floor(circ / 10)}%)`,
      'green'
    );

    const baseHp = (NS.PLAYER_CONFIG ? NS.PLAYER_CONFIG.maxHp : 100) + levelHpBonus;
    const effHp = Math.round(evalBucket(baseHp, stats.maxHp, 1));
    pushIf(hasBucket(stats.maxHp) || levelHpBonus > 0, '最大ライフ', `${effHp} (${fmtBucket(stats.maxHp) || 'Lv補正'})`, 'green');

    const baseEn = NS.PLAYER_CONFIG ? NS.PLAYER_CONFIG.maxEnergy : 100;
    const effEn = stats.bloodMagic ? 0 : Math.round(evalBucket(baseEn, stats.maxEnergy, 0));
    pushIf(hasBucket(stats.maxEnergy) || stats.bloodMagic, '最大エネルギー', stats.bloodMagic ? '0 (ライフ消費)' : `${effEn} (${fmtBucket(stats.maxEnergy)})`, 'cyan');

    pushIf(hasBucket(stats.energyRegen), 'エネルギー回復効率', fmtBucket(stats.energyRegen), 'cyan');
    pushIf(hasBucket(stats.energyCost), '全エネルギー消費', fmtBucket(stats.energyCost), 'cyan');
    pushIf(stats.freeEnergyChancePct > 0, 'エネルギー無消費確率', `${stats.freeEnergyChancePct}%`, 'cyan');

    pushIf(hasBucket(stats.allDamage), '全ダメージ', fmtBucket(stats.allDamage), 'amber');
    pushIf(hasBucket(stats.allAttackSpeed), 'すべての攻撃速度', fmtBucket(stats.allAttackSpeed), 'cyan');
    pushIf(hasBucket(stats.allAttackArea), 'すべての攻撃範囲', fmtBucket(stats.allAttackArea), 'cyan');
    pushIf(hasBucket(stats.moveSpeed), '移動速度', fmtBucket(stats.moveSpeed), 'cyan');

    pushIf(hasBucket(stats.meleeDamage), '近接ダメージ', fmtBucket(stats.meleeDamage), 'amber');
    pushIf(hasBucket(stats.gunDamage), '機銃ダメージ (全般)', fmtBucket(stats.gunDamage), 'cyan');
    pushIf(hasBucket(stats.rifleDamage), 'ライフルダメージ', fmtBucket(stats.rifleDamage), 'cyan');
    pushIf(hasBucket(stats.missileDamage), 'ミサイルダメージ', fmtBucket(stats.missileDamage), 'amber');
    pushIf(hasBucket(stats.pulseDamage), 'パルスダメージ', fmtBucket(stats.pulseDamage), 'cyan');
    pushIf(hasBucket(stats.gunAttackSpeed), '機銃攻撃速度', fmtBucket(stats.gunAttackSpeed), 'cyan');
    pushIf(hasBucket(stats.gunRange), '機銃射程', fmtBucket(stats.gunRange), 'cyan');
    pushIf(hasBucket(stats.gunArea), '機銃攻撃範囲', fmtBucket(stats.gunArea), 'cyan');
    pushIf(hasBucket(stats.pulseArea), 'パルス攻撃範囲', fmtBucket(stats.pulseArea), 'cyan');
    pushIf(hasBucket(stats.rifleBulletSpeed), 'ライフル弾速', fmtBucket(stats.rifleBulletSpeed), 'cyan');
    pushIf(hasBucket(stats.missileHoming), 'ミサイル誘導性能', fmtBucket(stats.missileHoming), 'amber');
    pushIf(hasBucket(stats.magazineSize), 'マガジンサイズ', fmtBucket(stats.magazineSize), 'cyan');
    pushIf(hasBucket(stats.reloadSpeed), 'リロード速度', fmtBucket(stats.reloadSpeed), 'cyan');
    pushIf(stats.freeAmmoChancePct > 0, '弾薬無消費確率', `${stats.freeAmmoChancePct}%`, 'cyan');
    pushIf(stats.instantReloadChancePct > 0, '即時リロード確率', `${stats.instantReloadChancePct}%`, 'cyan');
    pushIf(stats.ammoOnMeleePct > 0, '近接時弾丸生成', `最大マガジンの ${stats.ammoOnMeleePct}%`, 'cyan');
    pushIf(stats.ammoOnParryPct > 0, 'パリィ時弾丸生成', `最大マガジンの ${stats.ammoOnParryPct}%`, 'cyan');
    pushIf(stats.ammoOnDodgeEvadePct > 0, '回避時弾丸生成', `最大マガジンの ${stats.ammoOnDodgeEvadePct}%`, 'cyan');
    pushIf(stats.gunExtraProjectileChancePct > 0, '機銃追加弾確率', `${stats.gunExtraProjectileChancePct}%`, 'cyan');
    pushIf(stats.pulseEchoChancePct > 0, 'パルス再発生確率', `${stats.pulseEchoChancePct}%`, 'cyan');

    pushIf(hasBucket(stats.meleeSpeed), '近接攻撃速度', fmtBucket(stats.meleeSpeed), 'amber');
    pushIf(hasBucket(stats.meleeRange), '近接射程', fmtBucket(stats.meleeRange), 'amber');
    pushIf(hasBucket(stats.meleeArc), '近接角度', fmtBucket(stats.meleeArc), 'amber');
    pushIf(hasBucket(stats.meleeEnergyCost), '近接エネルギー消費', fmtBucket(stats.meleeEnergyCost), 'amber');
    pushIf(stats.meleeFreeEnergyChancePct > 0, '近接エネ無消費確率', `${stats.meleeFreeEnergyChancePct}%`, 'amber');
    pushIf(stats.meleeDoubleChancePct > 0, '近接2倍会心率', `${stats.meleeDoubleChancePct}%`, 'gold');
    pushIf(stats.meleeLeechPct > 0, '近接ライフ吸収', `${stats.meleeLeechPct}%`, 'green');

    // 回避系
    pushIf(hasBucket(stats.dodgeCooldownEff), '回避CD効率', fmtBucket(stats.dodgeCooldownEff), 'cyan');
    pushIf(hasBucket(stats.dodgeInvuln), '回避無敵時間', fmtBucket(stats.dodgeInvuln), 'cyan');
    pushIf(hasBucket(stats.dodgeDistance), '回避距離', fmtBucket(stats.dodgeDistance), 'cyan');
    pushIf(hasBucket(stats.dodgeCost), '回避消費エネルギー', fmtBucket(stats.dodgeCost), 'cyan');

    // ダメージタイプ別枠
    for (const [key, info] of Object.entries(DAMAGE_TYPES)) {
      pushIf(hasBucket(stats.damageTypes[key]), `${info.label}ダメージ`, fmtBucket(stats.damageTypes[key]), 'amber');
    }

    pushIf(hasBucket(stats.reflectedBulletDamage), '反射弾ダメージ', fmtBucket(stats.reflectedBulletDamage), 'cyan');
    pushIf(hasBucket(stats.detonatedMissileDamage), '誘爆ミサイルダメージ', fmtBucket(stats.detonatedMissileDamage), 'amber');

    pushIf(hasBucket(stats.shieldArc) || stats.fullCircleShield, 'シールド角度', stats.fullCircleShield ? '360° (全方向)' : fmtBucket(stats.shieldArc), 'cyan');
    pushIf(hasBucket(stats.guardEnergyCost), '防御時エネ消費', fmtBucket(stats.guardEnergyCost), 'cyan');
    pushIf(hasBucket(stats.parryWindow), 'パリィ受付時間', fmtBucket(stats.parryWindow), 'cyan');
    pushIf(hasBucket(stats.parryCooldownEff), 'パリィCD効率', fmtBucket(stats.parryCooldownEff), 'cyan');
    pushIf(stats.parryEnergyRestorePct > 0, 'パリィ時エネ回復', `+${stats.parryEnergyRestorePct}%`, 'cyan');
    pushIf(stats.parryPostureRatioDmgPct > 0, 'パリィ時現在体幹ダメージ', `${stats.parryPostureRatioDmgPct}%`, 'gold');

    pushIf(hasBucket(stats.postureDamage), '体幹ダメージ (全般)', fmtBucket(stats.postureDamage), 'amber');
    pushIf(hasBucket(stats.parryPostureDamage), 'パリィ時体幹ダメージ', fmtBucket(stats.parryPostureDamage), 'amber');

    const baseBreakMult = NS.ENEMY_CONFIG ? NS.ENEMY_CONFIG.breakDamageMultiplier : 2.75;
    const effBreak = calculateBreakMultiplier(stats, baseBreakMult, 0, false);
    const effMeleeBreak = calculateBreakMultiplier(stats, baseBreakMult, 0, true);
    pushIf(hasBucket(stats.breakDamageMult), '対ブレイク倍率 (全般)', `x${effBreak.toFixed(2)} (${fmtBucket(stats.breakDamageMult)})`, 'gold');
    pushIf(hasBucket(stats.meleeBreakDamageMult), '近接対ブレイク倍率', `x${effMeleeBreak.toFixed(2)} (${fmtBucket(stats.meleeBreakDamageMult)})`, 'gold');
    pushIf(hasBucket(stats.enemyBreakDuration), '敵ブレイク時間', fmtBucket(stats.enemyBreakDuration), 'gold');
    pushIf(stats.breakExecuteThresholdPct > 0, 'ブレイク即死ライン', `HP ${stats.breakExecuteThresholdPct}%以下`, 'danger');
    pushIf(stats.breakEnergyRegenPct > 0, 'ブレイク時エネ回復(1s)', `${stats.breakEnergyRegenPct}%`, 'cyan');

    // ダメージ軽減（加算・上限75%＋最大値ボーナス）＆回復・熱武器系
    const drCap = Math.min(90, 75 + (stats.maxDmgReductionBonusPct || 0));
    pushIf(
      stats.dmgReductionPct > 0 || stats.maxDmgReductionBonusPct > 0,
      'ダメージ軽減 (加算)',
      `+${stats.dmgReductionPct}% (上限 ${drCap}%)`,
      'green'
    );
    pushIf(stats.hitDmgReductionPct > 0, 'ヒットダメージ軽減', `+${stats.hitDmgReductionPct}%`, 'green');
    pushIf(stats.dotDmgReductionPct > 0, 'DoTダメージ軽減', `+${stats.dotDmgReductionPct}%`, 'green');
    pushIf(stats.highEnergyDmgReductionPct > 0, 'エネ50%以上時軽減', `+${stats.highEnergyDmgReductionPct}%`, 'green');
    pushIf(stats.hitProcDrChancePct > 0, '被弾時追加軽減', `${stats.hitProcDrChancePct}%で +${stats.hitProcDrBonusPct}%`, 'green');
    pushIf(hasBucket(stats.damageTaken), 'すべての被ダメージ', fmtBucket(stats.damageTaken), 'amber');
    pushIf(stats.lifeRegenPctPerSec > 0, 'ライフ自動回復', `毎秒 +${stats.lifeRegenPctPerSec}%`, 'green');
    pushIf(stats.recentHitRegenPctPerSec > 0, '被弾後自動回復', `${stats.recentHitRegenDuration}秒間 +${stats.recentHitRegenPctPerSec}%/s`, 'green');
    pushIf(hasBucket(stats.lifeRecovery), 'ライフ回復量', fmtBucket(stats.lifeRecovery), 'green');
    pushIf(hasBucket(stats.repairHealAmount) || stats.repairMaxUsesAdd > 0 || stats.repairOnKillChancePct > 0, 'リペア強化',
      [
        hasBucket(stats.repairHealAmount) ? `回復量 ${fmtBucket(stats.repairHealAmount)}` : null,
        stats.repairMaxUsesAdd > 0 ? `回数 +${stats.repairMaxUsesAdd}` : null,
        stats.repairOnKillChancePct > 0 ? `撃破時${stats.repairOnKillChancePct}%回復` : null,
      ].filter(Boolean).join(' / '),
      'green'
    );
    pushIf(stats.energyCostToLifePct > 0, '消費エネ→ライフ肩代わり', `${stats.energyCostToLifePct}%`, 'danger');
    pushIf(stats.ailmentAvoidChancePct > 0, '状態異常回避', `${stats.ailmentAvoidChancePct}%`, 'cyan');
    pushIf(stats.ailmentThresholdIncPct > 0, '状態異常閾値', `+${stats.ailmentThresholdIncPct}%`, 'cyan');
    pushIf(hasBucket(stats.heatEnergyCost), '熱武器エネルギー消費', fmtBucket(stats.heatEnergyCost), 'amber');
    pushIf(hasBucket(stats.heatArea), '熱武器攻撃範囲', fmtBucket(stats.heatArea), 'amber');
    pushIf(stats.heatDecayBonusSec > 0, '熱ダメージ継続時間', `+${stats.heatDecayBonusSec}秒`, 'amber');
    pushIf(hasBucket(stats.heatSpeed), '熱ダメージ加速', fmtBucket(stats.heatSpeed), 'amber');
    pushIf(stats.heatDealsPosture, '熱ダメージ体幹付与', '有効', 'gold');

    // 状態異常系（ベース確率5% + スキル加算）
    const traumaEff = Math.round(20 * evalBucket(1, stats.traumaEffect, 0.2));
    const traumaDur = evalBucket(4.0, stats.traumaDuration, 0.5).toFixed(1);
    pushIf(
      stats.traumaChancePct > 0 || hasBucket(stats.traumaDuration) || hasBucket(stats.traumaEffect),
      '外傷 (物理)',
      `確率 ${5 + stats.traumaChancePct}% / ${traumaDur}s / ライフ被ダメ+${traumaEff}%上昇`,
      'amber'
    );
    const magnetEff = Math.round(20 * evalBucket(1, stats.magnetEffect, 0.2));
    const magnetDur = evalBucket(4.0, stats.magnetDuration, 0.5).toFixed(1);
    pushIf(
      stats.magnetChancePct > 0 || hasBucket(stats.magnetDuration) || hasBucket(stats.magnetEffect),
      '帯磁 (電磁)',
      `確率 ${5 + stats.magnetChancePct}% / ${magnetDur}s / 体幹被ダメ+${magnetEff}%上昇`,
      'cyan'
    );
    const afterDmgPct = (5 * evalBucket(1, stats.aftershockDamage, 0.1)).toFixed(1);
    pushIf(
      stats.aftershockChancePct > 0 || hasBucket(stats.aftershockArea) || hasBucket(stats.aftershockDamage),
      '余波 (爆破)',
      `確率 ${5 + stats.aftershockChancePct}% / 周囲へ最大HP ${afterDmgPct}%特殊ダメ${hasBucket(stats.aftershockArea) ? ' / 範囲 ' + fmtBucket(stats.aftershockArea) : ''}`,
      'amber'
    );
    pushIf(hasBucket(stats.ailmentTargetDamageMore), '状態異常敵へのダメージ', fmtBucket(stats.ailmentTargetDamageMore), 'gold');

    // 特殊・キーストーン機構
    pushIf(stats.bloodMagic, 'キーストーン: 血の代償', 'エネ0・ライフ消費', 'danger');
    pushIf(stats.noNormalBlock, 'キーストーン: 防御不可', 'パリィ専用', 'danger');
    pushIf(stats.boomerangSaber, 'キーストーン: 投擲セイバー', '往復ブーメラン (近接-75%乗算)', 'gold');
    pushIf(stats.dualGunOnly, 'キーストーン: 機銃二丁特化', '近接/熱武器不可・機銃2枠装備', 'cyan');
    pushIf(stats.chargeSyncKeystone, 'キーストーン: チャージ共鳴', '獲得時50%で全種+1 / 喪失で全喪失', 'gold');
    pushIf(stats.incineratorKeystone, 'キーストーン: 焼却者', '熱武器継続0.5s毎 +2%熱ダメ＆消費上昇', 'danger');
    pushIf(stats.riflePierce, 'ライフル貫通', '敵を貫通', 'cyan');
    pushIf(stats.rifleSplit, 'ライフルスプリット', 'ヒット時最大3体へ1/4小弾', 'cyan');
    pushIf(stats.missileClusterSplit, 'ミサイル分裂', 'ヒット時小ミサイルx4 (5%)', 'amber');
    pushIf(stats.gunShrapnelOnHit, '機銃破片', 'ヒット時3破片 (100%)', 'gold');
    pushIf(
      stats.masterChargeEnabled,
      '達人チャージ',
      `最大3 (ブレイク/体幹+${stats.masterChargeBreakMorePct}%乗算 / ダメ+${stats.masterChargeDamageIncPct}% / 消費-${stats.masterChargeEnergyCostRedPct}%)`,
      'gold'
    );
    pushIf(
      stats.championChargeEnabled,
      '覇者チャージ',
      `最大3 (攻速/範囲+${stats.championChargeSpeedMorePct}%乗算 / 無敵+${stats.championChargeDodgeInvulnIncPct}% / 移動+${stats.championChargeMoveSpeedIncPct}%)`,
      'cyan'
    );
    pushIf(
      stats.ironChargeEnabled,
      '鉄人チャージ',
      `最大3 (回復量+${stats.ironChargeRecoveryMorePct}%乗算 / 軽減+${stats.ironChargeDrPct}%${stats.ironChargeAreaIncPct > 0 ? ` / 範囲+${stats.ironChargeAreaIncPct}%` : ''}${stats.ironChargeRegenPctPerSec > 0 ? ` / 自動回復+${stats.ironChargeRegenPctPerSec}%/s` : ''})`,
      'green'
    );
    pushIf(stats.meleeTornadoOn3Hits, '3連ヒット竜巻', '発動有効', 'gold');
    pushIf(stats.fullHpLightWave, '最大HP光波', 'セイバー1/2ダメ', 'cyan');
    pushIf(stats.guardExplosion, '防御時爆発', '周囲に体幹ダメ', 'amber');
    pushIf(stats.parryExplosion, 'パリィ成功時爆発', '周囲に体幹ダメ', 'gold');

    return lines;
  }
}

NS.SKILL_THEMES = SKILL_THEMES;
NS.NODE_RADII = NODE_RADII;
NS.DAMAGE_TYPES = DAMAGE_TYPES;
NS.ATTRIBUTE_DEFS = ATTRIBUTE_DEFS;
NS.createBucket = createBucket;
NS.evalBucket = evalBucket;
NS.createEmptySkillStats = createEmptySkillStats;
NS.calculateDamage = calculateDamage;
NS.calculateBreakMultiplier = calculateBreakMultiplier;
NS.parseMeritTextToModifiers = parseMeritTextToModifiers;
NS.getNodeParsedModifiers = getNodeParsedModifiers;
NS.SkillTreeManager = SkillTreeManager;
})(window.DanmakuProto = window.DanmakuProto || {});
