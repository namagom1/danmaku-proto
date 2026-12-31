(function (NS) {
'use strict';

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ============================================================
// 専門用語マウスオーバー解説辞書（[]内の補足は用語集 glossaryData.js に記載）
// ============================================================
const TERM_TOOLTIP_DEFS = [
  // 1. 計算・補正ルール
  {
    key: 'inc_dec',
    title: '増加 / 減少',
    patterns: ['増加', '減少'],
    desc: '同じ種類の補正同士を加算して適用される。',
  },
  {
    key: 'more_less',
    title: '上昇 / 低下',
    patterns: ['上昇', '低下'],
    desc: '他のすべての補正と独立して乗算される。',
  },
  {
    key: 'base_attack',
    title: 'ベース攻撃力',
    patterns: ['ベース攻撃力'],
    desc: '装備しているその武器自体の基礎攻撃力に直接掛かるローカル補正。',
  },
  {
    key: 'base_attack_speed',
    title: 'ベース攻撃速度',
    patterns: ['ベース攻撃速度'],
    desc: '装備しているその武器自体の基礎攻撃速度に直接掛かるローカル補正。',
  },

  // 2. 武器・攻撃カテゴリ
  {
    key: 'melee_attack',
    title: '近接攻撃',
    patterns: ['近接攻撃', '近接'],
    desc: 'セイバーによる攻撃。',
  },
  {
    key: 'saber',
    title: 'セイバー',
    patterns: ['セイバー'],
    desc: '物理ダメージの扇状斬撃を行う近接武器。',
  },
  {
    key: 'light_wave',
    title: '光波',
    patterns: ['光波'],
    desc: 'セイバーの斬撃がエネルギーとして放たれ、50%低下したダメージを与える。',
  },
  {
    key: 'melee_arc',
    title: '近接攻撃角度',
    patterns: ['近接攻撃角度'],
    desc: 'セイバーがスイングされる角度。',
  },
  {
    key: 'gun',
    title: '機銃',
    patterns: ['機銃'],
    desc: '武器2スロットに装備する自動攻撃武器。ライフル、ミサイル、パルスが機銃に含まれる。',
  },
  {
    key: 'heat_weapon',
    title: '熱武器',
    patterns: ['熱武器'],
    desc: '攻撃ホールド中にエネルギーを消費して熱エリアを発生させる武器。ビームが熱武器に含まれる。',
  },
  {
    key: 'rifle',
    title: 'ライフル',
    patterns: ['ライフル'],
    desc: '直進する物理ダメージの弾丸を連射する機銃。',
  },
  {
    key: 'missile',
    title: 'ミサイル',
    patterns: ['ミサイル'],
    desc: '誘導する爆破ダメージの弾丸を発射する機銃。',
  },
  {
    key: 'pulse',
    title: 'パルス',
    patterns: ['パルス'],
    desc: '自機周囲に電磁ダメージの衝撃波を放つ機銃。',
  },
  {
    key: 'bullet',
    title: '弾丸',
    patterns: ['弾丸'],
    desc: 'ライフルやミサイルから発射される。',
  },
  {
    key: 'magazine_size',
    title: 'マガジンサイズ',
    patterns: ['マガジンサイズ', '最大マガジン'],
    desc: '機銃に装填できる弾丸の最大数。',
  },
  {
    key: 'base_radius',
    title: '基礎半径',
    patterns: ['基礎半径'],
    desc: 'エリアの大きさを示す。攻撃範囲のステータスの影響を受ける。',
  },
  {
    key: 'hit_damage',
    title: 'ヒット / ヒットダメージ',
    patterns: ['ヒットダメージ', 'ヒット'],
    desc: '着弾や斬撃の瞬間に直接発生する単発ダメージ。',
  },
  {
    key: 'dot_damage',
    title: '継続ダメージ',
    patterns: ['継続ダメージ'],
    desc: '熱エリアなど時間経過で継続的に発生するダメージ。ヒットではない。',
  },
  {
    key: 'self_damage',
    title: '自傷ダメージ',
    patterns: ['自傷ダメージ'],
    desc: '自機のスキルによって自身が受けるダメージ。',
  },
  {
    key: 'heat_area',
    title: '熱エリア',
    patterns: ['熱エリア'],
    desc: '範囲内の敵に毎秒熱ダメージを与え続ける領域。重複時は最も高いダメージが適用される。',
  },
  {
    key: 'heat_accel',
    title: '熱ダメージ加速',
    patterns: ['熱ダメージ加速', '加速'],
    desc: '熱ダメージの総ダメージを維持したまま、より短時間でダメージを与えるようになる補正。',
  },

  // 3. ダメージタイプ（属性）
  {
    key: 'physical_damage',
    title: '物理ダメージ',
    patterns: ['物理ダメージ'],
    desc: 'セイバーやライフル等の基本属性。ヒット時に5%の確率で「外傷」を蓄積させる。',
  },
  {
    key: 'explosive_damage',
    title: '爆破ダメージ',
    patterns: ['爆破ダメージ'],
    desc: 'ミサイルや爆発等の属性。ヒット時に5%の確率で「余波」を蓄積させる。',
  },
  {
    key: 'em_damage',
    title: '電磁ダメージ',
    patterns: ['電磁ダメージ'],
    desc: 'パルス等の属性。ヒット時に5%の確率で「帯磁」を蓄積させる。',
  },
  {
    key: 'thermal_damage',
    title: '熱ダメージ',
    patterns: ['熱ダメージ'],
    desc: 'ビームや熱エリア等の属性。継続ダメージとして毎秒ダメージを与える。',
  },

  // 4. 状態異常・デバフ・防御突破
  {
    key: 'ailment_threshold',
    title: '状態異常閾値',
    patterns: ['状態異常閾値'],
    desc: '状態異常が発動するために必要な蓄積量の上限。基礎は対象の最大ライフの20%。',
  },
  {
    key: 'ailment_buildup',
    title: '状態異常蓄積効率',
    patterns: ['状態異常蓄積効率', '蓄積効率'],
    desc: '与ダメージから状態異常の蓄積値へ変換される倍率。',
  },
  {
    key: 'ailment_avoid',
    title: '状態異常回避確率',
    patterns: ['状態異常回避確率'],
    desc: '敵から受ける状態異常の蓄積発生を確率で無効化する防御ステータス。',
  },
  {
    key: 'ailment',
    title: '状態異常',
    patterns: ['状態異常', '異常値'],
    desc: '対応属性の攻撃で異常値を蓄積させ、対象の閾値に達すると発動する特殊効果。外傷、帯磁、余波がある。',
  },
  {
    key: 'trauma',
    title: '外傷',
    patterns: ['外傷'],
    desc: '物理ダメージで蓄積。4秒間、ライフへの被ダメージが50%上昇する。',
  },
  {
    key: 'magnet',
    title: '帯磁',
    patterns: ['帯磁'],
    desc: '電磁ダメージで蓄積。4秒間、体幹ゲージへの被ダメージが50%上昇する。',
  },
  {
    key: 'aftershock',
    title: '余波',
    patterns: ['余波'],
    desc: '爆破ダメージで蓄積。発動時、対象とその周囲に、対象の最大ライフの5%の特殊爆発ダメージを与える。',
  },
  {
    key: 'meltdown',
    title: '融解',
    patterns: ['融解'],
    desc: '熱ダメージ中に4秒間付与され、被ダメージを上昇させるデバフ。',
  },
  {
    key: 'corrosion',
    title: '腐食',
    patterns: ['腐食'],
    desc: 'ヒット時に4秒間付与され、対象のダメージ軽減率を数値分除算するデバフ。',
  },
  {
    key: 'dr_penetration',
    title: 'ダメージ軽減貫通',
    patterns: ['ダメージ軽減貫通'],
    desc: '対象のダメージ軽減率から数値分減算してダメージを計算する。',
  },
  {
    key: 'fissure',
    title: '亀裂',
    patterns: ['亀裂'],
    desc: 'ヒット時に3秒間付与され、1スタックごとに被体幹ダメージを2%上昇させるデバフ。最大20スタック。個別に持続時間が管理される。',
  },

  // 5. 戦闘アクション・防御・クリティカル
  {
    key: 'posture',
    title: '体幹 / 体幹ダメージ',
    patterns: ['体幹ダメージ', '体幹ゲージ', '体幹'],
    desc: '敵の姿勢ゲージ（黄色）を削る値。0にすると敵がブレイク状態になる。',
  },
  {
    key: 'break',
    title: 'ブレイク / 対ブレイク倍率',
    patterns: ['対ブレイク倍率', 'ブレイク'],
    desc: '体幹ゲージを0にした無防備状態。ブレイク中は与ダメージに対ブレイク倍率が掛かる。',
  },
  {
    key: 'parry',
    title: 'パリィ',
    patterns: ['パリィ'],
    desc: 'シールド直後の短い受付時間に攻撃を受けると発動。被ダメージが0になり、弾丸を反射したり、体幹ゲージにダメージを与えたりすることができる。',
  },
  {
    key: 'guard',
    title: '防御 / 防御率',
    patterns: ['防御率', '防御'],
    desc: '右クリック長押し中のガード状態。正面からの攻撃ダメージを防御率（基礎50%、上限75%）だけ軽減する。エネルギーを消費する。',
  },
  {
    key: 'shield_diameter',
    title: 'シールド直径',
    patterns: ['シールド直径'],
    desc: 'シールドの直径に影響を与える。',
  },
  {
    key: 'shield_arc',
    title: 'シールド角度',
    patterns: ['シールド角度'],
    desc: 'シールドが展開される角度。',
  },
  {
    key: 'damage_reduction',
    title: 'ダメージ軽減',
    patterns: ['ダメージ軽減', '軽減'],
    desc: '受けるダメージを割合で軽減する防御ステータス（上限75%）。',
  },
  {
    key: 'dodge_invuln',
    title: '回避無敵時間',
    patterns: ['回避無敵時間'],
    desc: '回避開始直後に発生する、すべての攻撃をすり抜ける無敵時間。',
  },
  {
    key: 'dodge_cd_eff',
    title: '回避クールダウン効率',
    patterns: ['回避クールダウン効率'],
    desc: '再び回避が行えるようになるまでの時間に影響する。',
  },
  {
    key: 'evade_attack',
    title: '敵の攻撃を回避',
    patterns: ['敵の攻撃を回避'],
    desc: '回避の無敵時間中に敵の攻撃判定と重なり、被弾せずにすり抜けた場合に成立する条件。',
  },
  {
    key: 'repair',
    title: 'リペア',
    patterns: ['リペア'],
    desc: '1ミッションあたり3回まで使える、自機のライフを回復するアクション。',
  },
  {
    key: 'life_leech',
    title: 'ライフ吸収',
    patterns: ['ライフ吸収', '吸収'],
    desc: '与えたダメージの一定割合だけ自機のライフを回復する効果。',
  },
  {
    key: 'auto_regen',
    title: '自動回復',
    patterns: ['自動回復'],
    desc: '継続してライフやエネルギーを回復する。',
  },
  {
    key: 'reload_speed',
    title: 'リロード速度',
    patterns: ['リロード速度'],
    desc: 'リロードを完了させる速さ。',
  },
  {
    key: 'instant_reload',
    title: 'リロードが即時完了',
    patterns: ['リロードが即時完了'],
    desc: '即座に機銃の弾丸が装填される。',
  },
  {
    key: 'channeling',
    title: 'チャネリング',
    patterns: ['チャネリング'],
    desc: '近接攻撃ボタンを長押しして力を溜め続ける行動状態。',
  },
  {
    key: 'nearby',
    title: '自機周辺',
    patterns: ['自機周辺'],
    desc: '自機から距離 200px 以内の範囲。',
  },
  {
    key: 'crit_chance',
    title: 'クリティカル確率',
    patterns: ['ベースクリティカル確率', 'クリティカル確率'],
    desc: '武器等が持つベースクリティカル確率に影響を与える。',
  },
  {
    key: 'crit_mult',
    title: 'クリティカル倍率',
    patterns: ['クリティカル倍率'],
    desc: 'クリティカルが発生した時、ダメージが上昇する倍率（基礎150%）。',
  },
  {
    key: 'critical',
    title: 'クリティカル',
    patterns: ['クリティカル'],
    desc: 'ヒット時、クリティカルが発生すると、ダメージが上昇する。',
  },

  // 6. 基礎能力値（3属性）
  {
    key: 'attr_calc',
    title: '演算',
    patterns: ['演算'],
    desc: '5ごとに回避クールダウン効率+1%増加、10ごとにすべての攻撃速度+1%増加。',
  },
  {
    key: 'attr_drive',
    title: '駆動',
    patterns: ['駆動'],
    desc: '5ごとに最大エネルギー+5、10ごとにエネルギー回復量+1%増加。',
  },
  {
    key: 'attr_circ',
    title: '循環',
    patterns: ['循環'],
    desc: '5ごとに最大ライフ+5、10ごとに体幹ダメージ+1%増加。',
  },

  // 7. チャージ・固有スタック・召喚物
  {
    key: 'master_charge',
    title: '達人チャージ',
    patterns: ['達人チャージ'],
    desc: '1つごとに体幹ダメージと対ブレイク倍率が5%上昇する。最大3つ。被弾するとすべての達人チャージを失う。',
  },
  {
    key: 'champion_charge',
    title: '覇者チャージ',
    patterns: ['覇者チャージ'],
    desc: '1つごとに全攻撃速度と全攻撃範囲が5%上昇する。最大3つ。5秒以上獲得がないとすべての覇者チャージを失う。',
  },
  {
    key: 'iron_charge',
    title: '鉄人チャージ',
    patterns: ['鉄人チャージ'],
    desc: '1つごとにライフ回復量が5%上昇し、ダメージ軽減が+2%される。最大3つ。ライフが40%を下回るとすべての鉄人チャージを失う。',
  },
  {
    key: 'charge',
    title: 'チャージ',
    patterns: ['チャージ'],
    desc: '所有することで、種類に応じて有利な効果を自機に与える。',
  },
  {
    key: 'trigger_happy',
    title: 'トリガーハッピー',
    patterns: ['トリガーハッピー'],
    desc: '機銃を発射するたびに4秒間持続するバフを1スタック獲得し、1スタックごとに機銃攻撃速度とリロード速度が1%上昇する。個別に持続時間が管理される。',
  },
  {
    key: 'gale',
    title: '疾風',
    patterns: ['疾風'],
    desc: '敵の攻撃を回避した時に4秒間持続するバフを獲得し、移動速度・全攻撃速度・リロード速度が50%上昇する。',
  },
  {
    key: 'mental_scar',
    title: '心の傷',
    patterns: ['心の傷'],
    desc: 'ヒット時に1スタック獲得。1スタックごとに全ダメージ4%上昇する。ライフが40%を下回るとすべての心の傷スタックを失う。',
  },
  {
    key: 'incinerator',
    title: '焼却者',
    patterns: ['焼却者'],
    desc: 'スタックに応じて熱ダメージと消費エネルギーが大きく上昇。',
  },
  {
    key: 'overload',
    title: '過負荷',
    patterns: ['過負荷'],
    desc: 'すべてのダメージと体幹ダメージが20%上昇する。',
  },
  {
    key: 'adrenaline',
    title: 'アドレナリン',
    patterns: ['アドレナリン'],
    desc: 'すべてのダメージが15%上昇する。',
  },
  {
    key: 'avenger',
    title: '復讐者',
    patterns: ['復讐者'],
    desc: 'クリティカル確率が30%上昇する。',
  },
  {
    key: 'mirage',
    title: 'ミラージュ',
    patterns: ['ミラージュ'],
    desc: '自機と同じステータスを持ち、近くの敵に自動で攻撃を行う分身。60%低下したダメージを与える。',
  },
  {
    key: 'tornado',
    title: '竜巻',
    patterns: ['竜巻'],
    desc: 'その場に留まり短い間隔で近接ダメージを与える。',
  },
  {
    key: 'shadow',
    title: 'シャドウ',
    patterns: ['シャドウ'],
    desc: '近接攻撃時に敵の背後へ出現し、自機と同時に近接攻撃を行う影。',
  },
];

// 下線を付けない複合語（内包する短い語への誤マッチ防止）
const SKIP_PATTERNS_BY_LANG = {
  ja: ['チャージノヴァ', 'チャージ効率'],
  en: ['charge nova'],
  'zh-CN': ['蓄能新星', '充能新星', '充能效率', '蓄能效率'],
  'zh-TW': ['蓄能新星', '充能新星', '充能效率', '蓄能效率'],
  ko: ['차지 노바', '차지 효율'],
  de: ['charge nova', 'ladungsnova'],
  fr: ['charge nova', 'nova chargée'],
};

const matcherCache = Object.create(null);

function getActiveMatcher() {
  const lang = NS.i18n ? NS.i18n.getLang() : 'ja';
  if (matcherCache[lang]) return matcherCache[lang];

  const defMap = Object.create(null);
  const patternToKey = Object.create(null);
  const caseSensitivePatterns = Object.create(null);
  const allPatterns = [];
  const isJa = lang === 'ja';
  const isCjk = NS.i18n && typeof NS.i18n.isCjk === 'function' ? NS.i18n.isCjk() : isJa;
  const locDefs = !isJa && NS.i18n ? NS.i18n.getSection('termTooltips') : null;

  for (const baseDef of TERM_TOOLTIP_DEFS) {
    const ov = locDefs && locDefs[baseDef.key];
    const def = ov
      ? {
          key: baseDef.key,
          title: ov.title || baseDef.title,
          patterns: Array.isArray(ov.patterns) && ov.patterns.length > 0 ? ov.patterns : baseDef.patterns,
          desc: ov.desc || baseDef.desc,
          caseSensitive: Boolean(ov.caseSensitive),
        }
      : baseDef;
    defMap[def.key] = def;
    for (const pat of def.patterns) {
      const lookup = isJa ? pat : pat.toLowerCase();
      if (!patternToKey[lookup]) {
        patternToKey[lookup] = def.key;
        if (def.caseSensitive) {
          caseSensitivePatterns[lookup] = pat;
        }
        allPatterns.push(pat);
      }
    }
  }

  const skips = SKIP_PATTERNS_BY_LANG[lang] || [];
  for (const sp of skips) allPatterns.push(sp);

  allPatterns.sort((a, b) => b.length - a.length);
  const regexBody = allPatterns
    .map((p) => {
      const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!isCjk && /^[A-Za-z0-9]/.test(p) && /[A-Za-z0-9]$/.test(p)) {
        return `\\b${escaped}\\b`;
      }
      return escaped;
    })
    .join('|');
  const regex = new RegExp(regexBody, isCjk ? 'g' : 'gi');

  const built = { defMap, patternToKey, caseSensitivePatterns, regex, isJa, isCjk };
  matcherCache[lang] = built;
  return built;
}

/**
 * プレーンテキストをHTMLエスケープした上で、専門用語に下線スパンを付与する
 * @param {string} text
 * @param {boolean} [preserveNewlines=false]
 */
function highlightTerms(text, preserveNewlines = false) {
  const escaped = escHtml(text);
  const { patternToKey, caseSensitivePatterns, regex, isJa, isCjk } = getActiveMatcher();
  const replaced = escaped.replace(regex, (match) => {
    const lookup = isJa ? match : match.toLowerCase();
    const key = patternToKey[lookup];
    if (!key) return match;
    if (!isCjk && caseSensitivePatterns[lookup] && caseSensitivePatterns[lookup] !== match) {
      return match;
    }
    return `<span class="term-hl" data-term-key="${key}">${match}</span>`;
  });
  return preserveNewlines ? replaced.replace(/\n/g, '<br>') : replaced;
}

// ============================================================
// Alt長押し固定 ＆ 二次用語ツールチップ（#term-glossary-tooltip）制御
// ============================================================
let termSystemInited = false;
let altHeld = false;
let activeTermEl = null;
const altReleaseListeners = [];

function isAltPinned() {
  return altHeld;
}

function onAltRelease(fn) {
  if (typeof fn === 'function') altReleaseListeners.push(fn);
}

function getSecondaryTipEl() {
  let el = document.getElementById('term-glossary-tooltip');
  if (!el) {
    el = document.createElement('div');
    el.id = 'term-glossary-tooltip';
    el.className = 'hidden';
    document.body.appendChild(el);
  }
  return el;
}

function hideSecondaryTip() {
  activeTermEl = null;
  const el = document.getElementById('term-glossary-tooltip');
  if (el) el.classList.add('hidden');
}

function positionSecondaryTip(el, anchorRect, cx, cy) {
  const pad = 12;
  const rect = el.getBoundingClientRect();
  let left = (anchorRect ? anchorRect.right : cx) + 12;
  let top = anchorRect ? anchorRect.top - 6 : cy + 16;

  if (left + rect.width + pad > window.innerWidth) {
    left = (anchorRect ? anchorRect.left : cx) - rect.width - 12;
  }
  if (left < pad) {
    left = Math.min(window.innerWidth - rect.width - pad, Math.max(pad, cx - rect.width * 0.5));
  }
  if (top + rect.height + pad > window.innerHeight) {
    top = window.innerHeight - rect.height - pad;
  }
  if (top < pad) top = pad;

  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

function showSecondaryTipFor(termEl, cx, cy) {
  if (!termEl) {
    hideSecondaryTip();
    return;
  }
  const key = termEl.getAttribute('data-term-key');
  const { defMap } = getActiveMatcher();
  const def = key ? defMap[key] : null;
  if (!def) {
    hideSecondaryTip();
    return;
  }
  const el = getSecondaryTipEl();
  const kicker = NS.tr ? NS.tr('TERM // 用語解説', 'TERM // GLOSSARY') : 'TERM // 用語解説';
  el.innerHTML =
    `<div class="term-tip-kicker">${escHtml(kicker)}</div>` +
    `<div class="term-tip-title">${escHtml(def.title)}</div>` +
    `<div class="term-tip-desc">${escHtml(def.desc)}</div>`;
  el.classList.remove('hidden');
  positionSecondaryTip(el, termEl.getBoundingClientRect(), cx, cy);
}

function syncPinnedTooltipClasses(pinned) {
  const stTip = document.getElementById('st-tooltip');
  const uiTip = document.getElementById('ui-hover-tooltip');
  if (stTip) {
    const canPinSt = pinned && !stTip.classList.contains('hidden');
    stTip.classList.toggle('alt-pinned', canPinSt);
    const hint = stTip.querySelector('.tip-alt-hint');
    if (hint) {
      hint.textContent = canPinSt
        ? (NS.tr ? NS.tr('🔒 [Alt保持中] 下線の用語にカーソルで解説を表示', '🔒 [Alt Held] Hover underlined terms for details') : '🔒 [Alt保持中] 下線の用語にカーソルで解説を表示')
        : (NS.tr ? NS.tr('[Alt] 長押しで固定 → 下線用語にカーソルで解説', 'Hold [Alt] to pin → Hover underlined terms') : '[Alt] 長押しで固定 → 下線用語にカーソルで解説');
    }
  }
  if (uiTip) {
    const canPinUi = pinned && !uiTip.classList.contains('hidden');
    uiTip.classList.toggle('alt-pinned', canPinUi);
    const hint = uiTip.querySelector('.tip-alt-hint');
    if (hint) {
      hint.textContent = canPinUi
        ? (NS.tr ? NS.tr('🔒 [Alt保持中] 下線の用語にカーソルで解説を表示', '🔒 [Alt Held] Hover underlined terms for details') : '🔒 [Alt保持中] 下線の用語にカーソルで解説を表示')
        : (NS.tr ? NS.tr('[Alt] 長押しで固定 → 下線用語にカーソルで解説', 'Hold [Alt] to pin → Hover underlined terms') : '[Alt] 長押しで固定 → 下線用語にカーソルで解説');
    }
  }
}

function initTermTooltipSystem() {
  if (termSystemInited) return;
  termSystemInited = true;

  const hasVisiblePrimaryTooltip = () => {
    const stTip = document.getElementById('st-tooltip');
    const uiTip = document.getElementById('ui-hover-tooltip');
    return (
      (stTip && !stTip.classList.contains('hidden')) ||
      (uiTip && !uiTip.classList.contains('hidden'))
    );
  };

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Alt') {
      if (hasVisiblePrimaryTooltip()) {
        e.preventDefault();
      }
      if (!altHeld) {
        altHeld = true;
        syncPinnedTooltipClasses(true);
      }
    }
  });

  const releaseAlt = () => {
    if (!altHeld) return;
    altHeld = false;
    syncPinnedTooltipClasses(false);
    hideSecondaryTip();
    for (const fn of altReleaseListeners) {
      try {
        fn();
      } catch {
        // ignore
      }
    }
  };

  window.addEventListener('keyup', (e) => {
    if (e.key === 'Alt') releaseAlt();
  });

  window.addEventListener('blur', () => {
    releaseAlt();
  });

  document.addEventListener('mouseover', (e) => {
    const termEl = e.target && e.target.closest ? e.target.closest('.term-hl[data-term-key]') : null;
    if (!termEl) {
      if (activeTermEl) hideSecondaryTip();
      return;
    }
    // プライマリツールチップ（未固定）が同時に出ているカード上では重なりを防ぐ（Alt固定中またはツールチップ内なら表示）
    const inPinnedTip = Boolean(termEl.closest('#st-tooltip.alt-pinned, #ui-hover-tooltip.alt-pinned'));
    const inCardWithHoverTip = Boolean(termEl.closest('[data-tip-item-uid], [data-tip-html], [data-tip]'));
    const uiTip = document.getElementById('ui-hover-tooltip');
    const uiTipVisibleUnpinned = Boolean(uiTip && !uiTip.classList.contains('hidden') && !uiTip.classList.contains('alt-pinned'));
    if (!inPinnedTip && inCardWithHoverTip && uiTipVisibleUnpinned) {
      if (activeTermEl) hideSecondaryTip();
      return;
    }
    activeTermEl = termEl;
    showSecondaryTipFor(termEl, e.clientX, e.clientY);
  });

  document.addEventListener('mouseout', (e) => {
    if (!activeTermEl) return;
    const rel = e.relatedTarget;
    if (!rel || !activeTermEl.contains(rel)) {
      hideSecondaryTip();
    }
  });

  document.addEventListener('mousedown', (e) => {
    const inPinned = e.target && e.target.closest && e.target.closest('#st-tooltip.alt-pinned, #ui-hover-tooltip.alt-pinned');
    if (!inPinned) {
      hideSecondaryTip();
    }
  });
}

NS.TERM_TOOLTIP_DEFS = TERM_TOOLTIP_DEFS;
NS.highlightTerms = highlightTerms;
NS.initTermTooltipSystem = initTermTooltipSystem;
NS.isAltTooltipPinned = isAltPinned;
NS.onAltTooltipRelease = onAltRelease;
NS.hideTermTooltip = hideSecondaryTip;
NS.syncPinnedTooltipClasses = syncPinnedTooltipClasses;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTermTooltipSystem);
} else {
  initTermTooltipSystem();
}
})(window.DanmakuProto = window.DanmakuProto || {});
