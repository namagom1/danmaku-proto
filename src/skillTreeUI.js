(function (NS) {
'use strict';

const { SKILL_THEMES, NODE_RADII, getNodeParsedModifiers } = NS;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

class SkillTreeUI {
  constructor(skillManager, hooks = {}) {
    this.mgr = skillManager;
    this.hooks = hooks; // { onCloseTree, onOpenTreeFromTest, getGameState, onSkipToBoss, onFullHeal, onPlayChime }

    this.screenEl = document.getElementById('skill-tree-screen');
    this.canvas = document.getElementById('skillTreeCanvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.wrapEl = document.getElementById('skill-tree-canvas-wrap');
    this.tooltipEl = document.getElementById('st-tooltip');
    this.toastEl = document.getElementById('st-toast');

    this.spTextEl = document.getElementById('st-sp-value');
    this.allocTextEl = document.getElementById('st-alloc-value');
    this.moneyTextEl = document.getElementById('st-money-value');
    this.btnResetEl = document.getElementById('btn-st-reset');
    this.statsListEl = document.getElementById('st-active-stats');
    this.selectedDetailEl = document.getElementById('st-selected-detail');

    // 検索UI
    this.searchInputEl = document.getElementById('st-search-input');
    this.searchCountEl = document.getElementById('st-search-count');
    this.searchQuery = '';
    this.searchMatchIds = new Set();
    this.searchMatchList = [];
    this.searchCursor = -1;

    // 基地画面バッジ＆通知ドット
    this.baseSpBadgeEl = document.getElementById('base-sp-badge');
    this.baseSpDotEl = document.getElementById('base-sp-dot');
    this.baseSpDotTextEl = document.getElementById('base-sp-dot-text');
    this.baseSkillBtnEl = document.getElementById('btn-open-skill-tree');

    // テストモードモーダル
    this.testModalEl = document.getElementById('test-mode-modal');
    this.testSpDisplayEl = document.getElementById('tm-sp-display');
    this.testStatsEl = document.getElementById('tm-stats-summary');
    this.testCombatSectionEl = document.getElementById('tm-combat-actions');
    this.testBadgeEl = document.getElementById('st-test-badge');

    // スターゲイザー選択UI
    this.btnStargazerEl = document.getElementById('btn-st-stargazer');
    this.sgModalEl = document.getElementById('stargazer-select-modal');
    this.sgStartPillEl = document.getElementById('sg-start-pill');
    this.sgPtPillEl = document.getElementById('sg-pt-pill');
    this.sgChoiceListEl = document.getElementById('sg-choice-list');
    this.sgPreviewCanvas = document.getElementById('sg-preview-canvas');
    this.sgPreviewCtx = this.sgPreviewCanvas ? this.sgPreviewCanvas.getContext('2d') : null;
    this.sgDetailHeadEl = document.getElementById('sg-detail-head');
    this.sgDetailNodesEl = document.getElementById('sg-detail-nodes');
    this.sgConfirmNoteEl = document.getElementById('sg-confirm-note');
    this.btnSgConfirmEl = document.getElementById('btn-sg-confirm');

    this.isOpen = false;
    this.isTestModalOpen = false;
    this.isStargazerModalOpen = false;
    this.previewStargazerId = null;
    this.previewHoveredNodeId = null;
    this.previewNodePositions = new Map();
    this.testModeActivated = false;

    this.camera = { x: 0, y: 120, zoom: 0.72 };
    this.viewWidth = 800;
    this.viewHeight = 600;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.hoveredNodeId = null;
    this.selectedNodeId = null;
    this.dragState = null;
    this.pulseTime = 0;
    this._rafId = null;
    this._toastTimer = null;
    this._hasFocusedNodes = false;

    this._bindEvents();
    if (typeof ResizeObserver !== 'undefined' && this.wrapEl) {
      const ro = new ResizeObserver(() => {
        if (this.isOpen) {
          this._resizeCanvas();
          if (!this._hasFocusedNodes && this.mgr.tree.nodes.length > 0) {
            this.focusCenterArea();
            this._hasFocusedNodes = true;
          }
        }
      });
      ro.observe(this.wrapEl);
    }

    this.mgr.onChange(() => {
      if (this.isOpen && !this._hasFocusedNodes && this.mgr.tree.nodes.length > 0) {
        this._resizeCanvas();
        this.focusCenterArea();
        this._hasFocusedNodes = true;
      }
      this.refreshUI();
    });
  }

  // ==========================================================
  // 開閉・状態更新
  // ==========================================================
  openSkillTree() {
    if (!this.screenEl) return;
    this.isOpen = true;
    this.screenEl.classList.remove('hidden');
    this._hasFocusedNodes = false;
    this._resizeCanvas();
    if (this.mgr.tree.nodes.length > 0) {
      this.focusCenterArea();
      this._hasFocusedNodes = true;
    }
    this._startLoop();
    try {
      this.refreshUI();
    } catch (err) {
      console.error('[SkillTreeUI.refreshUI error]', err);
    }
    requestAnimationFrame(() => {
      if (!this.isOpen) return;
      this._resizeCanvas();
      if (this.mgr.tree.nodes.length > 0) {
        this.focusCenterArea();
        this._hasFocusedNodes = true;
      }
      if (this.isStargazerModalOpen) {
        this._drawStargazerPreviewCanvas();
      }
    });

    // スターゲイザー未選択かつ未使用のスターゲイザーポイントがある場合は選択画面を自動表示
    if (this.mgr.shouldShowStargazerSelection()) {
      this.openStargazerModal();
    }
  }

  closeSkillTree() {
    if (!this.screenEl) return;
    this.closeStargazerModal();
    this.isOpen = false;
    this.screenEl.classList.add('hidden');
    this._hideTooltip();
    this._stopLoop();
    if (this.hooks.onCloseTree) this.hooks.onCloseTree();
  }

  // ==========================================================
  // スターゲイザー選択画面モーダル
  // ==========================================================
  _getStartNodeLabel(startId) {
    if (!startId) return '未選択';
    const node = this.mgr.nodeMap.get(startId);
    if (node && node.name) return node.name;
    const theme = node && SKILL_THEMES[node.theme] ? SKILL_THEMES[node.theme].label : '';
    return theme || '起点';
  }

  _getNodeToastLabel(node) {
    if (!node) return 'スキルノード';
    const cleanName = (node.name || '').trim();
    if (cleanName) return cleanName;
    const firstLine = String(node.merit || '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .find(Boolean);
    if (firstLine) {
      return firstLine.length > 22 ? `${firstLine.slice(0, 21)}…` : firstLine;
    }
    return 'スキルノード';
  }

  _getRespecNodeCost() {
    const mp = this.hooks.getMilestoneProgress
      ? this.hooks.getMilestoneProgress()
      : { milestoneCount: 0, clearedNormalCount: 0 };
    if (typeof NS.getRespecNodeCost === 'function') {
      return NS.getRespecNodeCost(mp?.milestoneCount || 0, mp?.clearedNormalCount || 0);
    }
    return 10;
  }

  _getResetAllCost() {
    return this.mgr.allocatedIds.size * this._getRespecNodeCost();
  }

  _getCurrentMoney() {
    return this.hooks.getMoney ? Math.max(0, Math.floor(Number(this.hooks.getMoney()) || 0)) : Infinity;
  }

  openStargazerModal() {
    if (!this.sgModalEl) return;
    const allSgs = this.mgr.getStargazers();
    const startId = this.mgr.getSelectedStartId();
    const selectable = this.mgr.getSelectableStargazers(startId);
    if (!this.previewStargazerId || !this.mgr.getStargazerById(this.previewStargazerId)) {
      this.previewStargazerId = (selectable[0] || allSgs[0])?.id || null;
    }
    this.previewHoveredNodeId = null;
    this.isStargazerModalOpen = true;
    this.sgModalEl.classList.remove('hidden');
    this._hideTooltip();
    this._renderStargazerModal();
    requestAnimationFrame(() => this._drawStargazerPreviewCanvas());
  }

  closeStargazerModal() {
    if (!this.sgModalEl) return;
    this.isStargazerModalOpen = false;
    this.sgModalEl.classList.add('hidden');
  }

  _renderStargazerModal() {
    if (!this.sgModalEl) return;
    const startId = this.mgr.getSelectedStartId();
    const availSg = this.mgr.getAvailableStargazerPoints();
    const totalSg = this.mgr.getTotalStargazerPoints();
    const allSgs = this.mgr.getStargazers();
    const selectableIds = new Set(this.mgr.getSelectableStargazers(startId).map((s) => s.id));

    if (this.sgStartPillEl) {
      this.sgStartPillEl.textContent = `開始地点: ${this._getStartNodeLabel(startId)}`;
    }
    if (this.sgPtPillEl) {
      this.sgPtPillEl.textContent = `未使用 ★ SG Pt: ${availSg}${totalSg !== availSg ? ` / ${totalSg}` : ''}`;
    }

    // 候補を「選択可能 → その他」順に整列
    const ordered = allSgs.slice().sort((a, b) => {
      const aOk = selectableIds.has(a.id) ? 0 : 1;
      const bOk = selectableIds.has(b.id) ? 0 : 1;
      if (aOk !== bOk) return aOk - bOk;
      return a.id.localeCompare(b.id);
    });

    if (!this.previewStargazerId || !this.mgr.getStargazerById(this.previewStargazerId)) {
      this.previewStargazerId = ordered[0]?.id || null;
    }

    if (this.sgChoiceListEl) {
      if (ordered.length === 0) {
        this.sgChoiceListEl.innerHTML =
          '<div class="st-empty-note">登録されているスターゲイザーがありません。</div>';
      } else {
        this.sgChoiceListEl.innerHTML = ordered
          .map((sg) => {
            const ok = selectableIds.has(sg.id);
            const active = sg.id === this.previewStargazerId;
            const reqRoots = sg.connectedRoots.map((id) => this._getStartNodeLabel(id)).join(' / ') || '未接続';
            const sgFlavor = NS.STARGAZER_FLAVORS && NS.STARGAZER_FLAVORS[sg.id] ? NS.STARGAZER_FLAVORS[sg.id] : '';
            const sgCodeInfo = NS.STARGAZER_DISPLAY_CODES && NS.STARGAZER_DISPLAY_CODES[sg.id];
            const sgCodeBadge = sgCodeInfo
              ? `<span style="font-size:10px;font-family:Consolas,monospace;font-weight:800;color:${esc(sg.color)};opacity:0.9;letter-spacing:0.06em;">[${esc(sgCodeInfo.code)}]</span> `
              : '';
            return `
              <button type="button" class="sg-choice-card ${active ? 'active' : ''} ${ok ? '' : 'locked'}" data-sg-id="${esc(sg.id)}">
                <div class="sg-choice-top">
                  <span class="sg-choice-name" style="color:${esc(sg.color)};">${sgCodeBadge}★ ${esc(sg.name)}</span>
                  <span class="sg-choice-badge ${ok ? 'ok' : 'locked'}">${ok ? '選択可能' : '経路なし'}</span>
                </div>
                <div class="sg-choice-sub">
                  ノード数: ${sg.nodes.length}（入口 ${sg.entryNodeIds.length}）<br>
                  接続開始地点: ${esc(reqRoots)}
                  ${sgFlavor ? `<div style="margin-top:4px;font-size:10px;color:#93b4d8;font-style:italic;line-height:1.35;">${esc(sgFlavor)}</div>` : ''}
                </div>
              </button>
            `;
          })
          .join('');

        this.sgChoiceListEl.querySelectorAll('[data-sg-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.previewStargazerId = btn.dataset.sgId;
            this.previewHoveredNodeId = null;
            this._renderStargazerModal();
          });
        });
      }
    }

    const sg = this.mgr.getStargazerById(this.previewStargazerId);
    const canSelectThis = Boolean(sg && selectableIds.has(sg.id) && availSg > 0);

    if (this.sgDetailHeadEl) {
      if (!sg) {
        this.sgDetailHeadEl.innerHTML = '<div class="st-empty-note">スターゲイザーを選択してください</div>';
      } else {
        const themeLbl = SKILL_THEMES[sg.theme]?.label || sg.theme;
        const reqRoots = sg.connectedRoots.map((id) => this._getStartNodeLabel(id)).join(' / ') || 'なし';
        const sgCodeInfo = NS.STARGAZER_DISPLAY_CODES && NS.STARGAZER_DISPLAY_CODES[sg.id];
        this.sgDetailHeadEl.innerHTML = `
          ${sgCodeInfo ? `<div style="font-size:10.5px;font-family:Consolas,monospace;font-weight:800;letter-spacing:0.14em;color:${esc(sg.color)};margin-bottom:2px;">${esc(sgCodeInfo.full)}</div>` : ''}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="font-size:16px;font-weight:900;color:${esc(sg.color)};">★ ${esc(sg.name)}</div>
            <span class="sg-node-tier">${esc(themeLbl)}</span>
          </div>
          <div style="font-size:11px;color:#94a3b8;margin-top:4px;">
            接続開始地点: ${esc(reqRoots)} ／ 全 ${sg.nodes.length} ノード（1ノード = 1 ★ SG Pt）
          </div>
          ${sg.memo ? `<div style="font-size:11.5px;color:#cbd5e1;margin-top:4px;">${esc(sg.memo)}</div>` : ''}
        `;
      }
    }

    if (this.sgDetailNodesEl) {
      if (!sg) {
        this.sgDetailNodesEl.innerHTML = '';
      } else {
        this.sgDetailNodesEl.innerHTML = sg.nodes
          .map((n) => {
            const tier = sg.tierMap.get(n.id) || 1;
            const hl = this.previewHoveredNodeId === n.id;
            const mods = getNodeParsedModifiers(n);
            const tierLabel = tier === 1 ? '入口 (1段目)' : `派生 (${tier}段目)`;
            const dpsHtml = this._formatNodeDpsDeltaBadge(n.id, true);
            return `
              <div class="sg-node-item ${hl ? 'highlighted' : ''}" data-sg-node-id="${esc(n.id)}">
                <div class="sg-node-item-head">
                  <span class="sg-node-name">${esc(n.name || 'ノード')}</span>
                  <span style="display:flex;align-items:center;gap:5px;">${dpsHtml}<span class="sg-node-tier ${tier > 1 ? 'tier2' : ''}">${tierLabel}</span></span>
                </div>
                <div class="sg-node-merit">${esc(n.merit || '（効果未設定）').replace(/\n/g, '<br>')}</div>
                ${n.demerit ? `<div style="font-size:11px;color:#fda4af;margin-top:3px;">${esc(n.demerit).replace(/\n/g, '<br>')}</div>` : ''}
                ${mods.length > 0 ? '<div style="font-size:10px;color:#6ee7b7;margin-top:4px;">✓ 効果実装済み</div>' : ''}
              </div>
            `;
          })
          .join('');

        this.sgDetailNodesEl.querySelectorAll('[data-sg-node-id]').forEach((item) => {
          item.addEventListener('mouseenter', () => {
            this.previewHoveredNodeId = item.dataset.sgNodeId;
            this._highlightSgNodeList();
            this._drawStargazerPreviewCanvas();
          });
          item.addEventListener('click', () => {
            this.previewHoveredNodeId = item.dataset.sgNodeId;
            this._highlightSgNodeList();
            this._drawStargazerPreviewCanvas();
          });
        });
      }
    }

    if (this.sgConfirmNoteEl) {
      if (!sg) {
        this.sgConfirmNoteEl.textContent = '';
      } else if (!startId) {
        this.sgConfirmNoteEl.innerHTML =
          '<span style="color:#fde047;">先にスキルツリー中央の3つの開始地点から1つを取得してください。取得した開始地点に経路を持つスターゲイザーが選択可能になります。</span>';
      } else if (!selectableIds.has(sg.id)) {
        const reqTxt = sg.connectedRoots.map((id) => this._getStartNodeLabel(id)).join(' / ');
        this.sgConfirmNoteEl.innerHTML = `<span style="color:#fca5a5;">現在の開始地点（${esc(this._getStartNodeLabel(startId))}）からはこのスターゲイザーへの経路がありません（必要: ${esc(reqTxt)}）。</span>`;
      } else if (availSg <= 0) {
        this.sgConfirmNoteEl.innerHTML =
          '<span style="color:#fca5a5;">未使用のスターゲイザーポイントがありません。</span>';
      } else {
        this.sgConfirmNoteEl.textContent =
          '選択したスターゲイザーは1つのみ有効となり、以降スキルツリー中央に表示されます。';
      }
    }

    if (this.btnSgConfirmEl) {
      this.btnSgConfirmEl.disabled = !canSelectThis;
      this.btnSgConfirmEl.textContent = sg
        ? `★ 「${sg.name}」を選択する`
        : '★ このスターゲイザーを選択する';
    }

    this._drawStargazerPreviewCanvas();
  }

  _highlightSgNodeList() {
    if (!this.sgDetailNodesEl) return;
    this.sgDetailNodesEl.querySelectorAll('[data-sg-node-id]').forEach((el) => {
      el.classList.toggle('highlighted', el.dataset.sgNodeId === this.previewHoveredNodeId);
    });
  }

  _drawStargazerPreviewCanvas() {
    const canvas = this.sgPreviewCanvas;
    const ctx = this.sgPreviewCtx;
    if (!canvas || !ctx || !this.isStargazerModalOpen) return;

    const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 星座メダリオン背景
    const cx = w * 0.5;
    const cy = h * 0.48;
    const diskR = Math.min(w, h) * 0.4;
    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, diskR * 1.25);
    bg.addColorStop(0, 'rgba(139, 92, 246, 0.24)');
    bg.addColorStop(0.65, 'rgba(20, 28, 56, 0.55)');
    bg.addColorStop(1, 'rgba(6, 10, 22, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, diskR * 1.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(192, 132, 252, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, diskR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 224, 102, 0.18)';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, diskR * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    this.previewNodePositions.clear();
    const sg = this.mgr.getStargazerById(this.previewStargazerId);
    if (!sg || sg.nodes.length === 0) {
      ctx.restore();
      return;
    }

    // 相対座標をプレビューキャンバス中央にフィット
    const srcPositions = sg.nodes.map((n) => ({
      node: n,
      pos: sg.centerPositions.get(n.id) || { x: 0, y: 0 },
    }));
    const maxR = Math.max(1, ...srcPositions.map((p) => Math.hypot(p.pos.x, p.pos.y)));
    const scale = (diskR * 0.64) / maxR;

    for (const item of srcPositions) {
      this.previewNodePositions.set(item.node.id, {
        x: cx + item.pos.x * scale,
        y: cy - 10 + item.pos.y * scale,
        r: 22,
      });
    }

    // 接続元スタート地点の方向インジケータ（入口ノードとの接続線を表示）
    const rootRef = sg.connectedRoots[0] ? this.mgr.nodeMap.get(sg.connectedRoots[0]) : null;
    if (rootRef) {
      const rootAngle = Math.atan2(rootRef.y, rootRef.x);
      const rx = cx + Math.cos(rootAngle) * (diskR * 1.06);
      const ry = cy + Math.sin(rootAngle) * (diskR * 1.06);

      for (const eid of sg.entryNodeIds) {
        const ep = this.previewNodePositions.get(eid);
        if (!ep) continue;
        ctx.strokeStyle = 'rgba(255, 224, 102, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(ep.x, ep.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, ry, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 9px "Segoe UI", sans-serif';
      ctx.fillStyle = '#ffe066';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const rootShort =
        rootRef.theme === 'gun_dodge'
          ? '演算'
          : rootRef.theme === 'melee_parry'
            ? '駆動'
            : rootRef.theme === 'dot_sustain'
              ? '循環'
              : '起点';
      ctx.fillText(rootShort, rx, ry);
    }

    // スターゲイザー内部エッジ
    for (const e of this.mgr.tree.edges) {
      if (!sg.nodeIdSet.has(e.from) || !sg.nodeIdSet.has(e.to)) continue;
      const a = this.previewNodePositions.get(e.from);
      const b = this.previewNodePositions.get(e.to);
      if (!a || !b) continue;
      const hl = this.previewHoveredNodeId === e.from || this.previewHoveredNodeId === e.to;
      ctx.strokeStyle = hl ? '#ffe066' : 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = hl ? 3.2 : 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // スターゲイザー各ノード
    for (const n of sg.nodes) {
      const p = this.previewNodePositions.get(n.id);
      if (!p) continue;
      const tier = sg.tierMap.get(n.id) || 1;
      const isHl = this.previewHoveredNodeId === n.id;

      ctx.save();
      ctx.translate(p.x, p.y);
      if (isHl) {
        ctx.beginPath();
        ctx.arc(0, 0, p.r + 7, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#ffe066';
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.r);
      grad.addColorStop(0, isHl ? '#fff7cc' : tier === 1 ? '#7dd3fc' : '#e9d5ff');
      grad.addColorStop(0.55, isHl ? '#f59e0b' : tier === 1 ? '#0284c7' : '#7e22ce');
      grad.addColorStop(1, '#0b1124');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isHl ? '#ffe066' : tier === 1 ? '#38d9ff' : '#c084fc';
      ctx.lineWidth = isHl ? 3 : 2.2;
      ctx.stroke();

      // 内枠リング
      ctx.beginPath();
      ctx.arc(0, 0, p.r - 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 星コア
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tier === 1 ? '★' : '✦', 0, 0);

      // 短縮ラベル（ノード名優先で重複・長文を防止）
      const labelSrc = String(n.name || n.merit || '').split(/\r?\n/)[0].trim();
      const shortTxt = labelSrc.length > 10 ? labelSrc.slice(0, 9) + '…' : labelSrc;
      ctx.font = '700 10.5px "Segoe UI", "Yu Gothic UI", sans-serif';
      ctx.textBaseline = 'top';
      const tw = ctx.measureText(shortTxt).width;
      ctx.fillStyle = 'rgba(5, 9, 18, 0.86)';
      ctx.fillRect(-tw / 2 - 4, p.r + 4, tw + 8, 15);
      ctx.fillStyle = isHl ? '#ffe066' : '#e2e8f0';
      ctx.fillText(shortTxt, 0, p.r + 5);

      ctx.restore();
    }

    ctx.restore();
  }

  toggleTestModal(forceState = null) {
    if (!this.testModalEl) return;
    const next = forceState === null ? !this.isTestModalOpen : Boolean(forceState);
    this.isTestModalOpen = next;
    if (next) {
      this.testModeActivated = true;
      this.testModalEl.classList.remove('hidden');
      if (this.hooks.onOpenTestModal) this.hooks.onOpenTestModal();
      this.refreshUI();
    } else {
      this.testModalEl.classList.add('hidden');
    }
  }

  showToast(msg, type = 'info') {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.className = `st-toast show ${type}`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.className = 'st-toast';
    }, 2200);
  }

  refreshUI() {
    // 基地のSPバッジ＆スキルツリー通知ドット（解放済み＆未使用SPが1以上あれば大きく強調表示）
    const treeUnlocked = this.hooks.isSkillTreeUnlocked ? this.hooks.isSkillTreeUnlocked() : true;
    if (this.baseSpBadgeEl) {
      this.baseSpBadgeEl.textContent = treeUnlocked
        ? `SP: ${this.mgr.skillPoints}  /  取得: ${this.mgr.allocatedIds.size}`
        : '🔒 M1クリアで解放';
    }
    const hasSp = treeUnlocked && this.mgr.skillPoints > 0;
    const availSg = this.mgr.getAvailableStargazerPoints();
    const hasSgNotify = treeUnlocked && availSg > 0;
    const showNotify = hasSp || hasSgNotify;
    if (this.baseSpDotEl) {
      this.baseSpDotEl.classList.toggle('hidden', !showNotify);
    }
    if (this.baseSpDotTextEl && showNotify) {
      if (hasSgNotify && !this.mgr.selectedStargazerId) {
        this.baseSpDotTextEl.textContent = `★ SG +${availSg}`;
      } else if (hasSp) {
        this.baseSpDotTextEl.textContent = `SP +${this.mgr.skillPoints}`;
      } else {
        this.baseSpDotTextEl.textContent = `★ SG +${availSg}`;
      }
    }
    if (this.baseSkillBtnEl) {
      this.baseSkillBtnEl.classList.toggle('has-notify', showNotify);
    }

    // トップバーのスターゲイザー選択／変更ボタン制御
    if (this.btnStargazerEl) {
      const canOpenSelect = !this.mgr.selectedStargazerId && availSg > 0;
      const canReselect = Boolean(this.mgr.selectedStargazerId) && this.mgr.getAllocatedStargazerCount() === 0 && availSg > 0;
      this.btnStargazerEl.classList.toggle('hidden', !(canOpenSelect || canReselect));
      this.btnStargazerEl.textContent = canReselect ? '★ スターゲイザー変更' : '★ スターゲイザー選択';
    }
    if (this.isStargazerModalOpen) {
      this._renderStargazerModal();
    }

    if (this.spTextEl) this.spTextEl.textContent = String(this.mgr.skillPoints);
    if (this.allocTextEl) this.allocTextEl.textContent = String(this.mgr.allocatedIds.size);
    if (this.moneyTextEl) {
      const money = this.hooks.getMoney ? this.hooks.getMoney() : 0;
      this.moneyTextEl.textContent = `$${Number(money || 0).toLocaleString()}`;
    }
    if (this.btnResetEl) {
      const resetCost = this._getResetAllCost();
      const hasAny = this.mgr.allocatedIds.size > 0 || Boolean(this.mgr.selectedStargazerId);
      this.btnResetEl.textContent = resetCost > 0 ? `全リセット (-$${resetCost.toLocaleString()})` : '全リセット';
      this.btnResetEl.disabled = !hasAny;
    }
    if (this.testBadgeEl) {
      this.testBadgeEl.classList.toggle('hidden', !this.testModeActivated);
    }

    // 発動中スキル効果サマリー（装備補正込みの実効ステータスに対応）
    const levelHpBonus = this.hooks.getLevelHpBonus ? this.hooks.getLevelHpBonus() : 0;
    const effStats = this.hooks.getEffectiveStats ? this.hooks.getEffectiveStats() : this.mgr.computeStats();
    const lines = this.mgr.getActiveSummaryLines(effStats, levelHpBonus);
    if (this.statsListEl) {
      if (lines.length === 0) {
        this.statsListEl.innerHTML =
          '<div class="st-empty-note">スキルを取得するとここに合計効果が表示されます。<br>中央の光っているノードをクリックして取得できます。</div>';
      } else {
        this.statsListEl.innerHTML = lines
          .map(
            (l) => `
            <div class="st-stat-row accent-${l.accent}">
              <span>${esc(l.label)}</span>
              <b>${esc(l.value)}</b>
            </div>
          `
          )
          .join('');
      }
    }

    // 選択ノード詳細
    this._renderSelectedDetail();

    // テストモードモーダル内の情報更新
    if (this.testSpDisplayEl) {
      this.testSpDisplayEl.textContent = `所持 SP: ${this.mgr.skillPoints}   /   取得済ノード: ${this.mgr.allocatedIds.size}`;
    }
    if (this.testStatsEl) {
      this.testStatsEl.innerHTML =
        lines.length === 0
          ? '<div class="st-empty-note">現在発動中のスキル効果はありません。</div>'
          : lines
              .map(
                (l) => `<div class="tm-stat-chip"><span>${esc(l.label)}</span><b>${esc(l.value)}</b></div>`
              )
              .join('');
    }
    if (this.testCombatSectionEl && this.hooks.getGameState) {
      const playing = this.hooks.getGameState() === 'playing';
      this.testCombatSectionEl.classList.toggle('hidden', !playing);
    }
  }

  _renderSelectedDetail() {
    if (!this.selectedDetailEl) return;
    const node = this.selectedNodeId ? this.mgr.nodeMap.get(this.selectedNodeId) : null;
    if (!node) {
      this.selectedDetailEl.innerHTML =
        '<div class="st-empty-note">ノードにカーソルを合わせると詳細を表示します。<br>左クリックで取得 / 右クリックで解除できます。</div>';
      return;
    }

    const theme = SKILL_THEMES[node.theme] || SKILL_THEMES.gun_dodge;
    const allocated = this.mgr.isAllocated(node.id);
    const canAlloc = this.mgr.canAllocate(node.id);
    const reachable = this.mgr.isReachable(node.id);
    const canDealloc = allocated && this.mgr.canDeallocate(node.id);
    const isSg = this.mgr.isStargazerNode(node.id);
    const excludedStart = this.mgr.isExcludedStart(node.id);
    const canSwitchTo = excludedStart && this.mgr.canRespecStartTo(node.id);
    const costLabel = isSg ? '★ SG Pt' : 'SP';
    const respecCost = this._getRespecNodeCost();
    const canAffordRespec = this._getCurrentMoney() >= respecCost;
    const mods = getNodeParsedModifiers(node);

    let statusText = canSwitchTo
      ? 'スタート地点変更可能（リスペック）'
      : excludedStart
        ? '排他ロック（この地点へ未連結）'
        : '未解放（隣接ノードが必要）';
    let statusClass = canSwitchTo ? 'available' : 'locked';
    if (allocated) {
      statusText = isSg ? '★ 取得済み' : '取得済み';
      statusClass = 'allocated';
    } else if (canAlloc) {
      statusText = `取得可能 (1 ${costLabel})`;
      statusClass = 'available';
    } else if (reachable) {
      statusText = isSg ? '★ SG Pt不足' : 'SP不足';
      statusClass = 'nosp';
    }

    const modsHtml =
      mods.length > 0
        ? `<div class="st-detail-mods">${mods.map((m) => `<div>・${esc(m.label)}</div>`).join('')}</div>`
        : '<div class="st-empty-note">※ このノードの効果は未設定（接続経路として取得可能）</div>';

    let btnHtml = '';
    if (!allocated && canAlloc) {
      btnHtml = `<button type="button" class="st-action-btn primary" id="st-btn-node-alloc">このノードを取得 (-1 ${costLabel})</button>`;
    } else if (!allocated && canSwitchTo) {
      btnHtml = `<button type="button" class="st-action-btn primary" id="st-btn-node-switch-start" ${canAffordRespec ? '' : 'title="ゴールドが不足しています"'}>スタート地点をここへ変更 (-$${respecCost.toLocaleString()})</button>`;
    } else if (!allocated && excludedStart) {
      btnHtml = `<button type="button" class="st-action-btn" disabled>この開始地点と連結させると変更可能</button>`;
    } else if (allocated && canDealloc) {
      btnHtml = `<button type="button" class="st-action-btn danger" id="st-btn-node-dealloc" ${canAffordRespec ? '' : 'title="ゴールドが不足しています"'}>取得を解除 (+1 ${costLabel}返却 / -$${respecCost.toLocaleString()})</button>`;
    } else if (allocated) {
      const msg = this.mgr.isRoot(node.id)
        ? '先のノードを解除するか、別ルートで他開始地点へ繋ぐと変更可能'
        : '先のノードを先に解除してください';
      btnHtml = `<button type="button" class="st-action-btn" disabled>${msg}</button>`;
    }

    // 現在の開始地点を選択中は、乗り換え可能な他開始地点への変更ボタンも表示
    if (allocated && this.mgr.isRoot(node.id)) {
      const switchableRoots = Array.from(this.mgr.rootNodeIds).filter(
        (rId) => rId !== node.id && this.mgr.canRespecStartTo(rId)
      );
      if (switchableRoots.length > 0) {
        btnHtml += switchableRoots
          .map(
            (rId) =>
              `<button type="button" class="st-action-btn primary" data-st-switch-root="${esc(rId)}" style="margin-top:6px;" ${canAffordRespec ? '' : 'title="ゴールドが不足しています"'}>「${esc(this._getStartNodeLabel(rId))}」へスタート変更 (-$${respecCost.toLocaleString()})</button>`
          )
          .join('');
      }
    }

    const displayName = (node.name || '').trim();
    const flavorText = NS.KEYSTONE_FLAVORS && NS.KEYSTONE_FLAVORS[node.id] ? NS.KEYSTONE_FLAVORS[node.id] : '';
    const dpsDeltaHtml = this._formatNodeDpsDeltaBadge(node.id, false);
    this.selectedDetailEl.innerHTML = `
      <div class="st-detail-head">
        <span class="st-status-pill ${statusClass}">${statusText}</span>
        <span class="st-detail-id">${esc(theme.label)}</span>
      </div>
      ${displayName ? `<div class="st-detail-name">${esc(displayName)}</div>` : ''}
      ${dpsDeltaHtml}
      ${flavorText ? `<div style="font-size:11px;color:#93b4d8;font-style:italic;line-height:1.45;margin-bottom:6px;padding:4px 7px;border-left:2px solid #4ce8ff;background:rgba(12,24,44,0.65);">${esc(flavorText)}</div>` : ''}
      ${node.merit ? `<div class="st-detail-merit">${esc(node.merit).replace(/\n/g, '<br>')}</div>` : ''}
      ${node.demerit ? `<div class="st-detail-demerit">${esc(node.demerit).replace(/\n/g, '<br>')}</div>` : ''}
      ${modsHtml}
      ${btnHtml}
    `;

    document.getElementById('st-btn-node-alloc')?.addEventListener('click', () => {
      this._tryAllocate(node.id);
    });
    document.getElementById('st-btn-node-dealloc')?.addEventListener('click', () => {
      this._tryDeallocate(node.id);
    });
    document.getElementById('st-btn-node-switch-start')?.addEventListener('click', () => {
      this._trySwitchStartRoot(node.id);
    });
    this.selectedDetailEl.querySelectorAll('[data-st-switch-root]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-st-switch-root');
        if (targetId) this._trySwitchStartRoot(targetId);
      });
    });
  }

  // ==========================================================
  // 座標変換・フォーカス
  // ==========================================================
  _resizeCanvas() {
    if (!this.canvas || !this.wrapEl) return;
    const rect = this.wrapEl.getBoundingClientRect();
    this.viewWidth = Math.max(200, rect.width);
    this.viewHeight = Math.max(200, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);
    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;
  }

  screenToWorld(sx, sy) {
    return {
      x: (sx - this.viewWidth / 2) / this.camera.zoom + this.camera.x,
      y: (sy - this.viewHeight / 2) / this.camera.zoom + this.camera.y,
    };
  }

  _getCameraBounds() {
    const nodes = this.mgr.getVisibleNodes();
    if (nodes.length === 0) {
      return { minX: -1450, maxX: 1450, minY: -1450, maxY: 1450 };
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of nodes) {
      const pos = this.mgr.getNodeDisplayPos(n);
      minX = Math.min(minX, pos.x);
      maxX = Math.max(maxX, pos.x);
      minY = Math.min(minY, pos.y);
      maxY = Math.max(maxY, pos.y);
    }
    const pad = 340;
    return {
      minX: Math.min(-1450, minX - pad),
      maxX: Math.max(1450, maxX + pad),
      minY: Math.min(-1450, minY - pad),
      maxY: Math.max(1450, maxY + pad),
    };
  }

  _clampCamera() {
    const b = this._getCameraBounds();
    if (!Number.isFinite(this.camera.zoom) || this.camera.zoom <= 0) this.camera.zoom = 0.72;
    if (!Number.isFinite(this.camera.x)) this.camera.x = 0;
    if (!Number.isFinite(this.camera.y)) this.camera.y = 0;
    this.camera.x = Math.max(b.minX, Math.min(b.maxX, this.camera.x));
    this.camera.y = Math.max(b.minY, Math.min(b.maxY, this.camera.y));
  }

  fitView() {
    const nodes = this.mgr.getVisibleNodes();
    if (nodes.length === 0) {
      this.camera = { x: 0, y: 0, zoom: 0.7 };
      return;
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of nodes) {
      const pos = this.mgr.getNodeDisplayPos(n);
      const r = NODE_RADII[n.type] || 16;
      minX = Math.min(minX, pos.x - r);
      maxX = Math.max(maxX, pos.x + r);
      minY = Math.min(minY, pos.y - r);
      maxY = Math.max(maxY, pos.y + r);
    }
    const pad = 90;
    const w = Math.max(300, maxX - minX + pad * 2);
    const h = Math.max(300, maxY - minY + pad * 2);
    this.camera.x = (minX + maxX) / 2;
    this.camera.y = (minY + maxY) / 2;
    this.camera.zoom = Math.max(
      0.16,
      Math.min(1.1, Math.min(this.viewWidth / w, this.viewHeight / h))
    );
  }

  /**
   * 初期表示：中央開始ノード＆説明記述済みノードが見やすい位置にフォーカス
   */
  focusCenterArea() {
    const described = this.mgr.getVisibleNodes().filter((n) => getNodeParsedModifiers(n).length > 0);
    if (described.length === 0) {
      this.fitView();
      return;
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of described) {
      const pos = this.mgr.getNodeDisplayPos(n);
      minX = Math.min(minX, pos.x - 40);
      maxX = Math.max(maxX, pos.x + 40);
      minY = Math.min(minY, pos.y - 40);
      maxY = Math.max(maxY, pos.y + 40);
    }
    const pad = 80;
    const w = Math.max(400, maxX - minX + pad * 2);
    const h = Math.max(400, maxY - minY + pad * 2);
    this.camera.x = (minX + maxX) / 2;
    this.camera.y = (minY + maxY) / 2;
    this.camera.zoom = Math.max(
      0.28,
      Math.min(0.95, Math.min(this.viewWidth / w, this.viewHeight / h))
    );
  }

  focusStargazerCenter() {
    this.camera.x = 0;
    this.camera.y = 0;
    this.camera.zoom = Math.max(0.75, Math.min(1.05, Math.min(this.viewWidth, this.viewHeight) / 620));
  }

  _hitTestNode(wx, wy) {
    const nodes = this.mgr.getVisibleNodes();
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      const pos = this.mgr.getNodeDisplayPos(n);
      const r = (NODE_RADII[n.type] || 16) + 7 / this.camera.zoom;
      if (Math.hypot(wx - pos.x, wy - pos.y) <= r) return n;
    }
    return null;
  }

  _isInStargazerPortal(wx, wy) {
    return this.mgr.shouldShowStargazerSelection() && Math.hypot(wx, wy) <= 110;
  }

  // ==========================================================
  // イベントバインド
  // ==========================================================
  _tryAllocate(nodeId) {
    const wasStartUnset = this.mgr.getSelectedStartId() === null;
    const res = this.mgr.allocate(nodeId);
    if (res.ok) {
      const node = this.mgr.nodeMap.get(nodeId);
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('skill');
      const costTag = res.isStargazer ? ' (-1 ★ SG Pt)' : '';
      this.showToast(`取得: ${this._getNodeToastLabel(node)}${costTag}`, 'success');
      if (wasStartUnset && this.mgr.isRoot(nodeId) && this.mgr.shouldShowStargazerSelection()) {
        this.openStargazerModal();
      }
    } else if (res.reason === 'exclusive_start') {
      if (this.mgr.canRespecStartTo(nodeId)) {
        this._trySwitchStartRoot(nodeId);
      } else {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
        this.showToast(
          'スタート地点を変更するには、取得済みノードをこの開始地点まで繋ぐか、他の通常ノードをすべて解除してください',
          'info'
        );
      }
    } else if (res.reason === 'no_sg_pt') {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast('スターゲイザーポイントが不足しています（マイルストーン報酬またはShift+Dで付与可能）', 'error');
    } else if (res.reason === 'no_sp') {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast('スキルポイントが不足しています（Shift+D のテストモードで付与可能）', 'error');
    } else {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast('開始ノードまたは取得済みノードに隣接する場所から取得してください', 'info');
    }
  }

  _trySwitchStartRoot(targetRootId) {
    if (!this.mgr.canRespecStartTo(targetRootId)) {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast(
        '残りのノードがこの開始地点と連結していないため変更できません（先に別ルートで繋いでください）',
        'error'
      );
      return;
    }
    const cost = this._getRespecNodeCost();
    const money = this._getCurrentMoney();
    if (this.hooks.spendMoney && cost > 0 && money < cost) {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast(
        `ゴールドが不足しています（スタート変更費用: $${cost.toLocaleString()} / 所持: $${money.toLocaleString()}）`,
        'error'
      );
      return;
    }
    const curSg = this.mgr.getStargazerById(this.mgr.selectedStargazerId);
    const willClearSg = Boolean(curSg && !curSg.connectedRoots.includes(targetRootId));
    if (willClearSg) {
      const targetLabel = this._getStartNodeLabel(targetRootId);
      const sgRefundCount = this.mgr.getAllocatedStargazerCount();
      const sgRefundNote = sgRefundCount > 0 ? `（取得済み ${sgRefundCount} ★ SG Pt は全額返却されます）` : '';
      const ok = window.confirm(
        `スタート地点を「${targetLabel}」へ変更しますか？\n選択中のスターゲイザー「${curSg.name}」の選択は解除されます${sgRefundNote}。\n費用: $${cost.toLocaleString()}`
      );
      if (!ok) return;
    }
    if (this.hooks.spendMoney && cost > 0 && !this.hooks.spendMoney(cost)) {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast(`ゴールドが不足しています（スタート変更費用: $${cost.toLocaleString()}）`, 'error');
      return;
    }
    const res = this.mgr.respecStartTo(targetRootId);
    if (res.ok) {
      this.selectedNodeId = targetRootId;
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('skill');
      const fromLabel = this._getStartNodeLabel(res.fromRoot);
      const toLabel = this._getStartNodeLabel(res.toRoot);
      const extra = [];
      if (cost > 0) extra.push(`-$${cost.toLocaleString()}`);
      if (res.refundedSg > 0) extra.push(`+${res.refundedSg} ★SG返却`);
      else if (res.clearedStargazer) extra.push('スターゲイザー解除');
      const suffix = extra.length > 0 ? ` (${extra.join(' / ')})` : '';
      this.showToast(`スタート地点変更: ${fromLabel} → ${toLabel}${suffix}`, 'success');
      this.refreshUI();
    } else {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast('スタート地点を変更できませんでした', 'error');
    }
  }

  _tryDeallocate(nodeId) {
    if (!this.mgr.isAllocated(nodeId)) return;
    if (!this.mgr.canDeallocate(nodeId)) {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast('このノードを解除すると先のノードが孤立します', 'error');
      return;
    }
    const cost = this._getRespecNodeCost();
    const money = this._getCurrentMoney();
    if (this.hooks.spendMoney && money < cost) {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast(`ゴールドが不足しています（解除費用: $${cost.toLocaleString()} / 所持: $${money.toLocaleString()}）`, 'error');
      return;
    }
    if (this.hooks.spendMoney && cost > 0 && !this.hooks.spendMoney(cost)) {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast(`ゴールドが不足しています（解除費用: $${cost.toLocaleString()}）`, 'error');
      return;
    }
    const res = this.mgr.deallocate(nodeId);
    if (res.ok) {
      const node = this.mgr.nodeMap.get(nodeId);
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('cancel');
      const costTag = res.isStargazer ? '+1 ★ SG Pt' : '+1 SP';
      const sgTag = res.refundedSg > 0 ? ` / +${res.refundedSg} ★ SG Pt返却` : '';
      const goldTag = cost > 0 ? ` / -$${cost.toLocaleString()}` : '';
      this.showToast(`解除 (${costTag}${sgTag}${goldTag}): ${this._getNodeToastLabel(node)}`, 'info');
      this.refreshUI();
    } else if (res.reason === 'breaks_connectivity') {
      if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
      this.showToast('このノードを解除すると先のノードが孤立します', 'error');
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      if (this.isOpen) this._resizeCanvas();
      if (this.isStargazerModalOpen) this._drawStargazerPreviewCanvas();
    });

    // ボタン操作
    document.getElementById('btn-st-close')?.addEventListener('click', () => this.closeSkillTree());
    document.getElementById('btn-st-fit')?.addEventListener('click', () => this.fitView());
    document.getElementById('btn-st-focus-active')?.addEventListener('click', () => this.focusCenterArea());
    document.getElementById('btn-st-reset')?.addEventListener('click', () => {
      const allocCount = this.mgr.allocatedIds.size;
      if (allocCount === 0 && !this.mgr.selectedStargazerId) {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
        this.showToast('リセットするスキルがありません', 'info');
        return;
      }
      const totalCost = this._getResetAllCost();
      const money = this._getCurrentMoney();
      if (this.hooks.spendMoney && totalCost > 0 && money < totalCost) {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
        this.showToast(
          `ゴールドが不足しています（全リセット費用: $${totalCost.toLocaleString()} / 所持: $${money.toLocaleString()}）`,
          'error'
        );
        return;
      }
      if (this.hooks.spendMoney && totalCost > 0 && !this.hooks.spendMoney(totalCost)) {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
        this.showToast(`ゴールドが不足しています（全リセット費用: $${totalCost.toLocaleString()}）`, 'error');
        return;
      }
      const refundedSp = this.mgr.getAllocatedNormalCount();
      const refundedSg = this.mgr.getAllocatedStargazerCount();
      const refunded = this.mgr.resetAllAllocations();
      if (refunded > 0 || totalCost === 0) {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('cancel');
        const parts = [];
        if (refundedSp > 0) parts.push(`+${refundedSp} SP返却`);
        if (refundedSg > 0) parts.push(`+${refundedSg} ★SG返却`);
        if (totalCost > 0) parts.push(`-$${totalCost.toLocaleString()}`);
        this.showToast(
          parts.length > 0 ? `全スキルをリセットしました (${parts.join(' / ')})` : 'スターゲイザー選択をリセットしました',
          'info'
        );
        this.refreshUI();
      }
    });
    document.getElementById('btn-st-open-test')?.addEventListener('click', () => {
      this.toggleTestModal(true);
    });

    // スターゲイザー選択ボタン＆モーダルイベント
    this.btnStargazerEl?.addEventListener('click', () => {
      if (this.mgr.selectedStargazerId && this.mgr.getAllocatedStargazerCount() === 0) {
        this.mgr.clearStargazerSelection();
      }
      this.openStargazerModal();
    });
    document.getElementById('btn-sg-close')?.addEventListener('click', () => this.closeStargazerModal());
    this.sgModalEl?.addEventListener('click', (e) => {
      if (e.target === this.sgModalEl) this.closeStargazerModal();
    });
    this.btnSgConfirmEl?.addEventListener('click', () => {
      if (!this.previewStargazerId) return;
      const res = this.mgr.selectStargazer(this.previewStargazerId);
      if (res.ok) {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('unlock');
        this.closeStargazerModal();
        this.focusStargazerCenter();
        this.showToast(`★ スターゲイザー「${res.stargazer.name}」を選択しました！中央ツリーから取得できます`, 'success');
      } else if (res.reason === 'start_mismatch') {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
        this.showToast('現在の開始地点から経路を持つスターゲイザーのみ選択できます', 'error');
      } else if (res.reason === 'no_sg_pt') {
        if (this.hooks.onPlayChime) this.hooks.onPlayChime('error');
        this.showToast('未使用のスターゲイザーポイントが不足しています', 'error');
      }
    });
    if (this.sgPreviewCanvas) {
      const hitPreviewNode = (clientX, clientY) => {
        const rect = this.sgPreviewCanvas.getBoundingClientRect();
        const sx = clientX - rect.left;
        const sy = clientY - rect.top;
        for (const [id, p] of this.previewNodePositions.entries()) {
          if (Math.hypot(sx - p.x, sy - p.y) <= p.r + 8) return id;
        }
        return null;
      };
      this.sgPreviewCanvas.addEventListener('mousemove', (e) => {
        if (!this.isStargazerModalOpen) return;
        const hitId = hitPreviewNode(e.clientX, e.clientY);
        if (hitId !== this.previewHoveredNodeId) {
          this.previewHoveredNodeId = hitId;
          this._highlightSgNodeList();
          this._drawStargazerPreviewCanvas();
        }
      });
      this.sgPreviewCanvas.addEventListener('click', (e) => {
        if (!this.isStargazerModalOpen) return;
        const hitId = hitPreviewNode(e.clientX, e.clientY);
        if (hitId) {
          this.previewHoveredNodeId = hitId;
          this._highlightSgNodeList();
          this._drawStargazerPreviewCanvas();
          const row = this.sgDetailNodesEl?.querySelector(`[data-sg-node-id="${hitId}"]`);
          row?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    // ツリー検索＆ハイライト
    const runSearch = () => {
      this.searchQuery = (this.searchInputEl?.value || '').trim();
      this.searchMatchIds.clear();
      this.searchMatchList = [];
      this.searchCursor = -1;

      if (this.searchQuery) {
        const terms = this.searchQuery
          .toLowerCase()
          .split(/[\s　]+/)
          .filter(Boolean);
        for (const n of this.mgr.getVisibleNodes()) {
          const themeLbl = SKILL_THEMES[n.theme]?.label || '';
          const haystack = `${n.id} ${n.name || ''} ${n.merit || ''} ${n.demerit || ''} ${themeLbl} ${(n.flags || []).join(' ')}`.toLowerCase();
          if (terms.every((t) => haystack.includes(t))) {
            this.searchMatchIds.add(n.id);
            this.searchMatchList.push(n);
          }
        }
      }
      if (this.searchCountEl) {
        this.searchCountEl.textContent = this.searchQuery
          ? `${this.searchMatchList.length}件`
          : '';
      }
    };

    const focusNextMatch = () => {
      if (this.searchMatchList.length === 0) return;
      this.searchCursor = (this.searchCursor + 1) % this.searchMatchList.length;
      const target = this.searchMatchList[this.searchCursor];
      const pos = this.mgr.getNodeDisplayPos(target);
      this.camera.x = pos.x;
      this.camera.y = pos.y;
      if (this.camera.zoom < 0.6) this.camera.zoom = 0.72;
      this.selectedNodeId = target.id;
      this._renderSelectedDetail();
    };

    this.searchInputEl?.addEventListener('input', runSearch);
    this.searchInputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        focusNextMatch();
      }
    });
    document.getElementById('btn-st-search-next')?.addEventListener('click', focusNextMatch);
    document.getElementById('btn-st-search-clear')?.addEventListener('click', () => {
      if (this.searchInputEl) this.searchInputEl.value = '';
      runSearch();
    });

    const jsonInput = document.getElementById('st-json-file-input');
    document.getElementById('btn-st-load-json')?.addEventListener('click', () => {
      jsonInput?.click();
    });
    jsonInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (this.mgr.loadFromObject(data)) {
          this.focusCenterArea();
          this.showToast(`JSONを読み込みました（${data.nodes.length}ノード）`, 'success');
        } else {
          this.showToast('有効なスキルツリーJSONではありません', 'error');
        }
      } catch (err) {
        this.showToast(`JSON読込エラー: ${err.message}`, 'error');
      } finally {
        jsonInput.value = '';
      }
    });

    // テストモードモーダルボタン
    document.getElementById('btn-tm-close')?.addEventListener('click', () => this.toggleTestModal(false));
    this.testModalEl?.addEventListener('click', (e) => {
      if (e.target === this.testModalEl) this.toggleTestModal(false);
    });

    document.querySelectorAll('[data-tm-grant-sp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const amt = Number(btn.dataset.tmGrantSp) || 0;
        this.mgr.addSkillPoints(amt);
        this.showToast(`テストモード: +${amt} SP 付与！`, 'success');
      });
    });

    document.getElementById('btn-tm-grant-money')?.addEventListener('click', () => {
      if (this.hooks.onGrantMoney) {
        this.hooks.onGrantMoney(1000);
        this.showToast('テストモード: +$1000 付与！', 'success');
      }
    });

    document.getElementById('btn-tm-grant-level')?.addEventListener('click', () => {
      if (this.hooks.onGrantLevel) {
        this.hooks.onGrantLevel(5);
        this.showToast('テストモード: レベル +5！', 'success');
      }
    });

    document.getElementById('btn-tm-grant-mods')?.addEventListener('click', () => {
      if (this.hooks.onGrantMods) {
        this.hooks.onGrantMods(5);
        this.showToast('テストモード: ランダムMOD +5個 付与！', 'success');
      }
    });

    document.getElementById('btn-tm-unlock-all')?.addEventListener('click', () => {
      if (this.hooks.onUnlockAll) {
        this.hooks.onUnlockAll();
        this.showToast('全ミッション(M1〜M11)・全施設を一括解放しました！', 'success');
      }
    });

    document.getElementById('btn-tm-open-tree')?.addEventListener('click', () => {
      this.toggleTestModal(false);
      if (this.hooks.onOpenTreeFromTest) this.hooks.onOpenTreeFromTest();
    });

    document.getElementById('btn-tm-alloc-all-described')?.addEventListener('click', () => {
      const count = this.mgr.allocateAllDescribedNodes();
      if (count > 0) {
        this.showToast(`説明記述済みスキルと経路（計${count}ノード）を一括取得しました`, 'success');
      } else {
        this.showToast('説明記述済みスキルはすでに全て取得済みです', 'info');
      }
    });

    document.getElementById('btn-tm-reset-skills')?.addEventListener('click', () => {
      const refunded = this.mgr.resetAllAllocations();
      this.showToast(`全スキルをリセットしました (+${refunded} SP)`, 'info');
    });

    document.getElementById('btn-tm-reset-all-data')?.addEventListener('click', () => {
      const ok = window.confirm(
        'レベル・経験値・所持金・装備・スキル・MODのすべてのセーブデータを初期状態に戻します。よろしいですか？'
      );
      if (!ok) return;
      if (this.hooks.onResetAllData) {
        this.hooks.onResetAllData();
      }
      this.toggleTestModal(false);
      this.showToast('すべてのセーブデータを初期化しました', 'info');
    });

    document.getElementById('btn-tm-skip-boss')?.addEventListener('click', () => {
      if (this.hooks.onSkipToBoss) {
        this.hooks.onSkipToBoss();
        this.toggleTestModal(false);
      }
    });

    document.getElementById('btn-tm-full-heal')?.addEventListener('click', () => {
      if (this.hooks.onFullHeal) {
        this.hooks.onFullHeal();
      }
    });

    // Canvasイベント
    if (!this.canvas) return;

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.isOpen) return;
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const before = this.screenToWorld(sx, sy);
        const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
        this.camera.zoom = Math.max(0.14, Math.min(2.4, this.camera.zoom * factor));
        const after = this.screenToWorld(sx, sy);
        this.camera.x += before.x - after.x;
        this.camera.y += before.y - after.y;
        this._clampCamera();
      },
      { passive: false }
    );

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.isOpen) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const world = this.screenToWorld(sx, sy);

      if (e.button === 2) {
        const hit = this._hitTestNode(world.x, world.y);
        if (hit) {
          this.selectedNodeId = hit.id;
          this._tryDeallocate(hit.id);
          this._renderSelectedDetail();
        }
        return;
      }

      if (e.button === 0 || e.button === 1) {
        this.dragState = {
          button: e.button,
          startX: sx,
          startY: sy,
          camX: this.camera.x,
          camY: this.camera.y,
          moved: false,
        };
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isOpen) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (this.dragState) {
        const dx = sx - this.dragState.startX;
        const dy = sy - this.dragState.startY;
        if (!this.dragState.moved && Math.hypot(dx, dy) > 5) {
          this.dragState.moved = true;
          this._hideTooltip();
        }
        if (this.dragState.moved) {
          this.camera.x = this.dragState.camX - dx / this.camera.zoom;
          this.camera.y = this.dragState.camY - dy / this.camera.zoom;
          this._clampCamera();
          this.canvas.style.cursor = 'grabbing';
          return;
        }
      }

      if (e.target !== this.canvas) {
        this.hoveredNodeId = null;
        this._hideTooltip();
        return;
      }

      const world = this.screenToWorld(sx, sy);
      const hit = this._hitTestNode(world.x, world.y);
      const overPortal = !hit && this._isInStargazerPortal(world.x, world.y);
      this.hoveredNodeId = hit ? hit.id : null;
      this.canvas.style.cursor = hit || overPortal ? 'pointer' : 'grab';

      if (hit) {
        this._showTooltip(hit, e.clientX, e.clientY);
      } else {
        this._hideTooltip();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!this.isOpen || !this.dragState) return;
      const ds = this.dragState;
      this.dragState = null;
      this.canvas.style.cursor = this.hoveredNodeId ? 'pointer' : 'grab';

      if (!ds.moved && ds.button === 0) {
        const rect = this.canvas.getBoundingClientRect();
        const world = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const hit = this._hitTestNode(world.x, world.y);
        if (hit) {
          this.selectedNodeId = hit.id;
          if (!this.mgr.isAllocated(hit.id)) {
            this._tryAllocate(hit.id);
          }
          this._renderSelectedDetail();
        } else if (this._isInStargazerPortal(world.x, world.y)) {
          this.openStargazerModal();
        }
      }
    });
  }

  // ==========================================================
  // ノード取得／解除時の実効DPS差分（DPS +X.X%）バッジ生成
  // ==========================================================
  _formatNodeDpsDeltaBadge(nodeId, compact = false) {
    if (!this.hooks || typeof this.hooks.evaluateNodeDpsDelta !== 'function' || !nodeId) return '';
    const d = this.hooks.evaluateNodeDpsDelta(nodeId);
    if (!d || !Number.isFinite(d.pct) || Math.abs(d.pct) < 0.05) return '';
    const sign = d.pct > 0 ? '+' : '';
    const pctTxt = `${sign}${d.pct.toFixed(1)}%`;
    const diffRounded = Math.round(d.diff);
    const diffTxt = `${diffRounded >= 0 ? '+' : ''}${diffRounded.toLocaleString()}/秒`;
    const positive = d.pct > 0;
    const color = positive ? '#4ade80' : '#fda4af';
    const bg = positive ? 'rgba(20, 83, 45, 0.45)' : 'rgba(136, 19, 55, 0.42)';
    const border = positive ? 'rgba(74, 222, 128, 0.45)' : 'rgba(251, 113, 133, 0.45)';
    if (compact) {
      return `<span style="font-size:10px;font-weight:900;color:${color};background:${bg};border:1px solid ${border};border-radius:4px;padding:1px 6px;white-space:nowrap;">DPS ${pctTxt}</span>`;
    }
    const prefix = d.isAllocated ? '解除時 実効DPS' : '取得時 実効DPS';
    return `<div style="display:inline-flex;align-items:center;gap:6px;margin:4px 0 6px;padding:3px 8px;border-radius:6px;font-size:11.5px;font-weight:900;color:${color};background:${bg};border:1px solid ${border};">${prefix} ${pctTxt} <span style="font-size:10.5px;opacity:0.88;">(${diffTxt})</span></div>`;
  }

  // ==========================================================
  // ホバーツールチップ
  // ==========================================================
  _hideTooltip() {
    if (this.tooltipEl) this.tooltipEl.classList.add('hidden');
  }

  _showTooltip(node, clientX, clientY) {
    if (!this.tooltipEl) return;
    const theme = SKILL_THEMES[node.theme] || SKILL_THEMES.gun_dodge;
    const allocated = this.mgr.isAllocated(node.id);
    const canAlloc = this.mgr.canAllocate(node.id);
    const reachable = this.mgr.isReachable(node.id);
    const isSg = this.mgr.isStargazerNode(node.id);
    const excludedStart = this.mgr.isExcludedStart(node.id);
    const costLabel = isSg ? '★ SG Pt' : 'SP';
    const mods = getNodeParsedModifiers(node);

    const respecCost = this._getRespecNodeCost();
    const canSwitchTo = excludedStart && this.mgr.canRespecStartTo(node.id);
    let actionHint = canSwitchTo
      ? `左クリックでスタート地点をここへ変更 (-$${respecCost.toLocaleString()})`
      : excludedStart
        ? `この開始地点まで経路を繋ぐか他ノード解除でスタート変更可`
        : '隣接ノードを取得すると解放';
    let badgeText = canSwitchTo ? 'スタート変更可' : excludedStart ? '排他ロック' : isSg ? '★ SG LOCKED' : 'LOCKED';
    if (allocated) {
      badgeText = isSg ? '★ SG 取得済' : '取得済';
      if (this.mgr.isRoot(node.id) && !this.mgr.canDeallocate(node.id)) {
        actionHint = '別の開始地点まで経路を繋ぐと左クリックでスタート変更可能';
      } else {
        actionHint = `右クリックで解除 (+1 ${costLabel} / -$${respecCost.toLocaleString()})`;
      }
    } else if (canAlloc) {
      badgeText = isSg ? '★ SG 取得可能' : '取得可能';
      actionHint = `左クリックで取得 (-1 ${costLabel})`;
    } else if (reachable) {
      badgeText = isSg ? '★ SG Pt不足' : 'SP不足';
      actionHint = isSg ? 'マイルストーン報酬 / Shift+D で SG Pt 付与可' : 'Shift+D のテストモードでSP付与可';
    }

    const meritHtml = node.merit
      ? `<div class="stt-merit">${esc(node.merit).replace(/\n/g, '<br>')}</div>`
      : '<div class="stt-empty">（効果未設定・接続ノード）</div>';

    const modsBadge =
      mods.length > 0
        ? `<div class="stt-active-tag">効果実装済み</div>`
        : '';

    const tipName = (node.name || '').trim();
    const tipFlavor = NS.KEYSTONE_FLAVORS && NS.KEYSTONE_FLAVORS[node.id] ? NS.KEYSTONE_FLAVORS[node.id] : '';
    const tipDpsHtml = this._formatNodeDpsDeltaBadge(node.id, false);
    this.tooltipEl.style.setProperty('--tt-accent', allocated ? '#ffe066' : isSg ? '#c084fc' : theme.primary);
    this.tooltipEl.innerHTML = `
      <div class="stt-head">
        <span class="stt-badge">${badgeText}</span>
        <span class="stt-id">${esc(theme.label)}</span>
        ${modsBadge}
      </div>
      ${tipName ? `<div class="stt-name">${esc(tipName)}</div>` : ''}
      ${tipDpsHtml}
      ${tipFlavor ? `<div style="font-size:10.5px;color:#93b4d8;font-style:italic;margin:2px 0 5px;">${esc(tipFlavor)}</div>` : ''}
      ${meritHtml}
      ${node.demerit ? `<div class="stt-demerit">${esc(node.demerit).replace(/\n/g, '<br>')}</div>` : ''}
      <div class="stt-hint">${actionHint}</div>
    `;
    this.tooltipEl.classList.remove('hidden');

    const pad = 14;
    const rect = this.tooltipEl.getBoundingClientRect();
    let left = clientX + 18;
    let top = clientY + 18;
    if (left + rect.width + pad > window.innerWidth) left = clientX - rect.width - 18;
    if (top + rect.height + pad > window.innerHeight) top = window.innerHeight - rect.height - pad;
    this.tooltipEl.style.left = `${Math.max(pad, left)}px`;
    this.tooltipEl.style.top = `${Math.max(pad, top)}px`;
  }

  // ==========================================================
  // Canvas描画ループ
  // ==========================================================
  _startLoop() {
    if (this._rafId) return;
    let last = performance.now();
    const tick = (now) => {
      if (!this.isOpen) {
        this._rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      this.pulseTime += dt;
      try {
        this._render();
      } catch (err) {
        console.error('[SkillTreeUI._render error]', err);
      }
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _render() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 背景
    const bg = ctx.createRadialGradient(
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      30,
      this.viewWidth * 0.5,
      this.viewHeight * 0.5,
      Math.max(this.viewWidth, this.viewHeight) * 0.8
    );
    bg.addColorStop(0, '#0f182a');
    bg.addColorStop(1, '#04070e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    this._clampCamera();
    ctx.translate(this.viewWidth / 2, this.viewHeight / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    // 0. ツリー外周の端ガイド枠
    const b = this._getCameraBounds();
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 217, 255, 0.22)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    ctx.setLineDash([]);
    ctx.restore();

    // 1. 薄い領域ガイド
    this._drawSectorBackdrop(ctx);

    // 1b. 中央スターゲイザーメダリオン（選択済み表示 or 未選択ポータル）
    this._drawStargazerMedallion(ctx);

    // 2. エッジ描画
    this._drawEdges(ctx);

    // 3. ノード描画
    this._drawNodes(ctx);

    ctx.restore();
  }

  _drawStargazerMedallion(ctx) {
    const pulse = 0.55 + 0.45 * Math.sin(this.pulseTime * 3.2);
    const selectedSg = this.mgr.getStargazerById(this.mgr.selectedStargazerId);

    ctx.save();
    if (selectedSg) {
      const diskR = 176;
      const grad = ctx.createRadialGradient(0, 0, 12, 0, 0, diskR);
      grad.addColorStop(0, 'rgba(139, 92, 246, 0.24)');
      grad.addColorStop(0.55, 'rgba(34, 24, 68, 0.56)');
      grad.addColorStop(1, 'rgba(10, 15, 32, 0.88)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, diskR, 0, Math.PI * 2);
      ctx.fill();

      // 外枠・星座リング
      ctx.strokeStyle = hexToRgba(selectedSg.color || '#c084fc', 0.72);
      ctx.lineWidth = 3;
      ctx.shadowColor = selectedSg.color || '#c084fc';
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = 'rgba(255, 224, 102, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, diskR - 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // タイトル表示（三部門別4桁プロトコルコード併記）
      const sgCode = NS.STARGAZER_DISPLAY_CODES && NS.STARGAZER_DISPLAY_CODES[selectedSg.id]?.code;
      ctx.font = '800 11px "Segoe UI", "Yu Gothic UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f5d0fe';
      ctx.fillText(sgCode ? `★ ${sgCode} // ${selectedSg.name}` : `★ STARGAZER: ${selectedSg.name}`, 0, -diskR + 20);
    } else if (this.mgr.shouldShowStargazerSelection()) {
      const portalR = 96 + pulse * 6;
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, portalR);
      grad.addColorStop(0, `rgba(192, 132, 252, ${0.26 + pulse * 0.14})`);
      grad.addColorStop(0.7, 'rgba(30, 20, 62, 0.45)');
      grad.addColorStop(1, 'rgba(10, 15, 30, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, portalR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(216, 180, 254, ${0.5 + pulse * 0.4})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '900 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f5d0fe';
      ctx.fillText('★ STARGAZER', 0, -8);

      ctx.font = '700 11px "Segoe UI", "Yu Gothic UI", sans-serif';
      ctx.fillStyle = '#ffe066';
      ctx.fillText('クリックして選択', 0, 12);
    }
    ctx.restore();
  }

  _drawSectorBackdrop(ctx) {
    const r = 1350;
    const sectors = [
      { a0: -Math.PI / 2, a1: Math.PI / 6, color: 'rgba(56, 217, 255, 0.024)' },
      { a0: Math.PI / 6, a1: (5 * Math.PI) / 6, color: 'rgba(255, 138, 61, 0.032)' },
      { a0: (5 * Math.PI) / 6, a1: (3 * Math.PI) / 2, color: 'rgba(52, 211, 153, 0.024)' },
    ];
    for (const s of sectors) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, s.a0, s.a1);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
    }
  }

  _drawEdges(ctx) {
    const { edges } = this.mgr.tree;
    for (const e of edges) {
      const a = this.mgr.nodeMap.get(e.from);
      const b = this.mgr.nodeMap.get(e.to);
      if (!a || !b) continue;
      if (!this.mgr.isNodeVisible(a.id) || !this.mgr.isNodeVisible(b.id)) continue;

      const posA = this.mgr.getNodeDisplayPos(a);
      const posB = this.mgr.getNodeDisplayPos(b);
      const aAlloc = this.mgr.isAllocated(a.id);
      const bAlloc = this.mgr.isAllocated(b.id);
      const bothAlloc = aAlloc && bAlloc;
      const isSgEdge = this.mgr.isStargazerNode(a.id) || this.mgr.isStargazerNode(b.id);
      const frontier = (aAlloc && !bAlloc) || (!aAlloc && bAlloc);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(posA.x, posA.y);
      ctx.lineTo(posB.x, posB.y);
      if (bothAlloc) {
        ctx.strokeStyle = isSgEdge ? '#f0abfc' : '#ffe066';
        ctx.lineWidth = 4.2;
        ctx.shadowColor = isSgEdge ? 'rgba(240, 171, 252, 0.85)' : 'rgba(255, 224, 102, 0.75)';
        ctx.shadowBlur = 12;
      } else if (frontier) {
        ctx.strokeStyle = isSgEdge ? 'rgba(216, 180, 254, 0.8)' : 'rgba(110, 247, 255, 0.65)';
        ctx.lineWidth = 2.6;
      } else {
        ctx.strokeStyle = isSgEdge ? 'rgba(192, 132, 252, 0.38)' : 'rgba(84, 112, 148, 0.28)';
        ctx.lineWidth = 1.8;
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawNodes(ctx) {
    const pulse = 0.55 + 0.45 * Math.sin(this.pulseTime * 4.5);
    const hasSearch = this.searchQuery.length > 0;

    for (const node of this.mgr.getVisibleNodes()) {
      const theme = SKILL_THEMES[node.theme] || SKILL_THEMES.gun_dodge;
      const isSg = this.mgr.isStargazerNode(node.id);
      const excludedStart = this.mgr.isExcludedStart(node.id);
      const canSwitchStart = excludedStart && this.mgr.canRespecStartTo(node.id);
      const r = isSg ? 21 : NODE_RADII[node.type] || 16;
      const pos = this.mgr.getNodeDisplayPos(node);
      const allocated = this.mgr.isAllocated(node.id);
      const reachable = this.mgr.isReachable(node.id);
      const canAlloc = this.mgr.canAllocate(node.id);
      const isHovered = this.hoveredNodeId === node.id;
      const isSelected = this.selectedNodeId === node.id;
      const isRoot = this.mgr.isRoot(node.id);
      const hasEffect = getNodeParsedModifiers(node).length > 0;
      const isSearchMatch = hasSearch && this.searchMatchIds.has(node.id);

      ctx.save();
      ctx.translate(pos.x, pos.y);
      if (hasSearch && !isSearchMatch && !isHovered && !isSelected) {
        ctx.globalAlpha = 0.28;
      } else if (excludedStart && !canSwitchStart && !isHovered && !isSelected) {
        ctx.globalAlpha = 0.35;
      }

      // 検索ヒット時の目立つハイライトビーコン
      if (isSearchMatch) {
        ctx.save();
        const beaconR = r + 11 + pulse * 6;
        ctx.beginPath();
        ctx.arc(0, 0, beaconR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 77, 255, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#ff66ff';
        ctx.lineWidth = Math.max(3, 3.2 / this.camera.zoom);
        ctx.shadowColor = '#ff4dff';
        ctx.shadowBlur = 18;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }

      // 取得可能フロンティア / スタート変更可能のパルス輪
      if (canAlloc) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r + 5 + pulse * 3, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(isSg ? '#e879f9' : '#6ef7ff', 0.35 + pulse * 0.45);
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      } else if (canSwitchStart) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r + 5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba('#fbbf24', 0.45 + pulse * 0.4);
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 選択 / ホバー輪
      if (isHovered || isSelected) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // 本体塗り
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      if (allocated) {
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
        grad.addColorStop(0, '#fff7cc');
        grad.addColorStop(0.55, isSg ? '#c084fc' : theme.primary);
        grad.addColorStop(1, isSg ? '#2e1065' : theme.fill);
        ctx.fillStyle = grad;
        ctx.shadowColor = isSg ? '#e879f9' : theme.primary;
        ctx.shadowBlur = 18;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (reachable) {
        ctx.fillStyle = isSg ? '#261447' : theme.fill;
        ctx.fill();
      } else {
        ctx.fillStyle = isSg ? '#1a1033' : hasEffect ? '#111a2c' : '#090e18';
        ctx.fill();
      }

      // 枠線（キーストーン・スターゲイザーは二重枠）
      const strokeColor = allocated
        ? isSg
          ? '#f0abfc'
          : '#ffe066'
        : reachable
          ? isSg
            ? '#d8b4fe'
            : theme.primary
          : isSg
            ? 'rgba(192, 132, 252, 0.65)'
            : hasEffect
              ? hexToRgba(theme.primary, 0.62)
              : hexToRgba(theme.primary, 0.25);

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = allocated ? 3.5 : node.type === 'keystone' ? 3.2 : isSg || node.type === 'notable' ? 2.5 : 1.8;
      ctx.stroke();

      if (node.type === 'keystone') {
        ctx.beginPath();
        ctx.arc(0, 0, r - 7, 0, Math.PI * 2);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (isSg || node.type === 'notable') {
        ctx.beginPath();
        ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(allocated ? '#ffe066' : isSg ? '#d8b4fe' : theme.primary, allocated ? 0.85 : 0.45);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // 排他ロック開始地点の×印 / スタート変更可能マーク
      if (canSwitchStart) {
        ctx.fillStyle = '#fbbf24';
        ctx.font = '900 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⇄', 0, 0);
      } else if (excludedStart) {
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -6);
        ctx.lineTo(6, 6);
        ctx.moveTo(6, -6);
        ctx.lineTo(-6, 6);
        ctx.stroke();
      } else if (isSg) {
        ctx.fillStyle = allocated ? '#ffffff' : '#f0abfc';
        ctx.font = '800 11px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 0);
      } else if (hasEffect) {
        // 効果実装済みマーカー（中央のひし形コア）
        const cr = node.type === 'notable' ? 6.5 : 4.5;
        ctx.beginPath();
        ctx.moveTo(0, -cr);
        ctx.lineTo(cr, 0);
        ctx.lineTo(0, cr);
        ctx.lineTo(-cr, 0);
        ctx.closePath();
        ctx.fillStyle = allocated ? '#ffffff' : theme.primary;
        ctx.fill();
      }

      // 開始ルートノードの「START」/「LOCKED」ガイド表示
      const isMajor = node.type === 'keystone' || node.type === 'notable' || isSg;
      const showLabel =
        hasEffect &&
        (isHovered ||
          isSearchMatch ||
          (isMajor && this.camera.zoom >= 0.55) ||
          (allocated && this.camera.zoom >= 0.72) ||
          this.camera.zoom >= 0.92);
      if (isRoot && !allocated) {
        ctx.font = '800 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = canSwitchStart ? '#fbbf24' : excludedStart ? '#f87171' : '#ffe066';
        ctx.fillText(canSwitchStart ? 'RESPEC' : excludedStart ? 'LOCKED' : 'START', 0, r + 5);
      } else if (showLabel) {
        const cleanName = (node.name || '').trim();
        const rawTxt = cleanName
          ? cleanName
          : String(node.merit || '').split(/\r?\n/)[0].trim();
        const maxLen = isMajor ? 12 : 9;
        const shortTxt = rawTxt.length > maxLen ? rawTxt.slice(0, maxLen - 1) + '…' : rawTxt;
        ctx.font = `${isMajor ? '800' : '700'} 10px "Segoe UI", "Yu Gothic UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const tw = ctx.measureText(shortTxt).width;
        ctx.fillStyle = 'rgba(5, 9, 16, 0.84)';
        ctx.fillRect(-tw / 2 - 4, r + 4, tw + 8, 14);
        ctx.fillStyle = allocated ? '#ffe88a' : isSg ? '#f5d0fe' : '#d7e8ff';
        ctx.fillText(shortTxt, 0, r + 5);
      }

      ctx.restore();
    }
  }
}

NS.SkillTreeUI = SkillTreeUI;
})(window.DanmakuProto = window.DanmakuProto || {});
