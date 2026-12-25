// ============================================================
// スキルツリー定数・テーマ配色・六角グリッド計算・テンプレート・CSV変換
// ============================================================

export const NODE_TYPES = {
  start: {
    key: 'start',
    label: 'スタート',
    badge: 'START',
    radius: 22,
    lineWidth: 3,
  },
  intro: {
    key: 'intro',
    label: '導入ノード',
    badge: 'INTRO',
    radius: 14,
    lineWidth: 2,
  },
  small: {
    key: 'small',
    label: '小ノード',
    badge: 'SMALL',
    radius: 16,
    lineWidth: 2,
  },
  notable: {
    key: 'notable',
    label: '中ノード',
    badge: 'NOTABLE',
    radius: 24,
    lineWidth: 3,
  },
  keystone: {
    key: 'keystone',
    label: 'キーストーン',
    badge: 'KEYSTONE',
    radius: 34,
    lineWidth: 3.5,
  },
};

export const THEMES = {
  gun_dodge: {
    key: 'gun_dodge',
    label: '機銃 / 回避 (12時〜4時)',
    shortLabel: '機銃/回避',
    primary: '#38d9ff',
    secondary: '#0ea5e9',
    fill: '#0b2336',
    glow: 'rgba(56, 217, 255, 0.45)',
    dual: null,
  },
  melee_parry: {
    key: 'melee_parry',
    label: '近接 / パリィ (4時〜8時)',
    shortLabel: '近接/パリィ',
    primary: '#ff8a3d',
    secondary: '#ff4d5a',
    fill: '#331713',
    glow: 'rgba(255, 122, 61, 0.45)',
    dual: null,
  },
  dot_sustain: {
    key: 'dot_sustain',
    label: 'DoT / 耐久 / 回復 (8時〜12時)',
    shortLabel: 'DoT/耐久/回復',
    primary: '#34d399',
    secondary: '#a855f7',
    fill: '#132a27',
    glow: 'rgba(52, 211, 153, 0.45)',
    dual: null,
  },
  boundary_12: {
    key: 'boundary_12',
    label: '境界軸 12時 (機銃×耐久)',
    shortLabel: '境界12時',
    primary: '#5eead4',
    secondary: '#818cf8',
    fill: '#112633',
    glow: 'rgba(94, 234, 212, 0.48)',
    dual: ['#38d9ff', '#a855f7'],
  },
  boundary_4: {
    key: 'boundary_4',
    label: '境界軸 4時 (機銃×近接)',
    shortLabel: '境界4時',
    primary: '#fbbf24',
    secondary: '#38d9ff',
    fill: '#262128',
    glow: 'rgba(251, 191, 36, 0.45)',
    dual: ['#38d9ff', '#ff6b4a'],
  },
  boundary_8: {
    key: 'boundary_8',
    label: '境界軸 8時 (近接×耐久)',
    shortLabel: '境界8時',
    primary: '#c084fc',
    secondary: '#fb923c',
    fill: '#291a2d',
    glow: 'rgba(192, 132, 252, 0.45)',
    dual: ['#ff6b4a', '#34d399'],
  },
};

export const PARAM_CATEGORIES = [
  {
    group: '機銃',
    params: [
      { key: 'gunEnabled', label: '機銃解放' },
      { key: 'gunDamage', label: '機銃ダメージ' },
      { key: 'gunFireRate', label: '連射速度' },
      { key: 'gunBurst', label: 'バースト数' },
      { key: 'gunRange', label: '機銃射程' },
      { key: 'gunPiercing', label: '貫通数' },
    ],
  },
  {
    group: '回避',
    params: [
      { key: 'dodgeCost', label: '回避コスト' },
      { key: 'dodgeCooldown', label: '回避クールダウン' },
      { key: 'dodgeInvuln', label: '無敵時間' },
      { key: 'dodgeDistance', label: '回避距離' },
    ],
  },
  {
    group: '近接',
    params: [
      { key: 'meleeDamage', label: '近接ダメージ' },
      { key: 'meleeRange', label: '近接リーチ' },
      { key: 'meleeArc', label: '斬撃範囲角' },
      { key: 'meleeCooldown', label: '近接クールダウン' },
      { key: 'meleeCost', label: '近接コスト' },
      { key: 'breakDamageMult', label: 'ブレイク倍率' },
    ],
  },
  {
    group: 'パリィ/防御',
    params: [
      { key: 'parryWindow', label: 'パリィ受付時間' },
      { key: 'parryPostureDmg', label: 'パリィ体幹ダメージ' },
      { key: 'reflectDamageMult', label: '反射弾倍率' },
      { key: 'blockCost', label: 'ガード消費' },
      { key: 'guardBreakTime', label: 'ガードブレイク時間' },
    ],
  },
  {
    group: 'DoT',
    params: [
      { key: 'dotDamage', label: 'DoTダメージ' },
      { key: 'dotDuration', label: 'DoT持続時間' },
      { key: 'dotMaxStacks', label: 'DoT最大スタック' },
      { key: 'dotTickInterval', label: 'DoT発生間隔' },
      { key: 'dotChance', label: 'DoT付与確率' },
    ],
  },
  {
    group: '耐久/回復/エネ',
    params: [
      { key: 'maxHp', label: '最大HP' },
      { key: 'dmgReduction', label: '被ダメージ軽減' },
      { key: 'hpRegen', label: 'HP自然回復' },
      { key: 'healOnParry', label: 'パリィ時回復' },
      { key: 'maxEnergy', label: '最大エネルギー' },
      { key: 'energyRegen', label: 'エネ回復速度' },
    ],
  },
];

export const PARAM_MAP = Object.fromEntries(
  PARAM_CATEGORIES.flatMap((cat) =>
    cat.params.map((p) => [p.key, { ...p, group: cat.group }])
  )
);

export const SUGGESTED_FLAGS = [
  'no_normal_block',
  'dodge_burst',
  'parry_only_heal',
  'dot_spread_on_break',
  'gun_overload',
  'melee_lifesteal',
  'reflect_homing',
  'zero_energy_shield',
];

// ============================================================
// 座標 → 時計角・テーマ領域判定
// ============================================================

/**
 * 座標(x, y)から時計角（12時=0°, 3時=90°, 6時=180°, 9時=270°）を返す
 */
export function getClockAngleDeg(x, y) {
  const rad = Math.atan2(y, x);
  return ((rad * 180) / Math.PI + 90 + 360) % 360;
}

/**
 * 座標(x, y)からテーマ領域キーを自動判定する
 * - 境界軸: 12時(0°), 4時(120°), 8時(240°) の ±7°
 * - 12時〜4時: gun_dodge
 * - 4時〜8時: melee_parry
 * - 8時〜12時: dot_sustain
 */
export function detectThemeFromPos(x, y, boundaryToleranceDeg = 7) {
  const dist = Math.hypot(x, y);
  if (dist < 10) return 'boundary_12';
  const deg = getClockAngleDeg(x, y);

  const angleDiff = (a, b) => {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  };

  if (angleDiff(deg, 0) <= boundaryToleranceDeg) return 'boundary_12';
  if (angleDiff(deg, 120) <= boundaryToleranceDeg) return 'boundary_4';
  if (angleDiff(deg, 240) <= boundaryToleranceDeg) return 'boundary_8';

  if (deg > 0 && deg < 120) return 'gun_dodge';
  if (deg >= 120 && deg < 240) return 'melee_parry';
  return 'dot_sustain';
}

export function getThemeInfo(themeKey, x = 0, y = 0) {
  if (!themeKey || themeKey === 'auto') {
    const detected = detectThemeFromPos(x, y);
    return THEMES[detected] || THEMES.gun_dodge;
  }
  return THEMES[themeKey] || THEMES.gun_dodge;
}

// ============================================================
// 正三角 / 六角グリッド計算（12時・2時・4時・6時・8時・10時軸に整列）
// ============================================================

const SQRT3 = Math.sqrt(3);
export const DEFAULT_GRID_SIZE = 64;

/**
 * 軸座標 (q, r) → ワールド座標 (x, y)
 * e1 (1, 0) = 12時方向 (0, -s)
 * e2 (0, 1) = 2時方向  (√3/2 * s, -1/2 * s)
 */
export function axialToWorld(q, r, gridSize = DEFAULT_GRID_SIZE) {
  const x = (SQRT3 / 2) * r * gridSize;
  const y = (-q - 0.5 * r) * gridSize;
  return { x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 };
}

/**
 * ワールド座標 (x, y) → 最も近い正三角グリッド交点 (x, y)
 */
export function snapToTriGrid(x, y, gridSize = DEFAULT_GRID_SIZE) {
  const rf = (2 * x) / (SQRT3 * gridSize);
  const qf = -y / gridSize - 0.5 * rf;
  const sf = -qf - rf;

  let q = Math.round(qf);
  let r = Math.round(rf);
  let s = Math.round(sf);

  const dq = Math.abs(q - qf);
  const dr = Math.abs(r - rf);
  const ds = Math.abs(s - sf);

  if (dq > dr && dq > ds) {
    q = -r - s;
  } else if (dr > ds) {
    r = -q - s;
  }

  return axialToWorld(q, r, gridSize);
}

/**
 * 時計方向（0=12時, 1=2時, 2=4時, 3=6時, 4=8時, 5=10時）の単位軸ベクトル (dq, dr)
 */
const HEX_AXIAL_DIRS = [
  { dq: 1, dr: 0, clock: '12時', code: '12' }, // 12時 (0°)
  { dq: 0, dr: 1, clock: '2時', code: '02' },  // 2時  (60°)
  { dq: -1, dr: 1, clock: '4時', code: '04' }, // 4時  (120°)
  { dq: -1, dr: 0, clock: '6時', code: '06' }, // 6時  (180°)
  { dq: 0, dr: -1, clock: '8時', code: '08' }, // 8時  (240°)
  { dq: 1, dr: -1, clock: '10時', code: '10' }, // 10時 (300°)
];

/**
 * 6角形リング上のノード座標を生成する
 * @param {number} radiusSteps 中心からのグリッド歩数
 * @param {number} perSide 1辺あたりの分割数 (1層=1 -> 6個, 2層=2 -> 12個, 3層=3 -> 18個)
 * @param {number} gridSize グリッド間隔
 */
function generateHexRingPoints(radiusSteps, perSide, gridSize) {
  const points = [];
  for (let side = 0; side < 6; side++) {
    const startDir = HEX_AXIAL_DIRS[side];
    const nextDir = HEX_AXIAL_DIRS[(side + 1) % 6];
    const q0 = startDir.dq * radiusSteps;
    const r0 = startDir.dr * radiusSteps;
    const q1 = nextDir.dq * radiusSteps;
    const r1 = nextDir.dr * radiusSteps;

    for (let step = 0; step < perSide; step++) {
      const t = step / perSide;
      const q = q0 + (q1 - q0) * t;
      const r = r0 + (r1 - r0) * t;
      const pos = axialToWorld(q, r, gridSize);
      const isCorner = step === 0;
      const clockDeg = getClockAngleDeg(pos.x, pos.y);
      const clockHour = Math.round(clockDeg / 30) || 12;
      points.push({
        x: pos.x,
        y: pos.y,
        side,
        step,
        isCorner,
        clockLabel: isCorner ? startDir.clock : `${clockHour}時付近`,
        cornerCode: startDir.code,
      });
    }
  }
  return points;
}

// ============================================================
// 基本骨格テンプレート生成
// ============================================================

/**
 * 基本骨格を生成する:
 * - 中央の小さな逆三角形（2時・6時・10時の3頂点）
 * - 各頂点から introCount (2〜4) 個の導入ノード
 * - 3層の六角形（1層: 6, 2層: 12, 3層: 18、外縁6頂点はキーストーン）
 */
export function generateBaseSkeleton(options = {}) {
  const introCount = Math.max(2, Math.min(4, Number(options.introCount) || 2));
  const gridSize = Number(options.gridSize) || DEFAULT_GRID_SIZE;

  const nodes = [];
  const edges = [];
  const clusters = [];

  const addEdge = (a, b) => {
    if (!a || !b || a === b) return;
    const exists = edges.some(
      (e) => (e.from === a && e.to === b) || (e.from === b && e.to === a)
    );
    if (!exists) edges.push({ from: a, to: b });
  };

  // 1. 中央逆三角形（2時=dir 1, 6時=dir 3, 10時=dir 5）
  const startArms = [
    {
      dirIndex: 1,
      id: 'ST-02',
      prefix: 'IN-02',
      clock: '2時',
      theme: 'gun_dodge',
      name: '始点：機銃／回避',
      merit: '機銃と回避の系統へ進む始点。',
      effects: [{ param: 'gunEnabled', op: 'add', value: 1 }],
    },
    {
      dirIndex: 3,
      id: 'ST-06',
      prefix: 'IN-06',
      clock: '6時',
      theme: 'melee_parry',
      name: '始点：近接／パリィ',
      merit: '近接攻撃とパリィの系統へ進む始点。',
      effects: [{ param: 'meleeDamage', op: 'mul', value: 5 }],
    },
    {
      dirIndex: 5,
      id: 'ST-10',
      prefix: 'IN-10',
      clock: '10時',
      theme: 'dot_sustain',
      name: '始点：DoT／耐久／回復',
      merit: '継続ダメージと耐久・回復の系統へ進む始点。',
      effects: [{ param: 'maxHp', op: 'add', value: 15 }],
    },
  ];

  startArms.forEach((arm) => {
    const dir = HEX_AXIAL_DIRS[arm.dirIndex];
    const pos = axialToWorld(dir.dq, dir.dr, gridSize);
    nodes.push({
      id: arm.id,
      x: pos.x,
      y: pos.y,
      type: 'start',
      theme: arm.theme,
      autoTheme: true,
      clusterId: '',
      name: arm.name,
      merit: arm.merit,
      demerit: '',
      effects: arm.effects,
      flags: [],
      layer: '中央始点',
      direction: arm.clock,
      status: 'draft',
      memo: '',
    });
  });

  // 逆三角形の3辺
  addEdge('ST-02', 'ST-06');
  addEdge('ST-06', 'ST-10');
  addEdge('ST-10', 'ST-02');

  // 2. 各頂点からの導入経路（introCount個: 2〜4）
  const introEndIds = {};
  startArms.forEach((arm) => {
    const dir = HEX_AXIAL_DIRS[arm.dirIndex];
    let prevId = arm.id;
    for (let i = 1; i <= introCount; i++) {
      const distSteps = 1 + i;
      const pos = axialToWorld(dir.dq * distSteps, dir.dr * distSteps, gridSize);
      const id = `${arm.prefix}-${i}`;
      nodes.push({
        id,
        x: pos.x,
        y: pos.y,
        type: 'intro',
        theme: arm.theme,
        autoTheme: true,
        clusterId: '',
        name: `導入 ${arm.clock} #${i}`,
        merit: '',
        demerit: '',
        effects: [],
        flags: [],
        layer: '導入経路',
        direction: arm.clock,
        status: 'draft',
        memo: '',
      });
      addEdge(prevId, id);
      prevId = id;
    }
    introEndIds[arm.dirIndex] = prevId;
  });

  // 3. 3層の六角形半径（グリッド交点に完全整列するよう調整）
  const r1 = 2 + introCount; // 例: intro=2 -> 4, intro=3 -> 5, intro=4 -> 6
  const r2 = Math.ceil((r1 + 2) / 2) * 2; // 2分割が整数になる偶数 (6, 8, 8)
  const r3 = Math.ceil((r2 + 3) / 3) * 3; // 3分割が整数になる3の倍数 (9, 12, 12)

  // --- 第1層（6ノード） ---
  const l1Points = generateHexRingPoints(r1, 1, gridSize);
  const l1Ids = [];
  l1Points.forEach((pt, idx) => {
    const id = `L1-${String(idx + 1).padStart(2, '0')}`;
    const theme = detectThemeFromPos(pt.x, pt.y);
    const isMainSector = idx === 1 || idx === 3 || idx === 5;
    nodes.push({
      id,
      x: pt.x,
      y: pt.y,
      type: isMainSector ? 'notable' : 'small',
      theme,
      autoTheme: true,
      clusterId: '',
      name: isMainSector ? `1層中核 (${pt.clockLabel})` : `1層境界 (${pt.clockLabel})`,
      merit: '',
      demerit: '',
      effects: [],
      flags: [],
      layer: '第1層',
      direction: pt.clockLabel,
      status: 'draft',
      memo: '',
    });
    l1Ids.push(id);
  });

  // 1層リング接続 & 導入経路からの接続
  for (let i = 0; i < 6; i++) {
    addEdge(l1Ids[i], l1Ids[(i + 1) % 6]);
  }
  addEdge(introEndIds[1], l1Ids[1]); // 2時
  addEdge(introEndIds[3], l1Ids[3]); // 6時
  addEdge(introEndIds[5], l1Ids[5]); // 10時

  // --- 第2層（12ノード） ---
  const l2Points = generateHexRingPoints(r2, 2, gridSize);
  const l2Ids = [];
  l2Points.forEach((pt, idx) => {
    const id = `L2-${String(idx + 1).padStart(2, '0')}`;
    const theme = detectThemeFromPos(pt.x, pt.y);
    nodes.push({
      id,
      x: pt.x,
      y: pt.y,
      type: pt.isCorner ? 'notable' : 'small',
      theme,
      autoTheme: true,
      clusterId: '',
      name: pt.isCorner ? `2層頂点 (${pt.clockLabel})` : `2層ノード #${idx + 1}`,
      merit: '',
      demerit: '',
      effects: [],
      flags: [],
      layer: '第2層',
      direction: pt.clockLabel,
      status: 'draft',
      memo: '',
    });
    l2Ids.push(id);
  });

  // 2層リング接続 & 1層→2層の6軸接続
  for (let i = 0; i < 12; i++) {
    addEdge(l2Ids[i], l2Ids[(i + 1) % 12]);
  }
  for (let side = 0; side < 6; side++) {
    addEdge(l1Ids[side], l2Ids[side * 2]);
  }

  // --- 第3層（18ノード、外縁6頂点はキーストーン） ---
  const keystoneNames = [
    'キーストーン：12時境界',
    'キーストーン：機銃／回避',
    'キーストーン：4時境界',
    'キーストーン：近接／パリィ',
    'キーストーン：8時境界',
    'キーストーン：DoT／耐久',
  ];

  const l3Points = generateHexRingPoints(r3, 3, gridSize);
  const l3Ids = [];
  l3Points.forEach((pt, idx) => {
    const id = `L3-${String(idx + 1).padStart(2, '0')}`;
    const theme = detectThemeFromPos(pt.x, pt.y);
    nodes.push({
      id,
      x: pt.x,
      y: pt.y,
      type: pt.isCorner ? 'keystone' : 'small',
      theme,
      autoTheme: true,
      clusterId: '',
      name: pt.isCorner ? keystoneNames[pt.side] : `3層ノード #${idx + 1}`,
      merit: '',
      demerit: '',
      effects: [],
      flags: [],
      layer: '第3層',
      direction: pt.clockLabel,
      status: 'draft',
      memo: '',
    });
    l3Ids.push(id);
  });

  // 3層リング接続 & 2層→3層の6軸接続
  for (let i = 0; i < 18; i++) {
    addEdge(l3Ids[i], l3Ids[(i + 1) % 18]);
  }
  for (let side = 0; side < 6; side++) {
    addEdge(l2Ids[side * 2], l3Ids[side * 3]);
  }

  return {
    version: 1,
    meta: {
      name: 'Parry Action Skill Tree',
      updatedAt: new Date().toISOString(),
      gridSize,
      introCount,
    },
    clusters,
    nodes,
    edges,
  };
}

// ============================================================
// クラスター雛形スタンプ定義
// ============================================================

export const CLUSTER_STAMPS = [
  {
    id: 'diamond_3s_1n',
    name: '菱形（小3＋中1）',
    desc: '入口小1→分岐小2→頂点中1の王道ひし形クラスター',
    nodes: [
      { dx: 0, dy: 64, type: 'small', suffix: '入口' },
      { dx: -55, dy: 0, type: 'small', suffix: '左翼' },
      { dx: 55, dy: 0, type: 'small', suffix: '右翼' },
      { dx: 0, dy: -64, type: 'notable', suffix: '中核' },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
    ],
  },
  {
    id: 'arc_2s_1n',
    name: '弧（小2＋中1）',
    desc: '曲線状に小ノード2つから中ノードへ至るクラスター',
    nodes: [
      { dx: -64, dy: 28, type: 'small', suffix: '小A' },
      { dx: 0, dy: -36, type: 'notable', suffix: '中核' },
      { dx: 64, dy: 28, type: 'small', suffix: '小B' },
    ],
    edges: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'keystone_2s',
    name: 'キーストーン＋前提小2',
    desc: '前提小ノード2つを経由してキーストーンへ到達する構成',
    nodes: [
      { dx: -48, dy: 68, type: 'small', suffix: '前提A' },
      { dx: 48, dy: 68, type: 'small', suffix: '前提B' },
      { dx: 0, dy: -22, type: 'keystone', suffix: 'キーストーン' },
    ],
    edges: [
      [0, 2],
      [1, 2],
      [0, 1],
    ],
  },
  {
    id: 'fan_4s_1n',
    name: '扇形（小4＋中1）',
    desc: '2段階の分岐から中ノードへ収束する大型クラスター',
    nodes: [
      { dx: 0, dy: 80, type: 'small', suffix: '基点' },
      { dx: -72, dy: 24, type: 'small', suffix: '左1' },
      { dx: 72, dy: 24, type: 'small', suffix: '右1' },
      { dx: -48, dy: -48, type: 'small', suffix: '左2' },
      { dx: 48, dy: -48, type: 'small', suffix: '右2' },
      { dx: 0, dy: -92, type: 'notable', suffix: '頂点' },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 5],
      [4, 5],
    ],
  },
  {
    id: 'tri_3s',
    name: '三角小群（小3）',
    desc: 'コンパクトな正三角形の小ノード3個セット',
    nodes: [
      { dx: 0, dy: -37, type: 'small', suffix: '上' },
      { dx: -32, dy: 19, type: 'small', suffix: '左下' },
      { dx: 32, dy: 19, type: 'small', suffix: '右下' },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 0],
    ],
  },
];

/**
 * スタンプ雛形のノード座標を回転角(deg)・中心(cx, cy)で展開して返す
 */
export function buildStampPreviewNodes(stamp, cx, cy, rotationDeg = 0) {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return stamp.nodes.map((n) => ({
    ...n,
    x: Math.round((cx + n.dx * cos - n.dy * sin) * 10) / 10,
    y: Math.round((cy + n.dx * sin + n.dy * cos) * 10) / 10,
  }));
}

// ============================================================
// CSVパーサー＆既存ノードへの一括反映
// ============================================================

/**
 * RFC-4180準拠 CSV/TSV パーサー（クォート内改行・カンマ・""エスケープ・BOM対応）
 */
export function parseCSV(rawText) {
  const text = (rawText || '').replace(/^\uFEFF/, '');
  if (!text.trim()) return [];

  // タブ区切り(スプレッドシートからの直接ペースト)を自動判定
  const firstLine = text.split(/\r?\n/)[0] || '';
  const commaCount = (firstLine.match(/,/g) || []).length;
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const delimiter = tabCount > commaCount ? '\t' : ',';

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field);
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

const NODE_TYPE_ALIASES = {
  start: 'start',
  スタート: 'start',
  始点: 'start',
  intro: 'intro',
  導入: 'intro',
  導入ノード: 'intro',
  small: 'small',
  小: 'small',
  小ノード: 'small',
  notable: 'notable',
  中: 'notable',
  中ノード: 'notable',
  keystone: 'keystone',
  キーストーン: 'keystone',
  特大: 'keystone',
};

const THEME_ALIASES = {
  gun_dodge: 'gun_dodge',
  '機銃/回避': 'gun_dodge',
  '機銃・回避': 'gun_dodge',
  機銃: 'gun_dodge',
  回避: 'gun_dodge',
  melee_parry: 'melee_parry',
  '近接/パリィ': 'melee_parry',
  '近接・パリィ': 'melee_parry',
  近接: 'melee_parry',
  パリィ: 'melee_parry',
  dot_sustain: 'dot_sustain',
  'DoT/耐久/回復': 'dot_sustain',
  'DoT/耐久': 'dot_sustain',
  '耐久/回復': 'dot_sustain',
  DoT: 'dot_sustain',
  boundary_12: 'boundary_12',
  '境界12時': 'boundary_12',
  '12時': 'boundary_12',
  boundary_4: 'boundary_4',
  '境界4時': 'boundary_4',
  '4時': 'boundary_4',
  boundary_8: 'boundary_8',
  '境界8時': 'boundary_8',
  '8時': 'boundary_8',
};

/**
 * 数値パラメータ案（例: "gunDamage +15%, dodgeCost -10"）の簡易パース
 */
export function parseParamPlanString(str) {
  if (!str || !str.trim()) return [];
  const results = [];
  const parts = str.split(/[,、;\n]+/);
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*[:=]?\s*([+-]?\d+(?:\.\d+)?)\s*(%)?$/);
    if (match && PARAM_MAP[match[1]]) {
      results.push({
        param: match[1],
        op: match[3] === '%' ? 'mul' : 'add',
        value: Number(match[2]),
      });
    }
  }
  return results;
}

/**
 * スプレッドシートCSVを解析し、既存ノードのIDに一致するものの情報を反映する
 * 列見出し:
 * ID, 層区分, 方向, テーマ領域, ノード種別, 参考接続先, スキル名, 効果メリット, デメリット, 数値パラメータ案, 実装ステータス, 備考メモ
 */
export function applyCSVToNodes(csvText, nodes, options = {}) {
  const { updateTypeAndTheme = false, parseNumericEffects = false } = options;
  const rows = parseCSV(csvText);
  if (rows.length < 2) {
    return {
      ok: false,
      error: 'CSVのヘッダー行とデータ行が見つかりませんでした。',
      matched: [],
      unmatched: [],
    };
  }

  const headers = rows[0].map((h) => h.trim());
  const findCol = (...candidates) => {
    for (const cand of candidates) {
      const idx = headers.findIndex(
        (h) => h === cand || h.toLowerCase() === cand.toLowerCase()
      );
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const col = {
    id: findCol('ID', 'id', 'ノードID'),
    layer: findCol('層区分', 'layer'),
    direction: findCol('方向', 'direction'),
    theme: findCol('テーマ領域', 'theme'),
    type: findCol('ノード種別', '種別', 'type'),
    refEdges: findCol('参考接続先', '接続先'),
    name: findCol('スキル名', '名前', 'name'),
    merit: findCol('効果メリット', '効果・メリット', 'メリット', 'merit'),
    demerit: findCol('デメリット', '効果デメリット', 'demerit'),
    paramPlan: findCol('数値パラメータ案', 'パラメータ案', 'effects'),
    status: findCol('実装ステータス', 'ステータス', 'status'),
    memo: findCol('備考メモ', '備考・メモ', '備考', 'メモ', 'memo'),
  };

  if (col.id === -1) {
    return {
      ok: false,
      error: '列見出し「ID」が見つかりませんでした。先頭行にヘッダーを含めてください。',
      matched: [],
      unmatched: [],
    };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id.trim(), n]));
  const matched = [];
  const unmatched = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const id = (r[col.id] || '').trim();
    if (!id) continue;

    const target = nodeMap.get(id);
    if (!target) {
      unmatched.push(id);
      continue;
    }

    const getVal = (idx) => (idx >= 0 && idx < r.length ? r[idx].trim() : null);

    const name = getVal(col.name);
    const merit = getVal(col.merit);
    const demerit = getVal(col.demerit);
    const memo = getVal(col.memo);
    const layer = getVal(col.layer);
    const direction = getVal(col.direction);
    const status = getVal(col.status);
    const paramPlan = getVal(col.paramPlan);
    const refEdges = getVal(col.refEdges);

    if (name !== null && name !== '') target.name = name;
    if (merit !== null) target.merit = merit;
    if (demerit !== null) target.demerit = demerit;

    // 備考メモ＋数値パラメータ案など
    if (memo !== null) target.memo = memo;
    if (layer !== null && layer !== '') target.layer = layer;
    if (direction !== null && direction !== '') target.direction = direction;
    if (status !== null && status !== '') target.status = status;
    if (paramPlan !== null && paramPlan !== '') target.paramPlan = paramPlan;
    if (refEdges !== null && refEdges !== '') target.refEdges = refEdges;

    if (updateTypeAndTheme) {
      const rawType = getVal(col.type);
      if (rawType && NODE_TYPE_ALIASES[rawType]) {
        target.type = NODE_TYPE_ALIASES[rawType];
      }
      const rawTheme = getVal(col.theme);
      if (rawTheme && THEME_ALIASES[rawTheme]) {
        target.theme = THEME_ALIASES[rawTheme];
        target.autoTheme = false;
      }
    }

    if (parseNumericEffects && paramPlan) {
      const parsed = parseParamPlanString(paramPlan);
      if (parsed.length > 0) {
        target.effects = parsed;
      }
    }

    matched.push(id);
  }

  return {
    ok: true,
    matched,
    unmatched,
    totalRows: rows.length - 1,
  };
}

/**
 * スキルツリーデータの正規化・バリデーション
 */
export function normalizeTreeData(raw) {
  if (!raw || typeof raw !== 'object') {
    return generateBaseSkeleton({ introCount: 2 });
  }

  const gridSize = Number(raw.meta?.gridSize) || DEFAULT_GRID_SIZE;
  const clusters = Array.isArray(raw.clusters)
    ? raw.clusters
        .filter((c) => c && typeof c.id === 'string' && c.id.trim())
        .map((c) => ({
          id: c.id.trim(),
          name: String(c.name || c.id),
          theme: c.theme && THEMES[c.theme] ? c.theme : 'gun_dodge',
          color: String(c.color || (THEMES[c.theme]?.primary ?? '#38d9ff')),
          memo: String(c.memo || ''),
        }))
    : [];

  const clusterSet = new Set(clusters.map((c) => c.id));

  const seenIds = new Set();
  const nodes = Array.isArray(raw.nodes)
    ? raw.nodes
        .filter((n) => n && typeof n.id === 'string' && n.id.trim())
        .map((n) => {
          let id = n.id.trim();
          while (seenIds.has(id)) {
            id = `${id}_dup`;
          }
          seenIds.add(id);

          const x = Number.isFinite(Number(n.x)) ? Number(n.x) : 0;
          const y = Number.isFinite(Number(n.y)) ? Number(n.y) : 0;
          const type = NODE_TYPES[n.type] ? n.type : 'small';
          const autoTheme = n.autoTheme !== undefined ? Boolean(n.autoTheme) : false;
          const theme =
            n.theme && THEMES[n.theme] ? n.theme : detectThemeFromPos(x, y);

          const effects = Array.isArray(n.effects)
            ? n.effects
                .filter((e) => e && typeof e.param === 'string')
                .map((e) => ({
                  param: e.param,
                  op: e.op === 'mul' || e.op === '%' ? 'mul' : 'add',
                  value: Number(e.value) || 0,
                }))
            : [];

          const flags = Array.isArray(n.flags)
            ? [...new Set(n.flags.map((f) => String(f).trim()).filter(Boolean))]
            : [];

          const clusterId =
            typeof n.clusterId === 'string' && clusterSet.has(n.clusterId)
              ? n.clusterId
              : '';

          return {
            id,
            x,
            y,
            type,
            theme,
            autoTheme,
            clusterId,
            name: String(n.name || ''),
            merit: String(n.merit || ''),
            demerit: String(n.demerit || ''),
            effects,
            flags,
            layer: String(n.layer || ''),
            direction: String(n.direction || ''),
            status: String(n.status || 'draft'),
            memo: String(n.memo || ''),
            ...(n.paramPlan ? { paramPlan: String(n.paramPlan) } : {}),
            ...(n.refEdges ? { refEdges: String(n.refEdges) } : {}),
          };
        })
    : [];

  const nodeSet = new Set(nodes.map((n) => n.id));
  const edgeKeys = new Set();
  const edges = Array.isArray(raw.edges)
    ? raw.edges
        .filter((e) => e && nodeSet.has(e.from) && nodeSet.has(e.to) && e.from !== e.to)
        .filter((e) => {
          const k = e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`;
          if (edgeKeys.has(k)) return false;
          edgeKeys.add(k);
          return true;
        })
        .map((e) => ({ from: e.from, to: e.to }))
    : [];

  return {
    version: Number(raw.version) || 1,
    meta: {
      name: String(raw.meta?.name || 'Parry Action Skill Tree'),
      updatedAt: raw.meta?.updatedAt || new Date().toISOString(),
      gridSize,
      ...(raw.meta?.introCount ? { introCount: Number(raw.meta.introCount) } : {}),
    },
    clusters,
    nodes,
    edges,
  };
}
