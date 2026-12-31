// ============================================================
// Korean Locale Pack — Game Systems (UNDELIVERED 2232)
// Registers under DanmakuProto.i18n.registerLocale('ko', 'systems', ...)
// ============================================================
(function (NS) {
'use strict';

if (!NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

// Shared formatters for frame implicits & unique mod fallback lookup
const IMPLICIT_FMTS = {
  moveSpeed: (v) => `이동 속도 ${v}% 증가`,
  dodgeCooldownEff: (v) => `회피 재사용 대기시간 회복 속도 ${v}% 증가`,
  dodgeInvuln: (v) => `회피 무적 시간 ${v}% 증가`,
  maxEnergy: (v) => `최대 에너지 ${v}% 증가`,
  energyRegen: (v) => `에너지 회복 속도 ${v}% 증가`,
  maxHp: (v) => `최대 생명력 ${v}% 증가`,
  lifeRegenPctPerSec: (v) => `초당 최대 생명력의 ${v}% 재생`,
};

function formatFrameImplicit(defaultId, v) {
  if (v && typeof v === 'object' && v.id) {
    const fn = IMPLICIT_FMTS[v.id];
    if (fn) return fn(v.value);
    return `${v.id}: ${v.value}`;
  }
  const fn = IMPLICIT_FMTS[defaultId];
  return fn ? fn(v) : String(v);
}

NS.i18n.registerLocale('ko', 'systems', {
  // ----------------------------------------------------------
  // Skill Tree Themes (SKILL_THEMES)
  // ----------------------------------------------------------
  themes: {
    gun_dodge: '기관총 / 회피',
    melee_parry: '근접 공격 / 패링',
    dot_sustain: '지속 피해 / 생존 / 회복',
    boundary_12: '경계축 12시',
    boundary_4: '경계축 4시',
    boundary_8: '경계축 8시',
  },

  // ----------------------------------------------------------
  // Damage Types (DAMAGE_TYPES)
  // ----------------------------------------------------------
  damageTypes: {
    physical: '물리',
    explosive: '폭발',
    em: '전자기',
    thermal: '열',
  },

  // ----------------------------------------------------------
  // Core Attributes (ATTRIBUTE_DEFS)
  // ----------------------------------------------------------
  attributes: {
    calc: {
      label: '연산',
      desc: '5당 회피 재사용 대기시간 회복 속도 1% 증가 / 10당 모든 공격 속도 1% 증가',
    },
    drive: {
      label: '구동',
      desc: '5당 최대 에너지 +5 / 10당 에너지 회복 속도 1% 증가',
    },
    circ: {
      label: '순환',
      desc: '5당 최대 생명력 +5 / 10당 체간 피해 1% 증가',
    },
  },

  // ----------------------------------------------------------
  // Equipment Slots (EQUIP_SLOTS + main/sub)
  // ----------------------------------------------------------
  slots: {
    weapon1: '무기 1',
    weapon2: '무기 2',
    wing: '날개',
    booster: '부스터',
    core: '시스템 코어',
    main: '주무기',
    sub: '기관총',
  },

  slotShort: {
    weapon1: '무기 1 (주무기)',
    weapon2: '무기 2 (기관총)',
    wing: '날개',
    booster: '부스터',
    core: '시스템 코어',
  },

  // ----------------------------------------------------------
  // Main & Auto Gun Weapons (MAIN_WEAPON_CATALOG + EQUIPMENT_CATALOG)
  // ----------------------------------------------------------
  weapons: {
    saber: {
      name: '세이버 (SABER)',
      shortName: '세이버',
      categoryLabel: '근접 공격 (주무기)',
      damageTypeLabel: '물리 피해',
      desc: '[근접 공격 / 주무기 슬롯] 전방에 넓은 부채꼴 참격을 날립니다. 물리 피해를 주며, 브레이크 상태인 적에게 막대한 피해를 입힙니다.',
      flavor: '"칼날이 이가 나가면 갈아 끼우면 그만이다. 중요한 건 끝까지 파고드는 각력이다." (구동 부문 시제 메모 / 4,813,550일 전)',
    },
    beam: {
      name: '빔 (BEAM)',
      shortName: '빔',
      categoryLabel: '열 무기 (주무기 슬롯)',
      damageTypeLabel: '열 피해',
      desc: '[열 무기 / 주무기 슬롯] 공격을 길게 눌러 에너지를 지속적으로 소모하며 커서 또는 록온 대상 방향으로 열 구역 빔을 투사합니다. 범위 안의 적은 초당 열 피해를 받으며, 벗어나면 빠르게 감쇠합니다.',
      flavor: '"조준선만 맞물리면 장갑 두께 따위는 의미를 잃는다." (순환 부문 열역학 팀 / 4,813,210일 전)',
    },
    rifle: {
      name: '라이플 (RIFLE)',
      shortName: '라이플',
      categoryLabel: '기관총',
      damageTypeLabel: '물리 피해',
      desc: '[초기 장비 / 기관총 / 자동 사격] 록온이나 커서와 무관하게 가장 가까운 적에게 자동으로 사격합니다. 물리 피해를 줍니다.',
      flavor: '"가장 오래되고 가장 믿음직한 실탄이다. 마지막 한 발까지 배신하지 않지." (정비 주임 타니모토 / 4,812,774일 전)',
    },
    missile_pod: {
      name: '미사일 (MISSILE)',
      shortName: '미사일',
      categoryLabel: '기관총',
      damageTypeLabel: '폭발 피해',
      desc: '[기관총 / 자동 사격] 사거리 내 적들에게 탄창 전체를 자동으로 다중 록온하여 일제 발사합니다(단일 적에게는 전탄 집중). 폭발 피해를 줍니다.',
      flavor: '"유도 칩은 내가 손수 튜닝했어. 소중히 다뤄 줘." (신입 정비사 모리타 / 4,813,041일 전)',
    },
    pulse_emitter: {
      name: '펄스 (PULSE)',
      shortName: '펄스',
      categoryLabel: '기관총',
      damageTypeLabel: '전자기 피해',
      desc: '[기관총 / 자동 사격] 사거리 안에 적이 들어오면 기체 주변으로 원형 충격파를 자동 방출합니다. 전자기 피해를 줍니다.',
      flavor: '"영거리에서 쏘면 시야가 온통 파랗게 물든다. 그래도 그 강철 선배를 입 다물게 할 수 있는 건 이것뿐이었지." (3,910,204일 전)',
    },
  },

  // ----------------------------------------------------------
  // Frame Equipment (FRAME_EQUIPMENT_CATALOG + FRAME_IMPLICIT_DEFS)
  // ----------------------------------------------------------
  frames: {
    wing_std: {
      name: '윙 프레임',
      shortName: '날개',
      slotLabel: '날개',
      categoryLabel: '날개 (프레임)',
      desc: '자세 제어와 공력 밸런스를 관장하는 표준 날개 유닛. 장비 옵션을 통해 기동성과 전투 성능을 끌어올립니다.',
      flavor: '"무인 시험 공역을 가르기 위해 절삭 가공된 표준 공력 프레임."',
      implicitLabel: '이동 속도 / 회피 재사용 대기시간 회복 속도',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeCooldownEff: IMPLICIT_FMTS.dodgeCooldownEff,
      },
    },
    wing_aero: {
      name: '에어로 블레이드 날개',
      shortName: '에어로 날개',
      slotLabel: '날개',
      categoryLabel: '날개 (프레임)',
      desc: '고기동 전투에 특화 설계된 후퇴익 날개. 다채로운 전투 능력치 보너스를 탑재합니다.',
      flavor: '"궤도 시설엔 바람 한 점 불지 않지만, 이 예리한 후퇴익은 누군가 아직 하늘을 기억하고 있었음을 증명한다." (4,812,600일 전)',
      implicitLabel: '이동 속도 / 회피 무적 시간',
      implicitFmt: (v) => formatFrameImplicit('moveSpeed', v),
      implicits: {
        moveSpeed: IMPLICIT_FMTS.moveSpeed,
        dodgeInvuln: IMPLICIT_FMTS.dodgeInvuln,
      },
    },
    booster_std: {
      name: '스러스터 부스터',
      shortName: '부스터',
      slotLabel: '부스터',
      categoryLabel: '부스터 (프레임)',
      desc: '고출력 추진 유닛. 회피, 에너지 순환, 공격 속도 등 다양한 보너스를 탑재합니다.',
      flavor: '"과열 경고등? 너무 눈부셔서 테이프로 가려 뒀어." (정비 주임 타니모토 / 4,812,415일 전)',
      implicitLabel: '최대 에너지 / 에너지 회복 속도',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    booster_ion: {
      name: '이온 추진 유닛',
      shortName: '이온 부스터',
      slotLabel: '부스터',
      categoryLabel: '부스터 (프레임)',
      desc: '고효율 이온 부스터. 장기전이 이어지는 엔드게임 교전에 적합한 프레임 장비입니다.',
      flavor: '"장거리 항행을 위해 제작된 고효율 추진기. ******일이 지난 지금도 출력은 전혀 떨어지지 않았다."',
      implicitLabel: '최대 에너지 / 에너지 회복 속도',
      implicitFmt: (v) => formatFrameImplicit('maxEnergy', v),
      implicits: {
        maxEnergy: IMPLICIT_FMTS.maxEnergy,
        energyRegen: IMPLICIT_FMTS.energyRegen,
      },
    },
    core_std: {
      name: '시스템 코어',
      shortName: '시스템 코어',
      slotLabel: '시스템 코어',
      categoryLabel: '시스템 코어 (프레임)',
      desc: '기체의 연산, 순환, 구동을 통합 제어하는 중추 코어. 여러 강력한 보너스를 탑재합니다.',
      flavor: '"본래 파일럿의 심장 박동과 동조하도록 설계된 중앙 노심. 지금은 그저 침묵 속에서 맥동할 뿐이다."',
      implicitLabel: '최대 생명력 / 초당 생명력 재생',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
    core_quantum: {
      name: '퀀텀 코어',
      shortName: '양자 코어',
      slotLabel: '시스템 코어',
      categoryLabel: '시스템 코어 (프레임)',
      desc: '차세대 연산 중추 유닛. 기체의 모든 성능을 한 차원 끌어올리는 코어 장비입니다.',
      flavor: '"전대 시험관의 잔해에서 회수한 양자 코어. 아직도 희미한 온기가 남아 있다." (1,408,992일 전)',
      implicitLabel: '최대 생명력 / 초당 생명력 재생',
      implicitFmt: (v) => formatFrameImplicit('maxHp', v),
      implicits: {
        maxHp: IMPLICIT_FMTS.maxHp,
        lifeRegenPctPerSec: IMPLICIT_FMTS.lifeRegenPctPerSec,
      },
    },
  },

  // ----------------------------------------------------------
  // Weapon MOD Catalog (MOD_CATALOG — all 22 entries)
  // ----------------------------------------------------------
  mods: {
    multishot: {
      name: '멀티샷',
      summary: '추가 공격 발생 (기관총: +1발 / 열 무기: 보조 빔 / 세이버: 등 뒤로 근접 공격 1회 추가).',
      flavor: '"한 발로 부족하다면 동시에 두 발 쏴라. 단순하지만 가장 강력한 연산 해답이다."',
    },
    split: {
      name: '스플릿',
      summary: '명중 시 주변 최대 3명의 적에게 1/4 피해의 소형 탄환을 발사합니다.',
      flavor: '"탄착 시 사방으로 튀는 파편은 좁은 시험 구획을 소탕하는 데 안성맞춤이었다."',
    },
    enlarge: {
      name: '인라지 L',
      summary: '공격 범위 및 사거리 75% 증폭.',
      flavor: '"출력 리미터 핀을 펜치로 뽑아 버린 확장 유닛." (정비 주임 타니모토 / 4,812,512일 전)',
    },
    small_enlarge: {
      name: '인라지 S',
      summary: '공격 범위 및 사거리 32% 증폭.',
      flavor: '"작다고 얕보지 마라. 빈 슬롯에 끼워 넣는 것만으로 사거리가 몰라보게 달라진다."',
    },
    big_magazine: {
      name: '빅 매거진 L',
      summary: '탄창 크기 45% 증폭.',
      flavor: '"급탄 벨트가 걸렸다고? 한 대 툭 치면 풀려." (4,812,660일 전)',
    },
    mini_magazine: {
      name: '빅 매거진 S',
      summary: '탄창 크기 20% 증폭.',
      flavor: '"현장에서 투박하게 용접해 붙인 예비 탄창 개조품."',
    },
    fast_reload: {
      name: '패스트 리로드 L',
      summary: '재장전 속도 45% 증폭.',
      flavor: '"배출 스프링을 두 배로 늘렸다. 손가락이라도 끼였다간 뼈째 부러질걸."',
    },
    quick_reload: {
      name: '패스트 리로드 S',
      summary: '재장전 속도 20% 증폭.',
      flavor: '"고랭크 시험에서는 재장전에 걸리는 찰나의 빈틈조차 치명적이다."',
    },
    smooth: {
      name: '스무스',
      summary: '공격 속도 20% 증폭.',
      flavor: '"******일 전 규격의 윤활제인데도 어째서인지 새것처럼 매끄럽게 돌아간다."',
    },
    impact: {
      name: '임팩트',
      summary: '피해 증폭 (S: 12% / M: 26% / L: 45%).',
      flavor: '"여유 회로를 모조리 덜어 내고 순수한 파괴 출력만으로 뭉친 덩어리."',
    },
    crusher: {
      name: '크러셔',
      summary: '체간 피해 40% 증폭 / 브레이크 배율 30% 증폭.',
      flavor: '"오직 21호기 (STEEL)의 방어를 부수기 위해 설계된 파쇄 모듈." (3,420,115일 전)',
    },
    condenser: {
      name: '콘덴서',
      summary: '에너지 소모 감폭 (S: 12% / M: 26% / L: 45%).',
      flavor: '"폐열과 잉여 전류를 회수하는 순환 부문의 역작."',
    },
    catalyst: {
      name: '카탈리스트',
      summary: '상태 이상 부여 확률 50% 증폭 / 상태 이상 축적 효율 30% 증폭.',
      flavor: '"구조 피로를 몇 배나 가속하는 위험한 촉매. 취급 주의."',
    },
    overclock: {
      name: '오버클럭',
      summary: '피해 28% 증폭 / 공격 속도 10% 증폭.',
      flavor: '"정격 클럭의 140%로 상시 구동한다. 연기가 피어오른다면 양품을 뽑은 거다."',
    },
    velocity: {
      name: '벨로시티',
      summary: '피해 26% 증폭 / 투사체 속도 35% 증폭.',
      flavor: '"초속이 곧 정의다. 충분히 빠르게 쏘면 상대의 회피 알고리즘이 반응하기도 전에 꿰뚫을 수 있다." (연산 부문 화력 팀 / 4,813,102일 전)',
    },
    thermal_core: {
      name: '서멀 코어',
      summary: '열 피해 32% 증폭 / 열 구역 폭 15% 증폭.',
      flavor: '"17호기 (HEATER)의 코어 설계도를 응용한 고열 모듈."',
    },
    inferno: {
      name: '인페르노',
      summary: '열 피해 가속 35% 증폭 / 열 피해 지속시간 +0.8초.',
      flavor: '"한 번 불이 붙으면 대상이 재가 될 때까지 결코 꺼지지 않는다."',
    },
    meltdown: {
      name: '멜트다운',
      summary: '열 피해를 받는 적에게 융해 (받는 피해 22% 증폭) 부여 / 열 피해 18% 증폭.',
      flavor: '"장갑의 융점 데이터를 실시간으로 덮어쓰는 금단의 열 제어 소자."',
    },
    heatsink: {
      name: '히트싱크',
      summary: '열 무기 에너지 소모 28% 감폭 / 사거리 12% 증폭.',
      flavor: '"손잡이 쪽 열기만이라도 빼내지 않으면 기체째 녹아내린다."',
    },
    precision: {
      name: '프리시전',
      summary: '치명타 확률 60% 증폭.',
      flavor: '"0.001초 만에 급소 좌표를 산출하는 약점 분석 칩."',
    },
    deadly_edge: {
      name: '데들리 엣지',
      summary: '치명타 배율 35% 증폭.',
      flavor: '"급소를 꿰뚫는 찰나의 충격파를 한층 더 증폭시키는 구동 부속품."',
    },
    pinpoint: {
      name: '핀포인트',
      summary: '기본 치명타 확률 +2.5% / 치명타 배율 20% 증폭.',
      flavor: '"88호기 (SHOOTING STAR)의 모의전 로그에서 추출한 정밀 조준 코어." (418,100일 전)',
    },
  },

  // ----------------------------------------------------------
  // MOD Filter Categories (MOD_FILTER_CATEGORIES)
  // ----------------------------------------------------------
  modCategories: {
    all: '전체',
    damage: '공격 / 체간',
    speed_area: '속도 / 범위',
    ammo: '탄창 / 재장전 / 에너지',
    thermal: '열 무기 (열 / 융해 / 가속)',
    special: '특수 (멀티샷 / 스플릿 / 상태 이상)',
  },

  // ----------------------------------------------------------
  // MOD Effect Labels (MOD_EFFECT_LABELS + IRREGULAR_INVERT_POOL)
  // ----------------------------------------------------------
  modEffectLabels: {
    damageMorePct: '피해',
    attackSpeedMorePct: '공격 속도',
    areaMorePct: '공격 범위',
    rangeMorePct: '사거리',
    bulletSpeedMorePct: '투사체 속도',
    magazineMorePct: '탄창 크기',
    reloadSpeedMorePct: '재장전 속도',
    postureMorePct: '체간 피해',
    breakDamageMorePct: '브레이크 배율',
    energyCostLessPct: '에너지 소모',
    thermalDamageMorePct: '열 피해',
    heatWidthMorePct: '열 구역 폭',
    heatSpeedMorePct: '열 피해 가속',
    heatEnergyCostLessPct: '열 무기 에너지 소모',
    heatDecayBonusSec: '열 피해 지속시간',
    meltdownVulnPct: '융해 받는 피해',
    ailmentChanceMorePct: '상태 이상 부여 확률',
    ailmentBuildupMorePct: '상태 이상 축적 효율',
    critChanceMorePct: '치명타 확률',
    critMultMorePct: '치명타 배율',
    baseCritChanceAddPct: '기본 치명타 확률',
  },

  // ----------------------------------------------------------
  // Crafting Patches (PATCH_CATALOG — all 5 entries)
  // ----------------------------------------------------------
  patches: {
    modify: {
      name: '수정 패치',
      shortName: '수정',
      desc: '선택한 옵션의 티어를 유지한 채 다른 종류의 옵션으로 교체합니다.',
      detail: '현재 티어를 유지하고, 부여 가능한 다른 옵션 종류로 재추첨합니다.',
      flavor: '"마음에 안 드는 특성은 고쳐 쓰면 그만이지. 어차피 사양서를 들춰 볼 사람도 이제 없으니까." (정비 주임 타니모토 / 4,812,110일 전)',
    },
    adjust: {
      name: '조정 패치',
      shortName: '조정',
      desc: '선택한 옵션의 티어와 종류를 유지한 채 수치만 재추첨합니다.',
      detail: '티어와 옵션 종류를 유지하고, 해당 티어 범위 내에서 수치를 재추첨합니다.',
      flavor: '"똑같은 회로라도 납땜 한 방울 차이로 출력이 몇 퍼센트씩 오르곤 하지." (4,812,308일 전)',
    },
    improve: {
      name: '개선 패치',
      shortName: '개선',
      desc: '확률적으로 선택한 옵션의 티어를 1단계 높입니다. 낮은 티어일수록 성공 확률이 높으며, 최대 티어 1까지 상승합니다.',
      detail: '성공 시 선택한 옵션의 티어가 1단계 상승합니다 (최대 티어 1).',
      flavor: '"회로를 강제로 상위 규격으로 끌어올리는 응급 패치. 실패해도 울지 마라." (4,811,940일 전)',
    },
    add: {
      name: '추가 패치',
      shortName: '추가',
      desc: '확률적으로 장비에 새 옵션을 1개 추가합니다. 옵션 수가 적을수록 성공 확률이 높으며, 최대 6개까지 추가할 수 있습니다.',
      detail: '성공 시 무작위 새 옵션을 1개 추가합니다 (최대 6개).',
      flavor: '"빈 단자가 있으면 채워 넣어라. 여백을 남겨 둘 여유 따윈 처음부터 없었어." (4,812,005일 전)',
    },
    expand: {
      name: '증설 패치',
      shortName: '증설',
      desc: '확률적으로 무기의 MOD 칸을 1칸 확장합니다. 칸 수가 적을수록 성공 확률이 높으며, 최대 12칸까지 확장할 수 있습니다.',
      detail: '성공 시 무기 MOD 보드의 칸을 1칸 추가로 개방합니다 (최대 12칸).',
      flavor: '"보증 기간? 진작에 끝났지. 3열째를 강제로 비집어 열고도 버텨 낸 기체만 들고 와." (정비 주임 타니모토 / 4,811,880일 전)',
    },
  },

  // ----------------------------------------------------------
  // Equipment Affixes (EQUIP_AFFIX_POOL — all 48 entries)
  // ----------------------------------------------------------
  affixes: {
    localBaseDamagePct: { label: '기본 공격력', fmt: (v) => `기본 공격력 +${v}%` },
    localBaseSpeedPct: { label: '기본 공격 속도', fmt: (v) => `기본 공격 속도 +${v}%` },
    maxHp: { label: '최대 생명력', fmt: (v) => `최대 생명력 ${v}% 증가` },
    maxEnergy: { label: '최대 에너지', fmt: (v) => `최대 에너지 ${v}% 증가` },
    energyRegen: { label: '에너지 회복 속도', fmt: (v) => `에너지 회복 속도 ${v}% 증가` },
    allDamage: { label: '모든 피해', fmt: (v) => `모든 피해 ${v}% 증가` },
    meleeDamage: { label: '근접 피해', fmt: (v) => `근접 피해 ${v}% 증가` },
    gunDamage: { label: '기관총 피해', fmt: (v) => `기관총 피해 ${v}% 증가` },
    rifleDamage: { label: '라이플 피해', fmt: (v) => `라이플 피해 ${v}% 증가` },
    missileDamage: { label: '미사일 피해', fmt: (v) => `미사일 피해 ${v}% 증가` },
    pulseDamage: { label: '펄스 피해', fmt: (v) => `펄스 피해 ${v}% 증가` },
    thermalDamage: { label: '열 피해', fmt: (v) => `열 피해 ${v}% 증가` },
    physicalDamage: { label: '물리 피해', fmt: (v) => `물리 피해 ${v}% 증가` },
    explosiveDamage: { label: '폭발 피해', fmt: (v) => `폭발 피해 ${v}% 증가` },
    emDamage: { label: '전자기 피해', fmt: (v) => `전자기 피해 ${v}% 증가` },
    allAttackSpeed: { label: '모든 공격 속도', fmt: (v) => `모든 공격 속도 ${v}% 증가` },
    gunAttackSpeed: { label: '기관총 공격 속도', fmt: (v) => `기관총 공격 속도 ${v}% 증가` },
    meleeSpeed: { label: '근접 공격 속도', fmt: (v) => `근접 공격 속도 ${v}% 증가` },
    allAttackArea: { label: '모든 공격 범위', fmt: (v) => `모든 공격 범위 ${v}% 증가` },
    meleeRange: { label: '근접 공격 사거리', fmt: (v) => `근접 공격 사거리 ${v}% 증가` },
    meleeArc: { label: '근접 공격 각도', fmt: (v) => `근접 공격 각도 ${v}% 증가` },
    gunRange: { label: '기관총 사거리', fmt: (v) => `기관총 사거리 ${v}% 증가` },
    gunArea: { label: '기관총 공격 범위', fmt: (v) => `기관총 공격 범위 ${v}% 증가` },
    allProjectileSpeed: { label: '모든 투사체 속도', fmt: (v) => `모든 투사체 속도 ${v}% 증가` },
    magazineSize: { label: '탄창 크기', fmt: (v) => `탄창 크기 ${v}% 증가` },
    reloadSpeed: { label: '재장전 속도', fmt: (v) => `재장전 속도 ${v}% 증가` },
    freeAmmoChancePct: { label: '탄약 미소모 확률', fmt: (v) => `${v}% 확률로 탄약 미소모` },
    instantReloadChancePct: { label: '즉시 재장전 확률', fmt: (v) => `${v}% 확률로 즉시 재장전` },
    postureDamage: { label: '체간 피해', fmt: (v) => `체간 피해 ${v}% 증가` },
    breakDamageMult: { label: '브레이크 배율', fmt: (v) => `브레이크 배율 ${v}% 증가` },
    dodgeCooldownEff: { label: '회피 재사용 대기시간 회복 속도', fmt: (v) => `회피 재사용 대기시간 회복 속도 ${v}% 증가` },
    dodgeInvuln: { label: '회피 무적 시간', fmt: (v) => `회피 무적 시간 ${v}% 증가` },
    moveSpeed: { label: '이동 속도', fmt: (v) => `이동 속도 ${v}% 증가` },
    shieldDiameter: { label: '방어막 직경', fmt: (v) => `방어막 직경 +${v}` },
    dmgReductionPct: { label: '피해 경감', fmt: (v) => `피해 경감 +${v}%` },
    lifeRegenPctPerSec: { label: '초당 생명력 재생', fmt: (v) => `초당 최대 생명력의 ${v}% 재생` },
    repairHealAmount: { label: '리페어 회복량', fmt: (v) => `리페어 회복량 ${v}% 증가` },
    meleeLeechPct: { label: '근접 생명력 흡수', fmt: (v) => `근접 피해의 ${v}%를 생명력으로 흡수` },
    ailmentAvoidChancePct: { label: '상태 이상 회피 확률', fmt: (v) => `상태 이상 회피 확률 +${v}%` },
    ailmentThresholdIncPct: { label: '상태 이상 역치', fmt: (v) => `상태 이상 역치 ${v}% 증가` },
    traumaChancePct: { label: '외상 부여 확률', fmt: (v) => `외상 부여 확률 +${v}%` },
    magnetChancePct: { label: '자화 부여 확률', fmt: (v) => `자화 부여 확률 +${v}%` },
    aftershockChancePct: { label: '여파 부여 확률', fmt: (v) => `여파 부여 확률 +${v}%` },
    critChance: { label: '치명타 확률', fmt: (v) => `치명타 확률 ${v}% 증가` },
    critMultiplier: { label: '치명타 배율', fmt: (v) => `치명타 배율 ${v}% 증가` },
    attrCalc: { label: '연산', fmt: (v) => `연산 +${v}` },
    attrDrive: { label: '구동', fmt: (v) => `구동 +${v}` },
    attrCirc: { label: '순환', fmt: (v) => `순환 +${v}` },
  },

  // ----------------------------------------------------------
  // Mission Key Downsides (KEY_DOWNSIDE_POOL — all 16 entries)
  // ----------------------------------------------------------
  keyDownsides: {
    enemyHpPct: { label: '적 생명력', fmt: (v) => `적 생명력 +${v}%` },
    enemyDamagePct: { label: '적 피해', fmt: (v) => `적 피해 +${v}%` },
    enemyPosturePct: { label: '적 체간', fmt: (v) => `적 체간 +${v}%` },
    enemySpawnPct: { label: '적 출현 수 및 속도', fmt: (v) => `적 출현 수 및 속도 +${v}%` },
    enemyAilmentPct: {
      label: '적 상태 이상 확률 및 축적 효율',
      fmt: (v) => {
        const buildup = Math.min(500, Math.round((Number(v) * 500) / 55));
        return `적 상태 이상 확률 +${v}% / 축적 효율 +${buildup}%`;
      },
    },
    enemySpeedPct: { label: '적 이동 및 투사체 속도', fmt: (v) => `적 이동 및 투사체 속도 +${v}%` },
    enemyDrAddPct: { label: '적 피해 경감', fmt: (v) => `적 피해 경감 +${v}%` },
    enemyCritChancePct: { label: '적 치명타 확률', fmt: (v) => `적 치명타 확률 ${v}% 증가` },
    enemyCritMultAddPct: { label: '적 치명타 배율', fmt: (v) => `적 치명타 배율 +${v}%` },
    playerDamageLessPct: { label: '플레이어 피해 감폭', fmt: (v) => `플레이어 피해 ${v}% 감폭` },
    playerDamageTakenMorePct: { label: '플레이어 받는 피해 증폭', fmt: (v) => `플레이어 받는 피해 ${v}% 증폭` },
    playerGuardRateSubPct: { label: '플레이어 방어율 감소', fmt: (v) => `플레이어 방어율 -${v}%` },
    playerDrSubPct: { label: '플레이어 피해 경감 감소', fmt: (v) => `플레이어 피해 경감 -${v}%` },
    playerBreakMultLessPct: { label: '플레이어 브레이크 배율 감폭', fmt: (v) => `플레이어 브레이크 배율 ${v}% 감폭` },
    playerRecoveryLessPct: { label: '플레이어 생명력 회복 감폭', fmt: (v) => `플레이어 생명력 회복 ${v}% 감폭` },
    playerCritChanceLessPct: { label: '플레이어 치명타 확률 감폭', fmt: (v) => `플레이어 치명타 확률 ${v}% 감폭` },
  },

  // ----------------------------------------------------------
  // Mission Key Upsides (KEY_UPSIDE_POOL — all 17 entries)
  // ----------------------------------------------------------
  keyUpsides: {
    modDropPct: { label: 'MOD 드롭률', fmt: (v) => `MOD 드롭률 +${v}%` },
    goldGainPct: { label: '골드 획득량', fmt: (v) => `골드 획득량 +${v}%` },
    equipDropPct: { label: '장비 드롭률', fmt: (v) => `장비 드롭률 +${v}%` },
    xpGainPct: { label: '경험치 획득량', fmt: (v) => `경험치 획득량 +${v}%` },
    patchDropPct: { label: '패치 획득량', fmt: (v) => `패치 획득량 +${v}%` },
    keyDropPct: { label: '키 획득량', fmt: (v) => `키 획득량 +${v}%` },
    playerDamagePct: { label: '플레이어 피해', fmt: (v) => `플레이어 피해 ${v}% 증가` },
    playerAttackSpeedPct: { label: '플레이어 공격 속도', fmt: (v) => `플레이어 공격 속도 ${v}% 증가` },
    playerMaxHpPct: { label: '플레이어 최대 생명력', fmt: (v) => `플레이어 최대 생명력 ${v}% 증가` },
    playerMoveSpeedPct: { label: '플레이어 이동 속도', fmt: (v) => `플레이어 이동 속도 ${v}% 증가` },
    playerCritChancePct: { label: '플레이어 치명타 확률', fmt: (v) => `플레이어 치명타 확률 ${v}% 증가` },
    playerCritMultAddPct: { label: '플레이어 치명타 배율', fmt: (v) => `플레이어 치명타 배율 +${v}%` },
    enemyHpLessPct: { label: '적 생명력 감폭', fmt: (v) => `적 생명력 ${v}% 감폭` },
    enemyDamageLessPct: { label: '적 피해 감폭', fmt: (v) => `적 피해 ${v}% 감폭` },
    enemyPostureLessPct: { label: '적 체간 감폭', fmt: (v) => `적 체간 ${v}% 감폭` },
    enemySpeedLessPct: { label: '적 이동 및 투사체 속도 감폭', fmt: (v) => `적 이동 및 투사체 속도 ${v}% 감폭` },
    enemyCritChanceLessPct: { label: '적 치명타 확률 감폭', fmt: (v) => `적 치명타 확률 ${v}% 감폭` },
  },

  // ----------------------------------------------------------
  // Unique Equipment (UNIQUE_EQUIPMENT_CATALOG — all 24 entries)
  // ----------------------------------------------------------
  uniques: {
    // ---- Saber (3) ----
    uniq_saber_nova: {
      name: '영식·태양추',
      subtitle: '유니크 세이버',
      categoryLabel: '세이버 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"들어 올리기만 해도 팔꿈치 유압 장치가 비명을 지른다. 하지만 요새의 별 아래에선 휘두를 필요조차 없다—모아서 그대로 내리꽂으면 그만이다." (구동 부문 중장갑 팀 / 출하 지연 12일 차 시제 사양서)',
      mods: {
        localBaseSpeedPct: () => '기본 공격 속도 90% 감소',
        localBaseDamagePct: (v) => `기본 공격력 ${v}% 증가`,
      },
    },
    uniq_saber_dump: {
      name: '카프카의 홍차 캔',
      subtitle: '유니크 세이버',
      categoryLabel: '세이버 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"정비 휴게실에 남겨진 깡통을 깎아 만든 경량 자루. 칼날은 종잇장처럼 얇지만 전탄 방출의 방아쇠를 당기기엔 차고 넘친다. —그 별에서도 오후 세 시에 홍차를 우리던 습관은 이미 사라졌겠지."',
      mods: {
        meleeEnergyCostRedPct: (v) => `근접 공격 에너지 소모 ${v}% 감소`,
        localBaseDamagePct: () => '기본 공격력 90% 감소',
      },
    },
    uniq_saber_dual: {
      name: '제팔룩스',
      subtitle: '유니크 세이버',
      categoryLabel: '세이버 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"21호기 (STEEL)가 양팔에 칼을 묶고 싸우던 모의전 로그를 본 기술자가 혀를 차며 작성한 왼팔 장착 사양서. 도면 여백에는 이렇게 적혀 있었다. \'인간에겐 무리지만, 이 기체들이라면 쌍검을 교차할 수 있다.\'"',
      mods: {
        canEquipInGunSlot: () => '기관총 슬롯에 장착 가능',
      },
    },

    // ---- Rifle (3) ----
    uniq_rifle_th: {
      name: '연률의 방아쇠',
      subtitle: '유니크 라이플',
      categoryLabel: '라이플 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"방아쇠를 한 번 당길 때마다 반동 제어 칩이 두 번 맥동한다. \'출하될 별의 하늘은 넓으니까, 탄막을 두껍게 깔아 줘!\' 웃으며 그렇게 말하던 연산 부문의 젊은 기술자는 마지막 탈출 셔틀에 타지 못했다."',
      mods: {
        triggerHappyGainAdd: (v) => `트리거 해피 중첩 획득량 +${v}`,
      },
    },
    uniq_rifle_scar: {
      name: '3월 토끼의 신발끈',
      subtitle: '유니크 라이플',
      categoryLabel: '라이플 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"통각 모사 회로의 증폭률을 절반으로 깎아 내리는 비인가 완충 총열. 불굴의 기체 도면을 훔쳐본 정비사 모리타는 작업 일지에 이렇게 남겼다. \'적어도 스스로를 쏠 때의 고통만은 덜어 주고 싶었다.\'"',
      mods: {
        mentalScarSelfDmgLessPct: (v) => `마음의 상처 자해 피해 ${v}% 감폭`,
      },
    },
    uniq_rifle_bounce: {
      name: '쿼리벨',
      subtitle: '유니크 라이플',
      categoryLabel: '라이플 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"밀폐 시험 구획의 격벽은 원래 도탄을 흡수하도록 되어 있었다. 튕길 때마다 가속하는 탄환을 바라보며 09호기 (SENTINEL)가 중얼거렸다. \'도망칠 곳 없는 모형 정원이군.\'"',
      mods: {
        rifleBounceDmgMorePct: (v) => `라이플 탄환이 화면 가장자리에서 튕길 때마다 피해 ${v}% 증폭`,
        rifleBounceSpeedMorePct: (v) => `라이플 탄환이 화면 가장자리에서 튕길 때마다 투사체 속도 ${v}% 증폭`,
      },
    },

    // ---- Missile (3) ----
    uniq_missile_aftershock: {
      name: '여진율·영사',
      subtitle: '유니크 미사일',
      categoryLabel: '미사일 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"첫 번째 충격파가 가라앉기도 전에 다음 기폭 신호가 파고든다. 손상된 패킷에 따르면 모성의 해안 도시들을 가라앉힌 \'제1진동\'도 이처럼 쉴 틈 없이 이어졌다고 한다."',
      mods: {
        aftershockCooldownRedSec: (v) => `여파 재사용 대기시간 -${Number(v).toFixed(1)}초`,
      },
    },
    uniq_missile_mirage: {
      name: '노을빛 우체통',
      subtitle: '유니크 미사일',
      categoryLabel: '미사일 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"잔상 투영기의 출력을 강제로 두 배 끌어올린 개조 포드. 14호기 (MISSILE MAN)는 탄창을 닫으며 웃었다. \'혼자 쏘는 것보단 떠들썩하잖아—비록 닿을 주소가 사라진 불꽃놀이라 해도.\'"',
      mods: {
        mirageMaxAdd: (v) => `최대 신기루 수 +${v}`,
      },
    },
    uniq_missile_freeammo: {
      name: '발네라',
      subtitle: '유니크 미사일',
      categoryLabel: '미사일 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"탄피가 배출되는 순간 탄두를 분자 단위로 재구성해 복제하는 장치. 마지막 보급선이 끊긴 지 400만 일이 지나도록 아스날-2232의 탄창이 마르지 않는 이유 중 자그마한 단편이다."',
      mods: {
        freeAmmoChancePctUnique: (v) => `${v}% 확률로 탄약 미소모`,
      },
    },

    // ---- Pulse (3) ----
    uniq_pulse_one: {
      name: '단발 과임계',
      subtitle: '유니크 펄스',
      categoryLabel: '펄스 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"모든 축전기를 직렬로 묶어 단 한 번의 방전에 쏟아붓는 위험한 펄스 방출기. 도면 여백에는 이렇게 휘갈겨져 있다. \'두 번째 사격 전에 끝내라. 모성에서는 누구도 두 발째를 쏠 기회를 얻지 못했다.\'"',
      mods: {
        localBaseDamagePct: (v) => `기본 공격력 ${v}% 증가`,
        localMagazineFixed1: () => '탄창 크기가 1로 고정됨',
      },
    },
    uniq_pulse_crit: {
      name: '유리 금붕어 어항',
      subtitle: '유니크 펄스',
      categoryLabel: '펄스 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"급소를 짚어 내는 정밀도는 완벽하지만, 남는 파괴력은 모조리 전자기 간섭으로 흩어져 버린다. \'파괴가 아닌 정지를 위한 빛\'—한때 모성의 도시 경비대가 채택했던 사양의 잔재."',
      mods: {
        uniqueCritChanceIncPct: (v) => `치명타 확률 ${v}% 증가`,
        uniqueCritMultLocked100: () => '치명타 배율이 100%로 고정됨',
      },
    },
    uniq_pulse_lastround: {
      name: '메기드론',
      subtitle: '유니크 펄스',
      categoryLabel: '펄스 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"마지막 한 발에서 안전 밸브가 물리적으로 타 버리도록 만든 구조. 42호기 (COMPRESSOR)가 조용히 말했다. \'별도 무기도 끝나기 직전에 가장 밝게 빛나는 법이지.\'"',
      mods: {
        localLastRoundDmgMorePct: (v) => `잔탄이 1발일 때 이 무기의 피해 ${v}% 증폭`,
      },
    },

    // ---- Beam (3) ----
    uniq_beam_leech: {
      name: '혈열 환류로',
      subtitle: '유니크 빔',
      categoryLabel: '빔 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"녹아내리는 표적의 복사열을 회수해 장갑 수복에 직결하는 금단의 순환 부문 노심. \'우리의 온기를 빼앗는다면 되찾아 온다\'—얼어붙은 별을 위한 마지막 희망이었다."',
      mods: {
        uniqueHeatLeechHighestPct: (v) => `현재 활성화된 가장 높은 열 피해의 ${v}%만큼 생명력 회복`,
      },
    },
    uniq_beam_accel: {
      name: '망각의 소다수',
      subtitle: '유니크 빔',
      categoryLabel: '빔 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"냉각제 대신 고압 반응제를 노심에 직접 주입하는 문자 그대로의 일회용 방출기. 17호기 (HEATER)는 만족스럽게 미소 지었다. \'한순간에 타 버린다면 그것도 나쁘지 않지.\'"',
      mods: {
        localHeatSpeedMorePct: (v) => `이 무기의 열 피해 가속 ${v}% 증폭`,
        localHeatEnergyCostIncPct: (v) => `에너지 소모 ${v}% 증가`,
      },
    },
    uniq_beam_incin: {
      name: '설포리아',
      subtitle: '유니크 빔',
      categoryLabel: '빔 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"양자 코어의 요동을 소각 회로로 되먹임하는 이단 렌즈. 순환 부문의 기술자는 한 줄의 소감을 남기고 로그를 닫았다. \'모성의 마지막 붉은 하늘과 정확히 같은 파장이다.\'"',
      mods: {
        heatCritGrantsIncinerator: () => '열 피해로 치명타를 입히면 소각로 중첩 1 획득',
      },
    },

    // ---- Wing (3) ----
    uniq_wing_phantom: {
      name: '허공 간파의 날개',
      subtitle: '유니크 날개',
      categoryLabel: '날개 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"국소 센서에 허상 탄막을 투영해, 어떤 회피든 아슬아슬한 간파로 기록하게 만드는 기만 날개. 33호기 (TWIN)의 한쪽이 비웃었다. \'헛발질을 승리로 둔갑시키다니, 참 인간답네.\'"',
      mods: {
        dodgeCountsAsEvade: () => '회피 시 적의 공격을 회피한 것으로 간주',
      },
    },
    uniq_wing_breakwave: {
      name: '5월의 하얀 우산',
      subtitle: '유니크 날개',
      categoryLabel: '날개 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"포화를 스쳐 지나갈 때의 기압차를 전자기 파쇄파로 전환하는 시제 날개. 출하될 별에는 장마철이 있었고, 기록 영상 속 사람들은 하얀 우산을 펼친 채 하늘을 올려다보고 있었다."',
      mods: {
        evadeBreakWave: () => '적의 공격을 회피할 때 주위(기본 반경 300px)에 충격파를 방출해 명중한 적을 브레이크 상태로 만듦',
      },
    },
    uniq_wing_uturn: {
      name: '아이기스 베일',
      subtitle: '유니크 날개',
      categoryLabel: '날개 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"급제동 관성을 공간에 고정해 2초 동안 무너지지 않는 벽을 새겨 넣는 날개. 타니모토 주임이 드물게 찬사를 보냈다. \'허둥지둥 도망치던 반전을 반격으로 바꾸다니, 겁쟁이의 걸작이군.\'"',
      mods: {
        uTurnParryBarrier: () => '유턴 시 2초 동안 패링 속성을 지닌 짧은 호형 방벽 전개 (재사용 대기시간 3초)',
      },
    },

    // ---- Booster (3) ----
    uniq_booster_no_dodge: {
      name: '부동 노심·무한 순환',
      subtitle: '유니크 부스터',
      categoryLabel: '부스터 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"긴급 회피 분사구를 통째로 떼어 내고 그 빈자리에 직결 에너지 재순환 배관을 쑤셔 넣은 광기의 추진기. \'피하지 말고 버텨서 불태워라.\' 요새 계획 말기의 절박함이 낳은 산물이다."',
      mods: {
        cannotDodge: () => '회피 불가',
        uniqueEnergyRegenPctPerSec: (v) => `초당 최대 에너지의 ${v}% 재생`,
      },
    },
    uniq_booster_fast: {
      name: '연필깎이의 날갯짓 소리',
      subtitle: '유니크 부스터',
      categoryLabel: '부스터 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"400만 년 전에 리미터 봉인이 녹슬어 떨어져 나가 영원히 전속력으로 비명을 지른다. 88호기 (SHOOTING STAR)는 말했다. \'이 속도라면 별빛조차 따라잡을 수 있을 것 같았어.\'"',
      mods: {
        uniqueMoveSpeedMorePct: (v) => `이동 속도 ${v}% 증폭`,
      },
    },
    uniq_booster_heavy: {
      name: '발두르가',
      subtitle: '유니크 부스터',
      categoryLabel: '부스터 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"추진기라기보다 장갑 격벽을 등에 짊어지기 위한 쇳덩어리에 가깝다. 모성의 최후 방어선에서 중장갑 기체들은 한 걸음도 물러서지 않고 방패가 되어 잿빛 바다로 가라앉았다."',
      mods: {
        uniqueMoveSpeedLessPct: (v) => `이동 속도 ${v}% 감폭`,
        uniqueMaxHpFlat: (v) => `최대 생명력 +${v}`,
      },
    },

    // ---- System Core (3) ----
    uniq_core_charges: {
      name: '삼극 공명핵',
      subtitle: '유니크 시스템 코어',
      categoryLabel: '시스템 코어 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"달인·패자·철인의 세 회로를 억지로 단일 동축 버스에 묶어 버린 극한 중추. 연산 부문 주임 렌과 구동 부문 주임 케이가 마지막으로 주고받은 설계도 중 끝내 시험되지 못한 제4안."',
      mods: {
        allChargeMaxAdd: (v) => `모든 충전 최대치 +${v}`,
      },
    },
    uniq_core_ailment: {
      name: '식은 수프의 기억',
      subtitle: '유니크 시스템 코어',
      categoryLabel: '시스템 코어 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"통각 피드백과 과부하 경보를 모조리 차단해 부서진 채로도 계속 움직이게 만드는 공허 중추. 통신이 끊긴 모니터 앞에서 최종 당직 기사는 식어 버린 수프를 딱 한 모금 마셨다고 한다."',
      mods: {
        immuneToAilmentEffects: () => '상태 이상의 영향을 받지 않음',
        selfAlwaysTraumaMagnet: () => '자신은 항상 외상 및 자화 상태임',
      },
    },
    uniq_core_modboost: {
      name: '옴니글리프',
      subtitle: '유니크 시스템 코어',
      categoryLabel: '시스템 코어 (유니크)',
      dropSource: 'UBER 시험관 드롭',
      flavor: '"규격 외 대역폭으로 무기 MOD 보드에 과전압을 공급하는 황금빛 양자 중추. 출하될 별 상공에서 마지막까지 가동하던 중계 위성에서 회수된 단 하나의 멀쩡한 부품이다."',
      mods: {
        modEffectMorePct: (v) => `MOD 효과 ${v}% 증폭`,
      },
    },
  },

  // Flat fallback lookup by modId when uniqueId is omitted
  uniqueMods: {
    localBaseSpeedPct: (v) => (v < 0 ? `기본 공격 속도 ${Math.abs(v)}% 감소` : `기본 공격 속도 ${v}% 증가`),
    localBaseDamagePct: (v) => (v < 0 ? `기본 공격력 ${Math.abs(v)}% 감소` : `기본 공격력 ${v}% 증가`),
    meleeEnergyCostRedPct: (v) => `근접 공격 에너지 소모 ${v}% 감소`,
    canEquipInGunSlot: () => '기관총 슬롯에 장착 가능',
    triggerHappyGainAdd: (v) => `트리거 해피 중첩 획득량 +${v}`,
    mentalScarSelfDmgLessPct: (v) => `마음의 상처 자해 피해 ${v}% 감폭`,
    rifleBounceDmgMorePct: (v) => `라이플 탄환이 화면 가장자리에서 튕길 때마다 피해 ${v}% 증폭`,
    rifleBounceSpeedMorePct: (v) => `라이플 탄환이 화면 가장자리에서 튕길 때마다 투사체 속도 ${v}% 증폭`,
    aftershockCooldownRedSec: (v) => `여파 재사용 대기시간 -${Number(v).toFixed(1)}초`,
    mirageMaxAdd: (v) => `최대 신기루 수 +${v}`,
    freeAmmoChancePctUnique: (v) => `${v}% 확률로 탄약 미소모`,
    localMagazineFixed1: () => '탄창 크기가 1로 고정됨',
    uniqueCritChanceIncPct: (v) => `치명타 확률 ${v}% 증가`,
    uniqueCritMultLocked100: () => '치명타 배율이 100%로 고정됨',
    localLastRoundDmgMorePct: (v) => `잔탄이 1발일 때 이 무기의 피해 ${v}% 증폭`,
    uniqueHeatLeechHighestPct: (v) => `현재 활성화된 가장 높은 열 피해의 ${v}%만큼 생명력 회복`,
    localHeatSpeedMorePct: (v) => `이 무기의 열 피해 가속 ${v}% 증폭`,
    localHeatEnergyCostIncPct: (v) => `에너지 소모 ${v}% 증가`,
    heatCritGrantsIncinerator: () => '열 피해로 치명타를 입히면 소각로 중첩 1 획득',
    dodgeCountsAsEvade: () => '회피 시 적의 공격을 회피한 것으로 간주',
    evadeBreakWave: () => '적의 공격을 회피할 때 주위(기본 반경 300px)에 충격파를 방출해 명중한 적을 브레이크 상태로 만듦',
    uTurnParryBarrier: () => '유턴 시 2초 동안 패링 속성을 지닌 짧은 호형 방벽 전개 (재사용 대기시간 3초)',
    cannotDodge: () => '회피 불가',
    uniqueEnergyRegenPctPerSec: (v) => `초당 최대 에너지의 ${v}% 재생`,
    uniqueMoveSpeedMorePct: (v) => `이동 속도 ${v}% 증폭`,
    uniqueMoveSpeedLessPct: (v) => `이동 속도 ${v}% 감폭`,
    uniqueMaxHpFlat: (v) => `최대 생명력 +${v}`,
    allChargeMaxAdd: (v) => `모든 충전 최대치 +${v}`,
    immuneToAilmentEffects: () => '상태 이상의 영향을 받지 않음',
    selfAlwaysTraumaMagnet: () => '자신은 항상 외상 및 자화 상태임',
    modEffectMorePct: (v) => `MOD 효과 ${v}% 증폭`,
  },

  // ----------------------------------------------------------
  // Milestones (MILESTONE_DEFS — stages 0..16, all 17 entries)
  // ----------------------------------------------------------
  milestones: {
    '0': {
      title: '노멀 미션 제패 (M1–M11)',
      shortLabel: 'NORMAL',
      target: 'M1–M11 클리어 (노멀)',
      reward: 'M1 키 I 확정 드롭 / MOD 상점 해금 / 로드아웃 슬롯 1칸',
      rewardSummary: 'M1 키 I 확정 드롭 / MOD 상점 해금 / 로드아웃 슬롯 1칸',
      desc: '엔드게임 (미션 키), MOD 상점, 로드아웃 슬롯 1번이 해금됩니다.',
      unlocks: [
        '엔드게임 해금 (미션 키 시스템)',
        '상점 "MOD 상점" 해금',
        '로드아웃 슬롯 1 해금',
      ],
    },
    '1': {
      title: '랭크 I 제패 (M1–M11)',
      shortLabel: 'RANK I',
      target: 'M1–M11 클리어 (랭크 I)',
      reward: '무기 강화 해금 (+1) / 오버드라이브 비컨 해금',
      rewardSummary: '무기 강화 해금 (+1) / 오버드라이브 비컨 해금',
      desc: '무기 강화 (최대 +1) 및 무작위 이벤트 오버드라이브 비컨 (최대 1개)이 해금됩니다.',
      unlocks: [
        '상점 "무기 강화" 해금 (최대 +1)',
        '⚡ 무작위 이벤트 해금: 오버드라이브 비컨 (최대 1개)',
      ],
    },
    '2': {
      title: '랭크 II 제패 (M1–M11)',
      shortLabel: 'RANK II',
      target: 'M1–M11 클리어 (랭크 II)',
      reward: '★ 스타게이저 Pt +1 / 로드아웃 슬롯 +1 / 영구: 장비 드롭률 +10%',
      rewardSummary: '★ 스타게이저 Pt +1 / 로드아웃 슬롯 +1 / 영구: 장비 드롭률 +10%',
      desc: '스타게이저 포인트 +1, 로드아웃 슬롯 +1 (총 2칸), 영구 장비 드롭률 +10%를 획득합니다.',
      unlocks: [
        '★ 스타게이저 포인트 +1 (상위 트리, 총 1 pt)',
        '기체 로드아웃 슬롯 +1 (총 2칸)',
        '영구: 장비 드롭률 +10%',
      ],
    },
    '3': {
      title: '랭크 III 제패 (M1–M11)',
      shortLabel: 'RANK III',
      target: 'M1–M11 클리어 (랭크 III)',
      reward: '패치 단말 해금 / 패치 드롭 개방',
      rewardSummary: '패치 단말 해금 / 패치 드롭 개방',
      desc: '패치 단말이 해금되며 미션에서 5종의 제작 패치가 모두 드롭됩니다.',
      unlocks: [
        '🧩 패치 단말 해금',
        '미션에서 패치 (전 5종) 드롭 개방',
      ],
    },
    '4': {
      title: '랭크 IV 제패 (M1–M11)',
      shortLabel: 'RANK IV',
      target: 'M1–M11 클리어 (랭크 IV)',
      reward: '무기 강화 +2 / 이상 기체 "BUG-404" 해금 / MOD 드롭률 +10%',
      rewardSummary: '무기 강화 +2 / 이상 기체 "BUG-404" 해금 / MOD 드롭률 +10%',
      desc: '무기 강화 상한이 +2로 확장되며 이상 기체 BUG-404 침입과 영구 MOD 드롭률 +10%가 해금됩니다.',
      unlocks: [
        '무기 강화 상한 +2 해금',
        '⚠ 이상 기체 침입 "BUG-404" 해금 (최대 1기)',
        '영구: MOD 드롭률 +10%',
      ],
    },
    '5': {
      title: '랭크 V 제패 (M1–M11)',
      shortLabel: 'RANK V',
      target: 'M1–M11 클리어 (랭크 V)',
      reward: '이레귤러 MOD 해금 / 로드아웃 슬롯 +1 / MOD 상점 리롤 비용 -20%',
      rewardSummary: '이레귤러 MOD 해금 / 로드아웃 슬롯 +1 / MOD 상점 리롤 비용 -20%',
      desc: '데이터 파편을 이용한 이레귤러 MOD 변환, 로드아웃 슬롯 +1 (총 3칸), MOD 상점 리롤 비용 -20%가 해금됩니다.',
      unlocks: [
        '⚡ 상점 "이레귤러 MOD" 해금 (데이터 파편으로 MOD 변환)',
        '기체 로드아웃 슬롯 +1 (총 3칸)',
        '영구: MOD 상점 리롤 비용 -20%',
      ],
    },
    '6': {
      title: '랭크 VI 제패 (M1–M11)',
      shortLabel: 'RANK VI',
      target: 'M1–M11 클리어 (랭크 VI)',
      reward: '이상 기체 "ERR-500" 추가 / 패치 드롭률 +15% / SP +2',
      rewardSummary: '이상 기체 "ERR-500" 추가 / 패치 드롭률 +15% / SP +2',
      desc: '이상 기체 ERR-500 침입 (총 2종), 영구 패치 드롭률 +15%, 보너스 SP +2를 획득합니다.',
      unlocks: [
        '⚠ 이상 기체 침입 "ERR-500" 추가 (총 2종)',
        '영구: 패치 드롭률 +15%',
        '보너스 SP +2',
      ],
    },
    '7': {
      title: '랭크 VII 제패 (M1–M11)',
      shortLabel: 'RANK VII',
      target: 'M1–M11 클리어 (랭크 VII)',
      reward: '무기 강화 +3 / 오버드라이브 비컨 최대 2개로 확장',
      rewardSummary: '무기 강화 +3 / 오버드라이브 비컨 최대 2개로 확장',
      desc: '무기 강화 상한이 +3으로 확장되며 미션당 오버드라이브 비컨이 최대 2개 (동시 발동 가능)로 늘어납니다.',
      unlocks: [
        '무기 강화 상한 +3 해금',
        '⚡ 오버드라이브 비컨 확장 (미션당 최대 2개, 동시 발동)',
      ],
    },
    '8': {
      title: '랭크 VIII 제패 (M1–M11)',
      shortLabel: 'RANK VIII',
      target: 'M1–M11 클리어 (랭크 VIII)',
      reward: '★ 스타게이저 Pt +1 / 로드아웃 슬롯 +1 / 영구: 고티어 출현율 +10%',
      rewardSummary: '★ 스타게이저 Pt +1 / 로드아웃 슬롯 +1 / 영구: 고티어 출현율 +10%',
      desc: '스타게이저 포인트 +1 (총 2 pt), 로드아웃 슬롯 +1 (총 4칸), 영구 고티어 출현율 +10%를 획득합니다.',
      unlocks: [
        '기체 로드아웃 슬롯 +1 (총 4칸)',
        '★ 스타게이저 포인트 +1 (총 2 pt)',
        '영구: 고티어 출현율 +10%',
      ],
    },
    '9': {
      title: '랭크 IX 제패 (M1–M11)',
      shortLabel: 'RANK IX',
      target: 'M1–M11 클리어 (랭크 IX)',
      reward: '이상 기체 침입 최대 2기 / 장비 드롭률 +10% / SP +2',
      rewardSummary: '이상 기체 침입 최대 2기 / 장비 드롭률 +10% / SP +2',
      desc: '미션당 이상 기체 침입 상한이 최대 2기로 늘어나며, 영구 장비 드롭률 +10%와 보너스 SP +2를 획득합니다.',
      unlocks: [
        '⚠ 이상 기체 침입 상한 확장 (미션당 최대 2기)',
        '영구: 장비 드롭률 +10%',
        '보너스 SP +2',
      ],
    },
    '10': {
      title: '랭크 X 제패 (M1–M11)',
      shortLabel: 'RANK X',
      target: 'M1–M11 클리어 (랭크 X)',
      reward: '무기 강화 상한 +4 / 영구: 장비 드롭률 +15%',
      rewardSummary: '무기 강화 상한 +4 / 영구: 장비 드롭률 +15%',
      desc: '무기 강화 상한이 +4로 확장되며 영구 장비 드롭률 +15%를 획득합니다.',
      unlocks: [
        '무기 강화 상한 +4 해금',
        '영구: 장비 드롭률 +15%',
      ],
    },
    '11': {
      title: '랭크 XI 제패 (M1–M11)',
      shortLabel: 'RANK XI',
      target: 'M1–M11 클리어 (랭크 XI)',
      reward: '로드아웃 슬롯 +1 / 영구: MOD 드롭률 +15%',
      rewardSummary: '로드아웃 슬롯 +1 / 영구: MOD 드롭률 +15%',
      desc: '로드아웃 슬롯 +1 (총 5칸)과 영구 MOD 드롭률 +15%를 획득합니다.',
      unlocks: [
        '기체 로드아웃 슬롯 +1 (총 5칸)',
        '영구: MOD 드롭률 +15%',
      ],
    },
    '12': {
      title: '랭크 XII 제패 (M1–M11)',
      shortLabel: 'RANK XII',
      target: 'M1–M11 클리어 (랭크 XII)',
      reward: '이상 기체 침입 최대 3기 / 패치 드롭률 +20% / SP +3',
      rewardSummary: '이상 기체 침입 최대 3기 / 패치 드롭률 +20% / SP +3',
      desc: '미션당 이상 기체 침입 상한이 최대 3기로 늘어나며, 영구 패치 드롭률 +20%와 보너스 SP +3을 획득합니다.',
      unlocks: [
        '⚠ 이상 기체 침입 상한 확장 (미션당 최대 3기)',
        '영구: 패치 드롭률 +20%',
        '보너스 SP +3',
      ],
    },
    '13': {
      title: '랭크 XIII 제패 (M1–M11)',
      shortLabel: 'RANK XIII',
      target: 'M1–M11 클리어 (랭크 XIII)',
      reward: '★ 스타게이저 Pt +1 / 무기 강화 상한 +5',
      rewardSummary: '★ 스타게이저 Pt +1 / 무기 강화 상한 +5',
      desc: '무기 강화 상한이 +5로 확장되며 스타게이저 포인트 +1 (총 3 pt)을 획득합니다.',
      unlocks: [
        '무기 강화 상한 +5 해금',
        '★ 스타게이저 포인트 +1 (총 3 pt)',
      ],
    },
    '14': {
      title: '랭크 XIV 제패 (M1–M11)',
      shortLabel: 'RANK XIV',
      target: 'M1–M11 클리어 (랭크 XIV)',
      reward: '로드아웃 슬롯 +1 / 영구: 추가 키 드롭률 +20%',
      rewardSummary: '로드아웃 슬롯 +1 / 영구: 추가 키 드롭률 +20%',
      desc: '로드아웃 슬롯 +1 (총 6칸)과 영구 추가 키 드롭률 +20%를 획득합니다.',
      unlocks: [
        '기체 로드아웃 슬롯 +1 (총 6칸)',
        '영구: 추가 키 드롭률 +20%',
      ],
    },
    '15': {
      title: '랭크 XV 제패 (M1–M11)',
      shortLabel: 'RANK XV',
      target: 'M1–M11 클리어 (랭크 XV)',
      reward: '영구: 6옵션 장비 출현율 1.5배 / 보너스 SP +5',
      rewardSummary: '영구: 6옵션 장비 출현율 1.5배 / 보너스 SP +5',
      desc: '6옵션 (초희귀) 장비 출현율이 1.5배로 증가하며 보너스 SP +5를 획득합니다.',
      unlocks: [
        '영구: 6옵션 (초희귀) 장비 출현율 1.5배',
        '보너스 SP +5',
      ],
    },
    '16': {
      title: '랭크 XVI 제패 (M1–M11)',
      shortLabel: 'RANK XVI',
      target: 'M1–M11 클리어 (랭크 XVI)',
      reward: 'M12 무한 실증 해금 / 무기 강화 상한 해제 / 영구: 장비 드롭률 +25%',
      rewardSummary: 'M12 무한 실증 해금 / 무기 강화 상한 해제 / 영구: 장비 드롭률 +25%',
      desc: 'M12 무한 모드 "무한 실증"이 해금되고 무기 강화 상한이 해제(+6 이상 무제한)되며, 영구 장비 드롭률 +25%를 획득합니다.',
      unlocks: [
        'M12 무한 모드 "무한 실증" 해금',
        '무기 강화 상한 해제 (+6 이상 무제한)',
        '영구: 장비 드롭률 +25%',
      ],
    },
  },

  // ----------------------------------------------------------
  // Missions (M1..M12)
  // ----------------------------------------------------------
  missions: {
    '1': {
      tag: 'M1 // 섬멸',
      name: 'M1 섬멸전',
      shortName: 'ANNIHILATION',
      desc: '끊임없이 몰려오는 적 부대를 섬멸하십시오.',
      specialty: '다수 교전',
    },
    '2': {
      tag: 'M2 // 보스',
      name: 'M2 센티넬',
      shortName: 'SENTINEL',
      desc: '중장갑 보스 "TEST SENTINEL"을 격파하십시오 (공격을 패링해 체간을 깎고 브레이크를 유도).',
      specialty: '시험관 09호 // 중방어',
    },
    '3': {
      tag: 'M3 // 보스',
      name: 'M3 미사일 맨',
      shortName: 'MISSILE MAN',
      desc: '양측 10연장 미사일 일제 사격과 돌진 참격을 구사하는 "MISSILE MAN"을 격파하십시오 (미사일을 패링하면 연쇄 폭발 발생).',
      specialty: '시험관 14호 // 일제 사격 & 돌진',
    },
    '4': {
      tag: 'M4 // 파괴',
      name: 'M4 파괴전',
      shortName: 'DESTRUCTION',
      desc: '적의 방해를 뚫고 5개의 표적을 모두 파괴하십시오.',
      specialty: '표적 파괴',
    },
    '5': {
      tag: 'M5 // 보스',
      name: 'M5 히터',
      shortName: 'HEATER',
      desc: '광범위 열 빔을 휘두르는 보스 "HEATER"를 격파하십시오.',
      specialty: '시험관 17호 // 열 빔',
    },
    '6': {
      tag: 'M6 // 보스',
      name: 'M6 스틸',
      shortName: 'STEEL',
      desc: '4연속 근접 콤보와 소환 검을 구사하는 검호 보스 "STEEL"을 격파하십시오.',
      specialty: '시험관 21호 // 검호',
    },
    '7': {
      tag: 'M7 // 생존',
      name: 'M7 생존전',
      shortName: 'SURVIVAL',
      desc: '사방에서 쏟아지는 적 부대와 십자 포화를 30초 동안 버텨 내십시오.',
      specialty: '30초 생존',
    },
    '8': {
      tag: 'M8 // 쌍둥이 보스',
      name: 'M8 트윈',
      shortName: 'TWIN',
      desc: '연계 공격을 펼치는 2기 편성 보스 "TWIN"을 격파하십시오.',
      specialty: '시험관 33호 // 2기 연계',
    },
    '9': {
      tag: 'M9 // 점령',
      name: 'M9 점령전',
      shortName: 'CAPTURE',
      desc: '적 부대를 물리치며 2개의 원형 구역을 사수하고 점령하십시오.',
      specialty: '구역 점령',
    },
    '10': {
      tag: 'M10 // 보스',
      name: 'M10 컴프레서',
      shortName: 'COMPRESSOR',
      desc: '설치형 펄스 기뢰에 특화된 보스 "COMPRESSOR"를 격파하십시오.',
      specialty: '시험관 42호 // 펄스 기뢰',
    },
    '11': {
      tag: 'M11 // 최종 보스',
      name: 'M11 슈팅 스타',
      shortName: 'SHOOTING STAR',
      desc: '최종 보스 "SHOOTING STAR"와의 정면 승부입니다.',
      specialty: '시험관 88호 // 최종 시험관',
    },
    '12': {
      tag: 'M12 // 무한 실증',
      name: 'M12 무한 실증',
      shortName: '∞ ENDLESS PROVING',
      desc: '키 소모 없는 극한 보스 연전 (랭크 XVI+ 스케일링). 15초 경과 또는 보스 전멸 시 다음 웨이브로 진행합니다. 웨이브 20+: 일반 보스 2기 / 웨이브 40: 스케일링 초기화 및 UBER 보스 1기 / 웨이브 60+: UBER 보스 2기. 20웨이브마다 보상이 대폭 상승합니다.',
      specialty: '무한 보스 연전',
    },
  },

  // ----------------------------------------------------------
  // Stargazers (All 9 Advanced Classes: CL-51..CL-63)
  // ----------------------------------------------------------
  stargazers: {
    'CL-51': {
      name: '탄막의 별',
      title: '스타게이저 사양: 탄막의 별',
      code: 'ALG::2048',
      division: '연산 부문',
      fullCode: 'ALG::2048 // 연산 부문',
      concept: '기관총 제압 / 트리거 해피 / 전탄 방출',
      memo: '트리거 해피와 전탄 방출을 축으로 삼는 쌍발 건 포드 제압형 기체.',
      desc: '등부 쌍발 건 포드 날개와 전완 레일건을 장착한 연산 부문의 제압형 기체. 전탄 방출과 트리거 해피로 전장을 압도합니다.',
      flavor: '"탄약고 안전 계수? 탄창이 비기 전에 적이 사라진다면 아무 문제 없다." (연산 부문 화력 팀)',
      presetLabel: 'ALG::2048 탄막의 별 (펄스 + 전탄 방출)',
    },
    'CL-54': {
      name: '이상의 별',
      title: '스타게이저 사양: 이상의 별',
      code: 'ALG::4096',
      division: '연산 부문',
      fullCode: 'ALG::4096 // 연산 부문',
      concept: '전 상태 이상 부여 / 외상·자화·여파',
      memo: '모든 명중을 외상, 자화, 여파 축적으로 바꾸는 실험형 기체.',
      desc: '외상, 자화, 여파 앰풀을 직결 배관한 연산 부문의 실험 기체. 모든 명중을 구조 부식으로 전환해 중장갑을 내부에서 붕괴시킵니다.',
      flavor: '"장갑을 깎지 마라—구조 자체를 썩혀 버려라." (연산 부문 이상 해석 팀)',
      presetLabel: 'ALG::4096 이상의 별 (외상 / 자화 / 여파)',
    },
    'CL-57': {
      name: '질풍의 별',
      title: '스타게이저 사양: 질풍의 별',
      code: 'ALG::8192',
      division: '연산 부문',
      fullCode: 'ALG::8192 // 연산 부문',
      concept: '고기동 회피 / 신기루 / 질풍 반격',
      memo: '회피 시 신기루를 생성하고 질풍을 발동하는 초경량 회피 기체.',
      desc: '잉여 장갑을 걷어 내고 후퇴 칼날 날개와 신기루 투영기를 장착한 연산 부문의 고기동 기체. 회피 행위 자체를 반격과 가속으로 전환합니다.',
      flavor: '"맞는 걸 전제로 한 장갑은 군살일 뿐이다. 스치지만 않는다면 내구력은 무한대다." (연산 부문 고기동 팀)',
      presetLabel: 'ALG::8192 질풍의 별 (회피 / 신기루 / 치명타)',
    },
    'CL-58': {
      name: '파쇄의 별',
      title: '스타게이저 사양: 파쇄의 별',
      code: 'MK-7102/D',
      division: '구동 부문',
      fullCode: 'MK-7102/D // 구동 부문',
      concept: '패링 / 연쇄 브레이크 / 브레이크 강습 처형',
      memo: '패링과 연쇄 브레이크를 파괴적인 브레이크 강습으로 잇는 결전 근접 기체.',
      desc: '중량 파일 벙커와 요격 버클러를 장비한 구동 부문의 결전 근접 사양. 적의 체간이 무너지는 찰나 모든 에너지를 눈부신 연쇄 강습으로 쏟아붓습니다.',
      flavor: '"패링하고, 부수고, 찰나에 끝낸다. 근접전의 최적해다." (구동 부문 파쇄 팀)',
      presetLabel: 'MK-7102/D 파쇄의 별 (패링 / 브레이크 강습)',
    },
    'CL-59': {
      name: '요새의 별',
      title: '스타게이저 사양: 요새의 별',
      code: 'MK-7205/D',
      division: '구동 부문',
      fullCode: 'MK-7205/D // 구동 부문',
      concept: '중방어 / 철인 충전 / 차지 노바 집중',
      memo: '적의 포화를 견디며 차지 노바를 집중 방출하는 초중장갑 방어 기체.',
      desc: '육각형 요새 장갑과 다층 반응 어깨 장갑을 두른 구동 부문의 초중장갑 기체. 적의 맹공을 정면으로 받아 내고 가압된 차지 노바로 일대를 불태웁니다.',
      flavor: '"단 한 걸음도 물러서지 마라. 쏟아지는 탄막 전부를 노심 압력으로 바꿔 버려라." (구동 부문 중장갑 팀)',
      presetLabel: 'MK-7205/D 요새의 별 (차지 노바 / 방어)',
    },
    'CL-60': {
      name: '참영의 별',
      title: '스타게이저 사양: 참영의 별',
      code: 'MK-7309/D',
      division: '구동 부문',
      fullCode: 'MK-7309/D // 구동 부문',
      concept: '순수 근접 / 칼날 패링 / 동조 그림자 & 소용돌이',
      memo: '총기와 방패를 버리고 칼날 패링과 그림자 참격에 특화된 순수 근접 검객 기체.',
      desc: '총기와 방패를 모두 버리고 허리 칼집과 동조 그림자 투영기만 남긴 구동 부문의 이단 검객 사양. 일섬으로 포화를 튕겨 내고 그림자와 함께 표적을 베어 넘깁니다.',
      flavor: '"총도 방패도 필요 없다. 일격에 모든 것을 베어 가르는 그림자만 남겨라." (구동 부문 도검 시제 팀)',
      presetLabel: 'MK-7309/D 참영의 별 (순수 근접 / 그림자 / 소용돌이)',
    },
    'CL-61': {
      name: '작열의 별',
      title: '스타게이저 사양: 작열의 별',
      code: 'Σ-3104.C',
      division: '순환 부문',
      fullCode: 'Σ-3104.C // 순환 부문',
      concept: '극한 열 출력 / 흑체 열 구역 / 열 피해 흡수',
      memo: '모든 피해로 열 구역을 확산시키고 열 피해로 생명력을 흡수하는 극한 열 출력 기체.',
      desc: '4장의 태양 방열 날개와 노출된 노심을 갖춘 순환 부문의 극한 열 출력 기체. 모든 일격을 흑체 열 구역으로 전환해 전장 자체를 녹여 버립니다.',
      flavor: '"냉각 계통은 제거했다. 전장 전체를 융점까지 끌어올린다." (순환 부문 열역학 팀)',
      presetLabel: 'Σ-3104.C 작열의 별 (소각로 / 흑체 열 / 열 치명타)',
    },
    'CL-62': {
      name: '불굴의 별',
      title: '스타게이저 사양: 불굴의 별',
      code: 'Ω-3208.C',
      division: '순환 부문',
      fullCode: 'Ω-3208.C // 순환 부문',
      concept: '최대 생명력 비례 / 마음의 상처 / 필사의 회복',
      memo: '최대 생명력과 마음의 상처 중첩에 비례해 화력이 치솟는 거대 생존 기체.',
      desc: '구조 균열을 출력 증폭기에 직결한 순환 부문의 거대 기체. 압도적인 질량과 상처를 순수 화력으로 전환하며, 붕괴 직전에서 극한의 재생력을 발휘합니다.',
      flavor: '"피해를 입을수록 출력이 치솟는다고? 그래, 전부 설계대로다." (순환 부문 생체 장갑 팀)',
      presetLabel: 'Ω-3208.C 불굴의 별 (최대 생명력 / 질량 등가 / 마음의 상처)',
    },
    'CL-63': {
      name: '재생의 별',
      title: '스타게이저 사양: 재생의 별',
      code: 'Φ-3316.C',
      division: '순환 부문',
      fullCode: 'Φ-3316.C // 순환 부문',
      concept: '자동 리페어 / 초과 회복 열 구역 / 전 충전 순환',
      memo: '초과 리페어 회복량을 거대한 열 구역과 모든 충전으로 전환하는 자율 수복 기체.',
      desc: '나노 결정 날개와 등부 회전 광륜을 갖춘 순환 부문의 자율 수복 기체. 넘쳐흐르는 리페어 회복량을 거대한 주변 열 구역으로 방출해 공수 일체의 자급 순환을 완성합니다.',
      flavor: '"부서지는 속도보다 고치는 속도가 빠르다면, 그것은 불멸과 다름없다." (순환 부문 나노 재생 팀)',
      presetLabel: 'Φ-3316.C 재생의 별 (리페어 열 구역 / 전 충전)',
    },
  },
});

})(window.DanmakuProto = window.DanmakuProto || {});
