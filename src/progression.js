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
    bulletLifetime: 2.0,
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
 * ビルド全体の実戦ベース実効DPSエンジン
 * - 対標準ボス（基礎ダメージ軽減40%）基準
 * - バフ・現在エネルギーはゆるめの巡航想定（発動可能な無名バフ・条件付きバフも稼働判定して反映）
 * - 余波は敵最大ライフ依存の特殊ダメージのため総合DPSには混ぜず、別枠の aftershockInfo として返す
 */
function computeBuildEffectiveDps(opts = {}) {
  const s = opts.skillStats || (NS.createEmptySkillStats ? NS.createEmptySkillStats() : {});
  const w1Spec = opts.weapon1Spec || null;
  const w2Spec = opts.weapon2Spec || null;
  const w1Mod = opts.weapon1ModStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
  const w2Mod = opts.weapon2ModStats || (NS.createEmptyModStats ? NS.createEmptyModStats() : {});
  const levelHpBonus = Number(opts.levelHpBonus) || 0;
  const pCfg = NS.PLAYER_CONFIG || {};

  const evalB = (base, bucket, minVal = 0) =>
    bucket && typeof NS.evalBucket === 'function' ? NS.evalBucket(base, bucket, minVal) : Math.max(minVal, base);

  const isDualGun = Boolean(s.dualGunOnly);
  const noGun = Boolean(s.noGunAllowed);
  const maxHp = Math.max(1, Math.round(evalB((pCfg.maxHp || 100) + levelHpBonus, s.maxHp, 1)));
  const maxEn = s.bloodMagic ? 0 : Math.max(1, Math.round(evalB(pCfg.maxEnergy || 100, s.maxEnergy, 1)));
  const enRegenBase = s.bloodMagic
    ? 0
    : evalB(pCfg.energyRegenPerSec || pCfg.energyRegenRate || 26, s.energyRegen, 0) +
      (maxEn * (s.energyRegenPctPerSec || 0)) / 100;
  const lifeRegenSec = (maxHp * (s.lifeRegenPctPerSec || 0)) / 100;
  const drCap = Math.min(90, 75 + (s.maxDmgReductionBonusPct || 0));
  const effDrPct = Math.min(drCap, Math.max(0, s.dmgReductionPct || 0));

  // 武器リストの構築（二丁時は両方機銃、純近接時は通常機銃無効だがゼファルクス二刀流セイバーは有効）
  const activeWeapons = [];
  if (w1Spec && (!isDualGun || w1Spec.weaponCategory === 'gun')) {
    activeWeapons.push({ slot: 1, spec: w1Spec, mod: w1Mod });
  }
  if (w2Spec && (!noGun || w2Spec.canEquipInGunSlot)) {
    activeWeapons.push({ slot: 2, spec: w2Spec, mod: w2Mod });
  }
  const hasHeatWeapon = activeWeapons.some((w) => Boolean(w.spec.isHeatWeapon));
  const hasMeleeWeapon = activeWeapons.some((w) => w.spec.weaponCategory === 'melee');
  const hasGunWeapon = activeWeapons.some((w) => w.spec.weaponCategory === 'gun');
  const hasNonMissileGun = activeWeapons.some((w) => w.spec.weaponCategory === 'gun' && w.spec.id !== 'missile_pod');

  // ---- 1. ゆるめの巡航想定による各種チャージ・バフ・現在ENの判定 ----
  const assumptions = [];

  // 現在エネルギー想定（ゆるめ：EN消費なし85% / 近接・過電圧バースト80% / 熱ビーム常時消費70% / 血の代償0%）
  const assumedEnRatioPct = s.bloodMagic
    ? 0
    : hasHeatWeapon
      ? 70
      : hasMeleeWeapon || (s.gunShotConsumeEnPct > 0 && hasNonMissileGun)
        ? 80
        : 85;
  const tr = NS.tr || ((ja) => ja);
  if (!s.bloodMagic && ((s.energyRatioGunDmgMorePer20Pct > 0 && hasGunWeapon) || (s.gunShotConsumeEnPct > 0 && hasNonMissileGun))) {
    assumptions.push(tr('現在EN想定 {0}%', 'Assumed EN {0}%', [assumedEnRatioPct]));
  }

  // チャージ獲得源判定（実プロパティ名で正確に判定）
  const canGainMaster = Boolean(
    s.masterChargeEnabled || s.evadeGrantsMasterCharge || s.repairGrantsAllCharges
  );
  const canGainChampion = Boolean(s.championChargeEnabled || s.repairGrantsAllCharges);
  const canGainIron = Boolean(s.ironChargeEnabled || s.guardGrantsIronCharge || s.repairGrantsAllCharges);
  const hasAnyChargeSource = canGainMaster || canGainChampion || canGainIron;

  const maxMaster = Math.max(0, s.masterChargeMax || 3);
  const maxChamp = Math.max(0, s.championChargeMax || 3);
  const maxIron = Math.max(0, s.ironChargeMax || 3);

  // ゆるめ維持率：獲得源またはチャージ共鳴があれば高水準維持（端数そのまま残し+1上限ノードの差分を正確に反映）
  const effMasterCharges =
    canGainMaster || (s.chargeSyncKeystone && hasAnyChargeSource) ? maxMaster * 0.9 : 0;
  const effChampCharges =
    canGainChampion || (s.chargeSyncKeystone && hasAnyChargeSource) ? maxChamp * 0.85 : 0;
  const effIronCharges =
    canGainIron || (s.chargeSyncKeystone && hasAnyChargeSource) ? maxIron * 0.8 : 0;
  const totalEffCharges = effMasterCharges + effChampCharges + effIronCharges;

  if (effMasterCharges >= 0.4) assumptions.push(tr('達人チャージ ≈{0}', 'Master Charge ≈{0}', [effMasterCharges.toFixed(1)]));
  if (effChampCharges >= 0.4) assumptions.push(tr('覇者チャージ ≈{0}', 'Champion Charge ≈{0}', [effChampCharges.toFixed(1)]));
  if (effIronCharges >= 0.4) assumptions.push(tr('鉄人チャージ ≈{0}', 'Iron Charge ≈{0}', [effIronCharges.toFixed(1)]));

  // チャージ由来グローバル補正
  const champSpeedMoreMult = 1 + (effChampCharges * (s.championChargeSpeedMorePct || 0)) / 100;
  const champAllDmgIncPct = effChampCharges * (s.champChargeAllDmgIncPct || 0);
  const champReloadIncPct = effChampCharges * (s.champChargeReloadIncPct || 0);
  const champMagIncPct = effChampCharges * (s.champChargeMagIncPct || 0);
  const champPostureIncPct = effChampCharges * (s.champChargePostureIncPct || 0);

  const masterDmgIncPct = effMasterCharges * (s.masterChargeDamageIncPct || 0);
  const masterCritChanceIncPct = effMasterCharges * (s.masterChargeCritChanceIncPct || 0);
  const masterEnCostRedPct = Math.min(75, effMasterCharges * (s.masterChargeEnergyCostRedPct || 0));
  const masterPostureMoreMult = 1 + (effMasterCharges * (s.masterChargePostureMorePct || 0)) / 100;
  const masterPostureIncPct = effMasterCharges * (s.masterChargePostureIncPct || 0);
  const ironPostureIncPct = effIronCharges * (s.ironChargePostureIncPct || 0);
  const chargeEnRegenSec =
    (maxEn *
      (effMasterCharges * (s.masterChargeEnRegenPctPerSec || 0) +
        effIronCharges * (s.ironChargeEnRegenPctPerSec || 0))) /
    100;
  const perChargeCritChanceIncPct = totalEffCharges * (s.perChargeCritChanceIncPct || 0);
  const perChargeCritMultIncPct = totalEffCharges * (s.perChargeCritMultIncPct || 0);
  const perChargePenPct = totalEffCharges * (s.perChargePenPct || 0);

  // 疾風（CL-57-05：敵攻撃回避時4秒、移動/全攻速/リロ+50%上昇 → ゆるめ維持75〜88%）
  const dodgeCdEff = evalB(1, s.dodgeCooldownEff, 0.25);
  const dodgeCd = Math.max(0.24, (pCfg.dodgeCooldown || 0.65) / dodgeCdEff);
  const galeUptime = s.evadeGrantsGale ? Math.min(0.88, 0.75 + Math.max(0, (0.65 - dodgeCd) * 0.35)) : 0;
  const galeSpdMult = 1 + 0.5 * galeUptime;
  if (galeUptime > 0) assumptions.push(tr('疾風 ({0}%)', 'Gale ({0}%)', [Math.round(galeUptime * 100)]));

  // 心の傷（CL-62-06：攻撃ヒットで獲得、1層につき全ダメ+4%上昇＆HP1%自傷、HP40%未満で喪失 → ゆるめ平均）
  let mentalScarStacks = 0;
  if (s.mentalScarEnabled) {
    const sustainPctPerSec =
      (s.lifeRegenPctPerSec || 0) +
      (s.meleeLeechPct || 0) * 1.1 +
      (s.repairAutoGainInterval ? 9.5 : 4.0) +
      (s.ironChargeRegenPctPerSec || 0) * effIronCharges;
    const mitigationFactor = 1 / Math.max(0.22, 1 - effDrPct / 100);
    mentalScarStacks = Math.max(4, Math.min(22, Math.round(sustainPctPerSec * mitigationFactor * 0.72)));
    assumptions.push(tr('心の傷 ≈{0}層 (+{1}%)', 'Mental Scar ≈{0} (+{1}%)', [mentalScarStacks, mentalScarStacks * (s.mentalScarDmgMorePerStack || 4)]));
  }

  // 復讐者（SM-76：ヒット被弾時4秒クリ+30%上昇 → ゆるめに40%稼働想定）
  const avengerUptime = s.avengerOnHitCritMorePct > 0 ? 0.4 : 0;
  if (avengerUptime > 0) assumptions.push(tr('復讐者 ({0}%)', 'Avenger ({0}%)', [Math.round(avengerUptime * 100)]));

  // 焼却者（SM-69：熱武器連続照射1秒ごとに+1スタック → ゆるめ維持平均）
  let incineratorStacks = 0;
  if (s.incineratorKeystone && hasHeatWeapon) {
    const enBudget = s.bloodMagic
      ? maxHp * 0.32 + lifeRegenSec * 4.5
      : maxEn + (enRegenBase + chargeEnRegenSec) * 4.0;
    incineratorStacks = Math.max(3, Math.min(11, Math.round(enBudget / 42)));
    assumptions.push(tr('焼却者 ≈{0}層', 'Incinerator ≈{0}', [incineratorStacks]));
  }

  // 決定論的クリティカル算出（playerの残留ランタイム状態に依存しない純粋計算）
  const computeWeaponCrit = (spec, mod, optsCrit = {}) => {
    const isHeat = Boolean(spec.isHeatWeapon);
    const isMelee = spec.weaponCategory === 'melee';
    if (isHeat && !s.heatCanCrit) {
      return { critChance: 0, critMult: 1, critExpectedMult: 1 };
    }
    // SM-154 遠距離精密照準：自機周辺(200px)ではクリ不可（近接・パルスは近距離武器のため無効、遠距離武器は85%有効）
    const isCloseRangeWeapon = isMelee || spec.id === 'pulse_emitter';
    if (s.noNearbyCrit && isCloseRangeWeapon) {
      return { critChance: 0, critMult: 1, critExpectedMult: 1 };
    }

    const baseC =
      (isHeat ? s.heatBaseCritChancePct || 5 : spec.critChance ?? 6) + (mod.baseCritChanceAddPct || 0);
    let chanceInc =
      (s.critChance ? s.critChance.inc : 0) +
      (isMelee && s.meleeCritChance ? s.meleeCritChance.inc : 0) +
      masterCritChanceIncPct +
      perChargeCritChanceIncPct +
      (optsCrit.extraChanceInc || 0);
    let chanceMore =
      (s.critChance ? s.critChance.more : 1) *
      (isMelee && s.meleeCritChance ? s.meleeCritChance.more : 1) *
      (mod.critChanceMore || 1) *
      (optsCrit.extraChanceMore || 1);

    // SM-76 復讐者（+30%上昇 乗算 × 稼働率）
    if (avengerUptime > 0 && s.avengerOnHitCritMorePct > 0) {
      chanceMore *= 1 + (s.avengerOnHitCritMorePct / 100) * avengerUptime;
    }
    // SM-149 零距離ロックオン（近接・パルスは100%稼働、遠距離武器は中近距離混戦50%稼働）
    if (s.nearbyCritChanceMorePct > 0) {
      const nearbyRate = isCloseRangeWeapon ? 1.0 : 0.5;
      chanceMore *= 1 + (s.nearbyCritChanceMorePct / 100) * nearbyRate;
    }
    // SM-154 遠距離武器の距離維持率（85%）
    const rangeAllowFactor = s.noNearbyCrit && !isCloseRangeWeapon ? 0.85 : 1.0;

    const flatAdd =
      (s.critChance ? s.critChance.flat : 0) + (isMelee && s.meleeCritChance ? s.meleeCritChance.flat : 0);
    const rawChancePct =
      Math.max(0, Math.min(100, (baseC + flatAdd) * Math.max(0, 1 + chanceInc / 100) * chanceMore)) *
      rangeAllowFactor;
    const critChance = rawChancePct / 100;

    let critMult = 1.0;
    if (s.critMultLocked100) {
      critMult = 1.0;
    } else {
      const baseMultPct = typeof NS.BASE_CRIT_MULTIPLIER_PCT === 'number' ? NS.BASE_CRIT_MULTIPLIER_PCT : 150;
      const multAdd =
        (s.critMultiplier ? s.critMultiplier.flat + s.critMultiplier.inc : 0) +
        perChargeCritMultIncPct +
        (optsCrit.extraMultInc || 0);
      const multMore =
        (s.critMultiplier ? s.critMultiplier.more : 1) *
        (mod.critMultMore || 1) *
        (optsCrit.extraMultMore || 1);
      critMult = Math.max(1.0, ((baseMultPct + multAdd) * multMore) / 100);
    }
    const critExpectedMult = 1 + critChance * (critMult - 1);
    return { critChance, critMult, critExpectedMult };
  };

  // 第1パス：各武器の概算ヒット/秒・発射/秒・属性クリ頻度（無名バフ・条件付きバフ稼働率算出用）
  const estimateRates = (triggerHappyMultIn = 1, expReloadMultIn = 1) => {
    let gunShotsSec = 0;
    let totalHitsSec = 0;
    let physHitsSec = 0;
    let emHitsSec = 0;
    let expHitsSec = 0;
    let critsSec = 0;
    let physCritsSec = 0;
    let emCritsSec = 0;
    let expCritsSec = 0;

    for (const w of activeWeapons) {
      const spec = w.spec;
      const m = w.mod;
      const isMelee = spec.weaponCategory === 'melee';
      const isHeat = Boolean(spec.isHeatWeapon);
      const allSpd = evalB(1, s.allAttackSpeed, 0.2) * galeSpdMult * champSpeedMoreMult;
      const specSpd = isMelee
        ? evalB(1, s.meleeSpeed, 0.25)
        : isHeat
          ? 1
          : evalB(1, s.gunAttackSpeed, 0.25) * triggerHappyMultIn;
      const modSpd = (m.attackSpeedMore || 1) * (spec.localSpeedMult || 1);
      const totalSpd = Math.max(0.2, allSpd * specSpd * modSpd);
      const extraProj =
        Math.max(0, m.extraProjectiles || 0) +
        (spec.weaponCategory === 'gun' ? (s.gunExtraProjectileChancePct || 0) / 100 : 0);

      let hitsPerSec = 0;
      if (isHeat) {
        hitsPerSec = (1 / (spec.tickInterval || 0.1)) * (1 + extraProj);
      } else if (isMelee) {
        const cyc = s.chargeNovaMelee
          ? Math.max(0.28, 1.44 / totalSpd + Math.max(0.18, 0.25 / totalSpd))
          : s.breakAssaultMelee
            ? 1.15
            : s.boomerangSaber
              ? Math.max(0.06, (0.23 * 0.85) / totalSpd)
              : (spec.baseCycleTime || 0.295) / totalSpd;
        let hitMult = 1 + (extraProj > 0 ? 0.65 : 0);
        if (s.boomerangSaber) hitMult *= 2.0;
        if (s.meleeSpawnsShadows) hitMult += 1.0;
        hitsPerSec = hitMult / Math.max(0.1, cyc);
        if (s.dodgeTriggersSaber) hitsPerSec += 1 / Math.max(1.2, dodgeCd * 3.0);
      } else {
        const baseMag = spec.magazineSize || 10;
        const magBucket = s.magazineSize
          ? {
              flat: s.magazineSize.flat,
              inc: s.magazineSize.inc + champMagIncPct,
              more: s.magazineSize.more,
            }
          : { flat: 0, inc: champMagIncPct, more: 1 };
        const mag = Math.max(1, Math.round(evalB(baseMag, magBucket, 1) * (m.magazineMore || 1)));
        const freeAmmoFactor = 1 / Math.max(0.35, 1 - Math.min(0.65, (s.freeAmmoChancePct || 0) / 100));
        const effMag = mag * freeAmmoFactor;
        const reloadBucket = s.reloadSpeed
          ? {
              flat: s.reloadSpeed.flat,
              inc: s.reloadSpeed.inc + champReloadIncPct,
              more: s.reloadSpeed.more,
            }
          : { flat: 0, inc: champReloadIncPct, more: 1 };
        const reloadSpd =
          evalB(1, reloadBucket, 0.25) *
          (m.reloadSpeedMore || 1) *
          galeSpdMult *
          triggerHappyMultIn *
          expReloadMultIn;
        const instantReloadSkip = Math.max(0.15, 1 - Math.min(0.85, (s.instantReloadChancePct || 0) / 100));
        const effReload = Math.max(0.15, (spec.reloadTime || 1.5) / reloadSpd) * instantReloadSkip;

        if (spec.id === 'missile_pod') {
          const cycle = Math.max(0.2, effReload + (spec.fireInterval || 0.35) / totalSpd);
          const salvo = mag + extraProj;
          // ミサイルはマガジン一斉発射ごとに発射1回カウント
          gunShotsSec += 1 / cycle;
          hitsPerSec = (salvo * (s.missileClusterSplit ? 1.6 : 1)) / cycle;
        } else {
          const aps = (1 / (spec.fireInterval || 0.5)) * totalSpd;
          const cycle = effMag / Math.max(0.1, aps) + effReload;
          const shotsSec = effMag / Math.max(0.15, cycle);
          gunShotsSec += shotsSec;
          let hitPerShot = 1 + extraProj;
          if (spec.id === 'pulse_emitter') {
            if (s.pulseEchoChancePct > 0) hitPerShot *= 1 + Math.min(1, s.pulseEchoChancePct / 100);
            if (s.pulseChainOnHit) hitPerShot *= 1.5;
          }
          hitsPerSec = shotsSec * hitPerShot;
        }
      }

      const dTypes = spec.damageTypes || [];
      const cr = computeWeaponCrit(spec, m);
      totalHitsSec += hitsPerSec;
      critsSec += hitsPerSec * cr.critChance;
      if (dTypes.includes('physical')) {
        physHitsSec += hitsPerSec;
        physCritsSec += hitsPerSec * cr.critChance;
      }
      if (dTypes.includes('em')) {
        emHitsSec += hitsPerSec;
        emCritsSec += hitsPerSec * cr.critChance;
      }
      if (dTypes.includes('explosive')) {
        expHitsSec += hitsPerSec;
        expCritsSec += hitsPerSec * cr.critChance;
      }
    }
    return {
      gunShotsSec,
      totalHitsSec,
      physHitsSec,
      emHitsSec,
      expHitsSec,
      critsSec,
      physCritsSec,
      emCritsSec,
      expCritsSec,
    };
  };

  // 2パス反復でトリガーハッピー・星震ブラスト拡散による自己加速分まで正確に収束させる
  let est = estimateRates(1, 1);
  let triggerHappyStacks = s.triggerHappyEnabled ? Math.min(80, Math.round(est.gunShotsSec * 4.0)) : 0;
  let triggerHappyMult = 1 + triggerHappyStacks * 0.01;
  // SM-208 星震ブラスト拡散（爆破クリ時4秒リロード&範囲+20%上昇）：爆破クリ可能ならゆるめ最低保証0.55〜ポアソン稼働率
  let expCritUptime =
    s.expCritReloadMorePct > 0 && est.expCritsSec > 0
      ? Math.max(0.55, 1 - Math.exp(-est.expCritsSec * (s.expCritDuration || 4.0)))
      : 0;
  let expReloadMult = 1 + ((s.expCritReloadMorePct || 0) / 100) * expCritUptime;

  if (triggerHappyStacks > 0 || expCritUptime > 0) {
    est = estimateRates(triggerHappyMult, expReloadMult);
    triggerHappyStacks = s.triggerHappyEnabled ? Math.min(80, Math.round(est.gunShotsSec * 4.0)) : 0;
    triggerHappyMult = 1 + triggerHappyStacks * 0.01;
    expCritUptime =
      s.expCritReloadMorePct > 0 && est.expCritsSec > 0
        ? Math.max(0.55, 1 - Math.exp(-est.expCritsSec * (s.expCritDuration || 4.0)))
        : 0;
    expReloadMult = 1 + ((s.expCritReloadMorePct || 0) / 100) * expCritUptime;
  }

  const estTotalHitsPerSec = est.totalHitsSec;
  const estPhysHitsPerSec = est.physHitsSec;
  const estEmHitsPerSec = est.emHitsSec;
  const estExpHitsPerSec = est.expHitsSec;
  const estCritsPerSec = est.critsSec;
  const estPhysCritsPerSec = est.physCritsSec;
  const estEmCritsPerSec = est.emCritsSec;
  const estThermalActive = hasHeatWeapon || Boolean(s.allDamageSpawnsHeatArea || s.repairFullHpHeatAreaPct > 0);

  if (triggerHappyStacks > 0) assumptions.push(tr('トリガーハッピー ≈{0}層', 'Trigger Happy ≈{0}', [triggerHappyStacks]));

  // SM-173 過負荷変換（クリ発生時4秒 全ダメ＆体幹+20%上昇）：クリ発生可能ならゆるめ最低0.65〜ポアソン
  const overloadUptime =
    s.overloadOnCritEnabled && estCritsPerSec > 0
      ? Math.max(0.65, 1 - Math.exp(-estCritsPerSec * (s.overloadDuration || 4.0)))
      : 0;
  const overloadDmgMult = 1 + ((s.overloadMorePct || 20) / 100) * overloadUptime;
  if (overloadUptime > 0) assumptions.push(tr('過負荷 ({0}%)', 'Overload ({0}%)', [Math.round(overloadUptime * 100)]));

  // CL-85 属性クリティカル無名バフ（物理・電磁・爆破）
  const physCritUptime =
    s.physCritPenPct > 0 && estPhysCritsPerSec > 0
      ? Math.max(0.55, 1 - Math.exp(-estPhysCritsPerSec * (s.physCritPenDuration || 4.0)))
      : 0;
  const emCritUptime =
    (s.emCritPostureMorePct > 0 || s.emCritEnRegenPct > 0) && estEmCritsPerSec > 0
      ? Math.max(0.55, 1 - Math.exp(-estEmCritsPerSec * (s.emCritDuration || 4.0)))
      : 0;
  const getSkillLabel = (jaName, enFb) =>
    NS.i18n && !NS.i18n.isJa()
      ? (NS.i18n.getSkillNodeName({ name: jaName }) || tr(jaName, enFb))
      : jaName;
  if (physCritUptime > 0) assumptions.push(`${getSkillLabel('超質量徹甲破断', 'Hyper-Mass Armor Rupture')} (${Math.round(physCritUptime * 100)}%)`);
  if (emCritUptime > 0) assumptions.push(`${getSkillLabel('磁気パルス回生', 'Magnetic Pulse Recovery')} (${Math.round(emCritUptime * 100)}%)`);
  if (expCritUptime > 0) assumptions.push(`${getSkillLabel('星震ブラスト拡散', 'Starquake Blast Dispersion')} (${Math.round(expCritUptime * 100)}%)`);

  // SM-82 / SM-91 / SM-92: 2秒間クリ未発生 / 2秒以内クリ発生の無名バフ
  const noRecentCritProb = estCritsPerSec > 0 ? Math.exp(-estCritsPerSec * (s.noRecentCritWindow || 2.0)) : 1.0;
  const recentCritProb = estCritsPerSec > 0 ? 1 - Math.exp(-estCritsPerSec * (s.recentCritBreakWindow || 2.0)) : 0;
  const noRecentCritMultMore =
    s.noRecentCritMultMorePct > 0 ? 1 + (s.noRecentCritMultMorePct / 100) * noRecentCritProb : 1;
  if (s.noRecentCritMultMorePct > 0 && noRecentCritProb >= 0.08) {
    assumptions.push(`${getSkillLabel('重力収束臨界', 'Gravitic Convergence Criticality')} (${Math.round(noRecentCritProb * 100)}%)`);
  }

  // 対ボス防御（基礎ダメージ軽減40% → 腐食除算 → 貫通減算）
  const bossBaseDr = 40;
  const corrPct = Math.min(100, Math.max(0, s.corrosionPct || 0));
  const corrActive = corrPct > 0 && estTotalHitsPerSec > 0;
  const effBossDrAfterCorr = corrActive ? bossBaseDr * (1 - corrPct / 100) : bossBaseDr;
  const totalPenPct =
    (s.damageReductionPenPct || 0) +
    (s.physCritPenPct || 0) * physCritUptime +
    perChargePenPct;
  const finalBossDrPct = effBossDrAfterCorr - totalPenPct;
  const enemyDmgMult = Math.max(0.15, 1 - finalBossDrPct / 100);
  if (corrActive) assumptions.push(tr('腐食 -{0}%', 'Corrosion -{0}%', [Math.round(corrPct)]));
  if (totalPenPct >= 0.5) assumptions.push(tr('軽減貫通 {0}%', 'DR Pen {0}%', [totalPenPct.toFixed(1)]));

  // 状態異常蓄積効率・確率・閾値低下（CL-54 / SM-136 / CL-63-06 反映）
  const ailChanceMult = evalB(1, s.ailmentChanceMult, 0.1);
  const repairBuildupBonus =
    s.repairEffectBuildupMorePct > 0 ? 1 + (s.repairEffectBuildupMorePct / 100) * (s.repairAutoGainInterval ? 0.65 : 0.35) : 1;
  const thresholdFactor = 1 / Math.max(0.35, 1 - (s.enemyAilmentThresholdLessPct || 0) / 100);
  const baseBuildupMult = evalB(1, s.ailmentBuildupEff, 0.2) * repairBuildupBonus * thresholdFactor;

  // 外傷（物理ダメージまたは全ヒット外傷蓄積で付与、敵ライフ被ダメ+50%×外傷効果）
  const traumaHitsSec = s.allHitsBuildTrauma ? estTotalHitsPerSec : estPhysHitsPerSec;
  const traumaChance = Math.min(1, ((5 + (s.traumaChancePct || 0)) / 100) * ailChanceMult);
  const traumaBuildup = baseBuildupMult * evalB(1, s.traumaBuildupEff, 0.2);
  const traumaDur = evalB(4.0, s.traumaDuration, 0.5);
  const traumaTriggerRate = traumaHitsSec * traumaChance * Math.min(3.5, traumaBuildup * 0.6);
  let traumaUptime = traumaHitsSec > 0 ? 1 - Math.exp(-traumaTriggerRate * traumaDur) : 0;
  if (s.traumaBuildWhileActive && traumaUptime > 0.05) traumaUptime = Math.min(0.98, traumaUptime * 1.25 + 0.12);
  const traumaBonusPct = 50 * evalB(1, s.traumaEffect, 0.2);
  const traumaDmgMult = 1 + (traumaBonusPct / 100) * traumaUptime;
  if (traumaUptime >= 0.1) assumptions.push(tr('外傷 ({0}%)', 'Trauma ({0}%)', [Math.round(traumaUptime * 100)]));

  // 帯磁（電磁ダメージ・パリィ帯磁・全ヒット帯磁で付与、敵体幹被ダメ+50%×帯磁効果）
  const magnetHitsSec = s.allHitsBuildMagnet ? estTotalHitsPerSec : estEmHitsPerSec;
  const magnetChance = Math.min(1, ((5 + (s.magnetChancePct || 0)) / 100) * ailChanceMult);
  const magnetBuildup = baseBuildupMult * evalB(1, s.magnetBuildupEff, 0.2);
  const magnetDur = evalB(4.0, s.magnetDuration, 0.5);
  const magnetTriggerRate =
    magnetHitsSec * magnetChance * Math.min(3.5, magnetBuildup * 0.6) + (s.parryInflictsMagnet ? 0.35 : 0);
  let magnetUptime = magnetTriggerRate > 0 ? 1 - Math.exp(-magnetTriggerRate * magnetDur) : 0;
  if (s.magnetBuildWhileActive && magnetUptime > 0.05) magnetUptime = Math.min(0.98, magnetUptime * 1.25 + 0.12);
  const magnetPostureBonusPct = 50 * evalB(1, s.magnetEffect, 0.2);
  const magnetPostureMult = 1 + (magnetPostureBonusPct / 100) * magnetUptime;
  if (magnetUptime >= 0.1) assumptions.push(tr('帯磁 ({0}%)', 'Magnetized ({0}%)', [Math.round(magnetUptime * 100)]));

  // 余波（敵HP依存のため固定DPSから除外し別枠情報のみ算出。ただしアドレナリン等のトリガー判定には使用）
  const afterHitsSec = s.allHitsBuildAftershock ? estTotalHitsPerSec : estExpHitsPerSec;
  const afterChance = Math.min(1, ((5 + (s.aftershockChancePct || 0)) / 100) * ailChanceMult);
  const afterBuildup = baseBuildupMult * evalB(1, s.aftershockBuildupEff, 0.2);
  const afterTriggerRate = afterHitsSec * afterChance * Math.min(3.0, afterBuildup * 0.5);
  const afterBasePct = 5 * evalB(1, s.aftershockDamage, 0.1);
  const aftershockInfo = {
    enabled: afterHitsSec > 0,
    basePct: afterBasePct,
    effPct: afterBasePct * enemyDmgMult,
    chancePct: Math.round(afterChance * 100),
  };

  // CL-40-02 アドレナリン（状態異常発生時4秒間すべてのダメージ+15%上昇）
  const totalAilProcRate = traumaTriggerRate + magnetTriggerRate + afterTriggerRate;
  const adrenalineUptime =
    s.onAilmentAllDamageMorePct > 0 && totalAilProcRate > 0
      ? Math.max(0.6, 1 - Math.exp(-totalAilProcRate * (s.onAilmentAllDamageDuration || 4.0)))
      : 0;
  const adrenalineMult = 1 + ((s.onAilmentAllDamageMorePct || 0) / 100) * adrenalineUptime;
  if (adrenalineUptime > 0) assumptions.push(tr('アドレナリン ({0}%)', 'Adrenaline ({0}%)', [Math.round(adrenalineUptime * 100)]));

  // 融解（メルトダウンMOD）
  const meltdownPct = Math.max(w1Mod.meltdownVulnPct || 0, w2Mod.meltdownVulnPct || 0);
  const meltdownMult = estThermalActive && meltdownPct > 0 ? 1 + meltdownPct / 100 : 1;
  if (meltdownMult > 1) assumptions.push(tr('融解 (+{0}%)', 'Meltdown (+{0}%)', [meltdownPct]));

  // 状態異常中ダメージ上昇バケット（ailmentTargetDamageMore）
  const anyAilUptime = Math.max(traumaUptime, magnetUptime, estThermalActive ? 0.9 : 0);
  const ailTargetMult =
    s.ailmentTargetDamageMore && anyAilUptime > 0
      ? 1 + (evalB(1, s.ailmentTargetDamageMore, 0.1) - 1) * anyAilUptime
      : 1;
  const mentalScarMult = 1 + (mentalScarStacks * (s.mentalScarDmgMorePerStack || 4)) / 100;

  // SM-108 亀裂（ヒット毎1スタック、個別3秒持続、最大20層、1層につき被体幹+2%上昇）
  const fissureStacks = s.fissureOnHitEnabled ? Math.min(20, Math.round(estTotalHitsPerSec * 3.0)) : 0;
  const fissurePostureMult = 1 + fissureStacks * 0.02;
  if (fissureStacks > 0) assumptions.push(tr('亀裂 ≈{0}層', 'Fissure ≈{0}', [fissureStacks]));

  // SM-93 構造脆弱性破砕 / SM-186 熱軟化 / SM-98 逆境衝撃（体幹ダメ上昇系無名バフ）
  const avgEnemyAilments = traumaUptime + magnetUptime;
  const enemyAilPostureMult =
    s.enemyAilmentPostureMorePct > 0 && avgEnemyAilments > 0
      ? 1 + (s.enemyAilmentPostureMorePct / 100) * avgEnemyAilments
      : 1;
  const burnPostureMult =
    s.burningEnemyPostureMorePct > 0 && estThermalActive ? 1 + s.burningEnemyPostureMorePct / 100 : 1;
  const selfAilPostureMult =
    s.selfAilmentPostureMorePct > 0
      ? 1 + (s.selfAilmentPostureMorePct / 100) * (s.selfAlwaysTraumaMagnet ? 2.0 : 0.25)
      : 1;

  // SM-155 高圧コンデンサ給電（現在EN20%あたり機銃ダメ+3%上昇）
  const enRatioGunSteps = s.energyRatioGunDmgMorePer20Pct > 0 ? Math.floor(assumedEnRatioPct / 20) : 0;
  const enRatioGunMult = 1 + (enRatioGunSteps * (s.energyRatioGunDmgMorePer20Pct || 0)) / 100;

  // 決定論的 単発基礎ダメージ計算（skillSystem.calculateDamage と同一の加算/乗算ルール・ランタイム汚染なし）
  const computeDeterministicBaseDamage = (spec) => {
    const isHeat = Boolean(spec.isHeatWeapon);
    const dTypes = spec.damageTypes || [];
    let totalInc = (s.allDamage ? s.allDamage.inc : 0) + masterDmgIncPct + champAllDmgIncPct;
    let totalMore = s.allDamage ? s.allDamage.more : 1;

    if (!isHeat && s.hitDamage) {
      totalInc += s.hitDamage.inc;
      totalMore *= s.hitDamage.more;
    }

    const catMap = {
      melee: s.meleeDamage,
      gun: s.gunDamage,
      rifle: s.rifleDamage,
      missile: s.missileDamage,
      pulse: s.pulseDamage,
    };
    if (spec.weaponCategory && catMap[spec.weaponCategory]) {
      totalInc += catMap[spec.weaponCategory].inc;
      totalMore *= catMap[spec.weaponCategory].more;
    }
    if (spec.subCategory && spec.subCategory !== spec.weaponCategory && catMap[spec.subCategory]) {
      totalInc += catMap[spec.subCategory].inc;
      totalMore *= catMap[spec.subCategory].more;
    }
    for (const dt of dTypes) {
      const b = s.damageTypes && s.damageTypes[dt];
      if (b) {
        totalInc += b.inc;
        totalMore *= b.more;
      }
    }
    if (isHeat && s.heatSpeed) {
      totalMore *= evalB(1, s.heatSpeed, 0.2);
    }
    if (isHeat && incineratorStacks > 0 && typeof NS.getIncineratorBonus === 'function') {
      totalMore *= NS.getIncineratorBonus(incineratorStacks).dmgMult;
    }

    return Math.max(0, (spec.damage || 0) * Math.max(0, 1 + totalInc / 100) * totalMore);
  };

  // ---- 2. 各武器の精密実効DPS・体幹DPS算出 ----
  let weapon1Dps = 0;
  let weapon2Dps = 0;
  let totalPostureDps = 0;
  let totalHeatDpsRaw = 0;
  let w1Out = null;
  let w2Out = null;

  const evalSingleWeapon = (spec, m) => {
    const isMelee = spec.weaponCategory === 'melee';
    const isHeat = Boolean(spec.isHeatWeapon);
    const dTypes = spec.damageTypes || [];
    let baseDmg = computeDeterministicBaseDamage(spec);

    baseDmg *= (m.damageMore || 1) * overloadDmgMult * mentalScarMult * adrenalineMult * ailTargetMult;

    if (isHeat) {
      baseDmg *= (m.thermalDamageMore || 1) * (m.heatSpeedMore || 1);
      // SM-181: 熱ダメージ持続1秒ごとに+25%上昇（最大+250%、ゆるめ実戦平均7.5秒=+187.5%想定）
      if (s.heatRampUpEnabled) {
        const rampPct = Math.min(s.heatRampMaxPct || 250, 7.5 * (s.heatRampPerSecPct || 25));
        baseDmg *= 1 + rampPct / 100;
      }
      // SM-176: 瞬間フレア閃光（+100%上昇はthermalバケット済、持続減衰の断続平均0.62）
      if (s.heatBurstDecayEnabled) {
        baseDmg *= 0.62;
      }
    } else {
      // SM-141: 状態異常値を蓄積したヒットのダメージ+15%上昇
      if (s.ailmentBuildupHitDmgMorePct > 0) {
        let hitAilChance = 0;
        if (s.allHitsBuildTrauma || dTypes.includes('physical')) hitAilChance = Math.max(hitAilChance, traumaChance);
        if (s.allHitsBuildMagnet || dTypes.includes('em')) hitAilChance = Math.max(hitAilChance, magnetChance);
        if (s.allHitsBuildAftershock || dTypes.includes('explosive')) hitAilChance = Math.max(hitAilChance, afterChance);
        if (hitAilChance > 0) {
          // 複数属性が独立に蓄積判定する分をゆるめに考慮
          baseDmg *= 1 + (s.ailmentBuildupHitDmgMorePct / 100) * Math.min(1, hitAilChance * 1.15);
        }
      }
    }

    // SM-155: 現在EN20%あたり機銃ダメ+3%上昇
    if (spec.weaponCategory === 'gun' && enRatioGunMult > 1) {
      baseDmg *= enRatioGunMult;
    }
    // SM-164: 機銃発射時(ミサイル除く)現在EN15%消費→消費EN10ごとに機銃ダメ+10%上昇（ゆるめ現在EN想定）
    if (spec.weaponCategory === 'gun' && spec.id !== 'missile_pod' && s.gunShotConsumeEnPct > 0 && !s.bloodMagic) {
      const avgEnConsumed = maxEn * (assumedEnRatioPct / 100) * (s.gunShotConsumeEnPct / 100);
      baseDmg *= 1 + ((avgEnConsumed / 10) * (s.gunShotEnDmgMorePer10 || 10)) / 100;
    }

    const cr = computeWeaponCrit(spec, m, { extraMultMore: noRecentCritMultMore });
    const dmgWithCrit = baseDmg * cr.critExpectedMult;

    const allSpd = evalB(1, s.allAttackSpeed, 0.2) * galeSpdMult * champSpeedMoreMult;
    const specSpd = isMelee
      ? evalB(1, s.meleeSpeed, 0.25)
      : isHeat
        ? 1
        : evalB(1, s.gunAttackSpeed, 0.25) * triggerHappyMult;
    const modSpd = (m.attackSpeedMore || 1) * (spec.localSpeedMult || 1);
    const totalSpd = Math.max(0.2, allSpd * specSpd * modSpd);

    const postureBucket = s.postureDamage
      ? {
          flat: s.postureDamage.flat,
          inc: s.postureDamage.inc + champPostureIncPct + masterPostureIncPct + ironPostureIncPct,
          more: s.postureDamage.more,
        }
      : { flat: 0, inc: champPostureIncPct + masterPostureIncPct + ironPostureIncPct, more: 1 };
    const postureMult =
      evalB(1, postureBucket, 0.1) *
      (m.postureMore || 1) *
      masterPostureMoreMult *
      (1 + ((s.overloadMorePct || 20) / 100) * overloadUptime) *
      (1 + ((s.emCritPostureMorePct || 0) / 100) * emCritUptime) *
      magnetPostureMult *
      fissurePostureMult *
      enemyAilPostureMult *
      burnPostureMult *
      selfAilPostureMult;
    const effPosture = (spec.postureDamage || 0) * postureMult;

    // ゆるめのエネルギー収支判定（息切れ下限を緩和し、各種EN回復・無消費系をすべて反映）
    let sustainDuty = 1.0;
    const freeEnFactor =
      (1 - Math.min(0.75, (s.freeEnergyChancePct || 0) / 100)) *
      (1 - masterEnCostRedPct / 100) *
      (1 - Math.min(0.5, (s.energyCostToLifePct || 0) / 100));
    const effectiveEnRegen =
      enRegenBase +
      chargeEnRegenSec +
      (s.meleeCanParry ? maxEn * 0.1 : 0) +
      (s.parryEnergyRestorePct > 0 ? maxEn * (s.parryEnergyRestorePct / 100) * 0.35 : 0) +
      (s.breakEnergyRegenPct > 0 ? maxEn * (s.breakEnergyRegenPct / 100) * 0.12 : 0) +
      (emCritUptime > 0 && s.emCritEnRegenPct > 0 ? maxEn * (s.emCritEnRegenPct / 100) * emCritUptime : 0) +
      12; // パリィ・グレイズ・自然回復余裕分
    const extraProj = Math.max(0, m.extraProjectiles || 0);

    let rawDps = 0;
    let postureDps = 0;
    if (isHeat) {
      const heatCostPerSec =
        evalB(evalB(spec.energyCostPerSec || 24, s.heatEnergyCost, 0), s.energyCost, 0) *
        Math.max(0.1, m.energyCostMore || 1) *
        Math.max(0.1, m.heatEnergyCostMore || 1) *
        freeEnFactor *
        (incineratorStacks > 0 && typeof NS.getIncineratorBonus === 'function'
          ? NS.getIncineratorBonus(incineratorStacks).costMult
          : 1);
      if (!s.bloodMagic && heatCostPerSec > effectiveEnRegen) {
        sustainDuty = Math.max(0.72, Math.min(1.0, (effectiveEnRegen + maxEn * 0.22) / heatCostPerSec));
      }
      // 熱エリアの持続残存＋効果時間延長ボーナス
      const decayBonusDuty = 0.22 + Math.min(0.15, (s.heatDecayBonusSec || 0) * 0.06 + (m.heatDecayBonusSec || 0) * 0.06);
      const effBeamDuty = Math.min(1.0, sustainDuty + decayBonusDuty);
      rawDps = dmgWithCrit * modSpd * (1 + extraProj) * effBeamDuty;
      totalHeatDpsRaw += rawDps;
      postureDps = s.heatDealsPosture ? Math.min(12, rawDps * 0.08) * postureMult : 0;
    } else if (isMelee) {
      const meleeFreeFactor = freeEnFactor * (1 - Math.min(0.75, (s.meleeFreeEnergyChancePct || 0) / 100));
      const saberCost =
        evalB(evalB(spec.energyCost || 14, s.meleeEnergyCost, 1), s.energyCost, 0) *
        Math.max(0.1, m.energyCostMore || 1) *
        meleeFreeFactor;
      if (s.chargeNovaMelee) {
        const novaCycle = Math.max(0.28, 1.44 / totalSpd + Math.max(0.18, 0.25 / totalSpd));
        const novaDmg = dmgWithCrit * 6.8;
        rawDps = novaDmg / novaCycle;
        if (s.chargeNovaLeavesHeatArea) {
          const novaHeatModMult = (m.thermalDamageMore || 1) * (m.heatSpeedMore || 1);
          const novaHeat = (novaDmg * (s.chargeNovaHeatDpsRatio || 0.5) * novaHeatModMult * (s.chargeNovaHeatDuration || 2.0)) / novaCycle;
          rawDps += novaHeat;
          totalHeatDpsRaw += novaHeat;
        }
        postureDps = (effPosture * 2.6) / novaCycle;
      } else if (s.breakAssaultMelee) {
        const aps = (1 / (spec.baseCycleTime || 0.295)) * Math.max(0.2, totalSpd * 0.25);
        rawDps = dmgWithCrit * 3.8 * aps;
        postureDps = effPosture * aps * 1.4;
      } else {
        const aps = s.boomerangSaber
          ? 1 / Math.max(0.06, (0.23 * 0.85) / totalSpd)
          : (1 / (spec.baseCycleTime || 0.295)) * totalSpd;
        const costPerSec = saberCost * aps;
        if (!s.bloodMagic && costPerSec > effectiveEnRegen) {
          sustainDuty = Math.max(0.8, Math.min(1.0, (effectiveEnRegen + maxEn * 0.2) / costPerSec));
        }
        let hitFactor = 1 + (extraProj > 0 ? 0.55 : 0);
        if (s.meleeDoubleChancePct > 0) hitFactor *= 1 + Math.min(1, s.meleeDoubleChancePct / 100);
        if (s.boomerangSaber) hitFactor *= 1.9;
        if (s.meleeSpawnsShadows) hitFactor += (1 - (s.shadowDamageLessPct || 50) / 100) * 2;
        if (s.fullHpLightWave) hitFactor += 0.35;
        if (s.meleeTornadoOn3Hits) hitFactor *= 1.18;
        rawDps = dmgWithCrit * aps * hitFactor * sustainDuty;
        if (s.dodgeTriggersSaber) {
          rawDps += dmgWithCrit / Math.max(1.2, dodgeCd * 3.0);
        }
        postureDps = effPosture * aps * (1 + (extraProj > 0 ? 0.4 : 0)) * sustainDuty;
      }
    } else {
      // 機銃（ライフル / ミサイル / パルス）
      const baseMag = spec.magazineSize || 10;
      const magBucket = s.magazineSize
        ? {
            flat: s.magazineSize.flat,
            inc: s.magazineSize.inc + champMagIncPct,
            more: s.magazineSize.more,
          }
        : { flat: 0, inc: champMagIncPct, more: 1 };
      const mag = Math.max(1, Math.round(evalB(baseMag, magBucket, 1) * (m.magazineMore || 1)));
      const freeAmmoFactor = 1 / Math.max(0.35, 1 - Math.min(0.65, (s.freeAmmoChancePct || 0) / 100));
      // 近接・パリィ・回避時の弾薬生成による実質マガジン延長
      const ammoRegenBonus =
        1 +
        (hasMeleeWeapon ? (s.ammoOnMeleePct || 0) * 0.008 : 0) +
        (s.ammoOnParryPct || 0) * 0.003 +
        (s.ammoOnDodgeEvadePct || 0) * 0.004;
      const effMag = mag * freeAmmoFactor * ammoRegenBonus;

      const reloadBucket = s.reloadSpeed
        ? {
            flat: s.reloadSpeed.flat,
            inc: s.reloadSpeed.inc + champReloadIncPct,
            more: s.reloadSpeed.more,
          }
        : { flat: 0, inc: champReloadIncPct, more: 1 };
      const reloadSpd =
        evalB(1, reloadBucket, 0.25) *
        (m.reloadSpeedMore || 1) *
        galeSpdMult *
        triggerHappyMult *
        expReloadMult;
      const instantReloadSkip = Math.max(0.15, 1 - Math.min(0.85, (s.instantReloadChancePct || 0) / 100));
      const effReload = Math.max(0.15, (spec.reloadTime || 1.5) / reloadSpd) * instantReloadSkip;
      const extraSkillProj = (s.gunExtraProjectileChancePct || 0) / 100;
      const shrapnelMult = s.gunShrapnelOnHit ? 1.15 : 1;

      if (spec.id === 'missile_pod') {
        const cycle = Math.max(0.2, effReload + (spec.fireInterval || 0.35) / totalSpd);
        const totalSalvo = mag + extraProj + extraSkillProj;
        const splitMult = s.missileClusterSplit ? 1.25 : 1;
        rawDps = (dmgWithCrit * totalSalvo * splitMult * shrapnelMult) / cycle;
        postureDps = (effPosture * totalSalvo) / cycle;
      } else {
        const aps = (1 / (spec.fireInterval || 0.5)) * totalSpd;
        const cycle = effMag / Math.max(0.1, aps) + effReload;
        let perShotMult = 1 + extraProj + extraSkillProj;
        if (spec.id === 'pulse_emitter') {
          if (s.pulseEchoChancePct > 0) perShotMult *= 1 + Math.min(1, s.pulseEchoChancePct / 100);
          if (s.pulseChainOnHit) perShotMult *= 1.45;
        }
        const splitBonus =
          (m.splitCount || 0) > 0 || (spec.id === 'rifle' && s.rifleSplit)
            ? 1.15
            : spec.id === 'rifle' && s.rifleWallBounce
              ? 1.35
              : 1;
        rawDps = (dmgWithCrit * effMag * perShotMult * splitBonus * shrapnelMult) / Math.max(0.15, cycle);
        postureDps = (effPosture * effMag * perShotMult) / Math.max(0.15, cycle);
      }
      // SM-09 近接ヒット時マガジン全弾放射放出（セイバー併用時）
      if (s.meleeMagazineDischarge && !isDualGun && w1Spec && w1Spec.weaponCategory === 'melee') {
        rawDps *= 1.35;
      }
    }

    return {
      rawDps,
      postureDps,
      breakDamageMore: m.breakDamageMore || 1,
      isMelee,
      critChancePct: Math.round(cr.critChance * 100),
      critMult: cr.critMult,
      sustainDuty,
    };
  };

  for (const w of activeWeapons) {
    const r = evalSingleWeapon(w.spec, w.mod);
    if (w.slot === 1) {
      w1Out = r;
      weapon1Dps = r.rawDps;
    } else {
      w2Out = r;
      weapon2Dps = r.rawDps;
    }
    totalPostureDps += r.postureDps;
  }

  // ---- 3. ブレイク稼働率と対ブレイク倍率（決定論的計算・SM-91/92/チャージ反映） ----
  const baseBreakMult = NS.ENEMY_CONFIG ? NS.ENEMY_CONFIG.breakDamageMultiplier : 2.75;
  const computeDeterministicBreakMult = (isMeleeW = false) => {
    if (s.breakMultLocked100) return 1.0;
    let totalFlat = s.breakDamageMult ? s.breakDamageMult.flat : 0;
    let totalInc =
      (s.breakDamageMult ? s.breakDamageMult.inc : 0) +
      effMasterCharges * (s.masterChargeBreakIncPct || 0) +
      effIronCharges * (s.ironChargeBreakIncPct || 0);
    let totalMore = s.breakDamageMult ? s.breakDamageMult.more : 1;
    if (isMeleeW && s.meleeBreakDamageMult) {
      totalFlat += s.meleeBreakDamageMult.flat;
      totalInc += s.meleeBreakDamageMult.inc;
      totalMore *= s.meleeBreakDamageMult.more;
    }
    if (s.noRecentCritBreakMorePct > 0) {
      totalMore *= 1 + (s.noRecentCritBreakMorePct / 100) * noRecentCritProb;
    }
    if (s.recentCritBreakMorePct > 0) {
      totalMore *= 1 + (s.recentCritBreakMorePct / 100) * recentCritProb;
    }
    let mult = (baseBreakMult + totalFlat) * Math.max(0.1, 1 + totalInc / 100) * totalMore;
    if (effMasterCharges > 0 && s.masterChargeBreakMorePct > 0) {
      mult *= 1 + (effMasterCharges * s.masterChargeBreakMorePct) / 100;
    }
    return Math.max(1.0, mult);
  };

  const breakDur = Math.max(1.5, 3.0 * evalB(1, s.enemyBreakDuration, 0.3));
  // 標準ボス体幹100基準（パリィ補助分+6/sを加味）
  const breakCycleTime = 100 / Math.max(4, totalPostureDps + 6) + breakDur;
  const breakUptime = Math.max(0.1, Math.min(0.45, breakDur / breakCycleTime));
  const avgBreakBonusMult = (isMeleeW = false, modBreakMore = 1) =>
    1 + breakUptime * (computeDeterministicBreakMult(isMeleeW) * modBreakMore - 1);
  if (breakUptime >= 0.12) assumptions.push(tr('ブレイク稼働 ({0}%)', 'Break Uptime ({0}%)', [Math.round(breakUptime * 100)]));

  // CL-06-04 ブレイク即死ライン（ブレイク中HP X%以下即死）
  const executeFactor =
    s.breakExecuteThresholdPct > 0
      ? 1 / Math.max(0.7, 1 - (s.breakExecuteThresholdPct / 100) * Math.min(1, breakUptime * 1.4))
      : 1;

  // 敵防御・外傷・融解・ブレイク・即死ラインを各武器へ適用
  const globalEnemyMult = enemyDmgMult * traumaDmgMult * meltdownMult * executeFactor;
  weapon1Dps *= globalEnemyMult * avgBreakBonusMult(w1Out ? w1Out.isMelee : false, w1Out ? w1Out.breakDamageMore : 1);
  weapon2Dps *= globalEnemyMult * avgBreakBonusMult(w2Out ? w2Out.isMelee : false, w2Out ? w2Out.breakDamageMore : 1);

  // ---- 4. 派生・熱エリアDPS（余波は敵HP依存のためここには含めない） ----
  let extraDps = 0;
  // 疾風の星 ミラージュ（最大2体、各ダメージ40%＝60%低下、ゆるめ維持1.6体）
  if (s.dodgeSpawnsMirage) {
    const mirageDps = (weapon1Dps + weapon2Dps) * 0.4 * 1.6;
    extraDps += mirageDps;
    assumptions.push(tr('ミラージュ (≈1.6体)', 'Mirage (≈1.6)'));
  }
  // 灼熱の星 全ヒット熱エリア（元ダメージ80%DPSの熱エリアを2秒発生・発生源武器の熱系MOD乗算）
  if (s.allDamageSpawnsHeatArea) {
    const w1HeatMod = (w1Mod.thermalDamageMore || 1) * (w1Mod.heatSpeedMore || 1);
    const w2HeatMod = (w2Mod.thermalDamageMore || 1) * (w2Mod.heatSpeedMore || 1);
    const baseHitDps = weapon1Dps * w1HeatMod + weapon2Dps * w2HeatMod;
    const thermalMult = evalB(1, s.damageTypes ? s.damageTypes.thermal : null, 0.2);
    const rampMult = s.heatRampUpEnabled ? 1 + Math.min(s.heatRampMaxPct || 250, 7.5 * (s.heatRampPerSecPct || 25)) / 100 : 1;
    const blackbodyDps = baseHitDps * (s.allDamageHeatDpsRatio || 0.8) * Math.min(2.6, 0.65 * thermalMult * rampMult);
    extraDps += blackbodyDps;
    totalHeatDpsRaw += blackbodyDps;
    assumptions.push(tr('黒体熱エリア', 'Blackbody Heat Area'));
  }
  // 再生の星 リペア大型熱エリア（リペア秒間回復量の350%）
  if (s.repairFullHpHeatAreaPct > 0) {
    const repairMult = evalB(1, s.repairHealAmount, 0.2) * evalB(1, s.lifeRecovery, 0.1);
    const repairHotSec = (maxHp * 0.4 * repairMult) / Math.max(1.5, s.repairHoTDuration || 3.0);
    const thermalMult = evalB(1, s.damageTypes ? s.damageTypes.thermal : null, 0.2) * evalB(1, s.allDamage, 0.2);
    const repairHeatDps = repairHotSec * (s.repairFullHpHeatAreaPct / 100) * thermalMult * enemyDmgMult * 0.8;
    extraDps += repairHeatDps;
    totalHeatDpsRaw += repairHeatDps;
    assumptions.push(tr('リペア熱エリア', 'Repair Heat Area'));
  }
  // SM-191 臨界熱暴走デトネイト（ブレイク時、現在熱ダメージ2秒分を爆発ダメージ）
  if (s.breakHeatDetonateSec > 0 && totalHeatDpsRaw > 1) {
    const breaksPerSec = 1 / Math.max(3.5, breakCycleTime);
    extraDps += totalHeatDpsRaw * s.breakHeatDetonateSec * enemyDmgMult * breaksPerSec;
    assumptions.push(getSkillLabel('臨界熱暴走デトネイト', 'Critical Thermal Detonation'));
  }

  const totalDps = Math.max(0, weapon1Dps + weapon2Dps + extraDps);

  return {
    totalDps,
    weapon1Dps,
    weapon2Dps,
    extraDps,
    postureDps: totalPostureDps,
    enemyDmgMult,
    finalBossDrPct,
    breakUptime,
    assumedEnRatioPct,
    aftershockInfo,
    assumptions,
    weapon1Detail: w1Out,
    weapon2Detail: w2Out,
  };
}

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
    if (spec.localHeatSpeedMorePct > 0) {
      effDamage *= 1 + spec.localHeatSpeedMorePct / 100;
    }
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

  const tr = NS.tr || ((ja) => ja);
  let baseAps = 0;
  let effAps = 0;
  let apsSuffix = tr('回/秒', '/s');
  if (isHeat) {
    baseAps = 1 / (spec.tickInterval || 0.1);
    effAps = baseAps * modSpdMult;
    apsSuffix = tr('判定/秒(持続)', ' ticks/s (DoT)');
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
    apsSuffix = tr('発/秒(斉射)', '/s (Salvo)');
  } else {
    baseAps = 1 / (spec.fireInterval || 0.5);
    effAps = baseAps * totalSpdMult;
    apsSuffix = spec.id === 'rifle' ? tr('発/秒', ' rds/s') : tr('回/秒', '/s');
  }

  // マガジン数
  const baseMag = spec.magazineSize || null;
  const effMag = spec.fixedMagazineSize
    ? Math.max(1, Math.floor(spec.fixedMagazineSize))
    : baseMag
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
    areaText = tr('熱エリア幅 {0} px', 'Heat Width {0} px', [effWidth]);
    if (m.heatDecayBonusSec > 0) areaText += tr(' / 効果時間+{0}秒', ' / Dur +{0}s', [m.heatDecayBonusSec.toFixed(1)]);
    if (m.meltdownVulnPct > 0) areaText += tr(' / 融解+{0}%', ' / Meltdown +{0}%', [m.meltdownVulnPct]);
  } else if (isMelee) {
    const effRange = Math.round(evalB(spec.range, s?.meleeRange, 40) * (s && s.allAttackArea ? evalB(1, s.allAttackArea, 0.3) : 1) * modRangeMult);
    const effArc = Math.min(340, Math.round(evalB(spec.arcDeg, s?.meleeArc, 30) * allAreaMult));
    rangeText = `${effRange} px`;
    areaText = tr('近接攻撃角度 {0}°', 'Melee Arc {0}°', [effArc]);
  } else if (spec.id === 'rifle') {
    const effBulletSpeed = Math.round(
      evalB(spec.bulletSpeed, s?.rifleBulletSpeed, 300) * (m.bulletSpeedMore || 1)
    );
    const gunRangeMult = evalB(1, s?.gunRange, 0.3) * modRangeMult;
    rangeText = `${Math.round(effBulletSpeed * spec.bulletLifetime * gunRangeMult)} px`;
    areaText = tr('弾速 {0} px/秒', 'Proj Speed {0} px/s', [effBulletSpeed]);
  } else if (spec.id === 'missile_pod') {
    const effLock = Math.round(evalB(spec.lockRange, s?.gunRange, 150) * modRangeMult);
    const effBlast = Math.round(evalB(spec.blastRadius, s?.gunArea, 20) * allAreaMult);
    rangeText = tr('ロック {0} px', 'Lock {0} px', [effLock]);
    areaText = tr('爆風半径 {0} px', 'Blast Radius {0} px', [effBlast]);
  } else if (spec.id === 'pulse_emitter') {
    const gunAreaMult = evalB(1, s?.gunArea, 0.3);
    const pulseAreaMult = evalB(1, s?.pulseArea, 0.3);
    const effRad = Math.round(spec.radius * gunAreaMult * pulseAreaMult * allAreaMult);
    rangeText = tr('半径 {0} px', 'Radius {0} px', [effRad]);
    areaText = tr(`全周囲 360°`, `360° Nova`);
  }

  // MOD特殊特性を areaText に追記
  const modTags = [];
  if (m.extraProjectiles > 0) modTags.push(tr('マルチ+{0}', 'Multi +{0}', [m.extraProjectiles]));
  if (m.splitCount > 0) modTags.push(tr('スプリットx{0}', 'Split x{0}', [m.splitCount]));
  if (m.pierce) modTags.push(tr('貫通', 'Pierce'));
  if (m.ailmentChanceAddPct > 0) modTags.push(tr('異常+{0}%', 'Ailment +{0}%', [m.ailmentChanceAddPct]));
  if (modTags.length > 0) {
    areaText += ` [${modTags.join(' / ')}]`;
  }

  // 消費エネルギー（セイバー：1回あたり / ビーム：毎秒）
  const baseEnergy = isHeat ? spec.energyCostPerSec : spec.energyCost || null;
  const localHeatCostMult = isHeat && spec.localHeatEnergyCostIncPct > 0 ? 1 + spec.localHeatEnergyCostIncPct / 100 : 1;
  const modCostMult =
    Math.max(0.1, m.energyCostMore || 1) *
    (isHeat ? Math.max(0.1, m.heatEnergyCostMore || 1) : 1);
  const effEnergy = baseEnergy
    ? (isHeat
        ? evalB(evalB(baseEnergy * localHeatCostMult, s?.heatEnergyCost, 0), s?.energyCost, 0)
        : evalB(evalB(baseEnergy, s?.meleeEnergyCost, 1), s?.energyCost, 0)) * modCostMult
    : null;
  const energyUnit = isHeat ? tr('/秒', '/s') : '';
  const damageUnit = isHeat ? tr('/秒', '/s') : '';
  const postureUnit = isHeat ? tr('/秒', '/s') : '';

  // 実戦ベース単体実効DPS（クリ・対ボス軽減・貫通・腐食・バフ維持可否・ヒット数込み）
  const soloBuild = computeBuildEffectiveDps({
    skillStats: s,
    weapon1Spec: isMelee || isHeat ? spec : null,
    weapon2Spec: !isMelee && !isHeat ? spec : null,
    weapon1ModStats: isMelee || isHeat ? m : null,
    weapon2ModStats: !isMelee && !isHeat ? m : null,
  });
  const effDps = isMelee || isHeat ? soloBuild.weapon1Dps : soloBuild.weapon2Dps;
  const effPostureDps = soloBuild.postureDps;

  // ベースクリティカル確率（熱武器は通常0%、熱核臨界取得時は5%、ピンポイントMODで加算）
  const rawBaseCrit = isHeat
    ? s && s.heatCanCrit
      ? s.heatBaseCritChancePct || 5
      : 0
    : spec.critChance ?? 6;
  const effBaseCrit = isHeat && !(s && s.heatCanCrit)
    ? 0
    : rawBaseCrit + (m.baseCritChanceAddPct || 0);

  return {
    baseDamage,
    effDamage,
    damageUnit,
    baseCritChance: rawBaseCrit,
    effBaseCritChance: effBaseCrit,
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

  _emit(reason = 'all') {
    for (const fn of this.listeners) {
      try {
        fn(this, reason);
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

  _flushSave() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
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

  flushSave() {
    if (this._saveTimer) this._flushSave();
  }

  _save(immediate = false) {
    if (immediate || typeof setTimeout !== 'function') {
      this._flushSave();
      return;
    }
    if (!this._unloadHookBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      this._unloadHookBound = true;
      window.addEventListener('beforeunload', () => {
        if (this._saveTimer) this._flushSave();
      });
    }
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._flushSave(), 250);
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
    this._emit('currency');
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
    this._emit(levelsGained > 0 ? 'levelup' : 'xp');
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
    const tr = NS.tr || ((ja) => ja);
    if (!prevTree && this.isSkillTreeUnlocked()) unlockedFacilities.push(tr('SKILL TREE（スキルツリー）', 'SKILL TREE'));
    if (!prevGarage && this.isGarageUnlocked()) unlockedFacilities.push(tr('GARAGE ＆ MOD装着', 'GARAGE & MOD BAY'));
    if (!prevShop && this.isShopUnlocked()) unlockedFacilities.push(tr('SHOP（新武器種購入）', 'SHOP (New Weapons)'));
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
NS.computeBuildEffectiveDps = computeBuildEffectiveDps;
NS.computeWeaponDisplayStats = computeWeaponDisplayStats;
NS.ENEMY_REWARDS = ENEMY_REWARDS;
NS.getXpForNextLevel = getXpForNextLevel;
NS.getRespecNodeCost = getRespecNodeCost;
NS.ProgressionManager = ProgressionManager;
})(window.DanmakuProto = window.DanmakuProto || {});
