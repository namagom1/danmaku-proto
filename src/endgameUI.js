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

function hl(str, preserveNewlines = false) {
  if (typeof NS.highlightTerms === 'function') {
    return NS.highlightTerms(str, preserveNewlines);
  }
  const s = esc(str);
  return preserveNewlines ? s.replace(/\n/g, '<br>') : s;
}

function tr(ja, en, vars = null) {
  return NS.tr ? NS.tr(ja, en, vars) : String(ja ?? '');
}

function getMissionName(missionId) {
  const fallback = MISSION_NAMES[missionId] || `M${missionId}`;
  return NS.i18n ? NS.i18n.getMissionField(missionId, 'name', fallback) : fallback;
}

function getSlotLabel(slotId, fallback = '') {
  const fb = fallback || (NS.EQUIP_SLOTS && NS.EQUIP_SLOTS.find((s) => s.id === slotId)?.label) || slotId;
  return NS.i18n ? NS.i18n.getSlotLabel(slotId, fb) : fb;
}

function getWeaponOrFrameField(id, field, fallback = '') {
  if (!id || !NS.i18n || NS.i18n.isJa()) return fallback;
  return NS.i18n.getWeaponField(id, field, '') || NS.i18n.getFrameField(id, field, '') || fallback;
}

function getPatchField(id, field, fallback = '') {
  return NS.i18n ? NS.i18n.getPatchField(id, field, fallback) : fallback;
}

function getModField(id, field, fallback = '') {
  return NS.i18n ? NS.i18n.getModField(id, field, fallback) : fallback;
}

function getAffixLabel(id, fallback = '') {
  return NS.i18n ? NS.i18n.getAffixLabel(id, fallback) : fallback;
}

function getKeyDownLabel(id, fallback = '') {
  return NS.i18n ? NS.i18n.getKeyDownLabel(id, fallback) : fallback;
}

function getKeyUpLabel(id, fallback = '') {
  return NS.i18n ? NS.i18n.getKeyUpLabel(id, fallback) : fallback;
}

function getUniqueField(id, field, fallback = '') {
  return NS.i18n ? NS.i18n.getUniqueField(id, field, fallback) : fallback;
}

function getMilestoneField(stage, field, fallback = '') {
  return NS.i18n ? NS.i18n.getMilestoneField(String(stage), field, fallback) : fallback;
}

function getStargazerField(id, field, fallback = '') {
  return NS.i18n ? NS.i18n.getStargazerField(id, field, fallback) : fallback;
}

function fmtAffixUnit(unit) {
  if (!unit) return '';
  if (unit === '秒') return tr('秒', 's');
  return unit;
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

  const getAltHintHtml = () =>
    `<div class="tip-alt-hint">${esc(tr('[Alt] 長押しで固定 → 下線用語にカーソルで解説', 'Hold [Alt] to pin → hover underlined terms for details'))}</div>`;
  let activeTarget = null;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const isPinned = () => Boolean(NS.isAltTooltipPinned && NS.isAltTooltipPinned() && tipEl.classList.contains('alt-pinned'));

  const hide = (clearTarget = true) => {
    if (clearTarget) activeTarget = null;
    tipEl.classList.remove('alt-pinned');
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
      const hasTerms = html.includes('term-hl');
      tipEl.innerHTML = hasTerms ? `${html}${getAltHintHtml()}` : html;
    } else if (txt) {
      tipEl.innerHTML = `<div>${esc(txt)}</div>`;
    } else {
      hide(true);
      return;
    }
    tipEl.classList.remove('hidden');
    if (NS.isAltTooltipPinned && NS.isAltTooltipPinned()) {
      if (typeof NS.syncPinnedTooltipClasses === 'function') NS.syncPinnedTooltipClasses(true);
    }
    position(cx, cy);
  };

  NS.showGamepadHoverTooltipForElement = (el) => {
    if (!el || !document.body.contains(el)) {
      hide(true);
      return;
    }
    const target = el.closest
      ? el.closest('[data-tip-item-uid], [data-tip-html], [data-tip]')
      : null;
    if (!target) {
      hide(true);
      return;
    }
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      hide(true);
      return;
    }
    activeTarget = target;
    renderAndShow(target, rect.right, rect.top);
  };

  NS.hideGamepadHoverTooltip = () => {
    hide(true);
  };

  if (typeof NS.onAltTooltipRelease === 'function') {
    NS.onAltTooltipRelease(() => {
      if (tipEl.classList.contains('hidden')) return;
      const under = document.elementFromPoint(lastMouseX, lastMouseY);
      const nextTarget =
        under && under.closest
          ? under.closest('[data-tip-item-uid], [data-tip-html], [data-tip]')
          : null;
      if (nextTarget) {
        activeTarget = nextTarget;
        renderAndShow(nextTarget, lastMouseX, lastMouseY);
      } else {
        hide(true);
      }
    });
  }

  document.addEventListener('mouseover', (e) => {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (isPinned()) return;
    const target =
      e.target && e.target.closest
        ? e.target.closest('[data-tip-item-uid], [data-tip-html], [data-tip]')
        : null;
    if (!target) {
      if (activeTarget) hide(true);
      return;
    }
    if (target === activeTarget) {
      if (tipEl.classList.contains('hidden')) {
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
    if (isPinned()) return;
    if (!activeTarget) return;
    if (!document.body.contains(activeTarget)) {
      hide(true);
      return;
    }
    if (tipEl.classList.contains('hidden')) {
      renderAndShow(activeTarget, e.clientX, e.clientY);
      return;
    }
    position(e.clientX, e.clientY);
  });

  document.addEventListener('mouseout', (e) => {
    if (isPinned()) return;
    if (!activeTarget) return;
    const rel = e.relatedTarget;
    if (!rel || !activeTarget.contains(rel)) {
      hide(true);
    }
  });

  document.addEventListener('mousedown', (e) => {
    if (isPinned() && e.target && tipEl.contains(e.target)) return;
    hide(true);
  });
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
    this.onGarageRendered = deps.onGarageRendered;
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
    this.tutorialReturnModal = null;
    this.isMilestoneModalOpen = false;
    this.isPatchModalOpen = false;
    this.isFilterModalOpen = false;
    this.isArchiveModalOpen = false;
    this.isAllEquipModalOpen = false;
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
    this.allEquipFilterQuery = '';
    this.allEquipFilterSlot = 'all';
    this.allEquipFilterRank = 'all';
    this.allEquipFilterAffix = 'all';
    this.allEquipFilterTier = 'all';
    this.allEquipSort = 'newest';
    this.allEquipSellMode = false;
    this.allEquipSelectedSellUids = new Set();
    this.keyFilterMission = 0;
    this.keyFilterRank = 'all';
    this.keyFilterMod = 'all';
    this.keySort = 'rank_desc';

    this._cacheDom();
    this._bindEvents();
    this._initTestSelectors();
    this._renderStargazerTestPresets();
    initGlobalHoverTooltip();

    if (NS.i18n && typeof NS.i18n.onChange === 'function') {
      NS.i18n.onChange(() => this.refreshAllLanguageUI());
    }
  }

  refreshAllLanguageUI() {
    this._initTestSelectors();
    this._renderStargazerTestPresets();
    this.refreshBaseEndgameUI();
    if (this.isKeyModalOpen) this.renderKeyModal();
    if (this.isMilestoneModalOpen) this.renderMilestoneModal();
    if (this.isPatchModalOpen) this.renderPatchModal();
    if (this.isFilterModalOpen) this.renderItemFilterModal();
    if (this.isArchiveModalOpen) this.renderArchiveModal();
    if (this.isAllEquipModalOpen) this.renderAllEquipModal();
    const garageModal = document.getElementById('garage-modal');
    if (garageModal && !garageModal.classList.contains('hidden')) {
      this.renderGarageModal();
    }
    const shopModal = document.getElementById('shop-modal');
    if (shopModal && !shopModal.classList.contains('hidden')) {
      this.renderShopModal();
    }
    const testModal = document.getElementById('test-mode-modal');
    if (testModal && !testModal.classList.contains('hidden')) {
      this.renderTestEditors();
    }
    document.getElementById('ui-hover-tooltip')?.classList.add('hidden');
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
      keyFilterRank: document.getElementById('key-filter-rank'),
      keyFilterMod: document.getElementById('key-filter-mod'),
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

      btnOpenAllEquip: document.getElementById('btn-open-all-equip'),
      allEquipModal: document.getElementById('all-equip-modal'),
      alleqCountPill: document.getElementById('alleq-count-pill'),
      btnAlleqToggleSell: document.getElementById('btn-alleq-toggle-sell'),
      btnAlleqClearNew: document.getElementById('btn-alleq-clear-new'),
      btnAlleqClose: document.getElementById('btn-alleq-close'),
      alleqFilterSearch: document.getElementById('alleq-filter-search'),
      alleqFilterSlot: document.getElementById('alleq-filter-slot'),
      alleqFilterRank: document.getElementById('alleq-filter-rank'),
      alleqFilterAffix: document.getElementById('alleq-filter-affix'),
      alleqFilterTier: document.getElementById('alleq-filter-tier'),
      alleqSortSelect: document.getElementById('alleq-sort-select'),
      alleqBulkSellBar: document.getElementById('alleq-bulk-sell-bar'),
      alleqSellCountText: document.getElementById('alleq-sell-count-text'),
      btnAlleqSellSelectFiltered: document.getElementById('btn-alleq-sell-select-filtered'),
      btnAlleqSellClear: document.getElementById('btn-alleq-sell-clear'),
      btnAlleqSellExec: document.getElementById('btn-alleq-sell-exec'),
      alleqList: document.getElementById('alleq-list'),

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
      this.isArchiveModalOpen ||
      this.isAllEquipModalOpen
    );
  }

  closeModals() {
    this.isKeyModalOpen = false;
    this.isKeyTutorialOpen = false;
    this.isPatchTutorialOpen = false;
    this.tutorialReturnModal = null;
    this.isMilestoneModalOpen = false;
    this.isPatchModalOpen = false;
    this.isFilterModalOpen = false;
    this.isArchiveModalOpen = false;
    this.isAllEquipModalOpen = false;
    this.el.keyModal?.classList.add('hidden');
    this.el.keyTutorialModal?.classList.add('hidden');
    this.el.patchTutorialModal?.classList.add('hidden');
    this.el.milestoneModal?.classList.add('hidden');
    this.el.patchModal?.classList.add('hidden');
    this.el.itemFilterModal?.classList.add('hidden');
    this.el.archiveModal?.classList.add('hidden');
    this.el.allEquipModal?.classList.add('hidden');
    document.getElementById('ui-hover-tooltip')?.classList.add('hidden');
    if (typeof this.onGarageRendered === 'function') {
      this.onGarageRendered();
    }
  }

  openAllEquipModal() {
    this.isAllEquipModalOpen = true;
    this.allEquipSelectedSellUids.clear();
    this.renderAllEquipModal();
    this.el.allEquipModal?.classList.remove('hidden');
    if (typeof this.onGarageRendered === 'function') {
      this.onGarageRendered();
    }
  }

  closeAllEquipModal() {
    this.isAllEquipModalOpen = false;
    this.allEquipSelectedSellUids.clear();
    this.el.allEquipModal?.classList.add('hidden');
    document.getElementById('ui-hover-tooltip')?.classList.add('hidden');
    this.renderGarageModal();
    if (typeof this.onGarageRendered === 'function') {
      this.onGarageRendered();
    }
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
    if (this.endgame.hasOnboardingGuide('patchTerminal')) {
      this.endgame.setOnboardingGuide('patchTerminal', false);
    }
    if (this.closeAllModals) this.closeAllModals();
    this.isPatchModalOpen = true;
    this.patchLastResult = null;
    this.renderPatchModal();
    this.el.patchModal?.classList.remove('hidden');
    if (typeof this.onDataChanged === 'function') this.onDataChanged();
  }

  openKeyModal(missionFilter = 0) {
    if (this.closeAllModals) this.closeAllModals();
    this.keyFilterMission = Math.max(0, Math.min(11, Number(missionFilter) || 0));
    if (this.el.keyFilterMission) this.el.keyFilterMission.value = String(this.keyFilterMission);
    this.isKeyModalOpen = true;
    this.renderKeyModal();
    this.el.keyModal?.classList.remove('hidden');
    if (typeof this.onGarageRendered === 'function') this.onGarageRendered();
  }

  openKeyTutorial() {
    const returnTo = this.isKeyModalOpen ? 'key' : null;
    if (this.closeAllModals) this.closeAllModals();
    this.tutorialReturnModal = returnTo;
    this.isKeyTutorialOpen = true;
    this.endgame.keyTutorialSeen = true;
    this.endgame._save();
    this.el.keyTutorialModal?.classList.remove('hidden');
  }

  openPatchTutorial() {
    const returnTo = this.isPatchModalOpen ? 'patch' : null;
    if (this.closeAllModals) this.closeAllModals();
    this.tutorialReturnModal = returnTo;
    this.isPatchTutorialOpen = true;
    this.endgame.patchTutorialSeen = true;
    this.endgame._save();
    this.el.patchTutorialModal?.classList.remove('hidden');
  }

  closeTutorialModal() {
    const returnTo = this.tutorialReturnModal;
    this.tutorialReturnModal = null;
    this.closeModals();
    if (returnTo === 'key') {
      this.openKeyModal(this.keyFilterMission || 0);
    } else if (returnTo === 'patch') {
      this.openPatchModal();
    }
  }

  openMilestoneModal() {
    if (this.closeAllModals) this.closeAllModals();
    this.isMilestoneModalOpen = true;
    this.renderMilestoneModal();
    this.el.milestoneModal?.classList.remove('hidden');
  }

  _initTestSelectors() {
    const keepVal = (sel, html) => {
      if (!sel) return;
      const prev = sel.value;
      sel.innerHTML = html;
      if (prev && Array.from(sel.options).some((o) => o.value === prev)) {
        sel.value = prev;
      }
    };
    const rankOpts = Array.from({ length: NS.MAX_KEY_RANK }, (_, i) => {
      const r = i + 1;
      return `<option value="${r}">Rank ${NS.toRoman(r)} (${r})</option>`;
    }).join('');
    keepVal(this.el.tmKeyRank, rankOpts);
    keepVal(this.el.tmEqRank, rankOpts);
    keepVal(
      this.el.tmMsRank,
      `<option value="0">${esc(tr('通常 (M1-M11)', 'Normal (M1–M11)'))}</option>` + rankOpts
    );
    if (this.el.tmAddAffixId && NS.EQUIP_AFFIX_POOL) {
      keepVal(
        this.el.tmAddAffixId,
        NS.EQUIP_AFFIX_POOL.map(
          (a) =>
            `<option value="${a.id}">${a.weaponOnly ? esc(tr('[武器限定] ', '[Weapon Only] ')) : ''}${esc(getAffixLabel(a.id, a.label))}</option>`
        ).join('')
      );
    }
    if (this.el.tmAddKeyDown && NS.KEY_DOWNSIDE_POOL) {
      keepVal(
        this.el.tmAddKeyDown,
        NS.KEY_DOWNSIDE_POOL.map(
          (d) => `<option value="${d.id}">${esc(tr('不利: ', 'Downside: '))}${esc(getKeyDownLabel(d.id, d.label))}</option>`
        ).join('')
      );
    }
    if (this.el.tmAddKeyUp && NS.KEY_UPSIDE_POOL) {
      keepVal(
        this.el.tmAddKeyUp,
        NS.KEY_UPSIDE_POOL.map(
          (u) => `<option value="${u.id}">${esc(tr('有利: ', 'Upside: '))}${esc(getKeyUpLabel(u.id, u.label))}</option>`
        ).join('')
      );
    }
    if (this.el.tmUniqueSelect && Array.isArray(NS.UNIQUE_EQUIPMENT_LIST)) {
      keepVal(
        this.el.tmUniqueSelect,
        NS.UNIQUE_EQUIPMENT_LIST.map(
          (u) =>
            `<option value="${escAttr(u.id)}">[${esc(getUniqueField(u.id, 'categoryLabel', u.categoryLabel))}] ★ ${esc(getUniqueField(u.id, 'name', u.name))}</option>`
        ).join('')
      );
    }
    if (this.el.alleqFilterRank) {
      keepVal(
        this.el.alleqFilterRank,
        `<option value="all">${esc(tr('ランク: すべて', 'Rank: All'))}</option>` +
          `<option value="14plus">${esc(tr('Rank XIV 以上 (T0対象)', 'Rank XIV+ (T0 Eligible)'))}</option>` +
          rankOpts +
          `<option value="0">${esc(tr('Rank 0 (初期・店売)', 'Rank 0 (Starter / Shop)'))}</option>`
      );
    }
    if (this.el.alleqFilterAffix && NS.EQUIP_AFFIX_POOL) {
      keepVal(
        this.el.alleqFilterAffix,
        `<option value="all">${esc(tr('補正: すべて', 'Affix: All'))}</option>` +
          `<option value="has_affix">${esc(tr('補正あり (1個以上)', 'Has Affixes (1+)'))}</option>` +
          `<option value="no_affix">${esc(tr('補正なし (0個)', 'No Affixes (0)'))}</option>` +
          NS.EQUIP_AFFIX_POOL.map(
            (a) =>
              `<option value="affix:${escAttr(a.id)}">${a.weaponOnly ? esc(tr('[武器] ', '[Weapon] ')) : ''}${esc(getAffixLabel(a.id, a.label))}</option>`
          ).join('')
      );
    }
    if (this.el.keyFilterRank) {
      keepVal(
        this.el.keyFilterRank,
        `<option value="all">${esc(tr('ランク: すべて', 'Rank: All'))}</option>` +
          `<option value="uber">${esc(tr('★ UBERキーのみ', '★ UBER Keys Only'))}</option>` +
          `<option value="14plus">${esc(tr('Rank XIV 以上 (T0対象)', 'Rank XIV+ (T0 Eligible)'))}</option>` +
          rankOpts
      );
    }
    if (this.el.keyFilterMod && NS.KEY_UPSIDE_POOL && NS.KEY_DOWNSIDE_POOL) {
      keepVal(
        this.el.keyFilterMod,
        `<option value="all">${esc(tr('補正: すべて', 'Modifier: All'))}</option>` +
          `<option value="has_mods">${esc(tr('補正あり', 'Has Modifiers'))}</option>` +
          `<option value="no_mods">${esc(tr('補正なし', 'No Modifiers'))}</option>` +
          `<optgroup label="${escAttr(tr('有利補正 (▲)', 'Upside Modifiers (▲)'))}">` +
          NS.KEY_UPSIDE_POOL.map((u) => `<option value="up:${escAttr(u.id)}">▲ ${esc(getKeyUpLabel(u.id, u.label))}</option>`).join('') +
          `</optgroup>` +
          `<optgroup label="${escAttr(tr('不利補正 (▼)', 'Downside Modifiers (▼)'))}">` +
          NS.KEY_DOWNSIDE_POOL.map((d) => `<option value="down:${escAttr(d.id)}">▼ ${esc(getKeyDownLabel(d.id, d.label))}</option>`).join('') +
          `</optgroup>`
      );
    }
  }

  _renderStargazerTestPresets() {
    const grid = this.el.tmSgPresetGrid;
    if (!grid || typeof this.endgame.getStargazerTestPresets !== 'function') return;
    const presets = this.endgame.getStargazerTestPresets();
    grid.innerHTML = presets
      .map(
        (p) =>
          `<button type="button" class="st-btn" data-tm-sg-preset="${escAttr(p.id)}" style="border-color:${p.color};color:#f3f8ff;font-size:11px;padding:4px 9px;">★ ${esc(getStargazerField(p.id, 'presetLabel', p.label))}</button>`
      )
      .join('');
    grid.querySelectorAll('[data-tm-sg-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sgId = btn.dataset.tmSgPreset;
        const res = this.endgame.applyStargazerTestPreset(
          sgId,
          this.skillManager,
          this.progression,
          this.modManager
        );
        if (res.ok) {
          const pLabel = getStargazerField(res.preset.id, 'presetLabel', res.preset.label);
          this.showToast(
            tr('★ 最強セット適用：「{0}」（ツリー{1}個＋理想T1＋武器+10＋12枠MOD {2}個）', '★ Max Preset Applied: "{0}" ({1} nodes + Ideal T1 + +10 Weapons + {2} MODs)', [pLabel, res.appliedNodes, res.totalModsPlaced]),
            'success'
          );
          this.renderTestEditors();
          this.renderGarageModal();
          this.onDataChanged();
        }
      });
    });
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
    e.btnKeyTutClose?.addEventListener('click', () => this.closeTutorialModal());
    e.keyTutorialModal?.addEventListener('click', (ev) => {
      if (ev.target === e.keyTutorialModal) this.closeTutorialModal();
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
    e.keyFilterRank?.addEventListener('change', () => {
      this.keyFilterRank = e.keyFilterRank.value || 'all';
      this.renderKeyModal();
    });
    e.keyFilterMod?.addEventListener('change', () => {
      this.keyFilterMod = e.keyFilterMod.value || 'all';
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
          tr('フィルター一括売却: 装備{0} / キー{1} / MOD{2} (+${3}{4})', 'Filter Bulk Sell: {0} Equip / {1} Keys / {2} MODs (+${3}{4})', [res.equipSold, res.keySold, res.modSold, res.totalGold.toLocaleString(), shardTxt]),
          'success'
        );
        this.renderItemFilterModal();
        this.onDataChanged();
      } else {
        this.showToast(tr('現在のルールで売却対象となる所持品はありません', 'No owned items match your current sell rules'), 'info');
      }
    });
    e.btnIfNewRule?.addEventListener('click', () => {
      this._startNewFilterDraft(this.filterDraft?.category || 'equip');
      this.renderItemFilterModal();
    });
    document.querySelectorAll('[data-if-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.ifPreset;
        const ok = await (NS.showConfirmModal
          ? NS.showConfirmModal(tr('現在のルール一覧をプリセットで上書きしますか？', 'Overwrite your current rule list with this preset?'))
          : Promise.resolve(window.confirm(tr('現在のルール一覧をプリセットで上書きしますか？', 'Overwrite your current rule list with this preset?'))));
        if (!ok) return;
        if (this.endgame.applyItemFilterPreset(key)) {
          const first = this.endgame.itemFilter.rules[0];
          if (first) {
            this.filterEditingRuleId = first.id;
            this.filterDraft = JSON.parse(JSON.stringify(first));
          } else {
            this._startNewFilterDraft('equip');
          }
          this.showToast(tr('アイテムフィルタープリセットを読み込みました', 'Item filter preset loaded'), 'success');
          this.renderItemFilterModal();
          this.onDataChanged();
        }
      });
    });
    e.btnIfExport?.addEventListener('click', () => {
      const txt = this.endgame.exportItemFilterJson();
      const showExportFallback = () => {
        if (NS.showPromptModal) {
          NS.showPromptModal(tr('フィルターJSONをコピーしてください：', 'Copy your Filter JSON:'), txt, { readOnly: true });
        } else {
          window.prompt(tr('フィルターJSONをコピーしてください：', 'Copy your Filter JSON:'), txt);
        }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(
          () => this.showToast(tr('フィルターJSONをクリップボードへコピーしました', 'Filter JSON copied to clipboard'), 'success'),
          showExportFallback
        );
      } else {
        showExportFallback();
      }
    });
    e.btnIfImport?.addEventListener('click', async () => {
      const input = await (NS.showPromptModal
        ? NS.showPromptModal(tr('インポートするフィルターJSONを貼り付けてください：', 'Paste Filter JSON to import:'), '')
        : Promise.resolve(window.prompt(tr('インポートするフィルターJSONを貼り付けてください：', 'Paste Filter JSON to import:'))));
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
        this.showToast(
          tr('フィルターを読込しました（ルール {0}件）', 'Filter imported ({0} rules)', [res.count]),
          'success'
        );
        this.renderItemFilterModal();
        this.onDataChanged();
      } else {
        this.showToast(tr('JSONの形式が正しくありません', 'Invalid JSON format'), 'error');
      }
    });
    e.btnPatchClose?.addEventListener('click', () => this.closeModals());
    e.btnOpenPatchTutorial?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openPatchTutorial();
    });
    e.btnPatchTutClose?.addEventListener('click', () => this.closeTutorialModal());
    e.patchTutorialModal?.addEventListener('click', (ev) => {
      if (ev.target === e.patchTutorialModal) this.closeTutorialModal();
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
        if (tab === 'enhance' && this.endgame.hasOnboardingGuide('shopEnhance')) {
          this.endgame.setOnboardingGuide('shopEnhance', false);
        }
        if (tab === 'irregular' && this.endgame.hasOnboardingGuide('shopIrregular')) {
          this.endgame.setOnboardingGuide('shopIrregular', false);
        }
        this.shopActiveTab = tab;
        this.renderShopModal();
        if (typeof this.onGarageRendered === 'function') this.onGarageRendered();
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
        this.showToast(
          tr('未装備の装備品 {0}個から MOD {1}個を回収しました', 'Stripped {1} MOD(s) from {0} unequipped item(s)', [res.affectedWeapons, res.removedMods]),
          'success'
        );
        this.renderGarageModal();
        this.onDataChanged();
      } else {
        this.effects.playUiClick();
        this.showToast(tr('未装備の装備品に装着中のMODはありません', 'No MODs installed on unequipped items'), 'info');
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
    e.btnGarageSellExec?.addEventListener('click', async () => {
      if (this.garageSelectedSellUids.size === 0) return;
      const targetUids = Array.from(this.garageSelectedSellUids);
      let estGold = 0;
      let estCount = 0;
      for (const uid of targetUids) {
        const it = this.endgame.getEquipmentByUid(uid);
        if (it && !this.endgame.isEquipmentEquipped(uid) && !it.locked) {
          estCount += 1;
          estGold += this.endgame.getEquipmentSellPrice(it);
        }
      }
      if (estCount === 0) return;
      const msg = tr(
        '選択中の装備 {0}個を売却しますか？（売却額: +${1}）',
        'Sell {0} selected equipment item(s)? (Value: +${1})',
        [estCount, estGold.toLocaleString()]
      );
      const ok = await (NS.showConfirmModal ? NS.showConfirmModal(msg, { danger: true }) : Promise.resolve(true));
      if (!ok) return;
      const res = this.endgame.sellEquipment(targetUids);
      if (res.soldCount > 0) {
        for (const uid of targetUids) {
          if (!this.endgame.getEquipmentByUid(uid)) {
            this.modManager.unequipAllForWeapon(uid);
          }
        }
        this.progression.addMoney(res.totalGold);
        this.garageSelectedSellUids.clear();
        this.showToast(
          tr('装備 {0}個を売却（+${1}）', 'Sold {0} equipment (+${1})', [res.soldCount, res.totalGold.toLocaleString()]),
          'success'
        );
        this.renderGarageModal();
        this.onDataChanged();
      }
    });

    // 全装備一覧モーダル
    e.btnOpenAllEquip?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.effects.playUiClick();
      this.openAllEquipModal();
    });
    e.btnAlleqClose?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.effects.playUiCancel();
      this.closeAllEquipModal();
    });
    e.allEquipModal?.addEventListener('click', (ev) => {
      if (ev.target === e.allEquipModal) this.closeAllEquipModal();
    });
    e.btnAlleqToggleSell?.addEventListener('click', () => {
      this.allEquipSellMode = !this.allEquipSellMode;
      this.allEquipSelectedSellUids.clear();
      this.renderAllEquipModal();
    });
    e.btnAlleqClearNew?.addEventListener('click', () => {
      this.endgame.markEquipmentSeen(null);
      this.renderAllEquipModal();
      this.renderGarageModal();
    });
    e.alleqFilterSearch?.addEventListener('input', () => {
      this.allEquipFilterQuery = e.alleqFilterSearch.value || '';
      this.renderAllEquipModal();
    });
    e.alleqFilterSlot?.addEventListener('change', () => {
      this.allEquipFilterSlot = e.alleqFilterSlot.value || 'all';
      this.renderAllEquipModal();
    });
    e.alleqFilterRank?.addEventListener('change', () => {
      this.allEquipFilterRank = e.alleqFilterRank.value || 'all';
      this.renderAllEquipModal();
    });
    e.alleqFilterAffix?.addEventListener('change', () => {
      this.allEquipFilterAffix = e.alleqFilterAffix.value || 'all';
      this.renderAllEquipModal();
    });
    e.alleqFilterTier?.addEventListener('change', () => {
      this.allEquipFilterTier = e.alleqFilterTier.value || 'all';
      this.renderAllEquipModal();
    });
    e.alleqSortSelect?.addEventListener('change', () => {
      this.allEquipSort = e.alleqSortSelect.value || 'newest';
      this.renderAllEquipModal();
    });
    e.btnAlleqSellSelectFiltered?.addEventListener('click', () => {
      const items = this._getFilteredAllEquipment();
      for (const item of items) {
        if (!this.endgame.isEquipmentEquipped(item.uid) && !item.locked) {
          this.allEquipSelectedSellUids.add(item.uid);
        }
      }
      this.renderAllEquipModal();
    });
    e.btnAlleqSellClear?.addEventListener('click', () => {
      this.allEquipSelectedSellUids.clear();
      this.renderAllEquipModal();
    });
    e.btnAlleqSellExec?.addEventListener('click', async () => {
      if (this.allEquipSelectedSellUids.size === 0) return;
      const targetUids = Array.from(this.allEquipSelectedSellUids);
      let estGold = 0;
      let estCount = 0;
      for (const uid of targetUids) {
        const it = this.endgame.getEquipmentByUid(uid);
        if (it && !this.endgame.isEquipmentEquipped(uid) && !it.locked) {
          estCount += 1;
          estGold += this.endgame.getEquipmentSellPrice(it);
        }
      }
      if (estCount === 0) return;
      const msg = tr(
        '選択中の装備 {0}個を売却しますか？（売却額: +${1}）',
        'Sell {0} selected equipment item(s)? (Value: +${1})',
        [estCount, estGold.toLocaleString()]
      );
      const ok = await (NS.showConfirmModal ? NS.showConfirmModal(msg, { danger: true }) : Promise.resolve(true));
      if (!ok) return;
      const res = this.endgame.sellEquipment(targetUids);
      if (res.soldCount > 0) {
        for (const uid of targetUids) {
          if (!this.endgame.getEquipmentByUid(uid)) {
            this.modManager.unequipAllForWeapon(uid);
          }
        }
        this.progression.addMoney(res.totalGold);
        this.allEquipSelectedSellUids.clear();
        this.showToast(
          tr('装備 {0}個を売却（+${1}）', 'Sold {0} equipment (+${1})', [res.soldCount, res.totalGold.toLocaleString()]),
          'success'
        );
        this.renderAllEquipModal();
        this.renderGarageModal();
        this.onDataChanged();
      }
    });

    // テストメニュー拡張イベント
    const grantBigGold = (amt) => {
      this.progression.addMoney(amt);
      this.showToast(tr('テスト: +${0}', 'Test: +${0}', [amt.toLocaleString()]), 'success');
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
      this.showToast(
        tr('生成＆挿入: {0}', 'Generated & Inserted: {0}', [this.endgame.getKeyDisplayName(key)]),
        'success'
      );
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGenKeySet?.addEventListener('click', () => {
      for (const r of [1, 4, 8, 12, 16]) {
        this.endgame.createMissionKey(1, r);
        this.endgame.createMissionKey(9, r);
      }
      this.showToast(tr('M1/M9 キー (Rank I〜XVI) 計10個を生成！', 'Generated 10 M1/M9 Keys (Rank I–XVI)!'), 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGenUberKey?.addEventListener('click', () => {
      const mId = Number(e.tmKeyMission?.value) || 2;
      if (!NS.UBER_BOSS_MISSIONS || !NS.UBER_BOSS_MISSIONS.has(mId)) {
        this.showToast(
          tr(
            'UBERキーはボスミッション (M2/M3/M5/M6/M8/M10/M11) のみ生成できます',
            'UBER Keys can only be generated for boss missions (M2/M3/M5/M6/M8/M10/M11)'
          ),
          'error'
        );
        return;
      }
      const key = this.endgame.createUberKey(mId);
      if (key) {
        this.endgame.insertKey(key.uid);
        this.showToast(
          tr('生成＆挿入: {0}', 'Generated & Inserted: {0}', [this.endgame.getKeyDisplayName(key)]),
          'success'
        );
        this.renderTestEditors();
        this.onDataChanged();
      }
    });

    e.btnTmGenUberAll?.addEventListener('click', () => {
      const list = Array.from(NS.UBER_BOSS_MISSIONS || [2, 3, 5, 6, 8, 10, 11]);
      for (const mId of list) {
        this.endgame.createUberKey(mId);
      }
      this.showToast(
        tr('全{0}種のUBERキーを生成しました！', 'Generated all {0} UBER Keys!', [list.length]),
        'success'
      );
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmCompleteMs?.addEventListener('click', () => {
      const rank = Number(e.tmMsRank?.value) || 0;
      const achieved = this.endgame.forceCompleteRankMilestone(rank, this.progression, this.skillManager);
      if (rank === 0 && this.endgame.keys.length === 0) {
        this.endgame.createMissionKey(1, 1);
      }
      const label = rank === 0 ? tr('通常 M1-M11', 'Normal M1–M11') : `Rank ${NS.toRoman(rank)} M1-M11`;
      this.showToast(
        tr('{0} 達成！（新規マイルストーン {1}件）', '{0} Completed! ({1} new milestones)', [label, achieved.length]),
        'success'
      );
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmCompleteAll16?.addEventListener('click', () => {
      const achieved = this.endgame.forceCompleteRankMilestone(16, this.progression, this.skillManager);
      if (this.endgame.keys.length === 0) {
        this.endgame.createMissionKey(1, 16);
      }
      this.showToast(
        tr('全ミッション Normal〜Rank XVI 完全制覇！（新規マイルストーン {0}件）', 'All Missions Normal–Rank XVI Completed! ({0} new milestones)', [achieved.length]),
        'success'
      );
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGrantSg?.addEventListener('click', () => {
      this.endgame.stargazerPoints += 1;
      this.endgame._save();
      this.endgame._emit();
      this.showToast(
        tr('スターゲイザーPt +1（現在 {0} Pt）', 'Stargazer Pt +1 (Now {0} Pt)', [this.endgame.stargazerPoints]),
        'success'
      );
      this.onDataChanged();
    });

    e.btnTmGrantPatches?.addEventListener('click', () => {
      this.endgame.grantAllPatches(10);
      this.showToast(tr('パッチ全5種を +10 個ずつ付与しました！', 'Granted +10 of all 5 Patch types!'), 'success');
      this.onDataChanged();
    });

    e.btnTmGrantShards?.addEventListener('click', () => {
      if (this.modManager && typeof this.modManager.addDataShards === 'function') {
        const total = this.modManager.addDataShards(500);
        this.showToast(
          tr('❖ データシャード +500 付与！（現在 {0}）', '❖ Data Shards +500! (Now {0})', [total.toLocaleString()]),
          'success'
        );
        this.onDataChanged();
      }
    });

    e.btnTmGenUniqueAll?.addEventListener('click', () => {
      const created = this.endgame.generateAllUniqueTestSet();
      this.showToast(
        tr('★ 全{0}種のユニーク装備一式（コンセプト理想T1・武器+10・MOD全12枠）を生成しました！', '★ Generated all {0} Unique items (Ideal T1 • +10 Weapons • 12 MOD Slots)!', [created.length]),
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
        this.showToast(
          tr('★ ユニーク理想生成: {0}', '★ Ideal Unique Generated: {0}', [this.endgame.getEquipmentDisplayName(item)]),
          'success'
        );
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
        this.showToast(
          tr('★ ユニーク生成: {0}', '★ Unique Generated: {0}', [this.endgame.getEquipmentDisplayName(item)]),
          'success'
        );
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
      this.showToast(
        tr('装備生成: {0}', 'Equipment Generated: {0}', [this.endgame.getEquipmentDisplayName(item)]),
        'success'
      );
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
      this.showToast(tr('強化値 +{0} 適用', 'Enhance +{0} applied', [item.enhanceLevel]), 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmAddAffix?.addEventListener('click', () => {
      const uid = e.tmEditEquipSelect?.value;
      const item = this.endgame.getEquipmentByUid(uid);
      if (!item) return;
      const affixId = e.tmAddAffixId?.value;
      const rawTier = Number(e.tmAddAffixTier?.value);
      const tier = Number.isFinite(rawTier) ? Math.max(0, Math.min(5, rawTier)) : 1;
      const val = Number(e.tmAddAffixVal?.value) || 1;
      if (!Array.isArray(item.affixes)) item.affixes = [];
      item.affixes.push({ id: affixId, tier, value: val });
      this.endgame._save();
      this.endgame._emit();
      this.showToast(tr('補正を追加しました', 'Affix added'), 'success');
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
      this.showToast(tr('キー補正を追加しました', 'Key modifier added'), 'success');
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
    const mName = getMissionName(keyObj.missionId);
    if (keyObj.isUber) {
      return (
        `<div class="tip-title" style="color:#e9d5ff;">★ UBER KEY // ${esc(mName)}</div>` +
        `<div class="tip-sub" style="color:#d8b4fe;">${esc(tr('通常キー別枠（消費型・同種キー残存時は自動で再挿入） / キー補正無効 / イベントなし', 'Separate from normal keys (Consumed on use • Auto-re-inserts if spare owned) / No Key Mods / No Events'))}</div>` +
        `<div style="font-size:11px;color:#f3e8ff;line-height:1.55;">` +
        tr(
          `・序盤の雑魚戦を省略し、<b>極限強化UBERボス</b>と直接交戦<br>` +
          `・全UBERボスの基礎耐久を<b>最終試験官級</b>へ統一（基準比 x${sc.hpMult.toFixed(1)}）<br>` +
          `・敵の永続バフ：<b>ダメージ軽減貫通 +15%</b> ／ <b>すべての行動速度 +20%</b><br>` +
          `・連続攻撃化・射出数増強・超強化デバフ＆状態異常を使用<br>` +
          `・撃破で<b style="color:#fde047;">★ユニーク装備</b>をランダム確定ドロップ（1個以上）`,
          `• Skips early mob waves to engage the <b>extreme UBER Boss</b> directly<br>` +
          `• Standardizes all UBER Boss base Life to <b>Final Examiner tier</b> (x${sc.hpMult.toFixed(1)} base)<br>` +
          `• Permanent Enemy Buffs: <b>+15% Damage Reduction Penetration</b> / <b>+20% All Action Speed</b><br>` +
          `• Features multi-hit combos, extra projectiles, and enhanced debuffs &amp; ailments<br>` +
          `• Defeat guarantees at least 1 random <b style="color:#fde047;">★ Unique Equipment</b> drop`
        ) +
        `</div>` +
        `<div class="tip-sep"></div>` +
        `<div style="font-size:11px;color:#6ee7b7;">${esc(tr('報酬倍率 x{0} / 装備・パッチドロップ大幅強化', 'Reward Mult x{0} / Major Equipment & Patch Drop Boost', [sc.rewardMult.toFixed(1)]))}</div>`
      );
    }
    const upPct = Math.round(this.endgame.getUpperRankKeyChance(keyObj.rank, 'boss') * 100);
    const clearedAtRank = this.endgame.getRankClearedSet(keyObj.rank).size;
    const modsHtml =
      keyObj.mods && keyObj.mods.length > 0
        ? keyObj.mods
            .map(
              (p) =>
                `<div><span class="key-mod-down">▼ ${hl(NS.formatKeyDownside(p.downside))}</span></div>` +
                `<div><span class="key-mod-up">▲ ${hl(NS.formatKeyUpside(p.upside))}</span></div>`
            )
            .join('<div class="tip-sep"></div>')
        : `<div style="color:#8aa5c9;">${esc(tr('追加補正なし', 'No additional modifiers'))}</div>`;
    const keyFlavor = typeof NS.getMissionKeyFlavor === 'function' ? NS.getMissionKeyFlavor(keyObj) : null;
    const flavorHtml = keyFlavor
      ? `<div class="tip-sep"></div>` +
        `<div style="font-size:10px;color:#7dd3fc;font-weight:700;">${esc(keyFlavor.header)}</div>` +
        `<div style="font-size:10.5px;color:#93b4d8;font-style:italic;margin-top:2px;">${esc(keyFlavor.note)}</div>`
      : '';
    return (
      `<div class="tip-title">🔑 ${esc(mName)} — Rank ${NS.toRoman(keyObj.rank)}</div>` +
      `<div class="tip-sub">${esc(tr('敵ライフ x{0} / 攻撃 x{1} / 湧き上限+{2} / 報酬 x{3}', 'Enemy Life x{0} / DMG x{1} / Spawn Cap +{2} / Reward x{3}', [sc.hpMult.toFixed(2), sc.damageMult.toFixed(2), sc.extraConcurrentMobs, sc.rewardMult.toFixed(2)]))}</div>` +
      modsHtml +
      `<div class="tip-sep"></div>` +
      `<div style="font-size:10.5px;color:#a5b4fc;">${esc(tr('Rank {0} 制覇: {1}/11（上位キー率 約{2}%）', 'Rank {0} Cleared: {1}/11 (Next-Rank Key ~{2}%)', [NS.toRoman(keyObj.rank), clearedAtRank, upPct]))}</div>` +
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

    const baseCatLbl = getWeaponOrFrameField(item.baseId, 'categoryLabel', baseSpec?.categoryLabel || getSlotLabel(item.slot));
    const baseDesc = getWeaponOrFrameField(item.baseId, 'desc', baseSpec?.desc || '');
    let statLine = `<div class="tip-sub">${esc(baseCatLbl)}</div>`;
    let descHtml = baseDesc ? `<div class="tip-desc-box">${esc(baseDesc)}</div>` : '';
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
      const perSecUnit = tr('/秒', '/s');
      const secUnit = tr('秒', 's');
      const dmgSuffix = effSpec.isHeatWeapon ? perSecUnit : '';
      const baseAtkStr =
        `${effSpec.damage.toFixed(1)}${dmgSuffix}` +
        (item.enhanceLevel > 0 ? tr(' (強化x{0})', ' (Enh x{0})', [enhMult.toFixed(2)]) : '');
      rows.push([
        tr('ベース攻撃力', 'Base Attack Power'),
        `<span style="color:#ffe066;">${esc(baseAtkStr)}</span>${cmpEffSpec ? fmtDiff(effSpec.damage, cmpEffSpec.damage, dmgSuffix, 1) : ''}`,
      ]);
      if (disp) {
        rows.push([
          tr('実効DPS', 'Effective DPS'),
          `<span style="color:#fde047;font-weight:900;">${disp.effDps.toFixed(1)} ${esc(perSecUnit)}</span>${cmpDisp ? fmtDiff(disp.effDps, cmpDisp.effDps, '', 1) : ''}`,
        ]);
        rows.push([
          effSpec.isHeatWeapon ? tr('毎秒熱ダメージ', 'Thermal DPS') : tr('実効ダメージ', 'Effective Damage'),
          `<span style="color:#5eead4;">${disp.effDamage.toFixed(1)}${dmgSuffix}</span>${cmpDisp ? fmtDiff(disp.effDamage, cmpDisp.effDamage, dmgSuffix, 1) : ''}`,
        ]);
        const spdBaseTxt = `${disp.baseAps.toFixed(2)}`;
        const spdEffTxt = `${disp.effAps.toFixed(2)} ${disp.apsSuffix}`;
        const spdExtra = effSpec.localBaseSpeedPct > 0 ? tr(' (固有+{0}%)', ' (Local +{0}%)', [effSpec.localBaseSpeedPct]) : '';
        rows.push([
          tr('攻撃速度', 'Attack Speed'),
          `${esc(spdBaseTxt)} → <span style="color:#6ef7ff;">${esc(spdEffTxt)}</span>${esc(spdExtra)}${cmpDisp ? fmtDiff(disp.effAps, cmpDisp.effAps, '', 2) : ''}`,
        ]);
        const bCrit = Number(disp.baseCritChance ?? (effSpec.isHeatWeapon ? 0 : effSpec.critChance ?? 6));
        const eCrit = Number(disp.effBaseCritChance ?? bCrit);
        const critValHtml =
          effSpec.isHeatWeapon && eCrit <= 0
            ? `<span style="color:#94a3b8;">${esc(tr('0% (熱武器・通常不可)', '0% (Heat Weapon • Cannot Crit)'))}</span>`
            : Math.abs(eCrit - bCrit) >= 0.05
              ? `${bCrit.toFixed(1)}% → <span style="color:#fde047;font-weight:800;">${eCrit.toFixed(1)}%</span>`
              : `<span style="color:#fde047;font-weight:800;">${bCrit.toFixed(1)}%</span>`;
        rows.push([
          tr('ベースクリティカル確率', 'Base Critical Chance'),
          `${critValHtml}${cmpDisp ? fmtDiff(eCrit, Number(cmpDisp.effBaseCritChance ?? 0), '%', 1) : ''}`,
        ]);
        if (effSpec.isHeatWeapon) {
          rows.push([
            tr('体幹ダメージ', 'Posture Damage'),
            skStats?.heatDealsPosture
              ? esc(tr('熱DPSと同値 ({0}/秒)', 'Equal to Thermal DPS ({0}/s)', [disp.effPostureDps.toFixed(1)]))
              : esc(tr('なし (熱継続)', 'None (Thermal DoT)')),
          ]);
        } else {
          rows.push([
            tr('体幹ダメージ', 'Posture Damage'),
            `${disp.basePosture.toFixed(1)} → ${disp.effPosture.toFixed(1)} (DPS ${disp.effPostureDps.toFixed(1)})`,
          ]);
        }
        if (disp.baseMag !== null && disp.baseMag !== undefined) {
          rows.push([
            tr('マガジンサイズ', 'Magazine Size'),
            `${disp.baseMag} → <span style="color:#93c5fd;">${disp.effMag}${esc(tr(' 発', ' rds'))}</span>${cmpDisp && cmpDisp.effMag ? fmtDiff(disp.effMag, cmpDisp.effMag, '', 0) : ''}`,
          ]);
        }
        if (disp.baseReload !== null && disp.baseReload !== undefined) {
          rows.push([
            tr('リロード時間', 'Reload Time'),
            `${disp.baseReload.toFixed(2)}${esc(secUnit)} → <span style="color:#93c5fd;">${disp.effReload.toFixed(2)}${esc(secUnit)}</span>${cmpDisp && cmpDisp.effReload ? fmtDiff(disp.effReload, cmpDisp.effReload, secUnit, 2, true) : ''}`,
          ]);
        }
        if (disp.rangeText && disp.rangeText !== '—') {
          rows.push([tr('射程', 'Range'), esc(disp.rangeText)]);
        }
        if (disp.areaText && disp.areaText !== '—') {
          rows.push([tr('範囲・特性', 'Area / Properties'), esc(disp.areaText)]);
        }
        if (disp.baseEnergy !== null && disp.baseEnergy !== undefined) {
          rows.push([
            tr('消費エネルギー', 'Energy Cost'),
            `${disp.baseEnergy.toFixed(1)} → <span style="color:#6ef7ff;">${disp.effEnergy.toFixed(1)}${esc(disp.energyUnit || '')}</span>`,
          ]);
        }
      }
      const equippedMods =
        this.modManager && typeof this.modManager.getEquippedModsForWeapon === 'function'
          ? this.modManager.getEquippedModsForWeapon(item.uid)
          : this.modManager && typeof this.modManager.getEquippedPlacements === 'function'
            ? this.modManager.getEquippedPlacements(item.uid).map((p) => this.modManager.getModByUid(p.uid)).filter(Boolean)
            : [];
      const modNames = equippedMods
        .map((m) => (NS.getModDisplayName ? NS.getModDisplayName(m) : getModField(m.typeId, 'name', NS.MOD_CATALOG?.[m.typeId]?.name || m.typeId)))
        .join(', ');
      rows.push([
        tr('MOD枠', 'MOD Slots'),
        `${modUsed} / ${modMax}${esc(tr(' マス', ' cells'))}${modNames ? ` (${esc(modNames)})` : ''}`,
      ]);

      const effCatLbl = getWeaponOrFrameField(item.baseId, 'categoryLabel', effSpec.categoryLabel || '');
      const effDmgLbl = getWeaponOrFrameField(item.baseId, 'damageTypeLabel', effSpec.damageTypeLabel || '');
      statLine =
        `<div class="tip-sub">${esc(effCatLbl)} / ${esc(effDmgLbl)}${cmpItem ? esc(tr(' ｜ 比較対象: {0}', ' | Comparing vs: {0}', [eg.getEquipmentDisplayName(cmpItem)])) : ''}</div>` +
        descHtml +
        `<div class="tip-spec-grid">` +
        rows.map(([k, v]) => `<span class="tip-spec-k">${hl(k)}</span><span class="tip-spec-v">${v}</span>`).join('') +
        `</div>`;
    } else if (descHtml) {
      statLine += descHtml;
    }

    const implicits = typeof NS.getEquipmentImplicits === 'function' ? NS.getEquipmentImplicits(item) : [];
    const implicitHtml =
      implicits.length > 0
        ? `<div style="margin-top:4px;padding:5px 7px;border-radius:6px;background:rgba(56,217,255,0.09);border:1px solid rgba(56,217,255,0.32);">` +
          `<div style="font-size:10px;font-weight:800;color:#6ef7ff;margin-bottom:2px;">${esc(tr('固有ベース性能 (Rank {0})', 'Implicit Base Stat (Rank {0})', [NS.toRoman(item.rank || 1)]))}</div>` +
          implicits
            .map((imp) => `<div style="font-size:11.5px;color:#d6f5ff;font-weight:700;">${esc(tr('・', '• '))}${hl(NS.formatEquipAffix(imp))}</div>`)
            .join('') +
          `</div>`
        : '';

    const hasLocal = Array.isArray(item.affixes) && item.affixes.some((a) => NS.EQUIP_AFFIX_MAP[a.id]?.isLocal);
    const localNote = hasLocal
      ? `<div style="font-size:10px;color:#fde047;margin-top:3px;">${esc(tr('※ 黄文字＝ローカル補正（この武器の基礎値に直接乗算）', '* Yellow = Local Affix (scales this weapon\'s base stats directly)'))}</div>`
      : '';
    const lockLine = item.locked
      ? `<div style="font-size:10.5px;color:#fde047;margin-bottom:2px;">${esc(tr('🔒 ロック中（売却保護）', '🔒 Locked (Sell Protected)'))}</div>`
      : '';
    const itemFlavor = item.isUnique
      ? getUniqueField(item.uniqueId, 'flavor', (NS.getUniqueDef && NS.getUniqueDef(item)?.flavor) || '')
      : typeof NS.getItemBaseFlavor === 'function'
        ? NS.getItemBaseFlavor(item.baseId)
        : NS.ITEM_BASE_FLAVORS && NS.ITEM_BASE_FLAVORS[item.baseId]
          ? NS.ITEM_BASE_FLAVORS[item.baseId]
          : '';
    const itemFlavorHtml = itemFlavor
      ? `<div style="font-size:10.5px;color:${item.isUnique ? '#fde68a' : '#8aa8cc'};font-style:italic;line-height:1.48;margin-top:5px;${item.isUnique ? 'border-left:2px solid rgba(251,191,36,0.55);padding-left:7px;' : ''}">${esc(itemFlavor)}</div>`
      : '';

    const uniqueModsHtml =
      item.isUnique && Array.isArray(item.uniqueMods) && item.uniqueMods.length > 0
        ? `<div style="margin-top:5px;padding:6px 8px;border-radius:7px;background:linear-gradient(145deg,rgba(78,50,10,0.9),rgba(28,18,5,0.95));border:1px solid rgba(251,191,36,0.75);">` +
          `<div style="font-size:10px;font-weight:900;color:#fde047;margin-bottom:3px;letter-spacing:0.06em;">${esc(tr('🔒 固有ユニーク補正（固定・変更／数値リロール不可）', '🔒 Unique Fixed Modifier (Locked • Cannot Reroll/Tune)'))}</div>` +
          item.uniqueMods
            .map((um) => {
              const uDef = NS.getUniqueDef ? NS.getUniqueDef(item) : null;
              const mDef = uDef ? (uDef.uniqueModDefs || []).find((d) => d.id === um.id) : null;
              const rng = mDef && mDef.min !== mDef.max ? ` <span style="font-size:10px;color:#d6b26a;">[${mDef.min}〜${mDef.max}]</span>` : '';
              return `<div class="affix-line unique-locked"><span class="tier-badge unique-lock">${esc(tr('🔒固有', '🔒UNIQ'))}</span><span>${hl(NS.formatUniqueMod(um, item.uniqueId))}${rng}</span></div>`;
            })
            .join('') +
          `<div style="font-size:10px;color:#fcd34d;margin-top:3px;">${esc(tr('※ 残り {0} 枠はパッチターミナルで自由にクラフト可能', '* Remaining {0} slot(s) can be freely crafted at the Patch Terminal', [NS.getMaxNormalAffixCount(item)]))}</div>` +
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
          swapDpsHtml = `<div style="margin:4px 0;padding:3px 7px;border-radius:5px;font-size:11px;font-weight:900;color:${col};background:${bg};border:1px solid ${bd};">${esc(tr('装備時 総合実効DPS {0}{1}% ({2}{3}/秒)', 'If Equipped: Total DPS {0}{1}% ({2}{3}/s)', [sign, pct.toFixed(1), diff >= 0 ? '+' : '', Math.round(diff).toLocaleString()]))}</div>`;
        }
      } catch {
        // ignore
      }
    }

    return (
      `<div class="tip-title" style="${item.isUnique ? 'color:#fef08a;' : ''}">${item.locked ? '🔒 ' : ''}${esc(eg.getEquipmentDisplayName(item))}${item.isUnique ? ` <span class="unique-pill">${esc(eg.getUniqueBadgeLabel(item))}</span>` : ''}</div>` +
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
      `<div style="font-size:10.5px;color:#8aa5c9;">${esc(tr('売却価格: ${0}', 'Sell Value: ${0}', [sellPrice.toLocaleString()]))}</div>`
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
        e.facilitySubFilter.textContent = f?.enabled
          ? tr('ON ({0}件)', 'ON ({0})', [activeCnt])
          : tr('OFF ({0}件)', 'OFF ({0})', [activeCnt]);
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
      e.facilitySubMilestone.textContent = tr('達成 {0}/17', 'DONE {0}/17', [doneCount]);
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
      e.facilitySubKeys.textContent = tr('所持 {0} / 挿入 {1}', 'OWNED {0} / SET {1}', [eg.keys.length, insertedList.length]);
    } else if (e.btnOpenKeyModal) {
      e.btnOpenKeyModal.textContent = tr('キー管理 ({0})', 'Keys ({0})', [eg.keys.length]);
    }
    if (e.btnEjectKey) e.btnEjectKey.classList.toggle('hidden', insertedList.length === 0);
    if (e.keySlotBar) e.keySlotBar.classList.toggle('has-key', insertedList.length > 0);

    if (insertedList.length > 0) {
      if (e.keySlotTitle) {
        e.keySlotTitle.textContent = tr('挿入中キー: {0}件（ミッションごとに個別設定可）', 'Inserted Keys: {0} (Set individually per mission)', [insertedList.length]);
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
      if (e.keySlotTitle) e.keySlotTitle.textContent = tr('挿入中キー: なし（通常）', 'Inserted Keys: None (Normal)');
      if (e.keySlotMods) {
        e.keySlotMods.innerHTML = `<span style="color:#8aa5c9;">${esc(tr('各ミッションの「+キー」またはキー管理から挿入', 'Insert via "+Key" on any mission or Key Management'))}</span>`;
      }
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
    if (this.keyFilterRank && this.keyFilterRank !== 'all') {
      if (this.keyFilterRank === 'uber') {
        list = list.filter((k) => Boolean(k.isUber));
      } else if (this.keyFilterRank === '14plus') {
        list = list.filter((k) => !k.isUber && Number(k.rank) >= 14);
      } else {
        const reqRank = Number(this.keyFilterRank);
        if (Number.isFinite(reqRank)) {
          list = list.filter((k) => !k.isUber && Number(k.rank) === reqRank);
        }
      }
    }
    if (this.keyFilterMod && this.keyFilterMod !== 'all') {
      if (this.keyFilterMod === 'has_mods') {
        list = list.filter((k) => Array.isArray(k.mods) && k.mods.length > 0);
      } else if (this.keyFilterMod === 'no_mods') {
        list = list.filter((k) => !Array.isArray(k.mods) || k.mods.length === 0);
      } else if (this.keyFilterMod.startsWith('up:')) {
        const upId = this.keyFilterMod.slice(3);
        list = list.filter((k) => Array.isArray(k.mods) && k.mods.some((p) => p?.upside?.id === upId));
      } else if (this.keyFilterMod.startsWith('down:')) {
        const downId = this.keyFilterMod.slice(5);
        list = list.filter((k) => Array.isArray(k.mods) && k.mods.some((p) => p?.downside?.id === downId));
      }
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
        this.keyFilterMission > 0
          ? tr('M{0} のキーを外す', 'Eject M{0} Key', [this.keyFilterMission])
          : tr('全ミッションのキーを外す', 'Eject All Keys');
    }

    if (list.length === 0) {
      listEl.innerHTML = `<div class="st-empty-note" style="grid-column:1/-1;">${esc(tr('該当するキーがありません。', 'No matching keys found.'))}</div>`;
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
          ? `<div style="font-size:10px;color:#e9d5ff;line-height:1.4;">${tr('★ 通常キー別枠・UBERボス直行（消費後、同種キー自動再挿入）<br>最終ボス級HP統一・超強化デバフ・ユニーク確定ドロップ', '★ Separate Slot • Direct UBER Boss (Auto-re-inserts spare)<br>Final Boss HP • Enhanced Debuffs • Guaranteed Unique Drop')}</div>`
          : modCnt > 0
            ? k.mods
                .map(
                  (p) =>
                    `<div style="font-size:10px;line-height:1.35;"><span class="key-mod-down">▼ ${hl(NS.formatKeyDownside(p.downside))}</span> / <span class="key-mod-up">▲ ${hl(NS.formatKeyUpside(p.upside))}</span></div>`
                )
                .join('')
            : `<div style="font-size:10px;color:#8aa5c9;">${esc(tr('追加補正なし', 'No additional modifiers'))}</div>`;
        return `
          <div class="equip-inv-card ${isIns ? 'equipped' : ''} ${isUber ? 'uber-key-card' : ''}" data-tip-html="${escAttr(tipHtml)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="color:${isUber ? '#fef08a' : '#f3e8ff'};font-size:12.5px;">${isUber ? '★ ' : '🔑 '}${esc(getMissionName(k.missionId))}</strong>
              <span class="key-rank-pill ${isUber ? 'uber' : ''}">${isUber ? '★ UBER' : `Rank ${NS.toRoman(k.rank)}`}</span>
            </div>
            <div style="font-size:10px;color:${isUber ? '#fca5a5' : '#93c5fd'};">${esc(tr('敵ライフ x{0} ・ 攻撃 x{1} ・ 報酬 x{2}', 'Enemy Life x{0} • DMG x{1} • Reward x{2}', [sc.hpMult.toFixed(1), sc.damageMult.toFixed(1), sc.rewardMult.toFixed(1)]))}</div>
            <div class="equip-card-affixes">${modsPreview}</div>
            <div style="display:flex;gap:6px;margin-top:auto;">
              <button type="button" class="st-btn ${isIns ? '' : 'primary'}" data-insert-key="${k.uid}" data-key-mission="${k.missionId}" style="flex:1;">
                ${isIns ? esc(tr('挿入中（外す）', 'Inserted (Eject)')) : esc(tr('M{0}へ挿入', 'Insert into M{0}', [k.missionId]))}
              </button>
              <button type="button" class="st-btn primary" data-launch-key="${k.uid}">${esc(tr('出撃', 'Sortie'))}</button>
              <button type="button" class="st-btn danger" data-delete-key="${k.uid}" title="${escAttr(tr('破棄', 'Discard'))}">×</button>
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
          if (this.endgame.hasOnboardingGuide('missionKey')) {
            this.endgame.setOnboardingGuide('missionKey', false);
          }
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
        if (key && this.endgame.hasOnboardingGuide('missionKey')) {
          this.endgame.setOnboardingGuide('missionKey', false);
        }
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

    if (typeof this.onGarageRendered === 'function') {
      this.onGarageRendered();
    }
  }

  // ==========================================================
  // 17段階マイルストーン（コンパクト表示＋ホバー詳細）
  // ==========================================================
  renderMilestoneModal() {
    const eg = this.endgame;
    const b = eg.getMilestoneBonuses();
    if (this.el.milestoneSummaryBox) {
      const capTxt = b.enhanceCap === 0 ? tr('未解放', 'Locked') : b.enhanceCap === Infinity ? tr('無制限', 'Unlimited') : `+${b.enhanceCap}`;
      const patchTxt = b.patchTerminalUnlocked
        ? tr('解放済 (+{0}%)', 'Unlocked (+{0}%)', [b.patchDropPct])
        : tr('未解放 (Rank III)', 'Locked (Rank III)');
      this.el.milestoneSummaryBox.innerHTML = tr(
        `★ SG Pt: <b>${eg.stargazerPoints}</b>  ／  強化上限: <b>${esc(capTxt)}</b>  ／  ロードアウト: <b>${b.loadoutSlots}枠</b>  ／  ` +
        `パッチ: <b>${esc(patchTxt)}</b>  ／  装備率+${b.equipDropPct}% ・ MOD率+${b.modDropPct}%`,
        `★ SG Pt: <b>${eg.stargazerPoints}</b>  |  Enhance Cap: <b>${esc(capTxt)}</b>  |  Loadouts: <b>${b.loadoutSlots}</b>  |  ` +
        `Patches: <b>${esc(patchTxt)}</b>  |  Equip Drop +${b.equipDropPct}% • MOD Drop +${b.modDropPct}%`
      );
    }
    if (!this.el.milestoneList) return;
    this.el.milestoneList.innerHTML = NS.MILESTONE_DEFS.map((def) => {
      const set = eg.getRankClearedSet(def.stage);
      const done = eg.isMilestoneCompleted(def.stage);
      const label = def.stage === 0 ? 'NORMAL' : `Rank ${NS.toRoman(def.stage)}`;
      const titleLoc = getMilestoneField(def.stage, 'title', def.title);
      const rewardLoc = getMilestoneField(def.stage, 'rewardSummary', def.rewardSummary);
      const unlocksLoc = getMilestoneField(def.stage, 'unlocks', null);
      const chips = Array.from({ length: 11 }, (_, idx) => {
        const m = idx + 1;
        return `<span class="ms-chip ${set.has(m) ? 'done' : ''}">M${m}</span>`;
      }).join('');
      const unlocksHtml =
        Array.isArray(unlocksLoc) && unlocksLoc.length > 0
          ? unlocksLoc.map((u) => `<div>• ${esc(u)}</div>`).join('')
          : `<div>${esc(rewardLoc)}</div>`;
      const tipHtml =
        `<div class="tip-title">${esc(titleLoc)}</div>` +
        `<div class="tip-sub">${esc(tr('達成: {0} / 11 ミッション', 'Progress: {0} / 11 Missions', [set.size]))}</div>` +
        `<div class="tip-sep"></div>` +
        unlocksHtml;
      return `
        <div class="milestone-row ${done ? 'completed' : ''}" data-tip-html="${escAttr(tipHtml)}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="key-rank-pill" style="${done ? 'border-color:#34d399;color:#6ee7b7;' : ''}">${label}</span>
              <span style="font-size:11.5px;color:#cfe4ff;">${esc(rewardLoc)}</span>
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
      e.shopMoneyText.innerHTML =
        `${esc(tr('所持金:', 'Gold:'))} <b style="color:#ffe066;">$${prog.money.toLocaleString()}</b> &nbsp;／&nbsp; ` +
        `<span style="color:#e879f9;">❖ ${esc(tr('データシャード:', 'Data Shards:'))} <b>${shards.toLocaleString()}</b></span>`;
    }

    if (e.shopNotifyBanner) {
      if (eg.shopNotifications.length > 0) {
        e.shopNotifyBanner.classList.remove('hidden');
        e.shopNotifyBanner.innerHTML = eg.shopNotifications
          .map((msg) => `<div>${esc(NS.i18n ? NS.i18n.trPhrase(msg) : msg)}</div>`)
          .join('');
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
        e.btnShopTabEnhance.textContent = tr('武器強化 ({0})', 'Enhance ({0})', [cap === Infinity ? '∞' : tr('最大+{0}', 'Max +{0}', [cap])]);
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
      const nameLoc = getWeaponOrFrameField(item.id, 'name', item.name);
      const catLoc = getWeaponOrFrameField(item.id, 'categoryLabel', item.categoryLabel);
      const dmgLoc = getWeaponOrFrameField(item.id, 'damageTypeLabel', item.damageTypeLabel);
      const descLoc = getWeaponOrFrameField(item.id, 'desc', item.desc);
      const perSec = tr('/秒', '/s');
      const tipHtml =
        `<div class="tip-title">${esc(nameLoc)}</div>` +
        `<div class="tip-sub">${esc(catLoc)} / ${esc(dmgLoc)}</div>` +
        `<div class="tip-desc-box">${esc(descLoc)}</div>` +
        statsHtml;
      return `
        <div class="equip-card ${owned ? 'owned' : ''}" data-tip-html="${escAttr(tipHtml)}" style="align-items:flex-start;">
          <div class="equip-info" style="flex:1;min-width:0;">
            <div class="equip-title-row" style="margin:0 0 4px 0;">
              <strong>${esc(nameLoc)}</strong>
              <span class="equip-type-pill">${esc(catLoc)}</span>
              <span class="equip-type-pill dmg">${esc(dmgLoc)}</span>
            </div>
            <div style="font-size:11px;color:#b8d2f0;line-height:1.45;margin-bottom:4px;">${esc(descLoc)}</div>
            <div style="font-size:10.5px;color:#8fb0d8;">
              ${esc(tr('基礎攻撃力:', 'Base Attack:'))} <b style="color:#ffe066;">${item.damage}${item.isHeatWeapon ? esc(perSec) : ''}</b>
              ／ ${esc(tr('ベースクリ率:', 'Base Crit:'))} <b style="color:#fde047;">${item.isHeatWeapon ? '0%' : `${item.critChance ?? 6}%`}</b>
              ${
                item.magazineSize
                  ? ` ／ ${esc(tr('マガジン:', 'Mag:'))} <b>${item.magazineSize}${esc(tr('発', ' rds'))}</b> ／ ${esc(tr('リロード:', 'Reload:'))} <b>${item.reloadTime}${esc(tr('秒', 's'))}</b>`
                  : ` ／ ${esc(tr('消費エネルギー:', 'Energy Cost:'))} <b>${item.isHeatWeapon ? item.energyCostPerSec + esc(perSec) : item.energyCost}</b>`
              }
            </div>
          </div>
          <button type="button" class="st-btn ${owned ? '' : 'primary'}" data-buy-equip="${item.id}" ${owned || !canBuy ? 'disabled' : ''}>
            ${owned ? esc(tr('所持済', 'Owned')) : `$${item.price}`}
          </button>
        </div>
      `;
    };
    const shopMainItems = NS.MAIN_WEAPON_LIST.filter((w) => w.price > 0);
    const shopSubItems = NS.EQUIPMENT_LIST.filter((w) => w.price > 0);
    container.innerHTML =
      `<div class="garage-section-label">${esc(tr('MAIN WEAPONS // 武器1', 'MAIN WEAPONS // WEAPON 1'))}</div>` +
      shopMainItems.map(renderCard).join('') +
      `<div class="garage-section-label">${esc(tr('SUB WEAPONS // 武器2（自動発射）', 'AUTO GUNS // WEAPON 2 (AUTO-FIRE)'))}</div>` +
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
    const capLabel =
      maxCap === Infinity
        ? tr('上限なし（+6〜無制限）', 'No Cap (+6 and beyond unlimited)')
        : tr('最大強化: +{0}', 'Max Enhance: +{0}', [maxCap]);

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
          <strong style="color:#ffe066;">${esc(capLabel)}</strong>
          <span style="color:#6ee7b7;font-weight:800;">${esc(tr('※ 強化失敗しても武器の消滅・強化値低下はありません', '* Failed enhancement never destroys the weapon or lowers its level'))}</span>
        </div>
        <div style="color:#9eb8da;font-size:11px;">
          ${esc(tr('強化+1ごとにベース攻撃力が15%ずつ上昇。', 'Each +1 enhancement grants 15% More Base Attack Power (compounding).'))}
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
        const eqSlotLabel =
          eqSlot === 'weapon1'
            ? tr('武器1装備中', 'Weapon 1')
            : eqSlot === 'weapon2'
              ? tr('武器2装備中', 'Weapon 2')
              : tr('装備中', 'Equipped');
        const rateColor = rate >= 60 ? '#6ee7b7' : rate >= 20 ? '#ffe066' : '#ff7b89';
        const rateGlow = rate >= 60 ? 'rgba(110, 231, 183, 0.28)' : rate >= 20 ? 'rgba(255, 224, 102, 0.3)' : 'rgba(255, 123, 137, 0.32)';

        return `
          <div class="equip-card ${eqSlot ? 'equipped' : ''}" data-tip-item-uid="${escAttr(item.uid)}">
            <div class="equip-info" style="flex:1;min-width:0;">
              <div class="equip-title-row" style="margin:0 0 3px 0;">
                <strong>${esc(eg.getEquipmentDisplayName(item))}</strong>
                ${eqSlot ? `<span class="equip-type-pill">${esc(eqSlotLabel)}</span>` : ''}
                <span style="font-size:11.5px;color:#9ec5ea;">${esc(tr('攻撃', 'ATK'))} ${specNow ? specNow.damage.toFixed(1) : '0'} → <b style="color:#ffe066;">${nextBaseDmg.toFixed(1)}</b></span>
              </div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;font-size:10px;color:#9eb8da;">
                ${(item.affixes || []).map((a) => `<span>[T${a.tier ?? 5}]${esc(NS.formatEquipAffix(a))}</span>`).join(' / ') || `<span>${esc(tr('補正なし', 'No affixes'))}</span>`}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">
              ${
                !atCap
                  ? `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:68px;padding:4px 10px;border:1.5px solid ${rateColor};background:rgba(8,14,26,0.92);box-shadow:0 0 12px ${rateGlow};line-height:1.1;">
                       <span style="font-size:9.5px;font-weight:800;letter-spacing:0.08em;color:#cbd5e1;">${esc(tr('成功率', 'RATE'))}</span>
                       <span style="font-size:18px;font-weight:900;color:${rateColor};">${rate}%</span>
                     </div>`
                  : ''
              }
              <button type="button" class="st-btn ${atCap ? '' : 'primary'}" data-enhance-uid="${item.uid}" ${atCap || !canAfford ? 'disabled' : ''}>
                ${atCap ? esc(tr('上限 +{0}', 'Cap +{0}', [maxCap])) : `+${nextLv} ($${cost.toLocaleString()})`}
              </button>
            </div>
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
          this.showToast(
            tr('強化成功：{0}', 'Enhancement Succeeded: {0}', [eg.getEquipmentDisplayName(res.item)]),
            'success'
          );
        } else {
          this.effects.playUiError();
          this.showToast(
            tr('強化失敗（成功率 {0}%）', 'Enhancement Failed ({0}% chance)', [res.ratePct]),
            'error'
          );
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
          <strong style="color:#e9d5ff;">${esc(tr('MOD販売（ランダム形状6種）', 'MOD Shop (6 Random Polyomino Shapes)'))}</strong>
          <div style="font-size:10.5px;color:#a7b8d8;">${esc(tr('出撃すると品揃え・リロール費用が自動リセット（手動リロール毎にコスト+30%）。', 'Stock and reroll cost reset automatically on sortie (+30% cost per manual reroll).'))}</div>
        </div>
        <button type="button" class="st-btn primary" id="btn-mod-shop-reroll" ${canReroll ? '' : 'disabled'}>
          ${esc(tr('リロール (${0})', 'Reroll (${0})', [rerollCost.toLocaleString()]))}
        </button>
      </div>
    `;

    const gridHtml = stock
      .map((offer) => {
        const def = NS.MOD_CATALOG[offer.typeId];
        if (!def) return '';
        const fakeInst = { typeId: offer.typeId, cellCount: offer.cellCount, shape: offer.shape };
        const dispName = NS.getModDisplayName ? NS.getModDisplayName(fakeInst) : getModField(offer.typeId, 'name', def.name);
        const effText = NS.getModEffectSummary(fakeInst);
        const canBuy = !offer.sold && prog.money >= offer.price;
        const modFlavor =
          typeof NS.getModFlavor === 'function'
            ? NS.getModFlavor(offer.typeId)
            : NS.MOD_FLAVORS && NS.MOD_FLAVORS[offer.typeId]
              ? NS.MOD_FLAVORS[offer.typeId]
              : '';
        const tipHtml =
          `<div class="tip-title" style="color:${def.color};">${esc(dispName)}</div>` +
          `<div>${hl(effText)}</div>` +
          (modFlavor ? `<div style="font-size:10px;color:#8aa8cc;font-style:italic;margin-top:5px;">${esc(modFlavor)}</div>` : '');
        return `
          <div class="equip-inv-card" style="${offer.sold ? 'opacity:0.45;' : ''}" data-tip-html="${escAttr(tipHtml)}">
            <div class="mod-inv-top">
              ${this.buildModShapePreviewHtml(offer.shape, def.color)}
              <div class="mod-inv-info">
                <span class="mod-inv-name" style="color:${def.color};">${esc(dispName)}</span>
              </div>
            </div>
            <div class="mod-inv-desc">${hl(effText)}</div>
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
          const dispName = NS.getModDisplayName
            ? NS.getModDisplayName(res.mod)
            : getModField(res.mod.typeId, 'name', NS.MOD_CATALOG[res.mod.typeId]?.name || res.mod.typeId);
          this.effects.unlockAudio();
          this.showToast(tr('購入: {0}', 'Purchased: {0}', [dispName]), 'success');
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
          const eqBaseRaw = eqItem ? this.endgame.getBaseCatalogItem(eqItem.baseId)?.name || '' : '';
          const hay = `${NS.getModDisplayName(m)} ${def ? def.name : ''} ${def ? def.en : ''} ${def ? def.summary || '' : ''} ${NS.getModEffectSummary(m)} ${m.cellCount}マス ${m.cellCount} cells ${eqName} ${eqBaseRaw}`.toLowerCase();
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
          <strong style="color:#f0abfc;">${esc(tr('⚡ イレギュラーMOD生成（データシャード消費）', '⚡ Irregular MOD Conversion (Costs Data Shards)'))}</strong>
          <span style="color:#e879f9;font-weight:900;">${esc(tr('所持 ❖ データシャード: {0}', 'Owned ❖ Data Shards: {0}', [shards.toLocaleString()]))}</span>
        </div>
        <div style="color:#d8b4fe;font-size:10.5px;line-height:1.45;">
          ${tr(
            'MODをイレギュラー化すると、<b>既存効果が 1.1倍〜1.3倍 に強化</b>され、同時に全MODの強化項目からランダムに選ばれた1項目が <b>0.5倍〜0.8倍 で効果逆転（上昇↔低下）</b>した状態で追加されます。<br>イレギュラーMODは名前に「イレギュラー・」が付き、<b>自動売却の対象外</b>になります（MOD売却時にゴールドと同時にデータシャードを獲得できます）。',
            'Converting a MOD to Irregular <b>boosts its existing effects by 1.1x–1.3x</b>, while adding 1 random stat from the MOD pool <b>inverted (More ↔ Less) at 0.5x–0.8x</b>.<br>Irregular MODs are prefixed with "Irregular" and are <b>immune to auto-sell</b> (selling MODs grants Data Shards alongside Gold).'
          )}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <input type="text" id="shop-irr-search" class="mod-search-input" value="${escAttr(searchQuery)}" placeholder="${escAttr(tr('MOD名・効果・装備武器名で検索...', 'Search MOD name, effect, or equipped weapon...'))}" style="flex:1;min-width:170px;max-width:280px;padding:4px 9px;font-size:11.5px;" />
          <button type="button" class="st-btn ${filterMode === 'normal' ? 'primary' : ''}" data-irr-filter="normal" style="padding:3px 9px;font-size:11px;">${esc(tr('通常MOD ({0})', 'Normal MODs ({0})', [normalCnt]))}</button>
          <button type="button" class="st-btn ${filterMode === 'irregular' ? 'primary' : ''}" data-irr-filter="irregular" style="padding:3px 9px;font-size:11px;">${esc(tr('イレギュラーMOD ({0})', 'Irregular MODs ({0})', [irrCnt]))}</button>
          <button type="button" class="st-btn ${filterMode === 'equipped' ? 'primary' : ''}" data-irr-filter="equipped" style="padding:3px 9px;font-size:11px;">${esc(tr('装備中のMOD ({0})', 'Installed MODs ({0})', [eqCnt]))}</button>
          <button type="button" class="st-btn ${filterMode === 'all' ? 'primary' : ''}" data-irr-filter="all" style="padding:3px 9px;font-size:11px;">${esc(tr('すべてのMOD ({0})', 'All MODs ({0})', [allMods.length]))}</button>
        </div>
      </div>
    `;

    let previewHtml = '';
    if (selectedMod && selDef) {
      const dispName = NS.getModDisplayName(selectedMod);
      const effText = NS.getModEffectSummary(selectedMod);
      const eqWId = mm.findEquippedWeaponOf(selectedMod.uid);
      const eqItem = eqWId ? this.endgame.getEquipmentByUid(eqWId) : null;
      const eqLabel = eqItem
        ? tr('装着中: {0}', 'Installed: {0}', [this.endgame.getEquipmentDisplayName(eqItem)])
        : tr('未装着', 'Uninstalled');
      previewHtml = `
        <div style="padding:10px 12px;border-radius:8px;background:rgba(16,10,32,0.95);border:1px solid ${selectedMod.irregular ? '#d946ef' : '#6366f1'};display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:220px;">
            ${this.buildModShapePreviewHtml(selectedMod.shape, selectedMod.irregular ? '#e879f9' : selDef.color)}
            <div style="display:flex;flex-direction:column;gap:3px;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="color:${selectedMod.irregular ? '#f0abfc' : selDef.color};font-size:13px;">${esc(dispName)}</strong>
                ${selectedMod.irregular ? `<span class="irregular-badge">${esc(tr('⚡ イレギュラー', '⚡ Irregular'))}</span>` : ''}
                <span style="font-size:10px;color:#93b4d8;">(${esc(eqLabel)})</span>
              </div>
              <div style="font-size:11px;color:#d6e6fa;">${hl(effText)}</div>
              ${
                selectedMod.irregular
                  ? `<div style="font-size:10.5px;color:#f5d0fe;">${esc(tr('現在: 強化 x{0} ／ 逆転 x{1}', 'Current: Boost x{0} / Invert x{1}', [selectedMod.irregular.boostMult.toFixed(2), selectedMod.irregular.invertMult.toFixed(2)]))}</div>`
                  : `<div style="font-size:10.5px;color:#a5b4fc;">${tr('→ 既存効果 <b>1.1x〜1.3x 強化</b> ＋ ランダム1項目 <b>0.5x〜0.8x 逆転追加</b>', '→ Boosts existing effect <b>1.1x–1.3x</b> + adds 1 random stat <b>inverted 0.5x–0.8x</b>')}</div>`
              }
            </div>
          </div>
          <button type="button" class="st-btn ${canExec ? 'primary' : ''}" id="btn-exec-irregularize" ${canExec ? '' : 'disabled'} style="min-width:170px;${canExec ? 'border-color:#e879f9;background:linear-gradient(135deg,#9333ea,#d946ef);color:#fff;' : ''}">
            ${
              selectedMod.irregular
                ? esc(tr('⚡ 再イレギュラー化 (❖ {0})', '⚡ Re-roll Irregular (❖ {0})', [selCost]))
                : esc(tr('⚡ イレギュラー化 (❖ {0})', '⚡ Convert to Irregular (❖ {0})', [selCost]))
            }
          </button>
        </div>
      `;
    } else {
      previewHtml = `<div style="padding:8px 12px;border-radius:8px;background:rgba(12,18,32,0.8);border:1px dashed #3b4b75;font-size:11px;color:#9eb8da;">${esc(tr('下の所持MOD一覧から、イレギュラー化したいMODを選択してください。', 'Select a MOD from your inventory below to convert it into an Irregular MOD.'))}</div>`;
    }

    const buildCardsHtml = (list) =>
      list.length === 0
        ? `<div class="st-empty-note" style="grid-column:1/-1;">${esc(tr('該当するMODがありません。', 'No matching MODs found.'))}</div>`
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
                        ${mod.irregular ? `<span class="irregular-badge">${esc(tr('⚡ イレギュラー', '⚡ Irregular'))}</span>` : ''}
                        <span class="mod-size-pill" style="border-color:#c084fc;color:#e9d5ff;">❖ ${cost}</span>
                        ${isEq ? `<span class="mod-size-pill" style="border-color:#38d9ff;color:#8cfaff;">${esc(tr('装着中', 'Installed'))}</span>` : ''}
                      </div>
                    </div>
                  </div>
                  <div class="mod-inv-desc">${hl(effText)}</div>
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
      const invSummary = (() => {
        if (!NS.i18n || NS.i18n.isJa()) return res.invertedLabel;
        const irr = res.mod?.irregular;
        if (irr && irr.invertedKey) {
          const lbl = NS.i18n.getModEffectLabel(irr.invertedKey, irr.invertedKey);
          const mag = Math.abs(Number(irr.invertedVal) || 0);
          const isCost = irr.invertedKey === 'energyCostLessPct' || irr.invertedKey === 'heatEnergyCostLessPct';
          return isCost ? `${mag}% More ${lbl}` : `${mag}% Less ${lbl}`;
        }
        return res.invertedLabel;
      })();
      this.showToast(
        tr('⚡ イレギュラー化完了：{0}（既存 x{1} / {2}）', '⚡ Converted to Irregular: {0} (Boost x{1} / {2})', [NS.getModDisplayName(res.mod), res.boostMult.toFixed(2), invSummary]),
        'success'
      );
      this.renderShopModal();
      this.onDataChanged();
    });
  }

  // ==========================================================
  // 5スロットガレージ（スッキリ最小文字数＋ホバー詳細チップ）
  // ==========================================================
  _buildEquipSearchHaystack(item) {
    const eg = this.endgame;
    const baseSpec = eg.getBaseCatalogItem(item.baseId);
    const uDef = item.isUnique && NS.getUniqueDef ? NS.getUniqueDef(item) : null;
    const nameDisp = eg.getEquipmentDisplayName(item);
    const nameRaw = uDef ? `${uDef.name || ''} ${uDef.categoryLabel || ''}` : `${baseSpec?.name || ''} ${baseSpec?.shortName || ''} ${baseSpec?.en || ''}`;
    const nameEn = uDef
      ? `${getUniqueField(uDef.id, 'name', '')} ${getUniqueField(uDef.id, 'categoryLabel', '')}`
      : `${getWeaponOrFrameField(item.baseId, 'name', '')} ${getWeaponOrFrameField(item.baseId, 'shortName', '')}`;
    const affixDisp = (item.affixes || []).map((a) => NS.formatEquipAffix(a)).join(' ');
    const affixRaw = (item.affixes || [])
      .map((a) => {
        const def = NS.EQUIP_AFFIX_MAP?.[a.id];
        return def ? `${def.label || ''} ${typeof def.fmt === 'function' ? def.fmt(a.value) : ''}` : a.id;
      })
      .join(' ');
    const uniqDisp =
      item.isUnique && Array.isArray(item.uniqueMods)
        ? item.uniqueMods.map((um) => NS.formatUniqueMod(um, item.uniqueId)).join(' ')
        : '';
    const uniqRaw =
      item.isUnique && uDef && Array.isArray(item.uniqueMods)
        ? item.uniqueMods
            .map((um) => {
              const md = (uDef.uniqueModDefs || []).find((d) => d.id === um.id);
              return md && typeof md.fmt === 'function' ? md.fmt(um.value) : '';
            })
            .join(' ')
        : '';
    const slotJa = NS.EQUIP_SLOTS?.find((s) => s.id === item.slot)?.label || item.slot;
    const slotLoc = getSlotLabel(item.slot, slotJa);
    const rankTxt = item.rank > 0 ? `rank ${item.rank} ${NS.toRoman(item.rank)}` : 'rank 0';
    return `${nameDisp} ${nameRaw} ${nameEn} ${item.baseId || ''} ${item.slot || ''} ${slotJa} ${slotLoc} ${rankTxt} ${uniqDisp} ${uniqRaw} ${affixDisp} ${affixRaw}`.toLowerCase();
  }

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
        const hay = this._buildEquipSearchHaystack(item);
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
      return `<div style="font-size:10.5px;color:#6c84a8;">${esc(tr('補正なし', 'No affixes'))}</div>`;
    }
    return affixes
      .map((a) => {
        const def = NS.EQUIP_AFFIX_MAP[a.id];
        const isLocal = Boolean(def?.isLocal);
        const t = typeof a.tier === 'number' ? a.tier : 5;
        let rngHtml = '';
        if (showRange && def && Array.isArray(def.tiers)) {
          const tInfo = def.tiers.find((x) => x.tier === t);
          if (tInfo) {
            rngHtml = ` <span style="font-size:10px;color:#7d98bc;">[${tInfo.min}〜${tInfo.max}${esc(fmtAffixUnit(def.unit || ''))}]</span>`;
          }
        }
        return `<div class="affix-line ${isLocal ? 'local' : ''}"><span class="tier-badge t${t}">T${t}</span><span>${hl(NS.formatEquipAffix(a))}${rngHtml}</span></div>`;
      })
      .join('');
  }

  _buildCardAffixesHtml(affixes) {
    if (!Array.isArray(affixes) || affixes.length === 0) {
      return `<div class="equip-card-affixes" style="color:#6c84a8;">${esc(tr('補正なし', 'No affixes'))}</div>`;
    }
    return `<div class="equip-card-affixes">${affixes
      .map((a) => {
        const def = NS.EQUIP_AFFIX_MAP[a.id];
        const isLocal = Boolean(def?.isLocal);
        const t = typeof a.tier === 'number' ? a.tier : 5;
        return `<div class="equip-card-affix-line ${isLocal ? 'local' : ''}"><span class="tier-badge t${t}" style="margin-right:4px;">T${t}</span>${hl(NS.formatEquipAffix(a))}</div>`;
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

    const perSecUnit = tr('/秒', '/s');
    const secUnit = tr('秒', 's');

    const liveHtml = `
      <div class="garage-live-cell"><span class="garage-live-k">${esc(tr('総合実効DPS (対ボス)', 'Total Effective DPS (vs Boss)'))}</span><span class="garage-live-v" style="color:#ffe066;">${Math.round(totalEffDps).toLocaleString()}</span></div>
      <div class="garage-live-cell"><span class="garage-live-k">${esc(tr('武器1 / 武器2 DPS', 'Weapon 1 / 2 DPS'))}</span><span class="garage-live-v" style="color:#6ef7ff;font-size:12.5px;">${w1Spec ? Math.round(w1EffDps).toLocaleString() : '—'} / ${w2Spec ? Math.round(w2EffDps).toLocaleString() : '—'}</span></div>
      <div class="garage-live-cell"><span class="garage-live-k">${esc(tr('最大ライフ', 'Max Life'))}</span><span class="garage-live-v" style="color:#6ee7b7;">${maxHp}</span></div>
      <div class="garage-live-cell"><span class="garage-live-k">${esc(tr('軽減 / 防御', 'DR / Guard'))}</span><span class="garage-live-v" style="color:#c4b5fd;">${effDr}% / ${effGuard}%</span></div>
    `;

    const row = (k, v) => `<div class="garage-stat-row"><span>${esc(k)}</span><b>${v}</b></div>`;
    const attrs = s?.attributes || { calc: 0, drive: 0, circ: 0 };
    const traumaEff = Math.round(50 * evalB(1, s?.traumaEffect, 0.2));
    const magnetEff = Math.round(50 * evalB(1, s?.magnetEffect, 0.2));
    const afterPct = (5 * evalB(1, s?.aftershockDamage, 0.1)).toFixed(1);

    const w1CatLbl = w1Item ? getWeaponOrFrameField(w1Item.baseId, 'categoryLabel', w1Spec?.categoryLabel || '') : '';
    const w1DmgLbl = w1Item ? getWeaponOrFrameField(w1Item.baseId, 'damageTypeLabel', w1Spec?.damageTypeLabel || '') : '';
    const w2CatLbl = w2Item ? getWeaponOrFrameField(w2Item.baseId, 'categoryLabel', w2Spec?.categoryLabel || '') : '';
    const w2DmgLbl = w2Item ? getWeaponOrFrameField(w2Item.baseId, 'damageTypeLabel', w2Spec?.damageTypeLabel || '') : '';

    const w1Rows = w1Disp
      ? row(tr('装備中', 'Equipped'), `<span style="color:#ffe066;">${esc(eg.getEquipmentDisplayName(w1Item))}</span>`) +
        row(tr('タイプ', 'Type'), esc(`${w1CatLbl} / ${w1DmgLbl}`)) +
        row(tr('実効DPS / 体幹DPS', 'Effective DPS / Posture DPS'), `<span style="color:#fde047;">${w1EffDps.toFixed(1)}</span> / ${w1Disp.effPostureDps.toFixed(1)}`) +
        (buildDps?.weapon1Detail
          ? row(
              tr('ベースクリ率 / 実効クリ率 / 倍率', 'Base Crit / Eff. Crit / Mult'),
              `${(w1Disp.effBaseCritChance ?? 0).toFixed(1)}% / ${buildDps.weapon1Detail.critChancePct}% / x${buildDps.weapon1Detail.critMult.toFixed(2)}`
            )
          : '') +
        row(tr('単発ダメージ / 攻撃速度', 'Damage per Hit / Attack Speed'), `${w1Disp.effDamage.toFixed(1)}${esc(w1Disp.damageUnit)} / ${w1Disp.effAps.toFixed(2)} ${esc(w1Disp.apsSuffix)}`) +
        row(tr('射程 / 範囲', 'Range / Area'), `${esc(w1Disp.rangeText)} / ${esc(w1Disp.areaText)}`) +
        (w1Disp.effEnergy !== null ? row(tr('消費エネルギー', 'Energy Cost'), `${w1Disp.effEnergy.toFixed(1)}${esc(w1Disp.energyUnit)}`) : '') +
        row(tr('対ブレイク倍率', 'Break Multiplier'), tr('x{0} (汎用 x{1})', 'x{0} (General x{1})', [meleeBreakMult.toFixed(2), breakMult.toFixed(2)]))
      : row(tr('装備中', 'Equipped'), tr('なし', 'None'));

    const w2Rows = w2Disp
      ? row(tr('装備中', 'Equipped'), `<span style="color:#6ef7ff;">${esc(eg.getEquipmentDisplayName(w2Item))}</span>`) +
        row(tr('タイプ', 'Type'), esc(`${w2CatLbl} / ${w2DmgLbl}`)) +
        row(tr('実効DPS / 体幹DPS', 'Effective DPS / Posture DPS'), `<span style="color:#6ef7ff;">${w2EffDps.toFixed(1)}</span> / ${w2Disp.effPostureDps.toFixed(1)}`) +
        (buildDps?.weapon2Detail
          ? row(
              tr('ベースクリ率 / 実効クリ率 / 倍率', 'Base Crit / Eff. Crit / Mult'),
              `${(w2Disp.effBaseCritChance ?? 0).toFixed(1)}% / ${buildDps.weapon2Detail.critChancePct}% / x${buildDps.weapon2Detail.critMult.toFixed(2)}`
            )
          : '') +
        row(tr('単発ダメージ / 攻撃速度', 'Damage per Hit / Attack Speed'), `${w2Disp.effDamage.toFixed(1)} / ${w2Disp.effAps.toFixed(2)} ${esc(w2Disp.apsSuffix)}`) +
        (w2Disp.effMag ? row(tr('マガジン / リロード', 'Magazine / Reload'), `${w2Disp.effMag}${esc(tr('発', ' rds'))} / ${w2Disp.effReload.toFixed(2)}${esc(secUnit)}`) : '') +
        row(tr('射程 / 範囲', 'Range / Area'), `${esc(w2Disp.rangeText)} / ${esc(w2Disp.areaText)}`)
      : row(tr('装備中', 'Equipped'), s?.noGunAllowed ? `<span style="color:#ff8a65;">${esc(tr('機銃装備不可', 'Auto Gun Disabled'))}</span>` : tr('なし', 'None'));

    const modelRows = buildDps
      ? row(tr('総合実効DPS (対ボス軽減40%基準)', 'Total Effective DPS (vs Boss 40% DR)'), `<span style="color:#ffe066;">${buildDps.totalDps.toFixed(1)} ${esc(perSecUnit)}</span>`) +
        (buildDps.extraDps > 0.5 ? row(tr('派生・熱エリアDPS', 'Proc / Heat Area DPS'), `<span style="color:#fb923c;">+${buildDps.extraDps.toFixed(1)} ${esc(perSecUnit)}</span>`) : '') +
        (buildDps.aftershockInfo?.enabled
          ? row(
              tr('余波 (別枠・敵最大HP依存)', 'Aftershock (Separate • Scales w/ Enemy Max Life)'),
              `<span style="color:#fbbf24;">${esc(tr('基礎 {0}% → 対ボス実効 {1}%', 'Base {0}% → Boss Eff. {1}%', [buildDps.aftershockInfo.basePct.toFixed(1), buildDps.aftershockInfo.effPct.toFixed(1)]))}</span>`
            )
          : '') +
        row(
          tr('対ボス実効通り率 (腐食・貫通後)', 'Boss Damage Pass-Through (after Shred/Pen)'),
          tr('{0}% (最終軽減 {1}%)', '{0}% (Final Boss DR {1}%)', [Math.round(buildDps.enemyDmgMult * 100), buildDps.finalBossDrPct.toFixed(1)])
        ) +
        row(tr('総合体幹DPS', 'Total Posture DPS'), `${buildDps.postureDps.toFixed(1)} ${esc(perSecUnit)}`) +
        `<div style="margin-top:4px;font-size:10px;color:#93b4d8;line-height:1.45;">${esc(tr('想定維持バフ:', 'Assumed Active Buffs:'))} ${
          buildDps.assumptions.length > 0 ? esc(buildDps.assumptions.join(' / ')) : esc(tr('常時バフなし', 'No permanent buffs'))
        }${esc(tr('（余波は敵HP依存のため総合DPS除外）', ' (Aftershock excluded from Total DPS as it scales with enemy Life)'))}</div>`
      : '';

    const statsHtml = `
      ${modelRows ? `<div class="garage-stats-group"><div class="garage-stats-group-title">${esc(tr('REALISTIC DPS // 対ボス実効DPS・バフ稼働判定', 'REALISTIC DPS // BOSS EFFECTIVE DPS & ACTIVE BUFFS'))}</div>${modelRows}</div>` : ''}
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">${esc(tr('WEAPON 1 // メイン武装（全補正合算）', 'WEAPON 1 // MAIN WEAPON (ALL BONUSES)'))}</div>
        ${w1Rows}
      </div>
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">${esc(tr('WEAPON 2 // 機銃・自動発射（全補正合算）', 'WEAPON 2 // AUTO GUN (ALL BONUSES)'))}</div>
        ${w2Rows}
      </div>
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">${esc(tr('DEFENSE & MOBILITY // 耐久・回避・回復', 'DEFENSE & MOBILITY'))}</div>
        ${row(tr('最大ライフ / 自動回復', 'Max Life / Life Regen'), `<span style="color:#6ee7b7;">${maxHp}</span> / ${lifeRegenSec.toFixed(1)}${esc(perSecUnit)}`)}
        ${row(tr('最大エネルギー / 回復', 'Max Energy / Recovery'), s?.bloodMagic ? `<span style="color:#ff7b89;">${esc(tr('0 (血の代償)', '0 (Blood Price)'))}</span>` : `${maxEn} / ${enRegen.toFixed(1)}${esc(perSecUnit)}`)}
        ${row(tr('ダメージ軽減 (上限)', 'Damage Reduction (Cap)'), tr('+{0}% (上限 {1}%)', '+{0}% (Cap {1}%)', [effDr, drCap]))}
        ${s?.hitDmgReductionPct || s?.dotDmgReductionPct ? row(tr('ヒット / 継続ダメージ追加軽減', 'Extra Hit / DoT DR'), `+${s.hitDmgReductionPct || 0}% / +${s.dotDmgReductionPct || 0}%`) : ''}
        ${row(tr('防御率 / パリィ受付', 'Guard Rate / Parry Window'), `${s?.noNormalBlock ? esc(tr('防御不可', 'Cannot Guard')) : effGuard + '%'} / ${parryMs} ms`)}
        ${row(tr('回避クールダウン / 無敵時間', 'Dodge Cooldown / Invulnerability'), `${dodgeCd.toFixed(2)}${esc(secUnit)} / ${dodgeInvMs} ms`)}
        ${row(tr('移動速度', 'Move Speed'), `${moveSpd} px${esc(perSecUnit)}`)}
        ${row(tr('リペア', 'Repair'), tr('{0}回 ({1} 回復 / {2}%)', '{0} uses ({1} healed / {2}%)', [repairUses, repairHp, repairPct]))}
        ${row(tr('状態異常回避 / 閾値', 'Ailment Avoidance / Threshold'), `+${s?.ailmentAvoidChancePct || 0}% / +${s?.ailmentThresholdIncPct || 0}%`)}
      </div>
      <div class="garage-stats-group">
        <div class="garage-stats-group-title">${esc(tr('AILMENTS & ATTRIBUTES // 状態異常・3能力値', 'AILMENTS & ATTRIBUTES'))}</div>
        ${row(tr('外傷 (物理)', 'Trauma (Physical)'), tr('確率 {0}% / ライフ被ダメージ+{1}%', 'Chance {0}% / +{1}% Life Damage Taken', [5 + (s?.traumaChancePct || 0), traumaEff]))}
        ${row(tr('帯磁 (電磁)', 'Magnetized (EM)'), tr('確率 {0}% / 体幹被ダメージ+{1}%', 'Chance {0}% / +{1}% Posture Damage Taken', [5 + (s?.magnetChancePct || 0), magnetEff]))}
        ${row(tr('余波 (爆破)', 'Aftershock (Explosive)'), tr('確率 {0}% / 最大ライフ{1}%', 'Chance {0}% / {1}% Max Life', [5 + (s?.aftershockChancePct || 0), afterPct]))}
        ${row(tr('演算 / 駆動 / 循環', 'Calculation / Drive / Circulation'), `${attrs.calc} / ${attrs.drive} / ${attrs.circ}`)}
      </div>
    `;

    return { liveHtml, statsHtml };
  }

  _buildTierPipsHtml(affixes) {
    if (!Array.isArray(affixes) || affixes.length === 0) {
      return `<span style="font-size:10px;color:#6c84a8;">${esc(tr('補正なし', 'No affixes'))}</span>`;
    }
    return affixes
      .map((a) => {
        const t = typeof a.tier === 'number' ? a.tier : 5;
        return `<span class="tier-badge t${t}">T${t}</span>`;
      })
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
        { id: 'weapon1', title: isDualGun ? tr('武器1 [機銃]', 'Weapon 1 [Auto Gun]') : tr('武器1', 'Weapon 1'), icon: '⚔', full: false },
        { id: 'weapon2', title: noGunAllowed ? tr('武器2 (機銃不可)', 'Weapon 2 (No Gun)') : tr('武器2 (機銃)', 'Weapon 2 (Auto Gun)'), icon: '🔫', full: false },
        { id: 'wing', title: tr('翼', 'Wing'), icon: '🪽', full: false },
        { id: 'booster', title: tr('ブースター', 'Booster'), icon: '🚀', full: false },
        { id: 'core', title: tr('システムコア', 'System Core'), icon: '💠', full: true },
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
          const effDmgLbl = item && effSpec ? getWeaponOrFrameField(item.baseId, 'damageTypeLabel', effSpec.damageTypeLabel) : '';
          const wMod = item && isWeaponSlot ? this.modManager.computeWeaponModStats(item.uid) : null;
          const wDisp = effSpec && NS.computeWeaponDisplayStats ? NS.computeWeaponDisplayStats(effSpec, skStats, wMod) : null;
          const tipAttr = item ? `data-tip-item-uid="${escAttr(item.uid)}"` : '';
          const uniqueSummary =
            item?.isUnique && Array.isArray(item.uniqueMods)
              ? item.uniqueMods.map((um) => `🔒${NS.formatUniqueMod(um, item.uniqueId)}`).join(' / ')
              : '';
          const shortAffixes = uniqueSummary || (item?.affixes || [])
            .slice(0, 2)
            .map((a) => `T${typeof a.tier === 'number' ? a.tier : 5} ${NS.formatEquipAffix(a)}`)
            .join(' / ');
          const extraCnt = uniqueSummary ? affixCnt : Math.max(0, affixCnt - 2);

          return `
            <div class="paperdoll-slot ${sm.full ? 'full-row' : ''} ${tierCls} ${isSel ? 'active-slot' : ''}" data-select-slot="${sm.id}" ${tipAttr}>
              <div class="paperdoll-slot-kicker">
                <span>${sm.icon} ${esc(sm.title)}</span>
                <div style="display:flex;align-items:center;gap:4px;">
                  ${item?.isUnique ? `<span class="unique-pill">${esc(eg.getUniqueBadgeLabel(item))}</span>` : ''}
                  ${
                    item
                      ? `<button type="button" class="lock-toggle-btn ${item.locked ? 'is-locked' : ''}" data-toggle-lock-uid="${item.uid}" title="${escAttr(item.locked ? tr('ロック解除', 'Unlock') : tr('売却保護ロック', 'Lock (Sell Protection)'))}">${item.locked ? '🔒' : '🔓'}</button>`
                      : ''
                  }
                  ${isSel ? '<span style="color:#ffe066;">●</span>' : ''}
                </div>
              </div>
              <div class="paperdoll-slot-name">
                ${
                  noGunAllowed && sm.id === 'weapon2' && !isDualSaberInW2
                    ? `<span style="color:#ff8a65;">${esc(tr('装備無効 (機銃装備不可)', 'Disabled (No Auto Gun)'))}</span>`
                    : item
                      ? esc(eg.getEquipmentDisplayName(item))
                      : `<span style="color:#6c84a8;">${esc(tr('未装備', 'Empty'))}</span>`
                }
              </div>
              ${
                wDisp
                  ? `<div class="paperdoll-slot-meta"><span style="color:#ffe066;font-weight:800;">DPS ${wDisp.effDps.toFixed(1)}</span>${esc(tr(' ・ ', ' • '))}${esc(effDmgLbl)}${isDualSaberInW2 ? ` <span style="color:#fde047;">${esc(tr('[二刀流]', '[Dual-Wield]'))}</span>` : ''}</div>`
                  : ''
              }
              <div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:2px;">
                ${item?.isUnique ? `<span class="tier-badge unique-lock">${esc(tr('🔒固有', '🔒UNIQ'))}</span>` : ''}${item ? this._buildTierPipsHtml(item.affixes) : ''}
              </div>
              ${shortAffixes ? `<div class="paperdoll-slot-meta" style="${uniqueSummary ? 'color:#fef08a;' : ''}">${esc(shortAffixes)}${extraCnt > 0 ? esc(tr(' 他+{0}', ' +{0} more', [extraCnt])) : ''}</div>` : ''}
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
            ? tr('保存内容: 装備5部位 ＋ スキルツリー {0}ノード（✎で名前変更）', 'Saved: 5 Equipment Slots + {0} Skill Tree Nodes (Click ✎ to rename)', [skCount])
            : tr(
                '未使用スロット：保存で現在の状態を登録／読込で確認後に装備＆スキルをまっさらな状態へ初期化',
                'Empty slot: Save to store current build / Load to reset equipment & skill tree to blank after confirmation'
              );
          rowsHtml += `
            <div class="loadout-row" data-tip="${escAttr(loTip)}">
              ${
                isEditing
                  ? `<div style="display:flex;align-items:center;gap:4px;flex:1;min-width:0;">
                      <input type="text" maxlength="24" class="loadout-name-input" data-rename-input="${i}" value="${escAttr(lo.name)}" style="flex:1;min-width:0;padding:2px 6px;border-radius:5px;border:1px solid #38d9ff;background:#091325;color:#f3f8ff;font-size:11.5px;font-weight:700;" />
                      <button type="button" class="st-btn primary" data-rename-commit="${i}" style="padding:2px 7px;font-size:10.5px;">${esc(tr('確定', 'OK'))}</button>
                    </div>`
                  : `<div style="display:flex;align-items:center;gap:5px;min-width:0;flex:1;">
                      <span style="font-weight:800;color:${lo ? '#e6f2ff' : '#6c84a8'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                        ${lo ? `${esc(lo.name)} <span style="font-size:10px;color:#5eead4;">(SP:${skCount})</span>` : `Slot ${i + 1}`}
                      </span>
                      ${
                        lo
                          ? `<button type="button" class="lock-toggle-btn" data-rename-loadout="${i}" title="${escAttr(tr('名前を変更', 'Rename'))}" style="padding:1px 5px;font-size:10px;">✎</button>`
                          : ''
                      }
                    </div>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="st-btn" data-save-loadout="${i}" style="padding:2px 8px;font-size:10.5px;">${esc(tr('保存', 'Save'))}</button>
                      <button type="button" class="st-btn ${lo ? 'primary' : ''}" data-load-loadout="${i}" style="padding:2px 8px;font-size:10.5px;">${esc(NS.i18n && !NS.i18n.isJa() ? tr('ロードアウト読込', 'Load') : '読込')}</button>
                    </div>`
              }
            </div>
          `;
        }
        e.garageLoadoutBox.innerHTML = `<div class="tm-section-title">${esc(tr('LOADOUT: 装備+スキル ({0}/6)', 'LOADOUTS: EQUIP + SKILLS ({0}/6)', [maxSlots]))}</div>${rowsHtml}`;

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
              this.showToast(tr('ロードアウト名を変更：「{0}」', 'Renamed loadout: "{0}"', [res.name]), 'info');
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
          btn.addEventListener('click', async () => {
            const idx = Number(btn.dataset.saveLoadout);
            const existingLo = eg.loadouts[idx];
            if (existingLo) {
              const existName = existingLo.name || tr('ロードアウト #{0}', 'Loadout #{0}', [idx + 1]);
              const msg = tr(
                '「{0}」に現在の装備・スキルを上書き保存しますか？',
                'Overwrite "{0}" with your current equipment and skills?',
                [existName]
              );
              const ok = await (NS.showConfirmModal ? NS.showConfirmModal(msg) : Promise.resolve(true));
              if (!ok) return;
            }
            const saveRes = eg.saveLoadout(idx, null, this.skillManager);
            this.editingLoadoutIndex = null;
            const loName = saveRes?.loadout?.name || tr('ロードアウト #{0}', 'Loadout #{0}', [idx + 1]);
            this.effects.unlockAudio();
            this.effects.playUiEquip();
            this.showToast(
              tr('「{0}」保存（装備＋スキル{1}個）', 'Saved "{0}" (Equip + {1} skills)', [loName, this.skillManager.allocatedIds.size]),
              'success'
            );
            this.renderGarageModal();
          });
        });
        e.garageLoadoutBox.querySelectorAll('[data-load-loadout]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const idx = Number(btn.dataset.loadLoadout);
            const lo = eg.loadouts[idx];
            if (!lo) {
              const msg = tr('未使用のロードアウト（Slot {0}）を読み込みます。\n現在の装備5部位とスキルツリー（スターゲイザー含む）をまっさらな状態にリセットします。\n（※ 所持装備やスキルポイントは失われません）\n\nよろしいですか？', 'Load empty loadout (Slot {0})?\nThis will reset your 5 equipped slots and skill tree (including Stargazer) to a clean slate.\n(* Your owned equipment and skill points will NOT be lost.)\n\nProceed?', [idx + 1]);
              const confirmed = await (NS.showConfirmModal ? NS.showConfirmModal(msg) : Promise.resolve(window.confirm(msg)));
              if (!confirmed) return;
              eg.resetToBlankLoadout(this.skillManager);
              this.editingLoadoutIndex = null;
              this.effects.unlockAudio();
              this.effects.playUiCancel();
              this.showToast(
                tr('Slot {0}（未使用）読込：装備とスキルをまっさらな状態に初期化しました', 'Loaded empty Slot {0}: Equipment and skills reset to blank', [idx + 1]),
                'info'
              );
              this.renderGarageModal();
              this.onDataChanged();
              return;
            }
            const loName = lo.name || tr('ロードアウト #{0}', 'Loadout #{0}', [idx + 1]);
            const res = eg.applyLoadout(idx, isDualGun, this.skillManager);
            this.editingLoadoutIndex = null;
            if (res.ok) {
              this.effects.unlockAudio();
              this.effects.playUiEquip();
              this.showToast(
                tr('「{0}」読込（装備＋スキル{1}個）', 'Loaded "{0}" (Equip + {1} skills)', [loName, res.skillsApplied]),
                'success'
              );
              this.renderGarageModal();
              this.onDataChanged();
            }
          });
        });
      }
    }

    const items = this._getFilteredGarageItems();
    const slotInfo = NS.EQUIP_SLOTS.find((s) => s.id === this.garageSelectedSlot);
    const slotLocLabel = getSlotLabel(this.garageSelectedSlot, slotInfo ? slotInfo.label : this.garageSelectedSlot);
    const equippedInSlot = eg.getEquippedItem(this.garageSelectedSlot);
    if (e.garageInvTitle) {
      e.garageInvTitle.textContent = tr('{0} ({1}件) — ホバーで装備中と比較', '{0} ({1}) — Hover to compare with equipped', [slotLocLabel, items.length]);
    }
    if (e.btnGarageStripMods && this.modManager && typeof this.modManager.countModsOnUnequipped === 'function') {
      const eqUids = new Set(Object.values(eg.equippedSlots || {}).filter(Boolean));
      const { modCount } = this.modManager.countModsOnUnequipped(eqUids);
      e.btnGarageStripMods.textContent =
        modCount > 0
          ? tr('未装備MOD回収 ({0})', 'Strip Unused MODs ({0})', [modCount])
          : tr('未装備MOD回収 (0)', 'Strip Unused MODs (0)');
      e.btnGarageStripMods.classList.toggle('primary', modCount > 0);
      e.btnGarageStripMods.disabled = modCount === 0;
    }
    if (e.btnGarageToggleSell) {
      e.btnGarageToggleSell.textContent = tr('売却モード: {0}', 'Sell Mode: {0}', [this.garageSellMode ? 'ON' : 'OFF']);
      e.btnGarageToggleSell.classList.toggle('danger', this.garageSellMode);
    }
    if (e.garageBulkSellBar) {
      e.garageBulkSellBar.classList.toggle('hidden', !this.garageSellMode);
      let sumGold = 0;
      for (const uid of this.garageSelectedSellUids) {
        sumGold += eg.getEquipmentSellPrice(eg.getEquipmentByUid(uid));
      }
      if (e.garageSellCountText) {
        e.garageSellCountText.textContent = tr('選択中: {0}個 (売却額 +${1})', 'Selected: {0} (Value +${1})', [this.garageSelectedSellUids.size, sumGold.toLocaleString()]);
      }
    }

    if (!e.garageList) return;
    if (items.length === 0) {
      e.garageList.innerHTML = `<div class="st-empty-note" style="grid-column:1/-1;">${esc(tr('該当装備なし', 'No matching equipment'))}</div>`;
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
        const effDmgLbl = effSpec ? getWeaponOrFrameField(item.baseId, 'damageTypeLabel', effSpec.damageTypeLabel) : '';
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
                    `<div class="equip-card-affix-line unique-locked"><span class="tier-badge unique-lock" style="margin-right:4px;">${esc(tr('🔒固有', '🔒UNIQ'))}</span>${hl(NS.formatUniqueMod(um, item.uniqueId))}</div>`
                )
                .join('') +
              `</div>`
            : '';

        return `
          <div class="equip-inv-card ${item.isUnique ? 'unique-item' : ''} ${isEquippedHere ? 'equipped' : ''} ${isLocked ? 'locked' : ''} ${isSellSel ? 'sell-selected' : ''} ${!item.isUnique && (item.affixes?.length || 0) >= 6 ? 'six-affix' : ''}" data-card-uid="${item.uid}" data-tip-item-uid="${escAttr(item.uid)}"${cmpUidAttr}>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="font-size:12.5px;color:${item.isUnique ? '#fef08a' : '#f3f8ff'};">${esc(eg.getEquipmentDisplayName(item))}</strong>
              <div style="display:flex;gap:4px;align-items:center;">
                ${item.isUnique ? `<span class="unique-pill">${esc(eg.getUniqueBadgeLabel(item))}</span>` : ''}
                ${item.isNew ? '<span class="new-item-badge">NEW</span>' : ''}
                ${eqSlot ? `<span class="equip-type-pill">${esc(tr('装備中', 'Equipped'))}</span>` : ''}
                <button type="button" class="lock-toggle-btn ${isLocked ? 'is-locked' : ''}" data-toggle-lock-uid="${item.uid}" title="${escAttr(isLocked ? tr('ロック解除', 'Unlock') : tr('売却保護ロック', 'Lock (Sell Protection)'))}">${isLocked ? '🔒' : '🔓'}</button>
              </div>
            </div>
            ${uniqueCardHtml}
            ${
              wDisp
                ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:10.5px;">
                    <span style="color:#ffe066;font-weight:800;">DPS ${wDisp.effDps.toFixed(1)} <span style="color:#9eb8da;font-weight:600;">(ATK ${effSpec.damage.toFixed(1)})</span></span>
                    <div style="display:flex;align-items:center;gap:4px;">
                      <span style="color:#93c5fd;">${esc(effDmgLbl)}</span>
                      ${
                        modUsed > 0 || modMax > 8
                          ? `<button type="button" class="st-btn" data-inv-open-mod="${item.uid}" style="padding:1px 6px;font-size:10px;border-color:#c084fc;color:#e9d5ff;">MOD ${modUsed}/${modMax}</button>`
                          : ''
                      }
                      ${
                        !isEquippedHere && modUsed > 0 && equippedInSlot && eg.isWeaponBaseId(equippedInSlot.baseId)
                          ? `<button type="button" class="st-btn" data-transfer-mod-from="${item.uid}" style="padding:1px 6px;font-size:10px;border-color:#5eead4;color:#99f6e4;" title="${escAttr(tr('この武器のMODを現在装備中の武器へ一括移植', 'Transfer all MODs from this weapon to your currently equipped weapon'))}">${esc(tr('MOD移植', 'Transfer MODs'))}</button>`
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
                      ${eqSlot ? esc(tr('装備中', 'Equipped')) : isLocked ? esc(tr('🔒 ロック中', '🔒 Locked')) : isSellSel ? esc(tr('✓ 売却 (${0})', '✓ Sell (${0})', [sellPrice])) : esc(tr('選択 (${0})', 'Select (${0})', [sellPrice]))}
                    </button>`
                  : `<button type="button" class="st-btn ${isEquippedHere ? '' : 'primary'}" data-equip-uid="${item.uid}" ${isEquippedHere ? 'disabled' : ''} style="flex:1;">
                      ${isEquippedHere ? esc(tr('装備中', 'Equipped')) : esc(tr('装備', 'Equip'))}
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
        const resTr = this.modManager.transferModsBetweenWeapons(fromUid, target.uid);
        this.effects.unlockAudio();
        if (resTr.ok && (resTr.moved > 0 || resTr.overflow > 0)) {
          this.effects.playUiEquip();
          const ov =
            resTr.overflow > 0
              ? tr('（枠不足 {0}個はインベントリへ返却）', ' ({0} returned to inventory due to space)', [resTr.overflow])
              : '';
          this.showToast(
            tr('MOD {0}個を装備中武器へ移植しました{1}', 'Transferred {0} MOD(s) to equipped weapon{1}', [resTr.moved, ov]),
            'success'
          );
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
            const resTr = this.modManager.transferModsBetweenWeapons(prevUid, newUid);
            if (resTr.ok && resTr.moved > 0) {
              const ov =
                resTr.overflow > 0
                  ? tr('（枠不足 {0}個はインベントリへ）', ' ({0} returned to inventory)', [resTr.overflow])
                  : '';
              this.showToast(
                tr('旧武器からMOD {0}個を自動移植しました{1}', 'Auto-transferred {0} MOD(s) from previous weapon{1}', [resTr.moved, ov]),
                'success'
              );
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
            this.showToast(
              tr(
                'エラー：熱武器（ビーム）装備中はゼファルクスを機銃スロットに装備できません',
                'Error: Cannot equip Zephalx in Auto Gun slot while a Heat Weapon (Beam) is equipped'
              ),
              'error'
            );
          } else if (res.reason === 'incompatible_with_dual_saber') {
            this.showToast(
              tr(
                'エラー：機銃スロットにゼファルクスを装備中は熱武器（ビーム）を装備できません',
                'Error: Cannot equip a Heat Weapon (Beam) while Zephalx is equipped in the Auto Gun slot'
              ),
              'error'
            );
          } else {
            this.showToast(tr('エラー：このスロットには装備できません', 'Error: Cannot equip in this slot'), 'error');
          }
        }
      });
    });

    e.garageList.querySelectorAll('[data-quick-sell-uid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const uid = btn.dataset.quickSellUid;
        const item = eg.getEquipmentByUid(uid);
        if (!item) return;
        const sellPrice = eg.getEquipmentSellPrice(item);
        const msg = tr(
          '「{0}」を売却しますか？（売却額: +${1}）',
          'Sell "{0}"? (Value: +${1})',
          [eg.getEquipmentDisplayName(item), sellPrice.toLocaleString()]
        );
        const ok = await (NS.showConfirmModal ? NS.showConfirmModal(msg, { danger: true }) : Promise.resolve(true));
        if (!ok) return;
        const res = eg.sellEquipment([uid]);
        if (res.soldCount > 0) {
          if (!eg.getEquipmentByUid(uid)) {
            this.modManager.unequipAllForWeapon(uid);
          }
          this.progression.addMoney(res.totalGold);
          this.showToast(tr('売却 +${0}', 'Sold +${0}', [res.totalGold]), 'info');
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

    if (typeof this.onGarageRendered === 'function') {
      this.onGarageRendered();
    }
  }

  // ==========================================================
  // 全装備一覧モーダル（全スロット横断・ランク/補正フィルター対応）
  // ==========================================================
  _getFilteredAllEquipment() {
    const eg = this.endgame;
    const terms = this.allEquipFilterQuery.trim().toLowerCase().split(/[\s　]+/).filter(Boolean);

    let items = eg.equipment.filter((item) => {
      const slotF = this.allEquipFilterSlot;
      if (slotF && slotF !== 'all') {
        if (slotF === 'unique') {
          if (!item.isUnique) return false;
        } else if (slotF.startsWith('slot:')) {
          const reqSlot = slotF.slice(5);
          if (item.slot !== reqSlot) return false;
        } else if (slotF.startsWith('base:')) {
          const reqBase = slotF.slice(5);
          if (item.baseId !== reqBase) return false;
        }
      }

      const rankF = this.allEquipFilterRank;
      if (rankF && rankF !== 'all') {
        const itemRank = Number(item.rank) || 0;
        if (rankF === '14plus') {
          if (itemRank < 14) return false;
        } else {
          const reqRank = Number(rankF);
          if (Number.isFinite(reqRank) && itemRank !== reqRank) return false;
        }
      }

      const affF = this.allEquipFilterAffix;
      if (affF && affF !== 'all') {
        const affs = Array.isArray(item.affixes) ? item.affixes : [];
        if (affF === 'has_affix') {
          if (affs.length === 0) return false;
        } else if (affF === 'no_affix') {
          if (affs.length > 0) return false;
        } else if (affF.startsWith('affix:')) {
          const reqId = affF.slice(6);
          if (!affs.some((a) => a.id === reqId)) return false;
        }
      }

      const tierF = this.allEquipFilterTier;
      if (tierF && tierF !== 'all') {
        if (tierF === 'six') {
          const cnt = (item.affixes?.length || 0) + (item.isUnique && Array.isArray(item.uniqueMods) ? item.uniqueMods.length : 0);
          if (cnt < 6) return false;
        } else {
          const maxTier = Number(tierF);
          if (Number.isFinite(maxTier) && eg.getEquipmentBestTier(item) > maxTier) return false;
        }
      }

      if (terms.length > 0) {
        const hay = this._buildEquipSearchHaystack(item);
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    items.sort((a, b) => {
      const aEq = eg.isEquipmentEquipped(a.uid) ? 1 : 0;
      const bEq = eg.isEquipmentEquipped(b.uid) ? 1 : 0;
      if (aEq !== bEq) return bEq - aEq;
      if (this.allEquipSort === 'tier_asc') {
        return eg.getEquipmentBestTier(a) - eg.getEquipmentBestTier(b) || (b.affixes?.length || 0) - (a.affixes?.length || 0);
      }
      if (this.allEquipSort === 'rank_desc') {
        return (Number(b.rank) || 0) - (Number(a.rank) || 0) || eg.getEquipmentBestTier(a) - eg.getEquipmentBestTier(b);
      }
      if (this.allEquipSort === 'affix_desc') {
        return (b.affixes?.length || 0) - (a.affixes?.length || 0) || eg.getEquipmentBestTier(a) - eg.getEquipmentBestTier(b);
      }
      if (this.allEquipSort === 'enhance_desc') {
        return (b.enhanceLevel || 0) - (a.enhanceLevel || 0) || (b.order || 0) - (a.order || 0);
      }
      return (b.order || 0) - (a.order || 0);
    });

    return items;
  }

  renderAllEquipModal() {
    const e = this.el;
    const eg = this.endgame;
    if (!e.alleqList) return;
    const skStats = this.getSkillStats();
    const isDualGun = Boolean(skStats?.dualGunOnly);
    const noGunAllowed = Boolean(skStats?.noGunAllowed);

    const items = this._getFilteredAllEquipment();
    if (e.alleqCountPill) {
      e.alleqCountPill.textContent = tr('{0} / {1}件', '{0} / {1}', [items.length, eg.equipment.length]);
    }
    if (e.btnAlleqToggleSell) {
      e.btnAlleqToggleSell.textContent = tr('売却モード: {0}', 'Sell Mode: {0}', [this.allEquipSellMode ? 'ON' : 'OFF']);
      e.btnAlleqToggleSell.classList.toggle('danger', this.allEquipSellMode);
    }
    if (e.alleqBulkSellBar) {
      e.alleqBulkSellBar.classList.toggle('hidden', !this.allEquipSellMode);
      let sumGold = 0;
      for (const uid of this.allEquipSelectedSellUids) {
        sumGold += eg.getEquipmentSellPrice(eg.getEquipmentByUid(uid));
      }
      if (e.alleqSellCountText) {
        e.alleqSellCountText.textContent = tr('選択中: {0}件 (+${1})', 'Selected: {0} (+${1})', [this.allEquipSelectedSellUids.size, sumGold.toLocaleString()]);
      }
    }

    if (items.length === 0) {
      e.alleqList.innerHTML = `<div class="st-empty-note" style="grid-column:1/-1;">${esc(tr('条件に一致する装備がありません。', 'No equipment matches the current filters.'))}</div>`;
      return;
    }

    const slotLabelMap = {
      weapon1: tr('武器1', 'Weapon 1'),
      weapon2: tr('武器2', 'Weapon 2'),
      wing: tr('翼', 'Wing'),
      booster: tr('ブースター', 'Booster'),
      core: tr('コア', 'Core'),
    };

    e.alleqList.innerHTML = items
      .map((item) => {
        const eqSlot = eg.getEquippedSlotOf(item.uid);
        const isLocked = Boolean(item.locked);
        const isSellSel = !isLocked && this.allEquipSelectedSellUids.has(item.uid);
        const sellPrice = eg.getEquipmentSellPrice(item);
        const isWeapon = eg.isWeaponBaseId(item.baseId);
        const effSpec = isWeapon ? eg.getEffectiveWeaponSpec(item) : null;
        const effDmgLbl = effSpec ? getWeaponOrFrameField(item.baseId, 'damageTypeLabel', effSpec.damageTypeLabel) : '';
        const wMod = isWeapon ? this.modManager.computeWeaponModStats(item.uid) : null;
        const wDisp = effSpec && NS.computeWeaponDisplayStats ? NS.computeWeaponDisplayStats(effSpec, skStats, wMod) : null;
        const modUsed = isWeapon ? this.modManager.getUsedCellCount(item.uid) : 0;
        const modMax = isWeapon ? this.modManager.getMaxCellCount(item.uid) : 8;
        const cmpTarget = eqSlot ? null : eg.getEquippedItem(item.slot);
        const cmpUidAttr = cmpTarget && cmpTarget.uid !== item.uid ? ` data-tip-compare-uid="${escAttr(cmpTarget.uid)}"` : '';
        const cannotSell = Boolean(eqSlot || isLocked);
        const itemRank = Number(item.rank) || 0;
        const rankLabel = itemRank > 0 ? `Rank ${NS.toRoman(itemRank)}` : 'Rank 0';
        const isGunSaber = typeof NS.isGunSlotSaberItem === 'function' && NS.isGunSlotSaberItem(item);

        const uniqueCardHtml =
          item.isUnique && Array.isArray(item.uniqueMods) && item.uniqueMods.length > 0
            ? `<div style="display:flex;flex-direction:column;gap:2px;padding:4px 6px;border-radius:6px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.45);">` +
              item.uniqueMods
                .map(
                  (um) =>
                    `<div class="equip-card-affix-line unique-locked"><span class="tier-badge unique-lock" style="margin-right:4px;">${esc(tr('🔒固有', '🔒UNIQ'))}</span>${hl(NS.formatUniqueMod(um, item.uniqueId))}</div>`
                )
                .join('') +
              `</div>`
            : '';

        let actionBtnsHtml = '';
        if (this.allEquipSellMode) {
          actionBtnsHtml = `<button type="button" class="st-btn ${isSellSel ? 'danger' : ''}" data-alleq-toggle-sell="${item.uid}" ${cannotSell ? 'disabled' : ''} style="flex:1;">
            ${
              eqSlot
                ? esc(tr('{0}装備中', 'On {0}', [slotLabelMap[eqSlot] || eqSlot]))
                : isLocked
                  ? esc(tr('🔒 ロック中', '🔒 Locked'))
                  : isSellSel
                    ? esc(tr('✓ 売却 (${0})', '✓ Sell (${0})', [sellPrice]))
                    : esc(tr('選択 (${0})', 'Select (${0})', [sellPrice]))
            }
          </button>`;
        } else {
          if (item.slot === 'weapon1') {
            if (isDualGun) {
              if (isGunSaber) {
                const eqW2 = eqSlot === 'weapon2';
                actionBtnsHtml = `<button type="button" class="st-btn ${eqW2 ? '' : 'primary'}" data-alleq-equip-uid="${item.uid}" data-alleq-equip-slot="weapon2" ${eqW2 ? 'disabled' : ''} style="flex:1;">
                  ${eqW2 ? esc(tr('武器2装備中', 'On Weapon 2')) : esc(tr('武器2に装備', 'Equip Weapon 2'))}
                </button>`;
              } else {
                actionBtnsHtml = `<button type="button" class="st-btn" disabled style="flex:1;opacity:0.65;">${esc(tr('機銃二丁中は装備不可', 'Disabled (Dual Gun)'))}</button>`;
              }
            } else {
              const eqW1 = eqSlot === 'weapon1';
              actionBtnsHtml = `<button type="button" class="st-btn ${eqW1 ? '' : 'primary'}" data-alleq-equip-uid="${item.uid}" data-alleq-equip-slot="weapon1" ${eqW1 ? 'disabled' : ''} style="flex:1;">
                ${eqW1 ? esc(tr('武器1装備中', 'On Weapon 1')) : esc(tr('装備', 'Equip'))}
              </button>`;
              if (isGunSaber && eqSlot !== 'weapon2') {
                actionBtnsHtml += `<button type="button" class="st-btn" data-alleq-equip-uid="${item.uid}" data-alleq-equip-slot="weapon2" style="padding:4px 7px;font-size:10.5px;">${esc(tr('武器2へ', 'To Wpn 2'))}</button>`;
              }
            }
          } else if (item.slot === 'weapon2') {
            if (isDualGun) {
              const eqW1 = eqSlot === 'weapon1';
              const eqW2 = eqSlot === 'weapon2';
              actionBtnsHtml =
                `<button type="button" class="st-btn ${eqW1 ? '' : 'primary'}" data-alleq-equip-uid="${item.uid}" data-alleq-equip-slot="weapon1" ${eqW1 ? 'disabled' : ''} style="flex:1;">${eqW1 ? esc(tr('武器1中', 'On Wpn 1')) : esc(tr('武器1へ', 'To Wpn 1'))}</button>` +
                `<button type="button" class="st-btn ${eqW2 ? '' : 'primary'}" data-alleq-equip-uid="${item.uid}" data-alleq-equip-slot="weapon2" ${eqW2 ? 'disabled' : ''} style="flex:1;">${eqW2 ? esc(tr('武器2中', 'On Wpn 2')) : esc(tr('武器2へ', 'To Wpn 2'))}</button>`;
            } else if (noGunAllowed) {
              actionBtnsHtml = `<button type="button" class="st-btn" disabled style="flex:1;opacity:0.65;">${esc(tr('機銃装備不可', 'Auto Gun Disabled'))}</button>`;
            } else {
              const eqW2 = eqSlot === 'weapon2';
              actionBtnsHtml = `<button type="button" class="st-btn ${eqW2 ? '' : 'primary'}" data-alleq-equip-uid="${item.uid}" data-alleq-equip-slot="weapon2" ${eqW2 ? 'disabled' : ''} style="flex:1;">
                ${eqW2 ? esc(tr('武器2装備中', 'On Weapon 2')) : esc(tr('装備', 'Equip'))}
              </button>`;
            }
          } else {
            const isEq = eqSlot === item.slot;
            actionBtnsHtml = `<button type="button" class="st-btn ${isEq ? '' : 'primary'}" data-alleq-equip-uid="${item.uid}" data-alleq-equip-slot="${item.slot}" ${isEq ? 'disabled' : ''} style="flex:1;">
              ${isEq ? esc(tr('装備中', 'Equipped')) : esc(tr('装備', 'Equip'))}
            </button>`;
          }
          if (!eqSlot && !isLocked) {
            actionBtnsHtml += `<button type="button" class="st-btn" data-alleq-quick-sell="${item.uid}">$${sellPrice}</button>`;
          }
        }

        return `
          <div class="equip-inv-card ${item.isUnique ? 'unique-item' : ''} ${eqSlot ? 'equipped' : ''} ${isLocked ? 'locked' : ''} ${isSellSel ? 'sell-selected' : ''} ${!item.isUnique && (item.affixes?.length || 0) >= 6 ? 'six-affix' : ''}" data-tip-item-uid="${escAttr(item.uid)}"${cmpUidAttr}>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="font-size:12.5px;color:${item.isUnique ? '#fef08a' : '#f3f8ff'};">${esc(eg.getEquipmentDisplayName(item))}</strong>
              <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">
                ${item.isUnique ? `<span class="unique-pill">${esc(eg.getUniqueBadgeLabel(item))}</span>` : ''}
                ${item.isNew ? '<span class="new-item-badge">NEW</span>' : ''}
                ${eqSlot ? `<span class="equip-type-pill">${esc(tr('{0}装備中', 'On {0}', [slotLabelMap[eqSlot] || eqSlot]))}</span>` : ''}
                <button type="button" class="lock-toggle-btn ${isLocked ? 'is-locked' : ''}" data-alleq-toggle-lock="${item.uid}" title="${escAttr(isLocked ? tr('ロック解除', 'Unlock') : tr('売却保護ロック', 'Lock (Sell Protection)'))}">${isLocked ? '🔒' : '🔓'}</button>
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:10px;color:#8ea6c7;">
              <span>${esc(slotLabelMap[item.slot] || item.slot)} ／ <span style="color:${itemRank >= 14 ? '#f9a8d4' : '#93c5fd'};font-weight:700;">${esc(rankLabel)}</span></span>
              ${
                isWeapon
                  ? `<button type="button" class="st-btn" data-alleq-open-mod="${item.uid}" style="padding:1px 6px;font-size:10px;border-color:#c084fc;color:#e9d5ff;">MOD ${modUsed}/${modMax}</button>`
                  : ''
              }
            </div>
            ${uniqueCardHtml}
            ${
              wDisp
                ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;font-size:10.5px;">
                    <span style="color:#ffe066;font-weight:800;">DPS ${wDisp.effDps.toFixed(1)} <span style="color:#9eb8da;font-weight:600;">(ATK ${effSpec.damage.toFixed(1)})</span></span>
                    <span style="color:#93c5fd;">${esc(effDmgLbl)}</span>
                  </div>`
                : (() => {
                    const imps = typeof NS.getEquipmentImplicits === 'function' ? NS.getEquipmentImplicits(item) : [];
                    if (imps.length === 0) return '';
                    return `<div style="font-size:10px;color:#6ef7ff;background:rgba(56,217,255,0.08);border:1px solid rgba(56,217,255,0.22);border-radius:5px;padding:3px 6px;">◆ ${imps.map((im) => esc(NS.formatEquipAffix(im))).join(' / ')}</div>`;
                  })()
            }
            ${this._buildCardAffixesHtml(item.affixes)}
            <div style="display:flex;gap:6px;margin-top:auto;align-items:center;">
              ${actionBtnsHtml}
            </div>
          </div>
        `;
      })
      .join('');

    e.alleqList.querySelectorAll('[data-alleq-toggle-lock]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const uid = btn.dataset.alleqToggleLock;
        const res = eg.toggleEquipmentLock(uid);
        if (res.ok) {
          if (res.locked) this.allEquipSelectedSellUids.delete(uid);
          this.renderAllEquipModal();
          this.renderGarageModal();
        }
      });
    });

    e.alleqList.querySelectorAll('[data-alleq-open-mod]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        this.effects.unlockAudio();
        this.openModModal(btn.dataset.alleqOpenMod);
      });
    });

    e.alleqList.querySelectorAll('[data-alleq-equip-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const newUid = btn.dataset.alleqEquipUid;
        const targetSlot = btn.dataset.alleqEquipSlot;
        const prevItem = eg.getEquippedItem(targetSlot);
        const prevUid = prevItem ? prevItem.uid : null;
        const isWeaponSlot = targetSlot === 'weapon1' || targetSlot === 'weapon2';
        const res = eg.equipItemToSlot(targetSlot, newUid, isDualGun);
        if (res.ok) {
          if (
            isWeaponSlot &&
            prevUid &&
            prevUid !== newUid &&
            this.modManager.getEquippedPlacements(newUid).length === 0 &&
            this.modManager.getEquippedPlacements(prevUid).length > 0
          ) {
            const resTr = this.modManager.transferModsBetweenWeapons(prevUid, newUid);
            if (resTr.ok && resTr.moved > 0) {
              const ov =
                resTr.overflow > 0
                  ? tr('（枠不足 {0}個はインベントリへ）', ' ({0} returned to inventory)', [resTr.overflow])
                  : '';
              this.showToast(
                tr('旧武器からMOD {0}個を自動移植しました{1}', 'Auto-transferred {0} MOD(s) from previous weapon{1}', [resTr.moved, ov]),
                'success'
              );
            }
          }
          this.effects.unlockAudio();
          this.effects.playUiEquip();
          this.renderAllEquipModal();
          this.renderGarageModal();
          this.onDataChanged();
        } else {
          this.effects.unlockAudio();
          this.effects.playUiError();
          if (res.reason === 'incompatible_with_heat_weapon') {
            this.showToast(
              tr(
                'エラー：熱武器（ビーム）装備中はゼファルクスを機銃スロットに装備できません',
                'Error: Cannot equip Zephalx in Auto Gun slot while a Heat Weapon (Beam) is equipped'
              ),
              'error'
            );
          } else if (res.reason === 'incompatible_with_dual_saber') {
            this.showToast(
              tr(
                'エラー：機銃スロットにゼファルクスを装備中は熱武器（ビーム）を装備できません',
                'Error: Cannot equip a Heat Weapon (Beam) while Zephalx is equipped in the Auto Gun slot'
              ),
              'error'
            );
          } else {
            this.showToast(tr('エラー：このスロットには装備できません', 'Error: Cannot equip in this slot'), 'error');
          }
        }
      });
    });

    e.alleqList.querySelectorAll('[data-alleq-quick-sell]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const uid = btn.dataset.alleqQuickSell;
        const item = eg.getEquipmentByUid(uid);
        if (!item) return;
        const sellPrice = eg.getEquipmentSellPrice(item);
        const msg = tr(
          '「{0}」を売却しますか？（売却額: +${1}）',
          'Sell "{0}"? (Value: +${1})',
          [eg.getEquipmentDisplayName(item), sellPrice.toLocaleString()]
        );
        const ok = await (NS.showConfirmModal ? NS.showConfirmModal(msg, { danger: true }) : Promise.resolve(true));
        if (!ok) return;
        const res = eg.sellEquipment([uid]);
        if (res.soldCount > 0) {
          if (!eg.getEquipmentByUid(uid)) {
            this.modManager.unequipAllForWeapon(uid);
          }
          this.progression.addMoney(res.totalGold);
          this.showToast(tr('売却 +${0}', 'Sold +${0}', [res.totalGold]), 'info');
          this.renderAllEquipModal();
          this.renderGarageModal();
          this.onDataChanged();
        }
      });
    });

    e.alleqList.querySelectorAll('[data-alleq-toggle-sell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.alleqToggleSell;
        if (this.allEquipSelectedSellUids.has(uid)) this.allEquipSelectedSellUids.delete(uid);
        else this.allEquipSelectedSellUids.add(uid);
        this.renderAllEquipModal();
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
        .map((it) => `<option value="${it.uid}">[${esc(getSlotLabel(it.slot, it.slot))}] ${esc(eg.getEquipmentDisplayName(it))} (${it.uid})</option>`)
        .join('');
      if (prev && eg.getEquipmentByUid(prev)) e.tmEditEquipSelect.value = prev;
      this.renderTestEquipEditorBody();
    }
    if (e.tmEditKeySelect) {
      const prev = e.tmEditKeySelect.value;
      e.tmEditKeySelect.innerHTML =
        eg.keys.length === 0
          ? `<option value="">${esc(tr('キー未所持', 'No Keys Owned'))}</option>`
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
      e.tmEditEquipAffixes.innerHTML = `<div style="font-size:11px;color:#7d95b8;">${esc(tr('補正なし', 'No affixes'))}</div>`;
      return;
    }
    e.tmEditEquipAffixes.innerHTML = item.affixes
      .map(
        (a, idx) => {
          const t = typeof a.tier === 'number' ? a.tier : 5;
          return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;padding:3px 6px;border-radius:5px;background:#0d1729;">
            <span><span class="tier-badge t${t}">T${t}</span> ${esc(NS.formatEquipAffix(a))}</span>
            <button type="button" class="st-btn danger" data-del-affix-idx="${idx}" style="padding:2px 7px;font-size:10px;">${esc(tr('削除', 'Del'))}</button>
          </div>
        `;
        }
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
      e.tmEditKeyMods.innerHTML = `<div style="font-size:11px;color:#7d95b8;">${esc(tr('キー補正なし', 'No key modifiers'))}</div>`;
      return;
    }
    e.tmEditKeyMods.innerHTML = keyObj.mods
      .map(
        (p, idx) => `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11px;padding:3px 6px;border-radius:5px;background:#161028;">
            <span><span class="key-mod-down">▼ ${esc(NS.formatKeyDownside(p.downside))}</span> / <span class="key-mod-up">▲ ${esc(NS.formatKeyUpside(p.upside))}</span></span>
            <button type="button" class="st-btn danger" data-del-keymod-idx="${idx}" style="padding:2px 7px;font-size:10px;">${esc(tr('削除', 'Del'))}</button>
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
    const patchDefName = getPatchField(patchDef.id, 'name', patchDef.name);

    // 1. 左カラム：所持パッチ一覧
    if (e.patchCurrencyList) {
      e.patchCurrencyList.innerHTML = patchList
        .map((p) => {
          const cnt = eg.patches[p.id] || 0;
          const active = p.id === this.selectedPatchId;
          const pName = getPatchField(p.id, 'name', p.name);
          const pDesc = getPatchField(p.id, 'desc', p.desc);
          const pFlavor =
            typeof NS.getPatchFlavor === 'function'
              ? NS.getPatchFlavor(p.id)
              : NS.PATCH_FLAVORS && NS.PATCH_FLAVORS[p.id]
                ? NS.PATCH_FLAVORS[p.id]
                : '';
          return `
            <button type="button" class="patch-item-card ${active ? 'active' : ''}" data-select-patch="${p.id}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                <strong style="font-size:13.5px;color:${p.color};">${p.icon} ${esc(pName)}</strong>
                <span class="patch-count-pill" style="color:${cnt > 0 ? '#ffe066' : '#6c84a8'};">× ${cnt}</span>
              </div>
              <div style="font-size:11px;color:#b8d0ee;line-height:1.45;">${esc(pDesc)}</div>
              ${pFlavor ? `<div style="font-size:10px;color:#8ba7c9;font-style:italic;margin-top:3px;line-height:1.35;">${esc(pFlavor)}</div>` : ''}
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
        e.patchEquipList.innerHTML = `<div class="st-empty-note">${esc(tr('対象の装備がありません', 'No eligible equipment'))}</div>`;
      } else {
        e.patchEquipList.innerHTML = items
          .map((it) => {
            const active = it.uid === this.patchTargetUid;
            const eqSlot = eg.getEquippedSlotOf(it.uid);
            const isWeapon = eg.isWeaponBaseId(it.baseId);
            const modMax = isWeapon ? 8 + eg.getExtraModCells(it.uid).length : 0;
            const affixSummary = (it.affixes || [])
              .slice(0, 3)
              .map((a) => `T${typeof a.tier === 'number' ? a.tier : 5}:${NS.formatEquipAffix(a)}`)
              .join(' / ');
            const moreCnt = Math.max(0, (it.affixes?.length || 0) - 3);
            return `
              <button type="button" class="patch-equip-row ${it.isUnique ? 'unique-item' : ''} ${active ? 'active' : ''}" data-patch-equip="${it.uid}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                  <strong style="font-size:12.5px;color:${it.isUnique ? '#fef08a' : '#f3f8ff'};">${esc(eg.getEquipmentDisplayName(it))}</strong>
                  <span style="font-size:10px;color:${it.isUnique ? '#fde68a' : '#8ea6c7'};">${it.isUnique ? `★ ${esc(eg.getUniqueBadgeLabel(it))}` : eqSlot ? esc(tr('装備中', 'Equipped')) : esc(getSlotLabel(it.slot, it.slot))}</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;">
                  <div style="display:flex;gap:3px;flex-wrap:wrap;">${it.isUnique ? `<span class="tier-badge unique-lock">${esc(tr('🔒固有', '🔒UNIQ'))}</span>` : ''}${this._buildTierPipsHtml(it.affixes)}</div>
                  ${isWeapon ? `<span style="font-size:10px;color:#e9d5ff;">${esc(tr('MOD枠 {0}/12', 'MOD Grid {0}/12', [modMax]))}</span>` : ''}
                </div>
                ${it.isUnique && Array.isArray(it.uniqueMods) ? `<div style="font-size:10px;color:#fef08a;text-align:left;line-height:1.3;">${it.uniqueMods.map((um) => `🔒${esc(NS.formatUniqueMod(um, it.uniqueId))}`).join(' / ')}</div>` : ''}
                ${affixSummary ? `<div style="font-size:10px;color:#9eb8da;text-align:left;line-height:1.3;">${esc(affixSummary)}${moreCnt > 0 ? esc(tr(' 他+{0}', ' +{0} more', [moreCnt])) : ''}</div>` : ''}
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
      e.patchWorkbench.innerHTML = `<div class="st-empty-note">${esc(tr('左からパッチと対象装備を選択してください。', 'Select a Patch and target equipment on the left.'))}</div>`;
      return;
    }

    const ownedCnt = eg.patches[patchDef.id] || 0;
    const affixes = Array.isArray(item.affixes) ? item.affixes : [];
    if (this.patchTargetAffixIdx >= affixes.length) this.patchTargetAffixIdx = Math.max(0, affixes.length - 1);

    let bodyHtml = '';
    let canApply = ownedCnt > 0;
    let rateText = tr('成功率 100%', 'Success Rate: 100%');
    const applyBtnLabel = tr('{0} {1}を使用（所持: {2}）', '{0} Apply {1} (Owned: {2})', [patchDef.icon, patchDefName, ownedCnt]);

    if (patchDef.id === 'modify' || patchDef.id === 'adjust' || patchDef.id === 'improve') {
      if (affixes.length === 0) {
        canApply = false;
        bodyHtml = `<div class="st-empty-note">${esc(tr('この装備には補正が付いていません。先に「追加パッチ」で補正を追加してください。', 'This equipment has no affixes. Use an "Augment Patch" first to add one.'))}</div>`;
      } else {
        const selAffix = affixes[this.patchTargetAffixIdx];
        const curTier = typeof selAffix?.tier === 'number' ? selAffix.tier : 5;
        if (patchDef.id === 'improve') {
          if (curTier <= 0) {
            canApply = false;
            rateText = tr('T0 は最高ティアのため改善不可', 'T0 is the highest tier and cannot be upgraded');
          } else if (curTier <= 1) {
            canApply = false;
            rateText = tr('T1 は改善上限（T0はRank XIV以上のドロップ限定）', 'T1 is the upgrade cap (T0 is Rank XIV+ drop-only)');
          } else {
            const rPct = NS.getImprovePatchRatePct(curTier);
            rateText = tr('T{0} → T{1} 昇格成功率: {2}%', 'T{0} → T{1} Upgrade Rate: {2}%', [curTier, curTier - 1, rPct]);
          }
        } else if (patchDef.id === 'adjust') {
          const aDef = NS.EQUIP_AFFIX_MAP[selAffix.id];
          const tInfo = (aDef?.tiers || []).find((x) => x.tier === curTier);
          const uStr = fmtAffixUnit(aDef?.unit || '');
          rateText = tInfo
            ? tr('T{0} 範囲: {1}〜{2}{3} 内で再抽選', 'Rerolls within T{0} range: {1}–{2}{3}', [curTier, tInfo.min, tInfo.max, uStr])
            : tr('同ティア内で再抽選', 'Rerolls value within current Tier');
        } else {
          rateText = tr('T{0} を維持して別補正へ変更', 'Keeps T{0} and rerolls into another affix type', [curTier]);
        }

        bodyHtml = `
          <div style="font-size:11.5px;color:#9ec5ea;margin-bottom:4px;">${esc(tr('対象の補正を1つ選択してください：', 'Select 1 affix to modify:'))}</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${affixes
              .map((a, idx) => {
                const sel = idx === this.patchTargetAffixIdx;
                const t = typeof a.tier === 'number' ? a.tier : 5;
                const aDef = NS.EQUIP_AFFIX_MAP[a.id];
                const tInfo = (aDef?.tiers || []).find((x) => x.tier === t);
                const rngTxt = tInfo ? `(${tInfo.min}〜${tInfo.max}${fmtAffixUnit(aDef.unit || '')})` : '';
                return `
                  <button type="button" class="patch-affix-btn ${sel ? 'selected' : ''}" data-patch-affix-idx="${idx}">
                    <span><span class="tier-badge t${t}">T${t}</span> ${hl(NS.formatEquipAffix(a))}</span>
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
        rateText = tr('最大クラフト補正数 ({0}/{1}) 到達済み', 'Max craftable affixes ({0}/{1}) reached', [cnt, maxNormal]);
      } else {
        const rPct = NS.getAddPatchRatePct(cnt + uCnt);
        rateText = tr('クラフト補正数 {0} → {1}（上限{2}） 追加成功率: {3}%', 'Affixes {0} → {1} (Max {2}) • Augment Rate: {3}%', [cnt, cnt + 1, maxNormal, rPct]);
      }
      bodyHtml = `
        <div style="font-size:12px;color:#cfe4ff;margin-bottom:6px;">${esc(tr('現在のクラフト可能補正（{0}/{1}{2}）：', 'Current Craftable Affixes ({0}/{1}{2}):', [cnt, maxNormal, uCnt > 0 ? tr(' ＋ 🔒固有{0}＝計{1}/6', ' + 🔒Unique {0} = {1}/6 total', [uCnt, cnt + uCnt]) : '']))}</div>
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
        rateText = tr('最大枠 (3×4 = 12枠) 到達済み', 'Max grid (3×4 = 12 cells) reached');
      } else {
        const rPct = NS.getExpandPatchRatePct(extraCount);
        rateText = tr('{0} → {1}枠 増設成功率: {2}%', 'Expand {0} → {1} cells • Rate: {2}%', [8 + extraCount, 9 + extraCount, rPct]);
        if (!this.patchTargetCellKey) canApply = false;
      }

      let gridHtml = '';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const key = `${r},${c}`;
          const isOpen = r < 2 || extraSet.has(key);
          const isSel = !isOpen && this.patchTargetCellKey === key;
          if (isOpen) {
            gridHtml += `<div class="patch-expand-cell open">${esc(r < 2 ? tr('基本', 'Base') : tr('解放済', 'Open'))}</div>`;
          } else {
            gridHtml += `<button type="button" class="patch-expand-cell lock ${isSel ? 'selected' : ''}" data-expand-cell="${key}">${esc(isSel ? tr('★ 増設先', '★ Target') : tr('🔒 未解放', '🔒 Locked'))}</button>`;
          }
        }
      }
      bodyHtml = `
        <div style="font-size:11.5px;color:#f9a8d4;margin-bottom:6px;">${esc(tr('3行目の未解放マスから増設したい箇所を選択してください（現在 {0}/12 枠）：', 'Select a locked cell on row 3 to expand (Current: {0}/12 cells):', [8 + extraCount]))}</div>
        <div class="patch-expand-grid">${gridHtml}</div>
      `;
    }

    const resultHtml = this.patchLastResult
      ? `<div class="patch-result-banner ${this.patchLastResult.success ? 'success' : 'fail'}">${esc(this.patchLastResult.message)}</div>`
      : '';

    const safetyNote = `
      <div style="padding:7px 10px;border-radius:7px;background:rgba(14,26,46,0.8);border:1px solid #22395a;font-size:10.5px;color:#9eb8da;line-height:1.5;">
        <span style="color:#6ee7b7;font-weight:800;">${esc(tr('※ 失敗しても装備や既存補正は消滅・劣化しません（パッチのみ消費）。', '* Failed patches never destroy or degrade equipment or affixes (only the Patch is consumed).'))}</span><br>
        ${esc(tr('改善率: T5→4(65%) / T4→3(40%) / T3→2(18%) / T2→1(5%) ｜ 追加率: 90/75/55/35/15/5% ｜ 増設率: 30/15/7/3%', 'Upgrade: T5→4(65%) / T4→3(40%) / T3→2(18%) / T2→1(5%) | Augment: 90/75/55/35/15/5% | Expand: 30/15/7/3%'))}
      </div>
    `;

    const uniqueLockedBlockHtml =
      item.isUnique && Array.isArray(item.uniqueMods) && item.uniqueMods.length > 0
        ? `<div class="patch-unique-locked-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:11px;font-weight:900;color:#fde047;">${esc(tr('🔒 固有ユニーク補正（固定・修正／調整／改善不可）', '🔒 Unique Fixed Modifier (Locked • Cannot Reroll/Tune/Upgrade)'))}</span>
              <span class="unique-pill">${esc(eg.getUniqueBadgeLabel(item))}</span>
            </div>
            ${item.uniqueMods
              .map(
                (um) =>
                  `<div class="patch-unique-locked-row"><span>🔒 ${esc(NS.formatUniqueMod(um, item.uniqueId))}</span><span style="font-size:10px;color:#d6b26a;">${esc(tr('リロール不可', 'Locked'))}</span></div>`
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
            ${patchDef.icon} ${esc(patchDefName)} — ${esc(rateText)}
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
        const labels = c.slots.map((s) => getSlotLabel(s, NS.EQUIP_SLOTS.find((x) => x.id === s)?.shortLabel || s));
        parts.push(tr('部位:{0}', 'Slots:{0}', [labels.join('/')]));
      }
      if (c.baseIds?.length) {
        const labels = c.baseIds.map((b) => {
          const item = this.endgame.getBaseCatalogItem(b);
          return getWeaponOrFrameField(b, 'shortName', getWeaponOrFrameField(b, 'name', item?.shortName || b));
        });
        parts.push(tr('種類:{0}', 'Type:{0}', [labels.join('/')]));
      }
      if (c.minRank || c.maxRank) parts.push(`Rank:${c.minRank || 1}〜${c.maxRank || 16}`);
      if (c.minAffixCount || c.maxAffixCount) parts.push(tr('補正数:{0}〜{1}', 'Affixes:{0}–{1}', [c.minAffixCount ?? 0, c.maxAffixCount ?? 6]));
      if (c.bestTierAtMost !== undefined && c.bestTierAtMost !== null) parts.push(tr('T{0}以上あり', 'Has T{0}+', [c.bestTierAtMost]));
      if (c.bestTierAtLeast !== undefined && c.bestTierAtLeast !== null) parts.push(tr('最高T{0}以下のみ', 'Best ≤ T{0}', [c.bestTierAtLeast]));
      if (
        (c.minHighTierCount !== undefined && c.minHighTierCount !== null && c.minHighTierCount !== '') ||
        (c.maxHighTierCount !== undefined && c.maxHighTierCount !== null && c.maxHighTierCount !== '')
      ) {
        const th = typeof c.highTierThreshold === 'number' ? c.highTierThreshold : 2;
        const isWorse = c.highTierDir === 'or_worse';
        parts.push(
          isWorse
            ? tr('T{0}以下:{1}〜{2}個', 'T{0}–T5:{1}–{2}', [th, c.minHighTierCount ?? 0, c.maxHighTierCount ?? 6])
            : tr('T{0}以上:{1}〜{2}個', 'T{0}+:{1}–{2}', [th, c.minHighTierCount ?? 0, c.maxHighTierCount ?? 6])
        );
      }
      if (c.requiredAffixes?.length) {
        const names = c.requiredAffixes.slice(0, 3).map((id) => getAffixLabel(id, NS.EQUIP_AFFIX_MAP[id]?.label || id));
        const more = c.requiredAffixes.length > 3 ? tr('他+{0}', '+{0} more', [c.requiredAffixes.length - 3]) : '';
        parts.push(tr('指定補正({0}個↑):{1}{2}', 'Affixes({0}+):{1}{2}', [c.minMatchedAffixes || 1, names.join(','), more ? (NS.i18n.isCjk() ? more : ' ' + more) : '']));
      }
    } else if (rule.category === 'key') {
      if (c.missionIds?.length) parts.push(`M${c.missionIds.join(',M')}`);
      if (c.minRank || c.maxRank) parts.push(`Rank:${c.minRank || 1}〜${c.maxRank || 16}`);
      if (c.belowHighestBy) parts.push(tr('最高Rank-{0}以下', '≤ MaxRank-{0}', [c.belowHighestBy]));
      if (c.minModCount || c.maxModCount) parts.push(tr('補正ペア:{0}〜{1}', 'Mod Pairs:{0}–{1}', [c.minModCount ?? 0, c.maxModCount ?? 3]));
      if (c.hasDownsides?.length) {
        const names = c.hasDownsides.slice(0, 2).map((id) => getKeyDownLabel(id, NS.KEY_DOWNSIDE_POOL.find((x) => x.id === id)?.label || id));
        const more = c.hasDownsides.length > 2 ? tr('他+{0}', '+{0} more', [c.hasDownsides.length - 2]) : '';
        parts.push(tr('不利含む:{0}{1}', 'Downside:{0}{1}', [names.join(','), more ? (NS.i18n.isCjk() ? more : ' ' + more) : '']));
      }
      if (c.hasUpsides?.length) {
        const names = c.hasUpsides.slice(0, 2).map((id) => getKeyUpLabel(id, NS.KEY_UPSIDE_POOL.find((x) => x.id === id)?.label || id));
        const more = c.hasUpsides.length > 2 ? tr('他+{0}', '+{0} more', [c.hasUpsides.length - 2]) : '';
        const upNeed = Math.max(1, Number(c.minMatchedUpsides) || 1);
        parts.push(
          upNeed > 1
            ? tr('有利({0}つ↑・{1}%↑):{2}{3}', 'Upside({0}+, {1}%+):{2}{3}', [upNeed, c.minUpsideValue || 0, names.join(','), more ? (NS.i18n.isCjk() ? more : ' ' + more) : ''])
            : tr('有利({0}%↑):{1}{2}', 'Upside({0}%+):{1}{2}', [c.minUpsideValue || 0, names.join(','), more ? (NS.i18n.isCjk() ? more : ' ' + more) : ''])
        );
      }
    } else if (rule.category === 'mod') {
      if (c.typeIds?.length) {
        const names = c.typeIds.slice(0, 3).map((id) => getModField(id, 'name', NS.MOD_CATALOG?.[id]?.name || id));
        const more = c.typeIds.length > 3 ? tr('他+{0}', '+{0} more', [c.typeIds.length - 3]) : '';
        parts.push(`MOD:${names.join(',')}${more ? ' ' + more : ''}`);
      }
      if (c.minCells || c.maxCells) parts.push(tr('マス:{0}〜{1}', 'Cells:{0}–{1}', [c.minCells || 1, c.maxCells || 6]));
    }
    return parts.length > 0 ? parts.join(' ｜ ') : tr('すべての対象に一致', 'Matches all items in category');
  }

  renderItemFilterModal() {
    const e = this.el;
    const eg = this.endgame;
    const f = eg.itemFilter;
    if (!e.ifRuleList || !e.ifRuleEditor) return;

    if (e.btnIfMasterToggle) {
      e.btnIfMasterToggle.textContent = f.enabled
        ? tr('ドロップ自動売却: ON', 'Auto-Sell Drops: ON')
        : tr('ドロップ自動売却: OFF（停止中）', 'Auto-Sell Drops: OFF (Paused)');
      e.btnIfMasterToggle.classList.toggle('primary', f.enabled);
      e.btnIfMasterToggle.classList.toggle('danger', !f.enabled);
    }

    const prev = eg.previewItemFilterCounts(this.modManager);
    if (e.ifPreviewText) {
      const shardTxt = prev.totalShards > 0 ? ` / +❖${prev.totalShards.toLocaleString()}` : '';
      const offWarn = !f.enabled
        ? tr('⚠ 自動売却OFFのため戦闘中のドロップは売られません ｜ ', '⚠ Auto-Sell is OFF (drops will not be sold in combat) | ')
        : '';
      e.ifPreviewText.textContent =
        prev.totalCount > 0
          ? tr('{0}現在の所持品で売却対象: 装備 {1} / キー {2} / MOD {3} (計 +${4}{5})', '{0}Inventory matches to sell: {1} Equip / {2} Keys / {3} MODs (Total +${4}{5})', [offWarn, prev.equipCount, prev.keyCount, prev.modCount, prev.totalGold.toLocaleString(), shardTxt])
          : tr('{0}現在の所持品で売却対象なし（装備中・🔒・挿入キー・最後1個のキー・イレギュラーMODは常時保護）', '{0}No owned items match sell rules (Equipped, 🔒 Locked, Inserted Keys, Last Key, and Irregular MODs are always protected)', [offWarn]);
    }
    if (e.btnIfApplyNow) {
      e.btnIfApplyNow.disabled = prev.totalCount === 0;
      e.btnIfApplyNow.textContent =
        prev.totalCount > 0
          ? tr('今すぐ一括売却 ({0}件 / +${1})', 'Bulk Sell Now ({0} / +${1})', [prev.totalCount, prev.totalGold.toLocaleString()])
          : tr('今すぐ一括売却 (0件)', 'Bulk Sell Now (0)');
    }

    // 左カラム：ルール一覧
    const catLabelMap = { equip: tr('装備', 'Equip'), key: tr('キー', 'Key'), mod: 'MOD' };
    if (f.rules.length === 0) {
      e.ifRuleList.innerHTML = `<div class="st-empty-note">${esc(tr('ルールがありません。上のプリセットを読み込むか「+ 新規ルール」から作成してください。', 'No rules yet. Load a preset above or click "+ New Rule".'))}</div>`;
    } else {
      e.ifRuleList.innerHTML = f.rules
        .map((r, idx) => {
          const isEditing = this.filterEditingRuleId === r.id;
          return `
            <div class="if-rule-row ${isEditing ? 'active' : ''} ${r.enabled ? '' : 'disabled'}" data-if-select-rule="${r.id}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0;">
                  <span style="font-size:10px;color:#7e98bc;font-weight:800;">#${idx + 1}</span>
                  <span class="if-pill ${r.action}">${esc(r.action === 'keep' ? tr('保護 KEEP', 'KEEP') : tr('売却 SELL', 'SELL'))}</span>
                  <span class="if-pill cat">${esc(catLabelMap[r.category] || r.category)}</span>
                  <strong style="font-size:12px;color:#f3f8ff;">${esc(NS.i18n ? NS.i18n.trPhrase(r.name) : r.name)}</strong>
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
    const phMin = escAttr(tr('最小', 'Min'));
    const phMax = escAttr(tr('最大', 'Max'));

    let condHtml = '';
    if (draft.category === 'equip') {
      const allBases = [
        ...(NS.MAIN_WEAPON_LIST || []),
        ...(NS.EQUIPMENT_LIST || []),
        ...Object.values(NS.FRAME_EQUIPMENT_CATALOG || {}),
      ];
      condHtml = `
        <div class="if-field-group">
          <div class="if-field-title">${esc(tr('対象スロット（未選択＝すべて）', 'Target Slots (Unchecked = Any)'))}</div>
          <div class="if-check-grid" style="max-height:70px;">
            ${NS.EQUIP_SLOTS.map((s) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="slots" value="${s.id}" ${(c.slots || []).includes(s.id) ? 'checked' : ''} />${esc(getSlotLabel(s.id, s.shortLabel))}</label>`).join('')}
          </div>
          <div class="if-field-title">${esc(tr('対象ベース装備（未選択＝すべて）', 'Target Base Equipment (Unchecked = Any)'))}</div>
          <div class="if-check-grid" style="max-height:84px;">
            ${allBases.map((b) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="baseIds" value="${b.id}" ${(c.baseIds || []).includes(b.id) ? 'checked' : ''} />${esc(getWeaponOrFrameField(b.id, 'shortName', getWeaponOrFrameField(b.id, 'name', b.shortName || b.name)))}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">${esc(tr('ランク・補正数・ティア条件（空欄＝指定なし）', 'Rank / Affix Count / Tier Conditions (Blank = Any)'))}</div>
          <div class="if-row">
            <span>${esc(tr('装備Rank:', 'Equip Rank:'))}</span>
            <input type="number" class="if-num-input" id="if-eq-min-rank" min="0" max="16" placeholder="${phMin}" value="${c.minRank ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-eq-max-rank" min="0" max="16" placeholder="${phMax}" value="${c.maxRank ?? ''}" />
            <span style="margin-left:8px;">${esc(tr('補正数:', 'Affixes:'))}</span>
            <input type="number" class="if-num-input" id="if-eq-min-aff" min="0" max="6" placeholder="${phMin}" value="${c.minAffixCount ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-eq-max-aff" min="0" max="6" placeholder="${phMax}" value="${c.maxAffixCount ?? ''}" />
          </div>
          <div class="if-row">
            <span>${esc(tr('最高ティアが T', 'Best Tier is T'))}</span>
            <input type="number" class="if-num-input" id="if-eq-best-most" min="0" max="5" placeholder="${escAttr(tr('例:2', 'e.g. 2'))}" value="${c.bestTierAtMost ?? ''}" />
            <span>${esc(tr('以上（良ティア含む）', 'or better'))}</span>
            <span style="margin-left:6px;">／ T</span>
            <input type="number" class="if-num-input" id="if-eq-best-least" min="0" max="5" placeholder="${escAttr(tr('例:4', 'e.g. 4'))}" value="${c.bestTierAtLeast ?? ''}" />
            <span>${esc(tr('以下のみ（低ティアのみ）', 'or worse only'))}</span>
          </div>
          <div class="if-row">
            <span>T</span>
            <input type="number" class="if-num-input" id="if-eq-ht-thresh" min="0" max="5" value="${c.highTierThreshold ?? 2}" style="width:48px;" />
            <select id="if-eq-ht-dir" class="tm-select" style="padding:3px 6px;font-size:11px;">
              <option value="or_better" ${c.highTierDir !== 'or_worse' ? 'selected' : ''}>${esc(tr('以上', 'or better'))}</option>
              <option value="or_worse" ${c.highTierDir === 'or_worse' ? 'selected' : ''}>${esc(tr('以下', 'or worse'))}</option>
            </select>
            <span>${esc(tr('の補正が', 'affixes:'))}</span>
            <input type="number" class="if-num-input" id="if-eq-ht-min" min="0" max="6" placeholder="${phMin}" value="${c.minHighTierCount ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-eq-ht-max" min="0" max="6" placeholder="${phMax}" value="${c.maxHighTierCount ?? ''}" />
            <span>${esc(tr('個', ''))}</span>
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-row" style="justify-content:space-between;">
            <span class="if-field-title">${esc(tr('指定補正を含む（複数選択可・未選択＝指定なし）', 'Includes Specific Affixes (Unchecked = Any)'))}</span>
            <span style="font-size:11px;">${esc(tr('うち ', 'At least '))}<input type="number" class="if-num-input" id="if-eq-req-min" min="1" max="6" value="${c.minMatchedAffixes ?? 1}" style="width:48px;" />${esc(tr(' 個以上一致', ' matched'))}</span>
          </div>
          <div class="if-check-grid">
            ${NS.EQUIP_AFFIX_POOL.map((a) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="requiredAffixes" value="${a.id}" ${(c.requiredAffixes || []).includes(a.id) ? 'checked' : ''} />${esc(getAffixLabel(a.id, a.label))}</label>`).join('')}
          </div>
        </div>
      `;
    } else if (draft.category === 'key') {
      condHtml = `
        <div class="if-field-group">
          <div class="if-field-title">${esc(tr('対象ミッション（未選択＝すべて）', 'Target Missions (Unchecked = Any)'))}</div>
          <div class="if-check-grid" style="max-height:66px;">
            ${Array.from({ length: 11 }, (_, i) => i + 1).map((m) => `<label class="if-chip-check"><input type="checkbox" data-if-num-arr="missionIds" value="${m}" ${(c.missionIds || []).includes(m) ? 'checked' : ''} />M${m}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">${esc(tr('ランク・補正ペア数条件（空欄＝指定なし）', 'Rank / Modifier Pair Conditions (Blank = Any)'))}</div>
          <div class="if-row">
            <span>${esc(tr('固定Rank:', 'Rank:'))}</span>
            <input type="number" class="if-num-input" id="if-key-min-rank" min="1" max="16" placeholder="${phMin}" value="${c.minRank ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-key-max-rank" min="1" max="16" placeholder="${phMax}" value="${c.maxRank ?? ''}" />
            <span style="margin-left:8px;">${esc(tr('最高到達Rankより', 'Below highest Rank by ≥'))}</span>
            <input type="number" class="if-num-input" id="if-key-below-hi" min="1" max="15" placeholder="${escAttr(tr('例:2', 'e.g. 2'))}" value="${c.belowHighestBy ?? ''}" />
            <span>${esc(tr('以上低い', ''))}</span>
          </div>
          <div class="if-row">
            <span>${esc(tr('補正ペア数:', 'Mod Pairs:'))}</span>
            <input type="number" class="if-num-input" id="if-key-min-mod" min="0" max="3" placeholder="${phMin}" value="${c.minModCount ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-key-max-mod" min="0" max="3" placeholder="${phMax}" value="${c.maxModCount ?? ''}" />
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">${esc(tr('不利側面を含む（いずれか1つでも付いていれば一致）', 'Includes Downside (Matches if any selected is present)'))}</div>
          <div class="if-check-grid" style="max-height:105px;">
            ${NS.KEY_DOWNSIDE_POOL.map((d) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="hasDownsides" value="${d.id}" ${(c.hasDownsides || []).includes(d.id) ? 'checked' : ''} />${esc(getKeyDownLabel(d.id, d.label))}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="if-field-title">${esc(tr('有利側面を含む（複数選択可・未選択＝指定なし）', 'Includes Upsides (Unchecked = Any)'))}</span>
            <span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;">
              <span>${esc(tr('うち ', 'At least '))}<input type="number" class="if-num-input" id="if-key-up-count" min="1" max="3" value="${c.minMatchedUpsides ?? 1}" style="width:48px;" />${esc(tr(' つ以上一致', ' matched'))}</span>
              <span>${esc(tr('数値 ', 'Value ≥ '))}<input type="number" class="if-num-input" id="if-key-up-min" min="0" max="500" placeholder="0" value="${c.minUpsideValue ?? ''}" style="width:58px;" />${esc(tr(' %以上', '%'))}</span>
            </span>
          </div>
          <div class="if-check-grid" style="max-height:105px;">
            ${NS.KEY_UPSIDE_POOL.map((u) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="hasUpsides" value="${u.id}" ${(c.hasUpsides || []).includes(u.id) ? 'checked' : ''} />${esc(getKeyUpLabel(u.id, u.label))}</label>`).join('')}
          </div>
        </div>
      `;
    } else if (draft.category === 'mod') {
      const modDefs = Object.values(NS.MOD_CATALOG || {});
      condHtml = `
        <div class="if-field-group">
          <div class="if-field-title">${esc(tr('対象MOD種別（未選択＝すべて）', 'Target MOD Types (Unchecked = Any)'))}</div>
          <div class="if-check-grid" style="max-height:170px;">
            ${modDefs.map((m) => `<label class="if-chip-check"><input type="checkbox" data-if-arr="typeIds" value="${m.id}" ${(c.typeIds || []).includes(m.id) ? 'checked' : ''} />${esc(getModField(m.id, 'name', m.name))}</label>`).join('')}
          </div>
        </div>
        <div class="if-field-group">
          <div class="if-field-title">${esc(tr('マス数条件（空欄＝指定なし）', 'Cell Size Condition (Blank = Any)'))}</div>
          <div class="if-row">
            <span>${esc(tr('マス数:', 'Cells:'))}</span>
            <input type="number" class="if-num-input" id="if-mod-min-cells" min="1" max="6" placeholder="${phMin}" value="${c.minCells ?? ''}" />
            <span>〜</span>
            <input type="number" class="if-num-input" id="if-mod-max-cells" min="1" max="6" placeholder="${phMax}" value="${c.maxCells ?? ''}" />
          </div>
        </div>
      `;
    }

    const rawDraftName = draft.name || '';
    const displayDraftName = rawDraftName && NS.i18n ? NS.i18n.trPhrase(rawDraftName) : rawDraftName;
    e.ifRuleEditor.innerHTML = `
      <div class="if-field-group">
        <div class="if-row">
          <span style="font-weight:800;">${esc(tr('ルール名:', 'Rule Name:'))}</span>
          <input type="text" id="if-ed-name" value="${escAttr(displayDraftName)}" data-orig-name="${escAttr(rawDraftName)}" data-orig-disp="${escAttr(displayDraftName)}" placeholder="${escAttr(tr('例: 低ティア装備を自動売却', 'e.g. Auto-sell low-tier equipment'))}" style="flex:1;min-width:160px;padding:4px 8px;border-radius:6px;border:1px solid #2d476d;background:#091324;color:#f3f8ff;font-size:12px;" />
        </div>
        <div class="if-row">
          <span>${esc(tr('カテゴリ:', 'Category:'))}</span>
          <select id="if-ed-cat" class="tm-select" style="padding:4px 8px;font-size:12px;">
            <option value="equip" ${draft.category === 'equip' ? 'selected' : ''}>${esc(tr('装備 (EQUIPMENT)', 'Equipment'))}</option>
            <option value="key" ${draft.category === 'key' ? 'selected' : ''}>${esc(tr('ミッションキー (KEY)', 'Mission Key'))}</option>
            <option value="mod" ${draft.category === 'mod' ? 'selected' : ''}>MOD</option>
          </select>
          <span style="margin-left:8px;">${esc(tr('動作:', 'Action:'))}</span>
          <select id="if-ed-action" class="tm-select" style="padding:4px 8px;font-size:12px;">
            <option value="keep" ${draft.action === 'keep' ? 'selected' : ''}>${esc(tr('保護 (KEEP・売却しない)', 'KEEP (Protect from sell)'))}</option>
            <option value="sell" ${draft.action === 'sell' ? 'selected' : ''}>${esc(tr('自動売却 (SELL)', 'SELL (Auto-sell)'))}</option>
          </select>
        </div>
      </div>
      ${condHtml}
      <div style="display:flex;gap:8px;margin-top:4px;">
        <button type="button" class="sg-confirm-btn" id="btn-if-save-rule" style="flex:1;padding:8px 14px;">
          ${esc(this.filterEditingRuleId ? tr('このルールを更新保存', 'Save Rule Changes') : tr('新しいルールとして追加', 'Add New Rule'))}
        </button>
        ${this.filterEditingRuleId ? `<button type="button" class="st-btn" id="btn-if-save-as-new">${esc(tr('複製して追加', 'Duplicate'))}</button>` : ''}
      </div>
    `;

    const collectDraftFromDom = () => {
      const cat = document.getElementById('if-ed-cat')?.value || 'equip';
      const action = document.getElementById('if-ed-action')?.value || 'sell';
      const nameEl = document.getElementById('if-ed-name');
      const curNameVal = nameEl?.value || '';
      const name =
        nameEl && curNameVal === nameEl.dataset.origDisp
          ? (nameEl.dataset.origName || curNameVal)
          : curNameVal;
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
          const htTh = numOrNull('if-eq-ht-thresh');
          const htDir = document.getElementById('if-eq-ht-dir')?.value === 'or_worse' ? 'or_worse' : 'or_better';
          cond.highTierThreshold = htTh !== null ? htTh : 2;
          if (htDir === 'or_worse') cond.highTierDir = 'or_worse';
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
          cond.minMatchedUpsides = Math.max(1, Math.min(3, numOrNull('if-key-up-count') || 1));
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
      let autoEnabled = false;
      if (payload.action === 'sell' && !eg.itemFilter.enabled) {
        eg.setItemFilterEnabled(true);
        autoEnabled = true;
      }
      if (this.filterEditingRuleId) {
        eg.updateItemFilterRule(this.filterEditingRuleId, payload);
        this.filterDraft = JSON.parse(JSON.stringify(eg.itemFilter.rules.find((r) => r.id === this.filterEditingRuleId)));
        this.showToast(
          autoEnabled
            ? tr('ルールを更新し、ドロップ自動売却を ON にしました', 'Rule updated & Auto-Sell Drops enabled')
            : tr('フィルタールールを更新しました', 'Filter rule updated'),
          'success'
        );
      } else {
        const created = eg.addItemFilterRule(payload);
        this.filterEditingRuleId = created.id;
        this.filterDraft = JSON.parse(JSON.stringify(created));
        this.showToast(
          autoEnabled
            ? tr('ルールを追加し、ドロップ自動売却を ON にしました', 'Rule added & Auto-Sell Drops enabled')
            : tr('フィルタールールを追加しました', 'Filter rule added'),
          'success'
        );
      }
      this.renderItemFilterModal();
      this.onDataChanged();
    });

    document.getElementById('btn-if-save-as-new')?.addEventListener('click', () => {
      const payload = collectDraftFromDom();
      let autoEnabled = false;
      if (payload.action === 'sell' && !eg.itemFilter.enabled) {
        eg.setItemFilterEnabled(true);
        autoEnabled = true;
      }
      const created = eg.addItemFilterRule(payload);
      this.filterEditingRuleId = created.id;
      this.filterDraft = JSON.parse(JSON.stringify(created));
      this.showToast(
        autoEnabled
          ? tr('ルールを複製追加し、ドロップ自動売却を ON にしました', 'Rule duplicated & Auto-Sell Drops enabled')
          : tr('ルールを複製して追加しました', 'Rule duplicated'),
        'success'
      );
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
      e.archiveProgressText.textContent = tr('収集 {0} / {1} ({2}%)', 'Collected {0} / {1} ({2}%)', [unlockedCount, totalCount, pct]);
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
    const rawCats =
      typeof NS.getArchiveCategories === 'function'
        ? NS.getArchiveCategories()
        : NS.ARCHIVE_CATEGORIES || [{ id: 'all', label: tr('すべて', 'All') }];
    const cats = rawCats.filter((c) => {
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
                ${esc(c.label)}${totalUnread > 0 ? ` <span style="color:#fde047;">NEW ${totalUnread}</span>` : ' (0)'}
              </button>
            `;
          }
          const catAll = c.id === 'all' ? allEntries : allEntries.filter((x) => x.category === c.id);
          const catUnlocked = catAll.filter((x) => unlockedSet.has(x.id)).length;
          const catUnread = eg.getUnreadArchiveCount(this.progression, c.id);
          return `
            <button type="button" class="st-btn ${active ? 'primary' : ''}" data-archive-cat="${c.id}" style="font-size:11px;padding:3px 9px;">
              ${esc(c.label)} (${catUnlocked}/${catAll.length})${catUnread > 0 ? ` <span style="color:#fde047;">+${catUnread}</span>` : ''}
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
      main: tr('機密', 'LOG'),
      comm: tr('通信', 'COMM'),
      scrap: tr('断片', 'FRAG'),
      protocol: tr('設計', 'SPEC'),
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
        let statusHtml = `<span style="font-size:9.5px;color:#64748b;">${esc(tr('🔒 未記録', '🔒 Locked'))}</span>`;
        if (unread) {
          statusHtml = '<span class="new-item-badge">NEW</span>';
        } else if (unlocked) {
          statusHtml = bossState && bossState.partial
            ? `<span style="font-size:9.5px;color:#fbbf24;font-weight:700;">${esc(tr('開戦のみ', 'Engaged'))}</span>`
            : `<span style="font-size:9.5px;color:#64748b;">${esc(tr('記録済', 'Logged'))}</span>`;
        }
        return `
          <button type="button" class="archive-row ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-archive-id="${log.id}" ${unlocked ? '' : 'disabled'}>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="font-size:10px;font-weight:800;color:${unlocked ? (log.accent || '#6ef7ff') : '#64748b'};">[${esc(catTag)}] ${esc(log.displayId || log.id)}</span>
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
          ? `<div class="st-empty-note">${tr('未読の新着記録はありません。<br>新たにボスと交戦・撃破したり、マイルストーンや設計図を解放するとここに表示されます。', 'No unread records.<br>New entries appear here when you engage/defeat bosses, complete milestones, or unlock blueprints.')}</div>`
          : `<div class="st-empty-note">${tr('このカテゴリにはまだ記録されたデータがありません。<br>条件（ボス撃破・マイルストーン達成・スターゲイザー/キーストーン取得など）を満たすと自動で記録されます。', 'No records unlocked in this category yet.<br>Entries unlock automatically as you defeat bosses, clear milestones, and allocate Stargazers/Keystones.')}</div>`;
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
      const rawPools =
        (currentLog.isUberBossComm ? NS.UBER_BOSS_BATTLE_LINES : NS.BOSS_BATTLE_LINES)?.[currentLog.bossMissionId] || null;
      // 旧セーブ互換：交戦済みなのに記録セリフが空の場合は開戦1本目だけ補完表示
      if (seenSet.size === 0 && (bossState.hasEnter || bossState.hasClear) && pools.enter && pools.enter.length > 0) {
        seenSet.add(pools.enter[0]);
      }

      const modeMeta = [
        { key: 'enter', label: tr('開戦', 'Engage'), color: currentLog.accent || '#5cf2ff' },
        { key: 'parry', label: tr('パリィ', 'Parry'), color: '#6ef7ff' },
        { key: 'broken', label: tr('ブレイク', 'Break'), color: '#ffe066' },
        { key: 'phase2', label: tr('後半移行', 'Phase 2'), color: '#ff7b54' },
        { key: 'playerHeal', label: tr('修復反応', 'Repair'), color: '#4ade80' },
        { key: 'defeat', label: tr('敗北時', 'Defeat'), color: '#f87171' },
        { key: 'victoryRepeat', label: tr('再討伐', 'Rematch'), color: '#c084fc' },
      ];

      let totalPoolCount = 0;
      const recordedRows = [];
      const displayedTexts = new Set();
      for (const mm of modeMeta) {
        const list = Array.isArray(pools[mm.key]) ? pools[mm.key] : [];
        const rawList = rawPools && Array.isArray(rawPools[mm.key]) ? rawPools[mm.key] : [];
        totalPoolCount += list.length;
        for (let i = 0; i < list.length; i++) {
          const line = list[i];
          const rawLine = rawList[i];
          const matched = seenSet.has(line) || (rawLine && seenSet.has(rawLine));
          if (matched && !displayedTexts.has(line)) {
            displayedTexts.add(line);
            if (rawLine) displayedTexts.add(rawLine);
            recordedRows.push({ label: mm.label, color: mm.color, text: line });
          }
        }
      }
      // 過去バージョンで記録されたセリフが残っている場合も漏れなく表示
      for (const line of seenSet) {
        if (!displayedTexts.has(line)) {
          displayedTexts.add(line);
          recordedRows.push({ label: tr('記録', 'Log'), color: '#94a3b8', text: line });
        }
      }

      const enterBlock = `
        <div style="border:1px solid rgba(92,242,255,0.22);border-left:3px solid ${esc(currentLog.accent || '#5cf2ff')};border-radius:8px;padding:12px 14px;background:rgba(10,22,42,0.55);display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:${esc(currentLog.accent || '#5cf2ff')};">${esc(tr('▶ 記録済み交戦通信 // RECORDED COMMS', '▶ RECORDED ENGAGEMENT COMMS'))}</span>
            <span style="font-size:10.5px;font-weight:800;color:#93c5fd;">${esc(tr('{0} / {1} 記録済', '{0} / {1} Logged', [recordedRows.length, Math.max(totalPoolCount, recordedRows.length)]))}</span>
          </div>
          ${
            recordedRows.length > 0
              ? recordedRows
                  .map(
                    (r) =>
                      `<div style="display:flex;align-items:baseline;gap:8px;"><span style="flex-shrink:0;font-size:10px;font-weight:800;color:${esc(r.color)};border:1px solid ${esc(r.color)}55;border-radius:4px;padding:1px 6px;">${esc(r.label)}</span><p style="margin:0;color:#dbeafe;">${esc(r.text)}</p></div>`
                  )
                  .join('')
              : `<p style="margin:0;color:#64748b;font-size:12.5px;">${esc(tr('戦闘中に表示された試験官の通信が自動で記録されます。', 'Examiner battle comms heard during combat are automatically logged here.'))}</p>`
          }
        </div>
      `;
      const clearBlock = bossState.hasClear
        ? `
          <div style="border:1px solid rgba(250,204,21,0.28);border-left:3px solid #ffe066;border-radius:8px;padding:12px 14px;background:rgba(28,22,10,0.45);display:flex;flex-direction:column;gap:8px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#ffe066;">${esc(tr('▶ 討伐時通信 // CLEAR COMM', '▶ DEFEAT COMM // CLEAR RECORD'))}</div>
            ${currentLog.clearSpeaker && currentLog.clearSpeaker !== currentLog.code ? `<div style="font-size:11px;color:#93c5fd;">${esc(currentLog.clearSpeaker)}</div>` : ''}
            ${(currentLog.clearLines || []).map((p) => `<p style="margin:0;color:#fff7d6;">${esc(p)}</p>`).join('')}
          </div>
        `
        : `
          <div style="border:1px dashed rgba(148,163,184,0.35);border-radius:8px;padding:14px 16px;background:rgba(15,23,42,0.55);display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#94a3b8;">${esc(tr('🔒 討伐時通信 // 未復号', '🔒 DEFEAT COMM // ENCRYPTED'))}</div>
            <div style="font-size:13px;color:#64748b;letter-spacing:0.08em;">████████████████████████████</div>
            <div style="font-size:12px;color:#93c5fd;">${esc(currentLog.clearHint || tr('対象ボスを撃破すると復号されます。', 'Defeat this boss to decrypt.'))}</div>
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
        <div style="font-size:11px;color:#8aa5c9;">RECORD: ${esc(currentLog.date)} ｜ ${esc(tr('解放条件:', 'Unlock:'))} ${esc(currentLog.unlockHint)}</div>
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
