// ============================================================
// 右サイドバー（インスペクタ）・効果ビルダー・ツールバー・モーダル・ツールチップUI
// ============================================================

import {
  NODE_TYPES,
  THEMES,
  PARAM_CATEGORIES,
  PARAM_MAP,
  SUGGESTED_FLAGS,
  CLUSTER_STAMPS,
  getThemeInfo,
  detectThemeFromPos,
  applyCSVToNodes,
  normalizeTreeData,
} from './treeTemplates.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatEffectLine(eff) {
  const info = PARAM_MAP[eff.param];
  const label = info ? info.label : eff.param;
  const num = Number(eff.value);
  const sign = num > 0 ? '+' : '';
  const unit = eff.op === 'mul' ? '%' : '';
  return {
    param: eff.param,
    label,
    valueText: `${sign}${num}${unit}`,
    isNegative: num < 0,
  };
}

export class EditorUI {
  constructor(app) {
    this.app = app;
    this.inspectorEl = document.getElementById('inspector-body');
    this.inspectorTitleEl = document.getElementById('inspector-title');
    this.tooltipEl = document.getElementById('node-tooltip');
    this.toastEl = document.getElementById('toast-container');
    this.saveStatusEl = document.getElementById('save-status');
    this.zoomBadgeEl = document.getElementById('zoom-badge');
    this.modeHintEl = document.getElementById('mode-hint');

    this._lastInspectorKey = '';
    this._bindToolbar();
    this._bindModals();
  }

  // ==========================================================
  // トースト通知 & 保存ステータス
  // ==========================================================
  showToast(message, type = 'info') {
    if (!this.toastEl) return;
    const item = document.createElement('div');
    item.className = `toast toast-${type}`;
    item.textContent = message;
    this.toastEl.appendChild(item);
    requestAnimationFrame(() => item.classList.add('show'));
    setTimeout(() => {
      item.classList.remove('show');
      setTimeout(() => item.remove(), 260);
    }, 2600);
  }

  updateSaveStatus(date = new Date()) {
    if (!this.saveStatusEl) return;
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    this.saveStatusEl.textContent = `自動保存済 ${hh}:${mm}:${ss}`;
  }

  updateZoomDisplay(zoom) {
    if (this.zoomBadgeEl) {
      this.zoomBadgeEl.textContent = `${Math.round(zoom * 100)}%`;
    }
  }

  // ==========================================================
  // 上部ツールバー連携
  // ==========================================================
  _bindToolbar() {
    // モード切替
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.setMode(btn.dataset.mode);
      });
    });

    // ノード追加時の種別セレクト
    const addTypeSelect = document.getElementById('add-node-type');
    if (addTypeSelect) {
      addTypeSelect.innerHTML = Object.values(NODE_TYPES)
        .map((t) => `<option value="${t.key}">${t.label} (${t.badge})</option>`)
        .join('');
      addTypeSelect.value = this.app.addNodeType;
      addTypeSelect.addEventListener('change', () => {
        this.app.addNodeType = addTypeSelect.value;
        this.app.requestRender();
      });
    }

    // クラスタースタンプ雛形セレクト
    const stampSelect = document.getElementById('stamp-template-select');
    if (stampSelect) {
      stampSelect.innerHTML = CLUSTER_STAMPS.map(
        (s) => `<option value="${s.id}">${s.name}</option>`
      ).join('');
      stampSelect.value = this.app.activeStampId;
      stampSelect.addEventListener('change', () => {
        this.app.activeStampId = stampSelect.value;
        this.app.requestRender();
      });
    }

    const btnRotateStamp = document.getElementById('btn-rotate-stamp');
    if (btnRotateStamp) {
      btnRotateStamp.addEventListener('click', () => {
        this.app.rotateStamp(30);
      });
    }

    // スナップON/OFF
    const btnSnap = document.getElementById('btn-toggle-snap');
    if (btnSnap) {
      btnSnap.addEventListener('click', () => {
        this.app.snapEnabled = !this.app.snapEnabled;
        this.syncToolbar();
        this.app.requestRender();
      });
    }

    // クラスター背景表示ON/OFF
    const btnClusters = document.getElementById('btn-toggle-clusters');
    if (btnClusters) {
      btnClusters.addEventListener('click', () => {
        this.app.showClusters = !this.app.showClusters;
        this.syncToolbar();
        this.app.requestRender();
      });
    }

    // ガイド表示ON/OFF
    const btnGuides = document.getElementById('btn-toggle-guides');
    if (btnGuides) {
      btnGuides.addEventListener('click', () => {
        this.app.showGuides = !this.app.showGuides;
        this.syncToolbar();
        this.app.requestRender();
      });
    }

    // Undo / Redo
    document.getElementById('btn-undo')?.addEventListener('click', () => this.app.undo());
    document.getElementById('btn-redo')?.addEventListener('click', () => this.app.redo());

    // 視点フィット
    document.getElementById('btn-fit-view')?.addEventListener('click', () => this.app.fitView());

    // モーダル起動ボタン
    document.getElementById('btn-open-template')?.addEventListener('click', () => {
      this._openModal('modal-template');
    });
    document.getElementById('btn-open-json')?.addEventListener('click', () => {
      this._prepareJsonModal();
      this._openModal('modal-json');
    });
    document.getElementById('btn-open-csv')?.addEventListener('click', () => {
      this._openModal('modal-csv');
    });
  }

  syncToolbar() {
    const mode = this.app.mode;
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    const addBar = document.getElementById('subbar-add');
    const stampBar = document.getElementById('subbar-stamp');
    if (addBar) addBar.classList.toggle('hidden', mode !== 'add');
    if (stampBar) stampBar.classList.toggle('hidden', mode !== 'stamp');

    const btnSnap = document.getElementById('btn-toggle-snap');
    if (btnSnap) {
      btnSnap.classList.toggle('active', this.app.snapEnabled);
      btnSnap.textContent = this.app.snapEnabled ? 'スナップ: ON' : 'スナップ: OFF';
    }

    const btnClusters = document.getElementById('btn-toggle-clusters');
    if (btnClusters) {
      btnClusters.classList.toggle('active', this.app.showClusters);
    }

    const btnGuides = document.getElementById('btn-toggle-guides');
    if (btnGuides) {
      btnGuides.classList.toggle('active', this.app.showGuides);
    }

    const btnUndo = document.getElementById('btn-undo');
    const btnRedo = document.getElementById('btn-redo');
    if (btnUndo) btnUndo.disabled = this.app.undoStack.length === 0;
    if (btnRedo) btnRedo.disabled = this.app.redoStack.length === 0;

    const stampRotBadge = document.getElementById('stamp-rot-badge');
    if (stampRotBadge) {
      stampRotBadge.textContent = `${this.app.stampRotation}°`;
    }

    if (this.modeHintEl) {
      const hints = {
        select:
          'クリック:選択 / Shift+クリック・矩形ドラッグ:複数選択 / ノード右ドラッグ:線をつなぐ・切る / Space+ドラッグ・中ドラッグ:パン / ホイール:ズーム',
        add: 'Canvasをクリックしてノードを追加（右ドラッグでエッジ接続・解除も可）',
        connect:
          '2つのノードを順にクリックで接続/解除 / 既存の線をクリックで切断 / 右ドラッグでも接続可',
        stamp:
          'Canvasをクリックしてクラスター雛形をスタンプ配置 / Q・Eキーまたは回転ボタンで角度調整',
      };
      this.modeHintEl.textContent = hints[mode] || '';
    }
  }

  // ==========================================================
  // モーダル制御（テンプレート生成 / JSON / CSV）
  // ==========================================================
  _openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  _closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
  }

  _bindModals() {
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => this._closeAllModals());
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) this._closeAllModals();
      });
    });

    // --- テンプレート生成モーダル ---
    document.getElementById('btn-confirm-template')?.addEventListener('click', () => {
      const introCount = Number(document.getElementById('tpl-intro-count')?.value) || 2;
      const gridSize = Number(document.getElementById('tpl-grid-size')?.value) || 64;
      this.app.generateTemplate({ introCount, gridSize });
      this._closeAllModals();
      this.showToast(`基本骨格を生成しました（導入${introCount}ノード×3経路）`, 'success');
    });

    // --- JSONモーダル ---
    document.getElementById('btn-json-download')?.addEventListener('click', () => {
      const jsonStr = this.app.exportJSONString();
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'skillTree.json';
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('skillTree.json をダウンロードしました', 'success');
    });

    document.getElementById('btn-json-copy')?.addEventListener('click', async () => {
      const jsonStr = this.app.exportJSONString();
      try {
        await navigator.clipboard.writeText(jsonStr);
        this.showToast('JSONをクリップボードにコピーしました', 'success');
      } catch {
        const ta = document.getElementById('json-textarea');
        if (ta) {
          ta.value = jsonStr;
          ta.select();
          document.execCommand('copy');
          this.showToast('JSONをクリップボードにコピーしました', 'success');
        }
      }
    });

    const jsonFileInput = document.getElementById('json-file-input');
    document.getElementById('btn-json-upload')?.addEventListener('click', () => {
      jsonFileInput?.click();
    });
    jsonFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        this._importJsonText(text);
      } catch (err) {
        this.showToast(`JSON読み込みエラー: ${err.message}`, 'error');
      } finally {
        jsonFileInput.value = '';
      }
    });

    document.getElementById('btn-json-apply-text')?.addEventListener('click', () => {
      const ta = document.getElementById('json-textarea');
      if (!ta || !ta.value.trim()) {
        this.showToast('JSONテキストが空です', 'error');
        return;
      }
      this._importJsonText(ta.value);
    });

    document.getElementById('btn-json-reload-default')?.addEventListener('click', async () => {
      const ok = await this.app.loadDefaultJsonFile(true);
      if (ok) {
        this._closeAllModals();
        this.showToast('src/data/skillTree.json を再読込しました', 'success');
      } else {
        this.showToast('初期JSONファイルの読込に失敗しました', 'error');
      }
    });

    // --- CSVインポートモーダル ---
    const csvFileInput = document.getElementById('csv-file-input');
    document.getElementById('btn-csv-upload')?.addEventListener('click', () => {
      csvFileInput?.click();
    });
    csvFileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const ta = document.getElementById('csv-textarea');
        if (ta) ta.value = text;
        this.showToast(`${file.name} を読み込みました。「反映を実行」を押してください`, 'info');
      } catch (err) {
        this.showToast(`CSV読み込みエラー: ${err.message}`, 'error');
      } finally {
        csvFileInput.value = '';
      }
    });

    document.getElementById('btn-csv-apply')?.addEventListener('click', () => {
      const ta = document.getElementById('csv-textarea');
      const resultEl = document.getElementById('csv-result-box');
      if (!ta || !ta.value.trim()) {
        this.showToast('CSVテキストを入力またはファイル選択してください', 'error');
        return;
      }
      const updateTypeAndTheme = Boolean(
        document.getElementById('csv-opt-type-theme')?.checked
      );
      const parseNumericEffects = Boolean(
        document.getElementById('csv-opt-parse-effects')?.checked
      );

      this.app.pushUndoSnapshot();
      const res = applyCSVToNodes(ta.value, this.app.tree.nodes, {
        updateTypeAndTheme,
        parseNumericEffects,
      });

      if (!res.ok) {
        this.app.undoStack.pop();
        if (resultEl) {
          resultEl.className = 'csv-result error';
          resultEl.textContent = res.error;
        }
        this.showToast(res.error, 'error');
        return;
      }

      if (res.matched.length === 0) {
        this.app.undoStack.pop();
      } else {
        this.app.commitStateChange({ skipUndo: true });
      }

      if (resultEl) {
        resultEl.className = 'csv-result success';
        const unmatchedPreview =
          res.unmatched.length > 0
            ? ` / 未一致ID (${res.unmatched.length}件): ${res.unmatched.slice(0, 8).join(', ')}${res.unmatched.length > 8 ? '…' : ''}`
            : '';
        resultEl.textContent = `一致・反映: ${res.matched.length}件 / CSV総行数: ${res.totalRows}件${unmatchedPreview}`;
      }
      this.showToast(`CSVから ${res.matched.length} ノードを更新しました`, 'success');
    });
  }

  _prepareJsonModal() {
    const ta = document.getElementById('json-textarea');
    if (ta) {
      ta.value = this.app.exportJSONString();
    }
  }

  _importJsonText(text) {
    try {
      const parsed = JSON.parse(text);
      const normalized = normalizeTreeData(parsed);
      this.app.replaceTree(normalized);
      this._closeAllModals();
      this.showToast(
        `JSONを読み込みました（ノード ${normalized.nodes.length} / エッジ ${normalized.edges.length}）`,
        'success'
      );
    } catch (err) {
      this.showToast(`JSON形式エラー: ${err.message}`, 'error');
    }
  }

  // ==========================================================
  // 右サイドバー（インスペクタ）描画
  // ==========================================================
  renderInspector(force = false) {
    const selectedNodes = this.app.getSelectedNodes();
    const selectedCluster = this.app.getSelectedCluster();

    // 同じ対象を編集中にタイピングのフォーカスを奪わないためのキー判定
    const key = selectedCluster
      ? `cluster:${selectedCluster.id}:${this.app.tree.nodes.filter((n) => n.clusterId === selectedCluster.id).length}`
      : selectedNodes.length === 1
        ? `node:${selectedNodes[0].id}:${selectedNodes[0].effects.length}:${selectedNodes[0].flags.length}:${selectedNodes[0].clusterId}:${this.app.getConnectedNodeIds(selectedNodes[0].id).length}`
        : selectedNodes.length > 1
          ? `multi:${selectedNodes.map((n) => n.id).sort().join(',')}`
          : `summary:${this.app.tree.nodes.length}:${this.app.tree.edges.length}:${this.app.tree.clusters.length}`;

    if (!force && key === this._lastInspectorKey) {
      return;
    }
    this._lastInspectorKey = key;

    if (selectedCluster) {
      this._renderClusterInspector(selectedCluster);
    } else if (selectedNodes.length === 1) {
      this._renderNodeInspector(selectedNodes[0]);
    } else if (selectedNodes.length > 1) {
      this._renderMultiNodeInspector(selectedNodes);
    } else {
      this._renderSummaryInspector();
    }
  }

  // --- 何も選択していない時：ツリー概要＆クラスター一覧 ---
  _renderSummaryInspector() {
    this.inspectorTitleEl.textContent = 'ツリー概要 / インスペクタ';
    const { nodes, edges, clusters } = this.app.tree;
    const counts = { start: 0, intro: 0, small: 0, notable: 0, keystone: 0 };
    nodes.forEach((n) => {
      if (counts[n.type] !== undefined) counts[n.type]++;
    });

    const clusterListHtml =
      clusters.length === 0
        ? `<div class="empty-note">クラスターはまだありません。複数ノードを選択して「クラスター化」するか、上部ツールバーの「クラスター配置」で雛形をスタンプできます。</div>`
        : clusters
            .map((c) => {
              const memberCount = nodes.filter((n) => n.clusterId === c.id).length;
              return `
                <button type="button" class="list-chip-btn" data-select-cluster="${esc(c.id)}">
                  <span class="color-dot" style="background:${esc(c.color)}"></span>
                  <span class="list-chip-name">${esc(c.name)}</span>
                  <span class="list-chip-meta">${memberCount}ノード</span>
                </button>
              `;
            })
            .join('');

    this.inspectorEl.innerHTML = `
      <div class="insp-section">
        <div class="insp-section-title">TREE STATS // 構成サマリー</div>
        <div class="stats-grid">
          <div class="stat-box"><span class="stat-num">${nodes.length}</span><span class="stat-lbl">総ノード</span></div>
          <div class="stat-box"><span class="stat-num">${edges.length}</span><span class="stat-lbl">接続エッジ</span></div>
          <div class="stat-box"><span class="stat-num">${clusters.length}</span><span class="stat-lbl">クラスター</span></div>
        </div>
        <div class="type-counts-row">
          <span>START: <b>${counts.start}</b></span>
          <span>INTRO: <b>${counts.intro}</b></span>
          <span>SMALL: <b>${counts.small}</b></span>
          <span>NOTABLE: <b>${counts.notable}</b></span>
          <span>KEYSTONE: <b>${counts.keystone}</b></span>
        </div>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">CLUSTERS // クラスター一覧</div>
        <div class="list-stack">${clusterListHtml}</div>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">SHORTCUTS // ショートカット</div>
        <div class="shortcut-list">
          <div><kbd>1</kbd> 選択 / <kbd>2</kbd> ノード追加 / <kbd>3</kbd> 線つなぎ / <kbd>4</kbd> クラスター配置</div>
          <div><kbd>右ドラッグ</kbd> ノード間の線を接続/解除</div>
          <div><kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Y</kbd> Undo / Redo</div>
          <div><kbd>Ctrl+D</kbd> 複製 / <kbd>Ctrl+G</kbd> クラスター化 / <kbd>Del</kbd> 削除</div>
          <div><kbd>Space+ドラッグ</kbd> / <kbd>中ドラッグ</kbd> パン移動</div>
          <div><kbd>Q</kbd> / <kbd>E</kbd> クラスター・スタンプ回転</div>
        </div>
      </div>
    `;

    this.inspectorEl.querySelectorAll('[data-select-cluster]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.selectCluster(btn.dataset.selectCluster, true);
      });
    });
  }

  // --- 単一ノード編集インスペクタ ---
  _renderNodeInspector(node) {
    const typeInfo = NODE_TYPES[node.type] || NODE_TYPES.small;
    const themeInfo = getThemeInfo(node.theme, node.x, node.y);
    this.inspectorTitleEl.innerHTML = `ノード編集 <span class="title-badge" style="border-color:${themeInfo.primary};color:${themeInfo.primary}">${typeInfo.badge}</span>`;

    const clusterOptions = [
      `<option value="">（なし）</option>`,
      ...this.app.tree.clusters.map(
        (c) =>
          `<option value="${esc(c.id)}" ${node.clusterId === c.id ? 'selected' : ''}>${esc(c.name)} (${esc(c.id)})</option>`
      ),
    ].join('');

    const typeOptions = Object.values(NODE_TYPES)
      .map(
        (t) =>
          `<option value="${t.key}" ${node.type === t.key ? 'selected' : ''}>${t.label} (${t.badge})</option>`
      )
      .join('');

    const themeOptions = Object.values(THEMES)
      .map(
        (th) =>
          `<option value="${th.key}" ${node.theme === th.key ? 'selected' : ''}>${th.label}</option>`
      )
      .join('');

    // 数値効果ビルダー行
    const effectRowsHtml =
      node.effects.length === 0
        ? `<div class="empty-note">効果はまだ登録されていません。「＋効果を追加」からパラメータを登録できます。</div>`
        : node.effects
            .map((eff, idx) => {
              const optGroups = PARAM_CATEGORIES.map(
                (cat) => `
                  <optgroup label="${esc(cat.group)}">
                    ${cat.params
                      .map(
                        (p) =>
                          `<option value="${esc(p.key)}" ${eff.param === p.key ? 'selected' : ''}>${esc(p.key)} (${esc(p.label)})</option>`
                      )
                      .join('')}
                  </optgroup>
                `
              ).join('');
              return `
                <div class="effect-row" data-eff-idx="${idx}">
                  <select class="eff-param">${optGroups}</select>
                  <select class="eff-op">
                    <option value="add" ${eff.op === 'add' ? 'selected' : ''}>+</option>
                    <option value="mul" ${eff.op === 'mul' ? 'selected' : ''}>%</option>
                  </select>
                  <input type="number" step="any" class="eff-val" value="${esc(eff.value)}" />
                  <button type="button" class="icon-btn danger eff-del" title="削除">×</button>
                </div>
              `;
            })
            .join('');

    // 特殊フラグタグ
    const flagsHtml =
      node.flags.length === 0
        ? `<span class="empty-inline">フラグなし</span>`
        : node.flags
            .map(
              (f) => `
                <span class="flag-tag">
                  <span>${esc(f)}</span>
                  <button type="button" class="flag-remove" data-remove-flag="${esc(f)}">×</button>
                </span>
              `
            )
            .join('');

    const suggestedHtml = SUGGESTED_FLAGS.filter((f) => !node.flags.includes(f))
      .map(
        (f) =>
          `<button type="button" class="suggest-chip" data-add-flag="${esc(f)}">+ ${esc(f)}</button>`
      )
      .join('');

    // 接続先ノード一覧
    const connectedIds = this.app.getConnectedNodeIds(node.id);
    const connectedHtml =
      connectedIds.length === 0
        ? `<div class="empty-note">接続先なし（右ドラッグまたは接続モードで繋げます）</div>`
        : connectedIds
            .map((cid) => {
              const cn = this.app.getNodeById(cid);
              return `
                <div class="conn-row">
                  <button type="button" class="conn-jump" data-jump-node="${esc(cid)}">
                    <b>${esc(cid)}</b> ${esc(cn?.name || '')}
                  </button>
                  <button type="button" class="icon-btn danger" data-disconnect-node="${esc(cid)}" title="接続解除">×</button>
                </div>
              `;
            })
            .join('');

    this.inspectorEl.innerHTML = `
      <div class="insp-actions-top">
        <button type="button" class="btn-sm" id="btn-node-dup">複製</button>
        <button type="button" class="btn-sm danger" id="btn-node-del">削除</button>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">BASIC INFO // 基本情報</div>

        <div class="field-row-2">
          <label class="field">
            <span>ID</span>
            <input type="text" id="inp-node-id" value="${esc(node.id)}" />
          </label>
          <label class="field">
            <span>座標 (X, Y)</span>
            <div class="xy-inputs">
              <input type="number" step="1" id="inp-node-x" value="${Math.round(node.x)}" />
              <input type="number" step="1" id="inp-node-y" value="${Math.round(node.y)}" />
            </div>
          </label>
        </div>

        <label class="field">
          <span>スキル名</span>
          <input type="text" id="inp-node-name" value="${esc(node.name)}" placeholder="例: 高速連射モジュール" />
        </label>

        <div class="field-row-2">
          <label class="field">
            <span>ノード種別</span>
            <select id="inp-node-type">${typeOptions}</select>
          </label>
          <label class="field">
            <span>テーマ領域</span>
            <select id="inp-node-theme">${themeOptions}</select>
          </label>
        </div>

        <label class="checkbox-row">
          <input type="checkbox" id="inp-node-autotheme" ${node.autoTheme ? 'checked' : ''} />
          <span>座標移動時にテーマ領域を自動配色する</span>
        </label>

        <div class="field">
          <span>所属クラスター</span>
          <div class="inline-control">
            <select id="inp-node-cluster">${clusterOptions}</select>
            ${node.clusterId ? `<button type="button" class="btn-sm" id="btn-goto-cluster">編集</button>` : ''}
          </div>
        </div>

        <label class="field">
          <span>メリット説明文</span>
          <textarea id="inp-node-merit" rows="2" placeholder="スキルの効果・メリットを記述">${esc(node.merit)}</textarea>
        </label>

        <label class="field">
          <span>デメリット説明文</span>
          <textarea id="inp-node-demerit" rows="2" placeholder="キーストーン等の代償・デメリットがあれば記述">${esc(node.demerit)}</textarea>
        </label>
      </div>

      <div class="insp-section">
        <div class="insp-section-header">
          <div class="insp-section-title">NUMERIC EFFECTS // 数値効果ビルダー</div>
          <button type="button" class="btn-sm accent" id="btn-add-effect">＋効果を追加</button>
        </div>
        <div class="effects-list" id="effects-list">${effectRowsHtml}</div>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">SPECIAL FLAGS // 特殊フラグ（キーストーン用）</div>
        <div class="flags-wrap">${flagsHtml}</div>
        <div class="inline-control" style="margin-top:6px;">
          <input type="text" id="inp-new-flag" placeholder="例: no_normal_block, dodge_burst" />
          <button type="button" class="btn-sm accent" id="btn-add-flag">追加</button>
        </div>
        ${suggestedHtml ? `<div class="suggest-wrap">${suggestedHtml}</div>` : ''}
      </div>

      <div class="insp-section">
        <div class="insp-section-title">CONNECTIONS // 接続先 (${connectedIds.length})</div>
        <div class="conn-list">${connectedHtml}</div>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">META &amp; MEMO // 管理メモ・CSV項目</div>
        <div class="field-row-3">
          <label class="field">
            <span>層区分</span>
            <input type="text" id="inp-node-layer" value="${esc(node.layer)}" placeholder="第1層" />
          </label>
          <label class="field">
            <span>方向</span>
            <input type="text" id="inp-node-dir" value="${esc(node.direction)}" placeholder="2時" />
          </label>
          <label class="field">
            <span>ステータス</span>
            <input type="text" id="inp-node-status" value="${esc(node.status)}" placeholder="draft" />
          </label>
        </div>
        ${
          node.paramPlan
            ? `<div class="param-plan-box"><b>CSVパラメータ案:</b> ${esc(node.paramPlan)}</div>`
            : ''
        }
        <label class="field">
          <span>備考メモ</span>
          <textarea id="inp-node-memo" rows="2" placeholder="設計意図・調整メモなど">${esc(node.memo)}</textarea>
        </label>
      </div>
    `;

    // --- イベントバインド ---
    let editSnapshotTaken = false;
    const ensureTextUndo = () => {
      if (!editSnapshotTaken) {
        this.app.pushUndoSnapshot();
        editSnapshotTaken = true;
      }
    };

    const bindText = (elId, prop) => {
      const el = document.getElementById(elId);
      if (!el) return;
      el.addEventListener('focus', () => {
        editSnapshotTaken = false;
      });
      el.addEventListener('input', () => {
        ensureTextUndo();
        node[prop] = el.value;
        this.app.markDirtyWithoutInspector();
      });
    };

    bindText('inp-node-name', 'name');
    bindText('inp-node-merit', 'merit');
    bindText('inp-node-demerit', 'demerit');
    bindText('inp-node-layer', 'layer');
    bindText('inp-node-dir', 'direction');
    bindText('inp-node-status', 'status');
    bindText('inp-node-memo', 'memo');

    // ID変更（一意性チェック＆エッジ更新）
    const idInput = document.getElementById('inp-node-id');
    idInput?.addEventListener('change', () => {
      const nextId = idInput.value.trim();
      if (!nextId || nextId === node.id) {
        idInput.value = node.id;
        return;
      }
      if (!this.app.renameNodeId(node.id, nextId)) {
        this.showToast(`ID「${nextId}」は既に使用されています`, 'error');
        idInput.value = node.id;
      } else {
        this.showToast(`IDを ${nextId} に変更しました`, 'info');
      }
    });

    // 座標編集
    const bindCoord = (elId, axis) => {
      const el = document.getElementById(elId);
      el?.addEventListener('change', () => {
        const val = Number(el.value);
        if (!Number.isFinite(val)) return;
        this.app.pushUndoSnapshot();
        node[axis] = val;
        if (node.autoTheme) {
          node.theme = detectThemeFromPos(node.x, node.y);
        }
        this.app.commitStateChange({ skipUndo: true });
      });
    };
    bindCoord('inp-node-x', 'x');
    bindCoord('inp-node-y', 'y');

    // 種別・テーマ・自動配色・クラスター
    document.getElementById('inp-node-type')?.addEventListener('change', (e) => {
      this.app.pushUndoSnapshot();
      node.type = e.target.value;
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
    });

    document.getElementById('inp-node-theme')?.addEventListener('change', (e) => {
      this.app.pushUndoSnapshot();
      node.theme = e.target.value;
      node.autoTheme = false;
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
    });

    document.getElementById('inp-node-autotheme')?.addEventListener('change', (e) => {
      this.app.pushUndoSnapshot();
      node.autoTheme = e.target.checked;
      if (node.autoTheme) {
        node.theme = detectThemeFromPos(node.x, node.y);
      }
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
    });

    document.getElementById('inp-node-cluster')?.addEventListener('change', (e) => {
      this.app.pushUndoSnapshot();
      node.clusterId = e.target.value;
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
    });

    document.getElementById('btn-goto-cluster')?.addEventListener('click', () => {
      if (node.clusterId) this.app.selectCluster(node.clusterId, false);
    });

    // 複製・削除
    document.getElementById('btn-node-dup')?.addEventListener('click', () => {
      this.app.duplicateSelected();
    });
    document.getElementById('btn-node-del')?.addEventListener('click', () => {
      this.app.deleteSelected();
    });

    // 数値効果ビルダー
    document.getElementById('btn-add-effect')?.addEventListener('click', () => {
      this.app.pushUndoSnapshot();
      node.effects.push({ param: 'meleeDamage', op: 'mul', value: 10 });
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
    });

    this.inspectorEl.querySelectorAll('.effect-row').forEach((row) => {
      const idx = Number(row.dataset.effIdx);
      const eff = node.effects[idx];
      if (!eff) return;

      row.querySelector('.eff-param')?.addEventListener('change', (e) => {
        this.app.pushUndoSnapshot();
        eff.param = e.target.value;
        this.app.commitStateChange({ skipUndo: true });
      });
      row.querySelector('.eff-op')?.addEventListener('change', (e) => {
        this.app.pushUndoSnapshot();
        eff.op = e.target.value;
        this.app.commitStateChange({ skipUndo: true });
      });
      const valInput = row.querySelector('.eff-val');
      valInput?.addEventListener('focus', () => {
        editSnapshotTaken = false;
      });
      valInput?.addEventListener('input', () => {
        ensureTextUndo();
        eff.value = Number(valInput.value) || 0;
        this.app.markDirtyWithoutInspector();
      });
      row.querySelector('.eff-del')?.addEventListener('click', () => {
        this.app.pushUndoSnapshot();
        node.effects.splice(idx, 1);
        this.app.commitStateChange({ skipUndo: true, forceInspector: true });
      });
    });

    // 特殊フラグ追加・削除
    const addFlag = (raw) => {
      const flag = raw.trim();
      if (!flag) return;
      if (node.flags.includes(flag)) return;
      this.app.pushUndoSnapshot();
      node.flags.push(flag);
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
    };

    const flagInput = document.getElementById('inp-new-flag');
    document.getElementById('btn-add-flag')?.addEventListener('click', () => {
      if (flagInput) {
        addFlag(flagInput.value);
      }
    });
    flagInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addFlag(flagInput.value);
      }
    });

    this.inspectorEl.querySelectorAll('[data-remove-flag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.removeFlag;
        this.app.pushUndoSnapshot();
        node.flags = node.flags.filter((f) => f !== target);
        this.app.commitStateChange({ skipUndo: true, forceInspector: true });
      });
    });

    this.inspectorEl.querySelectorAll('[data-add-flag]').forEach((btn) => {
      btn.addEventListener('click', () => addFlag(btn.dataset.addFlag));
    });

    // 接続先ジャンプ・切断
    this.inspectorEl.querySelectorAll('[data-jump-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.selectSingleNode(btn.dataset.jumpNode, true);
      });
    });
    this.inspectorEl.querySelectorAll('[data-disconnect-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.toggleEdge(node.id, btn.dataset.disconnectNode);
      });
    });
  }

  // --- 複数ノード選択インスペクタ ---
  _renderMultiNodeInspector(nodes) {
    this.inspectorTitleEl.textContent = `複数選択 (${nodes.length} ノード)`;

    const typeOptions = Object.values(NODE_TYPES)
      .map((t) => `<option value="${t.key}">${t.label}</option>`)
      .join('');
    const themeOptions = [
      `<option value="auto">座標から自動再配色</option>`,
      ...Object.values(THEMES).map((th) => `<option value="${th.key}">${th.label}</option>`),
    ].join('');
    const clusterOptions = [
      `<option value="">（所属解除）</option>`,
      ...this.app.tree.clusters.map(
        (c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`
      ),
    ].join('');

    this.inspectorEl.innerHTML = `
      <div class="insp-section">
        <div class="insp-section-title">CLUSTERIZE // グループ化</div>
        <button type="button" class="btn-full accent" id="btn-group-cluster">
          選択中の ${nodes.length} ノードをクラスター化 (Ctrl+G)
        </button>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">BATCH EDIT // 一括変更</div>
        <div class="field">
          <span>種別を一括変更</span>
          <div class="inline-control">
            <select id="batch-type">${typeOptions}</select>
            <button type="button" class="btn-sm" id="btn-apply-batch-type">適用</button>
          </div>
        </div>
        <div class="field">
          <span>テーマ領域を一括変更</span>
          <div class="inline-control">
            <select id="batch-theme">${themeOptions}</select>
            <button type="button" class="btn-sm" id="btn-apply-batch-theme">適用</button>
          </div>
        </div>
        <div class="field">
          <span>既存クラスターへ所属</span>
          <div class="inline-control">
            <select id="batch-cluster">${clusterOptions}</select>
            <button type="button" class="btn-sm" id="btn-apply-batch-cluster">適用</button>
          </div>
        </div>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">ACTIONS // 操作</div>
        <div class="btn-grid-2">
          <button type="button" class="btn-sm" id="btn-multi-dup">選択を複製 (Ctrl+D)</button>
          <button type="button" class="btn-sm danger" id="btn-multi-del">選択を削除 (Del)</button>
          <button type="button" class="btn-sm" id="btn-multi-connect">選択順に線で繋ぐ</button>
          <button type="button" class="btn-sm" id="btn-multi-clear">選択解除</button>
        </div>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">SELECTED NODES // 対象一覧</div>
        <div class="list-stack">
          ${nodes
            .map(
              (n) => `
              <button type="button" class="list-chip-btn" data-pick-node="${esc(n.id)}">
                <span class="list-chip-name"><b>${esc(n.id)}</b> ${esc(n.name || '（名称未設定）')}</span>
                <span class="list-chip-meta">${NODE_TYPES[n.type]?.badge || n.type}</span>
              </button>
            `
            )
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('btn-group-cluster')?.addEventListener('click', () => {
      this.app.createClusterFromSelection();
    });

    document.getElementById('btn-apply-batch-type')?.addEventListener('click', () => {
      const val = document.getElementById('batch-type')?.value;
      if (!val) return;
      this.app.pushUndoSnapshot();
      nodes.forEach((n) => (n.type = val));
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
      this.showToast(`${nodes.length}ノードの種別を変更しました`, 'success');
    });

    document.getElementById('btn-apply-batch-theme')?.addEventListener('click', () => {
      const val = document.getElementById('batch-theme')?.value;
      if (!val) return;
      this.app.pushUndoSnapshot();
      nodes.forEach((n) => {
        if (val === 'auto') {
          n.autoTheme = true;
          n.theme = detectThemeFromPos(n.x, n.y);
        } else {
          n.autoTheme = false;
          n.theme = val;
        }
      });
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
      this.showToast(`${nodes.length}ノードのテーマを変更しました`, 'success');
    });

    document.getElementById('btn-apply-batch-cluster')?.addEventListener('click', () => {
      const val = document.getElementById('batch-cluster')?.value ?? '';
      this.app.pushUndoSnapshot();
      nodes.forEach((n) => (n.clusterId = val));
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
      this.showToast(`所属クラスターを更新しました`, 'success');
    });

    document.getElementById('btn-multi-dup')?.addEventListener('click', () => {
      this.app.duplicateSelected();
    });
    document.getElementById('btn-multi-del')?.addEventListener('click', () => {
      this.app.deleteSelected();
    });
    document.getElementById('btn-multi-connect')?.addEventListener('click', () => {
      this.app.connectSelectedChain();
    });
    document.getElementById('btn-multi-clear')?.addEventListener('click', () => {
      this.app.clearSelection();
    });

    this.inspectorEl.querySelectorAll('[data-pick-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.selectSingleNode(btn.dataset.pickNode, false);
      });
    });
  }

  // --- クラスター編集インスペクタ ---
  _renderClusterInspector(cluster) {
    const members = this.app.tree.nodes.filter((n) => n.clusterId === cluster.id);
    this.inspectorTitleEl.innerHTML = `クラスター編集 <span class="title-badge" style="border-color:${esc(cluster.color)};color:${esc(cluster.color)}">${members.length} NODES</span>`;

    const themeOptions = Object.values(THEMES)
      .map(
        (th) =>
          `<option value="${th.key}" ${cluster.theme === th.key ? 'selected' : ''}>${th.label}</option>`
      )
      .join('');

    const presetSwatches = [
      '#38d9ff',
      '#0ea5e9',
      '#ff8a3d',
      '#ff4d5a',
      '#34d399',
      '#a855f7',
      '#fbbf24',
      '#5eead4',
    ]
      .map(
        (c) =>
          `<button type="button" class="color-swatch" data-swatch="${c}" style="background:${c}" title="${c}"></button>`
      )
      .join('');

    this.inspectorEl.innerHTML = `
      <div class="insp-section">
        <div class="insp-section-title">CLUSTER PROPERTIES // クラスター設定</div>

        <label class="field">
          <span>クラスター名</span>
          <input type="text" id="inp-cl-name" value="${esc(cluster.name)}" />
        </label>

        <label class="field">
          <span>テーマ領域</span>
          <select id="inp-cl-theme">${themeOptions}</select>
        </label>

        <div class="field">
          <span>クラスター色</span>
          <div class="color-row">
            <input type="color" id="inp-cl-color" value="${esc(cluster.color)}" />
            <div class="swatch-row">${presetSwatches}</div>
          </div>
        </div>

        <label class="field">
          <span>メモ</span>
          <textarea id="inp-cl-memo" rows="2" placeholder="このクラスターの設計意図・役割">${esc(cluster.memo)}</textarea>
        </label>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">TRANSFORM // 一括移動・回転・複製</div>
        <div class="empty-note" style="margin-bottom:8px;">
          Canvas上でクラスター枠や所属ノードをドラッグすると全体をまとめて移動できます。
        </div>

        <div class="field">
          <span>重心を中心に回転 (Q / E キー可)</span>
          <div class="btn-grid-4">
            <button type="button" class="btn-sm" data-rot="-60">-60°</button>
            <button type="button" class="btn-sm" data-rot="-30">-30°</button>
            <button type="button" class="btn-sm" data-rot="30">+30°</button>
            <button type="button" class="btn-sm" data-rot="60">+60°</button>
          </div>
          <div class="inline-control" style="margin-top:6px;">
            <input type="number" id="inp-cl-custom-rot" value="15" step="5" />
            <button type="button" class="btn-sm" id="btn-cl-custom-rot">° 回転</button>
          </div>
        </div>

        <div class="btn-grid-2" style="margin-top:8px;">
          <button type="button" class="btn-sm accent" id="btn-cl-dup">クラスター複製</button>
          <button type="button" class="btn-sm" id="btn-cl-sync-theme">所属テーマ統一</button>
          <button type="button" class="btn-sm" id="btn-cl-dissolve">グループ解除</button>
          <button type="button" class="btn-sm danger" id="btn-cl-delete">クラスターごと削除</button>
        </div>
      </div>

      <div class="insp-section">
        <div class="insp-section-title">MEMBERS // 所属ノード (${members.length})</div>
        <div class="list-stack">
          ${members
            .map(
              (n) => `
              <button type="button" class="list-chip-btn" data-pick-node="${esc(n.id)}">
                <span class="list-chip-name"><b>${esc(n.id)}</b> ${esc(n.name || '（名称未設定）')}</span>
                <span class="list-chip-meta">${NODE_TYPES[n.type]?.badge || n.type}</span>
              </button>
            `
            )
            .join('')}
        </div>
      </div>
    `;

    let editSnapshotTaken = false;
    const ensureUndo = () => {
      if (!editSnapshotTaken) {
        this.app.pushUndoSnapshot();
        editSnapshotTaken = true;
      }
    };

    const bindClText = (id, prop) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('focus', () => (editSnapshotTaken = false));
      el.addEventListener('input', () => {
        ensureUndo();
        cluster[prop] = el.value;
        this.app.markDirtyWithoutInspector();
      });
    };
    bindClText('inp-cl-name', 'name');
    bindClText('inp-cl-memo', 'memo');

    document.getElementById('inp-cl-theme')?.addEventListener('change', (e) => {
      this.app.pushUndoSnapshot();
      cluster.theme = e.target.value;
      const th = THEMES[cluster.theme];
      if (th) cluster.color = th.primary;
      this.app.commitStateChange({ skipUndo: true, forceInspector: true });
    });

    const colorInp = document.getElementById('inp-cl-color');
    colorInp?.addEventListener('focus', () => (editSnapshotTaken = false));
    colorInp?.addEventListener('input', () => {
      ensureUndo();
      cluster.color = colorInp.value;
      this.app.markDirtyWithoutInspector();
    });

    this.inspectorEl.querySelectorAll('[data-swatch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.pushUndoSnapshot();
        cluster.color = btn.dataset.swatch;
        this.app.commitStateChange({ skipUndo: true, forceInspector: true });
      });
    });

    this.inspectorEl.querySelectorAll('[data-rot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.rotateCluster(cluster.id, Number(btn.dataset.rot));
      });
    });

    document.getElementById('btn-cl-custom-rot')?.addEventListener('click', () => {
      const deg = Number(document.getElementById('inp-cl-custom-rot')?.value) || 0;
      if (deg !== 0) this.app.rotateCluster(cluster.id, deg);
    });

    document.getElementById('btn-cl-dup')?.addEventListener('click', () => {
      this.app.duplicateCluster(cluster.id);
    });

    document.getElementById('btn-cl-sync-theme')?.addEventListener('click', () => {
      this.app.pushUndoSnapshot();
      members.forEach((n) => {
        n.theme = cluster.theme;
        n.autoTheme = false;
      });
      this.app.commitStateChange({ skipUndo: true });
      this.showToast(`所属ノードのテーマを統一しました`, 'success');
    });

    document.getElementById('btn-cl-dissolve')?.addEventListener('click', () => {
      this.app.dissolveCluster(cluster.id);
    });

    document.getElementById('btn-cl-delete')?.addEventListener('click', () => {
      this.app.deleteClusterAndNodes(cluster.id);
    });

    this.inspectorEl.querySelectorAll('[data-pick-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.app.selectSingleNode(btn.dataset.pickNode, false);
      });
    });
  }

  // ==========================================================
  // ゲーム内風ホバーツールチップ
  // ==========================================================
  updateTooltip(node, clientX, clientY) {
    if (!this.tooltipEl) return;
    if (!node) {
      this.tooltipEl.classList.add('hidden');
      return;
    }

    const typeInfo = NODE_TYPES[node.type] || NODE_TYPES.small;
    const themeInfo = getThemeInfo(node.theme, node.x, node.y);
    const cluster = node.clusterId ? this.app.getClusterById(node.clusterId) : null;

    const effectsHtml =
      node.effects.length > 0
        ? `<div class="tt-effects">
            ${node.effects
              .map((eff) => {
                const f = formatEffectLine(eff);
                return `
                  <div class="tt-eff-line ${f.isNegative ? 'neg' : 'pos'}">
                    <span>${esc(f.label)} <small>(${esc(f.param)})</small></span>
                    <b>${esc(f.valueText)}</b>
                  </div>
                `;
              })
              .join('')}
          </div>`
        : '';

    const flagsHtml =
      node.flags.length > 0
        ? `<div class="tt-flags">${node.flags.map((f) => `<span class="tt-flag">${esc(f)}</span>`).join('')}</div>`
        : '';

    const meritHtml = node.merit
      ? `<div class="tt-merit">${esc(node.merit)}</div>`
      : '';

    const demeritHtml = node.demerit
      ? `<div class="tt-demerit"><b>デメリット:</b> ${esc(node.demerit)}</div>`
      : '';

    const emptyBody =
      !node.merit && !node.demerit && node.effects.length === 0 && node.flags.length === 0
        ? `<div class="tt-empty">効果未設定（クリックして右パネルで編集）</div>`
        : '';

    this.tooltipEl.style.setProperty('--tt-accent', themeInfo.primary);
    this.tooltipEl.innerHTML = `
      <div class="tt-header">
        <div>
          <div class="tt-id-row">
            <span class="tt-badge">${typeInfo.badge}</span>
            <span class="tt-id">${esc(node.id)}</span>
          </div>
          <div class="tt-name">${esc(node.name || '名称未設定ノード')}</div>
        </div>
      </div>
      <div class="tt-sub">
        <span>${esc(themeInfo.shortLabel)}</span>
        ${cluster ? `<span class="tt-cluster-pill" style="border-color:${esc(cluster.color)};color:${esc(cluster.color)}">${esc(cluster.name)}</span>` : ''}
      </div>
      ${meritHtml}
      ${effectsHtml}
      ${flagsHtml}
      ${demeritHtml}
      ${emptyBody}
    `;

    this.tooltipEl.classList.remove('hidden');

    // 画面端からはみ出さない位置に調整
    const pad = 16;
    const rect = this.tooltipEl.getBoundingClientRect();
    let left = clientX + 18;
    let top = clientY + 18;
    if (left + rect.width + pad > window.innerWidth) {
      left = clientX - rect.width - 18;
    }
    if (top + rect.height + pad > window.innerHeight) {
      top = window.innerHeight - rect.height - pad;
    }
    if (left < pad) left = pad;
    if (top < pad) top = pad;

    this.tooltipEl.style.left = `${left}px`;
    this.tooltipEl.style.top = `${top}px`;
  }
}
