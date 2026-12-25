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

  let activeTarget = null;
  const hide = () => {
    activeTarget = null;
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

  document.addEventListener('mouseover', (e) => {
    const target = e.target && e.target.closest ? e.target.closest('[data-tip-html], [data-tip]') : null;
    if (!target) {
      if (activeTarget) hide();
      return;
    }
    if (target === activeTarget) return;
    activeTarget = target;
    const html = target.getAttribute('data-tip-html');
    const txt = target.getAttribute('data-tip');
    if (html) tipEl.innerHTML = html;
    else if (txt) tipEl.textContent = txt;
    else {
      hide();
      return;
    }
    tipEl.classList.remove('hidden');
    position(e.clientX, e.clientY);
  });

  document.addEventListener('mousemove', (e) => {
    if (!activeTarget || tipEl.classList.contains('hidden')) return;
    if (!document.body.contains(activeTarget)) {
      hide();
      return;
    }
    position(e.clientX, e.clientY);
  });

  document.addEventListener('mouseout', (e) => {
    if (!activeTarget) return;
    const rel = e.relatedTarget;
    if (!rel || !activeTarget.contains(rel)) {
      hide();
    }
  });

  document.addEventListener('mousedown', () => hide());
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

    this.isKeyModalOpen = false;
    this.isKeyTutorialOpen = false;
    this.isMilestoneModalOpen = false;
    this.shopActiveTab = 'buy';
    this.garageSelectedSlot = 'weapon1';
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

      garagePaperdoll: document.getElementById('garage-paperdoll'),
      garageLoadoutBox: document.getElementById('garage-loadout-box'),
      garageInvTitle: document.getElementById('garage-inv-title'),
      garageList: document.getElementById('garage-list'),
      btnStartTraining: document.getElementById('btn-start-training'),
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
      tmMsRank: document.getElementById('tm-ms-rank'),
      btnTmCompleteMs: document.getElementById('btn-tm-complete-ms'),
      btnTmGrantSg: document.getElementById('btn-tm-grant-sg'),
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
    return this.isKeyModalOpen || this.isKeyTutorialOpen || this.isMilestoneModalOpen;
  }

  closeModals() {
    this.isKeyModalOpen = false;
    this.isKeyTutorialOpen = false;
    this.isMilestoneModalOpen = false;
    this.el.keyModal?.classList.add('hidden');
    this.el.keyTutorialModal?.classList.add('hidden');
    this.el.milestoneModal?.classList.add('hidden');
    document.getElementById('ui-hover-tooltip')?.classList.add('hidden');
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
      this.effects.playFocusToggle(false);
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
    e.keyFilterMission?.addEventListener('change', () => {
      this.keyFilterMission = Number(e.keyFilterMission.value) || 0;
      this.renderKeyModal();
    });
    e.keySortSelect?.addEventListener('change', () => {
      this.keySort = e.keySortSelect.value || 'rank_desc';
      this.renderKeyModal();
    });
    e.btnKeyModalEject?.addEventListener('click', () => {
      if (this.keyFilterMission > 0) this.endgame.ejectKeyForMission(this.keyFilterMission);
      else this.endgame.ejectAllKeys();
      this.renderKeyModal();
      this.onDataChanged();
    });

    e.btnOpenMilestones?.addEventListener('click', () => {
      this.effects.unlockAudio();
      this.openMilestoneModal();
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
        this.shopActiveTab = tab;
        this.renderShopModal();
      });
    });

    e.btnStartTraining?.addEventListener('click', () => {
      this.effects.unlockAudio();
      if (this.startTrainingMode) this.startTrainingMode();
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
        if (!this.endgame.isEquipmentEquipped(item.uid)) {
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
      const res = this.endgame.sellEquipment(Array.from(this.garageSelectedSellUids));
      if (res.soldCount > 0) {
        this.progression.addMoney(res.totalGold);
        this.garageSelectedSellUids.clear();
        this.effects.playFocusToggle(true);
        this.showToast(`装備 ${res.soldCount}個を売却（+$${res.totalGold.toLocaleString()}）`, 'success');
        this.renderGarageModal();
        this.onDataChanged();
      }
    });

    // テストメニュー拡張イベント
    const grantBigGold = (amt) => {
      this.progression.addMoney(amt);
      this.effects.playFocusToggle(true);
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
      this.effects.playFocusToggle(true);
      this.showToast(`生成＆挿入: ${this.endgame.getKeyDisplayName(key)}`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGenKeySet?.addEventListener('click', () => {
      for (const r of [1, 4, 8, 12, 16]) {
        this.endgame.createMissionKey(1, r);
        this.endgame.createMissionKey(9, r);
      }
      this.effects.playFocusToggle(true);
      this.showToast('M1/M9 キー (Rank I〜XVI) 計10個を生成！', 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmCompleteMs?.addEventListener('click', () => {
      const rank = Number(e.tmMsRank?.value) || 0;
      const achieved = this.endgame.forceCompleteRankMilestone(rank, this.progression, this.skillManager);
      if (rank === 0 && this.endgame.keys.length === 0) {
        this.endgame.createMissionKey(1, 1);
      }
      this.effects.playFocusToggle(true);
      const label = rank === 0 ? '通常 M1-M11' : `Rank ${NS.toRoman(rank)} M1-M11`;
      this.showToast(`${label} 達成！（新規マイルストーン ${achieved.length}件）`, 'success');
      this.renderTestEditors();
      this.onDataChanged();
    });

    e.btnTmGrantSg?.addEventListener('click', () => {
      this.endgame.stargazerPoints += 2;
      this.endgame._save();
      this.endgame._emit();
      this.effects.playFocusToggle(true);
      this.showToast(`スターゲイザーPt +2（現在 ${this.endgame.stargazerPoints} Pt）`, 'success');
      this.onDataChanged();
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
      this.effects.playFocusToggle(true);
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
    const sc = NS.getKeyRankScaling(keyObj.rank, keyObj.mods, keyObj.missionId);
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
    return (
      `<div class="tip-title">🔑 ${esc(MISSION_NAMES[keyObj.missionId] || `M${keyObj.missionId}`)} — Rank ${NS.toRoman(keyObj.rank)}</div>` +
      `<div class="tip-sub">敵HP x${sc.hpMult.toFixed(2)} / 攻撃 x${sc.damageMult.toFixed(2)} / 湧き上限+${sc.extraConcurrentMobs} / 報酬 x${sc.rewardMult.toFixed(2)}</div>` +
      modsHtml +
      `<div class="tip-sep"></div>` +
      `<div style="font-size:10.5px;color:#a5b4fc;">Rank ${NS.toRoman(keyObj.rank)} 制覇: ${clearedAtRank}/11（上位キー率 約${upPct}%）</div>`
    );
  }

  buildItemTooltipHtml(item) {
    if (!item) return '';
    const eg = this.endgame;
    const isWeapon = eg.isWeaponBaseId(item.baseId);
    const baseSpec = eg.getBaseCatalogItem(item.baseId);
    const effSpec = isWeapon ? eg.getEffectiveWeaponSpec(item) : null;
    const sellPrice = eg.getEquipmentSellPrice(item);

    let statLine = `<div class="tip-sub">${esc(baseSpec?.categoryLabel || item.slot)}</div>`;
    if (effSpec) {
      const enhMult = NS.getEnhanceDamageMult(item.enhanceLevel || 0);
      statLine =
        `<div class="tip-sub">${esc(effSpec.categoryLabel || '')} / ${esc(effSpec.damageTypeLabel || '')}</div>` +
        `<div style="font-size:11px;color:#cfe4ff;">ベース攻撃力: <b style="color:#ffe066;">${effSpec.damage.toFixed(1)}</b>` +
        (item.enhanceLevel > 0 ? ` (強化 x${enhMult.toFixed(2)})` : '') +
        (effSpec.localBaseSpeedPct > 0 ? ` / ベース攻速 +${effSpec.localBaseSpeedPct}%` : '') +
        `</div>`;
    }
    return (
      `<div class="tip-title">${esc(eg.getEquipmentDisplayName(item))}</div>` +
      statLine +
      `<div class="tip-sep"></div>` +
      this._buildAffixesHtml(item.affixes) +
      `<div class="tip-sep"></div>` +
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
    const showSg = endgameUnlocked || eg.stargazerPoints > 0;
    if (e.baseStargazerText) {
      e.baseStargazerText.classList.toggle('hidden', !showSg);
      e.baseStargazerText.textContent = `★ SG Pt: ${eg.stargazerPoints}`;
    }
    if (e.stSgPill) e.stSgPill.classList.toggle('hidden', !showSg);
    if (e.stSgValue) e.stSgValue.textContent = String(eg.stargazerPoints);

    if (e.btnOpenMilestones) {
      e.btnOpenMilestones.classList.toggle('hidden', !endgameUnlocked);
    }
    if (e.facilitySubMilestone) {
      const doneCount = NS.MILESTONE_DEFS.filter((m) => eg.isMilestoneCompleted(m.stage)).length;
      e.facilitySubMilestone.textContent = `達成 ${doneCount}/17`;
    }

    if (e.keySlotSection) {
      e.keySlotSection.classList.toggle('hidden', !endgameUnlocked);
    }
    if (!endgameUnlocked) return;

    const insertedList = eg.getInsertedKeysList();
    if (e.btnOpenKeyModal) e.btnOpenKeyModal.textContent = `キー管理 (${eg.keys.length})`;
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
              `<span class="key-mod-chip" data-tip-html="${escAttr(this.buildKeyTooltipHtml(k))}" style="cursor:help;border-color:#c084fc;">` +
              `<b style="color:#f3e8ff;">M${k.missionId}</b> <span class="key-rank-pill">Rank ${NS.toRoman(k.rank)}</span>` +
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
        const modCnt = k.mods?.length || 0;
        const tipHtml = this.buildKeyTooltipHtml(k);
        return `
          <div class="equip-inv-card ${isIns ? 'equipped' : ''}" data-tip-html="${escAttr(tipHtml)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="color:#f3e8ff;font-size:12.5px;">🔑 ${esc(MISSION_NAMES[k.missionId] || `M${k.missionId}`)}</strong>
              <span class="key-rank-pill">Rank ${NS.toRoman(k.rank)}</span>
            </div>
            <div style="font-size:10.5px;color:#9bb6d9;">補正 ${modCnt}組（カーソルで詳細）</div>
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
          this.endgame.ejectKeyForMission(k.missionId);
          this.effects.playFocusToggle(false);
        } else {
          this.endgame.insertKey(uid);
          this.effects.playFocusToggle(true);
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
      this.el.milestoneSummaryBox.innerHTML =
        `★ SG Pt: <b>${eg.stargazerPoints}</b>  ／  強化上限: <b>${capTxt}</b>  ／  ロードアウト: <b>${b.loadoutSlots}枠</b>  ／  ` +
        `装備率+${b.equipDropPct}% ・ MOD率+${b.modDropPct}% ・ 金+${b.goldGainPct}%`;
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
    if (e.shopMoneyText) e.shopMoneyText.textContent = `所持金: $${prog.money.toLocaleString()}`;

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

    if ((this.shopActiveTab === 'enhance' && !enhUnlocked) || (this.shopActiveTab === 'mods' && !modUnlocked)) {
      this.shopActiveTab = 'buy';
    }

    document.querySelectorAll('[data-shop-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.shopTab === this.shopActiveTab);
    });

    if (!e.shopTabContent) return;
    if (this.shopActiveTab === 'buy') this._renderShopBuyTab(e.shopTabContent);
    else if (this.shopActiveTab === 'enhance') this._renderShopEnhanceTab(e.shopTabContent);
    else this._renderShopModsTab(e.shopTabContent);
  }

  _renderShopBuyTab(container) {
    const prog = this.progression;
    const renderCard = (item) => {
      const owned = prog.ownedEquipment.has(item.id);
      const canBuy = !owned && prog.money >= item.price;
      const tipHtml =
        `<div class="tip-title">${esc(item.name)}</div>` +
        `<div class="tip-sub">${esc(item.categoryLabel)} / ${esc(item.damageTypeLabel)}</div>` +
        `<div>${esc(item.desc)}</div>` +
        `<div class="tip-sep"></div>` +
        this.buildWeaponStatsHtml(item, false);
      return `
        <div class="equip-card ${owned ? 'owned' : ''}" data-tip-html="${escAttr(tipHtml)}">
          <div class="equip-info">
            <div class="equip-title-row" style="margin:0;">
              <strong>${esc(item.shortName || item.name)}</strong>
              <span class="equip-type-pill">${esc(item.categoryLabel)}</span>
              <span class="equip-type-pill dmg">${esc(item.damageTypeLabel)}</span>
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
      `<div class="garage-section-label">MAIN WEAPONS（カーソルで詳細）</div>` +
      shopMainItems.map(renderCard).join('') +
      `<div class="garage-section-label">SUB WEAPONS</div>` +
      shopSubItems.map(renderCard).join('');

    container.querySelectorAll('[data-buy-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.buyEquip;
        const res = prog.buyEquipment(id);
        if (res.ok) {
          this.endgame.ensureBaseWeaponOwned(id);
          this.effects.unlockAudio();
          this.effects.playFocusToggle(true);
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
      <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:8px;background:rgba(14,26,46,0.9);border:1px solid #2b4770;font-size:12px;" data-tip="強化+1ごとにベース攻撃力が15%複利上昇。+5まで20%刻みで成功率低下、+6以降は除算低下（0にはならない）。失敗しても消失しません。">
        <strong style="color:#ffe066;">${capLabel}</strong>
        <span style="color:#8fb0d8;font-size:11px;cursor:help;">ベース攻撃 +15%/複利 (?)</span>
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

        return `
          <div class="equip-card ${eqSlot ? 'equipped' : ''}" data-tip-html="${escAttr(this.buildItemTooltipHtml(item))}">
            <div class="equip-info" style="flex:1;">
              <div class="equip-title-row" style="margin:0;">
                <strong>${esc(eg.getEquipmentDisplayName(item))}</strong>
                ${eqSlot ? `<span class="equip-type-pill">装備中</span>` : ''}
                <span style="font-size:11.5px;color:#9ec5ea;">攻撃 ${specNow ? specNow.damage.toFixed(1) : '0'} → <b style="color:#ffe066;">${nextBaseDmg.toFixed(1)}</b></span>
                <span style="font-size:11.5px;color:${rate >= 60 ? '#6ee7b7' : rate >= 20 ? '#ffe066' : '#ff7b89'};">成功率 ${rate}%</span>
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
          this.effects.playFocusToggle(true);
          this.showToast(`★ 強化成功！ ${eg.getEquipmentDisplayName(res.item)}`, 'success');
        } else {
          this.effects.playLowEnergy();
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
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:6px 10px;border-radius:8px;background:rgba(20,14,38,0.9);border:1px solid #4c2d73;font-size:12px;">
        <span style="color:#e9d5ff;font-weight:800;" data-tip="出撃すると品揃えとリロール費用が自動リセットされます。手動リロールは毎回コスト+30%。">MOD販売（6種 / カーソルで効果）</span>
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
        const canBuy = !offer.sold && prog.money >= offer.price;
        const tipHtml =
          `<div class="tip-title" style="color:${def.color};">${esc(def.name)} (${offer.cellCount}マス)</div>` +
          `<div>${esc(NS.getModEffectSummary(fakeInst))}</div>`;
        return `
          <div class="equip-inv-card" style="${offer.sold ? 'opacity:0.45;' : ''}" data-tip-html="${escAttr(tipHtml)}">
            <div class="mod-inv-top">
              ${this.buildModShapePreviewHtml(offer.shape, def.color)}
              <div class="mod-inv-info">
                <span class="mod-inv-name" style="color:${def.color};">${esc(def.name)}</span>
                <div><span class="mod-size-pill">${offer.cellCount}マス</span></div>
              </div>
            </div>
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
        this.effects.playFocusToggle(true);
        this.renderShopModal();
        this.onDataChanged();
      }
    });

    container.querySelectorAll('[data-buy-mod-offer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = eg.buyModShopOffer(btn.dataset.buyModOffer, prog, this.modManager);
        if (res.ok) {
          const def = NS.MOD_CATALOG[res.mod.typeId];
          this.effects.unlockAudio();
          this.effects.playFocusToggle(true);
          this.showToast(`購入: ${def?.name || res.mod.typeId}`, 'success');
          this.renderShopModal();
          this.onDataChanged();
        }
      });
    });
  }

  // ==========================================================
  // PoE風ガレージ（スッキリ最小文字数＋ホバー詳細チップ）
  // ==========================================================
  _getFilteredGarageItems() {
    const eg = this.endgame;
    const isDualGun = Boolean(this.getSkillStats()?.dualGunOnly);
    const slot = this.garageSelectedSlot;
    const terms = this.garageFilterQuery.trim().toLowerCase().split(/[\s　]+/).filter(Boolean);

    let items = eg.equipment.filter((item) => {
      if (slot === 'weapon1' && isDualGun) return item.slot === 'weapon2';
      return item.slot === slot;
    });

    items = items.filter((item) => {
      const count = item.affixes?.length || 0;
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
        const hay = `${name} ${affixTxt}`.toLowerCase();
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

  _buildAffixesHtml(affixes) {
    if (!Array.isArray(affixes) || affixes.length === 0) {
      return '<div style="font-size:10.5px;color:#6c84a8;">補正なし</div>';
    }
    return affixes
      .map((a) => {
        const def = NS.EQUIP_AFFIX_MAP[a.id];
        const isLocal = Boolean(def?.isLocal);
        const t = a.tier || 5;
        return `<div class="affix-line ${isLocal ? 'local' : ''}"><span class="tier-badge t${t}">T${t}</span><span>${esc(NS.formatEquipAffix(a))}</span></div>`;
      })
      .join('');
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
    const isDualGun = Boolean(this.getSkillStats()?.dualGunOnly);

    if (e.garagePaperdoll) {
      const slotMeta = [
        { id: 'weapon1', title: isDualGun ? '武器1 [機銃]' : '武器1', icon: '⚔', full: false },
        { id: 'weapon2', title: '武器2 (機銃)', icon: '🔫', full: false },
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
          const tierCls = affixCnt >= 6 ? 'tier-6' : bestT <= 3 ? `tier-${bestT}` : '';
          const isWeaponSlot = sm.id === 'weapon1' || sm.id === 'weapon2';
          const modUsed = item && isWeaponSlot ? this.modManager.getUsedCellCount(item.baseId) : 0;
          const tipAttr = item ? `data-tip-html="${escAttr(this.buildItemTooltipHtml(item))}"` : '';

          return `
            <div class="paperdoll-slot ${sm.full ? 'full-row' : ''} ${tierCls} ${isSel ? 'active-slot' : ''}" data-select-slot="${sm.id}" ${tipAttr}>
              <div class="paperdoll-slot-kicker">
                <span>${sm.icon} ${esc(sm.title)}</span>
                ${isSel ? '<span style="color:#ffe066;">●</span>' : ''}
              </div>
              <div class="paperdoll-slot-name">
                ${item ? esc(eg.getEquipmentDisplayName(item)) : '<span style="color:#6c84a8;">未装備</span>'}
              </div>
              <div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:2px;">
                ${item ? this._buildTierPipsHtml(item.affixes) : ''}
              </div>
              ${
                item && isWeaponSlot
                  ? `<div class="paperdoll-slot-actions">
                      <button type="button" class="st-btn" data-open-mod-weapon="${item.baseId}" style="padding:2px 8px;font-size:10.5px;border-color:#c084fc;color:#e9d5ff;">
                        MOD ${modUsed}/8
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
          if (ev.target.closest('[data-open-mod-weapon]')) return;
          this.garageSelectedSlot = card.dataset.selectSlot;
          this.garageSelectedSellUids.clear();
          this.effects.playFocusToggle(true);
          this.renderGarageModal();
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

    // ロードアウト枠（未解放時は非表示）
    if (e.garageLoadoutBox) {
      const maxSlots = eg.getMaxLoadoutSlots();
      e.garageLoadoutBox.classList.toggle('hidden', maxSlots <= 0);
      if (maxSlots > 0) {
        let rowsHtml = '';
        for (let i = 0; i < maxSlots; i++) {
          const lo = eg.loadouts[i];
          rowsHtml += `
            <div class="loadout-row">
              <span style="font-weight:800;color:${lo ? '#e6f2ff' : '#6c84a8'};">${lo ? esc(lo.name) : `Slot ${i + 1}`}</span>
              <div style="display:flex;gap:5px;">
                <button type="button" class="st-btn" data-save-loadout="${i}" style="padding:2px 8px;font-size:10.5px;">保存</button>
                <button type="button" class="st-btn primary" data-load-loadout="${i}" ${lo ? '' : 'disabled'} style="padding:2px 8px;font-size:10.5px;">読込</button>
              </div>
            </div>
          `;
        }
        e.garageLoadoutBox.innerHTML = `<div class="tm-section-title">LOADOUT (${maxSlots}/6)</div>${rowsHtml}`;

        e.garageLoadoutBox.querySelectorAll('[data-save-loadout]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.saveLoadout);
            eg.saveLoadout(idx);
            this.effects.playFocusToggle(true);
            this.showToast(`ロードアウト #${idx + 1} 保存`, 'success');
            this.renderGarageModal();
          });
        });
        e.garageLoadoutBox.querySelectorAll('[data-load-loadout]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.loadLoadout);
            const res = eg.applyLoadout(idx, isDualGun);
            if (res.ok) {
              this.effects.playFocusToggle(true);
              this.showToast(`ロードアウト #${idx + 1} 読込`, 'success');
              this.renderGarageModal();
              this.onDataChanged();
            }
          });
        });
      }
    }

    const items = this._getFilteredGarageItems();
    const slotInfo = NS.EQUIP_SLOTS.find((s) => s.id === this.garageSelectedSlot);
    if (e.garageInvTitle) {
      e.garageInvTitle.textContent = `${slotInfo ? slotInfo.shortLabel : this.garageSelectedSlot} (${items.length}) — カーソルで詳細`;
    }
    if (e.btnGarageToggleSell) {
      e.btnGarageToggleSell.textContent = `売却: ${this.garageSellMode ? 'ON' : 'OFF'}`;
      e.btnGarageToggleSell.classList.toggle('danger', this.garageSellMode);
    }
    if (e.garageBulkSellBar) {
      e.garageBulkSellBar.classList.toggle('hidden', !this.garageSellMode);
      let sumGold = 0;
      for (const uid of this.garageSelectedSellUids) {
        sumGold += eg.getEquipmentSellPrice(eg.getEquipmentByUid(uid));
      }
      if (e.garageSellCountText) {
        e.garageSellCountText.textContent = `選択: ${this.garageSelectedSellUids.size}個 (+$${sumGold.toLocaleString()})`;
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
        const isSellSel = this.garageSelectedSellUids.has(item.uid);
        const sellPrice = eg.getEquipmentSellPrice(item);
        const isWeapon = eg.isWeaponBaseId(item.baseId);
        const effSpec = isWeapon ? eg.getEffectiveWeaponSpec(item) : null;
        const tipHtml = this.buildItemTooltipHtml(item);

        return `
          <div class="equip-inv-card ${isEquippedHere ? 'equipped' : ''} ${isSellSel ? 'sell-selected' : ''} ${(item.affixes?.length || 0) >= 6 ? 'six-affix' : ''}" data-card-uid="${item.uid}" data-tip-html="${escAttr(tipHtml)}">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="font-size:12.5px;color:#f3f8ff;">${esc(eg.getEquipmentDisplayName(item))}</strong>
              <div style="display:flex;gap:4px;align-items:center;">
                ${item.isNew ? '<span class="new-item-badge">NEW</span>' : ''}
                ${eqSlot ? '<span class="equip-type-pill">装備中</span>' : ''}
              </div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <div style="display:flex;gap:3px;flex-wrap:wrap;">${this._buildTierPipsHtml(item.affixes)}</div>
              ${effSpec ? `<span style="font-size:10.5px;color:#ffe066;font-weight:800;">ATK ${effSpec.damage.toFixed(1)}</span>` : ''}
            </div>
            <div style="display:flex;gap:6px;margin-top:auto;align-items:center;">
              ${
                this.garageSellMode
                  ? `<button type="button" class="st-btn ${isSellSel ? 'danger' : ''}" data-toggle-sell-uid="${item.uid}" ${eqSlot ? 'disabled' : ''} style="flex:1;">
                      ${eqSlot ? '装備中' : isSellSel ? `✓ 売却 ($${sellPrice})` : `選択 ($${sellPrice})`}
                    </button>`
                  : `<button type="button" class="st-btn ${isEquippedHere ? '' : 'primary'}" data-equip-uid="${item.uid}" ${isEquippedHere ? 'disabled' : ''} style="flex:1;">
                      ${isEquippedHere ? '装備中' : '装備'}
                    </button>
                    ${!eqSlot ? `<button type="button" class="st-btn" data-quick-sell-uid="${item.uid}">$${sellPrice}</button>` : ''}`
              }
            </div>
          </div>
        `;
      })
      .join('');

    e.garageList.querySelectorAll('[data-equip-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = eg.equipItemToSlot(this.garageSelectedSlot, btn.dataset.equipUid, isDualGun);
        if (res.ok) {
          this.effects.playFocusToggle(true);
          this.renderGarageModal();
          this.onDataChanged();
        }
      });
    });

    e.garageList.querySelectorAll('[data-quick-sell-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = eg.sellEquipment([btn.dataset.quickSellUid]);
        if (res.soldCount > 0) {
          this.progression.addMoney(res.totalGold);
          this.effects.playFocusToggle(true);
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
}

NS.MISSION_NAMES = MISSION_NAMES;
NS.EndgameUIController = EndgameUIController;
})(window.DanmakuProto = window.DanmakuProto || {});
