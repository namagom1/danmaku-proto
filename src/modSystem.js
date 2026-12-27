(function (NS) {
'use strict';

const MOD_SAVE_KEY = 'danmaku_proto_mods_v1';
const MOD_BOARD_ROWS = 2;
const MOD_BOARD_MAX_ROWS = 3;
const MOD_BOARD_COLS = 4;

const MOD_FAMILY_MAP = {
  enlarge: 'enlarge',
  small_enlarge: 'enlarge',
  big_magazine: 'magazine',
  mini_magazine: 'magazine',
  fast_reload: 'reload',
  quick_reload: 'reload',
};

function getModFamily(typeId) {
  return MOD_FAMILY_MAP[typeId] || typeId || '';
}

// ============================================================
// MODカタログ定義（全19種）
// ・MODの数値補正は基本的に「上昇 / 低下（乗算・more）」で計算
// ・指定されたマス数（インパクトは1〜3マス可変）で8方向隣接ランダム形状を生成
// ・同一MODの重複装備可（重複時もそれぞれ乗算）
// ============================================================
const MOD_CATALOG = {
  multishot: {
    id: 'multishot',
    name: 'マルチショット',
    en: 'MULTISHOT',
    category: 'special',
    cells: 6,
    color: '#38d9ff',
    rarity: 'epic',
    rarityRank: 4,
    weight: 6,
    summary: '追加攻撃を発生（機銃:+1発 / 熱武器:副ビーム / セイバー:背後にもう1つ近接攻撃）。',
    buildEffects: () => ({ extraProjectiles: 1 }),
  },
  split: {
    id: 'split',
    name: 'スプリット',
    en: 'SPLIT',
    category: 'special',
    cells: 5,
    color: '#c084fc',
    rarity: 'epic',
    rarityRank: 4,
    weight: 7,
    summary: '着弾時、最大3体の近くの敵に向けて1/4威力の小弾を発射する。',
    buildEffects: () => ({ splitCount: 3, splitRatio: 0.25 }),
  },
  enlarge: {
    id: 'enlarge',
    name: 'エンラージ L',
    en: 'ENLARGE L',
    category: 'speed_area',
    cells: 4,
    color: '#fbbf24',
    rarity: 'rare',
    rarityRank: 3,
    weight: 10,
    summary: '攻撃範囲・射程75%上昇（乗算）。',
    buildEffects: () => ({ areaMorePct: 75, rangeMorePct: 75 }),
  },
  small_enlarge: {
    id: 'small_enlarge',
    name: 'エンラージ S',
    en: 'ENLARGE S',
    category: 'speed_area',
    cells: 2,
    color: '#fcd34d',
    rarity: 'uncommon',
    rarityRank: 2,
    weight: 12,
    summary: '攻撃範囲・射程32%上昇（乗算）。',
    buildEffects: () => ({ areaMorePct: 32, rangeMorePct: 32 }),
  },
  big_magazine: {
    id: 'big_magazine',
    name: 'ビッグマガジン L',
    en: 'BIG MAGAZINE L',
    category: 'ammo',
    cells: 2,
    color: '#60a5fa',
    rarity: 'common',
    rarityRank: 1,
    weight: 15,
    summary: 'マガジンサイズ45%上昇（乗算）。',
    buildEffects: () => ({ magazineMorePct: 45 }),
  },
  mini_magazine: {
    id: 'mini_magazine',
    name: 'ビッグマガジン S',
    en: 'BIG MAGAZINE S',
    category: 'ammo',
    cells: 1,
    color: '#93c5fd',
    rarity: 'common',
    rarityRank: 1,
    weight: 14,
    summary: 'マガジンサイズ20%上昇（乗算）。',
    buildEffects: () => ({ magazineMorePct: 20 }),
  },
  fast_reload: {
    id: 'fast_reload',
    name: 'ファストリロード L',
    en: 'FAST RELOAD L',
    category: 'ammo',
    cells: 2,
    color: '#34d399',
    rarity: 'common',
    rarityRank: 1,
    weight: 15,
    summary: 'リロード速度45%上昇（乗算）。',
    buildEffects: () => ({ reloadSpeedMorePct: 45 }),
  },
  quick_reload: {
    id: 'quick_reload',
    name: 'ファストリロード S',
    en: 'FAST RELOAD S',
    category: 'ammo',
    cells: 1,
    color: '#6ee7b7',
    rarity: 'common',
    rarityRank: 1,
    weight: 14,
    summary: 'リロード速度20%上昇（乗算）。',
    buildEffects: () => ({ reloadSpeedMorePct: 20 }),
  },
  smooth: {
    id: 'smooth',
    name: 'スムース',
    en: 'SMOOTH',
    category: 'speed_area',
    cells: 3,
    color: '#5eead4',
    rarity: 'uncommon',
    rarityRank: 2,
    weight: 13,
    summary: '攻撃速度20%上昇（乗算）。',
    buildEffects: () => ({ attackSpeedMorePct: 20 }),
  },
  impact: {
    id: 'impact',
    name: 'インパクト',
    en: 'IMPACT S/M/L',
    category: 'damage',
    minCells: 1,
    maxCells: 3,
    sizeLabels: { 1: 'S', 2: 'M', 3: 'L' },
    color: '#ff6b4a',
    rarity: 'common',
    rarityRank: 1,
    weight: 18,
    summary: 'ダメージ上昇・乗算（S[1マス]:12% / M[2マス]:26% / L[3マス]:45%）。',
    buildEffects: (cellCount) => {
      const table = { 1: 12, 2: 26, 3: 45 };
      return { damageMorePct: table[cellCount] || 12 };
    },
  },
  crusher: {
    id: 'crusher',
    name: 'クラッシャー',
    en: 'CRUSHER',
    category: 'damage',
    cells: 3,
    color: '#f59e0b',
    rarity: 'uncommon',
    rarityRank: 2,
    weight: 11,
    summary: '体幹ダメージ40%上昇 / 対ブレイク倍率30%上昇（乗算）。',
    buildEffects: () => ({ postureMorePct: 40, breakDamageMorePct: 30 }),
  },
  condenser: {
    id: 'condenser',
    name: 'コンデンサー',
    en: 'CONDENSER S/M/L',
    category: 'ammo',
    minCells: 1,
    maxCells: 3,
    sizeLabels: { 1: 'S', 2: 'M', 3: 'L' },
    color: '#2dd4bf',
    rarity: 'common',
    rarityRank: 1,
    weight: 14,
    summary: '消費エネルギー低下・乗算（S[1マス]:12% / M[2マス]:26% / L[3マス]:45%）。',
    buildEffects: (cellCount) => {
      const table = { 1: 12, 2: 26, 3: 45 };
      return { energyCostLessPct: table[cellCount] || 12 };
    },
  },
  catalyst: {
    id: 'catalyst',
    name: 'カタリスト',
    en: 'CATALYST',
    category: 'special',
    cells: 3,
    color: '#f472b6',
    rarity: 'uncommon',
    rarityRank: 2,
    weight: 11,
    summary: '状態異常付与確率50%上昇 / 蓄積効率30%上昇（乗算）。',
    buildEffects: () => ({ ailmentChanceMorePct: 50, ailmentBuildupMorePct: 30 }),
  },
  overclock: {
    id: 'overclock',
    name: 'オーバークロック',
    en: 'OVERCLOCK',
    category: 'damage',
    cells: 4,
    color: '#fb7185',
    rarity: 'rare',
    rarityRank: 3,
    weight: 8,
    summary: 'ダメージ28%上昇 / 攻撃速度10%上昇（乗算）。',
    buildEffects: () => ({ damageMorePct: 28, attackSpeedMorePct: 10 }),
  },
  pierce: {
    id: 'pierce',
    name: 'ピアース',
    en: 'PIERCE',
    category: 'special',
    cells: 3,
    color: '#a78bfa',
    rarity: 'uncommon',
    rarityRank: 2,
    weight: 10,
    summary: '貫通付与（ライフル弾が敵を貫通） / 射程・弾速20%上昇（乗算）。',
    buildEffects: () => ({ pierce: true, rangeMorePct: 20, bulletSpeedMorePct: 20 }),
  },
  // ---- 熱武器向け専用・高相性MOD（4種追加） ----
  thermal_core: {
    id: 'thermal_core',
    name: 'サーマルコア',
    en: 'THERMAL CORE',
    category: 'thermal',
    cells: 3,
    color: '#ff7b3b',
    rarity: 'uncommon',
    rarityRank: 2,
    weight: 11,
    summary: '熱ダメージ32%上昇 / 熱エリア幅15%上昇（乗算）。',
    buildEffects: () => ({ thermalDamageMorePct: 32, heatWidthMorePct: 15 }),
  },
  inferno: {
    id: 'inferno',
    name: 'インフェルノ',
    en: 'INFERNO',
    category: 'thermal',
    cells: 4,
    color: '#f97316',
    rarity: 'rare',
    rarityRank: 3,
    weight: 9,
    summary: '熱ダメージ加速35%上昇（乗算） / 熱ダメージ効果時間+0.8秒。',
    buildEffects: () => ({ heatSpeedMorePct: 35, heatDecayBonusSec: 0.8 }),
  },
  meltdown: {
    id: 'meltdown',
    name: 'メルトダウン',
    en: 'MELTDOWN',
    category: 'thermal',
    cells: 5,
    color: '#ef4444',
    rarity: 'epic',
    rarityRank: 4,
    weight: 7,
    summary: '熱ダメージ中の敵に融解（被ダメージ22%上昇）を付与 / 熱ダメージ18%上昇（乗算）。',
    buildEffects: () => ({ thermalDamageMorePct: 18, meltdownVulnPct: 22 }),
  },
  heatsink: {
    id: 'heatsink',
    name: 'ヒートシンク',
    en: 'HEAT SINK',
    category: 'thermal',
    cells: 2,
    color: '#fb923c',
    rarity: 'common',
    rarityRank: 1,
    weight: 13,
    summary: '熱武器のエネルギー消費28%低下 / 射程12%上昇（乗算）。',
    buildEffects: () => ({ heatEnergyCostLessPct: 28, rangeMorePct: 12 }),
  },
  // ---- クリティカル強化MOD（3種） ----
  precision: {
    id: 'precision',
    name: 'プレシジョン',
    en: 'PRECISION',
    category: 'damage',
    cells: 3,
    color: '#fde047',
    rarity: 'rare',
    rarityRank: 3,
    weight: 9,
    summary: 'クリティカル確率60%上昇（乗算）。',
    buildEffects: () => ({ critChanceMorePct: 60 }),
  },
  deadly_edge: {
    id: 'deadly_edge',
    name: 'デッドリーエッジ',
    en: 'DEADLY EDGE',
    category: 'damage',
    cells: 3,
    color: '#facc15',
    rarity: 'rare',
    rarityRank: 3,
    weight: 9,
    summary: 'クリティカル倍率35%上昇（乗算）。',
    buildEffects: () => ({ critMultMorePct: 35 }),
  },
  pinpoint: {
    id: 'pinpoint',
    name: 'ピンポイント',
    en: 'PINPOINT',
    category: 'damage',
    cells: 4,
    color: '#fbbf24',
    rarity: 'epic',
    rarityRank: 4,
    weight: 7,
    summary: '基礎クリティカル確率+2.5% / クリティカル倍率20%上昇（乗算）。',
    buildEffects: () => ({ baseCritChanceAddPct: 2.5, critMultMorePct: 20 }),
  },
};

const MOD_LIST = Object.values(MOD_CATALOG);

const MOD_FILTER_CATEGORIES = [
  { id: 'all', label: 'すべて' },
  { id: 'damage', label: '火力・体幹' },
  { id: 'speed_area', label: '速度・範囲' },
  { id: 'ammo', label: 'マガジン・リロード・エネルギー' },
  { id: 'thermal', label: '熱武器 (サーマル/融解/加速)' },
  { id: 'special', label: '特殊 (マルチ/スプリット/貫通/異常)' },
];

// ============================================================
// 8方向（縦横斜め）連結のランダム形状生成（2x4 枠収容保証）
// ============================================================
function normalizeShape(cells) {
  if (!Array.isArray(cells) || cells.length === 0) return [[0, 0]];
  let minR = Infinity;
  let minC = Infinity;
  for (const [r, c] of cells) {
    if (r < minR) minR = r;
    if (c < minC) minC = c;
  }
  const normalized = cells.map(([r, c]) => [r - minR, c - minC]);
  normalized.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  return normalized;
}

function getShapeBounds(cells) {
  let maxR = 0;
  let maxC = 0;
  for (const [r, c] of cells) {
    if (r > maxR) maxR = r;
    if (c > maxC) maxC = c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

function rotateShape90(cells) {
  const { rows } = getShapeBounds(cells);
  const rotated = cells.map(([r, c]) => [c, rows - 1 - r]);
  return normalizeShape(rotated);
}

function getCanonicalShapeKey(shape) {
  let cur = normalizeShape(shape);
  let best = null;
  for (let i = 0; i < 4; i++) {
    const key = cur.map(([r, c]) => `${r},${c}`).join(';');
    if (best === null || key < best) best = key;
    cur = rotateShape90(cur);
  }
  return best;
}

function getModExactKey(mod) {
  if (!mod) return '';
  return `${getModDisplayName(mod)}::${getCanonicalShapeKey(mod.shape)}`;
}

function generateRandomModShape(cellCount) {
  const target = Math.max(1, Math.min(MOD_BOARD_ROWS * MOD_BOARD_COLS, Math.floor(cellCount)));
  const selected = [];
  const selectedKeys = new Set();

  const startR = Math.floor(Math.random() * MOD_BOARD_ROWS);
  const startC = Math.floor(Math.random() * MOD_BOARD_COLS);
  selected.push([startR, startC]);
  selectedKeys.add(`${startR},${startC}`);

  const dirs8 = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1],
  ];

  while (selected.length < target) {
    const frontier = [];
    const seen = new Set();
    for (const [r, c] of selected) {
      for (const [dr, dc] of dirs8) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= MOD_BOARD_ROWS || nc < 0 || nc >= MOD_BOARD_COLS) continue;
        const key = `${nr},${nc}`;
        if (!selectedKeys.has(key) && !seen.has(key)) {
          seen.add(key);
          frontier.push([nr, nc]);
        }
      }
    }
    if (frontier.length === 0) break;
    const pick = frontier[Math.floor(Math.random() * frontier.length)];
    selected.push(pick);
    selectedKeys.add(`${pick[0]},${pick[1]}`);
  }

  return normalizeShape(selected);
}

function getModDisplayName(modInstance) {
  if (!modInstance) return '';
  const def = MOD_CATALOG[modInstance.typeId];
  if (!def) return modInstance.typeId || '';
  if (def.sizeLabels) {
    const sz = def.sizeLabels[modInstance.cellCount];
    if (sz) return `${def.name} ${sz}`;
  }
  return def.name;
}

function getModEffectSummary(modInstance) {
  const def = MOD_CATALOG[modInstance.typeId];
  if (!def) return '';
  if (modInstance.typeId === 'impact') {
    const eff = def.buildEffects(modInstance.cellCount);
    return `ダメージ ${eff.damageMorePct}% 上昇（乗算 / ${modInstance.cellCount}マス）`;
  }
  if (modInstance.typeId === 'condenser') {
    const eff = def.buildEffects(modInstance.cellCount);
    return `消費エネルギー ${eff.energyCostLessPct}% 低下（乗算 / ${modInstance.cellCount}マス）`;
  }
  return def.summary;
}

/**
 * MOD合計補正（すべて乗算倍率 more で保持）
 */
function createEmptyModStats() {
  return {
    damageMore: 1,
    attackSpeedMore: 1,
    areaMore: 1,
    rangeMore: 1,
    bulletSpeedMore: 1,
    magazineMore: 1,
    reloadSpeedMore: 1,
    postureMore: 1,
    breakDamageMore: 1,
    energyCostMore: 1,
    thermalDamageMore: 1,
    heatWidthMore: 1,
    heatSpeedMore: 1,
    heatEnergyCostMore: 1,
    heatDecayBonusSec: 0,
    meltdownVulnPct: 0,
    ailmentChanceAddPct: 0,
    ailmentChanceMore: 1,
    ailmentBuildupMore: 1,
    critChanceMore: 1,
    critMultMore: 1,
    baseCritChanceAddPct: 0,
    extraProjectiles: 0,
    splitCount: 0,
    splitRatio: 0,
    pierce: false,
    equippedCount: 0,
    usedCells: 0,
  };
}

// ============================================================
// ModManager（所持MOD・武器ごとの2x4装着ボード・ドロップ・永続化）
// ============================================================
class ModManager {
  constructor() {
    this.inventory = [];
    this.equipped = {};
    this.nextUid = 1;
    this.unseenCount = 0;
    this.extraCellsProvider = () => [];
    this.listeners = new Set();
    this._load();
  }

  setExtraCellsProvider(fn) {
    this.extraCellsProvider = typeof fn === 'function' ? fn : () => [];
  }

  getExtraCellSet(weaponId) {
    const raw = this.extraCellsProvider(weaponId);
    const set = new Set();
    if (Array.isArray(raw)) {
      for (const key of raw) {
        if (typeof key === 'string') set.add(key);
      }
    }
    return set;
  }

  isCellUnlocked(weaponId, r, c) {
    if (r < 0 || r >= MOD_BOARD_MAX_ROWS || c < 0 || c >= MOD_BOARD_COLS) return false;
    if (r < MOD_BOARD_ROWS) return true;
    return this.getExtraCellSet(weaponId).has(`${r},${c}`);
  }

  getMaxCellCount(weaponId) {
    return MOD_BOARD_ROWS * MOD_BOARD_COLS + this.getExtraCellSet(weaponId).size;
  }

  hasSameFamilyEquipped(weaponId, typeId, ignoreUid = null) {
    const fam = getModFamily(typeId);
    if (!fam) return false;
    for (const p of this.getEquippedPlacements(weaponId)) {
      if (ignoreUid && p.uid === ignoreUid) continue;
      const m = this.getModByUid(p.uid);
      if (m && getModFamily(m.typeId) === fam) return true;
    }
    return false;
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

  _load() {
    try {
      const raw = localStorage.getItem(MOD_SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.nextUid === 'number' && Number.isFinite(d.nextUid)) {
        this.nextUid = Math.max(1, Math.floor(d.nextUid));
      }
      if (typeof d.unseenCount === 'number' && Number.isFinite(d.unseenCount)) {
        this.unseenCount = Math.max(0, Math.floor(d.unseenCount));
      }
      if (Array.isArray(d.inventory)) {
        this.inventory = d.inventory.filter(
          (m) => m && MOD_CATALOG[m.typeId] && Array.isArray(m.shape) && m.shape.length > 0
        );
      }
      if (d.equipped && typeof d.equipped === 'object') {
        const invIds = new Set(this.inventory.map((m) => m.uid));
        for (const [wId, list] of Object.entries(d.equipped)) {
          if (Array.isArray(list)) {
            this.equipped[wId] = list.filter(
              (p) => p && invIds.has(p.uid) && Array.isArray(p.shape) && p.shape.length > 0
            );
          }
        }
      }
    } catch {
      // ignore
    }
  }

  _save() {
    try {
      localStorage.setItem(
        MOD_SAVE_KEY,
        JSON.stringify({
          nextUid: this.nextUid,
          unseenCount: this.unseenCount,
          inventory: this.inventory,
          equipped: this.equipped,
        })
      );
    } catch {
      // ignore
    }
  }

  markAllSeen() {
    if (this.unseenCount <= 0) return;
    this.unseenCount = 0;
    this._save();
    this._emit();
  }

  markModSeen(uid) {
    const mod = this.getModByUid(uid);
    if (mod && mod.isNew) {
      mod.isNew = false;
      this._save();
      this._emit();
    }
  }

  clearAllNewBadges() {
    let changed = false;
    for (const m of this.inventory) {
      if (m.isNew) {
        m.isNew = false;
        changed = true;
      }
    }
    if (this.unseenCount > 0) {
      this.unseenCount = 0;
      changed = true;
    }
    if (changed) {
      this._save();
      this._emit();
    }
  }

  getModSellPrice(mod) {
    if (!mod) return 0;
    const def = MOD_CATALOG[mod.typeId];
    const rarityMult = def?.rarityRank || 1;
    return Math.round(60 * rarityMult + (mod.cellCount || 1) * 20);
  }

  sellMods(uids) {
    const idSet = new Set(Array.isArray(uids) ? uids : [uids]);
    let soldCount = 0;
    let totalGold = 0;
    this.inventory = this.inventory.filter((m) => {
      if (!idSet.has(m.uid)) return true;
      if (this.findEquippedWeaponOf(m.uid)) return true; // 装着中MODは売却保護
      totalGold += this.getModSellPrice(m);
      soldCount += 1;
      return false;
    });
    if (soldCount > 0) {
      this._save();
      this._emit();
    }
    return { soldCount, totalGold };
  }

  /**
   * 名前と形状（90度回転同一含む）が完全に一致するMODが maxKeep 個を超える場合、
   * 装着中MODを優先保持しつつ超過分の未装着MODを自動売却する
   */
  pruneDuplicateMods(maxKeep = 2) {
    const limit = Math.max(1, Math.floor(Number(maxKeep) || 1));
    const groups = new Map();
    for (const m of this.inventory) {
      const k = getModExactKey(m);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(m);
    }

    const toSellUids = [];
    for (const list of groups.values()) {
      if (list.length <= limit) continue;
      // 装着中を優先保持、次に取得順（古い順）を保持し、超過分の未装着MODを売却
      const equippedList = [];
      const unequippedList = [];
      for (const m of list) {
        if (this.findEquippedWeaponOf(m.uid)) equippedList.push(m);
        else unequippedList.push(m);
      }
      unequippedList.sort((a, b) => (a.order || 0) - (b.order || 0));
      const keepUnequipped = Math.max(0, limit - equippedList.length);
      for (let i = keepUnequipped; i < unequippedList.length; i++) {
        toSellUids.push(unequippedList[i].uid);
      }
    }

    if (toSellUids.length === 0) {
      return { soldCount: 0, totalGold: 0, soldUids: [] };
    }
    const soldSet = new Set(toSellUids);
    let soldCount = 0;
    let totalGold = 0;
    this.inventory = this.inventory.filter((m) => {
      if (!soldSet.has(m.uid)) return true;
      if (this.findEquippedWeaponOf(m.uid)) return true;
      totalGold += this.getModSellPrice(m);
      soldCount += 1;
      return false;
    });
    if (soldCount > 0) {
      this.unseenCount = Math.max(0, this.unseenCount - soldCount);
      this._save();
      this._emit();
    }
    return { soldCount, totalGold, soldUids: toSellUids };
  }

  resetAllData() {
    this.nextUid = 1;
    this.unseenCount = 0;
    this.inventory = [];
    this.equipped = {};
    try {
      localStorage.removeItem(MOD_SAVE_KEY);
    } catch {
      // ignore
    }
    this._emit();
  }

  getModByUid(uid) {
    return this.inventory.find((m) => m.uid === uid) || null;
  }

  findEquippedWeaponOf(uid) {
    for (const [wId, list] of Object.entries(this.equipped)) {
      if (Array.isArray(list) && list.some((p) => p.uid === uid)) {
        return wId;
      }
    }
    return null;
  }

  getEquippedPlacements(weaponId) {
    return Array.isArray(this.equipped[weaponId]) ? this.equipped[weaponId] : [];
  }

  getEquippedModsForWeapon(weaponId) {
    return this.getEquippedPlacements(weaponId)
      .map((p) => this.getModByUid(p.uid))
      .filter(Boolean);
  }

  getUsedCellCount(weaponId) {
    return this.getEquippedPlacements(weaponId).reduce((sum, p) => sum + p.shape.length, 0);
  }

  getTotalEquippedModCells() {
    let sum = 0;
    for (const list of Object.values(this.equipped)) {
      if (Array.isArray(list)) {
        for (const p of list) sum += p.shape ? p.shape.length : 0;
      }
    }
    return sum;
  }

  /**
   * 旧セーブ互換：武器種ID（'saber', 'rifle' 等）キーで保存されたMODボードを
   * 対応する装備インスタンスUID（'EQ-...'）キーへ一度だけ移行する
   */
  migrateLegacyWeaponKeys(endgame) {
    if (!endgame || typeof endgame.isWeaponBaseId !== 'function') return false;
    let changed = false;
    for (const key of Object.keys(this.equipped)) {
      if (!endgame.isWeaponBaseId(key)) continue;
      const placements = this.equipped[key];
      delete this.equipped[key];
      changed = true;
      if (!Array.isArray(placements) || placements.length === 0) continue;

      const w1 = endgame.getEquippedItem('weapon1');
      const w2 = endgame.getEquippedItem('weapon2');
      let target = null;
      if (w1 && w1.baseId === key) target = w1;
      else if (w2 && w2.baseId === key) target = w2;
      else target = endgame.equipment.find((it) => it.baseId === key) || null;

      if (target && (!Array.isArray(this.equipped[target.uid]) || this.equipped[target.uid].length === 0)) {
        this.equipped[target.uid] = placements;
      }
    }
    if (changed) {
      this._save();
      this._emit();
    }
    return changed;
  }

  getUnequippedMods() {
    const used = new Set();
    for (const list of Object.values(this.equipped)) {
      if (Array.isArray(list)) {
        for (const p of list) used.add(p.uid);
      }
    }
    return this.inventory.filter((m) => !used.has(m.uid));
  }

  getBoardGrid(weaponId) {
    const grid = Array.from({ length: MOD_BOARD_MAX_ROWS }, () =>
      Array.from({ length: MOD_BOARD_COLS }, () => null)
    );
    for (const p of this.getEquippedPlacements(weaponId)) {
      for (const [dr, dc] of p.shape) {
        const r = p.row + dr;
        const c = p.col + dc;
        if (r >= 0 && r < MOD_BOARD_MAX_ROWS && c >= 0 && c < MOD_BOARD_COLS) {
          grid[r][c] = p.uid;
        }
      }
    }
    return grid;
  }

  canPlaceMod(weaponId, shape, row, col, ignoreUid = null) {
    const grid = this.getBoardGrid(weaponId);
    for (const [dr, dc] of shape) {
      const r = row + dr;
      const c = col + dc;
      if (!this.isCellUnlocked(weaponId, r, c)) {
        return false;
      }
      const occ = grid[r][c];
      if (occ !== null && occ !== ignoreUid) {
        return false;
      }
    }
    return true;
  }

  equipMod(weaponId, uid, row, col, shapeOverride = null) {
    const mod = this.getModByUid(uid);
    if (!mod) return { ok: false, reason: 'not_found' };

    const shape = normalizeShape(shapeOverride || mod.shape);
    const currentWeapon = this.findEquippedWeaponOf(uid);
    if (currentWeapon && currentWeapon !== weaponId) {
      return { ok: false, reason: 'equipped_elsewhere' };
    }
    if (this.hasSameFamilyEquipped(weaponId, mod.typeId, uid)) {
      return { ok: false, reason: 'duplicate_type' };
    }
    if (!this.canPlaceMod(weaponId, shape, row, col, uid)) {
      return { ok: false, reason: 'cannot_fit' };
    }

    if (!Array.isArray(this.equipped[weaponId])) {
      this.equipped[weaponId] = [];
    }
    this.equipped[weaponId] = this.equipped[weaponId].filter((p) => p.uid !== uid);
    this.equipped[weaponId].push({ uid, row, col, shape });

    this._save();
    this._emit();
    return { ok: true };
  }

  unequipMod(weaponId, uid) {
    const list = this.equipped[weaponId];
    if (!Array.isArray(list)) return false;
    const before = list.length;
    this.equipped[weaponId] = list.filter((p) => p.uid !== uid);
    if (this.equipped[weaponId].length !== before) {
      this._save();
      this._emit();
      return true;
    }
    return false;
  }

  unequipAllForWeapon(weaponId) {
    const list = this.equipped[weaponId];
    if (!Array.isArray(list) || list.length === 0) return 0;
    const count = list.length;
    this.equipped[weaponId] = [];
    this._save();
    this._emit();
    return count;
  }

  /**
   * 武器付け替え時のMOD移行：
   * ・元武器のMODを新武器へ一括移動（同じ座標に収まるものはそのまま配置、枠未開放で入らないものは別位置・回転で自動再配置を試みる）
   * ・収まりきらなかったMODはインベントリへ戻して安全に保持
   */
  transferModsBetweenWeapons(fromWeaponId, toWeaponId) {
    if (!fromWeaponId || !toWeaponId || fromWeaponId === toWeaponId) {
      return { ok: false, moved: 0, overflow: 0 };
    }
    const sourcePlacements = this.getEquippedPlacements(fromWeaponId).slice();
    if (sourcePlacements.length === 0) {
      return { ok: true, moved: 0, overflow: 0 };
    }

    // まず元武器から外す
    this.equipped[fromWeaponId] = [];
    if (!Array.isArray(this.equipped[toWeaponId])) {
      this.equipped[toWeaponId] = [];
    }

    let moved = 0;
    let overflow = 0;

    // 1パス目：元の座標・形状のまま新武器に入るものを優先配置
    const remaining = [];
    for (const pl of sourcePlacements) {
      const mod = this.getModByUid(pl.uid);
      if (!mod) continue;
      if (
        !this.hasSameFamilyEquipped(toWeaponId, mod.typeId, pl.uid) &&
        this.canPlaceMod(toWeaponId, pl.shape, pl.row, pl.col, pl.uid)
      ) {
        this.equipped[toWeaponId].push({
          uid: pl.uid,
          row: pl.row,
          col: pl.col,
          shape: normalizeShape(pl.shape),
        });
        moved += 1;
      } else {
        remaining.push({ pl, mod });
      }
    }

    // 2パス目：3行目未開放などで同座標に入らなかったMODを空きスペース＋回転で自動探索配置
    for (const { pl, mod } of remaining) {
      if (this.hasSameFamilyEquipped(toWeaponId, mod.typeId, pl.uid)) {
        overflow += 1;
        continue;
      }
      let placed = false;
      let curShape = normalizeShape(pl.shape);
      for (let rot = 0; rot < 4 && !placed; rot++) {
        for (let r = 0; r < MOD_BOARD_MAX_ROWS && !placed; r++) {
          for (let c = 0; c < MOD_BOARD_COLS && !placed; c++) {
            if (this.canPlaceMod(toWeaponId, curShape, r, c, pl.uid)) {
              this.equipped[toWeaponId].push({ uid: pl.uid, row: r, col: c, shape: curShape });
              moved += 1;
              placed = true;
            }
          }
        }
        curShape = rotateShape90(curShape);
      }
      if (!placed) overflow += 1;
    }

    this._save();
    this._emit();
    return { ok: true, moved, overflow };
  }

  createModInstance(typeId = null) {
    let def = typeId ? MOD_CATALOG[typeId] : null;
    if (!def) {
      const totalWeight = MOD_LIST.reduce((s, m) => s + (m.weight || 10), 0);
      let roll = Math.random() * totalWeight;
      def = MOD_LIST[0];
      for (const m of MOD_LIST) {
        roll -= m.weight || 10;
        if (roll <= 0) {
          def = m;
          break;
        }
      }
    }

    const cellCount =
      def.minCells && def.maxCells
        ? def.minCells + Math.floor(Math.random() * (def.maxCells - def.minCells + 1))
        : def.cells || 2;
    const shape = generateRandomModShape(cellCount);

    const uidNum = this.nextUid++;
    const mod = {
      uid: `MOD-${uidNum}`,
      order: uidNum,
      typeId: def.id,
      cellCount: shape.length,
      shape,
      isNew: true,
    };
    this.inventory.push(mod);
    this.unseenCount += 1;
    this._save();
    this._emit();
    return mod;
  }

  addPrebuiltMod(typeId, shape) {
    const def = MOD_CATALOG[typeId];
    if (!def) return null;
    const norm = normalizeShape(shape);
    const uidNum = this.nextUid++;
    const mod = {
      uid: `MOD-${uidNum}`,
      order: uidNum,
      typeId: def.id,
      cellCount: norm.length,
      shape: norm,
      isNew: true,
    };
    this.inventory.push(mod);
    this.unseenCount += 1;
    this._save();
    this._emit();
    return mod;
  }

  rollModDrop(rewardType, rank = 0, dropMult = 1) {
    const r = Math.max(0, Math.floor(Number(rank) || 0));
    // ランクごとの基礎ドロップ上昇を抑え、キー補正のMODドロップ率強化が活きるように調整
    const rankBonus = r * 0.0008;
    let chance = (0.006 + rankBonus) * Math.max(0.1, dropMult);
    let guaranteedCount = 0;
    if (rewardType === 'boss') {
      // ボスは1個以上確定＋追加抽選
      guaranteedCount = 1;
      chance = (0.2 + rankBonus * 4) * Math.max(0.1, dropMult);
    } else if (rewardType === 'destructible_target') {
      // 破壊対象も1個以上確定＋追加抽選
      guaranteedCount = 1;
      chance = (0.12 + rankBonus * 4) * Math.max(0.1, dropMult);
    } else if (rewardType === 'capture_zone') {
      chance = (0.25 + rankBonus * 4) * Math.max(0.1, dropMult);
    }

    const drops = [];
    for (let i = 0; i < guaranteedCount; i++) {
      drops.push(this.createModInstance());
    }
    const extraWhole = Math.floor(chance);
    for (let i = 0; i < extraWhole; i++) {
      drops.push(this.createModInstance());
    }
    if (Math.random() < chance - extraWhole) {
      drops.push(this.createModInstance());
    }
    return drops;
  }

  computeWeaponModStats(weaponId) {
    const stats = createEmptyModStats();
    if (!weaponId) return stats;
    const placements = this.getEquippedPlacements(weaponId);
    stats.equippedCount = placements.length;
    stats.usedCells = placements.reduce((s, p) => s + p.shape.length, 0);

    // MOD補正は1個ごとに乗算（上昇 / 低下）で適用
    for (const p of placements) {
      const mod = this.getModByUid(p.uid);
      if (!mod) continue;
      const def = MOD_CATALOG[mod.typeId];
      if (!def) continue;
      const eff = def.buildEffects(mod.cellCount);
      if (eff.damageMorePct) stats.damageMore *= 1 + eff.damageMorePct / 100;
      if (eff.attackSpeedMorePct) stats.attackSpeedMore *= 1 + eff.attackSpeedMorePct / 100;
      if (eff.areaMorePct) stats.areaMore *= 1 + eff.areaMorePct / 100;
      if (eff.rangeMorePct) stats.rangeMore *= 1 + eff.rangeMorePct / 100;
      if (eff.bulletSpeedMorePct) stats.bulletSpeedMore *= 1 + eff.bulletSpeedMorePct / 100;
      if (eff.magazineMorePct) stats.magazineMore *= 1 + eff.magazineMorePct / 100;
      if (eff.reloadSpeedMorePct) stats.reloadSpeedMore *= 1 + eff.reloadSpeedMorePct / 100;
      if (eff.postureMorePct) stats.postureMore *= 1 + eff.postureMorePct / 100;
      if (eff.breakDamageMorePct) stats.breakDamageMore *= 1 + eff.breakDamageMorePct / 100;
      if (eff.energyCostLessPct) stats.energyCostMore *= Math.max(0.1, 1 - eff.energyCostLessPct / 100);
      if (eff.thermalDamageMorePct) stats.thermalDamageMore *= 1 + eff.thermalDamageMorePct / 100;
      if (eff.heatWidthMorePct) stats.heatWidthMore *= 1 + eff.heatWidthMorePct / 100;
      if (eff.heatSpeedMorePct) stats.heatSpeedMore *= 1 + eff.heatSpeedMorePct / 100;
      if (eff.heatEnergyCostLessPct) stats.heatEnergyCostMore *= Math.max(0.1, 1 - eff.heatEnergyCostLessPct / 100);
      if (eff.heatDecayBonusSec) stats.heatDecayBonusSec += eff.heatDecayBonusSec;
      if (eff.meltdownVulnPct) stats.meltdownVulnPct += eff.meltdownVulnPct;
      if (eff.ailmentChanceAddPct) stats.ailmentChanceAddPct += eff.ailmentChanceAddPct;
      if (eff.ailmentChanceMorePct) stats.ailmentChanceMore *= 1 + eff.ailmentChanceMorePct / 100;
      if (eff.ailmentBuildupMorePct) stats.ailmentBuildupMore *= 1 + eff.ailmentBuildupMorePct / 100;
      if (eff.critChanceMorePct) stats.critChanceMore *= 1 + eff.critChanceMorePct / 100;
      if (eff.critMultMorePct) stats.critMultMore *= 1 + eff.critMultMorePct / 100;
      if (eff.baseCritChanceAddPct) stats.baseCritChanceAddPct += eff.baseCritChanceAddPct;
      if (eff.extraProjectiles) stats.extraProjectiles += eff.extraProjectiles;
      if (eff.splitCount) {
        stats.splitCount += eff.splitCount;
        stats.splitRatio = Math.max(stats.splitRatio, eff.splitRatio || 0.25);
      }
      if (eff.pierce) stats.pierce = true;
    }

    return stats;
  }
}

NS.MOD_BOARD_ROWS = MOD_BOARD_ROWS;
NS.MOD_BOARD_MAX_ROWS = MOD_BOARD_MAX_ROWS;
NS.MOD_BOARD_COLS = MOD_BOARD_COLS;
NS.MOD_CATALOG = MOD_CATALOG;
NS.MOD_LIST = MOD_LIST;
NS.MOD_FILTER_CATEGORIES = MOD_FILTER_CATEGORIES;
NS.getModFamily = getModFamily;
NS.normalizeShape = normalizeShape;
NS.getShapeBounds = getShapeBounds;
NS.rotateShape90 = rotateShape90;
NS.getCanonicalShapeKey = getCanonicalShapeKey;
NS.getModExactKey = getModExactKey;
NS.generateRandomModShape = generateRandomModShape;
NS.getModDisplayName = getModDisplayName;
NS.getModEffectSummary = getModEffectSummary;
NS.createEmptyModStats = createEmptyModStats;
NS.ModManager = ModManager;
})(window.DanmakuProto = window.DanmakuProto || {});
