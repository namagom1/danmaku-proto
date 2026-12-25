// ============================================================
// スキルツリーエディタ 本体（Canvas描画・パン＆ズーム・操作・Undo/Redo・自動保存）
// ============================================================

import {
  NODE_TYPES,
  THEMES,
  CLUSTER_STAMPS,
  DEFAULT_GRID_SIZE,
  getThemeInfo,
  detectThemeFromPos,
  snapToTriGrid,
  generateBaseSkeleton,
  buildStampPreviewNodes,
  normalizeTreeData,
} from './treeTemplates.js';
import { EditorUI } from './editorUI.js';

const STORAGE_KEY = 'danmaku_skill_tree_editor_v1';
const MAX_UNDO_STEPS = 80;
const SQRT3 = Math.sqrt(3);

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || '#38d9ff').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * 2D点群の凸包（Andrew's monotone chain）
 */
function convexHull(points) {
  if (points.length <= 2) return points.slice();
  const pts = points
    .slice()
    .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/**
 * 点と線分の距離
 */
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/**
 * 点が多角形内部またはパディング距離内にあるか判定
 */
function isPointInPaddedHull(px, py, hull, pad) {
  if (hull.length === 0) return false;
  if (hull.length === 1) {
    return Math.hypot(px - hull[0].x, py - hull[0].y) <= pad;
  }
  if (hull.length === 2) {
    return distToSegment(px, py, hull[0].x, hull[0].y, hull[1].x, hull[1].y) <= pad;
  }

  // 多角形内部判定（ray casting）
  let inside = false;
  for (let i = 0, j = hull.length - 1; i < hull.length; j = i++) {
    const xi = hull[i].x,
      yi = hull[i].y;
    const xj = hull[j].x,
      yj = hull[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  if (inside) return true;

  // パディング辺からの距離
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    if (distToSegment(px, py, a.x, a.y, b.x, b.y) <= pad) return true;
  }
  return false;
}

/**
 * パディング付きの滑らかな凸包パスを描画
 */
function tracePaddedHullPath(ctx, hull, pad) {
  ctx.beginPath();
  if (hull.length === 1) {
    ctx.arc(hull[0].x, hull[0].y, pad, 0, Math.PI * 2);
    return;
  }
  if (hull.length === 2) {
    const a = hull[0];
    const b = hull[1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.arc(a.x, a.y, pad, ang + Math.PI / 2, ang + (3 * Math.PI) / 2);
    ctx.arc(b.x, b.y, pad, ang - Math.PI / 2, ang + Math.PI / 2);
    ctx.closePath();
    return;
  }

  // 各辺の外向き法線角度を用いて円弧で繋ぐ（反時計回り/時計回り対応）
  // 符号付き面積で向きを確認
  let area = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    area += a.x * b.y - b.x * a.y;
  }
  const ordered = area < 0 ? hull.slice().reverse() : hull;

  const n = ordered.length;
  for (let i = 0; i < n; i++) {
    const prev = ordered[(i - 1 + n) % n];
    const curr = ordered[i];
    const next = ordered[(i + 1) % n];
    const angPrev = Math.atan2(curr.y - prev.y, curr.x - prev.x) - Math.PI / 2;
    const angNext = Math.atan2(next.y - curr.y, next.x - curr.x) - Math.PI / 2;
    ctx.arc(curr.x, curr.y, pad, angPrev, angNext, false);
  }
  ctx.closePath();
}

export class SkillTreeEditorApp {
  constructor() {
    this.canvas = document.getElementById('editorCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.wrapEl = document.getElementById('canvas-wrap');

    // ツリーデータ
    this.tree = generateBaseSkeleton({ introCount: 2, gridSize: DEFAULT_GRID_SIZE });

    // 選択・操作状態
    this.mode = 'select'; // 'select' | 'add' | 'connect' | 'stamp'
    this.addNodeType = 'small';
    this.activeStampId = CLUSTER_STAMPS[0].id;
    this.stampRotation = 0;
    this.snapEnabled = true;
    this.showClusters = true;
    this.showGuides = true;

    this.selectedNodeIds = new Set();
    this.selectedClusterId = null;
    this.pendingConnectNodeId = null;

    // カメラ
    this.camera = { x: 0, y: 0, zoom: 0.72 };
    this.dpr = window.devicePixelRatio || 1;
    this.viewWidth = 800;
    this.viewHeight = 600;

    // ポインタ・ドラッグ状態
    this.isSpaceDown = false;
    this.mouseScreen = { x: 0, y: 0 };
    this.mouseWorld = { x: 0, y: 0 };
    this.hoveredNodeId = null;
    this.hoveredEdgeIndex = -1;
    this.hoveredClusterId = null;

    this.dragState = null; // { kind: 'pan' | 'moveNodes' | 'marquee' | 'rightConnect', ... }

    // Undo / Redo
    this.undoStack = [];
    this.redoStack = [];

    this._renderQueued = false;
    this._saveTimer = null;

    this.ui = new EditorUI(this);

    this._bindCanvasEvents();
    this._bindKeyboardEvents();
    this._setupResize();

    this._initData();
  }

  // ==========================================================
  // 初期化・データ読込・自動保存
  // ==========================================================
  async _initData() {
    let loaded = false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        this.tree = normalizeTreeData(parsed);
        loaded = true;
        this.ui.showToast('前回の作業データを自動復元しました', 'info');
      }
    } catch {
      // localStorage破損時はフォールバック
    }

    if (!loaded) {
      const ok = await this.loadDefaultJsonFile(false);
      if (!ok) {
        this.tree = generateBaseSkeleton({ introCount: 2, gridSize: DEFAULT_GRID_SIZE });
      }
    }

    this.ui.syncToolbar();
    this.ui.renderInspector(true);
    this.fitView();
    this.ui.updateSaveStatus();
  }

  async loadDefaultJsonFile(recordUndo = true) {
    try {
      const res = await fetch('./src/data/skillTree.json', { cache: 'no-store' });
      if (!res.ok) return false;
      const raw = await res.json();
      const normalized = normalizeTreeData(raw);
      if (recordUndo) {
        this.replaceTree(normalized);
      } else {
        this.tree = normalized;
        this.clearSelection(false);
        this.requestRender();
        this.ui.renderInspector(true);
      }
      return true;
    } catch {
      return false;
    }
  }

  _scheduleAutoSave() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      try {
        this.tree.meta.updatedAt = new Date().toISOString();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tree));
        this.ui.updateSaveStatus(new Date());
      } catch (err) {
        console.warn('Auto-save failed:', err);
      }
    }, 180);
  }

  exportJSONString() {
    const out = deepClone(this.tree);
    out.meta = {
      ...out.meta,
      updatedAt: new Date().toISOString(),
    };
    return JSON.stringify(out, null, 2) + '\n';
  }

  // ==========================================================
  // Undo / Redo & 状態更新パイプライン
  // ==========================================================
  pushUndoSnapshot() {
    this.undoStack.push(deepClone(this.tree));
    if (this.undoStack.length > MAX_UNDO_STEPS) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
    this.ui.syncToolbar();
  }

  undo() {
    if (this.undoStack.length === 0) return;
    this.redoStack.push(deepClone(this.tree));
    this.tree = this.undoStack.pop();
    this._pruneSelection();
    this._scheduleAutoSave();
    this.ui.syncToolbar();
    this.ui.renderInspector(true);
    this.requestRender();
    this.ui.showToast('元に戻しました (Undo)', 'info');
  }

  redo() {
    if (this.redoStack.length === 0) return;
    this.undoStack.push(deepClone(this.tree));
    this.tree = this.redoStack.pop();
    this._pruneSelection();
    this._scheduleAutoSave();
    this.ui.syncToolbar();
    this.ui.renderInspector(true);
    this.requestRender();
    this.ui.showToast('やり直しました (Redo)', 'info');
  }

  commitStateChange({ skipUndo = false, forceInspector = false } = {}) {
    if (!skipUndo) {
      this.pushUndoSnapshot();
    }
    this._pruneSelection();
    this._scheduleAutoSave();
    this.ui.syncToolbar();
    this.ui.renderInspector(forceInspector);
    this.requestRender();
  }

  markDirtyWithoutInspector() {
    this._scheduleAutoSave();
    this.ui.syncToolbar();
    this.requestRender();
  }

  replaceTree(nextTree) {
    this.pushUndoSnapshot();
    this.tree = nextTree;
    this.clearSelection(false);
    this._scheduleAutoSave();
    this.ui.syncToolbar();
    this.ui.renderInspector(true);
    this.fitView();
  }

  generateTemplate({ introCount, gridSize }) {
    const nextTree = generateBaseSkeleton({ introCount, gridSize });
    this.replaceTree(nextTree);
  }

  _pruneSelection() {
    const validIds = new Set(this.tree.nodes.map((n) => n.id));
    for (const id of Array.from(this.selectedNodeIds)) {
      if (!validIds.has(id)) this.selectedNodeIds.delete(id);
    }
    if (
      this.selectedClusterId &&
      !this.tree.clusters.some((c) => c.id === this.selectedClusterId)
    ) {
      this.selectedClusterId = null;
    }
    if (this.pendingConnectNodeId && !validIds.has(this.pendingConnectNodeId)) {
      this.pendingConnectNodeId = null;
    }
  }

  // ==========================================================
  // クエリ・選択ヘルパー
  // ==========================================================
  getNodeById(id) {
    return this.tree.nodes.find((n) => n.id === id) || null;
  }

  getClusterById(id) {
    return this.tree.clusters.find((c) => c.id === id) || null;
  }

  getSelectedNodes() {
    return this.tree.nodes.filter((n) => this.selectedNodeIds.has(n.id));
  }

  getSelectedCluster() {
    return this.selectedClusterId ? this.getClusterById(this.selectedClusterId) : null;
  }

  getConnectedNodeIds(nodeId) {
    const out = [];
    for (const e of this.tree.edges) {
      if (e.from === nodeId) out.push(e.to);
      else if (e.to === nodeId) out.push(e.from);
    }
    return out;
  }

  setMode(mode) {
    this.mode = mode;
    this.pendingConnectNodeId = null;
    this.ui.syncToolbar();
    this._updateCursor();
    this.requestRender();
  }

  rotateStamp(deltaDeg) {
    this.stampRotation = (((this.stampRotation + deltaDeg) % 360) + 360) % 360;
    this.ui.syncToolbar();
    this.requestRender();
  }

  clearSelection(updateUI = true) {
    this.selectedNodeIds.clear();
    this.selectedClusterId = null;
    this.pendingConnectNodeId = null;
    if (updateUI) {
      this.ui.renderInspector(true);
      this.requestRender();
    }
  }

  selectSingleNode(nodeId, panToNode = false) {
    const node = this.getNodeById(nodeId);
    if (!node) return;
    this.selectedClusterId = null;
    this.selectedNodeIds.clear();
    this.selectedNodeIds.add(nodeId);
    if (panToNode) {
      this.camera.x = node.x;
      this.camera.y = node.y;
    }
    this.ui.renderInspector(true);
    this.requestRender();
  }

  selectCluster(clusterId, panToCluster = false) {
    const cluster = this.getClusterById(clusterId);
    if (!cluster) return;
    this.selectedClusterId = clusterId;
    this.selectedNodeIds.clear();
    const members = this.tree.nodes.filter((n) => n.clusterId === clusterId);
    members.forEach((n) => this.selectedNodeIds.add(n.id));
    if (panToCluster && members.length > 0) {
      const cx = members.reduce((s, n) => s + n.x, 0) / members.length;
      const cy = members.reduce((s, n) => s + n.y, 0) / members.length;
      this.camera.x = cx;
      this.camera.y = cy;
    }
    this.ui.renderInspector(true);
    this.requestRender();
  }

  // ==========================================================
  // ID生成・ノード/エッジ/クラスター編集操作
  // ==========================================================
  _generateUniqueNodeId(prefix = 'N') {
    const existing = new Set(this.tree.nodes.map((n) => n.id));
    let i = 1;
    while (existing.has(`${prefix}-${String(i).padStart(2, '0')}`)) {
      i++;
    }
    return `${prefix}-${String(i).padStart(2, '0')}`;
  }

  _generateUniqueClusterId() {
    const existing = new Set(this.tree.clusters.map((c) => c.id));
    let i = 1;
    while (existing.has(`CL-${String(i).padStart(2, '0')}`)) {
      i++;
    }
    return `CL-${String(i).padStart(2, '0')}`;
  }

  addNodeAt(wx, wy, type = this.addNodeType) {
    const gridSize = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
    const pos = this.snapEnabled ? snapToTriGrid(wx, wy, gridSize) : { x: Math.round(wx), y: Math.round(wy) };
    const prefixMap = {
      start: 'ST',
      intro: 'IN',
      small: 'SM',
      notable: 'NT',
      keystone: 'KS',
    };
    const id = this._generateUniqueNodeId(prefixMap[type] || 'N');
    const theme = detectThemeFromPos(pos.x, pos.y);

    this.pushUndoSnapshot();
    const newNode = {
      id,
      x: pos.x,
      y: pos.y,
      type,
      theme,
      autoTheme: true,
      clusterId: '',
      name: `${NODE_TYPES[type]?.label || 'ノード'} ${id}`,
      merit: '',
      demerit: '',
      effects: [],
      flags: [],
      layer: '',
      direction: '',
      status: 'draft',
      memo: '',
    };
    this.tree.nodes.push(newNode);
    this.selectedClusterId = null;
    this.selectedNodeIds.clear();
    this.selectedNodeIds.add(id);
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    return newNode;
  }

  renameNodeId(oldId, newId) {
    const trimmed = newId.trim();
    if (!trimmed || oldId === trimmed) return false;
    if (this.tree.nodes.some((n) => n.id === trimmed)) return false;

    const node = this.getNodeById(oldId);
    if (!node) return false;

    this.pushUndoSnapshot();
    node.id = trimmed;
    for (const e of this.tree.edges) {
      if (e.from === oldId) e.from = trimmed;
      if (e.to === oldId) e.to = trimmed;
    }
    if (this.selectedNodeIds.has(oldId)) {
      this.selectedNodeIds.delete(oldId);
      this.selectedNodeIds.add(trimmed);
    }
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    return true;
  }

  hasEdge(idA, idB) {
    return this.tree.edges.some(
      (e) => (e.from === idA && e.to === idB) || (e.from === idB && e.to === idA)
    );
  }

  toggleEdge(idA, idB) {
    if (!idA || !idB || idA === idB) return;
    this.pushUndoSnapshot();
    const idx = this.tree.edges.findIndex(
      (e) => (e.from === idA && e.to === idB) || (e.from === idB && e.to === idA)
    );
    if (idx >= 0) {
      this.tree.edges.splice(idx, 1);
      this.ui.showToast(`接続解除: ${idA} ✕ ${idB}`, 'info');
    } else {
      this.tree.edges.push({ from: idA, to: idB });
      this.ui.showToast(`接続: ${idA} — ${idB}`, 'success');
    }
    this.commitStateChange({ skipUndo: true, forceInspector: true });
  }

  connectSelectedChain() {
    const nodes = this.getSelectedNodes();
    if (nodes.length < 2) return;
    this.pushUndoSnapshot();
    let added = 0;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i].id;
      const b = nodes[i + 1].id;
      if (!this.hasEdge(a, b)) {
        this.tree.edges.push({ from: a, to: b });
        added++;
      }
    }
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`${added} 本のエッジを接続しました`, 'success');
  }

  duplicateSelected() {
    if (this.selectedClusterId) {
      this.duplicateCluster(this.selectedClusterId);
      return;
    }
    const nodes = this.getSelectedNodes();
    if (nodes.length === 0) return;

    this.pushUndoSnapshot();
    const offset = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
    const idMap = new Map();
    const newIds = [];

    for (const orig of nodes) {
      const basePrefix = orig.id.replace(/-\d+$/, '') || 'N';
      const newId = this._generateUniqueNodeId(basePrefix);
      idMap.set(orig.id, newId);
      const clone = deepClone(orig);
      clone.id = newId;
      clone.x = Math.round((orig.x + offset) * 100) / 100;
      clone.y = Math.round((orig.y + offset * 0.5) * 100) / 100;
      if (clone.autoTheme) {
        clone.theme = detectThemeFromPos(clone.x, clone.y);
      }
      this.tree.nodes.push(clone);
      newIds.push(newId);
    }

    // 選択グループ内部のエッジも複製
    const extraEdges = [];
    for (const e of this.tree.edges) {
      if (idMap.has(e.from) && idMap.has(e.to)) {
        extraEdges.push({ from: idMap.get(e.from), to: idMap.get(e.to) });
      }
    }
    this.tree.edges.push(...extraEdges);

    this.selectedClusterId = null;
    this.selectedNodeIds = new Set(newIds);
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`${newIds.length} ノードを複製しました`, 'success');
  }

  deleteSelected() {
    if (this.selectedClusterId) {
      this.deleteClusterAndNodes(this.selectedClusterId);
      return;
    }
    if (this.selectedNodeIds.size === 0) return;

    this.pushUndoSnapshot();
    const removeSet = new Set(this.selectedNodeIds);
    this.tree.nodes = this.tree.nodes.filter((n) => !removeSet.has(n.id));
    this.tree.edges = this.tree.edges.filter(
      (e) => !removeSet.has(e.from) && !removeSet.has(e.to)
    );

    // メンバーが0になったクラスターを掃除
    const usedClusterIds = new Set(this.tree.nodes.map((n) => n.clusterId).filter(Boolean));
    this.tree.clusters = this.tree.clusters.filter((c) => usedClusterIds.has(c.id));

    this.selectedNodeIds.clear();
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`${removeSet.size} ノードを削除しました`, 'info');
  }

  // --- クラスター操作 ---
  createClusterFromSelection() {
    const nodes = this.getSelectedNodes();
    if (nodes.length === 0) {
      this.ui.showToast('クラスター化するノードを選択してください', 'error');
      return;
    }

    this.pushUndoSnapshot();
    const cx = nodes.reduce((s, n) => s + n.x, 0) / nodes.length;
    const cy = nodes.reduce((s, n) => s + n.y, 0) / nodes.length;
    const theme = detectThemeFromPos(cx, cy);
    const themeInfo = THEMES[theme] || THEMES.gun_dodge;

    const clusterId = this._generateUniqueClusterId();
    const cluster = {
      id: clusterId,
      name: `クラスター ${clusterId}`,
      theme,
      color: themeInfo.primary,
      memo: '',
    };
    this.tree.clusters.push(cluster);
    nodes.forEach((n) => {
      n.clusterId = clusterId;
    });

    this.selectedClusterId = clusterId;
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`「${cluster.name}」を作成しました (${nodes.length}ノード)`, 'success');
  }

  stampClusterAt(wx, wy) {
    const stamp =
      CLUSTER_STAMPS.find((s) => s.id === this.activeStampId) || CLUSTER_STAMPS[0];
    const gridSize = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
    const center = this.snapEnabled
      ? snapToTriGrid(wx, wy, gridSize)
      : { x: Math.round(wx), y: Math.round(wy) };

    const theme = detectThemeFromPos(center.x, center.y);
    const themeInfo = THEMES[theme] || THEMES.gun_dodge;

    this.pushUndoSnapshot();
    const clusterId = this._generateUniqueClusterId();
    const cluster = {
      id: clusterId,
      name: `${stamp.name} ${clusterId}`,
      theme,
      color: themeInfo.primary,
      memo: stamp.desc,
    };
    this.tree.clusters.push(cluster);

    const previewNodes = buildStampPreviewNodes(
      stamp,
      center.x,
      center.y,
      this.stampRotation
    );
    const createdIds = [];
    for (const pn of previewNodes) {
      const id = this._generateUniqueNodeId(clusterId);
      const nodeTheme = detectThemeFromPos(pn.x, pn.y);
      this.tree.nodes.push({
        id,
        x: pn.x,
        y: pn.y,
        type: pn.type,
        theme: nodeTheme,
        autoTheme: true,
        clusterId,
        name: `${stamp.name.split('（')[0]}：${pn.suffix}`,
        merit: '',
        demerit: '',
        effects: [],
        flags: [],
        layer: '',
        direction: '',
        status: 'draft',
        memo: '',
      });
      createdIds.push(id);
    }

    for (const [ia, ib] of stamp.edges) {
      if (createdIds[ia] && createdIds[ib]) {
        this.tree.edges.push({ from: createdIds[ia], to: createdIds[ib] });
      }
    }

    this.selectedClusterId = clusterId;
    this.selectedNodeIds = new Set(createdIds);
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`クラスター「${cluster.name}」を配置しました`, 'success');
  }

  rotateCluster(clusterId, deltaDeg) {
    const members = this.tree.nodes.filter((n) => n.clusterId === clusterId);
    if (members.length === 0) return;

    this.pushUndoSnapshot();
    const cx = members.reduce((s, n) => s + n.x, 0) / members.length;
    const cy = members.reduce((s, n) => s + n.y, 0) / members.length;
    const rad = (deltaDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    for (const n of members) {
      const dx = n.x - cx;
      const dy = n.y - cy;
      n.x = Math.round((cx + dx * cos - dy * sin) * 100) / 100;
      n.y = Math.round((cy + dx * sin + dy * cos) * 100) / 100;
      if (n.autoTheme) {
        n.theme = detectThemeFromPos(n.x, n.y);
      }
    }
    this.commitStateChange({ skipUndo: true });
  }

  duplicateCluster(clusterId) {
    const origCluster = this.getClusterById(clusterId);
    if (!origCluster) return;
    const members = this.tree.nodes.filter((n) => n.clusterId === clusterId);
    if (members.length === 0) return;

    this.pushUndoSnapshot();
    const newClusterId = this._generateUniqueClusterId();
    const newCluster = {
      ...deepClone(origCluster),
      id: newClusterId,
      name: `${origCluster.name} (複製)`,
    };
    this.tree.clusters.push(newCluster);

    const offset = (this.tree.meta?.gridSize || DEFAULT_GRID_SIZE) * 1.5;
    const idMap = new Map();
    const createdIds = [];

    for (const m of members) {
      const newId = this._generateUniqueNodeId(newClusterId);
      idMap.set(m.id, newId);
      const clone = deepClone(m);
      clone.id = newId;
      clone.clusterId = newClusterId;
      clone.x = Math.round((m.x + offset) * 100) / 100;
      clone.y = Math.round((m.y + offset * 0.5) * 100) / 100;
      if (clone.autoTheme) {
        clone.theme = detectThemeFromPos(clone.x, clone.y);
      }
      this.tree.nodes.push(clone);
      createdIds.push(newId);
    }

    const extraEdges = [];
    for (const e of this.tree.edges) {
      if (idMap.has(e.from) && idMap.has(e.to)) {
        extraEdges.push({ from: idMap.get(e.from), to: idMap.get(e.to) });
      }
    }
    this.tree.edges.push(...extraEdges);

    this.selectedClusterId = newClusterId;
    this.selectedNodeIds = new Set(createdIds);
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`クラスター「${newCluster.name}」を複製しました`, 'success');
  }

  dissolveCluster(clusterId) {
    const cluster = this.getClusterById(clusterId);
    if (!cluster) return;
    this.pushUndoSnapshot();
    this.tree.nodes.forEach((n) => {
      if (n.clusterId === clusterId) n.clusterId = '';
    });
    this.tree.clusters = this.tree.clusters.filter((c) => c.id !== clusterId);
    this.selectedClusterId = null;
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`クラスター「${cluster.name}」のグループ化を解除しました`, 'info');
  }

  deleteClusterAndNodes(clusterId) {
    const cluster = this.getClusterById(clusterId);
    if (!cluster) return;
    this.pushUndoSnapshot();
    const removeIds = new Set(
      this.tree.nodes.filter((n) => n.clusterId === clusterId).map((n) => n.id)
    );
    this.tree.nodes = this.tree.nodes.filter((n) => !removeIds.has(n.id));
    this.tree.edges = this.tree.edges.filter(
      (e) => !removeIds.has(e.from) && !removeIds.has(e.to)
    );
    this.tree.clusters = this.tree.clusters.filter((c) => c.id !== clusterId);
    this.selectedClusterId = null;
    this.selectedNodeIds.clear();
    this.commitStateChange({ skipUndo: true, forceInspector: true });
    this.ui.showToast(`クラスターと所属${removeIds.size}ノードを削除しました`, 'info');
  }

  // ==========================================================
  // 座標変換・フィット・ヒットテスト
  // ==========================================================
  screenToWorld(sx, sy) {
    return {
      x: (sx - this.viewWidth / 2) / this.camera.zoom + this.camera.x,
      y: (sy - this.viewHeight / 2) / this.camera.zoom + this.camera.y,
    };
  }

  worldToScreen(wx, wy) {
    return {
      x: (wx - this.camera.x) * this.camera.zoom + this.viewWidth / 2,
      y: (wy - this.camera.y) * this.camera.zoom + this.viewHeight / 2,
    };
  }

  fitView() {
    if (this.tree.nodes.length === 0) {
      this.camera = { x: 0, y: 0, zoom: 0.85 };
      this.ui.updateZoomDisplay(this.camera.zoom);
      this.requestRender();
      return;
    }

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of this.tree.nodes) {
      const r = NODE_TYPES[n.type]?.radius || 16;
      minX = Math.min(minX, n.x - r);
      maxX = Math.max(maxX, n.x + r);
      minY = Math.min(minY, n.y - r);
      maxY = Math.max(maxY, n.y + r);
    }

    const pad = 110;
    const w = Math.max(200, maxX - minX + pad * 2);
    const h = Math.max(200, maxY - minY + pad * 2);
    const zoom = Math.max(
      0.22,
      Math.min(1.3, Math.min(this.viewWidth / w, this.viewHeight / h))
    );

    this.camera.x = (minX + maxX) / 2;
    this.camera.y = (minY + maxY) / 2;
    this.camera.zoom = zoom;
    this.ui.updateZoomDisplay(zoom);
    this.requestRender();
  }

  _hitTestNode(wx, wy) {
    // 後ろに描かれる（上層）ノードから優先判定
    for (let i = this.tree.nodes.length - 1; i >= 0; i--) {
      const n = this.tree.nodes[i];
      const r = (NODE_TYPES[n.type]?.radius || 16) + 5 / this.camera.zoom;
      if (Math.hypot(wx - n.x, wy - n.y) <= r) {
        return n;
      }
    }
    return null;
  }

  _hitTestEdge(wx, wy) {
    const threshold = 9 / this.camera.zoom;
    const nodeMap = new Map(this.tree.nodes.map((n) => [n.id, n]));
    let bestIdx = -1;
    let bestDist = threshold;

    for (let i = 0; i < this.tree.edges.length; i++) {
      const e = this.tree.edges[i];
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (!a || !b) continue;
      const d = distToSegment(wx, wy, a.x, a.y, b.x, b.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  _hitTestCluster(wx, wy) {
    if (!this.showClusters) return null;
    const pad = 42;
    for (let i = this.tree.clusters.length - 1; i >= 0; i--) {
      const cl = this.tree.clusters[i];
      const members = this.tree.nodes.filter((n) => n.clusterId === cl.id);
      if (members.length === 0) continue;
      const hull = convexHull(members.map((m) => ({ x: m.x, y: m.y })));
      if (isPointInPaddedHull(wx, wy, hull, pad)) {
        return cl;
      }
      // ラベル付近もヒット対象にする
      const minY = Math.min(...members.map((m) => m.y));
      const cx = members.reduce((s, m) => s + m.x, 0) / members.length;
      if (Math.abs(wx - cx) <= 85 && Math.abs(wy - (minY - pad - 14)) <= 16) {
        return cl;
      }
    }
    return null;
  }

  // ==========================================================
  // Canvasサイズ・ポインタ＆キーボードイベント
  // ==========================================================
  _setupResize() {
    const updateSize = () => {
      const rect = this.wrapEl.getBoundingClientRect();
      this.viewWidth = Math.max(100, rect.width);
      this.viewHeight = Math.max(100, rect.height);
      this.dpr = window.devicePixelRatio || 1;
      this.canvas.width = Math.round(this.viewWidth * this.dpr);
      this.canvas.height = Math.round(this.viewHeight * this.dpr);
      this.canvas.style.width = `${this.viewWidth}px`;
      this.canvas.style.height = `${this.viewHeight}px`;
      this.requestRender();
    };
    const ro = new ResizeObserver(updateSize);
    ro.observe(this.wrapEl);
    updateSize();
  }

  _updateCursor() {
    if (this.dragState?.kind === 'pan') {
      this.canvas.style.cursor = 'grabbing';
    } else if (this.isSpaceDown) {
      this.canvas.style.cursor = 'grab';
    } else if (this.mode === 'add' || this.mode === 'stamp') {
      this.canvas.style.cursor = 'crosshair';
    } else if (this.mode === 'connect') {
      this.canvas.style.cursor =
        this.hoveredNodeId || this.hoveredEdgeIndex >= 0 ? 'pointer' : 'crosshair';
    } else if (this.hoveredNodeId || this.hoveredClusterId) {
      this.canvas.style.cursor = 'pointer';
    } else {
      this.canvas.style.cursor = 'default';
    }
  }

  _getCanvasLocalPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  _bindCanvasEvents() {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // ホイールズーム（カーソル位置中心）
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const pt = this._getCanvasLocalPos(e);
        const before = this.screenToWorld(pt.x, pt.y);
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        this.camera.zoom = Math.max(0.18, Math.min(3.0, this.camera.zoom * factor));
        const after = this.screenToWorld(pt.x, pt.y);
        this.camera.x += before.x - after.x;
        this.camera.y += before.y - after.y;
        this.ui.updateZoomDisplay(this.camera.zoom);
        this.requestRender();
      },
      { passive: false }
    );

    this.canvas.addEventListener('mousedown', (e) => {
      const pt = this._getCanvasLocalPos(e);
      const world = this.screenToWorld(pt.x, pt.y);
      this.mouseScreen = pt;
      this.mouseWorld = world;

      // 中ボタン または Space+左クリック → パン
      if (e.button === 1 || (e.button === 0 && this.isSpaceDown)) {
        e.preventDefault();
        this.dragState = {
          kind: 'pan',
          startScreen: pt,
          startCam: { x: this.camera.x, y: this.camera.y },
        };
        this._updateCursor();
        return;
      }

      // 右クリックドラッグ（ノードからノードへ接続／解除）
      if (e.button === 2) {
        const hitNode = this._hitTestNode(world.x, world.y);
        if (hitNode) {
          this.dragState = {
            kind: 'rightConnect',
            fromId: hitNode.id,
            currWorld: world,
          };
          this.ui.updateTooltip(null, 0, 0);
          this.requestRender();
        }
        return;
      }

      if (e.button !== 0) return;

      // --- モード別の左クリック処理 ---
      if (this.mode === 'add') {
        this.addNodeAt(world.x, world.y, this.addNodeType);
        return;
      }

      if (this.mode === 'stamp') {
        this.stampClusterAt(world.x, world.y);
        return;
      }

      if (this.mode === 'connect') {
        const hitNode = this._hitTestNode(world.x, world.y);
        if (hitNode) {
          if (!this.pendingConnectNodeId) {
            this.pendingConnectNodeId = hitNode.id;
            this.requestRender();
          } else if (this.pendingConnectNodeId === hitNode.id) {
            this.pendingConnectNodeId = null;
            this.requestRender();
          } else {
            this.toggleEdge(this.pendingConnectNodeId, hitNode.id);
            this.pendingConnectNodeId = null;
          }
          return;
        }
        // エッジ直接クリックで切断
        const hitEdge = this._hitTestEdge(world.x, world.y);
        if (hitEdge >= 0) {
          const edge = this.tree.edges[hitEdge];
          this.toggleEdge(edge.from, edge.to);
          return;
        }
        this.pendingConnectNodeId = null;
        this.requestRender();
        return;
      }

      // --- 選択モード ('select') ---
      const hitNode = this._hitTestNode(world.x, world.y);
      if (hitNode) {
        let clickedMemberOfSelectedCluster = false;
        if (
          this.selectedClusterId &&
          hitNode.clusterId === this.selectedClusterId &&
          !e.shiftKey
        ) {
          // クラスター選択中ならそのまま全体ドラッグできるようにする（クリックだけなら単体選択へ切替）
          clickedMemberOfSelectedCluster = true;
        } else if (e.shiftKey) {
          this.selectedClusterId = null;
          if (this.selectedNodeIds.has(hitNode.id)) {
            this.selectedNodeIds.delete(hitNode.id);
          } else {
            this.selectedNodeIds.add(hitNode.id);
          }
          this.ui.renderInspector(true);
        } else {
          if (!this.selectedNodeIds.has(hitNode.id)) {
            this.selectedClusterId = null;
            this.selectedNodeIds.clear();
            this.selectedNodeIds.add(hitNode.id);
            this.ui.renderInspector(true);
          }
        }

        // 選択中ノードのドラッグ開始準備
        const movingNodes = this.getSelectedNodes();
        if (movingNodes.length > 0) {
          this.dragState = {
            kind: 'moveNodes',
            startWorld: world,
            startScreen: pt,
            anchorId: hitNode.id,
            origPositions: new Map(movingNodes.map((n) => [n.id, { x: n.x, y: n.y }])),
            moved: false,
            snapshotTaken: false,
            clickedMemberOfSelectedCluster,
            clickedNodeId: hitNode.id,
          };
        }
        this.requestRender();
        return;
      }

      // クラスター枠ヒット判定
      const hitCluster = this._hitTestCluster(world.x, world.y);
      if (hitCluster && !e.shiftKey) {
        this.selectCluster(hitCluster.id, false);
        const movingNodes = this.getSelectedNodes();
        if (movingNodes.length > 0) {
          this.dragState = {
            kind: 'moveNodes',
            startWorld: world,
            startScreen: pt,
            anchorId: movingNodes[0].id,
            origPositions: new Map(movingNodes.map((n) => [n.id, { x: n.x, y: n.y }])),
            moved: false,
            snapshotTaken: false,
            clickedMemberOfSelectedCluster: false,
            clickedNodeId: null,
          };
        }
        return;
      }

      // 空白ドラッグ → 矩形選択（マーキー）
      if (!e.shiftKey) {
        this.selectedNodeIds.clear();
        this.selectedClusterId = null;
      }
      this.dragState = {
        kind: 'marquee',
        startWorld: world,
        currWorld: world,
        additive: e.shiftKey,
        baseSelection: new Set(this.selectedNodeIds),
      };
      this.ui.renderInspector(true);
      this.requestRender();
    });

    window.addEventListener('mousemove', (e) => {
      const pt = this._getCanvasLocalPos(e);
      const world = this.screenToWorld(pt.x, pt.y);
      this.mouseScreen = pt;
      this.mouseWorld = world;

      if (this.dragState) {
        if (this.dragState.kind === 'pan') {
          const dx = (pt.x - this.dragState.startScreen.x) / this.camera.zoom;
          const dy = (pt.y - this.dragState.startScreen.y) / this.camera.zoom;
          this.camera.x = this.dragState.startCam.x - dx;
          this.camera.y = this.dragState.startCam.y - dy;
          this.requestRender();
          return;
        }

        if (this.dragState.kind === 'rightConnect') {
          this.dragState.currWorld = world;
          const target = this._hitTestNode(world.x, world.y);
          this.hoveredNodeId = target ? target.id : null;
          this.requestRender();
          return;
        }

        if (this.dragState.kind === 'moveNodes') {
          const distPx = Math.hypot(
            pt.x - this.dragState.startScreen.x,
            pt.y - this.dragState.startScreen.y
          );
          if (!this.dragState.moved && distPx < 4) return;

          if (!this.dragState.snapshotTaken) {
            this.pushUndoSnapshot();
            this.dragState.snapshotTaken = true;
          }
          this.dragState.moved = true;
          this.ui.updateTooltip(null, 0, 0);

          let dx = world.x - this.dragState.startWorld.x;
          let dy = world.y - this.dragState.startWorld.y;

          // スナップON時はアンカーノードがグリッド交点に合うようにオフセットを補正
          if (this.snapEnabled) {
            const anchorOrig = this.dragState.origPositions.get(this.dragState.anchorId);
            if (anchorOrig) {
              const gridSize = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
              const snapped = snapToTriGrid(anchorOrig.x + dx, anchorOrig.y + dy, gridSize);
              dx = snapped.x - anchorOrig.x;
              dy = snapped.y - anchorOrig.y;
            }
          }

          for (const [id, orig] of this.dragState.origPositions.entries()) {
            const node = this.getNodeById(id);
            if (!node) continue;
            node.x = Math.round((orig.x + dx) * 100) / 100;
            node.y = Math.round((orig.y + dy) * 100) / 100;
            if (node.autoTheme) {
              node.theme = detectThemeFromPos(node.x, node.y);
            }
          }
          this.requestRender();
          return;
        }

        if (this.dragState.kind === 'marquee') {
          this.dragState.currWorld = world;
          const minX = Math.min(this.dragState.startWorld.x, world.x);
          const maxX = Math.max(this.dragState.startWorld.x, world.x);
          const minY = Math.min(this.dragState.startWorld.y, world.y);
          const maxY = Math.max(this.dragState.startWorld.y, world.y);

          const nextSet = new Set(this.dragState.additive ? this.dragState.baseSelection : []);
          for (const n of this.tree.nodes) {
            if (n.x >= minX && n.x <= maxX && n.y >= minY && n.y <= maxY) {
              nextSet.add(n.id);
            }
          }
          this.selectedNodeIds = nextSet;
          this.selectedClusterId = null;
          this.requestRender();
          return;
        }
      }

      // 通常ホバー判定（Canvas上にカーソルがある時）
      const overCanvas =
        e.target === this.canvas &&
        pt.x >= 0 &&
        pt.y >= 0 &&
        pt.x <= this.viewWidth &&
        pt.y <= this.viewHeight;

      if (!overCanvas) {
        if (this.hoveredNodeId || this.hoveredEdgeIndex >= 0 || this.hoveredClusterId) {
          this.hoveredNodeId = null;
          this.hoveredEdgeIndex = -1;
          this.hoveredClusterId = null;
          this.ui.updateTooltip(null, 0, 0);
          this.requestRender();
        }
        return;
      }

      const hitNode = this._hitTestNode(world.x, world.y);
      const nextNodeId = hitNode ? hitNode.id : null;
      const nextEdgeIdx =
        !hitNode && this.mode === 'connect' ? this._hitTestEdge(world.x, world.y) : -1;
      const nextCluster =
        !hitNode && this.mode === 'select' ? this._hitTestCluster(world.x, world.y) : null;
      const nextClusterId = nextCluster ? nextCluster.id : null;

      const changed =
        nextNodeId !== this.hoveredNodeId ||
        nextEdgeIdx !== this.hoveredEdgeIndex ||
        nextClusterId !== this.hoveredClusterId;

      this.hoveredNodeId = nextNodeId;
      this.hoveredEdgeIndex = nextEdgeIdx;
      this.hoveredClusterId = nextClusterId;

      this._updateCursor();
      this.ui.updateTooltip(hitNode, e.clientX, e.clientY);

      if (changed || this.mode === 'stamp' || this.mode === 'add' || this.pendingConnectNodeId) {
        this.requestRender();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!this.dragState) return;
      const ds = this.dragState;
      this.dragState = null;

      if (ds.kind === 'rightConnect') {
        const pt = this._getCanvasLocalPos(e);
        const world = this.screenToWorld(pt.x, pt.y);
        const target = this._hitTestNode(world.x, world.y);
        if (target && target.id !== ds.fromId) {
          this.toggleEdge(ds.fromId, target.id);
        }
        this.requestRender();
      } else if (ds.kind === 'moveNodes') {
        if (ds.moved) {
          this.commitStateChange({ skipUndo: true, forceInspector: true });
        } else if (ds.clickedMemberOfSelectedCluster && ds.clickedNodeId) {
          // クラスター選択中に所属ノードをドラッグせずクリックした場合は単一ノード編集へ
          this.selectSingleNode(ds.clickedNodeId, false);
        }
      } else if (ds.kind === 'marquee') {
        this.ui.renderInspector(true);
        this.requestRender();
      }

      this._updateCursor();
    });
  }

  _bindKeyboardEvents() {
    const isTypingTarget = (el) => {
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !isTypingTarget(document.activeElement)) {
        if (!this.isSpaceDown) {
          this.isSpaceDown = true;
          this._updateCursor();
        }
        e.preventDefault();
        return;
      }

      if (e.key === 'Escape') {
        // モーダルが開いていれば閉じる
        const openModal = document.querySelector('.modal-backdrop:not(.hidden)');
        if (openModal) {
          openModal.classList.add('hidden');
          return;
        }
        this.pendingConnectNodeId = null;
        if (this.mode !== 'select') {
          this.setMode('select');
        } else {
          this.clearSelection();
        }
        return;
      }

      if (isTypingTarget(document.activeElement)) return;

      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (ctrl && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        this.undo();
        return;
      }
      if ((ctrl && key === 'y') || (ctrl && key === 'z' && e.shiftKey)) {
        e.preventDefault();
        this.redo();
        return;
      }
      if (ctrl && key === 'd') {
        e.preventDefault();
        this.duplicateSelected();
        return;
      }
      if (ctrl && key === 'g') {
        e.preventDefault();
        this.createClusterFromSelection();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        this.deleteSelected();
        return;
      }

      if (!ctrl) {
        if (key === '1' || key === 'v') this.setMode('select');
        else if (key === '2' || key === 'a') this.setMode('add');
        else if (key === '3' || key === 'e' && !this.selectedClusterId && this.mode !== 'stamp') {
          this.setMode('connect');
        } else if (key === '4' || key === 'c') this.setMode('stamp');
        else if (key === 'q') {
          if (this.mode === 'stamp') this.rotateStamp(-30);
          else if (this.selectedClusterId) this.rotateCluster(this.selectedClusterId, -30);
        } else if (key === 'e') {
          if (this.mode === 'stamp') this.rotateStamp(30);
          else if (this.selectedClusterId) this.rotateCluster(this.selectedClusterId, 30);
        } else if (key === 'f') {
          this.fitView();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        this.isSpaceDown = false;
        this._updateCursor();
      }
    });
  }

  // ==========================================================
  // Canvas描画パイプライン
  // ==========================================================
  requestRender() {
    if (this._renderQueued) return;
    this._renderQueued = true;
    requestAnimationFrame(() => {
      this._renderQueued = false;
      this.render();
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 暗い背景グラデーション
    const bgGrad = ctx.createRadialGradient(
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      40,
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      Math.max(this.viewWidth, this.viewHeight) * 0.85
    );
    bgGrad.addColorStop(0, '#0d1524');
    bgGrad.addColorStop(1, '#05080f');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // ワールド変換
    ctx.translate(this.viewWidth / 2, this.viewHeight / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    // 1. テーマ領域ガイド＆正三角・六角グリッド
    if (this.showGuides) {
      this._drawSectorGuides(ctx);
    }
    if (this.snapEnabled || this.showGuides) {
      this._drawTriHexGrid(ctx);
    }

    // 2. クラスター背景輪郭＆ラベル
    if (this.showClusters) {
      this._drawClusters(ctx);
    }

    // 3. エッジ（接続線）
    this._drawEdges(ctx);

    // 4. 接続プレビュー線（接続モード / 右ドラッグ）
    this._drawPendingConnection(ctx);

    // 5. ノード本体
    this._drawNodes(ctx);

    // 6. スタンプ / ノード追加プレビュー
    if (this.mode === 'stamp') {
      this._drawStampPreview(ctx);
    } else if (this.mode === 'add') {
      this._drawAddNodePreview(ctx);
    }

    // 7. 矩形選択マーキー
    if (this.dragState?.kind === 'marquee') {
      this._drawMarquee(ctx);
    }

    ctx.restore();
  }

  _drawSectorGuides(ctx) {
    const maxRadius = 1100;

    // 3テーマ領域の薄い背景扇形
    const sectors = [
      { startDeg: -90, endDeg: 30, color: 'rgba(56, 217, 255, 0.028)' }, // 12時〜4時: 機銃/回避
      { startDeg: 30, endDeg: 150, color: 'rgba(255, 118, 64, 0.028)' }, // 4時〜8時: 近接/パリィ
      { startDeg: 150, endDeg: 270, color: 'rgba(52, 211, 153, 0.028)' }, // 8時〜12時: DoT/耐久
    ];
    for (const s of sectors) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxRadius, (s.startDeg * Math.PI) / 180, (s.endDeg * Math.PI) / 180);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
    }

    // 同心ガイドリング（参考円）
    ctx.strokeStyle = 'rgba(138, 160, 191, 0.07)';
    ctx.lineWidth = 1 / this.camera.zoom;
    const gridSize = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
    for (const mult of [4, 6, 9, 12]) {
      ctx.beginPath();
      ctx.arc(0, 0, gridSize * mult, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 境界軸（12時・4時・8時）と主軸（2時・6時・10時）
    const rays = [
      { deg: -90, boundary: true, label: '12時 境界 (機銃×耐久)', color: '#5eead4' },
      { deg: -30, boundary: false, label: '2時 機銃 / 回避', color: '#38d9ff' },
      { deg: 30, boundary: true, label: '4時 境界 (機銃×近接)', color: '#fbbf24' },
      { deg: 90, boundary: false, label: '6時 近接 / パリィ', color: '#ff8a3d' },
      { deg: 150, boundary: true, label: '8時 境界 (近接×耐久)', color: '#c084fc' },
      { deg: 210, boundary: false, label: '10時 DoT / 耐久 / 回復', color: '#34d399' },
    ];

    for (const ray of rays) {
      const rad = (ray.deg * Math.PI) / 180;
      const ex = Math.cos(rad) * maxRadius;
      const ey = Math.sin(rad) * maxRadius;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = ray.boundary
        ? hexToRgba(ray.color, 0.28)
        : hexToRgba(ray.color, 0.14);
      ctx.lineWidth = (ray.boundary ? 1.5 : 1) / this.camera.zoom;
      if (ray.boundary) {
        ctx.setLineDash([8 / this.camera.zoom, 6 / this.camera.zoom]);
      }
      ctx.stroke();
      ctx.restore();

      // 方向ラベル
      const lr = 760;
      const lx = Math.cos(rad) * lr;
      const ly = Math.sin(rad) * lr;
      ctx.save();
      ctx.font = `700 ${Math.max(12, 13 / Math.sqrt(this.camera.zoom))}px "Segoe UI", "Yu Gothic UI", sans-serif`;
      ctx.fillStyle = hexToRgba(ray.color, 0.72);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ray.label, lx, ly);
      ctx.restore();
    }

    // 原点マーカー
    ctx.beginPath();
    ctx.arc(0, 0, 4 / this.camera.zoom, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(230, 240, 255, 0.35)';
    ctx.fill();
  }

  _drawTriHexGrid(ctx) {
    const gridSize = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
    const screenSpacing = gridSize * this.camera.zoom;
    if (screenSpacing < 14) return;

    const topLeft = this.screenToWorld(0, 0);
    const botRight = this.screenToWorld(this.viewWidth, this.viewHeight);
    const pad = gridSize * 2;
    const minX = topLeft.x - pad;
    const maxX = botRight.x + pad;
    const minY = topLeft.y - pad;
    const maxY = botRight.y + pad;

    const rMin = Math.floor((2 * minX) / (SQRT3 * gridSize)) - 1;
    const rMax = Math.ceil((2 * maxX) / (SQRT3 * gridSize)) + 1;

    const alpha = Math.min(0.28, (screenSpacing - 14) / 80);

    // 薄い正三角グリッド線（スナップON時は少し視認性アップ）
    ctx.save();
    ctx.strokeStyle = this.snapEnabled
      ? `rgba(110, 175, 230, ${alpha * 0.42})`
      : `rgba(110, 175, 230, ${alpha * 0.2})`;
    ctx.lineWidth = 1 / this.camera.zoom;

    // 1. 垂直線群 (x = √3/2 * r * s)
    ctx.beginPath();
    for (let r = rMin; r <= rMax; r++) {
      const x = (SQRT3 / 2) * r * gridSize;
      ctx.moveTo(x, minY);
      ctx.lineTo(x, maxY);
    }
    ctx.stroke();

    // 2. ±30°斜め線群（60°正三角格子）
    const kMin = Math.floor((-maxY - (maxX / SQRT3)) / gridSize) - 2;
    const kMax = Math.ceil((-minY - (minX / SQRT3)) / gridSize) + 2;
    const k2Min = Math.floor((-maxY + (minX / SQRT3)) / gridSize) - 2;
    const k2Max = Math.ceil((-minY + (maxX / SQRT3)) / gridSize) + 2;

    ctx.beginPath();
    for (let k = kMin; k <= kMax; k++) {
      // -y - x/√3 = k * s  => y = -x/√3 - k * s
      ctx.moveTo(minX, -minX / SQRT3 - k * gridSize);
      ctx.lineTo(maxX, -maxX / SQRT3 - k * gridSize);
    }
    for (let k = k2Min; k <= k2Max; k++) {
      // -y + x/√3 = k * s  => y = x/√3 - k * s
      ctx.moveTo(minX, minX / SQRT3 - k * gridSize);
      ctx.lineTo(maxX, maxX / SQRT3 - k * gridSize);
    }
    ctx.stroke();

    // 交点ドット
    if (this.snapEnabled && screenSpacing >= 24) {
      ctx.fillStyle = `rgba(148, 205, 255, ${alpha * 0.9})`;
      const dotR = 1.6 / this.camera.zoom;
      for (let r = rMin; r <= rMax; r++) {
        const x = (SQRT3 / 2) * r * gridSize;
        const qMin = Math.floor(-maxY / gridSize - 0.5 * r) - 1;
        const qMax = Math.ceil(-minY / gridSize - 0.5 * r) + 1;
        for (let q = qMin; q <= qMax; q++) {
          const y = (-q - 0.5 * r) * gridSize;
          if (y < minY || y > maxY) continue;
          ctx.fillRect(x - dotR, y - dotR, dotR * 2, dotR * 2);
        }
      }
    }
    ctx.restore();
  }

  _drawClusters(ctx) {
    const pad = 42;
    for (const cl of this.tree.clusters) {
      const members = this.tree.nodes.filter((n) => n.clusterId === cl.id);
      if (members.length === 0) continue;

      const isSelected = this.selectedClusterId === cl.id;
      const isHovered = this.hoveredClusterId === cl.id;
      const hull = convexHull(members.map((m) => ({ x: m.x, y: m.y })));

      ctx.save();
      tracePaddedHullPath(ctx, hull, pad);
      ctx.fillStyle = hexToRgba(cl.color, isSelected ? 0.16 : isHovered ? 0.12 : 0.075);
      ctx.fill();

      ctx.strokeStyle = hexToRgba(cl.color, isSelected ? 0.92 : isHovered ? 0.72 : 0.45);
      ctx.lineWidth = (isSelected ? 2.6 : 1.6) / this.camera.zoom;
      ctx.setLineDash(isSelected ? [] : [8 / this.camera.zoom, 5 / this.camera.zoom]);
      ctx.stroke();
      ctx.setLineDash([]);

      // クラスターラベル（上端中央）
      const minY = Math.min(...members.map((m) => m.y));
      const cx = members.reduce((s, m) => s + m.x, 0) / members.length;
      const labelY = minY - pad - 14;
      const fontSize = Math.max(11, Math.min(15, 13 / Math.sqrt(this.camera.zoom)));
      ctx.font = `700 ${fontSize}px "Segoe UI", "Yu Gothic UI", sans-serif`;
      const text = cl.name || cl.id;
      const tw = ctx.measureText(text).width;
      const pillW = tw + 18;
      const pillH = fontSize + 10;

      ctx.fillStyle = isSelected ? 'rgba(12, 24, 42, 0.96)' : 'rgba(8, 14, 24, 0.86)';
      ctx.strokeStyle = hexToRgba(cl.color, isSelected ? 0.95 : 0.6);
      ctx.lineWidth = 1.4 / this.camera.zoom;
      this._roundRect(ctx, cx - pillW / 2, labelY - pillH / 2, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cl.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, labelY + 0.5);
      ctx.restore();
    }
  }

  _drawEdges(ctx) {
    const nodeMap = new Map(this.tree.nodes.map((n) => [n.id, n]));
    for (let i = 0; i < this.tree.edges.length; i++) {
      const e = this.tree.edges[i];
      const a = nodeMap.get(e.from);
      const b = nodeMap.get(e.to);
      if (!a || !b) continue;

      const isHoveredEdge = this.mode === 'connect' && this.hoveredEdgeIndex === i;
      const isHighlighted =
        this.selectedNodeIds.has(a.id) ||
        this.selectedNodeIds.has(b.id) ||
        this.hoveredNodeId === a.id ||
        this.hoveredNodeId === b.id;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);

      if (isHoveredEdge) {
        ctx.strokeStyle = '#ff4d5a';
        ctx.lineWidth = 4.5 / this.camera.zoom;
        ctx.shadowColor = 'rgba(255, 77, 90, 0.75)';
        ctx.shadowBlur = 10;
      } else {
        const thA = getThemeInfo(a.theme, a.x, a.y);
        const thB = getThemeInfo(b.theme, b.x, b.y);
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, hexToRgba(thA.primary, isHighlighted ? 0.92 : 0.42));
        grad.addColorStop(1, hexToRgba(thB.primary, isHighlighted ? 0.92 : 0.42));
        ctx.strokeStyle = grad;
        ctx.lineWidth = isHighlighted ? 3.2 : 2.1;
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPendingConnection(ctx) {
    let fromId = null;
    let toX = this.mouseWorld.x;
    let toY = this.mouseWorld.y;

    if (this.dragState?.kind === 'rightConnect') {
      fromId = this.dragState.fromId;
      toX = this.dragState.currWorld.x;
      toY = this.dragState.currWorld.y;
    } else if (this.mode === 'connect' && this.pendingConnectNodeId) {
      fromId = this.pendingConnectNodeId;
    }

    if (!fromId) return;
    const fromNode = this.getNodeById(fromId);
    if (!fromNode) return;

    const targetNode =
      this.hoveredNodeId && this.hoveredNodeId !== fromId
        ? this.getNodeById(this.hoveredNodeId)
        : null;

    if (targetNode) {
      toX = targetNode.x;
      toY = targetNode.y;
    }

    const willDisconnect = targetNode ? this.hasEdge(fromId, targetNode.id) : false;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fromNode.x, fromNode.y);
    ctx.lineTo(toX, toY);
    ctx.strokeStyle = willDisconnect ? '#ff4d5a' : '#5cf2ff';
    ctx.lineWidth = 3 / this.camera.zoom;
    ctx.setLineDash([8 / this.camera.zoom, 5 / this.camera.zoom]);
    ctx.stroke();
    ctx.restore();
  }

  _drawNodes(ctx) {
    for (const node of this.tree.nodes) {
      this._drawSingleNode(ctx, node, 1.0);
    }
  }

  _drawSingleNode(ctx, node, alpha = 1.0) {
    const typeInfo = NODE_TYPES[node.type] || NODE_TYPES.small;
    const themeInfo = getThemeInfo(node.theme, node.x, node.y);
    const r = typeInfo.radius;
    const isSelected = this.selectedNodeIds.has(node.id);
    const isHovered = this.hoveredNodeId === node.id;
    const isPending =
      this.pendingConnectNodeId === node.id ||
      (this.dragState?.kind === 'rightConnect' && this.dragState.fromId === node.id);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(node.x, node.y);

    // 選択 / ホバー / 接続元グロー
    if (isSelected || isHovered || isPending) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
      ctx.strokeStyle = isPending
        ? '#ffe066'
        : isSelected
          ? '#ffffff'
          : hexToRgba(themeInfo.primary, 0.8);
      ctx.lineWidth = isSelected || isPending ? 2.6 : 1.8;
      if (isPending) ctx.setLineDash([5, 4]);
      ctx.shadowColor = isPending ? '#ffe066' : themeInfo.primary;
      ctx.shadowBlur = 14;
      ctx.stroke();
      ctx.restore();
    }

    // ノード形状＆枠線
    if (node.type === 'start') {
      // 六角形＋中央コア
      this._tracePolygon(ctx, 6, r, -Math.PI / 2);
      ctx.fillStyle = themeInfo.fill;
      ctx.shadowColor = themeInfo.glow;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;

      this._strokeNodeBorder(ctx, node, themeInfo, typeInfo.lineWidth, () =>
        this._tracePolygon(ctx, 6, r, -Math.PI / 2)
      );

      // 内側逆三角アイコン
      this._tracePolygon(ctx, 3, r * 0.48, Math.PI / 2);
      ctx.fillStyle = themeInfo.primary;
      ctx.fill();
    } else if (node.type === 'intro') {
      // 小さめひし形／八角
      this._tracePolygon(ctx, 8, r, Math.PI / 8);
      ctx.fillStyle = themeInfo.fill;
      ctx.fill();
      this._strokeNodeBorder(ctx, node, themeInfo, typeInfo.lineWidth, () =>
        this._tracePolygon(ctx, 8, r, Math.PI / 8)
      );
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(themeInfo.primary, 0.8);
      ctx.fill();
    } else if (node.type === 'small') {
      // 小円ノード
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = themeInfo.fill;
      ctx.fill();
      this._strokeCircleBorder(ctx, r, themeInfo, typeInfo.lineWidth);
    } else if (node.type === 'notable') {
      // 中ノード（装飾リング付き）
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
      grad.addColorStop(0, hexToRgba(themeInfo.primary, 0.34));
      grad.addColorStop(1, themeInfo.fill);
      ctx.fillStyle = grad;
      ctx.shadowColor = themeInfo.glow;
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;

      this._strokeCircleBorder(ctx, r, themeInfo, typeInfo.lineWidth);

      // 内枠リング
      ctx.beginPath();
      ctx.arc(0, 0, r - 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(themeInfo.primary, 0.5);
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 4方向アクセントノッチ
      this._tracePolygon(ctx, 4, r * 0.38, 0);
      ctx.fillStyle = hexToRgba(themeInfo.primary, 0.85);
      ctx.fill();
    } else if (node.type === 'keystone') {
      // キーストーン：特大二重枠＋放射アクセント
      // 外枠背景
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, r);
      grad.addColorStop(0, hexToRgba(themeInfo.primary, 0.45));
      grad.addColorStop(0.65, themeInfo.fill);
      grad.addColorStop(1, '#070c16');
      ctx.fillStyle = grad;
      ctx.shadowColor = themeInfo.glow;
      ctx.shadowBlur = 22;
      ctx.fill();
      ctx.shadowBlur = 0;

      // 外枠（二重枠の外側）
      this._strokeCircleBorder(ctx, r, themeInfo, 3.6);

      // 内枠（二重枠の内側）
      this._strokeCircleBorder(ctx, r - 7.5, themeInfo, 2.2);

      // 8方向ノッチ装飾
      ctx.strokeStyle = themeInfo.primary;
      ctx.lineWidth = 2;
      for (let k = 0; k < 8; k++) {
        const ang = (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (r - 6.5), Math.sin(ang) * (r - 6.5));
        ctx.lineTo(Math.cos(ang) * (r + 2), Math.sin(ang) * (r + 2));
        ctx.stroke();
      }

      // 中央ダイヤモンド紋章
      this._tracePolygon(ctx, 4, r * 0.36, 0);
      ctx.fillStyle = themeInfo.primary;
      ctx.fill();
    }

    // 効果/フラグ設定済みバッジ & デメリット警告ドット
    const hasConfiguredData =
      (node.effects && node.effects.length > 0) || (node.flags && node.flags.length > 0);
    if (hasConfiguredData) {
      ctx.beginPath();
      ctx.arc(r * 0.72, -r * 0.72, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe066';
      ctx.strokeStyle = '#060910';
      ctx.lineWidth = 1.4;
      ctx.fill();
      ctx.stroke();
    }
    if (node.demerit && node.demerit.trim()) {
      ctx.beginPath();
      ctx.arc(r * 0.72, r * 0.72, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ff4757';
      ctx.strokeStyle = '#060910';
      ctx.lineWidth = 1.4;
      ctx.fill();
      ctx.stroke();
    }

    // ラベル表示（ズーム率に応じて調整）
    if (this.camera.zoom >= 0.38 || isHovered || isSelected || node.type === 'keystone') {
      const label = node.name || node.id;
      const shortLabel = label.length > 14 ? label.slice(0, 13) + '…' : label;
      const fontSize = node.type === 'keystone' ? 12 : 10.5;
      ctx.font = `700 ${fontSize}px "Segoe UI", "Yu Gothic UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      const ly = r + 6;
      const tw = ctx.measureText(shortLabel).width;
      ctx.fillStyle = 'rgba(5, 9, 16, 0.76)';
      this._roundRect(ctx, -tw / 2 - 5, ly - 2, tw + 10, fontSize + 5, 4);
      ctx.fill();

      ctx.fillStyle = isSelected || isHovered ? '#ffffff' : '#d2e2f7';
      ctx.fillText(shortLabel, 0, ly);

      if (this.camera.zoom >= 0.75) {
        ctx.font = `600 9px "Consolas", monospace`;
        ctx.fillStyle = 'rgba(155, 178, 208, 0.82)';
        ctx.fillText(node.id, 0, ly + fontSize + 4);
      }
    }

    ctx.restore();
  }

  /**
   * 円枠線（境界軸は2色分割枠で描画）
   */
  _strokeCircleBorder(ctx, radius, themeInfo, lineWidth) {
    ctx.lineWidth = lineWidth;
    if (themeInfo.dual) {
      const [c1, c2] = themeInfo.dual;
      ctx.beginPath();
      ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2);
      ctx.strokeStyle = c1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius, Math.PI / 2, (3 * Math.PI) / 2);
      ctx.strokeStyle = c2;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = themeInfo.primary;
      ctx.stroke();
    }
  }

  /**
   * 多角形枠線（境界軸は線形グラデーション2色枠で描画）
   */
  _strokeNodeBorder(ctx, node, themeInfo, lineWidth, traceFn) {
    ctx.lineWidth = lineWidth;
    traceFn();
    if (themeInfo.dual) {
      const r = NODE_TYPES[node.type]?.radius || 16;
      const grad = ctx.createLinearGradient(-r, 0, r, 0);
      grad.addColorStop(0, themeInfo.dual[1]);
      grad.addColorStop(0.5, themeInfo.dual[1]);
      grad.addColorStop(0.5, themeInfo.dual[0]);
      grad.addColorStop(1, themeInfo.dual[0]);
      ctx.strokeStyle = grad;
    } else {
      ctx.strokeStyle = themeInfo.primary;
    }
    ctx.stroke();
  }

  _tracePolygon(ctx, sides, radius, startAngle = 0) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const ang = startAngle + (i * Math.PI * 2) / sides;
      const x = Math.cos(ang) * radius;
      const y = Math.sin(ang) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  _drawAddNodePreview(ctx) {
    const gridSize = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
    const pos = this.snapEnabled
      ? snapToTriGrid(this.mouseWorld.x, this.mouseWorld.y, gridSize)
      : this.mouseWorld;
    const ghost = {
      id: 'NEW',
      x: pos.x,
      y: pos.y,
      type: this.addNodeType,
      theme: detectThemeFromPos(pos.x, pos.y),
      name: NODE_TYPES[this.addNodeType]?.label || '',
      effects: [],
      flags: [],
      demerit: '',
    };
    this._drawSingleNode(ctx, ghost, 0.55);
  }

  _drawStampPreview(ctx) {
    const stamp =
      CLUSTER_STAMPS.find((s) => s.id === this.activeStampId) || CLUSTER_STAMPS[0];
    const gridSize = this.tree.meta?.gridSize || DEFAULT_GRID_SIZE;
    const center = this.snapEnabled
      ? snapToTriGrid(this.mouseWorld.x, this.mouseWorld.y, gridSize)
      : this.mouseWorld;

    const previewNodes = buildStampPreviewNodes(
      stamp,
      center.x,
      center.y,
      this.stampRotation
    );
    const theme = detectThemeFromPos(center.x, center.y);
    const themeInfo = THEMES[theme] || THEMES.gun_dodge;

    ctx.save();
    ctx.globalAlpha = 0.6;

    // プレビュークラスター外枠
    const hull = convexHull(previewNodes.map((n) => ({ x: n.x, y: n.y })));
    tracePaddedHullPath(ctx, hull, 38);
    ctx.fillStyle = hexToRgba(themeInfo.primary, 0.12);
    ctx.fill();
    ctx.strokeStyle = themeInfo.primary;
    ctx.lineWidth = 1.8 / this.camera.zoom;
    ctx.setLineDash([6 / this.camera.zoom, 4 / this.camera.zoom]);
    ctx.stroke();
    ctx.setLineDash([]);

    // プレビューエッジ
    ctx.strokeStyle = hexToRgba(themeInfo.primary, 0.8);
    ctx.lineWidth = 2.4;
    for (const [ia, ib] of stamp.edges) {
      const a = previewNodes[ia];
      const b = previewNodes[ib];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    // プレビューノード
    for (const pn of previewNodes) {
      this._drawSingleNode(
        ctx,
        {
          id: '',
          x: pn.x,
          y: pn.y,
          type: pn.type,
          theme: detectThemeFromPos(pn.x, pn.y),
          name: pn.suffix,
          effects: [],
          flags: [],
          demerit: '',
        },
        0.65
      );
    }
  }

  _drawMarquee(ctx) {
    const { startWorld, currWorld } = this.dragState;
    const x = Math.min(startWorld.x, currWorld.x);
    const y = Math.min(startWorld.y, currWorld.y);
    const w = Math.abs(currWorld.x - startWorld.x);
    const h = Math.abs(currWorld.y - startWorld.y);

    ctx.save();
    ctx.fillStyle = 'rgba(56, 217, 255, 0.14)';
    ctx.strokeStyle = '#5cf2ff';
    ctx.lineWidth = 1.5 / this.camera.zoom;
    ctx.setLineDash([6 / this.camera.zoom, 4 / this.camera.zoom]);
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
}

// エディタ起動
window.addEventListener('DOMContentLoaded', () => {
  window.__skillTreeEditor = new SkillTreeEditorApp();
});
