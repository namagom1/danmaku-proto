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

    this.isOpen = false;
    this.isTestModalOpen = false;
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
    this.refreshUI();
    this._startLoop();
    requestAnimationFrame(() => {
      if (!this.isOpen) return;
      this._resizeCanvas();
      if (this.mgr.tree.nodes.length > 0) {
        this.focusCenterArea();
        this._hasFocusedNodes = true;
      }
    });
  }

  closeSkillTree() {
    if (!this.screenEl) return;
    this.isOpen = false;
    this.screenEl.classList.add('hidden');
    this._hideTooltip();
    this._stopLoop();
    if (this.hooks.onCloseTree) this.hooks.onCloseTree();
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
    if (this.baseSpDotEl) {
      this.baseSpDotEl.classList.toggle('hidden', !hasSp);
    }
    if (this.baseSpDotTextEl && hasSp) {
      this.baseSpDotTextEl.textContent = `SP +${this.mgr.skillPoints}`;
    }
    if (this.baseSkillBtnEl) {
      this.baseSkillBtnEl.classList.toggle('has-notify', hasSp);
    }

    if (this.spTextEl) this.spTextEl.textContent = String(this.mgr.skillPoints);
    if (this.allocTextEl) this.allocTextEl.textContent = String(this.mgr.allocatedIds.size);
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

    const allocated = this.mgr.isAllocated(node.id);
    const canAlloc = this.mgr.canAllocate(node.id);
    const reachable = this.mgr.isReachable(node.id);
    const canDealloc = allocated && this.mgr.canDeallocate(node.id);
    const mods = getNodeParsedModifiers(node);

    let statusText = '未解放（隣接ノードが必要）';
    let statusClass = 'locked';
    if (allocated) {
      statusText = '取得済み';
      statusClass = 'allocated';
    } else if (canAlloc) {
      statusText = '取得可能 (1 SP)';
      statusClass = 'available';
    } else if (reachable) {
      statusText = 'SP不足';
      statusClass = 'nosp';
    }

    const modsHtml =
      mods.length > 0
        ? `<div class="st-detail-mods">${mods.map((m) => `<div>・${esc(m.label)}</div>`).join('')}</div>`
        : '<div class="st-empty-note">※ このノードの効果は未設定（接続経路として取得可能）</div>';

    let btnHtml = '';
    if (!allocated && canAlloc) {
      btnHtml = `<button type="button" class="st-action-btn primary" id="st-btn-node-alloc">このノードを取得 (-1 SP)</button>`;
    } else if (allocated && canDealloc) {
      btnHtml = `<button type="button" class="st-action-btn danger" id="st-btn-node-dealloc">取得を解除 (+1 SP返却)</button>`;
    } else if (allocated) {
      btnHtml = `<button type="button" class="st-action-btn" disabled>先のノードを先に解除してください</button>`;
    }

    this.selectedDetailEl.innerHTML = `
      <div class="st-detail-head">
        <span class="st-status-pill ${statusClass}">${statusText}</span>
        <span class="st-detail-id">${esc(node.id)}</span>
      </div>
      <div class="st-detail-name">${esc(node.name || node.id)}</div>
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

  fitView() {
    const nodes = this.mgr.tree.nodes;
    if (nodes.length === 0) {
      this.camera = { x: 0, y: 0, zoom: 0.7 };
      return;
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of nodes) {
      const r = NODE_RADII[n.type] || 16;
      minX = Math.min(minX, n.x - r);
      maxX = Math.max(maxX, n.x + r);
      minY = Math.min(minY, n.y - r);
      maxY = Math.max(maxY, n.y + r);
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
    const described = this.mgr.tree.nodes.filter((n) => getNodeParsedModifiers(n).length > 0);
    if (described.length === 0) {
      this.fitView();
      return;
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of described) {
      minX = Math.min(minX, n.x - 40);
      maxX = Math.max(maxX, n.x + 40);
      minY = Math.min(minY, n.y - 40);
      maxY = Math.max(maxY, n.y + 40);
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

  _hitTestNode(wx, wy) {
    const nodes = this.mgr.tree.nodes;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      const r = (NODE_RADII[n.type] || 16) + 7 / this.camera.zoom;
      if (Math.hypot(wx - n.x, wy - n.y) <= r) return n;
    }
    return null;
  }

  // ==========================================================
  // イベントバインド
  // ==========================================================
  _tryAllocate(nodeId) {
    const res = this.mgr.allocate(nodeId);
    if (res.ok) {
      const node = this.mgr.nodeMap.get(nodeId);
      if (this.hooks.onPlayChime) this.hooks.onPlayChime(true);
      this.showToast(`取得: ${node?.name || nodeId}`, 'success');
    } else if (res.reason === 'no_sp') {
      this.showToast('スキルポイントが不足しています（Shift+D のテストモードで付与可能）', 'error');
    } else {
      this.showToast('開始ノードまたは取得済みノードに隣接する場所から取得してください', 'info');
    }
  }

  _tryDeallocate(nodeId) {
    const res = this.mgr.deallocate(nodeId);
    if (res.ok) {
      const node = this.mgr.nodeMap.get(nodeId);
      if (this.hooks.onPlayChime) this.hooks.onPlayChime(false);
      this.showToast(`解除 (+1 SP): ${node?.name || nodeId}`, 'info');
    } else if (res.reason === 'breaks_connectivity') {
      this.showToast('このノードを解除すると先のノードが孤立します', 'error');
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      if (this.isOpen) this._resizeCanvas();
    });

    // ボタン操作
    document.getElementById('btn-st-close')?.addEventListener('click', () => this.closeSkillTree());
    document.getElementById('btn-st-fit')?.addEventListener('click', () => this.fitView());
    document.getElementById('btn-st-focus-active')?.addEventListener('click', () => this.focusCenterArea());
    document.getElementById('btn-st-reset')?.addEventListener('click', () => {
      const refunded = this.mgr.resetAllAllocations();
      if (refunded > 0) {
        this.showToast(`全スキルをリセットしました (+${refunded} SP返却)`, 'info');
      }
    });
    document.getElementById('btn-st-open-test')?.addEventListener('click', () => {
      this.toggleTestModal(true);
    });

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
        for (const n of this.mgr.tree.nodes) {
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
      this.camera.x = target.x;
      this.camera.y = target.y;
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
        if (this.hooks.onPlayChime) this.hooks.onPlayChime(true);
        this.showToast(`テストモード: +${amt} SP 付与！`, 'success');
      });
    });

    document.getElementById('btn-tm-grant-money')?.addEventListener('click', () => {
      if (this.hooks.onGrantMoney) {
        this.hooks.onGrantMoney(1000);
        if (this.hooks.onPlayChime) this.hooks.onPlayChime(true);
        this.showToast('テストモード: +$1000 付与！', 'success');
      }
    });

    document.getElementById('btn-tm-grant-level')?.addEventListener('click', () => {
      if (this.hooks.onGrantLevel) {
        this.hooks.onGrantLevel(5);
        if (this.hooks.onPlayChime) this.hooks.onPlayChime(true);
        this.showToast('テストモード: レベル +5！', 'success');
      }
    });

    document.getElementById('btn-tm-grant-mods')?.addEventListener('click', () => {
      if (this.hooks.onGrantMods) {
        this.hooks.onGrantMods(5);
        if (this.hooks.onPlayChime) this.hooks.onPlayChime(true);
        this.showToast('テストモード: ランダムMOD +5個 付与！', 'success');
      }
    });

    document.getElementById('btn-tm-unlock-all')?.addEventListener('click', () => {
      if (this.hooks.onUnlockAll) {
        this.hooks.onUnlockAll();
        if (this.hooks.onPlayChime) this.hooks.onPlayChime(true);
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
        if (this.hooks.onPlayChime) this.hooks.onPlayChime(true);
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
      this.hoveredNodeId = hit ? hit.id : null;
      this.canvas.style.cursor = hit ? 'pointer' : 'grab';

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
        }
      }
    });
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
    const mods = getNodeParsedModifiers(node);

    let actionHint = '隣接ノードを取得すると解放';
    let badgeText = 'LOCKED';
    if (allocated) {
      badgeText = '取得済';
      actionHint = '右クリックで解除 (+1 SP)';
    } else if (canAlloc) {
      badgeText = '取得可能';
      actionHint = '左クリックで取得 (-1 SP)';
    } else if (reachable) {
      badgeText = 'SP不足';
      actionHint = 'Shift+D のテストモードでSP付与可';
    }

    const meritHtml = node.merit
      ? `<div class="stt-merit">${esc(node.merit).replace(/\n/g, '<br>')}</div>`
      : '<div class="stt-empty">（効果未設定・接続ノード）</div>';

    const modsBadge =
      mods.length > 0
        ? `<div class="stt-active-tag">効果実装済み</div>`
        : '';

    this.tooltipEl.style.setProperty('--tt-accent', allocated ? '#ffe066' : theme.primary);
    this.tooltipEl.innerHTML = `
      <div class="stt-head">
        <span class="stt-badge">${badgeText}</span>
        <span class="stt-id">${esc(node.id)}</span>
        ${modsBadge}
      </div>
      <div class="stt-name">${esc(node.name || node.id)}</div>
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
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.pulseTime += dt;
      this._render();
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

    ctx.translate(this.viewWidth / 2, this.viewHeight / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    // 1. 薄い領域ガイド
    this._drawSectorBackdrop(ctx);

    // 2. エッジ描画
    this._drawEdges(ctx);

    // 3. ノード描画
    this._drawNodes(ctx);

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

      const aAlloc = this.mgr.isAllocated(a.id);
      const bAlloc = this.mgr.isAllocated(b.id);
      const bothAlloc = aAlloc && bAlloc;
      const frontier = (aAlloc && !bAlloc) || (!aAlloc && bAlloc);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      if (bothAlloc) {
        ctx.strokeStyle = '#ffe066';
        ctx.lineWidth = 4.2;
        ctx.shadowColor = 'rgba(255, 224, 102, 0.75)';
        ctx.shadowBlur = 12;
      } else if (frontier) {
        ctx.strokeStyle = 'rgba(110, 247, 255, 0.65)';
        ctx.lineWidth = 2.6;
      } else {
        ctx.strokeStyle = 'rgba(84, 112, 148, 0.28)';
        ctx.lineWidth = 1.8;
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawNodes(ctx) {
    const pulse = 0.55 + 0.45 * Math.sin(this.pulseTime * 4.5);
    const hasSearch = this.searchQuery.length > 0;

    for (const node of this.mgr.tree.nodes) {
      const theme = SKILL_THEMES[node.theme] || SKILL_THEMES.gun_dodge;
      const r = NODE_RADII[node.type] || 16;
      const allocated = this.mgr.isAllocated(node.id);
      const reachable = this.mgr.isReachable(node.id);
      const canAlloc = this.mgr.canAllocate(node.id);
      const isHovered = this.hoveredNodeId === node.id;
      const isSelected = this.selectedNodeId === node.id;
      const isRoot = this.mgr.isRoot(node.id);
      const hasEffect = getNodeParsedModifiers(node).length > 0;
      const isSearchMatch = hasSearch && this.searchMatchIds.has(node.id);

      ctx.save();
      ctx.translate(node.x, node.y);
      if (hasSearch && !isSearchMatch && !isHovered && !isSelected) {
        ctx.globalAlpha = 0.28;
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

      // 取得可能フロンティアのパルス輪
      if (canAlloc) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, r + 5 + pulse * 3, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba('#6ef7ff', 0.35 + pulse * 0.45);
        ctx.lineWidth = 2.4;
        ctx.stroke();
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
        grad.addColorStop(0.55, theme.primary);
        grad.addColorStop(1, theme.fill);
        ctx.fillStyle = grad;
        ctx.shadowColor = theme.primary;
        ctx.shadowBlur = 18;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (reachable) {
        ctx.fillStyle = theme.fill;
        ctx.fill();
      } else {
        ctx.fillStyle = hasEffect ? '#111a2c' : '#090e18';
        ctx.fill();
      }

      // 枠線（キーストーンは二重枠）
      const strokeColor = allocated
        ? '#ffe066'
        : reachable
          ? theme.primary
          : hasEffect
            ? hexToRgba(theme.primary, 0.62)
            : hexToRgba(theme.primary, 0.25);

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = allocated ? 3.5 : node.type === 'keystone' ? 3.2 : node.type === 'notable' ? 2.5 : 1.8;
      ctx.stroke();

      if (node.type === 'keystone') {
        ctx.beginPath();
        ctx.arc(0, 0, r - 7, 0, Math.PI * 2);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (node.type === 'notable') {
        ctx.beginPath();
        ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(allocated ? '#ffe066' : theme.primary, allocated ? 0.85 : 0.4);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // 効果実装済みマーカー（中央のひし形コア）
      if (hasEffect) {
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

      // 開始ルートノードの「START」ガイド表示
      if (isRoot && !allocated) {
        ctx.font = '800 10px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#ffe066';
        ctx.fillText('START', 0, r + 5);
      } else if (hasEffect && (this.camera.zoom >= 0.5 || isHovered || allocated || isSearchMatch)) {
        const firstLine = String(node.merit || '').split(/\r?\n/)[0].trim();
        const shortTxt = firstLine.length > 13 ? firstLine.slice(0, 12) + '…' : firstLine;
        ctx.font = '700 10px "Segoe UI", "Yu Gothic UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const tw = ctx.measureText(shortTxt).width;
        ctx.fillStyle = 'rgba(5, 9, 16, 0.82)';
        ctx.fillRect(-tw / 2 - 4, r + 4, tw + 8, 14);
        ctx.fillStyle = allocated ? '#ffe88a' : '#d7e8ff';
        ctx.fillText(shortTxt, 0, r + 5);
      }

      ctx.restore();
    }
  }
}

NS.SkillTreeUI = SkillTreeUI;
})(window.DanmakuProto = window.DanmakuProto || {});
