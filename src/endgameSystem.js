(function (NS) {
'use strict';

const ENDGAME_SAVE_KEY = 'danmaku_proto_endgame_v1';

// ============================================================
// ローマ数字 & ミッションランク (I 〜 XVI)
// ============================================================
const ROMAN_NUMERALS = [
  '',
  'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII',
  'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI',
];

const MAX_KEY_RANK = 16;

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
function getKeyRankScaling(rank, keyMods = [], missionId = 1) {
  const r = Math.max(0, Math.min(MAX_KEY_RANK, Math.floor(Number(rank) || 0)));
  const ms = getMissionProgressionScaling(missionId);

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
  let rewardMult = ms.rewardMult * (r === 0 ? 1 : 1 + 0.40 * r + 0.11 * r * r);
  const rankEquipDropMult = r === 0 ? 1 : 1 + 0.08 * r + 0.008 * r * r;

  // キー補正（不利側面・有利側面）の集計
  const keyEffects = {
    enemyHpPct: 0,
    enemyDamagePct: 0,
    enemyPosturePct: 0,
    enemySpawnPct: 0,
    enemyAilmentPct: 0,
    enemySpeedPct: 0,
    modDropPct: 0,
    goldGainPct: 0,
    equipDropPct: 0,
    xpGainPct: 0,
    playerDamagePct: 0,
    playerAttackSpeedPct: 0,
    playerMaxHpPct: 0,
    playerMoveSpeedPct: 0,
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

  hpMult *= 1 + keyEffects.enemyHpPct / 100;
  damageMult *= 1 + keyEffects.enemyDamagePct / 100;
  postureMult *= 1 + keyEffects.enemyPosturePct / 100;
  if (keyEffects.enemySpawnPct > 0) {
    extraConcurrentMobs += Math.max(1, Math.round(keyEffects.enemySpawnPct / 15));
    spawnIntervalScale = Math.max(0.12, spawnIntervalScale / (1 + keyEffects.enemySpawnPct / 100));
  }

  return {
    level: r,
    rank: r,
    roman: toRoman(r),
    hpMult,
    postureMult,
    damageMult,
    extraConcurrentMobs,
    spawnIntervalScale,
    spawnBurstCount,
    rewardMult,
    enemySpeedMult: 1 + keyEffects.enemySpeedPct / 100,
    enemyAilmentChancePct: keyEffects.enemyAilmentPct,
    modDropMult: 1 + keyEffects.modDropPct / 100,
    goldGainMult: 1 + keyEffects.goldGainPct / 100,
    equipDropMult: rankEquipDropMult * (1 + keyEffects.equipDropPct / 100),
    xpGainMult: 1 + keyEffects.xpGainPct / 100,
    keyEffects,
  };
}

// ============================================================
// ミッションキー補正定義（不利側面1つ ＋ 有利側面1つ のペア）
// ============================================================
const KEY_DOWNSIDE_POOL = [
  { id: 'enemyHpPct', label: '敵のライフ', unit: '%', suffix: '増加', minBase: 12, maxBase: 80, fmt: (v) => `敵のライフ +${v}%` },
  { id: 'enemyDamagePct', label: '敵のダメージ', unit: '%', suffix: '増加', minBase: 10, maxBase: 65, fmt: (v) => `敵のダメージ +${v}%` },
  { id: 'enemyPosturePct', label: '敵の体幹耐久', unit: '%', suffix: '増加', minBase: 12, maxBase: 75, fmt: (v) => `敵の体幹耐久 +${v}%` },
  { id: 'enemySpawnPct', label: '敵の出現数・湧き速度', unit: '%', suffix: '増加', minBase: 15, maxBase: 70, fmt: (v) => `敵の出現数・頻度 +${v}%` },
  { id: 'enemyAilmentPct', label: '敵の状態異常付与確率', unit: '%', suffix: '', minBase: 10, maxBase: 55, fmt: (v) => `敵の状態異常付与確率 +${v}%` },
  { id: 'enemySpeedPct', label: '敵の移動・弾速', unit: '%', suffix: '増加', minBase: 8, maxBase: 40, fmt: (v) => `敵の移動・弾速 +${v}%` },
];

const KEY_UPSIDE_POOL = [
  { id: 'modDropPct', label: 'MODドロップ率', unit: '%', fmt: (v) => `MODドロップ率 +${v}%` },
  { id: 'goldGainPct', label: 'ゴールド獲得量', unit: '%', fmt: (v) => `ゴールド獲得量 +${v}%` },
  { id: 'equipDropPct', label: '装備ドロップ率', unit: '%', fmt: (v) => `装備ドロップ率 +${v}%` },
  { id: 'xpGainPct', label: '獲得経験値', unit: '%', fmt: (v) => `獲得経験値 +${v}%` },
  { id: 'playerDamagePct', label: '自機の全ダメージ', unit: '%', fmt: (v) => `自機ダメージ +${v}%増加` },
  { id: 'playerAttackSpeedPct', label: '自機の攻撃速度', unit: '%', fmt: (v) => `自機攻撃速度 +${v}%増加` },
  { id: 'playerMaxHpPct', label: '自機の最大ライフ', unit: '%', fmt: (v) => `自機最大ライフ +${v}%増加` },
  { id: 'playerMoveSpeedPct', label: '自機の移動速度', unit: '%', fmt: (v) => `自機移動速度 +${v}%増加` },
];

const KEY_UPSIDE_RANGES = {
  modDropPct: [15, 110],
  goldGainPct: [20, 140],
  equipDropPct: [20, 130],
  xpGainPct: [15, 100],
  playerDamagePct: [10, 45],
  playerAttackSpeedPct: [6, 28],
  playerMaxHpPct: [10, 45],
  playerMoveSpeedPct: [6, 25],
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

function rollKeyModPair(rank) {
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
  const t = (r - 1) / (MAX_KEY_RANK - 1);
  const dDef = KEY_DOWNSIDE_POOL[Math.floor(Math.random() * KEY_DOWNSIDE_POOL.length)];
  const uDef = KEY_UPSIDE_POOL[Math.floor(Math.random() * KEY_UPSIDE_POOL.length)];

  const dMin = dDef.minBase;
  const dMax = dDef.maxBase;
  const dCenter = dMin + (dMax - dMin) * (0.15 + 0.75 * t);
  const dSpan = (dMax - dMin) * 0.22;
  const dVal = Math.max(dMin, Math.min(dMax, Math.round(dCenter + (Math.random() * 2 - 1) * dSpan)));

  const [uMin, uMax] = KEY_UPSIDE_RANGES[uDef.id] || [10, 50];
  const uCenter = uMin + (uMax - uMin) * (0.15 + 0.75 * t);
  const uSpan = (uMax - uMin) * 0.22;
  const uVal = Math.max(uMin, Math.min(uMax, Math.round(uCenter + (Math.random() * 2 - 1) * uSpan)));

  return {
    downside: { id: dDef.id, value: dVal },
    upside: { id: uDef.id, value: uVal },
  };
}

function formatKeyDownside(d) {
  const def = KEY_DOWNSIDE_POOL.find((x) => x.id === d.id);
  return def ? def.fmt(d.value) : `${d.id} +${d.value}%`;
}

function formatKeyUpside(u) {
  const def = KEY_UPSIDE_POOL.find((x) => x.id === u.id);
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
// 装備補正値（アフィックス）定義 & 5ティア分割
// ・最大値はスキルツリーのノータブルで増加できる最大値を基準に設定
// ・武器スロット2箇所のみ「ベース攻撃力(最大160%)」「ベース攻撃速度(最大25%)」が付与可能
// ・T5(最低) 〜 T1(最高) の5ティア分割
// ============================================================
function makeTiers(minVal, maxVal, decimals = 0) {
  // 均等に5分割: index 0 -> T5, index 4 -> T1
  const tiers = [];
  const step = (maxVal - minVal) / 5;
  const pow = Math.pow(10, decimals);
  const roundD = (n) => Math.round(n * pow) / pow;
  for (let i = 0; i < 5; i++) {
    const tierNum = 5 - i; // 5, 4, 3, 2, 1
    let lo = i === 0 ? minVal : roundD(minVal + step * i + (decimals === 0 ? 1 : 0.1));
    let hi = i === 4 ? maxVal : roundD(minVal + step * (i + 1));
    if (lo > hi) lo = hi;
    tiers.push({ tier: tierNum, min: lo, max: hi });
  }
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
      { tier: 5, min: 10, max: 39 },
      { tier: 4, min: 40, max: 69 },
      { tier: 3, min: 70, max: 99 },
      { tier: 2, min: 100, max: 129 },
      { tier: 1, min: 130, max: 160 },
    ],
    weight: 16,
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
  { id: 'maxHp', label: '最大ライフ', target: { bucket: 'maxHp', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 12, fmt: (v) => `最大ライフ ${v}% 増加` },
  { id: 'maxEnergy', label: '最大エネルギー', target: { bucket: 'maxEnergy', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 10, fmt: (v) => `最大エネルギー ${v}% 増加` },
  { id: 'energyRegen', label: 'エネルギー回復効率', target: { bucket: 'energyRegen', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 30), weight: 11, fmt: (v) => `エネルギー回復効率 ${v}% 増加` },
  { id: 'allDamage', label: 'すべてのダメージ', target: { bucket: 'allDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 10, fmt: (v) => `すべてのダメージ ${v}% 増加` },
  { id: 'meleeDamage', label: '近接ダメージ', target: { bucket: 'meleeDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 9, fmt: (v) => `近接ダメージ ${v}% 増加` },
  { id: 'gunDamage', label: '機銃ダメージ', target: { bucket: 'gunDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 9, fmt: (v) => `機銃ダメージ ${v}% 増加` },
  { id: 'rifleDamage', label: 'ライフルダメージ', target: { bucket: 'rifleDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 25), weight: 7, fmt: (v) => `ライフルダメージ ${v}% 増加` },
  { id: 'missileDamage', label: 'ミサイルダメージ', target: { bucket: 'missileDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 25), weight: 7, fmt: (v) => `ミサイルダメージ ${v}% 増加` },
  { id: 'pulseDamage', label: 'パルスダメージ', target: { bucket: 'pulseDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 25), weight: 7, fmt: (v) => `パルスダメージ ${v}% 増加` },
  { id: 'thermalDamage', label: '熱ダメージ', target: { damageType: 'thermal', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 8, fmt: (v) => `熱ダメージ ${v}% 増加` },
  { id: 'physicalDamage', label: '物理ダメージ', target: { damageType: 'physical', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 8, fmt: (v) => `物理ダメージ ${v}% 増加` },
  { id: 'explosiveDamage', label: '爆破ダメージ', target: { damageType: 'explosive', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 7, fmt: (v) => `爆破ダメージ ${v}% 増加` },
  { id: 'emDamage', label: '電磁ダメージ', target: { damageType: 'em', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 7, fmt: (v) => `電磁ダメージ ${v}% 増加` },
  { id: 'allAttackSpeed', label: 'すべての攻撃速度', target: { bucket: 'allAttackSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 10, fmt: (v) => `すべての攻撃速度 ${v}% 増加` },
  { id: 'gunAttackSpeed', label: '機銃攻撃速度', target: { bucket: 'gunAttackSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `機銃攻撃速度 ${v}% 増加` },
  { id: 'meleeSpeed', label: '近接攻撃速度', target: { bucket: 'meleeSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `近接攻撃速度 ${v}% 増加` },
  { id: 'allAttackArea', label: 'すべての攻撃範囲', target: { bucket: 'allAttackArea', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 9, fmt: (v) => `すべての攻撃範囲 ${v}% 増加` },
  { id: 'meleeRange', label: '近接攻撃射程', target: { bucket: 'meleeRange', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 7, fmt: (v) => `近接攻撃射程 ${v}% 増加` },
  { id: 'meleeArc', label: '近接攻撃角度', target: { bucket: 'meleeArc', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 6, fmt: (v) => `近接攻撃角度 ${v}% 増加` },
  { id: 'gunRange', label: '機銃射程', target: { bucket: 'gunRange', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `機銃射程 ${v}% 増加` },
  { id: 'gunArea', label: '機銃攻撃範囲', target: { bucket: 'gunArea', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `機銃攻撃範囲 ${v}% 増加` },
  { id: 'magazineSize', label: 'マガジンサイズ', target: { bucket: 'magazineSize', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `マガジンサイズ ${v}% 増加` },
  { id: 'reloadSpeed', label: 'リロード速度', target: { bucket: 'reloadSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `リロード速度 ${v}% 増加` },
  { id: 'postureDamage', label: '体幹ダメージ', target: { bucket: 'postureDamage', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 10, fmt: (v) => `体幹ダメージ ${v}% 増加` },
  { id: 'breakDamageMult', label: '対ブレイク倍率', target: { bucket: 'breakDamageMult', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 9, fmt: (v) => `対ブレイク倍率 ${v}% 増加` },
  { id: 'dodgeCooldownEff', label: '回避クールダウン効率', target: { bucket: 'dodgeCooldownEff', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 20), weight: 9, fmt: (v) => `回避CD効率 ${v}% 増加` },
  { id: 'dodgeInvuln', label: '回避無敵時間', target: { bucket: 'dodgeInvuln', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 10), weight: 8, fmt: (v) => `回避無敵時間 ${v}% 増加` },
  { id: 'moveSpeed', label: '移動速度', target: { bucket: 'moveSpeed', kind: 'inc' }, unit: '%', tiers: makeTiers(1, 15), weight: 10, fmt: (v) => `移動速度 ${v}% 増加` },
  { id: 'guardEnergyCost', label: '防御時消費エネルギー軽減', target: { bucket: 'guardEnergyCost', kind: 'inc', sign: -1 }, unit: '%', tiers: makeTiers(1, 25), weight: 7, fmt: (v) => `防御時消費エネ ${v}% 軽減` },
  { id: 'dmgReductionPct', label: 'ダメージ軽減', target: { prop: 'dmgReductionPct' }, unit: '%', tiers: makeTiers(1, 10), weight: 9, fmt: (v) => `ダメージ軽減 +${v}%` },
  { id: 'lifeRegenPctPerSec', label: '毎秒ライフ自動回復', target: { prop: 'lifeRegenPctPerSec' }, unit: '%', decimals: 1, tiers: makeTiers(0.1, 2.0, 1), weight: 8, fmt: (v) => `毎秒最大ライフ ${v}% 自動回復` },
  { id: 'meleeLeechPct', label: '近接ライフ吸収', target: { prop: 'meleeLeechPct' }, unit: '%', tiers: makeTiers(1, 10), weight: 6, fmt: (v) => `近接ダメージの ${v}% をライフ吸収` },
  { id: 'ailmentAvoidChancePct', label: '状態異常回避確率', target: { prop: 'ailmentAvoidChancePct' }, unit: '%', tiers: makeTiers(1, 30), weight: 6, fmt: (v) => `状態異常回避確率 +${v}%` },
  { id: 'ailmentThresholdIncPct', label: '状態異常閾値', target: { prop: 'ailmentThresholdIncPct' }, unit: '%', tiers: makeTiers(1, 30), weight: 6, fmt: (v) => `状態異常閾値 ${v}% 増加` },
  { id: 'traumaChancePct', label: '外傷確率', target: { prop: 'traumaChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `外傷確率 +${v}%` },
  { id: 'magnetChancePct', label: '帯磁確率', target: { prop: 'magnetChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `帯磁確率 +${v}%` },
  { id: 'aftershockChancePct', label: '余波確率', target: { prop: 'aftershockChancePct' }, unit: '%', tiers: makeTiers(1, 10), weight: 7, fmt: (v) => `余波確率 +${v}%` },
  { id: 'attrCalc', label: '演算', target: { attribute: 'calc' }, unit: '', tiers: makeTiers(1, 25), weight: 9, fmt: (v) => `演算 +${v}` },
  { id: 'attrDrive', label: '駆動', target: { attribute: 'drive' }, unit: '', tiers: makeTiers(1, 25), weight: 9, fmt: (v) => `駆動 +${v}` },
  { id: 'attrCirc', label: '循環', target: { attribute: 'circ' }, unit: '', tiers: makeTiers(1, 25), weight: 9, fmt: (v) => `循環 +${v}` },
];

const EQUIP_AFFIX_MAP = Object.fromEntries(EQUIP_AFFIX_POOL.map((a) => [a.id, a]));

function formatEquipAffix(affix) {
  const def = EQUIP_AFFIX_MAP[affix.id];
  if (!def) return `${affix.id}: ${affix.value}`;
  return def.fmt(affix.value);
}

/**
 * 装備の補正数ロール（1〜6個）
 * ・ランクによって上限が固定されるのではなく、確率分布に強いバイアスを掛ける
 * ・ランクIでは1個が非常に高く、ランクXVIでは5個が非常に高い
 * ・6個は全ランク通して激レア
 */
function rollEquipAffixCount(rank, sixAffixMult = 1) {
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
  const t = (r - 1) / (MAX_KEY_RANK - 1); // 0..1
  // 6個は激レア（ランクI: 0.08% 〜 ランクXVI: 1.5%）
  const sixChance = (0.0008 + 0.0142 * Math.pow(t, 1.8)) * Math.max(1, sixAffixMult);
  if (Math.random() < sixChance) return 6;

  // 1..5個の中心値が 1.0 -> 5.0 に推移
  const center = 1 + t * 4;
  const sigma = 0.72;
  const weights = [1, 2, 3, 4, 5].map((k) => Math.exp(-Math.pow((k - center) / sigma, 2)) + 0.008);
  return rollWeightedIndex(weights) + 1;
}

/**
 * 装備アフィックスのティアロール（5〜1、1が最高）
 * ・ランクIではT5が非常に高く、ランクXVIではT1が非常に高い（全ティア常に排出可能性あり）
 */
function rollEquipAffixTier(rank, highTierBonusPct = 0) {
  const r = Math.max(1, Math.min(MAX_KEY_RANK, Math.floor(rank) || 1));
  const effectiveR = Math.min(MAX_KEY_RANK, r + (highTierBonusPct / 100) * 2.5);
  const t = (effectiveR - 1) / (MAX_KEY_RANK - 1); // 0..1
  // 中心値が 5.0 -> 1.0 に推移
  const center = 5 - t * 4;
  const sigma = 0.78;
  const tierList = [5, 4, 3, 2, 1];
  const weights = tierList.map((tier) => Math.exp(-Math.pow((tier - center) / sigma, 2)) + 0.01);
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
    // +1: 100%, +2: 80%, +3: 60%, +4: 40%, +5: 20%
    return 120 - target * 20;
  }
  // +6以降は急速に除算低下するが0にはならない
  const raw = 20 / Math.pow(2, target - 5);
  return Math.max(0.01, Math.round(raw * 1000) / 1000);
}

function getEnhanceCost(currentLevel) {
  const target = Math.max(1, Math.floor(Number(currentLevel) || 0) + 1);
  if (target <= 5) {
    const cheapTable = [0, 150, 300, 500, 800, 1200];
    return cheapTable[target] || 1200;
  }
  // +6以降は二次関数的に増加
  const over = target - 5;
  return Math.round(1200 + 900 * over + 650 * over * over);
}

// ============================================================
// 17段階マイルストーン定義（通常M1-11 + ランクI〜XVI M1-11）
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
    oneTime: { gold: 500, sp: 0, stargazer: 0 },
  },
  {
    stage: 1,
    rank: 1,
    title: 'ランク I 全制覇（M1〜M11）',
    shortLabel: 'RANK I',
    unlocks: ['ショップ「武器強化」解放（最大 +1）'],
    rewardSummary: '武器強化機能解放（最大 +1） / 報酬 $1,500',
    effects: { enhanceCap: 1 },
    oneTime: { gold: 1500, sp: 0, stargazer: 0 },
  },
  {
    stage: 2,
    rank: 2,
    title: 'ランク II 全制覇（M1〜M11）',
    shortLabel: 'RANK II',
    unlocks: ['機体ロードアウトスロット +1（計2枠）'],
    rewardSummary: 'ロードアウト枠 +1 / 永続: 装備ドロップ率 +10%',
    effects: { loadoutSlotsAdd: 1, equipDropPct: 10 },
    oneTime: { gold: 2000, sp: 0, stargazer: 0 },
  },
  {
    stage: 3,
    rank: 3,
    title: 'ランク III 全制覇（M1〜M11）',
    shortLabel: 'RANK III',
    unlocks: ['★ スターゲイザーポイント +2（上級職ツリー）'],
    rewardSummary: '★ スターゲイザーPt +2 / 報酬 $3,000',
    effects: {},
    oneTime: { gold: 3000, sp: 0, stargazer: 2 },
  },
  {
    stage: 4,
    rank: 4,
    title: 'ランク IV 全制覇（M1〜M11）',
    shortLabel: 'RANK IV',
    unlocks: ['武器強化上限 +2 解放'],
    rewardSummary: '武器強化上限 +2 / 永続: MODドロップ率 +10%',
    effects: { enhanceCap: 2, modDropPct: 10 },
    oneTime: { gold: 3500, sp: 0, stargazer: 0 },
  },
  {
    stage: 5,
    rank: 5,
    title: 'ランク V 全制覇（M1〜M11）',
    shortLabel: 'RANK V',
    unlocks: ['機体ロードアウトスロット +1（計3枠）'],
    rewardSummary: 'ロードアウト枠 +1 / 永続: MODショップリロール費用 -20%',
    effects: { loadoutSlotsAdd: 1, shopRerollDiscountPct: 20 },
    oneTime: { gold: 4500, sp: 0, stargazer: 0 },
  },
  {
    stage: 6,
    rank: 6,
    title: 'ランク VI 全制覇（M1〜M11）',
    shortLabel: 'RANK VI',
    unlocks: ['永続: ゴールド獲得量 +15%'],
    rewardSummary: '永続: ゴールド +15% / ボーナス +2 SP',
    effects: { goldGainPct: 15 },
    oneTime: { gold: 5000, sp: 2, stargazer: 0 },
  },
  {
    stage: 7,
    rank: 7,
    title: 'ランク VII 全制覇（M1〜M11）',
    shortLabel: 'RANK VII',
    unlocks: ['武器強化上限 +3 解放'],
    rewardSummary: '武器強化上限 +3 / 報酬 $6,000',
    effects: { enhanceCap: 3 },
    oneTime: { gold: 6000, sp: 0, stargazer: 0 },
  },
  {
    stage: 8,
    rank: 8,
    title: 'ランク VIII 全制覇（M1〜M11）',
    shortLabel: 'RANK VIII',
    unlocks: ['機体ロードアウトスロット +1（計4枠）'],
    rewardSummary: 'ロードアウト枠 +1 / 永続: 高ティア補正出現率 +10%',
    effects: { loadoutSlotsAdd: 1, highTierBonusPct: 10 },
    oneTime: { gold: 8000, sp: 0, stargazer: 0 },
  },
  {
    stage: 9,
    rank: 9,
    title: 'ランク IX 全制覇（M1〜M11）',
    shortLabel: 'RANK IX',
    unlocks: ['★ スターゲイザーポイント +2（上級職ツリー・計4pt）'],
    rewardSummary: '★ スターゲイザーPt +2 / 報酬 $10,000',
    effects: {},
    oneTime: { gold: 10000, sp: 0, stargazer: 2 },
  },
  {
    stage: 10,
    rank: 10,
    title: 'ランク X 全制覇（M1〜M11）',
    shortLabel: 'RANK X',
    unlocks: ['武器強化上限 +4 解放'],
    rewardSummary: '武器強化上限 +4 / 永続: 装備ドロップ率 +15%',
    effects: { enhanceCap: 4, equipDropPct: 15 },
    oneTime: { gold: 12000, sp: 0, stargazer: 0 },
  },
  {
    stage: 11,
    rank: 11,
    title: 'ランク XI 全制覇（M1〜M11）',
    shortLabel: 'RANK XI',
    unlocks: ['機体ロードアウトスロット +1（計5枠）'],
    rewardSummary: 'ロードアウト枠 +1 / 永続: MODドロップ率 +15%',
    effects: { loadoutSlotsAdd: 1, modDropPct: 15 },
    oneTime: { gold: 15000, sp: 0, stargazer: 0 },
  },
  {
    stage: 12,
    rank: 12,
    title: 'ランク XII 全制覇（M1〜M11）',
    shortLabel: 'RANK XII',
    unlocks: ['永続: ゴールド獲得量 +20%'],
    rewardSummary: '永続: ゴールド +20% / ボーナス +3 SP',
    effects: { goldGainPct: 20 },
    oneTime: { gold: 18000, sp: 3, stargazer: 0 },
  },
  {
    stage: 13,
    rank: 13,
    title: 'ランク XIII 全制覇（M1〜M11）',
    shortLabel: 'RANK XIII',
    unlocks: ['武器強化上限 +5 解放'],
    rewardSummary: '武器強化上限 +5 / 報酬 $20,000',
    effects: { enhanceCap: 5 },
    oneTime: { gold: 20000, sp: 0, stargazer: 0 },
  },
  {
    stage: 14,
    rank: 14,
    title: 'ランク XIV 全制覇（M1〜M11）',
    shortLabel: 'RANK XIV',
    unlocks: ['機体ロードアウトスロット +1（計6枠）'],
    rewardSummary: 'ロードアウト枠 +1 / 永続: キー追加ドロップ率 +20%',
    effects: { loadoutSlotsAdd: 1, keyDropPct: 20 },
    oneTime: { gold: 25000, sp: 0, stargazer: 0 },
  },
  {
    stage: 15,
    rank: 15,
    title: 'ランク XV 全制覇（M1〜M11）',
    shortLabel: 'RANK XV',
    unlocks: ['永続: 6補正（激レア）装備出現率 1.5倍'],
    rewardSummary: '永続: 6補正装備率1.5x / ボーナス +5 SP',
    effects: { sixAffixMult: 1.5 },
    oneTime: { gold: 35000, sp: 5, stargazer: 0 },
  },
  {
    stage: 16,
    rank: 16,
    title: 'ランク XVI 全制覇（M1〜M11）',
    shortLabel: 'RANK XVI',
    unlocks: ['★ 武器強化上限 完全解放（+6以上無制限！）'],
    rewardSummary: '武器強化上限撤廃（+6〜無制限） / 永続: 装備ドロップ率+25% / $50,000',
    effects: { enhanceCap: Infinity, equipDropPct: 25 },
    oneTime: { gold: 50000, sp: 0, stargazer: 0 },
  },
];

// ============================================================
// EndgameManager（キー・装備品・強化・マイルストーン・ロードアウト・MODショップ）
// ============================================================
class EndgameManager {
  constructor() {
    this.nextKeyUid = 1;
    this.nextEquipUid = 1;

    // ミッションキー所持＆ミッション別挿入マップ（missionId -> keyUid）
    this.keys = [];
    this.insertedKeysByMission = {};
    this.keyTutorialSeen = false;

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

    // ショップ通知（強化解放・上限解放・MOD販売解放など）
    this.shopNotifications = []; // string[]

    // MOD販売ショップ（6枠・基地離脱でリロール・ゴールドリロールで+30%）
    this.modShopStock = [];
    this.modShopRerollCount = 0;
    this.modShopBaseRerollCost = 300;

    // 機体ロードアウトスロット
    this.loadouts = []; // [{ name, slots: { weapon1, weapon2, wing, booster, core } }]

    this.listeners = new Set();
    this._load();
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

  _save() {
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
          keyTutorialSeen: this.keyTutorialSeen,
          equipment: this.equipment,
          equippedSlots: this.equippedSlots,
          rankCleared: rcObj,
          claimedMilestones: Array.from(this.claimedMilestones),
          stargazerPoints: this.stargazerPoints,
          shopNotifications: this.shopNotifications,
          modShopStock: this.modShopStock,
          modShopRerollCount: this.modShopRerollCount,
          loadouts: this.loadouts,
        })
      );
    } catch {
      // ignore
    }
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
      if (typeof d.keyTutorialSeen === 'boolean') this.keyTutorialSeen = d.keyTutorialSeen;
      if (Array.isArray(d.equipment)) this.equipment = d.equipment;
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
      if (Array.isArray(d.shopNotifications)) this.shopNotifications = d.shopNotifications;
      if (Array.isArray(d.modShopStock)) this.modShopStock = d.modShopStock;
      if (typeof d.modShopRerollCount === 'number') this.modShopRerollCount = Math.max(0, Math.floor(d.modShopRerollCount));
      if (Array.isArray(d.loadouts)) this.loadouts = d.loadouts;
    } catch {
      // ignore
    }
  }

  _ensureStarterEquipment() {
    let changed = false;
    const ensureItem = (slot, baseId) => {
      let found = this.equipment.find((e) => e.baseId === baseId);
      if (!found) {
        found = this._buildEquipmentObject(slot, baseId, 0, [], 0, false);
        this.equipment.push(found);
        changed = true;
      }
      if (!this.equippedSlots[slot] || !this.getEquipmentByUid(this.equippedSlots[slot])) {
        this.equippedSlots[slot] = found.uid;
        changed = true;
      }
    };
    ensureItem('weapon1', 'saber');
    ensureItem('weapon2', 'rifle');
    ensureItem('wing', 'wing_std');
    ensureItem('booster', 'booster_std');
    ensureItem('core', 'core_std');
    if (changed) this._save();
  }

  resetAllData() {
    this.nextKeyUid = 1;
    this.nextEquipUid = 1;
    this.keys = [];
    this.insertedKeysByMission = {};
    this.keyTutorialSeen = false;
    this.equipment = [];
    this.equippedSlots = { weapon1: null, weapon2: null, wing: null, booster: null, core: null };
    this.rankCleared = {};
    this.claimedMilestones.clear();
    this.stargazerPoints = 0;
    this.shopNotifications = [];
    this.modShopStock = [];
    this.modShopRerollCount = 0;
    this.loadouts = [];
    try {
      localStorage.removeItem(ENDGAME_SAVE_KEY);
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
    if (!item) return 'なし';
    const base = this.getBaseCatalogItem(item.baseId);
    const baseName = base ? base.shortName || base.name : item.baseId;
    const enh = item.enhanceLevel > 0 ? ` +${item.enhanceLevel}` : '';
    const count = Array.isArray(item.affixes) ? item.affixes.length : 0;
    const countTag = count > 0 ? `（${count}）` : '';
    return `${baseName}${enh}${countTag}`;
  }

  getEquipmentSellPrice(item) {
    if (!item) return 0;
    const affixes = Array.isArray(item.affixes) ? item.affixes : [];
    let val = 35;
    for (const a of affixes) {
      const tierMult = Math.max(1, 6 - (a.tier || 5)); // T5=1 .. T1=5
      val += 30 * tierMult;
    }
    if (affixes.length >= 6) val *= 2;
    val += (item.enhanceLevel || 0) * 120;
    return Math.round(val);
  }

  getEquipmentBestTier(item) {
    if (!item || !Array.isArray(item.affixes) || item.affixes.length === 0) return 6;
    return Math.min(...item.affixes.map((a) => a.tier || 5));
  }

  /**
   * ローカル武器補正（ベース攻撃力最大+160% / ベース攻撃速度最大+25%）および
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
    const enhanceLevel = item ? Math.max(0, Math.floor(item.enhanceLevel || 0)) : 0;
    if (item && Array.isArray(item.affixes)) {
      for (const a of item.affixes) {
        if (a.id === 'localBaseDamagePct') localDmgPct += Number(a.value) || 0;
        if (a.id === 'localBaseSpeedPct') localSpdPct += Number(a.value) || 0;
      }
    }

    const dmgMult = (1 + localDmgPct / 100) * getEnhanceDamageMult(enhanceLevel);
    const spdMult = 1 + localSpdPct / 100;

    const spec = { ...base };
    spec.rawBaseDamage = base.damage || 0;
    spec.damage = (base.damage || 0) * dmgMult;
    spec.localBaseDamagePct = localDmgPct;
    spec.localBaseSpeedPct = localSpdPct;
    spec.localSpeedMult = spdMult;
    spec.enhanceLevel = enhanceLevel;
    spec.equipUid = item ? item.uid : null;
    spec.displayName = item ? this.getEquipmentDisplayName(item) : base.shortName || base.name;

    if (spec.baseCycleTime) spec.baseCycleTime = base.baseCycleTime / spdMult;
    if (spec.fireInterval) spec.fireInterval = base.fireInterval / spdMult;
    if (spec.tickInterval) spec.tickInterval = base.tickInterval / spdMult;
    return spec;
  }

  // ==========================================================
  // 装備生成・所持管理・装備切替・売却
  // ==========================================================
  _buildEquipmentObject(slot, baseId, rank = 0, affixes = [], enhanceLevel = 0, isNew = true) {
    const uidNum = this.nextEquipUid++;
    return {
      uid: `EQ-${uidNum}`,
      order: uidNum,
      slot,
      baseId,
      rank: Math.max(0, Math.floor(rank || 0)),
      enhanceLevel: Math.max(0, Math.floor(enhanceLevel || 0)),
      affixes,
      isNew: Boolean(isNew),
    };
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

    const isWeaponSlot = slot === 'weapon1' || slot === 'weapon2';
    const affixCount =
      opts.forceAffixCount !== undefined
        ? Math.max(0, Math.min(6, Math.floor(opts.forceAffixCount)))
        : rollEquipAffixCount(r, bonuses.sixAffixMult);

    const eligiblePool = EQUIP_AFFIX_POOL.filter((a) => (a.weaponOnly ? isWeaponSlot : true));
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
          : rollEquipAffixTier(r, bonuses.highTierBonusPct);
      const value = rollAffixValueForTier(picked, tier);
      affixes.push({ id: picked.id, tier, value });
    }

    // ローカル補正を先頭に並べて見やすくする
    affixes.sort((a, b) => {
      const da = EQUIP_AFFIX_MAP[a.id];
      const db = EQUIP_AFFIX_MAP[b.id];
      if (Boolean(da?.isLocal) !== Boolean(db?.isLocal)) return da?.isLocal ? -1 : 1;
      return (a.tier || 5) - (b.tier || 5);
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
      if (slot === 'weapon1' || slot === 'weapon2') {
        this.equippedSlots[slot] = null;
        this._save();
        this._emit();
        return { ok: true };
      }
      return { ok: false, reason: 'cannot_unequip_frame' };
    }
    const item = this.getEquipmentByUid(uid);
    if (!item) return { ok: false, reason: 'not_found' };

    // 通常は同一スロットのみ。SM-67二丁時は weapon1 に weapon2(機銃) を装備可能
    const validForSlot =
      item.slot === slot || (allowDualGun && slot === 'weapon1' && item.slot === 'weapon2');
    if (!validForSlot) return { ok: false, reason: 'slot_mismatch' };

    // すでに別スロットに装備中ならスワップ
    const otherSlot = this.getEquippedSlotOf(uid);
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

  sellEquipment(uids) {
    const idSet = new Set(Array.isArray(uids) ? uids : [uids]);
    let totalGold = 0;
    let soldCount = 0;
    this.equipment = this.equipment.filter((item) => {
      if (!idSet.has(item.uid)) return true;
      if (this.isEquipmentEquipped(item.uid)) return true; // 装備中は保護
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

    // 1. 装備5箇所のグローバル補正
    for (const slot of ['weapon1', 'weapon2', 'wing', 'booster', 'core']) {
      const item = this.getEquippedItem(slot);
      if (!item || !Array.isArray(item.affixes)) continue;
      for (const affix of item.affixes) {
        const def = EQUIP_AFFIX_MAP[affix.id];
        if (!def || def.isLocal || !def.target) continue;
        const val = (Number(affix.value) || 0) * (def.target.sign || 1);
        if (def.target.bucket && stats[def.target.bucket]) {
          applyBucket(stats[def.target.bucket], def.target.kind || 'inc', val);
        } else if (def.target.damageType && stats.damageTypes?.[def.target.damageType]) {
          applyBucket(stats.damageTypes[def.target.damageType], def.target.kind || 'inc', val);
        } else if (def.target.prop && stats[def.target.prop] !== undefined) {
          stats[def.target.prop] += val;
        } else if (def.target.attribute && stats.attributes[def.target.attribute] !== undefined) {
          stats.attributes[def.target.attribute] += val;
        }
      }
    }

    // 2. 挿入中ミッションキーの有利側面（自機ステータス上昇系）
    if (activeKey && Array.isArray(activeKey.mods)) {
      for (const pair of activeKey.mods) {
        const u = pair?.upside;
        if (!u) continue;
        const val = Number(u.value) || 0;
        if (u.id === 'playerDamagePct') applyBucket(stats.allDamage, 'inc', val);
        else if (u.id === 'playerAttackSpeedPct') applyBucket(stats.allAttackSpeed, 'inc', val);
        else if (u.id === 'playerMaxHpPct') applyBucket(stats.maxHp, 'inc', val);
        else if (u.id === 'playerMoveSpeedPct') applyBucket(stats.moveSpeed, 'inc', val);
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

    const mods = [];
    for (let i = 0; i < count; i++) {
      mods.push(rollKeyModPair(r));
    }

    const uidNum = this.nextKeyUid++;
    const keyObj = {
      uid: `KEY-${uidNum}`,
      order: uidNum,
      missionId: mId,
      rank: r,
      mods,
      isNew: true,
    };
    this.keys.push(keyObj);
    this._save();
    this._emit();
    return keyObj;
  }

  getKeyByUid(uid) {
    return this.keys.find((k) => k.uid === uid) || null;
  }

  getInsertedKeyForMission(missionId) {
    const mKey = String(Math.floor(Number(missionId) || 0));
    const uid = this.insertedKeysByMission[mKey];
    if (!uid) return null;
    const found = this.getKeyByUid(uid);
    if (!found || found.missionId !== Number(mKey)) {
      delete this.insertedKeysByMission[mKey];
      return null;
    }
    return found;
  }

  getInsertedKeysList() {
    const out = [];
    for (let m = 1; m <= 11; m++) {
      const k = this.getInsertedKeyForMission(m);
      if (k) out.push(k);
    }
    return out;
  }

  isKeyInserted(uid) {
    if (!uid) return false;
    return Object.values(this.insertedKeysByMission).includes(uid);
  }

  getInsertedKey(missionId = null) {
    if (missionId !== null && missionId !== undefined) {
      return this.getInsertedKeyForMission(missionId);
    }
    const list = this.getInsertedKeysList();
    return list.length > 0 ? list[0] : null;
  }

  insertKey(uid) {
    if (!uid) {
      this.insertedKeysByMission = {};
      this._save();
      this._emit();
      return null;
    }
    const k = this.getKeyByUid(uid);
    if (!k) return null;
    this.insertedKeysByMission[String(k.missionId)] = k.uid;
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

  ejectAllKeys() {
    if (Object.keys(this.insertedKeysByMission).length === 0) return;
    this.insertedKeysByMission = {};
    this._save();
    this._emit();
  }

  deleteKey(uid) {
    for (const [mKey, val] of Object.entries(this.insertedKeysByMission)) {
      if (val === uid) delete this.insertedKeysByMission[mKey];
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
    if (!keyObj) return 'なし';
    const mc = Array.isArray(keyObj.mods) ? keyObj.mods.length : 0;
    return `M${keyObj.missionId}キー Rank ${toRoman(keyObj.rank)}${mc > 0 ? ` (${mc})` : ''}`;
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
    // 0/11: 2% / 5/11: ~14% / 8/11: ~32% / 10/11: ~50% / 11/11: 60%
    const base = 0.02 + Math.pow(compRate, 2.0) * 0.58;
    const srcMult =
      sourceType === 'capture_zone'
        ? 1.15
        : sourceType === 'destructible_target'
          ? 0.65
          : sourceType === 'mob'
            ? 0.4
            : 1.0;
    return Math.min(0.7, base * srcMult);
  }

  /**
   * キー付きミッション中のキー追加ドロップ抽選
   * ・別ミッションのキー（現在ランク or 現在ランク+1）がドロップする可能性
   * ・上位ランクキーは同ランクのコンプ率が高まるほど出現しやすくなる
   * ・占領ミッション（M9）の占領達成時は確定で1個以上ドロップ
   */
  rollKeyDrop(sourceType, currentMissionId, currentRank) {
    if (!(currentRank >= 1)) return [];
    const bonuses = this.getMilestoneBonuses();
    const keyBonusMult = 1 + bonuses.keyDropPct / 100;

    const pickTargetMission = (targetRank) => {
      // 同ランクの未クリアミッションを優先して選出しやすくする（コンプ支援）
      const clearedSet = this.getRankClearedSet(targetRank);
      const unclearedOthers = [];
      const allOthers = [];
      for (let m = 1; m <= 11; m++) {
        if (m !== currentMissionId) {
          allOthers.push(m);
          if (!clearedSet.has(m)) unclearedOthers.push(m);
        }
      }
      if (unclearedOthers.length > 0 && Math.random() < 0.65) {
        return unclearedOthers[Math.floor(Math.random() * unclearedOthers.length)];
      }
      if (Math.random() < 0.85 && allOthers.length > 0) {
        return allOthers[Math.floor(Math.random() * allOthers.length)];
      }
      return 1 + Math.floor(Math.random() * 11);
    };

    const upChance = this.getUpperRankKeyChance(currentRank, sourceType);
    const rollOneKey = () => {
      const nextRank = currentRank < MAX_KEY_RANK && Math.random() < upChance ? currentRank + 1 : currentRank;
      return this.createMissionKey(pickTargetMission(nextRank), nextRank);
    };

    const drops = [];
    if (sourceType === 'capture_zone') {
      // 占領ミッションで占領を行った際、確定で1個以上のキーがドロップ！
      drops.push(rollOneKey());
      if (Math.random() < 0.25 * keyBonusMult) {
        drops.push(rollOneKey());
      }
      return drops;
    }

    if (sourceType === 'boss' || sourceType === 'mission_clear') {
      const chance = (sourceType === 'boss' ? 0.42 : 0.36) * keyBonusMult;
      if (Math.random() < chance) {
        drops.push(rollOneKey());
      }
      if (Math.random() < 0.08 * keyBonusMult) {
        drops.push(rollOneKey());
      }
      return drops;
    }

    if (sourceType === 'destructible_target') {
      if (Math.random() < 0.16 * keyBonusMult) {
        drops.push(rollOneKey());
      }
      return drops;
    }

    // 雑魚敵からはごく稀
    if (Math.random() < 0.006 * keyBonusMult) {
      drops.push(rollOneKey());
    }
    return drops;
  }

  /**
   * キー付きミッション中の装備ドロップ抽選
   */
  rollEquipmentDrop(sourceType, currentRank, keyScaling = null) {
    if (!(currentRank >= 1)) return [];
    const bonuses = this.getMilestoneBonuses();
    const dropMult = (1 + bonuses.equipDropPct / 100) * (keyScaling?.equipDropMult || 1);

    const drops = [];
    let guaranteed = 0;
    let chance = 0.035;

    if (sourceType === 'boss') {
      guaranteed = 1;
      chance = 0.45;
    } else if (sourceType === 'destructible_target') {
      chance = 0.32;
    } else if (sourceType === 'capture_zone') {
      chance = 0.45;
    } else if (sourceType === 'mission_clear') {
      guaranteed = 1;
      chance = 0.35;
    }

    for (let i = 0; i < guaranteed; i++) {
      drops.push(this.generateEquipmentDrop(currentRank));
    }
    const effChance = chance * dropMult;
    const extraWhole = Math.floor(effChance);
    for (let i = 0; i < extraWhole; i++) {
      drops.push(this.generateEquipmentDrop(currentRank));
    }
    if (Math.random() < effChance - extraWhole) {
      drops.push(this.generateEquipmentDrop(currentRank));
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
    let goldGainPct = 0;
    let highTierBonusPct = 0;
    let keyDropPct = 0;
    let shopRerollDiscountPct = 0;
    let sixAffixMult = 1;
    let modShopUnlocked = false;
    let endgameUnlocked = false;

    for (const def of MILESTONE_DEFS) {
      if (!this.isMilestoneCompleted(def.stage) && !this.claimedMilestones.has(def.stage)) continue;
      const e = def.effects || {};
      if (e.enhanceCap !== undefined) enhanceCap = Math.max(enhanceCap, e.enhanceCap);
      if (e.loadoutSlotsAdd) loadoutSlots += e.loadoutSlotsAdd;
      if (e.equipDropPct) equipDropPct += e.equipDropPct;
      if (e.modDropPct) modDropPct += e.modDropPct;
      if (e.goldGainPct) goldGainPct += e.goldGainPct;
      if (e.highTierBonusPct) highTierBonusPct += e.highTierBonusPct;
      if (e.keyDropPct) keyDropPct += e.keyDropPct;
      if (e.shopRerollDiscountPct) shopRerollDiscountPct += e.shopRerollDiscountPct;
      if (e.sixAffixMult) sixAffixMult *= e.sixAffixMult;
      if (e.unlockModShop) modShopUnlocked = true;
      if (e.unlockEndgame) endgameUnlocked = true;
    }

    return {
      enhanceCap,
      loadoutSlots,
      equipDropPct,
      modDropPct,
      goldGainPct,
      highTierBonusPct,
      keyDropPct,
      shopRerollDiscountPct: Math.min(80, shopRerollDiscountPct),
      sixAffixMult,
      modShopUnlocked,
      endgameUnlocked,
    };
  }

  /**
   * ミッションクリア記録（ランクRでクリアすると、0〜Rの該当ミッションもクリア扱いにする）
   */
  recordMissionClear(missionId, rank, progression, skillManager) {
    const mId = Math.max(1, Math.min(11, Math.floor(missionId) || 1));
    const r = Math.max(0, Math.min(MAX_KEY_RANK, Math.floor(rank) || 0));

    const prevEnhanceCap = this.getMaxAllowedEnhanceLevel();
    const prevModShop = this.isModShopUnlocked(progression);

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

    const newEnhanceCap = this.getMaxAllowedEnhanceLevel();
    if (prevEnhanceCap === 0 && newEnhanceCap >= 1) {
      this.pushShopNotification(`★ ショップで「武器強化」機能がアンロックされました！（最大 +${newEnhanceCap}）`);
    } else if (newEnhanceCap > prevEnhanceCap) {
      const capLabel = newEnhanceCap === Infinity ? '上限撤廃（+6以上無制限！）' : `最大 +${newEnhanceCap}`;
      this.pushShopNotification(`★ 武器強化の上限がアンロックされました！（${capLabel}）`);
    }

    const newModShop = this.isModShopUnlocked(progression);
    if (!prevModShop && newModShop) {
      this.pushShopNotification('★ ショップに「MOD販売」メニューが追加されました！');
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
  // 機体ロードアウト（保存＆読み込み）
  // ==========================================================
  getMaxLoadoutSlots() {
    return this.getMilestoneBonuses().loadoutSlots;
  }

  saveLoadout(slotIndex, name = null) {
    const maxSlots = this.getMaxLoadoutSlots();
    if (slotIndex < 0 || slotIndex >= maxSlots) return { ok: false, reason: 'locked' };
    while (this.loadouts.length < maxSlots) this.loadouts.push(null);
    this.loadouts[slotIndex] = {
      name: (name && name.trim()) || `ロードアウト #${slotIndex + 1}`,
      slots: { ...this.equippedSlots },
      savedAt: Date.now(),
    };
    this._save();
    this._emit();
    return { ok: true, loadout: this.loadouts[slotIndex] };
  }

  applyLoadout(slotIndex, allowDualGun = false) {
    const lo = this.loadouts[slotIndex];
    if (!lo || !lo.slots) return { ok: false, reason: 'empty' };
    let applied = 0;
    for (const slot of ['weapon1', 'weapon2', 'wing', 'booster', 'core']) {
      const uid = lo.slots[slot];
      if (!uid) {
        if (slot === 'weapon1' || slot === 'weapon2') this.equippedSlots[slot] = null;
        continue;
      }
      if (this.getEquipmentByUid(uid)) {
        const res = this.equipItemToSlot(slot, uid, allowDualGun);
        if (res.ok) applied += 1;
      }
    }
    this._save();
    this._emit();
    return { ok: true, applied };
  }
}

NS.ROMAN_NUMERALS = ROMAN_NUMERALS;
NS.MAX_KEY_RANK = MAX_KEY_RANK;
NS.toRoman = toRoman;
NS.getMissionProgressionScaling = getMissionProgressionScaling;
NS.getKeyRankScaling = getKeyRankScaling;
NS.KEY_DOWNSIDE_POOL = KEY_DOWNSIDE_POOL;
NS.KEY_UPSIDE_POOL = KEY_UPSIDE_POOL;
NS.formatKeyDownside = formatKeyDownside;
NS.formatKeyUpside = formatKeyUpside;
NS.EQUIP_SLOTS = EQUIP_SLOTS;
NS.FRAME_EQUIPMENT_CATALOG = FRAME_EQUIPMENT_CATALOG;
NS.EQUIP_AFFIX_POOL = EQUIP_AFFIX_POOL;
NS.EQUIP_AFFIX_MAP = EQUIP_AFFIX_MAP;
NS.formatEquipAffix = formatEquipAffix;
NS.getEnhanceDamageMult = getEnhanceDamageMult;
NS.getEnhanceSuccessRatePct = getEnhanceSuccessRatePct;
NS.getEnhanceCost = getEnhanceCost;
NS.MILESTONE_DEFS = MILESTONE_DEFS;
NS.EndgameManager = EndgameManager;
})(window.DanmakuProto = window.DanmakuProto || {});
