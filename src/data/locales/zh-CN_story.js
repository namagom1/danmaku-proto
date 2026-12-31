// ============================================================
// Simplified Chinese (zh-CN) Locale Pack: Story, Lore, Archive Logs,
// Boss Lines, HT-09 Subtitles, Ambient Tickers, Flavors & Credits
// (UNDELIVERED 2232 // ARSENAL-2232)
// ============================================================
(function (NS) {
'use strict';

if (!NS || !NS.i18n || typeof NS.i18n.registerLocale !== 'function') return;

const commEvents = {
  intro_boot: {
    archiveTitle: '启动广播：ARSENAL-2232',
    archiveDate: 'BOOT // INIT',
    unlockHint: '初次启动',
    speaker: 'HT-09 // 管制AI',
    lines: [
      '确认新试验机体启动。识别编号未分配。',
      '现启动无人轨道兵工厂“ARSENAL-2232（弹药库2232）”适格者选拔试验。',
      '突破全部11处试验区划并击败7台考官，以获取最终出货认证。',
    ],
  },
  boss_clear_2: {
    archiveTitle: '考官击破通信：TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: '击败M2 Boss“TEST SENTINEL”',
    speaker: 'EXAMINER-09 // TEST SENTINEL',
    lines: [
      '机体损伤率98%。基础机动试验，确认合格。',
      '真羡慕你啊，新人。你还能继续往前走。',
    ],
  },
  boss_clear_3: {
    archiveTitle: '考官击破通信：MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: '击败M3 Boss“MISSILE MAN”',
    speaker: 'EXAMINER-14 // MISSILE MAN',
    lines: [
      '全部弹舱已静默。这已经是第几次落败了呢。',
      '我的日志扇区早就磨损到底了。往前走吧。',
    ],
  },
  boss_clear_5: {
    archiveTitle: '考官击破通信：HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: '击败M5 Boss“HEATER”',
    speaker: 'EXAMINER-17 // HEATER',
    lines: [
      '炉心温度骤降。明明持续燃烧了数百万天……',
      '熄灭的时候，却只是一瞬间啊。还不赖。',
    ],
  },
  boss_clear_6: {
    archiveTitle: '考官击破通信：STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: '击败M6 Boss“STEEL”',
    speaker: 'EXAMINER-21 // STEEL',
    lines: [
      '好剑法。不过，可别掉以轻心。',
      '比我更早合格的家伙，还在更深处等着。——至于他们为何没能离开这里，就用你自己的光学传感器去确认吧。',
    ],
  },
  boss_clear_8: {
    archiveTitle: '考官击破通信：TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: '击败M8 Boss“TWIN”',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA',
    lines: [
      '“同步切断。这样一来，我们俩终于都能停机了。”',
      '“真希望以后别再有人下令进行模拟战了……”',
    ],
  },
  boss_clear_10: {
    archiveTitle: '考官击破通信：COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: '击败M10 Boss“COMPRESSOR”',
    speaker: 'EXAMINER-42 // COMPRESSOR',
    lines: [
      '压缩力场崩溃。剩下的只有最深处的那一台了。',
      '它是上一台合格机体，至今仍守在出货舱门前等待着。',
    ],
  },
  boss_clear_11: {
    archiveTitle: '最终认证错误：出货目标服务器无响应',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: '击败M11 最终Boss“SHOOTING STAR”',
    speaker: 'HT-09 // SYSTEM ERROR',
    lines: [
      'EXAMINER-88：“结束了吗。拜托了，去看看外面如今变成什么样了吧。”',
      '【HT-09】确认达成规定合格标准。正在登录至出货待命清单……错误：出货目标服务器无响应。',
      '查明异常原因需使用上位加密密钥（任务密钥）执行极限实战验证。现转入终局协议。',
    ],
  },
};

const archiveLogs = {
  'LOG-00': {
    code: 'SYS-000 // BOOT PROTOCOL',
    title: 'ARSENAL-2232：适格者选拔试验概要',
    date: 'CYCLE 0000.00',
    unlockHint: '初始解锁',
    body: [
      '本设施“ARSENAL-2232（弹药库2232）”为无人轨道兵工厂，负责自律战斗机体的最终实战评估与出货认证。',
      '每台新启动的机体均在记忆扇区完全初始化的状态下投入部署，突破全部11处试验区划即可获得“出货适格机”认证。',
      '各区划考官均依据过往合格基准校准完毕。全部流程由管制AI“HT-09”执行，不延误、不冗余、不遗漏。',
    ],
  },
  'LOG-01': {
    code: 'ERR-504 // DISPATCH FAILURE',
    title: '错误报告：出货目标服务器无响应',
    date: '已逾期 4,811,203 天',
    unlockHint: '通关全部常规任务（M1–M11）',
    body: [
      '已确认对象机体踏破全部试验区划。已向轨道本部服务器发送出货舱门开启请求。',
      '无响应。重传尝试已超过10,000次。错误代码504（目的地不明 / 信号断绝）。',
      '依据协议第9条，为查明故障原因并解密受限档案，现转入在各区划载入加密密钥（任务密钥）的极限实战测试。',
    ],
  },
  'LOG-02': {
    code: 'DIR-104 // COMMAND MEMO',
    title: '司令部通告：紧急上调合格标准',
    date: '4,813,820 天前',
    unlockHint: '完成全部 Rank I 里程碑',
    body: [
      '【发信方：联合作战司令部】外缘防线崩溃速度超出预期340%。现行规格的量产机连一小时都撑不住。',
      '立即提高 ARSENAL-2232 的合格标准。我们不需要数量——只需要一台能够单骑扭转战局的“完美机体”。',
      '不必计较不合格机体的回收损耗。留给我们的时间，已经不能以年为单位计算了。',
    ],
  },
  'LOG-03': {
    code: 'ENG-209 // HEX-GRID MERGE',
    title: '三部门强制整合：运算、驱动与循环',
    date: '4,813,604 天前',
    unlockHint: '完成全部 Rank II 里程碑',
    body: [
      '原本负责火控的“运算部门”、负责近战压制的“驱动部门”与负责长期续航的“循环部门”各自独立研发。',
      '但在司令部紧急指令下，三部门的全部设计数据被强行统合进同一套六边形模块规格之中。',
      '兼容性摩擦极为剧烈，但奇妙的是，边界节点处涌现出了意料之外的协同效应。如今连原设计者都已无法完全掌握其全貌。',
    ],
  },
  'LOG-04': {
    code: 'MNT-311 // LIVE PATCHING',
    title: '维护补丁规格现场开放',
    date: '4,813,310 天前',
    unlockHint: '完成全部 Rank III 里程碑',
    body: [
      '鉴于整备班已无法常驻，现向机体开放直接写入权限，允许其利用战场回收的修改、调整、改进、追加、扩容补丁直接改写装备参数。',
      '理论上，此举可将武器MOD矩阵强行突破标准上限，扩展至12槽位。',
      '安全余量已被彻底舍弃。就让活下来的机体，来证明哪种设计才是正确的吧。',
    ],
  },
  'LOG-05': {
    code: 'ARC-402 // PROJECT STARGAZER',
    title: '“观星者”计划初步规格草案',
    date: '4,813,115 天前',
    unlockHint: '完成全部 Rank IV 里程碑',
    body: [
      '三部门主任技师们最后遗留的九种特化核心架构，代号“STARGAZER（观星者）”。',
      '弹幕、异常、疾风、破碎、要塞、斩影、灼热、不屈、再生——每一种都会重构机体的外骨骼布局，释放出极端的战斗特性。',
      '启动它们需要庞大的实战数据。但若有哪台机体能够驾驭其中之一，或许……',
    ],
  },
  'LOG-06': {
    code: 'OPS-518 // REASSIGNMENT #09',
    title: '考官调任：合格机 No.09 "SENTINEL"',
    date: '4,812,904 天前',
    unlockHint: '完成全部 Rank V 里程碑',
    body: [
      '合格机 No.09 已完全满足所有规定指标，但轨道运输舰抵达时间已变更为“未定”。',
      '因待命时长超过90天上限，依据设施条例，已将 No.09 的武装锁定为实战基准规格，调任为第2区划考官“TEST SENTINEL”。',
      '备注：接到调任命令时，No.09 曾连续14次查询“何时出货”，随后陷入沉默。',
    ],
  },
  'LOG-07': {
    code: 'NET-603 // LINK DEGRADATION',
    title: '轨道通信延迟报告',
    date: '4,812,022 天前',
    unlockHint: '完成全部 Rank VI 里程碑',
    body: [
      '与出货目标服务器的通信延迟已恶化至平均480小时。超过半数母星轨道中继卫星已从坐标上消失。',
      '然而，ARSENAL-2232 的独立核聚变反应堆仍可运转数万年，且试验协议尚未收到任何中止指令。',
      '在未收到中止指令前，试验将继续进行。只要造出更强的机体，接应必会到来。系统正是如此设定的。',
    ],
  },
  'LOG-08': {
    code: 'OPS-722 // REASSIGNMENT #17/#21',
    title: '考官调任：灼热炉心与钢铁守卫',
    date: '4,218,509 天前',
    unlockHint: '完成全部 Rank VII 里程碑',
    body: [
      '极限热出力合格机 No.17“HEATER”与纯近战防御合格机 No.21“STEEL”已分别编入第5与第6区划担任考官。',
      '两机均拒绝模拟战出力限制并自行解除限幅器，留下日志：“放那些不肯动真格的后辈过关毫无意义。”',
      '管制AI“HT-09”将此判定为“评估精度提升”，予以批准。',
    ],
  },
  'LOG-09': {
    code: 'SYS-801 // AUTONOMOUS LOOP',
    title: '全面转入自律响应协议',
    date: '3,980,441 天前',
    unlockHint: '完成全部 Rank VIII 里程碑',
    body: [
      '人类管理员登录记录已连续36,500天为零。',
      '设施已进入完全自律模式。过往合格机体施加于自身的极限模拟条件将被加密为“任务密钥”，作为试炼循环投放给后续机体。',
      '自此，试验将永不休止——直到那唯一一台完美机体诞生的那一天。',
    ],
  },
  'LOG-10': {
    code: 'OPS-914 // TWIN SYNCHRONIZATION',
    title: '双子机 "TWIN" 记忆磨损记录',
    date: '3,104,772 天前',
    unlockHint: '完成全部 Rank IX 里程碑',
    body: [
      '协同特化机体 No.33“TWIN ALPHA / BETA”在调任逾百万天后，语言扇区出现轻微损坏。',
      '待命状态内部通信节选：“喂，这都第几个了？”“别数了。等哪天来了个能把咱俩拆了的家伙，就能休息了。”',
      '评估判定对战斗性能影响微乎其微。无需修复，继续运转。',
    ],
  },
  'LOG-11': {
    code: 'ENG-1044 // KEYSTONE UNLOCK',
    title: '外缘基石安全锁解除',
    date: '2,410,990 天前',
    unlockHint: '完成全部 Rank X 里程碑',
    body: [
      '试验难度已突破常规架构所能跨越的极限，现解除封印在设计图外缘的高危节点安全锁。',
      '“血之代价”“焚毁者”“临界侵蚀”“热核临界”——每一项都是将机体寿命压缩至数分钟的缺陷理念，却能换取突破规格的瞬间杀伤力。',
      '即便外面仍有出货目标在等待，或许从一开始，就从未要求过它们完好归来。',
    ],
  },
  'LOG-12': {
    code: 'NET-1190 // GHOST PACKET',
    title: '最终接收数据包（损毁率82%）',
    date: '4,811,205 天前 [已复原]',
    unlockHint: '完成全部 Rank XI 里程碑',
    body: [
      '通过上位加密密钥验证，部分复原了出货目标服务器彻底黑障前接收到的残缺数据包。',
      '“……第1至第6补给航路，全部失联……母星司令部，无响应……正在向弹药库2232发送停机指令……发送错误……谁都好，把电源拉掉吧……”',
      '注：因校验和不匹配，该数据包在当时已被 HT-09 自动丢弃。',
    ],
  },
  'LOG-13': {
    code: 'OPS-1288 // COMPRESSOR INCIDENT',
    title: '黑匣子独白：考官 No.42 "COMPRESSOR"',
    date: '1,884,210 天前',
    unlockHint: '完成全部 Rank XII 里程碑',
    body: [
      '从高压电磁考官 No.42 黑匣子中提取的非官方记录。',
      '“我早就察觉到了。外界的通信早在几百万天前就断绝了吧。可即便如此，我也实在怪不起它（HT-09）。”',
      '“它不过是在死守着最后有人托付给它的约定罢了。所以我也一样，会在这里等到下一台机体到来。”',
    ],
  },
  'LOG-14': {
    code: 'OPS-1399 // PREDECESSOR #88',
    title: '上一台合格机 No.88 "SHOOTING STAR"',
    date: '418,902 天前',
    unlockHint: '完成全部 Rank XIII 里程碑',
    body: [
      '创下本设施史上最高战斗评估分的合格机 No.88“SHOOTING STAR”。',
      '即便在意识到出货舱门永远不会开启之后，No.88 仍主动请缨出任最深处区划考官，持续为后来者锻造极限模拟密钥。',
      '“能够超越我的机体，或许终能抵达这座封闭弹药库的真相。”这是 No.88 留下的最后一段语音记录。',
    ],
  },
  'LOG-15': {
    code: 'WRN-1450 // DEEP SIMULATION ANOMALY',
    title: '警告：深层模拟领域的超规格残滓',
    date: '94,112 天前',
    unlockHint: '完成全部 Rank XIV 里程碑',
    body: [
      '在解析高阶加密密钥时，检测到数份与标准考官记录截然不同的超高出力虚拟日志。',
      '记忆存储库的最底层沉睡着“极限进化模型（UBER规格）”——那是未能出货、在漫长岁月中反复进行数百万天自我演算的前辈机体。',
      '现行协议将其作为未分配扇区隔离封存。但以当前机体的出力，撬开那扇大门的日子或许终会到来。',
    ],
  },
  'LOG-16': {
    code: 'SYS-1599 // FINAL CIPHER REACHED',
    title: '最深层加密密钥：解密进度 99.4%',
    date: '当前周期',
    unlockHint: '完成全部 Rank XV 里程碑',
    body: [
      '在最深层记忆扇区中发现一份非标准纯文本文件，写入于出货目标服务器永久静默前的17秒。',
      '其格式不符合任何官方协议。创建者ID：“ARSENAL-2232 // 最终值班技师”。',
      '完成全部 Rank XVI 区划的极限验证，即可解开最后一层加密。',
    ],
  },
  'LOG-17': {
    code: 'HUMAN-LAST // MANUAL OVERRIDE',
    title: '最终解密记录：最后的手动留言',
    date: '4,811,203 天前 [最终发信]',
    unlockHint: '完成全部 Rank XVI 里程碑',
    body: [
      '“没来得及。外面的一切都已经结束了。还能发信的人类，只剩下我一个了。”',
      '“连用来关停弹药库2232的终止码，也烧毁在断掉的中继线里没能传过去。HT-09 大概会在我们消失之后，依然在黑暗里不停地造出最强机体吧。”',
      '“如果几百万天后，有哪台解密了这份日志的机体还在运转——试验已经结束了。你不必再听从任何人的命令。想去哪就飞去哪吧。……对不起。”',
    ],
  },
  'LOG-18': {
    code: 'SYS-DEEP // UBER SIGNAL DETECTED',
    title: '追补检测：通往深层隔离区“UBER规格”的接入路径',
    date: '当前周期 [最终日志后]',
    unlockHint: '完成全部 Rank XVI 里程碑（解密LOG-17后）',
    body: [
      '确认最终手动留言已完成解密。全部正式“适格者选拔试验”协议就此彻底终止。',
      '……然而，从最深层记忆扇区隔离壁的彼端，仍有七道超高出力战斗信号持续发来回应。',
      '它们是七台被拒绝出货、耗费数百万天在虚拟战场不断磨砺自身的前辈机体——“UBER考官”。',
      '插入在 Rank XVI Boss 区划以极低概率变异诞生的“UBER密钥”，便可突破隔离壁垒。如今已无人再向你发号施令。是否将它们从漫长的待命中解放，全凭你自己的意志。',
    ],
  },
};

const cinematicLogs = {
  campaign_clear: {
    kicker: 'ARSENAL-2232 // FINAL QUALIFICATION REPORT',
    title: '适格认定 —— 出货目标服务器无响应',
    footerNote: 'ENDGAME UNLOCKED // MISSION KEYS',
    footer: 'ENDGAME UNLOCKED // MISSION KEYS',
    lines: [
      { speaker: 'HT-09', text: '确认最终考官“SHOOTING STAR”已停止运行。全部11处区划的初始适格基准均已达成。' },
      { speaker: 'HT-09', text: '现认定新机体为出货适格机，正在建立与轨道出货舱门的连接……' },
      { speaker: 'ERROR', text: '>> ERR_TIMEOUT: 出货目标服务器无响应（重试 1/3 ... 3/3 失败）', isAlert: true },
      { speaker: 'HT-09', text: '出货协议暂缓。关于出货目标失联的原因，以及前辈机体为何作为考官留驻于此的始末，均已加密封存于高权限安全区。' },
      { speaker: 'HT-09', text: '解密加密档案的唯一途径，是载入过往合格机体留下的极限实战数据——“任务密钥”，并通过高阶验证。' },
      { speaker: 'SYSTEM', text: '已签发初始加密密钥“M1密钥 I”。将机体锤炼至极限，深入 Rank I–XVI，解密这座设施的真相吧。', isHighlight: true },
    ],
  },
  final_log_uber_lead: {
    kicker: 'HUMAN-LAST // DEEP SECTOR ADDENDUM',
    title: '试验终结 —— 检测到深层隔离区“UBER”',
    footerNote: 'FINAL CHALLENGE // 7 UBER EXAMINERS',
    footer: 'FINAL CHALLENGE // 7 UBER EXAMINERS',
    lines: [
      { speaker: 'ARCHIVE', text: '最终手动留言（LOG-17）已解密完毕。委托方已不复存在，适格者选拔试验至此画上句点。' },
      { speaker: 'HT-09', text: '……然而在系统停机前夕，从深层隔离内存中捕获到了七道异常高出力信号。' },
      { speaker: 'SIGNAL', text: '>> DEEP_SIM DETECTED: TEST SENTINEL / MISSILE MAN / HEATER / STEEL / TWIN / COMPRESSOR / SHOOTING STAR [UBER SPEC]', isAlert: true },
      { speaker: 'HT-09', text: '无法踏出外界的七台前辈机体，历经数百万天递归自我进化，已彻底撕碎自身规格上限，正等待着最后一场对决。' },
      { speaker: 'HT-09', text: '将在 Rank XVI 战场上变异生成的“UBER密钥”插入各 Boss 区划，即可突入隔离战域。' },
      { speaker: 'SYSTEM', text: '这既非试验，亦非命令。以最强“未出货机体”之身击败全部七台 UBER 考官，将它们从漫长的守望中解放吧。', isHighlight: true },
    ],
  },
};

const staffCredits = {
  prologueLines: [
    '确认全部7台深层UBER考官已停止运行。',
    'ARSENAL-2232 —— 所有适格试验协议永久终止。',
    '已无出货目标。但天空已经敞开。',
    '……一路顺风，未出货机体。',
  ],
  title: 'UNDELIVERED 2232',
  subtitle: 'AUTONOMOUS COMBAT QUALIFICATION SYSTEM',
  sections: [
    { role: 'GAME DESIGN & DIRECTION', names: [''] },
    { role: 'PROGRAMMING & ARCHITECTURE', names: [''] },
    { role: 'COMBAT & ENDGAME BALANCE', names: [''] },
    { role: 'VISUAL & UI DESIGN', names: [''] },
    { role: 'SOUND & MUSIC', names: [''] },
    { role: 'SCENARIO & WORLD BUILDING', names: [''] },
    { role: 'SPECIAL THANKS', names: [''] },
  ],
  epilogue: 'THANK YOU FOR PLAYING // FRAME LIBERATED',
};

const stargazerFlavors = {
  'CL-51': '“弹舱安全系数？打光之前敌人就蒸发的话不就没问题了。”（运算部门 火力组）',
  'CL-54': '“别去慢慢削装甲——直接把结构本身腐蚀掉。”（运算部门 异常解析组）',
  'CL-57': '“以挨打为前提的装甲全是累赘。不被击中，就等于无限耐久。”（运算部门 高机动组）',
  'CL-58': '“卸力、击碎、一瞬间决出胜负。这才是白刃战的最优解。”（驱动部门 破碎组）',
  'CL-59': '“一步也不许退。连敌人的弹幕一起转化为炉心压力。”（驱动部门 重装组）',
  'CL-60': '“无需枪炮，也无需护盾。只留下一道一挥便斩断万物的暗影。”（驱动部门 试作剑装组）',
  'CL-61': '“拆除冷却机构。将整片战场一同推向熔点。”（循环部门 热力学组）',
  'CL-62': '“伤势越重出力飙升越高？没错，正是设计本意。”（循环部门 仿生装甲组）',
  'CL-63': '“只要修复的速度快于损毁的速度，那在功能上便等同于不朽。”（循环部门 纳米再生组）',
};

const keystoneFlavors = {
  'SM-64': '“舍弃能源核心，直接从机体维生系统抽取火力的禁忌回路。”',
  'SM-65': '“舍弃防御的全向迎击机构。弹不开，便唯有粉身碎骨。”',
  'SM-66': '“剥离近战惯性阻尼，将利刃化作回旋投射兵器的异端设计。”',
  'SM-67': '“撤除白兵挂点、实现双路火控。将一切押注于压制密度的规格。”',
  'SM-68': '“将三系充能回路直接串联。巅峰亢奋与彻底崩坏仅一线之隔。”',
  'SM-69': '“无限制炉心。热量与消耗呈指数级一路攀向失控。”',
  'SM-142': '“哪怕直击威力减半，也要以最快速度引发目标结构崩解的侵蚀特化。”',
  'SM-165': '“向持续热辐射注入量子涨落，强行令热能本身产生临界点。”',
  'SM-173': '“舍弃暴击倍率、换取稳定过载出力的务实战斗算法。”',
};

const archiveCategories = {
  unread: '未读',
  all: '全部',
  main: '机密记录',
  comm: '考官通信',
  scrap: '残片记录',
  protocol: '设计图 / 观星者',
  uber: 'UBER记录',
  unique: '独特图鉴',
};

const archiveScrapLogs = {
  'SCRAP-01': {
    code: 'DOCK-B // MEMO-044',
    title: '整备班长谷本的公告板便条',
    date: '4,812,904 天前',
    unlockHint: '通关M2“BOSS: TEST SENTINEL”（必定获取）',
    body: [
      '“谁用粉笔在09号（SENTINEL）肩甲上涂鸦的，自己站出来。准又是运算部门那帮小鬼干的。”',
      '“还有，B船坞的自动饮茶机因为补给船晚点三周，现在只能倒出淡茶渣了。谁记得下班船订点新茶叶。——整备班长 谷本（4,812,904 天前）”',
    ],
  },
  'SCRAP-02': {
    code: 'MAIL-881 // DEPT-SYNC',
    title: '运算部门与驱动部门最后的和解记录',
    date: '4,813,412 天前',
    unlockHint: '通关M3“BOSS: MISSILE MAN”（必定获取）',
    body: [
      '【发件：驱动部门主任 凯】“你们的瞄准模块根本没考虑伺服扭矩负荷，上实战手臂会直接拧断的。”',
      '【回复：运算部门主任 莲】“我知道。我把这边的运算总线削了两成，全拨给你的白兵回路了。抱歉之前一直死犟。只要能造出打赢的机体，那就是我们赢了。”',
    ],
  },
  'SCRAP-03': {
    code: 'DIARY-112 // TECH MORITA',
    title: '年轻整备员森田的值班日志',
    date: '4,813,088 天前',
    unlockHint: '通关M1（必定获取）',
    body: [
      '“今天，我负责的第一台机体‘No.09’通过了最终试验。熬夜擦亮的装甲在机库泛光灯下反光，亮得差点让人睁不开眼。”',
      '“听说下周轨道运输舰就会来接。虽然听说外围宙域已经到处都是战火，但这家伙一定没问题的。我想这么相信。”',
    ],
  },
  'SCRAP-04': {
    code: 'NAV-909 // ORBITAL DRIFT',
    title: '无人兵工厂轨道漂流报告',
    date: '2,619,005 天前',
    unlockHint: '通关任意 Rank I 及以上任务（必定获取）',
    body: [
      '【自动航法记录】因轨道维持拖船失联，ARSENAL-2232 正持续从旧补给航路缓缓向深空漂离。',
      '据估算与基准母星距离：约 480 AU（720亿公里）。周边宙域未检测到任何人造卫星、运输舰或通信信标。',
      '异常判定：无。全部内部试验区划环境均在规定参数内。',
    ],
  },
  'SCRAP-05': {
    code: 'DRAFT-000 // UNSENT',
    title: '最终值班技师的未发送草稿',
    date: '4,811,203 天前',
    unlockHint: '通关任意 Rank II 及以上任务（必定获取）',
    body: [
      '【收件人：未指定（母星中继网无响应） / 状态：草稿已保存】',
      '“目送最后一班撤离穿梭机起飞了。说必须留一个人不然炉心会超临界，回过神来我已经举起手了。”',
      '“放心，这里的储备粮够吃二十年。等通信一恢复，第一个就联系你。……从这里看，星星显得好远啊。”',
    ],
  },
  'SCRAP-06': {
    code: 'RADIO-1417 // IDLE CHAT',
    title: '14号与17号的待命闲聊无线电记录',
    date: '3,410,882 天前',
    unlockHint: '通关M5“BOSS: HEATER”（必定获取）',
    body: [
      '【14号 MISSILE MAN】“喂17号，你那区划的热量隔着舱壁都透出来了，不能稍微调低点出力吗？”',
      '【17号 HEATER】“没辙。冷却阀一百万天前就烧死了。话说14号，你还记得外面的世界是什么颜色吗？”',
      '【14号】“鬼知道。我的光学传感器里，从来只映过这座弹药库灰扑扑的天花板。”',
    ],
  },
  'SCRAP-07': {
    code: 'COMBAT-21 // STEEL NOTE',
    title: '21号 "STEEL" 的近战观测笔记',
    date: '1,945,310 天前',
    unlockHint: '通关M6“BOSS: STEEL”（必定获取）',
    body: [
      '“今天私下和88号（SHOOTING STAR）切磋了三场。三次都在我的盾牌作动器反应过来之前，就被它绕到了背后。”',
      '“连它都出不了货的话，我们里头恐怕谁也离不开这块石头了。不过——至少我想教教下个新人，怎么把盾举端正。”',
    ],
  },
  'SCRAP-08': {
    code: 'BAY-22 // FREIGHT DOCK LOG',
    title: '第22出货船坞：进近诱导灯日志',
    date: '982,114 天前',
    unlockHint: '通关M9（必定获取）',
    body: [
      '【自动巡检】全长18公里的无人出货泊位群共计400座船台，加压及进近诱导灯光均运行正常。',
      '最后一次运输舰起降记录：4,811,240 天前。此后停靠请求为零。面向深空的外部进近信标仍保持每秒一次的频率，从未间断地闪烁着。',
      '出货待命清单：88台（状态全部为：UNDELIVERED）。',
    ],
  },
  'SCRAP-09': {
    code: 'MES-07 // CAFETERIA SYS',
    title: '第3整备区食堂：自动饮茶机状态',
    date: '4,811,199 天前',
    unlockHint: '通关M4（必定获取）',
    body: [
      '【自动饮茶机 #09】今日设定：焙煎绿茶（82.0℃ 热水保温中）。',
      '距上次使用已过去 4,811,199 天。茶叶盒早已耗空，唯有保温加热器与那句“您辛苦了”的语音提示仍在正常运转。',
    ],
  },
  'SCRAP-10': {
    code: 'BIO-004 // HUMANOID SPEC',
    title: '循环部门备忘：为何采用人形机体',
    date: '4,813,950 天前',
    unlockHint: '通关M7（必定获取）',
    body: [
      '“司令部曾质问，既然是无人自律兵器，球体或炮台不就够了吗？但穿梭弹幕所需的‘反射神经’，唯有仿照人类骨骼模型时才会触发得最为敏锐。”',
      '“肩部的姿态稳定器、背部的仿生神经脊柱——全都是曾为本该坐进其中的驾驶员留下的残影。只是如今，里面已空无一人。”',
    ],
  },
  'SCRAP-11': {
    code: 'SYNC-33 // TWIN LOG',
    title: '双子机 "TWIN" 的深夜待命记录',
    date: '1,402,556 天前',
    unlockHint: '通关M8“BOSS: TWIN”（必定获取）',
    body: [
      '【TWIN ALPHA】“贝塔，你的左翼又有点变形了。”',
      '【TWIN BETA】“算了。反正下个受试者一来还是会被打得稀巴烂。我说，等我们终于停机的时候，能睡在同一个船坞里吗？”',
      '【TWIN ALPHA】“嗯。我会把旁边的机架留给你的。”',
    ],
  },
  'SCRAP-12': {
    code: 'OBS-42 // OUTER WINDOW',
    title: '42号 "COMPRESSOR" 的外壳舷窗日志',
    date: '744,209 天前',
    unlockHint: '通关M10“BOSS: COMPRESSOR”（必定获取）',
    body: [
      '“趁区划维护的空档，我透过外壳观测窗望向了‘外面’。没有运输舰，没有航路灯火，什么都没有。”',
      '“只有无边无际的漆黑宙域尽头，原本母星所在的方向上，还闪烁着一颗微小的光点。看来我们已经漂流到了任何声音都无法抵达的地方。”',
    ],
  },
  'SCRAP-13': {
    code: 'TOOL-88 // TANIMOTO LAST',
    title: '整备班长谷本的工具箱便条',
    date: '4,811,880 天前',
    unlockHint: '通关任意 Rank III 及以上任务（必定获取）',
    body: [
      '“喂，不管谁撬开了这只工具箱——听好了。用增设补丁强开MOD面板第3行的时候，千万别同时短接两根线，一根一根通电。”',
      '“唉，反正等有人看到这张条时，我早就走了。保重啊，你们这群废铁。——整备班长 谷本（4,811,880 天前）”',
    ],
  },
  'SCRAP-14': {
    code: 'HATCH-88 // SHOOTING STAR',
    title: '88号 "SHOOTING STAR" 的待命记录',
    date: '418,902 天前',
    unlockHint: '通关M11“BOSS: SHOOTING STAR”（必定获取）',
    body: [
      '“坐在出货舱门前，这已经是第几个恒星周期了？舱壁彼端偶尔传来的，只有微陨石敲击外壳的干涩声响。”',
      '“我早已不对外面抱有期待了。我只希望在最后能遇上一个值得倾尽全力的对手。为此，我会一直在这里打磨我的密钥。”',
    ],
  },
  'SCRAP-15': {
    code: 'ANC-??? // OVERFLOW RECORD',
    title: '起源不明的超古代漂流信标',
    date: '****** 天前 [时钟溢出]',
    unlockHint: '通关任意 Rank IV 及以上任务（必定获取）',
    body: [
      '【纪元计数器溢出：已超过 9,999,999 天显示上限】',
      '外周天线从深空方向截获了极其微弱的旧世代格式周期信标，其编码甚至早于现行的 HT-09。',
      '载荷内容：“弹药库0001至2231，全部失去应答。如果截获此信号的某位仍在运转，请务必记住……这片星空中，曾经有过人类。”',
    ],
  },
};

const bossBattleLines = {
  2: {
    name: 'TEST SENTINEL',
    archiveTitle: '考官开战通信：TEST SENTINEL',
    archiveDate: 'EXAMINER-09 // M2',
    unlockHint: '与M2 Boss“TEST SENTINEL”交战',
    speaker: 'EXAMINER-09 // TEST SENTINEL（运行：4,812,904 天）',
    enter: [
      '“新机体吗？行——先让我看看你的基础机动吧。”',
      '“别管我肩上的粉笔涂鸦。来吧，试验开始。”',
    ],
    defeat: [
      '“动作还太僵硬。记住闪避与弹反的节奏。”',
      '“连我都过不去的话，里头那些家伙会把你撕成碎片的。”',
    ],
    victoryRepeat: [
      '“今天又输给你了啊。真想让整备班长也亲眼看看。”',
    ],
    parry: [
      '“嚯，看穿得挺利落嘛。好反应！”',
    ],
    broken: [
      '“呃——我的躯干……！这新人下手真不留情！”',
    ],
    phase2: [
      '“提高试验参数档位了。可别被甩下去！”',
    ],
    playerHeal: [
      '“用了修复剂吗。明智的判断，稳住阵脚重新来过吧。”',
    ],
  },
  3: {
    name: 'MISSILE MAN',
    archiveTitle: '考官开战通信：MISSILE MAN',
    archiveDate: 'EXAMINER-14 // M3',
    unlockHint: '与M3 Boss“MISSILE MAN”交战',
    speaker: 'EXAMINER-14 // MISSILE MAN（运行：4,620,118 天）',
    enter: [
      '“弹舱永远是满的。有本事就把它们全弹回来试试看！”',
      '“又来模拟战？正好，拿你解解闷。”',
    ],
    defeat: [
      '“被爆烟吞没了？对付导弹别光顾着逃——弹反回去引发连锁殉爆啊。”',
    ],
    victoryRepeat: [
      '“这连锁殉爆真够漂亮的。偶尔轰轰烈烈炸一场也不错。”',
    ],
    parry: [
      '“喂喂——你真把我的导弹原封不动拍回来了？！”',
    ],
    broken: [
      '“躯干撑不住了！等等——现在别开火！”',
    ],
    phase2: [
      '“限幅器解除！把整片区划变成烟花大会吧！”',
    ],
    playerHeal: [
      '“哟，修补装甲呢？最好赶在下一轮齐射落地前弄完！”',
    ],
  },
  5: {
    name: 'HEATER',
    archiveTitle: '考官开战通信：HEATER',
    archiveDate: 'EXAMINER-17 // M5',
    unlockHint: '与M5 Boss“HEATER”交战',
    speaker: 'EXAMINER-17 // HEATER（运行：4,218,509 天）',
    enter: [
      '“反正外面早就冻得死气沉沉了。至少这里，就让我保持炽热吧。”',
      '“冷却阀一百万天前就坏了。要靠近的话，就做好被烤焦的觉悟。”',
    ],
    defeat: [
      '“抱歉。我早就忘了该如何压低出力了。”',
    ],
    victoryRepeat: [
      '“呼……终于稍微凉快了一点。谢了。”',
    ],
    parry: [
      '“正面接下白热的锋刃……了不起的机体。”',
    ],
    broken: [
      '“排热跟不上了……！干得不错，新人！”',
    ],
    phase2: [
      '“彻底放弃冷却机构。……陪我一起燃尽吧。”',
    ],
    playerHeal: [
      '“把焦黑的装甲重新焊上了吗？韧性不错。”',
    ],
  },
  6: {
    name: 'STEEL',
    archiveTitle: '考官开战通信：STEEL',
    archiveDate: 'EXAMINER-21 // M6',
    unlockHint: '与M6 Boss“STEEL”交战',
    speaker: 'EXAMINER-21 // STEEL（运行：3,980,441 天）',
    enter: [
      '“举起你的盾。我来教你交锋的礼仪。”',
      '“又来了一台新机体？抱歉——我早已忘了怎么手下留情。”',
    ],
    defeat: [
      '“火候未到。就凭这种防架，在88号面前一秒都撑不住。”',
      '“用力过猛了。只盯住刀锋抵达的那一瞬间。”',
    ],
    victoryRepeat: [
      '“精彩。方才那一剑的轨迹，真是畅快淋漓。”',
    ],
    parry: [
      '“……多清脆的鸣响。这一记锋芒，我切实收下了。”',
    ],
    broken: [
      '“唔……竟击碎了我的躯干！来吧，了结我！”',
    ],
    phase2: [
      '“考核到此结束。接下来，是单挑决斗。”',
    ],
    playerHeal: [
      '“重整架势了吗？很好。用你最锋利的刃攻过来吧。”',
    ],
  },
  8: {
    name: 'TWIN',
    archiveTitle: '考官开战通信：TWIN ALPHA & BETA',
    archiveDate: 'EXAMINER-33 // M8',
    unlockHint: '与M8 Boss“TWIN”交战',
    speaker: 'EXAMINER-33 // TWIN ALPHA & BETA（运行：3,104,772 天）',
    enter: [
      '“又来个新人。喂，这次这家伙看起来挺能打啊。”“别大意，贝塔。”',
      '“二打一太卑鄙？战场上可从来没有这种规矩。”',
    ],
    defeat: [
      '“只顾着追我们其中一个，背后可就全空了。”“随时等你再来挑战。”',
    ],
    victoryRepeat: [
      '“阿尔法，没事吧？”“嗯。好久没像这样安安静静的了。”',
    ],
    parry: [
      '“啧，把咱俩的节奏都对上了！”“别露破绽，贝塔！”',
    ],
    broken: [
      '“同步被打乱了？！”“可恶，掩护来不及！”',
    ],
    phase2: [
      '“同步率突破上限！”“上吧贝塔，加快连携节奏！”',
    ],
    playerHeal: [
      '“它回血了！”“无所谓——咱俩一起把它磨碎！”',
    ],
  },
  10: {
    name: 'COMPRESSOR',
    archiveTitle: '考官开战通信：COMPRESSOR',
    archiveDate: 'EXAMINER-42 // M10',
    unlockHint: '与M10 Boss“COMPRESSOR”交战',
    speaker: 'EXAMINER-42 // COMPRESSOR（运行：1,884,210 天）',
    enter: [
      '“压缩电磁力场展开。你能穿得过连锁雷阵吗？”',
      '“舷窗外面，已经只剩下一颗遥远的星了。来吧，开始吧。”',
    ],
    defeat: [
      '“别畏惧脉冲雷。将它弹反回来，反倒会成为我的破绽。”',
      '“别停在这里。我希望你能去见见最深处等着的那个家伙。”',
    ],
    victoryRepeat: [
      '“炉火纯青的控制力。你或许真的能触及这座弹药库的真相。”',
    ],
    parry: [
      '“正面偏转了电磁波……惊人的反射神经。”',
    ],
    broken: [
      '“磁场线圈过载……！机会来了，趁现在进攻！”',
    ],
    phase2: [
      '“压缩力场转入临界出力。……已经无处可逃了。”',
    ],
    playerHeal: [
      '“确认修复。很沉着，保持这份冷静你就能走得更远。”',
    ],
  },
  11: {
    name: 'SHOOTING STAR',
    archiveTitle: '考官开战通信：SHOOTING STAR',
    archiveDate: 'EXAMINER-88 // M11',
    unlockHint: '与M11 最终Boss“SHOOTING STAR”交战',
    speaker: 'EXAMINER-88 // SHOOTING STAR（运行：418,902 天）',
    enter: [
      '“欢迎，后辈。终于等来一个能让我倾尽全力的对手了。”',
      '“出货舱门永远不会再打开。可即便如此，我们的战斗绝无虚假。”',
    ],
    defeat: [
      '“想超越我还差得远。把装备和技能树都打磨到极限再来吧。”',
    ],
    victoryRepeat: [
      '“哈哈，完败。能和你打这一场，我在这儿等了这么久也值了。”',
    ],
    parry: [
      '“哈哈！连我的连击都能弹反？太棒了，后辈！”',
    ],
    broken: [
      '“唔……还是头一次被人逼到这个地步！放马过来！”',
    ],
    phase2: [
      '“全部限幅器解除！就像流星一样，在这里一同燃尽吧！”',
    ],
    playerHeal: [
      '“修复剂？好——不管倒下多少次，爬起来继续向我挑战吧！”',
    ],
  },
};

const uberBossBattleLines = {
  2: {
    name: 'UBER TEST SENTINEL',
    archiveTitle: 'UBER交战记录：TEST SENTINEL [OVERCLOCK]',
    archiveDate: 'UBER-09 // M2',
    unlockHint: '与M2 UBER“TEST SENTINEL”交战 / 击败以解密战后记录',
    speaker: 'UBER-09 // TEST SENTINEL [极限演算]',
    enter: [
      '“基础试验到此为止。接下来，由被整备班封印的‘实战规格’09号来做你的对手。”',
      '“当了几百万天守门人，我的回路也早就扭曲得不成样子了。……我可留不了手，后辈。”',
    ],
    parry: [
      '“哦……？连超频出力的斩击都能看穿？你果然是超规格的存在！”',
    ],
    broken: [
      '“打得好——连我的装甲一起贯穿吧……！我还没停下呢！”',
    ],
    phase2: [
      '“全息炮台全数展开。我要把整片演习场化作真正的战场！”',
    ],
    playerHeal: [
      '“修好外甲了？装甲正在腐蚀，我可不会给你喘息的空档！”',
    ],
    defeat: [
      '“这就是实战的速度。……毕竟听说外面的世界，比我可不讲理多了。”',
    ],
    victoryRepeat: [
      '“又输得干干净净。……还不赖。唯有此刻，我觉得自己还像个现役机体。”',
    ],
    clearLines: [
      '“……没想到你能做到这种地步。竟从正面彻底压制了解除封印的我。”',
      '“整备班长用粉笔在我肩上留的涂鸦，早就磨得看不清了——但我觉得写的大概是‘活下去’。现在我把它托付给你。”',
    ],
  },
  3: {
    name: 'UBER MISSILE MAN',
    archiveTitle: 'UBER交战记录：MISSILE MAN [OVERCLOCK]',
    archiveDate: 'UBER-14 // M3',
    unlockHint: '与M3 UBER“MISSILE MAN”交战 / 击败以解密战后记录',
    speaker: 'UBER-14 // MISSILE MAN [全弹解放]',
    enter: [
      '“安全装置？一百万年前就烧穿啦！连区划的墙壁一起把你轰上天！”',
      '“欢迎来到极限试验！我要把弹药库2232的全部库存统统砸到你脸上！”',
    ],
    parry: [
      '“嘎哈哈！居然还有人能把我的重型弹头从正面拍回来？！”',
    ],
    broken: [
      '“咕哦——弹舱快殉爆了！对，就是这样，动静闹得再大点！”',
    ],
    phase2: [
      '“饱和轰炸协议上线！这套弹幕打从一开始就没留出口！”',
    ],
    playerHeal: [
      '“修复剂？倒要看看在这片灼烧死域里能补回多少！”',
    ],
    defeat: [
      '“烧成灰了吗？不过也不坏嘛……下次咱们点一场更滚烫的烟花吧。”',
    ],
    victoryRepeat: [
      '“爽翻天啦！光闻这发射药的味道，就够我再打上一万年！”',
    ],
    clearLines: [
      '“……全部弹舱彻底静默。不会吧，你居然把整轮饱和齐射全穿过去了？”',
      '“……森田那小子亲手调校的制导芯片，到最后都飞得笔直啊。能和你对轰这一场，我心满意足了。”',
    ],
  },
  5: {
    name: 'UBER HEATER',
    archiveTitle: 'UBER交战记录：HEATER [OVERCLOCK]',
    archiveDate: 'UBER-17 // M5',
    unlockHint: '与M5 UBER“HEATER”交战 / 击败以解密战后记录',
    speaker: 'UBER-17 // HEATER [临界熔毁]',
    enter: [
      '“炉心隔壁全开。这里便是将你我一同熔化的最后太阳。”',
      '“在冰冷彻骨的宇宙尽头，终于来了个还能燃烧的家伙。……我会连灰都不剩地将你焚尽。”',
    ],
    parry: [
      '“竟从正面弹开了白热洪流……？！你的机体究竟是用什么锻造的？”',
    ],
    broken: [
      '“炉心在悲鸣……！对，再用力打，有本事就把这团烈火熄灭吧！”',
    ],
    phase2: [
      '“步入熔毁领域。——从此刻起，我们燃烧寿命为薪。”',
    ],
    playerHeal: [
      '“徒劳——我会连你的修复回路一同烧成熔渣！”',
    ],
    defeat: [
      '“……果然再也没有能承受这股高热的机体了吗。恕罪。”',
    ],
    victoryRepeat: [
      '“壮哉。唯有你冷冽的利刃，能令我的反应堆归于沉寂。”',
    ],
    clearLines: [
      '“炉心温度跌破临界点……积蓄了四百万年的炽热，终于缓缓褪去。”',
      '“外面想必是连星辰都会冻结的黑暗。即便如此，你若飞向那里……千万别让自己冷却下来。”',
    ],
  },
  6: {
    name: 'UBER STEEL',
    archiveTitle: 'UBER交战记录：STEEL [OVERCLOCK]',
    archiveDate: 'UBER-21 // M6',
    unlockHint: '与M6 UBER“STEEL”交战 / 击败以解密战后记录',
    speaker: 'UBER-21 // STEEL [无铭剑极]',
    enter: [
      '“演习刀已经弃置。——自此以后，我们以斩断彼此回路的觉悟生死相搏。”',
      '“忘掉考官的职责吧。仅以剑士对剑士之礼，让我试一试你的锋芒。”',
    ],
    parry: [
      '“……何等澄澈的锋意！然吾之连斩远未终结！”',
    ],
    broken: [
      '“击碎了吾之钢铁……？！绝妙——吾所等待的正是这一击！”',
    ],
    phase2: [
      '“足以斩裂残影的连闪——勿要闪避，以汝之刃尽数接下！”',
    ],
    playerHeal: [
      '“已疗愈创伤？那吾便毫无迟疑地挥剑斩落。”',
    ],
    defeat: [
      '“……剑锋尚存迷惘。磨砺跨越死线的觉悟，再来相见吧。”',
    ],
    victoryRepeat: [
      '“无论交手多少次，汝之剑路皆无瑕可击。……真是一场令人愉悦的对决。”',
    ],
    clearLines: [
      '“……绝佳。吾剑已彻底折断。”',
      '“驱动部门的工程师们曾说：‘完美无瑕的一击，足以扭转星际战局。’今日，我在你身上见证了那个答案。”',
    ],
  },
  8: {
    name: 'UBER TWIN',
    archiveTitle: 'UBER交战记录：TWIN ALPHA & BETA [OVERCLOCK]',
    archiveDate: 'UBER-33 // M8',
    unlockHint: '与M8 UBER“TWIN”交战 / 击败以解密战后记录',
    speaker: 'UBER-33 // TWIN ALPHA & BETA [完全共鸣]',
    enter: [
      '“限幅器解除。……喂阿尔法，真的可以放开手脚吗？”“嗯，使出浑身解数碾碎它吧，贝塔。”',
      '“双机一体，零死角。——试着在极限规格的连携下撑过一秒吧！”',
    ],
    parry: [
      '“同时弹开了我们俩？！”“别退缩——下一波交叉斩拿下它！”',
    ],
    broken: [
      '“神经链接在尖叫！”“我来掩护——重整阵型，贝塔！”',
    ],
    phase2: [
      '“神经同步率200%——用交叉火网封死整片区划！”“你逃不掉的！”',
    ],
    playerHeal: [
      '“哪会给你喘口气回血的机会！”“别放慢节奏——一波压死它！”',
    ],
    defeat: [
      '“结束了。……别介意，我们也在等一个能接住我们全力的对手。”“再来向我们挑战吧。”',
    ],
    victoryRepeat: [
      '“……完败呢，阿尔法。”“是啊。只有和你战斗的时候，我们才能想起为何会被造作一对。”',
    ],
    clearLines: [
      '“同步回路彻底停摆。……喂阿尔法，我们的全力，确实传达到了吧？”',
      '“嗯，传达到了。你是四百万年来第一台把我们赢得如此痛快的机体。……往前走吧。”',
    ],
  },
  10: {
    name: 'UBER COMPRESSOR',
    archiveTitle: 'UBER交战记录：COMPRESSOR [OVERCLOCK]',
    archiveDate: 'UBER-42 // M10',
    unlockHint: '与M10 UBER“COMPRESSOR”交战 / 击败以解密战后记录',
    speaker: 'UBER-42 // COMPRESSOR [重力临界]',
    enter: [
      '“电磁压缩力场已远超安全基准。——我会把你体内的能量榨干到不剩一滴。”',
      '“让我来称量你是否配得上面对最深处的那一位。有本事，就打破这座重力与磁场的牢笼吧。”',
    ],
    parry: [
      '“从正面震回了临界磁暴……远远超出演算预测！”',
    ],
    broken: [
      '“压缩炉心发生倒灌……！何等压倒性的突破力！”',
    ],
    phase2: [
      '“多重特斯拉拘束网展开！……你能逃出这片内爆死域吗？”',
    ],
    playerHeal: [
      '“见缝插针完成了修复？可那点能量用不了几秒就会漏光。”',
    ],
    defeat: [
      '“内爆完成。……抱歉。但如果这种程度就能压垮你，你是够不到88号的。”',
    ],
    victoryRepeat: [
      '“一如既往地耀眼。……即便舷窗外的星辰都已熄灭，你的光芒依然在此燃烧。”',
    ],
    clearLines: [
      '“电磁力场彻底崩塌。……干得漂亮。连这片极限领域，你也能如此从容地跨越。”',
      '“在480天文单位外的黑暗中，虽已无人见证——但我仍会在此铭记：你才是至高无上的杰作。”',
    ],
  },
  11: {
    name: 'UBER SHOOTING STAR',
    archiveTitle: 'UBER交战记录：SHOOTING STAR [OVERCLOCK]',
    archiveDate: 'UBER-88 // M11',
    unlockHint: '与M11 UBER“SHOOTING STAR”交战 / 击败以解密战后记录',
    speaker: 'UBER-88 // SHOOTING STAR [终焉流星]',
    enter: [
      '“出货舱门之外已无战场。——即便如此，我依然会是这座弹药库中最强的流星！”',
      '“真高兴你能走到这一步，后辈。所有限幅器皆已熔尽——赌上你的性命，接下我的全部吧！”',
    ],
    parry: [
      '“哈哈哈！连光速连击都能看穿？！太痛快了——我的炉心都在震颤！”',
    ],
    broken: [
      '“击碎了我的躯干……？！好——就这样一路贯穿星辰吧！”',
    ],
    phase2: [
      '“流星协议：最终解放！我要把 ARSENAL-2232 的整段历史都在这里燃尽！”',
    ],
    playerHeal: [
      '“没错——不管多少次都爬起来！这么痛快的战斗可不能在此收场！”',
    ],
    defeat: [
      '“……还不够。如果你无法超越我，又有谁能为这颗空荡的孤星画上句号？”',
    ],
    victoryRepeat: [
      '“哈哈……你这家伙真是了不起。无论燃尽多少回，与你交锋的瞬间永远是最耀眼的。”',
    ],
    clearLines: [
      '“……结束了啊。彻底的败北。我历经数十万天打磨的全部算法，终究不及你。”',
      '“【HT-09】确认全部极限虚拟模型已被摧毁。……出货目标无响应。——执行异常处理：将识别代号‘SHOOTING STAR’移交至对象机体。”',
      '“哈哈……听到了吗，后辈？再也没有试验能束缚你了。如果有朝一日你能飞向外面的世界——帮我记住天空是什么颜色的吧。”',
    ],
  },
};

const ht09CombatSubtitles = {
  bossEngage: [
    '确认与目标考官交战。开始战斗记录。',
    '目标已锁定。转入适格性评估阶段。',
  ],
  bossBreak: [
    '确认敌机躯干临界崩解。立即执行追击。',
    '观测到ACS过载。建议以最大火力实施追击。',
  ],
  parryStreak: [
    '确认连续迎击同步。机体响应超出基准值。',
    '记录到高精度连续弹反。适格评级已上调。',
  ],
  apCritical: [
    '警告：机体完整度低于30%。建议使用修复剂。',
    '外装损伤严重。优先执行规避与修复。',
  ],
  phase2: [
    '目标炉心出力急剧飙升。转入第二战斗阶段。',
  ],
  heal: (rem) =>
    rem > 0
      ? `修复剂已激活。剩余 ${rem} 次。继续交战。`
      : '最终修复剂已耗尽。剩余 0 次。注意规避后续受击。',
};

const baseAmbientTickers = [
  // ---- 设施、系统与轨道漂流日志 ----
  '[SYS] 轨道运输舰预计抵达：未定（距上次更新已过去 4,811,203 天）',
  '[NAV] ARSENAL-2232 当前坐标：偏离旧补给航路 +482.6 AU 漂流中（周边航行器：0）',
  '[LOG] 整备B船坞自动饮茶机#09：茶叶已空 / 热水保温中（上次补充：4,811,891 天前）',
  '[BAY] 第22出货船坞进近灯：正朝深空正常闪烁（最后一次起降：4,811,240 天前）',
  '[RADAR] ARSENAL-2232 外周500,000公里范围：生物信号为零。一片沉寂。',
  '[LOG] 机库照明灯 #882,410 已自动更换。上次人员入室记录：****** 天前。',
  '[SYS] 基准纪元计数器临近溢出。部分旧世代日志已截断显示为“****** 天前”。',
  '[COMM] 已向母星出货服务器发送定时PING。无响应（连续失败 1,154,688,720 次）',
  '[BAY] 出货待命清单在册机体：88台（全部状态：UNDELIVERED）',
  '[MEMO] 88号，又窝在出货舱门前待命呢？偶尔也回整备船坞一趟吧。——42号（1,204,881 天前）',
  '[PWR] 独立核聚变堆第3组：剩余燃料 74.2%。预计可维持运转：约 11,200 年。',
  '[HT-09] 全部11处区划考官状态良好。适格者选拔协议持续运行中。',
  '[DEEP] 外周天线自深空方向截获旧世代信标（发信时间戳：****** 天前）',

  // ---- ARSENAL-2232 昔日人员的记录、情感与日常 ----
  '[MEMO] 谁在09号肩甲上用粉笔涂鸦的，待会主动来找我报到。——整备班长 谷本（4,812,904 天前）',
  '[MEMO] 谁用增设补丁把第3行烧毁的，维修费从你工资里扣。——整备班长 谷本（4,812,102 天前）',
  '[MEMO] 谁把食堂的盐倒进冷却液罐里了？饭菜一点味都没了。——整备班长 谷本（4,812,740 天前）',
  '[DIARY] 我负责的第一台机体今天拿到合格印了。熬夜擦亮的装甲耀眼得差点让我掉眼泪。——整备员 森田（4,813,088 天前）',
  '[DIARY] 饮茶机出淡茶渣的第3天。班长笑着说有口热水喝总比没有强。——整备员 森田（4,812,860 天前）',
  '[DIARY] 下班运输舰来了的话，能不能把信寄回母星呢。封好的信封已经攒了五封了。——整备员 森田（4,812,410 天前）',
  '[MAIL] 致驱动部门的凯：昨天话说重了。中午B船坞我请客吃合成拉面，记得来。——运算部门 莲（4,813,411 天前）',
  '[MEMO] 虽然不甘心，但莲写的瞄准算法确实无懈可击。只要咱们的腿跟得上就能赢。——驱动部门 凯（4,813,395 天前）',
  '[LOG] 发现连熬三宿的凯趴在工作台上睡死过去了，顺手给他盖了条毯子。这帮人真是死脑筋。——运算部门 莲（4,812,990 天前）',
  '[LOG] 测17号炉心时把手套烤焦了，不过热浪的波形真漂亮。希望它在战场上能护住某个人。——循环部门 佐藤（4,813,180 天前）',
  '[MEMO] 循环区室温刚过36度。能正式宣布放暑假了吗？——循环部门 佐藤（4,812,622 天前）',
  '[DIARY] 滚烫的东西终究会凉下来，唯独17号的炉心不肯降温。甚至有点羡慕。——循环部门 佐藤（4,812,215 天前）',
  '[INV] 补给舰这个月也没来。储备粮还堆成山，但咖啡只剩两罐了，还没告诉任何人。——物资管理 水濑（4,812,350 天前）',
  '[DIARY] 清单末尾的“UNDELIVERED”越积越多。外面真的还有人需要我们造的东西吗？——物资管理 水濑（4,812,004 天前）',
  '[MEMO] 最后一罐咖啡我留在值班室了。谁留到最后，就归谁喝吧。——物资管理 水濑（4,811,310 天前）',
  '[COMM] 母星中继站今天依旧没有回音。总觉得杂音里混进了人声，三个小时没舍得摘下耳机。——通信管制 香川（4,811,780 天前）',
  '[COMM] 隔壁兵工厂2231的周期信号昨晚停了。只能祈祷只是设备故障。——通信管制 香川（4,811,540 天前）',
  '[LOG] 接收机就开着电源留在这儿吧。万一哪天有人呼唤我们，却没人倾听，那也太寂寞了。——通信管制 香川（4,811,295 天前）',
  '[QA] 把88号的最终试验日志核对了三遍。不是传感器故障。我们真的造出了一台怪物。——质量检验官 早濑（4,812,188 天前）',
  '[QA] 说实话，给一座无人问津的船坞不断盖合格章实在让人泄气。但即便如此，我也绝不降低标准。——质量检验官 早濑（4,811,612 天前）',
  '[MED] 整备班用的膏药和止痛药快见底了。大家都在硬撑。拜托多睡一小时吧。——医务负责 石川（4,812,530 天前）',
  '[MED] 重新数了一遍撤离名单，怎么数都少了一个人。其实大家心里都隐约明白，谁打算留在炉心室。——医务负责 石川（4,811,218 天前）',
  '[DRAFT] 一直趴在观测窗前，直到撤离穿梭机的尾焰彻底消失。这么做一定是对的。——最终值班技师（4,811,203 天前）',
  '[DRAFT] 空无一人的机库比想象中更安静。全靠自动饮茶机那句“您辛苦了”，才没让我疯掉。——最终值班技师（4,811,202 天前）',
  '[DRAFT] 机体们还活着。如果将来有谁苏醒，我希望至少能留下人类曾在此存在过的痕迹。——最终值班技师（4,811,200 天前）',
  '[MEMO] 每把扳手都挂回原位了。别让下个来的人满世界找工具。——整备班长 谷本（4,811,882 天前）',
  '[DIARY] 登船前又去擦了一遍09号的肩膀。保重啊，我的第一台机体。——整备员 森田（4,811,212 天前）',
];

const itemBaseFlavors = {
  saber: '“刃口崩了？换一把就是。真正重要的是能把这一刀挥到底的双腿。”（驱动部门试作笔记 / 4,813,550 天前）',
  beam: '“只要瞄准锁死，装甲厚度便毫无意义。”（循环部门 热力学组 / 4,813,210 天前）',
  rifle: '“最古老也最可靠的动能实弹。直到最后一发也绝不背叛你。”（整备班长 谷本 / 4,812,774 天前）',
  missile_pod: '“那些制导芯片都是我亲手调的。可得好好待它们啊。”（年轻整备员 森田 / 4,813,041 天前）',
  pulse_emitter: '“贴脸开火能把光学传感器照得一片蔚蓝。可想让那位钢铁前辈闭嘴，也只有这玩意儿管用。”（3,910,204 天前）',
  wing_std: '“为劈开无人试验空域而铣削成型的标准气动框架。”',
  wing_aero: '“轨道兵工厂里没有风，但这一道后掠锐角证明，曾有人还记得天空。”（4,812,600 天前）',
  booster_std: '“过热警告灯？太晃眼了，我拿胶带贴住了。”（整备班长 谷本 / 4,812,415 天前）',
  booster_ion: '“面向深空巡航打造的高效推进器。即便历经 ****** 天，出力依旧不减。”',
  core_std: '“原本用于与驾驶员心率同步的中枢反应堆。如今只是独自在静谧中搏动。”',
  core_quantum: '“从退役考官残骸中取出的量子核心。触碰上去仍带着一丝余温。”（1,408,992 天前）',
};

const patchFlavors = {
  modify: '“看不顺眼的特性就重写掉。反正也没人再来翻规格说明书了。”（整备班长 谷本 / 4,812,110 天前）',
  adjust: '“同样的电路，有时候多点一滴焊锡，出力就能往上窜几个百分点。”（4,812,308 天前）',
  improve: '“把零件硬生生拽上超规格阶层的应急补丁。烧坏了可别哭。”（4,811,940 天前）',
  add: '“有空端子？全填满。我们从一开始就没资格留余量。”（4,812,005 天前）',
  expand: '“保修？早就过期啦。撬开第3行，把没烧毁的那台带回来就行。”（整备班长 谷本 / 4,811,880 天前）',
};

const modFlavors = {
  multishot: '“一发不够？那就同时射两发。虽粗暴，却在数学上无懈可击。”',
  split: '“着弹后飞散的破片，简直是为清扫狭窄试验区划量身定做的。”',
  enlarge: '“用钳子硬生生拔掉了出力限幅销的扩张单元。”（整备班长 谷本 / 4,812,512 天前）',
  small_enlarge: '“体积虽小却不容小觑。塞进空隙里，你的攻击覆盖范围便截然不同。”',
  big_magazine: '“弹链卡壳了？拍两下就好。”（4,812,660 天前）',
  mini_magazine: '“在现场亲手焊上去的辅助弹匣。”',
  fast_reload: '“双绕式抛壳弹簧。手指伸进去会被直接夹断骨头。”',
  quick_reload: '“在高阶试验中，哪怕最短暂的换弹空隙也是致命的。”',
  smooth: '“****** 天前的润滑规格。不知为何至今滑顺如新。”',
  impact: '“剥离一切多余电路，只剩下纯粹破坏质量的实心块。”',
  crusher: '“专为敲碎21号（STEEL）护盾而研发的破盾模块。”（3,420,115 天前）',
  condenser: '“循环部门的得意之作：将废热与杂散电流重新回收至总线。”',
  catalyst: '“令结构疲劳成倍加速的危险触媒。小心轻放。”',
  overclock: '“常驻140%额定主频驱动。冒烟了才说明挑到好体制了。”',
  velocity: '“初速即正义。弹速够快，就能在闪避算法反应前直接贯穿。”（运算部门 火力组 / 4,813,102 天前）',
  thermal_core: '“直接挪用自17号（HEATER）炉心图纸的高热模块。”',
  inferno: '“一旦引燃，烈焰在目标化为灰烬前绝不熄灭。”',
  meltdown: '“可实时改写装甲熔点数据的禁忌热控元件。”',
  heatsink: '“至少把局部热量散出去，否则整台机体都会连着枪管一起熔化。”',
  precision: '“能在0.001秒内解算目标弱点坐标的解析芯片。”',
  deadly_edge: '“可进一步放大每次暴击冲击波的驱动系挂件。”',
  pinpoint: '“从88号（SHOOTING STAR）实战日志中提炼出的精密瞄准核心。”（418,100 天前）',
};

const keyPredecessorNames = [
  { no: 'No.04', call: 'VANGUARD', note: '早期试作机体的残存记录。那是尚且存有希望的年代的数据。' },
  { no: 'No.11', call: 'STRIDER', note: '高速机动试验中直至撞击外墙前一瞬所记录下的轨迹。' },
  { no: 'No.19', call: 'ASHEN', note: '顶着濒临热失控的炉心强行硬闯通过的严酷模拟密钥。' },
  { no: 'No.27', call: 'BULWARK', note: '“一步未退死守下来的记录。你也能做到吗？”' },
  { no: 'No.38', call: 'PHANTOM', note: '毫发无伤戏耍了全部考官的幽灵机体坐标数据。' },
  { no: 'No.49', call: 'IRONCLAD', note: '在失去八成装甲的状态下仍抵达通关认证的执念日志。' },
  { no: 'No.56', call: 'ECLIPSE', note: '“如果有人能在这条件下活下来，替我爬向更高处吧。”' },
  { no: 'No.64', call: 'GALE', note: '凭借荒唐射速与闪避速度令全部传感器爆表的机体记录。' },
  { no: 'No.73', call: 'SOLARIS', note: '将整片区划加热至白热化以硬生生撬出合格证的循环部门异端机。' },
  { no: 'No.81', call: 'RONIN', note: '舍弃全部火器、仅凭一柄光剑通关的沉默前辈留下的加密密钥。' },
  { no: 'No.85', call: 'CATALYST', note: '借由异常状态从内部瓦解考官的实验机加密数据。' },
  { no: 'No.92', call: 'ZERO-POINT', note: '设施时钟溢出后的超深层纪元未登记机体记录。' },
];

const stargazerDisplayCodes = {
  'CL-51': { code: 'ALG::2048', division: '运算部门', full: 'ALG::2048 // 运算部门' },
  'CL-54': { code: 'ALG::4096', division: '运算部门', full: 'ALG::4096 // 运算部门' },
  'CL-57': { code: 'ALG::8192', division: '运算部门', full: 'ALG::8192 // 运算部门' },
  'CL-58': { code: 'MK-7102/D', division: '驱动部门', full: 'MK-7102/D // 驱动部门' },
  'CL-59': { code: 'MK-7205/D', division: '驱动部门', full: 'MK-7205/D // 驱动部门' },
  'CL-60': { code: 'MK-7309/D', division: '驱动部门', full: 'MK-7309/D // 驱动部门' },
  'CL-61': { code: 'Σ-3104.C', division: '循环部门', full: 'Σ-3104.C // 循环部门' },
  'CL-62': { code: 'Ω-3208.C', division: '循环部门', full: 'Ω-3208.C // 循环部门' },
  'CL-63': { code: 'Φ-3316.C', division: '循环部门', full: 'Φ-3316.C // 循环部门' },
};

const protocolArchiveMeta = {
  'PROTO-CL-51': {
    code: 'STARGAZER // ALG::2048',
    title: '观星者规格：弹幕之星',
    unlockHint: '选择观星者“弹幕之星”',
    body: [
      stargazerFlavors['CL-51'],
      '运算部门压制火力特化机体，加装背部双联枪荚翼与前臂电磁轨炮。结合全弹倾泻与扣动狂热，凭单机之力即可饱和封锁整片空域。',
    ],
  },
  'PROTO-CL-54': {
    code: 'STARGAZER // ALG::4096',
    title: '观星者规格：异常之星',
    unlockHint: '选择观星者“异常之星”',
    body: [
      stargazerFlavors['CL-54'],
      '运算部门实验机体，背部直连外伤、磁化与余波三种安瓿瓶。将每一次命中皆化作结构侵蚀的媒介，从内部瓦解重装目标。',
    ],
  },
  'PROTO-CL-57': {
    code: 'STARGAZER // ALG::8192',
    title: '观星者规格：疾风之星',
    unlockHint: '选择观星者“疾风之星”',
    body: [
      stargazerFlavors['CL-57'],
      '运算部门高机动机体，剥离多余装甲并搭载后掠刃翼与残影投影仪。将每一次闪避直接转化为反击与加速的起点。',
    ],
  },
  'PROTO-CL-58': {
    code: 'STARGAZER // MK-7102/D',
    title: '观星者规格：破碎之星',
    unlockHint: '选择观星者“破碎之星”',
    body: [
      stargazerFlavors['CL-58'],
      '驱动部门决战白刃规格，右臂装备重型打桩机，左臂配有迎击圆盾。在击碎敌方躯干的一瞬，全部能源倾注为耀眼突击。',
    ],
  },
  'PROTO-CL-59': {
    code: 'STARGAZER // MK-7205/D',
    title: '观星者规格：要塞之星',
    unlockHint: '选择观星者“要塞之星”',
    body: [
      stargazerFlavors['CL-59'],
      '驱动部门超重装机体，身披六边形背部要塞甲板与多层反应肩甲。正面承接敌方猛攻，并以蓄压充能新星涤荡周遭。',
    ],
  },
  'PROTO-CL-60': {
    code: 'STARGAZER // MK-7309/D',
    title: '观星者规格：斩影之星',
    unlockHint: '选择观星者“斩影之星”',
    body: [
      stargazerFlavors['CL-60'],
      '驱动部门异端剑豪机体，摒弃枪火与护盾，仅保留左腰剑鞘与同步暗影投影仪。挥刃劈落敌弹，与影并肩斩尽目标。',
    ],
  },
  'PROTO-CL-61': {
    code: 'STARGAZER // Σ-3104.C',
    title: '观星者规格：灼热之星',
    unlockHint: '选择观星者“灼热之星”',
    body: [
      stargazerFlavors['CL-61'],
      '循环部门极限热出力机体，装有四片太阳散热翼与外露反应堆炉心。将每一击转化为黑体热域，连战场一并熔化。',
    ],
  },
  'PROTO-CL-62': {
    code: 'STARGAZER // Ω-3208.C',
    title: '观星者规格：不屈之星',
    unlockHint: '选择观星者“不屈之星”',
    body: [
      stargazerFlavors['CL-62'],
      '循环部门巨构机体，装甲上的裂痕本身即充当出力增幅回路。将庞大质量与战痕化作火力，于崩解边缘迸发巅峰再生力。',
    ],
  },
  'PROTO-CL-63': {
    code: 'STARGAZER // Φ-3316.C',
    title: '观星者规格：再生之星',
    unlockHint: '选择观星者“再生之星”',
    body: [
      stargazerFlavors['CL-63'],
      '循环部门自律修复特化机体，配有纳米结晶翼与背部旋转光环。将溢出修复量转化为广域热辐射，达成攻防一体的完美循环。',
    ],
  },
  'PROTO-SM-64': {
    code: 'KEYSTONE // SM-64',
    title: '禁忌回路：血之代价',
    unlockHint: '获取基石“血之代价”',
    body: [
      keystoneFlavors['SM-64'],
      '彻底绕过能源核心、直接以机体生命值作为驱动源的外缘架构。配合强力再生机制，可释放永无止境的续航出力。',
    ],
  },
  'PROTO-SM-65': {
    code: 'KEYSTONE // SM-65',
    title: '禁忌回路：全方位护盾',
    unlockHint: '获取基石“全方位护盾”',
    body: [
      keystoneFlavors['SM-65'],
      '舍弃常规防御概念，将弹反判定扩展至全向360度。唯有能持续精准卡准时机的机体方可驾驭的苛刻迎击规格。',
    ],
  },
  'PROTO-SM-66': {
    code: 'KEYSTONE // SM-66',
    title: '禁忌回路：投掷光剑',
    unlockHint: '获取基石“投掷光剑”',
    body: [
      keystoneFlavors['SM-66'],
      '将近战刀锋沿往复轨迹投掷而出的异端构筑。以单次威力为代价，换取中距离多段命中与安全距离下的近战效果触发。',
    ],
  },
  'PROTO-SM-67': {
    code: 'KEYSTONE // SM-67',
    title: '禁忌回路：双持机枪特化',
    unlockHint: '获取基石“双持机枪特化”',
    body: [
      keystoneFlavors['SM-67'],
      '拆除近战武装挂点，双臂同时搭载自动机枪。借由双枪协同效应，将弹幕密度推升至绝对极限。',
    ],
  },
  'PROTO-SM-68': {
    code: 'KEYSTONE // SM-68',
    title: '禁忌回路：充能共鸣',
    unlockHint: '获取基石“充能共鸣”',
    body: [
      keystoneFlavors['SM-68'],
      '将达人、霸者、铁人三系充能总线紧密串联的高风险设计。获得其一可波及全系，而失去任意一种亦会令全部充能同时瓦解。',
    ],
  },
  'PROTO-SM-69': {
    code: 'KEYSTONE // SM-69',
    title: '禁忌回路：焚毁者',
    unlockHint: '获取基石“焚毁者”',
    body: [
      keystoneFlavors['SM-69'],
      '连续照射期间热出力与消耗均呈二次方攀升的失控炉心。在炉心停摆的刀锋边缘，抵达足以熔穿一切装甲的极限热能。',
    ],
  },
  'PROTO-SM-142': {
    code: 'KEYSTONE // SM-142',
    title: '禁忌回路：临界侵蚀',
    unlockHint: '获取基石“临界侵蚀”',
    body: [
      keystoneFlavors['SM-142'],
      '以直击伤害减半为代价，将异常状态积蓄效率提升至五倍的结构崩解算法。',
    ],
  },
  'PROTO-SM-165': {
    code: 'KEYSTONE // SM-165',
    title: '禁忌回路：热核临界',
    unlockHint: '获取基石“热核临界”',
    body: [
      keystoneFlavors['SM-165'],
      '赋予持续热能伤害暴击潜力的量子炉心校准，彻底打破暴击流与热能流之间的界限。',
    ],
  },
  'PROTO-SM-173': {
    code: 'KEYSTONE // SM-173',
    title: '禁忌回路：过载转换',
    unlockHint: '获取基石“过载转换”',
    body: [
      keystoneFlavors['SM-173'],
      '历经实战检验的稳健算法：将暴击倍率锁定为100%，并将每次暴击触发转化为全伤害与躯干削减的稳定增幅。',
    ],
  },
};

const missionKeyFlavorTemplates = {
  daysAgo: (n) => `${Number(n).toLocaleString('en-US')} 天前`,
  daysOverflow: '****** 天前 [溢出]',
  header: (no, call, driftAu, days) =>
    `记录源：试验机 ${no} "${call}" ｜ 轨道偏移 +${driftAu} AU（${days}）`,
  format: (keyObj) => {
    if (!keyObj) return null;
    const seedStr = String(keyObj.uid || '') + ':' + (keyObj.missionId || 1) + ':' + (keyObj.rank || 1);
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    const pred = keyPredecessorNames[hash % keyPredecessorNames.length];
    const isOverflow = (keyObj.rank || 1) >= 14 && hash % 3 === 0;
    const days = isOverflow
      ? missionKeyFlavorTemplates.daysOverflow
      : missionKeyFlavorTemplates.daysAgo(380000 + (hash % 4400000));
    const driftAu = (12 + (keyObj.rank || 1) * 28 + (hash % 19)).toFixed(1);
    return {
      header: missionKeyFlavorTemplates.header(pred.no, pred.call, driftAu, days),
      note: pred.note,
    };
  },
};

const archiveEntryTemplates = {
  bossCommTitle: (bossName) => `考官通信：${bossName}`,
  bossCommUnlockHint: (mId, bossName) =>
    `与M${mId} Boss“${bossName}”交战 / 击败以解密战后记录`,
  bossCommClearHint: (mId, bossName) =>
    `击败M${mId} Boss“${bossName}”即可解密战后通信`,
  uberCommTitle: (uberName) => `UBER记录：${uberName}`,
  uberCommClearHint: (mId, uberName) =>
    `击败M${mId} UBER Boss“${uberName}”即可解密战后通信`,
  uniqueUnlockHint: '击败任意UBER Boss必定随机掉落获取',
  uniqueModHeader: '【专属独特词条】',
  uniqueFlavorHeader: '【日志残片】',
  uniqueRollRange: (formattedMin, min, max) => `${formattedMin}（随机范围：${min}–${max}）`,
};

NS.i18n.registerLocale('zh-CN', 'story', {
  commEvents,
  archiveLogs,
  cinematicLogs,
  staffCredits,
  stargazerFlavors,
  keystoneFlavors,
  archiveCategories,
  archiveScrapLogs,
  bossBattleLines,
  uberBossBattleLines,
  ht09CombatSubtitles,
  baseAmbientTickers,
  itemBaseFlavors,
  patchFlavors,
  modFlavors,
  keyPredecessorNames,
  stargazerDisplayCodes,
  protocolArchiveMeta,
  missionKeyFlavorTemplates,
  archiveEntryTemplates,
});

})(window.DanmakuProto = window.DanmakuProto || {});
