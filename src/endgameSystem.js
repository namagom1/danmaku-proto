(function (NS) {
'use strict';

const ENDGAME_SAVE_KEY = 'danmaku_proto_endgame_v1';
const ITEM_FILTER_SAVE_KEY = 'danmaku_proto_item_filter_v1';

// ============================================================
// ローマ数字 & ミッションランク (I 〜 XVI)
// ============================================================
const ROMAN_NUMERALS = [
  '',
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII',
  'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI',
];

const MAX_KEY_RANK = 16;
const UBER_BOSS_MISSIONS = new Set([2, 3, 5, 6, 8, 10, 11]);
const UBER_KEY_MUTATION_CHANCE = 0.12; // Rank XVI ボスミッションキードロップ時のUBER変異確率 (12%)

function toRoman(rank) {
  const r = Math.max(0, Math.min(MAX_KEY_RANK, Math.floor(Number(rank) || 0)));
  return ROMAN_NUMERALS[r] || String(r);
}

// ============================================================
// ミッション段階的強化倍率（M1 = 1.00x 維持、M2〜M11 を段階的に強化）
// ※ キー挿入時（Rank I〜XVI）もこのミッション比率をそのまま乗算適用する
// ============================================================
function getMissionProgressionScaling(missionId = 1) {
  const mId = Math.max(1, Math.min(11, Math.floor(Number(missionId) || 1)));
  const s = mId - 1; // M1: 0, M2: 1, ..., M11: 10
  return {
    missionId: mId,
    hpMult: s === 0 ? 1 : 1 + 0.16 * s + 0.022 * s * s, // M1: 1.00x -> M6: 2.35x -> M11: 4.80x
    postureMult: s === 0 ? 1 : 1 + 0.08 * s + 0.008 * s * s, // M1: 1.00x -> M6: 1.60x -> M11: 2.60x
    damageMult: s === 0 ? 1 : 1 + 0.08 * s + 0.01 * s * s, // M1: 1.00x -> M6: 1.65x -> M11: 2.80x
    extraConcurrentMobs: Math.floor(s / 2.5), // M1-M3: +0 / M4-M5: +1 / M6-M8: +2 / M9-M10: +3 / M11: +4
    spawnIntervalScale: s === 0 ? 1 : Math.max(0.55, 1 / (1 + 0.05 * s)),
    rewardMult: s === 0 ? 1 : 1 + 0.14 * s + 0.014 * s * s, // M1: 1.00x -> M6: 2.05x -> M11: 3.80x
  };
}

// ============================================================
// ランク別 二次関数的難易度スケーリング（I〜XVI） × ミッション段階倍率
// ※ ランク0（通常・キー未挿入）はミッション段階倍率のみ適用（M1は等倍）
// ============================================================
function getKeyRankScaling(rank, keyMods = [], missionId = 1, isUber = false) {
  const r = Math.max(0, Math.min(MAX_KEY_RANK, Math.floor(Number(rank) || 0)));
  // UBER時は全ボスの基礎スケーリングをM11（SHOOTING STAR）基準へ統一
  const ms = getMissionProgressionScaling(isUber ? 11 : missionId);

  // ランクによる強力な二次関数スケーリング × ミッション段階倍率
  let hpMult = ms.hpMult * (r === 0 ? 1 : 1 + 0.45 * r + 0.24 * r * r);
  let postureMult = ms.postureMult * (r === 0 ? 1 : 1 + 0.20 * r + 0.055 * r * r);
  let damageMult = ms.damageMult * (r === 0 ? 1 : 1 + 0.18 * r + 0.048 * r * r);
  let extraConcurrentMobs = ms.extraConcurrentMobs + (r === 0 ? 0 : Math.floor(0.5 + 0.55 * r + 0.09 * r * r));
  let spawnIntervalScale = Math.max(
    0.12,
    ms.spawnIntervalScale * (r === 0 ? 1 : Math.max(0.14, 1 / (1 + 0.14 * r + 0.025 * r * r)))
  );
  let spawnBurstCount = r === 0 ? 1 : 1 + Math.floor((r + 2) / 4);
  // ランクごとの基礎報酬倍率は控えめに抑え、キー補正の高ロールによる報酬強化が主役になるよう調整
  let rewardMult = ms.rewardMult * (r === 0 ? 1 : 1 + 0.18 * r + 0.03 * r * r);
  const rankEquipDropMult = r === 0 ? 1 : 1 + 0.035 * r + 0.002 * r * r;

  // キー補正（不利側面・有利側面）の集計
  const keyEffects = {
    enemyHpPct: 0,
    enemyDamagePct: 0,
    enemyPosturePct: 0,
    enemySpawnPct: 0,
    enemyAilmentPct: 0,
    enemySpeedPct: 0,
    enemyDrAddPct: 0,
    enemyCritChancePct: 0,
    enemyCritMultAddPct: 0,
    playerDamageLessPct: 0,
    playerDamageTakenMorePct: 0,
    playerGuardRateSubPct: 0,
    playerDrSubPct: 0,
    playerBreakMultLessPct: 0,
    playerRecoveryLessPct: 0,
    playerCritChanceLessPct: 0,
    modDropPct: 0,
    goldGainPct: 0,
    equipDropPct: 0,
    xpGainPct: 0,
    patchDropPct: 0,
    keyDropPct: 0,
    playerDamagePct: 0,
    playerAttackSpeedPct: 0,
    playerMaxHpPct: 0,
    playerMoveSpeedPct: 0,
    playerCritChancePct: 0,
    playerCritMultAddPct: 0,
    enemyHpLessPct: 0,
    enemyDamageLessPct: 0,
    enemyPostureLessPct: 0,
    enemySpeedLessPct: 0,
    enemyCritChanceLessPct: 0,
  };

  if (Array.isArray(keyMods)) {
    for (const pair of keyMods) {
      if (pair?.downside?.id && keyEffects[pair.downside.id] !== undefined) {
        keyEffects[pair.downside.id] += Number(pair.downside.value) || 0;
      }
      if (pair?.upside?.id && keyEffects[pair.upside.id] !== undefined) {
        keyEffects[pair.upside.id] += Number(pair.upside.value) || 0;
      }
    }
  }

  hpMult *= (1 + keyEffects.enemyHpPct / 100) * Math.max(0.25, 1 - keyEffects.enemyHpLessPct / 100);
  damageMult *= (1 + keyEffects.enemyDamagePct / 100) * Math.max(0.25, 1 - keyEffects.enemyDamageLessPct / 100);
  postureMult *= (1 + keyEffects.enemyPosturePct / 100) * Math.max(0.25, 1 - keyEffects.enemyPostureLessPct / 100);
  if (keyEffects.enemySpawnPct > 0) {
    extraConcurrentMobs += Math.max(1, Math.round(keyEffects.enemySpawnPct / 15));
    spawnIntervalScale = Math.max(0.12, spawnIntervalScale / (1 + keyEffects.enemySpawnPct / 100));
  }

  let enemySpeedMult = Math.max(0.45, (1 + keyEffects.enemySpeedPct / 100) * (1 - keyEffects.enemySpeedLessPct / 100));
  let enemyDrPenPct = 0;
  let modDropMult = 1 + keyEffects.modDropPct / 100;
  let goldGainMult = 1 + keyEffects.goldGainPct / 100;
  let equipDropMult = rankEquipDropMult * (1 + keyEffects.equipDropPct / 100);
  let xpGainMult = 1 + keyEffects.xpGainPct / 100;
  let patchDropMult = 1 + keyEffects.patchDropPct / 100;
  let keyDropMult = 1 + keyEffects.keyDropPct / 100;

  // UBERキー：ライフ・体幹5倍 / ダメージ軽減貫通+15% / すべての行動速度20%上昇 / 報酬大幅増加
  if (isUber) {
    hpMult *= 5.0;
    postureMult *= 5.0;
    enemyDrPenPct = 15;
    enemySpeedMult *= 1.2;
    rewardMult *= 2.5;
    equipDropMult *= 2.8;
    patchDropMult *= 2.5;
    modDropMult *= 2.0;
    keyDropMult *= 1.5;
  }

  return {
    level: r,
    rank: r,
    roman: toRoman(r),
    isUber: Boolean(isUber),
    hpMult,
    postureMult,
    damageMult,
    extraConcurrentMobs,
    spawnIntervalScale,
    spawnBurstCount,
    rewardMult,
    enemySpeedMult,
    enemyDrPenPct,
    enemyDrAddPct: Math.max(0, Math.min(40, keyEffects.enemyDrAddPct)),
    enemyCritChanceMult: Math.max(0.1, (1 + keyEffects.enemyCritChancePct / 100) * Math.max(0.1, 1 - keyEffects.enemyCritChanceLessPct / 100)),
    enemyCritMultAddPct: keyEffects.enemyCritMultAddPct,
    enemyAilmentChancePct: keyEffects.enemyAilmentPct,
    enemyAilmentBuildupPct: keyEffects.enemyAilmentPct > 0 ? Math.min(500, Math.round((keyEffects.enemyAilmentPct * 500) / 55)) : 0,
    modDropMult,
    goldGainMult,
    equipDropMult,
    xpGainMult,
    patchDropMult,
    keyDropMult,
    keyEffects,
  };
}

function getEndlessWaveConfig(wave = 1) {
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  const base11 = getKeyRankScaling(MAX_KEY_RANK, [], 11, false);
  // Wave 1-19: 通常1体 / Wave 20-39: 通常2体 / Wave 40-59: UBER1体 / Wave 60+: UBER2体
  const spawnCount = (w >= 20 && w < 40) || w >= 60 ? 2 : 1;
  const uberBaseUnitHp = Math.round(1440 * base11.hpMult * 5.0);

  if (w <= 39) {
    const t = (w - 1) / 38; // Wave 1: 0.0 -> Wave 39: 1.0
    const hpProgress = Math.pow(t, 1.35);
    return {
      wave: w,
      isUber: false,
      spawnCount,
      hpProgress,
      baseHpMult: base11.hpMult,
      uberTargetHp: uberBaseUnitHp,
      postureMult: base11.postureMult * (1 + 4.0 * t),
      damageMult: base11.damageMult * (1 + 0.45 * t),
      enemySpeedMult: 1 + 0.15 * t,
      enemyDrPenPct: 0,
    };
  }

  // Wave 40で一旦強化をリセットし、素のUBERボス1体が出現（Wave 41+から少しずつ強化、Wave 60でUBER2体化）
  const extraW = w - 40;
  const extraHpMult = Math.pow(1.06, extraW);
  return {
    wave: w,
    isUber: true,
    spawnCount,
    hpProgress: 1,
    baseHpMult: base11.hpMult * 5.0 * extraHpMult,
    uberTargetHp: Math.round(uberBaseUnitHp * extraHpMult),
    postureMult: base11.postureMult * 5.0 * (1 + 0.05 * extraW),
    damageMult: base11.damageMult * (1 + 0.025 * extraW),
    enemySpeedMult: 1.2 * (1 + Math.min(0.35, 0.006 * extraW)),
    enemyDrPenPct: 15,
  };
}

// ============================================================
// ミッションキー補正定義（不利側面1つ ＋ 有利側面1つ のペア）
// ============================================================
const KEY_DOWNSIDE_POOL = [
  { id: 'enemyHpPct', label: '敵のライフ', unit: '%', suffix: '増加', minBase: 12, maxBase: 80, fmt: (v) => `敵のライフ +${v}%` },
  { id: 'enemyDamagePct', label: '敵のダメージ', unit: '%', suffix: '増加', minBase: 10, maxBase: 65, fmt: (v) => `敵のダメージ +${v}%` },
  { id: 'enemyPosturePct', label: '敵の体幹耐久', unit: '%', suffix: '増加', minBase: 12, maxBase: 75, fmt: (v) => `敵の体幹耐久 +${v}%` },
  { id: 'enemySpawnPct', label: '敵の出現数・頻度', unit: '%', suffix: '増加', minBase: 15, maxBase: 70, fmt: (v) => `敵の出現数・頻度 +${v}%` },
  {
    id: 'enemyAilmentPct',
    label: '敵の状態異常付与確率・蓄積効率',
    unit: '%',
    suffix: '',
    minBase: 10,
    maxBase: 55,
    fmt: (v) => {
      const buildup = Math.min(500, Math.round((Number(v) * 500) / 55));
      return `敵の状態異常付与確率 +${v}% / 蓄積効率 +${buildup}%`;
    },
  },
  { id: 'enemySpeedPct', label: '敵の移動・弾速', unit: '%', suffix: '増加', minBase: 8, maxBase: 40, fmt: (v) => `敵の移動・弾速 +${v}%` },
  { id: 'enemyDrAddPct', label: '敵のダメージ軽減率', unit: '%', suffix: '増加', minBase: 8, maxBase: 40, fmt: (v) => `敵のダメージ軽減率 +${v}%` },
  { id: 'enemyCritChancePct', label: '敵のクリティカル確率', unit: '%', suffix: '増加', minBase: 25, maxBase: 150, fmt: (v) => `敵のクリティカル確率 ${v}%増加` },
  { id: 'enemyCritMultAddPct', label: '敵のクリティカル倍率', unit: '%', suffix: '増加', minBase: 15, maxBase: 75, fmt: (v) => `敵のクリティカル倍率 +${v}%` },
  // プレイヤーへのデバフ系
  { id: 'playerDamageLessPct', label: '自機ダメージ低下', unit: '%', suffix: '低下', minBase: 8, maxBase: 38, fmt: (v) => `自機ダメージ ${v}%低下` },
  { id: 'playerDamageTakenMorePct', label: '自機被ダメージ上昇', unit: '%', suffix: '上昇', minBase: 10, maxBase: 55, fmt: (v) => `自機被ダメージ ${v}%上昇` },
  { id: 'playerGuardRateSubPct', label: '自機防御率低下', unit: '%', suffix: '低下', minBase: 6, maxBase: 30, fmt: (v) => `自機防御率 -${v}%` },
  { id: 'playerDrSubPct', label: '自機ダメージ軽減低下', unit: '%', suffix: '低下', minBase: 6, maxBase: 30, fmt: (v) => `自機ダメージ軽減 -${v}%` },
  { id: 'playerBreakMultLessPct', label: '自機対ブレイク倍率低下', unit: '%', suffix: '低下', minBase: 10, maxBase: 45, fmt: (v) => `自機対ブレイク倍率 ${v}%低下` },
  { id: 'playerRecoveryLessPct', label: '自機ライフ回復量低下', unit: '%', suffix: '低下', minBase: 10, maxBase: 45, fmt: (v) => `自機ライフ回復量 ${v}%低下` },
  { id: 'playerCritChanceLessPct', label: '自機クリティカル確率低下', unit: '%', suffix: '低下', minBase: 15, maxBase: 50, fmt: (v) => `自機クリティカル確率 ${v}%低下` },
];

const KEY_UPSIDE_POOL = [
  { id: 'modDropPct', label: 'MODドロップ率', unit: '%', isReward: true, fmt: (v) => `MODドロップ率 +${v}%` },
  { id: 'goldGainPct', label: 'ゴールド獲得量', unit: '%', isReward: true, fmt: (v) => `ゴールド獲得量 +${v}%` },
  { id: 'equipDropPct', label: '装備ドロップ率', unit: '%', isReward: true, fmt: (v) => `装備ドロップ率 +${v}%` },
  { id: 'xpGainPct', label: '獲得EXP', unit: '%', isReward: true, fmt: (v) => `獲得EXP +${v}%` },
  { id: 'patchDropPct', label: 'パッチ獲得量', unit: '%', isReward: true, fmt: (v) => `パッチ獲得量 +${v}%` },
  { id: 'keyDropPct', label: 'キー獲得量', unit: '%', isReward: true, fmt: (v) => `キー獲得量 +${v}%` },
  { id: 'playerDamagePct', label: '自機ダメージ', unit: '%', fmt: (v) => `自機ダメージ ${v}%増加` },
  { id: 'playerAttackSpeedPct', label: '自機攻撃速度', unit: '%', fmt: (v) => `自機攻撃速度 ${v}%増加` },
  { id: 'playerMaxHpPct', label: '自機最大ライフ', unit: '%', fmt: (v) => `自機最大ライフ ${v}%増加` },
  { id: 'playerMoveSpeedPct', label: '自機移動速度', unit: '%', fmt: (v) => `自機移動速度 ${v}%増加` },
  { id: 'playerCritChancePct', label: '自機クリティカル確率', unit: '%', fmt: (v) => `自機クリティカル確率 ${v}%増加` },
  { id: 'playerCritMultAddPct', label: '自機クリティカル倍率', unit: '%', fmt: (v) => `自機クリティカル倍率 +${v}%` },
  // 敵へのデバフ系
  { id: 'enemyHpLessPct', label: '敵のライフ低下', unit: '%', fmt: (v) => `敵のライフ ${v}%低下` },
  { id: 'enemyDamageLessPct', label: '敵のダメージ低下', unit: '%', fmt: (v) => `敵のダメージ ${v}%低下` },
  { id: 'enemyPostureLessPct', label: '敵の体幹耐久低下', unit: '%', fmt: (v) => `敵の体幹耐久 ${v}%低下` },
  { id: 'enemySpeedLessPct', label: '敵の移動・弾速低下', unit: '%', fmt: (v) => `敵の移動・弾速 ${v}%低下` },
  { id: 'enemyCritChanceLessPct', label: '敵のクリティカル確率低下', unit: '%', fmt: (v) => `敵のクリティカル確率 ${v}%低下` },
];

const KEY_UPSIDE_RANGES = {
  modDropPct: [25, 350],
  goldGainPct: [30, 450],
  equipDropPct: [30, 400],
  xpGainPct: [25, 350],
  patchDropPct: [30, 400],
  keyDropPct: [25, 300],
  playerDamagePct: [10, 45],
  playerAttackSpeedPct: [6, 28],
  playerMaxHpPct: [10, 45],
  playerMoveSpeedPct: [6, 25],
  playerCritChancePct: [25, 120],
  playerCritMultAddPct: [15, 65],
  enemyHpLessPct: [8, 35],
  enemyDamageLessPct: [8, 35],
  enemyPostureLessPct: [10, 40],
  enemySpeedLessPct: [6, 28],
  enemyCritChanceLessPct: [20, 75],
};

function rollWeightedIndex(weights) {
  const total = weights.reduce((s, w) => s + Math.max(0, w), 0);
  if (total <= 0) return 0;
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= Math.max(0, weights[i]);
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function rollKeyModCount(rank) {
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
  const t = (r - 1) / (MAX_KEY_RANK - 1); // 0..1
  // ランクIでは1個が非常に多く、ランクXVIでは3個が非常に多い（上限固定ではなく確率分布推移）
  const center = 1 + t * 2; // 1.0 -> 3.0
  const sigma = 0.65;
  const weights = [1, 2, 3].map((k) => Math.exp(-Math.pow((k - center) / sigma, 2)) + 0.02);
  return rollWeightedIndex(weights) + 1;
}

function rollKeyModPair(rank, allowPatchMod = true) {
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
  const t = (r - 1) / (MAX_KEY_RANK - 1);
  const dDef = KEY_DOWNSIDE_POOL[Math.floor(Math.random() * KEY_DOWNSIDE_POOL.length)];
  const uPool = allowPatchMod
    ? KEY_UPSIDE_POOL
    : KEY_UPSIDE_POOL.filter((u) => u.id !== 'patchDropPct');
  const uDef = uPool[Math.floor(Math.random() * uPool.length)];

  const dMin = dDef.minBase;
  const dMax = dDef.maxBase;
  const dCenter = dMin + (dMax - dMin) * (0.15 + 0.75 * t);
  const dSpan = (dMax - dMin) * 0.22;
  const dVal = Math.max(dMin, Math.min(dMax, Math.round(dCenter + (Math.random() * 2 - 1) * dSpan)));

  const [uMin, uMax] = KEY_UPSIDE_RANGES[uDef.id] || [10, 50];
  const uCenter = uMin + (uMax - uMin) * (0.15 + 0.72 * t);
  // 報酬系はロール幅を大きく取って高ロールキー掘りの醍醐味を強化
  const uSpanRatio = uDef.isReward ? 0.42 : 0.22;
  const uSpan = (uMax - uMin) * uSpanRatio;
  const uVal = Math.max(uMin, Math.min(uMax, Math.round(uCenter + (Math.random() * 2 - 1) * uSpan)));

  return {
    downside: { id: dDef.id, value: dVal },
    upside: { id: uDef.id, value: uVal },
  };
}

function formatKeyDownside(d) {
  const def = KEY_DOWNSIDE_POOL.find((x) => x.id === d.id);
  if (NS.i18n && !NS.i18n.isJa()) {
    const loc = NS.i18n.formatKeyDownText(d.id, d.value, def ? def.fmt : null);
    if (loc) return loc;
  }
  return def ? def.fmt(d.value) : `${d.id} +${d.value}%`;
}

function formatKeyUpside(u) {
  const def = KEY_UPSIDE_POOL.find((x) => x.id === u.id);
  if (NS.i18n && !NS.i18n.isJa()) {
    const loc = NS.i18n.formatKeyUpText(u.id, u.value, def ? def.fmt : null);
    if (loc) return loc;
  }
  return def ? def.fmt(u.value) : `${u.id} +${u.value}%`;
}

// ============================================================
// 装備スロット（5箇所）＆ ベース装備カタログ
// ============================================================
const EQUIP_SLOTS = [
  { id: 'weapon1', label: '武器スロット 1', shortLabel: '武器1 (メイン)', icon: '⚔' },
  { id: 'weapon2', label: '武器スロット 2', shortLabel: '武器2 (機銃)', icon: '🔫' },
  { id: 'wing', label: '翼 (WING)', shortLabel: '翼', icon: '🪽' },
  { id: 'booster', label: 'ブースター (BOOSTER)', shortLabel: 'ブースター', icon: '🚀' },
  { id: 'core', label: 'システムコア (CORE)', shortLabel: 'システムコア', icon: '💠' },
];

const FRAME_EQUIPMENT_CATALOG = {
  wing_std: {
    id: 'wing_std',
    slot: 'wing',
    name: 'ウイングフレーム',
    shortName: 'ウイング',
    categoryLabel: '翼 (フレーム)',
    icon: '🪽',
    desc: '機体の姿勢制御と空力バランスを司る翼ユニット。装備補正により機動力や攻撃性能を拡張する。',
  },
  wing_aero: {
    id: 'wing_aero',
    slot: 'wing',
    name: 'エアロブレード翼',
    shortName: 'エアロ翼',
    categoryLabel: '翼 (フレーム)',
    icon: '🪽',
    desc: '高機動戦闘向けに設計された鋭角ウイング。各種スキルステータス補正を宿す。',
  },
  booster_std: {
    id: 'booster_std',
    slot: 'booster',
    name: 'スラスターブースター',
    shortName: 'ブースター',
    categoryLabel: 'ブースター (フレーム)',
    icon: '🚀',
    desc: '高出力推進器。回避・エネルギー循環・攻撃速度など多様な補正を宿す。',
  },
  booster_ion: {
    id: 'booster_ion',
    slot: 'booster',
    name: 'イオン推進ユニット',
    shortName: 'イオン推進',
    categoryLabel: 'ブースター (フレーム)',
    icon: '🚀',
    desc: '高効率イオンブースター。エンドゲーム環境での長期戦に適したフレーム装備。',
  },
  core_std: {
    id: 'core_std',
    slot: 'core',
    name: 'システムコア',
    shortName: 'システムコア',
    categoryLabel: 'システムコア (フレーム)',
    icon: '💠',
    desc: '機体全体の演算・循環・駆動を統合する中枢コア。強力な補正値を複数宿す。',
  },
  core_quantum: {
    id: 'core_quantum',
    slot: 'core',
    name: 'クォンタムコア',
    shortName: '量子コア',
    categoryLabel: 'システムコア (フレーム)',
    icon: '💠',
    desc: '次世代演算中枢ユニット。機体のあらゆる能力を引き上げるコア装備。',
  },
};

// ============================================================
// フレーム装備（翼・ブースター・コア）のランク連動 固有ベース性能（インプリシット）
// ・翼：移動速度 / 回避CD効率 or 回避無敵時間
// ・ブースター：最大エネルギー / エネルギー回復効率
// ・システムコア：最大ライフ / 毎秒ライフ自動回復（リジェネ）
// ============================================================
const FRAME_IMPLICIT_DEFS = {
  wing_std: [
    { id: 'moveSpeed', min: 4, max: 22, decimals: 0 },
    { id: 'dodgeCooldownEff', min: 4, max: 22, decimals: 0 },
  ],
  wing_aero: [
    { id: 'moveSpeed', min: 5, max: 26, decimals: 0 },
    { id: 'dodgeInvuln', min: 2, max: 12, decimals: 0 },
  ],
  booster_std: [
    { id: 'maxEnergy', min: 6, max: 28, decimals: 0 },
    { id: 'energyRegen', min: 8, max: 36, decimals: 0 },
  ],
  booster_ion: [
    { id: 'maxEnergy', min: 4, max: 22, decimals: 0 },
    { id: 'energyRegen', min: 12, max: 45, decimals: 0 },
  ],
  core_std: [
    { id: 'maxHp', min: 8, max: 32, decimals: 0 },
    { id: 'lifeRegenPctPerSec', min: 0.4, max: 2.2, decimals: 1 },
  ],
  core_quantum: [
    { id: 'maxHp', min: 6, max: 26, decimals: 0 },
    { id: 'lifeRegenPctPerSec', min: 0.6, max: 2.8, decimals: 1 },
  ],
};

function getEquipmentImplicits(item) {
  if (!item || !item.baseId) return [];
  const defs = FRAME_IMPLICIT_DEFS[item.baseId];
  if (!defs) return [];
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(Number(item.rank) || 1)));
  const t = (r - 1) / (MAX_KEY_RANK - 1); // 0..1
  return defs.map((d) => {
    const raw = d.min + (d.max - d.min) * t;
    const pow = Math.pow(10, d.decimals || 0);
    const value = Math.round(raw * pow) / pow;
    return { id: d.id, value, isImplicit: true };
  });
}

// ============================================================
// ユニーク装備カタログ（全8部位 × 3種 = 24種）
// ・固有1〜2補正（固定・パッチでの種類変更/数値リロール不可）＋残り枠はクラフト可能（合計最大6枠）
// ・UBERボス（種類問わず）からランダムに1つ以上確定ドロップ
// ・装備すると対応部位・斬撃・弾丸・ブースト噴射などが黄金色に変化
// ============================================================
const UNIQUE_EQUIPMENT_CATALOG = {
  // ---------------- セイバー (3種) ----------------
  uniq_saber_nova: {
    id: 'uniq_saber_nova',
    name: '零式・太陽錘',
    category: 'saber',
    categoryLabel: 'セイバー (ユニーク)',
    slot: 'weapon1',
    baseId: 'saber',
    goldPart: 'saber',
    uniqueModDefs: [
      { id: 'localBaseSpeedPct', min: -90, max: -90, decimals: 0, isLocal: true, fmt: () => 'ベース攻撃速度 90%減少' },
      { id: 'localBaseDamagePct', min: 400, max: 600, decimals: 0, isLocal: true, fmt: (v) => `ベース攻撃力 ${v}%増加` },
    ],
    flavor:
      '「振り上げるだけで肘の油圧が悲鳴を上げる。だが要塞の星なら振る必要すらない――蓄えて、落とすだけだ。」（駆動部門重装班・出荷遅延12日目の試作書）',
    testAffixIds: ['maxHp', 'allAttackArea', 'critChance', 'critMultiplier'],
    testEnhance: 10,
  },
  uniq_saber_dump: {
    id: 'uniq_saber_dump',
    name: 'カフカの紅茶缶',
    category: 'saber',
    categoryLabel: 'セイバー (ユニーク)',
    slot: 'weapon1',
    baseId: 'saber',
    goldPart: 'saber',
    uniqueModDefs: [
      { id: 'meleeEnergyCostRedPct', min: 40, max: 60, decimals: 0, fmt: (v) => `近接攻撃の消費エネルギー ${v}%減少` },
      { id: 'localBaseDamagePct', min: -90, max: -90, decimals: 0, isLocal: true, fmt: () => 'ベース攻撃力 90%減少' },
    ],
    flavor:
      '「整備班の休憩室に忘れられたブリキ缶から削り出した軽量柄。刃は紙のように薄いが、全弾放出の引き金にはこれで十分だった。――あの星でも、午後三時に茶を淹れる習慣はもう残っていないのだろう。」',
    testAffixIds: ['localBaseSpeedPct', 'meleeSpeed', 'magazineSize', 'reloadSpeed'],
    testEnhance: 10,
  },
  uniq_saber_dual: {
    id: 'uniq_saber_dual',
    name: 'ゼファルクス',
    category: 'saber',
    categoryLabel: 'セイバー (ユニーク)',
    slot: 'weapon1',
    baseId: 'saber',
    canEquipInGunSlot: true,
    goldPart: 'saber',
    uniqueModDefs: [
      {
        id: 'canEquipInGunSlot',
        min: 1,
        max: 1,
        decimals: 0,
        fmt: () => '機銃スロットに装備できる',
      },
    ],
    flavor:
      '「両腕に刃を括り付けた21番（STEEL）の模擬戦記録を見た技師が、呆れながら組んだ左腕用マウント規格。『人間には無理だが、こいつらなら斬り結べる』と図面の端に書かれている。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'meleeDamage', 'critChance', 'critMultiplier'],
    testEnhance: 10,
  },

  // ---------------- ライフル (3種) ----------------
  uniq_rifle_th: {
    id: 'uniq_rifle_th',
    name: '連律の引き金',
    category: 'rifle',
    categoryLabel: 'ライフル (ユニーク)',
    slot: 'weapon2',
    baseId: 'rifle',
    goldPart: 'rifle',
    uniqueModDefs: [
      { id: 'triggerHappyGainAdd', min: 1, max: 1, decimals: 0, fmt: (v) => `トリガーハッピーの獲得数 +${v}` },
    ],
    flavor:
      '「引き金を一度引くたび、反動制御チップが二重に脈打つ。『出荷先の空は広いぞ、弾幕くらい厚く張ってやれ』――そう笑った演算部門の若手は、最終便の避難シャトルに乗れなかった。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'gunAttackSpeed', 'reloadSpeed', 'critChance'],
    testEnhance: 10,
  },
  uniq_rifle_scar: {
    id: 'uniq_rifle_scar',
    name: '三月うさぎの靴紐',
    category: 'rifle',
    categoryLabel: 'ライフル (ユニーク)',
    slot: 'weapon2',
    baseId: 'rifle',
    goldPart: 'rifle',
    uniqueModDefs: [
      { id: 'mentalScarSelfDmgLessPct', min: 40, max: 60, decimals: 0, fmt: (v) => `心の傷による自傷ダメージ ${v}%低下` },
    ],
    flavor:
      '「痛覚模倣回路のゲインを半分だけ絞る、非正規の緩衝バレル。不屈フレームの設計図を覗いた整備員モリタは『せめて、自分で自分を撃ち抜く痛みだけは軽くしてやりたかった』と日誌に記した。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'critMultiplier'],
    testEnhance: 10,
  },
  uniq_rifle_bounce: {
    id: 'uniq_rifle_bounce',
    name: 'クォリベル',
    category: 'rifle',
    categoryLabel: 'ライフル (ユニーク)',
    slot: 'weapon2',
    baseId: 'rifle',
    goldPart: 'rifle',
    uniqueModDefs: [
      {
        id: 'rifleBounceDmgMorePct',
        min: 5,
        max: 8,
        decimals: 0,
        fmt: (v) => `ライフル弾が画面端で反射するたび、ダメージが ${v}%上昇する`,
      },
      {
        id: 'rifleBounceSpeedMorePct',
        min: 40,
        max: 60,
        decimals: 0,
        fmt: (v) => `ライフル弾が画面端で反射するたび、弾速が ${v}%上昇する`,
      },
    ],
    flavor:
      '「閉鎖試験区画の隔壁は本来なら跳弾を吸収するはずだった。だが弾丸が跳ね返るほど加速する異常軌道を見た09番（SENTINEL）は『まるで逃げ場のない箱庭だな』と呟いた。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'allProjectileSpeed', 'gunRange'],
    testEnhance: 10,
  },

  // ---------------- ミサイル (3種) ----------------
  uniq_missile_aftershock: {
    id: 'uniq_missile_aftershock',
    name: '余震律・零四',
    category: 'missile',
    categoryLabel: 'ミサイル (ユニーク)',
    slot: 'weapon2',
    baseId: 'missile_pod',
    goldPart: 'missile',
    uniqueModDefs: [
      { id: 'aftershockCooldownRedSec', min: 0.3, max: 0.5, decimals: 1, fmt: (v) => `余波のクールダウン ${Number(v).toFixed(1)}秒短縮` },
    ],
    flavor:
      '「一度目の衝撃波が収まる前に、次の起爆信号が割り込む。かつて母星の沿岸都市を沈めた『最初の地鳴り』も、こんな風に間断なく続いたと欠損パケットは語っていた。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'explosiveDamage', 'aftershockChancePct', 'allAttackArea'],
    testEnhance: 10,
  },
  uniq_missile_mirage: {
    id: 'uniq_missile_mirage',
    name: '夕焼けの郵便受け',
    category: 'missile',
    categoryLabel: 'ミサイル (ユニーク)',
    slot: 'weapon2',
    baseId: 'missile_pod',
    goldPart: 'missile',
    uniqueModDefs: [
      { id: 'mirageMaxAdd', min: 2, max: 2, decimals: 0, fmt: (v) => `最大ミラージュ数 +${v}` },
    ],
    flavor:
      '「残像投影機の出力を無理やり倍増させた改造ポッド。14番（MISSILE MAN）は『一人で撃つより賑やかでいい。どうせ届く宛てのない花火だがな』と笑い、弾倉を閉じた。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'dodgeCooldownEff', 'gunAttackSpeed', 'critChance'],
    testEnhance: 10,
  },
  uniq_missile_freeammo: {
    id: 'uniq_missile_freeammo',
    name: 'ヴァルネラ',
    category: 'missile',
    categoryLabel: 'ミサイル (ユニーク)',
    slot: 'weapon2',
    baseId: 'missile_pod',
    goldPart: 'missile',
    uniqueModDefs: [
      { id: 'freeAmmoChancePctUnique', min: 20, max: 30, decimals: 0, fmt: (v) => `${v}%の確率で弾丸を消費しない` },
    ],
    flavor:
      '「分子再構成ユニットが排莢と同時に弾頭を複製する。補給艦が途絶えて四百万日、弾薬庫2232の弾倉が一度も空にならない理由の、ほんの小さな欠片。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'magazineSize', 'explosiveDamage', 'critMultiplier'],
    testEnhance: 10,
  },

  // ---------------- パルス (3種) ----------------
  uniq_pulse_one: {
    id: 'uniq_pulse_one',
    name: '単発過臨界',
    category: 'pulse',
    categoryLabel: 'パルス (ユニーク)',
    slot: 'weapon2',
    baseId: 'pulse_emitter',
    goldPart: 'pulse',
    uniqueModDefs: [
      { id: 'localBaseDamagePct', min: 400, max: 600, decimals: 0, isLocal: true, fmt: (v) => `ベース攻撃力 ${v}%増加` },
      { id: 'localMagazineFixed1', min: 1, max: 1, decimals: 0, isLocal: true, fmt: () => 'マガジンサイズは1である' },
    ],
    flavor:
      '「全コンデンサをたった一撃へ直列接続した危険なパルス発振器。『二発目を撃つ前に勝負をつけろ。母星では、もう誰も二発目を撃てなかった』――設計図の余白の走り書き。」',
    testAffixIds: ['localBaseSpeedPct', 'reloadSpeed', 'instantReloadChancePct', 'pulseDamage'],
    testEnhance: 10,
  },
  uniq_pulse_crit: {
    id: 'uniq_pulse_crit',
    name: '硝子の金魚鉢',
    category: 'pulse',
    categoryLabel: 'パルス (ユニーク)',
    slot: 'weapon2',
    baseId: 'pulse_emitter',
    goldPart: 'pulse',
    uniqueModDefs: [
      { id: 'uniqueCritChanceIncPct', min: 200, max: 400, decimals: 0, fmt: (v) => `クリティカル確率 ${v}%増加` },
      { id: 'uniqueCritMultLocked100', min: 1, max: 1, decimals: 0, fmt: () => 'クリティカル倍率は100%である' },
    ],
    flavor:
      '「急所を貫く精度だけは完璧だが、余分な破壊力をすべて電磁干渉へ逃がしてしまう。『壊すためじゃない、止めるための光だ』――かつて母星の都市警備隊が採用した規格の成れの果て。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'emDamage', 'pulseDamage'],
    testEnhance: 10,
  },
  uniq_pulse_lastround: {
    id: 'uniq_pulse_lastround',
    name: 'メギドロン',
    category: 'pulse',
    categoryLabel: 'パルス (ユニーク)',
    slot: 'weapon2',
    baseId: 'pulse_emitter',
    goldPart: 'pulse',
    uniqueModDefs: [
      {
        id: 'localLastRoundDmgMorePct',
        min: 200,
        max: 200,
        decimals: 0,
        isLocal: true,
        fmt: (v) => `この武器の弾丸が残り1の時、この武器のダメージ ${v}%上昇`,
      },
    ],
    flavor:
      '「最後の一発だけ、安全弁が物理的に焼き切れる構造になっている。42番（COMPRESSOR）は『終わる直前がいちばん明るいのは、星も兵器も同じだな』と静かに言った。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'freeAmmoChancePct', 'reloadSpeed', 'critChance'],
    testEnhance: 10,
  },

  // ---------------- ビーム (3種) ----------------
  uniq_beam_leech: {
    id: 'uniq_beam_leech',
    name: '血熱還流炉',
    category: 'beam',
    categoryLabel: 'ビーム (ユニーク)',
    slot: 'weapon1',
    baseId: 'beam',
    goldPart: 'beam',
    uniqueModDefs: [
      {
        id: 'uniqueHeatLeechHighestPct',
        min: 3,
        max: 3,
        decimals: 0,
        fmt: (v) => `現在与えている最も高い熱ダメージの${v}%に等しい値を、ライフとして回復する`,
      },
    ],
    flavor:
      '「標的が溶ける輻射熱を回収し、自機の装甲修復へ回し続ける循環部門の禁忌炉心。『熱を奪われるくらいなら、奪い返すまでだ』――凍りついた星へ送られるはずだった最後の希望。」',
    testAffixIds: ['localBaseDamagePct', 'localBaseSpeedPct', 'thermalDamage', 'allAttackArea', 'maxHp'],
    testEnhance: 10,
  },
  uniq_beam_accel: {
    id: 'uniq_beam_accel',
    name: '忘却のソーダ水',
    category: 'beam',
    categoryLabel: 'ビーム (ユニーク)',
    slot: 'weapon1',
    baseId: 'beam',
    goldPart: 'beam',
    uniqueModDefs: [
      { id: 'localHeatSpeedMorePct', min: 100, max: 150, decimals: 0, isLocal: true, fmt: (v) => `この武器の熱ダメージが ${v}%加速する` },
      { id: 'localHeatEnergyCostIncPct', min: 500, max: 500, decimals: 0, isLocal: true, fmt: (v) => `消費エネルギー ${v}%増加` },
    ],
    flavor:
      '「冷却液の代わりに高圧反応剤をそのまま炉へ注ぎ込む、文字通りの使い捨て照射器。17番（HEATER）は『一瞬で燃え尽きるなら、それも悪くないさ』と満足そうに笑った。」',
    testAffixIds: ['localBaseDamagePct', 'thermalDamage', 'maxEnergy', 'energyRegen'],
    testEnhance: 10,
  },
  uniq_beam_incin: {
    id: 'uniq_beam_incin',
    name: 'サルフォリア',
    category: 'beam',
    categoryLabel: 'ビーム (ユニーク)',
    slot: 'weapon1',
    baseId: 'beam',
    goldPart: 'beam',
    uniqueModDefs: [
      {
        id: 'heatCritGrantsIncinerator',
        min: 1,
        max: 1,
        decimals: 0,
        fmt: () => '熱ダメージでクリティカルを発生させた時、焼却者スタックを得る',
      },
    ],
    flavor:
      '「量子炉心の揺らぎを焼却回路へ逆流させる異端レンズ。循環部門の技師は『母星の空が最後に紅く焼けた瞬間と、同じ波長だ』と言い残してログを閉じた。」',
    testAffixIds: ['localBaseDamagePct', 'thermalDamage', 'critChance', 'critMultiplier', 'energyRegen'],
    testEnhance: 10,
  },

  // ---------------- 翼 (3種) ----------------
  uniq_wing_phantom: {
    id: 'uniq_wing_phantom',
    name: '虚空見切りの翼',
    category: 'wing',
    categoryLabel: '翼 (ユニーク)',
    slot: 'wing',
    baseId: 'wing_aero',
    goldPart: 'wing',
    uniqueModDefs: [
      { id: 'dodgeCountsAsEvade', min: 1, max: 1, decimals: 0, fmt: () => '回避時、敵の攻撃を回避したと見なされる' },
    ],
    flavor:
      '「センサー上の仮想弾幕を自機で投影し、回避動作そのものを『極限の見切り』と誤認させる欺瞞翼。33番（TWIN）の片割れは『空振りを手柄にするとは、人間らしい発想だな』と嗤った。」',
    testAffixIds: ['dodgeCooldownEff', 'dodgeInvuln', 'moveSpeed', 'critChance', 'critMultiplier'],
    testEnhance: 0,
  },
  uniq_wing_breakwave: {
    id: 'uniq_wing_breakwave',
    name: '五月の白い傘',
    category: 'wing',
    categoryLabel: '翼 (ユニーク)',
    slot: 'wing',
    baseId: 'wing_std',
    goldPart: 'wing',
    uniqueModDefs: [
      {
        id: 'evadeBreakWave',
        min: 1,
        max: 1,
        decimals: 0,
        fmt: () => '敵の攻撃を回避した時、自機を中心に波動（基礎半径300px）が発生し、ヒットした敵をブレイクする',
      },
    ],
    flavor:
      '「すり抜けた瞬間の気圧差を電磁破砕波へ変える試作翼。出荷先の星には、かつて雨が降る季節があったらしい。記録庫の映像では、人々が白い布を広げて空を見上げていた。」',
    testAffixIds: ['dodgeCooldownEff', 'dodgeInvuln', 'allAttackArea', 'breakDamageMult', 'postureDamage'],
    testEnhance: 0,
  },
  uniq_wing_uturn: {
    id: 'uniq_wing_uturn',
    name: 'アエギスヴェール',
    category: 'wing',
    categoryLabel: '翼 (ユニーク)',
    slot: 'wing',
    baseId: 'wing_aero',
    goldPart: 'wing',
    uniqueModDefs: [
      {
        id: 'uTurnParryBarrier',
        min: 1,
        max: 1,
        decimals: 0,
        fmt: () => 'Uターン時、パリィ判定を持つ短い弧のバリアを2秒間設置する（クールダウン3秒）',
      },
    ],
    flavor:
      '「急制動の慣性をそのまま空間へ固定し、二秒だけ揺るがぬ壁を刻む翼。整備班長タニモトは『逃げ腰の切り返しを反撃に変えるとはな、臆病者の傑作だ』と珍しく褒めていた。」',
    testAffixIds: ['moveSpeed', 'shieldDiameter', 'postureDamage', 'breakDamageMult', 'maxHp'],
    testEnhance: 0,
  },

  // ---------------- ブースター (3種) ----------------
  uniq_booster_no_dodge: {
    id: 'uniq_booster_no_dodge',
    name: '不動炉心・無限循環',
    category: 'booster',
    categoryLabel: 'ブースター (ユニーク)',
    slot: 'booster',
    baseId: 'booster_ion',
    goldPart: 'booster',
    uniqueModDefs: [
      { id: 'cannotDodge', min: 1, max: 1, decimals: 0, fmt: () => '回避できない' },
      {
        id: 'uniqueEnergyRegenPctPerSec',
        min: 80,
        max: 100,
        decimals: 0,
        fmt: (v) => `毎秒最大エネルギーの ${v}%を自動回復する`,
      },
    ],
    flavor:
      '「緊急回避スラスターを丸ごと撤去し、空いた容積へ直結式エネルギー還流管を押し込んだ狂気の推進器。『避けるな、受け止めて焼き切れ』――要塞計画末期の焦燥が滲む。」',
    testAffixIds: ['maxEnergy', 'energyRegen', 'dmgReductionPct', 'maxHp'],
    testEnhance: 0,
  },
  uniq_booster_fast: {
    id: 'uniq_booster_fast',
    name: '鉛筆削りの羽音',
    category: 'booster',
    categoryLabel: 'ブースター (ユニーク)',
    slot: 'booster',
    baseId: 'booster_ion',
    goldPart: 'booster',
    uniqueModDefs: [
      { id: 'uniqueMoveSpeedMorePct', min: 80, max: 100, decimals: 0, fmt: (v) => `移動速度 ${v}%上昇` },
    ],
    flavor:
      '「リミッターの封印が四百万年前に錆び落ち、常時全開で唸り続ける推進器。88番（SHOOTING STAR）は『これくらいの速度があれば、星の光にも追いつける気がしたんだ』と語った。」',
    testAffixIds: ['moveSpeed', 'dodgeCooldownEff', 'allAttackSpeed', 'critChance', 'energyRegen'],
    testEnhance: 0,
  },
  uniq_booster_heavy: {
    id: 'uniq_booster_heavy',
    name: 'バルドルガ',
    category: 'booster',
    categoryLabel: 'ブースター (ユニーク)',
    slot: 'booster',
    baseId: 'booster_std',
    goldPart: 'booster',
    uniqueModDefs: [
      { id: 'uniqueMoveSpeedLessPct', min: 50, max: 50, decimals: 0, fmt: (v) => `移動速度 ${v}%低下` },
      { id: 'uniqueMaxHpFlat', min: 500, max: 700, decimals: 0, fmt: (v) => `最大ライフ +${v}` },
    ],
    flavor:
      '「推進器というより、装甲隔壁そのものを背負うための鉄塊。母星最後の防衛線では、一歩も退けぬ重装機たちが盾となり、そのまま灰の海に沈んだという。」',
    testAffixIds: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec'],
    testEnhance: 0,
  },

  // ---------------- システムコア (3種) ----------------
  uniq_core_charges: {
    id: 'uniq_core_charges',
    name: '三極共鳴核',
    category: 'core',
    categoryLabel: 'システムコア (ユニーク)',
    slot: 'core',
    baseId: 'core_quantum',
    goldPart: 'core',
    uniqueModDefs: [
      { id: 'allChargeMaxAdd', min: 2, max: 2, decimals: 0, fmt: (v) => `すべてのチャージ上限 +${v}` },
    ],
    flavor:
      '「達人・覇者・鉄人の三回路を無理やり同軸へ束ねた極限中枢。演算部門主任レンと駆動部門主任ケイが最後に交わした設計図の、誰にも試験されなかった第4案。」',
    testAffixIds: ['maxHp', 'dmgReductionPct', 'critChance', 'critMultiplier', 'allDamage'],
    testEnhance: 0,
  },
  uniq_core_ailment: {
    id: 'uniq_core_ailment',
    name: '冷めたスープの記憶',
    category: 'core',
    categoryLabel: 'システムコア (ユニーク)',
    slot: 'core',
    baseId: 'core_std',
    goldPart: 'core',
    uniqueModDefs: [
      { id: 'immuneToAilmentEffects', min: 1, max: 1, decimals: 0, fmt: () => '状態異常の影響を受けない' },
      { id: 'selfAlwaysTraumaMagnet', min: 1, max: 1, decimals: 0, fmt: () => '自機は外傷・帯磁状態である' },
    ],
    flavor:
      '「痛覚も過負荷警告もすべて遮断し、傷ついたまま動き続けるための虚無中枢。最終当直技師は通信の切れたモニターの前で、冷え切ったスープを一口だけ飲んだという。」',
    testAffixIds: ['maxHp', 'postureDamage', 'breakDamageMult', 'dmgReductionPct'],
    testEnhance: 0,
  },
  uniq_core_modboost: {
    id: 'uniq_core_modboost',
    name: 'オムニグリス',
    category: 'core',
    categoryLabel: 'システムコア (ユニーク)',
    slot: 'core',
    baseId: 'core_quantum',
    goldPart: 'core',
    uniqueModDefs: [
      { id: 'modEffectMorePct', min: 25, max: 40, decimals: 0, fmt: (v) => `MODの効果 ${v}%上昇` },
    ],
    flavor:
      '「規格外の帯域幅で武器MODボードへ過電圧を供給する黄金の量子中枢。出荷先の星で稼働していた最後の中継衛星から回収された、たったひとつの無傷な部品。」',
    testAffixIds: ['maxHp', 'dmgReductionPct', 'allDamage', 'critChance', 'critMultiplier'],
    testEnhance: 0,
  },
};

const UNIQUE_EQUIPMENT_LIST = Object.values(UNIQUE_EQUIPMENT_CATALOG);

function getUniqueDef(itemOrId) {
  if (!itemOrId) return null;
  if (typeof itemOrId === 'string') return UNIQUE_EQUIPMENT_CATALOG[itemOrId] || null;
  if (itemOrId.isUnique && itemOrId.uniqueId) return UNIQUE_EQUIPMENT_CATALOG[itemOrId.uniqueId] || null;
  return null;
}

function isGunSlotSaberItem(item) {
  const uDef = getUniqueDef(item);
  return Boolean(uDef && uDef.canEquipInGunSlot);
}

function getMaxNormalAffixCount(item) {
  if (!item || !item.isUnique) return 6;
  const uCount = Array.isArray(item.uniqueMods)
    ? item.uniqueMods.length
    : (getUniqueDef(item)?.uniqueModDefs?.length || 1);
  return Math.max(1, 6 - uCount);
}

function formatUniqueMod(uMod, uniqueId = null) {
  if (!uMod) return '';
  const uDef = uniqueId ? UNIQUE_EQUIPMENT_CATALOG[uniqueId] : null;
  let mDef = uDef ? (uDef.uniqueModDefs || []).find((d) => d.id === uMod.id) : null;
  if (!mDef) {
    for (const def of UNIQUE_EQUIPMENT_LIST) {
      const hit = (def.uniqueModDefs || []).find((d) => d.id === uMod.id);
      if (hit) {
        mDef = hit;
        break;
      }
    }
  }
  if (NS.i18n && !NS.i18n.isJa()) {
    const loc = NS.i18n.formatUniqueModText(uniqueId, uMod.id, uMod.value, mDef ? mDef.fmt : null);
    if (loc) return loc;
  }
  return mDef && typeof mDef.fmt === 'function' ? mDef.fmt(uMod.value) : `${uMod.id}: ${uMod.value}`;
}

function rollUniqueModValue(mDef, forceMax = false) {
  if (!mDef) return 1;
  const dec = mDef.decimals || 0;
  if (forceMax || mDef.min === mDef.max) {
    return dec > 0 ? Number(mDef.max.toFixed(dec)) : Math.round(mDef.max);
  }
  if (dec === 0) {
    return mDef.min + Math.floor(Math.random() * (mDef.max - mDef.min + 1));
  }
  const pow = Math.pow(10, dec);
  const lo = Math.round(mDef.min * pow);
  const hi = Math.round(mDef.max * pow);
  return (lo + Math.floor(Math.random() * (hi - lo + 1))) / pow;
}

// ============================================================
// 装備補正値（アフィックス）定義 & 5ティア分割
// ・最大値はスキルツリーのノータブルで増加できる最大値を基準に設定
// ・武器スロット2箇所のみ「ベース攻撃力(最大160%)」「ベース攻撃速度(最大25%)」が付与可能
// ・T5(最低) 〜 T1(最高) の5ティア分割（下限を最大値の約30%へ底上げし序盤でも実用的に）
// ============================================================
function makeTiers(minVal, maxVal, decimals = 0) {
  // 下限を最大値の約30%に底上げした上で均等に5分割: index 0 -> T5, index 4 -> T1, さらに T0（最大1.5倍・Rank XIV以降限定）を追加
  const tiers = [];
  const pow = Math.pow(10, decimals);
  const roundD = (n) => Math.round(n * pow) / pow;
  const effMin = Math.max(minVal, roundD(maxVal * 0.3));
  const step = (maxVal - effMin) / 5;
  const unitStep = decimals === 0 ? 1 : 1 / pow;
  for (let i = 0; i < 5; i++) {
    const tierNum = 5 - i; // 5, 4, 3, 2, 1
    let lo = i === 0 ? effMin : roundD(effMin + step * i + unitStep);
    let hi = i === 4 ? maxVal : roundD(effMin + step * (i + 1));
    if (lo > hi) lo = hi;
    tiers.push({ tier: tierNum, min: lo, max: hi });
  }
  const t0Lo = roundD(maxVal + unitStep);
  const t0Hi = Math.max(t0Lo, roundD(maxVal * 1.5));
  tiers.push({ tier: 0, min: t0Lo, max: t0Hi });
  return tiers;
}

const EQUIP_AFFIX_POOL = [
  // ---- 武器スロット専用（ローカルベース性能強化） ----
  {
    id: 'localBaseDamagePct',
    label: 'ベース攻撃力',
    weaponOnly: true,
    isLocal: true,
    unit: '%',
    decimals: 0,
    tiers: [
      { tier: 5, min: 40, max: 63 },
      { tier: 4, min: 64, max: 87 },
      { tier: 3, min: 88, max: 111 },
      { tier: 2, min: 112, max: 135 },
      { tier: 1, min: 136, max: 160 },
      { tier: 0, min: 161, max: 240 },
    ],
    weight: 18,
    fmt: (v) => `ベース攻撃力 +${v}%`,
  },
  {
    id: 'localBaseSpeedPct',
    label: 'ベース攻撃速度',
    weaponOnly: true,
    isLocal: true,
    unit: '%',
    decimals: 0,
    tiers: makeTiers(1, 25, 0),
    weight: 14,
    fmt: (v) => `ベース攻撃速度 +${v}%`,
  },

  // ---- スキルツリー由来ステータス（全5スロット共通） ----
  { id: 'maxHp', label: '最大ライフ', target: { bucket: 'maxHp', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 12, fmt: (v) => `最大ライフ${v}%増加` },
  { id: 'maxEnergy', label: '最大エネルギー', target: { bucket: 'maxEnergy', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 10, fmt: (v) => `最大エネルギー${v}%増加` },
  { id: 'energyRegen', label: 'エネルギー回復量', target: { bucket: 'energyRegen', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 30), weight: 11, fmt: (v) => `エネルギー回復量${v}%増加` },
  { id: 'allDamage', label: 'すべてのダメージ', target: { bucket: 'allDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 10, fmt: (v) => `すべてのダメージ${v}%増加` },
  { id: 'meleeDamage', label: '近接ダメージ', target: { bucket: 'meleeDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 9, fmt: (v) => `近接ダメージ${v}%増加` },
  { id: 'gunDamage', label: '機銃ダメージ', target: { bucket: 'gunDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 9, fmt: (v) => `機銃ダメージ${v}%増加` },
  { id: 'rifleDamage', label: 'ライフルダメージ', target: { bucket: 'rifleDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 25), weight: 7, fmt: (v) => `ライフルダメージ${v}%増加` },
  { id: 'missileDamage', label: 'ミサイルダメージ', target: { bucket: 'missileDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 25), weight: 7, fmt: (v) => `ミサイルダメージ${v}%増加` },
  { id: 'pulseDamage', label: 'パルスダメージ', target: { bucket: 'pulseDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 25), weight: 7, fmt: (v) => `パルスダメージ${v}%増加` },
  { id: 'thermalDamage', label: '熱ダメージ', target: { damageType: 'thermal', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 8, fmt: (v) => `熱ダメージ${v}%増加` },
  { id: 'physicalDamage', label: '物理ダメージ', target: { damageType: 'physical', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 8, fmt: (v) => `物理ダメージ${v}%増加` },
  { id: 'explosiveDamage', label: '爆破ダメージ', target: { damageType: 'explosive', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 7, fmt: (v) => `爆破ダメージ${v}%増加` },
  { id: 'emDamage', label: '電磁ダメージ', target: { damageType: 'em', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 7, fmt: (v) => `電磁ダメージ${v}%増加` },
  { id: 'allAttackSpeed', label: 'すべての攻撃速度', target: { bucket: 'allAttackSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 10, fmt: (v) => `すべての攻撃速度${v}%増加` },
  { id: 'gunAttackSpeed', label: '機銃攻撃速度', target: { bucket: 'gunAttackSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `機銃攻撃速度${v}%増加` },
  { id: 'meleeSpeed', label: '近接攻撃速度', target: { bucket: 'meleeSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `近接攻撃速度${v}%増加` },
  { id: 'allAttackArea', label: 'すべての攻撃範囲', target: { bucket: 'allAttackArea', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 9, fmt: (v) => `すべての攻撃範囲${v}%増加` },
  { id: 'meleeRange', label: '近接攻撃射程', target: { bucket: 'meleeRange', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 7, fmt: (v) => `近接攻撃射程${v}%増加` },
  { id: 'meleeArc', label: '近接攻撃角度', target: { bucket: 'meleeArc', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 6, fmt: (v) => `近接攻撃角度${v}%増加` },
  { id: 'gunRange', label: '機銃射程', target: { bucket: 'gunRange', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `機銃射程${v}%増加` },
  { id: 'gunArea', label: '機銃攻撃範囲', target: { bucket: 'gunArea', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `機銃攻撃範囲${v}%増加` },
  { id: 'allProjectileSpeed', label: 'すべての弾速', target: { bucket: 'allProjectileSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 8, fmt: (v) => `すべての弾速${v}%増加` },
  { id: 'magazineSize', label: 'マガジンサイズ', target: { bucket: 'magazineSize', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 8, fmt: (v) => `マガジンサイズ${v}%増加` },
  { id: 'reloadSpeed', label: 'リロード速度', target: { bucket: 'reloadSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 8, fmt: (v) => `リロード速度${v}%増加` },
  { id: 'freeAmmoChancePct', label: '弾丸無消費確率', target: { prop: 'freeAmmoChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `${v}%の確率で弾丸を消費しない` },
  { id: 'instantReloadChancePct', label: '即時リロード確率', target: { prop: 'instantReloadChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `${v}%の確率でリロードが即時完了する` },
  { id: 'postureDamage', label: '体幹ダメージ', target: { bucket: 'postureDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 10, fmt: (v) => `体幹ダメージ${v}%増加` },
  { id: 'breakDamageMult', label: '対ブレイク倍率', target: { bucket: 'breakDamageMult', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 9, fmt: (v) => `対ブレイク倍率${v}%増加` },
  { id: 'dodgeCooldownEff', label: '回避クールダウン効率', target: { bucket: 'dodgeCooldownEff', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 9, fmt: (v) => `回避クールダウン効率${v}%増加` },
  { id: 'dodgeInvuln', label: '回避無敵時間', target: { bucket: 'dodgeInvuln', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `回避無敵時間${v}%増加` },
  { id: 'moveSpeed', label: '移動速度', target: { bucket: 'moveSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 10, fmt: (v) => `移動速度${v}%増加` },
  { id: 'shieldDiameter', label: 'シールド直径', target: { bucket: 'shieldDiameter', kind: 'flat' }, unit: '', tiers: makeTiers(6, 70), weight: 7, fmt: (v) => `シールド直径+${v}` },
  { id: 'dmgReductionPct', label: 'ダメージ軽減', target: { prop: 'dmgReductionPct' }, unit: '%', tiers: makeTiers(1, 10), weight: 9, fmt: (v) => `ダメージ軽減+${v}%` },
  { id: 'lifeRegenPctPerSec', label: '毎秒ライフ自動回復', target: { prop: 'lifeRegenPctPerSec' }, unit: '%', decimals: 1, tiers: makeTiers(0.1, 2.0, 1), weight: 8, fmt: (v) => `毎秒最大ライフの${v}%を自動回復` },
  { id: 'repairHealAmount', label: 'リペア回復量', target: { bucket: 'repairHealAmount', kind: 'inc' }, unit: '%', tiers: makeTiers(2, 20), weight: 7, fmt: (v) => `リペア回復量${v}%増加` },
  { id: 'meleeLeechPct', label: '近接ライフ吸収', target: { prop: 'meleeLeechPct' }, unit: '%', tiers: makeTiers(1, 10), weight: 6, fmt: (v) => `近接ダメージの${v}%をライフとして吸収` },
  { id: 'ailmentAvoidChancePct', label: '状態異常回避確率', target: { prop: 'ailmentAvoidChancePct' }, unit: '%', tiers: makeTiers(1, 30), weight: 6, fmt: (v) => `状態異常回避確率+${v}%` },
  { id: 'ailmentThresholdIncPct', label: '状態異常閾値', target: { prop: 'ailmentThresholdIncPct' }, unit: '%', tiers: makeTiers(1, 30), weight: 6, fmt: (v) => `状態異常閾値${v}%増加` },
  { id: 'traumaChancePct', label: '外傷確率', target: { prop: 'traumaChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `外傷確率+${v}%` },
  { id: 'magnetChancePct', label: '帯磁確率', target: { prop: 'magnetChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `帯磁確率+${v}%` },
  { id: 'aftershockChancePct', label: '余波確率', target: { prop: 'aftershockChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `余波確率+${v}%` },
  { id: 'critChance', label: 'クリティカル確率', target: { bucket: 'critChance', kind: 'inc' }, unit: '%', tiers: makeTiers(2, 20), weight: 8, fmt: (v) => `クリティカル確率${v}%増加` },
  { id: 'critMultiplier', label: 'クリティカル倍率', target: { bucket: 'critMultiplier', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `クリティカル倍率${v}%増加` },
  { id: 'attrCalc', label: '演算', target: { attribute: 'calc' }, unit: '', tiers: makeTiers(1, 25), weight: 9, fmt: (v) => `演算+${v}` },
  { id: 'attrDrive', label: '駆動', target: { attribute: 'drive' }, unit: '', tiers: makeTiers(1, 25), weight: 9, fmt: (v) => `駆動+${v}` },
  { id: 'attrCirc', label: '循環', target: { attribute: 'circ' }, unit: '', tiers: makeTiers(1, 25), weight: 9, fmt: (v) => `循環+${v}` },
];

const EQUIP_AFFIX_MAP = Object.fromEntries(EQUIP_AFFIX_POOL.map((a) => [a.id, a]));

// 武器種ごとの死に補正除外リスト（スマートロール）
const WEAPON_EXCLUDED_AFFIXES = {
  saber: new Set([
    'gunDamage', 'rifleDamage', 'missileDamage', 'pulseDamage',
    'thermalDamage', 'explosiveDamage', 'emDamage',
    'gunAttackSpeed', 'gunRange', 'gunArea', 'allProjectileSpeed',
    'magazineSize', 'reloadSpeed', 'freeAmmoChancePct', 'instantReloadChancePct',
    'magnetChancePct', 'aftershockChancePct',
  ]),
  beam: new Set([
    'meleeDamage', 'gunDamage', 'rifleDamage', 'missileDamage', 'pulseDamage',
    'physicalDamage', 'explosiveDamage', 'emDamage',
    'meleeSpeed', 'gunAttackSpeed', 'meleeRange', 'meleeArc', 'gunRange', 'gunArea', 'allProjectileSpeed',
    'magazineSize', 'reloadSpeed', 'freeAmmoChancePct', 'instantReloadChancePct',
    'meleeLeechPct', 'traumaChancePct', 'magnetChancePct', 'aftershockChancePct',
  ]),
  rifle: new Set([
    'meleeDamage', 'missileDamage', 'pulseDamage',
    'thermalDamage', 'explosiveDamage', 'emDamage',
    'meleeSpeed', 'meleeRange', 'meleeArc', 'meleeLeechPct',
    'magnetChancePct', 'aftershockChancePct',
  ]),
  missile_pod: new Set([
    'meleeDamage', 'rifleDamage', 'pulseDamage',
    'thermalDamage', 'physicalDamage', 'emDamage',
    'meleeSpeed', 'meleeRange', 'meleeArc', 'meleeLeechPct',
    'traumaChancePct', 'magnetChancePct',
  ]),
  pulse_emitter: new Set([
    'meleeDamage', 'rifleDamage', 'missileDamage',
    'thermalDamage', 'physicalDamage', 'explosiveDamage',
    'meleeSpeed', 'meleeRange', 'meleeArc', 'meleeLeechPct', 'allProjectileSpeed',
    'traumaChancePct', 'aftershockChancePct',
  ]),
};

function isAffixAllowedForEquipment(affixDef, baseId, slot) {
  if (!affixDef) return false;
  const isWeapon = slot === 'weapon1' || slot === 'weapon2';
  if (affixDef.weaponOnly && !isWeapon) return false;
  if (isWeapon && baseId && WEAPON_EXCLUDED_AFFIXES[baseId]) {
    if (WEAPON_EXCLUDED_AFFIXES[baseId].has(affixDef.id)) return false;
  }
  return true;
}

function formatEquipAffix(affix) {
  const def = EQUIP_AFFIX_MAP[affix.id];
  if (!def) return `${affix.id}: ${affix.value}`;
  if (NS.i18n && !NS.i18n.isJa()) {
    const loc = NS.i18n.formatAffixText(affix.id, affix.value, def.fmt);
    if (loc) return loc;
  }
  return def.fmt(affix.value);
}

/**
 * 装備の補正数ロール（1〜6個）
 * ・ランクによって上限が固定されるのではなく、確率分布に強いバイアスを掛ける
 * ・ランクIでも2〜3個が標準で出て更新意欲を保ち、ランクXVIでは5個が非常に高い
 * ・6個は全ランク通して激レア
 */
function rollEquipAffixCount(rank, sixAffixMult = 1) {
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
  const t = (r - 1) / (MAX_KEY_RANK - 1); // 0..1
  // 6個は激レア（ランクI: 0.12% 〜 ランクXVI: 1.8%）
  const sixChance = (0.0012 + 0.0168 * Math.pow(t, 1.8)) * Math.max(1, sixAffixMult);
  if (Math.random() < sixChance) return 6;

  // 1..5個の中心値が 2.3 -> 5.0 に推移（Rank I でも2〜3個が主力）
  const center = 2.3 + t * 2.7;
  const sigma = 0.78;
  const weights = [1, 2, 3, 4, 5].map((k) => Math.exp(-Math.pow((k - center) / sigma, 2)) + 0.008);
  return rollWeightedIndex(weights) + 1;
}

/**
 * 装備アフィックスのティアロール（5〜1、さらに Rank XIV 以降は低確率で T0）
 * ・ランクIでもT4/T3が現実的に混ざり、ランクXVIではT1が非常に高い
 * ・allowT0=false（追加パッチ等）では T0 は出現しない
 */
function rollEquipAffixTier(rank, highTierBonusPct = 0, opts = {}) {
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
  const allowT0 = opts.allowT0 !== false;
  if (allowT0 && r >= 14) {
    // Rank XIV: 1.5% / Rank XV: 3.0% / Rank XVI: 5.0%（高ティア率ボーナスで微増）
    const baseT0 = r === 14 ? 0.015 : r === 15 ? 0.03 : 0.05;
    const t0Chance = Math.min(0.12, baseT0 * (1 + Math.max(0, highTierBonusPct) / 200));
    if (Math.random() < t0Chance) return 0;
  }
  const effectiveR = Math.min(MAX_KEY_RANK, r + (highTierBonusPct / 100) * 2.5);
  const t = (effectiveR - 1) / (MAX_KEY_RANK - 1); // 0..1
  // 中心値が 4.65 -> 1.0 に推移
  const center = 4.65 - t * 3.65;
  const sigma = 0.85;
  const tierList = [5, 4, 3, 2, 1];
  const weights = tierList.map((tier) => Math.exp(-Math.pow((tier - center) / sigma, 2)) + 0.012);
  return tierList[rollWeightedIndex(weights)];
}

function rollAffixValueForTier(def, tierNum) {
  const tInfo = (def.tiers || []).find((x) => x.tier === tierNum) || def.tiers[0];
  if (!tInfo) return 1;
  const dec = def.decimals || 0;
  if (dec === 0) {
    return tInfo.min + Math.floor(Math.random() * (tInfo.max - tInfo.min + 1));
  }
  const pow = Math.pow(10, dec);
  const lo = Math.round(tInfo.min * pow);
  const hi = Math.round(tInfo.max * pow);
  return (lo + Math.floor(Math.random() * (hi - lo + 1))) / pow;
}

// ============================================================
// 武器強化計算（+15%複利・成功率・コスト）
// ============================================================
function getEnhanceDamageMult(enhanceLevel) {
  const lv = Math.max(0, Math.floor(Number(enhanceLevel) || 0));
  return Math.pow(1.15, lv);
}

function getEnhanceSuccessRatePct(currentLevel) {
  const target = Math.max(1, Math.floor(Number(currentLevel) || 0) + 1);
  if (target <= 5) {
    // +1: 100%, +2: 90%, +3: 80%, +4: 70%, +5: 60%（低下率を緩やかに）
    return 110 - target * 10;
  }
  // +6以降も緩やかに減衰（毎段階0.78倍・0にはならない）
  const raw = 60 * Math.pow(0.78, target - 5);
  return Math.max(0.1, Math.round(raw * 10) / 10);
}

function getEnhanceCost(currentLevel) {
  const target = Math.max(1, Math.floor(Number(currentLevel) || 0) + 1);
  if (target <= 5) {
    const costTable = [0, 250, 700, 1600, 3400, 6800];
    return costTable[target] || 6800;
  }
  // +6以降は指数＋二次で大きく上昇
  const over = target - 5;
  const raw = 6800 * Math.pow(1.62, over) + 2500 * over * over;
  return Math.round(raw / 50) * 50;
}

// ============================================================
// 5種のパッチ（装備強化用消費アイテム）
// ============================================================
const PATCH_CATALOG = {
  modify: {
    id: 'modify',
    name: '修正パッチ',
    en: 'MODIFY PATCH',
    icon: '🔄',
    color: '#38d9ff',
    weight: 28,
    needsAffix: true,
    weaponOnly: false,
    desc: '選択した補正のティアを維持したまま、別の種類の補正に変更する。',
  },
  adjust: {
    id: 'adjust',
    name: '調整パッチ',
    en: 'ADJUST PATCH',
    icon: '🎚',
    color: '#34d399',
    weight: 28,
    needsAffix: true,
    weaponOnly: false,
    desc: '選択した補正のティアと種類を維持したまま、数値ロールを再抽選する。',
  },
  improve: {
    id: 'improve',
    name: '改善パッチ',
    en: 'IMPROVE PATCH',
    icon: '⬆',
    color: '#fbbf24',
    weight: 18,
    needsAffix: true,
    weaponOnly: false,
    desc: '確率で選択した補正のティアを1段階上昇させる。低ティアほど成功しやすい。ティア1まで上昇させることができる。',
  },
  add: {
    id: 'add',
    name: '追加パッチ',
    en: 'ADD PATCH',
    icon: '➕',
    color: '#c084fc',
    weight: 15,
    needsAffix: false,
    weaponOnly: false,
    desc: '確率で装備の補正を1つ増やす。補正が少ないほど成功しやすい。最大6つまで増やすことができる。',
  },
  expand: {
    id: 'expand',
    name: '増設パッチ',
    en: 'EXPAND PATCH',
    icon: '🧩',
    color: '#f472b6',
    weight: 11,
    needsAffix: false,
    weaponOnly: true,
    desc: '確率で武器のMOD装備枠を1枠増やす。枠が少ないほど成功しやすい。最大12枠まで増やすことができる。',
  },
};

const PATCH_LIST = Object.values(PATCH_CATALOG);

function getImprovePatchRatePct(currentTier) {
  const t = Math.max(1, Math.min(5, Math.floor(Number(currentTier) || 5)));
  if (t <= 1) return 0;
  const table = { 5: 65, 4: 40, 3: 18, 2: 5 };
  return table[t] || 5;
}

function getExpandPatchRatePct(currentExtraCount) {
  const c = Math.max(0, Math.floor(Number(currentExtraCount) || 0));
  if (c >= 4) return 0;
  const table = [30, 15, 7, 3];
  return table[c] || 3;
}

function getAddPatchRatePct(currentAffixCount) {
  const c = Math.max(0, Math.floor(Number(currentAffixCount) || 0));
  if (c >= 6) return 0;
  const table = [90, 75, 55, 35, 15, 5];
  return table[c] || 5;
}

// ============================================================
// 17段階マイルストーン定義（通常M1-11 + ランクI〜XVI M1-11）
// ※ マイルストーンの報酬ゴールドはすべて廃止
// ============================================================
const MILESTONE_DEFS = [
  {
    stage: 0,
    rank: 0,
    title: '通常ミッション全制覇（M1〜M11）',
    shortLabel: 'NORMAL',
    unlocks: ['エンドゲーム解放（ミッションキー機能）', 'ショップ「MOD販売」解放', 'ロードアウト枠 1 解放'],
    rewardSummary: 'M1キーI 確定ドロップ / MOD販売解放 / ロードアウト1枠',
    effects: { loadoutSlotsAdd: 1, unlockModShop: true, unlockEndgame: true },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 1,
    rank: 1,
    title: 'ランク I 全制覇（M1〜M11）',
    shortLabel: 'RANK I',
    unlocks: ['ショップ「武器強化」解放（最大 +1）', '⚡ ランダムイベント解放：オーバードライブ・ビーコン（最大1基）'],
    rewardSummary: '武器強化解放（+1） / オーバードライブ・ビーコン解放',
    effects: { enhanceCap: 1, overdriveMaxCount: 1 },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 2,
    rank: 2,
    title: 'ランク II 全制覇（M1〜M11）',
    shortLabel: 'RANK II',
    unlocks: [
      '★ スターゲイザーポイント +1（上級職ツリー・計1pt）',
      '機体ロードアウトスロット +1（計2枠）',
      '永続: 装備ドロップ率 +10%',
    ],
    rewardSummary: '★ スターゲイザーPt +1 / ロードアウト枠 +1 / 永続: 装備ドロップ率 +10%',
    effects: { loadoutSlotsAdd: 1, equipDropPct: 10 },
    oneTime: { gold: 0, sp: 0, stargazer: 1 },
  },
  {
    stage: 3,
    rank: 3,
    title: 'ランク III 全制覇（M1〜M11）',
    shortLabel: 'RANK III',
    unlocks: ['🧩 パッチターミナル解放', 'ミッションで「パッチ（全5種）」が出現するようになる'],
    rewardSummary: 'パッチターミナル解放 / パッチ出現解禁',
    effects: { unlockPatchTerminal: true },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 4,
    rank: 4,
    title: 'ランク IV 全制覇（M1〜M11）',
    shortLabel: 'RANK IV',
    unlocks: ['武器強化上限 +2 解放', '⚠ 異常フレーム乱入「BUG-404」解放（最大1体）', '永続: MODドロップ率 +10%'],
    rewardSummary: '武器強化 +2 / 乱入「BUG-404」解放 / MOD率 +10%',
    effects: { enhanceCap: 2, modDropPct: 10, unlockAnomalyBug: true, anomalyMaxCount: 1 },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 5,
    rank: 5,
    title: 'ランク V 全制覇（M1〜M11）',
    shortLabel: 'RANK V',
    unlocks: [
      '⚡ ショップ「イレギュラーMOD」解放（データシャードでMODをイレギュラー化）',
      '機体ロードアウトスロット +1（計3枠）',
      '永続: MODショップリロール費用 -20%',
    ],
    rewardSummary: 'イレギュラーMOD解放 / ロードアウト枠 +1 / MODショップリロール -20%',
    effects: { unlockIrregularMod: true, loadoutSlotsAdd: 1, shopRerollDiscountPct: 20 },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 6,
    rank: 6,
    title: 'ランク VI 全制覇（M1〜M11）',
    shortLabel: 'RANK VI',
    unlocks: ['⚠ 異常フレーム乱入「ERR-500」追加解放（全2種）', '永続: パッチドロップ率 +15%', 'ボーナス +2 SP'],
    rewardSummary: '乱入「ERR-500」追加 / パッチ率 +15% / +2 SP',
    effects: { patchDropPct: 15, unlockAnomalyError: true },
    oneTime: { gold: 0, sp: 2, stargazer: 0 },
  },
  {
    stage: 7,
    rank: 7,
    title: 'ランク VII 全制覇（M1〜M11）',
    shortLabel: 'RANK VII',
    unlocks: ['武器強化上限 +3 解放', '⚡ オーバードライブ・ビーコン拡張（1ミッション最大2基・二重起動可）'],
    rewardSummary: '武器強化 +3 / ビーコン最大2基へ拡張',
    effects: { enhanceCap: 3, overdriveMaxCount: 2 },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 8,
    rank: 8,
    title: 'ランク VIII 全制覇（M1〜M11）',
    shortLabel: 'RANK VIII',
    unlocks: ['機体ロードアウトスロット +1（計4枠）', '★ スターゲイザーポイント +1（計2pt）', '永続: 高ティア率 +10%'],
    rewardSummary: '★ スターゲイザーPt +1 / ロードアウト枠 +1 / 永続: 高ティア率 +10%',
    effects: { loadoutSlotsAdd: 1, highTierBonusPct: 10 },
    oneTime: { gold: 0, sp: 0, stargazer: 1 },
  },
  {
    stage: 9,
    rank: 9,
    title: 'ランク IX 全制覇（M1〜M11）',
    shortLabel: 'RANK IX',
    unlocks: ['⚠ 異常フレーム乱入数拡張（1ミッション最大2体）', '永続: 装備ドロップ率 +10%', 'ボーナス +2 SP'],
    rewardSummary: '異常乱入最大2体 / 装備率 +10% / +2 SP',
    effects: { equipDropPct: 10, anomalyMaxCount: 2 },
    oneTime: { gold: 0, sp: 2, stargazer: 0 },
  },
  {
    stage: 10,
    rank: 10,
    title: 'ランク X 全制覇（M1〜M11）',
    shortLabel: 'RANK X',
    unlocks: ['武器強化上限 +4 解放', '永続: 装備ドロップ率 +15%'],
    rewardSummary: '武器強化上限 +4 / 永続: 装備ドロップ率 +15%',
    effects: { enhanceCap: 4, equipDropPct: 15 },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 11,
    rank: 11,
    title: 'ランク XI 全制覇（M1〜M11）',
    shortLabel: 'RANK XI',
    unlocks: ['機体ロードアウトスロット +1（計5枠）', '永続: MODドロップ率 +15%'],
    rewardSummary: 'ロードアウト枠 +1 / 永続: MODドロップ率 +15%',
    effects: { loadoutSlotsAdd: 1, modDropPct: 15 },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 12,
    rank: 12,
    title: 'ランク XII 全制覇（M1〜M11）',
    shortLabel: 'RANK XII',
    unlocks: ['⚠ 異常フレーム乱入数拡張（1ミッション最大3体）', '永続: パッチドロップ率 +20%', 'ボーナス +3 SP'],
    rewardSummary: '異常乱入最大3体 / パッチ率 +20% / +3 SP',
    effects: { patchDropPct: 20, anomalyMaxCount: 3 },
    oneTime: { gold: 0, sp: 3, stargazer: 0 },
  },
  {
    stage: 13,
    rank: 13,
    title: 'ランク XIII 全制覇（M1〜M11）',
    shortLabel: 'RANK XIII',
    unlocks: ['武器強化上限 +5 解放', '★ スターゲイザーポイント +1（計3pt）'],
    rewardSummary: '★ スターゲイザーPt +1 / 武器強化上限 +5',
    effects: { enhanceCap: 5 },
    oneTime: { gold: 0, sp: 0, stargazer: 1 },
  },
  {
    stage: 14,
    rank: 14,
    title: 'ランク XIV 全制覇（M1〜M11）',
    shortLabel: 'RANK XIV',
    unlocks: ['機体ロードアウトスロット +1（計6枠）', '永続: キー追加ドロップ率 +20%'],
    rewardSummary: 'ロードアウト枠 +1 / 永続: キー追加ドロップ率 +20%',
    effects: { loadoutSlotsAdd: 1, keyDropPct: 20 },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
  {
    stage: 15,
    rank: 15,
    title: 'ランク XV 全制覇（M1〜M11）',
    shortLabel: 'RANK XV',
    unlocks: ['永続: 6補正（激レア）装備出現率 1.5倍', 'ボーナス +5 SP'],
    rewardSummary: '永続: 6補正装備率 1.5倍 / ボーナス +5 SP',
    effects: { sixAffixMult: 1.5 },
    oneTime: { gold: 0, sp: 5, stargazer: 0 },
  },
  {
    stage: 16,
    rank: 16,
    title: 'ランク XVI 全制覇（M1〜M11）',
    shortLabel: 'RANK XVI',
    unlocks: ['M12 エンドレスモード「無限試験」解放', '武器強化上限 完全解放（+6以上無制限）', '永続: 装備ドロップ率 +25%'],
    rewardSummary: 'M12 無限試験解放 / 武器強化上限撤廃（無制限） / 永続: 装備ドロップ率 +25%',
    effects: { enhanceCap: Infinity, equipDropPct: 25, unlockEndless: true },
    oneTime: { gold: 0, sp: 0, stargazer: 0 },
  },
];

// ============================================================
// EndgameManager（キー・装備品・強化・マイルストーン・ロードアウト・MODショップ）
// ============================================================
class EndgameManager {
  constructor() {
    this.nextKeyUid = 1;
    this.nextEquipUid = 1;

    // ミッションキー所持＆ミッション別挿入マップ（通常キー枠とUBERキー枠を完全分離）
    this.keys = [];
    this.insertedKeysByMission = {};
    this.insertedUberKeysByMission = {};
    this.keyTutorialSeen = false;
    this.patchTutorialSeen = false;
    this.onboardingGuides = {
      skillTree: false,
      mod: false,
      shop: false,
      missionKey: false,
      shopEnhance: false,
      stargazer: false,
      patchTerminal: false,
      shopIrregular: false,
    };
    this.skillTreeStartGuideDone = false;

    // 装備品インベントリ（5スロット）
    this.equipment = [];
    this.equippedSlots = {
      weapon1: null,
      weapon2: null,
      wing: null,
      booster: null,
      core: null,
    };

    // マイルストーン達成状況：rank (0..16) -> Set of cleared mission ids (1..11)
    this.rankCleared = {};
    this.claimedMilestones = new Set();
    this.stargazerPoints = 0;

    // パッチ（装備強化用消費アイテム5種）
    this.patches = { modify: 0, improve: 0, expand: 0, adjust: 0, add: 0 };

    // ショップ通知（強化解放・上限解放・MOD販売解放など）
    this.shopNotifications = []; // string[]

    // MOD販売ショップ（6枠・基地離脱でリロール・ゴールドリロールで+30%）
    this.modShopStock = [];
    this.modShopRerollCount = 0;
    this.modShopBaseRerollCost = 300;

    // 機体ロードアウトスロット
    this.loadouts = []; // [{ name, slots: { weapon1, weapon2, wing, booster, core } }]

    // ストーリー通信既読・アーカイブ記録＆既読管理
    this.seenStoryEvents = new Set();
    this.readArchiveIds = new Set();
    this.unlockedArchiveIds = new Set();
    this.seenBossLines = {}; // { [missionId]: string[] } 一度表示された全セリフパターンを保存
    this.seenUberBossLines = {}; // { [missionId]: string[] } UBERボス戦の全セリフパターンを保存
    this.endlessBestWave = 0; // M12 エンドレスモード最高クリアウェーブ数
    this.endlessBestBossKills = 0; // M12 エンドレスモード最高ボス撃破数

    // コレクション＆戦績レコード＆節目演出既読管理
    this.discoveredUniqueIds = new Set();
    this.seenMilestoneCinematics = new Set();
    this.combatRecords = this._createDefaultCombatRecords();

    // ルールベース・アイテムフィルター（装備・ミッションキー・MOD自動売却＆保護）
    this.itemFilter = this._createDefaultItemFilter();
    this.autoProtectUnique = true;

    this.listeners = new Set();
    this._load();
    this._loadItemFilter();
    this._ensureStarterEquipment();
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

  _flushSave() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    try {
      const rcObj = {};
      for (const [k, setVal] of Object.entries(this.rankCleared)) {
        rcObj[k] = Array.from(setVal);
      }
      localStorage.setItem(
        ENDGAME_SAVE_KEY,
        JSON.stringify({
          nextKeyUid: this.nextKeyUid,
          nextEquipUid: this.nextEquipUid,
          keys: this.keys,
          insertedKeysByMission: this.insertedKeysByMission,
          insertedUberKeysByMission: this.insertedUberKeysByMission,
          keyTutorialSeen: this.keyTutorialSeen,
          patchTutorialSeen: this.patchTutorialSeen,
          onboardingGuides: { ...this.onboardingGuides },
          skillTreeStartGuideDone: this.skillTreeStartGuideDone,
          equipment: this.equipment,
          equippedSlots: this.equippedSlots,
          rankCleared: rcObj,
          claimedMilestones: Array.from(this.claimedMilestones),
          stargazerPoints: this.stargazerPoints,
          patches: { ...this.patches },
          shopNotifications: this.shopNotifications,
          modShopStock: this.modShopStock,
          modShopRerollCount: this.modShopRerollCount,
          loadouts: this.loadouts,
          seenStoryEvents: Array.from(this.seenStoryEvents),
          readArchiveIds: Array.from(this.readArchiveIds),
          unlockedArchiveIds: Array.from(this.unlockedArchiveIds),
          seenBossLines: this.seenBossLines,
          seenUberBossLines: this.seenUberBossLines,
          endlessBestWave: this.endlessBestWave,
          endlessBestBossKills: this.endlessBestBossKills,
          discoveredUniqueIds: Array.from(this.discoveredUniqueIds),
          seenMilestoneCinematics: Array.from(this.seenMilestoneCinematics),
          combatRecords: this.combatRecords,
        })
      );
    } catch {
      // ignore
    }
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
    this._saveTimer = setTimeout(() => this._flushSave(), 140);
  }

  _load() {
    try {
      const raw = localStorage.getItem(ENDGAME_SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.nextKeyUid === 'number') this.nextKeyUid = Math.max(1, Math.floor(d.nextKeyUid));
      if (typeof d.nextEquipUid === 'number') this.nextEquipUid = Math.max(1, Math.floor(d.nextEquipUid));
      if (Array.isArray(d.keys)) this.keys = d.keys;
      if (d.insertedKeysByMission && typeof d.insertedKeysByMission === 'object') {
        this.insertedKeysByMission = { ...d.insertedKeysByMission };
      } else if (d.insertedKeyUid) {
        const legacyKey = this.keys.find((k) => k.uid === d.insertedKeyUid);
        if (legacyKey) this.insertedKeysByMission[String(legacyKey.missionId)] = legacyKey.uid;
      }
      if (d.insertedUberKeysByMission && typeof d.insertedUberKeysByMission === 'object') {
        this.insertedUberKeysByMission = { ...d.insertedUberKeysByMission };
      } else {
        this.insertedUberKeysByMission = {};
      }
      // 旧セーブ互換：通常キー枠にUBERキーが入っていたらUBER別枠へ移行
      for (const [mKey, uid] of Object.entries(this.insertedKeysByMission)) {
        const k = this.keys.find((x) => x.uid === uid);
        if (k && k.isUber) {
          if (!this.insertedUberKeysByMission[mKey]) this.insertedUberKeysByMission[mKey] = uid;
          delete this.insertedKeysByMission[mKey];
        }
      }
      if (typeof d.keyTutorialSeen === 'boolean') this.keyTutorialSeen = d.keyTutorialSeen;
      if (typeof d.patchTutorialSeen === 'boolean') this.patchTutorialSeen = d.patchTutorialSeen;
      if (d.onboardingGuides && typeof d.onboardingGuides === 'object') {
        this.onboardingGuides = {
          skillTree: Boolean(d.onboardingGuides.skillTree),
          mod: Boolean(d.onboardingGuides.mod),
          shop: Boolean(d.onboardingGuides.shop),
          missionKey: Boolean(d.onboardingGuides.missionKey),
          shopEnhance: Boolean(d.onboardingGuides.shopEnhance),
          stargazer: Boolean(d.onboardingGuides.stargazer),
          patchTerminal: Boolean(d.onboardingGuides.patchTerminal),
          shopIrregular: Boolean(d.onboardingGuides.shopIrregular),
        };
      }
      if (typeof d.skillTreeStartGuideDone === 'boolean') {
        this.skillTreeStartGuideDone = d.skillTreeStartGuideDone;
      }
      if (Array.isArray(d.equipment)) {
        this.equipment = d.equipment;
        // ユニーク固有補正のバランス調整時に既存所持品の数値を新レンジへ自動クランプ
        for (const eq of this.equipment) {
          if (!eq || !eq.isUnique || !Array.isArray(eq.uniqueMods)) continue;
          const uDef = UNIQUE_EQUIPMENT_CATALOG[eq.uniqueId];
          if (!uDef || !Array.isArray(uDef.uniqueModDefs)) continue;
          for (const um of eq.uniqueMods) {
            const mDef = uDef.uniqueModDefs.find((x) => x.id === um.id);
            if (!mDef) continue;
            const lo = Math.min(mDef.min, mDef.max);
            const hi = Math.max(mDef.min, mDef.max);
            if (typeof um.value === 'number' && (um.value < lo || um.value > hi)) {
              um.value = Math.max(lo, Math.min(hi, um.value));
            }
          }
        }
      }
      if (d.equippedSlots && typeof d.equippedSlots === 'object') {
        this.equippedSlots = {
          weapon1: d.equippedSlots.weapon1 || null,
          weapon2: d.equippedSlots.weapon2 || null,
          wing: d.equippedSlots.wing || null,
          booster: d.equippedSlots.booster || null,
          core: d.equippedSlots.core || null,
        };
      }
      if (d.rankCleared && typeof d.rankCleared === 'object') {
        for (const [k, arr] of Object.entries(d.rankCleared)) {
          if (Array.isArray(arr)) {
            this.rankCleared[k] = new Set(arr.map(Number).filter((n) => n >= 1 && n <= 11));
          }
        }
      }
      if (Array.isArray(d.claimedMilestones)) {
        this.claimedMilestones = new Set(d.claimedMilestones.map(Number));
      }
      if (typeof d.stargazerPoints === 'number') this.stargazerPoints = Math.max(0, Math.floor(d.stargazerPoints));
      if (Array.isArray(d.seenStoryEvents)) {
        this.seenStoryEvents = new Set(d.seenStoryEvents.map(String));
      }
      if (Array.isArray(d.readArchiveIds)) {
        this.readArchiveIds = new Set(d.readArchiveIds.map(String));
      }
      if (Array.isArray(d.unlockedArchiveIds)) {
        this.unlockedArchiveIds = new Set(d.unlockedArchiveIds.map(String));
      }
      if (d.seenBossLines && typeof d.seenBossLines === 'object') {
        const clean = {};
        for (const [k, arr] of Object.entries(d.seenBossLines)) {
          if (Array.isArray(arr)) {
            clean[String(k)] = Array.from(new Set(arr.map(String).filter(Boolean)));
          }
        }
        this.seenBossLines = clean;
      }
      if (d.seenUberBossLines && typeof d.seenUberBossLines === 'object') {
        const cleanU = {};
        for (const [k, arr] of Object.entries(d.seenUberBossLines)) {
          if (Array.isArray(arr)) {
            cleanU[String(k)] = Array.from(new Set(arr.map(String).filter(Boolean)));
          }
        }
        this.seenUberBossLines = cleanU;
      }
      if (d.patches && typeof d.patches === 'object') {
        for (const k of Object.keys(this.patches)) {
          if (typeof d.patches[k] === 'number' && Number.isFinite(d.patches[k])) {
            this.patches[k] = Math.max(0, Math.floor(d.patches[k]));
          }
        }
      }
      // 同一UIDが複数スロットに重複装備されていた旧バグ状態を修復
      const seenEquipped = new Set();
      for (const slot of ['weapon1', 'weapon2', 'wing', 'booster', 'core']) {
        const uid = this.equippedSlots[slot];
        if (!uid) continue;
        if (!this.getEquipmentByUid(uid) || seenEquipped.has(uid)) {
          this.equippedSlots[slot] = null;
        } else {
          seenEquipped.add(uid);
        }
      }
      if (Array.isArray(d.shopNotifications)) this.shopNotifications = d.shopNotifications;
      if (Array.isArray(d.modShopStock)) this.modShopStock = d.modShopStock;
      if (typeof d.modShopRerollCount === 'number') this.modShopRerollCount = Math.max(0, Math.floor(d.modShopRerollCount));
      if (Array.isArray(d.loadouts)) this.loadouts = d.loadouts;
      if (typeof d.endlessBestWave === 'number' && Number.isFinite(d.endlessBestWave)) {
        this.endlessBestWave = Math.max(0, Math.floor(d.endlessBestWave));
      }
      if (typeof d.endlessBestBossKills === 'number' && Number.isFinite(d.endlessBestBossKills)) {
        this.endlessBestBossKills = Math.max(0, Math.floor(d.endlessBestBossKills));
      }
      if (Array.isArray(d.discoveredUniqueIds)) {
        this.discoveredUniqueIds = new Set(d.discoveredUniqueIds.map(String));
      }
      // 既存の所持ユニーク・アーカイブ解放済みユニークも自動同期
      for (const eq of this.equipment) {
        if (eq && eq.isUnique && eq.uniqueId) this.discoveredUniqueIds.add(eq.uniqueId);
      }
      for (const aid of this.unlockedArchiveIds) {
        if (typeof aid === 'string' && aid.startsWith('UNIQ-')) {
          this.discoveredUniqueIds.add(aid.slice(5));
        }
      }
      if (Array.isArray(d.seenMilestoneCinematics)) {
        this.seenMilestoneCinematics = new Set(d.seenMilestoneCinematics.map(String));
      }
      if (d.combatRecords && typeof d.combatRecords === 'object') {
        const baseRec = this._createDefaultCombatRecords();
        this.combatRecords = {
          ...baseRec,
          ...d.combatRecords,
          missions: { ...(d.combatRecords.missions || {}) },
          stargazerClears: { ...(d.combatRecords.stargazerClears || {}) },
        };
      }
    } catch {
      // ignore
    }
  }

  _createDefaultCombatRecords() {
    return {
      totalRuns: 0,
      totalClears: 0,
      totalKills: 0,
      totalParries: 0,
      bestParryChain: 0,
      bestPeakDps: 0,
      totalPlaySeconds: 0,
      missions: {},
      stargazerClears: {},
    };
  }

  _ensureStarterEquipment() {
    let changed = false;
    const ensureItem = (slot, baseId) => {
      let found = this.equipment.find((e) => e.baseId === baseId && !this.isEquipmentEquipped(e.uid));
      if (!found) {
        const anyBase = this.equipment.find((e) => e.baseId === baseId);
        if (anyBase && this.getEquippedSlotOf(anyBase.uid) === slot) {
          found = anyBase;
        } else if (!anyBase) {
          found = this._buildEquipmentObject(slot, baseId, 0, [], 0, false);
          this.equipment.push(found);
          changed = true;
        }
      }
      if (!this.equippedSlots[slot] || !this.getEquipmentByUid(this.equippedSlots[slot])) {
        if (!found) {
          found = this._buildEquipmentObject(slot, baseId, 0, [], 0, false);
          this.equipment.push(found);
        }
        this.equippedSlots[slot] = found.uid;
        changed = true;
      }
    };
    ensureItem('weapon1', 'saber');
    ensureItem('weapon2', 'rifle');
    // 翼・ブースター・システムコアは初期装備なし（ドロップ入手後に装備）
    if (changed) this._save();
  }

  /**
   * 2丁機銃キーストーン(SM-67)の有無に応じてスロット整合性を強制する
   * ・同一UIDの重複装備を解消
   * ・2丁機銃解除時に weapon1 に機銃が残っていればメイン武装（セイバー等）へ戻す
   */
  enforceDualGunConstraint(allowDualGun = false) {
    let changed = false;
    const seen = new Set();
    for (const slot of ['weapon1', 'weapon2', 'wing', 'booster', 'core']) {
      const uid = this.equippedSlots[slot];
      if (!uid) continue;
      if (!this.getEquipmentByUid(uid) || seen.has(uid)) {
        this.equippedSlots[slot] = null;
        changed = true;
      } else {
        seen.add(uid);
      }
    }

    if (!allowDualGun) {
      const w1 = this.getEquippedItem('weapon1');
      if (w1 && w1.slot !== 'weapon1') {
        // 2丁機銃解除：weapon1から機銃を外し、所持中のweapon1（セイバー等）に戻す
        const fallbackMain =
          this.equipment.find((e) => e.slot === 'weapon1' && !this.isEquipmentEquipped(e.uid)) ||
          this.equipment.find((e) => e.slot === 'weapon1');
        if (fallbackMain) {
          this.equippedSlots.weapon1 = fallbackMain.uid;
        } else {
          const saber = this._buildEquipmentObject('weapon1', 'saber', 0, [], 0, false);
          this.equipment.push(saber);
          this.equippedSlots.weapon1 = saber.uid;
        }
        // weapon2が空いていれば外した機銃をweapon2へ移す
        if (!this.equippedSlots.weapon2) {
          this.equippedSlots.weapon2 = w1.uid;
        }
        changed = true;
      }
    }

    if (changed) {
      this._save();
      this._emit();
    }
    return changed;
  }

  hasOnboardingGuide(key) {
    return Boolean(this.onboardingGuides && this.onboardingGuides[key]);
  }

  setOnboardingGuide(key, active) {
    if (!this.onboardingGuides || !(key in this.onboardingGuides)) return false;
    const next = Boolean(active);
    if (this.onboardingGuides[key] === next) return false;
    this.onboardingGuides[key] = next;
    this._save();
    this._emit();
    return true;
  }

  markSkillTreeStartGuideDone() {
    let changed = false;
    if (!this.skillTreeStartGuideDone) {
      this.skillTreeStartGuideDone = true;
      changed = true;
    }
    if (this.onboardingGuides && this.onboardingGuides.skillTree) {
      this.onboardingGuides.skillTree = false;
      changed = true;
    }
    if (changed) {
      this._save();
      this._emit();
    }
    return changed;
  }

  resetAllData() {
    this.nextKeyUid = 1;
    this.nextEquipUid = 1;
    this.keys = [];
    this.insertedKeysByMission = {};
    this.insertedUberKeysByMission = {};
    this.keyTutorialSeen = false;
    this.patchTutorialSeen = false;
    this.onboardingGuides = {
      skillTree: false,
      mod: false,
      shop: false,
      missionKey: false,
      shopEnhance: false,
      stargazer: false,
      patchTerminal: false,
      shopIrregular: false,
    };
    this.skillTreeStartGuideDone = false;
    this.equipment = [];
    this.equippedSlots = { weapon1: null, weapon2: null, wing: null, booster: null, core: null };
    this.rankCleared = {};
    this.claimedMilestones.clear();
    this.stargazerPoints = 0;
    this.patches = { modify: 0, improve: 0, expand: 0, adjust: 0, add: 0 };
    this.shopNotifications = [];
    this.modShopStock = [];
    this.modShopRerollCount = 0;
    this.loadouts = [];
    this.seenStoryEvents.clear();
    this.readArchiveIds.clear();
    this.unlockedArchiveIds.clear();
    this.seenBossLines = {};
    this.seenUberBossLines = {};
    this.endlessBestWave = 0;
    this.endlessBestBossKills = 0;
    this.discoveredUniqueIds.clear();
    this.seenMilestoneCinematics.clear();
    this.combatRecords = this._createDefaultCombatRecords();
    this.itemFilter = this._createDefaultItemFilter();
    try {
      localStorage.removeItem(ENDGAME_SAVE_KEY);
      localStorage.removeItem(ITEM_FILTER_SAVE_KEY);
    } catch {
      // ignore
    }
    this._ensureStarterEquipment();
    this._emit();
  }

  // ==========================================================
  // ベーススペック取得・表示名・売却価格
  // ==========================================================
  getBaseCatalogItem(baseId) {
    if (NS.MAIN_WEAPON_CATALOG && NS.MAIN_WEAPON_CATALOG[baseId]) return NS.MAIN_WEAPON_CATALOG[baseId];
    if (NS.EQUIPMENT_CATALOG && NS.EQUIPMENT_CATALOG[baseId]) return NS.EQUIPMENT_CATALOG[baseId];
    if (FRAME_EQUIPMENT_CATALOG[baseId]) return FRAME_EQUIPMENT_CATALOG[baseId];
    return null;
  }

  getUniqueBadgeLabel(item) {
    if (!item || !item.isUnique) return '';
    const isNonJa = Boolean(NS.i18n && !NS.i18n.isJa());
    const uDef = item.uniqueId ? UNIQUE_EQUIPMENT_CATALOG[item.uniqueId] : null;
    if (uDef && uDef.categoryLabel) {
      if (isNonJa) {
        const catLoc = NS.i18n.getUniqueField(uDef.id, 'categoryLabel', '')
          .replace(/\s*[（(][^）)]*[）)]\s*$/, '')
          .trim();
        if (catLoc) return `UNIQUE ${catLoc}`;
      } else {
        const cat = uDef.categoryLabel.replace(/\s*[（(]ユニーク[)）]\s*$/, '').trim();
        if (cat) return `UNIQUE${cat}`;
      }
    }
    const baseName = isNonJa
      ? (NS.i18n.getWeaponField(item.baseId, 'shortName', '') || NS.i18n.getFrameField(item.baseId, 'shortName', '') || NS.i18n.getSlotLabel(item.slot, ''))
      : ({
          saber: 'セイバー', beam: 'ビーム', rifle: 'ライフル', missile_pod: 'ミサイル', pulse_emitter: 'パルス',
          wing_std: '翼', wing_aero: '翼', booster_std: 'ブースター', booster_ion: 'ブースター',
          core_std: 'システムコア', core_quantum: 'システムコア',
        }[item.baseId] || '');
    return baseName ? (isNonJa ? `UNIQUE ${baseName}` : `UNIQUE${baseName}`) : 'UNIQUE';
  }

  isWeaponBaseId(baseId) {
    return Boolean(
      (NS.MAIN_WEAPON_CATALOG && NS.MAIN_WEAPON_CATALOG[baseId]) ||
      (NS.EQUIPMENT_CATALOG && NS.EQUIPMENT_CATALOG[baseId])
    );
  }

  getSlotOfBaseId(baseId) {
    if (NS.MAIN_WEAPON_CATALOG && NS.MAIN_WEAPON_CATALOG[baseId]) return 'weapon1';
    if (NS.EQUIPMENT_CATALOG && NS.EQUIPMENT_CATALOG[baseId]) return 'weapon2';
    if (FRAME_EQUIPMENT_CATALOG[baseId]) return FRAME_EQUIPMENT_CATALOG[baseId].slot;
    return 'core';
  }

  getEquipmentDisplayName(item) {
    const tr = NS.tr || ((ja) => ja);
    const isNonJa = Boolean(NS.i18n && !NS.i18n.isJa());
    if (!item) return tr('なし', 'None');
    const uDef = getUniqueDef(item);
    if (uDef) {
      const uName = isNonJa ? NS.i18n.getUniqueField(uDef.id, 'name', uDef.name) : uDef.name;
      const enh = item.enhanceLevel > 0 ? ` +${item.enhanceLevel}` : '';
      const totalCount =
        (Array.isArray(item.uniqueMods) ? item.uniqueMods.length : 0) +
        (Array.isArray(item.affixes) ? item.affixes.length : 0);
      const countTag = totalCount > 0 ? (isNonJa ? ` (${totalCount})` : `（${totalCount}）`) : '';
      return `★ ${uName}${enh}${countTag}`;
    }
    const base = this.getBaseCatalogItem(item.baseId);
    const rawName = base ? base.shortName || base.name : item.baseId;
    let baseName = rawName;
    if (isNonJa && base) {
      baseName =
        NS.i18n.getWeaponField(item.baseId, 'shortName', '') ||
        NS.i18n.getFrameField(item.baseId, 'shortName', '') ||
        NS.i18n.getFrameField(item.baseId, 'name', '') ||
        rawName;
    }
    const enh = item.enhanceLevel > 0 ? ` +${item.enhanceLevel}` : '';
    const count = Array.isArray(item.affixes) ? item.affixes.length : 0;
    const countTag = count > 0 ? (isNonJa ? ` (${count})` : `（${count}）`) : '';
    return `${baseName}${enh}${countTag}`;
  }

  getEquipmentSellPrice(item) {
    if (!item) return 0;
    const affixes = Array.isArray(item.affixes) ? item.affixes : [];
    let val = item.isUnique ? 1200 : 35;
    for (const a of affixes) {
      const tNum = typeof a.tier === 'number' ? a.tier : 5;
      const tierMult = Math.max(1, 6 - tNum); // T5=1 .. T1=5, T0=6
      val += 30 * tierMult;
    }
    const totalMods = affixes.length + (Array.isArray(item.uniqueMods) ? item.uniqueMods.length : 0);
    if (totalMods >= 6) val *= 2;
    val += (item.enhanceLevel || 0) * 120;
    return Math.round(val);
  }

  getEquipmentBestTier(item) {
    if (!item || !Array.isArray(item.affixes) || item.affixes.length === 0) return item?.isUnique ? 1 : 6;
    return Math.min(...item.affixes.map((a) => (typeof a.tier === 'number' ? a.tier : 5)));
  }

  /**
   * ローカル武器補正（ベース攻撃力最大+160% / ベース攻撃速度最大+25% / ユニーク固有ローカル補正）および
   * 武器強化（+15%複利）を反映した実効武器スペックを返す
   */
  getEffectiveWeaponSpec(itemOrBaseId) {
    let item = null;
    let baseId = null;
    if (typeof itemOrBaseId === 'string') {
      baseId = itemOrBaseId;
    } else if (itemOrBaseId && itemOrBaseId.baseId) {
      item = itemOrBaseId;
      baseId = item.baseId;
    }
    const base = this.getBaseCatalogItem(baseId);
    if (!base) return null;

    let localDmgPct = 0;
    let localSpdPct = 0;
    let fixedMagazineSize = null;
    let lastRoundDmgMorePct = 0;
    let localHeatSpeedMorePct = 0;
    let localHeatEnergyCostIncPct = 0;
    let canEquipInGunSlot = false;

    const enhanceLevel = item ? Math.max(0, Math.floor(item.enhanceLevel || 0)) : 0;
    if (item && Array.isArray(item.affixes)) {
      for (const a of item.affixes) {
        if (a.id === 'localBaseDamagePct') localDmgPct += Number(a.value) || 0;
        if (a.id === 'localBaseSpeedPct') localSpdPct += Number(a.value) || 0;
      }
    }
    if (item && item.isUnique && Array.isArray(item.uniqueMods)) {
      for (const um of item.uniqueMods) {
        const v = Number(um.value) || 0;
        if (um.id === 'localBaseDamagePct') localDmgPct += v;
        else if (um.id === 'localBaseSpeedPct') localSpdPct += v;
        else if (um.id === 'localMagazineFixed1') fixedMagazineSize = 1;
        else if (um.id === 'localLastRoundDmgMorePct') lastRoundDmgMorePct += v;
        else if (um.id === 'localHeatSpeedMorePct') localHeatSpeedMorePct += v;
        else if (um.id === 'localHeatEnergyCostIncPct') localHeatEnergyCostIncPct += v;
        else if (um.id === 'canEquipInGunSlot') canEquipInGunSlot = true;
      }
    }

    const dmgMult = Math.max(0.05, 1 + localDmgPct / 100) * getEnhanceDamageMult(enhanceLevel);
    const spdMult = Math.max(0.05, 1 + localSpdPct / 100);

    const uDef = getUniqueDef(item);
    const spec = { ...base };
    spec.rawBaseDamage = base.damage || 0;
    spec.damage = (base.damage || 0) * dmgMult;
    spec.localBaseDamagePct = localDmgPct;
    spec.localBaseSpeedPct = localSpdPct;
    spec.localSpeedMult = spdMult;
    spec.enhanceLevel = enhanceLevel;
    spec.equipUid = item ? item.uid : null;
    spec.displayName = item ? this.getEquipmentDisplayName(item) : base.shortName || base.name;
    spec.isUnique = Boolean(uDef);
    spec.uniqueId = uDef ? uDef.id : null;
    spec.goldPart = uDef ? uDef.goldPart : null;
    spec.fixedMagazineSize = fixedMagazineSize;
    spec.lastRoundDmgMorePct = lastRoundDmgMorePct;
    spec.localHeatSpeedMorePct = localHeatSpeedMorePct;
    spec.localHeatEnergyCostIncPct = localHeatEnergyCostIncPct;
    spec.canEquipInGunSlot = canEquipInGunSlot;

    if (fixedMagazineSize !== null) {
      spec.magazineSize = fixedMagazineSize;
    }
    if (spec.baseCycleTime) spec.baseCycleTime = base.baseCycleTime / spdMult;
    if (spec.fireInterval) spec.fireInterval = base.fireInterval / spdMult;
    if (spec.tickInterval) spec.tickInterval = base.tickInterval / spdMult;
    return spec;
  }

  // ==========================================================
  // 装備生成・所持管理・装備切替・売却
  // ==========================================================
  _buildEquipmentObject(slot, baseId, rank = 0, affixes = [], enhanceLevel = 0, isNew = true, uniqueMeta = null) {
    const uidNum = this.nextEquipUid++;
    const obj = {
      uid: `EQ-${uidNum}`,
      order: uidNum,
      slot,
      baseId,
      rank: Math.max(0, Math.floor(rank || 0)),
      enhanceLevel: Math.max(0, Math.floor(enhanceLevel || 0)),
      affixes,
      extraModCells: [],
      isNew: Boolean(isNew),
    };
    if (uniqueMeta && uniqueMeta.uniqueId) {
      obj.isUnique = true;
      obj.uniqueId = uniqueMeta.uniqueId;
      obj.uniqueMods = Array.isArray(uniqueMeta.uniqueMods) ? uniqueMeta.uniqueMods : [];
      if (this.autoProtectUnique !== false) {
        obj.locked = true;
      }
    }
    return obj;
  }

  /**
   * ユニーク装備の生成（固有1〜2補正を固定ロール ＋ 残り枠を通常装備と同様にランダムロール）
   */
  generateUniqueEquipment(uniqueId = null, rank = MAX_KEY_RANK, opts = {}) {
    const uDef =
      (uniqueId && UNIQUE_EQUIPMENT_CATALOG[uniqueId]) ||
      UNIQUE_EQUIPMENT_LIST[Math.floor(Math.random() * UNIQUE_EQUIPMENT_LIST.length)];
    if (!uDef) return null;

    const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || MAX_KEY_RANK));
    const bonuses = this.getMilestoneBonuses();
    const uniqueMods = (uDef.uniqueModDefs || []).map((mDef) => ({
      id: mDef.id,
      value: rollUniqueModValue(mDef, Boolean(opts.maxUniqueRoll)),
    }));
    const maxNormal = Math.max(1, 6 - uniqueMods.length);

    let affixes = [];
    if (Array.isArray(opts.forceAffixIds) && opts.forceAffixIds.length > 0) {
      const seen = new Set();
      for (const id of opts.forceAffixIds) {
        if (seen.has(id)) continue;
        const aDef = EQUIP_AFFIX_MAP[id];
        if (!aDef) continue;
        if (aDef.weaponOnly && uDef.slot !== 'weapon1' && uDef.slot !== 'weapon2') continue;
        const t1 = aDef.tiers.find((x) => x.tier === 1) || aDef.tiers[aDef.tiers.length - 1];
        const val = aDef.decimals ? Number(t1.max.toFixed(aDef.decimals)) : Math.round(t1.max);
        affixes.push({ id: aDef.id, tier: 1, value: val });
        seen.add(id);
        if (affixes.length >= maxNormal) break;
      }
    } else {
      const rolledTotal =
        opts.forceAffixCount !== undefined
          ? Math.max(0, Math.min(maxNormal, Math.floor(opts.forceAffixCount)))
          : Math.min(maxNormal, Math.max(2, rollEquipAffixCount(r, bonuses.sixAffixMult) - uniqueMods.length + 1));

      const eligiblePool = EQUIP_AFFIX_POOL.filter((a) => isAffixAllowedForEquipment(a, uDef.baseId, uDef.slot));
      const usedIds = this._getUniqueExcludedAffixIds(uniqueMods);
      for (let i = 0; i < rolledTotal; i++) {
        const remaining = eligiblePool.filter((a) => !usedIds.has(a.id));
        if (remaining.length === 0) break;
        const picked = remaining[rollWeightedIndex(remaining.map((a) => a.weight || 8))];
        usedIds.add(picked.id);
        const tier =
          opts.forceTier !== undefined
            ? Math.max(1, Math.min(5, Math.floor(opts.forceTier)))
            : rollEquipAffixTier(r, bonuses.highTierBonusPct + (opts.bonusHighTierPct || 15));
        const value = rollAffixValueForTier(picked, tier);
        affixes.push({ id: picked.id, tier, value });
      }
    }

    affixes.sort((a, b) => {
      const da = EQUIP_AFFIX_MAP[a.id];
      const db = EQUIP_AFFIX_MAP[b.id];
      if (Boolean(da?.isLocal) !== Boolean(db?.isLocal)) return da?.isLocal ? -1 : 1;
      return (typeof a.tier === 'number' ? a.tier : 5) - (typeof b.tier === 'number' ? b.tier : 5);
    });

    const item = this._buildEquipmentObject(
      uDef.slot,
      uDef.baseId,
      r,
      affixes,
      opts.enhanceLevel || 0,
      opts.isNew !== false,
      { uniqueId: uDef.id, uniqueMods }
    );
    if (opts.unlockAllModCells && (uDef.slot === 'weapon1' || uDef.slot === 'weapon2')) {
      item.extraModCells = ['2,0', '2,1', '2,2', '2,3'];
    }
    this.equipment.push(item);
    this.unlockedArchiveIds.add(`UNIQ-${uDef.id}`);
    this.discoveredUniqueIds.add(uDef.id);
    this._save();
    this._emit();
    return item;
  }

  /**
   * テストモード用：指定ユニーク1個をコンセプト理想T1補正＋最大ユニークロールで生成
   */
  generateConceptUniqueTestItem(uniqueId) {
    const uDef = UNIQUE_EQUIPMENT_CATALOG[uniqueId];
    if (!uDef) return null;
    const isWeapon = uDef.slot === 'weapon1' || uDef.slot === 'weapon2';
    return this.generateUniqueEquipment(uDef.id, MAX_KEY_RANK, {
      maxUniqueRoll: true,
      forceAffixIds: uDef.testAffixIds || [],
      enhanceLevel: uDef.testEnhance || 0,
      unlockAllModCells: isWeapon,
      isNew: true,
    });
  }

  /**
   * テストモード用：全24種ユニーク装備一式（各コンセプトに揃えた理想T1補正・武器+10・MOD全12枠）を一括生成
   */
  generateAllUniqueTestSet() {
    const created = [];
    for (const uDef of UNIQUE_EQUIPMENT_LIST) {
      const it = this.generateConceptUniqueTestItem(uDef.id);
      if (it) created.push(it);
    }
    return created;
  }

  ensureBaseWeaponOwned(baseId) {
    const slot = this.getSlotOfBaseId(baseId);
    const existing = this.equipment.find((e) => e.baseId === baseId);
    if (existing) return existing;
    const item = this._buildEquipmentObject(slot, baseId, 0, [], 0, true);
    this.equipment.push(item);
    this._save();
    this._emit();
    return item;
  }

  generateEquipmentDrop(rank, opts = {}) {
    const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
    const bonuses = this.getMilestoneBonuses();
    let slot = opts.slot || null;
    let baseId = opts.baseId || null;

    if (!baseId) {
      if (!slot) {
        const slotPool = ['weapon1', 'weapon2', 'wing', 'booster', 'core'];
        slot = slotPool[Math.floor(Math.random() * slotPool.length)];
      }
      if (slot === 'weapon1') {
        const list = NS.MAIN_WEAPON_LIST ? NS.MAIN_WEAPON_LIST.map((w) => w.id) : ['saber', 'beam'];
        baseId = list[Math.floor(Math.random() * list.length)];
      } else if (slot === 'weapon2') {
        const list = NS.EQUIPMENT_LIST ? NS.EQUIPMENT_LIST.map((w) => w.id) : ['rifle', 'missile_pod', 'pulse_emitter'];
        baseId = list[Math.floor(Math.random() * list.length)];
      } else {
        const frames = Object.values(FRAME_EQUIPMENT_CATALOG).filter((f) => f.slot === slot);
        baseId = frames[Math.floor(Math.random() * frames.length)]?.id || `${slot}_std`;
      }
    } else {
      slot = this.getSlotOfBaseId(baseId);
    }

    const affixCount =
      opts.forceAffixCount !== undefined
        ? Math.max(0, Math.min(6, Math.floor(opts.forceAffixCount)))
        : rollEquipAffixCount(r, bonuses.sixAffixMult);

    const eligiblePool = EQUIP_AFFIX_POOL.filter((a) => isAffixAllowedForEquipment(a, baseId, slot));
    const usedIds = new Set();
    const affixes = [];

    for (let i = 0; i < affixCount; i++) {
      const remaining = eligiblePool.filter((a) => !usedIds.has(a.id));
      if (remaining.length === 0) break;
      const weights = remaining.map((a) => a.weight || 8);
      const picked = remaining[rollWeightedIndex(weights)];
      usedIds.add(picked.id);
      const tier =
        opts.forceTier !== undefined
          ? Math.max(1, Math.min(5, Math.floor(opts.forceTier)))
          : rollEquipAffixTier(r, bonuses.highTierBonusPct + (opts.bonusHighTierPct || 0));
      const value = rollAffixValueForTier(picked, tier);
      affixes.push({ id: picked.id, tier, value });
    }

    // ローカル補正を先頭に並べて見やすくする
    affixes.sort((a, b) => {
      const da = EQUIP_AFFIX_MAP[a.id];
      const db = EQUIP_AFFIX_MAP[b.id];
      if (Boolean(da?.isLocal) !== Boolean(db?.isLocal)) return da?.isLocal ? -1 : 1;
      return (typeof a.tier === 'number' ? a.tier : 5) - (typeof b.tier === 'number' ? b.tier : 5);
    });

    const item = this._buildEquipmentObject(slot, baseId, r, affixes, opts.enhanceLevel || 0, true);
    this.equipment.push(item);
    this._save();
    this._emit();
    return item;
  }

  getEquipmentByUid(uid) {
    return this.equipment.find((e) => e.uid === uid) || null;
  }

  getEquippedItem(slot) {
    const uid = this.equippedSlots[slot];
    return uid ? this.getEquipmentByUid(uid) : null;
  }

  isEquipmentEquipped(uid) {
    return Object.values(this.equippedSlots).includes(uid);
  }

  getEquippedSlotOf(uid) {
    for (const [slot, eqUid] of Object.entries(this.equippedSlots)) {
      if (eqUid === uid) return slot;
    }
    return null;
  }

  equipItemToSlot(slot, uid, allowDualGun = false) {
    if (!this.equippedSlots.hasOwnProperty(slot)) return { ok: false, reason: 'invalid_slot' };
    if (uid === null || uid === '') {
      this.equippedSlots[slot] = null;
      this._save();
      this._emit();
      return { ok: true };
    }
    const item = this.getEquipmentByUid(uid);
    if (!item) return { ok: false, reason: 'not_found' };

    // 通常は同一スロットのみ。SM-67二丁時は weapon1 に weapon2(機銃) を装備可能。
    // ユニークセイバー「ゼファルクス」は weapon2（機銃スロット）にも装備可能。
    const validForSlot =
      item.slot === slot ||
      (allowDualGun && slot === 'weapon1' && item.slot === 'weapon2') ||
      (slot === 'weapon2' && isGunSlotSaberItem(item));
    if (!validForSlot) return { ok: false, reason: 'slot_mismatch' };

    // 熱武器（ビーム）とゼファルクス（機銃スロット装備セイバー）の同時装備は不可（近接不可のためエラーを返す）
    const otherSlot = this.getEquippedSlotOf(uid);
    const curW1 = otherSlot === 'weapon1' ? null : this.getEquippedItem('weapon1');
    const curW2 = otherSlot === 'weapon2' ? null : this.getEquippedItem('weapon2');
    if (slot === 'weapon2' && isGunSlotSaberItem(item) && curW1 && curW1.baseId === 'beam') {
      return { ok: false, reason: 'incompatible_with_heat_weapon' };
    }
    if (slot === 'weapon1' && item.baseId === 'beam' && curW2 && isGunSlotSaberItem(curW2)) {
      return { ok: false, reason: 'incompatible_with_dual_saber' };
    }

    // すでに別スロットに装備中ならスワップ
    if (otherSlot && otherSlot !== slot) {
      this.equippedSlots[otherSlot] = null;
    }
    this.equippedSlots[slot] = uid;
    item.isNew = false;
    this._save();
    this._emit();
    return { ok: true, item };
  }

  markEquipmentSeen(uid = null) {
    let changed = false;
    for (const item of this.equipment) {
      if (uid === null || item.uid === uid) {
        if (item.isNew) {
          item.isNew = false;
          changed = true;
        }
      }
    }
    if (changed) {
      this._save();
      this._emit();
    }
  }

  getUnseenEquipmentCount() {
    return this.equipment.filter((e) => e.isNew).length;
  }

  isEquipmentLocked(uid) {
    const item = this.getEquipmentByUid(uid);
    return Boolean(item && item.locked);
  }

  toggleEquipmentLock(uid) {
    const item = this.getEquipmentByUid(uid);
    if (!item) return { ok: false, locked: false };
    item.locked = !item.locked;
    this._save();
    this._emit();
    return { ok: true, locked: Boolean(item.locked) };
  }

  sellEquipment(uids) {
    const idSet = new Set(Array.isArray(uids) ? uids : [uids]);
    let totalGold = 0;
    let soldCount = 0;
    this.equipment = this.equipment.filter((item) => {
      if (!idSet.has(item.uid)) return true;
      if (this.isEquipmentEquipped(item.uid)) return true; // 装備中は保護
      if (item.locked) return true; // ロック中は売却保護
      totalGold += this.getEquipmentSellPrice(item);
      soldCount += 1;
      return false;
    });
    if (soldCount > 0) {
      this._save();
      this._emit();
    }
    return { soldCount, totalGold };
  }

  // ==========================================================
  // 装備グローバル補正 & キー有利補正 を SkillStats に統合適用
  // ==========================================================
  applyEquipmentAndKeyBonusesToStats(stats, activeKey = null) {
    if (!stats || typeof NS.evalBucket !== 'function') return stats;
    const applyBucket = (bucket, kind, val) => {
      if (!bucket) return;
      if (kind === 'flat') bucket.flat += val;
      else if (kind === 'inc') bucket.inc += val;
      else if (kind === 'more') bucket.more *= Math.max(0, 1 + val / 100);
    };

    const prevAttr = { ...stats.attributes };
    const prevMaxHpInc = stats.maxHp ? stats.maxHp.inc : 0;
    const prevMaxHpMore = stats.maxHp ? stats.maxHp.more : 1;
    const prevDodgeCdInc = stats.dodgeCooldownEff ? stats.dodgeCooldownEff.inc : 0;
    const prevDodgeCdMore = stats.dodgeCooldownEff ? stats.dodgeCooldownEff.more : 1;
    const prevMoveInc = stats.moveSpeed ? stats.moveSpeed.inc : 0;
    const prevMoveMore = stats.moveSpeed ? stats.moveSpeed.more : 1;
    const prevMaxEnInc = stats.maxEnergy ? stats.maxEnergy.inc : 0;
    const prevMaxEnMore = stats.maxEnergy ? stats.maxEnergy.more : 1;

    // 装備中のユニーク金色ビジュアル部位マップを初期化
    stats.goldVisualParts = {
      saber: false,
      rifle: false,
      missile: false,
      pulse: false,
      beam: false,
      wing: false,
      booster: false,
      core: false,
    };

    // 1. 装備5箇所のグローバル補正（フレーム固有ベース補正＋ランダム補正＋ユニーク固有補正）
    const applyEquipModEntry = (entry) => {
      const def = EQUIP_AFFIX_MAP[entry.id];
      if (!def || def.isLocal || !def.target) return;
      const val = (Number(entry.value) || 0) * (def.target.sign || 1);
      if (def.target.bucket && stats[def.target.bucket]) {
        applyBucket(stats[def.target.bucket], def.target.kind || 'inc', val);
      } else if (def.target.damageType && stats.damageTypes?.[def.target.damageType]) {
        applyBucket(stats.damageTypes[def.target.damageType], def.target.kind || 'inc', val);
      } else if (def.target.prop && stats[def.target.prop] !== undefined) {
        stats[def.target.prop] += val;
      } else if (def.target.attribute && stats.attributes[def.target.attribute] !== undefined) {
        stats.attributes[def.target.attribute] += val;
      }
    };

    const applyUniqueModEntry = (um) => {
      if (!um || !um.id) return;
      const val = Number(um.value) || 0;
      switch (um.id) {
        case 'meleeEnergyCostRedPct':
          applyBucket(stats.meleeEnergyCost, 'inc', -val);
          break;
        case 'triggerHappyGainAdd':
          stats.triggerHappyGainAdd = (stats.triggerHappyGainAdd || 0) + val;
          break;
        case 'mentalScarSelfDmgLessPct':
          stats.mentalScarSelfDmgMult = (stats.mentalScarSelfDmgMult ?? 1) * Math.max(0.05, 1 - val / 100);
          break;
        case 'rifleBounceDmgMorePct':
          stats.rifleBounceDmgMorePct = (stats.rifleBounceDmgMorePct || 0) + val;
          break;
        case 'rifleBounceSpeedMorePct':
          stats.rifleBounceSpeedMorePct = (stats.rifleBounceSpeedMorePct || 0) + val;
          break;
        case 'aftershockCooldownRedSec':
          stats.aftershockCooldownRedSec = (stats.aftershockCooldownRedSec || 0) + val;
          break;
        case 'mirageMaxAdd':
          stats.mirageMaxAdd = (stats.mirageMaxAdd || 0) + val;
          break;
        case 'freeAmmoChancePctUnique':
          stats.freeAmmoChancePct = (stats.freeAmmoChancePct || 0) + val;
          break;
        case 'uniqueCritChanceIncPct':
          applyBucket(stats.critChance, 'inc', val);
          break;
        case 'uniqueCritMultLocked100':
          stats.critMultLocked100 = true;
          break;
        case 'uniqueHeatLeechHighestPct':
          stats.heatLeechHighestPct = (stats.heatLeechHighestPct || 0) + val;
          break;
        case 'heatCritGrantsIncinerator':
          stats.heatCritGrantsIncinerator = true;
          break;
        case 'dodgeCountsAsEvade':
          stats.dodgeCountsAsEvade = true;
          break;
        case 'evadeBreakWave':
          stats.evadeBreakWave = true;
          break;
        case 'uTurnParryBarrier':
          stats.uTurnParryBarrier = true;
          break;
        case 'cannotDodge':
          stats.cannotDodge = true;
          break;
        case 'uniqueEnergyRegenPctPerSec':
          stats.energyRegenPctPerSec = (stats.energyRegenPctPerSec || 0) + val;
          break;
        case 'uniqueMoveSpeedMorePct':
          applyBucket(stats.moveSpeed, 'more', val);
          break;
        case 'uniqueMoveSpeedLessPct':
          applyBucket(stats.moveSpeed, 'more', -val);
          break;
        case 'uniqueMaxHpFlat':
          applyBucket(stats.maxHp, 'flat', val);
          break;
        case 'allChargeMaxAdd':
          stats.masterChargeMax = (stats.masterChargeMax || 3) + val;
          stats.championChargeMax = (stats.championChargeMax || 3) + val;
          stats.ironChargeMax = (stats.ironChargeMax || 3) + val;
          break;
        case 'immuneToAilmentEffects':
          stats.immuneToAilmentEffects = true;
          break;
        case 'selfAlwaysTraumaMagnet':
          stats.selfAlwaysTraumaMagnet = true;
          break;
        case 'modEffectMorePct':
          stats.modEffectMorePct = (stats.modEffectMorePct || 0) + val;
          break;
        default:
          break;
      }
    };

    for (const slot of ['weapon1', 'weapon2', 'wing', 'booster', 'core']) {
      const item = this.getEquippedItem(slot);
      if (!item) continue;
      // 機銃装備不可(noGunAllowed)時は通常の機銃スロット2をスキップ（ゼファルクスはセイバーなので有効）
      if (slot === 'weapon2' && stats.noGunAllowed && !isGunSlotSaberItem(item)) continue;
      const uDef = getUniqueDef(item);
      if (uDef && uDef.goldPart && stats.goldVisualParts[uDef.goldPart] !== undefined) {
        // ゼファルクスを機銃スロット(weapon2)に装備した場合、武器1の通常セイバーは元の色のまま維持する
        if (uDef.goldPart === 'saber' && slot === 'weapon2') {
          stats.goldVisualParts.dualSaber = true;
        } else {
          stats.goldVisualParts[uDef.goldPart] = true;
        }
      }
      // フレーム装備（翼・ブースター・コア）のランク連動固有ベース性能
      const implicits = getEquipmentImplicits(item);
      for (const imp of implicits) applyEquipModEntry(imp);
      if (item.isUnique && Array.isArray(item.uniqueMods)) {
        for (const um of item.uniqueMods) applyUniqueModEntry(um);
      }
      if (Array.isArray(item.affixes)) {
        for (const affix of item.affixes) applyEquipModEntry(affix);
      }
    }

    // 2. 挿入中ミッションキーの有利側面（自機バフ）＆ 不利側面（自機デバフ）
    if (activeKey && Array.isArray(activeKey.mods)) {
      for (const pair of activeKey.mods) {
        const u = pair?.upside;
        if (u) {
          const val = Number(u.value) || 0;
          if (u.id === 'playerDamagePct') applyBucket(stats.allDamage, 'inc', val);
          else if (u.id === 'playerAttackSpeedPct') applyBucket(stats.allAttackSpeed, 'inc', val);
          else if (u.id === 'playerMaxHpPct') applyBucket(stats.maxHp, 'inc', val);
          else if (u.id === 'playerMoveSpeedPct') applyBucket(stats.moveSpeed, 'inc', val);
          else if (u.id === 'playerCritChancePct' && stats.critChance) applyBucket(stats.critChance, 'inc', val);
          else if (u.id === 'playerCritMultAddPct' && stats.critMultiplier) applyBucket(stats.critMultiplier, 'inc', val);
        }
        const d = pair?.downside;
        if (d) {
          const val = Number(d.value) || 0;
          if (d.id === 'playerDamageLessPct') applyBucket(stats.allDamage, 'more', -val);
          else if (d.id === 'playerDamageTakenMorePct') applyBucket(stats.damageTaken, 'more', val);
          else if (d.id === 'playerGuardRateSubPct') stats.guardRateAddPct = (stats.guardRateAddPct || 0) - val;
          else if (d.id === 'playerDrSubPct') stats.dmgReductionPct = (stats.dmgReductionPct || 0) - val;
          else if (d.id === 'playerBreakMultLessPct') applyBucket(stats.breakDamageMult, 'more', -val);
          else if (d.id === 'playerRecoveryLessPct') applyBucket(stats.lifeRecovery, 'more', -val);
          else if (d.id === 'playerCritChanceLessPct' && stats.critChance) applyBucket(stats.critChance, 'more', -val);
        }
      }
    }

    // 3. 装備で増えた能力値（演算・駆動・循環）の派生ボーナス差分を反映
    const dCalc = stats.attributes.calc - prevAttr.calc;
    const dDrive = stats.attributes.drive - prevAttr.drive;
    const dCirc = stats.attributes.circ - prevAttr.circ;

    if (dCalc > 0) {
      const addCd = Math.floor(stats.attributes.calc / 5) - Math.floor(prevAttr.calc / 5);
      const addSpd = Math.floor(stats.attributes.calc / 10) - Math.floor(prevAttr.calc / 10);
      if (addCd > 0) applyBucket(stats.dodgeCooldownEff, 'inc', addCd);
      if (addSpd > 0) applyBucket(stats.allAttackSpeed, 'inc', addSpd);
    }
    if (dDrive > 0) {
      const addEn = (Math.floor(stats.attributes.drive / 5) - Math.floor(prevAttr.drive / 5)) * 5;
      const addRegen = Math.floor(stats.attributes.drive / 10) - Math.floor(prevAttr.drive / 10);
      if (addEn > 0) applyBucket(stats.maxEnergy, 'flat', addEn);
      if (addRegen > 0) applyBucket(stats.energyRegen, 'inc', addRegen);
    }
    if (dCirc > 0) {
      const per5 = 5 + (stats.circBonusHpPer5 || 0);
      const addHp = (Math.floor(stats.attributes.circ / 5) - Math.floor(prevAttr.circ / 5)) * per5;
      const addPost = Math.floor(stats.attributes.circ / 10) - Math.floor(prevAttr.circ / 10);
      if (addHp > 0) applyBucket(stats.maxHp, 'flat', addHp);
      if (addPost > 0) applyBucket(stats.postureDamage, 'inc', addPost);
    }

    // 4. 装備・キーで増減した最大ライフ%を CL-35-03（全攻撃範囲） / CL-62-02（全ダメージ）へも同期反映
    const dMaxHpInc = (stats.maxHp ? stats.maxHp.inc : 0) - prevMaxHpInc;
    const dMaxHpMoreRatio = prevMaxHpMore > 0 ? (stats.maxHp ? stats.maxHp.more : 1) / prevMaxHpMore : 1;
    if (stats.maxHpToAreaRatioPct > 0) {
      const ratio = stats.maxHpToAreaRatioPct / 100;
      if (dMaxHpInc !== 0) applyBucket(stats.allAttackArea, 'inc', dMaxHpInc * ratio);
      if (Math.abs(dMaxHpMoreRatio - 1) > 0.0001) {
        applyBucket(stats.allAttackArea, 'more', (dMaxHpMoreRatio - 1) * 100 * ratio);
      }
    }
    if (stats.maxHpToAllDamageRatioPct > 0) {
      const ratio = stats.maxHpToAllDamageRatioPct / 100;
      if (dMaxHpInc !== 0) applyBucket(stats.allDamage, 'inc', dMaxHpInc * ratio);
      if (Math.abs(dMaxHpMoreRatio - 1) > 0.0001) {
        applyBucket(stats.allDamage, 'more', (dMaxHpMoreRatio - 1) * 100 * ratio);
      }
    }
    // CL-77-05 / SM-227 / SM-245 の装備・キー由来の増減差分も同期
    const dDodgeCdInc = (stats.dodgeCooldownEff ? stats.dodgeCooldownEff.inc : 0) - prevDodgeCdInc;
    const dDodgeCdMoreRatio = prevDodgeCdMore > 0 ? (stats.dodgeCooldownEff ? stats.dodgeCooldownEff.more : 1) / prevDodgeCdMore : 1;
    if (stats.dodgeCdToMaxHpRatioPct > 0) {
      const ratio = stats.dodgeCdToMaxHpRatioPct / 100;
      if (dDodgeCdInc !== 0) applyBucket(stats.maxHp, 'inc', dDodgeCdInc * ratio);
      if (Math.abs(dDodgeCdMoreRatio - 1) > 0.0001) {
        applyBucket(stats.maxHp, 'more', (dDodgeCdMoreRatio - 1) * 100 * ratio);
      }
    }
    const dMoveInc = (stats.moveSpeed ? stats.moveSpeed.inc : 0) - prevMoveInc;
    const dMoveMoreRatio = prevMoveMore > 0 ? (stats.moveSpeed ? stats.moveSpeed.more : 1) / prevMoveMore : 1;
    if (stats.moveSpeedToAttackSpeedRatioPct > 0) {
      const ratio = stats.moveSpeedToAttackSpeedRatioPct / 100;
      if (dMoveInc !== 0) applyBucket(stats.allAttackSpeed, 'inc', dMoveInc * ratio);
      if (Math.abs(dMoveMoreRatio - 1) > 0.0001) {
        applyBucket(stats.allAttackSpeed, 'more', (dMoveMoreRatio - 1) * 100 * ratio);
      }
    }
    const dMaxEnInc = (stats.maxEnergy ? stats.maxEnergy.inc : 0) - prevMaxEnInc;
    const dMaxEnMoreRatio = prevMaxEnMore > 0 ? (stats.maxEnergy ? stats.maxEnergy.more : 1) / prevMaxEnMore : 1;
    if (stats.maxEnergyToReloadRatioPct > 0) {
      const ratio = stats.maxEnergyToReloadRatioPct / 100;
      if (dMaxEnInc !== 0) applyBucket(stats.reloadSpeed, 'inc', dMaxEnInc * ratio);
      if (Math.abs(dMaxEnMoreRatio - 1) > 0.0001) {
        applyBucket(stats.reloadSpeed, 'more', (dMaxEnMoreRatio - 1) * 100 * ratio);
      }
    }

    return stats;
  }

  // ==========================================================
  // 武器強化実行
  // ==========================================================
  getMaxAllowedEnhanceLevel() {
    const bonuses = this.getMilestoneBonuses();
    return bonuses.enhanceCap; // 0 = locked, 1..5, or Infinity
  }

  isEnhanceUnlocked() {
    return this.getMaxAllowedEnhanceLevel() >= 1;
  }

  enhanceWeapon(uid, progression) {
    const item = this.getEquipmentByUid(uid);
    if (!item || !this.isWeaponBaseId(item.baseId)) {
      return { ok: false, reason: 'not_weapon' };
    }
    const maxCap = this.getMaxAllowedEnhanceLevel();
    if (maxCap <= 0) return { ok: false, reason: 'locked' };
    if (item.enhanceLevel >= maxCap) return { ok: false, reason: 'cap_reached', maxCap };

    const cost = getEnhanceCost(item.enhanceLevel);
    if (!progression || progression.money < cost) {
      return { ok: false, reason: 'no_money', cost };
    }
    progression.money -= cost;
    progression._save();
    progression._emit();

    const ratePct = getEnhanceSuccessRatePct(item.enhanceLevel);
    const success = Math.random() * 100 < ratePct;
    if (success) {
      item.enhanceLevel += 1;
      this._save();
      this._emit();
    }
    return {
      ok: true,
      success,
      newLevel: item.enhanceLevel,
      ratePct,
      cost,
      item,
    };
  }

  // ==========================================================
  // ミッションキー管理（消費されない・編集可能）
  // ==========================================================
  createMissionKey(missionId, rank = 1, forcedModCount = null) {
    const mId = Math.max(1, Math.min(11, Math.floor(Number(missionId) || 1)));
    const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(Number(rank) || 1)));
    const count =
      forcedModCount !== null && forcedModCount !== undefined
        ? Math.max(0, Math.min(3, Math.floor(forcedModCount)))
        : rollKeyModCount(r);

    const allowPatch = r >= 3 || this.isPatchSystemUnlocked();
    const mods = [];
    for (let i = 0; i < count; i++) {
      mods.push(rollKeyModPair(r, allowPatch));
    }

    const uidNum = this.nextKeyUid++;
    const keyObj = {
      uid: `KEY-${uidNum}`,
      order: uidNum,
      missionId: mId,
      rank: r,
      mods,
      isUber: false,
      isNew: true,
    };
    this.keys.push(keyObj);
    this._save();
    this._emit();
    return keyObj;
  }

  /**
   * UBERキー生成（対象：M2 / M3 / M5 / M6 / M8 / M10 / M11 のみ・補正なし・消費型）
   */
  createUberKey(missionId) {
    const mId = Math.max(1, Math.min(11, Math.floor(Number(missionId) || 2)));
    if (!UBER_BOSS_MISSIONS.has(mId)) return null;
    const uidNum = this.nextKeyUid++;
    const keyObj = {
      uid: `KEY-${uidNum}`,
      order: uidNum,
      missionId: mId,
      rank: MAX_KEY_RANK,
      mods: [],
      isUber: true,
      isNew: true,
    };
    this.keys.push(keyObj);
    this._save();
    this._emit();
    return keyObj;
  }

  /**
   * 消費型キー（UBERキー）を出撃時に消費して所持一覧から削除する。
   * 同種のUBERキーがまだ所持欄にある場合、自動で次のUBERキーをUBER枠へ再挿入する。
   */
  consumeKey(uid) {
    const k = this.getKeyByUid(uid);
    if (!k) return null;
    const snap = { ...k, mods: Array.isArray(k.mods) ? k.mods.slice() : [] };
    const wasUber = Boolean(k.isUber);
    const mId = k.missionId;
    this.deleteKey(uid);
    if (wasUber) {
      const nextSameUber = this.keys.find((x) => x.isUber && x.missionId === mId);
      if (nextSameUber) {
        this.insertedUberKeysByMission[String(mId)] = nextSameUber.uid;
        nextSameUber.isNew = false;
        this._save();
        this._emit();
      }
    }
    return snap;
  }

  getKeyByUid(uid) {
    return this.keys.find((k) => k.uid === uid) || null;
  }

  getUberKeysForMission(missionId) {
    const mId = Math.floor(Number(missionId) || 0);
    return this.keys.filter((k) => k.isUber && k.missionId === mId);
  }

  getUberKeyCountForMission(missionId) {
    return this.getUberKeysForMission(missionId).length;
  }

  getInsertedKeyForMission(missionId) {
    const mKey = String(Math.floor(Number(missionId) || 0));
    const uid = this.insertedKeysByMission[mKey];
    if (!uid) return null;
    const found = this.getKeyByUid(uid);
    if (!found || found.isUber || found.missionId !== Number(mKey)) {
      delete this.insertedKeysByMission[mKey];
      return null;
    }
    return found;
  }

  getInsertedUberKeyForMission(missionId) {
    const mKey = String(Math.floor(Number(missionId) || 0));
    const uid = this.insertedUberKeysByMission[mKey];
    if (!uid) return null;
    const found = this.getKeyByUid(uid);
    if (!found || !found.isUber || found.missionId !== Number(mKey)) {
      delete this.insertedUberKeysByMission[mKey];
      return null;
    }
    return found;
  }

  /**
   * 出撃時に実際に適用されるキー（UBER枠がONならUBERキー優先、OFFなら通常キー枠）
   */
  getEffectiveKeyForMission(missionId) {
    return this.getInsertedUberKeyForMission(missionId) || this.getInsertedKeyForMission(missionId);
  }

  toggleUberKeyForMission(missionId) {
    const mId = Math.floor(Number(missionId) || 0);
    const mKey = String(mId);
    const cur = this.getInsertedUberKeyForMission(mId);
    if (cur) {
      delete this.insertedUberKeysByMission[mKey];
      this._save();
      this._emit();
      return { active: false, key: null };
    }
    const nextUber = this.keys.find((k) => k.isUber && k.missionId === mId);
    if (!nextUber) return { active: false, key: null };
    this.insertedUberKeysByMission[mKey] = nextUber.uid;
    nextUber.isNew = false;
    this._save();
    this._emit();
    return { active: true, key: nextUber };
  }

  getInsertedKeysList() {
    const out = [];
    for (let m = 1; m <= 11; m++) {
      const uk = this.getInsertedUberKeyForMission(m);
      if (uk) out.push(uk);
      const k = this.getInsertedKeyForMission(m);
      if (k) out.push(k);
    }
    return out;
  }

  isKeyInserted(uid) {
    if (!uid) return false;
    return (
      Object.values(this.insertedKeysByMission).includes(uid) ||
      Object.values(this.insertedUberKeysByMission).includes(uid)
    );
  }

  getInsertedKey(missionId = null) {
    if (missionId !== null && missionId !== undefined) {
      return this.getEffectiveKeyForMission(missionId);
    }
    const list = this.getInsertedKeysList();
    return list.length > 0 ? list[0] : null;
  }

  insertKey(uid) {
    if (!uid) {
      this.insertedKeysByMission = {};
      this.insertedUberKeysByMission = {};
      this._save();
      this._emit();
      return null;
    }
    const k = this.getKeyByUid(uid);
    if (!k) return null;
    if (k.isUber) {
      this.insertedUberKeysByMission[String(k.missionId)] = k.uid;
    } else {
      this.insertedKeysByMission[String(k.missionId)] = k.uid;
    }
    k.isNew = false;
    this._save();
    this._emit();
    return k;
  }

  ejectKeyForMission(missionId) {
    const mKey = String(Math.floor(Number(missionId) || 0));
    if (this.insertedKeysByMission[mKey]) {
      delete this.insertedKeysByMission[mKey];
      this._save();
      this._emit();
      return true;
    }
    return false;
  }

  ejectUberKeyForMission(missionId) {
    const mKey = String(Math.floor(Number(missionId) || 0));
    if (this.insertedUberKeysByMission[mKey]) {
      delete this.insertedUberKeysByMission[mKey];
      this._save();
      this._emit();
      return true;
    }
    return false;
  }

  ejectAllKeys() {
    if (
      Object.keys(this.insertedKeysByMission).length === 0 &&
      Object.keys(this.insertedUberKeysByMission).length === 0
    ) {
      return;
    }
    this.insertedKeysByMission = {};
    this.insertedUberKeysByMission = {};
    this._save();
    this._emit();
  }

  deleteKey(uid) {
    for (const [mKey, val] of Object.entries(this.insertedKeysByMission)) {
      if (val === uid) delete this.insertedKeysByMission[mKey];
    }
    for (const [mKey, val] of Object.entries(this.insertedUberKeysByMission)) {
      if (val === uid) delete this.insertedUberKeysByMission[mKey];
    }
    const before = this.keys.length;
    this.keys = this.keys.filter((k) => k.uid !== uid);
    if (this.keys.length !== before) {
      this._save();
      this._emit();
      return true;
    }
    return false;
  }

  getKeyDisplayName(keyObj) {
    const tr = NS.tr || ((ja) => ja);
    if (!keyObj) return tr('なし', 'None');
    if (keyObj.isUber) {
      return tr('★ UBER M{0}キー', '★ UBER M{0} Key', [keyObj.missionId]);
    }
    const mc = Array.isArray(keyObj.mods) ? keyObj.mods.length : 0;
    return tr('M{0}キー Rank {1}{2}', 'M{0} Key Rank {1}{2}', [keyObj.missionId, toRoman(keyObj.rank), mc > 0 ? ` (${mc})` : '']);
  }

  /**
   * 同ランクのコンプ率（0/11〜11/11）に応じた上位ランク（+1）キーの出現率算出
   * ・コンプ率が低い間はかなり絞られ、同ランクを埋めるほど上位キーが出やすくなる
   */
  getUpperRankKeyChance(currentRank, sourceType = 'boss') {
    const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(currentRank) || 1));
    if (r >= MAX_KEY_RANK) return 0;
    const clearedAtRank = this.getRankClearedSet(r).size;
    const compRate = Math.max(0, Math.min(1, clearedAtRank / 11));
    // 0/11: 4% / 5/11: ~24% / 8/11: ~49% / 10/11: ~72% / 11/11: 85%
    const base = 0.04 + Math.pow(compRate, 1.8) * 0.81;
    const srcMult =
      sourceType === 'capture_zone'
        ? 1.15
        : sourceType === 'destructible_target'
          ? 0.72
          : sourceType === 'mob'
            ? 0.45
            : 1.0;
    return Math.min(0.95, base * srcMult);
  }

  /**
   * キー付きミッション中のキー追加ドロップ抽選
   * ・別ミッションのキー（現在ランク or 現在ランク+1）がドロップする可能性
   * ・未クリアかつ未所持のキーを最優先で選出し、ランク進行の詰まりを防止
   * ・上位ランクキーは同ランクのコンプ率が高まるほど出現しやすくなる
   * ・占領ミッション（M9）の占領達成時は確定で1個以上ドロップ
   */
  rollKeyDrop(sourceType, currentMissionId, currentRank, keyScaling = null) {
    if (!(currentRank >= 1)) return [];
    const bonuses = this.getMilestoneBonuses();
    // ビーコン起動時は上位ランク昇格率には触れず、キードロップ量のみ大幅増幅（出現率1/3・報酬3倍バランス）
    const odStacks = keyScaling?.overdriveStacks || (keyScaling?.overdriveActive ? 1 : 0);
    const odKeyMult = odStacks >= 2 ? 6.0 : odStacks === 1 ? 3.6 : 1;
    const keyBonusMult = (1 + bonuses.keyDropPct / 100) * (keyScaling?.keyDropMult || 1) * odKeyMult;

    const pickTargetMission = (targetRank) => {
      // 未クリア＆未所持のキーを最優先、次いで未クリアの別ミッションを強く優先
      const clearedSet = this.getRankClearedSet(targetRank);
      const ownedAtRank = new Set(
        this.keys.filter((k) => k.rank === targetRank).map((k) => k.missionId)
      );
      const unclearedUnownedOthers = [];
      const unclearedUnownedAll = [];
      const unclearedOthers = [];
      const allOthers = [];
      for (let m = 1; m <= 11; m++) {
        const isUncleared = !clearedSet.has(m);
        const isUnowned = !ownedAtRank.has(m);
        if (isUncleared && isUnowned) {
          unclearedUnownedAll.push(m);
          if (m !== currentMissionId) unclearedUnownedOthers.push(m);
        }
        if (m !== currentMissionId) {
          allOthers.push(m);
          if (isUncleared) unclearedOthers.push(m);
        }
      }
      // 1. 未クリアかつ同ランクキー未所持のミッションを 90% の確率で優先
      const priorityPool = unclearedUnownedOthers.length > 0 ? unclearedUnownedOthers : unclearedUnownedAll;
      if (priorityPool.length > 0 && Math.random() < 0.9) {
        return priorityPool[Math.floor(Math.random() * priorityPool.length)];
      }
      // 2. 未クリアミッションを 88% の確率で優先
      if (unclearedOthers.length > 0 && Math.random() < 0.88) {
        return unclearedOthers[Math.floor(Math.random() * unclearedOthers.length)];
      }
      // 3. すべてクリア済みなら別ミッションをランダム選出
      if (Math.random() < 0.85 && allOthers.length > 0) {
        return allOthers[Math.floor(Math.random() * allOthers.length)];
      }
      return 1 + Math.floor(Math.random() * 11);
    };

    // 上位ランク昇格率は常に同ランク制覇率ルールに従う（ビーコンでランク進捗が乱れないようにする）
    const upChance = this.getUpperRankKeyChance(currentRank, sourceType);
    const rollOneKey = () => {
      const nextRank = currentRank < MAX_KEY_RANK && Math.random() < upChance ? currentRank + 1 : currentRank;
      const targetMission = pickTargetMission(nextRank);
      // ランクXVIでボスミッションキー（M2/3/5/6/8/10/11）がドロップする際、低確率でUBERキーへ変異
      if (nextRank === MAX_KEY_RANK && UBER_BOSS_MISSIONS.has(targetMission) && Math.random() < UBER_KEY_MUTATION_CHANCE) {
        return this.createUberKey(targetMission);
      }
      return this.createMissionKey(targetMission, nextRank);
    };
    const pushCount = (effChance) => {
      const whole = Math.floor(effChance);
      for (let i = 0; i < whole; i++) drops.push(rollOneKey());
      if (Math.random() < effChance - whole) drops.push(rollOneKey());
    };

    const drops = [];
    if (sourceType === 'capture_zone') {
      // 占領ミッションで占領を行った際、確定で1個以上のキーがドロップ！
      drops.push(rollOneKey());
      pushCount(0.3 * keyBonusMult);
      return drops;
    }

    if (sourceType === 'boss' || sourceType === 'mission_clear') {
      const baseChance = sourceType === 'boss' ? 0.55 : 0.48;
      pushCount((baseChance + 0.12) * keyBonusMult);
      return drops;
    }

    if (sourceType === 'destructible_target') {
      pushCount(0.16 * keyBonusMult);
      return drops;
    }

    // 雑魚敵からはごく稀
    pushCount(0.006 * keyBonusMult);
    return drops;
  }

  /**
   * キー付きミッション中の装備ドロップ抽選
   * ・各種ボス（M2/3/5/6/8/10/11）を装備掘りのメインスポットに強化（2個以上確定、M11は3個確定＋高ティア優遇）
   * ・非ボスミッション（M1/M4/M7/M9）は控えめに抑えて役割分担を明確化
   */
  rollEquipmentDrop(sourceType, currentRank, keyScaling = null, missionId = 0) {
    if (!(currentRank >= 1)) return [];
    const bonuses = this.getMilestoneBonuses();
    const dropMult = (1 + bonuses.equipDropPct / 100) * (keyScaling?.equipDropMult || 1);

    const drops = [];
    let guaranteed = 0;
    let chance = 0.011;
    let bonusHighTierPct = 0;

    if (sourceType === 'boss') {
      // 各種ボス：装備掘り特化（低ランクはドロップ量を絞って質重視、高ランクほど多量ドロップ）
      const isFinal = missionId === 11;
      if (isFinal) {
        guaranteed = currentRank <= 4 ? 2 : 3;
        chance = currentRank <= 4 ? 0.65 : 0.85;
        bonusHighTierPct = 15;
      } else {
        guaranteed = currentRank <= 4 ? 1 : 2;
        chance = currentRank <= 4 ? 0.65 : currentRank <= 10 ? 0.45 : 0.75;
        bonusHighTierPct = 8;
      }
    } else if (sourceType === 'destructible_target') {
      chance = 0.1;
    } else if (sourceType === 'capture_zone') {
      chance = 0.12;
    } else if (sourceType === 'mission_clear') {
      guaranteed = 0;
      chance = 0.16;
    } else if (missionId === 1) {
      // M1（殲滅）は高ランクほど大量の雑魚を倒すため、湧き増加倍率で雑魚装備率を割ってボス装備掘りとのバランスを維持
      const m1Div = currentRank > 0 ? 1 + currentRank * 0.55 + currentRank * currentRank * 0.045 : 1;
      chance = (0.011 * 0.2) / m1Div;
    }

    if (keyScaling?.overdriveActive) {
      const odStacks = keyScaling?.overdriveStacks || 1;
      bonusHighTierPct += odStacks >= 2 ? 45 : 30;
    }
    const genOpts = bonusHighTierPct > 0 ? { bonusHighTierPct } : {};
    for (let i = 0; i < guaranteed; i++) {
      drops.push(this.generateEquipmentDrop(currentRank, genOpts));
    }
    const effChance = chance * dropMult;
    const extraWhole = Math.floor(effChance);
    for (let i = 0; i < extraWhole; i++) {
      drops.push(this.generateEquipmentDrop(currentRank, genOpts));
    }
    if (Math.random() < effChance - extraWhole) {
      drops.push(this.generateEquipmentDrop(currentRank, genOpts));
    }

    // UBERボス撃破時：全24種のユニーク装備からランダムに1つ以上確定ドロップ（35%で2個目！）
    if (sourceType === 'boss' && keyScaling && keyScaling.isUber) {
      const uniqCount = Math.random() < 0.35 ? 2 : 1;
      for (let u = 0; u < uniqCount; u++) {
        const uItem = this.generateUniqueEquipment(null, MAX_KEY_RANK, { bonusHighTierPct: 22 });
        if (uItem) drops.push(uItem);
      }
    }
    return drops;
  }

  // ==========================================================
  // マイルストーン集計＆達成判定（17段階）
  // ==========================================================
  getRankClearedSet(rank) {
    const key = String(Math.max(0, Math.min(MAX_KEY_RANK, Math.floor(rank) || 0)));
    if (!this.rankCleared[key]) this.rankCleared[key] = new Set();
    return this.rankCleared[key];
  }

  isMilestoneCompleted(stage) {
    const set = this.getRankClearedSet(stage);
    return set.size >= 11;
  }

  getMilestoneProgress(stage) {
    return this.getRankClearedSet(stage).size;
  }

  getMilestoneBonuses() {
    let enhanceCap = 0;
    let loadoutSlots = 0;
    let equipDropPct = 0;
    let modDropPct = 0;
    let patchDropPct = 0;
    let goldGainPct = 0;
    let highTierBonusPct = 0;
    let keyDropPct = 0;
    let shopRerollDiscountPct = 0;
    let sixAffixMult = 1;
    let modShopUnlocked = false;
    let endgameUnlocked = false;
    let patchTerminalUnlocked = false;
    let irregularModUnlocked = false;
    let overdriveMaxCount = 0;
    let anomalyBugUnlocked = false;
    let anomalyErrorUnlocked = false;
    let anomalyMaxCount = 0;
    let endlessUnlocked = false;

    for (const def of MILESTONE_DEFS) {
      if (!this.isMilestoneCompleted(def.stage) && !this.claimedMilestones.has(def.stage)) continue;
      const e = def.effects || {};
      if (e.enhanceCap !== undefined) enhanceCap = Math.max(enhanceCap, e.enhanceCap);
      if (e.loadoutSlotsAdd) loadoutSlots += e.loadoutSlotsAdd;
      if (e.equipDropPct) equipDropPct += e.equipDropPct;
      if (e.modDropPct) modDropPct += e.modDropPct;
      if (e.patchDropPct) patchDropPct += e.patchDropPct;
      if (e.goldGainPct) goldGainPct += e.goldGainPct;
      if (e.highTierBonusPct) highTierBonusPct += e.highTierBonusPct;
      if (e.keyDropPct) keyDropPct += e.keyDropPct;
      if (e.shopRerollDiscountPct) shopRerollDiscountPct += e.shopRerollDiscountPct;
      if (e.sixAffixMult) sixAffixMult *= e.sixAffixMult;
      if (e.unlockModShop) modShopUnlocked = true;
      if (e.unlockEndgame) endgameUnlocked = true;
      if (e.unlockPatchTerminal) patchTerminalUnlocked = true;
      if (e.unlockIrregularMod) irregularModUnlocked = true;
      if (e.overdriveMaxCount) overdriveMaxCount = Math.max(overdriveMaxCount, e.overdriveMaxCount);
      if (e.unlockAnomalyBug) anomalyBugUnlocked = true;
      if (e.unlockAnomalyError) anomalyErrorUnlocked = true;
      if (e.anomalyMaxCount) anomalyMaxCount = Math.max(anomalyMaxCount, e.anomalyMaxCount);
      if (e.unlockEndless) endlessUnlocked = true;
    }

    return {
      enhanceCap,
      loadoutSlots,
      equipDropPct,
      modDropPct,
      patchDropPct,
      goldGainPct,
      highTierBonusPct,
      keyDropPct,
      shopRerollDiscountPct: Math.min(80, shopRerollDiscountPct),
      sixAffixMult,
      modShopUnlocked,
      endgameUnlocked,
      patchTerminalUnlocked,
      irregularModUnlocked,
      overdriveMaxCount,
      anomalyBugUnlocked,
      anomalyErrorUnlocked,
      anomalyMaxCount,
      endlessUnlocked,
    };
  }

  isEndlessUnlocked(progression = null) {
    if (progression && progression.unlockAllOverride) return true;
    return Boolean(this.getMilestoneBonuses().endlessUnlocked || this.isMilestoneCompleted(16));
  }

  recordEndlessRun(clearedWaves, bossKills = 0) {
    const cw = Math.max(0, Math.floor(Number(clearedWaves) || 0));
    const bk = Math.max(0, Math.floor(Number(bossKills) || 0));
    const prevBest = this.endlessBestWave || 0;
    const isNewRecord = cw > prevBest;
    let changed = false;
    if (cw > this.endlessBestWave) {
      this.endlessBestWave = cw;
      changed = true;
    }
    if (bk > this.endlessBestBossKills) {
      this.endlessBestBossKills = bk;
      changed = true;
    }
    if (changed) {
      this._save();
      this._emit();
    }
    return { isNewRecord, bestWave: this.endlessBestWave, prevBestWave: prevBest, bestBossKills: this.endlessBestBossKills };
  }

  /**
   * M12 エンドレスモード終了時：クリアしたウェーブ数に応じて報酬を付与する
   * ・Wave 39以下は控えめな報酬に抑え、Wave 40以降（UBERフェーズ）から報酬倍率＆各ドロップ枠が大きく跳ね上がる
   * ※ユニーク装備はUBERキー使用時のUBERボス限定のためエンドレスからはドロップしない
   */
  grantEndlessRewards(clearedWaves, bossKills = 0, uberBossKills = 0, progression = null, modManager = null) {
    const cw = Math.max(0, Math.floor(Number(clearedWaves) || 0));
    const bk = Math.max(0, Math.floor(Number(bossKills) || 0));
    const uk = Math.max(0, Math.floor(Number(uberBossKills) || 0));
    const effectiveScore = cw + bk * 0.15;
    const isUberPhase = cw >= 40;

    // 20 / 40 / 60 の節目ボーナス（Wave 39以下は大幅抑制、Wave 40以降は高倍率）
    const tierStep = Math.floor(cw / 20);
    const tierMult =
      tierStep <= 0 ? 1.0 : tierStep === 1 ? 1.3 : tierStep === 2 ? 4.2 : 7.8 + (tierStep - 3) * 3.0;
    const out = {
      tierStep,
      tierMult,
      gold: 0,
      xp: 0,
      levelsGained: 0,
      equips: [],
      autoSoldGold: 0,
      autoSoldCount: 0,
      patches: [],
      mods: [],
      keys: [],
      uniques: [],
    };
    if (cw <= 0 && bk <= 0) return out;

    const msBonus = this.getMilestoneBonuses();
    const goldMult = 1 + (msBonus.goldGainPct || 0) / 100;

    // 1. ゴールド ＆ 経験値（Wave 39以下は大幅ダウン、Wave 40以降はアップ）
    if (!isUberPhase) {
      out.gold = Math.round(400 * effectiveScore * (1 + cw * 0.06) * tierMult * goldMult);
      out.xp = Math.round(150 * effectiveScore * (1 + cw * 0.04) * tierMult);
    } else {
      out.gold = Math.round((1200 * effectiveScore * (1 + cw * 0.08) + uk * 9500) * tierMult * goldMult);
      out.xp = Math.round((450 * effectiveScore * (1 + cw * 0.05) + uk * 2600) * tierMult);
    }
    if (progression) {
      if (out.gold > 0) progression.addMoney(out.gold);
      if (out.xp > 0) {
        const xpRes = progression.addXp(out.xp);
        out.levelsGained = xpRes?.levelsGained || 0;
      }
    }

    // 2. 高ランク装備ドロップ（Rank XVI・Wave 39以下は大幅抑制、Wave 40以降は大量ドロップ）
    const equipCount = !isUberPhase
      ? Math.min(8, Math.floor(cw / 6) + (cw >= 1 || bk >= 1 ? 1 : 0) + (cw >= 20 ? 1 : 0))
      : Math.min(60, Math.floor(cw * 0.6) + 15 + (cw >= 60 ? 16 : 0) + Math.max(0, tierStep - 3) * 10);
    const bonusHighTierPct = !isUberPhase
      ? Math.min(25, 5 + Math.floor(cw * 0.4))
      : Math.min(90, 25 + Math.floor(cw * 0.85) + tierStep * 10);
    for (let i = 0; i < equipCount; i++) {
      const eq = this.generateEquipmentDrop(MAX_KEY_RANK, { bonusHighTierPct });
      if (!eq) continue;
      const sold = progression ? this.tryAutoSellDroppedEquipment(eq, progression) : { sold: false, gold: 0 };
      if (sold.sold) {
        out.autoSoldGold += sold.gold;
        out.autoSoldCount += 1;
      } else {
        out.equips.push(eq);
      }
    }

    // 3. パッチドロップ（全5種から重み抽選・Wave 39以下は大幅抑制、Wave 40以降は大幅増）
    const patchCount = !isUberPhase
      ? Math.min(18, Math.floor(cw * 0.35) + (cw >= 1 || bk > 0 ? 1 : 0) + (cw >= 20 ? 3 : 0))
      : Math.min(220, Math.floor(cw * 1.5) + 48 + (cw >= 60 ? 58 : 0) + Math.max(0, tierStep - 3) * 30);
    const pWeights = PATCH_LIST.map((p) => p.weight || 15);
    for (let i = 0; i < patchCount; i++) {
      const picked = PATCH_LIST[rollWeightedIndex(pWeights)];
      if (!picked) continue;
      this.patches[picked.id] = (this.patches[picked.id] || 0) + 1;
      out.patches.push({ id: picked.id, name: picked.name, icon: picked.icon, color: picked.color });
    }

    // 4. 高ランクMODドロップ（Wave 39以下は大幅抑制、Wave 40以降はアップ）
    if (modManager && typeof modManager.rollModDrop === 'function') {
      const modTries = !isUberPhase
        ? Math.min(4, Math.floor(cw / 12) + (cw >= 5 ? 1 : 0) + (cw >= 20 ? 1 : 0))
        : Math.min(40, Math.floor(cw * 0.3) + 11 + (cw >= 60 ? 12 : 0) + Math.max(0, tierStep - 3) * 6);
      for (let i = 0; i < modTries; i++) {
        const droppedMods = modManager.rollModDrop('boss', MAX_KEY_RANK, 2.5);
        const modArr = Array.isArray(droppedMods) ? droppedMods : droppedMods ? [droppedMods] : [];
        for (const mod of modArr) {
          if (!mod) continue;
          const soldM = progression ? this.tryAutoSellDroppedMod(mod, modManager, progression) : { sold: false, gold: 0 };
          if (soldM.sold) {
            out.autoSoldGold += soldM.gold;
            out.autoSoldCount += 1;
          } else {
            out.mods.push(mod);
          }
        }
      }
    }

    // 5. Rank XVI キー / UBERキー（Wave 39以下は大幅抑制、Wave 40以降は本数＆UBER率アップ）
    const keyCount = !isUberPhase
      ? Math.min(4, Math.floor(cw / 14) + (cw >= 8 ? 1 : 0) + (cw >= 20 ? 1 : 0))
      : Math.min(40, Math.floor(cw / 4) + 11 + (cw >= 60 ? 12 : 0) + Math.max(0, tierStep - 3) * 6);
    const uberBossArr = Array.from(UBER_BOSS_MISSIONS);
    const uberChance = cw >= 60 ? 0.90 : cw >= 40 ? 0.72 : cw >= 20 ? 0.15 : 0.08;
    for (let i = 0; i < keyCount; i++) {
      let k;
      if (Math.random() < uberChance) {
        const bMid = uberBossArr[Math.floor(Math.random() * uberBossArr.length)];
        k = this.createUberKey(bMid);
      } else {
        const mId = 1 + Math.floor(Math.random() * 11);
        k = this.createMissionKey(mId, MAX_KEY_RANK);
      }
      if (!k) continue;
      const soldK = progression ? this.tryAutoSellDroppedKey(k, progression) : { sold: false, gold: 0 };
      if (soldK.sold) {
        out.autoSoldGold += soldK.gold;
        out.autoSoldCount += 1;
      } else {
        out.keys.push(k);
      }
    }

    this._save();
    this._emit();
    return out;
  }

  isPatchSystemUnlocked() {
    return Boolean(this.getMilestoneBonuses().patchTerminalUnlocked);
  }

  isIrregularModUnlocked() {
    return Boolean(this.getMilestoneBonuses().irregularModUnlocked);
  }

  /**
   * ミッションクリア記録（ランクRでクリアすると、0〜Rの該当ミッションもクリア扱いにする）
   */
  recordMissionClear(missionId, rank, progression, skillManager) {
    const mId = Math.max(1, Math.min(11, Math.floor(missionId) || 1));
    const r = Math.max(0, Math.min(MAX_KEY_RANK, Math.floor(rank) || 0));

    const prevEnhanceCap = this.getMaxAllowedEnhanceLevel();
    const prevModShop = this.isModShopUnlocked(progression);
    const prevIrregular = this.isIrregularModUnlocked();

    for (let rk = 0; rk <= r; rk++) {
      this.getRankClearedSet(rk).add(mId);
    }

    // 通常クリア済みミッションも同期（M1-M11）
    if (progression && progression.clearedMissions) {
      for (const cm of progression.clearedMissions) {
        this.getRankClearedSet(0).add(cm);
      }
    }

    const newlyAchieved = [];
    for (const def of MILESTONE_DEFS) {
      if (this.isMilestoneCompleted(def.stage) && !this.claimedMilestones.has(def.stage)) {
        this.claimedMilestones.add(def.stage);
        newlyAchieved.push(def);
        if (def.oneTime) {
          if (def.oneTime.gold > 0 && progression) progression.addMoney(def.oneTime.gold);
          if (def.oneTime.sp > 0 && skillManager) skillManager.addSkillPoints(def.oneTime.sp);
          if (def.oneTime.stargazer > 0) this.stargazerPoints += def.oneTime.stargazer;
        }
      }
    }

    for (const def of newlyAchieved) {
      if (def.stage === 1) {
        this.onboardingGuides.shopEnhance = true;
      } else if (def.stage === 2) {
        this.onboardingGuides.stargazer = true;
      } else if (def.stage === 3) {
        this.onboardingGuides.patchTerminal = true;
        this.patchTutorialSeen = true;
      } else if (def.stage === 5) {
        this.onboardingGuides.shopIrregular = true;
      }
    }

    const tr = NS.tr || ((ja) => ja);
    const newEnhanceCap = this.getMaxAllowedEnhanceLevel();
    if (prevEnhanceCap === 0 && newEnhanceCap >= 1) {
      this.pushShopNotification(tr('ショップで「武器強化」機能がアンロックされました（最大 +{0}）', '"Weapon Enhancement" unlocked in Shop (Max +{0})', [newEnhanceCap]));
    } else if (newEnhanceCap > prevEnhanceCap) {
      const capLabel = newEnhanceCap === Infinity
        ? tr('上限撤廃（+6以上無制限）', 'Uncapped (+6 and beyond)')
        : tr('最大 +{0}', 'Max +{0}', [newEnhanceCap]);
      this.pushShopNotification(tr('武器強化の上限がアンロックされました（{0}）', 'Weapon Enhancement cap increased ({0})', [capLabel]));
    }

    const newModShop = this.isModShopUnlocked(progression);
    if (!prevModShop && newModShop) {
      this.pushShopNotification(tr('ショップに「MOD販売」メニューが追加されました。', '"MOD Shop" tab unlocked in Shop.'));
    }

    const newIrregular = this.isIrregularModUnlocked();
    if (!prevIrregular && newIrregular) {
      this.pushShopNotification(tr('⚡ ショップに「イレギュラーMOD」メニューが解放されました（データシャードでMODをイレギュラー化）', '⚡ "Irregular MOD" tab unlocked in Shop (spend Data Shards to convert MODs)'));
    }

    this._save();
    this._emit();
    return { newlyAchieved };
  }

  /**
   * テストモード用：指定ランク(0..16)の全ミッション(M1..M11)を即時クリア達成させる
   */
  forceCompleteRankMilestone(rank, progression, skillManager) {
    const r = Math.max(0, Math.min(MAX_KEY_RANK, Math.floor(rank) || 0));
    const achievedAll = [];
    for (let m = 1; m <= 11; m++) {
      if (progression) progression.clearedMissions.add(m);
      const res = this.recordMissionClear(m, r, progression, skillManager);
      achievedAll.push(...res.newlyAchieved);
    }
    if (progression) {
      progression._save();
      progression._emit();
    }
    return achievedAll;
  }

  isEndgameUnlocked(progression) {
    if (this.keys.length > 0) return true;
    if (progression && (progression.clearedMissions.has(11) || progression.unlockAllOverride)) return true;
    return this.getRankClearedSet(0).has(11);
  }

  isModShopUnlocked(progression) {
    if (progression && (progression.clearedMissions.has(11) || progression.unlockAllOverride)) return true;
    return this.getRankClearedSet(0).has(11) || this.getMilestoneBonuses().modShopUnlocked;
  }

  pushShopNotification(msg) {
    if (!msg) return;
    if (!this.shopNotifications.includes(msg)) {
      this.shopNotifications.push(msg);
      this._save();
      this._emit();
    }
  }

  clearShopNotifications() {
    if (this.shopNotifications.length === 0) return;
    this.shopNotifications = [];
    this._save();
    this._emit();
  }

  // ==========================================================
  // MOD販売ショップ（6枠ランダム・価格$1000・基地離脱で自動リロール・ゴールドリロール+30%）
  // ==========================================================
  _generateModShopOffer() {
    const list = NS.MOD_LIST || [];
    if (list.length === 0) return null;
    const totalWeight = list.reduce((s, m) => s + (m.weight || 10), 0);
    let roll = Math.random() * totalWeight;
    let def = list[0];
    for (const m of list) {
      roll -= m.weight || 10;
      if (roll <= 0) {
        def = m;
        break;
      }
    }
    const cellCount =
      def.minCells && def.maxCells
        ? def.minCells + Math.floor(Math.random() * (def.maxCells - def.minCells + 1))
        : def.cells || 2;
    const shape = NS.generateRandomModShape ? NS.generateRandomModShape(cellCount) : [[0, 0]];
    return {
      offerId: `SHOPMOD-${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
      typeId: def.id,
      cellCount: shape.length,
      shape,
      price: 1000,
      sold: false,
    };
  }

  ensureModShopStock() {
    if (!Array.isArray(this.modShopStock) || this.modShopStock.length !== 6) {
      this.rerollModShopFree();
    }
    return this.modShopStock;
  }

  rerollModShopFree() {
    const stock = [];
    for (let i = 0; i < 6; i++) {
      const offer = this._generateModShopOffer();
      if (offer) stock.push(offer);
    }
    this.modShopStock = stock;
    this.modShopRerollCount = 0;
    this._save();
    this._emit();
    return stock;
  }

  getModShopRerollCost() {
    const bonuses = this.getMilestoneBonuses();
    const base = Math.round(this.modShopBaseRerollCost * (1 - bonuses.shopRerollDiscountPct / 100));
    return Math.round(base * Math.pow(1.3, this.modShopRerollCount));
  }

  rerollModShopWithGold(progression) {
    const cost = this.getModShopRerollCost();
    if (!progression || progression.money < cost) {
      return { ok: false, reason: 'no_money', cost };
    }
    progression.money -= cost;
    progression._save();
    progression._emit();

    const stock = [];
    for (let i = 0; i < 6; i++) {
      const offer = this._generateModShopOffer();
      if (offer) stock.push(offer);
    }
    this.modShopStock = stock;
    this.modShopRerollCount += 1;
    this._save();
    this._emit();
    return { ok: true, cost, nextCost: this.getModShopRerollCost() };
  }

  buyModShopOffer(offerId, progression, modManager) {
    const offer = this.modShopStock.find((o) => o.offerId === offerId);
    if (!offer || offer.sold) return { ok: false, reason: 'sold' };
    if (!progression || progression.money < offer.price) return { ok: false, reason: 'no_money' };
    progression.money -= offer.price;
    progression._save();
    progression._emit();

    offer.sold = true;
    const mod = modManager.addPrebuiltMod(offer.typeId, offer.shape);
    this._save();
    this._emit();
    return { ok: true, mod };
  }

  // ==========================================================
  // 機体ロードアウト（装備5部位 ＋ スキルツリー同時保存＆読み込み）
  // ==========================================================
  getMaxLoadoutSlots() {
    return this.getMilestoneBonuses().loadoutSlots;
  }

  saveLoadout(slotIndex, name = null, skillManager = null) {
    const maxSlots = this.getMaxLoadoutSlots();
    if (slotIndex < 0 || slotIndex >= maxSlots) return { ok: false, reason: 'locked' };
    while (this.loadouts.length < maxSlots) this.loadouts.push(null);
    const skillNodeIds =
      skillManager && skillManager.allocatedIds ? Array.from(skillManager.allocatedIds) : [];
    const stargazerId = (skillManager && skillManager.selectedStargazerId) || null;
    const prevName = this.loadouts[slotIndex]?.name || null;
    const cleaned = typeof name === 'string' ? name.trim().slice(0, 24) : '';
    this.loadouts[slotIndex] = {
      name: cleaned || prevName || (NS.tr ? NS.tr('ロードアウト #{0}', 'Loadout #{0}', [slotIndex + 1]) : `ロードアウト #${slotIndex + 1}`),
      slots: { ...this.equippedSlots },
      skillNodeIds,
      stargazerId,
      savedAt: Date.now(),
    };
    this._save();
    this._emit();
    return { ok: true, loadout: this.loadouts[slotIndex] };
  }

  renameLoadout(slotIndex, newName) {
    const maxSlots = this.getMaxLoadoutSlots();
    if (slotIndex < 0 || slotIndex >= maxSlots) return { ok: false, reason: 'locked' };
    const lo = this.loadouts[slotIndex];
    if (!lo) return { ok: false, reason: 'empty' };
    const cleaned = String(newName || '').trim().slice(0, 24);
    lo.name = cleaned || (NS.tr ? NS.tr('ロードアウト #{0}', 'Loadout #{0}', [slotIndex + 1]) : `ロードアウト #${slotIndex + 1}`);
    this._save();
    this._emit();
    return { ok: true, name: lo.name };
  }

  applyLoadout(slotIndex, allowDualGun = false, skillManager = null) {
    const lo = this.loadouts[slotIndex];
    if (!lo || !lo.slots) return { ok: false, reason: 'empty' };

    // スキルツリーを先に復元（SM-67 機銃二丁キーストーン有無を先に確定させる）
    let skillsApplied = 0;
    let effectiveDualGun = allowDualGun;
    if (skillManager && Array.isArray(lo.skillNodeIds)) {
      const skRes = skillManager.applySavedAllocation(lo.skillNodeIds, lo.stargazerId || null);
      skillsApplied = skRes.applied || 0;
      const newStats = skillManager.computeStats();
      effectiveDualGun = Boolean(newStats && newStats.dualGunOnly);
    }

    let applied = 0;
    for (const slot of ['weapon1', 'weapon2', 'wing', 'booster', 'core']) {
      const uid = lo.slots[slot];
      if (!uid) {
        if (slot === 'weapon1' || slot === 'weapon2') this.equippedSlots[slot] = null;
        continue;
      }
      if (this.getEquipmentByUid(uid)) {
        const res = this.equipItemToSlot(slot, uid, effectiveDualGun);
        if (res.ok) applied += 1;
      }
    }
    this._save();
    this._emit();
    return { ok: true, applied, skillsApplied };
  }

  /**
   * 未使用ロードアウト読込用：装備5部位とスキルツリー（スターゲイザー含む）をまっさらな状態へリセット
   * ※ 所持装備・所持SP・スターゲイザーPtは失われない
   */
  resetToBlankLoadout(skillManager = null) {
    if (skillManager && typeof skillManager.applySavedAllocation === 'function') {
      skillManager.applySavedAllocation([], null);
    }
    this.equippedSlots = {
      weapon1: null,
      weapon2: null,
      wing: null,
      booster: null,
      core: null,
    };
    this._save();
    this._emit();
    return { ok: true };
  }

  // ==========================================================
  // テストモード専用：各スターゲイザー最強装備＆ツリー一括セットアップ（武器+10・理想T1 6補正）
  // ==========================================================
  _createIdealTestEquipment(baseId, affixIds = [], enhanceLevel = 0, unlockAllModCells = false) {
    const slot = this.getSlotOfBaseId(baseId);
    const affixes = [];
    const seen = new Set();
    for (const id of affixIds) {
      if (seen.has(id)) continue;
      const def = EQUIP_AFFIX_MAP[id];
      if (!def) continue;
      if (def.weaponOnly && slot !== 'weapon1' && slot !== 'weapon2') continue;
      const t1 = def.tiers.find((x) => x.tier === 1) || def.tiers[def.tiers.length - 1];
      const val = def.decimals ? Number(t1.max.toFixed(def.decimals)) : Math.round(t1.max);
      affixes.push({ id: def.id, tier: 1, value: val });
      seen.add(id);
      if (affixes.length >= 6) break;
    }
    const item = this._buildEquipmentObject(slot, baseId, MAX_KEY_RANK, affixes, enhanceLevel, false);
    if (unlockAllModCells && (slot === 'weapon1' || slot === 'weapon2')) {
      // 3×4 = 全12枠をアンロック
      item.extraModCells = ['2,0', '2,1', '2,2', '2,3'];
    }
    this.equipment.push(item);
    return item;
  }

  _installTestWeaponMods(modManager, weaponItem, modSpecs = []) {
    if (!modManager || !weaponItem || !Array.isArray(modSpecs) || modSpecs.length === 0) return 0;
    let placed = 0;
    for (const spec of modSpecs) {
      const mod = modManager.addPrebuiltMod(spec.typeId, spec.shape);
      if (!mod) continue;
      mod.isNew = false;
      const res = modManager.equipMod(weaponItem.uid, mod.uid, spec.row, spec.col, spec.shape);
      if (res && res.ok) placed += 1;
    }
    return placed;
  }

  getStargazerTestPresets() {
    // 3×4 (12枠) ぴったり収まる最適MODレイアウトテンプレート群
    const H4 = [[0, 0], [0, 1], [0, 2], [0, 3]]; // 1×4 横バー (4マス)
    const H3 = [[0, 0], [0, 1], [0, 2]]; // 1×3 横バー (3マス)
    const V3 = [[0, 0], [1, 0], [2, 0]]; // 3×1 縦バー (3マス)
    const V2 = [[0, 0], [1, 0]]; // 2×1 縦バー (2マス)
    const H2 = [[0, 0], [0, 1]]; // 1×2 横バー (2マス)
    const B2x3 = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]]; // 3×2 ブロック (6マス)
    const B2x2 = [[0, 0], [0, 1], [1, 0], [1, 1]]; // 2×2 ブロック (4マス)
    const L5 = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]]; // 5マス L字

    const MODS = {
      // セイバー：クリ＆火力特化 (4+3+3+2 = 12枠)
      saberCrit: [
        { typeId: 'pinpoint', shape: H4, row: 0, col: 0 },
        { typeId: 'precision', shape: H3, row: 1, col: 0 },
        { typeId: 'deadly_edge', shape: H3, row: 2, col: 0 },
        { typeId: 'impact', shape: V2, row: 1, col: 3 },
      ],
      // セイバー：破砕・ブレイク特化 (4+3+3+2 = 12枠)
      saberBreak: [
        { typeId: 'pinpoint', shape: H4, row: 0, col: 0 },
        { typeId: 'crusher', shape: H3, row: 1, col: 0 },
        { typeId: 'impact', shape: H3, row: 2, col: 0 },
        { typeId: 'small_enlarge', shape: V2, row: 1, col: 3 },
      ],
      // セイバー：チャージノヴァ範囲＆クリ特化 (4+4+3+1 = 12枠)
      saberNova: [
        { typeId: 'enlarge', shape: H4, row: 0, col: 0 },
        { typeId: 'pinpoint', shape: H4, row: 1, col: 0 },
        { typeId: 'impact', shape: H3, row: 2, col: 0 },
        { typeId: 'condenser', shape: [[0, 0]], row: 2, col: 3 },
      ],
      // セイバー：異常マルチ特化 (6+3+3 = 12枠)
      saberAilment: [
        { typeId: 'multishot', shape: B2x3, row: 0, col: 0 },
        { typeId: 'catalyst', shape: V3, row: 0, col: 2 },
        { typeId: 'smooth', shape: V3, row: 0, col: 3 },
      ],
      // ビーム：灼熱・融解・加速フル構成 (5+3+4 = 12枠)
      beamThermal: [
        { typeId: 'meltdown', shape: L5, row: 0, col: 0 },
        { typeId: 'thermal_core', shape: H3, row: 1, col: 0 },
        { typeId: 'inferno', shape: H4, row: 2, col: 0 },
      ],
      // パルス：マルチ＋クリ＋リロード (6+4+2 = 12枠)
      pulseCrit: [
        { typeId: 'multishot', shape: B2x3, row: 0, col: 0 },
        { typeId: 'pinpoint', shape: B2x2, row: 0, col: 2 },
        { typeId: 'fast_reload', shape: H2, row: 2, col: 2 },
      ],
      // パルス：マルチ＋クラッシャー＋クリ (6+3+3 = 12枠)
      pulseBreak: [
        { typeId: 'multishot', shape: B2x3, row: 0, col: 0 },
        { typeId: 'crusher', shape: V3, row: 0, col: 2 },
        { typeId: 'precision', shape: V3, row: 0, col: 3 },
      ],
      // ライフル：マルチ＋クリ率＋クリ倍率 (6+3+3 = 12枠)
      rifleCrit: [
        { typeId: 'multishot', shape: B2x3, row: 0, col: 0 },
        { typeId: 'precision', shape: V3, row: 0, col: 2 },
        { typeId: 'deadly_edge', shape: V3, row: 0, col: 3 },
      ],
      // ミサイル：マルチ＋カタリスト＋インパクトL (6+3+3 = 12枠)
      missileAilment: [
        { typeId: 'multishot', shape: B2x3, row: 0, col: 0 },
        { typeId: 'catalyst', shape: V3, row: 0, col: 2 },
        { typeId: 'impact', shape: V3, row: 0, col: 3 },
      ],
    };

    return [
      {
        id: 'CL-51',
        label: 'ALG::2048 弾幕の星（パルス＋ダンプ）',
        color: '#38d9ff',
        rootId: 'SM-01',
        clusters: ['CL-02', 'CL-03', 'CL-04', 'CL-15', 'CL-23', 'CL-28', 'CL-30', 'CL-34', 'CL-67', 'CL-70', 'CL-73', 'CL-74', 'CL-75', 'CL-81', 'CL-85', 'CL-88'],
        extraNodes: [],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154', 'SM-225'],
        gear: {
          weapon1: { baseId: 'saber', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'critChance', 'critMultiplier'], mods: MODS.saberCrit },
          weapon2: { baseId: 'pulse_emitter', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'gunDamage', 'pulseDamage', 'emDamage', 'critChance'], mods: MODS.pulseCrit },
          wing: { baseId: 'wing_aero', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'gunDamage', 'gunAttackSpeed', 'critChance', 'critMultiplier'] },
          booster: { baseId: 'booster_ion', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'maxEnergy', 'energyRegen', 'reloadSpeed', 'lifeRegenPctPerSec'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'emDamage', 'critMultiplier'] },
        },
      },
      {
        id: 'CL-54',
        label: 'ALG::4096 異常の星（外傷・帯磁・余波）',
        color: '#f472b6',
        rootId: 'SM-01',
        clusters: ['CL-03', 'CL-04', 'CL-14', 'CL-28', 'CL-34', 'CL-40', 'CL-46', 'CL-49', 'CL-56', 'CL-66', 'CL-69', 'CL-74', 'CL-75', 'CL-76', 'CL-78', 'CL-85'],
        extraNodes: ['SM-142'],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154'],
        gear: {
          weapon1: { baseId: 'saber', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'traumaChancePct', 'aftershockChancePct'], mods: MODS.saberAilment },
          weapon2: { baseId: 'missile_pod', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'explosiveDamage', 'aftershockChancePct', 'magnetChancePct', 'gunAttackSpeed'], mods: MODS.missileAilment },
          wing: { baseId: 'wing_aero', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'traumaChancePct', 'magnetChancePct', 'aftershockChancePct', 'allAttackArea'] },
          booster: { baseId: 'booster_ion', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'lifeRegenPctPerSec', 'magazineSize', 'reloadSpeed', 'dodgeCooldownEff'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'allDamage', 'ailmentAvoidChancePct'] },
        },
      },
      {
        id: 'CL-57',
        label: 'ALG::8192 疾風の星（回避・ミラージュ・クリ）',
        color: '#5eead4',
        rootId: 'SM-01',
        clusters: ['CL-01', 'CL-02', 'CL-07', 'CL-13', 'CL-15', 'CL-25', 'CL-28', 'CL-30', 'CL-34', 'CL-36', 'CL-47', 'CL-64', 'CL-67', 'CL-70', 'CL-73', 'CL-74', 'CL-75', 'CL-77', 'CL-84', 'CL-87'],
        extraNodes: [],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154', 'SM-225'],
        gear: {
          weapon1: { baseId: 'saber', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'meleeDamage', 'physicalDamage', 'critChance', 'critMultiplier'], mods: MODS.saberCrit },
          weapon2: { baseId: 'rifle', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'critChance', 'critMultiplier'], mods: MODS.rifleCrit },
          wing: { baseId: 'wing_aero', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'dodgeCooldownEff', 'dodgeInvuln', 'critChance', 'critMultiplier'] },
          booster: { baseId: 'booster_ion', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'lifeRegenPctPerSec', 'moveSpeed', 'dodgeCooldownEff', 'energyRegen'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'critChance', 'critMultiplier'] },
        },
      },
      {
        id: 'CL-58',
        label: 'MK-7102/D 破砕の星（パリィ・ブレイク突撃）',
        color: '#fbbf24',
        rootId: 'SM-02',
        clusters: ['CL-05', 'CL-06', 'CL-07', 'CL-08', 'CL-16', 'CL-25', 'CL-39', 'CL-42', 'CL-44', 'CL-45', 'CL-55', 'CL-66', 'CL-68', 'CL-69', 'CL-71', 'CL-74', 'CL-75', 'CL-80'],
        extraNodes: ['SM-65'],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154'],
        gear: {
          weapon1: { baseId: 'saber', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'meleeDamage', 'breakDamageMult', 'postureDamage', 'critChance'], mods: MODS.saberBreak },
          weapon2: { baseId: 'pulse_emitter', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'postureDamage', 'breakDamageMult'], mods: MODS.pulseBreak },
          wing: { baseId: 'wing_std', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'breakDamageMult', 'postureDamage', 'critChance', 'critMultiplier'] },
          booster: { baseId: 'booster_std', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'lifeRegenPctPerSec', 'maxEnergy', 'energyRegen', 'shieldDiameter'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'breakDamageMult', 'critMultiplier'] },
        },
      },
      {
        id: 'CL-59',
        label: 'MK-7205/D 要塞の星（チャージノヴァ・防御）',
        color: '#fb923c',
        rootId: 'SM-02',
        clusters: ['CL-05', 'CL-08', 'CL-09', 'CL-10', 'CL-12', 'CL-17', 'CL-20', 'CL-27', 'CL-29', 'CL-31', 'CL-35', 'CL-45', 'CL-48', 'CL-52', 'CL-65', 'CL-72', 'CL-74', 'CL-79', 'CL-80', 'CL-82', 'CL-86'],
        extraNodes: ['SM-165'],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154', 'SM-176'],
        gear: {
          weapon1: { baseId: 'saber', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'allAttackArea', 'critChance', 'critMultiplier'], mods: MODS.saberNova },
          weapon2: { baseId: 'pulse_emitter', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'thermalDamage', 'critChance'], mods: MODS.pulseCrit },
          wing: { baseId: 'wing_std', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'allAttackArea', 'thermalDamage', 'critChance', 'critMultiplier'] },
          booster: { baseId: 'booster_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'shieldDiameter', 'energyRegen'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'thermalDamage', 'critMultiplier'] },
        },
      },
      {
        id: 'CL-60',
        label: 'MK-7309/D 斬影の星（純近接・シャドウ・竜巻）',
        color: '#c084fc',
        rootId: 'SM-02',
        clusters: ['CL-06', 'CL-07', 'CL-08', 'CL-17', 'CL-18', 'CL-19', 'CL-25', 'CL-26', 'CL-30', 'CL-32', 'CL-53', 'CL-64', 'CL-66', 'CL-67', 'CL-68', 'CL-71', 'CL-74', 'CL-75', 'CL-80', 'CL-84', 'CL-85'],
        extraNodes: [],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154', 'SM-225'],
        gear: {
          weapon1: { baseId: 'saber', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'dmgReductionPct', 'meleeSpeed', 'critChance', 'critMultiplier'], mods: MODS.saberCrit },
          weapon2: null, // CL-60-01 機銃装備不可
          wing: { baseId: 'wing_aero', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'meleeDamage', 'meleeSpeed', 'critChance', 'critMultiplier'] },
          booster: { baseId: 'booster_ion', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'lifeRegenPctPerSec', 'meleeLeechPct', 'moveSpeed', 'allAttackSpeed'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'physicalDamage', 'critMultiplier'] },
        },
      },
      {
        id: 'CL-61',
        label: 'Σ-3104.C 灼熱の星（焼却者・黒体熱・熱クリ）',
        color: '#ff6b4a',
        rootId: 'SM-03',
        clusters: ['CL-11', 'CL-18', 'CL-29', 'CL-48', 'CL-64', 'CL-67', 'CL-74', 'CL-75', 'CL-79', 'CL-80', 'CL-81', 'CL-82', 'CL-83'],
        extraNodes: ['SM-69', 'SM-165'],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154', 'SM-176'],
        gear: {
          weapon1: { baseId: 'beam', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'thermalDamage', 'allAttackArea', 'critChance', 'critMultiplier'], mods: MODS.beamThermal },
          weapon2: { baseId: 'pulse_emitter', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'thermalDamage', 'critChance'], mods: MODS.pulseCrit },
          wing: { baseId: 'wing_std', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'thermalDamage', 'allAttackArea', 'critChance', 'critMultiplier'] },
          booster: { baseId: 'booster_ion', enh: 0, affixes: ['maxHp', 'dmgReductionPct', 'lifeRegenPctPerSec', 'maxEnergy', 'energyRegen', 'thermalDamage'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'thermalDamage', 'critMultiplier'] },
        },
      },
      {
        id: 'CL-62',
        label: 'Ω-3208.C 不屈の星（最大HP・質量等価・心の傷）',
        color: '#34d399',
        rootId: 'SM-03',
        clusters: ['CL-09', 'CL-10', 'CL-12', 'CL-17', 'CL-19', 'CL-20', 'CL-22', 'CL-27', 'CL-35', 'CL-38', 'CL-50', 'CL-52', 'CL-64', 'CL-65', 'CL-72', 'CL-74', 'CL-75', 'CL-77', 'CL-86'],
        extraNodes: [],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154'],
        gear: {
          weapon1: { baseId: 'saber', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'meleeLeechPct', 'critChance', 'critMultiplier'], mods: MODS.saberCrit },
          weapon2: { baseId: 'rifle', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'critChance', 'critMultiplier'], mods: MODS.rifleCrit },
          wing: { baseId: 'wing_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'dodgeCooldownEff', 'critChance'] },
          booster: { baseId: 'booster_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'dodgeCooldownEff', 'repairHealAmount'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'allDamage', 'critMultiplier'] },
        },
      },
      {
        id: 'CL-63',
        label: 'Φ-3316.C 再生の星（リペア熱エリア・全チャージ）',
        color: '#4ade80',
        rootId: 'SM-03',
        clusters: ['CL-09', 'CL-10', 'CL-11', 'CL-12', 'CL-21', 'CL-22', 'CL-25', 'CL-27', 'CL-29', 'CL-30', 'CL-35', 'CL-40', 'CL-41', 'CL-48', 'CL-52', 'CL-65', 'CL-67', 'CL-70', 'CL-71', 'CL-72', 'CL-74', 'CL-78', 'CL-82', 'CL-83', 'CL-86'],
        extraNodes: ['SM-68', 'SM-165'],
        excludeNodes: ['CL-43-04', 'CL-44-06', 'SM-154', 'SM-176'],
        gear: {
          weapon1: { baseId: 'beam', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'thermalDamage', 'repairHealAmount', 'critChance'], mods: MODS.beamThermal },
          weapon2: { baseId: 'missile_pod', enh: 10, affixes: ['localBaseDamagePct', 'localBaseSpeedPct', 'maxHp', 'dmgReductionPct', 'aftershockChancePct', 'critChance'], mods: MODS.missileAilment },
          wing: { baseId: 'wing_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'repairHealAmount', 'thermalDamage', 'critMultiplier'] },
          booster: { baseId: 'booster_ion', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'repairHealAmount', 'lifeRegenPctPerSec', 'moveSpeed'] },
          core: { baseId: 'core_std', enh: 0, affixes: ['maxHp', 'attrCirc', 'dmgReductionPct', 'lifeRegenPctPerSec', 'thermalDamage', 'critChance'] },
        },
      },
    ];
  }

  applyStargazerTestPreset(sgId, skillManager = null, progression = null, modManager = null) {
    const preset = this.getStargazerTestPresets().find((p) => p.id === sgId);
    if (!preset) return { ok: false, reason: 'not_found' };

    if (progression && progression.level < 100) {
      progression.level = 100;
      progression.xp = 0;
      if (typeof progression._save === 'function') progression._save();
      if (typeof progression._emit === 'function') progression._emit();
    }

    let appliedNodes = 0;
    if (skillManager && typeof skillManager.applyTestBuildPreset === 'function') {
      const res = skillManager.applyTestBuildPreset(
        preset.rootId,
        preset.clusters,
        preset.extraNodes,
        preset.excludeNodes,
        preset.id
      );
      appliedNodes = res.applied || 0;
    }

    const stats = skillManager ? skillManager.computeStats() : null;
    const allowDualGun = Boolean(stats && stats.dualGunOnly);

    let totalModsPlaced = 0;
    for (const slot of ['weapon1', 'weapon2', 'wing', 'booster', 'core']) {
      const cfg = preset.gear[slot];
      if (!cfg) {
        this.equippedSlots[slot] = null;
        continue;
      }
      const isWeapon = slot === 'weapon1' || slot === 'weapon2';
      const item = this._createIdealTestEquipment(cfg.baseId, cfg.affixes, cfg.enh || 0, isWeapon);
      this.equipItemToSlot(slot, item.uid, allowDualGun);
      if (isWeapon && modManager && Array.isArray(cfg.mods)) {
        totalModsPlaced += this._installTestWeaponMods(modManager, item, cfg.mods);
      }
    }

    this._save();
    this._emit();
    return { ok: true, preset, appliedNodes, totalModsPlaced };
  }

  // ==========================================================
  // 5種のパッチ（通貨クラフト）管理・ドロップ・装備への適用
  // ==========================================================
  getExtraModCells(uid) {
    const item = this.getEquipmentByUid(uid);
    return item && Array.isArray(item.extraModCells) ? item.extraModCells : [];
  }

  getTotalPatchCount() {
    return Object.values(this.patches).reduce((s, n) => s + (Number(n) || 0), 0);
  }

  addPatch(patchId, count = 1) {
    if (!PATCH_CATALOG[patchId]) return false;
    const add = Math.max(1, Math.floor(Number(count) || 1));
    this.patches[patchId] = (this.patches[patchId] || 0) + add;
    this._save();
    this._emit();
    return true;
  }

  grantAllPatches(count = 10) {
    const add = Math.max(1, Math.floor(Number(count) || 1));
    for (const p of PATCH_LIST) {
      this.patches[p.id] = (this.patches[p.id] || 0) + add;
    }
    this._save();
    this._emit();
  }

  rollPatchDrop(sourceType, rank = 0, keyScaling = null, missionId = 0) {
    // パッチは Rank III 制覇（パッチターミナル解放）以降からドロップ解禁
    if (!this.isPatchSystemUnlocked()) return [];
    const r = Math.max(0, Math.floor(Number(rank) || 0));
    const msBonus = this.getMilestoneBonuses();
    const patchMult = Math.max(0.1, (keyScaling?.patchDropMult || 1) * (1 + (msBonus.patchDropPct || 0) / 100));
    let chance = 0;
    let guaranteed = 0;

    if (sourceType === 'boss') {
      guaranteed = r >= 1 ? 1 : 0;
      chance = (r >= 1 ? 0.42 + r * 0.022 : 0.30) * patchMult;
    } else if (sourceType === 'capture_zone' || sourceType === 'destructible_target') {
      chance = (r >= 1 ? 0.26 + r * 0.015 : 0.16) * patchMult;
    } else if (sourceType === 'mission_clear') {
      chance = (r >= 1 ? 0.48 + r * 0.02 : 0.25) * patchMult;
    } else {
      const m1Div = missionId === 1 && r > 0 ? 1 + r * 0.55 + r * r * 0.045 : 1;
      const baseMobChance = (r >= 1 ? 0.0055 + r * 0.00035 : 0.0025) * patchMult;
      chance = missionId === 1 ? (baseMobChance * 0.35) / m1Div : baseMobChance;
    }

    const totalDrops =
      guaranteed + Math.floor(chance) + (Math.random() < chance - Math.floor(chance) ? 1 : 0);
    if (totalDrops <= 0) return [];

    const weights = PATCH_LIST.map((p) => p.weight || 10);
    const dropped = [];
    for (let i = 0; i < totalDrops; i++) {
      const picked = PATCH_LIST[rollWeightedIndex(weights)];
      this.patches[picked.id] = (this.patches[picked.id] || 0) + 1;
      dropped.push(picked.id);
    }
    if (dropped.length > 0) {
      this._save();
      this._emit();
    }
    return dropped;
  }

  _sortItemAffixes(item) {
    if (!item || !Array.isArray(item.affixes)) return;
    item.affixes.sort((a, b) => {
      const da = EQUIP_AFFIX_MAP[a.id];
      const db = EQUIP_AFFIX_MAP[b.id];
      if (Boolean(da?.isLocal) !== Boolean(db?.isLocal)) return da?.isLocal ? -1 : 1;
      return (typeof a.tier === 'number' ? a.tier : 5) - (typeof b.tier === 'number' ? b.tier : 5);
    });
  }

  _getUniqueExcludedAffixIds(uniqueMods) {
    const excluded = new Set();
    if (!Array.isArray(uniqueMods)) return excluded;
    for (const um of uniqueMods) {
      if (!um || !um.id) continue;
      // localBaseDamagePct / localBaseSpeedPct などベース性能固有補正は通常補正と排他
      excluded.add(um.id);
      if (um.id === 'localMagazineFixed1') excluded.add('magazineSize');
      if (um.id === 'uniqueCritMultLocked100') excluded.add('critMultiplier');
    }
    return excluded;
  }

  applyPatchToEquipment(patchId, uid, opts = {}) {
    const def = PATCH_CATALOG[patchId];
    if (!def) return { ok: false, reason: 'invalid_patch' };
    if ((this.patches[patchId] || 0) <= 0) return { ok: false, reason: 'no_patch' };
    const item = this.getEquipmentByUid(uid);
    if (!item) return { ok: false, reason: 'not_found' };
    if (!Array.isArray(item.affixes)) item.affixes = [];
    if (!Array.isArray(item.extraModCells)) item.extraModCells = [];

    const eligiblePool = EQUIP_AFFIX_POOL.filter((a) => isAffixAllowedForEquipment(a, item.baseId, item.slot));
    const uniqueExcludedIds = item.isUnique ? this._getUniqueExcludedAffixIds(item.uniqueMods) : new Set();

    if (patchId === 'modify') {
      // 1. 修正パッチ：選択した補正のティアを維持し、別の補正に変更する
      const idx = Number(opts.affixIndex);
      if (!(idx >= 0 && idx < item.affixes.length)) return { ok: false, reason: 'invalid_affix' };
      const target = item.affixes[idx];
      const usedIds = new Set([...item.affixes.map((a) => a.id), ...uniqueExcludedIds]);
      const candidates = eligiblePool.filter((a) => !usedIds.has(a.id));
      if (candidates.length === 0) return { ok: false, reason: 'no_candidates' };

      const beforeTxt = formatEquipAffix(target);
      const picked = candidates[rollWeightedIndex(candidates.map((a) => a.weight || 8))];
      const keepTier = typeof target.tier === 'number' ? target.tier : 5;
      const newVal = rollAffixValueForTier(picked, keepTier);
      item.affixes[idx] = { id: picked.id, tier: keepTier, value: newVal };
      this._sortItemAffixes(item);
      this.patches[patchId] -= 1;
      this._save();
      this._emit();
      return {
        ok: true,
        success: true,
        ratePct: 100,
        message: NS.tr
          ? NS.tr('修正完了 [T{0}]: {1} → {2}', 'Rerolled [T{0}]: {1} → {2}', [keepTier, beforeTxt, formatEquipAffix({ id: picked.id, value: newVal })])
          : `修正完了 [T${keepTier}]: ${beforeTxt} → ${formatEquipAffix({ id: picked.id, value: newVal })}`,
        item,
      };
    }

    if (patchId === 'adjust') {
      // 4. 調整パッチ：選択した補正のティアと種類を維持し、ロールを変更する
      const idx = Number(opts.affixIndex);
      if (!(idx >= 0 && idx < item.affixes.length)) return { ok: false, reason: 'invalid_affix' };
      const target = item.affixes[idx];
      const aDef = EQUIP_AFFIX_MAP[target.id];
      if (!aDef) return { ok: false, reason: 'invalid_affix' };

      const beforeVal = target.value;
      const tierNum = typeof target.tier === 'number' ? target.tier : 5;
      const tInfo = (aDef.tiers || []).find((x) => x.tier === tierNum);
      let newVal = rollAffixValueForTier(aDef, tierNum);
      if (tInfo && tInfo.min !== tInfo.max) {
        for (let tries = 0; tries < 8 && newVal === beforeVal; tries++) {
          newVal = rollAffixValueForTier(aDef, tierNum);
        }
      }
      target.value = newVal;
      this.patches[patchId] -= 1;
      this._save();
      this._emit();
      const aLbl = NS.i18n ? NS.i18n.getAffixLabel(aDef.id, aDef.label) : aDef.label;
      return {
        ok: true,
        success: true,
        ratePct: 100,
        message: NS.tr
          ? NS.tr('調整完了 [T{0}]: {1} {2}{3} → {4}{3}', 'Tuned [T{0}]: {1} {2}{3} → {4}{3}', [tierNum, aLbl, beforeVal, aDef.unit || '', newVal])
          : `調整完了 [T${tierNum}]: ${aDef.label} ${beforeVal}${aDef.unit || ''} → ${newVal}${aDef.unit || ''}`,
        item,
      };
    }

    if (patchId === 'improve') {
      // 2. 改善パッチ：選択した補正のティアを1段階上昇させる（T1が上限・T0は改善不可）
      const idx = Number(opts.affixIndex);
      if (!(idx >= 0 && idx < item.affixes.length)) return { ok: false, reason: 'invalid_affix' };
      const target = item.affixes[idx];
      const curTier = typeof target.tier === 'number' ? target.tier : 5;
      if (curTier <= 1) return { ok: false, reason: 'max_tier' };
      const aDef = EQUIP_AFFIX_MAP[target.id];
      if (!aDef) return { ok: false, reason: 'invalid_affix' };

      const ratePct = getImprovePatchRatePct(curTier);
      this.patches[patchId] -= 1;
      const success = Math.random() * 100 < ratePct;
      if (success) {
        const nextTier = curTier - 1;
        target.tier = nextTier;
        target.value = rollAffixValueForTier(aDef, nextTier);
        this._sortItemAffixes(item);
      }
      this._save();
      this._emit();
      return {
        ok: true,
        success,
        ratePct,
        message: success
          ? (NS.tr ? NS.tr('改善成功：T{0} → T{1}: {2}', 'Upgrade Succeeded: T{0} → T{1}: {2}', [curTier, curTier - 1, formatEquipAffix(target)]) : `改善成功：T${curTier} → T${curTier - 1}: ${formatEquipAffix(target)}`)
          : (NS.tr ? NS.tr('改善失敗（成功率 {0}%・補正は維持されました）', 'Upgrade Failed ({0}% chance • Affix preserved)', [ratePct]) : `改善失敗（成功率 ${ratePct}%・補正は維持されました）`),
        item,
      };
    }

    if (patchId === 'add') {
      // 5. 追加パッチ：補正数を+1する（通常最大6個・ユニークは固有枠を除いた残り枠まで）
      const maxNormal = getMaxNormalAffixCount(item);
      if (item.affixes.length >= maxNormal) return { ok: false, reason: 'max_affixes' };
      const usedIds = new Set([...item.affixes.map((a) => a.id), ...uniqueExcludedIds]);
      const candidates = eligiblePool.filter((a) => !usedIds.has(a.id));
      if (candidates.length === 0) return { ok: false, reason: 'no_candidates' };

      const uniqueCnt = item.isUnique && Array.isArray(item.uniqueMods) ? item.uniqueMods.length : 0;
      const ratePct = getAddPatchRatePct(item.affixes.length + uniqueCnt);
      this.patches[patchId] -= 1;
      const success = Math.random() * 100 < ratePct;
      let addedAffix = null;
      if (success) {
        const picked = candidates[rollWeightedIndex(candidates.map((a) => a.weight || 8))];
        // 追加パッチでは T0 は出現しない
        const tier = rollEquipAffixTier(Math.max(1, item.rank || 1), this.getMilestoneBonuses().highTierBonusPct, { allowT0: false });
        const value = rollAffixValueForTier(picked, tier);
        addedAffix = { id: picked.id, tier, value };
        item.affixes.push(addedAffix);
        this._sortItemAffixes(item);
      }
      this._save();
      this._emit();
      return {
        ok: true,
        success,
        ratePct,
        message: success
          ? (NS.tr ? NS.tr('追加成功：[T{0}] {1}', 'Augment Succeeded: [T{0}] {1}', [addedAffix.tier, formatEquipAffix(addedAffix)]) : `追加成功：[T${addedAffix.tier}] ${formatEquipAffix(addedAffix)}`)
          : (NS.tr ? NS.tr('追加失敗（成功率 {0}%・現在 {1}/{2}）', 'Augment Failed ({0}% chance • {1}/{2})', [ratePct, item.affixes.length, maxNormal]) : `追加失敗（成功率 ${ratePct}%・現在 ${item.affixes.length}/${maxNormal}）`),
        item,
      };
    }

    if (patchId === 'expand') {
      // 3. 増設パッチ：武器のMOD装備枠（3行目）から選択した1マスを低確率で増やす（最大3x4=12枠）
      if (!this.isWeaponBaseId(item.baseId)) return { ok: false, reason: 'weapon_only' };
      if (item.extraModCells.length >= 4) return { ok: false, reason: 'max_cells' };
      const cellKey = String(opts.cellKey || '');
      if (!/^2,[0-3]$/.test(cellKey)) return { ok: false, reason: 'invalid_cell' };
      if (item.extraModCells.includes(cellKey)) return { ok: false, reason: 'already_unlocked' };

      const ratePct = getExpandPatchRatePct(item.extraModCells.length);
      this.patches[patchId] -= 1;
      const success = Math.random() * 100 < ratePct;
      if (success) {
        item.extraModCells.push(cellKey);
        item.extraModCells.sort();
      }
      this._save();
      this._emit();
      return {
        ok: true,
        success,
        ratePct,
        message: success
          ? (NS.tr ? NS.tr('増設成功：MOD枠が {0}/12 マスに拡張されました', 'Expand Succeeded: MOD Grid expanded to {0}/12 cells', [8 + item.extraModCells.length]) : `増設成功：MOD枠が ${8 + item.extraModCells.length}/12 マスに拡張されました`)
          : (NS.tr ? NS.tr('増設失敗（成功率 {0}%・現在 {1}/12 マス）', 'Expand Failed ({0}% chance • {1}/12 cells)', [ratePct, 8 + item.extraModCells.length]) : `増設失敗（成功率 ${ratePct}%・現在 ${8 + item.extraModCells.length}/12 マス）`),
        item,
      };
    }

    return { ok: false, reason: 'unknown' };
  }

  // ==========================================================
  // ルールベース・アイテムフィルター（装備・キー・MOD の細粒度保護＆自動売却）
  // ・ルールは配列の先頭から順に評価され、最初に一致したルール（keep / sell）を適用
  // ・装備中 / 🔒ロック中 / 挿入中キー / 最後の1個のキー は絶対に売却しない
  // ==========================================================
  getKeySellPrice(keyObj) {
    if (!keyObj) return 0;
    const rank = Math.max(1, Math.floor(Number(keyObj.rank) || 1));
    const mc = Array.isArray(keyObj.mods) ? keyObj.mods.length : 0;
    return Math.round(45 * rank + 25 * mc);
  }

  isKeyInsertedAnywhere(uid) {
    if (!uid) return false;
    return (
      Object.values(this.insertedKeysByMission).includes(uid) ||
      Object.values(this.insertedUberKeysByMission).includes(uid)
    );
  }

  getHighestRankReached() {
    let best = 0;
    for (const [rkStr, setVal] of Object.entries(this.rankCleared)) {
      const rk = Number(rkStr) || 0;
      if (setVal && setVal.size > 0 && rk > best) best = rk;
    }
    for (const k of this.keys) {
      if ((k.rank || 0) > best) best = k.rank;
    }
    return best;
  }

  _createDefaultItemFilter() {
    const tr = NS.tr || ((ja) => ja);
    return {
      enabled: false,
      nextRuleNum: 2,
      rules: [
        {
          id: 'FR-1',
          name: tr('ベース攻撃力 / ベース攻撃速度付き武器を保護', 'Keep weapons with Base Attack / Base Attack Speed'),
          enabled: true,
          category: 'equip',
          action: 'keep',
          cond: {
            slots: ['weapon1', 'weapon2'],
            requiredAffixes: ['localBaseDamagePct', 'localBaseSpeedPct'],
            minMatchedAffixes: 1,
          },
        },
      ],
    };
  }

  _loadItemFilter() {
    try {
      const raw = localStorage.getItem(ITEM_FILTER_SAVE_KEY);
      if (!raw) {
        this.itemFilter = this._createDefaultItemFilter();
        return;
      }
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        const cleaned = Array.isArray(d.rules) ? d.rules.filter((r) => r && r.id && r.category && r.action) : [];
        if (!d.enabled && cleaned.length === 0) {
          this.itemFilter = this._createDefaultItemFilter();
          return;
        }
        this.itemFilter = {
          enabled: Boolean(d.enabled),
          nextRuleNum: Math.max(1, Math.floor(Number(d.nextRuleNum) || cleaned.length + 1)),
          rules: cleaned,
        };
      }
    } catch {
      // ignore
    }
  }

  _saveItemFilter() {
    try {
      localStorage.setItem(ITEM_FILTER_SAVE_KEY, JSON.stringify(this.itemFilter));
    } catch {
      // ignore
    }
  }

  setItemFilterEnabled(flag) {
    this.itemFilter.enabled = Boolean(flag);
    this._saveItemFilter();
    this._emit();
  }

  getItemFilterPresets() {
    const tr = NS.tr || ((ja) => ja);
    return {
      early: {
        name: tr('序盤向け（T5単補正＆旧キー整理）', 'Early Game (Clean up T5 & old keys)'),
        rules: [
          {
            id: 'P-E1',
            name: tr('6補正装備を必ず保護', 'Always keep 6-affix equipment'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: { minAffixCount: 6 },
          },
          {
            id: 'P-E1B',
            name: tr('ベース攻撃力 / ベース攻撃速度付き武器を保護', 'Keep weapons with Base Attack / Base Attack Speed'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: {
              slots: ['weapon1', 'weapon2'],
              requiredAffixes: ['localBaseDamagePct', 'localBaseSpeedPct'],
              minMatchedAffixes: 1,
            },
          },
          {
            id: 'P-E2',
            name: tr('T1・T2補正を含む装備を保護', 'Keep equipment with T1 or T2 affixes'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: { bestTierAtMost: 2 },
          },
          {
            id: 'P-E3',
            name: tr('補正2個以下かつT4以下のみの装備を自動売却', 'Auto-sell ≤2 affixes with only T4 or worse'),
            enabled: true,
            category: 'equip',
            action: 'sell',
            cond: { maxAffixCount: 2, bestTierAtLeast: 4 },
          },
          {
            id: 'P-E4',
            name: tr('最高ランクより3以上低いキーを自動売却', 'Auto-sell keys ≥3 ranks below highest'),
            enabled: true,
            category: 'key',
            action: 'sell',
            cond: { belowHighestBy: 3 },
          },
        ],
      },
      mid: {
        name: tr('中盤厳選（低補正装備＆NGキー自動売却）', 'Mid Game (Sell low-affix gear & bad keys)'),
        rules: [
          {
            id: 'P-M1',
            name: tr('6補正装備を保護', 'Keep 6-affix equipment'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: { minAffixCount: 6 },
          },
          {
            id: 'P-M1B',
            name: tr('ベース攻撃力 / ベース攻撃速度付き武器を保護', 'Keep weapons with Base Attack / Base Attack Speed'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: {
              slots: ['weapon1', 'weapon2'],
              requiredAffixes: ['localBaseDamagePct', 'localBaseSpeedPct'],
              minMatchedAffixes: 1,
            },
          },
          {
            id: 'P-M2',
            name: tr('T2以上が2個以上ある装備を保護', 'Keep equipment with 2+ T2+ affixes'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: { minHighTierCount: 2, highTierThreshold: 2 },
          },
          {
            id: 'P-M3',
            name: tr('高報酬キー（+150%以上）を保護', 'Keep high-reward keys (+150% or more)'),
            enabled: true,
            category: 'key',
            action: 'keep',
            cond: { hasUpsides: ['equipDropPct', 'goldGainPct', 'modDropPct', 'patchDropPct', 'xpGainPct', 'keyDropPct'], minUpsideValue: 150 },
          },
          {
            id: 'P-M4',
            name: tr('補正3個以下かつT3以下のみの装備を自動売却', 'Auto-sell ≤3 affixes with only T3 or worse'),
            enabled: true,
            category: 'equip',
            action: 'sell',
            cond: { maxAffixCount: 3, bestTierAtLeast: 3 },
          },
          {
            id: 'P-M5',
            name: tr('最高ランクより2以上低いキーを自動売却', 'Auto-sell keys ≥2 ranks below highest'),
            enabled: true,
            category: 'key',
            action: 'sell',
            cond: { belowHighestBy: 2 },
          },
          {
            id: 'P-M6',
            name: tr('敵ダメ軽減 / 自機ダメ低下付きキーを自動売却', 'Auto-sell keys with Enemy DR / Player Less Dmg'),
            enabled: true,
            category: 'key',
            action: 'sell',
            cond: { hasDownsides: ['enemyDrAddPct', 'playerDamageLessPct'] },
          },
        ],
      },
      endgame: {
        name: tr('終盤厳選（高ティア多補正＆良品キーのみ保護）', 'Endgame (Strict high-tier gear & top keys)'),
        rules: [
          {
            id: 'P-L1',
            name: tr('6補正装備を保護', 'Keep 6-affix equipment'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: { minAffixCount: 6 },
          },
          {
            id: 'P-L1B',
            name: tr('ベース攻撃力 / ベース攻撃速度付き武器を保護', 'Keep weapons with Base Attack / Base Attack Speed'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: {
              slots: ['weapon1', 'weapon2'],
              requiredAffixes: ['localBaseDamagePct', 'localBaseSpeedPct'],
              minMatchedAffixes: 1,
            },
          },
          {
            id: 'P-L2',
            name: tr('T1が2個以上、またはT2以上が3個以上の装備を保護', 'Keep equipment with 2+ T1 or 3+ T2+ affixes'),
            enabled: true,
            category: 'equip',
            action: 'keep',
            cond: { minHighTierCount: 3, highTierThreshold: 2 },
          },
          {
            id: 'P-L3',
            name: tr('超高報酬キー（+220%以上）を保護', 'Keep ultra-reward keys (+220% or more)'),
            enabled: true,
            category: 'key',
            action: 'keep',
            cond: { hasUpsides: ['equipDropPct', 'goldGainPct', 'modDropPct', 'patchDropPct', 'xpGainPct', 'keyDropPct'], minUpsideValue: 220 },
          },
          {
            id: 'P-L4',
            name: tr('補正4個以下の装備を自動売却', 'Auto-sell equipment with ≤4 affixes'),
            enabled: true,
            category: 'equip',
            action: 'sell',
            cond: { maxAffixCount: 4 },
          },
          {
            id: 'P-L5',
            name: tr('T2以上が1個以下の装備を自動売却', 'Auto-sell equipment with ≤1 T2+ affix'),
            enabled: true,
            category: 'equip',
            action: 'sell',
            cond: { maxHighTierCount: 1, highTierThreshold: 2 },
          },
          {
            id: 'P-L6',
            name: tr('最高ランクより1以上低いキーを自動売却', 'Auto-sell keys ≥1 rank below highest'),
            enabled: true,
            category: 'key',
            action: 'sell',
            cond: { belowHighestBy: 1 },
          },
          {
            id: 'P-L7',
            name: tr('難関デバフ付きキーを自動売却', 'Auto-sell keys with harsh downsides'),
            enabled: true,
            category: 'key',
            action: 'sell',
            cond: { hasDownsides: ['enemyDrAddPct', 'playerDamageLessPct', 'playerDamageTakenMorePct'] },
          },
        ],
      },
    };
  }

  applyItemFilterPreset(presetKey) {
    const presets = this.getItemFilterPresets();
    const p = presets[presetKey];
    if (!p) return false;
    this.itemFilter.enabled = true;
    this.itemFilter.rules = p.rules.map((r, idx) => ({
      ...r,
      id: `FR-${idx + 1}`,
      cond: JSON.parse(JSON.stringify(r.cond || {})),
    }));
    this.itemFilter.nextRuleNum = this.itemFilter.rules.length + 1;
    this._saveItemFilter();
    this._emit();
    return true;
  }

  addItemFilterRule(ruleData) {
    const num = this.itemFilter.nextRuleNum++;
    const rule = {
      id: `FR-${num}`,
      name: (ruleData.name || '').trim() || `ルール #${num}`,
      enabled: ruleData.enabled !== false,
      category: ruleData.category || 'equip',
      action: ruleData.action === 'keep' ? 'keep' : 'sell',
      cond: JSON.parse(JSON.stringify(ruleData.cond || {})),
    };
    this.itemFilter.rules.push(rule);
    this._saveItemFilter();
    this._emit();
    return rule;
  }

  updateItemFilterRule(ruleId, ruleData) {
    const idx = this.itemFilter.rules.findIndex((r) => r.id === ruleId);
    if (idx < 0) return false;
    const prev = this.itemFilter.rules[idx];
    this.itemFilter.rules[idx] = {
      ...prev,
      name: (ruleData.name || '').trim() || prev.name,
      enabled: ruleData.enabled !== undefined ? Boolean(ruleData.enabled) : prev.enabled,
      category: ruleData.category || prev.category,
      action: ruleData.action === 'keep' ? 'keep' : 'sell',
      cond: JSON.parse(JSON.stringify(ruleData.cond || {})),
    };
    this._saveItemFilter();
    this._emit();
    return true;
  }

  toggleItemFilterRule(ruleId) {
    const r = this.itemFilter.rules.find((x) => x.id === ruleId);
    if (!r) return false;
    r.enabled = !r.enabled;
    this._saveItemFilter();
    this._emit();
    return true;
  }

  moveItemFilterRule(ruleId, dir) {
    const idx = this.itemFilter.rules.findIndex((x) => x.id === ruleId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= this.itemFilter.rules.length) return false;
    const [removed] = this.itemFilter.rules.splice(idx, 1);
    this.itemFilter.rules.splice(nextIdx, 0, removed);
    this._saveItemFilter();
    this._emit();
    return true;
  }

  deleteItemFilterRule(ruleId) {
    const before = this.itemFilter.rules.length;
    this.itemFilter.rules = this.itemFilter.rules.filter((x) => x.id !== ruleId);
    if (this.itemFilter.rules.length !== before) {
      this._saveItemFilter();
      this._emit();
      return true;
    }
    return false;
  }

  exportItemFilterJson() {
    return JSON.stringify(
      { enabled: this.itemFilter.enabled, rules: this.itemFilter.rules },
      null,
      2
    );
  }

  importItemFilterJson(jsonStr) {
    try {
      const d = JSON.parse(String(jsonStr || ''));
      if (!d || !Array.isArray(d.rules)) return { ok: false, reason: 'invalid_format' };
      const cleaned = [];
      let n = 1;
      for (const r of d.rules) {
        if (!r || !['equip', 'key', 'mod'].includes(r.category)) continue;
        cleaned.push({
          id: `FR-${n++}`,
          name: String(r.name || `ルール #${n - 1}`).slice(0, 60),
          enabled: r.enabled !== false,
          category: r.category,
          action: r.action === 'keep' ? 'keep' : 'sell',
          cond: r.cond && typeof r.cond === 'object' ? r.cond : {},
        });
      }
      this.itemFilter = {
        enabled: d.enabled !== undefined ? Boolean(d.enabled) : this.itemFilter.enabled,
        nextRuleNum: n,
        rules: cleaned,
      };
      this._saveItemFilter();
      this._emit();
      return { ok: true, count: cleaned.length };
    } catch {
      return { ok: false, reason: 'parse_error' };
    }
  }

  _matchesEquipRule(item, cond = {}) {
    if (!item) return false;
    const affixes = Array.isArray(item.affixes) ? item.affixes : [];
    const cnt = affixes.length;
    const rank = item.rank || 0;
    const bestTier = this.getEquipmentBestTier(item);

    if (Array.isArray(cond.slots) && cond.slots.length > 0 && !cond.slots.includes(item.slot)) return false;
    if (Array.isArray(cond.baseIds) && cond.baseIds.length > 0 && !cond.baseIds.includes(item.baseId)) return false;
    if (cond.minRank !== undefined && cond.minRank !== null && cond.minRank !== '' && rank < Number(cond.minRank)) return false;
    if (cond.maxRank !== undefined && cond.maxRank !== null && cond.maxRank !== '' && rank > Number(cond.maxRank)) return false;
    if (cond.minAffixCount !== undefined && cond.minAffixCount !== null && cond.minAffixCount !== '' && cnt < Number(cond.minAffixCount)) return false;
    if (cond.maxAffixCount !== undefined && cond.maxAffixCount !== null && cond.maxAffixCount !== '' && cnt > Number(cond.maxAffixCount)) return false;
    if (cond.bestTierAtMost !== undefined && cond.bestTierAtMost !== null && cond.bestTierAtMost !== '' && bestTier > Number(cond.bestTierAtMost)) return false;
    if (cond.bestTierAtLeast !== undefined && cond.bestTierAtLeast !== null && cond.bestTierAtLeast !== '' && bestTier < Number(cond.bestTierAtLeast)) return false;

    const rawThresh = cond.highTierThreshold;
    const thresh = rawThresh !== undefined && rawThresh !== null && rawThresh !== '' ? Number(rawThresh) : 2;
    const isOrWorse = cond.highTierDir === 'or_worse';
    const matchesTierDir = (a) => {
      const t = typeof a.tier === 'number' ? a.tier : 5;
      return isOrWorse ? t >= thresh : t <= thresh;
    };
    if (cond.minHighTierCount !== undefined && cond.minHighTierCount !== null && cond.minHighTierCount !== '') {
      const hc = affixes.filter(matchesTierDir).length;
      if (hc < Number(cond.minHighTierCount)) return false;
    }
    if (cond.maxHighTierCount !== undefined && cond.maxHighTierCount !== null && cond.maxHighTierCount !== '') {
      const hc = affixes.filter(matchesTierDir).length;
      if (hc > Number(cond.maxHighTierCount)) return false;
    }

    if (Array.isArray(cond.requiredAffixes) && cond.requiredAffixes.length > 0) {
      const itemAffixSet = new Set(affixes.map((a) => a.id));
      let matched = 0;
      for (const reqId of cond.requiredAffixes) {
        if (itemAffixSet.has(reqId)) matched += 1;
      }
      const need = Math.max(1, Math.min(cond.requiredAffixes.length, Number(cond.minMatchedAffixes) || 1));
      if (matched < need) return false;
    }
    return true;
  }

  _matchesKeyRule(keyObj, cond = {}, highestRank = null) {
    if (!keyObj) return false;
    const rank = keyObj.rank || 1;
    const mods = Array.isArray(keyObj.mods) ? keyObj.mods : [];
    const mc = mods.length;
    const hi = highestRank !== null ? highestRank : this.getHighestRankReached();

    if (Array.isArray(cond.missionIds) && cond.missionIds.length > 0 && !cond.missionIds.includes(keyObj.missionId)) return false;
    if (cond.minRank !== undefined && cond.minRank !== null && cond.minRank !== '' && rank < Number(cond.minRank)) return false;
    if (cond.maxRank !== undefined && cond.maxRank !== null && cond.maxRank !== '' && rank > Number(cond.maxRank)) return false;
    if (cond.belowHighestBy !== undefined && cond.belowHighestBy !== null && cond.belowHighestBy !== '') {
      const gap = Math.max(1, Number(cond.belowHighestBy));
      if (!(hi > 0 && rank <= hi - gap)) return false;
    }
    if (cond.minModCount !== undefined && cond.minModCount !== null && cond.minModCount !== '' && mc < Number(cond.minModCount)) return false;
    if (cond.maxModCount !== undefined && cond.maxModCount !== null && cond.maxModCount !== '' && mc > Number(cond.maxModCount)) return false;

    if (Array.isArray(cond.hasDownsides) && cond.hasDownsides.length > 0) {
      const dSet = new Set(mods.map((p) => p?.downside?.id).filter(Boolean));
      const anyHit = cond.hasDownsides.some((id) => dSet.has(id));
      if (!anyHit) return false;
    }
    if (Array.isArray(cond.hasUpsides) && cond.hasUpsides.length > 0) {
      const minV = cond.minUpsideValue !== undefined && cond.minUpsideValue !== null && cond.minUpsideValue !== '' ? Number(cond.minUpsideValue) : 0;
      const need = Math.max(1, Number(cond.minMatchedUpsides) || 1);
      let matched = 0;
      for (const p of mods) {
        if (p?.upside && cond.hasUpsides.includes(p.upside.id) && (Number(p.upside.value) || 0) >= minV) {
          matched += 1;
        }
      }
      if (matched < need) return false;
    }
    return true;
  }

  _matchesModRule(modObj, cond = {}) {
    if (!modObj) return false;
    const cells = modObj.cellCount || (modObj.shape ? modObj.shape.length : 1);
    if (Array.isArray(cond.typeIds) && cond.typeIds.length > 0 && !cond.typeIds.includes(modObj.typeId)) return false;
    if (cond.minCells !== undefined && cond.minCells !== null && cond.minCells !== '' && cells < Number(cond.minCells)) return false;
    if (cond.maxCells !== undefined && cond.maxCells !== null && cond.maxCells !== '' && cells > Number(cond.maxCells)) return false;
    return true;
  }

  evaluateItemFilter(category, obj, opts = {}) {
    if (!this.itemFilter.enabled && !opts.ignoreMasterToggle) return null;
    const highestRank = opts.highestRank !== undefined ? opts.highestRank : this.getHighestRankReached();
    for (const rule of this.itemFilter.rules) {
      if (!rule || !rule.enabled || rule.category !== category) continue;
      let hit = false;
      if (category === 'equip') hit = this._matchesEquipRule(obj, rule.cond);
      else if (category === 'key') hit = this._matchesKeyRule(obj, rule.cond, highestRank);
      else if (category === 'mod') hit = this._matchesModRule(obj, rule.cond);
      if (hit) return { action: rule.action, rule };
    }
    return null;
  }

  /**
   * ドロップ直後の単体フィルター評価＆自動売却
   */
  tryAutoSellDroppedEquipment(item, progression) {
    if (!item || !this.itemFilter.enabled) return { sold: false, gold: 0 };
    if (item.isUnique) return { sold: false, gold: 0 }; // ユニーク装備は自動売却対象外
    if (this.isEquipmentEquipped(item.uid) || item.locked) return { sold: false, gold: 0 };
    const hit = this.evaluateItemFilter('equip', item);
    if (!hit || hit.action !== 'sell') return { sold: false, gold: 0 };
    const res = this.sellEquipment([item.uid]);
    if (res.soldCount > 0) {
      if (progression) progression.addMoney(res.totalGold);
      return { sold: true, gold: res.totalGold, ruleName: hit.rule.name };
    }
    return { sold: false, gold: 0 };
  }

  tryAutoSellDroppedKey(keyObj, progression) {
    if (!keyObj || !this.itemFilter.enabled) return { sold: false, gold: 0 };
    if (keyObj.isUber) return { sold: false, gold: 0 }; // UBERキーは自動売却対象外
    if (this.isKeyInsertedAnywhere(keyObj.uid) || this.keys.length <= 1) return { sold: false, gold: 0 };
    const hit = this.evaluateItemFilter('key', keyObj);
    if (!hit || hit.action !== 'sell') return { sold: false, gold: 0 };
    const gold = this.getKeySellPrice(keyObj);
    if (this.deleteKey(keyObj.uid)) {
      if (progression) progression.addMoney(gold);
      return { sold: true, gold, ruleName: hit.rule.name };
    }
    return { sold: false, gold: 0 };
  }

  tryAutoSellDroppedMod(modObj, modManager, progression) {
    if (!modObj || !modManager || !this.itemFilter.enabled) return { sold: false, gold: 0, shards: 0 };
    if (modObj.irregular) return { sold: false, gold: 0, shards: 0 }; // イレギュラーMODは自動売却対象外
    if (modManager.findEquippedWeaponOf(modObj.uid)) return { sold: false, gold: 0, shards: 0 };
    const hit = this.evaluateItemFilter('mod', modObj);
    if (!hit || hit.action !== 'sell') return { sold: false, gold: 0, shards: 0 };
    const res = modManager.sellMods([modObj.uid]);
    if (res.soldCount > 0) {
      if (progression) progression.addMoney(res.totalGold);
      return { sold: true, gold: res.totalGold, shards: res.totalShards || 0, ruleName: hit.rule.name };
    }
    return { sold: false, gold: 0, shards: 0 };
  }

  /**
   * 現在の所持品に対する一括ドライラン（何個が自動売却対象か事前プレビュー）
   */
  previewItemFilterCounts(modManager = null) {
    const hi = this.getHighestRankReached();
    let equipCount = 0;
    let equipGold = 0;
    for (const it of this.equipment) {
      if (it.isUnique || this.isEquipmentEquipped(it.uid) || it.locked) continue;
      const hit = this.evaluateItemFilter('equip', it, { ignoreMasterToggle: true, highestRank: hi });
      if (hit && hit.action === 'sell') {
        equipCount += 1;
        equipGold += this.getEquipmentSellPrice(it);
      }
    }
    let keyCount = 0;
    let keyGold = 0;
    let remainingKeys = this.keys.length;
    for (const k of this.keys) {
      if (k.isUber || this.isKeyInsertedAnywhere(k.uid)) continue;
      const hit = this.evaluateItemFilter('key', k, { ignoreMasterToggle: true, highestRank: hi });
      if (hit && hit.action === 'sell' && remainingKeys > 1) {
        keyCount += 1;
        keyGold += this.getKeySellPrice(k);
        remainingKeys -= 1;
      }
    }
    let modCount = 0;
    let modGold = 0;
    let modShards = 0;
    if (modManager && Array.isArray(modManager.inventory)) {
      for (const m of modManager.inventory) {
        if (m.irregular || modManager.findEquippedWeaponOf(m.uid)) continue;
        const hit = this.evaluateItemFilter('mod', m, { ignoreMasterToggle: true, highestRank: hi });
        if (hit && hit.action === 'sell') {
          modCount += 1;
          modGold += modManager.getModSellPrice(m);
          modShards += typeof modManager.getModSellShards === 'function' ? modManager.getModSellShards(m) : 0;
        }
      }
    }
    return {
      equipCount,
      keyCount,
      modCount,
      totalCount: equipCount + keyCount + modCount,
      totalGold: equipGold + keyGold + modGold,
      totalShards: modShards,
    };
  }

  /**
   * 現在の所持品へ一括適用（装備中・🔒ロック・挿入中キー・最後の1個のキー・イレギュラーMODは保護）
   */
  applyItemFilterToInventory(progression, modManager = null) {
    const hi = this.getHighestRankReached();
    const equipUids = [];
    for (const it of this.equipment) {
      if (it.isUnique || this.isEquipmentEquipped(it.uid) || it.locked) continue;
      const hit = this.evaluateItemFilter('equip', it, { ignoreMasterToggle: true, highestRank: hi });
      if (hit && hit.action === 'sell') equipUids.push(it.uid);
    }
    const eqRes = equipUids.length > 0 ? this.sellEquipment(equipUids) : { soldCount: 0, totalGold: 0 };
    if (eqRes.soldCount > 0 && modManager) {
      for (const uid of equipUids) {
        if (!this.getEquipmentByUid(uid)) modManager.unequipAllForWeapon(uid);
      }
    }

    let keySold = 0;
    let keyGold = 0;
    const keysSnap = this.keys.slice();
    for (const k of keysSnap) {
      if (this.keys.length <= 1) break;
      if (k.isUber || this.isKeyInsertedAnywhere(k.uid)) continue;
      const hit = this.evaluateItemFilter('key', k, { ignoreMasterToggle: true, highestRank: hi });
      if (hit && hit.action === 'sell') {
        const g = this.getKeySellPrice(k);
        if (this.deleteKey(k.uid)) {
          keySold += 1;
          keyGold += g;
        }
      }
    }

    let modSold = 0;
    let modGold = 0;
    let modShards = 0;
    if (modManager && Array.isArray(modManager.inventory)) {
      const modUids = [];
      for (const m of modManager.inventory) {
        if (m.irregular || modManager.findEquippedWeaponOf(m.uid)) continue;
        const hit = this.evaluateItemFilter('mod', m, { ignoreMasterToggle: true, highestRank: hi });
        if (hit && hit.action === 'sell') modUids.push(m.uid);
      }
      if (modUids.length > 0) {
        const mr = modManager.sellMods(modUids);
        modSold = mr.soldCount;
        modGold = mr.totalGold;
        modShards = mr.totalShards || 0;
      }
    }

    const totalGold = eqRes.totalGold + keyGold + modGold;
    if (totalGold > 0 && progression) {
      progression.addMoney(totalGold);
    }
    return {
      equipSold: eqRes.soldCount,
      keySold,
      modSold,
      totalSold: eqRes.soldCount + keySold + modSold,
      totalGold,
      totalShards: modShards,
    };
  }

  // ==========================================================
  // ストーリー通信＆アーカイブ復号ログ管理（機密・通信・設計・将来Uber/ユニーク対応）
  // ==========================================================
  hasSeenStoryEvent(eventId) {
    return this.seenStoryEvents.has(String(eventId || ''));
  }

  markStoryEventSeen(eventId) {
    const key = String(eventId || '');
    if (!key || this.seenStoryEvents.has(key)) return false;
    this.seenStoryEvents.add(key);
    this.unlockedArchiveIds.add(`COMM-${key}`);
    const bossMatch = /^boss_clear_(\d+)$/.exec(key);
    if (bossMatch) {
      const mId = bossMatch[1];
      this.unlockedArchiveIds.add(`COMM-boss_enter_${mId}`);
      this.unlockedArchiveIds.add(`COMM-boss_${mId}`);
      // 開戦記録のみ既読だった場合でも討伐後記録の追記に気付けるよう未読に戻す
      this.readArchiveIds.delete(`COMM-boss_${mId}`);
    }
    this._save();
    this._emit();
    return true;
  }

  recordBossEncounterComm(missionId) {
    const mId = Number(missionId);
    if (!Number.isFinite(mId)) return false;
    const enterKey = `COMM-boss_enter_${mId}`;
    const clearEventKey = `boss_clear_${mId}`;
    if (
      this.unlockedArchiveIds.has(enterKey) ||
      this.seenStoryEvents.has(clearEventKey) ||
      this.unlockedArchiveIds.has(`COMM-${clearEventKey}`)
    ) {
      return false;
    }
    this.unlockedArchiveIds.add(enterKey);
    this.readArchiveIds.delete(`COMM-boss_${mId}`);
    this._save();
    this._emit();
    return true;
  }

  /**
   * 乱入エリート（BUG-404 / ERR-500）20秒以内撃破時の確定豪華報酬生成（低頻度・3倍報酬バランス）
   * ・パッチ確定（報酬率に応じて3〜12個）
   * ・高ティア装備を報酬率に応じて複数（6〜15個、高ティアボーナス +18%）
   */
  rollAnomalyPurgeDrops(currentRank, keyScaling = null) {
    const r = Math.max(1, Math.floor(Number(currentRank) || 1));
    const rMult = Math.max(1, Number(keyScaling?.rewardMult) || 1);
    const msBonus = this.getMilestoneBonuses();
    const equipDropMult = (1 + (msBonus.equipDropPct || 0) / 100) * (keyScaling?.equipDropMult || 1);
    const patchDropMult = (1 + (msBonus.patchDropPct || 0) / 100) * (keyScaling?.patchDropMult || 1);

    // 高ティア装備：基本6個 + 報酬率・ドロップ倍率で最大15個までスケール（従来の3倍）
    const equipRaw = (1.6 + Math.min(2.6, (rMult - 1) * 0.55) + Math.min(1.0, (equipDropMult - 1) * 0.6)) * 3;
    const equipCount = Math.max(6, Math.min(15, Math.floor(equipRaw) + (Math.random() < equipRaw - Math.floor(equipRaw) ? 1 : 0)));
    const equips = [];
    for (let i = 0; i < equipCount; i++) {
      equips.push(this.generateEquipmentDrop(r, { bonusHighTierPct: 18 + (keyScaling?.overdriveActive ? 12 : 0) }));
    }

    // パッチ確定：最低3個、報酬率・パッチ倍率で最大12個（従来の3倍）
    const patchRaw = (1.0 + Math.min(2.2, (rMult - 1) * 0.38) + Math.min(0.8, (patchDropMult - 1) * 0.5)) * 3;
    const patchCount = Math.max(3, Math.min(12, Math.floor(patchRaw) + (Math.random() < patchRaw - Math.floor(patchRaw) ? 1 : 0)));
    // レアパッチ（改善・追加・増設）の重みを少し優遇
    const weights = PATCH_LIST.map((p) => (p.weight || 10) * (p.id === 'improve' || p.id === 'add' || p.id === 'expand' ? 1.35 : 1));
    const patches = [];
    for (let i = 0; i < patchCount; i++) {
      const picked = PATCH_LIST[rollWeightedIndex(weights)];
      this.patches[picked.id] = (this.patches[picked.id] || 0) + 1;
      patches.push(picked.id);
    }

    this._save();
    this._emit();
    return { equips, patches };
  }

  /**
   * 戦闘中・撃破・敗北時に実際に表示されたボスセリフをアーカイブへ保存
   * ・既に試験官エントリが解放済みでセリフのみ追記される場合は NEW 通知を出さない
   */
  recordSeenBossLine(missionId, lineText) {
    const mId = Number(missionId);
    const text = String(lineText || '').trim();
    if (!Number.isFinite(mId) || !text) return false;
    const key = String(mId);
    if (!Array.isArray(this.seenBossLines[key])) {
      this.seenBossLines[key] = [];
    }
    if (this.seenBossLines[key].includes(text)) return false;
    this.seenBossLines[key].push(text);
    // すでに解放済みなら readArchiveIds を消さない（NEW通知なし）
    this._save();
    this._emit();
    return true;
  }

  getSeenBossLines(missionId) {
    const key = String(Number(missionId));
    return Array.isArray(this.seenBossLines[key]) ? this.seenBossLines[key] : [];
  }

  recordUberBossEncounterComm(missionId) {
    const mId = Number(missionId);
    if (!Number.isFinite(mId)) return false;
    const enterKey = `UBER-boss_enter_${mId}`;
    const clearKey = `uber_boss_clear_${mId}`;
    if (
      this.unlockedArchiveIds.has(enterKey) ||
      this.seenStoryEvents.has(clearKey) ||
      this.unlockedArchiveIds.has(`UBER-boss_clear_${mId}`)
    ) {
      return false;
    }
    this.unlockedArchiveIds.add(enterKey);
    this.readArchiveIds.delete(`UBER-boss_${mId}`);
    this._save();
    this._emit();
    return true;
  }

  markUberBossCleared(missionId) {
    const mId = Number(missionId);
    if (!Number.isFinite(mId)) return false;
    const clearKey = `uber_boss_clear_${mId}`;
    const isFirst = !this.seenStoryEvents.has(clearKey);
    this.seenStoryEvents.add(clearKey);
    this.unlockedArchiveIds.add(`UBER-boss_enter_${mId}`);
    this.unlockedArchiveIds.add(`UBER-boss_clear_${mId}`);
    this.unlockedArchiveIds.add(`UBER-boss_${mId}`);
    if (isFirst) {
      this.readArchiveIds.delete(`UBER-boss_${mId}`);
    }
    this._save();
    this._emit();
    return isFirst;
  }

  recordSeenUberBossLine(missionId, lineText) {
    const mId = Number(missionId);
    const text = String(lineText || '').trim();
    if (!Number.isFinite(mId) || !text) return false;
    const key = String(mId);
    if (!Array.isArray(this.seenUberBossLines[key])) {
      this.seenUberBossLines[key] = [];
    }
    if (this.seenUberBossLines[key].includes(text)) return false;
    this.seenUberBossLines[key].push(text);
    this._save();
    this._emit();
    return true;
  }

  getSeenUberBossLines(missionId) {
    const key = String(Number(missionId));
    return Array.isArray(this.seenUberBossLines[key]) ? this.seenUberBossLines[key] : [];
  }

  getBossCommState(entry) {
    if (!entry || !entry.isBossComm) {
      return { hasEnter: false, hasClear: false, partial: false };
    }
    if (entry.isUberBossComm) {
      const mId = entry.bossMissionId;
      const hasClear = Boolean(
        this.seenStoryEvents.has(`uber_boss_clear_${mId}`) ||
        this.unlockedArchiveIds.has(`UBER-boss_clear_${mId}`)
      );
      const hasEnter = Boolean(
        hasClear ||
        this.unlockedArchiveIds.has(`UBER-boss_enter_${mId}`) ||
        this.unlockedArchiveIds.has(entry.id)
      );
      return { hasEnter, hasClear, partial: hasEnter && !hasClear };
    }
    const clearKey = entry.commEventId || `boss_clear_${entry.bossMissionId}`;
    const hasClear = Boolean(
      this.seenStoryEvents.has(clearKey) ||
      this.unlockedArchiveIds.has(`COMM-${clearKey}`)
    );
    const hasEnter = Boolean(
      hasClear ||
      (entry.enterUnlockId && this.unlockedArchiveIds.has(entry.enterUnlockId)) ||
      this.unlockedArchiveIds.has(entry.id)
    );
    return { hasEnter, hasClear, partial: hasEnter && !hasClear };
  }

  unlockArchiveEntry(entryId) {
    const key = String(entryId || '');
    if (!key || this.unlockedArchiveIds.has(key)) return false;
    this.unlockedArchiveIds.add(key);
    this._save();
    this._emit();
    return true;
  }

  /**
   * 現在のスキルツリー選択状態（スターゲイザー・キーストーン）をアーカイブへ同期し、
   * 新規に記録されたエントリ一覧を返す（ポップアップ通知用）
   */
  syncSkillArchiveUnlocks(skillManager) {
    if (!skillManager || typeof NS.getAllArchiveEntries !== 'function') return [];
    const newlyUnlocked = [];
    const entries = NS.getAllArchiveEntries();
    for (const ent of entries) {
      if (ent.category !== 'protocol') continue;
      if (this.unlockedArchiveIds.has(ent.id)) continue;
      let hit = false;
      if (ent.refType === 'stargazer' && skillManager.selectedStargazerId === ent.refId) {
        hit = true;
      } else if (ent.refType === 'keystone' && skillManager.allocatedIds && skillManager.allocatedIds.has(ent.refId)) {
        hit = true;
      }
      if (hit) {
        this.unlockedArchiveIds.add(ent.id);
        newlyUnlocked.push(ent);
      }
    }
    if (newlyUnlocked.length > 0) {
      this._save();
      this._emit();
    }
    return newlyUnlocked;
  }

  getAllArchiveEntriesList() {
    return typeof NS.getAllArchiveEntries === 'function' ? NS.getAllArchiveEntries() : [];
  }

  isArchiveLogUnlocked(entry, progression = null) {
    if (!entry) return false;
    if (entry.isBossComm) {
      const st = this.getBossCommState(entry);
      return st.hasEnter || st.hasClear;
    }
    if (this.unlockedArchiveIds.has(entry.id)) return true;
    if (entry.category === 'main') {
      if (entry.stage < 0) return true;
      if (entry.stage === 0) {
        if (this.isMilestoneCompleted(0)) return true;
        if (progression && progression.clearedMissions && progression.clearedMissions.size >= 11) return true;
        return false;
      }
      return this.isMilestoneCompleted(entry.stage);
    }
    if (entry.category === 'comm' && entry.commEventId) {
      return this.seenStoryEvents.has(entry.commEventId);
    }
    if (entry.category === 'scrap') {
      if (entry.unlockMissionId != null) {
        if (progression && progression.clearedMissions && progression.clearedMissions.has(entry.unlockMissionId)) {
          return true;
        }
        for (const setVal of Object.values(this.rankCleared)) {
          if (setVal && setVal.has(entry.unlockMissionId)) return true;
        }
      }
      if (entry.unlockMinRank != null) {
        for (const [rkStr, setVal] of Object.entries(this.rankCleared)) {
          if (Number(rkStr) >= entry.unlockMinRank && setVal && setVal.size > 0) return true;
        }
      }
    }
    return false;
  }

  getUnlockedArchiveLogs(progression = null, category = 'all') {
    const all = this.getAllArchiveEntriesList();
    return all.filter(
      (l) => (category === 'all' || l.category === category) && this.isArchiveLogUnlocked(l, progression)
    );
  }

  getUnreadArchiveCount(progression = null, category = 'all') {
    return this.getUnlockedArchiveLogs(progression, category).filter((l) => !this.readArchiveIds.has(l.id)).length;
  }

  markArchiveLogRead(logId) {
    const key = String(logId || '');
    if (!key || this.readArchiveIds.has(key)) return false;
    this.readArchiveIds.add(key);
    this._save();
    this._emit();
    return true;
  }

  /**
   * ミッションクリア時に該当する「断片記録（SCRAP）」を100%確定で解放（周回・確率抽選なし）
   */
  unlockDeterministicScrapsForClear(missionId, rank = 0) {
    const mId = Number(missionId);
    const rk = Math.max(0, Math.floor(Number(rank) || 0));
    const allScraps = this.getAllArchiveEntriesList().filter(
      (e) => e.category === 'scrap' && !this.unlockedArchiveIds.has(e.id)
    );
    const unlockedNow = [];
    for (const sc of allScraps) {
      const matchMission = sc.unlockMissionId != null && sc.unlockMissionId === mId;
      const matchRank = sc.unlockMinRank != null && rk >= sc.unlockMinRank;
      if (matchMission || matchRank) {
        this.unlockedArchiveIds.add(sc.id);
        unlockedNow.push(sc);
      }
    }
    if (unlockedNow.length > 0) {
      this._save();
      this._emit();
    }
    return unlockedNow;
  }

  rollScrapArchiveDrop() {
    // 確率ドロップ廃止（unlockDeterministicScrapsForClear により100%確定解放）
    return null;
  }

  // ==========================================================
  // 戦績レコード・コレクション・進行度ステージ管理
  // ==========================================================
  recordUniqueDiscovered(uniqueId) {
    if (!uniqueId) return false;
    if (this.discoveredUniqueIds.has(uniqueId)) return false;
    this.discoveredUniqueIds.add(uniqueId);
    this._save();
    this._emit();
    return true;
  }

  getClearedUberMissionIds() {
    const out = [];
    for (const mId of UBER_BOSS_MISSIONS) {
      const clearKey = `uber_boss_clear_${mId}`;
      const mRec = this.combatRecords?.missions?.[String(mId)];
      if (
        this.seenStoryEvents.has(clearKey) ||
        this.unlockedArchiveIds.has(`UBER-boss_clear_${mId}`) ||
        (mRec && mRec.uberClears > 0)
      ) {
        out.push(mId);
      }
    }
    return out;
  }

  isAllUberCleared() {
    return this.getClearedUberMissionIds().length >= UBER_BOSS_MISSIONS.size;
  }

  hasSeenCinematic(id) {
    return this.seenMilestoneCinematics.has(String(id));
  }

  markCinematicSeen(id) {
    if (!id) return false;
    const key = String(id);
    if (this.seenMilestoneCinematics.has(key)) return false;
    this.seenMilestoneCinematics.add(key);
    this._save();
    this._emit();
    return true;
  }

  /**
   * 進行度ステージ（タイトル画面変化用）
   * 0: 初期 / 1: キャンペーンクリア済 / 2: 最終ログ(Rank XVI全制覇)復号済 / 3: 全UBER制覇済
   */
  getProgressionStage(progression = null) {
    if (this.isAllUberCleared()) return 3;
    if (this.claimedMilestones.has('MS-16')) return 2;
    if (this.claimedMilestones.has('MS-00') || (progression && progression.clearedMissions && progression.clearedMissions.has(11))) {
      return 1;
    }
    return 0;
  }

  recordCombatSummary({
    missionId,
    isVictory = false,
    isEndless = false,
    isUber = false,
    rank = 0,
    clearTimeSec = 0,
    noDamage = false,
    kills = 0,
    parries = 0,
    maxParryChain = 0,
    peakDps = 0,
    stargazerId = null,
  } = {}) {
    if (!this.combatRecords) this.combatRecords = this._createDefaultCombatRecords();
    const rec = this.combatRecords;
    rec.totalRuns = (rec.totalRuns || 0) + 1;
    if (isVictory) rec.totalClears = (rec.totalClears || 0) + 1;
    rec.totalKills = (rec.totalKills || 0) + Math.max(0, Math.floor(kills || 0));
    rec.totalParries = (rec.totalParries || 0) + Math.max(0, Math.floor(parries || 0));
    if (maxParryChain > (rec.bestParryChain || 0)) rec.bestParryChain = Math.floor(maxParryChain);
    if (peakDps > (rec.bestPeakDps || 0)) rec.bestPeakDps = Math.round(peakDps);
    rec.totalPlaySeconds = (rec.totalPlaySeconds || 0) + Math.max(0, Number(clearTimeSec) || 0);

    let isNewBestTime = false;
    let prevBestTime = null;
    let isFirstNoDamage = false;

    const mKey = String(Number(missionId) || 1);
    if (!rec.missions) rec.missions = {};
    if (!rec.missions[mKey]) {
      rec.missions[mKey] = {
        clears: 0,
        bestTimeSec: null,
        noDamage: false,
        highestRank: 0,
        uberClears: 0,
        uberBestTimeSec: null,
        uberNoDamage: false,
      };
    }
    const mr = rec.missions[mKey];

    if (isVictory && !isEndless) {
      if (isUber) {
        mr.uberClears = (mr.uberClears || 0) + 1;
        prevBestTime = mr.uberBestTimeSec;
        if (clearTimeSec > 0 && (mr.uberBestTimeSec === null || clearTimeSec < mr.uberBestTimeSec)) {
          isNewBestTime = mr.uberBestTimeSec !== null;
          mr.uberBestTimeSec = Number(clearTimeSec.toFixed(2));
        }
        if (noDamage) {
          if (!mr.uberNoDamage) isFirstNoDamage = true;
          mr.uberNoDamage = true;
        }
      } else {
        mr.clears = (mr.clears || 0) + 1;
        if (rank > (mr.highestRank || 0)) mr.highestRank = rank;
        prevBestTime = mr.bestTimeSec;
        if (clearTimeSec > 0 && (mr.bestTimeSec === null || clearTimeSec < mr.bestTimeSec)) {
          isNewBestTime = mr.bestTimeSec !== null;
          mr.bestTimeSec = Number(clearTimeSec.toFixed(2));
        }
        if (noDamage) {
          if (!mr.noDamage) isFirstNoDamage = true;
          mr.noDamage = true;
        }
      }

      if (stargazerId) {
        if (!rec.stargazerClears) rec.stargazerClears = {};
        if (!rec.stargazerClears[stargazerId]) {
          rec.stargazerClears[stargazerId] = { rank16: false, uberMissions: [] };
        }
        const sgRec = rec.stargazerClears[stargazerId];
        if (!Array.isArray(sgRec.uberMissions)) sgRec.uberMissions = [];
        if (rank >= MAX_KEY_RANK && !isUber) sgRec.rank16 = true;
        if (isUber && UBER_BOSS_MISSIONS.has(Number(missionId))) {
          if (!sgRec.uberMissions.includes(Number(missionId))) {
            sgRec.uberMissions.push(Number(missionId));
          }
          sgRec.rank16 = true;
        }
      }
    }

    this._save();
    this._emit();
    return {
      isNewBestTime,
      prevBestTime,
      isFirstNoDamage,
      isAllUberNow: this.isAllUberCleared(),
    };
  }
}

NS.ROMAN_NUMERALS = ROMAN_NUMERALS;
NS.MAX_KEY_RANK = MAX_KEY_RANK;
NS.UBER_BOSS_MISSIONS = UBER_BOSS_MISSIONS;
NS.UBER_KEY_MUTATION_CHANCE = UBER_KEY_MUTATION_CHANCE;
NS.toRoman = toRoman;
NS.getMissionProgressionScaling = getMissionProgressionScaling;
NS.getKeyRankScaling = getKeyRankScaling;
NS.getEndlessWaveConfig = getEndlessWaveConfig;
NS.KEY_DOWNSIDE_POOL = KEY_DOWNSIDE_POOL;
NS.KEY_UPSIDE_POOL = KEY_UPSIDE_POOL;
NS.KEY_UPSIDE_RANGES = KEY_UPSIDE_RANGES;
NS.formatKeyDownside = formatKeyDownside;
NS.formatKeyUpside = formatKeyUpside;
NS.EQUIP_SLOTS = EQUIP_SLOTS;
NS.FRAME_EQUIPMENT_CATALOG = FRAME_EQUIPMENT_CATALOG;
NS.FRAME_IMPLICIT_DEFS = FRAME_IMPLICIT_DEFS;
NS.getEquipmentImplicits = getEquipmentImplicits;
NS.UNIQUE_EQUIPMENT_CATALOG = UNIQUE_EQUIPMENT_CATALOG;
NS.UNIQUE_EQUIPMENT_LIST = UNIQUE_EQUIPMENT_LIST;
NS.getUniqueDef = getUniqueDef;
NS.isGunSlotSaberItem = isGunSlotSaberItem;
NS.getMaxNormalAffixCount = getMaxNormalAffixCount;
NS.formatUniqueMod = formatUniqueMod;
NS.WEAPON_EXCLUDED_AFFIXES = WEAPON_EXCLUDED_AFFIXES;
NS.isAffixAllowedForEquipment = isAffixAllowedForEquipment;
NS.EQUIP_AFFIX_POOL = EQUIP_AFFIX_POOL;
NS.EQUIP_AFFIX_MAP = EQUIP_AFFIX_MAP;
NS.formatEquipAffix = formatEquipAffix;
NS.getEnhanceDamageMult = getEnhanceDamageMult;
NS.getEnhanceSuccessRatePct = getEnhanceSuccessRatePct;
NS.getEnhanceCost = getEnhanceCost;
NS.PATCH_CATALOG = PATCH_CATALOG;
NS.PATCH_LIST = PATCH_LIST;
NS.getImprovePatchRatePct = getImprovePatchRatePct;
NS.getExpandPatchRatePct = getExpandPatchRatePct;
NS.getAddPatchRatePct = getAddPatchRatePct;
NS.MILESTONE_DEFS = MILESTONE_DEFS;
NS.EndgameManager = EndgameManager;
})(window.DanmakuProto = window.DanmakuProto || {});
