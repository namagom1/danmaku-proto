(function (NS) {
'use strict';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escAttr(str) {
  return esc(str).replace(/'/g, '&#39;');
}

const MISSION_NAMES = {
  1: 'M1 殲滅',
  2: 'M2 センチネル',
  3: 'M3 ミサイルマン',
  4: 'M4 破壊',
  5: 'M5 ヒーター',
  6: 'M6 スティール',
  7: 'M7 耐久',
  8: 'M8 ツイン',
  9: 'M9 占領',
  10: 'M10 コンプレッサー',
  11: 'M11 シューティングスター',
  12: 'M12 無限試験',
};

// ============================================================
// グローバル汎用マウスオーバーツールチップ（data-tip / data-tip-html）
// ============================================================
let tooltipBound = false;
function initGlobalHoverTooltip() {
  if (tooltipBound) return;
  tooltipBound = true;
  const tipEl = document.getElementById('ui-hover-tooltip');
  if (!tipEl) return;

  const ALT_HINT_HTML = '<div class="tip-alt-hint">[Alt] 長押しでツールチップを隠す</div>';
  let activeTarget = null;
  let altSuppressed = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const hide = (clearTarget = true) => {
    if (clearTarget) activeTarget = null;
    tipEl.classList.add('hidden');
  };

  const position = (cx, cy) => {
    const pad = 12;
    const rect = tipEl.getBoundingClientRect();
    let left = cx + 16;
    let top = cy + 16;
    if (left + rect.width + pad > window.innerWidth) left = cx - rect.width - 16;
    if (top + rect.height + pad > window.innerHeight) top = window.innerHeight - rect.height - pad;
    tipEl.style.left = `${Math.max(pad, left)}px`;
    tipEl.style.top = `${Math.max(pad, top)}px`;
  };

  const renderAndShow = (target, cx, cy) => {
    if (!target || !document.body.contains(target)) {
      hide(true);
      return;
    }
    const itemUid = target.getAttribute('data-tip-item-uid');
    const cmpUid = target.getAttribute('data-tip-compare-uid') || null;
    let html = null;
    if (itemUid && typeof NS._resolveItemTooltipHtml === 'function') {
      html = NS._resolveItemTooltipHtml(itemUid, cmpUid);
    } else {
      html = target.getAttribute('data-tip-html');
    }
    const txt = target.getAttribute('data-tip');
    if (html) {
      tipEl.innerHTML = `${html}${ALT_HINT_HTML}`;
    } else if (txt) {
      tipEl.innerHTML = `<div>${esc(txt)}</div>${ALT_HINT_HTML}`;
    } else {
      hide(true);
      return;
    }
    if (altSuppressed) {
      tipEl.classList.add('hidden');
      return;
    }
    tipEl.classList.remove('hidden');
    position(cx, cy);
  };

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Alt') {
      if (activeTarget && !tipEl.classList.contains('hidden')) {
        e.preventDefault();
      }
      altSuppressed = true;
      hide(false);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'Alt') {
      altSuppressed = false;
      if (activeTarget && document.body.contains(activeTarget)) {
        renderAndShow(activeTarget, lastMouseX, lastMouseY);
      }
    }
  });

  window.addEventListener('blur', () => {
    altSuppressed = false;
    hide(true);
  });

  document.addEventListener('mouseover', (e) => {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (e.altKey) altSuppressed = true;
    const target =
      e.target && e.target.closest
        ? e.target.closest('[data-tip-item-uid], [data-tip-html], [data-tip]')
        : null;
    if (!target) {
      if (activeTarget) hide(true);
      return;
    }
    if (target === activeTarget) {
      if (!altSuppressed && !e.altKey && tipEl.classList.contains('hidden')) {
        renderAndShow(target, e.clientX, e.clientY);
      }
      return;
    }
    activeTarget = target;
    renderAndShow(target, e.clientX, e.clientY);
  });

  document.addEventListener('mousemove', (e) => {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (!activeTarget) return;
    if (!document.body.contains(activeTarget)) {
      hide(true);
      return;
    }
    if (altSuppressed || e.altKey) {
      if (!tipEl.classList.contains('hidden')) hide(false);
      return;
    }
    if (tipEl.classList.contains('hidden')) {
      renderAndShow(activeTarget, e.clientX, e.clientY);
      return;
    }
    position(e.clientX, e.clientY);
  });

  document.addEventListener('mouseout', (e) => {
    if (!activeTarget) return;
    const rel = e.relatedTarget;
    if (!rel || !activeTarget.contains(rel)) {
      hide(true);
    }
  });

  document.addEventListener('mousedown', () => hide(true));
}

class EndgameUIController {
  constructor(deps) {
    this.endgame = deps.endgame;
    this.progression = deps.progression;
    this.modManager = deps.modManager;
    this.skillManager = deps.skillManager;
    this.effects = deps.effects;
    this.getSkillStats = deps.getSkillStats;
    this.showToast = deps.showToast;
    this.buildModShapePreviewHtml = deps.buildModShapePreviewHtml;
    this.buildWeaponStatsHtml = deps.buildWeaponStatsHtml;
    this.openModModal = deps.openModModal;
    this.startTrainingMode = deps.startTrainingMode;
    this.startMission = deps.startMission;
    this.onDataChanged = deps.onDataChanged;
    this.closeAllModals = deps.closeAllModals;
    NS._resolveItemTooltipHtml = (uid, cmpUid = null) => {
      const it = this.endgame.getEquipmentByUid(uid);
      if (!it) return '';
      const cmp = cmpUid ? this.endgame.getEquipmentByUid(cmpUid) : null;
      return this.buildItemTooltipHtml(it, cmp);
    };

    this.isKeyModalOpen = false;
    this.isKeyTutorialOpen = false;
    this.isPatchTutorialOpen = false;
    this.isMilestoneModalOpen = false;
    this.isPatchModalOpen = false;
    this.isFilterModalOpen = false;
    this.isArchiveModalOpen = false;
    this.archiveCategory = 'all';
    this.archiveSelectedId = 'LOG-00';
    this.archiveUnreadSnapshotIds = null;
    this.filterEditingRuleId = null;
    this.filterDraft = null;
    this.selectedPatchId = 'modify';
    this.patchTargetUid = null;
    this.patchTargetAffixIdx = 0;
    this.patchTargetCellKey = null;
    this.patchSlotFilter = 'all';
    this.patchLastResult = null;
    this.shopActiveTab = 'buy';
    this.garageSelectedSlot = 'weapon1';
    this.garageLeftTab = 'equip';
    this.garageSellMode = false;
    this.garageSelectedSellUids = new Set();
    this.garageFilterQuery = '';
    this.garageFilterAffix = 'all';
    this.garageFilterTier = 'all';
    this.garageSort = 'newest';
    this.keyFilterMission = 0;
    this.keySort = 'rank_desc';

    this._cacheDom();
    this._bindEvents();
    this._initTestSelectors();
    initGlobalHoverTooltip();
  }

  _cacheDom() {
    this.el = {
      baseStargazerText: document.getElementById('base-stargazer-text'),
      stSgPill: document.getElementById('st-sg-pill'),
      stSgValue: document.getElementById('st-sg-value'),
      facilitySubMilestone: document.getElementById('facility-sub-milestone'),
      btnOpenMilestones: document.getElementById('btn-open-milestones'),
      btnOpenPatchTerminal: document.getElementById('btn-open-patch-terminal'),
      facilitySubPatch: document.getElementById('facility-sub-patch'),
      btnOpenItemFilter: document.getElementById('btn-open-item-filter'),
      facilitySubFilter: document.getElementById('facility-sub-filter'),
      itemFilterModal: document.getElementById('item-filter-modal'),
      btnIfClose: document.getElementById('btn-if-close'),
      btnIfMasterToggle: document.getElementById('btn-if-master-toggle'),
      btnIfApplyNow: document.getElementById('btn-if-apply-now'),
      btnIfExport: document.getElementById('btn-if-export'),
      btnIfImport: document.getElementById('btn-if-import'),
      btnIfNewRule: document.getElementById('btn-if-new-rule'),
      ifPreviewText: document.getElementById('if-preview-text'),
      ifRuleList: document.getElementById('if-rule-list'),
      ifRuleEditor: document.getElementById('if-rule-editor'),
      btnOpenArchive: document.getElementById('btn-open-archive'),
      facilitySubKeys: document.getElementById('facility-sub-keys'),
      baseArchiveDot: document.getElementById('base-archive-dot'),
      baseArchiveDotText: document.getElementById('base-archive-dot-text'),
      facilitySubArchive: document.getElementById('facility-sub-archive'),
      archiveModal: document.getElementById('archive-modal'),
      btnArchiveSort: document.getElementById('btn-archive-sort'),
      btnArchiveClose: document.getElementById('btn-archive-close'),
      archiveTabs: document.getElementById('archive-tabs'),
      archiveProgressText: document.getElementById('archive-progress-text'),
      archiveBarFill: document.getElementById('archive-bar-fill'),
      archiveList: document.getElementById('archive-list'),
      archiveReader: document.getElementById('archive-reader'),
      patchModal: document.getElementById('patch-terminal-modal'),
      btnPatchClose: document.getElementById('btn-patch-close'),
      btnOpenPatchTutorial: document.getElementById('btn-open-patch-tutorial'),
      patchTutorialModal: document.getElementById('patch-tutorial-modal'),
      btnPatchTutClose: document.getElementById('btn-patch-tut-close'),
      patchCurrencyList: document.getElementById('patch-currency-list'),
      patchSlotFilter: document.getElementById('patch-slot-filter'),
      patchEquipList: document.getElementById('patch-equip-list'),
      patchWorkbench: document.getElementById('patch-workbench'),

      keySlotSection: document.getElementById('key-slot-section'),
      keySlotBar: document.getElementById('key-slot-bar'),
      keySlotTitle: document.getElementById('key-slot-title'),
      keySlotMods: document.getElementById('key-slot-mods'),
      btnOpenKeyModal: document.getElementById('btn-open-key-modal'),
      btnEjectKey: document.getElementById('btn-eject-key'),
      btnOpenKeyTutorial: document.getElementById('btn-open-key-tutorial'),

      keyModal: document.getElementById('key-modal'),
      btnKeyModalClose: document.getElementById('btn-key-modal-close'),
      keyFilterMission: document.getElementById('key-filter-mission'),
      keySortSelect: document.getElementById('key-sort-select'),
      btnKeyModalEject: document.getElementById('btn-key-modal-eject'),
      keyModalList: document.getElementById('key-modal-list'),

      keyTutorialModal: document.getElementById('key-tutorial-modal'),
      btnKeyTutClose: document.getElementById('btn-key-tut-close'),

      milestoneModal: document.getElementById('milestone-modal'),
      btnMilestoneClose: document.getElementById('btn-milestone-close'),
      milestoneSummaryBox: document.getElementById('milestone-summary-box'),
      milestoneList: document.getElementById('milestone-list'),

      shopMoneyText: document.getElementById('shop-money-text'),
      shopNotifyBanner: document.getElementById('shop-notify-banner'),
      shopTabContent: document.getElementById('shop-tab-content'),
      btnShopTabEnhance: document.getElementById('btn-shop-tab-enhance'),
      btnShopTabMods: document.getElementById('btn-shop-tab-mods'),
      btnShopTabIrregular: document.getElementById('btn-shop-tab-irregular'),

      garageLiveStrip: document.getElementById('garage-live-strip'),
      garageEquipPane: document.getElementById('garage-equip-pane'),
      garageStatsPane: document.getElementById('garage-stats-pane'),
      garagePaperdoll: document.getElementById('garage-paperdoll'),
      garageLoadoutBox: document.getElementById('garage-loadout-box'),
      garageInvTitle: document.getElementById('garage-inv-title'),
      garageList: document.getElementById('garage-list'),
      btnStartTraining: document.getElementById('btn-start-training'),
      btnGarageStripMods: document.getElementById('btn-garage-strip-mods'),
      btnGarageToggleSell: document.getElementById('btn-garage-toggle-sell'),
      btnGarageClearNew: document.getElementById('btn-garage-clear-new'),
      garageFilterSearch: document.getElementById('garage-filter-search'),
      garageFilterAffix: document.getElementById('garage-filter-affix-count'),
      garageFilterTier: document.getElementById('garage-filter-max-tier'),
      garageSortSelect: document.getElementById('garage-sort-select'),
      garageBulkSellBar: document.getElementById('garage-bulk-sell-bar'),
      garageSellCountText: document.getElementById('garage-sell-count-text'),
      btnGarageSellSelectFiltered: document.getElementById('btn-garage-sell-select-filtered'),
      btnGarageSellClear: document.getElementById('btn-garage-sell-clear'),
      btnGarageSellExec: document.getElementById('btn-garage-sell-exec'),

      tmKeyMission: document.getElementById('tm-key-mission'),
      tmKeyRank: document.getElementById('tm-key-rank'),
      tmKeyModCount: document.getElementById('tm-key-modcount'),
      btnTmGenKey: document.getElementById('btn-tm-gen-key'),
      btnTmGenKeySet: document.getElementById('btn-tm-gen-key-set'),
      btnTmGenUberKey: document.getElementById('btn-tm-gen-uber-key'),
      btnTmGenUberAll: document.getElementById('btn-tm-gen-uber-all'),
      tmMsRank: document.getElementById('tm-ms-rank'),
      btnTmCompleteMs: document.getElementById('btn-tm-complete-ms'),
      btnTmCompleteAll16: document.getElementById('btn-tm-complete-all-16'),
      btnTmGrantSg: document.getElementById('btn-tm-grant-sg'),
      btnTmGrantPatches: document.getElementById('btn-tm-grant-patches'),
      btnTmGrantShards: document.getElementById('btn-tm-grant-shards'),
      tmSgPresetGrid: document.getElementById('tm-sg-preset-grid'),
      btnTmGenUniqueAll: document.getElementById('btn-tm-gen-unique-all'),
      tmUniqueSelect: document.getElementById('tm-unique-select'),
      btnTmGenUniqueOne: document.getElementById('btn-tm-gen-unique-one'),
      btnTmGenUniqueRand: document.getElementById('btn-tm-gen-unique-rand'),
      tmEqBase: document.getElementById('tm-eq-base'),
      tmEqRank: document.getElementById('tm-eq-rank'),
      tmEqAffixCount: document.getElementById('tm-eq-affix-count'),
      tmEqEnhance: document.getElementById('tm-eq-enhance'),
      btnTmGenEquip: document.getElementById('btn-tm-gen-equip'),
      tmEditEquipSelect: document.getElementById('tm-edit-equip-select'),
      tmEditEquipEnh: document.getElementById('tm-edit-equip-enh'),
      btnTmEditEquipEnhSave: document.getElementById('btn-tm-edit-equip-enh-save'),
      tmEditEquipAffixes: document.getElementById('tm-edit-equip-affixes'),
      tmAddAffixId: document.getElementById('tm-add-affix-id'),
      tmAddAffixTier: document.getElementById('tm-add-affix-tier'),
      tmAddAffixVal: document.getElementById('tm-add-affix-val'),
      btnTmAddAffix: document.getElementById('btn-tm-add-affix'),
      tmEditKeySelect: document.getElementById('tm-edit-key-select'),
      tmEditKeyMods: document.getElementById('tm-edit-key-mods'),
      tmAddKeyDown: document.getElementById('tm-add-key-down'),
      tmAddKeyDownVal: document.getElementById('tm-add-key-down-val'),
      tmAddKeyUp: document.getElementById('tm-add-key-up'),
      tmAddKeyUpVal: document.getElementById('tm-add-key-up-val'),
      btnTmAddKeyMod: document.getElementById('btn-tm-add-key-mod'),
    };
  }

  hasAnyOpenModal() {
    return (
      this.isKeyModalOpen ||
      this.isKeyTutorialOpen ||
      this.isPatchTutorialOpen ||
      this.isMilestoneModalOpen ||
      this.isPatchModalOpen ||
      this.isFilterModalOpen ||
      this.isArchiveModalOpen
    );
  }

  closeModals() {
    this.isKeyModalOpen = false;
    this.isKeyTutorialOpen = false;
    this.isPatchTutorialOpen = false;
    this.isMilestoneModalOpen = false;
    this.isPatchModalOpen = false;
    this.isFilterModalOpen = false;
    this.isArchiveModalOpen = false;
    this.el.keyModal?.classList.add('hidden');
    this.el.keyTutorialModal?.classList.add('hidden');
    this.el.patchTutorialModal?.classList.add('hidden');
    this.el.milestoneModal?.classList.add('hidden');
    this.el.patchModal?.classList.add('hidden');
    this.el.itemFilterModal?.classList.add('hidden');
    this.el.archiveModal?.classList.add('hidden');
    document.getElementById('ui-hover-tooltip')?.classList.add('hidden');
  }

  openArchiveModal() {
    if (this.closeAllModals) this.closeAllModals();
    this.isArchiveModalOpen = true;
    const unlocked = this.endgame.getUnlockedArchiveLogs(this.progression);
    // 新着タブ用スナップショットを最新未読状態で初期化
    this.archiveUnreadSnapshotIds = new Set(
      unlocked.filter((l) => !this.endgame.readArchiveIds.has(l.id)).map((l) => l.id)
    );
    // 未読ログがあればそれを自動選択、なければ最後に解放されたログを選択
    const firstUnread = unlocked.find((l) => !this.endgame.readArchiveIds.has(l.id));
    if (firstUnread) {
      this.archiveSelectedId = firstUnread.id;
    } else if (!unlocked.some((l) => l.id === this.archiveSelectedId) && unlocked.length > 0) {
      this.archiveSelectedId = unlocked[unlocked.length - 1].id;
    }
    this.renderArchiveModal();
    this.el.archiveModal?.classList.remove('hidden');
  }

  openItemFilterModal() {
    if (this.closeAllModals) this.closeAllModals();
    this.isFilterModalOpen = true;
    if (!this.filterDraft) {
      const first = this.endgame.itemFilter.rules[0];
      if (first) {
        this.filterEditingRuleId = first.id;
        this.filterDraft = JSON.parse(JSON.stringify(first));
      } else {
        this._startNewFilterDraft('equip');
      }
    }
    this.renderItemFilterModal();
    this.el.itemFilterModal?.classList.remove('hidden');
  }

  _startNewFilterDraft(category = 'equip') {
    this.filterEditingRuleId = null;
    this.filterDraft = {
      id: null,
      name: '',
      enabled: true,
      category,
      action: 'sell',
      cond: {},
    };
  }

  openPatchModal() {
    if (this.closeAllModals) this.closeAllModals();
    this.isPatchModalOpen = true;
    this.patchLastResult = null;
    this.renderPatchModal();
    this.el.patchModal?.classList.remove('hidden');
  }

  openKeyModal(missionFilter = 0) {
    if (this.closeAllModals) this.closeAllModals();
    this.keyFilterMission = Math.max(0, Math.min(11, Number(missionFilter) || 0));
    if (this.el.keyFilterMission) this.el.keyFilterMission.value = String(this.keyFilterMission);
    this.isKeyModalOpen = true;
    this.renderKeyModal();
    this.el.keyModal?.classList.remove('hidden');
  }

  openKeyTutorial() {
    if (this.closeAllModals) this.closeAllModals();
    this.isKeyTutorialOpen = true;
    this.endgame.keyTutorialSeen = true;
    this.endgame._save();
    this.el.keyTutorialModal?.classList.remove('hidden');
  }

  openPatchTutorial() {
    if (this.closeAllModals) this.closeAllModals();
    this.isPatchTutorialOpen = true;
    this.endgame.patchTutorialSeen = true;
    this.endgame._save();
    this.el.patchTutorialModal?.classList.remove('hidden');
  }

  openMilestoneModal() {
    if (this.closeAllModals) this.closeAllModals();
    this.isMilestoneModalOpen = true;
    this.renderMilestoneModal();
    this.el.milestoneModal?.classList.remove('hidden');
  }

  _initTestSelectors() {
    const rankOpts = Array.from({ length: NS.MAX_KEY_RANK }, (_, i) => {
      const r = i + 1;
      return `<option value="${r}">Rank ${NS.toRoman(r)} (${r})</option>`;
    }).join('');
    if (this.el.tmKeyRank) this.el.tmKeyRank.innerHTML = rankOpts;
    if (this.el.tmEqRank) this.el.tmEqRank.innerHTML = rankOpts;
    if (this.el.tmMsRank) {
      this.el.tmMsRank.innerHTML = `<option value="0">通常 (M1-M11)</option>` + rankOpts;
    }
    if (this.el.tmAddAffixId && NS.EQUIP_AFFIX_POOL) {
      this.el.tmAddAffixId.innerHTML = NS.EQUIP_AFFIX_POOL.map(
        (a) => `<option value="${a.id}">${a.weaponOnly ? '[武器限定] ' : ''}${a.label}</option>`
      ).join('');
    }
    if (this.el.tmAddKeyDown && NS.KEY_DOWNSIDE_POOL) {
      this.el.tmAddKeyDown.innerHTML = NS.KEY_DOWNSIDE_POOL.map(
        (d) => `<option value="${d.id}">不利: ${d.label}</option>`
      ).join('');
    }
    if (this.el.tmAddKeyUp && NS.KEY_UPSIDE_POOL) {
      this.el.tmAddKeyUp.innerHTML = NS.KEY_UPSIDE_POOL.map(
        (u) => `<option value="${u.id}">有利: ${u.label}</option>`
      ).join('');
    }
    if (this.el.tmUniqueSelect && Array.isArray(NS.UNIQUE_EQUIPMENT_LIST)) {
      this.el.tmUniqueSelect.innerHTML = NS.UNIQUE_EQUIPMENT_LIST.map(
        (u) => `<option value="${escAttr(u.id)}">[${esc(u.categoryLabel)}] ★ ${esc(u.name)}</option>`
      ).join('');
    }
  }

  _bindEvents() {
    const e = this.el;
    e.btnOpenKeyModal?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openKeyModal(0);
    });
    e.btnEjectKey?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.endgame.ejectAllKeys();
      this.onDataChanged();
    });
    e.btnOpenKeyTutorial?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openKeyTutorial();
    });
    e.btnKeyTutClose?.addEventListener('click', () => this.closeModals());
    e.keyTutorialModal?.addEventListener('click', (ev) => {
      if (ev.target === e.keyTutorialModal) this.closeModals();
    });

    e.btnKeyModalClose?.addEventListener('click', () => this.closeModals());
    e.keyModal?.addEventListener('click', (ev) => {
      if (ev.target === e.keyModal) this.closeModals();
    });

    document.querySelectorAll('[data-garage-left-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.garageLeftTab = btn.dataset.garageLeftTab || 'equip';
        this.renderGarageModal();
      });
    });
    e.keyFilterMission?.addEventListener('change', () => {
      this.keyFilterMission = Number(e.keyFilterMission.value) || 0;
      this.renderKeyModal();
    });
    e.keySortSelect?.addEventListener('change', () => {
      this.keySort = e.keySortSelect.value || 'rank_desc';
      this.renderKeyModal();
    });
    e.btnKeyModalEject?.addEventListener('click', () => {
      if (this.keyFilterMission > 0) {
        this.endgame.ejectKeyForMission(this.keyFilterMission);
        this.endgame.ejectUberKeyForMission(this.keyFilterMission);
      } else {
        this.endgame.ejectAllKeys();
      }
      this.renderKeyModal();
      this.onDataChanged();
    });

    e.btnOpenMilestones?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openMilestoneModal();
    });
    e.btnOpenPatchTerminal?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openPatchModal();
    });
    e.btnOpenItemFilter?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openItemFilterModal();
    });
    e.btnOpenArchive?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openArchiveModal();
    });
    e.btnArchiveClose?.addEventListener('click', () => this.closeModals());
    e.archiveModal?.addEventListener('click', (ev) => {
      if (ev.target === e.archiveModal) this.closeModals();
    });
    e.btnIfClose?.addEventListener('click', () => this.closeModals());
    e.itemFilterModal?.addEventListener('click', (ev) => {
      if (ev.target === e.itemFilterModal) this.closeModals();
    });
    e.btnIfMasterToggle?.addEventListener('click', () => {
      this.endgame.setItemFilterEnabled(!this.endgame.itemFilter.enabled);
      this.renderItemFilterModal();
      this.onDataChanged();
    });
    e.btnIfApplyNow?.addEventListener('click', () => {
      const res = this.endgame.applyItemFilterToInventory(this.progression, this.modManager);
      if (res.totalSold > 0) {
        const shardTxt = res.totalShards > 0 ? ` / +❖${res.totalShards.toLocaleString()}` : '';
        this.showToast(
          `フィルター一括売却: 装備${res.equipSold} / キー${res.keySold} / MOD${res.modSold} (+$${res.totalGold.toLocaleString()}${shardTxt})`,
          'success'
        );
        this.renderItemFilterModal();
        this.onDataChanged();
      } else {
        this.showToast('現在のルールで売却対象となる所持品はありません', 'info');
      }
    });
    e.btnIfNewRule?.addEventListener('click', () => {
      this._startNewFilterDraft(this.filterDraft?.category || 'equip');
      this.renderItemFilterModal();
    });
    document.querySelectorAll('[data-if-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.ifPreset;
        if (!window.confirm('現在のルール一覧をプリセットで上書きしますか？')) return;
        if (this.endgame.applyItemFilterPreset(key)) {
          const first = this.endgame.itemFilter.rules[0];
          if (first) {
            this.filterEditingRuleId = first.id;
            this.filterDraft = JSON.parse(JSON.stringify(first));
          } else {
            this._startNewFilterDraft('equip');
          }
          this.showToast('アイテムフィルタープリセットを読み込みました', 'success');
          this.renderItemFilterModal();
          this.onDataChanged();
        }
      });
    });
    e.btnIfExport?.addEventListener('click', () => {
      const txt = this.endgame.exportItemFilterJson();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(
          () => this.showToast('フィルターJSONをクリップボードへコピーしました', 'success'),
          () => window.prompt('フィルターJSONをコピーしてください：', txt)
        );
      } else {
        window.prompt('フィルターJSONをコピーしてください：', txt);
      }
    });
    e.btnIfImport?.addEventListener('click', () => {
      const input = window.prompt('インポートするフィルターJSONを貼り付けてください：');
      if (!input) return;
      const res = this.endgame.importItemFilterJson(input);
      if (res.ok) {
        const first = this.endgame.itemFilter.rules[0];
        if (first) {
          this.filterEditingRuleId = first.id;
          this.filterDraft = JSON.parse(JSON.stringify(first));
        } else {
          this._startNewFilterDraft('equip');
        }
        this.showToast(`フィルターを読込しました（ルール ${res.count}件）`, 'success');
        this.renderItemFilterModal();
        this.onDataChanged();
      } else {
        this.showToast('JSONの形式が正しくありません', 'error');
      }
    });
    e.btnPatchClose?.addEventListener('click', () => this.closeModals());
    e.btnOpenPatchTutorial?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openPatchTutorial();
    });
    e.btnPatchTutClose?.addEventListener('click', () => this.closeModals());
    e.patchTutorialModal?.addEventListener('click', (ev) => {
      if (ev.target === e.patchTutorialModal) this.closeModals();
    });
    e.patchModal?.addEventListener('click', (ev) => {
      if (ev.target === e.patchModal) this.closeModals();
    });
    e.patchSlotFilter?.addEventListener('change', () => {
      this.patchSlotFilter = e.patchSlotFilter.value || 'all';
      this.renderPatchModal();
    });
    e.btnMilestoneClose?.addEventListener('click', () => this.closeModals());
    e.milestoneModal?.addEventListener('click', (ev) => {
      if (ev.target === e.milestoneModal) this.closeModals();
    });

    document.querySelectorAll('[data-shop-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.shopTab;
        if (tab === 'enhance' && !this.endgame.isEnhanceUnlocked()) return;
        if (tab === 'mods' && !this.endgame.isModShopUnlocked(this.progression)) return;
        if (tab === 'irregular' && !this.endgame.isIrregularModUnlocked()) return;
        this.shopActiveTab = tab;
        this.renderShopModal();
      });
    });

    e.btnStartTraining?.addEventListener('click', () => {
      this.effects.unlockAudio();
      if (this.startTrainingMode) this.startTrainingMode();
    });
    e.btnGarageStripMods?.addEventListener('click', () => {
      if (!this.modManager || typeof this.modManager.stripModsFromUnequipped !== 'function') return;
      const eqUids = new Set(Object.values(this.endgame.equippedSlots || {}).filter(Boolean));
      const res = this.modManager.stripModsFromUnequipped(eqUids);
      this.effects.unlockAudio();
      if (res.removedMods > 0) {
        this.effects.playUiCancel();
        this.showToast(`未装備の装備品 ${res.affectedWeapons}個から MOD ${res.removedMods}個を回収しました`, 'success');
        this.renderGarageModal();
        this.onDataChanged();
      } else {
        this.effects.playUiClick();
        this.showToast('未装備の装備品に装着中のMODはありません', 'info');
      }
    });
    e.btnGarageToggleSell?.addEventListener('click', () => {
      this.garageSellMode = !this.garageSellMode;
      this.garageSelectedSellUids.clear();
      this.renderGarageModal();
    });
    e.btnGarageClearNew?.addEventListener('click', () => {
      this.endgame.markEquipmentSeen(null);
      this.renderGarageModal();
    });
    e.garageFilterSearch?.addEventListener('input', () => {
      this.garageFilterQuery = e.garageFilterSearch.value || '';
      this.renderGarageModal();
    });
    e.garageFilterAffix?.addEventListener('change', () => {
      this.garageFilterAffix = e.garageFilterAffix.value || 'all';
      this.renderGarageModal();
    });
    e.garageFilterTier?.addEventListener('change', () => {
      this.garageFilterTier = e.garageFilterTier.value || 'all';
      this.renderGarageModal();
    });
    e.garageSortSelect?.addEventListener('change', () => {
      this.garageSort = e.garageSortSelect.value || 'newest';
      this.renderGarageModal();
    });
    e.btnGarageSellSelectFiltered?.addEventListener('click', () => {
      const items = this._getFilteredGarageItems();
      for (const item of items) {
        if (!this.endgame.isEquipmentEquipped(item.uid) && !item.locked) {
          this.garageSelectedSellUids.add(item.uid);
        }
      }
      this.renderGarageModal();
    });
    e.btnGarageSellClear?.addEventListener('click', () => {
      this.garageSelectedSellUids.clear();
      this.renderGarageModal();
    });
    e.btnGarageSellExec?.addEventListener('click', () => {
      if (this.garageSelectedSellUids.size === 0) return;
      const targetUids = Array.from(this.garageSelectedSellUids);
      const res = this.endgame.sellEquipment(targetUids);
      if (res.soldCount > 0) {
        for (const uid of targetUids) {
          if (!this.endgame.getEquipmentByUid(uid)) {
            this.modManager.unequipAllForWeapon(uid);
          }
        }
        this.progression.addMoney(res.totalGold);
        this.garageSelectedSellUids.clear();
        this.showToast(`装備 ${res.soldCount}個を売却（+$${res.totalGold.toLocaleString()}）`, 'success');
        this.renderGarageModal();
        this.onDataChanged();
      }
    });

    // テストメニュー拡張イベント
    const grantBigGold = (amt) => {
      this.progression.addMoney(amt);
      this.showToast(`テスト: +$${amt.toLocaleString()}`, 'success');
      this.onDataChanged();
    };
    document.getElementById('btn-tm-grant-money-10k')?.addEventListener('click', () => grantBigGold(10000));
    document.getElementById('btn-tm-grant-money-100k')?.addEventListener('click', () => grantBigGold(100000));
    document.getElementById('btn-tm-grant-money-1m')?.addEventListener('click', () => grantBigGold(1000000));

    e.btnTmGenKey?.addEventListener('click', () => {
      const mId = Number(e.tmKeyMission?.value) || 1;
      const rank = Number(e.tmKeyRank?.value) || 1;
      const mcRaw = Number(e.tmKeyModCount?.value);
      const key = this.endgame.createMissionKey(mId, rank, mcRaw >= 0 ? mcRaw : null);
      this.endgame.insertKey(key.uid);
      this.showToast(`生成＆挿入: ${this.endgame.getKeyDisplayName(key)}`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGenKeySet?.addEventListener('click', () => {
      for (const r of [1, 4, 8, 12, 16]) {
        this.endgame.createMissionKey(1, r);
        this.endgame.createMissionKey(9, r);
      }
      this.showToast('M1/M9 キー (Rank I〜XVI) 計10個を生成！', 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGenUberKey?.addEventListener('click', () => {
      const mId = Number(e.tmKeyMission?.value) || 2;
      if (!NS.UBER_BOSS_MISSIONS || !NS.UBER_BOSS_MISSIONS.has(mId)) {
        this.showToast('UBERキーはボスミッション (M2/M3/M5/M6/M8/M10/M11) のみ生成できます', 'error');
        return;
      }
      const key = this.endgame.createUberKey(mId);
      if (key) {
        this.endgame.insertKey(key.uid);
        this.showToast(`生成＆挿入: ${this.endgame.getKeyDisplayName(key)}`, 'success');
        this.renderTestEditors();
        this.onDataChanged();
      }
    });

    e.btnTmGenUberAll?.addEventListener('click', () => {
      const list = Array.from(NS.UBER_BOSS_MISSIONS || [2, 3, 5, 6, 8, 10, 11]);
      for (const mId of list) {
        this.endgame.createUberKey(mId);
      }
      this.showToast(`全${list.length}種のUBERキーを生成しました！`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmCompleteMs?.addEventListener('click', () => {
      const rank = Number(e.tmMsRank?.value) || 0;
      const achieved = this.endgame.forceCompleteRankMilestone(rank, this.progression, this.skillManager);
      if (rank === 0 && this.endgame.keys.length === 0) {
        this.endgame.createMissionKey(1, 1);
      }
      const label = rank === 0 ? '通常 M1-M11' : `Rank ${NS.toRoman(rank)} M1-M11`;
      this.showToast(`${label} 達成！（新規マイルストーン ${achieved.length}件）`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
      if (achieved.some((m) => m.stage === 3) && !this.endgame.patchTutorialSeen) {
        this.openPatchTutorial();
      }
    });

    e.btnTmCompleteAll16?.addEventListener('click', () => {
      const achieved = this.endgame.forceCompleteRankMilestone(16, this.progression, this.skillManager);
      if (this.endgame.keys.length === 0) {
        this.endgame.createMissionKey(1, 16);
      }
      this.showToast(`全ミッション Normal〜Rank XVI 完全制覇！（新規マイルストーン ${achieved.length}件）`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGrantSg?.addEventListener('click', () => {
      this.endgame.stargazerPoints += 1;
      this.endgame._save();
      this.endgame._emit();
      this.showToast(`スターゲイザーPt +1（現在 ${this.endgame.stargazerPoints} Pt）`, 'success');
      this.onDataChanged();
    });

    e.btnTmGrantPatches?.addEventListener('click', () => {
      this.endgame.grantAllPatches(10);
      this.showToast('パッチ全5種を +10 個ずつ付与しました！', 'success');
      this.onDataChanged();
    });

    e.btnTmGrantShards?.addEventListener('click', () => {
      if (this.modManager && typeof this.modManager.addDataShards === 'function') {
        const total = this.modManager.addDataShards(500);
        this.showToast(`❖ データシャード +500 付与！（現在 ${total.toLocaleString()}）`, 'success');
        this.onDataChanged();
      }
    });

    if (e.tmSgPresetGrid && typeof this.endgame.getStargazerTestPresets === 'function') {
      const presets = this.endgame.getStargazerTestPresets();
      e.tmSgPresetGrid.innerHTML = presets
        .map(
          (p) =>
            `<button type="button" class="st-btn" data-tm-sg-preset="${escAttr(p.id)}" style="border-color:${p.color};color:#f3f8ff;font-size:11px;padding:4px 9px;">★ ${esc(p.label)}</button>`
        )
        .join('');
      e.tmSgPresetGrid.querySelectorAll('[data-tm-sg-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sgId = btn.dataset.tmSgPreset;
          const res = this.endgame.applyStargazerTestPreset(
            sgId,
            this.skillManager,
            this.progression,
            this.modManager
          );
          if (res.ok) {
            this.showToast(
              `★ 最強セット適用：「${res.preset.label}」（ツリー${res.appliedNodes}個＋理想T1＋武器+10＋12枠MOD ${res.totalModsPlaced}個）`,
              'success'
            );
            this.renderTestEditors();
            this.renderGarageModal();
            this.onDataChanged();
          }
        });
      });
    }

    e.btnTmGenUniqueAll?.addEventListener('click', () => {
      const created = this.endgame.generateAllUniqueTestSet();
      this.showToast(
        `★ 全${created.length}種のユニーク装備一式（コンセプト理想T1・武器+10・MOD全12枠）を生成しました！`,
        'success'
      );
      this.renderTestEditors();
      this.renderGarageModal();
      this.onDataChanged();
    });

    e.btnTmGenUniqueOne?.addEventListener('click', () => {
      const uid = e.tmUniqueSelect?.value;
      if (!uid) return;
      const item = this.endgame.generateConceptUniqueTestItem(uid);
      if (item) {
        this.showToast(`★ ユニーク理想生成: ${this.endgame.getEquipmentDisplayName(item)}`, 'success');
        this.renderTestEditors();
        this.renderGarageModal();
        this.onDataChanged();
      }
    });

    e.btnTmGenUniqueRand?.addEventListener('click', () => {
      const uid = e.tmUniqueSelect?.value;
      if (!uid) return;
      const item = this.endgame.generateUniqueEquipment(uid, NS.MAX_KEY_RANK);
      if (item) {
        this.showToast(`★ ユニーク生成: ${this.endgame.getEquipmentDisplayName(item)}`, 'success');
        this.renderTestEditors();
        this.renderGarageModal();
        this.onDataChanged();
      }
    });

    e.btnTmGenEquip?.addEventListener('click', () => {
      const baseId = e.tmEqBase?.value || 'saber';
      const rank = Number(e.tmEqRank?.value) || 1;
      const countRaw = Number(e.tmEqAffixCount?.value);
      const enh = Math.max(0, Math.floor(Number(e.tmEqEnhance?.value) || 0));
      const item = this.endgame.generateEquipmentDrop(rank, {
        baseId,
        forceAffixCount: countRaw >= 0 ? countRaw : undefined,
        enhanceLevel: enh,
      });
      this.showToast(`装備生成: ${this.endgame.getEquipmentDisplayName(item)}`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.tmEditEquipSelect?.addEventListener('change', () => this.renderTestEquipEditorBody());
    e.btnTmEditEquipEnhSave?.addEventListener('click', () => {
      const uid = e.tmEditEquipSelect?.value;
      const item = this.endgame.getEquipmentByUid(uid);
      if (!item) return;
      item.enhanceLevel = Math.max(0, Math.floor(Number(e.tmEditEquipEnh?.value) || 0));
      this.endgame._save();
      this.endgame._emit();
      this.showToast(`強化値 +${item.enhanceLevel} 適用`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmAddAffix?.addEventListener('click', () => {
      const uid = e.tmEditEquipSelect?.value;
      const item = this.endgame.getEquipmentByUid(uid);
      if (!item) return;
      const affixId = e.tmAddAffixId?.value;
      const tier = Math.max(1, Math.min(5, Number(e.tmAddAffixTier?.value) || 1));
      const val = Number(e.tmAddAffixVal?.value) || 1;
      if (!Array.isArray(item.affixes)) item.affixes = [];
      item.affixes.push({ id: affixId, tier, value: val });
      this.endgame._save();
      this.endgame._emit();
      this.showToast('補正を追加しました', 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.tmEditKeySelect?.addEventListener('change', () => this.renderTestKeyEditorBody());
    e.btnTmAddKeyMod?.addEventListener('click', () => {
      const uid = e.tmEditKeySelect?.value;
      const keyObj = this.endgame.getKeyByUid(uid);
      if (!keyObj) return;
      if (!Array.isArray(keyObj.mods)) keyObj.mods = [];
      keyObj.mods.push({
        downside: { id: e.tmAddKeyDown?.value || 'enemyHpPct', value: Number(e.tmAddKeyDownVal?.value) || 20 },
        upside: { id: e.tmAddKeyUp?.value || 'goldGainPct', value: Number(e.tmAddKeyUpVal?.value) || 30 },
      });
      this.endgame._save();
      this.endgame._emit();
      this.showToast('キー補正を追加しました', 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });
  }

  // ==========================================================
  // 共通ツールチップHTMLビルダー
  // ==========================================================
  buildKeyTooltipHtml(keyObj) {
    if (!keyObj) return '';
    const sc = NS.getKeyRankScaling(keyObj.rank, keyObj.mods, keyObj.missionId, Boolean(keyObj.isUber));
    if (keyObj.isUber) {
      return (
        `<div class="tip-title" style="color:#e9d5ff;">★ UBER KEY // ${esc(MISSION_NAMES[keyObj.missionId] || `M${keyObj.missionId}`)}</div>` +
        `<div class="tip-sub" style="color:#d8b4fe;">通常キー別枠（消費型・同種キー残存時は自動で再挿入） / キー補正無効 / イベントなし</div>` +
        `<div style="font-size:11px;color:#f3e8ff;line-height:1.55;">` +
        `・序盤の雑魚戦を省略し、<b>極限強化UBERボス</b>と直接交戦<br>` +
        `・全UBERボスの基礎耐久を<b>最終試験官級</b>へ統一（基準比 x${sc.hpMult.toFixed(1)}）<br>` +
        `・敵の永続バフ：<b>ダメージ軽減貫通 +15%</b> ／ <b>すべての行動速度 +20%</b><br>` +
        `・連続攻撃化・射出数増強・超強化デバフ＆状態異常を使用<br>` +
        `・撃破で<b style="color:#fde047;">★黄金ユニーク装備</b>をランダム確定ドロップ（1個以上）` +
        `</div>` +
        `<div class="tip-sep"></div>` +
        `<div style="font-size:11px;color:#6ee7b7;">報酬倍率 x${sc.rewardMult.toFixed(1)} / 装備・パッチドロップ大幅強化</div>`
      );
    }
    const upPct = Math.round(this.endgame.getUpperRankKeyChance(keyObj.rank, 'boss') * 100);
    const clearedAtRank = this.endgame.getRankClearedSet(keyObj.rank).size;
    const modsHtml =
      keyObj.mods && keyObj.mods.length > 0
        ? keyObj.mods
            .map(
              (p) =>
                `<div><span class="key-mod-down">▼ ${esc(NS.formatKeyDownside(p.downside))}</span></div>` +
                `<div><span class="key-mod-up">▲ ${esc(NS.formatKeyUpside(p.upside))}</span></div>`
            )
            .join('<div class="tip-sep"></div>')
        : '<div style="color:#8aa5c9;">追加補正なし</div>';
    const keyFlavor = typeof NS.getMissionKeyFlavor === 'function' ? NS.getMissionKeyFlavor(keyObj) : null;
    const flavorHtml = keyFlavor
      ? `<div class="tip-sep"></div>` +
        `<div style="font-size:10px;color:#7dd3fc;font-weight:700;">${esc(keyFlavor.header)}</div>` +
        `<div style="font-size:10.5px;color:#93b4d8;font-style:italic;margin-top:2px;">${esc(keyFlavor.note)}</div>`
      : '';
    return (
      `<div class="tip-title">🔑 ${esc(MISSION_NAMES[keyObj.missionId] || `M${keyObj.missionId}`)} — Rank ${NS.toRoman(keyObj.rank)}</div>` +
      `<div class="tip-sub">敵ライフ x${sc.hpMult.toFixed(2)} / 攻撃 x${sc.damageMult.toFixed(2)} / 湧き上限+${sc.extraConcurrentMobs} / 報酬 x${sc.rewardMult.toFixed(2)}</div>` +
      modsHtml +
      `<div class="tip-sep"></div>` +
      `<div style="font-size:10.5px;color:#a5b4fc;">Rank ${NS.toRoman(keyObj.rank)} 制覇: ${clearedAtRank}/11（上位キー率 約${upPct}%）</div>` +
      flavorHtml
    );
  }

  buildItemTooltipHtml(item, compareItem = null) {
    if (!item) return '';
    const eg = this.endgame;
    const isWeapon = eg.isWeaponBaseId(item.baseId);
    const baseSpec = eg.getBaseCatalogItem(item.baseId);
    const effSpec = isWeapon ? eg.getEffectiveWeaponSpec(item) : null;
    const sellPrice = eg.getEquipmentSellPrice(item);
    const skStats = this.getSkillStats();

    const cmpItem = compareItem && compareItem.uid !== item.uid ? compareItem : null;
    const cmpEffSpec = cmpItem && eg.isWeaponBaseId(cmpItem.baseId) ? eg.getEffectiveWeaponSpec(cmpItem) : null;
    const cmpModStats = cmpItem && this.modManager ? this.modManager.computeWeaponModStats(cmpItem.uid) : null;
    const cmpDisp =
      cmpEffSpec && typeof NS.computeWeaponDisplayStats === 'function'
        ? NS.computeWeaponDisplayStats(cmpEffSpec, skStats, cmpModStats)
        : null;

    const fmtDiff = (val, cmpVal, unit = '', decimals = 1, lowerIsBetter = false) => {
      if (cmpVal === null || cmpVal === undefined || !isFinite(cmpVal)) return '';
      const d = val - cmpVal;
      if (Math.abs(d) < (decimals === 0 ? 0.5 : 0.05)) return '';
      const good = lowerIsBetter ? d < 0 : d > 0;
      const cls = good ? 'tip-diff-up' : 'tip-diff-down';
      const sign = d > 0 ? '+' : '';
      return ` <span class="${cls}">(${sign}${d.toFixed(decimals)}${unit})</span>`;
    };

    let statLine = `<div class="tip-sub">${esc(baseSpec?.categoryLabel || item.slot)}</div>`;
    let descHtml = baseSpec?.desc ? `<div class="tip-desc-box">${esc(baseSpec.desc)}</div>` : '';
    if (effSpec) {
      const enhMult = NS.getEnhanceDamageMult(item.enhanceLevel || 0);
      const weaponModStats = this.modManager ? this.modManager.computeWeaponModStats(item.uid) : null;
      const disp =
        typeof NS.computeWeaponDisplayStats === 'function'
          ? NS.computeWeaponDisplayStats(effSpec, skStats, weaponModStats)
          : null;
      const modUsed = this.modManager ? this.modManager.getUsedCellCount(item.uid) : 0;
      const modMax = this.modManager ? this.modManager.getMaxCellCount(item.uid) : 8;

      const rows = [];
      const dmgSuffix = effSpec.isHeatWeapon ? '/秒' : '';
      const baseAtkStr =
        `${effSpec.damage.toFixed(1)}${dmgSuffix}` +
        (item.enhanceLevel > 0 ? ` (強化x${enhMult.toFixed(2)})` : '');
      rows.push(['ベース攻撃力', `<span style="color:#ffe066;">${esc(baseAtkStr)}</span>${cmpEffSpec ? fmtDiff(effSpec.damage, cmpEffSpec.damage, dmgSuffix, 1) : ''}`]);
      if (disp) {
        rows.push([
          '実効DPS',
          `<span style="color:#fde047;font-weight:900;">${disp.effDps.toFixed(1)} /秒</span>${cmpDisp ? fmtDiff(disp.effDps, cmpDisp.effDps, '', 1) : ''}`,
        ]);
        rows.push([
          effSpec.isHeatWeapon ? '毎秒熱ダメージ' : '実効ダメージ',
          `<span style="color:#5eead4;">${disp.effDamage.toFixed(1)}${dmgSuffix}</span>${cmpDisp ? fmtDiff(disp.effDamage, cmpDisp.effDamage, dmgSuffix, 1) : ''}`,
        ]);
        const spdBaseTxt = `${disp.baseAps.toFixed(2)}`;
        const spdEffTxt = `${disp.effAps.toFixed(2)} ${disp.apsSuffix}`;
        const spdExtra = effSpec.localBaseSpeedPct > 0 ? ` (固有+${effSpec.localBaseSpeedPct}%)` : '';
        rows.push(['攻撃速度', `${esc(spdBaseTxt)} → <span style="color:#6ef7ff;">${esc(spdEffTxt)}</span>${esc(spdExtra)}${cmpDisp ? fmtDiff(disp.effAps, cmpDisp.effAps, '', 2) : ''}`]);
        if (effSpec.isHeatWeapon) {
          rows.push(['体幹ダメージ', skStats?.heatDealsPosture ? `熱DPSと同値 (${disp.effPostureDps.toFixed(1)}/秒)` : 'なし (熱継続)']);
        } else {
          rows.push(['体幹ダメージ', `${disp.basePosture.toFixed(1)} → ${disp.effPosture.toFixed(1)} (DPS ${disp.effPostureDps.toFixed(1)})`]);
        }
        if (disp.baseMag !== null && disp.baseMag !== undefined) {
          rows.push(['マガジンサイズ', `${disp.baseMag} → <span style="color:#93c5fd;">${disp.effMag} 発</span>${cmpDisp && cmpDisp.effMag ? fmtDiff(disp.effMag, cmpDisp.effMag, '', 0) : ''}`]);
        }
        if (disp.baseReload !== null && disp.baseReload !== undefined) {
          rows.push(['リロード時間', `${disp.baseReload.toFixed(2)}秒 → <span style="color:#93c5fd;">${disp.effReload.toFixed(2)}秒</span>${cmpDisp && cmpDisp.effReload ? fmtDiff(disp.effReload, cmpDisp.effReload, '秒', 2, true) : ''}`]);
        }
        if (disp.rangeText && disp.rangeText !== '—') {
          rows.push(['射程', esc(disp.rangeText)]);
        }
        if (disp.areaText && disp.areaText !== '—') {
          rows.push(['範囲・特性', esc(disp.areaText)]);
        }
        if (disp.baseEnergy !== null && disp.baseEnergy !== undefined) {
          rows.push(['消費エネルギー', `${disp.baseEnergy.toFixed(1)} → <span style="color:#6ef7ff;">${disp.effEnergy.toFixed(1)}${esc(disp.energyUnit || '')}</span>`]);
        }
      }
      const equippedMods =
        this.modManager && typeof this.modManager.getEquippedModsForWeapon === 'function'
          ? this.modManager.getEquippedModsForWeapon(item.uid)
          : this.modManager && typeof this.modManager.getEquippedPlacements === 'function'
            ? this.modManager.getEquippedPlacements(item.uid).map((p) => this.modManager.getModByUid(p.uid)).filter(Boolean)
            : [];
      const modNames = equippedMods
        .map((m) => (NS.getModDisplayName ? NS.getModDisplayName(m) : NS.MOD_CATALOG?.[m.typeId]?.name || m.typeId))
        .join(', ');
      rows.push(['MOD枠', `${modUsed} / ${modMax} マス${modNames ? ` (${esc(modNames)})` : ''}`]);

      statLine =
        `<div class="tip-sub">${esc(effSpec.categoryLabel || '')} / ${esc(effSpec.damageTypeLabel || '')}${cmpItem ? ` ｜ 比較対象: ${esc(eg.getEquipmentDisplayName(cmpItem))}` : ''}</div>` +
        descHtml +
        `<div class="tip-spec-grid">` +
        rows.map(([k, v]) => `<span class="tip-spec-k">${esc(k)}</span><span class="tip-spec-v">${v}</span>`).join('') +
        `</div>`;
    } else if (descHtml) {
      statLine += descHtml;
    }

    const implicits = typeof NS.getEquipmentImplicits === 'function' ? NS.getEquipmentImplicits(item) : [];
    const implicitHtml =
      implicits.length > 0
        ? `<div style="margin-top:4px;padding:5px 7px;border-radius:6px;background:rgba(56,217,255,0.09);border:1px solid rgba(56,217,255,0.32);">` +
          `<div style="font-size:10px;font-weight:800;color:#6ef7ff;margin-bottom:2px;">★ 固有ベース性能 (Rank ${esc(NS.toRoman(item.rank || 1))})</div>` +
          implicits
            .map((imp) => `<div style="font-size:11.5px;color:#d6f5ff;font-weight:700;">・${esc(NS.formatEquipAffix(imp))}</div>`)
            .join('') +
          `</div>`
        : '';

    const hasLocal = Array.isArray(item.affixes) && item.affixes.some((a) => NS.EQUIP_AFFIX_MAP[a.id]?.isLocal);
    const localNote = hasLocal
      ? `<div style="font-size:10px;color:#fde047;margin-top:3px;">※ 黄文字＝ローカル補正（この武器の基礎値に直接乗算）</div>`
      : '';
    const lockLine = item.locked
      ? `<div style="font-size:10.5px;color:#fde047;margin-bottom:2px;">🔒 ロック中（売却保護）</div>`
      : '';
    const itemFlavor = item.isUnique
      ? (NS.getUniqueDef && NS.getUniqueDef(item)?.flavor) || ''
      : NS.ITEM_BASE_FLAVORS && NS.ITEM_BASE_FLAVORS[item.baseId]
        ? NS.ITEM_BASE_FLAVORS[item.baseId]
        : '';
    const itemFlavorHtml = itemFlavor
      ? `<div style="font-size:10.5px;color:${item.isUnique ? '#fde68a' : '#8aa8cc'};font-style:italic;line-height:1.48;margin-top:5px;${item.isUnique ? 'border-left:2px solid rgba(251,191,36,0.55);padding-left:7px;' : ''}">${esc(itemFlavor)}</div>`
      : '';

    const uniqueModsHtml =
      item.isUnique && Array.isArray(item.uniqueMods) && item.uniqueMods.length > 0
        ? `<div style="margin-top:5px;padding:6px 8px;border-radius:7px;background:linear-gradient(145deg,rgba(78,50,10,0.9),rgba(28,18,5,0.95));border:1px solid rgba(251,191,36,0.75);">` +
          `<div style="font-size:10px;font-weight:900;color:#fde047;margin-bottom:3px;letter-spacing:0.06em;">🔒 固有ユニーク補正（固定・変更／数値リロール不可）</div>` +
          item.uniqueMods
            .map((um) => {
              const uDef = NS.getUniqueDef ? NS.getUniqueDef(item) : null;
              const mDef = uDef ? (uDef.uniqueModDefs || []).find((d) => d.id === um.id) : null;
              const rng = mDef && mDef.min !== mDef.max ? ` <span style="font-size:10px;color:#d6b26a;">[${mDef.min}〜${mDef.max}]</span>` : '';
              return `<div class="affix-line unique-locked"><span class="tier-badge unique-lock">🔒固有</span><span>${esc(NS.formatUniqueMod(um, item.uniqueId))}${rng}</span></div>`;
            })
            .join('') +
          `<div style="font-size:10px;color:#fcd34d;margin-top:3px;">※ 残り ${NS.getMaxNormalAffixCount(item)} 枠はパッチターミナルで自由にクラフト可能</div>` +
          `</div>`
        : '';

    // 未装備アイテムホバー時：該当スロットへ装備した場合の「総合実効DPS差分（+%）」を算出
    let swapDpsHtml = '';
    if (
      cmpItem &&
      cmpItem.uid !== item.uid &&
      typeof NS.computeBuildEffectiveDps === 'function' &&
      this.skillManager
    ) {
      try {
        const targetSlot = item.slot;
        const evalWithSlot = (overrideItem) => {
          const prevUid = eg.equippedSlots[targetSlot];
          if (overrideItem) eg.equippedSlots[targetSlot] = overrideItem.uid;
          const rawS = this.skillManager.computeStats();
          const combS = eg.applyEquipmentAndKeyBonusesToStats(rawS, null);
          const w1It = eg.getEquippedItem('weapon1');
          const w2It = eg.getEquippedItem('weapon2');
          const isDual = Boolean(combS?.dualGunOnly);
          const noGun = Boolean(combS?.noGunAllowed);
          const w1Sp = isDual
            ? w1It && w1It.slot === 'weapon2'
              ? eg.getEffectiveWeaponSpec(w1It)
              : null
            : w1It
              ? eg.getEffectiveWeaponSpec(w1It)
              : NS.SABER_SPEC || null;
          const w2Sp = noGun ? null : w2It ? eg.getEffectiveWeaponSpec(w2It) : null;
          const w1M = w1It && this.modManager ? this.modManager.computeWeaponModStats(w1It.uid) : null;
          const w2M = w2It && this.modManager ? this.modManager.computeWeaponModStats(w2It.uid) : null;
          if (overrideItem) eg.equippedSlots[targetSlot] = prevUid;
          return NS.computeBuildEffectiveDps({
            skillStats: combS,
            weapon1Spec: w1Sp,
            weapon2Spec: w2Sp,
            weapon1ModStats: w1M,
            weapon2ModStats: w2M,
            levelHpBonus: this.progression ? this.progression.getLevelHpBonus() : 0,
          }).totalDps;
        };
        const curTotal = evalWithSlot(null);
        const nextTotal = evalWithSlot(item);
        const diff = nextTotal - curTotal;
        const pct = curTotal > 0.01 ? (diff / curTotal) * 100 : 0;
        if (Math.abs(pct) >= 0.05) {
          const sign = pct > 0 ? '+' : '';
          const col = pct > 0 ? '#4ade80' : '#fda4af';
          const bg = pct > 0 ? 'rgba(20,83,45,0.42)' : 'rgba(136,19,55,0.38)';
          const bd = pct > 0 ? 'rgba(74,222,128,0.42)' : 'rgba(251,113,133,0.42)';
          swapDpsHtml = `<div style="margin:4px 0;padding:3px 7px;border-radius:5px;font-size:11px;font-weight:900;color:${col};background:${bg};border:1px solid ${bd};">装備時 総合実効DPS ${sign}${pct.toFixed(1)}% (${diff >= 0 ? '+' : ''}${Math.round(diff).toLocaleString()}/秒)</div>`;
        }
      } catch {
        // ignore
      }
    }

    return (
      `<div class="tip-title" style="${item.isUnique ? 'color:#fef08a;' : ''}">${item.locked ? '🔒 ' : ''}${esc(eg.getEquipmentDisplayName(item))}${item.isUnique ? ' <span class="unique-pill">UNIQUE</span>' : ''}</div>` +
      swapDpsHtml +
      statLine +
      implicitHtml +
      uniqueModsHtml +
      `<div class="tip-sep"></div>` +
      this._buildAffixesHtml(item.affixes, true) +
      localNote +
      itemFlavorHtml +
      `<div class="tip-sep"></div>` +
      lockLine +
      `<div style="font-size:10.5px;color:#8aa5c9;">売却価格: $${sellPrice.toLocaleString()}</div>`
    );
  }

  // ==========================================================
  // 基地画面：エンドゲームUI・非表示制御・ミッション別キー表示
  // ==========================================================
  refreshBaseEndgameUI() {
    const eg = this.endgame;
    const e = this.el;
    const endgameUnlocked = eg.isEndgameUnlocked(this.progression);

    // 未アンロック要素はグレーアウトではなく完全非表示
    const totalSg = eg.stargazerPoints;
    const availSg = this.skillManager ? this.skillManager.getAvailableStargazerPoints() : totalSg;
    const spentSg = this.skillManager ? this.skillManager.getAllocatedStargazerCount() : 0;
    const sgDisplay = spentSg > 0 ? `${availSg}/${totalSg}` : `${availSg}`;
    const showSg = endgameUnlocked || totalSg > 0;
    if (e.baseStargazerText) {
      e.baseStargazerText.classList.toggle('hidden', !showSg);
      e.baseStargazerText.textContent = `★ SG Pt: ${sgDisplay}`;
    }
    if (e.stSgPill) e.stSgPill.classList.toggle('hidden', !showSg);
    if (e.stSgValue) e.stSgValue.textContent = sgDisplay;

    if (e.btnOpenMilestones) {
      e.btnOpenMilestones.classList.toggle('hidden', !endgameUnlocked);
    }
    if (e.btnOpenItemFilter) {
      const showFilter = endgameUnlocked || this.progression.isGarageUnlocked();
      e.btnOpenItemFilter.classList.toggle('hidden', !showFilter);
      if (e.facilitySubFilter) {
        const f = eg.itemFilter;
        const activeCnt = (f?.rules || []).filter((r) => r.enabled).length;
        e.facilitySubFilter.textContent = f?.enabled ? `ON (${activeCnt}件)` : `OFF (${activeCnt}件)`;
      }
    }
    if (e.btnOpenArchive) {
      const allLogs = eg.getAllArchiveEntriesList();
      const unlockedLogs = eg.getUnlockedArchiveLogs(this.progression);
      const unreadCnt = eg.getUnreadArchiveCount(this.progression);
      if (e.facilitySubArchive) {
        e.facilitySubArchive.textContent = `LOG ${unlockedLogs.length}/${allLogs.length}`;
      }
      if (e.baseArchiveDot) {
        e.baseArchiveDot.classList.toggle('hidden', unreadCnt <= 0);
        if (e.baseArchiveDotText && unreadCnt > 0) {
          e.baseArchiveDotText.textContent = `NEW ${unreadCnt}`;
        }
      }
    }
    if (e.btnOpenPatchTerminal) {
      const patchTotal = eg.getTotalPatchCount();
      const showPatch = eg.isPatchSystemUnlocked() || patchTotal > 0;
      e.btnOpenPatchTerminal.classList.toggle('hidden', !showPatch);
      if (e.facilitySubPatch) {
        e.facilitySubPatch.textContent = `PATCH: ${patchTotal}`;
      }
    }
    if (e.facilitySubMilestone) {
      const doneCount = NS.MILESTONE_DEFS.filter((m) => eg.isMilestoneCompleted(m.stage)).length;
      e.facilitySubMilestone.textContent = `達成 ${doneCount}/17`;
    }

    if (e.btnOpenKeyModal) {
      e.btnOpenKeyModal.classList.toggle('hidden', !endgameUnlocked);
    }
    if (e.keySlotSection) {
      e.keySlotSection.classList.toggle('hidden', !endgameUnlocked);
    }
    if (!endgameUnlocked) return;

    const insertedList = eg.getInsertedKeysList();
    if (e.facilitySubKeys) {
      e.facilitySubKeys.textContent = `所持 ${eg.keys.length} / 挿入 ${insertedList.length}`;
    } else if (e.btnOpenKeyModal) {
      e.btnOpenKeyModal.textContent = `キー管理 (${eg.keys.length})`;
    }
    if (e.btnEjectKey) e.btnEjectKey.classList.toggle('hidden', insertedList.length === 0);
    if (e.keySlotBar) e.keySlotBar.classList.toggle('has-key', insertedList.length > 0);

    if (insertedList.length > 0) {
      if (e.keySlotTitle) {
        e.keySlotTitle.textContent = `挿入中キー: ${insertedList.length}件（ミッションごとに個別設定可）`;
      }
      if (e.keySlotMods) {
        e.keySlotMods.innerHTML = insertedList
          .map(
            (k) =>
              `<span class="key-mod-chip" data-tip-html="${escAttr(this.buildKeyTooltipHtml(k))}" style="cursor:help;border-color:${k.isUber ? '#a855f7' : '#c084fc'};">` +
              `<b style="color:#f3e8ff;">M${k.missionId}</b> <span class="key-rank-pill ${k.isUber ? 'uber' : ''}">${k.isUber ? '★ UBER' : `Rank ${NS.toRoman(k.rank)}`}</span>` +
              `</span>`
          )
          .join('');
      }
    } else {
      if (e.keySlotTitle) e.keySlotTitle.textContent = '挿入中キー: なし（通常）';
      if (e.keySlotMods) e.keySlotMods.innerHTML = '<span style="color:#8aa5c9;">各ミッションの「+キー」またはキー管理から挿入</span>';
    }
  }

  // ==========================================================
  // ミッションキー管理モーダル（ミッション別挿入対応）
  // ==========================================================
  renderKeyModal() {
    const listEl = this.el.keyModalList;
    if (!listEl) return;
    let list = this.endgame.keys.slice();
    if (this.keyFilterMission > 0) {
      list = list.filter((k) => k.missionId === this.keyFilterMission);
    }
    list.sort((a, b) => {
      if (Boolean(a.isUber) !== Boolean(b.isUber)) return a.isUber ? -1 : 1;
      if (this.keySort === 'rank_asc') return a.rank - b.rank || a.missionId - b.missionId;
      if (this.keySort === 'mission') return a.missionId - b.missionId || b.rank - a.rank;
      if (this.keySort === 'newest') return (b.order || 0) - (a.order || 0);
      return b.rank - a.rank || a.missionId - b.missionId;
    });

    if (this.el.btnKeyModalEject) {
      this.el.btnKeyModalEject.textContent =
        this.keyFilterMission > 0 ? `M${this.keyFilterMission} のキーを外す` : '全ミッションのキーを外す';
    }

    if (list.length === 0) {
      listEl.innerHTML = '<div class="st-empty-note" style="grid-column:1/-1;">該当するキーがありません。</div>';
      return;
    }

    listEl.innerHTML = list
      .map((k) => {
        const isIns = this.endgame.isKeyInserted(k.uid);
        const isUber = Boolean(k.isUber);
        const modCnt = k.mods?.length || 0;
        const sc = NS.getKeyRankScaling(k.rank, k.mods, k.missionId, isUber);
        const tipHtml = this.buildKeyTooltipHtml(k);
        const modsPreview = isUber
          ? '<div style="font-size:10px;color:#e9d5ff;line-height:1.4;">★ 通常キー別枠・UBERボス直行（消費後、同種キー自動再挿入）<br>最終ボス級HP統一・超強化デバフ・ユニーク確定ドロップ</div>'
          : modCnt > 0
            ? k.mods
                .map(
                  (p) =>
                    `<div style="font-size:10px;line-height:1.35;"><span class="key-mod-down">▼ ${esc(NS.formatKeyDownside(p.downside))}</span> / <span class="key-mod-up">▲ ${esc(NS.formatKeyUpside(p.upside))}</span></div>`
                )
                .join('')
            : '<div style="font-size:10px;color:#8aa5c9;">追加補正なし</div>';
        return `
          <div class="equip-inv-card ${isIns ? 'equipped' : ''} ${isUber ? 'uber-key-card' : ''}" data-tip-html="${escAttr(tipHtml)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="color:${isUber ? '#fef08a' : '#f3e8ff'};font-size:12.5px;">${isUber ? '★ ' : '🔑 '}${esc(MISSION_NAMES[k.missionId] || `M${k.missionId}`)}</strong>
              <span class="key-rank-pill ${isUber ? 'uber' : ''}">${isUber ? '★ UBER' : `Rank ${NS.toRoman(k.rank)}`}</span>
            </div>
            <div style="font-size:10px;color:${isUber ? '#fca5a5' : '#93c5fd'};">敵ライフ x${sc.hpMult.toFixed(1)} ・ 攻撃 x${sc.damageMult.toFixed(1)} ・ 報酬 x${sc.rewardMult.toFixed(1)}</div>
            <div class="equip-card-affixes">${modsPreview}</div>
            <div style="display:flex;gap:6px;margin-top:auto;">
              <button type="button" class="st-btn ${isIns ? '' : 'primary'}" data-insert-key="${k.uid}" style="flex:1;">
                ${isIns ? '挿入中（外す）' : `M${k.missionId}へ挿入`}
              </button>
              <button type="button" class="st-btn primary" data-launch-key="${k.uid}">出撃</button>
              <button type="button" class="st-btn danger" data-delete-key="${k.uid}" title="破棄">×</button>
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-insert-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.insertKey;
        const k = this.endgame.getKeyByUid(uid);
        if (!k) return;
        if (this.endgame.isKeyInserted(uid)) {
          if (k.isUber) this.endgame.ejectUberKeyForMission(k.missionId);
          else this.endgame.ejectKeyForMission(k.missionId);
          this.effects.unlockAudio();
          this.effects.playUiCancel();
        } else {
          this.endgame.insertKey(uid);
          this.effects.unlockAudio();
          this.effects.playUiEquip();
        }
        this.renderKeyModal();
        this.onDataChanged();
      });
    });

    listEl.querySelectorAll('[data-launch-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.launchKey;
        const key = this.endgame.insertKey(uid);
        if (key && this.startMission) {
          this.closeModals();
          this.startMission(key.missionId);
        }
      });
    });

    listEl.querySelectorAll('[data-delete-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.endgame.deleteKey(btn.dataset.deleteKey);
        this.renderKeyModal();
        this.onDataChanged();
      });
    });
  }

  // ==========================================================
  // 17段階マイルストーン（コンパクト表示＋ホバー詳細）
  // ==========================================================
  renderMilestoneModal() {
    const eg = this.endgame;
    const b = eg.getMilestoneBonuses();
    if (this.el.milestoneSummaryBox) {
      const capTxt = b.enhanceCap === 0 ? '未解放' : b.enhanceCap === Infinity ? '無制限' : `+${b.enhanceCap}`;
      const patchTxt = b.patchTerminalUnlocked ? `解放済 (+${b.patchDropPct}%)` : '未解放 (Rank III)';
      this.el.milestoneSummaryBox.innerHTML =
        `★ SG Pt: <b>${eg.stargazerPoints}</b>  ／  強化上限: <b>${capTxt}</b>  ／  ロードアウト: <b>${b.loadoutSlots}枠</b>  ／  ` +
        `パッチ: <b>${patchTxt}</b>  ／  装備率+${b.equipDropPct}% ・ MOD率+${b.modDropPct}%`;
    }
    if (!this.el.milestoneList) return;
    this.el.milestoneList.innerHTML = NS.MILESTONE_DEFS.map((def) => {
      const set = eg.getRankClearedSet(def.stage);
      const done = eg.isMilestoneCompleted(def.stage);
      const label = def.stage === 0 ? 'NORMAL' : `Rank ${NS.toRoman(def.stage)}`;
      const chips = Array.from({ length: 11 }, (_, idx) => {
        const m = idx + 1;
        return `<span class="ms-chip ${set.has(m) ? 'done' : ''}">M${m}</span>`;
      }).join('');
      const tipHtml =
        `<div class="tip-title">${esc(def.title)}</div>` +
        `<div class="tip-sub">達成: ${set.size} / 11 ミッション</div>` +
        `<div class="tip-sep"></div>` +
        `<div>${esc(def.rewardSummary)}</div>`;
      return `
        <div class="milestone-row ${done ? 'completed' : ''}" data-tip-html="${escAttr(tipHtml)}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="key-rank-pill" style="${done ? 'border-color:#34d399;color:#6ee7b7;' : ''}">${label}</span>
              <span style="font-size:11.5px;color:#cfe4ff;">${esc(def.rewardSummary)}</span>
            </div>
            <span style="font-size:11.5px;font-weight:900;color:${done ? '#6ee7b7' : '#ffe066'};">
              ${done ? '✓' : `${set.size}/11`}
            </span>
          </div>
          <div class="ms-chips">${chips}</div>
        </div>
      `;
    }).join('');
  }

  // ==========================================================
  // 3タブショップ（未解放タブは非表示・カード簡潔化＋ホバー詳細）
  // ==========================================================
  renderShopModal() {
    const e = this.el;
    const eg = this.endgame;
    const prog = this.progression;
    const shards = this.modManager ? this.modManager.dataShards || 0 : 0;
    if (e.shopMoneyText) {
      e.shopMoneyText.innerHTML = `所持金: <b style="color:#ffe066;">$${prog.money.toLocaleString()}</b> &nbsp;／&nbsp; <span style="color:#e879f9;">❖ データシャード: <b>${shards.toLocaleString()}</b></span>`;
    }

    if (e.shopNotifyBanner) {
      if (eg.shopNotifications.length > 0) {
        e.shopNotifyBanner.classList.remove('hidden');
        e.shopNotifyBanner.innerHTML = eg.shopNotifications.map((msg) => `<div>${esc(msg)}</div>`).join('');
      } else {
        e.shopNotifyBanner.classList.add('hidden');
      }
    }

    const enhUnlocked = eg.isEnhanceUnlocked();
    const modUnlocked = eg.isModShopUnlocked(prog);
    const irregularUnlocked = eg.isIrregularModUnlocked();

    // 未アンロックタブはグレーアウトせず非表示
    if (e.btnShopTabEnhance) {
      e.btnShopTabEnhance.classList.toggle('hidden', !enhUnlocked);
      if (enhUnlocked) {
        const cap = eg.getMaxAllowedEnhanceLevel();
        e.btnShopTabEnhance.textContent = `武器強化 (${cap === Infinity ? '∞' : `最大+${cap}`})`;
      }
    }
    if (e.btnShopTabMods) {
      e.btnShopTabMods.classList.toggle('hidden', !modUnlocked);
    }
    if (e.btnShopTabIrregular) {
      e.btnShopTabIrregular.classList.toggle('hidden', !irregularUnlocked);
    }

    if (
      (this.shopActiveTab === 'enhance' && !enhUnlocked) ||
      (this.shopActiveTab === 'mods' && !modUnlocked) ||
      (this.shopActiveTab === 'irregular' && !irregularUnlocked)
    ) {
      this.shopActiveTab = 'buy';
    }

    document.querySelectorAll('[data-shop-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.shopTab === this.shopActiveTab);
    });

    if (!e.shopTabContent) return;
    if (this.shopActiveTab === 'buy') this._renderShopBuyTab(e.shopTabContent);
    else if (this.shopActiveTab === 'enhance') this._renderShopEnhanceTab(e.shopTabContent);
    else if (this.shopActiveTab === 'irregular') this._renderShopIrregularTab(e.shopTabContent);
    else this._renderShopModsTab(e.shopTabContent);
  }

  _renderShopBuyTab(container) {
    const prog = this.progression;
    const renderCard = (item) => {
      const owned = prog.ownedEquipment.has(item.id);
      const canBuy = !owned && prog.money >= item.price;
      const statsHtml = this.buildWeaponStatsHtml(item, false);
      const tipHtml =
        `<div class="tip-title">${esc(item.name)}</div>` +
        `<div class="tip-sub">${esc(item.categoryLabel)} / ${esc(item.damageTypeLabel)}</div>` +
        `<div class="tip-desc-box">${esc(item.desc)}</div>` +
        statsHtml;
      return `
        <div class="equip-card ${owned ? 'owned' : ''}" data-tip-html="${escAttr(tipHtml)}" style="align-items:flex-start;">
          <div class="equip-info" style="flex:1;min-width:0;">
            <div class="equip-title-row" style="margin:0 0 4px 0;">
              <strong>${esc(item.name)}</strong>
              <span class="equip-type-pill">${esc(item.categoryLabel)}</span>
              <span class="equip-type-pill dmg">${esc(item.damageTypeLabel)}</span>
            </div>
            <div style="font-size:11px;color:#b8d2f0;line-height:1.45;margin-bottom:4px;">${esc(item.desc)}</div>
            <div style="font-size:10.5px;color:#8fb0d8;">
              基礎攻撃力: <b style="color:#ffe066;">${item.damage}${item.isHeatWeapon ? '/秒' : ''}</b>
              ${item.magazineSize ? ` ／ マガジン: <b>${item.magazineSize}発</b> ／ リロード: <b>${item.reloadTime}秒</b>` : ` ／ 消費エネルギー: <b>${item.isHeatWeapon ? item.energyCostPerSec + '/秒' : item.energyCost}</b>`}
            </div>
          </div>
          <button type="button" class="st-btn ${owned ? '' : 'primary'}" data-buy-equip="${item.id}" ${owned || !canBuy ? 'disabled' : ''}>
            ${owned ? '所持済' : `$${item.price}`}
          </button>
        </div>
      `;
    };
    const shopMainItems = NS.MAIN_WEAPON_LIST.filter((w) => w.price > 0);
    const shopSubItems = NS.EQUIPMENT_LIST.filter((w) => w.price > 0);
    container.innerHTML =
      `<div class="garage-section-label">MAIN WEAPONS // 武器1</div>` +
      shopMainItems.map(renderCard).join('') +
      `<div class="garage-section-label">SUB WEAPONS // 武器2（自動発射）</div>` +
      shopSubItems.map(renderCard).join('');

    container.querySelectorAll('[data-buy-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.buyEquip;
        const res = prog.buyEquipment(id);
        if (res.ok) {
          this.endgame.ensureBaseWeaponOwned(id);
          this.effects.unlockAudio();
          this.renderShopModal();
          this.onDataChanged();
        }
      });
    });
  }

  _renderShopEnhanceTab(container) {
    const eg = this.endgame;
    const prog = this.progression;
    const maxCap = eg.getMaxAllowedEnhanceLevel();
    const capLabel = maxCap === Infinity ? '上限なし（+6〜無制限）' : `最大強化: +${maxCap}`;

    const weapons = eg.equipment
      .filter((it) => eg.isWeaponBaseId(it.baseId))
      .sort((a, b) => {
        const aEq = eg.isEquipmentEquipped(a.uid) ? 1 : 0;
        const bEq = eg.isEquipmentEquipped(b.uid) ? 1 : 0;
        if (aEq !== bEq) return bEq - aEq;
        return (b.enhanceLevel || 0) - (a.enhanceLevel || 0) || (b.affixes?.length || 0) - (a.affixes?.length || 0);
      });

    const headerHtml = `
      <div style="display:flex;flex-direction:column;gap:3px;padding:8px 11px;border-radius:8px;background:rgba(14,26,46,0.92);border:1px solid #2b4770;font-size:11.5px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="color:#ffe066;">${capLabel}</strong>
          <span style="color:#6ee7b7;font-weight:800;">※ 強化失敗しても武器の消滅・強化値低下はありません</span>
        </div>
        <div style="color:#9eb8da;font-size:10.5px;">
          強化+1ごとにベース攻撃力が15%複利上昇（成功率: +1:100% / +2:90% / +3:80% / +4:70% / +5:60% / +6以降:段階ごとに約0.78倍へ緩やかに低下）。
        </div>
      </div>
    `;

    const cardsHtml = weapons
      .map((item) => {
        const specNow = eg.getEffectiveWeaponSpec(item);
        const nextLv = (item.enhanceLevel || 0) + 1;
        const nextMult = NS.getEnhanceDamageMult(nextLv);
        const curMult = NS.getEnhanceDamageMult(item.enhanceLevel || 0);
        const nextBaseDmg = specNow ? (specNow.damage / curMult) * nextMult : 0;
        const rate = NS.getEnhanceSuccessRatePct(item.enhanceLevel || 0);
        const cost = NS.getEnhanceCost(item.enhanceLevel || 0);
        const atCap = (item.enhanceLevel || 0) >= maxCap;
        const canAfford = prog.money >= cost;
        const eqSlot = eg.getEquippedSlotOf(item.uid);
        const eqSlotLabel = eqSlot === 'weapon1' ? '武器1装備中' : eqSlot === 'weapon2' ? '武器2装備中' : '装備中';

        return `
          <div class="equip-card ${eqSlot ? 'equipped' : ''}" data-tip-item-uid="${escAttr(item.uid)}">
            <div class="equip-info" style="flex:1;min-width:0;">
              <div class="equip-title-row" style="margin:0 0 3px 0;">
                <strong>${esc(eg.getEquipmentDisplayName(item))}</strong>
                ${eqSlot ? `<span class="equip-type-pill">${eqSlotLabel}</span>` : ''}
                <span style="font-size:11.5px;color:#9ec5ea;">攻撃 ${specNow ? specNow.damage.toFixed(1) : '0'} → <b style="color:#ffe066;">${nextBaseDmg.toFixed(1)}</b></span>
                <span style="font-size:11.5px;color:${rate >= 60 ? '#6ee7b7' : rate >= 20 ? '#ffe066' : '#ff7b89'};">成功率 ${rate}%</span>
              </div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;font-size:10px;color:#9eb8da;">
                ${(item.affixes || []).map((a) => `<span>[T${a.tier || 5}]${esc(NS.formatEquipAffix(a))}</span>`).join(' / ') || '<span>補正なし</span>'}
              </div>
            </div>
            <button type="button" class="st-btn ${atCap ? '' : 'primary'}" data-enhance-uid="${item.uid}" ${atCap || !canAfford ? 'disabled' : ''}>
              ${atCap ? `上限 +${maxCap}` : `+${nextLv} ($${cost.toLocaleString()})`}
            </button>
          </div>
        `;
      })
      .join('');

    container.innerHTML = headerHtml + cardsHtml;
    container.querySelectorAll('[data-enhance-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = eg.enhanceWeapon(btn.dataset.enhanceUid, prog);
        if (!res.ok) return;
        this.effects.unlockAudio();
        if (res.success) {
          this.effects.playUiPatch();
          this.showToast(`★ 強化成功！ ${eg.getEquipmentDisplayName(res.item)}`, 'success');
        } else {
          this.effects.playUiError();
          this.showToast(`強化失敗（成功率 ${res.ratePct}%）`, 'error');
        }
        this.renderShopModal();
        this.onDataChanged();
      });
    });
  }

  _renderShopModsTab(container) {
    const eg = this.endgame;
    const prog = this.progression;
    const stock = eg.ensureModShopStock();
    const rerollCost = eg.getModShopRerollCost();
    const canReroll = prog.money >= rerollCost;

    const topBar = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:7px 11px;border-radius:8px;background:rgba(20,14,38,0.9);border:1px solid #4c2d73;font-size:11.5px;">
        <div>
          <strong style="color:#e9d5ff;">MOD販売（ランダム形状6種）</strong>
          <div style="font-size:10.5px;color:#a7b8d8;">出撃すると品揃え・リロール費用が自動リセット（手動リロール毎にコスト+30%）。</div>
        </div>
        <button type="button" class="st-btn primary" id="btn-mod-shop-reroll" ${canReroll ? '' : 'disabled'}>
          リロール ($${rerollCost.toLocaleString()})
        </button>
      </div>
    `;

    const gridHtml = stock
      .map((offer) => {
        const def = NS.MOD_CATALOG[offer.typeId];
        if (!def) return '';
        const fakeInst = { typeId: offer.typeId, cellCount: offer.cellCount, shape: offer.shape };
        const dispName = NS.getModDisplayName ? NS.getModDisplayName(fakeInst) : def.name;
        const effText = NS.getModEffectSummary(fakeInst);
        const canBuy = !offer.sold && prog.money >= offer.price;
        const modFlavor = NS.MOD_FLAVORS && NS.MOD_FLAVORS[offer.typeId] ? NS.MOD_FLAVORS[offer.typeId] : '';
        const tipHtml =
          `<div class="tip-title" style="color:${def.color};">${esc(dispName)}</div>` +
          `<div>${esc(effText)}</div>` +
          (modFlavor ? `<div style="font-size:10px;color:#8aa8cc;font-style:italic;margin-top:5px;">${esc(modFlavor)}</div>` : '');
        return `
          <div class="equip-inv-card" style="${offer.sold ? 'opacity:0.45;' : ''}" data-tip-html="${escAttr(tipHtml)}">
            <div class="mod-inv-top">
              ${this.buildModShapePreviewHtml(offer.shape, def.color)}
              <div class="mod-inv-info">
                <span class="mod-inv-name" style="color:${def.color};">${esc(dispName)}</span>
              </div>
            </div>
            <div class="mod-inv-desc">${esc(effText)}</div>
            <button type="button" class="st-btn ${offer.sold ? '' : 'primary'}" data-buy-mod-offer="${offer.offerId}" ${canBuy ? '' : 'disabled'}>
              ${offer.sold ? 'SOLD' : `$${offer.price.toLocaleString()}`}
            </button>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `${topBar}<div class="mod-shop-grid">${gridHtml}</div>`;

    document.getElementById('btn-mod-shop-reroll')?.addEventListener('click', () => {
      const res = eg.rerollModShopWithGold(prog);
      if (res.ok) {
        this.effects.unlockAudio();
        this.renderShopModal();
        this.onDataChanged();
      }
    });

    container.querySelectorAll('[data-buy-mod-offer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = eg.buyModShopOffer(btn.dataset.buyModOffer, prog, this.modManager);
        if (res.ok) {
          const dispName = NS.getModDisplayName ? NS.getModDisplayName(res.mod) : (NS.MOD_CATALOG[res.mod.typeId]?.name || res.mod.typeId);
          this.effects.unlockAudio();
          this.showToast(`購入: ${dispName}`, 'success');
          this.renderShopModal();
          this.onDataChanged();
        }
      });
    });
  }

  _renderShopIrregularTab(container) {
    const mm = this.modManager;
    if (!mm) return;
    const shards = mm.dataShards || 0;
    const filterMode = this.shopIrregularFilter || 'normal';
    const searchQuery = this.shopIrregularQuery || '';
    const allMods = mm.inventory.slice().sort((a, b) => {
      const aIr = a.irregular ? 1 : 0;
      const bIr = b.irregular ? 1 : 0;
      if (aIr !== bIr) return aIr - bIr;
      const da = NS.MOD_CATALOG[a.typeId];
      const db = NS.MOD_CATALOG[b.typeId];
      return (db?.rarityRank || 0) - (da?.rarityRank || 0) || (b.order || 0) - (a.order || 0);
    });
    const normalCnt = allMods.filter((m) => !m.irregular).length;
    const irrCnt = allMods.filter((m) => Boolean(m.irregular)).length;
    const eqCnt = allMods.filter((m) => Boolean(mm.findEquippedWeaponOf(m.uid))).length;

    const getFilteredList = (qStr) => {
      const terms = String(qStr || '')
        .trim()
        .toLowerCase()
        .split(/[\s　]+/)
        .filter(Boolean);
      return allMods.filter((m) => {
        if (filterMode === 'normal' && m.irregular) return false;
        if (filterMode === 'irregular' && !m.irregular) return false;
        if (filterMode === 'equipped' && !mm.findEquippedWeaponOf(m.uid)) return false;
        if (terms.length > 0) {
          const def = NS.MOD_CATALOG[m.typeId];
          const eqWId = mm.findEquippedWeaponOf(m.uid);
          const eqItem = eqWId ? this.endgame.getEquipmentByUid(eqWId) : null;
          const eqName = eqItem ? this.endgame.getEquipmentDisplayName(eqItem) : '';
          const hay = `${NS.getModDisplayName(m)} ${def ? def.en : ''} ${NS.getModEffectSummary(m)} ${m.cellCount}マス ${eqName}`.toLowerCase();
          if (!terms.every((t) => hay.includes(t))) return false;
        }
        return true;
      });
    };

    const selectedMod = this.shopIrregularSelectedUid ? mm.getModByUid(this.shopIrregularSelectedUid) : null;
    const selDef = selectedMod ? NS.MOD_CATALOG[selectedMod.typeId] : null;
    const selCost = selectedMod ? mm.getIrregularizeCost(selectedMod) : 0;
    const canExec = Boolean(selectedMod && shards >= selCost);

    const headerHtml = `
      <div style="display:flex;flex-direction:column;gap:6px;padding:9px 12px;border-radius:8px;background:linear-gradient(135deg,rgba(42,14,58,0.92),rgba(18,12,34,0.95));border:1px solid #9333ea;font-size:11.5px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="color:#f0abfc;">⚡ イレギュラーMOD生成（データシャード消費）</strong>
          <span style="color:#e879f9;font-weight:900;">所持 ❖ データシャード: ${shards.toLocaleString()}</span>
        </div>
        <div style="color:#d8b4fe;font-size:10.5px;line-height:1.45;">
          MODをイレギュラー化すると、<b>既存効果が 1.1倍〜1.3倍 に強化</b>され、同時に全MODの強化項目からランダムに選ばれた1項目が <b>0.5倍〜0.8倍 で効果逆転（上昇↔低下）</b>した状態で追加されます。<br>
          イレギュラーMODは名前に「イレギュラー・」が付き、<b>自動売却の対象外</b>になります（MOD売却時にゴールドと同時にデータシャードを獲得できます）。
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <input type="text" id="shop-irr-search" class="mod-search-input" value="${escAttr(searchQuery)}" placeholder="MOD名・効果・装備武器名で検索..." style="flex:1;min-width:170px;max-width:280px;padding:4px 9px;font-size:11.5px;" />
          <button type="button" class="st-btn ${filterMode === 'normal' ? 'primary' : ''}" data-irr-filter="normal" style="padding:3px 9px;font-size:11px;">通常MOD (${normalCnt})</button>
          <button type="button" class="st-btn ${filterMode === 'irregular' ? 'primary' : ''}" data-irr-filter="irregular" style="padding:3px 9px;font-size:11px;">イレギュラーMOD (${irrCnt})</button>
          <button type="button" class="st-btn ${filterMode === 'equipped' ? 'primary' : ''}" data-irr-filter="equipped" style="padding:3px 9px;font-size:11px;">装備中のMOD (${eqCnt})</button>
          <button type="button" class="st-btn ${filterMode === 'all' ? 'primary' : ''}" data-irr-filter="all" style="padding:3px 9px;font-size:11px;">すべてのMOD (${allMods.length})</button>
        </div>
      </div>
    `;

    let previewHtml = '';
    if (selectedMod && selDef) {
      const dispName = NS.getModDisplayName(selectedMod);
      const effText = NS.getModEffectSummary(selectedMod);
      const eqWId = mm.findEquippedWeaponOf(selectedMod.uid);
      const eqItem = eqWId ? this.endgame.getEquipmentByUid(eqWId) : null;
      const eqLabel = eqItem ? `装着中: ${this.endgame.getEquipmentDisplayName(eqItem)}` : '未装着';
      previewHtml = `
        <div style="padding:10px 12px;border-radius:8px;background:rgba(16,10,32,0.95);border:1px solid ${selectedMod.irregular ? '#d946ef' : '#6366f1'};display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:220px;">
            ${this.buildModShapePreviewHtml(selectedMod.shape, selectedMod.irregular ? '#e879f9' : selDef.color)}
            <div style="display:flex;flex-direction:column;gap:3px;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="color:${selectedMod.irregular ? '#f0abfc' : selDef.color};font-size:13px;">${esc(dispName)}</strong>
                ${selectedMod.irregular ? '<span class="irregular-badge">⚡ イレギュラー</span>' : ''}
                <span style="font-size:10px;color:#93b4d8;">(${esc(eqLabel)})</span>
              </div>
              <div style="font-size:11px;color:#d6e6fa;">${esc(effText)}</div>
              ${
                selectedMod.irregular
                  ? `<div style="font-size:10.5px;color:#f5d0fe;">現在: 強化 x${selectedMod.irregular.boostMult.toFixed(2)} ／ 逆転 x${selectedMod.irregular.invertMult.toFixed(2)}</div>`
                  : `<div style="font-size:10.5px;color:#a5b4fc;">→ 既存効果 <b>1.1x〜1.3x 強化</b> ＋ ランダム1項目 <b>0.5x〜0.8x 逆転追加</b></div>`
              }
            </div>
          </div>
          <button type="button" class="st-btn ${canExec ? 'primary' : ''}" id="btn-exec-irregularize" ${canExec ? '' : 'disabled'} style="min-width:170px;${canExec ? 'border-color:#e879f9;background:linear-gradient(135deg,#9333ea,#d946ef);color:#fff;' : ''}">
            ${selectedMod.irregular ? `⚡ 再イレギュラー化 (❖ ${selCost})` : `⚡ イレギュラー化 (❖ ${selCost})`}
          </button>
        </div>
      `;
    } else {
      previewHtml = `<div style="padding:8px 12px;border-radius:8px;background:rgba(12,18,32,0.8);border:1px dashed #3b4b75;font-size:11px;color:#9eb8da;">下の所持MOD一覧から、イレギュラー化したいMODを選択してください。</div>`;
    }

    const buildCardsHtml = (list) =>
      list.length === 0
        ? '<div class="st-empty-note" style="grid-column:1/-1;">該当するMODがありません。</div>'
        : list
            .map((mod) => {
              const def = NS.MOD_CATALOG[mod.typeId];
              if (!def) return '';
              const dispName = NS.getModDisplayName(mod);
              const effText = NS.getModEffectSummary(mod);
              const isSel = this.shopIrregularSelectedUid === mod.uid;
              const cost = mm.getIrregularizeCost(mod);
              const isEq = Boolean(mm.findEquippedWeaponOf(mod.uid));
              return `
                <div class="mod-inv-item ${mod.irregular ? 'is-irregular' : ''} ${isSel ? 'selected' : ''}" data-pick-irr-mod="${mod.uid}" style="cursor:pointer;">
                  <div class="mod-inv-top">
                    ${this.buildModShapePreviewHtml(mod.shape, mod.irregular ? '#e879f9' : def.color)}
                    <div class="mod-inv-info">
                      <div class="mod-inv-head">
                        <span class="mod-inv-name" style="color:${mod.irregular ? '#f0abfc' : def.color};">${esc(dispName)}</span>
                      </div>
                      <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        ${mod.irregular ? '<span class="irregular-badge">⚡ イレギュラー</span>' : ''}
                        <span class="mod-size-pill" style="border-color:#c084fc;color:#e9d5ff;">❖ ${cost}</span>
                        ${isEq ? '<span class="mod-size-pill" style="border-color:#38d9ff;color:#8cfaff;">装着中</span>' : ''}
                      </div>
                    </div>
                  </div>
                  <div class="mod-inv-desc">${esc(effText)}</div>
                </div>
              `;
            })
            .join('');

    container.innerHTML = `${headerHtml}${previewHtml}<div id="shop-irr-grid" class="irregular-shop-grid">${buildCardsHtml(getFilteredList(searchQuery))}</div>`;

    const bindCardClicks = () => {
      const gridEl = container.querySelector('#shop-irr-grid');
      if (!gridEl) return;
      gridEl.querySelectorAll('[data-pick-irr-mod]').forEach((el) => {
        el.addEventListener('click', () => {
          this.shopIrregularSelectedUid = el.dataset.pickIrrMod;
          this.effects.unlockAudio();
          this.effects.playUiClick();
          this._renderShopIrregularTab(container);
        });
      });
    };
    bindCardClicks();

    container.querySelector('#shop-irr-search')?.addEventListener('input', (ev) => {
      this.shopIrregularQuery = ev.target.value || '';
      const gridEl = container.querySelector('#shop-irr-grid');
      if (gridEl) {
        gridEl.innerHTML = buildCardsHtml(getFilteredList(this.shopIrregularQuery));
        bindCardClicks();
      }
    });

    container.querySelectorAll('[data-irr-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.shopIrregularFilter = btn.dataset.irrFilter;
        this._renderShopIrregularTab(container);
      });
    });

    document.getElementById('btn-exec-irregularize')?.addEventListener('click', () => {
      if (!this.shopIrregularSelectedUid) return;
      const res = mm.irregularizeMod(this.shopIrregularSelectedUid);
      this.effects.unlockAudio();
      if (!res.ok) {
        this.effects.playUiError();
        return;
      }
      this.effects.playUiPatch();
      this.showToast(
        `⚡ イレギュラー化完了！ ${NS.getModDisplayName(res.mod)}（既存 x${res.boostMult.toFixed(2)} / ${res.invertedLabel}）`,
        'success'
      );
      this.renderShopModal();
      this.onDataChanged();
    });
  }

  // ==========================================================
  // 5スロットガレージ（スッキリ最小文字数＋ホバー詳細チップ）
  // ==========================================================
  _getFilteredGarageItems() {
    const eg = this.endgame;
    const isDualGun = Boolean(this.getSkillStats()?.dualGunOnly);
    const slot = this.garageSelectedSlot;
    const terms = this.garageFilterQuery.trim().toLowerCase().split(/[\s　]+/).filter(Boolean);

    let items = eg.equipment.filter((item) => {
      if (slot === 'weapon1' && isDualGun) return item.slot === 'weapon2';
      if (slot === 'weapon2' && typeof NS.isGunSlotSaberItem === 'function' && NS.isGunSlotSaberItem(item)) return true;
      return item.slot === slot;
    });

    items = items.filter((item) => {
      const count = (item.affixes?.length || 0) + (item.isUnique && Array.isArray(item.uniqueMods) ? item.uniqueMods.length : 0);
      if (this.garageFilterAffix !== 'all') {
        const req = Number(this.garageFilterAffix);
        if (req === 0 && count !== 0) return false;
        if (req === 6 && count < 6) return false;
        if (req >= 1 && req <= 5 && count < req) return false;
      }
      if (this.garageFilterTier !== 'all') {
        const maxTier = Number(this.garageFilterTier);
        if (eg.getEquipmentBestTier(item) > maxTier) return false;
      }
      if (terms.length > 0) {
        const name = eg.getEquipmentDisplayName(item);
        const affixTxt = (item.affixes || []).map((a) => NS.formatEquipAffix(a)).join(' ');
        const uniqTxt = item.isUnique && Array.isArray(item.uniqueMods)
          ? item.uniqueMods.map((um) => NS.formatUniqueMod(um, item.uniqueId)).join(' ')
          : '';
        const hay = `${name} ${uniqTxt} ${affixTxt}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    items.sort((a, b) => {
      const aEq = eg.getEquippedSlotOf(a.uid) === slot ? 1 : 0;
      const bEq = eg.getEquippedSlotOf(b.uid) === slot ? 1 : 0;
      if (aEq !== bEq) return bEq - aEq;
      if (this.garageSort === 'affix_desc') return (b.affixes?.length || 0) - (a.affixes?.length || 0) || eg.getEquipmentBestTier(a) - eg.getEquipmentBestTier(b);
      if (this.garageSort === 'tier_asc') return eg.getEquipmentBestTier(a) - eg.getEquipmentBestTier(b) || (b.affixes?.length || 0) - (a.affixes?.length || 0);
      if (this.garageSort === 'enhance_desc') return (b.enhanceLevel || 0) - (a.enhanceLevel || 0);
      return (b.order || 0) - (a.order || 0);
    });
    return items;
  }

  _buildAffixesHtml(affixes, showRange = false) {
    if (!Array.isArray(affixes) || affixes.length === 0) {
      return '<div style="font-size:10.5px;color:#6c84a8;">補正なし</div>';
    }
    return affixes
      .map((a) => {
        const def = NS.EQUIP_AFFIX_MAP[a.id];
        const isLocal = Boolean(def?.isLocal);
        const t = a.tier || 5;
        let rngHtml = '';
        if (showRange && def && Array.isArray(def.tiers)) {
          const tInfo = def.tiers.find((x) => x.tier === t);
          if (tInfo) {
            rngHtml = ` <span style="font-size:10px;color:#7d98bc;">[${tInfo.min}〜${tInfo.max}${def.unit || ''}]</span>`;
          }
        }
        return `<div class="affix-line ${isLocal ? 'local' : ''}"><span class="tier-badge t${t}">T${t}</span><span>${esc(NS.formatEquipAffix(a))}${rngHtml}</span></div>`;
      })
      .join('');
  }

  _buildCardAffixesHtml(affixes) {
    if (!Array.isArray(affixes) || affixes.length === 0) {
      return '<div class="equip-card-affixes" style="color:#6c84a8;">補正なし</div>';
    }
    return `<div class="equip-card-affixes">${affixes
      .map((a) => {
        const def = NS.EQUIP_AFFIX_MAP[a.id];
        const isLocal = Boolean(def?.isLocal);
        const t = a.tier || 5;
        return `<div class="equip-card-affix-line ${isLocal ? 'local' : ''}"><span class="tier-badge t${t}" style="margin-right:4px;">T${t}</span>${esc(NS.formatEquipAffix(a))}</div>`;
      })
      .join('')}</div>`;
  }

  _buildGarageTotalStatsHtml(skStats) {
    const eg = this.endgame;
    const pCfg = NS.PLAYER_CONFIG || {
      maxHp: 100,
      maxEnergy: 100,
      energyRegenPerSec: 26,
      moveSpeed: 310,
      dodgeCooldown: 0.65,
      dodgeInvuln: 0.28,
      parryWindow: 0.16,
      healMaxUses: 3,
      healRatio: 0.4,
    };
    const s = skStats || (NS.createEmptySkillStats ? NS.createEmptySkillStats() : null);
    const evalB = (base, b, minVal = 0) =>
      b && typeof NS.evalBucket === 'function' ? NS.evalBucket(base, b, minVal) : Math.max(minVal, base);

    const lvBonus = this.progression ? this.progression.getLevelHpBonus() : 0;
    const maxHp = Math.round(evalB(pCfg.maxHp + lvBonus, s?.maxHp, 1));
    const maxEn = s?.bloodMagic ? 0 : Math.round(evalB(pCfg.maxEnergy, s?.maxEnergy, 0));
    const enRegen = s?.bloodMagic
      ? 0
      : evalB(pCfg.energyRegenPerSec || 26, s?.energyRegen, 0) + (maxEn * (s?.energyRegenPctPerSec || 0)) / 100;
    const drCap = Math.min(90, 75 + (s?.maxDmgReductionBonusPct || 0));
    const effDr = Math.min(drCap, Math.max(0, s?.dmgReductionPct || 0));
    const guardCap = Math.min(95, 75 + (s?.maxGuardRateBonusPct || 0));
    const effGuard = Math.min(guardCap, Math.max(0, 50 + (s?.guardRateAddPct || 0)));
    const parryMs = Math.round(evalB((pCfg.parryWindow || 0.16) * 1000, s?.parryWindow, 40));
    const dodgeCdEff = evalB(1, s?.dodgeCooldownEff, 0.25);
    const dodgeCd = (pCfg.dodgeCooldown || 0.65) / dodgeCdEff;
    const dodgeInvMs = Math.round(evalB((pCfg.dodgeInvuln || 0.28) * 1000, s?.dodgeInvuln, 60));
    const moveSpd = Math.round(evalB(pCfg.moveSpeed || 310, s?.moveSpeed, 80));
    const repairUses = (pCfg.healMaxUses || 3) + (s?.repairMaxUsesAdd || 0);
    const repairPct = Math.round(evalB((pCfg.healRatio || 0.4) * 100, s?.repairHealAmount, 5) * evalB(1, s?.lifeRecovery, 0.1));
    const repairHp = Math.round((maxHp * repairPct) / 100);
    const lifeRegenSec = (maxHp * (s?.lifeRegenPctPerSec || 0)) / 100;
    const baseBreak = NS.ENEMY_CONFIG ? NS.ENEMY_CONFIG.breakDamageMultiplier : 2.75;
    const breakMult = typeof NS.calculateBreakMultiplier === 'function' ? NS.calculateBreakMultiplier(s, baseBreak, 0, false) : baseBreak;
    const meleeBreakMult = typeof NS.calculateBreakMultiplier === 'function' ? NS.calculateBreakMultiplier(s, baseBreak, 0, true) : baseBreak;

    const w1Item = eg.getEquippedItem('weapon1');
    const w2Item = eg.getEquippedItem('weapon2');
    const w1Spec = w1Item ? eg.getEffectiveWeaponSpec(w1Item) : null;
    const w2Spec = w2Item && !s?.noGunAllowed ? eg.getEffectiveWeaponSpec(w2Item) : null;
    const w1Mod = w1Item && this.modManager ? this.modManager.computeWeaponModStats(w1Item.uid) : null;
    const w2Mod = w2Item && this.modManager ? this.modManager.computeWeaponModStats(w2Item.uid) : null;
    const w1Disp = w1Spec && NS.computeWeaponDisplayStats ? NS.computeWeaponDisplayStats(w1Spec, s, w1Mod) : null;
    const w2Disp = w2Spec && NS.computeWeaponDisplayStats ? NS.computeWeaponDisplayStats(w2Spec, s, w2Mod) : null;
    const buildDps =
      typeof NS.computeBuildEffectiveDps === 'function'
        ? NS.computeBuildEffectiveDps({
            skillStats: s,
            weapon1Spec: w1Spec,
            weapon2Spec: w2Spec,
            weapon1ModStats: w1Mod,
            weapon2ModStats: w2Mod,
            levelHpBonus: lvBonus,
          })
        : null;
    const w1EffDps = buildDps ? buildDps.weapon1Dps : w1Disp ? w1Disp.effDps : 0;
    const w2EffDps = buildDps ? buildDps.weapon2Dps : w2Disp ? w2Disp.effDps : 0;
    const totalEffDps = buildDps ? buildDps.totalDps : w1EffDps + w2EffDps;

    const liveHtml = `
      <div class="garage-live-cell"><span class="garage-live-k">総合実効DPS (対ボス)</span><span class="garage-live-v" style="color:#ffe066;">${Math.round(totalEffDps).toLocaleString()}</span></div>
      <div class="garage-live-cell"><span class="garage-live-k">武器1 / 武器2 DPS</span><span class="garage-live-v" style="color:#6ef7ff;font-size:12.5px;">${w1Spec ? Math.round(w1EffDps).toLocaleString() : '—'} / ${w2Spec ? Math.round(w2EffDps).toLocaleString() : '—'}</span></div>
      <div class="garage-live-cell"><span class="garage-live-k">最大ライフ</span><span class="garage-live-v" style="color:#6ee7b7;">${maxHp}</span></div>
      <div class="garage-live-cell"><span class="garage-live-k">軽減 / 防御</span><span class="garage-live-v" style="color:#c4b5fd;">${effDr}% / ${effGuard}%</span></div>
    `;

    const row = (k, v) => `<div class="garage-stat-row"><span>${esc(k)}</span><b>${v}</b></div>`;
    const attrs = s?.attributes || { calc: 0, drive: 0, circ: 0 };
    const traumaEff = Math.round(50 * evalB(1, s?.traumaEffect, 0.2));
    const magnetEff = Math.round(50 * evalB(1, s?.magnetEffect, 0.2));
    const afterPct = (5 * evalB(1, s?.aftershockDamage, 0.1)).toFixed(1);

    const w1Rows = w1Disp
      ? row('装備中', `<span style="color:#ffe066;">${esc(eg.getEquipmentDisplayName(w1Item))}</span>`) +
        row('タイプ', esc(`${w1Spec.categoryLabel} / ${w1Spec.damageTypeLabel}`)) +
        row('実効DPS / 体幹DPS', `<span style="color:#fde047;">${w1EffDps.toFixed(1)}</span> / ${w1Disp.effPostureDps.toFixed(1)}`) +
        (buildDps?.weapon1Detail ? row('クリ率 / クリ倍率', `${buildDps.weapon1Detail.critChancePct}% / x${buildDps.weapon1Detail.critMult.toFixed(2)}`) : '') +
        row('単発ダメージ / 攻撃速度', `${w1Disp.effDamage.toFixed(1)}${w1Disp.damageUnit} / ${w1Disp.effAps.toFixed(2)} ${esc(w1Disp.apsSuffix)}`) +
        row('射程 / 範囲', `${esc(w1Disp.rangeText)} / ${esc(w1Disp.areaText)}`) +
        (w1Disp.effEnergy !== null ? row('消費エネルギー', `${w1Disp.effEnergy.toFixed(1)}${esc(w1Disp.energyUnit)}`) : '') +
        row('対ブレイク倍率', `x${meleeBreakMult.toFixed(2)} (汎用 x${breakMult.toFixed(2)})`)
      : row('装備中', 'なし');

    const w2Rows = w2Disp
      ? row('装備中', `<span style="color:#6ef7ff;">${esc(eg.getEquipmentDisplayName(w2Item))}</span>`) +
        row('タイプ', esc(`${w2Spec.categoryLabel} / ${w2Spec.damageTypeLabel}`)) +
        row('実効DPS / 体幹DPS', `<span style="color:#6ef7ff;">${w2EffDps.toFixed(1)}</span> / ${w2Disp.effPostureDps.toFixed(1)}`) +
        (buildDps?.weapon2Detail ? row('クリ率 / クリ倍率', `${buildDps.weapon2Detail.critChancePct}% / x${buildDps.weapon2Detail.critMult.toFixed(2)}`) : '') +
        row('単発ダメージ / 攻撃速度', `${w2Disp.effDamage.toFixed(1)} / ${w2Disp.effAps.toFixed(2)} ${esc(w2Disp.apsSuffix)}`) +
        (w2Disp.effMag ? row('マガジン / リロード', `${w2Disp.effMag}発 / ${w2Disp.effReload.toFixed(2)}秒`) : '') +
        row('射程 / 範囲', `${esc(w2Disp.rangeText)} / ${esc(w2Disp.areaText)}`)
      : row('装備中', s?.noGunAllowed ? '<span style="color:#ff8a65;">機銃装備不可</span>' : 'なし');

    const modelRows = buildDps
      ? row('総合実効DPS (対ボス軽減40%基準)', `<span style="color:#ffe066;">${buildDps.totalDps.toFixed(1)} /秒</span>`) +
        (buildDps.extraDps > 0.5 ? row('派生・熱エリアDPS', `<span style="color:#fb923c;">+${buildDps.extraDps.toFixed(1)} /秒</span>`) : '') +
        (buildDps.aftershockInfo?.enabled
          ? row(
              '余波 (別枠・敵最大HP依存)',
              `<span style="color:#fbbf24;">基礎 ${buildDps.aftershockInfo.basePct.toFixed(1)}% → 対ボス実効 ${buildDps.aftershockInfo.effPct.toFixed(1)}%</span>`
            )
          : '') +
        row('対ボス実効通り率 (腐食・貫通後)', `${Math.round(buildDps.enemyDmgMult * 100)}% (最終軽減 ${buildDps.finalBossDrPct.toFixed(1)}%)`) +
        row('総合体幹DPS', `${buildDps.postureDps.toFixed(1)} /秒`) +
        `<div style="margin-top:4px;font-size:10px;color:#93b4d8;line-height:1.45;">想定維持バフ: ${
          buildDps.assumptions.length > 0 ? esc(buildDps.assumptions.join(' / ')) : '常時バフなし'
        }（余波は敵HP依存のため総合DPS除外）</div>`
      : '';

    const statsHtml = `
      ${modelRows ? `<div class="garage-stats-group"><div class="garage-stats-group-title">REALISTIC DPS // 対ボス実効DPS・バフ稼働判定</div>${modelRows}</div>` : ''}
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">WEAPON 1 // メイン武装（全補正合算）</div>
        ${w1Rows}
      </div>
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">WEAPON 2 // 機銃・自動発射（全補正合算）</div>
        ${w2Rows}
      </div>
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">DEFENSE &amp; MOBILITY // 耐久・回避・回復</div>
        ${row('最大ライフ / 自動回復', `<span style="color:#6ee7b7;">${maxHp}</span> / ${lifeRegenSec.toFixed(1)}/秒`)}
        ${row('最大エネルギー / 回復', s?.bloodMagic ? '<span style="color:#ff7b89;">0 (血の代償)</span>' : `${maxEn} / ${enRegen.toFixed(1)}/秒`)}
        ${row('ダメージ軽減 (上限)', `+${effDr}% (上限 ${drCap}%)`)}
        ${s?.hitDmgReductionPct || s?.dotDmgReductionPct ? row('ヒット / DoT追加軽減', `+${s.hitDmgReductionPct || 0}% / +${s.dotDmgReductionPct || 0}%`) : ''}
        ${row('防御率 / パリィ受付', `${s?.noNormalBlock ? '防御不可' : effGuard + '%'} / ${parryMs} ms`)}
        ${row('回避クールダウン / 無敵時間', `${dodgeCd.toFixed(2)}秒 / ${dodgeInvMs} ms`)}
        ${row('移動速度', `${moveSpd} px/秒`)}
        ${row('リペア', `${repairUses}回 (${repairHp} 回復 / ${repairPct}%)`)}
        ${row('状態異常回避 / 閾値', `+${s?.ailmentAvoidChancePct || 0}% / +${s?.ailmentThresholdIncPct || 0}%`)}
      </div>
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">AILMENTS &amp; ATTRIBUTES // 状態異常・3能力値</div>
        ${row('外傷 (物理)', `確率 ${5 + (s?.traumaChancePct || 0)}% / ライフ被ダメージ+${traumaEff}%`)}
        ${row('帯磁 (電磁)', `確率 ${5 + (s?.magnetChancePct || 0)}% / 体幹被ダメージ+${magnetEff}%`)}
        ${row('余波 (爆破)', `確率 ${5 + (s?.aftershockChancePct || 0)}% / 最大ライフ${afterPct}%`)}
        ${row('演算 / 駆動 / 循環', `${attrs.calc} / ${attrs.drive} / ${attrs.circ}`)}
      </div>
    `;

    return { liveHtml, statsHtml };
  }

  _buildTierPipsHtml(affixes) {
    if (!Array.isArray(affixes) || affixes.length === 0) {
      return '<span style="font-size:10px;color:#6c84a8;">補正なし</span>';
    }
    return affixes
      .map((a) => `<span class="tier-badge t${a.tier || 5}">T${a.tier || 5}</span>`)
      .join('');
  }

  renderGarageModal() {
    const eg = this.endgame;
    const e = this.el;
    const skStats = this.getSkillStats();
    const isDualGun = Boolean(skStats?.dualGunOnly);
    const noGunAllowed = Boolean(skStats?.noGunAllowed);

    const totalStats = this._buildGarageTotalStatsHtml(skStats);
    if (e.garageLiveStrip) e.garageLiveStrip.innerHTML = totalStats.liveHtml;
    if (e.garageStatsPane) e.garageStatsPane.innerHTML = totalStats.statsHtml;
    document.querySelectorAll('[data-garage-left-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.garageLeftTab === this.garageLeftTab);
    });
    if (e.garageEquipPane) e.garageEquipPane.classList.toggle('hidden', this.garageLeftTab !== 'equip');
    if (e.garageStatsPane) e.garageStatsPane.classList.toggle('hidden', this.garageLeftTab !== 'stats');

    if (e.garagePaperdoll) {
      const slotMeta = [
        { id: 'weapon1', title: isDualGun ? '武器1 [機銃]' : '武器1', icon: '⚔', full: false },
        { id: 'weapon2', title: noGunAllowed ? '武器2 (機銃不可)' : '武器2 (機銃)', icon: '🔫', full: false },
        { id: 'wing', title: '翼', icon: '🪽', full: false },
        { id: 'booster', title: 'ブースター', icon: '🚀', full: false },
        { id: 'core', title: 'システムコア', icon: '💠', full: true },
      ];

      e.garagePaperdoll.innerHTML = slotMeta
        .map((sm) => {
          const item = eg.getEquippedItem(sm.id);
          const isSel = this.garageSelectedSlot === sm.id;
          const bestT = item ? eg.getEquipmentBestTier(item) : 6;
          const affixCnt = item?.affixes?.length || 0;
          const tierCls = item?.isUnique ? 'unique-item' : affixCnt >= 6 ? 'tier-6' : bestT <= 3 ? `tier-${bestT}` : '';
          const isWeaponSlot = sm.id === 'weapon1' || sm.id === 'weapon2';
          const isDualSaberInW2 = Boolean(sm.id === 'weapon2' && item && typeof NS.isGunSlotSaberItem === 'function' && NS.isGunSlotSaberItem(item));
          const modUsed = item && isWeaponSlot ? this.modManager.getUsedCellCount(item.uid) : 0;
          const modMax = item && isWeaponSlot ? this.modManager.getMaxCellCount(item.uid) : 8;
          const effSpec = item && isWeaponSlot ? eg.getEffectiveWeaponSpec(item) : null;
          const wMod = item && isWeaponSlot ? this.modManager.computeWeaponModStats(item.uid) : null;
          const wDisp = effSpec && NS.computeWeaponDisplayStats ? NS.computeWeaponDisplayStats(effSpec, skStats, wMod) : null;
          const tipAttr = item ? `data-tip-item-uid="${escAttr(item.uid)}"` : '';
          const uniqueSummary =
            item?.isUnique && Array.isArray(item.uniqueMods)
              ? item.uniqueMods.map((um) => `🔒${NS.formatUniqueMod(um, item.uniqueId)}`).join(' / ')
              : '';
          const shortAffixes = uniqueSummary || (item?.affixes || [])
            .slice(0, 2)
            .map((a) => `T${a.tier || 5} ${NS.formatEquipAffix(a)}`)
            .join(' / ');
          const extraCnt = uniqueSummary ? affixCnt : Math.max(0, affixCnt - 2);

          return `
            <div class="paperdoll-slot ${sm.full ? 'full-row' : ''} ${tierCls} ${isSel ? 'active-slot' : ''}" data-select-slot="${sm.id}" ${tipAttr}>
              <div class="paperdoll-slot-kicker">
                <span>${sm.icon} ${esc(sm.title)}</span>
                <div style="display:flex;align-items:center;gap:4px;">
                  ${item?.isUnique ? '<span class="unique-pill">UNIQUE</span>' : ''}
                  ${
                    item
                      ? `<button type="button" class="lock-toggle-btn ${item.locked ? 'is-locked' : ''}" data-toggle-lock-uid="${item.uid}" title="${item.locked ? 'ロック解除' : '売却保護ロック'}">${item.locked ? '🔒' : '🔓'}</button>`
                      : ''
                  }
                  ${isSel ? '<span style="color:#ffe066;">●</span>' : ''}
                </div>
              </div>
              <div class="paperdoll-slot-name">
                ${
                  noGunAllowed && sm.id === 'weapon2' && !isDualSaberInW2
                    ? '<span style="color:#ff8a65;">装備無効 (機銃装備不可)</span>'
                    : item
                      ? esc(eg.getEquipmentDisplayName(item))
                      : '<span style="color:#6c84a8;">未装備</span>'
                }
              </div>
              ${
                wDisp
                  ? `<div class="paperdoll-slot-meta"><span style="color:#ffe066;font-weight:800;">DPS ${wDisp.effDps.toFixed(1)}</span> ・ ${esc(effSpec.damageTypeLabel)}${isDualSaberInW2 ? ' <span style="color:#fde047;">[二刀流]</span>' : ''}</div>`
                  : ''
              }
              <div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:2px;">
                ${item?.isUnique ? '<span class="tier-badge unique-lock">🔒固有</span>' : ''}${item ? this._buildTierPipsHtml(item.affixes) : ''}
              </div>
              ${shortAffixes ? `<div class="paperdoll-slot-meta" style="${uniqueSummary ? 'color:#fef08a;' : ''}">${esc(shortAffixes)}${extraCnt > 0 ? ` 他+${extraCnt}` : ''}</div>` : ''}
              ${
                item && isWeaponSlot
                  ? `<div class="paperdoll-slot-actions">
                      <button type="button" class="st-btn" data-open-mod-weapon="${item.uid}" style="padding:2px 8px;font-size:10.5px;border-color:#c084fc;color:#e9d5ff;">
                        MOD ${modUsed}/${modMax}
                      </button>
                    </div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      e.garagePaperdoll.querySelectorAll('[data-select-slot]').forEach((card) => {
        card.addEventListener('click', (ev) => {
          if (ev.target.closest('[data-open-mod-weapon]') || ev.target.closest('[data-toggle-lock-uid]')) return;
          this.garageSelectedSlot = card.dataset.selectSlot;
          this.garageSelectedSellUids.clear();
          this.effects.unlockAudio();
          this.effects.playUiTab();
          this.renderGarageModal();
        });
      });

      e.garagePaperdoll.querySelectorAll('[data-toggle-lock-uid]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const uid = btn.dataset.toggleLockUid;
          const res = eg.toggleEquipmentLock(uid);
          if (res.ok) {
            if (res.locked) this.garageSelectedSellUids.delete(uid);
            this.renderGarageModal();
          }
        });
      });

      e.garagePaperdoll.querySelectorAll('[data-open-mod-weapon]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          this.effects.unlockAudio();
          this.openModModal(btn.dataset.openModWeapon);
        });
      });
    }

    // ロードアウト枠（装備5部位 ＋ スキルツリー同時保存・リネーム対応・未解放時は非表示）
    if (e.garageLoadoutBox) {
      const maxSlots = eg.getMaxLoadoutSlots();
      e.garageLoadoutBox.classList.toggle('hidden', maxSlots <= 0);
      if (maxSlots > 0) {
        let rowsHtml = '';
        for (let i = 0; i < maxSlots; i++) {
          const lo = eg.loadouts[i];
          const skCount = Array.isArray(lo?.skillNodeIds) ? lo.skillNodeIds.length : 0;
          const isEditing = this.editingLoadoutIndex === i && Boolean(lo);
          const loTip = lo
            ? `保存内容: 装備5部位 ＋ スキルツリー ${skCount}ノード（✎で名前変更）`
            : '未使用スロット：保存で現在の状態を登録／読込で確認後に装備＆スキルをまっさらな状態へ初期化';
          rowsHtml += `
            <div class="loadout-row" data-tip="${escAttr(loTip)}">
              ${
                isEditing
                  ? `<div style="display:flex;align-items:center;gap:4px;flex:1;min-width:0;">
                      <input type="text" maxlength="24" class="loadout-name-input" data-rename-input="${i}" value="${escAttr(lo.name)}" style="flex:1;min-width:0;padding:2px 6px;border-radius:5px;border:1px solid #38d9ff;background:#091325;color:#f3f8ff;font-size:11.5px;font-weight:700;" />
                      <button type="button" class="st-btn primary" data-rename-commit="${i}" style="padding:2px 7px;font-size:10.5px;">確定</button>
                    </div>`
                  : `<div style="display:flex;align-items:center;gap:5px;min-width:0;flex:1;">
                      <span style="font-weight:800;color:${lo ? '#e6f2ff' : '#6c84a8'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                        ${lo ? `${esc(lo.name)} <span style="font-size:10px;color:#5eead4;">(SP:${skCount})</span>` : `Slot ${i + 1}`}
                      </span>
                      ${
                        lo
                          ? `<button type="button" class="lock-toggle-btn" data-rename-loadout="${i}" title="名前を変更" style="padding:1px 5px;font-size:10px;">✎</button>`
                          : ''
                      }
                    </div>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="st-btn" data-save-loadout="${i}" style="padding:2px 8px;font-size:10.5px;">保存</button>
                      <button type="button" class="st-btn ${lo ? 'primary' : ''}" data-load-loadout="${i}" style="padding:2px 8px;font-size:10.5px;">読込</button>
                    </div>`
              }
            </div>
          `;
        }
        e.garageLoadoutBox.innerHTML = `<div class="tm-section-title">LOADOUT: 装備+スキル (${maxSlots}/6)</div>${rowsHtml}`;

        e.garageLoadoutBox.querySelectorAll('[data-rename-loadout]').forEach((btn) => {
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            this.editingLoadoutIndex = Number(btn.dataset.renameLoadout);
            this.renderGarageModal();
            const inp = e.garageLoadoutBox.querySelector(`[data-rename-input="${this.editingLoadoutIndex}"]`);
            if (inp) {
              inp.focus();
              inp.select();
            }
          });
        });
        e.garageLoadoutBox.querySelectorAll('[data-rename-input]').forEach((inp) => {
          const idx = Number(inp.dataset.renameInput);
          const commit = () => {
            if (this.editingLoadoutIndex !== idx) return;
            const res = eg.renameLoadout(idx, inp.value);
            this.editingLoadoutIndex = null;
            if (res.ok) {
              this.effects.unlockAudio();
              this.effects.playUiClick();
              this.showToast(`ロードアウト名を変更：「${res.name}」`, 'info');
            }
            this.renderGarageModal();
          };
          inp.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') {
              ev.preventDefault();
              commit();
            } else if (ev.key === 'Escape') {
              ev.preventDefault();
              this.editingLoadoutIndex = null;
              this.renderGarageModal();
            }
          });
          const commitBtn = e.garageLoadoutBox.querySelector(`[data-rename-commit="${idx}"]`);
          commitBtn?.addEventListener('click', (ev) => {
            ev.stopPropagation();
            commit();
          });
        });

        e.garageLoadoutBox.querySelectorAll('[data-save-loadout]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.saveLoadout);
            const saveRes = eg.saveLoadout(idx, null, this.skillManager);
            this.editingLoadoutIndex = null;
            const loName = saveRes?.loadout?.name || `ロードアウト #${idx + 1}`;
            this.effects.unlockAudio();
            this.effects.playUiEquip();
            this.showToast(`「${loName}」保存（装備＋スキル${this.skillManager.allocatedIds.size}個）`, 'success');
            this.renderGarageModal();
          });
        });
        e.garageLoadoutBox.querySelectorAll('[data-load-loadout]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.loadLoadout);
            const lo = eg.loadouts[idx];
            if (!lo) {
              const confirmed = window.confirm(
                `未使用のロードアウト（Slot ${idx + 1}）を読み込みます。\n現在の装備5部位とスキルツリー（スターゲイザー含む）をまっさらな状態にリセットします。\n（※ 所持装備やスキルポイントは失われません）\n\nよろしいですか？`
              );
              if (!confirmed) return;
              eg.resetToBlankLoadout(this.skillManager);
              this.editingLoadoutIndex = null;
              this.effects.unlockAudio();
              this.effects.playUiCancel();
              this.showToast(`Slot ${idx + 1}（未使用）読込：装備とスキルをまっさらな状態に初期化しました`, 'info');
              this.renderGarageModal();
              this.onDataChanged();
              return;
            }
            const loName = lo.name || `ロードアウト #${idx + 1}`;
            const res = eg.applyLoadout(idx, isDualGun, this.skillManager);
            this.editingLoadoutIndex = null;
            if (res.ok) {
              this.effects.unlockAudio();
              this.effects.playUiEquip();
              this.showToast(`「${loName}」読込（装備＋スキル${res.skillsApplied}個）`, 'success');
              this.renderGarageModal();
              this.onDataChanged();
            }
          });
        });
      }
    }

    const items = this._getFilteredGarageItems();
    const slotInfo = NS.EQUIP_SLOTS.find((s) => s.id === this.garageSelectedSlot);
    const equippedInSlot = eg.getEquippedItem(this.garageSelectedSlot);
    if (e.garageInvTitle) {
      e.garageInvTitle.textContent = `${slotInfo ? slotInfo.label : this.garageSelectedSlot} (${items.length}件) — ホバーで装備中と比較`;
    }
    if (e.btnGarageStripMods && this.modManager && typeof this.modManager.countModsOnUnequipped === 'function') {
      const eqUids = new Set(Object.values(eg.equippedSlots || {}).filter(Boolean));
      const { modCount } = this.modManager.countModsOnUnequipped(eqUids);
      e.btnGarageStripMods.textContent = modCount > 0 ? `未装備MOD回収 (${modCount})` : '未装備MOD回収 (0)';
      e.btnGarageStripMods.classList.toggle('primary', modCount > 0);
      e.btnGarageStripMods.disabled = modCount === 0;
    }
    if (e.btnGarageToggleSell) {
      e.btnGarageToggleSell.textContent = `売却モード: ${this.garageSellMode ? 'ON' : 'OFF'}`;
      e.btnGarageToggleSell.classList.toggle('danger', this.garageSellMode);
    }
    if (e.garageBulkSellBar) {
      e.garageBulkSellBar.classList.toggle('hidden', !this.garageSellMode);
      let sumGold = 0;
      for (const uid of this.garageSelectedSellUids) {
        sumGold += eg.getEquipmentSellPrice(eg.getEquipmentByUid(uid));
      }
      if (e.garageSellCountText) {
        e.garageSellCountText.textContent = `選択中: ${this.garageSelectedSellUids.size}個 (売却額 +$${sumGold.toLocaleString()})`;
      }
    }

    if (!e.garageList) return;
    if (items.length === 0) {
      e.garageList.innerHTML = '<div class="st-empty-note" style="grid-column:1/-1;">該当装備なし</div>';
      return;
    }

    e.garageList.innerHTML = items
      .map((item) => {
        const eqSlot = eg.getEquippedSlotOf(item.uid);
        const isEquippedHere = eqSlot === this.garageSelectedSlot;
        const isLocked = Boolean(item.locked);
        const isSellSel = !isLocked && this.garageSelectedSellUids.has(item.uid);
        const sellPrice = eg.getEquipmentSellPrice(item);
        const isWeapon = eg.isWeaponBaseId(item.baseId);
        const effSpec = isWeapon ? eg.getEffectiveWeaponSpec(item) : null;
        const wMod = isWeapon ? this.modManager.computeWeaponModStats(item.uid) : null;
        const wDisp = effSpec && NS.computeWeaponDisplayStats ? NS.computeWeaponDisplayStats(effSpec, skStats, wMod) : null;
        const modUsed = isWeapon ? this.modManager.getUsedCellCount(item.uid) : 0;
        const modMax = isWeapon ? this.modManager.getMaxCellCount(item.uid) : 8;
        const cmpUidAttr = !isEquippedHere && equippedInSlot ? ` data-tip-compare-uid="${escAttr(equippedInSlot.uid)}"` : '';
        const cannotSell = Boolean(eqSlot || isLocked);

        const uniqueCardHtml =
          item.isUnique && Array.isArray(item.uniqueMods) && item.uniqueMods.length > 0
            ? `<div style="display:flex;flex-direction:column;gap:2px;padding:4px 6px;border-radius:6px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.45);">` +
              item.uniqueMods
                .map(
                  (um) =>
                    `<div class="equip-card-affix-line unique-locked"><span class="tier-badge unique-lock" style="margin-right:4px;">🔒固有</span>${esc(NS.formatUniqueMod(um, item.uniqueId))}</div>`
                )
                .join('') +
              `</div>`
            : '';

        return `
          <div class="equip-inv-card ${item.isUnique ? 'unique-item' : ''} ${isEquippedHere ? 'equipped' : ''} ${isLocked ? 'locked' : ''} ${isSellSel ? 'sell-selected' : ''} ${!item.isUnique && (item.affixes?.length || 0) >= 6 ? 'six-affix' : ''}" data-card-uid="${item.uid}" data-tip-item-uid="${escAttr(item.uid)}"${cmpUidAttr}>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="font-size:12.5px;color:${item.isUnique ? '#fef08a' : '#f3f8ff'};">${esc(eg.getEquipmentDisplayName(item))}</strong>
              <div style="display:flex;gap:4px;align-items:center;">
                ${item.isUnique ? '<span class="unique-pill">UNIQUE</span>' : ''}
                ${item.isNew ? '<span class="new-item-badge">NEW</span>' : ''}
                ${eqSlot ? '<span class="equip-type-pill">装備中</span>' : ''}
                <button type="button" class="lock-toggle-btn ${isLocked ? 'is-locked' : ''}" data-toggle-lock-uid="${item.uid}" title="${isLocked ? 'ロック解除' : '売却保護ロック'}">${isLocked ? '🔒' : '🔓'}</button>
              </div>
            </div>
            ${uniqueCardHtml}
            ${
              wDisp
                ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:10.5px;">
                    <span style="color:#ffe066;font-weight:800;">DPS ${wDisp.effDps.toFixed(1)} <span style="color:#9eb8da;font-weight:600;">(ATK ${effSpec.damage.toFixed(1)})</span></span>
                    <div style="display:flex;align-items:center;gap:4px;">
                      <span style="color:#93c5fd;">${esc(effSpec.damageTypeLabel)}</span>
                      ${
                        modUsed > 0 || modMax > 8
                          ? `<button type="button" class="st-btn" data-inv-open-mod="${item.uid}" style="padding:1px 6px;font-size:10px;border-color:#c084fc;color:#e9d5ff;">MOD ${modUsed}/${modMax}</button>`
                          : ''
                      }
                      ${
                        !isEquippedHere && modUsed > 0 && equippedInSlot && eg.isWeaponBaseId(equippedInSlot.baseId)
                          ? `<button type="button" class="st-btn" data-transfer-mod-from="${item.uid}" style="padding:1px 6px;font-size:10px;border-color:#5eead4;color:#99f6e4;" title="この武器のMODを現在装備中の武器へ一括移植">MOD移植</button>`
                          : ''
                      }
                    </div>
                  </div>`
                : (() => {
                    const imps = typeof NS.getEquipmentImplicits === 'function' ? NS.getEquipmentImplicits(item) : [];
                    if (imps.length === 0) return '';
                    return `<div style="font-size:10px;color:#6ef7ff;background:rgba(56,217,255,0.08);border:1px solid rgba(56,217,255,0.22);border-radius:5px;padding:3px 6px;">★ ${imps.map((im) => esc(NS.formatEquipAffix(im))).join(' / ')}</div>`;
                  })()
            }
            ${this._buildCardAffixesHtml(item.affixes)}
            <div style="display:flex;gap:6px;margin-top:auto;align-items:center;">
              ${
                this.garageSellMode
                  ? `<button type="button" class="st-btn ${isSellSel ? 'danger' : ''}" data-toggle-sell-uid="${item.uid}" ${cannotSell ? 'disabled' : ''} style="flex:1;">
                      ${eqSlot ? '装備中' : isLocked ? '🔒 ロック中' : isSellSel ? `✓ 売却 ($${sellPrice})` : `選択 ($${sellPrice})`}
                    </button>`
                  : `<button type="button" class="st-btn ${isEquippedHere ? '' : 'primary'}" data-equip-uid="${item.uid}" ${isEquippedHere ? 'disabled' : ''} style="flex:1;">
                      ${isEquippedHere ? '装備中' : '装備'}
                    </button>
                    ${!eqSlot && !isLocked ? `<button type="button" class="st-btn" data-quick-sell-uid="${item.uid}">$${sellPrice}</button>` : ''}`
              }
            </div>
          </div>
        `;
      })
      .join('');

    e.garageList.querySelectorAll('[data-toggle-lock-uid]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const uid = btn.dataset.toggleLockUid;
        const res = eg.toggleEquipmentLock(uid);
        if (res.ok) {
          if (res.locked) this.garageSelectedSellUids.delete(uid);
          this.renderGarageModal();
        }
      });
    });

    e.garageList.querySelectorAll('[data-inv-open-mod]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.effects.unlockAudio();
        this.openModModal(btn.dataset.invOpenMod);
      });
    });

    e.garageList.querySelectorAll('[data-transfer-mod-from]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const fromUid = btn.dataset.transferModFrom;
        const target = eg.getEquippedItem(this.garageSelectedSlot);
        if (!target || !fromUid || fromUid === target.uid) return;
        const tr = this.modManager.transferModsBetweenWeapons(fromUid, target.uid);
        this.effects.unlockAudio();
        if (tr.ok && (tr.moved > 0 || tr.overflow > 0)) {
          this.effects.playUiEquip();
          const ov = tr.overflow > 0 ? `（枠不足 ${tr.overflow}個はインベントリへ返却）` : '';
          this.showToast(`MOD ${tr.moved}個を装備中武器へ移植しました${ov}`, 'success');
          this.renderGarageModal();
          this.onDataChanged();
        } else {
          this.effects.playUiError();
        }
      });
    });

    e.garageList.querySelectorAll('[data-equip-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const newUid = btn.dataset.equipUid;
        const prevItem = eg.getEquippedItem(this.garageSelectedSlot);
        const prevUid = prevItem ? prevItem.uid : null;
        const isWeaponSlot = this.garageSelectedSlot === 'weapon1' || this.garageSelectedSlot === 'weapon2';
        const res = eg.equipItemToSlot(this.garageSelectedSlot, newUid, isDualGun);
        if (res.ok) {
          // 新武器のMOD枠が空で、旧武器にMODが積まれていれば自動で移植して付け替えの手間をゼロに！
          if (
            isWeaponSlot &&
            prevUid &&
            prevUid !== newUid &&
            this.modManager.getEquippedPlacements(newUid).length === 0 &&
            this.modManager.getEquippedPlacements(prevUid).length > 0
          ) {
            const tr = this.modManager.transferModsBetweenWeapons(prevUid, newUid);
            if (tr.ok && tr.moved > 0) {
              const ov = tr.overflow > 0 ? `（枠不足 ${tr.overflow}個はインベントリへ）` : '';
              this.showToast(`旧武器からMOD ${tr.moved}個を自動移植しました${ov}`, 'success');
            }
          }
          this.effects.unlockAudio();
          this.effects.playUiEquip();
          this.renderGarageModal();
          this.onDataChanged();
        } else {
          this.effects.unlockAudio();
          this.effects.playUiError();
          if (res.reason === 'incompatible_with_heat_weapon') {
            this.showToast('エラー：熱武器（ビーム）装備中はゼファルクスを機銃スロットに装備できません', 'error');
          } else if (res.reason === 'incompatible_with_dual_saber') {
            this.showToast('エラー：機銃スロットにゼファルクスを装備中は熱武器（ビーム）を装備できません', 'error');
          } else {
            this.showToast('エラー：このスロットには装備できません', 'error');
          }
        }
      });
    });

    e.garageList.querySelectorAll('[data-quick-sell-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.quickSellUid;
        const res = eg.sellEquipment([uid]);
        if (res.soldCount > 0) {
          if (!eg.getEquipmentByUid(uid)) {
            this.modManager.unequipAllForWeapon(uid);
          }
          this.progression.addMoney(res.totalGold);
          this.showToast(`売却 +$${res.totalGold}`, 'info');
          this.renderGarageModal();
          this.onDataChanged();
        }
      });
    });

    e.garageList.querySelectorAll('[data-toggle-sell-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.toggleSellUid;
        if (this.garageSelectedSellUids.has(uid)) this.garageSelectedSellUids.delete(uid);
        else this.garageSelectedSellUids.add(uid);
        this.renderGarageModal();
      });
    });
  }

  // ==========================================================
  // テストモード内の装備＆キーエディタ
  // ==========================================================
  renderTestEditors() {
    const e = this.el;
    const eg = this.endgame;
    if (e.tmEditEquipSelect) {
      const prev = e.tmEditEquipSelect.value;
      e.tmEditEquipSelect.innerHTML = eg.equipment
        .map((it) => `<option value="${it.uid}">[${it.slot}] ${esc(eg.getEquipmentDisplayName(it))} (${it.uid})</option>`)
        .join('');
      if (prev && eg.getEquipmentByUid(prev)) e.tmEditEquipSelect.value = prev;
      this.renderTestEquipEditorBody();
    }
    if (e.tmEditKeySelect) {
      const prev = e.tmEditKeySelect.value;
      e.tmEditKeySelect.innerHTML =
        eg.keys.length === 0
          ? '<option value="">キー未所持</option>'
          : eg.keys
              .map((k) => `<option value="${k.uid}">${esc(eg.getKeyDisplayName(k))} (${k.uid})</option>`)
              .join('');
      if (prev && eg.getKeyByUid(prev)) e.tmEditKeySelect.value = prev;
      this.renderTestKeyEditorBody();
    }
  }

  renderTestEquipEditorBody() {
    const e = this.el;
    const item = this.endgame.getEquipmentByUid(e.tmEditEquipSelect?.value);
    if (!item || !e.tmEditEquipAffixes) return;
    if (e.tmEditEquipEnh) e.tmEditEquipEnh.value = String(item.enhanceLevel || 0);
    if (!item.affixes || item.affixes.length === 0) {
      e.tmEditEquipAffixes.innerHTML = '<div style="font-size:11px;color:#7d95b8;">補正なし</div>';
      return;
    }
    e.tmEditEquipAffixes.innerHTML = item.affixes
      .map(
        (a, idx) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;padding:3px 6px;border-radius:5px;background:#0d1729;">
            <span><span class="tier-badge t${a.tier || 5}">T${a.tier || 5}</span> ${esc(NS.formatEquipAffix(a))}</span>
            <button type="button" class="st-btn danger" data-del-affix-idx="${idx}" style="padding:2px 7px;font-size:10px;">削除</button>
          </div>
        `
      )
      .join('');

    e.tmEditEquipAffixes.querySelectorAll('[data-del-affix-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.delAffixIdx);
        item.affixes.splice(idx, 1);
        this.endgame._save();
        this.endgame._emit();
        this.renderTestEditors();
        this.onDataChanged();
      });
    });
  }

  renderTestKeyEditorBody() {
    const e = this.el;
    const keyObj = this.endgame.getKeyByUid(e.tmEditKeySelect?.value);
    if (!e.tmEditKeyMods) return;
    if (!keyObj || !keyObj.mods || keyObj.mods.length === 0) {
      e.tmEditKeyMods.innerHTML = '<div style="font-size:11px;color:#7d95b8;">キー補正なし</div>';
      return;
    }
    e.tmEditKeyMods.innerHTML = keyObj.mods
      .map(
        (p, idx) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;padding:3px 6px;border-radius:5px;background:#161028;">
            <span><span class="key-mod-down">▼ ${esc(NS.formatKeyDownside(p.downside))}</span> / <span class="key-mod-up">▲ ${esc(NS.formatKeyUpside(p.upside))}</span></span>
            <button type="button" class="st-btn danger" data-del-keymod-idx="${idx}" style="padding:2px 7px;font-size:10px;">削除</button>
          </div>
        `
      )
      .join('');
    e.tmEditKeyMods.querySelectorAll('[data-del-keymod-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.delKeymodIdx);
        keyObj.mods.splice(idx, 1);
        this.endgame._save();
        this.endgame._emit();
        this.renderTestEditors();
        this.onDataChanged();
      });
    });
  }

  // ==========================================================
  // パッチターミナル（5種パッチの確認＆装備クラフトUI）
  // ==========================================================
  renderPatchModal() {
    const eg = this.endgame;
    const e = this.el;
    const patchList = NS.PATCH_LIST || [];
    const patchDef = (NS.PATCH_CATALOG && NS.PATCH_CATALOG[this.selectedPatchId]) || patchList[0];
    if (!patchDef) return;
    this.selectedPatchId = patchDef.id;

    // 1. 左カラム：所持パッチ一覧
    if (e.patchCurrencyList) {
      e.patchCurrencyList.innerHTML = patchList
        .map((p) => {
          const cnt = eg.patches[p.id] || 0;
          const active = p.id === this.selectedPatchId;
          return `
            <button type="button" class="patch-item-card ${active ? 'active' : ''}" data-select-patch="${p.id}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                <strong style="font-size:13.5px;color:${p.color};">${p.icon} ${esc(p.name)}</strong>
                <span class="patch-count-pill" style="color:${cnt > 0 ? '#ffe066' : '#6c84a8'};">× ${cnt}</span>
              </div>
              <div style="font-size:11px;color:#b8d0ee;line-height:1.45;">${esc(p.desc)}</div>
              ${NS.PATCH_FLAVORS && NS.PATCH_FLAVORS[p.id] ? `<div style="font-size:10px;color:#8ba7c9;font-style:italic;margin-top:3px;line-height:1.35;">${esc(NS.PATCH_FLAVORS[p.id])}</div>` : ''}
            </button>
          `;
        })
        .join('');

      e.patchCurrencyList.querySelectorAll('[data-select-patch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectedPatchId = btn.dataset.selectPatch;
          this.patchLastResult = null;
          this.patchTargetCellKey = null;
          this.renderPatchModal();
        });
      });
    }

    // 2. 中央カラム：対象装備リスト
    let items = eg.equipment.slice();
    if (this.patchSlotFilter !== 'all') {
      items = items.filter((it) => it.slot === this.patchSlotFilter);
    }
    if (patchDef.weaponOnly) {
      items = items.filter((it) => eg.isWeaponBaseId(it.baseId));
    }
    items.sort((a, b) => {
      const aEq = eg.isEquipmentEquipped(a.uid) ? 1 : 0;
      const bEq = eg.isEquipmentEquipped(b.uid) ? 1 : 0;
      if (aEq !== bEq) return bEq - aEq;
      return (b.affixes?.length || 0) - (a.affixes?.length || 0) || (b.order || 0) - (a.order || 0);
    });

    if (!this.patchTargetUid || !items.some((it) => it.uid === this.patchTargetUid)) {
      this.patchTargetUid = items[0]?.uid || null;
      this.patchTargetAffixIdx = 0;
      this.patchTargetCellKey = null;
    }

    if (e.patchEquipList) {
      if (items.length === 0) {
        e.patchEquipList.innerHTML = '<div class="st-empty-note">対象の装備がありません</div>';
      } else {
        e.patchEquipList.innerHTML = items
          .map((it) => {
            const active = it.uid === this.patchTargetUid;
            const eqSlot = eg.getEquippedSlotOf(it.uid);
            const isWeapon = eg.isWeaponBaseId(it.baseId);
            const modMax = isWeapon ? 8 + eg.getExtraModCells(it.uid).length : 0;
            const affixSummary = (it.affixes || [])
              .slice(0, 3)
              .map((a) => `T${a.tier || 5}:${NS.formatEquipAffix(a)}`)
              .join(' / ');
            const moreCnt = Math.max(0, (it.affixes?.length || 0) - 3);
            return `
              <button type="button" class="patch-equip-row ${it.isUnique ? 'unique-item' : ''} ${active ? 'active' : ''}" data-patch-equip="${it.uid}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                  <strong style="font-size:12.5px;color:${it.isUnique ? '#fef08a' : '#f3f8ff'};">${esc(eg.getEquipmentDisplayName(it))}</strong>
                  <span style="font-size:10px;color:${it.isUnique ? '#fde68a' : '#8ea6c7'};">${it.isUnique ? '★ UNIQUE' : eqSlot ? '装備中' : it.slot}</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;">
                  <div style="display:flex;gap:3px;flex-wrap:wrap;">${it.isUnique ? '<span class="tier-badge unique-lock">🔒固有</span>' : ''}${this._buildTierPipsHtml(it.affixes)}</div>
                  ${isWeapon ? `<span style="font-size:10px;color:#e9d5ff;">MOD枠 ${modMax}/12</span>` : ''}
                </div>
                ${it.isUnique && Array.isArray(it.uniqueMods) ? `<div style="font-size:10px;color:#fef08a;text-align:left;line-height:1.3;">${it.uniqueMods.map((um) => `🔒${esc(NS.formatUniqueMod(um, it.uniqueId))}`).join(' / ')}</div>` : ''}
                ${affixSummary ? `<div style="font-size:10px;color:#9eb8da;text-align:left;line-height:1.3;">${esc(affixSummary)}${moreCnt > 0 ? ` 他+${moreCnt}` : ''}</div>` : ''}
              </button>
            `;
          })
          .join('');

        e.patchEquipList.querySelectorAll('[data-patch-equip]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.patchTargetUid = btn.dataset.patchEquip;
            this.patchTargetAffixIdx = 0;
            this.patchTargetCellKey = null;
            this.patchLastResult = null;
            this.renderPatchModal();
          });
        });
      }
    }

    // 3. 右カラム：クラフトワークベンチ
    if (!e.patchWorkbench) return;
    const item = eg.getEquipmentByUid(this.patchTargetUid);
    if (!item) {
      e.patchWorkbench.innerHTML = '<div class="st-empty-note">左からパッチと対象装備を選択してください。</div>';
      return;
    }

    const ownedCnt = eg.patches[patchDef.id] || 0;
    const affixes = Array.isArray(item.affixes) ? item.affixes : [];
    if (this.patchTargetAffixIdx >= affixes.length) this.patchTargetAffixIdx = Math.max(0, affixes.length - 1);

    let bodyHtml = '';
    let canApply = ownedCnt > 0;
    let rateText = '成功率 100%';
    const applyBtnLabel = `${patchDef.icon} ${patchDef.name}を使用（所持: ${ownedCnt}）`;

    if (patchDef.id === 'modify' || patchDef.id === 'adjust' || patchDef.id === 'improve') {
      if (affixes.length === 0) {
        canApply = false;
        bodyHtml = '<div class="st-empty-note">この装備には補正が付いていません。先に「追加パッチ」で補正を追加してください。</div>';
      } else {
        const selAffix = affixes[this.patchTargetAffixIdx];
        const curTier = selAffix?.tier || 5;
        if (patchDef.id === 'improve') {
          if (curTier <= 1) {
            canApply = false;
            rateText = '最大ティア (T1) 到達済み';
          } else {
            const rPct = NS.getImprovePatchRatePct(curTier);
            rateText = `T${curTier} → T${curTier - 1} 昇格成功率: ${rPct}%`;
          }
        } else if (patchDef.id === 'adjust') {
          const aDef = NS.EQUIP_AFFIX_MAP[selAffix.id];
          const tInfo = (aDef?.tiers || []).find((x) => x.tier === curTier);
          rateText = tInfo
            ? `確定成功（T${curTier} 範囲: ${tInfo.min}〜${tInfo.max}${aDef.unit || ''} 内で再抽選）`
            : '確定成功';
        } else {
          rateText = `確定成功（T${curTier} を維持して別補正へ変更）`;
        }

        bodyHtml = `
          <div style="font-size:11.5px;color:#9ec5ea;margin-bottom:4px;">対象の補正を1つ選択してください：</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${affixes
              .map((a, idx) => {
                const sel = idx === this.patchTargetAffixIdx;
                const aDef = NS.EQUIP_AFFIX_MAP[a.id];
                const tInfo = (aDef?.tiers || []).find((x) => x.tier === (a.tier || 5));
                const rngTxt = tInfo ? `(${tInfo.min}〜${tInfo.max}${aDef.unit || ''})` : '';
                return `
                  <button type="button" class="patch-affix-btn ${sel ? 'selected' : ''}" data-patch-affix-idx="${idx}">
                    <span><span class="tier-badge t${a.tier || 5}">T${a.tier || 5}</span> ${esc(NS.formatEquipAffix(a))}</span>
                    <span style="font-size:10.5px;color:#8aa5c9;">${esc(rngTxt)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        `;
      }
    } else if (patchDef.id === 'add') {
      const cnt = affixes.length;
      const maxNormal = NS.getMaxNormalAffixCount ? NS.getMaxNormalAffixCount(item) : 6;
      const uCnt = item.isUnique && Array.isArray(item.uniqueMods) ? item.uniqueMods.length : 0;
      if (cnt >= maxNormal) {
        canApply = false;
        rateText = `最大クラフト補正数 (${cnt}/${maxNormal}) 到達済み`;
      } else {
        const rPct = NS.getAddPatchRatePct(cnt + uCnt);
        rateText = `クラフト補正数 ${cnt} → ${cnt + 1}（上限${maxNormal}） 追加成功率: ${rPct}%`;
      }
      bodyHtml = `
        <div style="font-size:12px;color:#cfe4ff;margin-bottom:6px;">現在のクラフト可能補正（${cnt}/${maxNormal}${uCnt > 0 ? ` ＋ 🔒固有${uCnt}＝計${cnt + uCnt}/6` : ''}）：</div>
        <div style="display:flex;flex-direction:column;gap:4px;padding:10px;border-radius:8px;background:rgba(12,20,36,0.9);border:1px solid #22385a;">
          ${this._buildAffixesHtml(affixes)}
        </div>
      `;
    } else if (patchDef.id === 'expand') {
      const extraSet = new Set(eg.getExtraModCells(item.uid));
      const extraCount = extraSet.size;
      if (!this.patchTargetCellKey || extraSet.has(this.patchTargetCellKey)) {
        this.patchTargetCellKey = null;
        for (let c = 0; c < 4; c++) {
          if (!extraSet.has(`2,${c}`)) {
            this.patchTargetCellKey = `2,${c}`;
            break;
          }
        }
      }
      if (extraCount >= 4) {
        canApply = false;
        rateText = '最大枠 (3×4 = 12枠) 到達済み';
      } else {
        const rPct = NS.getExpandPatchRatePct(extraCount);
        rateText = `${8 + extraCount} → ${9 + extraCount}枠 増設成功率: ${rPct}%`;
        if (!this.patchTargetCellKey) canApply = false;
      }

      let gridHtml = '';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const key = `${r},${c}`;
          const isOpen = r < 2 || extraSet.has(key);
          const isSel = !isOpen && this.patchTargetCellKey === key;
          if (isOpen) {
            gridHtml += `<div class="patch-expand-cell open">${r < 2 ? '基本' : '開放済'}</div>`;
          } else {
            gridHtml += `<button type="button" class="patch-expand-cell lock ${isSel ? 'selected' : ''}" data-expand-cell="${key}">${isSel ? '★ 増設先' : '🔒 未開放'}</button>`;
          }
        }
      }
      bodyHtml = `
        <div style="font-size:11.5px;color:#f9a8d4;margin-bottom:6px;">3行目の未開放マスから増設したい箇所を選択してください（現在 ${8 + extraCount}/12 枠）：</div>
        <div class="patch-expand-grid">${gridHtml}</div>
      `;
    }

    const resultHtml = this.patchLastResult
      ? `<div class="patch-result-banner ${this.patchLastResult.success ? 'success' : 'fail'}">${esc(this.patchLastResult.message)}</div>`
      : '';

    const safetyNote = `
      <div style="padding:7px 10px;border-radius:7px;background:rgba(14,26,46,0.8);border:1px solid #22395a;font-size:10.5px;color:#9eb8da;line-height:1.5;">
        <span style="color:#6ee7b7;font-weight:800;">※ 失敗しても装備や既存補正は消滅・劣化しません（パッチのみ消費）。</span><br>
        改善率: T5→4(65%) / T4→3(40%) / T3→2(18%) / T2→1(5%) ｜ 追加率: 90/75/55/35/15/5% ｜ 増設率: 30/15/7/3%
      </div>
    `;

    const uniqueLockedBlockHtml =
      item.isUnique && Array.isArray(item.uniqueMods) && item.uniqueMods.length > 0
        ? `<div class="patch-unique-locked-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:11px;font-weight:900;color:#fde047;">🔒 固有ユニーク補正（固定・修正／調整／改善不可）</span>
              <span class="unique-pill">UNIQUE</span>
            </div>
            ${item.uniqueMods
              .map(
                (um) =>
                  `<div class="patch-unique-locked-row"><span>🔒 ${esc(NS.formatUniqueMod(um, item.uniqueId))}</span><span style="font-size:10px;color:#d6b26a;">リロール不可</span></div>`
              )
              .join('')}
          </div>`
        : '';

    e.patchWorkbench.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="padding:11px 13px;border-radius:10px;background:${item.isUnique ? 'linear-gradient(145deg,rgba(78,50,10,0.92),rgba(24,15,5,0.96))' : 'rgba(15,24,44,0.9)'};border:1px solid ${item.isUnique ? '#fbbf24' : '#2b4469'};">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <strong style="font-size:15px;color:${item.isUnique ? '#fef08a' : '#ffffff'};">${esc(eg.getEquipmentDisplayName(item))}</strong>
            <span style="font-size:11px;color:${item.isUnique ? '#fde68a' : '#8aa5c9'};">${esc(item.uid)}</span>
          </div>
          <div style="font-size:12px;color:${patchDef.color};margin-top:4px;font-weight:800;">
            ${patchDef.icon} ${esc(patchDef.name)} — ${esc(rateText)}
          </div>
        </div>
        ${uniqueLockedBlockHtml}
        ${resultHtml}
        ${bodyHtml}
        <button type="button" class="sg-confirm-btn" id="btn-patch-apply" ${canApply ? '' : 'disabled'} style="margin-top:4px;">
          ${esc(applyBtnLabel)}
        </button>
        ${safetyNote}
      </div>
    `;

    e.patchWorkbench.querySelectorAll('[data-patch-affix-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.patchTargetAffixIdx = Number(btn.dataset.patchAffixIdx) || 0;
        this.renderPatchModal();
      });
    });

    e.patchWorkbench.querySelectorAll('[data-expand-cell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.patchTargetCellKey = btn.dataset.expandCell;
        this.renderPatchModal();
      });
    });

    document.getElementById('btn-patch-apply')?.addEventListener('click', () => {
      this._suppressExternalPatchRender = true;
      let res;
      try {
        res = eg.applyPatchToEquipment(this.selectedPatchId, item.uid, {
          affixIndex: this.patchTargetAffixIdx,
          cellKey: this.patchTargetCellKey,
        });
      } finally {
        this._suppressExternalPatchRender = false;
      }
      if (!res || !res.ok) {
        this.effects.unlockAudio();
        this.effects.playUiError();
        if (res && res.message) this.showToast(res.message, 'error');
        return;
      }
      this.patchLastResult = res;
      this.effects.unlockAudio();
      if (res.success) {
        this.effects.playUiPatch();
        this.showToast(res.message, 'success');
      } else {
        this.effects.playUiError();
        this.showToast(res.message, 'error');
      }
      this.renderPatchModal();
      this.onDataChanged();
    });
  }

  // ==========================================================
  // ルールベース・アイテムフィルターUI（細粒度条件ビルダー）
  // ==========================================================
  _summarizeFilterRule(rule) {
    const c = rule?.cond || {};
    const parts = [];
    if (rule.category === 'equip') {
      if (c.slots?.length) {
        const labels = c.slots.map((s) => NS.EQUIP_SLOTS.find((x) => x.id === s)?.shortLabel || s);
        parts.push(`部位:${labels.join('/')}`);
      }
      if (c.baseIds?.length) {
        const labels = c.baseIds.map((b) => this.endgame.getBaseCatalogItem(b)?.shortName || b);
        parts.push(`種類:${labels.join('/')}`);
      }
      if (c.minRank || c.maxRank) parts.push(`Rank:${c.minRank || 1}〜${c.maxRank || 16}`);
      if (c.minAffixCount || c.maxAffixCount) parts.push(`補正数:${c.minAffixCount ?? 0}〜${c.maxAffixCount ?? 6}`);
      if (c.bestTierAtMost) parts.push(`T${c.bestTierAtMost}以上あり`);
      if (c.bestTierAtLeast) parts.push(`最高T${c.bestTierAtLeast}以下のみ`);
      if (c.minHighTierCount || c.maxHighTierCount) {
        const th = c.highTierThreshold || 2;
        parts.push(`T${th}以上:${c.minHighTierCount ?? 0}〜${c.maxHighTierCount ?? 6}個`);
      }
      if (c.requiredAffixes?.length) {
        const names = c.requiredAffixes.slice(0, 3).map((id) => NS.EQUIP_AFFIX_MAP[id]?.label || id);
        const more = c.requiredAffixes.length > 3 ? `他+${c.requiredAffixes.length - 3}` : '';
        parts.push(`指定補正(${c.minMatchedAffixes || 1}個↑):${names.join(',')}${more}`);
      }
    } else if (rule.category === 'key') {
      if (c.missionIds?.length) parts.push(`M${c.missionIds.join(',M')}`);
      if (c.minRank || c.maxRank) parts.push(`Rank:${c.minRank || 1}〜${c.maxRank || 16}`);
      if (c.belowHighestBy) parts.push(`最高Rank-${c.belowHighestBy}以下`);
      if (c.minModCount || c.maxModCount) parts.push(`補正ペア:${c.minModCount ?? 0}〜${c.maxModCount ?? 3}`);
      if (c.hasDownsides?.length) {
        const names = c.hasDownsides.slice(0, 2).map((id) => NS.KEY_DOWNSIDE_POOL.find((x) => x.id === id)?.label || id);
        const more = c.hasDownsides.length > 2 ? `他+${c.hasDownsides.length - 2}` : '';
        parts.push(`不利含む:${names.join(',')}${more}`);
      }
      if (c.hasUpsides?.length) {
        const names = c.hasUpsides.slice(0, 2).map((id) => NS.KEY_UPSIDE_POOL.find((x) => x.id === id)?.label || id);
        const more = c.hasUpsides.length > 2 ? `他+${c.hasUpsides.length - 2}` : '';
        parts.push(`有利(${c.minUpsideValue || 0}%↑):${names.join(',')}${more}`);
      }
    } else if (rule.category === 'mod') {
      if (c.typeIds?.length) {
        const names = c.typeIds.slice(0, 3).map((id) => NS.MOD_CATALOG?.[id]?.name || id);
        const more = c.typeIds.length > 3 ? `他+${c.typeIds.length - 3}` : '';
        parts.push(`MOD:${names.join(',')}${more}`);
      }
      if (c.minCells || c.maxCells) parts.push(`マス:${c.minCells || 1}〜${c.maxCells || 6}`);
    }
    return parts.length > 0 ? parts.join(' ｜ ') : 'すべての対象に一致';
  }

  renderItemFilterModal() {
    const e = this.el;
    const eg = this.endgame;
    const f = eg.itemFilter;
    if (!e.ifRuleList || !e.ifRuleEditor) return;

    if (e.btnIfMasterToggle) {
      e.btnIfMasterToggle.textContent = f.enabled ? 'ドロップ自動売却: ON' : 'ドロップ自動売却: OFF';
      e.btnIfMasterToggle.classList.toggle('primary', f.enabled);
    }

    const prev = eg.previewItemFilterCounts(this.modManager);
    if (e.ifPreviewText) {
      const shardTxt = prev.totalShards > 0 ? ` / +❖${prev.totalShards.toLocaleString()}` : '';
      e.ifPreviewText.textContent =
        prev.totalCount > 0
          ? `現在の所持品で売却対象: 装備 ${prev.equipCount} / キー ${prev.keyCount} / MOD ${prev.modCount} (計 +$${prev.totalGold.toLocaleString()}${shardTxt})`
          : '現在の所持品で売却対象なし（装備中・🔒・挿入キー・最後1個のキー・イレギュラーMODは常時保護）';
    }
    if (e.btnIfApplyNow) {
      e.btnIfApplyNow.disabled = prev.totalCount === 0;
      e.btnIfApplyNow.textContent =
        prev.totalCount > 0 ? `今すぐ一括売却 (${prev.totalCount}件 / +$${prev.totalGold.toLocaleString()})` : '今すぐ一括売却 (0件)';
    }

    // 左カラム：ルール一覧
    const catLabelMap = { equip: '装備', key: 'キー', mod: 'MOD' };
    if (f.rules.length === 0) {
      e.ifRuleList.innerHTML =
        '<div class="st-empty-note">ルールがありません。上のプリセットを読み込むか「+ 新規ルール」から作成してください。</div>';
    } else {
      e.ifRuleList.innerHTML = f.rules
        .map((r, idx) => {
          const isEditing = this.filterEditingRuleId === r.id;
          return `
            <div class="if-rule-row ${isEditing ? 'active' : ''} ${r.enabled ? '' : 'disabled'}" data-if-select-rule="${r.id}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0;">
                  <span style="font-size:10px;color:#7e98bc;font-weight:800;">#${idx + 1}</span>
                  <span class="if-pill ${r.action}">${r.action === 'keep' ? '保護 KEEP' : '売却 SELL'}</span>
                  <span class="if-pill cat">${catLabelMap[r.category] || r.category}</span>
                  <strong style="font-size:12px;color:#f3f8ff;">${esc(r.name)}</strong>
                </div>
                <div style="display:flex;gap:3px;flex-shrink:0;">
                  <button type="button" class="st-btn" data-if-toggle="${r.id}" style="padding:1px 6px;font-size:10px;">${r.enabled ? 'ON' : 'OFF'}</button>
                  <button type="button" class="st-btn" data-if-up="${r.id}" ${idx === 0 ? 'disabled' : ''} style="padding:1px 5px;font-size:10px;">▲</button>
                  <button type="button" class="st-btn" data-if-down="${r.id}" ${idx === f.rules.length - 1 ? 'disabled' : ''} style="padding:1px 5px;font-size:10px;">▼</button>
                  <button type="button" class="st-btn danger" data-if-del="${r.id}" style="padding:1px 6px;font-size:10px;">×</button>
                </div>
              </div>
              <div style="font-size:10.5px;color:#9eb8da;line-height:1.4;">${esc(this._summarizeFilterRule(r))}</div>
            </div>
          `;
        })
        .join('');
    }

    e.ifRuleList.querySelectorAll('[data-if-select-rule]').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.dataset.ifSelectRule;
        const found = eg.itemFilter.rules.find((x) => x.id === id);
        if (found) {
          this.filterEditingRuleId = found.id;
          this.filterDraft = JSON.parse(JSON.stringify(found));
          this.renderItemFilterModal();
        }
      });
    });
    e.ifRuleList.querySelectorAll('[data-if-toggle]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        eg.toggleItemFilterRule(btn.dataset.ifToggle);
        this.renderItemFilterModal();
        this.onDataChanged();
      });
    });
    e.ifRuleList.querySelectorAll('[data-if-up]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        eg.moveItemFilterRule(btn.dataset.ifUp, -1);
        this.renderItemFilterModal();
      });
    });
    e.ifRuleList.querySelectorAll('[data-if-down]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        eg.moveItemFilterRule(btn.dataset.ifDown, 1);
        this.renderItemFilterModal();
      });
    });
    e.ifRuleList.querySelectorAll('[data-if-del]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const id = btn.dataset.ifDel;
        eg.deleteItemFilterRule(id);
        if (this.filterEditingRuleId === id) {
          this._startNewFilterDraft('equip');
        }
        this.renderItemFilterModal();
        this.onDataChanged();
      });
    });

    // 右カラム：条件エディタ
    if (!this.filterDraft) this._startNewFilterDraft('equip');
    const draft = this.filterDraft;
    const c = draft.cond || {};

    let condHtml = '';
    if (draft.category === 'equip') {
      const allBases = [
        ...(NS.MAIN_WEAPON_LIST || []),
        ...(NS.EQUIPMENT_LIST || []),
        ...Object.values(NS.FRAME_EQUIPMENT_CATALOG || {}),
      ];
      condHtml = `
        <div class="if-field-group">
          <div class="if-field-title">対象スロット（未選択＝すべて）</div>
          <div class="if-check-grid" style="max-height:70px;">
            ${NS.EQUIP_SLOTS.map((s) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="slots" value="${s.id}" ${(c.slots || []).includes(s.id) ? 'checked' : ''} />${esc(s.shortLabel)}</label>`).join('')}
          </div>
          <div class="if-field-title">対象ベース装備（未選択＝すべて）</div>
          <div class="if-check-grid" style="max-height:84px;">
            ${allBases.map((b) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="baseIds" value="${b.id}" ${(c.baseIds || []).includes(b.id) ? 'checked' : ''} />${esc(b.shortName || b.name)}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">ランク・補正数・ティア条件（空欄＝指定なし）</div>
          <div class="if-row">
            <span>装備Rank:</span>
            <input type="number" class="if-num-input" id="if-eq-min-rank" min="0" max="16" placeholder="最小" value="${c.minRank ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-eq-max-rank" min="0" max="16" placeholder="最大" value="${c.maxRank ?? ''}" />
            <span style="margin-left:8px;">補正数:</span>
            <input type="number" class="if-num-input" id="if-eq-min-aff" min="0" max="6" placeholder="最小" value="${c.minAffixCount ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-eq-max-aff" min="0" max="6" placeholder="最大" value="${c.maxAffixCount ?? ''}" />
          </div>
          <div class="if-row">
            <span>最高ティアが T</span>
            <input type="number" class="if-num-input" id="if-eq-best-most" min="1" max="5" placeholder="例:2" value="${c.bestTierAtMost ?? ''}" />
            <span>以上（良ティア含む）</span>
            <span style="margin-left:6px;">／ T</span>
            <input type="number" class="if-num-input" id="if-eq-best-least" min="1" max="5" placeholder="例:4" value="${c.bestTierAtLeast ?? ''}" />
            <span>以下のみ（低ティアのみ）</span>
          </div>
          <div class="if-row">
            <span>T</span>
            <input type="number" class="if-num-input" id="if-eq-ht-thresh" min="1" max="5" value="${c.highTierThreshold ?? 2}" style="width:48px;" />
            <span>以上の補正が</span>
            <input type="number" class="if-num-input" id="if-eq-ht-min" min="0" max="6" placeholder="最小" value="${c.minHighTierCount ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-eq-ht-max" min="0" max="6" placeholder="最大" value="${c.maxHighTierCount ?? ''}" />
            <span>個</span>
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-row" style="justify-content:space-between;">
            <span class="if-field-title">指定補正を含む（複数選択可・未選択＝指定なし）</span>
            <span style="font-size:11px;">うち <input type="number" class="if-num-input" id="if-eq-req-min" min="1" max="6" value="${c.minMatchedAffixes ?? 1}" style="width:48px;" /> 個以上一致</span>
          </div>
          <div class="if-check-grid">
            ${NS.EQUIP_AFFIX_POOL.map((a) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="requiredAffixes" value="${a.id}" ${(c.requiredAffixes || []).includes(a.id) ? 'checked' : ''} />${esc(a.label)}</label>`).join('')}
          </div>
        </div>
      `;
    } else if (draft.category === 'key') {
      condHtml = `
        <div class="if-field-group">
          <div class="if-field-title">対象ミッション（未選択＝すべて）</div>
          <div class="if-check-grid" style="max-height:66px;">
            ${Array.from({ length: 11 }, (_, i) => i + 1).map((m) => `<label class="if-chip-check"><input type="checkbox" data-if-num-arr="missionIds" value="${m}" ${(c.missionIds || []).includes(m) ? 'checked' : ''} />M${m}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">ランク・補正ペア数条件（空欄＝指定なし）</div>
          <div class="if-row">
            <span>固定Rank:</span>
            <input type="number" class="if-num-input" id="if-key-min-rank" min="1" max="16" placeholder="最小" value="${c.minRank ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-key-max-rank" min="1" max="16" placeholder="最大" value="${c.maxRank ?? ''}" />
            <span style="margin-left:8px;">最高到達Rankより</span>
            <input type="number" class="if-num-input" id="if-key-below-hi" min="1" max="15" placeholder="例:2" value="${c.belowHighestBy ?? ''}" />
            <span>以上低い</span>
          </div>
          <div class="if-row">
            <span>補正ペア数:</span>
            <input type="number" class="if-num-input" id="if-key-min-mod" min="0" max="3" placeholder="最小" value="${c.minModCount ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-key-max-mod" min="0" max="3" placeholder="最大" value="${c.maxModCount ?? ''}" />
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">不利側面を含む（いずれか1つでも付いていれば一致）</div>
          <div class="if-check-grid" style="max-height:105px;">
            ${NS.KEY_DOWNSIDE_POOL.map((d) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="hasDownsides" value="${d.id}" ${(c.hasDownsides || []).includes(d.id) ? 'checked' : ''} />${esc(d.label)}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-row" style="justify-content:space-between;">
            <span class="if-field-title">有利側面を含む（いずれか一致）</span>
            <span style="font-size:11px;">数値 <input type="number" class="if-num-input" id="if-key-up-min" min="0" max="500" placeholder="0" value="${c.minUpsideValue ?? ''}" style="width:58px;" /> %以上</span>
          </div>
          <div class="if-check-grid" style="max-height:105px;">
            ${NS.KEY_UPSIDE_POOL.map((u) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="hasUpsides" value="${u.id}" ${(c.hasUpsides || []).includes(u.id) ? 'checked' : ''} />${esc(u.label)}</label>`).join('')}
          </div>
        </div>
      `;
    } else if (draft.category === 'mod') {
      const modDefs = Object.values(NS.MOD_CATALOG || {});
      condHtml = `
        <div class="if-field-group">
          <div class="if-field-title">対象MOD種別（未選択＝すべて）</div>
          <div class="if-check-grid" style="max-height:170px;">
            ${modDefs.map((m) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="typeIds" value="${m.id}" ${(c.typeIds || []).includes(m.id) ? 'checked' : ''} />${esc(m.name)}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">マス数条件（空欄＝指定なし）</div>
          <div class="if-row">
            <span>マス数:</span>
            <input type="number" class="if-num-input" id="if-mod-min-cells" min="1" max="6" placeholder="最小" value="${c.minCells ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-mod-max-cells" min="1" max="6" placeholder="最大" value="${c.maxCells ?? ''}" />
          </div>
        </div>
      `;
    }

    e.ifRuleEditor.innerHTML = `
      <div class="if-field-group">
        <div class="if-row">
          <span style="font-weight:800;">ルール名:</span>
          <input type="text" id="if-ed-name" value="${escAttr(draft.name || '')}" placeholder="例: 低ティア装備を自動売却" style="flex:1;min-width:160px;padding:4px 8px;border-radius:6px;border:1px solid #2d476d;background:#091324;color:#f3f8ff;font-size:12px;" />
        </div>
        <div class="if-row">
          <span>カテゴリ:</span>
          <select id="if-ed-cat" class="tm-select" style="padding:4px 8px;font-size:12px;">
            <option value="equip" ${draft.category === 'equip' ? 'selected' : ''}>装備 (EQUIPMENT)</option>
            <option value="key" ${draft.category === 'key' ? 'selected' : ''}>ミッションキー (KEY)</option>
            <option value="mod" ${draft.category === 'mod' ? 'selected' : ''}>MOD</option>
          </select>
          <span style="margin-left:8px;">動作:</span>
          <select id="if-ed-action" class="tm-select" style="padding:4px 8px;font-size:12px;">
            <option value="keep" ${draft.action === 'keep' ? 'selected' : ''}>保護 (KEEP・売却しない)</option>
            <option value="sell" ${draft.action === 'sell' ? 'selected' : ''}>自動売却 (SELL)</option>
          </select>
        </div>
      </div>
      ${condHtml}
      <div style="display:flex;gap:8px;margin-top:4px;">
        <button type="button" class="sg-confirm-btn" id="btn-if-save-rule" style="flex:1;padding:8px 14px;">
          ${this.filterEditingRuleId ? 'このルールを更新保存' : '新しいルールとして追加'}
        </button>
        ${this.filterEditingRuleId ? '<button type="button" class="st-btn" id="btn-if-save-as-new">複製して追加</button>' : ''}
      </div>
    `;

    const collectDraftFromDom = () => {
      const cat = document.getElementById('if-ed-cat')?.value || 'equip';
      const action = document.getElementById('if-ed-action')?.value || 'sell';
      const name = document.getElementById('if-ed-name')?.value || '';
      const numOrNull = (id) => {
        const v = document.getElementById(id)?.value;
        return v !== undefined && v !== '' ? Number(v) : null;
      };
      const arrVals = (attr) =>
        Array.from(e.ifRuleEditor.querySelectorAll(`[data-if-arr="${attr}"]:checked`)).map((el) => el.value);
      const numArrVals = (attr) =>
        Array.from(e.ifRuleEditor.querySelectorAll(`[data-if-num-arr="${attr}"]:checked`)).map((el) => Number(el.value));

      const cond = {};
      if (cat === 'equip') {
        const slots = arrVals('slots');
        if (slots.length) cond.slots = slots;
        const baseIds = arrVals('baseIds');
        if (baseIds.length) cond.baseIds = baseIds;
        const minR = numOrNull('if-eq-min-rank');
        if (minR !== null) cond.minRank = minR;
        const maxR = numOrNull('if-eq-max-rank');
        if (maxR !== null) cond.maxRank = maxR;
        const minA = numOrNull('if-eq-min-aff');
        if (minA !== null) cond.minAffixCount = minA;
        const maxA = numOrNull('if-eq-max-aff');
        if (maxA !== null) cond.maxAffixCount = maxA;
        const bMost = numOrNull('if-eq-best-most');
        if (bMost !== null) cond.bestTierAtMost = bMost;
        const bLeast = numOrNull('if-eq-best-least');
        if (bLeast !== null) cond.bestTierAtLeast = bLeast;
        const htMin = numOrNull('if-eq-ht-min');
        const htMax = numOrNull('if-eq-ht-max');
        if (htMin !== null || htMax !== null) {
          cond.highTierThreshold = numOrNull('if-eq-ht-thresh') || 2;
          if (htMin !== null) cond.minHighTierCount = htMin;
          if (htMax !== null) cond.maxHighTierCount = htMax;
        }
        const reqA = arrVals('requiredAffixes');
        if (reqA.length) {
          cond.requiredAffixes = reqA;
          cond.minMatchedAffixes = Math.max(1, numOrNull('if-eq-req-min') || 1);
        }
      } else if (cat === 'key') {
        const mIds = numArrVals('missionIds');
        if (mIds.length) cond.missionIds = mIds;
        const minR = numOrNull('if-key-min-rank');
        if (minR !== null) cond.minRank = minR;
        const maxR = numOrNull('if-key-max-rank');
        if (maxR !== null) cond.maxRank = maxR;
        const below = numOrNull('if-key-below-hi');
        if (below !== null) cond.belowHighestBy = below;
        const minM = numOrNull('if-key-min-mod');
        if (minM !== null) cond.minModCount = minM;
        const maxM = numOrNull('if-key-max-mod');
        if (maxM !== null) cond.maxModCount = maxM;
        const downs = arrVals('hasDownsides');
        if (downs.length) cond.hasDownsides = downs;
        const ups = arrVals('hasUpsides');
        if (ups.length) {
          cond.hasUpsides = ups;
          const uv = numOrNull('if-key-up-min');
          if (uv !== null) cond.minUpsideValue = uv;
        }
      } else if (cat === 'mod') {
        const types = arrVals('typeIds');
        if (types.length) cond.typeIds = types;
        const minC = numOrNull('if-mod-min-cells');
        if (minC !== null) cond.minCells = minC;
        const maxC = numOrNull('if-mod-max-cells');
        if (maxC !== null) cond.maxCells = maxC;
      }
      return { name, category: cat, action, enabled: true, cond };
    };

    document.getElementById('if-ed-cat')?.addEventListener('change', (ev) => {
      this.filterDraft = {
        ...this.filterDraft,
        name: document.getElementById('if-ed-name')?.value || '',
        category: ev.target.value,
        action: document.getElementById('if-ed-action')?.value || 'sell',
        cond: {},
      };
      this.renderItemFilterModal();
    });

    document.getElementById('btn-if-save-rule')?.addEventListener('click', () => {
      const payload = collectDraftFromDom();
      if (this.filterEditingRuleId) {
        eg.updateItemFilterRule(this.filterEditingRuleId, payload);
        this.filterDraft = JSON.parse(JSON.stringify(eg.itemFilter.rules.find((r) => r.id === this.filterEditingRuleId)));
        this.showToast('フィルタールールを更新しました', 'success');
      } else {
        const created = eg.addItemFilterRule(payload);
        this.filterEditingRuleId = created.id;
        this.filterDraft = JSON.parse(JSON.stringify(created));
        this.showToast('フィルタールールを追加しました', 'success');
      }
      this.renderItemFilterModal();
      this.onDataChanged();
    });

    document.getElementById('btn-if-save-as-new')?.addEventListener('click', () => {
      const payload = collectDraftFromDom();
      const created = eg.addItemFilterRule(payload);
      this.filterEditingRuleId = created.id;
      this.filterDraft = JSON.parse(JSON.stringify(created));
      this.showToast('ルールを複製して追加しました', 'success');
      this.renderItemFilterModal();
      this.onDataChanged();
    });
  }

  // ==========================================================
  // ARCHIVE 復号ログ＆コレクション閲覧モーダル（カテゴリ別タブ＋収集率）
  // ==========================================================
  renderArchiveModal() {
    const e = this.el;
    const eg = this.endgame;
    if (!e.archiveList || !e.archiveReader) return;

    const allEntries = eg.getAllArchiveEntriesList();
    const unlockedAll = eg.getUnlockedArchiveLogs(this.progression, 'all');
    const unlockedSet = new Set(unlockedAll.map((l) => l.id));
    const totalCount = allEntries.length;
    const unlockedCount = unlockedSet.size;
    const pct = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

    if (e.archiveProgressText) {
      e.archiveProgressText.textContent = `収集 ${unlockedCount} / ${totalCount} (${pct}%)`;
    }
    if (e.archiveBarFill) {
      e.archiveBarFill.style.width = `${pct}%`;
    }

    // 順番は常に固定（No.順）。「新着」タブでは開いた時点の未読分のみを順番固定で表示
    let ordered;
    if (this.archiveCategory === 'unread') {
      const snap = this.archiveUnreadSnapshotIds;
      ordered = allEntries.filter(
        (x) => unlockedSet.has(x.id) && (!eg.readArchiveIds.has(x.id) || (snap && snap.has(x.id)))
      );
    } else if (this.archiveCategory === 'all') {
      ordered = allEntries;
    } else {
      ordered = allEntries.filter((x) => x.category === this.archiveCategory);
    }

    let currentLog = ordered.find((l) => l.id === this.archiveSelectedId && unlockedSet.has(l.id));
    if (!currentLog) {
      currentLog = ordered.find((l) => unlockedSet.has(l.id) && !eg.readArchiveIds.has(l.id))
        || ordered.find((l) => unlockedSet.has(l.id))
        || null;
      if (currentLog) this.archiveSelectedId = currentLog.id;
    }

    if (currentLog && unlockedSet.has(currentLog.id)) {
      if (eg.markArchiveLogRead(currentLog.id)) {
        this.refreshBaseEndgameUI();
      }
    }

    // カテゴリタブ描画（既読反映後の最新未読数で表示）
    const cats = (NS.ARCHIVE_CATEGORIES || [{ id: 'all', label: 'すべて' }]).filter((c) => {
      if (!c.hideIfEmpty) return true;
      return allEntries.some((ent) => ent.category === c.id);
    });
    if (!cats.some((c) => c.id === this.archiveCategory)) {
      this.archiveCategory = 'all';
    }
    if (e.archiveTabs) {
      const totalUnread = eg.getUnreadArchiveCount(this.progression, 'all');
      e.archiveTabs.innerHTML = cats
        .map((c) => {
          const active = this.archiveCategory === c.id;
          if (c.id === 'unread') {
            return `
              <button type="button" class="st-btn ${active ? 'primary' : ''}" data-archive-cat="unread" style="font-size:11px;padding:3px 9px;">
                ${esc(c.label)}${totalUnread > 0 ? ` <span style="color:#fde047;">★${totalUnread}</span>` : ' (0)'}
              </button>
            `;
          }
          const catAll = c.id === 'all' ? allEntries : allEntries.filter((x) => x.category === c.id);
          const catUnlocked = catAll.filter((x) => unlockedSet.has(x.id)).length;
          const catUnread = eg.getUnreadArchiveCount(this.progression, c.id);
          return `
            <button type="button" class="st-btn ${active ? 'primary' : ''}" data-archive-cat="${c.id}" style="font-size:11px;padding:3px 9px;">
              ${esc(c.label)} (${catUnlocked}/${catAll.length})${catUnread > 0 ? ` <span style="color:#fde047;">★${catUnread}</span>` : ''}
            </button>
          `;
        })
        .join('');
      e.archiveTabs.querySelectorAll('[data-archive-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextCat = btn.dataset.archiveCat || 'all';
          this.archiveCategory = nextCat;
          if (nextCat === 'unread') {
            // 新着タブに切り替えた瞬間の未読一覧をスナップショット（読んでいる途中で消えないよう固定）
            this.archiveUnreadSnapshotIds = new Set(
              allEntries.filter((x) => unlockedSet.has(x.id) && !eg.readArchiveIds.has(x.id)).map((x) => x.id)
            );
          }
          this.effects.unlockAudio();
          this.effects.playUiTab();
          this.renderArchiveModal();
          if (e.archiveList) e.archiveList.scrollTop = 0;
        });
      });
    }

    const catTagMap = {
      main: '機密',
      comm: '通信',
      scrap: '断片',
      protocol: '設計',
      uber: 'UBER',
      unique: 'UNIQUE',
    };

    e.archiveList.innerHTML = ordered
      .map((log) => {
        const unlocked = unlockedSet.has(log.id);
        const unread = unlocked && !eg.readArchiveIds.has(log.id);
        const active = currentLog && log.id === currentLog.id;
        const catTag = catTagMap[log.category] || 'LOG';
        const bossState = log.isBossComm ? eg.getBossCommState(log) : null;
        let statusHtml = '<span style="font-size:9.5px;color:#64748b;">🔒 未記録</span>';
        if (unread) {
          statusHtml = '<span class="new-item-badge">NEW</span>';
        } else if (unlocked) {
          statusHtml = bossState && bossState.partial
            ? '<span style="font-size:9.5px;color:#fbbf24;font-weight:700;">開戦のみ</span>'
            : '<span style="font-size:9.5px;color:#64748b;">記録済</span>';
        }
        return `
          <button type="button" class="archive-row ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-archive-id="${log.id}" ${unlocked ? '' : 'disabled'}>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:10px;font-weight:800;color:${unlocked ? (log.accent || '#6ef7ff') : '#64748b'};">[${catTag}] ${esc(log.displayId || log.id)}</span>
              ${statusHtml}
            </div>
            <strong style="font-size:12px;color:${unlocked ? '#f3f8ff' : '#64748b'};">${unlocked ? esc(log.title) : '████████████'}</strong>
            <span style="font-size:10px;color:#7e98bc;">${esc(log.unlockHint)}</span>
          </button>
        `;
      })
      .join('');

    e.archiveList.querySelectorAll('[data-archive-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.archiveId;
        if (!unlockedSet.has(id)) return;
        this.archiveSelectedId = id;
        this.renderArchiveModal();
      });
    });

    if (!currentLog || !unlockedSet.has(currentLog.id)) {
      e.archiveReader.innerHTML =
        this.archiveCategory === 'unread'
          ? '<div class="st-empty-note">未読の新着記録はありません。<br>新たにボスと交戦・撃破したり、マイルストーンや設計図を解放するとここに表示されます。</div>'
          : '<div class="st-empty-note">このカテゴリにはまだ記録されたデータがありません。<br>条件（ボス撃破・マイルストーン達成・スターゲイザー/キーストーン取得など）を満たすと自動で記録されます。</div>';
      return;
    }

    const isFinalHuman = currentLog.id === 'LOG-17';
    let bodyHtml = '';
    if (currentLog.isBossComm) {
      const bossState = eg.getBossCommState(currentLog);
      const seenSet = new Set(
        currentLog.isUberBossComm
          ? eg.getSeenUberBossLines(currentLog.bossMissionId)
          : eg.getSeenBossLines(currentLog.bossMissionId)
      );
      const pools = currentLog.battleLinePools || { enter: currentLog.enterLines || [] };
      // 旧セーブ互換：交戦済みなのに記録セリフが空の場合は開戦1本目だけ補完表示
      if (seenSet.size === 0 && (bossState.hasEnter || bossState.hasClear) && pools.enter && pools.enter.length > 0) {
        seenSet.add(pools.enter[0]);
      }

      const modeMeta = [
        { key: 'enter', label: '開戦', color: currentLog.accent || '#5cf2ff' },
        { key: 'parry', label: 'パリィ', color: '#6ef7ff' },
        { key: 'broken', label: 'ブレイク', color: '#ffe066' },
        { key: 'phase2', label: '後半移行', color: '#ff7b54' },
        { key: 'playerHeal', label: '修復反応', color: '#4ade80' },
        { key: 'defeat', label: '敗北時', color: '#f87171' },
        { key: 'victoryRepeat', label: '再討伐', color: '#c084fc' },
      ];

      let totalPoolCount = 0;
      const recordedRows = [];
      const displayedTexts = new Set();
      for (const mm of modeMeta) {
        const list = Array.isArray(pools[mm.key]) ? pools[mm.key] : [];
        totalPoolCount += list.length;
        for (const line of list) {
          if (seenSet.has(line) && !displayedTexts.has(line)) {
            displayedTexts.add(line);
            recordedRows.push({ label: mm.label, color: mm.color, text: line });
          }
        }
      }
      // 過去バージョンで記録されたセリフが残っている場合も漏れなく表示
      for (const line of seenSet) {
        if (!displayedTexts.has(line)) {
          displayedTexts.add(line);
          recordedRows.push({ label: '記録', color: '#94a3b8', text: line });
        }
      }

      const enterBlock = `
        <div style="border:1px solid rgba(92,242,255,0.22);border-left:3px solid ${esc(currentLog.accent || '#5cf2ff')};border-radius:8px;padding:12px 14px;background:rgba(10,22,42,0.55);display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:${esc(currentLog.accent || '#5cf2ff')};">▶ 記録済み交戦通信 // RECORDED COMMS</span>
            <span style="font-size:10.5px;font-weight:800;color:#93c5fd;">${recordedRows.length} / ${Math.max(totalPoolCount, recordedRows.length)} 記録済</span>
          </div>
          ${
            recordedRows.length > 0
              ? recordedRows
                  .map(
                    (r) =>
                      `<div style="display:flex;align-items:baseline;gap:8px;"><span style="flex-shrink:0;font-size:10px;font-weight:800;color:${esc(r.color)};border:1px solid ${esc(r.color)}55;border-radius:4px;padding:1px 6px;">${esc(r.label)}</span><p style="margin:0;color:#dbeafe;">${esc(r.text)}</p></div>`
                  )
                  .join('')
              : '<p style="margin:0;color:#64748b;font-size:12.5px;">戦闘中に表示された試験官の通信が自動で記録されます。</p>'
          }
        </div>
      `;
      const clearBlock = bossState.hasClear
        ? `
          <div style="border:1px solid rgba(250,204,21,0.28);border-left:3px solid #ffe066;border-radius:8px;padding:12px 14px;background:rgba(28,22,10,0.45);display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#ffe066;">▶ 討伐時通信 // CLEAR COMM</div>
            ${currentLog.clearSpeaker && currentLog.clearSpeaker !== currentLog.code ? `<div style="font-size:11px;color:#93c5fd;">${esc(currentLog.clearSpeaker)}</div>` : ''}
            ${(currentLog.clearLines || []).map((p) => `<p style="margin:0;color:#fff7d6;">${esc(p)}</p>`).join('')}
          </div>
        `
        : `
          <div style="border:1px dashed rgba(148,163,184,0.35);border-radius:8px;padding:14px 16px;background:rgba(15,23,42,0.55);display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#94a3b8;">🔒 討伐時通信 // 未復号</div>
            <div style="font-size:13px;color:#64748b;letter-spacing:0.08em;">████████████████████████████</div>
            <div style="font-size:12px;color:#93c5fd;">${esc(currentLog.clearHint || '対象ボスを撃破すると復号されます。')}</div>
          </div>
        `;
      bodyHtml = enterBlock + clearBlock;
    } else {
      bodyHtml = (currentLog.body || []).map((p) => `<p style="margin:0;">${esc(p)}</p>`).join('');
    }

    e.archiveReader.innerHTML = `
      <div style="padding-bottom:10px;border-bottom:1px solid #1e3556;">
        <div style="font-size:10.5px;font-weight:800;letter-spacing:0.16em;color:${esc(currentLog.accent || '#6ef7ff')};">${esc(currentLog.code)}</div>
        <h3 style="font-size:20px;font-weight:900;color:#ffffff;margin:4px 0;">${esc(currentLog.title)}</h3>
        <div style="font-size:11px;color:#8aa5c9;">RECORD: ${esc(currentLog.date)} ｜ 解放条件: ${esc(currentLog.unlockHint)}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:14px;font-size:14px;line-height:1.85;color:${isFinalHuman ? '#fff7d6' : '#dbeafe'};">
        ${bodyHtml}
      </div>
    `;
  }
}

NS.MISSION_NAMES = MISSION_NAMES;
NS.EndgameUIController = EndgameUIController;
})(window.DanmakuProto = window.DanmakuProto || {});
