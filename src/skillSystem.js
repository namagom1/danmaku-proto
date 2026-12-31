(function (NS) {
'use strict';

const SAVE_KEY = 'danmaku_proto_skill_save_v1';

// ============================================================
// テーマ配色・ダメージタイプ定義
// ============================================================
const SKILL_THEMES = {
  gun_dodge: { label: '機銃 / 回避', primary: '#38d9ff', fill: '#0b2336', dual: null },
  melee_parry: { label: '近接 / パリィ', primary: '#ff8a3d', fill: '#331713', dual: null },
  dot_sustain: { label: '継続ダメージ / 耐久 / 回復', primary: '#34d399', fill: '#132a27', dual: null },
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
    desc: '5ごとに回避クールダウン効率1%増加 / 10ごとにすべての攻撃速度1%増加',
  },
  drive: {
    key: 'drive',
    label: '駆動',
    desc: '5ごとに最大エネルギー+5 / 10ごとにエネルギー回復量1%増加',
  },
  circ: {
    key: 'circ',
    label: '循環',
    desc: '5ごとに最大ライフ+5 / 10ごとに体幹ダメージ1%増加',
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
// 加算・乗算バケット計算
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
 * 動詞から加算/乗算の演算種別・符号を判定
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
// ステータス集計オブジェクト（加算/乗算バケット + 能力値 + 特殊機構）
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
    hitDamage: createBucket(), // SM-142: ヒットダメージ50%低下等（継続DoT・余波には非適用）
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
    allProjectileSpeed: createBucket(), // SM-110..123: すべての弾速増加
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
    rifleWallBounce: false,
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
    maxHpToAllDamageRatioPct: 0, // CL-62-02: 最大ライフの増減が100%の割合ですべてのダメージへ影響
    missingHpRecoveryMorePerPct: 0, // CL-62-05: 減少ライフ1%につきライフ回復量X%上昇
    hitDamageRecoupPct: 0, // CL-62-03: ヒット被弾時、軽減前ダメージの50%を2秒かけて回復
    hitDamageRecoupDuration: 2.0,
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
    energyRegenPctPerSec: 0, // CL-60-05: 毎秒最大エネルギーのX%を自動回復
    energyCost: createBucket(), // 全エネルギー消費
    freeEnergyChancePct: 0, // エネルギー消費時、確率で消費しない
    energyCostToLifePct: 0, // CL-50-04: 消費エネルギーの15%を代わりにライフから消費
    breakEnergyRegenPct: 0, // 敵をブレイクさせた時、最大エネルギーのX%を1秒かけて回復

    // シールド・防御・パリィ系（防御時とパリィ時を明確に区別）
    shieldArc: createBucket(),
    shieldDiameter: createBucket(), // シールド直径（厚み・展開半径）
    guardRate: createBucket(), // レガシー互換バケット
    guardRateAddPct: 0, // 防御率加算（基礎50% + 加算、上限75% + 最大防御率ボーナス）
    maxGuardRateBonusPct: 0, // 最大防御率+X%（CL-59-04: 75%→85%）
    guardEnergyCost: createBucket(), // 防御時の消費エネルギー
    parryWindow: createBucket(), // パリィ受付時間
    parryCooldownEff: createBucket(), // パリィクールダウン効率
    parryEnergyRestorePct: 0, // パリィ時、エネルギーをX%回復
    parryPostureRatioDmgPct: 0, // パリィ時、敵の現在体幹ゲージのX%を体幹ダメージとして与える

    // 体幹・ブレイク系
    postureDamage: createBucket(), // 全般の体幹ダメージ
    parryPostureDamage: createBucket(), // パリィ時の体幹ダメージ
    breakDamageMult: createBucket(), // 全般の対ブレイク倍率
    meleeBreakDamageMult: createBucket(), // 近接限定の対ブレイク倍率（CL-44-04 / CL-44-06）
    enemyBreakDuration: createBucket(), // 敵のブレイク時間
    breakExecuteThresholdPct: 0, // ブレイク中の敵HPがX%以下なら即死

    // クリティカル・敵ダメージ軽減貫通・腐食系
    critChance: createBucket(), // 全般クリティカル確率
    meleeCritChance: createBucket(), // 近接限定クリティカル確率（CL-07-04等）
    critMultiplier: createBucket(), // クリティカル倍率（基礎150% + inc/flat、more乗算）
    damageReductionPenPct: 0, // 敵のダメージ軽減率を減算貫通（0未満も可能）
    corrosionPct: 0, // ヒット時、その%分敵の正のダメージ軽減率を除算（割合減少・4秒持続）

    // 外周クラスター新規システム（条件付きクリ・ブレイク・体幹・チャージ・変換・熱・回避）
    breakMultLocked100: false, // CL-44-06: 対ブレイク倍率は100%になる
    avengerOnHitCritMorePct: 0, // SM-76: ヒット被弾時4秒間「復讐者」（クリ率+30%上昇）
    avengerDuration: 0,
    noRecentCritMultMorePct: 0, // SM-82: 2秒間クリ未発生時、クリ倍率+50%上昇
    noRecentCritBreakMorePct: 0, // SM-91: 2秒以内クリ未発生時、対ブレイク倍率+30%上昇
    noRecentCritWindow: 2.0,
    recentCritBreakMorePct: 0, // SM-92: クリ発生時2秒間、対ブレイク倍率+30%上昇
    recentCritBreakWindow: 2.0,
    enemyAilmentPostureMorePct: 0, // SM-93: 敵の状態異常1つにつき体幹ダメージ+30%上昇
    selfAilmentPostureMorePct: 0, // SM-98: 自機の状態異常1つにつき体幹ダメージ+40%上昇
    levelFlatHpPerLevel: 0, // SM-103: 自機レベル1につき最大ライフ+2
    fissureOnHitEnabled: false, // SM-108: ヒット時敵に亀裂1スタック（1つにつき被体幹+2%上昇・個別3秒・最大20）
    perChargeCritChanceIncPct: 0, // SM-112: 所有チャージ1つにつきクリ率+10%増加
    perChargeCritMultIncPct: 0, // SM-112: 所有チャージ1つにつきクリ倍率+5%増加
    champChargeReloadIncPct: 0, // SM-94: 覇者チャージ1つごとリロード速度+3%増加
    champChargeMagIncPct: 0, // SM-95: 覇者チャージ1つごとマガジンサイズ+3%増加
    champChargeAllDmgIncPct: 0, // SM-96: 覇者チャージ1つごと全ダメ+2%増加
    champChargePostureIncPct: 0, // SM-97: 覇者チャージ1つごと体幹ダメ+2%増加
    masterChargeCritChanceIncPct: 0, // CL-71-02: 達人チャージ1つごとクリ率+3%増加
    masterChargeEnRegenPctPerSec: 0, // CL-71-03: 達人チャージ1つごと毎秒最大EN 0.5%自動回復
    masterChargePostureIncPct: 0, // CL-71-04: 達人チャージ1つごと体幹ダメ+2%増加
    masterChargeBreakIncPct: 0, // CL-71-05: 達人チャージ1つごと対ブレイク+2%増加
    ironChargeAilmentAvoidPct: 0, // CL-72-02: 鉄人チャージ1つごと状態異常回避+3%
    ironChargeEnRegenPctPerSec: 0, // CL-72-03: 鉄人チャージ1つごと毎秒最大EN 0.5%自動回復
    ironChargePostureIncPct: 0, // CL-72-04: 鉄人チャージ1つごと体幹ダメ+2%増加
    ironChargeBreakIncPct: 0, // CL-72-05: 鉄人チャージ1つごと対ブレイク+2%増加
    gunBulletInterceptEnabled: false, // SM-109: 機銃弾が敵弾・ミサイルと相殺
    ailmentBuildupHitDmgMorePct: 0, // SM-141: 状態異常値を蓄積したヒットのダメージ+15%上昇
    enemyAilmentThresholdLessPct: 0, // SM-136: 敵の状態異常閾値20%低下
    dodgeCdToMaxHpRatioPct: 0, // CL-77-05: 回避CD効率の増減が50%の割合で最大ライフにも影響
    nearbyCritChanceMorePct: 0, // SM-149: 自機周辺(200px以内)の敵に対しクリ率+30%上昇
    noNearbyCrit: false, // SM-154: 自機周辺(200px以内)の敵に対しクリ発生させない
    energyRatioGunDmgMorePer20Pct: 0, // SM-155: 現在EN20%あたり機銃ダメ+3%上昇
    gunShotConsumeEnPct: 0, // SM-164: 機銃発射時(ミサイル除く)現在EN15%消費
    gunShotEnDmgMorePer10: 0, // SM-164: 消費EN10ごとに機銃ダメ+10%上昇
    heatCanCrit: false, // SM-165: 熱ダメージもクリティカル発生（ベース5%）
    heatBaseCritChancePct: 0,
    heatBurstDecayEnabled: false, // SM-176: 熱ダメージ持続で急速減衰
    heatRampUpEnabled: false, // SM-181: 熱ダメージ持続1秒ごとに+25%上昇(最大+250%)
    heatRampPerSecPct: 0,
    heatRampMaxPct: 0,
    burningEnemyPostureMorePct: 0, // SM-186: 熱ダメージ中の敵に対する体幹ダメ+20%上昇
    breakHeatDetonateSec: 0, // SM-191: ブレイク時、現在熱ダメージ2秒分を即座に爆発ダメージ
    critMultLocked100: false, // SM-173: クリティカル倍率100%固定
    overloadOnCritEnabled: false, // SM-173: クリ発生時4秒間「過負荷」（全ダメ＆体幹+20%上昇）
    overloadDuration: 0,
    overloadMorePct: 0,
    physCritPenPct: 0, // SM-206: 物理クリ時4秒間ダメージ軽減貫通+15%
    physCritPenDuration: 0,
    emCritEnRegenPct: 0, // SM-207: 電磁クリ時4秒間毎秒最大EN4%回復＆体幹+20%上昇
    emCritPostureMorePct: 0,
    emCritDuration: 0,
    expCritReloadMorePct: 0, // SM-208: 爆破クリ時4秒間リロード＆全範囲+20%上昇
    expCritAreaMorePct: 0,
    expCritDuration: 0,
    guardRecoupPct: 0, // SM-213: 防御時、軽減前ダメージの5%を2秒かけて回復
    guardRecoupDuration: 2.0,
    moveSpeedToAttackSpeedRatioPct: 0, // SM-227: 移動速度の増減が50%の割合ですべての攻撃速度にも影響
    perChargePenPct: 0, // SM-236: 所有チャージ1つにつき貫通+1%
    perChargeDrPct: 0, // SM-236: 所有チャージ1つにつきDR+1%
    dodgeActionSpeed: createBucket(), // SM-240: 回避動作速度増加（全体動作時間を短縮）
    maxEnergyToReloadRatioPct: 0, // SM-245: 最大ENの増減が100%の割合でリロード速度にも影響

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
    traumaBuildupEff: createBucket(),
    magnetChancePct: 0,
    magnetDuration: createBucket(),
    magnetEffect: createBucket(),
    magnetBuildupEff: createBucket(),
    aftershockChancePct: 0,
    aftershockArea: createBucket(),
    aftershockDamage: createBucket(),
    aftershockBuildupEff: createBucket(),
    ailmentBuildupEff: createBucket(), // 全状態異常共通の蓄積効率（CL-54-02）
    ailmentChanceMult: createBucket(), // 異常値蓄積確率乗算（CL-54-04）
    ailmentTargetDamageMore: createBucket(),
    onAilmentAllDamageMorePct: 0, // CL-40-02: アドレナリン（状態異常発生時4秒間すべてのダメージ+15%上昇）
    onAilmentAllDamageDuration: 0,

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

    // スターゲイザー特殊機構
    triggerHappyEnabled: false, // SM-11: 機銃発射ごとにトリガーハッピー（攻速/リロ+1%上昇・4秒個別管理）
    meleeMagazineDischarge: false, // SM-09: 近接ヒット時マガジン全弾放射放出（発射ではない）
    pulseChainOnHit: false, // SM-04: パルスヒットした敵を中心に再発生（発生源自身は除外・再連鎖可）
    allHitsBuildTrauma: false, // CL-54-02: すべてのヒットダメージが外傷異常値を蓄積
    allHitsBuildMagnet: false, // CL-54-02: すべてのヒットダメージが帯磁異常値を蓄積
    allHitsBuildAftershock: false, // CL-54-02: すべてのヒットダメージが余波異常値を蓄積
    traumaBuildWhileActive: false, // CL-54-06: 外傷中でも外傷異常値を蓄積（時間更新）
    magnetBuildWhileActive: false, // CL-54-05: 帯磁中でも帯磁異常値を蓄積（時間更新）
    dodgeTriggersSaber: false, // CL-57-01: 回避時セイバー装備中なら無消費近接攻撃
    evadeGrantsMasterCharge: false, // CL-57-02: 敵攻撃回避時、達人チャージ獲得
    dodgeSpawnsMirage: false, // CL-57-03: 回避時、元位置にミラージュを4秒出現（最大2、ダメ60%低下）
    dodgeCleansesAilments: false, // CL-57-04: 回避時、すべての状態異常を解除
    evadeGrantsGale: false, // CL-57-05: 敵攻撃回避時、4秒間疾風（移動/全攻速/リロ+50%上昇）
    breakAssaultMelee: false, // CL-58-01: 近接溜め→全EN消費で画面内ブレイク敵へ順次突撃（4倍ダメ×4倍ブレイク倍率→最後跳ね返り）
    breakChainWave: false, // CL-58-02: 敵ブレイク時、敵中心の中範囲波動で周囲の敵もブレイク
    parryInflictsMagnet: false, // CL-58-06: パリィ時、敵を帯磁状態にする
    chargeNovaMelee: false, // CL-59-01: 近接がチャネリング型チャージノヴァに変化（長押し移動-50%、2秒最大）
    guardWhileChanneling: false, // CL-59-05: チャネリング中、防御する
    guardGrantsIronCharge: false, // CL-59-06: 敵攻撃防御時、鉄人チャージ獲得
    chargeNovaLeavesHeatArea: false, // SM-47: チャージノヴァ範囲に2秒間の熱エリア（50%DPS）
    chargeNovaHeatDuration: 2.0,
    chargeNovaHeatDpsRatio: 0.5,
    noGunAllowed: false, // CL-60-01: 機銃を装備できない
    tornadoPullsEnemies: false, // CL-60-03: 竜巻が周囲の敵を引き寄せる
    meleeCanParry: false, // CL-60-04: 近接攻撃でパリィができる
    noShieldAllowed: false, // CL-60-04: シールドを使用できない
    meleeSpawnsShadows: false, // CL-60-06: 近接攻撃時、範囲内の敵2体の背後にシャドウが出現し同時近接攻撃
    shadowDamageLessPct: 0, // CL-60-06: シャドウのダメージ低下%（50%低下）
    thermalKillSpreadsHeatArea: false, // CL-61-01: 熱ダメージで敵撃破時、周囲に同DPSの熱エリアを2秒間発生
    thermalKillHeatDuration: 2.0,
    heatLeechHighestPct: 0, // CL-61-02: 現在与えている最も高い熱ダメージのX%を毎秒ライフ回復
    immuneToThermalDamage: false, // CL-61-03: 熱ダメージを受けない
    allDamageSpawnsHeatArea: false, // CL-61-04: すべての種類のダメージが熱エリアを2秒間発生（元ダメージの80%DPS）
    allDamageHeatDuration: 2.0,
    allDamageHeatDpsRatio: 0.8,
    mentalScarEnabled: false, // CL-62-06: ヒット時「心の傷」獲得＆既所持1つにつき最大HP1%の物理ヒット自傷（1つにつき全ダメ+4%上昇、現在HP40%未満で全喪失）
    mentalScarDmgMorePerStack: 4,
    mentalScarSelfDmgPctPerStack: 1,
    mentalScarDropBelowHpPct: 40,
    repairAutoUseEnabled: false, // CL-63-01: リペア最大orHP40%未満で自動使用（CD 2秒）
    repairAutoUseCooldown: 2.0,
    repairFullHpHeatAreaPct: 0, // CL-63-02: HP最大時、リペア秒間回復量のX%を自機周囲の大型熱エリアとして生成
    repairGrantsAllCharges: false, // CL-63-03: リペア使用時、全種類のチャージを1つ獲得
    repairGrantsAilmentImmune: false, // CL-63-04: リペア効果時間中、状態異常を回避
    repairAutoGainInterval: 0, // CL-63-05: X秒ごとにリペア使用回数が1増加
    repairHoTDuration: 0, // CL-63-05: リペアがX秒かけてライフを回復
    repairEffectBuildupMorePct: 0, // CL-63-06: リペア効果時間中、状態異常蓄積効率+X%上昇

    // ユニーク装備固有効果
    triggerHappyGainAdd: 0,
    mentalScarSelfDmgMult: 1,
    rifleBounceDmgMorePct: 0,
    rifleBounceSpeedMorePct: 0,
    aftershockCooldownRedSec: 0,
    mirageMaxAdd: 0,
    heatCritGrantsIncinerator: false,
    dodgeCountsAsEvade: false,
    evadeBreakWave: false,
    uTurnParryBarrier: false,
    cannotDodge: false,
    immuneToAilmentEffects: false,
    selfAlwaysTraumaMagnet: false,
    modEffectMorePct: 0,
    goldVisualParts: null,

    flags: new Set(),
    allocatedCount: 0,
    activeEffectCount: 0,
  };
}

// SM-69 焼却者：2次関数スケーリング（1.0秒毎獲得・超ピーキー高リスク高リターン曲線）
// nスタック時：熱ダメージ +(15n + 8n^2)% 上昇 / 消費コスト +(12n + 6n^2)% 上昇
function getIncineratorBonus(stacks) {
  const n = Math.max(0, Math.floor(Number(stacks) || 0));
  if (n <= 0) return { dmgBonusPct: 0, costBonusPct: 0, dmgMult: 1, costMult: 1 };
  const dmgBonusPct = 15 * n + 8 * n * n;
  const costBonusPct = 12 * n + 6 * n * n;
  return {
    dmgBonusPct,
    costBonusPct,
    dmgMult: 1 + dmgBonusPct / 100,
    costMult: 1 + costBonusPct / 100,
  };
}

/**
 * 統合ダメージ計算（武器カテゴリ + ダメージタイプ別枠 + 達人チャージ + 状態異常特効 + ブレイク倍率）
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
    ailmentDamageBuffActive = typeof NS.isPlayerAilmentBuffActive === 'function' ? NS.isPlayerAilmentBuffActive() : false,
  } = opts;

  let totalInc = s.allDamage.inc;
  let totalMore = s.allDamage.more;

  if (masterCharges > 0 && s.masterChargeDamageIncPct > 0) {
    totalInc += masterCharges * s.masterChargeDamageIncPct;
  }
  const rt = typeof NS.getPlayerRuntimeCombatState === 'function' ? NS.getPlayerRuntimeCombatState() : null;
  const champCharges = rt ? rt.championCharges || 0 : 0;
  if (champCharges > 0 && s.champChargeAllDmgIncPct > 0) {
    totalInc += champCharges * s.champChargeAllDmgIncPct;
  }

  // SM-142: ヒットダメージ低下/上昇（熱DoT等の非ヒット武器には適用しない）
  const isHitAttack = opts.isHit !== undefined ? opts.isHit : weaponCategory !== 'thermal_weapon';
  if (isHitAttack && s.hitDamage) {
    totalInc += s.hitDamage.inc;
    totalMore *= s.hitDamage.more;
  }

  // SM-173: 過負荷バフ（クリ発生後4秒間、すべてのダメージ+20%上昇）
  if (rt && rt.overloadTimer > 0 && s.overloadMorePct > 0) {
    totalMore *= 1 + s.overloadMorePct / 100;
  }

  // SM-155: 現在エネルギー20%あたり、機銃ダメージ3%上昇
  if (
    (weaponCategory === 'gun' || weaponCategory === 'rifle' || weaponCategory === 'missile' || weaponCategory === 'pulse') &&
    s.energyRatioGunDmgMorePer20Pct > 0 &&
    rt &&
    rt.energyRatioPct > 0
  ) {
    const steps = Math.floor(rt.energyRatioPct / 20);
    if (steps > 0) {
      totalMore *= 1 + (steps * s.energyRatioGunDmgMorePer20Pct) / 100;
    }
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

  // CL-40-02: 状態異常を発生させた時、4秒間すべてのダメージが15%上昇（乗算）
  if (ailmentDamageBuffActive && s.onAilmentAllDamageMorePct > 0) {
    totalMore *= 1 + s.onAilmentAllDamageMorePct / 100;
  }

  // SM-69 焼却者スタック：2次関数的に熱ダメージ上昇（+(2n + 0.5n^2)%乗算）
  if (incineratorStacks > 0 && Array.isArray(damageTypes) && damageTypes.includes('thermal')) {
    totalMore *= getIncineratorBonus(incineratorStacks).dmgMult;
  }

  // CL-62-06 心の傷スタック：1つにつきすべてのダメージが4%上昇（乗算）
  const mentalScars =
    typeof NS.getPlayerMentalScarStacks === 'function' ? NS.getPlayerMentalScarStacks() : 0;
  if (mentalScars > 0 && s.mentalScarEnabled) {
    totalMore *= 1 + (mentalScars * (s.mentalScarDmgMorePerStack || 4)) / 100;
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
  // CL-44-06: 対ブレイク倍率は100%（等倍）になる
  if (s.breakMultLocked100) return 1;

  const b = s.breakDamageMult;
  let totalFlat = b.flat;
  let totalInc = b.inc;
  let totalMore = b.more;

  // 近接限定の対ブレイク倍率（CL-44-04）
  if (isMelee && s.meleeBreakDamageMult) {
    totalFlat += s.meleeBreakDamageMult.flat;
    totalInc += s.meleeBreakDamageMult.inc;
    totalMore *= s.meleeBreakDamageMult.more;
  }

  const rt = typeof NS.getPlayerRuntimeCombatState === 'function' ? NS.getPlayerRuntimeCombatState() : null;
  const effMaster = masterCharges || (rt ? rt.masterCharges || 0 : 0);
  const ironCharges = rt ? rt.ironCharges || 0 : 0;
  if (effMaster > 0 && s.masterChargeBreakIncPct > 0) {
    totalInc += effMaster * s.masterChargeBreakIncPct;
  }
  if (ironCharges > 0 && s.ironChargeBreakIncPct > 0) {
    totalInc += ironCharges * s.ironChargeBreakIncPct;
  }

  // SM-91: 2秒以内にクリティカル未発生なら対ブレイク倍率+30%上昇
  if (s.noRecentCritBreakMorePct > 0 && rt && rt.timeSinceLastCrit >= (s.noRecentCritWindow || 2.0)) {
    totalMore *= 1 + s.noRecentCritBreakMorePct / 100;
  }
  // SM-92: クリティカル発生後2秒間、対ブレイク倍率+30%上昇
  if (s.recentCritBreakMorePct > 0 && rt && rt.timeSinceLastCrit < (s.recentCritBreakWindow || 2.0)) {
    totalMore *= 1 + s.recentCritBreakMorePct / 100;
  }

  let mult = (baseBreakMult + totalFlat) * Math.max(0.1, 1 + totalInc / 100) * totalMore;
  if (effMaster > 0 && s.masterChargeBreakMorePct > 0) {
    // 達人チャージ1つごとに対ブレイクダメージX%上昇（乗算）
    mult *= 1 + (effMaster * s.masterChargeBreakMorePct) / 100;
  }
  return Math.max(1, mult);
}

/**
 * プレイヤーのクリティカル確率・クリティカル倍率を計算（基礎率 × (1+inc) × more / 基礎150% + inc × more）
 */
function calculateCriticalStats(stats, baseCritChancePct = 0, opts = {}) {
  const s = stats || createEmptySkillStats();
  const {
    isMelee = false,
    modStats = null,
    isNearby = false,
    extraChanceIncPct = 0,
    extraChanceMore = 1,
    extraMultIncPct = 0,
    extraMultMore = 1,
  } = opts;
  const baseFlatAdd = (s.critChance?.flat || 0) + (modStats?.baseCritChanceAddPct || 0);
  const effBase = Math.max(0, (Number(baseCritChancePct) || 0) + baseFlatAdd);
  if (effBase <= 0 || (isNearby && s.noNearbyCrit)) {
    const lockedMultPct = s.critMultLocked100 ? 100 : (typeof NS.BASE_CRIT_MULTIPLIER_PCT === 'number' ? NS.BASE_CRIT_MULTIPLIER_PCT : 150);
    return { critChancePct: 0, critMultPct: lockedMultPct, critMult: lockedMultPct / 100 };
  }

  const rt = typeof NS.getPlayerRuntimeCombatState === 'function' ? NS.getPlayerRuntimeCombatState() : null;
  const totalCharges = rt ? (rt.masterCharges || 0) + (rt.championCharges || 0) + (rt.ironCharges || 0) : 0;
  const masterCharges = rt ? rt.masterCharges || 0 : 0;

  let chanceInc = (s.critChance?.inc || 0) + extraChanceIncPct;
  let chanceMore = (s.critChance?.more || 1) * (modStats?.critChanceMore || 1) * extraChanceMore;
  if (isMelee && s.meleeCritChance) {
    chanceInc += s.meleeCritChance.inc || 0;
    chanceMore *= s.meleeCritChance.more || 1;
  }
  if (totalCharges > 0 && s.perChargeCritChanceIncPct > 0) {
    chanceInc += totalCharges * s.perChargeCritChanceIncPct;
  }
  if (masterCharges > 0 && s.masterChargeCritChanceIncPct > 0) {
    chanceInc += masterCharges * s.masterChargeCritChanceIncPct;
  }
  // SM-76: 復讐者（被弾後4秒間、クリ率30%上昇）
  if (rt && rt.avengerTimer > 0 && s.avengerOnHitCritMorePct > 0) {
    chanceMore *= 1 + s.avengerOnHitCritMorePct / 100;
  }
  // SM-149: 自機周辺(200px以内)の敵に対し、クリ率30%上昇
  if (isNearby && s.nearbyCritChanceMorePct > 0) {
    chanceMore *= 1 + s.nearbyCritChanceMorePct / 100;
  }
  const critChancePct = Math.max(0, Math.min(100, effBase * Math.max(0, 1 + chanceInc / 100) * chanceMore));

  // SM-173: クリティカル倍率は100%である
  if (s.critMultLocked100) {
    return { critChancePct, critMultPct: 100, critMult: 1.0 };
  }

  const baseMultPct = typeof NS.BASE_CRIT_MULTIPLIER_PCT === 'number' ? NS.BASE_CRIT_MULTIPLIER_PCT : 150;
  let multAdd = (s.critMultiplier?.flat || 0) + (s.critMultiplier?.inc || 0) + extraMultIncPct;
  if (totalCharges > 0 && s.perChargeCritMultIncPct > 0) {
    multAdd += totalCharges * s.perChargeCritMultIncPct;
  }
  let multMore = (s.critMultiplier?.more || 1) * (modStats?.critMultMore || 1) * extraMultMore;
  // SM-82: 2秒間クリティカル未発生の場合、クリ倍率50%上昇
  if (s.noRecentCritMultMorePct > 0 && rt && rt.timeSinceLastCrit >= (s.noRecentCritWindow || 2.0)) {
    multMore *= 1 + s.noRecentCritMultMorePct / 100;
  }
  const critMultPct = Math.max(100, (baseMultPct + multAdd) * multMore);
  return {
    critChancePct,
    critMultPct,
    critMult: critMultPct / 100,
  };
}

function rollCriticalHit(stats, baseCritChancePct = 0, opts = {}) {
  const info = calculateCriticalStats(stats, baseCritChancePct, opts);
  const isCrit = info.critChancePct > 0 && Math.random() * 100 < info.critChancePct;
  return {
    isCrit,
    mult: isCrit ? info.critMult : 1,
    critChancePct: info.critChancePct,
    critMultPct: info.critMultPct,
  };
}

// ============================================================
// 日本語スキル説明（merit）→ モディファイア自動パーサー
// ============================================================
function parseMeritTextToModifiers(meritText) {
  const mods = [];
  if (!meritText || !meritText.trim()) return mods;

  const rawLines = toHalfWidth(meritText)
    .replace(/(シールド直径\s*\+\s*\d+(?:\.\d+)?)(?=[^\s\n\d.])/g, '$1\n')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // 括弧補足行以外は「。」区切りの複数効果（例：「機銃を装備できない。近接ダメージ 50%上昇。」）も個別パースする
  const lines = [];
  for (const rl of rawLines) {
    if (/^[（(]/.test(rl)) continue;
    // 括弧内の文言を保護しつつ、括弧外の「。」で分割
    const parts = [];
    let buf = '';
    let depth = 0;
    for (const ch of rl) {
      if (ch === '（' || ch === '(') depth += 1;
      else if (ch === '）' || ch === ')') depth = Math.max(0, depth - 1);
      if (ch === '。' && depth === 0) {
        if (buf.trim()) parts.push(buf.trim());
        buf = '';
      } else {
        buf += ch;
      }
    }
    if (buf.trim()) parts.push(buf.trim());
    for (const p of parts) {
      if (!/^[（(]/.test(p)) lines.push(p);
    }
  }

  let lastHeatAreaMode = null;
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
    if (/チャージを1つ獲得したとき.*すべての種類のチャージ/.test(line) || /チャージを1つ失ったとき.*すべての.*チャージを.*失う/.test(line)) {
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
    if (/パリィ(?:成功)?時.*爆発.*体幹ダメージ/.test(line)) {
      mods.push({ special: 'parryExplosion', label: line });
      continue;
    }
    if (/パリィ(?:を成功させると|成功時に|時)[、,\s]*.*達人チャージを獲得/.test(line)) {
      mods.push({ special: 'masterChargeEnabled', value: 5, label: line });
      continue;
    }
    if (/(?:敵に)?攻撃(?:が)?ヒット(?:したとき|時).*覇者チャージを獲得/.test(line)) {
      const ch = line.match(/(\d+(?:\.\d+)?)\s*%\s*の確率/);
      mods.push({ special: 'championChargeEnabled', value: ch ? Number(ch[1]) : 5, label: line });
      continue;
    }
    if (/ライフル(?:の)?弾丸(?:は|が)敵を貫通する/.test(line)) {
      mods.push({ special: 'riflePierce', label: line });
      continue;
    }
    if (/ライフル(?:の)?弾丸(?:は|が)画面端で反射する/.test(line)) {
      mods.push({ special: 'rifleWallBounce', label: line });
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
    if (/近接攻撃がヒットしたとき.*マガジン内のすべての弾を放射状に放出/.test(line)) {
      mods.push({ special: 'meleeMagazineDischarge', label: line });
      continue;
    }
    if (/機銃を発射するたび.*トリガーハッピースタック/.test(line)) {
      mods.push({ special: 'triggerHappyEnabled', label: line });
      continue;
    }
    if (/パルスがヒットした敵を中心に.*パルスが再発生/.test(line)) {
      mods.push({ special: 'pulseChainOnHit', label: line });
      continue;
    }
    if (/すべてのヒットダメージが外傷異常値を蓄積/.test(line)) {
      mods.push({ special: 'allHitsBuildTrauma', label: line });
      continue;
    }
    if (/すべてのヒットダメージが帯磁異常値を蓄積/.test(line)) {
      mods.push({ special: 'allHitsBuildMagnet', label: line });
      continue;
    }
    if (/すべてのヒットダメージが余波異常値を蓄積/.test(line)) {
      mods.push({ special: 'allHitsBuildAftershock', label: line });
      continue;
    }
    if (/敵が外傷中でも外傷異常値を蓄積/.test(line)) {
      mods.push({ special: 'traumaBuildWhileActive', label: line });
      continue;
    }
    if (/敵が帯磁中でも帯磁異常値を蓄積/.test(line)) {
      mods.push({ special: 'magnetBuildWhileActive', label: line });
      continue;
    }
    if (/回避(?:を行った[時とき]|時)[、,\s]*セイバー(?:を)?装備(?:している場合|中)[、,\s]*近接攻撃/.test(line)) {
      mods.push({ special: 'dodgeTriggersSaber', label: line });
      continue;
    }
    if (/敵の攻撃を回避した(?:とき|時)[、,\s]*達人チャージを獲得/.test(line)) {
      mods.push({ special: 'evadeGrantsMasterCharge', label: line });
      continue;
    }
    if (/回避(?:を行った[時とき]|時)[、,\s]*.*ミラージュを.*出現/.test(line)) {
      mods.push({ special: 'dodgeSpawnsMirage', label: line });
      continue;
    }
    if (/回避(?:を行った[時とき]|時)[、,\s]*すべての状態異常を解除/.test(line)) {
      mods.push({ special: 'dodgeCleansesAilments', label: line });
      continue;
    }
    if (/敵の攻撃を回避した(?:とき|時)[、,\s]*.*疾風を得/.test(line)) {
      mods.push({ special: 'evadeGrantsGale', label: line });
      continue;
    }
    if (/余波ダメージが\s*2\s*倍/.test(line)) {
      mods.push({ bucket: 'aftershockDamage', kind: 'more', value: 100, label: line });
      continue;
    }
    if (/ブレイクしている敵に向かって突撃/.test(line)) {
      mods.push({ special: 'breakAssaultMelee', label: line });
      continue;
    }
    if (/(?:敵をブレイクした(?:際|とき|時)|ブレイク時)[、,\s]*.*波動(?:[（(][^）)]*[）)])?が発生.*ブレイク/.test(line)) {
      mods.push({ special: 'breakChainWave', label: line });
      continue;
    }
    if (/パリィ時.*敵を帯磁状態にする/.test(line)) {
      mods.push({ special: 'parryInflictsMagnet', label: line });
      continue;
    }
    if (/近接攻撃がチャージノヴァに変化/.test(line)) {
      mods.push({ special: 'chargeNovaMelee', label: line });
      continue;
    }
    if (/チャネリング中[、,\s]*防御する/.test(line)) {
      mods.push({ special: 'guardWhileChanneling', label: line });
      continue;
    }
    if (/(?:敵の攻撃を防御した(?:時|とき)|防御時)[、,\s]*鉄人チャージを獲得/.test(line)) {
      mods.push({ special: 'guardGrantsIronCharge', label: line });
      continue;
    }
    if (/チャージノヴァ(?:を行った[時とき]|使用時|時)[、,\s]*.*熱エリア/.test(line)) {
      mods.push({ special: 'chargeNovaLeavesHeatArea', label: line });
      lastHeatAreaMode = 'chargeNova';
      const durM = line.match(/(\d+(?:\.\d+)?)\s*秒間?/);
      if (durM) mods.push({ prop: 'chargeNovaHeatDuration', mode: 'max', value: Number(durM[1]), label: `排熱ノヴァ ${durM[1]}s` });
      const pctM = line.match(/(\d+(?:\.\d+)?)\s*%\s*に等しい/);
      if (pctM) mods.push({ prop: 'chargeNovaHeatDpsRatio', mode: 'max', value: Number(pctM[1]) / 100, label: `排熱ノヴァDPS ${pctM[1]}%` });
      continue;
    }
    if (/^機銃を装備できない/.test(line)) {
      mods.push({ special: 'noGunAllowed', label: line });
      continue;
    }
    if (/竜巻が周囲(?:[（(][^）)]*[）)])?の敵を引き寄せる/.test(line)) {
      mods.push({ special: 'tornadoPullsEnemies', label: line });
      continue;
    }
    if (/近接攻撃でパリィができる/.test(line)) {
      mods.push({ special: 'meleeCanParry', label: line });
      continue;
    }
    if (/シールドを使用できない/.test(line)) {
      mods.push({ special: 'noShieldAllowed', label: line });
      continue;
    }
    if (/背後にシャドウを出現させ.*近接攻撃/.test(line)) {
      mods.push({ special: 'meleeSpawnsShadows', label: line });
      const lessM = line.match(/(\d+(?:\.\d+)?)\s*%\s*低下/);
      if (lessM) {
        mods.push({ prop: 'shadowDamageLessPct', mode: 'max', value: Number(lessM[1]), label: `シャドウダメージ ${lessM[1]}%低下` });
      }
      continue;
    }
    if (/(?:熱ダメージによって死亡させたとき|熱ダメージで敵を倒した(?:とき|時)).*熱エリア/.test(line)) {
      mods.push({ special: 'thermalKillSpreadsHeatArea', label: line });
      const durM = line.match(/(\d+(?:\.\d+)?)\s*秒間?/);
      if (durM) mods.push({ prop: 'thermalKillHeatDuration', mode: 'max', value: Number(durM[1]), label: `熱撃破エリア ${durM[1]}秒` });
      continue;
    }
    m = line.match(/現在与えている最も高い熱ダメージの\s*(\d+(?:\.\d+)?)\s*%\s*に等しい値を[、,\s]*ライフとして回復/);
    if (m) {
      mods.push({ prop: 'heatLeechHighestPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    if (/^熱ダメージを受けない/.test(line)) {
      mods.push({ special: 'immuneToThermalDamage', label: line });
      continue;
    }
    if (/すべての(?:種類の|ヒット)?ダメージは[、,\s]*熱エリア(?:[（(][^）)]*[）)])?を/.test(line)) {
      mods.push({ special: 'allDamageSpawnsHeatArea', label: line });
      lastHeatAreaMode = 'allDamage';
      const durM = line.match(/(\d+(?:\.\d+)?)\s*秒間/);
      if (durM) mods.push({ prop: 'allDamageHeatDuration', mode: 'max', value: Number(durM[1]), label: `全ダメ熱エリア ${durM[1]}s` });
      continue;
    }
    m = line.match(/発生した熱エリアの(?:毎秒|秒間)熱ダメージは[、,\s]*元(?:となる|の攻撃)ダメージ(?:[（(][^）)]*[）)])?の\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      const targetProp = lastHeatAreaMode === 'chargeNova' ? 'chargeNovaHeatDpsRatio' : 'allDamageHeatDpsRatio';
      mods.push({ prop: targetProp, mode: 'max', value: Number(m[1]) / 100, label: line });
      continue;
    }
    m = line.match(/最大ライフに対する(?:増減|増加と減少)が[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の割合ですべてのダメージにも影響/);
    if (m) {
      mods.push({ prop: 'maxHpToAllDamageRatioPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/ヒットによるダメージを受ける(?:度|たび)[、,\s]*軽減前の?ダメージの\s*(\d+(?:\.\d+)?)\s*%\s*(?:に等しい値を|を)[、,\s]*(\d+(?:\.\d+)?)\s*秒間?(?:掛けて|かけて)回復/);
    if (m) {
      mods.push({ prop: 'hitDamageRecoupPct', mode: 'add', value: Number(m[1]), label: line });
      mods.push({ prop: 'hitDamageRecoupDuration', mode: 'max', value: Number(m[2]), label: `被弾回収 ${m[2]}秒` });
      continue;
    }
    m = line.match(/減少ライフ\s*1\s*%\s*(?:につき|ごとに)[、,\s]*ライフ回復量\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'missingHpRecoveryMorePerPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    if (/心の傷スタックを獲得/.test(line)) {
      mods.push({ special: 'mentalScarEnabled', label: line });
      const selfM = line.match(/最大ライフ\s*(\d+(?:\.\d+)?)\s*%\s*の自傷ダメージ/);
      if (selfM) {
        mods.push({ prop: 'mentalScarSelfDmgPctPerStack', mode: 'max', value: Number(selfM[1]), label: `心の傷自傷 ${selfM[1]}%/個` });
      }
      continue;
    }
    if (/リペア使用回数が最大(?:のとき|時).*リペアを自動で使用/.test(line)) {
      mods.push({ special: 'repairAutoUseEnabled', label: line });
      continue;
    }
    m = line.match(/(?:現在)?ライフが最大(?:の時|時)[、,\s]*リペア(?:によって1秒間に回復されているライフ|による毎秒回復量)の\s*(\d+(?:\.\d+)?)\s*%\s*(?:に等しい数値)?.*熱エリア/);
    if (m) {
      mods.push({ prop: 'repairFullHpHeatAreaPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    if (/リペア使用時[、,\s]*すべての種類のチャージを\s*1\s*つ獲得/.test(line)) {
      mods.push({ special: 'repairGrantsAllCharges', label: line });
      continue;
    }
    if (/リペア効果時間中[、,\s]*状態異常を回避/.test(line)) {
      mods.push({ special: 'repairGrantsAilmentImmune', label: line });
      continue;
    }
    m = line.match(/^(\d+(?:\.\d+)?)\s*秒ごとにリペア使用回数が\s*1\s*増加/);
    if (m) {
      mods.push({ prop: 'repairAutoGainInterval', mode: 'max', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^リ[ペベ]アは\s*(\d+(?:\.\d+)?)\s*秒かけてライフを回復/);
    if (m) {
      mods.push({ prop: 'repairHoTDuration', mode: 'max', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/リペア効果時間中[、,\s]*蓄積効率\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'repairEffectBuildupMorePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^毎秒最大エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復/);
    if (m) {
      mods.push({ prop: 'energyRegenPctPerSec', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^状態異常回避確率\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'ailmentAvoidChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/状態異常を\s*(\d+(?:\.\d+)?)\s*%\s*の確率で回避/);
    if (m) {
      mods.push({ prop: 'ailmentAvoidChancePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    // CL-40-02: 状態異常を発生させた時、X秒間アドレナリンを得る（すべてのダメージが15%上昇）
    m = line.match(/状態異常を発生させた(?:時|とき)[、,\s]*(\d+(?:\.\d+)?)\s*秒間\s*アドレナリンを得る/);
    if (m) {
      mods.push({ prop: 'onAilmentAllDamageDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'onAilmentAllDamageMorePct', mode: 'add', value: 15, label: `アドレナリン: すべてのダメージ15%上昇 (${m[1]}秒)` });
      continue;
    }
    m = line.match(/状態異常を発生させた(?:時|とき)[、,\s]*(\d+(?:\.\d+)?)\s*秒間.*すべてのダメージが?\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'onAilmentAllDamageDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'onAilmentAllDamageMorePct', mode: 'add', value: Number(m[2]), label: `アドレナリン: すべてのダメージ${m[2]}%上昇 (${m[1]}秒)` });
      continue;
    }

    // ---- 最大チャージ数増加（最大覇者チャージ+3 など） ----
    m = line.match(/^最大(覇者|達人|鉄人)チャージ\s*\+\s*(\d+)/);
    if (m) {
      const cMap = { 覇者: 'championChargeMax', 達人: 'masterChargeMax', 鉄人: 'ironChargeMax' };
      mods.push({ prop: cMap[m[1]], mode: 'add', value: Number(m[2]), label: line });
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

    m = line.match(/(\d+(?:\.\d+)?)\s*%\s*の確率で(?:弾薬|弾丸)を消費しない/);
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

    m = line.match(/(?:敵をブレイクさせた(?:時|とき)|敵をブレイクした(?:時|とき)|ブレイク時)[、,\s]*最大エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*を/);
    if (m) {
      mods.push({ prop: 'breakEnergyRegenPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    m = line.match(/パリィ時[、,\s]*敵の現在体幹ゲージの\s*(\d+(?:\.\d+)?)\s*%\s*に等しい値を(?:体幹)?ダメージ/);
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
    m = line.match(/^ヒットによるダメージを受けた(?:時|とき)[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の確率でダメージ軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'hitProcDrChancePct', mode: 'add', value: Number(m[1]), label: line });
      mods.push({ prop: 'hitProcDrBonusPct', mode: 'max', value: Number(m[2]), label: `被弾時軽減ボーナス +${m[2]}%` });
      continue;
    }
    m = line.match(/^(?:DoT|継続ダメージ)によるダメージ軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%/i);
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
    m = line.match(/^ダメージを受けた(?:あと|後)\s*(\d+(?:\.\d+)?)\s*秒間[、,\s]*毎秒最大ライフの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復/);
    if (m) {
      mods.push({ prop: 'recentHitRegenDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'recentHitRegenPctPerSec', mode: 'add', value: Number(m[2]), label: `被弾後自動回復 +${m[2]}%/秒` });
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
    m = line.match(/最大ライフに対する(?:増減|増加と減少)が[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の割合ですべての攻撃範囲にも影響/);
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
    m = line.match(/^熱ダメージの(?:継続|効果)時間\s*\+\s*(\d+(?:\.\d+)?)\s*秒/);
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

    m = line.match(/達人チャージ1つ(?:につき|ごとに)[、,\s]*(?:すべての)?ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*(増加|上昇)/);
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

    // ---- 加算/乗算バケット（増加/減少=加算, 上昇/低下=乗算） ----
    const VERB = '(増加|減少|軽減|延長|短縮|上昇|低下)';

    // 状態異常対象へのダメージ
    m = line.match(new RegExp(`状態異常(?:の|に陥ってる)敵に対するダメージが?\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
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
    m = line.match(new RegExp(`^外傷蓄積効率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'traumaBuildupEff', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^帯磁蓄積効率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'magnetBuildupEff', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^余波蓄積効率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'aftershockBuildupEff', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^蓄積効率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'ailmentBuildupEff', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^異常値蓄積確率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'ailmentChanceMult', kind: op.kind, value: op.sign * Number(m[1]), label: line });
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
    m = line.match(new RegExp(`回避(?:消費)?エネルギー(?:消費)?\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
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

    // クリティカル確率・近接クリティカル確率・クリティカル倍率
    m = line.match(new RegExp(`^近接クリティカル\\s*確率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'meleeCritChance', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^クリティカル\\s*確率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'critChance', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^クリティカル\\s*倍率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'critMultiplier', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }

    // ダメージ軽減貫通・ヒット時腐食
    m = line.match(/^ダメージ軽減貫通\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'damageReductionPenPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^ヒット時[、,\s]*腐食\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'corrosionPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }

    // ---- 外周クラスター新規パーサー一式 ----
    if (/^対ブレイク倍率は\s*100\s*%になる/.test(line)) {
      mods.push({ special: 'breakMultLocked100', label: line });
      continue;
    }
    if (/^クリティカル倍率は\s*100\s*%である/.test(line)) {
      mods.push({ special: 'critMultLocked100', label: line });
      continue;
    }
    m = line.match(/クリティカルが発生すると[、,\s]*(\d+(?:\.\d+)?)\s*秒間\s*過負荷を得る/);
    if (m) {
      mods.push({ special: 'overloadOnCritEnabled', label: line });
      mods.push({ prop: 'overloadDuration', mode: 'max', value: Number(m[1]), label: `過負荷 ${m[1]}s` });
      mods.push({ prop: 'overloadMorePct', mode: 'max', value: 20, label: '過負荷: 全ダメ＆体幹20%上昇' });
      continue;
    }
    m = line.match(/ヒットによるダメージを受けた(?:とき|時)[、,\s]*(\d+(?:\.\d+)?)\s*秒間\s*復讐者を得る/);
    if (m) {
      mods.push({ prop: 'avengerDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'avengerOnHitCritMorePct', mode: 'add', value: 30, label: `復讐者: クリ率30%上昇 (${m[1]}秒)` });
      continue;
    }
    m = line.match(/^(\d+(?:\.\d+)?)\s*秒間クリティカルを発生させていない場合[、,\s]*クリティカル倍率\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'noRecentCritWindow', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'noRecentCritMultMorePct', mode: 'add', value: Number(m[2]), label: line });
      continue;
    }
    m = line.match(/^(\d+(?:\.\d+)?)\s*秒以内にクリティカルを発生させていない場合[、,\s]*対ブレイク倍率\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'noRecentCritWindow', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'noRecentCritBreakMorePct', mode: 'add', value: Number(m[2]), label: line });
      continue;
    }
    m = line.match(/^クリティカルを発生させた(?:とき|時)[、,\s]*(\d+(?:\.\d+)?)\s*秒間\s*対ブレイク倍率\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'recentCritBreakWindow', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'recentCritBreakMorePct', mode: 'add', value: Number(m[2]), label: line });
      continue;
    }
    m = line.match(/敵に発生している状態異常\s*1\s*つにつき[、,\s]*その敵への体幹ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'enemyAilmentPostureMorePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/自機に発生している状態異常\s*1\s*つにつき[、,\s]*体幹ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'selfAilmentPostureMorePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/自機のレベル\s*1\s*につき[、,\s]*最大ライフ\s*\+\s*(\d+(?:\.\d+)?)/);
    if (m) {
      mods.push({ prop: 'levelFlatHpPerLevel', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    if (/攻撃がヒットする(?:度|たび)[、,\s]*敵に亀裂を\s*1\s*スタック付与/.test(line)) {
      mods.push({ special: 'fissureOnHitEnabled', label: line });
      continue;
    }
    m = line.match(/所有しているチャージ\s*1\s*つにつき[、,\s]*クリティカル確率\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'perChargeCritChanceIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/所有しているチャージ\s*1\s*つにつき[、,\s]*クリティカル倍率\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'perChargeCritMultIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/所有しているチャージ\s*1\s*つにつき[、,\s]*ダメージ軽減貫通\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'perChargePenPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/所有しているチャージ\s*1\s*つにつき[、,\s]*ダメージ軽減\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'perChargeDrPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^覇者チャージ\s*1\s*つごとにリロード速度\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'champChargeReloadIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^覇者チャージ\s*1\s*つごとにマガジンサイズ\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'champChargeMagIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^覇者チャージ\s*1\s*つごとにすべてのダメージ\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'champChargeAllDmgIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^覇者チャージ\s*1\s*つごとに体幹ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'champChargePostureIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^達人チャージ\s*1\s*つごとにクリティカル確率\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'masterChargeCritChanceIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^達人チャージ\s*1\s*つごとに毎秒最大エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復/);
    if (m) {
      mods.push({ prop: 'masterChargeEnRegenPctPerSec', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^達人チャージ\s*1\s*つごとに体幹ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'masterChargePostureIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^達人チャージ\s*1\s*つごとに対ブレイク倍率\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'masterChargeBreakIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^鉄人チャージ\s*1\s*つごとに状態異常回避確率\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'ironChargeAilmentAvoidPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^鉄人チャージ\s*1\s*つごとに毎秒最大エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復/);
    if (m) {
      mods.push({ prop: 'ironChargeEnRegenPctPerSec', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^鉄人チャージ\s*1\s*つごとに体幹ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'ironChargePostureIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^鉄人チャージ\s*1\s*つごとに対ブレイク倍率\s*(\d+(?:\.\d+)?)\s*%\s*増加/);
    if (m) {
      mods.push({ prop: 'ironChargeBreakIncPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    if (/機銃から発射された弾丸が[、,\s]*敵の弾丸やミサイルと相殺/.test(line)) {
      mods.push({ special: 'gunBulletInterceptEnabled', label: line });
      continue;
    }
    m = line.match(new RegExp(`^すべての弾速\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'allProjectileSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^状態異常蓄積効率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'ailmentBuildupEff', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^ヒットダメージ\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'hitDamage', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(/状態異常値を蓄積したヒットのダメージ\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'ailmentBuildupHitDmgMorePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^敵の状態異常閾値\s*(\d+(?:\.\d+)?)\s*%\s*低下/);
    if (m) {
      mods.push({ prop: 'enemyAilmentThresholdLessPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/回避クールダウン効率に対する(?:増減|増加と減少)が[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の割合で最大ライフにも影響/);
    if (m) {
      mods.push({ prop: 'dodgeCdToMaxHpRatioPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/移動速度に対する(?:増減|増加と減少)が[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の割合ですべての攻撃速度にも影響/);
    if (m) {
      mods.push({ prop: 'moveSpeedToAttackSpeedRatioPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/最大エネルギーに対する(?:増減|増加と減少)が[、,\s]*(\d+(?:\.\d+)?)\s*%\s*の割合でリロード速度にも影響/);
    if (m) {
      mods.push({ prop: 'maxEnergyToReloadRatioPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/自機周辺(?:[（(][^）)]*[）)])?の敵に対し[、,\s]*クリティカル確率\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'nearbyCritChanceMorePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    if (/自機周辺(?:[（(][^）)]*[）)])?の敵に対し[、,\s]*クリティカルを発生させない/.test(line)) {
      mods.push({ special: 'noNearbyCrit', label: line });
      continue;
    }
    m = line.match(/現在エネルギー\s*20\s*%あたり[、,\s]*機銃ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'energyRatioGunDmgMorePer20Pct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/機銃を発射する(?:たび|度)[、,\s]*現在エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*を消費/);
    if (m) {
      mods.push({ prop: 'gunShotConsumeEnPct', mode: 'max', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/これにより消費したエネルギー\s*10\s*ごとに機銃ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'gunShotEnDmgMorePer10', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    if (/熱ダメージもクリティカルを発生させる/.test(line)) {
      mods.push({ special: 'heatCanCrit', label: line });
      const bm = line.match(/ベースクリティカル確率は\s*(\d+(?:\.\d+)?)\s*%/);
      mods.push({ prop: 'heatBaseCritChancePct', mode: 'max', value: bm ? Number(bm[1]) : 5, label: '熱クリ基礎5%' });
      continue;
    }
    m = line.match(/^熱ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*加速/);
    if (m) {
      mods.push({ bucket: 'heatSpeed', kind: 'inc', value: Number(m[1]), label: line });
      continue;
    }
    if (/対象への熱ダメージが持続するほど急速に減衰/.test(line)) {
      mods.push({ special: 'heatBurstDecayEnabled', label: line });
      continue;
    }
    m = line.match(/対象への熱ダメージが持続\s*1\s*秒ごとに\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ special: 'heatRampUpEnabled', label: line });
      mods.push({ prop: 'heatRampPerSecPct', mode: 'add', value: Number(m[1]), label: line });
      const maxM = line.match(/最大\s*\+?\s*(\d+(?:\.\d+)?)\s*%/);
      mods.push({ prop: 'heatRampMaxPct', mode: 'max', value: maxM ? Number(maxM[1]) : 250, label: '熱持続上限' });
      continue;
    }
    m = line.match(/熱ダメージを受けている敵に対する体幹ダメージ\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'burningEnemyPostureMorePct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/敵をブレイクさせた(?:とき|時)[、,\s]*その敵に現在与えている熱ダメージの\s*(\d+(?:\.\d+)?)\s*秒分を即座に(?:爆破|爆発)ダメージ/);
    if (m) {
      mods.push({ prop: 'breakHeatDetonateSec', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/物理ダメージでクリティカルを発生させた(?:とき|時)[、,\s]*(\d+(?:\.\d+)?)\s*秒間\s*ダメージ軽減貫通\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'physCritPenDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'physCritPenPct', mode: 'add', value: Number(m[2]), label: line });
      continue;
    }
    m = line.match(/電磁ダメージでクリティカルを発生させた(?:とき|時)[、,\s]*(\d+(?:\.\d+)?)\s*秒間\s*毎秒最大エネルギーの\s*(\d+(?:\.\d+)?)\s*%\s*を自動回復し[、,\s]*体幹ダメージが\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'emCritDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'emCritEnRegenPct', mode: 'add', value: Number(m[2]), label: line });
      mods.push({ prop: 'emCritPostureMorePct', mode: 'add', value: Number(m[3]), label: line });
      continue;
    }
    m = line.match(/爆破ダメージでクリティカルを発生させた(?:とき|時)[、,\s]*(\d+(?:\.\d+)?)\s*秒間\s*リロード速度とすべての攻撃範囲が\s*(\d+(?:\.\d+)?)\s*%\s*上昇/);
    if (m) {
      mods.push({ prop: 'expCritDuration', mode: 'max', value: Number(m[1]), label: line });
      mods.push({ prop: 'expCritReloadMorePct', mode: 'add', value: Number(m[2]), label: line });
      mods.push({ prop: 'expCritAreaMorePct', mode: 'add', value: Number(m[2]), label: line });
      continue;
    }
    m = line.match(/防御時[、,\s]*軽減前ダメージの\s*(\d+(?:\.\d+)?)\s*%\s*を\s*(\d+(?:\.\d+)?)\s*秒かけて回復/);
    if (m) {
      mods.push({ prop: 'guardRecoupPct', mode: 'add', value: Number(m[1]), label: line });
      mods.push({ prop: 'guardRecoupDuration', mode: 'max', value: Number(m[2]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^回避動作速度\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'dodgeActionSpeed', kind: op.kind, value: op.sign * Number(m[1]), label: line });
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

    // シールド直径（固定値+X ＆ %両対応）・防御率（加算・基礎50%・上限75%＋最大防御率ボーナス）
    m = line.match(/^シールド直径\s*\+\s*(\d+(?:\.\d+)?)$/);
    if (m) {
      mods.push({ bucket: 'shieldDiameter', kind: 'flat', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^シールド直径\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ bucket: 'shieldDiameter', kind: op.kind, value: op.sign * Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^最大防御率\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'maxGuardRateBonusPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(/^防御率\s*\+\s*(\d+(?:\.\d+)?)\s*%/);
    if (m) {
      mods.push({ prop: 'guardRateAddPct', mode: 'add', value: Number(m[1]), label: line });
      continue;
    }
    m = line.match(new RegExp(`^防御率\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
    if (m) {
      const op = verbToOp(m[2]);
      mods.push({ prop: 'guardRateAddPct', mode: 'add', value: op.sign * Number(m[1]), label: line });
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

    // 近接範囲 / 近接攻撃範囲（射程＋角度）
    m = line.match(new RegExp(`近接(?:攻撃)?範囲\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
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

    // エネルギー回復量（旧：効率/速度も互換受理）
    m = line.match(new RegExp(`エネルギー回復(?:量|効率|速度)\\s*(\\d+(?:\\.\\d+)?)\\s*%\\s*${VERB}`));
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

    // スターゲイザー（上級職クラスター）
    this.stargazers = [];
    this.stargazerMap = new Map();
    this.stargazerNodeToCluster = new Map();
    this.selectedStargazerId = null;
    this.getTotalStargazerPointsFn = () => 0;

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

  setStargazerPointsProvider(fn) {
    this.getTotalStargazerPointsFn = typeof fn === 'function' ? fn : () => 0;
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
    this._sanitizeAllocations(true);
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
    this._detectStargazers();
  }

  _detectRootNodes() {
    this.rootNodeIds.clear();
    const explicitStarts = this.tree.nodes.filter((n) => n.type === 'start');
    if (explicitStarts.length > 0) {
      explicitStarts.forEach((n) => this.rootNodeIds.add(n.id));
      return;
    }

    const smTri = ['SM-01', 'SM-02', 'SM-03'];
    if (smTri.every((id) => this.nodeMap.has(id))) {
      smTri.forEach((id) => this.rootNodeIds.add(id));
      return;
    }

    const sorted = this.tree.nodes
      .slice()
      .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    sorted.slice(0, 3).forEach((n) => this.rootNodeIds.add(n.id));
  }

  /**
   * ツリー外部のクラスター化されたスターゲイザー（上級職ツリー）を自動検出
   * ・JSON上で外部接続がスタート地点（SM-01/02/03）のみ、またはツリー外周(r>=1150)にあるクラスター
   */
  _detectStargazers() {
    this.stargazers = [];
    this.stargazerMap.clear();
    this.stargazerNodeToCluster.clear();

    const clusterMetaMap = new Map();
    for (const cl of this.tree.clusters) {
      if (cl && cl.id) clusterMetaMap.set(cl.id, cl);
    }

    const byCluster = new Map();
    for (const n of this.tree.nodes) {
      if (!n.clusterId) continue;
      if (!byCluster.has(n.clusterId)) byCluster.set(n.clusterId, []);
      byCluster.get(n.clusterId).push(n);
    }

    for (const [cid, list] of byCluster.entries()) {
      if (list.length === 0) continue;
      const clMeta = clusterMetaMap.get(cid) || { id: cid, name: cid, theme: 'gun_dodge', color: '#c084fc', memo: '' };
      const idSet = new Set(list.map((n) => n.id));
      const extIds = new Set();
      const entryNodeIds = new Set();
      for (const n of list) {
        for (const nb of this.adjacency.get(n.id) || []) {
          if (!idSet.has(nb)) {
            extIds.add(nb);
            if (this.rootNodeIds.has(nb)) entryNodeIds.add(n.id);
          }
        }
      }
      const extArr = Array.from(extIds);
      const directRoots = extArr.filter((id) => this.rootNodeIds.has(id));
      const avgDist = list.reduce((sum, n) => sum + Math.hypot(n.x, n.y), 0) / list.length;
      const onlyRootExts = extArr.every((id) => this.rootNodeIds.has(id));

      const isStargazer =
        Boolean(clMeta.isStargazer) ||
        (onlyRootExts && directRoots.length > 0) ||
        avgDist >= 1400;

      if (!isStargazer) continue;

      // テーマ・カラーはメンバーノードの多数決を優先
      const themeCount = new Map();
      for (const n of list) {
        if (n.theme) themeCount.set(n.theme, (themeCount.get(n.theme) || 0) + 1);
      }
      let dominantTheme = clMeta.theme || 'gun_dodge';
      let bestCount = -1;
      for (const [th, cnt] of themeCount.entries()) {
        if (cnt > bestCount) {
          bestCount = cnt;
          dominantTheme = th;
        }
      }
      const themeDef = SKILL_THEMES[dominantTheme] || SKILL_THEMES.gun_dodge;

      // 外部エッジがルート以外のノード（例：SM-07等）に接続されている場合、対応セクターの開始地点へ正規化接続
      let connectedRoots = directRoots.slice();
      if (connectedRoots.length === 0) {
        const themeRootMap = {
          gun_dodge: 'SM-01',
          melee_parry: 'SM-02',
          dot_sustain: 'SM-03',
        };
        let resolvedRoot = themeRootMap[dominantTheme];
        if (!resolvedRoot || !this.rootNodeIds.has(resolvedRoot)) {
          const cx0 = list.reduce((s, n) => s + n.x, 0) / list.length;
          const cy0 = list.reduce((s, n) => s + n.y, 0) / list.length;
          let bestR = null;
          let bestD = Infinity;
          for (const rId of this.rootNodeIds) {
            const rn = this.nodeMap.get(rId);
            if (!rn) continue;
            const dd = Math.hypot(rn.x - cx0, rn.y - cy0);
            if (dd < bestD) {
              bestD = dd;
              bestR = rId;
            }
          }
          resolvedRoot = bestR;
        }
        if (resolvedRoot) {
          connectedRoots = [resolvedRoot];
          // 外部ノードに接続していたクラスター内ノードを入口ノードとして扱い、ルートへ接続し直す
          for (const n of list) {
            let hadExt = false;
            for (const extId of extArr) {
              if (this.adjacency.get(n.id)?.has(extId)) {
                hadExt = true;
                this.adjacency.get(n.id).delete(extId);
                this.adjacency.get(extId)?.delete(n.id);
              }
            }
            if (hadExt) {
              entryNodeIds.add(n.id);
              this.adjacency.get(n.id)?.add(resolvedRoot);
              this.adjacency.get(resolvedRoot)?.add(n.id);
            }
          }
          // 描画用エッジもルート接続へ差し替え
          this.tree.edges = this.tree.edges.map((e) => {
            if (idSet.has(e.from) && extIds.has(e.to)) return { from: e.from, to: resolvedRoot };
            if (idSet.has(e.to) && extIds.has(e.from)) return { from: resolvedRoot, to: e.to };
            return e;
          });
        }
      }

      // BFSで各ノードの段数（入口=1, 派生=2...）を算出
      const tierMap = new Map();
      const q = [];
      for (const eid of entryNodeIds) {
        tierMap.set(eid, 1);
        q.push(eid);
      }
      while (q.length > 0) {
        const cur = q.shift();
        const curTier = tierMap.get(cur);
        for (const nb of this.adjacency.get(cur) || []) {
          if (idSet.has(nb) && !tierMap.has(nb)) {
            tierMap.set(nb, curTier + 1);
            q.push(nb);
          }
        }
      }
      for (const n of list) {
        if (!tierMap.has(n.id)) tierMap.set(n.id, 2);
      }

      // ツリー中央 (0, 0) 表示用の相対配置（半径138以内に収まるよう自動スケーリング）
      const cx = list.reduce((sum, n) => sum + n.x, 0) / list.length;
      const cy = list.reduce((sum, n) => sum + n.y, 0) / list.length;
      const maxR = Math.max(1, ...list.map((n) => Math.hypot(n.x - cx, n.y - cy)));
      const scale = Math.min(0.75, 138 / maxR);
      const centerPositions = new Map();
      for (const n of list) {
        centerPositions.set(n.id, {
          x: (n.x - cx) * scale,
          y: (n.y - cy) * scale,
        });
      }

      const sortedNodes = list.slice().sort((a, b) => {
        const ta = tierMap.get(a.id) || 99;
        const tb = tierMap.get(b.id) || 99;
        if (ta !== tb) return ta - tb;
        return a.id.localeCompare(b.id);
      });

      const sg = {
        id: cid,
        name: clMeta.name || cid,
        memo: clMeta.memo || '',
        theme: dominantTheme,
        color: themeDef.primary || clMeta.color || '#c084fc',
        connectedRoots,
        entryNodeIds: Array.from(entryNodeIds),
        nodeIds: sortedNodes.map((n) => n.id),
        nodeIdSet: idSet,
        nodes: sortedNodes,
        tierMap,
        centerPositions,
      };
      this.stargazers.push(sg);
      this.stargazerMap.set(cid, sg);
      for (const n of list) {
        this.stargazerNodeToCluster.set(n.id, cid);
      }
    }
  }

  _sanitizeAllocations(refundRemovedAsSp = false) {
    // 存在しないノードの除去
    for (const id of Array.from(this.allocatedIds)) {
      if (!this.nodeMap.has(id)) {
        this.allocatedIds.delete(id);
        if (refundRemovedAsSp) this.skillPoints += 1;
      }
    }

    // 開始地点の排他チェック（旧セーブで複数開始地点が取得されていた場合、最初の1つだけ残す）
    const allocRoots = Array.from(this.rootNodeIds).filter((id) => this.allocatedIds.has(id));
    if (allocRoots.length > 1) {
      for (let i = 1; i < allocRoots.length; i++) {
        this.allocatedIds.delete(allocRoots[i]);
        if (refundRemovedAsSp) this.skillPoints += 1;
      }
    }

    // 選択中スターゲイザーの整合性検証
    const selectedStart = this.getSelectedStartId();
    if (this.selectedStargazerId) {
      const sg = this.stargazerMap.get(this.selectedStargazerId);
      if (!sg || (selectedStart && !sg.connectedRoots.includes(selectedStart))) {
        this.selectedStargazerId = null;
      }
    }

    // 未選択・別スターゲイザーに属するノードを除去（旧セーブの旧中央ノードID衝突を防止）
    for (const id of Array.from(this.allocatedIds)) {
      const sgId = this.stargazerNodeToCluster.get(id);
      if (sgId && sgId !== this.selectedStargazerId) {
        this.allocatedIds.delete(id);
        if (refundRemovedAsSp) this.skillPoints += 1;
      }
    }
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.skillPoints === 'number' && Number.isFinite(saved.skillPoints)) {
        this.skillPoints = Math.max(0, Math.floor(saved.skillPoints));
      }
      if (typeof saved.selectedStargazerId === 'string' && this.stargazerMap.has(saved.selectedStargazerId)) {
        this.selectedStargazerId = saved.selectedStargazerId;
      } else {
        this.selectedStargazerId = null;
      }
      if (Array.isArray(saved.allocatedIds)) {
        this.allocatedIds.clear();
        for (const id of saved.allocatedIds) {
          if (typeof id === 'string' && id) this.allocatedIds.add(id);
        }
      }
      this._sanitizeAllocations(true);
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
        SAVE_KEY,
        JSON.stringify({
          skillPoints: this.skillPoints,
          allocatedIds: Array.from(this.allocatedIds),
          selectedStargazerId: this.selectedStargazerId,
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
    this._saveTimer = setTimeout(() => this._flushSave(), 200);
  }

  // ---- スターゲイザー＆排他スタート関連API ----
  isRoot(nodeId) {
    return this.rootNodeIds.has(nodeId);
  }

  getSelectedStartId() {
    for (const rId of this.rootNodeIds) {
      if (this.allocatedIds.has(rId)) return rId;
    }
    return null;
  }

  isExcludedStart(nodeId) {
    if (!this.rootNodeIds.has(nodeId)) return false;
    const selected = this.getSelectedStartId();
    return Boolean(selected && selected !== nodeId);
  }

  isStargazerNode(nodeId) {
    return this.stargazerNodeToCluster.has(nodeId);
  }

  getNodeStargazerId(nodeId) {
    return this.stargazerNodeToCluster.get(nodeId) || null;
  }

  isNodeVisible(nodeId) {
    const sgId = this.stargazerNodeToCluster.get(nodeId);
    if (!sgId) return true;
    return sgId === this.selectedStargazerId;
  }

  getVisibleNodes() {
    return this.tree.nodes.filter((n) => this.isNodeVisible(n.id));
  }

  getNodeDisplayPos(node) {
    if (!node) return { x: 0, y: 0 };
    const sgId = this.stargazerNodeToCluster.get(node.id);
    if (sgId && sgId === this.selectedStargazerId) {
      const sg = this.stargazerMap.get(sgId);
      const pos = sg?.centerPositions.get(node.id);
      if (pos) return pos;
    }
    return { x: node.x, y: node.y };
  }

  getStargazers() {
    return this.stargazers.slice();
  }

  getStargazerById(clusterId) {
    return clusterId ? this.stargazerMap.get(clusterId) || null : null;
  }

  getSelectableStargazers(startId = this.getSelectedStartId()) {
    if (!startId) return [];
    return this.stargazers.filter((sg) => sg.connectedRoots.includes(startId));
  }

  getTotalStargazerPoints() {
    return Math.max(0, Math.floor(Number(this.getTotalStargazerPointsFn()) || 0));
  }

  getAllocatedStargazerCount() {
    let count = 0;
    for (const id of this.allocatedIds) {
      if (this.stargazerNodeToCluster.has(id)) count += 1;
    }
    return count;
  }

  getAllocatedNormalCount() {
    let count = 0;
    for (const id of this.allocatedIds) {
      if (!this.stargazerNodeToCluster.has(id)) count += 1;
    }
    return count;
  }

  getAvailableStargazerPoints() {
    return Math.max(0, this.getTotalStargazerPoints() - this.getAllocatedStargazerCount());
  }

  shouldShowStargazerSelection() {
    return !this.selectedStargazerId && this.getAvailableStargazerPoints() > 0;
  }

  selectStargazer(clusterId) {
    const sg = this.stargazerMap.get(clusterId);
    if (!sg) return { ok: false, reason: 'not_found' };
    if (this.selectedStargazerId && this.getAllocatedStargazerCount() > 0) {
      return { ok: false, reason: 'already_selected' };
    }
    if (this.getAvailableStargazerPoints() <= 0) {
      return { ok: false, reason: 'no_sg_pt' };
    }
    const startId = this.getSelectedStartId();
    if (!startId || !sg.connectedRoots.includes(startId)) {
      return { ok: false, reason: 'start_mismatch' };
    }
    this.selectedStargazerId = clusterId;
    this._save();
    this._emitChange();
    return { ok: true, stargazer: sg };
  }

  clearStargazerSelection() {
    if (!this.selectedStargazerId) return { ok: false, reason: 'none' };
    if (this.getAllocatedStargazerCount() > 0) {
      return { ok: false, reason: 'has_allocated_nodes' };
    }
    this.selectedStargazerId = null;
    this._save();
    this._emitChange();
    return { ok: true };
  }

  isAllocated(nodeId) {
    return this.allocatedIds.has(nodeId);
  }

  isReachable(nodeId) {
    if (!this.nodeMap.has(nodeId) || this.allocatedIds.has(nodeId)) return false;

    const sgId = this.stargazerNodeToCluster.get(nodeId);
    if (sgId) {
      // スターゲイザーノードは選択中のスターゲイザーのみ取得可能
      if (sgId !== this.selectedStargazerId) return false;
      const neighbors = this.adjacency.get(nodeId);
      if (!neighbors) return false;
      for (const nb of neighbors) {
        if (this.allocatedIds.has(nb)) return true;
      }
      return false;
    }

    // 3つのスタート地点は排他（1つ取得したら他2つは取得不可）
    if (this.rootNodeIds.has(nodeId)) {
      return this.getSelectedStartId() === null;
    }

    const neighbors = this.adjacency.get(nodeId);
    if (!neighbors) return false;
    for (const nb of neighbors) {
      if (this.stargazerNodeToCluster.has(nb)) continue;
      if (this.allocatedIds.has(nb)) return true;
    }
    return false;
  }

  canAllocate(nodeId) {
    if (!this.isReachable(nodeId)) return false;
    if (this.stargazerNodeToCluster.has(nodeId)) {
      return this.getAvailableStargazerPoints() > 0;
    }
    return this.skillPoints > 0;
  }

  canDeallocate(nodeId) {
    if (!this.allocatedIds.has(nodeId)) return false;
    const remaining = new Set(this.allocatedIds);
    remaining.delete(nodeId);
    if (remaining.size === 0) return true;

    // スタート地点の解除：残っているのがスターゲイザーノードのみ（他の通常ノードが0個）なら一括解除を許可
    if (this.rootNodeIds.has(nodeId)) {
      let hasOtherNormal = false;
      for (const id of remaining) {
        if (!this.stargazerNodeToCluster.has(id)) {
          hasOtherNormal = true;
          break;
        }
      }
      if (!hasOtherNormal) return true;
    }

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

  /**
   * 現在のスタート地点から別のスタート地点（targetRootId）へリスペック乗り換えできるか判定
   * ・他に通常ノードがない場合、または残りの通常ノードがすべて targetRootId から連結維持できる場合に true
   */
  canRespecStartTo(targetRootId) {
    if (!this.rootNodeIds.has(targetRootId)) return false;
    const curStart = this.getSelectedStartId();
    if (!curStart || curStart === targetRootId) return false;

    const normalRemaining = new Set();
    for (const id of this.allocatedIds) {
      if (id === curStart) continue;
      if (this.stargazerNodeToCluster.has(id)) continue;
      normalRemaining.add(id);
    }
    if (normalRemaining.size === 0) return true;

    const queue = [targetRootId];
    const visited = new Set([targetRootId]);
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const nb of this.adjacency.get(curr) || []) {
        if (normalRemaining.has(nb) && !visited.has(nb)) {
          visited.add(nb);
          queue.push(nb);
        }
      }
    }
    return visited.size - 1 === normalRemaining.size;
  }

  /**
   * スタート地点を targetRootId へリスペック変更する
   * ・旧スタート地点を解除し targetRootId を取得（SP消費変動なし）
   * ・旧スタート地点専用スターゲイザーが選択/取得されていれば自動解除＆SG Pt返却
   */
  respecStartTo(targetRootId) {
    if (!this.canRespecStartTo(targetRootId)) {
      return { ok: false, reason: 'breaks_connectivity' };
    }
    const curStart = this.getSelectedStartId();
    this.allocatedIds.delete(curStart);
    this.allocatedIds.add(targetRootId);

    let clearedStargazer = false;
    let refundedSg = 0;
    if (this.selectedStargazerId) {
      const sg = this.stargazerMap.get(this.selectedStargazerId);
      if (!sg || !sg.connectedRoots.includes(targetRootId)) {
        for (const id of Array.from(this.allocatedIds)) {
          if (this.stargazerNodeToCluster.has(id)) {
            this.allocatedIds.delete(id);
            refundedSg += 1;
          }
        }
        this.selectedStargazerId = null;
        clearedStargazer = true;
      }
    }
    this._save();
    this._emitChange();
    return { ok: true, fromRoot: curStart, toRoot: targetRootId, clearedStargazer, refundedSg };
  }

  allocate(nodeId) {
    if (this.isExcludedStart(nodeId)) {
      return { ok: false, reason: 'exclusive_start' };
    }
    const isSg = this.stargazerNodeToCluster.has(nodeId);
    if (!this.canAllocate(nodeId)) {
      if (this.isReachable(nodeId)) {
        return { ok: false, reason: isSg ? 'no_sg_pt' : 'no_sp' };
      }
      return { ok: false, reason: 'locked' };
    }
    this.allocatedIds.add(nodeId);
    if (!isSg) {
      this.skillPoints -= 1;
    }
    this._save();
    this._emitChange();
    return { ok: true, isStargazer: isSg };
  }

  deallocate(nodeId) {
    if (!this.allocatedIds.has(nodeId)) return { ok: false, reason: 'not_allocated' };
    if (!this.canDeallocate(nodeId)) return { ok: false, reason: 'breaks_connectivity' };
    const isSg = this.stargazerNodeToCluster.has(nodeId);
    this.allocatedIds.delete(nodeId);
    if (!isSg) {
      this.skillPoints += 1;
    }
    let refundedSg = 0;
    // 開始地点自体を解除した場合、スターゲイザーノード＆選択もまとめて解除して整合性を保つ
    if (this.rootNodeIds.has(nodeId) && this.getSelectedStartId() === null) {
      for (const id of Array.from(this.allocatedIds)) {
        if (this.stargazerNodeToCluster.has(id)) {
          this.allocatedIds.delete(id);
          refundedSg += 1;
        }
      }
      this.selectedStargazerId = null;
    }
    this._save();
    this._emitChange();
    return { ok: true, isStargazer: isSg, refundedSg };
  }

  resetAllAllocations() {
    const refundedSp = this.getAllocatedNormalCount();
    const refundedSg = this.getAllocatedStargazerCount();
    if (refundedSp === 0 && refundedSg === 0 && !this.selectedStargazerId) return 0;
    this.allocatedIds.clear();
    this.skillPoints += refundedSp;
    this.selectedStargazerId = null;
    this._save();
    this._emitChange();
    return refundedSp + refundedSg;
  }

  /**
   * ロードアウトからスキルツリー取得状態を一括復元する
   * ・現在所持SP＋現在取得済み通常ノード数の合計を通常ノード上限、総SG Ptをスターゲイザー上限として復元
   */
  applySavedAllocation(savedNodeIds, savedStargazerId = null) {
    if (!Array.isArray(savedNodeIds)) return { ok: false, applied: 0 };
    const totalNormalBudget = this.skillPoints + this.getAllocatedNormalCount();
    const totalSgBudget = this.getTotalStargazerPoints();
    const validIds = savedNodeIds.filter((id) => this.nodeMap.has(id));
    const uniqueIds = Array.from(new Set(validIds));

    this.allocatedIds.clear();
    this.skillPoints = totalNormalBudget;
    this.selectedStargazerId = null;

    // 開始地点は排他なので最初の1つのみ採用
    const targetSet = new Set(uniqueIds);
    let chosenRoot = null;
    for (const id of uniqueIds) {
      if (this.rootNodeIds.has(id)) {
        chosenRoot = id;
        break;
      }
    }
    if (!chosenRoot) {
      for (const rId of this.rootNodeIds) {
        if (targetSet.has(rId)) {
          chosenRoot = rId;
          break;
        }
      }
    }

    // スターゲイザー復元（指定がなければ保存ノード内のスターゲイザーから推測）
    let targetSgId = savedStargazerId && this.stargazerMap.has(savedStargazerId) ? savedStargazerId : null;
    if (!targetSgId) {
      for (const id of uniqueIds) {
        const cid = this.stargazerNodeToCluster.get(id);
        if (cid) {
          targetSgId = cid;
          break;
        }
      }
    }
    if (targetSgId && chosenRoot) {
      const sg = this.stargazerMap.get(targetSgId);
      if (sg && sg.connectedRoots.includes(chosenRoot)) {
        this.selectedStargazerId = targetSgId;
      }
    }

    let applied = 0;
    if (chosenRoot && this.skillPoints > 0) {
      // 1. 通常ノードを開始ノードから幅優先復元（他スタート地点とスターゲイザーノードを除外）
      const queue = [chosenRoot];
      const visited = new Set([chosenRoot]);
      while (queue.length > 0 && this.skillPoints > 0) {
        const curr = queue.shift();
        this.allocatedIds.add(curr);
        this.skillPoints -= 1;
        applied += 1;
        for (const nb of this.adjacency.get(curr) || []) {
          if (this.rootNodeIds.has(nb) && nb !== chosenRoot) continue;
          if (this.stargazerNodeToCluster.has(nb)) continue;
          if (targetSet.has(nb) && !visited.has(nb)) {
            visited.add(nb);
            queue.push(nb);
          }
        }
      }

      // 2. スターゲイザーノードを開始ノード接続から幅優先復元
      if (this.selectedStargazerId && totalSgBudget > 0) {
        let sgSpent = 0;
        const sgQueue = [];
        const sgVisited = new Set();
        for (const nb of this.adjacency.get(chosenRoot) || []) {
          if (this.stargazerNodeToCluster.get(nb) === this.selectedStargazerId && targetSet.has(nb)) {
            sgQueue.push(nb);
            sgVisited.add(nb);
          }
        }
        while (sgQueue.length > 0 && sgSpent < totalSgBudget) {
          const curr = sgQueue.shift();
          this.allocatedIds.add(curr);
          sgSpent += 1;
          applied += 1;
          for (const nb of this.adjacency.get(curr) || []) {
            if (
              this.stargazerNodeToCluster.get(nb) === this.selectedStargazerId &&
              targetSet.has(nb) &&
              !sgVisited.has(nb)
            ) {
              sgVisited.add(nb);
              sgQueue.push(nb);
            }
          }
        }
      }
    }

    this._save();
    this._emitChange();
    return { ok: true, applied, requested: uniqueIds.length };
  }

  /**
   * テストモード用：SP/SG制限を無視して、指定ルートから関連クラスター・キーストーンを最短経路で接続全取得し、
   * 指定スターゲイザーの全ノードも一括取得する
   */
  applyTestBuildPreset(rootId, targetClusterIds = [], targetExtraNodeIds = [], excludeNodeIds = [], stargazerId = null) {
    const startRoot = this.nodeMap.has(rootId) ? rootId : Array.from(this.rootNodeIds)[0];
    if (!startRoot) return { ok: false, applied: 0 };

    // 既存SPを壊さないよう、元の所持SP総量を保持（マイナスにしない）
    const preservedSp = Math.max(0, this.skillPoints);
    const excludeSet = new Set(excludeNodeIds || []);
    const clusterSet = new Set(targetClusterIds || []);

    const desired = new Set([startRoot]);
    for (const n of this.tree.nodes) {
      if (this.stargazerNodeToCluster.has(n.id)) continue;
      if (excludeSet.has(n.id)) continue;
      if (n.clusterId && clusterSet.has(n.clusterId)) {
        desired.add(n.id);
      }
    }
    for (const nid of targetExtraNodeIds || []) {
      if (this.nodeMap.has(nid) && !this.stargazerNodeToCluster.has(nid) && !excludeSet.has(nid)) {
        desired.add(nid);
      }
    }

    // BFSで startRoot から各通常ノードへの最短経路親マップを構築（別ルート・除外ノード・SGは原則迂回）
    const parent = new Map();
    parent.set(startRoot, null);
    const queue = [startRoot];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nb of this.adjacency.get(cur) || []) {
        if (parent.has(nb)) continue;
        if (this.stargazerNodeToCluster.has(nb)) continue;
        if (this.rootNodeIds.has(nb) && nb !== startRoot) continue;
        if (excludeSet.has(nb)) continue;
        parent.set(nb, cur);
        queue.push(nb);
      }
    }

    this.allocatedIds.clear();
    this.allocatedIds.add(startRoot);
    for (const tid of desired) {
      if (!parent.has(tid)) continue;
      let cur = tid;
      while (cur !== null && cur !== undefined) {
        this.allocatedIds.add(cur);
        cur = parent.get(cur);
      }
    }

    // 指定スターゲイザーの全ノードを取得
    this.selectedStargazerId = null;
    if (stargazerId && this.stargazerMap.has(stargazerId)) {
      this.selectedStargazerId = stargazerId;
      const sg = this.stargazerMap.get(stargazerId);
      for (const n of sg.nodes || []) {
        this.allocatedIds.add(n.id);
      }
    }

    this.skillPoints = preservedSp;
    this._save();
    this._emitChange();
    return { ok: true, applied: this.allocatedIds.size, stargazerId: this.selectedStargazerId };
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
    this.selectedStargazerId = null;
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    this._emitChange();
  }

  allocateAllDescribedNodes() {
    const startId = this.getSelectedStartId() || Array.from(this.rootNodeIds)[0];
    if (!startId) return 0;

    const targets = this.tree.nodes.filter(
      (n) => !this.stargazerNodeToCluster.has(n.id) && !(this.rootNodeIds.has(n.id) && n.id !== startId) && getNodeParsedModifiers(n).length > 0
    );
    if (targets.length === 0) return 0;

    const parent = new Map();
    const queue = [startId];
    parent.set(startId, null);
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const nb of this.adjacency.get(curr) || []) {
        if (this.stargazerNodeToCluster.has(nb)) continue;
        if (this.rootNodeIds.has(nb) && nb !== startId) continue;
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

  computeStats(overrideAllocatedSet = null, overrideStargazerId = undefined) {
    const allocSet = overrideAllocatedSet || this.allocatedIds;
    const stats = createEmptySkillStats();
    stats.allocatedCount = allocSet.size;
    stats.selectedStargazerId =
      overrideStargazerId !== undefined ? overrideStargazerId : this.selectedStargazerId || null;

    for (const id of allocSet) {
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
          } else if (mod.special === 'chargeSyncKeystone') {
            stats.chargeSyncKeystone = true;
            // 共鳴で他種チャージを獲得した際も基礎効果が正しく働くよう最低基礎値を確保
            stats.masterChargeBreakMorePct = Math.max(stats.masterChargeBreakMorePct, 5);
            stats.masterChargePostureMorePct = Math.max(stats.masterChargePostureMorePct, 5);
            stats.championChargeSpeedMorePct = Math.max(stats.championChargeSpeedMorePct, 5);
            stats.championChargeAreaMorePct = Math.max(stats.championChargeAreaMorePct, 5);
            stats.ironChargeRecoveryMorePct = Math.max(stats.ironChargeRecoveryMorePct, 5);
            stats.ironChargeDrPct = Math.max(stats.ironChargeDrPct, 2);
          } else if (mod.special === 'evadeGrantsMasterCharge') {
            stats.evadeGrantsMasterCharge = true;
            stats.masterChargeBreakMorePct = Math.max(stats.masterChargeBreakMorePct, 5);
            stats.masterChargePostureMorePct = Math.max(stats.masterChargePostureMorePct, 5);
          } else if (mod.special === 'guardGrantsIronCharge') {
            stats.guardGrantsIronCharge = true;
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

    // CL-62-02: 最大ライフに対する増減が、指定割合（100%）ですべてのダメージにも影響
    if (stats.maxHpToAllDamageRatioPct > 0) {
      const ratio = stats.maxHpToAllDamageRatioPct / 100;
      if (stats.maxHp.inc !== 0) {
        applyToBucket(stats.allDamage, 'inc', stats.maxHp.inc * ratio);
      }
      if (Math.abs(stats.maxHp.more - 1) > 0.0001) {
        const moreDeltaPct = (stats.maxHp.more - 1) * 100 * ratio;
        applyToBucket(stats.allDamage, 'more', moreDeltaPct);
      }
    }

    // CL-77-05: 回避クールダウン効率に対する増減が、指定割合（50%）で最大ライフにも影響
    if (stats.dodgeCdToMaxHpRatioPct > 0) {
      const ratio = stats.dodgeCdToMaxHpRatioPct / 100;
      if (stats.dodgeCooldownEff.inc !== 0) {
        applyToBucket(stats.maxHp, 'inc', stats.dodgeCooldownEff.inc * ratio);
      }
      if (Math.abs(stats.dodgeCooldownEff.more - 1) > 0.0001) {
        const moreDeltaPct = (stats.dodgeCooldownEff.more - 1) * 100 * ratio;
        applyToBucket(stats.maxHp, 'more', moreDeltaPct);
      }
    }

    // SM-227: 移動速度に対する増減が、指定割合（50%）ですべての攻撃速度にも影響（incのみ反映し疾風等の二重暴走を防止）
    if (stats.moveSpeedToAttackSpeedRatioPct > 0) {
      const ratio = stats.moveSpeedToAttackSpeedRatioPct / 100;
      if (stats.moveSpeed.inc !== 0) {
        applyToBucket(stats.allAttackSpeed, 'inc', stats.moveSpeed.inc * ratio);
      }
    }

    // SM-245: 最大エネルギーに対する増減が、指定割合（100%）でリロード速度にも影響
    if (stats.maxEnergyToReloadRatioPct > 0) {
      const ratio = stats.maxEnergyToReloadRatioPct / 100;
      if (stats.maxEnergy.inc !== 0) {
        applyToBucket(stats.reloadSpeed, 'inc', stats.maxEnergy.inc * ratio);
      }
      if (Math.abs(stats.maxEnergy.more - 1) > 0.0001) {
        const moreDeltaPct = (stats.maxEnergy.more - 1) * 100 * ratio;
        applyToBucket(stats.reloadSpeed, 'more', moreDeltaPct);
      }
    }

    return stats;
  }

  getActiveSummaryLines(stats = this.computeStats(), levelHpBonus = 0) {
    const tr = NS.tr || ((ja) => ja);
    const lines = [];
    const pushIf = (cond, label, value, accent = 'cyan') => {
      if (cond) lines.push({ label, value, accent });
    };
    const fmtBucket = (b) => {
      const parts = [];
      if (b.flat !== 0) parts.push(`${b.flat > 0 ? '+' : ''}${b.flat}`);
      if (b.inc !== 0) parts.push(`${b.inc > 0 ? '+' : ''}${b.inc}% ${tr('加算', 'inc')}`);
      if (Math.abs(b.more - 1) > 0.0001) parts.push(`x${b.more.toFixed(2)} ${tr('乗算', 'more')}`);
      return parts.join(' / ');
    };
    const hasBucket = (b) => b && (b.flat !== 0 || b.inc !== 0 || Math.abs(b.more - 1) > 0.0001);

    // 3能力値サマリー
    const { calc, drive, circ } = stats.attributes;
    pushIf(
      calc > 0,
      tr('演算 (右上)', 'Calculation (Top-Right)'),
      tr('{0} (回避クールダウン効率+{1}% / 全攻撃速度+{2}%)', '{0} (Dodge CD Eff +{1}% / All Atk Spd +{2}%)', [calc, Math.floor(calc / 5), Math.floor(calc / 10)]),
      'cyan'
    );
    pushIf(
      drive > 0,
      tr('駆動 (下)', 'Drive (Bottom)'),
      tr('{0} (最大エネルギー+{1} / エネルギー回復量+{2}%)', '{0} (Max Energy +{1} / EN Regen +{2}%)', [drive, Math.floor(drive / 5) * 5, Math.floor(drive / 10)]),
      'amber'
    );
    pushIf(
      circ > 0,
      tr('循環 (左上)', 'Circulation (Top-Left)'),
      tr('{0} (最大ライフ+{1} / 体幹ダメージ+{2}%)', '{0} (Max Life +{1} / Posture Dmg +{2}%)', [circ, Math.floor(circ / 5) * 5, Math.floor(circ / 10)]),
      'green'
    );

    const baseHp = (NS.PLAYER_CONFIG ? NS.PLAYER_CONFIG.maxHp : 100) + levelHpBonus;
    const effHp = Math.round(evalBucket(baseHp, stats.maxHp, 1));
    pushIf(hasBucket(stats.maxHp) || levelHpBonus > 0, tr('最大ライフ', 'Max Life'), `${effHp} (${fmtBucket(stats.maxHp) || tr('Lv補正', 'Lv Bonus')})`, 'green');

    const baseEn = NS.PLAYER_CONFIG ? NS.PLAYER_CONFIG.maxEnergy : 100;
    const effEn = stats.bloodMagic ? 0 : Math.round(evalBucket(baseEn, stats.maxEnergy, 0));
    pushIf(hasBucket(stats.maxEnergy) || stats.bloodMagic, tr('最大エネルギー', 'Max Energy'), stats.bloodMagic ? tr('0 (ライフ消費)', '0 (Spends Life)') : `${effEn} (${fmtBucket(stats.maxEnergy)})`, 'cyan');

    pushIf(hasBucket(stats.energyRegen), tr('エネルギー回復量', 'Energy Regen'), fmtBucket(stats.energyRegen), 'cyan');
    pushIf(stats.energyRegenPctPerSec > 0, tr('エネルギー自動回復', 'Energy Auto-Regen'), tr('毎秒 +{0}%', '+{0}%/s', [stats.energyRegenPctPerSec]), 'cyan');
    pushIf(hasBucket(stats.energyCost), tr('全エネルギー消費', 'All Energy Cost'), fmtBucket(stats.energyCost), 'cyan');
    pushIf(stats.freeEnergyChancePct > 0, tr('エネルギー無消費確率', 'Free Energy Chance'), `${stats.freeEnergyChancePct}%`, 'cyan');

    pushIf(hasBucket(stats.allDamage), tr('すべてのダメージ', 'All Damage'), fmtBucket(stats.allDamage), 'amber');
    pushIf(hasBucket(stats.allAttackSpeed), tr('すべての攻撃速度', 'All Attack Speed'), fmtBucket(stats.allAttackSpeed), 'cyan');
    pushIf(hasBucket(stats.allAttackArea), tr('すべての攻撃範囲', 'All Attack Area'), fmtBucket(stats.allAttackArea), 'cyan');
    pushIf(hasBucket(stats.moveSpeed), tr('移動速度', 'Move Speed'), fmtBucket(stats.moveSpeed), 'cyan');

    pushIf(hasBucket(stats.meleeDamage), tr('近接ダメージ', 'Melee Damage'), fmtBucket(stats.meleeDamage), 'amber');
    pushIf(hasBucket(stats.gunDamage), tr('機銃ダメージ (全般)', 'Auto Gun Damage'), fmtBucket(stats.gunDamage), 'cyan');
    pushIf(hasBucket(stats.rifleDamage), tr('ライフルダメージ', 'Rifle Damage'), fmtBucket(stats.rifleDamage), 'cyan');
    pushIf(hasBucket(stats.missileDamage), tr('ミサイルダメージ', 'Missile Damage'), fmtBucket(stats.missileDamage), 'amber');
    pushIf(hasBucket(stats.pulseDamage), tr('パルスダメージ', 'Pulse Damage'), fmtBucket(stats.pulseDamage), 'cyan');
    pushIf(hasBucket(stats.gunAttackSpeed), tr('機銃攻撃速度', 'Auto Gun Attack Speed'), fmtBucket(stats.gunAttackSpeed), 'cyan');
    pushIf(hasBucket(stats.gunRange), tr('機銃射程', 'Auto Gun Range'), fmtBucket(stats.gunRange), 'cyan');
    pushIf(hasBucket(stats.gunArea), tr('機銃攻撃範囲', 'Auto Gun Area'), fmtBucket(stats.gunArea), 'cyan');
    pushIf(hasBucket(stats.pulseArea), tr('パルス攻撃範囲', 'Pulse Area'), fmtBucket(stats.pulseArea), 'cyan');
    pushIf(hasBucket(stats.allProjectileSpeed), tr('すべての弾速', 'All Projectile Speed'), fmtBucket(stats.allProjectileSpeed), 'cyan');
    pushIf(hasBucket(stats.rifleBulletSpeed), tr('ライフル弾速', 'Rifle Projectile Speed'), fmtBucket(stats.rifleBulletSpeed), 'cyan');
    pushIf(hasBucket(stats.missileHoming), tr('ミサイル誘導性能', 'Missile Homing'), fmtBucket(stats.missileHoming), 'amber');
    pushIf(hasBucket(stats.magazineSize), tr('マガジンサイズ', 'Magazine Size'), fmtBucket(stats.magazineSize), 'cyan');
    pushIf(hasBucket(stats.reloadSpeed), tr('リロード速度', 'Reload Speed'), fmtBucket(stats.reloadSpeed), 'cyan');
    pushIf(stats.freeAmmoChancePct > 0, tr('弾丸無消費確率', 'No Ammo Consumption Chance'), `${stats.freeAmmoChancePct}%`, 'cyan');
    pushIf(stats.instantReloadChancePct > 0, tr('即時リロード確率', 'Instant Reload Chance'), `${stats.instantReloadChancePct}%`, 'cyan');
    pushIf(stats.ammoOnMeleePct > 0, tr('近接時弾丸生成', 'Ammo Gen on Melee'), tr('最大マガジンの {0}%', '{0}% of Max Mag', [stats.ammoOnMeleePct]), 'cyan');
    pushIf(stats.ammoOnParryPct > 0, tr('パリィ時弾丸生成', 'Ammo Gen on Parry'), tr('最大マガジンの {0}%', '{0}% of Max Mag', [stats.ammoOnParryPct]), 'cyan');
    pushIf(stats.ammoOnDodgeEvadePct > 0, tr('回避時弾丸生成', 'Ammo Gen on Evade'), tr('最大マガジンの {0}%', '{0}% of Max Mag', [stats.ammoOnDodgeEvadePct]), 'cyan');
    pushIf(stats.gunExtraProjectileChancePct > 0, tr('機銃追加弾確率', 'Extra Gun Projectile Chance'), `${stats.gunExtraProjectileChancePct}%`, 'cyan');
    pushIf(stats.pulseEchoChancePct > 0, tr('パルス再発生確率', 'Pulse Echo Chance'), `${stats.pulseEchoChancePct}%`, 'cyan');

    pushIf(hasBucket(stats.meleeSpeed), tr('近接攻撃速度', 'Melee Attack Speed'), fmtBucket(stats.meleeSpeed), 'amber');
    pushIf(hasBucket(stats.meleeRange), tr('近接攻撃射程', 'Melee Range'), fmtBucket(stats.meleeRange), 'amber');
    pushIf(hasBucket(stats.meleeArc), tr('近接攻撃角度', 'Melee Arc'), fmtBucket(stats.meleeArc), 'amber');
    pushIf(hasBucket(stats.meleeEnergyCost), tr('近接エネルギー消費', 'Melee Energy Cost'), fmtBucket(stats.meleeEnergyCost), 'amber');
    pushIf(stats.meleeFreeEnergyChancePct > 0, tr('近接エネルギー無消費確率', 'Free Melee Energy Chance'), `${stats.meleeFreeEnergyChancePct}%`, 'amber');
    pushIf(stats.meleeDoubleChancePct > 0, tr('近接ダメージ2倍確率', 'Double Melee Damage Chance'), `${stats.meleeDoubleChancePct}%`, 'gold');
    pushIf(stats.meleeLeechPct > 0, tr('近接ライフ吸収', 'Melee Life Leech'), `${stats.meleeLeechPct}%`, 'green');

    // 回避系
    pushIf(hasBucket(stats.dodgeCooldownEff), tr('回避クールダウン効率', 'Dodge Cooldown Recovery'), fmtBucket(stats.dodgeCooldownEff), 'cyan');
    pushIf(hasBucket(stats.dodgeInvuln), tr('回避無敵時間', 'Dodge Invulnerability'), fmtBucket(stats.dodgeInvuln), 'cyan');
    pushIf(hasBucket(stats.dodgeDistance), tr('回避距離', 'Dodge Distance'), fmtBucket(stats.dodgeDistance), 'cyan');
    pushIf(hasBucket(stats.dodgeCost), tr('回避エネルギー消費', 'Dodge Energy Cost'), fmtBucket(stats.dodgeCost), 'cyan');

    // ダメージタイプ別枠
    for (const [key, info] of Object.entries(DAMAGE_TYPES)) {
      const dtLbl = NS.i18n ? NS.i18n.getDamageTypeLabel(key, info.label) : info.label;
      pushIf(hasBucket(stats.damageTypes[key]), tr('{0}ダメージ', '{0} Damage', [dtLbl]), fmtBucket(stats.damageTypes[key]), 'amber');
    }

    pushIf(hasBucket(stats.reflectedBulletDamage), tr('反射弾ダメージ', 'Reflected Bullet Damage'), fmtBucket(stats.reflectedBulletDamage), 'cyan');
    pushIf(hasBucket(stats.detonatedMissileDamage), tr('誘爆ミサイルダメージ', 'Detonated Missile Damage'), fmtBucket(stats.detonatedMissileDamage), 'amber');

    pushIf(hasBucket(stats.shieldArc) || stats.fullCircleShield, tr('シールド角度', 'Shield Arc'), stats.fullCircleShield ? tr('360° (全方向)', '360° (Omnidirectional)') : fmtBucket(stats.shieldArc), 'cyan');
    const effShieldDia = evalBucket(62, stats.shieldDiameter, 40);
    pushIf(hasBucket(stats.shieldDiameter), tr('シールド直径', 'Shield Diameter'), `${Math.round(effShieldDia)}px (${fmtBucket(stats.shieldDiameter)})`, 'cyan');
    const maxGuardCap = Math.min(95, 75 + (stats.maxGuardRateBonusPct || 0));
    const effGuardRate = Math.min(maxGuardCap, Math.max(0, 50 + (stats.guardRateAddPct || 0)));
    pushIf(
      stats.guardRateAddPct !== 0 || stats.maxGuardRateBonusPct > 0,
      tr('防御率 (加算・上限{0}%)', 'Guard Rate (Cap {0}%)', [maxGuardCap]),
      tr('{0}% (基礎50% {1}{2}%)', '{0}% (Base 50% {1}{2}%)', [effGuardRate.toFixed(0), stats.guardRateAddPct >= 0 ? '+' : '', stats.guardRateAddPct]),
      'cyan'
    );
    pushIf(hasBucket(stats.guardEnergyCost), tr('防御時エネルギー消費', 'Guard Energy Cost'), fmtBucket(stats.guardEnergyCost), 'cyan');
    pushIf(hasBucket(stats.parryWindow), tr('パリィ受付時間', 'Parry Window'), fmtBucket(stats.parryWindow), 'cyan');
    pushIf(hasBucket(stats.parryCooldownEff), tr('パリィクールダウン効率', 'Parry Cooldown Recovery'), fmtBucket(stats.parryCooldownEff), 'cyan');
    pushIf(stats.parryEnergyRestorePct > 0, tr('パリィ時エネルギー回復', 'Energy Restore on Parry'), `+${stats.parryEnergyRestorePct}%`, 'cyan');
    pushIf(stats.parryPostureRatioDmgPct > 0, tr('パリィ時現在体幹→体幹ダメージ', 'Parry Current Posture % Dmg'), `${stats.parryPostureRatioDmgPct}%`, 'gold');

    pushIf(hasBucket(stats.postureDamage), tr('体幹ダメージ (全般)', 'Posture Damage'), fmtBucket(stats.postureDamage), 'amber');
    pushIf(hasBucket(stats.parryPostureDamage), tr('パリィ時体幹ダメージ', 'Parry Posture Damage'), fmtBucket(stats.parryPostureDamage), 'amber');

    const baseBreakMult = NS.ENEMY_CONFIG ? NS.ENEMY_CONFIG.breakDamageMultiplier : 2.75;
    const effBreak = calculateBreakMultiplier(stats, baseBreakMult, 0, false);
    const effMeleeBreak = calculateBreakMultiplier(stats, baseBreakMult, 0, true);
    pushIf(hasBucket(stats.breakDamageMult), tr('対ブレイク倍率 (全般)', 'Break Damage Multiplier'), `x${effBreak.toFixed(2)} (${fmtBucket(stats.breakDamageMult)})`, 'gold');
    pushIf(hasBucket(stats.meleeBreakDamageMult), tr('近接対ブレイク倍率', 'Melee Break Multiplier'), `x${effMeleeBreak.toFixed(2)} (${fmtBucket(stats.meleeBreakDamageMult)})`, 'gold');
    pushIf(hasBucket(stats.enemyBreakDuration), tr('敵ブレイク時間', 'Enemy Break Duration'), fmtBucket(stats.enemyBreakDuration), 'gold');
    pushIf(stats.breakExecuteThresholdPct > 0, tr('ブレイク即死ライン', 'Break Execute Threshold'), tr('ライフ {0}%以下', '≤ {0}% Life', [stats.breakExecuteThresholdPct]), 'danger');
    pushIf(stats.breakEnergyRegenPct > 0, tr('ブレイク時エネルギー回復(1秒)', 'Energy Regen on Break (1s)'), `${stats.breakEnergyRegenPct}%`, 'cyan');

    // ダメージ軽減（加算・上限75%＋最大値ボーナス）＆回復・熱武器系
    const drCap = Math.min(90, 75 + (stats.maxDmgReductionBonusPct || 0));
    pushIf(
      stats.dmgReductionPct > 0 || stats.maxDmgReductionBonusPct > 0,
      tr('ダメージ軽減 (加算)', 'Damage Reduction'),
      tr('+{0}% (上限 {1}%)', '+{0}% (Cap {1}%)', [stats.dmgReductionPct, drCap]),
      'green'
    );
    pushIf(stats.hitDmgReductionPct > 0, tr('ヒットダメージ軽減', 'Hit Damage Reduction'), `+${stats.hitDmgReductionPct}%`, 'green');
    pushIf(stats.dotDmgReductionPct > 0, tr('継続ダメージ軽減', 'DoT Damage Reduction'), `+${stats.dotDmgReductionPct}%`, 'green');
    pushIf(stats.highEnergyDmgReductionPct > 0, tr('エネルギー50%以上時軽減', 'DR at ≥50% Energy'), `+${stats.highEnergyDmgReductionPct}%`, 'green');
    pushIf(stats.hitProcDrChancePct > 0, tr('被弾時追加軽減', 'On-Hit Bonus DR'), tr('{0}%で +{1}%', '{0}% chance for +{1}%', [stats.hitProcDrChancePct, stats.hitProcDrBonusPct]), 'green');
    pushIf(hasBucket(stats.damageTaken), tr('すべての被ダメージ', 'All Damage Taken'), fmtBucket(stats.damageTaken), 'amber');
    pushIf(stats.lifeRegenPctPerSec > 0, tr('ライフ自動回復', 'Life Regeneration'), tr('毎秒 +{0}%', '+{0}%/s', [stats.lifeRegenPctPerSec]), 'green');
    pushIf(stats.recentHitRegenPctPerSec > 0, tr('被弾後自動回復', 'Post-Hit Life Regen'), tr('{0}秒間 毎秒+{1}%', '+{1}%/s for {0}s', [stats.recentHitRegenDuration, stats.recentHitRegenPctPerSec]), 'green');
    pushIf(hasBucket(stats.lifeRecovery), tr('ライフ回復量', 'Life Recovery'), fmtBucket(stats.lifeRecovery), 'green');
    pushIf(hasBucket(stats.repairHealAmount) || stats.repairMaxUsesAdd > 0 || stats.repairOnKillChancePct > 0, tr('リペア強化', 'Repair Upgrades'),
      [
        hasBucket(stats.repairHealAmount) ? `${tr('回復量', 'Heal')} ${fmtBucket(stats.repairHealAmount)}` : null,
        stats.repairMaxUsesAdd > 0 ? `${tr('回数', 'Charges')} +${stats.repairMaxUsesAdd}` : null,
        stats.repairOnKillChancePct > 0 ? tr('撃破時{0}%回復', '{0}% restore on kill', [stats.repairOnKillChancePct]) : null,
      ].filter(Boolean).join(' / '),
      'green'
    );
    pushIf(stats.energyCostToLifePct > 0, tr('消費エネルギー→ライフ肩代わり', 'Energy Cost Paid as Life'), `${stats.energyCostToLifePct}%`, 'danger');
    pushIf(stats.ailmentAvoidChancePct > 0, tr('状態異常回避確率', 'Ailment Avoidance'), `+${stats.ailmentAvoidChancePct}%`, 'cyan');
    pushIf(stats.ailmentThresholdIncPct > 0, tr('状態異常閾値', 'Ailment Threshold'), `+${stats.ailmentThresholdIncPct}%`, 'cyan');
    pushIf(hasBucket(stats.heatEnergyCost), tr('熱武器エネルギー消費', 'Heat Weapon Energy Cost'), fmtBucket(stats.heatEnergyCost), 'amber');
    pushIf(hasBucket(stats.heatArea), tr('熱武器攻撃範囲', 'Heat Weapon Area'), fmtBucket(stats.heatArea), 'amber');
    pushIf(stats.heatDecayBonusSec > 0, tr('熱ダメージ効果時間', 'Thermal Damage Duration'), tr('+{0}秒', '+{0}s', [stats.heatDecayBonusSec]), 'amber');
    pushIf(hasBucket(stats.heatSpeed), tr('熱ダメージ加速', 'Thermal Damage Acceleration'), fmtBucket(stats.heatSpeed), 'amber');
    pushIf(stats.heatDealsPosture, tr('熱ダメージ体幹付与', 'Thermal Deals Posture'), tr('有効', 'Active'), 'gold');

    // 状態異常系
    const traumaEff = Math.round(50 * evalBucket(1, stats.traumaEffect, 0.2));
    const traumaDur = evalBucket(4.0, stats.traumaDuration, 0.5).toFixed(1);
    pushIf(
      stats.traumaChancePct > 0 || hasBucket(stats.traumaDuration) || hasBucket(stats.traumaEffect),
      tr('外傷 (物理)', 'Trauma (Physical)'),
      tr('確率 {0}% / {1}秒 / ライフ被ダメージ{2}%上昇', '{0}% chance / {1}s / {2}% more Life dmg taken', [5 + stats.traumaChancePct, traumaDur, traumaEff]),
      'amber'
    );
    const magnetEff = Math.round(50 * evalBucket(1, stats.magnetEffect, 0.2));
    const magnetDur = evalBucket(4.0, stats.magnetDuration, 0.5).toFixed(1);
    pushIf(
      stats.magnetChancePct > 0 || hasBucket(stats.magnetDuration) || hasBucket(stats.magnetEffect),
      tr('帯磁 (電磁)', 'Magnetized (EM)'),
      tr('確率 {0}% / {1}秒 / 体幹被ダメージ{2}%上昇', '{0}% chance / {1}s / {2}% more Posture dmg taken', [5 + stats.magnetChancePct, magnetDur, magnetEff]),
      'cyan'
    );
    const afterDmgPct = (5 * evalBucket(1, stats.aftershockDamage, 0.1)).toFixed(1);
    pushIf(
      stats.aftershockChancePct > 0 || hasBucket(stats.aftershockArea) || hasBucket(stats.aftershockDamage),
      tr('余波 (爆破)', 'Aftershock (Explosive)'),
      tr('確率 {0}% / 周囲へ最大ライフ {1}%特殊ダメージ{2}', '{0}% chance / {1}% Max Life Special Dmg AoE{2}', [5 + stats.aftershockChancePct, afterDmgPct, hasBucket(stats.aftershockArea) ? tr(' / 範囲 {0}', ' / Area {0}', [fmtBucket(stats.aftershockArea)]) : '']),
      'amber'
    );
    pushIf(hasBucket(stats.ailmentTargetDamageMore), tr('状態異常敵へのダメージ', 'Damage vs Ailmented'), fmtBucket(stats.ailmentTargetDamageMore), 'gold');
    pushIf(stats.onAilmentAllDamageMorePct > 0, tr('アドレナリン', 'Adrenaline'), tr('状態異常発生時 {0}秒間 すべてのダメージ{1}%上昇', 'On Ailment: {1}% more All Dmg for {0}s', [stats.onAilmentAllDamageDuration || 4, stats.onAilmentAllDamageMorePct]), 'gold');
    pushIf(hasBucket(stats.ailmentChanceMult), tr('異常値蓄積確率', 'Ailment Infliction Chance'), fmtBucket(stats.ailmentChanceMult), 'cyan');
    pushIf(hasBucket(stats.ailmentBuildupEff), tr('全状態異常蓄積効率', 'All Ailment Buildup Eff'), fmtBucket(stats.ailmentBuildupEff), 'amber');
    pushIf(hasBucket(stats.traumaBuildupEff), tr('外傷蓄積効率', 'Trauma Buildup Eff'), fmtBucket(stats.traumaBuildupEff), 'amber');
    pushIf(hasBucket(stats.magnetBuildupEff), tr('帯磁蓄積効率', 'Magnetized Buildup Eff'), fmtBucket(stats.magnetBuildupEff), 'cyan');
    pushIf(hasBucket(stats.aftershockBuildupEff), tr('余波蓄積効率', 'Aftershock Buildup Eff'), fmtBucket(stats.aftershockBuildupEff), 'amber');
    pushIf(stats.corrosionPct > 0, tr('腐食（ヒット時）', 'Corrosion (On Hit)'), tr('敵ダメージ軽減率 -{0}%（除算・4秒）', 'Enemy DR -{0}% (multiplicative, 4s)', [Math.min(100, stats.corrosionPct)]), 'green');

    // 特殊・キーストーン機構
    pushIf(stats.bloodMagic, tr('キーストーン: 血の代償', 'Keystone: Blood Price'), tr('エネルギー0・ライフ消費', '0 Energy • Spends Life'), 'danger');
    pushIf(stats.noNormalBlock, tr('キーストーン: 全方位シールド', 'Keystone: Omnidirectional Shield'), tr('防御不可・全方向シールド', 'No Guard • 360° Parry Shield'), 'danger');
    pushIf(stats.boomerangSaber, tr('キーストーン: 投擲セイバー', 'Keystone: Thrown Saber'), tr('往復ブーメラン (近接ダメージ75%低下)', 'Boomerang Throw (75% less Melee Dmg)'), 'gold');
    pushIf(stats.dualGunOnly, tr('キーストーン: 機銃二丁特化', 'Keystone: Dual Auto Gun Mastery'), tr('機銃以外装備不可・機銃2枠装備', 'Auto Guns Only • 2 Gun Slots'), 'cyan');
    pushIf(stats.chargeSyncKeystone, tr('キーストーン: チャージ共鳴', 'Keystone: Charge Resonance'), tr('獲得時50%で全種+1 / 喪失で全喪失', '50% chance to gain all / losing 1 loses all'), 'gold');
    pushIf(stats.incineratorKeystone, tr('キーストーン: 焼却者', 'Keystone: Incinerator'), tr('熱武器継続1秒毎 2次関数上昇（熱ダメージ(15n+8n²)%上昇 / 消費(12n+6n²)%上昇）', 'Per sec firing Heat Weapon: (15n+8n²)% more Thermal Dmg / (12n+6n²)% more Cost'), 'danger');
    pushIf(stats.riflePierce, tr('ライフル貫通', 'Rifle Pierce'), tr('敵を貫通', 'Pierces enemies'), 'cyan');
    pushIf(stats.rifleWallBounce, tr('ライフル画面端反射', 'Rifle Wall Ricochet'), tr('画面端で反射しヒット判定復活', 'Bounces off walls & refreshes hits'), 'cyan');
    pushIf(stats.rifleSplit, tr('ライフルスプリット', 'Rifle Split'), tr('ヒット時最大3体へ1/4小弾', 'Splits into up to 3 mini-rounds (25% dmg)'), 'cyan');
    pushIf(stats.missileClusterSplit, tr('ミサイル分裂', 'Cluster Missiles'), tr('ヒット時小ミサイルx4 (5%)', 'Splits into 4 mini-missiles (5%)'), 'amber');
    pushIf(stats.gunShrapnelOnHit, tr('機銃破片', 'Gun Shrapnel'), tr('ヒット時3破片 (100%)', '3 shrapnel on hit (100%)'), 'gold');
    pushIf(
      stats.masterChargeEnabled,
      tr('達人チャージ', 'Master Charge'),
      tr('最大{0} (ブレイク/体幹{1}%上昇 / ダメージ{2}%増加 / 消費{3}%減少)', 'Max {0} ({1}% more Break/Posture / {2}% inc Dmg / {3}% red Cost)', [stats.masterChargeMax || 3, stats.masterChargeBreakMorePct, stats.masterChargeDamageIncPct, stats.masterChargeEnergyCostRedPct]),
      'gold'
    );
    pushIf(
      !stats.masterChargeEnabled && (stats.masterChargeMax || 3) > 3,
      tr('最大達人チャージ', 'Max Master Charges'),
      `+${(stats.masterChargeMax || 3) - 3} (${tr('最大', 'Max ')}${stats.masterChargeMax})`,
      'gold'
    );
    pushIf(
      stats.championChargeEnabled,
      tr('覇者チャージ', 'Champion Charge'),
      tr('最大{0} (攻撃速度/範囲{1}%上昇 / 無敵{2}%増加 / 移動{3}%増加)', 'Max {0} ({1}% more Spd/Area / {2}% inc Invuln / {3}% inc Move)', [stats.championChargeMax || 3, stats.championChargeSpeedMorePct, stats.championChargeDodgeInvulnIncPct, stats.championChargeMoveSpeedIncPct]),
      'cyan'
    );
    pushIf(
      !stats.championChargeEnabled && (stats.championChargeMax || 3) > 3,
      tr('最大覇者チャージ', 'Max Champion Charges'),
      `+${(stats.championChargeMax || 3) - 3} (${tr('最大', 'Max ')}${stats.championChargeMax})`,
      'cyan'
    );
    pushIf(
      stats.ironChargeEnabled,
      tr('鉄人チャージ', 'Iron Charge'),
      tr('最大{0} (回復量{1}%上昇 / 軽減+{2}%{3}{4})', 'Max {0} ({1}% more Recovery / +{2}% DR{3}{4})', [stats.ironChargeMax || 3, stats.ironChargeRecoveryMorePct, stats.ironChargeDrPct, stats.ironChargeAreaIncPct > 0 ? tr(' / 範囲{0}%増加', ' / {0}% inc Area', [stats.ironChargeAreaIncPct]) : '', stats.ironChargeRegenPctPerSec > 0 ? tr(' / 自動回復毎秒+{0}%', ' / +{0}%/s Regen', [stats.ironChargeRegenPctPerSec]) : '']),
      'green'
    );
    pushIf(
      !stats.ironChargeEnabled && (stats.ironChargeMax || 3) > 3,
      tr('最大鉄人チャージ', 'Max Iron Charges'),
      `+${(stats.ironChargeMax || 3) - 3} (${tr('最大', 'Max ')}${stats.ironChargeMax})`,
      'green'
    );
    pushIf(stats.triggerHappyEnabled, tr('トリガーハッピー', 'Trigger Happy'), tr('機銃発射毎+1スタック (攻撃速度/リロード1%上昇・4秒個別)', '+1 stack per gun shot (1% more Spd/Reload, 4s each)'), 'gold');
    pushIf(stats.meleeMagazineDischarge, tr('近接マガジン放射放出', 'Melee Magazine Dump'), tr('近接ヒット時残弾を放射状放出 (発射ではない)', 'Melee hits radially dump remaining ammo (not a shot)'), 'gold');
    pushIf(stats.pulseChainOnHit, tr('パルス連鎖再発生', 'Pulse Chain'), tr('ヒット敵中心にパルス再発生 (発生源除外・再連鎖可)', 'Retriggers Pulse on hit enemies (can chain)'), 'cyan');
    pushIf(stats.allHitsBuildTrauma || stats.allHitsBuildMagnet || stats.allHitsBuildAftershock, tr('全ヒット異常蓄積', 'Omni-Ailment Buildup'), tr('全ヒットで外傷/帯磁/余波を蓄積可', 'All hits can build Trauma / Magnetized / Aftershock'), 'gold');
    pushIf(stats.traumaBuildWhileActive, tr('外傷中再蓄積', 'Trauma Refresh'), tr('外傷中でも蓄積・効果時間更新', 'Can build & refresh Trauma while active'), 'amber');
    pushIf(stats.magnetBuildWhileActive, tr('帯磁中再蓄積', 'Magnetized Refresh'), tr('帯磁中でも蓄積・効果時間更新', 'Can build & refresh Magnetized while active'), 'cyan');
    pushIf(stats.dodgeTriggersSaber, tr('回避セイバー反撃', 'Dodge Saber Counter'), tr('回避時エネルギー無消費で最寄り敵へ近接攻撃', 'Free Melee Attack at nearest enemy on Dodge'), 'cyan');
    pushIf(stats.evadeGrantsMasterCharge, tr('回避時達人チャージ', 'Evade Master Charge'), tr('敵攻撃回避で達人チャージ獲得', 'Gain Master Charge on dodging an enemy attack'), 'gold');
    pushIf(stats.dodgeSpawnsMirage, tr('回避ミラージュ', 'Dodge Mirage'), tr('回避元位置に4秒出現 (最大2・ダメージ60%低下)', 'Spawns Mirage for 4s (max 2, 60% less Dmg)'), 'cyan');
    pushIf(stats.dodgeCleansesAilments, tr('回避状態異常解除', 'Dodge Cleanse'), tr('回避時すべての状態異常を解除', 'Removes all Ailments on Dodge'), 'green');
    pushIf(stats.evadeGrantsGale, tr('疾風 (GALE)', 'Gale'), tr('敵攻撃回避時4秒間 移動/全攻撃速度/リロード50%上昇', 'On Evade: 50% more Move / Atk Spd / Reload for 4s'), 'gold');
    pushIf(stats.breakAssaultMelee, tr('ブレイク突撃', 'Break Assault'), tr('溜め→全エネルギー消費でブレイク敵へ順次突撃 (4倍ダメージ×4倍対ブレイク倍率)', 'Charge & spend all EN to chain-dash Broken enemies (4x Dmg × 4x Break)'), 'gold');
    pushIf(stats.breakChainWave, tr('ブレイク連鎖波動', 'Break Chain Wave'), tr('敵ブレイク時、波動（基礎半径240px）で周囲の敵もブレイク', 'Breaking an enemy sends a 240px shockwave that Breaks nearby foes'), 'gold');
    pushIf(stats.parryInflictsMagnet, tr('パリィ帯磁付与', 'Parry Magnetize'), tr('パリィ時、敵を帯磁状態にする', 'Parry inflicts Magnetized'), 'cyan');
    pushIf(stats.chargeNovaMelee, tr('チャージノヴァ', 'Charge Nova'), tr('長押しチャネリング(移動速度50%低下)→離して円形範囲攻撃（基礎半径48〜260px・基礎2秒最大・近接攻撃速度でチャージ加速）', 'Hold to channel (50% less Move Spd) → release AoE (48–260px, 2s base max, scales with Melee Atk Spd)'), 'amber');
    pushIf(stats.guardWhileChanneling, tr('チャネリング防御', 'Channeling Guard'), tr('チャネリング中、防御状態を維持', 'Maintains Guard while channeling'), 'cyan');
    pushIf(stats.guardGrantsIronCharge, tr('防御時鉄人チャージ', 'Guard Iron Charge'), tr('敵攻撃防御で鉄人チャージ獲得', 'Gain Iron Charge on guarding an enemy attack'), 'green');
    pushIf(stats.chargeNovaLeavesHeatArea, tr('チャージノヴァ熱エリア', 'Charge Nova Heat Area'), tr('発動範囲に2秒熱エリア発生 (50%熱DPS)', 'Leaves a 2s Heat Area (50% Thermal DPS)'), 'amber');
    pushIf(stats.noGunAllowed, tr('機銃装備不可', 'Auto Guns Disabled'), tr('機銃スロット使用不可 (近接特化)', 'Weapon 2 disabled (Pure Melee)'), 'danger');
    pushIf(stats.tornadoPullsEnemies, tr('竜巻吸引', 'Tornado Vortex'), tr('竜巻が周囲（基礎半径192px）の敵を引き寄せる', 'Tornado pulls nearby enemies (192px Base Radius)'), 'cyan');
    pushIf(stats.meleeCanParry, tr('近接パリィ', 'Melee Parry'), tr('近接攻撃でパリィ可能 / シールド使用不可', 'Melee Attacks can Parry / Shield disabled'), 'gold');
    pushIf(
      stats.meleeSpawnsShadows,
      tr('シャドウ近接攻撃', 'Shadow Strike'),
      stats.shadowDamageLessPct > 0
        ? tr('近接攻撃時、範囲内（基礎半径280px）の敵2体の背後にシャドウ同時攻撃（ダメージ{0}%低下）', 'Spawns Shadows behind 2 enemies within 280px on Melee ({0}% less Dmg)', [stats.shadowDamageLessPct])
        : tr('近接攻撃時、範囲内（基礎半径280px）の敵2体の背後にシャドウ同時攻撃', 'Spawns Shadows behind 2 enemies within 280px on Melee'),
      'purple'
    );
    pushIf(stats.thermalKillSpreadsHeatArea, tr('熱撃破伝播エリア', 'Thermal Kill Spread'), tr('熱ダメージ撃破時、敵中心に同DPSの熱エリア（基礎半径210px）を{0}秒間発生', 'Thermal kills create a 210px Heat Area ({0}s)', [stats.thermalKillHeatDuration || 2]), 'amber');
    pushIf(stats.heatLeechHighestPct > 0, tr('最高熱ダメージ吸収', 'Peak Thermal Leech'), tr('現在与えている最高熱DPSの{0}%を毎秒ライフ回復', 'Recover {0}% of highest active Thermal DPS as Life/s', [stats.heatLeechHighestPct]), 'green');
    pushIf(stats.immuneToThermalDamage, tr('熱ダメージ無効', 'Thermal Immunity'), tr('敵の熱ダメージを受けない', 'Immune to enemy Thermal Damage'), 'cyan');
    pushIf(stats.allDamageSpawnsHeatArea, tr('全攻撃熱エリア化', 'Blackbody Heat Area'), tr('全ダメージが元ダメージの{0}%DPSの熱エリア（基礎半径150px）を{1}秒間発生', 'All damage spawns a 150px Heat Area at {0}% DPS ({1}s)', [Math.round((stats.allDamageHeatDpsRatio || 0.8) * 100), stats.allDamageHeatDuration || 2]), 'amber');
    pushIf(stats.maxHpToAllDamageRatioPct > 0, tr('最大ライフ→すべてのダメージ', 'Max Life → All Damage'), tr('最大ライフ増減の{0}%がすべてのダメージへ影響', '{0}% of Max Life modifiers also apply to All Damage', [stats.maxHpToAllDamageRatioPct]), 'gold');
    pushIf(stats.hitDamageRecoupPct > 0, tr('ヒット被弾回収', 'Hit Damage Recoup'), tr('ヒット被弾時、軽減前ダメージの{0}%を{1}秒かけて回復', 'Recoup {0}% of pre-mitigation Hit Damage over {1}s', [stats.hitDamageRecoupPct, stats.hitDamageRecoupDuration || 2]), 'green');
    pushIf(stats.missingHpRecoveryMorePerPct > 0, tr('減少ライフ回復上昇', 'Missing Life Recovery'), tr('減少ライフ1%ごとにライフ回復量{0}%上昇', '{0}% more Life Recovery per 1% Missing Life', [stats.missingHpRecoveryMorePerPct]), 'green');
    pushIf(stats.mentalScarEnabled, tr('心の傷', 'Mental Scar'), tr('攻撃ヒットで獲得（既所持1つごとに最大ライフ1%物理ヒット自傷 / すべてのダメージ4%上昇・ライフ40%未満で全喪失）', 'Gain on hit (1% Max Life Phys Self Dmg per stack / 4% more All Dmg; lost below 40% Life)'), 'danger');
    pushIf(stats.repairAutoUseEnabled, tr('自動リペア', 'Auto Repair'), tr('回数最大 or ライフ40%未満で自動使用（クールダウン2秒）', 'Auto-uses at max charges or <40% Life (2s CD)'), 'green');
    pushIf(stats.repairFullHpHeatAreaPct > 0, tr('リペア熱エリア', 'Repair Heat Area'), tr('ライフ最大時、リペア毎秒回復量の{0}%を自機中心の熱エリア（基礎半径260px）化', 'At full Life, converts {0}% of Repair heal/s into a 260px Heat Area', [stats.repairFullHpHeatAreaPct]), 'amber');
    pushIf(stats.repairGrantsAllCharges, tr('リペア全チャージ', 'Repair All Charges'), tr('リペア使用時、全種類のチャージを+1獲得', 'Repair grants +1 to all Charge types'), 'gold');
    pushIf(stats.repairGrantsAilmentImmune, tr('リペア異常回避', 'Repair Ailment Immunity'), tr('リペア効果時間中、状態異常を100%回避', '100% Ailment Avoidance during Repair'), 'cyan');
    pushIf(stats.repairAutoGainInterval > 0, tr('リペア自動補充', 'Repair Auto-Restock'), tr('{0}秒ごとにリペア使用回数+1', '+1 Repair charge every {0}s', [stats.repairAutoGainInterval]), 'green');
    pushIf(stats.repairHoTDuration > 0, tr('リペア継続回復', 'Repair Over Time'), tr('リペアが{0}秒かけてライフを継続回復', 'Repair heals over {0}s', [stats.repairHoTDuration]), 'green');
    pushIf(stats.repairEffectBuildupMorePct > 0, tr('リペア蓄積加速', 'Repair Buildup Boost'), tr('リペア効果時間中、蓄積効率{0}%上昇', '{0}% more Ailment Buildup during Repair', [stats.repairEffectBuildupMorePct]), 'amber');
    pushIf(stats.meleeTornadoOn3Hits, tr('3連ヒット竜巻', '3-Hit Tornado'), tr('発動有効（基礎半径80px）', 'Active (80px Base Radius)'), 'gold');
    pushIf(stats.fullHpLightWave, tr('最大ライフ光波', 'Full-Life Light Wave'), tr('セイバー1/2ダメージ', '50% Saber Damage'), 'cyan');
    pushIf(stats.guardExplosion, tr('防御時爆発', 'Guard Explosion'), tr('爆発（基礎半径175px）で体幹ダメージ', 'Posture explosion (175px Base Radius)'), 'amber');
    pushIf(stats.parryExplosion, tr('パリィ時爆発', 'Parry Explosion'), tr('爆発（基礎半径195px）で体幹ダメージ', 'Posture explosion (195px Base Radius)'), 'gold');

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
NS.getIncineratorBonus = getIncineratorBonus;
NS.calculateBreakMultiplier = calculateBreakMultiplier;
NS.calculateCriticalStats = calculateCriticalStats;
NS.rollCriticalHit = rollCriticalHit;
NS.parseMeritTextToModifiers = parseMeritTextToModifiers;
NS.getNodeParsedModifiers = getNodeParsedModifiers;
NS.SkillTreeManager = SkillTreeManager;
})(window.DanmakuProto = window.DanmakuProto || {});
